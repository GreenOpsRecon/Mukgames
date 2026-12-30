// Cielo nocturno cyberpunk: degradado, estrellas, luna grande y resplandor del horizonte (un solo shader).
import * as THREE from 'three';

export const SKY_NEO = { top: [0.03, 0.01, 0.12], mid: [0.22, 0.05, 0.38], hor: [0.95, 0.22, 0.62], moon: [-0.45, 0.42, -0.78], moonCol: [0.75, 0.85, 1.0], stars: 1, aurora: [0.1, 0.9, 0.8], planet: 0 };
export function createSky(th = SKY_NEO) {
  th = { ...SKY_NEO, ...th }; const V3 = (a) => new THREE.Vector3(...a);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uTop: { value: V3(th.top) }, uMid: { value: V3(th.mid) }, uHor: { value: V3(th.hor) }, uMoon: { value: V3(th.moon).normalize() }, uMoonCol: { value: V3(th.moonCol) }, uStars: { value: th.stars }, uAur: { value: V3(th.aurora) }, uPlanet: { value: th.planet } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vP; uniform float uTime; uniform vec3 uTop, uMid, uHor, uMoon, uMoonCol, uAur; uniform float uStars, uPlanet;
      float h(vec3 p){ p = fract(p*0.3183+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){
        vec3 d = normalize(vP); float y = d.y;
        vec3 top = uTop, mid = uMid, hor = uHor;
        vec3 c = mix(hor, mid, smoothstep(0.0,0.22,y)); c = mix(c, top, smoothstep(0.18,0.8,y));
        c += vec3(0.1,0.35,0.6)*pow(max(0.0,1.0-abs(y-0.02)*5.0),3.0)*0.35;        // brillo azul del horizonte
        // estrellas
        vec3 g = floor(d*220.0); float s = h(g); float tw = 0.6+0.4*sin(uTime*2.0+s*50.0);
        c += vec3(1.0)*step(0.9965,s)*tw*smoothstep(-0.2,0.4,y)*uStars;
        // luna
        float m = dot(d,uMoon);
        c += uMoonCol*smoothstep(0.9965,0.9985,m)*1.4 + uMoonCol*0.4*pow(max(0.0,m),60.0)*0.5;
        // planeta gigante (Ciudad Orbital)
        if (uPlanet > 0.0) { vec3 pd = normalize(vec3(0.5,-0.15,-0.85)); float q = dot(d,pd); float disk = smoothstep(0.80,0.806,q); vec3 pc = mix(vec3(0.1,0.35,0.9), vec3(0.9,0.95,1.0), smoothstep(0.0,1.0, sin(d.y*60.0+d.x*20.0)*0.5+0.5)*0.5); c = mix(c, pc*(0.4+0.8*smoothstep(0.80,0.95,q)), disk*uPlanet); c += vec3(0.3,0.6,1.0)*pow(max(0.0,q),40.0)*0.35*uPlanet; }
        // bandas de aurora digitales
        float a = sin(d.x*6.0+uTime*0.2)*0.5+0.5; c += uAur*pow(a,6.0)*smoothstep(0.25,0.5,y)*smoothstep(0.7,0.4,y)*0.12;
        gl_FragColor = vec4(c,1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), mat); m.frustumCulled = false; m.renderOrder = -10;
  return m;
}
