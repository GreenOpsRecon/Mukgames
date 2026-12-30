/** Escena de combate: jugador, oleadas, botín, peligros y cámara. */
import Phaser from 'phaser';
import { BIOME, CHARACTER, CONSUMABLES, ENEMY, ITEM, ITEMS } from '../data/content';
import { PROPS, paintGround, rng } from '../art/world';
import { PROP_ORIGIN, RES, bakeAtlas, img, setFrame } from '../art/textures';
import { setMusic, sfx } from '../core/audio';
import { input } from '../core/input';
import { markSeen, save } from '../core/save';
import type { Mods, Stats } from '../types';
import { Enemies, type Enemy } from './enemies';
import { Fx } from './fx';
import { bossFor, computeStats, waveDuration, xpNeed, type RunData } from './run';
import { Weapons } from './weapons';

export const ARENA_W = 2200;
export const ARENA_H = 1650;
const GROUND_SCALE = 0.75;

export interface Hooks {
  levelUp(): void;
  waveEnd(): void;
  death(): void;
  victory(): void;
  banner(text: string, sub?: string): void;
  toast(text: string): void;
  ready(): void;
}

interface Gem { s: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; v: number; t: number; pull: boolean; kind: 'gem' | 'fruit' | 'chest'; }
interface Shot { s: Phaser.GameObjects.Image; g: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; dmg: number; life: number; }
interface Hazard { kind: 'fire' | 'poison'; s: Phaser.GameObjects.Image; x: number; y: number; r: number; t: number; dmg: number; }
interface Strike { x: number; y: number; r: number; t: number; max: number; dmg: number; a: Phaser.GameObjects.Image; b: Phaser.GameObjects.Image; after?: () => void; friendly: boolean; }

export class GameScene extends Phaser.Scene {
  run!: RunData;
  hooks!: Hooks;
  stats!: Stats;
  enemies!: Enemies;
  weapons!: Weapons;
  fx!: Fx;

  px = ARENA_W / 2; py = ARENA_H / 2;
  private vx = 0; private vy = 0;
  private hero!: Phaser.GameObjects.Image;
  private shadow!: Phaser.GameObjects.Image;
  private aura!: Phaser.GameObjects.Image;
  private bubble!: Phaser.GameObjects.Image;
  private follow!: Phaser.GameObjects.Zone;
  private face = 1;
  private walk = 0;
  private hurtT = 0;
  invuln = 0;
  shield = 0;
  abilityCd = 0;
  private dashT = 0; private dashX = 1; private dashY = 0; private dashHits = new Set<number>();
  private barrierT = 0;
  private regenAcc = 0;
  private temp: Mods = {};

  private gems: Gem[] = []; private gemPool: Phaser.GameObjects.Image[] = [];
  private shots: Shot[] = []; private shotPool: Shot[] = [];
  private hazards: Hazard[] = [];
  private strikes: Strike[] = [];
  private blockers: { x: number; y: number; r: number }[] = [];
  private splats: Phaser.GameObjects.Image[] = [];
  private motes: Phaser.GameObjects.Image[] = [];

  timeLeft = 20; private duration = 20;
  clearing = false; private clearT = 0;
  private over = false;
  private dead = 0;
  boss: Enemy | null = null; private bossId: string | null = null; private bossDown = false;
  private eliteT = 0; private golden = false;
  private matsFrac = 0; private xpFrac = 0;
  private levelDelay = 0;
  waveKills = 0;
  private slowFrames = 0;
  private started = false;

  constructor() { super('game'); }

  init(data: { run: RunData; hooks: Hooks }): void { this.run = data.run; this.hooks = data.hooks; }

  create(): void {
    bakeAtlas(this);
    const biome = BIOME[this.run.biome];
    Object.assign(this, {
      gems: [], gemPool: [], shots: [], shotPool: [], hazards: [], strikes: [], blockers: [], splats: [], motes: [],
      px: ARENA_W / 2, py: ARENA_H / 2, vx: 0, vy: 0, over: false, dead: 0, boss: null, bossDown: false, started: false,
      regenAcc: 0, dashT: 0, barrierT: 0, hurtT: 0, levelDelay: 0, slowFrames: 0, matsFrac: 0, xpFrac: 0, walk: 0, face: 1,
    });

    // suelo
    const key = 'ground-' + biome.id;
    if (!this.textures.exists(key)) this.textures.addCanvas(key, paintGround(biome, ARENA_W, ARENA_H, GROUND_SCALE, 7 + biome.music * 131));
    this.add.image(0, 0, key).setOrigin(0).setScale(1 / GROUND_SCALE).setDepth(-10);

    // decorado
    const R = rng(99 + biome.music * 17);
    const placed: [number, number][] = [];
    const place = (id: string, x: number, y: number, scale: number) => {
      const p = PROPS[id];
      img(this, 'prop_' + id, x, y).setOrigin(...PROP_ORIGIN[id]).setScale(scale / RES).setDepth(y).setFlipX(R() > 0.5);
      img(this, 'shadow', x, y - 2).setDisplaySize(p.w * scale * 0.95, p.w * scale * 0.34).setDepth(0);
      if (p.r) this.blockers.push({ x, y: y - p.r * scale * 0.55, r: p.r * scale * 0.85 });
    };
    for (let tries = 0; placed.length < 46 && tries < 600; tries++) {
      const x = 90 + R() * (ARENA_W - 180), y = 160 + R() * (ARENA_H - 220);
      if (Math.hypot(x - ARENA_W / 2, y - ARENA_H / 2) < 260) continue;
      if (placed.some(([a, b]) => Math.hypot(a - x, b - y) < 170)) continue;
      placed.push([x, y]);
      place(biome.props[Math.floor(R() * biome.props.length)], x, y, 0.75 + R() * 0.35);
    }
    for (let x = 30; x < ARENA_W; x += 120) { // muralla natural
      place(biome.props[x % biome.props.length === 0 ? 0 : 1], x + R() * 40, 74 + R() * 24, 1);
      place(biome.props[0], x + R() * 40, ARENA_H + 26 + R() * 16, 1);
    }

    this.fx = new Fx(this);
    this.shadow = img(this, 'shadow').setDisplaySize(62, 26).setDepth(1);
    this.aura = img(this, 'g_white').setBlendMode(Phaser.BlendModes.ADD).setAlpha(biome.dark ? 0.3 : 0.16).setTint(CHARACTER[this.run.char].color).setDisplaySize(220, 220).setDepth(2);
    this.hero = img(this, `h_${this.run.char}_idle`, this.px, this.py).setScale(0.82 / RES);
    this.bubble = img(this, 'ring', this.px, this.py).setTint(0x7fd1ff).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.follow = this.add.zone(this.px, this.py, 1, 1);

    // oscuridad ambiental y motas
    for (let i = 0; i < 26; i++) {
      this.motes.push(img(this, 'dot', Math.random() * ARENA_W, Math.random() * ARENA_H).setTint(biome.particle).setAlpha(0.5).setScale(0.2 + Math.random() * 0.3).setBlendMode(Phaser.BlendModes.ADD).setDepth(90000));
    }

    this.enemies = new Enemies(this);
    this.weapons = new Weapons(this);

    this.cameras.main.setBounds(0, -40, ARENA_W, ARENA_H + 80).startFollow(this.follow, false, 0.12, 0.12);
    this.cameras.main.setBackgroundColor(biome.edge);
    this.fitCamera();
    this.scale.on('resize', this.fitCamera, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.fitCamera, this));

    this.startWave();
    this.hooks.ready();
  }

  private fitCamera(): void {
    const { width, height } = this.scale.gameSize;
    const zoom = Phaser.Math.Clamp(Math.sqrt((width * height) / (1180 * 700)), Math.max(width / ARENA_W, height / ARENA_H), 4);
    this.cameras.main.setZoom(zoom);
  }

  // ---------------------------------------------------------------- oleadas
  startWave(): void {
    const r = this.run;
    this.temp = {};
    this.shield = 0;
    for (const id of r.consumables) {
      const c = CONSUMABLES.find((x) => x.id === id)!;
      for (const k in c.mods) this.temp[k as keyof Mods] = (this.temp[k as keyof Mods] ?? 0) + c.mods[k as keyof Mods]!;
      this.shield += c.shield ?? 0;
    }
    r.consumables = [];
    if (r.char === 'engra' && r.wave > 1 && r.wave % 3 === 1) {
      const up = r.weapons.filter((w) => w.tier < 3);
      if (up.length) { const w = up[Math.floor(Math.random() * up.length)]; w.tier++; this.hooks.toast('¡Engra mejora un arma!'); }
    }
    this.stats = computeStats(r, this.temp);
    r.hp = this.stats.maxHp;
    this.weapons.set(r.weapons);
    this.duration = this.timeLeft = waveDuration(r.wave);
    this.clearing = false; this.clearT = 0; this.waveKills = 0;
    this.eliteT = 9 + Math.random() * 6;
    this.golden = Math.random() < 0.22 && r.wave > 1;
    this.invuln = 1;
    this.abilityCd = 2;
    this.boss = null; this.bossDown = false;
    this.bossId = bossFor(r.wave);
    if (this.bossId) {
      this.duration = this.timeLeft = 90;
      const [x, y] = this.spawnPoint(360);
      this.enemies.telegraph(this.bossId, x, y);
      sfx('boss');
      this.hooks.banner('¡JEFE!', ENEMY[this.bossId].name);
    } else if (r.wave === 5) {
      const [x, y] = this.spawnPoint(360);
      this.enemies.telegraph('mole', x, y, true, 1.2);
      this.hooks.banner('RONDA 5', '¡Mini jefe a la vista!');
    } else this.hooks.banner('RONDA ' + r.wave, r.wave === 1 ? BIOME[r.biome].name : undefined);
    sfx('wave');
    setMusic(BIOME[r.biome].music, this.bossId ? 2 : 1);
    this.started = true;
  }

  waveProgress(): number { return 1 - this.timeLeft / this.duration; }

  spawnPoint(min = 280): [number, number] {
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2, d = min + Math.random() * 320;
      const x = this.px + Math.cos(a) * d, y = this.py + Math.sin(a) * d;
      if (x > 80 && y > 110 && x < ARENA_W - 80 && y < ARENA_H - 80) return [x, y];
    }
    return [this.px < ARENA_W / 2 ? ARENA_W - 160 : 160, this.py < ARENA_H / 2 ? ARENA_H - 160 : 160];
  }

  onBoss(e: Enemy): void { this.boss = e; sfx('boss'); }

  private endWave(): void {
    this.clearing = true;
    this.clearT = 1.7;
    this.enemies.clearWarnings();
    for (let i = this.enemies.list.length - 1; i >= 0; i--) {
      const e = this.enemies.list[i];
      this.fx.burst(e.x, e.y, e.def.color, 4, 160);
      this.enemies.remove(e);
    }
    this.boss = null;
    this.clearDangers();
    for (const g of this.gems) g.pull = true;
    this.hooks.banner('¡RONDA SUPERADA!', `${this.waveKills} enemigos eliminados`);
    sfx('level');
    setMusic(BIOME[this.run.biome].music, 0);
  }

  private clearDangers(): void {
    for (const s of this.shots) { s.s.setVisible(false); s.g.setVisible(false); this.shotPool.push(s); }
    this.shots = [];
    for (const h of this.hazards) h.s.destroy();
    this.hazards = [];
    for (const k of this.strikes) { k.a.destroy(); k.b.destroy(); }
    this.strikes = [];
  }

  // ---------------------------------------------------------------- daño
  hurtEnemy(e: Enemy, dmg: number, crit: boolean, kx: number, ky: number, dot = false): void {
    if (!e.alive) return;
    const real = Math.max(1, Math.round(dmg - (dot ? 0 : e.def.armor ?? 0)));
    const dealt = Math.min(real, Math.ceil(e.hp));
    e.hp -= real;
    this.run.damage += dealt;
    if (!dot) {
      e.flash = 0.07;
      const resist = e.boss ? 0.04 : e.def.behavior === 'tank' || e.elite ? 0.3 : 1;
      e.kx += kx * resist; e.ky += ky * resist;
      sfx(crit ? 'crit' : 'hit');
      if (this.stats.lifesteal > 0 && Math.random() * 100 < this.stats.lifesteal) this.heal(1, false);
    }
    this.fx.number(e.x, e.y - e.r, crit ? real + '!' : real, crit ? 0xffd23f : dot ? 0xff9a3c : 0xffffff, crit ? 0.85 : 0.58);
    if (crit) this.fx.spawn('spark', e.x, e.y, { life: 0.22, scale: 1.3, end: 0.3, tint: 0xffd23f, add: true });
    if (e.hp <= 0) this.killEnemy(e);
  }

  killEnemy(e: Enemy, byPlayer = true): void {
    if (!e.alive) return;
    const { x, y, def, elite } = e;
    this.enemies.remove(e);
    this.fx.burst(x, y, def.color, e.boss ? 40 : elite ? 18 : 7, e.boss ? 420 : 220);
    this.fx.flash(x, y, 'g_white', e.r / 34, 0.14);
    const sp = img(this, 'splat', x, y + e.r * 0.5).setTint(def.color).setAlpha(0.42).setDepth(0).setScale(e.r / 26).setRotation(Math.random() * 6.3);
    this.splats.push(sp);
    if (this.splats.length > (this.fx.low ? 14 : 45)) this.splats.shift()!.destroy();
    sfx('die');
    if (!byPlayer) return;
    this.run.kills++; this.waveKills++;
    if (def.behavior === 'splitter') for (const s of [-1, 1]) { const c = this.enemies.spawn('gelin', x + s * 18, y); c.kx = s * 260; }
    if (def.behavior === 'cloud') this.hazard('poison', x, y, 55, 4, e.dmg * 0.7);
    if (def.id === 'dorado') { this.run.golden++; this.hooks.toast('¡Áureo cazado!'); }
    const mats = def.mats * (elite ? 5 : 1);
    const pieces = Math.min(e.boss ? 30 : 8, mats);
    for (let i = 0; i < pieces; i++) this.drop('gem', x, y, mats / pieces);
    if (Math.random() < 0.012 * (1 + this.stats.luck / 100)) this.drop('fruit', x, y, 0);
    if (elite && def.id !== 'dorado') this.drop('chest', x, y, 0);
    if (e.boss) {
      this.run.bosses++;
      this.boss = null; this.bossDown = true;
      for (let i = 0; i < 5; i++) this.fx.explosion(x + (Math.random() - 0.5) * 160, y + (Math.random() - 0.5) * 160, 90 + Math.random() * 60);
      sfx('boom'); this.fx.shake(0.02, 600);
      this.drop('chest', x, y, 0);
    }
  }

  hurtPlayer(dmg: number): void {
    if (this.invuln > 0 || this.over || this.clearing) return;
    if (Math.random() * 100 < this.stats.dodge) {
      this.invuln = 0.35; sfx('dodge');
      this.fx.number(this.px, this.py - 40, '-0', 0x7df9ff);
      return;
    }
    if (this.shield > 0) { this.shield--; this.invuln = 0.6; this.fx.ring(this.px, this.py, 60, 0x7fd1ff); sfx('click'); return; }
    const a = this.stats.armor;
    const real = Math.max(1, Math.round(dmg * (a >= 0 ? 15 / (15 + a) : 1 - a * 0.06)));
    this.run.hp -= real;
    this.invuln = 0.55; this.hurtT = 0.3;
    sfx('hurt');
    this.fx.number(this.px, this.py - 40, '-' + real, 0xff5d6c, 0.8);
    this.fx.burst(this.px, this.py, 0xff4d6d, 8, 200);
    this.fx.shake(0.01, 160);
    this.cameras.main.flash(120, 120, 10, 30, true);
    if (this.run.hp <= 0) this.die();
  }

  private die(): void {
    if (!this.run.revived && this.run.items.includes('fenix')) {
      this.run.revived = true;
      this.run.hp = Math.round(this.stats.maxHp * 0.6);
      this.invuln = 3;
      this.fx.explosion(this.px, this.py, 240);
      this.enemies.forNear(this.px, this.py, 260, (e) => this.hurtEnemy(e, 80 + this.run.wave * 12, false, (e.x - this.px) * 6, (e.y - this.py) * 6));
      this.hooks.banner('¡RENACES!', ITEM.fenix.name);
      return;
    }
    this.run.hp = 0;
    this.over = true;
    this.dead = 1.6;
    sfx('dead');
    this.fx.burst(this.px, this.py, CHARACTER[this.run.char].color, 36, 380);
    this.fx.ring(this.px, this.py, 220, 0xffffff, 0.7);
    this.fx.shake(0.02, 500);
    setMusic(BIOME[this.run.biome].music, 0);
  }

  heal(n: number, show = true): void {
    if (this.run.hp >= this.stats.maxHp) return;
    this.run.hp = Math.min(this.stats.maxHp, this.run.hp + n);
    if (show) this.fx.number(this.px, this.py - 40, '+' + Math.round(n), 0x6dff8a);
  }

  enemyShot(x: number, y: number, ang: number, speed: number, dmg: number): void {
    if (this.shots.length > 260) return;
    let s = this.shotPool.pop();
    if (!s) s = { s: img(this, 'p_enemy').setScale(1 / RES), g: img(this, 'g_red').setBlendMode(Phaser.BlendModes.ADD).setScale(0.42) } as Shot;
    Object.assign(s, { x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, dmg, life: 4 });
    s.s.setVisible(true).setPosition(x, y); s.g.setVisible(true).setPosition(x, y);
    this.shots.push(s);
  }

  hazard(kind: 'fire' | 'poison', x: number, y: number, r: number, t: number, dmg: number): void {
    if (this.hazards.length > 80) return;
    const s = img(this, kind === 'fire' ? 'g_orange' : 'g_green', x, y).setDisplaySize(r * 3, r * 2.2).setDepth(3).setAlpha(0.8);
    this.hazards.push({ kind, s, x, y, r, t, dmg });
  }

  /** Zona marcada que estalla pasado un tiempo (jefes y bombardeo). */
  strike(x: number, y: number, r: number, delay: number, dmg: number, after?: () => void, friendly = false): void {
    const tint = friendly ? 0x5ff7e0 : 0xff3d5e;
    const a = img(this, 'ring', x, y).setTint(tint).setScale(r / 58).setDepth(4);
    const b = img(this, 'ring', x, y).setTint(tint).setScale(0.05).setDepth(4).setAlpha(0.7);
    this.strikes.push({ x, y, r, t: delay, max: delay, dmg, a, b, after, friendly });
  }

  seen(id: string): void { markSeen(id); }

  // ---------------------------------------------------------------- botín
  private drop(kind: Gem['kind'], x: number, y: number, v: number): void {
    if (kind === 'gem' && this.gems.length > 230) {
      const g = this.gems[Math.floor(Math.random() * this.gems.length)];
      if (g.kind === 'gem') { g.v += v; setFrame(g.s, 'gembig'); return; }
    }
    const s = this.gemPool.pop() ?? img(this, 'gem');
    const frame = kind === 'gem' ? (v >= 3 ? 'gembig' : 'gem') : kind;
    setFrame(s, frame);
    s.setVisible(true).setScale(1 / RES).setAlpha(1).setRotation(0);
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 190;
    this.gems.push({ s, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, v, t: 0, pull: this.clearing, kind });
  }

  private collect(g: Gem): void {
    if (g.kind === 'fruit') { this.heal(5); sfx('buy'); return; }
    if (g.kind === 'chest') {
      const pool = ITEMS.filter((i) => i.rarity <= 2 + (this.run.wave > 8 ? 1 : 0) && this.run.items.filter((x) => x === i.id).length < (i.max ?? 6));
      const it = pool[Math.floor(Math.random() * pool.length)];
      this.run.items.push(it.id);
      this.refreshStats();
      this.hooks.toast('Cofre: ' + it.name);
      this.fx.ring(this.px, this.py, 90, 0xffd23f); sfx('level');
      return;
    }
    this.matsFrac += g.v * Math.max(0.2, 1 + this.stats.harvest / 100);
    this.xpFrac += g.v * Math.max(0.2, 1 + this.stats.xpGain / 100);
    const m = Math.floor(this.matsFrac), x = Math.floor(this.xpFrac);
    this.matsFrac -= m; this.xpFrac -= x;
    this.run.mats += m; this.run.matsTotal += m; this.run.xp += x;
    sfx('gem');
    this.fx.spawn('spark', g.x, g.y, { life: 0.22, scale: 0.7, tint: 0x8dffb0, add: true });
    while (this.run.xp >= xpNeed(this.run.level)) {
      this.run.xp -= xpNeed(this.run.level);
      this.run.level++; this.run.pendingLevels++;
      this.refreshStats();
      this.run.hp = Math.min(this.stats.maxHp, this.run.hp + 1);
      this.levelDelay = 0.3;
      this.fx.ring(this.px, this.py, 130, 0xffd23f, 0.5);
      this.fx.burst(this.px, this.py, 0xffe14d, 20, 320, 'spark', 0.7);
      sfx('level');
    }
  }

  refreshStats(): void {
    this.stats = computeStats(this.run, this.temp);
    this.run.hp = Math.min(this.run.hp, this.stats.maxHp);
    this.weapons.refresh();
  }

  // ---------------------------------------------------------------- habilidad
  useAbility(): void {
    if (this.abilityCd > 0 || this.over || this.clearing) return;
    const c = CHARACTER[this.run.char];
    this.abilityCd = c.ability.cd;
    const power = (22 + this.run.wave * 9) * Math.max(0.3, 1 + this.stats.damage / 100);
    sfx('ability');
    this.fx.flash(this.px, this.py, 'g_white', 2.4, 0.25);
    switch (c.ability.id) {
      case 'phase': {
        const m = input.vector();
        if (m.x || m.y) { const l = Math.hypot(m.x, m.y); this.dashX = m.x / l; this.dashY = m.y / l; } else { this.dashX = this.face; this.dashY = 0; }
        this.dashT = 0.24; this.invuln = Math.max(this.invuln, 0.6); this.dashHits.clear();
        break;
      }
      case 'barrier': this.barrierT = 2.5; this.invuln = Math.max(this.invuln, 2.5); break;
      case 'roots':
        this.fx.ring(this.px, this.py, 260, 0x6fdd5c, 0.6);
        this.enemies.forNear(this.px, this.py, 260, (e) => { e.stun = e.boss ? 0.8 : 2.8; this.fx.burst(e.x, e.y + e.r, 0x4fae4a, 3, 90); this.hurtEnemy(e, power * 0.6, false, 0, 0); });
        this.heal(Math.round(this.stats.maxHp * 0.25));
        break;
      case 'devour': {
        this.fx.ring(this.px, this.py, 210, 0x9b5cf6, 0.4);
        let eaten = 0;
        this.enemies.forNear(this.px, this.py, 200, (e) => {
          this.fx.lightning(e.x, e.y, this.px, this.py, 0x9b5cf6, 3);
          const small = !e.boss && !e.elite && e.r <= 27;
          if (small) eaten++;
          this.hurtEnemy(e, small ? e.hp + (e.def.armor ?? 0) + 1 : power, false, 0, 0);
        });
        this.heal(Math.min(this.stats.maxHp * 0.5, 2 + eaten));
        break;
      }
      case 'airstrike': {
        const targets = [...this.enemies.list].sort((a, b) => b.hp - a.hp).slice(0, 12);
        targets.forEach((e, i) => this.strike(e.x, e.y, 85, 0.45 + i * 0.07, power * 1.6, undefined, true));
        if (!targets.length) this.abilityCd = 1;
        break;
      }
      case 'storm':
        this.cameras.main.flash(180, 120, 200, 255, true);
        for (let i = this.enemies.list.length - 1; i >= 0; i--) {
          const e = this.enemies.list[i];
          if (!e || !this.cameras.main.worldView.contains(e.x, e.y)) continue;
          this.fx.lightning(e.x + (Math.random() - 0.5) * 60, e.y - 300, e.x, e.y, 0x9be7ff, 4);
          if (!e.boss) e.stun = 0.8;
          this.hurtEnemy(e, power, false, 0, 0);
        }
        this.fx.shake(0.012, 250);
        break;
      case 'overclock': this.weapons.overclock(5); this.fx.ring(this.px, this.py, 100, 0xffb52e); break;
    }
  }

  // ---------------------------------------------------------------- bucle
  update(_time: number, delta: number): void {
    if (!this.started) return;
    const dt = Math.min(delta / 1000, 1 / 30);
    this.autoQuality(delta);

    if (this.over) {
      this.dead -= dt;
      this.hero.setRotation(this.hero.rotation + dt * 7).setScale(Math.max(0, this.dead - 0.4) * 0.7 / RES);
      setFrame(this.hero, `h_${this.run.char}_hurt`);
      this.fx.update(dt);
      if (this.dead <= 0) { this.started = false; this.hooks.death(); }
      return;
    }

    this.run.time += dt;
    this.movePlayer(dt);

    if (!this.clearing) {
      this.timeLeft -= dt;
      this.enemies.spawnFromWave(dt);
      this.spawnSpecials(dt);
      if (this.bossId) {
        if (this.bossDown) this.endWave();
        else if (this.timeLeft <= 0) { // jefe enfurecido
          this.timeLeft = 0;
          if (this.boss && this.boss.t2 > -999 && !this.boss.elite) { this.boss.elite = true; this.boss.speed *= 1.35; this.boss.dmg *= 1.4; this.hooks.banner('¡ENFURECIDO!'); sfx('boss'); }
        }
      } else if (this.timeLeft <= 0) { this.timeLeft = 0; this.endWave(); }
    } else {
      this.clearT -= dt;
      if (this.clearT <= 0 && !this.gems.length && this.run.pendingLevels === 0) {
        this.started = false;
        this.weapons.clear();
        if (this.run.wave === 20) this.hooks.victory(); else this.hooks.waveEnd();
        return;
      }
    }

    this.enemies.update(dt);
    if (this.over) return;
    this.weapons.update(dt);
    this.updateGems(dt);
    this.updateDangers(dt);
    this.fx.update(dt);
    this.updateMotes(dt);

    if (this.stats.regen > 0) {
      this.regenAcc += dt * this.stats.regen / 10;
      if (this.regenAcc >= 1) { const n = Math.floor(this.regenAcc); this.regenAcc -= n; this.heal(n, false); }
    }
    this.abilityCd = Math.max(0, this.abilityCd - dt);
    if (input.consumeAbility()) this.useAbility();

    if (this.run.pendingLevels > 0 && !this.over) {
      this.levelDelay -= dt;
      if (this.levelDelay <= 0) { this.levelDelay = 0.2; this.hooks.levelUp(); }
    }
  }

  private spawnSpecials(dt: number): void {
    const w = this.run.wave;
    this.eliteT -= dt;
    if (this.eliteT <= 0 && w >= 4 && this.timeLeft > 8) {
      this.eliteT = Math.max(11, 34 - w);
      const ids = ['blorp', 'mutante', 'escupe', 'toro', 'coraza'].filter((i) => ENEMY[i].from! <= w);
      const [x, y] = this.spawnPoint();
      this.enemies.telegraph(ids[Math.floor(Math.random() * ids.length)], x, y, true);
    }
    if (this.golden && this.waveProgress() > 0.4) {
      this.golden = false;
      const [x, y] = this.spawnPoint(240);
      this.enemies.telegraph('dorado', x, y);
      this.hooks.toast('¡Un Áureo ha aparecido!');
    }
  }

  private movePlayer(dt: number): void {
    const m = input.vector();
    const speed = 225 * Math.max(0.45, 1 + this.stats.speed / 100);
    const len = Math.hypot(m.x, m.y);
    const k = len > 1 ? 1 / len : 1;
    const ease = Math.min(1, dt * (len > 0.05 ? 13 : 16));
    this.vx += (m.x * k * speed - this.vx) * ease;
    this.vy += (m.y * k * speed - this.vy) * ease;
    let x = this.px + this.vx * dt, y = this.py + this.vy * dt;
    if (this.dashT > 0) {
      this.dashT -= dt;
      x += this.dashX * 950 * dt; y += this.dashY * 950 * dt;
      this.fx.spawn(`h_${this.run.char}_idle`, x, y, { life: 0.22, scale: 0.82 / RES, end: 0.6 / RES, alpha: 0.45, tint: 0xfff0a0, add: true, depth: y - 5 });
      this.enemies.forNear(x, y, 40, (e) => {
        if (this.dashHits.has(e.uid)) return;
        this.dashHits.add(e.uid);
        this.hurtEnemy(e, (18 + this.run.wave * 6) * (1 + this.stats.damage / 100), false, this.dashX * 400, this.dashY * 400);
      });
    }
    for (const b of this.blockers) {
      const dx = x - b.x, dy = y + 16 - b.y, rr = b.r + 17;
      const d2 = dx * dx + dy * dy;
      if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1; x = b.x + dx / d * rr; y = b.y + dy / d * rr - 16; }
    }
    this.px = Phaser.Math.Clamp(x, 36, ARENA_W - 36);
    this.py = Phaser.Math.Clamp(y, 100, ARENA_H - 44);

    this.invuln = Math.max(0, this.invuln - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    if (Math.abs(this.vx) > 20) this.face = Math.sign(this.vx);
    const moving = Math.hypot(this.vx, this.vy) > 30;
    this.walk += dt * (moving ? speed / 24 : 2);
    const pose = this.hurtT > 0 ? 'hurt' : moving ? ['w0', 'idle', 'w1', 'idle'][Math.floor(this.walk) % 4] : this.walk % 6 < 0.22 ? 'blink' : 'idle';
    setFrame(this.hero, `h_${this.run.char}_${pose}`);
    const bob = moving ? -Math.abs(Math.sin(this.walk * Math.PI / 2)) * 6 : 0;
    const sq = moving ? Math.sin(this.walk * Math.PI) * 0.05 : Math.sin(this.walk * 2) * 0.025;
    this.hero.setPosition(this.px, this.py + bob).setFlipX(this.face < 0).setDepth(this.py)
      .setScale(0.82 / RES * (1 + sq), 0.82 / RES * (1 - sq))
      .setRotation(this.vx * 0.00035)
      .setAlpha(this.invuln > 0 && this.hurtT <= 0 && Math.floor(this.invuln * 14) % 2 ? 0.45 : 1);
    if (this.hurtT > 0.2) this.hero.setTintFill(0xffffff); else this.hero.clearTint();
    this.shadow.setPosition(this.px, this.py + 31);
    this.aura.setPosition(this.px, this.py);
    this.follow.setPosition(this.px, this.py);
    if (moving && Math.random() < dt * 9) this.fx.spawn('smoke', this.px - this.face * 14, this.py + 30, { life: 0.4, scale: 0.18, end: 0.55, alpha: 0.35, depth: this.py - 2 });

    this.barrierT = Math.max(0, this.barrierT - dt);
    const showBubble = this.barrierT > 0 || this.shield > 0;
    this.bubble.setVisible(showBubble);
    if (showBubble) this.bubble.setPosition(this.px, this.py).setScale((this.barrierT > 0 ? 0.82 : 0.66) + Math.sin(this.walk * 3) * 0.03).setDepth(this.py + 50).setAlpha(this.barrierT > 0 ? 0.9 : 0.55);
    if (this.barrierT > 0) this.enemies.forNear(this.px, this.py, 56, (e) => {
      const a = Math.atan2(e.y - this.py, e.x - this.px);
      if (!e.boss) { e.kx = Math.cos(a) * 420; e.ky = Math.sin(a) * 420; }
    });
  }

  private updateGems(dt: number): void {
    const radius = 78 * Math.max(0.4, 1 + this.stats.pickup / 100);
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i];
      g.t += dt;
      const dx = this.px - g.x, dy = this.py - g.y, d = Math.hypot(dx, dy) || 1;
      if (!g.pull && g.t > 0.3 && d < radius) g.pull = true;
      if (g.pull) {
        const sp = Math.min(1100, 260 + g.t * 300 + (this.clearing ? 600 : 0));
        g.vx = dx / d * sp; g.vy = dy / d * sp;
      } else { g.vx *= Math.max(0, 1 - 6 * dt); g.vy *= Math.max(0, 1 - 6 * dt); }
      g.x = Phaser.Math.Clamp(g.x + g.vx * dt, 20, ARENA_W - 20); g.y = Phaser.Math.Clamp(g.y + g.vy * dt, 20, ARENA_H - 20);
      const pop = g.t < 0.3 ? Math.sin(g.t / 0.3 * Math.PI) * 22 : Math.sin(g.t * 4) * 2;
      g.s.setPosition(g.x, g.y - pop).setDepth(g.y - 8);
      if (g.kind === 'chest') g.s.setScale((1 + Math.sin(g.t * 5) * 0.08) / RES);
      if (Math.random() < dt * 0.5) this.fx.spawn('spark', g.x + 5, g.y - 8, { life: 0.3, scale: 0.35, tint: 0xd8ffe4, add: true });
      if (g.t > 0.22 && d < 26) {
        this.gems[i] = this.gems[this.gems.length - 1]; this.gems.pop();
        g.s.setVisible(false); this.gemPool.push(g.s);
        this.collect(g);
      }
    }
  }

  private updateDangers(dt: number): void {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      s.s.setPosition(s.x, s.y).setDepth(s.y + 40);
      s.g.setPosition(s.x, s.y).setDepth(s.y + 39);
      const hit = Math.hypot(s.x - this.px, s.y - this.py) < 24;
      if (hit) this.hurtPlayer(s.dmg);
      if (hit || s.life <= 0 || s.x < 0 || s.y < 0 || s.x > ARENA_W || s.y > ARENA_H || (this.barrierT > 0 && Math.hypot(s.x - this.px, s.y - this.py) < 56)) {
        s.s.setVisible(false); s.g.setVisible(false); this.shotPool.push(s);
        this.shots[i] = this.shots[this.shots.length - 1]; this.shots.pop();
      }
    }
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.t -= dt;
      h.s.setAlpha(Math.min(0.85, h.t) * (0.8 + Math.sin(h.t * 9) * 0.2));
      if (Math.random() < dt * 4) this.fx.spawn(h.kind === 'fire' ? 'g_yellow' : 'g_green', h.x + (Math.random() - 0.5) * h.r, h.y, { vy: -40, life: 0.5, scale: 0.2, add: true });
      if (Math.hypot(h.x - this.px, h.y - this.py - 18) < h.r + 6) this.hurtPlayer(h.dmg);
      if (h.t <= 0) { h.s.destroy(); this.hazards.splice(i, 1); }
    }
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const k = this.strikes[i];
      k.t -= dt;
      k.b.setScale(k.r / 58 * Math.min(1, 1 - k.t / k.max));
      if (k.t > 0) continue;
      k.a.destroy(); k.b.destroy();
      this.strikes.splice(i, 1);
      this.fx.explosion(k.x, k.y, k.r);
      sfx('boom'); this.fx.shake(0.007, 140);
      if (k.friendly) this.enemies.forNear(k.x, k.y, k.r, (e) => this.hurtEnemy(e, k.dmg, false, (e.x - k.x) * 4, (e.y - k.y) * 4));
      else if (Math.hypot(k.x - this.px, k.y - this.py) < k.r + 12) this.hurtPlayer(k.dmg);
      k.after?.();
    }
  }

  private updateMotes(dt: number): void {
    const v = this.cameras.main.worldView;
    for (const m of this.motes) {
      m.y -= dt * (10 + m.scaleX * 40);
      m.x += Math.sin(m.y / 40) * dt * 18;
      if (m.y < v.y - 20 || m.x < v.x - 40 || m.x > v.right + 40 || m.y > v.bottom + 40) m.setPosition(v.x + Math.random() * v.width, v.y + Math.random() * v.height);
    }
  }

  private autoQuality(delta: number): void {
    const q = save.settings.quality;
    if (q !== 'auto') { this.fx.low = q === 'baja'; return; }
    this.slowFrames = Math.max(0, this.slowFrames + (delta > 24 ? 1 : -0.5));
    if (this.slowFrames > 90) this.fx.low = true;
    else if (this.slowFrames === 0) this.fx.low = false;
  }
}
