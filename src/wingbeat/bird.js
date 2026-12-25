import * as THREE from 'three';
import { mat } from './world/shaders.js';

/** A bird built feather by feather. aW = (signed span 0..1, tail flag), aF = feather uv, aK = part, aL = shade variation; the vertex shader does the flapping.
 *  Parts: 0 body, 1 head, 2 beak, 3 eye, 4 flight feather, 5 covert, 6 tail feather, 7 arm */
function birdGeometry(hi) {
  const P = [], N = [], W = [], F = [], K = [], I = []; let L = 0;
  const v = (p, n, w, f, k) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); W.push(w[0], w[1]); F.push(f[0], f[1], L); K.push(k); return P.length / 3 - 1; };
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // ---- body: smooth loft, nose at -z. [z, half width, half height, centre y]
  const R = [[-1.0, 0.012, 0.012, 0.075], [-0.985, 0.05, 0.052, 0.078], [-0.94, 0.088, 0.09, 0.085], [-0.86, 0.118, 0.122, 0.092], [-0.76, 0.126, 0.13, 0.09], [-0.66, 0.118, 0.124, 0.072], [-0.56, 0.124, 0.13, 0.048], [-0.44, 0.155, 0.156, 0.022], [-0.28, 0.192, 0.185, 0], [-0.08, 0.208, 0.196, -0.01], [0.14, 0.196, 0.176, -0.006], [0.36, 0.158, 0.132, 0.008], [0.56, 0.112, 0.086, 0.018], [0.76, 0.07, 0.045, 0.02], [0.92, 0.03, 0.018, 0.02]];
  const n = hi ? 22 : 10, st = hi ? 1 : 2, rows = R.filter((_, i) => i % st === 0 || i === R.length - 1), base = P.length / 3;
  rows.forEach((r, j) => { const a = rows[Math.max(0, j - 1)], b = rows[Math.min(rows.length - 1, j + 1)], s = -(b[1] - a[1]) / (b[0] - a[0] || 1); for (let i = 0; i <= n; i++) { const t = (i / n) * 6.28319 - 1.5708, c = Math.cos(t), q = Math.sin(t), l = Math.hypot(1, s); v([c * r[1], q * r[2] + r[3], r[0]], [c / l, q / l, s / l], [0, 0], [i / n, r[0]], r[0] < -0.6 ? 1 : 0); } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  // ---- hooked beak and glossy eyes
  { const B = [[-0.955, 0.046, 0.042, 0.066], [-1.03, 0.036, 0.036, 0.062], [-1.1, 0.022, 0.026, 0.046], [-1.145, 0.007, 0.012, 0.014]], o = P.length / 3, m = 8; for (const r of B) for (let i = 0; i <= m; i++) { const t = (i / m) * 6.28319; v([Math.cos(t) * r[1], Math.sin(t) * r[2] + r[3], r[0]], [Math.cos(t), Math.sin(t), -0.3], [0, 0], [i / m, (-0.955 - r[0]) / 0.19], 2); } for (let j = 0; j < 3; j++) for (let i = 0; i < m; i++) { const a = o + j * (m + 1) + i, b = a + m + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
  for (const s of [-1, 1]) { const o = P.length / 3, m = hi ? 8 : 4, h = hi ? 5 : 3, r = 0.027, c = [s * 0.103, 0.118, -0.865]; for (let j = 0; j <= h; j++) for (let i = 0; i <= m; i++) { const a = (i / m) * 6.28319, b = (j / h) * 3.14159, d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; v([c[0] + d[0] * r * 0.7, c[1] + d[1] * r, c[2] + d[2] * r], d, [0, 0], [0, 0], 3); } for (let j = 0; j < h; j++) for (let i = 0; i < m; i++) { const a = o + j * (m + 1) + i, b = a + m + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
  // ---- one feather: a cambered blade that swells, holds, and rounds off
  const feather = (x, y, z, ang, len, wid, s, k, span, sweep = 0, tail = 0, pitch = 0) => {
    L = (Math.sin(P.length * 1.7) * 43.7) % 1; L = Math.abs(L); const sg = hi ? 7 : 3, o = P.length / 3; let px = x, pz = z, a = ang;
    for (let j = 0; j <= sg; j++) {
      const t = j / sg, w = wid * (0.3 + 0.7 * smooth(0, 0.32, t)) * (k === 4 || k === 6 ? 1 - 0.3 * smooth(0.45, 1, t) : 1) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 7))), dx = Math.cos(a), dz = Math.sin(a), nx = -dz, nz = dx, yy = y + pitch * t * len - (k === 4 ? 0.05 * t * t : 0.015 * t);
      for (const u of [-1, 0, 1]) { const off = u * w * (k === 4 ? (u < 0 ? 0.62 : 1.1) : 1), X = px + nx * off, Z = pz + nz * off; v([s * X, yy - (u ? 0.012 : 0) * (wid / 0.1), Z], [s * u * 0.28 * nx, 1, u * 0.28 * nz], [tail ? 0 : (s * Math.max(0.02, X)) / 2.15, tail ? -1 : 0], [u, t], k); }
      px += (dx * len) / sg; pz += (dz * len) / sg; a += sweep / sg;
    }
    for (let j = 0; j < sg; j++) for (let u = 0; u < 2; u++) { const q = o + j * 3 + u; I.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
  };
  const mix = (a, b, t) => a + (b - a) * t, arm = (t) => { const A = [[0.1, -0.2], [0.5, -0.36], [0.95, -0.44], [1.36, -0.34]]; const i = Math.min(2, Math.floor(t * 3)), f = t * 3 - i; return [mix(A[i][0], A[i + 1][0], f), mix(A[i][1], A[i + 1][1], f)]; };
  for (const s of [-1, 1]) {
    const np = 10, ns = hi ? 13 : 8;
    for (let i = 0; i < ns; i++) { const t = i / (ns - 1), [x, z] = arm(0.02 + t * 0.62); feather(x, 0.03 + t * 0.006, z + 0.1, mix(1.72, 1.42, t), mix(0.56, 0.62, t), hi ? 0.075 : 0.14, s, 4, 0, 0.02); }
    for (let i = 0; i < np; i++) { const t = i / (np - 1), [x, z] = arm(0.66 + t * 0.32); feather(x, 0.036 - t * 0.012, z + 0.06, mix(1.32, 0.2, Math.pow(t, 0.92)), mix(0.64, 0.9, Math.sin(t * 2.1) * 0.95 + 0.05) * (i === np - 1 ? 0.9 : 1), hi ? 0.066 : 0.09, s, 4, 0, 0.16); }
    const row = (c, l, w, y, a0, a1, off, t0, t1) => { for (let i = 0; i < c; i++) { const t = i / (c - 1), [x, z] = arm(mix(t0, t1, t)); feather(x, y + t * 0.004, z + off, mix(a0, a1, t), l * mix(1, 0.8, t), w, s, 5, 0, 0.02); } };
    if (hi) { row(17, 0.33, 0.056, 0.052, 1.68, 0.62, 0.05, 0.02, 0.97); row(18, 0.22, 0.048, 0.066, 1.66, 0.6, 0.02, 0.02, 0.96); row(18, 0.15, 0.042, 0.076, 1.62, 0.5, -0.01, 0.02, 0.95); } else { row(9, 0.34, 0.095, 0.052, 1.68, 0.62, 0.05, 0.02, 0.97); row(8, 0.2, 0.09, 0.07, 1.62, 0.5, 0, 0.02, 0.95); }
    // arm along the leading edge
    const o = P.length / 3, m = 6, sl = 9; L = 0.5; for (let j = 0; j <= sl; j++) { const t = j / sl, [x, z] = arm(t), r = mix(0.075, 0.018, Math.pow(t, 0.8)); for (let i = 0; i <= m; i++) { const a = (i / m) * 6.28319; v([s * x, 0.045 + Math.sin(a) * r * 0.75, z + Math.cos(a) * r], [0, Math.sin(a), Math.cos(a)], [(s * x) / 2.15, 0], [i / m, t], 7); } } for (let j = 0; j < sl; j++) for (let i = 0; i < m; i++) { const a = o + j * (m + 1) + i, b = a + m + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  // ---- tail fan, outer feathers underneath
  const nt = hi ? 12 : 7; for (let q = nt - 1; q >= 0; q--) { const i = q & 1 ? (nt - 1) / 2 - (q + 1) / 2 : (nt - 1) / 2 + q / 2, t = i / (nt - 1) - 0.5; feather(Math.sin(t) * 0.05, 0.012 - Math.abs(t) * 0.025, 0.55, 1.5708 - t * 1.15, 0.74 - Math.abs(t) * 0.12, hi ? 0.062 : 0.1, 1, 6, 0, 0, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 2)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}
const VERT = (inst) => `attribute vec2 aW;attribute vec3 aF;attribute float aK;${inst ? 'attribute float aP;uniform float uTime;' : ''}uniform float uPhase,uAmp,uTuck,uSpread;varying vec3 vW;varying vec3 vN;varying vec3 vF;varying vec3 vL;varying float vK;varying float vS;
void main(){vec3 p=position,m=normal;float s=abs(aW.x),sg=sign(aW.x);
 float ph=${inst ? 'uTime*9.+aP*40.' : 'uPhase'},am=${inst ? '.5+.35*sin(uTime*.7+aP*20.)' : 'uAmp'};
 if(s>0.){float x=abs(p.x);float a1=sin(ph)*am*.85+.10,a2=sin(ph-1.05)*am*.75-.12*(1.-am);float j=.85;
  float inx=min(x,j),out_=max(x-j,0.),fold=uTuck;a1-=fold*.12;float bend=smoothstep(j-.25,j+.35,x);
  vec2 q=vec2(cos(a1),sin(a1))*inx+vec2(cos(a1+a2),sin(a1+a2))*out_;q.y+=out_*out_*(.10+.10*am*cos(ph));q.x*=1.-fold*.5*smoothstep(0.,1.,s);
  float A=a1+a2*bend+out_*.22,c=cos(A),d=sin(A);vec2 u=vec2(-d*sg,c)*p.y;
  p=vec3(sg*q.x+u.x,q.y+u.y,p.z+fold*s*1.15-(1.-fold)*.05*s+cos(ph)*am*.13*s);m=vec3(m.x*c-sg*m.y*d,sg*m.x*d+m.y*c,m.z);}
 if(aW.y<-.5){float k=smoothstep(.5,1.35,p.z);p.x*=mix(1.15,.42,uTuck)+uSpread*.45;p.y+=uSpread*.14*k-uTuck*.02*k;}
 vL=position;mat4 M=modelMatrix${inst ? '*instanceMatrix' : ''};vec4 w=M*vec4(p,1.);vW=w.xyz;vN=mat3(M)*m;vF=aF;vK=aK;vS=s;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG = `uniform vec3 cBack,cBelly,cTip,cHead,cBeak;uniform float uGlowB,uHurt;varying vec3 vW;varying vec3 vN;varying vec3 vF;varying vec3 vL;varying float vK;varying float vS;
void main(){float k=floor(vK+.5);vec3 n=normalize(vN),V=normalize(cameraPosition-vW);bool under=dot(n,V)<0.;if(under)n=-n;vec3 c;float thin=0.,occ=1.,gl=.5,sp=.03;
 if(k==3.){c=vec3(.008);gl=.06;sp=1.2;}
 else if(k==2.){c=mix(cBeak,cBeak*.12,smoothstep(.45,.95,vF.y));gl=.28;sp=.25;}
 else if(k<1.5){ // body plumage: overlapping rows of small feathers
  vec2 g=vec2(vF.x*34.+vn(vL.xz*22.)*.5,vF.y*21.+vn(vL.xy*25.)*.4);float row=floor(g.y);g.x+=.5*mod(row,2.);vec2 f=vec2(fract(g.x)-.5,fract(g.y));float r=length(vec2(f.x*1.15,f.y-.12)),fw=fwidth(vF.y*21.)+.001,det=1.-smoothstep(.25,.9,fw);float id=h21(vec2(floor(g.x),row));
  float bl=smoothstep(.25,-.5,(vL.y-.01)/.14);c=mix(cBack,cBelly,bl);c=mix(c,cHead,smoothstep(-.42,-.68,vL.z));
  float eye=1.-smoothstep(.03,.075,length(vec2(vL.z+.865,(vL.y-.115)*1.3)));c=mix(c,c*.25,eye*step(.05,abs(vL.x)));float stripe=smoothstep(.035,.0,abs(vL.y-.10-(vL.z+.86)*.25))*smoothstep(-.9,-.82,vL.z)*(1.-smoothstep(-.66,-.56,vL.z));c=mix(c,cTip,stripe*.55);
  c*=1.+det*((id-.5)*.34+.10*smoothstep(.62,.40,r)-.20*smoothstep(.45,.8,r));n=normalize(n+det*vec3(0.,0.,1.)*(f.y-.5)*.22);c*=.9+.2*vn(vL.xz*60.);}
 else{ // vaned feathers: shaft, barbs, a dark trailing edge and a pale rim
  float u=abs(vF.x),t=vF.y,fw=fwidth(vF.x)+.001;float barb=sin((t*46.-u*7.)*3.14159*(k==5.?.5:1.));barb*=1.-smoothstep(.4,1.6,fwidth(t*46.-u*7.));
  float dark=k==4.?smoothstep(.30,.92,t*.55+vS*.62):k==6.?smoothstep(.62,.80,t)*(1.-smoothstep(.93,.97,t)):0.;c=k==5.?mix(cBack,cBack*1.25+.015,t*.6):k==7.?cBack*.92:mix(cBack*.95,cTip,dark);
  if(under)c=mix(mix(cBelly,cTip,dark*.75),cBelly,.15);c*=.84+.32*vF.z;c*=1.+.07*barb;
  if(k!=7.){float rim=smoothstep(.80,.99,max(u,t));c=mix(c,c*1.7+.03,rim*(k==5.?.55:.28));float sh=1.-smoothstep(.03,.03+fw,u);c=mix(c,mix(c*.35,cBeak*.35+.1,.35),sh*step(t,.94)*.7);occ=mix(.62,1.,smoothstep(.0,.5,t))*mix(1.,.78,smoothstep(.55,1.,u)*step(k,4.5));thin=(k==5.?.25:.75)*smoothstep(.15,.7,t);}
  gl=.42;sp=.045;}
 float sh=1.;vec4 q=uShM0*vec4(vW,1.);if(uShOn.x>.5&&max(abs(q.x-.5),abs(q.y-.5))<.49)sh=textureLod(uSh0,q.xyz-vec3(0.,0.,.0012),0.);
 float d=dot(n,uSun);vec3 l=ambient(n)*1.12*occ+uSunCol*max(d*.88+.12,0.)*sh*mix(occ,1.,.4);l+=uSunCol*thin*pow(max(dot(-V,uSun),0.),2.)*1.1*sh+uSunCol*thin*max(-d,0.)*.55*sh;l+=uNight*(vec3(.16,.18,.25)+vec3(.35,.24,.14)*max(-n.y,0.));
 vec3 col=c*l;vec3 R=reflect(-V,n);float F=pow(1.-max(dot(n,V),0.),4.);col+=uSunCol*ggx(n,V,gl)*sp*sh*occ;col+=skyBase(vec3(R.x,abs(R.y),R.z))*(F*.16+(k==3.?.015:0.))*occ;
 col+=mix(cTip,cBack,.4)*uGlowB*(.2+.9*vS)*(.15+uNight);col=mix(col,vec3(1.4,.08,.05),uHurt*.8);gl_FragColor=vec4(fogged(col,vW),1.);}`;
/** Painted colours sit a little too clean for daylight, so pull them towards real plumage. */
const col = (h) => { const c = new THREE.Color().setHex(h), l = c.r * 0.3 + c.g * 0.6 + c.b * 0.1; for (const k of ['r', 'g', 'b']) c[k] = (c[k] * 0.93 + l * 0.07) * 0.56; return { value: c }; };
const uni = (c) => ({ cBack: col(c.back), cBelly: col(c.belly), cTip: col(c.tip), cHead: col(c.head), cBeak: col(c.beak), uGlowB: { value: c.glow || 0 }, uHurt: { value: 0 }, uPhase: { value: 0 }, uAmp: { value: 0.3 }, uTuck: { value: 0 }, uSpread: { value: 0 } });
const GEO = birdGeometry(true), GEO_LOW = birdGeometry(false);
/** Wingspan of the model before scaling. */
const SPAN = 4.3;
export class Bird {
  constructor(scene, colors, hero = false) {
    this.u = uni(colors); this.mesh = new THREE.Mesh(hero ? GEO : GEO_LOW, mat({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: VERT(false), fragmentShader: FRAG })); this.mesh.frustumCulled = false; this.mesh.rotation.order = 'YXZ'; this.phase = 0; this.amp = 0.3; scene.add(this.mesh);
  }
  recolor(c) { const n = uni(c); for (const k of ['cBack', 'cBelly', 'cTip', 'cHead', 'cBeak', 'uGlowB']) this.u[k].value = n[k].value; }
  update(dt, f, hurt = 0) {
    const climb = Math.max(0, f.pitch), pump = Math.max(0, 1 - f.flapT * 1.5), slow = Math.max(0, 1 - f.speed / 40); let want = 0.1 + climb * 0.9 + pump * 1.05 + slow * 0.5; want *= 1 - f.tuck * 0.85; this.amp += (Math.min(1.1, want) - this.amp) * (1 - Math.exp(-dt * 7));
    this.phase += dt * (5 + climb * 7 + pump * 13); const u = this.u; u.uPhase.value = this.phase % 6.2831853; u.uAmp.value = this.amp; u.uTuck.value = f.tuck * 0.92 + Math.min(0.3, Math.max(0, (f.speed - 60) / 120)); u.uSpread.value = Math.max(0, f.sy) * 0.8; u.uHurt.value = hurt;
    const s = f.size || 1; f.wingY = Math.sin(this.phase - 0.6) * this.amp * 0.29 * s * (1 - f.tuck); const m = this.mesh; m.scale.setScalar(s / SPAN); m.position.set(f.x, f.y + Math.sin(this.phase + 0.6) * this.amp * -0.024 * s, f.z); m.rotation.set(f.pitch, -f.yaw, -f.roll * 1.15);
  }
}
/** Companions stream ahead along both sides of you, each easing towards its slot so the formation ripples through turns. */
export class Flock {
  constructor(scene, max = 60) {
    this.max = max; this.n = 0; const g = GEO_LOW.clone(), a = new Float32Array(max); for (let i = 0; i < max; i++) a[i] = Math.random(); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 1));
    this.u = uni({ back: 0xf3f0ea, belly: 0xffffff, tip: 0x55606e, head: 0xffffff, beak: 0xf0a030, glow: 0.12 }); this.mesh = new THREE.InstancedMesh(g, mat({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: VERT(true), fragmentShader: FRAG }), max); this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh);
    this.b = Array.from({ length: max }, () => ({ x: 0, y: 0, z: 0, yaw: 0, p: 0, r: 0 })); this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
  }
  add(x, y, z) { if (this.n >= this.max) return false; Object.assign(this.b[this.n++], { x, y, z }); return true; }
  lose(k) { const l = Math.min(k, this.n), o = []; for (let i = 0; i < l; i++) o.push({ ...this.b[--this.n] }); return o; }
  clear() { this.n = 0; }
  shift(dx, dy, dz) { for (const b of this.b) { b.x += dx; b.y += dy; b.z += dz; } }
  update(dt, f, t) {
    const cy = Math.cos(f.yaw), sy = Math.sin(f.yaw), e = 0.07 + 0.24 * (f.size || 1); this.mesh.count = this.n;
    for (let i = 0; i < this.n; i++) {
      const b = this.b[i], slot = i >> 1, row = slot % 9, lay = Math.floor(slot / 9), sd = i & 1 ? 1 : -1, lx = (sd * (3.6 + row * 1.15 + lay * 2.6) + Math.sin(t * 0.9 + i) * 0.5) * e, lz = (0.6 - row * 2.7 - lay * 1.2) * e, ly = (Math.sin(t * 1.3 + i * 1.7) * 0.5 + row * 0.12 + lay * 1.7 - 0.3) * e - f.roll * lx * 0.35;
      const tx = f.x + cy * lx - sy * lz, tz = f.z + sy * lx + cy * lz, ty = f.y + ly - f.dir[1] * lz, k = 1 - Math.exp(-dt * (9 - row * 0.45)); const ox = b.x, oz = b.z;
      b.x += (tx - b.x) * k + f.dir[0] * f.speed * dt * (1 - k); b.y += (ty - b.y) * k + f.dir[1] * f.speed * dt * (1 - k); b.z += (tz - b.z) * k + f.dir[2] * f.speed * dt * (1 - k);
      const vx = b.x - ox, vz = b.z - oz; if (vx * vx + vz * vz > 1e-4) { let d = Math.atan2(vx, -vz) - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); b.yaw += d * k; b.r += (Math.max(-1, Math.min(1, d * 3)) - b.r) * k * 0.4; } b.p += (f.pitch - b.p) * k;
      const o = this.o; o.position.set(b.x, b.y, b.z); o.rotation.set(b.p, -b.yaw, -b.r - f.roll * 0.7); o.scale.setScalar((0.42 + 0.34 * (f.size || 1)) / SPAN); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
