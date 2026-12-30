/** Pantallas de la partida: subida de nivel, tienda, pausa, game over y victoria. */
import { CHARACTER, CONSUMABLES, ITEM, RARITY_COLORS, RARITY_NAMES, STAT_INFO, TAG_NAMES, TIER_NAMES, WEAPON, fmtStat } from '../data/content';
import { sfx } from '../core/audio';
import { activeSynergies, buy, computeStats, effectiveRarity, mergeWeapon, rerollCost, rollShop, sellValue, type Offer, type RunData, type UpgradeChoice } from '../game/run';
import { effective } from '../game/weapons';
import type { StatKey, Stats, WeaponSlot } from '../types';
import { gemIcon, heroImg, icon, screen, weaponImg } from './dom';
import { clockStr, modList } from './menu';

export function statsPanel(s: Stats): string {
  return `<ul class="stats">${(Object.keys(STAT_INFO) as StatKey[]).map((k) => {
    const v = Math.round(s[k] * 10) / 10;
    return `<li title="${STAT_INFO[k].help}">${icon(STAT_INFO[k].icon)}<span>${STAT_INFO[k].name}</span><b class="${v < 0 ? 'down' : ''}">${v}${STAT_INFO[k].pct ? '%' : ''}</b></li>`;
  }).join('')}</ul>`;
}

export function synergyPanel(r: RunData): string {
  const list = activeSynergies(r, computeStats(r));
  return `<div class="syns">${list.map(({ syn, n, level }) => {
    const next = syn.steps[level];
    const bonus = level ? Object.entries(syn.steps[level - 1].mods).map(([k, v]) => fmtStat(k as StatKey, v!)).join(', ') : 'sin bonus aún';
    return `<div class="syn ${level ? 'on' : ''}">${icon(syn.icon)}<div><b>${syn.name}</b> <small>${n}${next ? '/' + next.n : ''}</small><br><span>${bonus}</span></div></div>`;
  }).join('') || '<p>Combina armas del mismo tipo para activar sinergias.</p>'}</div>`;
}

export function inventory(r: RunData, selected = -1): string {
  const slots = CHARACTER[r.char].weaponSlots;
  const items = new Map<string, number>();
  for (const i of r.items) items.set(i, (items.get(i) ?? 0) + 1);
  return `<h4>Armas ${r.weapons.length}/${slots}</h4>
    <div class="slots">${Array.from({ length: slots }, (_, i) => {
      const w = r.weapons[i];
      return w ? `<button class="slot t${w.tier} ${i === selected ? 'on' : ''}" data-a="weapon" data-v="${i}" aria-label="${WEAPON[w.id].name}">${weaponImg(w.id)}<small>${TIER_NAMES[w.tier]}</small></button>` : '<div class="slot empty"></div>';
    }).join('')}</div>
    <h4>Objetos ${r.items.length}</h4>
    <div class="items">${[...items].map(([id, n]) => `<div class="it" style="border-color:${RARITY_COLORS[ITEM[id].rarity]}" title="${ITEM[id].name}: ${ITEM[id].desc}">${icon(ITEM[id].icon)}${n > 1 ? `<small>${n}</small>` : ''}</div>`).join('') || '<p>Todavía nada.</p>'}</div>
    ${r.consumables.length ? `<h4>Para la próxima ronda</h4><div class="items">${r.consumables.map((id) => { const c = CONSUMABLES.find((x) => x.id === id)!; return `<div class="it" title="${c.name}">${icon(c.icon)}</div>`; }).join('')}</div>` : ''}`;
}

function weaponStats(r: RunData, w: WeaponSlot): string {
  const e = effective(WEAPON[w.id], w.tier, computeStats(r));
  return `<small>Daño <b>${Math.round(e.dmg)}</b> · Cadencia <b>${e.cd.toFixed(2)}s</b><br>Alcance <b>${Math.round(e.range)}</b> · Crítico <b>${Math.round(e.crit)}%</b> · Retroceso <b>${e.knock}</b><br>Proyectiles <b>${e.count}</b></small>`;
}

// ------------------------------------------------------------------ subida de nivel
export function levelUpScreen(r: RunData, choices: UpgradeChoice[], pick: (c: UpgradeChoice) => void): void {
  let ready = false;
  setTimeout(() => { ready = true; }, 350); // evita elegir sin querer
  const choose = (i: number) => { if (ready && choices[i]) { ready = false; sfx('buy'); pick(choices[i]); } };
  screen('levelup', `
    <div class="title"><h2>¡NIVEL ${r.level - r.pendingLevels + 1}!</h2><p>Elige una mejora</p></div>
    <div class="choices">${choices.map((c, i) => `
      <button class="upg" style="--r:${RARITY_COLORS[c.rarity]};--d:${i * 0.07}s" data-a="pick" data-v="${i}">
        <em>${RARITY_NAMES[c.rarity]}</em>${icon(STAT_INFO[c.stat].icon, 'cimg')}
        <b>${c.name}</b><strong>${fmtStat(c.stat, c.val)}</strong><span>${STAT_INFO[c.stat].help}</span><kbd>${i + 1}</kbd>
      </button>`).join('')}</div>`,
  { pick: (v) => choose(Number(v)) },
  (e) => { const n = Number(e.key); if (n >= 1 && n <= 4) choose(n - 1); });
}

// ------------------------------------------------------------------ tienda
function offerCard(r: RunData, o: Offer, i: number): string {
  if (o.sold) return `<div class="offer sold"><b>VENDIDO</b></div>`;
  const rar = effectiveRarity(o);
  let img = '', name = '', desc = '', body = '', kind = '';
  if (o.kind === 'weapon') {
    const d = WEAPON[o.id];
    img = weaponImg(o.id, 'cimg'); name = `${d.name} ${TIER_NAMES[o.tier]}`; desc = d.desc; kind = 'Arma · ' + d.tags.map((t) => TAG_NAMES[t]).join(', ');
    body = weaponStats(r, { id: o.id, tier: o.tier });
  } else if (o.kind === 'upgrade') {
    const d = WEAPON[o.id];
    img = weaponImg(o.id, 'cimg'); name = `Mejora: ${d.name}`; desc = `Sube tu ${d.name} de ${TIER_NAMES[o.tier]} a ${TIER_NAMES[o.tier + 1]}.`; kind = 'Mejora de arma';
    body = weaponStats(r, { id: o.id, tier: o.tier + 1 });
  } else if (o.kind === 'item') {
    const d = ITEM[o.id];
    img = icon(d.icon, 'cimg'); name = d.name; desc = d.desc; kind = 'Objeto'; body = `<ul class="mods">${modList(d.mods)}</ul>`;
  } else if (o.kind === 'consumable') {
    const d = CONSUMABLES.find((x) => x.id === o.id)!;
    img = icon(d.icon, 'cimg'); name = d.name; desc = d.desc; kind = 'Consumible';
  } else {
    img = icon('egg', 'cimg'); name = 'Núcleo del Vacío'; desc = '+3 cristales permanentes para el Laboratorio.'; kind = 'Especial · mejora permanente';
  }
  const full = o.kind === 'weapon' && r.weapons.length >= CHARACTER[r.char].weaponSlots && !r.weapons.some((w) => w.id === o.id && w.tier === o.tier && w.tier < 3);
  return `<div class="offer ${o.locked ? 'locked' : ''}" style="--r:${RARITY_COLORS[rar]};--d:${i * 0.06}s">
    <button class="lockbtn" data-a="lock" data-v="${i}" aria-pressed="${!!o.locked}" title="Reservar para la siguiente tienda">${icon('lock')}</button>
    ${img}<b>${name}</b><em>${RARITY_NAMES[rar]} · ${kind}</em>
    <div class="desc">${body}<span>${desc}</span></div>
    <button class="btn small ${r.mats >= o.price && !full ? 'green' : ''}" data-a="buy" data-v="${i}" ${r.mats < o.price || full ? 'disabled' : ''}>${full ? 'Sin hueco' : `Comprar ${gemIcon()} ${o.price}`}</button>
  </div>`;
}

export function shopScreen(r: RunData, api: { next(): void; save(): void; menu(): void }, selected = -1): void {
  const s = computeStats(r);
  const w = r.weapons[selected];
  const redraw = (sel = selected) => { api.save(); shopScreen(r, api, sel); };
  const canMerge = !!w && w.tier < 3 && r.weapons.some((o, i) => i !== selected && o.id === w.id && o.tier === w.tier);
  screen('shop', `
    <header class="head"><button class="btn small" data-a="menu">Menú</button><h2>Tienda <small>antes de la ronda ${r.wave}</small></h2><div class="extra"><span class="chip big">${gemIcon()} ${r.mats}</span></div></header>
    <div class="body scroll">
      <div class="offers">${r.offers!.map((o, i) => offerCard(r, o, i)).join('')}</div>
      <div class="actions"><button class="btn blue" data-a="reroll" ${r.mats < rerollCost(r) ? 'disabled' : ''}>Renovar ${gemIcon()} ${rerollCost(r)}</button></div>
      <div class="cols">
        <section class="panel">${inventory(r, selected)}
          ${w ? `<div class="wdetail">${weaponImg(w.id, 'cimg')}<div><b>${WEAPON[w.id].name} ${TIER_NAMES[w.tier]}</b><br>${weaponStats(r, w)}</div>
            <div class="wbtns"><button class="btn small green" data-a="merge" ${canMerge ? '' : 'disabled'}>Fusionar</button><button class="btn small red" data-a="sell" ${r.weapons.length > 1 ? '' : 'disabled'}>Vender +${sellValue(r, w)}</button></div></div>` : '<p class="hint">Toca un arma para fusionarla (2 iguales) o venderla.</p>'}
        </section>
        <section class="panel"><h4>Sinergias</h4>${synergyPanel(r)}</section>
        <section class="panel"><h4>Estadísticas</h4>${statsPanel(s)}</section>
      </div>
    </div>
    <footer><button class="btn big" data-a="next">RONDA ${r.wave} ▶</button></footer>`, {
    next: () => api.next(),
    menu: () => api.menu(),
    buy: (v) => { if (buy(r, Number(v))) { sfx('buy'); redraw(-1); } else sfx('no'); },
    lock: (v) => { const o = r.offers![Number(v)]; o.locked = !o.locked; redraw(); },
    reroll: () => {
      const c = rerollCost(r);
      if (r.mats < c) return;
      r.mats -= c; r.rerolls++; rollShop(r, s.luck); redraw();
    },
    weapon: (v) => redraw(Number(v) === selected ? -1 : Number(v)),
    merge: () => { if (mergeWeapon(r, selected)) { sfx('level'); redraw(-1); } },
    sell: () => { r.mats += sellValue(r, w!); r.weapons.splice(selected, 1); sfx('gem'); redraw(-1); },
  });
}

// ------------------------------------------------------------------ pausa
export function pauseScreen(r: RunData, api: { resume(): void; settings(): void; quit(): void; abandon(): void }, tab = 'menu'): void {
  const body = tab === 'stats' ? statsPanel(computeStats(r))
    : tab === 'inv' ? inventory(r) + '<h4>Sinergias</h4>' + synergyPanel(r)
    : `<div class="vmenu">
        <button class="btn big green" data-a="resume">CONTINUAR</button>
        <button class="btn" data-a="tab" data-v="stats">Estadísticas</button>
        <button class="btn" data-a="tab" data-v="inv">Inventario</button>
        <button class="btn" data-a="settings">Configuración</button>
        <button class="btn blue" data-a="quit">Guardar y salir</button>
        <button class="btn red small" data-a="abandon">Abandonar partida</button>
        <p class="hint">«Guardar y salir» te deja retomar desde el inicio de esta ronda.</p>
      </div>`;
  screen('pause', `<div class="panel modal"><h2>PAUSA</h2><div class="scroll">${body}</div>${tab === 'menu' ? '' : '<button class="btn small" data-a="tab" data-v="menu">← Volver</button>'}</div>`, {
    resume: api.resume, settings: api.settings, quit: api.quit,
    abandon: () => { if (confirm('¿Abandonar esta partida? Contará como derrota.')) api.abandon(); },
    tab: (v) => pauseScreen(r, api, v),
  });
}

// ------------------------------------------------------------------ fin de partida
export interface EndInfo { victory: boolean; crystals: number; record: boolean; bestWave: number; unlocked: string[]; }
export function endScreen(r: RunData, info: EndInfo, api: { retry(): void; menu(): void; endless?(): void }): void {
  const c = CHARACTER[r.char];
  const ups = new Map<StatKey, number>();
  for (const u of r.upgrades) ups.set(u.stat, (ups.get(u.stat) ?? 0) + u.val);
  screen('end ' + (info.victory ? 'win' : 'lose'), `
    <div class="rays"></div>
    <div class="body scroll">
      <h2 class="big-title">${info.victory ? '¡VICTORIA!' : 'GAME OVER'}</h2>
      <div class="hero-end">${heroImg(r.char, 'big-hero')}<b>${c.name}</b></div>
      ${info.record ? '<div class="newrec">¡NUEVO RÉCORD PERSONAL!</div>' : ''}
      <div class="bigstats">
        <div><b>${r.wave}</b><span>Ronda alcanzada</span></div>
        <div><b>${clockStr(r.time)}</b><span>Tiempo</span></div>
        <div><b>${r.kills}</b><span>Enemigos</span></div>
        <div><b>${Math.round(r.damage).toLocaleString('es')}</b><span>Daño</span></div>
        <div><b>${r.level}</b><span>Nivel</span></div>
        <div><b>+${info.crystals}</b><span>Cristales</span></div>
      </div>
      <p class="rec">Récord con ${c.name}: ronda ${info.bestWave}</p>
      ${info.unlocked.map((u) => `<div class="unlock">${icon('trophy')} ${u}</div>`).join('')}
      <div class="panel">${inventory(r)}
        <h4>Mejoras de nivel</h4><ul class="mods inline">${[...ups].map(([k, v]) => `<li class="up">${fmtStat(k, v)}</li>`).join('') || '<li>Ninguna</li>'}</ul>
      </div>
    </div>
    <footer>${api.endless ? '<button class="btn green" data-a="endless">MODO INFINITO</button>' : ''}<button class="btn big" data-a="retry">REINTENTAR</button><button class="btn blue" data-a="menu">MENÚ PRINCIPAL</button></footer>`, {
    retry: api.retry, menu: api.menu, endless: () => api.endless?.(), weapon: () => {},
  });
}
