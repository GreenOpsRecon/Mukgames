/** Kit de dibujo "cartoon a mano": contorno grueso, sombra de celda, brillo y ojos expresivos. */
export type Ctx = CanvasRenderingContext2D;
export const INK = '#1a1026';
export const TAU = Math.PI * 2;

export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  else { r *= 1 + f; g *= 1 + f; b = b * (1 + f) + 40 * -f; }
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

export function make(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w); c.height = Math.ceil(h);
  const x = c.getContext('2d')!;
  x.lineJoin = 'round'; x.lineCap = 'round';
  return [c, x];
}

export const ellipse = (x: number, y: number, rx: number, ry: number, rot = 0) => {
  const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p;
};
export const rrect = (x: number, y: number, w: number, h: number, r: number) => {
  const p = new Path2D();
  r = Math.min(r, w / 2, h / 2);
  p.moveTo(x + r, y);
  p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r);
  p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r);
  p.closePath(); return p;
};
export const poly = (pts: number[]) => {
  const p = new Path2D();
  p.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]);
  p.closePath(); return p;
};
/** Forma suave que pasa cerca de los puntos (silueta orgánica). */
export const smooth = (pts: number[]) => {
  const p = new Path2D(), n = pts.length / 2;
  const X = (i: number) => pts[((i + n) % n) * 2], Y = (i: number) => pts[((i + n) % n) * 2 + 1];
  p.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2);
  for (let i = 1; i <= n; i++) p.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
  p.closePath(); return p;
};

/** Rellena con sombra de celda y brillo y perfila con tinta. */
export function solid(c: Ctx, path: Path2D, color: string, line = 3.2, depth = 5, gloss?: [number, number, number, number]): void {
  c.save();
  c.fillStyle = depth ? shade(color, -0.28) : color;
  c.fill(path);
  if (depth) {
    c.clip(path);
    c.translate(-depth * 0.7, -depth);
    c.fillStyle = color;
    c.fill(path);
  }
  c.restore();
  if (gloss) {
    c.save(); c.clip(path);
    c.fillStyle = 'rgba(255,255,255,.38)';
    c.fill(ellipse(gloss[0], gloss[1], gloss[2], gloss[3], -0.6));
    c.restore();
  }
  if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(path); }
}

export function stroke(c: Ctx, pts: number[], width: number, color: string, outline = 3): void {
  const p = new Path2D();
  p.moveTo(pts[0], pts[1]);
  if (pts.length === 6) p.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
  else for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]);
  if (outline) { c.strokeStyle = INK; c.lineWidth = width + outline * 2; c.stroke(p); }
  c.strokeStyle = color; c.lineWidth = width; c.stroke(p);
}

export type Mood = 'open' | 'blink' | 'hurt' | 'angry';
export function eye(c: Ctx, x: number, y: number, r: number, mood: Mood = 'open', iris = INK, lookX = 0.2, lookY = 0.1): void {
  if (mood === 'blink') { stroke(c, [x - r, y, x, y + r * 0.7, x + r, y], 2.6, INK, 0); return; }
  if (mood === 'hurt') {
    const d = x < 0 ? 1 : -1;
    stroke(c, [x - r * d * 0.8, y - r * 0.7, x + r * d * 0.6, y, x - r * d * 0.8, y + r * 0.7], 3, INK, 0); return;
  }
  solid(c, ellipse(x, y, r, r * 1.1), '#ffffff', 2.6, 0);
  c.fillStyle = iris;
  c.fill(ellipse(x + lookX * r, y + lookY * r, r * 0.55, r * 0.62));
  c.fillStyle = INK;
  c.fill(ellipse(x + lookX * r, y + lookY * r, r * 0.36, r * 0.42));
  c.fillStyle = '#fff';
  c.fill(ellipse(x + lookX * r - r * 0.18, y + lookY * r - r * 0.24, r * 0.17, r * 0.17));
  if (mood === 'angry') {
    const d = x < 0 ? 1 : -1;
    stroke(c, [x - r * 1.1 * d, y - r * 1.45, x + r * 0.9 * d, y - r * 0.65], 4, INK, 0);
  }
}

export function mouth(c: Ctx, x: number, y: number, w: number, kind: 'smile' | 'open' | 'fangs' | 'o' | 'grr'): void {
  if (kind === 'smile') { stroke(c, [x - w, y, x, y + w * 0.9, x + w, y], 2.8, INK, 0); return; }
  if (kind === 'o') { solid(c, ellipse(x, y + 2, w * 0.55, w * 0.7), '#5a1440', 2.4, 0); return; }
  if (kind === 'grr') {
    const p = rrect(x - w, y - w * 0.3, w * 2, w * 0.8, 3);
    solid(c, p, '#fff', 2.4, 0);
    for (let i = -0.5; i <= 0.5; i += 0.5) stroke(c, [x + i * w, y - w * 0.3, x + i * w, y + w * 0.5], 1.4, INK, 0);
    return;
  }
  const p = new Path2D();
  p.moveTo(x - w, y); p.quadraticCurveTo(x, y + w * 0.1, x + w, y);
  p.quadraticCurveTo(x + w * 0.6, y + w * 1.25, x, y + w * 1.25);
  p.quadraticCurveTo(x - w * 0.6, y + w * 1.25, x - w, y);
  solid(c, p, '#5a1440', 2.6, 0);
  c.save(); c.clip(p);
  c.fillStyle = '#ff6f91'; c.fill(ellipse(x, y + w * 1.2, w * 0.6, w * 0.45));
  c.restore();
  if (kind === 'fangs') for (const s of [-1, 1]) solid(c, poly([x + s * w * 0.7, y, x + s * w * 0.3, y + 1, x + s * w * 0.48, y + w * 0.55]), '#fff', 1.6, 0);
}

/** Halo radial aditivo para proyectiles, botín y luces. */
export function glow(size: number, color: string, core = true): HTMLCanvasElement {
  const [cv, c] = make(size, size);
  const h = size / 2;
  const g = c.createRadialGradient(h, h, 0, h, h, h);
  g.addColorStop(0, core ? '#ffffff' : color + 'cc');
  g.addColorStop(core ? 0.25 : 0.1, color + 'dd');
  g.addColorStop(0.6, color + '44');
  g.addColorStop(1, color + '00');
  c.fillStyle = g; c.fillRect(0, 0, size, size);
  return cv;
}
