// Cinco arquetipos de enemigo con IA propia (máquinas de estados) + tabla de definiciones.
import * as THREE from 'three';
import { Enemy } from './Enemy.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Vector3();

export const ENEMY_DEFS = {
  drone:    { id: 'drone',    name: 'Dron de Vigilancia', model: 'drone',    hp: 42,  xp: 14, credits: [4, 9],   aggro: 30, flying: true, color: 0xff5a3d, poise: 25, bodyR: 0.5 },
  mech:     { id: 'mech',     name: 'Robot Guardián',     model: 'mech',     hp: 240, xp: 45, credits: [18, 32], aggro: 24, color: 0xff7a3d, heavy: true, poise: 120, bodyR: 0.9, stunResist: 0.5 },
  soldier:  { id: 'soldier',  name: 'Soldado Cibernético',model: 'soldier',  hp: 78,  xp: 22, credits: [8, 16],  aggro: 32, color: 0xff3b4a, poise: 35, bodyR: 0.4 },
  assassin: { id: 'assassin', name: 'Asesino Tecnológico',model: 'assassin', hp: 60,  xp: 30, credits: [14, 24], aggro: 30, color: 0xd04bff, poise: 25, bodyR: 0.4 },
  sniper:   { id: 'sniper',   name: 'Francotirador Láser', model: 'sniper', hp: 55, xp: 28, credits: [12, 22], aggro: 48, color: 0x35d8ff, poise: 30, bodyR: 0.4 },
  bomber:   { id: 'bomber',   name: 'Dron Kamikaze',      model: 'bomber',   hp: 26,  xp: 10, credits: [3, 7],   aggro: 30, flying: true, color: 0xffd84a, poise: 10, bodyR: 0.42 },
  shielder: { id: 'shielder', name: 'Centinela de Escudo',model: 'shielder', hp: 190, xp: 40, credits: [16, 28], aggro: 26, color: 0x6bb8ff, heavy: true, poise: 90, bodyR: 0.7, stunResist: 0.6 },
  turret:   { id: 'turret',   name: 'Torreta Automática', model: 'turret',   hp: 110, xp: 26, credits: [10, 18], aggro: 38, color: 0xff7a3d, anchored: true, poise: 1e9, bodyR: 0.6 },
  weaver:   { id: 'weaver',   name: 'Tejedor de Enjambres',model: 'weaver',  hp: 100, xp: 38, credits: [18, 30], aggro: 36, color: 0xb04bff, poise: 40, bodyR: 0.45 },
  beast:    { id: 'beast',    name: 'Bestia Biomecánica', model: 'beast',    hp: 120, xp: 32, credits: [10, 20], aggro: 28, color: 0x6bff9e, organic: true, poise: 50, bodyR: 0.6 },
};

/** Utilidades de combate compartidas. */
function lead(from, t, speed, g) { // apunta con predicción simple
  const tp = t.isPlayer ? g.player : t.e; const vel = tp.vel || _m.set(0, 0, 0);
  const d = from.distanceTo(t.center); const k = Math.min(0.35, d / speed);
  return _w.copy(t.center).addScaledVector(vel, k * 0.8);
}

// ----------------------------------------------------------------- DRON
class Drone extends Enemy {
  think(dt) {
    const g = this.game, t = this.target; if (!t) { this.stop(); this.wish.y = Math.sin(this.t * 2) * 0.5; return; }
    this.edt = dt; const d = Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z);
    const gy = g.physics.groundHeight(this.pos.x, this.pos.z, this.pos.y + 1); const wantY = (t.pos.y + 3.3) - this.pos.y;
    this.wish.y = Math.max(-5, Math.min(5, wantY * 2)) + Math.sin(this.t * 2.2) * 0.6; if (this.pos.y < (gy > -1e8 ? gy : 0) + 2) this.wish.y = Math.max(this.wish.y, 3);
    this.face(t.pos, dt, 9); this.cd -= dt; this.strafeT -= dt; if (this.strafeT < 0) { this.strafeT = 1.5 + Math.random() * 1.5; this.strafeDir *= -1; }
    switch (this.state) {
      case 'idle': case 'engage': {
        const want = 10; const toward = d > want + 2 ? 1 : d < want - 3 ? -1 : 0; const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, l = d || 1;
        this.wish.x = (dx / l * toward + (-dz / l) * this.strafeDir * 0.8) * 6; this.wish.z = (dz / l * toward + (dx / l) * this.strafeDir * 0.8) * 6; this.bank = this.strafeDir * 0.5;
        if (this.cd <= 0 && d < 28 && this.los(t.center)) { this.state = 'burst'; this.stateT = 0; this.shots = 0; this.windup = 0.01; g.audio.sfx3d('telegraph', this.pos, 0.6); }
        break;
      }
      case 'burst': {
        this.stop(); this.wish.x = this.wish.z = 0;
        if (this.stateT < 0.55) { this.windup = this.stateT / 0.55; }
        else { this.windup = 0; if (this.shots < 3 && this.stateT > 0.55 + this.shots * 0.2) { this.shots++; const from = this.center.clone().addScaledVector(_v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), 0.5); const dir = lead(from, t, 24, g).clone().sub(from).normalize(); this.shoot(from, dir, 24, this.ally ? 12 : 8, 0xff5a3d, 0.16); }
          if (this.shots >= 3 && this.stateT > 1.3) { this.state = 'engage'; this.cd = 1.6 + Math.random() * 1.6; } }
        break;
      }
      default: this.state = 'engage';
    }
  }
}
// ----------------------------------------------------------------- ROBOT GUARDIÁN
class Mech extends Enemy {
  constructor(...a) { super(...a); this.chargeCd = 3; this.dirC = new THREE.Vector3(); this.hit = false; }
  think(dt) {
    const g = this.game, t = this.target; if (!t) { this.stop(); return; }
    const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz); this.cd -= dt; this.chargeCd -= dt; this.edt = dt;
    switch (this.state) {
      case 'idle': case 'engage': {
        this.face(t.pos, dt, 5); this.pose = null; this.atk = null; this.windup = 0; this.striking = false;
        if (d > 3.3) this.setWish(dx, dz, 4.0); else this.stop();
        if (d < 4.0 && this.cd <= 0) { this.state = 'slam'; this.stateT = 0; this.hit = false; this.atk = 'slam'; g.audio.sfx3d('telegraph', this.pos, 0.8); }
        else if (d > 7 && d < 18 && this.chargeCd <= 0 && this.los(t.center)) { this.state = 'chargeWind'; this.stateT = 0; this.atk = 'charge'; this.dirC.set(dx, 0, dz).normalize(); g.audio.sfx3d('telegraph', this.pos, 0.8); }
        break;
      }
      case 'slam': {
        this.stop(); const W = 0.85; if (this.stateT < W) { this.windup = this.stateT / W; this.showDecal(4.0, this.windup); this.face(t.pos, dt, 4); }
        else if (!this.hit) { this.hit = true; this.striking = true; this.windup = 0; this.hideDecal(); g.cam.shake(0.3 / Math.max(1, d * 0.2)); g.fx.ring(this.pos, 0xff7a3d, 4.2, 0.4); g.particles.ringBurst(this.pos, 0xff7a3d, 24, 9, 0.35, 0.5); g.audio.sfx3d('slam', this.pos, 1);
          this.meleeStrike(4.0, this.ally ? 25 : 22, 360, 8); this.strikeAreaAllies?.(); }
        if (this.stateT > 1.6) { this.state = 'engage'; this.cd = 1.4 + Math.random(); this.striking = false; this.atk = null; }
        break;
      }
      case 'chargeWind': {
        this.stop(); this.windup = Math.min(1, this.stateT / 0.7); this.face(t.pos, dt, 7); this.dirC.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        if (this.stateT > 0.7) { this.state = 'charge'; this.stateT = 0; this.windup = 0; this.hit = false; g.audio.sfx3d('chargeGo', this.pos, 0.8); }
        break;
      }
      case 'charge': {
        this.wish.x = this.dirC.x * 15; this.wish.z = this.dirC.z * 15; this.kb.set(0, 0, 0);
        g.particles.emit(this.pos.x, this.pos.y + 0.2, this.pos.z, 0, 1, 0, 0xff7a3d, 0.5, 0.3);
        if (!this.hit && t.pos.distanceTo(this.pos) < 2.0 + this.r) { this.hit = true; this.hurtTarget(t, this.ally ? 28 : 20, { knock: 9 }); }
        if (this.stateT > 0.85 || this.wallHit) { this.state = 'recover'; this.stateT = 0; this.chargeCd = 6 + Math.random() * 2; if (this.wallHit) { this.stun(1.2); g.cam.shake(0.2); g.particles.burst(this.center, 0xffaa55, 14, 6, 0.3, 0.4); } this.atk = null; }
        break;
      }
      case 'recover': this.stop(); if (this.stateT > 0.9) { this.state = 'engage'; this.cd = 0.8; } break;
      case 'stagger': this.stop(); if (this.stunT <= 0) this.state = 'engage'; break;
    }
  }
}
// ----------------------------------------------------------------- SOLDADO CIBERNÉTICO
class Soldier extends Enemy {
  think(dt) {
    const g = this.game, t = this.target; if (!t) { this.stop(); return; }
    const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz), l = d || 1; this.cd -= dt; this.strafeT -= dt; if (this.strafeT < 0) { this.strafeT = 1.2 + Math.random() * 1.6; this.strafeDir *= -1; }
    this.face(t.pos, dt, 10); this.edt = dt;
    switch (this.state) {
      case 'idle': case 'engage': {
        this.pose = null; this.windup = 0;
        let toward = d > 15 ? 1 : d < 8 ? -1 : 0; const sp = toward < 0 ? 5.2 : 4.4;
        this.wish.x = (dx / l * toward + (-dz / l) * this.strafeDir * (toward ? 0.4 : 1)) * sp; this.wish.z = (dz / l * toward + (dx / l) * this.strafeDir * (toward ? 0.4 : 1)) * sp;
        if (this.cd <= 0 && d < 30 && this.los(t.center)) { this.state = 'burst'; this.stateT = 0; this.shots = 0; g.audio.sfx3d('telegraph', this.pos, 0.5); }
        break;
      }
      case 'burst': {
        this.wish.multiplyScalar(0.9); this.pose = 'aim';
        if (this.stateT < 0.5) this.windup = this.stateT / 0.5 * 0.6;
        else { this.windup = 0; const n = Math.floor((this.stateT - 0.5) / 0.14); while (this.shots < Math.min(4, n + 1)) { this.shots++; const from = this.center.clone().addScaledVector(_v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), 0.7).setY(this.pos.y + 1.3); const aim = lead(from, t, 38, g).clone(); aim.x += (Math.random() - 0.5) * 0.8; aim.y += (Math.random() - 0.5) * 0.5; const dir = aim.sub(from).normalize(); this.shoot(from, dir, 38, this.ally ? 10 : 7, 0xff3b4a, 0.12); g.particles.burst(from, 0xff6a6a, 3, 3, 0.2, 0.1); }
          if (this.stateT > 1.5) { this.state = 'engage'; this.cd = 1.3 + Math.random() * 1.2; } }
        break;
      }
      case 'stagger': this.stop(); if (this.stunT <= 0) this.state = 'engage'; break;
    }
  }
}
// ----------------------------------------------------------------- ASESINO TECNOLÓGICO
class Assassin extends Enemy {
  constructor(...a) { super(...a); this.alpha = 1; }
  think(dt) {
    const g = this.game, t = this.target; if (!t) { this.stop(); return; }
    const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz), l = d || 1; this.cd -= dt; this.edt = dt;
    switch (this.state) {
      case 'idle': case 'engage': {
        this.pose = null; this.windup = 0; this.root.visible = true; this.face(t.pos, dt, 10);
        this.strafeT -= dt; if (this.strafeT < 0) { this.strafeT = 0.8 + Math.random(); this.strafeDir *= -1; }
        const toward = d > 7 ? 1 : d < 4 ? -0.4 : 0; this.wish.x = (dx / l * toward + (-dz / l) * this.strafeDir * 0.9) * 8; this.wish.z = (dz / l * toward + (dx / l) * this.strafeDir * 0.9) * 8;
        if (this.cd <= 0 && d < 20) { this.state = 'vanish'; this.stateT = 0; g.audio.sfx3d('vanish', this.pos, 0.7); g.particles.burst(this.center, 0xd04bff, 18, 5, 0.3, 0.5); }
        else if (d < 2.4 && this.cd <= 0.6) { this.state = 'slash'; this.stateT = 0; this.hits = 0; }
        break;
      }
      case 'vanish': {
        this.stop(); this.windup = 0.3; this.root.visible = this.stateT < 0.12;
        if (this.stateT > 0.45) { // reaparece detrás del objetivo
          const tp = t.isPlayer ? g.player : t.e; const back = _v.set(-Math.sin(tp.yaw ?? 0), 0, -Math.cos(tp.yaw ?? 0)).multiplyScalar(2.1);
          const np = _m.set(t.pos.x + back.x, t.pos.y, t.pos.z + back.z); if (!g.physics.overlaps(np, this.r, this.h)) this.pos.copy(np); else { this.pos.x = t.pos.x + (Math.random() - 0.5) * 3; this.pos.z = t.pos.z + (Math.random() - 0.5) * 3; this.pos.y = t.pos.y + 0.1; }
          this.vel.set(0, 0, 0); this.root.visible = true; g.particles.burst(this.center, 0xd04bff, 18, 5, 0.3, 0.5); g.fx.ring(this.pos, 0xd04bff, 2, 0.3); this.state = 'slash'; this.stateT = 0; this.hits = 0; this.windup = 0; g.audio.sfx3d('blink', this.pos, 0.7); }
        break;
      }
      case 'slash': {
        this.face(t.pos, dt, 20); this.stop(); const W = 0.28;
        if (this.stateT < W) { this.pose = 'windup'; this.windup = this.stateT / W * 0.8; }
        else { this.windup = 0; this.pose = 'slash'; const need = Math.floor((this.stateT - W) / 0.3) + 1; while (this.hits < Math.min(2, need)) { this.hits++; this.meleeStrike(2.8, this.ally ? 14 : 11, 160, 5); g.audio.sfx3d('swing', this.pos, 0.6); g.fx.slash(this.pos, this.yaw, this.hits - 1, 0xd04bff, 2.4); } }
        if (this.stateT > 1.0) { this.state = 'retreat'; this.stateT = 0; this.pose = null; }
        break;
      }
      case 'retreat': { this.face(t.pos, dt, 6); this.setWish(-dx, -dz, 11); if (this.stateT > 0.55) { this.state = 'engage'; this.cd = 2.2 + Math.random() * 1.6; } break; }
      case 'stagger': this.stop(); this.root.visible = true; if (this.stunT <= 0) this.state = 'engage'; break;
    }
  }
}
// ----------------------------------------------------------------- BESTIA BIOMECÁNICA
class Beast extends Enemy {
  constructor(...a) { super(...a); this.crouch = 0; this.airborne = false; this.biting = false; this.leapV = new THREE.Vector3(); }
  think(dt) {
    const g = this.game, t = this.target; if (!t) { this.stop(); return; }
    const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz), l = d || 1; this.cd -= dt; this.edt = dt;
    switch (this.state) {
      case 'idle': case 'engage': {
        this.crouch = 0; this.biting = false; this.face(t.pos, dt, 9); this.windup = 0; this.strafeT -= dt; if (this.strafeT < 0) { this.strafeT = 1 + Math.random(); this.strafeDir *= -1; }
        if (d > 4.5) this.setWish(dx * 1 + -dz * this.strafeDir * 0.35, dz + dx * this.strafeDir * 0.35, 7.2); else if (d < 2.2) { this.stop(); }
        else this.setWish(-dz * this.strafeDir, dx * this.strafeDir, 5);
        if (this.cd <= 0 && d >= 4 && d < 14) { this.state = 'crouch'; this.stateT = 0; g.audio.sfx3d('growl', this.pos, 0.8); }
        else if (d < 2.6 && this.cd <= 0.9) { this.state = 'bite'; this.stateT = 0; this.hit = false; }
        break;
      }
      case 'crouch': { this.stop(); this.crouch = Math.min(1, this.stateT / 0.5); this.windup = this.crouch * 0.9; this.face(t.pos, dt, 12);
        if (this.stateT > 0.55) { const T = 0.55; this.leapV.set(dx / T, 0, dz / T).clampLength(0, 18); this.vel.y = 0.5 * 32 * T + Math.max(-2, (t.pos.y - this.pos.y) / T); this.vel.x = this.leapV.x; this.vel.z = this.leapV.z; this.wish.set(this.leapV.x, 0, this.leapV.z); this.state = 'leap'; this.stateT = 0; this.airborne = true; this.crouch = 0; this.windup = 0; this.hit = false; g.audio.sfx3d('leap', this.pos, 0.8); this.onGround = false; }
        break; }
      case 'leap': {
        this.wish.set(this.leapV.x, 0, this.leapV.z); this.kb.set(0, 0, 0);
        if (!this.hit && t.pos.distanceTo(this.pos) < 1.7 + this.r) { this.hit = true; this.hurtTarget(t, this.ally ? 20 : 15, { knock: 7 }); g.particles.burst(t.center, 0x6bff9e, 10, 5, 0.25, 0.3); }
        if (this.onGround && this.stateT > 0.15) { this.airborne = false; this.state = 'recover'; this.stateT = 0; this.stop(); this.vel.x = this.vel.z = 0; g.particles.ringBurst(this.pos, 0x6bff9e, 14, 6, 0.3, 0.4); if (!this.hit) this.meleeStrike(2.4, 12, 360, 5); }
        break; }
      case 'bite': { this.stop(); this.face(t.pos, dt, 14); this.biting = this.stateT > 0.25; this.windup = this.stateT < 0.3 ? this.stateT / 0.3 * 0.7 : 0;
        if (this.stateT > 0.3 && !this.hit) { this.hit = true; this.meleeStrike(2.7, this.ally ? 12 : 9, 120, 4); g.audio.sfx3d('bite', this.pos, 0.7); }
        if (this.stateT > 0.8) { this.state = 'engage'; this.cd = 1.2 + Math.random(); } break; }
      case 'recover': this.stop(); this.windup = 0; if (this.stateT > 0.8) { this.state = 'engage'; this.cd = 1.8 + Math.random() * 1.5; } break;
      case 'stagger': this.stop(); this.crouch = 0; if (this.stunT <= 0) this.state = 'engage'; break;
    }
  }
}

// ----------------------------------------------------------------- FRANCOTIRADOR LÁSER
class Sniper extends Enemy {
  think(dt) {
    const g = this.game, t = this.target; if (!t) { this.stop(); return; }
    const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz), l = d || 1; this.cd -= dt; this.edt = dt; this.face(t.pos, dt, 8);
    switch (this.state) {
      case 'idle': case 'engage': {
        this.pose = null; this.windup = 0; this.strafeT -= dt; if (this.strafeT < 0) { this.strafeT = 1.5 + Math.random() * 2; this.strafeDir *= -1; }
        const toward = d > 32 ? 1 : d < 14 ? -1 : 0, sp = toward < 0 ? 6.5 : 3.6;
        this.wish.x = (dx / l * toward + (-dz / l) * this.strafeDir * (toward ? 0.3 : 0.8)) * sp; this.wish.z = (dz / l * toward + (dx / l) * this.strafeDir * (toward ? 0.3 : 0.8)) * sp;
        if (this.cd <= 0 && d < 46 && this.los(t.center)) { this.state = 'aim'; this.stateT = 0; this.shot = false; g.audio.sfx3d('telegraph', this.pos, 0.7); }
        break;
      }
      case 'aim': {
        this.stop(); this.pose = 'aim'; const W = 1.25; this.windup = Math.min(1, this.stateT / W) * 0.9;
        const from = this.center.clone().addScaledVector(_v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), 0.7).setY(this.pos.y + this.h * 0.72);
        if (this.stateT < W) { const n = 4; for (let i = 0; i < n; i++) { const k = Math.random(); g.particles.emit(from.x + (t.center.x - from.x) * k, from.y + (t.center.y - from.y) * k, from.z + (t.center.z - from.z) * k, 0, 0, 0, 0xff3050, 0.1 + this.windup * 0.12, 0.07); } }
        else if (!this.shot) { this.shot = true; this.windup = 0; const dir = _w.copy(t.center).sub(from).normalize().clone(); this.shoot(from, dir, 78, this.ally ? 28 : 24, 0xff3050, 0.15, { life: 1.4, knock: 7, trail: 0.02 }); g.audio.sfx3d('launch', from, 0.8); g.cam.shake(0.03); }
        if (this.stateT > W + 0.5) { this.state = 'engage'; this.cd = 2.8 + Math.random() * 1.8; this.pose = null; }
        break;
      }
      case 'stagger': this.stop(); if (this.stunT <= 0) this.state = 'engage'; break;
    }
  }
}
// ----------------------------------------------------------------- DRON KAMIKAZE
class Bomber extends Enemy {
  think(dt) {
    const g = this.game, t = this.target; if (!t) { this.stop(); this.wish.y = 0; return; }
    const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz), l = d || 1; this.edt = dt; this.face(t.pos, dt, 10); this.bank = Math.sin(this.t * 3) * 0.3;
    const wantY = (t.pos.y + 1.4) - this.pos.y; this.wish.y = Math.max(-6, Math.min(6, wantY * 3));
    switch (this.state) {
      case 'idle': case 'engage':
        this.setWish(dx, dz, d > 3.2 ? 9.5 : 3); this.windup = 0;
        if (d < 3.4 && Math.abs(wantY) < 2.5) { this.state = 'fuse'; this.stateT = 0; g.audio.sfx3d('telegraph', this.pos, 0.9); }
        break;
      case 'fuse': {
        this.wish.x *= 0.5; this.wish.z *= 0.5; this.windup = Math.min(1, this.stateT / 0.75); this.showDecal(4.6, this.windup);
        if (this.stateT > 0.75) {
          this.hideDecal(); const c = this.center; g.fx.sphere(c, 0xffd84a, 4.6, 0.3, 0.9); g.fx.ring(this.pos, 0xffd84a, 5, 0.4); g.particles.burst(c, 0xffb347, 40, 11, 0.4, 0.7, 4); g.audio.sfx3d('slam', c, 0.9); g.cam.shake(0.25);
          const tp = g.player; if (!this.ally && !tp.dead && tp.center.distanceTo(c) < 4.6) g.combat.damagePlayer(26, { from: c, knock: 9, source: this });
          for (const e of g.enemies.list) if (e !== this && e.alive && e.ally !== this.ally && e.center.distanceTo(c) < 4.6 && (this.ally || e.ally)) e.takeDamage(30, { dir: _v.copy(e.pos).sub(c).normalize(), knock: 8 });
          this.hp = 0; this.die();
        }
        break;
      }
      case 'stagger': this.stop(); if (this.stunT <= 0) this.state = 'engage'; break;
    }
  }
}
// ----------------------------------------------------------------- CENTINELA DE ESCUDO
class Shielder extends Enemy {
  constructor(...a) { super(...a); this.shieldUp = true; this.hit = false; }
  takeDamage(dm, info = {}) {
    const g = this.game, p = g.player;
    if (this.alive && !this.ally && this.shieldUp && this.stunT <= 0 && this.state !== 'bash') {
      if (dm > 60) { this.stun(1.4); g.particles.burst(this.center, 0x9fd8ff, 20, 6, 0.3, 0.5); }
      else { const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, l = Math.hypot(dx, dz) || 1; if ((dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / l > 0.3) { dm *= 0.15; this.shieldFlash = 0.15; g.particles.burst(_v.set(this.pos.x + Math.sin(this.yaw) * 0.9, this.pos.y + 1.2, this.pos.z + Math.cos(this.yaw) * 0.9), 0x9fd8ff, 6, 4, 0.2, 0.3); g.audio.sfx3d('deny', this.pos, 0.4); } }
    }
    return super.takeDamage(dm, info);
  }
  think(dt) {
    const g = this.game, t = this.target; if (!t) { this.stop(); return; }
    const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz); this.cd -= dt; this.edt = dt; this.shieldFlash = Math.max(0, (this.shieldFlash || 0) - dt);
    switch (this.state) {
      case 'idle': case 'engage':
        this.shieldUp = true; this.pose = null; this.windup = 0; this.face(t.pos, dt, 4.5); if (d > 2.6) this.setWish(dx, dz, 3.2); else this.stop();
        if (d < 3.2 && this.cd <= 0) { this.state = 'bash'; this.stateT = 0; this.hit = false; this.atk = 'slam'; g.audio.sfx3d('telegraph', this.pos, 0.7); }
        break;
      case 'bash': {
        this.stop(); const W = 0.7; if (this.stateT < W) { this.windup = this.stateT / W; this.face(t.pos, dt, 6); this.shieldUp = false; }
        else if (!this.hit) { this.hit = true; this.windup = 0; this.striking = true; this.vel.x = Math.sin(this.yaw) * 7; this.vel.z = Math.cos(this.yaw) * 7; g.fx.ring(this.pos, 0x9fd8ff, 3.4, 0.3); this.meleeStrike(3.2, this.ally ? 22 : 18, 110, 10); g.audio.sfx3d('slam', this.pos, 0.6); }
        if (this.stateT > 1.4) { this.state = 'engage'; this.cd = 1.8 + Math.random() * 1.5; this.striking = false; this.atk = null; this.shieldUp = true; }
        break;
      }
      case 'stagger': this.stop(); this.shieldUp = false; if (this.stunT <= 0) this.state = 'engage'; break;
    }
  }
}
// ----------------------------------------------------------------- TORRETA AUTOMÁTICA
class Turret extends Enemy {
  constructor(...a) { super(...a); this.shots = 0; this.recoil = 0; }
  think(dt) {
    const g = this.game, t = this.target; if (!t) { this.stop(); return; }
    const d = Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z); this.cd -= dt; this.stop(); this.edt = dt; this.recoil = Math.max(0, this.recoil - dt * 4);
    if (d < 40) this.face(t.pos, dt, 6);
    switch (this.state) {
      case 'idle': case 'engage':
        this.windup = 0; if (this.cd <= 0 && d < 36 && this.los(t.center)) { this.state = 'burst'; this.stateT = 0; this.shots = 0; g.audio.sfx3d('telegraph', this.pos, 0.6); }
        break;
      case 'burst': {
        if (this.stateT < 0.6) this.windup = this.stateT / 0.6 * 0.5;
        else { this.windup = 0; const n = Math.floor((this.stateT - 0.6) / 0.16); while (this.shots < Math.min(5, n + 1)) { this.shots++; this.recoil = 1; const from = this.center.clone().addScaledVector(_v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), 0.9); const dir = lead(from, t, 30, g).clone().sub(from).normalize(); dir.x += (Math.random() - 0.5) * 0.04; dir.y += (Math.random() - 0.5) * 0.03; this.shoot(from, dir.normalize(), 30, this.ally ? 12 : 9, 0xff7a3d, 0.16); }
          if (this.stateT > 1.7) { this.state = 'engage'; this.cd = 1.8 + Math.random() * 1.2; } }
        break;
      }
      case 'stagger': if (this.stunT <= 0) this.state = 'engage'; break;
    }
  }
}
// ----------------------------------------------------------------- TEJEDOR DE ENJAMBRES
class Weaver extends Enemy {
  constructor(...a) { super(...a); this.minions = []; this.cd = 3; }
  think(dt) {
    const g = this.game, t = this.target; if (!t) { this.stop(); return; }
    const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz), l = d || 1; this.cd -= dt; this.edt = dt; this.face(t.pos, dt, 7);
    this.minions = this.minions.filter((m) => m.alive);
    switch (this.state) {
      case 'idle': case 'engage': {
        this.pose = null; this.windup = 0; this.strafeT -= dt; if (this.strafeT < 0) { this.strafeT = 1 + Math.random() * 1.5; this.strafeDir *= -1; }
        const toward = d > 22 ? 1 : d < 12 ? -1 : 0, sp = toward < 0 ? 7 : 4;
        this.wish.x = (dx / l * toward + (-dz / l) * this.strafeDir * 0.7) * sp; this.wish.z = (dz / l * toward + (dx / l) * this.strafeDir * 0.7) * sp;
        if (this.cd <= 0 && this.minions.length < 3 && d < 40) { this.state = 'summon'; this.stateT = 0; this.spawned = false; g.audio.sfx3d('telegraph', this.pos, 0.7); }
        break;
      }
      case 'summon': {
        this.stop(); this.pose = 'windup'; this.windup = Math.min(1, this.stateT / 1.2); if (Math.random() < 0.5) g.particles.emit(this.pos.x + (Math.random() - 0.5), this.pos.y + 2.2, this.pos.z + (Math.random() - 0.5), 0, 2, 0, 0xb04bff, 0.2, 0.4);
        if (this.stateT > 1.2 && !this.spawned) { this.spawned = true; g.fx.ring(this.pos, 0xb04bff, 3.5, 0.4); for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28; const e = g.enemies.spawn('bomber', _m.set(this.pos.x + Math.cos(a) * 2, this.pos.y + 2.5, this.pos.z + Math.sin(a) * 2).clone()); e.sleeping = false; e.aggro = true; e.isSummon = true; e.ally = this.ally; e.lvl = this.lvl; this.minions.push(e); } }
        if (this.stateT > 1.8) { this.state = 'engage'; this.cd = 6 + Math.random() * 3; this.pose = null; this.windup = 0; }
        break;
      }
      case 'stagger': this.stop(); if (this.stunT <= 0) this.state = 'engage'; break;
    }
  }
}
export const ENEMY_CLASSES = { drone: Drone, mech: Mech, soldier: Soldier, assassin: Assassin, beast: Beast, sniper: Sniper, bomber: Bomber, shielder: Shielder, turret: Turret, weaver: Weaver };

