import { THREE, HEX, HAL, load, mat, glowMat, ball, cone, mesh, makeRenderer, lights, outline } from './common.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 1280, H = 720, HZ = 262;
let R;
const PAL = {
  volcano: { sky: ['#12071f', '#3d1038', '#a82c33', '#ff8a32'], moon: '#ffdcae', far: '#57214a', fog: '#c2503a', stone: [96, 62, 70], gap: [26, 10, 18], patch: [120, 48, 38], crack: [255, 120, 30], liquid: [[120, 20, 6], [236, 78, 8], [255, 214, 70]], key: 0xffb890, rim: 0xff6a2a },
  forest: { sky: ['#041019', '#0c3040', '#2b7d70', '#bfe6a0'], moon: '#efffdd', far: '#1f5a58', fog: '#69b48a', stone: [78, 98, 76], gap: [14, 30, 22], patch: [46, 116, 58], crack: null, liquid: [[6, 46, 56], [20, 124, 122], [170, 255, 226]], key: 0xf0ffd0, rim: 0x6fe0b0 },
  frost: { sky: ['#050b24', '#14306a', '#4c82c4', '#d6f0ff'], moon: '#ffffff', far: '#5479ab', fog: '#a9d4f2', stone: [112, 140, 180], gap: [34, 50, 86], patch: [226, 240, 255], crack: null, liquid: [[30, 80, 140], [96, 176, 232], [244, 253, 255]], key: 0xe8f4ff, rim: 0x8fd0ff },
  shadow: { sky: ['#030209', '#140a30', '#44165e', '#b04a9c'], moon: '#f6d6ff', far: '#3a1a5e', fog: '#7a3290', stone: [72, 52, 98], gap: [12, 6, 24], patch: [92, 40, 130], crack: [210, 90, 255], liquid: [[24, 4, 52], [110, 34, 190], [250, 160, 255]], key: 0xe0c0ff, rim: 0xd050ff },
};
const riverX = (y) => 635 + Math.sin(y * 0.021) * 36 - (y - 266) * 0.16;
const riverHalf = (y) => 75 * Math.min(1, 0.22 + Math.max(0, y - HZ) / 230);

// ---------- ruido ----------
const hash = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const smooth = (t) => t * t * (3 - 2 * t);
function noise(x, y, px = 0, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
  const w = (v) => (px ? ((v % px) + px) % px : v);
  const a = hash(w(xi), w(yi), s), b = hash(w(xi + 1), w(yi), s), c = hash(w(xi), w(yi + 1), s), d = hash(w(xi + 1), w(yi + 1), s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, oct = 5, px = 0, s = 0) => { let v = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { v += a * noise(x * f, y * f, px * f, s + i); a *= 0.5; f *= 2; } return v; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (v) => Math.max(0, Math.min(1, v));
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function pixels(w, h, fn) {
  const [c, g] = canvas(w, h), img = g.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = fn(x, y), i = (y * w + x) * 4; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = p[3] ?? 255; }
  g.putImageData(img, 0, 0); return [c, g];
}

// ---------- 3D en coordenadas de píxel ----------
function stage(pal, rimI = 3) {
  const scene = new THREE.Scene();
  lights(scene, { key: pal.key, rim: pal.rim, rimI });
  return scene;
}
function shot(scene, w, h, tilt = 0.14) {
  R.setSize(w, h);
  const cam = new THREE.OrthographicCamera(-w / 200, w / 200, h / 200, -h / 200, 0.1, 200);
  cam.position.set(0, Math.sin(tilt) * 50, Math.cos(tilt) * 50); cam.lookAt(0, 0, 0);
  R.render(scene, cam);
  const [c, g] = canvas(w, h); g.drawImage(R.domElement, 0, 0); return c;
}
const PX = (x, w = W) => (x - w / 2) / 100, PY = (y, h = H) => (h / 2 - y) / 100;
const cache = {};
async function model(url) { cache[url] ||= (await load(url)).scene; return cache[url].clone(true); }
// Coloca un modelo apoyado en (x, y) con la altura indicada en píxeles.
async function place(scene, url, x, y, hpx, { z = 0, ry = 0, w = W, h = H, flat = 1 } = {}) {
  const o = await model(url), box = new THREE.Box3().setFromObject(o), k = hpx / 100 / (box.max.y - box.min.y);
  const g = new THREE.Group(); o.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2); g.add(o);
  g.scale.set(k, k * flat, k); g.rotation.y = ry; g.position.set(PX(x, w), PY(y, h), z); scene.add(g); return g;
}
// Perspectiva atmosférica sobre una capa con transparencia.
function fade(layer, color, a0, a1, y0, y1) {
  const g = layer.getContext('2d'); g.globalCompositeOperation = 'source-atop';
  const gr = g.createLinearGradient(0, y0, 0, y1);
  const rgb = hex(color).join(','); gr.addColorStop(0, `rgba(${rgb},${a0})`); gr.addColorStop(1, `rgba(${rgb},${a1})`);
  g.fillStyle = gr; g.fillRect(0, 0, layer.width, layer.height); g.globalCompositeOperation = 'source-over';
  return layer;
}

function sky(id) {
  const p = PAL[id], stops = p.sky.map(hex), moon = hex(p.moon);
  const [c, g] = pixels(W, H, (x, y) => {
    const t = clamp(y / 300), k = t * 3, i = Math.min(2, Math.floor(k));
    let col = mix(stops[i], stops[i + 1], k - i);
    const cl = clamp((fbm(x / 230 + fbm(x / 90, y / 40, 3) * 1.6, y / 58, 5, 0, id.length) - 0.46) * 3.2);
    col = mix(col, mix(stops[0], stops[2], clamp(t * 1.3)), cl * 0.75);
    const edge = clamp((fbm(x / 230 + fbm(x / 90, (y + 9) / 40, 3) * 1.6, (y + 9) / 58, 5, 0, id.length) - 0.46) * 3.2);
    col = mix(col, moon, clamp((cl - edge) * 1.6) * 0.4);
    const d = Math.hypot(x - 930, y - 108);
    col = mix(col, moon, Math.exp(-d / 90) * 0.55 * (1 - cl * 0.5));
    if (d < 52) { const crater = fbm(x / 14, y / 14, 4); col = mix(col, mix(moon, mix(moon, stops[2], 0.35), clamp((crater - 0.45) * 3)), clamp(52 - d) * (1 - cl * 0.7)); }
    return col;
  });
  for (let i = 0; i < 260; i++) { const x = hash(i, 1) * W, y = hash(i, 2) * 170, r = hash(i, 3); g.fillStyle = `rgba(255,255,255,${0.2 + r * 0.6})`; g.fillRect(x, y, r > 0.93 ? 2.5 : 1.3, r > 0.93 ? 2.5 : 1.3); }
  return c;
}

// Montañas pintadas con relieve: perfil de ruido, ladera iluminada y sombra.
function ridge(g, seed, base, amp, color, lightCol, scale) {
  const peaks = [];
  for (let x = -100, i = 0; x < W + 150; i++) { x += scale * (0.35 + hash(i, seed) * 0.6); peaks.push({ x, h: amp * (0.4 + hash(seed, i) * 0.6), k: 0.6 + hash(i, seed + 3) * 0.45 }); }
  const c0 = hex(color), c1 = hex(lightCol);
  const [layer] = pixels(W, H, (x, y) => {
    let best = 0, pk = peaks[0];
    for (const p of peaks) { const v = p.h - Math.abs(x - p.x) * p.k; if (v > best) { best = v; pk = p; } }
    const h = base - best - (fbm(x / 28, seed, 4) - 0.5) * 18;
    if (y < h) return [0, 0, 0, 0];
    // arista: separa la cara iluminada (derecha, hacia la luna) de la umbría
    const spine = pk.x + (fbm(y / 30, pk.x / 50, 4) - 0.5) * 70 + (y - h) * 0.12;
    const n = fbm((x - (x > spine ? y : -y) * 0.6) / 16, y / 70, 4, 0, seed);
    let col = x > spine ? mix(c0, c1, 0.5 + (n - 0.5) * 1.3) : mix(c0, [8, 4, 14], 0.3 + (n - 0.5) * 0.9);
    if (y - h < 2.5) col = mix(col, c1, 0.6);
    return [...col, clamp(y - h) * 255];
  });
  g.drawImage(layer, 0, 0);
}

async function far(id) {
  const p = PAL[id], [c, g] = canvas(W, H);
  const lit = (a, b) => '#' + mix(hex(a), hex(b), 0.55).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  ridge(g, 3, 266, 170, p.far, lit(p.far, p.fog), 190);
  if (id === 'volcano') {
    const s = stage(p, 4), rock = mat(0x3a1830, { flatShading: true, roughness: 1 });
    const geo = new THREE.CylinderGeometry(0.24, 1.9, 1.9, 40, 14, true), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), a = Math.atan2(z, x), k = 1 + (noise(a * 5, y * 3, 0, 2) - 0.5) * 0.38; pos.setXYZ(i, x * k, y + (noise(a * 7, 3) - 0.5) * 0.12, z * k); }
    geo.computeVertexNormals();
    s.add(mesh(geo, rock, PX(742), PY(172), 0), ball(0.26, glowMat(0xffa02a), PX(742), PY(80), 0, 1, 0.4, 1));
    for (const [a, len, wob] of [[1.25, 1, 0.2], [1.9, 0.7, -0.25], [0.7, 0.55, 0.15]]) {
      const pts = []; for (let i = 0; i <= 10; i++) { const u = (i / 10) * len, r = 0.26 + u * 1.66 + 0.05, aa = a + Math.sin(u * 9) * wob; pts.push(new THREE.Vector3(PX(742) + Math.cos(aa) * r, PY(80) - u * 1.82, Math.sin(aa) * r)); }
      s.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.035, 8), glowMat(0xff7a1a)));
    }
    g.drawImage(fade(shot(s, W, H, 0.05), p.fog, 0, 0.5, 80, 270), 0, 0);
    const gl = g.createRadialGradient(742, 74, 0, 742, 74, 120); gl.addColorStop(0, 'rgba(255,150,40,.8)'); gl.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = gl; g.fillRect(620, 0, 250, 200);
    for (let i = 0; i < 90; i++) { const u = hash(i, 9), x = 742 + u * 150 + (hash(i, 8) - 0.5) * 70 * (0.3 + u), y = 70 - u * 60 + (hash(i, 7) - 0.5) * 30, r = 8 + u * 34; const sm = g.createRadialGradient(x, y, 0, x, y, r); sm.addColorStop(0, `rgba(40,16,34,${0.4 * (1 - u * 0.7)})`); sm.addColorStop(1, 'rgba(40,16,34,0)'); g.fillStyle = sm; g.fillRect(x - r, y - r, r * 2, r * 2); }
  }
  fade(c, p.fog, 0, 0.55, 90, 265);
  ridge(g, 11, 276, 92, '#' + mix(hex(p.far), [10, 4, 16], 0.45).map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''), p.far, 120);
  return c;
}

// Vegetación y ruinas del horizonte
// Agrupación de agujas de roca o hielo, apoyada en (x, y)
function spikes(scene, x, y, hpx, m, seed, z = 0) {
  for (let i = 0; i < 4; i++) {
    const hh = (hpx / 100) * (i ? 0.35 + hash(seed, i) * 0.45 : 1), r = hh * (0.2 + hash(i, seed) * 0.14);
    scene.add(cone(r, hh, m, PX(x) + (i ? (i - 2) * hpx * 0.0022 : 0), PY(y) + hh / 2 - 0.02, z + i * 0.05, 0, hash(seed, i + 9) * 3, (hash(i + 3, seed) - 0.5) * 0.4, 5));
  }
}

async function skyline(id) {
  const p = PAL[id], back = stage(p), s = stage(p);
  const crag = id === 'frost' ? mat(0xbfe6ff, { flatShading: true, emissive: 0x1c4a70 }) : mat(id === 'volcano' ? 0x5a2c34 : 0x3c2458, { flatShading: true });
  const isRock = (url) => url.includes('rock_single');
  const T = {
    volcano: [HAL + '/tree_dead_large.gltf', HAL + '/tree_dead_medium.gltf', HEX + '/decoration/nature/rock_single_A.gltf', HEX + '/decoration/nature/rock_single_D.gltf'],
    forest: [HEX + '/decoration/nature/tree_single_A.gltf', HEX + '/decoration/nature/tree_single_B.gltf', HEX + '/decoration/nature/trees_A_large.gltf', HEX + '/decoration/nature/trees_B_medium.gltf'],
    frost: [HAL + '/tree_pine_yellow_large.gltf', HAL + '/tree_pine_yellow_medium.gltf', HAL + '/pillar.gltf', HEX + '/decoration/nature/rock_single_C.gltf'],
    shadow: [HAL + '/crypt.gltf', HAL + '/tree_dead_large.gltf', HAL + '/gravestone.gltf', HAL + '/arch.gltf'],
  }[id];
  for (let i = 0; i < 34; i++) {
    const x = 230 + hash(i, 21) * 1070, k = i % T.length, small = (id === 'volcano' && k > 1) || (id === 'shadow' && k === 2);
    if (isRock(T[k])) spikes(back, x, 270, 34 + hash(i, 22) * 34, crag, i + 1, -2);
    else await place(back, T[k], x, 270, (small ? 10 : 46) + hash(i, 22) * (small ? 9 : 36), { ry: hash(i, 23) * 6, z: -2 });
  }
  for (let i = 0; i < 13; i++) {
    const x = 270 + i * 82 + hash(i, 31) * 50, k = Math.floor(hash(i, 33) * T.length), small = (id === 'volcano' && k > 1) || (id === 'shadow' && k === 2);
    if (x > 520 && x < 760) continue;
    if (isRock(T[k])) spikes(s, x, 284, 40 + hash(i, 32) * 46, crag, i + 40);
    else await place(s, T[k], x, 282 + hash(i, 34) * 6, (small ? 13 : 62) + hash(i, 32) * (small ? 12 : 52), { ry: hash(i, 35) * 6 });
  }
  if (id === 'shadow') for (const sc of [back, s]) sc.traverse((o) => { if (o.isMesh && o.material.map) { o.material = o.material.clone(); o.material.color.set(0x8a70d0); } });
  const [c, g] = canvas(W, H);
  const b = shot(back, W, H, 0.06), f = shot(s, W, H, 0.06);
  if (id === 'frost') for (const l of [b, f]) fade(l, '#9fd0f0', 0.55, 0.35, 180, 280);
  g.drawImage(fade(b, p.fog, 0.55, 0.62, 150, 280), 0, 0);
  g.drawImage(fade(outline(f, 1.4), p.sky[1], 0.34, 0.2, 150, 290), 0, 0);
  return c;
}

// Losas en perspectiva (Voronoi), con grietas, manchas y luz del río
function terrain(id) {
  const p = PAL[id];
  return pixels(W, H, (x, y) => {
    if (y < HZ) return [0, 0, 0, 0];
    const z = 250 / (y - 170), u = ((x - 640) * z) / 62, v = z * 6.2;
    const wu = u + (noise(u * 1.7, v * 1.7) - 0.5) * 0.35, wv = v + (noise(u * 1.7 + 9, v * 1.7) - 0.5) * 0.35;
    let d1 = 9, d2 = 9, cell = 0, dy = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = Math.floor(wu) + i, cy = Math.floor(wv) + j, px = cx + 0.15 + hash(cx, cy, 1) * 0.7, py = cy + 0.15 + hash(cx, cy, 2) * 0.7, d = Math.hypot(wu - px, wv - py);
      if (d < d1) { d2 = d1; d1 = d; cell = hash(cx, cy, 3); dy = wv - py; } else if (d < d2) d2 = d;
    }
    const edge = d2 - d1, grain = fbm(u * 6, v * 6, 4), big = fbm(u * 0.55 + 4, v * 0.55, 4, 0, 5);
    let col = p.stone.map((c) => c * (0.72 + cell * 0.36 + (grain - 0.5) * 0.55));
    col = mix(col, [255, 236, 220], clamp((dy - 0.05) * 1.1) * clamp(edge * 4) * 0.16);
    col = mix(col, p.gap, clamp(1 - (edge - 0.02) * 11));
    const patch = clamp((big - 0.5) * 5);
    if (patch > 0) col = mix(col, p.patch.map((c) => c * (0.7 + grain * 0.6)), patch * (id === 'volcano' || id === 'shadow' ? 0.4 : 0.85));
    const rd = Math.abs(x - (riverX(y) + 75)) - riverHalf(y) - 3, lit = Math.exp(-Math.max(0, rd) / 90);
    if (p.crack) { const cr = clamp(1 - edge * 13) * clamp(1 - rd / 130) * clamp((fbm(u * 1.3, v * 1.3, 3, 0, 9) - 0.42) * 5); col = mix(col, p.crack, cr); }
    col = mix(col, p.liquid[1], lit * 0.34);
    col = mix(col, hex(p.fog), Math.exp(-(y - HZ) / 34) * 0.75);
    const shade = 1 - clamp((y - 520) / 260) * 0.45 - clamp((Math.abs(x - 640) - 380) / 500) * 0.22;
    return col.map((c) => c * shade);
  });
}

async function ground(id) {
  const p = PAL[id], [c, g] = terrain(id);
  g.drawImage(await skyline(id), 0, 0);
  // cauce: orillas oscuras con borde encendido
  const bank = (dx) => { g.beginPath(); for (let y = HZ + 4; y <= H + 20; y += 12) g.lineTo(riverX(y) + 75 + (dx < 75 ? -1 : 1) * (riverHalf(y) + Math.abs(dx - 75) - 75) + (noise(y / 17, dx < 75 ? 0 : 150) - 0.5) * 16 * (riverHalf(y) / 75), y); };
  for (const [dx, side] of [[0, -1], [150, 1]]) {
    g.lineJoin = 'round';
    bank(dx + side * 9); g.strokeStyle = `rgb(${p.gap})`; g.lineWidth = 17; g.stroke();
    bank(dx + side * 15); g.strokeStyle = `rgba(${p.stone.map((v) => Math.min(255, v * 1.6))},.75)`; g.lineWidth = 4; g.stroke();
    bank(dx); g.strokeStyle = `rgba(${p.liquid[2]},.8)`; g.lineWidth = 3; g.stroke();
  }
  const mist = g.createLinearGradient(0, HZ - 22, 0, HZ + 62), rgb = hex(p.fog).join(',');
  mist.addColorStop(0, `rgba(${rgb},0)`); mist.addColorStop(0.36, `rgba(${rgb},.5)`); mist.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = mist; g.fillRect(0, HZ - 22, W, 84);
  // piedras y restos en el suelo
  const s = stage(p);
  const T = {
    volcano: [HEX + '/decoration/nature/rock_single_A.gltf', HEX + '/decoration/nature/rock_single_B.gltf', HAL + '/bone_A.gltf', HAL + '/skull.gltf', HAL + '/ribcage.gltf'],
    forest: [HEX + '/decoration/nature/rock_single_A.gltf', HEX + '/decoration/nature/rock_single_B.gltf', HEX + '/decoration/nature/tree_single_A_cut.gltf', HEX + '/decoration/nature/rock_single_E.gltf'],
    frost: [HEX + '/decoration/nature/rock_single_C.gltf', HEX + '/decoration/nature/rock_single_D.gltf', HAL + '/bone_A.gltf'],
    shadow: [HAL + '/skull.gltf', HAL + '/bone_B.gltf', HAL + '/gravemarker_A.gltf', HAL + '/candle_triple.gltf', HAL + '/ribcage.gltf'],
  }[id];
  for (let i = 0; i < 46; i++) {
    const y = 296 + hash(i, 41) * 400, x = 260 + hash(i, 42) * 1010;
    if (Math.abs(x - (riverX(y) + 75)) < 125) continue;
    const k = Math.floor(hash(i, 43) * T.length), depth = 0.6 + (y - 290) / 520;
    await place(s, T[k], x, y, (6 + hash(i, 44) * 9) * depth * (T[k].includes('gravemarker') || T[k].includes('candle') ? 1.8 : 1), { ry: hash(i, 45) * 6 });
  }
  const props = shot(s, W, H, 0.42);
  // la cámara inclinada desplaza en vertical: se compensa
  const k = Math.cos(0.42); g.drawImage(fade(outline(props, 1.3), p.gap ? '#1a0a18' : '#000000', 0.18, 0.18, 0, H), 0, H / 2 - (H / 2) / k, W, H / k);
  return c;
}

async function fore(id) {
  const p = PAL[id], s = stage(p, 5), h = 130;
  const rock = mat(new THREE.Color(`rgb(${p.stone.join(',')})`).multiplyScalar(0.6), { flatShading: true, roughness: 0.9 });
  const tip = id === 'frost' ? mat(0xbfe4ff, { flatShading: true, emissive: 0x2a5a80 }) : id === 'forest' ? mat(0x2f7a48, { flatShading: true }) : id === 'shadow' ? mat(0x8a3ad0, { flatShading: true, emissive: 0x3a0a70 }) : null;
  for (let i = 0; i < 42; i++) {
    const x = hash(i, 51) * 1280, side = x < 430 || x > 1010, r = ((side ? 22 : 10) + hash(i, 52) * (side ? 24 : 10)) / 100;
    const o = mesh(new THREE.IcosahedronGeometry(r, 0), rock, PX(x), PY(h + 4, h), hash(i, 54) - 0.5);
    o.scale.set(1.1, 0.75 + hash(i, 53) * 0.7, 1); o.rotation.set(hash(i, 55) * 6, hash(i, 56) * 6, hash(i, 57) - 0.5); s.add(o);
    if (tip && i % 3 === 0) s.add(cone(r * 0.3, r * (1.6 + hash(i, 58)), tip, PX(x) + r * 0.5, PY(h, h) + r * 0.7, 0.6, 0, 0, hash(i, 59) - 0.5, 5));
  }
  return fade(outline(shot(s, W, h, 0.05), 1.5), '#07030c', 0.25, 0.65, 0, h);
}

function liquid(id) {
  const p = PAL[id].liquid, N = 256;
  return pixels(N, N, (x, y) => {
    const u = x / 32, v = y / 32;
    const wx = fbm(u, v, 3, 8, 1) * 2.4, wy = fbm(u, v, 3, 8, 2) * 2.4;
    const n = fbm(u + wx, v + wy, 4, 8, 3), ridge = 1 - Math.abs(n - 0.47) * 6;
    let col = mix(p[0], p[1], clamp((n - 0.28) * 3));
    col = mix(col, p[2], Math.pow(clamp(ridge), 2.2));
    return col;
  })[0];
}

// ---------- fortaleza ----------
async function castle(damage) {
  const w = 320, h = 620, s = stage({ key: 0xf4ecff, rim: 0x8fb4ff }, 2.2);
  const at = (o, x, y, z = 0) => { o.position.set(PX(x, w), PY(y, h), z); s.add(o); return o; };
  const stones = [0x6d7596, 0x5f6686, 0x7a83a4, 0x545b7a].map((c) => mat(c, { roughness: 0.92 }));
  const trim = mat(0x98a2c4), dark = mat(0x241a30), wood = mat(0x6d4526), gold = mat(0xd9a63a, { metalness: 0.55, roughness: 0.35 }), roof = mat(0x2f4f96), roof2 = mat(0x3c66bb), red = mat(0xa3233a), lit = glowMat(0xffc25a);
  const block = (x, y, bw, bh, d, m, z = 0, r = 3) => at(mesh(new RoundedBoxGeometry(bw / 100, bh / 100, d / 100, 2, r / 100), m), x + bw / 2, y + bh / 2, z);
  // muro de sillares
  const wall = (x, y, ww, hh, z, d = 40, seed = 1) => {
    block(x, y, ww, hh, d - 6, dark, z, 1);
    for (let r = 0, yy = y; yy < y + hh; r++, yy += 24) for (let xx = x - (r % 2) * 23; xx < x + ww; xx += 46) {
      const a = Math.max(x, xx), b = Math.min(x + ww, xx + 44);
      if (b - a < 8) continue;
      const n = hash(xx, yy, seed);
      if (damage === 2 && n > 0.93) continue;
      block(a, yy, b - a, Math.min(22, y + hh - yy), d, stones[Math.floor(n * 4)], z + (hash(yy, xx) - 0.5) * 0.05 - (damage && n < damage * 0.07 ? 0.14 : 0), 3.5);
    }
  };
  const merlons = (x, y, ww, z, d, n) => { for (let i = 0; i < n; i++) if (!(damage === 2 && i === 1)) block(x + i * ((ww - 20) / (n - 1)), y, 20, 24, d, stones[i % 4], z, 3); };
  const round = (cx, y, rad, hh, z) => {
    const rows = Math.ceil(hh / 26);
    at(mesh(new THREE.CylinderGeometry((rad - 4) / 100, (rad - 4) / 100, hh / 100, 24), dark), cx, y + hh / 2, z);
    const n = 14;
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      const a = ((i + (r % 2) * 0.5) / n) * Math.PI * 2, k = hash(r, i, cx);
      const b = mesh(new RoundedBoxGeometry(((rad * 6.28) / n - 3) / 100, 0.235, 0.14, 2, 0.035), stones[Math.floor(k * 4)]);
      at(b, cx + Math.sin(a) * rad, y + 13 + r * 26, z + (Math.cos(a) * rad) / 100); b.rotation.y = a;
    }
  };
  const window_ = (x, y, z) => { block(x - 12, y - 6, 24, 40, 10, dark, z, 8); block(x - 8, y, 16, 30, 4, lit, z + 0.06, 7); block(x - 1, y, 2, 30, 4, dark, z + 0.09, 1); block(x - 9, y + 13, 18, 2, 4, dark, z + 0.09, 1); block(x - 15, y + 32, 30, 8, 18, trim, z + 0.05, 3); };
  const spire = (cx, y, rad, hh, z) => {
    if (damage === 2) hh *= 0.62;
    for (let i = 0; i < 7; i++) { const u = i / 7, r = rad * (1 - u), seg = hh / 7; at(mesh(new THREE.CylinderGeometry((r - rad / 7 + 1) / 100, (r + 3) / 100, seg / 100, 16), i % 2 ? roof2 : roof), cx, y - u * hh - seg / 2, z); }
    at(mesh(new THREE.TorusGeometry(rad / 100, 0.035, 8, 24), gold), cx, y, z).rotation.x = Math.PI / 2;
    block(cx - 2, y - hh - 34, 4, 36, 4, gold, z, 1); at(ball(0.055, gold, 0, 0, 0), cx, y - hh - 36, z);
    const flag = new THREE.Shape(); flag.moveTo(0, 0); flag.quadraticCurveTo(0.22, 0.08, 0.46, -0.05); flag.quadraticCurveTo(0.26, -0.1, 0, -0.22);
    at(mesh(new THREE.ShapeGeometry(flag), mat(0xc22f3a, { side: THREE.DoubleSide })), cx + 2, y - hh - 30, z);
  };
  // cuerpo principal y torre alta
  wall(-20, 250, 190, 380, -0.9, 60, 3); merlons(-20, 228, 190, -0.9, 66, 5);
  round(86, 168, 56, 190, -0.55); at(mesh(new THREE.CylinderGeometry(0.7, 0.62, 0.22, 24), trim), 86, 166, -0.55);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; if (Math.cos(a) > -0.3 && !(damage === 2 && i === 1)) block(86 + Math.sin(a) * 62 - 10, 134, 20, 24, 20, stones[i % 4], -0.55 + Math.cos(a) * 0.62); }
  spire(86, 138, 56, 112, -0.55);
  window_(86, 196, 0.06); window_(86, 268, 0.06);
  // muralla frontal
  wall(150, 236, 58, 390, -0.15, 56, 5); merlons(146, 214, 70, -0.15, 66, 3);
  for (let y = 250; y < 620; y += 62) block(202, y, 36, 26, 48, trim, -0.1, 4);
  // plataforma del arquero
  block(96, 304, 148, 18, 90, wood, 0.3, 4); for (let i = 0; i < 7; i++) block(98 + i * 21, 303, 19, 7, 94, mat(0x8a5c30), 0.3, 2);
  block(92, 322, 156, 9, 96, gold, 0.3, 2);
  for (const x of [128, 196]) { const b = block(x, 328, 14, 56, 20, wood, 0.25, 3); b.rotation.z = -0.55; b.position.x += 0.12; }
  // torre baja
  round(92, 486, 62, 140, 0.25); at(mesh(new THREE.CylinderGeometry(0.76, 0.66, 0.2, 24), trim), 92, 484, 0.25);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; if (Math.cos(a) > -0.3) block(92 + Math.sin(a) * 68 - 10, 452, 20, 24, 20, stones[(i + 1) % 4], 0.25 + Math.cos(a) * 0.68); }
  window_(92, 520, 0.92);
  // estandarte
  const ban = new THREE.Shape(); ban.moveTo(-0.28, 0); ban.lineTo(0.28, 0); ban.lineTo(0.28, -0.98); ban.lineTo(0, -0.76); ban.lineTo(-0.28, -0.98);
  block(26, 358, 70, 7, 10, gold, 0.42, 3);
  if (damage < 2) { at(mesh(new THREE.ShapeGeometry(ban), red), 61, 366, 0.42); at(ball(0.13, gold, 0, 0, 0, 1, 1.25, 0.3), 61, 402, 0.45); at(cone(0.07, 0.2, lit, 0, 0, 0), 61, 400, 0.52); }
  // antorchas
  for (const [x, y, z] of [[182, 420, 0.3], [30, 290, -0.4]]) { block(x - 3, y, 6, 30, 8, wood, z, 2); at(cone(0.085, 0.24, glowMat(0xffa02a), 0, 0, 0), x, y - 9, z); at(ball(0.055, glowMat(0xfff0a0), 0, 0, 0), x, y - 2, z + 0.04); }
  if (damage) for (let i = 0; i < damage * 9; i++) { const x = 20 + hash(i, 61) * 190, y = 250 + hash(i, 62) * 350; at(mesh(new THREE.IcosahedronGeometry(0.05 + hash(i, 63) * 0.09, 0), dark), x, y, 0.5); }
  const c = outline(shot(s, w, h, 0.07), 1.8), g = c.getContext('2d');
  g.globalCompositeOperation = 'source-atop';
  const sh = g.createLinearGradient(0, 100, 0, h); sh.addColorStop(0, 'rgba(255,170,120,.08)'); sh.addColorStop(1, 'rgba(14,4,20,.55)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
  const crack = (x, y, n) => { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 6; i++) { x += (hash(n, i) - 0.5) * 26; y += 6 + hash(i, n) * 12; g.lineTo(x, y); } g.strokeStyle = '#120818'; g.lineWidth = 2.5; g.stroke(); };
  for (let i = 0; i < damage * 8; i++) crack(20 + hash(i, 71) * 200, 200 + hash(i, 72) * 340, i);
  if (damage) for (let i = 0; i < damage * 4; i++) { const x = 30 + hash(i, 81) * 180, y = 230 + hash(i, 82) * 330, r = 16 + hash(i, 83) * 26; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, damage === 2 && i % 2 ? 'rgba(255,120,30,.85)' : 'rgba(8,2,10,.85)'); gr.addColorStop(1, 'rgba(8,2,10,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  return c;
}

// ---------- armería (fondo de la tienda) ----------
function armory() {
  const s = stage({ key: 0xffe0c0, rim: 0x8a70ff }, 2), at = (o, x, y, z = 0) => { o.position.set(PX(x), PY(y), z); s.add(o); return o; };
  const box = (x, y, w, h, d, m, z = 0, r = 4) => at(mesh(new RoundedBoxGeometry(w / 100, h / 100, d / 100, 2, r / 100), m), x + w / 2, y + h / 2, z);
  const stones = [0x4a3f5e, 0x423854, 0x524666, 0x3a314c].map((c) => mat(c, { roughness: 0.95 }));
  const wood = mat(0x5a3820), wood2 = mat(0x70482a), iron = mat(0x6a7088, { metalness: 0.65, roughness: 0.4 }), gold = mat(0xc99a34, { metalness: 0.6, roughness: 0.35 }), dark = mat(0x140c1c);
  box(-40, -40, 1360, 800, 10, dark, -1.2, 1);
  for (let r = 0, y = -10; y < 620; r++, y += 52) for (let x = -90 + (r % 2) * 55; x < 1340; x += 110) { const n = hash(x, y, 4); box(x, y, 105, 48, 40, stones[Math.floor(n * 4)], -0.9 + hash(y, x) * 0.07, 9); }
  // columnas y vigas
  for (const x of [-8, 618, 1244]) { box(x, -20, 44, 660, 60, stones[2], -0.45, 6); box(x - 10, 600, 64, 30, 70, stones[0], -0.4, 6); box(x - 10, 74, 64, 22, 70, stones[0], -0.4, 6); }
  box(-20, 62, 1320, 22, 50, wood, -0.5, 4);
  // suelo de tablones
  for (let i = 0; i < 14; i++) box(i * 96 - 20, 628, 92, 100, 40, i % 2 ? wood : wood2, -0.35, 5);
  // estandartes, escudos, espadas cruzadas
  const banner = (x, col) => { const sh = new THREE.Shape(); sh.moveTo(-0.42, 0); sh.lineTo(0.42, 0); sh.lineTo(0.42, -2.5); sh.lineTo(0, -2.1); sh.lineTo(-0.42, -2.5); box(x - 50, 96, 100, 9, 16, gold, -0.35, 3); at(mesh(new THREE.ShapeGeometry(sh), mat(col, { side: THREE.DoubleSide })), x, 103, -0.38); at(ball(0.2, gold, 0, 0, 0, 1, 1.25, 0.25), x, 180, -0.34); };
  banner(64, 0x8a2438); banner(1216, 0x2a4a8a);
  const sword = (x, y, a) => { const g = new THREE.Group(); g.add(mesh(new RoundedBoxGeometry(0.11, 1.25, 0.05, 2, 0.02), iron, 0, 0.45, 0), cone(0.08, 0.22, iron, 0, 1.18, 0, 0, 0, 0, 4), mesh(new RoundedBoxGeometry(0.46, 0.09, 0.1, 2, 0.03), gold, 0, -0.2, 0), mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 10), wood, 0, -0.42, 0), ball(0.075, gold, 0, -0.62, 0)); g.rotation.z = a; at(g, x, y, -0.25); };
  for (const x of [200, 1080]) { sword(x, 668, 0.75); sword(x, 668, -0.75); const sh = at(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 8), mat(0x7a2a34)), x, 672, -0.1); sh.rotation.x = Math.PI / 2; const rim = at(mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 8), gold), x, 672, -0.04); rim.rotation.z = Math.PI / 8; at(ball(0.11, gold, 0, 0, 0, 1, 1, 0.6), x, 672, 0); }
  // barriles, cofres de oro y cristales
  const barrel = (x, y, k) => { at(mesh(new THREE.CylinderGeometry(0.3 * k, 0.3 * k, 0.8 * k, 14), wood2), x, y, 0); for (const dy of [-22, 22]) at(mesh(new THREE.TorusGeometry(0.31 * k, 0.028, 8, 20), iron), x, y + dy * k, 0).rotation.x = Math.PI / 2; at(mesh(new THREE.SphereGeometry(0.31 * k, 14, 10), wood2), x, y, 0).scale.set(1.06, 1.1, 1.06); };
  barrel(52, 660, 1.1); barrel(108, 690, 0.8); barrel(1232, 664, 1.1);
  for (let i = 0; i < 46; i++) { const x = 330 + (i % 23) * 7 + hash(i, 5) * 10 + (i > 22 ? 500 : 0); at(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 14), gold), x, 712 - hash(i, 6) * 22, 0.2 + hash(i, 7) * 0.2).rotation.set(1 + hash(i, 8), 0, hash(i, 9)); }
  for (let i = 0; i < 9; i++) { const x = 1140 + hash(i, 11) * 60, o = at(mesh(new THREE.OctahedronGeometry(0.1 + hash(i, 12) * 0.1), mat(0x60c8ff, { emissive: 0x1a6ab0, flatShading: true })), x, 712 - hash(i, 13) * 26, 0.1); o.scale.y = 1.7; o.rotation.z = hash(i, 14) - 0.5; }
  // antorchas
  for (const x of [46, 1234]) { box(x - 7, 316, 14, 60, 16, wood, -0.2, 3); at(mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.16, 8), iron), x, 316, -0.18); at(cone(0.11, 0.34, glowMat(0xffa02a), 0, 0, 0), x, 290, -0.15); at(ball(0.07, glowMat(0xfff0a0), 0, 0, 0), x, 303, -0.08); }
  const c = outline(shot(s, W, H, 0.03), 1.4), g = c.getContext('2d');
  // penumbra central para que las tarjetas destaquen, con luz cálida de antorchas
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(12,6,22,.42)'; g.fillRect(0, 0, W, H);
  for (const x of [46, 1234]) { const gr = g.createRadialGradient(x, 300, 0, x, 300, 420); gr.addColorStop(0, 'rgba(255,140,50,.34)'); gr.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  return c;
}

// ---------- arco, barricada y torre ----------
function bow(t) {
  const w = 100, h = 130, s = stage({ key: 0xfff0d8, rim: 0xffa050 }, 2.5), P = (x, y, z = 0) => new THREE.Vector3(PX(x, w), PY(y, h), z), pull = t * 9;
  const wood = mat(0x8a4a22, { roughness: 0.5 }), gold = mat(0xe0b040, { metalness: 0.6, roughness: 0.3 });
  const tipX = 38 - pull * 0.35;
  for (const dir of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([P(60, 65), P(66, 65 + dir * 17), P(57, 65 + dir * 39), P(tipX, 65 + dir * 53)]);
    s.add(mesh(new THREE.TubeGeometry(c, 30, 0.033, 10), wood), mesh(new THREE.TubeGeometry(c, 30, 0.012, 8), gold, -0.02, 0, 0.035));
    s.add(cone(0.045, 0.14, gold, PX(tipX, w) - 0.02, PY(65 + dir * 57, h), 0, 0, 0, dir > 0 ? 2.6 : 0.55), ball(0.03, glowMat(0xffc050), PX(tipX, w), PY(65 + dir * 53, h), 0.05));
    s.add(mesh(new THREE.TubeGeometry(new THREE.LineCurve3(P(tipX, 65 + dir * 53), P(46 - pull, 65)), 1, 0.008, 6), glowMat(0xeee6ff)));
  }
  s.add(mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 14), gold, PX(61, w), PY(65, h), 0));
  s.add(ball(0.065, mat(0xf0b890), PX(46 - pull, w), PY(65, h), 0.06), ball(0.065, mat(0xf0b890), PX(61, w), PY(66, h), 0.1));
  return outline(shot(s, w, h, 0), 1.4);
}
function barrier() {
  const w = 80, h = 350, s = stage({ key: 0xffe6c8, rim: 0x9ab8ff }, 2.5), woods = [0x6d4526, 0x7d5230, 0x5c3a20].map((c) => mat(c, { roughness: 0.9 })), iron = mat(0x4a5064, { metalness: 0.6, roughness: 0.45 });
  for (let i = 0; i < 11; i++) {
    const y = 48 + i * 28, x = 34 + (i % 2) * 6 + i * 0.9, z = i * 0.06;
    s.add(mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.5, 10), woods[i % 3], PX(x, w), PY(y, h), z), cone(0.13, 0.24, woods[(i + 1) % 3], PX(x, w), PY(y - 36, h), z, 0, 0, 0, 10));
    s.add(mesh(new THREE.TorusGeometry(0.145, 0.025, 6, 16), iron, PX(x, w), PY(y + 8, h), z)).children.at(-1).rotation.x = 1.57;
  }
  return outline(shot(s, w, h, 0.2), 1.6);
}
function turret() {
  const w = 80, h = 120, s = stage({ key: 0xf4ecff, rim: 0x80d0ff }, 3), stone = mat(0x6d7596, { flatShading: true }), trim = mat(0x98a2c4);
  s.add(mesh(new THREE.CylinderGeometry(0.17, 0.27, 0.62, 8), stone, 0, PY(84, h), 0), mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.14, 8), trim, 0, PY(50, h), 0), mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.1, 8), trim, 0, PY(112, h), 0));
  const gem = mesh(new THREE.OctahedronGeometry(0.16), mat(0x8fe4ff, { emissive: 0x2a90d0, emissiveIntensity: 0.9, flatShading: true }), 0, PY(22, h), 0); gem.scale.y = 1.35; s.add(gem);
  for (const x of [-0.25, 0.25]) s.add(cone(0.05, 0.24, trim, x, PY(36, h), 0, 0, 0, -x * 1.4));
  s.add(ball(0.06, glowMat(0xffd36a), 0, PY(80, h), 0.23, 0.8, 1.6, 0.5));
  return outline(shot(s, w, h, 0.15), 1.5);
}

const JOBS = {};
JOBS.armory = () => [armory(), 'image/jpeg'];
[0, 1, 2, 3].forEach((t) => (JOBS['bow' + t] = () => [bow(t), 'image/webp']));
JOBS.barrier = () => [barrier(), 'image/webp'];
JOBS.turret = () => [turret(), 'image/webp'];
for (const id of Object.keys(PAL)) {
  JOBS['sky_' + id] = () => [sky(id), 'image/jpeg'];
  JOBS['far_' + id] = async () => [await far(id), 'image/webp'];
  JOBS['ground_' + id] = async () => [await ground(id), 'image/webp'];
  JOBS['fore_' + id] = async () => [await fore(id), 'image/webp'];
  JOBS['liquid_' + id] = () => [liquid(id), 'image/jpeg'];
}
[0, 1, 2].forEach((d) => (JOBS['castle' + d] = async () => [await castle(d), 'image/webp']));
window.renderEnv = async (id) => {
  R ||= makeRenderer(W, H);
  const [c, type] = await JOBS[id]();
  return { url: c.toDataURL(type, 0.86), meta: { w: c.width, h: c.height } };
};
window.IDS = Object.keys(JOBS);
window.ready = true;
