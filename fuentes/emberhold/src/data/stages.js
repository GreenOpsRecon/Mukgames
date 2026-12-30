import { ENEMIES, BOSS_ORDER } from './enemies.js';

export const THEMES = [
  { id: 'volcano', name: 'Paso de las Brasas' },
  { id: 'forest', name: 'Bosque Susurrante' },
  { id: 'frost', name: 'Ruinas Heladas' },
  { id: 'shadow', name: 'Yermo de Sombras' },
];
export const themeFor = (stage) => THEMES[Math.floor((stage - 1) / 5) % THEMES.length];

// Curva de dificultad: casi lineal al principio, cuadrática suave después.
export const hpMult = (s) => 1 + 0.2 * (s - 1) + 0.02 * (s - 1) ** 2;
export const dmgMult = (s) => 1 + 0.09 * (s - 1);
export const speedMult = (s) => Math.min(1.45, 1.15 + 0.012 * (s - 1));
export const goldMult = (s) => 1 + 0.045 * (s - 1);

export const CHALLENGES = [
  { id: 'arrows', name: 'Voto del arquero', desc: 'Sin magia ni habilidades.', stage: 6, unlock: 3, gems: 30, mods: { noMagic: true } },
  { id: 'swift', name: 'Marea veloz', desc: 'Los enemigos corren un 60% más.', stage: 9, unlock: 6, gems: 45, mods: { speed: 1.6 } },
  { id: 'glass', name: 'Muros de cristal', desc: 'La fortaleza solo tiene un 35% de vida.', stage: 12, unlock: 10, gems: 60, mods: { hp: 0.35 } },
  { id: 'titans', name: 'Juicio de titanes', desc: 'Cuatro jefes seguidos.', stage: 14, unlock: 15, gems: 120, mods: { bossRush: true } },
];

const rand = (a) => a[Math.floor(Math.random() * a.length)];

// Devuelve las oleadas de una fase: cada una es una lista de {id, delay}.
export function buildStage(stage, mods = {}) {
  if (mods.bossRush) return BOSS_ORDER.map((id) => [{ id, delay: 1 }]);
  const pool = Object.keys(ENEMIES).filter((k) => !ENEMIES[k].boss && ENEMIES[k].from <= stage);
  const newest = pool.filter((k) => ENEMIES[k].from === stage);
  const count = Math.min(3 + Math.floor((stage - 1) / 4), 5);
  const waves = [];
  for (let w = 0; w < count; w++) {
    let budget = Math.min(6 + stage * 1.5 + w * (1.8 + stage * 0.25), 60);
    const list = [];
    if (newest.length && w >= 1) newest.forEach((id) => { list.push(id); budget -= ENEMIES[id].cost; });
    while (budget > 0) {
      const fit = pool.filter((k) => ENEMIES[k].cost <= budget + 0.6);
      if (!fit.length) break;
      // Los básicos siguen siendo mayoría
      const id = Math.random() < 0.45 ? rand(fit.filter((k) => ENEMIES[k].cost <= 1.5).concat(fit[0])) : rand(fit);
      list.push(id); budget -= ENEMIES[id].cost;
    }
    const gap = Math.max(0.3, 1.35 - stage * 0.055);
    waves.push(list.map((id) => ({ id, delay: gap * (0.5 + Math.random()) })));
  }
  if (stage % 5 === 0) waves.push([{ id: BOSS_ORDER[(stage / 5 - 1) % 4], delay: 1.5 }]);
  return waves;
}
