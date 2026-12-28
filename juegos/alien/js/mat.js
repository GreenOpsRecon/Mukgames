// Materiales: luz ilustrada con relieve, brillo y reflejos según el tipo de superficie de cada pieza.
import * as THREE from 'three';

export const TIME = { value: 0 };
const col = c => c instanceof THREE.Color ? c.clone() : new THREE.Color(c), S = 512, L = 16;

// ---- Relieve de los materiales: 16 capas (pendiente x, pendiente y, altura, tono) ---------------------------------
export const DET = { value: new THREE.DataArrayTexture(new Uint8Array(4 * L).fill(128), 1, 1, L) }; DET.value.needsUpdate = true;
export async function loadDetail(url) {
  const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = S * 2; c.height = S; const x = c.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(S * S * 4 * L), m = S - 1;
  for (let k = 0; k < L; k++) {
    x.drawImage(im, 0, k * S, S * 2, S, 0, 0, S * 2, S); const d = x.getImageData(0, 0, S * 2, S).data, h = (i, j) => d[((j & m) * S * 2 + (i & m)) * 4], g = v => Math.max(0, Math.min(255, 127.5 + v * .75));
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = (k * S * S + j * S + i) * 4; out[o] = g(h(i + 1, j) - h(i - 1, j)); out[o + 1] = g(h(i, j + 1) - h(i, j - 1)); out[o + 2] = h(i, j); out[o + 3] = d[(j * S * 2 + S + i) * 4]; }
  }
  const t = new THREE.DataArrayTexture(out, S, S, L); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; DET.value.dispose(); DET.value = t;
}

// ---- Entorno común: colores que reflejan las superficies y sombra de nubes ----------------------------------------
export const ENV = { uSky: { value: col('#5f9fe8') }, uHor: { value: col('#ffe6cf') }, uGnd: { value: col('#4a5a48') }, uCloud: { value: 0 } };
const HEAD = `precision highp sampler2DArray;uniform sampler2DArray uDet;uniform float uTime,uCloud;uniform vec3 uSky,uHor,uGnd;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 envc(vec3 r,float k){float y=r.y;vec3 c=mix(uHor,uSky,smoothstep(-.02-k*.5,.55+k*.5,y));c=mix(uGnd,c,smoothstep(-.12-k*.6,.05+k*.6,y));float w=smoothstep(.55-k*.4,.8+k*.2,dot(r,normalize(vec3(-.45,.7,.55))));return c+vec3(1.,.95,.86)*w*(1.-k)*1.3;}`;
export const NOISE = HEAD;
// tipo: repeticiones por metro, relieve, contraste de tono, aspereza  /  reflejo, piel translúcida, metal
const KIND = `const vec4 SA[16]=vec4[16](vec4(1.,.25,.25,.5),vec4(1.7,.55,.4,.48),vec4(1.15,1.,.85,.82),vec4(1.25,1.15,.6,.36),vec4(1.05,1.1,.6,.6),vec4(1.3,.9,.5,.44),vec4(.42,1.5,.95,.85),vec4(.7,1.6,.9,.9),vec4(.62,.75,.75,.3),vec4(1.6,.6,.6,.35),vec4(.6,1.2,.9,.9),vec4(.5,1.3,.9,.95),vec4(.6,1.,.7,.9),vec4(1.,.3,.3,.5),vec4(.8,1.2,.9,.08),vec4(.5,.6,.55,.24));
const vec3 SB[16]=vec3[16](vec3(.05,.5,0.),vec3(.05,1.,0.),vec3(.03,.7,0.),vec3(.07,.4,0.),vec3(.04,.5,0.),vec3(.05,.5,0.),vec3(.03,0.,0.),vec3(.02,0.,0.),vec3(.5,0.,1.),vec3(.06,.3,0.),vec3(.02,.5,0.),vec3(.02,0.,0.),vec3(.03,0.,0.),vec3(.05,1.,0.),vec3(.16,.7,0.),vec3(.06,.15,0.));`;
const LIGHT = `varying vec3 vViewPosition;struct ToonMaterial{vec3 diffuseColor;};float sRough=.6,sSub=0.,sMetal=0.;vec3 sF0=vec3(.04);
void RE_Direct_Toon(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 Vw,const in vec3 cc,const in ToonMaterial m,inout ReflectedLight r){
  float d=dot(N,L.direction),lit=smoothstep(-.08,.34,d)*(.66+.34*clamp(d,0.,1.));vec3 dif=m.diffuseColor*RECIPROCAL_PI;r.directDiffuse+=lit*L.color*dif*(1.-.45*sMetal);
  float t=smoothstep(-.45,-.02,d)*(1.-smoothstep(.04,.42,d));r.directDiffuse+=L.color*dif*vec3(1.,.42,.34)*t*sSub*.5;
  vec3 H=normalize(L.direction+Vw);float a=max(.02,sRough*sRough),nh=clamp(dot(N,H),0.,1.),q=nh*nh*(a*a-1.)+1.,D=a*a/(PI*q*q);r.directSpecular+=L.color*sF0*min(D,14.)*.3*smoothstep(0.,.25,d);}
void RE_IndirectDiffuse_Toon(const in vec3 i,const in vec3 P,const in vec3 N,const in vec3 Vw,const in vec3 cc,const in ToonMaterial m,inout ReflectedLight r){r.indirectDiffuse+=i*m.diffuseColor*RECIPROCAL_PI*(1.-.35*sMetal);}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
`;
const DITHER = `if(uFade>0.&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<uFade)discard;`;
export const still = () => ({ flash: { value: new THREE.Vector4(1, 1, 1, 0) }, fade: { value: 0 } });
export const REST = still();
export const LOOK = { Skin: 0, Glow: 1, Eye: 2, Crystal: 3, Water: 4 };
export const detail = { rich: true };

const WIND = `float ph=dot(instanceMatrix[3].xz,vec2(.31,.23)),wh=max(0.,rp.y-uBend);vec3 wv=vec3(sin(uTime*1.3+ph)+.5*sin(uTime*2.9+ph*2.+rp.x*2.),0.,cos(uTime*1.1+ph*1.3)+.4*sin(uTime*3.3+rp.z*2.))*.02*wh;transformed+=wv/length(modelMatrix[0].xyz)/max(.001,length(instanceMatrix[0].xyz));`;

/** «surface» pinta el color según la posición; «look» elige la familia de brillo; «bend» mece la pieza con el viento a partir de esa altura. */
export function lit({ look = 0, u = REST, color = 0xffffff, vertexColors = true, surface = '', uniforms = {}, side = THREE.DoubleSide, bend = -1, kind = null, vertex = '', shell = null, pre = '', raw = false } = {}) {
  const m = new THREE.MeshToonMaterial({ color, vertexColors, side }), rich = detail.rich, rest = !surface || kind != null, painted = vertexColors && !surface; m.userData.look = look;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, ENV, { uDet: DET, uFlash: u.flash, uFade: u.fade, uTime: TIME }, uniforms, bend >= 0 ? { uBend: { value: bend } } : {}, shell ? { uShell: shell } : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;uniform float uTime;${bend >= 0 ? 'uniform float uBend;' : ''}${shell ? 'uniform vec2 uShell;' : ''}${rest ? 'varying vec3 vRp,vRn;varying mat3 vT;varying vec2 vQ;' + (raw ? '\n#define rp position\n' : 'attribute vec3 rp;') : ''}${vertex.split('//main')[0]}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertex.split('//main')[1] ?? ''}${bend >= 0 ? `\n#ifdef USE_INSTANCING\n${WIND}\n#endif` : ''}`)
      .replace('#include <project_vertex>', `mat3 ax=mat3(1.);
        #ifdef USE_SKINNING
        ax=mat3(bindMatrixInverse)*mat3(skinMatrix)*mat3(bindMatrix);
        #endif
        ${shell ? 'float len=color.a>.1&&color.a<.17?.06:color.a>.24&&color.a<.29?.03:0.;len*=uv.y>.5?.6:uv.y*2.5;len*=rp.y<-9.?0.:uv.y>.999||uv.x<.012?uv.y:.7;transformed+=normalize(ax*normal)*uShell.x*len*uShell.y;' : ''}
        #include <project_vertex>\nvec4 wq=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wq=instanceMatrix*wq;ax=mat3(instanceMatrix)*ax;
        #endif
        vWp=(modelMatrix*wq).xyz;${rest ? 'vRp=rp;vRn=normal;vQ=uv;ax=mat3(modelViewMatrix)*ax;vT=mat3(normalize(ax[0]),normalize(ax[1]),normalize(ax[2]));' : ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWp;uniform vec4 uFlash;uniform float uFade;${shell ? 'uniform vec2 uShell;' : ''}${rest ? 'varying vec3 vRp,vRn;varying mat3 vT;varying vec2 vQ;' : ''}${Object.keys(uniforms).map(k => `uniform ${uniforms[k].type} ${k};`).join('')}${HEAD}${KIND}${pre}`)
      .replace('#include <gradientmap_pars_fragment>', '').replace('#include <lights_toon_pars_fragment>', LIGHT)
      .replace('#include <color_fragment>', `${DITHER}vec3 glowAdd=vec3(0.),bump=vec3(0.);float occ=1.,refl=1.;sRough=.7;sSub=0.;sMetal=0.;sF0=vec3(.03);
        ${painted ? 'diffuseColor.rgb*=vColor.rgb;int kd=int(vColor.a*15.+.5);' : kind != null ? `int kd=${kind};` : ''}
        ${rest ? `{vec4 A=SA[kd];vec3 B=SB[kd];vec3 rn=normalize(vRn),w=pow(abs(rn),vec3(5.));w/=w.x+w.y+w.z;vec3 p=vRp*A.x;float k=float(kd);
          ${rich ? 'vec4 a=texture(uDet,vec3(p.z,-p.y,k)),b=texture(uDet,vec3(p.x,-p.y,k)),c=texture(uDet,vec3(p.x,p.z,k));' : 'vec4 a,b,c;if(w.x>w.y&&w.x>w.z)w=vec3(1.,0.,0.);else if(w.y>w.z)w=vec3(0.,1.,0.);else w=vec3(0.,0.,1.);a=b=c=texture(uDet,vec3(w.x>.5?vec2(p.z,-p.y):w.y>.5?p.xz:vec2(p.x,-p.y),k));'}
          vec4 q=a*w.x+c*w.y+b*w.z;vec3 g=w.x*vec3(0.,.5-a.y,a.x-.5)+w.y*vec3(c.x-.5,0.,c.y-.5)+w.z*vec3(b.x-.5,.5-b.y,0.);
          ${shell ? 'if(uShell.x>.01&&(kd!=2&&kd!=4||q.z<.12+uShell.x*.62))discard;q.w*=.62+.62*uShell.x;' : ''}
          float cr=clamp(.5+(q.z-.5)*A.y,0.,1.);if(kd==13){float s=abs(vQ.y-.75)*4.,v=vQ.x*9.-s*2.6,mid=exp(-s*s*260.),side=smoothstep(.42,.5,abs(fract(v)-.5))*(1.-mid);q.w=.5+(q.w-.5)*.6+mid*.22+side*.1-.16*s*s;g*=.4;cr=.75;}
          diffuseColor.rgb*=1.+(q.w-.5)*A.z*1.7;diffuseColor.rgb=mix(diffuseColor.rgb*diffuseColor.rgb*vec3(.9,.8,1.),diffuseColor.rgb,.45+.55*smoothstep(.02,.5,cr));occ=.62+.38*smoothstep(0.,.6,cr);
          ${painted && look === 0 ? 'if(vQ.y<.45&&vQ.x>.02)glowAdd+=diffuseColor.rgb*smoothstep(.05,.9,vQ.x)*(1.5+.6*sin(uTime*1.8+vRp.y*3.));' : ''}bump=vT*(g-dot(g,rn)*rn)*A.y*2.6;sRough=clamp(A.w+(.5-q.w)*.35,.05,1.);sSub=B.y;sMetal=B.z;sF0=mix(vec3(B.x),diffuseColor.rgb*.9+.08,sMetal);}` : ''}
        ${surface}
        ${look === 1 ? 'sSub=0.;' : ''}
        ${look === 2 ? `{sRough=.12;sF0=vec3(.07);sSub=.2;bump=vec3(0.);vec2 e=vQ-.5;float r=length(e)*2.2;if(vQ.x>.001){float an=atan(e.y,e.x),sat=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));float st=n2(vec2(an*9.,r*2.5))*.6+n2(vec2(an*24.,r*5.))*.4;diffuseColor.rgb*=mix(1.,.55+.9*st,smoothstep(.08,.3,sat));diffuseColor.rgb*=1.+.55*smoothstep(.1,-.45,e.y)*smoothstep(.08,.3,sat);diffuseColor.rgb*=1.-.5*smoothstep(.02,.42,e.y);}}` : ''}
        ${look === 3 ? `{float in1=texture(uDet,vec3((vRp.xy+vRp.z*.4)*1.3+normalize(vViewPosition).xy*.25,14.)).w;diffuseColor.rgb*=.55+.95*in1;glowAdd+=diffuseColor.rgb*(.16+.5*pow(in1,3.));sRough=.07;sF0=vec3(.14);sSub=.6;}` : ''}
        ${look === 4 ? `{vec2 p=vWp.xz;vec4 a=texture(uDet,vec3(p*.22+uTime*vec2(.018,.011),13.)),b=texture(uDet,vec3(p*.41-uTime*vec2(.016,.021),13.));vec2 g=(a.xy+b.xy-1.);bump=mat3(viewMatrix)*vec3(g.x,0.,g.y)*2.4;float f=a.z*b.z;diffuseColor.rgb*=.5+.75*f;float fo=smoothstep(.36,.42,f)*(1.-smoothstep(.46,.56,f));diffuseColor.rgb+=fo*.14;sRough=.09;sF0=vec3(.05);sSub=0.;occ=1.;}` : ''}
        diffuseColor.rgb=mix(diffuseColor.rgb,uFlash.rgb,uFlash.a);diffuseColor.a=1.;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=normalize(normal-bump*faceDirection);`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        float cl=1.;if(uCloud>0.){cl=1.-uCloud*smoothstep(.46,.66,texture(uDet,vec3(vWp.xz*.011+uTime*.0022,13.)).z);}
        reflectedLight.directDiffuse*=cl*mix(1.,occ,.5);reflectedLight.directSpecular*=cl*occ;reflectedLight.indirectDiffuse*=occ;
        vec3 vv=normalize(vViewPosition);float nv=clamp(dot(normal,vv),0.,1.),fr=pow(1.-nv,4.);vec3 rd=inverseTransformDirection(reflect(-vv,normal),viewMatrix);
        reflectedLight.indirectSpecular+=envc(rd,sRough)*(sF0+(1.-sRough)*fr*(.55-.25*sMetal))*occ*refl;
        vec3 wn=inverseTransformDirection(normal,viewMatrix);totalEmissiveRadiance+=(diffuseColor.rgb*.9+vec3(.05,.06,.09))*pow(1.-nv,3.)*smoothstep(-.2,.7,wn.y)*${look === 0 && !surface ? '.42' : '0.'}*occ;
        totalEmissiveRadiance+=uFlash.rgb*uFlash.a*.5+glowAdd${look === 1 ? '+diffuseColor.rgb*.72' : ''};`)
      .replace('reflectedLight.directDiffuse + reflectedLight.indirectDiffuse', 'reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+reflectedLight.directSpecular+reflectedLight.indirectSpecular');
  };
  const key = `lit${look}/${surface.length}/${vertex.length}/${bend >= 0}/${kind}/${rich}/${!!shell}/${raw}`; m.customProgramCacheKey = () => key; return m;
}

/** Tinta fina y teñida del color de la pieza. */
export const outlineMat = u => {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
  m.onBeforeCompile = s => {
    s.uniforms.uFade = u.fade;
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      #if defined(USE_ENVMAP)||defined(USE_SKINNING)
      vec3 on=normalize(normalMatrix*objectNormal);
      #else
      vec3 on=normalize(normalMatrix*normal);
      #endif
      mvPosition.xyz+=on*clamp(-mvPosition.z*.0009,.003,.03);gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFade;').replace('#include <color_fragment>', 'if(uFade>0.)discard;diffuseColor.rgb=vColor.rgb*vColor.rgb*.3+vec3(.012,.008,.02);');
  };
  m.customProgramCacheKey = () => 'outline'; return m;
};
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
export const glass = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { ...ENV, uDet: DET, uTime: TIME }, vertexShader: 'attribute vec4 color;varying vec3 c,n,v,w;void main(){c=color.rgb;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;w=normal;gl_Position=projectionMatrix*p;}',
  fragmentShader: `${HEAD}varying vec3 c,n,v,w;void main(){vec3 N=normalize(n),V=normalize(v);if(dot(N,V)<0.)N=-N;float f=pow(1.-clamp(dot(N,V),0.,1.),2.5);vec3 r=(vec4(reflect(-V,N),0.)*viewMatrix).xyz,e=envc(r,.02);float s=pow(clamp(dot(r,normalize(vec3(-.38,.79,.485))),0.,1.),260.);gl_FragColor=vec4(c*(.35+.4*f)+e*(.12+.7*f)+s*5.,clamp(.12+.62*f+s,0.,1.));${OUT}`
});
export const portal = local => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { ...ENV, uDet: DET, uTime: TIME, L: { value: local } }, vertexShader: 'uniform mat4 L;varying vec2 q;void main(){q=(L*vec4(position,1.)).xy-vec2(0.,2.35);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `${HEAD}varying vec2 q;void main(){float r=length(q)/1.6,a=atan(q.y,q.x)/6.2832;float s=texture(uDet,vec3(a*2.+r*.9-uTime*.05,r*.7-uTime*.11,13.)).z,t=texture(uDet,vec3(a*3.-r*1.4+uTime*.07,r*1.3-uTime*.16,13.)).z;
    vec3 c=mix(vec3(.02,.01,.12),vec3(.2,.09,.85),smoothstep(.3,.75,s));c+=vec3(.15,.75,1.2)*smoothstep(.55,.85,t)*(1.2-r);c+=pow(max(0.,1.-r),3.)*vec3(1.6,1.2,2.);c+=vec3(.3,.9,1.4)*pow(r,10.)*.8;gl_FragColor=vec4(c,1.);${OUT}`
});
