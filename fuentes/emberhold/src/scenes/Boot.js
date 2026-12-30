import Phaser from 'phaser';
import { makeFxTextures } from '../art/scenery.js';
import { makeIcons } from '../art/icons.js';
import { W, H, FONT, TITLE_FONT } from '../config.js';

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    const label = this.add.text(W / 2, H / 2, 'Forjando el reino…', { fontSize: '28px', color: '#ffd98a', fontFamily: 'serif' }).setOrigin(0.5);
    makeIcons(this);
    makeFxTextures(this);
    const fonts = document.fonts
      ? Promise.all([document.fonts.load(`700 20px ${FONT}`), document.fonts.load(`700 40px ${TITLE_FONT}`)])
      : Promise.resolve();
    Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))])
      .catch(() => {})
      .then(() => { label.destroy(); this.scene.start('Menu'); });
  }
}
