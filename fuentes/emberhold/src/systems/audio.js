import { save } from './save.js';

// Sonido y música 100% sintetizados con WebAudio: sin archivos ni licencias.
let ctx, master, sfxBus, musicBus, noiseBuf, timer, track = null, step = 0, next = 0;
const last = {};

function init() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes();
  timer = setInterval(schedule, 60);
}
function applyVolumes() {
  if (!ctx) return;
  sfxBus.gain.value = save.data.audio.sfx ? 0.55 : 0;
  musicBus.gain.value = save.data.audio.music ? 0.32 : 0;
}

function tone(f, dur, { type = 'sine', vol = 0.3, to = null, at = 0, bus = sfxBus, attack = 0.005 } = {}) {
  const t = at || ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { vol = 0.3, f = 1000, to = null, type = 'lowpass', at = 0, bus = sfxBus } = {}) {
  const t = at || ctx.currentTime, s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; flt.type = type; flt.frequency.setValueAtTime(f, t);
  if (to) flt.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(flt); flt.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}

const SFX = {
  shoot: () => { noise(0.12, { f: 3000, to: 600, type: 'bandpass', vol: 0.35 }); tone(210, 0.09, { type: 'triangle', to: 90, vol: 0.22 }); },
  hit: () => { noise(0.07, { f: 1400, vol: 0.3 }); tone(130, 0.08, { to: 60, vol: 0.25 }); },
  crit: () => { tone(1250, 0.12, { type: 'square', to: 700, vol: 0.1 }); noise(0.09, { f: 2500, vol: 0.3 }); },
  explode: () => { noise(0.6, { f: 1800, to: 90, vol: 0.7 }); tone(110, 0.5, { to: 35, vol: 0.5 }); },
  fire: () => { noise(0.55, { f: 300, to: 2600, type: 'bandpass', vol: 0.5 }); },
  ice: () => { [1800, 2400, 3100].forEach((f, i) => tone(f, 0.35, { type: 'triangle', vol: 0.09, at: ctx.currentTime + i * 0.06 })); noise(0.4, { f: 5000, type: 'highpass', vol: 0.18 }); },
  bolt: () => { noise(0.3, { f: 6000, to: 400, vol: 0.55 }); tone(90, 0.3, { type: 'sawtooth', to: 40, vol: 0.3 }); },
  enemy: () => tone(150 + Math.random() * 120, 0.2, { type: 'sawtooth', to: 70, vol: 0.09 }),
  die: () => { tone(260 + Math.random() * 100, 0.28, { type: 'sawtooth', to: 55, vol: 0.12 }); noise(0.15, { f: 800, vol: 0.2 }); },
  roar: () => { tone(120, 1.3, { type: 'sawtooth', to: 45, vol: 0.4, attack: 0.15 }); noise(1.2, { f: 500, to: 120, vol: 0.45 }); },
  wall: () => { noise(0.16, { f: 500, vol: 0.45 }); tone(75, 0.18, { to: 40, vol: 0.4 }); },
  click: () => { tone(620, 0.07, { type: 'triangle', vol: 0.18 }); tone(930, 0.05, { vol: 0.1 }); },
  deny: () => tone(170, 0.16, { type: 'square', to: 110, vol: 0.12 }),
  coin: () => { tone(1320, 0.09, { type: 'triangle', vol: 0.1 }); tone(1760, 0.14, { type: 'triangle', vol: 0.09, at: ctx.currentTime + 0.05 }); },
  buy: () => [520, 660, 880, 1040].forEach((f, i) => tone(f, 0.18, { type: 'triangle', vol: 0.16, at: ctx.currentTime + i * 0.05 })),
  win: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, 0.55, { type: 'triangle', vol: 0.22, at: ctx.currentTime + i * 0.13 })),
  lose: () => [330, 262, 220, 165].forEach((f, i) => tone(f, 0.7, { type: 'sawtooth', vol: 0.14, at: ctx.currentTime + i * 0.3 })),
};

// Secuenciador: acordes menores, bajo, arpegio y percusión.
const TRACKS = {
  menu:   { bpm: 76, roots: [45, 41, 43, 40], drums: false, arp: [0, 7, 12, 15, 12, 7, 3, 7] },
  battle: { bpm: 112, roots: [45, 45, 41, 43], drums: true, arp: [0, 12, 7, 15, 0, 12, 10, 7] },
  boss:   { bpm: 138, roots: [40, 41, 40, 46], drums: true, arp: [0, 6, 12, 13, 12, 6, 1, 0] },
};
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function schedule() {
  if (!track || !save.data.audio.music || ctx.state !== 'running') return;
  const T = TRACKS[track], len = 60 / T.bpm / 2;
  if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.25) {
    const i = step % 8, root = T.roots[Math.floor(step / 16) % T.roots.length], at = next, bus = musicBus;
    if (step % 16 === 0) [0, 3, 7].forEach((n) => tone(hz(root + 12 + n), len * 15, { type: 'sawtooth', vol: 0.035, at, bus, attack: len * 4 }));
    if (i % (T.drums ? 2 : 4) === 0) tone(hz(root - 12), len * 1.8, { type: 'triangle', vol: 0.3, at, bus });
    tone(hz(root + 12 + T.arp[i]), len * 1.4, { type: 'triangle', vol: 0.09, at, bus });
    if (T.drums) {
      if (i % 4 === 0) tone(120, 0.16, { to: 42, vol: 0.45, at, bus });
      if (i % 4 === 2) noise(0.12, { f: 1800, type: 'bandpass', vol: 0.28, at, bus });
      if (track === 'boss' || i % 2) noise(0.03, { f: 7000, type: 'highpass', vol: 0.12, at, bus });
    }
    step++; next += len;
  }
}

export const audio = {
  unlock() { init(); if (ctx && ctx.state !== 'running') ctx.resume(); },
  play(name, gap = 0.045) {
    if (!ctx || ctx.state !== 'running' || !save.data.audio.sfx) return;
    if (ctx.currentTime - (last[name] || 0) < gap) return;
    last[name] = ctx.currentTime;
    SFX[name]?.();
  },
  music(name) { if (track !== name) { track = name; step = 0; } },
  toggle(kind) { save.data.audio[kind] = !save.data.audio[kind]; save.write(); applyVolumes(); },
};
