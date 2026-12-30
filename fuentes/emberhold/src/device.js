// Ajustes para móviles y equipos modestos. ?calidad=alta | baja fuerza el modo.
const q = new URLSearchParams(location.search).get('calidad');
const touch = window.matchMedia('(pointer: coarse)').matches;
const phone = touch && Math.min(window.screen.width, window.screen.height) < 600;
const weak = touch && (navigator.deviceMemory || 8) <= 4;

export const LOW = q === 'baja' || (q !== 'alta' && (phone || weak));
export const SPRITE_SCALE = LOW ? 0.75 : 1;
