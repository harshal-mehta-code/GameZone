import { SKIFFS } from './skiff.js'; import { RACES, MARKS } from './run.js';
const KEY = 'gamezone.sunchaser.v1', fresh = () => ({ v: 1, best: 0, far: 0, runs: 0, races: {}, tries: {}, seen: {}, skiff: 'dart', daily: { day: '', score: 0, streak: 0 }, set: { music: true, sfx: true, gfx: 'auto', flip: false } }), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
let mem = null; const store = () => { try { return globalThis.localStorage; } catch { return null; } };
export function load(raw) {
  let d = null; try { d = JSON.parse(raw ?? store()?.getItem(KEY) ?? 'null'); } catch { d = null; } const f = fresh(); d = obj(d); if (d.v !== 1) return (mem = f);
  const D = obj(d.daily), pick = (o, max) => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => RACES.some((r) => r.id === k) && Number.isFinite(v)).map(([k, v]) => [k, Math.min(max, Math.max(0, v))]));
  mem = { ...f, best: num(d.best), far: num(d.far), runs: num(d.runs), races: pick(d.races, 3), tries: pick(d.tries, 1e6), seen: obj(d.seen), skiff: d.skiff, daily: { day: typeof D.day === 'string' ? D.day : '', score: num(D.score), streak: num(D.streak) }, set: { ...f.set, ...obj(d.set) } }; if (!['auto', 'smooth', 'best'].includes(mem.set.gfx)) mem.set.gfx = 'auto'; if (!owned(mem).some((k) => k.id === mem.skiff)) mem.skiff = 'dart'; return mem;
}
export function save() { try { store()?.setItem(KEY, JSON.stringify(mem)); } catch { /* private mode or full: keep playing in memory */ } }
/** Suns: up to three for each race, and one for each distance reached in a chase. */
export const suns = (s) => Object.values(s.races).reduce((a, b) => a + b, 0) + MARKS.filter((k) => s.far >= k * 1000).length; export const owned = (s) => SKIFFS.filter((k) => k.need <= suns(s));
/** A race opens once you have a sun in the one before, or have tried it three times. The first of each land opens with the land before it started. */
export const opened = (s, i) => i === 0 || !!s.races[RACES[i].id] || !!s.races[RACES[i - 1].id] || (s.tries[RACES[i - 1].id] || 0) >= 3;
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function daily(s, score, day = today()) { const D = s.daily, y = new Date(day + 'T12:00'); y.setDate(y.getDate() - 1); if (D.day !== day) { D.streak = D.day === today(y) ? D.streak + 1 : 1; D.day = day; D.score = 0; } D.score = Math.max(D.score, score); }
