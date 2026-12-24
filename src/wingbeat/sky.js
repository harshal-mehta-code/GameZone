import * as THREE from 'three';
import { U, skyMat, mat } from './world/shaders.js';
const L = THREE.LinearSRGBColorSpace, c = (h) => new THREE.Color().setHex(h, L);
// palettes keyed by sun altitude in degrees
const KEY = [
  [-18, { zen: 0x070b1e, hor: 0x1b2244, glow: 0x20264a, sun: 0x2a3560, amb: 0x2e3860, night: 1 }],
  [-9, { zen: 0x0f1a42, hor: 0x4a3c6e, glow: 0x8a4a6a, sun: 0x3a3a66, amb: 0x3c4270, night: 1 }],
  [-3, { zen: 0x24386f, hor: 0xc7728a, glow: 0xff8a50, sun: 0x9a5a5a, amb: 0x666a92, night: 0.8 }],
  [2, { zen: 0x39609f, hor: 0xffa878, glow: 0xffa040, sun: 0xffa468, amb: 0x7f84a4, night: 0.35 }],
  [10, { zen: 0x3b7cc6, hor: 0xffd9ae, glow: 0xffc070, sun: 0xffd9a4, amb: 0x8b9bb8, night: 0 }],
  [28, { zen: 0x2f7ad0, hor: 0xc4e0f2, glow: 0xffeccb, sun: 0xfff0d6, amb: 0x93a9c6, night: 0 }],
  [90, { zen: 0x2670cc, hor: 0xb9dcf4, glow: 0xffffff, sun: 0xfffaf0, amb: 0x9bb2ce, night: 0 }],
].map(([a, k]) => [a, { ...k, zen: c(k.zen), hor: c(k.hor), glow: c(k.glow), sun: c(k.sun), amb: c(k.amb) }]);
export const WEATHER = { clear: { cloud: 0.18, fog: 0.8 }, fair: { cloud: 0.42, fog: 1 }, cloudy: { cloud: 0.78, fog: 1.35 }, rain: { cloud: 0.95, fog: 2.1, rain: 1 }, storm: { cloud: 1, fog: 2.5, rain: 1, storm: 1 }, snow: { cloud: 0.85, fog: 2.2, snow: 1 }, mist: { cloud: 0.5, fog: 3.6 } };
export class Sky {
  constructor(scene) {
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), skyMat()); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.alt = 20; this.az = 2.2; this.w = { cloud: 0.4, fog: 1, rain: 0, snow: 0, storm: 0, aur: 0 }; this.to = { ...this.w }; this.flash = 0; this.nextBolt = 5; this.onThunder = null;
    // precipitation: a box of drops wrapped around the camera in the shader
    const n = 2200, p = new Float32Array(n * 6), s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = Math.random() * 70, b = Math.random() * 50, d = Math.random() * 70; p.set([a, b, d, a, b, d], i * 6); s[i * 2] = 0; s[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(s, 1));
    this.rainU = { uFall: { value: 0 }, uAmt: { value: 0 }, uVel: { value: new THREE.Vector3() }, uIsSnow: { value: 0 } };
    this.rain = new THREE.LineSegments(g, mat({ transparent: true, depthWrite: false, uniforms: this.rainU, vertexShader: `attribute float aE;uniform float uFall,uIsSnow,uTime;uniform vec3 uVel;varying float vA;void main(){vec3 b=vec3(70.,50.,70.);vec3 p=position;p.y-=uFall;p.x+=sin(uTime+position.z)*uIsSnow*1.5;p=mod(p-cameraPosition,b)-b*.5;vec3 st=mix(vec3(0.,1.1,0.)+uVel*.022,vec3(0.,.09,.05)+uVel*.003,uIsSnow);p+=cameraPosition+st*aE;vA=1.-smoothstep(18.,34.,length(p-cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `uniform float uAmt,uIsSnow;varying float vA;void main(){gl_FragColor=vec4(fin(mix(uHor*.7+.25,vec3(1.),uIsSnow*.7)),vA*uAmt*mix(.34,.95,uIsSnow));}` })); this.rain.frustumCulled = false; this.rain.visible = false; this.rain.renderOrder = 5; scene.add(this.rain);
    // drifting cloud puffs you can fly through
    const N = 26, cg = new THREE.InstancedBufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); cg.setIndex([0, 1, 2, 0, 2, 3]); const o = new Float32Array(N * 4); for (let i = 0; i < N; i++) o.set([Math.random() * 5000, 430 + Math.random() * 260, Math.random() * 5000, 90 + Math.random() * 130], i * 4); cg.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); cg.instanceCount = N;
    this.puffs = new THREE.Mesh(cg, mat({ transparent: true, depthWrite: false, vertexShader: `attribute vec4 aO;uniform float uTime,uCloud;varying vec2 vU;varying float vA;varying float vI;varying vec3 vW;void main(){vec3 c=aO.xyz;c.x+=uTime*6.;c.xz=mod(c.xz-cameraPosition.xz,5000.)-2500.+cameraPosition.xz;vec4 m=viewMatrix*vec4(c,1.);float d=length(m.xyz);m.xy+=position.xy*vec2(1.7,.8)*aO.w;vU=position.xy;vI=aO.x*.01;vW=c+vec3(0.,position.y*aO.w,0.);vA=smoothstep(40.,260.,d)*(1.-smoothstep(1700.,2450.,d))*(.25+uCloud*.6);gl_Position=projectionMatrix*m;}`, fragmentShader: `varying vec2 vU;varying float vA;varying float vI;varying vec3 vW;void main(){float r=length(vU);float n=vn(vU*2.2+vI)*.6+vn(vU*5.+vI*2.)*.3+vn(vU*11.+vI)*.12;float a=smoothstep(1.,.15,r+(.5-n)*.9)*vA;if(a<.004)discard;vec3 V=normalize(vW-cameraPosition);vec3 c=uHor*.4+uAmb*.45+uSunCol*(.3+.35*smoothstep(-.6,.7,vU.y))+uGlow*pow(max(dot(V,uSun),0.),6.)*.5;gl_FragColor=vec4(fin(mix(c,uHor,.15)),a*.8);}` })); this.puffs.frustumCulled = false; this.puffs.renderOrder = 4; scene.add(this.puffs);
  }
  set(alt, az, weather, snap = false, aur = 0) { this.altTo = alt; this.azTo = az; const w = WEATHER[weather] || WEATHER.fair; this.weather = weather; this.to = { cloud: w.cloud, fog: w.fog, rain: w.rain || 0, snow: w.snow || 0, storm: w.storm || 0, aur }; if (snap) { this.alt = alt; this.az = az; this.w = { ...this.to }; } }
  bolt() { this.flash = 1; if (this.onThunder) this.onThunder(); }
  update(dt, cam, vel) {
    const k = 1 - Math.exp(-dt * 0.5), w = this.w; if (this.altTo !== undefined) { this.alt += (this.altTo - this.alt) * k; this.az += (this.azTo - this.az) * k; } for (const q in w) w[q] += (this.to[q] - w[q]) * k;
    const a = this.alt; let i = 0; while (i < KEY.length - 2 && a > KEY[i + 1][0]) i++; const [a0, A] = KEY[i], [a1, B] = KEY[i + 1], t = Math.min(1, Math.max(0, (a - a0) / (a1 - a0))), mix = (u, x, y) => u.value.lerpColors(x, y, t);
    mix(U.uZen, A.zen, B.zen); mix(U.uHor, A.hor, B.hor); mix(U.uGlow, A.glow, B.glow); mix(U.uSunCol, A.sun, B.sun); mix(U.uAmb, A.amb, B.amb); U.uNight.value = A.night + (B.night - A.night) * t;
    const g = Math.max(0, (w.cloud - 0.45) / 0.55), grey = (u, m) => { const v = u.value, l = (v.r * 0.3 + v.g * 0.55 + v.b * 0.15) * m; v.r += (l - v.r) * g * 0.75; v.g += (l * 1.02 - v.g) * g * 0.75; v.b += (l * 1.07 - v.b) * g * 0.75; }; grey(U.uZen, 1.1); grey(U.uHor, 0.8); grey(U.uGlow, 0.45); U.uSunCol.value.multiplyScalar(1 - g * 0.72); if (a < 6) U.uNight.value = Math.min(1, U.uNight.value + g * 0.25);
    const al = (Math.max(a, 3) * Math.PI) / 180; U.uSun.value.set(Math.sin(this.az) * Math.cos(al), Math.sin(a < -4 ? 0.02 : al), -Math.cos(this.az) * Math.cos(al)).normalize();
    U.uCloud.value = w.cloud; U.uFog.value = w.fog; U.uWet.value = Math.max(w.rain, U.uWet.value - dt * 0.05); U.uSnow.value = w.snow; U.uAur.value = w.aur;
    this.flash = Math.max(0, this.flash - dt * 3.2); U.uFlash.value = this.flash * (0.6 + 0.4 * Math.sin(this.flash * 40)); if (w.storm > 0.6 && (this.nextBolt -= dt) < 0) { this.nextBolt = 4 + Math.random() * 9; this.bolt(); }
    const pr = Math.max(w.rain, w.snow); this.rain.visible = pr > 0.02; if (this.rain.visible) { this.rainU.uAmt.value = pr; this.rainU.uIsSnow.value = w.snow > w.rain ? 1 : 0; this.rainU.uFall.value = (this.rainU.uFall.value + dt * (w.snow > w.rain ? 5 : 48)) % 5000; this.rainU.uVel.value.copy(vel); }
    this.puffs.visible = w.cloud > 0.1;
  }
}
