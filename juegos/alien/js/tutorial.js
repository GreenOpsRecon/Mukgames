// Tutorial: Zuri acompaña la primera partida. Cada paso mira el estado real del juego, señala lo siguiente que hay que
// tocar y avanza solo cuando se ha hecho; por eso se puede recargar la página a mitad sin perder el hilo.
// El paso actual viaja con la partida en settings.tutorial (0 = terminado, omitido o partida anterior al tutorial).
import { G, settings } from './core.js';
import { V } from './gfx.js';
import { $, el, btn, UI, canPay, clock, toast } from './kit.js';
import { Audio } from './audio.js';

const v = () => G.view, n0 = () => v().settings.tutorial, cat = k => v().buildings.filter(b => G.c.bd[b.def].category === k), q = s => document.querySelector(s), top = () => UI.top?.root, won = () => v().planets[0].missions[0].stars > 0;
let A, node, sig = '', still = 0, seen = null, at = 0, from = null, fought = false, coach = 0, muted = false;

// ---- Ayudas para señalar ------------------------------------------------------------------------------------------
/** Botón de la barra inferior; antes cierra lo que lo tape. */
function dock(id, text) { const h = A.hud; if (UI.busy) return { on: top().querySelector('header .btn'), text: 'Cierra esta ventana para seguir.' }; if (A.village.placing) { A.village.cancel(); return {}; } if (h.sel) h.unpick(); return { on: q('.d-' + id), text }; }
const inside = s => top()?.querySelector(s);
/** Construir un edificio: abrir el menú, elegir pestaña y tarjeta, y colocarlo. */
function make(def, tab, intro, card) {
  if (A.village.placing) { const ok = A.hud.ok; return { on: ok, near: q('.ctx:not([hidden])'), free: 1, text: ok.disabled ? 'Ahí no cabe. Arrástralo hasta que el suelo se ponga verde.' : 'Arrastra el edificio donde más te guste y pulsa Colocar.' }; }
  const c = inside(`[data-t="build:${def}"]`); if (c) return { on: c, text: card }; const g = inside(`[data-t="tab:${tab}"]`); if (g) return { on: g, text: 'Está en esta pestaña.' }; return dock('build', intro);
}
/** Elegir un edificio en la aldea y pulsar su acción principal. */
function visit(kind, text, action) {
  const b = cat(kind)[0], w = b && A.village.views.get(b.id); if (!w) return {}; if (UI.busy) return dock(); const h = A.hud; if (h.sel?.id === b.id) return { on: q('.ctx .btn.pink'), text: action }; if (h.sel) { h.pick(w); return {}; } if (seen !== w.id + '|' + n0()) { seen = w.id + '|' + n0(); A.village.focus(w.root.position, innerWidth < innerHeight ? 34 : 26); }
  return { world: w, text };
}
const work = b => ({ free: 1, text: ['Las obras tardan un poco. Mientras, mueve la vista y explora tu isla. Faltan ', clock(b.busy, 'cyan b'), '.'] });

// ---- Pasos -------------------------------------------------------------------------------------------------------------
const STEPS = [
  { say: () => ({ happy: 1, next: '¡Vamos!', text: '¡Hola, Domador! Soy Zuri. Esta isla flotante es tu nuevo hogar, y dos huevos alienígenas esperan a que los despiertes. ¿Me sigues?' }) },
  { done: () => from && from.distanceTo(A.village.pos) + Math.abs(from.y0 - A.village.dist) * .4 > 3, say: () => { if (!from) { from = A.village.pos.clone(); from.y0 = A.village.dist; } return { free: 1, text: matchMedia('(pointer:coarse)').matches ? 'Arrastra con un dedo para recorrer la isla y pellizca con dos para acercarte. ¡Pruébalo!' : 'Arrastra con el ratón para recorrer la isla y usa la rueda para acercarte. ¡Pruébalo!' }; } },
  { done: () => cat('habitat').length > 0, skip: () => !canPay(G.c.bd.habitat_nature.cost), say: () => make('habitat_nature', 'habitat', 'Toda criatura necesita un hogar. Abre el menú Construir.', 'El Jardín Simbionte es perfecto para criaturas de Naturaleza. ¡Elígelo!') },
  { done: () => cat('incubator').length > 0, skip: () => !canPay(G.c.bd.incubator.cost), say: () => make('incubator', 'genetics', '¡Qué bonito! Ahora, algo para dar calor a los huevos. Vuelve a Construir.', 'La Incubadora Estelar: aquí nacerán todos tus aliens.') },
  { done: () => v().quests.every(x => x.id !== 'm01' || x.claimed), say: () => { const x = v().quests.find(y => y.id === 'm01'), b = cat('habitat')[0]; if (x.progress < 1) return b?.busy > 0 ? work(b) : { free: 1, text: 'Un momento…' }; if (UI.busy || A.village.placing || A.hud.sel) return dock('quest'); return { on: q('.quest .btn'), text: '¡Objetivo cumplido! Aquí verás siempre tu misión actual. Reclama la recompensa.' }; } },
  { done: () => v().creatures.length > 0 || v().eggs.some(e => e.incubator), skip: () => !v().eggs.length, say: () => { const b = cat('incubator')[0]; if (b.busy > 0 && !b.level) return UI.busy ? dock() : work(b); const homes = cat('habitat').map(x => G.c.bd[x.def].element), e = v().eggs.find(x => G.c.sp[x.species].elements.some(y => homes.includes(y))) ?? v().eggs[0], n = inside(`[data-t="egg:${e.id}"]`); return n ? { on: n, text: 'Elige este huevo para ponerlo a incubar.' } : visit('incubator', '¡La incubadora está lista! Tócala.', 'Pulsa Incubar para abrirla.'); } },
  { done: () => v().creatures.length > 0, say: () => { const e = v().eggs.find(x => x.incubator); if (!e) return {}; const n = inside(`[data-t="hatch:${e.id}"]`); if (!n) return visit('incubator', 'Vuelve a la incubadora.', 'Pulsa Incubar para ver el huevo.'); return e.readyAt <= v().now ? { on: n, happy: 1, text: '¡Se está moviendo! Pulsa Eclosionar para conocer a tu primer alien.' } : { on: n, text: 'Tardará un minuto… o gasta un cristal para terminar al instante. ¡Esta vez merece la pena!' }; } },
  { done: () => v().creatures.some(c => c.habitat), skip: () => { const c = v().creatures[0]; return c && !cat('habitat').some(b => G.c.sp[c.species].elements.includes(G.c.bd[b.def].element)); }, say: () => { const n = inside('[data-t="home"]') ?? inside('[data-t="movein"]'); if (n) return { on: n, happy: 1, text: '¡Es adorable! Dale un hogar: en su hábitat vivirá feliz y producirá créditos.' }; const b = cat('habitat')[0]; if (b.busy > 0 && !b.level) return UI.busy ? dock() : work(b); return visit('habitat', 'Toca el hábitat para instalar a tu criatura.', 'Pulsa Entrar.'); } },
  { say: () => { if (UI.busy || A.hud.sel) return dock(); const b = cat('habitat')[0]; return { world: A.village.views.get(b.id), next: 'Entendido', text: 'Con el tiempo aparecerán monedas sobre los hábitats. Tócalas para recogerlas: con créditos construyes, mejoras y compras alimento.' }; } },
  { done: () => won() || fought, skip: () => v().wallet.energy < 4 || !v().creatures.length, say: () => { const go = inside('.foot .btn'), m = inside('[data-t="mission:0"]'), p = inside('[data-t="planet:0"]'), g = inside('[data-t="tab:campaign"]'); return go ? { on: go, text: 'Tu equipo puede llevar hasta tres criaturas. De momento, con una basta. ¡A combatir!' } : m ? { on: m, text: 'La primera misión. Cada combate gasta un poco de energía, que se recupera sola.' } : p ? { on: p, text: 'Verdalis es el planeta más cercano. ¡Viajemos allí!' } : g ? { on: g, text: 'Entra en Campaña.' } : dock('map', '¿Lista tu criatura para su primer combate? Abre el Mapa.'); } },
  { say: () => { if (UI.busy || A.hud.sel) return dock(); return { on: q('.dock'), next: 'Siguiente', text: 'En Colección alimentas y evolucionas a tus aliens, y en la Tienda encontrarás más huevos. Pronto te esperarán también la Arena y los eventos.' }; } },
  { say: () => ({ happy: 1, next: '¡A jugar!', text: 'Sigue la misión de la esquina y no te perderás. Más adelante combinarás ADN para crear especies nuevas y abrirás las islas que ves alrededor. ¡El universo es tuyo, Domador!' }) },
];
/** Explicaciones durante el primer combate. */
function duel(b) {
  const end = b.hud.querySelector('.results .btn'); if (end) { fought = true; return { on: end, happy: b.st.won, text: b.st.won ? '¡Victoria! Tus criaturas ganan experiencia y tú, recompensas. Volvamos a casa.' : 'Esta vez no ha podido ser, pero tu criatura ha aprendido. Súbela de nivel y vuelve a intentarlo.' }; }
  const box = $('bskills'); if (!b.order || box.hidden || b.auto) return null; const n = b.st.turns; if (coach === 0) return { on: box.querySelector('.sk'), next: 'Entendido', text: 'Cada carta es un ataque, con su elemento y su daño. Si pone «Muy eficaz», ¡aprovéchalo! El color del rival te da pistas.' };
  if (coach === 1) { from = n; coach = 2; } if (coach === 2) { if (n !== from) coach = 3; else return { on: box.querySelector('.skill:not(:disabled)'), text: 'Empieza con el ataque básico: no gasta nada y carga energía.' }; }
  if (coach === 3) return { on: box.querySelector('.skill.ult'), next: 'Seguir', text: 'Los ataques especiales gastan energía. Cuando reúnas bastante, lanza la Definitiva: es la más poderosa.' };
  if (coach === 4 && box.querySelector('.swapb')) return { on: box.querySelector('.swapb'), next: '¡Listo!', text: 'Con Relevo cambias de criatura para buscar ventaja. Gasta el turno, así que elige bien.' }; return null;
}

// ---- Dibujo ------------------------------------------------------------------------------------------------------------
function rect(s) {
  if (s.world) { const w = s.world, p = w.root.position, [x, y] = A.village.screen(V(p.x, w.height * .4, p.z)), [x2] = A.village.screen(V(p.x + w.size[0] * .62, 0, p.z)), r = Math.max(46, Math.abs(x2 - x) * 1.05); return { left: x - r, top: y - r, width: r * 2, height: r * 2, round: 1 }; }
  if (!s.on?.isConnected) return null; const r = s.on.getBoundingClientRect(); return r.width ? { left: r.left - 7, top: r.top - 7, width: r.width + 14, height: r.height + 14 } : null;
}
const px = n => n.toFixed(1) + 'px';
function place(s) {
  let r = rect(s); const W = innerWidth, H = innerHeight, [ring, , a, b, c, d] = node.children, bub = node.bub; ring.hidden = !r; node.classList.toggle('dimmed', !r && !s.free); node.classList.toggle('free', !!s.free);
  if (r) { const l = Math.max(2, r.left), t = Math.max(2, r.top), w = Math.min(W - 2, r.left + r.width) - l, h = Math.min(H - 2, r.top + r.height) - t; Object.assign(ring.style, { left: px(l), top: px(t), width: px(w), height: px(h), borderRadius: r.round ? '50%' : '20px' }); for (const [n, x, y, q1, q2] of [[a, 0, 0, W, t], [b, 0, t + h, W, H - t - h], [c, 0, t, l, h], [d, l + w, t, W - l - w, h]]) Object.assign(n.style, { left: px(x), top: px(y), width: px(Math.max(0, q1)), height: px(Math.max(0, q2)) }); }
  else for (const n of [a, b, c, d]) Object.assign(n.style, { left: '0', top: '0', width: n === a ? '100%' : '0', height: n === a ? '100%' : '0' });
  const w = bub.offsetWidth, h = bub.offsetHeight, up = W < H; let x = (W - w) / 2, y = r ? 0 : H - h - (up ? 120 : 40);
  const z = s.near?.getBoundingClientRect(); if (z?.width) r = { left: z.left, top: z.top, width: z.width, height: z.height }; if (r) { const gap = H < 480 ? 8 : 18, under = r.top + r.height + gap, over = r.top - h - gap; x = r.left + r.width / 2 - w / 2; y = under + h < H - 4 && (r.top < H * .45 || over < 60) ? under : over > 2 ? over : under + h < H - 4 ? under : null; if (y == null) { y = Math.min(H - h - 10, Math.max(60, r.top)); x = r.left > W / 2 ? r.left - w - 18 : r.left + r.width + 18; if (x < 4 || x + w > W - 4) y = r.top + r.height / 2 > H / 2 ? 4 : H - h - 4; } }
  bub.style.transform = `translate(${px(Math.max(8, Math.min(W - w - 8, x)))},${px(Math.max(4, y))})`;
}
function show(s, key) {
  if (!node) { node = el('div.tut', el('div.tring'), el('div.speech'), el('i'), el('i'), el('i'), el('i')); node.bub = node.children[1]; $('screens').after(node); }
  node.hidden = false; const id = key + '|' + [s.text].flat().map(x => typeof x === 'string' ? x : '').join(''); if (id !== sig) {
    sig = id; Audio.play('tap'); node.bub.replaceChildren(el('i.zuri' + (s.happy ? '.happy' : '')), el('div.col', el('b.who', 'Zuri'), el('p', { role: 'status' }, s.text), el('div.row', el('button.skip', { type: 'button', onclick: ask }, 'Saltar tutorial'), el('i.spring'), s.next ? btn(s.next, next, { c: 'pink', icon: 'g_play' }) : null)));
    node.bub.classList.remove('pop'); void node.bub.offsetWidth; node.bub.classList.add('pop'); s.on?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }
  place(s);
}
function hide() { if (node && !node.hidden) { node.hidden = true; sig = ''; } }
function ask() { const b = node.bub.querySelector('.skip'); if (b.dataset.sure) return finish(true); b.dataset.sure = 1; b.textContent = '¿Saltar? Pulsa otra vez'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Saltar tutorial'; } }, 3500); }
function next() { if (A.battle) coach++; else step(v().settings.tutorial + 1); }
function step(n) { from = null; coach = 0; if (n > STEPS.length) return finish(); settings({ tutorial: n }); }
function finish(skipped) { settings({ tutorial: 0 }); hide(); document.body.classList.remove('learn'); if (skipped) toast('Tutorial omitido. Puedes repetirlo desde Ajustes.', 'g_gear'); else { Audio.play('levelup'); toast('¡Tutorial completado!', 'g_party', 'gold'); } }
export const begin = () => { fought = false; coach = 0; from = null; sig = ''; settings({ tutorial: 1 }); };

/** Se llama en cada fotograma con la escena actual. */
export function update(ctx) { try { run(ctx); } catch (e) { console.error('tutorial', e); hide(); if (v()?.settings.tutorial) step(v().settings.tutorial + 1); } }
function run(ctx) {
  const n = v()?.settings.tutorial | 0, on = n > 0 && G.playing && (ctx.village && ctx.hud || ctx.battle) && !ctx.changing && !q('.reveal'); document.body.classList.toggle('learn', !!on && !ctx.battle); if (!on) return hide(); const t = performance.now(); if (t - at < 70) return; at = t; A = ctx;
  if (A.battle) { if (n !== 10) return hide(); const s = duel(A.battle); return s ? show(s, 'b' + coach) : hide(); }
  const s = STEPS[n - 1]; if (!s) return finish(); if (s.done?.() || s.skip?.()) { if (++still > 4 || !s.done?.()) { still = 0; step(n + 1); } return; } still = 0;
  const x = s.say(); x.text ? show(x, n) : hide();
}
