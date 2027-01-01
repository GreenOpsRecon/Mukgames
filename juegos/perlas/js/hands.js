/* Lo que se ve en primera persona: manos articuladas, herramientas, recipientes y cabinas. */
import { THREE, assets, fit, mat, mesh } from './gfx.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

const FINGERS = ['index-finger','middle-finger','ring-finger','pinky-finger'];
/* Los modelos traen las articulaciones sueltas: se encadenan para poder doblar los dedos */
function makeHand(side) {
  const o = skClone(assets['hand_'+side].scene), j = {};
  o.updateMatrixWorld(true);
  o.traverse(n => { if (n.isBone) j[n.name] = n; if (n.isMesh) { n.frustumCulled = false; n.material = new THREE.MeshStandardMaterial({ color:0x17222e, roughness:.55 }); } });
  const chains = [['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip'],
    ...FINGERS.map(f => ['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip'].map(p => f+'-'+p))];
  for (const c of chains) { let parent = j.wrist; for (const name of c) { if (!j[name]) continue; parent.attach(j[name]); parent = j[name]; } }
  const bend = [];
  for (const c of chains) c.forEach((name,i) => { const b = j[name]; if (b && !name.endsWith('metacarpal') && !name.endsWith('tip')) bend.push({ b, q:b.quaternion.clone(), thumb:name.startsWith('thumb') }); });
  const g = new THREE.Group(), w = j.wrist, inner = new THREE.Group();
  // Muñeca en el origen, dedos hacia -Z y dorso hacia +Y
  const q = w.getWorldQuaternion(new THREE.Quaternion()).invert(), p = w.getWorldPosition(new THREE.Vector3());
  o.position.copy(p).negate().applyQuaternion(q); o.quaternion.copy(q); inner.add(o); g.add(inner);
  const X = new THREE.Vector3(1,0,0), tmp = new THREE.Quaternion();
  g.curl = k => bend.forEach(x => x.b.quaternion.copy(x.q).multiply(tmp.setFromAxisAngle(X, -k*(x.thumb?.45:1.25))));
  // manga del traje de buzo
  const sleeve = mat(0xf47c20,{roughness:.6}), cuff = mat(0xd9dee4,{metalness:.8,roughness:.3});
  mesh(new THREE.CylinderGeometry(.034,.043,.42,20), sleeve, 0,0,.23, g).rotation.x = -Math.PI/2;
  mesh(new THREE.TorusGeometry(.039,.009,10,24), cuff, 0,0,.025, g);
  g.curl(.3); return g;
}

export function createViewmodel(camera) {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(60, 1, .02, 20);
  scene.add(new THREE.HemisphereLight(0xe6fbff, 0x5a6a70, 2));
  const sun = new THREE.DirectionalLight(0xfff0cf, 1.8); sun.position.set(1,2,1); scene.add(sun);
  const root = new THREE.Group(); scene.add(root);
  const L = makeHand('l'), R = makeHand('r'), tool = new THREE.Group(), bagG = new THREE.Group(), cab = new THREE.Group();
  root.add(L,R,tool,bagG,cab);

  const metal = mat(0xb9c6d2,{metalness:.9,roughness:.28}), dark = mat(0x222b36,{metalness:.5,roughness:.5}), wood = mat(0x9a6536,{roughness:.6}),
    yellow = mat(0xffb627,{metalness:.35,roughness:.35}), red = mat(0xe4483b,{metalness:.35,roughness:.35}), glass = new THREE.MeshStandardMaterial({color:0x9ff3ff,transparent:true,opacity:.35,roughness:.05,metalness:.3}),
    nacre = new THREE.MeshPhysicalMaterial({color:0xfff4ff,roughness:.15,iridescence:1,clearcoat:1,emissive:0x7a679c,emissiveIntensity:.3});
  const cyl = (r1,r2,h,m,parent,x=0,y=0,z=0,seg=24,open=false) => { const c = mesh(new THREE.CylinderGeometry(r1,r2,h,seg,1,open), m, x,y,z, parent); c.rotation.x = -Math.PI/2; return c; };
  const parts = {};

  function buildTool(id) {
    tool.clear(); parts.spin = [];
    if (id==='knife') {
      cyl(.018,.021,.13,wood,tool,0,0,0);
      const s = new THREE.Shape(); s.moveTo(-.02,0); s.lineTo(-.016,.2); s.quadraticCurveTo(0,.26,.018,.2); s.lineTo(.022,0);
      const blade = mesh(new THREE.ExtrudeGeometry(s,{depth:.006,bevelEnabled:true,bevelSize:.003,bevelThickness:.002,bevelSegments:2}), metal, 0,0,-.07, tool); blade.rotation.set(-Math.PI/2,0,0);
      mesh(new THREE.BoxGeometry(.08,.02,.02), yellow, 0,0,-.07, tool);
    } else if (id==='rake') {
      cyl(.016,.016,.8,wood,tool,0,0,-.28);
      mesh(new THREE.BoxGeometry(.42,.04,.04), nacre, 0,0,-.68, tool);
      for (let i=0;i<9;i++) { const t = mesh(new THREE.ConeGeometry(.012,.13,8), metal, -.19+i*.0475,-.075,-.68, tool); t.rotation.x = Math.PI; }
    } else if (id==='vacuum') {
      cyl(.075,.075,.28,yellow,tool,0,0,-.05); cyl(.09,.09,.04,dark,tool,0,0,.08); cyl(.035,.04,.2,dark,tool,0,0,-.28);
      cyl(.11,.04,.14,metal,tool,0,0,-.44,24,true).material.side = THREE.DoubleSide;
      mesh(new THREE.TorusGeometry(.11,.012,10,32), red, 0,0,-.51, tool);
      mesh(new THREE.SphereGeometry(.065,20,14), glass, 0,.085,-.04, tool); mesh(new THREE.SphereGeometry(.03,16,10), nacre, 0,.075,-.04, tool);
    } else if (id==='cannon') {
      cyl(.085,.07,.45,red,tool,0,0,-.14); for (const z of [-.04,-.2,-.35]) mesh(new THREE.TorusGeometry(.088,.013,10,32), yellow, 0,0,z, tool);
      cyl(.11,.085,.08,metal,tool,0,0,-.39,24,true).material.side = THREE.DoubleSide;
      parts.orb = mesh(new THREE.SphereGeometry(.07,24,16), glass, 0,0,-.4, tool);
      mesh(new THREE.SphereGeometry(.08,24,16), glass, 0,.12,.02, tool);
    } else if (id==='hands') {}
  }

  function buildVehicle(id) {
    cab.clear(); parts.wheel = parts.roller = null;
    const big = id==='harvester', body = big ? red : yellow;
    // capó, faros y rodillo delantero
    const hood = mesh(new THREE.SphereGeometry(.6,32,16,0,Math.PI*2,0,Math.PI/2), body, 0,-.78,-1.15, cab); hood.scale.set(big?1.7:1.15,.45,.9);
    mesh(new THREE.BoxGeometry(big?2.6:1.7,.09,.3), dark, 0,-.66,-.72, cab);
    for (const s of [-1,1]) { const x = s*(big?.85:.52); cyl(.07,.055,.1,metal,cab,x,-.56,-1.38); mesh(new THREE.SphereGeometry(.052,16,10), mat(0xffffff,{emissive:0xfff3b0,emissiveIntensity:1.5}), x,-.56,-1.43, cab);
      const strut = mesh(new THREE.CylinderGeometry(.022,.022,1.4), dark, s*(big?1.2:.82),-.2,-.95, cab); strut.rotation.z = s*.12; }
    const roller = new THREE.Group(); roller.position.set(0,-.86,-1.75); cab.add(roller);
    const w = big?3.4:2;
    cyl(.09,.09,w,metal,roller).rotation.set(0,0,Math.PI/2);
    for (let i=0;i<(big?22:13);i++) for (let k=0;k<5;k++) { const a = k/5*6.283 + i*.4, t = mesh(new THREE.ConeGeometry(.03,.13,8), nacre, -w/2+.08+i*(w-.16)/(big?21:12), Math.cos(a)*.14, Math.sin(a)*.14, roller); t.rotation.x = a; }
    parts.roller = roller;
    const wheel = new THREE.Group(); wheel.position.set(0,-.42,-.62); wheel.rotation.x = -.5; cab.add(wheel);
    mesh(new THREE.TorusGeometry(.17,.022,12,40), dark, 0,0,0, wheel);
    for (let i=0;i<3;i++) { const s = mesh(new THREE.BoxGeometry(.018,.17,.012), metal, 0,0,0, wheel); s.geometry.translate(0,.085,0); s.rotation.z = i*2.094+Math.PI; }
    mesh(new THREE.SphereGeometry(.035,16,10), nacre, 0,0,.01, wheel);
    parts.wheel = wheel;
    for (const s of [-1,1]) { const g = mesh(new THREE.CylinderGeometry(.055,.055,.02,24), metal, s*.38,-.5,-.66, cab); g.rotation.x = 1.1; mesh(new THREE.BoxGeometry(.004,.002,.04), red, 0,.012,-.01, g); }
  }

  const fill = new THREE.InstancedMesh(new THREE.SphereGeometry(.017,10,8), nacre, 90);
  function buildBag(level) {
    bagG.clear(); parts.mouth = new THREE.Object3D(); bagG.add(parts.mouth); parts.mouth.position.y = .15; parts.fillR = 0;
    if (level===0) return;
    let r = .095, h = .02;
    if (level===1) bagG.add(fit('wooden_bucket_01', .25));
    else if (level===2) { bagG.add(fit('wicker_basket_01', .27)); r=.09; h=.03; }
    else if (level===3) { bagG.add(fit('treasure_chest', .26)); r=.08; h=.06; }
    else {
      const col = level===4 ? wood : level===5 ? yellow : nacre;
      const t = mesh(new THREE.CylinderGeometry(.115,.075,.18,24,1,true), col, 0,.09,0, bagG); t.material = col.clone(); t.material.side = THREE.DoubleSide;
      mesh(new THREE.TorusGeometry(.116,.012,10,32), metal, 0,.18,0, bagG).rotation.x = Math.PI/2;
      mesh(new THREE.CircleGeometry(.075,24), dark, 0,.005,0, bagG).rotation.x = -Math.PI/2;
      h = .01;
    }
    bagG.add(fill); parts.fillR = r; parts.fillH = h;
    const M = new THREE.Matrix4();
    for (let i=0;i<90;i++) { const layer = Math.floor(i/30), a = i*2.4, rr = r*Math.sqrt((i%30+.5)/30); M.makeTranslation(Math.cos(a)*rr, h+.02+layer*.042+Math.sin(i*7)*.006, Math.sin(a)*rr); fill.setMatrixAt(i,M); }
    fill.instanceMatrix.needsUpdate = true;
  }

  const V = {};
  let cur = '', curBag = -1, swing = 0, swingDur = .4, bobT = 0, aspect = 1;
  V.scene = scene; V.cam = cam;
  V.resize = a => { aspect = a; cam.aspect = a; cam.updateProjectionMatrix(); };
  V.swing = dur => { swing = 1; swingDur = Math.max(.12,dur); };
  /* Punto del mundo donde está la boca del recipiente: a él vuelan las perlas */
  const mouthW = new THREE.Vector3();
  V.target = () => {
    if (curBag===0 || !bagG.visible) mouthW.set(0,-.35,-.7); else mouthW.set(bagG.position.x, bagG.position.y+.14, bagG.position.z);
    return camera.localToWorld(mouthW);
  };
  V.update = (dt, t, { tool:id, bag, fillK, moving, working, progress, drive, turn }) => {
    const driving = id==='tractor'||id==='harvester';
    if (id!==cur) { cur=id; buildTool(id); if (driving) buildVehicle(id); cab.visible = driving; }
    if (bag!==curBag) { curBag=bag; buildBag(bag); }
    const narrow = Math.min(1, aspect/1.35);
    fill.count = Math.ceil(90*fillK);
    bobT += dt*(moving?7:1.6);
    const bx = Math.cos(bobT*.5)*(moving?.012:.003), by = Math.sin(bobT)*(moving?.014:.005);
    root.position.set(bx, by, 0);
    swing = Math.max(0, swing - dt/swingDur);
    const sw = Math.sin((1-swing)*Math.PI) * (swing>0?1:0);
    bagG.visible = bag>0 && !driving;
    bagG.position.set(-.34*narrow-.02, -.35, -.58); bagG.rotation.set(.38,.4,0);
    L.visible = R.visible = true;
    L.rotation.set(0,0,0); R.rotation.set(0,0,0);
    if (driving) {
      const up = .13; cab.position.y = up;
      parts.wheel.rotation.z += ((-turn*6) - parts.wheel.rotation.z)*Math.min(1,dt*8);
      parts.roller.rotation.x -= dt*(drive?11:1);
      const a = parts.wheel.rotation.z;
      for (const [h,s] of [[L,-1],[R,1]]) { const ang = (s<0?Math.PI:0) + a*.6;
        h.position.set(Math.cos(ang)*.175, -.42+up+Math.sin(ang)*.17, -.55); h.rotation.set(.35, s*.15, -s*1.1); h.curl(1.05); }
      root.position.y = by + (drive?Math.sin(t*31)*.004:0);
      tool.visible = false; return;
    }
    tool.visible = true; cab.position.y = 0;
    // recipiente: la mano izquierda lo sujeta por el borde
    if (bag>0) { L.position.set(-.45*narrow-.04, -.27, -.47); L.rotation.set(-.1,-.5,.9); L.curl(1); }
    else { L.position.set(-.24*narrow, -.25, -.5); L.rotation.set(.15,-.2,.25); L.curl(.25+ .1*Math.sin(t*1.5)); }
    const rx = .26*narrow;
    if (id==='hands') {
      // estira el brazo y cierra la mano según avanza la recogida
      const e = working ? Math.min(1, progress*1.6) : 0, pull = working ? Math.max(0,progress-.7)/.3 : sw;
      R.position.set(rx - e*rx*.75, -.27 - e*.02 + pull*.05, -.58 - e*.16 + pull*.12);
      R.rotation.set(.15 - e*.55, .15, -.25);
      R.curl(working ? .15 + progress*.95 : .25+sw*.8);
      tool.visible = false;
    } else if (id==='knife') {
      R.position.set(rx - sw*.28, -.25 + sw*.02, -.58 - sw*.12); R.rotation.set(.55 - sw*.6, .42+sw*.4, -1.25); R.curl(1.15);
      tool.position.set(R.position.x-.02, R.position.y+.005, R.position.z-.085); tool.rotation.set(.25 - sw*.6, .25+sw*.7, 0);
    } else if (id==='rake') {
      const pull = sw;
      R.position.set(rx, -.27, -.54 + pull*.1); R.rotation.set(.3,.35,-1.2); R.curl(1.15);
      tool.position.set(rx-.06 , -.23 - pull*.04, -.6 + pull*.15); tool.rotation.set(.05 - swing*.35, .22 - sw*.3, 0);
      L.visible = bag>0;
    } else {
      const shake = working && id==='vacuum' ? Math.sin(t*70)*.003 : 0;
      const kick = id==='cannon' ? swing*swing*.14 : 0;
      tool.position.set(rx-.03+shake, -.23+shake, -.64+kick); tool.rotation.set(.08+kick*1.2, .13, 0);
      R.position.set(rx+.01, -.32, -.52+kick); R.rotation.set(.5,.35,-1.35); R.curl(1.1);
      if (parts.orb) { const k = 1-swing; parts.orb.scale.setScalar(.2+.8*k); }
    }
  };
  return V;
}
