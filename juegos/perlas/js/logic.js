/* Economía y estado (sin DOM): la usan el juego y las simulaciones. */
export const GOAL = 1e12;

export const ZONES = [
  { name:'La Laguna',         mult:1,    cost:0,    fog:0x1f8fb4, top:0x63cfe6, sand:0xffe9bd, shell:0x9b84c4 },
  { name:'Arrecife de Coral', mult:3,    cost:4e4,  fog:0x1a6fae, top:0x7fd0f5, sand:0xffd2b0, shell:0xd9776a },
  { name:'El Pecio Hundido',  mult:9,    cost:5e6,  fog:0x155a63, top:0x5aa9a0, sand:0xc2c49a, shell:0x5f8f72 },
  { name:'El Abismo',         mult:27,   cost:4e8,  fog:0x101445, top:0x3a3f95, sand:0x8c84c4, shell:0x5a4bc0 },
  { name:'Atlántida',         mult:80,   cost:2e10,  fog:0x0f5a66, top:0x7ff0d0, sand:0xffe08a, shell:0xd49a2a },
];

/* mode: hold = mantener sobre una ostra; swing = golpe en abanico; suck = aspirar;
   cannon = disparo con explosión; drive = vehículo que recoge al avanzar */
export const TOOLS = [
  { id:'hands',     name:'Tus manos',           icon:'backhand_index_pointing_up', cost:0,     mode:'hold',  time:.6,  count:1,  range:3.4, desc:'Mantén pulsado sobre una ostra para arrancarle la perla.' },
  { id:'knife',     name:'Cuchillo ostrero',    icon:'hook',        cost:150,   mode:'swing', time:.45, count:4,  range:3.6, desc:'Cada tajo abre hasta 4 ostras.' },
  { id:'rake',      name:'Rastrillo de nácar',  icon:'trident_emblem', cost:2e3,  mode:'swing', time:.6, count:14, range:5.2, desc:'Barre hasta 14 ostras de una pasada.' },
  { id:'vacuum',    name:'Aspiradora de perlas',icon:'magnet',      cost:7e4,   mode:'suck',  time:.03, count:1,  range:8.5, desc:'Mantén pulsado y las perlas vuelan hacia ti.' },
  { id:'cannon',    name:'Cañón de burbujas',   icon:'bubbles',     cost:4e6,   mode:'cannon',time:.75, radius:5, range:22,  desc:'Una burbuja gigante revienta un área entera.' },
  { id:'tractor',   name:'Tractor submarino',   icon:'gear',        cost:1.5e8, mode:'drive', width:8,  speed:10,            desc:'Súbete y conduce: arrasa todo lo que pisa.' },
  { id:'harvester', name:'Cosechadora abisal',  icon:'rocket',      cost:5e9,   mode:'drive', width:18, speed:13,            desc:'Un monstruo de 18 metros de boca.' },
];

export const BAGS = [
  { name:'Bolsillos',        cap:10,    cost:0 },
  { name:'Cubo de madera',   cap:40,    cost:30,  icon:'water_wave' },
  { name:'Cesta de buzo',    cap:120,   cost:800, icon:'spiral_shell' },
  { name:'Cofre portátil',   cap:400,   cost:2.5e4, icon:'money_bag' },
  { name:'Tolva',            cap:1500,  cost:1e6, icon:'hammer' },
  { name:'Tanque de presión',cap:6000,  cost:6e7, icon:'gear' },
  { name:'Silo de nácar',    cap:25000, cost:3e9, icon:'classical_building' },
];

export const UPGRADES = [
  { id:'quality', name:'Perlas más finas', icon:'gem_stone',   base:40,   grow:1.72, max:30, desc:'Cada perla vale un 22 % más.' },
  { id:'speed',   name:'Brazos de buzo',   icon:'gloves',      base:60,   grow:2.3,  max:10, desc:'Recoges un 12 % más rápido.' },
  { id:'swim',    name:'Aletas',           icon:'diving_mask', base:100,  grow:2.6,  max:8,  desc:'Nadas un 8 % más rápido.' },
  { id:'regrow',  name:'Plancton',         icon:'seedling',    base:250,  grow:2.6,  max:10, desc:'Las ostras vuelven antes.' },
  { id:'double',  name:'Ostras gemelas',   icon:'four_leaf_clover', base:1500, grow:3.2, max:10, desc:'+10 % de probabilidad de perla doble.' },
];

export const TUBE = { name:'Tubo de burbujas', icon:'high_voltage', cost:6e5, desc:'Al llenarte, las perlas viajan solas al cofre.' };
export const CRAB = { name:'Cangrejo recolector', icon:'crab', base:300, grow:1.55, max:24, rate:.4, desc:'Camina por el fondo recogiendo y depositando él solo.' };

export const BUILDINGS = [
  { id:'fish',  name:'Peces entrenados',  icon:'tropical_fish', base:1e4,   pps:12,  desc:'Un banco de peces que trae perlas al cofre.' },
  { id:'farm',  name:'Granja de ostras',  icon:'oyster',        base:4e5,   pps:150, desc:'Bandejas de cultivo en el borde del lecho.' },
  { id:'dredge',name:'Draga automática',  icon:'anchor',        base:1.5e7, pps:2e3, desc:'Rastrea el fondo día y noche.' },
  { id:'whale', name:'Ballena nodriza',   icon:'spouting_whale',base:6e8,   pps:3e4, desc:'Filtra el océano y escupe perlas.' },
  { id:'temple',name:'Templo de perlas',  icon:'crown',         base:2.5e10,pps:5e5, desc:'Magia atlante: perlas de la nada.' },
];
export const BUILD_GROW = 1.28;

export const ACH = [
  ['first','Primera perla',s=>s.opened>=1], ['bucket','Ya tienes cubo',s=>s.bag>=1], ['knife','Filo afilado',s=>s.tools.knife],
  ['m1','Mil perlas',s=>s.total>=1e3], ['crab','Un amigo con pinzas',s=>s.crabs>=1], ['vac','¡Qué aspiración!',s=>s.tools.vacuum],
  ['m6','Un millón',s=>s.total>=1e6], ['tractor','Al volante',s=>s.tools.tractor], ['m9','Mil millones',s=>s.total>=1e9],
  ['atl','La ciudad perdida',s=>s.zone>=4], ['gold','Brillo dorado',s=>s.golden>=1], ['m11','Cien mil millones',s=>s.total>=1e11],
  ['win','¡UN BILLÓN!',s=>s.total>=GOAL],
];

export function fmt(n) {
  const f = (v,d) => v.toLocaleString('es-ES',{maximumFractionDigits:d,useGrouping:'always'});
  if (n < 10) return f(n,1);
  if (n < 1e4) return f(Math.floor(n),0);
  if (n < 1e6) return f(n/1e3,1)+' mil';
  if (n < 1e9) return f(n/1e6,2)+' M';
  if (n < 1e12) return f(n/1e9,2)+' mil M';
  return f(n/1e12,2)+' B';
}

export function newState() {
  return { v:1, bank:0, total:0, carryN:0, carryV:0, bag:0, tools:{hands:1}, tool:'hands', up:{quality:0,speed:0,swim:0,regrow:0,double:0},
    zone:0, maxZone:0, tube:false, crabs:0, build:{fish:0,farm:0,dredge:0,whale:0,temple:0}, ach:{}, opened:0, golden:0,
    time:0, wonAt:0, sound:true, last:Date.now() };
}

export function stats(s, boost = 1) {
  const q = Math.pow(1.22, s.up.quality), mult = (1 + .02*Object.keys(s.ach).length) * boost;
  const value = ZONES[s.zone].mult * q * mult;
  const passiveMult = Math.sqrt(ZONES[s.maxZone].mult * q) * mult;
  const building = {};
  let pps = s.crabs * CRAB.rate * value;
  for (const b of BUILDINGS) { building[b.id] = b.pps*passiveMult; pps += building[b.id]*s.build[b.id]; }
  return { value, pps, building, capacity: BAGS[s.bag].cap,
    speed: Math.pow(1.12, s.up.speed), swim: 1 + .08*s.up.swim,
    regrow: 34 * Math.pow(.92, s.up.regrow), double: .1*s.up.double };
}

function earn(s, n) { s.total += n; s.bank += n; if (!s.wonAt && s.total >= GOAL) s.wonAt = s.time || 1; }
/* Mete n ostras en la mochila; devuelve cuántas caben */
export function pick(s, n, st) {
  const k = Math.min(n, st.capacity - s.carryN);
  if (k <= 0) return 0;
  let pearls = k;
  for (let i = 0; i < Math.min(k,60); i++) if (Math.random() < st.double) pearls += k/Math.min(k,60);
  s.carryN += k; s.carryV += pearls*st.value; s.opened += k;
  return k;
}
export function deposit(s) { const v = s.carryV; if (v > 0) earn(s, v); s.carryN = 0; s.carryV = 0; return v; }
export function passive(s, dt, st) { earn(s, st.pps*dt); }
export function bonus(s, n) { earn(s, n); }

export const upCost = (s,u) => Math.round(u.base * Math.pow(u.grow, s.up[u.id]));
export const crabCost = s => Math.round(CRAB.base * Math.pow(CRAB.grow, s.crabs));
export const buildCost = (s,b) => Math.round(b.base * Math.pow(BUILD_GROW, s.build[b.id]));
function pay(s, c) { if (s.bank < c) return false; s.bank -= c; return true; }
export function buy(s, kind, id) {
  if (kind==='tool') { const t = TOOLS.find(t=>t.id===id); if (s.tools[id] || !pay(s,t.cost)) return false; s.tools[id]=1; s.tool=id; return true; }
  if (kind==='bag') { const b = BAGS[s.bag+1]; if (!b || !pay(s,b.cost)) return false; s.bag++; return true; }
  if (kind==='up') { const u = UPGRADES.find(u=>u.id===id); if (s.up[id]>=u.max || !pay(s,upCost(s,u))) return false; s.up[id]++; return true; }
  if (kind==='tube') { if (s.tube || !pay(s,TUBE.cost)) return false; s.tube = true; return true; }
  if (kind==='crab') { if (s.crabs>=CRAB.max || !pay(s,crabCost(s))) return false; s.crabs++; return true; }
  if (kind==='build') { const b = BUILDINGS.find(b=>b.id===id); if (!pay(s,buildCost(s,b))) return false; s.build[id]++; return true; }
  if (kind==='zone') {
    if (id <= s.maxZone) { s.zone = id; return true; }
    if (id !== s.maxZone+1 || !pay(s,ZONES[id].cost)) return false; s.zone = s.maxZone = id; return true;
  }
  return false;
}
export function checkAch(s) { const out=[]; for (const [id,name,test] of ACH) if (!s.ach[id] && test(s)) { s.ach[id]=1; out.push(name); } return out; }

export function load(d) {
  if (!d || d.v !== 1) return null;
  const s = newState();
  const num = (x,def,max=Infinity) => Number.isFinite(x) && x >= 0 ? Math.min(x,max) : def;
  for (const k of ['bank','total','carryN','carryV','opened','golden','time','wonAt','last']) s[k] = num(d[k], s[k]);
  s.bag = Math.floor(num(d.bag,0,BAGS.length-1)); s.maxZone = Math.floor(num(d.maxZone,0,ZONES.length-1));
  s.zone = Math.floor(num(d.zone,0,s.maxZone)); s.crabs = Math.floor(num(d.crabs,0,CRAB.max));
  s.tube = d.tube === true; s.sound = d.sound !== false;
  for (const u of UPGRADES) s.up[u.id] = Math.floor(num(d.up?.[u.id],0,u.max));
  for (const b of BUILDINGS) s.build[b.id] = Math.floor(num(d.build?.[b.id],0));
  for (const t of TOOLS) if (d.tools?.[t.id]) s.tools[t.id] = 1;
  s.tool = s.tools[d.tool] ? d.tool : 'hands';
  for (const [id] of ACH) if (d.ach?.[id]) s.ach[id] = 1;
  return s;
}
