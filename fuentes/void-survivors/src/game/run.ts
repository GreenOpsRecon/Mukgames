/** Estado de una partida: estadísticas, inventario, tienda y mejoras. No depende de Phaser. */
import {
  BASE_STATS, CHARACTER, CONSUMABLES, ITEM, ITEMS, META, SYNERGIES, TIER_NAMES, UPGRADES, WEAPON, WEAPONS,
  type Synergy,
} from '../data/content';
import { save } from '../core/save';
import type { Mods, Rarity, StatKey, Stats, Tag, WeaponSlot } from '../types';

export interface RunData {
  char: string; biome: string; wave: number; level: number; xp: number; mats: number; hp: number;
  weapons: WeaponSlot[]; items: string[]; upgrades: { stat: StatKey; val: number; rarity: Rarity }[];
  consumables: string[]; kills: number; damage: number; time: number; bosses: number; golden: number; matsTotal: number;
  revived: boolean; pendingLevels: number; offers: Offer[] | null; rerolls: number; crystals: number;
  /** cristales ya cobrados (modo infinito) */
  paid: number;
}

export type Offer =
  | { kind: 'weapon'; id: string; tier: number; price: number; locked?: boolean; sold?: boolean }
  | { kind: 'upgrade'; id: string; tier: number; price: number; locked?: boolean; sold?: boolean }
  | { kind: 'item' | 'consumable' | 'core'; id: string; price: number; locked?: boolean; sold?: boolean };

export function newRun(char: string, biome: string): RunData {
  const c = CHARACTER[char];
  const r: RunData = {
    char, biome, wave: 1, level: 1, xp: 0, mats: 0, hp: 0,
    weapons: c.weapons.map((id) => ({ id, tier: 0 })), items: [], upgrades: [], consumables: [],
    kills: 0, damage: 0, time: 0, bosses: 0, golden: 0, matsTotal: 0, revived: false, pendingLevels: 0,
    offers: null, rerolls: 0, crystals: 0, paid: 0,
  };
  r.hp = computeStats(r).maxHp;
  return r;
}

function addMods(s: Stats, m: Mods, mult = 1): void {
  for (const k in m) s[k as StatKey] += m[k as StatKey]! * mult;
}

export function synergyCount(r: RunData, id: string, s?: Stats): number {
  if (id === 'multi') return s ? s.projectiles : 0;
  if (id === 'veloz') return r.items.filter((i) => (ITEM[i].mods.speed ?? 0) > 0).length + r.upgrades.filter((u) => u.stat === 'speed').length;
  return r.weapons.filter((w) => WEAPON[w.id].tags.includes(id as Tag)).length;
}

export function activeSynergies(r: RunData, s: Stats): { syn: Synergy; n: number; level: number }[] {
  return SYNERGIES.map((syn) => {
    const n = synergyCount(r, syn.id, s);
    let level = 0;
    syn.steps.forEach((st, i) => { if (n >= st.n) level = i + 1; });
    return { syn, n, level };
  }).filter((x) => x.n > 0);
}

export function computeStats(r: RunData, temp: Mods = {}): Stats {
  const s: Stats = { ...BASE_STATS };
  addMods(s, CHARACTER[r.char].mods);
  for (const m of META) s[m.stat] += (save.meta[m.id] ?? 0) * m.per;
  for (const i of r.items) addMods(s, ITEM[i].mods);
  for (const u of r.upgrades) s[u.stat] += u.val;
  s.maxHp += (r.level - 1);
  addMods(s, temp);
  // las sinergias se calculan sobre el resto (proyectiles incluidos)
  for (const { syn, level } of activeSynergies(r, s)) if (level) addMods(s, syn.steps[level - 1].mods);
  s.maxHp = Math.max(1, Math.round(s.maxHp));
  s.dodge = Math.min(60, s.dodge);
  return s;
}

export const xpNeed = (level: number) => Math.round(6 + level * 4 + level * level * 0.7);
export const waveDuration = (wave: number) => Math.min(60, 20 + (wave - 1) * 4);
export const BOSS_WAVES: Record<number, string> = { 10: 'gorrok', 15: 'trituron', 20: 'reina' };
export function bossFor(wave: number): string | null {
  if (BOSS_WAVES[wave]) return BOSS_WAVES[wave];
  if (wave > 20 && wave % 5 === 0) return ['gorrok', 'trituron', 'reina'][(wave / 5) % 3];
  return null;
}

// ------------------------------------------------------------------ azar
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function rollRarity(wave: number, luck: number): Rarity {
  const l = 1 + Math.max(-0.8, luck / 100);
  const x = Math.random();
  const leg = Math.min(0.06, Math.max(0, wave - 7) * 0.004) * l;
  const epic = Math.min(0.18, Math.max(0, wave - 3) * 0.012) * l;
  const rare = Math.min(0.34, Math.max(0, wave - 1) * 0.04 + 0.03) * l;
  const unc = Math.min(0.55, 0.2 + wave * 0.04) * l;
  if (x < leg) return 4;
  if (x < leg + epic) return 3;
  if (x < leg + epic + rare) return 2;
  if (x < leg + epic + rare + unc) return 1;
  return 0;
}

// ------------------------------------------------------------------ mejoras de nivel
export interface UpgradeChoice { stat: StatKey; name: string; val: number; rarity: Rarity; }
export function rollUpgrades(r: RunData, luck: number): UpgradeChoice[] {
  const out: UpgradeChoice[] = [];
  const used = new Set<string>();
  while (out.length < 4) {
    let rarity = rollRarity(Math.max(r.wave, Math.floor(r.level / 2)), luck);
    if (r.level % 5 === 0 && rarity < 2) rarity = 2;
    const pool = UPGRADES.filter((u) => !used.has(u.id) && rarity >= (u.minRarity ?? 0));
    const u = pick(pool);
    used.add(u.id);
    out.push({ stat: u.stat, name: u.name, val: u.values[rarity], rarity });
  }
  return out;
}

// ------------------------------------------------------------------ tienda
const inflate = (base: number, wave: number) => Math.round(base * 0.8 * (1 + (wave - 1) * 0.15 + (wave - 1) ** 2 * 0.012));
/** paga al superar una ronda */
export const waveBonus = (wave: number, harvest: number) => Math.round((10 + wave * 4) * Math.max(0.2, 1 + harvest / 100));
export const TIER_PRICE = [1, 2.1, 4, 7.5];
export const sellValue = (r: RunData, w: WeaponSlot) => Math.round(inflate(WEAPON[w.id].price * TIER_PRICE[w.tier], r.wave) * 0.35);
export const rerollCost = (r: RunData) => Math.round(1 + r.wave * 0.8 + r.rerolls * Math.max(1, r.wave * 0.55));

function rollOffer(r: RunData, luck: number): Offer {
  const x = Math.random();
  const rar = rollRarity(r.wave, luck);
  if (x < 0.36) {
    // favorece armas que ya llevas, para poder fusionarlas
    const def = r.weapons.length && Math.random() < 0.35 ? WEAPON[pick(r.weapons).id] : pick(WEAPONS);
    const tier = Math.min(3, Math.max(0, rar - 1));
    return { kind: 'weapon', id: def.id, tier, price: inflate(def.price * TIER_PRICE[tier], r.wave) };
  }
  if (x < 0.44) {
    const up = r.weapons.filter((w) => w.tier < 3);
    if (up.length) {
      const w = pick(up);
      return { kind: 'upgrade', id: w.id, tier: w.tier, price: inflate(WEAPON[w.id].price * (TIER_PRICE[w.tier + 1] - TIER_PRICE[w.tier]) * 1.05, r.wave) };
    }
  }
  if (x < 0.53) { const c = pick(CONSUMABLES); return { kind: 'consumable', id: c.id, price: inflate(c.price, r.wave) }; }
  if (x < 0.56 && r.wave >= 3) return { kind: 'core', id: 'core', price: inflate(45, r.wave) };
  const owned = (id: string) => r.items.filter((y) => y === id).length;
  const avail = ITEMS.filter((i) => owned(i.id) < (i.max ?? 6));
  let pool = avail.filter((i) => i.rarity === rar);
  if (!pool.length) pool = avail.filter((i) => i.rarity <= rar);
  const it = pick(pool);
  return { kind: 'item', id: it.id, price: inflate(it.price * (1 + owned(it.id) * 0.2), r.wave) };
}

export function rollShop(r: RunData, luck: number): void {
  const keep = (r.offers ?? []).filter((o) => o.locked && !o.sold);
  while (keep.length < 4) keep.push(rollOffer(r, luck));
  r.offers = keep;
}

export function canTakeWeapon(r: RunData, id: string, tier: number): boolean {
  return r.weapons.length < CHARACTER[r.char].weaponSlots || (tier < 3 && r.weapons.some((w) => w.id === id && w.tier === tier));
}

/** Combina dos armas iguales en una de nivel superior. */
export function mergeWeapon(r: RunData, index: number): boolean {
  const a = r.weapons[index];
  if (!a || a.tier >= 3) return false;
  const j = r.weapons.findIndex((w, i) => i !== index && w.id === a.id && w.tier === a.tier);
  if (j < 0) return false;
  a.tier++; r.weapons.splice(j, 1);
  return true;
}

export function buy(r: RunData, i: number): boolean {
  const o = r.offers?.[i];
  if (!o || o.sold || r.mats < o.price) return false;
  if (o.kind === 'weapon') {
    if (!canTakeWeapon(r, o.id, o.tier)) return false;
    if (r.weapons.length < CHARACTER[r.char].weaponSlots) r.weapons.push({ id: o.id, tier: o.tier });
    else r.weapons.find((w) => w.id === o.id && w.tier === o.tier)!.tier++;
  } else if (o.kind === 'upgrade') {
    const w = r.weapons.find((x) => x.id === o.id && x.tier === o.tier);
    if (!w) return false;
    w.tier++;
  } else if (o.kind === 'item') {
    const before = computeStats(r).maxHp;
    r.items.push(o.id);
    r.hp = Math.max(1, r.hp + computeStats(r).maxHp - before);
  } else if (o.kind === 'consumable') r.consumables.push(o.id);
  else r.crystals += 3;
  r.mats -= o.price;
  o.sold = true; o.locked = false;
  return true;
}

export const weaponLabel = (w: WeaponSlot) => `${WEAPON[w.id].name} ${TIER_NAMES[w.tier]}`;

export function effectiveRarity(o: Offer): Rarity {
  if (o.kind === 'item') return ITEM[o.id].rarity;
  if (o.kind === 'weapon') return o.tier as Rarity;
  if (o.kind === 'upgrade') return (o.tier + 1) as Rarity;
  if (o.kind === 'core') return 4;
  return 0;
}
