// Puzzle rules, scoring and the endless candle run. No graphics in here, so tests can play it directly.
import { Quaternion, Vector3 } from 'three'; import { rng, hash, pick } from './geo.js'; import { STYLES } from './tangle.js'; import { IDS, ROUND, TWINS, SHAPES, GIFTS, mods, CHAPTERS } from './data.js';
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), R = Math.PI / 180, T = new Quaternion(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turn = (deg) => new Quaternion().setFromAxisAngle(Y, deg * R);
/** Ways a tangle can be right: from the front, or from the back, which gives the mirrored picture. */
const FRONT = [{ q: turn(0), face: 0, flip: false }], BOTH = [...FRONT, { q: turn(180), face: 0, flip: true }], TWIN = [...BOTH, { q: turn(90), face: 1, flip: false }, { q: turn(-90), face: 1, flip: true }];

/** One picture to find: { id, style, moves, parts, with, pal, seed, hard } */
export class Puzzle {
  constructor(spec, o = {}) {
    this.spec = { parts: 1, moves: 1, hard: 0.5, pal: 'wood', seed: 1, ...spec }; const s = this.spec, r = rng(s.seed ^ 0x51ab); this.snap = (s.moves === 3 ? 8.5 : 6.5) + (o.snap || 0); this.t = 0; this.turned = 0; this.hints = 0; this.found = []; this.faces = s.with ? 2 : 1;
    this.parts = Array.from({ length: s.parts }, () => { const p = { q: new Quaternion(), yaw: 0, tilt: 0, done: null, vx: 0, vy: 0, vr: 0 }; this.scramble(p, r, o.near || 0); return p; }); this.at = 0;
  }
  goals() { return this.spec.with ? TWIN.filter((g) => !this.found.includes(g.face)) : this.spec.parts > 1 ? FRONT : BOTH; }
  scramble(p, r, near) {
    const s = this.spec, k = 1 - near, sg = () => (r() < 0.5 ? -1 : 1);
    if (s.moves < 3) { const back = !s.with && s.parts === 1 && r() < 0.5 ? 180 : 0; p.yaw = s.with ? sg() * (45 + (r() - 0.5) * 16) + (r() < 0.5 ? 180 : 0) : back + sg() * (s.parts > 1 ? 60 + r() * 80 : 55 + r() * 32) * k; p.tilt = s.moves === 2 ? sg() * (24 + r() * 34) * k : 0; this.pose(p); return; }
    for (let i = 0; i < 60; i++) { p.q.set(r() - 0.5, r() - 0.5, r() - 0.5, r() - 0.5).normalize(); const e = this.miss(p).deg; if (e > (s.with ? 38 : 62) && e < 125) break; } if (near) p.q.slerp(this.miss(p).goal.q, near);
  }
  pose(p) { p.q.setFromAxisAngle(X, p.tilt * R).multiply(T.setFromAxisAngle(Y, p.yaw * R)); }
  /** How far a tangle is from the nearest right answer, in degrees. */
  miss(p) { let deg = 1e9, goal = null; for (const g of this.goals()) { const d = 2 * Math.acos(Math.min(1, Math.abs(p.q.dot(g.q)))) / R; if (d < deg) { deg = d; goal = g; } } return { deg, goal }; }
  /** 0 when lost, 1 when right. Drives the flame and the music. */
  close() { let s = 0; for (const p of this.parts) s += p.done ? 1 : clamp(1 - (this.miss(p).deg - 2) / 58, 0, 1) ** 1.6; return s / this.parts.length; }
  /** Turns a tangle by degrees: sideways, up and down, and round like a wheel. */
  move(i, dx, dy, dr = 0) {
    const p = this.parts[i]; if (!p || p.done) return; const m = this.spec.moves; this.turned += Math.abs(dx) + (m > 1 ? Math.abs(dy) : 0) + Math.abs(dr);
    if (m < 3) { p.yaw += dx; if (m === 2) p.tilt = clamp(p.tilt + dy, -88, 88); this.pose(p); return; }
    p.q.premultiply(T.setFromAxisAngle(Y, dx * R)).premultiply(T.setFromAxisAngle(X, dy * R)).premultiply(T.setFromAxisAngle(Z, dr * R)).normalize();
  }
  /** Checks for a match. `let go` is more forgiving than sweeping past. Returns what was found, if anything. */
  check(i, released, speed = 0) {
    const p = this.parts[i]; if (!p || p.done) return null; const { deg, goal } = this.miss(p); if (deg > (released ? this.snap : this.snap * 0.5) || (!released && speed > 60)) return null;
    if (this.spec.with) { this.found.push(goal.face); p.goal = goal; if (this.found.length === 2) p.done = goal; return { goal, all: this.found.length === 2 }; }
    p.done = p.goal = goal; return { goal, all: this.parts.every((q) => q.done) };
  }
  /** Glides a finished tangle the last few degrees into place. */
  settle(i, dt) { const p = this.parts[i], g = p.done || (this.spec.with && p.hold ? p.goal : null); if (g) p.q.slerp(g.q.dot(p.q) < 0 ? T.copy(g.q).set(-g.q.x, -g.q.y, -g.q.z, -g.q.w) : g.q, 1 - Math.exp(-dt * 11)); }
  /** After the first of two pictures, control returns from wherever the cloud came to rest. */
  resume() { const p = this.parts[0]; if (this.spec.moves < 3) { p.yaw = 2 * Math.atan2(p.q.y, p.q.w) / R; p.tilt = 0; this.pose(p); } p.hold = false; }
  /** A match lights part of the way. */
  hint() { let i = this.parts[this.at]?.done ? this.parts.findIndex((p) => !p.done) : this.at; if (i < 0) return null; this.hints++; this.at = i; const p = this.parts[i], { goal, deg } = this.miss(p), k = clamp((deg - 9) / deg, 0, 0.55); p.glide = { from: p.q.clone(), to: p.q.clone().slerp(goal.q, k), yaw: p.yaw, tilt: p.tilt, k, t: 0, goal }; return { i, goal }; }
  glide(dt) { for (const p of this.parts) { const g = p.glide; if (!g) continue; g.t = Math.min(1, g.t + dt * 1.1); const e = g.t * g.t * (3 - 2 * g.t); if (this.spec.moves < 3) { let ty = 2 * Math.atan2(g.goal.q.y, g.goal.q.w) / R; ty = g.yaw + (((ty - g.yaw) % 360) + 540) % 360 - 180; p.yaw = g.yaw + (ty - g.yaw) * g.k * e; p.tilt = g.tilt * (1 - g.k * e); this.pose(p); } else p.q.slerpQuaternions(g.from, g.to, e); if (g.t >= 1) p.glide = null; } }
  /** Seconds a comfortable player needs. */
  get par() { const s = this.spec; return ({ 1: 8, 2: 13, 3: 20 }[s.moves] + (s.with ? 7 : 0)) * (1 + (s.parts - 1) * 0.65); }
  stars() { return 1 + (this.hints ? 0 : 1) + (this.t < this.par * 2.6 ? 1 : 0); }
}

export const storySpec = (c, i) => { const ch = CHAPTERS[c], [id, style, moves, x = {}] = ch.steps[i]; return { id, style, moves, pal: ch.pal, seed: hash(ch.id + i), hard: clamp((c * 6 + i) / 44, 0, 1), ...x }; };
const PAL = ['wood', 'toy', 'brass', 'sea', 'dusk', 'forest', 'gilt', 'noir'];
/** A fresh puzzle for the endless modes. `n` counts up through the run; `seen` holds recent pictures so they do not repeat. */
export function randomSpec(r, n, m = mods(), seen = [], fav = null) {
  const hard = clamp(n / 26, 0, 1), roll = r(), moves = n < 2 ? 1 : n < 5 ? (roll < 0.7 ? 2 : 1) : roll < 0.12 ? 1 : roll < 0.62 - hard * 0.25 ? 2 : 3, base = { moves, hard, pal: pick(r, PAL), seed: Math.floor(r() * 1e9) }, fresh = (l) => { const f = l.filter((x) => !seen.includes(Array.isArray(x) ? x[0] : x)); return f.length ? f : l; };
  if (TWINS.length && n > 3 && r() < 0.13 + m.twin) { let [a, b] = pick(r, fresh(TWINS)); return { ...base, id: a, with: b, style: 'twin', moves: Math.min(2, moves), pal: 'gilt' }; }
  const style = pick(r, STYLES), parts = n > 6 && style !== 'wire' && r() < 0.16 + hard * 0.26 ? (n > 16 && r() < 0.35 ? 3 : 2) : 1; let pool = style === 'marbles' ? IDS.filter((i) => ROUND.has(i)) : IDS; if (fav && r() < 0.5) { const f = pool.filter((i) => !fav[i]); if (f.length) pool = f; } return { ...base, id: pick(r, fresh(pool)), style, parts };
}

/** The endless mode: the candle is the clock, and every picture found feeds it. */
export class Run {
  constructor(seed, found) { this.r = rng(seed); this.m = mods(); this.n = 0; this.score = 0; this.streak = 0; this.best = 0; this.max = 90; this.left = 90; this.seen = []; this.gifts = {}; this.over = false; this.found = found || null; this.clean = 0; this.tier = 0; }
  next() { const s = randomSpec(this.r, this.n, this.m, this.seen, this.found); this.seen.push(s.id); if (s.with) this.seen.push(s.with); while (this.seen.length > 24) this.seen.shift(); this.pz = new Puzzle(s, { snap: this.m.snap, near: this.m.near }); return this.pz; }
  tick(dt) { if (this.over) return; this.left -= dt * this.m.burn; if (this.left <= 0) { if (this.m.lives > 0) { this.m.lives--; this.left = 45; return 'relit'; } this.left = 0; this.over = true; return 'out'; } }
  /** Burns some wax for a hint unless a free match is left. */
  match() { if (this.m.matches > 0) { this.m.matches--; return 0; } this.left = Math.max(4, this.left - 8); return 8; }
  solved() {
    const p = this.pz, quick = p.t < p.par, bright = !p.hints; this.streak = bright ? this.streak + 1 : 0; this.best = Math.max(this.best, this.streak); if (bright) this.clean++;
    const base = Math.round((60 + p.par * 6) * (quick ? 1 + 0.6 * (1 - p.t / p.par) : 1)), mult = 1 + Math.min(this.streak, 12) * 0.1 * this.m.streak, pts = Math.round((base * mult * (p.spec.with ? this.m.twinMul : 1)) / 5) * 5, gain = p.par * Math.max(0.18, 1.08 - this.n * 0.019) + this.m.gain * Math.max(0.4, 1 - this.n * 0.01); this.score += pts; this.left = Math.min(this.max, this.left + gain); this.n++;
    return { pts, gain, quick, streak: this.streak, gift: this.n % 4 === 0 };
  }
  offer() { const a = GIFTS.filter((g) => (this.gifts[g.id] || 0) < g.max), o = []; while (o.length < 3 && a.length) o.push(a.splice(Math.floor(this.r() * a.length), 1)[0]); return o; }
  take(id) { const g = GIFTS.find((x) => x.id === id); this.gifts[id] = (this.gifts[id] || 0) + 1; g.a(this.m); }
}
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Three pictures a day, the same for everybody. */
export function daily(day) { const r = rng(hash('shadow' + day)), seen = []; return [3, 8, 18].map((n, i) => { const s = randomSpec(r, n, mods(), seen); if (i === 1 && TWINS.length) { const [a, b] = pick(r, TWINS.filter((t) => !seen.includes(t[0]))); Object.assign(s, { id: a, with: b, style: 'twin', parts: 1, moves: 2, pal: 'gilt' }); } seen.push(s.id); if (s.with) seen.push(s.with); return s; }); }
