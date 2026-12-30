import { W, FIELD } from '../config.js';
import { audio } from '../systems/audio.js';

// Hechizos y habilidades especiales. s = GameScene
export function castFire(s, x, y) {
  const st = s.stats.fire;
  audio.play('fire');
  const m = s.add.image(x - 240, -60, 'orb_fire').setScale(2.4).setBlendMode('ADD').setDepth(2100);
  s.tweens.add({
    targets: m, x, y, duration: 430, ease: 'Quad.in',
    onUpdate: () => s.fx.fire.emitParticleAt(m.x, m.y, 3),
    onComplete: () => {
      m.destroy();
      s.explode(x, y, st.radius, st.dmg, 'fire', (e) => { e.burn = st.dur; e.burnDps = st.dmg * 0.16; });
    },
  });
}

function shardAt(s, x, y, h = 1) {
  const sh = s.add.image(x, y, 'shard').setOrigin(0.5, 1).setDepth(y).setScale(h, 0);
  s.tweens.add({ targets: sh, scaleY: h * (0.8 + Math.random() * 0.5), duration: 140, ease: 'Back.out' });
  s.tweens.add({ targets: sh, alpha: 0, delay: 800, duration: 500, onComplete: () => sh.destroy() });
}

function chill(s, e, dur) {
  const k = e.boss ? 0.35 : 1;
  e.freeze = Math.max(e.freeze, dur * k);
  e.slow = Math.max(e.slow, (dur + 2.5) * k);
}

export function castIce(s, x, y) {
  const st = s.stats.ice;
  audio.play('ice');
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * st.radius;
    s.time.delayedCall(i * 16, () => shardAt(s, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55 + 30, 0.8 + Math.random() * 0.5));
  }
  s.ring(x, y, st.radius, 0x9fe4ff);
  s.decal(x, y + 24, st.radius, 0xbfeaff, 0.5);
  s.fx.ice.explode(50, x, y);
  s.inRadius(x, y, st.radius).forEach((e) => { chill(s, e, st.dur); s.damage(e, st.dmg, 'ice'); });
}

export function lightning(s, x1, y1, x2, y2) {
  const g = s.add.graphics().setDepth(2200).setBlendMode('ADD');
  const pts = [{ x: x1, y: y1 }];
  for (let i = 1; i < 9; i++) pts.push({ x: x1 + ((x2 - x1) * i) / 9 + (Math.random() - 0.5) * 40, y: y1 + ((y2 - y1) * i) / 9 + (Math.random() - 0.5) * 30 });
  pts.push({ x: x2, y: y2 });
  [[16, 0x7a3ad0, 0.45], [7, 0xb98cff, 0.9], [2.5, 0xffffff, 1]].forEach(([w, c, a]) => g.lineStyle(w, c, a).strokePoints(pts));
  s.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
  s.fx.bolt.explode(12, x2, y2);
  s.flash(x2, y2, 2.4, 0xc8a0ff);
}

export function castBolt(s, x, y, st = s.stats.bolt) {
  audio.play('bolt');
  const hit = new Set();
  let from = { x: x + (Math.random() - 0.5) * 80, y: -20 }, at = { x, y }, reach = st.radius * 0.75, dmg = st.dmg;
  for (let i = 0; i < st.chain; i++) {
    let best = null, bd = reach;
    for (const e of s.enemies) {
      const b = e.box, d = Math.hypot(b.x - at.x, b.y - at.y);
      if (!hit.has(e) && d < bd) { bd = d; best = e; }
    }
    if (!best) { if (i === 0) lightning(s, from.x, from.y, x, y); break; }
    const b = best.box;
    lightning(s, from.x, from.y, b.x, b.y);
    hit.add(best);
    best.stun = Math.max(best.stun, st.dur * (best.boss ? 0.25 : 1));
    s.damage(best, dmg, 'bolt');
    from = at = { x: b.x, y: b.y }; reach = st.radius; dmg *= 0.85;
  }
  s.cameras.main.shake(120, 0.004);
}

const every = (s, n, gap, fn) => { for (let i = 0; i < n; i++) s.time.delayedCall(i * gap, () => !s.over && fn(i)); };
const anyPoint = (s) => {
  const e = s.enemies[Math.floor(Math.random() * s.enemies.length)];
  return e && Math.random() < 0.75 ? { x: e.box.x, y: e.box.y } : { x: 320 + Math.random() * (W - 340), y: FIELD.top + Math.random() * (FIELD.bottom - FIELD.top) - 40 };
};

export const SKILL_CAST = {
  s_rain(s, lvl, x) {
    audio.play('shoot');
    every(s, 30 + lvl * 8, 45, (i) => {
      if (i % 4 === 0) audio.play('shoot');
      const tx = x + (Math.random() - 0.5) * 320;
      s.spawnArrow(tx - 130, -20, 330, 900, { g: 300, dmg: s.stats.bow.dmg * (0.7 + lvl * 0.15), type: s.arrowType, extra: true, floor: FIELD.top + Math.random() * 300 });
    });
  },
  s_nova(s, lvl) {
    audio.play('explode');
    s.cameras.main.flash(250, 255, 120, 30); s.cameras.main.shake(500, 0.01);
    every(s, 9, 75, (i) => { for (let y = FIELD.top; y <= FIELD.bottom; y += 75) s.fx.fire.explode(8, 300 + i * 120, y - 30); });
    every(s, 1, 0, () => [...s.enemies].forEach((e) => { e.burn = 4; e.burnDps = 14 + 8 * lvl; s.damage(e, (90 + 45 * lvl) * s.power('fire'), 'fire'); }));
  },
  s_storm(s, lvl) {
    every(s, 14 + lvl * 3, 190, () => { const p = anyPoint(s); castBolt(s, p.x, p.y, { dmg: (45 + 14 * lvl) * s.power('bolt'), radius: 150, dur: 0.5, chain: 2 }); });
  },
  s_blizzard(s, lvl) {
    const fog = s.add.rectangle(W / 2, 360, W, 720, 0x9fdcff, 0).setDepth(1900);
    s.tweens.add({ targets: fog, fillAlpha: 0.28, yoyo: true, hold: 1800, duration: 350, onComplete: () => fog.destroy() });
    every(s, 45, 55, () => { const p = anyPoint(s); shardAt(s, p.x, p.y + 40, 0.7 + Math.random()); s.fx.ice.explode(5, p.x, p.y); });
    every(s, 6, 420, () => { audio.play('ice'); [...s.enemies].forEach((e) => { chill(s, e, 1.2 + lvl * 0.3); s.damage(e, (8 + 5 * lvl) * s.power('ice'), 'ice', { silent: true }); }); });
  },
  s_shield(s, lvl) { audio.play('ice'); s.shieldT = 4 + lvl * 1.2; },
  s_heal(s, lvl) {
    audio.play('coin');
    const amount = s.maxHp * (0.18 + 0.05 * lvl);
    every(s, 10, 250, () => { s.hp = Math.min(s.maxHp, s.hp + amount / 10); s.fx.heal.explode(10, 40 + Math.random() * 190, 250 + Math.random() * 320); });
  },
};
