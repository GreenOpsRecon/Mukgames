// Personajes anime profesionales: modelos VRM (glTF rigged, MToon cel-shading, spring bones) cargados con @pixiv/three-vrm (MIT).
// Modelos: Seed-san (VirtualCast, VRM Public License 1.0) → KAI; VRM1_Constraint_Twist_Sample (pixiv, VRM License 1.0) → AKIRA.
// El animador procedural existente sigue siendo el "esqueleto lógico": cada frame se vuelcan sus rotaciones a los huesos VRM.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { VRMLoaderPlugin } from '@pixiv/three-vrm';

const SOURCES = {
  kai: { url: 'assets/models/kai_seedsan.vrm', copies: 3 },     // jugador + Dex + Abuelo Tomo
  akira: { url: 'assets/models/akira_twist.vrm', copies: 2 },   // jugadora + Mira
};
const pool = { kai: [], akira: [] };
const Z = new THREE.Vector3(0, 0, 1);
const ARM_DOWN = 1.28;

export async function preloadVrm(progress = () => {}) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); loader.register((p) => new VRMLoaderPlugin(p));
  let done = 0; const total = Object.values(SOURCES).reduce((a, s) => a + s.copies, 0);
  for (const [kind, src] of Object.entries(SOURCES)) {
    let buf;
    try { buf = await (await fetch(src.url)).arrayBuffer(); } catch (e) { console.warn('VRM no disponible, se usa el modelo procedural', kind, e); continue; }
    for (let i = 0; i < src.copies; i++) {
      try { const gltf = await loader.parseAsync(buf.slice(0), './assets/models/'); pool[kind].push(gltf.userData.vrm); }
      catch (e) { console.warn('Fallo al cargar VRM', kind, e); }
      progress(++done / total);
    }
  }
}
export const takeVrm = (kind) => pool[kind]?.shift() || null;

const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3();

/** Recolorea materiales según el personaje (tinte del cuerpo, pelo y ropa). */
function stylize(vrm, spec, tint) {
  const hairTex = (mat) => {
    const img = mat.map?.image; if (!img || !tint?.hair) return;
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), px = d.data, base = new THREE.Color(tint.hair), tip = new THREE.Color(tint.hairTip), col = new THREE.Color();
    for (let i = 0; i < px.length; i += 4) {
      const y = Math.floor(i / 4 / c.width) / c.height, L = (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255;
      col.copy(base).multiplyScalar(0.35 + L * 1.5); if (tint.tipFrom !== undefined && y > tint.tipFrom) col.lerp(tip, Math.min(1, (y - tint.tipFrom) / (1 - tint.tipFrom) * 1.6));
      px[i] = Math.min(255, col.r * 255); px[i + 1] = Math.min(255, col.g * 255); px[i + 2] = Math.min(255, col.b * 255);
    }
    g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; mat.map = t; mat.needsUpdate = true;
  };
  vrm.scene.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false;
    for (const m of [].concat(o.material)) {
      const n = (m.name || '').toLowerCase();
      if (tint?.hair && n.includes('hair') && m.map && !m.userData._hairDone) { m.userData._hairDone = true; hairTex(m); }
      for (const [key, hex] of Object.entries(tint?.mats || {})) if (n.includes(key)) { if (m.color) m.color.set(hex); if (m.shadeColorFactor) m.shadeColorFactor.set(hex).multiplyScalar(0.55); }
      if (m.parametricRimColorFactor) { m.parametricRimColorFactor.set(spec.rim); m.parametricRimFresnelPowerFactor = 3; m.rimLightingMixFactor = 0.5; }
    }
  });
}

/** Acopla un VRM al rig procedural: oculta las primitivas y vuelca las poses a los huesos. */
export function attachVrm(rig, vrm, spec, tint) {
  stylize(vrm, spec, tint);
  rig.root.traverse((o) => { if (o.isMesh) o.visible = false; });
  rig.body.add(vrm.scene);
  const hum = vrm.humanoid, N = (n) => hum.getNormalizedBoneNode(n);
  vrm.scene.updateMatrixWorld(true);
  const hips = N('hips'); const hipRest = hips.position.y; const hipW = hips.getWorldPosition(tmpV).y;
  const s = 0.95 / hipW; vrm.scene.scale.setScalar(s);
  const restPos = hips.position.clone();
  const sides = [{ v: 'left', r: rig.R, c: -ARM_DOWN }, { v: 'right', r: rig.L, c: ARM_DOWN }].map((o) => ({ ...o, C: new THREE.Quaternion().setFromAxisAngle(Z, o.c), Ci: new THREE.Quaternion().setFromAxisAngle(Z, -o.c) }));
  const legs = [{ v: 'left', r: rig.RL }, { v: 'right', r: rig.LL }];
  const spineB = [N('spine'), N('chest'), N('upperChest')].filter(Boolean), neck = N('neck'), headB = N('head');
  const sw = [0.4, 0.35, 0.25].slice(0, spineB.length); const swSum = sw.reduce((a, b) => a + b, 0);
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  const partial = (rot, k) => { e.set(rot.x * k, rot.y * k, rot.z * k); return q.setFromEuler(e); };
  // montura de arma en la mano (marco equivalente al del rig procedural)
  const handB = N(sides[0].v + 'Hand'); const mount = new THREE.Group(); mount.quaternion.copy(sides[0].Ci); mount.scale.setScalar(1 / s); mount.position.set(0.0, -0.02, 0); handB.add(mount); rig.mount = mount;

  // ---------- IK de apuntado: brazo del arma alineado con la mira y mano de apoyo en el guardamanos ----------
  const ik = rig.aimIK = { mode: 'none', slash: { c: 0, p: 0 }, target: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, 1), wR: 0, wL: 0, twoHand: false };
  const W = sides[0], Sp = sides[1];
  const uR = N(W.v + 'UpperArm'), lR = N(W.v + 'LowerArm'), hR = N(W.v + 'Hand'), uL = N(Sp.v + 'UpperArm'), lL = N(Sp.v + 'LowerArm'), hL = N(Sp.v + 'Hand'), chestB = N('chest') || N('spine');
  const UP = new THREE.Vector3(0, 1, 0), pw = new THREE.Quaternion(), qd = new THREE.Quaternion(), restW = new THREE.Vector3(), mtx = new THREE.Matrix4();
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), SW = new THREE.Vector3(), CH = new THREE.Vector3(), D = new THREE.Vector3(), Tw = new THREE.Vector3(), E = new THREE.Vector3(), pole = new THREE.Vector3();
  const pose = { uR: new THREE.Quaternion(), lR: new THREE.Quaternion(), hR: new THREE.Quaternion(), uL: new THREE.Quaternion(), lL: new THREE.Quaternion(), hL: new THREE.Quaternion() };
  const pointBone = (bone, restLocal, desired) => { bone.quaternion.identity(); bone.parent.updateWorldMatrix(true, false); bone.parent.getWorldQuaternion(pw); restW.copy(restLocal).applyQuaternion(pw); qd.setFromUnitVectors(restW, desired); bone.quaternion.copy(pw).invert().multiply(qd).multiply(pw); bone.updateWorldMatrix(false, true); };
  const dirU = (lo) => lo.position.clone().normalize();
  const solveArm = (upper, lower, hand, target, poleDir, handRestDir) => {
    upper.getWorldPosition(SW); lower.getWorldPosition(v1); hand.getWorldPosition(v2);
    const L1 = SW.distanceTo(v1), L2 = v1.distanceTo(v2); v3.copy(target).sub(SW); let d = v3.length(); const dir = v3.divideScalar(Math.max(d, 1e-5));
    d = Math.min(Math.max(d, Math.abs(L1 - L2) + 0.02), (L1 + L2) * 0.985); const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    pole.copy(poleDir).addScaledVector(dir, -poleDir.dot(dir)).normalize(); E.copy(SW).addScaledVector(dir, a).addScaledVector(pole, h);
    const T2 = SW.clone().addScaledVector(dir, d);
    pointBone(upper, dirU(lower), v1.copy(E).sub(SW).normalize()); pointBone(lower, dirU(hand), v2.copy(T2).sub(E).normalize());
    return { T2, dir };
  };
  const applyAimIK = (dt) => {
    const mode = ik.mode, active = mode !== 'none';
    ik.wR += ((active ? 1 : 0) - ik.wR) * (1 - Math.exp(-dt * 16)); ik.wL += ((active && ik.twoHand ? 1 : 0) - ik.wL) * (1 - Math.exp(-dt * 16));
    if (ik.wR < 0.02 && ik.wL < 0.02) return;
    vrm.scene.updateMatrixWorld(true);
    pose.uR.copy(uR.quaternion); pose.lR.copy(lR.quaternion); pose.hR.copy(hR.quaternion); pose.uL.copy(uL.quaternion); pose.lL.copy(lL.quaternion); pose.hL.copy(hL.quaternion);
    const wm = rig.weaponModel, bodyF = new THREE.Vector3(0, 0, 1).applyQuaternion(rig.root.getWorldQuaternion(qd)).setY(0).normalize();
    // dirección del cañón: hacia la mira (si está lejos), o hacia delante/abajo en reposo
    uR.getWorldPosition(SW); (chestB || uR).getWorldPosition(CH);
    if (mode === 'aim') { D.copy(ik.target).sub(wm ? wm.getWorldPosition(v1) : SW); if (D.lengthSq() < 6 || D.normalize().dot(ik.fwd) < 0.2) D.copy(ik.fwd); D.normalize(); }
    else if (mode === 'ready') D.copy(bodyF).addScaledVector(UP, -0.3).normalize();
    else if (mode === 'slash') {
      const { c, p } = ik.slash, ez = (x) => x * x * (3 - 2 * x), sw = ez(Math.min(1, Math.max(0, (p - 0.14) / 0.34))), rel = ez(Math.min(1, Math.max(0, (p - 0.66) / 0.34))), k = sw * (1 - rel);
      let yawA, pitchA; const rest = { y: 0, p: 0.45 };
      if (c === 0) { yawA = -1.25 + 2.5 * sw; pitchA = -0.1 + 0.2 * (1 - sw) * 0 ; }
      else if (c === 1) { yawA = 1.25 - 2.5 * sw; pitchA = -0.3; }
      else { yawA = 0; pitchA = 1.35 - 2.1 * sw; }
      yawA = yawA * (1 - rel) + rest.y * rel; pitchA = pitchA * (1 - rel) + rest.p * rel; void k;
      D.copy(bodyF).applyAxisAngle(UP, yawA); const hz = D.clone(); D.multiplyScalar(Math.cos(pitchA)).addScaledVector(UP, Math.sin(pitchA)); void hz; D.normalize();
    }
    else D.copy(bodyF).addScaledVector(UP, 0.55).normalize();
    const sideIn = CH.clone().sub(SW).setY(0).normalize(), Fh = D.clone().setY(0).normalize();
    if (mode === 'aim') Tw.copy(SW).addScaledVector(Fh, 0.46).addScaledVector(sideIn, 0.12).addScaledVector(UP, -0.1 + D.y * 0.22);
    else if (mode === 'slash') Tw.copy(SW).addScaledVector(D, 0.46).addScaledVector(sideIn, 0.04).addScaledVector(UP, -0.02);
    else if (mode === 'ready') Tw.copy(SW).addScaledVector(Fh, 0.32).addScaledVector(sideIn, 0.08).addScaledVector(UP, -0.3);
    else Tw.copy(SW).addScaledVector(Fh, 0.3).addScaledVector(sideIn, -0.06).addScaledVector(UP, -0.22);
    const pl = new THREE.Vector3().copy(UP).multiplyScalar(-1).addScaledVector(sideIn, -0.55).addScaledVector(Fh, -0.25);
    const { T2 } = solveArm(uR, lR, hR, Tw, pl);
    // orientación de la mano: eje del cañón = -Y de la montura; arriba del arma = +Z de la montura
    const Zm = UP.clone().addScaledVector(D, -UP.dot(D)).normalize(), Ym = D.clone().negate(), Xm = new THREE.Vector3().crossVectors(Ym, Zm);
    const qm = new THREE.Quaternion().setFromRotationMatrix(mtx.makeBasis(Xm, Ym, Zm)), lw = new THREE.Quaternion();
    lR.getWorldQuaternion(lw); const hw = qm.multiply(mount.quaternion.clone().invert()); hR.quaternion.copy(lw.invert().multiply(hw)); hR.updateWorldMatrix(false, true);
    if (ik.twoHand && ik.wL > 0.02) {
      const gp = wm?.userData?.grip2; if (gp) {
        gp.getWorldPosition(v1); const sL = new THREE.Vector3(); uL.getWorldPosition(sL); const outL = sL.clone().sub(CH).setY(0).normalize();
        const pl2 = new THREE.Vector3().copy(UP).multiplyScalar(-1).addScaledVector(outL, 0.7).addScaledVector(Fh, -0.2);
        solveArm(uL, lL, hL, v1.clone(), pl2); const hdir = dirU(hL.children[0] || lL); 
        pointBone(hL, new THREE.Vector3().copy(hL.position).normalize(), D.clone());
      }
    }
    const eR = ik.wR > 0.96 ? 1 : ik.wR, eL = ik.wL > 0.96 ? 1 : ik.wL;
    { const t = uR.quaternion.clone(); uR.quaternion.copy(pose.uR).slerp(t, eR); } { const t = lR.quaternion.clone(); lR.quaternion.copy(pose.lR).slerp(t, eR); } { const t = hR.quaternion.clone(); hR.quaternion.copy(pose.hR).slerp(t, eR); }
    { const t = uL.quaternion.clone(); uL.quaternion.copy(pose.uL).slerp(t, eL); } { const t = lL.quaternion.clone(); lL.quaternion.copy(pose.lL).slerp(t, eL); } { const t = hL.quaternion.clone(); hL.quaternion.copy(pose.hL).slerp(t, eL); }
  };
  // expresiones: parpadeo automático
  let blinkT = 2 + Math.random() * 3, blinkV = 0;
  rig.vrm = vrm;
  rig.vrmSync = (dt) => {
    hips.position.set(restPos.x, restPos.y + (rig.hips.position.y - 0.95) / s, restPos.z);
    spineB.forEach((b, i) => b.quaternion.copy(partial(rig.spine.rotation, sw[i] / swSum)));
    if (neck) { neck.quaternion.copy(partial(rig.head.rotation, 0.35)); headB.quaternion.copy(partial(rig.head.rotation, 0.65)); } else headB.quaternion.copy(partial(rig.head.rotation, 1));
    for (const a of sides) {
      N(a.v + 'UpperArm').quaternion.copy(a.r.sh.quaternion).multiply(a.C);
      N(a.v + 'LowerArm').quaternion.copy(a.Ci).multiply(a.r.el.quaternion).multiply(a.C);
    }
    for (const l of legs) {
      N(l.v + 'UpperLeg').quaternion.copy(l.r.hp.quaternion); N(l.v + 'LowerLeg').quaternion.copy(l.r.kn.quaternion);
      const f = N(l.v + 'Foot'); if (f) f.quaternion.copy(partial({ x: -(l.r.hp.rotation.x + l.r.kn.rotation.x) * 0.4 + 0, y: 0, z: 0 }, 1));
    }
    applyAimIK(dt);
    blinkT -= dt; if (blinkT <= 0) { blinkV = 1; blinkT = 2.2 + Math.random() * 3.5; } blinkV = Math.max(0, blinkV - dt * 7);
    vrm.expressionManager?.setValue('blink', Math.sin(Math.min(1, blinkV) * Math.PI));
    vrm.update(Math.min(dt, 0.05));
  };
  return rig;
}
