// Archipiélago: islas flotantes con acantilado, cascadas al vacío, puentes de luz y campo de fuerza en las que faltan por abrir.
import { G } from './core.js';
import { THREE, V, col, rng, scatter, groundMat, meadow, plain, add, tween, Ease, burst, ring, quality, TIME } from './gfx.js';

/** Aspecto de cada isla: roca, brillo, líquido que cae y vegetación [modelo, cantidad, escala mín., máx.]. */
export const LOOKS = {
  home: { rock: '#6a5f86', glow: '#5cf2ff', fall: '#8fe8ff', grass: 1, decor: [['tree', 9, .75, 1.1], ['tree2', 8, .75, 1.1], ['palm', 9, .8, 1.15], ['rock', 14, .5, 1.1], ['crystals', 8, .5, .9], ['flower', 70, .8, 1.5]] },
  jardin: { rock: '#6f6a5a', glow: '#9bee5a', fall: '#a8f0ff', grass: 1, decor: [['tree', 9, .8, 1.25], ['tree2', 5, .8, 1.1], ['ruin', 4, .9, 1.2], ['flower', 46, .9, 1.6], ['rock', 6, .5, 1]] },
  caldera: { rock: '#3a2a32', glow: '#ff7a2e', fall: '#ff7a2e', decor: [['basalt', 15, .7, 1.2], ['rock', 6, .4, .8]] },
  laguna: { rock: '#7f8fa6', glow: '#3da5ff', fall: '#8fe0ff', decor: [['coral', 13, .7, 1.25], ['palm', 7, .8, 1.1], ['rock', 7, .5, .9]] },
  boreal: { rock: '#8fb4d0', glow: '#9be8ff', fall: '#dff6ff', decor: [['glacier', 10, .6, 1.2], ['pine', 14, .8, 1.3]] },
  cromo: { rock: '#4f5670', glow: '#ff4fd8', fall: '#ff7fe6', decor: [['pylon', 11, .8, 1.1], ['crystals', 7, .5, .9], ['rock', 4, .5, .8]] },
  abismo: { rock: '#2c2344', glow: '#8a5cf0', fall: '#b48aff', grass: .6, decor: [['thorn', 13, .7, 1.2], ['shroom', 8, .7, 1.1], ['crystals', 6, .6, 1]] }
};
const MARGIN = 6, TALL = new Set(['tree', 'tree2', 'palm', 'pine', 'coral', 'pylon', 'thorn', 'shroom', 'ruin']);
/** Isla natal (crece con las ampliaciones) y las seis exteriores, en metros. */
export const isles = () => { const v = G.view; return [{ id: 'home', x: 0, z: 0, size: v.grid * 2, open: true, can: true }, ...G.c.zones.map(z => ({ id: z.id, def: z, x: z.x * 2, z: z.y * 2, size: z.size * 2, ...v.zones.find(o => o.id === z.id) }))]; };
const edge = (I, t) => (I.size / 2 + MARGIN) / (Math.abs(Math.cos(t)) ** 6 + Math.abs(Math.sin(t)) ** 6) ** (1 / 6) - .9 + 1.1 * Math.sin(t * 5 + I.x) * .8 + .5 * Math.sin(t * 13 + I.z);
/** ¿Está el punto dentro de la isla? «m» deja un borde libre. */
export const within = (I, x, z, m = 0) => { const dx = x - I.x - I.size / 2, dz = z - I.z - I.size / 2; return Math.hypot(dx, dz) < edge(I, Math.atan2(dz, dx)) - m; };

const flow = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: col(c) }, uTime: TIME }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float uTime;varying vec2 q;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float s=n(vec2(q.x*14.,q.y*3.+uTime*1.6))*.6+n(vec2(q.x*31.,q.y*7.+uTime*2.6))*.4,e=smoothstep(0.,.18,q.x)*smoothstep(1.,.82,q.x),f=smoothstep(0.,.55,q.y);gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.5,.8,s)*.7)*(.35+s)*e*f,1.);\n#include <colorspace_fragment>\n}' });
const field = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: col(c) }, uTime: TIME, o: { value: 1 } }, vertexShader: 'varying vec3 p,n,w;void main(){p=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);w=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 c;uniform float uTime,o;varying vec3 p,n,w;float hx(vec2 q){q=abs(q);return max(dot(q,vec2(.866,.5)),q.y);}void main(){float a=atan(p.z,p.x)*8.6,y=p.y*15.;vec2 q=vec2(a,y),r=vec2(1.732,1.),k=mod(q,r)-r*.5,l=mod(q-r*.5,r)-r*.5;float d=.5-min(hx(k),hx(l)),f=pow(1.-abs(dot(normalize(n),normalize(w))),2.2),s=smoothstep(.06,.0,d),b=pow(.5+.5*sin(p.y*9.-uTime*1.3),12.);gl_FragColor=vec4(c*(f*.4+s*(.05+.26*f+.22*b)+.015)*o,1.);\n#include <colorspace_fragment>\n}' });

/** Construye una isla completa. Devuelve el grupo con «step(dt)», «open()» y «drop()». */
export function island(I, grid) {
  const L = LOOKS[I.id], root = new THREE.Group(), N = 112, cx = I.x + I.size / 2, cz = I.z + I.size / 2, r = rng(I.id.charCodeAt(1) * 97 + I.id.length), spin = [], own = { value: V(I.x, I.z, I.bare ? 0 : I.size) }, lock = { value: I.open ? 0 : 1 }; root.name = I.id;
  // Superficie
  const P = [cx, 0, cz], X = []; for (let i = 0; i < N; i++) { const t = 6.28319 * i / N, q = edge(I, t); P.push(cx + Math.cos(t) * q, 0, cz + Math.sin(t) * q); X.push(0, (i + 1) % N + 1, i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(X); g.computeVertexNormals(); const top = new THREE.Mesh(g, groundMat(own, grid, I.id, lock)); top.receiveShadow = true; root.add(top);
  // Acantilado y roca colgante: capas con estratos y agujas
  const rows = 13, D = I.size * .42 + 8, A = [], F = [], big = I.size / 2 + MARGIN; for (let k = 0; k <= rows; k++) for (let i = 0; i < N; i++) { const s = k / rows, t = 6.28319 * i / N, e = edge(I, t), w = Math.sin(t * 7 + s * 5) * .5 + Math.sin(t * 17 - s * 9 + 1) * .3 + Math.sin(t * 31 + k * 2.3) * .25, q = k === 0 ? 1 : k === 1 ? 1.012 : Math.max(.02, (1 - s ** 1.5) * (1 + .05 * w) + (k % 3 === 0 ? .035 : 0)), y = k === 0 ? 0 : k === 1 ? -.7 : -D * s ** 1.35 * (1 + .16 * w * s) - 1; A.push(cx + Math.cos(t) * e * q, y, cz + Math.sin(t) * e * q); if (k < rows) { const a = k * N + i, b = k * N + (i + 1) % N; F.push(a, b, a + N, b, b + N, a + N); } }
  const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); c.setIndex(F); c.computeVertexNormals(); const cliff = new THREE.Mesh(c, plain(L.rock, 0, 6)); root.add(cliff);
  // Cristales colgantes, aros antigravedad y cascadas
  const shard = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1).scale(.32, 1.5, .32), plain(L.glow, .55), 34), m = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); for (let i = 0; i < 34; i++) { const t = r() * 6.283, s = r.range(.12, .8), e = edge(I, t) * (1 - s ** 1.5) * .98, k = r.range(.5, 1.9); shard.setMatrixAt(i, m.compose(V(cx + Math.cos(t) * e, -D * s ** 1.35 - 1.6, cz + Math.sin(t) * e), Q.setFromEuler(E.set(Math.sin(t) * .5, r() * 6, -Math.cos(t) * .5)), V(k, k, k))); } root.add(shard);
  for (const [k, y] of [[.78, .42], [.5, .72]]) { const o = new THREE.Mesh(new THREE.TorusGeometry(big * k, .16, 6, 90, 5.2).rotateX(Math.PI / 2), add(L.glow, .85)); o.position.set(cx, -D * y - 2, cz); root.add(o); spin.push([o, k > .6 ? .12 : -.2]); }
  const wet = flow(L.fall); for (let i = 0; i < 4; i++) { const t = .785 + i * 1.5708 + r.range(-.45, .45), e = edge(I, t), w = r.range(1.6, 3.2), h = r.range(13, 22), f = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 10), wet), p = f.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const s = .5 - p.getY(k) / h; p.setZ(k, .5 + 1.6 * Math.sqrt(Math.max(0, s))); p.setX(k, p.getX(k) * (1 + s * .6)); } f.position.set(cx + Math.cos(t) * e, -h / 2 + .06, cz + Math.sin(t) * e); f.rotation.y = Math.PI / 2 - t; f.renderOrder = 2; root.add(f); }
  let dome; if (!I.open) { dome = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 24, 0, 6.2832, 0, 1.72), field(I.can ? '#ffd36e' : L.glow)); dome.scale.set(big * 1.14, big * .72, big * 1.14); dome.position.set(cx, 0, cz); dome.renderOrder = 3; root.add(dome); }
  let lawn; if (L.grass && quality()) { lawn = meadow([I.x - MARGIN, I.z - MARGIN, I.x + I.size + MARGIN, I.z + I.size + MARGIN], [0, 2.4, 5.5][quality()] * L.grass, (x, z) => within(I, x, z, .5), 9, 9, I.id, lock); root.add(lawn); }
  return Object.assign(root, { isle: I, center: V(cx, 0, cz), radius: big, lawn, step(dt) { for (const [o, w] of spin) o.rotation.y += dt * w; }, open() { I.open = true; tween(1.6, k => { lock.value = 1 - k; }); if (dome) { const d = dome; dome = null; tween(1.5, k => { d.material.uniforms.o.value = (1 - k) * (1 + 3 * Math.sin(k * 3.1)); d.scale.y = big * (.72 + .5 * k); }).done.then(() => { d.removeFromParent(); d.geometry.dispose(); }); } }, drop() { root.gone = true; root.removeFromParent(); root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.isMesh && ![shard].includes(o) && !o.isInstancedMesh) o.geometry.dispose(); }); } });
}

/** Vegetación propia de la isla, retirada de los edificios y casi toda en el borde. */
export async function plantIsle(I, busy) {
  const root = new THREE.Group(), r = rng(I.id.length * 131 + I.id.charCodeAt(0)), k = [.5, .8, 1][quality()] * (I.id === 'home' ? (I.size + 12) / 60 : 1), jobs = [], end = I.size;
  for (const [name, count, min, max] of LOOKS[I.id].decor) {
    const small = name === 'flower', l = []; for (let i = 0, n = 0; n < count * k && i < 900; i++) {
      const x = I.x + r.range(-MARGIN, end + MARGIN), z = I.z + r.range(-MARGIN, end + MARGIN), s = r.range(min, max), a = r() * 6.283, pad = small ? .3 : 1.7; if (!within(I, x, z, small ? .6 : 1.4) || TALL.has(name) && x - I.x + z - I.z > end * 1.12) continue; // delante de la cámara, nada alto
      const inside = x > I.x - pad && z > I.z - pad && x < I.x + end + pad && z < I.z + end + pad; if (inside && (!small && (I.open || r() > .45) || busy(x, z))) continue; n++;
      l.push(new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a), V(s, s, s)));
    }
    if (l.length) jobs.push(scatter('b/env_' + name, l, !small).then(o => root.add(o)));
  }
  await Promise.all(jobs); return root;
}

/** Puente de luz entre dos islas; si la segunda está cerrada solo se ven los primeros tramos, apagados. */
export function bridge(A, B, open) {
  const a0 = A.x, a1 = A.x + A.size, b0 = B.x, b1 = B.x + B.size, c0 = A.z, c1 = A.z + A.size, d0 = B.z, d1 = B.z + B.size, mid = (p0, p1, q0, q1) => { const lo = Math.max(p0, q0), hi = Math.min(p1, q1); return hi > lo ? [(lo + hi) / 2, (lo + hi) / 2] : p1 <= q0 ? [p1 - 1, q0 + 1] : [p0 + 1, q1 - 1]; };
  const [ax, bx] = mid(a0, a1, b0, b1), [az, bz] = mid(c0, c1, d0, d1); let p = V(ax, 0, az), q = V(bx, 0, bz); const d = q.clone().sub(p).normalize(), out = (I, o, s) => { const t = o.clone(); for (let k = 0; k < 80 && within(I, t.x, t.z, 1.2); k++) t.addScaledVector(d, s * .5); return t; };
  if (ax === bx) { p.z = az; q.z = bz; } p = out(A, p, 1); q = out(B, q, -1); const len = p.distanceTo(q), n = Math.max(3, Math.round(len / .95)), side = V(-d.z, 0, d.x), root = new THREE.Group(), at = k => p.clone().lerp(q, k).setY(.02 + Math.sin(k * Math.PI) * len * .085), M = new THREE.Matrix4(), g = LOOKS[B.id].glow, planks = new THREE.InstancedMesh(new THREE.BoxGeometry(3, .2, .8), plain('#c4cbe4', 0, 8), n), rail = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .5, .8), plain(open ? g : '#4a4672', open ? .9 : .1), n * 2);
  const set = grow => { for (let i = 0; i < n; i++) { const k = (i + .5) / n, on = open ? Math.min(1, Math.max(0, grow * 1.6 - k * .6) * 1.02) : i < 2 || i > n - 3 ? 1 : 0, c = at(k), s = Math.max(.0001, on); c.y -= (1 - on) * 5; const u = at(Math.min(1, k + .02)).sub(at(Math.max(0, k - .02))).normalize(), m = new THREE.Matrix4().makeBasis(side, V().crossVectors(u, side), u); m.setPosition(c); planks.setMatrixAt(i, m.clone().scale(V(s, s, s))); for (const e of [0, 1]) rail.setMatrixAt(i * 2 + e, m.clone().multiply(M.makeTranslation(e ? 1.5 : -1.5, .2, 0)).scale(V(s, s, s))); } planks.instanceMatrix.needsUpdate = rail.instanceMatrix.needsUpdate = true; };
  set(1); planks.castShadow = planks.receiveShadow = true; planks.frustumCulled = rail.frustumCulled = false; root.add(planks, rail); root.grow = () => tween(1.8, k => set(k), Ease.out); return root;
}
/** Isla desde la que sale el puente hacia «B»: la más cercana de las que van antes. */
export const parentOf = (B, all) => { let best = all[0], w = 1e9; for (const A of all) { if (A === B) break; const x = Math.max(0, A.x - B.x - B.size, B.x - A.x - A.size), z = Math.max(0, A.z - B.z - B.size, B.z - A.z - A.size), q = Math.hypot(x, z); if (q < w - .5) { w = q; best = A; } } return best; };
