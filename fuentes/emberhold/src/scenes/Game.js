import Phaser from 'phaser';
import { W, H, FIELD, depthScale } from '../config.js';
import { ENEMIES, BOSS_ORDER } from '../data/enemies.js';
import { SPELLS, SKILLS, ARROWS, UPGRADES } from '../data/upgrades.js';
import { buildStage, hpMult, dmgMult, goldMult, themeFor, THEMES, CHALLENGES } from '../data/stages.js';
import { save } from '../systems/save.js';
import { computeStats } from '../systems/stats.js';
import { audio } from '../systems/audio.js';
import { CHARS, preloadSprites, setupSprites, envKeys, loadThen } from '../art/sprites.js';
import { Enemy } from '../entities/Enemy.js';
import { makeEmitters } from '../entities/fx.js';
import { castFire, castIce, castBolt, lightning, SKILL_CAST } from '../entities/magic.js';
import { Hud } from '../ui/hud.js';
import { LOW } from '../device.js';
import { addWorld } from '../ui/world.js';
import { txt, title, toast } from '../ui/widgets.js';

const BOW = { x: 204, y: 368 };
const GRAV = 320;
const CAST = { fire: castFire, ice: castIce, bolt: castBolt };

export class Game extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.mode = data.mode || 'campaign';
    this.challenge = CHALLENGES.find((c) => c.id === data.challenge);
    this.mods = this.challenge?.mods || {};
    this.stage = this.challenge?.stage || data.stage || 1;
    this.waves = this.mode === 'endless' ? null : buildStage(this.stage, this.mods);
    this.extra = data.preload || [];
  }

  // Solo las criaturas de esta fase (y las que puedan invocar).
  preload() {
    const ids = new Set(this.waves ? this.waves.flat().map((w) => w.id) : Object.keys(ENEMIES));
    ids.forEach((id) => ENEMIES[id].summons && ids.add(ENEMIES[id].summons));
    preloadSprites(this, [...envKeys(themeFor(this.stage).id), ...ids, ...this.extra]);
  }

  create() {
    setupSprites(this);
    this.stats = computeStats();
    this.ambient = null; this.barrierHp = 0; this.aimId = null;
    this.enemies = []; this.arrows = []; this.shots = []; this.traps = [];
    this.over = false; this.elapsed = 0; this.kills = 0; this.score = 0; this.run = { gold: 0, gems: 0 }; this.damaged = false;
    this.maxHp = this.hp = this.stats.castle.hp * (this.mods.hp || 1);
    this.maxMana = this.stats.mana; this.mana = this.maxMana * 0.6;
    this.shieldT = 0; this.cooldown = 0; this.drawT = 0; this.recoil = 0; this.hold = false; this.aiming = null; this.thornT = 0;
    this.cds = {};
    this.arrowTypes = Object.keys(ARROWS).filter((k) => !ARROWS[k].need || save.lvl(ARROWS[k].need) > 0);
    this.arrowType = this.arrowTypes.includes(save.data.arrow) ? save.data.arrow : 'normal';
    this.aim = { x: 800, y: 420 };

    this.buildWorld();
    this.fx = makeEmitters(this);
    this.gfx = this.add.graphics().setDepth(1500);
    this.guide = this.add.graphics().setDepth(1400);
    this.hud = new Hud(this);
    this.setupInput();
    this.setupDefenses();

    this.waveIdx = -1; this.queue = []; this.spawnT = 0; this.between = 1.6;
    this.banner(this.challenge?.name || (this.mode === 'endless' ? 'Modo Infinito' : `Fase ${this.stage}`), themeFor(this.stage).name);
    audio.music('battle');
    this.cameras.main.fadeIn(400);
  }

  buildWorld() {
    const th = themeFor(this.stage).id;
    this.theme = th;
    this.world = addWorld(this, th);
    this.castle = this.add.image(0, 100, 'castle0').setOrigin(0).setDepth(250);
    const hero = CHARS.hero;
    this.hero = this.add.sprite(170, 406, 'en_hero').setOrigin(hero.ax / hero.fw, hero.ay / hero.fh).setScale(1.08 / hero.res).setDepth(260).play('en_hero_walk');
    this.bow = this.add.image(BOW.x, BOW.y, 'bow0').setOrigin(0.58, 0.5).setDepth(261);
    this.shieldImg = this.add.ellipse(120, 420, 330, 560, 0x6fd8ff, 0.16).setStrokeStyle(5, 0xbfeaff, 0.8).setDepth(800).setVisible(false);
    const amb = { volcano: ['p_fire', -1], forest: ['p_green', -1], frost: ['p_white', 1], shadow: ['p_bolt', -1] }[th];
    this.ambient?.destroy();
    this.ambient = this.add.particles(0, 0, amb[0], {
      x: { min: 0, max: W }, y: amb[1] > 0 ? -10 : { min: 420, max: H }, lifespan: 6000, frequency: LOW ? 320 : 110, quantity: 1,
      speedY: { min: amb[1] * 25, max: amb[1] * 70 }, speedX: { min: -30, max: 10 }, scale: { start: 0.25, end: 0.05 }, alpha: { start: 0.85, end: 0 }, blendMode: 'ADD',
    }).setDepth(850);
  }

  setTheme(th) {
    if (th === this.theme) return;
    this.theme = th;
    loadThen(this, envKeys(th), () => { this.world.setTheme(th); this.cameras.main.flash(400); });
  }

  // ---------- entrada ----------
  setupInput() {
    this.input.on('pointerdown', (p, over) => {
      audio.unlock();
      if (over.length) return;
      this.aimAt(p);
      this.aimId = p.id;
      if (!this.aiming) this.hold = true;
    });
    this.input.on('pointermove', (p) => {
      // Ratón: apunta siempre. Táctil: solo el dedo que apunta.
      if (!p.wasTouch || (p.isDown && p.id === this.aimId)) { if (!p.wasTouch || !this.hud.isHud(p)) this.aimAt(p); }
    });
    const up = (p) => {
      if (p.id !== this.aimId) return;
      this.aimId = null; this.hold = false;
      if (this.aiming) this.useAbility(this.aiming, this.aim.x, this.aim.y);
    };
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);

    // Pausa y guarda si la pestaña se oculta o el móvil se pone en vertical
    const hide = () => { save.write(); this.pause(); };
    const portrait = window.matchMedia('(orientation: portrait) and (pointer: coarse)');
    const turned = (ev) => ev.matches && this.pause();
    this.game.events.on('hidden', hide);
    portrait.addEventListener?.('change', turned);
    this.events.once('shutdown', () => {
      this.game.events.off('hidden', hide);
      portrait.removeEventListener?.('change', turned);
      this.input.keyboard?.removeAllListeners();
      this.events.off('pause'); this.events.off('resume');
      save.write();
    });
    this.events.on('resume', () => { this.input.keyboard?.resetKeys(); this.hold = false; });

    const kb = this.input.keyboard;
    if (!kb) return;
    const keys = { ONE: 'fire', Q: 'fire', TWO: 'ice', W: 'ice', THREE: 'bolt', E: 'bolt' };
    Object.entries(keys).forEach(([k, id]) => kb.on('keydown-' + k, () => this.useAbility(id, this.aim.x, this.aim.y)));
    ['FOUR', 'FIVE', 'SIX'].forEach((k, i) => kb.on('keydown-' + k, () => this.loadout()[i] && this.useAbility(this.loadout()[i], this.aim.x, this.aim.y)));
    kb.on('keydown-R', () => this.cycleArrow());
    kb.on('keydown-P', () => this.pause());
    kb.on('keydown-ESC', () => { if (this.aiming) this.aiming = null; else this.pause(); });
    this.space = kb.addKey('SPACE');
  }

  aimAt(p) {
    this.aim.x = Math.max(BOW.x + 60, p.x);
    this.aim.y = Phaser.Math.Clamp(p.y, 90, 640);
  }

  pause() {
    if (this.over || !this.scene.isActive()) return;
    this.hold = false;
    this.scene.pause();
    this.scene.launch('Pause');
  }

  loadout() { return save.data.loadout.filter((id) => save.lvl(id) > 0); }
  power(el) { return 1 + 0.12 * save.lvl(el + 'Power'); }

  cycleArrow() {
    if (this.arrowTypes.length < 2) return toast(this, 'Desbloquea flechas especiales en Mejoras');
    this.arrowType = this.arrowTypes[(this.arrowTypes.indexOf(this.arrowType) + 1) % this.arrowTypes.length];
    save.data.arrow = this.arrowType; save.write();
    toast(this, `Flecha ${ARROWS[this.arrowType].name}`);
  }

  abilityInfo(id) {
    if (SPELLS[id]) return { ...SPELLS[id], cd: this.stats[id].cd, aim: true, radius: this.stats[id].radius };
    const k = SKILLS[id];
    return { ...k, cd: k.cd * (1 - 0.05 * (save.lvl(id) - 1)), radius: 160, name: UPGRADES.find((u) => u.id === id).name };
  }

  // Botón o tecla. Si necesita objetivo y no hay coordenadas, entra en modo apuntado.
  useAbility(id, x, y) {
    if (this.over) return;
    const info = this.abilityInfo(id);
    if (this.mods.noMagic) return toast(this, 'Este desafío prohíbe la magia');
    if (this.cds[id] > 0 || this.mana < info.mana) { audio.play('deny'); if (this.mana < info.mana) this.hud.lowMana(); this.aiming = null; return; }
    if (info.aim && x === undefined) { this.aiming = this.aiming === id ? null : id; this.hold = false; return; }
    this.aiming = null;
    this.mana -= info.mana;
    this.cds[id] = info.cd;
    save.data.stats.spells++;
    if (SPELLS[id]) CAST[id](this, x, y);
    else SKILL_CAST[id](this, save.lvl(id), x, y);
    if (!SPELLS[id]) this.banner(info.name, '', 700);
  }

  // ---------- flechas ----------
  solve(tx, ty, ox = BOW.x, oy = BOW.y) {
    const dx = tx - ox, dy = ty - oy, T = Math.max(0.08, Math.hypot(dx, dy) / this.stats.bow.speed);
    return { vx: dx / T, vy: dy / T - 0.5 * GRAV * T };
  }

  spawnArrow(x, y, vx, vy, o = {}) {
    const type = o.type || 'normal';
    const img = this.add.image(x, y, 'ar_' + type).setDepth(1200).setRotation(Math.atan2(vy, vx));
    const pierce = type === 'pierce' ? 1 + this.stats.arrows.pierce : 0;
    this.arrows.push({ img, x, y, vx, vy, dist: 0, type, pierce, hit: new Set(), g: o.g ?? GRAV, dmg: o.dmg ?? this.stats.bow.dmg, floor: o.floor ?? 620, extra: o.extra });
  }

  shoot() {
    const b = this.stats.bow;
    this.cooldown = b.delay; this.drawT = 0; this.recoil = 1;
    audio.play('shoot', 0.02);
    if (this.hero.anims.currentAnim.key !== 'en_hero_atk' || !this.hero.anims.isPlaying) this.hero.play('en_hero_atk').chain('en_hero_walk');
    const v = this.solve(this.aim.x, this.aim.y);
    const ang = Math.atan2(v.vy, v.vx), sp = Math.hypot(v.vx, v.vy);
    for (let i = 0; i < b.shots; i++) {
      const a = ang + (i - (b.shots - 1) / 2) * 0.055 + (Math.random() - 0.5) * b.spread;
      this.spawnArrow(BOW.x, BOW.y, Math.cos(a) * sp, Math.sin(a) * sp, {
        type: this.arrowType, dmg: b.dmg * (i === Math.floor((b.shots - 1) / 2) ? 1 : 0.6),
        floor: Math.min(630, Math.max(this.aim.y + 70, BOW.y + 90)),
      });
    }
  }

  updateArrows(dt) {
    const range = this.stats.bow.range;
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      const steps = Math.ceil((Math.hypot(a.vx, a.vy) * dt) / 18) || 1, h = dt / steps;
      let gone = false, stuck = false;
      for (let k = 0; k < steps && !gone; k++) {
        a.vy += (a.dist > range && !a.extra ? 2600 : a.g) * h;
        a.x += a.vx * h; a.y += a.vy * h; a.dist += Math.hypot(a.vx, a.vy) * h;
        for (const e of this.enemies) {
          if (a.hit.has(e)) continue;
          const b = e.box;
          if (Math.abs(a.x - b.x) > b.hw || Math.abs(a.y - b.y) > b.hh) continue;
          a.hit.add(e);
          this.arrowHit(a, e);
          if (a.pierce-- <= 0) { gone = true; break; }
          a.dmg *= 0.85;
        }
        if (!gone && a.vy > 0 && a.y >= a.floor) {
          gone = stuck = true;
          if (a.type === 'bomb') { this.bombAt(a); stuck = false; }
        }
        if (a.x > W + 60 || a.y > H + 40 || a.x < -200) gone = true;
      }
      a.img.setPosition(a.x, a.y).setRotation(Math.atan2(a.vy, a.vx));
      if (a.type !== 'normal' && Math.random() < 0.6) this.fx[{ fire: 'fire', frost: 'ice', pierce: 'bolt', bomb: 'fire' }[a.type]].emitParticleAt(a.x, a.y, 1);
      if (!gone) continue;
      this.arrows.splice(i, 1);
      if (stuck) {
        this.fx.smoke.explode(1, a.x, a.y);
        this.tweens.add({ targets: a.img, alpha: 0, delay: 500, duration: 400, onComplete: () => a.img.destroy() });
      } else a.img.destroy();
    }
  }

  bombAt(a) {
    const l = this.stats.arrows.bomb;
    this.explode(a.x, a.y, 55 + 9 * l, a.dmg * (0.5 + 0.14 * l), 'fire');
  }

  arrowHit(a, e) {
    const lv = this.stats.arrows;
    let dmg = a.dmg, crit = Math.random() < this.stats.bow.crit;
    if (crit) { dmg *= 2; save.data.stats.crits++; }
    if (a.type === 'fire') { e.burn = 3; e.burnDps = a.dmg * (0.18 + 0.07 * lv.fire) * (e.d.resist?.fire ?? 1); }
    if (a.type === 'frost') { e.slow = Math.max(e.slow, (1.2 + 0.4 * lv.frost) * (e.boss ? 0.5 : 1)); dmg *= 1 + 0.06 * lv.frost; }
    if (a.type === 'pierce') dmg *= 1 + 0.08 * lv.pierce;
    if (a.type === 'bomb') this.bombAt(a);
    this.fx.spark.explode(6, a.x, a.y);
    this.flash(a.x, a.y, crit ? 2.6 : 1.4, crit ? 0xffe14a : 0xfff0d0);
    if (e.d.body !== 'golem' && !e.d.skull) this.fx.blood.explode(6, a.x, a.y);
    audio.play(crit ? 'crit' : 'hit');
    if (!e.boss && !e.freeze) e.x += 5 / e.d.size;
    this.damage(e, dmg, 'arrow', { crit });
  }

  // ---------- daño ----------
  damage(e, amount, type, { crit = false, silent = false } = {}) {
    if (e.dead || this.over) return;
    const r = e.d.resist?.[type] ?? 1, dmg = amount * r;
    e.hp -= dmg; e.hurtT = 0.08;
    if (!silent) {
      const t = txt(this, e.box.x + (Math.random() - 0.5) * 24, e.box.y - e.box.hh * 0.6, Math.max(1, Math.round(dmg)) + (crit ? '!' : ''),
        crit ? 28 : 17, crit ? '#ffe14a' : r > 1 ? '#ffb070' : r < 1 ? '#b9bfca' : '#ffffff').setDepth(2300);
      this.tweens.add({ targets: t, y: t.y - 34, alpha: 0, duration: 650, onComplete: () => t.destroy() });
    }
    if (e.hp <= 0) this.kill(e);
  }

  inRadius(x, y, r) {
    return this.enemies.filter((e) => { const b = e.box; return Math.hypot(Math.max(0, Math.abs(b.x - x) - b.hw), Math.max(0, Math.abs(b.y - y) - b.hh)) < r * 0.85; });
  }

  ring(x, y, r, color) {
    const c = this.add.circle(x, y, r, color, 0.3).setStrokeStyle(5, color).setDepth(1800).setScale(0.2).setBlendMode('ADD');
    this.tweens.add({ targets: c, scale: 1, alpha: 0, duration: 420, ease: 'Cubic.out', onComplete: () => c.destroy() });
  }

  flash(x, y, size, tint) {
    const f = this.add.image(x, y, 'p_white').setTint(tint).setBlendMode('ADD').setScale(size * 0.5).setDepth(1850);
    this.tweens.add({ targets: f, scale: size, alpha: 0, duration: 140, onComplete: () => f.destroy() });
  }

  // Huella que deja la magia en el suelo y se desvanece
  decal(x, y, r, color, alpha = 0.55, add = false) {
    if (y < 275) return;
    const d = this.add.image(x, y, 'scorch').setTint(color).setDisplaySize(r * 2, r * 0.9).setAlpha(alpha).setDepth(-1);
    if (add) d.setBlendMode('ADD');
    this.tweens.add({ targets: d, alpha: 0, delay: 1800, duration: 2200, onComplete: () => d.destroy() });
  }

  explode(x, y, r, dmg, type, then) {
    this.decal(x, y + 24, r * 0.85, 0x0a0408, 0.6);
    this.flash(x, y, r / 14, 0xffc870);
    audio.play('explode', 0.08);
    this.fx.fire.explode(36, x, y); this.fx.smoke.explode(8, x, y); this.fx.spark.explode(18, x, y);
    this.ring(x, y, r, 0xffb13d);
    this.cameras.main.shake(140, 0.005);
    this.inRadius(x, y, r).forEach((e) => { then?.(e); this.damage(e, dmg, type); });
  }

  kill(e) {
    if (e.dead) return;
    const i = this.enemies.indexOf(e);
    if (i >= 0) this.enemies.splice(i, 1);
    const b = e.box;
    e.destroy(true);
    audio.play('die', 0.07);
    this.kills++; save.data.stats.kills++;
    this.score += Math.round(e.d.hp);
    this.reward(e.gold, 0, b.x, b.y);
    if (Math.random() < 0.025) this.reward(0, 1, b.x, b.y - 20);
    if (e.boss) {
      save.data.stats.bosses++;
      this.reward(0, 12 + Math.min(40, this.stage), b.x, b.y);
      audio.play('roar'); this.cameras.main.shake(900, 0.014);
      for (let k = 0; k < 8; k++) this.time.delayedCall(k * 140, () => this.explode(b.x + (Math.random() - 0.5) * 180, b.y + (Math.random() - 0.5) * 140, 60, 0, 'fire'));
      this.mana = Math.min(this.maxMana, this.mana + this.stats.bossMana);
      audio.music('battle');
    }
    this.mana = Math.min(this.maxMana, this.mana + 1.5);
  }

  reward(gold, gems, x, y) {
    gold = Math.round(gold); gems = Math.round(gems);
    save.add(gold, gems);
    this.run.gold += gold; this.run.gems += gems;
    const fly = (key, n, tx) => {
      for (let i = 0; i < n; i++) {
        const c = this.add.image(x, y, key).setDepth(2500);
        this.tweens.add({ targets: c, x: x + (Math.random() - 0.5) * 80, y: y - 20 - Math.random() * 40, duration: 220, delay: i * 30, onComplete: () => {
          this.tweens.add({ targets: c, x: tx, y: 34, scale: 0.7, duration: 520, ease: 'Cubic.in', onComplete: () => { c.destroy(); audio.play('coin', 0.09); this.hud.bump(key); } });
        } });
      }
    };
    if (gold) fly('coin', Math.min(5, 1 + Math.floor(gold / 25)), 112);
    if (gems) fly('gem', Math.min(6, gems), 288);
  }

  // ---------- fortaleza ----------
  blockX() { return this.barrierHp > 0 ? this.barrierX + 18 : FIELD.wallX; }

  meleeHit(e) {
    if (this.barrierHp > 0 && !e.alt) {
      this.barrierHp -= e.dmg;
      audio.play('wall', 0.1); this.fx.rock.explode(3, this.barrierX + 10, e.y - 40);
      if (this.barrierHp <= 0) { this.fx.rock.explode(30, this.barrierX, 440); this.barrier.setVisible(false); toast(this, '¡La barricada ha caído!', '#ff9a7a'); }
      return;
    }
    this.hurtCastle(e.dmg * (1 - this.stats.castle.armor), e.x - 30, e.y - 40);
  }

  enemyShot(e) {
    const b = e.box, kind = e.d.shot === 'hex' ? 'orb_hex' : 'orb_fire';
    const img = this.add.image(b.x - b.hw, b.y - (e.d.body === 'dragon' ? 10 : 0), kind).setDepth(1300).setScale(e.boss ? 1.8 : 0.8).setBlendMode('ADD');
    const tx = 215, ty = Phaser.Math.Clamp(e.y - 90, 300, 520), dur = 700 + (img.x - tx);
    const shot = { img, hp: 1, dmg: e.dmg * (1 - this.stats.castle.ward), boss: e.boss };
    this.shots.push(shot);
    audio.play(e.boss ? 'fire' : 'enemy');
    shot.tween = this.tweens.add({ targets: img, x: tx, y: ty, duration: dur, ease: 'Sine.in', onComplete: () => {
      this.removeShot(shot);
      this.hurtCastle(shot.dmg, tx, ty);
    } });
  }

  removeShot(shot) {
    const i = this.shots.indexOf(shot);
    if (i >= 0) this.shots.splice(i, 1);
    shot.tween?.stop();
    shot.img.destroy();
  }

  hurtCastle(dmg, x, y) {
    if (this.over) return;
    if (this.shieldT > 0) { this.fx.ice.explode(8, x, y); return; }
    this.hp -= dmg; this.damaged = true;
    audio.play('wall', 0.12);
    this.fx.rock.explode(4, x, y); this.fx.spark.explode(6, x, y);
    this.cameras.main.shake(100, 0.003);
    this.hud.hurt();
    const stage = this.hp / this.maxHp > 0.66 ? 0 : this.hp / this.maxHp > 0.33 ? 1 : 2;
    this.castle.setTexture('castle' + stage);
    if (this.hp <= 0) { this.hp = 0; this.finish(false); }
  }

  // ---------- defensas ----------
  setupDefenses() {
    const s = this.stats;
    this.barrierX = 360;
    this.barrier = this.add.image(this.barrierX, 440, 'barrier').setDepth(280).setVisible(false);
    this.turrets = [];
    const n = s.towers >= 4 ? 2 : s.towers > 0 ? 1 : 0;
    [[252, 318], [262, 612]].slice(0, n).forEach(([x, y]) => this.turrets.push({ x, y, t: 1, img: this.add.image(x, y, 'turret').setOrigin(0.5, 0.9).setDepth(y) }));
  }

  refreshDefenses() {
    const s = this.stats;
    if (s.barrier) { this.barrierHp = 120 + 130 * s.barrier; this.barrierMax = this.barrierHp; this.barrier.setVisible(true); }
    this.traps.forEach((t) => t.img.destroy());
    this.traps = [];
    if (!s.traps) return;
    for (let i = 0; i < Math.min(2 + Math.floor(s.traps / 2), 6); i++) {
      const x = 440 + Math.random() * 420, y = FIELD.top + 20 + Math.random() * (FIELD.bottom - FIELD.top - 20);
      this.traps.push({ x, y, img: this.add.image(x, y, 'trap').setDepth(0).setScale(depthScale(y)) });
    }
  }

  updateDefenses(dt) {
    const s = this.stats;
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const t = this.traps[i];
      if (!this.enemies.some((e) => !e.alt && Math.abs(e.x - t.x) < 34 && Math.abs(e.y - t.y) < 36)) continue;
      t.img.destroy(); this.traps.splice(i, 1);
      this.explode(t.x, t.y - 30, 90, 45 + 40 * s.traps, 'fire');
    }
    for (const t of this.turrets) {
      t.t -= dt;
      if (t.t > 0) continue;
      const e = this.enemies.filter((o) => o.x < 900).sort((a, b) => a.x - b.x)[0];
      if (!e) continue;
      t.t = Math.max(0.55, 1.5 - 0.11 * s.towers);
      const b = e.box;
      lightning(this, t.x, t.y - 88, b.x, b.y);
      audio.play('ice', 0.6);
      this.damage(e, 8 + 9 * s.towers, 'magic');
    }
    this.thornT -= dt;
    if (s.thorns && this.thornT <= 0) {
      this.thornT = 1.6;
      const near = this.enemies.filter((e) => !e.d.range && e.x < this.blockX() + 90 * e.d.size);
      if (near.length) { this.ring(this.blockX(), 440, 110, 0xb98cff); near.forEach((e) => this.damage(e, 7 + 7 * s.thorns, 'magic')); }
    }
  }

  // ---------- oleadas ----------
  banner(text, sub = '', hold = 1300) {
    const a = title(this, W / 2, 190, text, 46).setDepth(2600).setAlpha(0).setScale(1.4);
    const b = txt(this, W / 2, 236, sub, 20, '#cfe8ff').setDepth(2600).setAlpha(0);
    this.tweens.add({ targets: a, alpha: 1, scale: 1, duration: 280, ease: 'Back.out' });
    this.tweens.add({ targets: b, alpha: 1, duration: 280 });
    this.tweens.add({ targets: [a, b], alpha: 0, delay: hold, duration: 450, onComplete: () => { a.destroy(); b.destroy(); } });
  }

  spawn(id, x = FIELD.spawnX, y) {
    const d = ENEMIES[id];
    y ??= d.boss ? 490 : FIELD.top + Math.random() * (FIELD.bottom - FIELD.top);
    const boss = d.boss ? 1 + Math.max(0, this.stage - 20) * 0.03 : 1;
    const e = new Enemy(this, id, x, y, hpMult(this.stage) * boss, dmgMult(this.stage), goldMult(this.stage));
    this.enemies.push(e);
    return e;
  }

  nextWave() {
    this.waveIdx++;
    this.refreshDefenses();
    let wave;
    if (this.mode === 'endless') {
      const n = this.waveIdx + 1;
      this.stage = 1 + Math.floor(n * 0.9);
      this.setTheme(THEMES[Math.floor(this.waveIdx / 10) % 4].id);
      const normal = buildStage(Math.max(1, this.stage - (this.stage % 5 === 0 ? 1 : 0)));
      wave = n % 5 === 0 ? [...normal[0], { id: BOSS_ORDER[(n / 5 - 1) % 4], delay: 2 }] : normal[Math.min(normal.length - 1, 1 + (n % 3))];
      if (n > save.data.bestEndless) save.data.bestEndless = n;
    } else wave = this.waves[this.waveIdx];
    this.queue = [...wave];
    this.spawnT = 0.4;
    const boss = wave.find((w) => ENEMIES[w.id].boss);
    if (boss) { this.banner('¡JEFE!', ENEMIES[boss.id].name, 2000); audio.play('roar'); audio.music('boss'); this.cameras.main.shake(700, 0.008); }
    else if (this.waveIdx > 0) this.banner(`Oleada ${this.waveIdx + 1}`, '', 800);
  }

  updateWaves(dt) {
    if (this.queue.length) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        const next = this.queue.shift();
        this.spawn(next.id);
        this.spawnT = this.queue[0]?.delay ?? 0;
      }
      return;
    }
    if (this.enemies.length || this.shots.length) return;
    if (this.between === null) {
      const bonus = 12 + 3 * this.stage;
      this.reward(bonus, 0, W / 2, 260);
      toast(this, `Oleada superada  +${bonus} oro`);
      save.checkAchievements().forEach((a) => toast(this, `Logro: ${a.name}  +${a.gems} cristales`, '#9fe4ff'));
      save.write();
      if (this.mode !== 'endless' && this.waveIdx >= this.waves.length - 1) return this.finish(true);
      this.between = 2.2;
    }
    this.between -= dt;
    if (this.between <= 0) { this.between = null; this.nextWave(); }
  }

  finish(win) {
    if (this.over) return;
    this.over = true; this.hold = false; this.aiming = null;
    this.guide.clear();
    const first = win && this.mode === 'campaign' && this.stage > save.data.bestStage;
    if (win) {
      let gold = 40 + 14 * this.stage, gems = first ? 3 + (this.stage % 5 === 0 ? 15 : 0) : 0;
      if (this.challenge && !save.data.challenges[this.challenge.id]) { gems += this.challenge.gems; save.data.challenges[this.challenge.id] = true; }
      save.add(gold, gems); this.run.gold += gold; this.run.gems += gems;
      if (first) save.data.bestStage = this.stage;
      if (!this.damaged) save.data.stats.perfects++;
      audio.play('win');
    } else {
      audio.play('lose'); audio.play('explode');
      this.cameras.main.shake(2200, 0.014);
      for (let i = 0; i < 16; i++) this.time.delayedCall(i * 130, () => {
        const x = 30 + Math.random() * 200, y = 180 + Math.random() * 400;
        this.fx.fire.explode(22, x, y); this.fx.rock.explode(10, x, y); this.fx.smoke.explode(6, x, y); audio.play('explode', 0.25);
      });
      this.tweens.add({ targets: [this.castle, this.hero, this.bow, ...this.turrets.map((t) => t.img)], y: '+=330', angle: -7, duration: 2400, ease: 'Quad.in' });
    }
    save.data.bestScore = Math.max(save.data.bestScore, this.score);
    const got = save.checkAchievements();
    save.write();
    this.time.delayedCall(win ? 1200 : 2600, () => {
      this.scene.pause();
      this.scene.launch('Result', { win, mode: this.mode, stage: this.stage, challenge: this.challenge?.id, wave: this.waveIdx + 1, kills: this.kills, score: this.score, time: this.elapsed, ...this.run, achievements: got.map((a) => a.name) });
    });
  }

  // ---------- bucle ----------
  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    this.recoil = Math.max(0, this.recoil - dt * 7);
    if (!this.over) {
      this.elapsed += dt;
      this.cooldown -= dt;
      this.mana = Math.min(this.maxMana, this.mana + this.stats.manaRegen * dt);
      this.hp = Math.min(this.maxHp, this.hp + this.stats.castle.regen * dt);
      this.shieldT = Math.max(0, this.shieldT - dt);
      Object.keys(this.cds).forEach((k) => (this.cds[k] = Math.max(0, this.cds[k] - dt)));
      const firing = this.hold || this.space?.isDown || this.hud.firing;
      this.drawT = Math.min(1, this.drawT + dt / Math.max(0.1, this.stats.bow.delay));
      if (firing && !this.aiming && this.cooldown <= 0) this.shoot();
      this.updateWaves(dt);
      this.updateDefenses(dt);
    }
    for (const e of [...this.enemies]) if (!e.dead) e.update(this.over ? 0 : dt);
    this.updateArrows(dt);
    // Las flechas pueden interceptar proyectiles enemigos
    for (const s of [...this.shots]) {
      const a = this.arrows.find((o) => Math.hypot(o.x - s.img.x, o.y - s.img.y) < (s.boss ? 34 : 22));
      if (a) { this.fx.spark.explode(14, s.img.x, s.img.y); audio.play('hit'); this.removeShot(s); }
    }
    this.draw();
    this.hud.update();
  }

  draw() {
    const dx = this.aim.x - BOW.x, dy = this.aim.y - BOW.y, v = this.solve(this.aim.x, this.aim.y);
    const ang = Math.atan2(dy === 0 && dx === 0 ? 0 : v.vy, v.vx);
    const tension = this.recoil > 0.3 ? 0 : Math.min(3, Math.floor(this.drawT * 3.99));
    this.bow.setTexture('bow' + tension).setRotation(ang).setPosition(BOW.x - Math.cos(ang) * this.recoil * 9, BOW.y - Math.sin(ang) * this.recoil * 9);
    this.hero.x = 170 - this.recoil * 4;
    if (this.over) return;

    const g = this.guide.clear();
    const T = this.stats.bow.guide;
    for (let i = 1; i <= 14; i++) {
      const t = (i / 14) * T;
      g.fillStyle(0xfff2c0, 0.75 * (1 - i / 16)).fillCircle(BOW.x + v.vx * t, BOW.y + v.vy * t + 0.5 * GRAV * t * t, 3);
    }
    if (this.aiming) {
      const info = this.abilityInfo(this.aiming), r = info.radius;
      g.lineStyle(3, info.color, 0.95).fillStyle(info.color, 0.14).fillCircle(this.aim.x, this.aim.y, r).strokeCircle(this.aim.x, this.aim.y, r);
    } else {
      g.lineStyle(2, 0xffffff, 0.7).strokeCircle(this.aim.x, this.aim.y, 11);
      g.lineBetween(this.aim.x - 18, this.aim.y, this.aim.x - 7, this.aim.y).lineBetween(this.aim.x + 7, this.aim.y, this.aim.x + 18, this.aim.y);
    }

    const bars = this.gfx.clear();
    for (const e of this.enemies) {
      if (e.boss || e.hp >= e.maxHp) continue;
      const b = e.box, w = Math.max(38, b.hw * 1.3), y = b.y - b.hh - 12;
      bars.fillStyle(0x0d060c, 0.85).fillRect(b.x - w / 2 - 2, y - 2, w + 4, 9);
      bars.fillStyle(e.hp / e.maxHp > 0.4 ? 0x6ae05a : 0xe8454f).fillRect(b.x - w / 2, y, w * Math.max(0, e.hp / e.maxHp), 5);
    }
    if (this.barrierHp > 0) {
      bars.fillStyle(0x0d060c, 0.85).fillRect(this.barrierX - 32, 262, 64, 9);
      bars.fillStyle(0xd8a24a).fillRect(this.barrierX - 30, 264, 60 * (this.barrierHp / this.barrierMax), 5);
    }
    this.shieldImg.setVisible(this.shieldT > 0).setAlpha(0.7 + 0.3 * Math.sin(this.time.now / 120));
  }
}
