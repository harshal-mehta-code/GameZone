// How a sun skiff moves. Sails open: it drinks light and floats over the crests. Sails folded: it burns what it stored and hugs the ground.
import { cl, World } from './world.js';
export const SKIFFS = [
  { id: 'dart', name: 'Dart', need: 0, text: 'Fair at everything. Every sun runner starts here.', hull: '#f2e3c6', sail: '#ffb52e', top: 1, turn: 1, sip: 1, tank: 100 },
  { id: 'heron', name: 'Heron', need: 6, text: 'Huge sails that drink light fast. A little slow to turn.', hull: '#e8f1ee', sail: '#ff7f5c', top: 0.99, turn: 0.86, sip: 1.28, tank: 100 },
  { id: 'wasp', name: 'Wasp', need: 13, text: 'Turns on a grain of sand, with a small tank.', hull: '#2d2a32', sail: '#ffe14d', top: 1.01, turn: 1.3, sip: 1.05, tank: 84 },
  { id: 'camel', name: 'Camel', need: 21, text: 'Holds enough light to cross a whole night.', hull: '#b8743d', sail: '#8fe0c2', top: 0.99, turn: 0.96, sip: 1, tank: 150 },
  { id: 'swift', name: 'Swift', need: 30, text: 'The fastest hull there is. It gets thirsty.', hull: '#25496e', sail: '#ff5d8f', top: 1.07, turn: 1, sip: 0.94, tank: 100 },
  { id: 'phoenix', name: 'Phoenix', need: 40, text: 'Made of dawn. Good at all of it.', hull: '#fff6df', sail: '#ff4b2b', top: 1.05, turn: 1.14, sip: 1.16, tank: 118 },
];
export const BODY = 1.25, SAIL = 5.2;
export class Skiff {
  constructor(world, kind = SKIFFS[0]) { this.w = world; this.kind = kind; this.mod = {}; this.x = world.mid(20); this.s = 20; this.y = world.y(this.x, 20); this.v = 20; this.vx = 0; this.vy = 0; this.air = 0; this.ground = true; this.charge = 60; this.lit = 1; this.fold = 0; this.burn = false; this.hit = 0; this.ev = []; this.bank = 0; this.up = 0; this.safe = 0; }
  get tank() { return this.kind.tank + (this.mod.tank || 0); }
  /** steer -1 to 1, hold: fold the sails. sun: {el, az, lead}. */
  step(dt, steer, hold, sun, shade = 1) {
    const w = this.w, K = this.kind, M = this.mod, lit = (this.lit = w.light(this.x, this.y + 1.4, this.s, sun.el, sun.az) * shade * cl(sun.el / 0.05)); this.hit = Math.max(0, this.hit - dt); this.safe = Math.max(0, this.safe - dt);
    this.fold += ((hold ? 1 : 0) - this.fold) * Math.min(1, dt * 14); const burn = (this.burn = hold && this.charge > 0.5 && !this.hit); if (burn) this.charge -= 21 * dt * (M.thrift || 1);
    if (!hold && lit > 0.02) this.charge += 15.5 * lit * dt * K.sip * (M.sip || 1) * (this.ground ? 1 : M.kite || 1.25); else if (!hold && M.moon) this.charge += M.moon * dt; this.charge = cl(this.charge, 0, this.tank);
    // along the way
    const top = K.top * (M.top || 1), push = (hold ? 3.5 : 7 + 10.5 * lit) + (burn ? 25 * (M.burn || 1) : 0), sl = this.ground ? w.slope(this.x, this.s) : 0; let a = push - (this.v / (burn ? 11.6 : hold ? 12.2 : 10.9) / top) ** 2; if (this.ground) a -= sl * (hold ? 26 : 15); this.v = Math.max(8, this.v + a * dt);
    // sideways: the skiff follows the channel by itself, steering slides it across
    const turn = K.turn * (M.turn || 1), want = steer * (19 + this.v * 0.24) * turn + w.lean(this.s) * this.v * 0.9, grip = (this.ground ? 7.5 : 4.2) * turn; this.vx += (want - this.vx) * Math.min(1, dt * grip); const u = this.x - w.mid(this.s), W = w.wide(this.s), over = Math.abs(u) - W; if (this.ground && over > -6) this.vx -= Math.sign(u) * cl((over + 6) / 14, 0, 2.2) * 62 * dt; const lim = W + 16; if (Math.abs(u) > lim) { this.x = w.mid(this.s) + Math.sign(u) * lim; if (this.vx * u > 0) this.vx *= 0.2; this.v -= this.v * 0.5 * dt; }
    this.bank += (cl((this.vx - w.lean(this.s) * this.v * 0.9) / 34, -1, 1) - this.bank) * Math.min(1, dt * 9);
    this.x += this.vx * dt; this.s += this.v * dt; // up and down
    const g = hold ? 48 : 13.5 * (M.float || 1), gy = w.y(this.x, this.s); this.vy -= g * dt; this.y += this.vy * dt;
    if (this.y <= gy + 0.02) { const k = w.slope(this.x, this.s), rise = k * this.v; if (!this.ground) { const fit = this.vy - rise, T = this.air; if (T > 0.35) { const clean = fit > -13 && k < 0.1 || k < -0.06; this.v += clean ? Math.min(7, T * 3.4) : fit < -20 ? -Math.min(this.v * 0.14, 7) : 0; this.ev.push({ type: 'land', clean, T, hard: -fit }); } this.air = 0; } this.ground = true; this.y = gy; this.vy = rise; }
    else { this.air += dt; if (this.y > gy + 0.35) this.ground = false; }
    this.up += ((this.ground ? Math.atan(sl) : Math.atan2(this.vy, this.v)) - this.up) * Math.min(1, dt * 9);
    this.crash(dt);
  }
  crash() {
    const i = Math.floor(this.s / 60); for (let j = i - 1; j <= i + 1; j++) for (const o of this.w.cell(j).things) {
      const ds = o.s - this.s; if (Math.abs(ds) > 14) continue; const dx = this.x - o.x; let r, m; if (o.k === 'beam') { if (Math.abs(ds) < o.d + 1 && Math.abs(dx) < o.r && this.y + 3 > o.y && this.y < o.y + o.h) { this.vy = Math.min(this.vy, -4); this.y = Math.min(this.y, o.y - 3); } continue; }
      if (this.y - o.y > o.h + 0.5) continue;
      if (o.k === 'wall') { m = Math.max(Math.abs(dx) - o.r, Math.abs(ds) - o.d); r = 0; } else { r = World.girth(o, Math.max(0, this.y + 1 - o.y)); m = Math.hypot(dx, ds) - r; }
      if (m < BODY) { if (this.safe) continue; const side = Math.sign(dx) || 1, head = o.k === 'wall' ? cl((o.r - Math.abs(dx)) / 2.5 + 0.35) : cl(1.25 - Math.abs(dx) / (r + BODY)); if (o.k === 'wall') this.x = o.x + side * (o.r + BODY + 0.4); else this.x = o.x + side * (r + BODY + 0.4); this.vx = side * (12 + 12 * head); if (this.mod.shell > 0 && head > 0.35) { this.mod.shell--; this.safe = 1.2; this.ev.push({ type: 'shell', o }); return; } const lose = 0.12 + 0.56 * head; this.v = Math.max(12, this.v * (1 - lose)); this.charge = Math.max(0, this.charge - 26 * head); this.hit = 0.55 * head; this.safe = 0.9; this.ev.push({ type: head > 0.35 ? 'crash' : 'scrape', head, o }); }
      else if (m < BODY + 2.6 && ds < 0 && ds > -this.v / 40 - 0.6 && o.near !== this && this.v > 38 && !this.safe) { o.near = this; this.ev.push({ type: 'shave', m: m - BODY, o }); }
    }
  }
}

/** Drives a skiff: looks a few ways ahead and picks the line with the most light and the fewest rocks. Rivals and tests use it. skill 0 to 1. */
export class Pilot {
  constructor(skill = 0.7, lane = 0) { this.skill = skill; this.t = 0; this.aim = lane; this.lane = lane; this.hold = false; this.fresh = lane; }
  drive(k, dt, sun, crowd = []) {
    const w = k.w, S = this.skill; if ((this.t -= dt) < 0) {
      this.t = 0.34 - 0.18 * S; let best = -1e9; const W = w.wide(k.s) * 0.86, u = k.x - w.mid(k.s), look = 0.55 + 0.5 * S;
      for (let j = -5; j <= 5; j++) { const q = cl(u + j * 5, -W, W); let v = -Math.abs(j) * 0.09 - Math.abs(q - this.lane * W) * 0.006;
        for (const T of [0.35, 0.7, 1.05, 1.45, 1.9]) { const s = k.s + k.v * T, x = w.mid(s) + u + (q - u) * Math.min(1, T / (0.32 + Math.abs(j) * 0.11)), c = w.cell(Math.floor(s / 60)), c2 = w.cell(Math.floor((s + 14) / 60)); if (T < look + 0.6) { if (w.touch(c.things, x, s, 3.2) || c2 !== c && w.touch(c2.things, x, s, 3.2)) v -= 5 - T * 1.6; for (const f of [-0.09, -0.18, -0.27]) if (T > 0.4 && w.touch(c.things, w.mid(s + k.v * f) + u + (q - u) * Math.min(1, (T + f) / (0.32 + Math.abs(j) * 0.11)), s + k.v * f, 2.6)) v -= 4 - T; } v += w.light(x, w.y(x, s) + 1.4, s, sun.el, sun.az) * 0.36 * S; }
        for (const o of crowd) if (o !== k && o.s > k.s && o.s < k.s + 40 && Math.abs(o.x - w.mid(k.s) - q) < 3) v -= 0.5 * S; if (v > best) { best = v; this.aim = q; } }
      const down = w.slope(k.x, k.s + k.v * 0.12) < -0.03, full = k.charge / k.tank; this.hold = this.hold ? full > 0.12 && (k.lit < 0.5 || full > 0.45 || down) : full > 0.88 || full > 0.3 && k.lit < 0.35 && S > 0.45 || S > 0.62 && !k.ground && down;
    }
    const u = k.x - w.mid(k.s), e = this.aim - u - (k.vx - w.lean(k.s) * k.v * 0.9) * 0.13; return { steer: cl(e / (7 - 2.5 * S), -1, 1), hold: this.hold };
  }
}
