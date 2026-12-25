import * as THREE from 'three';
import { Frame, HG, tToLat, tToLon } from './geo.js';
import { U, buildingMat, groundMat, treeMat, carMat, carMeshMat, roadMat, lampMat } from './shaders.js';
import { DEPTH } from './gfx.js';
import { treeGeo, blobGeo, carGeo, leafTexture } from './props.js';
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
    this.ver = 0; this.bMat = buildingMat(); this.tMat = treeMat(leafTexture()); this.cMat = carMat(); this.cmMat = carMeshMat(); this.rMat = roadMat(); this.lMat = lampMat(); this.tGeo = treeGeo(); this.blob = blobGeo(); this.cGeo = carGeo(); this.trees = opts.trees !== false; this.errors = 0;
    this.workers = [0, 1].map(() => { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.busy = false; w.onmessage = (e) => this.done(w, e.data); w.onerror = () => { this.errors++; w.busy = false; }; return w; });
  }
  open(city) {
    this.close(); this.city = city; this.frame = new Frame(city.lat, city.lon); this.S = this.frame.mpt;
    U.uFar.value = Math.min(3700, this.S * 2);
  }
  close() { this.gen++; this.queue.length = 0; this.ready.length = 0; for (const t of this.tiles.values()) this.drop(t); this.tiles.clear(); }
  drop(t) {
    t.dead = true; if (!t.group) return; this.group.remove(t.group); t.trS?.dispose(); t.sg = null;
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
      if (t.group && t.lod !== d) {
        t.lod = d; t.range = d <= 1 ? Infinity : d === 2 ? Math.max(t.d.lodI2, Math.min(t.d.lodU, 120000)) : t.d.lodI; if (t.b) t.b.geometry.setDrawRange(0, t.range);
        for (const o of [t.trees, t.cars, t.roads, t.lamps]) if (o) o.visible = d <= 1; if (t.carM) t.carM.visible = d <= 1; t.gm.material.uniforms.uRib.value = d <= 1 && t.roads ? 1 : 0;
      }
    }
    if (this.queue.length) {
      this.queue = this.queue.filter((t) => !t.dead);
      this.queue.sort((a, b) => this.dist(a, x, z) - this.dist(b, x, z));
      for (const w of this.workers) if (!w.busy && this.queue.length) this.send(w, this.queue.shift());
    }
    const t = this.ready.shift(); if (t && !t.dead) this.install(t);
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
    const gm = new THREE.Mesh(gg, groundMat(tx, S)); gm.userData.own = true; g.add(gm); t.gm = gm; t.sg = new THREE.Group(); t.sg.position.copy(g.position); const sh = (o) => { o.frustumCulled = false; t.sg.add(o); return o; }; sh(new THREE.Mesh(gg, DEPTH.plain));
    if (d.idx.length) {
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('aPos', new THREE.BufferAttribute(d.pos, 4)); bg.setAttribute('aAux', new THREE.BufferAttribute(d.aux, 4)); bg.setAttribute('aHt', new THREE.BufferAttribute(d.ht, 2)); bg.setIndex(new THREE.BufferAttribute(d.idx, 1));
      for (const a of [bg.attributes.aPos, bg.attributes.aAux, bg.attributes.aHt, bg.index]) a.onUpload(function () { this.array = null; });
      bg.boundingSphere = sphere; t.b = new THREE.Mesh(bg, this.bMat); t.b.matrixAutoUpdate = false; g.add(t.b); sh(new THREE.Mesh(bg, DEPTH.building)); t.verts = d.pos.length / 4;
    }
    if (this.trees && d.trees.length) {
      const n = d.trees.length / 4, im = new THREE.InstancedMesh(this.tGeo, this.tMat, n), m = new THREE.Matrix4();
      for (let i = 0; i < n; i++) { const s = d.trees[i * 4 + 3]; m.makeScale(s, s * 1.15, s); m.setPosition(d.trees[i * 4], d.trees[i * 4 + 1], d.trees[i * 4 + 2]); im.setMatrixAt(i, m); }
      im.boundingSphere = sphere; g.add(im); t.trees = im; t.trS = sh(new THREE.InstancedMesh(this.blob, DEPTH.tree, 1)); t.trS.instanceMatrix = im.instanceMatrix; t.trS.count = n;
    }
    if (d.ri.length) {
      const rg = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(d.rv, 7); rg.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0)); rg.setAttribute('aR', new THREE.InterleavedBufferAttribute(ib, 4, 3)); rg.setIndex(new THREE.BufferAttribute(d.ri, 1)); ib.onUpload(function () { this.array = null; }); rg.index.onUpload(function () { this.array = null; }); rg.boundingSphere = sphere; t.roads = new THREE.Mesh(rg, this.rMat); t.roads.renderOrder = 1; g.add(t.roads);
    }
    if (d.lamps.length) { const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(d.lamps, 3)); lg.boundingSphere = sphere; t.lamps = new THREE.Points(lg, this.lMat); t.lamps.renderOrder = 3; g.add(t.lamps); }
    if (d.cars.length) {
      const mg = new THREE.InstancedBufferGeometry(), mb = new THREE.InstancedInterleavedBuffer(d.cars, 8); for (const q of ['position', 'normal', 'aP']) mg.setAttribute(q, this.cGeo.attributes[q].clone()); mg.setAttribute('aA', new THREE.InterleavedBufferAttribute(mb, 4, 0)); mg.setAttribute('aB', new THREE.InterleavedBufferAttribute(mb, 4, 4)); mg.instanceCount = d.cars.length / 8; mg.boundingSphere = sphere; t.carM = new THREE.Mesh(mg, this.cmMat); g.add(t.carM);
      const cg = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(d.cars, 8);
      cg.setAttribute('aA', new THREE.InterleavedBufferAttribute(ib, 4, 0));
      cg.setAttribute('aB', new THREE.InterleavedBufferAttribute(ib, 4, 4)); cg.setDrawRange(0, d.cars.length / 8); cg.boundingSphere = sphere;
      t.cars = new THREE.Points(cg, this.cMat); t.cars.renderOrder = 3; g.add(t.cars);
    }
    t.group = g; t.lod = -1; t.range = Infinity; t.state = 2; d.pos = d.aux = d.ht = d.idx = d.trees = d.cars = d.rv = d.ri = d.lamps = null; this.group.add(g); this.ver++;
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
