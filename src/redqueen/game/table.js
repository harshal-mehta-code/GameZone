// The board itself: discs, cushions, pockets and everything a disc can run into.
// The playing surface is the square from -1 to 1. No rendering and no rules in here.
export const COIN_R = 0.054, STRIKER_R = 0.07, POCKET_R = 0.094, CORNER = 0.916, BASE_Y = 0.7, BASE_X = 0.585, TOP_SPEED = 6.2, STEP = 1 / 480;
/** What each kind of disc is made of. */
export const KINDS = {
  striker: { r: STRIKER_R, m: 2.3 }, clone: { r: STRIKER_R * 0.86, m: 1.6 }, white: { r: COIN_R, m: 1 }, black: { r: COIN_R, m: 1 }, queen: { r: COIN_R, m: 1 },
  ember: { r: COIN_R, m: 1 }, glass: { r: COIN_R * 1.06, m: 1 }, shard: { r: COIN_R * 0.72, m: 0.55 }, lode: { r: COIN_R, m: 1.5 }, gold: { r: COIN_R, m: 1.1 }, ghost: { r: COIN_R, m: 1 }, stone: { r: COIN_R * 1.24, m: 3.4 }, ice: { r: COIN_R, m: 0.9 },
};
const FRICTION = 2.0, BOUNCE = 0.93;
export const isStriker = (b) => b.kind === 'striker' || b.kind === 'clone';
export class Table {
  /** o: { friction, cushion, pocket, drain, fifth, pins:[[x,y,r]], bumpers:[[x,y,r]], bars:[[x,y,len,spin,angle]], zones:[[x,y,r,'oil'|'sand'|'whirl']], warps:[[x,y,x2,y2]] } */
  constructor(o = {}) {
    this.o = { friction: 1, cushion: 0.74, pocket: 1, drain: 0, fifth: false, locked: null, ...o };
    this.pins = o.pins || []; this.bumpers = o.bumpers || []; this.zones = o.zones || []; this.warps = o.warps || [];
    this.bars = (o.bars || []).map(([x, y, len, spin, a = 0]) => ({ x, y, len, spin, a }));
    this.bodies = []; this.events = []; this.nextId = 1; this.t = 0; this.pockets = [[-CORNER, -CORNER], [CORNER, -CORNER], [CORNER, CORNER], [-CORNER, CORNER]]; if (this.o.fifth) this.pockets.push([0, 0]);
  }
  add(kind, x, y, extra) { const k = KINDS[kind], b = { id: this.nextId++, kind, x, y, vx: 0, vy: 0, r: k.r, m: k.m, alive: true, banks: 0, hits: 0, warp: false, ...extra }; this.bodies.push(b); return b; }
  copy() { const t = Object.create(Table.prototype); Object.assign(t, this); t.bodies = this.bodies.filter((b) => b.alive).map((b) => ({ ...b })); t.bars = this.bars.map((b) => ({ ...b })); t.events = []; return t; }
  get live() { return this.bodies.filter((b) => b.alive); }
  coins() { return this.bodies.filter((b) => b.alive && !isStriker(b)); }
  /** Forget what happened in the last shot. */
  fresh() { this.t = 0; this.events = []; this.bodies = this.bodies.filter((b) => b.alive); for (const b of this.bodies) { b.banks = 0; b.hits = 0; } }
  get moving() { for (const b of this.bodies) if (b.alive && (b.vx || b.vy)) return true; return false; }
  free(x, y, r, skip) { for (const b of this.bodies) if (b.alive && b !== skip && Math.hypot(b.x - x, b.y - y) < b.r + r + 0.004) return false; for (const [px, py, pr] of [...this.pins, ...this.bumpers]) if (Math.hypot(px - x, py - y) < pr + r + 0.004) return false; for (const s of this.bars) if (Math.hypot(s.x - x, s.y - y) < s.len + r + 0.03) return false; for (const [px, py] of this.pockets) if (Math.hypot(px - x, py - y) < POCKET_R * this.o.pocket + r * 0.6) return false; return true; }
  /** Nearest open spot to (x, y), looking in widening rings. */
  spot(x, y, r = COIN_R) { if (this.free(x, y, r)) return [x, y]; for (let d = 0.03; d < 1.5; d += 0.03) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + d * 9, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (Math.abs(px) < 0.82 && Math.abs(py) < 0.82 && this.free(px, py, r)) return [px, py]; } return [x, y]; }
  /** Nearest open spot on the baseline. */
  baseline(x, side = 1, skip) { x = Math.max(-BASE_X, Math.min(BASE_X, x)); if (this.free(x, BASE_Y * side, STRIKER_R, skip)) return x; for (let d = 0.01; d < 1.3; d += 0.01) for (const s of [1, -1]) { const p = x + d * s; if (Math.abs(p) <= BASE_X && this.free(p, BASE_Y * side, STRIKER_R, skip)) return p; } return x; }
  /** Advance by one fixed step. */
  step() {
    const h = STEP, B = this.bodies, o = this.o, ev = this.events; this.t += h; const tired = this.t > 9 ? 1 + (this.t - 9) * 1.5 : 1, pr = POCKET_R * o.pocket;
    for (const s of this.bars) s.a += s.spin * h;
    const lodes = B.filter((b) => b.alive && b.kind === 'lode');
    for (const b of B) {
      if (!b.alive) continue; let sp = Math.hypot(b.vx, b.vy);
      if (sp > 0) {
        let f = FRICTION * o.friction * tired; if (b.kind === 'ice') f *= 0.42;
        for (const [zx, zy, zr, type] of this.zones) { const dx = zx - b.x, dy = zy - b.y, d = Math.hypot(dx, dy); if (d > zr) continue; if (type === 'oil') f *= 0.12; else if (type === 'sand') f *= 3.2; else if (sp > 0.12) { const k = (2.6 * (1 - d / zr) + 0.7) * h / tired, q = d || 1; b.vx += (dx / q) * k * 0.55 - (dy / q) * k; b.vy += (dy / q) * k * 0.55 + (dx / q) * k; } }
        for (const l of lodes) if (l !== b && sp > 0.1) { const dx = l.x - b.x, dy = l.y - b.y, d = Math.hypot(dx, dy); if (d < 0.5 && d > l.r + b.r) { const k = (3.4 * (1 - d / 0.5) * h) / tired; b.vx += (dx / d) * k; b.vy += (dy / d) * k; } }
        if (o.drain) for (const [px, py] of this.pockets) { const dx = px - b.x, dy = py - b.y, d = Math.hypot(dx, dy); if (d < 0.34 && sp > 0.08 && b.kind !== 'striker') { const k = o.drain * 3.2 * (1 - d / 0.34) * h; b.vx += (dx / d) * k; b.vy += (dy / d) * k; } }
        sp = Math.hypot(b.vx, b.vy); const n = Math.max(0, sp - f * h); if (n < 0.012) { b.vx = b.vy = 0; } else { b.vx *= n / sp; b.vy *= n / sp; b.x += b.vx * h; b.y += b.vy * h; }
      }
    }
    for (let i = 0; i < B.length; i++) { const a = B[i]; if (!a.alive) continue; for (let j = i + 1; j < B.length; j++) { const b = B[j]; if (!b.alive) continue; const dx = b.x - a.x; if (dx > 0.17 || dx < -0.17) continue; const dy = b.y - a.y, R = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 < R * R) this.touch(a, b, dx, dy, Math.sqrt(d2) || 1e-6, R); } }
    for (const b of [...B]) {
      if (!b.alive) continue; const moving = b.vx || b.vy; if (!moving && !b.pushed) continue; b.pushed = false;
      for (const [px, py, r] of this.pins) this.post(b, px, py, r, false);
      for (const p of this.bumpers) this.post(b, p[0], p[1], p[2], true);
      for (const s of this.bars) this.bar(b, s);
      for (const w of this.warps) { const d1 = Math.hypot(b.x - w[0], b.y - w[1]), d2 = Math.hypot(b.x - w[2], b.y - w[3]), near = Math.min(d1, d2); if (near > 0.15) { if (b.warp === w) b.warp = false; } else if (near < 0.055 && b.warp !== w && moving) { const [fx, fy, tx, ty] = d1 < d2 ? w : [w[2], w[3], w[0], w[1]]; ev.push({ t: 'warp', x: fx, y: fy, x2: tx, y2: ty, b }); b.x = tx; b.y = ty; b.warp = w; b.hits++; } }
      let inPocket = -1; for (let i = 0; i < this.pockets.length; i++) { const [px, py] = this.pockets[i], d = Math.hypot(px - b.x, py - b.y); if (d < pr * 1.25) { if (o.locked && o.locked[i]) continue; if (d < pr - b.r * 0.28) { inPocket = i; break; } if (d < pr) { b.vx += ((px - b.x) / d) * 5 * h; b.vy += ((py - b.y) / d) * 5 * h; } } }
      if (inPocket >= 0) { b.alive = false; ev.push({ t: 'pot', b, pocket: inPocket, v: Math.hypot(b.vx, b.vy) }); continue; }
      const L = 1 - b.r; let w = 0; if (b.x < -L) { b.x = -L; w = Math.max(w, Math.abs(b.vx)); b.vx = Math.abs(b.vx) * o.cushion; } else if (b.x > L) { b.x = L; w = Math.max(w, Math.abs(b.vx)); b.vx = -Math.abs(b.vx) * o.cushion; }
      if (b.y < -L) { b.y = -L; w = Math.max(w, Math.abs(b.vy)); b.vy = Math.abs(b.vy) * o.cushion; } else if (b.y > L) { b.y = L; w = Math.max(w, Math.abs(b.vy)); b.vy = -Math.abs(b.vy) * o.cushion; }
      if (w > 0.15) { b.banks++; ev.push({ t: 'wall', b, v: w, x: b.x, y: b.y }); }
    }
  }
  touch(a, b, dx, dy, d, R) {
    if ((a.proud && isStriker(b)) || (b.proud && isStriker(a))) return; if ((a.kind === 'ghost' && isStriker(b)) || (b.kind === 'ghost' && isStriker(a)) || (isStriker(a) && isStriker(b))) return;
    const nx = dx / d, ny = dy / d, im = 1 / a.m + 1 / b.m, over = (R - d) / im; a.x -= (nx * over) / a.m; a.y -= (ny * over) / a.m; b.x += (nx * over) / b.m; b.y += (ny * over) / b.m; a.pushed = b.pushed = true;
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (vn >= 0) return; const j = (-(1 + BOUNCE) * vn) / im; a.vx -= (j * nx) / a.m; a.vy -= (j * ny) / a.m; b.vx += (j * nx) / b.m; b.vy += (j * ny) / b.m;
    const v = -vn; if (v < 0.05) return; a.hits++; b.hits++; this.events.push({ t: 'hit', a, b, v, x: a.x + nx * a.r, y: a.y + ny * a.r });
    for (const c of [a, b]) { if (c.kind === 'ember' && !c.spent && v > 0.35) { c.spent = true; this.blast(c.x, c.y, 0.46, 2.7, c); this.events.push({ t: 'boom', x: c.x, y: c.y, r: 0.46 }); } if (c.kind === 'glass' && v > 0.55 && c.alive) this.shatter(c, c === a ? b : a); }
  }
  shatter(c, by) { c.alive = false; const sp = Math.max(0.7, Math.hypot(c.vx, c.vy)), a = Math.atan2(c.vy, c.vx) || Math.atan2(c.y - by.y, c.x - by.x), out = []; for (const s of [-1, 1]) { const q = a + s * 0.42, o = a + (s * Math.PI) / 2, off = KINDS.shard.r * 1.02; out.push(this.add('shard', Math.max(-0.95, Math.min(0.95, c.x + Math.cos(o) * off)), Math.max(-0.95, Math.min(0.95, c.y + Math.sin(o) * off)), { vx: Math.cos(q) * sp, vy: Math.sin(q) * sp, banks: c.banks, hits: c.hits, born: true })); } this.events.push({ t: 'break', b: c, x: c.x, y: c.y, out }); }
  post(b, px, py, r, kick) { const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy) || 1e-6, R = r + b.r; if (d >= R) return; const nx = dx / d, ny = dy / d; b.x = px + nx * R; b.y = py + ny * R; const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return; const out = kick ? Math.max(2.3, -vn * 1.15) : -vn * 0.86; b.vx += (out - vn) * nx; b.vy += (out - vn) * ny; if (-vn > 0.1) { b.banks++; this.events.push({ t: kick ? 'bump' : 'pin', b, v: -vn, x: px + nx * r, y: py + ny * r, at: [px, py] }); } }
  bar(b, s) { const c = Math.cos(s.a), n = Math.sin(s.a), dx = b.x - s.x, dy = b.y - s.y, u = Math.max(-s.len, Math.min(s.len, dx * c + dy * n)), qx = dx - u * c, qy = dy - u * n, d = Math.hypot(qx, qy) || 1e-6, R = 0.022 + b.r; if (d >= R) return; const nx = qx / d, ny = qy / d; b.x += nx * (R - d); b.y += ny * (R - d); const wx = -s.spin * u * n, wy = s.spin * u * c, vn = (b.vx - wx) * nx + (b.vy - wy) * ny; if (vn >= 0) return; b.vx -= 1.8 * vn * nx; b.vy -= 1.8 * vn * ny; if (-vn > 0.1) { b.banks++; this.events.push({ t: 'pin', b, v: -vn, x: b.x - nx * b.r, y: b.y - ny * b.r, at: [s.x, s.y] }); } }
  /** Push every disc near (x, y) away, or towards it when the push is negative. */
  blast(x, y, r, push, skip) { for (const b of this.bodies) { if (!b.alive || b === skip) continue; const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || 1e-6; if (d > r + b.r) continue; const k = (push * (1 - (0.75 * Math.max(0, d - b.r)) / r)) / Math.sqrt(b.m); b.vx += (dx / d) * k; b.vy += (dy / d) * k; } }
  shoot(b, angle, power) { const v = TOP_SPEED * power; b.vx = Math.cos(angle) * v; b.vy = Math.sin(angle) * v; }
  /** Plays the shot out at once. onStep may act on the board while it runs. */
  settle(onStep, max = 13) { let n = 0; const N = max / STEP; while (this.moving && n++ < N) { this.step(); onStep?.(this); } for (const b of this.bodies) b.vx = b.vy = 0; return this; }
}
/** Where a disc of radius r would travel: the bends of its path, then what it meets and which way that goes. */
export function trace(t, x, y, angle, r, bounces, skip, through = 'ghost') {
  let dx = Math.cos(angle), dy = Math.sin(angle); const pts = [[x, y]], L = 1 - r, things = [...t.bodies.filter((b) => b.alive && b !== skip && b.kind !== through).map((b) => [b.x, b.y, b.r, b]), ...t.pins.map((p) => [...p, null]), ...t.bumpers.map((p) => [...p, null]), ...t.bars.map((s) => [s.x, s.y, 0.03, null])];
  for (let k = 0; k <= bounces; k++) {
    let best = Infinity, hit = null; for (const c of things) { const ex = c[0] - x, ey = c[1] - y, along = ex * dx + ey * dy; if (along <= 0) continue; const off = ex * ex + ey * ey - along * along, R = c[2] + r; if (off >= R * R) continue; const d = along - Math.sqrt(R * R - off); if (d < best && d > -0.02) { best = Math.max(0, d); hit = c; } }
    const wx = dx > 0 ? (L - x) / dx : dx < 0 ? (-L - x) / dx : Infinity, wy = dy > 0 ? (L - y) / dy : dy < 0 ? (-L - y) / dy : Infinity, w = Math.max(0, Math.min(wx, wy));
    if (hit && best <= w) { x += dx * best; y += dy * best; pts.push([x, y]); const nx = (hit[0] - x) / (hit[2] + r), ny = (hit[1] - y) / (hit[2] + r), n = dx * nx + dy * ny; return { pts, hit: hit[3], at: [hit[0], hit[1]], out: hit[3] ? [nx, ny] : null, keep: [dx - n * nx * 1.3, dy - n * ny * 1.3] }; }
    x += dx * w; y += dy * w; pts.push([x, y]); for (const [px, py] of t.pockets) if (Math.hypot(px - x, py - y) < POCKET_R * t.o.pocket) return { pts, pocket: true };
    if (wx < wy) dx = -dx; else dy = -dy;
  }
  return { pts };
}
