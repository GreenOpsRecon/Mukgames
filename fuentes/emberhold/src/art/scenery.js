import { TAU, poly, orb, limb, glow, canvasTexture } from './draw.js';

// Flechas, proyectiles, partículas y defensas
export function makeFxTextures(scene) {
  const arrow = (key, head, trail) => canvasTexture(scene, key, 64, 18, (c) => {
    if (trail) glow(c, 50, 9, 14, trail);
    limb(c, [[8, 9], [50, 9]], 2.6, '#c79a5a');
    poly(c, [[46, 3], [63, 9], [46, 15], [50, 9]], head, '#1a0e14', 1.5);
    poly(c, [[1, 2], [15, 9], [9, 9]], trail ? trail.slice(0, 7) : '#d8433a', null);
    poly(c, [[1, 16], [15, 9], [9, 9]], trail ? trail.slice(0, 7) : '#d8433a', null);
  });
  arrow('ar_normal', '#dfe6f2'); arrow('ar_fire', '#ffd23a', '#ff6a1acc'); arrow('ar_frost', '#dffaff', '#6fd8ffcc');
  arrow('ar_pierce', '#d9b8ff', '#a86affcc'); arrow('ar_bomb', '#ff5a5a', '#ff3a3acc');
  const dot = (key, r, inner, outer) => canvasTexture(scene, key, r * 2, r * 2, (c) => {
    const g = c.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, inner); g.addColorStop(0.45, outer); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, r * 2, r * 2);
  });
  canvasTexture(scene, 'scorch', 128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 46; i++) { const a = i * 2.4, d = 30 + (i % 7) * 4.5; c.beginPath(); c.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 3 + (i % 5), 0, TAU); c.fill(); }
  });
  dot('p_white', 16, '#ffffff', 'rgba(255,255,255,.55)');
  dot('p_fire', 24, '#fff6c0', 'rgba(255,120,20,.85)');
  dot('p_ice', 16, '#ffffff', 'rgba(110,200,255,.8)');
  dot('p_bolt', 16, '#ffffff', 'rgba(170,120,255,.85)');
  dot('p_smoke', 24, 'rgba(60,40,60,.7)', 'rgba(40,24,44,.4)');
  dot('p_green', 16, '#eaffea', 'rgba(70,230,120,.8)');
  dot('orb_fire', 20, '#fff6c0', '#ff5a10');
  dot('orb_hex', 20, '#ffffff', '#b040ff');
  canvasTexture(scene, 'shard', 34, 80, (c) => {
    poly(c, [[17, 2], [30, 46], [22, 78], [10, 78], [3, 46]], '#9fdcff', '#3b7fb8', 2);
    poly(c, [[17, 2], [17, 78], [10, 78], [3, 46]], '#e4f8ff', null);
  });
  canvasTexture(scene, 'rock', 24, 24, (c) => poly(c, [[4, 6], [15, 2], [22, 12], [16, 22], [5, 19]], '#6a6072'));
  canvasTexture(scene, 'coin', 26, 26, (c) => { orb(c, 13, 13, 11, 11, '#f2b42c'); orb(c, 13, 13, 6, 6, '#ffd86a'); });
  canvasTexture(scene, 'gem', 26, 30, (c) => { poly(c, [[13, 1], [24, 11], [13, 29], [2, 11]], '#59b8ff'); poly(c, [[13, 1], [13, 29], [2, 11]], '#b8e6ff', null); });
  canvasTexture(scene, 'shadow', 100, 30, (c) => { c.save(); c.scale(1, 0.3); glow(c, 50, 50, 50, 'rgba(0,0,0,.65)'); c.restore(); });
  canvasTexture(scene, 'trap', 80, 34, (c) => {
    c.strokeStyle = '#ffb13d'; c.lineWidth = 3; c.beginPath(); c.ellipse(40, 17, 36, 14, 0, 0, TAU); c.stroke();
    c.beginPath(); c.ellipse(40, 17, 22, 8, 0, 0, TAU); c.stroke();
    poly(c, [[40, 5], [56, 24], [24, 24]], null, '#ffe08a', 2); glow(c, 40, 17, 30, '#ff8a2a77');
  });
}
