import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import './ui/style.css';
import Phaser from 'phaser';
import { ACHIEVEMENTS, CHARACTERS } from './data/content';
import { initAudio, setMusic, suspendAudio } from './core/audio';
import { input } from './core/input';
import { checkAchievements, persist, save } from './core/save';
import { computeStats, newRun, rollShop, rollUpgrades, waveBonus, type RunData } from './game/run';
import { GameScene } from './game/scene';
import { closeScreen, hudRoot } from './ui/dom';
import { banner, buildHud, toast, updateHud } from './ui/hud';
import { initMenu, mainMenu, settings } from './ui/menu';
import { endScreen, levelUpScreen, pauseScreen, shopScreen } from './ui/play';

const holder = document.getElementById('game')!;
const dpr = () => Math.min(save.settings.quality === 'baja' ? 1 : 2, window.devicePixelRatio || 1);
const size = () => [Math.max(320, Math.round(holder.clientWidth * dpr())), Math.max(320, Math.round(holder.clientHeight * dpr()))] as const;

let game: Phaser.Game;
let run: RunData | null = null;
/** combate en marcha (sin menús encima) */
let fighting = false;
let inRun = false;
/** valores ya sumados a las estadísticas globales */
let counted = { kills: 0, damage: 0, time: 0, bosses: 0, golden: 0, matsTotal: 0 };
const unlockedNow: string[] = [];

const scene = () => game.scene.getScene('game') as GameScene;
const snapshot = () => { save.run = run ? JSON.parse(JSON.stringify(run)) : null; persist(); };
const mark = () => { const r = run!; counted = { kills: r.kills, damage: r.damage, time: r.time, bosses: r.bosses, golden: r.golden, matsTotal: r.matsTotal }; };

function tally(): void {
  const r = run!, t = save.totals;
  t.kills += r.kills - counted.kills;
  t.damage += r.damage - counted.damage;
  t.time += r.time - counted.time;
  t.bosses += r.bosses - counted.bosses;
  t.golden += r.golden - counted.golden;
  t.mats += r.matsTotal - counted.matsTotal;
  t.bestWave = Math.max(t.bestWave, r.wave);
  t.bestLevel = Math.max(t.bestLevel, r.level);
  mark();
  for (const a of checkAchievements()) {
    const hero = CHARACTERS.find((c) => c.unlock?.achievement === a.id);
    const msg = `Logro: ${a.name} (+${a.reward})${hero ? ` · ¡${hero.name} desbloqueado!` : ''}`;
    unlockedNow.push(msg);
    toast(msg);
  }
  persist();
}

// ------------------------------------------------------------------ flujo de partida
function startCombat(): void {
  closeScreen();
  input.reset();
  run!.offers = null;
  snapshot(); mark();
  buildHud(run!.char);
  hudRoot.hidden = false;
  holder.classList.add('live');
  fighting = true; inRun = true;
  if (game.scene.isActive('game') || game.scene.isPaused('game')) game.scene.stop('game');
  game.scene.start('game', { run, hooks });
}

function leaveCombat(): void {
  fighting = false; inRun = false;
  hudRoot.hidden = true;
  holder.classList.remove('live');
  game.scene.stop('game');
}

function toMenu(): void {
  leaveCombat();
  run = null;
  setMusic(0, 0);
  mainMenu();
}

function openShop(): void {
  fighting = false;
  hudRoot.hidden = true;
  inRun = false;
  holder.classList.remove('live');
  snapshot();
  shopScreen(run!, { next: startCombat, save: snapshot, menu: toMenu });
}

function nextShop(): void {
  const bonus = waveBonus(run!.wave, computeStats(run!).harvest);
  run!.mats += bonus; run!.matsTotal += bonus;
  run!.wave++;
  run!.rerolls = 0;
  rollShop(run!, computeStats(run!).luck);
  game.scene.stop('game');
  openShop();
}

function finish(victory: boolean, endless = false): void {
  const r = run!;
  tally();
  const firstEnd = !r.paid;
  const total = Math.floor(r.wave * 1.2) + r.bosses * 5 + r.crystals + (victory || r.wave > 20 ? 40 : 0);
  const crystals = Math.max(0, total - r.paid);
  r.paid = total;
  save.crystals += crystals;
  if (firstEnd) save.totals.runs++;
  if (victory) save.totals.wins++;
  const prev = save.records[r.char];
  const record = !prev || r.wave > prev.wave || (r.wave === prev.wave && r.kills > prev.kills);
  if (record) save.records[r.char] = { wave: r.wave, time: r.time, kills: r.kills, damage: Math.round(r.damage) };
  save.run = null;
  persist();
  tally();
  const info = { victory, crystals, record, bestWave: save.records[r.char].wave, unlocked: [...unlockedNow] };
  unlockedNow.length = 0;
  const char = r.char, biome = r.biome;
  fighting = false; inRun = false; hudRoot.hidden = true; holder.classList.remove('live');
  game.scene.pause('game');
  endScreen(r, info, {
    retry: () => startNew(char, biome),
    menu: toMenu,
    endless: endless ? () => nextShop() : undefined,
  });
}

function levelUp(): void {
  if (!fighting) return;
  fighting = false;
  game.scene.pause('game');
  input.reset();
  const show = () => {
    const r = run!;
    levelUpScreen(r, rollUpgrades(r, scene().stats.luck), (c) => {
      const before = scene().stats.maxHp;
      r.upgrades.push({ stat: c.stat, val: c.val, rarity: c.rarity });
      r.pendingLevels--;
      scene().refreshStats();
      r.hp = Math.min(scene().stats.maxHp, r.hp + Math.max(0, scene().stats.maxHp - before));
      if (r.pendingLevels > 0) show();
      else { closeScreen(); input.reset(); fighting = true; game.scene.resume('game'); }
    });
  };
  show();
}

function pause(): void {
  if (!inRun) return;
  if (!fighting) {
    // ESC cierra la pausa (no la subida de nivel)
    if (document.querySelector('.screen.pause')) resume();
    return;
  }
  fighting = false;
  game.scene.pause('game');
  input.reset();
  showPause();
}
function showPause(): void {
  pauseScreen(run!, {
    resume,
    settings: () => settings(showPause, false),
    quit: toMenu, // queda guardado el inicio de la ronda
    abandon: () => finish(false),
  });
}
function resume(): void { closeScreen(); input.reset(); fighting = true; game.scene.resume('game'); }

const hooks = {
  ready: () => {},
  banner, toast,
  levelUp,
  waveEnd: () => { tally(); nextShop(); },
  victory: () => { finish(true, true); },
  death: () => finish(false),
};

function startNew(char: string, biome: string): void {
  save.last = { character: char, biome };
  unlockedNow.length = 0;
  run = newRun(char, biome);
  startCombat();
}

// ------------------------------------------------------------------ arranque
async function boot(): Promise<void> {
  try { await Promise.all([document.fonts.load('34px "Lilita One"'), document.fonts.load('800 16px Nunito')]); } catch { /* fuente de reserva */ }
  const [w, h] = size();
  game = new Phaser.Game({
    type: Phaser.AUTO, parent: holder, width: w, height: h, backgroundColor: '#140a2a', banner: false,
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr() },
    fps: { target: 60, limit: 0 },
    audio: { noAudio: true },
    input: { keyboard: false },
    render: { antialias: true, powerPreference: 'high-performance' },
  });
  game.events.once('ready', () => {
    game.scene.add('game', GameScene, false);
    game.events.on('poststep', () => { if (inRun) updateHud(scene(), game.loop.actualFps); });
    initMenu({
      play: startNew,
      resume: () => {
        if (!save.run) return;
        run = JSON.parse(JSON.stringify(save.run)) as RunData;
        mark();
        if (run.offers) openShop(); else startCombat();
      },
    });
    mainMenu();
    document.getElementById('loading')?.remove();
  });

  const resize = () => {
    const [nw, nh] = size();
    game.scale.setZoom(1 / dpr());
    game.scale.resize(nw, nh);
  };
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 250));
}

input.onPause = pause;
addEventListener('pointerdown', () => initAudio(), true);
addEventListener('keydown', () => initAudio(), true);
document.addEventListener('visibilitychange', () => { if (document.hidden && fighting) pause(); suspendAudio(document.hidden); });
addEventListener('blur', () => { if (fighting && !new URLSearchParams(location.search).has('nopause')) pause(); });
addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (!(e.target as HTMLElement).closest('.scroll, input')) e.preventDefault(); }, { passive: false });

// joystick táctil flotante
{
  const stick = document.getElementById('stick')!, knob = stick.firstElementChild as HTMLElement;
  let id = -1, ox = 0, oy = 0;
  holder.addEventListener('pointerdown', (e) => {
    window.focus();
    if (e.pointerType === 'mouse' || !fighting || id !== -1) return;
    id = e.pointerId; ox = e.clientX; oy = e.clientY;
    stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; stick.hidden = false;
    knob.style.transform = '';
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy), m = Math.min(1, d / 48);
    const nx = d ? dx / d : 0, ny = d ? dy / d : 0;
    input.setStick(d > 8 ? nx * m : 0, d > 8 ? ny * m : 0);
    knob.style.transform = `translate(${nx * m * 40}px, ${ny * m * 40}px)`;
  });
  const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; stick.hidden = true; input.setStick(0, 0); };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}

// Ganchos de prueba (solo con ?debug)
if (new URLSearchParams(location.search).has('debug')) {
  Object.assign(window, { __vs: { get run() { return run; }, get scene() { return scene(); }, get game() { return game; }, save, startNew, input, ACHIEVEMENTS } });
}
void boot();
