/** Menú principal, personajes, colección, laboratorio y ajustes. */
import { ACHIEVEMENTS, BIOMES, BIOME, CHARACTERS, CHARACTER, ENEMIES, ITEMS, META, RARITY_COLORS, RARITY_NAMES, STAT_INFO, SYNERGIES, TAG_NAMES, WEAPONS, fmtStat } from '../data/content';
import { applyVolumes, sfx } from '../core/audio';
import { buyMeta, isUnlocked, metaCost, persist, progressOf, resetSave, save } from '../core/save';
import { paintGround } from '../art/world';
import { enemyCanvas, heroCanvas, weaponCanvas } from '../art/textures';
import type { Mods, StatKey } from '../types';
import { enemyImg, heroImg, icon, screen, weaponImg } from './dom';

export interface MenuApi { play(char: string, biome: string): void; resume(): void; }
let api: MenuApi;
export function initMenu(a: MenuApi): void { api = a; }

export const modList = (m: Mods) => (Object.keys(m) as StatKey[]).map((k) => `<li class="${m[k]! > 0 ? 'up' : 'down'}">${fmtStat(k, m[k]!)}</li>`).join('');
const clockStr = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export { clockStr };

// ------------------------------------------------------------------ fondo animado
function backdrop(canvas: HTMLCanvasElement): () => void {
  const c = canvas.getContext('2d')!;
  const biome = BIOME[save.last.biome] ?? BIOMES[0];
  const ground = paintGround(biome, 1400, 900, 0.6, 5);
  const hero = [heroCanvas(save.last.character, 'idle'), heroCanvas(save.last.character, 'w0'), heroCanvas(save.last.character, 'blink')];
  const foes = ['blorp', 'zip', 'gelo', 'mutante', 'blorp', 'bum', 'gelin', 'mole', biome.exclusive].map((id, i) => ({
    f: [enemyCanvas(id, 0), enemyCanvas(id, 1)], a: i / 9 * Math.PI * 2, d: 0.34 + (i % 3) * 0.07, s: 0.8 + (i % 2) * 0.2,
  }));
  const guns = ['pistola', 'espada', 'rayo', 'sierra', 'ballesta', 'cohete'].map(weaponCanvas);
  const sparks = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), v: 0.02 + Math.random() * 0.05, r: 1 + Math.random() * 3 }));
  let raf = 0;
  const draw = (ms: number) => {
    raf = requestAnimationFrame(draw);
    const t = ms / 1000, dpr = Math.min(2, devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const k = Math.max(w / ground.width, h / ground.height) * 1.12;
    c.drawImage(ground, (w - ground.width * k) / 2 + Math.sin(t * 0.13) * 20, (h - ground.height * k) / 2 + Math.cos(t * 0.11) * 14, ground.width * k, ground.height * k);
    const shade = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.1, w / 2, h / 2, Math.max(w, h) * 0.7);
    shade.addColorStop(0, 'rgba(24,10,48,.15)'); shade.addColorStop(1, 'rgba(16,6,34,.88)');
    c.fillStyle = shade; c.fillRect(0, 0, w, h);
    const portrait = h > w * 0.9;
    const cx = portrait ? w * 0.5 : w * 0.68, cy = portrait ? h * 0.29 : h * 0.56;
    const u = portrait ? Math.min(w / 540, h / 1100) : Math.min(w / 1100, h / 640);
    const items = [
      ...foes.map((e, i) => {
        const a = e.a + t * 0.12, d = e.d * 900 * u + Math.sin(t * 2 + i) * 10;
        return { img: e.f[Math.floor(t * 4 + i) % 2], x: cx + Math.cos(a) * d * 0.95, y: cy + Math.sin(a) * d * 0.62, s: e.s * u * 0.9, flip: Math.cos(a) > 0, hero: false };
      }),
      { img: hero[t % 4 < 0.15 ? 2 : Math.floor(t * 3) % 6 === 0 ? 1 : 0], x: cx, y: cy + Math.sin(t * 3) * 5 * u, s: 2.1 * u, flip: false, hero: true },
    ].sort((a, b) => a.y - b.y);
    for (const it of items) {
      const iw = it.img.width / 2 * it.s, ih = it.img.height / 2 * it.s;
      c.fillStyle = 'rgba(10,4,22,.35)'; c.beginPath(); c.ellipse(it.x, it.y + ih * 0.38, iw * 0.34, ih * 0.1, 0, 0, Math.PI * 2); c.fill();
      c.save(); c.translate(it.x, it.y);
      const sq = 1 + Math.sin(t * 5 + it.x * 0.02) * 0.025;
      c.scale((it.flip ? -1 : 1) * sq, 2 - sq);
      c.drawImage(it.img, -iw / 2, -ih / 2, iw, ih);
      c.restore();
      if (it.hero) guns.forEach((g, i) => {
        const a = i / guns.length * Math.PI * 2 + t * 0.6;
        c.save(); c.translate(it.x + Math.cos(a) * 120 * u, it.y + Math.sin(a) * 92 * u + Math.sin(t * 4 + i) * 4);
        c.rotate(a); if (Math.cos(a) < 0) c.scale(1, -1);
        const s = g.width / 2 * u * 1.2;
        c.drawImage(g, -s / 2, -s / 2, s, s); c.restore();
      });
    }
    c.fillStyle = '#' + biome.particle.toString(16).padStart(6, '0');
    for (const p of sparks) {
      const y = ((p.y - t * p.v) % 1 + 1) % 1;
      c.globalAlpha = 0.6; c.beginPath(); c.arc(p.x * w + Math.sin(t + p.r * 9) * 14, y * h, p.r, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
  };
  raf = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(raf);
}

export function mainMenu(): void {
  const t = save.totals;
  let stop = () => {};
  screen('menu', `
    <canvas class="bg"></canvas>
    <div class="menu-col">
      <h1 class="logo" aria-label="Void Survivors"><span>VOID</span><span>SURVIVORS</span></h1>
      <nav>
        ${save.run ? `<button class="btn big green" data-a="resume">CONTINUAR <small>Ronda ${save.run.wave} · ${CHARACTER[save.run.char].name}</small></button>` : ''}
        <button class="btn big" data-a="play">PLAY</button>
        <button class="btn" data-a="chars">CHARACTERS</button>
        <button class="btn" data-a="collection">COLLECTION</button>
        <button class="btn" data-a="settings">SETTINGS</button>
        <button class="btn blue" data-a="more">MORE GAMES</button>
      </nav>
      <div class="chips"><button class="chip" data-a="lab">${icon('egg', 'gemi')} ${save.crystals} cristales · Laboratorio</button><span class="chip">${icon('trophy', 'gemi')} Récord: ronda ${t.bestWave}</span></div>
    </div>`, {
    play: () => characterSelect('play'),
    resume: () => api.resume(),
    chars: () => characterSelect('browse'),
    collection: () => collection('armas'),
    settings: () => settings(() => mainMenu()),
    lab: () => lab(),
    more: () => { (window.top ?? window).location.href = new URL('../../index.html', location.href).href; },
  }, (e) => { if (e.code === 'Enter' && document.activeElement === document.body) characterSelect('play'); }, () => stop());
  stop = backdrop(document.querySelector<HTMLCanvasElement>('.menu .bg')!);
}

const head = (title: string, extra = '') => `<header class="head"><button class="btn small" data-a="back">← Volver</button><h2>${title}</h2><div class="extra">${extra}</div></header>`;

export function characterSelect(mode: 'play' | 'browse', sel = save.last.character, biome = save.last.biome): void {
  const c = CHARACTER[sel] ?? CHARACTERS[0];
  const open = isUnlocked(c.id);
  const ach = c.unlock && ACHIEVEMENTS.find((a) => a.id === c.unlock!.achievement);
  const rec = save.records[c.id];
  if (!BIOMES.some((b) => b.id === biome && b.unlockWave <= save.totals.bestWave)) biome = 'llanura';
  screen('select', `
    ${head(mode === 'play' ? 'Elige superviviente' : 'Personajes')}
    <div class="body scroll">
      <div class="roster">${CHARACTERS.map((h) => `<button class="pick ${h.id === c.id ? 'on' : ''} ${isUnlocked(h.id) ? '' : 'locked'}" data-a="char" data-v="${h.id}">${heroImg(h.id, 'por')}<b>${h.name}</b>${isUnlocked(h.id) ? '' : icon('lock', 'lk')}</button>`).join('')}</div>
      <div class="detail panel">
        <div class="stagebox" style="--c:#${c.color.toString(16).padStart(6, '0')}">${heroImg(c.id, 'big-hero' + (open ? '' : ' locked'))}</div>
        <div class="info">
          <h3>${c.name}</h3><em>${c.title}</em><p>${c.desc}</p>
          <ul class="mods">${c.pros.map((p) => `<li class="up">${p}</li>`).join('')}${c.cons.map((p) => `<li class="down">${p}</li>`).join('')}</ul>
          <div class="row">${icon(c.ability.id)}<div><b>${c.ability.name}</b> <small>(${c.ability.cd}s)</small><br><span>${c.ability.desc}</span></div></div>
          <div class="row">${c.weapons.map((w) => weaponImg(w)).join('')}<div><b>Arma inicial</b><br><span>${c.weapons.map((w) => WEAPONS.find((x) => x.id === w)!.name).join(' + ')}</span></div></div>
          ${rec ? `<p class="rec">${icon('trophy', 'gemi')} Mejor: ronda ${rec.wave} · ${rec.kills} bajas · ${clockStr(rec.time)}</p>` : ''}
          ${!open && ach ? `<p class="lockmsg">${icon('lock', 'gemi')} ${ach.desc} (${progressOf(ach)}/${ach.goal})</p>` : ''}
        </div>
      </div>
      <h4>Bioma</h4>
      <div class="biomes">${BIOMES.map((b) => {
        const ok = b.unlockWave <= save.totals.bestWave;
        return `<button class="biome ${b.id === biome ? 'on' : ''}" style="--g:${b.ground[0]};--a:${b.accent}" data-a="biome" data-v="${b.id}" ${ok ? '' : 'disabled'}>${enemyImg(b.exclusive)}<b>${b.name}</b><small>${ok ? b.desc : 'Llega a la ronda ' + b.unlockWave}</small></button>`;
      }).join('')}</div>
    </div>
    <footer><button class="btn big" data-a="go" ${open ? '' : 'disabled'}>${open ? '¡A SOBREVIVIR!' : 'BLOQUEADO'}</button></footer>`, {
    back: () => mainMenu(),
    char: (v) => characterSelect(mode, v, biome),
    biome: (v) => characterSelect(mode, c.id, v),
    go: () => { if (save.run && !confirm('Hay una partida guardada. ¿Empezar una nueva y descartarla?')) return; api.play(c.id, biome); },
  }, (e) => { if (e.code === 'Escape') mainMenu(); });
}

export function collection(tab: string): void {
  const tabs: [string, string][] = [['armas', 'Armas'], ['objetos', 'Objetos'], ['enemigos', 'Bestiario'], ['sinergias', 'Sinergias'], ['logros', 'Logros'], ['datos', 'Estadísticas']];
  let body = '';
  if (tab === 'armas') body = WEAPONS.map((w) => `<div class="card">${weaponImg(w.id, 'cimg')}<b>${w.name}</b><span>${w.desc}</span><small>${w.tags.map((t) => TAG_NAMES[t]).join(' · ')}</small><small>Daño ${w.dmg} · Cadencia ${w.cd}s · Alcance ${w.range}<br>Crítico +${w.crit}% · Retroceso ${w.knock} · Proyectiles ${w.count}</small></div>`).join('');
  if (tab === 'objetos') body = ITEMS.map((i) => `<div class="card" style="--r:${RARITY_COLORS[i.rarity]}">${icon(i.icon, 'cimg')}<b>${i.name}</b><em>${RARITY_NAMES[i.rarity]}</em><ul class="mods">${modList(i.mods)}</ul><span>${i.desc}</span></div>`).join('');
  if (tab === 'enemigos') body = ENEMIES.map((e) => save.seen.includes(e.id)
    ? `<div class="card">${enemyImg(e.id, 'cimg')}<b>${e.name}</b><span>${e.desc}</span><small>Vida ${e.hp} · Daño ${e.dmg} · Velocidad ${e.speed} · Botín ${e.mats}</small></div>`
    : `<div class="card unseen">${enemyImg(e.id, 'cimg')}<b>???</b><span>Aún no lo has visto.</span></div>`).join('');
  if (tab === 'sinergias') body = SYNERGIES.map((s) => `<div class="card">${icon(s.icon, 'cimg')}<b>${s.name}</b>${s.steps.map((st) => `<small>${st.n} ${s.unit}:</small><ul class="mods">${modList(st.mods)}</ul>`).join('')}</div>`).join('');
  if (tab === 'logros') body = ACHIEVEMENTS.map((a) => {
    const done = save.achievements.includes(a.id), who = CHARACTERS.find((c) => c.unlock?.achievement === a.id);
    return `<div class="card ${done ? 'done' : ''}">${icon(done ? 'trophy' : 'lock', 'cimg')}<b>${a.name}</b><span>${a.desc}</span><div class="bar"><i style="width:${progressOf(a) / a.goal * 100}%"></i></div><small>${progressOf(a)}/${a.goal} · +${a.reward} cristales${who ? ' · desbloquea a ' + who.name : ''}</small></div>`;
  }).join('');
  if (tab === 'datos') {
    const t = save.totals;
    body = ([['Partidas', t.runs], ['Victorias', t.wins], ['Mejor ronda', t.bestWave], ['Mejor nivel', t.bestLevel], ['Enemigos eliminados', t.kills], ['Jefes derrotados', t.bosses], ['Áureos cazados', t.golden], ['Materiales recogidos', t.mats], ['Daño total', Math.round(t.damage)], ['Tiempo jugado', clockStr(t.time)]] as const)
      .map(([n, v]) => `<div class="card stat"><b>${v}</b><span>${n}</span></div>`).join('');
  }
  screen('collection', `${head('Colección')}
    <div class="tabs">${tabs.map(([id, n]) => `<button class="${id === tab ? 'on' : ''}" data-a="tab" data-v="${id}">${n}</button>`).join('')}</div>
    <div class="body scroll"><div class="cards">${body}</div></div>`, { back: () => mainMenu(), tab: (v) => collection(v) }, (e) => { if (e.code === 'Escape') mainMenu(); });
}

function lab(): void {
  screen('lab', `${head('Laboratorio', `<span class="chip">${icon('egg', 'gemi')} ${save.crystals}</span>`)}
    <p class="sub">Mejoras permanentes. Ganas cristales al terminar partidas y al conseguir logros.</p>
    <div class="body scroll"><div class="cards">${META.map((m) => {
      const lv = save.meta[m.id] ?? 0, max = lv >= m.max;
      return `<div class="card">${icon(m.icon, 'cimg')}<b>${m.name}</b><span>${fmtStat(m.stat, m.per)} por nivel</span><div class="pips">${Array.from({ length: m.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div><small>Ahora: ${lv ? fmtStat(m.stat, m.per * lv) : STAT_INFO[m.stat].name + ' +0'}</small><button class="btn small ${max ? '' : 'green'}" data-a="buy" data-v="${m.id}" ${max || save.crystals < metaCost(m.id) ? 'disabled' : ''}>${max ? 'Al máximo' : `Comprar · ${metaCost(m.id)}`}</button></div>`;
    }).join('')}</div></div>`, { back: () => mainMenu(), buy: (v) => { if (buyMeta(v)) { sfx('buy'); lab(); } } }, (e) => { if (e.code === 'Escape') mainMenu(); });
}

export function settings(back: () => void, canReset = true): void {
  const s = save.settings;
  const toggle = (k: 'shake' | 'numbers' | 'fps', label: string) => `<div class="opt"><span>${label}</span><button class="btn small ${s[k] ? 'green' : ''}" data-a="toggle" data-v="${k}">${s[k] ? 'Sí' : 'No'}</button></div>`;
  screen('settings', `${head('Ajustes')}
    <div class="body scroll"><div class="panel form">
      <div class="opt"><label for="music">Música</label><input id="music" type="range" min="0" max="1" step="0.05" value="${s.music}"></div>
      <div class="opt"><label for="sfx">Efectos</label><input id="sfx" type="range" min="0" max="1" step="0.05" value="${s.sfx}"></div>
      ${toggle('shake', 'Temblor de pantalla')}${toggle('numbers', 'Números de daño')}${toggle('fps', 'Mostrar FPS')}
      <div class="opt"><span>Calidad de efectos</span><button class="btn small blue" data-a="quality">${s.quality === 'auto' ? 'Automática' : s.quality === 'alta' ? 'Alta' : 'Baja'}</button></div>
      <div class="opt"><span>Pantalla completa</span><button class="btn small blue" data-a="full">Alternar</button></div>
      <div class="opt"><span>Controles</span><small>WASD / flechas: mover · ESPACIO: habilidad · ESC: pausa · Táctil: arrastra para moverte</small></div>
      ${canReset ? '<button class="btn small red" data-a="reset">Borrar todo el progreso</button>' : ''}
    </div></div>`, {
    back,
    toggle: (k) => { const key = k as 'shake'; s[key] = !s[key]; persist(); settings(back, canReset); },
    quality: () => { s.quality = s.quality === 'auto' ? 'alta' : s.quality === 'alta' ? 'baja' : 'auto'; persist(); settings(back, canReset); },
    full: () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.(); },
    reset: () => { if (confirm('Se borrarán récords, desbloqueos y mejoras. ¿Seguro?')) { resetSave(); mainMenu(); } },
  }, (e) => { if (e.code === 'Escape') back(); });
  for (const id of ['music', 'sfx'] as const) {
    const el = document.getElementById(id) as HTMLInputElement;
    el.oninput = () => { s[id] = Number(el.value); applyVolumes(); persist(); };
    el.onchange = () => sfx('gem');
  }
}
