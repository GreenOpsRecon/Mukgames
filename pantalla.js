// Botón de pantalla completa para PC y móvil. En iPhone (sin API) oculta la barra y usa todo el navegador.
(()=>{
const d=document,r=d.documentElement,bar=d.querySelector('header[data-mk]');
const css=d.createElement('style');
css.textContent=`.mkfs{border:0;border-radius:30px;padding:9px 14px;font:700 15px system-ui;background:#f5f2ff;color:#120a2a;cursor:pointer;white-space:nowrap}
.mkfs.flota{position:fixed;z-index:2147483647;right:8px;top:8px;padding:6px 11px;opacity:.75}
@media (max-width:560px){.mkfs span{display:none}}
.mkout{position:fixed;z-index:2147483647;left:50%;top:0;transform:translateX(-50%);border:0;border-radius:0 0 12px 12px;padding:3px 16px 5px;font:700 14px system-ui;background:#000;color:#fff;opacity:.45;cursor:pointer;display:none}
.mkfull header[data-mk],.mkfull .mkfs{display:none}.mkfull .mkout{display:block}`;
d.head.appendChild(css);
const boton=(cls,txt,label)=>{const b=d.createElement('button');b.type='button';b.className=cls;b.textContent=txt;b.title=label;b.setAttribute('aria-label',label);return b};
const entrar=boton(bar?'mkfs':'mkfs flota','⛶','Pantalla completa'),salir=boton('mkout','✕','Salir de pantalla completa');
if(bar){const t=d.createElement('span');t.textContent=' Pantalla completa';entrar.appendChild(t)}
(bar||d.body).appendChild(entrar);d.body.appendChild(salir);
const actual=()=>d.fullscreenElement||d.webkitFullscreenElement;
const foco=()=>{const f=d.querySelector('iframe#juego');if(f)try{f.contentWindow.focus()}catch(e){}else entrar.blur()};
const poner=on=>{r.classList.toggle('mkfull',on);setTimeout(()=>{foco();dispatchEvent(new Event('resize'))},150)};
entrar.onclick=()=>{poner(true);const f=r.requestFullscreen||r.webkitRequestFullscreen;if(f)try{const p=f.call(r);p&&p.catch(()=>{})}catch(e){}};
salir.onclick=()=>{poner(false);if(actual())(d.exitFullscreen||d.webkitExitFullscreen).call(d)};
for(const ev of['fullscreenchange','webkitfullscreenchange'])d.addEventListener(ev,()=>{if(!actual())poner(false)});
})();
