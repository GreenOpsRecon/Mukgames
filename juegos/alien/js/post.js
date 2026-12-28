// Dibujado: imagen en alto rango con halo de luz, sombra de contacto, curva de película y acabado de color.
import * as THREE from 'three';

THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\([^}]*\}/, `
vec3 CustomToneMapping(vec3 c){c=max(c*toneMappingExposure,vec3(0.));float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.1);c=max(c,vec3(0.));
  vec3 a=(c*(2.2*c+.05))/(c*(2.05*c+.62)+.13);float m=max(c.r,max(c.g,c.b))+1e-4,k=(m*(2.2*m+.05))/(m*(2.05*m+.62)+.13);vec3 h=c/m*k;c=mix(a,h,.45);
  c+=vec3(.006,.002,.016)*(1.-smoothstep(0.,.25,l));c*=mix(vec3(.985,.99,1.03),vec3(1.02,1.,.97),smoothstep(.05,.7,l));return clamp(c,0.,1.);}`);

const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const pass = (uniforms, fs, extra = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])), vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 q;${fs}`, ...extra });

export class Post {
  constructor(r) {
    this.r = r; this.on = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'); this.level = -1; this.q = 2; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.mesh = new THREE.Mesh(tri, null); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh); this.mesh.matrixAutoUpdate = false;
    this.down = pass({ t: null, px: new THREE.Vector2(), first: 0 }, `uniform sampler2D t;uniform vec2 px;uniform float first;vec3 g(vec2 o){vec3 c=min(texture2D(t,q+o*px).rgb,vec3(12.));if(first>.5){float m=max(c.r,max(c.g,c.b));c*=smoothstep(.85,2.2,m);}return c;}void main(){gl_FragColor=vec4((g(vec2(0.))*4.+g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))/8.,1.);}`);
    this.up = pass({ t: null, px: new THREE.Vector2() }, `uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);c+=texture2D(t,q+vec2(-2.,0.)*px).rgb+texture2D(t,q+vec2(2.,0.)*px).rgb+texture2D(t,q+vec2(0.,2.)*px).rgb+texture2D(t,q+vec2(0.,-2.)*px).rgb;c+=2.*(texture2D(t,q+vec2(-1.,1.)*px).rgb+texture2D(t,q+vec2(1.,1.)*px).rgb+texture2D(t,q+vec2(1.,-1.)*px).rgb+texture2D(t,q+vec2(-1.,-1.)*px).rgb);gl_FragColor=vec4(c/12.,1.);}`, { blending: THREE.AdditiveBlending, transparent: true });
    this.ao = pass({ z: null, inv: new THREE.Matrix4(), prj: new THREE.Matrix4(), px: new THREE.Vector2(), rad: .55 }, `uniform sampler2D z;uniform mat4 inv,prj;uniform vec2 px;uniform float rad;vec3 P(vec2 u){vec4 p=inv*vec4(vec3(u,texture2D(z,u).r)*2.-1.,1.);return p.xyz/p.w;}
      void main(){vec3 p=P(q);if(p.z<-150.){gl_FragColor=vec4(1.);return;}vec3 a=P(q+vec2(px.x,0.))-p,b=p-P(q-vec2(px.x,0.)),c=P(q+vec2(0.,px.y))-p,d=p-P(q-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float s=rad*prj[1][1]*.5/-p.z,o=0.,j=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));s=min(s,.12);for(int i=0;i<10;i++){float t=(float(i)+.5)/10.,g=j+float(i)*2.4;vec2 u=q+vec2(cos(g)*prj[0][0]/prj[1][1],sin(g))*s*sqrt(t);vec3 v=P(u)-p;float l=length(v);o+=max(0.,dot(v/l,n)-.12)*smoothstep(rad*1.6,rad*.3,l);}
      gl_FragColor=vec4(clamp(1.-o*.26,0.,1.),clamp(-p.z/200.,0.,1.),0.,1.);}`);
    this.out = pass({ t: null, b: null, a: null, apx: new THREE.Vector2(), k: .5, ka: 0, asp: 1 }, `uniform sampler2D t,b,a;uniform vec2 apx;uniform float k,ka,asp;void main(){vec3 c=texture2D(t,q).rgb;
      if(ka>0.){float o=0.;for(int x=0;x<4;x++)for(int y=0;y<4;y++)o+=texture2D(a,q+(vec2(float(x),float(y))-1.5)*apx).r;o=mix(1.,o/16.,ka);c*=mix(vec3(o),vec3(1.),clamp(dot(c,vec3(.33))-1.,0.,1.))*mix(vec3(.93,.9,1.),vec3(1.),o);}
      c+=texture2D(b,q).rgb*k;vec2 e=(q-.5)*vec2(min(asp,1.4),1.);c*=1.-.32*smoothstep(.35,1.05,length(e)*1.25);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`);
  }
  #size() {
    const v = this.r.getDrawingBufferSize(new THREE.Vector2()); if (v.x === this.w && v.y === this.h && this.level === this.q) return; this.w = v.x; this.h = v.y; this.level = this.q; this.free();
    const o = { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, depthBuffer: false }; this.rt = new THREE.WebGLRenderTarget(v.x, v.y, { ...o, depthBuffer: true, samples: this.q > 1 ? 4 : 2 }); if (this.q > 1) { this.rt.depthTexture = new THREE.DepthTexture(v.x, v.y); this.rt.depthTexture.type = THREE.UnsignedIntType; this.art = new THREE.WebGLRenderTarget(v.x >> 1, v.y >> 1, { depthBuffer: false }); }
    this.mips = []; let w = v.x, h = v.y; for (let i = 0; i < (this.q > 1 ? 5 : 4); i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.mips.push(new THREE.WebGLRenderTarget(w, h, o)); }
  }
  free() { this.rt?.depthTexture?.dispose(); this.rt?.dispose(); this.art?.dispose(); this.art = null; this.mips?.forEach(m => m.dispose()); }
  #draw(m, to) { this.mesh.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  /** Destino de dibujo de la escena, para compilar los materiales con las mismas opciones. */
  target() { if (!this.on || this.q < 1) return null; this.#size(); return this.rt; }
  render(scene, cam) {
    const r = this.r; if (!this.on || this.q < 1) { r.setRenderTarget(null); r.render(scene, cam); return; } this.#size(); r.setRenderTarget(this.rt); r.render(scene, cam); const auto = r.autoClear, info = { ...r.info.render }; r.autoClear = false;
    let src = this.rt; this.mips.forEach((m, i) => { const u = this.down.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.#draw(this.down, m); src = m; });
    for (let i = this.mips.length - 1; i > 0; i--) { const u = this.up.uniforms, m = this.mips[i]; u.t.value = m.texture; u.px.value.set(.5 / m.width, .5 / m.height); this.#draw(this.up, this.mips[i - 1]); }
    if (this.art) { const u = this.ao.uniforms; u.z.value = this.rt.depthTexture; u.inv.value.copy(cam.projectionMatrixInverse); u.prj.value.copy(cam.projectionMatrix); u.px.value.set(1 / this.w, 1 / this.h); this.#draw(this.ao, this.art); }
    const u = this.out.uniforms; u.t.value = this.rt.texture; u.b.value = this.mips[0].texture; u.a.value = this.art?.texture ?? this.mips[0].texture; u.ka.value = this.art ? 1 : 0; if (this.art) u.apx.value.set(1 / this.art.width, 1 / this.art.height); u.k.value = .22; u.asp.value = this.w / this.h; this.#draw(this.out, null); r.autoClear = auto; Object.assign(this, { calls: info.calls, tris: info.triangles });
  }
}
