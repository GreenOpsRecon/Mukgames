// Game: orquesta todos los sistemas y el bucle principal. Estados: loading | title | playing | dialogue | menu.
import { Banter } from '../systems/Banter.js';
import { PROLOGUE } from '../systems/StoryText.js';
import { preloadVrm } from '../player/VrmCharacter.js';
import { loadAssets } from '../render/Assets.js';
import { preloadRobot, applyRobotModels, applyProModels } from '../enemies/EnemyModels.js';
import * as THREE from 'three';
import { EventBus } from './EventBus.js';
import { Settings } from './Settings.js';
import { Input } from './Input.js';
import { SaveSystem } from './SaveSystem.js';
import { RenderSystem } from '../render/Renderer.js';
import { ParticleSystem } from '../render/Particles.js';
import { Fx } from '../render/Fx.js';
import { AudioManager } from '../audio/AudioManager.js';
import { PhysicsWorld } from '../world/Physics.js';
import { LevelManager, NEO_THEME } from '../world/LevelManager.js';
import { ZoneLevel } from '../world/ZoneLevel.js';
import { ZONES } from '../world/Zones.js';
import { StoryMode } from '../systems/StoryMode.js';
import { Party } from '../player/Party.js';
import { PlayerController } from '../player/PlayerController.js';
import { CameraController } from '../player/CameraController.js';
import { CharacterSwitcher } from '../player/CharacterSwitcher.js';
import { SkillSystem } from '../player/SkillSystem.js';
import { CombatSystem } from '../combat/CombatSystem.js';
import { WeaponSystem } from '../combat/WeaponSystem.js';
import { Projectiles } from '../combat/Projectiles.js';
import { EnemyManager } from '../enemies/EnemyManager.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { QuestSystem } from '../systems/QuestSystem.js';
import { DialogueSystem } from '../systems/DialogueSystem.js';
import { Cinematics } from '../systems/Cinematics.js';
import { UIManager } from '../ui/UIManager.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas; this.state = 'loading'; this.time = 0; this.hitstopT = 0; this.hasPlayed = false; this.playTime = 0; this.fpsAcc = 0; this.fpsN = 0;
    this.events = new EventBus(); this.settings = new Settings(); this.input = new Input(canvas); this.save = new SaveSystem(this);
  }
  async init(progress = () => {}) {
    const step = async (t, p) => { progress(t, p); await new Promise((r) => setTimeout(r, 16)); };
    await step('Renderizador', 0.05); this.render = new RenderSystem(this.canvas, this.settings);
    this.particles = new ParticleSystem(this.render.scene, 1600); this.particles.setMax(this.settings.q.particles); this.fx = new Fx(this);
    this.audio = new AudioManager(this.settings); this.audio.cam = this.render.camera; this.physics = new PhysicsWorld();
    await step('Modelos 3D anime (VRM)', 0.1); await preloadVrm((f) => progress('Modelos 3D anime (VRM)', 0.1 + f * 0.1)); await preloadRobot(); await loadAssets((f) => progress('Texturas y props', 0.2 + f * 0.05)); applyRobotModels(); applyProModels();
    await step('Sistemas de juego', 0.2);
    this.party = new Party(this); this.inventory = new InventorySystem(this); this.quests = new QuestSystem(this); this.story = new StoryMode(this); this.banter = new Banter(this); this.levels = {}; this.dialogue = new DialogueSystem(this);
    this.weapons = new WeaponSystem(this); this.projectiles = new Projectiles(this); this.combat = new CombatSystem(this); this.enemies = new EnemyManager(this); this.skills = new SkillSystem(this);
    this.player = new PlayerController(this); this.cam = new CameraController(this); this.switcher = new CharacterSwitcher(this); this.cinematics = new Cinematics(this);
    await step('Construyendo Neo Tokyo', 0.4); this.level = new LevelManager(this); this.level.theme = NEO_THEME; this.level.build(); this.levels.neo = this.level;
    await step('Interfaz', 0.8); this.ui = new UIManager(this);
    this.player.teleport(this.level.spawn, Math.PI); this.player.checkpoint.copy(this.level.spawn); this.player.refreshWeaponModel();
    this.input.onPointerLockChange = (locked) => { if (!locked && this.state === 'playing' && !this.cinematics.playing) this.ui.openScreen('pause'); };
    document.addEventListener('pointerlockerror', () => { this.input.freeLook = true; });
    this.canvas.addEventListener('click', () => { this.audio.init(); if (this.state === 'playing' && !this.input.locked) this.input.requestLock(); });
    addEventListener('resize', () => this.render.resize());
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'playing') this.ui.openScreen('pause'); });
    this.state = 'title'; await step('Listo', 1); this._last = performance.now(); requestAnimationFrame((t) => this._loop(t));
    this.ui.openScreen('title'); if (sessionStorage.getItem('ng-title')) sessionStorage.removeItem('ng-title');
  }
  applyQuality() { this.render.applyQuality(); this.particles.setMax(this.settings.q.particles); this.level.setLightsEnabled(this.settings.q.shadows); }
  hitstop(t) { this.hitstopT = Math.max(this.hitstopT, t); }
  /** Cámara lenta: durante `t` segundos reales el mundo corre a `k` de velocidad. */
  slowmo(t, k = 0.25) { this.slowT = t; this.slowK = k; }
  // ================================================== Inicio de partida
  startGame({ start = 'kai', load = false, mode = this.pendingMode } = {}) {
    this.audio.init(); this.hasPlayed = true; this.ui.hud.classList.remove('hidden'); document.querySelectorAll('.screen').forEach((s) => s.classList.remove('on')); this.ui.screen = null; this.cam.cine = null;
    let data = null; if (load) data = this.save.load(0);
    if (data) {
      this.party.deserialize(data.party); this.inventory.deserialize(data.inventory); this.weapons.deserialize(data.weapons); this.quests.deserialize(data.quests); this.story.deserialize(data.story); const cur = this.story.current; this.story.zoneSaves[cur] = data.level;
      const hub = this.levels.neo; if (this.story.zoneSaves.neo) { hub.deserialize(this.story.zoneSaves.neo); hub.applySave(); } if (cur !== 'neo') this._swapLevel(cur); else this.level.deserialize(data.level);
      this.switcher.presented.add('kai'); this.switcher.presented.add('akira'); this.switcher.switchTo(data.activeChar || 'kai', { silent: true, force: true });
      const cp = this.level.checkpoint || this.level.spawn; const pp = data.level?.player; const pos = pp && pp[1] > -5 ? new THREE.Vector3(...pp) : cp; this.player.checkpoint.copy(cp); this.player.teleport(pos.clone().setY(pos.y + 0.3), Math.PI);
      this.player.root.visible = true; this.state = 'playing'; this.player.refreshWeaponModel(); this.ui.toast('Partida cargada'); this.input.requestLock(); this.audio.setMode('explore'); return;
    }
    this.player.root.visible = true; this.switcher.switchTo(start, { silent: true, force: true }); this.party.active = this.party.members[start]; this.player.refreshWeaponModel(); this.switcher.presented.add(start);
    if (mode === 'arena') { this.switcher.presented.add('akira'); this.state = 'playing'; this.enterZone('arena', { first: true }); this.input.requestLock(); return; }
    this.player.teleport(this.level.spawn, Math.PI); this.state = 'playing';
    this.ui.storyCards(PROLOGUE, () => this.cinematics.intro(() => { this.cinematics.present(start); setTimeout(() => this.dialogue.say([{ who: 'MIRA', text: `¿Me recibís? Soy Mira. Venid a verme a la plaza: estoy junto al globo holográfico. [E] para hablar.` }], null, { pause: false }), 2800); }));
    this.audio.setMode('explore'); this.input.requestLock(); this.ui.toast('Mueve con WASD · Salta con ESPACIO (doble salto) · SHIFT dash');
  }
  // ================================================== Mundos (Modo Historia)
  /** Cambia de nivel de forma síncrona: suspende el actual y construye/reanuda el destino. */
  _swapLevel(id) {
    const old = this.level; if (old.zoneId === id) return old; old.suspend(); this.projectiles.clear(); this.skills.clearAll(); this.weapons.clearWormholes?.();
    let lvl = this.levels[id];
    if (lvl) lvl.resume();
    else {
      this.physics = new PhysicsWorld(); lvl = new ZoneLevel(this, ZONES[id]); this.level = lvl; this.enemies.list = []; this.enemies.boss = null; this.levels[id] = lvl; lvl.build();
      const zs = this.story.zoneSaves[id]; if (zs) { lvl.deserialize(zs); lvl.applySave(); }
    }
    this.level = lvl; this.ui?.map && (this.ui.map.static = null); return lvl;
  }
  async enterZone(id, { first = false } = {}) {
    if (this._travelling) return; this._travelling = true; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    let f = document.getElementById('fadeov'); if (!f) { f = document.createElement('div'); f.id = 'fadeov'; f.style.cssText = 'position:fixed;inset:0;background:#000;z-index:9000;opacity:0;pointer-events:none;transition:opacity .55s'; document.body.appendChild(f); }
    this.state = 'menu'; this.player.locked = true; this.cinematics.active = null; this.ui.setLetterbox?.(false); f.style.opacity = 1; await sleep(650);
    try {
      const lvl = this._swapLevel(id), p = this.player; p.dead = false; p.locked = false; p.invuln = 2;
      const cp = lvl.checkpoint || lvl.spawn; p.checkpoint.copy(cp); p.teleport(cp.clone().setY(cp.y + 0.1), Math.PI); this.cam.cine = null; this.render.fx.flash = 0;
      this.state = 'playing'; this.story.onEnter(id); if (!first || ZONES[id].mode !== 'survival') { /* autoguardado al entrar */ } this.save.save(0);
    } catch (e) { console.error('Error al cambiar de mundo', e); this.state = 'playing'; this.player.locked = false; this.ui.toast('Error al cargar el mundo'); }
    f.style.opacity = 0; await sleep(300); this._travelling = false; this.input.requestLock();
  }
  // ================================================== Muerte / victoria
  playerDown() {
    const P = this.party, p = this.player, other = this.switcher.otherId;
    if (P.members[other].hp > 0) { this.ui.toast(`${P.active.id.toUpperCase()} cae. ¡Relevo de emergencia!`); this.skills.clearAll(); this.switcher.cd = 0; this.switcher.switchTo(other, { force: true, noCine: true }); p.invuln = 2; return; }
    p.dead = true; p.anim.state.action = 'hurt'; this.skills.clearAll(); this.audio.sfx('bossDie', 0.5); this.audio.setMode('menu'); this.hitstop(0.2);
    setTimeout(() => { if (p.dead) this.ui.showGameOver(); }, 1400);
  }
  respawn() {
    const P = this.party, p = this.player; for (const id in P.members) { const m = P.members[id]; m.hp = Math.max(m.hp, P.stat(id, 'maxHp') * 0.6); m.energy = P.stat(id, 'maxEnergy'); }
    p.dead = false; p.invuln = 2; p.locked = false; p.teleport(p.checkpoint); this.projectiles.clear(); this.skills.clearAll(); this.weapons.clearWormholes(); this.level.resetBoss(); this.ui.closeScreen(); this.state = 'playing'; this.audio.setMode('explore'); this.combat.combo = 0;
  }
  victory() {
    const P = this.party, q = this.combat; const t = Math.floor(this.playTime), f = (n) => String(n).padStart(2, '0');
    this.ui.showVictory({ time: `${Math.floor(t / 60)}:${f(t % 60)}`, kills: q.kills, combo: q.maxCombo, damage: q.totalDamage, shards: this.inventory.shards, lv: `${P.members.kai.level} / ${P.members.akira.level}` });
  }
  // ================================================== Bucle
  _handleUiKeys() {
    const inp = this.input, ui = this.ui; if (this.state === 'title' || this.state === 'loading') return;
    const map = { map: 'map', quests: 'quests', inventory: 'inventory', upgrades: 'upgrades' };
    for (const k in map) if (inp.pressed(k)) { if (this.state === 'playing') ui.openScreen(map[k]); else if (ui.screen === map[k]) ui.closeScreen(); }
    if (inp.pressed('pause')) {
      if (this.state === 'playing') ui.openScreen('pause');
      else if (ui.screen === 'pause') ui.closeScreen(); else if (ui.screen && !['gameover', 'victory', 'title', 'charselect'].includes(ui.screen)) ui.closeScreen();
    }
    if (this.state === 'playing' && this.cinematics.playing && (inp.pressed('interact') || inp.pressed('jump') || inp.pressed('confirm'))) this.cinematics.skip();
  }
  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    let dt = Math.min(0.05, (now - this._last) / 1000); this._last = now; this.time += dt;
    this.input.poll(); this._handleUiKeys();
    if (this.settings.get('showFps')) { this.fpsAcc += dt; this.fpsN++; if (this.fpsAcc > 0.5) { const fps = Math.round(this.fpsN / this.fpsAcc); document.getElementById('fps').textContent = `${fps} FPS · ${this.render.renderer.info.render.calls} calls · ${this.render.renderer.info.render.triangles} tris · ${this.particles.n}p`; this.fpsAcc = 0; this.fpsN = 0; } document.getElementById('fps').classList.remove('hidden'); }
    // hitstop (congela casi todo unos ms para dar peso a los golpes)
    let sdt = dt; if (this.hitstopT > 0) { this.hitstopT -= dt; sdt = dt * 0.04; } else if (this.slowT > 0) { this.slowT -= dt; sdt = dt * this.slowK; }
    const playing = this.state === 'playing';
    if (this.state === 'dialogue') this.dialogue.update(dt);
    if (playing) {
      this.playTime += dt; this.dialogue.update(dt);
      this.switcher.update(sdt); this.player.update(sdt); this.weapons.update(sdt); this.skills.update(sdt); this.enemies.update(sdt); this.projectiles.update(sdt); this.combat.update(sdt);
      this.party.update(sdt); this.inventory.update(sdt); this.cinematics.update(dt); this.banter?.update(dt);
    } else if (this.state === 'title') this._titleCam(dt);
    else if (this.state === 'dialogue') { this.player.update(0.0001); }
    // el nivel siempre anima (tráfico, neón) incluso en menús; los triggers sólo en juego
    this.level.update(playing || this.state === 'title' ? sdt : 0);
    this.cam.update(playing || this.state === 'dialogue' || this.state === 'title' ? dt : 0, this.time);
    this.render.followShadow(this.player.pos); this.render.playerLight.color.setHex(this.party.activeId === 'kai' ? 0x35d8ff : 0xff4fa8);
    this.audio.update(dt, this.render.camera);
    this.particles.update(playing ? sdt : dt * 0.5, this.render.camera); this.fx.update(playing ? sdt : dt * 0.5); this.ui.update(dt); this.render.adapt(dt); this.render.render(dt, this.time);
    this.input.endFrame();
  }
  _titleCam(dt) {
    const t = this.time * 0.08; this.cam.cine = { pos: new THREE.Vector3(Math.sin(t) * 38, 11 + Math.sin(t * 1.7) * 3, 14 + Math.cos(t) * 12), look: new THREE.Vector3(0, 7, -4), k: 3, fov: 62 };
    this.player.root.visible = false; for (const n of this.level.npcs) n.an.update(0);
  }
}
