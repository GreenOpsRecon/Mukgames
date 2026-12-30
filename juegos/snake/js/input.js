/* Teclado, gestos táctiles y cruceta. */
(function () {
  const KEYS = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right'
  };
  const SWIPE = 18; // píxeles

  SNK.bindInput = function ({ surface, pad, onDirection, onAction }) {
    window.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (KEYS[e.code]) {
        e.preventDefault();
        if (!e.repeat) onDirection(KEYS[e.code]);
        return;
      }
      if (e.repeat) return;
      // Sobre un botón enfocado, Enter y Espacio ya generan su propio clic.
      if ((e.code === 'Enter' || e.code === 'Space') && e.target.closest && e.target.closest('button')) return;
      const action = { Space: 'pause', KeyP: 'pause', Escape: 'pause', Enter: 'confirm', KeyM: 'sound' }[e.code];
      if (action) { e.preventDefault(); onAction(action); }
    });

    let start = null;
    surface.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || e.target.closest('button, .screen')) return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    });
    surface.addEventListener('pointermove', e => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
      onDirection(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      start = { x: e.clientX, y: e.clientY, id: e.pointerId }; // permite encadenar giros
    });
    const end = () => { start = null; };
    surface.addEventListener('pointerup', end);
    surface.addEventListener('pointercancel', end);

    pad.querySelectorAll('button[data-dir]').forEach(btn => {
      const release = () => btn.classList.remove('is-down');
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        btn.classList.add('is-down');
        onDirection(btn.dataset.dir);
        if (navigator.vibrate) navigator.vibrate(8);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, release));
      btn.addEventListener('contextmenu', e => e.preventDefault());
    });
  };
})();
