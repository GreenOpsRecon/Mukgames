import { THREE, mat, glowMat, ball, cone, bone, wing, mesh } from './common.js';

// Bestias y dragón modelados aquí. Miran a +X; pose(anim, t) devuelve un grupo nuevo.
const TAU = Math.PI * 2;

function head(g, o, x, y, open, s = 1) {
  const skin = o.skin, dark = o.dark, tooth = mat(0xf3ead0), h = new THREE.Group();
  h.add(ball(0.34, skin, 0, 0, 0, 1.1, 0.95, 0.95));
  bone([0.1, 0.02, 0], [0.62, -0.06, 0], 0.22, 0.12, skin, h);
  const jaw = new THREE.Group(); jaw.position.set(0.05, -0.15, 0); jaw.rotation.z = -open * 0.75;
  bone([0, 0, 0], [0.5, -0.04, 0], 0.13, 0.07, dark, jaw);
  for (let i = 0; i < 3; i++) for (const z of [-0.08, 0.08]) {
    jaw.add(cone(0.03, 0.11, tooth, 0.22 + i * 0.11, 0.09, z));
    h.add(cone(0.03, 0.12, tooth, 0.3 + i * 0.12, -0.2, z, Math.PI));
  }
  h.add(jaw);
  for (const z of [-1, 1]) {
    h.add(ball(0.075, glowMat(o.eye), 0.22, 0.13, z * 0.24));
    bone([0.34, 0.21, z * 0.22], [0.06, 0.27, z * 0.27], 0.05, 0.07, dark, h);
    bone([-0.08, 0.22, z * 0.18], [-0.34, 0.52, z * 0.3], 0.1, 0.06, o.horn, h);
    h.add(cone(0.06, 0.34, o.horn, -0.46, 0.64, z * 0.33, 0, 0, 0.75));
    h.add(ball(0.035, dark, 0.66, 0.0, z * 0.09));
  }
  h.position.set(x, y, 0); h.scale.setScalar(s);
  g.add(h);
}

function leg(g, m, claw, x, z, phase, anim, t, len, r) {
  const walk = anim === 'walk', sw = walk ? Math.sin(t * TAU + phase) : 0, lift = walk ? Math.max(0, Math.cos(t * TAU + phase)) * 0.22 : 0;
  const hip = [x, len, z * 0.8], knee = [x + sw * 0.18 + 0.12, len * 0.52 + lift * 0.5, z], foot = [x + sw * 0.42, 0.1 + lift, z];
  bone(hip, knee, r * 1.45, r, m, g); bone(knee, foot, r, r * 0.7, m, g);
  g.add(ball(r * 1.05, m, foot[0] + 0.08, foot[1], z, 1.5, 0.8, 1.1));
  for (let i = -1; i <= 1; i++) g.add(cone(r * 0.25, r * 1.1, claw, foot[0] + r * 1.7, foot[1] - 0.02, z + i * r * 0.55, 0, 0, -Math.PI / 2));
}

export const BEASTS = {
  rat: { skin: 0x6d5a66, belly: 0xc99aa2, spike: 0x3a2a34, eye: 0xff4a3a, horn: 0xb8a58a, len: 0.62, r: 0.11, bw: 0.95, spikes: 4, ears: true, tail: 0xd98a9a },
  spitter: { skin: 0xa8401f, belly: 0xffb04a, spike: 0x3b1208, eye: 0xffe45a, horn: 0x2a1610, len: 0.66, r: 0.15, bw: 1.05, spikes: 6, sacs: 0xffc23a, tail: 0xa8401f },
  behemoth: { skin: 0x24695f, belly: 0x8fbfa6, spike: 0x7dffd0, eye: 0xa8fff0, horn: 0xe9dfc4, len: 0.95, r: 0.27, bw: 1.35, spikes: 8, tusks: true, tail: 0x24695f, glow: true },
};

export function quadruped(id) {
  const p = BEASTS[id];
  const o = { skin: mat(p.skin), dark: mat(new THREE.Color(p.skin).multiplyScalar(0.45)), horn: mat(p.horn), eye: p.eye };
  const belly = mat(p.belly), spike = p.glow ? mat(p.spike, { emissive: p.spike, emissiveIntensity: 0.55 }) : mat(p.spike), claw = mat(0xf0e4c4);
  return (anim, t) => {
    const g = new THREE.Group(), body = new THREE.Group();
    const lunge = anim === 'atk' ? Math.sin(Math.min(1, t * 1.25) * Math.PI) * 0.45 : 0;
    const bob = anim === 'walk' ? Math.abs(Math.sin(t * TAU)) * 0.08 : 0;
    const open = anim === 'atk' ? Math.sin(t * Math.PI) : anim === 'die' ? 0.7 : 0.12;
    const Y = p.len + 0.18;
    leg(g, o.dark, claw, 0.48, -0.4 * p.bw, Math.PI, anim, t, p.len, p.r); leg(g, o.dark, claw, -0.55, -0.4 * p.bw, 0, anim, t, p.len, p.r);
    body.add(ball(0.55, o.skin, -0.34, Y, 0, 1.15, 0.9, p.bw), ball(0.62, o.skin, 0.3, Y + 0.1, 0, 1.05, 0.98, p.bw));
    body.add(ball(0.5, belly, 0.02, Y - 0.17, 0.04, 1.6, 0.62, p.bw * 0.96));
    for (let i = 0; i < p.spikes; i++) {
      const u = i / (p.spikes - 1), x = 0.6 - u * 1.35, y = Y + 0.64 - Math.abs(u - 0.3) * 0.34;
      const h = (p.glow ? 0.55 : 0.3) * (1 - Math.abs(u - 0.35) * 0.6);
      body.add(cone(h * 0.3, h, spike, x, y, 0, 0, 0, 0.35, 6));
      if (p.glow) for (const z of [-1, 1]) body.add(cone(h * 0.2, h * 0.7, spike, x - 0.08, y - 0.14, z * 0.38, z * 0.55, 0, 0.35, 6));
    }
    if (p.sacs) for (const [x, z] of [[-0.3, 0.5], [0.1, 0.62], [0.42, 0.55]]) body.add(ball(0.15, mat(p.sacs, { emissive: p.sacs, emissiveIntensity: 0.7 }), x, Y + 0.06, z));
    bone([0.55, Y + 0.18, 0], [0.92, Y + 0.3, 0], 0.36 * p.bw, 0.27, o.skin, body);
    head(body, o, 1.08, Y + 0.3 - (anim === 'atk' ? lunge * 0.2 : 0), open, p.ears ? 0.95 : 1.1);
    if (p.ears) for (const z of [-1, 1]) body.add(ball(0.2, o.skin, 0.95, Y + 0.68, z * 0.3, 0.45, 1, 1), ball(0.13, belly, 1.02, Y + 0.68, z * 0.3, 0.3, 1, 1));
    if (p.tusks) for (const z of [-1, 1]) { bone([1.5, Y + 0.02, z * 0.22], [1.92, Y + 0.0, z * 0.42], 0.09, 0.06, o.horn, body); body.add(cone(0.06, 0.4, o.horn, 2.0, Y + 0.2, z * 0.46, 0, 0, -0.35)); }
    let prev = [-0.85, Y, 0];
    for (let i = 1; i <= 7; i++) {
      const next = [-0.85 - i * 0.24, Y - i * 0.05 + Math.sin((anim === 'walk' ? t * TAU : 0) + i * 0.7) * 0.11, Math.sin(i * 0.6) * 0.12];
      bone(prev, next, p.r * (1.25 - i * 0.13), p.r * (1.25 - (i + 1) * 0.13), mat(p.tail), body); prev = next;
    }
    body.position.set(lunge, bob, 0);
    g.add(body);
    leg(g, o.skin, claw, 0.42, 0.4 * p.bw, 0, anim, t, p.len, p.r); leg(g, o.skin, claw, -0.6, 0.4 * p.bw, Math.PI, anim, t, p.len, p.r);
    if (anim === 'die') {
      const k = Math.min(1, t * 1.15);
      g.rotation.z = -k * 0.15; g.scale.y = 1 - k * 0.45; g.position.y = -k * 0.05; g.rotation.x = k * 0.5;
    }
    return g;
  };
}

export function dragon() {
  const o = { skin: mat(0x9c2430), dark: mat(0x4a0f1c), horn: mat(0xf0ddb0), eye: 0xffe14a };
  const belly = mat(0xffa23a, { emissive: 0x662200, emissiveIntensity: 0.4 }), spike = mat(0x2c0a12), claw = mat(0xf0e4c4);
  return (anim, t) => {
    const g = new THREE.Group();
    const flap = Math.sin((anim === 'die' ? 0.25 : t) * TAU), breath = anim === 'atk' ? Math.sin(t * Math.PI) : 0;
    const Y = 1.5 + (anim === 'die' ? 0 : -flap * 0.1);
    const w = (z, s, shade) => { const W = wing(shade, 0x3a0a14, 2.5 * s); W.scale.x = -1; W.position.set(0.15, Y + 0.35, z); W.rotation.set(-z * 0.5, z > 0 ? -0.35 : 0.35, -flap * 0.5 + 0.15); g.add(W); };
    w(-0.45, 0.95, 0x5a1220);
    // cola
    let prev = [-0.7, Y - 0.1, 0];
    for (let i = 1; i <= 10; i++) {
      const next = [-0.7 - i * 0.24, Y - 0.1 - Math.sin(i * 0.32) * 0.55 + Math.sin((t * TAU) + i * 0.6) * 0.09, Math.sin(i * 0.5) * 0.18];
      bone(prev, next, 0.34 - i * 0.029, 0.34 - (i + 1) * 0.029, o.skin, g);
      if (i < 9) g.add(cone(0.07, 0.22, spike, next[0], next[1] + 0.34 - i * 0.029, next[2], 0, 0, 0.5, 5));
      prev = next;
    }
    g.add(cone(0.2, 0.5, belly, prev[0] - 0.2, prev[1], prev[2], 0, 0, Math.PI / 2, 4));
    for (const z of [-0.36, 0.36]) {
      bone([-0.45, Y - 0.2, z], [-0.15, Y - 0.72, z * 1.2], 0.3, 0.16, z < 0 ? o.dark : o.skin, g);
      bone([-0.15, Y - 0.72, z * 1.2], [-0.45, Y - 1.05, z * 1.2], 0.15, 0.1, z < 0 ? o.dark : o.skin, g);
      for (let i = -1; i <= 1; i++) g.add(cone(0.04, 0.22, claw, -0.3, Y - 1.1, z * 1.2 + i * 0.09, 0, 0, -1.9));
      bone([0.45, Y - 0.15, z], [0.72, Y - 0.55, z * 1.1], 0.17, 0.09, z < 0 ? o.dark : o.skin, g);
      for (let i = -1; i <= 1; i++) g.add(cone(0.035, 0.2, claw, 0.85, Y - 0.6, z * 1.1 + i * 0.07, 0, 0, -1.9));
    }
    g.add(ball(0.68, o.skin, -0.25, Y, 0, 1.15, 0.85, 0.85), ball(0.66, o.skin, 0.3, Y + 0.12, 0, 0.95, 1, 0.85));
    for (let i = 0; i < 6; i++) g.add(ball(0.24 - i * 0.012, belly, 0.72 - i * 0.2, Y - 0.14 - Math.sin((i / 5) * 2.6) * 0.3, 0.3, 0.8, 1, 1.5));
    for (let i = 0; i < 5; i++) g.add(cone(0.11, 0.38 - Math.abs(i - 2) * 0.05, spike, -0.6 + i * 0.27, Y + 0.68 - Math.abs(i - 2.6) * 0.07, 0, 0, 0, 0.45, 5));
    // cuello en S
    const hx = 1.55 + breath * 0.28, hy = Y + 1.05 - breath * 0.3 + Math.sin(t * TAU) * 0.06;
    const neck = new THREE.CubicBezierCurve3(new THREE.Vector3(0.6, Y + 0.25, 0), new THREE.Vector3(1.3, Y + 0.45, 0), new THREE.Vector3(0.75, hy + 0.05, 0), new THREE.Vector3(hx - 0.15, hy, 0));
    const pts = neck.getPoints(9);
    for (let i = 0; i < 9; i++) {
      bone(pts[i].toArray(), pts[i + 1].toArray(), 0.37 - i * 0.022, 0.37 - (i + 1) * 0.022, o.skin, g);
      g.add(ball(0.2 - i * 0.008, belly, pts[i].x + 0.17 - i * 0.006, pts[i].y - 0.05 - i * 0.012, 0.1, 0.8, 0.85, 1.1));
      if (i % 2 === 0) g.add(cone(0.08, 0.28, spike, pts[i].x - 0.28, pts[i].y + 0.2, 0, 0, 0, 0.9, 5));
    }
    head(g, o, hx, hy, anim === 'atk' ? breath : 0.18, 1.15);
    if (breath > 0.35) g.add(ball(0.22 * breath, glowMat(0xffd23a), hx + 0.9, hy - 0.24, 0), ball(0.12 * breath, glowMat(0xffffcc), hx + 0.95, hy - 0.24, 0.1));
    w(0.45, 1.05, 0xb8342c);
    if (anim === 'die') { const k = Math.min(1, t * 1.1); g.rotation.z = -k * 0.55; g.position.y = -k * k * 0.9; g.scale.y = 1 - k * 0.2; }
    return g;
  };
}

export function bat() {
  const skin = mat(0x4c2a63), inner = mat(0xc56ad0), fang = mat(0xfff4dc);
  return (anim, t) => {
    const g = new THREE.Group(), flap = Math.sin(t * TAU), dive = anim === 'atk' ? Math.sin(t * Math.PI) : 0, Y = 1.3 - flap * 0.12 - dive * 0.2;
    for (const z of [-1, 1]) {
      const W = wing(z < 0 ? 0x512468 : 0x8a3ea0, 0x2a1038, 1.7); W.scale.x = -1;
      W.position.set(-0.05, Y + 0.12, z * 0.3); W.rotation.set(-z * 0.65, -z * 0.25, flap * 0.75); g.add(W);
    }
    g.add(ball(0.46, skin, 0, Y, 0, 0.95, 1.1, 0.95), ball(0.3, inner, 0.18, Y - 0.1, 0.1, 0.9, 1, 1));
    g.add(ball(0.38, skin, 0.28 + dive * 0.2, Y + 0.45, 0));
    for (const z of [-1, 1]) {
      g.add(cone(0.15, 0.58, skin, 0.18, Y + 0.95, z * 0.24, z * 0.35, 0, 0.2, 8), cone(0.07, 0.34, inner, 0.27, Y + 0.93, z * 0.24, z * 0.35, 0, 0.2, 8));
      g.add(ball(0.085, glowMat(0xff3a66), 0.6 + dive * 0.2, Y + 0.52, z * 0.17));
      g.add(cone(0.035, 0.16, fang, 0.6 + dive * 0.2, Y + 0.25, z * 0.09, Math.PI));
      bone([0, Y - 0.45, z * 0.18], [0.15, Y - 0.75, z * 0.2], 0.07, 0.04, skin, g);
    }
    g.add(ball(0.14, mat(0x200818), 0.57 + dive * 0.2, Y + 0.3, 0, 0.6, 0.5 + dive, 1));
    if (anim === 'die') { const k = Math.min(1, t * 1.1); g.rotation.z = k * 2.4; g.position.y = -k * k * 0.7; }
    return g;
  };
}
