// Reglas del juego (C#) compiladas a WebAssembly. Esta capa solo traduce llamadas y guarda la partida.
const KEY = 'xenoverse-save', BACK = KEY + '-bak';
let B, content;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch { /* sin almacenamiento */ } } };
const listeners = new Set();
export const G = { view: null, shift: 0, volatile: false, playing: false, warning: null, get c() { return content; }, on(f) { listeners.add(f); return () => listeners.delete(f); } };

export async function boot(progress) {
  const [mod, text] = await Promise.all([import('../w/dotnet.js'), fetch('content.json').then(r => r.text())]);
  const raw = JSON.parse(text);
  const rt = await mod.dotnet.withModuleConfig({ onDownloadResourceProgress: (n, of) => progress?.(n / Math.max(1, of)) }).create();
  B = (await rt.getAssemblyExports('Web.dll')).Bridge; B.Boot(text);
  const by = l => Object.fromEntries(l.map(x => [x.id, x]));
  content = { ...raw.elements, ...raw.skills, ...raw.species, ...raw.buildings, ...raw.progression, ...raw.campaign, ...raw.features };
  content.el = by(content.elements); content.st = by(content.statuses); content.sk = by(content.skills); content.sp = by(content.species); content.bd = by(content.buildings); content.ra = by(content.rarities); content.re = by(content.research); content.it = by(content.items); content.qu = by(content.quests); content.pl = by(content.planets); content.crop = by(content.crops); content.echo = Object.fromEntries(content.echoes.map(x => [x.rarity, x]));
  content.raIndex = id => content.rarities.findIndex(r => r.id === id);
  G.saved = store.get(KEY);
  if (G.saved && !tryLoad(G.saved)) { G.warning = 'La partida guardada no se podía leer.'; G.saved = store.get(BACK); if (G.saved && tryLoad(G.saved)) G.warning = 'Se ha recuperado la copia de respaldo de tu partida.'; else G.saved = null; }
  if (!G.saved) B.New(Date.now()); refresh(); // partida en pausa: da sentido a los ajustes del menú
}
function tryLoad(text) { try { const o = JSON.parse(text); const e = B.Load(o.save, o.shift || 0); if (e != null) return false; G.shift = o.shift || 0; G.gid = o.gid || 'local'; return true; } catch { return false; } }

export function refresh() { G.view = JSON.parse(B.View()); return G.view; }
function emit(events) { if (events.length) for (const f of [...listeners]) f(events); }
export function save() { const text = JSON.stringify({ gid: G.gid, at: Date.now(), shift: G.shift, save: B.Save() }); const old = store.get(KEY); if (old) store.set(BACK, old); G.volatile = !store.set(KEY, text); G.saved = text; G.onSave?.(); }
/** Identidad y fecha de una partida guardada, o null si no lo es. */
export function info(text) { try { const o = JSON.parse(text); return o?.save ? { gid: o.gid || 'local', at: o.at || 0 } : null; } catch { return null; } }
/** Sustituye la partida de este navegador por otra copia válida. */
export function adopt(text) { if (!tryLoad(text)) { if (G.saved) tryLoad(G.saved); return false; } store.set(KEY, text); G.saved = text; refresh(); return true; }
export function newGame() { const s = G.view?.settings; G.shift = 0; G.gid = Math.random().toString(36).slice(2); B.New(Date.now()); B.Settings(JSON.stringify({ ...s, tutorial: 1 })); G.playing = true; save(); refresh(); }
export function resume(text = G.saved) { const ok = tryLoad(text); if (ok) { G.playing = true; refresh(); } return ok; }
/** Operación que cambia la partida: guarda y actualiza la fotografía si ha ido bien. */
export function act(path, ...args) { const r = JSON.parse(B.Call(path, JSON.stringify(args))); if (r.ok) { save(); refresh(); emit(r.events); } return r; }
/** Consulta sin efectos. */
export function ask(path, ...args) { return JSON.parse(B.Call(path, JSON.stringify(args))); }
export function settings(s) { B.Settings(JSON.stringify(s)); if (G.playing || G.saved) save(); refresh(); }
export function favourite(id) { B.Favourite(id); save(); refresh(); }
export const battle = { start: () => JSON.parse(B.BattleStart()).value, act: (s, t) => JSON.parse(B.BattleAct(s, t)), auto: () => JSON.parse(B.BattleAuto()).value, finish: () => { const r = JSON.parse(B.BattleFinish()); save(); refresh(); emit(r.events); return r.value; } };
export const test = { skip(s) { G.shift = B.Skip(s); save(); refresh(); }, gift() { B.Gift(); save(); refresh(); } };
