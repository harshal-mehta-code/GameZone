// The rules: how high the sun stands, what scores, what you find at a gate, who wins. No rendering in here.
import { World, cl, hash, GATE } from './world.js'; import { Skiff, Pilot, SKIFFS, SAIL } from './skiff.js';
const D = Math.PI / 180;
/** The sun's height for a lead over the night. 1 is as far ahead as you can get, 0 is the edge of dark. */
export const height = (lead) => (lead > 0 ? 2.8 + 13.2 * lead : 2.8 + lead * 32) * D;
export const GIFTS = [
  { id: 'sip', i: '☀️', name: 'Wide Sails', text: 'Drink light 20% faster', f: (m) => { m.sip = (m.sip || 1) * 1.2; } },
  { id: 'tank', i: '🔋', name: 'Deep Tank', text: 'Hold 35 more light', f: (m) => { m.tank = (m.tank || 0) + 35; } },
  { id: 'burn', i: '🔥', name: 'Hot Burn', text: 'Burning pushes 12% harder', f: (m) => { m.burn = (m.burn || 1) * 1.12; } },
  { id: 'thrift', i: '🫙', name: 'Slow Burn', text: 'Burning uses 14% less light', f: (m) => { m.thrift = (m.thrift || 1) * 0.86; } },
  { id: 'moon', i: '🌙', name: 'Moonfoil', text: 'Sails drink a little even in shade', f: (m) => { m.moon = (m.moon || 0) + 3; } },
  { id: 'float', i: '🪶', name: 'Featherweight', text: 'Fly further, and drink double up there', f: (m) => { m.float = (m.float || 1) * 0.8; m.kite = (m.kite || 1.25) * 1.6; } },
  { id: 'magnet', i: '🧲', name: 'Light Magnet', text: 'Drops of light come to you', f: (m) => { m.magnet = (m.magnet || 3) + 7; } },
  { id: 'dare', i: '🗡️', name: 'Daredevil', text: 'Every close shave gives 9 light', f: (m) => { m.dare = (m.dare || 0) + 9; } },
  { id: 'shell', i: '🛡️', name: 'Sun Shell', text: 'Shrug off your next 2 crashes', f: (m) => { m.shell = (m.shell || 0) + 2; } },
  { id: 'turn', i: '🌀', name: 'Keen Keel', text: 'Turn 18% quicker', f: (m) => { m.turn = (m.turn || 1) * 1.18; } },
  { id: 'dawn', i: '🌅', name: 'Second Dawn', text: 'When night takes you, the sun comes back once', f: (m) => { m.dawn = (m.dawn || 0) + 1; }, one: true },
];
/** km you must reach in a chase for one more sun each */
export const MARKS = [2, 4, 6, 9, 12, 16, 21, 27];
const N = [['First Light', 'Ochre Run', 'Long Shadows'], ['Still Water', 'Needle Bay', 'The Upside Down Sky'], ['Under Leaves', 'Green Gold', 'Cathedral'], ['Fallen City', 'Strobe Row', 'The Last Forum'], ['Blue Hour', 'Whale Backs', 'Edge of the World']];
export const RACES = N.flatMap((l, i) => l.map((name, j) => ({ id: `${i}${j}`, name, land: i, len: 2300 + j * 650 + i * 130, skill: 0.24 + i * 0.105 + j * 0.095, seed: 4100 + i * 37 + j * 11 })));
export const CREW = [['Zuri', '#ff5c8a'], ['Okko', '#4dd6c1'], ['Pim', '#a98bff'], ['Rook', '#ff8a3d'], ['Sol', '#ffe14d']];

export class Run {
  constructor({ mode = 'chase', seed = 1, skiff = 'dart', race = null }) {
    this.mode = mode; this.race = race; this.w = new World(race ? race.seed : seed, race ? race.land : null); this.w.gates = !race; this.seed = seed; const kind = SKIFFS.find((k) => k.id === skiff) || SKIFFS[0]; this.me = new Skiff(this.w, kind); this.all = [this.me]; this.pilots = new Map(); this.ev = this.me.ev; this.t = 0; this.wait = 3; this.lead = 0.8; this.score = 0; this.flow = 1; this.gone = new Set(); this.gifts = {}; this.over = null; this.stats = { shave: 0, pass: 0, mote: 0, air: 0, night: 0 }; this.place = 1; this.fade = 0; this.next = 620; this.slow = 0; this.shaded = false; this.string = 0;
    this.gate = race ? null : this.makeGate(this.w.gate(200)); this.sun = { el: height(this.lead), az: 0 };
    if (race) { const S = [-0.75, -0.45, 0.45, 0.75, 0.15]; CREW.forEach(([name], i) => { const k = this.rival(name, i, race.skill + (i - 2) * 0.05, S[i]); k.s = 20 + 9 * (4 - i) * 0.6; k.x = this.w.mid(k.s) + S[i] * 26; k.y = this.w.y(k.x, k.s); }); this.me.s = 14; this.me.x = this.w.mid(14) - 3; this.lead = 1; }
    for (const k of this.all) { k.v = 0; k.y = this.w.y(k.x, k.s); }
  }
  rival(name, i, skill, lane) { const k = new Skiff(this.w, { ...SKIFFS[0], sail: CREW[i][1], hull: '#3a3342' }); k.name = name; k.no = i; this.all.push(k); this.pilots.set(k, new Pilot(cl(skill, 0.1, 1), lane)); k.edge = cl(skill, 0.1, 1); return k; }
  makeGate(s) { const n = Math.round(s / GATE), r = (j) => hash(this.seed + n * 17, 60 + j), pool = GIFTS.filter((g) => !(g.one && this.gifts[g.id])), a = Math.floor(r(1) * pool.length), b = (a + 1 + Math.floor(r(2) * (pool.length - 1))) % pool.length; return { s, mid: this.w.mid(s), y: this.w.y(this.w.mid(s), s), wide: this.w.wide(s), pick: [pool[a], pool[b]] }; }
  /** How fast the night follows, in m/s. */
  get night() { const k = this.me.s / 1000; return 35.5 + 13.5 * (1 - Math.exp(-k / 3.5)) + k * 0.85; }
  get km() { return this.me.s / 1000; }
  update(dt, steer, hold) {
    if (this.over) { this.coast(dt); return; }
    if (this.wait > 0) { const a = Math.ceil(this.wait); this.wait -= dt; const b = Math.ceil(this.wait); if (a !== b) this.ev.push({ type: 'count', n: b }); if (hold && this.held === undefined) this.held = this.wait; if (!hold) this.held = undefined; if (this.wait <= 0) { for (const k of this.all) k.v = 24; if (this.held !== undefined && this.held < 0.75) { this.me.v = 46; this.ev.push({ type: 'launch' }); } } return; }
    this.t += dt; const me = this.me, was = me.s; this.sun.az = 0.2 * Math.sin(me.s / 1700 + this.w.p[0]) * cl(me.s / 800); this.sun.el = height(this.lead);
    for (const k of this.all) { let st = steer, h = hold; if (k !== me) { if (k.s < me.s - 160 && !this.race) { k.dead = true; continue; } if (k.s > me.s + 420 && !this.race) continue; const o = this.pilots.get(k).drive(k, dt, this.sun, this.all); st = o.steer; h = o.hold; const gap = k.s - me.s; k.mod.top = this.race ? (0.85 + 0.0095 * RACES.indexOf(this.race) + (k.no - 2) * 0.026) * (gap > 0 ? 1 - Math.min(gap / 160, 1) * 0.06 : 1 + Math.min(-gap / 220, 1) * 0.11) : 0.8; k.ev.length = 0; } k.step(dt, st, h, this.sun, this.shadeOn(k)); }
    this.all = this.all.filter((k) => !k.dead || (this.pilots.delete(k), false)); this.bump(); this.pickup(dt);
    if (this.race) { this.lead = 1 - 0.9 * cl(this.t / (this.race.len / 41), 0, 1.35); const L = this.race.len + 20; for (const k of this.all) if (!k.done && k.s >= L) k.done = this.t; this.place = 1 + this.all.filter((k) => k !== me && (k.done || 1e9) < (me.done || 1e9) + (me.done ? 0 : 1) && (k.done || k.s > me.s)).length; if (me.done) this.end('finish'); else if (this.lead < -0.2) this.end('late'); }
    else this.chase(dt, was);
    this.events(); this.flow = Math.max(1, this.flow - dt * (me.lit < 0.3 && !me.burn ? 0.09 : 0.03)); this.score += (me.s - was) * this.flow;
  }
  coast(dt) { const me = this.me; if (this.over === 'finish') { for (const k of this.all) { const o = (this.pilots.get(k) || (this.auto ||= new Pilot(0.7))).drive(k, dt, this.sun); k.step(dt, o.steer, false, this.sun); k.ev.length = 0; } } else { this.lead = Math.max(-0.42, this.lead - dt * 0.12); this.sun.el = height(this.lead); me.v = Math.max(0, me.v - dt * 14); me.s += me.v * dt; me.x += me.vx * dt; me.vx *= 1 - 2 * dt; const g = this.w.y(me.x, me.s); me.y = Math.max(g, me.y - 12 * dt); me.fold += (0.55 - me.fold) * dt; me.lit = 0; me.burn = false; } }
  /** A sail in front of you eats your light. */
  shadeOn(k) { let lit = 1; const te = Math.tan(this.sun.el), ta = Math.tan(this.sun.az); for (const o of this.all) { const d = o.s - k.s; if (o === k || d < 0.5 || d > 70) continue; const h = k.y + 1.4 + d * te - o.y, dx = Math.abs(k.x + d * ta - o.x); if (h < SAIL * (1 - 0.55 * o.fold) && h > -1) lit = Math.min(lit, cl((dx - 1.6) / 1.6, 0.12)); } if (k === this.me) { const s = lit < 0.5; if (s && !this.shaded) this.ev.push({ type: 'stolen' }); this.shaded = s; } return lit; }
  bump() { const A = this.all; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j], dx = b.x - a.x, ds = b.s - a.s; if (Math.abs(ds) < 4.4 && Math.abs(dx) < 2.8 && Math.abs(a.y - b.y) < 3) { const p = (2.8 - Math.abs(dx)) * (Math.sign(dx) || 1); a.x -= p / 2; b.x += p / 2; const q = a.vx; a.vx = b.vx - Math.sign(p) * 4; b.vx = q + Math.sign(p) * 4; if (a === this.me && !(a.bumped > this.t - 0.4)) { a.bumped = this.t; this.ev.push({ type: 'bump' }); } } } }
  pickup(dt) { const me = this.me, R = me.mod.magnet || 3, i = Math.floor(me.s / 60); for (let j = i - 1; j <= i + 1; j++) for (const m of this.w.cell(j).motes) { if (this.gone.has(m.id)) continue; const ds = m.s - me.s, dx = m.x - me.x; if (Math.abs(ds) < 2.4 + R * 0.3 && Math.abs(dx) < R && Math.abs(m.y - me.y - 1) < 3.5 + R * 0.3) { this.gone.add(m.id); me.charge = Math.min(me.tank, me.charge + 4.5); this.stats.mote++; this.string = this.t - (this.lastM ?? -9) < 0.8 ? this.string + 1 : 1; this.lastM = this.t; this.add(12, 0.04); this.ev.push({ type: 'mote', n: this.string, m }); } } if (this.gone.size > 400) for (const id of this.gone) { if (id / 100 < i - 4) this.gone.delete(id); } }
  add(n, flow = 0) { this.score += n * this.flow; this.flow = Math.min(6, this.flow + flow); }
  chase(dt, was) {
    const me = this.me; this.lead = Math.min(1, this.lead + ((me.v - this.night) * dt) / 430); if (this.lead < 0 && was > 0) this.stats.night += dt;
    if (this.lead < 0 && !this.dark) { this.dark = true; this.ev.push({ type: 'dark' }); } else if (this.lead > 0.05 && this.dark) { this.dark = false; this.add(400, 0.5); this.ev.push({ type: 'dawn', n: 400 }); }
    this.fade = this.lead < 0 && me.charge < 1 ? this.fade + dt : Math.max(0, this.fade - dt * 2); if (this.fade > 3 || this.lead < -0.3) { if (me.mod.dawn) { me.mod.dawn--; this.lead = 0.75; this.fade = 0; this.dark = false; me.charge = me.tank; me.v = Math.max(me.v, 55); this.ev.push({ type: 'second' }); } else this.end('night'); }
    const g = this.gate; if (g && was < g.s && me.s >= g.s) { const i = me.x < g.mid ? 0 : 1, p = g.pick[i]; p.f(me.mod); this.gifts[p.id] = (this.gifts[p.id] || 0) + 1; me.charge = Math.min(me.tank, me.charge + 25); this.add(250, 0.3); this.ev.push({ type: 'gate', p, i }); this.gate = this.makeGate(this.w.gate(g.s + 10)); }
    if (me.s > this.next) { const r = hash(this.seed + Math.floor(this.next), 77), i = Math.floor(r * 5), k = this.rival(CREW[i][0], i, 0.55, (r * 7 % 1) * 1.4 - 0.7); k.s = me.s + 240; k.x = this.w.mid(k.s) + (r * 31 % 1 - 0.5) * 30; k.y = this.w.y(k.x, k.s); k.v = 38; k.ahead = true; this.next += 520 + 380 * r; }
    const km = Math.floor(me.s / 1000); if (km > Math.floor(was / 1000)) this.ev.push({ type: 'km', n: km });
  }
  events() {
    const me = this.me; for (const k of this.all) if (k !== me) { const a = k.s > me.s; if (k.ahead === undefined) k.ahead = a; else if (k.ahead && !a) { k.ahead = false; if (!k.passed) { k.passed = true; this.stats.pass++; this.add(150, 0.35); this.ev.push({ type: 'pass', k, n: 150 }); } } else if (!k.ahead && a && k.s > me.s + 2) k.ahead = true; }
    for (const e of this.ev) { if (e.seen) continue; e.seen = true; if (e.type === 'shave') { this.stats.shave++; const n = e.m < 0.9 ? 120 : 60; e.n = Math.round(n * this.flow); me.charge = Math.min(me.tank, me.charge + (me.mod.dare || 0)); this.add(n, 0.25); } else if (e.type === 'land' && e.clean) { this.stats.air = Math.max(this.stats.air, e.T); const n = Math.round(e.T * 60); e.n = Math.round(n * this.flow); this.add(n, 0.12); } else if (e.type === 'crash') this.flow = Math.max(1, 1 + (this.flow - 1) * 0.4); else if (e.type === 'launch') this.add(100, 0.3); else if (e.type === 'land' && this.lastLand === undefined) this.lastLand = 1; }
  }
  end(why) { if (this.over) return; this.over = why; this.ev.push({ type: 'over', why }); }
}
export const prize = (place) => (place <= 3 ? 4 - place : 0);
