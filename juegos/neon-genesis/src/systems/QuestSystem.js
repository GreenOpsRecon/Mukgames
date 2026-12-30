// Misiones con objetivos secuenciales, contadores y recompensas. Basado en eventos del juego.
export const QUESTS = {
  blackout: {
    id: 'blackout', main: true, name: 'PROTOCOLO APAGÓN', desc: 'Kurogane Corp ha secuestrado la red de Neo Tokyo. Recupera los núcleos de datos, abre la compuerta y derrota al Warden.',
    objectives: [
      { key: 'talkMira', text: 'Habla con Mira en la Plaza Génesis', target: 1, marker: 'mira' },
      { key: 'core', text: 'Recupera los Núcleos de Datos', target: 3, marker: 'core' },
      { key: 'gateOpen', text: 'Abre la compuerta de la Torre Kurogane (terminal)', target: 1, marker: 'gateTerminal' },
      { key: 'bossDown', text: 'Derrota a WARDEN KRONOS-7', target: 1, marker: 'boss' },
    ],
    reward: { xp: 400, credits: 500, text: 'Red restaurada. ¡Neo Tokyo respira de nuevo!' },
  },
  ch2: {
    id: 'ch2', main: true, chapter: true, name: 'CAP. 2 · FUNDICIÓN ROJA', desc: 'Detén la cadena de montaje de Kurogane en el Distrito Industrial.',
    objectives: [
      { key: 'core', text: 'Recupera los 3 relés de energía', target: 3, marker: 'core' },
      { key: 'gateOpen', text: 'Abre la compuerta del jefe (terminal)', target: 1, marker: 'gateTerminal' },
      { key: 'bossDown', text: 'Derrota a FORJADOR OMEGA-3', target: 1, marker: 'boss' },
    ],
    reward: { xp: 600, credits: 700, text: 'La línea de montaje se ha detenido.' },
  },
  ch3: {
    id: 'ch3', main: true, chapter: true, name: 'CAP. 3 · FLORACIÓN DIGITAL', desc: 'Frena el enjambre biomecánico en los Jardines Cuánticos.',
    objectives: [
      { key: 'core', text: 'Recupera los 3 relés de energía', target: 3, marker: 'core' },
      { key: 'gateOpen', text: 'Abre la compuerta del jefe (terminal)', target: 1, marker: 'gateTerminal' },
      { key: 'bossDown', text: 'Derrota a ARBORIS-9', target: 1, marker: 'boss' },
    ],
    reward: { xp: 800, credits: 900, text: 'El jardín vuelve a respirar en calma.' },
  },
  ch4: {
    id: 'ch4', main: true, chapter: true, name: 'CAP. 4 · LANZA ORBITAL', desc: 'Desactiva la Lanza Orbital antes de que dispare sobre Neo Tokyo.',
    objectives: [
      { key: 'core', text: 'Recupera los 3 relés de energía', target: 3, marker: 'core' },
      { key: 'gateOpen', text: 'Abre la compuerta del jefe (terminal)', target: 1, marker: 'gateTerminal' },
      { key: 'bossDown', text: 'Derrota a ÁRBITRO ZENITH', target: 1, marker: 'boss' },
    ],
    reward: { xp: 1000, credits: 1200, text: 'La Lanza Orbital queda inutilizada.' },
  },
  ch5: {
    id: 'ch5', main: true, chapter: true, name: 'CAP. 5 · G.E.N.E.S.I.S.', desc: 'Destruye el Núcleo Kurogane y libera la red.',
    objectives: [
      { key: 'core', text: 'Recupera los 3 relés de energía', target: 3, marker: 'core' },
      { key: 'gateOpen', text: 'Abre la compuerta del jefe (terminal)', target: 1, marker: 'gateTerminal' },
      { key: 'bossDown', text: 'Derrota a G.E.N.E.S.I.S.', target: 1, marker: 'boss' },
    ],
    reward: { xp: 2000, credits: 2500, text: 'Sistema liberado. La red es de todos.' },
  },
  shards: {
    id: 'shards', name: 'CAZADOR DE FRAGMENTOS', desc: 'Fragmentos neón perdidos por la ciudad. Mira los paga bien.', objectives: [{ key: 'shard', text: 'Fragmentos Neón recogidos', target: 8, marker: 'shard' }], reward: { xp: 150, credits: 220, items: { medkit: 2 }, text: 'Recompensa: 220 créditos y 2 kits médicos.' },
  },
  sweep: {
    id: 'sweep', name: 'LIMPIEZA DE CALLES', desc: 'Elimina a las patrullas de seguridad de Kurogane.', objectives: [{ key: 'kill', text: 'Neutraliza unidades enemigas', target: 12 }], reward: { xp: 180, credits: 160, items: { cell: 2 }, text: 'Recompensa: 160 créditos y 2 células.' },
  },
};
export class QuestSystem {
  constructor(game) { this.game = game; this.reset(); this.listen(); }
  reset() { this.state = {}; for (const id in QUESTS) this.state[id] = { active: id === 'blackout' || id === 'shards' || id === 'sweep', done: false, prog: {} }; this.state.blackout.prog = {}; }
  listen() {
    const g = this.game; g.events.on('kill', (e) => { this.progress('kill', 1); });
    g.events.on('bossDefeated', () => this.progress('bossDown', 1));
  }
  /** Devuelve el objetivo actual (primer no completado) de la misión principal. */
  currentObjective(qid = 'blackout') {
    const q = QUESTS[qid], s = this.state[qid]; if (s.done) return null;
    // los objetivos son secuenciales sólo en la misión principal
    for (const o of q.objectives) { if ((s.prog[o.key] || 0) < o.target) return o; if (!q.main) continue; }
    return null;
  }
  count(key) { for (const id in this.state) if (this.state[id].prog[key] !== undefined) return this.state[id].prog[key]; return 0; }
  progress(key, n = 1) {
    for (const id in QUESTS) {
      const q = QUESTS[id], s = this.state[id]; if (!s.active || s.done) continue; const o = q.objectives.find((x) => x.key === key); if (!o) continue;
      if (q.main) { const idx = q.objectives.indexOf(o); if (idx > 0 && !q.objectives.slice(0, idx).every((x) => (s.prog[x.key] || 0) >= x.target) && key !== 'core') { /* permite recoger núcleos antes de hablar */ } }
      const before = s.prog[key] || 0; s.prog[key] = Math.min(o.target, before + n);
      if (s.prog[key] !== before) { this.game.events.emit('questProgress', { quest: q, obj: o, value: s.prog[key] }); if (s.prog[key] >= o.target) this.game.ui.toast(`✔ ${o.text}`); else if (o.target > 1) this.game.ui.toast(`${o.text}: ${s.prog[key]}/${o.target}`); }
      if (q.objectives.every((x) => (s.prog[x.key] || 0) >= x.target)) this.complete(id);
    }
  }
  complete(id) {
    const q = QUESTS[id], s = this.state[id]; if (s.done) return; s.done = true; const r = q.reward, g = this.game;
    g.party.addXp(r.xp); g.inventory.addCredits(r.credits); if (r.items) for (const k in r.items) g.inventory.add(k, r.items[k]);
    g.audio.sfx('quest'); g.ui.showQuestComplete(q, r); g.events.emit('questComplete', q);
    if (q.main) g.story?.onChapterComplete(id);
  }
  serialize() { return JSON.parse(JSON.stringify(this.state)); }
  deserialize(d) { if (!d) return; for (const id in d) if (this.state[id]) this.state[id] = d[id]; }
}
