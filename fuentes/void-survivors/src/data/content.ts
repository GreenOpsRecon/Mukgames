import type { EnemyDef, Mods, Rarity, StatKey, Stats, Tag, WeaponDef } from '../types';

export const RARITY_NAMES = ['Común', 'Poco común', 'Rara', 'Épica', 'Legendaria'];
export const RARITY_COLORS = ['#b9c2d6', '#5fe08a', '#4cc3ff', '#c77dff', '#ffb52e'];
export const TIER_NAMES = ['I', 'II', 'III', 'IV'];

// ------------------------------------------------------------------ estadísticas
export const STAT_INFO: Record<StatKey, { name: string; icon: string; pct?: boolean; help: string }> = {
  maxHp: { name: 'Vida máxima', icon: 'heart', help: 'Puntos de vida totales.' },
  regen: { name: 'Regeneración', icon: 'regen', help: 'Vida recuperada cada 10 s.' },
  lifesteal: { name: 'Robo de vida', icon: 'fang', pct: true, help: 'Probabilidad de curar 1 al golpear.' },
  damage: { name: 'Daño', icon: 'fist', pct: true, help: 'Aumenta todo el daño.' },
  elemental: { name: 'Daño elemental', icon: 'flame', pct: true, help: 'Extra para fuego, electricidad y energía.' },
  atkSpeed: { name: 'Vel. de ataque', icon: 'clock', pct: true, help: 'Las armas atacan más a menudo.' },
  crit: { name: 'Crítico', icon: 'target', pct: true, help: 'Probabilidad de golpe crítico.' },
  critDmg: { name: 'Daño crítico', icon: 'burst', pct: true, help: 'Daño extra de los críticos.' },
  range: { name: 'Alcance', icon: 'range', pct: true, help: 'Distancia de ataque.' },
  projSpeed: { name: 'Vel. de proyectil', icon: 'arrow', pct: true, help: 'Proyectiles más veloces.' },
  projectiles: { name: 'Proyectiles extra', icon: 'multi', help: 'Disparos adicionales por ataque.' },
  speed: { name: 'Velocidad', icon: 'boot', pct: true, help: 'Velocidad de movimiento.' },
  dodge: { name: 'Esquiva', icon: 'wind', pct: true, help: 'Probabilidad de evitar un golpe (máx. 60%).' },
  armor: { name: 'Armadura', icon: 'shield', help: 'Reduce el daño recibido.' },
  luck: { name: 'Suerte', icon: 'clover', help: 'Mejores rarezas y más botín.' },
  pickup: { name: 'Recogida', icon: 'magnet', pct: true, help: 'Radio de atracción de materiales.' },
  harvest: { name: 'Materiales', icon: 'gem', pct: true, help: 'Materiales obtenidos.' },
  xpGain: { name: 'Experiencia', icon: 'star', pct: true, help: 'Experiencia obtenida.' },
};

export const BASE_STATS: Stats = {
  maxHp: 30, regen: 0, speed: 0, damage: 0, atkSpeed: 0, range: 0, crit: 3, critDmg: 50,
  dodge: 0, armor: 0, luck: 0, pickup: 0, projSpeed: 0, elemental: 0, projectiles: 0,
  harvest: 0, lifesteal: 0, xpGain: 0,
};

export function fmtStat(k: StatKey, v: number): string {
  return `${v > 0 ? '+' : ''}${Math.round(v * 10) / 10}${STAT_INFO[k].pct ? '%' : ''} ${STAT_INFO[k].name}`;
}

// ------------------------------------------------------------------ armas
const W = (d: WeaponDef) => d;
export const WEAPONS: WeaponDef[] = [
  W({ id: 'pistola', name: 'Zumbadora', desc: 'Pistola láser rápida y fiable.', kind: 'bullet', tags: ['balistica', 'energia'], dmg: 9, cd: 0.6, range: 390, crit: 4, knock: 90, count: 1, pspeed: 760, price: 20, color: 0xff5d7a, sfx: 'laser' }),
  W({ id: 'trabuco', name: 'Trabuco Chatarra', desc: 'Escupe tornillos en abanico.', kind: 'pellets', tags: ['balistica'], dmg: 4, cd: 1.15, range: 300, crit: 2, knock: 160, count: 5, pspeed: 680, price: 24, color: 0xffd23f, sfx: 'shotgun' }),
  W({ id: 'plasma', name: 'Burbujeador', desc: 'Bolas de plasma que estallan.', kind: 'plasma', tags: ['energia', 'explosiva'], dmg: 12, cd: 1.25, range: 360, crit: 2, knock: 80, count: 1, pspeed: 430, price: 30, color: 0x5cff8d, sfx: 'plasma' }),
  W({ id: 'canon', name: 'Cañón Solar', desc: 'Un orbe enorme que atraviesa todo.', kind: 'cannon', tags: ['energia'], dmg: 26, cd: 2.3, range: 420, crit: 3, knock: 240, count: 1, pspeed: 340, price: 42, color: 0xffb52e, sfx: 'cannon' }),
  W({ id: 'cohete', name: 'Petardo X', desc: 'Cohetes teledirigidos explosivos.', kind: 'rocket', tags: ['explosiva', 'mecanica'], dmg: 24, cd: 2.1, range: 460, crit: 2, knock: 220, count: 1, pspeed: 380, price: 40, color: 0xff7a2f, sfx: 'rocket' }),
  W({ id: 'ballesta', name: 'Ballesta Cuántica', desc: 'Virotes precisos que perforan.', kind: 'bolt', tags: ['precision', 'energia'], dmg: 18, cd: 1.35, range: 520, crit: 18, knock: 120, count: 1, pspeed: 950, price: 32, color: 0x7df9ff, sfx: 'bolt' }),
  W({ id: 'orbe', name: 'Orbe Tesla', desc: 'Esfera lenta que electrocuta al pasar.', kind: 'orb', tags: ['electrica'], dmg: 6, cd: 2.0, range: 340, crit: 2, knock: 20, count: 1, pspeed: 170, price: 34, color: 0x6fb7ff, sfx: 'zap' }),
  W({ id: 'espada', name: 'Sable Lumen', desc: 'Tajo en arco a corta distancia.', kind: 'sword', tags: ['melee', 'energia'], dmg: 15, cd: 0.95, range: 150, crit: 8, knock: 200, count: 1, pspeed: 0, price: 24, color: 0x8affff, sfx: 'swish' }),
  W({ id: 'sierra', name: 'Sierra Orbital', desc: 'Gira a tu alrededor sin parar.', kind: 'saw', tags: ['melee', 'mecanica'], dmg: 9, cd: 0.4, range: 120, crit: 3, knock: 110, count: 1, pspeed: 0, price: 28, color: 0xffe066, sfx: 'saw' }),
  W({ id: 'cuchillas', name: 'Plumas de Acero', desc: 'Cuchillas flotantes que se lanzan.', kind: 'blades', tags: ['melee', 'precision'], dmg: 9, cd: 0.8, range: 230, crit: 12, knock: 60, count: 1, pspeed: 0, price: 26, color: 0xd9e6ff, sfx: 'swish' }),
  W({ id: 'martillo', name: 'Martillo Pistón', desc: 'Golpe de área que aturde.', kind: 'hammer', tags: ['melee', 'mecanica'], dmg: 30, cd: 1.9, range: 170, crit: 4, knock: 420, count: 1, pspeed: 0, price: 36, color: 0xc9a2ff, sfx: 'hammer' }),
  W({ id: 'dron', name: 'Abejorro MK', desc: 'Dron que persigue y ametralla.', kind: 'drone', tags: ['mecanica', 'balistica'], dmg: 7, cd: 0.5, range: 420, crit: 3, knock: 30, count: 1, pspeed: 700, price: 32, color: 0xffe14d, sfx: 'pew' }),
  W({ id: 'rayo', name: 'Vara Tormenta', desc: 'Rayo que salta entre enemigos.', kind: 'lightning', tags: ['electrica'], dmg: 11, cd: 1.1, range: 320, crit: 5, knock: 30, count: 3, pspeed: 0, price: 34, color: 0x9be7ff, sfx: 'zap' }),
  W({ id: 'llamas', name: 'Aliento de Forja', desc: 'Lanzallamas que quema.', kind: 'flame', tags: ['fuego'], dmg: 3.2, cd: 0.16, range: 190, crit: 0, knock: 10, count: 1, pspeed: 420, price: 30, color: 0xff8a2a, sfx: 'flame' }),
  W({ id: 'minas', name: 'Sembraminas', desc: 'Deja minas que explotan al pisarlas.', kind: 'mine', tags: ['explosiva', 'mecanica'], dmg: 30, cd: 2.2, range: 400, crit: 2, knock: 260, count: 1, pspeed: 0, price: 28, color: 0xff4d4d, sfx: 'click' }),
  W({ id: 'torreta', name: 'Centinela', desc: 'Planta torretas temporales.', kind: 'turret', tags: ['mecanica', 'balistica'], dmg: 8, cd: 6.5, range: 420, crit: 3, knock: 60, count: 1, pspeed: 720, price: 38, color: 0x8ad1ff, sfx: 'click' }),
  W({ id: 'rail', name: 'Aguja Riel', desc: 'Rayo instantáneo que perfora en línea.', kind: 'rail', tags: ['precision', 'electrica'], dmg: 28, cd: 2.0, range: 560, crit: 10, knock: 160, count: 1, pspeed: 0, price: 42, color: 0xff6bf2, sfx: 'rail' }),
  W({ id: 'disco', name: 'Disco Rebotín', desc: 'Disco que rebota de enemigo en enemigo.', kind: 'bouncer', tags: ['precision', 'mecanica'], dmg: 11, cd: 1.2, range: 400, crit: 6, knock: 90, count: 1, pspeed: 560, price: 30, color: 0x57f2c2, sfx: 'disc' }),
];
export const WEAPON = Object.fromEntries(WEAPONS.map((w) => [w.id, w])) as Record<string, WeaponDef>;

export const TIER_DMG = [1, 1.55, 2.3, 3.4];
export const TIER_CD = [1, 0.92, 0.84, 0.74];

// ------------------------------------------------------------------ sinergias
export interface Synergy { id: string; name: string; icon: string; steps: { n: number; mods: Mods }[]; unit: string; }
export const TAG_NAMES: Record<Tag, string> = {
  balistica: 'Balística', electrica: 'Eléctrica', fuego: 'Fuego', energia: 'Energía',
  melee: 'Cuerpo a cuerpo', explosiva: 'Explosiva', mecanica: 'Mecánica', precision: 'Precisión',
};
export const SYNERGIES: Synergy[] = [
  { id: 'balistica', name: 'Pólvora', icon: 'bullet', unit: 'armas balísticas', steps: [{ n: 2, mods: { damage: 10 } }, { n: 4, mods: { damage: 22 } }, { n: 6, mods: { damage: 40 } }] },
  { id: 'electrica', name: 'Alta tensión', icon: 'bolt', unit: 'armas eléctricas', steps: [{ n: 2, mods: { elemental: 20 } }, { n: 4, mods: { elemental: 45 } }, { n: 6, mods: { elemental: 80 } }] },
  { id: 'fuego', name: 'Incendio', icon: 'flame', unit: 'armas de fuego', steps: [{ n: 2, mods: { elemental: 15, damage: 5 } }, { n: 4, mods: { elemental: 35, damage: 10 } }, { n: 6, mods: { elemental: 60, damage: 20 } }] },
  { id: 'energia', name: 'Núcleo estelar', icon: 'star', unit: 'armas de energía', steps: [{ n: 2, mods: { range: 10, projSpeed: 15 } }, { n: 4, mods: { range: 20, projSpeed: 30, elemental: 15 } }, { n: 6, mods: { range: 30, elemental: 35 } }] },
  { id: 'melee', name: 'Muro de acero', icon: 'shield', unit: 'armas cuerpo a cuerpo', steps: [{ n: 2, mods: { armor: 2 } }, { n: 4, mods: { armor: 5, maxHp: 8 } }, { n: 6, mods: { armor: 9, maxHp: 18 } }] },
  { id: 'explosiva', name: 'Demolición', icon: 'burst', unit: 'armas explosivas', steps: [{ n: 2, mods: { damage: 8 } }, { n: 4, mods: { damage: 16, range: 10 } }, { n: 6, mods: { damage: 30, range: 20 } }] },
  { id: 'mecanica', name: 'Taller', icon: 'gear', unit: 'armas mecánicas', steps: [{ n: 2, mods: { atkSpeed: 8 } }, { n: 4, mods: { atkSpeed: 18 } }, { n: 6, mods: { atkSpeed: 32 } }] },
  { id: 'precision', name: 'Ojo de halcón', icon: 'target', unit: 'armas de precisión', steps: [{ n: 2, mods: { crit: 8 } }, { n: 4, mods: { crit: 16, critDmg: 20 } }, { n: 6, mods: { crit: 28, critDmg: 45 } }] },
  { id: 'multi', name: 'Lluvia', icon: 'multi', unit: 'proyectiles extra', steps: [{ n: 2, mods: { atkSpeed: 10 } }, { n: 4, mods: { atkSpeed: 22 } }] },
  { id: 'veloz', name: 'Estampida', icon: 'boot', unit: 'objetos de velocidad', steps: [{ n: 2, mods: { speed: 8 } }, { n: 4, mods: { speed: 15, dodge: 8 } }] },
];

// ------------------------------------------------------------------ objetos pasivos
export interface ItemDef { id: string; name: string; icon: string; rarity: Rarity; price: number; mods: Mods; desc: string; max?: number; }
const I = (id: string, name: string, icon: string, rarity: Rarity, price: number, mods: Mods, desc: string, max?: number): ItemDef => ({ id, name, icon, rarity, price, mods, desc, max });
export const ITEMS: ItemDef[] = [
  I('galleta', 'Galleta Orbital', 'cookie', 0, 15, { maxHp: 5 }, 'Cruje en gravedad cero.'),
  I('tirita', 'Tirita Viva', 'bandage', 0, 16, { regen: 2 }, 'Se pega sola. No preguntes.'),
  I('muelle', 'Zapatos Muelle', 'boot', 0, 18, { speed: 7 }, '¡Boing, boing!'),
  I('lupa', 'Lupa Torcida', 'target', 0, 18, { crit: 5, range: -3 }, 'Ves los puntos débiles.'),
  I('pesa', 'Pesa de Neutrones', 'fist', 0, 20, { damage: 9, speed: -3 }, 'Pesa como una luna pequeña.'),
  I('cafe', 'Café Cósmico', 'mug', 0, 20, { atkSpeed: 8, maxHp: -2 }, 'Quince tazas. Ni una menos.'),
  I('catalejo', 'Catalejo', 'range', 0, 16, { range: 12 }, 'Para mirar problemas de lejos.'),
  I('iman', 'Imán Goloso', 'magnet', 0, 15, { pickup: 35 }, 'Atrae todo lo verde.'),
  I('casco', 'Cazo Casco', 'shield', 0, 20, { armor: 2, speed: -2 }, 'Antes servía para sopa.'),
  I('pluma', 'Pluma Huidiza', 'wind', 0, 19, { dodge: 6 }, 'Cosquillas al destino.'),
  I('trebol', 'Trébol de Cinco', 'clover', 0, 17, { luck: 12 }, 'Uno más que los demás.'),
  I('hucha', 'Cerdito Voraz', 'gem', 1, 32, { harvest: 15, damage: -2 }, 'Se traga las monedas primero.'),
  I('libro', 'Manual Ilegible', 'book', 1, 30, { xpGain: 18 }, 'Aprendes por ósmosis.'),
  I('propulsor', 'Propulsor de Bolsillo', 'boot', 1, 34, { speed: 10, dodge: 4 }, 'Sale humo rosa.'),
  I('nitro', 'Nitro de Grillo', 'boot', 1, 36, { speed: 8, atkSpeed: 8, armor: -1 }, 'Salta antes de pensar.'),
  I('diente', 'Colmillo Sediento', 'fang', 1, 38, { lifesteal: 4, maxHp: -2 }, 'Tiene hambre constante.'),
  I('guante', 'Guante Turbo', 'fist', 1, 36, { damage: 10, atkSpeed: 6 }, 'Aplaude muy fuerte.'),
  I('pila', 'Pila Rabiosa', 'bolt', 1, 34, { elemental: 22, armor: -1 }, 'No la chupes.'),
  I('antena', 'Antena Parabólica', 'arrow', 1, 30, { projSpeed: 25, range: 10 }, 'Capta 300 canales.'),
  I('caparazon', 'Caparazón Prestado', 'shield', 1, 40, { armor: 3, maxHp: 4 }, 'El dueño no lo echa de menos.'),
  I('corazon', 'Corazón de Repuesto', 'heart', 1, 36, { maxHp: 12, regen: 1 }, 'Late en fa sostenido.'),
  I('mira', 'Mira Holográfica', 'target', 2, 55, { crit: 10, critDmg: 25 }, 'Apunta por ti. Casi.'),
  I('reactor', 'Reactor de Juguete', 'flame', 2, 60, { elemental: 25, damage: 10, maxHp: -3 }, 'No recomendado a menores.'),
  I('metronomo', 'Metrónomo Frenético', 'clock', 2, 58, { atkSpeed: 18, range: -5 }, 'Tic-tic-tic-tic.'),
  I('mitosis', 'Gota de Mitosis', 'multi', 3, 92, { projectiles: 1, damage: -10 }, 'Todo sale por duplicado.', 3),
  I('nido', 'Nido de Nanobots', 'regen', 2, 62, { regen: 5, lifesteal: 2 }, 'Zumban mientras cosen.'),
  I('capa', 'Capa de Vacío', 'wind', 3, 88, { dodge: 14, speed: 6, maxHp: -4 }, 'A ratos no estás.'),
  I('yunque', 'Yunque Flotante', 'fist', 3, 95, { damage: 28, armor: 2, atkSpeed: -5 }, 'Cae hacia arriba.'),
  I('dado', 'Dado Imposible', 'clover', 3, 80, { luck: 35, crit: 5 }, 'Saca un siete.'),
  I('corona', 'Corona del Vacío', 'crown', 4, 160, { damage: 25, atkSpeed: 15, crit: 8, speed: 6 }, 'Te queda grande. Aún.', 1),
  I('gemelo', 'Gemelo Cuántico', 'multi', 4, 175, { projectiles: 2, atkSpeed: -8, damage: -8 }, 'Tu otro yo también dispara.', 1),
  I('fenix', 'Huevo Fénix', 'egg', 4, 150, { maxHp: 15, regen: 4, armor: 3 }, 'Revives una vez por partida.', 1),
];
export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i])) as Record<string, ItemDef>;

// consumibles: efecto durante la siguiente ronda
export interface Consumable { id: string; name: string; icon: string; price: number; desc: string; mods: Mods; shield?: number; }
export const CONSUMABLES: Consumable[] = [
  { id: 'batido', name: 'Batido Turbo', icon: 'mug', price: 12, desc: '+30% velocidad y +15% vel. de ataque durante la próxima ronda.', mods: { speed: 30, atkSpeed: 15 } },
  { id: 'escudo', name: 'Burbuja Escudo', icon: 'shield', price: 16, desc: 'Absorbe 3 golpes en la próxima ronda.', mods: {}, shield: 3 },
  { id: 'picante', name: 'Guindilla Nova', icon: 'flame', price: 14, desc: '+35% daño durante la próxima ronda.', mods: { damage: 35 } },
  { id: 'imanazo', name: 'Megaimán', icon: 'magnet', price: 9, desc: '+300% recogida durante la próxima ronda.', mods: { pickup: 300 } },
];

// ------------------------------------------------------------------ mejoras de nivel
export interface UpgradeDef { id: string; stat: StatKey; name: string; values: number[]; minRarity?: Rarity; }
const U = (stat: StatKey, name: string, values: number[], minRarity: Rarity = 0): UpgradeDef => ({ id: stat, stat, name, values, minRarity });
export const UPGRADES: UpgradeDef[] = [
  U('damage', 'Músculo estelar', [6, 10, 14, 20, 28]),
  U('atkSpeed', 'Gatillo nervioso', [4, 6, 9, 13, 18]),
  U('speed', 'Patas ligeras', [4, 6, 8, 11, 15]),
  U('maxHp', 'Más relleno', [4, 7, 10, 15, 22]),
  U('crit', 'Ojo fino', [3, 5, 7, 10, 14]),
  U('critDmg', 'Mala idea', [10, 15, 22, 30, 45]),
  U('range', 'Brazos largos', [6, 10, 14, 20, 28]),
  U('dodge', 'Cintura loca', [3, 5, 7, 10, 13]),
  U('armor', 'Piel dura', [1, 2, 3, 4, 6]),
  U('regen', 'Costra rápida', [1, 2, 3, 5, 7]),
  U('lifesteal', 'Sorbito', [2, 3, 4, 5, 7]),
  U('elemental', 'Chispa interior', [8, 15, 20, 28, 40]),
  U('harvest', 'Bolsillos hondos', [6, 10, 14, 20, 28]),
  U('pickup', 'Pegajoso', [15, 25, 35, 50, 75]),
  U('luck', 'Buena estrella', [6, 10, 15, 22, 32]),
  U('projSpeed', 'Soplido', [8, 14, 20, 28, 40]),
  U('xpGain', 'Curiosidad', [6, 9, 13, 18, 25]),
  U('projectiles', 'Disparo doble', [1, 1, 1, 1, 1], 3),
];

// ------------------------------------------------------------------ personajes
export type AbilityId = 'phase' | 'barrier' | 'roots' | 'devour' | 'airstrike' | 'storm' | 'overclock';
export interface CharacterDef {
  id: string; name: string; title: string; desc: string; color: number;
  mods: Mods; pros: string[]; cons: string[];
  weapons: string[]; weaponSlots: number;
  ability: { id: AbilityId; name: string; desc: string; cd: number };
  unlock?: { achievement: string };
}
export const CHARACTERS: CharacterDef[] = [
  { id: 'zumbi', name: 'Zumbi', title: 'El alienígena optimista', color: 0xffd23f, desc: 'Perdió su platillo, no las ganas.', mods: { luck: 10, pickup: 15 }, pros: ['+10 Suerte', '+15% Recogida'], cons: ['Ningún don especial para pelear'], weapons: ['pistola'], weaponSlots: 6, ability: { id: 'phase', name: 'Salto de fase', desc: 'Te lanzas hacia delante, invulnerable, dañando lo que cruzas.', cd: 7 } },
  { id: 'tuerca', name: 'Tuerca', title: 'Robot de combate de bolsillo', color: 0x7fd1ff, desc: 'Fabricado con una tostadora militar.', mods: { armor: 4, maxHp: 8, speed: -12, dodge: -5 }, pros: ['+4 Armadura', '+8 Vida'], cons: ['-12% Velocidad', '-5% Esquiva'], weapons: ['sierra', 'pistola'], weaponSlots: 6, ability: { id: 'barrier', name: 'Campo de fuerza', desc: 'Invulnerable 2,5 s y empuja a los enemigos.', cd: 14 } },
  { id: 'brote', name: 'Brote', title: 'Vegetal mutante', color: 0x6fdd5c, desc: 'Lo regaron con refresco radiactivo.', mods: { regen: 4, lifesteal: 3, damage: -8 }, pros: ['+4 Regeneración', '+3% Robo de vida'], cons: ['-8% Daño'], weapons: ['plasma'], weaponSlots: 6, ability: { id: 'roots', name: 'Raíces', desc: 'Inmoviliza y daña a los enemigos cercanos; te cura.', cd: 15 }, unlock: { achievement: 'wave5' } },
  { id: 'gruno', name: 'Gruño', title: 'Monstruo morado tragón', color: 0xa066ff, desc: 'Muerde primero, saluda después.', mods: { maxHp: 14, damage: 10, range: -20, atkSpeed: -5 }, pros: ['+14 Vida', '+10% Daño'], cons: ['-20% Alcance', '-5% Vel. ataque'], weapons: ['espada', 'martillo'], weaponSlots: 6, ability: { id: 'devour', name: 'Atracón', desc: 'Devora a los enemigos pequeños cercanos y se cura.', cd: 13 }, unlock: { achievement: 'kills500' } },
  { id: 'nova', name: 'Nova', title: 'Exploradora espacial', color: 0xff8a5c, desc: 'Cartógrafa de sitios a los que nadie quiere ir.', mods: { range: 20, crit: 10, critDmg: 30, maxHp: -6 }, pros: ['+10% Crítico', '+30% Daño crítico', '+20% Alcance'], cons: ['-6 Vida'], weapons: ['ballesta'], weaponSlots: 6, ability: { id: 'airstrike', name: 'Bombardeo', desc: 'Marca a los enemigos y los bombardea desde órbita.', cd: 16 }, unlock: { achievement: 'level12' } },
  { id: 'chispa', name: 'Chispa', title: 'Ser de energía', color: 0x58f0ff, desc: 'Una tormenta con sentimientos.', mods: { speed: 18, elemental: 25, maxHp: -10, dodge: 8 }, pros: ['+18% Velocidad', '+25% Elemental', '+8% Esquiva'], cons: ['-10 Vida'], weapons: ['rayo', 'orbe'], weaponSlots: 6, ability: { id: 'storm', name: 'Descarga total', desc: 'Electrocuta a todos los enemigos en pantalla.', cd: 18 }, unlock: { achievement: 'boss1' } },
  { id: 'engra', name: 'Engra', title: 'Criatura de relojería', color: 0xe8a14a, desc: 'Cada ronda se da cuerda y mejora un arma.', mods: { harvest: 20, atkSpeed: -8, damage: -5 }, pros: ['+20% Materiales', 'Mejora un arma cada 3 rondas'], cons: ['-8% Vel. ataque', '-5% Daño'], weapons: ['dron', 'torreta'], weaponSlots: 6, ability: { id: 'overclock', name: 'Sobrecarga', desc: 'Duplica la velocidad de ataque durante 5 s.', cd: 18 }, unlock: { achievement: 'mats2000' } },
];
export const CHARACTER = Object.fromEntries(CHARACTERS.map((c) => [c.id, c])) as Record<string, CharacterDef>;

// ------------------------------------------------------------------ enemigos
export const ENEMIES: EnemyDef[] = [
  { id: 'blorp', name: 'Blorp', desc: 'Bicho morado y testarudo.', hp: 9, speed: 90, dmg: 3, radius: 20, behavior: 'chase', mats: 1, color: 0x9b5cf6, from: 1, weight: 10 },
  { id: 'gelo', name: 'Gelatón', desc: 'Al reventar se parte en dos.', hp: 26, speed: 70, dmg: 4, radius: 23, behavior: 'splitter', mats: 2, color: 0x4fe3c1, from: 2, weight: 4 },
  { id: 'gelin', name: 'Gelín', desc: 'La mitad de un Gelatón, el doble de rabia.', hp: 8, speed: 130, dmg: 2, radius: 13, behavior: 'chase', mats: 0, color: 0x4fe3c1 },
  { id: 'zip', name: 'Zip', desc: 'Alienígena diminuto que embiste.', hp: 9, speed: 150, dmg: 3, radius: 15, behavior: 'dash', mats: 1, color: 0xff6b8b, from: 3, weight: 4 },
  { id: 'mutante', name: 'Trípode', desc: 'Tres ojos, ningún plan.', hp: 24, speed: 105, dmg: 4, radius: 21, behavior: 'zigzag', mats: 2, color: 0xb6e34a, from: 4, weight: 4 },
  { id: 'bum', name: 'Petardín', desc: 'Corre hacia ti y explota.', hp: 16, speed: 135, dmg: 9, radius: 19, behavior: 'bomber', mats: 2, color: 0xff4b3a, from: 5, weight: 2.5 },
  { id: 'escupe', name: 'Escupidor', desc: 'Dispara desde lejos.', hp: 22, speed: 72, dmg: 4, radius: 21, behavior: 'shooter', mats: 3, color: 0xff9a3c, from: 6, weight: 3 },
  { id: 'coraza', name: 'Caparazón', desc: 'Su armadura resta daño.', hp: 46, speed: 66, dmg: 5, radius: 24, behavior: 'chase', armor: 4, mats: 3, color: 0x8ea2c8, from: 7, weight: 2.5 },
  { id: 'mole', name: 'Molondro', desc: 'Gigante lento y resistente.', hp: 120, speed: 52, dmg: 8, radius: 38, behavior: 'tank', mats: 6, color: 0x7a4bd1, from: 8, weight: 1.2 },
  { id: 'toro', name: 'Cornudo', desc: 'Toma carrerilla y arrolla.', hp: 52, speed: 70, dmg: 8, radius: 26, behavior: 'charger', mats: 4, color: 0xd9455f, from: 9, weight: 1.8 },
  { id: 'nido', name: 'Matriarca', desc: 'Incuba crías sin descanso.', hp: 70, speed: 45, dmg: 4, radius: 30, behavior: 'summoner', mats: 6, color: 0xe86bd8, from: 11, weight: 1 },
  { id: 'dorado', name: 'Áureo', desc: 'Raro. Huye con los bolsillos llenos.', hp: 60, speed: 150, dmg: 0, radius: 20, behavior: 'flee', mats: 25, color: 0xffcf33 },
  // exclusivos de bioma
  { id: 'cardo', name: 'Cardo Rodante', desc: 'Llanura: rueda en espiral.', hp: 20, speed: 118, dmg: 4, radius: 20, behavior: 'spinner', mats: 2, color: 0xb78a4a, from: 2, weight: 3 },
  { id: 'seta', name: 'Esporín', desc: 'Bosque: deja nubes venenosas al morir.', hp: 28, speed: 66, dmg: 4, radius: 22, behavior: 'cloud', mats: 3, color: 0xff5c7a, from: 2, weight: 3 },
  { id: 'ojo', name: 'Vigía', desc: 'Laboratorio: orbita y dispara.', hp: 22, speed: 100, dmg: 4, radius: 19, behavior: 'orbit', fly: true, mats: 3, color: 0xdfe9ff, from: 2, weight: 3 },
  { id: 'escorpion', name: 'Radiacrán', desc: 'Desierto: aguijonazos en anillo.', hp: 34, speed: 80, dmg: 4, radius: 24, behavior: 'ringer', mats: 3, color: 0xe0a32e, from: 2, weight: 2.5 },
  { id: 'brasa', name: 'Brasita', desc: 'Volcán: deja un rastro ardiente.', hp: 20, speed: 112, dmg: 4, radius: 18, behavior: 'trail', mats: 2, color: 0xff7a1f, from: 2, weight: 3 },
  { id: 'espectro', name: 'Susurro', desc: 'Oscuridad: se teletransporta.', hp: 30, speed: 88, dmg: 5, radius: 20, behavior: 'blink', fly: true, mats: 3, color: 0x6a5cff, from: 2, weight: 3 },
  // jefes
  { id: 'gorrok', name: 'GORROK, el Devorapraderas', desc: 'Bestia gigante: embiste y sacude la tierra.', hp: 4500, speed: 78, dmg: 10, radius: 78, behavior: 'boss', mats: 80, color: 0xd9634a },
  { id: 'trituron', name: 'TRITURÓN 9000', desc: 'Máquina de guerra: espirales y misiles.', hp: 14000, speed: 62, dmg: 9, radius: 76, behavior: 'boss', armor: 3, mats: 120, color: 0x8fa6c9 },
  { id: 'reina', name: 'LA MADRE DEL VACÍO', desc: 'Criatura de tres fases. El final del viaje.', hp: 45000, speed: 70, dmg: 13, radius: 92, behavior: 'boss', armor: 4, mats: 300, color: 0x8b3dff },
];
export const ENEMY = Object.fromEntries(ENEMIES.map((e) => [e.id, e])) as Record<string, EnemyDef>;

// ------------------------------------------------------------------ biomas
export interface BiomeDef {
  id: string; name: string; desc: string; exclusive: string;
  ground: [string, string, string]; accent: string; edge: string;
  props: string[]; flora: string; particle: number; music: number; dark?: boolean;
  unlockWave: number; // mejor ronda global necesaria
  hpMul: number;
}
export const BIOMES: BiomeDef[] = [
  { id: 'llanura', name: 'Llanura abandonada', desc: 'Hierba alta y chatarra olvidada.', exclusive: 'cardo', ground: ['#5f9e4c', '#6fb257', '#4f8a43'], accent: '#c8e66a', edge: '#2f5233', props: ['rock', 'tree', 'crate', 'bush'], flora: '#8fd45a', particle: 0xfff3a0, music: 0, unlockWave: 0, hpMul: 1 },
  { id: 'bosque', name: 'Bosque mutante', desc: 'Setas gigantes y esporas.', exclusive: 'seta', ground: ['#2f6d62', '#398071', '#255a53'], accent: '#ff7ad9', edge: '#163a38', props: ['shroom', 'shroom', 'tree', 'bush'], flora: '#57d9a3', particle: 0x9dffcf, music: 1, unlockWave: 5, hpMul: 1.1 },
  { id: 'laboratorio', name: 'Laboratorio extraterrestre', desc: 'Suelo metálico y tanques burbujeantes.', exclusive: 'ojo', ground: ['#4b5573', '#56618a', '#3d4562'], accent: '#5ff7e0', edge: '#20253a', props: ['tank', 'console', 'crate', 'pylon'], flora: '#5ff7e0', particle: 0x8ffcff, music: 2, unlockWave: 8, hpMul: 1.2 },
  { id: 'desierto', name: 'Desierto radiactivo', desc: 'Dunas, huesos y barriles.', exclusive: 'escorpion', ground: ['#d9a95c', '#e6bb6e', '#c2914a'], accent: '#c6ff3d', edge: '#8a5a2b', props: ['cactus', 'bones', 'barrel', 'rock'], flora: '#a8c94f', particle: 0xffe9b0, music: 3, unlockWave: 11, hpMul: 1.3 },
  { id: 'volcan', name: 'Planeta volcánico', desc: 'Grietas de lava y ceniza.', exclusive: 'brasa', ground: ['#4a3440', '#573c49', '#3a2933'], accent: '#ff8a2a', edge: '#1d1216', props: ['lavarock', 'crystal', 'bones', 'lavarock'], flora: '#ff6a3d', particle: 0xff9a3c, music: 4, unlockWave: 14, hpMul: 1.4 },
  { id: 'oscura', name: 'Dimensión oscura', desc: 'Donde el vacío te mira.', exclusive: 'espectro', ground: ['#251a45', '#2e2157', '#1b1235'], accent: '#b26bff', edge: '#0b0718', props: ['crystal', 'eyeplant', 'pylon', 'crystal'], flora: '#8d5cff', particle: 0xc9a2ff, music: 5, dark: true, unlockWave: 17, hpMul: 1.55 },
];
export const BIOME = Object.fromEntries(BIOMES.map((b) => [b.id, b])) as Record<string, BiomeDef>;

// ------------------------------------------------------------------ logros y mejoras permanentes
export interface Achievement { id: string; name: string; desc: string; goal: number; stat: 'bestWave' | 'kills' | 'bestLevel' | 'bosses' | 'mats' | 'runs' | 'wins' | 'golden'; reward: number; }
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'wave5', name: 'Primeros pasos', desc: 'Alcanza la ronda 5.', goal: 5, stat: 'bestWave', reward: 10 },
  { id: 'kills500', name: 'Exterminio', desc: 'Elimina 500 enemigos en total.', goal: 500, stat: 'kills', reward: 10 },
  { id: 'level12', name: 'Aprendizaje veloz', desc: 'Alcanza el nivel 12 en una partida.', goal: 12, stat: 'bestLevel', reward: 15 },
  { id: 'boss1', name: 'Cazagigantes', desc: 'Derrota a tu primer jefe.', goal: 1, stat: 'bosses', reward: 20 },
  { id: 'mats2000', name: 'Acaparador', desc: 'Recoge 2000 materiales en total.', goal: 2000, stat: 'mats', reward: 20 },
  { id: 'gold1', name: 'Toque de Midas', desc: 'Caza un Áureo.', goal: 1, stat: 'golden', reward: 10 },
  { id: 'wave15', name: 'Veterano del vacío', desc: 'Alcanza la ronda 15.', goal: 15, stat: 'bestWave', reward: 30 },
  { id: 'runs10', name: 'Una más', desc: 'Juega 10 partidas.', goal: 10, stat: 'runs', reward: 15 },
  { id: 'kills5000', name: 'Apocalipsis', desc: 'Elimina 5000 enemigos en total.', goal: 5000, stat: 'kills', reward: 40 },
  { id: 'win', name: 'Superviviente', desc: 'Supera la ronda 20.', goal: 1, stat: 'wins', reward: 80 },
];

export interface MetaDef { id: string; name: string; icon: string; stat: StatKey; per: number; max: number; cost: number; }
export const META: MetaDef[] = [
  { id: 'vigor', name: 'Vigor', icon: 'heart', stat: 'maxHp', per: 3, max: 5, cost: 10 },
  { id: 'fuerza', name: 'Fuerza', icon: 'fist', stat: 'damage', per: 3, max: 5, cost: 14 },
  { id: 'prisa', name: 'Prisa', icon: 'boot', stat: 'speed', per: 2, max: 5, cost: 10 },
  { id: 'fortuna', name: 'Fortuna', icon: 'clover', stat: 'luck', per: 6, max: 5, cost: 8 },
  { id: 'codicia', name: 'Codicia', icon: 'gem', stat: 'harvest', per: 5, max: 5, cost: 12 },
  { id: 'piel', name: 'Blindaje', icon: 'shield', stat: 'armor', per: 1, max: 3, cost: 22 },
];
