import { LOW } from '../device.js';

export function makeEmitters(scene) {
  const E = (key, cfg, depth = 2000) => {
    const e = scene.add.particles(0, 0, key, { emitting: false, ...cfg }).setDepth(depth);
    // En móvil, la mitad de partículas
    if (LOW) { const full = e.explode.bind(e); e.explode = (n, x, y) => full(Math.ceil(n / 2), x, y); }
    return e;
  };
  const add = { blendMode: 'ADD' };
  return {
    fire: E('p_fire', { speed: { min: 20, max: 170 }, scale: { start: 1.1, end: 0 }, lifespan: { min: 250, max: 650 }, gravityY: -120, ...add }),
    spark: E('p_white', { speed: { min: 60, max: 260 }, scale: { start: 0.35, end: 0 }, lifespan: 300, gravityY: 500, tint: 0xffd98a, ...add }),
    ice: E('p_ice', { speed: { min: 40, max: 230 }, scale: { start: 0.9, end: 0 }, lifespan: 600, gravityY: 180, ...add }),
    bolt: E('p_bolt', { speed: { min: 40, max: 240 }, scale: { start: 0.9, end: 0 }, lifespan: 450, ...add }),
    heal: E('p_green', { speed: { min: 10, max: 60 }, scale: { start: 0.7, end: 0 }, lifespan: 800, gravityY: -90, ...add }),
    blood: E('p_white', { speed: { min: 40, max: 160 }, scale: { start: 0.4, end: 0 }, lifespan: 380, gravityY: 600, tint: 0xc22f5a }),
    smoke: E('p_smoke', { speed: { min: 10, max: 80 }, scale: { start: 0.8, end: 2.2 }, alpha: { start: 0.8, end: 0 }, lifespan: 900, gravityY: -40 }, 1990),
    dust: E('p_smoke', { speed: { min: 6, max: 30 }, scale: { start: 0.4, end: 1.3 }, alpha: { start: 0.45, end: 0 }, lifespan: 700, tint: 0xd8c8c0 }, 260),
    rock: E('rock', { speed: { min: 80, max: 280 }, angle: { min: 200, max: 340 }, rotate: { min: 0, max: 360 }, scale: { start: 1.2, end: 0.4 }, lifespan: 800, gravityY: 700 }),
  };
}
