/* Estados, interfaz y bucle principal. */
(function () {
  const { CONFIG, storage, audio, Game, DIRS, OPPOSITE } = SNK;
  const $ = id => document.getElementById(id);
  const app = $('app');

  const sprites = SNK.sprites.build();
  document.documentElement.style.setProperty('--page', `url(${sprites.page.toDataURL()})`);
  const renderer = new SNK.Renderer($('board'), $('stage'), sprites);

  let state = 'menu';      // menu | countdown | playing | paused | dying | over
  let game = null;
  let best = storage.getBest();
  let bestAtStart = best;
  let acc = 0, last = 0, countdown = 0, countShown = 0, dying = 0;
  let recordAnnounced = false;

  /* ---------- Utilidades de interfaz ---------- */
  function setState(next) {
    state = next;
    app.dataset.state = next;
    const screens = { menu: 'menu', paused: 'pause', over: 'gameover' };
    ['menu', 'pause', 'gameover'].forEach(id => {
      const on = screens[next] === id;
      $(id).classList.toggle('is-open', on);
      $(id).inert = !on;
    });
    $('btn-pause').disabled = !(next === 'playing' || next === 'countdown' || next === 'paused');
  }

  function bump(el) {
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }

  function toast(message) {
    const el = $('toast');
    el.textContent = message;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  function updateHud() {
    $('score').textContent = game && state !== 'menu' ? game.score : 0;
    $('best').textContent = best;
    $('menu-best').textContent = best;
    const level = game && state !== 'menu' ? game.level : 1;
    const speed = game && state !== 'menu' ? game.speed : CONFIG.BASE_SPEED;
    $('level').textContent = level;
    const ratio = (speed - CONFIG.BASE_SPEED) / (CONFIG.MAX_SPEED - CONFIG.BASE_SPEED);
    const lit = 1 + Math.round(ratio * 11);
    [...$('speed').children].forEach((s, i) => s.classList.toggle('on', i < lit));
  }

  function updateSoundButtons() {
    document.querySelectorAll('[data-sound]').forEach(b => {
      b.classList.toggle('is-muted', audio.muted);
      b.setAttribute('aria-pressed', String(!audio.muted));
      b.setAttribute('aria-label', audio.muted ? 'Activar sonido' : 'Desactivar sonido');
    });
  }

  /* La cuadrícula adopta la proporción del hueco disponible para aprovecharlo. */
  function boardSize() {
    const { MIN_CELLS: min, MAX_CELLS: max } = CONFIG;
    const r = $('stage').clientWidth / Math.max(1, $('stage').clientHeight);
    const long = ratio => Math.max(min, Math.min(max, Math.round(min * ratio)));
    return r >= 1 ? [long(r), min] : [min, long(1 / r)];
  }

  function newGame() {
    const [cols, rows] = boardSize();
    game = new Game(cols, rows);
    renderer.resetEffects();
    renderer.setBoard(cols, rows);
    acc = 0;
  }

  /* ---------- Transiciones ---------- */
  function play() {
    if (state === 'countdown' || state === 'playing' || state === 'dying') return;
    document.activeElement && document.activeElement.blur();
    $('confetti').replaceChildren();
    $('toast').classList.remove('show');
    setState('countdown');
    newGame();
    bestAtStart = best;
    recordAnnounced = false;
    startCountdown(1.5);
    updateHud();
  }

  function startCountdown(seconds) {
    countdown = seconds;
    countShown = 0;
    setState('countdown');
  }

  function pause() {
    if (state !== 'playing' && state !== 'countdown') return;
    $('countdown').textContent = '';
    setState('paused');
  }

  function resume() {
    if (state !== 'paused') return;
    document.activeElement && document.activeElement.blur();
    startCountdown(1.5);
  }

  function menu() {
    $('confetti').replaceChildren();
    $('countdown').textContent = '';
    setState('menu');
    newGame();           // partida de demostración tras el menú
    updateHud();
  }

  /* El récord puede cambiar desde fuera (otra pestaña o la cuenta en la nube). */
  function refreshBest() {
    const stored = storage.getBest();
    if (stored <= best) return;
    best = bestAtStart = stored;
    updateHud();
  }

  function saveRecord() {
    refreshBest();
    if (game.score <= best) return;
    best = game.score;
    storage.setBest(best);
    bump($('best'));
    if (!recordAnnounced && bestAtStart > 0) {
      recordAnnounced = true;
      toast('NEW BEST!');
      audio.record();
    }
  }

  function gameOver() {
    const record = game.score > bestAtStart;
    $('over-title').setAttribute('aria-label', game.won ? 'You win' : 'Game over');
    SNK.sprites.title($('over-title'), game.won ? 'WIN' : 'GAME', 'red');
    SNK.sprites.title($('over-title-2'), game.won ? 'NER' : 'OVER', 'red');
    $('final-score').textContent = game.score;
    $('final-best').textContent = best;
    $('new-record').hidden = !record;
    setState('over');
    if (record) { confetti(); audio.record(); }
    setTimeout(() => { if (state === 'over') $('btn-again').focus({ preventScroll: true }); }, 450);
  }

  function confetti() {
    const colors = ['#ffdc2e', '#ff5540', '#8fe04a', '#4fd8ff', '#ffffff'];
    const box = $('confetti');
    box.replaceChildren(...Array.from({ length: 70 }, (_, i) => {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = Math.random() * 1.2 + 's';
      s.style.animationDuration = 2 + Math.random() * 1.8 + 's';
      return s;
    }));
  }

  /* ---------- Simulación ---------- */
  function tick() {
    const result = game.step();
    if (result.type === 'eat') {
      renderer.onEat(result.at);
      audio.eat(game.apples);
      saveRecord();
      updateHud();
      bump($('score'));
      if (result.levelUp) {
        audio.levelUp();
        toast('NIVEL ' + game.level);
        bump($('level'));
      }
      if (result.won) die();
    } else if (result.type === 'die') {
      die();
    }
  }

  function die() {
    setState('dying');
    dying = 1.35;
    if (!game.won) {
      renderer.onDie(game.snake[0]);
      audio.die();
      if (navigator.vibrate) navigator.vibrate([60, 40, 90]);
    }
  }

  /* La demo del menú persigue la manzana evitando chocar. */
  function demoSteer() {
    const head = game.snake[0], apple = game.apple;
    const options = Object.keys(DIRS)
      .filter(d => d !== OPPOSITE[game.dir])
      .map(d => ({ d, x: head.x + DIRS[d].x, y: head.y + DIRS[d].y }))
      .filter(o => !game.collision(o.x, o.y));
    if (!options.length) return;
    const score = o => Math.abs(o.x - apple.x) + Math.abs(o.y - apple.y) + (o.d === game.dir ? 0 : 0.2);
    options.sort((a, b) => score(a) - score(b));
    game.turn(options[0].d);
  }

  function update(dt) {
    if (state === 'countdown') {
      countdown -= dt;
      const n = Math.ceil(countdown / 0.5);
      if (n !== countShown) {
        countShown = n;
        const el = $('countdown');
        el.textContent = n > 0 ? String(n) : '¡YA!';
        bump(el);
        audio.beep(n <= 0);
      }
      if (countdown <= 0) {
        setState('playing');
        setTimeout(() => { if (state !== 'countdown') $('countdown').textContent = ''; }, 350);
      }
    } else if (state === 'playing') {
      acc += dt * 1000;
      while (state === 'playing' && acc >= game.interval) {
        acc -= game.interval;
        tick();
      }
    } else if (state === 'menu') {
      acc += dt * 1000;
      while (acc >= game.interval) {
        acc -= game.interval;
        demoSteer();
        const r = game.step();
        if (r.type === 'eat') renderer.onEat(r.at);
        if (r.type === 'die' || game.snake.length > 28) { newGame(); break; }
      }
    } else if (state === 'dying') {
      dying -= dt;
      if (dying <= 0) gameOver();
    }
  }

  function frame(now) {
    // Paso de tiempo limitado para que un parón no provoque saltos.
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    update(dt);
    // Interpolación independiente de los FPS.
    let alpha = 1;
    if (state === 'playing' || state === 'menu' || ((state === 'paused' || state === 'countdown') && acc > 0)) {
      alpha = Math.min(1, acc / game.interval);
    }
    renderer.draw(game, alpha, state === 'paused' ? 0 : dt);
    requestAnimationFrame(frame);
  }

  /* ---------- Entradas ---------- */
  function onDirection(dir) {
    audio.unlock();
    if (state === 'playing' || state === 'countdown') game.turn(dir);
  }

  function toggleSound() {
    audio.toggle();
    updateSoundButtons();
  }

  function onAction(action) {
    audio.unlock();
    if (action === 'sound') return toggleSound();
    if (action === 'pause') {
      if (state === 'paused') resume();
      else pause();
    }
    if (action === 'confirm') {
      if (state === 'menu' || state === 'over') { audio.click(); play(); }
      else if (state === 'paused') resume();
    }
  }

  function button(id, handler) {
    $(id).addEventListener('click', () => { audio.unlock(); audio.click(); handler(); });
  }
  button('btn-play', play);
  button('btn-again', play);
  button('btn-restart', () => { setState('over'); play(); });
  button('btn-menu', menu);
  button('btn-quit', menu);
  button('btn-resume', resume);
  button('btn-pause', () => (state === 'paused' ? resume() : pause()));
  document.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', () => { audio.unlock(); toggleSound(); }));
  SNK.bindInput({ surface: app, pad: $('pad'), onDirection, onAction });

  window.addEventListener('storage', refreshBest);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', pause);
  window.addEventListener('orientationchange', pause);

  if (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0) app.classList.add('touch');

  new ResizeObserver(() => {
    renderer.resize();
    // En el menú, la demo se adapta a la nueva forma de la pantalla.
    if (state === 'menu' && game && String(boardSize()) !== String([game.cols, game.rows])) newGame();
  }).observe($('stage'));

  /* ---------- Arranque ---------- */
  ['menu-title', 'hud-title'].forEach(id => SNK.sprites.title($(id), 'SNAKE'));
  ['menu-head', 'hud-head'].forEach(id => {
    const c = $(id), img = sprites.head.idle.down;
    c.width = img.width; c.height = img.height;
    c.getContext('2d').drawImage(img, 0, 0);
  });
  const icon = $('menu-apple');
  icon.width = sprites.apple.width; icon.height = sprites.apple.height;
  icon.getContext('2d').drawImage(sprites.apple, 0, 0);

  for (let i = 0; i < 12; i++) $('speed').appendChild(document.createElement('i'));
  updateSoundButtons();
  menu();
  if (document.fonts) document.fonts.load('10px "Press Start 2P"').catch(() => {});
  requestAnimationFrame(now => { last = now; requestAnimationFrame(frame); });
})();
