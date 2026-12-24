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
    const c = cls[f.properties.class]; if (c === undefined || f.type !== 2 || f.properties.brunnel === 'tunnel') return;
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

function build(t, m) {
  const S = m.mpt, k = S / EXT, cellN = 32, cs = S / cellN, hg = t.hg, hc = S / (HG - 1);
  const ground = (x, z) => {
    const u = Math.min(Math.max(x / hc, 0), HG - 1.001), v = Math.min(Math.max(z / hc, 0), HG - 1.001), a = u | 0, b = v | 0, f = u - a, g = v - b, o = b * HG + a;
    return (hg[o] * (1 - f) + hg[o + 1] * f) * (1 - g) + (hg[o + HG] * (1 - f) + hg[o + HG + 1] * f) * g;
  };
  // tallest first, so far tiles can draw just the start of the index buffer
  const bs = t.b.map((b) => ({ ...b, a: Math.abs(area2(b.r)) / 2 * k * k })).sort((p, q) => (q.h + Math.sqrt(q.a) * 0.15) - (p.h + Math.sqrt(p.a) * 0.15));
  let nv = 0, ni = 0;
  for (const b of bs) { const n = b.r.length / 2; nv += n * 4 + n * (b.mh > 4 ? 2 : 1); ni += n * 6 + (n - 2) * 3 * (b.mh > 4 ? 2 : 1); }
  const pos = new Int16Array(nv * 4), aux = new Int8Array(nv * 4), ht = new Uint16Array(nv * 2), idx = new Uint32Array(ni);
  const nb = bs.length, start = new Uint32Array(nb + 1), info = new Float32Array(nb * 3), pts = [];
  const cells = Array.from({ length: cellN * cellN }, () => []);
  let v = 0, ii = 0, lodI = 0, lodI2 = 0, seed = 0;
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
    const g = ground(cx, cz), base = b.mh > 1 ? g + b.mh : mn - 1, top = g + b.h; seed = ((Math.abs(cx * 13.7 + cz * 7.3) | 0) * 31) % 127;
    start[bi] = pts.length / 2; info[bi * 3] = base; info[bi * 3 + 1] = top; info[bi * 3 + 2] = b.a; for (const c of L) pts.push(c);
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
    cap(top, true); if (b.mh > 4) cap(base, false);
    if (b.h > 34 || b.a > 2600) lodI = ii; if (b.h > 16) lodI2 = ii;
  });
  start[nb] = pts.length / 2;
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
  const rp = [], ro = [0], rc = [], cars = [];
  for (const r of t.roads) {
    for (let q = 0; q < r.l.length; q += 2) rp.push(r.l[q] * k, r.l[q + 1] * k); ro.push(rp.length / 2); rc.push(r.c);
    if (r.c < 2) for (let q = 0; q + 3 < r.l.length; q += 2) {
      const ax = r.l[q] * k, az = r.l[q + 1] * k, bx = r.l[q + 2] * k, bz = r.l[q + 3] * k, len = Math.hypot(bx - ax, bz - az); if (len < 35 || cars.length > 700 * 8) continue;
      const nx = ((bz - az) / len) * 3.2, nz = (-(bx - ax) / len) * 3.2, ya = ground(ax, az) + 1.2, yb = ground(bx, bz) + 1.2;
      for (let d = 0; d < 2; d++) for (let c = Math.min(3, Math.ceil(len / 90)); c--;) d ? cars.push(ax + nx, ya, az + nz, rnd(), bx + nx, yb, bz + nz, len) : cars.push(bx - nx, yb, bz - nz, rnd(), ax - nx, ya, az - nz, len);
    }
  }
  const data = {
    pos, aux, ht, idx, lodI, lodI2, hg: new Float32Array(hg), mask, bmp, trees: new Float32Array(trees), cars: new Float32Array(cars), blank: !!t.blank, wet: wet / 65536,
    start, info, pts: new Float32Array(pts), cellStart, cellItems, rp: new Float32Array(rp), ro: new Uint32Array(ro), rc: new Uint8Array(rc),
  };
  return { data, transfer: [pos.buffer, aux.buffer, ht.buffer, idx.buffer, data.hg.buffer, mask.buffer, bmp, data.trees.buffer, data.cars.buffer, start.buffer, info.buffer, data.pts.buffer, cellStart.buffer, cellItems.buffer, data.rp.buffer, data.ro.buffer, data.rc.buffer] };
}
