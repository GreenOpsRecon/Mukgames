import Phaser from 'phaser';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/cinzel-decorative/latin-700.css';
import { W, H } from './config.js';
import { save } from './systems/save.js';
import { audio } from './systems/audio.js';
import { UPGRADES, price } from './data/upgrades.js';
import { Boot } from './scenes/Boot.js';
import { Menu } from './scenes/Menu.js';
import { Upgrades } from './scenes/Upgrades.js';
import { Game } from './scenes/Game.js';
import { Pause, Result } from './scenes/Overlays.js';

const boot = () => {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W,
    height: H,
    backgroundColor: '#0b0712',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, powerPreference: 'high-performance' },
    input: { activePointers: 4 },
    scene: [Boot, Menu, Upgrades, Game, Pause, Result],
  });
  window.__emberhold = { game, save, shop: { UPGRADES, price } };
};
boot();

// Sin scroll ni gestos accidentales mientras se juega.
['touchmove', 'wheel', 'gesturestart', 'contextmenu'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
window.addEventListener('keydown', (e) => { if ([' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.key)) e.preventDefault(); });
['pointerdown', 'keydown', 'touchend'].forEach((ev) => window.addEventListener(ev, () => audio.unlock()));
