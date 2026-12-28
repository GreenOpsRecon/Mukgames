// Copia de la partida en la cuenta del jugador, privada para él. La copia del navegador manda; sin conexión el juego sigue igual.
import { G, adopt, info } from './core.js';
import { UI, btn, p, toast, el, icon } from './kit.js';
let doc, sent = '', busy = false, timer = 0, asking = false, reload = () => {}, found = () => {};
const limit = (x, ms) => Promise.race([x, new Promise((_, no) => setTimeout(() => no(new Error('tiempo agotado')), ms))]);
/** onFound: hay partida nueva para el menú. onLoad: el jugador elige cargar la de su cuenta durante el juego. */
export async function cloudStart(onFound, onLoad) {
  found = onFound; reload = onLoad; if (!window.claude?.use) return;
  try { const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); const id = await user?.id?.(); if (!db || !id) return; doc = db.collection('data/users/' + id).doc('save'); } catch { return; }
  if (await check()) { G.cloud = true; G.onSave = later; later(); } document.addEventListener('visibilitychange', () => { document.hidden ? push() : G.cloud && !busy && check(); });
}
/** Lee la copia de la cuenta y decide. Devuelve true solo si la lectura es fiable. */
async function check() {
  let text; try { const s = await limit(doc.get(), 10000); if (s.metadata?.fromCache) return false; text = s.exists ? s.data().text : ''; } catch { return false; }
  const far = info(text), here = info(G.saved); if (!far || text === G.saved) { sent = far ? text : ''; return true; }
  if (here && here.gid === far.gid && here.at >= far.at) return true;
  if (!G.playing && (!here || here.gid === far.gid)) { if (adopt(text)) { sent = text; found(); toast('Partida de tu cuenta lista', 'g_check'); } return true; }
  if (asking) return false; asking = true; const ok = await ask(far); asking = false; if (ok && adopt(text)) { sent = text; G.playing ? reload() : found(); } return true;
}
const ask = far => new Promise(res => { let use = false; const s = { small: true, title: 'Otra partida en tu cuenta', icon: 'g_planet', onClose: () => res(use), build: () => [p('Tu cuenta guarda otra partida: ' + new Date(far.at).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' }) + '. ¿Con cuál quieres seguir? La otra se sustituirá.'), el('div.flow', btn('La de mi cuenta', () => { use = true; UI.close(s); }, { c: 'cyan', icon: 'g_planet' }), btn('La de este dispositivo', () => UI.close(s), { c: 'dark' }))] }; UI.open(s); });
function later() { if (!timer) timer = setTimeout(() => { timer = 0; push(); }, 8000); }
async function push() { if (!G.cloud || busy || asking || !G.saved || G.saved === sent) return; busy = true; const text = G.saved; try { await doc.set({ text }); sent = text; } catch { later(); } busy = false; if (G.saved !== sent) later(); }
