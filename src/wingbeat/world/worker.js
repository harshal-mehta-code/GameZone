import earcut from 'earcut';
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import { EXT, HG } from './geo.js';

const Q = 10; // position quantisation: 0.1 m
self.onmessage = async (e) => {
  const m = e.data;
  try {
    const t = await load(m);
    const out = build(t, m);
    self.postMessage({ id: m.id, ok: true, ...out.data }, out.transfer);
  } catch (err) {
    self.postMessage({ id: m.id, ok: false, err: String((err && err.stack) || err) });
  }
};

async function load(m) {
  if (m.kind === 'baked') {
    const r = await fetch(m.url);
    if (!r.ok) throw new Error('tile ' + r.status);
    let buf = await r.arrayBuffer();
    const h = new Uint8Array(buf, 0, 2);
    if (h[0] === 0x1f && h[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return decodeBaked(new Uint8Array(buf));
  }
  if (m.kind === 'live') {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
    try {
      const [r, hs] = await Promise.all([fetch(m.url, { signal: ctl.signal }), loadHeights(m).catch(() => null)]);
      if (!r.ok && r.status !== 204 && r.status !== 404) throw new Error('live ' + r.status);
      const t = r.ok && r.status !== 204 ? decodeLive(new Uint8Array(await r.arrayBuffer()), m) : empty();
      if (hs) t.hg = hs;
      return t;
    } finally { clearTimeout(to); }
  }
  return empty();
}
const empty = () => ({ b: [], water: [[[0, 0, EXT, 0, EXT, EXT, 0, EXT]]], green: [], roads: [], hg: new Float32Array(HG * HG), blank: true });

/** Same terrain recipe as tools/bake.py so live and baked tiles agree at their seams. */
async function loadHeights(m) {
  const dz = 2, S = 2 ** dz, step = 1 / (HG - 1), P = HG + 2, imgs = new Map();
  const at = (i, o) => ((o + i * step) / S) * 256 - 0.5;
  const need = new Set();
  for (const i of [-1, HG]) for (const j of [-1, HG]) for (const a of [0, 1]) for (const b of [0, 1])
    need.add(Math.floor((Math.floor(at(i, m.tx)) + a) / 256) + '/' + Math.floor((Math.floor(at(j, m.ty)) + b) / 256));
  await Promise.all([...need].map(async (k) => {
    const r = await fetch(m.elev + '/' + (14 - dz) + '/' + k + '.png');
    if (!r.ok) throw new Error('elev');
    const bmp = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const c = new OffscreenCanvas(256, 256).getContext('2d', { willReadFrequently: true });
    c.drawImage(bmp, 0, 0); imgs.set(k, c.getImageData(0, 0, 256, 256).data);
  }));
  const px = (X, Y) => {
    const d = imgs.get(Math.floor(X / 256) + '/' + Math.floor(Y / 256)), o = ((Y & 255) * 256 + (X & 255)) * 4;
    return d[o] * 256 + d[o + 1] + d[o + 2] / 256 - 32768;
  };
  const H = new Float32Array(P * P);
  for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) {
    const X = at(i - 1, m.tx), Y = at(j - 1, m.ty), a = Math.floor(X), b = Math.floor(Y), u = X - a, v = Y - b;
    H[j * P + i] = Math.max(0, (px(a, b) * (1 - u) + px(a + 1, b) * u) * (1 - v) + (px(a, b + 1) * (1 - u) + px(a + 1, b + 1) * u) * v);
  }
  const out = new Float32Array(HG * HG), K = [1, 2, 1];
  for (let j = 0; j < HG; j++) for (let i = 0; i < HG; i++) {
    let s = 0;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += K[a] * K[b] * H[(j + a) * P + i + b];
    out[j * HG + i] = s / 16;
  }
  return out;
}

function decodeBaked(d) {
  let p = 0;
  const u = () => { let r = 0, s = 1, c; do { c = d[p++]; r += (c & 127) * s; s *= 128; } while (c & 128); return r; };
  const i = () => { const v = u(); return v % 2 ? -(v + 1) / 2 : v / 2; };
  let cx = 0, cy = 0;
  const ring = () => { const n = u(), r = new Array(n * 2); for (let k = 0; k < n; k++) { cx += i(); cy += i(); r[k * 2] = cx; r[k * 2 + 1] = cy; } return r; };
  const b = [], polys = () => { const n = u(), o = []; for (let k = 0; k < n; k++) { const m = u(), rs = []; for (let j = 0; j < m; j++) rs.push(ring()); o.push(rs); } return o; };
  for (let n = u(); n--;) { const h = u() / 4, mh = u() / 4; b.push({ h, mh, r: ring() }); }
  const water = polys(), green = polys(), roads = [];
  for (let n = u(); n--;) { const c = u(); roads.push({ c, l: ring() }); }
  const hg = new Float32Array(HG * HG); let q = 0;
  for (let k = 0; k < hg.length; k++) { q += i(); hg[k] = q / 10; }
  return { b, water, green, roads, hg };
}

const flat = (r, s) => { const o = []; const n = r.length - 1; for (let k = 0; k < n; k++) o.push(r[k].x * s, r[k].y * s); return o; };
const area2 = (r) => { let a = 0; for (let i = 0, n = r.length; i < n; i += 2) { const j = (i + 2) % n; a += r[i] * r[j + 1] - r[j] * r[i + 1]; } return a; };
function decodeLive(buf, m) {
  const vt = new VectorTile(new PbfReader(buf)), b = [], water = [], green = [], roads = [];
  const each = (name, fn) => { const l = vt.layers[name]; if (l) for (let k = 0; k < l.length; k++) { const f = l.feature(k); fn(f, EXT / l.extent); } };
  const groups = (f, s) => { const out = []; for (const r0 of f.loadGeometry()) { const r = flat(r0, s); if (r.length < 6) continue; if (area2(r) > 0 || !out.length) out.push([r]); else out[out.length - 1].push(r); } return out; };
  const k = m.mpt / EXT;
  each('building', (f, s) => {
    if (f.properties.hide_3d) return;
    for (const g of groups(f, s)) {
      const r = simplify(g[0], 1.2 / k); if (r.length < 6) continue;
      let x = 0, y = 0; for (let q = 0; q < r.length; q += 2) { x += r[q]; y += r[q + 1]; } x /= r.length / 2; y /= r.length / 2;
      if (x < 0 || y < 0 || x >= EXT || y >= EXT) continue;
      if ((Math.abs(area2(r)) / 2) * k * k < 14) continue;
      const mh = +f.properties.render_min_height || 0; let h = +f.properties.render_height || 0;
      if (h <= 5.01) h = 6 + ((x * 7 + y * 13) % 9);
      b.push({ h: Math.max(h, mh + 1), mh, r });
    }
  });
  each('water', (f, s) => { if (f.type === 3) water.push(...groups(f, s)); });
  each('landcover', (f, s) => { if (f.type === 3 && /grass|wood|farmland|wetland/.test(f.properties.class)) green.push(...groups(f, s)); });
  each('park', (f, s) => { if (f.type === 3) green.push(...groups(f, s)); });
  const cls = { motorway: 0, trunk: 0, primary: 0, secondary: 1, tertiary: 1, minor: 2 };
  each('transportation', (f, s) => {
    const c = f.properties.ramp ? Math.max(1, cls[f.properties.class]) : cls[f.properties.class]; if (!(c >= 0) || f.type !== 2 || f.properties.brunnel === 'tunnel') return;
    for (const l of f.loadGeometry()) { const o = []; for (const q of l) o.push(q.x * s, q.y * s); if (o.length >= 4) roads.push({ c, l: o }); }
  });
  return { b, water, green, roads, hg: new Float32Array(HG * HG) };
}
/** Drops near-collinear vertices. */
function simplify(r, tol) {
  const n = r.length / 2, o = [];
  for (let i = 0; i < n; i++) {
    const a = o.length ? [o[o.length - 2], o[o.length - 1]] : [r[((i - 1 + n) % n) * 2], r[((i - 1 + n) % n) * 2 + 1]];
    const x = r[i * 2], y = r[i * 2 + 1], cx = r[((i + 1) % n) * 2], cy = r[((i + 1) % n) * 2 + 1];
    const dx = cx - a[0], dy = cy - a[1], L = Math.hypot(dx, dy) || 1;
    if (Math.abs((x - a[0]) * dy - (y - a[1]) * dx) / L > tol * 0.6) o.push(x, y);
  }
  return o;
}

const hash = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
/** Hipped roof for a roughly rectangular footprint: corners starting on a long side, plus the ridge line. */
function roof(L) {
  const p = [0, 1, 2, 3].map((q) => [L[q * 2], L[q * 2 + 1]]), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), e = [d(p[0], p[1]), d(p[1], p[2]), d(p[2], p[3]), d(p[3], p[0])];
  if (Math.min(...e) < 4 || Math.abs(e[0] - e[2]) > 0.3 * e[0] || Math.abs(e[1] - e[3]) > 0.3 * e[1]) return null;
  const c = e[0] >= e[1] ? p : [p[1], p[2], p[3], p[0]], lo = Math.max(e[0], e[1]), sh = Math.min(e[0], e[1]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], a = mid(c[0], c[3]), b = mid(c[1], c[2]), f = Math.min(0.42, (sh * 0.32) / lo), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return { c, ridge: [at(f), at(1 - f)], rise: Math.min(4.2, sh * 0.34) };
}

function build(t, m) {
  const S = m.mpt, k = S / EXT, cellN = 32, cs = S / cellN, hg = t.hg, hc = S / (HG - 1);
  const ground = (x, z) => {
    const u = Math.min(Math.max(x / hc, 0), HG - 1.001), v = Math.min(Math.max(z / hc, 0), HG - 1.001), a = u | 0, b = v | 0, f = u - a, g = v - b, o = b * HG + a;
    return (hg[o] * (1 - f) + hg[o + 1] * f) * (1 - g) + (hg[o + HG] * (1 - f) + hg[o + HG + 1] * f) * g;
  };
  // tallest first, so far tiles can draw just the start of the index buffer
  const bs = t.b.map((b) => ({ ...b, a: Math.abs(area2(b.r)) / 2 * k * k })).sort((p, q) => (q.h + Math.sqrt(q.a) * 0.15) - (p.h + Math.sqrt(p.a) * 0.15));
  let nv = 0, ni = 0;
  let units = 0; const maxU = 2600;
  for (const b of bs) {
    const n = b.r.length / 2; b.pitch = n === 4 && b.h < 17 && b.a < 520 && b.mh < 1 && hash(b.r[0] + b.r[1] * 3) < (m.pitch ?? 0.4); b.units = !b.pitch && b.h > 10 && b.a > 130 && units < maxU ? 1 + Math.min(4, (b.a / 380) | 0) : 0; units += b.units;
    nv += n * 4 + n * (b.mh > 4 ? 2 : 1) + 14 + b.units * 45; ni += n * 6 + (n - 2) * 3 * (b.mh > 4 ? 2 : 1) + 18 + b.units * 96;
  }
  const pos = new Int16Array(nv * 4), aux = new Int8Array(nv * 4), ht = new Uint16Array(nv * 2), idx = new Uint32Array(ni);
  const nb = bs.length, start = new Uint32Array(nb + 1), info = new Float32Array(nb * 3), pts = [];
  const cells = Array.from({ length: cellN * cellN }, () => []);
  let v = 0, ii = 0, seed = 0;
  const put = (x, y, z, u, nx, nz, sd, fl, hv, H) => {
    pos[v * 4] = x * Q; pos[v * 4 + 1] = Math.min(y * Q, 32767); pos[v * 4 + 2] = z * Q; pos[v * 4 + 3] = Math.min(u * Q, 32767);
    aux[v * 4] = nx * 127; aux[v * 4 + 1] = nz * 127; aux[v * 4 + 2] = sd; aux[v * 4 + 3] = fl; ht[v * 2] = Math.min(Math.max(hv, 0) * Q, 65535); ht[v * 2 + 1] = Math.min(H * Q, 65535); return v++;
  };
  bs.forEach((b, bi) => {
    let r = b.r; if (area2(r) < 0) { const o = []; for (let q = r.length - 2; q >= 0; q -= 2) o.push(r[q], r[q + 1]); r = o; }
    const n = r.length / 2, L = new Array(n * 2); let mn = 1e9, cx = 0, cz = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let q = 0; q < n; q++) {
      const x = r[q * 2] * k, z = r[q * 2 + 1] * k; L[q * 2] = x; L[q * 2 + 1] = z; cx += x / n; cz += z / n; mn = Math.min(mn, ground(x, z));
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    const g = ground(cx, cz), base = b.mh > 1 ? g + b.mh : mn - 1, full = g + b.h; let top = full, hip = null; if (b.pitch) { hip = roof(L); if (hip) top = full - hip.rise * 0.6; } b.L = L; b.g = g; b.seed = 0; b.mn = mn; seed = ((Math.abs(cx * 13.7 + cz * 7.3) | 0) * 31) % 127; b.seed = seed;
    b.i0 = ii; b.box = [x0, x1, z0, z1, base, full + 6]; start[bi] = pts.length / 2; info[bi * 3] = base; info[bi * 3 + 1] = full; info[bi * 3 + 2] = b.a; for (const c of L) pts.push(c);
    for (let a = Math.max(0, (x0 / cs) | 0); a <= Math.min(cellN - 1, (x1 / cs) | 0); a++) for (let c = Math.max(0, (z0 / cs) | 0); c <= Math.min(cellN - 1, (z1 / cs) | 0); c++) cells[c * cellN + a].push(bi);
    let u = 0;
    for (let q = 0; q < n; q++) {
      const w = (q + 1) % n, ax = L[q * 2], az = L[q * 2 + 1], bx = L[w * 2], bz = L[w * 2 + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1, nx = dz / len, nz = -dx / len;
      const A = put(ax, base, az, u, nx, nz, seed, 0, base - mn, b.h), B = put(bx, base, bz, u + len, nx, nz, seed, 0, base - mn, b.h);
      const C = put(bx, top, bz, u + len, nx, nz, seed, 0, top - mn, b.h), D = put(ax, top, az, u, nx, nz, seed, 0, top - mn, b.h);
      idx[ii++] = A; idx[ii++] = D; idx[ii++] = B; idx[ii++] = B; idx[ii++] = D; idx[ii++] = C; u += len;
    }
    const tri = earcut(L), cap = (y, up) => {
      const o = v; for (let q = 0; q < n; q++) put(L[q * 2], y, L[q * 2 + 1], 0, 0, 0, seed, up ? 1 : -1, y - mn, b.h);
      for (let q = 0; q < tri.length; q += 3) {
        const a = tri[q], c = tri[q + 1], d = tri[q + 2];
        const s = (L[c * 2 + 1] - L[a * 2 + 1]) * (L[d * 2] - L[a * 2]) - (L[c * 2] - L[a * 2]) * (L[d * 2 + 1] - L[a * 2 + 1]);
        idx[ii++] = o + a; if ((s > 0) === up) { idx[ii++] = o + c; idx[ii++] = o + d; } else { idx[ii++] = o + d; idx[ii++] = o + c; }
      }
    };
    b.roof = b.h > 7 && !hip ? top - 0.95 : top;
    if (hip) {
      const [A, B2, C2, D2] = hip.c, [p0, p1] = hip.ridge, y1 = top + hip.rise, H = b.h, face = (ps) => {
        const u0 = ps[1][0] - ps[0][0], u1 = ps[1][2] - ps[0][2], u2 = ps[1][1] - ps[0][1], v0 = ps[2][0] - ps[0][0], v1 = ps[2][2] - ps[0][2], v2 = ps[2][1] - ps[0][1];
        let X = u2 * v1 - u1 * v2, Y = u1 * v0 - u0 * v1, Zz = u0 * v2 - u2 * v0; const l = Math.hypot(X, Y, Zz) || 1, k2 = Y < 0 ? -1 / l : 1 / l, o = v; X *= k2; Zz *= k2;
        for (const q of ps) put(q[0], q[1], q[2], 0, X, Zz, seed, 4, q[1] - mn, H);
        for (let q = 2; q < ps.length; q++) { idx[ii++] = o; idx[ii++] = o + q - 1; idx[ii++] = o + q; }
      }, P3 = (q, y) => [q[0], y, q[1]];
      face([P3(A, top), P3(B2, top), P3(p1, y1), P3(p0, y1)]); face([P3(C2, top), P3(D2, top), P3(p0, y1), P3(p1, y1)]); face([P3(B2, top), P3(C2, top), P3(p1, y1)]); face([P3(D2, top), P3(A, top), P3(p0, y1)]);
    } else cap(b.roof, true);
    if (b.mh > 4) cap(base, false);
    b.i1 = ii; b.k = b.h > 34 || b.a > 2600 ? 0 : b.h > 16 ? 1 : 2;
  });
  start[nb] = pts.length / 2;
  // rooftop plant, stair heads and water tanks: drawn only on nearby tiles, never solid
  let us = (m.tx * 31 + m.ty * 17) >>> 0; const ur = () => { us = (us * 1664525 + 1013904223) >>> 0; return us / 4294967296; };
  for (const b of bs) if (b.units) {
    b.u0 = ii; const L = b.L, n = L.length / 2; let bl = 0, ux = 1, uz = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let q = 0; q < n; q++) { const w = (q + 1) % n, dx = L[w * 2] - L[q * 2], dz = L[w * 2 + 1] - L[q * 2 + 1], l = Math.hypot(dx, dz); if (l > bl) { bl = l; ux = dx / l; uz = dz / l; } x0 = Math.min(x0, L[q * 2]); x1 = Math.max(x1, L[q * 2]); z0 = Math.min(z0, L[q * 2 + 1]); z1 = Math.max(z1, L[q * 2 + 1]); }
    for (let c = b.units, tries = 14; c > 0 && tries--;) {
      const cx = x0 + ur() * (x1 - x0), cz = z0 + ur() * (z1 - z0), tank = b.h > 18 && ur() < (m.tank || 0), w = tank ? 1.9 : 1.3 + ur() * Math.min(4, b.a / 260), d = tank ? 1.9 : 1.1 + ur() * 2.2, need = Math.hypot(w, d) + 0.6; let inn = false, bd = 1e9;
      for (let q = 0, a = n - 1; q < n; a = q++) { const ax = L[a * 2], az = L[a * 2 + 1], ex = L[q * 2] - ax, ez = L[q * 2 + 1] - az; if (az > cz !== L[q * 2 + 1] > cz && cx < (ex * (cz - az)) / ez + ax) inn = !inn; const s = Math.max(0, Math.min(1, ((cx - ax) * ex + (cz - az) * ez) / (ex * ex + ez * ez || 1))); bd = Math.min(bd, Math.hypot(cx - ax - ex * s, cz - az - ez * s)); }
      if (!inn || bd < need) continue; c--; const y = b.roof, sd = (ur() * 126) | 0;
      if (tank) {
        const yb = y + 2.4, yt = yb + 3.6, K = 8, ring = (r, yy, fl, sl) => { const o = v; for (let q = 0; q <= K; q++) { const a = (q / K) * 6.2832, X = Math.cos(a), Zz = Math.sin(a); put(cx + X * r, yy, cz + Zz * r, q * 1.4, X * sl, Zz * sl, sd, fl, yy, b.h); } return o; }, join = (o, p) => { for (let q = 0; q < K; q++) { idx[ii++] = o + q; idx[ii++] = p + q; idx[ii++] = o + q + 1; idx[ii++] = o + q + 1; idx[ii++] = p + q; idx[ii++] = p + q + 1; } };
        const a = ring(1.9, yb, 5, 1), e = ring(1.9, yt, 5, 1); join(a, e); const f = ring(2.1, yt, 6, 0.65), g2 = ring(0.05, yt + 1.5, 6, 0.65); join(f, g2);
        for (const [lx, lz] of [[1, 1], [-1, -1]]) { const o = v; for (const [q, yy] of [[-0.12, y], [0.12, y], [0.12, yb], [-0.12, yb]]) put(cx + lx * 1.2 + q, yy, cz + lz * 1.2, 0, 0.7, 0.7, sd, 2, yy, b.h); idx[ii++] = o; idx[ii++] = o + 1; idx[ii++] = o + 2; idx[ii++] = o; idx[ii++] = o + 2; idx[ii++] = o + 3; }
      } else {
        const hh = c === 0 && b.a > 300 ? 2.6 + ur() * 1.4 : 1.1 + ur() * 1.5, yt = y + hh, P4 = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, e]) => [cx + a * ux - e * uz, cz + a * uz + e * ux]); let u = 0;
        for (let q = 0; q < 4; q++) { const A = P4[q], B2 = P4[(q + 1) % 4], dx = B2[0] - A[0], dz = B2[1] - A[1], l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l, o = put(A[0], y, A[1], u, nx, nz, sd, 2, 0, hh); put(B2[0], y, B2[1], u + l, nx, nz, sd, 2, 0, hh); put(B2[0], yt, B2[1], u + l, nx, nz, sd, 2, hh, hh); put(A[0], yt, A[1], u, nx, nz, sd, 2, hh, hh); idx[ii++] = o; idx[ii++] = o + 3; idx[ii++] = o + 1; idx[ii++] = o + 1; idx[ii++] = o + 3; idx[ii++] = o + 2; u += l; }
        const o = v; for (const q of P4) put(q[0], yt, q[1], 0, 0, 0, sd, 3, hh, hh); idx[ii++] = o; idx[ii++] = o + 1; idx[ii++] = o + 2; idx[ii++] = o; idx[ii++] = o + 2; idx[ii++] = o + 3;
      }
    }
  }
  // regroup triangles into 4 x 4 blocks so whole blocks can be skipped when out of view. Inside a block: towers, mid-rise, low-rise, rooftop plant
  const GB = 4, blockOf = (x, z) => Math.max(0, Math.min(GB - 1, ((x / S) * GB) | 0)) + GB * Math.max(0, Math.min(GB - 1, ((z / S) * GB) | 0)), blocks = Array.from({ length: GB * GB }, () => [[], [], []]);
  bs.forEach((b, i) => { b.u1 = i; blocks[blockOf((b.box[0] + b.box[1]) / 2, (b.box[2] + b.box[3]) / 2)][b.k].push(b); });
  const withU = bs.filter((b) => b.u0 !== undefined); withU.forEach((b, i) => (b.uEnd = i + 1 < withU.length ? withU[i + 1].u0 : ii));
  const idx2 = new Uint32Array(ii), parts = []; let w2 = 0; const copy = (a, b) => { idx2.set(idx.subarray(a, b), w2); w2 += b - a; };
  for (const g3 of blocks) { const i0 = w2, n = [], x = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (const l of g3) { for (const b of l) { copy(b.i0, b.i1); for (let q = 0; q < 6; q += 2) { x[q] = Math.min(x[q], b.box[q]); x[q + 1] = Math.max(x[q + 1], b.box[q + 1]); } } n.push(w2 - i0); } for (const l of g3) for (const b of l) if (b.uEnd) copy(b.u0, b.uEnd); n.push(w2 - i0); parts.push(i0, ...n, ...x); }
  const cellStart = new Uint32Array(cellN * cellN + 1); let tot = 0; cells.forEach((c, i) => { cellStart[i] = tot; tot += c.length; }); cellStart[cellN * cellN] = tot;
  const cellItems = new Uint32Array(tot); tot = 0; for (const c of cells) for (const q of c) cellItems[tot++] = q;

  // ground mask: R water, G green, B road
  const M = m.tex, cv = new OffscreenCanvas(M, M), g = cv.getContext('2d'), s = M / EXT;
  g.fillStyle = '#000'; g.fillRect(0, 0, M, M);
  const fill = (ps, col) => { g.fillStyle = col; for (const p of ps) { g.beginPath(); for (const r of p) { for (let q = 0; q < r.length; q += 2) q ? g.lineTo(r[q] * s, r[q + 1] * s) : g.moveTo(r[0] * s, r[1] * s); g.closePath(); } g.fill('evenodd'); } };
  fill(t.green, '#0f0'); fill(t.water, '#f00');
  g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
  for (const c of [2, 1, 0]) { g.strokeStyle = ['#0000ff', '#0000b0', '#000070'][c]; g.lineWidth = ([17, 12, 7][c] / k) * s; g.beginPath(); for (const r of t.roads) if (r.c === c) for (let q = 0; q < r.l.length; q += 2) q ? g.lineTo(r.l[q] * s, r.l[q + 1] * s) : g.moveTo(r.l[0] * s, r.l[1] * s); g.stroke(); }
  const sm = new OffscreenCanvas(256, 256).getContext('2d', { willReadFrequently: true }); sm.drawImage(cv, 0, 0, 256, 256);
  const px = sm.getImageData(0, 0, 256, 256).data, mask = new Uint8Array(65536); let wet = 0;
  for (let q = 0; q < 65536; q++) { const w = px[q * 4] > 120, gr = px[q * 4 + 1] > 120, rd = px[q * 4 + 2] > 50; mask[q] = (w ? 1 : 0) | (gr ? 2 : 0) | (rd ? 4 : 0); wet += w; }
  const bmp = cv.transferToImageBitmap();

  // trees
  let rs = (m.tx * 7919 + m.ty * 104729) >>> 0; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
  const trees = []; for (let q = 0; q < 5200 && trees.length < 1300 * 4; q++) { const a = rnd(), b = rnd(); const c = mask[((b * 256) | 0) * 256 + ((a * 256) | 0)]; if (c === 2) { const x = a * S, z = b * S; trees.push(x, ground(x, z), z, 4 + rnd() * 6); } }
  // roads in metres for trails, plus moving traffic segments
  const rp = [], ro = [0], rc = [], cars = [], RV = [], RI = [], lamps = [];
  // height of the drawn terrain triangles, so asphalt sits on them exactly
  const mesh = (x, z) => { const u = Math.min(Math.max(x / hc, 0), HG - 1.001), w = Math.min(Math.max(z / hc, 0), HG - 1.001), a = u | 0, b = w | 0, f = u - a, h = w - b, o = b * HG + a; return f + h <= 1 ? hg[o] + (hg[o + 1] - hg[o]) * f + (hg[o + HG] - hg[o]) * h : hg[o + HG + 1] + (hg[o + HG] - hg[o + HG + 1]) * (1 - f) + (hg[o + 1] - hg[o + HG + 1]) * (1 - h); };
  // Neighbouring carriageways share the ground between them, so asphalt never overlaps asphalt along a highway.
  const HW = [6.6, 4.6, 3.1], CELL = 48, grid = new Map(), cellKey = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
  t.roads.forEach((r, id) => { for (let q = 0; q + 3 < r.l.length; q += 2) { const g = [r.l[q] * k, r.l[q + 1] * k, r.l[q + 2] * k, r.l[q + 3] * k, id, r.c], l = Math.hypot(g[2] - g[0], g[3] - g[1]); if (l < 0.6) continue; g.push((g[2] - g[0]) / l, (g[3] - g[1]) / l); for (let x = Math.floor((Math.min(g[0], g[2]) - 14) / CELL); x <= Math.floor((Math.max(g[0], g[2]) + 14) / CELL); x++) for (let z = Math.floor((Math.min(g[1], g[3]) - 14) / CELL); z <= Math.floor((Math.max(g[1], g[3]) + 14) / CELL); z++) { const c = x * 4096 + z, o = grid.get(c); o ? o.push(g) : grid.set(c, [g]); } } });
  /** Room to the left and right of a road's centre line, and whether a twin carriageway runs beside it. */
  const room = (x, z, dx, dz, id, c) => {
    const w = HW[c], o = [w, w, false, false, false]; for (const g of grid.get(cellKey(x, z)) || []) {
      if (g[4] === id || Math.abs(g[6] * dx + g[7] * dz) < 0.93) continue; const ta = (g[0] - x) * dx + (g[1] - z) * dz, tb = (g[2] - x) * dx + (g[3] - z) * dz; if (ta * tb > 0 || ta === tb) continue;
      const f = ta / (ta - tb), s = -(g[0] + (g[2] - g[0]) * f - x) * dz + (g[1] + (g[3] - g[1]) * f - z) * dx, d = Math.abs(s); if (d < 0.8) continue; if (d < 13.9 && g[5] === c) o[4] = true;
      const m = HW[g[5]]; if (d < w + m) { const i = s < 0 ? 0 : 1; o[i] = Math.min(o[i], (d * w) / (w + m)); o[2 + i] = true; }
    } return o;
  };
  const RK = [], RS = [], RB = [], order = t.roads.map((r, i) => i).sort((p, q) => t.roads[q].c - t.roads[p].c || p - q), oneWay = [];
  for (const id of order) {
    const r = t.roads[id], P = []; for (let q = 0; q + 3 < r.l.length; q += 2) { const ax = r.l[q] * k, az = r.l[q + 1] * k, bx = r.l[q + 2] * k, bz = r.l[q + 3] * k, l = Math.hypot(bx - ax, bz - az); if (l < 0.6) continue; if (!P.length) P.push([ax, az]); const c = Math.max(1, Math.ceil(l / 13)); for (let e = 1; e <= c; e++) P.push([ax + ((bx - ax) * e) / c, az + ((bz - az) * e) / c]); }
    if (P.length < 2 || RV.length > 1.4e6) continue; let L = 0; const D = [0]; for (let q = 1; q < P.length; q++) D.push((L += Math.hypot(P[q][0] - P[q - 1][0], P[q][1] - P[q - 1][1]))); if (L < 5) continue; const y0 = 0.1 + (2 - r.c) * 0.05;
    let twin = 0, wide = 0; const N = P.map((c, q) => { const a = P[Math.max(0, q - 1)], b = P[Math.min(P.length - 1, q + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, m = room(c[0], c[1], dx, dz, id, r.c); twin += m[4]; wide += m[0] + m[1]; return { dx, dz, m }; }); wide /= P.length * 2;
    // widths change gently, like a real merge
    const ease = (q, e) => { for (const i of [0, 1]) N[q].m[i] = Math.min(N[q].m[i], N[e].m[i] + Math.abs(D[q] - D[e]) * 0.1); }; for (let q = 1; q < P.length; q++) ease(q, q - 1); for (let q = P.length - 1; q--;) ease(q, q + 1);
    // what gets painted: 0 to 2 are two-way streets by size, 3 to 5 one-way carriageways with three, two or one lanes, 7 is kerb
    const code = r.c < 2 && twin > P.length * 0.5 ? (wide > 4.9 ? 3 : wide > 3.2 ? 4 : 5) : r.c, len = Math.min(L, 8000), out = r.c === 2 ? RS : RB, o = RV.length / 7; oneWay[id] = code > 2 ? code : 0;
    P.forEach((c, q) => { const { dx, dz, m } = N[q], h = (m[0] + m[1]) / 2, sh = (m[1] - m[0]) / 2, kl = !m[2] || m[0] > 2.2, kr = !m[3] || m[1] > 2.2; N[q].kl = kl; N[q].kr = kr; const put = (x, cd) => { const X = c[0] - dz * (x + sh), Zz = c[1] + dx * (x + sh); RV.push(X, mesh(X, Zz) + y0, Zz, x, D[q], len + 8192 * cd, h); };
      put(-h + (kl ? 0.3 : -0.3), code); put(0, code); put(h - (kr ? 0.3 : -0.3), code); put(-h, 7); put(-h + 0.34, 7); put(h - 0.34, 7); put(h, 7); });
    for (let q = 1; q < P.length; q++) { const i = o + (q - 1) * 7, j = i + 7, quad = (a, u) => a.push(i + u, i + u + 1, j + u, i + u + 1, j + u + 1, j + u); quad(out, 0); quad(out, 1); if (N[q - 1].kl || N[q].kl) quad(RK, 3); if (N[q - 1].kr || N[q].kr) quad(RK, 5); }
    if (L > 24) for (let s = 13, side = 1; s < L; s += 26, side = -side) { let q = 1; while (q < P.length - 1 && D[q] < s) q++; const f = (s - D[q - 1]) / (D[q] - D[q - 1] || 1), a = P[q - 1], b = P[q], l = D[q] - D[q - 1] || 1, m = N[q].m, i = side < 0 ? 0 : 1; if (m[2 + i] && m[i] < 3) continue; const off = side * (m[i] + (m[2 + i] ? 0 : 0.6)), X = a[0] + (b[0] - a[0]) * f - ((b[1] - a[1]) / l) * off, Zz = a[1] + (b[1] - a[1]) * f + ((b[0] - a[0]) / l) * off; if (lamps.length < 15000) lamps.push(X, mesh(X, Zz) + 6.6, Zz); }
  }
  t.roads.forEach((r, id) => {
    for (let q = 0; q < r.l.length; q += 2) rp.push(r.l[q] * k, r.l[q + 1] * k); ro.push(rp.length / 2); rc.push(r.c);
    if (r.c < 2) for (let q = 0; q + 3 < r.l.length; q += 2) {
      const ax = r.l[q] * k, az = r.l[q + 1] * k, bx = r.l[q + 2] * k, bz = r.l[q + 3] * k, len = Math.hypot(bx - ax, bz - az); if (len < 35 || cars.length > 700 * 8) continue; const ux = (bx - ax) / len, uz = (bz - az) / len, ya = ground(ax, az) + 1.2, yb = ground(bx, bz) + 1.2, n = Math.min(3, Math.ceil(len / 90));
      if (oneWay[id]) { const m = room((ax + bx) / 2, (az + bz) / 2, ux, uz, id, r.c), h = (m[0] + m[1]) / 2, sh = (m[1] - m[0]) / 2, lane = ((2 * h - 1.1) / 3) * (oneWay[id] === 3 ? 1 : 0.75), at = oneWay[id] === 5 ? [0] : [-lane, lane]; for (const e of at) for (let c = n; c--;) { const o = oneWay[id] === 3 && c === 1 ? sh : sh + e; cars.push(ax - uz * o, ya, az + ux * o, rnd(), bx - uz * o, yb, bz + ux * o, len); } continue; }
      const ln = r.c ? 2.2 : 3.3, nx = -uz * ln, nz = ux * ln;
      for (let d = 0; d < 2; d++) for (let c = n; c--;) d ? cars.push(ax + nx, ya, az + nz, rnd(), bx + nx, yb, bz + nz, len) : cars.push(bx - nx, yb, bz - nz, rnd(), ax - nx, ya, az - nz, len);
    }
  });
  /** Sorts records in place by block and returns how many each block holds. */
  const blockSort = (a, st, key) => { const o = Array.from({ length: GB * GB }, () => []); for (let q = 0; q < a.length; q += st) o[key(q)].push(a.slice(q, q + st)); a.length = 0; for (const l of o) for (const r of l) for (const e of r) a.push(e); return o.map((l) => l.length); };
  const roadN = [RK, RS, RB].map((l) => { const n = blockSort(l, 6, (q) => blockOf(RV[l[q] * 7], RV[l[q] * 7 + 2])); for (const e of l) RI.push(e); return n; });
  const V2 = pos.slice(0, v * 4), A2 = aux.slice(0, v * 4), H2 = ht.slice(0, v * 2), I2 = idx2, rv = new Float32Array(RV), ri = new Uint32Array(RI), lp = new Float32Array(lamps);
  const data = {
    pos: V2, aux: A2, ht: H2, idx: I2, parts, trN: blockSort(trees, 4, (q) => blockOf(trees[q], trees[q + 2])), carN: blockSort(cars, 8, (q) => blockOf((cars[q] + cars[q + 4]) / 2, (cars[q + 2] + cars[q + 6]) / 2)), roadN, rv, ri, lamps: lp, hg: new Float32Array(hg), mask, bmp, trees: new Float32Array(trees), cars: new Float32Array(cars), blank: !!t.blank, wet: wet / 65536,
    start, info, pts: new Float32Array(pts), cellStart, cellItems, rp: new Float32Array(rp), ro: new Uint32Array(ro), rc: new Uint8Array(rc),
  };
  return { data, transfer: [V2.buffer, A2.buffer, H2.buffer, I2.buffer, rv.buffer, ri.buffer, lp.buffer, data.hg.buffer, mask.buffer, bmp, data.trees.buffer, data.cars.buffer, start.buffer, info.buffer, data.pts.buffer, cellStart.buffer, cellItems.buffer, data.rp.buffer, data.ro.buffer, data.rc.buffer] };
}
