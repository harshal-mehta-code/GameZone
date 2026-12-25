export const SPECIES = [
  { id: 'sparrow', name: 'Ember Sparrow', cost: 0, desc: 'Balanced and brave. A friend for every sky.', perk: 'All-rounder', stats: { span: 1.0 }, mods: {}, c: { back: 0xd8703a, belly: 0xffe3b8, tip: 0x4a2418, head: 0xf2954a, beak: 0xffc030, glow: 0.05 }, trail: 0xffb070 },
  { id: 'gull', name: 'Harbour Gull', cost: 120, desc: 'Never cold near water.', perk: 'Skimming low restores warmth', stats: { span: 1.4, climb: 1.08 }, mods: { drain: 0.92, skimHeat: 3 }, c: { back: 0xb9c6d4, belly: 0xffffff, tip: 0x2c3440, head: 0xffffff, beak: 0xffa726, glow: 0.05 }, trail: 0xcdeaff },
  { id: 'swift', name: 'Midnight Swift', cost: 260, desc: 'Fast, nimble, always hungry.', perk: '+18% speed, sharper turns', stats: { span: 1.05, cruise: 40, max: 102, turn: 1.8 }, mods: { drain: 1.1 }, c: { back: 0x34407c, belly: 0x9fb4f0, tip: 0x161c3c, head: 0x44549c, beak: 0x222233, glow: 0.12 }, trail: 0x7da0ff },
  { id: 'macaw', name: 'Scarlet Macaw', cost: 420, desc: 'The life of the flock.', perk: 'Starts with 5 companions', stats: { span: 1.15 }, mods: { startFlock: 5, flockMul: 1.4 }, c: { back: 0xe03030, belly: 0xffc21a, tip: 0x1f6fe0, head: 0xf04a3a, beak: 0x2a2a2a, glow: 0.1 }, trail: 0xff5050 },
  { id: 'hummer', name: 'Jewel Hummingbird', cost: 640, desc: 'Turns on a petal.', perk: 'Extreme agility, +2 wingbeats', stats: { span: 0.8, cruise: 30, turn: 2.35, charges: 5, regen: 0.7, radius: 0.42 }, mods: {}, c: { back: 0x18b27a, belly: 0xe8fff0, tip: 0x0d5a66, head: 0xe0308a, beak: 0x1c1c1c, glow: 0.16 }, trail: 0x4dffb0 },
  { id: 'owl', name: 'Snowy Owl', cost: 900, desc: 'The night belongs to you.', perk: 'Night score ×1.6, hunters lose you faster', stats: { span: 1.45, climb: 1.1 }, mods: { night: 1.6, evade: 1.7 }, c: { back: 0xe9eef6, belly: 0xffffff, tip: 0x8a93a8, head: 0xf8fbff, beak: 0x333344, glow: 0.18 }, trail: 0xe6f0ff },
  { id: 'falcon', name: 'Peregrine Falcon', cost: 1250, desc: 'Fastest thing alive.', perk: 'Lights are worth double above 65 m/s', stats: { span: 1.15, max: 122, flap: 21, cruise: 37 }, mods: { diver: 1 }, c: { back: 0x55627a, belly: 0xf4e6cc, tip: 0x232a38, head: 0x2e3648, beak: 0xffc400, glow: 0.06 }, trail: 0xfff0c0 },
  { id: 'raven', name: 'Storm Raven', cost: 1700, desc: 'Drinks lightning.', perk: 'Bad weather ×1.7, near misses +50%', stats: { span: 1.3, turn: 1.7 }, mods: { storm: 1.7, near: 1.5 }, c: { back: 0x23232e, belly: 0x3b3b52, tip: 0x0f0f18, head: 0x2c2c3c, beak: 0x15151c, glow: 0.22 }, trail: 0xa070ff },
  { id: 'eagle', name: 'Golden Eagle', cost: 2400, desc: 'Lord of the thermals.', perk: 'Wide magnet, thermals pour out light', stats: { span: 2.0, cruise: 36, climb: 1.15, radius: 0.8 }, mods: { magnet: 1.6, thermal: 1 }, c: { back: 0x7a4a1e, belly: 0xb98142, tip: 0x3a2210, head: 0xe8b04a, beak: 0xffcf33, glow: 0.12 }, trail: 0xffd54a },
  { id: 'phoenix', name: 'The Phoenix', cost: 4000, desc: 'It has done this before.', perk: 'Rises from the ashes once per flight, ×1.25 score', stats: { span: 1.9, cruise: 38, max: 108, turn: 1.7 }, mods: { revive: 1, score: 1.25 }, c: { back: 0xff5a1f, belly: 0xffd257, tip: 0xffef9a, head: 0xff8a2a, beak: 0xfff2c0, glow: 0.75 }, trail: 0xff7a20 },
];
// r: 0 common, 1 rare, 2 epic.  a(m) mutates the run modifiers; s(st) mutates flight stats
export const PERKS = [
  { id: 'magnet', i: '🧲', n: 'Magnet Feathers', d: 'Light drifts to you from much further away', max: 3, r: 0, a: (m) => (m.magnet *= 1.5) },
  { id: 'swift', i: '💨', n: 'Swift Heart', d: '+12% cruising and top speed', max: 3, r: 0, s: (s) => { s.cruise *= 1.12; s.max *= 1.1; } },
  { id: 'lungs', i: '🫁', n: 'Deep Lungs', d: 'You lose warmth 14% slower', max: 4, r: 0, a: (m) => (m.drain *= 0.86) },
  { id: 'second', i: '🪽', n: 'Second Wind', d: '+1 wingbeat, and they recharge faster', max: 3, r: 0, s: (s) => { s.charges++; s.regen *= 1.25; } },
  { id: 'razor', i: '⚡', n: 'Razor Wing', d: 'Near misses build flow 60% faster, from further out', max: 3, r: 0, a: (m) => { m.near *= 1.6; m.nearR += 1.5; } },
  { id: 'nimble', i: '🌀', n: 'Featherweight', d: 'Turn 16% tighter', max: 3, r: 0, s: (s) => (s.turn *= 1.16) },
  { id: 'gold', i: '✨', n: 'Golden Touch', d: '+9% chance for any light to be a radiant one', max: 4, r: 0, a: (m) => (m.gold += 0.09) },
  { id: 'cushion', i: '☁️', n: 'Cloud Down', d: 'Crashes cost half as much warmth', max: 2, r: 0, a: (m) => (m.crash *= 0.5) },
  { id: 'memory', i: '🧠', n: 'Long Memory', d: 'Flow lingers 50% longer', max: 3, r: 0, a: (m) => (m.hold *= 1.5) },
  { id: 'skim', i: '🌊', n: 'Skimmer', d: 'Flying low over streets or water warms you', max: 2, r: 0, a: (m) => (m.skimHeat += 3) },
  { id: 'plume', i: '🪶', n: 'Treasure Sense', d: '+60% plumes this flight', max: 2, r: 0, a: (m) => (m.plume *= 1.6) },
  { id: 'rings', i: '⭕', n: 'Ringmaster', d: 'Ring runs give more time and double points', max: 2, r: 1, a: (m) => { m.ring *= 2; m.ringT += 3; } },
  { id: 'shepherd', i: '🐦', n: 'Shepherd', d: 'Every rescued bird brings a friend', max: 2, r: 1, a: (m) => (m.recruit += 1) },
  { id: 'wide', i: '🕊️', n: 'Wingmates', d: 'Your flock boosts score twice as much', max: 2, r: 1, a: (m) => (m.flockMul *= 2) },
  { id: 'thermal', i: '♨️', n: 'Thermal Rider', d: 'Warm air appears more often and pours out light', max: 1, r: 1, a: (m) => (m.thermal += 1) },
  { id: 'comet', i: '☄️', n: 'Comet Tail', d: 'Each wingbeat scatters 3 lights ahead of you', max: 2, r: 1, a: (m) => (m.flapOrbs += 3) },
  { id: 'echo', i: '🔔', n: 'Echo', d: 'Every 12th light bursts into 6 more', max: 2, r: 1, a: (m) => (m.echo += 6) },
  { id: 'diver', i: '🦅', n: 'Stoop', d: 'Light is worth double above 65 m/s', max: 2, r: 1, a: (m) => (m.diver += 1) },
  { id: 'nightowl', i: '🌙', n: 'Night Owl', d: '×1.5 score after dark', max: 1, r: 1, a: (m) => (m.night *= 1.5) },
  { id: 'storm', i: '⛈️', n: 'Storm Petrel', d: '×1.5 score in bad weather, and lightning refills your wingbeats', max: 1, r: 1, a: (m) => { m.storm *= 1.5; m.bolt = 1; } },
  { id: 'carto', i: '🗺️', n: 'Cartographer', d: 'Landmarks restore 30 warmth and charge the gate', max: 1, r: 1, a: (m) => (m.carto = 1) },
  { id: 'bane', i: '🎯', n: "Hunter's Bane", d: 'Escaping a hunter pays triple', max: 1, r: 1, a: (m) => { m.hunt *= 3; m.evade *= 1.3; } },
  { id: 'slow', i: '⏳', n: 'Heartbeat', d: 'The closest near misses slow time', max: 1, r: 2, a: (m) => (m.slowmo = 1) },
  { id: 'roller', i: '🎲', n: 'High Roller', d: '×1.5 score, but warmth fades 20% faster', max: 2, r: 2, a: (m) => { m.score *= 1.5; m.drain *= 1.2; } },
  { id: 'glass', i: '💎', n: 'Glass Bird', d: '×2 score, but crashes cost double', max: 1, r: 2, a: (m) => { m.score *= 2; m.crash *= 2; } },
  { id: 'ember', i: '🔥', n: 'Phoenix Ember', d: 'Once, rise again at half warmth', max: 1, r: 2, a: (m) => (m.revive += 1) },
];
export const baseMods = () => ({ magnet: 1, drain: 1, near: 1, nearR: 0, gold: 0.04, crash: 1, hold: 1, skimHeat: 0, plume: 1, ring: 1, ringT: 0, recruit: 0, flockMul: 1, thermal: 0, flapOrbs: 0, echo: 0, diver: 0, night: 1, storm: 1, bolt: 0, carto: 0, hunt: 1, evade: 1, slowmo: 0, score: 1, revive: 0, startFlock: 0 });
// Each leg of a migration gets an omen: a sky, plus a tilt on what tends to happen
export const OMENS = [
  { id: 'golden', n: 'Golden Hour', d: 'All light is worth ×1.3', alt: 6, w: 'fair', score: 1.3 },
  { id: 'noon', n: 'Blue Noon', d: 'Clear skies, strong thermals', alt: 42, w: 'clear', bias: { thermal: 3, spiral: 2 } },
  { id: 'dawn', n: 'First Light', d: 'Lost birds are waking everywhere', alt: 2, w: 'mist', bias: { flock: 4 } },
  { id: 'night', n: 'City of Lights', d: 'Streets glow with light', alt: -16, w: 'clear', bias: { street: 3, comet: 2 } },
  { id: 'aurora', n: 'Aurora', d: 'Radiant lights are twice as common', alt: -18, w: 'clear', aur: 1, gold: 0.1 },
  { id: 'rain', n: 'Silver Rain', d: 'Wet streets, brighter trails', alt: 18, w: 'rain', bad: 1, bias: { street: 2, skim: 3 } },
  { id: 'storm', n: 'Thunderhead', d: 'Dangerous. ×1.5 score', alt: 9, w: 'storm', bad: 1, score: 1.5, bias: { hunter: 2, thermal: 2 } },
  { id: 'snow', n: 'First Snow', d: 'Cold air, more radiant light', alt: 12, w: 'snow', bad: 1, gold: 0.07, drain: 1.08 },
  { id: 'hunt', n: 'Hunting Grounds', d: 'Hunters circle. Escapes pay double', alt: -4, w: 'fair', hunt: 2, bias: { hunter: 5 } },
  { id: 'derby', n: 'Sky Derby', d: 'Ring runs everywhere, worth double', alt: 30, w: 'fair', ring: 2, bias: { rings: 6 } },
  { id: 'dusk', n: 'Violet Dusk', d: 'Comets cross the sky', alt: -7, w: 'fair', bias: { comet: 5 } },
];
const P = (w0, w1, w2, w3, roof, ground, green, water, lit) => ({ w0, w1, w2, w3, roof, ground, green, water, lit: lit || 0xffc46b });
export const PALETTE = {
  nyc: P(0xb9a68c, 0x96959a, 0xa3644c, 0x7488a0, 0x7b756e, 0x8b8880, 0x4f7d3a, 0x1d5a78),
  paris: P(0xe6d7b8, 0xdccba8, 0xd2bd98, 0xc9c2b4, 0x7d8a99, 0xb0a792, 0x5a8a40, 0x3e6a66, 0xffcf80),
  sf: P(0xe9e2d2, 0xc9d5dc, 0xe0b49a, 0xa9c0b2, 0x9a938a, 0x9c988e, 0x6b9448, 0x1f6c8c),
  tokyo: P(0xc9cbd0, 0xa9adb5, 0xd8d2c8, 0x8fa0b2, 0x8a8f94, 0x8e8e90, 0x4d8248, 0x23566c, 0xffd9a0),
  london: P(0xb98a66, 0xcabf9f, 0x9c5f48, 0xa9adb0, 0x6e6a68, 0x8e8b82, 0x4f8a3c, 0x54685c, 0xffbe6a),
  dubai: P(0xe8d6b4, 0xd9c4a0, 0xc8d4dc, 0x8fb4c8, 0xcbb890, 0xd6bf94, 0x7a9a4c, 0x1a8ca0, 0xffd890),
  hk: P(0xd9d2c6, 0xc2c6c4, 0xd8b8a4, 0x94aeb8, 0x8c8a84, 0x8a8a84, 0x3f7a40, 0x1b6a78, 0xa8f0ff),
  chicago: P(0xa89478, 0x7f858c, 0x9a5a44, 0x5f7c98, 0x75706a, 0x8a877f, 0x558040, 0x1c6a92),
  singapore: P(0xe4e2da, 0xc6d2d4, 0xdcc0a0, 0x86b0b4, 0x9c948a, 0x96948a, 0x3e8c40, 0x1f7480, 0xffd28a),
  sydney: P(0xd8c6a4, 0xc0b8ac, 0xb06c50, 0x88a4b8, 0xb06a50, 0x9c968a, 0x5c8a44, 0x125f92),
  rio: P(0xf0e4cc, 0xe0c8a4, 0xd8a07c, 0xb4c8c4, 0xb87858, 0xa89c86, 0x2f7a38, 0x1478a0),
  barcelona: P(0xe4c79c, 0xd6b083, 0xc9886a, 0xcfc4b0, 0xb06a4a, 0xaea48e, 0x5a8c48, 0x1a6c98),
};
export const RANKS = ['Fledgling', 'Wanderer', 'Rooftop Runner', 'Street Diver', 'Windreader', 'Night Glider', 'Stormchaser', 'Sky Courier', 'Pathfinder', 'Skylord', 'Aurora Born', 'Legend of the Wind'];
// Endless mission generator: stat key, text, base goal, growth, scope (r = in one flight, t = total)
export const MISSIONS = [
  ['light', 'Collect {n} lights in one flight', 60, 30, 'r'], ['light', 'Collect {n} lights', 200, 110, 't'], ['near', 'Make {n} near misses in one flight', 12, 7, 'r'], ['near', 'Make {n} near misses', 50, 30, 't'],
  ['legs', 'Reach leg {n} of a migration', 2, 1, 'r', 9], ['rings', 'Fly through {n} rings', 14, 9, 't'], ['ringruns', 'Finish {n} ring runs', 1, 1, 't', 8], ['flock', 'Have {n} birds in your flock', 5, 3, 'r', 45],
  ['rescued', 'Rescue {n} lost birds', 10, 7, 't'], ['hunts', 'Escape {n} hunters', 1, 1, 't', 9], ['comets', 'Catch {n} comets', 1, 1, 't', 8], ['mult', 'Reach a ×{n} multiplier', 4, 1, 'r', 14], ['score', 'Score {n} in one flight', 6000, 5000, 'r'],
  ['spots', 'Visit {n} landmarks', 3, 2, 't', 14], ['dist', 'Fly {n} km', 12, 8, 't'], ['top', 'Hit {n} km/h', 260, 15, 'r', 400], ['skim', 'Skim low for {n} seconds in one flight', 10, 6, 'r', 80], ['radiant', 'Collect {n} radiant lights', 8, 6, 't'], ['clean', 'Fly {n} seconds without crashing', 40, 15, 'r', 180], ['letters', 'Deliver {n} letters', 1, 1, 't', 8],
];
