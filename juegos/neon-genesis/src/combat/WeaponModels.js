// Modelos procedurales de armas en mano. Eje +Z = dirección del cañón. Cada modelo expone .muzzle.
import * as THREE from 'three';
import { toonMat, neonMat, mk } from '../render/Toon.js';

const dark = () => toonMat({ color: 0x1a1d2e, rim: 0x6fd8ff, rimStrength: 0.4 });
const grey = () => toonMat({ color: 0x3a4066, rim: 0xa0b4ff, rimStrength: 0.4 });
const B = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = mk(new THREE.BoxGeometry(w, h, d), m, { outline: 0.012 }); o.position.set(x, y, z); return o; };
const C = (r, l, m, x, y, z, ax = 'z') => { const o = mk(new THREE.CylinderGeometry(r, r, l, 12), m, { outline: 0.012 }); o.position.set(x, y, z); if (ax === 'z') o.rotation.x = Math.PI / 2; return o; };

export function buildWeaponModel(id, color) {
  const g = new THREE.Group(); const glow = neonMat(color, 2.6);
  const glowSolid = toonMat({ color, emissive: color, ei: 1.5, rim: color });
  const muzzle = new THREE.Object3D(); g.add(muzzle);
  g.userData.spin = [];
  switch (id) {
    case 'plasma_pistol':
      g.add(B(0.07, 0.13, 0.26, dark(), 0, 0, 0.1), B(0.05, 0.16, 0.07, grey(), 0, -0.1, 0.0), C(0.032, 0.18, grey(), 0, 0.02, 0.28), B(0.03, 0.03, 0.16, glow, 0, 0.075, 0.1));
      { const cell = mk(new THREE.SphereGeometry(0.035, 10, 8), glowSolid, { outline: 0 }); cell.position.set(0, 0.0, 0.2); g.add(cell); }
      muzzle.position.set(0, 0.02, 0.4); break;
    case 'gravity_shotgun':
      g.add(B(0.1, 0.14, 0.38, dark(), 0, 0, 0.1), C(0.075, 0.42, grey(), 0, 0.01, 0.46), B(0.07, 0.2, 0.08, grey(), 0, -0.1, -0.1), B(0.06, 0.1, 0.22, dark(), 0, 0, -0.18));
      for (let i = 0; i < 3; i++) { const r = mk(new THREE.TorusGeometry(0.085, 0.014, 6, 16), glowSolid, { outline: 0 }); r.position.set(0, 0.01, 0.34 + i * 0.12); g.add(r); g.userData.spin.push(r); }
      muzzle.position.set(0, 0.01, 0.7); break;
    case 'particle_rifle':
      g.add(B(0.07, 0.12, 0.7, dark(), 0, 0, 0.2), B(0.05, 0.1, 0.3, grey(), 0, 0, -0.2), C(0.022, 0.5, grey(), 0, 0.02, 0.8), B(0.05, 0.05, 0.22, grey(), 0, 0.12, 0.15), B(0.06, 0.2, 0.06, grey(), 0, -0.12, 0.05));
      for (const s of [-1, 1]) g.add(B(0.016, 0.016, 0.34, glow, s * 0.05, 0.02, 0.9));
      g.add(B(0.02, 0.02, 0.5, glow, 0, 0.065, 0.25)); muzzle.position.set(0, 0.02, 1.1); break;
    case 'drone_launcher':
      g.add(C(0.1, 0.62, dark(), 0, 0.04, 0.2), C(0.085, 0.05, glowSolid, 0, 0.04, 0.52), B(0.1, 0.12, 0.2, grey(), 0, -0.07, 0.0), B(0.05, 0.14, 0.05, grey(), 0, -0.14, 0.02));
      for (const s of [-1, 1]) g.add(B(0.02, 0.06, 0.3, glow, s * 0.1, 0.06, 0.2));
      muzzle.position.set(0, 0.04, 0.58); break;
    case 'wormhole_cannon':
      g.add(C(0.12, 0.7, dark(), 0, 0.02, 0.25), B(0.14, 0.18, 0.3, grey(), 0, -0.08, -0.05), C(0.15, 0.08, grey(), 0, 0.02, 0.62));
      for (let i = 0; i < 2; i++) { const r = mk(new THREE.TorusGeometry(0.15, 0.02, 8, 20), glowSolid, { outline: 0 }); r.position.set(0, 0.02, 0.48 + i * 0.14); g.add(r); g.userData.spin.push(r); }
      { const orb = mk(new THREE.SphereGeometry(0.07, 12, 10), glowSolid, { outline: 0 }); orb.position.set(0, 0.02, 0.7); g.add(orb); g.userData.spin.push(orb); }
      muzzle.position.set(0, 0.02, 0.8); break;
    case 'energy_sword': {
      g.add(C(0.025, 0.28, dark(), 0, 0, 0.0), B(0.22, 0.04, 0.05, grey(), 0, 0, 0.15), B(0.04, 0.04, 0.04, glow, 0, 0, -0.16));
      const blade = B(0.03, 0.09, 1.15, glow, 0, 0, 0.78); blade.children.forEach((c) => (c.visible = false)); g.add(blade);
      const core = B(0.012, 0.05, 1.12, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 0, 0, 0.78); core.children.forEach((c) => (c.visible = false)); g.add(core);
      g.userData.blade = blade; muzzle.position.set(0, 0, 1.3); break;
    }
  }
  // punto de agarre de la mano de apoyo (modelo: +Z = cañón). Sin grip2 => arma a una mano.
  { const G2 = { plasma_pistol: [0, -0.15, 0.03], gravity_shotgun: [0, -0.07, 0.44], particle_rifle: [0, -0.05, 0.66], drone_launcher: [0, -0.1, 0.3], wormhole_cannon: [0, -0.1, 0.34] }[id];
    if (G2) { const grip2 = new THREE.Object3D(); grip2.position.set(...G2); g.add(grip2); g.userData.grip2 = grip2; } }
  g.userData.muzzle = muzzle; g.userData.kick = 0;
  const wrap = new THREE.Group(); wrap.rotation.x = Math.PI / 2; wrap.add(g); wrap.userData = g.userData; wrap.userData.inner = g;
  return wrap;
}
