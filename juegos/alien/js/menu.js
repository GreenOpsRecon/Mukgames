// Menú principal sobre un paisaje vivo del planeta.
import { G } from './core.js';
import { THREE, V, rng, Creature, model, scatter, world, cosmos, dispose } from './gfx.js';
import { island } from './isles.js';
import { $, el, btn } from './kit.js';
import { options } from './screens.js';
export class Menu {
  constructor(play) {
    const s = this.scene = world({ ambient: '#8f86d8' }); s.userData.focus(V(1, 0, -2), 15); this.space = cosmos(s, { center: V(0, 4, -30), inner: 42, outer: 170, count: 170, ships: 5, dust: 500, below: 0 }); this.t = 0; this.cs = []; this.cam = new THREE.PerspectiveCamera(40, 1, .3, 700);
    this.isles = [{ id: 'jardin', x: -10.5, z: -16, size: 22 }, { id: 'cromo', x: -46, z: -62, size: 22 }, { id: 'caldera', x: 22, z: -58, size: 18 }].map((I, i) => { const o = island({ ...I, open: true, bare: true }, { value: 0 }); o.position.y = [0, 9, 3][i]; s.add(o); return o; });
    const put = (m, x, z, k = 1, r = 0) => model('b/' + m).then(o => { o.position.set(x, 0, z); o.scale.setScalar(k); o.rotation.y = r * Math.PI / 180; s.add(o); });
    for (const a of [['portal', -2.5, -7, 1.15, 14], ['env_tree', -9, -8, 1.3], ['env_tree', 9, -9, 1.5, 80], ['env_tree', 13, -4, 1.1, 30], ['env_palm', -6.5, -2, .9], ['env_palm', 8.5, -2.5, .8, 90], ['env_crystals', 5.2, -5.5, 1.2], ['env_crystals', -6, -10, 1.6, 60], ['deco_lumitree', 4.5, -9, 1.2], ['env_rock', -4.6, .8, .5]]) put(...a);
    const r = rng(5), M = n => Array.from({ length: n }, () => { const k = r.range(.5, 1); return new THREE.Matrix4().makeRotationY(r() * 6).scale(V(k, k, k)).setPosition(r.range(-12, 13), 0, r.range(-9, 3.4)); }); scatter('b/env_grass', M(68), false).then(o => s.add(o)); scatter('b/env_flower', M(22)).then(o => s.add(o));
    this.ready = Promise.all([['brotulo', 1, 1.4, -.2], ['zarpaz', 2, 4.1, -2.4], ['brotulo', 0, 3.4, 1.3], ['zarpaz', 0, .2, .9], ['zarpaz', 1, 6, .2]].map(([a, b, x, z]) => { const c = new Creature(a, b); c.root.position.set(x, 0, z); c.root.rotation.y = -.25; s.add(c.root); this.cs.push(c); return c.ready; }));
    this.play = play; this.ui = el('div.menu'); $('ui').append(this.ui); this.build();
  }
  build(sure) {
    const save = !!G.saved; this.ui.replaceChildren(el('h1', el('img.logo', { src: 'logo.webp', alt: 'Alien Tamer' })), el('p.tag', 'Cría, descubre y defiende la vida de otros mundos'), el('div.col', ...[save ? btn('Continuar', () => this.play(false), { icon: 'g_play', c: 'pink', cls: 'big' }) : null, btn(sure ? '¿Borrar la partida actual?' : 'Nueva partida', () => { if (save && !sure) return this.build(true); this.play(true); }, { icon: 'g_star', c: sure ? 'red' : save ? 'violet' : 'pink', cls: save ? '' : 'big' }), btn('Ajustes', () => options(false), { icon: 'g_gear', c: 'dark' })].filter(Boolean)));
  }
  resize(w, h) { this.up = w < h; this.cam.aspect = w / h; this.cam.fov = this.up ? 56 : 40; this.cam.updateProjectionMatrix(); }
  update(dt) { this.t += dt; this.space(dt); for (const o of this.isles) o.step(dt); const a = Math.sin(this.t * .15) * .07; if (this.up) { this.cam.position.set(2.6 + a * 8, 3, 10.5); this.cam.lookAt(2.2, .2, -2); } else { this.cam.position.set(-1.2 + a * 10, 2.4, 9.5); this.cam.lookAt(.4, 2.05, -2); } this.cam.updateMatrixWorld(); for (const c of this.cs) c.update(dt); }
  dispose() { for (const c of this.cs) c.dispose(); this.ui.remove(); dispose(this.scene); }
}
