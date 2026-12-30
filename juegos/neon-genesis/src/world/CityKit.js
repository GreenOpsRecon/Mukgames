// Herramientas de construcción de ciudad: edificios con ventanas emisivas, neón instanciado, carteles holográficos, props.
import * as THREE from 'three';
import { toonMat, neonMat, mk } from '../render/Toon.js';
import { Box } from './Physics.js';
import { facadeTex, asphaltTex } from '../render/Textures.js';
import { ASSETS } from '../render/Assets.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { addOutline } from '../render/Toon.js';

function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export class CityKit {
  constructor(game) {
    this.game = game; this.scene = game.render.scene; this.W = game.physics; this.rand = rnd(12345); this.neonList = new Map(); this.cache = {};
    this.buildingMats = {}; this.root = new THREE.Group(); this.scene.add(this.root); this.signs = []; this.animated = [];
    this.minimap = []; // cajas para el minimapa
  }
  // ---------- Texturas ----------
  windows(hue) {
    if (this.buildingMats[hue]) return this.buildingMats[hue];
    const r = rnd(hue * 77 + 3), cols = { cyan: ['#6ff3ff', '#3bb8ff', '#ffffff'], magenta: ['#ff5ad0', '#ff9be8', '#ffd0f4'], amber: ['#ffc15a', '#ffe7a0', '#ff9a3a'], violet: ['#b07bff', '#7f6bff', '#e0c8ff'] }[hue === 0 ? 'cyan' : hue === 1 ? 'magenta' : hue === 2 ? 'amber' : 'violet'];
    const base = facadeTex();
    const emi = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (r() < 0.42) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.65 + r() * 0.35; g.fillRect(x * 64 + 12, y * 64 + 14, 40, 36); g.globalAlpha = 1; } });
    const mat = toonMat({ color: 0xffffff, map: base, emissiveMap: emi, emissive: 0xffffff, ei: 1.15, rim: 0x7a5cff, rimStrength: 0.35 });
    return (this.buildingMats[hue] = mat);
  }
  groundMat() {
    if (this.cache.ground) return this.cache.ground;
    const [map, emi] = asphaltTex();
    const A = ASSETS.tex;
    if (A.asphalt) { const m = toonMat({ color: 0x8c86d0, map: A.asphalt, emissiveMap: emi, emissive: 0xffffff, ei: 0.8, rim: 0x3a2a8a, rimStrength: 0.15 }); if (A.asphaltN) { m.normalMap = A.asphaltN; m.normalScale.set(1.2, 1.2); } return (this.cache.ground = m); }
    return (this.cache.ground = toonMat({ color: 0xffffff, map, emissiveMap: emi, emissive: 0xffffff, ei: 0.8, rim: 0x3a2a8a, rimStrength: 0.15 }));
  }
  // ---------- Geometría con UV en metros ----------
  _uvBox(w, h, d, tile = 8) {
    const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv, s = [d, d, 0, 0, w, w], hh = h;
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i, u = uv.getX(k), v = uv.getY(k); if (f === 2 || f === 3) uv.setXY(k, 0.03 + u * 0.01, 0.03 + v * 0.01); else uv.setXY(k, u * s[f] / tile, v * hh / tile); }
    return g;
  }
  /** Edificio sólido con ventanas. */
  building(x0, x1, z0, z1, h, hue = 0, y0 = 0, opts = {}) {
    const w = x1 - x0, d = z1 - z0, hh = h - y0;
    const m = mk(this._uvBox(w, hh, d), this.windows(hue), { outline: 0 }); m.position.set((x0 + x1) / 2, y0 + hh / 2, (z0 + z1) / 2); m.castShadow = true; m.receiveShadow = true; this.root.add(m);
    const b = this.W.add(new Box(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, h, z1), { name: 'building' })); b.mesh = m; this.minimap.push({ x0, x1, z0, z1, h, kind: 'b' });
    // reborde de azotea
    this.neonBox((x0 + x1) / 2, h + 0.1, z0, w, 0.18, 0.18, hue === 1 ? 0xff3fb8 : hue === 2 ? 0xffb347 : hue === 3 ? 0xa070ff : 0x35d8ff);
    this.neonBox((x0 + x1) / 2, h + 0.1, z1, w, 0.18, 0.18, hue === 1 ? 0xff3fb8 : hue === 2 ? 0xffb347 : hue === 3 ? 0xa070ff : 0x35d8ff);
    return m;
  }
  /** Caja sólida genérica con colisión. */
  solid(cx, cy, cz, sx, sy, sz, mat, o = {}) {
    const m = mk(new THREE.BoxGeometry(sx, sy, sz), mat, { outline: o.outline ?? 0.03 }); m.position.set(cx, cy, cz); m.receiveShadow = true; this.root.add(m);
    const b = this.W.add(Box.fromCenter(cx, cy, cz, sx, sy, sz, { climb: o.climb, kind: o.kind, name: o.name })); b.mesh = m; if (o.mini !== false && sy > 1.5) this.minimap.push({ x0: cx - sx / 2, x1: cx + sx / 2, z0: cz - sz / 2, z1: cz + sz / 2, h: cy + sy / 2, kind: o.climb ? 'c' : 's' }); return { mesh: m, box: b };
  }
  /** Colisión invisible. */
  wall(x0, x1, z0, z1, h = 90, y0 = -50) { return this.W.add(new Box(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, h, z1), { kind: 'wall' })); }
  ground(x0, x1, z0, z1) {
    const w = x1 - x0, d = z1 - z0; const g = new THREE.BoxGeometry(w, 4, d); const uv = g.attributes.uv; for (let i = 0; i < 24; i++) { const f = Math.floor(i / 4); if (f === 2) uv.setXY(i, uv.getX(i) * w / 16, uv.getY(i) * d / 16); }
    const m = new THREE.Mesh(g, this.groundMat()); m.position.set((x0 + x1) / 2, -2, (z0 + z1) / 2); m.receiveShadow = true; this.root.add(m);
    this.W.add(new Box(new THREE.Vector3(x0, -4, z0), new THREE.Vector3(x1, 0, z1), { name: 'ground' })); this.minimap.push({ x0, x1, z0, z1, h: 0, kind: 'g' });
  }
  // ---------- Neón instanciado ----------
  neonBox(cx, cy, cz, sx, sy, sz, color = 0x35d8ff, rotY = 0) {
    if (!this.neonList.has(color)) this.neonList.set(color, []); this.neonList.get(color).push([cx, cy, cz, sx, sy, sz, rotY]);
  }
  finalizeNeon() {
    const geo = new THREE.BoxGeometry(1, 1, 1), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const [color, list] of this.neonList) {
      const im = new THREE.InstancedMesh(geo, neonMat(color, 2.2), list.length); im.frustumCulled = false;
      list.forEach((a, i) => { e.set(0, a[6], 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(a[0], a[1], a[2]), q, new THREE.Vector3(a[3], a[4], a[5])); im.setMatrixAt(i, m4); });
      this.root.add(im);
    }
    this.neonList.clear();
  }
  // ---------- Carteles holográficos ----------
  signTex(text, color, sub = '', style = 'solid') {
    return canvasTex(512, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h); const col = '#' + color.toString(16).padStart(6, '0'); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.strokeStyle = col; g.lineWidth = 6; g.shadowColor = col; g.shadowBlur = 24; g.strokeRect(14, 14, w - 28, h - 28);
      g.fillStyle = col; g.font = `bold ${text.length > 9 ? 74 : 96}px "Trebuchet MS", Arial, sans-serif`; g.fillText(text, w / 2, sub ? h * 0.42 : h / 2); g.shadowBlur = 8;
      if (sub) { g.font = 'bold 34px "Trebuchet MS", Arial, sans-serif'; g.globalAlpha = 0.9; g.fillText(sub, w / 2, h * 0.76); g.globalAlpha = 1; }
      g.globalAlpha = 0.18; g.fillStyle = '#fff'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
    }, false);
  }
  sign(x, y, z, w, h, rotY, text, color = 0x35d8ff, sub = '') {
    const mat = new THREE.MeshBasicMaterial({ map: this.signTex(text, color, sub), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: true });
    mat.color.setScalar(1.6); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = rotY; this.root.add(m);
    this.animated.push({ m, phase: Math.random() * 10, base: 1.6, glitch: Math.random() < 0.4 }); return m;
  }
  update(dt, t) { for (const a of this.animated) { const f = a.glitch ? (Math.sin(t * 40 + a.phase) > 0.97 ? 0.3 : 1) : 1; a.m.material.color.setScalar(a.base * (0.9 + 0.1 * Math.sin(t * 3 + a.phase)) * f); } }
  // ---------- Props ----------
  /** Prop 3D profesional (Poly Haven, CC0) convertido a cel-shading. opts: rot, scale, y, tint, solid (colisión). */
  prop(name, x, z, o = {}) {
    const src = ASSETS.props[name]; if (!src) return null;
    const m = skClone(src), tint = new THREE.Color(o.tint ?? 0x9a94d8);
    const meshes = []; m.traverse((c) => { if (c.isMesh && !c.userData.isOutline) meshes.push(c); });
    meshes.forEach((c) => { const old = c.material; c.castShadow = true; c.receiveShadow = true;
      const t = toonMat({ color: old.color ? old.color.clone().multiply(tint) : tint, map: old.map || null, rim: o.rim ?? 0x7a5cff, rimStrength: 0.4, emissive: o.emissive ?? 0x000000, ei: o.ei ?? 1 }); if (old.normalMap) t.normalMap = old.normalMap; c.material = t; addOutline(c, 0.012); });
    const g = new THREE.Group(); g.add(m); g.scale.setScalar(o.scale ?? 1); g.position.set(x, o.y ?? 0, z); g.rotation.y = o.rot ?? 0; g.updateMatrixWorld(true); this.root.add(g);
    if (o.solid) { const b = new THREE.Box3().setFromObject(g); this.W.add(new Box(b.min.clone().setY(Math.max(0, b.min.y)), b.max.clone(), { name: 'prop' })); }
    return g;
  }
  crate(x, z, s = 1.6, y = 0, color = 0x6a5cff) {
    const m = toonMat({ color: 0x2c2a52, rim: color, rimStrength: 0.5 }); const r = this.solid(x, y + s / 2, z, s, s, s, m, { outline: 0.02, mini: false });
    this.neonBox(x, y + s - 0.02, z, s + 0.04, 0.06, s + 0.04, color); return r;
  }
  lamp(x, z, color = 0xff3fb8, h = 5) {
    const pole = mk(new THREE.CylinderGeometry(0.08, 0.1, h, 8), toonMat({ color: 0x20203c }), { outline: 0.02 }); pole.position.set(x, h / 2, z); this.root.add(pole);
    this.neonBox(x, h + 0.1, z, 0.9, 0.12, 0.12, color); this.W.add(Box.fromCenter(x, h / 2, z, 0.3, h, 0.3, { name: 'lamp' }));
  }
  car(x, z, rotY = 0, color = 0xff3fb8) {
    const body = mk(new THREE.BoxGeometry(2.2, 0.9, 4.6), toonMat({ color: 0x2a2a4e, rim: color, rimStrength: 0.6 }), { outline: 0.03 }); const cab = mk(new THREE.BoxGeometry(1.8, 0.6, 2.2), toonMat({ color: 0x15153a, rim: 0x35d8ff, rimStrength: 0.5 }), { outline: 0.03 }); cab.position.set(0, 0.7, -0.2); body.add(cab);
    const g = new THREE.Group(); g.add(body); body.position.y = 0.85; g.position.set(x, 0, z); g.rotation.y = rotY; this.root.add(g);
    const cs = Math.abs(Math.sin(rotY)) > 0.5; this.W.add(Box.fromCenter(x, 0.9, z, cs ? 4.6 : 2.2, 1.8, cs ? 2.2 : 4.6, { name: 'car' }));
    this.neonBox(x + Math.sin(rotY) * 2.31, 0.9, z + Math.cos(rotY) * 2.31, 1.8, 0.1, 0.1, color, rotY + Math.PI / 2 * 0); this.neonBox(x, 0.1, z, 2.0, 0.05, 4.2, color);
  }
  rooftop(x0, x1, z0, z1, h, n = 3, accent = 0x35d8ff) {
    for (let i = 0; i < n; i++) { const sx = 1.5 + this.rand() * 2.5, sz = 1.5 + this.rand() * 2.5, x = x0 + 2 + this.rand() * (x1 - x0 - 4), z = z0 + 2 + this.rand() * (z1 - z0 - 4), s = 1 + this.rand() * 1.2;
      this.solid(x, h + s / 2, z, sx, s, sz, toonMat({ color: 0x2b2a55, rim: accent, rimStrength: 0.5 }), { outline: 0.02, mini: false }); this.neonBox(x, h + s + 0.03, z, sx + 0.04, 0.08, sz + 0.04, accent); }
    const ax = (x0 + x1) / 2 + (this.rand() - 0.5) * (x1 - x0) * 0.5, az = (z0 + z1) / 2; const an = mk(new THREE.CylinderGeometry(0.06, 0.1, 6, 6), toonMat({ color: 0x20203c }), { outline: 0.02 }); an.position.set(ax, h + 3, az); this.root.add(an); this.neonBox(ax, h + 6, az, 0.3, 0.3, 0.3, 0xff3040);
  }
}
