// Rig humanoide anime procedural (sin assets externos) + animador procedural por poses.
// Convención: el modelo mira hacia +Z local; rotation.y = yaw => adelante = (sin yaw, 0, cos yaw).
import * as THREE from 'three';
import { toonMat, neonMat, mk } from '../render/Toon.js';
import { takeVrm, attachVrm } from './VrmCharacter.js';
import { faceTex, strandTex, hairCapTex, clothTex, detailTex } from '../render/Textures.js';

const cap = (r, l, mat, o) => mk(new THREE.CapsuleGeometry(r, l, 4, 10), mat, o);
const box = (w, h, d, mat, o) => mk(new THREE.BoxGeometry(w, h, d), mat, o);
const cone = (r, h, mat, o) => mk(new THREE.ConeGeometry(r, h, 8), mat, o);
const grp = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };

/** Mechón cónico aplanado y curvado (raíz en el origen, crece hacia -Y). UV: v=1 raíz → v=0 punta. */
function strandGeo(len, w, bend = 0.25, sway = 0, flat = 0.42) {
  const g = new THREE.CylinderGeometry(w, 0.004, len, 8, 7, true); g.translate(0, -len / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const f = Math.min(1, -p.getY(i) / len), x = p.getX(i), z = p.getZ(i);
    p.setXYZ(i, x * flat + sway * len * f * f, p.getY(i), z + bend * len * f * f);
  }
  g.computeVertexNormals(); return g;
}
const _up = new THREE.Vector3(0, -1, 0), _d = new THREE.Vector3();
function strand(parent, mat, root, dir, len, w, o = {}) {
  const m = mk(strandGeo(len, w, o.bend ?? 0.25, o.sway ?? 0, o.flat ?? 0.42), mat, { outline: o.outline ?? 0.012 });
  m.position.set(root[0], root[1], root[2]); m.quaternion.setFromUnitVectors(_up, _d.set(dir[0], dir[1], dir[2]).normalize()); m.rotateY(o.roll ?? 0);
  m.material.side = THREE.DoubleSide; parent.add(m); return m;
}

/** Construye el personaje. spec.kind: 'kai' | 'akira' */
export function buildCharacter(spec) {
  const rig = buildProceduralCharacter(spec); const vrm = takeVrm(spec.kind);
  return vrm ? attachVrm(rig, vrm, spec, spec.tint) : rig;
}
function buildProceduralCharacter(spec) {
  const akira = spec.kind === 'akira';
  const M = (c, o = {}) => toonMat({ color: c, rim: spec.rim, ...o });
  const T = (base, kind, o = {}) => toonMat({ color: 0xffffff, map: clothTex(base, spec.accent, kind), rim: spec.rim, ...o });
  const skin = T(spec.skin, 'skin', { rimStrength: 0.2, emissive: spec.skin, ei: 0.22 }), cloth = T(spec.cloth, 'cloth'), cloth2 = T(spec.cloth2, 'cloth'), dark = T(spec.dark, 'dark');
  const hairCap = toonMat({ color: 0xffffff, map: hairCapTex(spec.hair), rim: spec.hairTip, rimStrength: 0.5 });
  const hairS = toonMat({ color: 0xffffff, map: strandTex(spec.hair, spec.hairTip), rim: spec.hairTip, rimStrength: 0.5 });
  const hairPlain = toonMat({ color: 0xffffff, map: strandTex(spec.hair, spec.hair, 'plain' + spec.hair), rim: spec.hairTip, rimStrength: 0.5 });
  const accentE = neonMat(spec.accent, 1.25);
  const scarfM = toonMat({ color: spec.accent, emissive: spec.accent, ei: 0.3, rim: spec.accent, rimStrength: 0.3 });
  const accentSolid = toonMat({ color: spec.accent, emissive: spec.accent, ei: 0.8, rim: spec.accent });
  const metal = toonMat({ color: 0xffffff, map: detailTex('metal'), rim: spec.rim, rimStrength: 0.5 }); metal.color.set(akira ? 0xcfd2ee : 0x59627f);

  const root = new THREE.Group(); const body = grp(); root.add(body);
  const hips = grp(0, 0.95, 0); body.add(hips);
  const pelvis = box(0.32, 0.17, 0.2, dark); pelvis.position.y = 0.02; hips.add(pelvis);
  const spine = grp(0, 0.1, 0); hips.add(spine);

  // ---- Torso: cintura marcada + pecho
  const waist = cap(0.125, 0.12, cloth); waist.scale.set(1.0, 1, 0.78); waist.position.y = 0.12; spine.add(waist);
  const torso = cap(0.155, 0.2, cloth); torso.scale.set(1.1, 1, 0.82); torso.position.y = 0.34; spine.add(torso);
  const belt = box(0.34, 0.06, 0.23, dark); belt.position.y = 0.06; spine.add(belt);
  const buckle = box(0.07, 0.05, 0.03, accentSolid, { outline: 0.01 }); buckle.position.set(0, 0.06, 0.12); spine.add(buckle);
  for (const s of [-1, 1]) { const strap = box(0.025, 0.36, 0.2, dark, { outline: 0.01 }); strap.position.set(s * 0.1, 0.36, 0.05); strap.rotation.z = s * 0.12; spine.add(strap); }
  const chest = box(0.26, 0.03, 0.03, accentE, { outline: 0 }); chest.position.set(0, 0.44, 0.135); spine.add(chest);
  if (akira) {
    const jacket = box(0.38, 0.2, 0.25, cloth2); jacket.position.set(0, 0.42, -0.01); spine.add(jacket);
    for (const s of [-1, 1]) { const lap = box(0.14, 0.2, 0.03, cloth2); lap.position.set(s * 0.11, 0.32, 0.13); lap.rotation.x = -0.1; spine.add(lap); }
    const back = box(0.34, 0.26, 0.03, cloth2); back.position.set(0, 0.28, -0.125); back.rotation.x = 0.12; spine.add(back);
    // falda plisada
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, f = box(0.12, 0.2, 0.025, i % 2 ? cloth : cloth2, { outline: 0.01 }); f.position.set(Math.sin(a) * 0.175, -0.06, Math.cos(a) * 0.15); f.rotation.set(Math.cos(a) * 0.3, a, -Math.sin(a) * 0.3); hips.add(f); }
    const trim = mk(new THREE.TorusGeometry(0.17, 0.012, 5, 24), accentSolid, { outline: 0 }); trim.rotation.x = Math.PI / 2; trim.position.y = -0.14; trim.scale.set(1.05, 0.9, 1); hips.add(trim);
    // halo holográfico a la espalda
    const halo = mk(new THREE.TorusGeometry(0.3, 0.012, 6, 40), accentE, { outline: 0 }); halo.position.set(0, 0.45, -0.22); spine.add(halo);
    const halo2 = mk(new THREE.TorusGeometry(0.21, 0.008, 6, 32), accentE, { outline: 0 }); halo2.position.set(0, 0.45, -0.225); spine.add(halo2);
  } else {
    const jk = box(0.4, 0.3, 0.26, cloth2); jk.position.set(0, 0.38, -0.005); spine.add(jk);
    const lapel = box(0.12, 0.3, 0.03, cloth2); lapel.position.set(-0.12, 0.34, 0.135); lapel.rotation.set(-0.08, 0, -0.12); spine.add(lapel);
    const lapel2 = box(0.12, 0.3, 0.03, cloth); lapel2.position.set(0.12, 0.34, 0.135); lapel2.rotation.set(-0.08, 0, 0.12); spine.add(lapel2);
    const stripe = box(0.03, 0.3, 0.27, accentE, { outline: 0 }); stripe.position.set(0.15, 0.38, 0); spine.add(stripe);
    const tail = box(0.34, 0.36, 0.03, cloth2); tail.position.set(0, -0.14, -0.13); tail.rotation.x = 0.18; hips.add(tail);
    const flap = box(0.14, 0.34, 0.03, cloth); flap.position.set(-0.15, -0.12, 0.12); flap.rotation.x = -0.14; hips.add(flap);
    const flapT = box(0.13, 0.025, 0.035, accentSolid, { outline: 0.008 }); flapT.position.set(-0.15, -0.28, 0.125); hips.add(flapT);
    for (const s of [-1, 1]) { const pouch = box(0.07, 0.08, 0.06, dark, { outline: 0.01 }); pouch.position.set(s * 0.19, 0.03, 0.05); spine.add(pouch); }
    const pad = mk(new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), metal); pad.position.set(0.27, 0.57, 0); pad.rotation.z = -0.5; pad.scale.set(1.15, 0.9, 1.1); spine.add(pad);
    const padE = box(0.1, 0.012, 0.02, accentE, { outline: 0 }); padE.position.set(0.285, 0.6, 0.0); padE.rotation.z = -0.5; spine.add(padE);
  }

  // ---- Cabeza
  const headP = grp(0, 0.7, 0); spine.add(headP);
  const head = mk(new THREE.SphereGeometry(0.23, 24, 18), skin); head.scale.set(1, 1.04, 0.96); head.position.y = 0.1; headP.add(head);
  const faceDecal = new THREE.Mesh(new THREE.SphereGeometry(0.2318, 24, 18, Math.PI / 2 - 0.7, 1.4, Math.PI * 0.3, Math.PI * 0.42),
    new THREE.MeshBasicMaterial({ map: faceTex(spec), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, color: 0xe8e8ff }));
  faceDecal.renderOrder = 2; head.add(faceDecal);
  const neck = cap(0.045, 0.06, skin, { outline: 0 }); neck.position.y = -0.04; headP.add(neck);
  for (const s of [-1, 1]) { const ear = mk(new THREE.SphereGeometry(0.04, 8, 6), skin, { outline: 0.01 }); ear.scale.set(0.5, 1, 0.8); ear.position.set(s * 0.225, 0.08, -0.02); headP.add(ear); }

  // ---- Pelo (casquete texturizado + mechones con degradado a la punta)
  const capH = mk(new THREE.SphereGeometry(0.248, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hairCap, { outline: 0.018 }); capH.position.set(0, 0.105, -0.012); capH.rotation.x = -0.12; headP.add(capH);
  const hairChains = [];
  const tipMat = toonMat({ color: spec.hairTip, emissive: spec.hairTip, ei: 1.4, rim: spec.hairTip });
  if (!akira) {
    // flequillo largo barrido + mechones puntiagudos con puntas azules
    [[-0.15, 0.2], [-0.08, 0.24], [0, 0.26], [0.07, 0.22], [0.14, 0.18]].forEach(([x, l], i) => strand(headP, hairS, [x, 0.3, 0.17], [x * 2.2 + 0.1, -0.7, 0.5], l, 0.055, { bend: 0.3, sway: x > 0 ? 0.12 : -0.05, roll: i * 0.2 }));
    [[-0.12, 0.3], [-0.04, 0.34], [0.05, 0.3], [0.12, 0.28]].forEach(([x, l]) => strand(headP, hairS, [x, 0.33, -0.02], [x * 3, 0.75, -0.6], l, 0.06, { bend: -0.35 }));
    for (const s of [-1, 1]) { strand(headP, hairS, [s * 0.2, 0.22, 0.08], [s * 0.25, -1, 0.2], 0.32, 0.05, { bend: 0.15 }); strand(headP, hairS, [s * 0.14, 0.28, -0.12], [s * 0.7, -0.2, -1], 0.3, 0.055, { bend: 0.1 }); }
    for (const x of [-0.09, 0, 0.09]) strand(headP, hairS, [x, 0.22, -0.2], [x * 2, -0.5, -1], 0.34, 0.06, { bend: 0.2 });
    // diadema/auriculares luminosos
    const band = mk(new THREE.TorusGeometry(0.245, 0.014, 6, 24, Math.PI), accentSolid, { outline: 0 }); band.position.set(0, 0.1, 0); band.rotation.set(0, Math.PI / 2, 0); headP.add(band);
    for (const s of [-1, 1]) { const ph = mk(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), dark, { outline: 0.012 }); ph.rotation.z = Math.PI / 2; ph.position.set(s * 0.245, 0.08, -0.01); headP.add(ph); const pl = mk(new THREE.CylinderGeometry(0.035, 0.035, 0.055, 10), accentE, { outline: 0 }); pl.rotation.z = Math.PI / 2; pl.position.set(s * 0.25, 0.08, -0.01); headP.add(pl); }
    // bufanda técnica larga con colas dinámicas
    const scarf = mk(new THREE.TorusGeometry(0.12, 0.04, 8, 18), scarfM); scarf.rotation.x = Math.PI / 2; scarf.position.set(0, 0.57, 0); spine.add(scarf);
    for (let i = 0; i < 2; i++) {
      const p = grp(i === 0 ? 0.08 : -0.06, 0.6, -0.14); spine.add(p);
      const seg = box(0.09, 0.3, 0.025, scarfM); seg.position.y = -0.15; p.add(seg);
      const p2 = grp(0, -0.3, 0); p.add(p2); const seg2 = box(0.08, 0.26, 0.022, scarfM); seg2.position.y = -0.13; p2.add(seg2);
      hairChains.push({ node: p, k: 1.2 + i * 0.3, child: p2 });
    }
  } else {
    // flequillo plateado asimétrico con puntas rosas + mechones laterales largos
    [[-0.16, 0.26, -0.3], [-0.09, 0.3, -0.15], [-0.02, 0.28, 0], [0.06, 0.26, 0.12], [0.13, 0.22, 0.25]].forEach(([x, l, sw], i) => strand(headP, hairS, [x, 0.3, 0.17], [x * 1.6 - 0.1, -0.75, 0.45], l, 0.055, { bend: 0.28, sway: sw * 0.3, roll: i * 0.15 }));
    for (const s of [-1, 1]) { strand(headP, hairS, [s * 0.215, 0.22, 0.06], [s * 0.15, -1, 0.15], 0.5, 0.06, { bend: 0.1, sway: s * 0.05 }); strand(headP, hairS, [s * 0.2, 0.2, -0.06], [s * 0.3, -1, -0.15], 0.38, 0.055, { bend: -0.05 }); }
    // coleta alta de 3 segmentos (cadena con inercia)
    let parent = headP; let pos = [0, 0.27, -0.2];
    for (let i = 0; i < 3; i++) {
      const p = grp(pos[0], pos[1], pos[2]); parent.add(p);
      const m = i === 2 ? hairS : hairPlain; const sgm = strand(p, m, [0, 0, 0], [0, -1, 0], 0.34, 0.075 - i * 0.012, { bend: 0, flat: 0.8, outline: 0.016 }); sgm.material = m;
      hairChains.push({ node: p, k: 1 + i * 0.5, child: null }); parent = p; pos = [0, -0.32, 0];
    }
    const tie = mk(new THREE.TorusGeometry(0.06, 0.02, 6, 12), accentSolid, { outline: 0.008 }); tie.position.set(0, 0.26, -0.2); tie.rotation.x = Math.PI / 2; headP.add(tie);
    const visor = box(0.22, 0.03, 0.03, accentE, { outline: 0 }); visor.position.set(0, 0.255, 0.2); visor.rotation.x = -0.35; headP.add(visor);
    for (const s of [-1, 1]) { const ear = mk(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10), accentSolid, { outline: 0.008 }); ear.rotation.z = Math.PI / 2; ear.position.set(s * 0.245, 0.06, -0.01); headP.add(ear); const ant = box(0.01, 0.14, 0.01, accentE, { outline: 0 }); ant.position.set(s * 0.25, 0.15, -0.02); ant.rotation.z = -s * 0.12; headP.add(ant); }
    const ribbon = box(0.14, 0.05, 0.04, accentSolid); ribbon.position.set(0, 0.3, -0.16); headP.add(ribbon);
  }

  // ---- Brazos
  const mkArm = (s) => {
    const sh = grp(s * 0.26, 0.54, 0); spine.add(sh);
    const pad = mk(new THREE.SphereGeometry(0.08, 12, 10), akira ? cloth2 : cloth); sh.add(pad);
    const up = cap(0.048, 0.2, akira ? skin : cloth2); up.position.y = -0.18; sh.add(up);
    const cuffU = mk(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 10), accentSolid, { outline: 0.008 }); cuffU.position.y = -0.3; sh.add(cuffU);
    const el = grp(0, -0.34, 0); sh.add(el);
    const fore = cap(0.044, 0.18, skin); fore.position.y = -0.15; el.add(fore);
    const hand = grp(0, -0.32, 0); el.add(hand);
    const palm = mk(new THREE.SphereGeometry(0.05, 10, 8), skin); hand.add(palm);
    for (let i = -1; i <= 1; i++) { const f = cap(0.012, 0.05, skin, { outline: 0.006 }); f.position.set(i * 0.022, -0.05, 0.015); hand.add(f); }
    return { sh, el, hand, fore, up, palm };
  };
  const L = mkArm(-1), R = mkArm(1);
  if (!akira) { // guante cibernético izquierdo con circuitos luminosos
    const g = box(0.13, 0.22, 0.13, dark); g.position.y = -0.12; L.el.add(g);
    for (let i = 0; i < 3; i++) { const c = box(0.135, 0.012, 0.135, accentE, { outline: 0 }); c.position.y = -0.05 - i * 0.055; L.el.add(c); }
    const core = mk(new THREE.SphereGeometry(0.04, 10, 8), accentSolid, { outline: 0 }); core.position.set(0, -0.12, 0.075); L.el.add(core);
    L.fore.visible = false; L.palm.material = dark;
    const tl = box(0.1, 0.12, 0.1, dark); tl.position.y = -0.33; L.el.add(tl);
    const sleeveR = mk(new THREE.CylinderGeometry(0.06, 0.055, 0.2, 10), cloth2, { outline: 0.012 }); sleeveR.position.y = -0.1; R.el.add(sleeveR);
  } else { // mangas separadas + implantes en antebrazos
    for (const A of [L, R]) {
      const gl = mk(new THREE.CylinderGeometry(0.068, 0.055, 0.2, 10), cloth2, { outline: 0.012 }); gl.position.y = -0.1; A.el.add(gl);
      const st = box(0.016, 0.16, 0.016, accentE, { outline: 0 }); st.position.set(0, -0.1, 0.065); A.el.add(st);
    }
    for (const s of [-1, 1]) { const im = box(0.012, 0.1, 0.012, accentE, { outline: 0 }); im.position.set(s * 0.05, 0.64, 0.1); im.rotation.z = s * 0.2; spine.add(im); }
    const coll = mk(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 12, 1, true), cloth2, { outline: 0.01 }); coll.material.side = THREE.DoubleSide; coll.position.set(0, 0.6, 0); spine.add(coll);
  }

  // ---- Piernas
  const mkLeg = (s) => {
    const hp = grp(s * 0.105, -0.04, 0); hips.add(hp);
    const th = cap(0.07, 0.26, akira ? skin : dark); th.position.y = -0.24; hp.add(th);
    const kn = grp(0, -0.48, 0); hp.add(kn);
    const sh = cap(0.058, 0.28, akira ? dark : cloth2); sh.position.y = -0.22; kn.add(sh);
    const cuff = mk(new THREE.CylinderGeometry(0.085, 0.07, 0.1, 10), akira ? cloth2 : metal, { outline: 0.012 }); cuff.position.y = -0.38; kn.add(cuff);
    const boot = box(0.13, 0.1, 0.25, akira ? cloth2 : dark); boot.position.set(0, -0.5, 0.05); kn.add(boot);
    const toe = mk(new THREE.SphereGeometry(0.065, 10, 8), akira ? cloth2 : dark, { outline: 0.012 }); toe.scale.set(1, 0.7, 1.1); toe.position.set(0, -0.51, 0.15); kn.add(toe);
    const sole = box(0.145, 0.03, 0.29, accentE, { outline: 0 }); sole.position.set(0, -0.555, 0.06); kn.add(sole);
    if (!akira) { const guard = mk(new THREE.SphereGeometry(0.07, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), metal, { outline: 0.01 }); guard.rotation.x = Math.PI / 2; guard.position.set(0, -0.02, 0.05); kn.add(guard); }
    else { const gart = mk(new THREE.TorusGeometry(0.075, 0.012, 5, 14), accentSolid, { outline: 0 }); gart.rotation.x = Math.PI / 2; gart.position.y = -0.14; hp.add(gart); }
    return { hp, kn };
  };
  const LL = mkLeg(-1), RL = mkLeg(1);

  headP.scale.setScalar(0.95);
  root.traverse((o) => { if (o.isMesh && !o.userData.isOutline && o !== faceDecal) o.castShadow = true; });
  return { root, body, hips, spine, head: headP, L, R, LL, RL, hairChains, mount: R.hand };
}

/** Datos visuales de cada protagonista. */
export const MODEL_SPECS = {
  kai: { kind: 'kai', skin: 0xffd3b6, hair: 0x161b3a, hairTip: 0x35d8ff, cloth: 0x1b2a4e, cloth2: 0x24365e, dark: 0x0f1424, accent: 0x35d8ff, eye: 0x39d9ff, rim: 0x3ad2ff, tint: { hair: 0x1d2a66, hairTip: 0x35d8ff, tipFrom: 0.6, mats: { huku: 0x3a4f8c } } },
  akira: { kind: 'akira', skin: 0xffe3d5, hair: 0xe9eeff, hairTip: 0xff4fa8, cloth: 0x2a1a45, cloth2: 0xf1e6ff, dark: 0x1b1030, accent: 0xff4fa8, eye: 0xff63b6, rim: 0xff6fc0, tint: { hair: 0xdfe6ff, hairTip: 0xff4fa8, tipFrom: 0.62, mats: { tops: 0x4a2f7a } } },
};

const sm = (x) => x * x * (3 - 2 * x);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Animador procedural: mezcla poses objetivo con amortiguación exponencial. */
export class CharacterAnimator {
  constructor(rig) {
    this.rig = rig; this.t = Math.random() * 10; this.cur = {}; this.flip = 0; this.flipping = false;
    this.state = { loco: 'idle', speed: 0, action: null, actionT: 0, combo: 0, pitch: 0, vel: new THREE.Vector3(), yaw: 0 };
  }
  triggerFlip() { this.flip = 0.0001; this.flipping = true; }
  _pose() {
    const s = this.state, t = this.t, sp = s.speed;
    const P = { hipY: 0.95, spX: 0, spY: 0, spZ: 0, hdX: 0, hdY: 0, shLx: 0.05, shLz: 0.1, elL: -0.2, shRx: 0.05, shRz: -0.1, elR: -0.2,
      lgLx: 0, lgLz: 0.03, knL: 0.05, lgRx: 0, lgRz: -0.03, knR: 0.05, bodyX: 0 };
    switch (s.loco) {
      case 'idle': { const b = Math.sin(t * 2.2); P.hipY += b * 0.006; P.spX = 0.02 + b * 0.015; P.shLx += b * 0.05; P.shRx -= b * 0.05; P.elL = -0.3; P.elR = -0.3; P.hdX = -b * 0.02; break; }
      case 'run': {
        const ph = t * (7 + sp * 0.55), a = clamp(sp / 6, 0.35, 1.25), sn = Math.sin(ph), cs = Math.cos(ph);
        P.lgLx = -sn * 0.9 * a; P.lgRx = sn * 0.9 * a; P.knL = Math.max(0, Math.sin(ph + 1.9)) * 1.25 * a; P.knR = Math.max(0, Math.sin(ph + 1.9 + Math.PI)) * 1.25 * a;
        P.shLx = sn * 0.85 * a; P.shRx = -sn * 0.85 * a; P.elL = -0.9 - Math.max(0, sn) * 0.5; P.elR = -0.9 - Math.max(0, -sn) * 0.5;
        P.spX = 0.14 + a * 0.12; P.spY = cs * 0.14 * a; P.hipY = 0.95 - 0.05 + Math.abs(cs) * 0.06 * a; P.hdX = -0.12; P.shLz = 0.18; P.shRz = -0.18; break;
      }
      case 'jump': P.lgLx = -0.7; P.knL = 1.1; P.lgRx = 0.3; P.knR = 0.4; P.shLx = -1.0; P.shRx = -0.7; P.shLz = 0.7; P.shRz = -0.7; P.elL = -0.6; P.elR = -0.6; P.spX = 0.05; break;
      case 'fall': P.lgLx = -0.25; P.lgRx = 0.2; P.knL = 0.5; P.knR = 0.7; P.shLx = -0.4; P.shRx = -0.4; P.shLz = 1.0; P.shRz = -1.0; P.elL = -0.3; P.elR = -0.3; P.hdX = -0.15; break;
      case 'dash': P.spX = 0.95; P.hdX = -0.7; P.hipY = 0.8; P.shLx = 1.2; P.shRx = 1.2; P.shLz = 0.25; P.shRz = -0.25; P.elL = -0.2; P.elR = -0.2; P.lgLx = 0.55; P.lgRx = -0.3; P.knL = 0.9; P.knR = 0.2; break;
      case 'slide': P.hipY = 0.46; P.spX = -0.55; P.hdX = 0.35; P.lgLx = -1.45; P.knL = 0.05; P.lgRx = -0.5; P.knR = 1.9; P.shLx = 0.9; P.shRx = 0.5; P.shLz = 0.6; P.shRz = -0.6; break;
      case 'climb': {
        const ph = t * 7, sn = Math.sin(ph);
        P.shLx = -2.7 + sn * 0.5; P.shRx = -2.7 - sn * 0.5; P.elL = -0.3; P.elR = -0.3; P.shLz = 0.25; P.shRz = -0.25;
        P.lgLx = -0.9 - sn * 0.5; P.lgRx = -0.9 + sn * 0.5; P.knL = 1.0; P.knR = 1.0; P.spX = 0.05; P.hdX = -0.3; break;
      }
      case 'stun': P.spX = 0.3; P.hdX = 0.3; P.shLx = 0.3; P.shRx = 0.3; P.elL = -0.8; P.elR = -0.8; P.hipY = 0.88; break;
    }
    const at = s.actionT;
    switch (s.action) {
      case 'shoot': P.shRx = -1.5 - s.pitch; P.shRz = -0.05; P.elR = -0.08; P.shLx = -1.25 - s.pitch * 0.6; P.shLz = -0.35; P.elL = -1.0; P.spX = 0.1 - s.pitch * 0.15; P.spY = -0.12; P.hdX = -0.05 + s.pitch * 0.3; break;
      case 'melee': {
        const p = clamp(at, 0, 1), wind = sm(clamp(p / 0.32, 0, 1)), strike = sm(clamp((p - 0.28) / 0.22, 0, 1)), rec = sm(clamp((p - 0.6) / 0.4, 0, 1));
        const k = s.combo % 3, amt = strike * (1 - rec);
        if (k === 0) { P.shRx = -0.4 - 1.0 * amt; P.shRz = -0.4 + wind * -0.5 + strike * 1.2; P.elR = -0.4; P.spY = 0.9 * wind * (1 - strike) - 0.8 * amt; P.shLx = -0.6; P.shLz = 0.3; P.lgLx = -0.5 * amt; P.lgRx = 0.4 * amt; P.knR = 0.4; }
        else if (k === 1) { P.shRx = -1.3 * amt - 0.3; P.shRz = 0.5 - wind * 0.4; P.elR = -0.3; P.spY = -0.9 * wind * (1 - strike) + 0.9 * amt; P.shLx = -1.0 * wind; P.lgLx = 0.5 * amt; P.lgRx = -0.4 * amt; }
        else { P.shRx = -3.0 * wind * (1 - strike) - 0.2 - 1.2 * amt; P.shRz = -0.1; P.elR = -0.2; P.spX = -0.3 * wind * (1 - strike) + 0.6 * amt; P.shLx = -2.4 * wind * (1 - strike) - 0.3; P.hipY -= 0.12 * amt; P.lgLx = -0.8 * amt; P.knL = 0.4 * amt; P.lgRx = 0.6 * amt; }
        P.shRx *= 1; break;
      }
      case 'cast': P.shLx = P.shRx = -2.3 + Math.sin(t * 22) * 0.04; P.shLz = 0.55; P.shRz = -0.55; P.elL = P.elR = -0.35; P.hdX = -0.35; P.spX = -0.12; break;
      case 'block': P.shLx = -1.15; P.shRx = -1.15; P.elL = -2.0; P.elR = -2.0; P.shLz = -0.35; P.shRz = 0.35; P.spX = 0.2; P.hdX = 0.1; P.hipY -= 0.04; break;
      case 'hurt': P.spX = -0.55; P.hdX = -0.4; P.shLx = 0.6; P.shRx = 0.6; P.elL = -0.9; P.elR = -0.9; break;
      case 'ult': P.shLz = 1.45; P.shRz = -1.45; P.shLx = -0.25; P.shRx = -0.25; P.elL = -0.1; P.elR = -0.1; P.hdX = -0.5; P.spX = -0.15; P.hipY += 0.18; P.lgLz = 0.2; P.lgRz = -0.2; break;
      case 'point': P.shRx = -1.55; P.elR = -0.05; P.shLx = -0.3; P.shLz = 0.3; break;
      case 'wave': P.shRx = -2.6 + Math.sin(t * 9) * 0.25; P.shRz = -0.5; P.elR = -0.9 + Math.sin(t * 9) * 0.3; break;
    }
    return P;
  }
  update(dt) {
    this.t += dt; const r = this.rig, s = this.state;
    const P = this._pose();
    const fast = s.action === 'melee' || s.action === 'hurt' ? 34 : 20;
    const k = 1 - Math.exp(-dt * fast);
    for (const key in P) { this.cur[key] = this.cur[key] === undefined ? P[key] : this.cur[key] + (P[key] - this.cur[key]) * k; }
    const c = this.cur;
    r.hips.position.y = c.hipY; r.spine.rotation.set(c.spX, c.spY, c.spZ); r.head.rotation.set(c.hdX, c.hdY, 0);
    r.L.sh.rotation.set(c.shLx, 0, c.shLz); r.L.el.rotation.x = c.elL; r.R.sh.rotation.set(c.shRx, 0, c.shRz); r.R.el.rotation.x = c.elR;
    r.LL.hp.rotation.set(c.lgLx, 0, c.lgLz); r.LL.kn.rotation.x = c.knL; r.RL.hp.rotation.set(c.lgRx, 0, c.lgRz); r.RL.kn.rotation.x = c.knR;
    // Voltereta del doble salto
    if (this.flipping) { this.flip += dt / 0.42; r.body.rotation.x = -this.flip * Math.PI * 2; r.body.position.y = Math.sin(Math.min(1, this.flip) * Math.PI) * 0.1; if (this.flip >= 1) { this.flipping = false; r.body.rotation.x = 0; r.body.position.y = 0; } }
    // Movimiento secundario (pelo, bufanda) según velocidad local
    const v = s.vel, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
    const vf = v.x * sy + v.z * cy, vl = v.x * cy - v.z * sy;
    for (const ch of r.hairChains) {
      const tx = clamp(vf * 0.07 + v.y * -0.03, -0.9, 1.2) * ch.k + Math.sin(this.t * 3 + ch.k * 2) * 0.05 + 0.08;
      const tz = clamp(-vl * 0.06, -0.6, 0.6) * ch.k;
      const kk = 1 - Math.exp(-dt * 7);
      ch.node.rotation.x += (tx - ch.node.rotation.x) * kk; ch.node.rotation.z += (tz - ch.node.rotation.z) * kk;
      if (ch.child) ch.child.rotation.x += (tx * 0.6 - ch.child.rotation.x) * kk;
    }
    r.root.updateMatrixWorld(true); if (r.vrmSync) r.vrmSync(dt);
  }
}
