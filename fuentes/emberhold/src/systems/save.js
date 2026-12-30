import { ACHIEVEMENTS, DAILY } from '../data/achievements.js';

const KEY = 'emberhold.save.v1';
const fresh = () => ({
  gold: 0, gems: 10, bestStage: 0, bestScore: 0, bestEndless: 0, up: {}, loadout: [], arrow: 'normal',
  stats: { kills: 0, crits: 0, spells: 0, bosses: 0, perfects: 0, goldEarned: 0 },
  achievements: {}, challenges: {}, daily: { day: 0, last: '' },
  audio: { music: true, sfx: true },
});

function load() {
  const base = fresh();
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (!d || typeof d !== 'object') return base;
    for (const k of Object.keys(base)) {
      if (d[k] === undefined) continue;
      base[k] = base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) ? { ...base[k], ...d[k] } : d[k];
    }
  } catch { /* almacenamiento bloqueado o corrupto: partida nueva */ }
  return base;
}

export const save = {
  data: load(),
  write() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* sin persistencia */ } },
  reset() { const audio = this.data.audio; this.data = fresh(); this.data.audio = audio; this.write(); },
  lvl(id) { return this.data.up[id] || 0; },
  add(gold = 0, gems = 0) {
    this.data.gold += Math.round(gold); this.data.gems += Math.round(gems);
    if (gold > 0) this.data.stats.goldEarned += Math.round(gold);
  },
  statValue(k) { return this.data.stats[k] ?? this.data[k] ?? 0; },
  // Devuelve los logros recién completados y paga su premio.
  checkAchievements() {
    const got = ACHIEVEMENTS.filter((a) => !this.data.achievements[a.id] && this.statValue(a.stat) >= a.goal);
    got.forEach((a) => { this.data.achievements[a.id] = true; this.data.gems += a.gems; });
    if (got.length) this.write();
    return got;
  },
  dailyAvailable() { return this.data.daily.last !== new Date().toDateString(); },
  claimDaily() {
    if (!this.dailyAvailable()) return null;
    const r = DAILY[this.data.daily.day % DAILY.length];
    this.add(r.gold || 0, r.gems || 0);
    this.data.daily = { day: this.data.daily.day + 1, last: new Date().toDateString() };
    this.write();
    return r;
  },
};
