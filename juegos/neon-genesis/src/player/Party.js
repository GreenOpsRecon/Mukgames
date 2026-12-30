// Estado persistente de ambos protagonistas: nivel, XP, vida, energía, ultimate y árbol de habilidades.
import { CHARACTERS, MAX_LEVEL, xpNeeded } from './CharacterData.js';

export class Party {
  constructor(game) {
    this.game = game; this.members = {};
    for (const id of Object.keys(CHARACTERS)) this.members[id] = this._fresh(id);
    this.active = this.members.kai;
  }
  _fresh(id) {
    const m = { id, level: 1, xp: 0, points: 0, nodes: new Set(), hp: 1, energy: 1, ult: 0 };
    this.members[id] = m; m.hp = this.stat(id, 'maxHp'); m.energy = this.stat(id, 'maxEnergy'); return m;
  }
  reset() { for (const id of Object.keys(CHARACTERS)) this._fresh(id); this.active = this.members[this.active?.id || 'kai']; }
  /** Suma de modificadores del árbol para una clave. */
  mod(id, key) {
    let s = 0; const m = this.members[id]; if (!m) return 0;
    for (const n of CHARACTERS[id].tree) if (m.nodes.has(n.id) && n.mods[key]) s += n.mods[key];
    return s;
  }
  stat(id, key) {
    const c = CHARACTERS[id], m = this.members[id], lv = m ? m.level - 1 : 0, b = c.base, g = c.grow;
    switch (key) {
      case 'maxHp': return Math.round(b.maxHp + g.maxHp * lv + this.mod(id, 'maxHp'));
      case 'maxEnergy': return Math.round(b.maxEnergy + g.maxEnergy * lv);
      case 'atk': return b.atk + g.atk * lv;
      case 'def': return b.def + g.def * lv;
      case 'speed': return b.speed + this.mod(id, 'speed');
      case 'crit': return b.crit + this.mod(id, 'crit');
      case 'critMult': return b.critMult + this.mod(id, 'critMult');
      case 'energyRegen': return b.energyRegen + g.energyRegen * lv + this.mod(id, 'energyRegen');
      case 'dashCd': return b.dashCd * (1 + this.mod(id, 'dashCd'));
      default: return 0;
    }
  }
  get activeId() { return this.active.id; }
  addXp(amount) {
    for (const m of Object.values(this.members)) {
      const share = m === this.active ? 1 : 0.6;
      if (m.level >= MAX_LEVEL) continue;
      m.xp += Math.round(amount * share);
      while (m.level < MAX_LEVEL && m.xp >= xpNeeded(m.level)) {
        m.xp -= xpNeeded(m.level); m.level++; m.points++;
        const f = this.stat(m.id, 'maxHp'); m.hp = Math.min(f, m.hp + f * 0.4); m.energy = this.stat(m.id, 'maxEnergy');
        this.game.events.emit('levelUp', { id: m.id, level: m.level });
      }
    }
  }
  canUnlock(id, nodeId) {
    const m = this.members[id], n = CHARACTERS[id].tree.find((x) => x.id === nodeId);
    return n && !m.nodes.has(nodeId) && m.points >= n.cost && n.req.every((r) => m.nodes.has(r));
  }
  unlock(id, nodeId) {
    if (!this.canUnlock(id, nodeId)) return false;
    const m = this.members[id], n = CHARACTERS[id].tree.find((x) => x.id === nodeId);
    m.points -= n.cost; m.nodes.add(nodeId);
    const mh = this.stat(id, 'maxHp'); m.hp = Math.min(mh, m.hp + (n.mods.maxHp || 0));
    this.game.events.emit('nodeUnlocked', { id, node: n }); return true;
  }
  heal(id, amount) { const m = this.members[id]; m.hp = Math.min(this.stat(id, 'maxHp'), m.hp + amount); }
  fullRestore() { for (const id in this.members) { const m = this.members[id]; m.hp = this.stat(id, 'maxHp'); m.energy = this.stat(id, 'maxEnergy'); } }
  /** Regeneración pasiva de energía y recuperación lenta del personaje en reserva. */
  update(dt) {
    for (const id in this.members) {
      const m = this.members[id], mx = this.stat(id, 'maxEnergy');
      m.energy = Math.min(mx, m.energy + this.stat(id, 'energyRegen') * dt * (m === this.active ? 1 : 1.5));
      if (m !== this.active && m.hp > 0) m.hp = Math.min(this.stat(id, 'maxHp'), m.hp + this.stat(id, 'maxHp') * 0.012 * dt);
    }
  }
  serialize() {
    const o = {}; for (const id in this.members) { const m = this.members[id]; o[id] = { level: m.level, xp: m.xp, points: m.points, nodes: [...m.nodes], hp: m.hp, energy: m.energy, ult: m.ult }; }
    return o;
  }
  deserialize(d) {
    if (!d) return;
    for (const id in d) { const m = this.members[id]; if (!m) continue; Object.assign(m, { level: d[id].level, xp: d[id].xp, points: d[id].points, hp: d[id].hp, energy: d[id].energy, ult: d[id].ult || 0 }); m.nodes = new Set(d[id].nodes); }
  }
}
