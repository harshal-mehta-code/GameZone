import * as THREE from 'three';
import { U } from './shaders.js';

const DIR = '/wingbeat/gfx/';
const image = async (f) => { const r = await fetch(DIR + f); if (!r.ok) throw new Error(f + ' ' + r.status); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };

/** Photographed materials, packed as vertical strips and uploaded as texture arrays. */
export async function loadMaterials(renderer) {
  const one = async (f) => {
    const b = await image(f), w = b.width, n = b.height / w, d = new Uint8Array(w * w * n * 4), c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d', { willReadFrequently: true });
    for (let i = 0; i < n; i++) { g.drawImage(b, 0, i * w, w, w, 0, 0, w, w); d.set(g.getImageData(0, 0, w, w).data, i * w * w * 4); }
    b.close(); const t = new THREE.DataArrayTexture(d, w, w, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
  };
  const [c, n] = await Promise.all([one('mat_c.webp'), one('mat_n.webp')]); for (const t of [c, n]) { renderer.initTexture(t); t.image.data = null; } U.uMatC.value = c; U.uMatN.value = n;
}
/** Stand-ins so the first frames can draw before the photographs arrive. */
export function placeholders() {
  const t = (r, g, b) => { const x = new THREE.DataArrayTexture(new Uint8Array([r, g, b, 255]), 1, 1, 1); x.needsUpdate = true; return x; };
  U.uMatC.value = t(128, 128, 128); U.uMatN.value = t(128, 128, 200);
}

export class Skies {
  constructor(renderer) { this.r = renderer; this.cache = new Map(); this.cur = null; this.want = null; this.meta = null; this.onSwap = null; }
  async init() { const r = await fetch(DIR + 'skies.json'); if (!r.ok) throw new Error('skies'); this.meta = await r.json(); U.uPR.value.set(this.meta.stops, this.meta.off); }
  load(k) {
    if (this.cache.has(k)) return this.cache.get(k);
    const p = Promise.all([image(`sky_${k}.webp`), fetch(`${DIR}sky_${k}.bin`).then((r) => { if (!r.ok) throw new Error('sky'); return r.arrayBuffer(); })]).then(([b, h]) => {
      const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; b.close(); };
      const a = new THREE.DataTexture(new Uint16Array(h), 64, 16, THREE.RGBAFormat, THREE.HalfFloatType); a.wrapS = THREE.RepeatWrapping; a.minFilter = a.magFilter = THREE.LinearFilter; a.needsUpdate = true; return { k, pano: t, base: a, m: this.meta.skies[k] };
    });
    p.catch(() => this.cache.delete(k)); this.cache.set(k, p); return p;
  }
  get ready() { return !!this.cur && this.cur.k === this.want; }
  /** Re-uploads everything after the browser drops the graphics context. */
  restore() { const k = this.want || this.cur?.k; this.cache.clear(); this.want = null; if (k) this.show(k); }
  /** Shows a sky as soon as it has loaded. Keeps at most two panoramas in memory. */
  async show(k) {
    if (this.want === k) return; this.want = k; let s; try { if (!this.meta) await this.init(); s = await this.load(k); } catch { if (this.want === k) { this.want = null; clearTimeout(this.again); this.again = setTimeout(() => this.want || this.show(k), 2500); } return; }
    if (this.want !== k) return; this.r.initTexture(s.pano); this.r.initTexture(s.base); U.uPano.value = s.pano; U.uBase.value = s.base; this.cur = s; this.onSwap?.(s);
    for (const [q, p] of this.cache) if (q !== k && this.cache.size > 2) { this.cache.delete(q); p.then((x) => { x.pano.dispose(); x.base.dispose(); }, () => {}); }
  }
}

// ---------------------------------------------------------------- shadow and height maps
const DV = (body) => `precision highp float;${body}`;
const depthMat = (v, side) => new THREE.ShaderMaterial({ vertexShader: DV(v), fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', colorWrite: false, side });
export const DEPTH = {
  building: depthMat('attribute vec4 aPos;void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(aPos.xyz*.1,1.);}', THREE.DoubleSide),
  plain: depthMat('void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', THREE.DoubleSide),
  tree: depthMat('void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}', THREE.DoubleSide),
};
const target = (n, cmp) => { const d = new THREE.DepthTexture(n, n, THREE.UnsignedShortType); d.minFilter = d.magFilter = cmp ? THREE.LinearFilter : THREE.NearestFilter; if (cmp) d.compareFunction = THREE.LessEqualCompare; return new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: d, generateMipmaps: false }); };
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), NZ = new THREE.Vector3(0, 0, -1);

/** The city never moves, so shadows are redrawn only when the bird has travelled, a few tiles per frame. */
export class Shadows {
  constructor(renderer, world, size = 2048) {
    this.r = renderer; this.w = world; this.size = size; const cam = () => { const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); c.matrixAutoUpdate = false; return c; };
    this.near = { half: 270, step: 58, rt: [target(size, true), target(size, true)], cam: cam(), cur: 0, M: U.uShM0.value }; this.far = { half: 1500, step: 300, rt: [target(size, true), target(size, true)], cam: cam(), cur: 0, M: U.uShM1.value };
    this.top = { half: 768, step: 240, rt: [target(1024, false)], cam: cam(), cur: 0 }; this.hrt = new THREE.WebGLRenderTarget(1024, 1024, { format: THREE.RedFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false });
    this.cp = new Pass(`uniform sampler2D tA;void main(){gl_FragColor=vec4(1000.-texture2D(tA,vU).r*1100.,0.,0.,1.);}`, { tA: { value: null } }); this.sun = new THREE.Vector3(); this.job = null; this.extra = []; this.reset();
  }
  dispose() { for (const m of [this.near, this.far, this.top]) for (const t of m.rt) { t.depthTexture.dispose(); t.dispose(); } this.hrt.dispose(); }
  reset() { U.uShOn.value.set(0, 0); U.uHgtR.value.w = 0; this.job = null; for (const m of [this.near, this.far, this.top]) { m.x = m.z = 1e9; m.ver = -1; } }
  aim(m, x, y, z, sun) {
    const c = m.cam, h = m.half; c.left = -h; c.right = h; c.top = h; c.bottom = -h;
    if (sun) { c.near = 0; c.far = 4200; c.position.set(x + sun.x * 2100, y + sun.y * 2100, z + sun.z * 2100); c.up.copy(UP); c.updateMatrix(); c.lookAt(x, y, z); c.updateMatrix(); const t = (h * 2) / this.size; P.set(0, 0, 0).applyMatrix4(c.matrix.clone().invert()); c.updateProjectionMatrix(); const fx = P.x - Math.round(P.x / t) * t, fy = P.y - Math.round(P.y / t) * t; c.translateX(fx); c.translateY(fy); }
    else { c.near = 0; c.far = 1100; c.position.set(x, 1000, z); c.up.copy(NZ); c.updateMatrix(); c.lookAt(x, 0, z); }
    c.updateMatrix(); c.updateMatrixWorld(true); c.updateProjectionMatrix(); m.VP = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  }
  sees(m, x0, x1, y0, y1, z0, z1) { let a = 9, b = -9, c = 9, d = -9; for (let i = 0; i < 8; i++) { P.set(i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0).applyMatrix4(m.VP); a = Math.min(a, P.x); b = Math.max(b, P.x); c = Math.min(c, P.y); d = Math.max(d, P.y); } return a < 1 && b > -1 && c < 1 && d > -1; }
  start(m, x, y, z, sun, ver) { this.aim(m, x, y, z, sun); m.x = x; m.z = z; m.ver = ver; const n = (m.cur + 1) % m.rt.length; const tiles = this.inside(m), list = []; m.has = tiles.map((t) => t.d);
    for (const t of tiles) { list.push({ t, o: t.sg.children[0], n: 0, cost: 6144 }); for (const p of t.parts) if (this.sees(m, t.x + p.x0, t.x + p.x1, p.y0, p.y1, t.z + p.z0, t.z + p.z1)) { if (p.bs) list.push({ t, p, o: p.bs, n: m === this.far ? Math.max(p.n[1], Math.min(p.n[2], 24000)) : p.n[2], cost: 0 }); if (p.trS && m === this.near) list.push({ t, o: p.trS, n: 0, cost: p.trS.count * 60 }); } }
    this.job = { m, n, first: true, list, at: 0 }; }
  inside(m) { const S = this.w.S; return [...this.w.tiles.values()].filter((t) => t.group && this.sees(m, t.x, t.x + S, t.y0, 420 + t.y1, t.z, t.z + S)); }
  /** True when a tile this map can see has arrived or left since it was drawn. */
  stale(m, v) { if (m.ver === v) return false; const l = this.inside(m); if (l.length === m.has.length && l.every((t) => m.has.includes(t.d))) { m.ver = v; return false; } return true; }
  /** Draws up to `count` indices of the current map, so no single frame carries the whole city twice. */
  step(count) {
    const j = this.job, r = this.r, old = r.getRenderTarget(), ac = r.autoClear; if (!j) return; r.setRenderTarget(j.m.rt[j.n]); r.autoClear = false; if (j.first) { r.clear(false, true, false); j.first = false; for (const e of this.extra) if (e.visible) r.render(e, j.m.cam); }
    while (count > 0 && j.list.length) {
      const e = j.list[j.list.length - 1]; if (!e.t.group || !e.t.sg) { j.list.pop(); j.at = 0; continue; }
      if (!e.p) { r.render(e.o, j.m.cam); count -= e.cost; j.list.pop(); continue; }
      const n = Math.min(Math.floor(count / 3) * 3, e.n - j.at), g = e.o.geometry; if (n > 0) { g.setDrawRange(e.p.i0 + j.at, n); r.render(e.o, j.m.cam); g.setDrawRange(e.p.i0, Math.max(0, e.p.c)); } count -= Math.max(n, 3); j.at += n; if (j.at >= e.n) { j.list.pop(); j.at = 0; }
    }
    if (!j.list.length) { const m = j.m; m.cur = j.n; this.job = null; if (m === this.top) { this.cp.u.tA.value = m.rt[0].depthTexture; this.cp.draw(r, this.hrt); U.uHgt.value = this.hrt.texture; U.uHgtR.value.set(m.x, m.z, 1 / (m.half * 2), 1); } else { m.M.multiplyMatrices(BIAS, m.VP); if (m === this.near) { U.uSh0.value = m.rt[m.cur].depthTexture; U.uShOn.value.x = 1; } else { U.uSh1.value = m.rt[m.cur].depthTexture; U.uShOn.value.y = 1; } } }
    r.setRenderTarget(old); r.autoClear = ac;
  }
  /** x,z: bird, dx,dz: heading. `all` finishes everything now (used while the screen is covered). */
  update(x, z, dx, dz, all = false) {
    const s = U.uSun.value, S = P.copy(s); S.y = Math.max(S.y, 0.105); S.normalize(); if (S.distanceTo(this.sun) > 0.01) { this.sun.copy(S); this.near.x = this.far.x = 1e9; if (this.job && this.job.m !== this.top) this.job = null; } const v = this.w.ver, sun = this.sun.clone();
    for (let guard = 0; guard < (all ? 12 : 1); guard++) {
      if (!this.job) {
        const nx = x + dx * 130, nz = z + dz * 130, d = (m, a, b) => Math.hypot(m.x - a, m.z - b) > m.step || this.stale(m, v); const g = this.w.ground(nx, nz);
        if (d(this.near, nx, nz)) this.start(this.near, nx, g, nz, sun, v); else if (d(this.top, x + dx * 250, z + dz * 250)) this.start(this.top, x + dx * 250, 0, z + dz * 250, null, v); else if (d(this.far, x + dx * 600, z + dz * 600)) this.start(this.far, x + dx * 600, g, z + dz * 600, sun, v); else return;
      }
      this.step(all ? 1e9 : 260000);
    }
  }
}

// ---------------------------------------------------------------- post processing
const TRI = new THREE.BufferGeometry(); TRI.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); TRI.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9); const OC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
class Pass {
  constructor(fs, u, o = {}) { this.u = u; this.m = new THREE.Mesh(TRI, new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, ...o, vertexShader: 'varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;varying vec2 vU;' + fs })); this.m.frustumCulled = false; }
  draw(r, rt) { const ac = r.autoClear; r.autoClear = false; r.setRenderTarget(rt); r.render(this.m, OC); r.autoClear = ac; }
}
const LV = 6;
export class Post {
  constructor(renderer) {
    this.r = renderer; const gl = renderer.getContext(); this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); this.type = this.half ? THREE.HalfFloatType : THREE.UnsignedByteType; this.samples = 4; this.rt = null; this.b = [];
    const T = () => ({ value: null }), V2 = () => ({ value: new THREE.Vector2() });
    this.down = new Pass(`uniform sampler2D tA;uniform vec2 px;uniform float uF;vec3 s(vec2 o){vec3 c=min(texture2D(tA,vU+o*px).rgb,vec3(40.));return c;}float k(vec3 c){return uF>.5?1./(1.+max(c.r,max(c.g,c.b))*.35):1.;}
void main(){vec3 a=s(vec2(-1.,-1.)),b=s(vec2(1.,-1.)),c=s(vec2(-1.,1.)),d=s(vec2(1.,1.)),e=s(vec2(0.));float A=k(a),B=k(b),C=k(c),D=k(d),E=k(e)*1.5;vec3 o=(a*A+b*B+c*C+d*D+e*E)/(A+B+C+D+E);if(uF>.5){float l=max(o.r,max(o.g,o.b));o*=smoothstep(.55,2.2,l)*.92+.08;}gl_FragColor=vec4(max(o,0.),1.);}`, { tA: T(), px: V2(), uF: { value: 0 } });
    this.up = new Pass(`uniform sampler2D tA;uniform vec2 px;uniform float uK;void main(){vec3 c=texture2D(tA,vU).rgb*4.;c+=(texture2D(tA,vU+vec2(px.x,0.)).rgb+texture2D(tA,vU-vec2(px.x,0.)).rgb+texture2D(tA,vU+vec2(0.,px.y)).rgb+texture2D(tA,vU-vec2(0.,px.y)).rgb)*2.;c+=texture2D(tA,vU+px).rgb+texture2D(tA,vU-px).rgb+texture2D(tA,vU+vec2(px.x,-px.y)).rgb+texture2D(tA,vU+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*uK,1.);}`, { tA: T(), px: V2(), uK: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.rays = new Pass(`uniform sampler2D tA;uniform vec2 uS;uniform float uA;void main(){vec2 d=(uS-vU)/18.*.82,p=vU+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));float w=1.;vec3 c=vec3(0.);for(int i=0;i<18;i++){vec2 q=clamp(p,0.,1.);c+=min(texture2D(tA,q).rgb,vec3(3.))*w*step(abs(p.x-.5),.5)*step(abs(p.y-.5),.5);w*=.93;p+=d;}gl_FragColor=vec4(c/18.*uA,1.);}`, { tA: T(), uS: V2(), uA: { value: 0 } });
    this.comp = new Pass(`uniform sampler2D tA,tB,tR;uniform vec2 px;uniform float uB,uRa,uE,uBl,uV,uT,uSat,uAsp;
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
float lu(vec3 c){float l=dot(max(c,0.),vec3(.3,.59,.11))*uE;return sqrt(l/(l+.6));}
// smooths stair-steps left where bright sky meets dark walls, judging edges as the eye will see them
vec3 edge(vec2 u){vec3 m=texture2D(tA,u).rgb;float a=lu(texture2D(tA,u+vec2(-px.x,-px.y)).rgb),b=lu(texture2D(tA,u+vec2(px.x,-px.y)).rgb),c=lu(texture2D(tA,u+vec2(-px.x,px.y)).rgb),d=lu(texture2D(tA,u+px).rgb),e=lu(m),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.05,hi*.14))return m;
 vec2 g=vec2((c+d)-(a+b),(a+c)-(b+d));g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.008)),-6.,6.)*px;vec3 s=texture2D(tA,u-g*.1667).rgb,t=texture2D(tA,u+g*.1667).rgb,v=texture2D(tA,u-g*.5).rgb,w=texture2D(tA,u+g*.5).rgb;
 float p=1./(1.+lu(s)*lu(s)*4.),q=1./(1.+lu(t)*lu(t)*4.),x=1./(1.+lu(v)*lu(v)*4.),y=1./(1.+lu(w)*lu(w)*4.);vec3 n=(s*p+t*q)/(p+q),f=(s*p+t*q+v*x+w*y)/(p+q+x+y);float k=lu(f);return k<lo||k>hi?n:f;}
void main(){vec2 c=vU-vec2(.5,.46);float r2=dot(c*vec2(min(uAsp*1.2,1.),1.),c*vec2(min(uAsp*1.2,1.),1.));vec3 o=edge(vU);
 if(uBl>.001){vec2 d=c*uBl*smoothstep(.10,.42,r2)*.035;vec3 s=o;for(int i=1;i<5;i++)s+=texture2D(tA,vU-d*float(i)).rgb;o=s/5.;}
 o+=texture2D(tB,vU).rgb*uB+(uRa>.5?texture2D(tR,vU).rgb:vec3(0.));o*=uE*(1.-uV*smoothstep(.12,.62,r2));
 o=aces(o*.8);float l=dot(o,vec3(.2126,.7152,.0722));o=max(mix(vec3(l),o,uSat),0.);o=mix(o,o*o*(3.-2.*o),.18);o=mix(o*12.92,1.055*pow(max(o,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,o));
 float g=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(o+g*(.012+.006*(1.-l)),1.);}`, { tA: T(), tB: T(), tR: T(), px: V2(), uB: { value: 0.22 }, uRa: { value: 0 }, uE: { value: 1 }, uBl: { value: 0 }, uV: { value: 0.22 }, uT: { value: 0 }, uSat: { value: 1.12 }, uAsp: { value: 1 } });
    this.sp = new THREE.Vector3(); this.quality = 1;
  }
  size(w, h) {
    w = Math.max(2, Math.floor(w)); h = Math.max(2, Math.floor(h)); if (this.rt && this.w === w && this.h === h) return; this.w = w; this.h = h; this.free();
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: this.type, samples: this.samples, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); const o = { type: this.type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    let a = w, b = h; for (let i = 0; i < LV; i++) { a = Math.max(2, a >> (i ? 1 : 2)); b = Math.max(2, b >> (i ? 1 : 2)); this.b.push(new THREE.WebGLRenderTarget(a, b, o)); } this.ray = new THREE.WebGLRenderTarget(this.b[1].width, this.b[1].height, o);
  }
  free() { this.rt?.dispose(); this.ray?.dispose(); for (const t of this.b) t.dispose(); this.b = []; this.rt = null; }
  render(scene, cam, speed = 0, exposure = 1) {
    const r = this.r, n = this.b; r.setRenderTarget(this.rt); r.render(scene, cam);
    for (let i = 0; i < LV; i++) { const s = i ? n[i - 1] : this.rt; this.down.u.tA.value = s.texture; this.down.u.px.value.set(1 / s.width, 1 / s.height).multiplyScalar(i ? 1 : 1.5); this.down.u.uF.value = i ? 0 : 1; this.down.draw(r, n[i]); }
    const sp = this.sp.copy(U.uSun.value).multiplyScalar(1000).add(cam.position).project(cam), front = sp.z < 1, off = Math.max(Math.abs(sp.x), Math.abs(sp.y)), A = front && this.quality > 0 ? Math.max(0, 1 - Math.max(0, off - 0.7) / 0.7) * (1 - Math.min(1, Math.max(0, U.uCloud.value - 0.6) * 3)) * (1 - U.uNight.value) * 0.36 : 0;
    if (A > 0.01) { this.rays.u.tA.value = n[0].texture; this.rays.u.uS.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5); this.rays.u.uA.value = A; this.rays.draw(r, this.ray); }
    for (let i = LV - 1; i > 0; i--) { this.up.u.tA.value = n[i].texture; this.up.u.px.value.set(1 / n[i].width, 1 / n[i].height); this.up.u.uK.value = 0.85; this.up.draw(r, n[i - 1]); }
    const u = this.comp.u; u.px.value.set(1 / this.w, 1 / this.h); u.tA.value = this.rt.texture; u.tB.value = n[0].texture; u.tR.value = this.ray.texture; u.uRa.value = A > 0.01 ? 1 : 0; u.uE.value = exposure * (1 - 0.42 * (1 - U.uNight.value) * Math.pow(Math.max(0, cam.getWorldDirection(P).dot(U.uSun.value)), 3)); // the eye closes a little towards the sun
    u.uBl.value = this.quality > 0 ? speed : 0; u.uT.value = U.uTime.value; u.uAsp.value = this.w / this.h; this.comp.draw(r, null);
  }
}
