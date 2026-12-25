import { Critter } from './critter.js'; import { Animator, cadence } from './anim.js';
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), up = Math.PI / 2;
/** Places an animal: upright on slopes, belly to the wall when climbing. */
function stand(o, p, tilt, off) { const k = cl(-tilt / up); o.position.set(p.x + Math.sin(p.h) * off * k, p.y + 0.13 * k, p.z + Math.cos(p.h) * off * k); o.rotation.set(tilt, p.h, (p.roll || 0) * (1 - k), 'YXZ'); }
/** The hero. Decides what a real cat would be doing right now, from what the player asks for and what is going on around it. */
export class Hero {
  constructor(data, coat, layers) { this.c = new Critter(data, coat, layers); this.a = new Animator(this.c); this.tilt = 0; this.tt = 0; this.lookT = 0; this.tgt = null; this.idle = 'idle'; this.idleT = 0; this.bl = 6; this.sq = 0; this.purr = 0; this.left = false; this.wetT = 0; this.lead = 0; this.lx = this.lz = 0; this.stirred = 0; this.step = 0; this.onStep = null; }
  one(name, T, blend = 0.12) { this.shot = { name, T }; this.a.go(name, blend, true); }
  /** Something nearby worth looking at. */
  gaze(p, run) { let b = null, bs = 1e9; const f = (e, w) => { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d > 11 || d < 0.2) return; const s = d * w; if (s < bs) { bs = s; b = e; } }; if (run.mark) return run.mark; run.each(11, (e) => { if (e.e === 'prey') f(e, 0.5); else if (e.e === 'butterfly') f(e, 0.6); else if (e.e === 'birds') { for (const q of e.list) if (q.st !== 'away') f(q, 0.8); } else if (e.e === 'dog') f(e, e.st === 'chase' ? 0.1 : 1.1); else if (e.e === 'kitten') f(e, 0.5); else if (e.e === 'fish' || (e.e === 'knock' && e.st === 1)) f(e, 1); }); if (!b || Math.random() < 0.25) { const a = p.h + (Math.random() - 0.5) * 1.9; return { x: p.x + Math.sin(a) * 4, z: p.z + Math.cos(a) * 4, y: p.y + Math.random() * 1.2 }; } return b; }
  update(dt, p, run, sun = 0) {
    const a = this.a, act = run.act, still = p.still, m = p.mode; let v = p.v, turn = p.turn, name = null, blend = 0.16, cad; this.stirred -= dt; for (const e of run.ev) { if (e.type === 'splash') this.wetT = 1.1; else if (e.type === 'land') { if (m === 'ground') { a.a.hit = e.sp / 5; this.one('land', 0.26, 0.05); } } else if (e.type === 'meow') { if (v < 0.5) this.one('mew', 0.65, 0.12); } else if (e.type === 'swat') { this.left = !this.left; a.a.left = this.left; this.one('swat', 0.36, 0.05); } }
    if (this.shot) { this.shot.T -= dt; if (this.shot.T <= 0 || (m !== 'ground' && this.shot.name !== 'swat') || (this.shot.name === 'mew' && v > 0.4)) this.shot = null; }
    const chased = run.dogs?.some((d) => d.st === 'chase' && Math.hypot(d.x - p.x, d.z - p.z) < 9), hunt = run.mark && run.mark.e !== 'butterfly';
    this.tt = m === 'climb' ? -up : cl(p.pitch, -0.8, 0.8); let resting = false, wide = 0.45;
    if (run.over) { name = 'sleep'; blend = 0.9; resting = true; }
    else if (act?.k === 'nap') { if (act.t < 0.8) { p.h += dt * 7.8; name = 'stalk'; v = 0.8; turn = 1; } else { name = 'sleep'; blend = 0.5; } resting = act.t > 0.8; this.nap = true; }
    else if (act?.k === 'box') { name = act.t < 0.3 ? 'crouch' : 'loaf'; blend = 0.25; resting = true; } else if (act?.k === 'eat') { name = 'eat'; blend = 0.12; } else if (act?.k === 'arch') { name = 'arch'; blend = 0.07; wide = 1; }
    else if (m === 'leap' || m === 'air') { name = 'air'; blend = 0.09; if (m === 'leap' && p.leap) { const u = cl(p.t / p.leap.T); a.a.vy = 3.4 - 6.6 * u; } else a.a.vy = p.vy; } else if (m === 'ready') { name = 'crouch'; blend = 0.06; } else if (m === 'climb') { name = 'climb'; blend = 0.1; cad = p.cv > 0 ? 2.5 : 0; }
    else if (this.wetT > 0 && v < 0.6) { this.wetT -= dt; name = 'shake'; blend = 0.08; } else if (this.nap && v < 0.3) { name = 'stretch'; blend = 0.35; if (a.name === 'stretch' && a.t > 1.5) this.nap = false; resting = true; }
    else if (v > 0.12) { this.nap = false; name = p.s?.rope || (p.s && p.s.hz < 0.14 && !p.s.g) ? 'balance' : hunt && v < 2 ? 'stalk' : 'move'; this.idleT = 0; this.idle = 'idle'; if (chased) wide = 1; }
    else if (hunt) { name = 'crouch'; blend = 0.25; wide = 1; } else if (p.edge) { name = 'peer'; blend = 0.25; this.idleT = 0; }
    else { // left alone: live a little
      this.idleT -= dt; if (this.idleT <= 0) { const bird = this.tgt?.e === 'bird', r = Math.random(); this.idle = still < 1.6 ? 'idle' : still < 5 ? 'sit' : bird && r < 0.6 ? 'chatter' : still > 40 ? 'sleep' : r < 0.34 ? 'groom' : r < 0.52 ? 'sit' : r < 0.64 ? 'sniff' : r < 0.78 && still > 12 ? 'loaf' : r < 0.87 ? 'stretch' : r < 0.95 && still > 14 && sun > 0.5 && !p.s?.rope ? 'roll' : 'sit'; if (p.s?.rope) this.idle = 'idle'; this.idleT = { idle: 1.6 - Math.min(still, 1.5), sit: 3 + r * 3, groom: 5.4, chatter: 3, sleep: 30, sniff: 2.2, loaf: 7, stretch: 1.6, roll: 4 }[this.idle]; } name = this.idle; blend = name === 'loaf' || name === 'sleep' || name === 'roll' ? 0.7 : 0.4; resting = ['sit', 'loaf', 'sleep', 'roll', 'groom'].includes(name);
    }
    if (this.shot) { name = this.shot.name; blend = 0.05; } a.go(name, blend);
    // eyes, ears, head
    this.lookT -= dt; if (this.lookT <= 0 || (run.mark && this.tgt !== run.mark)) { this.tgt = this.gaze(p, run); this.lookT = run.mark ? 0.3 : 0.7 + Math.random() * 1.8; } const g = this.tgt; if (g && !g.gone && m !== 'climb') { const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz), y = wrap(Math.atan2(dx, dz) - p.h), k = v > 3 ? 0.35 : 1; a.look.tx = Math.abs(y) > 2 ? 0 : cl(y, -1.05, 1.05) * k; a.look.ty = cl(Math.atan2((g.y ?? p.y) - p.y - 0.12, Math.max(d, 0.3)), -0.55, 0.65) * k; } else { a.look.tx = turn * 0.4; a.look.ty = 0; }
    a.pup = hunt || chased ? 0.95 : run.night ? 0.8 : cl(0.5 - sun * 0.22) + wide * 0.1; a.puff = chased || act?.k === 'arch' ? 1 : 0; this.bl -= dt; if (this.bl < 0) { this.bl = 5 + Math.random() * 7; if (resting) this.sq = 1.1; } this.sq = Math.max(0, this.sq - dt); a.squint = this.sq > 0 ? Math.sin(cl(this.sq / 1.1) * Math.PI) : run.sleepy && v < 0.3 ? 0.45 : 0;
    this.purr += ((resting && !run.over ? 1 : 0) - this.purr) * Math.min(1, dt * (resting ? 0.8 : 5)); this.tilt += (this.tt - this.tilt) * Math.min(1, dt * (m === 'climb' ? 16 : 11)); const ph = a.a.ph; a.update(dt, { v, turn, vy: undefined, cad }); if (m === 'ground' && v > 0.3) { const f = v > 3 ? 2 : 4, q = Math.floor(a.a.ph * f), o = Math.floor(ph * f); if (q !== o) this.onStep?.(v); }
    // fur lags behind the body
    const k = Math.min(1, dt * 5); this.lx += (Math.sin(p.h) * v - this.lx) * k; this.lz += (Math.cos(p.h) * v - this.lz) * k; this.c.u.uSway.value.set(cl(-this.lx * 0.0011, -0.01, 0.01), cl(-(p.vy || 0) * 0.0012, -0.006, 0.006) * (m === 'air' || m === 'leap' ? 1 : 0), cl(-this.lz * 0.0011, -0.01, 0.01)); stand(this.c.o, p, this.tilt, 0.1); this.c.sync();
  }
}
/** A kitten: copies what the big cat just did, a little clumsily. */
export class Kitten {
  constructor(data, coat, layers) { this.c = new Critter(data, coat, layers); this.a = new Animator(this.c, 1); this.tilt = 0; this.w = Math.random() * 3; this.n = 'sit'; this.id = null; }
  follow(dt, k, lead) {
    const a = this.a; let n = 'move', cad, b = 0.12; if (k.mode === 'climb') { n = 'climb'; cad = k.v > 0.2 ? 3.4 : 0; } else if (k.mode === 'leap' || k.mode === 'air' || k.mode === 'ready') { n = k.v > 0.1 ? 'air' : 'sit'; a.a.vy = cl(k.vy, -4, 4); } else if (k.v < 0.15) { this.w -= dt; if (this.w < 0) { const r = Math.random(); this.n = r < 0.4 ? 'sit' : r < 0.55 ? 'groom' : r < 0.7 ? 'swat' : r < 0.85 ? 'idle' : 'crouch'; this.w = this.n === 'swat' ? 0.36 : 1.5 + r * 3; } n = this.n; b = 0.25; } else this.w = 0.4;
    a.go(n, b); this.tilt += ((n === 'climb' ? -up : k.pitch || 0) - this.tilt) * Math.min(1, dt * 14); const y = wrap(Math.atan2(lead.x - k.x, lead.z - k.z) - k.h); a.look.tx = Math.abs(y) < 1.9 ? cl(y, -0.9, 0.9) : 0; a.look.ty = 0.2; a.pup = 0.75; a.update(dt, { v: Math.min(k.v * 1.15, 5.2), turn: 0, cad: cad ?? (k.v > 0.2 ? cadence(k.v) * 1.35 : undefined) }); stand(this.c.o, k, this.tilt, 0.07); this.c.sync();
  }
  wait(dt, e, p) { const a = this.a; const y = wrap(Math.atan2(p.x - e.x, p.z - e.z) - e.h); if (Math.abs(y) > 1) e.h += y * Math.min(1, dt * 2); if (e.mew > 3.3 && e.mew < 7.6 && this.mw !== Math.floor(e.t)) { this.mw = Math.floor(e.t); if (a.name !== 'mew') a.go('mew', 0.15, true); } if (a.name === 'mew' ? a.t > 0.7 : true) a.go('sit', 0.2); a.look.tx = cl(y, -0.9, 0.9); a.look.ty = 0.2; a.pup = 0.9; a.update(dt, { v: 0 }); stand(this.c.o, e, cl(e.pitch || 0, -0.8, 0.8), 0); this.c.sync(); }
}
export class Dog {
  constructor(data, layers) { this.c = new Critter(data, 'dog', layers); this.a = new Animator(this.c, 0.5); }
  update(dt, e, p) { const a = this.a, y = wrap(Math.atan2(p.x - e.x, p.z - e.z) - e.h); a.go(e.st === 'sleep' ? 'sleep' : e.v > 0.15 ? 'move' : e.st === 'chase' ? 'idle' : 'sit', 0.25); a.look.tx = e.st === 'sleep' ? 0 : cl(y, -0.9, 0.9); a.look.ty = e.st === 'chase' && p.y > e.y + 0.8 ? 0.6 : 0; a.pup = 0.7; a.update(dt, { v: Math.min(e.v, 5), turn: 0, cad: e.v > 0.15 ? cadence(e.v) * 0.85 : undefined }); stand(this.c.o, e, cl(e.pitch || 0, -0.8, 0.8), 0); this.c.sync(); }
}
