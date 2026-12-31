/**
 * Ravel's rules, with no drawing. The whole blanket is one strand: stitch i sits at row i / width, column i % width.
 * Change the width and everything lands somewhere new.
 */
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const WILD = 7, KNOT = 8, NEED = 4, ROWS = 14, MIN = 4, MAX = 10;
/** Which stitches would come off at this width. Colours are numbers 0-5; WILD joins anything, KNOT only goes when a neighbour does. */
export function matches(c, w, pom = null) {
  const n = c.length, off = new Set(), near = (j) => [j % w ? j - 1 : -1, (j + 1) % w ? j + 1 : -1, j - w, j + w];
  for (let k = 0; k < 6; k++) { const seen = new Uint8Array(n); for (let i = 0; i < n; i++) { if (seen[i] || c[i] !== k) continue; const st = [i], g = []; seen[i] = 1; while (st.length) { const j = st.pop(); g.push(j); for (const m of near(j)) if (m >= 0 && m < n && !seen[m] && (c[m] === k || c[m] === WILD)) { seen[m] = 1; st.push(m); } } if (g.length >= NEED) for (const j of g) off.add(j); } }
  if (off.size) { if (pom) for (const j of [...off]) if (pom[j]) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const m = j + y * w + x, col = (j % w) + x; if (col >= 0 && col < w && m >= 0 && m < n) off.add(m); } for (const j of [...off]) for (const m of near(j)) if (m >= 0 && m < n && c[m] === KNOT) off.add(m); }
  return off;
}
/** Everything that follows from letting go at this width: [what is left, how many came off, how many steps]. */
export function settle(c, w) { let n = 0, k = 0; for (;;) { const m = matches(c, w); if (!m.size) return [c, n, k]; c = c.filter((_, i) => !m.has(i)); n += m.size; k++; } }

/** The fewest stretches that clear a strand completely, with how many first moves lead there. */
export function solve(c, w0, max, lo = 3, hi = 8) {
  let level = [[c, w0, []]]; const seen = new Set([c.join('') + w0]); let states = 0;
  for (let d = 1; d <= max; d++) { const next = [], done = []; for (const [s, w, path] of level) for (let x = lo; x <= hi; x++) { if (x === w) continue; const [r, n] = settle(s, x); if (!n) continue; states++; const p = [...path, x]; if (!r.length) done.push(p); const key = r.join('') + '/' + x; if (!seen.has(key)) { seen.add(key); next.push([r, x, p]); } } if (done.length) return { d, path: done[0], ways: done.length, states }; level = next; if (!level.length) return null; } return null;
}
/** A strand that can be cleared in exactly d stretches. The same seed always gives the same pattern. */
export function pattern(seed, d, len, colours, ways = 2) { const r = rng(seed); for (let t = 0; t < 60000; t++) { const L = len + Math.floor(r() * 5), c = [], cnt = Array(colours).fill(0); while (c.length < L) { const k = Math.floor(r() * colours), n = c.length; if (n > 1 && c[n - 1] === k && c[n - 2] === k) continue; c.push(k); cnt[k]++; } if (cnt.some((x) => x && x < 4)) continue; const w = 3 + Math.floor(r() * 6); if (matches(c, w).size) continue; const s = solve(c, w, d); if (s && s.d === d && s.ways <= ways + (t > 20000 ? 3 : 0)) return { c, w, d, path: s.path }; } return null; }

export class Endless {
  constructor(seed) { this.r = rng(seed); this.seed = seed; this.s = []; this.w = 7; this.score = 0; this.level = 1; this.cleared = 0; this.best = 0; this.big = 0; this.snips = 3; this.toward = 0; this.phase = 'idle'; this.t = 0; this.chain = 0; this.feed = 0; this.ev = []; this.id = 0; this.over = false; this.time = 0; this.sinceWild = 0; this.sinceKnot = 0; while (this.s.length < 42) this.grow(true); for (let i = 0; i < 9; i++) { const m = matches(this.cols(), this.w); if (!m.size) break; this.s = this.s.filter((_, j) => !m.has(j)); } this.ev = []; }
  say(type, o = {}) { this.ev.push({ type, ...o }); }
  cols() { return this.s.map((x) => x.c); }
  poms() { return this.s.map((x) => x.pom); }
  live() { return this.phase === 'idle' ? matches(this.cols(), this.w, this.poms()) : new Set(); }
  /** Four colours to begin with; the fifth creeps in from level 2 and the sixth from level 8. */
  dye() { const l = this.level, w = [1, 1, 1, 1, l < 2 ? 0 : Math.min(1, 0.2 + (l - 2) * 0.27), l < 8 ? 0 : Math.min(1, 0.35 + (l - 8) * 0.22)]; let v = this.r() * w.reduce((a, b) => a + b); for (let i = 0; i < 6; i++) if ((v -= w[i]) < 0) return i; return 0; }
  rate() { return Math.min(6.5, 1.3 + this.level * 0.27); }
  need() { return 60 + this.level * 12; }
  lowest() { return Math.max(MIN, Math.ceil(this.s.length / ROWS)); }
  grow(quiet) { const n = this.s.length, r = this.r; let c, pom = false; this.sinceWild++; this.sinceKnot++; if (!quiet && this.sinceWild > 46 && r() < 0.08) { c = WILD; this.sinceWild = 0; } else if (!quiet && this.level >= 4 && this.sinceKnot > 30 - this.level && r() < 0.1) { c = KNOT; this.sinceKnot = 0; } else { do c = this.dye(); while (n > 1 && this.s[n - 1].c === c && this.s[n - 2].c === c); pom = !quiet && this.level >= 2 && r() < 0.018; } this.s.push({ id: this.id++, c, pom, born: 0 }); if (!quiet) this.say('grow'); }
  /** Set the width; it can never be so narrow that the blanket reaches the floor. */
  stretch(w) { if (this.phase !== 'idle' || this.over) return false; w = Math.max(this.lowest(), Math.min(MAX, w)); if (w === this.w) return false; this.w = w; return true; }
  /** Let go: whatever has lined up comes off, and the strand closes up. */
  release() { if (this.phase !== 'idle' || this.over) return false; const m = this.live(); if (!m.size) return false; this.chain = 0; this.pop(m); return true; }
  pop(m) { this.chain++; const items = [...m].map((i) => ({ i, ...this.s[i] })), pts = m.size * 10 * this.chain * (m.size >= 12 ? 2 : 1); this.phase = 'pop'; this.t = 0.36; this.gone = m; this.score += pts; this.cleared += m.size; this.big = Math.max(this.big, m.size); this.best = Math.max(this.best, this.chain); this.toward += m.size; this.say('pop', { items, chain: this.chain, pts, n: m.size }); while (this.toward >= 45) { this.toward -= 45; if (this.snips < 5) { this.snips++; this.say('snip+'); } } }
  /** Cut one stitch out, so everything after it moves along by one. */
  snip(i) { if (this.phase !== 'idle' || this.over || this.snips < 1 || !this.s[i]) return false; this.snips--; const [x] = this.s.splice(i, 1); this.say('snip', { item: { i, ...x } }); this.phase = 'close'; this.t = 0.2; this.chain = 0; return true; }
  step(dt, holding = false) {
    if (this.over) return; this.time += dt; for (const x of this.s) x.born += dt;
    if (this.phase === 'pop') { if ((this.t -= dt) <= 0) { this.s = this.s.filter((_, i) => !this.gone.has(i)); this.phase = 'close'; this.t = 0.24; } return; }
    if (this.phase === 'close') { if ((this.t -= dt) <= 0) { this.phase = 'idle'; const m = this.live(); if (m.size) this.pop(m); else { if (this.chain) this.say('end', { chain: this.chain }); if (!this.s.length) { this.score += 1000; this.say('bare'); while (this.s.length < 24) this.grow(true); } if (this.cleared >= this.goal()) { this.level++; this.say('level', { level: this.level }); } } } return; }
    this.feed += dt * this.rate() * (this.s.length < 34 ? 3 : 1); while (this.feed >= 1) { this.feed--; this.grow(); if (this.s.length > MAX * ROWS) { this.over = true; this.say('over'); return; } if (this.w < this.lowest()) { this.w = this.lowest(); this.say('give'); } } if (!holding) { const m = this.live(); if (m.size) { this.chain = 0; this.pop(m); } }
  }
  goal() { let g = 0; for (let l = 1; l <= this.level; l++) g += 60 + l * 12; return g; }
  done() { const top = this.goal(), from = top - this.need(); return Math.max(0, Math.min(1, (this.cleared - from) / (top - from))); }
}
/** The demo player: tries every width, and takes one of the better ones. */
export function botPick(g, sharp = 1) { let best = null; for (let w = g.lowest(); w <= MAX; w++) { const [, n, k] = settle(g.cols(), w); if (n) { const v = (n + k * 5) * (sharp >= 1 ? 1 : Math.random() + sharp); if (!best || v > best.v) best = { w, v }; } } return best?.w; }
