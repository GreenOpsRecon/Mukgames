// Cuenta de jugador y guardado en la nube. En cada juego:
//   MKCuenta.sincronizar('id-del-juego', { claves:['prefijo-'], excluir:['prefijo-img-'], modo:'max'|'ultimo', alCargar(){} })
(() => {
window.MK_BASE = document.currentScript.src;
const lee = k => { try { return localStorage.getItem(k) } catch { return null } };
const pon = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {} };
const juegos = {};
let ses = null;
try { ses = JSON.parse(lee('mk-sesion')) } catch {}

async function api(metodo, ruta, cuerpo) {
  const res = await fetch(window.MK_API + ruta, { method: metodo, keepalive: !!cuerpo && JSON.stringify(cuerpo).length < 60000,
    headers: { 'Content-Type': 'application/json', ...(ses && { Authorization: 'Bearer ' + ses.token }) },
    body: cuerpo && JSON.stringify(cuerpo) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && ses && ruta !== '/entrar') { ses = null; pon('mk-sesion', null); pintar(); }
    throw Object.assign(new Error(d.error || 'No hay conexión'), { estado: res.status });
  }
  return d;
}

// La contraseña se transforma en el propio dispositivo: nunca sale tal cual
async function derivar(nombre, pass) {
  const e = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', e.encode(pass), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('mkstudio:' + nombre), iterations: 310000 }, k, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

function claves(o) {
  let r = [];
  try { r = Object.keys(localStorage) } catch {}
  return r.filter(k => o.claves.some(p => k.startsWith(p)) && !(o.excluir || []).some(p => k.startsWith(p)));
}
const foto = o => Object.fromEntries(claves(o).sort().map(k => [k, lee(k)]));

async function sync(id) {
  const o = juegos[id];
  if (!ses) return true;
  while (o.ocupado) await new Promise(r => setTimeout(r, 100));
  o.ocupado = true;
  try {
    const marca = 'mk-sync-' + id;
    let m = {}; try { m = JSON.parse(lee(marca)) || {} } catch {}
    // Restos de otra cuenta cuya sesión caducó: no se mezclan
    if (m.u && m.u !== ses.nombre) claves(o).forEach(k => pon(k, null));
    const mio = m.u === ses.nombre;
    const local = foto(o), sucio = JSON.stringify(local) !== m.h;
    if (mio && !sucio && !o.primera) return true;
    const nube = await api('GET', '/partida/' + id);
    let version = nube.version, datos = local, cambiado = false;
    const sustituir = nube.datos && (!mio || nube.version !== m.v);
    const elegirNube = !sustituir || o.modo === 'max' || mio || !Object.keys(local).length || JSON.stringify(local) === JSON.stringify(nube.datos)
      || confirm('Tu cuenta ya tiene una partida de este juego. ¿Cargarla? (Cancelar = quedarte con la de este dispositivo)');
    if (sustituir && elegirNube) {
      // Hay algo en la nube que este dispositivo no tenía
      if (o.modo === 'max') {
        datos = { ...local };
        for (const [k, v] of Object.entries(nube.datos)) if (!(k in datos) || +v > +datos[k]) datos[k] = v;
      } else {
        await o.antes?.();
        datos = nube.datos;
        claves(o).forEach(k => k in datos || pon(k, null));
      }
      Object.entries(datos).forEach(([k, v]) => pon(k, v));
      cambiado = true;
    }
    datos = foto(o);
    if (Object.keys(datos).length && JSON.stringify(datos) !== JSON.stringify(Object.fromEntries(Object.entries(nube.datos || {}).sort())))
      version = (await api('PUT', '/partida/' + id, { datos, version: nube.version })).version;
    pon(marca, JSON.stringify({ u: ses.nombre, v: version, h: JSON.stringify(datos) }));
    o.primera = false;
    if (cambiado) o.alCargar?.();
    return true;
  } catch (e) { console.warn('Sin sincronizar:', e.message); return false }
  finally { o.ocupado = false }
}

async function entrar(ruta, nombre, pass) {
  nombre = nombre.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(nombre)) throw new Error('Nombre: de 3 a 20 letras, números o _');
  if (pass.length < 8) throw new Error('La contraseña necesita al menos 8 caracteres');
  ses = await api('POST', ruta, { nombre, clave: await derivar(nombre, pass) });
  pon('mk-sesion', JSON.stringify(ses));
  Object.keys(juegos).forEach(id => { juegos[id].primera = true; sync(id) });
}

// Al salir se suben los cambios y se limpia el dispositivo, para que la siguiente cuenta no los herede
async function limpiar() {
  const lista = JSON.parse(lee('mk-juegos') || '{}');
  for (const [id, o] of Object.entries(lista)) { claves(o).forEach(k => pon(k, null)); pon('mk-sync-' + id, null); }
}
async function salir() {
  const lista = JSON.parse(lee('mk-juegos') || '{}');
  let bien = true;
  for (const [id, o] of Object.entries(lista)) { juegos[id] ||= { ...o, primera: true }; bien = await sync(id) && bien; }
  if (!bien && ses && !confirm('No se ha podido guardar tu último progreso. ¿Cerrar sesión igualmente?')) return;
  await api('POST', '/salir').catch(() => {});
  await limpiar(); ses = null; pon('mk-sesion', null); location.reload();
}

function pintar() {
  const b = document.getElementById('mk-btn');
  if (b) b.textContent = ses ? '👤 ' + ses.nombre : 'Entrar';
  const r = document.getElementById('mk-reg');
  if (r) r.style.display = ses ? 'none' : '';
}
function panel(alta) {
  const d = document.createElement('dialog');
  d.style.cssText = 'margin:auto;border:0;border-radius:18px;padding:20px;width:min(92vw,340px);background:#fff;color:#1c1147;font:16px system-ui';
  const campo = 'width:100%;padding:10px;margin:6px 0;border:2px solid #ccc;border-radius:10px;font:inherit';
  const boton = 'width:100%;padding:11px;margin-top:8px;border:0;border-radius:10px;font:inherit;font-weight:700;cursor:pointer;';
  d.innerHTML = ses
    ? `<h3>Hola, ${ses.nombre}</h3><p>Tu progreso se guarda en tu cuenta.</p><button id="s" style="${boton}background:#ff3d7f;color:#fff">Cerrar sesión</button><button id="x" style="${boton}">Volver</button><button id="del" style="${boton}background:none;color:#b00">Borrar mi cuenta</button>`
    : `<form><h3>${alta ? 'Crea tu cuenta' : 'Entra en tu cuenta'}</h3>${alta ? '<p style="margin:4px 0">Elige tu nombre de usuario: es el que saldrá en los rankings.</p>' : ''}<input name="n" autocomplete="username" placeholder="Nombre de usuario" aria-label="Nombre de usuario" maxlength="20" style="${campo}" required><input name="p" type="password" autocomplete="${alta ? 'new-password' : 'current-password'}" placeholder="Contraseña (mín. 8)" aria-label="Contraseña" style="${campo}" required>${alta ? `<input name="p2" type="password" autocomplete="new-password" placeholder="Repite la contraseña" aria-label="Repite la contraseña" style="${campo}" required>` : ''}<p id="err" role="alert" style="color:#b00"></p><button style="${boton}background:#ff4d6d;color:#fff">${alta ? 'Registrarme' : 'Entrar'}</button><button type="button" id="otro" style="${boton}background:#eee9ff">${alta ? 'Ya tengo cuenta' : 'Crear una cuenta'}</button><button type="button" id="x" style="${boton}background:none">Seguir sin cuenta</button><small>${alta ? 'Apunta tu contraseña: no se puede recuperar. Se guardan tu usuario y tus partidas; tu usuario y puntuaciones se ven en los rankings. Menores de 14: con permiso de un adulto. ' : ''}<a href="${new URL('privacidad.html', window.MK_BASE)}" target="_blank">Privacidad</a></small></form>`;
  document.body.append(d); d.showModal();
  d.addEventListener('close', () => d.remove());
  d.querySelector('#x').onclick = () => d.close();
  if (ses) {
    d.querySelector('#s').onclick = salir;
    d.querySelector('#del').onclick = async () => {
      if (!confirm('Se borrarán tu cuenta y tus partidas. No se puede deshacer.')) return;
      await api('DELETE', '/cuenta'); await limpiar(); ses = null; pon('mk-sesion', null); location.reload();
    };
  } else {
    d.querySelector('#otro').onclick = () => { d.close(); panel(!alta) };
    d.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, err = d.querySelector('#err');
    err.textContent = 'Un momento…';
    try {
      if (alta && f.p.value !== f.p2.value) throw new Error('Las contraseñas no coinciden');
      await entrar(alta ? '/registro' : '/entrar', f.n.value, f.p.value); pintar(); d.close(); dispatchEvent(new Event('mk-cuenta'));
    } catch (x) { err.textContent = x.message }
    };
  }
}

window.MKCuenta = {
  nombre: () => ses?.nombre,
  registro: () => panel(true),
  sincronizar(id, o) {
    juegos[id] = { ...o, primera: true };
    const lista = JSON.parse(lee('mk-juegos') || '{}');
    lista[id] = { claves: o.claves, excluir: o.excluir, modo: o.modo };
    pon('mk-juegos', JSON.stringify(lista));
    const primera = sync(id);
    setInterval(() => sync(id), 5000);
    addEventListener('visibilitychange', () => sync(id));
    return primera;
  },
  boton(donde) {
    const b = document.createElement('button');
    b.id = 'mk-btn';
    b.style.cssText = 'border:0;border-radius:30px;padding:9px 16px;font:700 15px system-ui;background:#ffe03d;color:#1c1147;cursor:pointer';
    b.onclick = () => panel(false);
    const r = document.createElement('button');
    r.id = 'mk-reg'; r.textContent = 'Registrarse';
    r.style.cssText = b.style.cssText + ';background:#ff4d6d;color:#fff;margin-right:6px';
    r.onclick = () => panel(true);
    donde.append(r, b); pintar();
  }
};
})();
