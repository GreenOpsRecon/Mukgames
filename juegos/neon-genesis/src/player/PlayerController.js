// Controlador del jugador: locomoción (correr, salto doble, dash, deslizamiento, escalada, plataformas móviles),
// melee con combos, bloqueo/parada, animación. Un único controlador; las diferencias entre Kai y Akira son datos.
import * as THREE from 'three';
import { GRAVITY } from '../world/Physics.js';
import { buildCharacter, CharacterAnimator, MODEL_SPECS } from './CharacterModel.js';
import { CHARACTERS } from './CharacterData.js';

const RUN = 9.2, JUMP_V = 11.8, DOUBLE_V = 10.6, TERMINAL = -42;
const _w = new THREE.Vector3(), _t = new THREE.Vector3(), _q = new THREE.Vector3();
const approach = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

/** Ataque cuerpo a cuerpo propio de cada personaje (usado con [V] cuando el arma equipada no es melee). */
const NATIVE_MELEE = {
  kai: { damage: 15, range: 2.7, arc: 130, rate: 0.3, knock: 4, element: 'elec', stun: 0.3, color: 0x35e8ff },
  akira: { damage: 17, range: 3.1, arc: 150, rate: 0.3, knock: 4, element: 'slash', stun: 0, color: 0xff6fc0 },
};

export class PlayerController {
  constructor(game) {
    this.game = game;
    // cuerpo físico
    this.pos = new THREE.Vector3(0, 0.1, 15); this.vel = new THREE.Vector3(); this.r = 0.38; this.h = 1.75;
    this.onGround = false; this.groundBox = null; this.canStepAir = false;
    this.yaw = Math.PI; this.targetYaw = Math.PI;
    this.root = new THREE.Group(); game.render.scene.add(this.root);
    this.rigs = {};
    for (const id of Object.keys(CHARACTERS)) {
      const rig = buildCharacter(MODEL_SPECS[id]); rig.root.visible = false; this.root.add(rig.root);
      this.rigs[id] = { rig, anim: new CharacterAnimator(rig) };
    }
    this.charId = 'kai'; this.rigs.kai.rig.root.visible = true; this.weaponModel = null;
    // estado
    this.jumpsLeft = 2; this.coyote = 0; this.jumpBuf = 0; this.airDash = true; this.noClimb = 0;
    this.dashT = 0; this.dashCdT = 0; this.dashDir = new THREE.Vector3(); this.dashHit = new Set(); this.dashing = false;
    this.sliding = false; this.slideT = 0; this.slideDir = new THREE.Vector3();
    this.climbing = null; this.invuln = 0; this.hurtT = 0; this.dead = false; this.locked = false;
    this.blocking = false; this.blockTime = 0; this.aimTimer = 0; this.castT = 0; this.ultActive = false;
    this.melee = null; this.meleeCombo = 0; this.meleeGap = 0; this.meleeBuf = false; this.wasGround = false; this.fallSpeed = 0;
    this.trailT = 0; this.checkpoint = new THREE.Vector3(0, 0.1, 15); this.stepT = 0; this.platformDelta = new THREE.Vector3();
  }
  get radius() { return 0.5; }
  get center() { return _q.set(this.pos.x, this.pos.y + this.h * 0.55, this.pos.z); }
  get anim() { return this.rigs[this.charId].anim; }
  get rig() { return this.rigs[this.charId].rig; }
  get charData() { return CHARACTERS[this.charId]; }
  canAct() { return !this.locked && !this.dead && !this.ultActive && !this.climbing && !this.dashing && !this.sliding && this.hurtT <= 0; }

  setCharacter(id) {
    this.rigs[this.charId].rig.root.visible = false; this.charId = id; this.rigs[id].rig.root.visible = true;
    this.rigs[id].anim.state.yaw = this.yaw; this.refreshWeaponModel();
  }
  refreshWeaponModel() {
    if (this.weaponModel) this.weaponModel.parent?.remove(this.weaponModel);
    const accent = MODEL_SPECS[this.charId].accent; const id = this.game.weapons.id;
    this.weaponModel = this.game.weapons.getModel(id, accent); this.rig.mount.add(this.weaponModel); for (const k in this.rigs) this.rigs[k].rig.weaponModel = this.rig === this.rigs[k].rig ? this.weaponModel : null;
  }
  teleport(pos, yaw) {
    this.pos.copy(pos); this.vel.set(0, 0, 0); if (yaw !== undefined) { this.yaw = this.targetYaw = yaw; this.game.cam.yaw = yaw; }
    this.climbing = null; this.dashing = false; this.sliding = false; this.game.cam.snapTo(this.pos);
  }
  facePoint(pt) { this.targetYaw = Math.atan2(pt.x - this.pos.x, pt.z - this.pos.z); }

  // ---------- Daño recibido ----------
  onHurt(from, knock, dmg) {
    this.hurtT = 0.28; this.melee = null; this.castT = 0; this.sliding = false; this.dashing = false;
    if (from) { _w.set(this.pos.x - from.x, 0, this.pos.z - from.z).normalize(); this.vel.x = _w.x * knock * 2; this.vel.z = _w.z * knock * 2; if (knock > 2) this.vel.y = Math.max(this.vel.y, 5); }
    this.game.particles.burst(this.center, 0xff4060, 10, 6, 0.25, 0.4);
  }

  // ---------- Melee ----------
  startMelee(st) {
    if (!this.canAct() && !this.melee) return false;
    if (this.melee) { if (this.melee.t > this.melee.dur * 0.5) this.meleeBuf = st; return false; }
    const combo = this.meleeGap > 0 ? (this.meleeCombo + 1) % 3 : 0; this.meleeCombo = combo;
    const dur = Math.max(0.28, st.rate * 1.2);
    this.melee = { t: 0, dur, combo, st, done: false };
    // auto-orientación y avance hacia el enemigo más cercano en el frente
    const cy = this.game.cam.yaw; let best = null, bd = 6.5;
    for (const e of this.game.enemies.list) {
      if (!e.alive || e.ally) continue; const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz);
      const a = Math.abs(angDiff(cy, Math.atan2(dx, dz))); if (d < bd && a < 1.3) { bd = d; best = e; }
    }
    this.targetYaw = best ? Math.atan2(best.pos.x - this.pos.x, best.pos.z - this.pos.z) : (this.moveInput > 0.2 ? this.wishYaw : cy);
    this.yaw = this.targetYaw;
    const lunge = best ? Math.min(7, Math.max(0, bd - 1.2) * 4.5 + 2) : 3.2;
    this.vel.x = Math.sin(this.targetYaw) * lunge * (combo === 2 ? 1.4 : 1); this.vel.z = Math.cos(this.targetYaw) * lunge * (combo === 2 ? 1.4 : 1);
    this.game.audio.sfx(st.sfx || 'swing'); return true;
  }
  _meleeHit(m) {
    const g = this.game, st = m.st, id = this.charId, P = g.party; m.done = true;
    const mult = m.combo === 2 ? 1.7 : 1, swordBonus = 1 + (st.element === 'slash' || st.kind === 'melee' ? P.mod(id, 'swordDmg') : 0);
    const range = st.range, arc = st.arc;
    const col = st.color || 0xff7bd0;
    const origin = this.pos;
    g.fx.slash(origin, this.yaw, m.combo, col, range);
    const n = g.combat.meleeArc(origin, this.yaw, range, arc, st.damage * mult * swordBonus, { knock: st.knock * mult, element: st.element || 'slash', stun: (st.stun || 0) + (m.combo === 2 ? 0.5 : 0), hitstop: m.combo === 2 ? 0.1 : 0.05, shake: m.combo === 2 ? 0.35 : 0.15 });
    g.particles.burst(_t.set(this.pos.x + Math.sin(this.yaw) * range * 0.6, this.pos.y + 1.1, this.pos.z + Math.cos(this.yaw) * range * 0.6), col, 8, 6, 0.25, 0.25);
    if (m.combo === 2 && st.wave) {
      g.projectiles.spawn({ pos: _t.set(this.pos.x, this.pos.y + 1.1, this.pos.z), dir: _w.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), speed: 32, damage: st.damage * 1.2, color: col, size: 0.9, stretch: 0.25, life: 0.8, pierce: 4, element: 'slash', owner: this, knock: 4 });
    }
    if (n) g.audio.sfx('slashHit');
  }
  tryNativeMelee() { const w = this.game.weapons.stats; if (this.game.weapons.def.kind === 'melee') return this.startMelee(w); return this.startMelee({ ...NATIVE_MELEE[this.charId], sfx: 'punch' }); }

  // ---------- Bucle principal ----------
  update(dt) {
    const g = this.game, inp = g.input, P = g.party, id = this.charId, A = this.anim, st = A.state;
    this.invuln = Math.max(0, this.invuln - dt); this.hurtT = Math.max(0, this.hurtT - dt); this.dashCdT = Math.max(0, this.dashCdT - dt);
    this.castT = Math.max(0, this.castT - dt); this.aimTimer = Math.max(0, this.aimTimer - dt); this.noClimb = Math.max(0, this.noClimb - dt);
    this.meleeGap = Math.max(0, this.meleeGap - dt); this.coyote = Math.max(0, this.coyote - dt); this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    const active = g.state === 'playing' && !this.dead && !this.locked;
    const mv = active ? inp.move() : { x: 0, y: 0 };
    const cyaw = g.cam.yaw, fx = Math.sin(cyaw), fz = Math.cos(cyaw), rx = -Math.cos(cyaw), rz = Math.sin(cyaw);
    let wx = fx * mv.y + rx * mv.x, wz = fz * mv.y + rz * mv.x; const wl = Math.hypot(wx, wz); this.moveInput = wl;
    if (wl > 1) { wx /= wl; wz /= wl; }
    this.wishYaw = wl > 0.05 ? Math.atan2(wx, wz) : this.yaw;
    if (inp.pressed('jump') && active) this.jumpBuf = 0.14;

    // plataformas móviles: arrastran al jugador
    if (this.groundBox && this.groundBox.delta) { this.pos.add(this.groundBox.delta); }

    // ---- Estados que dominan el movimiento ----
    if (this.ultActive || this.locked || this.dead) { this._finishFrame(dt, wx, wz); return; }
    this.blocking = active && inp.isDown('block') && !this.melee && !this.dashing && !this.sliding && !this.climbing && this.hurtT <= 0;
    this.blockTime = this.blocking ? this.blockTime + dt : 0;

    if (this.dashing) this._dash(dt);
    else if (this.climbing) this._climb(dt, mv, active);
    else {
      this._locomotion(dt, wx, wz, wl, active, mv);
    }

    // ---- Acciones de combate ----
    if (active) {
      if (inp.pressed('melee')) this.tryNativeMelee();
      if (this.meleeBuf && !this.melee) { const s = this.meleeBuf; this.meleeBuf = false; this.startMelee(s); }
    }
    if (this.melee) {
      const m = this.melee; m.t += dt;
      if (!m.done && m.t >= m.dur * 0.4) this._meleeHit(m);
      if (m.t >= m.dur) { this.melee = null; this.meleeGap = 0.55; }
    }
    this._finishFrame(dt, wx, wz);
  }

  _locomotion(dt, wx, wz, wl, active, mv) {
    const g = this.game, inp = g.input, P = g.party, id = this.charId;
    const spd = RUN * P.stat(id, 'speed') * (this.blocking ? 0.45 : 1) * (this.melee ? 0.35 : 1) * (this.hurtT > 0 ? 0.3 : 1);
    // deslizamiento
    if (this.sliding) {
      this.slideT -= dt; const k = Math.max(0, this.slideT / 0.8);
      const sp = 6.5 + 10 * k; this.vel.x = this.slideDir.x * sp; this.vel.z = this.slideDir.z * sp;
      if (wl > 0.1) { this.slideDir.x += (wx - this.slideDir.x) * dt * 2; this.slideDir.z += (wz - this.slideDir.z) * dt * 2; this.slideDir.normalize(); }
      if (this.jumpBuf > 0 && this.onGround) { this.sliding = false; this.h = 1.75; this.vel.y = JUMP_V * 0.95; this.vel.x *= 1.15; this.vel.z *= 1.15; this.jumpBuf = 0; this.jumpsLeft = 1; g.audio.sfx('jump'); }
      else if ((this.slideT <= 0 || !inp.isDown('slide') && this.slideT < 0.45) && !g.physics.overlaps(_t.copy(this.pos), this.r, 1.75)) { this.sliding = false; this.h = 1.75; }
      else if (this.slideT <= -1.5) { this.sliding = false; this.h = 1.75; }
      if (Math.random() < 0.7) g.particles.emit(this.pos.x, this.pos.y + 0.1, this.pos.z, (Math.random() - 0.5) * 2, 1.5, (Math.random() - 0.5) * 2, MODEL_SPECS[id].accent, 0.25, 0.3);
    } else {
      // movimiento horizontal con aceleración
      const accel = (this.onGround ? 70 : 26) * dt;
      let tx = wx * spd * Math.min(1, wl), tz = wz * spd * Math.min(1, wl);
      if (this.hurtT > 0.15) { tx = this.vel.x; tz = this.vel.z; }
      this.vel.x = approach(this.vel.x, tx, accel * (wl < 0.05 ? 1.2 : 1)); this.vel.z = approach(this.vel.z, tz, accel * (wl < 0.05 ? 1.2 : 1));
      // deslizar
      if (active && inp.pressed('slide') && this.onGround && Math.hypot(this.vel.x, this.vel.z) > 4.5 && !this.melee) {
        this.sliding = true; this.slideT = 0.8; this.h = 1.0; this.slideDir.set(this.vel.x, 0, this.vel.z).normalize(); g.audio.sfx('slide');
        g.particles.burst(this.pos, 0xffffff, 6, 3, 0.25, 0.3);
      }
      // dash
      if (active && inp.pressed('dash') && this.dashCdT <= 0 && (this.onGround || this.airDash) && !this.melee) this._startDash(wx, wz, wl);
      // escalada
      if (active && this.noClimb <= 0 && !this.onGround && wl > 0.2) {
        const c = g.physics.findClimb(this.pos, this.r, this.h, wx / wl, wz / wl); if (c) this._startClimb(c);
      } else if (active && this.noClimb <= 0 && this.onGround && wl > 0.4 && inp.isDown('jump')) {
        const c = g.physics.findClimb(this.pos, this.r, this.h, wx / wl, wz / wl); if (c) this._startClimb(c);
      }
    }
    if (this.climbing || this.dashing) return;
    // salto
    if (this.onGround) { this.coyote = 0.11; this.jumpsLeft = 2; this.airDash = true; }
    if (this.jumpBuf > 0 && active && !this.sliding) {
      if (this.coyote > 0) { this.vel.y = JUMP_V; this.coyote = 0; this.jumpBuf = 0; this.jumpsLeft = 1; this.onGround = false; this.groundBox = null; g.audio.sfx('jump');
        g.particles.ringBurst(this.pos, 0xffffff, 10, 4, 0.2, 0.3); }
      else if (this.jumpsLeft > 0) { this.vel.y = DOUBLE_V; this.jumpsLeft--; this.jumpBuf = 0; g.audio.sfx('doubleJump'); this.anim.triggerFlip();
        g.fx.ring(_t.copy(this.pos).setY(this.pos.y + 0.2), MODEL_SPECS[id].accent, 2.2, 0.3); g.particles.ringBurst(this.pos, MODEL_SPECS[id].accent, 16, 5, 0.25, 0.4); }
    }
    // gravedad consistente (más pesada al caer, salto variable)
    let gr = GRAVITY; if (this.vel.y < 0) gr *= 1.35; else if (!inp.isDown('jump') && this.vel.y > 0 && !this.sliding) gr *= 1.9;
    if (!this.onGround || this.vel.y > 0) this.vel.y = Math.max(TERMINAL, this.vel.y - gr * dt);
    else this.vel.y = -2;
    // resolver física
    this.fallSpeed = this.vel.y;
    g.physics.move(this, this.vel.x * dt, this.vel.y * dt, this.vel.z * dt);
    if (this.onGround && !this.wasGround && this.fallSpeed < -7) this._land();
    if (this.pos.y < -32) this.fellOff();
  }
  _land() {
    const g = this.game; g.audio.sfx('land'); g.particles.ringBurst(this.pos, 0xb9a8ff, 14, 5, 0.25, 0.35);
    if (this.fallSpeed < -20) { g.cam.shake(0.25); g.fx.ring(this.pos, 0xb9a8ff, 3, 0.3); }
  }
  fellOff() {
    const g = this.game, m = g.party.active; m.hp = Math.max(1, m.hp - g.party.stat(m.id, 'maxHp') * 0.12);
    g.ui.toast('Sistema de rescate: reubicado'); g.render.fx.hit = 0.6; g.audio.sfx('hurt');
    this.teleport(this.checkpoint); this.invuln = 1.2;
  }
  // ---- Dash ----
  _startDash(wx, wz, wl) {
    const g = this.game, id = this.charId, P = g.party;
    this.dashing = true; this.dashT = id === 'kai' ? 0.22 : 0.18; this.dashSpeed = id === 'kai' ? 38 : 30;
    if (wl > 0.1) this.dashDir.set(wx / wl, 0, wz / wl); else this.dashDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    this.targetYaw = this.yaw = Math.atan2(this.dashDir.x, this.dashDir.z);
    this.dashCdT = P.stat(id, 'dashCd'); if (!this.onGround) this.airDash = false;
    this.invuln = Math.max(this.invuln, this.dashT + 0.12); this.dashHit.clear(); this.melee = null; this.vel.y = 0;
    g.audio.sfx(id === 'kai' ? 'dashKai' : 'dashAkira'); g.cam.kickFov(10);
    g.particles.burst(_t.copy(this.pos).setY(this.pos.y + 1), MODEL_SPECS[id].accent, 12, 5, 0.3, 0.3);
    g.fx.ring(_t.copy(this.pos).setY(this.pos.y + 0.1), MODEL_SPECS[id].accent, 2.5, 0.25);
    g.events.emit('dash', id);
  }
  _dash(dt) {
    const g = this.game, id = this.charId; this.dashT -= dt;
    const sp = this.dashSpeed * (0.55 + 0.45 * Math.min(1, this.dashT / 0.12));
    const before = _t.copy(this.pos);
    g.physics.move(this, this.dashDir.x * sp * dt, 0, this.dashDir.z * sp * dt, { step: 0.5 });
    this.vel.set(this.dashDir.x * sp, 0, this.dashDir.z * sp);
    // sin gravedad durante dash; mantener altura (si no hay suelo caerá después)
    const acc = MODEL_SPECS[id].accent;
    g.particles.emit(this.pos.x, this.pos.y + 0.9 + (Math.random() - 0.5), this.pos.z, 0, 0, 0, acc, 0.6, 0.35, { grow: -0.5 });
    g.particles.emit(this.pos.x, this.pos.y + 0.4, this.pos.z, 0, 0, 0, acc, 0.4, 0.3, { grow: -0.3 });
    if (id === 'kai') { // el dash cuántico electrifica a los enemigos que atraviesa
      for (const e of g.enemies.list) {
        if (!e.alive || e.ally || this.dashHit.has(e)) continue;
        if (e.center.distanceTo(this.center) < 1.8 + e.radius) { this.dashHit.add(e); g.combat.hitEnemy(e, 14, { element: 'elec', stun: 0.6, knock: 3, dir: this.dashDir, hitstop: 0.04 }); g.fx.lightning(this.center, e.center, 0x7fe8ff); }
      }
    }
    if (this.dashT <= 0 || (this.wallHit && this.dashT < 0.1)) { this.dashing = false; this.vel.x *= 0.35; this.vel.z *= 0.35; if (id === 'kai') g.fx.ring(_t.copy(this.pos).setY(this.pos.y + 0.1), acc, 2, 0.2); }
    this.wasGround = this.onGround;
  }
  // ---- Escalada ----
  _startClimb(c) {
    this.climbing = c; this.vel.set(0, 0, 0); this.sliding = false; this.h = 1.75; this.melee = null;
    const n = c.normal, b = c.box;
    if (n.x) this.pos.x = n.x > 0 ? b.max.x + this.r + 0.04 : b.min.x - this.r - 0.04;
    if (n.z) this.pos.z = n.z > 0 ? b.max.z + this.r + 0.04 : b.min.z - this.r - 0.04;
    this.targetYaw = this.yaw = Math.atan2(-n.x, -n.z); this.game.audio.sfx('grab'); this.jumpsLeft = 1; this.airDash = true;
  }
  _climb(dt, mv, active) {
    const g = this.game, c = this.climbing, n = c.normal, b = c.box;
    const cr = Math.sign(-Math.cos(g.cam.yaw) * (-n.z) + Math.sin(g.cam.yaw) * n.x) || 1; // lateral relativo a cámara
    const up = mv.y * 4.6, lat = mv.x * 3.2 * cr; const t = { x: -n.z, z: n.x };
    this.vel.set(0, up, 0);
    g.physics.move(this, t.x * lat * dt, up * dt, t.z * lat * dt, { step: 0 });
    // re-anclar a la pared
    if (n.x) this.pos.x = n.x > 0 ? b.max.x + this.r + 0.04 : b.min.x - this.r - 0.04;
    if (n.z) this.pos.z = n.z > 0 ? b.max.z + this.r + 0.04 : b.min.z - this.r - 0.04;
    this.onGround = false; this.groundBox = null;
    if (this.pos.y + this.h * 0.45 >= b.max.y && mv.y > 0.1) { // trepar por encima del borde
      this.vel.set(-n.x * 4.5, 8.6, -n.z * 4.5); this.climbing = null; this.noClimb = 0.45; this.game.audio.sfx('jump'); return;
    }
    if (this.jumpBuf > 0) { // salto de pared
      this.vel.set(n.x * 8, JUMP_V, n.z * 8); this.climbing = null; this.noClimb = 0.4; this.jumpsLeft = 1; this.jumpBuf = 0; this.yaw = this.targetYaw = Math.atan2(n.x, n.z); g.audio.sfx('doubleJump'); return;
    }
    if (g.input.pressed('slide') || this.pos.y <= b.min.y + 0.1 && mv.y < 0 || !g.physics.findClimb(this.pos, this.r, this.h, -n.x, -n.z, 0.3)) { this.climbing = null; this.noClimb = 0.25; }
    this.wasGround = false;
  }
  // ---- Final de frame: orientación, animación, transformaciones ----
  _finishFrame(dt, wx, wz) {
    const g = this.game, A = this.anim, st = A.state;
    // orientación
    const aim = this.aimTimer > 0 || this.blocking;
    if (!this.climbing && !this.dashing && !this.melee && !this.locked && !this.ultActive) {
      if (aim && !this.sliding) this.targetYaw = g.cam.yaw; else if (this.moveInput > 0.1 && !this.sliding && this.hurtT <= 0) this.targetYaw = this.wishYaw;
    }
    if (this.sliding) this.targetYaw = Math.atan2(this.slideDir.x, this.slideDir.z);
    this.yaw += angDiff(this.yaw, this.targetYaw) * (1 - Math.exp(-dt * (this.melee || aim ? 30 : 16)));
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    // animación
    const hs = Math.hypot(this.vel.x, this.vel.z); st.speed = hs; st.vel.copy(this.vel); st.yaw = this.yaw;
    st.loco = this.climbing ? 'climb' : this.sliding ? 'slide' : this.dashing ? 'dash' : !this.onGround ? (this.vel.y > 0.5 ? 'jump' : 'fall') : hs > 0.6 ? 'run' : 'idle';
    st.action = this.ultActive ? 'ult' : this.hurtT > 0 ? 'hurt' : this.castT > 0 ? 'cast' : this.melee ? 'melee' : this.blocking ? 'block' : (this.aimTimer > 0 && g.weapons.def.kind !== 'melee') ? 'shoot' : this.poseAction || null;
    const ik = this.rig.aimIK; if (ik) {
      const wd = g.weapons.def, ranged = wd.kind !== 'melee', free = !this.climbing && !this.sliding && !this.dashing && !this.dead && !this.locked && !this.ultActive && !this.blocking && !this.melee && this.hurtT <= 0 && this.castT <= 0;
      if (this.melee && !ranged && !this.dead && !this.ultActive && this.hurtT <= 0) { ik.mode = 'slash'; ik.slash.c = this.melee.combo % 3; ik.slash.p = this.melee.t / this.melee.dur; ik.twoHand = false; } else {
      ik.mode = !free ? 'none' : (st.action === 'shoot' && ranged) ? 'aim' : st.action ? 'none' : ranged ? 'ready' : 'sword';
      if (ik.mode === 'aim') { ik.target.copy(g.weapons.getAim().point); g.cam.forward(ik.fwd); } ik.twoHand = ik.mode !== 'sword' && !!this.weaponModel?.userData.grip2; }
    }
    if (this.melee) { st.actionT = this.melee.t / this.melee.dur; st.combo = this.melee.combo; }
    st.pitch = Math.max(-0.5, Math.min(0.8, -g.cam.pitch * 0.8 + 0.1));
    A.update(dt);
    // pasos
    if (st.loco === 'run' && this.onGround) { this.stepT += dt * hs; if (this.stepT > 3.6) { this.stepT = 0; g.audio.sfx('step'); g.particles.emit(this.pos.x, this.pos.y + 0.05, this.pos.z, 0, 0.6, 0, 0xa090ff, 0.18, 0.25); } }
    this.wasGround = this.onGround;
  }
}
