/** Interfaz durante el combate. Solo toca el DOM cuando algo cambia. */
import { BIOME, CHARACTER, ENEMY, ITEM, RARITY_COLORS } from '../data/content';
import { input } from '../core/input';
import { save } from '../core/save';
import { xpNeed } from '../game/run';
import type { GameScene } from '../game/scene';
import { gemIcon, heroImg, hudRoot, icon, weaponImg } from './dom';

const q = <T extends HTMLElement = HTMLElement>(s: string) => hudRoot.querySelector<T>(s)!;
const cache = new Map<string, string>();
function set(sel: string, value: string, apply: (el: HTMLElement, v: string) => void = (el, v) => { el.textContent = v; }): void {
  if (cache.get(sel) === value) return;
  cache.set(sel, value);
  apply(q(sel), value);
}
const width = (el: HTMLElement, v: string) => { el.style.width = v; };
const html = (el: HTMLElement, v: string) => { el.innerHTML = v; };

export function buildHud(charId: string): void {
  cache.clear();
  const c = CHARACTER[charId];
  hudRoot.innerHTML = `
  <div class="hud-top">
    <div class="vitals panel">
      <div class="face">${heroImg(charId, 'face-img')}<b class="lvl"></b></div>
      <div class="bars">
        <div class="bar hp"><i></i><span></span></div>
        <div class="bar xp"><i></i><span></span></div>
        <div class="mats">${gemIcon()}<b></b></div>
      </div>
    </div>
    <div class="clock">
      <div class="wave"></div>
      <div class="time"></div>
      <div class="bar round"><i></i></div>
    </div>
    <div class="side">
      <button class="pausebtn" aria-label="Pausa"><span></span></button>
      <div class="kills panel">${icon('skull')}<b></b></div>
      <div class="fps"></div>
    </div>
  </div>
  <div class="bossbar" hidden><b></b><div class="bar boss"><i></i></div></div>
  <div class="hud-bottom">
    <div class="arsenal panel"></div>
    <div class="bag"></div>
    <button class="ability" aria-label="${c.ability.name}">${icon(c.ability.id, 'abimg')}<i></i><span></span><em>ESPACIO</em></button>
  </div>
  <div class="vignette"></div>
  <div class="banner" hidden><b></b><span></span></div>
  <div class="toasts"></div>`;
  q('.pausebtn').onclick = () => input.onPause();
  q('.ability').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); input.pressAbility(); });
}

export function updateHud(g: GameScene, fps: number): void {
  if (!hudRoot.childElementCount || !g.stats) return;
  const r = g.run, s = g.stats;
  set('.hp i', (Math.max(0, r.hp) / s.maxHp * 100).toFixed(1) + '%', width);
  set('.hp span', `${Math.max(0, Math.ceil(r.hp))} / ${s.maxHp}`);
  set('.xp i', (r.xp / xpNeed(r.level) * 100).toFixed(1) + '%', width);
  set('.xp span', `${r.xp} / ${xpNeed(r.level)} XP`);
  set('.lvl', 'Nv ' + r.level);
  set('.mats b', String(r.mats));
  set('.wave', `RONDA ${r.wave}${r.wave <= 20 ? '/20' : ' ∞'}`);
  set('.time', g.clearing ? '✓' : String(Math.ceil(g.timeLeft)));
  set('.round i', (g.clearing ? 100 : g.waveProgress() * 100).toFixed(1) + '%', width);
  set('.kills b', String(r.kills));
  set('.fps', save.settings.fps ? `${Math.round(fps)} FPS · ${g.enemies.list.length} en.` : '');
  set('.arsenal', r.weapons.map((w) => `<div class="slot t${w.tier}">${weaponImg(w.id)}<small>${['I', 'II', 'III', 'IV'][w.tier]}</small></div>`).join(''), html);
  const items = new Map<string, number>();
  for (const i of r.items) items.set(i, (items.get(i) ?? 0) + 1);
  set('.bag', [...items].slice(-14).map(([id, n]) => `<div class="it" style="border-color:${RARITY_COLORS[ITEM[id].rarity]}" title="${ITEM[id].name}">${icon(ITEM[id].icon)}${n > 1 ? `<small>${n}</small>` : ''}</div>`).join(''), html);
  const cd = CHARACTER[r.char].ability.cd;
  set('.ability i', (g.abilityCd / cd * 100).toFixed(0) + '%', (el, v) => { el.style.height = v; });
  set('.ability span', g.abilityCd > 0 ? String(Math.ceil(g.abilityCd)) : '', (el, v) => { el.textContent = v; el.parentElement!.classList.toggle('ready', !v); });
  set('.vignette', r.hp / s.maxHp < 0.3 ? 'low' : '', (el, v) => { el.className = 'vignette ' + v; });
  const boss = g.boss;
  set('.bossbar', boss?.alive ? ENEMY[boss.def.id].name : '', (el, v) => { el.hidden = !v; el.querySelector('b')!.textContent = v; });
  if (boss?.alive) set('.boss i', Math.max(0, boss.hp / boss.maxHp * 100).toFixed(1) + '%', width);
  void BIOME;
}

let bannerT = 0;
export function banner(text: string, sub = ''): void {
  const el = q('.banner');
  if (!el) return;
  el.querySelector('b')!.textContent = text;
  el.querySelector('span')!.textContent = sub;
  el.hidden = false;
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(bannerT);
  bannerT = window.setTimeout(() => { el.hidden = true; }, 2200);
}

export function toast(text: string): void {
  const box = document.querySelector('.toasts') ?? hudRoot;
  const d = document.createElement('div');
  d.className = 'toast'; d.textContent = text;
  box.append(d);
  setTimeout(() => d.remove(), 2800);
}
