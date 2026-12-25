// Flat geometry helpers: polygon cutting, distance fields and small random tools. Runs in the browser and in tests.
import C from 'clipper-lib'; import earcut from 'earcut';
const K = 1e5, up = (r) => r.map(([x, y]) => ({ X: Math.round(x * K), Y: Math.round(y * K) })), down = (r) => r.map((p) => [p.X / K, p.Y / K]);
export const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const pick = (r, a) => a[Math.floor(r() * a.length)];
export const area = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s / 2; };
/** Stored outline (flat thousandths) to rings of [x, y] in -1..1. */
export const rings = (s, k = 1, ox = 0, oy = 0) => s.map((f) => { const r = []; for (let i = 0; i < f.length; i += 2) r.push([(f[i] / 1000) * k + ox, (f[i + 1] / 1000) * k + oy]); return r; });
export function bounds(rs) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const r of rs) for (const [x, y] of r) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [a, b, c, d]; }
/** Boolean op, returned as [{ outer, holes }]. op: 'and' | 'cut' | 'or' */
export function clip(subj, by, op = 'and') {
  const c = new C.Clipper(), t = new C.PolyTree(); c.StrictlySimple = true; c.AddPaths(subj.map(up), C.PolyType.ptSubject, true); if (by.length) c.AddPaths(by.map(up), C.PolyType.ptClip, true);
  c.Execute({ and: C.ClipType.ctIntersection, cut: C.ClipType.ctDifference, or: C.ClipType.ctUnion }[op], t, C.PolyFillType.pftEvenOdd, C.PolyFillType.pftEvenOdd);
  return C.JS.PolyTreeToExPolygons(t).map((e) => ({ outer: down(e.outer), holes: e.holes.map(down) }));
}
export const flat = (e) => [e.outer, ...e.holes];
export const net = (e) => Math.abs(area(e.outer)) - e.holes.reduce((s, h) => s + Math.abs(area(h)), 0);
export function offset(rs, d) { const o = new C.ClipperOffset(3, 0.0004 * K), out = []; o.AddPaths(rs.map(up), C.JoinType.jtMiter, C.EndType.etClosedPolygon); o.Execute(out, d * K); return out.map(down); }
export function tris(e) { const v = [], h = []; for (const r of flat(e)) { if (v.length) h.push(v.length / 2); for (const p of r) v.push(p[0], p[1]); } return { v, i: earcut(v, h) }; }
/** Cells around each site, each a convex ring, slightly overlapping so no light leaks between neighbours. */
export function voronoi(sites, R = 1.25, gap = 0.0025) {
  return sites.map(([sx, sy], i) => { let c = [[-R, -R], [R, -R], [R, R], [-R, R]]; for (let j = 0; j < sites.length && c.length; j++) { if (i === j) continue; const nx = sites[j][0] - sx, ny = sites[j][1] - sy, l = Math.hypot(nx, ny) || 1e-6, d = (nx * (sites[j][0] + sx) + ny * (sites[j][1] + sy)) / 2 / l + gap, o = []; for (let q = 0; q < c.length; q++) { const a = c[q], b = c[(q + 1) % c.length], da = (a[0] * nx + a[1] * ny) / l - d, db = (b[0] * nx + b[1] * ny) / l - d; if (da <= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } c = o; } return c; });
}
/** Filled picture of an outline, W x W over -E..E, row 0 at the bottom. */
export function raster(rs, W = 192, E = 1.1) {
  const m = new Uint8Array(W * W); for (let j = 0; j < W; j++) { const y = ((j + 0.5) / W) * 2 * E - E, xs = []; for (const r of rs) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const [x0, y0] = r[k], [x1, y1] = r[i]; if (y0 > y !== y1 > y) xs.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0)); } xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil(((xs[q] + E) / (2 * E)) * W - 0.5)); i < W && (i + 0.5) / W * 2 * E - E < xs[q + 1]; i++) m[j * W + i] = 1; } return m;
}
/** Distance to the nearest edge for every filled pixel, in outline units. */
export function field(rs, W = 192, E = 1.1) {
  const m = raster(rs, W, E), INF = 1e9, d = Float32Array.from(m, (v) => (v ? INF : 0)), f = new Float32Array(W), v = new Int32Array(W), z = new Float32Array(W + 1);
  const pass = (o, s) => { for (let q = 0; q < W; q++) f[q] = d[o + q * s]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < W; q++) { let t; do { t = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); } while (t <= z[k] && --k > -1); k++; v[k] = q; z[k] = t; z[k + 1] = INF; } k = 0; for (let q = 0; q < W; q++) { while (z[k + 1] < q) k++; d[o + q * s] = (q - v[k]) ** 2 + f[v[k]]; } };
  for (let i = 0; i < W; i++) pass(i, W); for (let i = 0; i < W; i++) pass(i * W, 1); const px = (2 * E) / W, D = Float32Array.from(d, (q) => Math.max(0, Math.sqrt(q) - 0.5) * px);
  return { W, E, m, d: D, at(x, y) { const i = Math.floor(((x + E) / (2 * E)) * W), j = Math.floor(((y + E) / (2 * E)) * W); return i < 0 || j < 0 || i >= W || j >= W ? 0 : D[j * W + i]; }, xy: (q) => [(((q % W) + 0.5) / W) * 2 * E - E, ((Math.floor(q / W) + 0.5) / W) * 2 * E - E] };
}
/** Well spread points inside the shape, evened out so the pieces come out similar in size. */
export function spread(F, n, r) {
  const inn = []; for (let q = 0; q < F.m.length; q++) if (F.m[q]) inn.push(q); let s = Array.from({ length: n }, () => F.xy(inn[Math.floor(r() * inn.length)]));
  for (let it = 0; it < 3; it++) { const a = s.map(() => [0, 0, 0]); for (let t = 0; t < 2600; t++) { const p = F.xy(inn[Math.floor(r() * inn.length)]); let b = 0, bd = 1e9; for (let i = 0; i < n; i++) { const d = (s[i][0] - p[0]) ** 2 + (s[i][1] - p[1]) ** 2; if (d < bd) { bd = d; b = i; } } a[b][0] += p[0]; a[b][1] += p[1]; a[b][2]++; } s = s.map((p, i) => (a[i][2] ? [a[i][0] / a[i][2], a[i][1] / a[i][2]] : p)); } return s;
}
