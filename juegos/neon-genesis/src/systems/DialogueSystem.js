// Diálogos con efecto máquina de escribir, "voz" provisional por hablante y cola de líneas.
export const SPEAKERS = {
  MIRA: { color: '#58ffd6', voice: 'mira' }, 'VOZ': { color: '#9aa8ff', voice: 'mira' }, KAI: { color: '#35d8ff', voice: 'kai' }, AKIRA: { color: '#ff4fa8', voice: 'akira' },
  DEX: { color: '#ffb347', voice: 'dex' }, KRONOS: { color: '#ff3b6b', voice: 'boss' }, SISTEMA: { color: '#9aa8ff', voice: 'mira' }, FORJADOR: { color: '#ffb347', voice: 'boss' }, 'ARBORIS-9': { color: '#6bff9e', voice: 'boss' }, 'ÁRBITRO ZENITH': { color: '#9fd8ff', voice: 'boss' }, 'G.E.N.E.S.I.S.': { color: '#ff2a8a', voice: 'boss' }, WARDEN: { color: '#ff3b6b', voice: 'boss' }, VENDEDOR: { color: '#ffd27a', voice: 'dex' },
};
export class DialogueSystem {
  constructor(game) { this.game = game; this.lines = []; this.idx = 0; this.chars = 0; this.active = false; this.onEnd = null; this.prevState = 'playing'; this.blip = 0; }
  say(lines, onEnd, { pause = true } = {}) {
    if (this.active) { this.lines.push(...lines); if (onEnd) { const prev = this.onEnd; this.onEnd = prev ? () => { prev(); onEnd(); } : onEnd; } return; }
    this.lines = lines.slice(); this.idx = 0; this.chars = 0; this.active = true; this.onEnd = onEnd; this.pause = pause; this.fresh = true;
    if (pause && this.game.state === 'playing') { this.prevState = 'playing'; this.game.state = 'dialogue'; this.game.player.vel.set(0, this.game.player.vel.y, 0); }
    this.game.ui.showDialogue(); this._show();
  }
  _show() { const l = this.lines[this.idx], sp = SPEAKERS[l.who] || SPEAKERS.SISTEMA; this.chars = 0; this.autoT = 0; this.game.ui.setDialogue(l.who, sp.color, ''); this.game.audio.voice(sp.voice, 0.35); }
  get line() { return this.lines[this.idx]; }
  advance() {
    const l = this.line; if (!l) return; if (this.chars < l.text.length) { this.chars = l.text.length; this.game.ui.setDialogue(l.who, (SPEAKERS[l.who] || SPEAKERS.SISTEMA).color, l.text); return; }
    this.idx++; if (this.idx >= this.lines.length) return this.end(); this._show();
  }
  end() {
    this.active = false; this.game.ui.hideDialogue(); if (this.pause && this.game.state === 'dialogue') this.game.state = 'playing'; const cb = this.onEnd; this.onEnd = null; cb?.();
  }
  update(dt) {
    if (!this.active) return; const l = this.line; if (!l) return; if (this.fresh) { this.fresh = false; return; }
    if (this.chars < l.text.length) { this.chars = Math.min(l.text.length, this.chars + dt * 48); this.blip -= dt; if (this.blip <= 0) { this.blip = 0.07; this.game.audio.sfx('dialogue'); } this.game.ui.setDialogue(l.who, (SPEAKERS[l.who] || SPEAKERS.SISTEMA).color, l.text.slice(0, Math.floor(this.chars))); }
    if (!this.pause && this.chars >= l.text.length) { this.autoT = (this.autoT || 0) + dt; if (this.autoT > 1.4 + l.text.length * 0.035) { this.advance(); return; } }
    if (this.pause && (this.game.input.pressed('interact') || this.game.input.pressed('confirm') || this.game.input.pressed('jump') || this.game.input.pressed('fire'))) this.advance();
  }
}
