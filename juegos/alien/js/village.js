// Aldea en 3D: terreno, edificios con vida, cámara táctil y modo de construcción.
import { G, act, ask } from './core.js';
import { isles, island, bridge, parentOf, plantIsle, LOOKS } from './isles.js';
import { THREE, V, col, clamp, lerp, angDiff, rng, Creature, model, scatter, world, cosmos, setMask, burst, ring, tween, Ease, add, quality, spriteScale, dispose, TIME } from './gfx.js';
import { $, el, icon, time, now, error } from './kit.js';
import { Audio } from './audio.js';

const foot = (d, rot) => rot % 2 ? [d.size[1], d.size[0]] : d.size;
class Building {
  constructor(vil, b) { this.vil = vil; this.id = b.id; this.b = b; this.def = G.c.bd[b.def]; this.root = new THREE.Group(); this.height = 2; this.moving = []; this.creatures = new Map(); this.eggs = new Map(); this.sown = ''; this.shown = -1; this.t = Math.random() * 10; this.lift = false; vil.scene.add(this.root); this.place(b.x, b.y, b.rotation); this.ready = this.#load(); }
  async #load() {
    const m = await model('b/' + this.b.def); if (this.dead) return; this.model = new THREE.Group(); this.model.add(m); this.root.add(this.model); this.levels = [];
    m.traverse(o => { if (/^(spin|spin2|float)$/.test(o.name)) this.moving.push([o, o.position.y, o.name === 'float' ? 2 : o.name === 'spin' ? 0 : 1]); if (o.name === 'base') this.height = Math.min(4.2, new THREE.Box3().setFromObject(o).max.y - this.root.position.y); if (/^lvl\d/.test(o.name)) this.levels.push([o, +o.name[3]]); });
    this.model.rotation.y = -this.rot * Math.PI / 2; this.refresh();
  }
  get size() { const [w, h] = foot(this.def, this.rot); return [w * 2, h * 2]; }
  place(x, y, rot) { this.x = x; this.y = y; this.rot = rot; const [w, h] = foot(this.def, rot); this.root.position.set(x * 2 + w, this.root.position.y, y * 2 + h); if (this.model) this.model.rotation.y = -rot * Math.PI / 2; }
  refresh() {
    const b = this.b; if (!this.model) return; const busy = b.busy > 0;
    if (this.shown !== b.level) { for (const [o, l] of this.levels) o.visible = b.level >= l; if (this.shown >= 0) { ring(this.root, V(0, .4, 0), '#5cf2ff', this.size[0] * .7, .8); burst(this.root.localToWorld(V(0, 1.5, 0)), '#ffe9a0', 40, 6); tween(.5, k => this.model.scale.setScalar(.6 + .4 * k), Ease.back); } this.shown = b.level; }
    this.model.visible = b.level > 0; if (busy && !this.work) this.#scaffold(); else if (!busy && this.work) { this.work.removeFromParent(); this.work = null; }
    if (b.id) { this.#creatures(); this.#eggs(); this.#crops(); }
  }
  #scaffold() {
    const w = this.work = new THREE.Group(), m = add('#5cf2ff', .75, false), [sx, sz] = this.size, x = sx / 2 - .25, z = sz / 2 - .25, h = this.b.level === 0 ? 2.4 : this.height + .8, box = (a, b, c, p, mat = m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), mat); o.position.copy(p); w.add(o); return o; };
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(.12, h, .12, V(a * x, h / 2, b * z)); for (const y of [.1, h]) for (const k of [-1, 1]) { box(x * 2, .08, .08, V(0, y, k * z)); box(.08, .08, z * 2, V(k * x, y, 0)); }
    this.scan = box(x * 2, .04, z * 2, V(), add('#5cf2ff', .28, false)); this.workH = h; this.root.add(w);
  }
  #creatures() {
    if (this.def.category !== 'habitat') return; const want = G.view.creatures.filter(c => c.habitat === this.id);
    for (const [id, c] of this.creatures) { const w = want.find(x => x.id === id); if (!w || w.stage !== c.stage) { c.dispose(); this.creatures.delete(id); } }
    want.forEach((c, i) => { if (this.creatures.has(c.id)) return; const v = new Creature(c.species, c.stage, c.id), a = (i + 1) * 2.4; v.home.set(0, .32, .5); v.roam = this.size[0] * .25; v.root.position.set(Math.cos(a) * 1.5, .32, .5 + Math.sin(a) * 1.5); v.root.scale.setScalar(1.3 - .13 * c.stage); this.root.add(v.root); this.creatures.set(c.id, v); });
  }
  #eggs() {
    if (this.def.category !== 'incubator') return; const want = G.view.eggs.filter(e => e.incubator === this.id); for (const [id, e] of this.eggs) if (!want.some(w => w.id === id)) { e.removeFromParent(); this.eggs.delete(id); }
    want.forEach((w, i) => { let e = this.eggs.get(w.id); if (!e) { e = new THREE.Group(); this.root.add(e); this.eggs.set(w.id, e); model('b/egg_' + G.c.sp[w.species].elements[0], { outline: true }).then(m => e.add(m)); } const a = i * 6.283 / want.length, one = want.length === 1; e.position.set(one ? 0 : Math.cos(a) * .42, .72, one ? 0 : Math.sin(a) * .42); e.scale.setScalar(one ? 1.15 : .75); e.userData.ready = w.readyAt; });
  }
  /** Quince plantas en los tres bancales: brote, crecimiento por pasos y madurez. */
  #crops() {
    if (this.def.category !== 'farm') return; const k = this.b.crop, left = k ? k.readyAt - now() : 0, p = !k ? 0 : left <= 0 ? 1 : clamp(1 - left / G.c.crop[k.id].seconds, 0, .99), step = !k ? '' : p >= 1 ? 4 : Math.floor(p * 4), key = k ? k.id + step : ''; if (key === this.sown) return; this.sown = key;
    const old = this.plants; this.plants = null; const drop = () => { old?.removeFromParent(); old?.traverse(o => o.isInstancedMesh && o.dispose()); }; if (!k) return drop(); const r = rng(this.id), size = [.8, .55, .72, .86, 1][step], m = []; for (const z of [-1.45, 0, 1.45]) for (let i = 0; i < 5; i++) { const s = size * r.range(.9, 1.12); m.push(new THREE.Matrix4().compose(V(-1.55 + i * .775, .62, z + r.range(-.08, .08)), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), k.id === 'eclipse' ? r.range(-.3, .3) : r() * 6.28), V(s, s, s))); }
    scatter('b/crop_' + (step ? k.id : 'sprout'), m).then(o => { drop(); if (this.dead || this.sown !== key) return o.traverse(x => x.isInstancedMesh && x.dispose()); this.plants = o; this.model.add(o); if (step === 4) tween(.5, q => o.scale.setScalar(.9 + .1 * q), Ease.back); });
  }
  /** Qué acción está lista al tocar el edificio. */
  pending() { const b = this.b; if (!b.level || !b.id) return null; if (b.prod && b.stored >= Math.max(1, Math.min(25, b.cap * .15))) return b.prod; const n = now(); if (this.def.category === 'incubator' && G.view.eggs.some(e => e.incubator === b.id && e.readyAt <= n)) return 'egg'; if (b.breeding && b.breeding.readyAt <= n) return 'egg'; if (b.crop && b.crop.readyAt <= n) return 'food'; return null; }
  update(dt, dist) {
    this.t += dt; const t = this.t; for (const [o, y, k] of this.moving) if (k === 2) o.position.y = y + .14 * Math.sin(t * 1.7); else o.rotation.y = t * (k ? -.5 : .7);
    for (const e of this.eggs.values()) { const r = e.userData.ready <= G.view.now; e.rotation.set(0, t * .4, (r ? .16 : .03) * Math.sin(t * (r ? 14 : 2)) * (r ? Math.max(0, Math.sin(t * 2)) : 1)); }
    if (this.work) this.scan.position.y = .1 + (this.workH - .1) * (.5 - .5 * Math.cos(t * 1.96)); const l = this.lift ? .5 : 0, y = this.root.position.y; if (y !== l) this.root.position.y = Math.abs(l - y) < dt * 4 ? l : y + Math.sign(l - y) * dt * 4; for (const c of this.creatures.values()) c.update(dt, dist);
  }
  dispose() { this.dead = true; for (const c of this.creatures.values()) c.dispose(); this.root.removeFromParent(); this.tag?.remove(); }
}

export class Village {
  constructor(canvas, on) {
    this.canvas = canvas; this.on = on; this.scene = world(); this.isles = new Map(); this.roads = new Map(); this.locks = new Map(); this.grid = { value: 0 }; this.views = new Map(); this.free = new Map(); this.sel = null; this.ghost = null;
    this.cam = new THREE.PerspectiveCamera(38, 1, .5, 700); this.pos = V(15, 0, 17); this.p = this.pos.clone(); this.vel = V(); this.dist = this.d = 30; this.yaw = this.y = Math.PI / 5; this.pitch = .68; this.touch = new Map(); this.keys = new Set();
    this.space = cosmos(this.scene, { center: V(10, 0, -10), inner: 135, outer: 330, count: [120, 200, 280][quality()], ships: 5, dust: 700, below: -14, under: 34 });
    this.mark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), add('#5cf2ff', .5, false)); this.mark.visible = false; this.scene.add(this.mark); this.tags = $('tags'); this.tags.replaceChildren(); this.off = new AbortController(); this.#input(); this.sync();
  }
  // ---- Archipiélago ------------------------------------------------------------------------------------------
  #soil() { setMask(-66, -118, 232, G.view.buildings.filter(b => b.id !== this.ghost?.id).map(b => { const [w, h] = foot(G.c.bd[b.def], b.rotation); return [b.x * 2, b.y * 2, w * 2, h * 2]; })); }
  /** Crea o rehace las islas que hayan cambiado; al abrir una, cae su campo de fuerza y crece el puente. */
  #lands() {
    const all = isles(), first = !this.isles.size, boxes = G.view.buildings.map(b => { const [w, h] = foot(G.c.bd[b.def], b.rotation); return [b.x * 2 - .4, b.y * 2 - .4, (b.x + w) * 2 + .4, (b.y + h) * 2 + .4]; }), busy = (x, z) => boxes.some(q => x > q[0] && z > q[1] && x < q[2] && z < q[3]);
    for (const I of all) {
      let o = this.isles.get(I.id), born = false; if (o && (o.isle.size !== I.size || o.isle.can !== I.can && !I.open)) { o.drop(); o.plants?.removeFromParent(); o = null; this.isles.delete(I.id); } if (!o) { o = island(I, this.grid); this.scene.add(o); this.isles.set(I.id, o); } else if (I.open && !o.isle.open) { born = true; o.open(); o.isle = I; }
      const key = I.open + '/' + I.size + '/' + (I.id === 'home' ? G.view.buildings.length : 0); if (o.key !== key) { o.key = key; const old = o.plants; plantIsle(I, busy).then(p => { if (this.gone || o.gone || o.key !== key) return; old?.removeFromParent(); old?.traverse(x => x.isInstancedMesh && x.dispose()); o.plants = p; this.scene.add(p); }); }
      if (I.id === 'home') continue; const P = parentOf(I, all), rk = [P.size, I.open].join(), b = this.roads.get(I.id); if (b?.key !== rk) { b?.removeFromParent(); const n = bridge(P, I, I.open); n.key = rk; this.scene.add(n); this.roads.set(I.id, n); if (born) n.grow(); }
      if (born && !first) { this.focus(o.center.clone(), 62); burst(o.center.clone().setY(3), LOOKS[I.id].glow, 120, 18, .5, 1.6); ring(this.scene, o.center.clone().setY(.4), LOOKS[I.id].glow, o.radius * 1.2, 1.4); Audio.play('levelup'); }
      let n = this.locks.get(I.id); const lk = I.open ? '' : I.can ? 'can' : 'no'; if (n?.kind !== lk) { n?.remove(); this.locks.delete(I.id); if (lk) { n = el('button.islet' + (I.can ? '.can' : ''), { type: 'button', style: { '--c': LOOKS[I.id].glow }, onclick: () => { Audio.play('tap'); this.on.zone(I.def); } }, icon(I.can ? 'g_star' : 'g_lock', 22), el('b', I.def.name), el('small', I.can ? '¡Lista para abrir!' : `Nivel ${I.def.unlockLevel}`)); n.kind = lk; n.at = o.center.clone().setY(3); this.tags.append(n); this.locks.set(I.id, n); } }
    }
    const x = all.flatMap(I => [I.x, I.x + I.size]), z = all.flatMap(I => [I.z, I.z + I.size]); this.box = [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)]; this.open = all.filter(I => I.open).map(I => [I.x / 2, I.z / 2, I.size / 2]);
  }
  /** Celda más cercana a la pedida dentro de alguna isla abierta. */
  #fit(cx, cy, w, h) { let best, q = 1e9; for (const [x, y, n] of this.open) { const a = clamp(cx, x, x + n - w), b = clamp(cy, y, y + n - h), d = (a - cx) ** 2 + (b - cy) ** 2; if (d < q) { q = d; best = [a, b]; } } return best; }
  sync() {
    const v = G.view, key = v.grid + '/' + v.buildings.length + JSON.stringify(v.zones); if (key !== this.planted) { this.planted = key; this.#lands(); }
    for (const [id, b] of this.views) if (!v.buildings.some(x => x.id === id)) { b.dispose(); this.views.delete(id); }
    for (const b of v.buildings) { let w = this.views.get(b.id); if (!w) this.views.set(b.id, w = new Building(this, b)); else { w.b = b; if (w !== this.ghost) { if (w.x !== b.x || w.y !== b.y || w.rot !== b.rotation) w.place(b.x, b.y, b.rotation); w.refresh(); } } }
    const want = v.creatures.filter(c => !c.habitat && !v.expeditions.some(e => e.team.includes(c.id))).slice(0, 6); for (const [id, c] of this.free) { const w = want.find(x => x.id === id); if (!w || w.stage !== c.stage) { c.dispose(); this.free.delete(id); } }
    const soil = v.buildings.map(b => [b.def, b.x, b.y, b.rotation]).join(); if (soil !== this.soiled) { this.soiled = soil; this.#soil(); }
    const core = [...this.views.values()].find(b => b.def.id === 'core'); for (const c of want) if (!this.free.has(c.id)) { const n = new Creature(c.species, c.stage, c.id), k = this.free.size; n.home.copy(core.root.position).add(V(-3 + k * 1.6, 0, 6.2)); n.home.y = 0; n.root.position.copy(n.home); n.roam = 1.8; this.scene.add(n.root); this.free.set(c.id, n); }
    if (this.sel && !this.views.has(this.sel.id)) this.select(null); for (const w of this.views.values()) this.#tag(w);
  }
  /** Burbuja de recogida o cuenta atrás de obra sobre el edificio. */
  #tag(w) {
    const p = w === this.ghost ? null : w.b.busy > 0 ? 'work' : w.pending(); if (p === w.tagKind) { if (p === 'work') w.tag.textContent = time(w.b.busy - now()); return; } w.tagKind = p; w.tag?.remove(); w.tag = null; if (!p) return;
    w.tag = p === 'work' ? el('div.timer', time(w.b.busy - now())) : el('button.bubble', { type: 'button', title: p === 'egg' ? 'Huevo listo' : 'Recoger', onclick: () => this.on.pick(w) }, icon(p, 26)); this.tags.append(w.tag);
  }
  focus(at, dist, now) { this.pos.copy(at).setY(0); this.dist = dist; if (now) { this.p.copy(this.pos); this.d = dist; } }
  resize(w, h) { this.w = w; this.h = h; this.cam.aspect = w / h; this.cam.fov = w < h ? 50 : 38; this.cam.updateProjectionMatrix(); }

  // ---- Entrada ----------------------------------------------------------------------------------------------
  #ray(x, y) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.cam); return r.ray; }
  ground(x, y) { return this.#ray(x, y).intersectPlane(new THREE.Plane(V(0, 1, 0), 0), V()); }
  #pan(x0, y0, x1, y1) { const a = this.ground(x0, y0), b = this.ground(x1, y1); if (!a || !b) return; const d = a.sub(b); if (d.length() > 30) return; this.pos.add(d); this.p.add(d); this.vel.copy(d).divideScalar(Math.max(.008, this.dt || .016)); this.#limit(); }
  #limit() { const [a, b, c, d] = this.box; this.pos.x = clamp(this.pos.x, a - 4, c + 4); this.pos.z = clamp(this.pos.z, b - 4, d + 4); }
  zoom(k) { this.dist = clamp(this.dist * k, 9, 130); }
  #input() {
    const o = { signal: this.off.signal }, c = this.canvas, T = this.touch; let down, moved, pinch = 0, ang = 0;
    c.addEventListener('pointerdown', e => { c.setPointerCapture?.(e.pointerId); T.set(e.pointerId, [e.clientX, e.clientY, e.button]); if (T.size === 1) { down = [e.clientX, e.clientY]; moved = false; this.vel.set(0, 0, 0); } else { moved = true; pinch = 0; } }, o);
    c.addEventListener('pointermove', e => {
      const q = T.get(e.pointerId); if (!q) { if (this.ghost && e.pointerType === 'mouse') this.#drag(e.clientX, e.clientY); return; } const [x, y, btn] = q;
      if (T.size === 1) {
        if (!moved && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < (e.pointerType === 'mouse' ? 5 : 12)) return; moved = true; T.set(e.pointerId, [e.clientX, e.clientY, btn]);
        if (btn === 2 || btn === 1) { this.yaw -= (e.clientX - x) * .006; this.pitch = clamp(this.pitch + (e.clientY - y) * .004, .22, 1.3); } else if (this.ghost) this.#drag(e.clientX, e.clientY); else this.#pan(x, y, e.clientX, e.clientY);
      } else if (T.size === 2) { T.set(e.pointerId, [e.clientX, e.clientY, btn]); const [a, b] = [...T.values()], len = Math.hypot(b[0] - a[0], b[1] - a[1]), g = Math.atan2(b[1] - a[1], b[0] - a[0]); if (pinch) { this.zoom(pinch / Math.max(1, len)); this.yaw += angDiff(ang, g); } pinch = len; ang = g; }
    }, o);
    const up = e => { const q = T.get(e.pointerId); if (!q) return; const tap = T.size === 1 && !moved && e.type === 'pointerup' && q[2] === 0; T.delete(e.pointerId); pinch = 0; if (tap) this.tap(e.clientX, e.clientY); }; c.addEventListener('pointerup', up, o); c.addEventListener('pointercancel', up, o);
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY > 0 ? 1.1 : .9); }, { ...o, passive: false }); c.addEventListener('contextmenu', e => e.preventDefault(), o);
    addEventListener('keydown', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) this.keys.add(e.code); if (e.code === 'KeyR' && this.ghost) this.rotate(); }, o); addEventListener('keyup', e => this.keys.delete(e.code), o); addEventListener('blur', () => { this.keys.clear(); T.clear(); }, o);
  }
  tap(x, y) {
    if (this.ghost) { this.#drag(x, y); return; } const r = this.#ray(x, y);
    for (const c of [...this.free.values(), ...[...this.views.values()].flatMap(b => [...b.creatures.values()])]) if (r.distanceToPoint(c.world(.5)) < c.height * .42) { c.greet(this.cam); Audio.play('tap'); return; }
    const near = []; for (const b of this.views.values()) { const [w, h] = b.size, p = b.root.position, q = r.intersectBox(new THREE.Box3(V(p.x - w / 2, 0, p.z - h / 2), V(p.x + w / 2, b.b.level ? b.height : 1.5, p.z + h / 2)), V()); if (q) near.push([q.distanceTo(r.origin), b]); }
    // Primero cuenta la forma visible: un árbol alto de delante no debe robar el toque a lo que se ve detrás
    near.sort((a, b) => a[0] - b[0]); const rc = new THREE.Raycaster(r.origin, r.direction); let hit = near[0]?.[1], best = 1e9; if (near.length > 1) for (const [, b] of near) { const h = b.b.level && b.model ? rc.intersectObject(b.model, true)[0] : null; if (h && h.distance < best) { best = h.distance; hit = b; } }
    if (hit) return this.on.pick(hit); const g = r.intersectPlane(new THREE.Plane(V(0, 1, 0), 0), V()); for (const o of this.isles.values()) if (g && !o.isle.open && g.distanceTo(o.center) < o.radius * 1.1) return this.on.zone(o.isle.def); { this.select(null); this.on.none(); }
  }
  select(b) { if (this.ghost) return; this.sel = b; this.mark.visible = !!b; if (b) this.#foot(b, '#5cf2ff'); }
  #foot(b, c) { const [w, h] = b.size; this.mark.scale.set(w, 1, h); this.mark.position.set(b.root.position.x, .05, b.root.position.z); this.mark.material.color.set(c); this.mark.visible = true; }

  // ---- Construcción -------------------------------------------------------------------------------------------
  get placing() { return !!this.ghost; }
  begin(def) {
    this.cancel(); const d = G.c.bd[def], at = this.ground(this.w / 2, this.h / 2) ?? V(16, 0, 16), cx = Math.floor(at.x / 2 - d.size[0] / 2), cy = Math.floor(at.z / 2 - d.size[1] / 2); let best = this.#fit(cx, cy, ...d.size), q = 1e9;
    const cells = []; for (const [ox, oy, n] of this.open) for (let y = oy; y <= oy + n - d.size[1]; y++) for (let x = ox; x <= ox + n - d.size[0]; x++) cells.push([(x - cx) ** 2 + (y - cy) ** 2, x, y]); cells.sort((a, b) => a[0] - b[0]); for (const [w, x, y] of cells) if (ask('Village.CanPlace', def, x, y, 0).ok) { q = w; best = [x, y]; break; }
    this.isNew = true; this.ghost = new Building(this, { id: 0, def, level: 1, x: best[0], y: best[1], rotation: 0, busy: 0, stored: 0 }); this.#enter(...best, 0);
  }
  move(b) { this.cancel(); this.isNew = false; this.ghost = b; this.#tag(b); this.#enter(b.x, b.y, b.rot); }
  #enter(x, y, rot) { this.sel = null; this.ghost.lift = true; this.grid.value = 1; this.cell = [x, y, rot]; this.#ghost(); this.on.mode(); }
  #drag(x, y) { const g = this.ground(x, y); if (!g) return; const [w, h] = foot(this.ghost.def, this.cell[2]), [cx, cy] = this.#fit(Math.round(g.x / 2 - w / 2), Math.round(g.z / 2 - h / 2), w, h); if (cx !== this.cell[0] || cy !== this.cell[1]) { this.cell[0] = cx; this.cell[1] = cy; this.#ghost(); } }
  rotate() { this.cell[2] = (this.cell[2] + 1) % 4; const [w, h] = foot(this.ghost.def, this.cell[2]), [x, y] = this.#fit(this.cell[0], this.cell[1], w, h); this.cell[0] = x; this.cell[1] = y; this.#ghost(); }
  #ghost() { const g = this.ghost; g.place(...this.cell); this.valid = ask('Village.CanPlace', g.def.id, ...this.cell, this.isNew ? 0 : g.id).ok; this.#foot(g, this.valid ? '#6fd84e' : '#ff4d6d'); this.on.ghost(this.valid); }
  confirm() {
    const g = this.ghost; if (!g) return false; const r = this.isNew ? act('Village.Build', g.def.id, ...this.cell) : act('Village.Move', g.id, ...this.cell); if (!r.ok) { error(r.error); return false; }
    const at = g.root.position.clone().setY(.3); this.#leave(); ring(this.scene, at, '#5cf2ff', 3.5); burst(at, '#d5daea', 20, 3); Audio.play('build'); return true;
  }
  cancel() { if (this.ghost) this.#leave(); }
  #leave() { const g = this.ghost; this.ghost = null; if (this.isNew) g.dispose(); else { g.lift = false; g.place(g.b.x, g.b.y, g.b.rotation); } this.mark.visible = false; this.grid.value = 0; this.sync(); this.on.mode(); }

  update(dt) {
    this.dt = dt; const K = this.keys, on = (...k) => k.some(x => K.has(x)) ? 1 : 0; const x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), z = on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp'); if (x || z) this.pos.add(V(x, 0, z).applyAxisAngle(V(0, 1, 0), this.yaw).multiplyScalar(dt * this.dist * .7)); this.yaw += dt * 1.6 * (on('KeyQ') - on('KeyE'));
    if (!this.touch.size) { if (this.vel.lengthSq() > .1) { this.pos.addScaledVector(this.vel, dt); this.vel.multiplyScalar(Math.max(0, 1 - dt * 6)); } else this.vel.set(0, 0, 0); } this.#limit();
    const k = 1 - Math.exp(-dt * 10); this.p.lerp(this.pos, k); this.d = lerp(this.d, this.dist, k); this.y += angDiff(this.y, this.yaw) * k; const c = Math.cos(this.pitch); this.cam.position.set(this.p.x + Math.sin(this.y) * c * this.d, Math.sin(this.pitch) * this.d, this.p.z + Math.cos(this.y) * c * this.d); this.cam.lookAt(this.p.x, .8, this.p.z); this.cam.updateMatrixWorld();
    this.space(dt); for (const o of this.isles.values()) { o.step(dt); o.lawn?.userData.thin(this.cam.position); } this.scene.userData.focus(this.p, clamp(this.d * .85, 14, 60)); const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse)), s = new THREE.Sphere();
    const see = (o, r) => { s.center.copy(o.position); s.radius = r; return o.visible = fr.intersectsSphere(s); };
    for (const b of this.views.values()) { const v = see(b.root, 9); if (v) b.update(dt, this.d); if (b.tag) this.#pin(b.tag, V(b.root.position.x, (b.b.level ? b.height : 2.4) + 1.1, b.root.position.z), v); } if (this.isNew && this.ghost) this.ghost.update(dt, this.d); for (const c of this.free.values()) if (see(c.root, 4)) c.update(dt, this.d); for (const n of this.locks.values()) { const [x, y] = this.screen(n.at), hud = y < 120 || x < 320 && y < 300 && innerWidth > 760 || y < 250 && innerWidth <= 760 || y > innerHeight - 90; this.#pin(n, n.at, !hud && fr.containsPoint(n.at)); } if (this.sel && this.mark.visible) this.mark.material.opacity = .38 + .12 * Math.sin(TIME.value * 4);
  }
  screen(p) { const q = p.clone().project(this.cam); return [(q.x + 1) / 2 * this.w, (1 - q.y) / 2 * this.h]; }
  #pin(n, p, v) { const [x, y] = this.screen(p); n.style.display = v ? '' : 'none'; n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
  dispose() { this.off.abort(); this.gone = true; for (const b of this.views.values()) b.dispose(); for (const c of this.free.values()) c.dispose(); this.tags.replaceChildren(); dispose(this.scene); }
}
