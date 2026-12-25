// Turns an outline into a floating tangle. Every builder only ever changes depth, so seen along z the pieces always add up to the outline exactly.
import { BufferGeometry, BufferAttribute, CatmullRomCurve3, Euler, IcosahedronGeometry, LatheGeometry, Matrix4, Quaternion, TorusGeometry, TubeGeometry, Vector2, Vector3, BoxGeometry, CylinderGeometry, ExtrudeGeometry, Shape, Path } from 'three';
import { rng, pick, rings, bounds, clip, flat, net, offset, tris, voronoi, field, spread, raster } from './geo.js';

export const WOOD = 0, METAL = 1, GLAZE = 2;
/** Surface kinds: [material, colour, roughness, metalness] */
const M = { oak: [WOOD, 0xb98252, 0.62, 0], walnut: [WOOD, 0x7a4a2c, 0.55, 0], pine: [WOOD, 0xd9ae74, 0.66, 0], ebony: [WOOD, 0x3a2a24, 0.45, 0], brass: [METAL, 0xe3b04b, 0.27, 1], copper: [METAL, 0xd9794a, 0.3, 1], steel: [METAL, 0xb9c0c8, 0.32, 1], iron: [METAL, 0x5d6066, 0.5, 1], gold: [METAL, 0xffc861, 0.18, 1], red: [GLAZE, 0xb5342c, 0.3, 0], teal: [GLAZE, 0x1f7f86, 0.3, 0], cream: [GLAZE, 0xefe2c4, 0.35, 0], blue: [GLAZE, 0x2f569c, 0.28, 0], green: [GLAZE, 0x4a7a43, 0.35, 0], mustard: [GLAZE, 0xd99a2b, 0.32, 0], plum: [GLAZE, 0x6d3560, 0.3, 0], rose: [GLAZE, 0xd77a7a, 0.32, 0] };
export const PALETTES = { wood: ['oak', 'walnut', 'pine', 'oak', 'brass'], toy: ['pine', 'red', 'teal', 'mustard', 'cream', 'blue'], brass: ['brass', 'copper', 'steel', 'iron', 'brass'], sea: ['teal', 'cream', 'blue', 'copper', 'pine'], dusk: ['plum', 'rose', 'mustard', 'cream', 'copper'], forest: ['walnut', 'green', 'oak', 'mustard', 'copper'], gilt: ['gold', 'brass', 'gold', 'copper'], noir: ['ebony', 'steel', 'cream', 'iron', 'brass'] };
const hex = (h) => [(((h >> 16) & 255) / 255) ** 2.2, (((h >> 8) & 255) / 255) ** 2.2, ((h & 255) / 255) ** 2.2], A = new Vector3(), B = new Vector3(), D = new Vector3(), Q = new Quaternion(), X = new Matrix4(), ONE = new Vector3(1, 1, 1);

class Bag {
  constructor(r, pal) { this.r = r; this.pal = PALETTES[pal] || PALETTES.wood; this.p = []; this.n = []; this.c = []; this.m = []; this.o = []; this.n0 = 0; this.pieces = 0; }
  /** Starts a new piece; its vertices share a centre so it can fly in and out as one. */
  open(kind) { const [mt, h, ro, me] = M[kind || pick(this.r, this.pal)], c = hex(h), v = 0.82 + this.r() * 0.32; this.s = [mt, ro, me, this.r()]; this.k = c.map((q) => Math.min(1, q * v)); this.n0 = this.p.length / 3; }
  close() { const a = this.n0 * 3, n = this.p.length; if (a === n) return; let x = 0, y = 0, z = 0; for (let i = a; i < n; i += 3) { x += this.p[i]; y += this.p[i + 1]; z += this.p[i + 2]; } const q = (n - a) / 3; x /= q; y /= q; z /= q; for (let i = 0; i < q; i++) { this.o.push(x, y, z); this.c.push(...this.k); this.m.push(...this.s); } this.pieces++; }
  tri(a, b, c) { A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); A.cross(B); const l = A.length(); if (l < 1e-9) return; A.divideScalar(l); this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.n.push(A.x, A.y, A.z); }
  geo(g, mx) { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal; for (let i = 0; i < P.count; i++) { A.fromBufferAttribute(P, i).applyMatrix4(mx); B.fromBufferAttribute(N, i).transformDirection(mx); this.p.push(A.x, A.y, A.z); this.n.push(B.x, B.y, B.z); } }
  /** A cut plate with softened edges. zf gives the depth of its middle at any point. */
  plate(e, zf, th, bev) {
    const R = flat(e), h = th / 2, ins = offset(R, -bev), ok = ins.length && ins.reduce((s, r) => s + r.length, 0) > 2, at = (x, y, d) => [x, y, zf(x, y) + d];
    const face = (ex, d, dir) => { const { v, i } = tris(ex); for (let q = 0; q < i.length; q += 3) { const [a, b, c] = [i[q], i[q + 1], i[q + 2]].map((k) => at(v[k * 2], v[k * 2 + 1], typeof d === 'function' ? d(v[k * 2], v[k * 2 + 1]) : d)), up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; up === dir ? this.tri(a, b, c) : this.tri(a, c, b); } };
    if (ok) { const key = (x, y) => Math.round(x * 1e5) + ',' + Math.round(y * 1e5), inn = new Set(ins.flat().map(([x, y]) => key(x, y))); for (const x of clip(ins, [], 'or')) { face(x, h, true); face(x, -h, false); } for (const x of clip(R, ins, 'cut')) { face(x, (a, b) => (inn.has(key(a, b)) ? h : h - bev), true); face(x, (a, b) => (inn.has(key(a, b)) ? -h : bev - h), false); } } else { face(e, h - bev, true); face(e, bev - h, false); }
    R.forEach((r, ri) => { const ccw = area2(r) > 0 === (ri === 0); for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], [a, b] = ccw ? [p, q] : [q, p], a0 = at(a[0], a[1], bev - h), a1 = at(a[0], a[1], h - bev), b0 = at(b[0], b[1], bev - h), b1 = at(b[0], b[1], h - bev); this.tri(a0, b0, b1); this.tri(a0, b1, a1); } });
  }
  done() { const g = new BufferGeometry(), f = (a, n) => new BufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aM', f(this.m, 4)); g.setAttribute('aC', f(this.o, 3)); g.computeBoundingSphere(); g.userData.pieces = this.pieces; return g; }
}
const area2 = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s; };
const mid = (e) => { const [a, b, c, d] = bounds([e.outer]); return [(a + b) / 2, (c + d) / 2, Math.hypot(b - a, d - c) / 2]; };
/** Even but shuffled depths, so pieces never bunch up in one plane. */
const depths = (n, r, z = 0.72) => { const a = Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * 2 * z - z); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function cut(b, S, cells, o) {
  const es = []; for (const c of cells) if (c.length > 2) for (const e of clip(S, [c])) if (net(e) > 1e-5) es.push(e);
  const zs = depths(es.length, b.r, o.z); es.forEach((e, i) => { const [cx, cy, R] = mid(e), k = Math.min(o.tilt, 0.5 / Math.max(R, 0.06)), an = o.dir ?? b.r() * 6.283, sl = k * (0.35 + 0.65 * b.r()) * (b.r() < 0.5 ? -1 : 1), sx = Math.cos(an) * sl, sy = Math.sin(an) * sl; b.open(); b.plate(e, (x, y) => zs[i] + (x - cx) * sx + (y - cy) * sy, typeof o.th === 'function' ? o.th() : o.th, Math.min(o.bev, R * 0.25)); b.close(); });
}
const STYLE = {
  /** Broken plates of wood, tin and glazed clay. */
  shards(b, S, F, hard) { cut(b, S, voronoi(spread(F, 9 + Math.round(hard * 13), b.r)), { z: 0.62 + hard * 0.18, tilt: 1.1 + hard * 0.7, th: () => 0.05 + b.r() * 0.06, bev: 0.012 }); },
  /** A bundle of driftwood sticks, all pointing the same way. */
  sticks(b, S, F, hard) { cut(b, S, voronoi(spread(F, 46 + Math.round(hard * 40), b.r)), { z: 0.5, tilt: 0.35, th: () => 0.12 + b.r() * b.r() * 0.95, bev: 0.014 }); },
  /** Planks sawn across the picture and twisted like a fallen blind. */
  slats(b, S, F, hard) { const a = pick(b.r, [0, 0, 0.5, -0.5, 1.5708]), n = 8 + Math.round(hard * 5), h = 2.9 / n, c = Math.cos(a), s = Math.sin(a), cells = []; for (let i = 0; i < n; i++) { const y = -1.45 + i * h; cells.push([[-1.6, y - 0.002], [1.6, y - 0.002], [1.6, y + h + 0.002], [-1.6, y + h + 0.002]].map(([x, v]) => [x * c - v * s, x * s + v * c])); } cut(b, S, cells, { z: 0.5, tilt: 0.9 + hard * 0.6, dir: a, th: 0.07, bev: 0.014 }); },
  /** One bent wire per outline: a scribble in the air, a line drawing in the shadow. */
  wire(b, S, F, hard) { const w = 0.021; for (const r of S) { const L = r.reduce((s, p, i) => s + Math.hypot(p[0] - r[(i + 1) % r.length][0], p[1] - r[(i + 1) % r.length][1]), 0), n = Math.max(8, Math.min(420, Math.round(L / 0.022))), P = []; let k = 0, d = 0; const f = [1, 2, 3].map((q) => [q, b.r() * 6.283, b.r() * 0.6 + 0.4]), amp = Math.min(0.78, L * 0.22) * (0.7 + 0.3 * hard), z0 = (b.r() - 0.5) * 2 * (0.78 - amp); for (let i = 0; i < n; i++) { const t = (i / n) * L; for (;;) { const a = r[k % r.length], c = r[(k + 1) % r.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (d + l >= t || k >= r.length - 1) { const u = l ? Math.min(1, (t - d) / l) : 0, an = (i / n) * 6.283; let z = 0, W = 0; for (const [q, ph, g] of f) { z += Math.sin(an * q + ph) * g; W += g; } P.push(new Vector3(a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u, z0 + (z / W) * amp * 1.35)); break; } d += l; k++; } } b.open(); b.geo(new TubeGeometry(new CatmullRomCurve3(P, true, 'catmullrom', 0.4), Math.min(560, Math.round(n * 1.3)), L < 0.5 ? w * 0.75 : w, 7, true), X.identity()); b.close(); } },
  /** Marbles packed tight inside the outline, then let loose in depth. */
  marbles(b, S, F, hard) {
    const G = new IcosahedronGeometry(1, 2), g1 = new IcosahedronGeometry(1, 1), q = [], done = new Float32Array(F.d.length).fill(1e9), c = []; let R = 0; for (const v of F.d) R = Math.max(R, v);
    for (let i = 0; i < F.d.length; i++) if (F.d[i] > 0.012) q.push(i); q.sort((i, j) => F.d[j] - F.d[i]);
    for (let cap = Math.min(0.2, R), it = 0; it < 9 && c.length < 420; it++, cap *= 0.72) for (let t = 0; t < 1100 && c.length < 420; t++) { const i = q[Math.floor(b.r() * q.length)], [x, y] = F.xy(i); let s = Math.min(F.d[i] + 0.004, cap); if (s < cap * 0.62) continue; for (const o of c) { s = Math.min(s, Math.hypot(o[0] - x, o[1] - y) - o[2] * 0.8); if (s < 0.013) break; } if (s >= Math.max(0.013, cap * 0.5)) c.push([x, y, s]); }
    const zs = depths(c.length, b.r, 0.72 + hard * 0.1); c.forEach(([x, y, s], i) => { b.open(); b.geo(s > 0.05 ? G : g1, X.compose(D.set(x, y, zs[i]), Q.identity(), new Vector3(s, s, s))); b.close(); });
  },
  /** Scrap metal with real clockwork caught in it. */
  junk(b, S, F, hard) {
    cut(b, S, voronoi(spread(F, 12 + Math.round(hard * 10), b.r)), { z: 0.66 + hard * 0.12, tilt: 1.3 + hard * 0.5, th: () => 0.03 + b.r() * 0.04, bev: 0.009 });
    const q = []; for (let i = 0; i < F.d.length; i++) if (F.d[i] > 0.035) q.push(i); if (!q.length) return; const T = Object.values(items()); let n = 0;
    for (let t = 0; t < 900 && n < 16; t++) { const g = pick(b.r, T), i = q[Math.floor(b.r() * q.length)], [x, y] = F.xy(i), s = Math.min(0.34, F.d[i] * (0.9 + b.r() * 2.4)); if (s < 0.07 + (t < 400 ? 0.05 : 0)) continue; Q.setFromEuler(new Euler(b.r() * 6.3, b.r() * 6.3, b.r() * 6.3)); X.compose(D.set(x, y, (b.r() - 0.5) * 1.35), Q, new Vector3(s, s, s)); const P = g.attributes.position; let fit = true; for (let k = 0; k < P.count && fit; k += 3) { A.fromBufferAttribute(P, k).applyMatrix4(X); fit = F.at(A.x, A.y) > 0.006; } if (!fit) continue; b.open(pick(b.r, ['brass', 'copper', 'steel', 'brass'])); b.geo(g, X); b.close(); n++; }
  },
};
export const STYLES = Object.keys(STYLE);
let lib = null;
/** Small clockwork parts, each about one unit in radius. */
function items() {
  if (lib) return lib; const ex = (s, d, bv = 0.05) => { const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -d / 2); return g; };
  const gear = (n, hole) => { const s = new Shape(); for (let i = 0; i < n; i++) for (const [t, r] of [[0, 0.74], [0.18, 0.74], [0.3, 0.95], [0.62, 0.95], [0.74, 0.74]]) { const a = ((i + t) / n) * 6.2832; i || t ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } s.closePath(); const h = new Path(); h.absarc(0, 0, hole, 0, 6.2832, true); s.holes.push(h); if (hole < 0.3) for (let k = 0; k < 5; k++) { const p = new Path(), a = k * 1.2566; p.absarc(Math.cos(a) * 0.47, Math.sin(a) * 0.47, 0.14, 0, 6.2832, true); s.holes.push(p); } return ex(s, 0.14); };
  const join = (...g) => { const P = [], N = []; for (const q of g) { const u = q.index ? q.toNonIndexed() : q; P.push(...u.attributes.position.array); N.push(...u.attributes.normal.array); } const o = new BufferGeometry(); o.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); o.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); return o; }, mv = (g, x, y, z = 0, rz = 0, rx = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
  const coil = new CatmullRomCurve3(Array.from({ length: 73 }, (_, i) => new Vector3(Math.cos(i * 0.5236) * 0.3, -0.9 + (i / 72) * 1.8, Math.sin(i * 0.5236) * 0.3))), hexa = (r, h) => { const s = new Shape(); for (let i = 0; i < 6; i++) { const a = i * 1.0472; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } s.closePath(); if (h) { const p = new Path(); p.absarc(0, 0, h, 0, 6.2832, true); s.holes.push(p); } return s; };
  lib = {
    gear: gear(12, 0.2), cog: gear(9, 0.42), spring: new TubeGeometry(coil, 150, 0.06, 6), key: join(mv(new TorusGeometry(0.26, 0.075, 8, 18), 0, 0.64), mv(new CylinderGeometry(0.07, 0.07, 1.3, 10), 0, -0.22), mv(new BoxGeometry(0.3, 0.1, 0.08), 0.17, -0.7), mv(new BoxGeometry(0.22, 0.1, 0.08), 0.13, -0.5)),
    nut: ex(hexa(0.8, 0.42), 0.4, 0.08), bolt: join(mv(ex(hexa(0.36), 0.18, 0.04), 0, 0.75, 0, 0, 1.5708), mv(new CylinderGeometry(0.17, 0.17, 1.5, 12), 0, -0.1), ...[...Array(7)].map((_, i) => mv(new TorusGeometry(0.17, 0.03, 5, 12), 0, -0.8 + i * 0.14, 0, 0, 1.5708))),
    ring: new TorusGeometry(0.7, 0.12, 9, 28), spoon: join(new LatheGeometry([[0, -0.05], [0.16, -0.02], [0.26, 0.06], [0.28, 0.1], [0.25, 0.08], [0.14, 0.02], [0, -0.01]].map(([x, y]) => new Vector2(x, y)), 18).rotateX(1.5708).scale(1, 1.35, 1).translate(0, 0.6, 0), mv(new CylinderGeometry(0.05, 0.07, 1.2, 8), 0, -0.35)),
    bell: new LatheGeometry([[0, 0.6], [0.14, 0.58], [0.2, 0.42], [0.3, 0.3], [0.36, -0.1], [0.44, -0.36], [0.62, -0.5], [0.58, -0.53], [0.38, -0.38], [0.3, -0.1], [0.22, 0.26], [0, 0.4]].map(([x, y]) => new Vector2(x, y)), 22),
    screw: join(mv(new CylinderGeometry(0.34, 0.12, 0.2, 14), 0, 0.8), mv(new CylinderGeometry(0.12, 0.02, 1.6, 10), 0, -0.1)),
  }; for (const k of Object.keys(lib)) if (lib[k].index) lib[k] = lib[k].toNonIndexed(); return lib;
}
/** One piece of a puzzle: outline data in, geometry out. */
export function tangle(S, style, seed, hard = 0.5, pal = 'wood') { const b = new Bag(rng(seed), pal); STYLE[style](b, S, field(S), hard); return b.done(); }
/** Splits a picture into separate tangles. Each has its own middle, given as `at`. */
export function split(shape, n, seed) {
  const S = rings(shape), r = rng(seed), [x0, x1, y0, y1] = bounds(S), tall = y1 - y0 > (x1 - x0) * 1.25, parts = [], lean = (r() - 0.5) * 0.35;
  for (let i = 0; i < n; i++) { const F = (t) => (tall ? y0 + (y1 - y0) * t : x0 + (x1 - x0) * t), a = i ? F(i / n) - 0.002 : -2, b = i < n - 1 ? F((i + 1) / n) + 0.002 : 2, q = tall ? [[-2, a - lean], [2, a + lean], [2, b + lean], [-2, b - lean]] : [[a - lean, -2], [b - lean, -2], [b + lean, 2], [a + lean, 2]], es = clip(S, [q]).filter((e) => net(e) > 4e-5).flatMap(flat), [c, d, e, f] = bounds(es), cx = (c + d) / 2, cy = (e + f) / 2; parts.push({ S: es.map((g) => g.map(([x, y]) => [x - cx, y - cy])), at: [cx, cy], size: Math.max(d - c, f - e) / 2 }); } return parts;
}
/** Scales two outlines to one height so a single cloud of cubes can hold both, one from the front and one from the side. */
export function twinFit(a, b) { const f = (s) => { const [x0, x1, y0, y1] = bounds(rings(s)); return [(x1 - x0) / 2, (y1 - y0) / 2]; }, [aw, ah] = f(a), [bw, bh] = f(b), H = Math.min(1, (1.02 * ah) / aw, (1.02 * bh) / bw); return [H / ah, H / bh]; }
export function twin(a, b, seed, pal = 'gilt', N = 60) {
  const [ka, kb] = twinFit(a, b), E = 1.04, ma = raster(rings(a, ka), N, E), mb = raster(rings(b, kb), N, E), g = new Bag(rng(seed), pal), s = (2 * E) / N, box = new BoxGeometry(1, 1, 1).toNonIndexed(), at = (i) => (i + 0.5) * s - E;
  const mix = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(g.r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  for (let y = 0; y < N; y++) { const p = [], q = []; for (let i = 0; i < N; i++) { if (ma[y * N + i]) p.push(i); if (mb[y * N + i]) q.push(i); } if (!p.length || !q.length) continue; const n = Math.max(p.length, q.length); mix(p); mix(q); for (let i = 0; i < n; i++) { g.open(); g.geo(box, X.compose(D.set(at(p[i % p.length]), at(y), at(q[i % q.length])), Q.identity(), ONE.clone().multiplyScalar(s * 1.05))); g.close(); } } return g.done();
}
/** How many rows of the picture each outline fills; twins need every row in both. */
export function twinOk(a, b, N = 60) { const [ka, kb] = twinFit(a, b), row = (s, k) => { const m = raster(rings(s, k), N, 1.04); return Array.from({ length: N }, (_, y) => m.subarray(y * N, y * N + N).some(Boolean)); }, p = row(a, ka), q = row(b, kb); return p.every((v, i) => v === q[i]); }
