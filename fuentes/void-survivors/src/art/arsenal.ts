/** Armas (apuntando a la derecha, lienzo 72x72), proyectiles e iconos de objetos (lienzo 64x64). */
import { Ctx, INK, TAU, ellipse, poly, rrect, smooth, solid, stroke } from './kit';

const barrel = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => solid(c, rrect(x, y, w, h, h / 3), col, 3, 3);
const grip = (c: Ctx, x: number, y: number) => solid(c, poly([x - 5, y, x + 6, y, x + 2, y + 16, x - 9, y + 14]), '#5a4a6a', 3, 3);
const lamp = (c: Ctx, x: number, y: number, r: number, col: string) => solid(c, ellipse(x, y, r, r), col, 2.6, 2, [x - r * 0.3, y - r * 0.4, r * 0.35, r * 0.25]);
const gearPath = (n: number, r1: number, r2: number) => {
  const p: number[] = [];
  for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, r = i % 2 ? r2 : r1; p.push(Math.cos(a) * r, Math.sin(a) * r); }
  return poly(p);
};

export const WEAPON_ART: Record<string, (c: Ctx) => void> = {
  pistola(c) { grip(c, -8, 3); solid(c, smooth([-22, -10, 8, -14, 18, -6, 18, 6, 4, 10, -20, 8]), '#ff5d7a', 3.2, 4, [-10, -8, 8, 3]); barrel(c, 14, -7, 18, 10, '#d9e2f5'); lamp(c, -4, -3, 6, '#7df9ff'); },
  trabuco(c) { grip(c, -14, 4); barrel(c, -26, -8, 26, 16, '#a0622d'); solid(c, poly([-2, -7, 30, -17, 30, 15, -2, 8]), '#ffd23f', 3.2, 4); solid(c, ellipse(30, -1, 5, 15), '#3a2a44', 3, 0); for (const x of [-20, -10]) lamp(c, x, -8, 3.4, '#c9d3e8'); },
  plasma(c) { grip(c, -12, 5); solid(c, rrect(-24, -12, 34, 22, 10), '#3fae7a', 3.2, 4); barrel(c, 6, -7, 20, 13, '#d9e2f5'); lamp(c, -8, -12, 11, '#8dffb0'); lamp(c, 28, -1, 7, '#5cff8d'); },
  canon(c) { grip(c, -12, 8); solid(c, rrect(-28, -15, 40, 28, 12), '#8d6bd9', 3.4, 5, [-20, -10, 9, 4]); solid(c, poly([8, -13, 32, -20, 32, 18, 8, 11]), '#ffb52e', 3.2, 4); solid(c, ellipse(31, -1, 6, 18), '#fff2a8', 3, 2); lamp(c, -10, -2, 8, '#ff7a2f'); },
  cohete(c) { grip(c, -10, 8); barrel(c, -30, -13, 54, 24, '#6b8f4e'); solid(c, ellipse(24, -1, 6, 12), '#2e3a26', 3, 0); solid(c, poly([22, -8, 36, -1, 22, 7]), '#ff5a3d', 3, 2); solid(c, rrect(-32, -16, 9, 30, 3), '#ffd23f', 3, 2); lamp(c, -2, -13, 4.5, '#ff4d4d'); },
  ballesta(c) { grip(c, -14, 3); barrel(c, -26, -5, 48, 10, '#46639a'); stroke(c, [6, -26, 26, -10, 18, 0], 6, '#7df9ff'); stroke(c, [6, 26, 26, 10, 18, 0], 6, '#7df9ff'); stroke(c, [6, -26, -6, 0, 6, 26], 1.6, '#ffffff', 0); solid(c, poly([14, -4, 34, 0, 14, 4]), '#fff', 2.4, 0); },
  orbe(c) { barrel(c, -28, -4, 36, 9, '#6b5a8a'); for (const s of [-1, 1]) stroke(c, [6, 0, 12, s * 22, 26, s * 15], 6, '#d9b36a'); lamp(c, 17, 0, 13, '#6fb7ff'); stroke(c, [10, -5, 17, 2, 14, 6, 24, 9], 2, '#fff', 0); },
  espada(c) { barrel(c, -30, -5, 16, 10, '#5a4a6a'); solid(c, rrect(-16, -13, 8, 26, 3), '#ffd23f', 3, 2); solid(c, smooth([-8, -8, 20, -8, 36, 0, 20, 8, -8, 8]), '#8affff', 3.2, 4); stroke(c, [-4, -2, 24, -2], 3, '#ffffff', 0); },
  sierra(c) { solid(c, gearPath(12, 31, 23), '#e3e9f7', 3.2, 5); solid(c, ellipse(0, 0, 15, 15), '#ffd23f', 3, 3); lamp(c, 0, 0, 6, '#ff5a3d'); for (let i = 0; i < 3; i++) stroke(c, [Math.cos(i * TAU / 3) * 9, Math.sin(i * TAU / 3) * 9, Math.cos(i * TAU / 3) * 13, Math.sin(i * TAU / 3) * 13], 2, INK, 0); },
  cuchillas(c) { for (const [y, l] of [[-13, 24], [0, 34], [13, 24]]) { solid(c, smooth([-22, y, -4, y - 8, l, y, -4, y + 5]), '#d9e6ff', 2.8, 3); stroke(c, [-18, y, l - 10, y], 1.6, '#7f95c4', 0); } lamp(c, -22, 0, 6, '#c77dff'); },
  martillo(c) { barrel(c, -32, -4, 44, 9, '#8d6a4a'); solid(c, rrect(6, -22, 28, 44, 8), '#c9a2ff', 3.4, 5, [13, -13, 7, 5]); solid(c, rrect(10, -5, 20, 10, 3), '#ffd23f', 2.6, 2); for (const y of [-24, 18]) solid(c, rrect(10, y, 20, 7, 3), '#8b97b5', 2.6, 2); },
  dron(c) { for (const s of [-1, 1]) { solid(c, ellipse(-2, s * 22, 17, 6), '#d9f4ff', 2.4, 0); stroke(c, [-2, s * 8, -2, s * 21], 4, '#4a4160'); } solid(c, ellipse(0, 0, 20, 15), '#ffe14d', 3.2, 5, [-8, -7, 7, 4]); for (const x of [-9, 1]) stroke(c, [x, -12, x, 12], 4.5, INK, 0); solid(c, ellipse(13, -1, 7, 8), '#fff', 2.6, 0); c.fillStyle = INK; c.fill(ellipse(15, 0, 3.4, 4)); barrel(c, 8, 9, 18, 6, '#6b7a9c'); },
  rayo(c) { barrel(c, -32, -4, 46, 8, '#3d5a9e'); solid(c, poly([8, -10, 34, -20, 22, -4, 34, -4, 10, 18, 18, 2, 8, 2]), '#fff36b', 3, 3); lamp(c, 8, 0, 9, '#9be7ff'); solid(c, rrect(-18, -7, 8, 14, 3), '#ffd23f', 2.6, 2); },
  llamas(c) { grip(c, -10, 6); solid(c, rrect(-30, -20, 24, 16, 8), '#d9455f', 3, 3); barrel(c, -22, -6, 36, 16, '#5d6785'); barrel(c, 12, -3, 16, 10, '#b8c2da'); solid(c, smooth([28, -6, 36, 2, 28, 10, 26, 2]), '#ffb52e', 2.4, 0); },
  minas(c) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; stroke(c, [0, 2, Math.cos(a) * 24, 2 + Math.sin(a) * 20], 6, '#6b7a9c'); } solid(c, ellipse(0, 2, 20, 17), '#3f4866', 3.2, 5, [-8, -6, 7, 4]); lamp(c, 0, -3, 8, '#ff4d4d'); },
  torreta(c) { for (const s of [-1, 1]) stroke(c, [-4, 6, s * 18 - 4, 28], 6, '#4a5578'); barrel(c, 2, -12, 30, 9, '#c9d3e8'); barrel(c, 2, 0, 30, 9, '#c9d3e8'); solid(c, ellipse(-6, -2, 18, 18), '#8ad1ff', 3.4, 5, [-13, -10, 6, 4]); lamp(c, -3, -5, 6, '#ff4d6d'); },
  rail(c) { grip(c, -16, 4); barrel(c, -30, -11, 30, 21, '#5b3a8e'); barrel(c, -4, -11, 40, 7, '#d9e2f5'); barrel(c, -4, 4, 40, 7, '#d9e2f5'); for (const x of [4, 14, 24]) solid(c, rrect(x, -5, 5, 10, 2), '#ff6bf2', 2, 0); lamp(c, -18, -1, 6, '#ff6bf2'); },
  disco(c) { solid(c, ellipse(0, 0, 29, 29), '#57f2c2', 3.4, 6, [-12, -13, 10, 6]); solid(c, ellipse(0, 0, 17, 17), '#2b5d63', 3, 0); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; solid(c, poly([Math.cos(a) * 26, Math.sin(a) * 26, Math.cos(a + 0.45) * 38, Math.sin(a + 0.45) * 38, Math.cos(a + 0.5) * 26, Math.sin(a + 0.5) * 26]), '#e9fff8', 2.4, 0); } lamp(c, 0, 0, 7, '#ffd23f'); },
};

export const ICONS: Record<string, (c: Ctx) => void> = {
  heart(c) { const p = new Path2D(); p.moveTo(0, 22); p.bezierCurveTo(-36, -2, -20, -30, 0, -13); p.bezierCurveTo(20, -30, 36, -2, 0, 22); solid(c, p, '#ff4d6d', 3.4, 6, [-10, -10, 7, 5]); },
  regen(c) { ICONS.heart(c); solid(c, poly([-4, -10, 5, -10, 5, -3, 12, -3, 12, 6, 5, 6, 5, 13, -4, 13, -4, 6, -11, 6, -11, -3, -4, -3]), '#b8ffcb', 2.6, 0); },
  fang(c) { solid(c, smooth([-18, -22, 18, -22, 10, 4, 0, 26, -10, 4]), '#fff6e6', 3.4, 6); solid(c, ellipse(8, 16, 6, 8), '#e8243f', 2.6, 2); },
  fist(c) { solid(c, rrect(-20, -14, 36, 30, 10), '#ffb36b', 3.4, 6); for (const x of [-18, -9, 0, 9]) solid(c, rrect(x, -20, 10, 16, 5), '#ffc58a', 2.8, 3); solid(c, rrect(-12, 2, 28, 11, 5), '#ffc58a', 2.8, 2); solid(c, rrect(-16, 14, 28, 11, 3), '#ff5d7a', 3, 3); },
  flame(c) { solid(c, smooth([2, -28, 14, -10, 22, -14, 20, 14, 0, 27, -20, 14, -18, -6, -8, 0]), '#ff7a2f', 3.4, 0); solid(c, smooth([1, -6, 11, 10, 0, 21, -11, 10]), '#ffe14d', 0, 0); },
  clock(c) { solid(c, ellipse(0, 2, 24, 24), '#ffd23f', 3.4, 5); solid(c, ellipse(0, 2, 17, 17), '#fff', 2.8, 0); stroke(c, [0, -9, 0, 2, 9, 7], 3.6, INK, 0); solid(c, rrect(-6, -29, 12, 7, 2), '#ff4d6d', 2.8, 2); },
  target(c) { solid(c, ellipse(0, 0, 25, 25), '#ff4d6d', 3.4, 4); solid(c, ellipse(0, 0, 17, 17), '#fff', 2, 0); solid(c, ellipse(0, 0, 9, 9), '#ff4d6d', 2, 0); stroke(c, [2, -2, 22, -22], 4, '#ffd23f'); },
  burst(c) { const p: number[] = []; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = i % 2 ? 14 : 28; p.push(Math.cos(a) * r, Math.sin(a) * r); } solid(c, poly(p), '#ffb52e', 3, 4); solid(c, ellipse(0, 0, 10, 10), '#fff36b', 2.4, 0); },
  range(c) { solid(c, poly([-26, 8, -2, -10, 8, 4, -18, 20]), '#8d6a4a', 3, 4); solid(c, poly([-4, -14, 18, -27, 27, -11, 8, 5]), '#ffd23f', 3, 4); solid(c, ellipse(23, -19, 5, 9, -0.55), '#7df9ff', 2.6, 0); stroke(c, [-8, 12, -12, 27], 4, '#5a4a6a'); },
  arrow(c) { stroke(c, [-22, 18, 12, -14], 8, '#d9a35c'); solid(c, poly([2, -24, 27, -27, 22, -2]), '#d9e6ff', 3, 3); solid(c, poly([-27, 12, -16, 12, -10, 22, -18, 27]), '#ff4d6d', 2.8, 2); },
  multi(c) { for (const [x, y] of [[-14, 10], [2, -4], [17, -18]]) { solid(c, ellipse(x, y, 10, 10), '#7df9ff', 3, 4, [x - 3, y - 4, 3, 2]); stroke(c, [x - 16, y + 12, x - 10, y + 7], 3, '#fff', 1.6); } },
  boot(c) { solid(c, smooth([-18, -24, 4, -24, 6, -2, 26, 6, 26, 20, -18, 20]), '#4cc3ff', 3.4, 5); solid(c, rrect(-20, 17, 48, 9, 4), '#fff', 3, 2); stroke(c, [-14, -14, 2, -14], 3, '#fff', 0); solid(c, poly([-20, -8, -32, -14, -28, -4, -33, 2, -20, 4]), '#fff', 2.4, 0); },
  wind(c) { for (const [y, l, col] of [[-14, 14, '#bfefff'], [0, 24, '#ffffff'], [14, 8, '#8fdcff']] as const) stroke(c, [-24, y, l, y, l - 2, y - 11], 6, col); },
  shield(c) { solid(c, smooth([0, -28, 24, -18, 21, 8, 0, 29, -21, 8, -24, -18]), '#8ea2c8', 3.4, 6); solid(c, smooth([0, -17, 13, -10, 11, 6, 0, 17, -11, 6, -13, -10]), '#ffd23f', 2.8, 3); },
  clover(c) { stroke(c, [0, 4, 4, 18, 14, 26], 4, '#3b9137'); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.78; solid(c, ellipse(Math.cos(a) * 12, Math.sin(a) * 12 - 3, 12, 11, a), '#6fdd5c', 3, 3); } },
  magnet(c) { const p = new Path2D(); p.arc(0, 0, 25, 0, Math.PI); p.lineTo(-25, -20); p.lineTo(-10, -20); p.lineTo(-10, 0); p.arc(0, 0, 10, Math.PI, 0, true); p.lineTo(10, -20); p.lineTo(25, -20); p.closePath(); solid(c, p, '#ff4d6d', 3.4, 5); for (const x of [-25, 10]) solid(c, rrect(x, -26, 15, 12, 2), '#e3e9f7', 3, 2); },
  gem(c) { solid(c, poly([-12, -24, 12, -24, 24, -8, 0, 27, -24, -8]), '#4dff88', 3.4, 7); stroke(c, [-22, -8, 22, -8], 2, '#c8ffd9', 0); stroke(c, [-12, -22, -6, -8, 0, 24], 2, '#c8ffd9', 0); },
  star(c) { const p: number[] = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 12 : 27; p.push(Math.cos(a) * r, Math.sin(a) * r + 2); } solid(c, poly(p), '#ffd23f', 3.4, 5, [-6, -7, 6, 4]); },
  cookie(c) { solid(c, ellipse(0, 0, 25, 24), '#d9a35c', 3.4, 6); for (const [x, y] of [[-10, -9], [9, -5], [-4, 10], [12, 11]]) solid(c, ellipse(x, y, 4.5, 4), '#6b3d1f', 2, 0); },
  bandage(c) { c.save(); c.rotate(-0.7); solid(c, rrect(-30, -11, 60, 22, 11), '#ffc58a', 3.4, 4); solid(c, rrect(-10, -11, 20, 22, 2), '#ffe2bd', 2.6, 2); c.restore(); solid(c, ellipse(-5, -3, 3, 3.5), INK, 0, 0); solid(c, ellipse(5, -3, 3, 3.5), INK, 0, 0); },
  mug(c) { stroke(c, [14, -6, 30, -2, 14, 14], 6, '#e3e9f7'); solid(c, rrect(-20, -12, 36, 36, 8), '#ff6f91', 3.4, 6); solid(c, ellipse(-2, -12, 18, 5), '#6b3d1f', 3, 0); stroke(c, [-8, -20, -2, -24, -8, -30], 3, '#fff', 1.4); stroke(c, [6, -20, 12, -24, 6, -30], 3, '#fff', 1.4); },
  book(c) { solid(c, rrect(-22, -24, 42, 48, 5), '#8d5cff', 3.4, 5); solid(c, rrect(-12, -24, 34, 44, 3), '#fff6e6', 3, 3); for (let y = -14; y < 16; y += 8) stroke(c, [-5, y, 14, y], 2.6, '#8d5cff', 0); },
  bolt(c) { solid(c, poly([4, -30, -20, 4, -4, 4, -8, 30, 22, -8, 4, -8, 14, -30]), '#ffe14d', 3.4, 5); },
  bullet(c) { c.save(); c.rotate(-0.7); solid(c, rrect(-24, -12, 24, 24, 4), '#d9a35c', 3.2, 4); solid(c, smooth([0, -13, 18, -9, 28, 0, 18, 9, 0, 13]), '#e3e9f7', 3.2, 4); c.restore(); },
  gear(c) { solid(c, gearPath(9, 28, 20), '#8ea2c8', 3.4, 5); solid(c, ellipse(0, 0, 8, 8), '#1c2440', 3, 0); },
  crown(c) { solid(c, poly([-26, 18, -28, -16, -12, -3, 0, -25, 12, -3, 28, -16, 26, 18]), '#ffcf33', 3.4, 5); solid(c, ellipse(0, 7, 5, 6), '#c77dff', 2.6, 2); },
  egg(c) { solid(c, smooth([0, -29, 18, -12, 22, 10, 0, 27, -22, 10, -18, -12]), '#ff8a5c', 3.4, 6, [-8, -12, 6, 8]); stroke(c, [-20, 4, -8, -4, 2, 6, 12, -3, 21, 5], 4, '#ffe14d', 0); },
  skull(c) { solid(c, smooth([-24, -6, -18, -24, 0, -28, 18, -24, 24, -6, 14, 10, 12, 24, -12, 24, -14, 10]), '#f4ead2', 3.4, 5); c.fillStyle = INK; c.fill(ellipse(-10, -4, 7, 8)); c.fill(ellipse(10, -4, 7, 8)); c.fill(poly([0, 4, -4, 12, 4, 12])); for (const x of [-5, 5]) stroke(c, [x, 17, x, 23], 2.4, INK, 0); },
  trophy(c) { for (const s of [-1, 1]) stroke(c, [s * 14, -16, s * 30, -14, s * 10, 4], 5, '#ffcf33'); solid(c, smooth([-18, -26, 18, -26, 14, 0, 0, 10, -14, 0]), '#ffd23f', 3.4, 5); solid(c, rrect(-5, 6, 10, 14, 2), '#ffcf33', 3, 2); solid(c, rrect(-16, 18, 32, 9, 3), '#8d6a4a', 3, 2); },
  lock(c) { stroke(c, [-12, 0, -12, -24, 12, -24], 7, '#c9d3e8'); stroke(c, [12, -24, 14, -20, 12, 0], 7, '#c9d3e8'); solid(c, rrect(-20, -6, 40, 32, 8), '#8ea2c8', 3.4, 5); solid(c, ellipse(0, 7, 5, 5), INK, 0, 0); stroke(c, [0, 8, 0, 17], 4, INK, 0); },
  // habilidades
  phase(c) { ICONS.wind(c); solid(c, ellipse(12, 0, 13, 13), '#ffd23f', 3, 4); },
  barrier(c) { solid(c, ellipse(0, 0, 27, 27), '#7fd1ff', 3.4, 6, [-10, -12, 10, 6]); ICONS.gear(c); },
  roots(c) { for (const [a, b, d] of [[-22, -12, -20], [0, 6, -28], [22, 10, -16]]) stroke(c, [0, 26, a, b, d === -28 ? 0 : a * 0.6, d], 7, '#6fdd5c'); },
  devour(c) { solid(c, ellipse(0, 0, 27, 27), '#9b5cf6', 3.4, 6); solid(c, smooth([-20, -2, 20, -2, 12, 18, -12, 18]), '#4a0f3a', 3, 0); for (const x of [-12, 0, 12]) solid(c, poly([x - 5, -2, x + 5, -2, x, 8]), '#fff', 2, 0); },
  airstrike(c) { ICONS.target(c); solid(c, poly([-6, -30, 6, -30, 0, -6]), '#e3e9f7', 3, 2); },
  storm(c) { solid(c, ellipse(0, 0, 27, 27), '#38d8ff', 3.4, 6); ICONS.bolt(c); },
  overclock(c) { ICONS.gear(c); c.save(); c.scale(0.7, 0.7); ICONS.bolt(c); c.restore(); },
};
