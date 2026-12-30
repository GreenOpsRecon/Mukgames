import { THREE, SKEL, ADV, load, mat, glowMat, ball, cone, bone, wing, mesh, makeRenderer, lights, retexture, outline, alphaBox } from './common.js';
import { quadruped, dragon, bat } from './quadrupeds.js';

const W = 1100, H = 900;
const WALK = 10, ATK = 8, DIE = 8;
let R;
const skel = (n) => `${SKEL}/Characters/gltf/Skeleton_${n}.glb`;
const adv = (n) => `${ADV}/Characters/gltf/${n}.glb`;
const sa = (n) => `${SKEL}/Assets/gltf/Skeleton_${n}.gltf`;
const aa = (n) => `${ADV}/Assets/gltf/${n}.gltf`;

const ears = (col) => (B) => { for (const s of [-1, 1]) B('head', cone(0.17, 0.75, mat(col), s * 0.75, 0.55, 0, 0, 0, -s * 1.25, 8)); B('head', cone(0.13, 0.42, mat(col), 0, 0.38, 0.62, 1.75, 0, 0, 8)); };
const horns = (col, k = 1) => (B) => { for (const s of [-1, 1]) B('head', cone(0.17 * k, 0.75 * k, mat(col), s * 0.45, 1.15, 0.05, -0.2, 0, -s * 0.55, 10)); };
const tusks = (B) => { for (const s of [-1, 1]) B('head', cone(0.07, 0.3, mat(0xf3ead0), s * 0.2, 0.32, 0.52, 0.25, 0, -s * 0.15, 8)); };
const eyes = (col, r = 0.065, y = 0.46, z = 0.5, x = 0.19) => (B) => { for (const s of [-1, 1]) B('head', ball(r, glowMat(col), s * x, y, z)); };
const wings = (a, b, size) => (B, t, anim) => {
  const flap = anim === 'die' ? 0 : Math.sin(t * Math.PI * 2) * 0.3;
  for (const s of [-1, 1]) { const w = wing(a, b, size); w.scale.x = s; w.position.set(s * 0.22, 0.25, -0.35); w.rotation.y = s * (0.55 + flap); B('chest', w); }
};
const tatters = (col, r, len) => (B) => {
  const m = mat(col, { transparent: true, opacity: 0.9 });
  B('hips', cone(r, len * 0.6, m, 0, -len * 0.2, 0, Math.PI, 0, 0, 10));
  for (let i = 0; i < 9; i++) { const a = i * 0.7, l = len * (0.6 + (i % 3) * 0.25); B('hips', cone(r * 0.36, l, m, Math.cos(a) * r * 0.7, -l * 0.5, Math.sin(a) * r * 0.7, Math.PI + Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25, 5)); }
};
const club = (B) => {
  const g = new THREE.Group(), wood = mat(0x6d4526), iron = mat(0xaab2c4, { metalness: 0.6, roughness: 0.4 });
  bone([0, -0.35, 0], [0, 0.75, 0], 0.09, 0.14, wood, g);
  g.add(ball(0.34, wood, 0, 1.15, 0, 1, 1.45, 1));
  for (let i = 0; i < 7; i++) { const a = i * 2.4, y = 0.9 + (i % 4) * 0.18, c = cone(0.07, 0.24, iron, Math.cos(a) * 0.36, y, Math.sin(a) * 0.36, 0, 0, 0); c.rotation.set(Math.sin(a) * 1.57, 0, -Math.cos(a) * 1.57); g.add(c); }
  B('handslot.r', g);
};
const fork = (B) => {
  const g = new THREE.Group(), m = mat(0x2a1418), hot = mat(0xffb13d, { emissive: 0xff7a1a, emissiveIntensity: 0.8 });
  bone([0, -0.5, 0], [0, 1.3, 0], 0.05, 0.05, m, g);
  bone([-0.25, 1.3, 0], [0.25, 1.3, 0], 0.05, 0.05, hot, g);
  for (const x of [-0.25, 0, 0.25]) g.add(cone(0.07, 0.42, hot, x, 1.52, 0));
  B('handslot.r', g);
};

// h: altura visible en pantalla a profundidad 1
const HUMANS = {
  goblin: { h: 96, url: adv('Rogue'), skin: '#86b83c', hide: ['Rogue_Cape', '1H_Crossbow', '2H_Crossbow', 'Knife_Offhand', 'Throwable'], extra: [ears(0x86b83c)], tint: '#e8d0a8', walk: 'Walking_A', atk: '1H_Melee_Attack_Stab' },
  skeleton: { h: 106, url: skel('Minion'), tint: '#dce4d8', give: { 'handslot.r': sa('Blade') }, extra: [], walk: 'Walking_D_Skeletons', atk: '1H_Melee_Attack_Chop', die: 'Death_C_Skeletons' },
  imp: { h: 82, url: adv('Rogue_Hooded'), skin: '#ff6a40', tint: '#ff7a6a', hide: ['1H_Crossbow', '2H_Crossbow', 'Knife_Offhand', 'Throwable', 'Knife', 'Rogue_Cape'], extra: [horns(0xf0ddb0, 0.8), eyes(0xffd23a), wings(0x7a1826, 0x2a060c, 1.1), fork], walk: 'Running_A', atk: '1H_Melee_Attack_Stab' },
  troll: { h: 156, url: adv('Barbarian'), skin: '#56a592', tint: '#a0c4a0', scale: [1.22, 1, 1.15], hide: ['1H_Axe_Offhand', 'Barbarian_Round_Shield', '1H_Axe', '2H_Axe', 'Mug', 'Barbarian_Hat', 'Barbarian_Cape'], extra: [ears(0x56a592), tusks, club], walk: 'Walking_A', atk: '2H_Melee_Attack_Chop' },
  knight: { h: 132, url: adv('Knight'), gray: [0.62, 0.66, 0.82], hide: ['1H_Sword_Offhand', 'Badge_Shield', 'Rectangle_Shield', 'Round_Shield', '2H_Sword'], extra: [eyes(0xff3040, 0.06, 0.44, 0.53, 0.17), horns(0x2a2030, 0.7)], walk: 'Walking_A', atk: '1H_Melee_Attack_Slice_Diagonal' },
  shaman: { h: 116, url: adv('Mage'), skin: '#b98a48', tint: '#6fd0a0', hide: ['Spellbook', 'Spellbook_open', '1H_Wand', 'Mage_Cape'], extra: [horns(0xe9dfc4, 0.9), tusks, eyes(0x8dffcf)], walk: 'Walking_B', atk: 'Spellcast_Shoot' },
  ogre: { h: 186, url: adv('Barbarian'), skin: '#c8875a', tint: '#8a7a80', scale: [1.3, 1, 1.25], hide: ['1H_Axe_Offhand', 'Barbarian_Round_Shield', '1H_Axe', '2H_Axe', 'Mug', 'Barbarian_Hat', 'Barbarian_Cape'], extra: [horns(0xd8c49a, 0.75), tusks, club], walk: 'Walking_C', atk: '2H_Melee_Attack_Chop' },
  necro: { h: 128, url: skel('Mage'), tint: '#8a78b8', give: { 'handslot.r': sa('Staff') }, extra: [eyes(0xc070ff, 0.11, 0.55, 0.62, 0.2), (B) => B('handslot.r', ball(0.2, glowMat(0xc070ff), 0, 1.35, 0))], walk: 'Walking_B', atk: 'Spellcast_Summon', die: 'Death_C_Skeletons' },
  shade: { h: 112, url: adv('Rogue_Hooded'), gray: [0.42, 0.28, 0.8], hide: ['1H_Crossbow', '2H_Crossbow', 'Throwable', 'Rogue_LegLeft', 'Rogue_LegRight'], extra: [eyes(0xd8a0ff, 0.12), tatters(0x2a1a52, 0.34, 1.0)], hover: 0.25, walk: 'Jump_Idle', atk: 'Dualwield_Melee_Attack_Slice' },
  gargoyle: { h: 118, url: adv('Barbarian'), gray: [0.66, 0.7, 0.82], hide: ['1H_Axe_Offhand', 'Barbarian_Round_Shield', '1H_Axe', '2H_Axe', 'Mug', 'Barbarian_Hat', 'Barbarian_Cape'], extra: [horns(0x454b5c, 0.9), ears(0x8a90a4), eyes(0xff5a2a), wings(0x4a5066, 0x262a38, 1.7)], hover: 0.2, walk: 'Jump_Idle', atk: 'Unarmed_Melee_Attack_Punch_A' },
  golem: { h: 172, url: adv('Knight'), golem: true, walk: 'Walking_C', atk: '2H_Melee_Attack_Chop', extra: [] },
  demon: { h: 252, url: adv('Barbarian'), skin: '#c02a2a', tint: '#b06a70', scale: [1.18, 1, 1.15], hide: ['1H_Axe_Offhand', 'Barbarian_Round_Shield', '1H_Axe', 'Mug', 'Barbarian_Hat', 'Barbarian_Cape'], extra: [horns(0x2a1418, 1.5), tusks, eyes(0xffe14a, 0.075), wings(0x9a1a24, 0x3a0a10, 2.4)], walk: 'Walking_C', atk: '2H_Melee_Attack_Chop', res: 1 },
  shadow: { h: 232, url: skel('Mage'), gray: [0.72, 0.36, 0.98], give: { 'handslot.r': sa('Staff') }, hide: ['Skeleton_Mage_LegLeft', 'Skeleton_Mage_LegRight'], extra: [eyes(0xff4fd8, 0.13, 0.55, 0.62, 0.2), (B) => { const c = mat(0xff4fd8, { emissive: 0xc0209a, emissiveIntensity: 0.9 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; B('head', cone(0.08, 0.55, c, Math.cos(a) * 0.45, 1.75 + (i % 2) * 0.12, Math.sin(a) * 0.45, 0, 0, 0, 5)); } tatters(0x241048, 0.55, 1.5)(B); B('handslot.r', ball(0.3, glowMat(0xff4fd8), 0, 1.4, 0)); }, wings(0x2a0e4a, 0x10041e, 2.2)], hover: 0.35, walk: 'Jump_Idle', atk: 'Spellcast_Shoot', res: 1 },
  hero: { h: 104, url: adv('Rogue_Hooded'), tint: '#c8ffe0', hide: ['1H_Crossbow', '2H_Crossbow', 'Knife_Offhand', 'Knife', 'Throwable'], extra: [], walk: '2H_Ranged_Aiming', atk: '2H_Ranged_Shoot', face: 1 },
};
const MODELS = { rat: { h: 62, make: () => quadruped('rat') }, spitter: { h: 90, make: () => quadruped('spitter') }, behemoth: { h: 244, make: () => quadruped('behemoth'), res: 1 }, dragon: { h: 250, make: dragon, res: 1 }, bat: { h: 90, make: bat } };

function golemRocks(root, B) {
  root.traverse((o) => { if (o.isMesh) o.visible = false; });
  const stone = mat(0x6b7282, { flatShading: true, roughness: 0.95 }), dark = mat(0x454a58, { flatShading: true }), lava = glowMat(0xff5a08);
  const rock = (r, x, y, z, m = stone, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.IcosahedronGeometry(r * 0.62, 0), m, x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(x * 3 + r, y * 5, z * 7 + r * 2); return o; };
  B('chest', rock(0.56, 0, 0.3, 0, stone, 1.55, 0.85, 0.85)); B('spine', rock(0.3, 0, 0.1, 0, dark, 1.1, 0.9, 0.9));
  for (const s of [-1, 1]) { B('chest', rock(0.46, s * 0.72, 0.55, 0, s < 0 ? stone : dark, 1, 1.05, 1)); B('chest', rock(0.2, s * 0.86, 0.9, -0.04, stone, 0.8, 1.5, 0.8)); B('chest', ball(0.07, lava, s * 0.66, 0.6, 0.4, 1.4, 0.6, 0.6)); }
  B('chest', ball(0.14, lava, 0, 0.26, 0.36));
  for (const [x, y, a, l] of [[-0.24, 0.4, 0.9, 0.3], [0.24, 0.42, -0.9, 0.3], [-0.2, 0.1, -0.7, 0.26], [0.22, 0.08, 0.6, 0.26]]) { const c = mesh(new THREE.BoxGeometry(l, 0.045, 0.04), lava, x, y, 0.38); c.rotation.z = a; B('chest', c); }
  B('hips', rock(0.3, 0, 0, 0, dark, 1.2, 0.75, 1));
  B('head', rock(0.4, 0, 0.36, 0.14, dark, 1.1, 0.9, 1)); for (const s of [-1, 1]) B('head', ball(0.075, lava, s * 0.13, 0.4, 0.43)); B('head', mesh(new THREE.BoxGeometry(0.42, 0.09, 0.14), stone, 0, 0.53, 0.38));
  for (const s of ['l', 'r']) {
    B('upperarm.' + s, rock(0.27, 0, 0.18, 0, dark)); B('lowerarm.' + s, rock(0.38, 0, 0.2, 0, stone)); B('hand.' + s, rock(0.52, 0, 0.16, 0, dark));
    B('upperleg.' + s, rock(0.25, 0, 0.18, 0, dark)); B('lowerleg.' + s, rock(0.3, 0, 0.18, 0)); B('foot.' + s, rock(0.34, 0, 0.05, 0, dark, 1.2, 0.8, 1.3));
  }
}

async function buildHuman(d) {
  const gltf = await load(d.url), root = gltf.scene;
  root.traverse((o) => { if ((d.hide || []).includes(o.name)) o.visible = false; if (o.isSkinnedMesh) o.frustumCulled = false; });
  retexture(root, d);
  for (const [slot, url] of Object.entries(d.give || {})) {
    const item = (await load(url)).scene; retexture(item, d);
    root.getObjectByName(slot.replace('.', ''))?.add(item);
  }
  // Los nombres con punto pierden el punto al cargar (handslot.r -> handslotr)
  const get = (n) => root.getObjectByName(n.replace('.', ''));
  let dynamic = [];
  const attach = (name, obj) => { get(name)?.add(obj); dynamic.push(obj); };
  if (d.golem) golemRocks(root, attach);
  const mixer = new THREE.AnimationMixer(root);
  const clip = (n) => gltf.animations.find((a) => a.name === n) || gltf.animations.find((a) => a.name === 'Death_A');
  const holder = new THREE.Group(); holder.add(root);
  if (d.scale) root.scale.set(...d.scale);
  // Mira a la izquierda (o a la derecha el héroe), algo girado hacia la cámara
  holder.rotation.y = d.face ? 1.25 : -1.15;
  const pose = (anim, t) => {
    mixer.stopAllAction();
    const c = clip(anim === 'walk' ? d.walk : anim === 'atk' ? d.atk : d.die || 'Death_A');
    const a = mixer.clipAction(c); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.play();
    mixer.setTime(Math.min(c.duration * t, c.duration - 0.001));
    if (!d.golem) { dynamic.forEach((o) => o.removeFromParent()); dynamic = []; d.extra.forEach((f) => f(attach, anim === 'walk' ? t : 0.25, anim)); }
    holder.position.y = d.hover && anim !== 'die' ? d.hover + Math.sin(t * Math.PI * 2) * 0.08 : 0;
    return holder;
  };
  return pose;
}

window.renderChar = async (id, only) => {
  R ||= makeRenderer(W, H);
  const d = HUMANS[id] || MODELS[id], res = d.res ? 0.9 : 1.1;
  let pose;
  if (MODELS[id]) {
    const make = d.make(), holder = new THREE.Group();
    holder.rotation.y = Math.PI + 0.42; // modelado mirando a +X
    pose = (anim, t) => { holder.clear(); holder.add(make(anim, t)); return holder; };
  } else pose = await buildHuman(d);
  const scene = new THREE.Scene();
  lights(scene, id === 'shadow' ? { rim: 0xe060ff, rimI: 8, fill: 0xd0a8ff, key: 0xffd8ff } : id === 'shade' ? { rim: 0xc070ff, rimI: 4.5 } : id === 'demon' ? { rim: 0xffa030, rimI: 7, fill: 0xffb0a0, key: 0xfff0d0 } : {});
  // Tamaño: la pose inicial debe medir d.h píxeles
  const first = pose('walk', 0); scene.add(first); first.updateMatrixWorld(true);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const frame = (ppu) => {
    cam.left = -W / 2 / ppu; cam.right = W / 2 / ppu; cam.top = (H * 0.7) / ppu; cam.bottom = (-H * 0.3) / ppu;
    const p = 0.2; cam.position.set(0, Math.sin(p) * 20, Math.cos(p) * 20); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  };
  const snap = () => { R.render(scene, cam); const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(R.domElement, 0, 0); return c; };
  frame(90);
  const b0 = alphaBox(snap());
  const ppu = 90 * (d.h * res) / (b0[3] - b0[1]);
  frame(ppu);
  const list = only || [['walk', WALK], ['atk', ATK], ['die', DIE]].flatMap(([a, n]) => Array.from({ length: n }, (_, i) => [a, a === 'walk' ? i / n : (i + 1) / n]));
  const shots = [];
  let box = [W, H, 0, 0];
  for (const [a, t] of list) {
    pose(a, t).updateMatrixWorld(true);
    const c = outline(snap(), Math.max(1.6, d.h * res / 90));
    const bb = alphaBox(c);
    box = [Math.min(box[0], bb[0]), Math.min(box[1], bb[1]), Math.max(box[2], bb[2]), Math.max(box[3], bb[3])];
    shots.push(c);
  }
  const fw = box[2] - box[0] + 3, fh = box[3] - box[1] + 3, cols = Math.min(shots.length, Math.floor(4000 / fw));
  const sheet = document.createElement('canvas'); sheet.width = fw * cols; sheet.height = fh * Math.ceil(shots.length / cols);
  const g = sheet.getContext('2d');
  shots.forEach((c, i) => g.drawImage(c, box[0] - 1, box[1] - 1, fw, fh, (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh));
  // ancla = proyección del origen (suelo)
  const ax = W / 2 - (box[0] - 1), ay = H * 0.7 - (box[1] - 1);
  return { url: sheet.toDataURL('image/webp', 0.86), meta: { fw, fh, cols, ax, ay, res, walk: WALK, atk: ATK, die: DIE, h: d.h } };
};
window.IDS = [...Object.keys(HUMANS), ...Object.keys(MODELS)];
window.ready = true;
