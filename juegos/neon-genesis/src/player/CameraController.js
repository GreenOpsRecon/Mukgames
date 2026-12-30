// Cámara en tercera persona sobre el hombro: colisión con el mundo, shake por trauma, FOV dinámico y modo cinemático.
import * as THREE from 'three';

const _f = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _l = new THREE.Vector3();

export class CameraController {
  constructor(game) {
    this.game = game; this.cam = game.render.camera;
    this.yaw = Math.PI; this.pitch = 0.28; this.dist = 5.6; this.curDist = 5.6; this.shoulder = 0.75;
    this.pivot = new THREE.Vector3(); this.trauma = 0; this.fovKick = 0; this.cine = null; this.t = 0;
    this.lookAt = new THREE.Vector3();
  }
  shake(a) { if (this.game.settings.get('shake')) this.trauma = Math.min(1, this.trauma + a); }
  kickFov(v) { this.fovKick = Math.max(this.fovKick, v); }
  forward(out = _f) { return out.set(Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)); }
  /** Rayo de apuntado: empieza delante de la cámara para ignorar geometría detrás del jugador. */
  aimRay() {
    const dir = this.forward(new THREE.Vector3()), origin = this.cam.position.clone().addScaledVector(dir, this.curDist * 0.9);
    return { origin, dir };
  }
  snapTo(pos) { this.pivot.set(pos.x, pos.y + 1.55, pos.z); }
  update(dt, time) {
    const g = this.game, s = g.settings, cam = this.cam;
    const baseFov = s.get('fov');
    this.fovKick = Math.max(0, this.fovKick - dt * 30);
    if (this.cine) { this._cine(dt); return; }
    if (g.state === 'playing') {
      const look = g.input.look(); const sens = 0.0022 * s.get('sensitivity');
      this.yaw -= look.dx * sens; this.pitch += look.dy * sens * (s.get('invertY') ? -1 : 1);
      this.pitch = Math.max(-0.75, Math.min(1.25, this.pitch));
    }
    const p = g.player, tx = p.pos.x, tz = p.pos.z, ty = p.pos.y + (p.sliding ? 1.0 : 1.55);
    const k = 1 - Math.exp(-dt * 26), ky = 1 - Math.exp(-dt * (p.onGround ? 9 : 5));
    this.pivot.x += (tx - this.pivot.x) * k; this.pivot.z += (tz - this.pivot.z) * k; this.pivot.y += (ty - this.pivot.y) * ky;
    if (p.climbing) this.pivot.y = ty;
    const aiming = p.aimTimer > 0 || p.blocking;
    const wantDist = aiming ? 4.2 : this.dist;
    this.forward(_f);
    const right = _p.set(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    const sh = aiming ? this.shoulder * 1.15 : this.shoulder * 0.75;
    _d.copy(this.pivot).addScaledVector(right, sh).addScaledVector(_f, -wantDist);
    // colisión: del pivote al punto deseado
    _l.copy(_d).sub(this.pivot); const len = _l.length(); _l.divideScalar(len || 1);
    const hit = g.physics.raycast(this.pivot, _l, len, (b) => b.kind !== 'fence');
    const target = hit ? Math.max(0.6, hit.dist - 0.3) : len;
    this.curDist += (target - this.curDist) * (target < this.curDist ? 1 : 1 - Math.exp(-dt * 6));
    cam.position.copy(this.pivot).addScaledVector(_l, Math.min(this.curDist, len));
    // shake
    this.trauma = Math.max(0, this.trauma - dt * 1.7); const sh2 = this.trauma * this.trauma; this.t += dt * 40;
    cam.position.x += Math.sin(this.t * 1.3) * sh2 * 0.35; cam.position.y += Math.sin(this.t * 1.7 + 2) * sh2 * 0.35;
    this.lookAt.copy(this.pivot).addScaledVector(right, sh * 0.6).addScaledVector(_f, 6);
    cam.lookAt(this.lookAt);
    cam.rotateZ(Math.sin(this.t * 0.9) * sh2 * 0.05);
    const fov = baseFov + this.fovKick + (p.dashing ? 10 : 0) + (aiming ? -6 : 0);
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt * 10)); cam.updateProjectionMatrix(); }
  }
  /** Cámara cinemática: this.cine = {pos, look, fov, k} con interpolación suave; la lógica de guion la controla CinematicSystem. */
  _cine(dt) {
    const c = this.cine, cam = this.cam, k = 1 - Math.exp(-dt * (c.k || 6));
    cam.position.lerp(c.pos, k); this.lookAt.lerp(c.look, k); cam.lookAt(this.lookAt);
    if (c.fov && Math.abs(cam.fov - c.fov) > 0.05) { cam.fov += (c.fov - cam.fov) * k; cam.updateProjectionMatrix(); }
    this.pivot.set(this.game.player.pos.x, this.game.player.pos.y + 1.55, this.game.player.pos.z);
  }
}
