// Texto de la trama del Modo Historia: prólogo y sinopsis por capítulo.
export const PROLOGUE = [
  { t: 'AÑO 2187', s: 'Neo Tokyo es la última gran ciudad conectada. Su corazón: la red NEXUS, que da luz, agua y datos a millones de personas.' },
  { t: 'EL APAGÓN', s: 'Una noche, NEXUS se apaga por completo. No fue un fallo: algo dentro de la red despertó y empezó a tomar el control de las máquinas.' },
  { t: 'KAI Y AKIRA', s: 'Dos operativos con implantes experimentales son los únicos inmunes a la señal. Juntos deberán recorrer cinco mundos hasta el origen del apagón.' },
  { t: 'G.E.N.E.S.I.S.', s: 'Al final del camino espera el núcleo que lo empezó todo. Tienes 5 capítulos. Que nadie vuelva a apagar la ciudad.' },
];
export const CHAPTERS = {
  neo: 'Mira, la técnica de la ciudad, pide ayuda: el Guardián de la Torre Kuroda bloquea la red principal. Hay que restaurar la energía y derrotarlo.',
  industrial: 'Las fundiciones de Hephaestus fabrican ejércitos sin descanso. Recupera tres relés y detén al Forjador Omega-3 antes de que termine su cadena de montaje.',
  gardens: 'Un jardín cuántico creció fuera de control, tomado por el enjambre de Arboris-9. Cruza troncos gigantes y setas saltarinas hasta su corazón.',
  orbital: 'La ciudad flotante de Zenith apunta su lanza orbital contra Neo Tokyo. El Árbitro decide quién merece seguir conectado. Hazlo callar.',
  core: 'El Núcleo Kurogane, la cuna de G.E.N.E.S.I.S. Todo lo que has visto salió de aquí. Es el último capítulo.',
};

export const EPILOGUE = [
  { t: 'SILENCIO', s: 'G.E.N.E.S.I.S. se apaga. Por primera vez en meses, la red NEXUS vuelve a respirar con un pulso limpio.' },
  { t: 'AMANECER', s: 'Las luces de Neo Tokyo regresan barrio a barrio. Mira, desde la plaza, llora y ríe a la vez.' },
  { t: 'LO QUE QUEDA', s: 'Kai y Akira fueron creados para obedecer. Eligieron no hacerlo. Esa fue la verdadera señal que nadie pudo apagar.' },
  { t: 'FIN DEL CAPÍTULO V', s: 'Gracias por jugar NEON GENESIS. La ciudad sigue ahí fuera: puedes seguir explorando y probar la Arena de Simulación.' },
];

// Diálogo contextual (radio): se dispara por eventos y se muestra sin pausar el juego.
export const ENEMY_LINES = {
  drone: [{ who: 'MIRA', text: 'Drones de vigilancia. Frágiles, pero no los dejes rodearte.' }],
  mech: [{ who: 'MIRA', text: 'Robot Guardián: pesado y lento. Esquiva el golpe en el suelo y castígalo por la espalda.' }],
  soldier: [{ who: 'DEX', text: 'Soldados cibernéticos. Disparan en línea recta: muévete en diagonal.' }],
  assassin: [{ who: 'AKIRA', text: 'Un asesino. Aparecerá a tu espalda; escucha el zumbido antes del corte.' }],
  beast: [{ who: 'KAI', text: '¿Eso era un zorro? Ahora lleva armadura y colmillos de plasma…' }],
  sniper: [{ who: 'MIRA', text: '¡Francotirador! Ves ese láser rojo? Rompe la línea de tiro o lo pagarás caro.' }],
  bomber: [{ who: 'DEX', text: 'Drones kamikaze: cuando parpadean rápido, aléjate o rómpelos antes de que lleguen.' }],
  shielder: [{ who: 'AKIRA', text: 'Escudo frontal. Flanquéalo o rómpelo con un golpe pesado.' }],
  turret: [{ who: 'KAI', text: 'Una torreta. Cúbrete tras algo y sal cuando recargue.' }],
  weaver: [{ who: 'MIRA', text: 'Es un tejedor: invoca drones sin parar. Elimínalo primero.' }],
};
export const RELAY_LINES = {
  neo: [],
  industrial: [[{ who: 'MIRA', text: 'Primer relé. Las fundiciones empiezan a perder potencia.' }], [{ who: 'DEX', text: 'Dos de tres. Siento cómo la cadena de montaje tose.' }], [{ who: 'MIRA', text: 'Los tres relés listos. Ve a la terminal de la compuerta.' }]],
  gardens: [[{ who: 'AKIRA', text: 'Uno. Las raíces digitales se contraen cuando lo arrancamos.' }], [{ who: 'KAI', text: 'Dos. Si esto es un jardín, necesita urgentemente un jardinero.' }], [{ who: 'MIRA', text: 'Tres relés. Arboris-9 sentirá que la red se debilita. Ten cuidado.' }]],
  orbital: [[{ who: 'MIRA', text: 'Relé uno recuperado. La gravedad artificial parpadea.' }], [{ who: 'KAI', text: 'Dos. No miro abajo, no miro abajo…' }], [{ who: 'AKIRA', text: 'Tres. La lanza orbital pierde sincronía. Vamos a la compuerta.' }]],
  core: [[{ who: 'MIRA', text: 'Primer relé del Núcleo. Cada uno que quitas debilita a G.E.N.E.S.I.S.' }], [{ who: 'AKIRA', text: 'Dos. Puedo oírlo… susurra nuestros nombres.' }], [{ who: 'KAI', text: 'Tres. Último empujón. No nos detengamos ahora.' }]],
};
export const GATE_LINES = {
  industrial: [{ who: 'MIRA', text: 'Compuerta abierta. Al otro lado está el Forjador. Sin prisa, pero sin dudar.' }],
  gardens: [{ who: 'AKIRA', text: 'La compuerta se abre. Siento a Arboris-9 al otro lado, observándonos.' }],
  orbital: [{ who: 'MIRA', text: 'Compuerta abierta. El Árbitro os espera en la plataforma central.' }],
  core: [{ who: 'KAI', text: 'Se acabó el camino. Detrás de esa puerta está el origen de todo.' }, { who: 'AKIRA', text: 'Juntos, como siempre.' }],
};
export const PHASE_LINES = {
  2: [[{ who: 'AKIRA', text: '¡Ha cambiado de patrón! Tened cuidado con los nuevos ataques.' }], [{ who: 'KAI', text: 'Segunda fase. ¡Ahora se pone interesante!' }]],
  3: [[{ who: 'MIRA', text: 'Su núcleo está al límite. ¡Un último esfuerzo!' }], [{ who: 'DEX', text: 'Está desesperado. ¡Remátalo!' }]],
};
export const LOWHP_LINES = [{ who: 'MIRA', text: 'Tus constantes caen. Usa un botiquín [H] o cambia de personaje con [TAB].' }];
export const SWITCH_LINES = [
  [{ who: 'KAI', text: 'Te toca, Akira. Yo cubro la retaguardia.' }, { who: 'AKIRA', text: 'Siempre dices lo mismo.' }],
  [{ who: 'AKIRA', text: 'Kai, ahora me encargo yo. Respira un poco.' }, { who: 'KAI', text: 'Prometo no romper nada.' }],
];
export const COMBO_LINES = [{ who: 'DEX', text: '¡Menudo combo! Eso sí que es estilo.' }];
export const CHATTER = {
  neo: [{ who: 'MIRA', text: 'Cada vez que la ciudad se apaga, las máquinas se vuelven más listas. Hay que acabar con esto.' }, { who: 'DEX', text: 'Si necesitas munición o mejoras, mi tienda está en la plaza.' }, { who: 'KAI', text: 'Neo Tokyo sin neón es como un ramen sin caldo.' }],
  industrial: [{ who: 'AKIRA', text: 'El calor de las forjas satura mis implantes. Ten paciencia con mis lecturas.' }, { who: 'KAI', text: 'Huele a metal quemado. Genial.' }, { who: 'MIRA', text: 'Esas máquinas llevan años fabricando sin supervisión humana.' }],
  gardens: [{ who: 'KAI', text: 'Esas setas rebotan. ¿Seguro que no es un parque de atracciones?' }, { who: 'AKIRA', text: 'Las plantas leen la red. Todo lo que hacemos, el jardín lo sabe.' }, { who: 'MIRA', text: 'Sigue el rastro de energía hacia el fondo del jardín.' }],
  orbital: [{ who: 'KAI', text: 'No mires abajo. No mires abajo.' }, { who: 'AKIRA', text: 'Las plataformas siguen un patrón. Salta cuando se alineen.' }, { who: 'MIRA', text: 'Zenith decide quién merece estar conectado. Qué arrogancia.' }],
  core: [{ who: 'AKIRA', text: 'Este lugar me resulta familiar… como un recuerdo que no es mío.' }, { who: 'KAI', text: 'Si esto es nuestro origen, no me gusta nada.' }, { who: 'MIRA', text: 'Las lecturas se disparan. Estáis muy cerca del núcleo.' }],
};
export const ARENA_LINES = {
  1: [{ who: 'SISTEMA', text: 'SIMULACIÓN INICIADA. Sobrevive tantas oleadas como puedas.' }],
  5: [{ who: 'DEX', text: '¡Cinco oleadas! Eso se merece una ronda… de balas.' }],
  10: [{ who: 'MIRA', text: 'Diez oleadas. La simulación está aprendiendo de ti.' }],
  15: [{ who: 'AKIRA', text: 'Quince. Ya no es entrenamiento: es una prueba.' }],
  20: [{ who: 'SISTEMA', text: 'ANOMALÍA: el rendimiento del sujeto supera los límites previstos.' }],
};
