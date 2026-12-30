/** Teclado (WASD/flechas) y joystick táctil. */
const keys = new Set<string>();
const stick = { x: 0, y: 0 };
let ability = false;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];

export const input = {
  onPause: () => {},
  vector(): { x: number; y: number } {
    const k = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
    const x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft');
    const y = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp');
    return x || y ? { x, y } : stick;
  },
  setStick(x: number, y: number): void { stick.x = x; stick.y = y; },
  pressAbility(): void { ability = true; },
  consumeAbility(): boolean { const a = ability; ability = false; return a; },
  reset(): void { keys.clear(); stick.x = stick.y = 0; ability = false; },
};

addEventListener('keydown', (e) => {
  if (MOVE.includes(e.code) || e.code === 'Space') { e.preventDefault(); }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) input.onPause(); return; }
  if (e.code === 'Space' && !e.repeat) ability = true;
  keys.add(e.code);
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => input.reset());
