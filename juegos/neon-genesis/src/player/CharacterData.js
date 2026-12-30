// Definición de protagonistas: estadísticas base, crecimiento, árbol de habilidades, frases.
export const CHARACTERS = {
  kai: {
    id: 'kai', name: 'KAI', title: 'Corredor del Vacío', color: '#35d8ff', hex: 0x35d8ff,
    bio: 'Rebelde e ingenioso. Su guante cibernético convierte cualquier circuito en un arma.',
    base: { maxHp: 100, maxEnergy: 100, atk: 1.0, def: 0, speed: 1.12, crit: 0.08, critMult: 1.6, energyRegen: 5, dashCd: 1.0 },
    grow: { maxHp: 11, maxEnergy: 5, atk: 0.05, def: 0.4, energyRegen: 0.2 },
    quote: '¡Vamos a hacer ruido, Neo Tokyo!',
    voice: { pitch: 150, type: 'sawtooth' },
    skills: ['dash', 'overload', 'energy_shot', 'hack', 'arc'], ult: 'neon_storm',
    tree: [
      { id: 'k_speed', name: 'Sinapsis Rápida', desc: '+8% velocidad de movimiento.', cost: 1, req: [], mods: { speed: 0.08 }, pos: [0, 0] },
      { id: 'k_dash', name: 'Cuántico II', desc: 'Recarga del dash −25%.', cost: 1, req: ['k_speed'], mods: { dashCd: -0.25 }, pos: [0, 1] },
      { id: 'k_regen', name: 'Cargador Tesla', desc: '+3 energía/s.', cost: 1, req: [], mods: { energyRegen: 3 }, pos: [1, 0] },
      { id: 'k_over', name: 'Sobrecarga+', desc: 'Sobrecarga: +30% radio y +25% daño.', cost: 2, req: ['k_regen'], mods: { overloadRadius: 0.3, overloadDmg: 0.25 }, pos: [1, 1] },
      { id: 'k_crit', name: 'Punto Crítico', desc: '+10% prob. crítico.', cost: 1, req: [], mods: { crit: 0.1 }, pos: [2, 0] },
      { id: 'k_chain', name: 'Chispa en Cadena', desc: 'Los rayos saltan a +2 enemigos.', cost: 2, req: ['k_crit'], mods: { chain: 2 }, pos: [2, 1] },
      { id: 'k_hack', name: 'Hackeo Profundo', desc: 'El hackeo dura +4 s.', cost: 2, req: ['k_over'], mods: { hackDur: 4 }, pos: [1, 2] },
      { id: 'k_arc', name: 'Arco Voltaico', desc: 'Desbloquea la habilidad [G] Arco Voltaico.', cost: 2, req: ['k_chain'], mods: { unlockSkill4: 1 }, pos: [2, 2] },
      { id: 'k_storm', name: 'Tormenta Extendida', desc: 'Tormenta Neón: +2 s y +30% daño.', cost: 3, req: ['k_hack', 'k_arc'], mods: { ultDur: 2, ultDmg: 0.3 }, pos: [1, 3] },
    ],
  },
  akira: {
    id: 'akira', name: 'AKIRA', title: 'Arquitecta del Eclipse', color: '#ff4fa8', hex: 0xff4fa8,
    bio: 'Inteligente y decidida. Sus implantes le permiten doblar el espacio y la gravedad.',
    base: { maxHp: 90, maxEnergy: 120, atk: 1.05, def: 1, speed: 1.0, crit: 0.12, critMult: 1.8, energyRegen: 6, dashCd: 0.9 },
    grow: { maxHp: 10, maxEnergy: 6, atk: 0.055, def: 0.5, energyRegen: 0.25 },
    quote: 'Calculado. Que empiece el eclipse.',
    voice: { pitch: 260, type: 'triangle' },
    skills: ['dash', 'blink', 'blades', 'drones', 'gravity'], ult: 'digital_eclipse',
    tree: [
      { id: 'a_hp', name: 'Reflejos Neurales', desc: '+25 vida máxima.', cost: 1, req: [], mods: { maxHp: 25 }, pos: [0, 0] },
      { id: 'a_block', name: 'Escudo de Datos', desc: 'El bloqueo absorbe +20% y la parada recupera energía.', cost: 1, req: ['a_hp'], mods: { blockReduce: 0.2 }, pos: [0, 1] },
      { id: 'a_blink', name: 'Parpadeo Doble', desc: 'Teletransporte con 2 cargas.', cost: 2, req: [], mods: { blinkCharges: 1 }, pos: [1, 0] },
      { id: 'a_sword', name: 'Hojas Resonantes', desc: '+20% daño de espadas y cuchillas.', cost: 1, req: ['a_blink'], mods: { swordDmg: 0.2 }, pos: [1, 1] },
      { id: 'a_crit', name: 'Precisión Letal', desc: '+0.4 daño crítico.', cost: 1, req: [], mods: { critMult: 0.4 }, pos: [2, 0] },
      { id: 'a_drone', name: 'Enjambre', desc: '+2 drones y +4 s de duración.', cost: 2, req: ['a_crit'], mods: { droneCount: 2, droneDur: 4 }, pos: [2, 1] },
      { id: 'a_field', name: 'Singularidad', desc: 'Campo gravitacional: +40% radio, +3 s.', cost: 2, req: ['a_sword'], mods: { fieldRadius: 0.4, fieldDur: 3 }, pos: [1, 2] },
      { id: 'a_regen', name: 'Núcleo Eficiente', desc: '+3 energía/s.', cost: 1, req: ['a_drone'], mods: { energyRegen: 3 }, pos: [2, 2] },
      { id: 'a_eclipse', name: 'Eclipse Ampliado', desc: 'Eclipse Digital: +35% daño y radio.', cost: 3, req: ['a_field', 'a_regen'], mods: { ultDmg: 0.35, ultRadius: 0.35 }, pos: [1, 3] },
    ],
  },
};

export const MAX_LEVEL = 20;
export const xpNeeded = (lv) => Math.round(70 + 38 * Math.pow(lv - 1, 1.35));
