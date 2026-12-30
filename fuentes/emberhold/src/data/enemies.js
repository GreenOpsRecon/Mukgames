// body: arquetipo de movimiento y caja de impacto. size: porte de la criatura. speed en px/s, rate = segundos entre ataques.
// resist: multiplicador de daño recibido por tipo (arrow, fire, ice, bolt).
export const ENEMIES = {
  goblin:   { name: 'Goblin saqueador', body: 'humanoid', hp: 30, speed: 46, dmg: 5, rate: 1.1, gold: 6, size: 0.78, cost: 1, from: 1 },
  rat:      { name: 'Rata de cripta', body: 'beast', hp: 18, speed: 82, dmg: 3, rate: 0.8, gold: 4, size: 0.62, cost: 0.7, from: 2 },
  skeleton: { name: 'Esqueleto', body: 'humanoid', hp: 42, speed: 36, dmg: 7, rate: 1.2, gold: 8, size: 0.9, cost: 1.3, from: 3, resist: { arrow: 0.85, ice: 0.7 } },
  imp:      { name: 'Diablillo', body: 'humanoid', hp: 26, speed: 92, dmg: 6, rate: 0.9, gold: 8, size: 0.66, cost: 1.1, from: 4, resist: { fire: 0.4, ice: 1.5 } },
  troll:    { name: 'Trol de ciénaga', body: 'humanoid', hp: 170, speed: 24, dmg: 16, rate: 1.8, gold: 22, size: 1.32, cost: 4, from: 4, regen: 0.012, resist: { fire: 1.35 } },
  bat:      { name: 'Vampiro alado', body: 'winged', hp: 28, speed: 70, dmg: 5, rate: 1, gold: 9, size: 0.72, cost: 1.3, from: 5, fly: 110 },
  spitter:  { name: 'Escupefuego', body: 'beast', hp: 55, speed: 32, dmg: 8, rate: 2.4, gold: 14, size: 0.95, cost: 2, from: 6, range: 400, shot: 'orb', resist: { fire: 0.4 } },
  knight:   { name: 'Caballero maldito', body: 'humanoid', hp: 130, speed: 30, dmg: 13, rate: 1.4, gold: 20, size: 1.08, cost: 3.5, from: 7, resist: { arrow: 0.55, bolt: 1.5 } },
  shade:    { name: 'Sombra errante', body: 'wraith', hp: 60, speed: 52, dmg: 9, rate: 1.2, gold: 15, size: 0.9, cost: 2, from: 8, resist: { arrow: 0.7, bolt: 1.3 } },
  shaman:   { name: 'Chamán de hueso', body: 'humanoid', hp: 75, speed: 30, dmg: 7, rate: 2.6, gold: 24, size: 0.96, cost: 3, from: 9, range: 470, shot: 'hex', heals: true },
  ogre:     { name: 'Ogro demoledor', body: 'humanoid', hp: 310, speed: 20, dmg: 28, rate: 2.2, gold: 40, size: 1.55, cost: 7, from: 11 },
  golem:    { name: 'Gólem de basalto', body: 'golem', hp: 380, speed: 18, dmg: 30, rate: 2.4, gold: 48, size: 1.4, cost: 8, from: 12, resist: { arrow: 0.65, bolt: 0.35, fire: 0.8, ice: 1.4 } },
  gargoyle: { name: 'Gárgola', body: 'winged', hp: 95, speed: 48, dmg: 12, rate: 1.5, gold: 22, size: 1.05, cost: 3, from: 13, fly: 130, resist: { arrow: 0.8, bolt: 1.4 } },
  necro:    { name: 'Nigromante', body: 'humanoid', hp: 130, speed: 22, dmg: 10, rate: 2.8, gold: 42, size: 1.05, cost: 5, from: 14, range: 560, shot: 'hex', summons: 'skeleton' },

  dragon:   { name: 'Vyrmak, el Dragón de Ceniza', body: 'dragon', boss: true, hp: 1500, speed: 26, dmg: 22, rate: 2.6, gold: 260, size: 1.6, fly: 90, range: 520, shot: 'breath', resist: { fire: 0.35, ice: 1.25 } },
  demon:    { name: 'Gorath, Coloso Infernal', body: 'humanoid', boss: true, hp: 2300, speed: 19, dmg: 45, rate: 2.2, gold: 340, size: 2.05, charges: true, resist: { fire: 0.5, ice: 1.2 } },
  shadow:   { name: 'Nyx, Señora de las Sombras', body: 'wraith', boss: true, hp: 2100, speed: 24, dmg: 26, rate: 2.4, gold: 400, size: 1.9, range: 540, shot: 'hex', summons: 'shade', teleports: true },
  behemoth: { name: 'Umbraco, la Bestia Ancestral', body: 'beast', boss: true, hp: 3200, speed: 17, dmg: 55, rate: 2.6, gold: 460, size: 2.2, regen: 0.006, summons: 'rat', resist: { ice: 0.5, bolt: 1.25 } },
};
export const BOSS_ORDER = ['dragon', 'demon', 'shadow', 'behemoth'];
