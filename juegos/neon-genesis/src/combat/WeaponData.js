// Definiciones de las seis armas originales. Todo el comportamiento está parametrizado; WeaponSystem lo interpreta.
export const WEAPONS = {
  plasma_pistol: {
    id: 'plasma_pistol', name: 'Pulse-9 · Pistola de Plasma', short: 'PULSE-9', icon: '◉', color: 0x35e8ff, kind: 'proj',
    desc: 'Pistola semiautomática de bolsas de plasma. Rápida y fiable.', damage: 13, rate: 0.17, speed: 62, life: 1.4, spread: 0.012, size: 0.13, knock: 1.5, auto: true, sfx: 'plasma', price: 0,
    mods: [{ lvl: 3, pierce: 1, text: 'Los disparos perforan 1 enemigo' }, { lvl: 5, explode: 2.0, text: 'Disparos explosivos' }],
  },
  gravity_shotgun: {
    id: 'gravity_shotgun', name: 'Grav-Cannon · Escopeta Gravitacional', short: 'GRAV-CANNON', icon: '✺', color: 0xb27bff, kind: 'shotgun',
    desc: 'Dispara una ráfaga que arrastra a los enemigos hacia el punto de impacto.', damage: 7, rate: 0.82, pellets: 9, spread: 0.11, range: 17, knock: 3, pull: 9, sfx: 'shotgun', price: 0,
    mods: [{ lvl: 3, pellets: 13, text: '+4 perdigones' }, { lvl: 5, well: 3.5, text: 'Crea un pozo gravitatorio al impactar' }],
  },
  particle_rifle: {
    id: 'particle_rifle', name: 'Lance-X · Rifle de Partículas', short: 'LANCE-X', icon: '⟁', color: 0xffe866, kind: 'beam',
    desc: 'Rayo de largo alcance. Mantén para cargar: más daño y perfora más.', damage: 30, rate: 0.5, range: 140, pierce: 1, chargeTime: 0.9, chargeMul: 2.4, knock: 3, sfx: 'rifle', price: 260,
    mods: [{ lvl: 3, pierce: 3, text: 'Perfora +2 enemigos' }, { lvl: 5, chain: 3, text: 'El rayo salta entre enemigos' }],
  },
  drone_launcher: {
    id: 'drone_launcher', name: 'Swarm-4 · Lanzador de Drones', short: 'SWARM-4', icon: '✦', color: 0x6bff9e, kind: 'drones',
    desc: 'Lanza microdrones rastreadores que explotan al contacto.', damage: 20, rate: 1.1, drones: 2, speed: 17, homing: 4.5, explode: 2.6, life: 3, knock: 5, sfx: 'launch', price: 420,
    mods: [{ lvl: 3, drones: 4, text: '4 drones por salva' }, { lvl: 5, explode: 3.8, text: 'Explosiones más grandes' }],
  },
  wormhole_cannon: {
    id: 'wormhole_cannon', name: 'Event-Horizon · Cañón de Agujeros de Gusano', short: 'EVENT-H', icon: '◍', color: 0xc04bff, kind: 'wormhole',
    desc: 'Abre un agujero de gusano que absorbe enemigos y colapsa con enorme daño.', damage: 70, rate: 4.2, speed: 26, life: 1.3, radius: 6.5, dur: 2.8, knock: 6, sfx: 'wormhole', price: 700,
    mods: [{ lvl: 3, radius: 8.5, text: 'Radio de absorción +30%' }, { lvl: 5, double: true, text: 'Colapso doble' }],
  },
  energy_sword: {
    id: 'energy_sword', name: 'Katana-Λ · Espada de Energía', short: 'KATANA-Λ', icon: '⚔', color: 0xff7bd0, kind: 'melee',
    desc: 'Combo de tres cortes. El tercero es el más fuerte.', damage: 24, rate: 0.36, range: 3.4, arc: 150, knock: 5, sfx: 'sword', price: 0,
    mods: [{ lvl: 3, wave: true, text: 'El 3er corte lanza una onda' }, { lvl: 5, range: 4.6, arc: 220, text: 'Corte envolvente' }],
  },
};
export const WEAPON_ORDER = ['plasma_pistol', 'gravity_shotgun', 'particle_rifle', 'drone_launcher', 'wormhole_cannon', 'energy_sword'];
export const MAX_WEAPON_LEVEL = 5;
export const upgradeCost = (lv) => 120 * lv;
/** Estadísticas efectivas según nivel (mods acumulativos). */
export function weaponStats(id, level) {
  const w = WEAPONS[id]; const s = { ...w };
  const k = level - 1; s.damage = w.damage * (1 + 0.14 * k); s.rate = w.rate * (1 - 0.045 * k);
  for (const m of w.mods) if (level >= m.lvl) Object.assign(s, m);
  return s;
}
