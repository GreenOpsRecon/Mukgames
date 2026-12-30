// ZoneLevel: nivel procedural temático (Industrial, Jardines, Orbital, Núcleo y Arena de Simulación).
// Se genera a partir de una "receta" de celdas (plaza, fight, hazard, gap, tower, arena) a lo largo de -Z.
import * as THREE from 'three';
import { LevelManager } from './LevelManager.js';
import { createSky } from './Sky.js';
import { Box, MovingPlatform } from './Physics.js';
import { toonMat, neonMat, mk } from '../render/Toon.js';
import { ASSETS } from '../render/Assets.js';
import { ZONES, BOSS_BY_WAVE } from './Zones.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

export class ZoneLevel extends LevelManager {
  constructor(game, zone) {
    super(game); this.zone = zone; this.zoneId = zone.id; this.theme = zone.theme; this.r = rng(zone.order * 7919 + 13); this.acc = zone.theme.acc;
    this.nodes = []; this.cores = []; this.shards = []; this.chests = []; this.hazards = []; this.pads = []; this.spawnList = []; this.hackables = []; this.cellList = [];
    this.gateOpen = false; this.bossDone = false; this.bossStarted = false; this.spawn = V(0, 0.2, 0); this.checkpoint = this.spawn.clone(); this.wave = 0; this.waveT = 4; this.best = 0;
  }
  // ============================================================ MATERIALES / HELPERS
  _mat(kind, tint, o = {}) {
    const T = this.theme, key = kind + (tint ?? ''); this._mc = this._mc || {}; if (this._mc[key]) return this._mc[key];
    const spec = kind === 'ground' ? T.ground : T.wall, tex = ASSETS.tex[spec.tex], texN = ASSETS.tex[spec.tex + 'N'];
    const m = toonMat({ color: tint ?? spec.tint, map: tex || null, rim: this.acc[0], rimStrength: 0.3, emissive: o.emissive ?? 0x000000, ei: o.ei ?? 1 }); if (texN) { m.normalMap = texN; m.normalScale.set(0.8, 0.8); } return (this._mc[key] = m);
  }
  _acc(i = 0) { return this.acc[i % this.acc.length]; }
  /** Caja grande con textura del tema + colisión + minimapa. */
  _big(x0, x1, z0, z1, y0, y1, mat, o = {}) {
    const w = x1 - x0, d = z1 - z0, h = y1 - y0; const m = mk(this.kit._uvBox(w, h, d, o.tile ?? 7), mat, { outline: o.outline ?? 0 }); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = true; m.receiveShadow = true; this.root.add(m);
    const b = this.kit.W.add(new Box(V(x0, y0, z0), V(x1, y1, z1), { name: o.name || 'mass', climb: o.climb })); b.mesh = m; if (o.mini !== false) this.kit.minimap.push({ x0, x1, z0, z1, h: y1, kind: 'b' }); return m;
  }
  _lane(cx, z0, z1, w, color) { this.kit.neonBox(cx, 0.03, (z0 + z1) / 2, w, 0.03, Math.abs(z1 - z0), color); }
  _spawn(type, x, y, z) { this.spawnList.push([type, x, y, z]); }
  _pickType() { const pool = this.zone.pool, tot = pool.reduce((a, b) => a + b[1], 0); let k = this.r() * tot; for (const [t, w] of pool) { k -= w; if (k <= 0) return t; } return pool[0][0]; }
  /** Grupo de enemigos repartido por la celda; los voladores aparecen en el aire. */
  _pack(z0, z1, n, spread = 14, yAdd = 0) {
    for (let i = 0; i < n; i++) {
      const t = this._pickType(), x = (this.r() - 0.5) * spread * 2, z = z0 + (z1 - z0) * (0.15 + this.r() * 0.75), fly = t === 'drone' || t === 'bomber';
      this._spawn(t, x, (fly ? 4 : 0) + yAdd, z);
    }
  }
  // ============================================================ CONSTRUCCIÓN
  build() {
    const g = this.game, T = this.theme; this.sky = createSky(T.sky); g.render.scene.add(this.sky); g.render.setTheme(T);
    const gm = toonMat({ color: T.ground.tint, map: ASSETS.tex[T.ground.tex] || null, rim: this._acc(0), rimStrength: 0.15, emissive: 0x000000 }); if (ASSETS.tex[T.ground.tex + 'N']) { gm.normalMap = ASSETS.tex[T.ground.tex + 'N']; gm.normalScale.set(1, 1); } this.kit.cache.ground = gm;
    if (this.zone.mode === 'survival') this._buildSurvival(); else this._layout();
    this.kit.finalizeNeon(); this._backdrop(); this._nodes(); this._pickups(); this._chests(); this._spawnEnemies();
    this.setLightsEnabled(g.settings.q.shadows);
  }
  _layout() {
    const rec = this.zone.recipe, d = this.zone.diff; let z = 12, towerIdx = 0, fightIdx = 0, shardIdx = 0; const lens = { plaza: 46, fight: 52, hazard: 46, gap: 36, tower: 42 };
    rec.forEach((kind, i) => {
      const len = kind === 'arena' ? 110 : lens[kind], z0 = z, z1 = z - len, mid = (z0 + z1) / 2; this.cellList.push({ kind, z0, z1 });
      const hw = kind === 'gap' ? 14 : kind === 'arena' ? 36 : kind === 'plaza' ? 22 : 19;
      if (kind !== 'gap') { if (kind === 'arena') { this.kit.ground(-12, 12, z0, z0 - 30); this.kit.ground(-36, 36, z0 - 30, z1); } else this.kit.ground(-hw, hw, z1, z0); }
      else { this.kit.ground(-hw, hw, z0, z0 - 2.5); this.kit.ground(-hw, hw, z1 + 2.5, z1); }
      this.kit.wall(-hw - 1, -hw, z1, z0); this.kit.wall(hw, hw + 1, z1, z0);
      if (kind === 'arena') { this._sides(z0, z0 - 30, 12, kind); this._sides(z0 - 30, z1, 36, kind); } else this._sides(z0, z1, hw, kind);
      if (kind === 'plaza') this._plaza(z0, z1);
      else if (kind === 'fight') this._fight(z0, z1, d, fightIdx++);
      else if (kind === 'hazard') this._hazardCell(z0, z1, d);
      else if (kind === 'gap') this._gap(z0, z1, d, i);
      else if (kind === 'tower') this._tower(z0, z1, d, towerIdx++);
      else if (kind === 'arena') this._arenaCell(z0, z1);
      // fragmentos
      if (kind !== 'arena' && kind !== 'gap') this.shards.push(V((this.r() - 0.5) * hw, 1.2, mid + (this.r() - 0.5) * 12));
      z = z1;
    });
    this.zEnd = z; this.bounds = { x0: -40, x1: 40, z0: z - 6, z1: 18 }; this.mapScale = 2;
    // nodos de respaldo: plaza, mitad y antes del arena
    const mids = this.cellList; this.nodes.push(V(0, 0, mids[0].z0 - 8)); const m = mids[Math.floor(mids.length / 2)]; this.nodes.push(V(0, 0, m.z0 - 6)); const a = mids[mids.length - 1]; this.nodes.push(V(8, 0, a.z0 - 4));
  }
  // ---------- lados / decoración masiva por tema ----------
  _sides(z0, z1, hw, kind) {
    const T = this.theme, wm = this._mat('wall'), r = this.r; const dec = T.decor; const mid = (z0 + z1) / 2;
    for (const s of [-1, 1]) {
      if (dec === 'orbital') { // costillas de estación y paneles en el vacío
        for (let z = z0 - 4; z > z1 + 3; z -= 11) { const h = 10 + r() * 22; this._big(s > 0 ? hw + 0.5 : -hw - 3.5, s > 0 ? hw + 3.5 : -hw - 0.5, z - 2, z + 2, -30, h, wm, { mini: false }); this.kit.neonBox(s * (hw + 0.45), h * 0.5, z, 0.12, h, 0.2, this._acc(1)); }
        this.kit.neonBox(s * (hw + 0.3), 0.8, mid, 0.15, 0.15, z0 - z1, this._acc(0));
      } else if (dec === 'garden') { // troncos gigantes + copas luminosas
        for (let z = z0 - 6; z > z1 + 4; z -= 16 + r() * 6) { const R = 2.4 + r() * 2.2, H = 30 + r() * 30, x = s * (hw + R + 1 + r() * 4); const tr = mk(new THREE.CylinderGeometry(R * 0.75, R, H, 10), this._mat('wall', 0x2a6a4a), { outline: 0.02 }); tr.position.set(x, H / 2 - 3, z); this.root.add(tr);
          this.kit.W.add(new Box(V(x - R * 0.9, -3, z - R * 0.9), V(x + R * 0.9, H - 3, z + R * 0.9), { name: 'trunk' })); const cn = new THREE.Mesh(new THREE.IcosahedronGeometry(R * 3.2, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(this._acc(Math.floor(r() * 2))).multiplyScalar(0.55), transparent: true, opacity: 0.85, fog: true })); cn.position.set(x, H - 3, z); this.root.add(cn); }
        this._big(s > 0 ? hw + 12 : -hw - 14, s > 0 ? hw + 14 : -hw - 12, z1, z0, -4, 40, wm, { mini: false });
      } else { // industrial / núcleo: fábricas y racks
        for (let z = z0; z > z1 + 6; ) { const l = 12 + r() * 14, h = dec === 'core' ? 18 + r() * 26 : 12 + r() * 24; const zz = Math.max(z - l, z1); const x0 = s > 0 ? hw + 0.5 : -hw - 14 - r() * 3, x1 = s > 0 ? hw + 14 + r() * 3 : -hw - 0.5; this._big(x0, x1, zz, z, -4, h, wm, { outline: 0 }); this.kit.neonBox(s > 0 ? hw + 0.55 : -hw - 0.55, h * (0.4 + r() * 0.5), (z + zz) / 2, 0.1, 0.3, l * 0.8, this._acc(Math.floor(r() * 3)));
          if (dec === 'industrial' && r() < 0.5) { const ch = mk(new THREE.CylinderGeometry(1.2, 1.6, 18, 10), this._mat('wall', 0x5a3a2a), { outline: 0.02 }); ch.position.set((x0 + x1) / 2, h + 7, (z + zz) / 2); this.root.add(ch); this.kit.neonBox(ch.position.x, h + 16.5, ch.position.z, 3.4, 0.2, 3.4, 0xff4a1a); }
          if (dec === 'core' && r() < 0.6) this.kit.neonBox((x0 + x1) / 2, h + 0.2, (z + zz) / 2, (x1 - x0) * 0.7, 0.2, l * 0.7, this._acc(0)); z = zz - 1.5; }
        if (dec === 'industrial') { const pipe = mk(new THREE.CylinderGeometry(0.45, 0.45, z0 - z1, 8), this._mat('wall', 0x7a5a3a), { outline: 0.01 }); pipe.rotation.x = Math.PI / 2; pipe.position.set(s * (hw + 0.6), 5.5, mid); this.root.add(pipe); }
      }
    }
  }
  _cover(x, z, kind = 0) {
    const T = this.theme, k = this.kit; const pick = Math.floor(this.r() * 3);
    if ((T.decor === 'industrial' || T.decor === 'core') && ASSETS.props.concrete_road_barrier && pick === 0) k.prop('concrete_road_barrier', x, z, { rot: this.r() * 3.14, solid: true, tint: T.decor === 'core' ? 0xaa6a7a : 0xb09a80 });
    else if (T.decor === 'industrial' && pick === 1) { const c = [0x8a4a1a, 0x1a5a7a, 0x7a2a2a][Math.floor(this.r() * 3)]; k.solid(x, 1.3, z, 6, 2.6, 2.4, toonMat({ color: c, map: ASSETS.tex.metal || null, rim: this._acc(0), rimStrength: 0.4 }), { outline: 0.03 }); k.neonBox(x, 2.62, z, 5.6, 0.08, 0.1, this._acc(0)); }
    else if (T.decor === 'garden' && pick < 2) { const R = 1.1 + this.r() * 0.8; const rock = mk(new THREE.DodecahedronGeometry(R, 0), this._mat('wall', 0x4a8a6a), { outline: 0.03 }); rock.position.set(x, R * 0.8, z); rock.rotation.y = this.r() * 6; this.root.add(rock); k.W.add(new Box(V(x - R * 0.8, 0, z - R * 0.8), V(x + R * 0.8, R * 1.5, z + R * 0.8), { name: 'rock' })); }
    else { const w = 2 + this.r() * 2.5; k.solid(x, 1.1, z, w, 2.2, w, this._mat('wall', T.decor === 'orbital' ? 0x6a7ab8 : 0x5a2a40), { outline: 0.03 }); k.neonBox(x, 2.25, z, w * 0.9, 0.08, w * 0.9, this._acc(1)); }
  }
  // ---------- celdas ----------
  _plaza(z0, z1) {
    const k = this.kit, c = this._acc(0); this.spawn = V(0, 0.2, z0 - 6); this.checkpoint = this.spawn.clone();
    k.neonBox(0, 0.04, z0 - 6, 14, 0.03, 0.2, c); k.neonBox(0, 0.04, z0 - 6, 0.2, 0.03, 14, c);
    const ring = mk(new THREE.TorusGeometry(4.5, 0.08, 8, 48), neonMat(c, 2.4), { outline: 0 }); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.08, z0 - 6); this.root.add(ring);
    for (const x of [-12, 12]) for (const z of [z0 - 4, z0 - 18, z0 - 32]) k.lamp(x, z, this._acc(1));
    // terminal tienda holográfica
    const tp = V(-8, 0, z0 - 12), grp = new THREE.Group(); grp.position.copy(tp); const b = mk(new THREE.BoxGeometry(1.2, 1.5, 0.8), toonMat({ color: 0x1c1c40, rim: this._acc(0), rimStrength: 0.8 }), { outline: 0.03 }); b.position.y = 0.75; const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), neonMat(this._acc(0), 1.6)); sc.position.set(0, 1.1, 0.41); grp.add(b, sc); this.root.add(grp);
    this.interact.push({ id: 'shop', pos: tp, radius: 3, label: () => 'Tienda holográfica (Dex)', enabled: () => true, act: () => this.game.ui.openShop() });
    this.light(0, 5, z0 - 6, c, 22, 1.2);
    for (let i = 0; i < 4; i++) this._cover((i < 2 ? -1 : 1) * (13 + this.r() * 4), z0 - 24 - this.r() * 12);
  }
  _fight(z0, z1, d, idx) {
    const n = 2 + Math.floor(d * 1.1) + Math.floor(this.r() * 2); const mid = (z0 + z1) / 2;
    this._lane(0, z0, z1, 0.25, this._acc(0)); this._lane(-9, z0, z1, 0.1, this._acc(1)); this._lane(9, z0, z1, 0.1, this._acc(1));
    for (let i = 0; i < 6; i++) this._cover((this.r() - 0.5) * 28, z0 - 6 - i * 7.5 - this.r() * 2);
    this._pack(z0 - 8, z1 + 6, n);
    if (this.theme.decor === 'garden') for (let i = 0; i < 2; i++) { const px = (i ? 1 : -1) * (6 + this.r() * 6), pz = z0 - 14 - i * 20, R = 1.6; const stem = mk(new THREE.CylinderGeometry(0.5, 0.7, 1.2, 10), this._mat('wall', 0x6a4a3a), { outline: 0.02 }); stem.position.set(px, 0.6, pz); const cap = new THREE.Mesh(new THREE.SphereGeometry(R, 14, 8, 0, 6.283, 0, 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(this._acc(1)).multiplyScalar(1.3) })); cap.position.set(px, 1.1, pz); this.root.add(stem, cap); this.pads.push({ x: px, z: pz, y: 0, r: 1.8 }); if (this.shards.length < 12) this.shards.push(V(px, 10.5, pz)); }
    if (idx === 1 || idx === 3) this.chests.push({ id: 'c' + this.chests.length, pos: V((idx % 2 ? 1 : -1) * 16.4, 0, mid), rewards: { credits: 120 + 60 * this.zone.order, items: { medkit: 1, cell: 1 }, text: `${120 + 60 * this.zone.order} créditos + Kit Médico + Célula` } });
  }
  _hazardCell(z0, z1, d) {
    const T = this.theme, col = T.hazardColor; this._lane(0, z0, z1, 0.2, col);
    for (let i = 0; i < 4; i++) { const z = z0 - 8 - i * 9;
      if (T.hazard === 'jet') for (const x of [-9, 0, 9]) this._jet(x + (i % 2 ? 4.5 : 0) * (x === 9 ? -1 : 1) * 0, z, (i + (x > 0 ? 1 : 0)) * 0.9, col);
      else { const x = i % 2 ? -4 : 4; this._sweeper(x, z - 2, i * 1.3, col, i % 2 ? 1 : -1); }
    }
    for (let i = 0; i < 3; i++) this._cover((i - 1) * 12, z0 - 40 + (this.r() - 0.5) * 3);
    this._pack(z1 + 12, z1 + 2, 2 + Math.floor(d), 12);
    this._spawn(['turret', 'sniper'][Math.floor(this.r() * 2)], -14, 0, z1 + 6); this._spawn('turret', 14, 0, z1 + 6);
  }
  _jet(x, z, ph, col) {
    const flame = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.5, 7, 12, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.8), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); flame.position.set(x, 3.5, z); flame.scale.y = 0.02; this.root.add(flame);
    const ring = mk(new THREE.TorusGeometry(1.7, 0.1, 6, 24), neonMat(col, 2), { outline: 0 }); ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.07, z); this.root.add(ring);
    this.hazards.push({ type: 'jet', x, z, r: 1.9, ph, period: 3.6, on: 1.2, flame, ring, cd: 0, t: 0, col });
  }
  _sweeper(x, z, ph, col, dir) {
    const post = mk(new THREE.CylinderGeometry(0.6, 0.8, 1.4, 10), toonMat({ color: 0x20204a, rim: col, rimStrength: 0.8 }), { outline: 0.03 }); post.position.set(x, 0.7, z); this.root.add(post);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(15, 0.35, 0.35), neonMat(col, 2.6)); bar.position.set(x, 1.0, z); this.root.add(bar);
    this.hazards.push({ type: 'sweeper', x, z, L: 7.5, ang: ph, speed: 1.1 * dir, bar, cd: 0 });
  }
  _gap(z0, z1, d, ci) {
    const k = this.kit, n = 4 + Math.floor(d / 2), span = (z0 - 2.5) - (z1 + 2.5), step = span / n; const mat = this._mat('wall', this.theme.decor === 'garden' ? 0x3a8a6a : this.theme.decor === 'orbital' ? 0x8a9ad0 : 0x7a5a4a);
    for (let i = 0; i < n; i++) {
      const z = z0 - 2.5 - step * (i + 0.5), x = (i % 2 ? 1 : -1) * (3 + this.r() * 4), moving = i % 3 === 1;
      if (moving) { const m = mk(new THREE.BoxGeometry(5, 0.8, 5), mat, { outline: 0.03 }); this.root.add(m); const a = V(x - 5, 0 + (i % 2) * 0.6, z), b = V(x + 5, 0 + (i % 2) * 0.6, z); const pl = new MovingPlatform(this.kit.W, m, V(5, 0.8, 5), a, b, { speed: 3.2, wait: 0.4, phase: this.r() }); this.platforms.push(pl); }
      else { k.solid(x, -0.4 + (i % 2) * 0.5, z, 5.4, 0.8, 5.4, mat, { outline: 0.03, mini: true }); k.neonBox(x, 0.03 + (i % 2) * 0.5, z, 5.0, 0.05, 5.0, this._acc(1)); }
      if (i % 2 === 0) this.shards.length < 12 && this.shards.push(V(x, 1.6, z));
    }
    this.kit.neonBox(0, -8, (z0 + z1) / 2, 28, 0.1, span, this._acc(2));
    this._spawn('drone', -6, 6, (z0 + z1) / 2 - 4); this._spawn(this.theme.decor === 'orbital' ? 'sniper' : 'bomber', 8, 6, (z0 + z1) / 2 + 4);
    // plataformas francotirador a los lados
    if (this.theme.decor === 'orbital') this._spawn('sniper', -8, 0, z1 - 6);
  }
  _tower(z0, z1, d, idx) {
    const k = this.kit, mid = (z0 + z1) / 2, mat = this._mat('wall', this.theme.decor === 'garden' ? 0x3a8a6a : this.theme.decor === 'orbital' ? 0x8a9ad0 : 0x7a4a5a); const steps = 6, H = 1.9;
    this._lane(0, z0, z1, 0.2, this._acc(0));
    for (let i = 0; i < steps; i++) { const x = (i % 2 ? 1 : -1) * 9, z = z0 - 6 - i * 4.6, y = (i + 1) * H; k.solid(x, y - 0.4, z, 5.4, 0.8, 5.4, mat, { outline: 0.03 }); k.neonBox(x, y, z, 5.0, 0.05, 5.0, this._acc(i)); if (i % 2 === 1) this.shards.length < 12 && this.shards.push(V(x, y + 1.1, z)); }
    const ty = steps * H + 1.9, tz = z0 - 6 - steps * 4.6 - 1; k.solid(0, ty - 0.4, tz, 8, 0.8, 8, mat, { outline: 0.03 }); k.neonBox(0, ty, tz, 7.6, 0.06, 7.6, this._acc(0));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 40, 14, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe45e).multiplyScalar(1.4), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(0, ty + 20, tz); this.root.add(beam);
    this.cores.push(V(0, ty + 1.3, tz)); this.light(0, ty + 3, tz, 0xffe45e, 16, 0.9);
    for (let i = 0; i < 1 + Math.floor(d * 0.9); i++) { const t = this._pickType(), fly = t === 'drone' || t === 'bomber'; this._spawn(t, (this.r() < 0.5 ? -1 : 1) * (14 + this.r() * 3), fly ? 4 : 0, z0 - 6 - this.r() * (z0 - z1 - 12)); }
    if (d > 2.4) this._spawn('sniper', 0, ty, tz - 2.5);
  }
  _arenaCell(z0, z1) {
    const k = this.kit, c = this._acc(0), gz = z0 - 30, cz = (gz + z1) / 2; const wm = this._mat('wall');
    // pasillo de acceso + compuerta
    this.kit.wall(-13, -12, gz, z0); this.kit.wall(12, 13, gz, z0); this._lane(0, z0, gz, 0.4, c);
    const gate = mk(new THREE.BoxGeometry(24, 10, 1.2), toonMat({ color: 0x20204a, emissive: 0x801020, ei: 1.1, rim: 0xff3b4a }), { outline: 0.03 }); gate.position.set(0, 5, gz - 0.2); this.root.add(gate);
    this.gate = { mesh: gate, box: this.kit.W.add(new Box(V(-12, 0, gz - 0.8), V(12, 10, gz + 0.4), { kind: 'gate' })), open: 0 };
    // terminal
    const tp = V(-8, 0, gz + 4), grp = new THREE.Group(); grp.position.copy(tp); const b = mk(new THREE.BoxGeometry(1.2, 1.5, 0.8), toonMat({ color: 0x1c1c40, rim: 0xff3b4a, rimStrength: 0.9 }), { outline: 0.03 }); b.position.y = 0.75; const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), neonMat(0xff3b4a, 1.8)); sc.position.set(0, 1.1, 0.41); grp.add(b, sc); this.root.add(grp);
    this.interact.push({ id: 'tgate', pos: tp, radius: 3.4, label: () => (this.gateOpen ? 'Terminal de compuerta (activa)' : `Terminal de la compuerta — relés ${this.game.inventory.count('core')}/3`), enabled: () => true, act: () => this.tryOpenGate() });
    this.hackables.push({ id: 'gate', pos: V(tp.x, 1.2, tp.z) }); this.gatePos = V(tp.x, 0, tp.z);
    // arena
    this.arena = { x: 0, z: cz, r: 30 }; this.arenaStartZ = gz - 6;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(26, 0.12, 6, 96), neonMat(0xff3b4a, 2.6)); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.08, cz); this.root.add(ring); this.arenaRing = ring;
    this.kit.wall(-37, -36, z1, gz); this.kit.wall(36, 37, z1, gz); this.kit.wall(-36, 36, z1 - 1, z1);
    for (const [px, pz] of [[-17, cz + 14], [17, cz + 14], [-17, cz - 14], [17, cz - 14]]) { k.solid(px, 2.5, pz, 3, 5, 3, wm, { outline: 0.03 }); k.neonBox(px, 5.05, pz, 2.8, 0.1, 2.8, this._acc(1)); }
    this.nodes.push(V(0, 0, gz + 8)); this.light(0, 8, cz, 0xff3b4a, 40, 1.0);
    this.backGate = { box: this.kit.W.add(new Box(V(-12, 0, gz - 2.6), V(12, 10, gz - 1.4), { kind: 'gate' })), mesh: null, closed: false }; this.backGate.box.enabled = false;
    const bg = mk(new THREE.BoxGeometry(24, 10, 1.2), toonMat({ color: 0x20204a, emissive: 0x801020, ei: 1.1, rim: 0xff3b4a }), { outline: 0.03 }); bg.position.set(0, -5, gz - 2); this.root.add(bg); this.backGate.mesh = bg;
    const v = this.zone.boss; this.boss = null; this.bossVariant = v; this.bossPos = V(0, 0, cz - 8);
  }
  _buildSurvival() {
    const k = this.kit, wm = this._mat('wall'); k.ground(-40, 40, -40, 40); k.wall(-41, -40, -40, 40); k.wall(40, 41, -40, 40); k.wall(-40, 40, 40, 41); k.wall(-40, 40, -41, -40);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, x = Math.cos(a) * 44, z = Math.sin(a) * 44; this._big(x - 4, x + 4, z - 4, z + 4, -4, 14 + (i % 4) * 8, wm, { mini: false }); k.neonBox(x, 16, z, 7, 0.2, 7, this._acc(i)); }
    const ring = mk(new THREE.TorusGeometry(30, 0.15, 6, 96), neonMat(this._acc(0), 2.6), { outline: 0 }); ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; this.root.add(ring); const r2 = mk(new THREE.TorusGeometry(12, 0.1, 6, 64), neonMat(this._acc(1), 2.2), { outline: 0 }); r2.rotation.x = Math.PI / 2; r2.position.y = 0.08; this.root.add(r2);
    for (const [px, pz] of [[-16, -16], [16, -16], [-16, 16], [16, 16], [0, -22], [0, 22], [-24, 0], [24, 0]]) { k.solid(px, 1.6, pz, 3.4, 3.2, 3.4, wm, { outline: 0.03 }); k.neonBox(px, 3.25, pz, 3.2, 0.1, 3.2, this._acc(1)); }
    this.spawn = V(0, 0.2, 26); this.checkpoint = this.spawn.clone(); this.nodes.push(V(0, 0, 0)); this.arena = { x: 0, z: 0, r: 34 }; this.bounds = { x0: -48, x1: 48, z0: -48, z1: 48 }; this.mapScale = 3.5; this.light(0, 10, 0, this._acc(0), 50, 1.0);
    try { this.best = +localStorage.getItem('neon-genesis.arenaBest') || 0; } catch (e) { /* */ }
  }
  // ---------- horizonte ----------
  _backdrop() {
    const T = this.theme, n = 160, geo = new THREE.BoxGeometry(1, 1, 1); const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }), n); const m4 = new THREE.Matrix4(), col = new THREE.Color(); const zc = (this.zEnd ?? -40) / 2; let k = 0;
    for (let i = 0; i < n * 3 && k < n; i++) {
      const px = (this.r() - 0.5) * 700, pz = zc + (this.r() - 0.5) * (Math.abs(this.zEnd ?? 80) + 500); if (Math.abs(px) < 70) continue;
      const w = 14 + this.r() * 30, h = T.decor === 'orbital' ? 20 + this.r() * 60 : 40 + this.r() * 160, y = T.decor === 'orbital' ? -60 + this.r() * 120 : h / 2 - 10;
      m4.compose(V(px, y, pz), new THREE.Quaternion(), V(w, h, w)); im.setMatrixAt(k, m4); col.setHex(this._acc(k)).multiplyScalar(0.12 + this.r() * 0.22); im.setColorAt(k, col); k++;
    }
    im.count = k; im.frustumCulled = false; this.root.add(im);
  }
  // ============================================================ ENEMIGOS
  _spawnEnemies() {
    const g = this.game, hp = this.zone.hpMul || 1; this.spawnList.forEach((s, i) => { if (this.killed.has(i)) return; const e = g.enemies.spawn(s[0], V(s[1], s[2], s[3]), { hpMul: hp }); e.spawnIdx = i; e.home.copy(e.pos); });
    if (this.zone.boss) { this.boss = g.enemies.spawn('boss', this.bossPos.clone(), { arena: this.arena, yaw: 0, variant: this.zone.boss, hpMul: 1 }); this.boss.yaw = 0; if (this.bossDone) { this.boss.dispose?.(); g.enemies.list = g.enemies.list.filter((e) => e !== this.boss); } }
  }
  // ============================================================ ACTUALIZACIÓN
  update(dt) {
    const g = this.game, p = g.player; this.t += dt; this.sky.position.copy(g.render.camera.position); this.sky.material.uniforms.uTime.value = this.t;
    this.kit.update(dt, this.t); for (const a of this.animated) a(dt, this.t); for (const pl of this.platforms) pl.update(dt);
    if (g.state === 'playing') this._hazards(dt); this._gatesZ(dt);
    this._tickPickups(dt); this._interact(dt); this._triggers(dt);
    for (const c of this.chests) if (c.opening !== undefined && c.lid.rotation.x > -1.8) c.lid.rotation.x = Math.max(-1.8, c.lid.rotation.x - dt * 5);
    if (Math.random() < 0.4) { const c = g.render.camera.position; g.particles.emit(c.x + (Math.random() - 0.5) * 40, c.y + (Math.random() - 0.3) * 14, c.z + (Math.random() - 0.5) * 40, (Math.random() - 0.5), 0.6, (Math.random() - 0.5), this._acc(Math.floor(Math.random() * 3)), 0.22, 3); }
  }
  _hazards(dt) {
    const g = this.game, p = g.player; if (p.dead) return; const dmg = 9 + this.zone.order * 3;
    for (const h of this.hazards) {
      h.cd -= dt;
      if (h.type === 'jet') {
        h.t += dt; const ph = (h.t + h.ph) % h.period, active = ph > h.period - h.on, warn = ph > h.period - h.on - 0.9 && !active;
        h.flame.scale.y += ((active ? 1 : 0.02) - h.flame.scale.y) * Math.min(1, dt * 14); h.flame.position.y = 3.5 * h.flame.scale.y; h.flame.visible = h.flame.scale.y > 0.05; h.ring.scale.setScalar(warn ? 1 + Math.sin(this.t * 30) * 0.1 : 1);
        if (active && h.cd <= 0 && Math.hypot(p.pos.x - h.x, p.pos.z - h.z) < h.r && p.pos.y < 4) { h.cd = 0.7; g.combat.damagePlayer(dmg, { from: V(h.x, 0, h.z), knock: 8 }); }
      } else {
        h.ang += h.speed * dt; h.bar.rotation.y = h.ang; const dx = p.pos.x - h.x, dz = p.pos.z - h.z, c = Math.cos(h.ang), s = Math.sin(h.ang); const along = dx * c - dz * s, perp = dx * s + dz * c;
        if (h.cd <= 0 && Math.abs(along) < h.L && Math.abs(perp) < 0.75 && p.pos.y < 1.9) { h.cd = 0.8; g.combat.damagePlayer(dmg + 4, { from: V(h.x, 0, h.z), knock: 7 }); }
      }
    }
  }
  _gatesZ(dt) {
    if (this.gate) { const G = this.gate; G.open = THREE.MathUtils.clamp(G.open + (this.gateOpen ? dt * 0.8 : 0), 0, 1); G.box.enabled = G.open < 0.95; G.mesh.position.y = 5 + G.open * 12; G.mesh.visible = G.open < 0.98; }
    if (this.backGate) { const B = this.backGate; B.mesh.position.y += ((B.closed ? 5 : -5) - B.mesh.position.y) * Math.min(1, dt * 4); B.box.enabled = B.closed; }
    if (this.arenaRing) this.arenaRing.material.color.setRGB(2.6, this.bossStarted && !this.bossDone ? 0.2 : 0.5, 0.5);
  }
  tryOpenGate() {
    const g = this.game; if (this.gateOpen) { g.ui.toast('La compuerta ya está abierta'); return; }
    if (g.inventory.count('core') < 3) { g.dialogue.say([{ who: 'SISTEMA', text: `Compuerta bloqueada. Relés de energía insertados: ${g.inventory.count('core')}/3. Recupera los que faltan.` }]); g.audio.sfx('deny'); return; }
    g.inventory.items.core = 0; this.gateOpen = true; g.quests.progress('gateOpen', 1); g.audio.sfx('checkpoint'); g.cam.shake(0.4); g.ui.toast('Compuerta abierta · el jefe os espera');
  }
  hackDevice(dev) { if (dev.id === 'gate') this.tryOpenGate(); }
  _triggers(dt) {
    const g = this.game, p = g.player;
    this.nodes.forEach((n, i) => { if (!this.nodesVisited.has(i) && Math.hypot(n.x - p.pos.x, n.z - p.pos.z) < 5 && Math.abs(p.pos.y - n.y) < 3) { this.nodesVisited.add(i); this.checkpoint = n.clone().setY(0.1); p.checkpoint.copy(this.checkpoint); g.ui.toast('Checkpoint alcanzado'); g.audio.sfx('checkpoint'); } });
    this._pads(dt);
    if (this.zone.mode === 'survival') { this._waves(dt); }
    else if (this.boss) {
      if (!this.bossStarted && !this.bossDone && this.gateOpen && p.pos.z < this.arenaStartZ && Math.abs(p.pos.x) < 36) this.startBoss();
      if (this.bossStarted && !this.boss.alive && !this.bossDone) this.endBoss();
    }
    if (g.state === 'playing') {
      if (this.bossStarted && !this.bossDone) g.audio.setMode('boss'); else { let near = false; for (const e of g.enemies.list) if (e.alive && !e.ally && !e.sleeping && e.pos.distanceToSquared(p.pos) < 900) { near = true; break; } g.audio.setMode(near ? 'combat' : 'explore'); }
    }
  }
  _pads(dt) { const p = this.game.player; for (const pd of this.pads) if (p.onGround && Math.hypot(p.pos.x - pd.x, p.pos.z - pd.z) < pd.r && Math.abs(p.pos.y - pd.y) < 0.6) { p.vel.y = 26; p.onGround = false; this.game.fx.ring(p.pos, this._acc(0), 3, 0.3); this.game.audio.sfx('dash', 0.6); } }
  resetBoss() {
    if (!this.bossStarted || this.bossDone || !this.boss) return; const b = this.boss, g = this.game;
    this.bossStarted = false; if (this.backGate) this.backGate.closed = false; b.hp = b.maxHp; b.phase = 1; b.state = 'dormant'; b.invulnerable = false; b.enraged = false; b.sleeping = true; b.shocks = []; b.pose = null; b.windup = 0; b.stunT = 0; b.exposed = 0; b.pos.copy(this.bossPos);
    for (const e of g.enemies.list) if (e.isSummon && e.alive) { e.alive = false; e.dispose(); e.removed = true; } g.ui.hideBossBar();
  }
  startBoss() {
    const g = this.game, b = this.boss; this.bossStarted = true; this.backGate.closed = true; g.audio.setMode('boss');
    g.cinematics.bossIntro(b, () => { b.activate(); g.dialogue.say(this.zone.bossIntro || [{ who: 'SISTEMA', text: 'JEFE DETECTADO.' }]); g.ui.showBossBar(b); g.cam.shake(0.5); });
  }
  endBoss() {
    const g = this.game, b = this.boss; this.bossDone = true; this.backGate.closed = false; g.ui.hideBossBar(); g.audio.setMode('explore');
    g.cinematics.bossDefeat(b, () => {
      g.inventory.addCredits(b.vdef.credits[0]); g.party.addXp(b.vdef.xp * 0.4); g.ui.showReward(`${b.name.split('·')[0].trim()} DERROTADO`, `Recompensa: ${b.vdef.credits[0]} créditos`);
      g.story.onBossDown(this.zoneId, this);
    });
  }
  // ---------- supervivencia ----------
  _waves(dt) {
    const g = this.game; if (this.boss && !this.boss.alive) { g.ui.hideBossBar(); this.boss = null; } if (g.state !== 'playing') return; const alive = g.enemies.list.filter((e) => e.alive && !e.ally).length;
    if (alive === 0) { this.waveT -= dt; if (this.waveT <= 0) this._nextWave(); } else this.waveT = 3.5;
  }
  _nextWave() {
    const g = this.game, w = ++this.wave, hp = 1 + w * 0.06; this.waveT = 3.5; if (w - 1 > this.best) { this.best = w - 1; try { localStorage.setItem('neon-genesis.arenaBest', String(this.best)); } catch (e) { /* */ } }
    const boss = w % 5 === 0, n = Math.min(16, 3 + Math.floor(w * 1.4)); const pool = this.zone.pool.slice(0, Math.min(this.zone.pool.length, 3 + Math.floor(w / 2)));
    g.ui.showTitleCard(boss ? `OLEADA ${w} · JEFE` : `OLEADA ${w}`, `Mejor marca: oleada ${this.best}`); g.audio.sfx('quest');
    const sp = (type, i, tot) => { const a = (i / tot) * 6.283 + Math.random(), R = 22 + Math.random() * 8, fly = type === 'drone' || type === 'bomber'; const e = g.enemies.spawn(type, V(Math.cos(a) * R, fly ? 5 : 0.2, Math.sin(a) * R), { hpMul: hp }); e.sleeping = false; e.aggro = true; return e; };
    if (boss) { const v = BOSS_BY_WAVE[(w / 5 - 1) % BOSS_BY_WAVE.length]; this.boss = g.enemies.spawn('boss', V(0, 0, -12), { arena: this.arena, variant: v, hpMul: 0.45 + w * 0.03 }); this.boss.activate(); g.ui.showBossBar(this.boss); }
    for (let i = 0; i < n; i++) { let k = Math.random() * pool.reduce((a, b) => a + b[1], 0), t = pool[0][0]; for (const [tt, ww] of pool) { k -= ww; if (k <= 0) { t = tt; break; } } sp(t, i, n); }
    if (this.boss) { const b = this.boss; const chk = () => { if (!b.alive) { g.ui.hideBossBar(); } }; this._bossChk = chk; }
    g.inventory.addCredits(10 * w); g.party.addXp(20 * w); if (w % 3 === 0) { g.party.fullRestore?.(); g.ui.toast('Soporte de simulación: vida restaurada'); }
  }
  // ============================================================ MARCADORES / GUARDADO
  markers() {
    const g = this.game, out = [], Q = g.quests; const q = this.zone.quest, obj = q && Q.state[q]?.active && !Q.state[q].done ? Q.currentObjective(q) : null; const add = (pos, type, label) => out.push({ pos, type, label });
    if (obj) { if (obj.marker === 'core') this.cores.forEach((p, i) => { if (!this.collected.has('core' + i)) add(p, 'quest', 'Relé de energía'); }); else if (obj.marker === 'gateTerminal' && this.gatePos) add(this.gatePos, 'quest', 'Terminal'); else if (obj.marker === 'boss' && this.arena) add(V(0, 0, this.arena.z), 'quest', 'Jefe'); }
    if (this.portal) add(this.portal.position, 'quest', 'Portal');
    this.shards.forEach((p, i) => { if (!this.collected.has('shard' + i)) out.push({ pos: p, type: 'shard', label: 'Fragmento' }); }); this.nodes.forEach((p) => out.push({ pos: p, type: 'node', label: 'Nodo de respaldo' })); this.chests.forEach((c) => { if (!this.opened.has(c.id)) out.push({ pos: c.pos, type: 'chest', label: 'Cofre' }); });
    return out;
  }
  applySave() {
    for (let i = this.pickups.length - 1; i >= 0; i--) { const k = this.pickups[i]; if (k.key && this.collected.has(k.key)) { this.root.remove(k.mesh); this.pickups.splice(i, 1); } }
    for (const c of this.chests) if (this.opened.has(c.id)) c.lid.rotation.x = -1.8;
    for (const e of this.game.enemies.list) if (e.spawnIdx !== undefined && this.killed.has(e.spawnIdx)) { e.alive = false; e.dispose(); e.removed = true; }
    if (this.gateOpen && this.gate) this.gate.open = 1;
    if (this.bossDone && this.boss) { this.bossStarted = true; this.boss.alive = false; this.boss.dispose(); this.boss.removed = true; this.game.enemies.list = this.game.enemies.list.filter((e) => e !== this.boss); this.spawnPortal(V(0, 0, this.arena.z - 20), this.acc[0]); }
    const vis = [...this.nodesVisited]; if (vis.length) this.checkpoint = this.nodes[vis[vis.length - 1]].clone().setY(0.1);
  }
  serialize() { return { collected: [...this.collected], opened: [...this.opened], killed: [...this.killed], gateOpen: this.gateOpen, bossDone: this.bossDone, nodes: [...this.nodesVisited], player: this.game.player.pos.toArray() }; }
}
