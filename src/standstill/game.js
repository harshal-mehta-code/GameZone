/**
 * The wagon-wheel effect. A ride with n riders passes any point p times a second. You see it f times a second, so
 * whenever p is a whole multiple of f every rider lands where another one was, and the ride looks still.
 */
export const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); export const LO = 10, HI = 30, SPAN = Math.log(HI / LO), CATCH = 0.02, HOLD = 0.034, CALM = 1.35;
/** at = rides stopped, ever */
export const RIDERS = [{ id: 'fox', name: 'Foxes', at: 0 }, { id: 'frog', name: 'Frogs', at: 0 }, { id: 'chick', name: 'Chicks', at: 0 }, { id: 'pig', name: 'Pigs', at: 10 }, { id: 'penguin', name: 'Penguins', at: 25 }, { id: 'bear', name: 'Bears', at: 45 }, { id: 'bunny', name: 'Rabbits', at: 75 }, { id: 'cat', name: 'Cats', at: 115 }, { id: 'koala', name: 'Koalas', at: 170 }, { id: 'owl', name: 'Owls', at: 240 }];
export const crowd = (n) => (n < 2 ? 1 : n < 7 ? 2 : n < 17 ? 3 : n < 32 ? 4 : 5);
export class Game {
  constructor(seed, ever = 0) { this.r = rng(seed); this.score = 0; this.freed = 0; this.lives = 3; this.d = 0.5; this.rides = []; this.ev = []; this.over = false; this.id = 0; this.t = 0; this.best = 0; this.ever = ever; this.gap = 0; this.recent = 0; this.run = 0; }
  say(type, o = {}) { this.ev.push({ type, ...o }); }
  /** How often you see, from the dial (0 to 1). */
  get f() { return LO * Math.exp(SPAN * this.d); }
  turn(dd) { this.d = clamp(this.d + dd, 0, 1); }
  get fuse() { return 6 + 30 * Math.exp(-this.freed / 65); }
  /** Nearest whole multiple, and how far off it the ring is (in passes a second). Positive means it seems to creep forwards. */
  look(g, f = this.f) { const k = Math.max(1, Math.round(g.p / f)); return { k, off: g.p - k * f }; }
  ring(p, n, dir = 1) { return { p, p0: p, n, dir, a: this.r() * 6.283, off: 9, lock: 0, k: 1 }; }
  spawn() {
    const r = this.r, n = this.freed + this.rides.length, pool = RIDERS.filter((x) => x.at <= this.ever + this.freed), far = (p) => { const l = this.look({ p }); return Math.abs(l.off) / p > CATCH * 2.4; }; let p, q = 0; do p = 22 + r() * 62; while (!far(p) && q++ < 20); const two = n > 11 && !this.rides.some((x) => x.rings.length > 1) && r() < 0.3, gold = !two && n > 5 && r() < 0.13;
    const rings = [this.ring(p, 4 + Math.floor(r() * 4))]; if (two) { const f = LO * Math.exp(SPAN * (0.12 + r() * 0.76)), a = 2 + Math.floor(r() * 2), b = a + 1 + Math.floor(r() * 2); rings[0] = this.ring(a * f, 6); rings.push(this.ring(b * f, 4, -1)); }
    const used = this.rides.map((x) => x.kind), free = pool.filter((x) => !used.includes(x.id)), kind = (free.length ? free : pool)[Math.floor(r() * (free.length || pool.length))].id; const ride = { id: this.id++, kind, rings, gold, calm: 0, heat: 0, age: 0, drift: n > 20 && r() < 0.35 ? 0.016 + r() * 0.012 : 0, ph: r() * 6, fuse: this.fuse * (gold ? 0.62 : two ? 1.5 : 1) }; this.rides.push(ride); this.say('new', { ride }); return ride;
  }
  step(dt) {
    if (this.over) return; this.t += dt; this.recent = Math.max(0, this.recent - dt); if (!this.recent) this.run = 0; this.gap -= dt; if (this.rides.length < crowd(this.freed) && this.gap <= 0) { this.spawn(); this.gap = 0.7; } const f = this.f;
    for (const x of this.rides) { x.age += dt; let all = true; for (const g of x.rings) { if (!g.lock && x.drift) g.p = g.p0 * (1 + Math.sin(this.t * 0.55 + x.ph) * x.drift); const l = this.look(g, f); if (g.lock) { const want = g.k * f, e = want - g.p; if (Math.abs(e) > g.p * HOLD) { g.lock = 0; g.near = 0; g.p0 = g.p; this.say('slip', { ride: x }); } else { g.p += clamp(e, -g.p * 0.06 * dt, g.p * 0.06 * dt); g.p0 = g.p; g.lock += dt; } } else if (Math.abs(l.off) < g.p * CATCH && x.age > 0.6) { g.near = (g.near || 0) + dt; if (g.near > 0.1) { g.lock = dt; g.k = l.k; this.say('lock', { ride: x }); } } else g.near = 0; g.k = g.lock ? g.k : l.k; g.off = g.lock ? (g.p - g.k * f) * 0.12 : l.off; g.a += (g.dir * g.off * 6.283 * dt) / g.n; if (!g.lock) all = false; }
      x.held = all; if (all) { x.calm = Math.min(1, x.calm + dt / CALM); x.heat = Math.max(0, x.heat - dt * 0.05); } else { x.calm = Math.max(0, x.calm - dt * 0.22); if (x.age > 1) x.heat += dt / x.fuse; if (x.heat > 0.7 && !x.warned) { x.warned = true; this.say('warn', { ride: x }); } } }
    const done = this.rides.filter((x) => x.calm >= 1); if (done.length) { const held = this.rides.filter((x) => x.held).length; for (const x of done) { this.freed++; this.run = this.recent > 0 ? this.run + 1 : 1; this.recent = 2.2; const m = held, pts = 100 * m * (x.gold ? 3 : 1) * x.rings.length; this.score += pts; this.best = Math.max(this.best, m); const heal = m >= 3 && this.lives < 3; if (heal) this.lives++; this.rides.splice(this.rides.indexOf(x), 1); this.say('free', { ride: x, m, pts, heal, n: this.freed }); } this.gap = Math.max(this.gap, 0.6); }
    for (const x of [...this.rides]) if (x.heat >= 1) { this.rides.splice(this.rides.indexOf(x), 1); this.lives--; this.gap = 1; this.say('burst', { ride: x }); if (this.lives <= 0) { this.over = true; this.say('over'); return; } }
  }
  /** Dial settings (0 to 1) at which this ring stands still. */
  stills(g) { const o = []; for (let k = 1; k < 12; k++) { const f = g.p / k; if (f >= LO && f <= HI) o.push(Math.log(f / LO) / SPAN); } return o; }
  /** The setting worth going to: most rides at once, then the hottest, then the nearest. */
  aim() { let best = null, bs = -1; const all = this.rides.filter((x) => x.age > 0.6); for (const x of all) for (const g of x.rings) for (const d of this.stills(g)) { const f = LO * Math.exp(SPAN * d); let s = -Math.abs(d - this.d) * 0.4; for (const y of all) { if (y.rings.every((h) => Math.abs(this.look(h, f).off) < h.p * CATCH * 0.8)) s += 1 + y.heat * 1.5; } if (s > bs) { bs = s; best = d; } } return best; }
}
/** Turns towards the best setting. slow > 0 makes it a person: it only goes for one ride at a time, waits, and wobbles. */
export function bot(g, dt, m, slow = 0) { m.wait = (m.wait || 0) - dt; if (g.rides.some((x) => x.held)) { m.wait = Math.max(m.wait, slow * 0.5); m.to = null; return; } if (m.to == null || !g.rides.some((x) => x.id === m.id)) { if (m.wait > 0) return; if (slow) { const x = [...g.rides].filter((y) => y.age > 0.6).sort((a, b) => b.heat - a.heat)[0]; if (!x) return; m.id = x.id; const o = x.rings.length > 1 ? [g.aim()] : g.stills(x.rings[0]); m.to = o.sort((a, b) => Math.abs(a - g.d) - Math.abs(b - g.d))[0]; } else { m.to = g.aim(); m.id = g.rides[0]?.id; } if (m.to == null) return; } const e = m.to - g.d, v = (slow ? 0.55 / (1 + slow) : 1.6) * dt; g.turn(clamp(e, -v, v)); if (Math.abs(e) < 0.002) { m.stay = (m.stay || 0) + dt; if (m.stay > 0.5) { m.to = null; m.stay = 0; } } else m.stay = 0; }
