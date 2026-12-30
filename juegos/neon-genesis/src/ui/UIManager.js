// UIManager: HUD, menús (título, pausa, ajustes, inventario, mapa, misiones, mejoras, tienda), banners y minimapa.
import { ZONES } from '../world/Zones.js';
import { PROLOGUE, CHAPTERS } from '../systems/StoryText.js';
import * as THREE from 'three';
import { CHARACTERS, xpNeeded } from '../player/CharacterData.js';
import { SKILLS } from '../player/SkillSystem.js';
import { WEAPONS, WEAPON_ORDER, MAX_WEAPON_LEVEL, upgradeCost, weaponStats } from '../combat/WeaponData.js';
import { ITEMS } from '../systems/InventorySystem.js';
import { QUESTS } from '../systems/QuestSystem.js';
import { MapRenderer } from './MapRenderer.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export class UIManager {
  constructor(game) {
    this.game = game; this.hud = $('#hud'); this.overlays = $('#overlays'); this.screens = $('#screens'); this.cache = {}; this.screen = null; this.toasts = []; this.comboT = 0; this.floatT = 0; this.hitT = 0;
    this._buildHud(); this._buildOverlays(); this._buildScreens(); this.map = new MapRenderer(game);
    game.events.on('combo', (n) => this._combo(n)); game.events.on('kill', () => (this.hitT = 0.25)); game.events.on('enemyHit', () => (this.hitT = 0.12));
    game.events.on('levelUp', ({ id, level }) => { this.toast(`${CHARACTERS[id].name} alcanza el nivel ${level} (+1 punto de habilidad)`); game.audio.sfx('levelUp'); });
    game.events.on('characterChanged', ({ id }) => this._theme(id));
  }
  // ============================================================ HUD
  _buildHud() {
    this.hud.innerHTML = `
      <div id="damagefx"></div><div id="lowhp"></div>
      <div id="hud-char" class="panel"><div class="portrait" id="pt-glyph">K</div><div class="lv" id="pt-lv">LV 1</div>
        <div class="name" id="pt-name">KAI</div><div class="sub" id="pt-sub">Corredor del Vacío</div>
        <div class="bar hp"><i class="ghost" id="hp-ghost"></i><i class="fill" id="hp-fill"></i><b id="hp-t"></b></div>
        <div class="bar en"><i class="fill" id="en-fill"></i><b id="en-t"></b></div>
        <div class="bar ult" id="ult-bar"><i class="fill" id="ult-fill"></i></div></div>
      <div id="hud-partner" class="panel"><div class="pp" id="pp-glyph">A</div><div id="pp-name" style="font-weight:800;letter-spacing:2px"></div><div class="bar hp"><i class="fill" id="pp-hp"></i></div><div class="key">TAB</div></div>
      <div id="toasts"></div>
      <div id="hud-map"><canvas id="mini" width="372" height="372"></canvas></div>
      <div id="hud-info"><div class="cr" id="cr">◈ 0</div></div>
      <div id="hud-quest" class="panel"><div class="qt">MISIÓN PRINCIPAL</div><div class="qo" id="qo">—</div><div class="qs" id="qs"></div></div>
      <div id="hud-combo"><div class="n" id="cb-n">0</div><div class="l">COMBO</div><div class="t" id="cb-t"></div></div>
      <div id="hud-skills"></div>
      <div id="hud-weapon" class="panel"><div class="wn"><span id="w-n"></span><span id="w-l"></span></div><div class="wd" id="w-d"></div><div id="chargebar"><i id="chargefill"></i></div><div class="slots" id="w-slots"></div></div>
      <div id="crosshair"><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i><i class="dot"></i></div>
      <div id="prompt"></div><div id="floattext"></div>
      <div id="bossbar"><div class="bp" id="bp"></div><div class="bn" id="bn"></div><div class="bar hp"><i class="ghost" id="bh-ghost"></i><i class="fill" id="bh-fill"></i></div></div>
      <div id="lock-hint">HAZ CLIC PARA JUGAR<br><small style="letter-spacing:1px;color:#8a90c8">WASD mover · Ratón apuntar · Clic disparar · Tab cambiar personaje</small></div>`;
    const sk = $('#hud-skills'); this.skillEls = [];
    const mkSkill = (cls) => { const d = el(`<div class="skill ${cls || ''}"><span class="k"></span><span class="ic"></span><div class="cd"></div><span class="cdt"></span><span class="cost"></span><span class="name"></span></div>`); sk.appendChild(d); return d; };
    for (let i = 0; i < 5; i++) this.skillEls.push(mkSkill()); this.skillEls.push(mkSkill('ult'));
    this.cv = $('#mini'); this.cvx = this.cv.getContext('2d');
    const slots = $('#w-slots'); this.wEls = WEAPON_ORDER.map((id, i) => { const d = el(`<div class="ws"><small>${i + 1}</small>${WEAPONS[id].icon}</div>`); slots.appendChild(d); return d; });
    $('#hud-partner').onclick = () => this.game.switcher.switchTo(this.game.switcher.otherId);
  }
  _theme(id) { const c = CHARACTERS[id].color; document.documentElement.style.setProperty('--c', c); this.cache = {}; }
  _set(key, v, fn) { if (this.cache[key] !== v) { this.cache[key] = v; fn(v); } }
  update(dt) {
    const g = this.game, P = g.party, m = P.active, id = P.activeId, C = CHARACTERS[id], oth = P.members[g.switcher.otherId], oc = CHARACTERS[g.switcher.otherId];
    const mhp = P.stat(id, 'maxHp'), men = P.stat(id, 'maxEnergy');
    this._set('name', id, () => { $('#pt-name').textContent = C.name; $('#pt-sub').textContent = C.title; $('#pt-glyph').textContent = C.name[0]; $('#pp-glyph').textContent = oc.name[0]; $('#pp-name').textContent = oc.name; $('#hud-partner').style.setProperty('--pc', oc.color); this._skillStatic(); this._theme(id); });
    this._set('lv', m.level, (v) => ($('#pt-lv').textContent = 'LV ' + v));
    const hpP = Math.max(0, m.hp / mhp * 100).toFixed(1); this._set('hp', hpP, (v) => { $('#hp-fill').style.width = v + '%'; $('#hp-ghost').style.width = v + '%'; $('#hp-t').textContent = Math.ceil(m.hp) + ' / ' + mhp; });
    this._set('en', (m.energy / men * 100).toFixed(1), (v) => { $('#en-fill').style.width = v + '%'; $('#en-t').textContent = Math.floor(m.energy); });
    this._set('ult', Math.floor(m.ult), (v) => { $('#ult-fill').style.width = v + '%'; $('#ult-bar').classList.toggle('full', v >= 100); });
    this._set('pp', (oth.hp / P.stat(oth.id, 'maxHp') * 100).toFixed(0), (v) => ($('#pp-hp').style.width = v + '%'));
    this._set('low', m.hp / mhp < 0.25, (v) => ($('#lowhp').style.display = v ? 'block' : 'none'));
    this._set('cr', g.inventory.credits, (v) => ($('#cr').textContent = '◈ ' + v));
    // habilidades
    for (let i = 0; i < 5; i++) { const s = g.skills.info(i), d = this.skillEls[i]; const ready = s.ready && s.afford && !s.locked; d.classList.toggle('ready', ready); d.classList.toggle('locked', s.locked); d.classList.toggle('noen', !s.afford && s.ready);
      const k = s.cd > 0 && s.cdMax > 0 ? Math.min(1, s.cd / s.cdMax) : 0; if (s.id === 'blink' && s.ready) { d.children[2].style.transform = 'scaleY(0)'; d.children[3].textContent = s.extra; } else { d.children[2].style.transform = `scaleY(${k})`; d.children[3].textContent = k > 0 ? s.cd.toFixed(s.cd < 10 ? 1 : 0) : ''; } }
    const u = this.skillEls[5], full = m.ult >= 100; u.classList.toggle('ready', full); u.children[2].style.transform = `scaleY(${1 - m.ult / 100})`; u.children[3].textContent = full ? '' : Math.floor(m.ult) + '%';
    // armas
    const w = g.weapons, wd = w.def, st = w.stats;
    this._set('w', w.id + w.levels[w.id], () => { $('#w-n').textContent = wd.short; $('#w-l').textContent = 'NV ' + w.levels[w.id]; $('#w-d').textContent = wd.desc; });
    WEAPON_ORDER.forEach((wid, i) => { this.wEls[i].classList.toggle('on', wid === w.id); this.wEls[i].classList.toggle('off', !w.owns(wid)); });
    $('#chargefill').style.width = (w.charge * 100) + '%'; $('#chargebar').style.visibility = wd.kind === 'beam' ? 'visible' : 'hidden';
    // mira
    const ch = $('#crosshair'); this.hitT = Math.max(0, this.hitT - dt); ch.classList.toggle('hit', this.hitT > 0); ch.style.display = g.state === 'playing' ? 'block' : 'none';
    // minimapa, combo, misión
    if (g.state === 'playing' || g.state === 'dialogue') this.map.drawMini(this.cvx, 372);
    if (this.comboT > 0) { this.comboT -= dt; $('#hud-combo').style.opacity = Math.min(1, this.comboT * 2); $('#cb-t').style.width = Math.min(100, g.combat.comboTimer / 2.6 * 100) + '%'; }
    this._questHud();
    // jefe
    if (this.boss) { const b = this.boss; const p = Math.max(0, b.hp / b.maxHp * 100); $('#bh-fill').style.width = p + '%'; $('#bh-ghost').style.width = p + '%'; $('#bp').textContent = b.phaseName; }
    if (this.floatT > 0) { this.floatT -= dt; $('#floattext').style.opacity = Math.min(1, this.floatT * 2); }
    // toasts
    for (let i = this.toasts.length - 1; i >= 0; i--) { const t = this.toasts[i]; t.life -= dt; if (t.life < 0.4) t.el.style.opacity = 0; if (t.life <= 0) { t.el.remove(); this.toasts.splice(i, 1); } }
    // pista de bloqueo del ratón
    const lockNeeded = g.state === 'playing' && !g.input.locked && !g.input.freeLook && !g.cinematics.playing; $('#lock-hint').style.display = lockNeeded ? 'block' : 'none';
    $('#damagefx').style.boxShadow = `inset 0 0 160px rgba(255,30,60,${(g.render.fx.hit * 0.6).toFixed(2)})`;
  }
  _skillStatic() {
    const g = this.game, id = g.party.activeId, C = CHARACTERS[id];
    for (let i = 0; i < 5; i++) { const sid = C.skills[i], d = SKILLS[sid], e = this.skillEls[i]; e.children[0].textContent = i === 0 ? 'SHIFT' : d.key; e.children[1].textContent = d.icon; e.children[4].textContent = d.cost || ''; e.children[5].textContent = d.name.split(' ')[0].toUpperCase(); e.title = `${d.name}: ${d.desc}`; }
    const ult = SKILLS[C.ult], u = this.skillEls[5]; u.children[0].textContent = 'X'; u.children[1].textContent = ult.icon; u.children[4].textContent = ''; u.children[5].textContent = ult.name.toUpperCase(); u.title = `${ult.name}: ${ult.desc}`;
  }
  _questHud() {
    const g = this.game, Q = g.quests, L = g.level, surv = L.zone?.mode === 'survival', qid = L.zone?.quest || (surv ? null : 'blackout'), st = qid ? Q.state[qid] : null; const o = st && !st.done ? Q.currentObjective(qid) : null; const done = st?.done; const cnt = (k) => (st?.prog[k] || 0);
    this._set('q', (surv ? 'w' + L.wave : o ? o.key + cnt(o.key) : 'done') + qid + Q.state.shards.prog.shard + Q.state.sweep.prog.kill, () => {
      $('#qo').textContent = surv ? `OLEADA ${L.wave} · mejor ${L.best}` : done ? (g.story.next() ? 'Capítulo completado — entra al portal' : 'Misión completada') : o ? `${o.text}${o.target > 1 ? ` (${cnt(o.key)}/${o.target})` : ''}` : '—';
      const sh = Q.state.shards, sw = Q.state.sweep; $('#qs').innerHTML = `${sh.done ? '✔' : '◇'} Fragmentos ${sh.prog.shard || 0}/8 &nbsp; ${sw.done ? '✔' : '◇'} Patrullas ${sw.prog.kill || 0}/12`;
    });
  }
  _combo(n) { if (n < 2) { this.comboT = Math.min(this.comboT, 0.5); return; } this.comboT = 3; $('#cb-n').textContent = n; $('#cb-n').style.transform = 'scale(1.3)'; setTimeout(() => ($('#cb-n').style.transform = ''), 80); }
  toast(msg) { const e = el(`<div class="toast">${msg}</div>`); $('#toasts').appendChild(e); this.toasts.push({ el: e, life: 3.6 }); if (this.toasts.length > 5) { this.toasts.shift().el.remove(); } }
  floatText(text, color = '#fff') { const f = $('#floattext'); f.textContent = text; f.style.color = color; this.floatT = 1.3; f.style.opacity = 1; }
  setPrompt(t) { const p = $('#prompt'); if (!t) { p.style.display = 'none'; return; } p.style.display = 'block'; p.innerHTML = `<b>${this.game.input.usingPad ? 'Y' : 'E'}</b>${t}`; }
  showBossBar(b) { this.boss = b; $('#bossbar').style.display = 'block'; $('#bn').textContent = b.name; }
  hideBossBar() { this.boss = null; $('#bossbar').style.display = 'none'; }
  // ============================================================ OVERLAYS
  _buildOverlays() {
    this.overlays.innerHTML = `<div class="lb t"></div><div class="lb b"></div><div id="presentation"><div class="pn"></div><div class="pt"></div><div class="pq"></div></div>
      <div id="switchbanner"><b></b></div><div id="ultbanner"></div><div id="titlecard"><div class="tt"></div><div class="ts"></div></div>
      <div id="qcomplete"><h2>MISIÓN COMPLETADA</h2><p id="qc-n" style="font-size:20px;font-weight:800"></p><p id="qc-t"></p></div><div id="reward"><h2></h2><p></p></div>`;
    document.body.insertAdjacentHTML('beforeend', `<div id="dialogue" class="panel"><div class="who"></div><div class="tx"></div><div class="hint">[E / ESPACIO] continuar</div></div><div id="fps" class="hidden"></div>`);
  }
  setLetterbox(on) { this.overlays.classList.toggle('lbon', on); }
  showPresentation(id) { const C = CHARACTERS[id], p = $('#presentation'); p.style.setProperty('--pc', C.color); $('.pn', p).textContent = C.name; $('.pt', p).textContent = C.title; $('.pq', p).textContent = '“' + C.quote + '”'; p.classList.add('on'); setTimeout(() => p.classList.remove('on'), 2300); }
  showSwitchBanner(id) { const b = $('#switchbanner'); b.style.setProperty('--sc', CHARACTERS[id].color); $('b', b).textContent = CHARACTERS[id].name; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }
  showUltBanner(text, color) { const b = $('#ultbanner'); b.textContent = text; b.style.setProperty('--uc', color); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 1400); }
  showTitleCard(t, s) { const c = $('#titlecard'); $('.tt', c).textContent = t; $('.ts', c).textContent = s; c.classList.add('on'); setTimeout(() => c.classList.remove('on'), 4200); }
  hideTitleCard() { $('#titlecard').classList.remove('on'); }
  showQuestComplete(q, r) { const e = $('#qcomplete'); $('#qc-n').textContent = q.name; $('#qc-t').textContent = r.text; e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 4200); }
  showReward(title, text) { const e = $('#reward'); $('h2', e).textContent = title; $('p', e).textContent = text; e.classList.add('on'); this.game.audio.sfx('upgrade'); setTimeout(() => e.classList.remove('on'), 4000); }
  showDialogue() { $('#dialogue').style.display = 'block'; } hideDialogue() { $('#dialogue').style.display = 'none'; }
  setDialogue(who, color, text) { const d = $('#dialogue'); const w = $('.who', d); w.textContent = who; w.style.color = color; d.style.borderColor = color; $('.tx', d).textContent = text; }
  // ============================================================ PANTALLAS
  _buildScreens() {
    const S = this.screens, mk = (id, html) => { const d = el(`<div class="screen" id="scr-${id}">${html}</div>`); S.appendChild(d); return d; };
    mk('title', `<div class="logo">NEON<span>GENESIS</span></div><div class="tag">ACCIÓN · EXPLORACIÓN · CIBERPUNK ANIME</div><div class="col" id="title-menu"></div><div class="ver">VERTICAL SLICE v0.1 · Three.js</div>`);
    mk('charselect', `<h1>ELIGE TU PROTAGONISTA INICIAL</h1><div class="chargrid" id="chargrid"></div><div class="hint-keys">Podrás cambiar al instante entre ambos con <kbd>TAB</kbd> durante la partida.</div><button class="btn small" id="cs-back">‹ Volver</button>`);
    mk('pause', `<h1>PAUSA</h1><div class="col" id="pause-menu"></div><div class="hint-keys" style="max-width:640px;text-align:center"><kbd>WASD</kbd> mover · <kbd>ESPACIO</kbd> saltar (x2) · <kbd>SHIFT</kbd> dash · <kbd>CTRL</kbd> deslizar · <kbd>CLIC</kbd> disparar · <kbd>CLIC DER.</kbd> bloquear/parada · <kbd>V</kbd> melee · <kbd>Q F R G</kbd> habilidades · <kbd>X</kbd> ultimate · <kbd>TAB</kbd> cambiar · <kbd>1-6</kbd> armas · <kbd>E</kbd> interactuar · <kbd>H</kbd> kit médico · <kbd>N</kbd> célula · <kbd>I</kbd> inventario · <kbd>U</kbd> mejoras · <kbd>J</kbd> misiones · <kbd>M</kbd> mapa<br>Mando: stick izq. mover · stick der. cámara · A saltar · B dash · X melee · Y interactuar · RT disparar · LT bloquear · LB/RB habilidades · D-pad ↑ cambiar</div>`);
    mk('chapters', `<h1>HISTORIA · CAPÍTULOS</h1><div class="col" id="chap-body" style="max-width:720px;text-align:left"></div><button class="btn small" id="chap-back">‹ Volver</button>`);
    mk('worlds', `<h1>VIAJE ENTRE MUNDOS</h1><div class="col" id="worlds-menu"></div><button class="btn small" id="worlds-back">‹ Volver</button>`);
    mk('settings', `<div class="card win" style="width:min(640px,94vw)"><h2>AJUSTES</h2><div id="settings-body"></div><button class="btn small" id="set-back">‹ Volver</button></div>`);
    mk('inventory', `<div class="card win"><h2>INVENTARIO</h2><div id="inv-body"></div><div class="hint-keys"><kbd>I</kbd> o <kbd>ESC</kbd> para cerrar</div></div>`);
    mk('map', `<div class="card win"><h2>MAPA — NEO TOKYO</h2><canvas id="mapcanvas" width="700" height="700"></canvas><div class="legend"><span><i style="background:#ffe45e"></i>Objetivo</span><span><i style="background:#ff4fa8"></i>Fragmento</span><span><i style="background:#6bff9e"></i>Nodo de respaldo</span><span><i style="background:#ffd84a"></i>Cofre</span><span><i style="background:#ff4040"></i>Enemigo</span><span><i style="background:#35d8ff"></i>Tienda</span></div><div class="hint-keys"><kbd>M</kbd> o <kbd>ESC</kbd> para cerrar</div></div>`);
    mk('quests', `<div class="card win"><h2>REGISTRO DE MISIONES</h2><div id="q-body"></div><div class="hint-keys"><kbd>J</kbd> o <kbd>ESC</kbd> para cerrar</div></div>`);
    mk('upgrades', `<div class="card win"><div class="tabs" id="up-tabs"></div><div id="up-body"></div><div class="hint-keys"><kbd>U</kbd> o <kbd>ESC</kbd> para cerrar</div></div>`);
    mk('shop', `<div class="card win"><h2>CHATARRA Y MÁS — TIENDA DE DEX</h2><div style="color:#ffd84a;font-weight:800;margin-bottom:10px" id="shop-cr"></div><div id="shop-body"></div><button class="btn small" id="shop-close">‹ Cerrar</button></div>`);
    mk('gameover', `<h1 style="color:#ff3b6b">SISTEMA CAÍDO</h1><p style="letter-spacing:3px;color:#8a90c8">Ambos protagonistas han sido derrotados.</p><div class="col" id="go-menu"></div>`);
    mk('victory', `<div class="logo" style="font-size:64px;font-weight:900;font-style:italic;letter-spacing:8px;text-shadow:0 0 30px var(--cy),4px 4px 0 var(--mg)">RED RESTAURADA</div><p style="letter-spacing:4px;color:var(--cy)">VERTICAL SLICE COMPLETADO</p><div class="card" style="min-width:420px" id="vic-stats"></div><div class="col" id="vic-menu" style="margin-top:16px"></div>`);
    $('#chap-back').onclick = () => this.openScreen('title'); $('#worlds-back').onclick = () => this.openScreen('pause'); $('#cs-back').onclick = () => this.openScreen('title'); $('#set-back').onclick = () => this.openScreen(this.prevScreen || 'pause'); $('#shop-close').onclick = () => this.closeScreen();
    this.screens.addEventListener('click', (e) => { if (e.target.closest('.btn,.tab,.node,.charcard,button')) this.game.audio.sfx('ui'); });
  }
  btn(label, fn, cls = '') { const b = el(`<button class="btn ${cls}">${label}</button>`); b.onclick = fn; return b; }
  openScreen(name) {
    const g = this.game; this.prevScreen = this.screen; $$('.screen').forEach((s) => s.classList.remove('on')); const s = $('#scr-' + name); s.classList.add('on'); this.screen = name;
    if (g.state === 'playing' || g.state === 'dialogue') g.pausedFrom = g.state; if (name !== 'title' && name !== 'charselect' && g.state !== 'title') g.state = 'menu'; if (name === 'title' || name === 'charselect') g.state = 'title';
    g.input.exitLock(); this.hud.classList.toggle('hidden', name === 'title' || name === 'charselect' || (name === 'chapters' && g.state === 'title')); const fn = this['_scr_' + name]; fn?.call(this); g.audio.sfx('uiOpen');
    if (name === 'title') g.audio.setMode('menu');
  }
  closeScreen() {
    const g = this.game; $$('.screen').forEach((s) => s.classList.remove('on')); this.screen = null; this.hud.classList.remove('hidden'); g.state = g.pausedFrom || 'playing'; g.pausedFrom = null; if (g.state === 'dialogue' && !g.dialogue.active) g.state = 'playing'; g.input.requestLock(); g.input.hit.clear();
  }
  toggleScreen(name) { if (this.screen === name) this.closeScreen(); else if (!this.screen) this.openScreen(name); }
  _scr_title() {
    const m = $('#title-menu'); m.innerHTML = ''; const g = this.game;
    if (g.save.exists(0)) { const i = g.save.info(0); m.appendChild(this.btn(`Continuar <small style="opacity:.6;font-size:11px">· ${new Date(i.time).toLocaleString()}</small>`, () => g.startGame({ load: true }))); }
    m.appendChild(this.btn('Modo Historia · Nueva partida', () => { if (g.save.exists(0) || g.hasPlayed) { g.save.clear(0); sessionStorage.setItem('ng-new', '1'); location.reload(); } else this.openScreen('charselect'); }));
    m.appendChild(this.btn('Capítulos de la historia', () => this.openScreen('chapters')));
    m.appendChild(this.btn('Arena de Simulación (supervivencia)', () => { if (g.save.exists(0) || g.hasPlayed) { sessionStorage.setItem('ng-arena', '1'); location.reload(); } else { g.pendingMode = 'arena'; this.openScreen('charselect'); } }));
    m.appendChild(this.btn('Ajustes', () => this.openScreen('settings')));
    m.appendChild(this.btn('Créditos de recursos', () => this.game.dialogue.say([{ who: 'SISTEMA', text: 'Motor: three.js (MIT). Todo el arte, audio y código del juego es original y procedural. Ver ASSET_CREDITS.md.' }]), 'small'));
    if (sessionStorage.getItem('ng-arena')) { sessionStorage.removeItem('ng-arena'); g.pendingMode = 'arena'; this.openScreen('charselect'); }
    if (sessionStorage.getItem('ng-new')) { sessionStorage.removeItem('ng-new'); this.openScreen('charselect'); }
  }
  _scr_charselect() {
    const grid = $('#chargrid'); grid.innerHTML = '';
    for (const id of ['kai', 'akira']) { const C = CHARACTERS[id], b = C.base; const d = el(`<div class="charcard" style="--cc:${C.color}"><div class="pt">${C.name[0]}</div><h3>${C.name}</h3><small>${C.title.toUpperCase()}</small><p>${C.bio}</p><div class="stat"><span>Vida</span><span>${b.maxHp}</span></div><div class="stat"><span>Energía</span><span>${b.maxEnergy}</span></div><div class="stat"><span>Velocidad</span><span>${Math.round(b.speed * 100)}%</span></div><div class="stat"><span>Crítico</span><span>${Math.round(b.crit * 100)}%</span></div><p style="font-size:11px;color:${C.color}">${C.skills.slice(1).filter((x) => x !== 'arc').map((x) => SKILLS[x].name).join(' · ')} · ★ ${SKILLS[C.ult].name}</p></div>`); d.onclick = () => this.game.startGame({ start: id }); grid.appendChild(d); }
  }
  _scr_pause() {
    const m = $('#pause-menu'), g = this.game; m.innerHTML = '';
    m.appendChild(this.btn('Reanudar', () => this.closeScreen())); m.appendChild(this.btn('Mejoras y habilidades [U]', () => this.openScreen('upgrades'))); m.appendChild(this.btn('Inventario [I]', () => this.openScreen('inventory')));
    m.appendChild(this.btn('Mapa [M]', () => this.openScreen('map'))); m.appendChild(this.btn('Viajar entre mundos', () => this.openScreen('worlds'))); m.appendChild(this.btn('Misiones [J]', () => this.openScreen('quests'))); m.appendChild(this.btn('Guardar partida', () => { g.save.save(0); })); m.appendChild(this.btn('Ajustes', () => this.openScreen('settings')));
    m.appendChild(this.btn('Salir al título', () => { g.save.save(0); sessionStorage.setItem('ng-title', '1'); location.reload(); }));
  }
  _scr_settings() {
    const s = this.game.settings, b = $('#settings-body'); b.innerHTML = '';
    const row = (label, ctl) => { const r = el(`<div class="setrow"><span>${label}</span></div>`); r.appendChild(ctl); b.appendChild(r); };
    const range = (k, min, max, step, cb) => { const i = el(`<input type="range" min="${min}" max="${max}" step="${step}" value="${s.get(k)}">`); i.oninput = () => { s.set(k, +i.value); cb?.(); }; return i; };
    const sel = (k, opts, cb) => { const i = el(`<select>${opts.map((o) => `<option value="${o[0]}" ${s.get(k) === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`); i.onchange = () => { s.set(k, i.value); cb?.(); }; return i; };
    const chk = (k, cb) => { const i = el(`<input type="checkbox" ${s.get(k) ? 'checked' : ''}>`); i.onchange = () => { s.set(k, i.checked); cb?.(); }; return i; };
    const g = this.game;
    row('Calidad gráfica', sel('quality', [['low', 'Baja'], ['medium', 'Media'], ['high', 'Alta']], () => g.applyQuality()));
    row('Escala de resolución', range('resScale', 0.5, 1, 0.05, () => g.render.resize())); row('Campo de visión', range('fov', 55, 100, 1)); row('Sensibilidad del ratón', range('sensitivity', 0.3, 2.5, 0.05));
    row('Invertir eje Y', chk('invertY')); row('Vibración de cámara', chk('shake')); row('Mostrar FPS', chk('showFps', () => $('#fps').classList.toggle('hidden', !s.get('showFps'))));
    row('Volumen general', range('volMaster', 0, 1, 0.05, () => g.audio.applyVolumes())); row('Música', range('volMusic', 0, 1, 0.05, () => g.audio.applyVolumes())); row('Efectos', range('volSfx', 0, 1, 0.05, () => g.audio.applyVolumes()));
  }
  _scr_inventory() {
    const g = this.game, inv = g.inventory, b = $('#inv-body'); b.innerHTML = `<div style="color:#ffd84a;font-weight:800;margin-bottom:10px">◈ ${inv.credits} créditos · Fragmentos: ${inv.shards}/8</div><div class="grid items" id="inv-items"></div><h3 style="letter-spacing:4px;margin-top:20px">ARMAS</h3><div id="inv-w"></div>`;
    const wrap = $('#inv-items'); for (const k in ITEMS) { const it = ITEMS[k], n = inv.count(k); const d = el(`<div class="item ${n ? '' : 'off'}"><span class="ic">${it.icon}</span><h4>${it.name} ×${n}</h4><p>${it.desc}</p></div>`); if (!it.quest && n) { const bt = this.btn(`Usar${it.key ? ' [' + it.key + ']' : ''}`, () => { inv.use(k); this._scr_inventory(); }, 'small'); d.appendChild(bt); } wrap.appendChild(d); }
    const w = $('#inv-w'); for (const id of WEAPON_ORDER) { const W = WEAPONS[id], own = g.weapons.owns(id); const d = el(`<div class="wcard ${own ? '' : 'item off'}"><div class="wi" style="color:${hex(W.color)}">${W.icon}</div><div class="wm"><h4>${W.name}</h4><p>${own ? 'Nivel ' + g.weapons.levels[id] : 'No adquirida'}</p></div></div>`); if (own && g.weapons.id !== id) d.appendChild(this.btn('Equipar', () => { g.weapons.select(id); this._scr_inventory(); }, 'small')); w.appendChild(d); }
  }
  _scr_map() { const L = this.game.level; $('#scr-map h2').textContent = 'MAPA — ' + (L.zone?.name || 'NEO TOKYO').toUpperCase(); this.map.drawFull($('#mapcanvas')); }
  _scr_chapters() {
    const b = $('#chap-body'), g = this.game; b.innerHTML = ''; const sv = g.save.exists(0) ? g.save.load(0)?.story : null; const un = new Set(sv?.unlocked || ['neo']), cl = new Set(sv?.cleared || []);
    for (const z of Object.values(ZONES).filter((z) => z.mode !== 'survival').sort((a, b2) => a.order - b2.order)) {
      const st = cl.has(z.id) ? '✔ COMPLETADO' : un.has(z.id) ? '▶ DISPONIBLE' : '🔒 BLOQUEADO', open = un.has(z.id);
      b.appendChild(el(`<div class="qcard ${cl.has(z.id) ? 'done' : ''}" style="${open ? '' : 'opacity:.45'}"><h3>${z.sub}</h3><div style="font-size:13px;color:#fff;margin-bottom:4px">${z.name} · <span style="color:#ffd84a">${st}</span></div><div style="font-size:12px;color:var(--dim)">${open ? CHAPTERS[z.id] : 'Avanza en la historia para descubrir este capítulo.'}</div></div>`));
    }
  }
  /** Tarjetas a pantalla completa (prólogo). Espacio/clic avanza; Esc salta todo. */
  storyCards(cards, done) {
    const d = el('<div id="prologue" style="position:fixed;inset:0;z-index:60;background:#05030f;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:8vw;cursor:pointer;transition:opacity .6s"></div>'); document.body.appendChild(d);
    let i = -1, timer = null, over = false;
    const end = () => { if (over) return; over = true; clearTimeout(timer); removeEventListener('keydown', key, true); d.style.opacity = 0; setTimeout(() => { d.remove(); done && done(); }, 500); };
    const next = () => { clearTimeout(timer); if (++i >= cards.length) return end(); const c = cards[i]; d.innerHTML = `<div style="font:700 clamp(28px,5vw,60px) var(--disp,Orbitron,sans-serif);letter-spacing:.2em;color:#35d8ff;text-shadow:0 0 30px #35d8ff88;animation:fadein 1.2s">${c.t}</div><p style="max-width:760px;margin-top:28px;font-size:clamp(15px,2vw,22px);line-height:1.6;color:#d8d4ff;animation:fadein 2s">${c.s}</p><div style="position:absolute;bottom:6vh;font-size:12px;color:#8a85b8">[ESPACIO] continuar · [ESC] saltar · ${i + 1}/${cards.length}</div>`; timer = setTimeout(next, 7000); };
    const key = (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); next(); } };
    addEventListener('keydown', key, true); d.onclick = next; next();
  }
  _scr_worlds() {
    const m = $('#worlds-menu'), g = this.game; m.innerHTML = '';
    for (const z of g.story.listWorlds()) { const cur = g.level.zoneId === z.id, tag = z.mode === 'survival' ? 'SUPERVIVENCIA' : g.story.cleared.has(z.id) ? 'COMPLETADO' : 'CAP. ' + (z.order + 1); const b = this.btn(`${z.name} <small style="opacity:.6;font-size:11px">· ${tag}${cur ? ' · AQUÍ' : ''}</small>`, () => { if (cur) return; this.closeScreen(); g.enterZone(z.id); }); if (cur) b.disabled = true; m.appendChild(b); }
  }
  _scr_quests() {
    const Q = this.game.quests, b = $('#q-body'); b.innerHTML = '';
    for (const id in QUESTS) { const q = QUESTS[id], s = Q.state[id]; if (!s.active) continue; const d = el(`<div class="qcard ${q.main ? 'main' : ''} ${s.done ? 'done' : ''}"><h3>${s.done ? '✔ ' : ''}${q.name}</h3><div style="font-size:12px;color:var(--dim);margin-bottom:6px">${q.desc}</div></div>`);
      for (const o of q.objectives) { const v = s.prog[o.key] || 0, ok = v >= o.target; d.appendChild(el(`<div class="ob ${ok ? 'ok' : ''}">${ok ? '✔' : '◇'} ${o.text}${o.target > 1 ? ` (${v}/${o.target})` : ''}</div>`)); }
      d.appendChild(el(`<div style="font-size:11px;color:#ffd84a;margin-top:6px">Recompensa: ${q.reward.xp} XP · ${q.reward.credits} ◈</div>`)); b.appendChild(d); }
  }
  _scr_upgrades() { this.upTab = this.upTab || 'kai'; this._renderUp(); }
  _renderUp() {
    const g = this.game, P = g.party, tabs = $('#up-tabs'); tabs.innerHTML = '';
    for (const [id, label] of [['kai', 'KAI'], ['akira', 'AKIRA'], ['weapons', 'ARMAS'], ['syn', 'SINERGIAS']]) { const t = el(`<div class="tab ${this.upTab === id ? 'on' : ''}" style="${CHARACTERS[id] ? '--c:' + CHARACTERS[id].color : ''}">${label}</div>`); t.onclick = () => { this.upTab = id; this._renderUp(); }; tabs.appendChild(t); }
    const body = $('#up-body'); body.innerHTML = '';
    if (CHARACTERS[this.upTab]) this._renderTree(body, this.upTab);
    else if (this.upTab === 'weapons') this._renderWeapons(body);
    else body.innerHTML = `<div class="card"><h3 style="letter-spacing:4px">SINERGIAS ENTRE PERSONAJES</h3>
      <div class="syn"><b>Resonancia de relevo</b> — Al cambiar de personaje (<kbd>TAB</kbd>) el entrante gana +25% de daño durante 5 s y el saliente deja una onda (Kai: eléctrica · Akira: gravitatoria).</div>
      <div class="syn"><b>Campo + Rayo</b> — Los ataques eléctricos de Kai sobre enemigos dentro del Campo Gravitacional de Akira hacen ×1.6 de daño y encadenan un rayo extra.</div>
      <div class="syn"><b>Enemigo expuesto</b> — Los enemigos hackeados o aturdidos por parada/sobrecarga reciben +40% de daño.</div>
      <div class="syn"><b>Habilidad → Ultimate</b> — Si el personaje saliente usó una habilidad en los últimos segundos, el entrante empieza con +8% de ultimate.</div>
      <div class="syn"><b>Banquillo</b> — El personaje en reserva recupera vida y energía más rápido (y recibe 50% de la carga de ultimate y 60% de la XP).</div></div>`;
  }
  _renderTree(body, id) {
    const g = this.game, P = g.party, C = CHARACTERS[id], m = P.members[id]; const need = xpNeeded(m.level);
    body.innerHTML = `<div class="row"><div class="card" style="min-width:290px;--c:${C.color}"><h3 style="margin:0;letter-spacing:5px;color:${C.color}">${C.name}</h3><div style="color:var(--dim);font-size:12px;margin-bottom:8px">Nivel ${m.level} · XP ${m.xp}/${need} · <b style="color:#ffd84a">Puntos: ${m.points}</b></div>
      ${[['Vida máx.', P.stat(id, 'maxHp')], ['Energía máx.', P.stat(id, 'maxEnergy')], ['Ataque', 'x' + P.stat(id, 'atk').toFixed(2)], ['Defensa', P.stat(id, 'def').toFixed(1)], ['Velocidad', Math.round(P.stat(id, 'speed') * 100) + '%'], ['Crítico', Math.round(P.stat(id, 'crit') * 100) + '%'], ['Daño crítico', 'x' + P.stat(id, 'critMult').toFixed(2)], ['Regen. energía', P.stat(id, 'energyRegen').toFixed(1) + '/s'], ['Recarga dash', P.stat(id, 'dashCd').toFixed(2) + 's']].map(([a, v]) => `<div class="stat"><span>${a}</span><span>${v}</span></div>`).join('')}
      <h4 style="letter-spacing:3px;margin:12px 0 4px">HABILIDADES</h4>${C.skills.map((s) => `<div style="font-size:12px;margin:3px 0"><b style="color:${C.color}">${SKILLS[s].icon} ${SKILLS[s].name}</b> <kbd>${s === 'dash' ? 'SHIFT' : SKILLS[s].key}</kbd><br><span style="color:var(--dim)">${SKILLS[s].desc}</span></div>`).join('')}<div style="font-size:12px;margin:3px 0"><b style="color:#ff4fa8">${SKILLS[C.ult].icon} ${SKILLS[C.ult].name}</b> <kbd>X</kbd><br><span style="color:var(--dim)">${SKILLS[C.ult].desc}</span></div></div>
      <div class="tree-wrap" style="flex:1;min-width:0"><div class="tree" id="tree" style="--cc:${C.color}"><svg id="treesvg"></svg></div></div></div>`;
    const tree = $('#tree'), svg = $('#treesvg'), cw = 230, rh = 105, ox = 10; let lines = '';
    const pos = (n) => [ox + n.pos[0] * cw, 6 + n.pos[1] * rh];
    for (const n of C.tree) for (const r of n.req) { const a = C.tree.find((x) => x.id === r); const [x1, y1] = pos(a), [x2, y2] = pos(n); lines += `<line x1="${x1 + 105}" y1="${y1 + 50}" x2="${x2 + 105}" y2="${y2}" stroke="${m.nodes.has(r) ? C.color : '#444'}" stroke-width="3"/>`; }
    svg.innerHTML = lines;
    for (const n of C.tree) { const [x, y] = pos(n), owned = m.nodes.has(n.id), can = P.canUnlock(id, n.id); const d = el(`<div class="node ${owned ? 'owned' : can ? 'can' : 'lock'}" style="left:${x}px;top:${y}px"><span class="cs">${owned ? '✔' : n.cost + ' pt'}</span><b>${n.name}</b>${n.desc}</div>`); d.onclick = () => { if (P.unlock(id, n.id)) { g.audio.sfx('upgrade'); this._renderUp(); } else g.audio.sfx('deny'); }; tree.appendChild(d); }
  }
  _renderWeapons(body) {
    const g = this.game, W = g.weapons; body.innerHTML = `<div style="color:#ffd84a;font-weight:800;margin-bottom:10px">◈ ${g.inventory.credits} créditos</div>`;
    for (const id of WEAPON_ORDER) { const d0 = WEAPONS[id], own = W.owns(id), lv = W.levels[id], st = weaponStats(id, lv); const cost = upgradeCost(lv); const pips = Array.from({ length: MAX_WEAPON_LEVEL }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
      const d = el(`<div class="wcard ${own ? '' : 'item off'}" style="--c:${hex(d0.color)}"><div class="wi" style="color:${hex(d0.color)}">${d0.icon}</div><div class="wm"><h4>${d0.name}</h4><p>${d0.desc}</p><p>Daño ${st.damage.toFixed(0)}${st.pellets ? ' ×' + st.pellets : ''} · Cadencia ${(1 / st.rate).toFixed(1)}/s${own ? '' : ' · Precio ' + d0.price + ' ◈ (Tienda)'}</p><p>${d0.mods.map((m) => `<span style="color:${lv >= m.lvl ? '#6bff9e' : '#667'}">NV${m.lvl}: ${m.text}</span>`).join(' · ')}</p><div class="pips">${pips}</div></div></div>`);
      if (own) { if (lv < MAX_WEAPON_LEVEL) { const b = this.btn(`Mejorar ${cost} ◈`, () => { if (W.upgrade(id)) this._renderUp(); else g.audio.sfx('deny'); }, 'small'); b.disabled = !W.canUpgrade(id); d.appendChild(b); } else d.appendChild(el('<b style="color:#6bff9e">MÁX</b>')); } body.appendChild(d); }
  }
  openShop() {
    this.openScreen('shop'); const b = $('#shop-body'); const draw = () => { b.innerHTML = ''; $('#shop-cr').textContent = '◈ ' + this.game.inventory.credits + ' créditos'; const g = this.game;
      const grid = el('<div class="grid items"></div>'); b.appendChild(grid);
      for (const k of ['medkit', 'cell', 'surge']) { const it = ITEMS[k]; const d = el(`<div class="item"><span class="ic">${it.icon}</span><h4>${it.name}</h4><p>${it.desc}</p><p>Tienes: ${g.inventory.count(k)}</p></div>`); const bt = this.btn(`Comprar ${it.price} ◈`, () => { g.inventory.buy(k); draw(); }, 'small'); bt.disabled = g.inventory.credits < it.price; d.appendChild(bt); grid.appendChild(d); }
      for (const id of WEAPON_ORDER) { const W = WEAPONS[id]; if (!W.price || g.weapons.owns(id)) continue; const d = el(`<div class="item"><span class="ic" style="color:${hex(W.color)}">${W.icon}</span><h4>${W.short}</h4><p>${W.desc}</p></div>`); const bt = this.btn(`Comprar ${W.price} ◈`, () => { g.weapons.buy(id); draw(); }, 'small'); bt.disabled = g.inventory.credits < W.price; d.appendChild(bt); grid.appendChild(d); } };
    draw();
  }
  showGameOver() { this.openScreen('gameover'); const m = $('#go-menu'); m.innerHTML = ''; m.appendChild(this.btn('Reintentar desde el último nodo', () => this.game.respawn())); m.appendChild(this.btn('Salir al título', () => { sessionStorage.setItem('ng-title', '1'); location.reload(); })); }
  showVictory(stats) {
    this.openScreen('victory'); $('#vic-stats').innerHTML = [['Tiempo de juego', stats.time], ['Enemigos derrotados', stats.kills], ['Combo máximo', stats.combo], ['Daño total', Math.round(stats.damage)], ['Fragmentos', stats.shards + '/8'], ['Nivel Kai / Akira', stats.lv]].map(([a, b]) => `<div class="stat"><span>${a}</span><span>${b}</span></div>`).join('');
    const m = $('#vic-menu'); m.innerHTML = ''; m.appendChild(this.btn('Seguir explorando', () => this.closeScreen())); m.appendChild(this.btn('Salir al título', () => { sessionStorage.setItem('ng-title', '1'); location.reload(); }));
  }
}
const $$ = (s) => [...document.querySelectorAll(s)];
