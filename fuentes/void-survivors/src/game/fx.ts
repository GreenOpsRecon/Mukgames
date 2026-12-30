/** Partículas, destellos, números de daño y temblor de cámara, todo con reserva de objetos. */
import Phaser from 'phaser';
import { FRAMES, img } from '../art/textures';
import { save } from '../core/save';

interface P {
  s: Phaser.GameObjects.Image; vx: number; vy: number; life: number; max: number;
  s0: number; s1: number; a0: number; grav: number; drag: number; spin: number;
}
export interface SpawnOpts {
  vx?: number; vy?: number; life?: number; scale?: number; end?: number; alpha?: number; tint?: number;
  grav?: number; drag?: number; spin?: number; add?: boolean; depth?: number; rot?: number;
}

export class Fx {
  private live: P[] = [];
  private pool: P[] = [];
  private nums: { parts: Phaser.GameObjects.Image[]; x: number; y: number; t: number; scale: number }[] = [];
  private digitPool: Phaser.GameObjects.Image[] = [];
  private gfx: Phaser.GameObjects.Graphics;
  private bolts: { pts: number[]; t: number; color: number; w: number }[] = [];
  low = false;

  constructor(private scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setDepth(100000).setBlendMode(Phaser.BlendModes.ADD);
  }

  get max(): number { return this.low ? 160 : 460; }

  spawn(frame: string, x: number, y: number, o: SpawnOpts = {}): void {
    if (this.live.length >= this.max) return;
    let p = this.pool.pop();
    if (!p) p = { s: img(this.scene, frame), vx: 0, vy: 0, life: 0, max: 1, s0: 1, s1: 0, a0: 1, grav: 0, drag: 0, spin: 0 };
    p.s.setTexture(FRAMES.get(frame)!, frame).setPosition(x, y).setVisible(true).setActive(true)
      .setBlendMode(o.add ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL).setDepth(o.depth ?? 50000)
      .setRotation(o.rot ?? 0);
    if (o.tint === undefined) p.s.clearTint(); else p.s.setTint(o.tint);
    p.vx = o.vx ?? 0; p.vy = o.vy ?? 0; p.life = p.max = o.life ?? 0.4;
    p.s0 = o.scale ?? 1; p.s1 = o.end ?? p.s0 * 0.2; p.a0 = o.alpha ?? 1;
    p.grav = o.grav ?? 0; p.drag = o.drag ?? 0; p.spin = o.spin ?? 0;
    p.s.setScale(p.s0).setAlpha(p.a0);
    this.live.push(p);
  }

  burst(x: number, y: number, tint: number, n: number, speed = 220, frame = 'chunk', size = 0.8): void {
    if (this.low) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.8);
      this.spawn(frame, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, grav: 500, drag: 2, life: 0.35 + Math.random() * 0.35, scale: size * (0.5 + Math.random() * 0.7), tint, spin: (Math.random() - 0.5) * 14 });
    }
  }

  flash(x: number, y: number, glowName: string, size = 1, life = 0.18): void {
    this.spawn(glowName, x, y, { scale: size * 0.6, end: size * 1.4, life, add: true, alpha: 0.9 });
  }

  ring(x: number, y: number, radius: number, tint: number, life = 0.35): void {
    this.spawn('ring', x, y, { scale: 0.2, end: radius / 58, life, tint, add: true });
  }

  explosion(x: number, y: number, radius: number): void {
    this.flash(x, y, 'g_orange', radius / 36, 0.28);
    this.flash(x, y, 'g_white', radius / 60, 0.14);
    this.ring(x, y, radius, 0xffd27a);
    this.burst(x, y, 0xffb52e, 8, radius * 3.4, 'spark', 0.7);
    for (let i = 0; i < (this.low ? 2 : 6); i++) {
      this.spawn('smoke', x + (Math.random() - 0.5) * radius, y + (Math.random() - 0.5) * radius, { vy: -40 - Math.random() * 50, life: 0.6, scale: radius / 90, end: radius / 45, tint: 0x5a4a60, alpha: 0.55 });
    }
  }

  lightning(x1: number, y1: number, x2: number, y2: number, color = 0x9be7ff, width = 4): void {
    const pts = [x1, y1];
    const n = Math.max(2, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 26));
    for (let i = 1; i < n; i++) pts.push(x1 + (x2 - x1) * i / n + (Math.random() - 0.5) * 22, y1 + (y2 - y1) * i / n + (Math.random() - 0.5) * 22);
    pts.push(x2, y2);
    this.bolts.push({ pts, t: 0.14, color, w: width });
  }

  beam(x1: number, y1: number, x2: number, y2: number, color: number, width: number): void {
    this.bolts.push({ pts: [x1, y1, x2, y2], t: 0.18, color, w: width });
  }

  number(x: number, y: number, value: number | string, color = 0xffffff, scale = 0.62): void {
    if (!save.settings.numbers || this.nums.length > (this.low ? 20 : 60)) return;
    const str = String(value);
    const parts = [...str].map((ch, i) => {
      const s = this.digitPool.pop() ?? img(this.scene, 'd0');
      s.setTexture(FRAMES.get('d' + ch)!, 'd' + ch).setVisible(true).setDepth(100001).setTint(color).setAlpha(1).setScale(scale);
      s.setData('dx', (i - (str.length - 1) / 2) * 19 * scale);
      return s;
    });
    this.nums.push({ parts, x: x + (Math.random() - 0.5) * 20, y, t: 0.7, scale });
  }

  shake(intensity = 0.006, ms = 140): void {
    if (save.settings.shake) this.scene.cameras.main.shake(ms, intensity, false);
  }

  update(dt: number): void {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.s.setVisible(false).setActive(false);
        this.pool.push(p);
        this.live[i] = this.live[this.live.length - 1]; this.live.pop();
        continue;
      }
      const k = 1 - p.life / p.max;
      const damp = 1 - p.drag * dt;
      p.vx *= damp; p.vy = p.vy * damp + p.grav * dt;
      p.s.x += p.vx * dt; p.s.y += p.vy * dt;
      p.s.rotation += p.spin * dt;
      p.s.setScale(p.s0 + (p.s1 - p.s0) * k);
      p.s.setAlpha(p.a0 * (k < 0.6 ? 1 : (1 - k) / 0.4));
    }
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i];
      n.t -= dt;
      n.y -= dt * 46;
      const pop = n.t > 0.55 ? 1 + (n.t - 0.55) * 3 : 1;
      for (const s of n.parts) s.setPosition(n.x + (s.getData('dx') as number) * pop, n.y).setScale(n.scale * pop).setAlpha(Math.min(1, n.t * 4));
      if (n.t <= 0) {
        for (const s of n.parts) { s.setVisible(false); this.digitPool.push(s); }
        this.nums.splice(i, 1);
      }
    }
    this.gfx.clear();
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.t -= dt;
      if (b.t <= 0) { this.bolts.splice(i, 1); continue; }
      const a = Math.min(1, b.t * 8);
      for (const [w, col, al] of [[b.w * 3, b.color, 0.28], [b.w, b.color, 0.9], [b.w * 0.4, 0xffffff, 1]] as const) {
        this.gfx.lineStyle(w, col, al * a);
        this.gfx.beginPath();
        this.gfx.moveTo(b.pts[0], b.pts[1]);
        for (let j = 2; j < b.pts.length; j += 2) this.gfx.lineTo(b.pts[j], b.pts[j + 1]);
        this.gfx.strokePath();
      }
    }
  }
}
