// The voyage: six seas of four little planets, and the recipes for endless nights and the daily planet.
import { rng } from './vec.js';
export const SEAS = [
  { id: 'calm', name: 'The Calm', line: 'You are the moon. Hold a finger on the sea and it rises to meet you.', look: 'calm' },
  { id: 'coral', name: 'Coral Rings', line: 'Some harbours hide behind sandbars. Lift the sea and sail right over.', look: 'coral' },
  { id: 'ember', name: 'Ember Isles', line: 'These hills like to burn. You have a whole ocean to put them out with.', look: 'ember' },
  { id: 'sand', name: 'Long Sands', line: 'When the sea climbs towards you, it drains in a ring further out. People are waiting to cross.', look: 'sand' },
  { id: 'deep', name: 'The Deep', line: 'Something swims here. Carry it over a beach, then let go.', look: 'deep' },
  { id: 'frost', name: 'Last Light', line: 'The far north. Everything you have learned, all at once.', look: 'frost' },
];
const L = (sea, name, tip, planet, game, par) => ({ sea, name, tip, planet, game, par });
export const LEVELS = [
  L(0, 'First Tide', 'Hold just ahead of the boat. It follows you. Bring it to the lighthouse.', { seed: 3, isles: 1, spread: 0.45 }, { boats: 2, at: 1, near: 0.4, far: 0.62, life: 90 }, 25),
  L(0, 'Little Fleet', 'Boats close together all follow you. Bring them in together for more.', { seed: 8, isles: 2, spread: 0.7 }, { boats: 5, at: 3, every: 3, life: 80 }, 45),
  L(0, 'Two Lights', 'Each boat wants the lighthouse of its own colour.', { seed: 12, isles: 3, spread: 0.85, ports: 2, pearls: 1 }, { boats: 6, at: 2, every: 7, life: 75 }, 45),
  L(0, 'Wet Feet', 'Mind the village. Hold the sea over it too long and a house floats away.', { seed: 21, isles: 2, spread: 0.7, ports: 1, villages: 2, pearls: 1 }, { boats: 7, at: 2, every: 7, life: 70 }, 60),
  L(1, 'Over the Bar', 'Sand in the way? Hold right on top of it and the boat floats across.', { seed: 31, isles: 1, spread: 0.5, walls: 1 }, { boats: 4, at: 1, life: 80 }, 40),
  L(1, 'Pearl Beds', 'Pearls glow on shallow sand. Pull the sea away from one to pick it up.', { seed: 33, isles: 2, spread: 0.8, pearls: 4, ports: 1, walls: 1 }, { boats: 5, at: 2, every: 6, life: 75 }, 50),
  L(1, 'Noon', 'Your eclipse is full. Hold the moon on the bright circle under the sun and time slows down.', { seed: 37, isles: 3, spread: 0.85, ports: 2, pearls: 2 }, { boats: 8, at: 3, every: 5, life: 48, charge: 1 }, 65),
  L(1, 'Ring Harbour', '', { seed: 41, isles: 3, spread: 0.9, ports: 2, walls: 2, villages: 1, pearls: 2 }, { boats: 8, at: 2, every: 7, life: 75 }, 65),
  L(2, 'Spark', 'Fire on the hill. Hold right over it until the sea climbs up.', { seed: 51, isles: 2, spread: 0.65, fires: 1 }, { boats: 4, at: 1, life: 75 }, 40),
  L(2, 'Hot Coast', '', { seed: 53, isles: 3, spread: 0.85, fires: 3, ports: 1, pearls: 1 }, { boats: 6, at: 2, every: 8, life: 70 }, 80),
  L(2, 'Careful Now', 'Fire next to a village. A short, sharp wave is enough.', { seed: 58, isles: 2, spread: 0.75, fires: 2, villages: 2, ports: 1 }, { boats: 7, at: 2, every: 8, life: 70 }, 65),
  L(2, 'Furnace', '', { seed: 62, isles: 4, spread: 1, fires: 4, villages: 1, ports: 2, walls: 1, pearls: 2 }, { boats: 8, at: 2, every: 8, life: 70, burn: 42 }, 115),
  L(3, 'The Crossing', 'Hold about a third of the planet away from the sandbar. The dark ring shows where the sea drains.', { seed: 71, isles: 1, spread: 0.55, paths: 1 }, { boats: 2, at: 1, life: 100 }, 40),
  L(3, 'Low Road', '', { seed: 74, isles: 2, spread: 0.8, paths: 1, ports: 1, pearls: 2 }, { boats: 6, at: 2, every: 8, life: 75 }, 60),
  L(3, 'Two Roads', '', { seed: 77, isles: 2, spread: 1, paths: 2, ports: 1, villages: 1 }, { boats: 6, at: 2, every: 9, life: 75 }, 80),
  L(3, 'Salt Market', '', { seed: 83, isles: 3, spread: 1.05, paths: 1, ports: 2, fires: 2, walls: 1, pearls: 2 }, { boats: 8, at: 2, every: 8, life: 72 }, 75),
  L(4, 'Something Below', 'A sea monster hunts your boats. Drag it over a beach and let go to strand it.', { seed: 91, isles: 2, spread: 0.7, ports: 1 }, { boats: 6, at: 1, life: 80, monsters: 1 }, 50),
  L(4, 'Night Shift', '', { seed: 94, isles: 3, spread: 0.9, ports: 2, pearls: 3 }, { boats: 8, at: 2, every: 7, life: 70, monsters: 2 }, 65),
  L(4, 'Black Reef', '', { seed: 97, isles: 3, spread: 0.95, ports: 2, walls: 1, villages: 1, pearls: 2 }, { boats: 9, at: 2, every: 7, life: 72, monsters: 2 }, 75),
  L(4, 'Leviathan', '', { seed: 101, isles: 4, spread: 1.05, ports: 3, fires: 1, pearls: 3 }, { boats: 11, at: 3, every: 6, life: 72, monsters: 3, fierce: 1 }, 85),
  L(5, 'Thin Ice', '', { seed: 111, isles: 3, spread: 0.95, ports: 2, villages: 2, walls: 1, pearls: 2 }, { boats: 10, at: 3, every: 6, life: 66 }, 85),
  L(5, 'Cold Fire', '', { seed: 114, isles: 4, spread: 1.05, ports: 2, fires: 3, paths: 1, pearls: 2 }, { boats: 9, at: 2, every: 7, life: 68 }, 130),
  L(5, 'White Night', '', { seed: 118, isles: 4, spread: 1.05, ports: 3, villages: 2, pearls: 3 }, { boats: 12, at: 3, every: 5, life: 66, monsters: 2 }, 105),
  L(5, 'Last Light', 'One more, and the whole sea is home.', { seed: 123, isles: 4, spread: 1.1, ports: 3, villages: 1, fires: 2, paths: 1, walls: 1, pearls: 3 }, { boats: 14, at: 3, every: 6, life: 72, monsters: 2, fierce: 1 }, 125),
];
const LOOKS = SEAS.map((s) => s.look);
/** Night n of an endless run, from 0. Each one is a new planet and a little less forgiving. */
export function night(n, seed) {
  const r = rng(seed * 31 + n * 977), h = Math.min(1, n / 10), pick = (from, p) => (n >= from && r() < p ? 1 : 0);
  return { planet: { seed: r.int(1e6) + 1, isles: Math.min(4, 2 + (n > 0) + (n > 4)), spread: 0.75 + 0.3 * h, ports: n < 1 ? 1 : n < 5 ? 2 : 3, villages: pick(1, 0.7) + pick(5, 0.6), fires: pick(1, 0.6) + pick(4, 0.6) + pick(7, 0.5), walls: pick(2, 0.5) + pick(6, 0.4), paths: pick(2, 0.4), pearls: 2 + pick(2, 0.5) }, game: { boats: Math.min(10, 4 + Math.floor(n * 0.7)), at: n < 1 ? 2 : 3, every: 7.5 - 3 * h, life: 70 - 24 * h, burn: 38 - 10 * h, monsters: pick(2, 0.65) + pick(5, 0.6) + pick(9, 0.6), fierce: 3 * h }, look: LOOKS[(n + r.int(2)) % 6] };
}
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function daily(key) { const seed = [...key].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7), r = rng(seed); return { planet: { seed: (seed % 1e6) + 1, isles: 3, spread: 0.95, ports: 2, villages: r.int(3), fires: r.int(3), walls: r.int(2), paths: r.int(2), pearls: 3 }, game: { boats: 8, at: 3, every: 5.5, life: 62, monsters: r.int(3), hearts: 3 }, look: LOOKS[r.int(6)] }; }
