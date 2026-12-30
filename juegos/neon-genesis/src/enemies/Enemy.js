// Base de enemigos: física, estados comunes (aturdimiento, hackeo, knockback), barra de vida, telegrafía y muerte.
import * as THREE from 'three';
import { GRAVITY } from '../world/Physics.js';
import { cloneMaterials, flash } from '../render/Toon.js';
import { ENEMY_MODELS } from './EnemyModels.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _c = new THREE.Vector3();
const RED = new THREE.Color(1, 0.2, 0.15), WHITE = new THREE.Color(1, 1, 1), GREEN = new THREE.Color(0.2, 1, 0.5);
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export class Enemy {
  constructor(game, def, pos, opts = {}) {
    this.game = game; this.def = def; this.pos = pos.clone(); this.vel = new THREE.Vector3(); this.yaw = opts.yaw ?? Math.random() * 6.28;
    this.maxHp = def.hp * (opts.hpMul || 1); this.hp = this.maxHp; this.alive = true; this.ally = false; this.allyT = 0;
    this.stunT = 0; this.exposed = 0; this.slow = 1; this.flashT = 0; this.hitT = 0; this.aggro = false; this.state = 'idle'; this.stateT = 0; this.cd = 1 + Math.random() * 1.5;
    this.poise = def.poise || 30; this.deathT = 0; this.invulnerable = false; this.windup = 0; this.striking = false; this.atk = null; this.pose = null; this.bank = 0; this.speedNow = 0;
    this.home = pos.clone(); this.t = Math.random() * 10; this.wish = new THREE.Vector3(); this.kb = new THREE.Vector3(); this.strafeDir = Math.random() < 0.5 ? 1 : -1; this.strafeT = 0;
    this.model = ENEMY_MODELS[def.model](); this.root = this.model.root; cloneMaterials(this.root); game.render.scene.add(this.root);
    this.r = def.bodyR ?? this.model.radius * 0.6; this.h = this.model.height; this.body = this; this.onGround = false; this.canStepAir = false;
    this.radius = this.model.radius; this.baseCenter = this.model.center; this._center = new THREE.Vector3(); this.lifted = 0; this.target = null;
    this._bar(); this._decal(); this.sleeping = true;
  }
  get center() { return this._center.set(this.pos.x, this.pos.y + this.baseCenter + (this.def.flying ? 0.3 : 0), this.pos.z); }
  // ---------- UI de enemigo ----------
  _bar() {
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.12), new THREE.MeshBasicMaterial({ color: 0x120a24, depthTest: false, transparent: true, opacity: 0.85 }));
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.08), new THREE.MeshBasicMaterial({ color: new THREE.Color(this.def.color || 0xff4466).multiplyScalar(1.5), depthTest: false, toneMapped: false })); fill.position.z = 0.001;
    this.bar = new THREE.Group(); this.bar.add(bg, fill); this.barFill = fill; bg.renderOrder = 20; fill.renderOrder = 21; this.bar.visible = false; this.bar.position.y = this.h + 0.5;
    this.root.add(this.bar);
  }
  _decal() {
    this.decal = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.25, 0.2).multiplyScalar(2), transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    this.decal.rotation.x = -Math.PI / 2; this.decal.visible = false; this.game.render.scene.add(this.decal);
    this.decalFill = new THREE.Mesh(new THREE.CircleGeometry(1, 32), this.decal.material.clone()); this.decalFill.material.opacity = 0.2; this.decalFill.rotation.x = -Math.PI / 2; this.decalFill.visible = false; this.game.render.scene.add(this.decalFill);
  }
  /** Telegrafía visual en el suelo (radio r, progreso 0..1). */
  showDecal(r, k, atPos = this.pos) {
    const gy = this.game.physics.groundHeight(atPos.x, atPos.z, atPos.y + 1.5); const y = (gy > -1e8 ? gy : atPos.y) + 0.06;
    for (const d of [this.decal, this.decalFill]) { d.visible = true; d.position.set(atPos.x, y, atPos.z); }
    this.decal.scale.setScalar(r); this.decal.material.opacity = 0.5 + 0.5 * k; this.decalFill.scale.setScalar(Math.max(0.01, r * k)); this.decalFill.material.opacity = 0.18 + 0.2 * k;
  }
  hideDecal() { this.decal.visible = false; this.decalFill.visible = false; }

  // ---------- Objetivos ----------
  pickTarget() {
    const g = this.game;
    if (this.ally) { const e = g.enemies.nearest(this.pos, 32, true); if (e) return { pos: e.pos, center: e.center, e, isPlayer: false }; return null; }
    const p = g.player; if (p.dead) return null; let best = { pos: p.pos, center: p.center, isPlayer: true }, bd = this.pos.distanceTo(p.pos) * 0.85;
    for (const e of g.enemies.list) { if (e.alive && e.ally) { const d = e.pos.distanceTo(this.pos); if (d < bd && d < 14) { bd = d; best = { pos: e.pos, center: e.center, e, isPlayer: false }; } } }
    return best;
  }
  hurtTarget(t, dmg, o = {}) {
    const g = this.game;
    if (t.isPlayer) return g.combat.damagePlayer(dmg, { from: o.from || this.pos, knock: o.knock ?? 3, source: this });
    if (this.ally) return g.combat.hitEnemy(t.e, dmg, { raw: true, knock: o.knock ?? 3, dir: _v.copy(t.pos).sub(this.pos), element: 'plasma', noCombo: true });
    return t.e.takeDamage(dmg * 0.7, { dir: _v.copy(t.pos).sub(this.pos), knock: o.knock ?? 3 });
  }
  shoot(from, dir, speed, dmg, color = 0xff4466, size = 0.17, extra = {}) {
    this.game.projectiles.spawn({ pos: from, dir, speed, damage: dmg, team: this.ally ? 'ally' : 'enemy', color, size, stretch: 2, life: 3.2, owner: this, knock: 3, element: 'plasma', ...extra });
    this.game.audio.sfx3d('enemyShot', from, 0.6);
  }
  /** Daño melee en un cono frontal respecto al yaw propio. */
  meleeStrike(range, dmg, arcDeg = 120, knock = 5) {
    const t = this.target; if (!t) return false; const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz);
    const rr = t.isPlayer ? this.game.player.radius : t.e.radius;
    if (d > range + rr || Math.abs(t.center.y - this.center.y) > 3.2) return false;
    if (d > 0.5 && (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / d < Math.cos(arcDeg / 2 * Math.PI / 180)) return false;
    this.hurtTarget(t, dmg, { knock }); return true;
  }

  // ---------- Efectos de estado ----------
  stun(t) { if (this.def.boss) { this.stunT = Math.max(this.stunT, Math.min(t, 1.2)); return; } this.stunT = Math.max(this.stunT, t * (this.def.stunResist ?? 1)); this.state = this.state === 'idle' ? 'idle' : 'stagger'; this.windup = 0; this.striking = false; this.hideDecal(); this.atk = null; this.pose = null; }
  hackAlly(t) {
    if (this.ally) { this.allyT = t; return; } this.ally = true; this.allyT = t; this.state = 'engage'; this.stateT = 0; this.windup = 0; this.hideDecal(); this.atk = null;
    this.game.particles.burst(this.center, 0x6bff9e, 20, 5, 0.3, 0.5); this.game.events.emit('enemyHacked', this);
  }
  pullTo(pt, strength, cont = false) {
    if (this.def.boss || this.def.anchored) return; _w.copy(pt).sub(this.pos); if (!this.def.flying) _w.y = 0; const d = _w.length(); if (d < 0.3) return; _w.divideScalar(d);
    const f = strength * (this.def.heavy ? 0.45 : 1) * (cont ? 0.016 : 0.07) * 60 * (cont ? 1 : 0.25); // continuo: impulso por frame; instantáneo: knock
    if (cont) { this.kb.addScaledVector(_w, Math.min(d * 6, strength) * 0.25); } else this.kb.addScaledVector(_w, Math.min(d * 3, f));
  }
  lift(h, dt) { this.lifted = h; this.vel.y = 0; this.pos.y += (this.game.physics.groundHeight(this.pos.x, this.pos.z, this.pos.y + 2) + h - this.pos.y) * Math.min(1, dt * 3); }

  takeDamage(d, info = {}) {
    if (!this.alive || this.invulnerable) return 0;
    this.hp -= d; this.flashT = 0.14; this.hitT = 3; this.aggro = true; this.sleeping = false;
    if (info.dir && info.knock && !this.def.boss) { const f = info.knock * (this.def.heavy ? 0.25 : 1); this.kb.x += info.dir.x * f; this.kb.z += info.dir.z * f; if (this.def.flying) this.kb.y += 0.2 * f; else if (f > 5 && !this.def.heavy) this.vel.y = Math.max(this.vel.y, 3); }
    if (info.stun > 0) this.stun(info.stun);
    this.poise -= d; if (this.poise <= 0 && !this.def.boss) { this.poise = this.def.poise || 30; if (!this.def.heavy || d > 50) this.stun(0.35); }
    this.game.events.emit('enemyHit', this);
    if (this.hp <= 0) { this.die(); }
    return d;
  }
  die() {
    if (!this.alive) return; this.alive = false; this.hp = 0; this.deathT = 0; const g = this.game; this.hideDecal(); this.bar.visible = false;
    const c = this.center; const col = this.def.color || 0xff6644;
    g.particles.burst(c, col, 30, 9, 0.4, 0.7, 5); g.fx.sphere(c, col, this.radius * 1.6, 0.35, 0.8); g.fx.ring(this.pos, col, this.radius * 3, 0.4); g.audio.sfx3d('enemyDie', c, 1);
    if (this.ally) g.events.emit('allyDied', this);
    g.level.dropLoot(this.pos, this.def);
    g.events.emit('enemyDied', this);
    if (this.def.flying) this.vel.set((Math.random() - 0.5) * 4, 2, (Math.random() - 0.5) * 4);
  }

  // ---------- Bucle ----------
  update(dt) {
    const g = this.game;
    if (!this.alive) { this._deathUpdate(dt); return; }
    this.t += dt; this.stateT += dt; this.flashT = Math.max(0, this.flashT - dt); this.hitT = Math.max(0, this.hitT - dt); this.exposed = Math.max(0, this.exposed - dt);
    const slowMul = this.slow; this.slow = 1;
    if (this.allyT > 0) { this.allyT -= dt; if (this.allyT <= 0) { this.ally = false; this.state = 'engage'; g.particles.burst(this.center, 0xff4466, 12, 4, 0.3, 0.4); } }
    const dP = this.pos.distanceTo(g.player.pos);
    if (this.sleeping && (dP < this.def.aggro && !g.player.dead)) { this.sleeping = false; this.aggro = true; this.onAggro?.(); }
    if (dP > 150 && !this.def.boss) { this.root.visible = false; return; } this.root.visible = true;
    this.lifted = 0;
    if (this.stunT > 0) { this.stunT -= dt; this.wish.set(0, 0, 0); this.speedNow = 0; if (this.def.flying) this.vel.y *= 0.9; }
    else if (!this.sleeping || this.ally) { this.target = this.pickTarget(); this.edt = dt * slowMul; this.think(dt * slowMul); }
    else this.speedNow = 0;
    this._physics(dt, slowMul);
    this._visuals(dt, dP);
  }
  _physics(dt, slowMul) {
    const g = this.game, W = g.physics;
    // velocidad horizontal hacia wish
    const acc = (this.onGround || this.def.flying ? 28 : 6) * dt;
    this.vel.x += Math.max(-acc, Math.min(acc, this.wish.x * slowMul - this.vel.x)); this.vel.z += Math.max(-acc, Math.min(acc, this.wish.z * slowMul - this.vel.z));
    if (this.def.flying) { const ty = this.wish.y; this.vel.y += Math.max(-acc, Math.min(acc, ty * slowMul - this.vel.y)); }
    else if (!this.lifted) { this.vel.y -= GRAVITY * dt; if (this.vel.y < -40) this.vel.y = -40; }
    // knockback con amortiguación
    this.kb.multiplyScalar(Math.max(0, 1 - dt * 6));
    if (this.pos.distanceTo(g.player.pos) > 90 && !this.alive) return;
    W.move(this, (this.vel.x + this.kb.x) * dt, ((this.def.flying ? this.vel.y : this.vel.y) + this.kb.y) * dt, (this.vel.z + this.kb.z) * dt);
    if (this.def.flying) this.onGround = false;
    if (this.pos.y < -40) { this.pos.copy(this.home); }
    this.speedNow = Math.hypot(this.vel.x, this.vel.z);
  }
  face(pt, dt, rate = 8) { const a = Math.atan2(pt.x - this.pos.x, pt.z - this.pos.z); this.yaw += angDiff(this.yaw, a) * Math.min(1, dt * rate); }
  setWish(dx, dz, speed) { const l = Math.hypot(dx, dz) || 1; this.wish.x = dx / l * speed; this.wish.z = dz / l * speed; }
  stop() { this.wish.x = this.wish.z = 0; }
  /** Línea de visión sencilla contra el mundo. */
  los(to) { _c.copy(this.center); _v.copy(to).sub(_c); const d = _v.length(); _v.divideScalar(d || 1); return !this.game.physics.raycast(_c, _v, d - 0.5, (b) => b.kind !== 'fence'); }
  _visuals(dt, dP) {
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    this.model.animate(dt, this, this.t);
    // flash por daño / telegrafía / exposición / hackeo
    let amt = 0, col = WHITE;
    if (this.flashT > 0) { amt = this.flashT / 0.14; col = WHITE; }
    else if (this.windup > 0) { amt = 0.35 + 0.4 * Math.abs(Math.sin(this.t * 22)); col = RED; }
    else if (this.ally) { amt = 0.35 + 0.1 * Math.sin(this.t * 8); col = GREEN; }
    else if (this.exposed > 0) { amt = 0.25; col = new THREE.Color(1, 0.9, 0.2); }
    else if (this.stunT > 0) { amt = 0.3 + 0.2 * Math.sin(this.t * 30); col = new THREE.Color(0.4, 0.8, 1); }
    if (amt !== this._lastAmt || amt > 0) { flash(this.root, amt, col); this._lastAmt = amt; }
    // barra de vida
    const show = this.hp < this.maxHp && (this.hitT > 0 || this.aggro) && !this.def.boss && dP < 45;
    this.bar.visible = show;
    if (show) { this.barFill.scale.x = Math.max(0.001, this.hp / this.maxHp); this.barFill.position.x = -(1 - this.hp / this.maxHp) * 0.63; this.bar.quaternion.copy(this.game.render.camera.quaternion); this.root.updateMatrixWorld(); const q = new THREE.Quaternion(); this.root.getWorldQuaternion(q); this.bar.quaternion.premultiply(q.invert()); }
    if (this.stunT > 0 && Math.random() < 0.3) this.game.particles.emit(this.pos.x + (Math.random() - 0.5), this.pos.y + this.h, this.pos.z + (Math.random() - 0.5), 0, 1, 0, 0x7fe8ff, 0.2, 0.3);
  }
  _deathUpdate(dt) {
    this.deathT += dt; const k = this.deathT / 0.9;
    if (this.def.flying) { this.vel.y -= GRAVITY * dt; this.game.physics.move(this, this.vel.x * dt, this.vel.y * dt, this.vel.z * dt); this.root.rotation.z += dt * 6; this.game.particles.trail(this.center, 0xff7733, 0.5, 0.3); }
    this.root.position.copy(this.pos); this.root.scale.setScalar(Math.max(0.001, 1 - k * k)); if (!this.def.flying) this.root.rotation.y += dt * 8;
    if (this.deathT > 0.9) this.dispose();
  }
  dispose() { this.removed = true; this.game.render.scene.remove(this.root, this.decal, this.decalFill); this.root.traverse((o) => { if (o.material && !o.userData.isOutline) o.material.dispose?.(); }); }
}
