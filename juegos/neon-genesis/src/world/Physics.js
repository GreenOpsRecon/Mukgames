// Mundo de colisión AABB ligero: cuerpos con cilindro-caja, step-up, plataformas móviles,
// superficies escalables y raycast. Gravedad consistente para jugador y enemigos.
import * as THREE from 'three';

export const GRAVITY = 32;

export class Box {
  constructor(min, max, o = {}) {
    this.min = min.clone(); this.max = max.clone();
    this.climb = !!o.climb; this.kind = o.kind || 'solid'; this.name = o.name || '';
    this.delta = new THREE.Vector3(); this.enabled = true; this.mesh = o.mesh || null;
    this.oneWay = false; this.ref = o.ref || null;
  }
  static fromCenter(cx, cy, cz, sx, sy, sz, o) {
    return new Box(new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2), new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2), o);
  }
}

export class PhysicsWorld {
  constructor() { this.boxes = []; this.movers = []; }
  add(b) { this.boxes.push(b); return b; }
  remove(b) { const i = this.boxes.indexOf(b); if (i >= 0) this.boxes.splice(i, 1); }

  /**
   * Mueve un cuerpo {pos(pies), r, h, vel, onGround, groundBox, wallHit}. Resuelve por ejes con step-up.
   * delta = desplazamiento deseado (m).
   */
  move(body, dx, dy, dz, { step = 0.45 } = {}) {
    const p = body.pos, r = body.r, h = body.h;
    body.wallHit = null; body.hitCeiling = false;
    // X
    if (dx) {
      p.x += dx;
      for (const b of this.boxes) {
        if (!b.enabled || !this._ov(p, r, h, b)) continue;
        if (this._tryStep(body, b, step)) continue;
        if (dx > 0) p.x = b.min.x - r - 1e-4; else p.x = b.max.x + r + 1e-4;
        body.wallHit = b; if (body.vel) body.vel.x = 0;
      }
    }
    if (dz) {
      p.z += dz;
      for (const b of this.boxes) {
        if (!b.enabled || !this._ov(p, r, h, b)) continue;
        if (this._tryStep(body, b, step)) continue;
        if (dz > 0) p.z = b.min.z - r - 1e-4; else p.z = b.max.z + r + 1e-4;
        body.wallHit = b; if (body.vel) body.vel.z = 0;
      }
    }
    body.onGround = false; body.groundBox = null;
    if (dy) {
      p.y += dy;
      for (const b of this.boxes) {
        if (!b.enabled || !this._ov(p, r, h, b)) continue;
        if (dy < 0) { p.y = b.max.y; body.onGround = true; body.groundBox = b; if (body.vel) body.vel.y = 0; }
        else { p.y = b.min.y - h - 1e-4; body.hitCeiling = true; if (body.vel) body.vel.y = Math.min(0, body.vel.y); }
      }
    }
    // "Pegado" al suelo cuando se está justo encima de algo (evita parpadeo de onGround).
    if (!body.onGround && dy <= 0 && body.vel && body.vel.y <= 0.01) {
      const g = this.groundBelow(p, r, 0.06);
      if (g) { p.y = g.max.y; body.onGround = true; body.groundBox = g; body.vel.y = 0; }
    }
  }
  _ov(p, r, h, b) {
    return p.x + r > b.min.x && p.x - r < b.max.x && p.z + r > b.min.z && p.z - r < b.max.z && p.y + h > b.min.y + 1e-4 && p.y < b.max.y - 1e-4;
  }
  _tryStep(body, b, step) {
    if (!body.onGround && !body.canStepAir) return false;
    const top = b.max.y;
    if (top - body.pos.y > step || top - body.pos.y <= 0) return false;
    // Hay espacio encima del escalón?
    const old = body.pos.y; body.pos.y = top + 0.001;
    for (const o of this.boxes) { if (o !== b && o.enabled && this._ov(body.pos, body.r, body.h, o)) { body.pos.y = old; return false; } }
    return true;
  }
  groundBelow(p, r, maxDist) {
    let best = null, by = -1e9;
    for (const b of this.boxes) {
      if (!b.enabled) continue;
      if (p.x + r > b.min.x && p.x - r < b.max.x && p.z + r > b.min.z && p.z - r < b.max.z && b.max.y <= p.y + 0.02 && b.max.y >= p.y - maxDist && b.max.y > by) { best = b; by = b.max.y; }
    }
    return best;
  }
  /** Altura de suelo bajo un punto (para sombras/aterrizaje, IA). */
  groundHeight(x, z, fromY = 1e3) {
    let by = -Infinity;
    for (const b of this.boxes) { if (b.enabled && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= fromY && b.max.y > by) by = b.max.y; }
    return by;
  }
  /** Superficie escalable cercana al cuerpo en dirección (nx,nz) normalizada. */
  findClimb(p, r, h, dirx, dirz, reach = 0.35) {
    const px = p.x + dirx * (r + reach), pz = p.z + dirz * (r + reach);
    for (const b of this.boxes) {
      if (!b.enabled || !b.climb) continue;
      if (px > b.min.x - 0.05 && px < b.max.x + 0.05 && pz > b.min.z - 0.05 && pz < b.max.z + 0.05 && p.y + h * 0.7 > b.min.y && p.y < b.max.y) {
        // normal de la cara contra la que se apoya
        const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
        const ex = (b.max.x - b.min.x) / 2, ez = (b.max.z - b.min.z) / 2;
        const rx = (p.x - cx) / ex, rz = (p.z - cz) / ez;
        const n = new THREE.Vector3();
        if (Math.abs(rx) > Math.abs(rz)) n.set(Math.sign(rx), 0, 0); else n.set(0, 0, Math.sign(rz));
        return { box: b, normal: n };
      }
    }
    return null;
  }
  /** Raycast contra cajas (método slab). Devuelve {dist, point, normal, box} o null. */
  raycast(o, d, maxDist = 100, filter = null) {
    let best = null;
    for (const b of this.boxes) {
      if (!b.enabled || (filter && !filter(b))) continue;
      let tmin = 0, tmax = maxDist, nx = 0, ny = 0, nz = 0, ok = true;
      for (let a = 0; a < 3; a++) {
        const oa = a === 0 ? o.x : a === 1 ? o.y : o.z, da = a === 0 ? d.x : a === 1 ? d.y : d.z;
        const mn = a === 0 ? b.min.x : a === 1 ? b.min.y : b.min.z, mx = a === 0 ? b.max.x : a === 1 ? b.max.y : b.max.z;
        if (Math.abs(da) < 1e-8) { if (oa < mn || oa > mx) { ok = false; break; } continue; }
        let t1 = (mn - oa) / da, t2 = (mx - oa) / da, s = -1;
        if (t1 > t2) { const t = t1; t1 = t2; t2 = t; s = 1; }
        if (t1 > tmin) { tmin = t1; nx = a === 0 ? s : 0; ny = a === 1 ? s : 0; nz = a === 2 ? s : 0; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) { ok = false; break; }
      }
      if (ok && tmin >= 0 && tmin <= maxDist && (!best || tmin < best.dist)) best = { dist: tmin, box: b, normal: new THREE.Vector3(nx, ny, nz) };
    }
    if (best) best.point = o.clone().addScaledVector(d, best.dist);
    return best;
  }
  /** ¿El cuerpo (pos,r,h) solapa alguna caja? (para comprobar si puede ponerse de pie) */
  overlaps(p, r, h) { for (const b of this.boxes) if (b.enabled && this._ov(p, r, h, b)) return true; return false; }
  /** ¿Punto dentro de alguna caja sólida? */
  pointInside(p) { for (const b of this.boxes) if (b.enabled && p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) return b; return null; }
}

/** Plataforma móvil: oscila entre dos puntos; actualiza la caja y su mesh; el delta arrastra al jugador. */
export class MovingPlatform {
  constructor(world, mesh, size, a, b, { speed = 3, wait = 0.6, phase = 0 } = {}) {
    this.mesh = mesh; this.a = a.clone(); this.b = b.clone(); this.speed = speed; this.wait = wait;
    this.size = size.clone(); this.t = phase; this.dir = 1; this.timer = 0;
    this.len = a.distanceTo(b);
    this.box = Box.fromCenter(a.x, a.y, a.z, size.x, size.y, size.z, { kind: 'moving' });
    this.box.mesh = mesh; world.add(this.box);
    this.pos = a.clone(); this._apply();
  }
  _apply() {
    this.pos.lerpVectors(this.a, this.b, this.t);
    const s = this.size;
    const old = this.box.min.clone();
    this.box.min.set(this.pos.x - s.x / 2, this.pos.y - s.y / 2, this.pos.z - s.z / 2);
    this.box.max.set(this.pos.x + s.x / 2, this.pos.y + s.y / 2, this.pos.z + s.z / 2);
    this.box.delta.copy(this.box.min).sub(old);
    this.mesh.position.copy(this.pos);
  }
  update(dt) {
    if (this.timer > 0) { this.timer -= dt; this.box.delta.set(0, 0, 0); return; }
    this.t += (this.speed * dt / Math.max(0.01, this.len)) * this.dir;
    if (this.t >= 1) { this.t = 1; this.dir = -1; this.timer = this.wait; }
    else if (this.t <= 0) { this.t = 0; this.dir = 1; this.timer = this.wait; }
    this._apply();
  }
}
