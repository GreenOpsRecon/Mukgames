// Entorno: cielo, luces, terreno, hierba con viento y suelo de combate.
import * as THREE from 'three';
import { TIME, ENV, DET, NOISE, lit, detail } from './mat.js';
const col = c => c instanceof THREE.Color ? c.clone() : new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const SUN = V(-.42, .7, .5).normalize();

/** Nebulosa horneada una vez en un cubo: el cielo la remueve después con dos lecturas. En alfa va la densidad. */
const baked = new Map();
function nebula(r, u) {
  const key = [u.top, u.mid, u.low, u.neb].map(c => c.value.getHex()).join(); let b = baked.get(key); if (b && b.det === DET.value) return b.rt.texture;
  if (!b) { if (baked.size > 4) { const [k, o] = baked.entries().next().value; o.rt.dispose(); baked.delete(k); } b = { rt: new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter }) }; baked.set(key, b); } b.det = DET.value;
  const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { ...u, uTime: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `${NOISE}uniform vec3 top,mid,low,neb;varying vec3 d;
    float n3(vec3 p){vec3 w=pow(abs(normalize(p)),vec3(4.));w/=w.x+w.y+w.z;return texture(uDet,vec3(p.yz,13.)).z*w.x+texture(uDet,vec3(p.zx+.37,13.)).z*w.y+texture(uDet,vec3(p.xy+.71,13.)).z*w.z;}
    void main(){vec3 s=normalize(d);float y=s.y,w=n3(s*.42),v=n3(s*.75+vec3(w*.42)),z=n3(s*1.7+vec3(v*.3)),band=exp(-pow(dot(s,normalize(vec3(.35,.8,-.45)))*2.1,2.));
      vec3 c=mix(top*.35,top,smoothstep(-.6,.7,y));float cl=smoothstep(.36,.8,v*.62+z*.38+band*.17);c=mix(c,mid*.75,cl*.85);c+=low*pow(smoothstep(.5,.86,v*.55+w*.45+band*.12),1.6)*1.05*(.5+z);c+=neb*pow(smoothstep(.52,.88,w*.6+z*.4+band*.1),1.5)*1.1;c*=1.-.62*smoothstep(.52,.72,z*.6+(1.-v)*.42)*(.35+.65*band);gl_FragColor=vec4(max(c,vec3(0.)),cl);}` })); s.add(m);
  const cam = new THREE.CubeCamera(.1, 20, b.rt), old = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, clear = r.autoClear; r.shadowMap.autoUpdate = false; r.autoClear = true; cam.update(r, s); r.shadowMap.autoUpdate = auto; r.autoClear = clear; r.setRenderTarget(old); m.geometry.dispose(); m.material.dispose(); return b.rt.texture;
}
const hash = (...p) => { const s = Math.sin(p[0] * 127.1 + p[1] * 311.7 + p[2] * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Espacio vivo: nebulosas que fluyen, estrellas en tres capas, gigante anillado, luna, agujero negro y estrellas fugaces. */
export function sky({ top = '#0a0f3c', mid = '#5a2a9c', low = '#e2558f', glow = '#2fb8e8' } = {}) {
  const u = { ...ENV, uDet: DET, uTime: TIME, top: { value: col(top) }, mid: { value: col(mid) }, low: { value: col(low) }, neb: { value: col(glow) }, sun: { value: SUN }, cube: { value: null }, sA: { value: [V(), V(), V()] }, sD: { value: [V(), V(), V()] }, sF: { value: V() } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
    fragmentShader: `${NOISE}uniform vec3 top,mid,low,neb,sun,sF;uniform vec3 sA[3],sD[3];uniform samplerCube cube;varying vec3 d;
    float cn(vec2 p){return texture(uDet,vec3(p,13.)).z*.66+texture(uDet,vec3(p*2.7+.3,13.)).z*.34;}
    mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,s,0.,1.,0.,-s,0.,c);}
    float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    vec3 stars(vec3 e,float k,float cut,float sz){vec3 p=e*k,i=floor(p),f=fract(p)-.5;float h=h3(i);if(h<cut)return vec3(0.);vec3 o=vec3(h3(i+1.3),h3(i+2.7),h3(i+4.1))-.5;float r=length(f-o*.6),t=.65+.35*sin(uTime*(1.+3.*h3(i+9.))+h*60.);vec3 c=mix(vec3(.6,.78,1.),vec3(1.,.8,.62),h3(i+6.));return c*(exp(-r*r*sz)*t*(.5+2.2*h3(i+3.)));}
    vec4 planet(vec3 d,vec3 c,float r,vec3 a,vec3 b,vec3 air,float ring,float spin){float t=dot(d,c);if(t<.6)return vec4(0.);vec3 off=d-c*t;if(dot(off,off)>r*r*(ring>.5?5.9:1.5))return vec4(0.);vec3 u=normalize(cross(c,vec3(.25,1.,.1))),v=cross(u,c);vec2 q=vec2(dot(off,u),dot(off,v))/r;
      float R0=length(q),m=1.-smoothstep(.985,1.,R0);vec3 n=vec3(q,sqrt(max(0.,1.-R0*R0)));float l=smoothstep(-.1,.85,dot(n,normalize(vec3(-.65,.5,.45)))),lon=atan(n.x,n.z)*.16+uTime*spin,lat=n.y;float w=cn(vec2(lon,lat*.35));float tx=cn(vec2(lon*.6+w*.12,lat*1.3+w*.16));vec3 k=mix(a,b,smoothstep(.28,.74,tx+.12*sin(lat*16.+w*5.)));k=mix(k,b*1.25,smoothstep(.68,.8,w)*.5)*(.03+1.5*l);k+=air*pow(1.-n.z,2.6)*1.7*(.15+l);
      vec2 e=vec2(q.x*.95+q.y*.31,(q.y*.95-q.x*.31)*4.);float R=length(e),rg=smoothstep(1.3,1.36,R)*(1.-smoothstep(2.1,2.18,R))*ring*(.18+.82*smoothstep(.35,.62,cn(vec2(R*1.3,.2))));float front=e.y<0.?1.:1.-m;float shade=.35+.65*smoothstep(-.3,.6,-q.x);vec3 o=mix(k,mix(b,vec3(1.,.9,.8),.4)*1.2*shade,rg*front);float hz=smoothstep(1.16,.98,R0)*(1.-m);return vec4(o+air*hz*.5*(.2+l),max(max(m,rg*front*.8),hz*.5));}
    void main(){vec3 e=normalize(d),s=ry(uTime*.006)*e;float y=e.y;
      float cl=textureCube(cube,s).a,g1=uTime*.045;vec3 wv=s+.055*sin(vec3(g1,g1*1.3+2.,g1*.8+4.)+s.yzx*5.+cl*2.5);vec4 nb=textureCube(cube,wv);vec3 c=nb.rgb*(.94+.1*sin(uTime*.21+s.x*4.+cl*3.));cl=nb.a;float band=exp(-pow(dot(s,normalize(vec3(.35,.8,-.45)))*2.1,2.));
      vec3 st=stars(s,46.,.93,90.)*1.6+stars(ry(uTime*.003)*s,88.,.9,60.)+stars(s,150.,.86,38.)*.55*(1.+band);c+=st*(1.-.5*cl);
      vec3 bh=normalize(vec3(.8,.42,.25));float t=dot(e,bh);if(t>.82){vec3 off=e-bh*t,uu=normalize(cross(bh,vec3(.3,1.,.2))),vv=cross(uu,bh);vec2 q=vec2(dot(off,uu),dot(off,vv))/.062;float r=length(q);vec2 k=vec2(q.x,q.y*3.6);float R=length(k),an=atan(k.y,k.x);float disc=smoothstep(1.35,1.7,R)*smoothstep(4.2,2.,R)*(.45+.75*cn(vec2(an*.32+uTime*.03+1.6/R,R*.22)));float ringL=exp(-pow((r-1.2)*7.,2.));float hole=smoothstep(1.02,1.12,r);c*=mix(hole,1.,step(0.,-q.y)*0.);c+=vec3(1.7,.78,.3)*disc*disc*2.3*((q.y>0.&&r<1.1)?0.:1.)+vec3(1.8,1.05,.6)*ringL*1.3+vec3(.35,.14,.5)*exp(-r*.55)*.6;}
      vec4 p=planet(e,normalize(vec3(-.55,.2,-.8)),.27,vec3(.2,.09,.36),vec3(1.,.58,.42),vec3(.75,.42,1.),1.,.004);c=mix(c,p.rgb,p.a);p=planet(e,normalize(vec3(-.18,.5,-.8)),.045,vec3(.2,.3,.38),vec3(.75,.85,.88),vec3(.5,.8,1.),0.,.008);c=mix(c,p.rgb,p.a);p=planet(e,normalize(vec3(.7,.12,-.72)),.085,vec3(.02,.2,.3),vec3(.2,.95,.75),vec3(.3,1.,.9),0.,.007);c=mix(c,p.rgb,p.a);
      float sd=max(0.,dot(e,sun)),fl=.85+.15*sin(uTime*1.3+atan(e.y,e.x)*9.);c+=vec3(1.,.84,.6)*(pow(sd,2600.)*30.+pow(sd,180.)*.9*fl+pow(sd,14.)*.22);
      for(int i=0;i<3;i++){float f=sF[i];if(f>.6)continue;vec3 dr=sD[i],hd=sA[i],rel=e-hd;float al=dot(rel,dr);if(al>0.||al<-.32||dot(e,hd)<0.)continue;float pr=length(rel-dr*al);c+=vec3(.75,.92,1.)*smoothstep(-.32,0.,al)*exp(-min(80.,pr*pr*9e5*(1.-al*2.)))*smoothstep(0.,.1,f)*smoothstep(.6,.4,f)*2.4;}
      gl_FragColor=vec4(max(c,vec3(0.)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  })); m.renderOrder = 10; m.frustumCulled = false; m.onBeforeRender = (r, s, c) => { u.cube.value = nebula(r, u); for (let k = 0; k < 3; k++) { const T = TIME.value * .13 + k * .37, n = Math.floor(T), f = T - n, a = V(hash(n, k, 1) - .5, .15 + .5 * hash(n, k, 2), hash(n, k, 3) - .5).normalize(), d = V(hash(n, k, 4) - .5, .6, hash(n, k, 5) - .5); d.crossVectors(a, d).normalize(); u.sF.value.setComponent(k, f); u.sD.value[k].copy(d); u.sA.value[k].copy(a).addScaledVector(d, f * 2.2 - .6).normalize(); } m.position.copy(c.getWorldPosition(m.position)); m.updateMatrixWorld(); m.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse, m.matrixWorld); }; return m;
}

let stone; const stoneGeo = () => { if (stone) return stone; const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + .24 * Math.sin(v.x * 3.1 + v.y * 2.3) * Math.cos(v.z * 2.7 + 1) + .11 * Math.sin(v.x * 7 + 2) * Math.sin(v.y * 8 + v.z * 5); v.multiplyScalar(k); p.setXYZ(i, v.x * 1.15, v.y * .8, v.z); } g.computeVertexNormals(); return stone = g; };
/** Cinturón de asteroides, naves de paso y polvo estelar alrededor de «center». Devuelve la función que lo mueve. */
export function cosmos(scene, { center = V(), inner = 70, outer = 190, count = 220, ships = 4, dust = 500, below = -6, under = 0 } = {}) {
  const root = new THREE.Group(); root.position.copy(center); scene.add(root); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, list = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const rocks = new THREE.InstancedMesh(stoneGeo(), lit({ color: '#6b6480', vertexColors: false, kind: 6, raw: true }), count); rocks.frustumCulled = false; for (let i = 0; i < count; i++) list.push({ a: r() * 6.283, d: inner + (outer - inner) * Math.sqrt(r()), y: below + (r() - .5) * 46, k: .5 + 5 * r() ** 4, w: (.004 + .01 * r()) * 1.2, x: r() * 6, z: r() * 6, s: (r() - .5) * .5 }); root.add(rocks);
  if (under) list.forEach((o, i) => { if (i % 3 === 0) { o.d = inner * Math.sqrt(r()); o.y = -under - 40 * r(); } });
  const fleet = []; for (let i = 0; i < ships; i++) { const g = new THREE.Group(), hull = lit({ color: ['#dfe6f5', '#ffb45e', '#8fd8ff', '#ff8fb8'][i % 4], vertexColors: false, kind: 8, raw: true }), b = new THREE.Mesh(new THREE.ConeGeometry(.55, 3.4, 8).rotateX(Math.PI / 2), hull), w = new THREE.Mesh(new THREE.BoxGeometry(3.4, .12, 1.1), hull), t = new THREE.Mesh(new THREE.ConeGeometry(.3, 6, 10, 1, true).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 2.6, 4), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); w.position.z = -.7; t.position.z = -4.6; g.add(b, w, t); root.add(g); fleet.push({ g, a: r() * 6.283, d: inner * (.95 + .5 * r()), y: 9 + 16 * r(), w: (.05 + .05 * r()) * (i % 2 ? 1 : -1), b: r() * 6 }); }
  const P = new Float32Array(dust * 3); for (let i = 0; i < dust; i++) { const a = r() * 6.283, d = outer * .8 * Math.sqrt(r()); P[i * 3] = Math.cos(a) * d; P[i * 3 + 1] = -30 + 60 * r(); P[i * 3 + 2] = Math.sin(a) * d; } const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(P, 3)); const motes = new THREE.Points(dg, new THREE.PointsMaterial({ color: new THREE.Color(.9, 1.2, 1.8), size: .16, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); root.add(motes);
  let t = 0; const step = dt => { t += dt; list.forEach((o, i) => { const a = o.a + t * o.w; rocks.setMatrixAt(i, m.compose(V(Math.cos(a) * o.d, o.y + Math.sin(a * 2 + o.x) * 4, Math.sin(a) * o.d), q.setFromEuler(e.set(o.x + t * o.s, o.z + t * o.s * .7, 0)), V(o.k, o.k, o.k))); }); rocks.instanceMatrix.needsUpdate = true; for (const f of fleet) { const a = f.a + t * f.w; f.g.position.set(Math.cos(a) * f.d, f.y + Math.sin(t * .3 + f.b) * 3, Math.sin(a) * f.d); f.g.rotation.set(0, -a + (f.w > 0 ? 0 : Math.PI), .25 * Math.sign(f.w)); } motes.rotation.y = t * .01; }; step(0); return step;
}

/** Color del terreno: hierba con variación natural, claros secos y tierra pisada según el mapa «uMask» (R tierra, G contacto con edificios). */
const GROUND = `vec3 grassCol(vec2 p,out float dry){float a=n2(p*.09)*.6+n2(p*.31)*.4,b=n2(p*.045+7.);vec3 c=mix(vec3(.020,.120,.070),vec3(.060,.270,.095),smoothstep(.25,.7,a));c=mix(c,vec3(.110,.060,.260),smoothstep(.60,.80,b)*.5);c=mix(c,vec3(.020,.190,.200),smoothstep(.42,.2,b)*.6);dry=smoothstep(.72,.8,n2(p*.21+3.)*.7+n2(p*1.1)*.3);return c;}`;
const MASK = 'uniform sampler2D uMask;uniform vec4 uArea;';
export const mask = { value: null }, area = { value: new THREE.Vector4(0, 0, 1, 1) };
mask.value = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); mask.value.needsUpdate = true;
/** Pinta en el mapa de suelo la tierra pisada alrededor de cada planta rectangular [x, z, ancho, fondo] en metros. */
export function setMask(x0, z0, size, rects) {
  const n = size > 120 ? 1024 : 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), k = n / size; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter';
  const draw = (color, blur, grow) => { g.filter = `blur(${blur * k}px)`; g.fillStyle = color; g.beginPath(); for (const [x, z, w, h] of rects) g.rect((x - x0 - grow) * k, (z - z0 - grow) * k, (w + grow * 2) * k, (h + grow * 2) * k); g.fill(); };
  draw('#f00', .45, .35); draw('#0f0', .4, -.15); mask.value.dispose(); const t = new THREE.CanvasTexture(c); t.flipY = false; mask.value = t; area.value.set(x0, z0, 1 / size, 1 / size);
}
const surf = { uMask: Object.assign(mask, { type: 'sampler2D' }), uArea: Object.assign(area, { type: 'vec4' }) };
const SOIL = `vec4 T=texture(uDet,vec3(p*.33,10.)),U=texture(uDet,vec3(p*.27+.3,11.)),W=texture(uDet,vec3(p*.055,10.));vec4 mk=texture2D(uMask,(p-uArea.xy)*uArea.zw);`;
/** Suelo de cada isla: dos tonos de cubierta, cuánto sustituyen a la hierba y color de la tierra. */
const LAND = { home: ['#000', '#000', 0, '#fff'], jardin: ['#1f8f3a', '#a8d84a', .55, '#fff'], caldera: ['#2a2024', '#54343a', 1, '#7a5a58'], laguna: ['#d8c088', '#5fc0b0', .92, '#f0dcb0'], boreal: ['#b4d2ea', '#e4eefa', 1, '#a8cbe4'], cromo: ['#4a5270', '#8a7ab8', 1, '#9aa0c8'], abismo: ['#2a1c4a', '#6a3fb0', .96, '#8a70c0'] };
const landU = (id, lock) => { const [a, b, k, s] = LAND[id] ?? LAND.home; return { uGA: { type: 'vec3', value: col(a) }, uGB: { type: 'vec3', value: col(b) }, uGS: { type: 'vec3', value: col(s) }, uGK: { type: 'float', value: k }, uLock: Object.assign(lock, { type: 'float' }) }; };
const TINT = 'c=mix(c,mix(uGA,uGB,smoothstep(.25,.75,n2(p*.13+3.)*.6+n2(p*.42)*.4)),uGK);', DIM = '=mix($,vec3(dot($,vec3(.3,.5,.2)))*vec3(.32,.30,.55),uLock*.8);';
/** Grietas (distancia al borde entre celdas) y detalle propio de cada isla sobre c, sRough, bump y fx. */
const CRACK = `float crack(vec2 x,out float id){vec2 n=floor(x),f=fract(x),mg=vec2(0.),mr=vec2(0.);float md=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),o=vec2(h2(n+g),h2(n+g+7.3))*.8+.1,r=g+o-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}id=h2(n+mg+3.1);md=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=mg+vec2(float(i),float(j)),o=vec2(h2(n+g),h2(n+g+7.3))*.8+.1,r=g+o-f;if(dot(mr-r,mr-r)>1e-4)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return md;}\n`;
const WARP = 'float id;vec2 wp=p+vec2(n2(p*.6),n2(p*.6+9.))*1.6;';
const FXS = {
  caldera: `{${WARP}float d=crack(wp*.24,id),hot=smoothstep(.35,.7,n2(p*.09+2.)),w=.03+.075*hot;c*=.75+.5*id;c=mix(c,vec3(.03,.02,.025),1.-smoothstep(w,w+.08,d));float l=1.-smoothstep(w*.35,w,d),h=.6+.4*n2(p*.9-uTime*.25);fx=mix(vec3(1.,.16,.02),vec3(1.8,.85,.2),l*h)*l*h*(.35+1.3*hot);fx+=vec3(.5,.07,.01)*exp(-d*13.)*hot*.6;}`,
  laguna: `{float m=n2(p*.11+20.)*.65+n2(p*.31)*.35,w=smoothstep(.5,.6,m);vec2 q=p*.55+vec2(n2(p*.8+uTime*.35),n2(p*.8-uTime*.3))*1.3;float id,d=crack(q,id);vec3 sea=mix(vec3(.16,.62,.62),vec3(.02,.24,.42),smoothstep(.56,.76,m));sea+=vec3(.35,.6,.55)*pow(1.-min(d*2.2,1.),5.);float foam=smoothstep(.05,.0,abs(m-.545+.012*sin(uTime+p.x)))*.75;c=mix(c,sea,w);c=mix(c,vec3(.95),foam*step(.45,n2(p*3.)));sRough=mix(sRough,.12,w);wet=w;fx=vec3(.02,.1,.12)*w;}`,
  boreal: `{${WARP}float m=smoothstep(.52,.6,n2(p*.1+5.)*.7+n2(p*.3)*.3),d=crack(wp*.3,id),l=1.-smoothstep(.0,.035,d);vec3 ice=mix(vec3(.2,.48,.72),vec3(.45,.75,.9),id);ice=mix(ice,vec3(.95,1.,1.),l);c=mix(c*vec3(.78,.87,1.),ice,m);sRough=mix(sRough,.14,m);wet=m;fx=vec3(.05,.32,.42)*(l*.8+.12)*m;}`,
  cromo: `{vec2 r=vec2(1.732,1.),q=p*.42,a=mod(q,r)-r*.5,b2=mod(q-r*.5,r)-r*.5,h=dot(a,a)<dot(b2,b2)?a:b2,ce=q-h;h=abs(h);float d=.5-max(dot(h,vec2(.866,.5)),h.y),id=h2(ce*3.7),l=1.-smoothstep(.0,.035,d);c=mix(vec3(.15,.16,.24),vec3(.40,.40,.55),id*.7+.15);c*=.72+.5*T.w;c=mix(c,vec3(.03,.03,.06),1.-smoothstep(.03,.05,d));float on=step(.8,h2(ce*1.9+1.)),pu=.5+.5*sin(uTime*1.4+id*30.);fx=mix(vec3(1.,.12,.75),vec3(.15,.75,1.),step(.5,h2(ce*5.1)))*(l*(.18+.5*pu*step(.55,id))+on*smoothstep(.2,.24,d)*(.25+.5*pu));sRough=.35;wet=.7*(1.-l);}`,
  abismo: `{${WARP}float d=crack(wp*.2,id),v=pow(1.-min(d*4.5,1.),6.),k=.5+.5*sin(uTime*.9+n2(p*.2)*14.);c*=.6+.65*id;fx=mix(vec3(.35,.08,1.),vec3(.1,.9,.8),n2(p*.12))*(v*(.35+.9*k));vec2 sp=floor(p*1.6);float s2=step(.93,h2(sp))*smoothstep(.22,.0,length(fract(p*1.6)-.5));fx+=vec3(.3,1.,.75)*s2*(.5+.5*sin(uTime*2.+h2(sp+1.)*40.));}`,
  jardin: `{float m=smoothstep(.62,.7,n2(p*.17+40.));vec2 q=p*2.1,ce=floor(q);float f=step(.72,h2(ce))*smoothstep(.2,.12,length(fract(q)-.5-(vec2(h2(ce+2.),h2(ce+5.))-.5)*.5));vec3 pe=mix(vec3(1.,.45,.7),vec3(1.,.9,.45),step(.5,h2(ce+9.)));c=mix(c,pe,f*(.35+.65*m)*.9);}`
};
export function groundMat(own = { value: V(0, 0, 0) }, grid = { value: 0 }, id = 'home', lock = { value: 0 }) {
  return lit({ look: 0, vertexColors: false, side: THREE.FrontSide, uniforms: { ...landU(id, lock), uOwn: Object.assign(own, { type: 'vec3' }), uGrid: Object.assign(grid, { type: 'float' }), ...surf }, surface: `{
    vec2 p=vWp.xz;${SOIL}float dry;vec3 c=grassCol(p,dry);${TINT}vec2 lp=p-uOwn.xy;float own=step(0.,min(lp.x,lp.y))*step(max(lp.x,lp.y),uOwn.z),e=n2(p*2.3)*.5+n2(p*6.)*.25;
    c*=.55+.75*T.w+.35*(W.w-.5);c*=mix(.6,1.1,smoothstep(.1,.6,T.z));vec3 soil=mix(vec3(.13,.082,.046),vec3(.30,.205,.12),U.w*.8+.2*n2(p*.7));soil*=(.6+.6*U.z)*uGS;
    float s=smoothstep(.42,.62,max(mk.r*1.15,dry*.85*(1.-smoothstep(.6,.9,uGK)))+e*.45-.22+(U.z-.5)*.25);${FXS[id] ? '' : 'c=mix(c,soil,s);'}vec2 dg=mix(T.xy-.5,(U.xy-.5)*1.2,s);bump=mat3(viewMatrix)*vec3(dg.x,0.,dg.y)*2.6;occ=1.-.45*smoothstep(.1,.9,mk.g);sRough=.95;sF0=vec3(.015);refl=.4;vec3 fx=vec3(0.);float wet=0.;${FXS[id] ? `if(s<.98)${FXS[id]}fx*=1.-s;wet*=1.-s;c=mix(c,soil,s);` : ''}refl=mix(refl,1.,wet);sF0=mix(sF0,vec3(.045),wet);bump*=1.-wet*.85;sRough=mix(.95,sRough,1.-s);
    vec2 g=abs(fract(p*.5+.5)-.5)*2.;float ln=(1.-smoothstep(.02,.05,min(g.x,g.y)))*own*uGrid;vec2 b=min(lp,vec2(uOwn.z)-lp);float ed=(1.-smoothstep(.03,.12,abs(min(b.x,b.y))))*step(-.2,min(lp.x,lp.y))*step(max(lp.x,lp.y),uOwn.z+.2)*step(1.,uOwn.z)*(1.-uLock);
    c${DIM.replaceAll('$', 'c')}diffuseColor.rgb=mix(c,vec3(.7,.95,.9),ln*.4);glowAdd=vec3(.2,.85,1.)*(ed*(.35+.12*sin(uTime*2.+p.x+p.y))+ln*.1)+fx*(1.-uLock*.75);}`, pre: GROUND + CRACK });
}
export function arenaMat(tint, accent, rings) {
  return lit({ vertexColors: false, side: THREE.FrontSide, uniforms: { uTint: { type: 'vec3', value: tint }, uAccent: { type: 'vec3', value: accent }, uRings: { type: 'float', value: rings } }, surface: `{
    vec2 p=vWp.xz;float r=length(p),k=uRings>.5?15.:11.;vec2 q=uRings>.5?vec2(atan(p.y,p.x)*3.8197,r*.5):p*.3;vec4 T=texture(uDet,vec3(q,k)),R=texture(uDet,vec3(p*.21,6.));float a=n2(p*.35)*.65+n2(p*1.1)*.35;vec3 c=uTint*(.62+.6*a);
    c*=.45+1.1*mix(T.w,R.w,uRings>.5?.45:.35);bump=mat3(viewMatrix)*vec3(R.x-.5,0.,R.y-.5)*(uRings>.5?1.1:2.6);occ=mix(1.,.6+.4*T.z,uRings>.5?1.:.6);sRough=mix(.42,.8,R.z);sF0=vec3(uRings>.5?.06:.02);
    float sp=1.-smoothstep(.015,.035,abs(sin(atan(p.y,p.x)*6.))*r*.17),rg=1.-smoothstep(.015,.045,min(abs(r-4.4),abs(r-6.4)));float g=max(sp*step(2.1,r),rg)*uRings;diffuseColor.rgb=mix(c,c*.35,g);glowAdd=uAccent*g*(.75+.25*sin(uTime*1.6-r));}` });
}

// ---- Hierba ------------------------------------------------------------------------------------------------------
let blades; const bladeGeo = () => {
  if (blades) return blades; const P = [], N = [], K = [], I = []; let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let b = 0; b < 9; b++) { const a = b * 2.4 + r(), d = .06 + .2 * r(), x = Math.cos(a) * d, z = Math.sin(a) * d, h = .2 + .2 * r(), w = .016 + .012 * r(), t = r() * 6.28, lx = Math.cos(a) * h * (.25 + .4 * r()), lz = Math.sin(a) * h * (.25 + .4 * r()), cx = Math.cos(t) * w, cz = Math.sin(t) * w, o = P.length / 3; for (const [q, k] of [[0, 1], [.5, .8]]) for (const e of [-1, 1]) { P.push(x + lx * q * q + cx * k * e, h * q, z + lz * q * q + cz * k * e); N.push(cx * e * 9, 1, cz * e * 9); K.push(q); } P.push(x + lx, h, z + lz); N.push(0, 1, 0); K.push(1); I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4); }
  blades = new THREE.BufferGeometry(); blades.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); blades.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); blades.setAttribute('tip', new THREE.Float32BufferAttribute(K, 1)); blades.setIndex(I); return blades;
};
const grassMat = (id, lock) => lit({ vertexColors: false, uniforms: { ...surf, ...landU(id, lock) }, vertex: `attribute float tip;uniform vec3 uGA,uGB;uniform float uGK,uLock;varying float vTip;varying vec3 vTone;uniform sampler2D uMask;uniform vec4 uArea;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}${GROUND}
  //main
  {vec2 c=instanceMatrix[3].xz;float dry;vec2 p=c;vec3 tone=grassCol(p,dry);{vec3 c=tone;${TINT}tone=c;}tone${DIM.replaceAll('$', 'tone')}vTone=tone;vec4 mk=texture2D(uMask,(c-uArea.xy)*uArea.zw);float k=1.-smoothstep(.2,.5,max(mk.r*1.15,dry*.85*(1.-smoothstep(.6,.9,uGK))));vTone*=.85+.4*h2(c);vTip=tip;transformed*=k<.12?0.:.55+.45*k;float g=n2(c*.12+uTime*vec2(.5,.35));transformed.xz+=vec2(.8,.55)*tip*tip*(g-.35)*.26+.02*tip*vec2(sin(uTime*3.+c.x*3.),cos(uTime*2.6+c.y*3.));transformed.y-=tip*tip*g*.05;}`,
  surface: `diffuseColor.rgb=vTone*mix(.5,1.75,vTip*vTip*.6+vTip*.4)+vec3(.05,.045,0.)*vTip*vTip;occ=mix(.45,1.,vTip);sRough=.55;sF0=vec3(.02);refl=.25;sSub=.9*vTip;`, pre: `varying float vTip;varying vec3 vTone;` });
/** Prado instanciado por parcelas; «thin» reduce las matas de las parcelas lejanas. */
export function meadow(rect, perM2, inside, seed = 9, cell = 9, id = 'home', lock = { value: 0 }) {
  const mat = grassMat(id, lock);
  const root = new THREE.Group(), [x0, z0, x1, z1] = rect; let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
  for (let z = z0; z < z1; z += cell) for (let x = x0; x < x1; x += cell) { const l = []; for (let i = 0; i < perM2 * cell * cell; i++) { const a = x + r() * cell, b = z + r() * cell, k = .75 + .7 * r(); if (inside(a, b)) l.push(m.compose(V(a, 0, b), q.setFromAxisAngle(up, r() * 6.283), V(k, k, k)).clone()); }
    if (!l.length) continue; const g = new THREE.InstancedMesh(bladeGeo(), mat, l.length); l.forEach((t, i) => g.setMatrixAt(i, t)); g.receiveShadow = true; g.computeBoundingSphere(); g.userData.n = l.length; g.userData.c = V(x + cell / 2, 0, z + cell / 2); root.add(g); }
  root.userData.thin = cam => { for (const g of root.children) { const d = cam.distanceTo(g.userData.c); g.count = Math.max(1, Math.round(g.userData.n * Math.min(1, Math.max(.16, 1.25 - d / 62)))); g.visible = d < 95; } }; return root;
}

/** Escena con cielo, sol con sombras, luz de cielo y suelo, y niebla. «focus» recoloca la sombra donde mira la cámara. */
export function world({ ambient = '#a8b8f4', bounce = '#6a5a6c', fog = '#2a2464', density = .0016, clouds = 0, quality = 1, ...skyColors } = {}) {
  const s = new THREE.Scene(); s.add(sky(skyColors)); s.fog = new THREE.FogExp2(col(fog), density); s.add(new THREE.HemisphereLight(ambient, bounce, 2.15)); ENV.uCloud.value = clouds; ENV.uSky.value.copy(col(skyColors.mid ?? '#5a2a9c')).lerp(col('#5f86e8'), .6); ENV.uHor.value.copy(col(skyColors.low ?? '#e2558f')).lerp(col('#ffe0cc'), .62); ENV.uGnd.value.copy(col(bounce)).multiplyScalar(.7);
  const sun = new THREE.DirectionalLight('#ffe6c2', 4.3); sun.castShadow = quality > 0; const q = quality === 2 ? 4096 : 1024; sun.shadow.mapSize.set(q, q); sun.shadow.normalBias = .035; sun.shadow.bias = -.0004; sun.shadow.intensity = .94; sun.shadow.radius = quality === 2 ? 2.2 : 1.4; s.add(sun, sun.target);
  const back = new THREE.DirectionalLight('#8fc4ff', .7); back.position.set(.47, .34, -.81); s.add(back);
  s.userData.focus = (p, r) => { const c = sun.shadow.camera, step = r / 40; const x = Math.round(p.x / step) * step, z = Math.round(p.z / step) * step; sun.target.position.set(x, 0, z); sun.position.set(x, 0, z).addScaledVector(SUN, 60); if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 5; c.far = 140; c.updateProjectionMatrix(); } };
  s.userData.focus(V(), 16); return s;
}
