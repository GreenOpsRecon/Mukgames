/** Hornea todo el arte en atlas (menos cambios de textura = más FPS) y ofrece imágenes para la interfaz. */
import Phaser from 'phaser';
import { CHARACTERS, ENEMIES, WEAPONS } from '../data/content';
import { ICONS, WEAPON_ART } from './arsenal';
import { HERO_SIZE, drawHero, type Pose } from './heroes';
import { Ctx, INK, ellipse, glow, hex, make, poly, smooth, solid, stroke } from './kit';
import { MONSTERS } from './monsters';
import { PROPS } from './world';

export const RES = 2;

function sprite(w: number, h: number, ox: number, oy: number, draw: (c: Ctx) => void, scale = RES): HTMLCanvasElement {
  const [cv, c] = make(w * scale, h * scale);
  c.scale(scale, scale); c.translate(ox, oy);
  draw(c);
  return cv;
}

const POSES: Record<string, Pose> = {
  idle: { step: 0, mood: 'open' }, blink: { step: 0, mood: 'blink' }, hurt: { step: 0, mood: 'hurt' },
  w0: { step: 1, mood: 'open' }, w1: { step: -1, mood: 'open' },
};
export const heroCanvas = (id: string, pose = 'idle') => sprite(HERO_SIZE, HERO_SIZE, 48, 52, (c) => drawHero(c, id, POSES[pose]));
export const enemyCanvas = (id: string, k = 0) => sprite(MONSTERS[id].size, MONSTERS[id].size, MONSTERS[id].size / 2, MONSTERS[id].size / 2, (c) => MONSTERS[id].draw(c, k));
export const weaponCanvas = (id: string) => sprite(80, 80, 40, 40, WEAPON_ART[id]);
export const iconCanvas = (id: string) => sprite(68, 68, 34, 34, ICONS[id]);

const urlCache = new Map<string, string>();
/** data URL para usar el mismo arte en la interfaz HTML */
export function art(kind: 'hero' | 'enemy' | 'weapon' | 'icon', id: string): string {
  const key = kind + ':' + id;
  let u = urlCache.get(key);
  if (!u) {
    const cv = kind === 'hero' ? heroCanvas(id) : kind === 'enemy' ? enemyCanvas(id) : kind === 'weapon' ? weaponCanvas(id) : iconCanvas(id);
    u = cv.toDataURL(); urlCache.set(key, u);
  }
  return u;
}

function fxSprites(add: (k: string, c: HTMLCanvasElement) => void): void {
  // proyectiles
  add('p_bullet', sprite(34, 16, 17, 8, (c) => { solid(c, ellipse(0, 0, 13, 5), '#ff7a95', 2.4, 0); c.fillStyle = '#fff'; c.fill(ellipse(3, -1, 7, 2)); }));
  add('p_pew', sprite(24, 12, 12, 6, (c) => { solid(c, ellipse(0, 0, 8, 3.5), '#ffe14d', 2, 0); c.fillStyle = '#fff'; c.fill(ellipse(2, 0, 4, 1.4)); }));
  add('p_pellet', sprite(18, 18, 9, 9, (c) => { solid(c, poly([-6, -3, 0, -7, 6, -3, 6, 4, 0, 7, -6, 4]), '#ffd23f', 2.2, 2); }));
  add('p_plasma', sprite(32, 32, 16, 16, (c) => { solid(c, ellipse(0, 0, 11, 11), '#5cff8d', 2.6, 3); c.fillStyle = '#eaffef'; c.fill(ellipse(-3, -3, 4, 4)); }));
  add('p_cannon', sprite(64, 64, 32, 32, (c) => { solid(c, ellipse(0, 0, 25, 25), '#ffb52e', 3, 5); solid(c, ellipse(-4, -4, 14, 14), '#fff2a8', 0, 0); c.fillStyle = '#fff'; c.fill(ellipse(-8, -8, 6, 6)); }));
  add('p_rocket', sprite(44, 26, 22, 13, (c) => { solid(c, poly([-16, -10, -6, -5, -6, 5, -16, 10]), '#ff5a3d', 2.4, 0); solid(c, smooth([-12, -6, 8, -7, 19, 0, 8, 7, -12, 6]), '#e3e9f7', 2.6, 3); c.fillStyle = '#ff5a3d'; c.fill(ellipse(10, 0, 3, 6)); }));
  add('p_bolt', sprite(48, 16, 24, 8, (c) => { stroke(c, [-18, 0, 12, 0], 4, '#7df9ff', 2); solid(c, poly([8, -6, 22, 0, 8, 6]), '#fff', 2, 0); solid(c, poly([-22, -6, -12, 0, -22, 6]), '#7df9ff', 2, 0); }));
  add('p_orb', sprite(56, 56, 28, 28, (c) => { solid(c, ellipse(0, 0, 19, 19), '#6fb7ff', 3, 4); stroke(c, [-14, -6, -3, 0, -8, 7, 13, 10], 2.5, '#fff', 0); stroke(c, [4, -15, 2, -4, 12, -2], 2.5, '#fff', 0); }));
  add('p_enemy', sprite(28, 28, 14, 14, (c) => { solid(c, ellipse(0, 0, 10, 10), '#ff3d6e', 3, 3); c.fillStyle = '#ffd1dc'; c.fill(ellipse(-3, -3, 3.5, 3.5)); }));
  add('p_blade', sprite(40, 18, 20, 9, (c) => { solid(c, smooth([-17, 0, -4, -7, 18, 0, -4, 5]), '#d9e6ff', 2.2, 2); }));
  add('slash', sprite(200, 200, 100, 100, (c) => {
    const p = new Path2D(); p.arc(0, 0, 96, -1.1, 1.1); p.arc(-22, 0, 86, 0.95, -0.95, true); p.closePath();
    c.fillStyle = 'rgba(160,255,255,.75)'; c.fill(p); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 92, -1, 1); c.stroke();
  }, 1));
  add('gem', sprite(26, 28, 13, 14, (c) => { solid(c, poly([-5, -10, 5, -10, 10, -3, 0, 11, -10, -3]), '#4dff88', 2.6, 4); c.fillStyle = '#e8fff0'; c.fill(poly([-4, -8, 0, -8, -3, -2, -7, -3])); }));
  add('gembig', sprite(36, 38, 18, 19, (c) => { solid(c, poly([-8, -15, 8, -15, 15, -4, 0, 16, -15, -4]), '#36e8ff', 3, 5); c.fillStyle = '#eaffff'; c.fill(poly([-6, -12, 0, -12, -4, -3, -11, -5])); }));
  add('fruit', sprite(34, 36, 17, 20, (c) => { solid(c, ellipse(0, 0, 12, 11), '#ff5d7a', 2.8, 4, [-4, -4, 4, 3]); stroke(c, [0, -9, 3, -16], 2.5, '#6b4a2b'); solid(c, ellipse(8, -14, 6, 3.5, 0.5), '#6fdd5c', 2, 0); }));
  add('chest', sprite(52, 46, 26, 24, (c) => { solid(c, smooth([-21, -4, -18, -18, 18, -18, 21, -4]), '#8d5cff', 3, 4); solid(c, poly([-21, -5, 21, -5, 19, 17, -19, 17]), '#6a3fc0', 3, 4); solid(c, ellipse(0, -3, 5.5, 6), '#ffd23f', 2.6, 2); }));
  add('shadow', sprite(80, 36, 40, 18, (c) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 38); g.addColorStop(0, 'rgba(10,5,20,.55)'); g.addColorStop(1, 'rgba(10,5,20,0)'); c.scale(1, 0.42); c.fillStyle = g; c.fillRect(-40, -40, 80, 80); }, 1));
  add('dot', sprite(16, 16, 8, 8, (c) => { c.fillStyle = '#fff'; c.fill(ellipse(0, 0, 7, 7)); }, 1));
  add('chunk', sprite(20, 20, 10, 10, (c) => { c.fillStyle = '#fff'; c.fill(smooth([-8, -3, 0, -9, 8, -2, 4, 7, -6, 6])); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(smooth([-8, -3, 0, -9, 8, -2, 4, 7, -6, 6])); }, 1));
  add('spark', sprite(36, 36, 18, 18, (c) => { c.fillStyle = '#fff'; c.fill(poly([0, -17, 4, -4, 17, 0, 4, 4, 0, 17, -4, 4, -17, 0, -4, -4])); }, 1));
  add('ring', sprite(128, 128, 64, 64, (c) => { c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 58, 0, Math.PI * 2); c.stroke(); }, 1));
  add('smoke', glow(64, '#ffffff', false));
  add('splat', sprite(72, 56, 36, 28, (c) => { c.fillStyle = '#fff'; c.fill(smooth([-28, 0, -14, -8, -16, -20, -2, -12, 10, -22, 14, -8, 30, -6, 18, 4, 24, 18, 6, 10, -4, 22, -12, 10, -30, 14])); }, 1));
  for (const [k, col] of [['g_white', '#ffffff'], ['g_green', '#4dff88'], ['g_blue', '#5cc8ff'], ['g_orange', '#ff9a2a'], ['g_pink', '#ff5fd2'], ['g_yellow', '#ffe14d'], ['g_purple', '#a066ff'], ['g_red', '#ff4d4d']] as const) add(k, glow(96, col));
  // dígitos para números de daño
  for (const ch of '0123456789+!-') {
    const [cv, c] = make(30, 40);
    c.font = '34px "Lilita One", system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 7; c.strokeStyle = INK; c.strokeText(ch, 15, 21); c.fillStyle = '#fff'; c.fillText(ch, 15, 21);
    add('d' + ch, cv);
  }
}

/** Origen relativo (para props, la base). */
export const PROP_ORIGIN: Record<string, [number, number]> = {};

export const FRAMES = new Map<string, string>(); // nombre -> textura de atlas

export function bakeAtlas(scene: Phaser.Scene): void {
  if (FRAMES.size) return;
  const list: [string, HTMLCanvasElement][] = [];
  const add = (k: string, c: HTMLCanvasElement) => list.push([k, c]);
  for (const h of CHARACTERS) for (const p of Object.keys(POSES)) add(`h_${h.id}_${p}`, heroCanvas(h.id, p));
  for (const e of ENEMIES) for (const k of [0, 1]) add(`e_${e.id}_${k}`, enemyCanvas(e.id, k));
  for (const w of WEAPONS) add('w_' + w.id, weaponCanvas(w.id));
  for (const [id, p] of Object.entries(PROPS)) {
    const pad = 8;
    add('prop_' + id, sprite(p.w + pad * 2, p.h + pad * 2, p.w / 2 + pad, p.h - 4, p.draw));
    PROP_ORIGIN[id] = [0.5, (p.h - 4) / (p.h + pad * 2)];
  }
  fxSprites(add);

  list.sort((a, b) => b[1].height - a[1].height);
  const SIZE = 2048;
  let page = 0, x = 0, y = 0, row = 0;
  let [cv, c] = make(SIZE, SIZE);
  let rects: [string, number, number, number, number][] = [];
  const flush = () => {
    const key = 'atlas' + page++;
    const tex = scene.textures.addCanvas(key, cv)!;
    for (const [n, rx, ry, w, h] of rects) { tex.add(n, 0, rx, ry, w, h); FRAMES.set(n, key); }
    rects = [];
  };
  for (const [name, img] of list) {
    if (x + img.width > SIZE) { x = 0; y += row + 2; row = 0; }
    if (y + img.height > SIZE) { flush(); [cv, c] = make(SIZE, SIZE); x = y = row = 0; }
    c.drawImage(img, x, y);
    rects.push([name, x, y, img.width, img.height]);
    x += img.width + 2; row = Math.max(row, img.height);
  }
  flush();
}

/** Crea una imagen a partir de un nombre de fotograma. */
export function img(scene: Phaser.Scene, name: string, x = 0, y = 0): Phaser.GameObjects.Image {
  return scene.add.image(x, y, FRAMES.get(name)!, name);
}
export function setFrame(o: Phaser.GameObjects.Image, name: string): void {
  if (o.frame.name !== name) o.setTexture(FRAMES.get(name)!, name);
}
export { hex };
