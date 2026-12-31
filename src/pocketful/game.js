/** Pocketful's rules, with no drawing. The quilt is flat; the zip is a trail of points that gapes open in the middle. */
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), T = Math.PI * 2;
/** r: size. v: walking speed. need: how wide the gap must be before it falls. */
export const KINDS = {
  sheep: { name: 'Sheep', pts: 10, r: 17, v: 20, note: 'Wanders. Easily pocketed.', from: 1 },
  pig: { name: 'Pig', pts: 10, r: 17, v: 34, note: 'Trots over to see what the hole is.', from: 2 },
  hen: { name: 'Hen', pts: 20, r: 14, v: 30, note: 'Runs from the zip.', from: 3 },
  frog: { name: 'Frog', pts: 30, r: 14, v: 0, note: 'Hops clean over the gap.', from: 5 },
  cow: { name: 'Cow', pts: 60, r: 26, v: 13, need: 25, note: 'Too big for a small gap. Make a long one, or loop it.', from: 6 },
  cat: { name: 'Cat', pts: 40, r: 16, v: 60, note: 'Dashes, stops, washes, dashes.', from: 8 },
};
export const FOES = { hog: { name: 'Pincushion', r: 17, v: 15, note: 'Never cut into one. A loop right round it is fine.' }, sock: { name: 'Odd sock', r: 15, v: 62, note: 'Climbs out if the zip stays open too long. Shove it back in.' } };
export const PERKS = [
  { id: 'long', name: 'Longer zip', note: 'The gap can be a third longer.', max: 3 }, { id: 'wide', name: 'Bigger mouth', note: 'The gap opens wider.', max: 3 }, { id: 'quick', name: 'Beeswax', note: 'The zip closes much faster.', max: 2 }, { id: 'calm', name: 'Lavender bag', note: 'Socks take longer to climb out.', max: 3 },
  { id: 'cloth', name: 'Good scissors', note: 'Everything dropped by a loop counts double.', max: 2 }, { id: 'clock', name: 'Late supper', note: 'Eight more seconds in every round.', max: 3 }, { id: 'thimble', name: 'Thimble', note: 'The first jab in each round doesn’t hurt.', max: 1 }, { id: 'heart', name: 'Spare button', note: 'One more life.', max: 9 }, { id: 'lure', name: 'Sugar lumps', note: 'Everything ambles towards the gap.', max: 2 }, { id: 'luck', name: 'Lucky thread', note: 'Rare colours turn up more often.', max: 2 },
];
const cross = (a, b, c, d) => { const x = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x); if (Math.abs(x) < 1e-9) return null; const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / x, u = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / x; return t > 0 && t <= 1 && u >= 0 && u <= 1 ? t : null; };
export const inside = (p, l) => { let on = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) on = !on; } return on; };

export class Game {
  constructor(seed, size) { this.r = rng(seed); this.seed = seed; this.size = size; this.round = 0; this.score = 0; this.lives = 3; this.perks = {}; this.ev = []; this.over = false; this.id = 0; this.total = 0; this.best = 0; this.loops = 0; this.found = {}; }
  has(k) { return this.perks[k] || 0; }
  say(type, o = {}) { this.ev.push({ type, ...o }); }
  field() { const s = this.size; return { x0: 24, x1: s.w - 24, y0: s.top + 24, y1: s.h - s.bottom - 20 }; }
  max() { return 430 * (1 + 0.34 * this.has('long')); }
  mouth() { return 25 + 5 * this.has('wide'); }
  nextRound() {
    const n = ++this.round, r = this.r, f = this.field(); this.foes = []; this.beasts = []; this.falls = []; this.patches = []; this.pot = []; this.done = 0; this.t = 0; this.pts = []; this.s0 = this.s1 = 0; this.mode = 'shut'; this.open = 0; this.spawnT = 0; this.jam = 0; this.thimble = this.has('thimble'); this.x = (f.x0 + f.x1) / 2; this.y = (f.y0 + f.y1) / 2; this.dir = -Math.PI / 2;
    const all = Object.keys(KINDS).filter((k) => KINDS[k].from <= n), fresh = all.filter((k) => KINDS[k].from === n), others = all.filter((k) => !fresh.includes(k)), pick = [...fresh]; while (pick.length < Math.min(all.length, n < 2 ? 1 : n < 7 ? 2 : 3)) { const k = others[Math.floor(r() * others.length)]; if (!pick.includes(k)) pick.push(k); } const units = 8 + Math.min(20, n * 1.8); this.order = Object.fromEntries(pick.map((k) => [k, Math.max(1, Math.round((units / pick.length) * (k === 'cow' ? 0.4 : k === 'cat' || k === 'frog' ? 0.6 : 1)))])); this.need = { ...this.order }; this.all = all; this.time = this.span = Math.round(31 + Object.values(this.order).reduce((a, b) => a + b, 0) - Math.min(12, n * 0.7)) + 8 * this.has('clock');
    this.hogs = n < 3 ? 0 : Math.min(6, 1 + Math.floor((n - 3) / 2.2)); this.crowd = 9 + Math.min(4, Math.floor(n / 2)); for (let i = 0; i < this.crowd; i++) this.spawn(true); for (let i = 0; i < this.hogs; i++) this.foe('hog', true); this.say('round', { n, fresh });
  }
  spot(margin = 0) { const f = this.field(), r = this.r; let x, y, i = 0; do { x = f.x0 + margin + r() * (f.x1 - f.x0 - margin * 2); y = f.y0 + margin + r() * (f.y1 - f.y0 - margin * 2); } while (Math.hypot(x - this.x, y - this.y) < 95 && ++i < 20); return [x, y]; }
  edge() { const f = this.field(), r = this.r, s = Math.floor(r() * 4); return s === 0 ? [f.x0 - 50, f.y0 + r() * (f.y1 - f.y0)] : s === 1 ? [f.x1 + 50, f.y0 + r() * (f.y1 - f.y0)] : [f.x0 + r() * (f.x1 - f.x0), f.y1 + 60]; }
  spawn(now) { const r = this.r, open = Object.keys(this.need).filter((k) => this.need[k] > 0), short = open.filter((k) => this.beasts.filter((b) => b.kind === k).length < Math.min(4, this.need[k] + 1)), pool = short.length ? short : this.all, kind = pool[Math.floor(r() * pool.length)], K = KINDS[kind], [x, y] = now ? this.spot(10) : this.edge(), q = r() / (1 + 0.8 * this.has('luck')), rare = this.round > 1 || !now ? (q < 0.012 ? 2 : q < 0.06 ? 1 : 0) : 0; this.beasts.push({ id: this.id++, kind, r: K.r, rare, x, y, a: r() * T, go: null, wait: r() * 2, hop: 0, z: 0, face: r() < 0.5 ? -1 : 1, walk: 0, born: 0 }); }
  foe(kind, now, at) { const [x, y] = at || (now ? this.spot(14) : this.edge()); this.foes.push({ id: this.id++, kind, r: FOES[kind].r, x, y, a: this.r() * T, wait: 0, face: 1, walk: 0, born: 0, z: 0, dizzy: at ? 0.7 : 0 }); }
  /** Half the width of the gap at distance s along the zip. */
  gap(s) { const a = s - this.s0, b = this.s1 - s; if (a <= 0 || b <= 0) return 0; return this.mouth() * Math.sqrt(Math.min(1, a / 75)) * Math.sqrt(Math.min(1, b / 60)); }
  length() { return this.s1 - this.s0; }
  /** The nearest open bit of zip: [distance, half width there, point]. */
  near(x, y) { let bd = 1e9, bg = 0, bp = null; for (const p of this.pts) { if (p.s < this.s0) continue; const d = Math.hypot(p.x - x, p.y - y), g = this.gap(p.s); if (d - g < bd - bg) { bd = d; bg = g; bp = p; } } return [bd, bg, bp]; }
  /** Put the pull down somewhere else. Only when the zip is shut. */
  hop(x, y) { if (this.mode !== 'shut' || this.done || this.jam > 0) return false; const f = this.field(); this.x = clamp(x, f.x0, f.x1); this.y = clamp(y, f.y0, f.y1); this.say('hop'); return true; }
  grab() { this.held = true; this.want = [0, 0]; }
  drag(dx, dy) { if (!this.held) return; this.want[0] += dx; this.want[1] += dy; }
  drop() { this.held = false; this.want = [0, 0]; if (this.mode === 'open') { this.mode = 'closing'; this.say('close'); } }
  step(dt) {
    if (this.over) return; if (this.done) { this.done += dt; this.fallStep(dt); this.shut(dt); return; } this.t += dt; this.jam = Math.max(0, this.jam - dt); this.time -= dt; if (this.time <= 0) { this.time = 20; this.hurt('late'); if (this.over) return; }
    this.pull(dt); this.shut(dt); if (this.mode !== 'shut') { this.open += dt; const lim = Math.max(1.5, 2.7 - this.round * 0.06) * (1 + 0.4 * this.has('calm')); this.stir = clamp(this.open / lim, 0, 1); if (this.open > lim && this.length() > 60) { const p = this.pts.filter((q) => q.s > this.s0 + 20 && q.s < this.s1 - 20), q = p[Math.floor(this.r() * p.length)]; if (q && this.round > 1) { this.foe('sock', true, [q.x, q.y]); this.say('sock', { x: q.x, y: q.y }); } this.open = lim * 0.45; } } else { this.stir = 0; }
    this.spawnT -= dt; const n = this.beasts.length; if (this.spawnT <= 0 && n < 9 + Math.min(6, this.round)) { this.spawn(); this.spawnT = n < 6 ? 0.5 : 1.2; } if (this.foes.filter((f) => f.kind === 'hog').length < this.hogs && this.r() < dt * 0.2) this.foe('hog');
    for (const b of this.beasts) this.roam(b, dt); for (const f of this.foes) this.prowl(f, dt); this.fallStep(dt); this.swallow();
  }
  pull(dt) {
    if (!this.held || this.jam > 0) { this.want = [0, 0]; return; } const [wx, wy] = this.want, d = Math.hypot(wx, wy); if (d < 0.5) return; const m = Math.min(d, 1000 * dt), f = this.field(), ox = this.x, oy = this.y; this.x = clamp(ox + (wx / d) * m, f.x0 - 8, f.x1 + 8); this.y = clamp(oy + (wy / d) * m, f.y0 - 8, f.y1 + 8); this.want = [wx * (1 - m / d), wy * (1 - m / d)]; const l = Math.hypot(this.x - ox, this.y - oy); if (l < 0.01) return;
    if (this.mode !== 'open') { if (this.mode === 'closing') this.bank(); this.mode = 'open'; this.pts = [{ x: ox, y: oy, s: 0 }]; this.s0 = this.s1 = 0; this.open = 0; this.say('open'); }
    const a = Math.atan2(this.y - oy, this.x - ox); let da = a - this.dir; da = Math.atan2(Math.sin(da), Math.cos(da)); this.dir += da * Math.min(1, l / 14); const last = this.pts[this.pts.length - 1], parts = Math.max(1, Math.ceil(Math.hypot(this.x - last.x, this.y - last.y) / 7)); if (Math.hypot(this.x - last.x, this.y - last.y) < 4) return;
    for (let i = 1; i <= parts; i++) { const p = { x: last.x + ((this.x - last.x) * i) / parts, y: last.y + ((this.y - last.y) * i) / parts }, q = this.pts[this.pts.length - 1]; p.s = q.s + Math.hypot(p.x - q.x, p.y - q.y); this.s1 = p.s; this.s0 = Math.max(this.s0, this.s1 - this.max()); const hit = this.crossing(q, p); this.pts.push(p); if (hit >= 0) { this.loop(hit); return; } }
    this.trim();
  }
  trim() { while (this.pts.length > 2 && this.pts[1].s < this.s0) this.pts.shift(); }
  crossing(a, b) { const P = this.pts; for (let i = 0; i < P.length - 1; i++) { if (P[i].s < this.s0 || a.s - P[i].s < 85) continue; if (cross(a, b, P[i], P[i + 1]) !== null) return i; } return -1; }
  /** The zip met itself: everything inside the loop goes down with the cloth. */
  loop(i) {
    const poly = this.pts.slice(i).map(({ x, y }) => ({ x, y })); let area = 0; poly.forEach((p, k) => { const q = poly[(k + 1) % poly.length]; area += p.x * q.y - q.x * p.y; }); area = Math.abs(area) / 2; const c = { x: poly.reduce((s, p) => s + p.x, 0) / poly.length, y: poly.reduce((s, p) => s + p.y, 0) / poly.length }; let n = 0;
    for (const l of [this.beasts, this.foes]) for (let k = l.length - 1; k >= 0; k--) if (inside(l[k], poly)) { const [b] = l.splice(k, 1); this.take(b, c, true); n++; }
    this.patches.push({ poly, c, t: 0 }); this.loops++; this.say('loop', { n, area, x: c.x, y: c.y }); this.pts = [{ x: this.x, y: this.y, s: 0 }]; this.s0 = this.s1 = 0; this.mode = 'shut'; this.open = 0; this.bank();
  }
  shut(dt) { if (this.mode !== 'closing') return; this.s0 += (520 + 260 * this.has('quick')) * dt; this.trim(); if (this.s0 >= this.s1) { this.mode = 'shut'; this.pts = []; this.s0 = this.s1 = 0; this.open = 0; this.bank(); } }
  take(b, c, loop) { b.to = c; b.ft = 0; b.loop = loop; this.falls.push(b); const foe = !!FOES[b.kind]; this.pot.push({ kind: b.kind, rare: b.rare || 0, pts: (foe ? 30 : KINDS[b.kind].pts * [1, 5, 25][b.rare]) * (loop ? 1 + this.has('cloth') : 1) }); this.say('fall', { kind: b.kind, rare: b.rare || 0, x: b.x, y: b.y, n: this.pot.length }); }
  swallow() {
    if (this.mode === 'shut') return; for (let k = this.beasts.length - 1; k >= 0; k--) { const b = this.beasts[k]; if (b.z > 4) continue; const [d, g, p] = this.near(b.x, b.y), need = KINDS[b.kind].need || 0; if (g > 10 && d < g && g >= need) { this.beasts.splice(k, 1); this.take(b, p, false); } }
    for (let k = this.foes.length - 1; k >= 0; k--) { const f = this.foes[k], [d, g, p] = this.near(f.x, f.y); if (f.kind === 'sock') { if (!(f.dizzy > 0) && g > 10 && d < g) { this.foes.splice(k, 1); this.take(f, p, false); } } else if (d < g + f.r * 0.62 && this.length() > 24) { this.jab(f); return; } }
  }
  /** Cut into a pincushion: the zip jams, and whatever was falling climbs back out. */
  jab(f) { this.say('jab', { x: f.x, y: f.y, lost: this.pot.length }); this.pot = []; this.mode = 'shut'; this.pts = []; this.s0 = this.s1 = 0; this.open = 0; this.jam = 0.7; const a = Math.atan2(this.y - f.y, this.x - f.x), F = this.field(); this.x = clamp(this.x + Math.cos(a) * 40, F.x0, F.x1); this.y = clamp(this.y + Math.sin(a) * 40, F.y0, F.y1); if (this.thimble) { this.thimble = 0; this.say('saved'); } else this.hurt('jab'); }
  hurt(why) { this.lives--; this.say('hurt', { why }); if (this.lives <= 0) { this.over = true; this.say('over', { why }); } }
  /** The zip is shut: the more that went in together, the more each one is worth. */
  bank() {
    const n = this.pot.length; if (!n) return; let base = 0; for (const p of this.pot) { base += p.pts; if (KINDS[p.kind]) { this.total++; const k = p.kind + p.rare; this.found[k] = (this.found[k] || 0) + 1; if (this.need[p.kind] > 0) this.need[p.kind]--; } } const pts = base * n; this.score += pts; this.best = Math.max(this.best, n); this.pot = []; this.say('bank', { n, pts, x: this.x, y: this.y });
    if (!this.done && Object.values(this.need).every((v) => v <= 0)) { const bonus = Math.ceil(this.time) * 10; this.score += bonus; this.done = 0.001; this.held = false; this.say('clear', { bonus }); }
  }
  roam(b, dt) {
    const K = KINDS[b.kind], f = this.field(), r = this.r; b.born += dt; b.wait -= dt; let vx = 0, vy = 0; const out = b.x < f.x0 || b.x > f.x1 || b.y < f.y0 || b.y > f.y1; const D = Math.hypot(this.x - b.x, this.y - b.y), live = this.mode !== 'shut';
    if (b.kind === 'frog') { if (b.hop > 0) { b.hop -= dt; const k = 1 - Math.max(0, b.hop) / 0.5; b.x += b.jx * dt * 2; b.y += b.jy * dt * 2; b.z = Math.sin(k * Math.PI) * 30; if (b.hop <= 0) { b.z = 0; b.wait = 0.9 + r() * 1.3; } } else if (b.wait <= 0) { let a = r() * T; if (out) a = Math.atan2((f.y0 + f.y1) / 2 - b.y, (f.x0 + f.x1) / 2 - b.x); const l = 45 + r() * 30; b.jx = Math.cos(a) * l; b.jy = Math.sin(a) * l; if (!out && (b.x + b.jx < f.x0 || b.x + b.jx > f.x1)) b.jx *= -1; if (!out && (b.y + b.jy < f.y0 || b.y + b.jy > f.y1)) b.jy *= -1; b.hop = 0.5; b.face = b.jx < 0 ? -1 : 1; } return; }
    if (out) { const a = Math.atan2((f.y0 + f.y1) / 2 - b.y, (f.x0 + f.x1) / 2 - b.x); b.a = a; vx = Math.cos(a) * Math.max(44, K.v); vy = Math.sin(a) * Math.max(44, K.v); }
    else if (b.kind === 'hen' && live && D < 96) { const a = Math.atan2(b.y - this.y, b.x - this.x); vx = Math.cos(a) * 118; vy = Math.sin(a) * 118; b.panic = 0.3; }
    else if (b.kind === 'cat') { if (b.wait <= 0) { b.dash = b.dash > 0 ? 0 : 0.8 + r() * 0.5; b.wait = b.dash || 1.5 + r() * 1.5; b.a = r() * T; } if (b.dash > 0) { vx = Math.cos(b.a) * 130; vy = Math.sin(b.a) * 130; } }
    else { if (b.wait <= 0) { b.wait = 1.2 + r() * 2.4; b.a += (r() - 0.5) * 2.4; b.still = r() < 0.28; } if (!b.still) { vx = Math.cos(b.a) * K.v; vy = Math.sin(b.a) * K.v; } }
    const pullTo = (b.kind === 'pig' ? 78 : 0) + this.has('lure') * 26; if (live && pullTo && this.length() > 40 && !out && !(b.panic > 0)) { const [d, , p] = this.near(b.x, b.y); if (p && d < 150) { const a = Math.atan2(p.y - b.y, p.x - b.x); vx += Math.cos(a) * pullTo; vy += Math.sin(a) * pullTo; } } b.panic = Math.max(0, (b.panic || 0) - dt);
    this.step1(b, vx, vy, dt, out);
  }
  step1(b, vx, vy, dt, out) { const f = this.field(); for (const l of [this.beasts, this.foes]) for (const o of l) if (o !== b) { const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy), m = (b.r + o.r) * 0.82; if (d < m && d > 0.01) { vx += (dx / d) * (m - d) * 5; vy += (dy / d) * (m - d) * 5; } } b.x += vx * dt; b.y += vy * dt; if (!out) { if (b.x < f.x0 || b.x > f.x1) { b.a = Math.PI - b.a; b.x = clamp(b.x, f.x0, f.x1); } if (b.y < f.y0 || b.y > f.y1) { b.a = -b.a; b.y = clamp(b.y, f.y0, f.y1); } } const v = Math.hypot(vx, vy); b.speed = v; b.walk += v * dt; if (Math.abs(vx) > 6) b.face = vx < 0 ? -1 : 1; }
  prowl(b, dt) { const F = this.field(), r = this.r; b.born += dt; b.wait -= dt; const out = b.x < F.x0 || b.x > F.x1 || b.y > F.y1 || b.y < F.y0; let vx, vy; if (out) b.a = Math.atan2((F.y0 + F.y1) / 2 - b.y, (F.x0 + F.x1) / 2 - b.x); if (b.kind === 'sock') { b.dizzy -= dt; if (b.dizzy > 0) return; if (b.wait <= 0) { b.wait = 0.8 + r(); b.a = r() < 0.5 ? r() * T : Math.atan2(this.y - b.y, this.x - b.x); } b.bite = (b.bite || 0) + dt; if (b.bite > 7) { b.bite = 0; const t = this.beasts.find((x) => Math.hypot(x.x - b.x, x.y - b.y) < 70); if (t) { this.beasts.splice(this.beasts.indexOf(t), 1); this.time = Math.max(3, this.time - 4); this.say('chomp', { x: t.x, y: t.y }); } } vx = Math.cos(b.a) * 62; vy = Math.sin(b.a) * 62; } else { if (b.wait <= 0) { b.wait = 2 + r() * 2; b.a += (r() - 0.5) * 2; } const v = 14 + Math.min(16, this.round); vx = Math.cos(b.a) * v; vy = Math.sin(b.a) * v; } this.step1(b, vx, vy, dt, out); }
  fallStep(dt) { for (const b of this.falls) b.ft += dt; this.falls = this.falls.filter((b) => b.ft < 0.7); for (const p of this.patches) p.t += dt; this.patches = this.patches.filter((p) => p.t < 1.35); }
  offer() { const l = PERKS.filter((p) => this.has(p.id) < p.max && (p.id !== 'heart' || this.lives < 5)), out = []; while (out.length < 3 && l.length) out.push(l.splice(Math.floor(this.r() * l.length), 1)[0]); return out; }
  take_(id) { this.perks[id] = this.has(id) + 1; if (id === 'heart') this.lives++; }
}
/** The demo player: runs the zip through the nearest few animals it needs, steering round pincushions. */
export function bot(g, dt, m, skill = 1) {
  if (g.done || g.over || g.jam > 0) { if (g.held) g.drop(); m.t = 0; return; } m.t = (m.t || 0) + dt; const F = g.field();
  if (g.mode === 'closing') return; if (!g.held) { if (m.t < 0.25 + (1 - skill) * 0.7) return; let best = null, bv = -1e9; for (const b of g.beasts) { if (b.x < F.x0 || b.x > F.x1 || b.y > F.y1) continue; const mates = g.beasts.filter((o) => Math.hypot(o.x - b.x, o.y - b.y) < 120).length, v = mates * 20 + (g.need[b.kind] > 0 ? 60 : 0) - (b.kind === 'cow' ? 15 : 0) - g.foes.filter((f) => f.kind === 'hog' && Math.hypot(f.x - b.x, f.y - b.y) < 70).length * 70; if (v > bv) { bv = v; best = b; } } if (!best) return; const hogs = g.foes.filter((f) => f.kind === 'hog'); let sx = best.x, sy = best.y, sv = -1e9; for (let i = 0; i < 12; i++) { const a = (i * T) / 12, x = best.x + Math.cos(a) * 85, y = best.y + Math.sin(a) * 85; if (x < F.x0 || x > F.x1 || y < F.y0 || y > F.y1) continue; const v = Math.min(200, ...hogs.map((h) => Math.hypot(h.x - x, h.y - y))); if (v > sv) { sv = v; sx = x; sy = y; } } g.hop(sx, sy); g.grab(); m.t = 0; m.got = new Set(); return; }
  if (g.open > 1.9 || g.pot.length >= 4 + skill || (g.length() > 260 && g.pot.length)) { g.drop(); m.t = 0; return; }
  let t = null, bd = 1e9; for (const b of g.beasts) { const d = Math.hypot(b.x - g.x, b.y - g.y) - (g.need[b.kind] > 0 ? 40 : 0); if (d < bd && b.y < F.y1 && b.x > F.x0 && b.x < F.x1) { bd = d; t = b; } } if (!t) { g.drop(); return; } let dx = t.x - g.x, dy = t.y - g.y, d = Math.hypot(dx, dy) || 1; if (d < 14) { dx = Math.cos(g.dir); dy = Math.sin(g.dir); d = 1; } dx /= d; dy /= d; for (const h of g.foes) if (h.kind === 'hog') { const hx = g.x - h.x, hy = g.y - h.y, D = Math.hypot(hx, hy); if (D < 82) { const k = ((82 - D) / 30) * skill; dx += (hx / D) * k; dy += (hy / D) * k; } } const l = Math.hypot(dx, dy) || 1, v = 230 + 120 * skill; g.drag((dx / l) * v * dt, (dy / l) * v * dt);
}
