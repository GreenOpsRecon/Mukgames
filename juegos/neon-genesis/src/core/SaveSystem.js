// Guardado en localStorage con versión y 3 ranuras (0 = autoguardado).
const PREFIX = 'neon-genesis.save.v1.';
export class SaveSystem {
  constructor(game) { this.game = game; }
  exists(slot = 0) { try { return !!localStorage.getItem(PREFIX + slot); } catch (e) { return false; } }
  info(slot = 0) {
    try { const d = JSON.parse(localStorage.getItem(PREFIX + slot)); return d ? { time: d.time, level: d.party?.kai?.level, zone: d.zone } : null; }
    catch (e) { return null; }
  }
  save(slot = 0) {
    const g = this.game; if (g.level.zone?.mode === 'survival') return false;
    const data = {
      version: 2, time: Date.now(), zone: g.level.zone?.name || 'Neo Tokyo',
      party: g.party.serialize(),
      inventory: g.inventory.serialize(),
      weapons: g.weapons.serialize(),
      quests: g.quests.serialize(),
      level: g.level.serialize(), story: g.story.serialize(),
      checkpoint: g.level.checkpoint ? g.level.checkpoint.toArray() : null,
      activeChar: g.switcher.activeId,
    };
    try { localStorage.setItem(PREFIX + slot, JSON.stringify(data)); g.ui?.toast('Partida guardada'); return true; }
    catch (e) { g.ui?.toast('No se pudo guardar'); return false; }
  }
  load(slot = 0) {
    try { const raw = localStorage.getItem(PREFIX + slot); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  clear(slot = 0) { try { localStorage.removeItem(PREFIX + slot); } catch (e) { /* */ } }
}
