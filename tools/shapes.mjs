// Traces picture-set icons into clean outlines for Shadowcraft.
// Setup, in an empty folder: npm i @iconify-json/fluent-emoji-flat @iconify-json/game-icons
// Run: node tools/shapes.mjs <that folder>
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire('/')('playwright'), req = createRequire(process.argv[2].replace(/\/?$/, '/'));
const SETS = { f: req('@iconify-json/fluent-emoji-flat/icons.json'), g: req('@iconify-json/game-icons/icons.json') };
const LIST = `g:rabbit g:owl g:fox g:squirrel g:deer g:oak g:raven g:frog g:snail g:gecko f:hedgehog f:mushroom g:pine-tree g:bat f:maple-leaf
g:sailboat g:dolphin g:seahorse g:octopus g:lighthouse g:galleon g:sea-turtle g:jellyfish g:angler-fish g:caravel g:fishing-boat g:paper-boat g:sperm-whale g:whale-tail g:mermaid f:crab f:lobster f:anchor g:swan g:sea-serpent f:shark
g:cuckoo-clock g:windmill f:bicycle g:steam-locomotive g:tower-bridge f:carousel-horse g:pagoda g:pisa-tower f:tokyo-tower f:statue-of-liberty f:castle g:carousel g:rocking-chair g:sewing-machine g:telescope g:teapot g:magic-lamp f:umbrella g:trophy-cup
g:elephant f:giraffe g:lion g:ostrich g:camel g:kangaroo g:gorilla g:flamingo g:toucan g:palm-tree f:monkey g:snake g:scorpion f:cactus g:tortoise
g:diplodocus g:velociraptor g:pterodactylus g:dinosaur-rex g:triceratops-head f:t-rex f:mammoth
g:harp g:violin g:trumpet g:saxophone g:guitar g:grand-piano g:drum-kit g:ballerina-shoes g:juggler f:musical-note f:person-cartwheeling
g:griffin-symbol g:pegasus g:unicorn g:centaur f:dragon f:phoenix-bird g:werewolf g:minotaur g:mounted-knight g:chess-knight g:archer g:scarecrow g:grim-reaper
g:air-balloon g:zeppelin g:biplane g:hummingbird g:rocket g:ufo f:parachute f:kite f:helicopter
g:penguin g:rooster g:goose g:kiwi-bird g:heron g:cat g:sitting-dog f:horse f:skier f:person-fencing f:butterfly g:dragonfly f:spider g:bonsai-tree f:sunflower f:rose g:ice-skate f:peacock`.split(/\s+/);
const b = await chromium.launch(), p = await b.newPage(), R = 640, out = {};
/** Closed outlines of a soft-edged picture at half coverage, with points placed between pixels. */
function trace(a, W) {
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= W ? 0 : a[y * W + x]), T = 127.5, seg = new Map(), key = (x, y, d) => (y * (W + 2) + x) * 2 + d, pt = new Map();
  const H = (x, y) => { const k = key(x + 1, y + 1, 0); if (!pt.has(k)) { const p0 = at(x, y), p1 = at(x + 1, y); pt.set(k, [x + (T - p0) / (p1 - p0), y]); } return k; }, V = (x, y) => { const k = key(x + 1, y + 1, 1); if (!pt.has(k)) { const p0 = at(x, y), p1 = at(x, y + 1); pt.set(k, [x, y + (T - p0) / (p1 - p0)]); } return k; };
  for (let y = -1; y < W; y++) for (let x = -1; x < W; x++) {
    const c = (at(x, y) > T ? 1 : 0) | (at(x + 1, y) > T ? 2 : 0) | (at(x + 1, y + 1) > T ? 4 : 0) | (at(x, y + 1) > T ? 8 : 0); if (!c || c === 15) continue;
    const t = () => H(x, y), r = () => V(x + 1, y), o = () => H(x, y + 1), l = () => V(x, y), add = (i, j) => seg.set(i, j);
    // filled side kept on the left
    ({ 1: () => add(t(), l()), 2: () => add(r(), t()), 3: () => add(r(), l()), 4: () => add(o(), r()), 5: () => { add(t(), l()); add(o(), r()); }, 6: () => add(o(), t()), 7: () => add(o(), l()), 8: () => add(l(), o()), 9: () => add(t(), o()), 10: () => { add(r(), t()); add(l(), o()); }, 11: () => add(r(), o()), 12: () => add(l(), r()), 13: () => add(t(), r()), 14: () => add(l(), t()) })[c]();
  }
  const rings = []; while (seg.size) { const s = seg.keys().next().value, g = []; let k = s; while (seg.has(k)) { g.push(pt.get(k)); const n = seg.get(k); seg.delete(k); k = n; } rings.push(g); } return rings;
}
const area = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s / 2; };
function rdp(r, e) { const n = r.length; let f = 0, d = 0; for (let i = 1; i < n; i++) { const q = Math.hypot(r[i][0] - r[0][0], r[i][1] - r[0][1]); if (q > d) { d = q; f = i; } } const keep = new Set([0, f]), go = (a, z) => { let m = 0, k = -1; const [ax, ay] = r[a], [bx, by] = r[z % n], L = Math.hypot(bx - ax, by - ay) || 1; for (let i = a + 1; i < z; i++) { const q = Math.abs((r[i][0] - ax) * (by - ay) - (r[i][1] - ay) * (bx - ax)) / L; if (q > m) { m = q; k = i; } } if (m > e) { keep.add(k); go(a, k); go(k, z); } }; go(0, f); go(f, n); return [...keep].sort((x, y) => x - y).map((i) => r[i]); }
for (const n of LIST) {
  const [s, k] = n.split(':'), J = SETS[s], i = J.icons[k] || J.icons[J.aliases?.[k]?.parent]; if (!i) { console.log('missing', n); continue; } const w = i.width || J.width || 16, h = i.height || J.height || 16;
  const px = await p.evaluate(async ([svg, R]) => { const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(svg); await im.decode(); const c = new OffscreenCanvas(R, R), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, R, R); const d = g.getImageData(0, 0, R, R).data; let o = ''; for (let q = 3; q < d.length; q += 4) o += String.fromCharCode(d[q]); return btoa(o); }, [`<svg xmlns="http://www.w3.org/2000/svg" width="${R}" height="${R}" viewBox="0 0 ${w} ${h}" color="black">${i.body}</svg>`, R]);
  let rings = trace(Buffer.from(px, 'base64'), R).filter((r) => Math.abs(area(r)) > (area(r) > 0 === area(r) < 0 ? 0 : 60)).map((r) => rdp(r, 0.75)).filter((r) => r.length > 2);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const r of rings) for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, half = Math.max(x1 - x0, y1 - y0) / 2; out[k] = rings.map((r) => r.flatMap(([x, y]) => [Math.round(((x - cx) / half) * 1000), Math.round(((cy - y) / half) * 1000)]));
}
await b.close(); for (const id of ['rocket']) if (out[id]) out[id] = out[id].map((r) => { const o = []; for (let i = r.length - 2; i >= 0; i -= 2) o.push(r[i], -r[i + 1]); return o; }); /* drawn falling, wanted rising */ mkdirSync('public/shadowcraft', { recursive: true }); writeFileSync('public/shadowcraft/shapes.json', JSON.stringify(out)); const N = Object.values(out); console.log(N.length, 'shapes', N.flat(2).length / 2, 'points', JSON.stringify(out).length, 'bytes', 'max pts', Math.max(...N.map((s) => s.flat().length / 2)), 'max rings', Math.max(...N.map((s) => s.length)));
