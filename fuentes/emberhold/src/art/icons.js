import { TAU, poly, orb, limb, glow, canvasTexture } from './draw.js';

// Iconos originales 64x64
const I = {
  sword: (c) => { poly(c, [[50, 6], [58, 6], [58, 14], [26, 46], [18, 38]], '#dfe8f5'); limb(c, [[12, 36], [28, 52]], 6, '#c9962f'); limb(c, [[18, 46], [8, 56]], 6, '#6d4526'); },
  draw: (c) => { limb(c, [[18, 6], [40, 16], [46, 32], [40, 48], [18, 58]], 5, '#c9852f'); limb(c, [[18, 6], [18, 58]], 1.5, '#eee'); limb(c, [[8, 32], [52, 32]], 3, '#e8d0a0'); poly(c, [[50, 25], [62, 32], [50, 39]], '#dfe8f5'); },
  wing: (c) => { for (let i = 0; i < 3; i++) poly(c, [[10 + i * 8, 14 + i * 14], [56, 8 + i * 14], [40 + i * 4, 20 + i * 14]], '#bfe4ff'); },
  target: (c) => { orb(c, 32, 32, 26, 26, '#c22f3a'); orb(c, 32, 32, 17, 17, '#f4ecd5'); orb(c, 32, 32, 8, 8, '#c22f3a'); },
  range: (c) => { c.strokeStyle = '#ffd98a'; c.lineWidth = 5; c.setLineDash([7, 6]); c.beginPath(); c.arc(32, 52, 34, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.setLineDash([]); poly(c, [[52, 22], [62, 40], [44, 38]], '#ffd98a'); orb(c, 8, 46, 6, 6, '#dfe8f5'); },
  multi: (c) => { [-0.45, 0, 0.45].forEach((a) => { c.save(); c.translate(10, 32); c.rotate(a); limb(c, [[0, 0], [40, 0]], 3, '#e8d0a0'); poly(c, [[38, -7], [52, 0], [38, 7]], '#dfe8f5'); c.restore(); }); },
  fire: (c) => { glow(c, 32, 38, 32, '#ff6a1a99'); poly(c, [[32, 3], [46, 22], [44, 30], [53, 25], [52, 46], [40, 60], [24, 60], [12, 46], [14, 28], [22, 34], [20, 20]], '#ff6a1a'); poly(c, [[32, 24], [43, 46], [35, 57], [25, 56], [21, 46]], '#ffd23a', null); },
  ice: (c) => { glow(c, 32, 32, 32, '#6fd8ff99'); for (let i = 0; i < 6; i++) { c.save(); c.translate(32, 32); c.rotate(i * TAU / 6); limb(c, [[0, 0], [0, -26]], 4, '#cdf2ff'); limb(c, [[-7, -23], [0, -16], [7, -23]], 3, '#cdf2ff'); c.restore(); } },
  bolt: (c) => { glow(c, 32, 32, 32, '#b98cff99'); poly(c, [[36, 2], [12, 36], [28, 36], [22, 62], [52, 24], [35, 24], [46, 2]], '#f3e8ff', '#7a3ad0', 3); },
  pierce: (c) => { orb(c, 24, 32, 9, 20, '#77708c'); limb(c, [[4, 32], [56, 32]], 4, '#d9b8ff'); poly(c, [[50, 22], [63, 32], [50, 42]], '#d9b8ff'); },
  bomb: (c) => { orb(c, 29, 39, 21, 21, '#3a3348'); limb(c, [[40, 22], [48, 12], [56, 14]], 4, '#c9962f'); glow(c, 56, 13, 12, '#ffb13dff'); },
  heart: (c) => { glow(c, 32, 32, 32, '#ff4a6a66'); c.beginPath(); c.moveTo(32, 56); c.bezierCurveTo(2, 36, 6, 8, 22, 9); c.bezierCurveTo(29, 9, 32, 15, 32, 19); c.bezierCurveTo(32, 15, 35, 9, 42, 9); c.bezierCurveTo(58, 8, 62, 36, 32, 56); c.fillStyle = '#e8364f'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#3a0812'; c.stroke(); },
  shield: (c) => { poly(c, [[32, 4], [56, 13], [52, 42], [32, 60], [12, 42], [8, 13]], '#3f6fc4', '#dfe8f5', 3); poly(c, [[32, 16], [40, 32], [32, 46], [24, 32]], '#ffd98a'); },
  regen: (c) => { glow(c, 32, 32, 30, '#4aff8a66'); poly(c, [[24, 8], [40, 8], [40, 24], [56, 24], [56, 40], [40, 40], [40, 56], [24, 56], [24, 40], [8, 40], [8, 24], [24, 24]], '#4ad878'); },
  rune: (c) => { glow(c, 32, 32, 30, '#b98cff88'); orb(c, 32, 32, 23, 23, '#3a2a5c'); poly(c, [[32, 14], [47, 42], [17, 42]], null, '#e0c8ff', 3); orb(c, 32, 33, 5, 5, '#fff'); },
  time: (c) => { orb(c, 32, 32, 25, 25, '#e8d8a8'); limb(c, [[32, 32], [32, 15]], 4, '#3a2a20'); limb(c, [[32, 32], [45, 38]], 4, '#3a2a20'); },
  mana: (c) => { glow(c, 32, 32, 30, '#4ab0ff88'); poly(c, [[32, 4], [50, 24], [32, 60], [14, 24]], '#3f8fe8'); poly(c, [[32, 4], [32, 60], [14, 24]], '#a8dcff', null); },
  trap: (c) => { for (let i = 0; i < 4; i++) poly(c, [[6 + i * 13, 50], [13 + i * 13, 16], [20 + i * 13, 50]], '#cfd8e6'); poly(c, [[2, 48], [62, 48], [58, 58], [6, 58]], '#6d4526'); },
  barrier: (c) => { for (let i = 0; i < 4; i++) poly(c, [[5 + i * 14, 58], [5 + i * 14, 18], [12 + i * 14, 6], [19 + i * 14, 18], [19 + i * 14, 58]], '#8f6236'); limb(c, [[5, 40], [59, 40]], 5, '#3a3d4a'); },
  tower: (c) => { poly(c, [[18, 60], [21, 24], [43, 24], [46, 60]], '#8d85a2'); poly(c, [[14, 24], [50, 24], [50, 14], [43, 14], [43, 19], [36, 19], [36, 14], [28, 14], [28, 19], [21, 19], [21, 14], [14, 14]], '#a89fc0'); orb(c, 32, 40, 5, 8, '#ffd36a'); },
  note: (c) => { limb(c, [[24, 46], [24, 12], [50, 6], [50, 40]], 5, '#ffe6b0'); orb(c, 17, 47, 9, 7, '#ffe6b0'); orb(c, 43, 41, 9, 7, '#ffe6b0'); },
  sound: (c) => { poly(c, [[8, 23], [20, 23], [34, 9], [34, 55], [20, 41], [8, 41]], '#ffe6b0'); c.strokeStyle = '#ffe6b0'; c.lineWidth = 5; [11, 21].forEach((r) => { c.beginPath(); c.arc(36, 32, r, -0.8, 0.8); c.stroke(); }); },
  pause: (c) => { poly(c, [[16, 12], [27, 12], [27, 52], [16, 52]], '#ffe6b0'); poly(c, [[37, 12], [48, 12], [48, 52], [37, 52]], '#ffe6b0'); },
  lock: (c) => { c.strokeStyle = '#b9bfca'; c.lineWidth = 7; c.beginPath(); c.arc(32, 26, 13, Math.PI, 0); c.stroke(); poly(c, [[12, 28], [52, 28], [52, 58], [12, 58]], '#c9962f'); orb(c, 32, 41, 5, 5, '#2a1a10'); },
};

export function makeIcons(scene) {
  Object.entries(I).forEach(([k, fn]) => canvasTexture(scene, 'ic_' + k, 64, 64, fn));
}
