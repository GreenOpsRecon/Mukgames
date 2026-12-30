// Gestor de enemigos: creación, consultas espaciales, limpieza y ciclo de actualización.
import * as THREE from 'three';
import { ENEMY_DEFS, ENEMY_CLASSES } from './EnemyTypes.js';
import { Boss } from './BossController.js';

export class EnemyManager {
  constructor(game) { this.game = game; this.list = []; this.boss = null; }
  spawn(id, pos, opts = {}) {
    const g = this.game; let e;
    if (id === 'boss') { e = new Boss(g, pos, opts); this.boss = e; }
    else e = new ENEMY_CLASSES[id](g, ENEMY_DEFS[id], pos, opts);
    e.lvl = g.level; this.list.push(e); return e;
  }
  /** Enemigo más cercano. hostileOnly=true -> ignora aliados hackeados. */
  nearest(pos, range, hostileOnly = true) {
    let best = null, bd = range * range;
    for (const e of this.list) { if (!e.alive || (hostileOnly && e.ally)) continue; const d = e.pos.distanceToSquared(pos); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  hostileAlive() { let n = 0; for (const e of this.list) if (e.alive && !e.ally) n++; return n; }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) { const e = this.list[i]; e.update(dt); if (e.removed) this.list.splice(i, 1); }
  }
  clear() { for (const e of this.list) e.dispose(); this.list = []; this.boss = null; }
}
