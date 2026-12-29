// Espacios de publicidad a los lados (solo en pantallas anchas, desde 1200 px).
// Para poner un anuncio, pega el código que te dé la red entre las comillas invertidas. Tamaño: 160 x 600.
const ANUNCIOS = {
  izquierda: ``,
  derecha: ``
};
(() => {
  const css = document.createElement('style');
  css.textContent = `.anuncio{display:none}
@media (min-width:1200px){
 .anuncio{display:flex;position:fixed;top:max(16px,calc(50vh - 300px));width:160px;height:600px;max-height:calc(100vh - 32px);align-items:center;justify-content:center;overflow:hidden;border-radius:16px;z-index:4}
 .anuncio.izquierda{left:12px}.anuncio.derecha{right:12px}
 .anuncio.vacio{border:1px dashed #ffffff40;background:#ffffff0a;color:#b7aedd;font:600 14px system-ui}
 .w{max-width:min(1180px,calc(100% - 344px))}
}`;
  document.head.append(css);
  for (const [lado, codigo] of Object.entries(ANUNCIOS)) {
    const caja = document.createElement('aside');
    caja.className = 'anuncio ' + lado;
    caja.setAttribute('aria-label', 'Publicidad');
    document.body.append(caja);
    // Solo se carga el anuncio si el hueco se va a ver
    if (codigo.trim() && matchMedia('(min-width:1200px)').matches) caja.append(document.createRange().createContextualFragment(codigo));
    else { caja.classList.add('vacio'); caja.textContent = 'Publicidad'; }
  }
})();
