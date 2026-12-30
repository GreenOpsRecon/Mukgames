// Miniboss: WARDEN KRONOS-7. Tres fases con patrones distintos, transición invulnerable y arena.
import * as THREE from 'three';
import { Enemy } from './Enemy.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _a = new THREE.Vector3();
export const BOSS_DEF = { id: 'boss', name: 'WARDEN KRONOS-7', model: 'boss', hp: 1900, xp: 450, credits: [180, 180], aggro: 9999, color: 0xff3b6b, boss: true, heavy: true, bodyR: 1.5, poise: 1e9, anchored: true, flying: false };

const PN = ['', 'FASE I', 'FASE II', 'FASE III'];
/** Variantes de jefe: cada zona del modo historia tiene el suyo (stats, modelo, patrones, invocaciones). */
export const BOSS_VARIANTS = {
  warden:  { ...BOSS_DEF, phaseNames: ['', 'FASE I — PROTOCOLO DE CONTENCIÓN', 'FASE II — ANULACIÓN TOTAL', 'FASE III — SOBRECARGA CRÍTICA'], dm: 1, summon: 'drone' },
  foreman: { ...BOSS_DEF, id: 'foreman', name: 'FORJADOR OMEGA-3', model: 'boss_foreman', hp: 2600, xp: 650, credits: [260, 260], color: 0xffb347, dm: 1.15, summon: 'turret', phaseNames: ['', 'FASE I — FUNDICIÓN', 'FASE II — SOBRECALENTAMIENTO', 'FASE III — COLAPSO DE LA FORJA'],
    pools: { 1: ['slam', 'slam', 'charge', 'missiles'], 2: ['slam', 'charge', 'charge', 'missiles', 'laser'], 3: ['slam', 'charge', 'laser', 'ring', 'missiles', 'ring'] } },
  sylph:   { ...BOSS_DEF, id: 'sylph', name: 'ARBORIS-9 · MADRE DEL ENJAMBRE', model: 'boss_sylph', hp: 3000, xp: 800, credits: [300, 300], color: 0x6bff9e, dm: 1.0, summon: 'bomber', phaseNames: ['', 'FASE I — GERMINACIÓN', 'FASE II — FLORACIÓN VENENOSA', 'FASE III — ENJAMBRE TOTAL'],
    pools: { 1: ['missiles', 'ring', 'slam'], 2: ['ring', 'missiles', 'missiles', 'laser', 'charge'], 3: ['ring', 'ring', 'missiles', 'laser', 'laser', 'slam'] } },
  arbiter: { ...BOSS_DEF, id: 'arbiter', name: 'ÁRBITRO ORBITAL ZENITH', model: 'boss_arbiter', hp: 3600, xp: 1000, credits: [380, 380], color: 0x9fd8ff, dm: 1.2, summon: 'sniper', phaseNames: ['', 'FASE I — JUICIO', 'FASE II — SENTENCIA', 'FASE III — EJECUCIÓN ORBITAL'],
    pools: { 1: ['laser', 'missiles', 'charge'], 2: ['laser', 'laser', 'ring', 'missiles', 'charge'], 3: ['laser', 'laser', 'ring', 'ring', 'missiles', 'slam', 'charge'] } },
  genesis: { ...BOSS_DEF, id: 'genesis', name: 'G.E.N.E.S.I.S. · NÚCLEO KUROGANE', model: 'boss_genesis', hp: 5200, xp: 2000, credits: [600, 600], color: 0xff2a8a, dm: 1.3, summon: 'weaver', phaseNames: ['', 'FASE I — ALGORITMO HOSTIL', 'FASE II — REESCRITURA', 'FASE III — SINGULARIDAD'],
    pools: { 1: ['missiles', 'slam', 'charge', 'laser'], 2: ['missiles', 'laser', 'ring', 'charge', 'slam', 'laser'], 3: ['laser', 'laser', 'ring', 'ring', 'missiles', 'missiles', 'slam', 'charge'] } },
};
export class Boss extends Enemy {
  constructor(game, pos, opts = {}) {
    const def = BOSS_VARIANTS[opts.variant || 'warden']; super(game, def, pos, opts); this.vdef = def; this.dm = def.dm || 1; this.phase = 1; this.state = 'dormant'; this.cd = 2; this.name = def.name; this.shocks = []; this.hit = false; this.dirC = new THREE.Vector3();
    this.laserSpin = 0; this.arena = opts.arena || { x: pos.x, z: pos.z, r: 26 }; this.beamMesh = null; this.lastAtk = ''; this.summoned = 0; this.sleeping = true; this.enraged = false;
  }
  activate() { if (this.state !== 'dormant') return; this.sleeping = false; this.aggro = true; this.state = 'intro'; this.stateT = 0; this.game.events.emit('bossStart', this); }
  get phaseName() { return this.vdef.phaseNames[this.phase]; }
  _muzzles() { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [-1, 1].map((k) => new THREE.Vector3(this.pos.x + c * k * 1.85 + s * 1.1, this.pos.y + 5.3, this.pos.z - s * k * 1.85 + c * 1.1)); }
  takeDamage(d, info = {}) {
    if (this.state === 'dormant') return 0;
    const r = super.takeDamage(d * (this.state === 'stunned' ? 1.4 : 1), info);
    if (this.alive) this._checkPhase(); return r;
  }
  _checkPhase() {
    const f = this.hp / this.maxHp;
    if (this.phase === 1 && f <= 0.6) this._shift(2); else if (this.phase === 2 && f <= 0.25) this._shift(3);
  }
  _shift(p) {
    this.phase = p; this.state = 'phaseShift'; this.stateT = 0; this.invulnerable = true; this.pose = 'roar'; this.hideDecal(); this.windup = 0; this.stunT = 0; this.hit = false; this.cd = 1.5;
    const g = this.game; g.render.fx.flash = 0.7; g.cam.shake(0.9); g.audio.sfx('bossRoar'); g.events.emit('bossPhase', p); g.fx.ring(this.pos, 0xff3b6b, 14, 0.9); g.fx.sphere(this.center, 0xffffff, 6, 0.5, 0.9); g.hitstop(0.15);
    g.particles.burst(this.center, 0xff3b6b, 70, 16, 0.5, 1.0, 3); if (p === 3) this.enraged = true;
    this.spawnDrones(p === 2 ? 2 : 3);
  }
  spawnDrones(n) {
    const g = this.game; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 10 + Math.random() * 6; const sm = this.vdef.summon || 'drone'; const fly = sm === 'drone' || sm === 'bomber'; const e = g.enemies.spawn(sm, new THREE.Vector3(this.arena.x + Math.cos(a) * r, this.pos.y + (fly ? 4 : 0.3), this.arena.z + Math.sin(a) * r), { lvl: this.lvl }); e.sleeping = false; e.aggro = true; e.isSummon = true; g.particles.burst(e.center, 0xff5a3d, 12, 5, 0.3, 0.4); }
  }
  pickAttack(d) {
    const opts = this.vdef.pools ? [...this.vdef.pools[this.phase]] : this.phase === 1 ? ['missiles', 'slam', 'charge'] : this.phase === 2 ? ['missiles', 'slam', 'charge', 'laser', 'laser'] : ['missiles', 'slam', 'charge', 'laser', 'ring', 'ring'];
    if (d < 8) opts.push('slam', 'slam'); if (d > 16) opts.push('charge', 'missiles');
    let a; do { a = opts[Math.floor(Math.random() * opts.length)]; } while (a === this.lastAtk && Math.random() < 0.75); this.lastAtk = a; return a;
  }
  think(dt) {
    const g = this.game, p = g.player; if (p.dead) { this.stop(); this.pose = null; return; }
    const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, d = Math.hypot(dx, dz); const sp = this.enraged ? 1.35 : 1; this.cd -= dt; this.edt = dt; this.t2 = (this.t2 || 0) + dt;
    this.target = { pos: p.pos, center: p.center, isPlayer: true };
    // quedarse en la arena
    const ax = this.pos.x - this.arena.x, az = this.pos.z - this.arena.z; if (Math.hypot(ax, az) > this.arena.r - 3) { this.pos.x -= ax * 0.02; this.pos.z -= az * 0.02; }
    // ondas de choque
    for (let i = this.shocks.length - 1; i >= 0; i--) {
      const s = this.shocks[i]; s.k += dt / s.life; const r = s.R * (1 - (1 - Math.min(1, s.k)) ** 2);
      if (!s.hit && p.onGround && Math.abs(Math.hypot(p.pos.x - s.x, p.pos.z - s.z) - r) < 1.1 && p.pos.y - s.y < 0.9) { s.hit = true; g.combat.damagePlayer(20 * this.dm, { from: { x: s.x, y: s.y, z: s.z }, knock: 8, source: this }); }
      if (s.k >= 1) this.shocks.splice(i, 1);
    }
    switch (this.state) {
      case 'dormant': this.stop(); break;
      case 'intro': { this.stop(); this.pose = 'roar'; this.face(p.pos, dt, 4); if (this.stateT < 0.05) { g.audio.sfx('bossRoar'); g.cam.shake(0.7); } if (this.stateT > 2.4) { this.state = 'idle'; this.pose = null; this.cd = 1.0; } break; }
      case 'phaseShift': { this.stop(); this.pose = 'roar'; this.invulnerable = true; if (Math.random() < 0.6) g.particles.emit(this.pos.x + (Math.random() - 0.5) * 4, this.pos.y + Math.random() * 5, this.pos.z + (Math.random() - 0.5) * 4, 0, 6, 0, 0xff3b6b, 0.5, 0.7);
        if (this.stateT > 2.4) { this.invulnerable = false; this.state = 'idle'; this.pose = null; } break; }
      case 'idle': {
        this.pose = null; this.windup = 0; this.striking = false; this.face(p.pos, dt, 3.5);
        if (d > 11) this.setWish(dx, dz, 3.4 * sp); else if (d < 5) this.setWish(-dx, -dz, 2.2 * sp); else this.stop();
        if (this.cd <= 0) { const a = this.pickAttack(d); this.state = a; this.stateT = 0; this.hit = false; this.shots = 0; g.audio.sfx3d('telegraph', this.pos, 1); }
        break;
      }
      case 'missiles': {
        this.stop(); this.pose = 'missile'; this.face(p.pos, dt, 6); const W = 0.8 / sp, N = this.phase === 3 ? 10 : 6; this.windup = Math.min(1, this.stateT / W);
        if (this.stateT > W) { this.windup = 0; const n = Math.floor((this.stateT - W) / 0.13); while (this.shots < Math.min(N, n + 1)) { const mz = this._muzzles()[this.shots % 2]; const dir = _a.set(p.pos.x - mz.x + (Math.random() - 0.5) * 6, 8 + Math.random() * 4, p.pos.z - mz.z + (Math.random() - 0.5) * 6).normalize(); this.shots++;
          g.projectiles.spawn({ pos: mz, dir, speed: 15, damage: 12, team: 'enemy', color: 0xff6a3d, size: 0.28, stretch: 1.8, life: 4.5, homing: 1.7, explode: 1.8, owner: this, knock: 5, trail: 0.015 }); g.audio.sfx3d('launch', mz, 0.7); } }
        if (this.stateT > W + N * 0.13 + 0.7) this._end(1.7);
        break;
      }
      case 'slam': {
        this.stop(); this.pose = 'slam'; this.face(p.pos, dt, 4); const W = 1.1 / sp; this.windup = Math.min(1, this.stateT / W); if (this.stateT < W) this.showDecal(8, this.windup);
        else if (!this.hit) { this.hit = true; this.striking = true; this.hideDecal(); g.cam.shake(0.8); g.fx.ring(this.pos, 0xff3b6b, 9, 0.4); g.audio.sfx3d('slam', this.pos, 1.2); g.particles.ringBurst(this.pos, 0xff7a3d, 36, 12, 0.5, 0.6);
          if (Math.hypot(dx, dz) < 8 + 0.4 && p.pos.y - this.pos.y < 2.2) g.combat.damagePlayer(28 * this.dm, { from: this.pos, knock: 9, source: this });
          const R = this.phase === 1 ? 17 : 21, life = R / 14; this.shocks.push({ x: this.pos.x, z: this.pos.z, y: this.pos.y, R, life, k: 0, hit: false }); g.fx.ring(_v.set(this.pos.x, this.pos.y + 0.15, this.pos.z), 0xff3b6b, R, life, 0.8); }
        if (this.stateT > W + 1.2) { this.striking = false; this._end(1.4); }
        break;
      }
      case 'charge': {
        this.stop(); const W = 0.95 / sp; if (this.stateT < W) { this.pose = 'charge'; this.windup = this.stateT / W; this.face(p.pos, dt, 8); this.dirC.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); const l = 20; this.showDecal(2.2, this.windup, _v.set(this.pos.x + this.dirC.x * 5, this.pos.y, this.pos.z + this.dirC.z * 5)); }
        else { this.windup = 0; this.hideDecal(); this.wish.x = this.dirC.x * 19 * sp; this.wish.z = this.dirC.z * 19 * sp; this.kb.set(0, 0, 0); g.particles.emit(this.pos.x, this.pos.y + 0.3, this.pos.z, 0, 1, 0, 0xff3b6b, 0.8, 0.4);
          if (!this.hit && Math.hypot(dx, dz) < 3.1 + 0.5) { this.hit = true; g.combat.damagePlayer(30 * this.dm, { from: this.pos, knock: 11, source: this }); }
          if (this.wallHit || this.stateT > W + 1.15 || Math.hypot(ax, az) > this.arena.r - 3.5) { if (this.wallHit || Math.hypot(ax, az) > this.arena.r - 3.5) { this.state = 'stunned'; this.stateT = 0; this.stop(); g.cam.shake(0.9); g.fx.ring(this.pos, 0xffffff, 8, 0.4); g.particles.burst(this.center, 0xffe45e, 40, 12, 0.4, 0.7); g.audio.sfx3d('slam', this.pos, 1); this.exposed = 3; g.ui.floatText('¡VULNERABLE!', '#ffe45e'); } else this._end(1.0); } }
        break;
      }
      case 'stunned': this.stop(); this.pose = null; this.exposed = Math.max(this.exposed, 0.5); if (this.stateT > 3.0) this._end(0.8); break;
      case 'laser': {
        this.stop(); this.pose = 'laser'; const W = 1.1; this.windup = Math.min(1, this.stateT / W);
        if (this.stateT < W) { this.face(p.pos, dt, 7); this.laserAng = Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z) - 1.0 * (Math.random() < 0.5 ? 1 : 1); this.laserDir = Math.sign(Math.sin(this.t2)) || 1; this.laserAng = Math.atan2(dx, dz) - 0.95 * this.laserDir; this._beamVis(this.laserAng, 0.15 + 0.2 * Math.sin(this.stateT * 30), true); }
        else { this.windup = 0; const dur = 3.0, k = (this.stateT - W) / dur; this.laserAng += this.laserDir * 0.62 * sp * dt * (this.enraged ? 1.3 : 1) * 1.4; this.yaw = this.laserAng; this._beamVis(this.laserAng, 1, false);
          if (!this.shotT || this.stateT - this.shotT > 0.12) { this.shotT = this.stateT; const bx = Math.sin(this.laserAng), bz = Math.cos(this.laserAng), px = p.pos.x - this.pos.x, pz = p.pos.z - this.pos.z; const along = px * bx + pz * bz, perp = Math.abs(px * bz - pz * bx);
            if (along > 0 && along < 46 && perp < 0.9 && p.pos.y < this.pos.y + 1.2) g.combat.damagePlayer(16 * this.dm, { from: this.pos, knock: 5, source: this }); for (let i = 0; i < 4; i++) { const dd = 3 + Math.random() * 40; g.particles.emit(this.pos.x + bx * dd, this.pos.y + 0.5, this.pos.z + bz * dd, 0, 3, 0, 0xff3b6b, 0.4, 0.4); } }
          if (k >= 1) { this._hideBeam(); this._end(1.6); } }
        break;
      }
      case 'ring': {
        this.stop(); this.pose = 'roar'; this.face(p.pos, dt, 3); const W = 0.7; this.windup = Math.min(1, this.stateT / W);
        for (const w of [W, W + 0.7]) { if (this.stateT > w && this.shots < (w === W ? 1 : 2)) { this.shots++; const n = 18, off = this.shots * 0.17, c = this.center; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + off; g.projectiles.spawn({ pos: _v.set(c.x, this.pos.y + 1.2, c.z), dir: _w.set(Math.sin(a), 0, Math.cos(a)), speed: 13, damage: 9, team: 'enemy', color: 0xff3b6b, size: 0.24, stretch: 1.4, life: 4, owner: this, knock: 4 }); } g.audio.sfx3d('ringShot', this.pos, 1); g.fx.ring(this.pos, 0xff3b6b, 4, 0.4); } }
        if (this.stateT > W + 1.7) this._end(1.5);
        break;
      }
      default: this.state = 'idle';
    }
  }
  _end(cd) { this.state = 'idle'; this.stateT = 0; this.cd = cd * (this.enraged ? 0.6 : this.phase === 2 ? 0.85 : 1); this.pose = null; this.windup = 0; this.hideDecal(); this.stop(); }
  _beamVis(ang, intensity, telegraph) {
    const g = this.game;
    if (!this.beamMesh) { this.beamMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.2, 0.35).multiplyScalar(2.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); this.beamMesh.geometry.translate(0, 0, 0.5); g.render.scene.add(this.beamMesh); }
    const m = this.beamMesh; m.visible = true; m.position.set(this.pos.x, this.pos.y + 0.55, this.pos.z); m.rotation.set(0, ang, 0); const w = telegraph ? 0.08 : 0.7 + Math.sin(this.stateT * 40) * 0.1; m.scale.set(w, telegraph ? 0.05 : 0.9, 46); m.material.opacity = telegraph ? 0.7 : 0.95;
  }
  _hideBeam() { if (this.beamMesh) this.beamMesh.visible = false; }
  die() {
    this._hideBeam(); this.shocks = []; super.die(); const g = this.game; g.hitstop(0.35); g.render.fx.flash = 1; g.cam.shake(1); g.audio.sfx('bossDie'); g.events.emit('bossDefeated', this);
    for (const e of g.enemies.list) if (e !== this && e.alive && e.isSummon) e.die();
  }
  _deathUpdate(dt) {
    this.deathT += dt; const g = this.game;
    this.root.position.copy(this.pos); this.root.position.x += (Math.random() - 0.5) * 0.2; this.root.rotation.x = Math.min(0.3, this.deathT * 0.2);
    if (Math.random() < 0.5) { const c = this.center; g.particles.burst(_v.set(c.x + (Math.random() - 0.5) * 4, c.y + (Math.random() - 0.5) * 4, c.z + (Math.random() - 0.5) * 3), 0xff7a3d, 14, 8, 0.5, 0.6, 2); if (Math.random() < 0.3) g.audio.sfx3d('explosion', c, 0.6); g.cam.shake(0.2); }
    if (this.deathT > 3.2) { g.fx.sphere(this.center, 0xffffff, 9, 0.6, 1); g.render.fx.flash = 0.9; g.particles.burst(this.center, 0xff3b6b, 120, 22, 0.6, 1.2, 2); this.dispose(); }
  }
  dispose() { this._hideBeam(); if (this.beamMesh) { this.game.render.scene.remove(this.beamMesh); this.beamMesh = null; } super.dispose(); }
}
