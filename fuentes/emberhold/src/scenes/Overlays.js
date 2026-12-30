import Phaser from 'phaser';
import { W, H } from '../config.js';
import { CHALLENGES } from '../data/stages.js';
import { save } from '../systems/save.js';
import { audio } from '../systems/audio.js';
import { button, panel, title, txt, audioToggles, heading } from '../ui/widgets.js';

const leave = (scene, key, data) => { scene.scene.stop('Game'); scene.scene.start(key, data); };

export class Pause extends Phaser.Scene {
  constructor() { super('Pause'); }
  create() {
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.65);
    panel(this, W / 2, H / 2, 420, 430);
    heading(this, W / 2, 160, 'Pausa', 38);
    const resume = () => { this.scene.stop(); this.scene.resume('Game'); };
    const game = this.scene.get('Game');
    const data = { mode: game.mode, stage: game.mode === 'endless' ? 1 : game.stage, challenge: game.challenge?.id };
    button(this, W / 2, 285, 300, 62, 'Continuar', resume, { tint: '#3f7a52' });
    button(this, W / 2, 360, 300, 62, 'Reintentar', () => { save.write(); leave(this, 'Game', data); });
    button(this, W / 2, 435, 300, 62, 'Menú principal', () => { save.write(); leave(this, 'Menu'); }, { tint: '#8a3440' });
    audioToggles(this, W / 2 - 35, 515, save);
    this.input.keyboard?.once('keydown-P', resume);
    this.input.keyboard?.once('keydown-ESC', resume);
  }
}

export class Result extends Phaser.Scene {
  constructor() { super('Result'); }
  create(r) {
    this.add.rectangle(W / 2, H / 2, W, H, r.win ? 0x08041a : 0x1a0306, 0.7);
    if (r.win) {
      const rays = this.add.graphics({ x: W / 2, y: 160 });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; rays.fillStyle(0xffd86a, 0.09).fillTriangle(0, 0, Math.cos(a) * 700, Math.sin(a) * 700, Math.cos(a + 0.17) * 700, Math.sin(a + 0.17) * 700); }
      this.tweens.add({ targets: rays, angle: 360, duration: 30000, repeat: -1 });
      this.add.particles(0, 0, 'p_fire', { x: { min: 200, max: 1080 }, y: -20, speedY: { min: 80, max: 220 }, speedX: { min: -40, max: 40 }, scale: { start: 0.4, end: 0.1 }, lifespan: 3500, frequency: 45, blendMode: 'ADD' });
    } else {
      this.add.particles(0, 0, 'p_smoke', { x: { min: 0, max: W }, y: H + 20, speedY: { min: -90, max: -30 }, scale: { start: 1, end: 3 }, alpha: { start: 0.6, end: 0 }, lifespan: 4000, frequency: 90 });
    }
    panel(this, W / 2, H / 2 + 20, 640, 500, 0.97, r.win ? '#7a5a1a' : '#7a1a24');
    const h = title(this, W / 2, 180, r.win ? '¡VICTORIA!' : 'GAME OVER', 58, r.win ? '#ffd86a' : '#ff6a6a').setFontSize(52).setScale(0);
    this.tweens.add({ targets: h, scale: 1, duration: 600, ease: 'Back.out' });
    const what = r.mode === 'endless' ? `Oleada alcanzada: ${r.wave}` : r.mode === 'challenge' ? CHALLENGES.find((c) => c.id === r.challenge).name : r.win ? `Fase ${r.stage} completada` : `Fase alcanzada: ${r.stage} · oleada ${r.wave}`;
    txt(this, W / 2, 232, what, 26);
    txt(this, W / 2, 272, `Enemigos eliminados: ${r.kills}    Puntuación: ${r.score}    Tiempo: ${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, '0')}`, 17, '#d8c8f0');
    const count = (x, icon, value, color) => {
      this.add.image(x - 50, 340, icon).setScale(1.8);
      const t = txt(this, x + 20, 340, '+0', 32, color);
      this.tweens.addCounter({ from: 0, to: value, duration: 1100, delay: 300, onUpdate: (tw) => { t.setText('+' + Math.round(tw.getValue())); audio.play('coin', 0.09); } });
    };
    count(530, 'coin', r.gold, '#ffd86a');
    count(750, 'gem', r.gems, '#9fdcff');
    if (r.achievements.length) txt(this, W / 2, 392, 'Logros: ' + r.achievements.join(', '), 16, '#9fe4ff');

    const again = { mode: r.mode, stage: r.mode === 'endless' ? 1 : r.stage, challenge: r.challenge };
    if (r.win && r.mode === 'campaign') button(this, W / 2, 450, 320, 68, 'CONTINUE', () => leave(this, 'Game', { mode: 'campaign', stage: r.stage + 1 }), { tint: '#3f7a52', size: 28 });
    else button(this, W / 2, 450, 320, 68, 'RETRY', () => leave(this, 'Game', again), { tint: '#3f7a52', size: 28 });
    button(this, 500, 535, 250, 60, 'Mejoras', () => leave(this, 'Upgrades'), { icon: 'sword', size: 22 });
    button(this, 780, 535, 250, 60, 'Menú principal', () => leave(this, 'Menu'), { size: 20 });
  }
}
