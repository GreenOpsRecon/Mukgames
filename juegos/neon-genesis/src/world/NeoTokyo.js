// Zona 1: Neo Tokyo. Layout del vertical slice: plaza, calle principal, callejones secretos, cañón con plataformas,
// calle industrial, compuerta y arena del miniboss. Coordenadas: norte = -Z.
import * as THREE from 'three';
import { toonMat, neonMat, mk } from '../render/Toon.js';
import { Box, MovingPlatform } from './Physics.js';

export function buildNeoTokyo(L) {
  const kit = L.kit, W = L.game.physics, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const CY = 0x35d8ff, MG = 0xff3fb8, AM = 0xffb347, VI = 0xa070ff, GR = 0x6bff9e, RD = 0xff3b4a;
  const panelMat = toonMat({ color: 0x1a1a3c, emissive: 0x0b6a7a, ei: 1.0, rim: CY, rimStrength: 0.7 });
  const platMat = toonMat({ color: 0x2a2a58, emissive: 0x201060, ei: 0.8, rim: MG, rimStrength: 0.7 });

  // ======================= SUELO =======================
  kit.ground(-72, 72, -62, 38); kit.ground(-72, 72, -212, -104);
  // límites invisibles
  kit.wall(-76, -72, -216, 40); kit.wall(72, 76, -216, 40); kit.wall(-76, 76, 38, 42); kit.wall(-76, 76, -220, -216);
  // barandilla del bulevar (visible, no bloquea cámara ni disparos)
  { const r = W.add(new Box(V(-72, 0, 35.5), V(72, 1.3, 36.3), { kind: 'fence' })); kit.neonBox(0, 1.35, 35.9, 144, 0.1, 0.12, CY); kit.neonBox(0, 0.7, 35.9, 144, 0.06, 0.1, MG); for (let x = -70; x <= 70; x += 7) kit.neonBox(x, 0.65, 35.9, 0.18, 1.3, 0.18, CY); }

  // ======================= EDIFICIOS PRINCIPALES =======================
  kit.building(-72, -34, -8, 38, 44, 1); kit.building(34, 72, -8, 38, 38, 0);          // flancos de la plaza
  kit.building(-72, -14, -22, -8, 30, 3); kit.building(14, 72, -22, -8, 26, 1);        // entrada calle 1
  kit.building(-72, -14, -60, -34, 16, 0); kit.building(14, 60, -60, -34, 20, 2);      // W2 / E2
  kit.building(60, 72, -60, -34, 20, 2);
  kit.building(60, 72, -34, -22, 14, 3);                                               // E3b: azotea secreta
  kit.building(-72, -34, -104, -62, 34, 3, -40); kit.building(34, 72, -104, -62, 34, 1, -40); // paredes del cañón
  kit.building(-72, -16, -140, -104, 28, 1); kit.building(16, 72, -140, -126, 28, 0); kit.building(16, 72, -114, -104, 28, 2); kit.building(16, 72, -126, -114, 28, 3, 8); // calle 2 + alcoba
  kit.building(-72, -9, -146, -140, 42, 0); kit.building(9, 72, -146, -140, 42, 1);    // muro de la compuerta
  kit.building(-9, 9, -146, -140, 44, 3, 9);                                           // dintel
  kit.building(-72, -36, -212, -146, 40, 3); kit.building(36, 72, -212, -146, 40, 0);  // laterales de la arena
  kit.building(-36, 36, -222, -212, 70, 1);                                            // torre Kurogane (fondo)

  // ======================= PLAZA GÉNESIS =======================
  { // pedestal con globo holográfico
    kit.solid(0, 0.5, 2, 4.4, 1, 4.4, platMat, { outline: 0.03 }); kit.neonBox(0, 1.02, 2, 4.5, 0.05, 4.5, 0x1a6a80);
    const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(CY).multiplyScalar(0.8), wireframe: true, toneMapped: false })); globe.position.set(0, 3.6, 2); L.root.add(globe);
    const ring = mk(new THREE.TorusGeometry(2.4, 0.04, 6, 48), neonMat(MG, 2.4), { outline: 0 }); ring.position.set(0, 3.6, 2); ring.rotation.x = 1.2; L.root.add(ring); L.animated.push((dt, t) => { globe.rotation.y += dt * 0.5; ring.rotation.z += dt; ring.position.y = 3.6 + Math.sin(t) * 0.1; });
    L.light(0, 4, 2, CY, 14, 1.2);
  }
  for (const x of [-26, -12, 12, 26]) kit.lamp(x, 30, MG); for (const z of [14, -2]) { kit.lamp(-30, z, CY); kit.lamp(30, z, CY); }
  // detalles de calle: vallas de neón, cajas, coches aparcados
  kit.car(-24, 22, 0.2, MG); kit.car(26, 26, Math.PI / 2 + 0.1, CY); kit.car(-27, -3, Math.PI / 2, AM);
  kit.crate(-30, 20); kit.crate(-30, 21.7, 1.2, 0, CY); kit.crate(30, 8, 1.8, 0, AM); kit.crate(31.8, 9.8, 1.4, 0, MG);
  // puesto de ramen (decoración + colisión)
  { kit.solid(24, 0.6, 4, 4.4, 1.2, 2.2, toonMat({ color: 0x4a2a3a, rim: AM, rimStrength: 0.6 }), { outline: 0.03 }); const roof = kit.solid(24, 2.9, 4, 5.2, 0.25, 3.2, toonMat({ color: 0x802050, emissive: 0x401020, ei: 0.8, rim: MG }), { outline: 0.03, mini: false }); W.remove(roof.box); kit.neonBox(24, 2.7, 5.6, 5, 0.1, 0.1, AM); L.light(24, 2.3, 4, AM, 9, 1.4); }
  // quiosco de la tienda (Dex)
  { kit.solid(11, 0.7, 8, 4, 1.4, 1.6, toonMat({ color: 0x1e3a4a, rim: CY, rimStrength: 0.7 }), { outline: 0.03 }); const roof = kit.solid(11, 3.2, 7.4, 4.8, 0.2, 2.6, toonMat({ color: 0x103a5a, emissive: 0x0a4a7a, ei: 0.9, rim: CY }), { outline: 0.03, mini: false }); W.remove(roof.box); kit.neonBox(11, 3.0, 8.8, 4.6, 0.1, 0.1, CY); L.light(11, 2.6, 8.4, CY, 9, 1.4); }
  kit.sign(-34.1, 11, 8, 18, 9, Math.PI / 2, 'GENESIS', CY, 'Distrito Central'); kit.sign(33.9, 12, 14, 16, 8, -Math.PI / 2, 'NEO RAMEN', MG, 'Abierto 24h · Sector 7'); kit.sign(-34.1, 22, 24, 16, 8, Math.PI / 2, 'ORBITA+', VI, 'Viaja a la Ciudad Orbital');

  // ======================= CALLE 1 =======================
  kit.sign(13.9, 17, -15, 20, 10, -Math.PI / 2, 'KUROGANE', RD, 'Corp. · Seguridad Total'); kit.sign(-13.9, 18, -15, 18, 9, Math.PI / 2, 'NO FUTURE?', MG, 'Hackea el sistema');
  kit.sign(13.9, 12, -47, 16, 8, -Math.PI / 2, 'CIBER·CLINIC', GR, 'Implantes al instante'); kit.sign(-13.9, 11, -48, 16, 8, Math.PI / 2, 'HOTEL CAPSULA', AM, 'Duerme en la nube');
  for (const z of [-14, -28, -42, -54]) { kit.lamp(-12, z, CY); kit.lamp(12, z, MG); }
  kit.crate(-10, -24, 1.8); kit.crate(-10, -25.9, 1.2, 0, AM); kit.crate(9, -36, 2.0, 0, MG); kit.car(-9, -45, 0.05, CY); kit.crate(8, -18, 1.6, 0, CY); kit.crate(0, -52, 2.2, 0, VI); // coberturas
  // pasillo de neón decorativo sobre la calle (arcos)
  for (const z of [-20, -40]) { kit.neonBox(0, 12, z, 28, 0.15, 0.15, CY); kit.neonBox(-14, 6, z, 0.15, 12, 0.15, CY); kit.neonBox(14, 6, z, 0.15, 12, 0.15, CY); }

  // ======================= CALLEJÓN OESTE: ruta de azotea (muro escalable + ascensor) =======================
  { // panel escalable en la cara norte de W2 (y: 0..16)
    const p = kit.solid(-40, 8, -34.15, 4, 16, 0.3, panelMat, { climb: true, outline: 0.02 }); for (let y = 1; y < 16; y += 2) kit.neonBox(-40, y, -34.35, 3.6, 0.07, 0.05, CY);
    kit.neonBox(-42.1, 8, -34.35, 0.1, 16, 0.08, GR); kit.neonBox(-37.9, 8, -34.35, 0.1, 16, 0.08, GR);
    kit.sign(-40, 18.5, -33.5, 7, 3.5, 0, 'ESCALA ▲', GR, 'Superficie agarrable');
    // ascensor antigravedad W2 (y16) -> W1 (y30)
    const lift = mk(new THREE.BoxGeometry(6, 0.5, 6), platMat, { outline: 0.03 }); lift.add(new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.1, 6.1), neonMat(CY, 2.4))); lift.children[lift.children.length - 1].position.y = -0.25; L.root.add(lift);
    L.platforms.push(new MovingPlatform(W, lift, V(6, 0.5, 6), V(-48, 15.75, -28), V(-48, 29.75, -28), { speed: 3.2, wait: 1.2 }));
    kit.rooftop(-72, -14, -60, -34, 16, 4, MG); kit.rooftop(-72, -14, -22, -8, 30, 5, VI);
  }
  // ======================= CALLEJÓN ESTE: muro escalable -> jardín secreto =======================
  { const p = kit.solid(59.8, 7, -28, 0.4, 14, 12, panelMat, { climb: true, outline: 0.02 }); for (let y = 1; y < 14; y += 2) kit.neonBox(59.55, y, -28, 0.05, 0.07, 11, GR);
    kit.sign(52, 6, -22.2, 8, 4, Math.PI, 'SALIDA ▲', GR, '¿Qué habrá arriba?'); kit.crate(30, -28, 1.8); kit.crate(44, -25, 1.5, 0, VI); kit.car(38, -31, 0, MG);
    // jardín bioluminiscente en la azotea (anticipo de Jardines Cuánticos)
    for (let i = 0; i < 9; i++) { const x = 61.5 + (i % 3) * 3.5, z = -32.5 + Math.floor(i / 3) * 4.5, h = 1.2 + (i * 37 % 10) / 10; const stem = mk(new THREE.CylinderGeometry(0.06, 0.1, h, 6), toonMat({ color: 0x1a4a3a, emissive: GR, ei: 0.4 }), { outline: 0.02 }); stem.position.set(x, 14 + h / 2, z); L.root.add(stem); const bulb = mk(new THREE.SphereGeometry(0.35, 10, 8), toonMat({ color: GR, emissive: GR, ei: 1.5, rim: GR }), { outline: 0 }); bulb.position.set(x, 14 + h + 0.2, z); L.root.add(bulb); L.animated.push((dt, t) => { bulb.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.12); }); }
    L.light(66, 16, -28, GR, 18, 2); kit.rooftop(14, 60, -60, -34, 20, 4, AM); kit.rooftop(14, 72, -22, -8, 26, 4, CY);
  }

  // ======================= CAÑÓN: plataformas =======================
  { // abismo visual
    const ab = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6a1aff).multiplyScalar(0.9), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); ab.rotation.x = -Math.PI / 2; ab.position.set(0, -26, -83); L.root.add(ab);
    const grid = new THREE.GridHelper(70, 28, 0x35d8ff, 0xff3fb8); grid.position.set(0, -25.5, -83); grid.material.transparent = true; grid.material.opacity = 0.5; L.root.add(grid);
    const pm = (cx, cy, cz, sx, sz) => { const r = kit.solid(cx, cy - 0.5, cz, sx, 1, sz, platMat, { outline: 0.03, name: 'platform' }); kit.neonBox(cx, cy - 0.02, cz - sz / 2 + 0.02, sx, 0.08, 0.08, MG); kit.neonBox(cx, cy - 0.02, cz + sz / 2 - 0.02, sx, 0.08, 0.08, MG); kit.neonBox(cx - sx / 2 + 0.02, cy - 0.02, cz, 0.08, 0.08, sz, MG); kit.neonBox(cx + sx / 2 - 0.02, cy - 0.02, cz, 0.08, 0.08, sz, MG); return r; };
    const mv = (a, b, sx, sz, speed, ph = 0) => { const m = mk(new THREE.BoxGeometry(sx, 0.7, sz), platMat, { outline: 0.03 }); const e = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.1, 0.1, sz + 0.1), neonMat(CY, 2.4)); e.position.y = 0.3; m.add(e); L.root.add(m); L.platforms.push(new MovingPlatform(W, m, V(sx, 0.7, sz), a, b, { speed, wait: 0.8, phase: ph })); };
    pm(-6, 1.5, -69, 7, 7);                                // P1
    mv(V(-20, 2.65, -77), V(10, 2.65, -77), 6, 6, 4.2);    // P2 horizontal
    pm(17, 4.5, -84, 6.5, 6.5);                            // P3
    mv(V(8, 4.15, -92), V(8, 10.65, -92), 6, 6, 3);        // ascensor
    kit.solid(-1, -14, -96, 6, 50, 6, panelMat, { outline: 0.03 }); kit.neonBox(-1, 11.05, -96, 6.1, 0.1, 6.1, CY);   // torre (núcleo B)
    pm(22, 4.5, -95, 6, 6);                                // P5 salida
    pm(-24, 3.5, -92, 6, 6); pm(-26, 6, -100, 5, 5);       // ruta alternativa/atajo oeste con fragmento
    kit.sign(0, 26, -66, 22, 11, 0, 'CAÑÓN ORBITAL', AM, 'Cuidado con el vacío');
    L.light(0, 8, -83, MG, 40, 1.5);
  }
  // ======================= CALLE 2 =======================
  kit.sign(-15.9, 14, -122, 18, 9, Math.PI / 2, 'AUTOMATA·OS', CY, 'Fábricas del sector 9'); kit.sign(15.9, 24, -108, 14, 7, -Math.PI / 2, 'ZONA RESTRINGIDA', RD, 'Solo personal autorizado');
  kit.crate(-8, -112, 2.0); kit.crate(6, -120, 2.4, 0, AM); kit.crate(-10, -128, 1.8, 0, MG); kit.car(8, -132, 0.1, RD); kit.crate(-3, -124, 1.6, 0, CY);
  for (const z of [-110, -122, -134]) { kit.lamp(-14, z, AM); kit.lamp(14, z, AM); }
  // tuberías decorativas y láseres de ambiente
  for (let i = 0; i < 4; i++) { const p = mk(new THREE.CylinderGeometry(0.35, 0.35, 56, 8), toonMat({ color: 0x3a3a66, rim: AM, rimStrength: 0.5 }), { outline: 0.02 }); p.rotation.z = Math.PI / 2; p.position.set(0, 9 + (i % 2) * 2, -108 - i * 8); L.root.add(p); kit.neonBox(0, 9 + (i % 2) * 2 + 0.4, -108 - i * 8, 56, 0.06, 0.06, AM); }
  // barrera láser (alcoba, hackeable)
  { const geo = new THREE.BoxGeometry(0.3, 8, 12); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(RD).multiplyScalar(1.6), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.position.set(16.2, 4, -120); L.root.add(m);
    const bars = []; for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 12), neonMat(RD, 3)); b.position.set(16.2, 0.5 + i * 1.1, -120); L.root.add(b); bars.push(b); }
    const box = W.add(new Box(V(16, 0, -126), V(16.5, 8, -114), { kind: 'laser' })); L.laser = { mesh: m, bars, box, open: 0 };
    kit.sign(8, 6, -104.5, 7, 3.5, 0, 'ACCESO DENEGADO', RD, 'Requiere hackeo'); L.light(24, 4, -120, AM, 20, 1.5); }
  // ======================= COMPUERTA + ARENA =======================
  { const gm = mk(new THREE.BoxGeometry(18, 9, 1.2), toonMat({ color: 0x20204a, emissive: 0x501030, ei: 1.0, rim: RD }), { outline: 0.03 }); gm.position.set(0, 4.5, -142.6); L.root.add(gm);
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(17, 0.2, 0.1), neonMat(RD, 3)); s.position.set(0, 1 + i * 1.8, -141.95); L.root.add(s); }
    const box = W.add(new Box(V(-9, 0, -143.2), V(9, 9, -142), { kind: 'gate' })); L.gate = { mesh: gm, box, open: 0 };
    kit.sign(0, 15, -139.8, 20, 10, 0, 'TORRE KUROGANE', RD, 'Nivel 0 · Acceso restringido'); L.light(0, 6, -138, RD, 24, 1.5); }
  // arena
  { kit.neonBox(0, 0.06, -178, 70, 0.06, 0.2, RD); kit.neonBox(0, 0.06, -178, 0.2, 0.06, 64, RD);
    const ringG = new THREE.TorusGeometry(26, 0.12, 6, 96); const ring = new THREE.Mesh(ringG, neonMat(RD, 2.6)); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.08, -179); L.root.add(ring); L.arenaRing = ring;
    for (const [x, z] of [[-14, -166], [14, -166], [-14, -192], [14, -192]]) { kit.solid(x, 4.5, z, 3.2, 9, 3.2, toonMat({ color: 0x24244e, rim: RD, rimStrength: 0.6, emissive: 0x200818, ei: 0.8 }), { outline: 0.03 }); kit.neonBox(x, 9.05, z, 3.4, 0.12, 3.4, RD); kit.neonBox(x, 4.5, z + 1.62, 0.1, 9, 0.06, RD); }
    kit.sign(0, 30, -211.6, 40, 20, 0, 'KUROGANE', RD, 'Todo es seguridad'); L.light(0, 12, -179, RD, 60, 1.4); L.light(0, 6, -200, MG, 40, 1.0);
    L.backGate = { box: W.add(new Box(V(-9, 0, -153), V(9, 9, -151.5), { kind: 'gate' })), mesh: null, closed: false }; L.backGate.box.enabled = false;
    const bgm = mk(new THREE.BoxGeometry(18, 9, 1.0), toonMat({ color: 0x20204a, emissive: 0x801020, ei: 1.1, rim: RD }), { outline: 0.03 }); bgm.position.set(0, -5, -152.2); L.root.add(bgm); L.backGate.mesh = bgm; }
  // azoteas decorativas
  kit.rooftop(-72, -34, -8, 38, 44, 5, CY); kit.rooftop(34, 72, -8, 38, 38, 5, MG);

  // ======================= PUNTOS DE INTERÉS =======================
  L.spawn = V(0, 0.1, 22); L.checkpoint = L.spawn.clone();
  L.nodes = [V(0, 0, 27), V(0, 0, -108), V(-3, 0, -134)];
  L.arena = { x: 0, z: -179, r: 30 };
  L.cores = [V(-48, 31.0, -14), V(-1, 12.3, -96), V(68, 15.3, -24)];
  L.shards = [V(-30, 1.2, 30), V(31, 1.2, 28), V(-64, 1.2, -28), V(52, 1.2, -27), V(17, 5.8, -84), V(-60, 17.2, -48), V(-26, 7.3, -100), V(28, 1.2, -138)];
  L.chests = [{ id: 'garden', pos: V(66, 14, -29.5), rewards: { weapon: 'particle_rifle', credits: 200, text: 'Rifle de Partículas LANCE-X + 200 créditos' } }, { id: 'alcove', pos: V(42, 0, -120), rewards: { credits: 220, items: { surge: 1, medkit: 1 }, text: '220 créditos, Núcleo de Sobrecarga y Kit Médico' } }];
  L.hackables = [{ id: 'laser', pos: V(12.5, 1.2, -113) }, { id: 'gate', pos: V(-12, 1.2, -137) }];
  // ======================= CIUDAD LEJANA =======================
  L.buildSkyline();
}
