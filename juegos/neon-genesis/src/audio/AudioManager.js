// Audio 100% procedural (WebAudio): sin ficheros externos => sin problemas de licencias.
// Música synthwave por capas (explore/combat/boss), SFX sintetizados y audio espacial con PannerNode.
const N = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI -> Hz

export class AudioManager {
  constructor(settings) {
    this.settings = settings; this.ctx = null; this.mode = 'off'; this.step = 0; this.nextT = 0; this.layerT = {}; this.charge = null; this.lastSfx = {};
  }
  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.musicG = c.createGain(); this.sfxG = c.createGain();
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    this.musicG.connect(this.master); this.sfxG.connect(this.master); this.master.connect(comp); comp.connect(c.destination);
    // buffer de ruido reutilizable
    const len = c.sampleRate * 1.5, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = b;
    // retardo con realimentación para la música
    this.delay = c.createDelay(1); this.delay.delayTime.value = 0.32; const fb = c.createGain(); fb.gain.value = 0.34; const wet = c.createGain(); wet.gain.value = 0.35;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; this.delay.connect(lp); lp.connect(fb); fb.connect(this.delay); this.delay.connect(wet); wet.connect(this.musicG);
    // capas
    this.layers = {}; for (const k of ['drums', 'bass', 'pad', 'arp', 'lead']) { const g = c.createGain(); g.gain.value = 0; g.connect(this.musicG); this.layers[k] = g; }
    this.applyVolumes();
    const m = this.mode || 'menu'; this.mode = null; this.setMode(m); // aplica el modo pedido antes de existir el audio
    this.nextT = c.currentTime + 0.05; this.step = this.step || 0;
    this.timer = setInterval(() => this._sched(), 30);
  }
  applyVolumes() {
    if (!this.ctx) return; const s = this.settings, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.get('volMaster'), t, 0.05); this.musicG.gain.setTargetAtTime(s.get('volMusic') * 0.55, t, 0.05); this.sfxG.gain.setTargetAtTime(s.get('volSfx'), t, 0.05);
  }
  update(dt, cam) {
    if (!this.ctx) return; const l = this.ctx.listener, p = cam.position;
    if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; const f = cam.getWorldDirection(this._f || (this._f = new cam.position.constructor())); l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; }
  }
  setMode(m) {
    if (this.mode === m) return; this.mode = m; if (!this.ctx) return;
    const t = this.ctx.currentTime, T = { menu: { pad: 0.5, arp: 0.35, bass: 0, drums: 0, lead: 0 }, explore: { pad: 0.5, arp: 0.3, bass: 0.7, drums: 0.45, lead: 0 }, combat: { pad: 0.35, arp: 0.35, bass: 0.9, drums: 0.9, lead: 0.3 }, boss: { pad: 0.4, arp: 0.4, bass: 1, drums: 1, lead: 0.55 }, off: { pad: 0, arp: 0, bass: 0, drums: 0, lead: 0 } }[m];
    for (const k in this.layers) this.layers[k].gain.setTargetAtTime(T[k], t, 0.6);
    this.tempo = { menu: 96, explore: 108, combat: 132, boss: 144, off: 100 }[m];
    this.prog = m === 'boss' ? [[50, 38], [46, 34], [53, 41], [48, 36]] : [[57, 33], [53, 29], [48, 36], [55, 31]]; // [acorde root, bajo]
    this.minor = true;
  }
  // -------- Secuenciador --------
  _sched() {
    const c = this.ctx; if (!c || this.mode === 'off') return;
    while (this.nextT < c.currentTime + 0.12) { if (this.nextT < c.currentTime - 0.3) this.nextT = c.currentTime + 0.05; this._step(this.step, this.nextT); this.nextT += 60 / (this.tempo || 100) / 4; this.step = (this.step + 1) % 64; }
  }
  _step(s, t) {
    const m = this.mode, c = this.ctx, bar = Math.floor(s / 16) % 4, st = s % 16, [root, bassN] = this.prog[bar];
    const L = this.layers;
    // percusión
    if (st % 4 === 0) this._kick(t, L.drums); if (m === 'combat' || m === 'boss') { if (st === 6 || st === 14) this._kick(t, L.drums, 0.6); }
    if (st === 4 || st === 12) this._clap(t, L.drums); if (st % 2 === 0 || m !== 'explore') this._hat(t, L.drums, st % 4 === 2 ? 0.5 : 0.25);
    // bajo
    const bn = (m === 'boss' || m === 'combat') ? (st % 2 === 0 ? bassN : bassN + (st % 4 === 3 ? 12 : 0)) : (st % 4 === 0 || st === 10 ? bassN : null);
    if (bn != null && (m === 'boss' || m === 'combat' || st % 4 === 0 || st === 10)) this._bass(t, N(bn), L.bass, m === 'explore' ? 0.22 : 0.12);
    // pad (cada compás)
    if (st === 0) { for (const iv of [0, 3, 7, 10]) this._pad(t, N(root - 12 + iv), L.pad, 60 / this.tempo * 4); }
    // arpegio
    const arp = [0, 7, 12, 15, 12, 7, 3, 7]; if (st % 2 === 0) this._arp(t, N(root + 12 + arp[(st / 2) % 8]), L.arp, 0.14);
    // lead
    if (m === 'combat' || m === 'boss') { const mel = [0, null, 12, null, 10, null, 7, 8, 7, null, 3, null, 5, null, 7, null]; const n = mel[st]; if (n != null) this._lead(t, N(root + 24 + n - (bar % 2) * 2), L.lead, 0.22); }
  }
  _env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  _kick(t, out, v = 1) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); this._env(g, t, 0.003, 0.22, v * 0.9); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3); }
  _clap(t, out) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8; this._env(g, t, 0.002, 0.16, 0.6); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + 0.2); }
  _hat(t, out, v) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; f.type = 'highpass'; f.frequency.value = 7500; this._env(g, t, 0.001, 0.04, v * 0.5); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + 0.06); }
  _bass(t, f, out, d) { const c = this.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.setValueAtTime(900, t); fl.frequency.exponentialRampToValueAtTime(160, t + d + 0.1); this._env(g, t, 0.005, d + 0.1, 0.55); o.connect(fl); fl.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.2); }
  _pad(t, f, out, dur) { const c = this.ctx, g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1100; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + dur * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.05); fl.connect(g); g.connect(out); for (const dt of [-7, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(fl); o.start(t); o.stop(t + dur * 1.1); } }
  _arp(t, f, out, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = 'square'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 2600; this._env(g, t, 0.003, 0.16, v); o.connect(fl); fl.connect(g); g.connect(out); g.connect(this.delay); o.start(t); o.stop(t + 0.2); }
  _lead(t, f, out, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 3200; this._env(g, t, 0.01, 0.28, v); o.connect(fl); fl.connect(g); g.connect(out); g.connect(this.delay); o.start(t); o.stop(t + 0.36); }

  // -------- SFX primitivas --------
  _tone(out, t, f0, f1, dur, type = 'sine', vol = 0.4, atk = 0.004) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); this._env(g, t, atk, dur, vol); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + atk + 0.05); }
  _noise(out, t, dur, vol, type = 'lowpass', f0 = 2000, f1 = f0, q = 1) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); this._env(g, t, 0.003, dur, vol); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); }
  _recipes() {
    const T = (o, t, ...a) => this._tone(o, t, ...a), Nz = (o, t, ...a) => this._noise(o, t, ...a);
    return this._R || (this._R = {
      plasma: (o, t) => { T(o, t, 1100, 220, 0.13, 'sawtooth', 0.28); Nz(o, t, 0.05, 0.25, 'highpass', 4000); },
      shotgun: (o, t) => { Nz(o, t, 0.4, 0.8, 'lowpass', 3500, 150); T(o, t, 140, 40, 0.3, 'sine', 0.7); T(o, t, 420, 90, 0.2, 'sawtooth', 0.25); },
      rifle: (o, t) => { T(o, t, 2200, 260, 0.3, 'sine', 0.4); T(o, t, 700, 90, 0.3, 'sawtooth', 0.28); Nz(o, t, 0.12, 0.3, 'highpass', 3000); },
      launch: (o, t) => { Nz(o, t, 0.35, 0.4, 'bandpass', 400, 2400, 2); T(o, t, 180, 420, 0.25, 'square', 0.18); },
      wormhole: (o, t) => { T(o, t, 70, 320, 0.7, 'sine', 0.6); T(o, t, 900, 90, 0.7, 'sawtooth', 0.15); Nz(o, t, 0.6, 0.3, 'bandpass', 300, 1800, 3); },
      wormholeOpen: (o, t) => { T(o, t, 60, 180, 1.0, 'sine', 0.5); Nz(o, t, 0.9, 0.35, 'bandpass', 200, 1200, 4); },
      sword: (o, t) => { Nz(o, t, 0.2, 0.5, 'bandpass', 900, 3600, 1.4); T(o, t, 1500, 400, 0.18, 'sine', 0.12); },
      swing: (o, t) => { Nz(o, t, 0.16, 0.4, 'bandpass', 900, 3000, 1.2); },
      punch: (o, t) => { Nz(o, t, 0.1, 0.5, 'lowpass', 1500, 300); T(o, t, 180, 60, 0.12, 'sine', 0.5); },
      slashHit: (o, t) => { Nz(o, t, 0.12, 0.45, 'highpass', 3500); T(o, t, 900, 300, 0.1, 'square', 0.12); },
      hit: (o, t) => { Nz(o, t, 0.08, 0.4, 'lowpass', 2500, 400); T(o, t, 340, 90, 0.1, 'triangle', 0.35); },
      crit: (o, t) => { Nz(o, t, 0.1, 0.45, 'lowpass', 3000, 400); T(o, t, 420, 100, 0.12, 'triangle', 0.4); T(o, t, 1700, 2400, 0.18, 'sine', 0.25); },
      impact: (o, t) => { Nz(o, t, 0.06, 0.3, 'bandpass', 1500, 500); },
      zap: (o, t) => { Nz(o, t, 0.18, 0.4, 'highpass', 2500, 6000); T(o, t, 800, 2600, 0.15, 'square', 0.14); T(o, t, 2200, 500, 0.1, 'sawtooth', 0.1); },
      explosion: (o, t) => { Nz(o, t, 0.8, 0.9, 'lowpass', 2200, 50); T(o, t, 100, 28, 0.6, 'sine', 0.8); },
      jump: (o, t) => { T(o, t, 300, 620, 0.12, 'sine', 0.25); }, doubleJump: (o, t) => { T(o, t, 480, 1100, 0.16, 'sine', 0.28); T(o, t, 960, 1700, 0.12, 'triangle', 0.12); },
      land: (o, t) => { Nz(o, t, 0.12, 0.35, 'lowpass', 600, 120); T(o, t, 100, 45, 0.12, 'sine', 0.4); },
      step: (o, t) => { Nz(o, t, 0.04, 0.12, 'bandpass', 700 + Math.random() * 300, 300); },
      slide: (o, t) => { Nz(o, t, 0.5, 0.25, 'highpass', 1200, 400); }, grab: (o, t) => { T(o, t, 250, 150, 0.08, 'square', 0.2); },
      dashKai: (o, t) => { T(o, t, 180, 1800, 0.22, 'sawtooth', 0.22); Nz(o, t, 0.2, 0.4, 'bandpass', 800, 5000, 2); T(o, t, 90, 50, 0.2, 'sine', 0.4); },
      dashAkira: (o, t) => { T(o, t, 1800, 300, 0.2, 'sine', 0.3); T(o, t, 2600, 800, 0.18, 'triangle', 0.15); Nz(o, t, 0.15, 0.3, 'highpass', 4000); },
      blink: (o, t) => { T(o, t, 2000, 200, 0.25, 'sine', 0.35); T(o, t, 300, 1800, 0.2, 'triangle', 0.2); Nz(o, t, 0.2, 0.25, 'highpass', 5000); },
      hurt: (o, t) => { T(o, t, 260, 70, 0.3, 'sawtooth', 0.4); Nz(o, t, 0.15, 0.4, 'lowpass', 1800, 300); },
      deny: (o, t) => { T(o, t, 140, 120, 0.1, 'square', 0.2); T(o, t + 0.1, 120, 100, 0.12, 'square', 0.2); },
      select: (o, t) => { T(o, t, 900, 1300, 0.07, 'square', 0.12); }, pickup: (o, t) => { T(o, t, 800, 800, 0.08, 'sine', 0.2); T(o, t + 0.06, 1200, 1200, 0.1, 'sine', 0.2); T(o, t + 0.12, 1700, 1700, 0.14, 'sine', 0.2); },
      coin: (o, t) => { T(o, t, 1400, 1400, 0.05, 'square', 0.1); T(o, t + 0.05, 2100, 2100, 0.1, 'square', 0.1); },
      upgrade: (o, t) => { [0, 4, 7, 12].forEach((n, i) => T(o, t + i * 0.07, N(72 + n), N(72 + n), 0.2, 'triangle', 0.25)); },
      levelUp: (o, t) => { [0, 4, 7, 12, 16, 19].forEach((n, i) => { T(o, t + i * 0.08, N(67 + n), N(67 + n), 0.3, 'triangle', 0.3); T(o, t + i * 0.08, N(55 + n), N(55 + n), 0.3, 'sawtooth', 0.1); }); },
      quest: (o, t) => { [0, 7, 12].forEach((n, i) => T(o, t + i * 0.12, N(69 + n), N(69 + n), 0.35, 'sine', 0.3)); },
      switch: (o, t) => { T(o, t, 200, 2400, 0.3, 'sawtooth', 0.2); Nz(o, t, 0.3, 0.4, 'highpass', 1000, 8000); [0, 4, 7].forEach((n, i) => T(o, t + 0.1, N(76 + n), N(76 + n), 0.3, 'sine', 0.2)); },
      presentation: (o, t) => { [0, 7, 12, 16, 19, 24].forEach((n, i) => T(o, t + i * 0.09, N(72 + n), N(72 + n), 0.5, 'sine', 0.2)); Nz(o, t, 0.8, 0.25, 'highpass', 3000, 9000); },
      overload: (o, t) => { Nz(o, t, 0.5, 0.8, 'bandpass', 3000, 300, 1); T(o, t, 70, 30, 0.5, 'sine', 0.8); T(o, t, 1500, 200, 0.3, 'sawtooth', 0.3); },
      energyShot: (o, t) => { T(o, t, 300, 2000, 0.25, 'sawtooth', 0.3); T(o, t, 80, 40, 0.4, 'sine', 0.6); Nz(o, t, 0.3, 0.4, 'highpass', 2500); },
      hack: (o, t) => { for (let i = 0; i < 8; i++) T(o, t + i * 0.045, 600 + Math.random() * 1800, 600 + Math.random() * 1800, 0.05, 'square', 0.12); },
      blades: (o, t) => { Nz(o, t, 0.4, 0.5, 'bandpass', 1200, 4000, 1.5); T(o, t, 900, 1800, 0.3, 'sine', 0.2); },
      summon: (o, t) => { [0, 7, 12].forEach((n, i) => T(o, t + i * 0.06, N(76 + n), N(88 + n), 0.3, 'triangle', 0.2)); },
      gravity: (o, t) => { T(o, t, 120, 40, 0.8, 'sine', 0.6); T(o, t, 260, 100, 0.7, 'triangle', 0.25); },
      droneShot: (o, t) => { T(o, t, 1600, 600, 0.06, 'square', 0.1); },
      enemyShot: (o, t) => { T(o, t, 700, 220, 0.1, 'square', 0.14); },
      enemyDie: (o, t) => { Nz(o, t, 0.4, 0.6, 'lowpass', 2500, 100); T(o, t, 300, 40, 0.4, 'sawtooth', 0.3); },
      telegraph: (o, t) => { T(o, t, 880, 880, 0.07, 'square', 0.14); T(o, t + 0.1, 880, 880, 0.07, 'square', 0.14); },
      slam: (o, t) => { Nz(o, t, 0.5, 0.9, 'lowpass', 900, 60); T(o, t, 80, 25, 0.5, 'sine', 0.9); },
      chargeGo: (o, t) => { T(o, t, 100, 300, 0.4, 'sawtooth', 0.3); Nz(o, t, 0.4, 0.4, 'bandpass', 400, 1500); },
      growl: (o, t) => { T(o, t, 90, 60, 0.5, 'sawtooth', 0.35); Nz(o, t, 0.4, 0.3, 'bandpass', 300, 200, 4); },
      bite: (o, t) => { Nz(o, t, 0.1, 0.5, 'highpass', 2000); T(o, t, 200, 80, 0.1, 'square', 0.25); }, leap: (o, t) => { Nz(o, t, 0.25, 0.35, 'bandpass', 500, 1500); },
      vanish: (o, t) => { T(o, t, 1500, 100, 0.3, 'sine', 0.25); Nz(o, t, 0.25, 0.3, 'highpass', 3000); },
      bossRoar: (o, t) => { T(o, t, 70, 35, 1.6, 'sawtooth', 0.7); T(o, t, 140, 55, 1.5, 'square', 0.25); Nz(o, t, 1.4, 0.7, 'bandpass', 200, 600, 3); },
      bossDie: (o, t) => { Nz(o, t, 2.5, 0.9, 'lowpass', 3000, 40); T(o, t, 90, 20, 2.2, 'sine', 0.9); },
      ringShot: (o, t) => { T(o, t, 500, 120, 0.4, 'sawtooth', 0.4); Nz(o, t, 0.3, 0.4, 'bandpass', 600, 2000); },
      parry: (o, t) => { T(o, t, 2400, 2400, 0.5, 'sine', 0.35); T(o, t, 3600, 3600, 0.4, 'sine', 0.2); T(o, t, 1200, 1200, 0.3, 'triangle', 0.2); Nz(o, t, 0.1, 0.4, 'highpass', 5000); },
      block: (o, t) => { T(o, t, 600, 300, 0.12, 'square', 0.2); Nz(o, t, 0.1, 0.4, 'bandpass', 1500, 800); },
      stormStart: (o, t) => { Nz(o, t, 1.2, 0.8, 'bandpass', 500, 8000, 1); T(o, t, 60, 200, 1.0, 'sawtooth', 0.4); [0, 7, 12, 19].forEach((n, i) => T(o, t + i * 0.1, N(60 + n), N(60 + n), 0.8, 'square', 0.12)); },
      eclipseStart: (o, t) => { T(o, t, 50, 25, 1.8, 'sine', 0.8); T(o, t, 400, 3000, 1.4, 'sine', 0.2); Nz(o, t, 1.4, 0.4, 'highpass', 1000, 9000); },
      eclipseSlash: (o, t) => { Nz(o, t, 0.25, 0.7, 'highpass', 2000, 8000); T(o, t, 2400, 200, 0.2, 'sawtooth', 0.25); },
      ui: (o, t) => { T(o, t, 1100, 1500, 0.04, 'square', 0.07); }, uiBack: (o, t) => { T(o, t, 800, 500, 0.06, 'square', 0.07); }, uiOpen: (o, t) => { T(o, t, 400, 1200, 0.12, 'sine', 0.15); },
      dialogue: (o, t) => { T(o, t, 900, 1100, 0.04, 'square', 0.05); }, checkpoint: (o, t) => { [0, 5, 9, 12].forEach((n, i) => T(o, t + i * 0.08, N(72 + n), N(72 + n), 0.3, 'sine', 0.2)); },
      thunder: (o, t) => { Nz(o, t, 1.0, 0.6, 'lowpass', 900, 60); },
    });
  }
  sfx(name, vol = 1) {
    if (!this.ctx || !this._recipes()[name]) return; const now = this.ctx.currentTime;
    if (this.lastSfx[name] && now - this.lastSfx[name] < 0.025) return; this.lastSfx[name] = now;
    const g = this.ctx.createGain(); g.gain.value = vol; g.connect(this.sfxG); this._recipes()[name](g, now + 0.002);
  }
  /** SFX posicional. */
  sfx3d(name, pos, vol = 1) {
    if (!this.ctx || !this._recipes()[name]) return; const now = this.ctx.currentTime, cam = this.cam;
    if (cam) { const d = cam.position.distanceTo(pos); if (d > 70) return; vol *= Math.max(0.12, 1 - d / 70); }
    if (this.lastSfx[name] && now - this.lastSfx[name] < 0.03) return; this.lastSfx[name] = now;
    const p = this.ctx.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 8; p.rolloffFactor = 0.7; if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; }
    const g = this.ctx.createGain(); g.gain.value = vol; g.connect(p); p.connect(this.sfxG); this._recipes()[name](g, now + 0.002);
  }
  /** Voz provisional: gorjeos "estilo anime" por personaje. */
  voice(id, len = 0.8) {
    if (!this.ctx) return; const c = this.ctx, t0 = c.currentTime, base = id === 'kai' ? 150 : id === 'akira' ? 260 : id === 'mira' ? 300 : id === 'boss' ? 70 : 200;
    const g = c.createGain(); g.gain.value = 0.5; g.connect(this.sfxG); const n = Math.round(len * 9);
    for (let i = 0; i < n; i++) { const f = base * (1 + (Math.random() - 0.3) * 0.5 + (i % 3 === 0 ? 0.25 : 0)); this._tone(g, t0 + i * 0.09, f, f * 1.08, 0.08, id === 'kai' ? 'sawtooth' : 'triangle', 0.12); }
  }
  /** Zumbido de carga del rifle según nivel de carga 0..1 */
  chargeLoop(level) {
    if (!this.ctx) return;
    if (level <= 0) { if (this.charge) { this.charge.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03); const o = this.charge.o; setTimeout(() => o.stop(), 200); this.charge = null; } return; }
    if (!this.charge) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sawtooth'; g.gain.value = 0; o.connect(g); g.connect(this.sfxG); o.start(); this.charge = { o, g }; }
    this.charge.o.frequency.setTargetAtTime(150 + level * 900, this.ctx.currentTime, 0.04); this.charge.g.gain.setTargetAtTime(0.06 + level * 0.1, this.ctx.currentTime, 0.04);
  }
}
