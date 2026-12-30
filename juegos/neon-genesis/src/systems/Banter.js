// Diálogo contextual por radio: reacciona a enemigos nuevos, relés, compuerta, jefes, vida baja y cambios de personaje.
import { ENEMY_LINES, RELAY_LINES, GATE_LINES, PHASE_LINES, LOWHP_LINES, SWITCH_LINES, COMBO_LINES, CHATTER, ARENA_LINES } from './StoryText.js';

export class Banter {
  constructor(game) {
    this.game = game; this.cool = 6; this.idleT = 70; this.queue = []; this.lastGate = false; this.lastWave = 0; this.swIdx = 0; this.lvl = null;
    const ev = game.events;
    ev.on('questProgress', ({ obj, value }) => { if (obj?.key === 'core' && value > 0 && value <= 3) this._relay(value); });
    ev.on('characterChanged', () => { if (game.time > 20) this.say('switch', SWITCH_LINES[this.swIdx++ % SWITCH_LINES.length], { scope: 'zone', cd: 5 }); });
    ev.on('bossPhase', (p) => { const L = PHASE_LINES[p]; if (L) this.say('phase' + p, L[Math.floor(Math.random() * L.length)], { scope: 'zone', cd: 1, force: true }); });
    ev.on('combo', (n) => { if (n >= 20) this.say('combo20', COMBO_LINES, { scope: 'global' }); });
  }
  get zid() { return this.game.level?.zoneId || 'neo'; }
  /** Muestra una línea sin pausar. once: clave persistida en story.seen. */
  say(key, lines, { scope = 'zone', cd = 9, force = false } = {}) {
    const g = this.game; if (!lines?.length || g.state !== 'playing' || g.cinematics.playing || g.player.dead) return false;
    if (g.dialogue.active && !force) return false; if (this.cool > 0 && !force) return false;
    const k = 'b:' + (scope === 'zone' ? this.zid + ':' : '') + key; if (g.story.seen.has(k)) return false;
    g.story.seen.add(k); g.dialogue.say(lines, null, { pause: false }); this.cool = cd + 4; return true;
  }
  _relay(n) { const L = RELAY_LINES[this.zid]?.[n - 1]; if (L) this.say('relay' + n, L, { cd: 2, force: true }); }
  update(dt) {
    const g = this.game; if (g.state !== 'playing') return; this.cool -= dt; const lvl = g.level, p = g.player;
    if (lvl.zoneId !== this.lvl) { this.lvl = lvl.zoneId; this.idleT = 55 + Math.random() * 30; this.lastGate = !!lvl.gateOpen; this.lastWave = lvl.wave || 0; }
    if (g.cinematics.playing || g.dialogue.active) return;
    // compuerta abierta
    if (lvl.gateOpen && !this.lastGate) { this.say('gate', GATE_LINES[lvl.zoneId], { force: true, cd: 3 }); } this.lastGate = !!lvl.gateOpen;
    // oleadas de la arena
    if (lvl.wave && lvl.wave !== this.lastWave) { this.lastWave = lvl.wave; const L = ARENA_LINES[lvl.wave]; if (L) this.say('wave' + lvl.wave, L, { scope: 'global', force: true, cd: 3 }); }
    // vida baja
    const m = g.party.active; if (m && m.hp / g.party.stat(m.id, 'maxHp') < 0.3 && m.hp > 0) this.say('lowhp', LOWHP_LINES, { cd: 6 });
    // enemigos nuevos a la vista
    if (this.cool <= 0) for (const e of g.enemies.list) {
      if (!e.alive || e.ally || e.sleeping || e.def.boss) continue; const id = e.def.id; const L = ENEMY_LINES[id]; if (!L) continue;
      if (e.pos.distanceToSquared(p.pos) < 26 * 26 && this.say('enemy_' + id, L, { scope: 'global', cd: 6 })) break;
    }
    // charla ambiental
    this.idleT -= dt; if (this.idleT <= 0) { this.idleT = 80 + Math.random() * 50; const C = CHATTER[lvl.zoneId]; if (C && !(lvl.bossStarted && !lvl.bossDone)) { let calm = true; for (const e of g.enemies.list) if (e.alive && !e.ally && !e.sleeping && e.pos.distanceToSquared(p.pos) < 900) { calm = false; break; } if (calm) { const i = Math.floor(Math.random() * C.length); this.say('chat' + i, [C[i]], { cd: 10 }); } } }
  }
}
