/* Escenarios: 4 ambientes con varias capas de parallax generadas por código */
(function () {
  'use strict';
  const P = window.PLUMO;
  const TILE = 512;

  const BIOMES = [
    { name: 'Mediodía', sky: ['#3479d6', '#4c9ce8', '#6fbef2', '#9bdbf5', '#cdf0ee', '#fdf3d2'], far: '#9cc4e8', farLight: '#e8f4ff', mid: '#6a9fcb', midLight: '#8fc0d8', tint: null, cloud: ['#ffffff', '#d5ecfb'], orb: '#fff6c2', glow: '255,240,170', stars: 0, ground: null, amb: 'leaf' },
    { name: 'Atardecer', sky: ['#2f2466', '#63357d', '#a8477d', '#e5646f', '#ff9a68', '#ffd590'], far: '#b05f86', farLight: '#ffc3a0', mid: '#743c6c', midLight: '#a2547a', tint: ['#ff6a5a', 0.3], cloud: ['#ffd0a8', '#e8849a'], orb: '#ffd36b', glow: '255,150,90', stars: 0.25, ground: ['#ff6a5a', 0.22], amb: 'petal' },
    { name: 'Noche', sky: ['#070a22', '#0e1438', '#172052', '#24306c', '#354485', '#51609c'], far: '#2f3a72', farLight: '#7786c0', mid: '#1d2450', midLight: '#2e3a70', tint: ['#101a5a', 0.52], cloud: ['#4a5796', '#333e74'], orb: '#eef3ff', glow: '150,180,255', stars: 1, ground: ['#101a5a', 0.45], amb: 'firefly' },
    { name: 'Aurora', sky: ['#050f24', '#09203c', '#0f3a54', '#195a68', '#2f857c', '#8fd0a8'], far: '#2a6676', farLight: '#baf5e0', mid: '#16404f', midLight: '#23606a', tint: ['#0a4a5a', 0.42], cloud: ['#4f9ea0', '#2c6c7c'], orb: '#d8fff0', glow: '140,255,210', stars: 0.8, ground: ['#0a4a5a', 0.34], amb: 'snow', aurora: true }
  ];

  let rnd = mulberry(7);
  function mulberry(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function tinted(src, tint) {
    if (!tint) return src;
    const c = P.canvas(src.width, src.height), g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = tint[1];
    g.fillStyle = tint[0];
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  /* ---------- Cielo con degradado tramado ---------- */
  function makeSky(cols, w, h) {
    const c = P.canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h);
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const rgbs = cols.map(P.rgb);
    for (let y = 0; y < h; y++) {
      const f = (y / (h - 1)) * (cols.length - 1);
      const i = Math.min(cols.length - 2, f | 0), t = f - i;
      for (let x = 0; x < w; x++) {
        // tramado Bayer solo en la franja de transición: bandas limpias estilo 16 bits
        const k = (t - 0.35) / 0.3;
        const col = k > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? rgbs[i + 1] : rgbs[i];
        const o = (y * w + x) * 4;
        img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  /* ---------- Cordilleras enlazables ---------- */
  function mountains(h, base, amp, color, light, snow, seed, ruins) {
    const r = mulberry(seed);
    const c = P.canvas(TILE, h), g = c.getContext('2d');
    const waves = [[2, 1], [5, 0.45], [11, 0.2], [23, 0.07]].map(([f, a]) => [f, a, r() * 6.28]);
    const tops = [];
    for (let x = 0; x < TILE; x++) {
      let v = 0;
      for (const [f, a, ph] of waves) v += a * (1 - 2 * Math.abs(Math.sin((x / TILE) * Math.PI * f + ph)));
      tops.push(Math.round(h - base - (v / 1.72) * amp));
    }
    for (let x = 0; x < TILE; x++) {
      const y = tops[x];
      g.fillStyle = color; g.fillRect(x, y, 1, h - y);
      const lit = tops[(x + 1) % TILE] < y || tops[(x + 3) % TILE] < y; // ladera iluminada
      g.fillStyle = light;
      if (lit) g.fillRect(x, y, 1, snow ? 4 + ((x * 7) % 5) : 2);
      else if (snow && y < h - base - amp * 0.2) g.fillRect(x, y, 1, 2 + ((x * 3) % 3));
    }
    if (ruins) {
      for (let n = 0; n < 5; n++) {
        const x = 30 + n * 98 + ((r() * 40) | 0), y = tops[x] + 3;
        g.fillStyle = color;
        const kind = n % 3;
        if (kind === 0) { // torre
          g.fillRect(x, y - 30, 10, 34); g.fillRect(x - 2, y - 33, 14, 4);
          for (let i = 0; i < 3; i++) g.fillRect(x - 2 + i * 5, y - 37, 3, 4);
          g.fillStyle = light; g.fillRect(x, y - 29, 1, 28);
        } else if (kind === 1) { // arco
          g.fillRect(x, y - 20, 5, 24); g.fillRect(x + 16, y - 16, 5, 20); g.fillRect(x - 2, y - 24, 25, 5); g.clearRect(x + 14, y - 24, 3, 3);
          g.fillStyle = light; g.fillRect(x - 2, y - 24, 16, 1);
        } else { // pinos
          for (let i = 0; i < 4; i++) {
            const px = x + i * 7, py = tops[(px % TILE)] + 2;
            for (let k = 0; k < 6; k++) g.fillRect(px - k / 2, py - 14 + k * 2, k + 1, 3);
          }
        }
      }
    }
    return c;
  }

  /* ---------- Islas flotantes ---------- */
  function island(w, seed, deco) {
    const r = mulberry(seed), h = Math.round(w * 0.75) + 34;
    const p = new P.Pix(w, h);
    const top = 30;
    let jag = 0;
    for (let x = 1; x < w - 1; x++) {
      const u = Math.abs((x / (w - 1)) * 2 - 1);
      if (x % 3 === 0) jag = (r() * 7) | 0;
      const depth = Math.round((1 - Math.pow(u, 1.6)) * w * 0.55) + jag + 3;
      for (let y = 0; y < depth; y++) {
        let col = y < 3 ? '#6fcf5a' : y < 5 ? '#3f9a4c' : y < depth * 0.45 ? '#8a5a44' : y < depth * 0.75 ? '#6b4239' : '#4d2f36';
        if (y > 5 && (x * 5 + y * 3) % 17 === 0) col = '#a8755a';
        if (y === 0) col = '#b4ee6a';
        p.set(x, top + y, col);
      }
      if (x % 4 === 1 && r() > 0.4) p.rect(x, top + 5, 1, 2 + ((r() * 5) | 0), '#3f9a4c');
    }
    const cx = w >> 1;
    if (deco === 0) { // árbol
      const tx = cx - 6;
      p.rect(tx, top - 12, 3, 12, '#6b4239');
      p.ellipse(tx + 1, top - 16, 10, 9, (x, y, dx, dy) => (dx + dy < -0.5 ? '#9be36a' : dy > 0.4 ? '#2f7d4a' : '#4fae52'));
      p.ellipse(tx + 9, top - 10, 6, 5, '#3f9a4c');
      p.set(tx - 3, top - 15, '#ff8fa3'); p.set(tx + 5, top - 19, '#ff8fa3'); p.set(tx + 10, top - 11, '#ffe66d');
    } else if (deco === 1) { // ruinas
      [[cx - 14, 22], [cx - 2, 16], [cx + 10, 9]].forEach(([x, hh]) => {
        p.rect(x, top - hh, 5, hh, '#d9d3c3'); p.rect(x + 3, top - hh, 2, hh, '#a89f98'); p.rect(x - 1, top - hh - 2, 7, 2, '#efe9d8');
      });
      p.rect(cx - 15, top - 26, 20, 2, '#d9d3c3');
    } else { // casita de explorador
      p.rect(cx - 9, top - 13, 18, 13, '#e8c99a'); p.rect(cx + 4, top - 13, 5, 13, '#c59f78');
      for (let i = 0; i < 9; i++) p.rect(cx - 12 + i, top - 14 - i, 24 - i * 2, 1, i % 3 ? '#d9534f' : '#a83a48');
      p.rect(cx - 2, top - 7, 4, 7, '#6b4239'); p.rect(cx - 7, top - 9, 3, 3, '#ffe66d');
      p.rect(cx + 12, top - 20, 1, 20, '#6b4239'); p.rect(cx + 13, top - 20, 7, 4, '#35c7c0');
    }
    p.outline('#2a2148');
    return p.toCanvas();
  }

  function cloud(w, seed, cols) {
    const r = mulberry(seed), h = Math.round(w * 0.45);
    const p = new P.Pix(w, h);
    const base = h - 4;
    p.ellipse(w / 2, base - 3, w * 0.46, 6, cols[0]);
    for (let i = 0; i < 5; i++) {
      const x = w * (0.2 + 0.15 * i), rr = h * (0.22 + r() * 0.2) * (i === 0 || i === 4 ? 0.7 : 1);
      p.ellipse(x, base - rr * 0.8, rr * 1.15, rr, cols[0]);
    }
    for (let x = 0; x < w; x++) for (let y = base - 4; y < h; y++)
      if (p.get(x, y)) p.set(x, y, y > base - 2 || (x + y) % 2 ? cols[1] : cols[0]);
    return p.toCanvas();
  }

  /* ---------- Suelo: sendero de piedra con hierba y flores ---------- */
  function makeGround() {
    const W = 192, H = 120, r = mulberry(99);
    const p = new P.Pix(W, H);
    const Y = 7; // la superficie jugable queda en esta fila
    p.rect(0, Y, W, H - Y, '#7a4c3f');
    p.rect(0, Y + 26, W, H - Y - 26, '#57343b');
    p.rect(0, Y + 52, W, H - Y - 52, '#3b2433');
    for (let i = 0; i < 90; i++) {
      const x = (r() * (W - 8)) | 0, y = (Y + 10 + r() * 90) | 0, w = 3 + ((r() * 5) | 0);
      const deep = y > Y + 50;
      p.rect(x, y, w, 3, deep ? '#4d2f3d' : '#9a6a52'); p.rect(x, y + 3, w, 1, deep ? '#2c1a2a' : '#5a3636'); p.rect(x, y, w - 1, 1, deep ? '#5f3c48' : '#b98a68');
    }
    p.rect(0, Y, W, 6, '#4fae52');
    p.rect(0, Y, W, 2, '#b4ee6a');
    p.rect(0, Y + 6, W, 1, '#2f7d4a');
    for (let x = 0; x < W; x += 3) {
      const d = 1 + ((r() * 5) | 0);
      p.rect(x, Y + 6, 2, d, '#3f9a4c'); p.set(x, Y + 6 + d, '#2c2148');
      if (r() > 0.45) { const t = 1 + ((r() * 4) | 0); p.rect(x + 1, Y - t, 1, t, t > 2 ? '#6fcf5a' : '#b4ee6a'); }
    }
    for (let i = 0; i < 9; i++) {
      const x = 6 + i * 21 + ((r() * 9) | 0), c = ['#ff8fa3', '#ffe66d', '#ffffff', '#a48bf0'][i % 4];
      p.rect(x, Y - 4, 1, 4, '#2f7d4a'); p.rect(x - 1, Y - 5, 3, 1, c); p.rect(x, Y - 6, 1, 3, c); p.set(x, Y - 5, '#ff9f43');
    }
    return p.toCanvas();
  }

  const baseIslands = [island(72, 11, 0), island(58, 23, 1), island(64, 5, 2), island(30, 41, 0)];
  const baseGround = makeGround();
  const cache = [];
  function assets(i) {
    if (cache[i]) return cache[i];
    const b = BIOMES[i];
    return (cache[i] = {
      far: mountains(190, 78, 62, b.far, b.farLight, true, 3, false),
      mid: mountains(130, 40, 34, b.mid, b.midLight, false, 8, true),
      islands: baseIslands.map((c) => tinted(c, b.tint)),
      clouds: [cloud(74, 1, b.cloud), cloud(48, 2, b.cloud), cloud(100, 3, b.cloud)],
      ground: tinted(baseGround, b.ground)
    });
  }

  rnd = mulberry(1234);
  const stars = Array.from({ length: 90 }, () => ({ x: rnd(), y: rnd() * 0.62, p: rnd() * 6.28, big: rnd() > 0.9 }));
  const skyCache = {};
  let W = 320, H = 320, offY = 0;

  function loopX(x, span) { return ((x % span) + span) % span; }
  function tile(g, img, scroll, y) {
    const start = -Math.floor(loopX(scroll, img.width));
    for (let x = start; x < W; x += img.width) g.drawImage(img, x, Math.round(y));
  }

  function backLayer(g, i, dist, t) {
    const b = BIOMES[i], a = assets(i), gy = offY + P.CFG.groundY;
    const key = i + ':' + W + 'x' + H;
    if (!skyCache[key]) skyCache[key] = makeSky(b.sky, W, Math.ceil(gy) + 8);
    g.drawImage(skyCache[key], 0, 0);

    const alpha = g.globalAlpha;
    if (b.stars) {
      g.fillStyle = '#ffffff';
      for (const s of stars) {
        g.globalAlpha = alpha * b.stars * (0.55 + 0.45 * Math.sin(t * 2 + s.p));
        const x = Math.round(s.x * W), y = Math.round(s.y * gy);
        g.fillRect(x, y, 1, 1);
        if (s.big) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
      }
    }
    if (b.aurora) {
      const cols = ['#7cffb2', '#6fe8ff', '#c58bff'];
      for (let k = 0; k < 3; k++) {
        g.fillStyle = cols[k];
        for (let x = 0; x < W; x += 3) {
          const y = offY + 30 + k * 24 + Math.sin(x * 0.022 + t * 0.5 + k * 2) * 18 + Math.sin(x * 0.051 - t * 0.8) * 7;
          const len = 22 + 16 * Math.sin(x * 0.09 + t + k);
          g.globalAlpha = alpha * 0.22; g.fillRect(x, Math.round(y), 3, Math.round(len * 0.45));
          g.globalAlpha = alpha * 0.09; g.fillRect(x, Math.round(y - len * 0.6), 3, Math.round(len * 0.6));
        }
      }
    }
    g.globalAlpha = alpha;

    // sol / luna con halo
    const ox = Math.round(W * 0.76), oy = Math.round(offY + (i === 1 ? 150 : 56));
    for (let k = 3; k >= 1; k--) {
      g.fillStyle = 'rgba(' + b.glow + ',' + 0.09 + ')';
      disc(g, ox, oy, 14 + k * 8);
    }
    g.fillStyle = b.orb; disc(g, ox, oy, 15);
    if (i >= 2) { g.fillStyle = 'rgba(120,135,190,0.45)'; disc(g, ox - 5, oy - 3, 4); disc(g, ox + 5, oy + 5, 3); disc(g, ox + 4, oy - 7, 2); }
    if (i === 0) { // rayos de luz
      g.fillStyle = 'rgba(255,250,200,0.07)';
      for (let k = 0; k < 4; k++) {
        const ang = 1.75 + k * 0.33 + Math.sin(t * 0.3 + k) * 0.05;
        g.beginPath(); g.moveTo(ox, oy);
        g.lineTo(ox + Math.cos(ang) * 420, oy + Math.sin(ang) * 420);
        g.lineTo(ox + Math.cos(ang + 0.1) * 420, oy + Math.sin(ang + 0.1) * 420);
        g.fill();
      }
    }

    // nubes lejanas
    const span = W + 200;
    g.globalAlpha = alpha * 0.65;
    for (let k = 0; k < 4; k++) {
      const c = a.clouds[k % 2 ? 1 : 0];
      const x = loopX(k * span / 4 + 40 - dist * 0.04 - t * 2.5, span) - 100;
      g.drawImage(c, Math.round(x), Math.round(offY + 40 + ((k * 61) % 90)));
    }
    g.globalAlpha = alpha;

    tile(g, a.far, dist * 0.08, gy - 180);
    tile(g, a.mid, dist * 0.18, gy - 112);

    // islas flotantes con cascadas
    const ispan = Math.max(W + 130, 460);
    const layout = [[0, 0, 92], [1, 0.27, 168], [2, 0.55, 66], [3, 0.8, 140]];
    for (const [n, fx, iy] of layout) {
      const img = a.islands[n];
      const x = Math.round(loopX(fx * ispan + 40 - dist * 0.26, ispan) - 90);
      const y = Math.round(offY + iy + Math.sin(t * 0.9 + n * 2) * 3);
      if (n === 0 || n === 1) {
        const wx = x + Math.round(img.width * 0.68), top = y + 33;
        for (let yy = top; yy < gy - 20; yy += 2) {
          const f = (yy - top) / 110;
          if (f > 1) break;
          g.globalAlpha = alpha * (1 - f) * 0.85;
          g.fillStyle = (Math.floor(yy / 2 - t * 22) % 5) ? (i >= 2 ? '#6f8fd8' : '#bfefff') : '#ffffff';
          g.fillRect(wx, yy, 3, 2);
        }
        g.globalAlpha = alpha;
      }
      g.drawImage(img, x, y);
    }

    // nubes cercanas, bajas
    for (let k = 0; k < 3; k++) {
      const c = a.clouds[2];
      const s2 = W + 320;
      const x = loopX(k * s2 / 3 - dist * 0.45 - t * 4, s2) - 140;
      g.globalAlpha = alpha * 0.5;
      g.drawImage(c, Math.round(x), Math.round(gy - 52 + (k % 2) * 16));
    }
    g.globalAlpha = alpha;
  }

  function disc(g, cx, cy, r) {
    for (let y = -r; y < r; y++) {
      const w = Math.round(Math.sqrt(r * r - (y + 0.5) * (y + 0.5)));
      g.fillRect(cx - w, cy + y, w * 2, 1);
    }
  }

  // Partículas ambientales en primer plano
  const amb = Array.from({ length: 22 }, () => ({ x: rnd(), y: rnd(), p: rnd() * 6.28, s: 0.5 + rnd() }));
  function ambient(g, kind, dist, t, alpha) {
    const gy = offY + P.CFG.groundY;
    g.globalAlpha = alpha;
    for (let k = 0; k < amb.length; k++) {
      const a = amb[k];
      let x = a.x * W - dist * 0.55 * a.s - t * 8 * a.s + Math.sin(t * 1.3 + a.p) * 6;
      let y = a.y * gy + Math.sin(t * 0.8 + a.p * 2) * 9;
      if (kind === 'leaf' || kind === 'petal' || kind === 'snow') y += t * 9 * a.s;
      x = Math.round(loopX(x, W)); y = Math.round(loopX(y, gy));
      if (kind === 'firefly') {
        const on = 0.5 + 0.5 * Math.sin(t * 3 + a.p * 3);
        g.fillStyle = 'rgba(255,240,130,' + on * 0.25 + ')'; g.fillRect(x - 1, y - 1, 4, 4);
        g.fillStyle = 'rgba(255,250,180,' + on + ')'; g.fillRect(x, y, 2, 2);
      } else if (kind === 'snow') {
        g.fillStyle = '#d8fff0'; g.fillRect(x, y, a.s > 1.1 ? 2 : 1, a.s > 1.1 ? 2 : 1);
      } else if (k < 12) {
        const flip = Math.sin(t * 5 + a.p) > 0;
        g.fillStyle = kind === 'leaf' ? '#8fdc62' : '#ffb3c8';
        g.fillRect(x, y, flip ? 3 : 2, 1); g.fillRect(x + 1, y + 1, flip ? 1 : 2, 1);
      }
    }
    g.globalAlpha = 1;
  }

  P.scenery = {
    names: BIOMES.map((b) => b.name),
    count: BIOMES.length,
    resize(w, h, o) { W = w; H = h; offY = o; for (const k in skyCache) delete skyCache[k]; },
    warm(i) { assets(i % BIOMES.length); },
    // from/to: índices de ambiente; mix 0→1 fundido
    drawBack(g, from, to, mix, dist, t) {
      backLayer(g, from, dist, t);
      if (mix > 0 && from !== to) {
        g.globalAlpha = mix;
        backLayer(g, to, dist, t);
        g.globalAlpha = 1;
      }
    },
    drawFront(g, from, to, mix, dist, t) {
      const y = offY + P.CFG.groundY - 7;
      tile(g, assets(from).ground, dist, y);
      if (mix > 0 && from !== to) { g.globalAlpha = mix; tile(g, assets(to).ground, dist, y); g.globalAlpha = 1; }
      if (H > y + 120) { g.fillStyle = '#3b2433'; g.fillRect(0, y + 120, W, H - y - 120); }
      ambient(g, BIOMES[mix > 0.5 ? to : from].amb, dist, t, 0.9);
    }
  };
})();
