// Cinemáticas ligeras: presentación de personaje (órbita de cámara) e introducción del nivel.
import * as THREE from 'three';
import { CHARACTERS } from '../player/CharacterData.js';

export class Cinematics {
  constructor(game) { this.game = game; this.active = null; this.t = 0; }
  get playing() { return !!this.active; }
  /** Presentación breve del personaje: cámara orbitando con el nombre y una frase. */
  present(id, onEnd) {
    const g = this.game, p = g.player, c = CHARACTERS[id];
    this.active = { dur: 2.6, id, onEnd, type: 'present' }; this.t = 0; p.locked = true; p.poseAction = id === 'kai' ? 'point' : 'wave';
    g.ui.setLetterbox(true); g.ui.showPresentation(id); g.audio.sfx('presentation'); g.audio.voice(id, 1.2);
    g.cam.cine = { pos: g.render.camera.position.clone(), look: p.pos.clone(), k: 7, fov: 48 };
  }
  intro(onEnd) {
    const g = this.game, p = g.player;
    this.active = { dur: 7, type: 'intro', onEnd }; this.t = 0; p.locked = true; g.ui.setLetterbox(true);
    g.cam.cine = { pos: new THREE.Vector3(0, 70, 60), look: new THREE.Vector3(0, 20, -20), k: 2, fov: 60 };
    g.ui.showTitleCard('NEO TOKYO', 'Año 2187 · Sector Génesis');
  }
  skip() { if (this.active) { this.t = this.active.dur; } }
  update(dt) {
    const a = this.active; if (!a) return; const g = this.game, p = g.player;
    if (!g.cam.cine) { this.end(); return; } // la cámara cinemática fue cancelada (p. ej. cambio de mundo)
    this.t += dt; const k = this.t / a.dur;
    if (a.type === 'present') {
      const ang = p.yaw + Math.PI * 0.75 + k * 1.6; const r = 3.2 - k * 0.5;
      g.cam.cine.pos.set(p.pos.x + Math.sin(ang) * r, p.pos.y + 1.4 + k * 0.2, p.pos.z + Math.cos(ang) * r);
      g.cam.cine.look.set(p.pos.x, p.pos.y + 1.15, p.pos.z);
      if (Math.random() < 0.4) g.particles.emit(p.pos.x + (Math.random() - 0.5), p.pos.y + Math.random() * 2, p.pos.z + (Math.random() - 0.5), 0, 1.5, 0, CHARACTERS[a.id].hex, 0.25, 0.8);
    } else if (a.type === 'intro') {
      const s = Math.min(1, k * 1.15);
      g.cam.cine.pos.set(Math.sin(k * 1.4) * 40, 60 - s * 55, 60 - s * 30);
      g.cam.cine.look.set(0, 22 - s * 20, -10 + s * 20);
      if (k > 0.55 && !a.said) { a.said = true; g.dialogue.say([{ who: 'MIRA', text: 'Kai, Akira… me recibís? La red de Kurogane se ha caído. Os necesito en la Plaza Génesis.' }]); }
    }
    if (this.t >= a.dur) this.end();
  }
  end() {
    const g = this.game, a = this.active; if (!a) return; this.active = null; g.cam.cine = null;
    g.player.locked = false; g.player.poseAction = null; g.ui.setLetterbox(false); g.ui.hideTitleCard();
    g.cam.yaw = g.player.yaw; a.onEnd?.();
  }
}
