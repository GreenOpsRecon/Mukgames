import { ACHIEVEMENTS, CHARACTERS, META, type Achievement } from '../data/content';
import type { RunData } from '../game/run';

const KEY = 'voidsurvivors.save';
const BAK = 'voidsurvivors.backup';

export interface Settings { music: number; sfx: number; shake: boolean; numbers: boolean; fps: boolean; quality: 'auto' | 'alta' | 'baja'; }
export interface Record_ { wave: number; time: number; kills: number; damage: number; }
export interface SaveData {
  v: 1;
  crystals: number;
  meta: Record<string, number>;
  achievements: string[];
  seen: string[];
  records: Record<string, Record_>;
  totals: { bestWave: number; kills: number; bestLevel: number; bosses: number; mats: number; runs: number; wins: number; golden: number; time: number; damage: number };
  settings: Settings;
  last: { character: string; biome: string };
  run: RunData | null;
}

const fresh = (): SaveData => ({
  v: 1, crystals: 0, meta: {}, achievements: [], seen: [], records: {},
  totals: { bestWave: 0, kills: 0, bestLevel: 0, bosses: 0, mats: 0, runs: 0, wins: 0, golden: 0, time: 0, damage: 0 },
  settings: { music: 0.5, sfx: 0.7, shake: true, numbers: true, fps: false, quality: 'auto' },
  last: { character: 'zumbi', biome: 'llanura' },
  run: null,
});

function parse(raw: string | null): SaveData | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    if (!d || d.v !== 1) return null;
    const f = fresh();
    return { ...f, ...d, totals: { ...f.totals, ...d.totals }, settings: { ...f.settings, ...d.settings }, last: { ...f.last, ...d.last } };
  } catch { return null; }
}

function read(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } }

export const save: SaveData = parse(read(KEY)) ?? parse(read(BAK)) ?? fresh();

export function persist(): void {
  try {
    const prev = read(KEY);
    if (prev && parse(prev)) localStorage.setItem(BAK, prev);
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch { /* almacenamiento bloqueado: se sigue jugando sin guardar */ }
}

export function resetSave(): void {
  const settings = save.settings;
  Object.assign(save, fresh(), { settings });
  persist();
}

export function progressOf(a: Achievement): number { return Math.min(a.goal, save.totals[a.stat]); }

/** Comprueba logros y devuelve los recién conseguidos. */
export function checkAchievements(): Achievement[] {
  const got = ACHIEVEMENTS.filter((a) => !save.achievements.includes(a.id) && save.totals[a.stat] >= a.goal);
  for (const a of got) { save.achievements.push(a.id); save.crystals += a.reward; }
  if (got.length) persist();
  return got;
}

export function isUnlocked(charId: string): boolean {
  const c = CHARACTERS.find((x) => x.id === charId);
  return !!c && (!c.unlock || save.achievements.includes(c.unlock.achievement));
}

export function markSeen(id: string): void { if (!save.seen.includes(id)) save.seen.push(id); }

export function metaCost(id: string): number {
  const m = META.find((x) => x.id === id)!;
  return Math.round(m.cost * (1 + (save.meta[id] ?? 0) * 0.8));
}
export function buyMeta(id: string): boolean {
  const m = META.find((x) => x.id === id)!;
  const lv = save.meta[id] ?? 0;
  const cost = metaCost(id);
  if (lv >= m.max || save.crystals < cost) return false;
  save.crystals -= cost; save.meta[id] = lv + 1; persist();
  return true;
}
