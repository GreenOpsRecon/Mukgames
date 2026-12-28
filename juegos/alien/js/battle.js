// Combate en 3D: representa los hechos que emiten las reglas (movimiento, impacto, cámara y efectos) y recoge las órdenes.
import { G, battle as B, settings } from './core.js';
import { Fx, hash } from './vfx.js';
import { THREE, V, col, elColor, clamp, lerp, angDiff, rng, cosmos, Creature, model, world, arenaMat, plain, add, burst, ring, tween, Ease, quality, calm, dispose, TIME } from './gfx.js';
import { $, el, icon, btn, t, num, portrait, elements, bar, toast, error, sure, p, stars, card, chip, row } from './kit.js';
import { Audio, buzz } from './audio.js';
import { loot, skillKind, skillText } from './screens.js';

const FLOOR = { sound: '#8a4a74', metal: '#6a7690', wind: '#5aa890', toxic: '#5a7030', fire: '#6a3038', water: '#3f8fae', electric: '#5a628c', dark: '#3b2f66', cosmic: '#333a7a', ice: '#b8e0f2', earth: '#a87a4c', light: '#d8c898', plasma: '#5a3a7c' };
const SETS = { nature: ['tree', 'tree2', 'palm', 'rock'], water: ['coral', 'palm', 'rock'], fire: ['basalt', 'basalt', 'rock'], earth: ['rock', 'rock', 'crystals'], electric: ['pylon', 'crystals'], ice: ['glacier', 'pine', 'glacier'], plasma: ['pylon', 'crystals'], dark: ['thorn', 'thorn', 'crystals'], light: ['ruin', 'ruin', 'palm'], cosmic: ['crystals', 'crystals', 'thorn'], metal: ['pylon', 'pylon', 'rock'], wind: ['tree', 'rock', 'pine'], toxic: ['shroom', 'shroom', 'thorn'], sound: ['tree2', 'crystals', 'pylon'] };
const light = (c, k) => col(c).lerp(col('#fff'), k), darkC = (c, k) => col(c).multiplyScalar(1 - k);
const RANGED = new Set(['electric', 'water', 'ice', 'plasma', 'light', 'dark', 'cosmic', 'sound', 'wind', 'toxic', 'fire']);

export class Battle {
  constructor(state, theme, leave) {
    this.st = state; this.theme = theme; this.leave = leave; this.auto = false; this.pos = V(13, 9, 15); this.look = V(0, 1, 0); this.fov = 38; this.shakeK = 0; this.t = 0; this.fighters = []; this.marks = [];
    const c = this.c = elColor(theme); this.scene = world({ ambient: '#' + col('#a8b4f0').lerp(c, .2).getHexString(), fog: '#2a2464', density: .002, low: light(c, .1), mid: darkC(c, .35).lerp(col('#3a2a90'), .55), top: '#0a0e38' }); this.scene.userData.focus(V(), 14);
    this.cam = new THREE.PerspectiveCamera(38, 1, .3, 700); this.fx = new Fx(this); this.#stage(c); state.units.forEach(u => this.#spawn(u)); this.#hud(); this.wide(); this.run();
  }
  get speed() { return [1, 1.5, 2][(G.view.settings.battleSpeed || 1) - 1]; }
  #stage(c) {
    const floor = col(FLOOR[this.theme] ?? '#2f9a68'), M = (g, y, m, x = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = o.castShadow = true; this.scene.add(o); return o; }, r = rng(this.theme.charCodeAt(0) * 31 + this.theme.length), set = SETS[this.theme] ?? ['crystals', 'rock', 'crystals', 'palm'];
    // Islote de roca que flota en el vacío, con la losa ritual en el centro
    const isle = new THREE.CylinderGeometry(15, 3, 11, 64, 9), P = isle.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), a = Math.atan2(P.getZ(i), P.getX(i)), q = Math.hypot(P.getX(i), P.getZ(i)); if (q < .1) continue; const k = 1 + .08 * Math.sin(a * 5 + y) + .06 * Math.sin(a * 11 + y * 2.1) + (y < 5.4 ? .1 * Math.sin(a * 17 + y * 4) : 0); P.setXYZ(i, P.getX(i) * k, y + (y < 5.4 ? Math.sin(a * 7) * .5 : 0), P.getZ(i) * k); } isle.computeVertexNormals();
    M(isle, -5.6, plain('#5c5270', 0, 6)); M(new THREE.CircleGeometry(14.9, 64).rotateX(-Math.PI / 2), -.08, arenaMat(floor, c, 0)); M(new THREE.CylinderGeometry(8.4, 8.9, .3, 48), -.13, plain('#8d90ac', 0, 6)); M(new THREE.CylinderGeometry(7.9, 7.9, .06, 48), .01, arenaMat(col(floor).lerp(col('#7d78b0'), .4), c, 1)); M(new THREE.TorusGeometry(7.95, .07, 6, 90).rotateX(Math.PI / 2), .06, plain(c, 1.3)); this.halo = this.fx.add(new THREE.TorusGeometry(10.5, .05, 6, 90).rotateX(Math.PI / 2), add(c, .8), V(0, .5, 0));
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + r.range(-.1, .1), q = r.range(10.6, 14); if (Math.sin(a) > .3) continue; if (this.upright && Math.cos(a) < 0) continue; const s = r.range(.6, 1.35), ry = r() * 6; model('b/env_' + set[Math.floor(r() * set.length)], { outline: true }).then(m => { m.position.set(Math.cos(a) * q, -.1, Math.sin(a) * q); m.rotation.y = ry; m.scale.setScalar(s); this.scene.add(m); }); }
    for (let i = 0; i < 6; i++) { const a = -Math.PI * (.08 + .17 * i), x = Math.cos(a) * 9.6, z = Math.sin(a) * 9.6; M(new THREE.CylinderGeometry(.34, .6, 4.6, 6), 2.2, plain('#6d6a8c', 0, 6), x, z); M(new THREE.OctahedronGeometry(.5), 5.2, plain(c, 1.2), x, z); M(new THREE.TorusGeometry(.62, .08, 6, 6).rotateX(Math.PI / 2), 4.2, plain('#d8b46a', 0, 8), x, z); }
    this.cosmos = cosmos(this.scene, { inner: 34, outer: 130, count: [50, 90, 150][quality()], ships: 3, dust: 260, below: -4 });
  }
  /** Sitio en la arena o en la reserva, según el orden dentro del equipo. */
  slot(side, k) { const d = side === 'player' ? -1 : 1, up = this.upright; if (k === 0) return V(d * 2.9, .04, 0); return up ? V(d * (side === 'player' ? 4.4 : 6), .04, (k === 1 ? -1 : 1) * 3) : V(d * 6.6, .04, k === 1 ? -3.1 : 2.1); }
  #spawn(u) {
    const mates = this.st.units.filter(x => x.side === u.side), k = mates.indexOf(u), d = u.side === 'player' ? -1 : 1;
    const f = { i: u.index, u, side: u.side, dir: -d, k: u.boss ? 1.5 : 1, slotI: k, active: u.active, home: this.slot(u.side, k), hp: u.hp, shield: 0, energy: u.energy, v: new Creature(u.species, u.stage, 0, quality() > 1 ? 8 : 0) }; f.chestAt = () => this.chest(f); f.v.root.position.copy(f.home); f.v.root.rotation.y = -d * Math.PI / 2; f.v.root.scale.setScalar(this.size(f)); f.v.root.visible = false; this.scene.add(f.v.root); this.fighters.push(f);
    const e = G.c.el[G.c.sp[u.species].elements[0]].color; f.v.ready.then(() => tween(.01, () => {}, Ease.lin, .3 + (f.active ? .5 : .12 * f.i)).done).then(() => { if (this.gone) return; f.v.root.visible = true; f.v.root.scale.setScalar(this.size(f)); if (f.active) { f.v.once('enter', 1); this.fx.circle(f.home, e, 2.4, 1.4); } f.v.flash('#fff', 1, .5); ring(this.scene, f.home, e, 1.6); burst(V(0, 1, 0).add(f.home), e, 24, 4); });
  }
  /** Las pequeñas se agrandan algo para que toda la arena se lea bien; las evolucionadas siguen siendo mucho mayores. */
  size(f, on = f.active) { const h = clamp(f.v.height || 1.5, .5, 5); return f.k * (1.25 + .5 * h) / h * (on ? 1 : .72); }
  front(side) { return this.fighters.find(f => f.side === side && f.active); }
  tall(f) { return f.v.height * f.v.root.scale.y; }
  chest(f) { return f.v.root.position.clone().add(V(0, this.tall(f) * .55, 0)); }

  // ---- Cámara: en vertical se mira a lo largo del campo, desde detrás del equipo ----------------------------
  get upright() { return (this.w ?? innerWidth) < (this.h ?? innerHeight); }
  aim(pos, look, fov) { this.cp = pos; this.cl = look; this.cf = fov; }
  wide() { const a = this.front('player'), b = this.front('enemy'), big = Math.max(0, Math.max(a ? this.tall(a) : 1, b ? this.tall(b) : 1) - 2); this.mode = 'wide'; if (this.upright) { this.aim(V(-11.6 - big, 7.4 + big * .8, 2.6), V(.4, .4 + big * .25, 0), 52); return; } const d = 7.7 + big * 1.6; this.aim(V(-.6, d * .34, d), V(0, .95 + big * .4, -.3), 38); }
  shoulder(f) { if (this.upright) { this.wide(); return; } const h = this.tall(f); this.aim(f.home.clone().add(V(-f.dir * (4.4 + h * .5), 2.2 + h * .55, 5.4 + h * .5)), V(f.dir * .9, 1.1 + h * .1, -.4), 40); }
  close(f) { const h = this.tall(f), q = f.v.root.position; this.aim(q.clone().add(V(f.dir * (2.8 + h * 1.6), h * .55 + .5, 2.2 + h)), q.clone().add(V(0, h * .68, 0)), this.upright ? 52 : 42); }
  shake(s) { if (!calm()) this.shakeK = Math.max(this.shakeK, s); }
  resize(w, h) { const was = this.upright; this.w = w; this.h = h; this.cam.aspect = w / h; if (this.fighters.length && was !== this.upright) for (const side of ['player', 'enemy']) { let k = 1; for (const f of this.fighters.filter(f => f.side === side)) { f.home = this.slot(side, f.active ? 0 : k++); f.v.root.position.copy(f.home); } } if (this.mode) this.wide(); }
  update(dt) {
    this.t += dt; const k = 1 - Math.exp(-dt * 4.5 * this.speed), t = this.t; if (!this.cp) this.wide(); this.pos.lerp(this.cp, k); this.look.lerp(this.cl, k); this.fov = lerp(this.fov, this.cf, k); this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); this.shakeK = Math.max(0, this.shakeK - dt * 1.6);
    const sh = V(Math.sin(t * 71), Math.sin(t * 83), 0).multiplyScalar(this.shakeK * .35); this.cam.position.copy(this.pos).add(V(Math.sin(t * .3) * .25, Math.sin(t * .43) * .12, 0)).add(sh); this.cam.lookAt(this.look.clone().addScaledVector(sh, .4)); this.cam.updateMatrixWorld();
    for (const f of this.fighters) f.v.update(dt); if (this.halo) this.halo.rotation.y += dt * .6; this.cosmos?.(dt);
  }
  screen(p) { const q = p.clone().project(this.cam); return [(q.x + 1) / 2 * this.w, (1 - q.y) / 2 * this.h, q.z < 1]; }

  // ---- Bucle ------------------------------------------------------------------------------------------------
  wait(s) { return tween(Math.max(.01, s / this.speed), () => {}).done; }
  async run() {
    try {
      await Promise.all(this.fighters.map(f => f.v.ready)); await this.wait(1.7); if (this.gone) return; let r = B.start(); await this.play(r);
      while (!this.gone && !this.st.finished) {
        const mine = this.fighters[this.st.current].side === 'player'; this.acting = this.front(mine ? 'player' : 'enemy');
        if (!mine || this.auto) { this.turn(false); this.wide(); await this.wait(mine ? .3 : .5); if (this.gone) return; r = B.auto(); if (!r) throw new Error('turno sin respuesta'); await this.play(r); }
        else { if (!this.st.replacing) this.shoulder(this.acting); const o = await new Promise(res => { this.order = res; this.turn(true); }); this.order = null; $('bskills').hidden = true; if (this.gone) return; this.wide(); if (o) { const q = B.act(o[0], o[1]); if (q.ok) await this.play(q.value); else error(q.error); } }
      }
      if (!this.gone) await this.end();
    } catch (e) { console.error(e); if (!this.gone) { toast('El combate se ha interrumpido. No has perdido nada.', 'g_close', 'bad'); this.quit(); } }
  }
  quit() { this.gone = true; this.order?.(null); this.leave(); }
  async play({ events: ev, battle }) {
    this.next = battle; const stop = new Set(['turnStart', 'statusTick', 'statusExpired', 'turnSkipped', 'swap', 'victory', 'defeat']);
    for (let i = 0; i < ev.length && !this.gone;) { const e = ev[i]; if (e.type === 'skillUsed') { let j = i + 1; while (j < ev.length && !stop.has(ev[j].type)) j++; await this.skill(e, ev.slice(i + 1, j)); i = j; } else { await this.apply(e); i++; } }
    this.st = battle; battle.units.forEach((u, i) => { const f = this.fighters[i]; f.u = u; f.shield = u.shield; f.energy = u.energy; f.hp = u.hp; }); this.sync();
  }
  /** Relevo: la que sale vuelve a la reserva de un salto y la que entra cae en la arena. */
  async swap(e) {
    const out = this.fighters[e.source], f = this.fighters[e.target], c = elColor(G.c.sp[f.u.species].elements[0]), sp = this.speed, to = out.home.clone(), back = f.home.clone(), s0 = f.v.root.scale.y; Audio.play('cast'); this.announce(null, null, `¡Adelante, ${f.u.name}!`, c); this.wide();
    if (out.hp > 0) { const o0 = out.v.root.scale.y; out.v.play('dodge', sp); tween(.45 / sp, k => { out.v.root.position.lerpVectors(to, back, k); out.v.root.position.y += Math.sin(k * Math.PI) * 1.4; out.v.root.scale.setScalar(lerp(o0, this.size(out, false), k)); }).done.then(() => { if (!this.gone && out.hp > 0) out.v.play('idle'); }); } out.home = back; out.active = false; f.home = to; f.active = true; this.sync();
    f.v.play('enter', 1.1 * sp); this.fx.circle(to, c, 2.5, 1.2); tween(.38 / sp, k => { f.v.root.position.lerpVectors(back, to, k); f.v.root.position.y += Math.sin(k * Math.PI) * 1.1; f.v.root.scale.setScalar(lerp(s0, this.size(f, true), k)); }); await this.wait(.4); if (this.gone) return; ring(this.scene, V(0, .08, 0).add(to), c, 2.6, .45); burst(V(0, .5, 0).add(to), c, 30, 5); this.shake(.35); Audio.play('hit', .5); await this.wait(.5); if (!this.gone) { f.v.play('idle'); f.v.root.position.copy(f.home); }
  }
  async skill(use, res) {
    const s = G.c.sk[use.skill], f = this.fighters[use.source], c = elColor(s.element), sp = this.speed, W = x => this.wait(x), hits = new Set(['damage', 'miss', 'heal', 'shieldGained', 'statusApplied']), fx = this.fx, h = hash(s.id + f.u.species);
    const targets = [...new Set(res.filter(r => hits.has(r.type) && r.target >= 0 && (r.target !== use.source || r.type === 'heal' || r.type === 'shieldGained')).map(r => r.target))].map(i => this.fighters[i]), friendly = ['self', 'ally', 'allAllies'].includes(s.target); this.announce(f.u.name, s);
    const main = targets.find(x => x.active) ?? targets[0], at = (main ?? f).home.clone(), x = { f, t: targets, at, c, e: s.element }, R = f.v.root, turnBack = () => { const a = R.rotation.y, d = angDiff(a, f.dir * Math.PI / 2); tween(.15, k => { R.rotation.y = a + d * k; }); };
    // Carrera hasta el rival y vuelta de un salto
    const dash = async (clip, speed, mid) => { const to = at.clone().sub(at.clone().sub(f.home).normalize().multiplyScalar(.75 + this.tall(f) * .32 + (main ? this.tall(main) * .16 : 0))), d = to.distanceTo(f.home); f.v.face(to.x, to.z, .06); f.v.play('walk', 2.6 * sp); if (d > .3) await tween(.3 / sp, k => { R.position.lerpVectors(f.home, to, k); if (Math.random() < .6) burst(R.position, '#d8cfe8', 2, 1.2, .3, .4, 0); }, Ease.in).done; if (this.gone) return; const len = f.v.play(clip, speed * sp) * sp; await mid(len); if (this.gone) return; f.v.play('dodge', 1.5 * sp); const p0 = R.position.clone(); await tween(.34 / sp, k => { R.position.lerpVectors(p0, f.home, k); R.position.y += Math.sin(k * Math.PI) * .8; }, Ease.out).done; turnBack(); };
    const family = G.c.sp[f.u.species].family, brawler = ['predator', 'biological', 'mechanical', 'crystal'].includes(family);
    if (s.kind === 'ultimate') {
      const [pre, act, end] = Fx.ultimate(f.u.species), e = s.element; this.close(f); this.cinema(true); Audio.play('ultimate'); f.v.play('charge', sp); f.v.flash(c, .55, 1.1); fx.prepare(pre, f, c); this.orbit = f.dir * .35; await W(1.15); if (this.gone) return; const len = f.v.play('ultimate', sp) * sp; await W(len * .42); this.orbit = 0; if (this.gone) return;
      if (this.upright) this.wide(); else this.aim(at.clone().multiplyScalar(.55).add(V(-f.dir * 3.2, 3.6, 8.6)), at.clone().multiplyScalar(.75).add(V(0, 1.2, 0)), 46); const X = { ...x, t: targets.length ? targets : [f], big: true }; Audio.play('cast'); await fx.cast(act, X); if (this.gone) return;
      if (!friendly) { fx.light(c, .32); this.shake(1); buzz(90); Audio.play('crit', .8); } const fin = fx.cast(end, X); await W(.18); await this.impact(res, s, c); await fin; await W(.45); this.cinema(false);
    } else if (!friendly && s.kind === 'basic' && (brawler || !RANGED.has(s.element))) {
      const clip = this.alt = this.alt === 'attack' ? 'attack2' : 'attack'; await dash(clip, 1.25, async len => { await W(len * .4); fx.cast(fx.kit(s.element).hit, x); fx.slash(V(at.x, 1.1, at.z), c, 1.5 + this.tall(f) * .2, clip === 'attack' ? .5 : -.7, f.dir > 0 ? 1.57 : -1.57); await this.impact(res, s, c); await W(len * .3); });
    } else if (!friendly && s.kind === 'basic') {
      const len = f.v.play(h % 2 ? 'attack' : 'special', 1.3 * sp) * sp; this.gather(f, c, len * .38); await W(len * .4); if (this.gone) return; await fx.cast(fx.kit(s.element).proj, x); fx.cast(fx.kit(s.element).hit, x); await this.impact(res, s, c); await W(len * .25);
    } else if (friendly) {
      const len = f.v.play('special', 1.1 * sp) * sp; this.gather(f, c, len * .4); fx.circle(f.home, c, 1.9, 1.2); await W(len * .42); if (this.gone) return; Audio.play('cast'); const n = fx.kit(s.element).aura; fx.cast(n === 'tornado' ? 'rings' : n === 'hole' ? 'circle' : n === 'swords' ? 'halo' : n, { ...x, t: targets.length ? targets : [f] }); for (const y of targets) this.aura(y, c); await this.impact(res, s, c); await W(len * .35);
    } else if (brawler && h % 3 === 0) {  // Embestida cargada con el elemento
      f.v.play('charge', 1.2 * sp); this.gather(f, c, .5); fx.circle(f.home, c, 1.8, .8); await W(.55); await dash('attack2', 1.1, async len => { await W(len * .3); await fx.cast(fx.special(s), x); await this.impact(res, s, c); await W(len * .25); });
    } else {
      f.v.play('charge', 1.3 * sp); this.gather(f, c, .45); await W(.45); if (this.gone) return; const len = f.v.play(h % 2 ? 'special' : 'attack2', 1.15 * sp) * sp; Audio.play('cast'); await W(len * .36); await fx.cast(fx.special(s), x); if (this.gone) return; await this.impact(res, s, c); await W(len * .3);
    }
    if (this.gone) return; if (f.hp > 0) f.v.play('idle'); R.position.copy(f.home); await W(.15); this.sync();
  }
  /** Energía que se concentra delante de quien ataca. */
  gather(f, c, time) { const o = this.fx.obj('orb', c, .1), at = this.chest(f).add(V(f.dir * (.5 + this.tall(f) * .15), .1, 0)); o.position.copy(at); this.fx.life(o, time, k => { o.scale.setScalar(.2 + k * 1.1); burst(at.clone().add(V(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(1.4)), c, 1, .4, .2, .3, 0); }); }
  async impact(res, s, c) { for (const r of res) { if (this.gone) return; await this.apply(r, s, c); } }
  async apply(e, s, c = col('#fff')) {
    const f = this.fighters[e.target >= 0 ? e.target : e.source], N = (...a) => this.number(f, ...a), W = x => this.wait(x), st = G.c.st[e.status], up = y => V(0, y, 0).add(f.home); this.log(e);
    switch (e.type) {
      case 'damage': f.hp = e.hpAfter; f.shield = Math.max(0, f.shield - e.absorbed); f.v.flash('#fff'); if (e.hpAfter > 0) (f.v.once('hit', 1.3 * this.speed), this.knock(f, e.critical ? .7 : .35)); this.hit(f, c, e.critical || e.effectiveness > 1.1); if (s?.hits > 1) this.fx.slash(this.chest(f), c, 1.4, Math.random() * 2 - 1, Math.random() * 6, .28); if (e.critical && !calm()) this.freeze = .07; Audio.play(e.critical ? 'crit' : 'hit'); this.shake(e.critical ? .45 : .22);
        N(num(Math.max(1, e.amount)), e.critical ? 'crit' : 'dmg', '#' + light(c, .35).getHexString(), e.critical ? '¡CRÍTICO!' : e.effectiveness > 1.1 ? '¡Eficaz!' : e.effectiveness < .9 ? 'Resistido' : ''); if (e.absorbed > 0 && e.amount <= 0) N('Absorbido', 'small', 'var(--cyan)'); this.sync(); await W(s?.hits > 1 ? .16 : .1); break;
      case 'miss': N('¡Esquiva!', 'mid', '#fff'); f.v.once('dodge', 1.2 * this.speed); await W(.4); break;
      case 'swap': await this.swap(e); break;
      case 'reaction': N('¡' + (e.text ?? 'Reacción') + '!', 'mid', 'var(--pink)', 'Reacción', 1.1); this.fx.dome(f.home, '#ff5fa8', 2.4, .5); burst(up(1), '#ff5fa8', 26, 6); await W(.2); break;
      case 'heal': f.hp = e.hpAfter; N('+' + num(e.amount), 'dmg', 'var(--green)'); burst(up(.4), '#58d66a', 20, 2.4, .24, 1, 3); Audio.play('heal'); this.sync(); await W(.12); break;
      case 'shieldGained': f.shield += e.amount; N('Escudo +' + num(e.amount), 'mid', 'var(--cyan)'); this.bubble(f); Audio.play('shield'); this.sync(); await W(.12); break;
      case 'statusApplied': N(st.name, 'small', st.positive ? 'var(--green)' : '#ff9f6b', '', .5); burst(up(this.tall(f) * .8), st.positive ? '#58d66a' : '#ff5fa8', 12, 2, .18); await W(.1); break;
      case 'statusTick': f.hp = e.hpAfter > 0 || e.amount > 0 ? e.hpAfter : f.hp; N((st.positive ? '+' : '') + num(Math.abs(e.amount)), 'mid', st.positive ? 'var(--green)' : '#d07bff'); f.v.flash(st.positive ? '#58d66a' : '#d07bff', .6); this.sync(); await W(.35); break;
      case 'turnSkipped': N('Pierde el turno', 'mid', 'var(--dim)'); await W(.6); break;
      case 'energy': if (f) f.energy = e.amount; break;
      case 'defeated': f.hp = 0; f.v.play('defeat', this.speed); Audio.play('down'); burst(up(.5), '#fff', 30, 4, .25, 1.1, 1); this.sync(); await W(.55); f.v.fade(1, .8 / this.speed).then(() => { if (f.hp <= 0) f.v.root.visible = false; }); break;
    }
  }

  // ---- Efectos ------------------------------------------------------------------------------------------------
  knock(f, d) { const p = f.v.root.position, z = f.home.clone(); tween(.3 / this.speed, k => { if (f.hp > 0 && f.home.equals(z)) p.x = z.x - f.dir * d * Math.sin(k * Math.PI) * (1 - k * .4); }); }
  hit(f, c, big) { const at = this.chest(f); burst(at, light(c, .2), big ? 40 : 22, big ? 8 : 5, big ? .34 : .24, .55); const m = this.fx.obj('star', '#ffffff', .4); m.position.copy(at); this.fx.life(m, .14, k => { m.scale.setScalar((big ? 3.4 : 2.2) * (1 - k)); m.rotation.z = k * 2; }); ring(this.scene, V(0, .06, 0).add(f.home), c, big ? 2.4 : 1.5, .35); }
  aura(f, c) { ring(this.scene, V(0, .1, 0).add(f.home), c, 1.7, .6); burst(f.home, c, 26, 3, .24, 1.1, 4); f.v.flash(c, .5, .5); }
  bubble(f) { this.fx.dome(f.home, '#5cf2ff', Math.max(1.5, this.tall(f) * .95), .9); }

  // ---- Interfaz ------------------------------------------------------------------------------------------------
  #hud() {
    const SP = () => ['×1', '×1,5', '×2'][(G.view.settings.battleSpeed || 1) - 1], sp = btn(SP(), () => { settings({ battleSpeed: (G.view.settings.battleSpeed || 1) % 3 + 1 }); sp.lastChild.textContent = SP(); }, { icon: 'g_fast', c: 'dark', title: 'Velocidad' });
    const au = this.autoBtn = btn('Auto', () => { this.auto = !this.auto; au.classList.toggle('on', this.auto); if (this.auto) this.order?.(null); }, { icon: 'g_auto', c: 'dark', title: 'Combate automático' });
    this.side = { player: el('div.duel.player'), enemy: el('div.duel.enemy') };
    this.hud = el('div.bhud', el('div.shade2', { id: 'bshade' }), el('div.white', { id: 'bflash' }), el('div.vs', 'VS'), el('div.btools', au, sp, sure('Huir', '¿Seguro?', () => this.quit(), { icon: 'g_back', c: 'dark' })), this.logBox = el('div.blog'), this.nums = el('div.nums'), this.cue = el('div.cue'), el('div.bskills', { id: 'bskills', hidden: true })); this.hud.querySelector('.vs').before(this.side.player, this.side.enemy); $('ui').append(this.hud); this.sync();
  }
  sync() {
    const live = (this.next ?? this.st).units; for (const side of ['player', 'enemy']) { const f = this.front(side), box = this.side[side], u = f.u, src = live[f.i], bench = this.fighters.filter(o => o.side === side && o !== f), key = f.i + '/' + bench.map(o => o.i + (o.hp > 0 ? '' : 'x')).join();
      if (box.key !== key) { box.key = key; box.classList.toggle('boss', !!u.boss); box.replaceChildren(portrait(u.species, u.stage, 74), el('div.info', el('div.row', el('span.nm', u.name), elements(G.c.sp[u.species], 20), el('b.lv', 'Nv ' + u.level)), f.bHp = bar(1, 1, side === 'enemy' ? 'red' : 'green'), f.hpT = el('span.hpt'), f.bSh = bar(0, 1, 'white.thin'), f.bEn = bar(0, 1, 'cyan.thin'), f.sts = el('div.sts')), el('div.bench', bench.map(o => { const q = o.bm = el('span' + (o.hp > 0 ? '' : '.out'), portrait(o.u.species, o.u.stage, 40), o.bHp2 = bar(1, 1, 'green.thin')); return q; }))); f.sig = null; }
      f.bHp.firstChild.style.width = clamp(f.hp / u.maxHp * 100, 0, 100) + '%'; f.hpT.textContent = `${num(Math.min(Math.ceil(f.hp), Math.round(u.maxHp)))} / ${num(Math.round(u.maxHp))}`; f.bSh.style.display = f.shield > .5 ? '' : 'none'; f.bSh.firstChild.style.width = clamp(f.shield / u.maxHp * 100, 0, 100) + '%'; f.bEn.firstChild.style.width = clamp(f.energy, 0, 100) + '%'; for (const o of bench) if (o.bHp2) o.bHp2.firstChild.style.width = clamp(o.hp / o.u.maxHp * 100, 0, 100) + '%';
      const sig = JSON.stringify([src.statuses, src.mark, src.edge]); if (sig !== f.sig) { f.sig = sig; f.sts.replaceChildren(...[src.edge > 1.04 ? el('span.good', { title: 'Más rápida que su rival: golpea crítico más a menudo' }, 'Más rápida') : null, src.mark ? el('span', { title: 'Marca: otro elemento puede provocar una reacción' }, icon('e_' + src.mark, 16), 'Marca') : null, ...src.statuses.slice(0, 3).map(s => el('span.' + (G.c.st[s.id].positive ? 'good' : 'bad'), { title: G.c.st[s.id].name }, `${G.c.st[s.id].name} ${s.turns}`))].filter(Boolean)); }
    }
  }
  /** Mandos del turno: cuatro ataques y el relevo, o la elección de la siguiente criatura. */
  turn(mine) {
    this.sync(); const box = $('bskills'), st = this.st; box.hidden = !mine; for (const s of ['player', 'enemy']) this.side[s].classList.toggle('on', this.acting.side === s); if (!mine) return; if (st.replacing) return this.bench(true);
    const f = this.acting, u = st.units[f.i], many = st.units.some(x => x.side === 'player' && !x.active && x.hp > 0); if (this.cued !== st.turns) { this.cued = st.turns; this.say('¡Tu turno!'); }
    const cardOf = k => { const s = G.c.sk[k.id], c = G.c.el[s.element].color, hurt = k.dmg > 0, e = k.eff > 1.1 ? ['good', '▲ Muy eficaz'] : k.eff < .9 ? ['bad', '▼ Poco eficaz'] : ['', 'Normal'], b = el('button.skill' + (s.kind === 'ultimate' ? '.ult' : ''), { type: 'button', disabled: !k.can, title: skillText(s), style: { '--c': c }, onclick: () => this.pick(k, s) }, el('span.gem', icon('e_' + s.element, 38)), el('div.col', el('b', s.name), el('span.kind', skillKind(s)), hurt ? el('span.eff.' + (e[0] || 'mid'), e[1]) : el('span.eff.good', 'Apoyo')), el('div.col.val', hurt ? el('strong', num(k.dmg)) : null, k.cd > 0 ? el('span.cd', icon('g_clock', 16), String(k.cd)) : s.cost ? el('span.cd' + (u.energy < s.cost ? '.red' : ''), icon('energy', 17), String(s.cost)) : null), el('small', skillText(s))); b.dataset.k = k.id; return b; };
    box.classList.remove('pickteam'); box.replaceChildren(el('div.sk', u.skills.map(cardOf)), many ? btn(st.swapWait > 0 ? `Relevo (${st.swapWait})` : 'Relevo', () => this.bench(false), { icon: 'g_swap', c: 'violet', cls: 'swapb', disabled: st.swapWait > 0, title: 'Cambia de criatura. Gasta el turno.' }) : '');
  }
  bench(must) {
    const box = $('bskills'), st = this.st, foe = G.c.sp[st.units[this.front('enemy').i].species]; box.classList.add('pickteam');
    box.replaceChildren(t(must ? 'Elige quién entra en la arena' : 'Relevo: gasta el turno', 'who'), el('div.sk', st.swaps.map(i => { const u = st.units[i], sp = G.c.sp[u.species], out = Math.max(...sp.elements.map(e => this.#eff(e, foe.elements))), into = Math.max(...foe.elements.map(e => this.#eff(e, sp.elements))), m = out > into + .05 ? ['good', '▲ Ventaja'] : out < into - .05 ? ['bad', '▼ Desventaja'] : ['mid', 'Igualada']; const b = el('button.skill.mate', { type: 'button', style: { '--c': G.c.el[sp.elements[0]].color }, onclick: () => { if (!this.order) return; Audio.play('tap'); this.order(['swap', i]); } }, portrait(u.species, u.stage, 64), el('div.col', el('b', u.name), el('div.row', elements(sp, 18), t('Nv ' + u.level, 'kind')), bar(u.hp, u.maxHp, 'green.thin'), el('span.eff.' + m[0], m[1]))); b.dataset.k = 'swap' + i; return b; })), must ? '' : btn('Volver', () => this.turn(true), { icon: 'g_back', c: 'dark', cls: 'swapb' }));
  }
  pick(k, s) { if (!this.order) return; Audio.play('tap'); const own = s.target === 'ally' ? k.targets.reduce((a, i) => { const q = j => this.st.units[j].hp / this.st.units[j].maxHp - (this.st.units[j].active ? .25 : 0); return q(i) < q(a) ? i : a; }, k.targets[0]) : k.targets[0]; this.order([k.id, own]); }
  #eff(e, on) { const c = G.c, x = c.el[e]; return on.reduce((a, o) => a * (x.strongVs.includes(o) ? c.strong : x.weakVs.includes(o) ? c.weak : c.neutral), 1); }
  say(text) { const n = this.cue; n.textContent = text; n.classList.remove('go'); void n.offsetWidth; n.classList.add('go'); }
  announce(who, s, text, c) { this.ban?.remove(); const u = s?.kind === 'ultimate', n = this.ban = el('div.banner' + (u ? '.ult' : ''), { style: { '--c': s ? G.c.el[s.element].color : '#' + c.getHexString() } }, s ? icon('e_' + s.element, u ? 52 : 32) : icon('g_swap', 30), el('div.col', u ? t(who) : null, el('b', s?.name ?? text))); this.hud.append(n); setTimeout(() => n.remove(), u ? 1900 : 1200); }
  cinema(on) { this.hud.classList.toggle('cine', on && !calm()); }
  number(f, text, cls, color, tag = '', up = 0) { const n0 = performance.now(); f.sn = n0 - (f.sa || 0) < 450 ? f.sn + 1 : 0; f.sa = n0; const [x, y] = this.screen(this.chest(f).add(V(0, .3 + up, 0))), n = el('div.num.' + cls, { style: { left: x + ((f.sn % 3) - 1) * 40 * Math.min(1, f.sn) + 'px', top: y - f.sn * 24 + 'px', color } }, tag ? el('small', tag) : null, text); this.nums.append(n); setTimeout(() => n.remove(), 1150); }
  log(e) { const N = i => i >= 0 ? this.fighters[i].u.name : '', s = { damage: () => `${N(e.target)} pierde ${Math.round(e.amount)}${e.critical ? ' (crítico)' : ''}`, miss: () => `${N(e.target)} esquiva`, heal: () => `${N(e.target)} recupera ${Math.round(e.amount)}`, shieldGained: () => `${N(e.target)} gana escudo`, statusApplied: () => `${N(e.target)}: ${G.c.st[e.status].name}`, reaction: () => `Reacción: ${e.text}`, defeated: () => `${N(e.target)} cae`, swap: () => `Entra ${N(e.target)}`, turnSkipped: () => `${N(e.target >= 0 ? e.target : e.source)} pierde el turno` }[e.type]?.(); if (!s) return; this.logBox.append(el('div.' + e.type, s)); while (this.logBox.children.length > 5) this.logBox.firstChild.remove(); }

  async end() {
    const won = this.st.won; await this.wait(.5); if (this.gone) return; this.hud.classList.add('over'); const live = this.fighters.filter(f => f.hp > 0); for (const f of live) { f.v.play('victory'); const a = f.v.root.rotation.y; tween(.4, k => { f.v.root.rotation.y = lerp(a, this.upright ? -Math.PI / 2 : f.dir * Math.PI / 5, k); }); }
    const mid = live.reduce((a, f) => a.add(f.home), V()).divideScalar(Math.max(1, live.length)); this.mode = null; if (this.upright) this.aim(mid.clone().add(V(-9, 5.4, 0)), mid.clone().add(V(0, -.6, 0)), 50); else this.aim(mid.clone().add(V((live[0]?.dir ?? 1) * 5.5, 2.6, 6.2)), mid.clone().add(V(0, 1.1, 0)), 40);
    Audio.music(''); Audio.play(won ? 'victory' : 'defeat'); const rep = B.finish(); if (won) for (let i = 0; i < 3; i++) { burst(mid.clone().add(V(i * 2 - 2, 3.4, 0)), i % 2 ? '#ff5fa8' : '#ffd36e', 40, 6, .22, 1.4, -3); await this.wait(.25); } if (this.gone) return; this.results(rep);
  }
  results(r) {
    const team = Object.entries(r.levelsGained).map(([id, up]) => { const c = G.view.creatures.find(x => x.id === +id); return c && card(portrait(c.species, c.stage, 74), el('b', `${c.name} · Nv ${c.level}`), bar(c.level >= c.cap ? 1 : c.xp, c.level >= c.cap ? 1 : c.need, 'green.thin'), t(up > 0 ? `¡Sube ${up} nivel${up > 1 ? 'es' : ''}!` : `+${num(r.creatureXp)} exp.`, up > 0 ? 'gold b' : 'dim')); });
    this.hud.append(el('div.results' + (r.won ? '.won' : ''), el('h1', r.won ? '¡VICTORIA!' : 'DERROTA'), this.st.mode === 'campaign' && r.won ? stars(r.stars, 3, 52) : null, r.ratingChange ? t(`Clasificación ${r.ratingChange > 0 ? '+' : ''}${r.ratingChange} → ${G.view.arena.rating}`, (r.ratingChange > 0 ? 'green' : 'red') + ' b') : null, el('div.flow.mid.team', team), Object.keys(r.rewards).length || r.eggSpecies ? loot(r.rewards, r.eggSpecies, r.echoes) : p('Entrena, mejora el equipo o cambia de elementos y vuelve a intentarlo.'), btn('Volver a la aldea', () => { this.gone = true; this.leave(); }, { icon: 'g_home', c: r.won ? 'pink' : 'violet', cls: 'big' })));
  }
  dispose() { this.gone = true; this.order?.(null); for (const f of this.fighters) f.v.dispose(); this.hud.remove(); dispose(this.scene); }
}
