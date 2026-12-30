import { save } from './save.js';

// Traduce los niveles de mejora en estadísticas de combate.
export function computeStats() {
  const L = (id) => save.lvl(id);
  const spell = (el, dmg, radius, dur, cd) => ({
    dmg: dmg * (1 + 0.25 * L(el + 'Power')),
    radius: radius * (1 + 0.1 * L(el + 'Area')),
    dur: dur + 0.45 * L(el + 'Dur'),
    cd: cd * (1 - 0.07 * L(el + 'Cd')),
  });
  return {
    bow: {
      dmg: 18 * (1 + 0.22 * L('bowDmg')),
      delay: 0.55 * Math.pow(0.935, L('bowRate')),
      speed: 950 + 90 * L('bowSpeed'),
      spread: Math.max(0, 0.03 - 0.003 * L('bowAim')),
      guide: 0.16 + 0.03 * L('bowAim'),
      crit: 0.05 + 0.025 * L('bowAim'),
      range: 930 + 90 * L('bowRange'),
      shots: 1 + L('bowMulti'),
    },
    arrows: { fire: L('arrowFire'), frost: L('arrowFrost'), pierce: L('arrowPierce'), bomb: L('arrowBomb') },
    castle: {
      hp: 500 + 120 * L('hp'), armor: 0.05 * L('armor'), regen: 0.8 * L('regen'), ward: 0.07 * L('ward'),
    },
    mana: 100 + 20 * L('mana'),
    manaRegen: 4 + 0.9 * L('manaRegen'),
    fire: spell('fire', 70, 110, 3, 7),
    ice: { ...spell('ice', 30, 125, 2.2, 10) },
    bolt: { ...spell('bolt', 60, 190, 0.6, 9), chain: 4 + L('boltArea') },
    traps: L('traps'), barrier: L('barrier'), towers: L('towers'), thorns: L('thorns'),
    skill: (id) => L(id),
    bossMana: 25,
  };
}
