// The planet's skin: an even net of points over a sphere, with who-touches-whom, shared by land and sea.
import { norm } from './vec.js';
const cache = {};
export function ball(level = 6) {
  if (cache[level]) return cache[level];
  const f = (1 + Math.sqrt(5)) / 2; let V = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]].map(norm);
  let F = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let l = 0; l < level; l++) {
    const mid = new Map(), m = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let i = mid.get(k); if (i === undefined) { i = V.length; V.push(norm([V[a][0] + V[b][0], V[a][1] + V[b][1], V[a][2] + V[b][2]])); mid.set(k, i); } return i; }, N = [];
    for (let i = 0; i < F.length; i += 3) { const a = F[i], b = F[i + 1], c = F[i + 2], x = m(a, b), y = m(b, c), z = m(c, a); N.push(a, x, z, b, y, x, c, z, y, x, y, z); } F = N;
  }
  const n = V.length, pos = new Float32Array(n * 3); V.forEach((v, i) => pos.set(v, i * 3));
  const ne = (F.length / 2) | 0, ea = new Uint32Array(ne), eb = new Uint32Array(ne), el = new Float32Array(ne), area = new Float32Array(n), adj = new Int32Array(n * 6).fill(-1), ade = new Int32Array(n * 6).fill(-1), deg = new Uint8Array(n); let e = 0;
  for (let i = 0; i < F.length; i += 3) for (let k = 0; k < 3; k++) { const a = F[i + k], b = F[i + ((k + 1) % 3)]; if (a > b) continue; const d = Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]); ea[e] = a; eb[e] = b; el[e] = d; const s = (d * d) / (4 * Math.sqrt(3)); area[a] += s; area[b] += s; adj[a * 6 + deg[a]] = b; ade[a * 6 + deg[a]++] = e; adj[b * 6 + deg[b]] = a; ade[b * 6 + deg[b]++] = e; e++; }
  const B = { level, n, ne, pos, idx: new Uint32Array(F), ea, eb, el, area, adj, ade, deg, at: (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]],
    /** Index of the point nearest p, walking from a guess. */
    near(p, i = 0) { let best = pos[i * 3] * p[0] + pos[i * 3 + 1] * p[1] + pos[i * 3 + 2] * p[2]; for (;;) { let j = -1; for (let k = 0; k < deg[i]; k++) { const q = adj[i * 6 + k], d = pos[q * 3] * p[0] + pos[q * 3 + 1] * p[1] + pos[q * 3 + 2] * p[2]; if (d > best) { best = d; j = q; } } if (j < 0) return i; i = j; } },
    /** Smoothly blends the values of field f around p; i is the nearest point. */
    mix(f, p, i) { let w = 0, s = 0; const R = 0.0006; for (let k = -1; k < deg[i]; k++) { const q = k < 0 ? i : adj[i * 6 + k], x = pos[q * 3] - p[0], y = pos[q * 3 + 1] - p[1], z = pos[q * 3 + 2] - p[2], g = Math.max(0, R - x * x - y * y - z * z), v = g * g + 1e-12; w += v; s += v * f[q]; } return s / w; },
    /** Slope of field f at point i, along the ground. */
    slope(f, i) { let x = 0, y = 0, z = 0; for (let k = 0; k < deg[i]; k++) { const q = adj[i * 6 + k], l = el[ade[i * 6 + k]], d = (f[q] - f[i]) / (l * l); x += d * (pos[q * 3] - pos[i * 3]); y += d * (pos[q * 3 + 1] - pos[i * 3 + 1]); z += d * (pos[q * 3 + 2] - pos[i * 3 + 2]); } const m = 2 / deg[i]; return [x * m, y * m, z * m]; } };
  return (cache[level] = B);
}
