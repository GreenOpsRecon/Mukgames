// Texturas de la interfaz: piedra tallada, cuero, marcos dorados, medallones y gemas.
import { canvasTexture, shade, seeded } from '../art/draw.js';

const TAU = Math.PI * 2;
let noise;
function grain(c, x, y, w, h, alpha = 1) {
  if (!noise) {
    noise = document.createElement('canvas'); noise.width = noise.height = 160;
    const g = noise.getContext('2d'), rnd = seeded(91);
    for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() > 0.5 ? `rgba(255,240,255,${rnd() * 0.09})` : `rgba(0,0,0,${rnd() * 0.22})`; const r = 0.6 + rnd() * rnd() * 4; g.beginPath(); g.ellipse(rnd() * 160, rnd() * 160, r, r * 0.7, rnd() * 3, 0, TAU); g.fill(); }
  }
  c.save(); c.globalAlpha = alpha; c.fillStyle = c.createPattern(noise, 'repeat'); c.fillRect(x, y, w, h); c.restore();
}

// Rectángulo con las esquinas achaflanadas
function plate(c, x, y, w, h, k) {
  c.beginPath();
  c.moveTo(x + k, y); c.lineTo(x + w - k, y); c.quadraticCurveTo(x + w - k * 0.35, y + k * 0.35, x + w, y + k);
  c.lineTo(x + w, y + h - k); c.quadraticCurveTo(x + w - k * 0.35, y + h - k * 0.35, x + w - k, y + h);
  c.lineTo(x + k, y + h); c.quadraticCurveTo(x + k * 0.35, y + h - k * 0.35, x, y + h - k);
  c.lineTo(x, y + k); c.quadraticCurveTo(x + k * 0.35, y + k * 0.35, x + k, y);
  c.closePath();
}

function metal(c, x0, y0, x1, y1) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  [[0, '#fff0b8'], [0.2, '#d9a840'], [0.45, '#7a5018'], [0.62, '#f0cc6a'], [0.82, '#a8741f'], [1, '#5c3a10']].forEach(([s, col]) => g.addColorStop(s, col));
  return g;
}

function gem(c, x, y, r, color) {
  c.fillStyle = '#1a0a14'; c.beginPath(); c.arc(x, y, r + 2.5, 0, TAU); c.fill();
  c.fillStyle = metal(c, x - r, y - r, x + r, y + r); c.beginPath(); c.arc(x, y, r + 1.5, 0, TAU); c.fill();
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, shade(color, 0.35)); g.addColorStop(1, shade(color, -0.55));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 0.82, 0, TAU); c.fill();
}

// Voluta de esquina; (sx, sy) indica hacia dónde mira
function filigree(c, x, y, sx, sy, s) {
  c.save(); c.translate(x, y); c.scale(sx * s, sy * s); c.lineCap = 'round';
  const curl = () => {
    c.beginPath();
    c.moveTo(4, 58); c.bezierCurveTo(4, 22, 22, 4, 58, 4);
    c.moveTo(12, 40); c.bezierCurveTo(28, 40, 30, 22, 20, 22); c.bezierCurveTo(14, 22, 14, 30, 19, 30);
    c.moveTo(40, 12); c.bezierCurveTo(40, 28, 22, 30, 22, 20); c.bezierCurveTo(22, 14, 30, 14, 30, 19);
    c.stroke();
  };
  c.strokeStyle = '#1a0a14'; c.lineWidth = 6.5; curl();
  c.strokeStyle = metal(c, 0, 0, 56, 56); c.lineWidth = 3; curl();
  c.restore();
}

// Botón de piedra tallada engastada en oro
export function stoneTexture(scene, w, h, tint) {
  const key = `btn_${w}x${h}_${tint}`;
  canvasTexture(scene, key, w, h, (c) => {
    const rnd = seeded(w * 13 + h), k = Math.min(16, h * 0.28), b = h < 50 ? 3 : 4.5;
    plate(c, 1, 3, w - 2, h - 3, k); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill();
    plate(c, 1, 1, w - 2, h - 5, k); c.fillStyle = '#160a12'; c.fill();
    plate(c, 3, 3, w - 6, h - 9, k - 1); c.fillStyle = metal(c, 0, 0, w * 0.25, h); c.fill();
    const fx = 3 + b, fy = 3 + b, fw = w - 6 - b * 2, fh = h - 9 - b * 2;
    plate(c, fx - 1, fy - 1, fw + 2, fh + 2, k - 4); c.fillStyle = '#1a0a14'; c.fill();
    c.save(); plate(c, fx, fy, fw, fh, k - 5); c.clip();
    const g = c.createLinearGradient(0, fy, 0, fy + fh);
    g.addColorStop(0, shade(tint, 0.28)); g.addColorStop(0.5, tint); g.addColorStop(1, shade(tint, -0.48));
    c.fillStyle = g; c.fillRect(fx, fy, fw, fh);
    grain(c, fx, fy, fw, fh);
    // bisel
    c.fillStyle = 'rgba(255,245,220,.28)'; c.fillRect(fx, fy, fw, 3); c.fillRect(fx, fy, 3, fh);
    c.fillStyle = 'rgba(0,0,0,.38)'; c.fillRect(fx, fy + fh - 5, fw, 5); c.fillRect(fx + fw - 3, fy, 3, fh);
    for (let n = 0; n < 2; n++) {
      let x = n ? fx + fw - rnd() * 30 : fx + rnd() * 30, y = n ? fy : fy + fh;
      c.beginPath(); c.moveTo(x, y);
      for (let i = 0; i < 4; i++) { x += (rnd() - 0.5) * 14; y += (n ? 1 : -1) * (2 + rnd() * fh * 0.1); c.lineTo(x, y); }
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.2; c.stroke();
    }
    c.restore();
    if (w > 120) [[fx + 3, (h - 3) / 2], [w - fx - 3, (h - 3) / 2]].forEach(([x, y]) => gem(c, x, y, h < 50 ? 3 : 4.5, '#ffb13d'));
  });
  return key;
}

// Panel de cuero y pizarra con marco dorado; glow tiñe el interior
export function panelTexture(scene, w, h, glow = '#4a2a6a') {
  const key = `pnl_${w}x${h}_${glow}`;
  canvasTexture(scene, key, w, h, (c) => {
    const big = w > 400 && h > 250, b = big ? 9 : 5, k = big ? 26 : 16;
    plate(c, 0, 0, w, h, k); c.fillStyle = '#120812'; c.fill();
    plate(c, 2, 2, w - 4, h - 4, k - 1); c.fillStyle = metal(c, 0, 0, w * 0.3, h); c.fill();
    plate(c, b - 1, b - 1, w - 2 * b + 2, h - 2 * b + 2, k - 5); c.fillStyle = '#120812'; c.fill();
    c.save(); plate(c, b + 1, b + 1, w - 2 * b - 2, h - 2 * b - 2, k - 6); c.clip();
    const g = c.createRadialGradient(w / 2, 0, 0, w / 2, h * 0.3, Math.max(w, h) * 0.8);
    g.addColorStop(0, shade(glow, -0.15)); g.addColorStop(0.55, '#211330'); g.addColorStop(1, '#100818');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    grain(c, 0, 0, w, h, 0.5);
    c.shadowColor = '#000'; c.shadowBlur = 22; c.lineWidth = 12; c.strokeStyle = '#000'; plate(c, b - 6, b - 6, w - 2 * b + 12, h - 2 * b + 12, k); c.stroke();
    c.restore();
    plate(c, b + 7, b + 7, w - 2 * b - 14, h - 2 * b - 14, k - 8); c.strokeStyle = 'rgba(217,168,64,.4)'; c.lineWidth = 1.5; c.stroke();
    if (h >= 90) {
      const s = big ? 0.95 : 0.5, o = b - 3;
      [[o, o, 1, 1], [w - o, o, -1, 1], [o, h - o, 1, -1], [w - o, h - o, -1, -1]].forEach(([x, y, sx, sy]) => filigree(c, x, y, sx, sy, s));
      if (big) [[b + 4, b + 4], [w - b - 4, b + 4], [b + 4, h - b - 4], [w - b - 4, h - b - 4]].forEach(([x, y]) => gem(c, x, y, 7, '#c23a5a'));
    }
  });
  return key;
}

// Cartela de tela para los encabezados
export function ribbonTexture(scene, w, color = '#8a2438') {
  const h = 74, key = `rib_${w}_${color}`;
  canvasTexture(scene, key, w, h, (c) => {
    const tail = (x, d) => { c.beginPath(); c.moveTo(x, 18); c.lineTo(x - d * 44, 18); c.lineTo(x - d * 28, 44); c.lineTo(x - d * 44, 70); c.lineTo(x, 70); c.closePath(); c.fillStyle = shade(color, -0.45); c.fill(); c.strokeStyle = '#1a0a14'; c.lineWidth = 2; c.stroke(); };
    tail(62, 1); tail(w - 62, -1);
    plate(c, 42, 4, w - 84, 58, 10);
    const g = c.createLinearGradient(0, 4, 0, 62); g.addColorStop(0, shade(color, 0.25)); g.addColorStop(1, shade(color, -0.35));
    c.fillStyle = g; c.fill(); c.save(); c.clip(); grain(c, 0, 0, w, h); c.restore();
    c.strokeStyle = '#1a0a14'; c.lineWidth = 5; c.stroke(); c.strokeStyle = metal(c, 0, 0, 0, 62); c.lineWidth = 2.5; c.stroke();
    c.strokeStyle = 'rgba(255,220,150,.45)'; c.lineWidth = 1; plate(c, 50, 11, w - 100, 44, 8); c.stroke();
    gem(c, 56, 33, 6, '#ffb13d'); gem(c, w - 56, 33, 6, '#ffb13d');
  });
  return key;
}

// Anillo metálico con remaches (hechizos) y engaste para iconos (mejoras)
export function ringTexture(scene, r, color) {
  const d = (r + 8) * 2, key = `ring_${r}_${color}`;
  canvasTexture(scene, key, d, d, (c) => {
    const m = d / 2, disc = (rad, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(m, m, rad, 0, TAU); c.fill(); };
    disc(r + 7, '#140a10'); disc(r + 5.5, metal(c, m - r, m - r, m + r, m + r)); disc(r - 2, '#140a10');
    const g = c.createRadialGradient(m, m - r * 0.3, 0, m, m, r);
    g.addColorStop(0, shade(color, -0.1)); g.addColorStop(0.7, shade(color, -0.55)); g.addColorStop(1, '#0e0714');
    disc(r - 3.5, g);
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; c.beginPath(); c.arc(m, m, r - 7, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + TAU / 16; c.fillStyle = '#fff0b8'; c.beginPath(); c.arc(m + Math.cos(a) * (r + 1.8), m + Math.sin(a) * (r + 1.8), 1.9, 0, TAU); c.fill(); }
  });
  return key;
}

// Rombo de nivel, encendido o apagado
export function pipTexture(scene, on) {
  const key = on ? 'pip_on' : 'pip_off';
  canvasTexture(scene, key, 18, 18, (c) => {
    const d = (r) => { c.beginPath(); c.moveTo(9, 9 - r); c.lineTo(9 + r, 9); c.lineTo(9, 9 + r); c.lineTo(9 - r, 9); c.closePath(); };
    d(9); c.fillStyle = '#140a10'; c.fill(); d(7.5); c.fillStyle = on ? '#e8b040' : '#6a5a78'; c.fill();
    d(5); const g = c.createLinearGradient(4, 4, 14, 14); g.addColorStop(0, on ? '#fff8d0' : '#3a2c50'); g.addColorStop(1, on ? '#f08a18' : '#1c1228'); c.fillStyle = g; c.fill();
  });
  return key;
}
