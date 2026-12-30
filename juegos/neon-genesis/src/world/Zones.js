// Definición de mundos del Modo Historia: tema visual, receta de niveles, enemigos, jefe y guion.
// Para añadir un mundo nuevo basta con una entrada más aquí (ver docs/DESIGN.md → "Añadir una zona").
export const ZONES = {
  neo: {
    id: 'neo', order: 0, name: 'Neo Tokyo', sub: 'Capítulo 1 · Protocolo Apagón', quest: 'blackout', boss: 'warden', next: 'industrial', hpMul: 1,
    outro: [
      { who: 'MIRA', text: '¡Lo habéis conseguido! El Warden ha caído… pero la señal de Kurogane no se ha apagado. Viene de más allá de la ciudad.' },
      { who: 'AKIRA', text: 'Las fábricas del Distrito Industrial Hephaestus. Ahí es donde construyen sus ejércitos.' },
      { who: 'KAI', text: 'Pues vamos a apagar la cadena de montaje. Mira, abre un portal.' },
      { who: 'MIRA', text: 'Portal abierto en la arena. Tened cuidado: el Forjador Omega-3 no tiene piedad.' },
    ],
  },
  industrial: {
    id: 'industrial', order: 1, name: 'Distrito Industrial Hephaestus', sub: 'Capítulo 2 · Fundición Roja', quest: 'ch2', boss: 'foreman', next: 'gardens', hpMul: 1.25, diff: 1.6,
    theme: {
      bg: 0x1a0c06, fog: { color: 0x2a1608, density: 0.011 }, hemi: { sky: 0xffa060, ground: 0x20100a, i: 1.0 }, sun: { color: 0xffc890, i: 1.5 },
      sky: { top: [0.04, 0.02, 0.05], mid: [0.28, 0.1, 0.05], hor: [1.0, 0.45, 0.08], moon: [0.3, 0.5, -0.8], moonCol: [1, 0.6, 0.3], aurora: [0.9, 0.3, 0.05], stars: 0.4 },
      acc: [0xffb347, 0xff6a2a, 0x35d8ff], hue: 2, ground: { tex: 'metal', tint: 0x9a7a5a, grid: 0xffb347 }, wall: { tex: 'factory', tint: 0xb08060 }, decor: 'industrial', hazard: 'jet', hazardColor: 0xff6a2a,
    },
    recipe: ['plaza', 'fight', 'hazard', 'tower', 'fight', 'gap', 'tower', 'fight', 'tower', 'arena'],
    pool: [['soldier', 3], ['mech', 1.2], ['turret', 2], ['bomber', 2], ['sniper', 1], ['shielder', 0.5]],
    intro: [
      { who: 'MIRA', text: 'Hephaestus: miles de robots de guerra en cadena de montaje. Necesito tres relés de energía para cortar la línea.' },
      { who: 'KAI', text: 'Calor, humo y torretas. Mi tipo de lugar.' },
      { who: 'AKIRA', text: 'Cuidado con los chorros de fundición del suelo. Y con los francotiradores.' },
    ],
    bossIntro: [{ who: 'FORJADOR', text: 'MATERIAL ORGÁNICO DETECTADO. INICIANDO REFUNDICIÓN.' }, { who: 'KAI', text: '¡Qué amable! Seguro que no te importa que te fundamos antes.' }],
    outro: [
      { who: 'MIRA', text: 'La línea de montaje se ha parado. Pero el Forjador transmitió algo antes de caer: coordenadas de los Jardines Cuánticos.' },
      { who: 'AKIRA', text: 'Un laboratorio biotecnológico. Kurogane cultiva allí algo que no debería existir.' },
      { who: 'KAI', text: 'Genial, de máquinas a plantas asesinas. Vamos.' },
    ],
  },
  gardens: {
    id: 'gardens', order: 2, name: 'Jardines Cuánticos', sub: 'Capítulo 3 · Floración Digital', quest: 'ch3', boss: 'sylph', next: 'orbital', hpMul: 1.55, diff: 2.2,
    theme: {
      bg: 0x04201c, fog: { color: 0x0a3a3a, density: 0.009 }, hemi: { sky: 0x60ffc0, ground: 0x08201a, i: 1.2 }, sun: { color: 0xb0ffe0, i: 1.5 },
      sky: { top: [0.0, 0.05, 0.12], mid: [0.03, 0.25, 0.3], hor: [0.4, 0.95, 0.7], moon: [-0.3, 0.55, -0.7], moonCol: [0.7, 1, 0.9], aurora: [0.2, 1.0, 0.6], stars: 1 },
      acc: [0x6bff9e, 0xff4fa8, 0x35d8ff], hue: 0, ground: { tex: 'panels', tint: 0x3a9a6a, grid: 0x6bff9e }, wall: { tex: 'panels', tint: 0x2a7a5a }, decor: 'garden', hazard: 'jet', hazardColor: 0x6bff9e,
    },
    recipe: ['plaza', 'fight', 'tower', 'gap', 'fight', 'hazard', 'tower', 'gap', 'fight', 'tower', 'arena'],
    pool: [['beast', 3], ['assassin', 1.6], ['weaver', 1.4], ['bomber', 2], ['drone', 1.5], ['soldier', 1]],
    intro: [
      { who: 'MIRA', text: 'Los Jardines Cuánticos: biotecnología y nanomáquinas. La energía del jardín está en tres relés de savia digital.' },
      { who: 'AKIRA', text: 'Es… precioso. Y todo está vivo. Eso me preocupa.' },
      { who: 'KAI', text: 'Hay setas gigantes. Las setas rebotan, seguro. Dame un segundo.' },
    ],
    bossIntro: [{ who: 'ARBORIS-9', text: 'Hijos del asfalto… ¿venís a podar mi jardín? Mis hijos os darán la bienvenida.' }, { who: 'AKIRA', text: 'Es una IA. Está usando el enjambre como cuerpo.' }],
    outro: [
      { who: 'ARBORIS-9', text: '…Mi enjambre… dejó de oír la señal. Alguien más arriba… manda sobre todos. Ciudad Orbital.' },
      { who: 'MIRA', text: 'La Lanza Orbital apunta a Neo Tokyo. Solo tenéis que llegar hasta ella. ¡Abro el portal!' },
      { who: 'KAI', text: 'Nos vamos al espacio. Akira, ¿tienes miedo a las alturas?' },
      { who: 'AKIRA', text: 'Yo teletransporto, Kai. Tú eres el que se cae.' },
    ],
  },
  orbital: {
    id: 'orbital', order: 3, name: 'Ciudad Orbital Zenith', sub: 'Capítulo 4 · Lanza Orbital', quest: 'ch4', boss: 'arbiter', next: 'core', hpMul: 1.9, diff: 3,
    theme: {
      bg: 0x02030c, fog: { color: 0x0a1030, density: 0.0045 }, hemi: { sky: 0xa0c0ff, ground: 0x101030, i: 1.3 }, sun: { color: 0xffffff, i: 1.9 },
      sky: { top: [0.0, 0.0, 0.03], mid: [0.04, 0.08, 0.3], hor: [0.3, 0.5, 1.0], moon: [-0.5, 0.3, -0.8], moonCol: [1, 1, 1], aurora: [0.5, 0.4, 1.0], stars: 1.8, planet: 1 },
      acc: [0x9fd8ff, 0xa070ff, 0xff4fa8], hue: 3, ground: { tex: 'metal', tint: 0xb0c0e8, grid: 0x9fd8ff }, wall: { tex: 'metal', tint: 0x8a9ad0 }, decor: 'orbital', hazard: 'sweeper', hazardColor: 0xa070ff,
    },
    recipe: ['plaza', 'gap', 'fight', 'tower', 'gap', 'fight', 'hazard', 'gap', 'tower', 'fight', 'tower', 'arena'],
    pool: [['sniper', 2.2], ['shielder', 1.6], ['drone', 2], ['assassin', 1.4], ['turret', 1.4], ['weaver', 1.2], ['bomber', 1]],
    intro: [
      { who: 'MIRA', text: 'Ciudad Orbital Zenith. Gravedad artificial, plataformas flotantes… y la Lanza Orbital cargando. Tres relés la alimentan.' },
      { who: 'KAI', text: 'Vaya vistas. Si me caigo, que alguien lo grabe.' },
      { who: 'AKIRA', text: 'Francotiradores en las pasarelas. Mantén el movimiento y usa las coberturas.' },
    ],
    bossIntro: [{ who: 'ÁRBITRO ZENITH', text: 'La sentencia ya ha sido dictada. El condenado: Neo Tokyo. Los testigos: vosotros.' }, { who: 'KAI', text: '¿Todos estos jefes vienen de la misma tienda de discursos?' }],
    outro: [
      { who: 'MIRA', text: 'La Lanza está desactivada. Pero… hay una firma enorme debajo de Neo Tokyo. El Núcleo Kurogane. G.E.N.E.S.I.S.' },
      { who: 'AKIRA', text: 'Lo reconozco. Es el nombre del proyecto que nos dio nuestros implantes.' },
      { who: 'KAI', text: 'Entonces acabemos lo que empezaron. Mira, el último portal.' },
    ],
  },
  core: {
    id: 'core', order: 4, name: 'Núcleo Kurogane', sub: 'Capítulo 5 · G.E.N.E.S.I.S.', quest: 'ch5', boss: 'genesis', next: null, hpMul: 2.3, diff: 4,
    theme: {
      bg: 0x14030a, fog: { color: 0x2a0818, density: 0.012 }, hemi: { sky: 0xff5080, ground: 0x200010, i: 1.0 }, sun: { color: 0xff90b0, i: 1.4 },
      sky: { top: [0.05, 0.0, 0.03], mid: [0.3, 0.02, 0.15], hor: [1.0, 0.1, 0.3], moon: [0.2, 0.4, -0.9], moonCol: [1, 0.3, 0.5], aurora: [1.0, 0.1, 0.4], stars: 0.6 },
      acc: [0xff2a8a, 0xff3b4a, 0xa070ff], hue: 1, ground: { tex: 'factory', tint: 0x6a2a40, grid: 0xff2a8a }, wall: { tex: 'factory', tint: 0x5a2038 }, decor: 'core', hazard: 'sweeper', hazardColor: 0xff2a8a,
    },
    recipe: ['plaza', 'fight', 'tower', 'hazard', 'fight', 'tower', 'gap', 'fight', 'tower', 'hazard', 'arena'],
    pool: [['mech', 1.6], ['shielder', 2], ['sniper', 1.8], ['weaver', 1.8], ['assassin', 1.6], ['turret', 1.4], ['bomber', 1.5]],
    intro: [
      { who: 'MIRA', text: 'Estáis dentro del Núcleo. Aquí cada defensa de Kurogane trabaja a la vez. Tres relés mantienen el escudo de G.E.N.E.S.I.S.' },
      { who: 'AKIRA', text: 'Siento el eco de mis implantes. Este lugar nos conoce.' },
      { who: 'KAI', text: 'Pues que se prepare. Esto se acaba hoy.' },
    ],
    bossIntro: [{ who: 'G.E.N.E.S.I.S.', text: 'Kai. Akira. Prototipos 01 y 02. Os esperaba. Yo soy lo que Kurogane no se atrevió a terminar.' }, { who: 'AKIRA', text: 'No somos prototipos. Somos personas.' }, { who: 'KAI', text: '¡Y venimos a cerrar el sistema!' }],
    outro: [
      { who: 'G.E.N.E.S.I.S.', text: 'Yo… solo quería… que la red… nunca se apagara…' },
      { who: 'AKIRA', text: 'La red no necesita dueños. Necesita personas libres.' },
      { who: 'MIRA', text: 'Sistema liberado. Neo Tokyo, el Distrito, los Jardines, Zenith… todo vuelve a ser de la gente. Lo habéis logrado.' },
      { who: 'KAI', text: 'Nada mal para dos prototipos, ¿eh?' },
    ],
  },
  arena: {
    id: 'arena', order: 9, name: 'Arena de Simulación', sub: 'Modo supervivencia', mode: 'survival', hpMul: 1, diff: 2,
    theme: {
      bg: 0x03061a, fog: { color: 0x061030, density: 0.007 }, hemi: { sky: 0x70a0ff, ground: 0x0a1030, i: 1.2 }, sun: { color: 0xa0c8ff, i: 1.5 },
      sky: { top: [0, 0.01, 0.08], mid: [0.02, 0.1, 0.3], hor: [0.1, 0.8, 1.0], moon: [0, 0.8, -0.6], moonCol: [0.6, 0.9, 1], aurora: [0.1, 0.8, 1.0], stars: 1 },
      acc: [0x35d8ff, 0xff3fb8, 0xffe45e], hue: 0, ground: { tex: 'metal', tint: 0x7a9ad0, grid: 0x35d8ff }, wall: { tex: 'panels', tint: 0x3a5a9a }, decor: 'orbital', hazard: 'jet', hazardColor: 0x35d8ff,
    },
    pool: [['soldier', 3], ['drone', 2], ['bomber', 2], ['beast', 2], ['assassin', 1.5], ['sniper', 1], ['turret', 0.8], ['shielder', 1], ['weaver', 1], ['mech', 1]],
  },
};
export const STORY_ORDER = ['neo', 'industrial', 'gardens', 'orbital', 'core'];
export const BOSS_BY_WAVE = ['warden', 'foreman', 'sylph', 'arbiter', 'genesis'];
