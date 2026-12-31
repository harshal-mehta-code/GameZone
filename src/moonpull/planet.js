// Shapes a little planet from a short recipe: islands, sandbars, atolls, and good spots for everything that lives there.
import { ball } from './ball.js';
import { rng, noise3, smooth, clamp, ang, toward, step, heading, place, lerp, add, mul } from './vec.js';
export const COLORS = ['gold', 'rose', 'jade'];
export const DEEP = -0.095, BAR = -0.0115;
/** recipe: { seed, isles, spread, ports, villages, fires, walls, paths, krakens, pearls, size } */
export function makePlanet(o, level = 6) { for (let t = 0; t < 60; t++) { const p = attempt(o, (o.seed || 1) * 97 + t * 7919, level); if (p) return p; } throw new Error('no planet for ' + JSON.stringify(o)); }
function attempt(o, seed, level) {
  const r = rng(seed), B = ball(level), n1 = noise3(seed + 5), n2 = noise3(seed + 11), front = place(0, 0), spread = o.spread ?? 1, isles = [];
  // Islands: first the ones a sandbar joins, then the rest with room to sail between.
  const free = (p, rad, gap = 0.2) => isles.every((i) => ang(i.p, p) > i.r + rad + gap);
  const spot = () => { const q = Math.acos(lerp(1, Math.cos(spread), r())); return step(front, heading(front, r() * 6.283), q); };
  const paths = []; for (let k = 0; k < (o.paths || 0); k++) { let ok = false; for (let t = 0; t < 60 && !ok; t++) { const p = spot(), q = step(p, heading(p, r() * 6.283), r.range(0.46, 0.54)); if (!free(p, 0.15) || !free(q, 0.15) || ang(q, front) > spread + 0.25) continue; const a = { p, r: 0.135, h: 0.055, path: 1 }, b = { p: q, r: 0.145, h: 0.06, path: 1 }; isles.push(a, b); paths.push({ a, b }); ok = true; } if (!ok) return null; }
  for (let k = 0; k < o.isles; k++) { let ok = false; for (let t = 0; t < 80 && !ok; t++) { const p = spot(), rad = r.range(0.15, 0.24) * (o.size || 1); if (!free(p, rad)) continue; isles.push({ p, r: rad, h: r.range(0.075, 0.13) * (0.6 + rad * 2) }); ok = true; } if (!ok) return null; }
  // Scenery on the far side, so the planet is a whole world.
  for (let k = 0; k < (o.far ?? 5); k++) for (let t = 0; t < 30; t++) { const p = r.dir(), rad = r.range(0.12, 0.26); if (ang(p, front) < spread + 0.55 || !free(p, rad, 0.12)) continue; isles.push({ p, r: rad, h: r.range(0.06, 0.14), far: 1 }); break; }
  const main = isles.filter((i) => !i.path && !i.far), ports = [], walls = [];
  for (let k = 0; k < (o.ports || 1); k++) { const isle = main[k % main.length]; let a = r() * 6.283; for (const q of ports) if (q.isle === isle) a = q.a + 2.6; ports.push({ isle, a, c: k }); }
  for (let k = 0; k < (o.walls || 0) && k < ports.length; k++) walls.push({ port: ports[k] });
  const seg = (p, a, b) => { const L = ang(a, b), t = toward(a, b), x = Math.atan2(p[0] * t[0] + p[1] * t[1] + p[2] * t[2], p[0] * a[0] + p[1] * a[1] + p[2] * a[2]); return ang(p, step(a, t, clamp(x, 0, L))); };
  const bed = new Float32Array(B.n);
  for (const w of walls) { w.p = step(w.port.isle.p, heading(w.port.isle.p, w.port.a), w.port.isle.r + 0.13); w.r = 0.2; }
  for (let i = 0; i < B.n; i++) {
    const p = B.at(i), warp = n1([p[0] * 0.8 - p[1] * 0.6, p[0] * 0.48 + p[1] * 0.64 - p[2] * 0.6, p[0] * 0.36 + p[1] * 0.48 + p[2] * 0.8], 7.3, 4), rough = n2(p, 13, 3); let v = DEEP + n2(p, 3.1, 2) * 0.03;
    for (const s of isles) { const d = ang(p, s.p) * (1 + warp * 0.42) + warp * 0.03, t = d / s.r; if (t > 2.2) continue; const u = t < 1 ? s.h * Math.pow(1 - t * t, 0.85) * (1 + rough * 0.38 * smooth(1, 0.5, t)) + 0.001 : lerp(0.001, DEEP, smooth(1, 1 + 0.15 / s.r, t) ** 0.8); v = Math.max(v, u); }
    for (const w of walls) { const d = Math.abs(ang(p, w.p) * (1 + warp * 0.1) - w.r); const u = lerp(0.017 + rough * 0.008, DEEP, smooth(0.022, 0.085, d)); v = Math.max(v, u); }
    for (const w of paths) { const d = seg(p, w.a.p, w.b.p) + warp * 0.012; v = Math.max(v, lerp(BAR, DEEP, smooth(0.035, 0.12, d))); }
    bed[i] = v;
  }
  const at = (p) => B.mix(bed, p, B.near(p)), P = { spec: o, B, bed, at, isles, ports, paths, walls, villages: [], fires: [], pearls: [], trees: [], seed };
  // Pearls lie on little shelves of their own.
  for (let k = 0; k < (o.pearls || 0); k++) for (let t = 0; t < 60; t++) { const q = Math.acos(lerp(1, Math.cos(spread + 0.15), r())), p = step(front, heading(front, r() * 6.283), q); if (at(p) > -0.06 || P.pearls.some((x) => ang(x, p) < 0.4) || walls.some((w) => ang(w.p, p) < 0.34) || paths.some((w) => seg(p, w.a.p, w.b.p) < 0.22)) continue; for (let i = 0; i < B.n; i++) { const d = ang(B.at(i), p); if (d < 0.14) bed[i] = Math.max(bed[i], lerp(-0.0135, DEEP, smooth(0.035, 0.13, d))); } P.pearls.push(p); break; }
  // Harbours: walk from the hilltop to the sea.
  for (const h of ports) { const c = h.isle.p, t = heading(c, h.a); let land = null; for (let d = 0.03; d < 0.6; d += 0.008) { const p = step(c, t, d), v = at(p); if (v > 0.012) land = p; if (v < -0.04) { h.dock = p; break; } } if (!land || !h.dock || ang(land, h.dock) > 0.16) return null; h.light = land; }
  const near = (p) => ports.every((q) => ang(q.light, p) > 0.1) && P.villages.every((q) => ang(q.p, p) > 0.16) && P.fires.every((q) => ang(q.p, p) > 0.13);
  const site = (lo, hi, list) => { for (let t = 0; t < 400; t++) { const s = r.pick(list), p = step(s.p, heading(s.p, r() * 6.283), s.r * Math.sqrt(r()) * 0.95), v = at(p); if (v > lo && v < hi && near(p)) return p; } return null; };
  for (let k = 0; k < (o.villages || 0); k++) { const p = site(0.03, 0.043, main); if (!p) return null; const hs = []; for (let j = 0; j < 40 && hs.length < 3; j++) { const q = step(p, heading(p, j * 2.4 + r()), 0.03 + 0.012 * r()); if (Math.abs(at(q) - at(p)) < 0.012 && hs.every((x) => ang(x, q) > 0.035)) hs.push(q); } if (hs.length < 3) return null; P.villages.push({ p, houses: hs }); }
  for (let k = 0; k < (o.fires || 0); k++) { const p = site(0.036, 0.056, main); if (!p) return null; P.fires.push({ p }); }
  for (const w of paths) { const t = toward(w.a.p, w.b.p), L = ang(w.a.p, w.b.p); w.L = L; w.t = t; w.from = w.a.p; w.to = w.b.p; for (let d = 0; d <= L; d += 0.02) { const v = at(step(w.from, t, d)); if (v < -0.0175) return null; } if (at(w.from) < 0.03 || at(w.to) < 0.03) return null; }
  // Every boat needs a start in open water that is not already home.
  P.start = (rand, port, lo = 0.5, hi = 1.2) => { for (let t = 0; t < 300; t++) { const k = t > 200 ? 1.5 : 1, p = step(port.dock, heading(port.dock, rand() * 6.283), rand.range(lo / k, hi * k)); if (at(p) < -0.045 && ang(p, front) < spread + 0.35) return p; } return step(port.dock, toward(port.isle.p, port.dock), 0.5); };
  for (let t = 0, m = o.trees ?? 260; t < 4000 && P.trees.length < m; t++) { const s = r.pick(isles), p = step(s.p, heading(s.p, r() * 6.283), s.r * Math.sqrt(r()) * 1.02), v = at(p); if (v < 0.009 || v > 0.085 || n1(p, 9, 2) < -0.12) continue; if (ports.some((q) => ang(q.light, p) < 0.035) || P.villages.some((q) => ang(q.p, p) < 0.052) || paths.some((w) => seg(p, w.from, w.to) < 0.03) || P.trees.some((q) => ang(q.p, p) < 0.013)) continue; P.trees.push({ p, s: r.range(0.7, 1.25), a: r() * 6.283, k: v < 0.02 ? 1 : 0, fire: P.fires.some((q) => ang(q.p, p) < 0.05) }); }
  return P;
}
