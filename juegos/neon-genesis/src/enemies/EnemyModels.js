// Modelos procedurales de enemigos (cel shading + contorno) con animadores sencillos.
import * as THREE from 'three';
import { toonMat as _tm, neonMat, mk } from '../render/Toon.js';
import { detailTex } from '../render/Textures.js';
const toonMat = (o = {}) => _tm({ map: o.emissive ? null : detailTex('armor'), ...o });

const cap = (r, l, m, o) => mk(new THREE.CapsuleGeometry(r, l, 4, 8), m, o);
const box = (w, h, d, m, o) => mk(new THREE.BoxGeometry(w, h, d), m, o);
const sph = (r, m, o) => mk(new THREE.SphereGeometry(r, 14, 10), m, o);
const grp = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
const glow = (c, i = 2.5) => neonMat(c, i);
const glowSolid = (c) => toonMat({ color: c, emissive: c, ei: 1.5, rim: c });

/** Humanoide genérico (soldado, asesino). Devuelve {root, j:{...}} */
function humanoid({ armor, dark, glowC, scale = 1, slim = false, helmet = true }) {
  const A = toonMat({ color: armor, rim: glowC, rimStrength: 0.5 }), D = toonMat({ color: dark, rim: glowC, rimStrength: 0.4 }), G = glow(glowC);
  const root = new THREE.Group(); const hips = grp(0, 0.95 * scale, 0); root.add(hips);
  const w = slim ? 0.85 : 1.1;
  const torso = cap(0.19 * w, 0.28, A); torso.position.y = 0.38; torso.scale.set(1.1, 1, 0.85); hips.add(torso);
  const chest = box(0.3 * w, 0.06, 0.04, G, { outline: 0 }); chest.position.set(0, 0.5, 0.17); hips.add(chest);
  const head = grp(0, 0.86, 0); hips.add(head);
  const hd = sph(0.17, A); head.add(hd); hd.position.y = 0.08;
  const visor = box(0.24, 0.06, 0.05, G, { outline: 0 }); visor.position.set(0, 0.1, 0.15); head.add(visor);
  if (helmet) { const crest = box(0.04, 0.12, 0.3, D); crest.position.set(0, 0.26, -0.02); head.add(crest); }
  const arm = (s) => { const sh = grp(s * 0.3 * w, 0.62, 0); hips.add(sh); const u = cap(0.06, 0.2, D); u.position.y = -0.17; sh.add(u); const el = grp(0, -0.34, 0); sh.add(el); const f = cap(0.055, 0.2, A); f.position.y = -0.15; el.add(f); const hand = grp(0, -0.34, 0); el.add(hand); return { sh, el, hand }; };
  const aL = arm(-1), aR = arm(1);
  const leg = (s) => { const hp = grp(s * 0.12, 0.0, 0); hips.add(hp); const t = cap(0.075, 0.28, D); t.position.y = -0.25; hp.add(t); const kn = grp(0, -0.5, 0); hp.add(kn); const sh = cap(0.065, 0.3, A); sh.position.y = -0.24; kn.add(sh); const ft = box(0.13, 0.08, 0.25, D); ft.position.set(0, -0.52, 0.05); kn.add(ft); return { hp, kn }; };
  const lL = leg(-1), lR = leg(1);
  root.scale.setScalar(scale);
  return { root, hips, head, aL, aR, lL, lR, G };
}
function animHuman(h, t, speed, pose = null) {
  const ph = t * (6 + speed * 0.6), a = Math.min(1, speed / 5), s = Math.sin(ph);
  h.lL.hp.rotation.x = -s * 0.9 * a; h.lR.hp.rotation.x = s * 0.9 * a; h.lL.kn.rotation.x = Math.max(0, Math.sin(ph + 1.9)) * 1.1 * a; h.lR.kn.rotation.x = Math.max(0, Math.sin(ph + 1.9 + Math.PI)) * 1.1 * a;
  h.aL.sh.rotation.x = s * 0.7 * a; h.aR.sh.rotation.x = -s * 0.7 * a; h.aL.el.rotation.x = -0.4; h.aR.el.rotation.x = -0.4;
  h.hips.rotation.x = 0.12 * a; h.hips.position.y = 0.95 * (h.root.scale.y) - Math.abs(Math.cos(ph)) * 0.04 * a;
  if (pose === 'aim') { h.aR.sh.rotation.x = -1.5; h.aR.el.rotation.x = -0.05; h.aL.sh.rotation.x = -1.3; h.aL.sh.rotation.z = -0.3; h.aL.el.rotation.x = -0.9; h.hips.rotation.x = 0; }
  else if (pose === 'windup') { h.aR.sh.rotation.x = -2.9; h.aL.sh.rotation.x = -2.4; h.hips.rotation.x = -0.35; }
  else if (pose === 'slash') { h.aR.sh.rotation.x = -1.1; h.aR.sh.rotation.z = -0.9; h.hips.rotation.x = 0.3; h.hips.rotation.y = -0.6; }
  else { h.aL.sh.rotation.z = 0.1; h.aR.sh.rotation.z = -0.1; h.hips.rotation.y = 0; }
}

export const ENEMY_MODELS = {
  drone() {
    const root = new THREE.Group(); const body = sph(0.42, toonMat({ color: 0x3b3f5c, rim: 0xff5a3d, rimStrength: 0.6 })); root.add(body);
    const ring = mk(new THREE.TorusGeometry(0.55, 0.045, 8, 24), glowSolid(0xff5a3d), { outline: 0 }); ring.rotation.x = Math.PI / 2; root.add(ring);
    const lens = sph(0.2, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3030).multiplyScalar(2.2) }), { outline: 0 }); lens.position.z = 0.34; root.add(lens);
    const rotors = [];
    for (const s of [-1, 1]) { const arm = box(0.5, 0.06, 0.06, toonMat({ color: 0x20243a }), { outline: 0.015 }); arm.position.set(s * 0.5, 0.15, 0); root.add(arm); const rot = mk(new THREE.CylinderGeometry(0.32, 0.32, 0.015, 16), new THREE.MeshBasicMaterial({ color: 0x8fb8ff, transparent: true, opacity: 0.35 }), { outline: 0, cast: false }); rot.position.set(s * 0.72, 0.2, 0); root.add(rot); rotors.push(rot); }
    return { root, radius: 0.62, height: 1.1, center: 0.0, animate(dt, e, t) { rotors.forEach((r, i) => (r.rotation.y += dt * 40)); ring.rotation.z += dt * 2; root.rotation.z = Math.sin(t * 2) * 0.08 + e.bank * 0.4; } };
  },
  mech() {
    const A = toonMat({ color: 0x4a4f78, rim: 0xff7a3d, rimStrength: 0.5 }), D = toonMat({ color: 0x1b1d30, rim: 0xff7a3d, rimStrength: 0.4 }), G = glow(0xff7a3d);
    const root = new THREE.Group(); const hips = grp(0, 1.35, 0); root.add(hips);
    const torso = box(1.35, 1.1, 0.95, A); torso.position.y = 0.75; hips.add(torso);
    const core = sph(0.2, glowSolid(0xff7a3d), { outline: 0 }); core.position.set(0, 0.8, 0.48); hips.add(core);
    const head = box(0.5, 0.36, 0.5, D); head.position.set(0, 1.55, 0.1); hips.add(head); const vis = box(0.4, 0.09, 0.05, G, { outline: 0 }); vis.position.set(0, 1.58, 0.37); hips.add(vis);
    for (const s of [-1, 1]) { const pad = box(0.5, 0.35, 0.7, D); pad.position.set(s * 0.95, 1.2, 0); hips.add(pad); const th = box(0.3, 0.3, 0.3, G, { outline: 0 }); th.position.set(s * 0.4, 0.95, -0.55); hips.add(th); }
    const arm = (s) => { const sh = grp(s * 0.95, 1.05, 0); hips.add(sh); const u = box(0.3, 0.8, 0.3, D); u.position.y = -0.4; sh.add(u); const el = grp(0, -0.8, 0); sh.add(el); const f = box(0.55, 0.7, 0.55, A); f.position.y = -0.35; el.add(f); const fist = box(0.62, 0.45, 0.62, D); fist.position.y = -0.9; el.add(fist); return { sh, el }; };
    const aL = arm(-1), aR = arm(1);
    const leg = (s) => { const hp = grp(s * 0.4, 0, 0); hips.add(hp); const t = box(0.38, 0.7, 0.38, D); t.position.y = -0.35; hp.add(t); const kn = grp(0, -0.7, 0); hp.add(kn); const sh = box(0.34, 0.65, 0.34, A); sh.position.y = -0.33; kn.add(sh); const ft = box(0.5, 0.18, 0.75, D); ft.position.set(0, -0.68, 0.12); kn.add(ft); return { hp, kn }; };
    const lL = leg(-1), lR = leg(1);
    return { root, radius: 1.0, height: 2.8, center: 1.4, parts: { hips, aL, aR, lL, lR },
      animate(dt, e, t) {
        const sp = e.speedNow, ph = t * (3 + sp), a = Math.min(1, sp / 3);
        lL.hp.rotation.x = -Math.sin(ph) * 0.6 * a; lR.hp.rotation.x = Math.sin(ph) * 0.6 * a; lL.kn.rotation.x = Math.max(0, Math.sin(ph + 2)) * 0.7 * a; lR.kn.rotation.x = Math.max(0, Math.sin(ph + 2 + Math.PI)) * 0.7 * a;
        hips.position.y = 1.35 - Math.abs(Math.cos(ph)) * 0.08 * a; hips.rotation.z = Math.sin(ph) * 0.04 * a;
        const w = e.windup; // 0..1 durante telegrafía
        if (e.atk === 'slam') { aL.sh.rotation.x = -2.8 * Math.min(1, w * 1.4) + (e.striking ? 2.8 : 0); aR.sh.rotation.x = aL.sh.rotation.x; hips.rotation.x = -0.25 * w + (e.striking ? 0.5 : 0); }
        else if (e.atk === 'charge') { aL.sh.rotation.x = aR.sh.rotation.x = -0.8; hips.rotation.x = 0.35; }
        else { aL.sh.rotation.x = Math.sin(ph) * 0.3 * a; aR.sh.rotation.x = -Math.sin(ph) * 0.3 * a; hips.rotation.x = 0.05 * a; }
      } };
  },
  soldier() { const h = humanoid({ armor: 0x3a3558, dark: 0x16142a, glowC: 0xff3b4a, scale: 1.0 });
    const gun = box(0.08, 0.1, 0.6, toonMat({ color: 0x23233a }), { outline: 0.015 }); gun.position.set(0, 0, 0.3); h.aR.hand.add(gun); const gl = box(0.02, 0.02, 0.2, glow(0xff3b4a), { outline: 0 }); gl.position.set(0, 0.06, 0.4); h.aR.hand.add(gl); gun.rotation.x = Math.PI / 2 * 0;
    h.muzzleLocal = new THREE.Vector3(0, 0, 0.7);
    return { root: h.root, radius: 0.5, height: 1.8, center: 0.9, animate(dt, e, t) { animHuman(h, t, e.speedNow, e.pose); } , h }; },
  assassin() { const h = humanoid({ armor: 0x1d1530, dark: 0x0c0818, glowC: 0xd04bff, scale: 1.02, slim: true, helmet: false });
    for (const s of [-1, 1]) { const bl = box(0.04, 0.05, 0.75, glow(0xd04bff, 2.4), { outline: 0 }); bl.position.set(0, 0, 0.35); (s < 0 ? h.aL : h.aR).hand.add(bl); }
    const cape = box(0.5, 0.9, 0.05, toonMat({ color: 0x14102a, rim: 0xd04bff }), { outline: 0.015 }); cape.position.set(0, 0.35, -0.25); cape.rotation.x = 0.15; h.hips.add(cape);
    return { root: h.root, radius: 0.5, height: 1.8, center: 0.9, animate(dt, e, t) { animHuman(h, t, e.speedNow, e.pose); cape.rotation.x = 0.15 + Math.min(0.8, e.speedNow * 0.06); }, h }; },
  beast() {
    const A = toonMat({ color: 0x2a3a3a, rim: 0x6bff9e, rimStrength: 0.7 }), D = toonMat({ color: 0x142222, rim: 0x6bff9e }), G = glow(0x6bff9e, 2.2);
    const root = new THREE.Group(); const body = grp(0, 0.85, 0); root.add(body);
    const torso = cap(0.42, 0.9, A); torso.rotation.x = Math.PI / 2; body.add(torso);
    for (let i = 0; i < 5; i++) { const sp = mk(new THREE.ConeGeometry(0.08, 0.35, 6), glowSolid(0x6bff9e), { outline: 0 }); sp.position.set(0, 0.45, -0.5 + i * 0.28); body.add(sp); }
    const head = grp(0, 0.1, 0.9); body.add(head); const sk = box(0.5, 0.4, 0.6, D); head.add(sk); const jaw = box(0.42, 0.12, 0.5, A); jaw.position.set(0, -0.22, 0.05); head.add(jaw);
    for (const s of [-1, 1]) { const eye = sph(0.07, new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9bff3b).multiplyScalar(2.5) }), { outline: 0 }); eye.position.set(s * 0.18, 0.08, 0.3); head.add(eye); }
    const tail = grp(0, 0.1, -0.9); body.add(tail); const ts = cap(0.1, 0.8, A); ts.rotation.x = Math.PI / 2 + 0.4; ts.position.set(0, 0.1, -0.4); tail.add(ts);
    const legs = []; for (const [x, z] of [[-0.35, 0.55], [0.35, 0.55], [-0.35, -0.55], [0.35, -0.55]]) { const hp = grp(x, 0.0, z); body.add(hp); const l = cap(0.09, 0.55, D); l.position.y = -0.38; hp.add(l); const vein = box(0.025, 0.5, 0.025, G, { outline: 0 }); vein.position.set(0.06, -0.35, 0.05); hp.add(vein); legs.push(hp); }
    return { root, radius: 0.85, height: 1.5, center: 0.8, animate(dt, e, t) {
      const sp = e.speedNow, ph = t * (6 + sp * 0.7), a = Math.min(1, sp / 5);
      legs[0].rotation.x = Math.sin(ph) * 0.8 * a; legs[3].rotation.x = Math.sin(ph) * 0.8 * a; legs[1].rotation.x = -Math.sin(ph) * 0.8 * a; legs[2].rotation.x = -Math.sin(ph) * 0.8 * a;
      body.position.y = 0.85 + Math.abs(Math.sin(ph)) * 0.08 * a - (e.crouch || 0) * 0.3; body.rotation.x = (e.crouch || 0) * -0.3 + (e.airborne ? 0.4 : 0); tail.rotation.y = Math.sin(t * 4) * 0.3; jaw.rotation.x = e.biting ? 0.6 : 0.08 + Math.sin(t * 3) * 0.03;
    } };
  },
  boss() {
    const A = toonMat({ color: 0x3a3a6a, rim: 0xff3b6b, rimStrength: 0.6 }), D = toonMat({ color: 0x15142a, rim: 0xff3b6b, rimStrength: 0.5 }), G = glow(0xff3b6b, 2.8);
    const root = new THREE.Group(); const hips = grp(0, 2.6, 0); root.add(hips);
    const torso = box(2.6, 2.0, 1.7, A); torso.position.y = 1.4; hips.add(torso);
    const core = sph(0.55, glowSolid(0xff3b6b), { outline: 0 }); core.position.set(0, 1.5, 0.9); hips.add(core); const coreRing = mk(new THREE.TorusGeometry(0.8, 0.07, 8, 28), glowSolid(0xffffff), { outline: 0 }); coreRing.position.set(0, 1.5, 0.92); hips.add(coreRing);
    const head = box(0.9, 0.7, 0.9, D); head.position.set(0, 2.85, 0.15); hips.add(head); const eye = box(0.75, 0.14, 0.06, G, { outline: 0 }); eye.position.set(0, 2.9, 0.62); hips.add(eye);
    for (const s of [-1, 1]) { const sh = box(1.0, 0.7, 1.3, D); sh.position.set(s * 1.8, 2.2, 0); hips.add(sh); const cn = mk(new THREE.CylinderGeometry(0.2, 0.28, 1.1, 10), A); cn.rotation.x = Math.PI / 2; cn.position.set(s * 1.85, 2.6, 0.5); hips.add(cn); const mz = sph(0.2, glowSolid(0xff3b6b), { outline: 0 }); mz.position.set(s * 1.85, 2.6, 1.1); hips.add(mz); for (let i = 0; i < 3; i++) { const sp = mk(new THREE.ConeGeometry(0.1, 0.5, 6), G, { outline: 0 }); sp.position.set(s * (1.0 + i * 0.4), 2.95, -0.4); hips.add(sp); } }
    const arm = (s) => { const sh = grp(s * 1.8, 1.8, 0); hips.add(sh); const u = box(0.6, 1.4, 0.6, D); u.position.y = -0.7; sh.add(u); const el = grp(0, -1.4, 0); sh.add(el); const f = box(0.95, 1.2, 0.95, A); f.position.y = -0.6; el.add(f); const fist = box(1.1, 0.8, 1.1, D); fist.position.y = -1.5; el.add(fist); const fg = box(0.9, 0.12, 0.9, G, { outline: 0 }); fg.position.y = -1.1; el.add(fg); return { sh, el }; };
    const aL = arm(-1), aR = arm(1);
    const leg = (s) => { const hp = grp(s * 0.8, 0.6, 0); hips.add(hp); const t = box(0.7, 1.3, 0.7, D); t.position.y = -0.65; hp.add(t); const kn = grp(0, -1.3, 0); hp.add(kn); const sh = box(0.62, 1.2, 0.62, A); sh.position.y = -0.6; kn.add(sh); const ft = box(0.9, 0.3, 1.3, D); ft.position.set(0, -1.25, 0.2); kn.add(ft); return { hp, kn }; };
    const lL = leg(-1), lR = leg(1);
    return { root, radius: 1.9, height: 5.2, center: 2.4, parts: { hips, aL, aR, lL, lR, core, coreRing, eye },
      animate(dt, e, t) {
        const sp = e.speedNow, ph = t * (2.4 + sp * 0.5), a = Math.min(1, sp / 3); coreRing.rotation.z += dt * 2; core.scale.setScalar(1 + Math.sin(t * 5) * 0.06);
        lL.hp.rotation.x = -Math.sin(ph) * 0.5 * a; lR.hp.rotation.x = Math.sin(ph) * 0.5 * a; lL.kn.rotation.x = Math.max(0, Math.sin(ph + 2)) * 0.6 * a; lR.kn.rotation.x = Math.max(0, Math.sin(ph + 2 + Math.PI)) * 0.6 * a;
        hips.position.y = 2.6 - Math.abs(Math.cos(ph)) * 0.1 * a;
        const w = e.windup, pose = e.pose;
        if (pose === 'slam') { aL.sh.rotation.x = aR.sh.rotation.x = -3.0 * Math.min(1, w * 1.3) + (e.striking ? 3.1 : 0); hips.rotation.x = -0.2 * w + (e.striking ? 0.35 : 0); }
        else if (pose === 'missile') { aL.sh.rotation.x = aR.sh.rotation.x = -0.6; aL.sh.rotation.z = 0.5; aR.sh.rotation.z = -0.5; hips.rotation.x = -0.12; }
        else if (pose === 'charge') { aL.sh.rotation.x = aR.sh.rotation.x = -1.0; hips.rotation.x = 0.4; }
        else if (pose === 'laser') { aL.sh.rotation.z = 1.4; aR.sh.rotation.z = -1.4; aL.sh.rotation.x = aR.sh.rotation.x = -0.2; hips.rotation.y = e.laserSpin * 0.0; }
        else if (pose === 'roar') { aL.sh.rotation.z = 1.0; aR.sh.rotation.z = -1.0; aL.sh.rotation.x = aR.sh.rotation.x = -0.6; hips.rotation.x = -0.3; }
        else { aL.sh.rotation.x = Math.sin(ph) * 0.2 * a; aR.sh.rotation.x = -Math.sin(ph) * 0.2 * a; aL.sh.rotation.z = 0.1; aR.sh.rotation.z = -0.1; hips.rotation.x = 0.03 * a; hips.rotation.y = 0; }
      } };
  },
};

/** Civiles / PNJ ambientales (reutilizan el humanoide con otra paleta). */
export function makeCivilian(seed = 1, opts = {}) {
  const pal = [[0x4a3a6a, 0x1c1a38, 0x35d8ff], [0x6a3a4a, 0x2a1a30, 0xff4fa8], [0x3a5a5a, 0x16282c, 0x6bff9e], [0x6a5a3a, 0x2c2418, 0xffb347], [0x3a4a7a, 0x16204a, 0x9aa8ff]][seed % 5];
  const h = humanoid({ armor: opts.armor ?? pal[0], dark: opts.dark ?? pal[1], glowC: opts.glow ?? pal[2], scale: 0.92 + (seed % 3) * 0.05, slim: seed % 2 === 0, helmet: false });
  return { root: h.root, h, animate(t, speed, pose) { animHuman(h, t, speed, pose); } };
}

// ---------- Robots con esqueleto y animaciones reales (RobotExpressive.glb, CC0, Tomás Laulhé / Quaternius) ----------
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { ASSETS } from '../render/Assets.js';
let robotGltf = null;
export async function preloadRobot() {
  try { robotGltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('assets/models/RobotExpressive.glb'); } catch (e) { console.warn('Robot GLB no disponible, se usan modelos procedurales', e); }
}
function robotModel({ height, tint, glowC, radius, timeScale = 1, extras = null }) {
  const gl = skClone(robotGltf.scene); const root = new THREE.Group(); root.add(gl);
  gl.updateMatrixWorld(true); let ymin = Infinity, ymax = -Infinity; const _p = new THREE.Vector3();
  gl.traverse((o) => { if (o.isBone) { o.getWorldPosition(_p); ymin = Math.min(ymin, _p.y); ymax = Math.max(ymax, _p.y); } });
  const h0 = (ymax - ymin) * 1.12, k = height / h0; gl.scale.setScalar(k); gl.position.y = -ymin * k + 0.02;
  const T = new THREE.Color(tint), G = new THREE.Color(glowC);
  gl.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false;
    const m0 = o.material, n = (m0.name || '').toLowerCase();
    const isGlow = m0.emissive && (m0.emissive.r + m0.emissive.g + m0.emissive.b) > 0.1;
    const base = new THREE.Color(m0.color); const lum = base.r * 0.3 + base.g * 0.59 + base.b * 0.11;
    const c = isGlow ? G : base.clone().lerp(T, 0.8).multiplyScalar(0.4 + lum * 0.45);
    o.material = _tm({ color: c, map: m0.map || null, emissive: isGlow ? G : 0x000000, ei: isGlow ? 1.6 : 1, rim: glowC, rimStrength: 0.6 });
  });
  const mixer = new THREE.AnimationMixer(gl); const acts = {};
  for (const clip of robotGltf.animations) acts[clip.name] = mixer.clipAction(clip);
  let cur = null; const play = (name, fade = 0.2, ts = 1) => { const a = acts[name]; if (!a || cur === a) { if (a) a.timeScale = ts * timeScale; return; } a.reset().fadeIn(fade).play(); a.timeScale = ts * timeScale; if (cur) cur.fadeOut(fade); cur = a; };
  play('Idle');
  const follow = extras ? extras(root, gl, height, glowC) : [];
  const _v = new THREE.Vector3(), _q = new THREE.Quaternion(); let tt = 0;
  return { root, radius, height, center: height * 0.5,
    animate(dt, e) {
      const sp = e.speedNow || 0;
      if (e.windup > 0 || e.pose === 'windup' || e.pose === 'slash' || e.atk === 'slam' || e.striking) play('Punch', 0.1, 1.2);
      else if (e.pose === 'aim') play('Idle', 0.2);
      else if (sp > 4) play('Running', 0.15, Math.min(1.6, sp / 6)); else if (sp > 0.6) play('Walking', 0.2, Math.min(1.5, sp / 2.2)); else play('Idle', 0.25);
      mixer.update(dt);
      if (follow.length) { tt += dt; root.updateMatrixWorld(true); for (const f of follow) { f.bone.getWorldPosition(_v); f.bone.getWorldQuaternion(_q); f.obj.position.copy(root.worldToLocal(_v.clone().add(f.off.clone().applyQuaternion(_q)))); if (f.orbit) { const a = tt * f.orbit.speed + f.orbit.phase; f.obj.position.x += Math.cos(a) * f.orbit.r; f.obj.position.z += Math.sin(a) * f.orbit.r; f.obj.position.y += Math.sin(a * 1.7) * 0.08; } if (f.spin) f.obj.rotation.z += dt * f.spin; if (f.pulse) { const k = 1 + Math.sin(tt * f.pulse) * 0.12; f.obj.scale.setScalar(k); } } }
    } };
}
export function applyRobotModels() {
  if (!robotGltf) return;
  ENEMY_MODELS.mech = () => robotModel({ height: 3.0, tint: 0xff7a3d, glowC: 0xff7a3d, radius: 1.0, timeScale: 0.85, extras: mechExtras });
  ENEMY_MODELS.soldier = () => robotModel({ height: 1.85, tint: 0x5a4a9a, glowC: 0xff3b4a, radius: 0.45, extras: soldierExtras });
  ENEMY_MODELS.assassin = () => robotModel({ height: 1.7, tint: 0x3a1a5a, glowC: 0xb04bff, radius: 0.4, timeScale: 1.25, extras: assassinExtras });
}

const toon = (obj, { tint, glow = 0, rim = 0xff5a3d, lumMul = 1 }) => obj.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; const m0 = o.material; if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
  o.material = _tm({ color: new THREE.Color(m0.color || 0xffffff).multiply(new THREE.Color(tint)).multiplyScalar(lumMul), map: m0.map || null, emissive: glow ? tint : 0x000000, ei: glow || 1, rim, rimStrength: 0.55 }); });

// ---------- Jefe: robot GLB a 5,4 m con núcleo, corona, cañones de hombro y visor ----------
function bossExtras(root, gl, h, glowC) {
  const out = []; const G = new THREE.Color(glowC);
  const bone = (n) => gl.getObjectByName(n); const hot = (hex, i = 3) => neonMat(hex, i);
  const add = (o, b, off, spin) => { root.add(o); out.push({ obj: o, bone: bone(b), off: new THREE.Vector3(...off), spin }); };
  const u = h / 5.4;
  const core = mk(new THREE.SphereGeometry(0.5 * u, 16, 12), toonMat({ color: glowC, emissive: glowC, ei: 2.2, rim: 0xffffff }), { outline: 0 }); add(core, 'Torso', [0, 0.1 * u, 0.85 * u]);
  const ring = mk(new THREE.TorusGeometry(0.85 * u, 0.06 * u, 8, 32), neonMat(0xffffff, 2.2), { outline: 0 }); add(ring, 'Torso', [0, 0.1 * u, 0.85 * u], 2.4);
  const visor = mk(new THREE.BoxGeometry(0.9 * u, 0.16 * u, 0.1 * u), hot(glowC, 3), { outline: 0 }); add(visor, 'Head', [0, 0.05 * u, 0.62 * u]);
  const dark = toonMat({ color: 0x1a1428, rim: glowC, rimStrength: 0.6 });
  for (let i = -2; i <= 2; i++) { const sp = mk(new THREE.ConeGeometry(0.12 * u, (0.9 - Math.abs(i) * 0.18) * u, 6), dark, { outline: 0.02 }); add(sp, 'Head', [i * 0.28 * u, 0.9 * u + (-Math.abs(i) * 0.06 * u), -0.15 * u]); }
  for (const [side, b] of [[1, 'Shoulder.L'], [-1, 'Shoulder.R']]) { const cn = mk(new THREE.CylinderGeometry(0.22 * u, 0.3 * u, 1.3 * u, 10), dark, { outline: 0.02 }); cn.rotation.x = Math.PI / 2; add(cn, b, [side * 0.45 * u, 0.55 * u, 0.5 * u]); const tip = mk(new THREE.SphereGeometry(0.2 * u, 10, 8), hot(glowC, 2.5), { outline: 0 }); add(tip, b, [side * 0.45 * u, 0.55 * u, 1.2 * u]); }
  return out.filter((f) => f.bone);
}

// ---------- Bestia: zorro rigged (Khronos glTF Sample Assets, CC-BY 4.0 tomkranis / PixelMannen) con armadura biomecánica ----------
function beastModel() {
  const gl = skClone(ASSETS.fox.scene), root = new THREE.Group(); root.add(gl);
  gl.updateMatrixWorld(true); const bb = new THREE.Box3(), _p = new THREE.Vector3(); gl.traverse((o) => { if (o.isBone) bb.expandByPoint(o.getWorldPosition(_p)); });
  const len = bb.max.z - bb.min.z, k = 3.2 / (len * 1.35); gl.scale.setScalar(k); gl.position.y = -bb.min.y * k + 0.02;
  toon(gl, { tint: 0x8a5ab0, rim: 0xff3fb8, lumMul: 0.8 });
  const glow = neonMat(0xff3fb8, 2.4), plate = toonMat({ color: 0x1a1030, rim: 0xff3fb8, rimStrength: 0.7 });
  const attach = (name, mesh, pos, rot = [0, 0, 0]) => { const b = gl.getObjectByName(name); if (!b) return; mesh.position.set(...pos); mesh.rotation.set(...rot); mesh.scale.setScalar(1 / k); b.add(mesh); };
  const ws = (1 / k) * 0.01; // los huesos del zorro están en unidades del modelo (cm aprox.)
  for (const [n, y] of [['b_Spine01_02', 7], ['b_Spine02_03', 7], ['b_Hip_01', 6]]) { const sp = mk(new THREE.ConeGeometry(4, 16, 5), plate, { outline: 0.03 }); sp.castShadow = true; const b = gl.getObjectByName(n); if (b) { sp.position.set(0, y, 0); sp.scale.setScalar(1); b.add(sp); const st = mk(new THREE.BoxGeometry(1.2, 14, 1.2), glow, { outline: 0 }); st.position.set(0, y + 2, 0); b.add(st); } }
  for (const s of [-1, 1]) { const eye = mk(new THREE.SphereGeometry(1.7, 8, 6), glow, { outline: 0 }); const b = gl.getObjectByName('b_Head_05'); if (b) { eye.position.set(s * 4, 6, 9); b.add(eye); } }
  const mixer = new THREE.AnimationMixer(gl), acts = {}; for (const c of ASSETS.fox.animations) acts[c.name] = mixer.clipAction(c);
  let cur = null; const play = (n, ts = 1) => { const a = acts[n]; if (!a) return; if (cur !== a) { a.reset().fadeIn(0.2).play(); if (cur) cur.fadeOut(0.2); cur = a; } a.timeScale = ts; };
  play('Survey');
  return { root, radius: 0.85, height: 1.5, center: 0.8, animate(dt, e) { const sp = e.speedNow || 0; if (e.biting || sp > 5) play('Run', Math.max(1.1, sp / 6)); else if (sp > 0.5) play('Walk', Math.max(0.8, sp / 2.5)); else play('Survey', 1); mixer.update(dt); root.rotation.x = e.airborne ? -0.4 : 0; } };
}

// ---------- Dron de combate (diseño propio, procedural): casco aerodinámico, 4 rotores con carenado, cañones y ojo-lente ----------
function droneModel() {
  const root = new THREE.Group(); const hull = toonMat({ color: 0x3a3f66, rim: 0xff5a3d, rimStrength: 0.8 }), dark = toonMat({ color: 0x14162a, rim: 0xff5a3d, rimStrength: 0.6 }), plate = toonMat({ color: 0x6a4a5a, rim: 0xff8a5a, rimStrength: 0.7 });
  const hot = neonMat(0xff5a3d, 3), red = neonMat(0xff2a2a, 3.6);
  const body = new THREE.Group(); root.add(body);
  const shell = mk(new THREE.SphereGeometry(0.42, 16, 12), hull); shell.scale.set(1, 0.72, 1.25); body.add(shell);
  const top = mk(new THREE.SphereGeometry(0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), plate); top.position.y = 0.12; top.scale.set(1, 0.7, 1.2); body.add(top);
  const belly = mk(new THREE.CylinderGeometry(0.2, 0.28, 0.14, 8), dark); belly.position.y = -0.28; body.add(belly);
  // ojo: bisel, lente y pupila que sigue al objetivo
  const bez = mk(new THREE.TorusGeometry(0.2, 0.04, 8, 20), dark, { outline: 0.015 }); bez.position.set(0, 0.02, 0.5); body.add(bez);
  const lens = mk(new THREE.SphereGeometry(0.16, 14, 10), red, { outline: 0 }); lens.position.set(0, 0.02, 0.5); lens.scale.z = 0.6; body.add(lens);
  const iris = mk(new THREE.TorusGeometry(0.1, 0.012, 6, 18), neonMat(0xffffff, 2), { outline: 0 }); iris.position.set(0, 0.02, 0.56); body.add(iris);
  // cañones gemelos bajo el casco
  for (const x of [-0.14, 0.14]) { const g = mk(new THREE.CylinderGeometry(0.035, 0.045, 0.45, 6), dark, { outline: 0.012 }); g.rotation.x = Math.PI / 2; g.position.set(x, -0.2, 0.42); body.add(g); const tp = mk(new THREE.SphereGeometry(0.04, 6, 5), hot, { outline: 0 }); tp.position.set(x, -0.2, 0.66); body.add(tp); }
  // antena
  const ant = mk(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 5), dark, { outline: 0 }); ant.position.set(-0.16, 0.42, -0.3); ant.rotation.z = 0.2; body.add(ant); const blink = mk(new THREE.SphereGeometry(0.035, 6, 5), red, { outline: 0 }); blink.position.set(-0.2, 0.62, -0.3); body.add(blink);
  // 4 brazos con rotores carenados
  const rotors = []; const glows = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const arm = mk(new THREE.BoxGeometry(0.62, 0.05, 0.06), dark, { outline: 0.012 }); arm.position.set(x * 0.38, 0.05, z * 0.34); arm.rotation.y = x * z * 0.65; body.add(arm);
    const pod = new THREE.Group(); pod.position.set(x * 0.68, 0.1, z * 0.56); body.add(pod);
    const duct = mk(new THREE.TorusGeometry(0.2, 0.03, 8, 20), plate, { outline: 0.012 }); duct.rotation.x = Math.PI / 2; pod.add(duct);
    const rot = mk(new THREE.CylinderGeometry(0.19, 0.19, 0.012, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a60).multiplyScalar(1.4), transparent: true, opacity: 0.35, depthWrite: false }), { outline: 0 }); pod.add(rot); rotors.push(rot);
    const blade = mk(new THREE.BoxGeometry(0.38, 0.01, 0.03), dark, { outline: 0 }); pod.add(blade); rotors.push(blade);
    const gl = mk(new THREE.ConeGeometry(0.1, 0.22, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a3a).multiplyScalar(1.8), transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), { outline: 0 }); gl.position.y = -0.18; gl.rotation.x = Math.PI; pod.add(gl); glows.push(gl);
  }
  const ring = mk(new THREE.TorusGeometry(0.62, 0.025, 8, 28), hot, { outline: 0 }); ring.rotation.x = Math.PI / 2; ring.position.y = -0.05; root.add(ring);
  return { root, radius: 0.62, height: 1.1, center: 0.0, animate(dt, e, t) {
    rotors.forEach((r, i) => (r.rotation.y += dt * (i % 2 ? 55 : 40))); ring.rotation.z += dt * 2.2; glows.forEach((g, i) => g.scale.set(1, 1 + Math.sin(t * 22 + i) * 0.25, 1));
    body.rotation.z = Math.sin(t * 2) * 0.07 + (e.bank || 0) * 0.4; body.rotation.x = Math.min(0.3, (e.speedNow || 0) * 0.03); body.position.y = Math.sin(t * 3) * 0.04;
    const aim = e.state === 'engage' || e.aggro; lens.scale.setScalar(0.9 + Math.sin(t * (aim ? 14 : 4)) * 0.12); iris.rotation.z += dt * 3; blink.visible = Math.sin(t * 7) > 0;
  } };
}
function mkAdd(root, gl, out) { return (o, bone, off, extra = {}) => { root.add(o); const b = gl.getObjectByName(bone); if (b) out.push({ obj: o, bone: b, off: new THREE.Vector3(...off), ...extra }); }; }
function mechExtras(root, gl, h, glowC) {
  const out = []; const add = mkAdd(root, gl, out); const u = h / 3.0; const dark = toonMat({ color: 0x24182a, rim: glowC, rimStrength: 0.8 }), hot = neonMat(glowC, 2.8);
  const core = mk(new THREE.SphereGeometry(0.22 * u, 12, 10), hot, { outline: 0 }); add(core, 'Torso', [0, 0.05 * u, 0.62 * u], { pulse: 4 });
  const cring = mk(new THREE.TorusGeometry(0.36 * u, 0.04 * u, 6, 20), neonMat(0xffffff, 2), { outline: 0 }); add(cring, 'Torso', [0, 0.05 * u, 0.6 * u], { spin: 3 });
  for (const [side, b] of [[1, 'Shoulder.L'], [-1, 'Shoulder.R']]) { const pd = mk(new THREE.BoxGeometry(0.62 * u, 0.4 * u, 0.8 * u), dark, { outline: 0.02 }); add(pd, b, [side * 0.34 * u, 0.3 * u, 0]); const cn = mk(new THREE.CylinderGeometry(0.1 * u, 0.13 * u, 0.9 * u, 8), dark, { outline: 0.02 }); cn.rotation.x = Math.PI / 2; add(cn, b, [side * 0.34 * u, 0.62 * u, 0.55 * u]); const tp = mk(new THREE.SphereGeometry(0.08 * u, 8, 6), hot, { outline: 0 }); add(tp, b, [side * 0.34 * u, 0.62 * u, 1.0 * u], { pulse: 5 }); }
  for (const side of [-1, 1]) { const ex = mk(new THREE.CylinderGeometry(0.1 * u, 0.13 * u, 0.7 * u, 8), dark, { outline: 0.02 }); add(ex, 'Torso', [side * 0.3 * u, 0.45 * u, -0.5 * u]); const fl = mk(new THREE.ConeGeometry(0.09 * u, 0.4 * u, 6), hot, { outline: 0 }); fl.rotation.x = Math.PI; add(fl, 'Torso', [side * 0.3 * u, 0.95 * u, -0.5 * u], { pulse: 14 }); }
  const horn = mk(new THREE.ConeGeometry(0.07 * u, 0.5 * u, 5), dark, { outline: 0.02 }); add(horn, 'Head', [0, 0.85 * u, 0.1 * u]);
  return out;
}
function soldierExtras(root, gl, h, glowC) {
  const out = []; const add = mkAdd(root, gl, out); const u = h / 1.85; const dark = toonMat({ color: 0x15122a, rim: glowC, rimStrength: 0.9 }), hot = neonMat(glowC, 3);
  const gun = new THREE.Group(); gun.add(mk(new THREE.BoxGeometry(0.1 * u, 0.16 * u, 0.7 * u), dark, { outline: 0.02 })); const brl = mk(new THREE.CylinderGeometry(0.028 * u, 0.028 * u, 0.4 * u, 6), dark, { outline: 0.01 }); brl.rotation.x = Math.PI / 2; brl.position.z = 0.5 * u; gun.add(brl);
  const sl = mk(new THREE.BoxGeometry(0.02 * u, 0.02 * u, 0.5 * u), hot, { outline: 0 }); sl.position.y = 0.09 * u; gun.add(sl); add(gun, 'Hand.R', [0, 0, 0.28 * u]);
  const hel = mk(new THREE.BoxGeometry(0.5 * u, 0.1 * u, 0.62 * u), dark, { outline: 0.02 }); add(hel, 'Head', [0, 0.55 * u, 0]);
  const vis = mk(new THREE.BoxGeometry(0.46 * u, 0.07 * u, 0.04 * u), hot, { outline: 0 }); add(vis, 'Head', [0, 0.18 * u, 0.5 * u], { pulse: 3 });
  for (const [side, b] of [[1, 'Shoulder.L'], [-1, 'Shoulder.R']]) { const pd = mk(new THREE.BoxGeometry(0.34 * u, 0.2 * u, 0.4 * u), dark, { outline: 0.02 }); add(pd, b, [side * 0.22 * u, 0.2 * u, 0]); }
  const pk = mk(new THREE.BoxGeometry(0.4 * u, 0.5 * u, 0.22 * u), dark, { outline: 0.02 }); add(pk, 'Torso', [0, 0.15 * u, -0.42 * u]);
  return out;
}
function assassinExtras(root, gl, h, glowC) {
  const out = []; const add = mkAdd(root, gl, out); const u = h / 1.7; const dark = toonMat({ color: 0x0f0820, rim: glowC, rimStrength: 1 }), hot = neonMat(glowC, 3.2);
  for (const b of ['Hand.R', 'Hand.L']) { const bl = mk(new THREE.BoxGeometry(0.04 * u, 0.07 * u, 0.9 * u), hot, { outline: 0 }); add(bl, b, [0, 0, 0.5 * u]); const hl = mk(new THREE.BoxGeometry(0.09 * u, 0.12 * u, 0.12 * u), dark, { outline: 0.01 }); add(hl, b, [0, 0, 0.08 * u]); }
  const scarf = mk(new THREE.BoxGeometry(0.46 * u, 0.12 * u, 0.5 * u), toonMat({ color: 0x2a0a40, rim: glowC, rimStrength: 1 }), { outline: 0.015 }); add(scarf, 'Neck', [0, 0.02 * u, 0]);
  const tail = mk(new THREE.BoxGeometry(0.16 * u, 0.9 * u, 0.04 * u), toonMat({ color: 0x2a0a40, rim: glowC, rimStrength: 1 }), { outline: 0.01 }); add(tail, 'Neck', [0, -0.5 * u, -0.34 * u], { pulse: 2 });
  const mask = mk(new THREE.BoxGeometry(0.42 * u, 0.06 * u, 0.04 * u), hot, { outline: 0 }); add(mask, 'Head', [0, 0.16 * u, 0.5 * u], { pulse: 4 });
  for (const side of [-1, 1]) { const horn = mk(new THREE.ConeGeometry(0.05 * u, 0.4 * u, 5), dark, { outline: 0.015 }); horn.rotation.z = side * -0.5; add(horn, 'Head', [side * 0.3 * u, 0.6 * u, -0.05 * u]); }
  return out;
}
function shieldExtras(root, gl, h, glowC) {
  const out = []; const u = h / 2.3; const add = (o, bone, off, extra = {}) => { root.add(o); const b = gl.getObjectByName(bone); if (b) out.push({ obj: o, bone: b, off: new THREE.Vector3(...off), ...extra }); };
  const steel = toonMat({ color: 0x20345c, rim: 0x9fd8ff, rimStrength: 0.9 }), hot = neonMat(0x9fd8ff, 2.6);
  // escudo hexagonal de energía: marco + panel translúcido + nervios
  const holder = new THREE.Group();
  const frame = mk(new THREE.TorusGeometry(0.98 * u, 0.09 * u, 6, 6), steel, { outline: 0.02 }); holder.add(frame);
  const pane = mk(new THREE.CircleGeometry(0.92 * u, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5aa8ff).multiplyScalar(1.4), transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }), { outline: 0 }); holder.add(pane);
  for (let i = 0; i < 3; i++) { const rib = mk(new THREE.BoxGeometry(1.84 * u, 0.035 * u, 0.03 * u), hot, { outline: 0 }); rib.rotation.z = i * Math.PI / 3; holder.add(rib); }
  const boss = mk(new THREE.SphereGeometry(0.16 * u, 10, 8), hot, { outline: 0 }); boss.position.z = 0.05 * u; holder.add(boss);
  holder.rotation.z = Math.PI / 6; const wrap = new THREE.Group(); wrap.add(holder); add(wrap, 'Torso', [0, 0.1 * u, 1.1 * u], { pulse: 3 });
  // hombreras pesadas y cresta
  for (const [side, b] of [[1, 'Shoulder.L'], [-1, 'Shoulder.R']]) { const pd = mk(new THREE.BoxGeometry(0.62 * u, 0.34 * u, 0.7 * u), steel, { outline: 0.02 }); add(pd, b, [side * 0.3 * u, 0.28 * u, 0]); const st = mk(new THREE.BoxGeometry(0.5 * u, 0.05 * u, 0.04 * u), hot, { outline: 0 }); add(st, b, [side * 0.3 * u, 0.28 * u, 0.36 * u]); }
  const crest = mk(new THREE.BoxGeometry(0.07 * u, 0.3 * u, 0.7 * u), steel, { outline: 0.02 }); add(crest, 'Head', [0, 0.78 * u, 0]);
  return out;
}
function sniperExtras(root, gl, h, glowC) {
  const out = []; const u = h / 1.95; const add = (o, bone, off, extra = {}) => { root.add(o); const b = gl.getObjectByName(bone); if (b) out.push({ obj: o, bone: b, off: new THREE.Vector3(...off), ...extra }); };
  const dark = toonMat({ color: 0x0f1a28, rim: glowC, rimStrength: 0.9 }), red = neonMat(0xff3050, 3.2);
  const rifle = new THREE.Group();
  rifle.add(mk(new THREE.BoxGeometry(0.1 * u, 0.13 * u, 1.3 * u), dark, { outline: 0.02 }));
  const bar = mk(new THREE.CylinderGeometry(0.03 * u, 0.03 * u, 0.75 * u, 8), dark, { outline: 0.01 }); bar.rotation.x = Math.PI / 2; bar.position.z = 0.95 * u; rifle.add(bar);
  const scope = mk(new THREE.CylinderGeometry(0.05 * u, 0.05 * u, 0.42 * u, 10), dark, { outline: 0.01 }); scope.rotation.x = Math.PI / 2; scope.position.set(0, 0.13 * u, 0.1 * u); rifle.add(scope);
  const lens = mk(new THREE.SphereGeometry(0.045 * u, 8, 6), red, { outline: 0 }); lens.position.set(0, 0.13 * u, 0.33 * u); rifle.add(lens);
  const fin = mk(new THREE.BoxGeometry(0.02 * u, 0.02 * u, 1.1 * u), neonMat(glowC, 2.4), { outline: 0 }); fin.position.y = -0.075 * u; rifle.add(fin);
  add(rifle, 'Hand.R', [0, 0, 0.35 * u]);
  // monóculo/visor de puntería y antena
  const mono = mk(new THREE.CylinderGeometry(0.1 * u, 0.1 * u, 0.08 * u, 12), red, { outline: 0 }); mono.rotation.x = Math.PI / 2; add(mono, 'Head', [0.12 * u, 0.1 * u, 0.55 * u], { pulse: 5 });
  const ant = mk(new THREE.CylinderGeometry(0.012 * u, 0.012 * u, 0.7 * u, 5), dark, { outline: 0 }); add(ant, 'Head', [-0.28 * u, 0.7 * u, -0.1 * u]);
  const tip = mk(new THREE.SphereGeometry(0.04 * u, 8, 6), red, { outline: 0 }); add(tip, 'Head', [-0.28 * u, 1.06 * u, -0.1 * u], { pulse: 6 });
  // mochila-capa
  const cape = mk(new THREE.BoxGeometry(0.6 * u, 1.1 * u, 0.06 * u), toonMat({ color: 0x0c2a3e, rim: glowC, rimStrength: 1 }), { outline: 0.015 }); add(cape, 'Torso', [0, -0.45 * u, -0.5 * u]);
  const pack = mk(new THREE.BoxGeometry(0.42 * u, 0.5 * u, 0.28 * u), dark, { outline: 0.02 }); add(pack, 'Torso', [0, 0.2 * u, -0.42 * u]);
  return out;
}
function weaverExtras(root, gl, h, glowC) {
  const out = []; const u = h / 1.9; const add = (o, bone, off, extra = {}) => { root.add(o); const b = gl.getObjectByName(bone); if (b) out.push({ obj: o, bone: b, off: new THREE.Vector3(...off), ...extra }); };
  const dark = toonMat({ color: 0x1c0f30, rim: glowC, rimStrength: 0.9 }), hot = neonMat(glowC, 2.6);
  const orb = mk(new THREE.OctahedronGeometry(0.3 * u), hot, { outline: 0 }); const halo = mk(new THREE.TorusGeometry(0.45 * u, 0.025 * u, 6, 24), neonMat(0xffffff, 2), { outline: 0 }); halo.rotation.x = Math.PI / 2; orb.add(halo);
  const halo2 = mk(new THREE.TorusGeometry(0.55 * u, 0.02 * u, 6, 24), hot, { outline: 0 }); halo2.rotation.set(Math.PI / 2.6, 0.6, 0); orb.add(halo2); add(orb, 'Head', [0, 1.0 * u, 0], { spin: 2.2, pulse: 3 });
  // 3 satélites que orbitan el torso
  for (let i = 0; i < 3; i++) { const sat = mk(new THREE.IcosahedronGeometry(0.1 * u, 0), hot, { outline: 0 }); add(sat, 'Torso', [0, 0.1 * u, 0], { orbit: { r: 0.85 * u, speed: 1.8, phase: i * Math.PI * 2 / 3 } }); }
  // patas arácnidas de tejer en la espalda
  for (const side of [-1, 1]) for (const k of [0, 1]) { const leg = mk(new THREE.CylinderGeometry(0.02 * u, 0.045 * u, 0.9 * u, 5), dark, { outline: 0.01 }); leg.rotation.z = side * (0.9 + k * 0.3); add(leg, 'Torso', [side * (0.42 + k * 0.1) * u, 0.15 * u + k * 0.15 * u, -0.38 * u]); const tp = mk(new THREE.SphereGeometry(0.045 * u, 6, 5), hot, { outline: 0 }); add(tp, 'Torso', [side * (0.82 + k * 0.2) * u, -0.2 * u + k * 0.45 * u, -0.38 * u], { pulse: 4 + k }); }
  const hood = mk(new THREE.ConeGeometry(0.3 * u, 0.55 * u, 6), dark, { outline: 0.02 }); add(hood, 'Head', [0, 0.5 * u, -0.05 * u]);
  return out;
}
function bossVariant(h, tint, glowC, ex) { return () => robotModel({ height: h, tint, glowC, radius: 1.9, timeScale: 0.7, extras: (r, gl, hh, gc) => ex(r, gl, hh, gc) }); }
export function applyProModels() {
  if (robotGltf) {
    ENEMY_MODELS.sniper = () => robotModel({ height: 1.95, tint: 0x1a4a6a, glowC: 0x35d8ff, radius: 0.42, extras: sniperExtras });
    ENEMY_MODELS.shielder = () => robotModel({ height: 2.4, tint: 0x2a4a8a, glowC: 0x6bb8ff, radius: 0.75, timeScale: 0.85, extras: shieldExtras });
    ENEMY_MODELS.weaver = () => robotModel({ height: 1.9, tint: 0x4a1a7a, glowC: 0xb04bff, radius: 0.45, extras: weaverExtras });
    const bx = (hex) => (r, gl, hh, gc) => bossExtras(r, gl, hh, hex);
    ENEMY_MODELS.boss_foreman = bossVariant(5.8, 0x6a3a10, 0xffb347, bx(0xffb347));
    ENEMY_MODELS.boss_sylph = bossVariant(5.2, 0x0f5a3a, 0x6bff9e, bx(0x6bff9e));
    ENEMY_MODELS.boss_arbiter = bossVariant(5.6, 0x2a3a7a, 0x9fd8ff, bx(0xc8e8ff));
    ENEMY_MODELS.boss_genesis = bossVariant(6.4, 0x14081c, 0xff2a8a, bx(0xff2a8a));
  }

  if (robotGltf) ENEMY_MODELS.boss = () => robotModel({ height: 5.4, tint: 0x3a0f22, glowC: 0xff3b6b, radius: 1.9, timeScale: 0.7, extras: bossExtras });
  if (ASSETS.fox) ENEMY_MODELS.beast = beastModel;
  ENEMY_MODELS.drone = droneModel;
}

// ---------- Modelos de los enemigos nuevos (fallback procedural; se sustituyen por GLB en applyProModels) ----------
function turretModel() {
  const root = new THREE.Group(); const D = toonMat({ color: 0x23243c, rim: 0xff7a3d, rimStrength: 0.6 }), A = toonMat({ color: 0x5a5f88, rim: 0xff7a3d, rimStrength: 0.55 }), O = toonMat({ color: 0xc8581f, rim: 0xffb070, rimStrength: 0.5 });
  const hot = neonMat(0xff7a3d, 3), red = neonMat(0xff2a2a, 3.4);
  // base blindada con bandas de aviso y patas de anclaje
  const base = mk(new THREE.CylinderGeometry(0.8, 1.05, 0.42, 8), D); base.position.y = 0.21; root.add(base);
  const band = mk(new THREE.TorusGeometry(0.93, 0.04, 6, 24), hot, { outline: 0 }); band.rotation.x = Math.PI / 2; band.position.y = 0.34; root.add(band);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const leg = mk(new THREE.BoxGeometry(0.16, 0.5, 0.55), A); leg.position.set(Math.cos(a) * 1.0, 0.25, Math.sin(a) * 1.0); leg.rotation.y = -a; leg.rotation.z = 0; root.add(leg); const foot = mk(new THREE.BoxGeometry(0.3, 0.08, 0.7), D); foot.position.set(Math.cos(a) * 1.12, 0.04, Math.sin(a) * 1.12); foot.rotation.y = -a; root.add(foot); }
  const post = mk(new THREE.CylinderGeometry(0.28, 0.36, 0.55, 8), A); post.position.y = 0.68; root.add(post);
  const ring = new THREE.Group(); ring.position.y = 1.02; root.add(ring);
  const rg = mk(new THREE.TorusGeometry(0.5, 0.06, 6, 20), A, { outline: 0.02 }); rg.rotation.x = Math.PI / 2; ring.add(rg);
  const lights = []; for (let i = 0; i < 4; i++) { const l = mk(new THREE.SphereGeometry(0.06, 8, 6), hot, { outline: 0 }); const a = i * Math.PI / 2; l.position.set(Math.cos(a) * 0.5, 0.02, Math.sin(a) * 0.5); ring.add(l); lights.push(l); }
  // cabeza giratoria: cúpula, visor, cañones gemelos con aletas y vainas de misiles
  const head = new THREE.Group(); head.position.y = 1.5; root.add(head);
  const dome = mk(new THREE.SphereGeometry(0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), O); dome.position.y = -0.05; head.add(dome);
  const hb = mk(new THREE.BoxGeometry(1.0, 0.38, 0.85), A); hb.position.y = -0.12; head.add(hb);
  const visor = mk(new THREE.BoxGeometry(0.62, 0.12, 0.06), red, { outline: 0 }); visor.position.set(0, 0.12, 0.5); head.add(visor);
  const lensC = mk(new THREE.SphereGeometry(0.1, 10, 8), red, { outline: 0 }); lensC.position.set(0, 0.12, 0.52); head.add(lensC);
  const barrels = []; const spinners = [];
  for (const x of [-0.3, 0.3]) {
    const b = new THREE.Group(); b.position.set(x, -0.08, 0.55); head.add(b);
    const tube = mk(new THREE.CylinderGeometry(0.075, 0.09, 1.1, 8), D); tube.rotation.x = Math.PI / 2; tube.position.z = 0.5; b.add(tube);
    for (let i = 0; i < 3; i++) { const fin = mk(new THREE.TorusGeometry(0.1, 0.022, 5, 12), A, { outline: 0 }); fin.position.z = 0.15 + i * 0.22; b.add(fin); }
    const tip = mk(new THREE.CylinderGeometry(0.095, 0.095, 0.1, 8), hot, { outline: 0 }); tip.rotation.x = Math.PI / 2; tip.position.z = 1.06; b.add(tip); barrels.push(b); spinners.push(tip);
  }
  for (const s of [-1, 1]) { const pod = mk(new THREE.BoxGeometry(0.26, 0.26, 0.55), D); pod.position.set(s * 0.68, 0.0, 0.0); head.add(pod); const pt = mk(new THREE.SphereGeometry(0.06, 6, 5), hot, { outline: 0 }); pt.position.set(s * 0.68, 0.0, 0.3); head.add(pt); }
  const ant = mk(new THREE.CylinderGeometry(0.014, 0.014, 0.8, 5), D, { outline: 0 }); ant.position.set(-0.35, 0.55, -0.2); head.add(ant);
  const blink = mk(new THREE.SphereGeometry(0.05, 8, 6), red, { outline: 0 }); blink.position.set(-0.35, 0.96, -0.2); head.add(blink);
  return { root, radius: 1.0, height: 2.1, center: 1.0, animate(dt, e, t) {
    barrels.forEach((b) => (b.position.z = 0.55 - (e.recoil || 0) * 0.3)); ring.rotation.y += dt * (0.6 + (e.windup || 0) * 5);
    head.rotation.x = Math.sin(t * 0.8) * 0.03 - (e.windup || 0) * 0.15; const pk = 1 + (e.windup || 0) * 0.5 + Math.sin(t * 8) * 0.08; spinners.forEach((m) => m.scale.setScalar(pk)); lensC.scale.setScalar(1 + (e.windup || 0) * 0.8);
    blink.visible = Math.sin(t * 6) > 0; lights.forEach((l, i) => { l.scale.setScalar(0.8 + 0.5 * Math.max(0, Math.sin(t * 3 + i * 1.57))); });
  } };
}
function bomberModel() {
  const root = new THREE.Group(); const shell = toonMat({ color: 0x3b2438, rim: 0xff3b2a, rimStrength: 0.8 }), plate = toonMat({ color: 0x5a3a4a, rim: 0xff3b2a, rimStrength: 0.6 });
  const hot = neonMat(0xff3b2a, 3.4), mid = neonMat(0xffb040, 2.6);
  const body = mk(new THREE.IcosahedronGeometry(0.42, 1), shell); root.add(body);
  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3b2a).multiplyScalar(2.2) });
  const core = mk(new THREE.SphereGeometry(0.24, 12, 10), coreMat, { outline: 0 }); root.add(core);
  const cage = mk(new THREE.IcosahedronGeometry(0.46, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a3a).multiplyScalar(1.6), wireframe: true, transparent: true, opacity: 0.8 }), { outline: 0 }); root.add(cage);
  const spikes = []; for (let i = 0; i < 8; i++) { const sp = mk(new THREE.ConeGeometry(0.075, 0.3, 5), plate, { outline: 0.02 }); const a = i / 8 * Math.PI * 2, y = (i % 2 ? 0.55 : -0.55); const v = new THREE.Vector3(Math.cos(a), y, Math.sin(a)).normalize(); sp.position.copy(v.clone().multiplyScalar(0.5)); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); root.add(sp); spikes.push(sp); }
  const band = mk(new THREE.TorusGeometry(0.56, 0.03, 6, 24), mid, { outline: 0 }); band.rotation.x = Math.PI / 2; root.add(band);
  const thr = mk(new THREE.ConeGeometry(0.16, 0.4, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8040).multiplyScalar(1.8), transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }), { outline: 0 }); thr.position.y = -0.6; thr.rotation.x = Math.PI; root.add(thr);
  return { root, radius: 0.55, height: 1.0, center: 0.0, animate(dt, e, t) {
    const fuse = e.state === 'fuse'; const sp = fuse ? 28 : 6; const k = 1 + Math.sin(t * sp) * (fuse ? 0.25 : 0.08);
    core.scale.setScalar(k); coreMat.color.setHex(fuse && Math.sin(t * 30) > 0 ? 0xffffff : 0xff3b2a).multiplyScalar(2.2);
    cage.rotation.y += dt * (fuse ? 8 : 1.4); cage.rotation.x += dt * 0.7; band.rotation.z += dt * 3; body.rotation.y -= dt * 0.6; thr.scale.set(1, 1 + Math.sin(t * 25) * 0.2, 1);
    root.rotation.z = Math.sin(t * 2) * 0.1 + (e.bank || 0) * 0.4; body.position.y = Math.sin(t * 3) * 0.04;
  } };
}
ENEMY_MODELS.turret = turretModel;
ENEMY_MODELS.sniper = () => { const h = humanoid({ armor: 0x2a4a6a, dark: 0x14202e, glowC: 0x35d8ff, scale: 1.05, slim: true }); return { root: h.root, radius: 0.45, height: 1.95, center: 0.95, animate(dt, e, t) { animHuman(h, t, e.speedNow || 0, e.pose); } }; };
ENEMY_MODELS.shielder = () => { const h = humanoid({ armor: 0x35527a, dark: 0x14202e, glowC: 0x6bb8ff, scale: 1.25 }); return { root: h.root, radius: 0.7, height: 2.3, center: 1.1, animate(dt, e, t) { animHuman(h, t, e.speedNow || 0, e.pose); } }; };
ENEMY_MODELS.weaver = () => { const h = humanoid({ armor: 0x4a2a6a, dark: 0x1c1030, glowC: 0xb04bff, scale: 1.0, slim: true }); return { root: h.root, radius: 0.45, height: 1.9, center: 0.95, animate(dt, e, t) { animHuman(h, t, e.speedNow || 0, e.pose); } }; };
ENEMY_MODELS.bomber = bomberModel;
for (const k of ['boss_foreman', 'boss_sylph', 'boss_arbiter', 'boss_genesis']) ENEMY_MODELS[k] = () => ENEMY_MODELS.boss();
