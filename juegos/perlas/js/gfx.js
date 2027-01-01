/* Renderizador, carga de recursos y materiales compartidos (cáusticas). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export { THREE };

export const uni = { time:{value:0}, caustic:{value:new THREE.Color(0x9fe8ff)} };

/* Añade a un material los reflejos ondulantes de la superficie */
export function caustics(mat, strength = .5, sway = 0) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = uni.time; sh.uniforms.uCau = uni.caustic;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vWp;')
      .replace('#include <project_vertex>', `
        vec4 wp = vec4(transformed,1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        wp = modelMatrix * wp;
        ${sway ? `float h = max(0.0, position.y); wp.x += sin(uTime*1.3 + wp.z*.7 + h*1.2)*h*h*${sway.toFixed(3)}; wp.z += cos(uTime*1.1 + wp.x*.6 + h)*h*h*${(sway*.6).toFixed(3)};` : ''}
        vWp = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform vec3 uCau; varying vec3 vWp;
        float cau(vec2 p){ float t=uTime*.6; vec2 i=p; float c=1.0;
          for(int n=0;n<3;n++){ float tt=t*(1.0-(3.5/float(n+1)));
            i=p+vec2(cos(tt-i.x)+sin(tt+i.y), sin(tt-i.y)+cos(tt+i.x));
            c+=1.0/length(vec2(p.x/(sin(i.x+tt)/.005),p.y/(cos(i.y+tt)/.005))); }
          c/=3.0; c=1.17-pow(c,1.4); return pow(abs(c),8.0); }`)
      .replace('#include <opaque_fragment>', `
        outgoingLight += uCau * min(cau(mod(vWp.xz*1.1, 6.2831853)-250.0),1.0) * ${strength.toFixed(3)} * (diffuseColor.rgb+.25);
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'cau' + strength + '_' + sway;
  return mat;
}

const gltf = new GLTFLoader(), tex = new THREE.TextureLoader();
export const assets = {};
export async function loadAssets(onProgress) {
  const models = { hand_l:'hand_l.glb', hand_r:'hand_r.glb', fish1:'fish1.glb', fish2:'fish2.glb', fish3:'fish3.glb', shark:'shark.glb', whale:'whale.glb', dolphin:'dolphin.glb', manta:'manta.glb' };
  for (const n of ['wooden_bucket_01','wicker_basket_01','treasure_chest','rock_07','rock_face_01','lambis_shell']) models[n] = `${n}/${n}.gltf`;
  const list = Object.entries(models); let done = 0; const total = list.length + 2;
  const tick = () => onProgress(++done/total);
  await Promise.all([
    ...list.map(([k,f]) => gltf.loadAsync('assets/models/'+f).then(g => { assets[k] = g; tick(); })),
    ...['sand_diff','sand_nor'].map(n => tex.loadAsync(`assets/tex/${n}.jpg`).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; assets[n] = t; tick(); })),
  ]);
  assets.sand_diff.colorSpace = THREE.SRGBColorSpace;
}
/* Copia de un modelo escalada para que su lado mayor mida `size`, apoyada en y=0 */
export function fit(key, size) {
  const o = assets[key].scene.clone(true), g = new THREE.Group();
  const box = new THREE.Box3().setFromObject(o), s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const k = size/Math.max(s.x,s.y,s.z);
  o.scale.multiplyScalar(k); o.position.sub(new THREE.Vector3(c.x,box.min.y,c.z).multiplyScalar(k));
  g.add(o); return g;
}
export const mat = (color, o={}) => new THREE.MeshStandardMaterial({ color, roughness:.75, metalness:0, ...o });
export function mesh(geo, material, x=0,y=0,z=0, parent) { const m = new THREE.Mesh(geo, material); m.position.set(x,y,z); if (parent) parent.add(m); return m; }
export const rnd = (a,b) => a + Math.random()*(b-a);
