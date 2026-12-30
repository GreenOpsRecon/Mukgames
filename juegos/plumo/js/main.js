/* Arranque: escalado responsive, controles (teclado, ratón, táctil) y bucle principal */
(function () {
  'use strict';
  const P = window.PLUMO, G = P.game;
  const root = document.getElementById('game');
  const screen = document.getElementById('screen');
  const sctx = screen.getContext('2d');
  const buf = P.canvas(320, 320);
  const g = buf.getContext('2d');

  function resize() {
    const cw = Math.max(1, root.clientWidth), ch = Math.max(1, root.clientHeight);
    // área lógica mínima 180×320; los formatos anchos ven más mundo y los estrechos más cielo
    let scale = Math.min(cw / 180, ch / 320);
    scale = Math.max(scale, ch / 470, cw / 760);
    const W = Math.ceil(cw / scale), H = Math.ceil(ch / scale);
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    buf.width = W; buf.height = H;
    g.imageSmoothingEnabled = false;
    screen.width = Math.round(W * scale * dpr);
    screen.height = Math.round(H * scale * dpr);
    screen.style.width = W * scale + 'px';
    screen.style.height = H * scale + 'px';
    sctx.imageSmoothingEnabled = false;
    G.resize(W, H);
    const wide = cw / ch > 1.15;
    root.classList.toggle('wide', wide);
    const u = wide ? Math.min(cw / 720, ch / 420) : Math.min(cw / 360, ch / 660);
    root.style.setProperty('--u', Math.min(1.6, u).toFixed(3) + 'px');
    draw(0);
  }

  function draw(alpha) {
    G.render(g, alpha);
    sctx.drawImage(buf, 0, 0, screen.width, screen.height);
  }

  /* ---------- Bucle con paso fijo: misma jugabilidad a 30, 60 o 144 Hz ---------- */
  let last = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - (last || now)) / 1000));
    last = now;
    acc += dt;
    while (acc >= P.CFG.step) { G.update(P.CFG.step); acc -= P.CFG.step; }
    draw(acc / P.CFG.step);
    if (G.state === 'menu' && !P.ui.panel) P.ui.drawHero(now / 1000);
  }

  /* ---------- Controles ---------- */
  function flap() {
    P.audio.unlock();
    if (G.state === 'ready') P.audio.music('play');
    G.flap();
  }

  root.addEventListener('pointerdown', (e) => {
    P.audio.unlock();
    if (e.button > 0 || e.target.closest('button, .panel')) return;
    if (G.state === 'ready' || G.state === 'playing') { e.preventDefault(); flap(); }
  });
  // iOS antiguo: el audio solo se activa en touchend
  root.addEventListener('touchend', () => P.audio.unlock(), { passive: true });
  root.addEventListener('click', () => { P.audio.unlock(); P.audio.refresh(); });

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const jump = e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW';
    const enter = e.code === 'Enter' || e.code === 'NumpadEnter';
    const inGame = G.state === 'ready' || G.state === 'playing';

    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (P.ui.panel) P.ui.openPanel(null);
      else if (G.state === 'playing' || G.state === 'resuming') G.pause();
      else if (G.state === 'paused') G.resume();
      return;
    }
    if (!jump && !enter) return;
    // un botón enfocado con Tab conserva su comportamiento nativo
    const focused = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if (focused && !inGame) return;
    if (P.ui.panel) return;
    e.preventDefault();
    if (e.repeat) return;
    P.audio.unlock();
    if (inGame) flap();
    else if (G.state === 'menu') G.newRun();
    else if (G.state === 'over' && G.stateT > 0.35) G.newRun();
    else if (G.state === 'paused') G.resume();
  });

  // sin scroll, zoom ni menú contextual accidentales
  root.addEventListener('touchmove', (e) => { if (!e.target.closest('.scroll')) e.preventDefault(); }, { passive: false });
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  root.addEventListener('dblclick', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  function background() { G.pause(); P.audio.suspend(); }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) background();
    else { last = 0; P.audio.resume(); }
  });
  window.addEventListener('blur', () => G.pause());
  window.addEventListener('pagehide', background);

  P.obstacles.preload();
  P.scenery.warm(0);
  P.ui.init();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(root);
  window.addEventListener('resize', resize);
  resize();
  G.toMenu();
  P.scenery.warm(1);
  requestAnimationFrame(frame);
})();
