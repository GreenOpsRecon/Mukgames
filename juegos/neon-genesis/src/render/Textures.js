// Texturas pintadas proceduralmente (canvas) con estética anime "pintada a mano": todo original, sin assets externos.
import * as THREE from 'three';
import { ASSETS } from './Assets.js';

const cache = new Map();
const hex = (c) => '#' + new THREE.Color(c).getHexString();
const lerpHex = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
function rnd(seed) { let s = seed | 0 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
function tex(w, h, draw, { repeat = false, key } = {}) {
  if (key && cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (key) cache.set(key, t); return t;
}

/** Cara anime estilo "cel": ojos grandes con iris degradado, brillos, pestañas, cejas, rubor. Se pega en un parche esférico. */
export function faceTex(spec) {
  return tex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const eye = hex(spec.eye), eyeD = lerpHex(spec.eye, 0x080818, 0.7), eyeM = lerpHex(spec.eye, 0x101030, 0.35), brow = lerpHex(spec.hair, 0x000000, 0.35), lash = '#150c22';
    // rubor
    for (const x of [118, 394]) { const gr = g.createRadialGradient(x, 352, 2, x, 352, 52); gr.addColorStop(0, 'rgba(255,110,130,.38)'); gr.addColorStop(1, 'rgba(255,110,130,0)'); g.fillStyle = gr; g.fillRect(x - 60, 300, 120, 100); }
    for (const s of [-1, 1]) {
      const cx = 256 + s * 124, cy = 280, rx = 74, ry = 96;
      g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip();
      g.fillStyle = '#f7f4ff'; g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);                           // esclerótica
      const ir = g.createLinearGradient(0, cy - ry, 0, cy + ry); ir.addColorStop(0, eyeD); ir.addColorStop(0.5, eyeM); ir.addColorStop(1, eye);
      g.fillStyle = ir; g.beginPath(); g.ellipse(cx + s * -4, cy + 6, rx * 0.86, ry * 0.97, 0, 0, Math.PI * 2); g.fill();  // iris
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(cx - 4 * s, cy + ry * 0.58, rx * 0.62, ry * 0.26, 0, 0, Math.PI * 2); g.fill(); // reflejo inferior
      g.fillStyle = '#0a0612'; g.beginPath(); g.ellipse(cx - 4 * s, cy + 4, rx * 0.3, ry * 0.42, 0, 0, Math.PI * 2); g.fill();  // pupila
      g.fillStyle = 'rgba(8,4,20,.55)'; g.fillRect(cx - rx, cy - ry, rx * 2, 26);                      // sombra del párpado
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx - 20 * s, cy - 28, 17, 22, -0.3 * s, 0, Math.PI * 2); g.fill();     // brillo grande
      g.beginPath(); g.ellipse(cx + 22 * s, cy + 40, 8, 10, 0, 0, Math.PI * 2); g.fill();                                  // brillo pequeño
      g.restore();
      // contorno + pestañas superiores (trazo grueso con "ala" exterior)
      g.strokeStyle = lash; g.lineCap = 'round'; g.lineWidth = 11;
      g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
      g.lineWidth = 8; g.beginPath(); g.moveTo(cx + s * rx * 0.92, cy - 26); g.quadraticCurveTo(cx + s * (rx + 18), cy - 44, cx + s * (rx + 34), cy - 38); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0.1, Math.PI - 0.1); g.stroke();
      // ceja
      g.strokeStyle = brow; g.lineWidth = 9; g.beginPath(); g.moveTo(cx - s * 56, cy - ry - 30); g.quadraticCurveTo(cx, cy - ry - 52, cx + s * 58, cy - ry - 26); g.stroke();
    }
    g.fillStyle = 'rgba(150,70,80,.5)'; g.beginPath(); g.ellipse(256, 372, 6, 4, 0, 0, Math.PI * 2); g.fill();            // nariz
    g.strokeStyle = '#7a2e45'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(228, 432); g.quadraticCurveTo(256, 452, 284, 430); g.stroke(); // sonrisa
  }, { key: 'face' + hex(spec.eye) + hex(spec.hair) });
}

/** Mechones: raíz oscura → cuerpo → brillo "anillo de ángel" → punta teñida. */
export function strandTex(base, tip, key) {
  return tex(64, 256, (g, w, h) => {
    const r = rnd(7), b = new THREE.Color(base), t = new THREE.Color(tip), sh = new THREE.Color(base).multiplyScalar(0.55);
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#' + sh.getHexString()); gr.addColorStop(0.18, '#' + b.getHexString()); gr.addColorStop(0.62, '#' + b.getHexString());
    gr.addColorStop(0.8, lerpHex(base, tip, 0.55)); gr.addColorStop(1, '#' + t.getHexString());
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.08})`; g.lineWidth = 1 + r() * 2; const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 8, h); g.stroke(); }
    const hl = g.createLinearGradient(0, h * 0.22, 0, h * 0.42); hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(0.5, 'rgba(255,255,255,.55)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl; g.fillRect(0, h * 0.22, w, h * 0.2);
  }, { key: key || 'strand' + hex(base) + hex(tip) });
}
/** Casquete del pelo: sombra hacia la nuca y brillo en banda. */
export function hairCapTex(base) {
  return tex(256, 256, (g, w, h) => {
    const r = rnd(3); g.fillStyle = hex(base); g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(0,0,0,.25)'); sh.addColorStop(0.3, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(255,255,255,${0.04 + r() * 0.07})`; g.lineWidth = 1 + r() * 2; const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 20, h); g.stroke(); }
    const hl = g.createLinearGradient(0, h * 0.28, 0, h * 0.55); hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(0.5, 'rgba(255,255,255,.5)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.fillRect(0, h * 0.28, w, h * 0.27);
  }, { key: 'hcap' + hex(base) });
}
/** Tela con trama, costuras, ribetes de acento y degradado de sombra pintado. */
export function clothTex(base, accent, kind = 'cloth') {
  return tex(256, 256, (g, w, h) => {
    const r = rnd(11); g.fillStyle = hex(base); g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(255,255,255,.10)'); sh.addColorStop(0.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,12,.38)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.07; g.strokeStyle = '#000'; g.lineWidth = 1; for (let i = 0; i < h; i += 4) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } for (let i = 0; i < w; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } g.globalAlpha = 1;
    if (kind === 'cloth') {
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.setLineDash([10, 6]); for (const x of [w * 0.5]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.setLineDash([]);
      g.fillStyle = hex(accent); g.fillRect(0, h - 30, w, 6); g.fillRect(0, h - 18, w, 2); g.fillRect(0, 8, w, 3);
      g.globalAlpha = 0.5; g.fillStyle = hex(accent); for (let i = 0; i < 6; i++) { g.fillRect(20 + i * 40, 40 + (i % 2) * 20, 18, 3); } g.globalAlpha = 1;
    } else if (kind === 'dark') {
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
      g.fillStyle = hex(accent); g.globalAlpha = 0.8; g.fillRect(0, h - 14, w, 4); g.globalAlpha = 1;
    } else if (kind === 'skin') {
      const bl = g.createLinearGradient(0, 0, 0, h); bl.addColorStop(0, 'rgba(255,255,255,.10)'); bl.addColorStop(1, 'rgba(180,120,110,.10)'); g.fillStyle = bl; g.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.05})`; g.fillRect(r() * w, r() * h, 2, 2); }
  }, { key: 'cloth' + kind + hex(base) + hex(accent), repeat: true });
}
/** Mapa de detalle neutro (gris claro) que se multiplica por el color del material: paneles, remaches, rayones. */
export function detailTex(kind = 'armor') {
  return tex(256, 256, (g, w, h) => {
    const r = rnd(kind.length * 31);
    g.fillStyle = '#e6e6ee'; g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(1, 'rgba(0,0,30,.3)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(10,10,40,.55)'; g.lineWidth = 3;
    const px = kind === 'metal' ? 4 : 3; for (let i = 1; i < px; i++) { g.beginPath(); g.moveTo(0, i * h / px + (r() - 0.5) * 10); g.lineTo(w, i * h / px + (r() - 0.5) * 10); g.stroke(); }
    g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.5, h); g.stroke();
    g.fillStyle = 'rgba(10,10,40,.55)'; for (const x of [10, w - 10]) for (let y = 14; y < h; y += h / px) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1; for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 24, y + (r() - 0.5) * 10); g.stroke(); }
    g.fillStyle = 'rgba(255,200,40,.18)'; for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, h - 22); g.lineTo(x + 12, h - 22); g.lineTo(x + 24, h); g.lineTo(x + 12, h); g.fill(); }
  }, { key: 'detail' + kind, repeat: true });
}
/** Asfalto pintado: grano, grietas, marcas viales y charcos; devuelve [color, emisivo]. */
export function asphaltTex() {
  const map = tex(512, 512, (g, w, h) => {
    const r = rnd(5); const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1a1638'); gr.addColorStop(1, '#221c46'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) { g.fillStyle = `rgba(${40 + r() * 50},${35 + r() * 40},${90 + r() * 50},${0.1 + r() * 0.25})`; const s = 1 + r() * 4; g.fillRect(r() * w, r() * h, s, s); }
    g.strokeStyle = 'rgba(5,3,20,.7)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - 0.4) * 50; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = r() * w, y = r() * h, rr = 30 + r() * 40; const pg = g.createRadialGradient(x, y, 4, x, y, rr); pg.addColorStop(0, 'rgba(90,60,200,.35)'); pg.addColorStop(1, 'rgba(90,60,200,0)'); g.fillStyle = pg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    g.strokeStyle = '#0b0920'; g.lineWidth = 4; g.strokeRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,.16)'; g.fillRect(w / 2 - 3, 20, 6, 70); g.fillRect(w / 2 - 3, 150, 6, 70); g.fillRect(w / 2 - 3, 280, 6, 70); g.fillRect(w / 2 - 3, 410, 6, 70);
  }, { key: 'asphalt', repeat: true });
  const emi = tex(512, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a9bff'; g.globalAlpha = 0.55; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
    g.globalAlpha = 0.28; g.strokeStyle = '#ff3fb8'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  }, { key: 'asphaltE', repeat: true });
  return [map, emi];
}
/** Fachada: hormigón pintado con juntas, balcones, aire acondicionado, tuberías y manchas. */
export function facadeTex() {
  return tex(256, 256, (g, w, h) => {
    const r = rnd(21);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a2756'); gr.addColorStop(1, '#16142f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const ph = ASSETS.tex.panels?.image; if (ph) { g.globalAlpha = 0.9; g.drawImage(ph, 0, 0, w, h); g.globalAlpha = 1; g.fillStyle = 'rgba(30,24,88,.72)'; g.fillRect(0, 0, w, h); g.fillStyle = gr; g.globalAlpha = 0.35; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
    for (let i = 0; i < 1200; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '120,110,200' : '0,0,20'},${r() * 0.07})`; g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 5); }
    g.fillStyle = '#12102a'; for (let x = 0; x < 4; x++) g.fillRect(x * 64, 0, 3, h);                       // pilastras
    for (let y = 0; y < 4; y++) { g.fillStyle = '#0f0d24'; g.fillRect(0, y * 64 + 52, w, 4); g.fillStyle = 'rgba(160,150,255,.25)'; g.fillRect(0, y * 64 + 56, w, 2); }   // forjados con luz
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {                                               // marcos de ventana
      g.fillStyle = '#0c0a1e'; g.fillRect(x * 64 + 7, y * 64 + 9, 50, 46); g.fillStyle = '#26225a'; g.fillRect(x * 64 + 10, y * 64 + 12, 44, 40);
      if (r() < 0.3) { g.fillStyle = '#3a3670'; g.fillRect(x * 64 + 12, y * 64 + 44, 40, 6); g.fillStyle = '#16142f'; g.fillRect(x * 64 + 14, y * 64 + 46, 8, 4); }    // AC / persiana
    }
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(w - 6, 0); g.lineTo(w - 6, h); g.stroke();
    const st = g.createLinearGradient(0, h * 0.5, 0, h); st.addColorStop(0, 'rgba(0,0,0,0)'); st.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = st; g.fillRect(0, h * 0.5, w, h * 0.5);
  }, { key: 'facade', repeat: true });
}
