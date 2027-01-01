/* El lecho de ostras (miles, instanciadas), perlas voladoras, cangrejos y la ostra dorada. */
import { THREE, caustics, mat, mesh, rnd } from './gfx.js';
import { ground, merge, FIELD } from './world.js';

/* Media concha de vieira con costillas y bandas de color */
function shellHalf(up) {
  const NA=14, NR=3, pos=[], col=[], idx=[];
  for (let j=0;j<=NR;j++) for (let i=0;i<=NA;i++) {
    const u=i/NA, r=j/NR, a=-Math.PI*.12 + u*Math.PI*1.24;
    const rib = 1 + .035*Math.cos(u*Math.PI*14), R = .3*r*(j===NR?rib:1);
    const x = Math.cos(a)*R, z = -Math.sin(a)*R + .12*r*r - .02;
    const y = (up?1:-1) * (Math.sin((1-r*r)*1.35)*.16) + Math.cos(u*Math.PI*14)*.012*r;
    pos.push(x, y, z);
    const k = .62 + .38*r + (Math.cos(u*Math.PI*14)*.1) - (j===1?.14:0);
    col.push(k,k,k);
  }
  for (let j=0;j<NR;j++) for (let i=0;i<NA;i++) { const a=j*(NA+1)+i, b=a+NA+1; idx.push(a,b,a+1, a+1,b,b+1); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col,3));
  g.computeVertexNormals(); return g;
}
export function oysterGeo() {
  const bottom = shellHalf(false); bottom.translate(0,.15,0);
  const top = shellHalf(true); top.translate(0,0,.14); top.rotateX(1.25); top.translate(0,.16,-.14);
  // manto rosado sobre el que descansa la perla
  const mantle = new THREE.SphereGeometry(.22,12,5,0,Math.PI*2,0,Math.PI/2); mantle.scale(1,.22,.85); mantle.translate(0,.085,.01);
  const c = []; for (let i=0;i<mantle.attributes.position.count;i++) c.push(1.7,.85,.95);
  mantle.setAttribute('color', new THREE.Float32BufferAttribute(c,3));
  return merge([bottom, top, mantle]);
}

export function createField(scene) {
  const F = {};
  const N = 3200, CELL = 13, chunks = new Map(), list = [];
  const shellMat = caustics(new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.4, metalness:.25, side:THREE.DoubleSide, color:0x9b84c4 }), .25);
  const pearlMat = new THREE.MeshPhysicalMaterial({ color:0xffffff, roughness:.12, iridescence:1, iridescenceIOR:1.6, clearcoat:1, emissive:0x9a86c0, emissiveIntensity:.18 });
  const shellG = oysterGeo(), pearlG = new THREE.SphereGeometry(.082,10,8); pearlG.translate(0,.19,.03);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Yaxis = new THREE.Vector3(0,1,0);
  // Rejilla con desorden para que no queden huecos ni montones
  const cells = [], step = Math.sqrt(Math.PI*(FIELD*FIELD-36)/N);
  for (let x=-FIELD;x<FIELD;x+=step) for (let z=-FIELD;z<FIELD;z+=step) {
    const px = x+rnd(0,step*.8), pz = z+rnd(0,step*.8), r = Math.hypot(px,pz);
    if (r > 6 && r < FIELD) cells.push([px,pz]);
  }
  for (const [x,z] of cells) {
    const key = Math.floor(x/CELL)+','+Math.floor(z/CELL);
    let c = chunks.get(key); if (!c) chunks.set(key, c = { items:[] });
    const o = { x, z, y:ground(x,z), yaw:rnd(0,6.28), s:rnd(1.1,1.5), alive:true, back:0, grow:1, c, i:c.items.length };
    c.items.push(o); list.push(o);
  }
  function place(o, k) {
    Q.setFromAxisAngle(Yaxis, o.yaw); const s = o.s*k;
    M.compose(V.set(o.x,o.y-.02,o.z), Q, S.set(s,s,s));
    o.c.shell.setMatrixAt(o.i, M); o.c.pearl.setMatrixAt(o.i, M);
    o.c.dirty = true;
  }
  for (const c of chunks.values()) {
    c.shell = new THREE.InstancedMesh(shellG, shellMat, c.items.length);
    c.pearl = new THREE.InstancedMesh(pearlG, pearlMat, c.items.length);
    c.items.forEach(o => place(o,1));
    for (const m of [c.shell,c.pearl]) { m.computeBoundingSphere(); m.boundingSphere.radius += 2; scene.add(m); }
    c.shell.receiveShadow = true;
  }
  const growing = new Set();
  F.list = list;
  F.near = (x,z,r) => {
    const out = [];
    for (let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++) for (let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++) {
      const c = chunks.get(i+','+j); if (!c) continue;
      for (const o of c.items) if (o.alive && (o.x-x)**2+(o.z-z)**2 < r*r) out.push(o);
    }
    return out;
  };
  F.take = (o, now, regrow) => { o.alive=false; o.back = now + regrow*rnd(.8,1.2); place(o,0); growing.add(o); };

  // Perlas que vuelan hacia la mochila
  const flyN = 160, fly = new THREE.InstancedMesh(new THREE.SphereGeometry(.07,10,8), pearlMat, flyN), flying = [];
  fly.count = 0; fly.frustumCulled = false; scene.add(fly);
  F.fly = (from, getTarget, size=1) => { if (flying.length < flyN) flying.push({ a:new THREE.Vector3(from.x, from.y+.15, from.z), t:-rnd(0,.08), getTarget, size, lift:rnd(.4,1.1) }); };

  // Cangrejos recolectores
  const crabMat = caustics(mat(0xff5a4d,{roughness:.4}),.4), dark = mat(0x14141c,{roughness:.2});
  function crabModel() {
    const g = new THREE.Group(), legs = [];
    mesh(new THREE.SphereGeometry(.3,20,14), crabMat, 0,.28,0, g).scale.set(1.25,.6,.9);
    for (const s of [-1,1]) {
      mesh(new THREE.CylinderGeometry(.025,.025,.18), crabMat, s*.1,.48,.18, g); mesh(new THREE.SphereGeometry(.06,10,8), dark, s*.1,.58,.18, g);
      const arm = mesh(new THREE.CapsuleGeometry(.055,.22,4,8), crabMat, s*.38,.3,.22, g); arm.rotation.set(1.1,0,-s*.6);
      const claw = mesh(new THREE.SphereGeometry(.14,12,10,0,6.28,0,2.5), crabMat, s*.47,.37,.42, g); claw.rotation.x = 1.9; claw.scale.set(1,1.4,.7);
      for (let i=0;i<3;i++) { const l = mesh(new THREE.CapsuleGeometry(.03,.34,3,6), crabMat, s*.46,.16,.08-i*.17, g); l.rotation.z = s*.9; legs.push(l); }
    }
    g.traverse(m => { if (m.isMesh) m.castShadow = true; });
    g.userData.legs = legs; return g;
  }
  const crabs = [];
  F.setCrabs = n => {
    while (crabs.length < n) { const a=rnd(0,6.28), o = { m:crabModel(), x:Math.cos(a)*8, z:Math.sin(a)*8, target:null, wait:0 }; scene.add(o.m); crabs.push(o); }
    while (crabs.length > n) scene.remove(crabs.pop().m);
  };

  // Ostra dorada gigante
  const goldMat = new THREE.MeshStandardMaterial({ vertexColors:true, color:0xffc531, metalness:.8, roughness:.25, emissive:0xa86400, emissiveIntensity:.6, side:THREE.DoubleSide });
  let golden = null;
  F.spawnGolden = (px,pz) => {
    let x,z; do { const a=rnd(0,6.28), r=rnd(14,30); x=px+Math.cos(a)*r; z=pz+Math.sin(a)*r; } while (Math.hypot(x,z)>FIELD-3 || Math.hypot(x,z)<8);
    const g = new THREE.Group(); const sh = mesh(shellG, goldMat, 0,0,0, g); sh.scale.setScalar(3.5);
    mesh(new THREE.SphereGeometry(.32,24,16), pearlMat, 0,.42,0, g);
    mesh(new THREE.CylinderGeometry(.4,1.1,30,20,1,true), new THREE.MeshBasicMaterial({color:0xffd34d,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}), 0,15,0, g);
    g.position.set(x, ground(x,z), z); scene.add(g); golden = { x, z, m:g, life:45 };
  };
  F.removeGolden = () => { if (golden) scene.remove(golden.m); golden = null; };
  Object.defineProperty(F,'golden',{ get:()=>golden });

  F.update = (dt, now, st, onCrab) => {
    for (const o of growing) {
      if (now < o.back) continue;
      if (!o.alive) { o.alive = true; o.grow = .05; }
      o.grow = Math.min(1, o.grow + dt*1.5); place(o, o.grow);
      if (o.grow >= 1) growing.delete(o);
    }
    let n = 0;
    for (let i=flying.length-1;i>=0;i--) {
      const f = flying[i]; f.t += dt*2.6;
      if (f.t >= 1) { flying.splice(i,1); continue; }
      const t = Math.max(0,f.t), e = t*t*(3-2*t), to = f.getTarget();
      V.lerpVectors(f.a, to, e); V.y += Math.sin(t*Math.PI)*f.lift;
      const s = f.size*(1-t*.8);
      M.compose(V, Q.identity(), S.set(s,s,s)); fly.setMatrixAt(n++, M);
    }
    fly.count = n; fly.instanceMatrix.needsUpdate = true;
    for (const c of crabs) {
      const legs = c.m.userData.legs;
      if (c.wait > 0) c.wait -= dt;
      else if (!c.target || !c.target.alive) {
        let near = F.near(c.x,c.z,7); if (!near.length) near = F.near(c.x,c.z,30);
        c.target = near.length ? near[Math.floor(Math.random()*near.length)] : null; if (!c.target) c.wait = 1;
      } else {
        const dx=c.target.x-c.x, dz=c.target.z-c.z, d=Math.hypot(dx,dz);
        if (d < .45) { F.take(c.target, now, st.regrow); onCrab(c); c.wait = .5; c.target = null; }
        else { const v=Math.min(d, 2.4*dt); c.x+=dx/d*v; c.z+=dz/d*v; c.m.rotation.y = Math.atan2(dx,dz); legs.forEach((l,i)=>l.rotation.x=Math.sin(now*14+i*1.7)*.35); }
      }
      c.m.position.set(c.x, ground(c.x,c.z), c.z);
    }
    if (golden) { golden.life -= dt; golden.m.children[0].rotation.y += dt; golden.m.children[1].position.y = .5+Math.sin(now*4)*.1; if (golden.life<=0) F.removeGolden(); }
    for (const c of chunks.values()) if (c.dirty) { c.shell.instanceMatrix.needsUpdate = c.pearl.instanceMatrix.needsUpdate = true; c.dirty = false; }
  };
  F.setZone = z => shellMat.color.set(z.shell);
  return F;
}
