import { ENEMIES } from '../data/enemies.js';
import { CHARS } from '../art/sprites.js';
import { FIELD, depthScale } from '../config.js';
import { speedMult } from '../data/stages.js';
import { audio } from '../systems/audio.js';

// Caja de impacto como fracción de la altura visible del sprite [ancho, alto]
const BOX = { humanoid: [0.58, 0.9], beast: [1.3, 0.82], winged: [0.9, 0.85], wraith: [0.62, 0.9], golem: [0.72, 0.92], dragon: [1.15, 0.75] };

export class Enemy {
  constructor(scene, id, x, y, hpMul, dmgMul, goldMul) {
    const d = ENEMIES[id];
    Object.assign(this, { scene, id, d, x, y, boss: !!d.boss });
    this.hp = this.maxHp = d.hp * hpMul;
    this.dmg = d.dmg * dmgMul;
    this.gold = d.gold * goldMul;
    this.alt = d.fly || 0;
    this.attackT = 0.5; this.freeze = 0; this.slow = 0; this.stun = 0; this.burn = 0; this.burnDps = 0;
    this.special = 3 + Math.random() * 3; this.charge = 0;
    this.speed = d.speed * (0.9 + Math.random() * 0.2) * (scene.mods.speed || 1) * (d.boss ? 1 : speedMult(scene.stage));
    this.art = CHARS[id];
    this.stopX = FIELD.wallX + (d.range ? d.range + Math.random() * 60 - 30 : this.reach + Math.random() * 24);
    this.shadow = scene.add.image(x, y, 'shadow');
    this.sprite = scene.add.sprite(x, y, 'en_' + id).setOrigin(this.art.ax / this.art.fw, this.art.ay / this.art.fh);
    this.sprite.play({ key: 'en_' + id + '_walk', startFrame: Math.floor(Math.random() * this.art.walk) });
    this.sync();
  }
  get reach() { return Math.max(24, this.art.h * BOX[this.d.body][0] * 0.42); }
  // Caja de impacto en coordenadas de pantalla
  get box() {
    const [w, h] = BOX[this.d.body], k = depthScale(this.y), size = this.art.h * k;
    return { x: this.x, y: this.y - this.alt - size * 0.5, hw: (w * size) / 2, hh: (h * size) / 2 };
  }
  sync() {
    const k = depthScale(this.y);
    // Aplastón al recibir un golpe y respiración mientras espera
    const s = k / this.art.res, hit = Math.max(0, this.hurtT || 0) * (this.boss ? 0.45 : 1.3);
    const idle = this.sprite.anims.isPaused && !this.freeze && !this.stun ? Math.sin(this.scene.time.now / 260 + this.y) * 0.025 : 0;
    this.sprite.setPosition(this.x, this.y - this.alt).setScale(s * (1 + hit), s * (1 - hit + idle)).setDepth(this.y);
    this.shadow.setPosition(this.x, this.y).setScale((this.art.h / 115) * k * (this.alt ? 0.7 : 1)).setDepth(this.y - 1).setAlpha(this.alt ? 0.5 : 0.9);
  }
  update(dt) {
    const s = this.scene, spr = this.sprite;
    if (this.burn > 0) {
      this.burn -= dt;
      this.hp -= this.burnDps * dt;
      if (Math.random() < dt * 9) s.fx.fire.emitParticleAt(this.x + (Math.random() - 0.5) * 30, this.box.y, 1);
      if (this.hp <= 0) return s.kill(this);
    }
    if (this.d.regen && this.burn <= 0) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * this.d.regen * dt);
    this.freeze = Math.max(0, this.freeze - dt);
    this.slow = Math.max(0, this.slow - dt);
    this.stun = Math.max(0, this.stun - dt);
    spr.anims.timeScale = this.freeze > 0 || this.stun > 0 ? 0 : this.slow > 0 ? 0.5 : 1;
    if (this.freeze > 0) spr.setTint(0x9fdcff);
    else if (this.stun > 0) spr.setTint(0xd8b8ff);
    else if (this.hurtT > 0) { this.hurtT -= dt; spr.setTint(0xff8a8a); }
    else if (this.slow > 0) spr.setTint(0xbfe8ff);
    else spr.clearTint();
    if (this.freeze > 0 || this.stun > 0) return this.sync();

    const rate = this.slow > 0 ? 0.5 : 1;
    this.behave(dt * rate);
    // Los pesados levantan polvo al andar
    if (this.art.h > 140 && !this.alt && this.x > this.stopX && Math.random() < dt * 4) s.fx.dust.emitParticleAt(this.x + (Math.random() - 0.3) * 40, this.y - 4, 1);
    const stop = this.d.range || this.alt ? this.stopX : Math.max(this.stopX, s.blockX() + this.reach);
    if (this.x > stop) {
      this.x -= this.speed * rate * (this.charge > 0 ? 4 : 1) * dt;
      const atk = spr.anims.currentAnim.key.endsWith('_atk');
      if (atk && !spr.anims.isPlaying) spr.play('en_' + this.id + '_walk');
      else if (!atk && spr.anims.isPaused) spr.anims.resume();
    } else {
      this.attackT -= dt * rate;
      if (this.attackT <= 0) { this.attackT = this.d.rate; this.attack(); }
      else {
        const walk = spr.anims.currentAnim.key.endsWith('_walk');
        // En espera: las voladoras siguen aleteando, las demás se quedan quietas.
        if (!walk && !spr.anims.isPlaying) spr.play('en_' + this.id + '_walk');
        else if (walk && !this.alt && !spr.anims.isPaused) spr.anims.pause();
      }
    }
    this.sync();
  }
  attack() {
    const s = this.scene;
    this.sprite.play('en_' + this.id + '_atk');
    s.time.delayedCall(340, () => {
      if (this.dead || s.over) return;
      if (this.d.shot) s.enemyShot(this);
      else s.meleeHit(this);
    });
  }
  behave(dt) {
    const d = this.d, s = this.scene;
    this.charge = Math.max(0, this.charge - dt);
    if (!(d.heals || d.summons || d.charges || d.teleports)) return;
    this.special -= dt;
    if (this.special > 0 || this.x > 1240) return;
    this.special = this.boss ? 7 : 5.5;
    if (d.heals) {
      s.enemies.forEach((o) => {
        if (o !== this && !o.boss && Math.abs(o.x - this.x) < 240 && o.hp < o.maxHp) {
          o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.18); s.fx.heal.explode(6, o.x, o.box.y);
        }
      });
      s.fx.heal.explode(14, this.x, this.box.y);
    }
    if (d.summons && s.enemies.length < 30) {
      const n = this.boss ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const y = Math.min(FIELD.bottom, Math.max(FIELD.top, this.y + (i - 1) * 60));
        s.spawn(d.summons, this.x - 40 - Math.random() * 60, y);
        s.fx.bolt.explode(14, this.x - 60, y - 40);
      }
      audio.play('enemy');
    }
    if (d.charges) { this.charge = 1.1; s.cameras.main.shake(300, 0.006); audio.play('roar'); }
    if (d.teleports) {
      s.fx.bolt.explode(40, this.x, this.box.y);
      this.y = FIELD.top + 80 + Math.random() * (FIELD.bottom - FIELD.top - 80);
      s.fx.bolt.explode(40, this.x, this.box.y);
    }
  }
  destroy(anim = true) {
    this.dead = true;
    const { scene: s, sprite, shadow } = this;
    if (!anim) { sprite.destroy(); shadow.destroy(); return; }
    const b = this.box, body = this.d.body;
    sprite.clearTint().play('en_' + this.id + '_die');
    sprite.anims.timeScale = this.boss ? 0.5 : 1;
    if (body === 'golem') { s.fx.rock.explode(24, b.x, b.y); s.fx.smoke.explode(12, b.x, b.y); }
    if (body === 'wraith') s.fx.bolt.explode(30, b.x, b.y);
    // Las voladoras caen al suelo mientras mueren
    if (this.alt) s.tweens.add({ targets: sprite, y: this.y, duration: this.boss ? 900 : 380, ease: 'Quad.in' });
    const wait = this.boss ? 1700 : 850;
    s.tweens.add({ targets: [sprite, shadow], alpha: 0, delay: wait, duration: 450, onComplete: () => { sprite.destroy(); shadow.destroy(); } });
  }
}
