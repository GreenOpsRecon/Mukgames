/* Audio 100 % sintetizado con WebAudio: efectos arcade y música chiptune original */
(function () {
  'use strict';
  const P = window.PLUMO;
  let ac = null, master, sfxBus, musicBus, noiseBuf, timer = null;
  let nextTime = 0, stepIx = 0, musicMode = 'menu';

  function init() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ac = new AC(); } catch (e) { return false; }
    master = ac.createDynamicsCompressor();
    master.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.5; sfxBus.connect(master);
    musicBus = ac.createGain(); musicBus.gain.value = 0.16; musicBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  function tone(type, f0, f1, dur, vol, when, bus) {
    const t = when || ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, freq, type, when, bus) {
    const t = when || ac.currentTime;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf;
    f.type = type; f.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus || sfxBus);
    s.start(t); s.stop(t + dur + 0.02);
  }

  const SFX = {
    flap() { noise(0.09, 0.22, 1400, 'bandpass'); tone('triangle', 320, 620, 0.09, 0.22); },
    point() { const t = ac.currentTime; tone('square', 784, 784, 0.07, 0.16, t); tone('square', 1175, 1175, 0.13, 0.16, t + 0.07); },
    gem() { const t = ac.currentTime; [1319, 1661, 1976, 2637].forEach((f, i) => tone('square', f, f, 0.08, 0.1, t + i * 0.045)); },
    near() { tone('triangle', 900, 1500, 0.1, 0.14); },
    hit() { noise(0.25, 0.7, 900, 'lowpass'); tone('square', 220, 50, 0.22, 0.3); },
    fall() { tone('triangle', 700, 110, 0.55, 0.2); },
    thud() { noise(0.16, 0.5, 300, 'lowpass'); tone('sine', 130, 40, 0.18, 0.5); },
    button() { tone('square', 520, 780, 0.06, 0.14); },
    deny() { tone('square', 200, 150, 0.14, 0.14); },
    unlock() { const t = ac.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, 0.14, 0.15, t + i * 0.08)); },
    record() {
      const t = ac.currentTime;
      [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3], [988, 0.45], [1047, 0.55], [1319, 0.68]]
        .forEach(([f, d]) => { tone('square', f, f, 0.16, 0.15, t + d); tone('triangle', f / 2, f / 2, 0.16, 0.2, t + d); });
    }
  };

  /* Música: bucle de 4 compases (I–vi–IV–V) con melodía propia */
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const BASS = [48, 45, 41, 43];
  const CHORD = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
  const LEAD = [
    76, 0, 79, 0, 84, 0, 83, 79, 0, 0, 76, 0, 74, 0, 76, 0,
    72, 0, 76, 0, 81, 0, 79, 76, 0, 0, 72, 0, 74, 0, 72, 0,
    69, 0, 72, 0, 77, 0, 76, 72, 0, 0, 69, 0, 72, 0, 74, 0,
    71, 0, 74, 0, 79, 0, 81, 0, 83, 0, 79, 0, 74, 0, 0, 0
  ];

  function schedule() {
    if (!ac || ac.state !== 'running') return;
    const bpm = musicMode === 'play' ? 126 : 104;
    const s = 60 / bpm / 4;
    if (nextTime < ac.currentTime) nextTime = ac.currentTime + 0.05;
    while (nextTime < ac.currentTime + 0.25) {
      const i = stepIx % 64, bar = (i / 16) | 0, k = i % 16;
      if (k % 4 === 0) tone('triangle', midi(BASS[bar]), midi(BASS[bar]), s * 3.2, 0.55, nextTime, musicBus);
      if (k % 4 === 2) tone('triangle', midi(BASS[bar] + 7), midi(BASS[bar] + 7), s * 1.5, 0.3, nextTime, musicBus);
      if (k % 2 === 0) { const n = CHORD[bar][(k / 2) % 3] + 12; tone('square', midi(n), midi(n), s * 1.4, 0.07, nextTime, musicBus); }
      if (LEAD[i]) tone('square', midi(LEAD[i]), midi(LEAD[i]), s * 2.4, 0.17, nextTime, musicBus);
      if (musicMode === 'play' && k % 4 === 2) noise(0.04, 0.16, 6000, 'highpass', nextTime, musicBus);
      nextTime += s; stepIx++;
    }
  }

  P.audio = {
    // Debe llamarse desde un gesto del usuario (requisito de iOS/Chrome)
    unlock() {
      if (!init()) return;
      if (ac.state !== 'running') ac.resume().catch(() => {});
      if (!timer) timer = setInterval(schedule, 60);
    },
    play(name) {
      if (!P.save.opts.sfx || !ac || ac.state !== 'running') return;
      SFX[name]();
    },
    music(mode) {
      musicMode = mode;
      if (!ac) return;
      const on = P.save.opts.music && mode !== 'off';
      musicBus.gain.setTargetAtTime(on ? (mode === 'duck' ? 0.05 : 0.16) : 0.0001, ac.currentTime, 0.08);
    },
    refresh() { this.music(musicMode); },
    suspend() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); },
    resume() { if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); }
  };
})();
