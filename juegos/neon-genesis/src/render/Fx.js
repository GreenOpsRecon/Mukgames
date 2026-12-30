// Efectos de mayor nivel: rayos, haces, ondas expansivas, números de daño. Todo pooled.
import * as THREE from 'three';

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false };
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);

export class Fx {
  constructor(game) {
    this.game = game; this.scene = game.render.scene;
    this.active = [];
    this.pools = { line: [], beam: [], ring: [], sphere: [], slash: [] };
    this.layer = document.getElementById('fxlayer');
    this.nums = []; this.numPool = [];
    this.geo = {
      beam: new THREE.CylinderGeometry(1, 1, 1, 8, 1, true),
      ring: new THREE.RingGeometry(0.85, 1, 40),
      sphere: new THREE.SphereGeometry(1, 20, 14),
    };
    this.geo.ring.rotateX(-Math.PI / 2);
    const arc = Math.PI * 0.9; this.geo.slash = new THREE.RingGeometry(0.45, 1, 28, 1, -Math.PI / 2 - arc / 2, arc); this.geo.slash.rotateX(-Math.PI / 2);
  }
  _get(kind, make) { return this.pools[kind].pop() || make(); }
  _put(kind, obj) { obj.visible = false; this.pools[kind].push(obj); }
  _add(kind, obj, life, upd) { obj.visible = true; this.active.push({ kind, obj, life, max: life, upd }); }

  /** Rayo quebrado entre dos puntos. */
  lightning(a, b, color = 0x66ddff, life = 0.14, segs = 9, jitter = 0.55) {
    const l = this._get('line', () => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 3), 3));
      const m = new THREE.Line(g, new THREE.LineBasicMaterial({ color, ...ADD })); m.frustumCulled = false; this.scene.add(m); return m;
    });
    l.material.color.set(color).multiplyScalar(2.2);
    const p = l.geometry.attributes.position; const n = Math.min(segs, 11);
    l.geometry.setDrawRange(0, n + 1);
    for (let i = 0; i <= n; i++) {
      const t = i / n; const j = i === 0 || i === n ? 0 : jitter;
      p.setXYZ(i, a.x + (b.x - a.x) * t + (Math.random() - 0.5) * j, a.y + (b.y - a.y) * t + (Math.random() - 0.5) * j, a.z + (b.z - a.z) * t + (Math.random() - 0.5) * j);
    }
    p.needsUpdate = true;
    this._add('line', l, life);
    this.game.particles.burst(b, color, 4, 3, 0.18, 0.25);
    return l;
  }
  /** Haz recto brillante (rifle, láser). */
  beam(a, b, color = 0x66ddff, width = 0.08, life = 0.18) {
    const m = this._get('beam', () => { const mm = new THREE.Mesh(this.geo.beam, new THREE.MeshBasicMaterial({ color, ...ADD, side: THREE.DoubleSide })); this.scene.add(mm); return mm; });
    m.material.color.set(color).multiplyScalar(2.4);
    const len = a.distanceTo(b); m.position.copy(a).lerp(b, 0.5);
    _v.copy(b).sub(a).normalize(); m.quaternion.setFromUnitVectors(_up, _v);
    m.scale.set(width, len, width);
    this._add('beam', m, life, (o, t) => { o.scale.x = o.scale.z = width * t; });
    return m;
  }
  /** Onda expansiva horizontal sobre el suelo. */
  ring(pos, color = 0x66ddff, radius = 6, life = 0.45, thick = 1) {
    const m = this._get('ring', () => { const mm = new THREE.Mesh(this.geo.ring, new THREE.MeshBasicMaterial({ color, ...ADD, side: THREE.DoubleSide })); this.scene.add(mm); return mm; });
    m.material.color.set(color).multiplyScalar(2); m.position.copy(pos); m.rotation.set(0, 0, 0);
    this._add('ring', m, life, (o, t) => { const s = radius * (1 - t * t) + 0.01; o.scale.set(s, thick, s); o.material.opacity = t; });
    return m;
  }
  /** Esfera de energía expansiva. */
  sphere(pos, color = 0xffffff, radius = 3, life = 0.35, opacity = 0.7) {
    const m = this._get('sphere', () => { const mm = new THREE.Mesh(this.geo.sphere, new THREE.MeshBasicMaterial({ color, ...ADD })); this.scene.add(mm); return mm; });
    m.material.color.set(color).multiplyScalar(1.6); m.position.copy(pos);
    this._add('sphere', m, life, (o, t) => { const s = radius * (1 - t * t * 0.9); o.scale.setScalar(s); o.material.opacity = t * opacity; });
    return m;
  }
  /** Arco de corte melee (combo 0/1 horizontales inclinados, 2 vertical). */
  slash(pos, yaw, combo, color = 0xff7bd0, range = 3) {
    const m = this._get('slash', () => { const mm = new THREE.Mesh(this.geo.slash, new THREE.MeshBasicMaterial({ color, ...ADD, side: THREE.DoubleSide })); mm.rotation.order = 'YZX'; this.scene.add(mm); return mm; });
    m.material.color.set(color).multiplyScalar(2.2);
    m.position.set(pos.x + Math.sin(yaw) * 0.4, pos.y + 1.1, pos.z + Math.cos(yaw) * 0.4);
    const tilt = combo === 0 ? 0.4 : combo === 1 ? -0.4 : Math.PI / 2;
    m.rotation.set(0, yaw, tilt);
    this._add('slash', m, 0.22, (o, t) => { const s = range * (0.7 + (1 - t) * 0.45); o.scale.set(s, s, s); o.material.opacity = t; });
  }
  /** Texto de daño flotante (DOM, pooled). */
  damageNumber(pos, text, color = '#fff', crit = false) {
    let el = this.numPool.pop();
    if (!el) { el = document.createElement('div'); el.className = 'dmgnum'; this.layer.appendChild(el); }
    el.textContent = text; el.style.color = color; el.classList.toggle('crit', crit); el.style.display = 'block';
    this.nums.push({ el, pos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.2, (Math.random() - 0.5) * 0.8)), t: 0, vx: (Math.random() - 0.5) * 40 });
    if (this.nums.length > 40) { const o = this.nums.shift(); o.el.style.display = 'none'; this.numPool.push(o.el); }
  }
  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const a = this.active[i]; a.life -= dt;
      const t = Math.max(0, a.life / a.max);
      if (a.kind === 'line') a.obj.material.opacity = t;
      a.upd?.(a.obj, t);
      if (a.life <= 0) { this._put(a.kind, a.obj); this.active.splice(i, 1); }
    }
    const cam = this.game.render.camera; const w = innerWidth, h = innerHeight;
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i]; n.t += dt;
      if (n.t > 0.9) { n.el.style.display = 'none'; this.numPool.push(n.el); this.nums.splice(i, 1); continue; }
      _v.copy(n.pos); _v.y += n.t * 1.6; _v.project(cam);
      if (_v.z > 1) { n.el.style.display = 'none'; continue; }
      n.el.style.display = 'block';
      n.el.style.transform = `translate(${(_v.x * 0.5 + 0.5) * w + n.vx * n.t}px, ${(-_v.y * 0.5 + 0.5) * h}px) translate(-50%,-50%) scale(${n.t < 0.12 ? 0.6 + n.t * 5 : 1})`;
      n.el.style.opacity = Math.min(1, (0.9 - n.t) * 3);
    }
  }
}
