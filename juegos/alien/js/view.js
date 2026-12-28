// Visor 3D de una criatura dentro de las ventanas, y la escena de eclosión y evolución.
import { G } from './core.js';
import { THREE, V, col, elColor, makeRenderer, draw, density, Creature, model, plain, add, sky, tween, Ease, burst, ring, spriteScale, sparks } from './gfx.js';
import { el, btn, chip, elements, icon, t, p, FAMILY } from './kit.js';
import { Audio, buzz } from './audio.js';

let r, canvas, active;
/** Un único visor compartido: solo hay una criatura en primer plano a la vez. */
export class Viewer {
  constructor(host, element, clear) {
    if (!r) { canvas = el('canvas.view'); r = makeRenderer(canvas, true); } this.host = host; host.append(canvas); active = this; this.prev = Viewer.under; Viewer.under = this; this.spin = 0; this.auto = .35; this.lift = 0; const c = elColor(element);
    this.scene = new THREE.Scene(); this.scene.add(new THREE.HemisphereLight('#a9bdf0', '#6a5a78', 2.3)); const sun = new THREE.DirectionalLight('#ffe9cc', 4.1); sun.position.set(-3, 6, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, far: 20 }); const back = new THREE.DirectionalLight('#7fb8ff', 1.4); back.position.set(3, 2, -5); this.scene.add(sun, back); this.owner = sparks.parent; this.scene.add(sparks);
    this.pivot = new THREE.Group(); this.scene.add(this.pivot, sky({ top: '#0b0f3a', mid: '#' + c.clone().lerp(col('#2c2470'), .62).getHexString(), low: '#' + c.clone().lerp(col('#b03a8a'), .4).getHexString(), glow: '#' + c.getHexString() }));
    const M = (g, y, m) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.receiveShadow = o.castShadow = true; this.scene.add(o); return o; }; this.disc = [M(new THREE.CylinderGeometry(1.45, 1.3, .16, 56), -.08, plain('#3c4166', 0, 8)), M(new THREE.CylinderGeometry(1.62, 1.2, .2, 56), -.26, plain('#23264a', 0, 8)), M(new THREE.TorusGeometry(1.46, .018, 8, 72).rotateX(Math.PI / 2), .002, plain(c, 1.4)), M(new THREE.TorusGeometry(1.1, .008, 6, 72).rotateX(Math.PI / 2), .004, plain(c, .9))];
    this.cam = new THREE.PerspectiveCamera(30, 1, .1, 60); this.tall = 1.4; let x = null; canvas.onpointerdown = e => { x = e.clientX; this.auto = 0; canvas.setPointerCapture?.(e.pointerId); }; canvas.onpointermove = e => { if (x == null) return; this.spin += (e.clientX - x) * .012; x = e.clientX; }; canvas.onpointerup = canvas.onpointercancel = () => { x = null; };
  }
  /** Muestra una criatura (o cualquier objeto) encuadrada a su altura. */
  show(o, tall) { this.c?.dispose?.(); this.o?.removeFromParent(); this.c = o instanceof Creature ? o : null; this.o = this.c ? o.root : o; this.pivot.add(this.o); this.fixed = tall; }
  frame(dt) {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; if (canvas.parentNode !== this.host) this.host.append(canvas); if (this.w !== w || this.h !== h) { this.w = w; this.h = h; r.setPixelRatio(density()); r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    this.c?.update(dt); this.spin += dt * this.auto; this.pivot.rotation.y = this.spin; const goal = this.fixed ?? (this.c ? this.c.height : 1.4), far = this.wide ?? this.c?.span ?? 1; this.tall += (goal - this.tall) * Math.min(1, dt * 8); this.reach = (this.reach ?? far) + (far - (this.reach ?? far)) * Math.min(1, dt * 8); const k = Math.max(this.tall * 1.25 * (1 + this.lift * (w < h ? 2.4 : 1.7)), Math.max(1.65, this.reach * .92) / Math.min(1.6, w / h)), d = k / 2 / Math.tan(Math.PI / 12) + 1.2; 
    this.cam.position.set(0, this.tall * .55 + d * .16, d); this.cam.lookAt(0, this.tall * .47 - this.lift * k * .8, 0); spriteScale(h * density(), 30); draw(r, this.scene, this.cam);
  }
  close() { this.c?.dispose?.(); if (Viewer.under === this) Viewer.under = this.prev; if (active === this) active = this.prev; canvas.remove(); this.owner?.add(sparks); }
}
export const stepViewer = dt => { const v = Viewer.under; if (v) { active = v; v.frame(dt); return true; } return false; };

const wait = s => tween(s, () => {}).done;
/** Eclosión («hatch») o evolución: espectáculo a pantalla completa y ficha de la criatura. */
export async function reveal(c, from, onDone, before) {
  const sp = G.c.sp[c.species], ra = G.c.ra[sp.rarity], hatch = from == null, e = sp.elements[0], light = elColor(e).lerp(col('#fff'), .35), stage = el('div.stage'), white = el('div.white'), root = el('div.reveal', { style: { '--c': G.c.el[e].color } }, stage, white); document.body.append(root);
  const v = new Viewer(stage, e); v.auto = 0; const flash = (a, time) => { const b = +white.style.opacity || 0; return tween(time, k => { white.style.opacity = b + (a - b) * k; }).done; };
  if (hatch) {
    const egg = new THREE.Group(); egg.scale.setScalar(1.5); egg.add(await model('b/egg_' + e, { outline: true })); v.show(egg, 1.7); await wait(.5);
    for (let i = 0; i < 4; i++) { const a = .1 + i * .07; tween(.12 * (3 + i), k => { egg.rotation.z = Math.sin(k * Math.PI * 2 * (3 + i) / 2) * a * (1 - k); }); Audio.play('crack', .8 + i * .15); burst(V(0, .9, .5), light, 10 + i * 8, 2.5 + i, .16, .6); buzz(15); await wait(.62 - i * .06); }
    tween(.22, k => egg.scale.set(1.5 + .3 * k, 1.5 - .15 * k, 1.5 + .3 * k)); await flash(1, .22);
  } else {
    // La silueta de luz alterna entre la forma vieja y la nueva cada vez más deprisa, dentro de una columna de energía.
    const old = new Creature(c.species, from), next = new Creature(c.species, c.stage, c.id), both = new THREE.Group(); both.add(old.root, next.root); next.root.visible = false; v.show(both, 1.6); await Promise.all([old.ready, next.ready]); v.fixed = Math.max(old.height, next.height); v.wide = Math.max(old.span, next.span); await wait(.35); old.once('happy'); await wait(.9); Audio.play('ultimate'); buzz(60);
    const pill = [1.15, .8].map((q, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(q, q * 1.15, 9, 40, 1, true), add(light, .07 + .06 * i)); m.position.y = 4.4; m.scale.set(.01, 1, .01); v.pivot.add(m); return m; }), glow = k => { for (const o of [old, next]) o.u.flash.value.set(1, 1, 1, k); }, spin = tween(4, () => { old.update(1 / 60); next.update(1 / 60); }); tween(.7, k => { glow(k); for (const m of pill) m.scale.set(k, 1, k); v.lift = .12 * k; }, Ease.out); burst(V(0, .2, 0), light, 40, 4, .22, 1.2, 3); await wait(.75);
    for (let i = 0; i < 13; i++) { const on = i % 2 === 0; next.root.visible = on; old.root.visible = !on; for (const o of [old, next]) o.root.scale.setScalar(1 + .012 * i); if (i % 3 === 0) { ring(v.pivot, V(0, .06, 0), light, 2.2 + i * .12, .6); burst(V(0, .3, 0), light, 14, 3 + i * .3, .2, .9, 3); Audio.play('tap', .7 + i * .06); buzz(12); } v.spin += .16; await wait(Math.max(.07, .36 - i * .034)); }
    await flash(1, .2); spin.stop(); old.dispose(); next.dispose(); for (const m of pill) { m.removeFromParent(); m.geometry.dispose(); } v.fixed = v.wide = undefined;
  }
  const n = new Creature(c.species, c.stage, c.id); await n.ready; v.show(n); tween(.6, k => n.root.scale.setScalar(.2 + .8 * k), Ease.back); burst(V(0, .9, 0), ra.color, 70, 7, .3, 1.3, -3); ring(v.pivot, V(0, .1, 0), light, 3, .9); Audio.play('hatch'); buzz(120); flash(0, .7); n.once(hatch ? 'happy' : 'victory'); tween(.6, k => { v.lift = .24 * k; }, Ease.out);
  const close = () => { root.classList.add('out'); setTimeout(() => { v.close(); root.remove(); onDone?.(); }, 220); };
  root.append(el('div.info', t(hatch ? '¡Nueva criatura!' : '¡Evolución completada!', 'gold b'), el('h1', sp.stages[c.stage]), el('div.flow.mid', chip('g_star', ra.name, ra.color), chip('g_paw', FAMILY[sp.family], '#7b61ff'), elements(sp, 28)), p(sp.lore), el('div.flow.mid.cyan.b', [['Vitalidad', 'hp'], ['Ataque', 'atk'], ['Defensa', 'def'], ['Velocidad', 'spd']].map(([a, k]) => t(before ? `${a} ${Math.round(before[k])} → ${Math.round(c[k])}` : `${a} ${Math.round(c[k])}`))), btn('Continuar', close, { c: 'pink', cls: 'big' })));
}
