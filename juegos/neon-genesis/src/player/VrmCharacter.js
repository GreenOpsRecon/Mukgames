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
    blinkT -= dt; if (blinkT <= 0) { blinkV = 1; blinkT = 2.2 + Math.random() * 3.5; } blinkV = Math.max(0, blinkV - dt * 7);
    vrm.expressionManager?.setValue('blink', Math.sin(Math.min(1, blinkV) * Math.PI));
    vrm.update(Math.min(dt, 0.05));
  };
  return rig;
}
