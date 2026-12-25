import { IDS, CHAPTERS } from './data.js';
const KEY = 'gamezone.shadowcraft.v1', fresh = () => ({ v: 1, stars: {}, seen: {}, found: {}, best: 0, bestN: 0, runs: 0, solved: 0, daily: { day: '', time: 0, streak: 0, last: '' }, set: { music: true, sfx: true, sens: 1, gfx: 'auto', tips: true } });
let mem = null; const store = () => { try { return window.localStorage; } catch { return null; } }, obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
export function load() { let d = null; try { d = JSON.parse(store()?.getItem(KEY) || 'null'); } catch { d = null; } const f = fresh(); d = obj(d); mem = d.v === 1 ? { ...f, ...d, stars: obj(d.stars), seen: obj(d.seen), found: Object.fromEntries(Object.entries(obj(d.found)).filter(([k]) => IDS.includes(k))), set: { ...f.set, ...obj(d.set) }, daily: { ...f.daily, ...obj(d.daily) } } : f; for (const k of ['best', 'bestN', 'runs', 'solved']) if (!Number.isFinite(mem[k])) mem[k] = 0; return mem; }
export function save() { try { store()?.setItem(KEY, JSON.stringify(mem)); } catch { /* private mode or full: keep playing in memory */ } }
/** First unsolved step of the story, or null when it is finished. */
export function progress(s) { for (let c = 0; c < CHAPTERS.length; c++) for (let i = 0; i < CHAPTERS[c].steps.length; i++) if (!s.stars[CHAPTERS[c].id + i]) return { c, i }; return null; }
export const chapterOpen = (s, c) => c === 0 || CHAPTERS[c - 1].steps.every((_, i) => s.stars[CHAPTERS[c - 1].id + i]);
