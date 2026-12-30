export const TAU = Math.PI * 2;
export const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
export function canvasTexture(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, w, h);
  draw(t.context, w, h);
  t.refresh();
  return t;
}
export function poly(c, pts, fill, stroke = 'rgba(14,6,18,.85)', lw = 2.5) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
// Volumen: elipse con luz arriba-izquierda, sombra y contorno.
export function orb(c, x, y, rx, ry, color, rot = 0, line = true) {
  const g = c.createRadialGradient(x - rx * 0.35, y - ry * 0.45, 1, x, y, Math.max(rx, ry) * 1.15);
  g.addColorStop(0, shade(color, 0.38)); g.addColorStop(0.55, color); g.addColorStop(1, shade(color, -0.55));
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = g; c.fill();
  if (line) { c.strokeStyle = 'rgba(14,6,18,.85)'; c.lineWidth = 2.5; c.stroke(); }
}
// Extremidad articulada con contorno.
export function limb(c, pts, w, color) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  const path = () => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
  path(); c.strokeStyle = 'rgba(14,6,18,.85)'; c.lineWidth = w + 4; c.stroke();
  path(); c.strokeStyle = color; c.lineWidth = w; c.stroke();
  c.save(); c.translate(-w * 0.14, -w * 0.18); path(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = w * 0.35; c.stroke(); c.restore();
}
export function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
export function seeded(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }
