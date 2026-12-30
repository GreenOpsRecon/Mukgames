// Renderizador: escena, cámara, iluminación cinematográfica, post-proceso (bloom + viñeta + aberración).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const FinalShader = {
  uniforms: { tDiffuse: { value: null }, uHit: { value: 0 }, uDim: { value: 0 }, uFlash: { value: 0 }, uTime: { value: 0 },
    uTint: { value: new THREE.Color(0, 0, 0) }, uTintAmt: { value: 0 }, uAspect: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uHit,uDim,uFlash,uTime,uTintAmt; uniform vec3 uTint; varying vec2 vUv;
    void main(){
      vec2 d = vUv-0.5; float r = dot(d,d);
      float ca = 0.0016 + uHit*0.006 + r*0.006;
      vec3 c; c.r = texture2D(tDiffuse, vUv + d*ca*1.6).r; c.g = texture2D(tDiffuse, vUv).g; c.b = texture2D(tDiffuse, vUv - d*ca*1.6).b;
      float vig = smoothstep(0.85, 0.2, r*1.9);
      c *= mix(1.0, vig, 0.55);
      c = mix(c, c*vec3(1.0,0.35,0.35), uHit*0.55 + smoothstep(0.1,0.5,r)*uHit*0.6);
      c *= 1.0 - uDim;
      c = mix(c, uTint, uTintAmt*smoothstep(0.0,0.6,r+0.15));
      c += uFlash;
      c *= 0.97 + 0.03*sin(vUv.y*900.0 + uTime*2.0); // scanlines sutiles
      gl_FragColor = vec4(c,1.0);
    }`,
};

export class RenderSystem {
  constructor(canvas, settings) {
    this.settings = settings;
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0620);
    this.scene.fog = new THREE.FogExp2(0x1a0b3a, 0.0085);
    this.camera = new THREE.PerspectiveCamera(settings.get('fov'), 16 / 9, 0.1, 900);
    this.scene.add(this.camera);
    this._lights();
    this.fx = { hit: 0, dim: 0, flash: 0, tint: 0, tintColor: new THREE.Color(0.0, 0.2, 0.4) };
    this.autoScale = 1; this._slow = 0; this._fast = 0;
    this.applyQuality();
  }
  _lights() {
    this.hemi = new THREE.HemisphereLight(0x8a6bff, 0x1a0a30, 1.15);
    this.sun = new THREE.DirectionalLight(0x9fb8ff, 1.6);
    this.sun.position.set(-40, 80, 30);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera; sc.left = -55; sc.right = 55; sc.top = 55; sc.bottom = -55; sc.near = 1; sc.far = 220;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.rimLight = new THREE.DirectionalLight(0xff4fd8, 0.9);  // contraluz magenta
    this.rimLight.position.set(50, 30, -60);
    this.scene.add(this.rimLight);
    this.playerLight = new THREE.PointLight(0x35e8ff, 3, 14, 1.6);
    this.scene.add(this.playerLight);
  }
  applyQuality() {
    const q = this.settings.q;
    this.renderer.shadowMap.enabled = q.shadows;
    this.sun.castShadow = q.shadows;
    if (q.shadows) {
      this.sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
      this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
    }
    this._buildComposer();
    this.resize();
    // Los materiales deben recompilarse si cambian las sombras.
    this.scene.traverse((o) => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => (m.needsUpdate = true)); } });
  }
  _buildComposer() {
    const q = this.settings.q;
    const size = this.renderer.getSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x || 2, size.y || 2, { type: THREE.HalfFloatType, samples: q.bloom ? 4 : 2 });
    this.composer?.dispose();
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x || 2, size.y || 2), 0.75, 0.55, 0.86);
    this.bloom.enabled = q.bloom;
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.final = new ShaderPass(FinalShader);
    this.composer.addPass(this.final);
  }
  resize() {
    const q = this.settings.q;
    const scale = Math.min(this.settings.get('resScale'), 1) * this.autoScale;
    const pr = Math.min(window.devicePixelRatio || 1, q.pixelRatioCap) * scale;
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = '100%'; this.canvas.style.height = '100%';
    this.composer.setPixelRatio(pr); this.composer.setSize(w, h);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.final.uniforms.uAspect.value = w / h;
  }
  /** Escalado dinámico: baja la resolución interna si el framerate es bajo sostenido. */
  adapt(dt) {
    if (this.settings.get('resScale') < 0) return;
    if (dt > 0.034) { this._slow += dt; this._fast = 0; } else if (dt < 0.019) { this._fast += dt; this._slow = Math.max(0, this._slow - dt); }
    if (this._slow > 2.5 && this.autoScale > 0.6) { this.autoScale = Math.max(0.6, this.autoScale - 0.1); this._slow = 0; this.resize(); }
    else if (this._fast > 8 && this.autoScale < 1) { this.autoScale = Math.min(1, this.autoScale + 0.1); this._fast = 0; this.resize(); }
  }
  /** Mantiene la sombra centrada en el jugador. */
  /** Ambiente por zona: niebla, fondo, luz hemisférica y solar. */
  setTheme(t) {
    const f = t.fog || { color: 0x1a0b3a, density: 0.0085 }; this.scene.fog.color.setHex(f.color); this.scene.fog.density = f.density; this.scene.background.setHex(t.bg ?? 0x0a0620);
    const h = t.hemi || { sky: 0x8a6bff, ground: 0x1a0a30, i: 1.15 }; this.hemi.color.setHex(h.sky); this.hemi.groundColor.setHex(h.ground); this.hemi.intensity = h.i;
    const s = t.sun || { color: 0x9fb8ff, i: 1.6 }; this.sun.color.setHex(s.color); this.sun.intensity = s.i;
  }
  followShadow(pos) {
    this.sun.target.position.copy(pos);
    this.sun.position.set(pos.x - 40, pos.y + 80, pos.z + 30);
    this.playerLight.position.set(pos.x, pos.y + 3.2, pos.z + 1.5);
  }
  render(dt, time) {
    const u = this.final.uniforms;
    this.fx.hit = Math.max(0, this.fx.hit - dt * 2.4);
    this.fx.flash = Math.max(0, this.fx.flash - dt * 3);
    u.uHit.value = this.fx.hit; u.uDim.value = this.fx.dim; u.uFlash.value = this.fx.flash;
    u.uTintAmt.value = this.fx.tint; u.uTint.value.copy(this.fx.tintColor); u.uTime.value = time;
    this.bloom.strength = 0.7 + this.fx.flash * 0.6;
    this.composer.render(dt);
  }
}
