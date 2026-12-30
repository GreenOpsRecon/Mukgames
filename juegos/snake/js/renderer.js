/* Dibuja la partida en un lienzo de baja resolución y lo amplía sin suavizado. */
(function () {
  const { CELL, FRAME } = SNK.CONFIG;

  SNK.Renderer = class {
    constructor(canvas, stage, sprites) {
      this.canvas = canvas;
      this.stage = stage;
      this.sprites = sprites;
      this.ctx = canvas.getContext('2d');
      this.world = SNK.sprites.makeCanvas(1, 1);
      this.g = this.world.getContext('2d');
      this.particles = new SNK.Particles();
      this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.resetEffects();
    }

    resetEffects() {
      this.particles.clear();
      this.shake = 0;
      this.flash = 0;
      this.eatAt = -10;
      this.appleAt = 0;
      this.deadAt = null;
      this.time = 0;
    }

    setBoard(cols, rows) {
      this.cols = cols;
      this.rows = rows;
      this.world.width = cols * CELL + FRAME * 2;
      this.world.height = rows * CELL + FRAME * 2;
      this.background = SNK.sprites.boardTexture(cols, rows);
      this.resize();
    }

    resize() {
      const w = this.stage.clientWidth, h = this.stage.clientHeight;
      if (!w || !h || !this.cols) return;
      const scale = Math.min(w / this.world.width, h / this.world.height);
      const cssW = Math.floor(this.world.width * scale), cssH = Math.floor(this.world.height * scale);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.style.width = cssW + 'px';
      this.canvas.style.height = cssH + 'px';
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
    }

    center(cell) { return { x: FRAME + cell.x * CELL + CELL / 2, y: FRAME + cell.y * CELL + CELL / 2 }; }

    /* ----- Eventos ----- */
    onEat(at) {
      const c = this.center(at);
      this.particles.burst(c.x, c.y, ['#ff3b32', '#d51822', '#ff9d8c', '#fff27a', '#ffffff', '#8fe04a'], 30);
      this.particles.text(c.x, c.y - 14, '+' + SNK.CONFIG.POINTS, '#fff27a');
      this.eatAt = this.time;
      this.appleAt = this.time;
    }

    onDie(head) {
      const c = this.center(head);
      this.deadAt = this.time;
      this.shake = this.reduced ? 0 : 1;
      this.flash = this.reduced ? 0 : 1;
      this.particles.burst(c.x, c.y, ['#bdf565', '#54b22c', '#ffffff', '#fff27a'], 36, 170);
    }

    /* ----- Fotograma ----- */
    draw(game, alpha, dt) {
      this.time += dt;
      this.particles.update(dt);
      this.shake = Math.max(0, this.shake - dt * 2.2);
      this.flash = Math.max(0, this.flash - dt * 3);

      const g = this.g;
      g.imageSmoothingEnabled = false;
      g.drawImage(this.background, 0, 0);
      g.save();
      g.beginPath();
      g.rect(FRAME - 2, FRAME - 2, this.cols * CELL + 4, this.rows * CELL + 4);
      g.clip();
      if (game.apple) this.drawApple(game.apple);
      this.drawSnake(game, alpha);
      g.restore();
      this.particles.draw(g);
      this.present(game);
    }

    present(game) {
      const out = this.ctx, W = this.canvas.width, H = this.canvas.height;
      out.imageSmoothingEnabled = false;
      out.clearRect(0, 0, W, H);
      out.save();
      if (this.deadAt !== null && !this.reduced) {   // efecto de cámara al perder
        const k = Math.min(1, (this.time - this.deadAt) / 0.9);
        const zoom = 1 + Math.sin(k * Math.PI) * 0.09;
        const c = this.center(game.snake[0]);
        const fx = c.x / this.world.width * W, fy = c.y / this.world.height * H;
        out.translate(fx, fy);
        out.scale(zoom, zoom);
        out.translate(-fx, -fy);
      }
      if (this.shake > 0) {
        const a = this.shake * this.shake * W * 0.022;
        out.translate((Math.random() - 0.5) * a * 2, (Math.random() - 0.5) * a * 2);
      }
      out.drawImage(this.world, 0, 0, W, H);
      out.restore();
      if (this.flash > 0) {
        out.fillStyle = `rgba(255,60,40,${this.flash * 0.45})`;
        out.fillRect(0, 0, W, H);
      }
    }

    drawApple(apple) {
      const g = this.g, t = this.time, c = this.center(apple);
      const age = Math.min(1, (t - this.appleAt) / 0.35);
      const k = age - 1, pop = 1 + 2.7 * k * k * k + 1.7 * k * k;  // easeOutBack
      const bob = Math.round(Math.sin(t * 3.2) * 2);

      g.save();
      g.globalCompositeOperation = 'lighter';
      const r = 30 + Math.sin(t * 4) * 3;
      const glow = g.createRadialGradient(c.x, c.y, 2, c.x, c.y, r);
      glow.addColorStop(0, 'rgba(255,210,90,.42)');
      glow.addColorStop(1, 'rgba(255,210,90,0)');
      g.fillStyle = glow;
      g.fillRect(c.x - r, c.y - r, r * 2, r * 2);
      g.restore();

      g.fillStyle = 'rgba(15,50,5,.35)';
      this.pixelShadow(c.x, c.y + 10, 10 - bob, 4);

      const w = Math.max(1, Math.round(28 * pop)), h = Math.max(1, Math.round(30 * pop));
      g.drawImage(this.sprites.apple, Math.round(c.x - w / 2), Math.round(c.y - h / 2 - 3 + bob), w, h);

      if (age < 1) {                                  // anillo de aparición
        g.strokeStyle = `rgba(255,255,210,${1 - age})`;
        g.lineWidth = 2;
        const s = 10 + age * 30;
        g.strokeRect(Math.round(c.x - s / 2), Math.round(c.y - s / 2), Math.round(s), Math.round(s));
      }
      [[-17, -10, 0], [16, -3, 2.1], [-12, 13, 4.2], [11, -17, 1.2]].forEach(([dx, dy, phase]) => {
        const s = Math.sin(t * 4 + phase);
        if (s <= 0.2) return;
        const x = Math.round(c.x + dx), y = Math.round(c.y + dy), n = s > 0.75 ? 3 : 2;
        g.fillStyle = '#fffbd0';
        g.fillRect(x - n, y, n * 2 + 1, 1);
        g.fillRect(x, y - n, 1, n * 2 + 1);
      });
    }

    pixelShadow(x, y, rx, ry) {
      for (let j = -ry; j <= ry; j += 2) {
        const w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 1)));
        this.g.fillRect(Math.round(x - w), Math.round(y + j), w * 2, 2);
      }
    }

    strokePath(points, color, width, dx = 0, dy = 0) {
      const g = this.g;
      g.strokeStyle = color;
      g.lineWidth = width;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      points.forEach((p, i) => (i ? g.lineTo(p.x + dx, p.y + dy) : g.moveTo(p.x + dx, p.y + dy)));
      g.stroke();
    }

    drawSnake(game, alpha) {
      const g = this.g, { snake, prev } = game, n = snake.length, t = this.time;
      // Cada segmento se desliza de su casilla anterior a la actual.
      const pos = snake.map((cell, i) => {
        const from = prev[i] || prev[prev.length - 1];
        return this.center({ x: from.x + (cell.x - from.x) * alpha, y: from.y + (cell.y - from.y) * alpha });
      });
      const path = [pos[0]];
      for (let i = 1; i < n; i++) path.push(this.center(snake[i]));
      path.push(pos[n - 1]);

      this.strokePath(path, 'rgba(10,45,5,.3)', 22, 4, 6);
      this.strokePath(path, '#0f2f0c', 20);
      this.strokePath(path, '#3c9623', 16);

      const dead = this.deadAt !== null;
      const blinkDead = dead && Math.floor((t - this.deadAt) * 9) % 2 === 0;
      const bulge = (t - this.eatAt) * 24;           // bocado bajando por el cuerpo

      for (let i = n - 1; i > 0; i--) {
        let img = this.sprites.body[i % 2];
        if (i === n - 1) img = this.sprites.tail[0];
        else if (i === n - 2) img = this.sprites.tail[1];
        const swell = Math.max(0, 1 - Math.abs(i - bulge) / 1.5) * 6;
        const size = img.width + Math.round(swell);
        g.drawImage(img, Math.round(pos[i].x - size / 2), Math.round(pos[i].y - size / 2), size, size);
        if (blinkDead) {
          g.fillStyle = 'rgba(255,255,255,.55)';
          g.fillRect(Math.round(pos[i].x - size / 2) + 2, Math.round(pos[i].y - size / 2) + 2, size - 4, size - 4);
        }
      }
      this.drawHead(game, pos[0], dead);
    }

    drawHead(game, p, dead) {
      const g = this.g, t = this.time, dir = game.dir;
      const x = Math.round(p.x), y = Math.round(p.y);
      const d = SNK.DIRS[dir];
      g.fillStyle = 'rgba(10,45,5,.3)';
      this.pixelShadow(x + 4, y + 10, 14, 6);

      const flick = t % 1.5;
      const tongue = () => {
        const len = Math.round(Math.sin(flick / 0.45 * Math.PI) * 10);
        if (dead || flick > 0.45 || len < 2) return;
        const sx = x + d.x * 13, sy = y + d.y * 13 + (d.x ? 8 : 0);
        const R = (along, across, w) => {
          const ax = sx + d.x * along - d.y * across, ay = sy + d.y * along + d.x * across;
          g.fillRect(Math.round(ax - w / 2), Math.round(ay - w / 2), w, w);
        };
        g.fillStyle = '#7d0f2c';
        for (let i = 0; i <= len; i += 2) R(i, 0, 5);
        R(len + 3, -3, 4); R(len + 3, 3, 4);
        g.fillStyle = '#ff5b7f';
        for (let i = 0; i <= len; i += 2) R(i, 0, 3);
        R(len + 3, -3, 2); R(len + 3, 3, 2);
      };

      const mood = dead ? 'dead' : (t % 3.4 > 3.25 ? 'blink' : 'idle');
      const img = this.sprites.head[mood][dir];
      const chomp = Math.max(0, 1 - (t - this.eatAt) / 0.22);
      const size = img.width + Math.round(Math.sin(chomp * Math.PI) * 5);
      if (dir === 'up') tongue();
      g.drawImage(img, x - Math.round(size / 2) + d.x * 2, y - Math.round(size / 2) + d.y * 2 - 1, size, size);
      if (dir !== 'up') tongue();

      if (dead) {                                    // estrellitas de mareo
        for (let i = 0; i < 3; i++) {
          const a = t * 5 + i * 2.1;
          const sx = Math.round(x + Math.cos(a) * 16), sy = Math.round(y - 18 + Math.sin(a) * 5);
          g.fillStyle = '#fff27a';
          g.fillRect(sx - 3, sy - 1, 7, 3);
          g.fillRect(sx - 1, sy - 3, 3, 7);
        }
      }
    }
  };
})();
