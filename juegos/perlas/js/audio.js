/* Sonidos sintetizados y murmullo submarino. */
let ac = null, amb = null, last = 0, on = true;
export function wake() {
  try {
    if (!ac) {
      ac = new (window.AudioContext||window.webkitAudioContext)();
      const buf = ac.createBuffer(1, ac.sampleRate*3, ac.sampleRate), d = buf.getChannelData(0);
      let v = 0; for (let i=0;i<d.length;i++) { v = (v + .02*(Math.random()*2-1))/1.02; d[i] = v*3.5; }
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(); amb = ac.createGain();
      src.buffer = buf; src.loop = true; f.type='lowpass'; f.frequency.value = 420; amb.gain.value = on ? .09 : 0;
      src.connect(f).connect(amb).connect(ac.destination); src.start();
    }
    if (ac.state==='suspended') ac.resume();
  } catch (e) {}
}
export function setSound(v) { on = v; if (amb) amb.gain.value = v ? .09 : 0; }
export function tone(f, dur=.1, type='sine', vol=.07, delay=0, slide=1.6) {
  if (!ac || !on) return;
  const t = ac.currentTime+delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(f*slide,t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t+dur);
}
export const snd = {
  pop(k=0){ const n = performance.now(); if (n-last<55) return; last = n; tone(330+Math.random()*90+k*200, .09); },
  swing(){ tone(180,.15,'triangle',.05,0,.5); },
  shot(){ tone(140,.3,'sine',.12,0,3); },
  boom(){ tone(90,.35,'triangle',.14,0,.4); tone(520,.2,'sine',.05,.03); },
  buy(){ tone(440,.08,'triangle'); tone(660,.14,'triangle',.07,.07); },
  bank(){ [660,880,1100].forEach((f,i)=>tone(f,.12,'sine',.07,i*.06,1.1)); },
  win(){ [523,659,784,1047,1319].forEach((f,i)=>tone(f,.28,'triangle',.08,i*.11,1.02)); },
};
