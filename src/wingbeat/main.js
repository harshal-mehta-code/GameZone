import * as THREE from 'three';
import { World, initLive, LIVE } from './world/world.js';
import { U } from './world/shaders.js';
import { sunPosition, lonToT, latToT } from './world/geo.js';
import { Landmarks } from './world/landmarks.js';
import { Sky } from './sky.js';
import { Bird, Flock } from './bird.js';
import { Fx } from './fx.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { Game, rng } from './game/game.js';
import { OMENS, PALETTE, SPECIES } from './game/data.js';
import { load, save, applyMissions, bondLevel } from './save.js';
import { UI, $ } from './ui.js';
import { Stage } from './stage.js';

const S = load(), Q = new URLSearchParams(location.search);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
let state = 'boot', cities = [], order = [], city = null, paused = false, offer = null, waiting = null, picked = false, loadT = 0, liveOk = null, places = [], freeSel = null, back = 'menu', skyLive = null, lost = false;

// ---- renderer
const canvas = $('#gl'); let stage = null, renderer = null;
try { stage = new Stage(canvas, S.set.gfx || 'auto'); renderer = stage.r; } catch { stage = null; }
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(65, 1, 0.4, 9000);
const act = Object.assign((a, v, el) => (ACT[a] ? ACT[a](v, el) : 0), { day: today });
const ui = new UI(act), audio = new Audio(S.set);
if (!renderer) { ui.message('This browser cannot draw 3D', 'Wingbeat needs WebGL 2. Try updating your browser or turning on graphics acceleration.'); throw new Error('no webgl'); }
const maxDpr = Math.min(window.devicePixelRatio || 1, 2); const phone = Math.min(screen.width, screen.height) < 600;
/** Picture settings from sharpest to lightest: [pixel density, low detail, how far fine detail is drawn, edge samples]. The game steps down only if frames run late. It remembers where it settled, and tries one step sharper on each visit. */
const LADDER = [[2, 0, 1, 4], [1.7, 0, 0.9, 4], [1.5, 1, 0.8, 4], [1.3, 1, 0.7, 4], [1.1, 1, 0.6, 4], [0.9, 1, 0.5, 2]], BEST = phone ? 1 : 0; delete S.tune; let rung = S.set.gfx === 'low' ? 3 : S.set.gfx === 'high' ? 0 : Math.max(BEST, (S.rung ?? BEST) - 1), dpr = Math.min(maxDpr, LADDER[rung][0]);
const sky = new Sky(scene, stage.skies), world = new World(scene, { tex: 1024 }), marks3d = new Landmarks(scene), bird = new Bird(scene, SPECIES.find((b) => b.id === S.bird).c, true), flock = new Flock(scene), fx = new Fx(scene);
const tier = (n) => stage.setTier(LADDER[n][1] ? 'low' : 'high', LADDER[n][2], LADDER[n][3]); tier(rung); stage.world(world); stage.shadows.extra = [marks3d.shade]; let game = null; const V = new THREE.Vector3(), camS = { yaw: 0, pitch: 0, roll: 0, shake: 0, fov: 65, d: 3 };
function resize() { const w = window.innerWidth, h = window.innerHeight; stage.size(w, h, dpr); cam.aspect = w / h; cam.updateProjectionMatrix(); fx.px.value = h * dpr * 0.9; const c = $('#warp'); c.width = w; c.height = h; }
function setRung(n) { rung = n; dpr = Math.min(maxDpr, LADDER[n][0]); tier(n); resize(); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250)); resize();
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; if (state === 'fly') pause(); });
canvas.addEventListener('webglcontextrestored', () => { lost = false; stage.restore(); if (city) { world.open(city); marks3d.open(city, world); } });

// ---- game events to sight, sound and HUD
const toScreen = (x, y, z) => { V.set(x, y, z).project(cam); return [((V.x + 1) / 2) * innerWidth, ((1 - V.y) / 2) * innerHeight, V.z < 1]; };
const EV = {
  light: (d) => { audio.light(d.combo, d.big); fx.burst(d.x, d.y, d.z, d.big ? 14 : 5, d.big ? 16 : 9, d.big ? 1.1 : 0.7, d.big ? [0.4, 0.95, 1] : [1, 0.75, 0.3], 0.55, 0, vel(0.75)); if (d.combo >= 10 && d.combo % 10 === 0) popBird(`${d.combo} in a row`, '#ffd98a'); },
  points: (d) => popBird(`${d.label} +${d.p.toLocaleString('en-US')}`), mult: (d) => { if (d.up) { ui.bump('#mult', 'pop'); audio.bell(d.m + 3, 0.14); audio.bell(d.m + 7, 0.1, 0.07); } },
  near: (d) => { audio.whoosh(d.d < 1.5 ? 0.9 : 0.55, 700, d.d < 1.5 ? 3800 : 2600, 0.3); camS.shake = Math.max(camS.shake, 0.16); camS.kick = 4; buzz(12); },
  flap: () => { audio.whoosh(0.6, 260, 900, 0.32); camS.kick = 7; usedFlap = true; }, noflap: () => ui.bump('#pips', 'no'), recruit: (d) => { flock.add(d.x, d.y, d.z); if (!d.quiet) { audio.tweet(); fx.burst(d.x, d.y, d.z, 10, 9, 0.8, [1, 1, 1], 0.6); } },
  crash: (d) => { const f = game.f; audio.crash(); camS.shake = 1.1; hurt = 1; buzz(60); ui.flash(0.45, d.hunter ? '#ff3030' : '#fff', 350); fx.burst(f.x, f.y, f.z, 26, 18, 0.7, [0.95, 0.8, 0.65], 1.3, 7); for (const b of flock.lose(d.lost)) fx.burst(b.x, b.y, b.z, 5, 8, 0.8, [1, 1, 1], 0.8); if (d.hunter) ui.toast('It got you!', 'Weave between buildings to shake it'); },
  scrape: (d) => { const f = game.f; if (d.nx || d.nz) { fx.burst(f.x - d.nx * 0.5, f.y, f.z - d.nz * 0.5, 4, 9, 0.5, [1, 0.8, 0.45], 0.4, 8, vel(0.5)); audio.whoosh(0.25, 2500, 4200, 0.12); camS.shake = Math.max(camS.shake, 0.18); } },
  ring: (d) => { audio.bell(d.i * 2, 0.18); audio.bell(d.i * 2 + 2, 0.12, 0.06); fx.burst(d.x, d.y, d.z, 24, 26, 1, [1, 0.8, 0.3], 0.7, 0, vel(0.5)); camS.kick = 6; },
  perfect: () => { audio.chord(true, 0.1); }, plume: (d) => { audio.bell(9, 0.15); audio.bell(12, 0.12, 0.08); popBird('+3 🪶', '#ff9ed0'); fx.burst(d.x, d.y, d.z, 12, 10, 0.9, [1, 0.45, 0.8], 0.8); }, win: (d) => { audio.chord(true, 0.16); ui.toast(d.t, d.p ? `+${d.p} plumes` : ''); if (d.big) { ui.flash(0.3, '#ffd98a'); fx.burst(game.f.x, game.f.y, game.f.z, 50, 40, 1.2, [1, 0.8, 0.35], 1.1, 0, vel(1)); } }, fail: (d) => ui.toast(d.t),
  event: (d) => { const T = { rings: ['Ring run!', `${d.n} rings against the clock`], flock: [`${d.n} lost birds nearby`, 'Guide them into your flock'], hunter: ['A hunter is on you!', 'Skim walls and weave to shake it off'], comet: ['Comet!', 'Chase it down'], letter: [`A letter for ${d.name}`, 'Deliver it before time runs out'], golden: ['Gilded wind!', 'Double points'] }[d.type]; ui.toast(...T); if (d.type === 'hunter') audio.screech(); else audio.chord(true, 0.08); },
  portal: () => { audio.chord(true, 0.16); ui.toast('The sky gate is open', 'Fly in when you are ready'); prefetch(nextCity()); }, warp: (d) => enterWarp(d), spot: (d) => { audio.chord(false, 0.12); ui.toast(d.n, d.first ? 'New passport stamp · +10 plumes' : 'Landmark visited'); if (d.first) save(); },
  arrive: (d) => { if (game.mode === 'free') ui.toast(d.city.name, skyLive ? skyLive.label : ''); else ui.toast(d.city.name, `${d.omen.n}: ${d.omen.d}`); }, revive: () => { ui.toast('Risen from the embers'); ui.flash(0.8, '#ff9a3c', 900); audio.chord(true, 0.2); fx.burst(game.f.x, game.f.y, game.f.z, 80, 40, 1.4, [1, 0.5, 0.15], 1.3); }, dying: () => { ui.toast('The cold has caught you'); }, toast: (d) => ui.toast(d.t), over: () => finish(),
};
let hurt = 0, usedFlap = false, usedStick = 0; const vel = (k) => { const f = game.f, d = f.dir; return [d[0] * f.speed * k, d[1] * f.speed * k, d[2] * f.speed * k]; }, buzz = (n) => { try { navigator.vibrate?.(n); } catch { /* unsupported */ } };
let popN = 0, popAt = 0; const popBird = (t, c) => { const [x, y] = toScreen(game.f.x, game.f.y + 0.7 * game.f.size, game.f.z), now = game.t; popN = now - popAt > 0.7 || now < popAt ? 0 : (popN + 1) % 4; popAt = now; ui.pop(Math.max(90, Math.min(innerWidth - 90, x)), y - 34 - popN * 23, t, c); };
sky.onThunder = () => { audio.thunder(); if (game && state === 'fly' && game.m.bolt) game.f.charge = game.f.s.charges; };

// ---- flow between screens
const input = new Input(canvas, S.set, { flap: () => { audio.unlock(); if (state === 'fly' && !paused) game.flap(); }, pause: () => pause(), stick: (s) => { ui.stick(s); if (s) usedStick = Math.max(usedStick, s.far); }, key: (k, e) => { if ((k === 'enter' || k === ' ') && document.activeElement?.tagName !== 'BUTTON' && document.activeElement?.tagName !== 'INPUT') { const b = ui.root.querySelector('.go'); if (b) { e.preventDefault(); b.click(); } } else if (/^[123]$/.test(k) && state === 'warp') ui.root.querySelectorAll('.perk')[+k - 1]?.click(); else if (k === 'escape' || k === 'p') { if (paused) resume(); else ui.root.querySelector('.x')?.click(); } } });
function openCity(c) { city = c; world.open(c); stage.shadows.reset(); marks3d.open(c, world); const p = PALETTE[c.id] || Object.values(PALETTE)[hash(c.name) % 12]; for (const [k, u] of [['w0', 'uW0'], ['w1', 'uW1'], ['w2', 'uW2'], ['w3', 'uW3'], ['roof', 'uRoof'], ['ground', 'uGround'], ['green', 'uGreen'], ['water', 'uWater'], ['lit', 'uLit']]) U[u].value.setHex(p[k]); audio.city(c.id); }
const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nextCity = () => { if (!order.length) order = shuffle(cities.filter((c) => c !== city), Math.random); return order[0]; };
function prefetch(c) { if (!c || c.x0 === undefined) return; const m = (c.n - 1) / 2; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) fetch(`/wingbeat/cities/${c.id}/${c.x0 + m + a}_${c.y0 + m + b}.bin`).catch(() => {}); }
function menu() { state = 'menu'; paused = false; input.enabled = false; $('#hud').hidden = true; $('#warp').hidden = true; $('#vig').className = ''; back = 'menu'; lift(true); ui.menu(S, /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches); }
function start(mode, target) {
  audio.unlock(); lift(false); flock.clear(); fx.clear(); const seed = mode === 'daily' ? hash('wb' + today()) : (Math.random() * 2 ** 32) >>> 0, r = rng(seed); game = new Game(world, (n, d) => EV[n]?.(d)); lastMode = mode; lastTarget = target;
  order = shuffle(cities, r); if (mode === 'migrate' && !S.flights) order = [cities[0], ...order.filter((c) => c !== cities[0])]; else if (mode === 'migrate' && order[0].id === S.lastCity) order.push(order.shift()); if (target) order = [target];
  const sp = SPECIES.find((b) => b.id === S.bird); bird.recolor(sp.c); bird.mesh.visible = true; fx.trailColor(sp.trail); game.start({ mode, species: S.bird, seed, save: S }); game.skyPick = 'live'; skyLive = null; ui.last = {}; tipI = S.flights > 1 || !S.set.tips ? 99 : 0; tipT = 0; usedFlap = false; usedStick = 0; picked = true; $('#hud').hidden = true; travel();
}
let lastMode = 'migrate', lastTarget = null;
function travel() {
  const c = order.shift() || shuffle(cities.filter((q) => q !== city), Math.random)[0]; if (game.leg === 0) S.lastCity = c.id; if (!(city === c && world.tiles.size && c.x0 !== undefined)) openCity(c); const [x, z] = game.enterCity(c); waiting = { x, z }; loadT = 0; state = 'warp'; input.enabled = false; flock.shift(0, 0, 0); $('#warp').hidden = false; if (picked) ui.loading(`Flying to ${c.name}…`);
  if (game.mode === 'free') { applyLive(c); } else { const o = game.omen; sky.set(o.alt, game.r() * 6.28, o.w, true, o.aur || 0); }
}
function enterWarp(d) { audio.chord(true, 0.2); audio.whoosh(1, 200, 3000, 1.1); ui.flash(0.9, '#dfe8ff', 700); $('#hud').hidden = true; input.enabled = false; input.reset(); picked = false; const n = nextCity(); offer = game.offer(); ui.perks(game, offer, n.name); travel(); save(); }
function arrive() { stage.update(waiting.x, waiting.z, game.f.yaw, true); waiting = null; $('#warp').hidden = true; ui.clear(); game.begin(); const f = game.f; camS.yaw = f.yaw; camS.pitch = 0; camS.roll = 0; for (let i = 0; i < flock.n; i++) Object.assign(flock.b[i], { x: f.x, y: f.y, z: f.z, yaw: f.yaw }); fx.clear(); $('#hud').hidden = false; ui.last = {}; state = 'fly'; paused = false; input.reset(); input.enabled = true; ui.flash(0.8, '#fff', 900); acc = 0; }
function pause() { if (state !== 'fly' || paused) return; paused = true; input.enabled = false; input.reset(); back = 'pause'; ui.pause(game, S); audio.frame(0, 0, 0, true); }
function resume() { if (!paused) return; paused = false; back = 'menu'; ui.clear(); input.enabled = true; acc = 0; last = performance.now(); audio.unlock(); }
/** Banks everything a flight earned. Shared by the end screen and by crash-safe recovery. */
function commit(r) {
  const out = { ...r, prev: S.best, best: false, done: [] }; const gain = Math.round((r.plumes + r.score / 900) * r.pm); out.plumes = gain; S.plumes += gain; const b0 = bondLevel(S.bond[r.sp]); S.bond[r.sp] = (S.bond[r.sp] || 0) + r.run.dist; if (bondLevel(S.bond[r.sp]) > b0) out.bond = bondLevel(S.bond[r.sp]);
  if (r.mode !== 'free') { S.flights++; if (r.score > S.best) { out.best = S.best > 0; S.best = r.score; } S.bestLeg = Math.max(S.bestLeg, r.leg); } if (r.mode === 'daily') { const D = S.daily; if (D.day !== r.day) { const y = new Date(r.day + 'T12:00'); y.setDate(y.getDate() - 1); const ys = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`; D.streak = D.day === ys ? D.streak + 1 : 1; D.day = r.day; D.best = 0; S.plumes += 15 + Math.min(35, D.streak * 5); } D.best = Math.max(D.best, r.score); }
  const run = r.mode === 'free' ? { ...r.run, score: 0, clean: 0, legs: 0 } : r.run; out.done = applyMissions(S, run, true); S.pending = null; save(); return out;
}
const snapshot = () => ({ mode: game.mode, sp: game.sp.id, score: game.score, leg: game.leg, plumes: game.plumes, pm: game.m.plume, run: { ...game.run }, day: today() });
function finish() {
  state = 'over'; input.enabled = false; input.reset(); ui.tip(''); $('#hud').hidden = true; $('#vig').className = ''; const own0 = S.plumes, r = commit(snapshot()); const un = SPECIES.find((b) => !S.own.includes(b.id) && b.cost <= S.plumes && b.cost > own0); r.unlock = un; r.bird = game.sp.name; const t = { 1: 'A first flight', 2: 'A fine flight', 3: 'What a journey' }[r.leg] || 'An epic migration'; r.title = game.mode === 'free' ? 'Back to the nest' : game.mode === 'daily' ? 'Daily flight' : t; ui.over(r); if (r.best) audio.chord(true, 0.2); if (r.mode !== 'free') prefetch(nextCity());
}
// ---- live sky
async function applyLive(c) {
  const s = sunPosition(new Date(), c.lat, c.lon), az = Math.atan2(s.dir[0], -s.dir[2]); sky.set(s.alt, az, 'fair', true); skyLive = { label: 'Live local time', alt: s.alt, az, w: 'fair' }; const mine = skyLive;
  try { const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat.toFixed(2)}&longitude=${c.lon.toFixed(2)}&current=temperature_2m,weather_code,cloud_cover&timezone=auto`, { signal: AbortSignal.timeout?.(7000) }); if (!r.ok) return; const j = await r.json(), k = j.current.weather_code, cl = j.current.cloud_cover; const w = k >= 95 ? 'storm' : (k >= 71 && k <= 77) || k === 85 || k === 86 ? 'snow' : k >= 51 ? 'rain' : k === 45 || k === 48 ? 'mist' : cl > 80 ? 'cloudy' : cl > 25 ? 'fair' : 'clear'; if (skyLive !== mine) return; mine.w = w; const T = new Date(Date.now() + j.utc_offset_seconds * 1000).toISOString().slice(11, 16); mine.label = `${T} local, ${Math.round(j.current.temperature_2m)}°C, ${{ clear: 'clear', fair: 'some cloud', cloudy: 'overcast', rain: 'rain', storm: 'thunderstorm', snow: 'snow', mist: 'fog' }[w]}`; if (game?.skyPick === 'live') { sky.set(s.alt, az, w); if (state === 'fly' && game.mode === 'free' && !paused) ui.toast(c.name, mine.label); } } catch { /* offline: keep real sun with a fair sky */ }
}
const freeScreen = (m) => { back = 'menu'; ui.free(cities, freeSel, liveOk, m); if (liveOk !== true) initLive().then(() => { const c = liveOk !== true; liveOk = true; if (c && ui.root.querySelector('#fmsg') && state === 'menu') ui.free(cities, freeSel, true, m); }, () => { liveOk = false; if (ui.root.querySelector('#fmsg') && state === 'menu') ui.free(cities, freeSel, false, m); }); };
const liveCity = (name, lat, lon) => ({ id: 'live', name, lat, lon, spots: [] });
const getJson = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout?.(6000) }); if (!r.ok) throw new Error('http ' + r.status); return r.json(); };
const findAddress = async (q) => (await getJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=en&q=${encodeURIComponent(q)}`)).map((p) => ({ name: p.name || p.display_name.split(',')[0], full: p.display_name, lat: +p.lat, lon: +p.lon }));
const findTown = async (q) => ((await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&format=json&name=${encodeURIComponent(q)}`)).results || []).map((p) => ({ name: p.name, full: [p.name, p.admin1, p.country].filter(Boolean).join(', '), lat: p.latitude, lon: p.longitude }));
/** Prefers a hand-built city when the place is inside one, starting right at the address. */
const cityFor = (name, lat, lon) => { const c = cities.find((c) => { const x = lonToT(lon) - c.x0, y = latToT(lat) - c.y0; return x > 2 && y > 2 && x < c.n - 2 && y < c.n - 2; }); return c ? { ...c, name, start: [lat, lon] } : liveCity(name, lat, lon); };
const ACT = {
  tap: () => { audio.unlock(); audio.bell(4, 0.05); }, migrate: () => start('migrate'), daily: () => start('daily'), free: () => freeScreen(), birds: () => { back = 'menu'; if (state === 'over') { menu(); } ui.birds(S); }, missions: () => ui.missions(S), passport: () => ui.passport(S, cities), settings: () => ui.settings(S), back: () => { save(); if (back === 'pause') ui.pause(game, S); else menu(); },
  bird: (v) => { const b = SPECIES.find((q) => q.id === v); if (!S.own.includes(v)) { if (S.plumes < b.cost) return; S.plumes -= b.cost; S.own.push(v); audio.chord(true, 0.18); } S.bird = v; bird.recolor(b.c); save(); const y = ui.root.firstChild.scrollTop; ui.birds(S); ui.root.firstChild.scrollTop = y; },
  toggle: (v, el) => { S.set[v] = !S.set[v]; el.setAttribute('aria-checked', S.set[v]); audio.apply(); save(); }, range: (v) => { S.set.sens = +v; save(); }, gfx: (v) => { S.set.gfx = v; S.rung = null; tune.lock = false; tune.wait = tune.slow = 0; setRung(v === 'low' ? 3 : v === 'high' || !phone ? 0 : BEST); save(); for (const b of ui.root.querySelectorAll('[data-a=gfx]')) b.setAttribute('aria-checked', b.dataset.v === v); }, pause, resume, end: () => { paused = false; game.state = 'over'; finish(); }, again: () => start(lastMode, lastTarget), home: () => { if (!cities.includes(city)) openCity(cities[0]); menu(); }, reload: () => location.reload(),
  perk: (v) => { if (picked || !offer) return; picked = true; game.pick(offer[+v]); offer = null; audio.chord(true, 0.14); ui.loading(`Flying to ${city.name}…`); }, fly: (v) => { freeSel = v; start('free', cities.find((c) => c.id === v)); },
  sky: (v) => { game.skyPick = v; if (v === 'live' && skyLive) sky.set(skyLive.alt, skyLive.az, skyLive.w); else { const o = OMENS.find((q) => q.id === v); if (o) sky.set(o.alt, sky.az, o.w, false, o.aur || 0); } resume(); },
  search: async (q) => { if (!q) return; const m = $('#fmsg'); m.textContent = 'Searching…'; let list = null; for (const find of [findAddress, findTown]) { try { list = await find(q); if (list.length) break; } catch { /* try the next service */ } } if (!m.isConnected || state !== 'menu') return; if (!list) { m.textContent = 'Search did not respond. Try again in a moment.'; return; } places = list.filter((p) => Math.abs(p.lat) < 80); if (!places.length) m.textContent = 'No place found. Try a city name.'; else if (places.length === 1) ACT.place(0); else ui.places(places); },
  place: (i) => { const p = places[+i]; start('free', cityFor(p.name, p.lat, p.lon)); }, here: () => { const m = $('#fmsg'); if (!navigator.geolocation) { m.textContent = 'This browser cannot share a location.'; return; } m.textContent = 'Finding you…'; navigator.geolocation.getCurrentPosition((p) => { if (state === 'menu') start('free', cityFor('Your neighbourhood', p.coords.latitude, p.coords.longitude)); }, () => { if (m.isConnected) m.textContent = 'Location is off for this site. Search for your town instead.'; }, { timeout: 10000, maximumAge: 600000 }); },
};
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state === 'fly' || (state === 'warp' && game?.leg > 1)) { S.pending = snapshot(); save(); } pause(); audio.sleep(); } else { S.pending = null; save(); audio.wake(); last = performance.now(); } });
addEventListener('pagehide', () => { if (state === 'fly') { S.pending = snapshot(); save(); } });

// ---- tips for the first flights
const touch = matchMedia('(pointer: coarse)').matches; let tipI = 99, tipT = 0; const TIPS = [[touch ? 'Drag anywhere to steer' : 'Move the mouse or use the arrow keys to steer', () => (touch ? usedStick > 30 : true) && tipT > 4], [touch ? 'Tap to beat your wings for a burst of speed' : 'Click or press Space to beat your wings', () => usedFlap && tipT > 2.5], ['Follow the lights. They keep you warm', () => tipT > 6], ['Fly close to buildings to raise your multiplier', () => tipT > 7], ['Collect enough light and a sky gate opens to the next city', () => tipT > 7]];
function tips(dt) { if (tipI >= TIPS.length) return; tipT += dt; if (tipT > 0.8) ui.tip(TIPS[tipI][0]); if (TIPS[tipI][1]() || tipT > 16) { tipI++; tipT = -1.2; ui.tip(''); } }

// ---- camera
function camera(dt, f) {
  const por = innerHeight > innerWidth, k = 1 - Math.exp(-dt * 7.5), a = Math.atan2(Math.sin(f.yaw - camS.yaw), Math.cos(f.yaw - camS.yaw)); camS.yaw += a * k; camS.pitch += (f.pitch * 0.82 - camS.pitch) * (1 - Math.exp(-dt * 5)); camS.roll += (f.roll * 0.22 - camS.roll) * (1 - Math.exp(-dt * 4)); camS.kick = (camS.kick || 0) * Math.exp(-dt * 3); camS.shake *= Math.exp(-dt * 5);
  const sp = Math.max(0, f.speed - 34); const Z = f.size || 1, tall = por ? 0.27 : 0.27; let D = (por ? 0.95 + 2.1 * Z : 0.8 + 1.8 * Z) + sp * 0.006; const cp = Math.cos(camS.pitch), dx = Math.sin(camS.yaw) * cp, dy = Math.sin(camS.pitch), dz = -Math.cos(camS.yaw) * cp; let q = 1; for (; q > 0.35; q -= 0.2) { const X = f.x - dx * D * q, Zz = f.z - dz * D * q; if (world.top(X, Zz, 0.35) < f.y - dy * D * q + tall * D * q - 0.25) break; } camS.d += (D * q - camS.d) * (q < 1 ? 1 - Math.exp(-dt * 16) : 1 - Math.exp(-dt * 3)); D = camS.d;
  const h = tall * D, sh = camS.shake * 0.17, near = Math.min(0.42, Math.max(0.16, D * 0.17)); if (Math.abs(cam.near - near) > 0.02) { cam.near = near; cam.updateProjectionMatrix(); } const n = performance.now() * 0.04; cam.position.set(f.x - dx * D + Math.sin(n * 1.3) * sh, Math.max(world.ground(f.x - dx * D, f.z - dz * D) + 0.5, f.y - dy * D + h) + Math.sin(n * 1.9) * sh, f.z - dz * D + Math.cos(n * 1.1) * sh); cam.up.set(0, 1, 0); cam.lookAt(f.x + dx * 18, f.y + dy * 18 + h * (por ? 1.05 : 0.8), f.z + dz * 18); cam.rotateZ(-camS.roll);
  const fov = (por ? 70 : 58) + Math.min(20, sp * 0.3) + camS.kick; camS.fov += (fov - camS.fov) * (1 - Math.exp(-dt * 6)); if (Math.abs(cam.fov - camS.fov) > 0.02) { cam.fov = camS.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
}
function shade(f) { U.uBird.value.set(f.x, f.y, f.z, 0.4 * (f.size || 1)); stage.speed = Math.min(1, Math.max(0, (f.speed - 44) / 55)); if (!window.__noshade) stage.update(f.x, f.z, f.yaw); }
function markers() {
  const g = game, f = g.f, L = [], W = innerWidth, H = innerHeight, put = (k, c, t, x, y, z, edge) => { V.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const beh = V.z > 0; V.applyMatrix4(cam.projectionMatrix); let X = V.x, Y = V.y; const out = beh || Math.abs(X) > 0.9 || Math.abs(Y) > 0.8; if (out && !edge) return; if (beh) { X = -X; Y = -1; } if (out) { const m = Math.max(Math.abs(X) / 0.8, Math.abs(Y) / 0.62, 1e-3); X /= m; Y /= m; } L.push({ k, c, t, x: ((X + 1) / 2) * W, y: ((1 - Y) / 2) * H }); };
  const dist = (o) => Math.hypot(o.x - f.x, (o.y ?? f.y) - f.y, o.z - f.z); if (g.portal) put('p', 'portal', `Gate ${Math.round(dist(g.portal))} m`, g.portal.x, g.portal.y + g.portal.r + 6, g.portal.z, true); if (g.hunter && g.hunter.d > 8) put('h', 'hunter', `Hunter ${Math.round(g.hunter.d)} m`, g.hunter.x, g.hunter.y, g.hunter.z, true); if (g.letter) put('l', 'letter', `✉️ ${Math.round(dist(g.letter))} m`, g.letter.x, g.letter.y + 8, g.letter.z, true); if (g.comet) put('c', 'ring', `☄️ ${Math.round(dist(g.comet))} m`, g.comet.x, g.comet.y + 5, g.comet.z, true);
  const R = g.events.find((e) => e.type === 'rings' && !e.done); if (R) { const r = R.rings[R.i]; if (r) put('r', 'ring', `${Math.round(dist(r))} m`, r.x, r.y + 11, r.z, true); } let n = 0; for (const s of g.spots.map((s) => [Math.hypot(s.x - f.x, s.z - f.z), s]).sort((a, b) => a[0] - b[0])) { if (s[0] > 2300 || n > 2) break; if (s[0] < 140) continue; n++; s[1].h ??= world.at(s[1].x, s[1].z) ? world.top(s[1].x, s[1].z, 12) : undefined; put('s' + s[1].id, 'spot', `${s[1].seen ? '✓ ' : '◆ '}${s[1].n}`, s[1].x, (s[1].h ?? 60) + 22, s[1].z, false); } ui.mark(L);
}
// ---- warp tunnel, drawn cheaply in 2D while the next city loads
const wst = Array.from({ length: 130 }, () => [Math.random() * 6.283, Math.random(), 0.4 + Math.random()]); function tunnel(dt, t) { const c = $('#warp'), g = c.getContext('2d'), w = c.width, h = c.height, R = Math.hypot(w, h) * 0.6; const b = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, R); b.addColorStop(0, '#8fa6ff'); b.addColorStop(0.25, '#3b4fb8'); b.addColorStop(1, '#0a1033'); g.fillStyle = b; g.fillRect(0, 0, w, h); g.lineCap = 'round'; for (const s of wst) { s[1] += dt * s[2] * (0.25 + s[1] * 1.6); if (s[1] > 1) { s[1] = 0.04; s[0] = Math.random() * 6.283; } const a = s[0] + t * 0.12, r0 = s[1] * s[1] * R, r1 = r0 + 10 + s[1] * 110; g.strokeStyle = `rgba(${s[2] > 1 ? '255,214,140' : '205,218,255'},${Math.min(1, s[1] * 1.3)})`; g.lineWidth = 0.6 + s[1] * 2.6; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * r0, h / 2 + Math.sin(a) * r0); g.lineTo(w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * r1); g.stroke(); } }
// ---- attract mode behind the menu
const demo = { x: 0, y: 220, z: 0, yaw: 0.6, pitch: 0, roll: 0.12, speed: 34, tuck: 0, flapT: 1, sy: 0, stun: 0, boost: 0, size: 1.15, get dir() { return [Math.sin(this.yaw), 0, -Math.cos(this.yaw)]; } }, idle = { items: [], rings: [], columns: [], f: demo, t: 0, golden: 0, w: world };
const lift = (v) => { const h = innerHeight; if (v && h > innerWidth) cam.setViewOffset(innerWidth, h, 0, h * 0.1, innerWidth, h); else cam.clearViewOffset(); };
function attract(dt, t) { demo.yaw += dt * 0.055; const d = demo.dir; demo.x += d[0] * 26 * dt; demo.z += d[2] * 26 * dt; const w = Math.max(world.top(demo.x, demo.z, 10), world.top(demo.x + d[0] * 90, demo.z + d[2] * 90, 14)) + 45; demo.y += (Math.max(w, world.ground(demo.x, demo.z) + 130) - demo.y) * Math.min(1, dt * 0.8); demo.flapT = (t % 7) + 0.15; bird.update(dt, demo); camera(dt, demo); shade(demo); idle.t = t; fx.update(dt, idle, cam, t); flock.n = 0; flock.update(dt, demo, t); world.update(demo.x, demo.z); }

// ---- main loop
const tune = { slow: 0, wait: 0, was: 0, lock: false }; let last = performance.now(), acc = 0, ft = 16.7, T = 0, warmed = false; const zero = new THREE.Vector3();
export function frame(dt) {
  T += dt; U.uTime.value = (U.uTime.value + dt) % 3600; hurt = Math.max(0, hurt - dt * 2.4);
  if (state === 'warp') { loadT += dt; world.update(waiting.x, waiting.z); if (picked) { const r = world.readiness(waiting.x, waiting.z); if ((r >= 1 && loadT > 0.7 && !world.ready.length && (stage.skies.ready || loadT > 7)) || (loadT > 14 && r > 0.4)) arrive(); else if (loadT > 25) { ui.message('The wind died down', 'This place did not load. Check your connection and try again.', 'Back to the start', 'home'); state = 'stuck'; } } tunnel(dt, T); audio.frame(70, 1.2, 0, false); return false; }
  if (state === 'fly' && !paused) {
    game.update(dt, input.read()); if (state !== 'fly') return false; const g = game, gd = dt * g.timeScale, f = g.f; flock.update(gd, f, T); bird.update(gd, f, hurt * 0.7); camera(gd, f); shade(f); fx.update(gd, g, cam, T); marks3d.update(world); world.update(f.x, f.z); const d = f.dir; sky.update(dt, cam, V.set(d[0] * f.speed, d[1] * f.speed, d[2] * f.speed)); ui.hud(g); markers(); tips(dt); audio.frame(f.speed, g.flow, sky.w.rain, false); return true;
  }
  if (state === 'menu' || state === 'boot') { attract(dt, T); if (!warmed && world.group.children.length) { warmed = true; renderer.compile(scene, cam); } marks3d.update(world); sky.update(dt, cam, zero); audio.frame(26, 0, 0, false); return true; }
  if (state === 'over') { world.update(game.f.x, game.f.z); sky.update(dt, cam, zero); audio.frame(20, 0, 0, true); }
  return true;
}
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (document.hidden || lost) return; const dt = Math.min(0.05, Math.max(0.001, raw)); if (window.__manual) return; const draw = frame(dt); if (draw && !(paused && acc++ > 2)) stage.draw(scene, cam);
  // hold the frame rate by trading resolution, never gameplay. If a drop does not help (Low Power Mode caps at 30 fps), undo it and stop trying.
  if (state === 'fly' && !paused && raw < 0.2 && !tune.lock) { ft += (raw * 1000 - ft) * 0.05; if (tune.wait > 0) { if (--tune.wait === 0 && ft > tune.was * 0.93) { setRung(tune.prev); if (S.set.gfx === 'auto') S.rung = tune.prev; tune.lock = true; } } else if (ft > 21.5) { if (++tune.slow > 60 && rung < (S.set.gfx === 'high' ? 2 : LADDER.length - 1)) { tune.was = ft; tune.prev = rung; tune.wait = 100; tune.slow = 0; let n = rung + 1; while (n < LADDER.length - 1 && LADDER[n][1] === LADDER[rung][1] && LADDER[n][0] >= maxDpr) n++; setRung(n); if (S.set.gfx === 'auto') { S.rung = n; } } } else tune.slow = 0; }
}
(async () => {
  try { const r = await fetch('/wingbeat/cities/index.json'); if (!r.ok) throw 0; cities = await r.json(); } catch { ui.message('Could not load the world', 'Check your connection and try again.', 'Try again', 'reload'); return; }
  if (S.pending) { try { commit(S.pending); } catch { S.pending = null; save(); } }
  const c = Q.get('city') ? cities.find((q) => q.id === Q.get('city')) || cities[0] : S.flights ? cities[Math.floor(Math.random() * cities.length)] : cities[0]; openCity(c); stage.load(); sky.set(7, 2.2, 'fair', true); camS.yaw = demo.yaw; menu(); requestAnimationFrame(loop);
})();
// test hooks: let automated checks drive the same code the player runs
window.__wb = { get game() { return game; }, get state() { return state; }, get paused() { return paused; }, S, world, sky, input, act, frame, renderer, scene, cam, fx, LIVE, draw: () => { const f = state === 'fly' || state === 'over' ? game.f : demo; stage.update(f.x, f.z, f.yaw, true); stage.draw(scene, cam); }, stage, setRung, V3: THREE.Vector3, start, get cities() { return cities; } };
