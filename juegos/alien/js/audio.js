// Sonido sintetizado: no hay archivos de audio. El contexto se crea con el primer toque del jugador.
import { G } from './core.js';
const R = 22050, TAU = Math.PI * 2; let ctx, master, music, fx = {}, songs = {}, playing, track = '', level = { master: 1, music: .8, effects: 1 };
const sin = (f, t) => Math.sin(t * f * TAU), noise = () => Math.random() * 2 - 1, step = (a, d, t) => a[Math.min(a.length - 1, Math.floor(t / d))];
const TONES = {
  tap: [.06, t => sin(900 + 500 * t / .06, t) * .5], open: [.16, t => sin(420 + 2600 * t, t) * .4], close: [.14, t => sin(760 - 2400 * t, t) * .35], error: [.22, t => (sin(196, t) + sin(185, t)) * .35], confirm: [.3, t => sin(t < .09 ? 660 : 990, t) * .4],
  collect: [.35, t => (sin(1320, t) + sin(t < .07 ? 1320 : 1980, t)) * .28], build: [.4, t => noise() * .3 * Math.exp(-t * 14) + sin(120 - 100 * t, t) * .6], levelup: [.9, t => sin(step([523, 659, 784, 1047], .11, t), t) * .4], hatch: [1.5, t => (sin(step([392, 523, 659, 784, 1047, 1319], .13, t), t) + .4 * sin(1568, t) * Math.min(1, t)) * .32],
  crack: [.18, t => noise() * Math.exp(-t * 30)], hit: [.22, t => noise() * .7 * Math.exp(-t * 20) + sin(170 - 400 * t, t) * .7], crit: [.4, t => noise() * .8 * Math.exp(-t * 13) + sin(240 - 420 * t, t) * .7], cast: [.45, t => sin(280 + 900 * t + 30 * Math.sin(t * 60), t) * .4], heal: [.7, t => sin(880 + 440 * Math.floor(t / .14), t) * .28],
  shield: [.5, t => (sin(330, t) + sin(495, t) + sin(663, t)) * .22], ultimate: [1.4, t => (sin(110 + 260 * t * t, t) + .5 * noise() * t) * .45], down: [.7, t => sin(330 - 330 * t, t) * .45], victory: [1.8, t => { const f = step([523, 523, 784, 698, 784, 1047], .16, t); return (sin(f, t) + .5 * sin(f * 1.5, t)) * .32; }], defeat: [1.4, t => sin(step([392, 349, 311, 262], .25, t), t) * .4]
};
const SONGS = {
  village: [84, [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], [7, -1, 11, 12, -1, 11, 7, 4, 9, -1, 12, 16, -1, 14, 12, -1, 9, -1, 12, 14, -1, 16, 14, 12, 11, -1, 14, 7, -1, -1, 11, -1], false],
  battle: [132, [[0, 3, 7, 12], [-4, 0, 3, 8], [-2, 2, 5, 10], [0, 3, 7, 10]], [12, 12, -1, 15, -1, 14, 12, 10, 8, -1, 12, -1, 15, 17, 15, 12, 14, -1, 17, 14, -1, 10, 14, -1, 12, -1, 15, 19, -1, 17, 15, 14], true]
};
function buffer(s) { const b = ctx.createBuffer(1, s.length, R); b.copyToChannel(s, 0); return b; }
function tone([len, f]) { const n = Math.floor(len * R), s = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / R; s[i] = Math.max(-1, Math.min(1, f(t) * Math.min(1, t * 300) * Math.min(1, (len - t) / (len * .6)))); } return buffer(s); }
/** Compases con colchón, bajo, arpegio y melodía. Se calcula por partes para no detener el dibujo. */
async function song([bpm, chords, tune, drums]) {
  const beat = 60 / bpm, bars = 8, n = Math.floor(bars * 4 * beat * R), s = new Float32Array(n), F = k => 220 * 2 ** ((k + 3) / 12);
  const note = (at, len, f, vol, kind) => { const a = Math.floor(at * R), m = Math.floor(len * R); for (let i = 0; i < m; i++) { const t = i / R, e = kind === 0 ? Math.min(1, t * 3) * Math.min(1, (len - t) * 3) : Math.min(1, t * 120) * Math.exp(-t * (kind === 1 ? 3.5 : 5)), p = t * f * TAU; s[(a + i) % n] += (kind === 0 ? Math.sin(p) + .3 * Math.sin(p * 2.003) + .25 * Math.sin(p * .997) : kind === 1 ? Math.sin(p + 1.2 * Math.sin(p * 2) * Math.exp(-t * 6)) : Math.sin(p) + .4 * Math.sin(3 * p)) * e * vol; } };
  for (let b = 0; b < bars; b++) {
    const c = chords[b % 4], at = b * 4 * beat; for (const k of c) note(at, 4 * beat, F(k), .05, 0); await new Promise(r => setTimeout(r));
    for (let q = 0; q < (drums ? 8 : 2); q++) note(at + q * beat * (drums ? .5 : 2), beat * (drums ? .45 : 1.8), F(c[0]) / 4 * (q % 4 === 3 ? 1.5 : 1), .17, 2); await new Promise(r => setTimeout(r));
    for (let q = 0; q < 8; q++) { note(at + q * beat / 2, beat, F(c[(q * 2 + (q >> 2)) % 4]) * 2, .04, 1); const k = tune[(b % 4) * 8 + q]; if (k >= 0 && (b >= 4 || !drums || q % 2 === 0)) note(at + q * beat / 2, beat * 1.4, F(k) * (b >= 4 ? 2 : 1), .085, 1); }
    if (drums) for (let q = 0; q < 8; q++) { const a = Math.floor((at + q * beat / 2) * R); for (let i = 0; i < R / 6; i++) { const t = i / R; s[(a + i) % n] += q % 4 === 0 ? Math.sin(60 * TAU * t + 9 * (1 - Math.exp(-t * 40))) * Math.exp(-t * 18) * .34 : q % 4 === 2 ? noise() * Math.exp(-t * 24) * .16 : noise() * Math.exp(-t * 80) * .07; } } await new Promise(r => setTimeout(r));
  } return buffer(s);
}
function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try { ctx = new C(); } catch { return; } master = ctx.createGain(); master.connect(ctx.destination); music = ctx.createGain(); music.connect(master); levels(level); const t = track; track = ''; Audio.music(t);
}
addEventListener('pointerup', wake); addEventListener('keydown', wake);
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
function levels(s) { level = s; if (!ctx) return; master.gain.value = s.master; music.gain.value = s.music * .7; }
export const Audio = {
  levels, play(id, pitch = 1) { if (!ctx) return; const b = fx[id] ??= tone(TONES[id]), s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = pitch * (.97 + Math.random() * .06); g.gain.value = level.effects * .8; s.connect(g).connect(master); s.start(); },
  async music(id) { if (id === track) return; track = id; if (!ctx) return; playing?.stop(); playing = null; if (!id) return; const b = await (songs[id] ??= song(SONGS[id])); if (track !== id) return; playing?.stop(); playing = ctx.createBufferSource(); playing.buffer = b; playing.loop = true; playing.connect(music); playing.start(); }
};
export const buzz = ms => { if (G.view?.settings.vibration) try { navigator.vibrate?.(ms); } catch { /* no disponible */ } };
