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
  // ---------- Cinemáticas guionizadas ----------
  /** Vuelo de reconocimiento al entrar en un mundo: la cámara baja desde delante del recorrido hasta el jugador. */
  zoneFly(zone, onEnd) {
    const g = this.game, p = g.player; this._start({ dur: 5.2, type: 'fly', onEnd, p0: p.pos.clone(), sk: true }); p.invuln = Math.max(p.invuln, 6);
    g.cam.cine = { pos: p.pos.clone().add(new THREE.Vector3(16, 20, -60)), look: p.pos.clone().add(new THREE.Vector3(0, 6, -70)), k: 3, fov: 62 }; g.ui.showTitleCard(zone.name.toUpperCase(), zone.sub || '');
  }
  /** Presentación del jefe: cámara baja que sube rodeándolo y plano corto sobre su cabeza, con rugido. */
  bossIntro(boss, onEnd) {
    const g = this.game; this._start({ dur: 4.6, type: 'boss', onEnd, boss, sk: true }); g.player.invuln = Math.max(g.player.invuln, 8);
    g.cam.cine = { pos: boss.pos.clone().add(new THREE.Vector3(12, 2, 14)), look: boss.pos.clone().setY(boss.pos.y + 2), k: 5, fov: 55 }; g.ui.showTitleCard(boss.name.toUpperCase(), 'Guardián del capítulo'); g.audio.sfx('bossRoar', 0.6);
  }
  /** Muerte del jefe: cámara lenta, órbita y fogonazo. */
  bossDefeat(boss, onEnd) {
    const g = this.game; this._start({ dur: 3.4, type: 'kill', onEnd, boss, c: boss.pos.clone(), sk: false }); g.player.invuln = Math.max(g.player.invuln, 6); g.slowmo?.(2.4, 0.22);
    g.cam.cine = { pos: boss.pos.clone().add(new THREE.Vector3(9, 3, 9)), look: boss.pos.clone().setY(boss.pos.y + 2.5), k: 6, fov: 50 }; g.render.fx.flash = 0.8;
  }
  /** Final del juego: órbita alrededor de los héroes con fuegos de neón. */
  finale(onEnd) {
    const g = this.game; this._start({ dur: 7, type: 'finale', onEnd, sk: true }); g.player.invuln = 99;
    g.cam.cine = { pos: g.player.pos.clone().add(new THREE.Vector3(0, 2, 6)), look: g.player.pos.clone().setY(g.player.pos.y + 1.4), k: 4, fov: 46 };
  }
  _start(a) { const g = this.game; this.active = a; this.t = 0; a.skipOk = 0.6; g.ui.hud.classList.add('hidden'); g.player.locked = true; g.ui.setLetterbox(true); }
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
    } else if (a.type === 'fly') {
      const e = k * k * (3 - 2 * k), P = a.p0, c = g.cam.cine;
      c.pos.set(P.x + 16 * (1 - e) + 0 * e, P.y + 20 * (1 - e) + 3.2 * e, P.z - 60 * (1 - e) + 7 * e); c.look.set(P.x, P.y + 6 * (1 - e) + 1.4 * e, P.z - 70 * (1 - e) - 4 * e); c.fov = 62 - 14 * e;
    } else if (a.type === 'boss') {
      const b = a.boss, c = g.cam.cine, ang = 0.7 + k * 1.9, r = 15 - k * 6, hy = b.pos.y + 1.2 + k * 3.2;
      c.pos.set(b.pos.x + Math.sin(ang) * r, hy, b.pos.z + Math.cos(ang) * r); c.look.set(b.pos.x, b.pos.y + 2.2 + k * 1.8, b.pos.z); c.fov = 55 - k * 12;
      if (!a.roared && k > 0.55) { a.roared = true; g.cam.shake(0.8); g.audio.sfx('bossRoar'); g.render.fx.flash = 0.35; }
    } else if (a.type === 'kill') {
      const c = g.cam.cine, ang = 0.8 + k * 3.2, r = 9 + k * 5; c.pos.set(a.c.x + Math.sin(ang) * r, a.c.y + 2.5 + k * 2, a.c.z + Math.cos(ang) * r); c.look.set(a.c.x, a.c.y + 2.5, a.c.z); c.fov = 50 + k * 6;
      if (Math.random() < 0.7) g.particles.burst(new THREE.Vector3(a.c.x + (Math.random() - 0.5) * 3, a.c.y + 1 + Math.random() * 3, a.c.z + (Math.random() - 0.5) * 3), [0xff4fa8, 0x35d8ff, 0xffe866, 0xffffff][Math.floor(Math.random() * 4)], 10, 7, 0.5, 0.5);
      if (!a.fl && k > 0.78) { a.fl = true; g.render.fx.flash = 1; g.audio.sfx('bossDie', 0.6); }
    } else if (a.type === 'finale') {
      const c = g.cam.cine, ang = k * 4.2, r = 6 + k * 7; c.pos.set(p.pos.x + Math.sin(ang) * r, p.pos.y + 1.6 + k * 4, p.pos.z + Math.cos(ang) * r); c.look.set(p.pos.x, p.pos.y + 1.4 + k, p.pos.z); c.fov = 46 + k * 8;
      a.fw = (a.fw || 0) - dt; if (a.fw <= 0) { a.fw = 0.3; const cols = [0xff4fa8, 0x35d8ff, 0xffe866, 0x6bff9e, 0xb04bff]; g.particles.burst(new THREE.Vector3(p.pos.x + (Math.random() - 0.5) * 16, p.pos.y + 6 + Math.random() * 8, p.pos.z + (Math.random() - 0.5) * 16), cols[Math.floor(Math.random() * 5)], 28, 9, 0.9, 0.6); g.audio.sfx('checkpoint', 0.3); }
      p.poseAction = 'wave';
    }
    if (a.skipOk !== undefined) { a.skipOk -= dt; if (a.sk && a.skipOk <= 0 && (g.input.pressed('confirm') || g.input.pressed('jump') || g.input.pressed('interact'))) this.t = a.dur; }
    if (this.t >= a.dur) this.end();
  }
  end() {
    const g = this.game, a = this.active; if (!a) return; this.active = null; g.cam.cine = null; if (g.state !== 'title') g.ui.hud.classList.remove('hidden');
    g.player.locked = false; g.player.poseAction = null; g.ui.setLetterbox(false); g.ui.hideTitleCard();
    if (a.type !== 'kill' && a.type !== 'boss') g.cam.yaw = g.player.yaw; a.onEnd?.();
  }
}
