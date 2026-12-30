// Registro de assets de terceros (CC0/CC-BY/MIT; ver ASSET_CREDITS.md): texturas PBR de Poly Haven, props, zorro, dron.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const ASSETS = { tex: {}, props: {}, fox: null, drone: null };
const PROPS = ['concrete_road_barrier', 'fire_hydrant', 'street_lamp_01', 'metal_trash_can', 'covered_car', 'barrel_03', 'plastic_crate_01'];
const TEX = { asphalt: 'asphalt_04', panels: 'concrete_panels', metal: 'metal_plate', factory: 'factory_wall' };

export async function loadAssets(progress = () => {}) {
  const tl = new THREE.TextureLoader(), gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); let done = 0; const total = Object.keys(TEX).length * 2 + PROPS.length + 2;
  const tick = () => progress(++done / total);
  const loadTex = async (url, srgb) => { try { const t = await tl.loadAsync(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; } catch (e) { console.warn('Textura no disponible', url); return null; } finally { tick(); } };
  for (const [k, id] of Object.entries(TEX)) { ASSETS.tex[k] = await loadTex(`assets/textures/${id}_diff.jpg`, true); ASSETS.tex[k + 'N'] = await loadTex(`assets/textures/${id}_nor.jpg`, false); }
  for (const id of PROPS) { try { ASSETS.props[id] = (await gl.loadAsync(`assets/models/props/${id}/${id}.gltf`)).scene; } catch (e) { console.warn('Prop no disponible', id, e); } tick(); }
  try { ASSETS.fox = await gl.loadAsync('assets/models/Fox.glb'); } catch (e) { console.warn('Fox no disponible', e); } tick();
  try { ASSETS.drone = await gl.loadAsync('assets/models/enemy-flying.glb'); } catch (e) { console.warn('Dron no disponible', e); } tick();
}
