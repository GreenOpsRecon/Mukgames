export type StatKey =
  | 'maxHp' | 'regen' | 'speed' | 'damage' | 'atkSpeed' | 'range' | 'crit' | 'critDmg'
  | 'dodge' | 'armor' | 'luck' | 'pickup' | 'projSpeed' | 'elemental' | 'projectiles'
  | 'harvest' | 'lifesteal' | 'xpGain';

export type Stats = Record<StatKey, number>;
export type Mods = Partial<Stats>;

export type Tag = 'balistica' | 'electrica' | 'fuego' | 'energia' | 'melee' | 'explosiva' | 'mecanica' | 'precision';

export type Rarity = 0 | 1 | 2 | 3 | 4;

export type WeaponKind =
  | 'bullet' | 'plasma' | 'cannon' | 'rocket' | 'bolt' | 'orb' | 'pellets'
  | 'sword' | 'saw' | 'blades' | 'hammer' | 'drone'
  | 'lightning' | 'flame' | 'mine' | 'turret' | 'rail' | 'bouncer';

export interface WeaponDef {
  id: string;
  name: string;
  desc: string;
  kind: WeaponKind;
  tags: Tag[];
  dmg: number;       // daño base en nivel I
  cd: number;        // segundos entre ataques
  range: number;
  crit: number;      // probabilidad extra (%)
  knock: number;
  count: number;     // proyectiles por ataque
  pspeed: number;    // velocidad del proyectil
  price: number;
  color: number;
  sfx: string;
}

export interface WeaponSlot { id: string; tier: number; }

export interface EnemyDef {
  id: string;
  name: string;
  desc: string;
  hp: number;
  speed: number;
  dmg: number;
  radius: number;
  behavior: 'chase' | 'zigzag' | 'dash' | 'tank' | 'bomber' | 'shooter' | 'summoner' | 'charger' | 'flee' | 'splitter' | 'spinner' | 'cloud' | 'orbit' | 'ringer' | 'trail' | 'blink' | 'boss';
  mats: number;
  color: number;
  armor?: number;
  fly?: boolean;
  from?: number;     // primera ronda en la que aparece
  weight?: number;
}
