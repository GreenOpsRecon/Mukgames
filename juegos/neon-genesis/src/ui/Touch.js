// Controles táctiles: joystick (izquierda), cámara arrastrando (derecha) y botones de acción.
export const isTouch = () => matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);

const CSS = `
body{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:none}
#touch{position:fixed;inset:0;z-index:15;display:none;touch-action:none}
#touch.on{display:block}
#touch .tb{position:absolute;width:52px;height:52px;border-radius:50%;border:2px solid var(--c,#35d8ff);background:rgba(8,6,28,.55);color:#fff;display:flex;align-items:center;justify-content:center;font:800 11px system-ui;touch-action:none;text-align:center}
#touch .tb.sm{width:42px;height:42px;font-size:10px}
#touch .tb.ic{font-size:19px}
#touch .tb.down{background:var(--c,#35d8ff);color:#000}
#touch .tb.off{opacity:.35}
#touch .joy{position:absolute;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(255,255,255,.07);pointer-events:none;left:calc(84px + env(safe-area-inset-left));top:calc(100% - 84px)}
#touch .joy i{position:absolute;left:33px;top:33px;width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.55)}
#touch.cine>:not(.skip){display:none}
#touch .skip{right:14px;bottom:14px;width:auto;border-radius:30px;padding:0 18px;display:none}
#touch.cine .skip{display:flex}
body.touch #lock-hint,body.touch #hud-skills,body.touch #hud-weapon,body.touch #hud-partner,body.touch #hud-info,body.touch #hud-quest,body.touch #crosshair~#lock-hint{display:none!important}
body.touch #hud-char{transform:scale(.55);transform-origin:left top;left:8px;top:6px}
body.touch #hud-map{transform:scale(.55);transform-origin:right top;right:8px;top:6px}
body.touch #hud-combo{top:130px;right:14px}
body.touch #prompt{bottom:54%}
body.touch .screen{overflow:auto;justify-content:safe center;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y}
body.touch #dialogue{top:58px;bottom:auto;width:min(520px,56vw);min-height:0;padding:10px 16px}
@media (orientation:portrait){#touch .tb.menu{top:134px!important}body.touch #dialogue{top:186px;width:92vw}}
@media (max-height:520px){body.touch .screen>*{zoom:.68;flex-shrink:0}body.touch #dialogue .tx{font-size:14px;min-height:40px}}
`;

export function initTouch(game) {
  if (!isTouch()) return;
  const inp = game.input;
  inp.touch = { x: 0, y: 0 };
  inp.locked = true;                 // en móvil no hay bloqueo de puntero
  inp.requestLock = () => {};
  inp.exitLock = () => {};
  document.body.classList.add('touch');
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
  const root = Object.assign(document.createElement('div'), { id: 'touch' });
  document.body.appendChild(root);
  const joy = Object.assign(document.createElement('div'), { className: 'joy', innerHTML: '<i></i>' });
  root.appendChild(joy);
  const knob = joy.firstChild;

  let moveId = null, ox = 0, oy = 0;
  const looks = new Map();
  const look = (e) => {
    const l = looks.get(e.pointerId); if (!l) return;
    inp.lookDX += (e.clientX - l[0]) * 2.4; inp.lookDY += (e.clientY - l[1]) * 1.9;
    l[0] = e.clientX; l[1] = e.clientY;
  };
  const stopMove = () => { moveId = null; inp.touch.x = inp.touch.y = 0; knob.style.transform = ''; joy.style.left = ''; joy.style.top = ''; };

  root.addEventListener('pointerdown', (e) => {
    e.preventDefault(); game.audio.init();
    if (e.target !== root) return;
    root.setPointerCapture(e.pointerId);
    if (e.clientX < innerWidth * 0.45 && moveId === null) { moveId = e.pointerId; ox = e.clientX; oy = e.clientY; joy.style.left = ox + 'px'; joy.style.top = oy + 'px'; }
    else looks.set(e.pointerId, [e.clientX, e.clientY]);
  });
  root.addEventListener('pointermove', (e) => {
    if (e.pointerId === moveId) {
      let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy);
      if (d > 48) { dx *= 48 / d; dy *= 48 / d; }
      knob.style.transform = `translate(${dx}px,${dy}px)`; inp.touch.x = dx / 48; inp.touch.y = -dy / 48;
    } else look(e);
  });
  const end = (e) => { if (e.pointerId === moveId) stopMove(); looks.delete(e.pointerId); };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
  // Evita que el navegador genere clics de ratón falsos a partir del toque
  root.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

  const held = new Set();
  const button = (label, action, pos, cls = '', drag = false) => {
    const b = Object.assign(document.createElement('div'), { className: 'tb ' + cls, textContent: label });
    Object.assign(b.style, pos); b.dataset.a = action; root.appendChild(b);
    let id = null;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); id = e.pointerId; b.setPointerCapture(id); b.classList.add('down');
      if (drag) looks.set(id, [e.clientX, e.clientY]);
      held.add(action); inp._press(action);
    });
    if (drag) b.addEventListener('pointermove', (e) => { e.stopPropagation(); look(e); });
    const up = (e) => { if (e.pointerId !== id) return; looks.delete(id); id = null; b.classList.remove('down'); held.delete(action); inp._release(action); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    return b;
  };
  const R = (r, b) => ({ right: `calc(${r}px + env(safe-area-inset-right))`, bottom: `calc(${b}px + env(safe-area-inset-bottom))` });
  button('FUEGO', 'fire', { ...R(20, 24), width: '76px', height: '76px' }, '', true);
  button('SALTO', 'jump', R(108, 14));
  button('DASH', 'dash', R(112, 76));
  button('GOLPE', 'melee', R(48, 112));
  button('PARAR', 'block', R(170, 30), 'sm');
  button('BAJAR', 'slide', R(174, 84), 'sm');
  const skills = [1, 2, 3, 4].map((n, i) => button(String(n), 'skill' + n, R(12 + i * 48, 174), 'sm ic'));
  skills.push(button('X', 'ult', R(204, 174), 'sm ic'));
  button('ARMA', 'weaponNext', R(108, 138), 'sm');
  button('USAR', 'interact', R(170, 134), 'sm');
  button('CAMBIO', 'switch', { left: 'calc(10px + env(safe-area-inset-left))', top: '80px' }, 'sm');
  button('➕', 'useHeal', { left: '60px', top: '80px' }, 'sm ic');
  button('⚡', 'useEnergy', { left: '110px', top: '80px' }, 'sm ic');
  [['⏸', 'pause'], ['🗺', 'map'], ['📋', 'quests'], ['🎒', 'inventory'], ['⬆', 'upgrades']].forEach(([t, a], i) =>
    button(t, a, { left: `calc(50% + ${(i - 2) * 46 - 21}px)`, top: '8px' }, 'sm ic menu'));
  button('Saltar ▶', 'jump', {}, 'sm skip');

  // Tocar el cuadro de diálogo avanza el texto
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('#dialogue')) { inp._press('interact'); setTimeout(() => inp._release('interact'), 60); }
  });

  let was = false;
  const tick = () => {
    requestAnimationFrame(tick);
    const cine = !!game.cinematics?.playing;
    const on = game.state === 'playing' && !game.ui.screen;
    if (was && !on) { stopMove(); looks.clear(); for (const a of held) inp._release(a); held.clear(); root.querySelectorAll('.down').forEach((b) => b.classList.remove('down')); }
    was = on;
    root.classList.toggle('on', on);
    root.classList.toggle('cine', cine);
    if (on) game.ui.skillEls.slice(1).forEach((s, i) => {
      const b = skills[i]; if (!b) return;
      const ic = s.querySelector('.ic').textContent; if (b.textContent !== ic) b.textContent = ic;
      b.classList.toggle('off', !s.classList.contains('ready'));
    });
  };
  tick();
}
