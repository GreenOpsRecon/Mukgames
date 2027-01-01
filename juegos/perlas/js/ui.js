/* HUD, tienda y ventanas. */
import * as L from './logic.js';
export const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const ico = n => `<img src="assets/icons/${n}.webp" alt="">`;
const F = L.fmt;
export const full = n => Math.floor(n).toLocaleString('es-ES',{useGrouping:'always'});
export const clock = s => { const h = Math.floor(s/3600), m = Math.floor(s%3600/60); return (h?h+' h ':'')+m+' min'; };

export function toast(icon, title, sub='') {
  const t = el('div','toast', `${ico(icon)}<div><b>${title}</b><span>${sub}</span></div>`);
  $('toasts').appendChild(t); setTimeout(()=>t.remove(), 3600);
  while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
}
export function modal(html, buttons) {
  $('modalBody').innerHTML = html; $('modalBtns').innerHTML = '';
  for (const [label, fn, cls] of buttons) {
    const b = el('button','btn '+(cls||''), label);
    b.onclick = () => { $('modal').hidden = true; fn && fn(); };
    $('modalBtns').appendChild(b);
  }
  $('modal').hidden = false;
}

/* game: { s, st(), changed(kind,id), api para ajustes } */
export function createShop(game) {
  let tab = 'tools', sig = '';
  const live = [];
  function card(icon, title, sub, price, { done, locked, can, click } = {}) {
    const b = el('button','card'+(done?' done':''), `${ico(icon)}<span class="mid"><b>${title}</b><small>${sub}</small></span><span class="right"></span>`);
    const right = b.querySelector('.right');
    right.innerHTML = done ? `<span class="tag">${done}</span>` : price!=null ? `<span class="price">${ico('oyster')}${F(price)}</span>` : '';
    if (locked) b.classList.add('locked');
    if (click) b.onclick = () => { if (click() !== false) render(); };
    if (can) live.push(() => b.classList.toggle('no', !can()));
    $('shopBody').appendChild(b); return b;
  }
  const head = t => $('shopBody').appendChild(el('h3','',t));
  const buy = (kind,id) => () => { if (!L.buy(game.s,kind,id)) return false; game.changed(kind,id); };
  const pages = {
    tools() {
      const s = game.s; let shownLocked = false;
      for (const t of L.TOOLS) {
        if (s.tools[t.id]) card(t.icon, t.name, t.desc, null, { done: s.tool===t.id ? 'En uso' : 'Usar', click: () => { s.tool = t.id; game.changed('equip'); } });
        else if (!shownLocked) { shownLocked = true; card(t.icon, t.name, t.desc, t.cost, { can:()=>s.bank>=t.cost, click:buy('tool',t.id) }); }
        else card(t.icon, '???', 'Compra la herramienta anterior para descubrirla.', null, { locked:true });
      }
    },
    gear() {
      const s = game.s, b = L.BAGS[s.bag+1];
      head(`Recipiente: ${L.BAGS[s.bag].name} (${full(L.BAGS[s.bag].cap)} ostras)`);
      if (b) card(b.icon, b.name, `Caben ${full(b.cap)} ostras antes de volver al cofre.`, b.cost, { can:()=>s.bank>=b.cost, click:buy('bag') });
      card(L.TUBE.icon, L.TUBE.name, L.TUBE.desc, L.TUBE.cost, { done:s.tube?'✓':null, can:()=>s.tube||s.bank>=L.TUBE.cost, click:s.tube?null:buy('tube') });
      head('Mejoras');
      for (const u of L.UPGRADES) {
        const lv = s.up[u.id], max = lv>=u.max;
        card(u.icon, `${u.name} <i>${lv}/${u.max}</i>`, u.desc, max?null:L.upCost(s,u), { done:max?'Máx.':null, can:()=>max||s.bank>=L.upCost(s,u), click:max?null:buy('up',u.id) });
      }
    },
    helpers() {
      const s = game.s, st = game.st();
      const max = s.crabs>=L.CRAB.max;
      card(L.CRAB.icon, `${L.CRAB.name} <i>${s.crabs}/${L.CRAB.max}</i>`, `${L.CRAB.desc} <u>+${F(L.CRAB.rate*st.value)}/s</u>`, max?null:L.crabCost(s), { done:max?'Máx.':null, can:()=>max||s.bank>=L.crabCost(s), click:max?null:buy('crab') });
      head('Producción automática');
      for (const b of L.BUILDINGS)
        card(b.icon, `${b.name} <i>${s.build[b.id]}</i>`, `${b.desc} <u>+${F(st.building[b.id])}/s</u>`, L.buildCost(s,b), { can:()=>s.bank>=L.buildCost(s,b), click:buy('build',b.id) });
    },
    zones() {
      const s = game.s;
      L.ZONES.forEach((z,i) => {
        const sub = `Cada ostra vale <u>×${z.mult}</u>.`;
        if (i<=s.maxZone) card('compass', z.name, sub, null, { done:s.zone===i?'Estás aquí':'Viajar', click:()=>{ L.buy(s,'zone',i); game.changed('zone'); } });
        else if (i===s.maxZone+1) card('compass', z.name, sub, z.cost, { can:()=>s.bank>=z.cost, click:buy('zone',i) });
        else card('compass', '???', 'Aguas aún más profundas.', null, { locked:true });
      });
    },
    ach() {
      const s = game.s;
      $('shopBody').appendChild(el('p','note',`${Object.keys(s.ach).length} de ${L.ACH.length} logros. Cada uno da +2 % de valor.`));
      for (const [id,name] of L.ACH) card('trophy', name, s.ach[id]?'Conseguido':'Pendiente', null, { done:s.ach[id]?'✓':null, locked:!s.ach[id] });
    },
    options() {
      const s = game.s, box = el('div','box'); $('shopBody').appendChild(box);
      const info = el('p'); box.appendChild(info);
      live.push(() => info.innerHTML = `Perlas depositadas en total: <b>${full(s.total)}</b><br>Ostras abiertas: <b>${full(s.opened)}</b><br>Ostras doradas: <b>${s.golden}</b><br>Tiempo jugado: <b>${clock(s.time)}</b>`);
      const add = (label, fn, cls='') => { const b = el('button','btn '+cls, label); b.onclick = fn; box.appendChild(b); return b; };
      add(s.sound?'Sonido: sí':'Sonido: no', () => { game.toggleSound(); render(); });
      add(game.high()?'Gráficos: altos':'Gráficos: rápidos', () => { game.toggleQuality(); render(); });
      const ta = el('textarea'); ta.placeholder='Código de partida'; ta.setAttribute('aria-label','Código de partida'); box.appendChild(ta);
      add('Exportar partida', () => { ta.value = game.exportSave(); ta.select(); navigator.clipboard?.writeText(ta.value).then(()=>toast('oyster','Código copiado')).catch(()=>{}); });
      add('Importar partida', () => { if (game.importSave(ta.value)) { toast('oyster','Partida cargada'); render(); } else toast('blowfish','Código no válido','Comprueba que está entero.'); });
      add('Borrar partida', () => modal('<h2>¿Borrar la partida?</h2><p>Se pierde todo y no se puede deshacer.</p>', [['Cancelar',null,'ghost'],['Borrar',()=>{ game.reset(); render(); },'danger']]), 'danger');
    },
  };
  function render() {
    const y = $('shopBody').scrollTop;
    live.length = 0; $('shopBody').innerHTML = '';
    pages[tab](); $('shopBank').textContent = F(game.s.bank);
    document.querySelectorAll('#shopTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab===tab));
    live.forEach(f=>f()); $('shopBody').scrollTop = y;
  }
  document.querySelectorAll('#shopTabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; $('shopBody').scrollTop = 0; render(); });
  return {
    get open() { return !$('shop').hidden; },
    show(t) { if (t) tab = t; $('shop').hidden = false; render(); },
    hide() { $('shop').hidden = true; },
    tick() { if (!this.open) return; $('shopBank').textContent = F(game.s.bank); live.forEach(f=>f()); },
  };
}

/* Lo próximo que merece la pena comprar */
export function nextGoal(s) {
  const o = [];
  const t = L.TOOLS.find(t => !s.tools[t.id]); if (t) o.push([t.name, t.cost]);
  const b = L.BAGS[s.bag+1]; if (b) o.push([b.name, b.cost]);
  const z = L.ZONES[s.maxZone+1]; if (z) o.push([z.name, z.cost]);
  o.sort((a,b)=>a[1]-b[1]);
  return o[0];
}
