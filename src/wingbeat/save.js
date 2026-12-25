import { MISSIONS, SPECIES } from './game/data.js';
const KEY = 'gamezone.wingbeat.v1';
const fresh = () => ({ v: 1, plumes: 0, best: 0, bestLeg: 0, flights: 0, bird: 'sparrow', own: ['sparrow'], bond: {}, spots: {}, stats: {}, missions: [], done: 0, daily: { day: '', best: 0, streak: 0, last: '' }, set: { music: true, sfx: true, invert: false, sens: 1, assist: true, tips: true, gfx: 'auto' }, tune: null, seen: {} });
let mem = null;
const store = () => { try { return window.localStorage; } catch { return null; } };
export function load() {
  let d = null; try { d = JSON.parse(store()?.getItem(KEY) || 'null'); } catch { d = null; }
  const f = fresh(); mem = d && d.v === 1 ? { ...f, ...d, set: { ...f.set, ...(d.set || {}) }, daily: { ...f.daily, ...(d.daily || {}) } } : f;
  if (!SPECIES.some((s) => s.id === mem.bird) || !mem.own.includes(mem.bird)) mem.bird = 'sparrow';
  if (!Array.isArray(mem.missions)) mem.missions = []; fillMissions(mem); return mem;
}
export function save() { try { store()?.setItem(KEY, JSON.stringify(mem)); } catch { /* private mode or full: keep playing in memory */ } }
/** Keeps three missions active, never two on the same stat, and scales them with how many you have finished. */
export function fillMissions(s, rnd = Math.random) {
  while (s.missions.length < 3) {
    const used = new Set(s.missions.map((m) => MISSIONS[m.k]?.[0])), pool = MISSIONS.map((_, i) => i).filter((i) => !used.has(MISSIONS[i][0]) && i !== s.lastK); const k = pool[Math.floor(rnd() * pool.length)], [stat, , base, grow, scope, cap] = MISSIONS[k];
    const tier = Math.floor(s.done / 3 + rnd() * 2); let goal = base + grow * tier; if (cap) goal = Math.min(goal, cap); if (stat === 'score') goal = Math.round(goal / 500) * 500;
    s.missions.push({ k, goal, at: 0, pay: 20 + Math.min(80, tier * 6) + (scope === 'r' ? 8 : 0) });
  }
}
export const missionText = (m) => MISSIONS[m.k][1].replace('{n}', m.goal.toLocaleString('en-US'));
/** Applies one finished (or in-progress) flight's stats. Returns completed missions. */
export function applyMissions(s, run, commit) {
  const out = []; for (const m of s.missions) { const [stat, , , , scope] = MISSIONS[m.k], v = run[stat] || 0, now = scope === 't' ? m.at + v : Math.max(m.at, v); m.show = now; if (now >= m.goal) out.push(m); else if (commit) m.at = scope === 't' ? now : 0; }
  if (commit) { for (const m of out) { s.plumes += m.pay; s.done++; s.lastK = m.k; } s.missions = s.missions.filter((m) => !out.includes(m)); fillMissions(s); } return out;
}
export const bondLevel = (d = 0) => Math.floor(Math.sqrt(d / 6)); // d in km
