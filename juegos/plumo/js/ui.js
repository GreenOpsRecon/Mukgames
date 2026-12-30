/* Interfaz: menús, HUD, resultados, aves, logros, ajustes, logo y avisos */
(function () {
  'use strict';
  const P = window.PLUMO;
  const $ = (id) => document.getElementById(id);
  let panel = null, confirmReset = false, bannerTimer = null, countTimer = null;

  /* ---------- Logo pixel art propio ---------- */
  const GLYPHS = {
    P: ['######.', '#######', '##...##', '##...##', '#######', '######.', '##.....', '##.....', '##.....'],
    L: ['##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '#######', '#######'],
    U: ['##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '#######', '.#####.'],
    M: ['##...##', '###.###', '#######', '#######', '##.#.##', '##...##', '##...##', '##...##', '##...##'],
    O: ['.#####.', '#######', '##...##', '##...##', '##...##', '##...##', '##...##', '#######', '.#####.']
  };
  function drawLogo() {
    const word = 'PLUMO', S = 3; // cada celda del glifo = 3 píxeles
    const w = word.length * (7 * S + 3) + 30, h = 9 * S + 14;
    const p = new P.Pix(w, h);
    const bounce = [3, 1, 0, 1, 3];
    const grad = ['#fffbe0', '#ffe66d', '#ffd23f', '#ffb52e', '#ff8a3d', '#ff5a5f'];
    const front = new P.Pix(w, h);
    [...word].forEach((ch, i) => {
      const ox = 15 + i * (7 * S + 3), oy = 3 + bounce[i];
      GLYPHS[ch].forEach((row, y) => [...row].forEach((c, x) => {
        if (c !== '#') return;
        for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) {
          const py = y * S + j;
          let col = grad[Math.min(5, Math.floor((py / (9 * S)) * 6))];
          if (j === 0 && (y === 0 || GLYPHS[ch][y - 1][x] !== '#')) col = '#ffffff';
          front.set(ox + x * S + k, oy + py, col);
        }
      }));
    });
    // relieve 3D
    for (let d = 4; d >= 1; d--) front.d.forEach((c, i) => { if (c) p.set((i % w) + (d > 2 ? 1 : 0), ((i / w) | 0) + d, d > 2 ? '#7a2a6a' : '#b8385f'); });
    front.d.forEach((c, i) => { if (c) p.d[i] = c; });
    // alas a los lados
    const wing = (x0, dir) => [[0, 10, 11], [1, 13, 9], [3, 16, 7], [5, 19, 5]].forEach(([a, y, len]) => {
      for (let k = 0; k < len; k++) { const x = x0 + dir * (a + k); p.set(x, y - (k >> 2), '#ffffff'); p.set(x, y + 1 - (k >> 2), '#bfefff'); }
    });
    wing(13, -1); wing(w - 14, 1);
    p.outline('#1b1433'); p.outline('#1b1433');
    const c = $('logo');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(p.toCanvas(), 0, 0);
  }

  /* ---------- Pájaro animado del menú ---------- */
  function drawHero(t) {
    const g = $('hero').getContext('2d');
    g.clearRect(0, 0, 60, 52);
    // islote
    const bob = Math.round(Math.sin(t * 2.2) * 2);
    g.fillStyle = 'rgba(20,10,40,0.25)';
    g.fillRect(20 + bob, 40, 20 - bob * 2, 2);
    g.fillStyle = '#1b1433'; g.fillRect(10, 42, 40, 5); g.fillRect(16, 47, 28, 3); g.fillRect(24, 50, 12, 2);
    g.fillStyle = '#6b4239'; g.fillRect(12, 45, 36, 2); g.fillRect(17, 47, 26, 2); g.fillRect(25, 49, 10, 2);
    g.fillStyle = '#4fae52'; g.fillRect(11, 43, 38, 3);
    g.fillStyle = '#b4ee6a'; g.fillRect(11, 43, 38, 1); g.fillRect(14, 41, 1, 2); g.fillRect(45, 40, 1, 3);
    g.fillStyle = '#ff8fa3'; g.fillRect(16, 40, 3, 3);
    g.fillStyle = '#ffe66d'; g.fillRect(17, 41, 1, 1);
    g.save();
    g.translate(15, 9 + bob);
    P.drawMenuBird(g, P.save.skin, t);
    g.restore();
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      const k = (t * 0.6 + i * 0.2) % 1;
      const x = Math.round(30 + Math.cos(i * 2.4) * (18 + k * 9)), y = Math.round(22 + Math.sin(i * 2.4) * (13 + k * 6));
      const s = Math.round(Math.sin(k * Math.PI) * 2);
      if (s > 0) { g.fillRect(x - s, y, s * 2 + 1, 1); g.fillRect(x, y - s, 1, s * 2 + 1); }
    }
  }

  /* ---------- Pantallas ---------- */
  const SCREENS = ['menu', 'ready', 'paused', 'over'];
  function show(id, on) { $(id).classList.toggle('hidden', !on); }

  function onState(s) {
    SCREENS.forEach((n) => show('screen-' + n, n === s));
    show('hud', s === 'ready' || s === 'playing' || s === 'paused' || s === 'resuming' || s === 'dying');
    show('btn-pause', s === 'playing' || s === 'resuming');
    if (s !== 'menu') openPanel(null);
    if (s === 'menu') refreshMenu();
    if (s !== 'over') clearInterval(countTimer);
    if (s === 'menu' || s === 'ready') { $('banner').classList.remove('on'); $('toasts').textContent = ''; }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function refreshMenu() {
    $('menu-best').textContent = P.save.best;
    $('menu-gems').textContent = P.save.gems;
    $('menu-skin').textContent = P.SKINS.find((k) => k.id === P.save.skin).name;
  }

  function updateHud(pop) {
    const G = P.game;
    $('hud-score').textContent = G.score;
    $('hud-best').textContent = P.save.best;
    $('hud-gems').textContent = P.save.gems;
    if (pop) {
      const e = $('hud-score');
      e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop');
    }
  }

  function banner(text) {
    const e = $('banner');
    e.textContent = text;
    e.classList.remove('on'); void e.offsetWidth; e.classList.add('on');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => e.classList.remove('on'), 1800);
  }

  function toast(title, text) {
    const box = $('toasts'), e = document.createElement('div');
    e.className = 'toast';
    const a = document.createElement('small'), b = document.createElement('span');
    a.textContent = title; b.textContent = text;
    e.append(a, b);
    box.append(e);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => e.remove(), 2800);
  }

  function showResults(r) {
    const el = $('res-score');
    clearInterval(countTimer);
    let n = 0;
    const inc = Math.max(1, Math.ceil(r.score / 24));
    el.textContent = 0;
    countTimer = setInterval(() => {
      n = Math.min(r.score, n + inc);
      el.textContent = n;
      if (n >= r.score) clearInterval(countTimer);
    }, 30);
    $('res-best').textContent = r.best;
    $('res-gems').textContent = '+' + (r.gems + (r.medal ? r.medal.bonus : 0));
    $('res-record').classList.toggle('hidden', !r.isRecord);
    $('screen-over').classList.toggle('is-record', r.isRecord);
    const m = $('res-medal');
    m.style.setProperty('--medal', r.medal ? r.medal.color : '#4a4270');
    m.classList.toggle('empty', !r.medal);
    $('res-medal-name').textContent = r.medal ? r.medal.name : 'SIN MEDALLA';
    const next = [...P.MEDALS].reverse().find((x) => r.score < x.min);
    $('res-next').textContent = next ? 'A ' + (next.min - r.score) + ' de la medalla de ' + next.name.toLowerCase() : '¡La medalla más alta es tuya!';
  }

  /* ---------- Paneles ---------- */
  function openPanel(name) {
    panel = name;
    confirmReset = false;
    ['skins', 'ach', 'settings'].forEach((n) => show('panel-' + n, n === name));
    if (name === 'skins') renderSkins();
    if (name === 'ach') renderAch();
    if (name === 'settings') renderSettings();
    if (!name && P.game.state === 'menu') refreshMenu();
  }

  function renderSkins() {
    const s = P.save, grid = $('skin-grid');
    $('shop-gems').textContent = s.gems;
    grid.textContent = '';
    for (const k of P.SKINS) {
      const owned = s.skins.includes(k.id), sel = s.skin === k.id;
      const b = document.createElement('button');
      b.className = 'card' + (sel ? ' selected' : '') + (owned ? '' : ' locked');
      b.dataset.skin = k.id;
      const c = P.canvas(30, 28);
      c.getContext('2d').drawImage(P.birdFrame(k.id, 1, sel ? 'happy' : 'open'), 0, 0);
      const name = document.createElement('strong'), desc = document.createElement('small'), tag = document.createElement('span');
      name.textContent = k.name;
      desc.textContent = k.desc;
      tag.className = 'tag';
      if (sel) tag.textContent = 'EN USO';
      else if (owned) tag.textContent = 'USAR';
      else if (k.score) tag.textContent = k.score + ' PTS';
      else { const i = document.createElement('i'); i.className = 'gem'; tag.append(i, String(k.cost)); if (s.gems >= k.cost) tag.classList.add('buy'); }
      b.append(c, name, desc, tag);
      grid.append(b);
    }
  }

  function pickSkin(id) {
    const s = P.save, k = P.SKINS.find((x) => x.id === id);
    if (s.skins.includes(id)) { s.skin = id; P.audio.play('button'); }
    else if (!k.score && s.gems >= k.cost) {
      s.gems -= k.cost; s.skins.push(id); s.skin = id;
      P.audio.play('unlock');
      toast('¡NUEVO ASPECTO!', k.name);
      P.checkProgress({ score: 0, near: 0 }).forEach((n) => toast(n.title, n.text));
    } else {
      P.audio.play('deny');
      toast('BLOQUEADO', k.score ? 'Consigue ' + k.score + ' puntos' : 'Te faltan ' + (k.cost - s.gems) + ' gemas');
      return;
    }
    P.persist();
    renderSkins();
    const card = document.querySelector('[data-skin="' + id + '"]');
    if (card) card.focus({ preventScroll: true });
  }

  function renderAch() {
    const s = P.save, list = $('ach-list');
    $('ach-count').textContent = s.ach.length + ' / ' + P.ACHIEVEMENTS.length;
    list.textContent = '';
    for (const a of P.ACHIEVEMENTS) {
      const li = document.createElement('li');
      if (s.ach.includes(a.id)) li.className = 'done';
      const star = document.createElement('i'), box = document.createElement('div'), n = document.createElement('strong'), d = document.createElement('small'), r = document.createElement('span');
      star.className = 'star';
      n.textContent = a.name;
      d.textContent = a.desc;
      const gem = document.createElement('i');
      gem.className = 'gem';
      r.append(gem, String(a.gems));
      box.append(n, d);
      li.append(star, box, r);
      list.append(li);
    }
    $('stats').textContent = 'Partidas: ' + s.stats.runs + ' · Puntos totales: ' + s.stats.total + ' · Gemas recogidas: ' + s.stats.gems;
  }

  function renderSettings() {
    for (const key of ['music', 'sfx', 'shake']) {
      const b = $('opt-' + key), on = P.save.opts[key];
      b.textContent = on ? 'ON' : 'OFF';
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    }
    $('btn-reset').textContent = confirmReset ? '¿SEGURO? PULSA OTRA VEZ' : 'BORRAR PROGRESO';
    document.querySelectorAll('[data-sound]').forEach((b) => {
      const on = P.save.opts[b.dataset.sound];
      b.classList.toggle('off', !on);
      b.setAttribute('aria-pressed', on);
    });
  }

  function toggle(key) {
    P.save.opts[key] = !P.save.opts[key];
    P.persist();
    P.audio.refresh();
    P.audio.play('button');
    renderSettings();
  }

  function init() {
    drawLogo();
    const G = P.game;
    const actions = {
      play: () => G.newRun(), retry: () => G.newRun(), menu: () => G.toMenu(),
      pause: () => G.pause(), resume: () => G.resume(),
      skins: () => openPanel('skins'), ach: () => openPanel('ach'), settings: () => openPanel('settings'),
      close: () => openPanel(null),
      reset: () => {
        if (!confirmReset) confirmReset = true;
        else { P.resetSave(); confirmReset = false; toast('LISTO', 'Progreso borrado'); }
        renderSettings();
      }
    };
    document.getElementById('game').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      P.audio.unlock();
      P.audio.music(P.game.state === 'menu' ? 'menu' : P.game.state === 'paused' ? 'duck' : 'play');
      if (b.dataset.skin) return pickSkin(b.dataset.skin);
      if (b.dataset.toggle) return toggle(b.dataset.toggle);
      if (b.dataset.sound) return toggle(b.dataset.sound);
      const act = b.dataset.action;
      if (!act) return;
      // evita reinicios accidentales por toques repetidos al morir
      if (P.game.state === 'over' && P.game.stateT < 0.35) return;
      P.audio.play('button');
      actions[act]();
      if (e.detail > 0) b.blur();
    });
    renderSettings();
  }

  P.ui = { init, onState, updateHud, banner, toast, showResults, drawHero, openPanel, get panel() { return panel; } };
})();
