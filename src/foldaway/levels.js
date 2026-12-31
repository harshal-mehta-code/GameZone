// Which stored puzzles make up the story, the endless book and the daily pages.
import PAGES from './pages.json' with { type: 'json' }; import { unpack, spin } from './fold.js'; import { rng } from './art.js';
export { PAGES };
/** [group, how many] in playing order. Taken from the front of each group; the endless book uses the rest. */
export const CHAPTERS = [
  { id: 'meadow', name: 'Meadow', line: 'Fold the paper until its edges meet. Then she can walk across.', plan: [['a1', 3], ['a2', 4], ['a3', 3]] },
  { id: 'amber', name: 'Amber Wood', line: 'Folds can be undone, and one flap can do two jobs.', plan: [['a3', 3], ['a4', 4], ['b5', 3]] },
  { id: 'snow', name: 'Snowfold', line: 'Sometimes she has to ride along on the flap.', plan: [['a4', 2], ['b5', 3], ['b6', 5]] },
  { id: 'heather', name: 'The Far Side', line: 'It is night on the other side of the page. Look underneath.', plan: [['c2', 3], ['c4', 4], ['c6', 3]] },
  { id: 'desert', name: 'Red Thread', line: 'Creases sewn with the same thread fold together.', plan: [['d2', 3], ['d4', 4], ['d6', 3]] },
  { id: 'lagoon', name: 'Paper Lagoon', line: 'Everything you know, all at once.', plan: [['b7', 2], ['c6', 2], ['d6', 2], ['c8', 2], ['d8', 1], ['b9', 1]] },
];
export const LEN = 10, TOTAL = CHAPTERS.length * LEN; const used = {};
for (const c of CHAPTERS) { c.pages = c.plan.flatMap(([g, n]) => { const s = used[g] || 0; used[g] = s + n; return PAGES[g].slice(s, s + n); }); }
// The very first page is drawn by hand: one flap stands up, and laying it flat makes the way round.
CHAPTERS[0].pages[0] = '000o110o221i/1400/04/1';
export const story = (c, i) => ({ ...unpack(CHAPTERS[c].pages[i]), theme: CHAPTERS[c].id, seed: c * 10 + i + 1 });
export const openTo = (s) => { for (let c = 0; c < CHAPTERS.length; c++) for (let i = 0; i < LEN; i++) if (!s.stars[c + '.' + i]) return { c, i }; return null; };
/** A chapter opens once seven pages of the one before it are done. */
export const chapterOpen = (s, c) => c === 0 || CHAPTERS[c - 1].pages.filter((_, i) => s.stars[c - 1 + '.' + i]).length >= 7;
const RAMP = [['a1'], ['a2'], ['a2', 'c2'], ['a3', 'd2'], ['a3', 'c2', 'd2'], ['a4', 'c4', 'd4'], ['a4', 'c4', 'd4'], ['b5', 'c4', 'd4'], ['b5', 'c6', 'd6'], ['b6', 'c6', 'd6'], ['b7', 'c6', 'd6'], ['b7', 'c8', 'd8', 'b9']];
/** Page n of a random book. The same generator gives the same book. */
export function endless(r, n) { const gs = RAMP[Math.min(RAMP.length - 1, Math.floor(n * 0.8))].filter((g) => PAGES[g].length), g = gs[Math.floor(r() * gs.length)], l = PAGES[g], i = Math.floor(r() * l.length), k = Math.floor(r() * 8), t = CHAPTERS[Math.floor(n / 3) % 6].id; return { ...spin(unpack(l[i]), k), theme: t, seed: Math.floor(r() * 900) + 1 }; }
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function daily(day) { let h = 7; for (const c of day) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; const r = rng(h), th = Math.floor(r() * 6); return [['a2', 'a3'], ['a4', 'c4', 'd4'], ['b5', 'c6', 'd6']].map((gs, i) => { const g = gs[Math.floor(r() * gs.length)], l = PAGES[g]; return { ...spin(unpack(l[Math.floor(r() * l.length)]), Math.floor(r() * 8)), theme: CHAPTERS[(th + i) % 6].id, seed: Math.floor(r() * 900) + 1 }; }); }
/** The endless book: a purse of folds that good folding refills. */
export class Book {
  constructor(seed) { this.r = rng(seed); this.n = 0; this.score = 0; this.left = 8; this.streak = 0; }
  next() { const L = endless(this.r, this.n); this.left += L.par; this.L = L; return L; }
  done(folds, hints) { const over = folds - this.L.par, perfect = over <= 0 && !hints; this.streak = perfect ? this.streak + 1 : 0; const bonus = perfect ? Math.min(3, 1 + Math.floor(this.streak / 3)) : 0, pts = Math.round((50 + this.L.par * 25) * (perfect ? 1 + Math.min(1, this.streak * 0.1) : 0.6)); this.left += bonus; this.score += pts; this.n++; return { perfect, bonus, pts }; }
}
