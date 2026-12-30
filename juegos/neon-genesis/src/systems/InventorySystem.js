// Inventario: créditos, consumibles y objetos de misión.
export const ITEMS = {
  medkit:  { id: 'medkit',  name: 'Kit Nano-Médico', icon: '✚', desc: 'Restaura el 50% de la vida del personaje activo.', price: 60, key: 'H' },
  cell:    { id: 'cell',    name: 'Célula de Energía', icon: '⚡', desc: 'Restaura 60 de energía.', price: 45, key: 'N' },
  surge:   { id: 'surge',   name: 'Núcleo de Sobrecarga', icon: '☄', desc: 'Carga +40% de la ultimate de ambos personajes.', price: 120 },
  core:    { id: 'core',    name: 'Núcleo de Datos', icon: '◈', desc: 'Objeto de misión. Se inserta en la terminal de la compuerta.', quest: true },
};
export class InventorySystem {
  constructor(game) { this.game = game; this.credits = 0; this.items = { medkit: 2, cell: 1, surge: 0, core: 0 }; this.shards = 0; }
  count(id) { return this.items[id] || 0; }
  add(id, n = 1) { this.items[id] = (this.items[id] || 0) + n; this.game.events.emit('inventory', id); }
  addCredits(n) { this.credits += n; this.game.events.emit('credits', n); }
  spend(n) { if (this.credits < n) return false; this.credits -= n; return true; }
  buy(id) {
    const it = ITEMS[id]; if (!it.price || !this.spend(it.price)) { this.game.audio.sfx('deny'); return false; }
    this.add(id); this.game.audio.sfx('pickup'); return true;
  }
  use(id) {
    const g = this.game, P = g.party, m = P.active; if (this.count(id) <= 0) { g.ui.toast('No tienes ese objeto'); return false; }
    if (id === 'medkit') { if (m.hp >= P.stat(m.id, 'maxHp') - 1) { g.ui.toast('Vida completa'); return false; } P.heal(m.id, P.stat(m.id, 'maxHp') * 0.5); g.particles.burst(g.player.center, 0x6bff9e, 20, 4, 0.3, 0.6); }
    else if (id === 'cell') { m.energy = Math.min(P.stat(m.id, 'maxEnergy'), m.energy + 60); g.particles.burst(g.player.center, 0x35d8ff, 20, 4, 0.3, 0.6); }
    else if (id === 'surge') { for (const k in P.members) P.members[k].ult = Math.min(100, P.members[k].ult + 40); g.particles.burst(g.player.center, 0xffe45e, 20, 5, 0.3, 0.6); }
    else return false;
    this.items[id]--; g.audio.sfx('pickup'); g.events.emit('inventory', id); return true;
  }
  update() { const g = this.game; if (g.state !== 'playing') return; if (g.input.pressed('useHeal')) this.use('medkit'); if (g.input.pressed('useEnergy')) this.use('cell'); }
  serialize() { return { credits: this.credits, items: this.items, shards: this.shards }; }
  deserialize(d) { if (!d) return; this.credits = d.credits; Object.assign(this.items, d.items); this.shards = d.shards || 0; }
}
