// Real carrom for two: nine white, nine black and a queen who must be covered.
import { Table, KINDS, BASE_Y, COIN_R, isStriker } from './table.js'; import { LAYOUTS } from './boards.js';
export const COLOR = ['white', 'black'];
export class Classic {
  constructor(o = {}) { this.first = o.first ?? 0; this.side = [1, -1]; this.turn = this.first; this.colors = this.first === 0 ? ['white', 'black'] : ['black', 'white']; this.out = []; this.state = 'aim'; this.queen = null; this.held = null; this.due = [0, 0]; this.pots = [0, 0]; this.shots = 0; this.touches = 0; this.lit = -1; this.winner = null; this.x = [0, 0];
    const t = (this.t = new Table()), P = LAYOUTS.rosette(19), tone = ['queen', 'white', 'black', 'white', 'black', 'white', 'black', 'white', 'white', 'black', 'white', 'black', 'black', 'white', 'black', 'white', 'white', 'black', 'black']; let w = 0, b = 0; P.forEach(([x, y], i) => { let k = tone[i]; if (k === 'white' && w >= 9) k = 'black'; if (k === 'black' && b >= 9) k = 'white'; if (k === 'white') w++; if (k === 'black') b++; t.add(k, x, y); }); this.striker = t.add('striker', 0, BASE_Y); this.place(0); }
  static from(d) { const g = new Classic(); Object.assign(g, d.g); g.t.bodies = []; for (const [k, x, y] of d.coins) g.t.add(k, x, y); g.striker = g.t.add('striker', 0, BASE_Y); g.place(0); return g; }
  save() { const { first, turn, colors, queen, held, due, pots, shots, x } = this; return { g: { first, turn, colors, queen, held, due, pots, shots, x }, coins: this.t.coins().map((b) => [b.kind, +b.x.toFixed(4), +b.y.toFixed(4)]) }; }
  left(p) { return this.t.coins().filter((b) => b.kind === this.colors[p]).length; }
  place(x) { const s = this.striker; if (!this.t.bodies.includes(s)) this.t.bodies.push(s); s.alive = true; s.vx = s.vy = 0; s.y = BASE_Y * this.side[this.turn]; s.x = 9; s.x = this.t.baseline(x, this.side[this.turn], s); this.x[this.turn] = s.x; return s.x; }
  shoot(angle, power) { if (this.state !== 'aim') return; this.t.fresh(); this.shots++; this.state = 'roll'; this.got = [0, 0]; this.gotQueen = false; this.foul = false; this.t.shoot(this.striker, angle, power); this.out.push({ t: 'shoot', power }); }
  tap() { return false; }
  advance(steps) { const t = this.t; for (let i = 0; i < steps && this.state === 'roll'; i++) { t.step(); if (t.events.length) { for (const e of t.events) { this.out.push(e); if (e.t !== 'pot') continue; if (isStriker(e.b)) { this.foul = e.foul = true; } else if (e.b.kind === 'queen') { this.gotQueen = true; e.queen = true; } else { const p = this.colors.indexOf(e.b.kind); this.got[p]++; e.owner = p; e.mine = p === this.turn; } } t.events = []; } if (!t.moving || t.t > 13) { this.rest(); break; } } }
  back(kind) { const [x, y] = this.t.spot(0, 0); this.out.push({ t: 'back', b: this.t.add(kind, x, y, { born: true }) }); }
  rest() {
    const t = this.t, me = this.turn, op = 1 - me, o = this.out; for (const b of t.bodies) b.vx = b.vy = 0; t.bodies = t.bodies.filter((b) => b.alive); this.pots[0] += this.got[0]; this.pots[1] += this.got[1]; let again = this.got[me] > 0 && !this.foul, note = '';
    const giveBack = (p, k) => { for (let i = 0; i < k; i++) if (this.pots[p] > 0) { this.pots[p]--; this.back(this.colors[p]); } else this.due[p]++; };
    while (this.due[me] > 0 && this.pots[me] > 0 && this.got[me] > 0) { this.due[me]--; this.pots[me]--; this.back(this.colors[me]); }
    if (this.foul) { giveBack(me, 1); note = 'foul'; if (this.gotQueen) { this.back('queen'); this.gotQueen = false; } if (this.held === me) { this.back('queen'); this.held = null; } }
    if (this.gotQueen) { if (this.pots[me] < 1) { this.back('queen'); note = 'early'; } else if (this.got[me] > 0) { this.queen = me; note = 'covered'; again = true; } else { this.held = me; again = true; note = 'cover'; } } else if (this.held === me && !this.foul) { this.held = null; if (this.got[me] > 0) { this.queen = me; note = 'covered'; } else { this.back('queen'); note = 'lostqueen'; } }
    // nobody can finish while the queen is still on the board
    for (const p of [me, op]) if (this.left(p) === 0 && this.queen === null && this.held === null) { if (this.pots[p] > 0) { this.pots[p]--; this.back(this.colors[p]); note = 'queenfirst'; if (p === me) again = false; } }
    const done = [me, op].find((p) => this.left(p) === 0 && this.due[p] === 0 && this.queen !== null); if (done !== undefined) { this.winner = done; this.state = 'done'; this.points = this.left(1 - done) + (this.queen === done ? 3 : 0); o.push({ t: 'win', p: done }); return; }
    if (!again) this.turn = op; this.state = 'aim'; this.place(this.x[this.turn]); o.push({ t: 'aim', turn: this.turn, again, note, by: me });
  }
}
export { KINDS, COIN_R };
