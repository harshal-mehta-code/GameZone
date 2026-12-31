// Invents Foldaway puzzles, solves every one, and keeps the good ones.   tools/foldaway_levels.sh [seconds per group]
import { writeFileSync } from 'node:fs'; import { EDGE, Solver, fits, poses, pack, handle, sewn } from '../src/foldaway/fold.js';
let s = 20261231; const R = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, I = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = (l) => l[Math.floor(R() * l.length)];
// any: either side is fine; n panels, f folding hinges, k spots, par range, back: the far side is needed, sew: threads
const G = {
  a1: { n: [3, 5], f: [1, 1], k: [0, 0], par: [1, 1] }, a2: { n: [5, 7], f: [2, 2], k: [0, 1], par: [2, 2] }, a3: { n: [6, 8], f: [2, 3], k: [1, 1], par: [3, 3] }, a4: { n: [6, 9], f: [3, 4], k: [1, 2], par: [4, 4] },
  b5: { n: [7, 9], f: [3, 4], k: [1, 2], par: [5, 5] }, b6: { n: [7, 10], f: [3, 5], k: [1, 3], par: [6, 6] }, b7: { n: [8, 11], f: [4, 5], k: [2, 3], par: [7, 8], any: 1 }, b9: { n: [8, 12], f: [4, 6], k: [2, 3], par: [9, 12], any: 1 },
  c2: { n: [4, 6], f: [1, 3], k: [0, 1], par: [1, 2], back: 1 }, c4: { n: [6, 9], f: [2, 4], k: [1, 2], par: [3, 4], back: 1 }, c6: { n: [7, 10], f: [3, 5], k: [1, 3], par: [5, 6], back: 1 }, c8: { n: [8, 11], f: [4, 6], k: [2, 3], par: [7, 10], back: 1 },
  d2: { n: [5, 8], f: [2, 4], k: [0, 1], par: [1, 2], sew: 1 }, d4: { n: [7, 9], f: [3, 5], k: [1, 2], par: [3, 4], sew: 1, any: 1 }, d6: { n: [8, 11], f: [4, 6], k: [1, 3], par: [5, 6], sew: 1, any: 1 }, d8: { n: [8, 12], f: [4, 7], k: [2, 3], par: [7, 10], sew: 1, any: 1 },
};
function sheet(o) {
  const n = I(...o.n), at = [[0, 0]], used = new Set(['0,0']), up = [0], e = [0]; let g = 0;
  while (at.length < n && g++ < 200) { const u = R() < 0.55 ? at.length - 1 : I(0, at.length - 1), d = I(0, 3), p = [at[u][0] + EDGE[d][0], at[u][1] + EDGE[d][1]], k = p.join(); if (used.has(k)) continue; used.add(k); at.push(p); up.push(u); e.push(d); }
  if (at.length < n) return null; const L = { up, e, fold: up.map(() => 0), a: up.map(() => 0), wall: up.map(() => 0), start: 0, goal: 0, spots: [], par: 0 };
  const hs = up.map((_, i) => i).slice(1).sort(() => R() - 0.5), f = I(...o.f); if (hs.length < f) return null; for (const h of hs.slice(0, f)) L.fold[h] = 1;
  if (o.sew) { const h = hs.slice(0, f); if (f < 2) return null; L.fold[h[0]] = L.fold[h[1]] = 2; if (f > 5 && R() < 0.5) L.fold[h[2]] = L.fold[h[3]] = 3; }
  const fl = R() < 0.5 ? 0.45 : 0.15; for (let i = 1; i < n; i++) if (L.fold[i] === 1 && R() < fl) L.a[i] = R() < 0.65 ? 1 : -1; else if (!L.fold[i] && R() < 0.12) L.a[i] = R() < 0.7 ? 1 : -1;
  if (!fits(poses(L, L.a))) return null; return L;
}
/** Same sheet, new fences and places. */
function dress(B, o) {
  const n = B.up.length, L = { ...B, wall: B.wall.map(() => 0) }; let g = 0; const w = 0.3 + R() * 0.35; for (let i = 1; i < n; i++) if (R() < w) fence(L, i, 1); for (let i = 0; i < n; i++) if (R() < 0.15) L.wall[i] |= 1 << I(0, 3);
  const place = () => I(0, n - 1) * 2 + ((o.back || (o.any && R() < 0.5)) && R() < 0.45 ? 1 : 0), pl = new Set(); while (pl.size < 2 + I(...o.k)) { const p = place(); if (![...pl].some((x) => x >> 1 === p >> 1)) pl.add(p); if (g++ > 400) return null; } const l = [...pl]; L.start = l[0] & ~1; L.goal = l[1]; L.spots = l.slice(2); return L;
}
function fence(L, i, on) { const u = L.up[i], b = 1 << L.e[i], c = 1 << ((L.e[i] + 2) % 4); if (on) { L.wall[u] |= b; L.wall[i] |= c; } else { L.wall[u] &= ~b; L.wall[i] &= ~c; } }
let share; const solve = (L, cap = 4000, sh = share) => new Solver(L, sh || undefined).solve(L.a, L.start, 0, cap);
/** Removes everything that does not matter, so what is left is all meaningful. */
function tidy(L, r) {
  const ok = (M) => { const q = solve(M); return q && q.n === r.n && !!q.back === !!r.back ? q : null; };
  for (let i = 0; i < L.up.length; i++) for (let e = 0; e < 4; e++) if (L.wall[i] & (1 << e)) { const M = { ...L, wall: L.wall.slice() }, h = L.up.findIndex((u, j) => j && ((u === i && L.e[j] === e) || (j === i && (L.e[j] + 2) % 4 === e))); if (h > 0) fence(M, h, 0); else M.wall[i] &= ~(1 << e); if (ok(M)) L.wall = M.wall; }
  for (;;) { const n = L.up.length, leaf = L.up.map((_, i) => i).find((i) => i && !L.up.includes(i, 1) && L.fold[i] < 2 && ![L.start, L.goal, ...L.spots].some((p) => p >> 1 === i) && (() => { const M = drop(L, i), q = solve(M, 4000, null); return q && q.n === r.n && !!q.back === !!r.back; })()); if (!leaf || n < 4) break; Object.assign(L, drop(L, leaf)); }
  return L;
}
function drop(L, i) { const f = (l) => l.filter((_, j) => j !== i), m = (x) => (x > i ? x - 1 : x), p = (x) => m(x >> 1) * 2 + (x & 1); const M = { ...L, up: f(L.up).map(m), e: f(L.e), fold: f(L.fold), a: f(L.a), wall: f(L.wall), start: p(L.start), goal: p(L.goal), spots: L.spots.map(p) }; const u = L.up[i]; M.wall[m(u)] &= ~(1 << L.e[i]); return M; }
const out = {}, secs = +process.argv[2] || 20;
if (process.argv[3]) for (const k of Object.keys(G)) if (k !== process.argv[3]) delete G[k]; s += (process.argv[3] || '').charCodeAt(1) || 0;
for (const [id, o] of Object.entries(G)) {
  const t0 = Date.now(), got = [], seen = new Set(); let tries = 0;
  while (Date.now() - t0 < secs * 1000) {
    const B = sheet(o); if (!B) continue; const base = { moves: new Map(), raw: new Map() }; let best = 0;
    for (let v = 0; v < 150 && best < 2; v++) {
    share = base; const L = dress(B, o); tries++; if (!L) continue; let r = solve(L); if (!r || r.n < o.par[0] || r.n > o.par[1] || (!o.any && !!r.back !== !!o.back)) continue;
    if (o.back && ![L.goal, ...L.spots].some((x) => x & 1)) continue; tidy(L, r); r = solve(L, 20000, null); if (!r || r.n < o.par[0] || r.n > o.par[1]) continue; share = null; L.par = r.n;
    if (o.sew && !r.steps.some((x) => L.fold[x.h] > 1)) continue; const used = new Set(r.steps.flatMap((x) => sewn(L, x.h))), idle = L.fold.filter((f, i) => i && f && !used.has(i)).length; if (idle > (r.n > 4 ? 2 : 1)) continue;
    const need = L.spots.every((_, i) => { const q = solve({ ...L, spots: L.spots.filter((_, j) => j !== i) }); return q && q.n < r.n; }); if (L.spots.length && !need) continue;
    const k = pack(L); if (seen.has(k)) continue; seen.add(k); best++; const mind = r.steps.filter((x, i) => x.stand.length < new Solver(L).info(x.a).sets.find((q) => q.includes(x.stand[0])).length).length, hinges = new Set(r.steps.map((x) => x.h)).size, again = r.n - new Set(r.steps.map((x) => x.h + '/' + x.d)).size;
    got.push({ k, q: hinges * 1.5 + mind * 2 + again * 0.4 + Math.log2(r.open + 1) * 0.6 - L.up.length * 0.35 - idle * 0.5, L, r });
    }
  }
  got.sort((a, b) => b.q - a.q); out[id] = got.slice(0, id[1] < 3 ? 40 : 90).map((x) => x.k); console.log(id, 'tried', tries, 'kept', got.length, got[0]?.k, got[0]?.q.toFixed(1), 'open', got[0]?.r.open);
}
if (process.argv[3]) writeFileSync(`${process.argv[4]}/${process.argv[3]}.json`, JSON.stringify(out));
