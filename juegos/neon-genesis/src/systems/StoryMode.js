// Modo Historia: capítulos encadenados por mundos, desbloqueo, portales, diálogos y final.
import { EPILOGUE } from './StoryText.js';
import * as THREE from 'three';
import { ZONES, STORY_ORDER } from '../world/Zones.js';
import { QUESTS } from './QuestSystem.js';

export class StoryMode {
  constructor(game) { this.game = game; this.reset(); }
  reset() { this.unlocked = new Set(['neo']); this.cleared = new Set(); this.current = 'neo'; this.seen = new Set(); this.zoneSaves = {}; this.mode = 'story'; }
  zoneOf(id = this.current) { return ZONES[id]; }
  next() { const n = this.zoneOf().next; return n ? ZONES[n] : null; }
  portalLabel() { const n = this.next(); return n ? `Entrar al portal → ${n.name}` : 'Entrar al portal de salida'; }
  /** Activa la misión de capítulo del mundo actual. */
  activate(id) { const z = ZONES[id], Q = this.game.quests; if (z?.quest && Q.state[z.quest]) { Q.state[z.quest].active = true; } }
  onBossDown(id, level) {
    const g = this.game, z = ZONES[id]; this.cleared.add(id); if (z.next) { this.unlocked.add(z.next); }
    const pos = id === 'neo' ? new THREE.Vector3(0, 0, -200) : new THREE.Vector3(0, 0, level.arena.z - 20);
    g.dialogue.say(z.outro || [], () => { if (!z.next) { this.finale(); return; } level.spawnPortal(pos, 0x35d8ff); g.ui.toast('Portal abierto'); }, { pause: false });
  }
  onChapterComplete(qid) { /* la misión de capítulo se completa al caer el jefe; el avance lo gestiona onBossDown/portal */ }
  advance() { const n = this.next(); if (!n) { this.finale(); return; } this.game.enterZone(n.id); }
  finale() { const g = this.game; if (this._fin) return; this._fin = true; g.cinematics.finale(() => g.ui.storyCards(EPILOGUE, () => { g.victory(); this._fin = false; })); }
  /** Primera visita: título de capítulo + diálogo de introducción. */
  onEnter(id) {
    const g = this.game, z = ZONES[id]; this.current = id; this.unlocked.add(id); this.activate(id);
    const first = !this.seen.has(id); this.seen.add(id);
    if (first && id !== 'neo' && z.mode !== 'survival') { g.cinematics.zoneFly(z, () => { if (z.intro) setTimeout(() => g.dialogue.say(z.intro), 400); }); }
    else { g.ui.showTitleCard(z.name.toUpperCase(), z.sub || ''); if (first && z.intro && z.mode !== 'survival') setTimeout(() => g.dialogue.say(z.intro), 1800); }
  }
  serialize() { const g = this.game; for (const id in g.levels) this.zoneSaves[id] = g.levels[id].serialize(); return { unlocked: [...this.unlocked], cleared: [...this.cleared], current: this.current, seen: [...this.seen], zoneSaves: this.zoneSaves }; }
  deserialize(d) { if (!d) return; this.unlocked = new Set(d.unlocked || ['neo']); this.cleared = new Set(d.cleared || []); this.current = d.current || 'neo'; this.seen = new Set(d.seen || []); this.zoneSaves = d.zoneSaves || {}; for (const id of this.cleared) { const z = ZONES[id]; if (z?.quest && this.game.quests.state[z.quest]) this.game.quests.state[z.quest].active = true; } }
  listWorlds() { return Object.values(ZONES).filter((z) => this.unlocked.has(z.id) || z.mode === 'survival').sort((a, b) => a.order - b.order); }
}
