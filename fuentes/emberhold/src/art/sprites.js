// Imágenes prerenderizadas (tools/render). Cada escena carga solo lo que va a usar
// y libera el resto, para gastar poca memoria gráfica en el móvil.
import chars from '../assets/chars.json';
import { SPRITE_SCALE } from '../device.js';
import { W, H } from '../config.js';

const files = import.meta.glob('../assets/*.{webp,jpg}', { eager: true, query: '?inline', import: 'default' });
const URLS = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop().split('.')[0], url]));
const ENV = /^((sky|far|ground|fore|liquid)_|armory$)/;
const BASE = ['hero', 'castle0', 'castle1', 'castle2', 'bow0', 'bow1', 'bow2', 'bow3', 'barrier', 'turret'];

// Medidas de cada hoja tal como queda en memoria (reducida en móvil).
export const CHARS = Object.fromEntries(Object.entries(chars).map(([id, m]) => {
  const fw = Math.round(m.fw * SPRITE_SCALE), fh = Math.round(m.fh * SPRITE_SCALE), sx = fw / m.fw;
  return [id, { ...m, fw, fh, ax: m.ax * sx, ay: m.ay * (fh / m.fh), res: m.res * sx }];
}));

export const envKeys = (theme) => ['sky_', 'far_', 'ground_', 'fore_', 'liquid_'].map((p) => p + theme);
const texKey = (key) => (chars[key] ? 'en_' + key : key);

function queue(scene, keys) {
  const missing = [...new Set(keys)].filter((k) => !scene.textures.exists(texKey(k)));
  missing.forEach((k) => scene.load.image(texKey(k), URLS[k]));
  return missing.length;
}

function release(scene, keep) {
  Object.keys(URLS).forEach((k) => {
    if (keep.has(k) || !(chars[k] || ENV.test(k)) || !scene.textures.exists(texKey(k))) return;
    if (chars[k]) ['walk', 'atk', 'die'].forEach((a) => scene.anims.remove(`en_${k}_${a}`));
    scene.textures.remove(texKey(k));
  });
}

// Llamar desde preload().
export function preloadSprites(scene, keys) {
  release(scene, new Set([...BASE, ...keys]));
  if (!queue(scene, [...BASE, ...keys])) return;
  const label = scene.add.text(W / 2, H / 2, 'Cargando…', { fontSize: '28px', color: '#ffd98a', fontFamily: 'serif' }).setOrigin(0.5);
  scene.load.once('complete', () => label.destroy());
}

// Llamar al empezar create(): trocea las hojas y crea las animaciones.
export function setupSprites(scene) {
  Object.keys(chars).forEach((id) => {
    const key = 'en_' + id;
    if (!scene.textures.exists(key) || scene.anims.exists(key + '_walk')) return;
    const src = chars[id], m = CHARS[id], total = m.walk + m.atk + m.die;
    if (SPRITE_SCALE < 1) {
      const img = scene.textures.get(key).getSourceImage();
      const c = document.createElement('canvas');
      c.width = m.cols * m.fw; c.height = Math.ceil(total / m.cols) * m.fh;
      const g = c.getContext('2d');
      for (let i = 0; i < total; i++) {
        const col = i % m.cols, row = Math.floor(i / m.cols);
        g.drawImage(img, col * src.fw, row * src.fh, src.fw, src.fh, col * m.fw, row * m.fh, m.fw, m.fh);
      }
      scene.textures.remove(key);
      scene.textures.addImage(key, c);
    }
    const tex = scene.textures.get(key);
    for (let i = 0; i < total; i++) tex.add(i, 0, (i % m.cols) * m.fw, Math.floor(i / m.cols) * m.fh, m.fw, m.fh);
    const anim = (name, from, len, frameRate, repeat = 0) => scene.anims.create({
      key: key + '_' + name, frameRate, repeat, frames: Array.from({ length: len }, (_, i) => ({ key, frame: from + i })),
    });
    anim('walk', 0, m.walk, id === 'bat' ? 16 : id === 'hero' ? 5 : 11, -1);
    anim('atk', m.walk, m.atk, 14);
    anim('die', m.walk + m.atk, m.die, 12);
  });
}

// Carga en caliente (cambio de escenario en el modo infinito).
export function loadThen(scene, keys, done) {
  if (!queue(scene, keys)) return done();
  scene.load.once('complete', done);
  scene.load.start();
}
