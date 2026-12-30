// Cada entrada modifica estadísticas reales (ver systems/stats.js).
const u = (id, cat, icon, name, desc, max, cost, growth = 1.55, cur = 'gold') => ({ id, cat, icon, name, desc, max, cost, growth, cur });

export const CATEGORIES = [
  { id: 'bow', name: 'Arco' }, { id: 'castle', name: 'Castillo' }, { id: 'magic', name: 'Magia' },
  { id: 'defense', name: 'Defensas' }, { id: 'skills', name: 'Habilidades' },
];

export const UPGRADES = [
  u('bowDmg', 'bow', 'sword', 'Daño', '+22% de daño por flecha.', 25, 60, 1.35),
  u('bowRate', 'bow', 'draw', 'Velocidad de carga', 'Tensa y dispara más rápido.', 15, 80, 1.42),
  u('bowSpeed', 'bow', 'wing', 'Velocidad de flecha', 'Flechas más veloces y rectas.', 8, 70),
  u('bowAim', 'bow', 'target', 'Precisión', 'Menos dispersión, guía más larga y críticos.', 10, 90),
  u('bowRange', 'bow', 'range', 'Alcance', 'La flecha vuela más lejos antes de caer.', 6, 75),
  u('bowMulti', 'bow', 'multi', 'Disparo múltiple', 'Una flecha extra por disparo.', 4, 450, 3.1),
  u('arrowFire', 'bow', 'fire', 'Flechas ígneas', 'Nivel 1 las desbloquea. Queman al impactar.', 5, 40, 1.6, 'gem'),
  u('arrowFrost', 'bow', 'ice', 'Flechas de escarcha', 'Nivel 1 las desbloquea. Ralentizan.', 5, 40, 1.6, 'gem'),
  u('arrowPierce', 'bow', 'pierce', 'Flechas perforantes', 'Atraviesan varios enemigos.', 5, 50, 1.6, 'gem'),
  u('arrowBomb', 'bow', 'bomb', 'Flechas explosivas', 'Explotan y dañan en área.', 5, 80, 1.6, 'gem'),

  u('hp', 'castle', 'heart', 'Vida máxima', '+120 de vida de la fortaleza.', 20, 80, 1.38),
  u('armor', 'castle', 'shield', 'Resistencia', '-5% de daño de golpes.', 10, 130),
  u('regen', 'castle', 'regen', 'Regeneración', '+0,8 de vida por segundo.', 10, 140),
  u('ward', 'castle', 'rune', 'Defensa mágica', '-7% de daño de proyectiles.', 8, 120),

  ...['fire', 'ice', 'bolt'].flatMap((el) => {
    const n = { fire: 'fuego', ice: 'hielo', bolt: 'rayo' }[el];
    return [
      u(el + 'Power', 'magic', el, `Poder de ${n}`, '+25% de daño del hechizo.', 15, 90, 1.42),
      u(el + 'Area', 'magic', 'range', `Alcance de ${n}`, el === 'bolt' ? '+1 salto y más distancia.' : '+10% de radio.', 6, 120),
      u(el + 'Dur', 'magic', 'time', `Duración de ${n}`, { fire: 'Quemadura más larga.', ice: 'Congelación más larga.', bolt: 'Aturdimiento más largo.' }[el], 6, 110),
      u(el + 'Cd', 'magic', 'draw', `Recarga de ${n}`, '-7% de tiempo de recarga.', 6, 130),
    ];
  }),
  u('mana', 'magic', 'mana', 'Capacidad de maná', '+20 de maná máximo.', 12, 90, 1.42),
  u('manaRegen', 'magic', 'regen', 'Regeneración de maná', '+0,9 de maná por segundo.', 10, 110),

  u('traps', 'defense', 'trap', 'Trampas rúnicas', 'Runas en el suelo que explotan al pisarlas.', 8, 220),
  u('barrier', 'defense', 'barrier', 'Barricada', 'Empalizada que frena a los atacantes.', 8, 250),
  u('towers', 'defense', 'tower', 'Torres de cristal', 'Nivel 1 y 4 añaden una torre; el resto la potencian.', 8, 350),
  u('thorns', 'defense', 'rune', 'Aura guardiana', 'Las murallas pulsan y dañan a quien las golpea.', 8, 200),

  u('s_rain', 'skills', 'multi', 'Lluvia de flechas', 'Descarga de flechas sobre la zona apuntada.', 5, 25, 1.6, 'gem'),
  u('s_nova', 'skills', 'fire', 'Explosión de fuego', 'Onda ígnea desde la muralla.', 5, 45, 1.6, 'gem'),
  u('s_storm', 'skills', 'bolt', 'Tormenta eléctrica', 'Rayos sin descanso sobre el campo.', 5, 70, 1.6, 'gem'),
  u('s_blizzard', 'skills', 'ice', 'Tormenta de hielo', 'Ventisca que congela todo.', 5, 60, 1.6, 'gem'),
  u('s_shield', 'skills', 'shield', 'Escudo mágico', 'La fortaleza se vuelve invulnerable.', 5, 35, 1.6, 'gem'),
  u('s_heal', 'skills', 'heart', 'Regeneración', 'Repara la fortaleza.', 5, 30, 1.6, 'gem'),
];

export const price = (up, lvl) => Math.round(up.cost * Math.pow(up.growth, lvl) / 5) * 5;

export const SPELLS = {
  fire: { name: 'Fuego', icon: 'fire', mana: 30, cd: 7, color: 0xff7a1a },
  ice:  { name: 'Hielo', icon: 'ice', mana: 35, cd: 10, color: 0x6fd8ff },
  bolt: { name: 'Rayo', icon: 'bolt', mana: 40, cd: 9, color: 0xb98cff },
};
export const SKILLS = {
  s_rain: { icon: 'multi', mana: 30, cd: 22, aim: true, color: 0xffd98a },
  s_nova: { icon: 'fire', mana: 50, cd: 32, color: 0xff5a2a },
  s_storm: { icon: 'bolt', mana: 70, cd: 45, color: 0xb98cff },
  s_blizzard: { icon: 'ice', mana: 60, cd: 40, color: 0x8fe4ff },
  s_shield: { icon: 'shield', mana: 40, cd: 35, color: 0x7ad1ff },
  s_heal: { icon: 'heart', mana: 45, cd: 40, color: 0x74ff9a },
};
export const ARROWS = {
  normal: { name: 'Acero', icon: 'draw' },
  fire: { name: 'Ígnea', icon: 'fire', need: 'arrowFire' },
  frost: { name: 'Escarcha', icon: 'ice', need: 'arrowFrost' },
  pierce: { name: 'Perforante', icon: 'pierce', need: 'arrowPierce' },
  bomb: { name: 'Explosiva', icon: 'bomb', need: 'arrowBomb' },
};
