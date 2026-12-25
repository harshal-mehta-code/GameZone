import * as THREE from 'three'; import { U } from './common.js'; import { Skies, Post } from '../../wingbeat/world/gfx.js'; import { skyMat } from '../../wingbeat/world/shaders.js'; import { townMat, townDepth, seaMat, loadTextures } from './town.js';
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), P = new THREE.Vector3(), Q = new THREE.Vector3();
const depthRT = (n) => { const d = new THREE.DepthTexture(n, n, THREE.UnsignedShortType); d.minFilter = d.magFilter = THREE.LinearFilter; d.compareFunction = THREE.LessEqualCompare; return new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: d, generateMipmaps: false }); };
/** The picture: renderer, sky, sun shadows, sea and the camera-style finish. */
export class Stage {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false, alpha: false })); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; this.skies = new Skies(r); this.post = new Post(r); this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = true;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), skyMat()); this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.scene.add(this.dome); const sea = new THREE.PlaneGeometry(1600, 2400, 1, 1); sea.rotateX(-Math.PI / 2); sea.translate(-800, 0, 0); this.sea = new THREE.Mesh(sea, seaMat()); this.sea.frustumCulled = false; this.sea.renderOrder = 5; this.scene.add(this.sea);
    this.townMat = townMat(); this.depth = townDepth(); this.cast = new THREE.Scene(); this.cast.overrideMaterial = null; this.sz = 2048; this.lcN = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.lcF = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.fx = 1e9; this.fver = -1; this.frame = 0; this.everyN = 1; this.maps(2048);
  }
  maps(n) { this.sz = n; this.nr?.depthTexture.dispose(); this.nr?.dispose(); this.fr?.depthTexture.dispose(); this.fr?.dispose(); this.nr = depthRT(n); this.fr = depthRT(n); U.uSh0.value = this.nr.depthTexture; U.uSh2.value = this.fr.depthTexture; this.fx = 1e9; this.first = true; }
  async load() { await Promise.all([loadTextures(this.r), this.skies.show('fair')]); }
  size(w, h, dpr) { this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.post.size(w * dpr, h * dpr); }
  aim(c, x, y, z, half, S) { c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = 0; c.far = 260; c.position.set(x + S.x * 130, y + S.y * 130, z + S.z * 130); c.up.set(0, 1, 0); c.lookAt(x, y, z); c.updateMatrixWorld(true); c.updateProjectionMatrix(); const t = (half * 2) / this.sz; Q.set(0, 0, 0).applyMatrix4(c.matrixWorldInverse); c.translateX(Q.x - Math.round(Q.x / t) * t); c.translateY(Q.y - Math.round(Q.y / t) * t); c.updateMatrixWorld(true); }
  /** cat: focus point, casters: extra objects (animals, loose props) with their own depth materials. */
  shadows(x, y, z, town, casters) {
    const S = P.copy(U.uSun.value); S.y = Math.max(S.y, 0.16); S.normalize(); const r = this.r, old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; const moved = !this.sun || this.sun.distanceTo(S) > 0.012; if (moved) this.sun = S.clone(); const sun = this.sun;
    const draw = (rt, c, extra) => { r.setRenderTarget(rt); r.clear(true, true, false); this.cast.overrideMaterial = this.depth; const g = town.g, par = g.parent; this.cast.add(g); r.render(this.cast, c); this.cast.remove(g); par?.add(g); this.cast.overrideMaterial = null; if (extra) for (const e of extra) if (e.visible !== false) r.render(e, c); };
    if (moved || Math.hypot(x - this.fx, z - this.fz) > 14 || (this.fver !== town.ver && this.frame % 20 === 0) || this.first) { this.fx = x; this.fz = z; this.fver = town.ver; this.aim(this.lcF, x, y, z, 95, sun); draw(this.fr, this.lcF); U.uMf.value.multiplyMatrices(BIAS, new THREE.Matrix4().multiplyMatrices(this.lcF.projectionMatrix, this.lcF.matrixWorldInverse)); }
    if (this.first || this.frame % this.everyN === 0) { this.aim(this.lcN, x, y, z, 15, sun); draw(this.nr, this.lcN, casters); U.uMs.value.multiplyMatrices(BIAS, new THREE.Matrix4().multiplyMatrices(this.lcN.projectionMatrix, this.lcN.matrixWorldInverse)); }
    this.first = false; this.frame++; r.setRenderTarget(old); r.autoClear = ac;
  }
  draw(cam, speed = 0) { this.dome.position.copy(cam.position); this.sea.position.set(0, 0, cam.position.z); this.post.render(this.scene, cam, speed, 0.86 + U.uNight.value * 0.55); }
}
/** Time of day from 0 to 24 with weather: picks the sky photograph and sets sun, colour and lamps. */
const HOURS = [[0, 'night'], [5, 'blue'], [6.2, 'dawn'], [7.6, 'fair'], [10, 'noon'], [13, 'day'], [16.4, 'fair'], [18, 'golden'], [19.4, 'dusk'], [20.4, 'blue'], [21.4, 'night'], [24, 'night']];
export class Day {
  constructor(stage) { this.s = stage; this.h = 17; this.wet = 0; this.rain = 0; this.lit = 0; this.m = null; this.c = new THREE.Color(); this.a = new THREE.Color(); this.n = 0; this.first = true; stage.skies.onSwap = (q) => { this.m = q.m; }; }
  sky() { if (this.rain > 0.5) return this.h > 7 && this.h < 19 ? 'overcast' : this.h > 20.6 || this.h < 5 ? 'night' : 'storm'; let k = 'night'; for (const [h, n] of HOURS) if (this.h >= h) k = n; return k; }
  update(dt, cam) {
    const h = this.h, day = (h - 6) / 13.2, el = day > 0 && day < 1 ? Math.sin(day * Math.PI) * 58 + 5 : 34, az = day > 0 && day < 1 ? 1.9 - day * 3.1 : 0.4 + (h > 12 ? h - 24 : h) * 0.06, e = (el * Math.PI) / 180, S = U.uSun.value, tx = Math.sin(az) * Math.cos(e), ty = Math.sin(e), tz = Math.cos(az) * Math.cos(e); S.set(tx, ty, tz); this.s.skies.show(this.sky()); const m = this.m || { sun: [3, 2.6, 2.1], amb: [0.5, 0.6, 0.85], night: 0 }, k = this.first ? 1 : 1 - Math.exp(-dt * 0.8); this.first = false;
    this.c.lerp(new THREE.Color(...m.sun), k); this.a.lerp(new THREE.Color(...m.amb), k); this.n += (m.night - this.n) * k; const nk = 1 + this.n * 1.1; U.uSunCol.value.copy(this.c).multiplyScalar(nk); U.uAmb.value.copy(this.a).multiplyScalar(nk * 1.0); U.uNight.value = this.n; this.lit += ((this.n > 0.3 || h > 18.4 || h < 6 ? 1 : this.rain * 0.6) - this.lit) * k; U.uLitW.value = this.lit; U.uWet.value += (this.wet - U.uWet.value) * Math.min(1, dt * 0.25); U.uCloud.value = this.rain > 0.5 ? 1 : 0.35; U.uFog.value += ((this.rain ? 1.7 : h > 5 && h < 8 ? 1.35 : 1) - U.uFog.value) * k;
    U.uRot.value = az / (2 * Math.PI); // the photographed sun sits where the light comes from
  }
}
