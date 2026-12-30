/** Armas automáticas: cada tipo tiene su propia lógica; los proyectiles salen de una reserva. */
import Phaser from 'phaser';
import { TIER_CD, TIER_DMG, WEAPON } from '../data/content';
import { FRAMES, RES, img } from '../art/textures';
import { sfx } from '../core/audio';
import type { Stats, WeaponDef, WeaponSlot } from '../types';
import type { Enemy } from './enemies';
import type { GameScene } from './scene';
import { ARENA_H, ARENA_W } from './scene';

interface Eff { dmg: number; cd: number; range: number; crit: number; knock: number; count: number; pspeed: number; }
interface Weapon {
  def: WeaponDef; tier: number; idx: number; eff: Eff; s: Phaser.GameObjects.Image; g: Phaser.GameObjects.Image;
  cd: number; x: number; y: number; aim: number; recoil: number; t: number; tx: number; ty: number; state: number;
  extra: Phaser.GameObjects.Image[];
}
interface Proj {
  s: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number;
  life: number; dmg: number; crit: number; knock: number; pierce: number; bounce: number; boom: number;
  homing: number; r: number; tick: number; kind: string; hits: Set<number>; trail: number;
}
interface Deploy { kind: 'mine' | 'turret'; s: Phaser.GameObjects.Image; x: number; y: number; t: number; cd: number; w: Weapon; }

export const effective = (def: WeaponDef, tier: number, s: Stats): Eff => {
  const elem = def.tags.some((t) => t === 'fuego' || t === 'electrica' || t === 'energia');
  const melee = def.tags.includes('melee');
  const proj = Math.round(s.projectiles);
  return {
    dmg: def.dmg * TIER_DMG[tier] * Math.max(0.1, 1 + s.damage / 100) * (elem ? 1 + s.elemental / 100 : 1),
    cd: def.cd * TIER_CD[tier] / Math.max(0.35, 1 + s.atkSpeed / 100),
    range: def.range * Math.max(0.4, 1 + s.range / (melee ? 200 : 100)),
    crit: s.crit + def.crit,
    knock: def.knock,
    count: def.kind === 'flame' || def.kind === 'turret' ? def.count : def.count + proj + (def.kind === 'lightning' ? tier : 0),
    pspeed: def.pspeed * (1 + s.projSpeed / 100),
  };
};

export class Weapons {
  list: Weapon[] = [];
  private projs: Proj[] = [];
  private pool: Proj[] = [];
  private deploys: Deploy[] = [];
  private orbit = 0;
  private boost = 0;

  constructor(private g: GameScene) {}

  set(slots: WeaponSlot[]): void {
    for (const w of this.list) { w.s.destroy(); w.g.destroy(); w.extra.forEach((x) => x.destroy()); }
    this.list = slots.map((sl, idx) => {
      const def = WEAPON[sl.id];
      const col = ['g_white', 'g_green', 'g_blue', 'g_purple'][sl.tier];
      return {
        def, tier: sl.tier, idx, eff: effective(def, sl.tier, this.g.stats), s: img(this.g, 'w_' + def.id).setScale(0.78 / RES * (1 + sl.tier * 0.07)),
        g: img(this.g, col).setBlendMode(Phaser.BlendModes.ADD).setAlpha(sl.tier ? 0.55 : 0).setScale(0.55),
        cd: 0.3 + idx * 0.13, x: this.g.px, y: this.g.py, aim: 0, recoil: 0, t: 0, tx: 0, ty: 0, state: 0, extra: [],
      };
    });
  }

  refresh(): void { for (const w of this.list) w.eff = effective(w.def, w.tier, this.g.stats); }
  overclock(sec: number): void { this.boost = sec; }

  clear(): void {
    for (let i = this.projs.length - 1; i >= 0; i--) this.free(i);
    for (const d of this.deploys) d.s.destroy();
    this.deploys = [];
  }

  private roll(w: Weapon, mult = 1): [number, boolean] {
    const crit = Math.random() * 100 < w.eff.crit;
    return [w.eff.dmg * mult * (0.9 + Math.random() * 0.2) * (crit ? 1 + this.g.stats.critDmg / 100 : 1), crit];
  }

  private hit(w: Weapon, e: Enemy, fromX: number, fromY: number, mult = 1): void {
    const [d, c] = this.roll(w, mult);
    const a = Math.atan2(e.y - fromY, e.x - fromX);
    this.g.hurtEnemy(e, d, c, Math.cos(a) * w.eff.knock, Math.sin(a) * w.eff.knock);
  }

  private shoot(w: Weapon | null, frame: string, x: number, y: number, ang: number, o: Partial<Proj> & { speed: number; glowName: string }): void {
    let p = this.pool.pop();
    if (!p) p = { s: img(this.g, frame), glow: img(this.g, 'g_white').setBlendMode(Phaser.BlendModes.ADD), hits: new Set<number>() } as unknown as Proj;
    p.s.setTexture(FRAMES.get(frame)!, frame).setVisible(true).setScale(1 / RES).setRotation(ang).setPosition(x, y);
    p.glow.setTexture(FRAMES.get(o.glowName)!, o.glowName).setVisible(true).setAlpha(0.75).setPosition(x, y).setScale((o.r ?? 8) / 17);
    Object.assign(p, { x, y, vx: Math.cos(ang) * o.speed, vy: Math.sin(ang) * o.speed, life: 1, dmg: 0, crit: 0, knock: 0, pierce: 0, bounce: 0, boom: 0, homing: 0, r: 8, tick: 0, kind: '', trail: 0 }, o);
    p.hits.clear();
    if (w) { p.crit = w.eff.crit; p.dmg = w.eff.dmg; p.knock = w.eff.knock; p.kind = w.def.kind; }
    this.projs.push(p);
  }

  private free(i: number): void {
    const p = this.projs[i];
    p.s.setVisible(false); p.glow.setVisible(false);
    this.pool.push(p);
    this.projs[i] = this.projs[this.projs.length - 1];
    this.projs.pop();
  }

  update(dt: number): void {
    const g = this.g, n = this.list.length;
    this.orbit += dt;
    this.boost = Math.max(0, this.boost - dt);
    const rate = this.boost > 0 ? 2 : 1;
    for (const w of this.list) {
      const slot = w.idx / Math.max(1, n) * Math.PI * 2 - Math.PI / 2 + (n === 1 ? Math.PI / 2 : 0);
      let hx = g.px + Math.cos(slot) * 54, hy = g.py + Math.sin(slot) * 46 + Math.sin(this.orbit * 3 + w.idx) * 3;
      w.cd -= dt * rate; w.recoil *= Math.max(0, 1 - 10 * dt);
      const e = g.enemies.nearest(hx, hy, w.eff.range);
      let show = true;
      let rot: number | null = null;

      switch (w.def.kind) {
        case 'saw': {
          const count = w.eff.count;
          const radius = Math.max(70, w.eff.range * 0.8);
          while (w.extra.length < count - 1) w.extra.push(img(g, 'w_sierra').setScale(0.7 / RES));
          for (let k = 0; k < count; k++) {
            const a = this.orbit * (4.2 + w.tier * 0.4) + slot + k * Math.PI * 2 / count;
            // el brazo se abre y se cierra para barrer también a los que se pegan al cuerpo
            const rr = radius * (0.68 + 0.32 * Math.sin(this.orbit * 3.1 + k * 2));
            const x = g.px + Math.cos(a) * rr, y = g.py + Math.sin(a) * rr;
            const o = k === 0 ? w.s : w.extra[k - 1];
            o.setPosition(x, y).setDepth(y + 1).rotation += dt * 14;
            if (k === 0) w.g.setPosition(x, y).setDepth(y);
            const bite = (en: Enemy) => {
              if ((en.touch[w.idx] ?? 0) > this.orbit) return;
              en.touch[w.idx] = this.orbit + w.eff.cd / rate;
              this.hit(w, en, g.px, g.py); sfx('saw');
              g.fx.burst(x, y, 0xffe066, 3, 160, 'spark', 0.35);
            };
            g.enemies.forNear(x, y, 26, bite);
            g.enemies.forNear((x + g.px) / 2, (y + g.py) / 2, 22, bite);
          }
          continue;
        }
        case 'drone': {
          const t = g.enemies.nearest(g.px, g.py, w.eff.range);
          let gx = hx + Math.cos(this.orbit * 1.3 + w.idx) * 40, gy = hy - 34 + Math.sin(this.orbit * 1.7 + w.idx) * 22;
          if (t) { const a = Math.atan2(g.py - t.y, g.px - t.x); gx = t.x + Math.cos(a) * 130; gy = t.y + Math.sin(a) * 130; }
          w.x += (gx - w.x) * Math.min(1, dt * 3.2); w.y += (gy - w.y) * Math.min(1, dt * 3.2);
          const target = g.enemies.nearest(w.x, w.y, 260);
          if (target) {
            w.aim = Math.atan2(target.y - w.y, target.x - w.x);
            if (w.cd <= 0) {
              w.cd = w.eff.cd;
              for (let k = 0; k < w.eff.count; k++) this.shoot(w, 'p_pew', w.x, w.y, w.aim + (k - (w.eff.count - 1) / 2) * 0.14, { speed: w.eff.pspeed, glowName: 'g_yellow', life: 0.55 });
              sfx('pew');
            }
          }
          w.s.setPosition(w.x, w.y + Math.sin(this.orbit * 22) * 1.5).setRotation(Math.cos(w.aim) < 0 ? w.aim - Math.PI : w.aim).setFlipX(Math.cos(w.aim) < 0).setDepth(w.y + 60);
          w.g.setPosition(w.x, w.y).setDepth(w.y);
          continue;
        }
        case 'sword': {
          if (w.state > 0) {
            w.state -= dt;
            const k = 1 - w.state / 0.18;
            const a = w.aim - 1.3 + k * 2.6;
            hx = g.px + Math.cos(a) * 62; hy = g.py + Math.sin(a) * 62; rot = a;
          } else if (w.cd <= 0 && e) {
            w.cd = w.eff.cd; w.state = 0.18; sfx('swish');
            const base = Math.atan2(e.y - g.py, e.x - g.px);
            w.aim = base;
            for (let k = 0; k < w.eff.count; k++) {
              const a = base + k * Math.PI * 2 / w.eff.count;
              const reach = w.eff.range;
              g.fx.spawn('slash', g.px + Math.cos(a) * 16, g.py + Math.sin(a) * 16, { rot: a, scale: reach / 105, end: reach / 88, life: 0.18, add: true, depth: g.py + 40 });
              g.enemies.forNear(g.px, g.py, reach, (en) => {
                if (Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(en.y - g.py, en.x - g.px) - a)) < 1.25) this.hit(w, en, g.px, g.py);
              });
            }
          }
          break;
        }
        case 'hammer': {
          if (w.state > 0) {
            w.state -= dt;
            const k = 1 - Math.max(0, w.state) / 0.3;
            hx += (w.tx - hx) * k; hy += (w.ty - hy) * k - Math.sin(k * Math.PI) * 60;
            rot = -1.9 + k * 3.4;
            if (w.state <= 0) {
              const rad = 74 * (1 + this.g.stats.range / 200) * (1 + w.tier * 0.1);
              sfx('hammer'); g.fx.shake(0.006, 110); g.fx.ring(w.tx, w.ty, rad, 0xc9a2ff); g.fx.flash(w.tx, w.ty, 'g_purple', 1.6);
              g.fx.burst(w.tx, w.ty, 0xbda88a, 8, 220);
              g.enemies.forNear(w.tx, w.ty, rad, (en) => { this.hit(w, en, w.tx, w.ty); if (en.alive && !en.boss) en.stun = 0.6; });
              for (let k2 = 1; k2 < w.eff.count; k2++) {
                const o = g.enemies.nearest(w.tx + (Math.random() - 0.5) * 200, w.ty + (Math.random() - 0.5) * 200, 200);
                if (o) { g.fx.ring(o.x, o.y, rad * 0.7, 0xc9a2ff); g.enemies.forNear(o.x, o.y, rad * 0.7, (en) => this.hit(w, en, o.x, o.y, 0.6)); }
              }
            }
          } else if (w.cd <= 0 && e) { w.cd = w.eff.cd; w.state = 0.3; w.tx = e.x; w.ty = e.y; }
          break;
        }
        case 'blades': {
          if (w.state > 0) {
            w.state -= dt;
            const k = 1 - Math.max(0, w.state) / 0.28;
            const f = Math.sin(k * Math.PI);
            hx += (w.tx - hx) * f; hy += (w.ty - hy) * f; rot = w.aim + (k > 0.5 ? Math.PI : 0);
            g.enemies.forNear(hx, hy, 24, (en) => {
              if ((en.touch[w.idx] ?? 0) > this.orbit) return;
              en.touch[w.idx] = this.orbit + 0.2;
              this.hit(w, en, g.px, g.py);
            });
            if (Math.random() < 0.5) g.fx.spawn('g_white', hx, hy, { life: 0.15, scale: 0.3, add: true });
          } else if (w.cd <= 0 && e) {
            w.cd = w.eff.cd; w.state = 0.28; w.tx = e.x; w.ty = e.y; w.aim = Math.atan2(e.y - hy, e.x - hx); sfx('swish');
            const used = new Set([e.uid]);
            for (let k = 1; k < w.eff.count; k++) {
              const o = g.enemies.nearest(hx, hy, w.eff.range, used);
              if (!o) break;
              used.add(o.uid);
              this.shoot(w, 'p_blade', hx, hy, Math.atan2(o.y - hy, o.x - hx), { speed: 620, glowName: 'g_white', pierce: 1, life: w.eff.range / 560 });
            }
          }
          break;
        }
        default: {
          if (w.def.kind === 'turret') {
            if (w.cd <= 0 && g.enemies.list.length) { w.cd = w.eff.cd; this.deploy('turret', g.px, g.py + 10, w); sfx('click'); }
          } else if (w.def.kind === 'mine') {
            if (w.cd <= 0 && g.enemies.list.length) {
              w.cd = w.eff.cd;
              for (let k = 0; k < w.eff.count; k++) this.deploy('mine', Phaser.Math.Clamp(g.px + (Math.random() - 0.5) * 170, 30, ARENA_W - 30), Phaser.Math.Clamp(g.py + (Math.random() - 0.5) * 170, 30, ARENA_H - 30), w);
              sfx('click');
            }
          } else if (e) {
            w.aim = Math.atan2(e.y - hy, e.x - hx);
            if (w.cd <= 0) { w.cd = w.eff.cd; w.recoil = 10; this.fire(w, hx + Math.cos(w.aim) * 24, hy + Math.sin(w.aim) * 24, e); }
          }
          if (e) rot = w.aim;
        }
      }
      // colocación del arma alrededor del personaje
      w.x = hx - Math.cos(w.aim) * w.recoil; w.y = hy - Math.sin(w.aim) * w.recoil;
      const a = rot ?? (Math.cos(slot) < -0.1 ? Math.PI : 0);
      const flip = Math.cos(a) < 0 && (w.def.kind !== 'sword' || w.state <= 0);
      w.s.setPosition(w.x, w.y).setRotation(a).setFlipY(flip).setDepth(w.y + (Math.sin(slot) > 0 ? 20 : -20)).setVisible(show);
      w.g.setPosition(w.x, w.y).setDepth(w.s.depth - 1);
    }
    this.updateProjectiles(dt);
    this.updateDeploys(dt, rate);
  }

  private fire(w: Weapon, x: number, y: number, e: Enemy): void {
    const g = this.g, f = w.eff, a = w.aim;
    sfx(w.def.sfx);
    const spread = (gap: number, fn: (ang: number, k: number) => void) => { for (let k = 0; k < f.count; k++) fn(a + (k - (f.count - 1) / 2) * gap, k); };
    const life = (mult = 1.15) => f.range * mult / f.pspeed;
    const muzzle = (gl: string) => g.fx.flash(x, y, gl, 0.45, 0.1);
    switch (w.def.kind) {
      case 'bullet': muzzle('g_pink'); spread(0.13, (an) => this.shoot(w, 'p_bullet', x, y, an, { speed: f.pspeed, glowName: 'g_pink', life: life() })); break;
      case 'pellets': muzzle('g_yellow'); spread(0.13, (an) => this.shoot(w, 'p_pellet', x, y, an + (Math.random() - 0.5) * 0.08, { speed: f.pspeed * (0.85 + Math.random() * 0.3), glowName: 'g_yellow', life: life(1) })); break;
      case 'plasma': muzzle('g_green'); spread(0.2, (an) => this.shoot(w, 'p_plasma', x, y, an, { speed: f.pspeed, glowName: 'g_green', r: 13, boom: 62, life: life() })); break;
      case 'cannon': muzzle('g_orange'); g.fx.shake(0.004, 90); spread(0.3, (an) => this.shoot(w, 'p_cannon', x, y, an, { speed: f.pspeed, glowName: 'g_orange', r: 27, pierce: 99, life: life(1.3) })); break;
      case 'rocket': muzzle('g_orange'); spread(0.35, (an) => this.shoot(w, 'p_rocket', x, y, an, { speed: f.pspeed, glowName: 'g_orange', r: 11, boom: 88, homing: 5, life: life(1.6) })); break;
      case 'bolt': muzzle('g_blue'); spread(0.1, (an) => this.shoot(w, 'p_bolt', x, y, an, { speed: f.pspeed, glowName: 'g_blue', pierce: 2 + w.tier, life: life() })); break;
      case 'orb': spread(0.5, (an) => this.shoot(w, 'p_orb', x, y, an, { speed: f.pspeed, glowName: 'g_blue', r: 22, pierce: 999, life: 2.4 })); break;
      case 'bouncer': spread(0.3, (an) => this.shoot(w, 'w_disco', x, y, an, { speed: f.pspeed, glowName: 'g_green', r: 15, bounce: 3 + w.tier, life: 2 })); break;
      case 'lightning': {
        const used = new Set<number>();
        let fx = x, fy = y, t: Enemy | null = e, mult = 1;
        for (let k = 0; k < f.count && t; k++) {
          used.add(t.uid);
          g.fx.lightning(fx, fy, t.x, t.y);
          g.fx.flash(t.x, t.y, 'g_blue', 0.8);
          fx = t.x; fy = t.y;
          this.hit(w, t, x, y, mult); mult *= 0.85;
          t = g.enemies.nearest(fx, fy, 170, used);
        }
        break;
      }
      case 'rail': {
        for (let k = 0; k < f.count; k++) {
          const an = a + (k - (f.count - 1) / 2) * 0.16;
          const ex = x + Math.cos(an) * f.range, ey = y + Math.sin(an) * f.range;
          g.fx.beam(x, y, ex, ey, 0xff6bf2, 7);
          for (let i = g.enemies.list.length - 1; i >= 0; i--) {
            const t = g.enemies.list[i];
            if (!t?.alive) continue;
            const along = (t.x - x) * Math.cos(an) + (t.y - y) * Math.sin(an);
            const off = Math.abs(-(t.x - x) * Math.sin(an) + (t.y - y) * Math.cos(an));
            if (along > 0 && along < f.range && off < t.r + 12) { this.hit(w, t, x, y); g.fx.flash(t.x, t.y, 'g_pink', 0.7); }
          }
        }
        g.fx.shake(0.004, 80);
        break;
      }
      case 'flame': {
        for (let i = 0; i < (g.fx.low ? 1 : 3); i++) {
          const an = a + (Math.random() - 0.5) * 0.6, v = f.range * (2 + Math.random() * 0.8);
          g.fx.spawn(i === 2 ? 'g_yellow' : 'g_orange', x, y, { vx: Math.cos(an) * v, vy: Math.sin(an) * v, life: 0.42, scale: 0.15, end: 0.75, add: true, drag: 1.5 });
        }
        g.enemies.forNear(g.px, g.py, f.range + 30, (t) => {
          if (Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(t.y - y, t.x - x) - a)) > 0.42) return;
          if (Math.hypot(t.x - x, t.y - y) > f.range + t.r) return;
          t.burn = 2; t.burnDps = Math.max(t.burnDps, f.dmg * 1.3);
          this.hit(w, t, x, y);
        });
        break;
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const g = this.g;
    for (let i = this.projs.length - 1; i >= 0; i--) {
      const p = this.projs[i];
      p.life -= dt;
      if (p.homing) {
        const t = g.enemies.nearest(p.x, p.y, 260);
        if (t) {
          const sp = Math.hypot(p.vx, p.vy), cur = Math.atan2(p.vy, p.vx);
          const next = Phaser.Math.Angle.RotateTo(cur, Math.atan2(t.y - p.y, t.x - p.x), p.homing * dt);
          p.vx = Math.cos(next) * sp; p.vy = Math.sin(next) * sp; p.s.rotation = next;
        }
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.s.setPosition(p.x, p.y).setDepth(p.y + 30);
      p.glow.setPosition(p.x, p.y).setDepth(p.y + 29);
      if (p.kind === 'bouncer') p.s.rotation += dt * 18;
      if (p.kind === 'rocket' && (p.trail -= dt) <= 0) { p.trail = 0.04; g.fx.spawn('smoke', p.x, p.y, { life: 0.35, scale: 0.25, end: 0.6, alpha: 0.5 }); }
      if (p.kind === 'orb') {
        p.s.rotation += dt * 6;
        if ((p.tick -= dt) <= 0) {
          p.tick = 0.3;
          let zaps = 0;
          g.enemies.forNear(p.x, p.y, 75, (t) => {
            if (zaps++ > 4) return;
            g.fx.lightning(p.x, p.y, t.x, t.y, 0x6fb7ff, 2.5);
            const crit = Math.random() * 100 < p.crit;
            g.hurtEnemy(t, p.dmg * (crit ? 1 + g.stats.critDmg / 100 : 1), crit, 0, 0);
          });
        }
      }
      let dead = p.life <= 0 || p.x < -40 || p.y < -40 || p.x > ARENA_W + 40 || p.y > ARENA_H + 40;
      if (!dead && p.kind !== 'orb') {
        let target: Enemy | null = null;
        g.enemies.forNear(p.x, p.y, p.r, (t) => { if (!target && !p.hits.has(t.uid)) target = t; });
        const t = target as Enemy | null;
        if (t) {
          p.hits.add(t.uid);
          if (p.boom) dead = true;
          else {
            const crit = Math.random() * 100 < p.crit;
            const a = Math.atan2(p.vy, p.vx);
            g.hurtEnemy(t, p.dmg * (0.9 + Math.random() * 0.2) * (crit ? 1 + g.stats.critDmg / 100 : 1), crit, Math.cos(a) * p.knock, Math.sin(a) * p.knock);
            g.fx.spawn('spark', p.x, p.y, { life: 0.15, scale: 0.7, end: 0.2, add: true });
            if (p.bounce > 0) {
              p.bounce--;
              const nx = g.enemies.nearest(p.x, p.y, 260, p.hits);
              if (nx) { const sp = Math.hypot(p.vx, p.vy), an = Math.atan2(nx.y - p.y, nx.x - p.x); p.vx = Math.cos(an) * sp; p.vy = Math.sin(an) * sp; p.life = 1; }
              else dead = true;
            } else if (p.pierce > 0) p.pierce--;
            else dead = true;
          }
        }
      }
      if (dead) {
        if (p.boom) this.explode(p.x, p.y, p.boom * (1 + g.stats.range / 250), p.dmg, p.crit, p.knock);
        this.free(i);
      }
    }
  }

  explode(x: number, y: number, radius: number, dmg: number, critChance: number, knock: number): void {
    const g = this.g;
    g.fx.explosion(x, y, radius);
    sfx('boom');
    g.fx.shake(0.004, 100);
    g.enemies.forNear(x, y, radius, (t) => {
      const crit = Math.random() * 100 < critChance;
      const a = Math.atan2(t.y - y, t.x - x);
      g.hurtEnemy(t, dmg * (crit ? 1 + g.stats.critDmg / 100 : 1), crit, Math.cos(a) * knock, Math.sin(a) * knock);
    });
  }

  private deploy(kind: 'mine' | 'turret', x: number, y: number, w: Weapon): void {
    const max = kind === 'mine' ? 6 + w.tier * 2 + w.eff.count : 1 + Math.floor(w.tier / 2) + Math.round(this.g.stats.projectiles);
    const same = this.deploys.filter((d) => d.w === w);
    if (same.length >= max) { same[0].s.destroy(); this.deploys.splice(this.deploys.indexOf(same[0]), 1); }
    const s = img(this.g, 'w_' + (kind === 'mine' ? 'minas' : 'torreta'), x, y).setScale((kind === 'mine' ? 0.6 : 0.95) / RES).setDepth(kind === 'mine' ? 3 : y);
    this.deploys.push({ kind, s, x, y, t: 0, cd: 0.4, w });
    this.g.fx.ring(x, y, 30, 0xffffff, 0.25);
  }

  private updateDeploys(dt: number, rate: number): void {
    const g = this.g;
    for (let i = this.deploys.length - 1; i >= 0; i--) {
      const d = this.deploys[i];
      d.t += dt;
      let gone = false;
      if (d.kind === 'mine') {
        d.s.setScale((0.6 + Math.sin(d.t * 8) * 0.04) / RES);
        if (d.t > 0.45) {
          let near = false;
          g.enemies.forNear(d.x, d.y, 26, () => { near = true; });
          if (near) { this.explode(d.x, d.y, 82 * (1 + d.w.tier * 0.12), d.w.eff.dmg, d.w.eff.crit, d.w.eff.knock); gone = true; }
        }
        if (d.t > 14) gone = true;
      } else {
        d.cd -= dt * rate;
        const t = g.enemies.nearest(d.x, d.y, d.w.eff.range * 0.8);
        if (t) {
          const a = Math.atan2(t.y - d.y, t.x - d.x);
          d.s.setRotation(Math.cos(a) < 0 ? a - Math.PI : a).setFlipX(Math.cos(a) < 0);
          if (d.cd <= 0) {
            d.cd = 0.42 * d.w.eff.cd / d.w.def.cd;
            this.shoot(d.w, 'p_pew', d.x, d.y - 4, a, { speed: d.w.eff.pspeed, glowName: 'g_blue', life: 0.7 });
            sfx('pew');
          }
        }
        d.s.setAlpha(d.t > 7 ? 0.4 + Math.abs(Math.sin(d.t * 14)) * 0.6 : 1);
        if (d.t > 8.5) { g.fx.burst(d.x, d.y, 0x8ad1ff, 6, 150); gone = true; }
      }
      if (gone) { d.s.destroy(); this.deploys.splice(i, 1); }
    }
  }
}
