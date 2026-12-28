// Mandos de la aldea: recursos, objetivo actual, accesos y acciones del edificio elegido.
import { G, act } from './core.js';
import { V, burst } from './gfx.js';
import { $, el, icon, btn, t, bar, cost, num, short, live, clock, now, UI, toast, error, done, sure, resName, low } from './kit.js';
import { Audio } from './audio.js';
import * as S from './screens.js';
import * as L from './life.js';

export class Hud {
  constructor(vil) {
    this.v = vil; const R = ['credits', 'food', 'energy', 'materials', 'crystals', 'dna']; this.res = {}; this.dots = {};
    const pill = r => { const n = el('b'); this.res[r] = { n, shown: G.view.wallet[r] || 0 }; return el('div.pill.r-' + r, { title: resName(r) }, icon(r, 24), n); };
    const dock = (id, text, ic, c, open) => el('button.dk.d-' + id, { type: 'button', onclick: () => { Audio.play('tap'); open(); } }, el('span.face', { style: { '--c': c } }, icon(ic, 46), this.dots[id] = el('i.dot', { hidden: true })), el('small', text));
    this.root = el('div.hud', el('div.top', el('div.pill.lvl', this.lvl = el('b.badge'), this.xp = bar(0, 1, 'cyan')), el('div.res', R.map(pill)), btn('', () => S.options(true), { icon: 'g_gear', c: 'dark', title: 'Ajustes' })), this.quest = el('div.quest'),
      this.dock = el('nav.dock', dock('quest', 'Misiones', 'g_scroll', '#3f6fe8', S.quests), dock('coll', 'Colección', 'g_book', '#2a9d7e', S.collection), dock('bag', 'Inventario', 'g_bag', '#a5662a', S.bag), dock('shop', 'Tienda', 'g_cart', '#c98a10', S.shop), dock('arena', 'Arena', 'g_trophy', '#c93d60', S.arena), dock('map', 'Mapa', 'g_planet', '#6a50ea', () => S.sector()), dock('build', 'Construir', 'g_build', '#1d92b5', () => S.build())), this.side = el('nav.side', dock('ev', 'Eventos', 'g_party', '#b8439a', L.events)),
      this.ctx = el('div.ctx', { hidden: true }), this.place = el('div.ctx', { hidden: true }, t('Arrastra para mover', 'dim hint'), btn('Girar', () => vil.rotate(), { icon: 'g_rotate', c: 'violet' }), btn('Cancelar', () => vil.cancel(), { icon: 'g_close', c: 'red' }), this.ok = btn('Colocar', () => vil.confirm(), { icon: 'g_check', c: 'green' })));
    $('ui').prepend(this.root); vil.on = { pick: b => this.pick(b), none: () => this.unpick(), ghost: ok => { this.ok.disabled = !ok; }, mode: () => this.mode(), zone: z => S.zone(z) }; this.refresh();
  }
  mode() { const p = this.v.placing; this.place.hidden = !p; this.dock.hidden = p; this.quest.hidden = this.side.hidden = p; this.ctx.hidden = true; this.sel = null; }
  refresh() {
    const v = G.view; if (!v) return; this.lvl.textContent = v.level; this.xp.firstChild.style.width = Math.min(100, v.xp / v.xpNeed * 100) + '%'; this.xp.title = `Comandante nivel ${v.level}: ${num(v.xp)}/${num(v.xpNeed)}`;
    this.dots.quest.hidden = !v.quests.some(q => !q.claimed && q.progress >= G.c.qu[q.id].count); this.dots.ev.hidden = !L.eventsReady(); this.dots.map.hidden = !v.expeditions.some(e => e.readyAt <= v.now); this.dots.coll.hidden = !v.creatures.some(c => !c.habitat && S.cat('habitat').some(b => b.level && G.c.sp[c.species].elements.includes(S.def(b).element) && v.creatures.filter(x => x.habitat === b.id).length < b.pop));
    const q = v.quests.find(x => G.c.qu[x.id].type === 'main' && !x.claimed), sig = q ? q.id + q.progress : ''; if (sig !== this.sig) { this.sig = sig; if (!q) this.quest.replaceChildren(); else { const d = G.c.qu[q.id], ok = q.progress >= d.count; this.quest.replaceChildren(el('div.row.ttl', icon('g_scroll', 20, 'var(--gold)'), el('b', d.title)), t(S.hint(d), 'dim'), bar(q.progress, d.count, ok ? 'green' : 'violet'), el('div.row.pay', cost(d.rewards, false, 18), el('i.spring'), ok ? btn('Reclamar', () => done(act('Progress.Claim', q.id), 'Recompensa recibida', 'levelup'), { c: 'gold' }) : btn('Ir', () => S.guide(d), { icon: 'g_play', c: 'cyan' }))); } }
    const can = v.zones.filter(z => z.can && !z.open).map(z => z.id); if (this.can) for (const id of can) if (!this.can.includes(id)) toast(`Ya puedes abrir ${G.c.zones.find(z => z.id === id).name}`, 'g_star', 'gold'); this.can = can; if (this.sel) { if (!v.buildings.some(b => b.id === this.sel.id)) this.unpick(); else this.context(); }
  }
  pick(b) {
    const r = b.pending(); if (r === 'food') { const res = L.harvest(b.b); if (res.ok) { burst(V(0, 1.2, 0).add(b.root.position), '#9bee5a', 26, 4); this.float(b, '+' + num(res.value.food), 'food'); } } else if (r && r !== 'egg') { const res = S.collect(b.b); if (res.ok) { burst(V(0, b.height + .6, 0).add(b.root.position), '#ffd36e', 18, 4); this.float(b, '+' + num(res.value), r); } }
    else if (r === 'egg') { S.building(b.id); return; } this.v.select(b); this.sel = b; this.csig = ''; this.context(); this.dock.hidden = true; this.ctx.hidden = false; if (!r) Audio.play('tap');
  }
  unpick() { this.sel = null; if (this.v.sel) this.v.select(null); this.ctx.hidden = true; this.dock.hidden = this.v.placing; }
  context() {
    const w = this.sel, b = w.b, d = w.def, busy = b.busy > 0, n = G.view.creatures.filter(c => c.habitat === b.id).length, sig = [b.id, b.level, busy, n, b.crop?.id].join(); if (sig === this.csig) return; this.csig = sig;
    const sub = busy ? (b.level ? 'Mejorando' : 'En construcción') : d.category === 'obstacle' ? ['Al despejar: ', cost(d.rewards, false, 18)] : d.category === 'farm' && b.crop ? [G.c.crop[b.crop.id].name + ' · ', clock(b.crop.readyAt, 'cyan b')] : d.category === 'habitat' ? `Nivel ${b.level} · ${n}/${b.pop} criaturas` : d.maxLevel > 1 ? `Nivel ${b.level}` : 'Decoración', [go, ic] = { arena: ['Competir', 'g_trophy'], portal: ['Viajar', 'g_planet'], incubator: ['Incubar', 'egg'], genelab: ['Combinar', 'dna'], habitat: ['Entrar', 'g_home'], farm: ['Cultivar', 'g_leaf'] }[d.category] ?? ['Abrir', 'g_play'], big = d.maxLevel > 1 && b.level > 0;
    this.ctx.replaceChildren(...[el('div.col.name', el('b', d.name), el('span.dim', sub, busy ? [' · ', clock(b.busy, 'cyan b')] : null)), big ? btn(go, () => d.category === 'arena' ? S.arena() : d.category === 'portal' ? S.sector('explore') : S.building(b.id), { icon: ic, c: 'pink' }) : null, d.category === 'obstacle' ? btn('Despejar', () => this.clear(w), { icon: 'g_shovel', c: 'green' }).also(x => x.append(cost(d.cost, true, 18))) : null, big && ['arena', 'portal'].includes(d.category) ? btn('', () => S.building(b.id), { icon: 'g_up', c: 'violet', title: 'Mejorar' }) : null,
      d.category === 'obstacle' ? null : btn('', () => this.v.move(w), { icon: 'g_move', c: 'violet', title: 'Mover' }), d.removable !== false ? sure('', '¿Quitar?', () => { const r = act('Village.Remove', b.id); if (!r.ok) return error(r.error); Audio.play('build'); this.unpick(); }, { icon: 'g_trash', c: 'dark', title: 'Quitar' }) : null, btn('', () => this.unpick(), { icon: 'g_close', c: 'dark', title: 'Cerrar' })].filter(Boolean));
  }
  clear(w) { const r = act('Village.Clear', w.b.id); if (!r.ok) return error(r.error); const at = w.root.position.clone(); burst(at.setY(.8), '#d5daea', 40, 5); Audio.play('build'); this.unpick(); for (const [k, n] of Object.entries(r.value)) toast(`+${num(n)} ${low(k)}`, k, 'gold'); }
  float(b, text, ic) { const [x, y] = this.v.screen(V(0, b.height + 1, 0).add(b.root.position)), n = el('div.float', { style: { left: x + 'px', top: y + 'px' } }, icon(ic, 32), text); this.root.append(n); setTimeout(() => n.remove(), 950); }
  frame(dt) { for (const [k, r] of Object.entries(this.res)) { const v = G.view.wallet[k] || 0; r.shown = Math.abs(v - r.shown) < 1 ? v : r.shown + (v - r.shown) * Math.min(1, dt * 7); const n = Math.round(r.shown), s = (innerWidth < 760 ? short(n) : num(n)) + (k === 'energy' && innerWidth >= 760 ? '/' + G.c.energyCap : ''); if (s !== r.last) r.n.textContent = r.last = s; } }
  dispose() { this.root.remove(); }
}
