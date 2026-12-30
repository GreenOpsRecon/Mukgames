// Cambio instantáneo entre protagonistas, con resonancia (buff + onda) y presentación.
import * as THREE from 'three';
import { CHARACTERS } from './CharacterData.js';

export class CharacterSwitcher {
  constructor(game) { this.game = game; this.activeId = 'kai'; this.cd = 0; this.presented = new Set(); }
  get otherId() { return this.activeId === 'kai' ? 'akira' : 'kai'; }
  update(dt) {
    this.cd = Math.max(0, this.cd - dt);
    const g = this.game;
    if (g.state === 'playing' && g.input.pressed('switch') && !g.player.locked && !g.player.ultActive) this.switchTo(this.otherId);
  }
  /** opts.silent: sin efectos (carga de partida / inicio). */
  switchTo(id, opts = {}) {
    const g = this.game, P = g.party, p = g.player;
    if (id === this.activeId && !opts.force) return false;
    if (!opts.silent && (this.cd > 0 || P.members[id].hp <= 0)) { if (P.members[id].hp <= 0) g.ui.toast(`${CHARACTERS[id].name} está fuera de combate`); return false; }
    const from = this.activeId; this.activeId = id; P.active = P.members[id]; this.cd = 1.1;
    p.setCharacter(id); p.invuln = Math.max(p.invuln, 0.6);
    if (opts.silent) { g.events.emit('characterChanged', { id, silent: true }); return true; }
    const col = CHARACTERS[id].hex, pos = p.pos.clone().setY(p.pos.y + 1);
    g.audio.sfx('switch'); g.audio.voice(id, 0.5); g.cam.kickFov(14); g.cam.shake(0.3); g.render.fx.flash = 0.45;
    g.fx.ring(p.pos.clone().setY(p.pos.y + 0.1), col, 5, 0.45); g.fx.sphere(pos, col, 2.4, 0.3, 0.8); g.particles.burst(pos, col, 30, 9, 0.35, 0.6);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; g.fx.lightning(pos, pos.clone().add(new THREE.Vector3(Math.cos(a) * 3, (Math.random() - 0.3) * 2, Math.sin(a) * 3)), col, 0.2, 5); }
    // Resonancia: el personaje saliente deja una onda y el entrante recibe +25% de daño 5 s
    g.combat.buffT = 5;
    const outCol = CHARACTERS[from].hex;
    for (const e of g.enemies.list) {
      if (!e.alive || e.ally || e.pos.distanceTo(p.pos) > 6) continue;
      if (from === 'kai') g.combat.hitEnemy(e, 18, { element: 'elec', stun: 0.8, knock: 6, dir: e.pos.clone().sub(p.pos), raw: true });
      else { g.combat.hitEnemy(e, 14, { element: 'grav', knock: 2, dir: e.pos.clone().sub(p.pos), raw: true }); e.pullTo(p.pos, 8); }
    }
    g.ui.showSwitchBanner(id);
    // sinergia: si el personaje saliente usó una habilidad hace poco, el entrante empieza con ult +8
    if (g.skills.recentCast > 0) { P.members[id].ult = Math.min(100, P.members[id].ult + 8); g.ui.floatText('SINERGIA +ULT', '#ffe45e'); }
    g.events.emit('characterChanged', { id, from });
    if (!this.presented.has(id) && !opts.noCine) { this.presented.add(id); g.cinematics.present(id); }
    return true;
  }
}
