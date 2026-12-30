import { W, H } from '../config.js';
import { ENEMIES } from '../data/enemies.js';
import { SPELLS, ARROWS } from '../data/upgrades.js';
import { save } from '../systems/save.js';
import { txt, orbButton, button, toast, panel } from './widgets.js';

const D = 3000;

export class Hud {
  constructor(s) {
    this.s = s; this.firing = false; this.hpShown = 1; this.manaShown = 0.6; this.shake = 0;
    const d = (o) => (o.setDepth(D), o);
    d(panel(s, 640, 34, 1112, 50, 0.9));
    d(panel(s, 220, 667, 424, 96, 0.92));
    const pause = button(s, 44, 36, 60, 56, '', () => s.pause(), { icon: 'pause' }).setDepth(D);
    this.pauseBtn = pause;
    this.coin = d(s.add.image(112, 34, 'coin'));
    this.gem = d(s.add.image(288, 34, 'gem'));
    this.gold = d(txt(s, 132, 34, '', 22, '#ffd86a').setOrigin(0, 0.5));
    this.gems = d(txt(s, 308, 34, '', 22, '#9fdcff').setOrigin(0, 0.5));
    this.stage = d(txt(s, 640, 34, '', 22));
    this.info = d(txt(s, 1180, 34, '', 19, '#e8d8ff').setOrigin(1, 0.5));
    this.shownGold = save.data.gold; this.shownGems = save.data.gems;

    this.bars = d(s.add.graphics());
    d(s.add.image(36, 648, 'ic_heart').setScale(0.55));
    d(s.add.image(36, 688, 'ic_mana').setScale(0.55));
    this.hpText = d(txt(s, 240, 648, '', 18));
    this.manaText = d(txt(s, 240, 688, '', 16));

    this.buttons = {};
    const add = (id, x, y, r, info) => {
      const b = orbButton(s, x, y, r, info.icon, info.color, () => s.useAbility(id), { caption: String(info.mana) });
      this.buttons[id] = b;
    };
    const before = s.children.list.length;
    Object.keys(SPELLS).forEach((id, i) => add(id, 1016 + i * 104, 660, 42, s.abilityInfo(id)));
    s.loadout().forEach((id, i) => add(id, 480 + i * 82, 668, 32, s.abilityInfo(id)));
    this.arrowBtn = orbButton(s, 906, 670, 30, ARROWS[s.arrowType].icon, 0xc9a45a, () => s.cycleArrow());
    s.children.list.slice(before).forEach((o) => o.setDepth(D));

    if (s.sys.game.device.input.touch) {
      const fire = d(s.add.circle(84, 532, 62, 0x3a1420, 0.65).setStrokeStyle(5, 0xc9a45a));
      d(s.add.image(84, 532, 'ic_draw').setScale(1.1));
      fire.setInteractive();
      fire.on('pointerdown', () => { this.firing = true; fire.setFillStyle(0xa8383f, 0.85); });
      const stop = () => { this.firing = false; fire.setFillStyle(0x3a1420, 0.65); };
      fire.on('pointerup', stop); fire.on('pointerout', stop);
      s.events.on('pause', stop);
      fire.once('destroy', () => s.events.off('pause', stop));
    } else {
      const hint = d(txt(s, 640, 602, 'Clic: disparar · Q W E: magia · 4 5 6: habilidades · R: flecha · P: pausa', 15, '#efe2ff'));
      s.tweens.add({ targets: hint, alpha: 0, delay: 7000, duration: 900, onComplete: () => hint.destroy() });
    }

    this.bossName = d(txt(s, 640, 76, '', 18, '#ffb0a0'));
    this.bossBar = d(s.add.graphics());
    this.vignette = d(s.add.rectangle(W / 2, H / 2, W - 16, H - 16).setStrokeStyle(16, 0xff2a3a).setAlpha(0));
  }

  isHud(p) { return p.y > 615 || p.y < 62; }
  bump(key) { const o = key === 'coin' ? this.coin : this.gem; this.s.tweens.add({ targets: o, scale: 1.5, yoyo: true, duration: 80 }); }
  hurt() { this.shake = 0.3; this.s.tweens.add({ targets: this.vignette, alpha: { from: 0.55, to: 0 }, duration: 350 }); }
  lowMana() { toast(this.s, 'Maná insuficiente', '#8fc8ff'); }

  update() {
    const s = this.s;
    const ease = (a, b) => (Math.abs(b - a) < 1 ? b : a + (b - a) * 0.18);
    this.shownGold = ease(this.shownGold, save.data.gold);
    this.shownGems = ease(this.shownGems, save.data.gems);
    this.gold.setText(Math.round(this.shownGold));
    this.gems.setText(Math.round(this.shownGems));
    const t = Math.floor(s.elapsed);
    this.stage.setText(s.mode === 'endless' ? `Infinito · Oleada ${Math.max(1, s.waveIdx + 1)}` : `${s.challenge ? 'Desafío' : 'Fase ' + s.stage} · Oleada ${Math.max(1, s.waveIdx + 1)}/${s.waves.length}`);
    this.info.setText(`Enemigos ${s.enemies.length + s.queue.length}    ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);

    const hp = s.hp / s.maxHp, mana = s.mana / s.maxMana;
    this.hpShown += (hp - this.hpShown) * 0.15;
    this.manaShown += (mana - this.manaShown) * 0.25;
    this.shake = Math.max(0, this.shake - 0.016);
    const ox = this.shake > 0 ? Math.sin(s.time.now / 15) * 4 : 0;
    const g = this.bars.clear();
    const bar = (y, frac, shown, color) => {
      g.fillStyle(0x05020a).fillRoundedRect(60 + ox, y - 13, 358, 26, 8);
      if (shown > frac) g.fillStyle(0xfff0c0).fillRect(63 + ox, y - 10, 352 * shown, 20);
      g.fillStyle(color).fillRect(63 + ox, y - 10, 352 * Math.max(0, frac), 20);
      g.fillStyle(0xffffff, 0.3).fillRect(63 + ox, y - 10, 352 * Math.max(0, frac), 6);
      g.fillStyle(0x000000, 0.28).fillRect(63 + ox, y + 3, 352 * Math.max(0, frac), 7);
      g.fillStyle(0x05020a, 0.35);
      for (let i = 1; i < 10; i++) g.fillRect(63 + ox + i * 35.2, y - 10, 2, 20);
      g.lineStyle(4, 0x140a10).strokeRoundedRect(60 + ox, y - 13, 358, 26, 8).lineStyle(2, 0xd9a840).strokeRoundedRect(60 + ox, y - 13, 358, 26, 8);
    };
    bar(648, hp, this.hpShown, 0xc42a3c);
    bar(688, mana, this.manaShown, 0x2a7ad8);
    this.hpText.setText(`${Math.ceil(s.hp)} / ${Math.round(s.maxHp)}`);
    this.manaText.setText(`${Math.floor(s.mana)} / ${s.maxMana}`);

    for (const [id, b] of Object.entries(this.buttons)) {
      const info = s.abilityInfo(id), cd = s.cds[id] || 0;
      b.set(cd / info.cd, cd <= 0 && s.mana >= info.mana && !s.mods.noMagic, s.aiming === id);
    }
    this.arrowBtn.img.setTexture('ic_' + ARROWS[s.arrowType].icon);
    this.arrowBtn.set(0, true, false);

    const boss = s.enemies.find((e) => e.boss);
    const bb = this.bossBar.clear();
    this.bossName.setText(boss ? ENEMIES[boss.id].name : '');
    if (boss) {
      bb.fillStyle(0x05020a, 0.9).fillRoundedRect(340, 90, 600, 18, 6);
      bb.fillStyle(0xd8344a).fillRect(343, 93, 594 * Math.max(0, boss.hp / boss.maxHp), 12);
      bb.lineStyle(2, 0xc9a45a).strokeRoundedRect(340, 90, 600, 18, 6);
    }
  }
}
