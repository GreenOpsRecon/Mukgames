/** Sonido 100% sintetizado con WebAudio: efectos y música propios, sin archivos ni licencias de terceros. */
import { save } from './save';

let ctx: AudioContext | null = null;
let master: GainNode, sfxBus: GainNode, musicBus: GainNode;
let noiseBuf: AudioBuffer;
const last: Record<string, number> = {};

export function initAudio(): void {
  if (ctx) { if (ctx.state === 'suspended') void ctx.resume(); return; }
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = 0.8; master.connect(comp);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes();
  startMusicClock();
}

export function applyVolumes(): void {
  if (!ctx) return;
  sfxBus.gain.value = save.settings.sfx;
  musicBus.gain.value = save.settings.music * 0.55;
}

export function suspendAudio(on: boolean): void {
  if (!ctx) return;
  void (on ? ctx.suspend() : ctx.resume());
}

function tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0, bus: GainNode = sfxBus): void {
  const t = ctx!.currentTime + delay;
  const o = ctx!.createOscillator(), g = ctx!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur: number, vol: number, f0: number, f1: number, type: BiquadFilterType = 'lowpass', delay = 0, bus: GainNode = sfxBus): void {
  const t = ctx!.currentTime + delay;
  const s = ctx!.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx!.createBiquadFilter(); f.type = type;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  const g = ctx!.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(bus);
  s.start(t, Math.random()); s.stop(t + dur + 0.02);
}

const R = (v: number) => v * (0.93 + Math.random() * 0.14);

const SFX: Record<string, [number, () => void]> = {
  // [intervalo mínimo en ms, generador]
  laser: [60, () => tone('square', R(900), 240, 0.09, 0.09)],
  pew: [70, () => tone('square', R(1300), 500, 0.05, 0.05)],
  shotgun: [90, () => { noise(0.16, 0.28, 2600, 300); tone('triangle', 180, 60, 0.12, 0.2); }],
  plasma: [80, () => tone('sine', R(320), 700, 0.16, 0.16)],
  cannon: [120, () => { tone('sawtooth', R(220), 45, 0.35, 0.18); noise(0.25, 0.2, 900, 100); }],
  rocket: [100, () => noise(0.3, 0.16, 500, 2600, 'bandpass')],
  bolt: [70, () => tone('triangle', R(1500), 320, 0.1, 0.14)],
  zap: [90, () => { tone('sawtooth', R(1700), 160, 0.12, 0.07); noise(0.09, 0.12, 6000, 2000, 'highpass'); }],
  swish: [90, () => noise(0.12, 0.16, 900, 4200, 'bandpass')],
  saw: [140, () => tone('sawtooth', R(210), 260, 0.08, 0.035)],
  hammer: [120, () => { tone('sine', 150, 38, 0.3, 0.45); noise(0.18, 0.22, 700, 100); }],
  flame: [110, () => noise(0.18, 0.09, 1200, 400)],
  click: [100, () => tone('square', R(600), 380, 0.05, 0.08)],
  rail: [100, () => { tone('sawtooth', 2400, 120, 0.25, 0.11); tone('sine', 120, 60, 0.2, 0.2); }],
  disc: [90, () => tone('triangle', R(500), 900, 0.12, 0.1)],
  hit: [45, () => noise(0.05, 0.1, R(3200), 800)],
  crit: [70, () => { tone('square', R(1800), 900, 0.08, 0.08); noise(0.06, 0.12, 5000, 1500); }],
  die: [55, () => { tone('sine', R(420), 90, 0.14, 0.16); noise(0.08, 0.1, 1600, 300); }],
  boom: [90, () => { noise(0.45, 0.42, 1800, 60); tone('sine', 120, 32, 0.4, 0.4); }],
  gem: [35, () => { const f = R(1250); tone('sine', f, f * 1.02, 0.06, 0.09); tone('sine', f * 1.5, f * 1.5, 0.08, 0.07, 0.04); }],
  level: [200, () => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.18, 0.2, i * 0.08))],
  buy: [80, () => { tone('square', 660, 660, 0.07, 0.1); tone('square', 990, 990, 0.12, 0.1, 0.07); }],
  no: [120, () => tone('sawtooth', 190, 120, 0.15, 0.12)],
  hurt: [120, () => { tone('sawtooth', 300, 70, 0.22, 0.24); noise(0.12, 0.2, 1500, 200); }],
  dodge: [120, () => noise(0.14, 0.12, 2000, 6000, 'highpass')],
  dead: [500, () => [392, 330, 262, 196, 98].forEach((f, i) => tone('sawtooth', f, f * 0.8, 0.35, 0.18, i * 0.18))],
  ability: [100, () => { tone('sine', 200, 1200, 0.3, 0.22); noise(0.3, 0.14, 400, 5000, 'bandpass'); }],
  boss: [800, () => [0, 0.35, 0.7].forEach((d) => { tone('sawtooth', 110, 82, 0.3, 0.26, d); tone('square', 55, 41, 0.3, 0.2, d); })],
  spit: [120, () => tone('sine', R(280), 120, 0.1, 0.11)],
  ui: [40, () => tone('sine', 720, 960, 0.05, 0.09)],
  hover: [40, () => tone('sine', 1100, 1200, 0.025, 0.035)],
  wave: [300, () => [392, 523, 784].forEach((f, i) => tone('square', f, f, 0.14, 0.09, i * 0.1))],
};

export function sfx(name: string): void {
  if (!ctx || ctx.state !== 'running' || save.settings.sfx <= 0) return;
  const s = SFX[name];
  if (!s) return;
  const now = performance.now();
  if (now - (last[name] ?? 0) < s[0]) return;
  last[name] = now;
  s[1]();
}

// ------------------------------------------------------------------ música generativa
// Cada pista: tónica, progresión, tempo y timbre. El secuenciador agenda con 200 ms de antelación.
const TRACKS = [
  { root: 57, prog: [0, 5, 3, 4], bpm: 108, lead: 'triangle' as OscillatorType, minor: false },
  { root: 53, prog: [0, 3, 5, 4], bpm: 100, lead: 'sine' as OscillatorType, minor: true },
  { root: 55, prog: [0, 0, 5, 3], bpm: 120, lead: 'square' as OscillatorType, minor: true },
  { root: 52, prog: [0, 1, 0, 4], bpm: 104, lead: 'triangle' as OscillatorType, minor: true },
  { root: 50, prog: [0, 5, 1, 4], bpm: 132, lead: 'sawtooth' as OscillatorType, minor: true },
  { root: 49, prog: [0, 1, 5, 6], bpm: 92, lead: 'sine' as OscillatorType, minor: true },
];
let track = 0, step = 0, nextT = 0, intensity = 0;
export function setMusic(t: number, inten: number): void { track = t % TRACKS.length; intensity = inten; }

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

function startMusicClock(): void {
  nextT = ctx!.currentTime + 0.1;
  setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.2) {
      if (save.settings.music > 0) playStep(step, nextT - ctx.currentTime);
      nextT += 60 / TRACKS[track].bpm / 4;
      step = (step + 1) % 128;
    }
  }, 50);
}

function playStep(s: number, d: number): void {
  const T = TRACKS[track];
  const scale = T.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const deg = (i: number) => T.root + scale[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7);
  const chord = T.prog[Math.floor(s / 32) % 4];
  const beat = s % 16;
  // bajo
  if (beat % 4 === 0 || (intensity > 0 && beat === 14)) {
    const f = midi(deg(chord) - 12);
    tone('triangle', f, f, 0.22, 0.3, d, musicBus);
  }
  // acorde de fondo
  if (s % 32 === 0) for (const i of [0, 2, 4]) { const f = midi(deg(chord + i)); tone('sine', f, f, 2.2, 0.07, d, musicBus); }
  // melodía: patrón determinista por pista
  const pat = [0, -1, 2, -1, 4, -1, 2, 7, -1, 4, -1, 2, 1, -1, 4, -1];
  const p = pat[(beat + (s >= 64 ? track * 3 : 0)) % 16];
  if (p >= 0 && (s % 2 === 0) && (intensity > 0 || s % 64 >= 32)) {
    const f = midi(deg(chord + p) + 12);
    tone(T.lead, f, f, 0.14, T.lead === 'sine' || T.lead === 'triangle' ? 0.09 : 0.035, d, musicBus);
  }
  // percusión en combate
  if (intensity > 0) {
    if (beat === 0 || beat === 8) tone('sine', 140, 40, 0.16, 0.4, d, musicBus);
    if (beat === 4 || beat === 12) noise(0.1, 0.14, 3000, 900, 'bandpass', d, musicBus);
    if (beat % 2 === 0) noise(0.03, 0.05, 9000, 7000, 'highpass', d, musicBus);
    if (intensity > 1 && beat % 2 === 1) noise(0.02, 0.04, 9000, 8000, 'highpass', d, musicBus);
  }
}
