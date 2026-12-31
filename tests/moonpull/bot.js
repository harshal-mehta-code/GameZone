// A patient player: finds a way by sea for the most urgent boat and holds the moon just ahead of it.
import { ang, toward, step, slerp, norm, add } from '../../src/moonpull/vec.js';
import { DIPAT } from '../../src/moonpull/sea.js';
export class Bot {
  constructor(g, { lag = 0.12 } = {}) { this.g = g; this.t = 0; this.lag = lag; this.wait = 0; this.map = new Map(); }
  /** Distance to a harbour from everywhere, counting sand and villages as slow going. */
  field(port) {
    const g = this.g, B = g.B; let D = this.map.get(port); if (D) return D; D = new Float32Array(B.n).fill(1e9); const cost = new Float32Array(B.n); for (let i = 0; i < B.n; i++) { const b = g.P.bed[i]; let c = b < -0.03 ? 1 : b < 0 ? 1.7 : b < 0.03 ? 4 : b < 0.05 ? 12 : 60; const p = B.at(i); for (const v of g.villages) { const a = ang(v.p, p); if (a < 0.32) c += 7 * (1 - a / 0.32); } cost[i] = c; }
    const s = B.near(port.dock); D[s] = 0; const Q = [[0, s]], push = (x) => { Q.push(x); let i = Q.length - 1; while (i) { const j = (i - 1) >> 1; if (Q[j][0] <= Q[i][0]) break; [Q[i], Q[j]] = [Q[j], Q[i]]; i = j; } }, pop = () => { const t = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= Q.length) break; if (k + 1 < Q.length && Q[k + 1][0] < Q[k][0]) k++; if (Q[i][0] <= Q[k][0]) break; [Q[i], Q[k]] = [Q[k], Q[i]]; i = k; } } return t; };
    while (Q.length) { const [d, i] = pop(); if (d > D[i] + 1e-4) continue; for (let k = 0; k < B.deg[i]; k++) { const j = B.adj[i * 6 + k], v = d + B.el[B.ade[i * 6 + k]] * (cost[i] + cost[j]) * 0.5; if (v < D[j]) { D[j] = v; push([v, j]); } } } this.map.set(port, D); return D;
  }
  ahead(b, dist) { const B = this.g.B, D = this.field(b.port); let i = B.near(b.p, b.i), p = b.p; while (ang(b.p, B.at(i)) < dist) { let n = i; for (let k = 0; k < B.deg[i]; k++) { const j = B.adj[i * 6 + k]; if (D[j] < D[n]) n = j; } if (n === i) break; i = n; } return B.at(i); }
  act() {
    const g = this.g, m = g.moon, hold = (p) => { m.to = p; m.down = true; }; if (g.villages.some((v) => v.wet > 0.6)) { m.down = false; return; }
    const f = g.fires.find((q) => q.lit && !q.out && !q.gone && q.burn > 0.1); if (f && (f.burn > 0.35 || !g.boats.some((b) => b.state === 'sail' && b.life < 25))) return hold(f.p);
    const boats = g.boats.filter((b) => b.state === 'sail');
    const q = g.monsters.find((x) => x.state === 'swim' && x.near < 0.4); if (q) { if (q.ground) { m.down = false; return; } const shore = g.P.isles.filter((s) => !g.villages.some((v) => ang(v.p, s.p) < s.r + 0.08)).sort((a, b) => ang(a.p, q.p) - ang(b.p, q.p))[0]; if (shore && ang(shore.p, q.p) < 0.9) { if (g.B.mix(g.P.bed, q.p, q.i) > 0.006) { m.down = false; return; } return hold(step(q.p, toward(q.p, shore.p), Math.min(0.26, ang(q.p, shore.p)))); } }
    const w = g.walks.find((s) => !s.home); if (w && !boats.some((b) => b.life < 28)) { const c = step(w.w.from, w.w.t, w.w.L / 2); if (!this.side || this.walk !== w) { this.walk = w; let best = null, bs = 1e9; for (let a = 0; a < 24; a++) { const u = toward(c, step(c, w.w.t, 0.1)), n = [c[1] * u[2] - c[2] * u[1], c[2] * u[0] - c[0] * u[2], c[0] * u[1] - c[1] * u[0]], d = norm(add([u[0] * Math.cos(a / 3.82), u[1] * Math.cos(a / 3.82), u[2] * Math.cos(a / 3.82)], n, Math.sin(a / 3.82))), p = step(c, d, DIPAT); let s = Math.abs(Math.cos(a / 3.82)) * 2; for (const v of g.villages) if (ang(v.p, p) < 0.4) s += 5; if (s < bs) { bs = s; best = p; } } this.side = best; } return hold(this.side); }
    if (!boats.length) { m.down = false; return; } if (!boats.includes(this.b)) this.b = boats.slice().sort((a, b) => a.life - b.life)[0]; const b = this.b, i = g.B.near(b.p, b.i), onBar = g.P.bed[i] > -0.03, a = this.ahead(b, onBar || g.P.bed[g.B.near(this.ahead(b, 0.12))] > -0.02 ? 0.1 : 0.24); hold(a);
  }
  /** Plays to the end and says how it went. */
  static play(g, o) { const b = new Bot(g, o), dt = 1 / 60; let n = 0; while (!g.over && g.t < 400) { if (n++ % 6 === 0) b.act(); g.update(dt); if (o?.on) o.on(g); else g.ev.length = 0; } return { over: g.over, t: Math.round(g.t), lost: g.lost, home: g.home, score: g.score, why: g.why, stoned: g.stoned, pearls: g.pearls.filter((p) => p.got).length, tasks: g.tasks }; }
}
