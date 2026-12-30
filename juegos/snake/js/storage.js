/* LocalStorage tolerante a fallos (modo privado, iframes restringidos…). */
(function () {
  const KEYS = { best: 'snake.best', muted: 'snake.muted' };
  const read = key => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* sin persistencia */ } };

  SNK.storage = {
    getBest() { const n = parseInt(read(KEYS.best), 10); return Number.isFinite(n) && n > 0 ? n : 0; },
    setBest(n) { write(KEYS.best, String(n)); },
    getMuted() { return read(KEYS.muted) === '1'; },
    setMuted(m) { write(KEYS.muted, m ? '1' : '0'); }
  };
})();
