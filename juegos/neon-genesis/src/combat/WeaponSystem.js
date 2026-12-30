// Sistema de armas: posesión, niveles, mejoras, disparo (proyectil/escopeta/rayo/drones/agujero de gusano/melee).
import * as THREE from 'three';
import { WEAPONS, WEAPON_ORDER, MAX_WEAPON_LEVEL, upgradeCost, weaponStats } from './WeaponData.js';
import { buildWeaponModel } from './WeaponModels.js';

const _m = new THREE.Vector3(), _d = new THREE.Vector3(), _t = new THREE.Vector3(), _o = new THREE.Vector3();

export class WeaponSystem {
  constructor(game) {
    this.game = game;
    this.owned = new Set(['plasma_pistol', 'gravity_shotgun', 'energy_sword']);
    this.levels = {}; for (const id of WEAPON_ORDER) this.levels[id] = 1;
    this.equipped = { kai: 'plasma_pistol', akira: 'energy_sword' };
    this.cd = 0; this.charge = 0; this.charging = false; this.wormholes = []; this.models = {}; this.modelColor = {};
    this.lastShot = -9;
  }
  get id() { return this.equipped[this.game.party.activeId]; }
  get def() { return WEAPONS[this.id]; }
  get stats() { return weaponStats(this.id, this.levels[this.id]); }
  owns(id) { return this.owned.has(id); }
  cheatUnlockAll() { WEAPON_ORDER.forEach((w) => this.owned.add(w)); }
  select(id) {
    if (!this.owned.has(id) || this.id === id) return false;
    this.equipped[this.game.party.activeId] = id; this.cd = 0.15; this.charge = 0; this.charging = false;
    this.game.player.refreshWeaponModel(); this.game.audio.sfx('select'); this.game.events.emit('weaponChanged', id); return true;
  }
  selectIndex(i) { const id = WEAPON_ORDER[i]; if (id) { if (!this.owned.has(id)) this.game.ui.toast(`${WEAPONS[id].short} no disponible — cómpralo en la tienda`); else this.select(id); } }
  cycle(dir) {
    const owned = WEAPON_ORDER.filter((w) => this.owned.has(w)); let i = owned.indexOf(this.id);
    i = (i + dir + owned.length) % owned.length; this.select(owned[i]);
  }
  canUpgrade(id) { return this.owned.has(id) && this.levels[id] < MAX_WEAPON_LEVEL && this.game.inventory.credits >= upgradeCost(this.levels[id]); }
  upgrade(id) {
    if (!this.canUpgrade(id)) return false;
    this.game.inventory.credits -= upgradeCost(this.levels[id]); this.levels[id]++;
    this.game.audio.sfx('upgrade'); this.game.events.emit('weaponUpgraded', id); return true;
  }
  buy(id) {
    const w = WEAPONS[id]; if (this.owned.has(id) || this.game.inventory.credits < w.price) return false;
    this.game.inventory.credits -= w.price; this.owned.add(id); this.game.audio.sfx('pickup'); this.game.ui.toast(`Adquirido: ${w.name}`); return true;
  }
  /** Modelo en mano (uno por arma+color). */
  getModel(id, color) {
    const key = id + color; if (!this.models[key]) this.models[key] = buildWeaponModel(id, id === 'energy_sword' ? color : WEAPONS[id].color);
    return this.models[key];
  }
  /** Punto/enemigo al que apunta la mira (con ayuda de apuntado). */
  getAim(range = 120) {
    const g = this.game, ray = g.cam.aimRay();
    const wh = g.physics.raycast(ray.origin, ray.dir, range, (b) => b.kind !== 'fence');
    let dist = wh ? wh.dist : range, enemy = null, best = 1e9;
    for (const e of g.enemies.list) {
      if (!e.alive || e.ally) continue;
      _o.copy(e.center).sub(ray.origin); const along = _o.dot(ray.dir); if (along < 1 || along > dist + e.radius) continue;
      const perp = _o.addScaledVector(ray.dir, -along).length(); const tol = e.radius + 0.55 + along * 0.012;
      if (perp < tol && perp < best) { best = perp; enemy = e; dist = Math.min(dist, along); }
    }
    const point = enemy ? enemy.center.clone() : ray.origin.clone().addScaledVector(ray.dir, dist);
    return { point, enemy, dist, hit: wh };
  }
  /** Calcula origen del cañón y dirección hacia la mira. */
  muzzleAim() {
    const p = this.game.player; const model = p.weaponModel; const aim = this.getAim();
    if (model) model.userData.muzzle.getWorldPosition(_m); else _m.copy(p.pos).setY(p.pos.y + 1.3);
    const origin = _m.clone(); const dir = aim.point.clone().sub(origin);
    if (dir.lengthSq() < 0.5) dir.copy(this.game.cam.forward()); dir.normalize();
    return { origin, dir, aim };
  }
  update(dt) {
    const g = this.game, p = g.player, inp = g.input; this.cd -= dt;
    for (const w of this.wormholes) this._updateWormhole(w, dt);
    this.wormholes = this.wormholes.filter((w) => !w.done);
    const model = p.weaponModel;
    if (model) {
      model.userData.kick *= Math.max(0, 1 - dt * 14); model.userData.inner.position.z = -model.userData.kick * 0.12;
      for (const s of model.userData.spin) s.rotation.z += dt * 6;
    }
    if (g.state !== 'playing' || p.dead || !p.canAct()) { this.charging = false; this.charge = 0; return; }
    const st = this.stats, def = this.def;
    for (let i = 0; i < 6; i++) if (inp.pressed('weapon' + (i + 1))) this.selectIndex(i);
    if (inp.pressed('weaponNext')) this.cycle(1); if (inp.pressed('weaponPrev')) this.cycle(-1);
    const fire = inp.isDown('fire') && g.input.locked !== false;
    if (def.kind === 'beam') {
      if (fire && this.cd <= 0) { this.charging = true; this.charge = Math.min(1, this.charge + dt / st.chargeTime); p.aimTimer = 0.4;
        if (Math.random() < 0.5 && p.weaponModel) { p.weaponModel.userData.muzzle.getWorldPosition(_t); const a = Math.random() * 6.28; g.particles.emit(_t.x + Math.cos(a) * 0.5, _t.y + Math.sin(a) * 0.5, _t.z, 0, 0, 0, def.color, 0.18, 0.18, { grow: -0.5 }); }
        g.audio.chargeLoop(this.charge); }
      else if (this.charging) { this._fire(); this.charging = false; this.charge = 0; g.audio.chargeLoop(0); }
    } else if (fire && this.cd <= 0) this._fire();
  }
  _fire() {
    const g = this.game, p = g.player, st = this.stats, def = this.def, id = this.id;
    this.cd = st.rate; p.aimTimer = 0.45; this.lastShot = g.time;
    if (def.kind === 'melee') { p.startMelee(st); return; }
    const { origin, dir, aim } = this.muzzleAim();
    p.facePoint(aim.point);
    if (p.weaponModel) p.weaponModel.userData.kick = 1;
    g.audio.sfx(def.sfx); g.particles.burst(origin, def.color, 5, 3, 0.25, 0.15); g.particles.emit(origin.x, origin.y, origin.z, 0, 0, 0, 0xffffff, 0.6, 0.08);
    g.cam.shake(def.kind === 'shotgun' ? 0.28 : def.kind === 'wormhole' ? 0.4 : 0.07);
    const spread = (d, s) => { d.x += (Math.random() - 0.5) * s; d.y += (Math.random() - 0.5) * s; d.z += (Math.random() - 0.5) * s; return d.normalize(); };
    switch (def.kind) {
      case 'proj': {
        g.projectiles.spawn({ pos: origin, dir: spread(dir.clone(), st.spread), speed: st.speed, damage: st.damage, color: def.color, size: st.size, life: st.life, pierce: st.pierce || 0,
          explode: st.explode || 0, knock: st.knock, element: 'plasma', owner: p });
        break;
      }
      case 'shotgun': this._shotgun(origin, dir, st, def); break;
      case 'beam': this._beam(origin, dir, st, def); break;
      case 'drones': {
        const n = st.drones; for (let i = 0; i < n; i++) {
          const d = dir.clone(); const a = (i / n) * 6.283; d.x += Math.cos(a) * 0.35; d.y += 0.45 + Math.sin(a) * 0.2; d.z += Math.sin(a) * 0.35;
          g.projectiles.spawn({ pos: origin, dir: d, speed: st.speed, damage: st.damage, color: def.color, size: 0.2, stretch: 1.6, life: st.life, explode: st.explode, homing: st.homing, knock: st.knock, element: 'plasma', owner: p, trail: 0.015 });
        }
        break;
      }
      case 'wormhole': {
        const radius = st.radius, dur = st.dur, dmg = st.damage, dbl = !!st.double;
        g.projectiles.spawn({ pos: origin, dir, speed: st.speed, damage: 0, color: def.color, size: 0.45, stretch: 1.2, life: st.life, explode: 0, knock: 0, owner: p, trail: 0.01, raw: true,
          onHit: (pr, e, pt) => { if (e) return; this.openWormhole(pt, radius, dur, dmg, dbl); }, onExpire: (pr) => { if (!pr.opened) { pr.opened = true; this.openWormhole(pr.pos, radius, dur, dmg, dbl); } } });
        break;
      }
    }
  }
  _shotgun(origin, dir, st, def) {
    const g = this.game, hits = new Map(); const n = st.pellets; const range = st.range;
    const right = _d.copy(dir).cross(new THREE.Vector3(0, 1, 0)).normalize().clone(); const up = new THREE.Vector3().crossVectors(right, dir).normalize();
    let focus = null;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * st.spread;
      const pd = dir.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
      const wh = g.physics.raycast(origin, pd, range, (b) => b.kind !== 'fence'); let dist = wh ? wh.dist : range; let hitE = null;
      for (const e of g.enemies.list) {
        if (!e.alive || e.ally) continue; _o.copy(e.center).sub(origin); const along = _o.dot(pd);
        if (along < 0 || along > dist) continue; if (_o.addScaledVector(pd, -along).length() < e.radius + 0.1) { hitE = e; dist = along; }
      }
      const end = origin.clone().addScaledVector(pd, hitE ? dist : Math.min(dist, range));
      g.fx.beam(origin, end, def.color, 0.025, 0.07);
      if (hitE) { hits.set(hitE, (hits.get(hitE) || 0) + 1); focus = focus || hitE; }
    }
    for (const [e, c] of hits) {
      g.combat.hitEnemy(e, st.damage * c, { knock: st.knock, dir, element: 'grav', shake: 0.1, hitstop: c > 3 ? 0.04 : 0 });
      if (e.alive) e.pullTo(origin.clone().addScaledVector(dir, 2.2).setY(e.pos.y), st.pull);
    }
    if (st.well && focus) g.skills.addGravityField(focus.pos.clone(), st.well, 2.2, 0.6, false);
  }
  _beam(origin, dir, st, def) {
    const g = this.game, ch = this.charge, dmg = st.damage * (1 + (st.chargeMul - 1) * ch), pierce = (st.pierce || 1) + Math.round(ch * 2);
    const wh = g.physics.raycast(origin, dir, st.range, (b) => b.kind !== 'fence'); const maxD = wh ? wh.dist : st.range; const list = [];
    for (const e of g.enemies.list) {
      if (!e.alive || e.ally) continue; _o.copy(e.center).sub(origin); const along = _o.dot(dir); if (along < 0 || along > maxD) continue;
      if (_o.addScaledVector(dir, -along).length() < e.radius + 0.18 + ch * 0.25) list.push({ e, along });
    }
    list.sort((a, b) => a.along - b.along);
    const end = origin.clone().addScaledVector(dir, list.length >= pierce ? list[pierce - 1].along : maxD);
    g.fx.beam(origin, end, def.color, 0.06 + ch * 0.12, 0.2 + ch * 0.15);
    if (ch > 0.6) { g.cam.shake(0.3); g.fx.ring(origin.clone().setY(origin.y), def.color, 2, 0.2); }
    g.particles.burst(end, def.color, 10, 6, 0.25, 0.35);
    let last = null;
    for (let i = 0; i < Math.min(pierce, list.length); i++) { const { e } = list[i]; g.combat.hitEnemy(e, dmg, { knock: st.knock * (1 + ch), dir, element: 'energy', hitstop: ch > 0.8 ? 0.06 : 0.02, shake: 0.1 }); last = e; }
    if (st.chain && last?.alive) g.combat.chainLightning(last, st.chain, dmg * 0.5);
  }
  openWormhole(pos, radius, dur, dmg, dbl) {
    const g = this.game; const grp = new THREE.Group(); grp.position.copy(pos);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), new THREE.MeshBasicMaterial({ color: 0x050010 })); grp.add(core);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc04bff).multiplyScalar(2.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 32), mat), r2 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.04, 8, 32), mat);
    grp.add(r1, r2); g.render.scene.add(grp);
    g.audio.sfx3d('wormholeOpen', pos, 1); g.fx.ring(pos, 0xc04bff, radius, 0.5);
    this.wormholes.push({ pos: pos.clone(), radius, dur, t: 0, dmg, dbl, grp, r1, r2, tick: 0, done: false });
  }
  _updateWormhole(w, dt) {
    const g = this.game; w.t += dt; w.tick -= dt; w.r1.rotation.set(w.t * 3, w.t * 1.3, 0); w.r2.rotation.set(1.2, w.t * -2.4, w.t); const s = Math.min(1, w.t * 4) * (1 + Math.sin(w.t * 12) * 0.05); w.grp.scale.setScalar(s);
    if (Math.random() < 0.8) { const a = Math.random() * 6.283, r = w.radius * (0.5 + Math.random() * 0.5); g.particles.emit(w.pos.x + Math.cos(a) * r, w.pos.y + (Math.random() - 0.5) * 3, w.pos.z + Math.sin(a) * r, -Math.cos(a) * r * 1.8, 0, -Math.sin(a) * r * 1.8, 0xc04bff, 0.3, 0.5); }
    for (const e of g.enemies.list) { if (!e.alive || e.ally) continue; const d = e.pos.distanceTo(w.pos); if (d < w.radius * 1.4) e.pullTo(w.pos, 11, true); }
    if (w.tick <= 0) { w.tick = 0.4; for (const e of g.enemies.list) { if (e.alive && !e.ally && e.pos.distanceTo(w.pos) < w.radius) g.combat.hitEnemy(e, w.dmg * 0.07, { element: 'grav', knock: 0, noCombo: false }); } }
    if (w.t >= w.dur) {
      g.combat.explosion(w.pos, w.radius * 0.9, w.dmg, 0xc04bff, { element: 'grav', knock: 14 }); g.render.fx.flash = 0.3; g.fx.ring(w.pos, 0xffffff, w.radius * 1.3, 0.6);
      if (w.dbl && !w.second) { w.second = true; w.t = w.dur - 0.5; w.dur = w.t + 0.5; g.audio.sfx3d('wormholeOpen', w.pos, 1); return; }
      g.render.scene.remove(w.grp); w.grp.traverse((o) => { o.geometry?.dispose?.(); }); w.done = true;
    }
  }
  clearWormholes() { for (const w of this.wormholes) { this.game.render.scene.remove(w.grp); } this.wormholes = []; }
  serialize() { return { owned: [...this.owned], levels: this.levels, equipped: this.equipped }; }
  deserialize(d) { if (!d) return; this.owned = new Set(d.owned); Object.assign(this.levels, d.levels); Object.assign(this.equipped, d.equipped); }
}
