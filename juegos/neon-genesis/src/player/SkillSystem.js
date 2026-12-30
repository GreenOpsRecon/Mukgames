// Habilidades activas de ambos protagonistas, ultimates y efectos persistentes (campo, drones, cuchillas).
import * as THREE from 'three';
import { CHARACTERS } from './CharacterData.js';
import { MODEL_SPECS } from './CharacterModel.js';
import { toonMat, neonMat, mk } from '../render/Toon.js';

export const SKILLS = {
  dash:        { name: 'Dash Cuántico', icon: '»', cost: 0, cd: 1, key: 'Shift', desc: 'Impulso instantáneo con invulnerabilidad. Electrifica a los enemigos.' },
  overload:    { name: 'Sobrecarga Eléctrica', icon: '⚡', cost: 25, cd: 6, key: 'Q', desc: 'Pulso eléctrico que aturde y encadena rayos a los enemigos cercanos.' },
  energy_shot: { name: 'Disparo de Energía', icon: '✧', cost: 20, cd: 3.5, key: 'F', desc: 'Proyectil de energía perforante con explosión final.' },
  hack:        { name: 'Hackeo', icon: '⌬', cost: 30, cd: 10, key: 'R', desc: 'Convierte a un enemigo mecánico en aliado temporal o hackea dispositivos.' },
  arc:         { name: 'Arco Voltaico', icon: 'ϟ', cost: 35, cd: 8, key: 'G', desc: 'Látigo de rayos que alcanza hasta 5 enemigos.' },
  neon_storm:  { name: 'Tormenta Neón', icon: '☄', cost: 0, cd: 0, key: 'X', desc: 'ULTIMATE: Kai se vuelve rayo y fulmina a todos los enemigos.' },
  blink:       { name: 'Teletransporte', icon: '✦', cost: 15, cd: 2.2, key: 'Q', desc: 'Salto instantáneo de 9 m en la dirección de la cámara.' },
  blades:      { name: 'Espadas de Energía', icon: '⚔', cost: 20, cd: 7, key: 'F', desc: 'Cuchillas orbitales que cortan todo lo que se acerca.' },
  drones:      { name: 'Drones de Combate', icon: '❖', cost: 35, cd: 15, key: 'R', desc: 'Invoca drones que disparan a los enemigos cercanos.' },
  gravity:     { name: 'Campo Gravitacional', icon: '◍', cost: 30, cd: 12, key: 'G', desc: 'Esfera que ralentiza y arrastra a los enemigos; potencia los rayos.' },
  digital_eclipse: { name: 'Eclipse Digital', icon: '◐', cost: 0, cd: 0, key: 'X', desc: 'ULTIMATE: Akira eclipsa la zona y la desgarra con cortes de datos.' },
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

export class SkillSystem {
  constructor(game) {
    this.game = game; this.cd = { kai: [0, 0, 0, 0, 0], akira: [0, 0, 0, 0, 0] }; this.cdMax = { kai: [1, 1, 1, 1, 1], akira: [1, 1, 1, 1, 1] };
    this.blinkCharges = 1; this.blinkRecharge = 0; this.fields = []; this.drones = []; this.blades = null; this.storm = null; this.eclipse = null; this.recentCast = 0;
    this.shared = { sphere: new THREE.SphereGeometry(1, 20, 14) };
  }
  skillId(slot, charId = this.game.party.activeId) { return CHARACTERS[charId].skills[slot]; }
  isLocked(slot, charId = this.game.party.activeId) { return CHARACTERS[charId].skills[slot] === 'arc' && !this.game.party.members[charId].nodes.has('k_arc'); }
  maxBlink() { return 1 + this.game.party.mod('akira', 'blinkCharges'); }
  info(slot, charId = this.game.party.activeId) {
    const id = CHARACTERS[charId].skills[slot], d = SKILLS[id], m = this.game.party.members[charId];
    if (slot === 0) { const p = this.game.player; return { id, d, locked: false, cd: charId === p.charId ? p.dashCdT : 0, cdMax: this.game.party.stat(charId, 'dashCd'), cost: 0, ready: p.dashCdT <= 0, afford: true }; }
    const locked = this.isLocked(slot, charId); const cd = this.cd[charId][slot];
    let ready = cd <= 0, extra = '';
    if (id === 'blink') { ready = this.blinkCharges > 0; extra = this.maxBlink() > 1 ? `${this.blinkCharges}/${this.maxBlink()}` : ''; }
    return { id, d, locked, cd, cdMax: this.cdMax[charId][slot], cost: d.cost, ready, afford: m.energy >= d.cost, extra };
  }
  inGravityField(pos) { for (const f of this.fields) if (pos.distanceTo(f.pos) < f.radius) return true; return false; }
  _spend(cost) { const m = this.game.party.active; if (m.energy < cost) { this.game.ui.toast('Energía insuficiente'); this.game.audio.sfx('deny'); return false; } m.energy -= cost; return true; }
  _setCd(slot, charId, cd) { this.cd[charId][slot] = cd; this.cdMax[charId][slot] = cd; }

  /** Lanza una habilidad por slot (1-4) o la ultimate (slot 'ult'). */
  cast(slot) {
    const g = this.game, p = g.player, id = g.party.activeId;
    if (!p.canAct() && !p.melee) return false;
    if (slot === 'ult') return this._castUlt();
    if (this.isLocked(slot)) { g.ui.toast('Habilidad bloqueada — desbloquéala en el árbol de habilidades [U]'); return false; }
    const sid = this.skillId(slot), d = SKILLS[sid];
    if (this.cd[id][slot] > 0 && sid !== 'blink') { g.audio.sfx('deny'); return false; }
    if (sid === 'blink' && this.blinkCharges <= 0) { g.audio.sfx('deny'); return false; }
    if (!this._spend(d.cost)) return false;
    const ok = this['_' + sid](); if (ok === false) { g.party.active.energy += d.cost; return false; }
    if (sid === 'blink') { this.blinkCharges--; if (this.blinkRecharge <= 0) this.blinkRecharge = 3; } else this._setCd(slot, id, d.cd);
    this.recentCast = 4; p.castT = 0.35; g.events.emit('skillCast', sid); return true;
  }
  _castUlt() {
    const g = this.game, m = g.party.active, id = m.id;
    if (m.ult < 100) { g.ui.toast('Ultimate no cargada'); g.audio.sfx('deny'); return false; }
    m.ult = 0; this.recentCast = 5; g.audio.voice(id, 1.6); g.events.emit('skillCast', 'ult');
    return id === 'kai' ? this._neon_storm() : this._digital_eclipse();
  }

  // ======================= KAI =======================
  _overload() {
    const g = this.game, P = g.party, p = g.player, R = 7 * (1 + P.mod('kai', 'overloadRadius')), dmg = 38 * (1 + P.mod('kai', 'overloadDmg'));
    const c = p.center, col = 0x35d8ff;
    g.fx.ring(_a.copy(p.pos).setY(p.pos.y + 0.1), col, R, 0.5, 1); g.fx.ring(_a.copy(p.pos).setY(p.pos.y + 1), 0xffffff, R * 0.6, 0.3); g.fx.sphere(c, col, R * 0.55, 0.35, 0.6);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + Math.random() * 0.4; g.fx.lightning(c, _b.set(c.x + Math.cos(a) * R, c.y - 0.5 + Math.random(), c.z + Math.sin(a) * R), col, 0.25, 8, 0.9); }
    g.particles.burst(c, col, 40, R * 1.4, 0.4, 0.6); g.cam.shake(0.5); g.audio.sfx('overload'); g.render.fx.flash = 0.2;
    for (const e of g.enemies.list) { if (e.alive && !e.ally && e.pos.distanceTo(p.pos) <= R + e.radius) g.combat.hitEnemy(e, dmg, { element: 'elec', stun: 1.6, knock: 6, dir: e.pos.clone().sub(p.pos), hitstop: 0.06 }); }
    g.level.onOverload?.(p.pos, R);
  }
  _energy_shot() {
    const g = this.game, { origin, dir, aim } = g.weapons.muzzleAim(), p = g.player;
    p.facePoint(aim.point); p.aimTimer = 0.5; g.audio.sfx('energyShot'); g.cam.shake(0.3); g.cam.kickFov(5);
    g.fx.ring(origin, 0x35d8ff, 1.6, 0.25); g.particles.burst(origin, 0x35d8ff, 14, 7, 0.3, 0.3);
    g.projectiles.spawn({ pos: origin, dir, speed: 70, damage: 55, color: 0x35d8ff, size: 0.55, stretch: 2.4, life: 1.3, pierce: 5, explode: 0, knock: 7, element: 'elec', owner: p, trail: 0.008,
      onExpire: (pr) => g.combat.explosion(pr.pos, 3, 30, 0x35d8ff, { element: 'elec' }) });
  }
  _hack() {
    const g = this.game, p = g.player, P = g.party, aim = g.weapons.getAim(28); let tgt = aim.enemy;
    if (!tgt) { let bd = 26 * 26; const f = g.cam.forward(); for (const e of g.enemies.list) { if (!e.alive || e.ally) continue; _a.copy(e.center).sub(p.center); const d2 = _a.lengthSq(); if (d2 < bd && _a.normalize().dot(f) > 0.78) { bd = d2; tgt = e; } } }
    if (!tgt) { // dispositivos
      const dev = g.level.nearestHackable?.(p.pos, 9);
      if (dev) { g.level.hackDevice(dev); g.fx.lightning(p.center, dev.pos, 0x6bff9e, 0.4, 10, 0.5); g.audio.sfx('hack'); return true; }
      g.ui.toast('Hackeo: sin objetivo'); return false;
    }
    const col = 0x6bff9e; g.fx.lightning(p.center, tgt.center, col, 0.5, 11, 0.5); g.fx.sphere(tgt.center, col, 1.6, 0.4, 0.6); g.particles.burst(tgt.center, col, 24, 6, 0.3, 0.6); g.audio.sfx('hack'); g.cam.shake(0.2);
    p.facePoint(tgt.pos);
    if (tgt.def.boss) { tgt.stun(2.5); tgt.exposed = 6; g.ui.floatText('SISTEMA EXPUESTO', '#6bff9e'); }
    else if (tgt.def.organic) { tgt.stun(4); tgt.exposed = 5; }
    else tgt.hackAlly(8 + P.mod('kai', 'hackDur'));
    g.ui.floatText('HACKEADO', '#6bff9e'); return true;
  }
  _arc() {
    const g = this.game, p = g.player, c = p.center; const list = g.enemies.list.filter((e) => e.alive && !e.ally && e.center.distanceTo(c) < 14).sort((a, b) => a.center.distanceTo(c) - b.center.distanceTo(c)).slice(0, 5);
    if (!list.length) { g.ui.toast('Arco Voltaico: sin objetivos'); return false; }
    g.audio.sfx('zap'); list.forEach((e, i) => setTimeout(() => { if (e.alive) { g.fx.lightning(i ? list[i - 1].center : c, e.center, 0x9fe8ff, 0.3, 9, 0.8); g.combat.hitEnemy(e, 30, { element: 'elec', stun: 0.8, knock: 3, hitstop: 0.03 }); } }, i * 70));
    return true;
  }
  _neon_storm() {
    const g = this.game, p = g.player, P = g.party; const dur = 4 + P.mod('kai', 'ultDur'); p.ultActive = true; p.invuln = dur + 0.5; p.poseAction = null;
    this.storm = { t: 0, dur, tick: 0, dmg: 26 * (1 + P.mod('kai', 'ultDmg')), origin: p.pos.clone() };
    g.render.fx.flash = 0.8; g.render.fx.tint = 0.0; g.audio.sfx('stormStart'); g.fx.ring(p.pos, 0x35d8ff, 12, 0.7); g.fx.sphere(p.center, 0xffffff, 5, 0.4, 0.9); g.cam.shake(0.8); g.cam.kickFov(20);
    g.ui.showUltBanner('TORMENTA NEÓN', '#35d8ff'); g.hitstop(0.12);
  }
  _updateStorm(dt) {
    const s = this.storm, g = this.game, p = g.player; s.t += dt; s.tick -= dt; g.render.fx.tint = 0.35 * Math.min(1, s.t * 3) * (s.t > s.dur - 0.5 ? (s.dur - s.t) * 2 : 1); g.render.fx.tintColor.set(0x0a3d6b);
    g.cam.shake(0.12);
    if (Math.random() < 0.6) { const a = Math.random() * 6.283, r = 3 + Math.random() * 25; const x = p.pos.x + Math.cos(a) * r, z = p.pos.z + Math.sin(a) * r; g.fx.lightning(_a.set(x + (Math.random() - 0.5) * 6, p.pos.y + 40, z), _b.set(x, p.pos.y, z), 0x9fe8ff, 0.16, 10, 1.4); }
    if (s.tick <= 0) {
      s.tick = 0.13; const list = g.enemies.list.filter((e) => e.alive && !e.ally && e.pos.distanceTo(p.pos) < 34); const e = list[Math.floor(Math.random() * list.length)];
      const from = p.center.clone();
      if (e) {
        const ang = Math.random() * 6.283; const dest = _c.set(e.pos.x + Math.cos(ang) * (e.radius + 1.2), e.pos.y, e.pos.z + Math.sin(ang) * (e.radius + 1.2));
        if (!g.physics.overlaps(dest, p.r, 1.75)) p.pos.copy(dest);
        p.targetYaw = p.yaw = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z); p.vel.set(0, 0, 0);
        g.fx.lightning(from, e.center, 0x7fe8ff, 0.2, 9, 1); g.combat.hitEnemy(e, s.dmg, { element: 'elec', stun: 1, knock: 2, hitstop: 0.025, shake: 0.2, noCombo: false });
        g.particles.burst(e.center, 0x7fe8ff, 8, 7, 0.3, 0.3); g.audio.sfx('zap');
        p.poseAction = null; p.melee = { t: 0.2, dur: 0.4, combo: Math.floor(Math.random() * 3), st: {}, done: true };
      }
    }
    if (s.t >= s.dur) {
      p.ultActive = false; p.melee = null; p.invuln = 0.8; g.render.fx.tint = 0; g.fx.ring(p.pos, 0x35d8ff, 10, 0.6); g.fx.sphere(p.center, 0xffffff, 4, 0.3, 0.9);
      g.combat.explosion(p.pos, 9, 70 * (1 + g.party.mod('kai', 'ultDmg')), 0x35d8ff, { element: 'elec', stun: 2, knock: 10 }); this.storm = null;
    }
  }

  // ======================= AKIRA =======================
  _blink() {
    const g = this.game, p = g.player, id = 'akira', acc = MODEL_SPECS.akira.accent;
    const wl = p.moveInput > 0.2 ? p.wishYaw : g.cam.yaw; const dx = Math.sin(wl), dz = Math.cos(wl); const from = p.pos.clone();
    const o = _a.set(p.pos.x, p.pos.y + 0.9, p.pos.z); const hit = g.physics.raycast(o, _b.set(dx, 0, dz), 9.5, (b) => b.kind !== 'fence'); let dist = hit ? Math.max(0, hit.dist - 0.7) : 9;
    const test = new THREE.Vector3(); let ok = false;
    for (let d = dist; d > 0.5; d -= 0.6) { test.set(p.pos.x + dx * d, p.pos.y, p.pos.z + dz * d); if (!g.physics.overlaps(test, p.r, p.h)) { ok = true; dist = d; break; } }
    if (!ok) { g.ui.toast('Teletransporte bloqueado'); return false; }
    g.particles.burst(_c.copy(from).setY(from.y + 1), acc, 20, 6, 0.3, 0.5); g.fx.ring(from, acc, 2.5, 0.35);
    // estela digital entre origen y destino
    for (let i = 0; i < 18; i++) { const t = i / 17; g.particles.emit(from.x + (test.x - from.x) * t, from.y + 0.9 + (Math.random() - 0.5), from.z + (test.z - from.z) * t, 0, 0.5, 0, acc, 0.35, 0.5, { grow: -0.2 }); }
    p.pos.copy(test); p.vel.set(p.vel.x * 0.3, Math.max(p.vel.y, 2), p.vel.z * 0.3); p.invuln = Math.max(p.invuln, 0.45); p.targetYaw = wl; g.cam.kickFov(8);
    g.fx.ring(p.pos, acc, 3.4, 0.3); g.particles.burst(_c.copy(p.pos).setY(p.pos.y + 1), acc, 20, 6, 0.3, 0.5); g.audio.sfx('blink');
    for (const e of g.enemies.list) if (e.alive && !e.ally && e.pos.distanceTo(p.pos) < 3.6) g.combat.hitEnemy(e, 20, { element: 'slash', stun: 0.5, knock: 4, dir: e.pos.clone().sub(p.pos) });
  }
  _blades() {
    const g = this.game, P = g.party; if (this.blades) { this.blades.meshes.forEach((m) => g.render.scene.remove(m)); }
    const meshes = []; const mat = neonMat(0xff4fa8, 2.8);
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 1.4), mat); g.render.scene.add(m); meshes.push(m); }
    this.blades = { t: 0, dur: 5.5, tick: 0, meshes, dmg: 11 * (1 + P.mod('akira', 'swordDmg')) };
    const p = g.player; g.audio.sfx('blades'); g.fx.ring(p.pos, 0xff4fa8, 4.5, 0.4); g.particles.burst(p.center, 0xff4fa8, 20, 7, 0.3, 0.4);
    g.combat.meleeArc(p.pos, p.yaw, 4.2, 360, 34 * (1 + P.mod('akira', 'swordDmg')), { element: 'slash', knock: 6, stun: 0.6, hitstop: 0.06, shake: 0.25 });
  }
  _drones() {
    const g = this.game, P = g.party, n = 3 + P.mod('akira', 'droneCount'), dur = 10 + P.mod('akira', 'droneDur'); this.drones.forEach((d) => g.render.scene.remove(d.mesh)); this.drones = [];
    for (let i = 0; i < n; i++) {
      const grp = new THREE.Group(); const body = mk(new THREE.SphereGeometry(0.2, 12, 10), toonMat({ color: 0xf1e6ff, rim: 0xff4fa8 }), { outline: 0.02 }); grp.add(body);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4fa8).multiplyScalar(2.5) })); eye.position.z = 0.16; grp.add(eye);
      for (const s of [-1, 1]) { const w = mk(new THREE.BoxGeometry(0.34, 0.03, 0.18), toonMat({ color: 0x2a1a45, emissive: 0xff4fa8, ei: 0.8 }), { outline: 0.012 }); w.position.set(s * 0.28, 0, 0); grp.add(w); }
      g.render.scene.add(grp); this.drones.push({ mesh: grp, a: (i / n) * 6.283, fire: Math.random() * 0.5, t: 0, dur });
    }
    g.audio.sfx('summon'); g.particles.burst(g.player.center, 0xff4fa8, 24, 6, 0.3, 0.5);
  }
  addGravityField(pos, radius, dur, dmgScale = 1, big = true) {
    const g = this.game, col = 0xb27bff;
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.6), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    const mesh = new THREE.Mesh(this.shared.sphere, mat); mesh.position.copy(pos); mesh.position.y += radius * 0.25; mesh.scale.setScalar(0.01);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2.4), toneMapped: false, fog: false })); ring.rotation.x = Math.PI / 2; mesh.add(ring);
    const ring2 = ring.clone(); ring2.rotation.set(0.4, 0, 0.8); mesh.add(ring2);
    g.render.scene.add(mesh); this.fields.push({ pos: pos.clone(), radius, t: 0, dur, mesh, ring, ring2, tick: 0, dmgScale });
    g.fx.ring(pos, col, radius, 0.6);
  }
  _gravity() {
    const g = this.game, P = g.party, aim = g.weapons.getAim(26), p = g.player;
    const pt = aim.point.clone(); const gh = g.physics.groundHeight(pt.x, pt.z, pt.y + 1.5); if (gh > -Infinity) pt.y = gh;
    p.facePoint(pt); this.addGravityField(pt, 6.2 * (1 + P.mod('akira', 'fieldRadius')), 6 + P.mod('akira', 'fieldDur'), 1, true); g.audio.sfx('gravity'); g.cam.shake(0.25);
  }
  _digital_eclipse() {
    const g = this.game, p = g.player, P = g.party; const aim = g.weapons.getAim(24); const c = (aim.enemy ? aim.enemy.pos : aim.point).clone(); if (c.distanceTo(p.pos) > 22) c.copy(p.pos).addScaledVector(_a.copy(c).sub(p.pos).setY(0).normalize(), 12);
    const R = 14 * (1 + P.mod('akira', 'ultRadius')); p.ultActive = true; p.invuln = 4; p.poseAction = null; p.facePoint(c);
    const sphere = new THREE.Mesh(this.shared.sphere, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.96, side: THREE.DoubleSide, fog: false, depthWrite: false }));
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4fa8).multiplyScalar(3), toneMapped: false, fog: false })); sphere.add(halo);
    sphere.position.set(c.x, c.y + R * 0.9, c.z); sphere.scale.setScalar(0.01); g.render.scene.add(sphere);
    this.eclipse = { t: 0, c, R, sphere, halo, strikes: 0, next: 1.3, dmg: 30 * (1 + P.mod('akira', 'ultDmg')) };
    g.audio.sfx('eclipseStart'); g.ui.showUltBanner('ECLIPSE DIGITAL', '#ff4fa8'); g.render.fx.flash = 0.5; g.cam.shake(0.6); g.hitstop(0.12);
  }
  _updateEclipse(dt) {
    const e = this.eclipse, g = this.game, p = g.player; e.t += dt; const grow = Math.min(1, e.t / 1.0);
    e.sphere.scale.setScalar(Math.max(0.01, e.R * 0.55 * grow)); e.sphere.rotation.y += dt; e.halo.rotation.x = Math.PI / 2 + Math.sin(e.t * 3) * 0.2; e.halo.scale.setScalar(1.25 + Math.sin(e.t * 8) * 0.03);
    g.render.fx.tintColor.set(0x3a0030); g.render.fx.dim = Math.min(0.55, e.t * 0.7) * (e.t > 3.2 ? Math.max(0, 1 - (e.t - 3.2) * 2.5) : 1); g.render.fx.tint = 0.3 * grow * (e.t > 3.2 ? Math.max(0, 1 - (e.t - 3.2) * 2.5) : 1);
    p.pos.y += Math.sin(e.t * 2) * 0.0; // Akira levita con anim 'ult'
    for (const en of g.enemies.list) if (en.alive && !en.ally && en.pos.distanceTo(e.c) < e.R) { en.stun(0.5); en.lift?.(2.4, dt); }
    if (Math.random() < 0.9) { const a = Math.random() * 6.283, r = Math.random() * e.R; g.particles.emit(e.c.x + Math.cos(a) * r, e.c.y + 0.2, e.c.z + Math.sin(a) * r, 0, 4 + Math.random() * 6, 0, 0xff4fa8, 0.35, 0.8); }
    if (e.t >= e.next && e.strikes < 7) {
      e.strikes++; e.next += 0.16; const last = e.strikes === 7; const cc = e.sphere.position;
      for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, el = (Math.random() - 0.3) * 1.2; const d = _a.set(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)); g.fx.beam(_b.copy(cc).addScaledVector(d, -e.R * 1.1), _c.copy(cc).addScaledVector(d, e.R * 1.1), i ? 0xffffff : 0xff4fa8, 0.12, 0.25); }
      g.audio.sfx('eclipseSlash'); g.cam.shake(last ? 0.9 : 0.25); g.render.fx.flash = last ? 0.9 : 0.12;
      for (const en of g.enemies.list) if (en.alive && !en.ally && en.pos.distanceTo(e.c) < e.R + en.radius) g.combat.hitEnemy(en, e.dmg * (last ? 3 : 1), { element: 'slash', knock: last ? 8 : 0, stun: 0.5, hitstop: last ? 0.15 : 0.02, dir: en.pos.clone().sub(e.c) });
      if (last) { g.fx.ring(e.c, 0xff4fa8, e.R * 1.2, 0.8); g.fx.sphere(cc, 0xffffff, e.R * 0.6, 0.5, 0.9); g.particles.burst(cc, 0xff4fa8, 60, 18, 0.5, 0.9); }
    }
    if (e.t >= 3.8) { p.ultActive = false; p.poseAction = null; g.render.scene.remove(e.sphere); g.render.fx.dim = 0; g.render.fx.tint = 0; this.eclipse = null; p.invuln = 0.6; }
  }

  // ======================= UPDATE =======================
  update(dt) {
    const g = this.game, inp = g.input, p = g.player; this.recentCast = Math.max(0, this.recentCast - dt);
    for (const id of ['kai', 'akira']) for (let i = 0; i < 5; i++) this.cd[id][i] = Math.max(0, this.cd[id][i] - dt);
    if (this.blinkCharges < this.maxBlink()) { this.blinkRecharge -= dt; if (this.blinkRecharge <= 0) { this.blinkCharges++; this.blinkRecharge = this.blinkCharges < this.maxBlink() ? 3 : 0; } }
    if (g.state === 'playing' && !p.dead && !p.locked) {
      for (let s = 1; s <= 4; s++) if (inp.pressed('skill' + s)) this.cast(s);
      if (inp.pressed('ult')) this.cast('ult');
    }
    if (this.storm) this._updateStorm(dt); if (this.eclipse) this._updateEclipse(dt);
    this._updateBlades(dt); this._updateDrones(dt); this._updateFields(dt);
  }
  _updateBlades(dt) {
    const b = this.blades; if (!b) return; const g = this.game, p = g.player; b.t += dt; b.tick -= dt;
    b.meshes.forEach((m, i) => { const a = b.t * 9 + (i / 3) * 6.283; m.position.set(p.pos.x + Math.cos(a) * 2, p.pos.y + 0.9 + Math.sin(b.t * 3 + i) * 0.25, p.pos.z + Math.sin(a) * 2); m.rotation.y = -a; if (Math.random() < 0.5) g.particles.emit(m.position.x, m.position.y, m.position.z, 0, 0, 0, 0xff4fa8, 0.3, 0.25, { grow: -0.3 }); });
    if (b.tick <= 0) { b.tick = 0.16; for (const e of g.enemies.list) if (e.alive && !e.ally && e.pos.distanceTo(p.pos) < 3.2 + e.radius) g.combat.hitEnemy(e, b.dmg, { element: 'slash', knock: 3, dir: e.pos.clone().sub(p.pos), hitstop: 0.015 }); }
    if (b.t >= b.dur || p.dead) { b.meshes.forEach((m) => g.render.scene.remove(m)); this.blades = null; }
  }
  _updateDrones(dt) {
    const g = this.game, p = g.player;
    for (let i = this.drones.length - 1; i >= 0; i--) {
      const d = this.drones[i]; d.t += dt; d.a += dt * 1.4; d.fire -= dt;
      const tx = p.pos.x + Math.cos(d.a) * 2.3, tz = p.pos.z + Math.sin(d.a) * 2.3, ty = p.pos.y + 2.4 + Math.sin(d.t * 3 + i) * 0.25;
      d.mesh.position.x += (tx - d.mesh.position.x) * Math.min(1, dt * 8); d.mesh.position.y += (ty - d.mesh.position.y) * Math.min(1, dt * 8); d.mesh.position.z += (tz - d.mesh.position.z) * Math.min(1, dt * 8);
      const tgt = g.enemies.nearest(d.mesh.position, 24, true);
      if (tgt) { d.mesh.lookAt(tgt.center); if (d.fire <= 0) { d.fire = 0.55; _a.copy(tgt.center).sub(d.mesh.position).normalize(); g.projectiles.spawn({ pos: d.mesh.position, dir: _a, speed: 48, damage: 9, color: 0xff4fa8, size: 0.11, life: 0.8, element: 'plasma', owner: d, knock: 1 }); g.audio.sfx3d('droneShot', d.mesh.position, 0.4); } }
      else d.mesh.rotation.y += dt * 2;
      if (d.t >= d.dur) { g.particles.burst(d.mesh.position, 0xff4fa8, 10, 4, 0.25, 0.3); g.render.scene.remove(d.mesh); this.drones.splice(i, 1); }
    }
  }
  _updateFields(dt) {
    const g = this.game;
    for (let i = this.fields.length - 1; i >= 0; i--) {
      const f = this.fields[i]; f.t += dt; f.tick -= dt; const s = Math.min(1, f.t * 4) * (f.t > f.dur - 0.4 ? Math.max(0, (f.dur - f.t) / 0.4) : 1);
      f.mesh.scale.setScalar(Math.max(0.01, f.radius * s)); f.ring.rotation.z += dt * 2; f.ring2.rotation.y += dt * 1.6;
      if (Math.random() < 0.8) { const a = Math.random() * 6.283, r = f.radius * (0.4 + 0.6 * Math.random()); g.particles.emit(f.pos.x + Math.cos(a) * r, f.pos.y + 0.2 + Math.random() * f.radius * 0.6, f.pos.z + Math.sin(a) * r, -Math.cos(a) * 1.5, 1.2, -Math.sin(a) * 1.5, 0xb27bff, 0.25, 0.7); }
      for (const e of g.enemies.list) { if (!e.alive || e.ally) continue; if (e.pos.distanceTo(f.pos) < f.radius + e.radius) { e.slow = 0.12; e.pullTo(f.pos, 2.4, true); } }
      if (f.tick <= 0) { f.tick = 0.5; for (const e of g.enemies.list) if (e.alive && !e.ally && e.pos.distanceTo(f.pos) < f.radius + e.radius) g.combat.hitEnemy(e, 7 * f.dmgScale, { element: 'grav', knock: 0, raw: false, noCombo: false }); }
      if (f.t >= f.dur) { g.render.scene.remove(f.mesh); f.mesh.traverse((o) => { if (o !== f.mesh && o.geometry) o.geometry.dispose(); }); this.fields.splice(i, 1); }
    }
  }
  clearAll() {
    const g = this.game; this.fields.forEach((f) => g.render.scene.remove(f.mesh)); this.fields = []; this.drones.forEach((d) => g.render.scene.remove(d.mesh)); this.drones = [];
    if (this.blades) { this.blades.meshes.forEach((m) => g.render.scene.remove(m)); this.blades = null; }
    if (this.eclipse) { g.render.scene.remove(this.eclipse.sphere); this.eclipse = null; } this.storm = null; g.render.fx.dim = 0; g.render.fx.tint = 0; g.player.ultActive = false;
  }
}
