/* Efectos arcade sintetizados con Web Audio (sin archivos de sonido). */
(function () {
  let ctx = null, master = null, noise = null;
  let muted = SNK.storage.getMuted();

  /* Debe llamarse desde un gesto del usuario (requisito de iOS y Chrome). */
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.22;
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch (e) { ctx = null; }
  }

  function tone(freq, { at = 0, dur = 0.1, type = 'square', to = null, vol = 1 } = {}) {
    if (muted || !ctx) return;
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.5 * vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function crash(dur = 0.3) {
    if (muted || !ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = noise;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, t);
    filter.frequency.exponentialRampToValueAtTime(120, t + dur);
    gain.gain.setValueAtTime(0.9, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(master);
    src.start(t);
    src.stop(t + dur);
  }

  SNK.audio = {
    unlock,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      SNK.storage.setMuted(muted);
      if (!muted) { unlock(); this.click(); }
      return muted;
    },
    click() { tone(520, { dur: 0.06 }); tone(780, { at: 0.04, dur: 0.07 }); },
    eat(n = 0) {
      const f = 440 * Math.pow(2, (n % 5) * 2 / 12);
      tone(f, { dur: 0.07, to: f * 1.5 });
      tone(f * 2, { at: 0.06, dur: 0.09 });
    },
    die() {
      crash();
      tone(330, { dur: 0.55, type: 'sawtooth', to: 45 });
      tone(165, { at: 0.12, dur: 0.6, to: 40, vol: 0.7 });
    },
    levelUp() { [523, 659, 784].forEach((f, i) => tone(f, { at: 0.12 + i * 0.07, dur: 0.1, type: 'triangle' })); },
    record() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, { at: 0.1 + i * 0.1, dur: 0.14 })); },
    beep(last) { tone(last ? 880 : 440, { dur: last ? 0.18 : 0.09, type: 'triangle' }); }
  };
})();
