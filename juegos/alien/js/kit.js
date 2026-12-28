// Piezas de interfaz: nodos, iconos, textos y ventanas. Todo texto entra como texto, nunca como marcado.
import { G } from './core.js';
import { SVG, PICS, COLS, ROWS, ICONS, ICOLS, IROWS } from './icons.js';
import { Audio } from './audio.js';
HTMLElement.prototype.also = function (f) { f(this); return this; };
export const $ = id => document.getElementById(id);
/** el('div.fila', {onclick}, hijos…) */
export function el(sel, props, ...kids) {
  const [tag, ...cls] = sel.split('.'), n = document.createElement(tag || 'div'); if (cls.length) n.className = cls.join(' ');
  if (props && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) { if (k === 'style') for (const [a, b] of Object.entries(v)) a.startsWith('--') ? n.style.setProperty(a, b) : n.style[a] = b; else if (k.startsWith('on')) n[k] = v; else if (k in n) n[k] = v; else n.setAttribute(k, v); }
  n.append(...kids.flat(9).filter(x => x != null && x !== false)); return n;
}
const uris = {}; const uri = id => uris[id] ??= 'data:image/svg+xml,' + encodeURIComponent(SVG[id] ?? SVG.unknown);
export const svgUri = uri;
/** Los iconos con dibujo 3D salen del atlas (atenuados si se pide un color apagado). De los demás, los g_* son siluetas que toman el color del texto; los demás conservan sus colores. */
export function icon(id, size = 24, color) { const n = el('i.ic', { style: { width: size + 'px', height: size + 'px' } }); n.ariaHidden = 'true'; const k = ICONS[id]; if (k != null) { n.classList.add('i3'); if (/line|rgba/.test(color || '')) n.classList.add('dim3'); n.style.backgroundSize = `${ICOLS * 100}% ${IROWS * 100}%`; n.style.backgroundPosition = `${k % ICOLS / (ICOLS - 1) * 100}% ${Math.floor(k / ICOLS) / (IROWS - 1) * 100}%`; return n; } const u = `url("${uri(id)}")`; if (id.startsWith('g_')) { n.style.maskImage = n.style.webkitMaskImage = u; n.style.background = color || 'currentColor'; } else n.style.backgroundImage = u; return n; }
export function pic(name, size = 96, cls = '') { const i = PICS[name], n = el('i.pic', { style: { width: size + 'px' } }); if (cls) n.classList.add(...cls.split(' ')); if (i == null) { n.style.backgroundImage = `url("${uri('unknown')}")`; n.style.backgroundSize = '70%'; return n; } n.style.backgroundImage = 'url(portraits.webp)'; n.style.backgroundSize = `${COLS * 100}% ${ROWS * 100}%`; n.style.backgroundPosition = `${i % COLS / (COLS - 1) * 100}% ${Math.floor(i / COLS) / (ROWS - 1) * 100}%`; return n; }
export const portrait = (sp, st, size, cls) => pic(`c_${sp}_${st}`, size, cls);
export function btn(text, fn, { icon: ic, c = '', cls = '', off = false, title = '', size = 22 } = {}) { const b = el('button.btn' + (c ? '.' + c : '') + (cls ? '.' + cls.split(' ').join('.') : ''), { type: 'button', disabled: off, title, onclick: e => { Audio.play('tap'); fn(e); } }, ic ? icon(ic, size) : null, text ? el('span', text) : null); if (!text && title) b.ariaLabel = title; return b; }
export const row = (...k) => el('div.row', k), colm = (...k) => el('div.col', k), flow = (...k) => el('div.flow', k), grid = (min, ...k) => el(min > 220 ? 'div.grid.solo' : 'div.grid', { style: { '--min': min + 'px' } }, k), card = (...k) => el('div.card', k), t = (s, cls = '') => el('span' + (cls ? '.' + cls.split(' ').join('.') : ''), s), p = (s, cls = 'dim') => el('p.' + cls.split(' ').join('.'), s), h = s => el('h3', s), spring = () => el('i.spring');
export const bar = (v, max, c = 'cyan') => el('div.bar.' + c, el('b', { style: { width: Math.max(0, Math.min(100, v / Math.max(1e-9, max) * 100)) + '%' } }));
export const stars = (n, of = 3, size = 18) => el('span.stars', Array.from({ length: of }, (_, i) => icon('g_star', size, i < n ? 'var(--gold)' : 'rgba(255,255,255,.18)')));
export const chip = (ic, text, color) => el('span.chip', { style: { '--c': color } }, icon(ic, 18), text);
export const elements = (sp, size = 20) => el('span.els', sp.elements.map(e => icon('e_' + e, size)));
export const short = v => v < 1000 ? String(Math.floor(v)) : v < 1e4 ? (Math.floor(v / 100) / 10).toLocaleString('es') + 'K' : v < 1e6 ? Math.floor(v / 1000) + 'K' : (Math.floor(v / 1e5) / 10).toLocaleString('es') + 'M';
export const num = v => v < 1e4 ? String(Math.floor(v)) : v < 1e6 ? (Math.floor(v / 100) / 10).toLocaleString('es') + 'K' : (Math.floor(v / 1e4) / 100).toLocaleString('es') + 'M';
export const time = s => { s = Math.max(0, Math.floor(s)); const p2 = n => String(n).padStart(2, '0'); return s >= 86400 ? `${Math.floor(s / 86400)} d ${Math.floor(s % 86400 / 3600)} h` : s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min` : s >= 60 ? `${Math.floor(s / 60)}:${p2(s % 60)}` : `${s} s`; };
let nowAt = 0, nowBase = 0; export const now = () => { const v = G.view; if (v.now !== nowBase) { nowBase = v.now; nowAt = performance.now(); } return nowBase + (performance.now() - nowAt) / 1000; };
/** Texto que se actualiza solo dos veces por segundo. */
const lives = new Set(); export function live(f, cls = '') { const n = t(f(), cls); lives.add([n, f]); return n; }
setInterval(() => { for (const x of lives) { if (!x[0].isConnected) { if (x[2]) lives.delete(x); x[2] = true; continue; } x[2] = false; const s = f(x[1]); if (x[0].textContent !== s) x[0].textContent = s; } }, 500); const f = g => { try { return g(); } catch { return ''; } };
export const clock = (at, cls = '') => live(() => time(at - now()), cls);
export const RES = { credits: 'Créditos', food: 'Alimento', energy: 'Energía', materials: 'Materiales', crystals: 'Cristales', dna: 'ADN', xp: 'Experiencia' };
export const FAMILY = { biological: 'Biológica', predator: 'Depredadora', robotic: 'Robótica', crystalline: 'Cristalina', energetic: 'Energética', aquatic: 'Acuática', dimensional: 'Dimensional' };
export const resName = id => RES[id] ?? G.c.it[id].name;
export const low = id => { const s = resName(id); return s === s.toUpperCase() ? s : s.toLowerCase(); };
export const amount = id => (id in RES ? G.view.wallet : G.view.items)[id] || 0;
export const canPay = c => Object.entries(c).every(([k, v]) => amount(k) >= v);
export const cost = (c, check = true, size = 20) => el('span.cost', Object.entries(c).map(([k, v]) => el('span' + (check && amount(k) < v ? '.red' : ''), { title: resName(k) }, icon(k, size), num(v))));
export const WHY = { NotEnough: 'No tienes recursos suficientes', Locked: 'Aún no está desbloqueado', Occupied: 'Ese espacio está ocupado', OutOfBounds: 'Fuera de tu terreno', LimitReached: 'Has alcanzado el límite', Busy: 'Está ocupado ahora mismo', NotReady: 'Todavía no está listo', Incompatible: 'No son compatibles', Full: 'No queda sitio', RequirementsNotMet: 'Faltan requisitos por cumplir', InvalidTeam: 'Elige un equipo de 1 a 3 criaturas', AlreadyDone: 'Ya lo has completado', NotAllowed: 'No se puede hacer eso' };
export function toast(text, ic = 'g_star', cls = '') { const n = el('div.toast' + (cls ? '.' + cls : ''), icon(ic, 24), t(text)); $('toasts').append(n); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => n.classList.add('out'), 2600); setTimeout(() => n.remove(), 3000); }
export const error = e => { Audio.play('error'); toast(WHY[e] ?? 'No se ha encontrado', 'g_close', 'bad'); };
/** Muestra el error si la operación falla; si no, el aviso y el sonido. */
export function done(r, text, sound = 'confirm') { if (!r.ok) { error(r.error); return false; } Audio.play(sound); if (text) toast(text, 'g_check'); return true; }

// ---- Ventanas -------------------------------------------------------------------------------------------------
const stack = [];
export const UI = {
  get busy() { return stack.length > 0; }, get top() { return stack.at(-1); }, onChange: () => {},
  /** s: {title, icon, build(), sig?, header?, onClose?, wide?} */
  open(s) {
    Audio.play('open'); s.root = el('section.screen' + (s.small ? '.small' : ''), { role: 'dialog' }); s.root.ariaLabel = typeof s.title === 'function' ? s.title() : s.title; s.body = el('div.body'); s.head = el('header'); s.root.append(s.head, s.body); s.shade = el('div.shade', { onclick: e => { if (e.target === s.shade) UI.close(s); } }, s.root); stack.push(s); $('screens').append(s.shade); UI.refresh(s); UI.onChange(); return s;
  },
  refresh(s = stack.at(-1)) {
    if (!s) return; const keep = [...s.body.querySelectorAll('.scroll')].map(x => x.scrollTop), top = s.body.scrollTop; s.mark = s.sig?.(); s.unmount?.(); s.unmount = null;
    const title = typeof s.title === 'function' ? s.title() : s.title, ic = typeof s.icon === 'function' ? s.icon() : s.icon; s.head.replaceChildren(...[icon(ic, 34), el('h2', title), el('span.extra', s.header?.()), btn('', () => UI.close(s), { icon: 'g_close', title: 'Cerrar', c: 'dark' })]);
    const b = s.build(); if (b == null) { UI.close(s); return; } s.body.replaceChildren(...[b].flat(9).filter(x => x != null && x !== false)); s.body.scrollTop = top; [...s.body.querySelectorAll('.scroll')].forEach((x, i) => x.scrollTop = keep[i] || 0); s.mount?.();
  },
  tick() { for (const s of stack) if (s.sig && s.sig() !== s.mark) UI.refresh(s); },
  close(s = stack.at(-1)) { const i = stack.indexOf(s); if (i < 0) return; stack.splice(i, 1); s.unmount?.(); s.shade.remove(); s.onClose?.(); Audio.play('close'); if (stack.length) UI.refresh(); UI.onChange(); },
  closeAll() { while (stack.length) { const s = stack.pop(); s.unmount?.(); s.shade.remove(); s.onClose?.(); } UI.onChange(); }
};
addEventListener('keydown', e => { if (e.key === 'Escape' && stack.length) UI.close(); });
export const tabs = (list, on, pick) => el('div.tabs', { role: 'tablist' }, list.map(([id, text]) => el('button' + (id === on ? '.on' : ''), { type: 'button', role: 'tab', 'data-t': 'tab:' + id, ariaSelected: String(id === on), onclick: () => { Audio.play('tap'); pick(id); } }, text)));
export const empty = (ic, text, ...k) => el('div.empty', icon(ic, 72, 'var(--line)'), p(text), k);
/** Primera pulsación pregunta, segunda ejecuta. */
export const sure = (text, ask, fn, o = {}) => { let on = false; const b = btn(text, () => { if (on) return fn(); on = true; b.lastChild.textContent = ask; b.classList.add('red'); setTimeout(() => { on = false; if (b.isConnected) { b.lastChild.textContent = text; b.classList.remove('red'); } }, 3500); }, o); return b; };
