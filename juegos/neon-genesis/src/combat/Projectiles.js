// Proyectiles pooled (jugador, aliados hackeados y enemigos). Colisión por segmento contra mundo y entidades.
import * as THREE from 'three';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
function segPointDist2(p0, p1, q) { // distancia² del punto q al segmento p0-p1 y t
  _a.copy(p1).sub(p0); const l2 = _a.lengthSq() || 1e-6; let t = _b.copy(q).sub(p0).dot(_a) / l2; t = Math.max(0, Math.min(1, t));
  _c.copy(p0).addScaledVector(_a, t); return _c.distanceToSquared(q);
}

export class Projectiles {
  constructor(game) {
    this.game = game; this.list = []; this.pool = [];
    this.geo = new THREE.SphereGeometry(1, 10, 8);
  }
  _mesh(color) {
    let m = this.pool.pop();
    if (!m) { m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); this.game.render.scene.add(m); }
    m.material.color.set(color).multiplyScalar(2.4); m.visible = true; return m;
  }
  /**
   * o: {pos, dir, speed, damage, team, color, size, stretch, life, pierce, explode, homing, knock, gravity, element, stun,
   *     onHit(p, enemy, point), onExpire(p), kind}
   */
  spawn(o) {
    const p = Object.assign({ speed: 40, damage: 10, team: 'player', color: 0x35e8ff, size: 0.15, stretch: 2.5, life: 2, pierce: 0, explode: 0,
      homing: 0, knock: 3, gravity: 0, element: 'plasma', stun: 0, hit: new Set(), trail: 0.03, tt: 0 }, o);
    p.pos = o.pos.clone(); p.dir = o.dir.clone().normalize(); p.vel = p.dir.clone().multiplyScalar(p.speed);
    p.mesh = this._mesh(p.color); p.mesh.position.copy(p.pos); p.mesh.scale.set(p.size, p.size, p.size * p.stretch);
    this.list.push(p); return p;
  }
  _kill(p, i, expire = true) {
    if (expire) p.onExpire?.(p);
    p.mesh.visible = false; this.pool.push(p.mesh); this.list.splice(i, 1);
  }
  update(dt) {
    const g = this.game, W = g.physics;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]; p.life -= dt; if (p.life <= 0) { this._kill(p, i); continue; }
      // homing
      if (p.homing > 0) {
        const t = p.team === 'enemy' ? g.player.center : g.enemies.nearest(p.pos, 28, p.team === 'player' || p.team === 'ally' ? true : false);
        const tp = t?.isVector3 ? t : t?.center;
        if (tp) { _a.copy(tp).sub(p.pos).normalize(); p.vel.normalize().lerp(_a, Math.min(1, p.homing * dt)).normalize().multiplyScalar(p.speed); }
      }
      if (p.gravity) p.vel.y -= p.gravity * dt;
      p.prev = (p.prev || new THREE.Vector3()).copy(p.pos);
      _b.copy(p.vel).multiplyScalar(dt); const step = _b.length();
      // mundo
      const hit = step > 0 ? W.raycast(p.pos, _a.copy(p.vel).normalize(), step + p.size, (bx) => bx.kind !== 'fence') : null;
      if (hit) { p.pos.copy(hit.point); this._impact(p, null, i, hit); continue; }
      p.pos.add(_b);
      // entidades
      let died = false;
      if (p.team === 'enemy') {
        const pl = g.player;
        if (!pl.dead && segPointDist2(p.prev, p.pos, pl.center) < (pl.radius + p.size) ** 2) {
          g.combat.damagePlayer(p.damage, { from: p.prev, knock: p.knock, source: p.owner }); this._impact(p, null, i, null, true); died = true;
        }
        if (!died) for (const e of g.enemies.list) { // los enemigos hackeados reciben fuego enemigo
          if (!e.alive || !e.ally) continue;
          if (segPointDist2(p.prev, p.pos, e.center) < (e.radius + p.size) ** 2) { g.combat.hitEnemy(e, p.damage * 0.8, { raw: true, knock: p.knock, dir: p.vel }); this._impact(p, null, i, null, true); died = true; break; }
        }
      } else {
        for (const e of g.enemies.list) {
          if (!e.alive || e.ally || p.hit.has(e)) continue;
          if (segPointDist2(p.prev, p.pos, e.center) < (e.radius + p.size) ** 2) {
            p.hit.add(e);
            if (!p.explode) g.combat.hitEnemy(e, p.damage, { knock: p.knock, dir: p.vel, element: p.element, stun: p.stun, raw: p.raw });
            p.onHit?.(p, e, p.pos);
            if (p.pierce-- <= 0) { this._impact(p, e, i, null, true); died = true; break; }
          }
        }
      }
      if (died) continue;
      // visual
      p.mesh.position.copy(p.pos); p.mesh.lookAt(_a.copy(p.pos).add(p.vel));
      p.tt += dt; if (p.tt > p.trail) { p.tt = 0; g.particles.emit(p.pos.x, p.pos.y, p.pos.z, 0, 0, 0, p.color, p.size * 1.6, 0.22, { grow: -0.4 }); }
    }
  }
  _impact(p, enemy, i, hit, skipDamage) {
    const g = this.game;
    g.particles.burst(p.pos, p.color, 8, 5, 0.2, 0.3);
    if (p.explode > 0) g.combat.explosion(p.pos, p.explode, p.damage, p.color, { team: p.team, knock: p.knock, element: p.element, stun: p.stun });
    else if (hit && p.team !== 'enemy') g.audio.sfx3d('impact', p.pos, 0.5);
    p.onHit?.(p, null, p.pos);
    this._kill(p, i, true);
  }
  clear() { for (let i = this.list.length - 1; i >= 0; i--) this._kill(this.list[i], i, false); }
}
