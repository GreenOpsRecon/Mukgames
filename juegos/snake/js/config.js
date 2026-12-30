/* Constantes globales del juego. */
window.SNK = window.SNK || {};
SNK.CONFIG = {
  CELL: 24,              // píxeles lógicos por casilla
  FRAME: 12,             // grosor del marco del tablero
  BASE_SPEED: 7,         // casillas por segundo en el nivel 1
  SPEED_STEP: 0.65,      // incremento por nivel
  MAX_SPEED: 14.5,
  APPLES_PER_LEVEL: 5,
  POINTS: 10,
  MIN_CELLS: 15,         // lado corto del tablero
  MAX_CELLS: 23          // lado largo máximo
};
