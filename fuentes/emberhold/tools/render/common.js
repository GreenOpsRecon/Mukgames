import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export { THREE };
export const KK = '/kaykit';
export const SKEL = KK + '/kaykit-character-pack-skeletons-1.0/addons/kaykit_character_pack_skeletons';
export const ADV = KK + '/kaykit-character-pack-adventures-1.0/addons/kaykit_character_pack_adventures';
export const HEX = KK + '/kaykit-medieval-hexagon-pack-1.0/addons/kaykit_medieval_hexagon_pack/Assets/gltf';
export const HAL = KK + '/kaykit-halloween-bits-1.0/addons/kaykit_halloween_bits/Assets/gltf';

const loader = new GLTFLoader();
export const load = (url) => loader.loadAsync(url);

export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...o });
export const glowMat = (color) => new THREE.MeshBasicMaterial({ color });

export function makeRenderer(w, h) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(w, h); r.setClearColor(0x000000, 0);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  return r;
}

// Luz principal cálida arriba-izquierda, relleno frío y contraluz fuerte.
export function lights(scene, { key = 0xffe3c0, rim = 0x8fb4ff, fill = 0x9a86c8, ground = 0x2a1c30, rimI = 3.2 } = {}) {
  scene.add(new THREE.HemisphereLight(fill, ground, 1.5));
  const k = new THREE.DirectionalLight(key, 2.6); k.position.set(-4, 7, 6); scene.add(k);
  const b = new THREE.DirectionalLight(rim, rimI); b.position.set(6, 3, -5); scene.add(b);
  const u = new THREE.DirectionalLight(0xff7a3a, 0.35); u.position.set(1, -3, 3); scene.add(u);
}

// Sustituye solo los píxeles de piel del atlas (o tiñe todo si se pide).
export function retexture(root, { skin, tint, gray } = {}) {
  const done = new Map();
  root.traverse((o) => {
    if (!o.isMesh || !o.material.map) return;
    let m = done.get(o.material);
    if (!m) {
      const img = o.material.map.image, c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      const S = skin && new THREE.Color(skin).convertLinearToSRGB(), T = tint && new THREE.Color(tint).convertLinearToSRGB();
      for (let i = 0; i < p.length; i += 4) {
        const [r, gg, b] = [p[i], p[i + 1], p[i + 2]];
        const lum = (r * 0.3 + gg * 0.59 + b * 0.11) / 255;
        if (S && r > 205 && gg > 140 && gg < 222 && b > 105 && b < 195 && r - b > 55) {
          const k = lum / 0.74; p[i] = S.r * 255 * k; p[i + 1] = S.g * 255 * k; p[i + 2] = S.b * 255 * k;
        } else if (gray) {
          const v = lum * 255; p[i] = v * gray[0]; p[i + 1] = v * gray[1]; p[i + 2] = v * gray[2];
        } else if (T) { p[i] = r * T.r; p[i + 1] = gg * T.g; p[i + 2] = b * T.b; }
      }
      g.putImageData(d, 0, 0);
      const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.LinearFilter;
      m = o.material.clone(); m.map = t; done.set(o.material, m);
    }
    o.material = m;
  });
}

export function mesh(geo, material, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); return m; }
export const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 24, 18), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
export const cone = (r, h, m, x, y, z, rx = 0, ry = 0, rz = 0, seg = 12) => { const o = mesh(new THREE.ConeGeometry(r, h, seg), m, x, y, z); o.rotation.set(rx, ry, rz); return o; };
const UP = new THREE.Vector3(0, 1, 0);
// Segmento cónico entre dos puntos, con articulaciones redondeadas.
export function bone(a, b, r1, r2, m, group) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const c = mesh(new THREE.CylinderGeometry(r2, r1, d.length(), 16, 1, true), m);
  c.position.copy(A).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(UP, d.normalize());
  group.add(c, ball(r1, m, ...a), ball(r2, m, ...b));
}
// Membrana de ala: abanico desde el hombro hacia las puntas.
export function wing(skinColor, boneColor, span = 1.6) {
  const g = new THREE.Group();
  const pts = [[0, 0], [0.45, 0.62], [1.05, 0.85], [1.6, 0.55], [1.22, 0.28], [1.34, -0.22], [0.9, 0.02], [0.84, -0.48], [0.45, -0.14], [0.05, -0.45]].map(([x, y]) => [x * span / 1.6, y * span / 1.6]);
  const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  g.add(new THREE.Mesh(new THREE.ShapeGeometry(s), mat(skinColor, { side: THREE.DoubleSide, roughness: 0.6, emissive: skinColor, emissiveIntensity: 0.12 })));
  const bm = mat(boneColor), P = (i) => [pts[i][0], pts[i][1], 0.01], k = span / 1.6;
  bone(P(0), P(1), 0.09 * k, 0.07 * k, bm, g); bone(P(1), P(2), 0.07 * k, 0.05 * k, bm, g);
  [3, 5, 7].forEach((i) => bone(P(2), P(i), 0.04 * k, 0.012, bm, g));
  g.add(cone(0.05 * k, 0.22 * k, mat(0xe8dcc0), pts[2][0], pts[2][1] + 0.12 * k, 0));
  return g;
}

// Contorno oscuro alrededor de la silueta.
export function outline(src, px = 2, color = 'rgb(18,8,22)') {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext('2d');
  for (let a = 0; a < 16; a++) g.drawImage(src, Math.cos((a / 16) * 6.283) * px, Math.sin((a / 16) * 6.283) * px);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-over'; g.drawImage(src, 0, 0);
  return c;
}
export function alphaBox(cv) {
  const { width: w, height: h } = cv, d = cv.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}
