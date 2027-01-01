/* Escenario: arena, agua, decorado, peces, partículas, base y edificios. */
import { THREE, uni, caustics, assets, fit, mat, mesh, rnd } from './gfx.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

export const FIELD = 52;
export function ground(x,z) {                // altura del fondo
  const r = Math.hypot(x,z);
  let h = Math.sin(x*.09)*Math.cos(z*.11)*.45 + Math.sin(x*.23+z*.17)*.18;
  h *= Math.min(1, Math.max(0,(r-6)/8));
  if (r > FIELD+2) h += Math.min(5, Math.pow((r-FIELD-2)*.14, 2)) * (1 + .4*Math.sin(Math.atan2(z,x)*9));
  return h;
}
let seed = 7; const sr = () => (seed = (seed*16807) % 2147483647) / 2147483647;
const between = (a,b) => a + sr()*(b-a);

export function createWorld(scene) {
  const W = {};
  scene.fog = new THREE.FogExp2(0x1f8fb4, .021);
  const hemi = new THREE.HemisphereLight(0xcdf6ff, 0x4a6a58, 1.5); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d0, 2.4); sun.position.set(12,30,8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -28; sc.right = sc.top = 28; sc.far = 80;
  sun.shadow.bias = -.0006; scene.add(sun, sun.target);

  // Arena
  const g = new THREE.PlaneGeometry(200,200,200,200); g.rotateX(-Math.PI/2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i=0;i<p.count;i++) { p.setY(i, ground(p.getX(i),p.getZ(i))); uv.setXY(i, p.getX(i)/9, p.getZ(i)/9); }
  g.computeVertexNormals();
  const sandMat = caustics(new THREE.MeshStandardMaterial({ map:assets.sand_diff, normalMap:assets.sand_nor, roughness:.95, color:0xffe9bd }), .75);
  const floor = mesh(g, sandMat, 0,0,0, scene); floor.receiveShadow = true;

  // Cielo de agua (cúpula) y superficie brillante
  const dome = { top:{value:new THREE.Color()}, fog:{value:new THREE.Color()} };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(150,32,20), new THREE.ShaderMaterial({
    uniforms:{...dome, uTime:uni.time}, side:THREE.BackSide, depthWrite:false, fog:false,
    vertexShader:'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform vec3 top,fog; uniform float uTime; varying vec3 d;
      void main(){ float h=clamp(d.y,0.,1.); vec3 c=mix(fog,top,pow(h,.8));
        vec2 q=d.xz/max(d.y,.12)*16.; float w=sin(q.x+uTime*.7+sin(q.y*1.3+uTime))*sin(q.y*1.1-uTime*.5+sin(q.x*.9));
        c+=pow(max(w,0.),5.)*smoothstep(.2,.9,h)*.1;
        c+=vec3(1.,.97,.85)*pow(max(dot(d,normalize(vec3(12.,30.,8.))),0.),60.)*.45;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` })));

  // Rayos de luz
  const rayMat = new THREE.ShaderMaterial({ uniforms:{uTime:uni.time}, transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending,
    vertexShader:'varying vec2 u; varying float ph; varying float dist; void main(){u=uv; vec4 w=modelMatrix*vec4(position,1.); ph=modelMatrix[3].x*.37+modelMatrix[3].z*.21; vec4 v=viewMatrix*w; dist=-v.z; gl_Position=projectionMatrix*v;}',
    fragmentShader:'uniform float uTime; varying vec2 u; varying float ph; varying float dist; void main(){ float a=sin(u.x*3.14159); a*=a; a*=smoothstep(0.,.35,u.y)*(.6+.4*sin(uTime*.5+ph)); a*=smoothstep(4.,16.,dist); gl_FragColor=vec4(.65,.92,1.,a*.085);}' });
  for (let i=0;i<22;i++) {
    const m = mesh(new THREE.PlaneGeometry(rnd(1.5,4.5), 34), rayMat, rnd(-50,50), 14, rnd(-50,50), scene);
    m.rotation.set(0, rnd(0,3.14), .28);
  }

  // Rocas del borde
  const rockKeys = ['rock_07','rock_face_01'];
  for (let i=0;i<70;i++) {
    const a = i/70*Math.PI*2 + between(-.05,.05), r = FIELD + between(3,14), x = Math.cos(a)*r, z = Math.sin(a)*r;
    const o = fit(rockKeys[i%2], between(3,9)); o.position.set(x, ground(x,z)-.6, z); o.rotation.y = between(0,6.28);
    o.traverse(m => { if (m.isMesh) { caustics(m.material,.4); } }); scene.add(o);
  }

  // Corales, algas y abanicos
  const decor = new THREE.Group(); scene.add(decor);
  function branch(parts, from, dir, len, rad, depth) {
    const to = from.clone().addScaledVector(dir,len), mid = from.clone().lerp(to,.5).add(new THREE.Vector3(between(-.1,.1),0,between(-.1,.1)));
    parts.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from,mid,to), 5, rad, 6));
    const tip = new THREE.SphereGeometry(rad*1.15,6,5); tip.translate(to.x,to.y,to.z); parts.push(tip);
    if (depth>0) for (let i=0;i<2;i++) branch(parts, to, dir.clone().add(new THREE.Vector3(between(-.8,.8),between(0,.4),between(-.8,.8))).normalize(), len*.75, rad*.75, depth-1);
  }
  const corals = [];
  for (let v=0;v<4;v++) { const parts=[]; for (let i=0;i<3;i++) branch(parts, new THREE.Vector3(between(-.2,.2),0,between(-.2,.2)), new THREE.Vector3(between(-.5,.5),1,between(-.5,.5)).normalize(), .55, .09, 2); corals.push(merge(parts)); }
  const brain = new THREE.IcosahedronGeometry(.7, 5); { const q = brain.attributes.position, v = new THREE.Vector3();
    for (let i=0;i<q.count;i++) { v.fromBufferAttribute(q,i); const k = 1 + .09*Math.sin(v.x*14+Math.sin(v.y*11)*2)*Math.sin(v.z*14); v.multiplyScalar(k); v.y *= .65; q.setXYZ(i,v.x,v.y,v.z); } brain.computeVertexNormals(); }
  const blade = new THREE.PlaneGeometry(.22, 2.6, 1, 10); blade.translate(0,1.3,0); { const q=blade.attributes.position; for (let i=0;i<q.count;i++) { const y=q.getY(i); q.setX(i, q.getX(i)*(1-y/2.9) + Math.sin(y*4)*.07); } blade.computeVertexNormals(); }
  const cols = [0xff6f91,0xff9f45,0xc86bfa,0xff5d5d,0xffd166,0x49d6c4];
  function scatter(geo, material, n, rmin, rmax, smin, smax, clump=1, tint) {
    const im = new THREE.InstancedMesh(geo, material, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    let cx=0, cz=0;
    for (let i=0;i<n;i++) {
      if (i%clump===0) { const a=between(0,6.28), r=between(rmin,rmax); cx=Math.cos(a)*r; cz=Math.sin(a)*r; }
      const x = cx + (clump>1?between(-1,1):0), z = cz + (clump>1?between(-1,1):0), s = between(smin,smax);
      q.setFromAxisAngle(new THREE.Vector3(0,1,0), between(0,6.28));
      m.compose(new THREE.Vector3(x, ground(x,z)-.05, z), q, new THREE.Vector3(s,s,s)); im.setMatrixAt(i,m);
      if (tint) im.setColorAt(i, c.set(tint[Math.floor(sr()*tint.length)]));
    }
    im.castShadow = geo!==blade; im.receiveShadow = true; decor.add(im); return im;
  }
  const coralMat = caustics(mat(0xffffff,{roughness:.6}), .45);
  corals.forEach(c => scatter(c, coralMat, 55, FIELD-4, FIELD+11, .7, 2.2, 1, cols));
  corals.forEach(c => scatter(c, coralMat, 5, 10, FIELD-8, .35, .7, 1, cols));
  scatter(brain, coralMat, 60, FIELD-6, FIELD+12, .6, 1.9, 1, cols);
  const weedMat = caustics(mat(0xffffff,{side:THREE.DoubleSide, roughness:.7}), .3, .06);
  scatter(blade, weedMat, 1400, FIELD-3, FIELD+16, .7, 2.4, 14, [0x2f9e5a,0x5cbf4a,0x1f7f62,0x8fbf3a]);
  scatter(blade, weedMat, 260, 9, FIELD-4, .25, .6, 10, [0x2f9e5a,0x5cbf4a,0x1f7f62]);
  const peb = new THREE.DodecahedronGeometry(.14,0);
  scatter(peb, caustics(mat(0x9a948c),.5), 500, 4, FIELD, .4, 1.6, 3);
  for (let i=0;i<40;i++) { const a=between(0,6.28), r=between(9,FIELD), x=Math.cos(a)*r, z=Math.sin(a)*r; const o=fit('lambis_shell', between(.35,.8)); o.position.set(x,ground(x,z),z); o.rotation.y=between(0,6.28); decor.add(o); }

  // Peces nadando
  const swimmers = [];
  function swimmer(key, len, r, y, speed, color) {
    const src = assets[key], o = skClone(src.scene);
    // La animación reescala el esqueleto: se mide con la primera pose ya aplicada
    const mixer = new THREE.AnimationMixer(o); const act = mixer.clipAction(src.animations[0]); act.timeScale = len>4?.5:1; act.play(); mixer.update(.01);
    o.updateMatrixWorld(true);
    const box = new THREE.Box3(), v = new THREE.Vector3();
    o.traverse(m => { if (!m.isSkinnedMesh) return; m.skeleton.update(); for (let i=0;i<m.geometry.attributes.position.count;i++) box.expandByPoint(m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld)); });
    const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const k = len/Math.max(s.x,s.y,s.z); const holder = new THREE.Group(), inner = new THREE.Group();
    o.position.sub(c); inner.add(o); inner.scale.setScalar(k); holder.add(inner);
    o.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.material = (Array.isArray(m.material)?m.material:[m.material]).map(x => { const n = x.clone(); n.roughness=.55; n.metalness=0; if (color) n.color.lerp(new THREE.Color(color),.6); return n; }); if (m.material.length===1) m.material=m.material[0]; } });
    mixer.update(Math.random());
    const f = { o:holder, mixer, r, y, sp:speed/r, a:rnd(0,6.28), cx:rnd(-8,8), cz:rnd(-8,8), ph:rnd(0,6) };
    swimmers.push(f); scene.add(holder); return f;
  }
  const fishCols = [0xffa62b,0x4cc9f0,0xf72585,0xffe14d,0x80ed99];
  for (let s=0;s<6;s++) { const r=rnd(12,44), y=rnd(3,8), sp=rnd(1.2,2.4), a=rnd(0,6.28), key='fish'+(1+s%3);
    for (let i=0;i<6;i++) { const f = swimmer(key, rnd(.7,1.15), r+rnd(-1.5,1.5), y+rnd(-.8,.8), sp, fishCols[s%5]); f.a = a + rnd(-.18,.18); f.cx = s*3-8; f.cz = 5-s*2; f.sp = (s%2?1:-1)*sp/r; } }
  swimmer('manta',4,30,9,1.6); swimmer('manta',3,18,11,1.4); swimmer('shark',4.5,46,6,2.2); swimmer('dolphin',3,34,12,4); swimmer('dolphin',2.6,37,13,4); swimmer('whale',14,75,20,3);

  // Burbujas y nieve marina
  const dot = (() => { const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d');
    const gr=x.createRadialGradient(32,32,2,32,32,30); gr.addColorStop(0,'rgba(255,255,255,.15)'); gr.addColorStop(.75,'rgba(255,255,255,.35)'); gr.addColorStop(.9,'rgba(255,255,255,.9)'); gr.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=gr; x.fillRect(0,0,64,64); x.fillStyle='#fff'; x.beginPath(); x.arc(23,22,5,0,7); x.fill(); return new THREE.CanvasTexture(c); })();
  function cloud(n, size, opacity) {
    const geo = new THREE.BufferGeometry(), a = new Float32Array(n*3);
    for (let i=0;i<n;i++) a.set([rnd(-18,18), rnd(0,12), rnd(-18,18)], i*3);
    geo.setAttribute('position', new THREE.BufferAttribute(a,3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map:dot, size, transparent:true, opacity, depthWrite:false })); pts.frustumCulled=false; scene.add(pts); return pts;
  }
  const snow = cloud(700, .035, .7), bubs = cloud(90, .14, .8);

  // Base: cofre donde se depositan las perlas
  const base = new THREE.Group(); scene.add(base);
  const chest = fit('treasure_chest', 2.2); chest.rotation.y = 0; base.add(chest);
  chest.traverse(m => { if (m.isMesh) { m.castShadow = true; caustics(m.material,.25); } });
  const ring = mesh(new THREE.TorusGeometry(2.6,.09,10,60), mat(0xffd76a,{emissive:0xffb020,emissiveIntensity:.45}), 0,.08,0, base); ring.rotation.x = Math.PI/2;
  const beam = mesh(new THREE.CylinderGeometry(.5,1.4,22,24,1,true), new THREE.MeshBasicMaterial({color:0xffd76a,transparent:true,opacity:.09,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}), 0,11,0, base);
  const bigPearl = mesh(new THREE.SphereGeometry(.34,32,20), new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.12,iridescence:1,clearcoat:1,emissive:0x8a74b0,emissiveIntensity:.35}), 0,2.7,0, base);

  // Edificios de producción alrededor del lecho
  const builds = new THREE.Group(); scene.add(builds);
  const metal = caustics(mat(0x8aa4b8,{metalness:.6,roughness:.4}),.3), wood = caustics(mat(0x8a5a34),.3), stone = caustics(mat(0xe9e2c8),.4), glow = mat(0xaef6ff,{emissive:0x4fdcff,emissiveIntensity:1.4}), yellow = caustics(mat(0xffb627,{metalness:.2,roughness:.4}),.3);
  const spin = [];
  const make = {
    farm(g) { for (let y=0;y<3;y++) { mesh(new THREE.BoxGeometry(3,.1,1.6), wood, 0,.5+y*.75,0, g); for (let i=0;i<5;i++) mesh(new THREE.SphereGeometry(.22,12,8,0,6.3,0,1.6), stone, -1.2+i*.6, .56+y*.75, 0, g); }
      for (const x of [-1.5,1.5]) for (const z of [-.8,.8]) mesh(new THREE.CylinderGeometry(.08,.08,2.6), wood, x,1.3,z, g); },
    dredge(g) { mesh(new THREE.BoxGeometry(2.6,1.2,2), yellow, 0,1,0, g); mesh(new THREE.CylinderGeometry(.35,.35,2.2), metal, -.7,2.4,0, g);
      const w = mesh(new THREE.TorusGeometry(1.1,.14,8,24), metal, 1.7,1.1,0, g); w.rotation.y = Math.PI/2; for (let i=0;i<6;i++) mesh(new THREE.BoxGeometry(.5,.4,.3), yellow, Math.cos(i)*1.1, Math.sin(i)*1.1, 0, w); spin.push(w);
      for (const z of [-1,1]) { const t = mesh(new THREE.CapsuleGeometry(.35,2,6,12), metal, 0,.35,z*1.1, g); t.rotation.z = Math.PI/2; } },
    temple(g) { mesh(new THREE.CylinderGeometry(3.4,3.8,.6,8), stone, 0,.3,0, g); for (let i=0;i<8;i++) { const a=i/8*6.283; mesh(new THREE.CylinderGeometry(.24,.3,3.6,12), stone, Math.cos(a)*2.8, 2.4, Math.sin(a)*2.8, g); }
      mesh(new THREE.TorusGeometry(2.8,.28,8,32), stone, 0,4.4,0, g).rotation.x = Math.PI/2; const s = mesh(new THREE.SphereGeometry(1,32,20), glow, 0,2.6,0, g); spin.push(s); },
  };
  let sig = '';
  W.syncBuildings = b => {
    const s = [b.farm,b.dredge,b.temple,b.fish,b.whale].map(n=>Math.min(n,8)).join();
    if (s===sig) return; sig = s; builds.clear(); spin.length = 0;
    [['farm',0],['dredge',2.1],['temple',4.2]].forEach(([k,a0]) => { for (let i=0;i<Math.min(b[k],5);i++) { const a=a0+i*.22, r=FIELD+1.5, g=new THREE.Group(); make[k](g); g.position.set(Math.cos(a)*r, ground(Math.cos(a)*r,Math.sin(a)*r), Math.sin(a)*r); g.lookAt(0,g.position.y,0); g.traverse(m=>{if(m.isMesh)m.castShadow=true}); builds.add(g); } });
    const extra = (key,n,len,r,y) => { while (swimmers.filter(f=>f.tag===key).length < n) { const f = swimmer(key==='whale'?'whale':'fish2', len, r+rnd(-2,2), y+rnd(-.5,.5), 2.5, key==='fish'?0xffd700:0); f.tag = key; f.cx=f.cz=0; } };
    extra('fish', Math.min(b.fish,8), .6, 7, 3); extra('whale', Math.min(b.whale,3), 7, 26, 11);
  };

  W.swimmers = swimmers;
  W.setZone = z => {
    scene.fog.color.set(z.fog); dome.fog.value.set(z.fog); dome.top.value.set(z.top); sandMat.color.set(z.sand);
    hemi.color.set(z.top); scene.background = scene.fog.color;
  };
  W.update = (dt, t, eye) => {
    uni.time.value = t;
    sun.position.set(eye.x+12, 30, eye.z+8); sun.target.position.set(eye.x,0,eye.z);
    for (const f of swimmers) {
      f.mixer.update(dt); f.a += f.sp*dt;
      const x = f.cx + Math.cos(f.a)*f.r, z = f.cz + Math.sin(f.a)*f.r, y = f.y + Math.sin(t*.5+f.ph)*.7;
      f.o.position.set(x,y,z);
      const d = Math.sign(f.sp); f.o.lookAt(x - Math.sin(f.a)*d, y, z + Math.cos(f.a)*d);
    }
    for (const [pts, vy] of [[snow,-.12],[bubs,.9]]) {
      const a = pts.geometry.attributes.position;
      for (let i=0;i<a.count;i++) {
        let x=a.getX(i), y=a.getY(i)+vy*dt, z=a.getZ(i);
        if (y<0) y=12; if (y>12) y=0;
        if (x-eye.x>18) x-=36; if (x-eye.x<-18) x+=36; if (z-eye.z>18) z-=36; if (z-eye.z<-18) z+=36;
        a.setXYZ(i,x,y,z);
      }
      a.needsUpdate = true;
    }
    bigPearl.position.y = 2.7 + Math.sin(t*1.5)*.15; bigPearl.rotation.y = t;
    spin.forEach(s => s.geometry.type==='TorusGeometry' ? s.rotation.z += dt : s.position.y = 2.6+Math.sin(t*2)*.2);
  };
  return W;
}
export function merge(geos) {
  const pos=[], nor=[], col=[];
  let hasCol = geos[0].attributes.color;
  for (let g of geos) { const n = g.index ? g.toNonIndexed() : g; pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); if (hasCol) col.push(...n.attributes.color.array); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor,3));
  if (hasCol) out.setAttribute('color', new THREE.Float32BufferAttribute(col,3));
  return out;
}
