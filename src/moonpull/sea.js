// The sea: shallow water flowing over the planet's net of points, pulled about by the moon.
import { clamp } from './vec.js';
export const G = 3.2, RISE = 0.092, WIDE = 0.34, DIP = 0.026, DIPAT = 0.86, DIPW = 0.27;
/** How far the moon lifts the sea at angle a from the place under it: a hill close by, a drained ring around it. */
export const lift = (a) => RISE * Math.exp(-((a / WIDE) ** 2)) - DIP * Math.exp(-(((a - DIPAT) / DIPW) ** 2));
const LUT = new Float32Array(1026); for (let i = 0; i < 1026; i++) LUT[i] = lift(Math.acos(clamp(i / 512 - 1, -1, 1)));
export class Sea {
  constructor(ball, bed, level = 0) { this.b = ball; this.bed = bed; const n = ball.n; this.h = new Float32Array(n); this.f = new Float32Array(ball.ne); this.p = new Float32Array(n); this.top = new Float32Array(n); this.out = new Float32Array(n); this.foam = new Float32Array(n); this.was = new Float32Array(n); this.surf = new Float32Array(n); this.w = ball.el.map((l) => l / Math.sqrt(3)); this.g = ball.el.map((l) => G / l); this.ia = ball.area.map((a) => 1 / a); for (let i = 0; i < n; i++) this.h[i] = this.was[i] = Math.max(0, level - bed[i]); this.fill = this.volume(); this.shape(1); }
  volume() { let s = 0; for (let i = 0; i < this.b.n; i++) s += this.h[i] * this.b.area[i]; return s; }
  /** One frame: the pull is worked out once, then the water moves in small safe steps. moons: [{ p, pull }] */
  step(dt, moons) {
    const { b, bed, h, p, top, foam, was } = this, P = b.pos, n = b.n; p.fill(0);
    for (const m of moons) { if (Math.abs(m.pull) < 0.002) continue; const [x, y, z] = m.p, k = m.pull; for (let i = 0, j = 0; i < n; i++, j += 3) { const v = (P[j] * x + P[j + 1] * y + P[j + 2] * z + 1) * 512, q = v < 0 ? 0 : v | 0; p[i] += k * (LUT[q] + (LUT[q + 1] - LUT[q]) * (v - q)); } }
    const sub = Math.max(1, Math.ceil(dt * 59)), d = dt / sub; for (let s = 0; s < sub; s++) this.flow(d);
    const fk = Math.exp(-dt * 0.9); for (let i = 0; i < n; i++) { const v = Math.abs(h[i] - was[i]) / dt; was[i] = h[i]; const wet = h[i] > 0.0015, up = wet ? clamp((v - 0.075) * 5) : 0; foam[i] = Math.max(foam[i] * fk, up); } this.shape(dt);
  }
  flow(dt) {
    const { b, bed, h, f, p, top, out, w, g, ia } = this, { ea, eb, n, ne } = b, damp = Math.exp(-dt * 0.55);
    for (let i = 0; i < n; i++) { top[i] = bed[i] + h[i]; out[i] = 0; }
    for (let e = 0; e < ne; e++) {
      const a = ea[e], c = eb[e], ta = top[a], tc = top[c], hi = ta > tc ? ta : tc, lo = bed[a] > bed[c] ? bed[a] : bed[c]; let d = hi - lo;
      if (d <= 1e-5) { f[e] = 0; continue; } if (d > 0.115) d = 0.115;
      let q = f[e] * damp + dt * g[e] * d * (ta - p[a] - tc + p[c]); const m = d * 0.95; q = q > m ? m : q < -m ? -m : q; if (d < 0.008) q *= 1 - dt * 5; f[e] = q; if (q > 0) out[a] += q * w[e]; else out[c] -= q * w[e];
    }
    for (let i = 0; i < n; i++) { const o = out[i] * dt * ia[i]; out[i] = o > h[i] ? h[i] / o : 1; }
    for (let e = 0; e < ne; e++) { let q = f[e]; if (q === 0) continue; const a = ea[e], c = eb[e], k = q > 0 ? out[a] : out[c]; if (k < 1) f[e] = q *= k; const v = q * w[e] * dt; h[a] -= v * ia[a]; h[c] += v * ia[c]; }
    for (let i = 0; i < n; i++) if (h[i] < 0) h[i] = 0;
  }
  /** The surface to draw. Under dry land it carries on level from the nearest water, so shorelines come out clean. */
  shape() { const { b, bed, h, surf } = this, { adj, deg, n } = b; for (let i = 0; i < n; i++) { if (h[i] > 0.0012) { surf[i] = bed[i] + h[i]; continue; } let s = 0, c = 0; for (let k = 0, j = i * 6; k < deg[i]; k++) { const q = adj[j + k]; if (h[q] > 0.0012) { s += bed[q] + h[q]; c++; } } const lo = bed[i] - 0.0022; surf[i] = c ? Math.min(lo, s / c) : lo - 0.002; } }
  /** Which way and how fast the water runs at point i. */
  run(i) { const { b, f } = this, P = b.pos; let x = 0, y = 0, z = 0; for (let k = 0; k < b.deg[i]; k++) { const e = b.ade[i * 6 + k], a = b.ea[e], c = b.eb[e], q = f[e] / b.el[e]; x += q * (P[c * 3] - P[a * 3]); y += q * (P[c * 3 + 1] - P[a * 3 + 1]); z += q * (P[c * 3 + 2] - P[a * 3 + 2]); } const m = 2 / b.deg[i] / Math.max(0.012, this.h[i]); return [x * m, y * m, z * m]; }
}
