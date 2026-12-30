// Minimapa circular rotatorio y mapa completo. Capa estática pre-renderizada desde los colliders del nivel.
import * as THREE from 'three';

const HUB_BOUNDS = { x0: -76, x1: 76, z0: -222, z1: 42 };
let BOUNDS = HUB_BOUNDS, S = 3; // px por metro (cambia por nivel)
export class MapRenderer {
  constructor(game) { this.game = game; this.static = null; }
  _build() {
    const L = this.game.level; BOUNDS = L.bounds || HUB_BOUNDS; S = L.mapScale || 3; this.forLevel = L; const W = (BOUNDS.x1 - BOUNDS.x0) * S, H = (BOUNDS.z1 - BOUNDS.z0) * S; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#080620'; g.fillRect(0, 0, W, H); const X = (x) => (x - BOUNDS.x0) * S, Z = (z) => (z - BOUNDS.z0) * S;
    const col = { g: '#2b2670', b: '#161338', c: '#2fe07a', s: '#4a46a0' };
    for (const k of ['g', 'b', 's', 'c']) for (const b of L.kit.minimap) { if (b.kind !== k) continue; g.fillStyle = col[k]; g.fillRect(X(b.x0), Z(b.z0), (b.x1 - b.x0) * S, (b.z1 - b.z0) * S); if (k === 'b') { g.strokeStyle = '#6a5cff'; g.lineWidth = 1; g.strokeRect(X(b.x0), Z(b.z0), (b.x1 - b.x0) * S, (b.z1 - b.z0) * S); } }
    if (!L.bounds) { // cañón: patrón de vacío (solo Neo Tokyo)
    g.fillStyle = 'rgba(160,70,255,.18)'; for (let y = Z(-104); y < Z(-62); y += 6) g.fillRect(X(-34), y, 68 * S, 2);
    g.font = 'bold 14px sans-serif'; g.fillStyle = 'rgba(255,255,255,.35)'; g.textAlign = 'center'; for (const [t, x, z] of [['PLAZA GÉNESIS', 0, 20], ['CALLE KUROGANE', 0, -40], ['CAÑÓN', 0, -83], ['DISTRITO INDUSTRIAL', 0, -122], ['ARENA', 0, -180]]) g.fillText(t, X(x), Z(z));
    }
    this.static = c;
  }
  _markers(ctx, toXY, rScale = 1) {
    const g = this.game, L = g.level, colors = { quest: '#ffe45e', shard: '#ff4fa8', node: '#6bff9e', shop: '#35d8ff', chest: '#ffd84a' };
    for (const m of L.markers()) { const [x, y] = toXY(m.pos); ctx.fillStyle = colors[m.type]; ctx.beginPath(); if (m.type === 'quest') { ctx.moveTo(x, y - 9 * rScale); ctx.lineTo(x + 7 * rScale, y); ctx.lineTo(x, y + 9 * rScale); ctx.lineTo(x - 7 * rScale, y); } else ctx.arc(x, y, 4 * rScale, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ff4040'; for (const e of g.enemies.list) { if (!e.alive || e.ally || e.sleeping && e.pos.distanceTo(g.player.pos) > 35) continue; const [x, y] = toXY(e.pos); ctx.beginPath(); ctx.arc(x, y, 3 * rScale, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#6bff9e'; for (const e of g.enemies.list) { if (!e.alive || !e.ally) continue; const [x, y] = toXY(e.pos); ctx.beginPath(); ctx.arc(x, y, 3 * rScale, 0, 7); ctx.fill(); }
  }
  drawMini(ctx, size) {
    if (!this.static || this.forLevel !== this.game.level) this._build(); const g = this.game, p = g.player.pos; const k = size / 2, scale = 2.3 / S * 1.0; // metros visibles ~ 80
    ctx.save(); ctx.clearRect(0, 0, size, size); ctx.translate(k, k); ctx.rotate(g.cam.yaw - Math.PI); const z = 1.25; ctx.scale(z, z);
    const X = (x) => (x - BOUNDS.x0) * S, Zp = (zz) => (zz - BOUNDS.z0) * S; ctx.translate(-X(p.x), -Zp(p.z)); ctx.drawImage(this.static, 0, 0);
    this._markers(ctx, (v) => [X(v.x), Zp(v.z)], 1.8); ctx.restore();
    // jugador (siempre apuntando arriba)
    ctx.save(); ctx.translate(k, k); ctx.fillStyle = '#fff'; ctx.shadowColor = '#35d8ff'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(9, 10); ctx.lineTo(0, 5); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  drawFull(canvas) {
    if (!this.static || this.forLevel !== this.game.level) this._build(); const g = this.game, p = g.player.pos; const s = this.static; canvas.width = s.width; canvas.height = s.height; canvas.style.height = '70vh'; canvas.style.width = 'auto';
    const ctx = canvas.getContext('2d'); ctx.drawImage(s, 0, 0); const X = (x) => (x - BOUNDS.x0) * S, Zp = (zz) => (zz - BOUNDS.z0) * S; this._markers(ctx, (v) => [X(v.x), Zp(v.z)], 2.2);
    ctx.save(); ctx.translate(X(p.x), Zp(p.z)); ctx.rotate(-g.player.yaw + Math.PI); ctx.fillStyle = '#fff'; ctx.shadowColor = '#35d8ff'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(11, 12); ctx.lineTo(0, 6); ctx.lineTo(-11, 12); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}
