/** Enemigos y jefes. Cada dibujo recibe k = 0|1 (ciclo de andar) y usa su propio radio lógico. */
import { Ctx, INK, TAU, ellipse, eye, mouth, poly, rrect, shade, smooth, solid, stroke } from './kit';

type Draw = (c: Ctx, k: number) => void;

function legs(c: Ctx, k: number, color: string, dx: number, y: number, rx = 7, ry = 5): void {
  solid(c, ellipse(-dx, y - (k ? 4 : 0), rx, ry), color, 2.8, 2);
  solid(c, ellipse(dx, y - (k ? 0 : 4), rx, ry), color, 2.8, 2);
}
const star = (cx: number, cy: number, n: number, r1: number, r2: number, a0 = 0) => {
  const p: number[] = [];
  for (let i = 0; i < n * 2; i++) { const a = a0 + i * Math.PI / n, r = i % 2 ? r2 : r1; p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  return poly(p);
};

/** size = lado del lienzo lógico */
export const MONSTERS: Record<string, { size: number; draw: Draw }> = {
  blorp: { size: 68, draw(c, k) {
    legs(c, k, '#6d35c9', 9, 22);
    solid(c, poly([-18, -10, -24, -28, -6, -18]), '#c9a2ff', 2.8, 3);
    solid(c, poly([18, -10, 24, -28, 6, -18]), '#c9a2ff', 2.8, 3);
    solid(c, smooth([-23, 0, -18, -18, 0, -22, 18, -18, 23, 0, 19, 19, 0, 24, -19, 19]), '#9b5cf6', 3.2, 6, [-9, -12, 8, 4]);
    eye(c, -8, -4, 8, 'angry'); eye(c, 9, -4, 7, 'angry');
    mouth(c, 1, 9, 8, k ? 'fangs' : 'grr');
  } },
  gelo: { size: 72, draw(c, k) {
    const s = k ? 3 : 0;
    solid(c, smooth([-26 - s, 24, -23, -6 + s, -10, -22 + s, 6, -24 + s, 22, -10 + s, 26 + s, 24, 0, 27]), '#4fe3c1', 3.2, 7, [-9, -10, 9, 5]);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(ellipse(13, 12, 3.5, 3.5)); c.fill(ellipse(-14, 15, 2.5, 2.5)); c.fill(ellipse(5, -15, 2, 2));
    eye(c, -8, 1, 7.5); eye(c, 9, 1, 7.5);
    mouth(c, 1, 12, 6, 'o');
  } },
  gelin: { size: 46, draw(c, k) {
    const s = k ? 2 : 0;
    solid(c, smooth([-15 - s, 13, -12, -6 + s, 0, -15 + s, 12, -6 + s, 15 + s, 13, 0, 16]), '#63f0cf', 2.8, 4, [-5, -6, 5, 3]);
    eye(c, -5, 2, 5, 'angry'); eye(c, 6, 2, 5, 'angry');
  } },
  zip: { size: 56, draw(c, k) {
    stroke(c, [-6, -12, -14, -24, -20, -18], 2.4, '#ff6b8b'); solid(c, ellipse(-20, -18, 3.5, 3.5), '#fff36b', 2, 0);
    legs(c, k, '#c93b60', 7, 19, 6, 4);
    solid(c, poly([-12, -2, -26, k ? -12 : 2, -12, 10]), '#ffb3c4', 2.4, 2);
    solid(c, poly([12, -2, 26, k ? -12 : 2, 12, 10]), '#ffb3c4', 2.4, 2);
    solid(c, smooth([0, -18, 15, -8, 13, 12, 0, 20, -13, 12, -15, -8]), '#ff6b8b', 3, 5, [-6, -9, 5, 3]);
    eye(c, 0, -3, 10, 'open', '#7b2ff7');
    mouth(c, 0, 11, 5, 'fangs');
  } },
  mutante: { size: 74, draw(c, k) {
    stroke(c, [-12, 12, -24, 18, -22 + (k ? 4 : -2), 30], 6, '#83b32e');
    stroke(c, [12, 12, 24, 18, 22 + (k ? -4 : 2), 30], 6, '#83b32e');
    stroke(c, [0, 16, 2, 24, k ? -5 : 5, 31], 6, '#83b32e');
    solid(c, smooth([-22, -4, -20, -20, -2, -16, 8, -28, 22, -14, 24, 8, 6, 20, -18, 14]), '#b6e34a', 3.2, 6, [-10, -12, 7, 4]);
    eye(c, -10, -5, 7, 'open', '#c0392b'); eye(c, 9, -13, 8.5, 'open', '#c0392b'); eye(c, 12, 4, 5.5, 'open', '#c0392b');
    mouth(c, -5, 7, 7, 'grr');
  } },
  bum: { size: 68, draw(c, k) {
    stroke(c, [0, -20, 6, -30, 14, -28], 3, '#6b4a2b');
    solid(c, star(15, -28, 6, k ? 9 : 6, 3, k), '#fff36b', 2, 0);
    legs(c, k, '#7a1d18', 9, 22);
    solid(c, ellipse(0, 2, 22, 22), k ? '#ff6a4a' : '#e8362a', 3.4, 7, [-9, -8, 8, 5]);
    solid(c, rrect(-7, -24, 14, 8, 2), '#5a5f75', 2.6, 2);
    eye(c, -8, 0, 7.5, 'angry', '#ffb52e'); eye(c, 9, 0, 7.5, 'angry', '#ffb52e');
    mouth(c, 0, 11, 9, 'grr');
  } },
  escupe: { size: 74, draw(c, k) {
    legs(c, k, '#b85a14', 13, 24, 8, 5);
    solid(c, smooth([-20, -16, 0, -26, 18, -18, 22, 6, 14, 24, -16, 24, -24, 6]), '#ff9a3c', 3.2, 7, [-9, -15, 8, 4]);
    for (const [x, y] of [[-16, -16], [14, -19], [17, 10]]) solid(c, ellipse(x, y, 4, 4), '#c6ff3d', 2.2, 1);
    eye(c, -8, -10, 7); eye(c, 8, -10, 7);
    // trompa cañón
    solid(c, ellipse(0, 10, k ? 12 : 10, k ? 11 : 9), '#ffc06a', 3, 3);
    solid(c, ellipse(0, 11, 6, k ? 6 : 4), '#4a0f3a', 2.4, 0);
  } },
  coraza: { size: 78, draw(c, k) {
    legs(c, k, '#4e5d7e', 16, 27, 9, 6);
    solid(c, smooth([-28, 14, -26, -14, -8, -28, 12, -28, 28, -12, 28, 14, 0, 24]), '#8ea2c8', 3.6, 7, [-12, -18, 10, 5]);
    stroke(c, [-22, -10, 0, -20, 22, -10], 3, shade('#8ea2c8', -0.4), 0);
    for (const [x, y] of [[-20, -4], [0, -19], [20, -4]]) solid(c, ellipse(x, y, 3, 3), '#e8eefc', 1.8, 0);
    solid(c, rrect(-16, -2, 32, 26, 11), '#ffb86b', 3.2, 5);
    eye(c, -7, 8, 6, 'angry'); eye(c, 8, 8, 6, 'angry');
    mouth(c, 0, 17, 6, 'grr');
  } },
  mole: { size: 120, draw(c, k) {
    legs(c, k, '#4d2a94', 24, 44, 15, 10);
    stroke(c, [-36, -2, -52, 12, -46, k ? 28 : 34], 15, '#6a3fc0'); stroke(c, [36, -2, 52, 12, 46, k ? 34 : 28], 15, '#6a3fc0');
    solid(c, smooth([-42, 6, -38, -28, -18, -44, 0, -38, 18, -44, 38, -28, 42, 6, 30, 40, -30, 40]), '#7a4bd1', 4, 11, [-20, -28, 14, 8]);
    solid(c, ellipse(0, 20, 26, 17), '#b794f6', 0, 4);
    solid(c, poly([-24, -38, -34, -54, -12, -42]), '#f4ead2', 3, 3); solid(c, poly([24, -38, 34, -54, 12, -42]), '#f4ead2', 3, 3);
    eye(c, -14, -18, 9, 'angry', '#ffdd33'); eye(c, 14, -18, 9, 'angry', '#ffdd33');
    mouth(c, 0, -1, 17, 'fangs');
  } },
  toro: { size: 86, draw(c, k) {
    legs(c, k, '#7d1f33', 17, 29, 10, 7);
    solid(c, smooth([-28, -4, -20, -24, 20, -24, 28, -4, 24, 22, 0, 30, -24, 22]), '#d9455f', 3.6, 8, [-12, -17, 10, 5]);
    for (const s of [-1, 1]) solid(c, smooth([s * 18, -18, s * 38, -20, s * 36, -38, s * 30, -26, s * 14, -26]), '#f4ead2', 3, 3);
    eye(c, -11, -6, 7.5, 'angry'); eye(c, 11, -6, 7.5, 'angry');
    solid(c, ellipse(0, 13, 17, 11), '#ff9db0', 3, 3);
    c.fillStyle = INK; c.fill(ellipse(-7, 12, 3, 4)); c.fill(ellipse(7, 12, 3, 4));
    c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.beginPath(); c.arc(0, 19, 7, 0.1, Math.PI - 0.1); c.stroke();
  } },
  nido: { size: 98, draw(c, k) {
    for (let i = 0; i < 6; i++) { const a = 0.3 + i * 0.5; stroke(c, [Math.cos(a) * 22, Math.sin(a) * 18 + 6, Math.cos(a) * 44, Math.sin(a) * 36 + (k && i % 2 ? 0 : 6)], 6, '#a83f9a'); }
    solid(c, smooth([-34, 8, -30, -24, 0, -38, 30, -24, 34, 8, 20, 30, -20, 30]), '#e86bd8', 3.8, 9, [-15, -24, 11, 6]);
    for (const [x, y, r] of [[-18, 10, 10], [17, 13, 9], [0, 19, 8]]) {
      solid(c, ellipse(x, y, r + (k ? 1 : 0), r), '#ffd6f5', 2.8, 3); c.fillStyle = '#7a2a8f'; c.fill(ellipse(x, y + 1, r * 0.35, r * 0.45));
    }
    eye(c, -12, -14, 8, 'angry', '#6c2bd9'); eye(c, 12, -14, 8, 'angry', '#6c2bd9');
    solid(c, poly([-20, -32, -14, -46, -8, -34, 0, -48, 8, -34, 14, -46, 20, -32]), '#ffcf33', 3, 3);
  } },
  dorado: { size: 72, draw(c, k) {
    legs(c, k, '#b07d0a', 10, 25, 8, 5);
    solid(c, smooth([-16, -12, -6, -20, 6, -20, 16, -12, 26, 12, 16, 25, -16, 25, -26, 12]), '#ffcf33', 3.4, 7, [-11, 0, 8, 6]);
    solid(c, poly([-12, -18, -18, -30, -4, -24, 4, -24, 18, -30, 12, -18]), '#ffe27a', 2.8, 2);
    stroke(c, [-12, -16, 12, -16], 4, '#a5640a');
    eye(c, -8, -4, 7); eye(c, 9, -4, 7);
    mouth(c, 0, 9, 7, 'open');
    solid(c, star(17, 10, 4, k ? 8 : 5, 2), '#ffffff', 0, 0);
  } },
  cardo: { size: 70, draw(c, k) {
    solid(c, star(0, 0, 11, 30, 19, k * 0.28), '#b78a4a', 3, 5);
    solid(c, ellipse(0, 1, 18, 18), '#d9ad63', 3, 5, [-7, -8, 6, 4]);
    eye(c, -6, -3, 6, 'angry'); eye(c, 7, -3, 6, 'angry');
    mouth(c, 0, 8, 7, 'grr');
  } },
  seta: { size: 74, draw(c, k) {
    legs(c, k, '#c9b48f', 9, 27, 7, 5);
    solid(c, rrect(-13, -2, 26, 28, 11), '#f4e6c8', 3, 4);
    const cap = new Path2D(); cap.moveTo(-31, 2); cap.bezierCurveTo(-32, -38, 32, -38, 31, 2); cap.quadraticCurveTo(0, k ? 10 : 4, -31, 2);
    solid(c, cap, '#ff5c7a', 3.4, 7, [-14, -18, 9, 5]);
    for (const [x, y, r] of [[-13, -15, 6], [10, -20, 4], [19, -6, 5]]) solid(c, ellipse(x, y, r, r * 0.85), '#fff2d0', 2, 0);
    eye(c, -6, 11, 5.5); eye(c, 7, 11, 5.5);
    mouth(c, 0, 19, 4, 'o');
  } },
  ojo: { size: 70, draw(c, k) {
    for (const s of [-1, 1]) solid(c, poly([s * 18, -4, s * 33, k ? -20 : -8, s * 30, k ? -4 : 8, s * 18, 8]), '#7d8fc4', 2.8, 3);
    stroke(c, [-8, 16, -12, 24, k ? -6 : -14, 31], 4, '#aab8de'); stroke(c, [8, 16, 12, 24, k ? 14 : 6, 31], 4, '#aab8de');
    solid(c, ellipse(0, 0, 22, 22), '#dfe9ff', 3.2, 6, [-9, -10, 7, 4]);
    eye(c, 0, 1, 14, 'open', '#ff3d6e', 0.15, 0.1);
    stroke(c, [-18, -15, 0, -24, 18, -15], 5, '#56618a');
  } },
  escorpion: { size: 82, draw(c, k) {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stroke(c, [s * 14, i * 8, s * 30, i * 10 - 4, s * 32, i * 12 + ((i + k) % 2 ? 6 : 10)], 4, '#a8701c');
    stroke(c, [0, 10, k ? 34 : 30, -12, 6, -32], 9, '#e0a32e');
    solid(c, poly([9, -37, -9, -30, 5, -24]), '#c6ff3d', 2.6, 2);
    for (const s of [-1, 1]) solid(c, smooth([s * 20, 6, s * 38, -8, s * 30, -20, s * 28, -9, s * 20, -16, s * 14, 0]), '#f0b642', 3, 3);
    solid(c, ellipse(0, 9, 21, 17), '#e0a32e', 3.4, 6, [-9, 1, 7, 4]);
    eye(c, -7, 6, 6, 'angry', '#4caf1f'); eye(c, 8, 6, 6, 'angry', '#4caf1f');
    mouth(c, 0, 17, 6, 'grr');
  } },
  brasa: { size: 66, draw(c, k) {
    solid(c, smooth([k ? 5 : -5, -31, 9, -14, 20, -20, 22, 4, 14, 22, -14, 22, -22, 4, -19, -20, -8, -14]), '#ff5a1f', 3.2, 0);
    solid(c, smooth([0, -16, 14, -2, 12, 15, -12, 15, -14, -2]), '#ffd23f', 0, 0);
    legs(c, k, '#7a2410', 8, 24, 6, 4);
    eye(c, -6, 2, 6, 'angry', '#c0261a'); eye(c, 7, 2, 6, 'angry', '#c0261a');
    mouth(c, 0, 11, 6, 'fangs');
  } },
  espectro: { size: 74, draw(c, k) {
    const s = k ? 4 : -4;
    solid(c, smooth([0, -30, 22, -18, 22, 10, 28 + s, 30, 12, 20, 4, 32 - s, -8, 20, -22 + s, 30, -22, 8, -22, -18]), '#4a3bb8', 3.4, 7, [-9, -18, 7, 5]);
    solid(c, smooth([0, -20, 15, -10, 13, 8, -13, 8, -15, -10]), '#0d0820', 0, 0);
    c.fillStyle = '#c6b4ff'; c.fill(ellipse(-6, -7, 4, 5.5)); c.fill(ellipse(7, -7, 4, 5.5));
    c.fillStyle = '#fff'; c.fill(ellipse(-6, -8, 1.8, 2.4)); c.fill(ellipse(7, -8, 1.8, 2.4));
    for (const t of [-1, 1]) solid(c, ellipse(t * 28, 6 + (k ? t * 3 : 0), 6, 7), '#7d6cff', 2.8, 2);
  } },
  gorrok: { size: 220, draw(c, k) {
    legs(c, k, '#8c3527', 48, 82, 27, 18);
    for (const s of [-1, 1]) {
      stroke(c, [s * 68, -8, s * 98, 24, s * 84, k ? 54 : 62], 28, '#b9503a', 4.5);
      solid(c, ellipse(s * 84, k ? 60 : 68, 21, 17), '#c95c43', 4.5, 6);
      for (const i of [-10, 0, 10]) solid(c, poly([s * 84 + i - 4, k ? 72 : 80, s * 84 + i + 4, k ? 72 : 80, s * 84 + i, k ? 86 : 94]), '#f4ead2', 2.6, 0);
    }
    for (let i = -2; i <= 2; i++) solid(c, poly([i * 26 - 15, -58, i * 30, -98 + Math.abs(i) * 12, i * 26 + 15, -58]), '#f2a93b', 4, 5);
    solid(c, smooth([-80, 8, -72, -48, -34, -74, 0, -66, 34, -74, 72, -48, 80, 8, 60, 72, -60, 72]), '#d9634a', 5.5, 18, [-40, -48, 26, 15]);
    solid(c, ellipse(0, 40, 48, 32), '#f0a37e', 0, 6);
    for (const s of [-1, 1]) solid(c, smooth([s * 44, -54, s * 90, -56, s * 92, -96, s * 76, -72, s * 36, -74]), '#f4ead2', 5, 7);
    eye(c, -26, -30, 17, 'angry', '#ffdd33'); eye(c, 26, -30, 17, 'angry', '#ffdd33');
    mouth(c, 0, 0, 40, 'fangs');
    for (const x of [-14, 14]) solid(c, poly([x - 7, 0, x + 7, 1, x, 16]), '#fff', 2.6, 0);
  } },
  trituron: { size: 252, draw(c, k) {
    for (const s of [-1, 1]) {
      solid(c, rrect(s * 62 - 24, 38, 48, 60, 18), '#3f4866', 5, 8);
      for (let y = 46; y < 94; y += 14) stroke(c, [s * 62 - 18, y + (k ? 6 : 0), s * 62 + 18, y + (k ? 6 : 0)], 5, '#20263c', 0);
      stroke(c, [s * 58, -14, s * 88, 2], 22, '#6b7a9c', 4.5);
      // sierras de brazo
      solid(c, star(s * 90, 10, 10, 30, 21, k * 0.3 * s), '#d7deee', 4, 5);
      solid(c, ellipse(s * 90, 10, 9, 9), '#ffa62b', 3.5, 2);
    }
    solid(c, rrect(-66, -40, 132, 108, 30), '#8fa6c9', 5.5, 16, [-40, -24, 22, 13]);
    for (const s of [-1, 1]) { solid(c, rrect(s * 46 - 15, -78, 30, 44, 8), '#59678a', 4.5, 6); solid(c, ellipse(s * 46, -76, 11, 8), '#1c1f33', 4, 0); }
    solid(c, rrect(-40, -62, 80, 48, 18), '#b8c9e6', 5, 8);
    solid(c, rrect(-30, -52, 60, 24, 10), '#1a2038', 4, 0);
    c.fillStyle = '#ff3d3d'; c.fill(ellipse(k ? 10 : -10, -40, 11, 8)); c.fillStyle = '#ffd1d1'; c.fill(ellipse(k ? 7 : -13, -43, 4, 3));
    solid(c, ellipse(0, 22, 27, 27), '#2a3150', 4.5, 0);
    solid(c, ellipse(0, 22, k ? 18 : 15, k ? 18 : 15), '#ff7a2f', 3.5, 5, [-6, 16, 6, 4]);
    for (let x = -28; x <= 28; x += 14) solid(c, rrect(x - 4, 55, 8, 9, 2), '#ffd23f', 2.4, 0);
  } },
  reina: { size: 260, draw(c, k) {
    for (let i = 0; i < 8; i++) {
      const s = i < 4 ? -1 : 1, j = i % 4, w = ((j + k) % 2) * 12 - 6;
      stroke(c, [s * 44, 24 + j * 8, s * (96 + j * 4), -26 + j * 30 + w, s * (112 - j * 8), 14 + j * 30 + w], 17, '#5a22b8', 4.5);
      solid(c, ellipse(s * (112 - j * 8), 16 + j * 30 + w, 9, 9), '#ff5fd2', 4, 3);
    }
    solid(c, smooth([-70, 30, -58, -40, -22, -66, 22, -66, 58, -40, 70, 30, 44, 96, 0, 116, -44, 96]), '#8b3dff', 6, 20, [-34, -36, 22, 14]);
    for (const [x, y, r] of [[-38, 54, 16], [38, 54, 16], [0, 82, 20]]) { solid(c, ellipse(x, y, r, r), '#ff8ae0', 4, 6, [x - 6, y - 6, 6, 4]); c.fillStyle = '#4a0f6a'; c.fill(ellipse(x, y + 2, r * 0.3, r * 0.5)); }
    solid(c, poly([-52, -48, -70, -116, -34, -78, -18, -124, 0, -82, 18, -124, 34, -78, 70, -116, 52, -48]), '#ffcf33', 5.5, 9);
    for (const x of [-18, 18]) solid(c, ellipse(x, -86, 6, 8), '#5ff7e0', 3.5, 2);
    eye(c, -28, -28, 16, 'angry', '#00e5c3'); eye(c, 28, -28, 16, 'angry', '#00e5c3'); eye(c, 0, -46, 12, 'angry', '#ff3d6e');
    mouth(c, 0, -2, 32, 'fangs');
    stroke(c, [-22, 0, -30, 20 + (k ? 6 : 0)], 7, '#ff8ae0'); stroke(c, [22, 0, 30, 20 + (k ? 0 : 6)], 7, '#ff8ae0');
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 60, 3.6, 4.3); c.stroke();
    void TAU;
  } },
};
