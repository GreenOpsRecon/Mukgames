/** Enemigos con reserva de objetos, rejilla espacial, IA y jefes. */
import Phaser from 'phaser';
import { BIOME, ENEMIES, ENEMY } from '../data/content';
import { RES, img, setFrame } from '../art/textures';
import { sfx } from '../core/audio';
import type { EnemyDef } from '../types';
import type { GameScene } from './scene';
import { ARENA_H, ARENA_W } from './scene';

export interface Enemy {
  uid: number; alive: boolean; def: EnemyDef;
  s: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Image; aura: Phaser.GameObjects.Image | null;
  x: number; y: number; kx: number; ky: number; hp: number; maxHp: number; r: number; scale: number;
  speed: number; dmg: number; elite: boolean; boss: boolean;
  t: number; t2: number; state: number; ang: number; dx: number; dy: number;
  cool: number; anim: number; flash: number; stun: number; burn: number; burnDps: number; burnTick: number;
  /** próximos golpes permitidos de cada arma de contacto */
  touch: number[];
}

const CELL = 110;
let UID = 1;

export class Enemies {
  list: Enemy[] = [];
  private pool: Enemy[] = [];
  private grid = new Map<number, Enemy[]>();
  private warnings: { id: string; x: number; y: number; t: number; elite: boolean; s: Phaser.GameObjects.Image; hpMul: number }[] = [];
  private acc = 0;

  constructor(private g: GameScene) {}

  get count(): number { return this.list.length + this.warnings.length; }

  // ---------------------------------------------------------------- creación
  telegraph(id: string, x: number, y: number, elite = false, hpMul = 1): void {
    x = Phaser.Math.Clamp(x, 60, ARENA_W - 60); y = Phaser.Math.Clamp(y, 60, ARENA_H - 60);
    const s = img(this.g, 'ring', x, y).setTint(elite ? 0xffd23f : 0xff3d5e).setDepth(2);
    this.warnings.push({ id, x, y, t: ENEMY[id].behavior === 'boss' ? 1.6 : 0.75, elite, s, hpMul });
  }

  spawn(id: string, x: number, y: number, elite = false, hpMul = 1): Enemy {
    const def = ENEMY[id];
    let e = this.pool.pop();
    if (!e) {
      e = { s: img(this.g, `e_${id}_0`), shadow: img(this.g, 'shadow') } as Enemy;
    }
    const boss = def.behavior === 'boss';
    const wave = this.g.run.wave;
    const biome = BIOME[this.g.run.biome];
    const hpScale = boss ? (wave > 20 ? 1 + (wave - 20) * 0.18 : 1) : 1 + 0.15 * (wave - 1) + 0.024 * (wave - 1) ** 2;
    const dmgScale = 1 + 0.07 * (wave - 1) + 0.006 * (wave - 1) ** 2;
    Object.assign(e, {
      uid: UID++, alive: true, def, x, y, kx: 0, ky: 0, elite, boss, t: Math.random() * 2, t2: 0, cool: 3, state: 0,
      ang: Math.random() * Math.PI * 2, dx: 0, dy: 0, anim: Math.random() * 4, flash: 0, stun: 0, burn: 0, burnDps: 0, burnTick: 0,
    });
    e.touch = [];
    e.hp = e.maxHp = Math.round(def.hp * hpScale * biome.hpMul * hpMul * (elite ? 5 : 1));
    e.speed = def.speed * (boss ? 1 : 0.9 + Math.random() * 0.2) * (1 + Math.min(0.25, wave * 0.012));
    e.dmg = def.dmg * dmgScale * (elite ? 1.3 : 1);
    e.scale = elite ? 1.45 : 1;
    e.r = def.radius * e.scale;
    setFrame(e.s, `e_${id}_0`);
    e.s.setVisible(true).setActive(true).setPosition(x, y).setScale(e.scale / RES).setAlpha(1).clearTint().setRotation(0);
    e.shadow.setVisible(true).setPosition(x, y + e.r * 0.9).setDisplaySize(e.r * 2.5, e.r * 1.05).setDepth(1);
    e.aura = elite || id === 'dorado' ? img(this.g, id === 'dorado' ? 'g_yellow' : 'g_red', x, y).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6).setDisplaySize(e.r * 5, e.r * 5) : null;
    this.list.push(e);
    this.g.seen(id);
    return e;
  }

  remove(e: Enemy): void {
    e.alive = false;
    e.s.setVisible(false).setActive(false);
    e.shadow.setVisible(false);
    e.aura?.destroy(); e.aura = null;
    const i = this.list.indexOf(e);
    if (i >= 0) { this.list[i] = this.list[this.list.length - 1]; this.list.pop(); }
    this.pool.push(e);
  }

  clearWarnings(): void { for (const w of this.warnings) w.s.destroy(); this.warnings = []; }

  // ---------------------------------------------------------------- oleada
  spawnFromWave(dt: number): void {
    const w = this.g.run.wave;
    const progress = this.g.waveProgress();
    const rate = (0.65 + w * 0.34) * (0.75 + progress * 0.6) * (this.g.boss ? 0.3 : 1);
    this.acc += rate * dt;
    const cap = Math.min(190, 40 + w * 9);
    if (this.acc < 2 || this.count >= cap) return;
    const n = Math.min(Math.floor(this.acc), 2 + Math.floor(Math.random() * 3));
    this.acc -= n;
    const biomeEx = BIOME[this.g.run.biome].exclusive;
    const pool = ENEMIES.filter((e) => e.from !== undefined && e.from <= w && (!['cardo', 'seta', 'ojo', 'escorpion', 'brasa', 'espectro'].includes(e.id) || e.id === biomeEx));
    const weightOf = (e: EnemyDef) => (e.weight ?? 1) * (e.id === biomeEx ? 1.6 : 1) * (e.from! >= w - 2 ? 1.5 : 1);
    const total = pool.reduce((a, e) => a + weightOf(e), 0);
    let x = Math.random() * total, def = pool[0];
    for (const e of pool) { x -= weightOf(e); if (x <= 0) { def = e; break; } }
    const [cx, cy] = this.g.spawnPoint();
    const heavy = def.behavior === 'tank' || def.behavior === 'summoner' || def.behavior === 'charger';
    for (let i = 0; i < (heavy ? 1 : n); i++) this.telegraph(def.id, cx + (Math.random() - 0.5) * 120, cy + (Math.random() - 0.5) * 120);
  }

  // ---------------------------------------------------------------- consultas
  private key(x: number, y: number): number { return Math.floor(x / CELL) * 1000 + Math.floor(y / CELL); }

  private rebuild(): void {
    for (const a of this.grid.values()) a.length = 0;
    for (const e of this.list) {
      const k = this.key(e.x, e.y);
      let a = this.grid.get(k);
      if (!a) this.grid.set(k, (a = []));
      a.push(e);
    }
  }

  /** Llama a cb para cada enemigo vivo cuyo cuerpo toque el círculo. */
  forNear(x: number, y: number, r: number, cb: (e: Enemy) => void): void {
    const reach = r + 100; // radio del jefe más grande
    const x0 = Math.floor((x - reach) / CELL), x1 = Math.floor((x + reach) / CELL);
    const y0 = Math.floor((y - reach) / CELL), y1 = Math.floor((y + reach) / CELL);
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
      const a = this.grid.get(cx * 1000 + cy);
      if (!a) continue;
      for (let i = a.length - 1; i >= 0; i--) {
        const e = a[i];
        if (!e?.alive) continue;
        const dx = e.x - x, dy = e.y - y, rr = r + e.r;
        if (dx * dx + dy * dy <= rr * rr) cb(e);
      }
    }
  }

  nearest(x: number, y: number, range: number, skip?: Set<number>): Enemy | null {
    let best: Enemy | null = null, bd = Infinity;
    for (const e of this.list) {
      if (!e.alive || skip?.has(e.uid)) continue;
      const d = Math.hypot(e.x - x, e.y - y) - e.r;
      if (d < bd && d <= range) { bd = d; best = e; }
    }
    return best;
  }

  // ---------------------------------------------------------------- IA
  update(dt: number): void {
    const g = this.g, px = g.px, py = g.py;
    for (let i = this.warnings.length - 1; i >= 0; i--) {
      const w = this.warnings[i];
      w.t -= dt;
      const base = ENEMY[w.id].radius / 58;
      w.s.setScale(base * (1.1 + Math.sin(w.t * 22) * 0.2)).setAlpha(0.9);
      if (w.t <= 0) {
        w.s.destroy();
        this.warnings.splice(i, 1);
        const e = this.spawn(w.id, w.x, w.y, w.elite, w.hpMul);
        g.fx.burst(w.x, w.y, e.def.color, 6, 140);
        if (e.boss) { g.onBoss(e); g.fx.explosion(w.x, w.y, 180); g.fx.shake(0.016, 500); }
      }
    }
    this.rebuild();
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      if (!e?.alive) continue;
      if (e.burn > 0) {
        e.burn -= dt; e.burnTick -= dt;
        if (e.burnTick <= 0) {
          e.burnTick = 0.4;
          g.fx.spawn('g_orange', e.x, e.y - e.r * 0.4, { vy: -50, life: 0.35, scale: 0.35, add: true });
          g.hurtEnemy(e, e.burnDps * 0.4, false, 0, 0, true);
          if (!e.alive) continue;
        }
      }
      e.t += dt; e.anim += dt * (e.speed / 26);
      let vx = 0, vy = 0;
      const dx = px - e.x, dy = py - e.y, dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist, ny = dy / dist;
      if (e.stun > 0) e.stun -= dt;
      else if (g.clearing) { vx = 0; vy = 0; }
      else if (e.boss) { [vx, vy] = this.bossAI(e, dt, nx, ny, dist); }
      else {
        const sp = e.speed;
        switch (e.def.behavior) {
          case 'zigzag': { const w = Math.sin(e.t * 4) * 0.9; vx = (nx - ny * w) * sp; vy = (ny + nx * w) * sp; break; }
          case 'dash': {
            const phase = e.t % 2;
            if (phase < 1.4) { vx = nx * sp * 0.55; vy = ny * sp * 0.55; e.dx = nx; e.dy = ny; }
            else if (phase < 1.55) { /* se prepara */ } else { vx = e.dx * sp * 2.3; vy = e.dy * sp * 2.3; }
            break;
          }
          case 'spinner': { vx = (nx - ny * 0.6) * sp; vy = (ny + nx * 0.6) * sp; e.s.rotation += dt * 7; break; }
          case 'bomber': {
            if (e.state === 0) { vx = nx * sp; vy = ny * sp; if (dist < 75) { e.state = 1; e.t2 = 0.55; } }
            else {
              e.t2 -= dt;
              e.s.setScale((1 + (0.55 - e.t2) * 0.7) / RES * e.scale);
              if (Math.floor(e.t2 * 16) % 2) e.flash = 0.05;
              if (e.t2 <= 0) { g.fx.explosion(e.x, e.y, 90); sfx('boom'); if (dist < 100 + 14) g.hurtPlayer(e.dmg); g.killEnemy(e, false); continue; }
            }
            break;
          }
          case 'shooter': case 'ringer': {
            const want = e.def.behavior === 'shooter' ? 260 : 190;
            const dir = dist > want + 30 ? 1 : dist < want - 60 ? -0.8 : 0;
            vx = nx * sp * dir - ny * sp * 0.25; vy = ny * sp * dir + nx * sp * 0.25;
            e.t2 += dt;
            if (e.def.behavior === 'shooter' && e.t2 > 2.4 && dist < 520) {
              e.t2 = 0; e.flash = 0.08; sfx('spit');
              for (let k = e.elite ? -1 : 0; k <= (e.elite ? 1 : 0); k++) g.enemyShot(e.x, e.y, Math.atan2(dy, dx) + k * 0.25, 230, e.dmg);
            } else if (e.def.behavior === 'ringer' && e.t2 > 3 && dist < 460) {
              e.t2 = 0; sfx('spit');
              for (let k = 0; k < (e.elite ? 12 : 8); k++) g.enemyShot(e.x, e.y, k * Math.PI * 2 / (e.elite ? 12 : 8) + e.ang, 170, e.dmg);
              e.ang += 0.4;
            }
            break;
          }
          case 'orbit': {
            const dir = Phaser.Math.Clamp((dist - 210) / 80, -1, 1);
            vx = (nx * dir - ny * 0.85) * sp; vy = (ny * dir + nx * 0.85) * sp;
            e.t2 += dt;
            if (e.t2 > 2.8 && dist < 420) { e.t2 = 0; sfx('spit'); g.enemyShot(e.x, e.y, Math.atan2(dy, dx), 290, e.dmg); }
            break;
          }
          case 'summoner': {
            const dir = dist > 320 ? 1 : dist < 220 ? -1 : 0;
            vx = nx * sp * dir; vy = ny * sp * dir;
            e.t2 += dt;
            if (e.t2 > 4 && this.count < 180) {
              e.t2 = 0; e.flash = 0.1; g.fx.ring(e.x, e.y, 70, 0xe86bd8);
              for (let k = 0; k < 3; k++) this.telegraph(Math.random() < 0.5 ? 'blorp' : 'gelin', e.x + Math.cos(k * 2.1) * 60, e.y + Math.sin(k * 2.1) * 60);
            }
            break;
          }
          case 'charger': {
            if (e.state === 0) { vx = nx * sp; vy = ny * sp; if (dist < 300 && e.t > 2) { e.state = 1; e.t2 = 0.7; e.dx = nx; e.dy = ny; } }
            else if (e.state === 1) {
              e.t2 -= dt; e.dx = nx; e.dy = ny; e.s.x += 0;
              if (Math.floor(e.t2 * 12) % 2) e.flash = 0.04;
              if (e.t2 <= 0) { e.state = 2; e.t2 = 0.75; sfx('swish'); }
            } else {
              e.t2 -= dt; vx = e.dx * sp * 5.5; vy = e.dy * sp * 5.5;
              g.fx.spawn('smoke', e.x, e.y + e.r * 0.7, { life: 0.35, scale: 0.6, end: 1.1, alpha: 0.4 });
              if (e.t2 <= 0) { e.state = 0; e.t = 0; }
            }
            break;
          }
          case 'flee': {
            const wall = (e.x < 200 ? 1 : e.x > ARENA_W - 200 ? -1 : 0), wall2 = (e.y < 200 ? 1 : e.y > ARENA_H - 200 ? -1 : 0);
            const flee = dist < 420 ? 1 : 0.2;
            vx = (-nx * flee + wall * 1.3 - ny * 0.4) * sp; vy = (-ny * flee + wall2 * 1.3 + nx * 0.4) * sp;
            if (Math.random() < dt * 8) g.fx.spawn('spark', e.x + (Math.random() - 0.5) * 30, e.y + (Math.random() - 0.5) * 30, { life: 0.4, scale: 0.4, tint: 0xffe14d, add: true });
            break;
          }
          case 'trail': {
            vx = nx * sp; vy = ny * sp; e.t2 += dt;
            if (e.t2 > 0.45) { e.t2 = 0; g.hazard('fire', e.x, e.y + 8, 22, 2.2, e.dmg * 0.6); }
            break;
          }
          case 'blink': {
            vx = nx * sp; vy = ny * sp; e.t2 += dt;
            e.s.setAlpha(e.t2 > 2.6 ? 0.35 : 1);
            if (e.t2 > 3.2) {
              e.t2 = 0; g.fx.burst(e.x, e.y, 0x8d6cff, 8, 140, 'dot', 0.6);
              const a = Math.random() * Math.PI * 2;
              e.x = Phaser.Math.Clamp(px + Math.cos(a) * 170, 50, ARENA_W - 50); e.y = Phaser.Math.Clamp(py + Math.sin(a) * 170, 50, ARENA_H - 50);
              g.fx.ring(e.x, e.y, 50, 0x8d6cff);
              e.stun = 0.35;
            }
            break;
          }
          default: { // chase, splitter, tank, cloud: persiguen rodeando
            const flank = dist > 140 ? Math.sin(e.uid * 1.7) * 0.45 : 0;
            vx = (nx - ny * flank) * sp; vy = (ny + nx * flank) * sp;
          }
        }
      }
      // habilidad de élite: salva de proyectiles anunciada con un destello
      if (e.elite && !e.boss && e.stun <= 0 && !g.clearing && e.def.behavior !== 'ringer' && e.def.behavior !== 'shooter' && e.def.behavior !== 'bomber') {
        e.cool -= dt;
        if (e.cool < 0.5 && Math.floor(e.cool * 14) % 2) e.flash = 0.04;
        if (e.cool <= 0 && dist < 480) {
          e.cool = 4.5; sfx('spit');
          for (let k = 0; k < 6; k++) g.enemyShot(e.x, e.y, k * Math.PI / 3 + e.ang, 180, e.dmg * 0.7);
        }
      }
      // separación: evita que se amontonen en un punto
      if (!e.boss) this.forNear(e.x, e.y, e.r * 0.55, (o) => {
        if (o === e) return;
        const ox = e.x - o.x, oy = e.y - o.y, d = Math.hypot(ox, oy) || 1;
        const push = Math.max(0, e.r + o.r * 0.55 - d) * (o.boss ? 9 : 4);
        vx += ox / d * push; vy += oy / d * push;
      });
      e.x += (vx + e.kx) * dt; e.y += (vy + e.ky) * dt;
      const damp = Math.max(0, 1 - 9 * dt);
      e.kx *= damp; e.ky *= damp;
      e.x = Phaser.Math.Clamp(e.x, e.r, ARENA_W - e.r); e.y = Phaser.Math.Clamp(e.y, e.r, ARENA_H - e.r);
      // contacto con el jugador
      if (!g.clearing && e.def.behavior !== 'bomber' && e.dmg > 0 && dist < e.r * 0.82 + 20) g.hurtPlayer(e.dmg);
      this.draw(e, dt, vx, dx);
    }
  }

  private draw(e: Enemy, dt: number, vx: number, dx: number): void {
    const step = Math.floor(e.anim) % 2;
    setFrame(e.s, `e_${e.def.id}_${step}`);
    const hop = e.def.fly ? Math.sin(e.anim * 1.6) * 5 - 6 : Math.abs(Math.sin(e.anim * Math.PI / 2)) * -3;
    e.s.setPosition(e.x, e.y + hop).setDepth(e.y);
    if (e.def.behavior !== 'bomber' || e.state === 0) {
      const sq = 1 + Math.sin(e.anim * Math.PI) * 0.045 + (e.flash > 0 ? 0.08 : 0);
      e.s.setScale(e.scale / RES * sq, e.scale / RES * (2 - sq));
    }
    if (e.def.behavior !== 'spinner') {
      e.s.setFlipX(dx < -4);
      e.s.rotation = Phaser.Math.Clamp(vx * 0.0006, -0.12, 0.12);
    }
    if (e.flash > 0) { e.flash -= dt; e.s.setTintFill(0xffffff); } else if (e.stun > 0) e.s.setTint(0x9fd8ff); else e.s.clearTint();
    e.shadow.setPosition(e.x, e.y + e.r * 0.95);
    e.aura?.setPosition(e.x, e.y).setDepth(e.y - 1);
  }

  private bossAI(e: Enemy, dt: number, nx: number, ny: number, dist: number): [number, number] {
    const g = this.g, hp = e.hp / e.maxHp;
    const phase = hp > 0.66 ? 0 : hp > 0.33 ? 1 : 2;
    if (phase !== e.touch[99]) {
      if (e.touch[99] !== undefined) { g.fx.ring(e.x, e.y, 260, 0xff5fd2, 0.6); g.fx.shake(0.012, 400); sfx('boss'); g.hooks.banner(`¡FASE ${phase + 1}!`, e.def.name); e.stun = 0.9; }
      e.touch[99] = phase;
    }
    const sp = e.speed * (1 + phase * 0.22);
    const ring = (n: number, spd: number, off: number) => { for (let k = 0; k < n; k++) g.enemyShot(e.x, e.y, off + k * Math.PI * 2 / n, spd, e.dmg * 0.7); sfx('spit'); };
    const charge = (): [number, number] | null => {
      e.t2 -= dt;
      if (e.state === 1) {
        if (Math.floor(e.t2 * 10) % 2) e.flash = 0.04;
        e.dx = nx; e.dy = ny;
        if (e.t2 <= 0) { e.state = 2; e.t2 = 0.75; sfx('cannon'); }
        return [0, 0];
      }
      if (e.state === 2) {
        g.fx.spawn('smoke', e.x + (Math.random() - 0.5) * 80, e.y + e.r * 0.8, { life: 0.5, scale: 1, end: 2, alpha: 0.4 });
        if (e.t2 <= 0) { e.state = 0; e.t = 0; return [0, 0]; }
        return [e.dx * sp * 6, e.dy * sp * 6];
      }
      return null;
    };
    const c = charge();
    if (c) return c;

    if (e.def.id === 'gorrok') {
      if (e.t > 3.4 - phase * 0.6) {
        e.t = 0; e.ang++;
        if (e.ang % 2 < 1) { e.state = 1; e.t2 = 0.8; }
        else {
          g.strike(e.x, e.y, 190, 0.9, e.dmg * 1.4, () => ring(14 + phase * 4, 210, Math.random()));
          e.stun = 1.0;
          if (phase === 2) for (let k = 0; k < 3; k++) this.telegraph('zip', e.x + (Math.random() - 0.5) * 260, e.y + (Math.random() - 0.5) * 260);
        }
      }
      return [nx * sp, ny * sp];
    }
    if (e.def.id === 'trituron') {
      const cycle = e.t % 9;
      if (cycle < 3.5) { // espiral
        e.t2 -= dt;
        if (e.t2 <= 0) { e.t2 = 0.16 - phase * 0.025; e.ang += 0.33; for (let k = 0; k < 2 + phase; k++) g.enemyShot(e.x, e.y, e.ang + k * Math.PI * 2 / (2 + phase), 200, e.dmg * 0.6); }
      } else if (cycle > 4.5 && cycle < 7.5) { // misiles
        e.t2 -= dt;
        if (e.t2 <= 0) { e.t2 = 0.65 - phase * 0.12; g.strike(g.px + (Math.random() - 0.5) * 120, g.py + (Math.random() - 0.5) * 120, 78, 0.85, e.dmg * 1.1); }
      } else if (cycle > 8 && e.state === 0 && phase > 0) { e.state = 1; e.t2 = 0.7; e.t = 0; }
      const dir = dist > 300 ? 1 : dist < 190 ? -0.6 : 0;
      return [nx * sp * dir - ny * sp * 0.4, ny * sp * dir + nx * sp * 0.4];
    }
    // La Madre del Vacío
    if (e.t > 3.2 - phase * 0.5) {
      e.t = 0; e.ang++;
      const move = e.ang % (3 + phase);
      if (move < 1) { ring(18 + phase * 6, 180, e.ang * 0.2); }
      else if (move < 2) { for (let k = 0; k < 4 + phase * 2; k++) this.telegraph(['zip', 'gelo', 'ojo', 'escupe'][Math.floor(Math.random() * (2 + phase))], e.x + (Math.random() - 0.5) * 320, e.y + (Math.random() - 0.5) * 320); g.fx.ring(e.x, e.y, 160, 0xb26bff); }
      else if (move < 3) { const a = Math.atan2(g.py - e.y, g.px - e.x); for (let k = -3; k <= 3; k++) g.enemyShot(e.x, e.y, a + k * 0.16, 300, e.dmg * 0.7); sfx('spit'); }
      else if (move < 4) { for (let k = 0; k < 6; k++) g.strike(g.px + (Math.random() - 0.5) * 420, g.py + (Math.random() - 0.5) * 420, 75, 0.9 + k * 0.08, e.dmg); }
      else { e.state = 1; e.t2 = 0.6; }
    }
    if (phase === 2) {
      e.dx += dt;
      if (e.dx > 0.22) { e.dx = 0; const a = g.time.now / 700; g.enemyShot(e.x, e.y, a, 160, e.dmg * 0.6); g.enemyShot(e.x, e.y, a + Math.PI, 160, e.dmg * 0.6); }
    }
    return [nx * sp, ny * sp];
  }
}
