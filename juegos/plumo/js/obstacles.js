/* Obstáculos: 5 familias. La máscara de colisión sale de los propios píxeles sólidos. */
(function () {
  'use strict';
  const P = window.PLUMO;
  const W = 44, H = 380, OUT = '#1b1433';
  const TYPES = ['stone', 'column', 'energy', 'wood', 'crystal'];

  let seed = 1;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // Sombreado cilíndrico: columna x dentro de [x0, x0+w)
  function shade(x, x0, w, cols) {
    const u = (x - x0) / w;
    return u < 0.14 ? cols[0] : u < 0.34 ? cols[1] : u < 0.7 ? cols[2] : cols[3];
  }
  function bar(p, x0, y0, w, h, cols) {
    for (let x = x0; x < x0 + w; x++) p.rect(x, y0, 1, h, shade(x, x0, w, cols));
  }

  /* En todos los dibujos el borde del hueco está en y=0 y la estructura baja hacia y=H */
  const DRAW = {
    stone(p, v) {
      const c = [['#d6d0e0', '#aaa3bd', '#857d9e', '#5f5880'], ['#e3c9a8', '#bd9c84', '#99796f', '#6f5362'], ['#bfd8d2', '#8db0b0', '#69878f', '#4a5e72']][v];
      bar(p, 7, 14, 30, H - 14, c);
      for (let y = 15; y < H; y += 12) {
        p.rect(7, y + 11, 30, 1, '#453d62');
        const off = ((y / 12) | 0) % 2 ? 15 : 24;
        p.rect(off - 5 + ((rnd() * 5) | 0), y, 1, 11, '#453d62');
        p.rect(8, y, 28, 1, c[0]);
        if (rnd() > 0.55) { const x = 10 + ((rnd() * 20) | 0); p.rect(x, y + 4, 1, 3, '#453d62'); p.rect(x + 1, y + 6, 2, 1, '#453d62'); }
        if (rnd() > 0.7) p.rect(9 + ((rnd() * 22) | 0), y + 2, 4, 2, c[3]);
      }
      bar(p, 2, 0, 40, 14, c);
      p.rect(2, 0, 40, 2, c[0]); p.rect(2, 12, 40, 2, '#453d62');
      for (let x = 12; x < 42; x += 13) p.rect(x, 3, 1, 9, '#453d62');
      // runa luminosa
      [[21, 30], [20, 31], [22, 31], [19, 32], [23, 32], [21, 32], [20, 33], [22, 33], [21, 34]].forEach(([x, y]) => { p.set(x, y, '#7cf7e0'); p.set(x, y + 84, '#7cf7e0'); });
    },
    column(p, v) {
      const c = [['#fffaf0', '#ece2cf', '#cdbfae', '#9f8f92'], ['#fff1e6', '#f2cdb5', '#d3a191', '#9f6f7c'], ['#eef8ff', '#cfe2ee', '#a7bfd6', '#7688ad']][v];
      bar(p, 9, 12, 26, H - 12, c);
      for (let x = 13; x < 33; x += 5) { p.rect(x, 18, 1, H - 18, c[3]); p.rect(x + 1, 18, 1, H - 18, c[0]); }
      for (let y = 66; y < H; y += 68) {
        bar(p, 6, y, 32, 8, c); p.rect(6, y + 2, 32, 2, '#e9b44c'); p.rect(6, y + 7, 32, 1, c[3]);
      }
      // capitel
      bar(p, 2, 0, 40, 7, c); p.rect(2, 0, 40, 2, c[0]); p.rect(2, 6, 40, 1, c[3]);
      bar(p, 5, 7, 34, 4, c); p.rect(5, 9, 34, 1, '#e9b44c');
      bar(p, 7, 11, 30, 5, c); p.rect(7, 15, 30, 1, c[3]);
      p.rect(7, 9, 4, 6, c[1]); p.rect(33, 9, 4, 6, c[3]);
      for (let y = 24; y < H; y += 53) { const x = 11 + ((rnd() * 18) | 0); p.rect(x, y, 1, 4, c[3]); p.rect(x + 1, y + 3, 1, 4, c[3]); }
    },
    energy(p, v) {
      const g = [['#d9fffb', '#57f2ff', '#1fa8d8'], ['#ffe0f4', '#ff6fc8', '#c2308f'], ['#f0ffd0', '#a8f05a', '#4ba83a']][v];
      const m = ['#b9c2dc', '#7f88ab', '#575f85', '#363a5e'];
      bar(p, 9, 14, 26, H - 14, m);
      p.rect(15, 14, 14, H - 14, g[2]); p.rect(17, 14, 8, H - 14, g[1]); p.rect(19, 14, 2, H - 14, g[0]);
      p.rect(14, 14, 1, H - 14, OUT); p.rect(29, 14, 1, H - 14, OUT);
      for (let y = 46; y < H; y += 46) {
        bar(p, 6, y, 32, 11, m); p.rect(6, y, 32, 1, m[0]); p.rect(6, y + 10, 32, 1, OUT);
        p.rect(19, y + 3, 6, 5, g[1]); p.rect(20, y + 4, 2, 2, '#ffffff');
        p.rect(9, y + 4, 2, 2, '#ffcc33'); p.rect(33, y + 4, 2, 2, '#ffcc33');
      }
      bar(p, 3, 0, 38, 14, m); p.rect(3, 0, 38, 2, m[0]); p.rect(3, 12, 38, 2, OUT);
      p.rect(9, 4, 26, 6, OUT); p.rect(11, 5, 22, 4, g[1]); p.rect(13, 5, 8, 2, g[0]);
    },
    wood(p, v) {
      const c = [['#e5a96a', '#c07f4a', '#96593a', '#673a31'], ['#d9b98c', '#b08e68', '#866650', '#5a433e'], ['#d98b6a', '#ae5e4c', '#85403f', '#5a2b36']][v];
      bar(p, 7, 10, 12, H - 10, c); bar(p, 25, 10, 12, H - 10, c);
      for (let y = 16; y < H; y += 9) {
        const x = (rnd() > 0.5 ? 9 : 27) + ((rnd() * 6) | 0);
        p.rect(x, y, 1, 5, c[3]); p.rect(x + 1, y + 1, 1, 2, c[0]);
      }
      for (let y = 36; y < H; y += 56) {
        // travesaño y aspa
        for (let i = 0; i < 6; i++) { p.rect(19 + i, y + 12 + i * 5, 2, 5, c[2]); p.rect(23 - i, y + 12 + i * 5, 2, 5, c[1]); }
        bar(p, 4, y, 36, 9, [c[1], c[0], c[1], c[2]]); p.rect(4, y, 36, 1, c[0]); p.rect(4, y + 8, 36, 1, c[3]);
        for (const x of [10, 28]) { p.rect(x, y - 1, 6, 11, '#e8d49a'); for (let k = 0; k < 11; k += 3) p.rect(x, y - 1 + k, 6, 1, '#a8864e'); }
      }
      bar(p, 2, 0, 40, 10, [c[0], c[0], c[1], c[2]]); p.rect(2, 0, 40, 2, '#f7cf91'); p.rect(2, 9, 40, 1, c[3]);
      for (let x = 12; x < 42; x += 10) p.rect(x, 2, 1, 7, c[3]);
      for (let x = 5; x < 42; x += 10) p.rect(x, 4, 2, 2, '#4a4560');
    },
    crystal(p, v) {
      const c = [['#ffffff', '#a8f6ff', '#4fc8f0', '#2b78c4'], ['#ffffff', '#ffc4ee', '#ee6ec8', '#9a3aa0'], ['#ffffff', '#d8c4ff', '#9c7bf0', '#5a40b0']][v];
      // prisma con punta: x0..x1 ancho, punta en (tx, y0), hombro a "s" px
      const prism = (x0, x1, y0, tx, s, y1) => {
        for (let y = y0; y < y1; y++) {
          const k = Math.min(1, (y - y0 + 1) / s);
          const a = Math.round(tx + (x0 - tx) * k), b = Math.round(tx + (x1 - tx) * k);
          const ridge = Math.round(tx + (x0 + (x1 - x0) * 0.38 - tx) * k);
          for (let x = a; x <= b; x++) p.set(x, y, x === a ? c[0] : x < ridge ? c[1] : x === ridge ? c[0] : x < b - 4 ? c[2] : c[3]);
          p.set(a - 1, y, OUT); p.set(b + 1, y, OUT);
        }
      };
      prism(8, 35, 1, 20, 24, H);
      prism(3, 14, 26, 6, 14, H);
      prism(29, 40, 18, 38, 15, H);
      for (let y = 60; y < H; y += 74) {
        const left = rnd() > 0.5;
        prism(left ? 4 : 24, left ? 18 : 39, y, left ? 8 : 35, 16, H);
      }
      for (let y = 36; y < H; y += 29) { const x = 13 + ((rnd() * 18) | 0); p.rect(x, y - 2, 1, 5, c[0]); p.rect(x - 2, y, 5, 1, c[0]); }
    }
  };

  // Detalles sin colisión: hierba sobre los remates inferiores, lianas bajo los superiores
  function decor(type, top) {
    const p = new P.Pix(W, 30);
    if (type === 'energy' || type === 'crystal') return null;
    if (top) {
      for (let x = 4; x < 40; x += 3 + ((rnd() * 4) | 0)) {
        const len = 3 + ((rnd() * 7) | 0);
        for (let y = 0; y < len; y++) p.set(x + (((y / 3) | 0) % 2), y, y % 4 === 2 ? '#8fdc62' : '#3f9a4c');
        if (len > 7) p.rect(x - 1, len, 2, 2, '#ff8fa3');
      }
    } else {
      // "y = 8" coincide con el borde sólido: el musgo apenas sobresale 3 px
      for (let x = 3; x < 41; x++) {
        const t = rnd() > 0.6 ? 2 + ((rnd() * 2) | 0) : 0;
        if (rnd() > 0.2) { p.rect(x, 8, 1, 2 + ((rnd() * 3) | 0), '#4fae52'); p.set(x, 8, '#b4ee6a'); }
        if (t) p.rect(x, 8 - t, 1, t, '#8fdc62');
      }
      for (let i = 0; i < 2; i++) { const x = 6 + ((rnd() * 30) | 0); p.rect(x, 6, 3, 1, '#ffe66d'); p.rect(x + 1, 5, 1, 3, '#ffe66d'); }
    }
    return p.toCanvas();
  }

  function flip(src) {
    const c = P.canvas(src.width, src.height), g = c.getContext('2d');
    g.translate(0, src.height); g.scale(1, -1); g.drawImage(src, 0, 0);
    return c;
  }
  function maskOf(c) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const m = new Uint8Array(c.width * c.height);
    for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 0 ? 1 : 0;
    return m;
  }

  const cache = {};
  function variant(type, v) {
    const key = type + v;
    if (cache[key]) return cache[key];
    seed = 1000 + TYPES.indexOf(type) * 97 + v * 31;
    const p = new P.Pix(W, H);
    DRAW[type](p, v);
    if (type !== 'crystal') p.outline(OUT);
    const bottom = p.toCanvas(), top = flip(bottom);
    return (cache[key] = {
      bottom: { img: bottom, mask: maskOf(bottom), decor: decor(type, false) },
      top: { img: top, mask: maskOf(top), decor: decor(type, true) }
    });
  }

  P.obstacles = {
    W, H, TYPES,
    preload() { TYPES.forEach((t) => [0, 1, 2].forEach((v) => variant(t, v))); },
    create(x, gapY, gap, type, v, bob) {
      return { x, baseY: gapY, gapY, gap, type, art: variant(type, v), bob, phase: Math.random() * 6.28, passed: false, minDist: 99 };
    },

    // Círculo (cx,cy,r) contra los píxeles sólidos de ambas piezas
    hits(o, cx, cy, r) {
      const left = Math.round(o.x - W / 2);
      if (cx + r < left || cx - r > left + W) return false;
      const topEdge = Math.round(o.gapY - o.gap / 2), botEdge = Math.round(o.gapY + o.gap / 2);
      for (let dy = -r; dy <= r; dy++) {
        const span = Math.floor(Math.sqrt(r * r - dy * dy));
        const y = Math.floor(cy + dy);
        let mask = null, row = 0;
        if (y >= botEdge) { mask = o.art.bottom.mask; row = Math.min(H - 1, y - botEdge); }
        else if (y < topEdge) { mask = o.art.top.mask; row = Math.max(0, H - (topEdge - y)); }
        if (!mask) continue;
        for (let dx = -span; dx <= span; dx++) {
          const col = Math.floor(cx + dx) - left;
          if (col >= 0 && col < W && mask[row * W + col]) return true;
        }
      }
      return false;
    },

    draw(g, o, offY, t) {
      const x = Math.round(o.x - W / 2);
      const topEdge = Math.round(o.gapY - o.gap / 2) + offY, botEdge = Math.round(o.gapY + o.gap / 2) + offY;
      g.drawImage(o.art.top.img, x, topEdge - H);
      g.drawImage(o.art.bottom.img, x, botEdge);
      if (o.art.top.decor) g.drawImage(o.art.top.decor, x, topEdge);
      if (o.art.bottom.decor) g.drawImage(o.art.bottom.decor, x, botEdge - 8);

      if (o.type === 'energy') { // pulsos que recorren los tubos
        g.fillStyle = 'rgba(255,255,255,0.75)';
        for (let k = 0; k < 4; k++) {
          const d = 16 + ((t * 70 + k * 60) % 240);
          g.fillRect(x + 17, botEdge + d, 8, 5);
          g.fillRect(x + 17, topEdge - d - 5, 8, 5);
        }
        g.fillStyle = 'rgba(150,250,255,' + (0.18 + 0.1 * Math.sin(t * 9)) + ')';
        g.fillRect(x + 8, botEdge - 3, 28, 3); g.fillRect(x + 8, topEdge, 28, 3);
      } else if (o.type === 'crystal') { // destellos
        const k = (t * 1.6 + o.phase) % 3;
        if (k < 0.5) {
          const s = Math.round(Math.sin((k / 0.5) * Math.PI) * 4);
          g.fillStyle = '#ffffff';
          for (const [sx, sy] of [[x + 17, botEdge + 16], [x + 26, topEdge - 34]]) { g.fillRect(sx - s, sy, s * 2 + 1, 1); g.fillRect(sx, sy - s, 1, s * 2 + 1); }
        }
      }
    }
  };
})();
