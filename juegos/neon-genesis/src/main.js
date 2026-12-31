import { Game } from './core/Game.js';
import { initTouch } from './ui/Touch.js';

const fill = document.getElementById('ldfill'), txt = document.getElementById('ldtext');
const game = new Game(document.getElementById('game'));
window.game = game; // depuración / pruebas automáticas
game.init((t, p) => { fill.style.width = (p * 100) + '%'; txt.textContent = t.toUpperCase(); }).then(() => {
  initTouch(game);
  document.getElementById('loading').classList.add('done'); setTimeout(() => document.getElementById('loading').remove(), 800);
}).catch((e) => { txt.textContent = 'ERROR: ' + e.message; txt.style.color = '#ff6080'; console.error(e); });
