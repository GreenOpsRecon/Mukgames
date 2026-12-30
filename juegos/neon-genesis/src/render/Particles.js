// Sistema de partículas pooled: un solo InstancedMesh aditivo con billboards (1 draw call).
import * as THREE from 'three';

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.7)');
  gr.addColorStop(0.6, 'rgba(255,255,255,0.15)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const _c = new THREE.Color();

export class ParticleSystem {
  constructor(scene, max = 1600) {
    this.max = max; this.n = 0;
    this.px = new Float32Array(max * 3); this.vx = new Float32Array(max * 3);
    this.life = new Float32Array(max); this.maxLife = new Float32Array(max);
    this.size = new Float32Array(max); this.grow = new Float32Array(max);
    this.grav = new Float32Array(max); this.drag = new Float32Array(max);
    this.col = new Float32Array(max * 3);
    const mat = new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, max);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 10;
    scene.add(this.mesh);
  }
  setMax(m) { this.cap = Math.min(m, this.max); }
  emit(x, y, z, vx, vy, vz, color, size = 0.3, life = 0.6, { grow = 0, gravity = 0, drag = 0 } = {}) {
    const cap = this.cap || this.max;
    if (this.n >= cap) return;
    const i = this.n++; const i3 = i * 3;
    this.px[i3] = x; this.px[i3 + 1] = y; this.px[i3 + 2] = z;
    this.vx[i3] = vx; this.vx[i3 + 1] = vy; this.vx[i3 + 2] = vz;
    _c.set(color);
    this.col[i3] = _c.r * 1.6; this.col[i3 + 1] = _c.g * 1.6; this.col[i3 + 2] = _c.b * 1.6;
    this.size[i] = size; this.life[i] = life; this.maxLife[i] = life; this.grow[i] = grow; this.grav[i] = gravity; this.drag[i] = drag;
  }
  /** Explosión esférica de chispas. */
  burst(pos, color, count = 12, speed = 6, size = 0.25, life = 0.5, gravity = 0) {
    for (let i = 0; i < count; i++) {
      const th = Math.random() * 6.283, ph = Math.acos(2 * Math.random() - 1), s = speed * (0.3 + Math.random() * 0.7);
      this.emit(pos.x, pos.y, pos.z, Math.sin(ph) * Math.cos(th) * s, Math.cos(ph) * s, Math.sin(ph) * Math.sin(th) * s,
        color, size * (0.5 + Math.random()), life * (0.6 + Math.random() * 0.6), { gravity, drag: 2 });
    }
  }
  /** Anillo horizontal de partículas. */
  ringBurst(pos, color, count = 24, speed = 8, size = 0.3, life = 0.5) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * 6.283;
      this.emit(pos.x, pos.y + 0.1, pos.z, Math.cos(a) * speed, 0.3, Math.sin(a) * speed, color, size, life, { drag: 2.5 });
    }
  }
  trail(pos, color, size = 0.3, life = 0.3) { this.emit(pos.x, pos.y, pos.z, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, color, size, life, { grow: -0.5 }); }
  update(dt, camera) {
    const m = camera.matrixWorld.elements;
    const rx = m[0], ry = m[1], rz = m[2], ux = m[4], uy = m[5], uz = m[6], fx = m[8], fy = m[9], fz = m[10];
    const arr = this.mesh.instanceMatrix.array, car = this.mesh.instanceColor.array;
    let i = 0;
    while (i < this.n) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this._copy(this.n - 1, i); this.n--; continue; }
      const i3 = i * 3;
      const dr = Math.max(0, 1 - this.drag[i] * dt);
      this.vx[i3] *= dr; this.vx[i3 + 1] = this.vx[i3 + 1] * dr - this.grav[i] * dt; this.vx[i3 + 2] *= dr;
      this.px[i3] += this.vx[i3] * dt; this.px[i3 + 1] += this.vx[i3 + 1] * dt; this.px[i3 + 2] += this.vx[i3 + 2] * dt;
      const t = this.life[i] / this.maxLife[i];
      const s = Math.max(0.001, this.size[i] * (t * 0.8 + 0.2) + this.grow[i] * (1 - t));
      const o = i * 16;
      arr[o] = rx * s; arr[o + 1] = ry * s; arr[o + 2] = rz * s; arr[o + 3] = 0;
      arr[o + 4] = ux * s; arr[o + 5] = uy * s; arr[o + 6] = uz * s; arr[o + 7] = 0;
      arr[o + 8] = fx * s; arr[o + 9] = fy * s; arr[o + 10] = fz * s; arr[o + 11] = 0;
      arr[o + 12] = this.px[i3]; arr[o + 13] = this.px[i3 + 1]; arr[o + 14] = this.px[i3 + 2]; arr[o + 15] = 1;
      const f = Math.min(1, t * 1.6);
      car[i3] = this.col[i3] * f; car[i3 + 1] = this.col[i3 + 1] * f; car[i3 + 2] = this.col[i3 + 2] * f;
      i++;
    }
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
  }
  _copy(from, to) {
    if (from === to) return;
    for (let k = 0; k < 3; k++) { this.px[to * 3 + k] = this.px[from * 3 + k]; this.vx[to * 3 + k] = this.vx[from * 3 + k]; this.col[to * 3 + k] = this.col[from * 3 + k]; }
    this.life[to] = this.life[from]; this.maxLife[to] = this.maxLife[from]; this.size[to] = this.size[from];
    this.grow[to] = this.grow[from]; this.grav[to] = this.grav[from]; this.drag[to] = this.drag[from];
  }
}
