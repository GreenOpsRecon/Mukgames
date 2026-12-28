// Presentación 3D: materiales ilustrados, modelos, animación, partículas y entorno.
import * as THREE from 'three';
import { GLTFLoader } from '../v/GLTFLoader.js';
import { clone as cloneRig } from '../v/SkeletonUtils.js';
import { MeshoptDecoder } from '../v/meshopt_decoder.module.js';
import { G } from './core.js';
import { TIME, lit, outlineMat, glass, portal, still, REST, LOOK, detail } from './mat.js';
import { world as envWorld } from './env.js';
import { Post } from './post.js';
export { THREE, TIME };
export { groundMat, arenaMat, meadow, setMask, cosmos, sky } from './env.js';
export { loadDetail } from './mat.js';

export const col = c => c instanceof THREE.Color ? c.clone() : new THREE.Color(c);
export const elColor = id => col(G.c.el[id].color);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const angDiff = (a, b) => { const d = (b - a) % (Math.PI * 2); return (2 * d) % (Math.PI * 2) - d; };
export function rng(seed) { let s = seed >>> 0; const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.range = (a, b) => a + (b - a) * f(); return f; }
export const quality = () => G.view?.settings.quality ?? 1;
export const calm = () => G.view?.settings.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Interpolaciones ---------------------------------------------------------------------------------
export const Ease = { lin: k => k, out: k => 1 - (1 - k) ** 3, in: k => k * k, back: k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 };
const tweens = new Set();
/** Anima k de 0 a 1 durante «time» segundos; la promesa se cumple al terminar o al cancelar. */
export function tween(time, fn, ease = Ease.lin, delay = 0) {
  const t = { t: -delay, time: Math.max(.001, time), fn, ease }; t.done = new Promise(r => t.end = r); t.stop = () => { tweens.delete(t); t.end(); }; tweens.add(t); return t;
}
export function stepTweens(dt) { for (const t of [...tweens]) { t.t += dt; if (t.t < 0) continue; const k = Math.min(1, t.t / t.time); t.fn(t.ease(k)); if (k >= 1) t.stop(); } }

// ---- Materiales ----------------------------------------------------------------------------------------
const shared = {};
const base = m => (m?.name || 'Skin').split('.')[0];
function material(name, u, mesh) { if (name === 'Glass') return glass; if (name === 'Portal') return portal(mesh.matrixWorld.clone()); if (!(name in LOOK)) name = 'Skin'; if (!u) return shared[name] ??= lit({ look: LOOK[name] }); return lit({ look: LOOK[name], u }); }

/** Triángulos con pelo o plumón de una malla: las capas de pelo solo dibujan esos. */
function furry(g) {
  if (g.userData.fur !== undefined) return g.userData.fur; const c = g.attributes.color, ix = g.index, out = []; if (c?.itemSize === 4 && ix) { const f = i => { const k = Math.round(c.getW(i) * 15); return k === 2 || k === 4; }; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), d = ix.getX(i + 2); if (f(a) && f(b) && f(d)) out.push(a, b, d); } }
  if (!out.length) return g.userData.fur = null; const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(out); n.boundingSphere = g.boundingSphere; return g.userData.fur = n;
}
/** Capas de pelo alrededor del cuerpo. */
function fur(o, u, n) {
  const g = furry(o.geometry); if (!g) return; for (let i = 1; i <= n; i++) { const m = lit({ u, shell: { value: new THREE.Vector2(i / n, 1) } }), k = new THREE.SkinnedMesh(g, m); k.bind(o.skeleton, o.bindMatrix); k.frustumCulled = false; k.receiveShadow = true; k.position.copy(o.position); k.quaternion.copy(o.quaternion); k.scale.copy(o.scale); k.name = 'fur'; o.parent.add(k); }
}

/** Aplica los materiales del juego. Con «u» propio, el modelo puede destellar y desvanecerse por separado. */
function paint(root, u, outline, coat = 0) {
  root.updateMatrixWorld(true); const meshes = []; root.traverse(o => { if (o.isMesh) meshes.push(o); });
  const mats = {};
  for (const o of meshes) {
    const name = base(o.material); o.material = name === 'Portal' ? material(name, u, o) : mats[name] ??= material(name, u, o); o.castShadow = name !== 'Glass' && name !== 'Portal'; o.receiveShadow = name === 'Skin'; if (o.isSkinnedMesh) o.frustumCulled = false;
    if (outline && name === 'Skin' && quality() > 0) { const m = outlineMat(u ?? REST), k = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, m) : new THREE.Mesh(o.geometry, m); if (o.isSkinnedMesh) { k.bind(o.skeleton, o.bindMatrix); k.frustumCulled = false; } k.position.copy(o.position); k.quaternion.copy(o.quaternion); k.scale.copy(o.scale); k.name = 'ink'; o.parent.add(k); }
    if (coat && name === 'Skin' && o.isSkinnedMesh) fur(o, u, coat);
  }
  return meshes;
}

// ---- Modelos ---------------------------------------------------------------------------------------------
/** Guarda la posición de reposo en metros de cada vértice: el relieve se queda pegado a la pieza aunque se mueva o se deforme. */
function rest(root) {
  root.updateMatrixWorld(true); const v = V(), m = new THREE.Matrix4(); root.traverse(o => { if (!o.isMesh || o.geometry.attributes.rp) return; const p = o.geometry.attributes.position, a = new Float32Array(p.count * 3); if (o.isSkinnedMesh) m.multiplyMatrices(o.skeleton.bones[0].matrixWorld, o.skeleton.boneInverses[0]).multiply(o.bindMatrix); else m.copy(o.matrixWorld); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(a, i * 3); o.geometry.setAttribute('rp', new THREE.BufferAttribute(a, 3)); });
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cache = new Map();
const bytes = b64 => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(b64); const s = atob(b64), n = s.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = s.charCodeAt(i); return a; };
const json = path => fetch(`m/${path}.json`).then(r => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); });
/** Edificios, huevos y vegetación viajan juntos en un solo archivo. */
let pack; const scenery = () => pack ??= json('b').catch(e => { pack = null; throw e; });
export function load(path) {
  if (!cache.has(path)) {
    const p = (path.startsWith('b/') ? scenery().then(all => ({ glb: all[path.slice(2)] })) : json(path).then(l => l[0])).then(m => loader.parseAsync(bytes(m.glb).buffer, '')).then(g => { rest(g.scene); return g; });
    p.catch(() => cache.delete(path)); cache.set(path, p);
  }
  return cache.get(path);
}
export async function model(path, { u = null, outline = false } = {}) { const g = await load(path), o = g.scene.clone(true); paint(o, u, outline); return o; }
/** Coloca muchas copias de un modelo en una sola llamada de dibujo por pieza. */
export async function scatter(path, list, shadow = true) {
  const g = await load(path), root = new THREE.Group(), src = g.scene; src.updateMatrixWorld(true); const m = new THREE.Matrix4();
  src.traverse(o => { if (!o.isMesh) return; const i = new THREE.InstancedMesh(o.geometry, material(base(o.material), null, o), list.length); list.forEach((t, k) => i.setMatrixAt(k, m.multiplyMatrices(t, o.matrixWorld))); i.castShadow = shadow; i.receiveShadow = !shadow; i.computeBoundingSphere(); root.add(i); }); return root;
}

// ---- Criaturas ---------------------------------------------------------------------------------------------
const LOOPS = new Set(['idle', 'walk', 'eat', 'sleep', 'happy', 'victory']), heights = new Map();
const HABITS = { roam: [.62, .08, .04, .26], calm: [.25, .15, .45, .05], graze: [.38, .38, .12, .12], hunt: [.6, .16, .14, .1], any: [.45, .2, .15, .2] };
const HABIT = { zooms: 'roam', dances: 'roam', teleports: 'roam', naps: 'calm', meditates: 'calm', hides: 'calm', grazes: 'graze', plants: 'graze', hunts: 'hunt', stalks: 'hunt', patrols: 'hunt', guards: 'hunt' };
export class Creature {
  constructor(species, stage, id = 0, coat = 0) {
    this.coat = coat;
    this.sp = G.c.sp[species]; this.stage = stage; this.id = id; this.root = new THREE.Group(); this.u = still(); this.height = 1.4; this.roam = 0; this.home = V(); this.goal = V(); this.wait = Math.random() * 3; this.state = 'idle'; this.speed = 1; this.pending = null; this.skip = 0;
    this.ready = load(`c/${species}_${stage}`).then(g => this.#setup(g)).catch(e => console.error(e));
  }
  #setup(g) {
    if (this.dead) return; const m = cloneRig(g.scene); paint(m, this.u, true, this.coat); this.model = m; this.root.add(m); this.mixer = new THREE.AnimationMixer(m); if (!this.stage) this.baby = m.getObjectByName('head'); this.clips = Object.fromEntries(g.animations.map(a => [a.name, this.mixer.clipAction(a)]));
    for (const [n, a] of Object.entries(this.clips)) if (!LOOPS.has(n)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
    const key = this.sp.id + this.stage; if (!heights.has(key)) { m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m, true); const inv = this.root.getWorldScale(V()).y || 1; heights.set(key, [Math.max(.4, (b.max.y - this.root.getWorldPosition(V()).y) / inv), Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / inv]); }
    [this.height, this.span] = heights.get(key); const p = this.pending ?? ['idle', 1]; this.pending = null; this.state = ''; this.play(...p); if (p[0] === 'idle') this.mixer.update(Math.random() * 2);
  }
  /** Reproduce un clip y devuelve su duración en segundos. */
  play(clip, speed = 1) {
    if (!this.clips) { this.pending = [clip, speed]; this.state = clip; return .8 / speed; }
    const a = this.clips[clip] ?? this.clips.idle; if (!a) return .5; const loop = LOOPS.has(clip);
    if (this.current === a && loop) { a.timeScale = speed; this.state = clip; return a.getClip().duration / speed; }
    a.reset(); a.timeScale = speed; a.enabled = true; a.setEffectiveWeight(1); a.play(); if (this.current && this.current !== a) this.current.crossFadeTo(a, .16, false); this.current = a; this.state = clip; return a.getClip().duration / speed;
  }
  once(clip, speed = 1) { const t = this.play(clip, speed), tag = this.tag = {}; tween(t, () => {}).done.then(() => { if (this.tag === tag && this.state === clip && !this.dead) this.play('idle'); }); return t; }
  flash(c, strength = .85, time = .25) { this.fl?.stop(); const k = col(c); this.u.flash.value.set(k.r, k.g, k.b, strength); this.fl = tween(time, a => { this.u.flash.value.w = strength * (1 - a); }); }
  fade(to, time) { this.fd?.stop(); const from = this.u.fade.value; this.fd = tween(time, a => { this.u.fade.value = lerp(from, to, a); }); return this.fd.done; }
  ghost(on) { if (!!on === !!this.gh) return; this.gh = on; this.fade(on ? .6 : 0, .25); }
  face(x, z, time = .25) { const from = this.root.rotation.y, d = angDiff(from, Math.atan2(x - this.root.position.x, z - this.root.position.z)); return tween(time, k => { this.root.rotation.y = from + d * k; }).done; }
  greet(cam) { this.wait = 2.6; const p = this.root.parent.worldToLocal(cam.position.clone()); this.face(p.x, p.z); this.play('happy'); burst(this.world(1), '#ff8fc0', 8, .8); }
  world(k = 0) { return this.root.localToWorld(V(0, this.height * k, 0)); }
  update(dt, cam) {
    if (this.roam > 0) {
      this.wait -= dt; const p = this.root.position;
      if (this.state === 'walk') { const dx = this.goal.x - p.x, dz = this.goal.z - p.z, d = Math.hypot(dx, dz), s = dt * (this.sp.behaviour === 'zooms' ? 2.4 : .55 + this.height * .28); if (d <= s || this.wait < -8) this.#rest(); else { p.x += dx / d * s; p.z += dz / d * s; this.root.rotation.y += angDiff(this.root.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 6); } }
      else if (this.wait <= 0) this.#decide();
    }
    if (!this.mixer) return;
    // Lejos de la cámara la animación se actualiza con menos frecuencia.
    this.skip += dt; if (cam && this.skip < cam / 1400) return; this.mixer.update(this.skip); this.skip = 0; this.baby?.scale.setScalar(1.17); // las crías, más cabezonas
  }
  #rest() { this.play('idle'); this.wait = 1.5 + Math.random() * 3.5; }
  #decide() {
    const [walk, eat, sleep, play] = HABITS[HABIT[this.sp.behaviour] ?? 'any'], x = Math.random();
    if (x < walk) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * this.roam; this.goal.set(this.home.x + Math.cos(a) * q, 0, this.home.z + Math.sin(a) * q); this.wait = 0; this.play('walk'); }
    else if (x < walk + eat) { this.play('eat'); this.wait = 3 + Math.random() * 3; } else if (x < walk + eat + sleep) { this.play('sleep'); this.wait = 8 + Math.random() * 10; }
    else if (x < walk + eat + sleep + play) { const h = Math.random() < .5; this.play(h ? 'happy' : 'special'); this.wait = h ? 2.4 : 1.6; } else this.#rest();
  }
  dispose() { this.dead = true; this.root.removeFromParent(); this.mixer?.stopAllAction(); this.model?.traverse(o => { if (o.isMesh && !Object.values(shared).includes(o.material) && o.material !== glass) o.material.dispose(); if (o.skeleton) o.skeleton.dispose(); }); }
}

// ---- Partículas ----------------------------------------------------------------------------------------------
const N = 1400, pos = new Float32Array(N * 3), tint = new Float32Array(N * 3), size = new Float32Array(N), vel = new Float32Array(N * 3), life = new Float32Array(N), full = new Float32Array(N), grav = new Float32Array(N), s0 = new Float32Array(N); let head = 0;
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('tint', new THREE.BufferAttribute(tint, 3)); pg.setAttribute('size', new THREE.BufferAttribute(size, 1));
const pscale = { value: 600 };
export const sparks = new THREE.Points(pg, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { k: pscale }, vertexShader: 'attribute vec3 tint;attribute float size;uniform float k;varying vec3 c;void main(){c=tint;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=size<=0.?0.:clamp(size*k/-p.z,1.,120.);if(size<=0.)gl_Position=vec4(2.,2.,2.,1.);}',
  fragmentShader: 'varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.35,r);gl_FragColor=vec4(c+a*a*.35,a);\n#include <colorspace_fragment>\n}'
})); sparks.frustumCulled = false; sparks.renderOrder = 20;
export function burst(at, color, amount = 24, power = 3, sz = .22, time = .7, gravity = -5) {
  const c = col(color); if (quality() === 0) amount = Math.ceil(amount / 2);
  for (let i = 0; i < amount; i++) { const n = head++ % N, a = Math.random() * 6.283, y = Math.random() * 2 - 1, q = Math.sqrt(1 - y * y), v = power * (.4 + Math.random() * .6); pos.set([at.x + Math.cos(a) * q * .15, at.y + y * .15, at.z + Math.sin(a) * q * .15], n * 3); vel.set([Math.cos(a) * q * v, y * v + power * .25, Math.sin(a) * q * v], n * 3); tint.set([c.r, c.g, c.b], n * 3); life[n] = full[n] = time * (.7 + Math.random() * .3); grav[n] = gravity; s0[n] = sz * (.5 + Math.random() * .5) * 1.6; size[n] = s0[n]; }
}
function stepSparks(dt) { for (let n = 0; n < N; n++) { if (life[n] <= 0) continue; life[n] -= dt; const i = n * 3; vel[i + 1] += grav[n] * dt; pos[i] += vel[i] * dt; pos[i + 1] += vel[i + 1] * dt; pos[i + 2] += vel[i + 2] * dt; size[n] = life[n] <= 0 ? 0 : s0[n] * life[n] / full[n]; } for (const k of ['position', 'tint', 'size']) pg.attributes[k].needsUpdate = true; }

export const add = (c, o = 1, blend = true) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: blend ? THREE.AdditiveBlending : THREE.NormalBlending });
const ringGeo = new THREE.TorusGeometry(.94, .06, 5, 32).rotateX(Math.PI / 2);
/** Aro que se expande sobre el suelo. */
export function ring(parent, at, color, radius = 2, time = .5) { const m = new THREE.Mesh(ringGeo, add(color)); m.position.copy(at); m.scale.setScalar(.1); parent.add(m); tween(time, k => { const e = Ease.out(k); m.scale.set(.1 + radius * e, .4, .1 + radius * e); m.material.opacity = 1 - k; }).done.then(() => { m.removeFromParent(); m.material.dispose(); }); }

// ---- Entorno ---------------------------------------------------------------------------------------------------
export function world(o = {}) { detail.rich = quality() > 0; const s = envWorld({ quality: quality(), ...o }); s.add(sparks); return s; }
export const plain = (c, glow = 0, kind = 15) => lit({ color: c, vertexColors: false, kind, raw: true, surface: glow ? `glowAdd=diffuseColor.rgb*${(glow * 2).toFixed(2)};` : '' });

// ---- Dibujado ---------------------------------------------------------------------------------------------------
export function makeRenderer(canvas, alpha = false) { const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1; r.post = new Post(r); return r; }
/** Dibuja la escena con el acabado de la calidad elegida. */
export function draw(r, scene, cam) { r.post.q = quality(); r.post.render(scene, cam); }
export const density = () => Math.min(devicePixelRatio || 1, [1, 1.4, 2][quality()]);
export function stepFx(dt) { TIME.value += dt; stepTweens(dt); stepSparks(dt); }
export function spriteScale(h, fov) { pscale.value = h / (2 * Math.tan(fov * Math.PI / 360)); }
export function dispose(scene) { scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.isLight && o.shadow) o.shadow.dispose(); }); sparks.removeFromParent(); }
