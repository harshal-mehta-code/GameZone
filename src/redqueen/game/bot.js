// Finds shots by lining them up like a player would, then trying each one on a copy of the board.
import { BASE_X, BASE_Y, STRIKER_R, isStriker } from './table.js';
/** Lines a striker up behind coins so they head for pockets, straight or off one cushion. */
export function lines(t, side, want, n = 40, rnd = Math.random) {
  const out = [], y0 = BASE_Y * side, xs = [-0.58, -0.4, -0.2, 0, 0.2, 0.4, 0.58].map((x) => t.baseline(x, side, t.bodies.find(isStriker)));
  for (const c of t.coins()) { if (!want(c)) continue; for (let i = 0; i < 4; i++) { if (t.o.locked?.[i]) continue; const [px, py] = t.pockets[i], d = Math.hypot(px - c.x, py - c.y), ux = (px - c.x) / d, uy = (py - c.y) / d, R = c.r + STRIKER_R, gx = c.x - ux * R, gy = c.y - uy * R; if (Math.abs(gx) > 1 - STRIKER_R || Math.abs(gy) > 1 - STRIKER_R) continue; for (const x of xs) { const ax = gx - x, ay = gy - y0, ad = Math.hypot(ax, ay), cut = (ax * ux + ay * uy) / ad; if (cut > 0.25) out.push({ x, a: Math.atan2(ay, ax), p: Math.min(1, 0.3 + 0.16 * (ad + d / cut)), w: cut * 2 - d * 0.5 - ad * 0.2 + rnd() * 0.5 }); for (const wall of [-1, 1]) { const L = 1 - STRIKER_R, mx = 2 * L * wall - gx, bx = mx - x, by = gy - y0, bd = Math.hypot(bx, by), c2 = (-bx * ux + by * uy) / bd; if (c2 > 0.4) out.push({ x, a: Math.atan2(by, bx), p: Math.min(1, 0.45 + 0.17 * (bd + d)), w: c2 - d * 0.5 - bd * 0.3 + rnd() * 0.5 }); } } } }
  out.sort((a, b) => b.w - a.w); const list = out.slice(0, n); while (list.length < Math.min(8, n)) list.push({ x: rnd() * 1.2 - 0.6, a: (-side * Math.PI) / 2 + (rnd() - 0.5) * 1.6, p: 0.6 + rnd() * 0.4, w: 0 }); return list;
}
/** Plays one shot on a copy and reports what fell. */
export function attempt(t, s, side) { const c = t.copy(), k = c.bodies.find(isStriker); k.x = c.baseline(s.x, side, k); k.y = BASE_Y * side; c.shoot(k, s.a, s.p); const potted = []; let foul = false; c.settle((q) => { for (const e of q.events) if (e.t === 'pot') { if (e.b.kind === 'striker') foul = true; else potted.push(e); } q.events.length = 0; }, 8); return { potted, foul, t: c }; }
/** Picks for real carrom. level 0 easy, 1 steady, 2 sharp. A generator, so the work can be spread over frames. */
export function* think(g, level, rnd = Math.random) {
  const me = g.turn, side = g.side[me], mine = g.colors[me], last = g.left(me) === 1 && g.queen === null, wantQ = g.queen === null && g.held === null && g.pots[me] > 0;
  const list = lines(g.t, side, (c) => c.kind === mine || (wantQ && c.kind === 'queen'), [9, 26, 60][level], rnd); let best = null, bs = -1e9;
  for (const s of list) { const r = attempt(g.t, s, side); let v = rnd() * 0.4; let own = 0, q = false; for (const e of r.potted) { if (e.b.kind === mine) { own++; v += 3; } else if (e.b.kind === 'queen') q = true; else v -= 2.5; } if (q) v += g.pots[me] > 0 && wantQ ? (own ? 9 : 3.5) : -0.5; if (r.foul) v -= 5; if (last && own && !q) v -= 6; for (const c of r.t.coins()) { const d = Math.min(...r.t.pockets.map(([x, y]) => Math.hypot(x - c.x, y - c.y))); v += (c.kind === mine ? 0.25 : c.kind === 'queen' ? 0 : -0.25) * Math.max(0, 1 - d); } if (v > bs) { bs = v; best = s; } yield; }
  const e = [0.052, 0.018, 0.005][level], n = () => (rnd() + rnd() + rnd() - 1.5) * 1.15; return { x: best.x, a: best.a + n() * e, p: Math.max(0.2, Math.min(1, best.p * (1 + n() * e * 2))) };
}
export { BASE_X };
