/** Wallflower's rules. No drawing in here: a paper is anything with { w, h, at(x, y) -> [r, g, b] }. */
import { DOTS } from './shape.js';
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** A moth can only carry so much, so every room takes a few close calls. */
export const FULL = 12;
export const pick = (r, l) => l[Math.floor(r() * l.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mod = (a, n) => ((a % n) + n) % n;

/** Each cat naps and looks in its own way. nap and look are seconds, warn is how long the ears give it away. */
export const CATS = [
  { id: 'biscuit', name: 'Biscuit', note: 'Sleeps soundly. Ears twitch before he looks.', nap: [5, 7.5], look: [1.5, 2.1], warn: 1.25 },
  { id: 'pip', name: 'Pip', note: 'Looks twice. Never trust the first blink.', nap: [4.2, 6.2], look: [0.9, 1.3], warn: 1.05, twice: 0.6 },
  { id: 'duchess', name: 'Duchess', note: 'Takes long naps and very long looks.', nap: [6, 8], look: [3, 4.2], warn: 1.15 },
  { id: 'colonel', name: 'The Colonel', note: 'Twitches his ears just to scare you.', nap: [3.6, 5.6], look: [1.4, 2.2], warn: 1, bluff: 0.45 },
  { id: 'smoke', name: 'Smoke', note: 'His ears stay still. Watch his tail.', nap: [4, 6], look: [1.6, 2.4], warn: 1, still: true },
  { id: 'madame', name: 'Madame', note: 'Bluffs, looks twice, holds a grudge.', nap: [3, 5], look: [1.6, 2.8], warn: 0.85, twice: 0.45, bluff: 0.3 },
];
export const PERKS = [
  { id: 'silk', name: 'Silk wings', note: 'You can be a little further out of line.' },
  { id: 'steady', name: 'Sticky feet', note: 'You settle into the pattern by yourself.' },
  { id: 'calm', name: 'Soft edges', note: 'The cat takes longer to be sure it saw you.' },
  { id: 'lull', name: 'Warm milk', note: 'The cat naps longer.' },
  { id: 'ears', name: 'Good ears', note: 'You notice the cat waking sooner.' },
  { id: 'sweet', name: 'Sweet tooth', note: 'Pollen is worth half as much again.' },
  { id: 'pull', name: 'Long tongue', note: 'You reach pollen from further away.' },
  { id: 'bold', name: 'Bold as brass', note: 'Pollen taken under the cat’s nose counts five times.' },
  { id: 'luck', name: 'Lucky escape', note: 'The first swipe in every room misses.' },
  { id: 'life', name: 'New wings', note: 'One more life.', max: 9 },
];
/** Rooms get harder by the paper, by what the paper does, and by the cat. */
export function planRoom(n, r, papers) {
  const tier = n <= 1 ? 0 : n <= 3 ? 1 : n <= 6 ? 2 : 3, list = papers.filter((p) => (n > 6 ? p.tier >= 1 : p.tier === tier));
  const tricks = []; if (n >= 4) { const k = n >= 10 ? 2 : r() < (n - 2) * 0.16 ? 1 : n === 4 ? 1 : 0, all = n < 6 ? ['drift', 'seam'] : ['drift', 'seam', 'dark', 'sway']; for (let i = 0; i < k; i++) tricks.push(all.splice(Math.floor(r() * all.length), 1)[0]); if (tricks.includes('drift') && tricks.includes('sway')) tricks.pop(); }
  const cat = CATS[n <= 2 ? 0 : n <= 12 ? Math.min(CATS.length - 1, Math.floor((n - 1) / 2)) : Math.floor(r() * CATS.length)];
  return { n, paper: pick(r, list.length ? list : papers), tricks, cat, need: Math.min(44, 8 + n * 4) };
}
/** How different the wall and the wings look when out of line by d units: the yardstick for "hidden". */
function yard(paper, d) { let sum = [], ox = paper.w * 0.37, oy = paper.h * 0.21; for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4 + 0.2, dx = Math.cos(a) * d, dy = Math.sin(a) * d; let e = 0; for (const [x, y] of DOTS) e += diff(paper.at(ox + x, oy + y), paper.at(ox + x + dx, oy + y + dy)); sum.push(e / DOTS.length); } sum.sort((a, b) => b - a); return (sum[0] + sum[1] + sum[2] + sum[3]) / 4 + 1e-6; }
const diff = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);

export class Game {
  /** papers: [{ id, tier }], get(id) returns the paper itself. */
  constructor(seed, papers, get, size) { this.r = rng(seed); this.seed = seed; this.papers = papers; this.get = get; this.size = size; this.n = 0; this.score = 0; this.lives = 3; this.streak = 0; this.bestStreak = 0; this.perks = {}; this.ev = []; this.last = null; this.over = false; this.total = 0; this.perfects = 0; }
  has(k) { return this.perks[k] || 0; }
  say(type, o = {}) { this.ev.push({ type, ...o }); }
  nextRoom(force) {
    const n = ++this.n; let plan = planRoom(n, this.r, this.papers); for (let i = 0; i < 6 && plan.paper.id === this.last; i++) plan = planRoom(n, this.r, this.papers); Object.assign(plan, force); this.last = plan.paper.id; this.plan = plan; this.paper = this.get(plan.paper.id);
    this.tol = Math.max(3.1, 6.4 - n * 0.24) * (1 + 0.28 * this.has('silk')); this.yT = yard(this.paper, this.tol); this.y2 = yard(this.paper, 2.3);
    this.off = [this.r() * this.paper.w, this.r() * this.paper.h]; this.home = this.off.slice(); this.vel = [0, 0]; if (plan.tricks.includes('drift')) { const a = this.r() * 6.28, s = 7 + Math.min(12, n * 0.8); this.vel = [Math.cos(a) * s, Math.sin(a) * s]; }
    this.seam = plan.tricks.includes('seam') ? { x: this.size.w * (0.42 + this.r() * 0.16), dx: this.paper.w * (0.3 + 0.4 * this.r()), dy: this.paper.h * (0.3 + 0.4 * this.r()) } : null;
    this.dark = plan.tricks.includes('dark'); this.sway = plan.tricks.includes('sway'); this.t = 0; this.told = false; this.scars = []; this.motes = []; this.got = 0; this.carry = 0; this.carryPts = 0; this.sus = 0; this.luck = this.has('luck') ? 1 : 0;
    const f = this.field(); this.x = (f.x0 + f.x1) / 2; this.y = f.y0 + (f.y1 - f.y0) * 0.6; this.vx = this.vy = 0; this.print(); this.stun = 0; this.done = 0; this.moteT = 0; this.cat = { mode: 'nap', t: this.napTime() + (n === 1 ? 4 : 1), len: 1, open: 0, again: false, alert: 0 }; this.looks = 0; for (let i = 0; i < 3; i++) this.sow(); this.q = this.miss(this.x, this.y); this.say('room', { plan });
  }
  field() { const s = this.size; return { x0: 44, x1: s.w - 44, y0: s.top + 44, y1: s.h - 46 }; }
  /** The moth takes its colours from a random spot of the paper, never right where it is standing. */
  print() { const p = this.paper; let i = 0; do { this.skin = [this.r() * p.w, this.r() * p.h]; } while (this.miss(this.x, this.y) < 3 && ++i < 30); }
  napTime() { const c = this.plan.cat.nap, rush = Math.max(0.55, 1 - this.n * 0.018 - Math.min(0.3, (this.t || 0) / 240)); return (c[0] + this.r() * (c[1] - c[0])) * rush * (1 + 0.22 * this.has('lull')); }
  warn() { return Math.max(0.6, this.plan.cat.warn - this.n * 0.018) + 0.35 * this.has('ears'); }
  /** Which bit of the paper is on the wall at x, y. */
  wall(x, y) { const s = this.seam; return s && x > s.x ? [x + this.off[0] + s.dx, y + this.off[1] + s.dy] : [x + this.off[0], y + this.off[1]]; }
  scarred(x, y) { for (const s of this.scars) { const c = Math.cos(s.a), n = Math.sin(s.a), dx = x - s.x, dy = y - s.y, u = dx * c + dy * n, v = -dx * n + dy * c; if (Math.abs(u) < 34) for (let k = -1.5; k < 2; k++) if (Math.abs(v - k * 11) < 2.6 * (1 - (u / 34) ** 2)) return true; } return false; }
  /** 0 is a perfect match, 1 is just hidden, more is visible. */
  miss(x, y, yard = this.yT) { let e = 0; const p = this.paper, [sx, sy] = this.skin, sc = this.scars.length; for (const [dx, dy] of DOTS) { const w = this.wall(x + dx, y + dy); e += sc && this.scarred(x + dx, y + dy) ? 1.6 : diff(p.at(w[0], w[1]), p.at(sx + dx, sy + dy)); } return e / DOTS.length / yard; }
  /** The nearest spot where the moth fits exactly (used by the demo player, tests and the first lesson). */
  hide(x = this.x, y = this.y) { const f = this.field(), p = this.paper, s = this.seam; let best = null, bd = 1e9; for (const side of s ? [0, 1] : [0]) { const ox = this.off[0] + (side ? s.dx : 0), oy = this.off[1] + (side ? s.dy : 0), bx = mod(this.skin[0] - ox, p.w), by = mod(this.skin[1] - oy, p.h); for (let X = bx - p.w; X < f.x1 + p.w; X += p.w) for (let Y = by - p.h; Y < f.y1 + p.h; Y += p.h) { if (X < f.x0 || X > f.x1 || Y < f.y0 || Y > f.y1 || (s && Math.abs(X - s.x) < 50) || (s && X > s.x !== !!side) || this.scars.some((c) => Math.hypot(c.x - X, c.y - Y) < 72)) continue; const d = Math.hypot(X - x, Y - y); if (d < bd) { bd = d; best = [X, Y]; } } } return best; }
  /** Pollen grows in little trails; some follow the pattern so a bold moth can eat while being stared at. */
  sow() { const f = this.field(), a = this.plan.paper.slide ?? this.r() * 6.28, along = this.plan.paper.slide !== undefined ? a : a, k = 3 + Math.floor(this.r() * 3); let x = 0, y = 0; for (let i = 0; i < 12; i++) { x = f.x0 + this.r() * (f.x1 - f.x0); y = f.y0 + this.r() * (f.y1 - f.y0); if (Math.hypot(x - this.x, y - this.y) > 110 && !this.motes.some((m) => Math.hypot(m.x - x, m.y - y) < 60)) break; } const s = (x + Math.cos(along) * 30 * k > f.x1 || x + Math.cos(along) * 30 * k < f.x0 ? -1 : 1), sy = y + Math.sin(along) * 30 * k > f.y1 || y + Math.sin(along) * 30 * k < f.y0 ? -1 : 1; for (let i = 0; i < k; i++) this.motes.push({ x: clamp(x + Math.cos(along) * s * 30 * i, f.x0 - 16, f.x1 + 16), y: clamp(y + Math.sin(along) * sy * 30 * i, f.y0 - 16, f.y1 + 16), t: -i * 0.07, big: i === k - 1 && this.r() < 0.35 }); }
  move(dx, dy) { if (this.stun > 0 || this.done) return; this.want = [(this.want?.[0] || 0) + dx, (this.want?.[1] || 0) + dy]; }
  step(dt) {
    if (this.over) return; this.t += dt; const f = this.field(), c = this.cat, plan = this.plan;
    if (this.done) { this.done += dt; return; }
    if (this.sway) { this.off[0] = this.home[0] + Math.sin(this.t * 0.8) * 26; this.off[1] = this.home[1] + Math.cos(this.t * 0.55) * 12; } else { this.off[0] += this.vel[0] * dt; this.off[1] += this.vel[1] * dt; }
    // flight: the moth goes where the finger went, but never faster than wings allow
    const w = this.want || [0, 0], max = 1150 * dt, d = Math.hypot(...w), k = d > max ? max / d : 1, ox = this.x, oy = this.y; this.x = clamp(this.x + w[0] * k, f.x0, f.x1); this.y = clamp(this.y + w[1] * k, f.y0, f.y1); this.want = k < 1 ? [w[0] * (1 - k) * 0.6, w[1] * (1 - k) * 0.6] : null;
    if (this.stun > 0) { this.stun -= dt; const h = this.fling; this.x = clamp(this.x + h[0] * dt, f.x0, f.x1); this.y = clamp(this.y + h[1] * dt, f.y0, f.y1); h[0] *= 1 - 2.5 * dt; h[1] *= 1 - 2.5 * dt; }
    this.speed = Math.hypot(this.x - ox, this.y - oy) / dt; this.q = this.miss(this.x, this.y);
    // nearly there: the feet feel for the pattern
    if (this.speed < 46 && this.stun <= 0 && this.q > 0.05 && this.q < 1.7 + this.has('steady') * 0.9) { const e = 1.4, a = this.miss(this.x + e, this.y), b = this.miss(this.x - e, this.y), g = this.miss(this.x, this.y + e), h = this.miss(this.x, this.y - e), gx = a - b, gy = g - h, m = Math.hypot(gx, gy), v = (15 + 24 * this.has('steady')) * dt * Math.min(1, this.q); if (m > 1e-4 && Math.min(a, b, g, h) < this.q) { this.x = clamp(this.x - (gx / m) * v, f.x0, f.x1); this.y = clamp(this.y - (gy / m) * v, f.y0, f.y1); this.q = this.miss(this.x, this.y); } }
    const hid = this.q <= 1; if (hid && !this.wasHid) this.say('fit'); if (hid || this.q > 1.25) this.wasHid = hid;
    // pollen
    const reach = 40 + 22 * this.has('pull'), look = c.mode === 'look'; for (const m of this.motes) { m.t += dt; if (m.t > 0.2 && !m.got && this.stun <= 0) { const D = Math.hypot(m.x - this.x, m.y - this.y); if (D < reach && this.carry >= FULL) { if (!this.told) { this.told = true; this.say('full'); } } else if (D < reach) { m.got = true; const v = (m.big ? 30 : 10) * (1 + 0.5 * this.has('sweet')) * (look ? (this.has('bold') ? 5 : 3) : 1); this.carry += m.big ? 2 : 1; this.carryPts += v; this.say('mote', { x: m.x, y: m.y, big: m.big, bold: look, v }); } } }
    if (this.motes.some((m) => m.got)) this.motes = this.motes.filter((m) => !m.got); this.moteT -= dt; if (this.motes.length < 9 && this.moteT <= 0) { this.sow(); this.moteT = 1.6; }
    this.cats(dt, c, plan);
  }
  cats(dt, c, plan) {
    c.t -= dt; const going = c.mode === 'look' || c.mode === 'swipe' ? 1 : 0; c.open += (going - c.open) * Math.min(1, dt * (going ? 16 : 9));
    if (c.mode === 'nap') { this.sus = Math.max(0, this.sus - dt * 0.35); c.alert = 0; if (c.t <= 0) { c.mode = 'stir'; c.bluff = this.looks > 0 && !!plan.cat.bluff && this.r() < plan.cat.bluff; c.t = c.len = this.warn(); this.say('stir'); } }
    else if (c.mode === 'stir') { c.alert = 1 - c.t / c.len; if (c.t <= 0) { if (c.bluff) { c.mode = 'nap'; c.t = this.napTime() * 0.55; this.say('bluff'); } else this.open(c, plan); } }
    else if (c.mode === 'look') {
      c.seen += dt; c.worst = Math.max(c.worst, c.seen > 0.3 ? this.q : 0); if (c.seen > 0.3) { c.sum += this.miss(this.x, this.y, this.y2) * dt; c.n += dt; if (this.q > 1 && this.stun <= 0) this.sus += dt * clamp((this.q - 1) * 0.75 + 0.28, 0, 2.3) * (1.15 + this.n * 0.035) / (1 + 0.45 * this.has('calm')); else this.sus = Math.max(0, this.sus - dt * 0.3); }
      if (this.sus >= 1) { this.pounce(c); return; } if (c.t <= 0) { if (plan.cat.twice && !c.again && this.r() < plan.cat.twice) { c.mode = 'blink'; c.t = 0.75; this.say('blink'); } else this.survive(c); }
    } else if (c.mode === 'blink') { if (c.t <= 0) { const w = c.worst, s = c.sum, n = c.n; this.open(c, plan); c.again = true; c.worst = w; c.sum = s; c.n = n; } }
    else if (c.mode === 'swipe') { if (c.t <= 0) { c.mode = 'nap'; c.t = this.napTime(); if (this.lives <= 0) { this.over = true; this.say('over'); } } }
  }
  open(c, plan) { const [a, b] = plan.cat.look; c.mode = 'look'; c.t = a + this.r() * (b - a) + Math.min(0.8, this.n * 0.03); c.seen = 0; c.worst = 0; c.sum = 0; c.n = 0; c.again = false; this.looks++; this.say('look'); }
  /** The cat closed its eyes and you are still here: whatever you carried is safe. */
  survive(c) {
    c.mode = 'nap'; c.t = this.napTime(); const clean = c.worst <= 1, perfect = clean && c.n > 0 && c.sum / c.n < 1; if (!clean) this.streak = 0; else if (this.carry) this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak); if (perfect) this.perfects++; const mult = 1 + Math.min(9, Math.max(0, this.streak - 1)) * 0.5, pts = Math.round(((this.carryPts + (clean && this.carry ? 20 : 0)) * mult * (perfect ? 1.5 : 1)) / 5) * 5; this.score += pts; this.got += this.carry; this.total += this.carry; this.say('safe', { clean, perfect, pts, mult, n: this.carry }); this.carry = 0; this.carryPts = 0; this.sus = 0; this.told = false;
    if (this.got >= plan_need(this)) { this.done = 0.001; const bonus = 100 + this.n * 25 + this.lives * 20; this.score += bonus; this.say('clear', { bonus }); } else if (this.n >= 6) { this.print(); this.say('print'); }
  }
  pounce(c) {
    const miss = this.luck > 0; c.mode = 'swipe'; c.t = 1.15; this.sus = 0; this.streak = 0; this.say('pounce', { x: this.x, y: this.y, miss, lost: this.carry }); this.scars.push({ x: this.x, y: this.y, a: 1.1 + this.r() * 0.9 }); if (this.scars.length > 4) this.scars.shift(); if (miss) this.luck = 0; else { this.lives--; this.told = false; this.carry = 0; this.carryPts = 0; }
    const f = this.field(), a = Math.atan2((f.y0 + f.y1) / 2 - this.y, (f.x0 + f.x1) / 2 - this.x) + (this.r() - 0.5) * 1.6; this.fling = [Math.cos(a) * 460, Math.sin(a) * 460]; this.stun = 0.8; this.want = null;
  }
  offer() { const l = PERKS.filter((p) => this.has(p.id) < (p.max || (p.id === 'luck' || p.id === 'bold' ? 1 : 2)) && (p.id !== 'life' || this.lives < 5)), out = []; while (out.length < 3 && l.length) out.push(l.splice(Math.floor(this.r() * l.length), 1)[0]); return out; }
  take(id) { this.perks[id] = this.has(id) + 1; if (id === 'life') this.lives++; }
}
const plan_need = (g) => g.plan.need;

/** The demo player: eats while the cat sleeps, hides when it stirs. skill 0..1 */
export function botMove(g, dt, skill = 1, mem = {}) {
  if (g.done || g.stun > 0) { mem.t = 0; return; } const c = g.cat, danger = c.mode === 'look' || c.mode === 'blink' || (c.mode === 'stir' && 1 - c.t / c.len > 0.25 * (1.6 - skill)); let t = null;
  if (danger || g.carry >= FULL) { if (!mem.err || mem.look !== g.looks + c.mode[0]) { mem.look = g.looks + c.mode[0]; const e = (1 - skill) * 16 + 0.4; mem.err = [(Math.random() - 0.5) * e, (Math.random() - 0.5) * e]; } const h = g.hide(); if (h) t = [h[0] + mem.err[0], h[1] + mem.err[1]]; } else { let bd = 1e9; for (const m of g.motes) { const d = Math.hypot(m.x - g.x, m.y - g.y); if (d < bd) { bd = d; t = [m.x, m.y]; } } if (bd < 30) t = null; }
  if (!t) return; const dx = t[0] - g.x, dy = t[1] - g.y, d = Math.hypot(dx, dy), sp = danger ? 340 + 180 * skill : 210, m = Math.min(d, Math.min(sp, d * 7 + 8) * dt); if (d > 0.3) g.move((dx / d) * m, (dy / d) * m);
}
