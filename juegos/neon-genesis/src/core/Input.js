// Entrada unificada: teclado + ratón + mando -> acciones lógicas.
const KEYMAP = {
  KeyW: 'forward', KeyS: 'back', KeyA: 'left', KeyD: 'right',
  Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash',
  ControlLeft: 'slide', KeyC: 'slide',
  KeyV: 'melee', KeyE: 'interact', Tab: 'switch',
  KeyQ: 'skill1', KeyF: 'skill2', KeyR: 'skill3', KeyG: 'skill4', KeyX: 'ult',
  Digit1: 'weapon1', Digit2: 'weapon2', Digit3: 'weapon3',
  Digit4: 'weapon4', Digit5: 'weapon5', Digit6: 'weapon6',
  Escape: 'pause', KeyP: 'pause', KeyM: 'map', KeyJ: 'quests', KeyI: 'inventory', KeyU: 'upgrades',
  Enter: 'confirm', KeyH: 'useHeal', KeyN: 'useEnergy',
};
const LOOK_KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.padDown = new Set();
    this.hit = new Set();      // acciones pulsadas este frame
    this.lookDX = 0; this.lookDY = 0;
    this.padPrev = [];
    this.lookKeys = new Set();
    this.locked = false; this.freeLook = false;
    this.enabled = true;
    this.onPointerLockChange = null;
    this.usingPad = false;
    this._bind();
  }
  _press(a) { if (!this.down.has(a)) this.hit.add(a); this.down.add(a); }
  _release(a) { this.down.delete(a); }
  _bind() {
    addEventListener('keydown', (e) => {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.code === 'Tab') e.preventDefault();
      if (e.repeat) return;
      if (LOOK_KEYS[e.code]) { this.lookKeys.add(e.code); return; }
      const a = KEYMAP[e.code]; if (a) { this._press(a); this.usingPad = false; }
    });
    addEventListener('keyup', (e) => {
      this.lookKeys.delete(e.code);
      const a = KEYMAP[e.code]; if (a) this._release(a);
    });
    addEventListener('blur', () => { this.down.clear(); this.lookKeys.clear(); });
    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) this._press('fire');
      if (e.button === 2) this._press('block');
    });
    addEventListener('mouseup', (e) => {
      if (e.button === 0) this._release('fire');
      if (e.button === 2) this._release('block');
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      if (this.locked || this.freeLook) { this.lookDX += e.movementX; this.lookDY += e.movementY; this.usingPad = false; }
    });
    addEventListener('wheel', (e) => {
      if (!this.enabled) return;
      this.hit.add(e.deltaY > 0 ? 'weaponNext' : 'weaponPrev');
    }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      this.onPointerLockChange?.(this.locked);
    });
  }
  requestLock() { try { const p = this.canvas.requestPointerLock?.(); p?.catch?.(() => {}); } catch (e) { /* iframe sin permiso */ } }
  exitLock() { if (document.pointerLockElement) document.exitPointerLock(); }
  isDown(a) { return this.enabled && (this.down.has(a) || this.padDown.has(a)); }
  pressed(a) { return this.enabled && this.hit.has(a); }
  /** Eje de movimiento (x derecha, y adelante) ya normalizado. */
  move() {
    let x = 0, y = 0;
    if (this.isDown('forward')) y += 1; if (this.isDown('back')) y -= 1;
    if (this.isDown('right')) x += 1;   if (this.isDown('left')) x -= 1;
    if (this.pad) { x += this.pad.lx; y -= this.pad.ly; }
    if (this.touch) { x += this.touch.x; y += this.touch.y; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }
  look() {
    let dx = this.lookDX, dy = this.lookDY;
    for (const k of this.lookKeys) { dx += LOOK_KEYS[k][0] * 9; dy += LOOK_KEYS[k][1] * 9; }
    if (this.pad) { dx += this.pad.rx * 14; dy += this.pad.ry * 14; }
    return { dx, dy };
  }
  /** Se llama al comienzo de cada frame para leer el mando. */
  poll() {
    this.pad = null;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = [...pads].find((p) => p && p.connected);
    if (!gp) return;
    const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v);
    this.pad = { lx: dz(gp.axes[0] || 0), ly: dz(gp.axes[1] || 0), rx: dz(gp.axes[2] || 0), ry: dz(gp.axes[3] || 0) };
    const B = (i) => !!gp.buttons[i]?.pressed;
    const map = { jump: 0, dash: 1, melee: 2, interact: 3, skill1: 4, skill2: 5, block: 6, fire: 7, map: 8, pause: 9,
      slide: 10, ult: 11, switch: 12, skill3: 13, weaponPrev: 14, weaponNext: 15 };
    for (const [a, i] of Object.entries(map)) {
      const now = B(i), was = this.padPrev[i];
      if (now && !was) { this.hit.add(a); this.usingPad = true; }
      if (a === 'fire' || a === 'block' || a === 'slide') { now ? this.padDown.add(a) : this.padDown.delete(a); }
      this.padPrev[i] = now;
    }
  }
  /** Fin de frame: limpia pulsaciones y movimiento del ratón. */
  endFrame() { this.hit.clear(); this.lookDX = 0; this.lookDY = 0; }
}
