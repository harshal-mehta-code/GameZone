/** Everything sits at a depth. Whichever depth is in focus is solid; the rest is only light. */
export const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), STEP = 1 / 120, GR = 1500, JUMP = 480; export const LENS = [120, 180, 240, 300], STEPUP = 46, CHAPTER = 26, WAKE = 290;
/** at = lights gathered, ever */
export const WALKERS = [{ id: 'leaf', name: 'Pim', at: 0 }, { id: 'acorn', name: 'Conker', at: 80 }, { id: 'shroom', name: 'Button', at: 200 }, { id: 'frog', name: 'Dot', at: 400 }, { id: 'snow', name: 'Flurry', at: 700 }, { id: 'moon', name: 'Luna', at: 1100 }];
export const PLACES = ['Garden at dusk', 'Night market', 'Under the ice', 'Orchard', 'Moonlit reef', 'Attic'];
export class Game {
  constructor(seed, size) { this.r = rng(seed); this.seed = seed; this.size = size; this.score = 0; this.lives = 3; this.mult = 1; this.chain = 0; this.lights = 0; this.best = 0; this.chapter = 0; this.ev = []; this.over = false; this.acc = 0; this.x = 0; this.y = 0; this.vy = 0; this.ground = true; this.safe = 0; this.coyote = 0; this.buffer = 0; this.focus = 0; this.want = 0; this.t = 0; this.items = []; this.path = []; this.gx = -200; this.gy = 0; this.gl = 0; this.id = 0; this.walk = 0; this.pops = 0; this.gate = 0; this.last = ''; }
  say(type, o = {}) { this.ev.push({ type, ...o }); }
  /** How many depths there are in this chapter, near to far. */
  get n() { return this.layers; }
  depth(l) { return this.layers < 2 ? 0 : l / (this.layers - 1); }
  get layer() { return Math.round(clamp(this.focus, 0, 1) * (this.layers - 1)); }
  get v() { return Math.min(205, 112 + this.chapter * 9 + this.t * 0.12); }
  begin(chapter = 1) { this.chapter = chapter - 1; this.layers = chapter < 2 ? 2 : chapter < 7 ? 3 : 4; this.gl = this.focus = this.want = 0; this.gx = -160; this.gy = 0; this.x = 0; this.y = 0; this.items = []; this.path = []; this.open(); this.plat(300, 0); this.fill(); }
  open() { this.chapter++; this.left = CHAPTER; const was = this.layers, here = this.layer; this.layers = this.chapter < 2 ? 2 : this.chapter < 7 ? 3 : 4; if (was !== this.layers) { for (const i of this.items) i.l = Math.min(i.l, this.layers - 1); this.gl = Math.min(this.gl, this.layers - 1); this.focus = this.want = this.depth(Math.min(here, this.layers - 1)); this.was = this.layer; } }
  add(o) { this.items.push({ id: this.id++, ...o }); return o; }
  /** A slab on the path, starting where the last one ended (plus gap). */
  plat(len, gap = 0, l = this.gl, y = this.gy) { const x = this.gx + gap; this.add({ k: 'plat', l, x, y, w: len }); this.gx = x + len; this.gy = y; this.gl = l; return x; }
  light(x, y, l) { this.add({ k: 'light', l, x, y, r: 9, ph: (x * 0.05) % 6 }); }
  other(not = this.gl) { let l; do l = Math.floor(this.r() * this.layers); while (l === not); return l; }
  fill() { while (this.gx < this.x + this.size.w + 700) { if (this.left-- <= 0) { const x = this.plat(300, 0); this.add({ k: 'gate', l: this.gl, x: x + 170, y: this.gy }); this.path.push({ x: x + 172, gate: true }); this.left = 1e9; this.pending = true; return; } if (this.pending) return; this.chunk(); this.prune(); } }
  /** Takes away any danger standing on the laid route itself, so there is always a clean way through. */
  prune() {
    let l = this.start ?? 0; const at = []; for (const p of this.path) if (p.l !== undefined) at.push(p);
    this.items = this.items.filter((o) => { if ((o.k !== 'thorn' && o.k !== 'crow') || o.x < this.x + 380) return true; const x = o.k === 'crow' ? o.x + (o.v * WAKE) / (this.v - o.v) : o.x, m = 36; let cur = l; for (const p of at) { if (p.x > x + m) break; if (p.x > x - m && cur === o.l) return false; cur = p.l; } return cur !== o.l; });
  }
  chunk() {
    const r = this.r, c = this.chapter, L = this.gl, y = this.gy, len = () => LENS[Math.floor(r() * (c < 3 ? 3 : 4))], opts = ['swap', 'swap', 'thorn', 'gap', 'step', 'drop', 'ghost']; if (c > 1) opts.push('through', 'thorn'); if (c > 2) opts.push('crow', 'crow'); if (c > 3) opts.push('weave', 'gapswap'); let k = opts[Math.floor(r() * opts.length)]; if (k === this.last && k !== 'swap') k = 'swap'; if (this.chapter === 1 && this.left > CHAPTER - 4) k = 'swap'; else if (this.chapter === 1 && this.left === CHAPTER - 4) k = 'gap'; this.last = k; const v = this.v, lead = 0.55 * v, S = (a, b, l, yy = y) => { for (let x = a; x <= b; x += 34) this.light(x, yy + 24, l); };
    const over = 92 + Math.min(40, v * 0.2);
    if (k === 'swap' || k === 'step' || k === 'drop') { const M = this.other(), dy = k === 'step' ? 26 + r() * 16 : k === 'drop' ? -(50 + r() * 60) : 0, ny = clamp(y + dy, -90, 190), l = len(), x0 = this.gx - over; this.gx = x0; this.plat(l + over > 300 ? 300 : LENS.find((q) => q >= l + over - 60) || 300, 0, M, ny); this.path.push({ x: x0 + over * 0.5, l: M }); S(x0 + over + 14, this.gx - over - 14, M, ny); }
    else if (k === 'thorn') { const M = this.other(), a = this.plat(300, 0); this.add({ k: 'plat', l: M, x: a, y, w: 300 }); const tx = a + 150 + r() * 20; this.add({ k: 'thorn', l: L, x: tx, y, w: 34 }); if (r() < 0.6) this.path.push({ x: tx - 46, l: M }, { x: tx + 44, l: L }); else { this.path.push({ x: tx - 46, l: M }); this.gl = M; } S(tx - 20, tx + 24, M); }
    else if (k === 'gap') { const g = v * 0.36, l = Math.max(180, len()); this.path.push({ x: this.gx - 14, jump: true }); this.light(this.gx + g * 0.5, y + 92, L); this.plat(l, g); S(this.gx - l + 50, this.gx - 90, L); }
    else if (k === 'ghost') { const a = this.plat(240, 0), M = this.other(); this.add({ k: 'thorn', l: M, x: a + 110, y, w: 34 }); if (r() < 0.5) this.add({ k: 'crow', l: M, x: a + 150, y: y + 16, v: -20 }); S(a + 60, a + 170, L); }
    else if (k === 'through') { const to = L === 0 ? this.layers - 1 : L === this.layers - 1 ? 0 : this.other(), mid = Math.round((L + to) / 2), x0 = this.gx - 130; if (mid !== L && mid !== to) { this.add({ k: 'thorn', l: mid, x: x0 + 14, y, w: 34 }); this.add({ k: 'thorn', l: mid, x: x0 + 118, y, w: 34 }); } this.gx = x0; this.plat(300, 0, to, y); this.path.push({ x: x0 + 68, l: to }); S(x0 + 170, x0 + 220, to); }
    else if (k === 'crow') { const M = this.other(), a = this.plat(300, 0); this.add({ k: 'plat', l: M, x: a, y, w: 300 }); const cv = -46; this.add({ k: 'crow', l: L, x: a + 190, y: y + 15, v: cv, at: a + 190 }); this.path.push({ x: a + 72, l: M }, { x: a + 236, l: r() < 0.5 ? L : M }); this.gl = this.path[this.path.length - 1].l; S(a + 120, a + 200, M); }
    else if (k === 'weave') { let l = L; const a = this.gx; for (let i = 0; i < 3; i++) { const M = this.other(l), x0 = this.gx - 84; this.gx = x0; this.plat(180, 0, M, y); this.path.push({ x: x0 + 42, l: M }); this.light(x0 + 92, y + 24, M); l = M; } }
    else if (k === 'gapswap') { const M = this.other(), g = v * 0.3; this.path.push({ x: this.gx - 14, jump: true }, { x: this.gx + g * 0.45, l: M }); this.light(this.gx + g * 0.5, y + 86, M); this.plat(240, g, M, y); S(this.gx - 180, this.gx - 100, M); }
  }
  drag(d) { this.want = clamp(this.want + d, 0, 1); }
  settle() { this.want = Math.round(this.want * (this.layers - 1)) / Math.max(1, this.layers - 1); }
  jump() { this.buffer = 0.13; }
  step(dt) { this.acc += Math.min(dt, 0.1); while (this.acc >= STEP) { this.acc -= STEP; this.tick(STEP); } }
  tick(dt) {
    if (this.over) return; this.t += dt; this.focus += (this.want - this.focus) * Math.min(1, dt * 26); const L = this.layer, px = this.x; if (L !== this.was) { this.was = L; this.held = 0; this.say('focus', { l: L }); } this.held += dt; this.safe = Math.max(0, this.safe - dt); this.buffer -= dt; this.coyote -= dt;
    if (this.lift) { const q = this.lift; q.t += dt; const k = Math.min(1, q.t / 0.9), e = k * k * (3 - 2 * k); this.x = q.x0 + (q.x1 - q.x0) * e; this.y = q.y0 + (q.y1 + 46 - q.y0) * e; if (k >= 1) { this.lift = null; this.vy = 0; this.safe = 1.3; } this.fill(); return; }
    this.x += this.v * dt; this.walk += this.v * dt; const py = this.y; this.vy -= GR * dt; this.y += this.vy * dt; let on = null; for (const p of this.items) if (p.k === 'plat' && p.l === L && this.x > p.x - 8 && this.x < p.x + p.w + 8) { if (this.vy <= 0 && this.y <= p.y + 1 && Math.max(py, this.y) >= p.y - STEPUP) if (!on || p.y > on.y) on = p; }
    if (on) { if (on.y - py > 6) { this.say('up'); this.rise = on.y - py; } if (!this.ground) this.say('land', { v: -this.vy }); this.y = on.y; this.vy = 0; this.ground = true; this.coyote = 0.1; } else { if (this.ground && this.vy < -30) this.ground = false; } this.rise = Math.max(0, (this.rise || 0) - dt * 260);
    if (this.buffer > 0 && this.coyote > 0) { this.vy = JUMP; this.ground = false; this.coyote = this.buffer = 0; this.say('jump'); }
    for (let i = this.items.length - 1; i >= 0; i--) { const o = this.items[i]; if (o.k === 'crow' && o.x < this.x + WAKE) o.x += o.v * dt; if (o.x + (o.w || 0) < this.x - this.size.w * 0.45 - 120) { this.items.splice(i, 1); continue; } if (o.l !== L) continue; const dx = o.x - this.x; if (o.k === 'light') { if (Math.abs(dx) < 23 && Math.abs(o.y - (this.y + 18)) < 32) { this.items.splice(i, 1); this.lights++; this.chain++; this.best = Math.max(this.best, this.chain); const m = Math.min(5, 1 + Math.floor(this.chain / 12)); if (m > this.mult) this.say('mult', { m }); this.mult = m; this.score += 10 * m; this.say('light', { x: o.x, y: o.y, l: o.l, n: this.chain }); } } else if (this.safe <= 0 && this.held > 0.05 && o.k === 'thorn') { if (Math.abs(dx) < 21 && this.y < o.y + 21 && this.y > o.y - 20) { this.hurt('thorn'); return; } } else if (this.safe <= 0 && this.held > 0.05 && o.k === 'crow') { if (Math.abs(dx) < 21 && Math.abs(o.y - (this.y + 15)) < 25) { this.hurt('crow'); return; } } else if (o.k === 'gate' && dx < 0 && !o.done) { o.done = true; this.passed(o); } }
    for (const o of this.items) if (o.k === 'gate' && !o.done && o.x < this.x) { o.done = true; this.passed(o); }
    if (Math.floor(this.x / 40) > Math.floor(px / 40)) this.score += this.mult; let low = 1e9; for (const p of this.items) if (p.k === 'plat' && p.x < this.x + 260 && p.x + p.w > this.x - 60) low = Math.min(low, p.y); if (this.y < Math.min(low, 200) - 150) this.hurt('fall'); while (this.path.length && this.path[0].x < this.x - 500) { const p = this.path.shift(); if (p.l !== undefined) this.start = p.l; } this.fill();
  }
  passed(o) { const bonus = 100 * this.chapter; this.score += bonus; const heal = this.lives < 3; if (heal) this.lives++; this.pending = false; this.open(); this.say('gate', { bonus, heal, chapter: this.chapter }); this.settle(); }
  hurt(why) { this.lives--; this.mult = 1; this.chain = 0; this.say('hurt', { why, x: this.x, y: this.y }); if (this.lives <= 0) { this.over = true; this.say('over', { why }); return; } if (why !== 'fall') { this.safe = 1.7; return; } let p = null; for (const q of this.items) if (q.k === 'plat' && q.x + q.w > this.x + 110 && (!p || q.x < p.x)) p = q; if (!p) return; const x1 = Math.max(this.x + 20, p.x + 30); this.lift = { t: 0, x0: this.x, y0: this.y, x1, y1: p.y }; this.want = this.depth(p.l); }
}
/** Knows the way through: follows the path the park was laid along. late = seconds behind the beat. */
export function bot(g, m, late = 0) { for (const p of g.path) { if (p.did || p.gate) continue; if (g.x < p.x + late * g.v) break; p.did = true; if (g.x > p.x + 160) continue; if (p.jump) g.jump(); else g.want = g.depth(Math.min(p.l, g.layers - 1)); } }
