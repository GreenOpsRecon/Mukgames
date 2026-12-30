// Cel shading: MeshToonMaterial + rim light inyectado + contornos por casco invertido.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

let _grad = null;
export function toonGradient() {
  if (_grad) return _grad;
  const data = new Uint8Array([70, 140, 205, 255]);
  _grad = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  _grad.minFilter = _grad.magFilter = THREE.NearestFilter;
  _grad.generateMipmaps = false;
  _grad.needsUpdate = true;
  return _grad;
}

/** Material toon con rim light. Colores en hex. */
export function toonMat(o = {}) {
  const m = new THREE.MeshToonMaterial({
    color: o.color ?? 0xffffff,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.ei ?? 1,
    gradientMap: toonGradient(),
    map: o.map || null,
    emissiveMap: o.emissiveMap || null,
    transparent: !!o.transparent,
    opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide,
    fog: o.fog ?? true,
  });
  const rim = new THREE.Color(o.rim ?? 0x6fd8ff);
  const rimS = o.rimStrength ?? 0.55;
  m.userData.base = { emissive: m.emissive.clone(), ei: m.emissiveIntensity };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = { value: rim };
    sh.uniforms.rimStrength = { value: rimS };
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform vec3 rimColor; uniform float rimStrength;\nvoid main() {')
      .replace('#include <opaque_fragment>',
        `float rimF = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.6);
         outgoingLight += rimColor * rimF * rimStrength;
         #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'toonrim';
  return m;
}

/** Material emisivo "neón" (HDR para que el bloom lo capte). */
export function neonMat(color, intensity = 2.2) {
  const c = new THREE.Color(color).multiplyScalar(intensity);
  return new THREE.MeshBasicMaterial({ color: c, toneMapped: true });
}

const _outlineMats = new Map();
function outlineMat(th, color) {
  const key = th + '_' + color;
  if (_outlineMats.has(key)) return _outlineMats.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: { th: { value: th }, col: { value: new THREE.Color(color) } },
    vertexShader: `uniform float th; void main(){ vec3 p = position + normalize(normal)*th; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
    fragmentShader: `uniform vec3 col; void main(){ gl_FragColor = vec4(col,1.0); }`,
    side: THREE.BackSide, fog: false,
  });
  _outlineMats.set(key, m);
  return m;
}
const _outGeo = new WeakMap();
function smoothGeo(g) {
  if (_outGeo.has(g)) return _outGeo.get(g);
  const c = g.clone(); c.deleteAttribute('uv'); c.deleteAttribute('normal');
  const merged = mergeVertices(c, 1e-4); merged.computeVertexNormals();
  _outGeo.set(g, merged); return merged;
}
/** Añade contorno de tinta al mesh (se ignora en geometrías ya muy pequeñas). */
export function addOutline(mesh, th = 0.025, color = 0x0b0518) {
  const o = new THREE.Mesh(smoothGeo(mesh.geometry), outlineMat(th, color));
  o.userData.isOutline = true; o.renderOrder = -1;
  mesh.add(o);
  return mesh;
}
/** Crea mesh toon con contorno opcional. */
export function mk(geo, mat, { outline = 0.025, cast = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  if (outline) addOutline(m, outline);
  return m;
}
/** Clona materiales de un grupo para poder hacer flash por entidad. */
export function cloneMaterials(root) {
  const seen = new Map();
  root.traverse((o) => {
    if (o.isMesh && !o.userData.isOutline && o.material) {
      if (!seen.has(o.material)) {
        const c = o.material.clone();
        c.userData.base = o.material.userData.base ? { emissive: o.material.userData.base.emissive.clone(), ei: o.material.userData.base.ei } : null;
        c.onBeforeCompile = o.material.onBeforeCompile; c.customProgramCacheKey = o.material.customProgramCacheKey;
        seen.set(o.material, c);
      }
      o.material = seen.get(o.material);
    }
  });
}
const _white = new THREE.Color(1, 1, 1);
/** Flash emisivo (daño/telegrafía). amount 0..1 */
export function flash(root, amount, color = _white) {
  root.traverse((o) => {
    const m = o.material;
    if (!o.isMesh || o.userData.isOutline || !m?.userData?.base) return;
    m.emissive.copy(m.userData.base.emissive).lerp(color, amount);
    m.emissiveIntensity = m.userData.base.ei + amount * 1.6;
  });
}
