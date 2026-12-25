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
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.clearRect(0, 0, S, S);
  for (let i = 0; i < 520; i++) { const an = rnd() * 6.283, r = Math.sqrt(rnd()) * S * 0.45 * (0.78 + 0.22 * Math.sin(an * 5 + 1)), x = S / 2 + Math.cos(an) * r, y = S / 2 + Math.sin(an) * r, v = 60 + ((i / 520) * 95 + rnd() * 70), l = 7 + rnd() * 7; g.save(); g.translate(x, y); g.rotate(rnd() * 6.283); g.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`; g.beginPath(); g.ellipse(0, 0, l, l * 0.48, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); }
  const d = g.getImageData(0, 0, S, S); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) d.data[i] = d.data[i + 1] = d.data[i + 2] = 90; // no dark fringe in the mip levels
  const t = new THREE.DataTexture(new Uint8Array(d.data.buffer), S, S); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; t.needsUpdate = true; return t;
}
/** Low car: +z is the nose. */
export function carGeo() {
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
