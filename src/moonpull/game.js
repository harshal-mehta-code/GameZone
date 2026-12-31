// The rules of Moonpull: the moon, boats, harbours, villages, fires, wanderers, sea monsters and eclipses. No drawing here.
import { Sea, lift, G } from './sea.js';
import { rng, ang, toward, step, add, mul, dot, len, norm, flat, clamp, slerp, cross, place, heading, smooth } from './vec.js';
export const GIFTS = [
  { id: 'heavy', i: '◐', n: 'Heavier moon', d: 'Lift the sea a little higher' },
  { id: 'wax', i: '✦', n: 'Long candles', d: 'Boats stay lit 20% longer' },
  { id: 'wall', i: '▤', n: 'Sea walls', d: 'Villages hold out against higher water' },
  { id: 'sail', i: '△', n: 'Silk sails', d: 'Boats follow you faster' },
  { id: 'life', i: '♥', n: 'One more lantern', d: 'Lose one more thing before the night ends' },
  { id: 'dark', i: '●', n: 'Quick eclipse', d: 'The eclipse fills 40% faster' },
  { id: 'long', i: '◌', n: 'Slow shadow', d: 'Eclipses last 4 seconds longer' },
  { id: 'port', i: '⚓', n: 'Open arms', d: 'Harbours call boats in from further away' },
  { id: 'calm', i: '≈', n: 'Sleepy deep', d: 'Sea monsters swim 25% slower' },
  { id: 'gold', i: '★', n: 'Golden tide', d: 'Everything scores 25% more' },
];
const FLOAT = 0.011, FLOOD = 0.0035;
export class Game {
  /** opt: { boats, at, every, life, hearts, gifts, score, monsters, mode } */
  constructor(planet, opt = {}) {
    const g = (this.gifts = opt.gifts || {}); this.o = opt; this.P = planet; this.B = planet.B; this.sea = new Sea(this.B, planet.bed); this.r = rng(planet.seed + 77); this.t = 0; this.ev = [];
    this.moon = { p: place(0, 8), to: place(0, 8), pull: 0, down: false }; this.sun = norm([0.75, 0.42, 0.62]); this.charge = opt.charge || 0; this.ecl = 0; this.eclHold = 0;
    this.max = opt.hearts ?? 3; this.hearts = opt.left ?? this.max; this.score = opt.score || 0; this.combo = 0; this.comboT = 0; this.bestCombo = 0; this.lost = 0; this.home = 0; this.sent = 0; this.goal = opt.boats ?? 3; this.next = 0.4; this.over = null; this.boats = []; this.monsters = []; this.stoned = 0; this.nextMon = 5;
    this.heavy = 1 + 0.14 * (g.heavy || 0); this.reach = 0.115 * (1 + 0.4 * (g.port || 0)); this.floodAt = FLOOD + 0.012 * (g.wall || 0);
    this.villages = planet.villages.map((v) => ({ p: v.p, wet: 0, houses: v.houses.map((p) => ({ p, i: this.B.near(p), wet: 0, gone: false })) }));
    this.fires = planet.fires.map((f, k) => ({ p: f.p, i: this.B.near(f.p), at: 4 + k * 11, burn: 0, lit: false, out: false, wet: 0 }));
    this.walks = planet.paths.map((w) => ({ w, d: 0, home: false, wash: 0, back: 0, folk: 3, up: 0 })); this.pearls = planet.pearls.map((p) => ({ p, i: this.B.near(p), dry: 0, got: false }));
  }
  say(k, x = {}) { this.ev.push({ k, ...x }); }
  hurt(why, p) { this.hearts--; this.lost++; this.combo = 0; this.say('hurt', { why, p }); if (this.hearts <= 0 && !this.over) { this.over = 'lost'; this.why = why; this.say('lost', { why }); } }
  gain(n, p, label) { const v = Math.round(n * (1 + 0.25 * (this.gifts.gold || 0))); this.score += v; this.say('score', { v, p, label }); }
  power(v) { const was = this.charge; this.charge = Math.min(1, this.charge + v * (1 + 0.4 * (this.gifts.dark || 0))); if (was < 1 && this.charge >= 1) this.say('ready'); }
  get tasks() { return { boats: [this.home, this.goal], fires: [this.fires.filter((f) => f.out).length, this.fires.length], walks: [this.walks.filter((w) => w.home).length, this.walks.length] }; }
  spawn() { const h = this.P.ports[this.sent % this.P.ports.length], p = this.P.start(this.r, h, this.o.near ?? 0.5, this.o.far ?? 1.15); this.sent++; const life = (this.o.life ?? 60) * (1 + 0.2 * (this.gifts.wax || 0)); const b = { id: this.sent, p, i: this.B.near(p), v: [0, 0, 0], c: h.c, port: h, life, max: life, age: 0, depth: 0.09, y: 0, f: heading(p, this.r() * 6.28), state: 'sail' }; this.boats.push(b); this.say('boat', { p, c: b.c }); }
  update(dt) {
    const m = this.moon; this.t += dt; const slow = this.ecl > 0 ? 0.22 : 1, wt = dt * slow;
    // The moon glides to the finger and leans in while held.
    const d = ang(m.p, m.to); m.p = slerp(m.p, m.to, d < 1e-5 ? 1 : Math.min(1, (1 - Math.exp(-dt * 9)) + 0), 0); m.pull += ((m.down ? this.heavy * (this.ecl > 0 ? 1.18 : 1) : 0) - m.pull) * (1 - Math.exp(-dt * (m.down ? 4.5 : 7)));
    if (this.ecl <= 0) { const a = dt * 0.018, c = Math.cos(a), s = Math.sin(a), [x, y, z] = this.sun; this.sun = [x * c - z * s, y, x * s + z * c]; }
    this.sea.step(dt, [m]);
    if (this.ecl > 0) { this.ecl -= dt; if (this.ecl <= 0) { this.ecl = 0; this.say('dawn'); } } else if (this.charge >= 1 && m.down && ang(m.p, this.sun) < 0.17) { this.eclHold += dt; if (this.eclHold > 0.35) { this.ecl = this.eclMax = 9 + 4 * (this.gifts.long || 0); this.charge = 0; this.eclHold = 0; this.say('eclipse', { p: this.sun }); } } else this.eclHold = 0;
    if (this.over) { this.sail(dt, wt); return; }
    if (this.sent < this.goal) { this.next -= wt; const live = this.boats.filter((b) => b.state === 'sail').length; if ((this.next <= 0 || live === 0 && this.next < (this.o.every ?? 9) - 1.2) && live < (this.o.at ?? 1)) { this.spawn(); this.next = this.o.every ?? 9; } }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    this.sail(dt, wt); this.towns(wt); this.burn(wt); this.walk(dt, wt); this.beasts(dt, wt); this.shells(dt);
    const t = this.tasks; if (!this.over && t.boats[0] + this.sunk >= t.boats[1] && this.sent >= this.goal && t.fires[0] + this.fires.filter((f) => f.gone).length >= t.fires[1] && t.walks[0] >= t.walks[1]) { this.over = 'won'; this.say('won'); }
  }
  sunk = 0;
  /** Moves a floating thing: towed by the moon, carried by the water, stopped by the ground. */
  float(q, dt, tow, drag = 2.3) {
    const { B, sea } = this, m = this.moon, i = (q.i = B.near(q.p, q.i)); q.depth = B.mix(sea.h, q.p, i); const u = sea.run(i), a = ang(q.p, m.p), t = a / 0.3, wet = smooth(FLOAT * 0.55, FLOAT * 1.5, q.depth), F = tow * m.pull * t * Math.exp(0.5 - (t * t) / 2) * wet; let v = add(q.v, toward(q.p, m.p), F * dt); const ul = len(u), k = ul > 0.55 ? 0.55 / ul : 1;
    v = add(v, add(mul(u, k * 0.7), v, -1), 1 - Math.exp(-dt * drag)); if (q.depth < 0.03) { const s = B.slope(sea.bed, i); v = add(v, s, -dt * 1.6 * wet); } if (wet < 1) v = mul(v, Math.exp(-dt * 16 * (1 - wet)));
    const L = len(v); if (L > 0.8) v = mul(v, 0.8 / L); let p = L > 1e-6 ? norm(add(q.p, v, dt)) : q.p; q.v = flat(v, p); q.p = p; q.y = B.mix(sea.surf, p, i); q.ground = q.depth < FLOAT; if (L > 0.02) { const f = norm(v); q.f = norm(flat(add(q.f, f, 1 - Math.exp(-dt * 3)), p)); } else q.f = norm(flat(q.f, p)); return u;
  }
  sail(dt, wt) {
    const L = this.boats, tow = 0.82 * (1 + 0.2 * (this.gifts.sail || 0));
    for (const b of L) {
      b.age += dt; if (b.state !== 'sail') { b.gone = (b.gone || 0) + dt; continue; } this.float(b, dt, tow); if (this.over) continue;
      for (const c of L) if (c !== b && c.state === 'sail') { const a = ang(b.p, c.p); if (a < 0.055 && a > 1e-5) b.v = add(b.v, toward(b.p, c.p), -(0.055 - a) * 22 * dt); }
      const h = ang(b.p, b.port.dock); if (h < this.reach && b.depth > FLOAT) { b.v = add(b.v, toward(b.p, b.port.dock), dt * 1.3); if (h < this.reach * 0.62) { b.state = 'home'; this.home++; this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 9; this.bestCombo = Math.max(this.bestCombo, this.combo); this.gain((100 + Math.round((b.life / b.max) * 100)) * this.combo, b.port.dock, this.combo > 1 ? `×${this.combo}` : ''); this.power(0.3); this.say('home', { p: b.port.dock, c: b.c, combo: this.combo }); continue; } }
      const was = b.life; b.life -= wt; if (was > 12 && b.life <= 12) this.say('low', { p: b.p }); if (b.life <= 0) { b.state = 'sunk'; this.sunk++; this.hurt('candle', b.p); }
    } this.boats = L.filter((b) => !(b.gone > 2.5));
  }
  towns(wt) { for (const v of this.villages) { let wet = 0; for (const h of v.houses) { if (h.gone) continue; const w = this.sea.h[h.i] > this.floodAt; h.wet = clamp(h.wet + (w ? wt / 2.4 : -wt / 3)); wet = Math.max(wet, h.wet); if (h.wet >= 1) { h.gone = true; this.hurt('house', h.p); for (const o of v.houses) o.wet = Math.min(o.wet, 0.15); break; } } if (wet > 0.25 && !v.bell) { v.bell = true; this.say('bell', { p: v.p }); } if (wet < 0.05) v.bell = false; v.wet = wet; } }
  burn(wt) { const T = this.o.burn ?? 38; for (const f of this.fires) { if (f.out || f.gone) continue; if (!f.lit) { f.at -= wt; if (f.at <= 0) { f.lit = true; this.say('fire', { p: f.p }); } continue; } f.burn += wt / T; if (this.sea.h[f.i] > 0.003) f.wet += wt; if (f.wet > 0.4) { f.out = true; this.gain(150, f.p, ''); this.power(0.2); this.say('hiss', { p: f.p }); } else if (f.burn >= 1) { f.gone = true; this.hurt('fire', f.p); } } }
  walk(dt, wt) { for (const s of this.walks) { if (s.home) continue; const w = s.w, at = (d) => { const p = step(w.from, w.t, clamp(d, 0, w.L)); return this.B.mix(this.sea.h, p, this.B.near(p)); }; if (s.back > 0) { s.back -= dt; s.d = Math.max(0, s.d - dt * 0.4); if (s.d <= 0) s.back = 0; s.go = false; continue; }
    const here = at(s.d), tail = at(s.d - 0.05), ahead = Math.max(at(s.d + 0.025), at(s.d + 0.05), at(s.d + 0.085)); s.go = ahead < 0.0042 && this.t > 1.5; if (s.go) { s.d += dt * 0.105; if (s.d >= w.L) { s.home = true; this.gain(250, w.to, ''); this.power(0.35); this.say('cross', { p: w.to }); continue; } } if (Math.max(here, tail) > 0.0075) { s.wash += dt; if (s.wash > 0.7 && s.d > 0.08) { s.wash = 0; s.back = 2; this.say('swept', { p: step(w.from, w.t, s.d) }); } } else s.wash = 0; } }
  beasts(dt, wt) {
    const o = this.o, slow = this.ecl > 0 ? 0.22 : 1, sp = (0.072 + 0.012 * (o.fierce || 0)) * (1 - 0.25 * Math.min(3, this.gifts.calm || 0)); if ((o.monsters || 0) > this.monsters.length + this.stoned) { this.nextMon -= wt; if (this.nextMon <= 0) { const h = this.r.pick(this.P.ports); let p = null, best = -1; for (let k = 0; k < 14; k++) { const q = this.P.start(this.r, h, 0.6, 1.3), a = Math.min(...this.boats.map((b) => ang(b.p, q)), 2); if (a > best) { best = a; p = q; } } this.monsters.push({ p, i: this.B.near(p), v: [0, 0, 0], f: heading(p, 0), dry: 0, age: 0, state: 'swim', depth: 0.09 }); this.nextMon = 10; this.say('beast', { p }); } }
    for (const q of this.monsters) { q.age += dt; if (q.state !== 'swim') { q.gone = (q.gone || 0) + dt; continue; } this.float(q, dt, 0.7, 2.3); let t = null, bd = 9; for (const b of this.boats) if (b.state === 'sail') { const a = ang(b.p, q.p); if (a < bd) { bd = a; t = b; } } q.near = bd;
      if (t && q.age > 1.5 && !q.ground) { let u = toward(q.p, t.p), best = null, bs = -9; for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.4, dir = add(mul(u, Math.cos(a)), cross(q.p, u), Math.sin(a)), n = step(q.p, dir, 0.07), z = this.B.near(n, q.i), s = Math.cos(a) - (this.sea.h[z] < 0.035 ? 1.6 : 0); if (s > bs) { bs = s; best = dir; } } q.v = add(q.v, best, sp * 2.3 * slow * dt); }
      if (t && bd < 0.045 && q.age > 1.5 && !q.ground) { t.state = 'eaten'; this.sunk++; this.say('gulp', { p: t.p }); this.hurt('beast', t.p); }
      if (q.ground) { q.dry += dt; if (q.dry > 1.3) { q.state = 'stone'; this.stoned++; this.gain(300, q.p, ''); this.power(0.3); this.say('stone', { p: q.p }); } } else q.dry = Math.max(0, q.dry - dt * 2); }
    this.monsters = this.monsters.filter((q) => !(q.gone > 6));
  }
  shells(dt) { for (const s of this.pearls) { if (s.got) continue; if (this.t > 1 && this.sea.h[s.i] < 0.0025) { s.dry += dt; if (s.dry > 0.2) { s.got = true; this.gain(120, s.p, ''); this.power(0.25); this.say('pearl', { p: s.p }); } } else s.dry = 0; } }
}
