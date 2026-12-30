// Reglas de daño: críticos, combos, sinergias, bloqueo/parada, explosiones, arcos melee, rayos en cadena.
import * as THREE from 'three';

const ELEM_COLOR = { plasma: 0x35e8ff, elec: 0x7fe8ff, grav: 0xc07bff, slash: 0xff7bd0, phys: 0xffffff, fire: 0xff8a3d, energy: 0xffee88 };
const _v = new THREE.Vector3(), _w = new THREE.Vector3();

export class CombatSystem {
  constructor(game) {
    this.game = game; this.combo = 0; this.comboTimer = 0; this.maxCombo = 0; this.buffT = 0; this.kills = 0; this.totalDamage = 0;
  }
  get atkMul() { const g = this.game; return g.party.stat(g.party.activeId, 'atk') * (this.buffT > 0 ? 1.25 : 1) * (1 + Math.min(0.3, this.combo * 0.01)); }
  /** Aplica daño del jugador (o aliados) a un enemigo. Devuelve daño real. */
  hitEnemy(e, base, o = {}) {
    if (!e.alive) return 0;
    const g = this.game, P = g.party, id = P.activeId;
    let d = base * (o.raw ? 1 : this.atkMul);
    let crit = false;
    if (!o.noCrit && !o.raw && Math.random() < P.stat(id, 'crit')) { crit = true; d *= P.stat(id, 'critMult'); }
    if (e.exposed > 0) d *= 1.4;                                           // sinergia: hackeado/expuesto
    let synChain = 0;
    if (o.element === 'elec' && g.skills.inGravityField(e.pos)) { d *= 1.6; synChain = 1; } // sinergia: campo gravitacional + electricidad
    d = Math.max(1, Math.round(d));
    const dir = o.dir ? _v.copy(o.dir).setY(0).normalize() : null;
    const dealt = e.takeDamage(d, { dir, knock: o.knock ?? 2, stun: o.stun || 0, element: o.element || 'phys', crit });
    const col = ELEM_COLOR[o.element || 'plasma'] ?? 0xffffff;
    const hp = e.center;
    g.particles.burst(hp, col, crit ? 14 : 7, crit ? 8 : 5, crit ? 0.3 : 0.2, 0.35);
    g.fx.damageNumber(hp, String(d), crit ? '#ffe45e' : '#ffffff', crit);
    g.audio.sfx3d(crit ? 'crit' : 'hit', hp, 0.8);
    if (!o.noCombo) { this.combo++; this.comboTimer = 2.6; this.maxCombo = Math.max(this.maxCombo, this.combo); g.events.emit('combo', this.combo); }
    this.totalDamage += dealt;
    const gain = dealt * 0.07;
    for (const m of Object.values(P.members)) m.ult = Math.min(100, m.ult + gain * (m === P.active ? 1 : 0.5));
    if (o.hitstop) g.hitstop(o.hitstop);
    if (o.shake) g.cam.shake(o.shake);
    const chainN = (o.element === 'elec' ? P.mod(id, 'chain') : 0) + synChain;
    if (chainN > 0 && !o._inChain) this.chainLightning(e, chainN, d * 0.5);
    if (!e.alive) this._onKill(e);
    return dealt;
  }
  _onKill(e) {
    const g = this.game; this.kills++; g.events.emit('kill', e);
    g.party.addXp(e.def.xp);
    g.cam.shake(0.25);
  }
  /** Rayo que salta entre enemigos cercanos. */
  chainLightning(from, jumps, dmg, range = 9) {
    const g = this.game, hit = new Set([from]); let cur = from;
    for (let i = 0; i < jumps; i++) {
      let best = null, bd = range * range;
      for (const e of g.enemies.list) { if (!e.alive || e.ally || hit.has(e)) continue; const d = e.center.distanceToSquared(cur.center); if (d < bd) { bd = d; best = e; } }
      if (!best) break;
      g.fx.lightning(cur.center, best.center, 0x7fe8ff, 0.18); g.audio.sfx3d('zap', best.center, 0.5);
      this.hitEnemy(best, dmg, { element: 'elec', raw: true, _inChain: true, noCombo: true, stun: 0.4, knock: 1 });
      hit.add(best); cur = best;
    }
  }
  /** Explosión esférica. team: 'player' hace daño a enemigos; 'enemy' al jugador. */
  explosion(pos, radius, dmg, color = 0xffa040, o = {}) {
    const g = this.game;
    g.fx.ring(_w.copy(pos).setY(pos.y + 0.1), color, radius * 1.1, 0.4); g.fx.sphere(pos, color, radius * 0.7, 0.3, 0.55);
    g.particles.burst(pos, color, 22, radius * 3, 0.35, 0.5, 4);
    g.audio.sfx3d('explosion', pos, 1); g.cam.shake(Math.min(0.6, radius * 0.07));
    if (o.team === 'enemy') {
      const pl = g.player; if (pl.center.distanceTo(pos) < radius + pl.radius) g.combat.damagePlayer(dmg, { from: pos, knock: o.knock ?? 6, source: o.source });
      return;
    }
    for (const e of g.enemies.list) {
      if (!e.alive || e.ally) continue;
      const d = e.center.distanceTo(pos); if (d > radius + e.radius) continue;
      const f = 1 - 0.5 * (d / (radius + e.radius));
      this.hitEnemy(e, dmg * f, { knock: o.knock ?? 5, dir: _v.copy(e.center).sub(pos), element: o.element || 'plasma', stun: o.stun || 0, raw: o.raw, noCombo: o.noCombo });
    }
  }
  /** Golpe cuerpo a cuerpo en arco frontal. Devuelve nº de enemigos golpeados. */
  meleeArc(origin, yaw, range, arcDeg, dmg, o = {}) {
    const g = this.game, fx = Math.sin(yaw), fz = Math.cos(yaw), cosA = Math.cos((arcDeg / 2) * Math.PI / 180); let n = 0;
    for (const e of g.enemies.list) {
      if (!e.alive || e.ally) continue;
      const dx = e.pos.x - origin.x, dz = e.pos.z - origin.z, dist = Math.hypot(dx, dz);
      if (dist > range + e.radius || Math.abs(e.center.y - (origin.y + 0.9)) > 2.4 + e.radius) continue;
      if (dist > 0.01 && (dx * fx + dz * fz) / dist < cosA && dist > e.radius + 0.4) continue;
      this.hitEnemy(e, dmg, { ...o, dir: _v.set(fx, 0, fz) }); n++;
    }
    return n;
  }
  /** Daño al jugador. Gestiona invulnerabilidad, bloqueo y parada. */
  damagePlayer(amount, o = {}) {
    const g = this.game, p = g.player, P = g.party, m = P.active;
    if (p.dead || p.invuln > 0 || g.state !== 'playing' || p.ultActive) return 0;
    let d = Math.max(1, amount - P.stat(m.id, 'def'));
    if (p.blocking && o.from) {
      const dx = o.from.x - p.pos.x, dz = o.from.z - p.pos.z, l = Math.hypot(dx, dz) || 1;
      if ((dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / l > -0.2) {
        if (p.blockTime < 0.26) { // PARADA perfecta
          g.fx.ring(_v.copy(p.pos).setY(p.pos.y + 1), 0xffffff, 3, 0.35); g.fx.sphere(_v, 0xffffff, 1.4, 0.2);
          g.particles.burst(_v, 0xffffff, 16, 8, 0.3, 0.4); g.audio.sfx('parry'); g.hitstop(0.09); g.render.fx.flash = 0.25;
          if (o.source?.stun) o.source.stun(1.4); g.ui.floatText('¡PARADA!', '#ffffff');
          m.energy = Math.min(P.stat(m.id, 'maxEnergy'), m.energy + (P.mod(m.id, 'blockReduce') > 0 ? 25 : 12));
          m.ult = Math.min(100, m.ult + 6); p.invuln = 0.3; return 0;
        }
        d *= 1 - Math.min(0.9, 0.62 + P.mod(m.id, 'blockReduce')); g.audio.sfx('block');
        g.particles.burst(_v.copy(p.pos).setY(p.pos.y + 1), 0x9fd8ff, 8, 5, 0.2, 0.3);
      }
    }
    d = Math.max(1, Math.round(d)); m.hp -= d; p.invuln = 0.55; this.combo = 0;
    p.onHurt(o.from, o.knock ?? 3, d);
    g.render.fx.hit = 1; g.cam.shake(0.45); g.hitstop(0.05); g.audio.sfx('hurt');
    g.events.emit('playerHit', d);
    if (m.hp <= 0) { m.hp = 0; g.playerDown(); }
    return d;
  }
  update(dt) {
    if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) { this.combo = 0; this.game.events.emit('combo', 0); } }
    if (this.buffT > 0) this.buffT -= dt;
  }
}
