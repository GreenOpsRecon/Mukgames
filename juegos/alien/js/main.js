// Arranque, cambio entre menú, aldea y combate, y bucle de dibujo.
import { G, boot, newGame, resume, refresh, save, settings, act, test } from './core.js';
import { makeRenderer, draw, loadDetail, density, stepFx, spriteScale, sparks, quality } from './gfx.js';
import { $, UI, toast } from './kit.js';
import { Audio } from './audio.js';
import * as S from './screens.js';
import * as L from './life.js';
import { Village } from './village.js';
import { Battle } from './battle.js';
import { Hud } from './hud.js';
import { Menu } from './menu.js';
import { stepViewer } from './view.js';
import { update as teach } from './tutorial.js';
import { cloudStart } from './cloud.js';

const app = S.app, canvas = $('gl'); let R, scene, hud, last = 0, tick = 0, dirty = true, saved = 0, W = 0, H = 0, ratio = 0, slow = 0, frames = 0, auto = 1;
const wait = ms => new Promise(r => setTimeout(r, ms));
function size() { const w = innerWidth, h = innerHeight, d = density() * auto; if (w === W && h === H && d === ratio) return; W = w; H = h; ratio = d; R.setPixelRatio(d); R.setSize(w, h, false); scene?.resize(w, h); document.body.classList.toggle('up', w < h); dirty = true; }
/** Si el equipo no llega a unos 35 fotogramas por segundo, baja la resolución poco a poco. */
function adapt(ms) { if (ms > 400) return; slow += ms; if (++frames < 40) return; const m = slow / frames; slow = frames = 0; if (m > 28 && auto > .55) auto = Math.max(.55, auto - .15); else if (m < 17.5 && auto < 1) auto = Math.min(1, auto + .05); }
function use(s) { scene = s; s.resize(W, H); s.scene.add(sparks); dirty = true; }
function clear() { UI.closeAll(); hud?.dispose(); hud = null; scene?.dispose(); scene = null; app.village = null; $('tags').replaceChildren(); }
let changing = false;
/** Cambia de escena tras un fundido; la nueva se prepara tapada. */
async function go(make) { if (changing) return; changing = true; const f = $('fade'); f.classList.add('on'); await wait(220); clear(); try { await Promise.race([make(), wait(2500)]); } catch (e) { fail(e); } await wait(60); f.classList.remove('on'); changing = false; }
const warm = async s => { use(s); scene.update(.016); await s.ready; try { R.setRenderTarget(R.post.target()); await R.compileAsync(s.scene, s.cam); } catch { /* se compilará al dibujar */ } };
const menu = again => go(async () => { G.playing = false; const m = new Menu(play); await warm(m); Audio.music('village'); if (again) toast('Partida cargada', 'g_check'); });
const village = () => go(enter);
async function enter() { const v = new Village(canvas, {}); app.village = v; const b = [...v.views.values()], own = G.view.buildings, c = own.reduce((a, x) => [a[0] + x.x * 2 + 2, a[1] + x.y * 2 + 2], [0, 0]).map(k => k / own.length); v.focus(v.pos.clone().set(c[0] + 1.8, 0, c[1] + 3), innerWidth < innerHeight ? 36 : 30, true); hud = new Hud(v); v.ready = Promise.all(b.map(x => x.ready)); await warm(v); Audio.music('village'); }
function play(fresh) { go(async () => { if (fresh) newGame(); else if (!resume()) { toast('No se pudo cargar la partida', 'g_close', 'bad'); newGame(); } Audio.levels(G.view.settings); await enter(); }); }
app.menu = menu; app.fight = (b, theme) => go(async () => { await warm(new Battle(b, theme, village)); Audio.music('battle'); });

function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || .016); if (!changing && !UI.busy) adapt(t - last); last = t; if (document.hidden || window.X?.hold) return; size(); stepFx(dt); if (!scene) return; const v = app.village === scene;
  if (v && hud) { tick += dt; if (tick > 1) { tick = 0; refresh(); scene.sync(); hud.refresh(); UI.tick(); if (t - saved > 20000) { saved = t; save(); } } hud?.frame(dt); }
  teach({ village: v ? scene : null, hud, battle: scene instanceof Battle ? scene : null, changing }); const seen = stepViewer(dt); if ((seen || UI.busy) && !dirty) return; scene.update(dt); spriteScale(H * ratio, scene.cam.fov); draw(R, scene.scene, scene.cam); dirty = false;
}
G.on(ev => { if (app.village) { app.village.sync(); hud?.refresh(); } for (const e of ev) if (e.type === 'playerLevel') { Audio.play('levelup'); const l = G.c.buildings.filter(b => b.unlockLevel === e.amount).map(b => b.name); toast(`¡Comandante nivel ${e.amount}!${l.length ? ' Nuevo: ' + l.join(', ') : ''}`, 'g_star', 'gold'); } });
UI.onChange = () => { document.body.classList.toggle('covered', UI.busy); dirty = true; if (UI.busy) hud?.unpick(); if (!UI.busy && app.village) { app.village.sync(); hud?.refresh(); } };
addEventListener('pagehide', () => { if (G.playing) save(); });
function fail(e) { console.error(e); $('load').hidden = false; $('load').classList.add('bad'); $('loadt').textContent = 'No se ha podido iniciar el juego: ' + (e?.message ?? e); }

async function start(data) {
  try {
    const P = (k, s) => { $('loadb').style.width = k * 100 + '%'; $('loadt').textContent = s; }; P(.04, 'Abriendo el portal…'); try { R = makeRenderer(canvas); } catch { throw new Error('este navegador no ofrece gráficos 3D (WebGL)'); }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (G.playing) save(); fail(new Error('el dispositivo ha cerrado los gráficos. Recarga la página; tu partida está guardada')); });
    const look = loadDetail('detail.webp'); await boot(k => P(.05 + .7 * k, 'Despertando criaturas…')); await look; P(.8, 'Sembrando el planeta…'); size(); cloudStart(() => { if (scene instanceof Menu) scene.build(); }, () => play(false));
    if (data?.playing && resume()) { Audio.levels(G.view.settings); await enter(); } else { const m = new Menu(play); await warm(m); Audio.music('village'); } P(1, 'Listo'); $('load').classList.add('out'); setTimeout(() => { $('load').hidden = true; }, 400); if (G.warning) toast(G.warning, 'g_star'); requestAnimationFrame(frame); window.ready = true;
  } catch (e) { fail(e); }
}
const hot = window.claude?.hot; hot?.snapshot?.(() => { if (G.playing) save(); return { playing: G.playing }; }); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
if (location.hostname === '127.0.0.1') window.X = { S, L, test, G, UI, app, settings, act, play, get scene() { return scene; }, get hud() { return hud; }, step: async (sec, dt = 1 / 30) => { for (let k = 0; k < sec / dt; k++) { stepFx(dt); scene?.update(dt); await wait(0); } size(); stepViewer(sec); if (scene) { spriteScale(H * ratio, scene.cam.fov); draw(R, scene.scene, scene.cam); } }, info: () => ({ calls: R.post.calls, tris: R.post.tris }), get R() { return R; } };
