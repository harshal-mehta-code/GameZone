/** You are the heat under a lava lamp. Warm wax rises, cold wax sinks, and two warm lumps of a kind melt into the next one up. */
export const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); export const RAD = [17, 23, 30, 38, 47, 58], TOPS = 5, ICE = 20, WILD = 21, SOFT = 0.34, HOT = 1.25, ROOM = 0.33;
export const NAMES = ['Lemon', 'Peach', 'Cherry', 'Bubblegum', 'Grape', 'Lagoon'];
/** Lamps to choose from. at = lumps joined, ever. Colours run from the bottom of the glass to the top. */
export const LAMPS = [
  { id: 'plum', name: 'Midnight plum', at: 0, a: [120, 34, 96], b: [30, 14, 58] }, { id: 'sea', name: 'Deep sea', at: 40, a: [18, 110, 130], b: [8, 26, 66] }, { id: 'peat', name: 'Fireside', at: 100, a: [170, 62, 20], b: [48, 12, 24] },
  { id: 'moss', name: 'Greenhouse', at: 180, a: [40, 120, 70], b: [8, 38, 40] }, { id: 'rose', name: 'Rose quartz', at: 280, a: [214, 92, 122], b: [74, 34, 84] }, { id: 'dusk', name: 'Long dusk', at: 400, a: [250, 120, 90], b: [70, 44, 130] } ];
export const gapAt = (t) => Math.max(0.9, 2.7 - t * 0.0075);
export class Game {
  constructor(seed, size) { this.r = rng(seed); this.seed = seed; this.size = size; this.score = 0; this.t = 0; this.bal = []; this.hands = new Map(); this.ev = []; this.id = 0; this.gap = 0.8; this.joins = 0; this.best = 0; this.pops = 0; this.chain = 0; this.chainT = 0; this.full = 0; this.brim = 0; this.over = false; this.n = 0; this.next = 0; }
  say(type, o = {}) { this.ev.push({ type, ...o }); }
  fit(size) { const o = this.size; this.size = size; this.hands.clear(); for (const b of this.bal) { b.x = clamp((b.x / o.w) * size.w, b.r, size.w - b.r); b.y = clamp(size.top + ((b.y - o.top) / (o.h - o.top)) * (size.h - size.top), size.top + b.r, size.h - b.r); } }
  /** The lamp fills with the first few lumps at once, so there is something to join straight away. */
  open() { const { w, h } = this.size; for (const [k, x, y] of [[0, 0.32, 0.93], [0, 0.66, 0.93], [1, 0.14, 0.92], [1, 0.86, 0.92]]) this.add(k, x * w, y * h); return this; }
  add(k, x, y) { const { w, top } = this.size, r = k === ICE ? 20 : k === WILD ? 18 : RAD[k], b = { id: this.id++, k, r, x: x ?? r + this.r() * (w - 2 * r), y: y ?? top - r, vx: 0, vy: 0, T: k === ICE ? -1.2 : 0, born: this.t, wob: 0, ph: this.r() * 6.3, R: r * 0.4 }; this.bal.push(b); return b; }
  press(id, x, y) { if (this.over) return; const h = this.hands.get(id); if (h) { h.x = x; h.y = y; } else { this.hands.set(id, { x, y, p: 0 }); this.say('press', { x, y }); } }
  lift(id) { this.hands.delete(id); }
  get most() { return this.t < 40 ? 2 : this.t < 100 ? 3 : 4; }
  spawn() { this.n++; const q = this.r(); if (this.t > 45 && q < 0.07) { this.add(ICE); this.say('ice'); } else if (this.t > 25 && q > 0.955) { this.add(WILD); this.say('wild'); } else this.add(Math.min(this.most - 1, Math.floor(this.r() * this.most))); this.say('drop'); }
  step(dt) {
    if (this.over) return; this.t += dt; if (!this.calm) { this.gap -= dt; if (this.gap <= 0) { this.spawn(); this.gap = gapAt(this.t); } } if (this.chainT > 0 && (this.chainT -= dt) <= 0) this.chain = 0;
    for (const h of this.hands.values()) h.p = Math.min(1, h.p + dt * 5); const q = dt / 2; for (let i = 0; i < 2; i++) this.flow(q); this.meet();
    const { w, h, top } = this.size; this.full = this.bal.reduce((a, b) => a + (b.gone ? 0 : b.r * b.r * Math.PI), 0) / (w * (h - top) * ROOM); this.bal = this.bal.filter((b) => !b.gone);
    if (this.full >= 1) { const was = this.brim; this.brim += dt; if (Math.ceil(5 - was) !== Math.ceil(5 - this.brim)) this.say('brim', { s: Math.ceil(5 - this.brim) }); if (this.brim >= 5) { this.over = true; this.hands.clear(); this.say('over'); } } else this.brim = Math.max(0, this.brim - dt * 2);
  }
  flow(dt) {
    const { w, h, top } = this.size, drag = 1 - Math.exp(-dt * 5);
    /* the heat is for whatever you're touching, and others of its kind; the rest only feel a little of it */
    for (const f of this.hands.values()) { let n = null, e = 60; for (const b of this.bal) { const d = Math.hypot(b.x - f.x, b.y - f.y) - b.r - (b.id === f.on ? 100 : 0); if (d < e && b.k !== TOPS) { e = d; n = b; } } f.on = n?.id; f.kind = n?.k; }
    for (const b of this.bal) {
      let u = Math.sin(this.t * 0.5 + b.ph) * 3, v = clamp((SOFT + 0.06 - b.T) * 105, -105, 62), warm = 0; b.wob = Math.max(0, b.wob - dt * 1.4); b.R += (b.r - b.R) * (1 - Math.exp(-dt * 9));
      /* wax close to the heat warms, and once it is warm it follows your finger */
      for (const f of this.hands.values()) { const dx = f.x - b.x, dy = f.y - b.y, d = Math.hypot(dx, dy) || 1, edge = d - b.r, mine = b.id === f.on || b.k === f.kind || b.k === WILD || f.kind === WILD ? 1 : 0.2; warm += mine * f.p * clamp(1 - edge / 42, 0, 1); const far = b.id === f.on ? 160 : 60; if (edge < far && b.T > 0.12 && b.k !== ICE) { const k = mine * f.p * clamp(b.T / SOFT, 0, 1) * clamp((far - edge) / 40, 0, 1), sp = Math.min(d * 5, 235 - b.r * 1.3); u += ((dx / d) * sp - u) * k; v += ((dy / d) * sp - v) * k; } }
      b.T += (warm * (b.T > 0.75 ? 0.62 : 1) * (24 / (12 + b.r * 0.55)) - (b.k === ICE ? 0 : 0.17) * (b.T > 0 ? 1 + b.T * 0.5 : 0)) * dt; if (b.T < 0 && b.k !== ICE) b.T = Math.min(0, b.T + dt * 0.3); b.T = Math.min(b.T, 1.9); b.vx += (u - b.vx) * drag; b.vy += (v - b.vy) * drag; b.x += b.vx * dt; b.y += b.vy * dt; const m = b.r; if (b.x < m) { b.x = m; b.vx = Math.max(0, b.vx); } if (b.x > w - m) { b.x = w - m; b.vx = Math.min(0, b.vx); } if (b.y > h - m) { b.y = h - m; b.vy = Math.min(0, b.vy); } if (b.y < top + m && (b.vy < 0 || b.in)) { b.y = top + m; b.vy = Math.max(0, b.vy); } if (b.y > top + m + 2) b.in = 1;
    }
  }
  meet() {
    const B = this.bal; for (const b of B) { if (b.k === ICE && b.T > 0.1) { b.gone = true; this.score += 30; this.say('melt', { x: b.x, y: b.y }); } if (b.k === TOPS && !b.gone && this.t - b.born > 1.1) this.burst(b); }
    for (const b of [...B]) if (!b.gone && b.T > HOT && b.k > 0 && b.k < TOPS) this.split(b);
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.gone || b.gone) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = a.r + b.r, nx = dx / d, ny = dy / d, kin = (a.k === b.k && a.k < TOPS) || (a.k === WILD && b.k < TOPS) || (b.k === WILD && a.k < TOPS), warm = kin && (a.T > SOFT || a.k === WILD) && (b.T > SOFT || b.k === WILD);
      if (warm && d < m + 34) { const p = (1 - (d - m) / 34) * 2.6; a.vx += nx * p; a.vy += ny * p; b.vx -= nx * p; b.vy -= ny * p; } if (d >= m) continue; if (warm && d < m - 1) { this.join(a, b); continue; }
      const o = (m - d) * 0.5, wa = b.r / m, wb = a.r / m; a.x -= nx * o * wa * 1.2; a.y -= ny * o * wa * 1.2; b.x += nx * o * wb * 1.2; b.y += ny * o * wb * 1.2; const c = a.k === ICE ? b : b.k === ICE ? a : null; if (c) c.T = Math.max(-0.2, c.T - 0.02); }
  }
  join(a, b) { const k = a.k === WILD ? b.k : a.k, up = k === WILD ? 2 : k + 1, wa = a.r * a.r, wb = b.r * b.r, s = wa + wb; a.gone = b.gone = true; const c = this.add(up, (a.x * wa + b.x * wb) / s, (a.y * wa + b.y * wb) / s); c.in = 1; c.T = Math.min(1, Math.max((a.T * wa + b.T * wb) / s, 0.45)); c.vx = (a.vx + b.vx) / 2; c.vy = (a.vy + b.vy) / 2; c.R = Math.max(a.r, b.r); c.wob = 1; this.joins++; this.chain++; this.chainT = 2.6; this.best = Math.max(this.best, up); this.most1 = Math.max(this.most1 || 0, this.chain); const pts = Math.round((10 * 1.9 ** up * (1 + (this.chain - 1) * 0.5)) / 5) * (a.cheap && b.cheap ? 0 : 5); this.score += pts; this.say('join', { x: c.x, y: c.y, k: up, pts, chain: this.chain }); }
  /** The biggest lump bursts, and its warmth sets everything nearby moving. */
  burst(b) { b.gone = true; this.pops++; this.score += 500; for (const o of this.bal) if (!o.gone && o !== b) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < 280) { o.T = clamp(o.T + 0.75, 0, 1.2); o.vx += ((o.x - b.x) / d) * 130; o.vy += ((o.y - b.y) / d) * 130; } } this.say('burst', { x: b.x, y: b.y }); }
  split(b) { b.gone = true; for (const s of [-1, 1]) { const c = this.add(b.k - 1, b.x + s * RAD[b.k - 1], b.y); c.in = 1; c.T = 0.1; c.cheap = 1; c.vx = s * 90; c.wob = 1; } this.chain = 0; this.say('split', { x: b.x, y: b.y, k: b.k }); }
}
/** Picks up the closest pair, one then the other. slow = seconds it takes to think, miss = how far off it aims. */
export function bot(g, dt, m, slow = 0.15, miss = 0) {
  m.r ||= rng(17); const B = g.bal.filter((b) => b.in), live = (b) => b && !b.gone && g.bal.includes(b), go = (x, y, v) => { m.x ??= x; m.y ??= y; const d = Math.hypot(x - m.x, y - m.y) || 1, s = Math.min(d, v * dt); m.x += ((x - m.x) / d) * s; m.y += ((y - m.y) / d) * s; g.press(77, m.x, m.y); };
  if (!live(m.a) || !live(m.b)) { if (m.a) { m.a = m.b = null; m.wait = slow * (0.7 + m.r() * 0.6); g.lift(77); } if ((m.wait = (m.wait ?? slow) - dt) > 0) return; let bs = 1e9; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if ((a.k !== b.k && a.k !== WILD && b.k !== WILD) || a.k === ICE || b.k === ICE || a.k >= TOPS || b.k >= TOPS) continue; const s = Math.hypot(a.x - b.x, a.y - b.y) - a.r * 2.5; if (s < bs) { bs = s; m.a = a; m.b = b; } } if (!m.a) { const c = B.find((b) => b.k === ICE); if (c) g.press(77, c.x, c.y); else g.lift(77); return; } if (m.b.T > m.a.T) [m.a, m.b] = [m.b, m.a]; m.x = m.a.x + (m.r() - 0.5) * miss; m.y = m.a.y + (m.r() - 0.5) * miss; m.t = 0; }
  m.t += dt; if (m.t > 6 || Math.max(m.a.T, m.b.T) > 1.12) { m.a = {}; return; } if (m.a.T < 0.5 && m.a.k !== WILD) go(m.a.x, m.a.y, 400); else go(m.b.x, m.b.y, 220);
}
