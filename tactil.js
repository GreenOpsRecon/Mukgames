// Controles táctiles para juegos de Godot ya compilados: los botones envían al lienzo las mismas teclas y ratón.
(()=>{
const tactil=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
if(!tactil)return;
const juego=document.currentScript.dataset.juego,d=document,c=d.getElementById('canvas');
// El móvil no tiene bloqueo de puntero: se simula para que la cámara responda y saber si hay un menú abierto
let preso=false;
if(juego==='tides'){
  const cambia=v=>{if(preso===v)return;preso=v;setTimeout(()=>d.dispatchEvent(new Event('pointerlockchange')),0)};
  Object.defineProperty(d,'pointerLockElement',{configurable:true,get:()=>preso?c:null});
  c.requestPointerLock=()=>{cambia(true);return Promise.resolve()};
  d.exitPointerLock=()=>cambia(false);
}
const nombres={Space:' ',Escape:'Escape',ShiftLeft:'Shift',ControlLeft:'Control',Tab:'Tab',Home:'Home',F5:'F5',Digit1:'1',Digit2:'2',Digit3:'3'};
const num={Space:32,Escape:27,ShiftLeft:16,ControlLeft:17,Tab:9,Home:36,F5:116};
function tecla(code,abajo){
  const key=nombres[code]||code.replace('Key','').toLowerCase();
  const e=new KeyboardEvent(abajo?'keydown':'keyup',{code,key,bubbles:true,cancelable:true});
  Object.defineProperty(e,'keyCode',{get:()=>num[code]||key.toUpperCase().charCodeAt(0)});
  c.dispatchEvent(e);
}
const centro=()=>{const r=c.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
function raton(tipo,x,y,button=0,buttons=0,mx=0,my=0){
  c.dispatchEvent(new MouseEvent(tipo,{clientX:x,clientY:y,button,buttons,movementX:mx,movementY:my,bubbles:true,cancelable:true,view:window}));
}
const css=d.createElement('style');
css.textContent=`body{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:none}
#tc{position:fixed;inset:0;z-index:5;pointer-events:none;display:none}#tc.on{display:block}
#tc div{position:absolute;touch-action:none;pointer-events:auto;box-sizing:border-box}
#tc .b{width:50px;height:50px;border-radius:50%;border:2px solid #ffd76a;background:rgba(10,14,24,.55);color:#fff;display:flex;align-items:center;justify-content:center;font:800 11px system-ui;text-align:center}
#tc .b.ch{width:40px;height:40px;font-size:13px}
#tc .b.pul{background:#ffd76a;color:#000}
#tc .joy{width:110px;height:110px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(255,255,255,.08);left:calc(14px + env(safe-area-inset-left));bottom:62px}
#tc .joy i{position:absolute;left:31px;top:31px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.6)}
#tc .mira{left:42%;right:0;top:0;bottom:0}
#tc.orden .mira{left:0;background:rgba(255,215,106,.08)}
#tc.menu>:not(.esc){display:none}
#tc .gira{display:none;left:0;right:0;top:64px;text-align:center;color:#fff;font:700 14px system-ui;text-shadow:0 1px 4px #000;pointer-events:none}
@media (orientation:portrait){#tc .gira{display:block}}`;
d.head.appendChild(css);
const raiz=d.createElement('div');raiz.id='tc';d.body.appendChild(raiz);
const crea=(cls,txt)=>{const e=d.createElement('div');e.className=cls;e.textContent=txt||'';raiz.appendChild(e);return e};
const pulsadas=new Set();
function boton(txt,pos,abajo,arriba,cls=''){
  const b=crea('b '+cls,txt);Object.assign(b.style,pos);let id=null;
  const suelta=e=>{if(e&&e.pointerId!==id)return;if(id===null)return;id=null;b.classList.remove('pul');pulsadas.delete(suelta);arriba&&arriba()};
  b.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;b.setPointerCapture(id);b.classList.add('pul');pulsadas.add(suelta);abajo()});
  b.addEventListener('pointerup',suelta);b.addEventListener('pointercancel',suelta);
  return b;
}
const bt=(txt,code,pos,cls)=>boton(txt,pos,()=>tecla(code,true),()=>tecla(code,false),cls);
const R=(r,b)=>({right:`calc(${r}px + env(safe-area-inset-right))`,bottom:b+'px'});
const A=(r,t)=>({right:`calc(${r}px + env(safe-area-inset-right))`,top:t+'px'});
function joystick(){
  const j=crea('joy');j.innerHTML='<i></i>';const k=j.firstChild,on={};let id=null;
  const poner=(code,v)=>{if(!!on[code]!==v){on[code]=v;tecla(code,v)}};
  const mover=e=>{const r=j.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const m=Math.hypot(x,y);if(m>45){x*=45/m;y*=45/m}
    k.style.transform=`translate(${x}px,${y}px)`;poner('KeyW',y<-16);poner('KeyS',y>16);poner('KeyA',x<-16);poner('KeyD',x>16)};
  const fin=()=>{id=null;k.style.transform='';['KeyW','KeyS','KeyA','KeyD'].forEach(x=>poner(x,false))};
  j.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;j.setPointerCapture(id);mover(e)});
  j.addEventListener('pointermove',e=>{if(e.pointerId===id)mover(e)});
  j.addEventListener('pointerup',fin);j.addEventListener('pointercancel',fin);pulsadas.add(fin);
}

if(juego==='tides'){
  const mira=crea('mira');let id=null,x=0,y=0;
  mira.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;x=e.clientX;y=e.clientY;mira.setPointerCapture(id)});
  mira.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const[cx,cy]=centro();raton('mousemove',cx,cy,0,0,(e.clientX-x)*2.2,(e.clientY-y)*1.8);x=e.clientX;y=e.clientY});
  joystick();
  const clic=(b,on)=>{const[x,y]=centro();raton(on?'mousedown':'mouseup',x,y,b,on?(b?2:1):0)};
  boton('ATACAR',{...R(18,22),width:'72px',height:'72px'},()=>clic(0,true),()=>clic(0,false));
  boton('BLOQ.',R(100,14),()=>clic(2,true),()=>clic(2,false));
  bt('SALTO','Space',R(104,74));bt('ESQUIVA','ControlLeft',R(46,104));bt('CORRER','ShiftLeft',R(164,30));
  bt('USAR','KeyE',R(162,90));bt('BARCO','KeyF',R(104,134));bt('RON','KeyH',R(46,164));
  bt('ANCLA','KeyX',R(162,148),'ch');bt('ARREG.','KeyR',R(212,110),'ch');bt('FIJAR','KeyT',R(216,60),'ch');
  bt('GOLPE','KeyC',R(4,112),'ch');bt('PIST.','KeyG',R(4,164),'ch');bt('MAREA','KeyV',R(218,10),'ch');bt('BALA','KeyB',R(212,160),'ch');
  bt('II','Escape',{left:'8px',top:'44px'},'ch esc');bt('☰','Tab',{left:'54px',top:'44px'},'ch');
  bt('MAPA','KeyM',{left:'100px',top:'44px'},'ch');bt('MIS.','KeyL',{left:'146px',top:'44px'},'ch');
}else if(juego==='solquiebra'){
  // El juego apunta hacia el ratón: se coloca alrededor del personaje (centro de la pantalla) según hacia dónde se empuja
  let dx=0,dy=1;
  const apunta=()=>{const r=c.getBoundingClientRect(),m=Math.min(r.width,r.height)*.25;raton('mousemove',r.left+r.width/2+dx*m,r.top+r.height/2+dy*m*.8)};
  const dirige=(x,y)=>{const m=Math.hypot(x,y);if(m>10){dx=x/m;dy=y/m;apunta()}};
  joystick();
  const j=raiz.querySelector('.joy');
  const sigue=e=>{if(!j.hasPointerCapture(e.pointerId))return;const r=j.getBoundingClientRect();dirige(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)};
  j.addEventListener('pointerdown',sigue);j.addEventListener('pointermove',sigue);
  // Arrastrar el dedo desde ATACAR o ESPECIAL apunta sin moverse
  const arma=(txt,code,pos)=>{let x=0,y=0;const b=boton(txt,pos,()=>{apunta();tecla(code,true)},()=>tecla(code,false));
    b.addEventListener('pointerdown',e=>{x=e.clientX;y=e.clientY});
    b.addEventListener('pointermove',e=>{if(b.hasPointerCapture(e.pointerId))dirige(e.clientX-x,e.clientY-y)});return b};
  const a=arma('ATACAR','KeyJ',R(14,62));Object.assign(a.style,{width:'72px',height:'72px'});
  arma('ESPECIAL','KeyK',R(96,56)).style.fontSize='9px';
  bt('ESQUIVA','Space',R(94,114));bt('ORBE','KeyQ',R(28,144));
  bt('DEFIN.','KeyR',R(152,80));bt('USAR','KeyE',R(150,138));
  bt('II','Escape',{left:'8px',top:'8px'},'ch esc');
  const gira=crea('gira');gira.textContent='Gira el móvil para jugar en horizontal';
}else{
  // Crowns: los toques sobre el juego ya funcionan como clic; aquí van la cámara y los atajos
  joystick();
  // más pequeño aquí: las ventanas del juego se abren a la izquierda
  Object.assign(raiz.querySelector('.joy').style,{transform:'scale(.72)',transformOrigin:'left bottom'});
  const rueda=dir=>{const[x,y]=centro();raton('mousemove',x,y);c.dispatchEvent(new WheelEvent('wheel',{clientX:x,clientY:y,deltaY:dir*120,bubbles:true,cancelable:true}))};
  boton('+',R(10,150),()=>rueda(-1),null,'ch');boton('−',R(10,104),()=>rueda(1),null,'ch');
  bt('↺','KeyQ',R(10,58),'ch');bt('↻','KeyE',R(10,12),'ch');
  bt('⏸','Space',R(58,12),'ch');bt('1×','Digit1',R(104,12),'ch');bt('2×','Digit2',R(150,12),'ch');bt('3×','Digit3',R(196,12),'ch');
  bt('GIRAR','KeyR',R(58,58),'ch').style.fontSize='9px';bt('✕','Escape',R(104,58),'ch');bt('💾','F5',R(150,58),'ch');bt('🏠','Home',R(196,58),'ch');
  [['OBRAS','KeyB'],['CIENCIA','KeyT'],['TROPAS','KeyR'],['MAPA','KeyM']].forEach(([t,k],i)=>bt(t,k,A(10+(3-i)*46,8),'ch').style.fontSize='8px');
  const mira=crea('mira');mira.style.display='none';
  const o=boton('ORDEN',R(58,104),()=>{const v=raiz.classList.toggle('orden');mira.style.display=v?'':'none'},null,'ch');o.style.fontSize='9px';
  mira.addEventListener('pointerdown',e=>{e.preventDefault();raton('mousemove',e.clientX,e.clientY);raton('mousedown',e.clientX,e.clientY,2,2);
    setTimeout(()=>{raton('mouseup',e.clientX,e.clientY,2,0);raiz.classList.remove('orden');mira.style.display='none'},80)});
  raiz.prepend(mira);
}

// Se muestran cuando el juego ya ha arrancado
const tapa=d.getElementById('cover');
// En la portada de SOLQUIEBRA no salen hasta el primer toque (el de «Despertar»)
let empezado=juego!=='solquiebra';
if(!empezado)c.addEventListener('pointerup',()=>setTimeout(()=>{if(!d.getElementById('load'))empezado=true},600));
setInterval(()=>{
  const on=tapa?tapa.classList.contains('off'):empezado&&!d.getElementById('load');raiz.classList.toggle('on',on);
  if(juego==='tides'){const menu=!preso;if(menu&&!raiz.classList.contains('menu'))pulsadas.forEach(f=>f());raiz.classList.toggle('menu',menu)}
},200);
addEventListener('blur',()=>pulsadas.forEach(f=>f()));
})();
