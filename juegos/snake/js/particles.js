/* Sistema ligero de partículas y textos flotantes. */
(function () {
  const MAX = 320;

  SNK.Particles = class {
    constructor() { this.list = []; this.texts = []; }
    clear() { this.list.length = 0; this.texts.length = 0; }

    burst(x, y, colors, count = 22, power = 130) {
      for (let i = 0; i < count && this.list.length < MAX; i++) {
        const a = Math.random() * Math.PI * 2, v = power * (0.35 + Math.random() * 0.65);
        this.list.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
          life: 0, ttl: 0.4 + Math.random() * 0.45,
          size: 2 + Math.floor(Math.random() * 3),
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    }

    text(x, y, value, color = '#fff') { this.texts.push({ x, y, value, color, life: 0, ttl: 0.9 }); }

    update(dt) {
      for (const p of this.list) {
        p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
        p.vy += 260 * dt; p.vx *= 1 - 1.6 * dt;
      }
      for (const t of this.texts) { t.life += dt; t.y -= 26 * dt; }
      this.list = this.list.filter(p => p.life < p.ttl);
      this.texts = this.texts.filter(t => t.life < t.ttl);
    }

    draw(g) {
      for (const p of this.list) {
        g.globalAlpha = Math.min(1, (1 - p.life / p.ttl) * 1.8);
        g.fillStyle = p.color;
        g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      g.font = '10px "Press Start 2P", monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const t of this.texts) {
        g.globalAlpha = Math.min(1, (1 - t.life / t.ttl) * 2);
        g.fillStyle = '#10300c';
        g.fillText(t.value, Math.round(t.x) + 1, Math.round(t.y) + 2);
        g.fillStyle = t.color;
        g.fillText(t.value, Math.round(t.x), Math.round(t.y));
      }
      g.globalAlpha = 1;
    }
  };
})();
