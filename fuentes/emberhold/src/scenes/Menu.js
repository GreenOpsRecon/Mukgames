import Phaser from 'phaser';
import { W, H, TITLE_FONT, MORE_GAMES_URL } from '../config.js';
import { CHALLENGES, themeFor } from '../data/stages.js';
import { ACHIEVEMENTS, DAILY } from '../data/achievements.js';
import { CHARS, preloadSprites, setupSprites, envKeys } from '../art/sprites.js';
import { addWorld } from '../ui/world.js';
import { save } from '../systems/save.js';
import { audio } from '../systems/audio.js';
import { button, modal, txt, title, toast, audioToggles } from '../ui/widgets.js';

export class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }
  preload() {
    preloadSprites(this, [...envKeys('volcano'), 'dragon']);
  }

  create() {
    setupSprites(this);
    this.scenery();
    const before = this.children.list.length;
    this.logo();
    button(this, 1050, 330, 330, 86, 'START', () => this.playPanel(), { tint: '#7a5a4a', size: 38 });
    button(this, 1050, 432, 330, 76, 'UPGRADES', () => this.scene.start('Upgrades'), { size: 30 });
    button(this, 1050, 524, 330, 76, 'MORE GAMES', () => this.moreGames(), { size: 28 });
    button(this, 130, 660, 200, 58, 'Logros', () => this.achievements(), { icon: 'shield', size: 20 });
    button(this, 345, 660, 200, 58, 'Récords', () => this.records(), { icon: 'target', size: 20 });
    this.dailyBtn = button(this, 585, 660, 250, 58, 'Premio diario', () => this.daily(), { icon: 'heart', size: 19 });
    if (save.dailyAvailable()) this.tweens.add({ targets: this.dailyBtn, scale: 1.07, yoyo: true, repeat: -1, duration: 600 });
    audioToggles(this, 46, 46, save);
    this.add.image(900, 38, 'coin'); txt(this, 922, 38, save.data.gold, 22, '#ffd86a').setOrigin(0, 0.5);
    this.add.image(1070, 38, 'gem'); txt(this, 1092, 38, save.data.gems, 22, '#9fdcff').setOrigin(0, 0.5);
    this.children.list.slice(before).forEach((o) => o.setDepth(o.depth || 1000));
    this.input.once('pointerdown', () => audio.unlock());
    audio.music('menu');
    this.cameras.main.fadeIn(500);
  }

  scenery() {
    const world = addWorld(this, 'volcano');
    this.tweens.add({ targets: world.far, x: -8, yoyo: true, repeat: -1, duration: 8000, ease: 'Sine.inOut' });
    this.add.image(0, 100, 'castle0').setOrigin(0);
    const hero = CHARS.hero;
    this.add.sprite(170, 406, 'en_hero').setOrigin(hero.ax / hero.fw, hero.ay / hero.fh).setScale(1.08 / hero.res).play('en_hero_walk');
    this.add.image(198, 368, 'bow0').setOrigin(0.58, 0.5);

    // Dragón que planea y escupe fuego
    const m = CHARS.dragon, scale = 1.12 / m.res;
    const dragon = this.add.sprite(660, 555, 'en_dragon').setOrigin(m.ax / m.fw, m.ay / m.fh).setScale(scale).play('en_dragon_walk');
    dragon.anims.msPerFrame = 115;
    this.tweens.add({ targets: dragon, x: 590, y: 525, yoyo: true, repeat: -1, duration: 4200, ease: 'Sine.inOut' });
    const breath = this.add.particles(0, 0, 'p_fire', { speedX: { min: -470, max: -290 }, speedY: { min: 30, max: 160 }, scale: { start: 0.35, end: 1.8 }, alpha: { start: 1, end: 0 }, lifespan: 750, quantity: 3, frequency: 25, blendMode: 'ADD', emitting: false });
    this.time.addEvent({ delay: 4600, loop: true, startAt: 3600, callback: () => {
      dragon.play('en_dragon_atk').chain('en_dragon_walk');
      this.time.delayedCall(250, () => { breath.start(); audio.play('roar'); });
      this.time.delayedCall(1000, () => breath.stop());
    } });
    const follow = () => breath.setPosition(dragon.x + (m.fw * 0.07 - m.ax) * scale, dragon.y + (m.fh * 0.36 - m.ay) * scale);
    this.events.on('update', follow);
    this.events.once('shutdown', () => this.events.off('update', follow));
    this.add.particles(0, 0, 'p_fire', { x: { min: 0, max: W }, y: { min: 560, max: H }, speedY: { min: -110, max: -30 }, speedX: { min: -30, max: 30 }, scale: { start: 0.3, end: 0 }, lifespan: 3800, frequency: 60, blendMode: 'ADD' }).setDepth(920);
    this.children.list.forEach((o) => { if (o.depth === 0) o.setDepth(1); });
  }

  logo() {
    const t = this.add.text(440, 120, 'EMBERHOLD', { fontFamily: TITLE_FONT, fontSize: '96px', fontStyle: 'bold', stroke: '#2a0c10', strokeThickness: 14, padding: { x: 20, y: 20 } }).setOrigin(0.5);
    const g = t.context.createLinearGradient(0, 30, 0, 130);
    g.addColorStop(0, '#fff6d0'); g.addColorStop(0.5, '#ffb13d'); g.addColorStop(1, '#c2301f');
    t.setFill(g).setShadow(0, 8, '#000000', 14, true, true);
    txt(this, 440, 192, 'La última fortaleza de la Brasa', 24, '#ffe9c0');
    this.tweens.add({ targets: t, y: 127, yoyo: true, repeat: -1, duration: 2200, ease: 'Sine.inOut' });
  }

  playPanel() {
    const next = save.data.bestStage + 1;
    let stage = next;
    modal(this, 900, 560, 'Elige tu batalla', (add) => {
      txt_(add, this, 640, 190, 'CAMPAÑA', 20, '#ffd98a');
      const label = txt_(add, this, 640, 232, '', 28);
      const sub = txt_(add, this, 640, 266, '', 16, '#cfe8ff');
      const paint = () => { label.setText(`Fase ${stage}${stage % 5 === 0 ? '  ★ Jefe' : ''}`); sub.setText(themeFor(stage).name); };
      const move = (d) => { stage = Phaser.Math.Clamp(stage + d, 1, next); paint(); };
      add(button(this, 430, 240, 64, 60, '−', () => move(-1), { size: 32 }));
      add(button(this, 850, 240, 64, 60, '+', () => move(1), { size: 32 }));
      add(button(this, 640, 320, 320, 66, 'Defender', () => this.scene.start('Game', { mode: 'campaign', stage }), { tint: '#3f7a52', size: 28 }));
      paint();
      const endlessOpen = save.data.bestStage >= 5;
      add(button(this, 640, 396, 500, 56, endlessOpen ? `Modo Infinito · récord ${save.data.bestEndless}` : 'Infinito: supera la fase 5', () => {
        if (endlessOpen) this.scene.start('Game', { mode: 'endless', stage: 1 }); else audio.play('deny');
      }, { tint: endlessOpen ? '#6a3f8a' : '#3a3544', size: 20 }));
      txt_(add, this, 640, 450, 'DESAFÍOS', 20, '#ffd98a');
      CHALLENGES.forEach((c, i) => {
        const x = 425 + (i % 2) * 430, y = 502 + Math.floor(i / 2) * 68, open = save.data.bestStage >= c.unlock, done = save.data.challenges[c.id];
        add(button(this, x, y, 410, 60, open ? `${done ? '✔ ' : ''}${c.name} (${done ? 'hecho' : '+' + c.gems + ' cristales'})\n${c.desc}` : `Supera la fase ${c.unlock}`, () => {
          if (open) this.scene.start('Game', { mode: 'challenge', challenge: c.id }); else audio.play('deny');
        }, { tint: open ? '#7a4a3a' : '#3a3544', size: 14 }));
      });
    });
  }

  moreGames() {
    audio.play('click');
    try { window.parent.postMessage({ type: 'emberhold:more-games' }, '*'); } catch { /* sin página contenedora */ }
    modal(this, 620, 300, 'Más juegos', (add) => {
      txt_(add, this, 640, 340, 'Descubre el resto de nuestra colección.', 22);
      add(button(this, 640, 430, 320, 64, 'Ver catálogo', () => window.open(MORE_GAMES_URL, '_blank', 'noopener'), { tint: '#3f7a52' }));
    });
  }

  achievements() {
    modal(this, 1040, 620, 'Logros', (add) => {
      ACHIEVEMENTS.forEach((a, i) => {
        const x = 165 + (i % 2) * 500, y = 148 + Math.floor(i / 2) * 68, done = save.data.achievements[a.id];
        add(this.add.image(x + 26, y + 10, done ? 'ic_shield' : 'ic_lock').setScale(0.7));
        add(txt(this, x + 62, y, a.name, 19, done ? '#ffd86a' : '#c8bcd8').setOrigin(0, 0.5));
        add(txt(this, x + 62, y + 24, `${a.desc} · ${Math.min(save.statValue(a.stat), a.goal)}/${a.goal} · ${a.gems} cristales`, 14, '#a89cc0').setOrigin(0, 0.5));
      });
    });
  }

  records() {
    modal(this, 640, 520, 'Récords personales', (add, close) => {
      const s = save.data;
      [['Mejor fase superada', s.bestStage], ['Mejor puntuación', s.bestScore], ['Récord Infinito (oleada)', s.bestEndless], ['Enemigos eliminados', s.stats.kills], ['Jefes derrotados', s.stats.bosses], ['Hechizos lanzados', s.stats.spells], ['Oro total ganado', s.stats.goldEarned]]
        .forEach(([k, v], i) => {
          add(txt(this, 380, 190 + i * 38, k, 20, '#c8bcd8').setOrigin(0, 0.5));
          add(txt(this, 900, 190 + i * 38, v, 22, '#ffd86a').setOrigin(1, 0.5));
        });
      let armed = false;
      const b = add(button(this, 640, 535, 300, 52, 'Borrar progreso', () => {
        if (!armed) { armed = true; b.label.setText('¿Seguro? Pulsa otra vez'); return; }
        save.reset(); close(); this.scene.restart();
      }, { tint: '#8a3440', size: 18 }));
    });
  }

  daily() {
    modal(this, 1000, 380, 'Premio diario', (add, close) => {
      const day = save.data.daily.day % DAILY.length, open = save.dailyAvailable();
      DAILY.forEach((r, i) => {
        const x = 232 + i * 136, got = i < day;
        add(txt(this, x, 270, `Día ${i + 1}`, 17, i === day ? '#ffd86a' : '#c8bcd8'));
        add(this.add.image(x, 325, r.gems ? 'gem' : 'coin').setScale(i === day ? 2 : 1.5).setAlpha(got ? 0.3 : 1));
        add(txt(this, x, 375, got ? '✔' : [r.gold && `${r.gold} oro`, r.gems && `${r.gems} crist.`].filter(Boolean).join('\n'), 15));
      });
      add(button(this, 640, 462, 320, 62, open ? 'Reclamar' : 'Vuelve mañana', () => {
        const r = save.claimDaily();
        if (!r) return audio.play('deny');
        audio.play('buy'); close(); toast(this, '¡Recompensa recibida!');
        this.time.delayedCall(900, () => this.scene.restart());
      }, { tint: open ? '#3f7a52' : '#3a3544' }));
    });
  }
}

const txt_ = (add, scene, x, y, s, size, color) => add(txt(scene, x, y, s, size, color));
