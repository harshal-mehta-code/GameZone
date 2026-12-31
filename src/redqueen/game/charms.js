// Charms change the rules for the rest of a run. Rarity: 0 common, 1 rare, 2 royal.
export const CHARMS = [
  { id: 'powder', n: 'Fine powder', d: 'Everything slides further', r: 0, max: 3 },
  { id: 'sight', n: 'Long sight', d: 'Your aim line shows one more bounce', r: 0, max: 2 },
  { id: 'mouths', n: 'Wide mouths', d: 'Pockets are 10% bigger', r: 0, max: 3 },
  { id: 'heavy', n: 'Heavy striker', d: 'Your striker hits 25% heavier', r: 0, max: 3 },
  { id: 'flick', n: 'One more flick', d: 'An extra flick on every board', r: 1, max: 3 },
  { id: 'ivory', n: 'Ivory trade', d: 'White coins are worth 15 more', r: 0, max: 5 },
  { id: 'ebony', n: 'Ebony trade', d: 'Black coins are worth 10 more', r: 0, max: 5 },
  { id: 'bank', n: 'Bank note', d: 'Each cushion a coin touches adds 1 more to its multiplier', r: 0, max: 3 },
  { id: 'open', n: 'Strong opening', d: 'The first flick of every board scores double', r: 0, max: 2 },
  { id: 'last', n: 'Last breath', d: 'Your last flick scores triple', r: 0, max: 2 },
  { id: 'silk', n: 'Sprung cushions', d: 'Cushions bounce much harder', r: 0, max: 1 },
  { id: 'lamp', n: 'Lamp oil', d: 'The glowing pocket pays 1 more times over', r: 0, max: 4 },
  { id: 'touch', n: 'Second touch', d: 'Use your power one more time per flick', r: 1, max: 2 },
  { id: 'force', n: 'Bigger power', d: 'Your power is 30% stronger', r: 0, max: 3 },
  { id: 'refund', n: 'Good form', d: 'Pocket 3 coins in one flick and get the flick back', r: 1, max: 1 },
  { id: 'net', n: 'Safety net', d: 'The first time your striker falls in on each board is forgiven', r: 1, max: 1 },
  { id: 'fuse', n: 'Spare fuse', d: 'Two coins on every board turn into embers', r: 0, max: 3 },
  { id: 'gild', n: 'Gold leaf', d: 'One coin on every board turns to gold', r: 1, max: 3 },
  { id: 'drain', n: 'Slope', d: 'Pockets gently pull moving coins in', r: 1, max: 2 },
  { id: 'twin', n: 'Twin striker', d: 'A second striker breaks off at the first hit of every flick', r: 2, max: 1 },
  { id: 'clack', n: 'Clatter', d: 'Every time two coins knock together you score 4', r: 0, max: 4 },
  { id: 'echo', n: 'Follow me', d: 'When a coin falls, the nearest coin rolls towards that pocket', r: 1, max: 2 },
  { id: 'streak', n: 'Hot hand', d: 'Each flick in a row that pockets a coin adds 1 to your multiplier, up to 4', r: 1, max: 1 },
  { id: 'hole', n: 'Fifth pocket', d: 'A pocket opens in the middle of the board', r: 2, max: 1 },
  { id: 'crown', n: 'Small crown', d: 'Everything you score is worth 25% more', r: 2, max: 3 },
  { id: 'glazier', n: 'Glazier', d: 'Two coins on every board turn to glass', r: 0, max: 2 },
];
export const CHARM = Object.fromEntries(CHARMS.map((c) => [c.id, c]));
/** Deals n different charms the player can still take. Better odds of rare ones when luck is higher. */
export function deal(r, have, n, luck = 0) {
  const out = []; let pool = CHARMS.filter((c) => (have[c.id] || 0) < c.max);
  while (out.length < n && pool.length) { const w = pool.map((c) => [6, 2 + luck * 2, 0.7 + luck * 1.6][c.r]); let t = r() * w.reduce((a, b) => a + b, 0), i = 0; while (i < pool.length - 1 && (t -= w[i]) > 0) i++; out.push(pool[i].id); pool.splice(i, 1); }
  return out;
}
/** The second touch: what a tap does while the striker is rolling. need: queens taken before it unlocks. */
export const POWERS = [
  { id: 'thump', n: 'Thump', d: 'Tap to stop dead and knock away everything close by', need: 0 },
  { id: 'dash', n: 'Hunter', d: 'Tap to turn and rush at the nearest coin', need: 1 },
  { id: 'recall', n: 'Boomerang', d: 'Tap to come straight back the way you came', need: 3 },
  { id: 'split', n: 'Trident', d: 'Tap to split into three strikers', need: 6 },
  { id: 'pull', n: 'Whirlpool', d: 'Tap to stop dead and drag nearby coins in', need: 10 },
];
export function usePower(t, s, id, k = 1) {
  const ev = { t: 'power', id, x: s.x, y: s.y };
  if (id === 'thump') { t.blast(s.x, s.y, 0.42 * Math.sqrt(k), 3.1 * k, s); s.vx = s.vy = 0; ev.r = 0.42 * Math.sqrt(k); }
  else if (id === 'pull') { t.blast(s.x, s.y, 0.72 * Math.sqrt(k), -2.0 * k, s); s.vx = s.vy = 0; ev.r = 0.72 * Math.sqrt(k); }
  else if (id === 'recall') { const v = Math.hypot(s.vx, s.vy) || 1, n = Math.max(2.6, v * 1.1) * k; s.vx = (-s.vx / v) * n; s.vy = (-s.vy / v) * n; }
  else if (id === 'split') { const v = Math.max(2.4, Math.hypot(s.vx, s.vy)) * (0.9 + 0.1 * k), a = Math.atan2(s.vy, s.vx); for (const q of [-0.4, 0.4]) t.add('clone', s.x, s.y, { vx: Math.cos(a + q) * v, vy: Math.sin(a + q) * v }); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; }
  else if (id === 'dash') { let b = null, bd = 9; for (const c of t.coins()) if (c.kind !== 'ghost' && !c.proud) { const d = Math.hypot(c.x - s.x, c.y - s.y); if (d < bd) { bd = d; b = c; } } const v = Math.max(3.3, Math.hypot(s.vx, s.vy)) * k, a = b ? Math.atan2(b.y - s.y, b.x - s.x) : Math.atan2(s.vy, s.vx); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; }
  t.events.push(ev);
}
