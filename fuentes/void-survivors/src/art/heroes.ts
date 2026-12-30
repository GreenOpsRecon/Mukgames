/** Los siete protagonistas. Coordenadas: origen en el centro, lienzo lógico de 96x96, pies en y≈36. */
import { Ctx, INK, ellipse, eye, mouth, poly, rrect, smooth, solid, stroke, TAU, type Mood } from './kit';

export interface Pose { step: number; mood: Mood; } // step: -1, 0, 1
export const HERO_SIZE = 96;

function feet(c: Ctx, step: number, color: string, dx = 13, y = 33, rx = 10, ry = 7): void {
  solid(c, ellipse(-dx + step * 3, y - Math.max(0, step) * 6, rx, ry), color, 3, 3);
  solid(c, ellipse(dx + step * 3, y - Math.max(0, -step) * 6, rx, ry), color, 3, 3);
}

const HEROES: Record<string, (c: Ctx, p: Pose) => void> = {
  zumbi(c, { step, mood }) {
    // antenas con bolitas
    stroke(c, [-12, -22, -22, -40, -26, -34], 3.5, '#f2b51d');
    stroke(c, [10, -23, 16, -44, 27, -38], 3.5, '#f2b51d');
    solid(c, ellipse(-26, -34, 6, 6), '#ff5d8f', 3, 2);
    solid(c, ellipse(27, -38, 7, 7), '#5ff7e0', 3, 2);
    feet(c, step, '#e8a317');
    solid(c, smooth([-30, -2, -24, -24, 0, -30, 24, -24, 30, -2, 27, 26, 0, 33, -27, 26]), '#ffd23f', 3.6, 8, [-13, -17, 11, 6]);
    c.fillStyle = '#f2a81d'; c.fill(ellipse(19, 14, 4, 3)); c.fill(ellipse(-21, 10, 3, 2.5));
    eye(c, -10, -7, 10.5, mood); eye(c, 12, -7, 8.5, mood);
    mouth(c, 2, 9, 9, mood === 'hurt' ? 'o' : 'open');
    // bracitos
    stroke(c, [-28, 6, -37, 10, -35, 18 + step * 2], 7, '#ffd23f');
    stroke(c, [28, 6, 37, 10, 35, 18 - step * 2], 7, '#ffd23f');
  },
  tuerca(c, { step, mood }) {
    stroke(c, [0, -32, 0, -42], 3, '#c9d6e8');
    solid(c, ellipse(0, -43, 5.5, 5.5), mood === 'hurt' ? '#ff4d4d' : '#ffdd33', 3, 2);
    feet(c, step, '#54627e', 14, 33, 11, 7);
    solid(c, rrect(-22, 8, 44, 24, 8), '#6d7d9c', 3.4, 5);
    solid(c, ellipse(0, 20, 7, 7), '#ff7a2f', 2.6, 2);
    solid(c, ellipse(-31, -9, 7, 10), '#ffa62b', 3, 3); solid(c, ellipse(31, -9, 7, 10), '#ffa62b', 3, 3);
    solid(c, rrect(-30, -33, 60, 46, 17), '#a9c4e4', 3.6, 8, [-17, -24, 11, 5]);
    solid(c, rrect(-22, -23, 44, 26, 11), '#16233f', 3, 0);
    c.fillStyle = mood === 'hurt' ? '#ff5d5d' : '#5ff7e0';
    for (const x of [-10, 10]) {
      if (mood === 'blink') c.fillRect(x - 6, -11, 12, 3);
      else if (mood === 'hurt') stroke(c, [x - 5, -15, x + 5, -5], 3.5, '#ff5d5d', 0), stroke(c, [x + 5, -15, x - 5, -5], 3.5, '#ff5d5d', 0);
      else { c.fill(ellipse(x, -10, 6, 7.5)); c.fillStyle = '#fff'; c.fill(ellipse(x - 2, -13, 2, 2)); c.fillStyle = '#5ff7e0'; }
    }
    stroke(c, [-22, 14, -34, 18 + step * 2], 7, '#8798b8'); stroke(c, [22, 14, 34, 18 - step * 2], 7, '#8798b8');
    solid(c, ellipse(-35, 19 + step * 2, 6, 6), '#ffa62b', 3, 2); solid(c, ellipse(35, 19 - step * 2, 6, 6), '#ffa62b', 3, 2);
  },
  brote(c, { step, mood }) {
    feet(c, step, '#9a6a3a', 12, 34, 9, 6);
    // hojas y flor
    solid(c, smooth([-2, -28, -34, -48, -40, -28, -16, -22]), '#3fbf4a', 3, 5);
    solid(c, smooth([2, -28, 30, -52, 42, -34, 14, -22]), '#56d65a', 3, 5);
    stroke(c, [-6, -26, -26, -36], 2, '#1f7a2c', 0); stroke(c, [6, -28, 30, -40], 2, '#1f7a2c', 0);
    for (let i = 0; i < 5; i++) solid(c, ellipse(Math.cos(i * TAU / 5) * 7, -36 + Math.sin(i * TAU / 5) * 7, 5.5, 5.5), '#ff7ad9', 2.4, 0);
    solid(c, ellipse(0, -36, 4.5, 4.5), '#ffe14d', 2.4, 0);
    solid(c, smooth([0, -30, 24, -18, 31, 10, 20, 31, 0, 35, -20, 31, -31, 10, -24, -18]), '#7fdd57', 3.6, 8, [-13, -15, 10, 6]);
    stroke(c, [-22, 24, -8, 30, -14, 34], 2, '#3b9137', 0); stroke(c, [22, 22, 10, 29, 16, 33], 2, '#3b9137', 0);
    eye(c, -10, -4, 9, mood, '#3b7a1e'); eye(c, 11, -4, 9, mood, '#3b7a1e');
    c.fillStyle = 'rgba(255,90,140,.5)'; c.fill(ellipse(-20, 9, 5, 3)); c.fill(ellipse(21, 9, 5, 3));
    mouth(c, 1, 10, 6, mood === 'hurt' ? 'o' : 'smile');
    stroke(c, [-29, 8, -40, 0 + step * 3, -40, -6 + step * 3], 5, '#5cbf45'); stroke(c, [29, 8, 40, 14, 38, 22 - step * 3], 5, '#5cbf45');
  },
  gruno(c, { step, mood }) {
    feet(c, step, '#6b39c4', 17, 33, 12, 8);
    solid(c, poly([-30, -18, -40, -46, -14, -30]), '#f4ead2', 3.2, 4);
    solid(c, poly([30, -18, 40, -46, 14, -30]), '#f4ead2', 3.2, 4);
    solid(c, smooth([-37, 0, -32, -24, -14, -34, 0, -30, 14, -34, 32, -24, 37, 0, 34, 24, 18, 35, -18, 35, -34, 24]), '#9b5cf6', 3.8, 9, [-19, -20, 12, 6]);
    eye(c, -13, -12, 8.5, mood === 'open' ? 'angry' : mood, '#ff9f1c'); eye(c, 13, -12, 8.5, mood === 'open' ? 'angry' : mood, '#ff9f1c');
    const m = new Path2D(); m.moveTo(-26, 4); m.quadraticCurveTo(0, 10, 26, 4); m.quadraticCurveTo(22, 29, 0, 29); m.quadraticCurveTo(-22, 29, -26, 4);
    solid(c, m, '#4a0f3a', 3, 0);
    c.save(); c.clip(m); c.fillStyle = '#ff6f91'; c.fill(ellipse(0, 29, 14, 9)); c.restore();
    for (const x of [-18, -6, 6, 18]) solid(c, poly([x - 5, 6, x + 5, 7, x, 14]), '#fff', 1.8, 0);
    for (const x of [-11, 11]) solid(c, poly([x - 4, 28, x + 4, 28, x, 20]), '#fff', 1.8, 0);
    stroke(c, [-34, 8, -45, 14, -40, 24 + step * 2], 9, '#8a49e8'); stroke(c, [34, 8, 45, 14, 40, 24 - step * 2], 9, '#8a49e8');
  },
  nova(c, { step, mood }) {
    // mochila propulsora
    solid(c, rrect(-34, -6, 18, 32, 8), '#8b97b5', 3, 4);
    solid(c, poly([-31, 26, -19, 26, -25, 36 + step * 3]), '#ffb52e', 2.4, 0);
    feet(c, step, '#3d4a6e', 11, 34, 9, 7);
    solid(c, smooth([-19, 4, 0, -2, 19, 4, 21, 28, 0, 33, -21, 28]), '#ff8a5c', 3.4, 6);
    solid(c, rrect(-8, 12, 16, 11, 3), '#f4ead2', 2.4, 2);
    c.fillStyle = '#5ff7e0'; c.fillRect(-5, 15, 4, 4); c.fillStyle = '#ff4d6d'; c.fillRect(2, 15, 4, 4);
    // casco burbuja con cara
    solid(c, ellipse(1, -15, 28, 26), '#cfe9ff', 3.6, 6);
    solid(c, smooth([-18, -12, -14, -31, 3, -36, 20, -28, 22, -8, 14, 5, -8, 6]), '#c4876b', 2.8, 5);
    solid(c, smooth([-20, -14, -18, -34, 4, -40, 24, -30, 22, -18, 10, -28, -8, -20]), '#5b2a86', 2.8, 4);
    eye(c, -5, -14, 6.5, mood, '#2a7fb8'); eye(c, 11, -14, 6.5, mood, '#2a7fb8');
    mouth(c, 4, -3, 4.5, mood === 'hurt' ? 'o' : 'smile');
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3.5; c.beginPath(); c.arc(1, -15, 22, Math.PI * 1.05, Math.PI * 1.4); c.stroke();
    solid(c, rrect(-17, 7, 36, 7, 3), '#e3eaf7', 2.6, 2);
    stroke(c, [-17, 14, -28, 20 + step * 3], 6, '#ff8a5c'); stroke(c, [18, 14, 30, 18 - step * 3], 6, '#ff8a5c');
    solid(c, ellipse(-29, 21 + step * 3, 5, 5), '#f4ead2', 2.6, 0); solid(c, ellipse(31, 19 - step * 3, 5, 5), '#f4ead2', 2.6, 0);
  },
  chispa(c, { step, mood }) {
    // cuerpo de llama eléctrica
    const w = step * 3;
    solid(c, smooth([w, -48, 10, -28, 26, -36, 24, -16, 34, -2, 27, 22, 0, 34, -27, 22, -34, -2, -22, -16, -28, -34, -9, -28]), '#38d8ff', 3.6, 0);
    solid(c, smooth([w * 0.6, -30, 13, -16, 24, 2, 18, 20, 0, 27, -18, 20, -24, 2, -12, -18]), '#b9f6ff', 0, 0);
    c.fillStyle = '#ffffff'; c.fill(ellipse(-6, -4, 14, 16));
    eye(c, -9, -3, 8, mood, '#2451d6'); eye(c, 11, -3, 8, mood, '#2451d6');
    mouth(c, 1, 11, 6, mood === 'hurt' ? 'o' : 'open');
    for (const s of [-1, 1]) {
      stroke(c, [s * 30, 8, s * 40, 4 + step * s * 4, s * 37, 14, s * 46, 16], 3, '#fff66b', 2);
      solid(c, ellipse(s * 12, 37 - Math.max(0, s * step) * 5, 7, 4.5), '#38d8ff', 2.8, 0);
    }
  },
  engra(c, { step, mood }) {
    // patas de araña de relojería
    for (const s of [-1, 1]) for (const [i, y] of [[0, 8], [1, 18]]) {
      const lift = (i === 0 ? s * step : -s * step) > 0 ? -6 : 0;
      stroke(c, [s * 20, y, s * (38 + i * 4), y - 8 + lift, s * (40 - i * 2), 34 + lift], 5, '#8d6a4a');
    }
    // llave de cuerda
    stroke(c, [0, -30, 0, -40], 4, '#ffd166');
    solid(c, ellipse(-8 - step * 2, -43, 7, 6), '#ffd166', 3, 2); solid(c, ellipse(8 + step * 2, -43, 7, 6), '#ffd166', 3, 2);
    // engranaje trasero
    const pts: number[] = [];
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + step * 0.15, r = i % 2 ? 29 : 37; pts.push(Math.cos(a) * r, Math.sin(a) * r - 2); }
    solid(c, poly(pts), '#b8762f', 3, 4);
    solid(c, ellipse(0, 0, 29, 29), '#e8a14a', 3.6, 8, [-12, -15, 10, 6]);
    solid(c, ellipse(1, -5, 15, 15), '#fff2d0', 3.4, 3);
    eye(c, 1, -5, 11, mood, '#d9480f');
    solid(c, rrect(-11, 14, 22, 8, 3), '#5a4030', 2.4, 0);
    for (let x = -6; x <= 6; x += 6) stroke(c, [x, 15, x, 21], 1.6, '#e8c07a', 0);
    c.fillStyle = INK; for (const [x, y] of [[-21, -10], [21, -10], [-20, 13], [20, 13]]) c.fill(ellipse(x, y, 2.2, 2.2));
  },
};

export function drawHero(c: Ctx, id: string, pose: Pose): void { HEROES[id](c, pose); }
