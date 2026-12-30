// LevelManager: construye y ejecuta el nivel (Neo Tokyo): PNJ, interactuables, recogidos, encuentros, jefe, tráfico.
import * as THREE from 'three';
import { CityKit } from './CityKit.js';
import { createSky } from './Sky.js';
import { buildNeoTokyo } from './NeoTokyo.js';
import { makeCivilian } from '../enemies/EnemyModels.js';
import { dressNeoTokyo } from './Dressing.js';
import { buildCharacter, CharacterAnimator } from '../player/CharacterModel.js';
import { neonMat, toonMat, mk } from '../render/Toon.js';
import { WEAPONS } from '../combat/WeaponData.js';
import { Box } from './Physics.js';

export const NEO_THEME = { bg: 0x0a0620, fog: { color: 0x1a0b3a, density: 0.0085 }, hemi: { sky: 0x8a6bff, ground: 0x1a0a30, i: 1.15 }, sun: { color: 0x9fb8ff, i: 1.6 } };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PICK = { credit: { c: 0xffd84a, g: 'oct', s: 0.16 }, health: { c: 0x6bff9e, g: 'oct', s: 0.26 }, energy: { c: 0x35d8ff, g: 'sph', s: 0.22 }, shard: { c: 0xff4fa8, g: 'oct', s: 0.32 }, core: { c: 0xffe45e, g: 'box', s: 0.5 } };

export class LevelManager {
  constructor(game) {
    this.game = game; this.root = new THREE.Group(); game.render.scene.add(this.root); this.kit = new CityKit(game); this.platforms = []; this.animated = []; this.lights = [];
    this.pickups = []; this.interact = []; this.npcs = []; this.walkers = []; this.collected = new Set(); this.opened = new Set(); this.killed = new Set(); this.nodesVisited = new Set();
    this.cur = null; this.bossStarted = false; this.bossDone = false; this.gateOpen = false; this.t = 0; this.spawned = [];
    this.zoneId = 'neo'; game.events.on('enemyDied', (e) => { if (e.spawnIdx !== undefined && e.lvl === this) this.killed.add(e.spawnIdx); });
    this.pg = { oct: new THREE.OctahedronGeometry(1), sph: new THREE.SphereGeometry(1, 10, 8), box: new THREE.BoxGeometry(1.2, 1.2, 1.2) };
  }
  /** Pausa este nivel (al cambiar de zona): oculta su mundo y guarda enemigos/física. */
  suspend() {
    const g = this.game; this.root.visible = false; this.kit.root.visible = false; this.sky.visible = false; this.setLightsEnabled(false);
    this.physics = g.physics; this.enemyList = g.enemies.list; this.enemyBoss = g.enemies.boss; for (const e of this.enemyList) { e.root.visible = false; e.hideDecal?.(); } g.enemies.list = []; g.enemies.boss = null;
    this.suspended = true;
  }
  resume() {
    const g = this.game; this.root.visible = true; this.kit.root.visible = true; this.sky.visible = true; this.setLightsEnabled(g.settings.q.shadows); g.physics = this.physics; g.enemies.list = this.enemyList; g.enemies.boss = this.enemyBoss; this.suspended = false;
    g.render.setTheme(this.theme || NEO_THEME); g.level = this;
  }
  light(x, y, z, color, dist = 20, intensity = 1.2) { const l = new THREE.PointLight(color, intensity * 12, dist, 1.6); l.position.set(x, y, z); this.root.add(l); this.lights.push(l); return l; }
  setLightsEnabled(on) { this.lights.forEach((l) => (l.visible = on)); }
  // ============================================================ CONSTRUCCIÓN
  build() {
    const g = this.game;
    this.sky = createSky(); g.render.scene.add(this.sky);
    buildNeoTokyo(this); dressNeoTokyo(this); this.kit.finalizeNeon();
    this._ground2(); this._npcs(); this._nodes(); this._pickups(); this._chests(); this._terminals(); this._enemies(); this._traffic(); this._orbitalRing();
    this.setLightsEnabled(g.settings.q.shadows);
  }
  _ground2() { // bulevar decorativo al sur + coches a ras de suelo
    const m = new THREE.Mesh(new THREE.PlaneGeometry(220, 40), this.kit.groundMat()); m.rotation.x = -Math.PI / 2; m.position.set(0, -0.05, 56); this.root.add(m);
    for (let x = -100; x < 100; x += 14) this.kit.neonBox(x, 0.02, 56, 7, 0.02, 0.35, 0xffee88);
    this.kit.neonBox(0, 0.03, 44, 220, 0.04, 0.2, 0xff3fb8); this.kit.neonBox(0, 0.03, 68, 220, 0.04, 0.2, 0x35d8ff);
    this.kit.building(-150, 150, 80, 110, 70, 0); this.kit.building(-160, -80, 60, 80, 55, 3); this.kit.building(80, 160, 60, 80, 48, 1);
  }
  buildSkyline() {
    const n = 260, geo = new THREE.BoxGeometry(1, 1, 1);
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#0d0a24'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) { x.fillStyle = ['#ff5ad0', '#6ff3ff', '#ffc15a', '#b07bff', '#ffffff'][i % 5]; x.globalAlpha = 0.5 + Math.random() * 0.5; x.fillRect((i * 37) % 120, ((i * 53) % 12) * 10 + 2, 4, 5); } x.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2);
    const mat = new THREE.MeshBasicMaterial({ map: t, color: 0xffffff, fog: true });
    const im = new THREE.InstancedMesh(geo, mat, n); const m4 = new THREE.Matrix4(); let k = 0, tries = 0; const col = new THREE.Color();
    while (k < n && tries++ < 5000) {
      const px = (Math.random() - 0.5) * 900, pz = -380 + Math.random() * 560; if (Math.abs(px) < 110 && pz > -250 && pz < 70) continue; if (Math.abs(px) < 110 && pz < -250 && pz > -260) continue;
      const w = 18 + Math.random() * 40, d = 18 + Math.random() * 40, h = 50 + Math.random() * 230 * (0.4 + Math.min(1, Math.hypot(px, pz) / 300));
      m4.compose(V(px, h / 2 - 10, pz), new THREE.Quaternion(), V(w, h, d)); im.setMatrixAt(k, m4); col.setHSL(0.65 + Math.random() * 0.25, 0.5, 0.45 + Math.random() * 0.25); im.setColorAt(k, col); k++;
    }
    im.count = k; im.frustumCulled = false; this.root.add(im);
    // luces de aviso en las torres más altas
    const sprites = new THREE.InstancedMesh(new THREE.SphereGeometry(1.4, 6, 4), neonMat(0xff2040, 3), 40); for (let i = 0; i < 40; i++) { m4.compose(V((Math.random() - 0.5) * 700, 120 + Math.random() * 160, -300 + Math.random() * 400), new THREE.Quaternion(), V(1, 1, 1)); sprites.setMatrixAt(i, m4); } sprites.frustumCulled = false; this.root.add(sprites); this.beacons = sprites;
  }
  _orbitalRing() {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(300, 5, 8, 120), neonMat(0x6fd8ff, 1.4)); ring.position.set(0, 340, -330); ring.rotation.set(1.2, 0.2, 0.5); this.root.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(300, 1.2, 6, 120), neonMat(0xff4fa8, 2)); ring2.position.copy(ring.position); ring2.rotation.copy(ring.rotation); ring2.scale.setScalar(0.96); this.root.add(ring2);
  }
  // ---------- PNJ ----------
  _npcs() {
    const mk1 = (x, z, yaw, opt) => {
      const spec = opt.spec; const rig = buildCharacter(spec); const an = new CharacterAnimator(rig); rig.root.position.set(x, 0, z); rig.root.rotation.y = yaw; this.root.add(rig.root); return { rig, an, pos: V(x, 0, z), yaw };
    };
    const miraSpec = { kind: 'akira', skin: 0xf4d0b8, hair: 0x1f7a78, hairTip: 0x58ffd6, cloth: 0x14283a, cloth2: 0xdff8f0, dark: 0x0e1a24, accent: 0x58ffd6, eye: 0x58ffd6, rim: 0x58ffd6, tint: { hair: 0x2aa6a0, hairTip: 0x58ffd6, tipFrom: 0.62, mats: { tops: 0x14b8a6, bottoms: 0x14283a } } };
    const dexSpec = { kind: 'kai', skin: 0xe8b890, hair: 0x3a2a1a, hairTip: 0xffb347, cloth: 0x4a3418, cloth2: 0x6a4a22, dark: 0x1c140a, accent: 0xffb347, eye: 0xffb347, rim: 0xffb347 };
    this.mira = mk1(-9, 12, 0.9, { spec: miraSpec }); this.mira.an.state.action = 'wave'; this.dex = mk1(11, 9.3, Math.PI * 0.95, { spec: dexSpec }); this.npcs.push(this.mira, this.dex);
    const oldSpec = { kind: 'kai', skin: 0xd8a888, hair: 0xd8d8e8, hairTip: 0xff4fa8, cloth: 0x6a2a4a, cloth2: 0x8a3a5a, dark: 0x2a1020, accent: 0xff4fa8, eye: 0xff9be8, rim: 0xff4fa8 };
    this.tomo = mk1(24, 5.6, Math.PI, { spec: oldSpec }); this.npcs.push(this.tomo);
    const I = (id, pos, radius, label, act, enabled = () => true) => this.interact.push({ id, pos, radius, label, act, enabled });
    I('mira', V(-9, 0, 12), 3.6, () => 'Hablar con Mira', () => this.talkMira()); I('dex', V(11, 0, 9.3), 3.8, () => 'Tienda de Dex', () => this.talkDex()); I('tomo', V(24, 0, 5.6), 3.6, () => 'Hablar con Abuelo Tomo', () => this.talkTomo());
    // ambientales
    const paths = [[[-28, 30], [28, 30]], [[-28, 16], [-28, -4]], [[28, 20], [28, -2]], [[-4, 34], [10, 34]], [[-12, -8], [12, -8]], [[-20, 4], [20, 4]]];
    paths.forEach((p, i) => { const c = makeCivilian(i + 1); c.root.position.set(p[0][0], 0, p[0][1]); this.root.add(c.root); this.walkers.push({ c, p, k: 0, t: Math.random() * 10, wait: Math.random() * 3, speed: 1.3 + Math.random() * 0.8, pos: V(p[0][0], 0, p[0][1]) }); });
  }
  talkMira() {
    const g = this.game, Q = g.quests, s = Q.state.blackout.prog; g.cam; this.mira.an.state.action = null;
    if (!s.talkMira) {
      g.dialogue.say([
        { who: 'MIRA', text: 'Por fin. La red de Neo Tokyo está bloqueada: Kurogane ha desplegado a su Warden y ha cerrado la Torre.' },
        { who: 'KAI', text: '¿Y nos lo cuentas ahora? Típico. ¿Cuál es el plan?' },
        { who: 'MIRA', text: 'Hay tres Núcleos de Datos repartidos por la ciudad: uno en la azotea oeste, otro en el cañón, y uno en un jardín secreto al este. Con los tres abriréis la compuerta.' },
        { who: 'AKIRA', text: 'Y detrás de la compuerta, el Warden. Entendido. Cambiaremos de rol cuando haga falta: [TAB].' },
        { who: 'MIRA', text: 'Cuidado con las patrullas. Kai puede hackear [R] máquinas y terminales. Akira, usa tu campo gravitacional [G] para agrupar enemigos. ¡Suerte!' },
      ], () => { Q.progress('talkMira', 1); g.audio.sfx('quest'); });
    } else if (!this.gateOpen) {
      const n = g.inventory.count('core'), h = ['Tres núcleos: oeste (azotea, sube por el muro y el ascensor), el cañón (torre central) y el jardín secreto del este.', 'Para el jardín, trepa el muro del callejón este. El brillo verde es inconfundible.'];
      g.dialogue.say([{ who: 'MIRA', text: n >= 3 ? 'Tenéis los tres. ¡Id a la terminal junto a la compuerta de la Torre, al final de la calle industrial!' : `Os faltan ${3 - n} núcleo(s). ${h[Math.floor(Math.random() * h.length)]}` }]);
    } else g.dialogue.say([{ who: 'MIRA', text: 'La compuerta está abierta. El Warden os espera dentro. No lo subestiméis: ¡esquivad sus ondas de choque saltando!' }]);
  }
  talkDex() { this.game.dialogue.say([{ who: 'DEX', text: '¡Bienvenidos a "Chatarra y Más"! Armas, kits y mejoras. Todo legal… casi.' }], () => this.game.ui.openShop()); }
  talkTomo() {
    const g = this.game; const first = !this.opened.has('tomo');
    g.dialogue.say([{ who: 'VENDEDOR', text: first ? 'Un cuenco caliente para los héroes de la ciudad. Invita la casa. Y dicen que hay un jardín secreto sobre el callejón este...' : 'Que la red os acompañe. Los fragmentos neón valen oro, ¿sabéis?' }], () => { if (first) { this.opened.add('tomo'); g.inventory.add('cell', 1); g.ui.toast('Recibes: Célula de Energía'); g.audio.sfx('pickup'); } });
  }
  // ---------- nodos de respaldo ----------
  _nodes() {
    this.nodeMeshes = this.nodes.map((p, i) => {
      const grp = new THREE.Group(); grp.position.copy(p);
      const base = mk(new THREE.CylinderGeometry(1.1, 1.3, 0.3, 20), toonMat({ color: 0x20204a, rim: 0x6bff9e }), { outline: 0.02 }); base.position.y = 0.15; grp.add(base);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 6, 32), neonMat(0x6bff9e, 2.4)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.4; grp.add(ring);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 6, 20, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6bff9e).multiplyScalar(1.3), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); beam.position.y = 3.1; grp.add(beam);
      this.root.add(grp); this.animated.push((dt, t) => { ring.position.y = 0.5 + Math.sin(t * 2 + i) * 0.25; ring.rotation.z += dt * 2; beam.material.opacity = 0.14 + Math.sin(t * 3 + i) * 0.04; });
      this.interact.push({ id: 'node' + i, pos: p.clone(), radius: 3.2, label: () => 'Nodo de respaldo — descansar y guardar', act: () => this.useNode(i), enabled: () => true });
      return grp;
    });
  }
  useNode(i) {
    const g = this.game; g.party.fullRestore(); g.inventory.items.medkit = Math.max(g.inventory.items.medkit, 1); this.checkpoint = this.nodes[i].clone().setY(0.1); g.player.checkpoint.copy(this.checkpoint);
    g.audio.sfx('checkpoint'); g.fx.ring(this.nodes[i], 0x6bff9e, 5, 0.6); g.particles.burst(this.nodes[i].clone().setY(1), 0x6bff9e, 40, 6, 0.3, 0.8); g.ui.toast('Sistema restaurado · Progreso guardado'); g.save.save(0); g.render.fx.flash = 0.15;
  }
  // ---------- recogidos ----------
  _pickups() {
    this.cores.forEach((p, i) => this.addPickup('core', p, 1, 'core' + i)); this.shards.forEach((p, i) => this.addPickup('shard', p, 1, 'shard' + i));
  }
  addPickup(type, pos, value = 1, key = null, vel = null) {
    if (key && this.collected.has(key)) return null; const d = PICK[type];
    const mesh = new THREE.Mesh(this.pg[d.g], new THREE.MeshBasicMaterial({ color: new THREE.Color(d.c).multiplyScalar(2.2), toneMapped: false, fog: false })); mesh.scale.setScalar(d.s); mesh.position.copy(pos); this.root.add(mesh);
    let halo = null; if (type === 'core' || type === 'shard') { halo = new THREE.Mesh(new THREE.TorusGeometry(d.s * 2.1, 0.03, 6, 24), neonMat(d.c, 2)); mesh.add(halo); halo.scale.setScalar(1 / d.s); halo.rotation.x = Math.PI / 2; }
    const p = { type, pos: pos.clone(), base: pos.y, value, key, mesh, halo, t: Math.random() * 6, vel: vel ? vel.clone() : null, life: type === 'credit' || type === 'health' || type === 'energy' ? 30 : 1e9 };
    this.pickups.push(p); return p;
  }
  dropLoot(pos, def) {
    const g = this.game, n = def.credits ? Math.round(def.credits[0] + Math.random() * (def.credits[1] - def.credits[0])) : 0; const base = pos.clone().setY(pos.y + 0.8);
    const parts = Math.min(3, Math.max(1, Math.round(n / 8))); for (let i = 0; i < parts; i++) this.addPickup('credit', base, Math.round(n / parts), null, V((Math.random() - 0.5) * 6, 4 + Math.random() * 3, (Math.random() - 0.5) * 6));
    if (Math.random() < 0.28) this.addPickup('health', base, 0.18, null, V((Math.random() - 0.5) * 4, 5, (Math.random() - 0.5) * 4));
    if (Math.random() < 0.34) this.addPickup('energy', base, 25, null, V((Math.random() - 0.5) * 4, 5, (Math.random() - 0.5) * 4));
  }
  _collect(p) {
    const g = this.game, P = g.party; p.dead = true; if (p.key) this.collected.add(p.key);
    const c = PICK[p.type].c; g.particles.burst(p.pos, c, 12, 4, 0.25, 0.4);
    switch (p.type) {
      case 'credit': g.inventory.addCredits(p.value); g.audio.sfx('coin', 0.7); break;
      case 'health': for (const k in P.members) if (P.members[k].hp > 0) P.heal(k, P.stat(k, 'maxHp') * p.value * (k === P.activeId ? 1 : 0.5)); g.audio.sfx('pickup', 0.6); break;
      case 'energy': P.active.energy = Math.min(P.stat(P.activeId, 'maxEnergy'), P.active.energy + p.value); g.audio.sfx('pickup', 0.6); break;
      case 'shard': g.inventory.shards++; g.quests.progress('shard', 1); g.audio.sfx('pickup'); g.ui.floatText('FRAGMENTO NEÓN', '#ff4fa8'); g.party.addXp(15); break;
      case 'core': g.inventory.add('core', 1); g.quests.progress('core', 1); g.audio.sfx('quest'); g.ui.floatText('NÚCLEO DE DATOS', '#ffe45e'); g.party.addXp(60); g.render.fx.flash = 0.2; break;
    }
  }
  // ---------- cofres / terminales ----------
  _chests() {
    this.chests.forEach((c) => {
      const grp = new THREE.Group(); grp.position.copy(c.pos); const body = mk(new THREE.BoxGeometry(1.4, 0.8, 0.9), toonMat({ color: 0x2a2a58, rim: 0xffd84a, rimStrength: 0.8 }), { outline: 0.03 }); body.position.y = 0.4; grp.add(body);
      const lid = new THREE.Group(); lid.position.set(0, 0.8, -0.45); const lm = mk(new THREE.BoxGeometry(1.4, 0.3, 0.9), toonMat({ color: 0x38386e, rim: 0xffd84a, rimStrength: 0.8 }), { outline: 0.03 }); lm.position.set(0, 0.15, 0.45); lid.add(lm); grp.add(lid);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.05), neonMat(0xffd84a, 2.6)); gl.position.set(0, 0.7, 0.46); grp.add(gl); this.root.add(grp); c.lid = lid; c.grp = grp;
      if (this.opened.has(c.id)) lid.rotation.x = -1.8;
      this.interact.push({ id: 'chest_' + c.id, pos: c.pos.clone(), radius: 2.6, label: () => 'Abrir cofre', enabled: () => !this.opened.has(c.id), act: () => this.openChest(c) });
    });
  }
  openChest(c) {
    const g = this.game, r = c.rewards; this.opened.add(c.id); g.audio.sfx('upgrade'); g.particles.burst(c.pos.clone().setY(c.pos.y + 1), 0xffd84a, 40, 6, 0.3, 0.8); g.fx.ring(c.pos, 0xffd84a, 4, 0.5); c.opening = 0;
    if (r.credits) g.inventory.addCredits(r.credits); if (r.items) for (const k in r.items) g.inventory.add(k, r.items[k]); if (r.weapon) { g.weapons.owned.add(r.weapon); g.ui.toast(`¡Nueva arma: ${WEAPONS[r.weapon].name}!`); }
    g.ui.showReward('COFRE ABIERTO', r.text); g.party.addXp(50);
  }
  _terminals() {
    const mkT = (pos, color) => { const grp = new THREE.Group(); grp.position.copy(pos); const b = mk(new THREE.BoxGeometry(1.2, 1.5, 0.8), toonMat({ color: 0x1c1c40, rim: color, rimStrength: 0.8 }), { outline: 0.03 }); b.position.y = 0.75; grp.add(b); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), toneMapped: false })); sc.position.set(0, 1.0, 0.41); grp.add(sc); this.root.add(grp); this.game.physics.add(new Box(V(pos.x - 0.6, 0, pos.z - 0.4), V(pos.x + 0.6, 1.5, pos.z + 0.4), { name: 'terminal' })); return { grp, sc }; };
    this.tLaser = mkT(V(12.5, 0, -113), 0xffb347); this.tGate = mkT(V(-12, 0, -137), 0xff3b4a);
    this.interact.push({ id: 'tlaser', pos: V(12.5, 0, -113), radius: 3.2, label: () => (this.laser.open > 0 ? 'Terminal (barrera desactivada)' : 'Forzar terminal (o Kai: hackear [R])'), enabled: () => true, act: () => this.hackDevice({ id: 'laser' }) });
    this.interact.push({ id: 'tgate', pos: V(-12, 0, -137), radius: 3.4, label: () => (this.gateOpen ? 'Terminal de compuerta (activa)' : `Terminal de la compuerta — núcleos ${this.game.inventory.count('core')}/3`), enabled: () => true, act: () => this.tryOpenGate() });
  }
  nearestHackable(pos, r) { let b = null, bd = r; for (const h of this.hackables) { const d = h.pos.distanceTo(pos); if (d < bd) { bd = d; b = h; } } return b; }
  hackDevice(dev) {
    const g = this.game;
    if (dev.id === 'laser') { this.laser.open = 12; g.ui.toast('Barrera láser desactivada (12 s)'); g.audio.sfx('hack'); g.fx.lightning(g.player.center, this.laser.mesh.position, 0x6bff9e, 0.4, 10, 0.5); g.quests?.progress?.('hack', 1); }
    else if (dev.id === 'gate') this.tryOpenGate();
  }
  tryOpenGate() {
    const g = this.game; if (this.gateOpen) { g.ui.toast('La compuerta ya está abierta'); return; }
    if (g.inventory.count('core') < 3) { g.dialogue.say([{ who: 'SISTEMA', text: `Compuerta bloqueada. Núcleos de datos insertados: ${g.inventory.count('core')}/3. Recupera los que faltan.` }]); g.audio.sfx('deny'); return; }
    g.dialogue.say([{ who: 'SISTEMA', text: 'Núcleos insertados. Reiniciando sistemas de la Torre Kurogane… Acceso concedido.' }, { who: 'KAI', text: '¡Eso es! Prepárate, Akira.' }, { who: 'AKIRA', text: 'Lista. Hay una firma de energía enorme al otro lado.' }], () => {
      g.inventory.items.core = 0; this.gateOpen = true; g.quests.progress('gateOpen', 1); g.audio.sfx('checkpoint'); g.cam.shake(0.4);
    });
  }
  // ---------- enemigos ----------
  _enemies() {
    const g = this.game;
    this.spawnList = [
      ['drone', -6, 5, -30], ['drone', 8, 5, -44], ['soldier', -8, 0, -40], ['soldier', 7, 0, -52],
      ['beast', -50, 0, -28], ['assassin', 42, 0, -28], ['soldier', 36, 0, -26],
      ['mech', 0, 0, -122], ['soldier', -10, 0, -130], ['soldier', 10, 0, -132], ['assassin', -6, 0, -116],
      ['drone', -6, 6, -134], ['drone', 6, 6, -128],
    ];
    this.spawnList.forEach((s, i) => { if (this.killed.has(i)) return; const e = g.enemies.spawn(s[0], V(s[1], s[2], s[3])); e.spawnIdx = i; e.home.copy(e.pos); });
    this.boss = g.enemies.spawn('boss', V(0, 0, -192), { arena: this.arena, yaw: 0 }); this.boss.yaw = 0; if (this.bossDone) { this.boss.dispose?.(); g.enemies.list = g.enemies.list.filter((e) => e !== this.boss); }
  }
  _traffic() {
    const n = this.game.settings.q.traffic, geo = new THREE.BoxGeometry(2.2, 0.7, 5.2);
    this.carMesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), n); this.carMesh.frustumCulled = false; this.root.add(this.carMesh);
    this.cars = []; const cols = [0xff3fb8, 0x35d8ff, 0xffb347, 0xa070ff, 0x6bff9e]; const col = new THREE.Color();
    for (let i = 0; i < n; i++) { const axisX = i % 2 === 0, ground = i % 5 === 0; const lane = axisX ? [-20, -90, -150, 10, -60][i % 5] : [-100, 100, -140, 130, 20][i % 5]; const y = ground ? 0.55 : 26 + (i % 4) * 14;
      this.cars.push({ axisX: ground ? true : axisX, lane: ground ? 56 + ((i % 2) * 8 - 4) : lane, y, speed: (ground ? 18 : 24 + (i % 5) * 4) * (i % 3 === 0 ? -1 : 1), p: Math.random() * 400 - 200 }); col.set(cols[i % 5]).multiplyScalar(1.7); this.carMesh.setColorAt(i, col); }
    this._m4 = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler();
  }
  // ============================================================ ACTUALIZACIÓN
  update(dt) {
    const g = this.game, p = g.player; this.t += dt; this.sky.position.copy(g.render.camera.position); this.sky.material.uniforms.uTime.value = this.t;
    this.kit.update(dt, this.t); for (const a of this.animated) a(dt, this.t); for (const pl of this.platforms) pl.update(dt);
    // puertas
    this._gates(dt);
    // tráfico
    for (let i = 0; i < this.cars.length; i++) { const c = this.cars[i]; c.p += c.speed * dt; if (c.p > 220) c.p = -220; if (c.p < -220) c.p = 220; const x = c.axisX ? c.p : c.lane, z = c.axisX ? c.lane : c.p; this._e.set(0, c.axisX ? Math.PI / 2 : 0, 0); this._q.setFromEuler(this._e); this._m4.compose(V(x, c.y, z), this._q, V(1, 1, 1)); this.carMesh.setMatrixAt(i, this._m4); }
    this.carMesh.instanceMatrix.needsUpdate = true; this.beacons.visible = Math.sin(this.t * 3) > -0.3;
    // PNJ y paseantes
    for (const n of this.npcs) { n.an.state.loco = 'idle'; n.an.update(dt); }
    if (this.mira) { const d = this.mira.pos.distanceTo(p.pos); if (d < 12) this.mira.rig.root.rotation.y += (Math.atan2(p.pos.x - this.mira.pos.x, p.pos.z - this.mira.pos.z) - this.mira.rig.root.rotation.y) * Math.min(1, dt * 4); }
    for (const w of this.walkers) { const tgt = w.p[w.k]; const dx = tgt[0] - w.pos.x, dz = tgt[1] - w.pos.z, d = Math.hypot(dx, dz); w.t += dt; if (w.wait > 0) { w.wait -= dt; w.c.animate(w.t, 0); } else if (d < 0.4) { w.k = 1 - w.k; w.wait = 1 + Math.random() * 4; } else { w.pos.x += dx / d * w.speed * dt; w.pos.z += dz / d * w.speed * dt; w.c.root.rotation.y = Math.atan2(dx, dz); w.c.animate(w.t, w.speed * 3); } w.c.root.position.copy(w.pos); }
    this._tickPickups(dt);
    this._interact(dt); this._triggers(dt);
    // cofres: animación de apertura
    for (const c of this.chests) if (c.opening !== undefined && c.lid.rotation.x > -1.8) c.lid.rotation.x = Math.max(-1.8, c.lid.rotation.x - dt * 5);
    // polvo / motas de datos alrededor de la cámara
    if (Math.random() < 0.5) { const c = g.render.camera.position; g.particles.emit(c.x + (Math.random() - 0.5) * 40, c.y + (Math.random() - 0.3) * 14, c.z + (Math.random() - 0.5) * 40, (Math.random() - 0.5), 0.6, (Math.random() - 0.5), Math.random() < 0.5 ? 0x8f6bff : 0x35d8ff, 0.14, 3); }
  }
  /** Portal de salida (aparece tras derrotar al jefe del mundo). */
  spawnPortal(pos, color = 0x35d8ff) {
    if (this.portal) return; const g = this.game, grp = new THREE.Group(); grp.position.copy(pos);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 10, 48), neonMat(color, 2.8)), r2 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.07, 8, 40), neonMat(0xffffff, 2.2));
    r1.position.y = r2.position.y = 2.6; const disc = new THREE.Mesh(new THREE.CircleGeometry(2.1, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.4), transparent: true, opacity: 0.35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); disc.position.y = 2.6;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 40, 20, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.3), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 20;
    grp.add(r1, r2, disc, beam); this.root.add(grp); this.portal = grp; const L = this.light(pos.x, pos.y + 3, pos.z, color, 22, 1.6);
    this.animated.push((dt, t) => { r1.rotation.z += dt * 1.2; r2.rotation.z -= dt * 2; disc.material.opacity = 0.3 + Math.sin(t * 4) * 0.08; if (Math.random() < 0.4) g.particles.emit(pos.x + (Math.random() - 0.5) * 3, pos.y + 0.2, pos.z + (Math.random() - 0.5) * 3, 0, 3, 0, color, 0.2, 0.9); });
    this.interact.push({ id: 'portal', pos: pos.clone(), radius: 3.6, label: () => g.story.portalLabel(), enabled: () => true, act: () => g.story.advance() });
    g.fx.ring(pos, color, 8, 0.8); g.audio.sfx('checkpoint');
  }
  _tickPickups(dt) {
    const g = this.game, p = g.player;
    // recogidos
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i]; k.t += dt; k.life -= dt; const big = k.type === 'core' || k.type === 'shard';
      if (k.vel) { k.vel.y -= 22 * dt; k.pos.addScaledVector(k.vel, dt); const gy = g.physics.groundHeight(k.pos.x, k.pos.z, k.pos.y + 0.5); if (gy > -1e8 && k.pos.y < gy + 0.4) { k.pos.y = gy + 0.4; k.vel.multiplyScalar(0.3); k.vel.y = Math.abs(k.vel.y) * 0.4; if (k.vel.lengthSq() < 0.3) { k.vel = null; k.base = k.pos.y; } } }
      else k.pos.y = k.base + Math.sin(k.t * 3) * (big ? 0.18 : 0.08);
      const d = k.pos.distanceTo(p.center);
      if (!k.vel && !big && d < 5.5 && !p.dead) k.pos.lerp(p.center, Math.min(1, dt * (9 - d))), k.base = k.pos.y;
      k.mesh.position.copy(k.pos); k.mesh.rotation.y += dt * (big ? 1.5 : 4); if (big) { k.mesh.rotation.x += dt * 0.7; if (Math.random() < 0.15) g.particles.emit(k.pos.x, k.pos.y, k.pos.z, 0, 1, 0, PICK[k.type].c, 0.2, 0.7); }
      if ((d < (big ? 1.8 : 1.1) && !p.dead && (!k.vel || k.life < 29.4)) ) { this._collect(k); }
      if (k.dead || k.life <= 0) { this.root.remove(k.mesh); k.mesh.material.dispose(); this.pickups.splice(i, 1); }
    }
  }
  _gates(dt) {
    const L = this.laser; if (L.open > 0) { L.open -= dt; L.box.enabled = false; L.mesh.visible = false; L.bars.forEach((b) => (b.visible = false)); } else { L.box.enabled = true; L.mesh.visible = true; const f = Math.sin(this.t * 20) > -0.9; L.bars.forEach((b) => (b.visible = f)); }
    const G = this.gate; G.open = THREE.MathUtils.clamp(G.open + (this.gateOpen ? dt * 0.8 : 0), 0, 1); G.box.enabled = G.open < 0.95; G.mesh.position.y = 4.5 + G.open * 10; G.mesh.visible = G.open < 0.98;
    const B = this.backGate; B.mesh.position.y += ((B.closed ? 4.5 : -5) - B.mesh.position.y) * Math.min(1, dt * 4); B.box.enabled = B.closed;
    this.arenaRing.material.color.setHex(0xffffff).multiplyScalar(0); if (this.bossStarted && !this.bossDone) this.arenaRing.material.color.setRGB(2.6, 0.2, 0.3); else this.arenaRing.material.color.setRGB(2.6, 0.5, 0.6);
  }
  _interact(dt) {
    const g = this.game, p = g.player; let best = null, bd = 1e9;
    if (g.state === 'playing' && !p.dead && !p.locked && !p.ultActive) for (const it of this.interact) { if (!it.enabled()) continue; const d = Math.hypot(it.pos.x - p.pos.x, it.pos.z - p.pos.z); if (d < it.radius && Math.abs(it.pos.y - p.pos.y) < 3.5 && d < bd) { bd = d; best = it; } }
    if (best !== this.cur) { this.cur = best; g.ui.setPrompt(best ? best.label() : null); } else if (best) g.ui.setPrompt(best.label());
    if (best && g.input.pressed('interact')) { best.act(); g.input.hit.delete('interact'); }
  }
  _triggers(dt) {
    const g = this.game, p = g.player;
    // checkpoint automático al acercarse a un nodo
    this.nodes.forEach((n, i) => { if (!this.nodesVisited.has(i) && Math.hypot(n.x - p.pos.x, n.z - p.pos.z) < 5 && Math.abs(p.pos.y - n.y) < 3) { this.nodesVisited.add(i); this.checkpoint = n.clone().setY(0.1); p.checkpoint.copy(this.checkpoint); g.ui.toast('Punto de control actualizado'); g.audio.sfx('checkpoint'); } });
    // jefe
    const boss = this.boss;
    if (!this.bossStarted && !this.bossDone && this.gateOpen && p.pos.z < -160 && Math.abs(p.pos.x) < 36) this.startBoss();
    if (this.bossStarted && boss && !boss.alive && !this.bossDone) this.endBoss();
    // música dinámica
    if (g.state === 'playing') {
      if (this.bossStarted && !this.bossDone) g.audio.setMode('boss'); else { let near = false; for (const e of g.enemies.list) if (e.alive && !e.ally && !e.sleeping && e.pos.distanceToSquared(p.pos) < 900) { near = true; break; } g.audio.setMode(near ? 'combat' : 'explore'); }
    }
  }
  /** Si el jugador muere durante el jefe, éste se reinicia. */
  resetBoss() {
    if (!this.bossStarted || this.bossDone) return; const b = this.boss, g = this.game;
    this.bossStarted = false; this.backGate.closed = false; b.hp = b.maxHp; b.phase = 1; b.state = 'dormant'; b.invulnerable = false; b.enraged = false; b.sleeping = true; b.shocks = []; b.pose = null; b.windup = 0; b.stunT = 0; b.exposed = 0; b.pos.set(0, 0, -192); b.vel.set(0, 0, 0); b._hideBeam?.(); b.hideDecal();
    for (const e of g.enemies.list) if (e.isSummon && e.alive) { e.alive = false; e.dispose(); e.removed = true; } g.ui.hideBossBar();
  }
  startBoss() {
    const g = this.game, b = this.boss; this.bossStarted = true; this.backGate.closed = true; g.audio.setMode('boss');
    g.cinematics.bossIntro(b, () => { b.activate(); g.dialogue.say([{ who: 'KRONOS', text: 'INTRUSOS DETECTADOS. PROTOCOLO DE CONTENCIÓN: ELIMINACIÓN.' }, { who: 'KAI', text: '¿Todos los robots hablan igual de aburrido?' }, { who: 'AKIRA', text: 'Concéntrate. Salta sus ondas de choque y busca los momentos en que quede vulnerable.' }], null, { pause: false }); g.ui.showBossBar(b); g.cam.shake(0.5); });
  }
  endBoss() {
    const g = this.game; this.bossDone = true; this.backGate.closed = false; g.ui.hideBossBar(); g.audio.setMode('explore');
    g.cinematics.bossDefeat(this.boss, () => {
      g.inventory.addCredits(300); g.party.addXp(100); g.weapons.owned.add('wormhole_cannon'); g.ui.showReward('WARDEN DERROTADO', 'Recompensa: 300 créditos + Cañón de Agujeros de Gusano EVENT-H');
      g.story.onBossDown('neo', this);
    });
  }
  // ============================================================ MARCADORES / MINIMAPA
  markers() {
    const g = this.game, out = [], Q = g.quests, s = Q.state.blackout; const obj = Q.currentObjective('blackout');
    const add = (pos, type, label) => out.push({ pos, type, label });
    if (!s.done && obj) {
      if (obj.marker === 'mira') add(V(-9, 0, 12), 'quest', 'Mira');
      else if (obj.marker === 'core') this.cores.forEach((p, i) => { if (!this.collected.has('core' + i)) add(p, 'quest', 'Núcleo de Datos'); });
      else if (obj.marker === 'gateTerminal') add(V(-12, 0, -137), 'quest', 'Terminal');
      else if (obj.marker === 'boss') add(V(0, 0, -185), 'quest', 'Warden');
    }
    this.shards.forEach((p, i) => { if (!this.collected.has('shard' + i) && Q.state.shards.active && !Q.state.shards.done) out.push({ pos: p, type: 'shard', label: 'Fragmento' }); });
    this.nodes.forEach((p) => out.push({ pos: p, type: 'node', label: 'Nodo de respaldo' }));
    out.push({ pos: V(11, 0, 9.3), type: 'shop', label: 'Tienda' }); this.chests.forEach((c) => { if (!this.opened.has(c.id)) out.push({ pos: c.pos, type: 'chest', label: 'Cofre' }); });
    return out;
  }
  /** Aplica el estado cargado (recogidos, cofres, enemigos eliminados, compuerta...) al mundo ya construido. */
  applySave() {
    for (let i = this.pickups.length - 1; i >= 0; i--) { const k = this.pickups[i]; if (k.key && this.collected.has(k.key)) { this.root.remove(k.mesh); this.pickups.splice(i, 1); } }
    for (const c of this.chests) if (this.opened.has(c.id)) c.lid.rotation.x = -1.8;
    for (const e of this.game.enemies.list) if (e.spawnIdx !== undefined && this.killed.has(e.spawnIdx)) { e.alive = false; e.dispose(); e.removed = true; }
    if (this.gateOpen) this.gate.open = 1;
    if (this.bossDone) { this.bossStarted = true; this.boss.alive = false; this.boss.dispose(); this.boss.removed = true; }
    const vis = [...this.nodesVisited]; if (vis.length) { this.checkpoint = this.nodes[vis[vis.length - 1]].clone().setY(0.1); }
  }
  // ============================================================ GUARDADO
  serialize() { return { collected: [...this.collected], opened: [...this.opened], killed: [...this.killed], gateOpen: this.gateOpen, bossDone: this.bossDone, nodes: [...this.nodesVisited], player: this.game.player.pos.toArray() }; }
  deserialize(d) {
    if (!d) return; this.collected = new Set(d.collected); this.opened = new Set(d.opened); this.killed = new Set(d.killed || []); this.gateOpen = !!d.gateOpen; this.bossDone = !!d.bossDone; this.nodesVisited = new Set(d.nodes || []);
  }
}
