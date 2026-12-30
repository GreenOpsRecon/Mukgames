import Phaser from 'phaser';
import { W, H } from '../config.js';
import { UPGRADES, CATEGORIES, price } from '../data/upgrades.js';
import { save } from '../systems/save.js';
import { audio } from '../systems/audio.js';
import { button, panel, txt, toast, heading } from '../ui/widgets.js';
import { ringTexture, pipTexture } from '../ui/skin.js';
import { preloadSprites } from '../art/sprites.js';

const PER_PAGE = 8;

export class Upgrades extends Phaser.Scene {
  constructor() { super('Upgrades'); }
  init(d) { this.cat = d.cat || 'bow'; this.page = d.page || 0; }
  preload() { preloadSprites(this, ['armory']); }
  create() {
    this.add.image(0, 0, 'armory').setOrigin(0);
    // antorchas que titilan
    [[46, 300], [1234, 300]].forEach(([x, y]) => {
      const glow = this.add.image(x, y, 'p_fire').setScale(9).setAlpha(0.4).setBlendMode('ADD');
      this.tweens.add({ targets: glow, scale: 11, alpha: 0.55, yoyo: true, repeat: -1, duration: 260 + Math.random() * 160 });
      this.add.particles(x, y, 'p_fire', { speedY: { min: -60, max: -25 }, speedX: { min: -12, max: 12 }, scale: { start: 0.55, end: 0 }, lifespan: 600, frequency: 80, blendMode: 'ADD' });
    });
    this.add.particles(0, 0, 'p_bolt', { x: { min: 0, max: W }, y: H + 10, speedY: { min: -60, max: -20 }, scale: { start: 0.3, end: 0 }, lifespan: 9000, frequency: 160, blendMode: 'ADD' });
    heading(this, 400, 48, 'Armería Arcana', 34);
    panel(this, 850, 48, 340, 58);
    button(this, 90, 48, 140, 54, '◀ Menú', () => this.scene.start('Menu'), { size: 20 });
    this.add.image(720, 48, 'coin').setScale(1.2); txt(this, 746, 48, save.data.gold, 24, '#ffd86a').setOrigin(0, 0.5);
    this.add.image(900, 48, 'gem').setScale(1.2); txt(this, 924, 48, save.data.gems, 24, '#9fdcff').setOrigin(0, 0.5);
    button(this, 1160, 48, 180, 58, 'Jugar ▶', () => this.scene.start('Game', { mode: 'campaign', stage: save.data.bestStage + 1 }), { tint: '#3f7a52' });

    CATEGORIES.forEach((c, i) => button(this, 160 + i * 240, 122, 226, 54, c.name, () => this.go(c.id, 0), { tint: c.id === this.cat ? '#a8743a' : '#4a4460', size: 21 }));

    const list = UPGRADES.filter((u) => u.cat === this.cat);
    const pages = Math.ceil(list.length / PER_PAGE);
    list.slice(this.page * PER_PAGE, (this.page + 1) * PER_PAGE).forEach((u, i) => this.card(u, 340 + (i % 2) * 600, 224 + Math.floor(i / 2) * 122));
    if (pages > 1) {
      button(this, 540, 692, 90, 44, '◀', () => this.go(this.cat, (this.page + pages - 1) % pages), { size: 20 });
      txt(this, 640, 692, `${this.page + 1} / ${pages}`, 20);
      button(this, 740, 692, 90, 44, '▶', () => this.go(this.cat, (this.page + 1) % pages), { size: 20 });
    }
    this.cameras.main.fadeIn(200);
  }

  go(cat, page) { this.scene.restart({ cat, page }); }

  card(u, x, y) {
    const lvl = save.lvl(u.id), maxed = lvl >= u.max, cost = price(u, lvl), have = u.cur === 'gem' ? save.data.gems : save.data.gold;
    const skill = u.cat === 'skills';
    panel(this, x, y, 584, 114, 1, maxed ? '#8a6a20' : skill ? '#2a5a7a' : '#5a2a6a');
    this.add.image(x - 244, y, ringTexture(this, 36, lvl ? '#c88a30' : '#5a4a78'));
    const halo = this.add.image(x - 244, y, 'p_bolt').setScale(2.6).setAlpha(lvl ? 0.55 : 0.15).setBlendMode('ADD');
    if (lvl) this.tweens.add({ targets: halo, scale: 3.1, yoyo: true, repeat: -1, duration: 1100 });
    this.add.image(x - 244, y, 'ic_' + u.icon);
    txt(this, x - 196, y - 33, u.name, 21, '#ffd98a').setOrigin(0, 0.5);
    txt(this, x - 196, y - 3, u.desc, 14, '#d8ccec', { strokeThickness: 1, wordWrap: { width: 318 } }).setOrigin(0, 0.5);
    const w = Math.min(19, 220 / u.max);
    for (let i = 0; i < u.max; i++) this.add.image(x - 188 + i * w, y + 28, pipTexture(this, i < lvl));
    txt(this, x - 182 + u.max * w, y + 28, `Nv ${lvl}/${u.max}`, 14, '#c8bcd8').setOrigin(0, 0.5);

    const equip = skill && lvl > 0;
    const by = equip ? y - 24 : y;
    const b = button(this, x + 210, by, 140, equip ? 48 : 64, maxed ? 'MÁXIMO' : `     ${cost}`, () => {
      if (maxed) return;
      if (have < cost) { audio.play('deny'); return toast(this, u.cur === 'gem' ? 'Te faltan cristales' : 'Te falta oro', '#ff9a8a'); }
      if (u.cur === 'gem') save.data.gems -= cost; else save.data.gold -= cost;
      save.data.up[u.id] = lvl + 1;
      if (skill && lvl === 0 && save.data.loadout.length < 3) save.data.loadout.push(u.id);
      save.write(); audio.play('buy');
      this.go(this.cat, this.page);
    }, { tint: maxed ? '#3a3544' : have >= cost ? '#3f7a52' : '#6a3a44', size: 19 });
    if (!maxed) b.add(this.add.image(-44, 0, u.cur === 'gem' ? 'gem' : 'coin'));
    if (equip) {
      const on = save.data.loadout.includes(u.id);
      button(this, x + 210, y + 27, 140, 44, on ? '✔ Equipada' : 'Equipar', () => {
        const l = save.data.loadout;
        if (on) l.splice(l.indexOf(u.id), 1);
        else if (l.length >= 3) return toast(this, 'Máximo 3 habilidades equipadas');
        else l.push(u.id);
        save.write(); this.go(this.cat, this.page);
      }, { tint: on ? '#a8743a' : '#4a4460', size: 16 });
    }
  }
}
