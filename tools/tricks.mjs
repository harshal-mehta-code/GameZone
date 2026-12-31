// Searches for trick shot boards: node tools/tricks.mjs <seconds> writes src/redqueen/game/tricks.json
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { cpus } from 'node:os'; import { writeFileSync } from 'node:fs';
import { rng } from '../src/redqueen/game/rng.js'; import { clears, Trick } from '../src/redqueen/game/tricks.js'; import { trace, STRIKER_R, BASE_Y } from '../src/redqueen/game/table.js';
const R3 = (v) => Math.round(v * 1000) / 1000;
/** The recipes, from first lessons to showing off: how many coins, which kinds, what is on the board and how often a random flick may solve it. */
export const RECIPES = [[1], [1, { bank: 1 }], [2], [2, { k: 'ember' }], [2, { bank: 1 }], [2, { o: 'pins' }], [2, { o: 'warps' }], [3], [2, { k: 'ghost' }], [3, { k: 'ember' }], [2, { k: 'glass' }], [3, { o: 'oil' }], [2, { o: 'bar' }], [3, { k: 'lode' }], [3, { o: 'bumpers' }], [3, { o: 'warps' }], [3, { bank: 1 }], [4, { k: 'ember' }], [3, { o: 'whirl' }], [3, { o: 'pins' }], [3, { o: 'bar', k: 'ember' }], [3, { k: 'ghost' }], [4], [4, { o: 'warps', k: 'ember' }], [3, { k: 'glass' }], [3, { k: 'ice', o: 'sand' }], [4, { o: 'oil' }], [4, { o: 'bumpers' }], [3, { o: 'whirl', k: 'lode' }], [4, { k: 'queen' }], [4, { o: 'pins' }], [4, { o: 'bar', k: 'ember' }], [4, { o: 'warps' }], [5, { k: 'ember' }], [4, { k: 'ghost' }], [4, { o: 'whirl', k: 'ember' }], [5, { o: 'warps', k: 'ember' }], [5, { o: 'oil', k: 'ember' }], [5, { o: 'bumpers', k: 'ember' }], [6, { k: 'ember' }]];
const O = { pins: (r) => ({ pins: [[R3(r.range(-0.6, 0.6)), R3(r.range(-0.6, 0.2)), 0.032], [R3(r.range(-0.6, 0.6)), R3(r.range(-0.6, 0.2)), 0.032]] }), oil: (r) => ({ zones: [[R3(r.range(-0.4, 0.4)), R3(r.range(-0.6, 0)), 0.34, 'oil']] }), sand: (r) => ({ zones: [[R3(r.range(-0.4, 0.4)), R3(r.range(-0.6, 0)), 0.3, 'sand']] }), whirl: (r) => ({ zones: [[R3(r.range(-0.3, 0.3)), R3(r.range(-0.4, 0)), 0.42, 'whirl']] }), bumpers: (r) => ({ bumpers: [[R3(r.range(-0.7, 0.7)), R3(r.range(-0.7, 0)), 0.075], [R3(r.range(-0.7, 0.7)), R3(r.range(-0.7, 0)), 0.075]] }), warps: (r) => ({ warps: [[R3(r.range(-0.7, -0.3)), R3(r.range(-0.6, 0.2)), R3(r.range(0.3, 0.7)), R3(r.range(-0.6, 0.2))]] }), bar: (r) => ({ bars: [[R3(r.range(-0.2, 0.2)), R3(r.range(-0.3, 0)), 0.3, r() < 0.5 ? 5 : -5, R3(r.range(0, 3))]] }) };
/** Grows a board around one flick: a coin stays only if that same flick still clears everything. */
function grow(r, [n, q = {}]) {
  const o = q.o ? O[q.o](r) : {}, d = { o, x: R3(r.range(-0.5, 0.5)), c: [], s: [R3(-Math.PI / 2 + r.range(-1.3, 1.3)), R3(r.range(0.55, 1))] };
  const near = (x, y) => d.c.some((c) => Math.hypot(c[1] - x, c[2] - y) < 0.13) || Math.hypot(x - d.x, y - BASE_Y) < 0.17 || (o.pins || []).concat(o.bumpers || []).some((p) => Math.hypot(p[0] - x, p[1] - y) < 0.16) || (o.bars || []).some((b) => Math.hypot(b[0] - x, b[1] - y) < 0.4) || (o.warps || []).some((w) => Math.min(Math.hypot(w[0] - x, w[1] - y), Math.hypot(w[2] - x, w[3] - y)) < 0.13);
  if (new Set((o.bumpers || o.pins || []).map((p) => Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4))).size < (o.bumpers || o.pins || []).length) return null;
  let path = walk(d); const P = new Trick(d).t.pockets;
  for (let g = 0; g < 45 * n && d.c.length < n; g++) {
    // aim the new coin: touch something on its way past, so that the push points at a pocket
    const [px, py, vx, vy, pr] = path[r.int(path.length)], [hx, hy] = r.pick(P), l = Math.hypot(hx - px, hy - py), e = r.range(-0.03, 0.03), ux = (hx - px) / l, uy = (hy - py) / l; if ((ux * vx + uy * vy) / Math.hypot(vx, vy) < 0.2) continue; const R = pr + 0.0545, x = px + (ux - uy * e) * R, y = py + (uy + ux * e) * R; if (Math.abs(x) > 0.94 || Math.abs(y) > 0.94 || y > 0.6 || near(x, y) || Math.hypot(hx - x, hy - y) < 0.13) continue;
    const i = d.c.length, kind = q.k && (i === (q.k === 'ghost' ? 1 : 0) || (i === 2 && !['queen', 'lode', 'ghost'].includes(q.k))) ? q.k : i % 2 ? 'white' : 'black'; d.c.push([kind, R3(x), R3(y)]); if (clears(d, ...d.s) && slack(d, 1) >= 2) path = walk(d); else d.c.pop();
  }
  return d.c.length === n ? d : null;
}
/** How many slightly wrong flicks still work. Quick mode only tries four. */
function slack(d, quick) { const [a, p] = d.s; let n = 0; for (const da of quick ? [-0.006, 0.006] : [-0.012, -0.006, 0.006, 0.012]) for (const dp of quick ? [-0.02, 0.02] : [-0.03, 0, 0.03]) if (clears(d, a + da, Math.min(1, p + dp))) n++; return n; }
/** Everywhere anything goes during the flick. */
function walk(d) { const g = new Trick(d), out = []; g.shoot(...d.s); while (g.state === 'roll') { g.advance(12); g.out.length = 0; for (const b of g.t.bodies) if (b.alive && Math.hypot(b.vx, b.vy) > 0.5 && b.kind !== 'ghost') out.push([b.x, b.y, b.vx, b.vy, b.r]); } return out; }
if (isMainThread) {
  const sec = +process.argv[2] || 50, N = cpus().length, all = []; await Promise.all(Array.from({ length: N }, (_, i) => new Promise((ok) => { const w = new Worker(new URL(import.meta.url), { workerData: { i, N, sec } }); w.on('message', (m) => all.push(...m)); w.on('error', (e) => { throw e; }); w.on('exit', ok); })));
  const out = []; RECIPES.forEach((q, i) => { const f = all.filter((a) => a.i === i).sort((a, b) => b.score - a.score); if (f[0]) out.push(f[0].d); console.log(i, JSON.stringify(q), f.length, f[0]?.score.toFixed(2), f[0]?.rate); }); writeFileSync(new URL('../src/redqueen/game/tricks.json', import.meta.url), '[\n' + out.map((d) => JSON.stringify(d)).join(',\n') + '\n]\n'); console.log(out.length, 'boards');
} else {
  const { i: me, N, sec } = workerData, r = rng(9001 + me * 131), end = Date.now() + sec * 1000, got = []; const mine = RECIPES.map((q, i) => i).filter((i) => i % N === me); let k = 0; const count = {};
  while (Date.now() < end) {
    const i = mine[k++ % mine.length]; if ((count[i] || 0) >= 6) { if (mine.every((m) => count[m] >= 6)) break; continue; } const q = RECIPES[i], d = grow(r, q); if (!d) continue;
    const [a, p] = d.s, near = slack(d); if (near < (q[0] < 3 ? 6 : q[0] < 5 ? 4 : 3)) continue;
    const g = new Trick(d); if (q[1]?.bank) { const s = trace(g.t, d.x, BASE_Y, a, STRIKER_R, 0, g.striker); if (s.hit) continue; } if (q[1]?.o) { const plain = clears({ ...d, o: {} }, a, p); if (plain) continue; }
    count[i] = (count[i] || 0) + 1; got.push({ i, rate: near, score: near / 12 + r() * 0.05, d });
  }
  // the hint has to work exactly as it is written down
  parentPort.postMessage(got.filter((g) => clears(g.d, ...g.d.s)));
}
