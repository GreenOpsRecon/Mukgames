// Configuración de usuario persistente (gráficos, audio, control).
const KEY = 'neon-genesis.settings.v1';
const DEFAULTS = {
  quality: 'high',      // low | medium | high
  resScale: 1.0,        // 0.5 - 1.0 escala de resolución interna
  fov: 70,
  sensitivity: 1.0,
  invertY: false,
  volMaster: 0.8,
  volMusic: 0.55,
  volSfx: 0.9,
  showFps: false,
  shake: true,
};
export const QUALITY = {
  low:    { bloom: false, shadows: false, shadowSize: 512,  pixelRatioCap: 1,   particles: 400,  traffic: 10 },
  medium: { bloom: true,  shadows: true,  shadowSize: 1024, pixelRatioCap: 1.25, particles: 900,  traffic: 24 },
  high:   { bloom: true,  shadows: true,  shadowSize: 2048, pixelRatioCap: 1.75, particles: 1600, traffic: 40 },
};
export class Settings {
  constructor() {
    this.data = { ...DEFAULTS };
    if (matchMedia('(pointer: coarse)').matches) this.data.quality = 'low'; // móviles: rendimiento primero
    try { Object.assign(this.data, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignora */ }
  }
  get(k) { return this.data[k]; }
  set(k, v) { this.data[k] = v; this.save(); }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* ignora */ } }
  get q() { return QUALITY[this.data.quality] || QUALITY.high; }
}
