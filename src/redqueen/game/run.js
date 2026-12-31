// A run: board after board, each with a goal and a handful of flicks. No rendering in here.
import { Table, KINDS, BASE_Y, STEP, isStriker, COIN_R } from './table.js'; import { rng, hash } from './rng.js'; import { plan } from './boards.js'; import { deal, usePower } from './charms.js';
export const VALUE = { black: 10, white: 20, queen: 100, ember: 15, glass: 0, shard: 15, lode: 30, gold: 60, ghost: 50, stone: 40, ice: 25 };
export class Run {
  constructor(o = {}) { this.seed = o.seed ?? (Math.random() * 2 ** 32) >>> 0; this.power = o.power || 'thump'; this.daily = o.daily || ''; this.n = o.n || 1; this.total = o.total || 0; this.have = { ...(o.have || {}) }; this.queens = o.queens || 0; this.bestFlick = o.bestFlick || 0; this.out = []; this.over = false; this.offer = o.offer || null; this.luck = 0; if (!this.offer) this.open(); }
  /** Enough to carry on from the start of this board, or from the charm being offered. */
  save() { const { seed, power, daily, n, have, queens, bestFlick, offer } = this; return { seed, power, daily, n, total: this.offer ? this.total : this.startTotal, have, queens, bestFlick, offer }; }
  c(id) { return this.have[id] || 0; }
  rng(tag) { return rng(hash(`${this.seed}/${this.n}/${tag}`)); }
  open() {
    const r = this.rng('board'); this.r = this.rng('play'); this.plan = plan(this.n, r, this.have); this.startTotal = this.total; this.score = 0; this.flicks = this.plan.flicks; this.used = 0; this.streak = 0; this.netUsed = false; this.held = 0; this.need = this.plan.queen?.id === 'twins' ? 2 : this.plan.queen ? 1 : 0; this.taken = 0; this.state = 'aim'; this.refills = 0;
    const t = (this.t = new Table({ friction: 0.86 ** this.c('powder'), cushion: this.c('silk') ? 0.93 : 0.74, pocket: 1.1 ** this.c('mouths'), drain: this.c('drain'), fifth: !!this.c('hole'), ...this.plan.extras }));
    const q = this.plan.queen; if (q) { const at = q.id === 'twins' ? [[-0.13, 0], [0.13, 0]] : [[0, this.c('hole') ? -0.24 : 0]]; for (const [x, y] of at) t.add('queen', ...t.spot(x, y), { proud: q.id === 'proud' }); if (q.id === 'guarded') for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.283 + 0.52; t.add('stone', ...t.spot(Math.cos(a) * 0.17, at[0][1] + Math.sin(a) * 0.17, KINDS.stone.r)); } }
    this.lay(this.plan.coins); this.striker = t.add('striker', 0, BASE_Y, { m: KINDS.striker.m * 1.25 ** this.c('heavy') }); this.place(0); this.nextPockets();
  }
  lay(coins) { const t = this.t; for (const [k, x, y] of coins) { const r = KINDS[k].r; let [px, py] = [x, y]; if (this.c('hole') && Math.hypot(px, py) < 0.17) { const a = Math.atan2(py, px) || 0.4; px = Math.cos(a) * 0.2; py = Math.sin(a) * 0.2; } [px, py] = t.spot(px, Math.min(py, BASE_Y - 0.2), r); t.add(k, px, py); } }
  nextPockets() { const last = this.lit; this.lit = this.r.int(4); if (this.lit === last) this.lit = (this.lit + 1) % 4; if (this.plan.queen?.id === 'jailer') { this.t.o.locked = [0, 1, 2, 3].map((i) => i !== this.lit); } }
  place(x) { const s = this.striker; if (!this.t.bodies.includes(s)) this.t.bodies.push(s); s.alive = true; s.vx = s.vy = 0; s.y = BASE_Y; s.x = this.t.baseline(x, 1, s); return s.x; }
  shoot(angle, power) { if (this.state !== 'aim') return; this.t.fresh(); this.used++; this.flicks--; this.state = 'roll'; this.touches = 1 + this.c('touch'); this.pots = 0; this.gain = 0; this.foul = false; this.split = false; this.queenNow = 0; this.others = 0; this.clacks = 0; this.home = this.striker.x; this.wasHeld = this.held; this.t.shoot(this.striker, angle, power); this.out.push({ t: 'shoot', power }); }
  tap() { if (this.state !== 'roll' || this.touches < 1 || !this.striker.alive || !(this.striker.vx || this.striker.vy)) return false; this.touches--; usePower(this.t, this.striker, this.power, 1.3 ** this.c('force')); return true; }
  value(b) { return VALUE[b.kind] + (b.kind === 'white' ? 15 * this.c('ivory') : 0) + (b.kind === 'black' ? 10 * this.c('ebony') : 0) - (b.kind === 'gold' ? Math.min(50, 10 * (this.used - 1 - (b.from || 0))) : 0); }
  times(b, pocket) { let m = this.pots + Math.min(3, b.banks) * (1 + this.c('bank')); if (this.c('streak')) m += Math.min(4, this.streak); if (pocket === this.lit) m *= 2 + this.c('lamp'); if (this.used === 1) m *= 1 + this.c('open'); if (this.flicks === 0 && this.c('last')) m *= 1 + 2 * this.c('last'); return m; }
  add(p) { p = Math.round(p * 1.25 ** this.c('crown')); this.gain += p; this.score += p; this.total += p; return p; }
  /** Runs the board for some fixed steps. Anything worth showing lands in this.out. */
  advance(steps) {
    const t = this.t; for (let i = 0; i < steps && this.state === 'roll'; i++) { t.step(); if (t.events.length) this.read(); if (!t.moving || t.t > 13) { this.rest(); break; } }
  }
  read() {
    const ev = this.t.events; this.t.events = []; for (const e of ev) {
      this.out.push(e);
      if (e.t === 'hit') { const s = isStriker(e.a) || isStriker(e.b); if (s && this.c('twin') && !this.split && e.v > 0.4) { this.split = true; const k = this.striker, a = Math.atan2(k.vy, k.vx) + 0.7, v = Math.max(2.2, Math.hypot(k.vx, k.vy)); this.t.add('clone', k.x, k.y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v }); this.out.push({ t: 'power', id: 'split', x: k.x, y: k.y }); } if (!s && this.c('clack') && e.v > 0.2 && this.clacks < 25) { this.clacks++; e.pts = this.add(4 * this.c('clack')); } }
      if (e.t !== 'pot') continue;
      if (e.b.kind === 'clone') continue;
      if (e.b === this.striker) { this.foul = true; if (this.c('net') && !this.netUsed) { this.netUsed = true; this.foul = false; e.saved = true; } else e.foul = true; continue; }
      if (e.b.kind === 'queen') { this.queenNow++; e.queen = true; } else this.others++;
      this.pots++; e.mult = this.times(e.b, e.pocket); e.val = this.value(e.b); e.lit = e.pocket === this.lit; e.pts = this.add(e.val * e.mult); e.n = this.pots; e.banks = e.b.banks;
      if (this.c('echo')) { const [px, py] = this.t.pockets[e.pocket]; let b = null, bd = 0.9; for (const c of this.t.coins()) { const d = Math.hypot(c.x - px, c.y - py); if (d < bd) { bd = d; b = c; } } if (b) { const v = (0.9 + bd) * (0.8 + 0.4 * this.c('echo')); b.vx += ((px - b.x) / bd) * v; b.vy += ((py - b.y) / bd) * v; } }
      if (this.plan.target && this.score >= this.plan.target && !this.told) { this.told = true; e.goal = true; }
    }
  }
  rest() {
    const t = this.t, o = this.out; t.events = []; for (const b of t.bodies) { b.vx = b.vy = 0; if (b.kind === 'clone') b.alive = false; } t.bodies = t.bodies.filter((b) => b.alive); this.told = false;
    if (this.foul) { this.flicks = Math.max(0, this.flicks - 1); o.push({ t: 'foul' }); } this.bestFlick = Math.max(this.bestFlick, this.gain); this.streak = this.pots ? this.streak + 1 : 0;
    if (this.pots >= 3 && this.c('refund')) { this.flicks++; o.push({ t: 'refund' }); }
    if (this.need) { // queens: a coin in the same flick or the next one covers her
      this.held += this.queenNow; if (this.held && this.others) { const k = Math.min(this.held, this.others); this.held -= k; this.taken += k; o.push({ t: 'covered', k, left: this.need - this.taken }); }
      const late = Math.max(0, Math.min(this.held, this.wasHeld)); if (late && !this.others) { for (let i = 0; i < late; i++) { this.held--; const [x, y] = t.spot(0, this.c('hole') ? -0.24 : 0); o.push({ t: 'back', b: t.add('queen', x, y, { proud: this.plan.queen.id === 'proud', born: true }) }); } } else if (this.held) o.push({ t: 'held' });
      if (this.plan.queen.id === 'restless') for (const b of t.bodies) if (b.kind === 'queen') { const from = [b.x, b.y]; b.x = b.y = 9; [b.x, b.y] = t.spot(this.r.range(-0.62, 0.62), this.r.range(-0.7, 0.35)); o.push({ t: 'glide', b, from }); }
    }
    this.end();
  }
  end() {
    const won = this.need ? this.taken >= this.need : this.score >= this.plan.target; const o = this.out;
    if (won) { this.state = 'won'; this.spare = this.flicks; this.bonus = this.flicks * (20 + 5 * this.n); this.total += this.bonus; this.queens += this.taken; this.luck = this.need ? 2 : 0; const r = this.rng('charm'); this.offer = deal(r, this.have, this.need || this.spare >= 2 ? 4 : 3, this.luck); o.push({ t: 'won', spare: this.spare, bonus: this.bonus }); return; }
    if (this.flicks <= 0) { this.state = 'lost'; this.over = true; o.push({ t: 'lost' }); return; }
    if (this.t.coins().filter((b) => b.kind !== 'queen').length < (this.need ? 1 : 1)) { this.refills++; const p = this.need ? 0 : this.add(50); this.lay(plan(this.n, this.rng('again' + this.refills), this.have).coins.slice(0, 9)); for (const b of this.t.bodies) if (b.kind === 'gold') b.from = this.used; o.push({ t: 'refill', pts: p }); if (!this.need && this.score >= this.plan.target) return this.end(); }
    this.place(this.home ?? 0); this.nextPockets(); this.state = 'aim'; o.push({ t: 'aim' });
  }
  take(id) { if (!this.offer || (this.offer.length && !this.offer.includes(id))) return; if (id) this.have[id] = this.c(id) + 1; this.offer = null; this.n++; this.open(); }
}
export { STEP, COIN_R };
