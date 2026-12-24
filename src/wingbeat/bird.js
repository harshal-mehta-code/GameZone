import * as THREE from 'three';
import { mat } from './world/shaders.js';

/** Low-poly bird built in code. aW = (signed span 0..1, chord 0..1 or tail flag); the vertex shader does all the flapping. */
function birdGeometry() {
  const P = [], W = [], K = [], tri = (a, b, c, k) => { for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); W.push(v[3] || 0, v[4] || 0); K.push(k); } };
  const quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
  // body: loft along z (nose is -z)
  const ring = [[-0.92, 0.02, 0.02], [-0.8, 0.1, 0.1], [-0.6, 0.145, 0.14], [-0.44, 0.14, 0.13], [-0.15, 0.2, 0.18], [0.2, 0.18, 0.15], [0.55, 0.1, 0.08], [0.85, 0.05, 0.03]], n = 9;
  const pt = (r, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * r[1], Math.sin(a) * r[2] + (r[0] < -0.5 ? 0.06 : 0), r[0], 0, 0]; };
  for (let j = 0; j < ring.length - 1; j++) for (let i = 0; i < n; i++) { const mid = ((i + 0.5) / n) * Math.PI * 2, belly = Math.sin(mid) < -0.2; quad(pt(ring[j], i), pt(ring[j], i + 1), pt(ring[j + 1], i + 1), pt(ring[j + 1], i), j < 3 ? 3 : belly ? 1 : 0); }
  // beak + eyes
  const bk = [0, 0.045, -1.16, 0, 0]; for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283, b = ((i + 1) / 5) * 6.283; tri([Math.cos(a) * 0.05, Math.sin(a) * 0.05 + 0.07, -0.88], [Math.cos(b) * 0.05, Math.sin(b) * 0.05 + 0.07, -0.88], bk, 4); }
  for (const s of [-1, 1]) { const e = [s * 0.112, 0.13, -0.73]; tri([e[0], e[1] + 0.03, e[2]], [e[0], e[1] - 0.02, e[2] - 0.035], [e[0] + s * 0.012, e[1] - 0.02, e[2] + 0.035], 5); }
  // tail fan
  for (let i = -3; i < 3; i++) { const a = i * 0.17, b = (i + 1) * 0.17; tri([0, 0.02, 0.6, 0, 0], [Math.sin(b) * 0.72, 0, 0.62 + Math.cos(b) * 0.72, 0, -1], [Math.sin(a) * 0.72, 0, 0.62 + Math.cos(a) * 0.72, 0, -1], i & 1 ? 2 : 0); }
  // wings: leading edge, inner surface, then finger feathers
  const sec = [[0.1, -0.34, 0.32], [0.45, -0.46, 0.36], [0.85, -0.5, 0.33], [1.25, -0.42, 0.3], [1.55, -0.3, 0.26]];
  for (const s of [-1, 1]) {
    const v = (x, z, y = 0) => [s * x, y + 0.05, z, (s * x) / 2.15, 0];
    for (let i = 0; i < 4; i++) { const a = sec[i], b = sec[i + 1], am = a[1] + (a[2] - a[1]) * 0.38, bm = b[1] + (b[2] - b[1]) * 0.38; quad(v(a[0], a[1], 0), v(b[0], b[1], 0), v(b[0], bm, 0.045), v(a[0], am, 0.045), 0); quad(v(a[0], am, 0.045), v(b[0], bm, 0.045), v(b[0], b[2]), v(a[0], a[2]), 0); const m = (a[0] + b[0]) / 2; tri(v(a[0], a[2]), v(b[0], b[2]), v(m, Math.max(a[2], b[2]) + 0.13), 2); }
    for (let i = 0; i < 6; i++) { const t = i / 5, z0 = -0.3 + t * 0.5, L = 0.72 - t * 0.22, an = -0.1 + t * 0.95; const x = 1.52, ex = x + Math.cos(an) * L, ez = z0 + Math.sin(an) * L; tri(v(x, z0 - 0.06), v(ex, ez), v(x, z0 + 0.12), 2); tri(v(x, z0 - 0.06), v(ex + 0.02, ez - 0.05), v(ex, ez), i === 0 ? 0 : 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); return g;
}
const VERT = (inst) => `attribute vec2 aW;attribute float aK;${inst ? 'attribute float aP;uniform float uTime;' : ''}uniform float uPhase,uAmp,uTuck,uSpread;varying vec3 vW;varying float vK;varying float vS;
void main(){vec3 p=position;float s=abs(aW.x),sg=sign(aW.x);
 float ph=${inst ? 'uTime*9.+aP*40.' : 'uPhase'},am=${inst ? '.5+.35*sin(uTime*.7+aP*20.)' : 'uAmp'};
 if(s>0.){float x=abs(p.x);float a1=sin(ph)*am*.85+.10,a2=sin(ph-1.05)*am*.75-.12*(1.-am);float j=.85;
  float inx=min(x,j),out_=max(x-j,0.);float fold=uTuck;a1-=fold*.12;
  vec2 q=vec2(cos(a1),sin(a1))*inx+vec2(cos(a1+a2),sin(a1+a2))*out_;q.x*=1.-fold*.5*smoothstep(0.,1.,s);
  p=vec3(sg*q.x,p.y+q.y,p.z+fold*s*1.15-(1.-fold)*.05*s+cos(ph)*am*.13*s);}
 if(aW.y<-.5){p.x*=mix(1.15,.45,uTuck)+uSpread*.4;p.y+=uSpread*.12;}
 vec4 w=modelMatrix*${inst ? 'instanceMatrix*' : ''}vec4(p,1.);vW=w.xyz;vK=aK;vS=s;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG = `uniform vec3 cBack,cBelly,cTip,cHead,cBeak;uniform float uGlowB,uHurt;varying vec3 vW;varying float vK;varying float vS;
void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));vec3 V=normalize(cameraPosition-vW);if(dot(n,V)<0.)n=-n;
 vec3 c=vK<.5?cBack:vK<1.5?cBelly:vK<2.5?cTip:vK<3.5?cHead:vK<4.5?cBeak:vec3(.03);c=mix(c,cTip,smoothstep(.45,.95,vS)*.55*step(vK,.5));
 float d=max(dot(n,uSun),0.);float back=pow(max(dot(-V,uSun),0.),3.)*smoothstep(.1,.6,vS);
 vec3 l=uAmb*(.85+.35*n.y)+uSunCol*(d*.95+back*.7)+uNight*vec3(.2,.24,.34);vec3 col=c*l;
 col+=pow(1.-max(dot(n,V),0.),2.5)*skyBase(vec3(0.,.3,0.))*.35;col+=mix(cTip,cBack,.3)*uGlowB*(.55+.6*vS);col=mix(col,vec3(1.,.25,.2),uHurt);
 gl_FragColor=vec4(fin(col),1.);}`;
const col = (h) => ({ value: new THREE.Color().setHex(h, THREE.LinearSRGBColorSpace) });
const uni = (c) => ({ cBack: col(c.back), cBelly: col(c.belly), cTip: col(c.tip), cHead: col(c.head), cBeak: col(c.beak), uGlowB: { value: c.glow || 0 }, uHurt: { value: 0 }, uPhase: { value: 0 }, uAmp: { value: 0.3 }, uTuck: { value: 0 }, uSpread: { value: 0 } });
const GEO = birdGeometry();
export class Bird {
  constructor(scene, colors) {
    this.u = uni(colors); this.mesh = new THREE.Mesh(GEO, mat({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: VERT(false), fragmentShader: FRAG })); this.mesh.frustumCulled = false; this.mesh.rotation.order = 'YXZ'; this.mesh.scale.setScalar(1.35); this.phase = 0; this.amp = 0.3; scene.add(this.mesh);
  }
  recolor(c) { const n = uni(c); for (const k of ['cBack', 'cBelly', 'cTip', 'cHead', 'cBeak', 'uGlowB']) this.u[k].value = n[k].value; }
  update(dt, f, hurt = 0) {
    const climb = Math.max(0, f.pitch), pump = Math.max(0, 1 - f.flapT * 1.5), slow = Math.max(0, 1 - f.speed / 40); let want = 0.1 + climb * 0.9 + pump * 1.05 + slow * 0.5; want *= 1 - f.tuck * 0.85; this.amp += (Math.min(1.1, want) - this.amp) * (1 - Math.exp(-dt * 7));
    this.phase += dt * (5 + climb * 7 + pump * 13); const u = this.u; u.uPhase.value = this.phase % 6.2831853; u.uAmp.value = this.amp; u.uTuck.value = f.tuck * 0.92 + Math.min(0.3, Math.max(0, (f.speed - 60) / 120)); u.uSpread.value = Math.max(0, f.sy) * 0.8; u.uHurt.value = hurt;
    f.wingY = Math.sin(this.phase - 0.6) * this.amp * 1.7 * (1 - f.tuck); const m = this.mesh; m.position.set(f.x, f.y + Math.sin(this.phase + 0.6) * this.amp * -0.14, f.z); m.rotation.set(f.pitch, -f.yaw, -f.roll * 1.15);
  }
}
/** Companions stream ahead along both sides of you, each easing towards its slot so the formation ripples through turns. */
export class Flock {
  constructor(scene, max = 60) {
    this.max = max; this.n = 0; const g = GEO.clone(), a = new Float32Array(max); for (let i = 0; i < max; i++) a[i] = Math.random(); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 1));
    this.u = uni({ back: 0xf3f0ea, belly: 0xffffff, tip: 0x55606e, head: 0xffffff, beak: 0xf0a030, glow: 0.12 }); this.mesh = new THREE.InstancedMesh(g, mat({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: VERT(true), fragmentShader: FRAG }), max); this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh);
    this.b = Array.from({ length: max }, () => ({ x: 0, y: 0, z: 0, yaw: 0, p: 0, r: 0 })); this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
  }
  add(x, y, z) { if (this.n >= this.max) return false; Object.assign(this.b[this.n++], { x, y, z }); return true; }
  lose(k) { const l = Math.min(k, this.n), o = []; for (let i = 0; i < l; i++) o.push({ ...this.b[--this.n] }); return o; }
  clear() { this.n = 0; }
  shift(dx, dy, dz) { for (const b of this.b) { b.x += dx; b.y += dy; b.z += dz; } }
  update(dt, f, t) {
    const cy = Math.cos(f.yaw), sy = Math.sin(f.yaw); this.mesh.count = this.n;
    for (let i = 0; i < this.n; i++) {
      const b = this.b[i], slot = i >> 1, row = slot % 9, lay = Math.floor(slot / 9), sd = i & 1 ? 1 : -1, lx = sd * (3.6 + row * 1.15 + lay * 2.6) + Math.sin(t * 0.9 + i) * 0.5, lz = 0.6 - row * 2.7 - lay * 1.2, ly = Math.sin(t * 1.3 + i * 1.7) * 0.5 + row * 0.12 + lay * 1.7 - 0.3 - f.roll * lx * 0.35;
      const tx = f.x + cy * lx - sy * lz, tz = f.z + sy * lx + cy * lz, ty = f.y + ly - f.dir[1] * lz, k = 1 - Math.exp(-dt * (9 - row * 0.45)); const ox = b.x, oz = b.z;
      b.x += (tx - b.x) * k + f.dir[0] * f.speed * dt * (1 - k) * 0.8; b.y += (ty - b.y) * k; b.z += (tz - b.z) * k + f.dir[2] * f.speed * dt * (1 - k) * 0.8;
      const vx = b.x - ox, vz = b.z - oz; if (vx * vx + vz * vz > 1e-4) { let d = Math.atan2(vx, -vz) - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); b.yaw += d * k; b.r += (Math.max(-1, Math.min(1, d * 3)) - b.r) * k * 0.4; } b.p += (f.pitch - b.p) * k;
      const o = this.o; o.position.set(b.x, b.y, b.z); o.rotation.set(b.p, -b.yaw, -b.r - f.roll * 0.7); o.scale.setScalar(0.62); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
