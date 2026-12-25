import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { chromium, devices } = createRequire('/')('playwright'); export { devices };
export const BASE = process.env.BASE || 'http://localhost:5173';
export const launch = () => chromium.launch({ ...(process.env.LIVE && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
export async function open(b, opt = {}, path = '/wingbeat/', init) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, ...opt }), p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', (e) => p.errs.push('pageerror ' + e.message + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load resource|CORS policy/.test(m.text())) p.errs.push('console ' + m.text().slice(0, 500)); });
  if (!process.env.LIVE) await p.route(/openfreemap|open-meteo|nominatim/, (r) => r.abort()); await p.addInitScript('window.__manual=window.__noshade=true'); if (init) await p.addInitScript(init);
  await p.goto(BASE + path); if (path.startsWith('/wingbeat')) { await p.waitForFunction('window.__wb && __wb.state === "menu"', null, { timeout: 30000 }); await p.addScriptTag({ content: readFileSync(new URL('./bot.js', import.meta.url), 'utf8') }); }
  return p;
}
/** Fast-forwards the real game loop with the bot at the controls. Returns after `sec` game seconds or when the flight ends. */
export const play = (p, sec, o = {}) => p.evaluate(async ([sec, o]) => {
  const wb = window.__wb, t0 = performance.now(); window.__manual = true; let n = 0, y = performance.now(); const N = sec * 60, seen = {}; 
  while (n < N && performance.now() - t0 < (o.wall || 45000)) {
    if (wb.state === 'warp') { const pk = document.querySelectorAll('.perk'); if (pk.length) pk[Math.floor(Math.random() * pk.length)].click(); wb.frame(1 / 60); await new Promise((r) => setTimeout(r, 4)); if (wb.state === 'warp') continue; }
    if (wb.state !== 'fly') { if (wb.state === 'over' || wb.state === 'stuck') break; }
    window.bot(wb, o); if (o.immortal) wb.game.warmth = Math.max(wb.game.warmth, 60); wb.frame(1 / 60); n++; const f = wb.game.f; if (![f.x, f.y, f.z, f.speed, wb.game.score].every(Number.isFinite)) throw new Error('NaN state'); for (const e of wb.game.events) seen[e.type] = 1; if (wb.game.hunter) seen.hunter = 1; if (wb.game.comet) seen.comet = 1; if (wb.game.letter) seen.letter = 1; if (wb.game.golden > 0) seen.golden = 1;
    if (performance.now() - y > 60) { await new Promise((r) => setTimeout(r)); y = performance.now(); }
  }
  const g = wb.game; return { state: wb.state, sec: Math.round(n / 60), wall: Math.round(performance.now() - t0), leg: g.leg, city: g.city.id, omen: g.omen?.id, score: g.score, warmth: Math.round(g.warmth), mult: g.mult, flock: g.flockN, perks: Object.keys(g.perks).join(), run: g.run, seen: Object.keys(seen).join(), tiles: wb.world.tiles.size, geos: wb.renderer.info.memory.geometries, tex: wb.renderer.info.memory.textures, errors: wb.world.errors, lastErr: wb.world.lastErr };
}, [sec, o]);
/** Load tiles around the menu bird without rendering every frame. */
export const settle = (p) => p.evaluate(async () => { const t = performance.now(); while (performance.now() - t < 20000) { __wb.frame(1 / 60); if (__wb.world.readiness(0, 0) >= 1 && !__wb.world.ready.length && !__wb.world.queue.length) break; await new Promise((r) => setTimeout(r, 5)); } for (let i = 0; i < 90; i++) __wb.frame(1 / 30); for (let i = 0; i < 200 && !__wb.stage.skies.ready; i++) await new Promise((r) => setTimeout(r, 20)); __wb.sky.update(0.016, __wb.cam, new __wb.V3()); __wb.draw(); });
export const deadline = (s) => setTimeout(() => { console.log('DEADLINE ' + s + 's hit'); process.exit(2); }, s * 1000).unref();
export const draw = (p) => p.evaluate(() => { __wb.draw(); });
