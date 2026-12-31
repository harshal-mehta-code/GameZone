// The home page: every game is listed, kinds filter, recent games come back, and progress lands on the right card.
import assert from 'node:assert'; import { readFileSync } from 'node:fs'; import { launch } from './lib.mjs';
const B = process.env.BASE || 'http://localhost:4199', out = process.argv[2], b = await launch();
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), ids = [...html.matchAll(/ id="(\w+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, 'an id is used twice');
for (const [n, viewport, touch] of [['p', { width: 390, height: 664 }, true], ['s', { width: 320, height: 568 }, true], ['d', { width: 1366, height: 860 }, false]]) {
  const cx = await b.newContext({ viewport, hasTouch: touch, isMobile: touch }), p = await cx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '/'); await p.evaluate(() => { localStorage.setItem('gamezone.shadowcraft.v1', '{"found":{"a":1},"best":500}'); localStorage.setItem('gamezone.scritch.v1', '{"best":70,"ever":3}'); }); await p.reload(); await p.waitForTimeout(500);
  const hit = (q) => (touch ? p.tap(q) : p.click(q)), vis = () => p.locator('a.game:visible').count();
  assert.match(await p.locator('[href="/shadowcraft/"] .ft').textContent(), /1 of 128/); assert.match(await p.locator('[href="/scritch/"] .ft').textContent(), /Best 70/);
  const all = await vis(), screens = await p.evaluate('document.body.scrollHeight/innerHeight'); if (out) await p.screenshot({ path: `${out}/home-${n}.png` });
  const kinds = {}; for (const k of ['silly', 'quick', 'puzzle', 'calm']) { await hit(`[data-k=${k}]`); kinds[k] = await vis(); assert.equal(await p.locator('a.game.big:visible').count(), 1); }
  await hit('[data-k=silly]'); await p.reload(); assert.equal(await vis(), kinds.silly, 'the kind is remembered'); await hit('[data-k=""]');
  await hit('a.game[href="/fittoburst/"] img'); await p.waitForURL('**/fittoburst/'); await p.goBack(); await p.waitForTimeout(400); assert.equal(await p.locator('#again a').first().getAttribute('href'), '/fittoburst/');
  await hit('#dice'); await p.waitForURL((u) => u.pathname !== '/'); assert.ok(!p.url().includes('fittoburst')); await p.goto(B + '/'); await p.waitForTimeout(400); assert.equal(await p.locator('#again a').count(), 2);
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); } }); await p.waitForTimeout(500);
  const wide = await p.evaluate('document.documentElement.scrollWidth'), broken = await p.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).length); assert.ok(wide <= viewport.width); assert.equal(broken, 0); assert.deepEqual(errs, []);
  if (out) { await p.evaluate('scrollTo(0,0)'); await p.screenshot({ path: `${out}/again-${n}.png` }); await p.evaluate('scrollTo(0,innerHeight*1.2)'); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/down-${n}.png` }); }
  console.log(n, 'games', all, 'screens', screens.toFixed(1), kinds, 'ok'); await cx.close();
}
await b.close();
