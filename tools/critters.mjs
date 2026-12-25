/** Sculpts the cat, kitten and dog from soft shapes, turns them into meshes and binds them to a skeleton.
 *  node tools/critters.mjs [cat kitten dog]   ->  public/marmalade/gfx/<name>.bin
 *  Units here are centimetres; x right, y up, z towards the nose. */
import { writeFileSync } from 'node:fs'; import { MeshoptSimplifier as MS } from 'meshoptimizer';
export const BONES = ['pelvis', 'spine1', 'spine2', 'chest', 'neck', 'head', 'earL', 'earR', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6', ...['FL', 'FR', 'HL', 'HR'].flatMap((l) => [l + 'a', l + 'b', l + 'c'])];
const V = (x, y, z) => [x, y, z], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], len = (a) => Math.hypot(...a), mir = (a) => [-a[0], a[1], a[2]], mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

function sculpt(o) {
  const L = o.leg, B = o.body, J = {}, P = [], S = [];
  // ---- joints
  const lift = 25 * (L - 1), Y = (y) => y + lift; const bz = (z) => z * B;
  J.pelvis = V(0, Y(24), bz(-15)); J.spine1 = V(0, Y(25), bz(-7)); J.spine2 = V(0, Y(24.8), bz(2)); J.chest = V(0, Y(24.3), bz(9.5)); J.neck = V(0, Y(26), bz(14.5)); J.head = add(J.neck, V(0, 5 * o.neck, 5.6 * o.neck));
  const H = J.head, hs = o.head, h = (x, y, z) => add(H, mul(V(x, y - 30.6, z - 20.6), hs));
  const et = o.ear; J.earL = h(3.3, 34.2, 20.4); J.earR = mir(J.earL); const tl = o.tail; for (let i = 0; i < 6; i++) J['tail' + (i + 1)] = add(J.pelvis, V(0, 1.2 - i * 0.12, -5.2 - i * 5 * tl)); const tailEnd = add(J.tail6, V(0, 0, -4.6 * tl));
  const F = { a: V(4, 20, bz(13.2)), b: V(4.4, 13.2, bz(9.6)), c: V(4.1, 4.3, bz(11)), t: V(4.1, 1.5, bz(11) + 2.2) }, K = { a: V(4.1, 22, bz(-14.6)), b: V(4.9, 14.2, bz(-14.6) + 4.6), c: V(4.1, 7.6, bz(-14.6) - 3.6), t: V(4.1, 1.5, bz(-14.6) - 1.2) };
  const lg = (p) => V(p[0] * o.wide, 1.5 + (p[1] - 1.5) * L, p[2]); for (const k in F) F[k] = lg(F[k]); for (const k in K) K[k] = lg(K[k]);
  for (const [s, f] of [['L', (p) => p], ['R', mir]]) for (const k of ['a', 'b', 'c', 't']) { J['F' + s + k] = f(F[k]); J['H' + s + k] = f(K[k]); }
  // ---- soft shapes: e = ellipsoid, c = tapered capsule; each belongs to a bone
  const e = (b, c, r, k = 3, x) => P.push({ t: 'e', b, c, r, k, ...x }), c = (b, p, q, r, s, k = 2.5, x) => P.push({ t: 'c', b, p, q, r, s, k, ...x }), f = o.fat;
  e('pelvis', add(J.pelvis, V(0, -1.2, 0)), V(5.5 * f, 6.1 * f, 7.6 * B), 3); e('spine1', add(J.spine1, V(0, -2, 0)), V(5.5 * f, 6.2 * f, 8 * B), 4); e('spine2', add(J.spine2, V(0, -2.5, 0)), V(5.6 * f, 6.7 * f, 8 * B), 4); e('chest', add(J.chest, V(0, -2.8, 0)), V(5.6 * f, 7.4 * f, 7 * B), 4); e('chest', add(J.chest, V(0, -2.6, 5 * B)), V(4.6, 6, 4.2), 4);
  c('neck', add(J.neck, V(0, -2.4, -2.5)), add(H, V(0, -1.8, -1.5)), 5.4 * o.nk, 4.5 * hs * o.nk, 4);
  const m = o.muzzle, md = o.muzzleDown || 0, eyeAt = (s) => (o.cute ? h(s * o.eyeX, o.eyeY, 24.7) : h(s * o.eyeX, 31.1, 24.75)), eyeR = o.cute ? 2.2 * hs * o.eye : 1.55 * hs * o.eye;
  if (o.cute) { // round head, puffy cheeks, tiny muzzle: everything soft and close together
    e('head', h(0, 31.4, 21.4), V(5.9 * hs, 5 * hs, 5.3 * hs), 3); for (const s of [1, -1]) { e('head', h(s * 3.1, 29.3, 22.4), V(3.2 * hs, 2.9 * hs, 3.2 * hs), 3 * hs); e('head', h(s * 0.85 * o.mw, 28.62, 26.15 + m), V(1.22 * hs * o.mw, 0.98 * hs * o.mw, 1.1 * hs), 0.75 * hs); }
    c('head', h(0, 30.6, 24.6), h(0, 29.5, 26.1 + m), 1.9 * hs, 0.85 * hs, 2.4 * hs); e('head', h(0, 27.75, 25.5 + m), V(1.1 * hs, 0.75 * hs, 1.1 * hs), 1 * hs); e('head', h(0, 29.52, 27.0 + m), V(0.6 * hs * o.mw, 0.4 * hs * o.mw, 0.4 * hs), 0.18 * hs, { nose: 1 }); for (const s of [1, -1]) S.push({ c: eyeAt(s), r: eyeR, k: 0 });
  } else {
    e('head', h(0, 31.1, 21.2), V(5.15 * hs, 4.45 * hs, 5 * hs), 3); for (const s of [1, -1]) { e('head', h(s * 3.15, 29.3, 22.2), V(2.9 * hs, 2.7 * hs, 2.9 * hs), 2 * hs); e('head', h(s * 1.12 * o.mw, 28.35 - md, 26.1 + m), V(1.5 * hs * o.mw, 1.22 * hs * o.mw, 1.7 * hs), 0.55 * hs); e('head', h(s * 2.5, 32.75, 24.15), V(1.9 * hs, 0.95 * hs, 1.7 * hs), 1.2 * hs); e('head', h(s * 2.75, 29.75, 24.6), V(1.5 * hs, 0.8 * hs, 1.2 * hs), 1.2 * hs); }
    c('head', h(0, 30.4, 24), h(0, 29.3 - md, 26.2 + m), 2.1 * hs, 1.25 * hs * o.mw, 1.8 * hs); e('head', h(0, 27.4 - md, 25.2 + m * 0.9), V(1.5 * hs * o.mw, 1.05 * hs, 1.7 * hs), 1.1 * hs); e('head', h(0, 29.55 - md * 0.9, 27.45 + m), V(0.95 * hs * o.mw, 0.62 * hs * o.mw, 0.62 * hs), 0.35 * hs, { nose: 1 });
    for (const s of [1, -1]) S.push({ c: h(s * o.eyeX, 31.1, 24.75), r: 1.55 * hs * o.eye, k: 0.9 * hs });
  }
  // ears: hollow cones for cats, soft flaps for the dog
  for (const [b, s] of [['earL', 1], ['earR', -1]]) { const R = J[b]; if (o.flop) { c(b, add(R, V(s * 1, 0, 0)), add(R, mul(V(s * 3.4, -7.4, 1.5), hs)), 2 * hs, 1.9 * hs, 1.5, { flat: 0.5 }); } else P.push({ t: 'ear', b, c: add(R, V(0, -1 * hs, 0)), d: [s * 0.24, 1, -0.06], h: 6.9 * hs * et, r: 3.05 * hs, k: 1.3 * hs, s }); }
  for (let i = 1; i <= 6; i++) c('tail' + i, J['tail' + i], i < 6 ? J['tail' + (i + 1)] : tailEnd, mix(1.75, 1.15, (i - 1) / 5) * o.tw, mix(1.75, 1.15, i / 6) * o.tw, i === 1 ? 3 : 0.8);
  const g = o.bone; for (const [s, q] of [['L', 1], ['R', -1]]) {
    const W = (n) => J[n]; const A = W('F' + s + 'a'), b1 = W('F' + s + 'b'), c1 = W('F' + s + 'c'), t1 = W('F' + s + 't'); e('F' + s + 'a', add(A, V(-q * 0.6, 0.4, -1)), V(2.7 * g, 5.2, 4 * g), 3); c('F' + s + 'a', A, b1, 2.9 * g, 2.3 * g, 2.5); c('F' + s + 'b', b1, c1, 2.25 * g, 1.45 * g, 1.2); c('F' + s + 'c', c1, add(t1, V(0, 0.3, -0.6)), 1.45 * g, 1.35 * g, 0.8); paw('F' + s + 'c', t1, g);
    const A2 = W('H' + s + 'a'), b2 = W('H' + s + 'b'), c2 = W('H' + s + 'c'), t2 = W('H' + s + 't'); e('H' + s + 'a', add(mul(add(A2, b2), 0.5), V(-q * 0.7, 0.6, -0.6)), V(3.1 * g, 6.2, 5.2 * g), 3); c('H' + s + 'a', A2, b2, 4.2 * g, 2.8 * g, 3); c('H' + s + 'b', b2, c2, 2.7 * g, 1.35 * g, 1.4); c('H' + s + 'c', c2, add(t2, V(0, 0.2, -0.8)), 1.35 * g, 1.3 * g, 0.8); paw('H' + s + 'c', t2, g);
  }
  function paw(b, t, g) { e(b, add(t, V(0, 0, 0.2)), V(1.85 * g, 1.42 * g, 2.3 * g), 0.8); for (const x of [-1.25, -0.42, 0.42, 1.25]) e(b, add(t, V(x * g, -0.25, (Math.abs(x) > 1 ? 1.5 : 2) * g)), V(0.68 * g, 0.95 * g, 1.05 * g), 0.35); }
  // ---- distance
  const dist = (p, x, y, z) => {
    if (p.t === 'e') { const a = (x - p.c[0]) / p.r[0], b = (y - p.c[1]) / p.r[1], c = (z - p.c[2]) / p.r[2], k = Math.sqrt(a * a + b * b + c * c), m = Math.sqrt((a / p.r[0]) ** 2 + (b / p.r[1]) ** 2 + (c / p.r[2]) ** 2); return m < 1e-9 ? -Math.min(...p.r) : (k * (k - 1)) / m; }
    if (p.t === 'c') { const u = sub(p.q, p.p), l2 = u[0] ** 2 + u[1] ** 2 + u[2] ** 2, t = cl(((x - p.p[0]) * u[0] + (y - p.p[1]) * u[1] + (z - p.p[2]) * u[2]) / l2), dx = x - p.p[0] - u[0] * t; let dy = y - p.p[1] - u[1] * t, dz = z - p.p[2] - u[2] * t; const r = mix(p.r, p.s, t); if (p.flat) return (Math.hypot(dx / p.flat, dy, dz) - r) * p.flat; return Math.hypot(dx, dy, dz) - r; }
    // ear: a bent triangular shell, open towards the front and slightly outwards
    let X = x - p.c[0], Yy = y - p.c[1], Z = z - p.c[2]; const n = len(p.d), u = mul(p.d, 1 / n), t = X * u[0] + Yy * u[1] + Z * u[2]; X -= u[0] * t; Z -= u[2] * t; const a = p.s * 0.45, cx = X * Math.cos(a) - Z * Math.sin(a), cz = X * Math.sin(a) + Z * Math.cos(a), tt = cl(t / p.h), r = p.r * (1 - tt) ** 0.82 * (1 - 0.06 * Math.sin(tt * 6)) + 0.12, out = (Math.hypot(cx, cz / 0.62) - r) * 0.72, inn = (Math.hypot(cx, (cz - 0.85 * (1 - tt * 0.6)) / 0.62) - (r - 0.42)) * 0.72; return Math.max(out, -inn, t - p.h, -t - 1.5);
  };
  const field = (x, y, z) => { let d = 1e9; for (const p of P) { const v = dist(p, x, y, z); if (v < d + 6) d = d > 1e8 ? v : smin(d, v, p.k); } for (const s of S) if (s.k) { const v = s.r - Math.hypot(x - s.c[0], y - s.c[1], z - s.c[2]); d = Math.max(d, v) + Math.max(s.k - Math.abs(d - v), 0) ** 2 / s.k * 0.25 * (d > v - s.k ? 1 : 0); } return d; };
  return { J, P, S, dist, field, tailEnd, h, eyeAt, eyeR };
}

/** Surface nets: smooth, even triangles from a distance field. */
function mesh(field, lo, hi, s) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), [a, b, c] = n, G = new Float32Array(a * b * c), I = (i, j, k) => i + a * (j + b * k);
  // coarse pass skips empty space
  for (let k = 0; k < c; k += 4) for (let j = 0; j < b; j += 4) for (let i = 0; i < a; i += 4) { const d = field(lo[0] + (i + 1.5) * s, lo[1] + (j + 1.5) * s, lo[2] + (k + 1.5) * s), far = Math.abs(d) > s * 9; for (let w = k; w < Math.min(c, k + 4); w++) for (let v = j; v < Math.min(b, j + 4); v++) for (let u = i; u < Math.min(a, i + 4); u++) G[I(u, v, w)] = far ? d : field(lo[0] + u * s, lo[1] + v * s, lo[2] + w * s); }
  const id = new Int32Array(a * b * c).fill(-1), pos = [], tri = [];
  for (let k = 0; k < c - 1; k++) for (let j = 0; j < b - 1; j++) for (let i = 0; i < a - 1; i++) { let x = 0, y = 0, z = 0, m = 0; const e = (i0, j0, k0, i1, j1, k1) => { const p = G[I(i + i0, j + j0, k + k0)], q = G[I(i + i1, j + j1, k + k1)]; if (p < 0 === q < 0) return; const t = p / (p - q); x += i0 + (i1 - i0) * t; y += j0 + (j1 - j0) * t; z += k0 + (k1 - k0) * t; m++; }; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { e(0, u, v, 1, u, v); e(u, 0, v, u, 1, v); e(u, v, 0, u, v, 1); } if (m) { id[I(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * s, lo[1] + (j + y / m) * s, lo[2] + (k + z / m) * s); } }
  const quad = (p, q, r, t, f) => { if (p < 0 || q < 0 || r < 0 || t < 0) return; f ? tri.push(p, q, r, p, r, t) : tri.push(p, r, q, p, t, r); };
  for (let k = 1; k < c - 1; k++) for (let j = 1; j < b - 1; j++) for (let i = 1; i < a - 1; i++) { const o = G[I(i, j, k)] < 0; if (o !== G[I(i + 1, j, k)] < 0) quad(id[I(i, j - 1, k - 1)], id[I(i, j, k - 1)], id[I(i, j, k)], id[I(i, j - 1, k)], o); if (o !== G[I(i, j + 1, k)] < 0) quad(id[I(i - 1, j, k - 1)], id[I(i - 1, j, k)], id[I(i, j, k)], id[I(i, j, k - 1)], o); if (o !== G[I(i, j, k + 1)] < 0) quad(id[I(i - 1, j - 1, k)], id[I(i, j - 1, k)], id[I(i, j, k)], id[I(i - 1, j, k)], o); }
  return { pos: new Float32Array(pos), tri: new Uint32Array(tri) };
}

const KIND = {
  cat: { cute: 1, leg: 1.1, body: 0.86, head: 1.17, neck: 0.92, nk: 0.96, ear: 0.9, eye: 1.09, eyeX: 2.4, eyeY: 30.85, muzzle: 0, mw: 1, tail: 1, tw: 1.3, wide: 0.96, fat: 0.97, bone: 0.96, tris: 9000, step: 0.22 },
  kitten: { cute: 1, leg: 0.76, body: 0.58, head: 1.2, neck: 0.7, nk: 0.86, ear: 0.82, eye: 1.12, eyeX: 2.45, eyeY: 30.55, muzzle: -0.35, mw: 0.85, tail: 0.56, tw: 0.95, wide: 0.86, fat: 0.86, bone: 0.92, tris: 4600, step: 0.26 },
  dog: { leg: 1.12, body: 1.02, head: 1.12, neck: 1.18, nk: 1.12, ear: 1, eye: 0.62, eyeX: 2.3, muzzle: 3.4, muzzleDown: 0.5, mw: 1.18, tail: 0.75, tw: 0.95, wide: 1.05, fat: 1.04, bone: 1.08, flop: true, tris: 5200, step: 0.28 },
};
async function build(name) {
  const o = KIND[name], t0 = Date.now(), M = sculpt(o), { J, P, field, dist, S } = M, lo = [-13, -0.6, J.tail6[2] - 8], hi = [13, J.head[1] + 13 * o.head, J.head[2] + 16 * o.head]; let { pos, tri } = mesh(field, lo, hi, o.step); const full = tri.length / 3;
  await MS.ready; const w = new Float32Array(pos.length / 3), N0 = pos.length / 3; for (let i = 0; i < N0; i++) w[i] = pos[i * 3 + 2] > J.head[2] - 2 && pos[i * 3 + 1] > J.head[1] - 6 ? 1 : 0;
  // keep the face and ears denser than the body
  const headTri = [], bodyTri = []; for (let i = 0; i < tri.length; i += 3) (w[tri[i]] + w[tri[i + 1]] + w[tri[i + 2]] > 1 ? headTri : bodyTri).push(tri[i], tri[i + 1], tri[i + 2]);
  const S1 = MS.simplify(new Uint32Array(headTri), pos, 3, Math.floor(o.tris * 0.42) * 3, 1, ['LockBorder'])[0], S2 = MS.simplify(new Uint32Array(bodyTri), pos, 3, Math.floor(o.tris * 0.58) * 3, 1, ['LockBorder'])[0]; tri = new Uint32Array([...S1, ...S2]);
  const map = new Int32Array(N0).fill(-1); let n = 0; for (let i = 0; i < tri.length; i++) { if (map[tri[i]] < 0) map[tri[i]] = n++; } const p2 = new Float32Array(n * 3); for (let i = 0; i < N0; i++) if (map[i] >= 0) p2.set(pos.subarray(i * 3, i * 3 + 3), map[i] * 3); pos = p2; tri = tri.map((v) => map[v]);
  const nor = new Int8Array(n * 4), flow = new Int8Array(n * 4), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), col = new Uint8Array(n * 4), E = 0.12, bi = Object.fromEntries(BONES.map((b, i) => [b, i]));
  const dirs = {}; const D = (a, b) => { const v = sub(b, a); return mul(v, 1 / len(v)); }; for (const b of BONES) dirs[b] = [0, -0.25, -1]; for (const s of ['L', 'R']) { for (const l of ['F', 'H']) { dirs[l + s + 'a'] = [0, -0.9, l === 'F' ? -0.5 : -0.55]; dirs[l + s + 'b'] = [0, -1, -0.15]; dirs[l + s + 'c'] = [0, -0.6, 0.6]; } dirs['ear' + s] = [0, 1, -0.2]; } dirs.head = [0, 0.1, -1]; dirs.neck = [0, -0.8, -0.8];
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let g = [field(x + E, y, z) - field(x - E, y, z), field(x, y + E, z) - field(x, y - E, z), field(x, y, z + E) - field(x, y, z - E)]; g = mul(g, 1 / (len(g) || 1)); nor.set(g.map((v) => Math.round(v * 127)), i * 4);
    const by = {}; for (const p of P) { const d = dist(p, x, y, z); by[p.b] = Math.min(by[p.b] ?? 1e9, d); } let e = Object.entries(by).map(([b, d]) => [bi[b], Math.max(d, 0) + 0.35, b]); const m = Math.min(...e.map((q) => q[1])); const side = x > 0 ? 'R' : 'L'; // joints never pull on the other side of the body
    e = e.filter((q) => !(q[2].length === 3 && q[2][1] === side)).map((q) => [q[0], (m / q[1]) ** (q[2].startsWith('ear') || q[2] === 'head' ? 4 : 2.6), q[2]]).sort((a, b) => b[1] - a[1]).slice(0, 4); const T = e.reduce((s, q) => s + q[1], 0); let left = 255; const W = e.map((q) => Math.round((q[1] / T) * 255)); W[0] += 255 - W.reduce((a, b) => a + b, 0); e.forEach((q, k) => { si[i * 4 + k] = q[0]; sw[i * 4 + k] = W[k]; });
    let fl = [0, 0, 0]; e.forEach((q) => { fl = add(fl, mul(dirs[q[2]], q[1] / T)); }); const dt = fl[0] * g[0] + fl[1] * g[1] + fl[2] * g[2]; fl = sub(fl, mul(g, dt)); const ll = len(fl); if (ll > 0.01) fl = mul(fl, 1 / Math.max(ll, 0.3)); flow.set(fl.map((v) => Math.round(cl(v, -1, 1) * 127)), i * 4);
    // paint: fur length, light underside, inside of the ear, bare skin
    const top = e[0][2], hw = e.filter((q) => ['head', 'earL', 'earR'].includes(q[2])).reduce((s, q) => s + q[1], 0) / T, leg = e.filter((q) => q[2].length === 3).reduce((s, q) => s + q[1], 0) / T, tail = e.filter((q) => q[2].startsWith('tail')).reduce((s, q) => s + q[1], 0) / T, ear = e.filter((q) => q[2].startsWith('ear')).reduce((s, q) => s + q[1], 0) / T;
    const q = [(x / o.head), (y - J.head[1]) / o.head + 30.6, (z - J.head[2]) / o.head + 20.6 - (o.muzzle || 0)]; const nose = P.find((p) => p.nose), nd = Math.hypot((x - nose.c[0]) / nose.r[0], (y - nose.c[1] - 0.1) / nose.r[1], (z - nose.c[2]) / nose.r[2]), bare = 1 - sm(1.12, 1.4, nd); const inner = ear > 0.5 && !o.flop ? sm(0.2, 0.6, g[2] * 0.9 + g[0] * Math.sign(x) * 0.25) * sm(33.6, 35, q[1]) : 0;
    let fur = mix(1, 0.4, leg); fur = mix(fur, 0.36, hw * sm(19, 25.5, q[2])); fur = mix(fur, 0.2, sm(25.4, 27, q[2]) * hw); fur = mix(fur, 0.2, ear); fur = mix(fur, 1.05, tail); if (top.endsWith('c') && leg > 0.6) fur = 0.2; fur *= 1 - bare; for (const s of S) fur *= mix(o.cute ? 0.02 : 0.25, 1, sm(s.r * 1.02, s.r * 1.6, Math.hypot(x - s.c[0], y - s.c[1], z - s.c[2])));
    const chestLow = sm(0.1, -0.75, g[1]) * (1 - leg * 0.7) * (1 - hw) * (1 - tail) * sm(J.pelvis[2] - 6, J.pelvis[2] - 1, z); const muzzle = o.cute ? hw * Math.max(sm(29.7, 28.9, q[1]) * sm(23.2, 24.8, q[2]) * sm(3.6, 2.4, Math.abs(q[0])), sm(1.1, 0.5, Math.abs(q[0])) * sm(24.9, 25.8, q[2]) * sm(30.6, 29.9, q[1])) : hw * sm(29.9, 28.7, q[1]) * sm(23.4, 25.4, q[2]), bib = (1 - hw) * sm(J.neck[2] - 2, J.neck[2] + 3, z) * sm(0.15, 0.7, g[2] - g[1] * 0.5) * (1 - leg * 0.6), sock = leg * sm(3.4, 2.2, y); const pale = cl(Math.max(chestLow, muzzle, bib, sock * 0.8));
    col.set([Math.round(cl(fur / 1.1) * 255), Math.round(pale * 255), Math.round(inner * 255), Math.round(bare * 255)], i * 4);
  }
  // reorder nothing: write header + buffers, positions as 16-bit
  const q = new Int16Array(n * 4), K = 32767 / 90; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) q[i * 4 + k] = Math.round(pos[i * 3 + k] * K); const ix = new Uint16Array(tri); if (n > 65535) throw new Error('too many');
  const head = { n, tris: ix.length / 3, bones: BONES, scale: 0.9, joints: Object.fromEntries(Object.entries(J).map(([k, v]) => [k, v.map((c) => +(c / 100).toFixed(5))])), tailEnd: M.tailEnd.map((c) => c / 100), eyes: [1, -1].map((s) => M.eyeAt(s).map((c) => +(c / 100).toFixed(5))), eyeR: M.eyeR / 100, headS: o.head, nose: P.find((p) => p.nose).c.map((c) => +(c / 100).toFixed(5)), pad: M.h(1.9, 28.6 - (o.muzzleDown || 0), 26.3 + o.muzzle).map((c) => c / 100) };
  let hj = JSON.stringify(head); while ((hj.length + 4) % 4) hj += ' '; const hb = Buffer.from(hj), hl = Buffer.alloc(4); hl.writeUInt32LE(hb.length); const parts = [hl, hb, ...[q, nor, flow, si, sw, col, ix].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength))]; const buf = Buffer.concat(parts); writeFileSync(new URL(`../public/marmalade/gfx/${name}.bin`, import.meta.url), buf); console.log(name, 'verts', n, 'tris', head.tris, 'from', full, (buf.length / 1024) | 0, 'KB', Date.now() - t0, 'ms');
}
if (process.argv[1].endsWith('critters.mjs')) await Promise.all((process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(KIND)).map(build));
