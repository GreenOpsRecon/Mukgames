import { art } from '../art/textures';
import { sfx } from '../core/audio';

export const root = document.getElementById('ui')!;
export const hudRoot = document.getElementById('hud')!;
export const icon = (id: string, cls = 'ic') => `<img class="${cls}" src="${art('icon', id)}" alt="" draggable="false">`;
export const weaponImg = (id: string, cls = 'ic') => `<img class="${cls}" src="${art('weapon', id)}" alt="" draggable="false">`;
export const heroImg = (id: string, cls = 'ic') => `<img class="${cls}" src="${art('hero', id)}" alt="" draggable="false">`;
export const enemyImg = (id: string, cls = 'ic') => `<img class="${cls}" src="${art('enemy', id)}" alt="" draggable="false">`;
export const gemIcon = () => icon('gem', 'gemi');

export type Actions = Record<string, (arg: string, el: HTMLElement) => void>;
let actions: Actions = {};
let keyHandler: ((e: KeyboardEvent) => void) | null = null;
let cleanup: (() => void) | null = null;

/** Sustituye la pantalla actual. Los botones usan data-a="accion" y data-v="valor". */
export function screen(cls: string, html: string, a: Actions = {}, onKey?: (e: KeyboardEvent) => void, dispose?: () => void): void {
  cleanup?.(); cleanup = dispose ?? null;
  const same = root.firstElementChild?.classList.contains(cls.split(' ')[0]);
  const scroll = same ? [...root.querySelectorAll('.scroll')].map((e) => e.scrollTop) : [];
  root.innerHTML = `<div class="screen ${cls}${same ? ' still' : ''}">${html}</div>`;
  root.querySelectorAll('.scroll').forEach((e, i) => { e.scrollTop = scroll[i] ?? 0; });
  actions = a;
  keyHandler = onKey ?? null;
}
export function closeScreen(): void { cleanup?.(); cleanup = null; root.innerHTML = ''; actions = {}; keyHandler = null; }
export const hasScreen = () => root.childElementCount > 0;

root.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
  if (!el || el.hasAttribute('disabled')) return;
  const fn = actions[el.dataset.a!];
  if (fn) { sfx('ui'); fn(el.dataset.v ?? '', el); }
});
let hovered: Element | null = null;
root.addEventListener('pointerover', (e) => {
  const el = (e.target as HTMLElement).closest('button');
  if (el && el !== hovered && e.pointerType === 'mouse') sfx('hover');
  hovered = el;
});
addEventListener('keydown', (e) => keyHandler?.(e));
