import { Flight, windCushion } from '../flight.js';
import { PERKS, OMENS, SPECIES, baseMods } from './data.js';
import { bondLevel } from '../save.js';

export const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot;
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** All rules live here. Talks to rendering, audio and UI only through this.emit(name, data). */
export class Game {
  constructor(world, emit) { this.w = world; this.emit = emit; this.f = new Flight(); this.items = []; this.rings = []; this.events = []; this.columns = []; this.state = 'idle'; this.probe = {}; this.flockN = 0; this.portal = null; this.hunter = null; this.comet = null; this.timeScale = 1; }

  /** mode: 'migrate' | 'daily' | 'free' */
  start({ mode, species, seed, save }) {
    const sp = SPECIES.find((s) => s.id === species) || SPECIES[0];
    this.mode = mode; this.sp = sp; this.save = save; this.r = rng(seed); this.perkR = rng(seed ^ 0x5bd1e995); this.m = Object.assign(baseMods(), sp.mods);
    this.f = new Flight(sp.stats); this.stats0 = { ...this.f.s }; this.bond = 1 + 0.02 * bondLevel(save.bond[sp.id]);
    this.warmth = 100; this.score = 0; this.flow = 0; this.flowT = 0; this.leg = 0; this.perks = {}; this.plumes = 0; this.t = 0; this.combo = 0; this.comboT = 0; this.flockN = 0; this.echoN = 0; this.slow = 0; this.clean = 0; this.dying = 0; this.revived = 0; this.tip = 0;
    this.run = { light: 0, near: 0, legs: 0, rings: 0, ringruns: 0, flock: 0, rescued: 0, hunts: 0, comets: 0, mult: 1, score: 0, spots: 0, dist: 0, top: 0, skim: 0, radiant: 0, clean: 0, letters: 0 };
    this.state = 'ready';
  }
  pickOmen() {
    if (this.mode === 'free') return OMENS[0]; if (this.leg === 1 && !this.save.flights) return OMENS[0];
    let o; do o = OMENS[Math.floor(this.perkR() * OMENS.length)]; while (o.id === this.omen?.id || (this.leg < 3 && (o.id === 'storm' || o.id === 'hunt'))); return o;
  }
  /** Call after world.open(). Loading may still be in progress; begin() places the bird once it is ready. */
  enterCity(city) {
    this.leg++; this.run.legs = this.leg; this.city = city; this.items.length = 0; this.rings.length = 0; this.events.length = 0; this.columns.length = 0; this.portal = this.hunter = this.comet = null; this.letter = null; this.golden = 0;
    this.need = 52 + Math.min(this.leg, 14) * 14; this.got = 0; this.omen = this.pickOmen(); this.nextSpecial = 14 + this.r() * 8; this.lastEv = []; this.placed = false; this.legT = 0; this.f.inv = 3;
    this.spots = (city.spots || []).map(([n, la, lo]) => { const [x, z] = this.w.frame.toLocal(la, lo); return { n, x, z, id: city.id + ':' + n, seen: false }; });
    if (city.start) { [this.sx, this.sz] = this.w.frame.toLocal(...city.start); this.look = { x: this.sx, z: this.sz }; return [this.sx, this.sz]; }
    // arrive a little way off, looking at a landmark
    const near = this.spots.filter((s) => hyp(s.x, s.z) < this.w.S * 2.2), s = near.length ? near[Math.floor(this.r() * near.length)] : { x: 0, z: 0 }, a = this.r() * TAU, d = near.length ? 780 : 0;
    const best = [0, 1, 2, 3, 4, 5].map((i) => { const b = a + (i * TAU) / 6; return [s.x + Math.sin(b) * d, s.z + Math.cos(b) * d]; }).sort((p, q) => hyp(...p) - hyp(...q))[0]; this.sx = best[0]; this.sz = best[1]; this.look = s;
    return [this.sx, this.sz];
  }
  begin() {
    const { sx: x, sz: z } = this, yaw = this.look.x === x && this.look.z === z ? 0 : Math.atan2(this.look.x - x, -(this.look.z - z)); let y = 0;
    for (let i = 0; i < 8; i++) y = Math.max(y, this.w.top(x + Math.sin(yaw) * i * 24, z - Math.cos(yaw) * i * 24, 6)); y = Math.max(y + 34, this.w.ground(x, z) + 95);
    const ch = this.f.s.charges; this.f.reset(x, y, z, yaw); this.f.charge = ch; this.f.inv = 2.5; this.f.speed = this.f.s.cruise * 1.35; this.placed = true; this.state = 'fly'; this.emit('arrive', { city: this.city, omen: this.omen, leg: this.leg });
    if (this.leg === 1) for (let i = 0; i < this.m.startFlock; i++) this.recruit(x, y, z, true);
  }

  // ---- economy
  get mult() { return 1 + Math.floor(this.flow); }
  factor() { const m = this.m, o = this.omen || {}; let k = m.score * this.bond * (o.score || 1) * (1 + this.flockN * 0.03 * m.flockMul) * (this.golden > 0 ? 2 : 1); if (o.alt < 0) k *= m.night; if (o.bad) k *= m.storm; return k; }
  points(v, x, y, z, label) { const p = Math.round(v * this.mult * this.factor()); this.score += p; this.run.score = this.score; if (label) this.emit('points', { p, label, x, y, z }); return p; }
  heat(v) { this.warmth = clamp(this.warmth + v, 0, 100); }
  addFlow(v) { const a = this.mult; const top = 12; this.flow = Math.min(top - 0.01, this.flow + v / (1 + this.flow * 0.33)); this.flowT = 5.5 * this.m.hold; if (this.mult > a) { this.run.mult = Math.max(this.run.mult, this.mult); this.emit('mult', { m: this.mult, up: true }); } }
  recruit(x, y, z, quiet) { if (this.flockN >= 60) return; this.flockN++; this.run.flock = Math.max(this.run.flock, this.flockN); this.emit('recruit', { x, y, z, n: this.flockN, quiet }); }

  // ---- placement helpers
  safe(x, z, y, pad = 5) { return Math.max(y, this.w.top(x, z, pad) + 3); }
  item(x, y, z, kind = 0, extra) { if (this.items.length > 420) return null; if (!kind && this.r() < this.m.gold + (this.omen?.gold || 0)) kind = 1; const i = { x, y, z, kind, t: this.r() * 6, dead: false, pull: 0, born: 0, ...extra }; this.items.push(i); return i; }
  /** Rounds, resamples and lifts a path over whatever is in the way. */
  path(pts, gap, alt, pad = 4) {
    let p = pts; for (let k = 0; k < 2; k++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(p[p.length - 1]); p = o; }
    const out = []; let need = 0; for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], l = hyp(bx - ax, bz - az); let s = need; while (s < l) { const u = s / l; out.push([ax + (bx - ax) * u, 0, az + (bz - az) * u]); s += gap; } need = s - l; }
    out.forEach((q, i) => (q[1] = this.safe(q[0], q[2], this.w.ground(q[0], q[2]) + (typeof alt === 'function' ? alt(i / out.length, i) : alt), pad)));
    const sl = gap * 0.55; for (let i = 1; i < out.length; i++) out[i][1] = Math.max(out[i][1], out[i - 1][1] - sl); for (let i = out.length - 2; i >= 0; i--) out[i][1] = Math.max(out[i][1], out[i + 1][1] - sl); return out;
  }
  ahead(d, spread = 0.5) { const f = this.f, a = this.homeYaw(f.yaw) + (this.r() - 0.5) * 2 * spread; return [f.x + Math.sin(a) * d, f.z - Math.cos(a) * d, a]; }
  /** Bends headings back towards town near the edge of the mapped area. */
  homeYaw(y) { const f = this.f, R = this.edge(); if (hyp(f.x, f.z) < R * 0.72) return y; const h = Math.atan2(-f.x, f.z); return y + angle(h - y) * 0.75; }
  edge() { return this.w.city?.x0 !== undefined && this.mode !== 'free' ? this.w.S * 2.9 : Infinity; }

  // ---- attractions: each returns true if it could be placed
  spawn(type) {
    const f = this.f, w = this.w, r = this.r; const line = (pts, tag, end = 1) => { const ev = { type: tag, n: pts.length, got: 0, t: 0, life: 40 }; pts.forEach((p, i) => this.item(p[0], p[1], p[2], i === pts.length - 1 && end ? 1 : 0, { ev })); ev.pts = pts; this.events.push(ev); return true; };
    const [x, z, a] = this.ahead(130 + f.speed, 0.35), hx = Math.sin(a), hz = -Math.cos(a);
    if (type === 'street') { const s = w.street(x, z, hx, hz, 330 + r() * 160, r); if (!s) return false; const lo = 9 + r() * 10; return line(this.path(s, 13, (u) => lo + Math.sin(u * 9) * 3), 'street'); }
    if (type === 'skim') { for (let k = 0; k < 14; k++) { const b = a + (r() - 0.5) * 2.4, q = 150 + r() * 420, X = f.x + Math.sin(b) * q, Z = f.z - Math.cos(b) * q; let c = b, ok = true; const s = [[X, Z]]; for (let i = 1; i < 12 && ok; i++) { c += (r() - 0.5) * 0.25; const [px, pz] = s[i - 1]; const nx = px + Math.sin(c) * 26, nz = pz - Math.cos(c) * 26; ok = w.isWater(nx, nz) && w.top(nx, nz) < w.ground(nx, nz) + 1; s.push([nx, nz]); } if (ok && w.isWater(X, Z)) return line(this.path(s, 12, 2.4, 2), 'skim'); } return false; }
    if (type === 'spiral') { const t = w.towers(f.x + hx * 260, f.z + hz * 260, 330, 70, 6); if (!t.length) return false; const T = t[Math.floor(r() * t.length)], g = w.ground(T.x, T.z), R = T.r + 13, d = r() < 0.5 ? 1 : -1, h0 = g + (T.top - g) * 0.45, h1 = Math.min(T.top + 16, h0 + 150), n = Math.min(34, Math.round((1.35 * TAU * R) / 13)), b0 = Math.atan2(f.x - T.x, f.z - T.z); const o = []; for (let i = 0; i < n; i++) { const b = b0 + (d * i * 1.35 * TAU) / n, X = T.x + Math.sin(b) * R, Z = T.z + Math.cos(b) * R; o.push([X, this.safe(X, Z, h0 + ((h1 - h0) * i) / n, 3), Z]); } for (let i = n - 2; i >= 0; i--) o[i][1] = Math.max(o[i][1], o[i + 1][1] - 11); return line(o, 'spiral'); }
    if (type === 'roof') { const s = [[x, z]]; let b = a; for (let i = 0; i < 9; i++) { b += (r() - 0.5) * 0.7; const l = s[s.length - 1]; s.push([l[0] + Math.sin(b) * 42, l[1] - Math.cos(b) * 42]); } return line(this.path(s, 14, (u, i) => 26 + 16 * Math.sin(i * 0.55), 7), 'roof'); }
    if (type === 'dive') { const t = w.towers(f.x + hx * 300, f.z + hz * 300, 340, 90, 4); if (!t.length) return false; const T = t[0], b = Math.atan2(f.x - T.x, f.z - T.z), o = []; const g = w.ground(T.x, T.z); for (let i = 0; i < 20; i++) { const u = i / 19, R = T.r + 8 + u * 150, X = T.x + Math.sin(b + 2.6) * R, Z = T.z + Math.cos(b + 2.6) * R; o.push([X, this.safe(X, Z, T.top + 12 - (T.top - g - 14) * Math.pow(u, 0.75), 4), Z]); } return line(o, 'dive'); }
    if (type === 'thermal') { const X = x + hx * 60, Z = z + hz * 60, base = w.top(X, Z, 12); this.columns.push({ x: X, z: Z, y0: base, h: 260, r: 26, t: 26 }); for (let i = 0; i < 16; i++) { const b = i * 0.75; this.item(X + Math.sin(b) * 15, base + 16 + i * 12, Z + Math.cos(b) * 15, 0, { rise: this.m.thermal ? 6 : 0 }); } this.events.push({ type: 'thermal', t: 0, life: 24, n: 16, got: 0, x: X, z: Z }); return true; }
    if (type === 'rings') { const st = r() < 0.55 ? w.street(x, z, hx, hz, 620, r) : null; let p; if (st) p = this.path(st, 74, 20, 11); else { const s = [[x, z]]; let b = a; for (let i = 0; i < 8; i++) { b += (r() - 0.5) * 1.1; const l = s[s.length - 1]; s.push([l[0] + Math.sin(b) * 76, l[1] - Math.cos(b) * 76]); } p = this.path(s, 76, 38 + r() * 40, 12); } if (p.length < 5) return false; p = p.slice(0, 9); const ev = { type: 'rings', i: 0, n: p.length, t: 0, left: 11 + this.m.ringT, life: 1e9, rings: [] }; p.forEach((q, i) => { const A = p[Math.max(0, i - 1)], B = p[Math.min(p.length - 1, i + 1)], R = { x: q[0], y: q[1], z: q[2], yaw: Math.atan2(B[0] - A[0], -(B[2] - A[2])), pitch: Math.atan2(B[1] - A[1], hyp(B[0] - A[0], B[2] - A[2])), r: 7.5, i, ev, s: 0 }; ev.rings.push(R); this.rings.push(R); }); this.events.push(ev); this.emit('event', { type: 'rings', n: p.length }); return true; }
    if (type === 'flock') { const n = 3 + Math.floor(r() * 3), y = this.safe(x, z, w.ground(x, z) + 20, 12) + 14; for (let i = 0; i < n; i++) this.item(x, y, z, 3, { orbit: { x, y, z, r: 5 + i * 1.4, a: (i / n) * TAU, s: 0.8 } }); this.events.push({ type: 'flock', t: 0, life: 30, n, got: 0, x, y, z }); this.emit('event', { type: 'flock', n }); return true; }
    if (type === 'hunter') { if (this.hunter) return false; const d = f.dir; this.hunter = { x: f.x - d[0] * 95, y: f.y + 45, z: f.z - d[2] * 95, yaw: f.yaw, pitch: 0, roll: 0, speed: f.s.cruise * 1.12, tuck: 0.3, flapT: 0, sy: 0, size: 2.6, t: 0, need: 100, shake: 0, stun: 0 }; this.emit('event', { type: 'hunter' }); return true; }
    if (type === 'comet') { if (this.comet) return false; const s = w.street(f.x + hx * 95, f.z + hz * 95, hx, hz, 900, r); let p; if (s) p = this.path(s, 10, 24, 6); else { const o = [[f.x + hx * 95, f.z + hz * 95]]; let b = a; for (let i = 0; i < 14; i++) { b += (r() - 0.5) * 0.8; const l = o[o.length - 1]; o.push([l[0] + Math.sin(b) * 60, l[1] - Math.cos(b) * 60]); } p = this.path(o, 10, 50, 8); } if (p.length < 25) return false; this.comet = { p, s: 0, x: p[0][0], y: p[0][1], z: p[0][2], t: 0, drop: 0 }; this.emit('event', { type: 'comet' }); return true; }
    if (type === 'letter') { if (this.letter) return false; const c = this.spots.filter((s) => { const d = hyp(s.x - f.x, s.z - f.z); return d > 350 && d < 1500; }); if (!c.length) return false; const s = c[Math.floor(r() * c.length)], d = hyp(s.x - f.x, s.z - f.z), b = Math.atan2(f.x - s.x, f.z - s.z); const X = s.x + Math.sin(b) * 60, Z = s.z + Math.cos(b) * 60; this.letter = { name: s.n, x: X, z: Z, y: this.safe(X, Z, w.ground(X, Z) + 30, 14) + 10, left: 10 + d / 33 }; this.emit('event', { type: 'letter', name: s.n }); return true; }
    if (type === 'golden') { this.golden = 14; this.emit('event', { type: 'golden' }); for (let i = 0; i < 3; i++) this.spawn('roof'); return true; }
    return false;
  }
  weighted(table) { const b = this.omen?.bias || {}; let s = 0; const e = Object.entries(table).map(([k, v]) => { v *= (b[k] || 1) * (this.lastEv.includes(k) ? 0.15 : 1); if (k === 'thermal' && this.m.thermal) v *= 2; s += v; return [k, v]; }); let q = this.r() * s; for (const [k, v] of e) if ((q -= v) <= 0) return k; return e[0][0]; }
  direct(dt) {
    // keep something interesting ahead at all times
    const f = this.f, d = f.dir; const live = this.events.filter((e) => ['street', 'skim', 'spiral', 'roof', 'dive', 'thermal', 'rings'].includes(e.type)); let aheadN = 0; for (const i of this.items) if (!i.dead && (i.x - f.x) * d[0] + (i.z - f.z) * d[2] > 20) aheadN++;
    this.spawnCd = (this.spawnCd || 0) - dt; if ((live.length < 2 || aheadN < 12) && live.length < 5 && this.spawnCd <= 0) { for (let k = 0; k < 4; k++) { const t = this.weighted({ street: 5, roof: 3, spiral: 3, skim: 3, dive: 2, thermal: 1.6 }); if (this.spawn(t)) { this.lastEv.push(t); if (this.lastEv.length > 2) this.lastEv.shift(); break; } } this.spawnCd = 1.4; }
    if ((this.nextSpecial -= dt) < 0) { const intro = !this.save.flights && this.leg === 1; const t = this.weighted({ rings: 3, flock: 3.5, comet: 2, hunter: intro ? 0 : this.leg > 1 ? 1.6 + this.leg * 0.2 : 0.7, letter: 2, golden: 1.1 }); if (this.spawn(t)) { this.lastEv.push(t); if (this.lastEv.length > 3) this.lastEv.shift(); this.nextSpecial = Math.max(11, 21 - this.leg) + this.r() * 9; } else this.nextSpecial = 2; }
  }

  // ---- per-frame
  flap() { if (this.state !== 'fly' || this.dying) return; const f = this.f; if (f.flap()) { this.emit('flap', {}); for (let i = 0; i < this.m.flapOrbs; i++) { const d = f.dir, l = 42 + i * 13; this.item(f.x + d[0] * l, this.safe(f.x + d[0] * l, f.z + d[2] * l, f.y + d[1] * l, 2), f.z + d[2] * l); } } else this.emit('noflap', {}); }
  update(dt0, inp) {
    if (this.state !== 'fly') return; this.slow = Math.max(0, this.slow - dt0); this.timeScale = this.dying ? 0.45 : this.slow > 0 ? 0.42 : 1; const dt = dt0 * this.timeScale; this.t += dt; this.legT += dt;
    const n = Math.max(1, Math.ceil(dt / 0.0175)), h = dt / n; for (let i = 0; i < n && this.state === 'fly'; i++) this.sub(h, inp); if (this.state !== 'fly') return;
    if (!this.dying) this.direct(dt); this.tickEvents(dt); this.cull();
  }
  sub(dt, inp) {
    const f = this.f, px = f.x, py = f.y, pz = f.z; let assist = 0;
    if ((this.asT = (this.asT || 0) - dt) < 0) { this.asT = 0.05; this.asV = this.save.set.assist ? windCushion(this.w, f, this.mode === 'free' ? 1.1 : Math.max(0.55, 1.05 - this.leg * 0.05)) : 0; } assist = this.asV || 0;
    const R = this.edge(); if (hyp(f.x, f.z) > R) { assist += clamp(angle(Math.atan2(-f.x, f.z) - f.yaw), -1, 1) * 1.6; if (!this.edgeMsg) { this.edgeMsg = 1; this.emit('toast', { t: 'The wind turns you back towards the city' }); } } else if (hyp(f.x, f.z) < R * 0.9) this.edgeMsg = 0;
    const down = clamp((-inp.y - 0.82) / 0.18, 0, 1); f.step(dt, this.dying ? 0 : inp.x, this.dying ? -0.35 : inp.y, Math.max(down, inp.dive || 0), assist);
    for (const c of this.columns) { const d = hyp(f.x - c.x, f.z - c.z); if (d < c.r && f.y > c.y0 - 5 && f.y < c.y0 + c.h) { f.lift = Math.max(f.lift, 26 * (1 - (d / c.r) * 0.4)); c.in = 1; if (this.m.thermal) this.heat(4 * dt); } }
    const ev = f.collide(this.w, this.probe, this.w.isWater(f.x, f.z)); if (ev) this.contact(ev, dt);
    const p = this.probe, sp = f.speed; this.run.dist += hyp(f.x - px, f.y - py, f.z - pz) / 1000; this.run.top = Math.max(this.run.top, Math.round(sp * 3.6)); this.clean += dt; this.run.clean = Math.max(this.run.clean, Math.floor(this.clean));
    // near misses: build while close to a wall, bank when you peel away
    const nr = 4 + this.m.nearR * 0.75; if (!this.dying && p.wall < nr && f.inv <= 0 && sp > 24) { this.nm = (this.nm || 0) + dt * sp; this.nmMin = Math.min(this.nmMin ?? 9, p.wall); } else if (this.nm) { if (this.nm > 5 && this.t - (this.nmLast || -9) > 0.35) this.nearMiss(this.nmMin); this.nm = 0; this.nmMin = 9; } if (this.nm > 46) { this.nearMiss(this.nmMin); this.nm = 6; }
    const low = f.y - p.roof < 6; if (low && !this.dying && sp > 26) { this.skimT = (this.skimT || 0) + dt; this.run.skim += dt; this.heat(this.m.skimHeat * dt); this.addFlow(dt * 0.16); if (this.skimT > 1.6) { this.skimT = 0.4; this.points(12, f.x, f.y, f.z, 'Skim'); } } else this.skimT = 0; this.low = low;
    if (this.flowT > 0) this.flowT -= dt; else if (this.flow > 0) { const a = this.mult; this.flow = Math.max(0, this.flow - dt * (0.35 + this.flow * 0.08)); if (this.mult < a) this.emit('mult', { m: this.mult, up: false }); }
    this.collect(dt);
    if (this.mode !== 'free') { this.warmth -= dt * 2.05 * (1 + 0.13 * (this.leg - 1)) * this.m.drain * (this.omen?.drain || 1) * (this.legT < 5 ? 0.3 : 1) * ((this.save.flights || 0) < 2 ? 0.7 : 1); if (this.warmth <= 0 && !this.dying) this.expire(); }
    if (this.dying) { this.dying += dt; if (this.dying > 1.5) this.finish(); }
  }
  expire() { this.warmth = 0; if (this.m.revive > this.revived) { this.revived++; this.warmth = 55; this.f.boost = 1.6; this.f.speed = this.f.s.max * 0.8; this.f.inv = 2.5; this.emit('revive', {}); return; } this.dying = 0.001; this.emit('dying', {}); }
  finish() { this.state = 'over'; this.emit('over', {}); }
  nearMiss(d) { const f = this.f; this.nmLast = this.t; this.run.near++; const c = clamp(1 - d / 4.3, 0, 1); this.addFlow((0.3 + c * 0.35) * this.m.near); f.charge = Math.min(f.s.charges, f.charge + 0.3); this.heat(1.2); const p = this.points(20 + c * 25, f.x, f.y, f.z, d < 1.5 ? 'Razor close!' : 'Near miss'); this.emit('near', { d, p }); if (this.m.slowmo && d < 1.8 && this.slow <= 0) this.slow = 0.7; if (this.hunter) this.hunter.shake += 26 * this.m.evade; }
  contact(ev, dt) {
    if (ev.type === 'crash') { this.clean = 0; if (this.mode !== 'free' && !this.dying) this.warmth = Math.max(this.warmth > 6 ? 1 : 0, this.warmth - 13 * this.m.crash); this.flow *= 0.45; this.combo = 0; this.nm = 0; const lost = Math.min(this.flockN, Math.ceil(this.flockN * 0.25)); this.flockN -= lost; this.emit('crash', { ...ev, lost }); this.emit('mult', { m: this.mult, up: false }); }
    else if (ev.type === 'scrape') { this.scT = (this.scT || 0) - dt; if (this.scT <= 0) { this.scT = 0.12; this.emit('scrape', ev); } }
  }
  collect(dt) {
    const f = this.f, mr = 11 * this.m.magnet, pr = 1.7; this.comboT -= dt; if (this.comboT < 0 && this.combo) this.combo = 0;
    for (const i of this.items) {
      if (i.dead) continue; i.t += dt; i.born += dt; if (i.rise) i.y += i.rise * dt * 0.4;
      if (i.orbit) { const o = i.orbit; o.a += o.s * dt; i.yaw = o.a; i.x = o.x + Math.sin(o.a) * o.r; i.z = o.z - Math.cos(o.a) * o.r; i.y = o.y + Math.sin(o.a * 1.7) * 1.5; }
      const dx = f.x - i.x, dy = f.y - i.y, dz = f.z - i.z, d2 = dx * dx + dy * dy + dz * dz, R = i.kind === 3 ? mr * 1.5 : mr;
      if (d2 < R * R || i.pull) { if (this.dying) continue; const d = Math.sqrt(d2); if (d < pr || (i.pull && i.pull > 0.8)) { this.take(i); continue; } if (i.kind !== 3) { i.pull += dt; const s = ((f.speed * 0.9 + 30 + i.pull * 150) * dt) / d; i.x += dx * Math.min(1, s); i.y += dy * Math.min(1, s); i.z += dz * Math.min(1, s); } else if (d < 10) this.take(i); }
    }
    for (const R of this.rings) if (R.s === 0 && R.ev.i === R.i) { const dx = f.x - R.x, dy = f.y - R.y, dz = f.z - R.z, d = hyp(dx, dy, dz); if (d < R.r + 3.5) { const nx = Math.sin(R.yaw), nz = -Math.cos(R.yaw); if (Math.abs(dx * nx + dz * nz) < 4 || d < 5) this.hitRing(R); } }
    const P = this.portal; if (P && !this.dying) { const d = hyp(f.x - P.x, f.y - P.y, f.z - P.z); if (d < P.r) { this.state = 'warp'; this.points(400 * this.leg, 0, 0, 0); this.emit('warp', { leg: this.leg, bonus: 400 * this.leg }); } }
    for (const s of this.spots) if (!s.seen && hyp(f.x - s.x, f.z - s.z) < 115) { s.seen = true; this.run.spots++; const first = !this.save.spots[s.id]; this.save.spots[s.id] = 1; if (first) this.plumes += 10; this.points(first ? 300 : 120, f.x, f.y, f.z); this.heat(this.m.carto ? 30 : 8); if (this.m.carto) this.charge(12); this.emit('spot', { n: s.n, first }); }
  }
  charge(n) { if (this.mode === 'free' || this.portal) return; this.got += n; if (this.got >= this.need) this.openPortal(); }
  take(i) {
    i.dead = true; const f = this.f; if (i.kind === 3) { this.run.rescued++; if (this.evFlock) this.evFlock.got++; this.recruit(i.x, i.y, i.z); for (let k = 0; k < this.m.recruit; k++) this.recruit(i.x, i.y + 2, i.z, true); this.points(60, i.x, i.y, i.z, 'Rescued'); this.addFlow(0.35); this.heat(4); return; }
    if (i.kind === 2) { const v = Math.round(3 * 1); this.plumes += v; this.emit('plume', { x: i.x, y: i.y, z: i.z }); return; }
    const big = i.kind === 1, dbl = this.m.diver && f.speed > 65 ? 1 + this.m.diver : 1; this.run.light++; if (big) this.run.radiant++; this.combo++; this.comboT = 1.6; f.speed = Math.min(f.s.max, f.speed + (big ? 2.5 : 0.7)); this.addFlow(big ? 0.16 : 0.055); this.heat((big ? 6 : 2.1) * (this.leg > 6 ? 0.92 : 1));
    this.points((big ? 50 : 10) * dbl * (1 + Math.min(this.combo, 40) * 0.025), i.x, i.y, i.z); this.charge(big ? 3 : 1); this.emit('light', { x: i.x, y: i.y, z: i.z, big, combo: this.combo });
    if (this.m.echo && ++this.echoN % 12 === 0) for (let k = 0; k < this.m.echo; k++) { const a = (k / this.m.echo) * TAU, d = f.dir, X = f.x + d[0] * 60 + Math.cos(f.yaw) * Math.cos(a) * 9, Z = f.z + d[2] * 60 + Math.sin(f.yaw) * Math.cos(a) * 9; this.item(X, this.safe(X, Z, f.y + d[1] * 60 + Math.sin(a) * 9, 2), Z, 0); }
    const e = i.ev; if (e) { e.got++; if (e.got >= e.n * 0.92 && !e.full) { e.full = true; this.points(12 * e.n, f.x, f.y, f.z, 'Perfect trail'); this.heat(8); this.addFlow(0.5); if (this.r() < 0.45) { const d = f.dir; for (let k = 0; k < 3; k++) this.item(f.x + d[0] * (70 + k * 9), this.safe(f.x + d[0] * (70 + k * 9), f.z + d[2] * (70 + k * 9), f.y, 2), f.z + d[2] * (70 + k * 9), 2); } this.emit('perfect', { type: e.type }); } }
  }
  hitRing(R) { const e = R.ev, f = this.f; R.s = 1; R.hitT = this.t; e.i++; e.left += 2.7 + this.m.ringT * 0.12; this.run.rings++; f.speed = Math.min(f.s.max, f.speed + 6); this.addFlow(0.18); this.heat(3); this.charge(2); this.points(30 * e.i * this.m.ring * (this.omen?.ring || 1), R.x, R.y, R.z, `${e.i}/${e.n}`); this.emit('ring', { i: e.i, n: e.n, x: R.x, y: R.y, z: R.z }); if (e.i === e.n) { this.run.ringruns++; e.done = true; this.points(400 * this.m.ring * (this.omen?.ring || 1), R.x, R.y, R.z); this.plumes += 6; this.heat(18); this.emit('win', { t: 'Ring run complete!', p: 6 }); } }
  openPortal() {
    const f = this.f, w = this.w; let b = null; for (let k = 0; k < 16; k++) { const a = this.homeYaw(f.yaw) + (this.r() - 0.5) * (0.6 + k * 0.12), d = 420 + this.r() * 120, x = f.x + Math.sin(a) * d, z = f.z - Math.cos(a) * d, t = w.top(x, z, 24), y = Math.max(t + 34, w.ground(x, z) + 60); if (!b || y < b.y) b = { x, y, z, yaw: a }; if (y < f.y + 25) break; }
    this.portal = { ...b, r: 24, t: 0 }; this.emit('portal', this.portal);
  }
  tickEvents(dt) {
    const f = this.f; this.golden = Math.max(0, this.golden - dt);
    for (const e of this.events) { e.t += dt; if (e.type === 'rings' && !e.done) { if (e.i > 0) { e.left -= dt; if (e.left <= 0) { e.done = true; this.emit('fail', { t: 'Ring run missed' }); } } else { const q = e.rings[0]; if (e.t > 14 || hyp(q.x - f.x, q.z - f.z) > 520) e.done = true; } } else if (e.t > e.life) e.done = true; else if (e.pts) { const l = e.pts[e.pts.length - 1], d = f.dir; if (e.t > 3 && (l[0] - f.x) * d[0] + (l[2] - f.z) * d[2] < -25) e.done = true; } else if (e.type === 'thermal' && e.t > 4) { const d = f.dir; if ((e.x - f.x) * d[0] + (e.z - f.z) * d[2] < -60) e.done = true; } }
    for (const e of this.events) if (e.done && e.type === 'rings') for (const r of e.rings) r.dead = true;
    this.events = this.events.filter((e) => !e.done); this.rings = this.rings.filter((r) => !r.dead || (r.s === 1 && this.t - r.hitT < 0.6)); for (const c of this.columns) c.t -= dt; this.columns = this.columns.filter((c) => c.t > 0);
    if (this.portal) this.portal.t += dt;
    if (this.letter) { const L = this.letter; L.left -= dt; if (hyp(f.x - L.x, f.y - L.y, f.z - L.z) < 30) { this.run.letters++; this.points(500, L.x, L.y, L.z); this.plumes += 5; this.heat(20); this.charge(6); this.letter = null; this.emit('win', { t: `Letter delivered to ${L.name}`, p: 5 }); } else if (L.left <= 0) { this.letter = null; this.emit('fail', { t: 'The letter was too late' }); } }
    if (this.comet) this.tickComet(dt); if (this.hunter) this.tickHunter(dt);
  }
  tickComet(dt) { const c = this.comet, f = this.f; c.t += dt; const d = hyp(c.x - f.x, c.y - f.y, c.z - f.z), gap = clamp((d - 26) / 60, 0, 1); c.s += dt * (f.speed * (1.05 - gap * 0.42) + 3 - Math.min(9, c.t * 0.55)) / 10; const i = Math.floor(c.s); if (i >= c.p.length - 1 || c.t > 24) { this.comet = null; this.emit('fail', { t: 'The comet got away' }); return; } const a = c.p[i], b = c.p[i + 1], u = c.s - i; c.x = a[0] + (b[0] - a[0]) * u; c.y = a[1] + (b[1] - a[1]) * u; c.z = a[2] + (b[2] - a[2]) * u; if (c.s > c.drop) { c.drop = c.s + 1.2; this.item(c.x, c.y, c.z, 0, { t: 0 }); } if (d < 11) { this.comet = null; this.run.comets++; this.points(800, c.x, c.y, c.z); this.heat(25); this.addFlow(1.2); this.plumes += 8; for (let k = 0; k < 10; k++) { const D = f.dir, l = 40 + k * 10; this.item(f.x + D[0] * l + Math.sin(k) * 5, this.safe(f.x + D[0] * l, f.z + D[2] * l, f.y + D[1] * l, 3), f.z + D[2] * l + Math.cos(k) * 5, 1); } this.emit('win', { t: 'Comet caught!', p: 8, big: true }); } }
  tickHunter(dt) {
    const h = this.hunter, f = this.f; h.t += dt; h.flapT += dt; if (h.flapT > 0.8) h.flapT = 0; h.stun = Math.max(0, h.stun - dt); const dx = f.x - h.x, dy = f.y - h.y, dz = f.z - h.z, d = hyp(dx, dy, dz) || 1;
    const wy = Math.atan2(dx, -dz), k = angle(wy - h.yaw); h.yaw += clamp(k, -1, 1) * 1.15 * dt; h.roll += (clamp(k * 1.5, -1, 1) - h.roll) * Math.min(1, dt * 5); h.pitch += (clamp(Math.asin(clamp(dy / d, -1, 1)), -1, 1) - h.pitch) * Math.min(1, dt * 2.4);
    const sp = (f.s.cruise * (1.1 + Math.min(this.leg, 10) * 0.012) + (d > 120 ? 22 : 0)) * (h.stun > 0 ? 0.35 : 1); h.speed += (sp - h.speed) * Math.min(1, dt * 2); const c = Math.cos(h.pitch); h.x += Math.sin(h.yaw) * c * h.speed * dt; h.y += Math.sin(h.pitch) * h.speed * dt; h.z -= Math.cos(h.yaw) * c * h.speed * dt; const t = this.w.top(h.x, h.z, 1) + 4; if (h.y < t) { h.y += Math.min(t - h.y, 40 * dt); h.stun = Math.max(h.stun, 0.05); }
    h.d = d; h.shake += dt * (d > 70 ? 9 : 4.2) * this.m.evade; if (h.shake >= h.need) { this.hunter = null; this.run.hunts++; const q = this.m.hunt * (this.omen?.hunt || 1); this.points(600 * q, f.x, f.y, f.z); this.heat(20); this.plumes += 6; this.addFlow(0.8); this.emit('win', { t: 'You lost the hunter!', p: 6, big: true }); return; }
    if (d < 2.8 && f.inv <= 0 && !this.dying) { h.stun = 2.2; h.x -= (dx / d) * 6; h.shake += 20; f.inv = 2.2; f.stun = 0.3; f.speed *= 0.75; f.boost = 1; this.contact({ type: 'crash', nx: 0, nz: 0, force: 0.7, hunter: true }, dt); }
  }
  cull() { const f = this.f, d = f.dir; this.items = this.items.filter((i) => { if (i.dead) return false; const dx = i.x - f.x, dz = i.z - f.z, q = dx * dx + dz * dz; return q < 1e6 && !(q > 2.5e4 && dx * d[0] + dz * d[2] < -160) && i.born < 60; }); }

  // ---- perks
  offer() { const pool = PERKS.filter((p) => (this.perks[p.id] || 0) < p.max), out = []; while (out.length < 3 && pool.length) { let s = 0; const w = pool.map((p) => { const v = [10, 6, 2.2 + this.leg * 0.35][p.r]; s += v; return v; }); let q = this.perkR() * s, i = 0; while (i < pool.length - 1 && (q -= w[i]) > 0) i++; out.push(pool.splice(i, 1)[0]); } return out; }
  pick(p) { this.perks[p.id] = (this.perks[p.id] || 0) + 1; if (p.a) p.a(this.m); if (p.s) p.s(this.f.s); this.heat(45); }
}
