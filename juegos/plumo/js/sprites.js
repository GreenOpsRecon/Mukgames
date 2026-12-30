/* Pixel art procedural: utilidades, pájaro (con skins y animaciones) y gemas */
(function () {
  'use strict';
  const P = window.PLUMO;

  P.canvas = function (w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };

  const hexCache = {};
  function rgb(hex) {
    return hexCache[hex] || (hexCache[hex] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  }
  P.rgb = rgb;
  P.mix = function (a, b, t) {
    const A = rgb(a), B = rgb(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };

  // Lienzo de píxeles individuales
  class Pix {
    constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
    set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
    get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : null; }
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
    ellipse(cx, cy, rx, ry, c) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
        for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
          const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) this.set(x, y, typeof c === 'function' ? c(x, y, dx, dy) : c);
        }
    }
    outline(color) {
      const add = [];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        if (this.get(x, y)) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) add.push([x, y]);
      }
      for (const [x, y] of add) this.set(x, y, color);
    }
    toCanvas() {
      const c = P.canvas(this.w, this.h), g = c.getContext('2d');
      const img = g.createImageData(this.w, this.h);
      this.d.forEach((col, i) => {
        if (!col) return;
        const [r, gr, b] = rgb(col);
        img.data.set([r, gr, b, 255], i * 4);
      });
      g.putImageData(img, 0, 0);
      return c;
    }
  }
  P.Pix = Pix;

  /* ---------- Pájaro: lienzo 30×28, centro del cuerpo en (15,16) ---------- */
  const OUT = '#1b1433';
  P.BIRD_CX = 15; P.BIRD_CY = 16;

  function accessory(p, s) {
    const c = s.accColor, d = P.mix(c, OUT, 0.35), l = P.mix(c, '#ffffff', 0.5);
    switch (s.acc) {
      case 'scarf':
        p.rect(9, 20, 12, 2, c); p.rect(11, 22, 9, 1, d); p.rect(8, 19, 2, 3, c); p.set(12, 20, l); p.set(13, 20, l);
        break;
      case 'leaf':
        p.rect(14, 5, 1, 3, d); p.rect(15, 4, 4, 2, c); p.rect(16, 3, 4, 1, l); p.set(19, 4, c); p.rect(11, 5, 3, 2, c); p.set(11, 4, l);
        break;
      case 'flame':
        [[13, 3, 1], [12, 4, 3], [15, 5, 2], [10, 6, 4], [15, 6, 3]].forEach(([x, y, w]) => p.rect(x, y, w, 1, c));
        p.rect(12, 6, 3, 2, l); p.set(17, 4, c);
        break;
      case 'beanie':
        p.ellipse(15, 9.5, 7, 4.5, (x, y) => (y < 8 ? l : c)); p.rect(8, 10, 14, 2, '#ffffff'); p.ellipse(15, 4.5, 2, 2, '#ffffff');
        break;
      case 'antenna':
        p.rect(14, 4, 1, 4, '#616d86'); p.ellipse(14.5, 3.5, 1.6, 1.6, c); p.set(14, 3, '#ffffff'); p.rect(10, 12, 2, 1, OUT); p.set(10, 20, '#616d86'); p.set(19, 21, '#616d86');
        break;
      case 'moon':
        p.rect(12, 3, 3, 1, c); p.rect(11, 4, 2, 2, c); p.rect(12, 6, 3, 1, c); p.set(17, 4, l); p.set(9, 14, c);
        break;
      case 'crown':
        p.rect(11, 6, 9, 2, c); p.set(11, 4, c); p.set(11, 5, c); p.rect(15, 3, 1, 3, c); p.set(14, 5, c); p.set(16, 5, c); p.set(19, 4, c); p.set(19, 5, c); p.set(15, 6, '#e8452f'); p.set(12, 6, l);
        break;
    }
  }

  // wing: 0 arriba, 1 media, 2 abajo, 3 media-baja · eye: open | blink | wide | dead | happy
  function drawBird(s, wing, eye) {
    const p = new Pix(30, 28);
    // cola
    p.rect(3, 14, 5, 2, s.wing); p.rect(2, 17, 6, 2, s.shade); p.rect(4, 12, 3, 2, s.light); p.set(2, 14, s.tip); p.set(1, 17, s.tip);
    // patitas
    p.rect(12, 25, 2, 2, s.beak); p.rect(17, 25, 2, 2, s.beak); p.set(14, 26, s.beak); p.set(19, 26, s.beak);
    // cuerpo redondeado con sombreado
    p.ellipse(15, 16, 9.6, 9.2, (x, y, dx, dy) => {
      const v = dx * 0.45 + dy * 0.9;
      if (v > 0.6) return s.shade;
      if (v < -0.62) return s.light;
      if (v > 0.45 && (x + y) % 2) return s.shade;
      return s.body;
    });
    p.ellipse(17, 20, 6, 4.6, (x, y, dx, dy) => (dy > 0.5 ? P.mix(s.belly, s.shade, 0.3) : s.belly));
    // penacho
    p.rect(14, 6, 2, 2, s.body); p.set(13, 5, s.light); p.set(16, 6, s.body); p.set(17, 5, s.body);
    // mofletes
    p.rect(21, 19, 2, 1, '#ff8fa3');

    // ojo grande y expresivo
    if (eye === 'dead') {
      p.ellipse(20, 13.5, 4.6, 4.8, '#ffffff');
      [[18, 11], [19, 12], [20, 13], [21, 14], [22, 15], [22, 11], [21, 12], [19, 14], [18, 15]].forEach(([x, y]) => p.set(x, y, OUT));
    } else if (eye === 'blink' || eye === 'happy') {
      p.ellipse(20, 13.5, 4.4, 4.4, s.light);
      if (eye === 'happy') { p.rect(19, 12, 3, 1, OUT); p.set(18, 13, OUT); p.set(22, 13, OUT); }
      else { p.rect(18, 14, 5, 1, OUT); p.set(17, 13, OUT); }
    } else {
      p.ellipse(20, 13.5, 4.8, 5.1, '#ffffff');
      const wide = eye === 'wide';
      p.rect(wide ? 21 : 20, wide ? 13 : 12, wide ? 2 : 3, wide ? 2 : 4, OUT);
      p.set(wide ? 21 : 20, wide ? 13 : 12, '#ffffff');
      if (!wide) p.set(22, 15, '#7a6fb0');
    }
    // pico
    p.rect(23, 16, 4, 2, s.beak); p.rect(27, 17, 1, 1, s.beak); p.rect(23, 18, 3, 2, P.mix(s.beak, OUT, 0.3)); p.rect(23, 16, 3, 1, P.mix(s.beak, '#ffffff', 0.45));
    if (eye === 'wide') p.rect(23, 18, 3, 1, OUT);

    accessory(p, s);
    p.outline(OUT);

    // ala (encima, con su propio contorno)
    const w = new Pix(30, 28);
    if (wing === 0) { w.ellipse(10.5, 13, 3.6, 5.4, s.wing); w.rect(7, 7, 2, 4, s.wing); w.rect(7, 7, 2, 2, s.tip); w.rect(10, 8, 2, 2, s.tip); }
    else if (wing === 2) { w.ellipse(10.5, 20, 3.8, 4.8, s.wing); w.rect(7, 22, 2, 3, s.wing); w.rect(7, 24, 2, 2, s.tip); w.rect(10, 23, 2, 2, s.tip); }
    else { const y = wing === 1 ? 16 : 17.5; w.ellipse(10, y, 5.6, 3.4, s.wing); w.rect(3, y - 2, 3, 2, s.tip); w.rect(3, y + 1, 4, 1, s.tip); }
    for (let y = 0; y < 28; y++) for (let x = 0; x < 30; x++) {
      if (w.get(x, y) === s.wing && !w.get(x, y - 1)) w.set(x, y, s.light);
    }
    w.outline(OUT);
    w.d.forEach((c, i) => { if (c) p.d[i] = c; });
    return p.toCanvas();
  }

  const birdCache = {};
  P.birdFrame = function (skinId, wing, eye) {
    const key = skinId + wing + eye;
    if (!birdCache[key]) birdCache[key] = drawBird(P.SKINS.find((k) => k.id === skinId) || P.SKINS[0], wing, eye);
    return birdCache[key];
  };

  // Pájaro en reposo / aleteando para menús
  P.drawMenuBird = function (ctx, skinId, t) {
    const wing = [0, 1, 2, 3][Math.floor(t * 9) % 4];
    const cycle = t % 3.4;
    const eye = cycle > 3.25 ? 'blink' : cycle > 2.3 && cycle < 2.75 && Math.floor(t / 3.4) % 3 === 2 ? 'happy' : 'open';
    ctx.drawImage(P.birdFrame(skinId, wing, eye), 0, 0);
  };

  /* ---------- Gema giratoria ---------- */
  P.gemFrames = [1, 0.7, 0.3, 0.7].map((sx, f) => {
    const p = new Pix(13, 15);
    const w = Math.max(1.2, 4.6 * sx);
    for (let y = 1; y < 14; y++) {
      const k = y < 5 ? (y + 1) / 6 : y < 8 ? 1 : (14 - y) / 7;
      const half = w * k;
      for (let x = Math.floor(6.5 - half); x < 6.5 + half; x++) {
        const u = (x + 0.5 - 6.5) / Math.max(half, 0.5);
        let c = u < -0.3 ? '#8ffcff' : u < 0.35 ? (f === 3 ? '#8ffcff' : '#35d6ff') : '#1f86d6';
        if (y < 4) c = P.mix(c, '#ffffff', 0.45);
        if (y > 10) c = P.mix(c, '#3a2a8a', 0.35);
        p.set(x, y, c);
      }
    }
    p.set(5, 4, '#ffffff'); p.set(5, 5, '#ffffff');
    p.outline(OUT);
    return p.toCanvas();
  });
})();
