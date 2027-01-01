/* Bucle principal, control en primera persona y herramientas. */
import { THREE, loadAssets, mat, rnd } from './gfx.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as L from './logic.js';
import { createWorld, ground, FIELD } from './world.js';
import { createField } from './field.js';
import { createViewmodel } from './hands.js';
import { $, toast, modal, createShop, nextGoal, full, clock, ico } from './ui.js';
import { snd, wake, setSound } from './audio.js';

const KEY = 'perlas3d-v1';
const F = L.fmt;
const touch = matchMedia('(pointer:coarse)').matches;
let s, renderer, scene, camera, composer, world, field, view, shop, st;
let yaw = Math.PI, pitch = -.55, px = 0, pz = 6.5;
let frenzy = 0, goldenT = rnd(50,80), now = 0, high = true, wiping = false;
const keys = {}, input = { mouse:false, button:false, jx:0, jy:0, lockDrag:false };
let progress = 0, cooldown = 0, suckAcc = 0, target = null, shots = [], moving = false, turnV = 0, fullWarn = 0;

/* ---------- Guardado ---------- */
const read = () => { try { return L.load(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return null; } };
function save() { if (wiping || !s) return; s.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

const boost = () => frenzy > 0 ? 7 : 1;
const restat = () => st = L.stats(s, boost());
function applyZone() { world.setZone(L.ZONES[s.zone]); field.setZone(L.ZONES[s.zone]); $('zone').textContent = L.ZONES[s.zone].name; }
function syncAll() { restat(); applyZone(); field.setCrabs(s.crabs); world.syncBuildings(s.build); setSound(s.sound); hotbar(); }

const game = {
  get s() { return s; }, st: () => st, high: () => high,
  changed(kind) {
    if (kind!=='equip' && kind!=='zone') snd.buy();
    if (kind==='zone') { $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go'); toast('compass', L.ZONES[s.zone].name, `Cada ostra vale ×${L.ZONES[s.zone].mult}`); }
    progress = 0; syncAll(); save();
  },
  toggleSound() { s.sound = !s.sound; wake(); setSound(s.sound); save(); },
  toggleQuality() { setQuality(!high); },
  exportSave() { save(); return btoa(JSON.stringify(s)); },
  importSave(code) { let n=null; try { n = L.load(JSON.parse(atob(code.trim()))); } catch (e) {} if (!n) return false; s = n; frenzy = 0; syncAll(); save(); return true; },
  reset() { s = L.newState(); frenzy = 0; px = 0; pz = 6.5; syncAll(); save(); },
};

/* ---------- Barra de herramientas ---------- */
function hotbar() {
  const bar = $('hotbar'); bar.innerHTML = '';
  L.TOOLS.forEach((t,i) => {
    if (!s.tools[t.id]) return;
    const b = document.createElement('button'); b.className = s.tool===t.id?'on':''; b.title = t.name; b.innerHTML = ico(t.icon)+`<kbd>${i+1}</kbd>`;
    b.onclick = () => equip(t.id); bar.appendChild(b);
  });
  $('toolName').textContent = L.TOOLS.find(t=>t.id===s.tool).name;
}
function equip(id) { if (s.tools[id] && s.tool!==id) { s.tool = id; progress = 0; hotbar(); } }

/* ---------- Controles ---------- */
function look(dx,dy,k) { yaw -= dx*k; turnV += dx*k; pitch = Math.max(-1.25, Math.min(.7, pitch - dy*k)); }
const blocked = () => shop.open || !$('modal').hidden;
function openShop() { document.exitPointerLock?.(); input.mouse = input.button = false; shop.show(); }
function controls(cv) {
  let lx=0, ly=0, lookId=null, joyId=null, jox=0, joy=0;
  const locked = () => document.pointerLockElement === cv;
  cv.addEventListener('pointerdown', e => {
    wake(); if (blocked()) return;
    if (e.pointerType==='touch') {
      if (e.clientX < innerWidth*.45 && joyId===null) { joyId = e.pointerId; jox = e.clientX; joy = e.clientY; $('joy').hidden = false; $('joy').style.left = jox+'px'; $('joy').style.top = joy+'px'; }
      else if (lookId===null) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; }
    } else if (e.button===0) {
      input.mouse = true; lookId = e.pointerId; lx = e.clientX; ly = e.clientY;
      if (!locked()) { try { const r = cv.requestPointerLock?.(); r?.catch?.(()=>{}); } catch (x) {} }
    }
    try { cv.setPointerCapture(e.pointerId); } catch (x) {}
  });
  cv.addEventListener('pointermove', e => {
    if (locked()) return;
    if (e.pointerId===joyId) {
      const dx = e.clientX-jox, dy = e.clientY-joy, d = Math.max(45,Math.hypot(dx,dy));
      input.jx = dx/d; input.jy = dy/d; $('joy').firstElementChild.style.transform = `translate(${input.jx*38}px,${input.jy*38}px)`;
    } else if (e.pointerId===lookId) { look(e.clientX-lx, e.clientY-ly, .005); lx = e.clientX; ly = e.clientY; }
  });
  const up = e => {
    if (e.pointerId===joyId) { joyId=null; input.jx=input.jy=0; $('joy').hidden = true; $('joy').firstElementChild.style.transform=''; }
    if (e.pointerId===lookId) lookId = null;
    if (e.pointerType!=='touch') input.mouse = false;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  document.addEventListener('mousemove', e => { if (locked()) look(e.movementX, e.movementY, .0023); });
  document.addEventListener('mouseup', () => input.mouse = false);
  addEventListener('keydown', e => {
    if (e.target.tagName==='TEXTAREA') return;
    if (e.code==='Escape') { shop.hide(); return; }
    if (e.code==='KeyE' || e.code==='KeyQ') { shop.open ? shop.hide() : openShop(); return; }
    if (blocked()) return;
    if (/^(Space|Arrow|Key[WASDF])/.test(e.code)) { e.preventDefault(); wake(); }
    keys[e.code] = true;
    const n = +e.key; if (n>=1 && n<=L.TOOLS.length) equip(L.TOOLS[n-1].id);
  });
  addEventListener('keyup', e => keys[e.code] = false);
  addEventListener('blur', () => { for (const k in keys) keys[k]=false; input.mouse = input.button = false; });
  addEventListener('wheel', e => { if (blocked()) return; const own = L.TOOLS.filter(t=>s.tools[t.id]); const i = own.findIndex(t=>t.id===s.tool); equip(own[(i+(e.deltaY>0?1:-1)+own.length)%own.length].id); }, {passive:true});
  const act = $('act');
  act.addEventListener('pointerdown', e => { e.preventDefault(); wake(); input.button = true; try { act.setPointerCapture(e.pointerId); } catch (x) {} });
  ['pointerup','pointercancel','lostpointercapture'].forEach(n => act.addEventListener(n, () => input.button = false));
  $('openShop').onclick = openShop; $('closeShop').onclick = () => shop.hide();
}

/* ---------- Recogida ---------- */
const fwd = () => [-Math.sin(yaw), -Math.cos(yaw)];
function aimPoint(max) {
  const [fx,fz] = fwd();
  const h = camera.position.y - ground(px,pz);
  const d = pitch < -.02 ? Math.min(max, h/Math.tan(-pitch)) : max;
  return [px+fx*d, pz+fz*d];
}
/* Ostras delante del jugador, las más cercanas a la mira primero */
function cone(range, half) {
  const [fx,fz] = fwd(), [ax,az] = aimPoint(range*.85);
  return field.near(px,pz,range).filter(o => { const dx=o.x-px, dz=o.z-pz, d=Math.hypot(dx,dz)||1; return (dx*fx+dz*fz)/d > Math.cos(half) || d < 1.1; })
    .sort((a,b) => (a.x-ax)**2+(a.z-az)**2 - (b.x-ax)**2-(b.z-az)**2);
}
function harvest(list, fromFx=true) {
  const k = L.pick(s, list.length, st);
  for (let i=0;i<k;i++) {
    const o = list[i]; field.take(o, now, st.regrow);
    if (fromFx && (k<30 || i%Math.ceil(k/30)===0)) field.fly(o, view.target);
  }
  if (k) snd.pop(s.carryN/st.capacity);
  if (s.carryN >= st.capacity) {
    if (s.tube) bankIn(true);
    else if (now > fullWarn) { fullWarn = now+5; toast('money_bag','¡Vas a tope!','Vuelve al cofre dorado para depositar.'); }
  }
  return k;
}
function bankIn(quiet) {
  const p = new THREE.Vector3(px, ground(px,pz)+.6, pz), n = Math.min(40, s.carryN);
  const v = L.deposit(s); if (!v) return;
  if (!quiet) { const chest = new THREE.Vector3(0,1.2,0); for (let i=0;i<n;i++) field.fly({x:p.x+rnd(-.3,.3),y:p.y,z:p.z+rnd(-.3,.3)}, ()=>chest, 1.6); snd.bank(); }
  popText('+'+F(v)); save();
}
function popText(t) { const e = $('gain'); e.textContent = t; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }

const bubbleMat = new THREE.MeshPhysicalMaterial({ color:0xbff6ff, transparent:true, opacity:.45, roughness:0, iridescence:1, emissive:0x4fd0ff, emissiveIntensity:.5 });
const bubbleGeo = new THREE.SphereGeometry(1,28,18);
function shoot() {
  const t = L.TOOLS.find(t=>t.id==='cannon');
  const [x,z] = aimPoint(t.range);
  const m = new THREE.Mesh(bubbleGeo, bubbleMat); scene.add(m);
  shots.push({ m, a:view.target().clone(), b:new THREE.Vector3(x,ground(x,z)+.3,z), t:0, r:t.radius });
  snd.shot();
}
function updateShots(dt) {
  for (let i=shots.length-1;i>=0;i--) {
    const h = shots[i]; h.t += dt;
    if (h.t < .45) { const k=h.t/.45; h.m.position.lerpVectors(h.a,h.b,k); h.m.position.y += Math.sin(k*Math.PI)*1.6; h.m.scale.setScalar(.15+k*.6); }
    else {
      if (!h.hit) { h.hit = true; harvest(field.near(h.b.x,h.b.z,h.r)); snd.boom(); }
      const k = (h.t-.45)/.35; h.m.scale.setScalar(.75 + h.r*.9*k);
      if (k>=1) { scene.remove(h.m); shots.splice(i,1); }
    }
  }
}

const ring = new THREE.Mesh(new THREE.TorusGeometry(1,.018,8,64), new THREE.MeshBasicMaterial({color:0xfff2a8, transparent:true, opacity:.5, depthWrite:false}));
ring.rotation.x = Math.PI/2;
function useTool(dt) {
  const t = L.TOOLS.find(t=>t.id===s.tool);
  const action = !blocked() && (input.mouse || input.button || keys.Space || keys.KeyF);
  const speed = st.speed, room = s.carryN < st.capacity;
  cooldown -= dt; target = null; ring.visible = false;
  let working = false;
  if (t.mode==='hold') {
    const list = cone(t.range, 1);
    target = list[0] || null;
    if (target) { ring.visible = true; ring.position.set(target.x, target.y+.06, target.z); ring.scale.setScalar(.42*target.s*(1-progress*.35)); }
    if (action && target && room) { working = true; progress += dt*speed/t.time; if (progress>=1) { harvest([target]); progress = 0; } }
    else { progress = 0; if (action && !room && now>fullWarn) harvest(list.slice(0,1)); }
  } else if (t.mode==='swing') {
    if (action && cooldown<=0) { cooldown = t.time/speed; view.swing(cooldown); snd.swing(); harvest(cone(t.range,.85).slice(0,t.count)); }
    const [x,z] = aimPoint(t.range*.6); ring.visible = true; ring.position.set(x,ground(x,z)+.08,z); ring.scale.setScalar(t.range*.3);
  } else if (t.mode==='suck') {
    if (action) { working = true; suckAcc = Math.min(6, suckAcc + dt*speed/t.time); const n = Math.floor(suckAcc); if (n) { const list = cone(t.range,.55).sort((a,b)=>Math.hypot(a.x-px,a.z-pz)-Math.hypot(b.x-px,b.z-pz)).slice(0,n); suckAcc -= harvest(list); suckAcc = Math.min(suckAcc,1); } }
  } else if (t.mode==='cannon') {
    const [x,z] = aimPoint(t.range); ring.visible = true; ring.position.set(x,ground(x,z)+.1,z); ring.scale.setScalar(t.radius);
    if (action && cooldown<=0) { cooldown = t.time/speed; view.swing(cooldown); shoot(); }
  } else if (moving) {
    const [fx,fz] = fwd(), cx = px+fx*3, cz = pz+fz*3;
    harvest(field.near(cx,cz,t.width/2+2).filter(o => { const dx=o.x-px, dz=o.z-pz, f=dx*fx+dz*fz, r=-dx*fz+dz*fx; return f>.3 && f<4.5 && Math.abs(r)<t.width/2; }));
  }
  return working;
}

function move(dt) {
  const t = L.TOOLS.find(t=>t.id===s.tool), drive = t.mode==='drive';
  let f = 0, r = 0;
  if (!blocked()) {
    f = (keys.KeyW||keys.ArrowUp?1:0) - (keys.KeyS||keys.ArrowDown?1:0) - input.jy;
    r = (keys.KeyD?1:0) - (keys.KeyA?1:0) + input.jx;
    const turn = (keys.ArrowRight?1:0) - (keys.ArrowLeft?1:0); if (turn) look(turn*dt*2, 0, 1);
    if (drive && input.button) f = 1;
    if (drive && r) { look(r*dt*1.8,0,1); r = 0; }
  }
  const len = Math.hypot(f,r); if (len>1) { f/=len; r/=len; }
  moving = len > .1;
  const v = (drive ? t.speed : 4.6) * st.swim * (keys.ShiftLeft||keys.ShiftRight ? 1.5 : 1);
  const [fx,fz] = fwd();
  px += (fx*f - fz*r)*v*dt; pz += (fz*f + fx*r)*v*dt;
  const d = Math.hypot(px,pz);
  if (d > FIELD+.5) { px *= (FIELD+.5)/d; pz *= (FIELD+.5)/d; }
  if (d < 1.7 && d>0) { px *= 1.7/d; pz *= 1.7/d; }
  const eye = drive ? 2.5 : 1.7;
  const y = ground(px,pz) + eye + (moving&&!drive ? Math.sin(now*8)*.035 : Math.sin(now*1.4)*.015);
  camera.position.set(px, camera.position.y ? camera.position.y + (y-camera.position.y)*Math.min(1,dt*10) : y, pz);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  camera.updateMatrixWorld();
  if (d < 3.6 && s.carryN) bankIn(false);
  return drive;
}

/* ---------- HUD ---------- */
function marker(id, x, z, show) {
  const e = $(id); e.hidden = !show; if (!show) return;
  const dx = x-px, dz = z-pz, d = Math.hypot(dx,dz);
  const a = Math.atan2(dx,-dz) + yaw;   // 0 = delante
  e.firstElementChild.style.transform = `rotate(${a}rad)`; e.lastElementChild.textContent = Math.round(d)+' m';
}
function hud() {
  $('count').textContent = full(s.total);
  $('barFill').style.width = Math.min(100, Math.log10(s.total+1)/12*100)+'%';
  $('barText').textContent = `${F(s.total)} de 1 billón`;
  $('bank').textContent = F(s.bank);
  $('rate').textContent = st.pps > 0 ? `+${F(st.pps)}/s automático` : `1 ostra = ${F(st.value)} ${st.value===1?'perla':'perlas'}`;
  const k = s.carryN/st.capacity;
  $('bagFill').style.width = k*100+'%'; $('bagBox').classList.toggle('full', k>=1);
  $('bagText').textContent = `${L.BAGS[s.bag].name}: ${full(s.carryN)}/${full(st.capacity)}`;
  const g = nextGoal(s);
  $('goal').textContent = g ? (s.bank>=g[1] ? `¡Ya puedes comprar: ${g[0]}! (tienda)` : `Siguiente: ${g[0]} · ${F(g[1])}`) : 'Objetivo: ¡un billón!';
  $('openShop').classList.toggle('alert', !!g && s.bank>=g[1]);
  $('frenzy').hidden = !(frenzy>0); if (frenzy>0) $('frenzy').textContent = `¡Marea dorada! Todo ×7 · ${Math.ceil(frenzy)} s`;
  const d = Math.hypot(px,pz);
  marker('toChest', 0, 0, d>9 && (k>.6 || d>28));
  const gd = field.golden; marker('toGold', gd?.x, gd?.z, !!gd);
}

function catchGolden() {
  field.removeGolden(); s.golden++; snd.win();
  if (Math.random()<.5) { frenzy = 30; toast('glowing_star','¡Marea dorada!','Todo vale ×7 durante 30 s'); }
  else { restat(); const v = Math.max(st.pps*120, st.value*st.capacity*3, 20); L.bonus(s,v); popText('+'+F(v)); toast('money_bag','¡Perla gigante!','+'+F(v)+' al cofre'); }
}

/* ---------- Calidad gráfica ---------- */
function setQuality(h) {
  high = h; try { localStorage.setItem(KEY+'-gfx', h?'1':'0'); } catch (e) {}
  renderer.shadowMap.enabled = h;
  scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); });
  resize();
}
function resize() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio||1, high?1.5:1);
  renderer.setPixelRatio(pr); renderer.setSize(w,h,false);
  composer.setPixelRatio(pr); composer.setSize(w,h);
  camera.aspect = w/h; camera.fov = w<h ? 82 : 68; camera.updateProjectionMatrix();
  view.resize(w/h);
}

let prev = performance.now(), hudT = 0, slowT = 0, saveT = 0, frames = 0, fpsT = 0, autoChecked = false;
function frame(ms) {
  const raw = Math.min((ms-prev)/1000, 3600); prev = ms;
  const dt = Math.min(raw, .08); now += dt;
  s.time += Math.min(raw,1);
  if (frenzy>0) frenzy -= raw;
  restat();
  L.passive(s, raw, st);
  turnV = 0;
  const drive = move(dt);
  const working = useTool(dt);
  updateShots(dt);
  field.update(dt, now, st, c => { L.bonus(s, st.value); if (Math.hypot(c.x-px,c.z-pz)<12) field.fly(c, ()=>new THREE.Vector3(c.x, ground(c.x,c.z)+.8, c.z), .6); s.opened++; });
  world.update(dt, now, camera.position);
  if (!field.golden && (goldenT -= dt) <= 0) { field.spawnGolden(px,pz); goldenT = rnd(90,160); toast('glowing_star','Ha aparecido una ostra dorada','Sigue la flecha amarilla.'); }
  if (field.golden && Math.hypot(field.golden.x-px, field.golden.z-pz) < (drive?5:2.4)) catchGolden();
  view.update(dt, now, { tool:s.tool, bag:s.bag, fillK:s.carryN/st.capacity, moving, working, progress, drive:moving&&drive, turn:Math.max(-.25,Math.min(.25,turnV)) });
  view.cam.position.set(0,0,0);
  $('ring').style.setProperty('--p', progress); $('ring').classList.toggle('busy', progress>0);

  composer.render(dt);
  // Las manos se dibujan encima, con su propia cámara, para que no atraviesen el decorado
  renderer.autoClear = false; renderer.clearDepth();
  view.scene.position.set(0,0,0); renderer.render(view.scene, view.cam);
  renderer.autoClear = true;

  if ((hudT+=raw) > .1) { hudT = 0; hud(); shop.tick(); }
  if ((slowT+=raw) > .6) {
    slowT = 0; world.syncBuildings(s.build);
    const got = L.checkAch(s); got.forEach(n => toast('trophy', n, 'Logro conseguido'));
    if (s.wonAt && !s.ach.seen) { s.ach.seen = 1; snd.win(); document.exitPointerLock?.(); modal(`<img class="hero" src="assets/icons/crown.webp" alt=""><h2>¡UN BILLÓN DE PERLAS!</h2><p>Lo has logrado en <b>${clock(s.wonAt)}</b>, abriendo <b>${full(s.opened)}</b> ostras.</p>`, [['Seguir buceando']]); }
  }
  if ((saveT+=raw) > 5) { saveT = 0; save(); }
  if (!autoChecked && raw<.5) { frames++; fpsT += raw; if (fpsT>6) { autoChecked = true; if (high && frames/fpsT < 28) { setQuality(false); toast('gear','Gráficos rápidos activados','Puedes cambiarlo en Ajustes.'); } } }
  requestAnimationFrame(frame);
}

async function init() {
  const cv = $('view');
  try { renderer = new THREE.WebGLRenderer({ canvas:cv, antialias:true, powerPreference:'high-performance' }); }
  catch (e) { $('loadText').textContent = 'Tu navegador no puede mostrar gráficos 3D (WebGL).'; return; }
  try { await loadAssets(k => $('loadFill').style.width = k*100+'%'); }
  catch (e) { console.error(e); $('loadText').textContent = 'No se han podido cargar los modelos. Recarga la página.'; return; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(68, 1, .1, 300);
  world = createWorld(scene); field = createField(scene); view = createViewmodel(camera); scene.add(ring);
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth/2, innerHeight/2), .32, .5, .92);
  composer.addPass(bloom); composer.addPass(new OutputPass());

  const saved = read(); s = saved || L.newState();
  shop = createShop(game);
  controls(cv);
  try { high = localStorage.getItem(KEY+'-gfx') !== '0'; } catch (e) {}
  renderer.shadowMap.enabled = high;
  addEventListener('resize', resize); resize(); syncAll();
  document.body.classList.toggle('touch', touch);
  $('loading').hidden = true; hud();

  const away = (Date.now()-s.last)/1000;
  if (saved && away>60 && st.pps>0) {
    const v = st.pps*Math.min(away,8*3600)*.5; L.bonus(s,v);
    modal(`<img class="hero" src="assets/icons/crab.webp" alt=""><h2>¡Has vuelto!</h2><p>En ${clock(away)} tus ayudantes han guardado <b>${full(v)}</b> perlas.</p>`, [['Genial']]);
  } else if (!saved) {
    const how = touch ? 'Muévete con el pulgar izquierdo, mira arrastrando a la derecha y mantén <b>Recoger</b>.' : '<b>WASD</b> para moverte, ratón para mirar, <b>clic mantenido</b> para recoger y <b>E</b> para la tienda.';
    modal(`<img class="hero" src="assets/icons/oyster.webp" alt=""><h2>Un Billón de Perlas</h2><p>Buceas en un fondo cubierto de ostras. Empiezas con tus manos; deposita en el <b>cofre dorado</b>, compra un cubo, herramientas y máquinas, y llega a <b>un billón</b>.</p><p>${how}</p>`, [['¡Al agua!', wake]]);
  }
  window.claude?.hot?.snapshot(() => s);
  window.claude?.hot?.ready?.(d => { const h = d && L.load(d); if (h) { s = h; syncAll(); } });
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.__game = { game, field, world, camera, set(x,z,y,p) { px=x; pz=z; if (y!=null) yaw=y; if (p!=null) pitch=p; } };
  prev = performance.now(); requestAnimationFrame(frame);
}
init();
