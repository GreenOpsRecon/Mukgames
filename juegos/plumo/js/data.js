/* Plumo: Islas del Cielo — configuración, contenido y guardado */
(function () {
  'use strict';
  const P = (window.PLUMO = window.PLUMO || {});

  P.CFG = {
    groundY: 288,          // suelo del área de juego (píxeles lógicos)
    gravity: 820,          // px/s²
    flap: -238,            // px/s
    maxFall: 310,
    radius: 7,             // hitbox del pájaro (algo menor que el dibujo)
    speedStart: 80, speedMax: 128,
    gapStart: 98, gapMin: 70,
    spacingStart: 138, spacingMin: 122,
    biomeEvery: 12,        // puntos entre cambios de ambiente
    step: 1 / 120          // paso fijo de simulación
  };

  // Dificultad en función de la puntuación (0 → 1 de forma suave)
  P.difficulty = function (score) {
    const t = 1 - Math.exp(-score / 30);
    const C = P.CFG;
    return {
      speed: C.speedStart + (C.speedMax - C.speedStart) * t,
      gap: C.gapStart - (C.gapStart - C.gapMin) * t,
      spacing: C.spacingStart - (C.spacingStart - C.spacingMin) * t,
      bob: score >= 18 ? Math.min(9, (score - 18) * 0.35 + 3) : 0
    };
  };

  P.SKINS = [
    { id: 'plumo', name: 'Plumo', desc: 'El explorador original.', cost: 0,
      body: '#35c7c0', shade: '#1d8a9c', light: '#8ff0dc', belly: '#fff0c9', wing: '#2aa6b0', tip: '#eafff8', beak: '#ffa733', acc: 'scarf', accColor: '#ff5a5f', trail: ['#ffffff', '#bdf5ee'] },
    { id: 'menta', name: 'Brote', desc: 'Huele a bosque recién llovido.', cost: 30,
      body: '#7ed957', shade: '#41994a', light: '#c9f77f', belly: '#fbffd6', wing: '#57b84c', tip: '#efffc2', beak: '#f0932b', acc: 'leaf', accColor: '#2f9e44', trail: ['#c9f77f', '#7ed957'] },
    { id: 'brasa', name: 'Brasa', desc: 'Deja chispas al volar.', cost: 80,
      body: '#ff6b3d', shade: '#c22f3a', light: '#ffb04f', belly: '#ffe39a', wing: '#e8452f', tip: '#ffd35c', beak: '#ffd35c', acc: 'flame', accColor: '#ffd35c', trail: ['#ffd35c', '#ff6b3d', '#c22f3a'] },
    { id: 'nieve', name: 'Copo', desc: 'Abrigado para las cumbres.', cost: 120,
      body: '#e8f4ff', shade: '#9bb8e0', light: '#ffffff', belly: '#ffffff', wing: '#b9d3f4', tip: '#ffffff', beak: '#ff9f43', acc: 'beanie', accColor: '#4f6fe0', trail: ['#ffffff', '#cfe4ff'] },
    { id: 'robo', name: 'Tuerca', desc: 'Aleteo de precisión.', cost: 200,
      body: '#aab6c8', shade: '#616d86', light: '#dfe7f2', belly: '#cbd5e4', wing: '#7d8aa3', tip: '#57f2ff', beak: '#ffcc33', acc: 'antenna', accColor: '#57f2ff', trail: ['#57f2ff', '#aab6c8'] },
    { id: 'noctis', name: 'Noctis', desc: 'Premio: 20 puntos en una partida.', score: 20,
      body: '#6b4fc4', shade: '#3b2a7a', light: '#a48bf0', belly: '#d9ccff', wing: '#4f37a0', tip: '#ffe66d', beak: '#ffb347', acc: 'moon', accColor: '#ffe66d', trail: ['#ffe66d', '#a48bf0'] },
    { id: 'dorado', name: 'Rey Sol', desc: 'Premio: 40 puntos en una partida.', score: 40,
      body: '#ffd23f', shade: '#c9841c', light: '#fff3a0', belly: '#fff8d6', wing: '#f0ad23', tip: '#ffffff', beak: '#e8552f', acc: 'crown', accColor: '#ffe45c', trail: ['#ffffff', '#ffd23f'] },
    { id: 'aurora', name: 'Aurora', desc: 'Premio: 60 puntos u 8 logros.', score: 60, ach: 8,
      body: '#ff7ac8', shade: '#8a4fd0', light: '#8ff7ff', belly: '#fff0fb', wing: '#6fd8f0', tip: '#baffc9', beak: '#ffd166', acc: 'scarf', accColor: '#7cffb2', trail: ['#ff7ac8', '#8ff7ff', '#baffc9', '#ffe66d'] }
  ];

  P.ACHIEVEMENTS = [
    { id: 'first', name: 'Primer vuelo', desc: 'Supera tu primer obstáculo', gems: 3, test: (s, r) => r.score >= 1 },
    { id: 's10', name: 'Explorador', desc: 'Consigue 10 puntos', gems: 8, test: (s, r) => r.score >= 10 },
    { id: 's25', name: 'Cartógrafo', desc: 'Consigue 25 puntos', gems: 15, test: (s, r) => r.score >= 25 },
    { id: 's50', name: 'Leyenda alada', desc: 'Consigue 50 puntos', gems: 30, test: (s, r) => r.score >= 50 },
    { id: 's100', name: 'Señor del cielo', desc: 'Consigue 100 puntos', gems: 80, test: (s, r) => r.score >= 100 },
    { id: 'gem1', name: 'Algo brilla', desc: 'Recoge tu primera gema', gems: 3, test: (s) => s.stats.gems >= 1 },
    { id: 'gem50', name: 'Coleccionista', desc: 'Recoge 50 gemas en total', gems: 20, test: (s) => s.stats.gems >= 50 },
    { id: 'near', name: 'Al filo', desc: '5 pasadas rozando en una partida', gems: 12, test: (s, r) => r.near >= 5 },
    { id: 'night', name: 'Noctámbulo', desc: 'Llega a volar de noche', gems: 12, test: (s, r) => r.score >= 24 },
    { id: 'p10', name: 'Perseverante', desc: 'Juega 10 partidas', gems: 10, test: (s) => s.stats.runs >= 10 },
    { id: 't500', name: 'Gran travesía', desc: 'Suma 500 puntos en total', gems: 30, test: (s) => s.stats.total >= 500 },
    { id: 'skin4', name: 'Guardarropa', desc: 'Desbloquea 4 aspectos', gems: 15, test: (s) => s.skins.length >= 4 }
  ];

  P.MEDALS = [
    { min: 50, name: 'CRISTAL', color: '#8ff7ff', bonus: 25 },
    { min: 30, name: 'ORO', color: '#ffd23f', bonus: 12 },
    { min: 20, name: 'PLATA', color: '#d7e2f2', bonus: 7 },
    { min: 10, name: 'BRONCE', color: '#e09050', bonus: 3 }
  ];

  /* ---------- Guardado (LocalStorage, tolerante a fallos) ---------- */
  const KEY = 'plumo.save.v1';
  function defaults() {
    return {
      best: 0, gems: 0, skin: 'plumo', skins: ['plumo'], ach: [],
      stats: { runs: 0, gems: 0, total: 0 },
      opts: { music: true, sfx: true, shake: true }
    };
  }
  function load() {
    const d = defaults();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw && typeof raw === 'object') {
        const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
        d.best = num(raw.best);
        d.gems = num(raw.gems);
        if (Array.isArray(raw.skins)) d.skins = P.SKINS.map((k) => k.id).filter((id) => id === 'plumo' || raw.skins.includes(id));
        if (d.skins.includes(raw.skin)) d.skin = raw.skin;
        if (Array.isArray(raw.ach)) d.ach = P.ACHIEVEMENTS.map((a) => a.id).filter((id) => raw.ach.includes(id));
        if (raw.stats) for (const k in d.stats) d.stats[k] = num(raw.stats[k]);
        if (raw.opts) for (const k in d.opts) if (typeof raw.opts[k] === 'boolean') d.opts[k] = raw.opts[k];
      }
    } catch (e) { /* almacenamiento no disponible: se juega sin guardar */ }
    return d;
  }

  P.save = load();
  P.persist = function () {
    try { localStorage.setItem(KEY, JSON.stringify(P.save)); } catch (e) { /* ignorar */ }
  };
  P.resetSave = function () {
    const opts = P.save.opts;
    P.save = defaults();
    P.save.opts = opts;
    P.persist();
  };

  // Desbloquea logros y aspectos de premio. Devuelve los avisos a mostrar.
  P.checkProgress = function (run) {
    const s = P.save, news = [];
    const unlockSkins = () => {
      for (const k of P.SKINS) {
        if (s.skins.includes(k.id) || !k.score) continue;
        if (Math.max(s.best, run.score) >= k.score || (k.ach && s.ach.length >= k.ach)) {
          s.skins.push(k.id);
          news.push({ title: '¡NUEVO ASPECTO!', text: k.name });
        }
      }
    };
    unlockSkins();
    for (const a of P.ACHIEVEMENTS) {
      if (s.ach.includes(a.id) || !a.test(s, run)) continue;
      s.ach.push(a.id);
      s.gems += a.gems;
      news.push({ title: 'LOGRO  +' + a.gems + ' gemas', text: a.name });
    }
    unlockSkins();
    if (news.length) P.persist();
    return news;
  };
})();
