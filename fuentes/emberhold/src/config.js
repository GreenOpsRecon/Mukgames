// Ajustes de integración con tu web.
export const MORE_GAMES_URL = '/'; // Página con tu catálogo de juegos
export const W = 1280;
export const H = 720;
export const FIELD = { top: 290, bottom: 590, wallX: 255, spawnX: 1340 };
export const FONT = 'Cinzel, Georgia, serif';
export const TITLE_FONT = '"Cinzel Decorative", Cinzel, Georgia, serif';
export const depthScale = (y) => 0.82 + ((y - FIELD.top) / (FIELD.bottom - FIELD.top)) * 0.26;
