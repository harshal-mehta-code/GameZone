// Trick shots: every coin has to fall in one flick. The boards were found and checked by tools/tricks.mjs.
import { Table, BASE_Y } from './table.js';
export function trickTable(d) { const t = new Table({ ...(d.o || {}) }); for (const [k, x, y] of d.c) t.add(k, x, y); const s = t.add('striker', d.x, BASE_Y); return { t, s }; }
export class Trick {
  constructor(d) { this.d = d; this.out = []; this.lit = -1; this.touches = 0; this.tries = 0; this.reset(); }
  reset() { const { t, s } = trickTable(this.d); this.t = t; this.striker = s; this.state = 'aim'; }
  place() { return this.striker.x; }
  tap() { return false; }
  shoot(a, p) { if (this.state !== 'aim') return; this.t.fresh(); this.tries++; this.n = 0; this.foul = false; this.state = 'roll'; this.t.shoot(this.striker, a, p); this.out.push({ t: 'shoot', power: p }); }
  advance(steps) { const t = this.t; for (let i = 0; i < steps && this.state === 'roll'; i++) { t.step(); for (const e of t.events) { this.out.push(e); if (e.t === 'pot') { if (e.b === this.striker) this.foul = e.foul = true; else e.n = ++this.n; } } t.events = []; if (!t.moving || t.t > 13) { this.left = t.coins().length; this.state = !this.left && !this.foul ? 'won' : 'missed'; this.out.push({ t: this.state }); } } }
}
/** Whether a flick clears the board. */
export function clears(d, a, p) { const g = new Trick(d); g.shoot(a, p); while (g.state === 'roll') { g.advance(40); if (g.foul) return false; g.out.length = 0; } return g.state === 'won'; }
