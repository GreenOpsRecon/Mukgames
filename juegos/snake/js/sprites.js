/* Pixel art generado por código: serpiente, manzana, texturas y rótulos. */
(function () {
  const C = {
    line: '#0f2f0c', deep: '#246318', dark: '#35891f', mid: '#54b22c',
    light: '#7fd63a', hi: '#bdf565', white: '#ffffff', ink: '#111a14'
  };

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  /* Pequeño lienzo de píxeles sin suavizado, con contorno automático. */
  class Pix {
    constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
    set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
    get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : null; }
    rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c); }
    ellipse(cx, cy, rx, ry, color) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
        for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
          const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
          if (nx * nx + ny * ny <= 1) this.set(x, y, typeof color === 'function' ? color(nx, ny, x, y) : color);
        }
      }
    }
    outline(color) {
      const add = [];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) add.push([x, y]);
      }
      add.forEach(([x, y]) => this.set(x, y, color));
    }
    canvas(mirror = false) {
      const c = makeCanvas(this.w, this.h), g = c.getContext('2d');
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const col = this.d[y * this.w + x];
        if (col) { g.fillStyle = col; g.fillRect(mirror ? this.w - 1 - x : x, y, 1, 1); }
      }
      return c;
    }
  }

  const skin = (nx, ny) => {
    const l = -ny * 0.85 - nx * 0.35;
    return l > 0.62 ? C.hi : l > 0.15 ? C.light : l > -0.4 ? C.mid : C.dark;
  };

  /* ---------- Cuerpo: cubo con bisel y volumen ---------- */
  function bodyBlock(size, alt) {
    const p = new Pix(size, size), n = size - 2;
    p.rect(1, 1, n, n, alt ? '#4ca829' : C.mid);
    const side = Math.max(2, Math.round(size * 0.2));
    p.rect(1, 1 + n - side, n, side, C.dark);           // cara frontal (volumen)
    p.rect(1, n - 1, n, 2, C.deep);
    p.rect(2, 1, n - 2, 2, C.hi);                        // brillo superior
    p.rect(1, 2, 2, n - side - 1, C.light);
    p.rect(n - 1, 3, 2, n - side - 2, C.dark);
    const m = Math.floor(size / 2), my = Math.floor((size - side) / 2);
    if (size > 14) {                                    // escama central
      p.rect(m - 3, my, 6, 2, C.light); p.rect(m - 2, my - 2, 4, 6, C.light);
      p.rect(m - 1, my - 1, 2, 2, C.hi); p.rect(m - 2, my + 3, 4, 1, C.dark);
    }
    [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]].forEach(([x, y]) => p.set(x, y, null));
    const q = new Pix(size + 2, size + 2);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (p.get(x, y)) q.set(x + 1, y + 1, p.get(x, y));
    q.outline(C.line);
    return q.canvas();
  }

  /* ---------- Cabeza ---------- */
  function eye(p, cx, cy, r, lx, ly, mood) {
    if (mood === 'blink') {
      p.ellipse(cx, cy, r, r, C.light);
      p.rect(Math.round(cx - r) + 1, Math.round(cy), Math.round(r * 2) - 1, 2, C.line);
      return;
    }
    p.ellipse(cx, cy, r + 1, r + 1, C.line);
    p.ellipse(cx, cy, r, r, (nx, ny) => (ny > 0.55 ? '#cfe6d4' : C.white));
    if (mood === 'dead') {
      for (let i = -2; i <= 2; i++) {
        p.rect(Math.round(cx) + i, Math.round(cy) + i, 2, 1, C.ink);
        p.rect(Math.round(cx) + i, Math.round(cy) - i, 2, 1, C.ink);
      }
      return;
    }
    const px = Math.round(cx + lx) - 2, py = Math.round(cy + ly) - 2;
    p.rect(px, py + 1, 4, 3, C.ink); p.rect(px + 1, py, 2, 5, C.ink);
    p.rect(px + 1, py + 1, 1, 2, C.white);
  }

  function headRight(mood) {
    const p = new Pix(34, 34);
    p.ellipse(15, 19, 12, 11, skin);
    p.ellipse(23, 21, 9.5, 7.5, skin);
    p.ellipse(14, 11, 7, 7, skin);
    p.ellipse(23, 12, 5.5, 5.5, skin);
    p.outline(C.line);
    p.ellipse(23.5, 13, 3.4, 3.8, C.line);
    eye(p, 23, 12.5, 2.9, 1, 0.5, mood);
    eye(p, 14.5, 12, 4.6, 1.5, 0.5, mood);
    p.rect(28, 18, 2, 2, C.line); p.rect(28, 17, 2, 1, C.hi);   // nariz
    p.rect(17, 25, 6, 1, C.line); p.rect(23, 24, 8, 1, C.line); // boca
    p.rect(16, 24, 1, 1, C.line);
    p.rect(20, 26, 8, 1, '#a8213a'); p.rect(18, 27, 9, 1, C.hi);
    p.rect(12, 21, 4, 2, '#ff9d6e');                             // mejilla
    p.rect(8, 16, 2, 2, C.hi); p.rect(6, 20, 2, 2, C.light);
    return p;
  }

  function headDown(mood) {
    const p = new Pix(34, 34);
    p.ellipse(17, 16, 12.5, 11.5, skin);
    p.ellipse(10, 12, 6.5, 6.5, skin);
    p.ellipse(24, 12, 6.5, 6.5, skin);
    p.ellipse(17, 23, 9.5, 8, skin);
    p.outline(C.line);
    eye(p, 10.5, 13, 4.3, 0.5, 1.2, mood);
    eye(p, 23.5, 13, 4.3, -0.5, 1.2, mood);
    p.rect(13, 23, 2, 2, C.line); p.rect(19, 23, 2, 2, C.line);
    p.rect(12, 27, 10, 1, C.line); p.rect(11, 26, 1, 1, C.line); p.rect(22, 26, 1, 1, C.line);
    p.rect(14, 28, 6, 1, '#a8213a');
    p.rect(6, 20, 3, 2, '#ff9d6e'); p.rect(25, 20, 3, 2, '#ff9d6e');
    p.rect(15, 6, 4, 2, C.hi);
    return p;
  }

  function headUp(mood) {
    const p = new Pix(34, 34);
    p.ellipse(17, 19, 12.5, 11.5, skin);
    p.ellipse(17, 11, 9.5, 8.5, skin);
    p.ellipse(8, 17, 6, 6, skin);
    p.ellipse(26, 17, 6, 6, skin);
    p.outline(C.line);
    eye(p, 8.5, 16.5, 3.8, -0.5, -1.2, mood);
    eye(p, 25.5, 16.5, 3.8, 0.5, -1.2, mood);
    p.rect(13, 6, 2, 2, C.line); p.rect(19, 6, 2, 2, C.line);
    [[15, 14], [15, 20], [11, 24], [19, 24]].forEach(([x, y]) => {
      p.rect(x, y + 1, 4, 2, C.light); p.rect(x + 1, y, 2, 4, C.light); p.rect(x + 1, y + 1, 1, 1, C.hi);
    });
    return p;
  }

  /* ---------- Manzana ---------- */
  function apple() {
    const p = new Pix(30, 32);
    const flesh = (nx, ny, x, y) => {
      const dx = (x - 10) / 17, dy = (y - 14) / 17, d = Math.hypot(dx, dy) + ((x + y) % 2) * 0.045;
      return d < 0.26 ? '#ff7260' : d < 0.55 ? '#f5362f' : d < 0.82 ? '#d51822' : '#9d0c1f';
    };
    p.ellipse(11, 19, 9.5, 10.5, flesh);
    p.ellipse(19, 19, 9.5, 10.5, flesh);
    p.ellipse(15, 21, 8, 9.5, flesh);
    p.rect(14, 8, 2, 2, null); p.rect(13, 8, 1, 1, null); p.rect(16, 8, 1, 1, null);
    p.rect(14, 4, 3, 8, '#7a4a20'); p.rect(15, 3, 3, 3, '#7a4a20'); p.rect(14, 5, 1, 6, '#a86c2c');
    p.ellipse(22, 5.5, 6, 3.6, (nx, ny) => (ny < -0.1 ? '#8fe04a' : '#3f9b2c'));
    p.rect(18, 6, 8, 1, '#2f7a22');
    p.outline('#420811');
    p.rect(7, 13, 3, 5, '#ffd3c9'); p.rect(8, 12, 4, 3, '#ffd3c9');
    p.rect(8, 13, 2, 2, C.white); p.rect(7, 20, 2, 2, '#ff9d8c');
    p.rect(22, 25, 3, 1, '#ff5a55'); p.rect(24, 22, 1, 3, '#ff5a55');
    return p.canvas();
  }

  /* ---------- Texturas ---------- */
  function seeded(seed) {
    return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  function boardTexture(cols, rows) {
    const { CELL, FRAME } = SNK.CONFIG, rnd = seeded(7);
    const c = makeCanvas(cols * CELL + FRAME * 2, rows * CELL + FRAME * 2), g = c.getContext('2d');
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    // Marco de bloques
    R(0, 0, c.width, c.height, '#1d4d18');
    for (let y = 0; y < c.height; y += 6) {
      for (let x = (y / 6) % 2 ? -6 : 0; x < c.width; x += 12) {
        R(x + 1, y + 1, 10, 4, ['#2f7024', '#37802a', '#296320'][Math.floor(rnd() * 3)]);
        R(x + 1, y + 1, 10, 1, '#4b9a34');
      }
    }
    R(FRAME - 3, FRAME - 3, cols * CELL + 6, rows * CELL + 6, '#0e2c0b');
    R(FRAME - 1, FRAME - 1, cols * CELL + 2, rows * CELL + 2, '#d6f56a');
    // Casillas con textura de césped pixelado
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = FRAME + i * CELL, y = FRAME + j * CELL, even = (i + j) % 2 === 0;
      R(x, y, CELL, CELL, even ? '#86c93a' : '#7abe33');
      const speck = even ? ['#93d444', '#7fc136', '#9bdb4b'] : ['#86c93a', '#6fb22d', '#8dcf3f'];
      for (let py = 2; py < CELL - 2; py += 4) for (let px = 2; px < CELL - 2; px += 4) {
        if (rnd() < 0.42) R(x + px, y + py, 3, rnd() < 0.5 ? 3 : 2, speck[Math.floor(rnd() * 3)]);
      }
      R(x, y, CELL, 1, '#a6e255'); R(x, y, 1, CELL, '#a6e255');
      R(x, y + CELL - 1, CELL, 1, '#5d9c27'); R(x + CELL - 1, y, 1, CELL, '#5d9c27');
      if (rnd() < 0.06) {                                    // briznas
        const bx = x + 5 + Math.floor(rnd() * 12), by = y + 9 + Math.floor(rnd() * 9);
        R(bx, by, 1, 4, '#4f8f22'); R(bx + 2, by - 2, 1, 6, '#4f8f22'); R(bx + 4, by + 1, 1, 3, '#4f8f22');
      }
    }
    // Sombra interior y luz ambiental
    R(FRAME, FRAME, cols * CELL, 4, 'rgba(10,45,5,.28)');
    R(FRAME, FRAME, 3, rows * CELL, 'rgba(10,45,5,.18)');
    const light = g.createRadialGradient(c.width / 2, c.height * 0.42, 40, c.width / 2, c.height / 2, c.width * 0.72);
    light.addColorStop(0, 'rgba(255,255,170,.14)');
    light.addColorStop(1, 'rgba(0,35,10,.34)');
    g.fillStyle = light;
    g.fillRect(FRAME, FRAME, cols * CELL, rows * CELL);
    return c;
  }

  function pageTexture() {
    const c = makeCanvas(192, 192), g = c.getContext('2d'), rnd = seeded(21);
    g.fillStyle = '#2c6b22'; g.fillRect(0, 0, 192, 192);
    for (let y = 0; y < 192; y += 8) for (let x = 0; x < 192; x += 8) {
      g.fillStyle = ['#34792a', '#2f7126', '#3a832d', '#2a6521'][Math.floor(rnd() * 4)];
      g.fillRect(x + 1, y + 1, 6, rnd() < 0.3 ? 3 : 6);
    }
    g.fillStyle = 'rgba(8,35,6,.35)';
    for (let i = 0; i < 192; i += 96) { g.fillRect(i, 0, 3, 192); g.fillRect(0, i, 192, 3); }
    return c;
  }

  /* ---------- Rótulos arcade ---------- */
  const GLYPHS = {
    S: ['.#####', '##....', '##....', '.####.', '....##', '....##', '#####.'],
    N: ['##..##', '###.##', '###.##', '######', '##.###', '##.###', '##..##'],
    A: ['.####.', '##..##', '##..##', '######', '##..##', '##..##', '##..##'],
    K: ['##..##', '##.##.', '####..', '###...', '####..', '##.##.', '##..##'],
    E: ['######', '##....', '##....', '#####.', '##....', '##....', '######'],
    G: ['.#####', '##....', '##....', '##.###', '##..##', '##..##', '.#####'],
    M: ['##...##', '###.###', '#######', '##.#.##', '##...##', '##...##', '##...##'],
    O: ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
    V: ['##..##', '##..##', '##..##', '##..##', '##..##', '.####.', '..##..'],
    R: ['#####.', '##..##', '##..##', '#####.', '####..', '##.##.', '##..##'],
    W: ['##...##', '##...##', '##...##', '##.#.##', '#######', '###.###', '##...##'],
    I: ['####', '.##.', '.##.', '.##.', '.##.', '.##.', '####'],
    ' ': ['...', '...', '...', '...', '...', '...', '...']
  };

  function title(canvas, text, theme) {
    const U = 6, PAD = 10, DEPTH = 6;
    const palette = theme === 'red'
      ? { fill: ['#ffb08a', '#ff5540', '#d91d2a'], side: '#8e1020', line: '#3a0610' }
      : { fill: ['#fff27a', '#ffc21f', '#ff7a12'], side: '#b8430a', line: '#4a1a04' };
    const glyphs = [...text].map(ch => GLYPHS[ch] || GLYPHS[' ']);
    const units = glyphs.reduce((s, gl) => s + gl[0].length + 1, -1);
    const w = units * U + PAD * 2, h = 7 * U + PAD * 2 + DEPTH;
    canvas.width = w; canvas.height = h;
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, w, h);

    const cells = [];
    let ox = PAD;
    glyphs.forEach(gl => {
      gl.forEach((row, j) => [...row].forEach((bit, i) => { if (bit === '#') cells.push([ox + i * U, PAD + j * U, j]); }));
      ox += (gl[0].length + 1) * U;
    });
    const paint = (dx, dy, grow, color) => {
      g.fillStyle = color;
      cells.forEach(([x, y]) => g.fillRect(x + dx - grow, y + dy - grow, U + grow * 2, U + grow * 2));
    };
    paint(0, DEPTH + 2, 4, 'rgba(0,20,0,.45)');
    for (let d = DEPTH; d >= 0; d--) paint(0, d, 4, palette.line);
    for (let d = DEPTH - 1; d > 0; d--) paint(0, d, 1, palette.side);
    cells.forEach(([x, y, j]) => {
      g.fillStyle = palette.fill[j < 2 ? 0 : j < 5 ? 1 : 2];
      g.fillRect(x, y, U, U);
    });
    const has = new Set(cells.map(([x, y]) => x + ',' + y));
    cells.forEach(([x, y]) => {
      if (!has.has(x + ',' + (y - U))) { g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x + 1, y + 1, U - 2, 2); }
    });
  }

  function build() {
    const head = {};
    ['idle', 'blink', 'dead'].forEach(mood => {
      const side = headRight(mood);
      head[mood] = {
        right: side.canvas(), left: side.canvas(true),
        up: headUp(mood).canvas(), down: headDown(mood).canvas()
      };
    });
    return {
      head,
      body: [bodyBlock(22, false), bodyBlock(22, true)],
      tail: [bodyBlock(16, false), bodyBlock(20, true)],
      apple: apple(),
      page: pageTexture()
    };
  }

  SNK.sprites = { build, boardTexture, title, makeCanvas };
})();
