// Lays out the boards of a run: where the coins sit, what stands in the way and how much you need.
import { COIN_R } from './table.js';
const TAU = Math.PI * 2, D = COIN_R * 2.06;
export const LAYOUTS = {
  rosette: (n) => { const p = [[0, 0]]; for (let i = 0; i < 6; i++) p.push([Math.cos((i / 6) * TAU) * D, Math.sin((i / 6) * TAU) * D]); for (let i = 0; i < 12; i++) p.push([Math.cos((i / 12) * TAU + 0.26) * D * 1.98, Math.sin((i / 12) * TAU + 0.26) * D * 1.98]); return p.slice(0, n); },
  ring: (n) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * 0.4, Math.sin((i / n) * TAU) * 0.4]),
  diamond: (n) => { const k = Math.ceil(Math.sqrt(n)), p = []; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) p.push([(i - j) * D * 0.74, (i + j - k + 1) * D * 0.74]); return p.slice(0, n); },
  line: (n) => Array.from({ length: n }, (_, i) => [((i % Math.ceil(n / 2)) - (Math.ceil(n / 2) - 1) / 2) * 0.19, i < n / 2 ? -0.12 : -0.42]),
  corners: (n) => Array.from({ length: n }, (_, i) => { const c = i % 4, k = Math.floor(i / 4), sx = c % 2 ? 1 : -1, sy = c < 2 ? -1 : 1; return [sx * (0.62 - k * 0.12), sy * (0.62 - k * 0.12) - (sy > 0 ? 0.22 : 0)]; }),
  cross: (n) => Array.from({ length: n }, (_, i) => { const a = ((i % 4) / 4) * TAU + 0.785, d = 0.12 + Math.floor(i / 4) * 0.15; return [Math.cos(a) * d, Math.sin(a) * d]; }),
  spiral: (n) => Array.from({ length: n }, (_, i) => { const a = i * 0.72, d = 0.09 + i * 0.038; return [Math.cos(a) * d, Math.sin(a) * d]; }),
  islands: (n) => Array.from({ length: n }, (_, i) => { const g = i % 3, k = Math.floor(i / 3), a = (g / 3) * TAU - 1.57; return [Math.cos(a) * 0.42 + Math.cos(k * 1.9) * (k ? D * 0.62 : 0) * 1.1, Math.sin(a) * 0.42 - 0.05 + Math.sin(k * 1.9) * (k ? D * 0.62 : 0) * 1.1]; }),
};
/** Things that can stand on a board. from: first board they can appear on. */
export const EXTRAS = {
  pins: { from: 3, n: 'Brass pins', d: 'Coins bounce off them, and each bounce counts as a cushion', make: (r) => ({ pins: r() < 0.5 ? [[-0.5, 0, 0.032], [0.5, 0, 0.032], [0, -0.55, 0.032]] : [[-0.45, -0.45, 0.032], [0.45, -0.45, 0.032], [-0.45, 0.32, 0.032], [0.45, 0.32, 0.032]] }) },
  oil: { from: 3, n: 'Spilled oil', d: 'Nothing slows down on it', make: (r) => ({ zones: [[r.range(-0.4, 0.4), r.range(-0.6, -0.2), 0.34, 'oil']] }) },
  bumpers: { from: 5, n: 'Kickers', d: 'They throw back anything that touches them', make: (r) => ({ bumpers: r() < 0.5 ? [[-0.62, -0.3, 0.075], [0.62, -0.3, 0.075]] : [[0, -0.68, 0.075], [-0.6, 0.1, 0.075], [0.6, 0.1, 0.075]] }) },
  warps: { from: 6, n: 'Two doors', d: 'Go in one, come out of the other', make: (r) => ({ warps: [r() < 0.5 ? [-0.66, 0.05, 0.66, -0.55] : [0.66, 0.05, -0.66, -0.55]] }) },
  sand: { from: 6, n: 'Sand', d: 'Coins stop quickly on it, so hit harder', make: (r) => ({ zones: [[r.range(-0.3, 0.3), r.range(-0.7, -0.5), 0.3, 'sand']] }) },
  bar: { from: 7, n: 'Spinning bar', d: 'It turns whenever something is moving', make: (r) => ({ bars: [[0, 0, 0.3, r() < 0.5 ? 5 : -5, r.range(0, 3)]] }) },
  whirl: { from: 9, n: 'Whirlpool', d: 'It bends every shot that passes', make: (r) => ({ zones: [[r.range(-0.25, 0.25), r.range(-0.35, 0), 0.42, 'whirl']] }) },
};
export const SPECIALS = {
  ember: { from: 2, n: 'Ember', d: 'Bursts when it is hit' }, glass: { from: 3, n: 'Glass', d: 'Breaks into two shards worth 15 each' }, gold: { from: 2, n: 'Gold', d: 'Worth 60, but loses 10 every flick' },
  ice: { from: 5, n: 'Ice', d: 'Slides three times as far' }, stone: { from: 6, n: 'Stone', d: 'Heavy and hard to move. Worth 40' }, ghost: { from: 7, n: 'Ghost', d: 'Your striker passes through. Push it with another coin. Worth 50' }, lode: { from: 8, n: 'Lodestone', d: 'Pulls in whatever rolls past. Worth 30' },
};
export const QUEENS = [
  { id: 'red', n: 'The Red Queen', d: 'Pocket her, then pocket any coin to cover her. Same flick or the next one.' },
  { id: 'restless', n: 'The Restless Queen', d: 'She moves to a new place after every flick.' },
  { id: 'guarded', n: 'The Guarded Queen', d: 'Three stones stand around her.' },
  { id: 'proud', n: 'The Proud Queen', d: 'Your striker cannot touch her. Only another coin can.' },
  { id: 'jailer', n: 'The Jailer Queen', d: 'Only one pocket is open at a time, and it changes every flick.' },
  { id: 'twins', n: 'The Twin Queens', d: 'There are two of them. Take and cover both.' },
];
export const THEMES = ['honey', 'jade', 'indigo', 'rose', 'ash', 'midnight'];
export const isQueenBoard = (n) => n % 4 === 0;
export const goal = (n) => { const k = n - Math.floor(n / 4); return Math.round((40 + 17 * (k - 1) + 6.5 * (k - 1) ** 2) / 10) * 10; };
/** Everything about board n of a run. */
export function plan(n, r, have = {}) {
  const queen = isQueenBoard(n) ? QUEENS[(n / 4 - 1) % QUEENS.length] : null, round = Math.floor((n - 1) / 4), theme = THEMES[round % THEMES.length];
  let count = Math.min(15, 8 + Math.floor(n / 2) + r.int(3)), pos = LAYOUTS[n === 1 ? 'rosette' : r.pick(Object.keys(LAYOUTS))](count); if (queen) { count = 10; pos = LAYOUTS[r.pick(['ring', 'corners', 'islands'])](count); }
  let kinds = pos.map((_, i) => (i % 2 ? 'white' : 'black')), extras = {}, seen = [];
  const turn = (kind, k) => { const at = r.shuffle(kinds.map((q, i) => [q, i]).filter(([q]) => q === 'black' || q === 'white').map(([, i]) => i)).slice(0, k); for (const i of at) kinds[i] = kind; };
  const open = Object.keys(SPECIALS).filter((k) => SPECIALS[k].from <= n), brandNew = open.filter((k) => SPECIALS[k].from === n);
  if (!queen && n > 1) { const picks = new Set(brandNew.slice(0, 1)); for (let i = 0, k = n < 6 ? 1 : n < 11 ? 2 : 3; i < k; i++) picks.add(r.pick(open)); for (const k of picks) { turn(k, k === 'gold' || k === 'lode' ? 1 : 2 + (n > 10 ? 1 : 0)); seen.push(k); } }
  turn('ember', 2 * (have.fuse || 0)); turn('gold', have.gild || 0); turn('glass', 2 * (have.glazier || 0));
  const ex = Object.keys(EXTRAS).filter((k) => EXTRAS[k].from <= n); let extra = null;
  if (ex.length && (!queen ? n % 2 === 1 || n > 6 : n > 8)) { const fresh = ex.filter((k) => EXTRAS[k].from === n); extra = fresh.length ? r.pick(fresh) : r.pick(ex); if (have.hole && extra === 'bar') extra = 'pins'; extras = EXTRAS[extra].make(r); }
  return { n, queen, theme, extra, extras, seen, coins: pos.map(([x, y], i) => [kinds[i], x, y - 0.02]), target: queen ? 0 : goal(n), flicks: (queen ? (n === 4 ? 8 : 7) : 5) + (have.flick || 0) };
}
