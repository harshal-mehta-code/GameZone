import * as THREE from 'three';
let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const geo = (P, N, extra) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); for (const [k, a, n] of extra || []) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g; };

/** A broadleaf crown from crossed leaf cards. Normals point out of the crown so it lights like a volume. */
export function treeGeo() {
  const P = [], N = [], T = [], K = [], c = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3();
  const card = (x, y, z, s) => { c.set(x, y, z); n.set(rnd() - 0.5, (rnd() - 0.5) * 0.9, rnd() - 0.5).normalize(); a.set(-n.z, 0, n.x).normalize(); b.crossVectors(n, a); const an = rnd() * 6.28, A = a.clone().multiplyScalar(Math.cos(an)).addScaledVector(b, Math.sin(an)), B = b.clone().multiplyScalar(Math.cos(an)).addScaledVector(a, -Math.sin(an)); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { q.copy(c).addScaledVector(A, u * s).addScaledVector(B, v * s); P.push(q.x, q.y, q.z); q.y -= 0.62; q.normalize(); N.push(q.x, q.y, q.z); T.push(u * 0.5 + 0.5, v * 0.5 + 0.5); K.push(0); } };
  for (let i = 0; i < 15; i++) { const h = i / 14, an = i * 2.4, r = Math.sin(0.35 + h * 2.45) * 0.36; card(Math.cos(an) * r, 0.36 + h * 0.62, Math.sin(an) * r, 0.31 + rnd() * 0.08); } card(0, 0.72, 0, 0.42); card(0, 0.6, 0, 0.42);
  for (let i = 0; i < 5; i++) { const A = (i / 5) * 6.283, B = ((i + 1) / 5) * 6.283, p = (t, r, y) => { P.push(Math.cos(t) * r, y, Math.sin(t) * r); N.push(Math.cos(t), 0, Math.sin(t)); T.push(0, 0); K.push(1); }; p(A, 0.04, -0.06); p(A, 0.025, 0.55); p(B, 0.04, -0.06); p(B, 0.04, -0.06); p(A, 0.025, 0.55); p(B, 0.025, 0.55); }
  return geo(P, N, [['uv', T, 2], ['aK', K, 1]]);
}
export const blobGeo = () => { const g = new THREE.IcosahedronGeometry(0.46, 0); g.scale(1, 0.95, 1); g.translate(0, 0.64, 0); return g; };
export function leafTexture() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.clearRect(0, 0, S, S);
  // sprigs of leaves, each about 10 cm long on a full-grown tree, darker ones underneath
  for (let i = 0; i < 330; i++) {
    const an = rnd() * 6.283, r = Math.sqrt(rnd()) * S * 0.44 * (0.76 + 0.24 * Math.sin(an * 5 + 1)), x = S / 2 + Math.cos(an) * r, y = S / 2 + Math.sin(an) * r, dir = an + (rnd() - 0.5) * 2, v0 = 52 + (i / 330) * 100, L = 20 + rnd() * 18;
    for (let k = 0; k < 13; k++) { const f = k / 12, sd = k & 1 ? 1 : -1, l = 5.5 + rnd() * 3.5, v = v0 + rnd() * 62; g.save(); g.translate(x + Math.cos(dir) * L * f, y + Math.sin(dir) * L * f); g.rotate(dir + sd * (0.55 + rnd() * 0.6)); g.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.8, -l * 0.75, l * 2, 0); g.quadraticCurveTo(l * 0.8, l * 0.75, 0, 0); g.fill(); g.restore(); }
  }
  const d = g.getImageData(0, 0, S, S); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) d.data[i] = d.data[i + 1] = d.data[i + 2] = 90; // no dark fringe in the mip levels
  const t = new THREE.DataTexture(new Uint8Array(d.data.buffer), S, S); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; t.needsUpdate = true; return t;
}
/** Contact shadow under a car. */
export const carPad = () => geo([-1.15, 0.03, -2.6, 1.15, 0.03, 2.6, 1.15, 0.03, -2.6, -1.15, 0.03, -2.6, -1.15, 0.03, 2.6, 1.15, 0.03, 2.6], new Array(6).fill([0, 1, 0]).flat(), [['aP', new Array(6).fill(6), 1]]);
/** Close-up car, 4.5 m long: a smooth lofted body, glasshouse, round wheels in dark arches. +z is the nose. */
export function carGeo() {
  const P = [], N = [], K = [], tri = (a, b, c, k, n) => { P.push(...a, ...b, ...c); if (n) N.push(...n[0], ...n[1], ...n[2]); else { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1; for (let i = 0; i < 3; i++) N.push(m[0] / l, m[1] / l, m[2] / l); } K.push(k, k, k); };
  // stations from tail to nose: z, half width, belt height, roof height, roof half width
  const R = [[-2.24, 0.7, 0.66, 0.68, 0.6], [-2.14, 0.84, 0.86, 0.92, 0.7], [-1.72, 0.89, 0.93, 1.02, 0.72], [-1.02, 0.9, 0.93, 1.38, 0.6], [-0.35, 0.9, 0.92, 1.45, 0.6], [0.3, 0.9, 0.91, 1.42, 0.6], [1.08, 0.9, 0.89, 0.98, 0.74], [1.7, 0.88, 0.8, 0.88, 0.7], [2.08, 0.82, 0.67, 0.73, 0.62], [2.26, 0.68, 0.52, 0.54, 0.52]];
  const row = ([z, w, b, t, r]) => [[w * 0.93, 0.24, z], [w, 0.46, z], [w * 0.99, b, z], [r + (t - b < 0.15 ? 0.06 : 0.02), t - 0.05, z], [r * 0.7, t, z], [0, t + 0.02, z]], G = R.map(row), nr = G.map((g, i) => g.map((q, j) => { const a = G[Math.max(0, i - 1)][j], b = G[Math.min(G.length - 1, i + 1)][j], c = g[Math.max(0, j - 1)], d = j === 5 ? [-g[4][0], g[4][1], g[4][2]] : g[j + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1, s = m[0] * q[0] + m[1] * (q[1] - 0.6) < 0 ? -1 / l : 1 / l; return [m[0] * s, m[1] * s, m[2] * s]; }));
  const mx = (p) => [-p[0], p[1], p[2]];
  for (let i = 0; i < G.length - 1; i++) for (let j = 0; j < 5; j++) {
    const cabin = R[i][3] - R[i][2] > 0.2 || R[i + 1][3] - R[i + 1][2] > 0.2, roof = R[i][3] > 1.3 && R[i + 1][3] > 1.3, k = cabin && (j === 2 || (j > 2 && !roof)) ? 1 : 0, a = G[i][j], b = G[i][j + 1], c = G[i + 1][j + 1], d = G[i + 1][j], n = k ? null : [nr[i][j], nr[i][j + 1], nr[i + 1][j + 1], nr[i + 1][j]];
    tri(a, b, c, k, n && [n[0], n[1], n[2]]); tri(a, c, d, k, n && [n[0], n[2], n[3]]); tri(mx(a), mx(c), mx(b), k, n && [mx(n[0]), mx(n[2]), mx(n[1])]); tri(mx(a), mx(d), mx(c), k, n && [mx(n[0]), mx(n[3]), mx(n[2])]);
  }
  const q4 = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
  // flat ends in level strips, the lowest one a dark intake
  for (const g of [G[0], G[G.length - 1]]) for (let j = 0; j < 5; j++) { const a = [0, g[j][1], g[j][2]], b = [0, g[j + 1][1], g[j + 1][2]], f = j ? 0 : 6; q4(a, g[j], g[j + 1], b, f); q4(a, mx(g[j]), mx(g[j + 1]), b, f); }
  q4([-0.84, 0.24, -2.2], [0.84, 0.24, -2.2], [0.84, 0.24, 2.2], [-0.84, 0.24, 2.2], 4);
  for (const s of [-1, 1]) {
    q4([s * 0.42, 0.6, 2.24], [s * 0.72, 0.6, 2.13], [s * 0.72, 0.71, 2.08], [s * 0.42, 0.69, 2.2], 2); q4([s * 0.44, 0.68, -2.26], [s * 0.76, 0.68, -2.2], [s * 0.76, 0.84, -2.17], [s * 0.44, 0.84, -2.22], 3);
    q4([s * 0.98, 0.96, 0.78], [s * 0.98, 1.06, 0.78], [s * 0.86, 1.06, 0.86], [s * 0.86, 0.96, 0.86], 0);
    q4([s * 0.905, 0.9, -0.38], [s * 0.905, 0.9, -0.3], [s * 0.64, 1.4, -0.3], [s * 0.64, 1.4, -0.38], 5);
    for (const z of [-1.36, 1.36]) { const n = 12, X = s * 0.905, disc = (r, x, k) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28319, b = ((i + 1) / n) * 6.28319; tri([x, 0.33, z], [x, 0.33 + Math.sin(a) * r, z + Math.cos(a) * r], [x, 0.33 + Math.sin(b) * r, z + Math.cos(b) * r], k); } }; disc(0.41, X - s * 0.002, 6); disc(0.33, X + s * 0.012, 4); disc(0.21, X + s * 0.018, 5); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28319, b = ((i + 1) / n) * 6.28319, p = (t, x) => [x, 0.33 + Math.sin(t) * 0.33, z + Math.cos(t) * 0.33]; q4(p(a, X + s * 0.012), p(b, X + s * 0.012), p(b, X - s * 0.2), p(a, X - s * 0.2), 4); } }
  }
  return geo(P, N, [['aP', K, 1]]);
}
/** Far-away car. +z is the nose. */
export function carLow() {
  const P = [], N = [], K = [], quad = (a, b, c, d, k) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (const p of [a, b, c, a, c, d]) { P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); K.push(k); } };
  // side profile lofted across the width: [z, y, half width]
  const lower = [[-2.2, 0.35, 0.82], [-2.25, 0.8, 0.84], [-1.5, 0.98, 0.86], [1.0, 0.92, 0.86], [2.1, 0.72, 0.8], [2.25, 0.4, 0.78]], cab = [[-1.75, 0.96, 0.8], [-1.05, 1.42, 0.62], [0.15, 1.45, 0.62], [1.05, 0.92, 0.78]];
  const loft = (s, kf) => { for (let i = 0; i < s.length - 1; i++) { const a = s[i], b = s[i + 1]; quad([-a[2], a[1], a[0]], [-b[2], b[1], b[0]], [b[2], b[1], b[0]], [a[2], a[1], a[0]], kf(i)); } };
  loft(lower, () => 0); loft(cab, (i) => (i === 1 ? 0 : 1));
  for (const s of [-1, 1]) { const f = (a, b, c, d, k) => (s > 0 ? quad(a, b, c, d, k) : quad(d, c, b, a, k)); for (let i = 1; i < 4; i++) { const a = lower[i], b = lower[i + 1]; f([s * a[2], 0.3, a[0]], [s * a[2], a[1], a[0]], [s * b[2], b[1], b[0]], [s * b[2], 0.3, b[0]], 0); } const [a, b, c, d] = cab; f([s * a[2], a[1], a[0]], [s * b[2], b[1], b[0]], [s * c[2], c[1], c[0]], [s * d[2], d[1], d[0]], 1);
    for (const z of [-1.35, 1.35]) f([s * 0.88, 0, z - 0.33], [s * 0.88, 0.62, z - 0.33], [s * 0.88, 0.62, z + 0.33], [s * 0.88, 0, z + 0.33], 4);
    quad([s * 0.5 - 0.2, 0.52, 2.27], [s * 0.5 + 0.2, 0.52, 2.27], [s * 0.5 + 0.2, 0.68, 2.2], [s * 0.5 - 0.2, 0.68, 2.2], 2); quad([s * 0.55 + 0.2, 0.62, -2.28], [s * 0.55 - 0.2, 0.62, -2.28], [s * 0.55 - 0.2, 0.78, -2.28], [s * 0.55 + 0.2, 0.78, -2.28], 3); }
  return geo(P, N, [['aP', K, 1]]);
}
