/* Motor: estado, física a paso fijo, colisiones, puntuación, gemas, partículas y dibujo */
(function () {
  'use strict';
  const P = window.PLUMO, C = P.CFG;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const BIOME_TYPES = [
    ['stone', 'column', 'wood'],
    ['column', 'wood', 'stone', 'crystal'],
    ['energy', 'crystal', 'stone'],
    ['crystal', 'energy', 'column']
  ];

  const view = { W: 320, H: 320, offY: 0 };
  const G = {
    state: 'menu', view,
    t: 0, dist: 0, score: 0, runGems: 0, near: 0,
    bird: { x: 80, y: 140, prevY: 140, vy: 0, angle: 0, wingT: 9, squash: 0, happy: 0 },
    obs: [], gems: [], parts: [], texts: [],
    biome: { from: 0, to: 0, mix: 0 },
    shake: 0, flash: 0, freeze: 0, deadT: 0, landT: -1, countdown: 0,
    bestAtStart: 0, recordShown: false, speed: 40, lastGapY: 145, lastType: '',
    stateT: 0, menuT: 0
  };
  P.game = G;

  function setState(s) { G.state = s; G.stateT = 0; P.ui.onState(s); }

  G.resize = function (W, H) {
    view.W = W; view.H = H;
    view.offY = Math.max(0, Math.round((H - 320) * 0.45));
    const old = G.bird.x;
    G.bird.x = Math.round(clamp(W * 0.3, 50, 170));
    const dx = G.bird.x - old; // conservar la distancia al girar el dispositivo
    G.obs.forEach((o) => (o.x += dx));
    G.gems.forEach((m) => (m.x += dx));
    P.scenery.resize(W, H, view.offY);
  };

  function clearRun() {
    G.score = 0; G.runGems = 0; G.near = 0;
    G.obs = []; G.gems = []; G.parts = []; G.texts = [];
    G.shake = G.flash = G.freeze = 0; G.landT = -1;
    Object.assign(G.bird, { y: 140, prevY: 140, vy: 0, angle: 0, wingT: 9, squash: 0, happy: 0 });
  }

  G.toMenu = function () {
    clearRun();
    setState('menu');
    P.audio.music('menu');
  };

  G.newRun = function () {
    clearRun();
    G.bestAtStart = P.save.best;
    G.recordShown = false;
    G.biome.from = G.biome.to = 0; G.biome.mix = 0;
    G.lastGapY = 145;
    setState('ready');
    P.ui.updateHud();
    P.audio.music('play');
  };

  G.flap = function () {
    if (G.state === 'ready') {
      setState('playing');
      // primeros obstáculos cercanos, para no esperar en pantallas anchas
      let x = G.bird.x + 230;
      do { spawn(x); x += P.difficulty(0).spacing; } while (x < view.W + 40);
    }
    if (G.state !== 'playing') return;
    const b = G.bird;
    b.vy = C.flap;
    b.wingT = 0;
    b.squash = 1;
    P.audio.play('flap');
    for (let i = 0; i < 4; i++) part(b.x - 6, b.y + 5, rand(-55, -15), rand(10, 60), rand(0.25, 0.5), i % 2 ? '#ffffff' : P.SKINS.find((s) => s.id === P.save.skin).body, 2, 80);
  };

  G.pause = function () {
    if (G.state !== 'playing' && G.state !== 'resuming') return;
    setState('paused');
    P.audio.music('duck');
  };
  G.resume = function () {
    if (G.state !== 'paused') return;
    G.countdown = 1.2;
    setState('resuming');
    P.audio.music('play');
  };

  /* ---------- Generación ---------- */
  function spawn(x) {
    const d = P.difficulty(G.score + G.obs.filter((o) => !o.passed).length);
    const margin = 30 + d.bob;
    const lo = margin + d.gap / 2, hi = C.groundY - margin - d.gap / 2;
    // el siguiente hueco nunca se aleja tanto que sea imposible alcanzarlo
    const gapY = G.obs.length ? clamp(G.lastGapY + rand(-74, 74), lo, hi) : clamp(145 + rand(-25, 25), lo, hi);
    G.lastGapY = gapY;
    const pool = BIOME_TYPES[G.biome.to].filter((t) => t !== G.lastType);
    const type = pool[(Math.random() * pool.length) | 0];
    G.lastType = type;
    const o = P.obstacles.create(x, gapY, d.gap, type, (Math.random() * 3) | 0, d.bob);
    o.intro = x < view.W + 22 ? 1 : 0;
    G.obs.push(o);
    if (Math.random() < 0.42) {
      const between = Math.random() < 0.4;
      G.gems.push({
        x: between ? x + d.spacing / 2 : x,
        y: clamp(gapY + rand(-1, 1) * (between ? 34 : d.gap / 2 - 18), 30, C.groundY - 30),
        owner: between ? null : o, off: 0, phase: rand(0, TAU)
      });
      const m = G.gems[G.gems.length - 1];
      m.off = m.y - gapY;
    }
  }

  /* ---------- Efectos ---------- */
  function part(x, y, vx, vy, life, color, size, grav) {
    if (G.parts.length > 260) G.parts.shift();
    G.parts.push({ x, y, vx, vy, life, max: life, color, size: size || 1, grav: grav || 0 });
  }
  function burst(x, y, n, colors, sp, grav, life) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(sp * 0.3, sp);
      part(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(life * 0.5, life), colors[i % colors.length], Math.random() > 0.6 ? 2 : 1, grav);
    }
  }
  function floatText(x, y, str, color) { G.texts.push({ x, y, str, color, life: 0.9 }); }
  const fireworkColors = ['#ffd23f', '#ff5a8a', '#57f2ff', '#8dff7a', '#ffffff', '#c58bff'];
  G.celebrate = function () {
    for (let i = 0; i < 5; i++)
      burst(rand(view.W * 0.12, view.W * 0.88), rand(20, 130) + view.offY * 0.3, 26, [fireworkColors[i], '#ffffff'], 120, 90, 1.3);
  };

  function announce(list) {
    if (!list.length) return;
    list.forEach((n) => P.ui.toast(n.title, n.text));
    P.audio.play('unlock');
    P.ui.updateHud();
  }
  const runInfo = () => ({ score: G.score, near: G.near });

  /* ---------- Fin de partida ---------- */
  function die(onGround) {
    const b = G.bird;
    setState('dying');
    G.deadT = 0;
    G.freeze = 0.09;
    G.flash = 1;
    G.shake = P.save.opts.shake ? 1 : 0;
    b.vy = onGround ? 0 : -165;
    P.audio.play('hit');
    if (!onGround) setTimeout(() => P.audio.play('fall'), 110);
    P.audio.music('duck');
    const skin = P.SKINS.find((s) => s.id === P.save.skin);
    burst(b.x, b.y, 18, [skin.body, skin.light, '#ffffff'], 130, 180, 0.8);
    burst(b.x + 8, b.y, 8, ['#fff6a0', '#ffffff'], 90, 0, 0.3);
    if (navigator.vibrate && P.save.opts.shake) { try { navigator.vibrate(60); } catch (e) { /* sin vibración */ } }
  }

  function finish() {
    const s = P.save;
    const isRecord = G.score > G.bestAtStart;
    const medal = P.MEDALS.find((m) => G.score >= m.min) || null;
    s.stats.runs++;
    s.stats.total += G.score;
    if (medal) s.gems += medal.bonus;
    const news = P.checkProgress(runInfo());
    P.persist();
    setState('over');
    P.ui.showResults({ score: G.score, best: s.best, isRecord, medal, gems: G.runGems });
    announce(news);
    if (isRecord) { P.audio.play('record'); G.celebrate(); }
  }

  /* ---------- Actualización (paso fijo) ---------- */
  G.update = function (dt) {
    const b = G.bird;
    b.prevY = b.y;
    if (G.state === 'paused') return;
    G.stateT += dt;
    if (G.state === 'resuming') {
      G.countdown -= dt;
      if (G.countdown <= 0) { G.state = 'playing'; P.ui.onState('playing'); }
      return;
    }
    if (G.freeze > 0) { G.freeze -= dt; return; }

    G.t += dt;
    const playing = G.state === 'playing';
    const diff = P.difficulty(G.score);
    G.speed = playing ? diff.speed : G.state === 'menu' || G.state === 'ready' ? 34 : Math.max(0, G.speed - 260 * dt);
    G.dist += G.speed * dt;

    // ambiente según puntuación (o rotando en el menú)
    const bm = G.biome;
    let target = bm.to;
    if (G.state === 'menu') { G.menuT += dt; target = Math.floor(G.menuT / 14) % P.scenery.count; }
    else if (playing) target = Math.floor(G.score / C.biomeEvery) % P.scenery.count;
    if (target !== bm.to && bm.mix === 0) { bm.to = target; P.scenery.warm(target); }
    if (bm.from !== bm.to) {
      bm.mix += dt / 1.6;
      if (bm.mix >= 1) { bm.from = bm.to; bm.mix = 0; }
    }

    G.shake = Math.max(0, G.shake - dt * 3);
    G.flash = Math.max(0, G.flash - dt * 4);
    b.wingT += dt;
    b.squash = Math.max(0, b.squash - dt * 7);
    b.happy = Math.max(0, b.happy - dt);

    for (let i = G.parts.length - 1; i >= 0; i--) {
      const p = G.parts[i];
      p.life -= dt;
      if (p.life <= 0) { G.parts.splice(i, 1); continue; }
      p.vy += p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (let i = G.texts.length - 1; i >= 0; i--) {
      const x = G.texts[i];
      x.life -= dt; x.y -= 24 * dt;
      if (x.life <= 0) G.texts.splice(i, 1);
    }

    if (G.state === 'ready') {
      b.y = 140 + Math.sin(G.t * 3.4) * 5;
      b.angle = 0;
      if (b.wingT > 0.34) b.wingT = 0;
      return;
    }

    if (G.state === 'dying') {
      G.deadT += dt;
      if (G.landT < 0) {
        b.vy = Math.min(C.maxFall * 1.2, b.vy + C.gravity * dt);
        b.y += b.vy * dt;
        b.angle += dt * 9;
        if (b.y + C.radius >= C.groundY) {
          b.y = C.groundY - C.radius;
          G.landT = 0;
          b.angle = Math.PI * 0.55;
          P.audio.play('thud');
          if (P.save.opts.shake) G.shake = Math.max(G.shake, 0.6);
          burst(b.x, C.groundY, 14, ['#d9b98c', '#a8755a', '#ffffff'], 80, 160, 0.6);
        }
      } else {
        G.landT += dt;
        if (G.landT > 0.45) finish();
      }
      return;
    }

    if (!playing) return;

    b.vy = Math.min(C.maxFall, b.vy + C.gravity * dt);
    b.y += b.vy * dt;
    const ceil = 8 - view.offY;
    if (b.y < ceil) { b.y = ceil; b.vy = 0; }
    const wantAngle = clamp((b.vy - 40) / 260, -0.42, 1.25);
    b.angle += (wantAngle - b.angle) * Math.min(1, dt * (wantAngle < b.angle ? 22 : 8));

    const skin = P.SKINS.find((s) => s.id === P.save.skin);
    if (Math.random() < dt * 22)
      part(b.x - 10, b.y + rand(-2, 6), -G.speed * rand(0.7, 1.1), rand(-10, 10), rand(0.25, 0.55), skin.trail[(Math.random() * skin.trail.length) | 0], Math.random() > 0.7 ? 2 : 1, 0);

    const move = G.speed * dt;
    for (const o of G.obs) {
      o.x -= move;
      o.intro = Math.max(0, o.intro - dt * 1.8);
      if (o.bob) o.gapY = o.baseY + Math.sin(G.t * 1.7 + o.phase) * o.bob;
    }
    for (const m of G.gems) {
      if (!m.magnet) { m.x -= move; if (m.owner) m.y = m.owner.gapY + m.off; }
    }

    const last = G.obs[G.obs.length - 1];
    if (!last || last.x < view.W + 30 - diff.spacing) spawn(last ? last.x + diff.spacing : view.W + 30);
    while (G.obs.length && G.obs[0].x < -40) G.obs.shift();

    // gemas: imán suave y recogida
    for (let i = G.gems.length - 1; i >= 0; i--) {
      const m = G.gems[i];
      const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy);
      if (d < 26) m.magnet = true;
      if (m.magnet && d > 0) { const v = Math.min(d, 330 * dt); m.x += (dx / d) * v; m.y += (dy / d) * v; }
      if (d < 12) {
        G.gems.splice(i, 1);
        G.runGems++; P.save.gems++; P.save.stats.gems++;
        P.persist();
        P.audio.play('gem');
        burst(b.x + 6, b.y, 10, ['#8ffcff', '#ffffff', '#35d6ff'], 80, 0, 0.45);
        floatText(b.x, b.y - 16, '+1', '#8ffcff');
        announce(P.checkProgress(runInfo()));
        P.ui.updateHud();
      } else if (m.x < -20) G.gems.splice(i, 1);
    }

    // colisiones
    if (b.y + C.radius >= C.groundY) { b.y = C.groundY - C.radius; die(true); return; }
    for (const o of G.obs) {
      if (P.obstacles.hits(o, b.x, b.y, C.radius)) { die(false); return; }
      if (Math.abs(o.x - b.x) < P.obstacles.W / 2) {
        const clear = Math.min(b.y - C.radius - (o.gapY - o.gap / 2), o.gapY + o.gap / 2 - (b.y + C.radius));
        o.minDist = Math.min(o.minDist, clear);
      }
      if (!o.passed && o.x < b.x) score(o);
    }
  };

  function score(o) {
    const b = G.bird, s = P.save;
    o.passed = true;
    G.score++;
    b.happy = 0.45;
    P.audio.play('point');
    burst(o.x, o.gapY, 12, ['#fff6a0', '#ffffff', '#ffd23f'], 75, 0, 0.55);
    if (o.minDist < 4) {
      G.near++;
      floatText(b.x + 16, b.y - 18, '¡UY!', '#ffb3c8');
      P.audio.play('near');
    }
    if (G.score > s.best) {
      s.best = G.score;
      if (!G.recordShown && G.bestAtStart > 0) {
        G.recordShown = true;
        P.ui.banner('¡NUEVO RÉCORD!');
        P.audio.play('record');
        G.celebrate();
      }
    }
    if (G.score % C.biomeEvery === 0) P.ui.banner(P.scenery.names[Math.floor(G.score / C.biomeEvery) % P.scenery.count].toUpperCase());
    announce(P.checkProgress(runInfo()));
    P.persist();
    P.ui.updateHud(true);
  }

  /* ---------- Dibujo ---------- */
  G.render = function (g, alpha) {
    const { W, H, offY } = view;
    const b = G.bird, bm = G.biome;
    const moving = G.state === 'playing';
    const lead = moving ? G.speed * C.step * alpha : 0; // interpolación
    const by = b.prevY + (b.y - b.prevY) * alpha;

    g.save();
    if (G.shake > 0) g.translate(Math.round(rand(-4, 4) * G.shake), Math.round(rand(-4, 4) * G.shake));
    P.scenery.drawBack(g, bm.from, bm.to, bm.mix, G.dist + lead, G.t);

    for (const o of G.obs) {
      const x = o.x;
      o.x -= lead;
      if (o.x > -30 && o.x < W + 30) {
        if (o.intro > 0) {
          const gap = o.gap, k = o.intro * o.intro;
          g.globalAlpha = 1 - k;
          o.gap = gap + k * 220;
          P.obstacles.draw(g, o, offY, G.t);
          o.gap = gap;
          g.globalAlpha = 1;
        } else P.obstacles.draw(g, o, offY, G.t);
      }
      o.x = x;
    }

    for (const m of G.gems) {
      const bob = Math.sin(G.t * 4 + m.phase) * 2;
      const x = Math.round(m.x - (m.magnet ? 0 : lead)), y = Math.round(m.y + offY + (m.magnet ? 0 : bob));
      g.fillStyle = 'rgba(140,250,255,' + (0.18 + 0.1 * Math.sin(G.t * 6 + m.phase)) + ')';
      g.fillRect(x - 8, y - 5, 16, 10); g.fillRect(x - 5, y - 9, 10, 18);
      g.drawImage(P.gemFrames[Math.floor(G.t * 7 + m.phase) % 4], x - 6, y - 7);
    }

    P.scenery.drawFront(g, bm.from, bm.to, bm.mix, G.dist + lead, G.t);

    if (G.state !== 'menu') drawBird(g, b.x, by + offY);

    for (const p of G.parts) {
      g.globalAlpha = Math.min(1, (p.life / p.max) * 1.8);
      g.fillStyle = p.color;
      g.fillRect(Math.round(p.x), Math.round(p.y + offY), p.size, p.size);
    }
    g.globalAlpha = 1;

    g.font = '8px PressStart, monospace';
    g.textAlign = 'center';
    for (const x of G.texts) {
      g.globalAlpha = Math.min(1, x.life * 3);
      const tx = Math.round(x.x), ty = Math.round(x.y + offY);
      g.fillStyle = '#1b1433'; g.fillText(x.str, tx + 1, ty + 1);
      g.fillStyle = x.color; g.fillText(x.str, tx, ty);
    }
    g.globalAlpha = 1;
    g.restore();

    if (G.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + G.flash * 0.75 + ')'; g.fillRect(0, 0, W, H); }
  };

  function drawBird(g, x, y) {
    const b = G.bird, dead = G.state === 'dying' || G.state === 'over';
    let wing, eye = 'open';
    if (dead) { wing = 0; eye = 'dead'; }
    else {
      if (b.wingT < 0.34) wing = [2, 3, 1, 0][Math.min(3, (b.wingT / 0.085) | 0)];
      else wing = b.vy > 190 ? (Math.floor(G.t * 16) % 2 ? 0 : 1) : 1;
      if (b.vy > 215) eye = 'wide';
      else if (b.happy > 0) eye = 'happy';
      else if (G.t % 3.2 > 3.08) eye = 'blink';
    }
    // sombra proyectada en el suelo
    const gy = view.offY + C.groundY;
    const k = clamp(1 - (gy - y) / 260, 0, 1);
    g.fillStyle = 'rgba(20,10,40,' + 0.28 * k + ')';
    const sw = Math.round(6 + 10 * k);
    g.fillRect(Math.round(x - sw / 2), gy + 1, sw, 2);

    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.rotate(Math.round(b.angle / 0.11) * 0.11);
    if (!dead) g.scale(1 - b.squash * 0.1, 1 + b.squash * 0.12);
    g.drawImage(P.birdFrame(P.save.skin, wing, eye), -P.BIRD_CX, -P.BIRD_CY);
    g.restore();

    if (G.state === 'dying' && G.landT >= 0) { // estrellitas de mareo
      for (let i = 0; i < 3; i++) {
        const a = G.t * 6 + (i * TAU) / 3;
        const sx = Math.round(x + Math.cos(a) * 11), sy = Math.round(y - 13 + Math.sin(a) * 3);
        g.fillStyle = '#ffe66d'; g.fillRect(sx - 2, sy, 5, 1); g.fillRect(sx, sy - 2, 1, 5);
      }
    }
    if (G.state === 'resuming') {
      g.font = '24px PressStart, monospace'; g.textAlign = 'center';
      const n = String(Math.ceil(G.countdown / 0.4));
      g.fillStyle = '#1b1433'; g.fillText(n, view.W / 2 + 2, view.offY + 112);
      g.fillStyle = '#fff'; g.fillText(n, view.W / 2, view.offY + 110);
    }
  }
})();
