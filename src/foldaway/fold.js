/**
 * The rules of a folding world. No rendering here.
 * A world is a tree of square panels joined by hinges. Panel 0 never moves; panel i hangs from panel `up[i]` on that panel's edge `e[i]`.
 * Edges are 0..3 = +x, +y, -x, -y of the flat sheet. A hinge angle is -1, 0 or 1 quarter turns (positive folds towards the front).
 * Wherever two panel edges touch in space they are joined, and she walks round the corner to whichever panel comes next on her side.
 */
export const EDGE = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix = (a, i, b, j) => [a[0] * i + b[0] * j, a[1] * i + b[1] * j, a[2] * i + b[2] * j];
export const dirOf = (p, e) => (e === 0 ? p.u : e === 1 ? p.v : e === 2 ? mix(p.u, -1, p.u, 0) : mix(p.v, -1, p.v, 0));

/** Where every panel is, for hinge angles in quarter turns (whole or in between). Centres are in panel widths. */
export function poses(L, a) {
  const P = [{ c: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] }];
  for (let i = 1; i < L.up.length; i++) {
    const q = P[L.up[i]], d = dirOf(q, L.e[i]), k = a[i], r = Number.isInteger(k), c = r ? (k ? 0 : 1) : Math.cos((k * Math.PI) / 2), s = r ? k : Math.sin((k * Math.PI) / 2);
    const o = mix(d, c, q.n, s), n = mix(q.n, c, d, -s), even = L.e[i] % 2 === 0, sg = L.e[i] < 2 ? 1 : -1, ax = mix(o, sg, o, 0);
    P.push({ c: mix(q.c, 1, mix(d, 0.5, o, 0.5), 1), u: even ? ax : q.u, v: even ? q.v : ax, n });
  }
  return P;
}
const key = (c) => (Math.round(c[0] * 2) + 64) * 16384 + (Math.round(c[1] * 2) + 64) * 128 + Math.round(c[2] * 2) + 64;
const same = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 0.01;
/** Two panels may never share the same spot. */
export function fits(P) { const s = new Set(); for (const p of P) { const k = key(p.c); if (s.has(k)) return false; s.add(k); } return true; }

/** Doors out of every place. A place is panel * 2 + (0 front, 1 back). Returns [place][edge] = {to, e} or null. */
export function doors(L, P) {
  const at = new Map(); P.forEach((p, i) => { for (let e = 0; e < 4; e++) { const k = key(mix(p.c, 1, dirOf(p, e), 0.5)); if (!at.has(k)) at.set(k, []); at.get(k).push([i, e]); } });
  return P.flatMap((p, i) => [1, -1].map((s) => EDGE.map((_, e) => {
    if (L.wall[i] & (1 << e)) return null;
    const d = dirOf(p, e), N = mix(p.n, s, p.n, 0), l = at.get(key(mix(p.c, 1, d, 0.5))); if (l.length < 2) return null;
    for (const [w, f] of [[N, mix(d, -1, d, 0)], [d, N], [mix(N, -1, N, 0), d]]) for (const [j, g] of l) {
      const q = P[j]; if (j === i || !same(mix(dirOf(q, g), -1, d, 0), w)) continue;
      return L.wall[j] & (1 << g) ? null : { to: j * 2 + (dot(q.n, f) > 0 ? 0 : 1), e: g };
    }
    return null;
  })));
}
/** Steps from one place to every other place it can walk to: Map(place -> [previous place, edge left by]). */
export function reach(D, from) { const m = new Map([[from, null]]), q = [from]; for (const x of q) for (let e = 0; e < 4; e++) { const t = D[x][e]; if (t && !m.has(t.to)) { m.set(t.to, [x, e]); q.push(t.to); } } return m; }
export function route(D, from, to) { const m = reach(D, from); if (!m.has(to)) return null; const r = []; for (let x = to; m.get(x); x = m.get(x)[0]) { const [f, e] = m.get(x); r.unshift({ from: f, to: x, e, in: D[f][e].e }); }; return r; }

/** The hinge that moves when you pull on panel i, or 0 if it is fixed to the pinned panel. */
export function handle(L, i) { while (i && !L.fold[i]) i = L.up[i]; return i; }
/** All hinges that move together with hinge h (sewn with the same thread). */
export const sewn = (L, h) => (L.fold[h] > 1 ? L.fold.flatMap((g, i) => (i && g === L.fold[h] ? [i] : [])) : [h]);

const corner = (p, a, b) => mix(p.c, 1, mix(p.u, a * 0.45, p.v, b * 0.45), 1);
function cuts(p, q) { let a = corner(p, 1, 1); for (const [x, y] of [[-1, 1], [-1, -1], [1, -1], [1, 1]]) { const b = corner(p, x, y), da = dot(mix(a, 1, q.c, -1), q.n), db = dot(mix(b, 1, q.c, -1), q.n); if (da * db < 0) { const h = mix(mix(a, 1, mix(b, 1, a, -1), da / (da - db)), 1, q.c, -1); if (Math.abs(dot(h, q.u)) < 0.45 && Math.abs(dot(h, q.v)) < 0.45) return true; } a = b; } return false; }
const SWEEP = 12;
/** Can hinge h turn one quarter in direction d? Returns the new angles, or {hit:[panels]} when paper is in the way, or null at the end of its travel. */
export function turn(L, a, h, d) {
  const g = sewn(L, h), b = a.slice(); for (const i of g) { b[i] += d; if (Math.abs(b[i]) > 1) return null; }
  const P = poses(L, b), seen = new Map(); for (let i = 0; i < P.length; i++) { const k = key(P[i].c); if (seen.has(k)) return { hit: [seen.get(k), i] }; seen.set(k, i); }
  const m = a.slice(); for (let s = 1; s < SWEEP; s++) {
    for (const i of g) m[i] = a[i] + (d * s) / SWEEP; const Q = poses(L, m);
    for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) { if (L.up[j] === i || L.up[i] === j) continue; const p = Q[i].c, q = Q[j].c, x = p[0] - q[0], y = p[1] - q[1], z = p[2] - q[2]; if (x * x + y * y + z * z < 1.6 && (cuts(Q[i], Q[j]) || cuts(Q[j], Q[i]))) return { hit: [i, j] }; }
  }
  return b;
}

const NONE = (L) => ({ ...L, wall: L.wall.map(() => 0) });
/** Works out the fewest folds from any position. Walking is free. `cap` limits the effort. */
export class Solver {
  /** `share` lets puzzles on the same sheet reuse the geometry, which does not depend on fences. */
  constructor(L, share = { moves: new Map(), raw: new Map() }) { this.L = L; this.share = share; this.conf = new Map(); this.moves = share.moves; this.hs = []; const g = new Set(); L.fold.forEach((f, i) => { if (!i || !f || g.has(f)) return; if (f > 1) g.add(f); this.hs.push(i); }); }
  info(a) { const k = a.join(); let c = this.conf.get(k); if (!c) { const D = this.doors(a, k), comp = new Array(D.length).fill(-1), sets = []; for (let i = 0; i < D.length; i++) if (comp[i] < 0) { const s = [...reach(D, i).keys()]; for (const x of s) comp[x] = sets.length; sets.push(s); } this.conf.set(k, (c = { k, comp, sets, D })); } return c; }
  doors(a, k) { let r = this.share.raw.get(k); if (!r) this.share.raw.set(k, (r = doors(NONE(this.L), poses(this.L, a)))); const w = this.L.wall; return r.map((row, i) => row.map((t, e) => (t && !(w[i >> 1] & (1 << e)) && !(w[t.to >> 1] & (1 << t.e)) ? t : null))); }
  go(a, h, d) { const k = a.join() + '/' + h + '/' + d; let r = this.moves.get(k); if (r === undefined) { r = turn(this.L, a, h, d); if (!Array.isArray(r)) r = null; this.moves.set(k, r); } return r; }
  grab(set, got) { this.L.spots.forEach((s, i) => { if (set.includes(s)) got |= 1 << i; }); return got; }
  /** Returns {n, first:{h,d,stand}, steps, seen, back, ways} or null. `stand` = places she may stand on while that fold is made. */
  solve(a, at, got = 0, cap = 6000) {
    const full = (1 << this.L.spots.length) - 1, c0 = this.info(a), S = { a, c: c0.comp[at], got: this.grab(c0.sets[c0.comp[at]], got), n: 0, prev: null }, id = (s) => s.a.join() + '|' + s.c + '|' + s.got, seen = new Map([[id(S), S]]), q = [S]; let back = false;
    for (let i = 0; i < q.length; i++) {
      const s = q[i], c = this.info(s.a), set = c.sets[s.c]; back ||= set.some((x) => x & 1);
      if (s.got === full && set.includes(this.L.goal)) { const steps = []; for (let x = s; x.prev; x = x.prev) steps.unshift({ h: x.h, d: x.d, stand: x.stand, a: x.prev.a }); return { n: s.n, steps, first: steps[0], seen: q.length, back, open: i }; }
      if (q.length > cap) return null;
      for (const h of this.hs) for (const d of [1, -1]) { const b = this.go(s.a, h, d); if (!b) continue; const t = this.info(b), by = new Map(); for (const x of set) { const k = t.comp[x]; if (!by.has(k)) by.set(k, []); by.get(k).push(x); } for (const [k, stand] of by) { const z = { a: b, c: k, got: this.grab(t.sets[k], s.got), n: s.n + 1, prev: s, h, d, stand }, y = id(z); if (!seen.has(y)) { seen.set(y, z); q.push(z); } } }
    }
    return null;
  }
}

/** One puzzle being played. */
export class Puzzle {
  constructor(L) { this.L = L; this.solver = new Solver(L); this.par = L.par; this.reset(); }
  reset() { this.a = this.L.a.slice(); this.at = this.L.start; this.got = 0; this.folds = 0; this.past = []; this.hints = 0; this.pick(); this.refresh(); }
  refresh() { this.D = doors(this.L, poses(this.L, this.a)); this.open = new Set(reach(this.D, this.at).keys()); }
  get full() { return this.got === (1 << this.L.spots.length) - 1; }
  get home() { return this.full && this.at === this.L.goal; }
  pick() { const i = this.L.spots.indexOf(this.at); if (i < 0 || this.got & (1 << i)) return -1; this.got |= 1 << i; return i; }
  can(h, d) { return turn(this.L, this.a, h, d); }
  fold(h, d) { const b = this.can(h, d); if (!Array.isArray(b)) return false; this.past.push({ a: this.a, at: this.at, got: this.got }); this.a = b; this.folds++; const was = this.open; this.refresh(); this.fresh = [...this.open].filter((x) => !was.has(x)); return true; }
  undo() { const p = this.past.pop(); if (!p) return false; Object.assign(this, p); this.folds--; this.refresh(); return true; }
  walk(to) { return route(this.D, this.at, to); }
  step(to) { this.at = to; return this.pick(); }
  hint() { const s = this.solver.solve(this.a, this.at, this.got); return s && s.first ? { ...s.first, n: s.n } : null; }
  stars() { const x = this.folds - this.par; return this.hints ? (x <= 0 && this.hints < 2 ? 2 : 1) : x <= 0 ? 3 : x <= 2 ? 2 : 1; }
}

/** The same puzzle turned and flipped, so a stored page can look new. k = 0..7 */
export function spin(L, k) { const f = k & 4, r = k & 3, E = (e) => ((f ? [2, 1, 0, 3][e] : e) + r) % 4; return { ...L, e: L.e.map((e, i) => (i ? E(e) : 0)), wall: L.wall.map((w) => { let o = 0; for (let e = 0; e < 4; e++) if (w & (1 << e)) o |= 1 << E(e); return o; }) }; }
/** Compact text form: "up.edge.fold.angle" per panel, walls, start, goal, spots, par. */
export const pack = (L) => [L.up.slice(1).map((u, i) => u.toString(36) + L.e[i + 1] + L.fold[i + 1] + 'doi'[L.a[i + 1] + 1]).join(''), L.wall.map((w) => w.toString(16)).join(''), [L.start, L.goal, ...L.spots].map((x) => x.toString(36)).join(''), L.par].join('/');
export function unpack(s) { const [t, w, p, par] = s.split('/'), up = [0], e = [0], fold = [0], a = [0]; for (let i = 0; i < t.length; i += 4) { up.push(parseInt(t[i], 36)); e.push(+t[i + 1]); fold.push(+t[i + 2]); a.push('doi'.indexOf(t[i + 3]) - 1); } const q = [...p].map((x) => parseInt(x, 36)); return { up, e, fold, a, wall: [...w].map((x) => parseInt(x, 16)), start: q[0], goal: q[1], spots: q.slice(2), par: +par }; }
