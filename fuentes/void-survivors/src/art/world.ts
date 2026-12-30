/** Escenario: suelo pintado por bioma y decorado con volumen. */
import type { BiomeDef } from '../data/content';
import { Ctx, INK, TAU, ellipse, eye, make, poly, rrect, shade, smooth, solid, stroke } from './kit';

export function rng(seed: number): () => number {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

export interface PropArt { w: number; h: number; r: number; draw: (c: Ctx) => void; } // origen en la base
export const PROPS: Record<string, PropArt> = {
  rock: { w: 110, h: 84, r: 34, draw(c) { solid(c, poly([-46, -6, -36, -44, -8, -62, 24, -54, 46, -28, 44, -2, 10, 8, -30, 6]), '#9aa0b4', 4, 10); stroke(c, [-8, -62, -2, -36, -36, -44], 2.5, '#6b7088', 0); stroke(c, [-2, -36, 30, -26], 2.5, '#6b7088', 0); solid(c, smooth([-40, -2, -26, -14, -14, -2, -26, 6]), '#7fc95a', 2.5, 3); } },
  lavarock: { w: 110, h: 84, r: 34, draw(c) { solid(c, poly([-46, -6, -34, -48, -4, -60, 28, -48, 46, -20, 40, 2, 4, 8, -32, 6]), '#5a4450', 4, 10); stroke(c, [-4, -58, -10, -36, 6, -22, -4, 4], 5, '#ff8a2a', 1.5); stroke(c, [-10, -36, -30, -20], 3.5, '#ffb52e', 1.2); stroke(c, [6, -22, 32, -14], 3.5, '#ffb52e', 1.2); } },
  tree: { w: 150, h: 180, r: 22, draw(c) { solid(c, smooth([-16, 4, -9, -30, -12, -86, 12, -86, 9, -30, 20, 4]), '#8a5a3c', 4, 7); for (const [x, y, r] of [[-36, -100, 36], [36, -102, 34], [0, -132, 42], [0, -92, 34]]) solid(c, ellipse(x, y, r, r * 0.9), '#3f9b52', 4, 10, [x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.18]); c.fillStyle = '#ff5d7a'; for (const [x, y] of [[-40, -104], [22, -138], [36, -94]]) { c.fill(ellipse(x, y, 6, 6)); } } },
  bush: { w: 96, h: 66, r: 0, draw(c) { for (const [x, y, r] of [[-24, -14, 20], [22, -16, 21], [0, -28, 25]]) solid(c, ellipse(x, y, r, r * 0.85), '#4fae4a', 3.5, 7); c.fillStyle = '#ffe14d'; for (const [x, y] of [[-20, -22], [8, -38], [26, -14]]) c.fill(ellipse(x, y, 4, 4)); } },
  crate: { w: 78, h: 80, r: 28, draw(c) { solid(c, rrect(-32, -62, 64, 64, 7), '#c9894a', 4, 8); solid(c, rrect(-23, -53, 46, 46, 3), '#dfa25e', 3, 4); stroke(c, [-22, -52, 22, -8], 7, '#c9894a'); for (const [x, y] of [[-27, -57], [27, -57], [-27, -3], [27, -3]]) solid(c, ellipse(x, y, 3, 3), '#5a5f75', 1.5, 0); } },
  shroom: { w: 140, h: 150, r: 24, draw(c) { solid(c, smooth([-20, 4, -13, -40, -16, -82, 16, -82, 13, -40, 22, 4]), '#efe0c4', 4, 8); const p = new Path2D(); p.moveTo(-64, -74); p.bezierCurveTo(-62, -160, 62, -160, 64, -74); p.quadraticCurveTo(0, -56, -64, -74); solid(c, p, '#d94fb5', 4.5, 13, [-28, -122, 17, 10]); for (const [x, y, r] of [[-30, -100, 10], [6, -130, 8], [32, -96, 12], [-4, -88, 6]]) solid(c, ellipse(x, y, r, r * 0.8), '#ffe3f6', 2.5, 0); } },
  tank: { w: 96, h: 140, r: 32, draw(c) { solid(c, rrect(-36, -22, 72, 24, 7), '#6b7a9c', 4, 6); solid(c, rrect(-29, -108, 58, 88, 22), '#7ff5dd', 4, 9, [-14, -82, 7, 24]); solid(c, ellipse(0, -58, 16, 20), '#3f9b7a', 3, 4); eye(c, -5, -64, 5, 'blink'); eye(c, 7, -64, 5, 'blink'); c.fillStyle = 'rgba(255,255,255,.7)'; for (const [x, y, r] of [[12, -88, 4], [-10, -36, 3], [16, -40, 5]]) c.fill(ellipse(x, y, r, r)); solid(c, rrect(-34, -122, 68, 20, 8), '#6b7a9c', 4, 5); } },
  console: { w: 110, h: 90, r: 32, draw(c) { solid(c, poly([-44, 2, -40, -40, 40, -40, 44, 2]), '#59678a', 4, 8); solid(c, rrect(-34, -76, 68, 40, 6), '#8fa6c9', 4, 5); solid(c, rrect(-27, -70, 54, 28, 4), '#12203c', 2.5, 0); stroke(c, [-22, -54, -12, -54, -6, -66, 2, -48, 8, -58, 22, -58], 2.5, '#5ff7e0', 0); for (const [x, col] of [[-22, '#ff4d6d'], [-6, '#ffd23f'], [10, '#5ff7e0']] as const) solid(c, ellipse(x, -22, 5, 4), col, 2, 0); } },
  pylon: { w: 70, h: 130, r: 18, draw(c) { solid(c, ellipse(0, -2, 26, 10), '#3d4562', 3.5, 4); solid(c, poly([-14, -4, -8, -82, 8, -82, 14, -4]), '#56618a', 4, 6); for (const y of [-26, -48, -68]) stroke(c, [-11, y, 11, y], 5, '#5ff7e0', 2); solid(c, ellipse(0, -98, 16, 16), '#b26bff', 4, 6, [-5, -104, 6, 4]); } },
  cactus: { w: 100, h: 140, r: 20, draw(c) { stroke(c, [-6, -48, -34, -52, -32, -88], 17, '#6bab52', 4); stroke(c, [6, -34, 32, -40, 32, -68], 15, '#6bab52', 4); solid(c, rrect(-16, -112, 32, 116, 16), '#7cc25c', 4, 8); stroke(c, [-5, -100, -5, -6], 2.5, '#4d8a3c', 0); stroke(c, [7, -96, 7, -6], 2.5, '#4d8a3c', 0); for (let i = 0; i < 5; i++) solid(c, ellipse(Math.cos(i * TAU / 5) * 7, -112 + Math.sin(i * TAU / 5) * 7, 6, 6), '#c6ff3d', 2, 0); } },
  bones: { w: 110, h: 70, r: 0, draw(c) { for (const [a, b] of [[-40, -6], [-20, 4], [14, -2]]) { stroke(c, [a, b, a + 30, b - 12], 6, '#efe3c6'); solid(c, ellipse(a, b, 6, 5), '#efe3c6', 2.5, 0); solid(c, ellipse(a + 30, b - 12, 6, 5), '#efe3c6', 2.5, 0); } solid(c, smooth([-4, -40, 14, -50, 32, -40, 26, -22, 22, -10, 8, -10, 4, -22]), '#f6ecd4', 3.5, 5); c.fillStyle = INK; c.fill(ellipse(8, -31, 5, 6)); c.fill(ellipse(23, -31, 5, 6)); } },
  barrel: { w: 76, h: 100, r: 28, draw(c) { solid(c, rrect(-28, -74, 56, 78, 14), '#e5c430', 4, 9); for (const y of [-60, -20]) stroke(c, [-27, y, 27, y], 5, '#8a7a2a'); solid(c, ellipse(0, -73, 26, 8), '#a8ff3d', 3.5, 0); solid(c, ellipse(0, -40, 13, 13), '#2a2a30', 2.5, 0); for (let i = 0; i < 3; i++) { c.fillStyle = '#e5c430'; c.beginPath(); c.moveTo(0, -40); c.arc(0, -40, 11, i * TAU / 3 - 0.5, i * TAU / 3 + 0.5); c.fill(); } c.fillStyle = 'rgba(168,255,61,.8)'; c.fill(ellipse(-10, -84, 5, 5)); c.fill(ellipse(8, -88, 3, 3)); } },
  crystal: { w: 100, h: 120, r: 24, draw(c) { solid(c, poly([-34, 2, -42, -40, -28, -52, -16, -6]), '#8d5cff', 3.5, 6); solid(c, poly([16, -4, 30, -66, 44, -52, 36, 2]), '#b26bff', 3.5, 6); solid(c, poly([-18, 4, -22, -72, 0, -106, 22, -70, 18, 4]), '#c28bff', 4, 10); stroke(c, [0, -102, 2, -4], 2.5, '#e9d6ff', 0); } },
  eyeplant: { w: 90, h: 120, r: 16, draw(c) { stroke(c, [0, 2, -18, -34, 2, -64], 9, '#4b2f8a', 4); stroke(c, [-4, -20, 16, -30, 26, -48], 6, '#4b2f8a', 3); solid(c, ellipse(28, -52, 10, 10), '#8d5cff', 3, 3); solid(c, ellipse(2, -76, 25, 23), '#6a3fc0', 4, 8); eye(c, 2, -76, 14, 'open', '#ff3d9e'); } },
};

/** Suelo completo de la arena en un solo lienzo (una sola llamada de dibujo). */
export function paintGround(b: BiomeDef, w: number, h: number, scale: number, seed: number): HTMLCanvasElement {
  const [cv, c] = make(w * scale, h * scale);
  const R = rng(seed);
  c.scale(scale, scale);
  const [base, light, dark] = b.ground;
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  // manchas de color grandes
  for (let i = 0; i < 260; i++) {
    const x = R() * w, y = R() * h, r = 40 + R() * 150;
    c.fillStyle = (R() > 0.5 ? light : dark) + '55';
    const pts: number[] = [];
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, rr = r * (0.6 + R() * 0.6); pts.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.65); }
    c.fill(smooth(pts));
  }
  // grano
  for (let i = 0; i < 5200; i++) {
    c.fillStyle = R() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.09)';
    c.fill(ellipse(R() * w, R() * h, 1 + R() * 3.5, 1 + R() * 2.5));
  }
  const lab = b.id === 'laboratorio';
  if (lab) {
    c.strokeStyle = 'rgba(10,14,30,.45)'; c.lineWidth = 4;
    for (let x = 0; x <= w; x += 160) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y <= h; y += 160) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.fillStyle = 'rgba(200,215,255,.3)';
    for (let x = 0; x <= w; x += 160) for (let y = 0; y <= h; y += 160) for (const [dx, dy] of [[12, 12], [-12, -12], [12, -12], [-12, 12]]) c.fill(ellipse(x + dx, y + dy, 3, 3));
    for (let i = 0; i < 16; i++) {
      const x = R() * w, y = R() * h;
      stroke(c, [x, y, x + 40 + R() * 160, y + (R() - 0.5) * 140, x + (R() - 0.5) * 320, y + 80 + R() * 120], 4, '#333c5e', 1.5);
    }
  }
  // grietas / lava
  const cracks = b.id === 'volcan' ? 46 : b.id === 'oscura' ? 30 : b.id === 'desierto' ? 40 : lab ? 0 : 14;
  for (let i = 0; i < cracks; i++) {
    let x = R() * w, y = R() * h, a = R() * TAU;
    const pts = [x, y];
    for (let k = 0; k < 6; k++) { a += (R() - 0.5) * 1.4; x += Math.cos(a) * 34; y += Math.sin(a) * 24; pts.push(x, y); }
    if (b.id === 'volcan') { stroke(c, pts, 9, 'rgba(255,110,30,.35)', 0); stroke(c, pts, 4, '#ff8a2a', 0); stroke(c, pts, 1.5, '#ffe14d', 0); }
    else if (b.id === 'oscura') { stroke(c, pts, 7, 'rgba(178,107,255,.3)', 0); stroke(c, pts, 2.5, '#b26bff', 0); }
    else stroke(c, pts, 2.5, 'rgba(0,0,0,.22)', 0);
  }
  // charcos / cráteres
  for (let i = 0; i < 7; i++) {
    const x = 80 + R() * (w - 160), y = 80 + R() * (h - 160), r = 26 + R() * 44;
    const col = { llanura: '#4a9fc4', bosque: '#5dffb0', laboratorio: '#232a44', desierto: '#9fd63a', volcan: '#ff7a1f', oscura: '#120a26' }[b.id]!;
    solid(c, ellipse(x, y, r * 1.12, r * 0.66), shade(base, -0.3), 0, 0);
    solid(c, ellipse(x, y + 2, r * 0.95, r * 0.52), col, 0, 0);
    c.fillStyle = 'rgba(0,0,0,.14)'; c.fill(ellipse(x + r * 0.12, y + r * 0.14, r * 0.6, r * 0.26));
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fill(ellipse(x - r * 0.3, y - r * 0.12, r * 0.3, r * 0.08));
  }
  // hierbas, flores y piedrecitas
  for (let i = 0; i < 1000; i++) {
    const x = R() * w, y = R() * h, k = R();
    if (k < 0.55 && !lab) {
      const col = R() > 0.5 ? b.flora : shade(b.flora, -0.3);
      for (let j = -2; j <= 2; j++) stroke(c, [x + j * 3, y, x + j * 5, y - 7, x + j * 7 + R() * 4, y - 12 - R() * 8 + Math.abs(j) * 3], 3, col, 0.9);
    } else if (k < 0.75) {
      const rx = 3 + R() * 6, ry = 2 + R() * 4;
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fill(ellipse(x, y + 2, rx, ry));
      c.fillStyle = lab ? '#6b77a0' : shade(base, 0.14); c.fill(ellipse(x, y, rx, ry));
    } else if (k < 0.84) {
      stroke(c, [x, y, x, y - 9], 2, shade(b.flora, -0.4), 0);
      const col = R() > 0.5 ? b.accent : '#ffffff';
      for (let j = 0; j < 5; j++) { c.fillStyle = col; c.fill(ellipse(x + Math.cos(j * TAU / 5) * 4, y - 10 + Math.sin(j * TAU / 5) * 4, 3, 3)); }
      c.fillStyle = '#ffb52e'; c.fill(ellipse(x, y - 10, 2.5, 2.5));
    } else if (k < 0.87) {
      c.save(); c.translate(x, y); c.rotate(R() * TAU);
      solid(c, rrect(-9, -4, 18, 8, 3), '#8b93ab', 2, 2); solid(c, ellipse(-8, 0, 5, 5), '#6b7390', 2, 0);
      c.restore();
    }
  }
  // borde de la arena
  const g = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
    const gr = c.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, b.edge); gr.addColorStop(1, b.edge + '00');
    c.fillStyle = gr; c.fillRect(rx, ry, rw, rh);
  };
  g(0, 0, 0, 140, 0, 0, w, 140); g(0, h, 0, h - 140, 0, h - 140, w, 140);
  g(0, 0, 140, 0, 0, 0, 140, h); g(w, 0, w - 140, 0, w - 140, 0, 140, h);
  return cv;
}
