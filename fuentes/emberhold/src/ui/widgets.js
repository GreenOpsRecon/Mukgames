import { W, H, FONT, TITLE_FONT } from '../config.js';
import { stoneTexture, panelTexture, ribbonTexture, ringTexture } from './skin.js';
import { audio } from '../systems/audio.js';

export const txt = (scene, x, y, s, size = 20, color = '#fff2d0', extra = {}) =>
  scene.add.text(x, y, s, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color, stroke: '#1a0a14', strokeThickness: Math.max(2, size / 7), ...extra }).setOrigin(0.5);
export const title = (scene, x, y, s, size = 44, color = '#ffd98a') => txt(scene, x, y, s, size, color, { fontFamily: TITLE_FONT }).setShadow(0, 4, '#000', 8, true, true);

export function button(scene, x, y, w, h, label, onClick, { tint = '#6b6480', size = 24, icon = null } = {}) {
  const bg = scene.add.image(0, 0, stoneTexture(scene, w, h, tint));
  const items = [bg];
  if (label) items.push(txt(scene, icon ? 16 : 0, 0, label, size));
  if (icon) items.push(scene.add.image(label ? -w / 2 + 30 : 0, 0, 'ic_' + icon).setScale(Math.min(h - 18, 40) / 64));
  const box = scene.add.container(x, y, items).setSize(w, h);
  bg.setInteractive({ useHandCursor: true });
  bg.on('pointerover', () => { box.setScale(1.05); bg.setTint(0xffe9c0); });
  bg.on('pointerout', () => { box.setScale(1); bg.clearTint(); });
  bg.on('pointerdown', () => { audio.unlock(); audio.play('click'); box.setScale(0.95); });
  bg.on('pointerup', () => { box.setScale(1); onClick(box); });
  box.bg = bg; box.label = label ? items[1] : null; box.icon = icon ? items[items.length - 1] : null;
  return box;
}

// Botón circular mágico con aro metálico, recarga radial y coste.
export function orbButton(scene, x, y, r, icon, color, onPress, { caption = '' } = {}) {
  const g = scene.add.graphics({ x, y });
  const ring = scene.add.image(x, y, ringTexture(scene, r, '#' + color.toString(16).padStart(6, '0')));
  const glowImg = scene.add.image(x, y, 'p_white').setTint(color).setBlendMode('ADD').setScale((r * 2.1) / 32).setAlpha(0.35);
  const img = scene.add.image(x, y, 'ic_' + icon).setScale((r * 1.3) / 64);
  const cool = scene.add.graphics({ x, y });
  const info = caption ? txt(scene, x, y + r - 6, caption, 14, '#bfe4ff') : null;
  const hit = scene.add.circle(x, y, r + 6, 0, 0.001).setInteractive({ useHandCursor: true });
  hit.on('pointerdown', () => { audio.unlock(); scene.tweens.add({ targets: img, scale: (r * 1.7) / 64, yoyo: true, duration: 90 }); onPress(); });
  return {
    img, hit, ring,
    set(frac, ready, selected) {
      cool.clear();
      if (frac > 0) { cool.fillStyle(0x05020a, 0.78); cool.slice(0, 0, r - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac, false); cool.fillPath(); }
      if (selected) cool.lineStyle(5, 0xffffff).strokeCircle(0, 0, r + 6);
      img.setAlpha(ready ? 1 : 0.4); glowImg.setAlpha(ready ? 0.35 + 0.15 * Math.sin(scene.time.now / 250) : 0);
      info?.setColor(ready ? '#bfe4ff' : '#ff8a8a');
    },
  };
}

export function panel(scene, x, y, w, h, alpha = 0.97, glow) {
  return scene.add.image(x, y, panelTexture(scene, w, h, glow)).setAlpha(alpha);
}

// Cartela con el nombre de la ventana
export function heading(scene, x, y, s, size = 32, color) {
  const t = title(scene, x, y - 3, s, size);
  const rib = scene.add.image(x, y, ribbonTexture(scene, Math.round((t.width + 190) / 20) * 20, color));
  scene.children.bringToTop(t);
  return [rib, t];
}

// Ventana modal; build(add) registra los objetos que se destruyen al cerrar.
export function modal(scene, w, h, label, build) {
  const objs = [];
  const add = (o) => { o.setDepth?.(1101); objs.push(o); return o; };
  const close = () => objs.forEach((o) => o.destroy());
  const veil = scene.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.7).setInteractive();
  objs.push(veil);
  add(panel(scene, W / 2, H / 2, w, h));
  heading(scene, W / 2, H / 2 - h / 2 + 22, label).forEach(add);
  build(add, close);
  veil.setDepth(1100);
  add(button(scene, W / 2 + w / 2 - 34, H / 2 - h / 2 + 34, 52, 52, '✕', close, { tint: '#8a3440' }));
  return close;
}

export function toast(scene, s, color = '#ffd98a') {
  const t = txt(scene, W / 2, 150, s, 24, color).setDepth(3500);
  scene.tweens.add({ targets: t, y: 120, alpha: 0, delay: 1800, duration: 600, onComplete: () => t.destroy() });
}

export function audioToggles(scene, x, y, save, gap = 70) {
  return ['music', 'sfx'].map((kind, i) => {
    const b = button(scene, x + i * gap, y, 60, 56, '', () => { audio.toggle(kind); paint(); }, { icon: kind === 'music' ? 'note' : 'sound' });
    const paint = () => { const on = save.data.audio[kind]; b.icon.setAlpha(on ? 1 : 0.25); };
    paint();
    return b;
  });
}
