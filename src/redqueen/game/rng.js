/** Small seeded random numbers, so a daily table or a saved run always comes out the same. */
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.int = (n) => Math.floor(f() * n);
  f.pick = (list) => list[f.int(list.length)];
  f.shuffle = (list) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = f.int(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  return f;
}
export function hash(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
