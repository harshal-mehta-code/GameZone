import * as THREE from 'three';
import { Frame, HG, tToLat, tToLon } from './geo.js';
import { U, buildingMat, groundMat, treeMat, carMat, carMeshMat, carShadowMat, roadMat, lampMat } from './shaders.js';
import { DEPTH } from './gfx.js';
import { treeGeo, blobGeo, carGeo, carLow, carPad, leafTexture } from './props.js';
const PITCH = { london: 0.9, sydney: 0.85, paris: 0.8, sf: 0.35, barcelona: 0.45, tokyo: 0.5, chicago: 0.5, rio: 0.4, nyc: 0.15, singapore: 0.3, hk: 0.08, dubai: 0.03 }, TANK = { nyc: 0.4, chicago: 0.12, hk: 0.1 };

const CN = 32;
export const LIVE = { tiles: null, elev: '/elev' };
/** Resolves the current OpenFreeMap tile URL once; rejects if the service is unreachable. */
export async function initLive() {
  if (LIVE.tiles) return LIVE.tiles;
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch('https://tiles.openfreemap.org/planet', { signal: ctl.signal });
    if (!r.ok) throw new Error('tiles ' + r.status);
    return (LIVE.tiles = (await r.json()).tiles[0]);
  } finally { clearTimeout(t); }
}


export class World {
  constructor(scene, opts = {}) {
    this.scene = scene; this.tiles = new Map(); this.queue = []; this.busy = 0; this.ready = []; this.gen = 0; this.id = 0; this.cb = new Map();
    this.tex = opts.tex || 1024; this.group = new THREE.Group(); scene.add(this.group);
    this.ver = 0; this.bMat = buildingMat(); this.tMat = treeMat(leafTexture()); this.cMat = carMat(); this.cmMat = carMeshMat(); this.rMat = roadMat(); this.lMat = lampMat(); this.tGeo = treeGeo(); this.blob = blobGeo(); this.cGeo = carGeo(); this.cLow = carLow(); this.cSh = carPad(); this.csMat = carShadowMat(); this.q = 1; this.trees = opts.trees !== false; this.errors = 0;
    this.workers = [0, 1].map(() => { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.busy = false; w.onmessage = (e) => this.done(w, e.data); w.onerror = () => { this.errors++; w.busy = false; }; return w; });
  }
  open(city) {
    this.close(); this.city = city; this.frame = new Frame(city.lat, city.lon); this.S = this.frame.mpt;
    U.uFar.value = Math.min(3700, this.S * 2);
  }
  close() { this.gen++; this.queue.length = 0; this.ready.length = 0; for (const t of this.tiles.values()) this.drop(t); this.tiles.clear(); }
  drop(t) {
    t.dead = true; if (!t.group) return; this.group.remove(t.group); t.sg = null; t.parts = [];
    t.group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry) o.geometry.dispose(); if (o.userData.own) { o.material.uniforms.uMask.value.dispose(); o.material.dispose(); } }); t.group = null;
  }
  source(tx, ty) {
    const c = this.city;
    if (c.x0 !== undefined && tx >= c.x0 && ty >= c.y0 && tx < c.x0 + c.n && ty < c.y0 + c.n) return { kind: 'baked', url: `/wingbeat/cities/${c.id}/${tx}_${ty}.bin` };
    if (LIVE.tiles) return { kind: 'live', url: LIVE.tiles.replace('{z}', 14).replace('{x}', tx).replace('{y}', ty), elev: LIVE.elev };
    return { kind: 'empty' };
  }
  tileOf(x, z) { return [Math.floor(this.frame.ox + x / this.S), Math.floor(this.frame.oy + z / this.S)]; }
  update(x, z) {
    const [cx, cy] = this.tileOf(x, z);
    for (let r = 0; r <= 2; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const k = cx + dx + '/' + (cy + dy);
      if (!this.tiles.has(k)) { const t = { k, tx: cx + dx, ty: cy + dy, tries: 0, state: 0 }; this.tiles.set(k, t); this.queue.push(t); }
    }
    for (const [k, t] of this.tiles) {
      const d = Math.max(Math.abs(t.tx - cx), Math.abs(t.ty - cy));
      if (d > 3) { this.drop(t); this.tiles.delete(k); continue; }
      if (t.group && t.lod !== d) { t.lod = d; for (const o of [t.cars, t.lamps]) if (o) o.visible = d <= 1; t.gm.material.uniforms.uRib.value = d <= 1 ? 1 : 0; }
      if (t.group) for (const P of t.parts) this.detail(P, Math.hypot(Math.max(t.x + P.x0 - x, 0, x - t.x - P.x1), Math.max(t.z + P.z0 - z, 0, z - t.z - P.z1)), d);
    }
    if (this.queue.length) {
      this.queue = this.queue.filter((t) => !t.dead);
      this.queue.sort((a, b) => this.dist(a, x, z) - this.dist(b, x, z));
      for (const w of this.workers) if (!w.busy && this.queue.length) this.send(w, this.queue.shift());
    }
    const t = this.ready.shift(); if (t && !t.dead) this.install(t);
  }
  /** Picks how much of one block to draw. `D` is the distance to its edge; this.q shrinks every range on slower devices. */
  detail(P, D, ring) {
    const k = D / this.q, n = P.n, c = k < 800 ? n[3] : k < 1500 ? Math.max(n[1], Math.min(n[2], 24000)) : k < 2300 ? Math.max(n[1], Math.min(n[2], 6000)) : Math.max(n[0], Math.min(n[2], 1500));
    if (P.b && P.c !== c) { P.c = c; P.b.geometry.setDrawRange(P.i0, c); } if (P.trees) P.trees.visible = k < 1500; if (P.roads) P.roads.visible = ring <= 1;
    if (P.carN) { P.carHi.visible = k < 110; P.carLo.visible = k >= 110 && k < 520; P.carSh.visible = k < 300; }
  }
  dist(t, x, z) { return Math.hypot((t.tx + 0.5 - this.frame.ox) * this.S - x, (t.ty + 0.5 - this.frame.oy) * this.S - z); }
  send(w, t) {
    w.busy = true; t.state = 1; const id = ++this.id; this.cb.set(id, { t, gen: this.gen });
    w.postMessage({ id, tx: t.tx, ty: t.ty, mpt: this.S, tex: this.tex, pitch: PITCH[this.city.id] ?? 0.45, tank: TANK[this.city.id] || 0, ...(t.force || this.source(t.tx, t.ty)) });
  }
  done(w, m) {
    w.busy = false; const c = this.cb.get(m.id); this.cb.delete(m.id); if (!c || c.gen !== this.gen || c.t.dead) { if (m.bmp) m.bmp.close(); return; }
    if (!m.ok) { if (c.t.tries++ < 2) this.queue.push(c.t); else { this.errors++; this.lastErr = m.err; c.t.force = { kind: 'empty' }; if (c.t.tries < 5) this.queue.push(c.t); } return; }
    c.t.d = m; this.ready.push(c.t);
  }
  install(t) {
    const d = t.d, S = this.S, g = new THREE.Group(); g.position.set((t.tx - this.frame.ox) * S, 0, (t.ty - this.frame.oy) * S); t.x = g.position.x; t.z = g.position.z;
    const sphere = new THREE.Sphere(new THREE.Vector3(S / 2, 100, S / 2), S * 0.75 + 400);
    // ground
    const gg = new THREE.PlaneGeometry(S, S, HG - 1, HG - 1); gg.rotateX(-Math.PI / 2); gg.translate(S / 2, 0, S / 2);
    const p = gg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, d.hg[i]); gg.computeVertexNormals(); gg.boundingSphere = sphere;
    const tx = new THREE.Texture(d.bmp); tx.flipY = false; tx.colorSpace = THREE.NoColorSpace; tx.anisotropy = 4; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.needsUpdate = true;
    const bmp = d.bmp; tx.onUpdate = () => { tx.onUpdate = null; bmp.close(); }; d.bmp = null;
    const gm = new THREE.Mesh(gg, groundMat(tx, S)); gm.userData.own = true; gm.renderOrder = -1; g.add(gm); t.gm = gm; t.sg = new THREE.Group(); t.sg.position.copy(g.position); const sh = (o) => { o.frustumCulled = false; t.sg.add(o); return o; }; sh(new THREE.Mesh(gg, DEPTH.plain));
    const share = (o, a) => { for (const [k, v] of Object.entries(a)) o.setAttribute(k, v); return o; }, once = (...l) => { for (const a of l) a.onUpload(function () { this.array = null; }); }, box = (x0, x1, y0, y1, z0, z1) => new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2);
    const bl = d.idx.length ? { aPos: new THREE.BufferAttribute(d.pos, 4), aAux: new THREE.BufferAttribute(d.aux, 4), aHt: new THREE.BufferAttribute(d.ht, 2) } : null, bi = bl && new THREE.BufferAttribute(d.idx, 1); if (bl) { once(...Object.values(bl), bi); t.verts = d.pos.length / 4; }
    const rb = d.ri.length ? new THREE.InterleavedBuffer(d.rv, 7) : null, ra = rb && { position: new THREE.InterleavedBufferAttribute(rb, 3, 0), aR: new THREE.InterleavedBufferAttribute(rb, 4, 3) }, rx = rb && new THREE.BufferAttribute(d.ri, 1); if (rb) once(rb, rx);
    const M4 = new THREE.Matrix4(), B = S / 4; let hmin = 1e9, hmax = -1e9; for (const h of d.hg) { hmin = Math.min(hmin, h); hmax = Math.max(hmax, h); } t.parts = []; let tr = 0, cr = 0; const sum = (l) => l.reduce((a, b) => a + b, 0) * 6, rr = [0, sum(d.roadN[0]), sum(d.roadN[0]) + sum(d.roadN[1])]; t.y0 = hmin; t.y1 = hmax;
    for (let q = 0; q < 16; q++) {
      const [i0, a, b, c, e, x0, x1, z0, z1, y0, y1] = d.parts.slice(q * 11, q * 11 + 11), gx = (q & 3) * B, gz = (q >> 2) * B, P = { i0, n: [a, b, c, e], c: -1, x0: gx, x1: gx + B, z0: gz, z1: gz + B, y0: hmin, y1: hmax + 14 }; t.parts.push(P);
      if (e) { P.x0 = Math.min(gx, x0); P.x1 = Math.max(gx + B, x1); P.z0 = Math.min(gz, z0); P.z1 = Math.max(gz + B, z1); P.y0 = Math.min(P.y0, y0); P.y1 = Math.max(P.y1, y1); const bg = share(new THREE.BufferGeometry(), bl); bg.setIndex(bi); bg.boundingSphere = box(x0, x1, y0, y1, z0, z1); P.b = new THREE.Mesh(bg, this.bMat); P.b.renderOrder = -2; g.add(P.b); P.bs = sh(new THREE.Mesh(bg, DEPTH.building)); }
      const nt = this.trees ? d.trN[q] : 0;
      if (nt) { const im = new THREE.InstancedMesh(this.tGeo, this.tMat, nt); for (let i = 0; i < nt; i++) { const o = (tr + i) * 4, k = d.trees[o + 3]; M4.makeScale(k, k * 1.15, k); M4.setPosition(d.trees[o], d.trees[o + 1], d.trees[o + 2]); im.setMatrixAt(i, M4); } im.boundingSphere = box(gx - 6, gx + B + 6, hmin, hmax + 14, gz - 6, gz + B + 6); g.add(im); P.trees = im; P.trS = sh(new THREE.InstancedMesh(this.blob, DEPTH.tree, 1)); P.trS.instanceMatrix = im.instanceMatrix; P.trS.count = nt; } tr += d.trN[q];
// Roads are paint on the ground: kerbs, then side streets, then big roads, always in that order, never competing on depth.
      P.roads = null; for (let k = 0; k < 3; k++) { const nr = d.roadN[k][q] * 6; if (!nr) continue; const rg = share(new THREE.BufferGeometry(), ra); rg.setIndex(rx); rg.setDrawRange(rr[k], nr); rg.boundingSphere = box(gx - 30, gx + B + 30, hmin, hmax + 1, gz - 30, gz + B + 30); const o = new THREE.Mesh(rg, this.rMat); o.renderOrder = -0.9 + k * 0.3 + (q + 16 * ((t.tx & 1) + 2 * (t.ty & 1))) * 0.003; if (!P.roads) { P.roads = new THREE.Group(); g.add(P.roads); } P.roads.add(o); rr[k] += nr; }
      const nc = d.carN[q]; P.carN = nc; if (nc) { const ib = new THREE.InstancedInterleavedBuffer(d.cars.slice(cr * 8, (cr + nc) * 8), 8), at = { aA: new THREE.InterleavedBufferAttribute(ib, 4, 0), aB: new THREE.InterleavedBufferAttribute(ib, 4, 4) }, bs = box(gx - 90, gx + B + 90, hmin, hmax + 3, gz - 90, gz + B + 90); const mk = (src, mt, ro) => { const mg = share(new THREE.InstancedBufferGeometry(), { ...at, ...Object.fromEntries(Object.keys(src.attributes).map((k) => [k, src.attributes[k].clone()])) }); mg.instanceCount = nc; mg.boundingSphere = bs; const o = new THREE.Mesh(mg, mt); o.renderOrder = ro; o.visible = false; g.add(o); return o; }; P.carHi = mk(this.cGeo, this.cmMat, 0); P.carLo = mk(this.cLow, this.cmMat, 0); P.carSh = mk(this.cSh, this.csMat, 2); } cr += nc;
    }
    t.sg.updateMatrixWorld(true);
    if (d.lamps.length) { const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(d.lamps, 3)); lg.boundingSphere = sphere; t.lamps = new THREE.Points(lg, this.lMat); t.lamps.renderOrder = 3; g.add(t.lamps); }
    if (d.cars.length) {
      const cg = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(d.cars, 8);
      cg.setAttribute('aA', new THREE.InterleavedBufferAttribute(ib, 4, 0));
      cg.setAttribute('aB', new THREE.InterleavedBufferAttribute(ib, 4, 4)); cg.setDrawRange(0, d.cars.length / 8); cg.boundingSphere = sphere;
      t.cars = new THREE.Points(cg, this.cMat); t.cars.renderOrder = 3; g.add(t.cars);
    }
    t.group = g; t.lod = -1; t.state = 2; d.pos = d.aux = d.ht = d.idx = d.trees = d.cars = d.rv = d.ri = d.lamps = d.parts = null; this.group.add(g); this.ver++;
  }
  /** 0..1, how much of the area right around a point is loaded. */
  readiness(x, z) { const [cx, cy] = this.tileOf(x, z); let n = 0; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const t = this.tiles.get(cx + dx + '/' + (cy + dy)); if (t && t.state === 2) n++; } return n / 9; }
  at(x, z) { const [a, b] = this.tileOf(x, z), t = this.tiles.get(a + '/' + b); return t && t.state === 2 ? t : null; }
  ground(x, z) {
    const t = this.at(x, z); if (!t) return 0; const hc = this.S / (HG - 1), u = Math.min(Math.max((x - t.x) / hc, 0), HG - 1.001), v = Math.min(Math.max((z - t.z) / hc, 0), HG - 1.001), a = u | 0, b = v | 0, f = u - a, g = v - b, o = b * HG + a, h = t.d.hg;
    return (h[o] * (1 - f) + h[o + 1] * f) * (1 - g) + (h[o + HG] * (1 - f) + h[o + HG + 1] * f) * g;
  }
  mask(x, z) { const t = this.at(x, z); if (!t) return 1; const i = Math.min(255, Math.max(0, ((x - t.x) / this.S) * 256 | 0)), j = Math.min(255, Math.max(0, ((z - t.z) / this.S) * 256 | 0)); return t.d.mask[j * 256 + i]; }
  isWater(x, z) { return (this.mask(x, z) & 5) === 1; }
  /** Visits every building whose grid cell touches the circle. fn(d, i, lx, lz) */
  near(x, z, R, fn) {
    const S = this.S, cs = S / CN, [a0, b0] = this.tileOf(x - R, z - R), [a1, b1] = this.tileOf(x + R, z + R);
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) {
      const t = this.tiles.get(a + '/' + b); if (!t || t.state !== 2 || !t.d.info.length) continue; const d = t.d, lx = x - t.x, lz = z - t.z, st = ++d.stamp || (d.stamp = 1); d.seen ||= new Uint32Array(d.info.length / 3);
      const i0 = Math.max(0, ((lx - R) / cs) | 0), i1 = Math.min(CN - 1, ((lx + R) / cs) | 0), j0 = Math.max(0, ((lz - R) / cs) | 0), j1 = Math.min(CN - 1, ((lz + R) / cs) | 0);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let q = d.cellStart[j * CN + i], e = d.cellStart[j * CN + i + 1]; q < e; q++) { const id = d.cellItems[q]; if (d.seen[id] === st) continue; d.seen[id] = st; fn(d, id, lx, lz, t); }
    }
  }
  /** Nearest wall at this height, plus the roof (or ground) directly below. */
  probe(x, y, z, R, out = {}) {
    let best = R, nx = 0, nz = 0, inside = null, roof = this.ground(x, z), wallTop = 0;
    this.near(x, z, R, (d, i, lx, lz) => {
      const base = d.info[i * 3], top = d.info[i * 3 + 1], p = d.pts; let q = d.start[i], e = d.start[i + 1], inn = false, bd = 1e9, bx = 0, bz = 0;
      for (let a = e - 1; q < e; a = q++) {
        const ax = p[a * 2], az = p[a * 2 + 1], cx = p[q * 2], cz = p[q * 2 + 1], ex = cx - ax, ez = cz - az;
        if (az > lz !== cz > lz && lx < (ex * (lz - az)) / ez + ax) inn = !inn;
        const s = Math.max(0, Math.min(1, ((lx - ax) * ex + (lz - az) * ez) / (ex * ex + ez * ez || 1))), dx = lx - ax - ex * s, dz = lz - az - ez * s, dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; bx = dx; bz = dz; }
      }
      bd = Math.sqrt(bd); if (inn && top <= y + 0.5) roof = Math.max(roof, top);
      if (y > top || y < base) return;
      if (inn) { if (!inside || top > inside.top) { const l = bd || 1; inside = { top, base, depth: bd, nx: -bx / l, nz: -bz / l }; } }
      else if (bd < best) { best = bd; const l = bd || 1; nx = bx / l; nz = bz / l; wallTop = top; }
    });
    out.wall = best; out.nx = nx; out.nz = nz; out.inside = inside; out.roof = roof; out.wallTop = wallTop; return out;
  }
  /** Highest solid thing at a point. */
  top(x, z, pad = 0) {
    let h = this.ground(x, z);
    this.near(x, z, pad + 0.1, (d, i, lx, lz) => {
      const top = d.info[i * 3 + 1]; if (top <= h) return; const p = d.pts; let inn = false, bd = 1e9;
      for (let e = d.start[i + 1], q = d.start[i], a = e - 1; q < e; a = q++) {
        const ax = p[a * 2], az = p[a * 2 + 1], cx = p[q * 2], cz = p[q * 2 + 1], ex = cx - ax, ez = cz - az; if (az > lz !== cz > lz && lx < (ex * (lz - az)) / ez + ax) inn = !inn;
        if (pad) { const s = Math.max(0, Math.min(1, ((lx - ax) * ex + (lz - az) * ez) / (ex * ex + ez * ez || 1))); bd = Math.min(bd, Math.hypot(lx - ax - ex * s, lz - az - ez * s)); }
      }
      if (inn || bd < pad) h = top;
    });
    return h;
  }
  /** Tall buildings near a point: [{x,z,top,r}] tallest first. */
  towers(x, z, R, minH = 60, max = 12) {
    const o = [];
    this.near(x, z, R, (d, i, lx, lz, t) => {
      const h = d.info[i * 3 + 1]; if (h - this.ground(x, z) < minH) return; let cx = 0, cz = 0, n = 0; for (let q = d.start[i]; q < d.start[i + 1]; q++) { cx += d.pts[q * 2]; cz += d.pts[q * 2 + 1]; n++; } cx /= n; cz /= n;
      let r = 0; for (let q = d.start[i]; q < d.start[i + 1]; q++) r = Math.max(r, Math.hypot(d.pts[q * 2] - cx, d.pts[q * 2 + 1] - cz)); if (Math.hypot(cx - lx, cz - lz) < R && r < 70) o.push({ x: cx + t.x, z: cz + t.z, top: h, r });
    });
    return o.sort((a, b) => b.top - a.top).slice(0, max);
  }
  /** Walks real streets from near a point along a heading. Returns [[x,z],...] about `len` metres long, or null. */
  street(x, z, hx, hz, len, rnd = Math.random) {
    let best = null, bs = 1e9; const scan = (px, pz, dx, dz, R, used) => {
      best = null; bs = 1e9; const [a0, b0] = this.tileOf(px - R, pz - R), [a1, b1] = this.tileOf(px + R, pz + R);
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) {
        const t = this.tiles.get(a + '/' + b); if (!t || t.state !== 2) continue; const d = t.d;
        for (let r = 0; r < d.rc.length; r++) {
          const s = d.ro[r], e = d.ro[r + 1]; if (used.has(t.k + r)) continue;
          for (const dir of [1, -1]) for (let i = dir > 0 ? s : e - 1; dir > 0 ? i < e - 1 : i > s; i += used.size ? dir * 1e9 : dir) {
            const X = d.rp[i * 2] + t.x, Zz = d.rp[i * 2 + 1] + t.z, dd = Math.hypot(X - px, Zz - pz); if (dd > R) continue;
            const j = i + dir, vx = d.rp[j * 2] + t.x - X, vz = d.rp[j * 2 + 1] + t.z - Zz, l = Math.hypot(vx, vz) || 1, cos = (vx * dx + vz * dz) / l; if (cos < 0.3) continue;
            const sc = dd / R + (1 - cos) * 1.6 + d.rc[r] * 0.18 + rnd() * 0.35; if (sc < bs) { bs = sc; best = { t, d, r, i, dir, s, e }; }
          }
        }
      } return best;
    };
    const used = new Set(), out = []; let L = 0, px = x, pz = z, c = scan(x, z, hx, hz, 220, used);
    while (c && L < len) {
      used.add(c.t.k + c.r);
      for (let i = c.i; i >= c.s && i < c.e && L < len; i += c.dir) { const X = c.d.rp[i * 2] + c.t.x, Zz = c.d.rp[i * 2 + 1] + c.t.z, l = out.length ? Math.hypot(X - px, Zz - pz) : 0; if (out.length && l < 2) continue; if (l) { hx = (X - px) / l; hz = (Zz - pz) / l; } L += l; out.push([X, Zz]); px = X; pz = Zz; }
      c = scan(px, pz, hx, hz, 28, used);
    }
    return L > len * 0.55 ? out : null;
  }
  latLon(x, z) { return this.frame.toLatLon(x, z); }
}
export { tToLat, tToLon };
