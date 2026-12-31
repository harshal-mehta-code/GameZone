// The planet: hills, canyon walls and tall things, always the same for the same seed. No rendering in here.
// x is right, s is forward (towards the sun), y is up. The picture and the rules read the same shapes, so a shadow you see is a shadow you feel.
export const CELL = 60, LAND = 2600, BLEND = 260, REACH = 300, GATE0 = 1230, GATE = 1300, TAU = Math.PI * 2;
export const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const hash = (a, b = 0) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
export const rng = (a, b = 0) => { let i = 0; return () => hash(a + i++ * 7919, b); };

/** Each land has its own hills, tall things, colours and tune. amp hill height, len hill length, wall canyon height, wide half width. */
export const LANDS = [
  { id: 'dunes', name: 'The Amber Dunes', amp: 6.2, len: 118, wall: 20, wide: 34, dens: 2.6, wet: 0, col: [0.86, 0.5, 0.26], hill: [0.9, 0.56, 0.32], rock: [0.62, 0.32, 0.22], zen: [0.2, 0.36, 0.56], hor: [1, 0.72, 0.42], shade: [0.42, 0.3, 0.5] },
  { id: 'mirror', name: 'The Mirror Shallows', amp: 1.1, len: 150, wall: 9, wide: 46, dens: 6, wet: 1, col: [0.62, 0.52, 0.5], hill: [0.86, 0.66, 0.58], rock: [0.4, 0.3, 0.42], zen: [0.32, 0.42, 0.68], hor: [1, 0.68, 0.6], shade: [0.42, 0.34, 0.58] },
  { id: 'grove', name: 'The Tall Grove', amp: 4.6, len: 104, wall: 13, wide: 38, dens: 2.3, wet: 0, col: [0.55, 0.56, 0.22], hill: [0.4, 0.5, 0.2], rock: [0.36, 0.24, 0.17], zen: [0.16, 0.42, 0.5], hor: [1, 0.84, 0.46], shade: [0.2, 0.34, 0.42] },
  { id: 'ruins', name: 'The Thousand Columns', amp: 3, len: 132, wall: 16, wide: 32, dens: 1, wet: 0, col: [0.84, 0.68, 0.48], hill: [0.78, 0.5, 0.36], rock: [0.9, 0.82, 0.7], zen: [0.16, 0.44, 0.56], hor: [1, 0.76, 0.5], shade: [0.34, 0.36, 0.56] },
  { id: 'ice', name: 'The Glass Fields', amp: 8.4, len: 142, wall: 24, wide: 40, dens: 1.9, wet: 0.35, col: [0.74, 0.84, 0.94], hill: [0.66, 0.8, 0.94], rock: [0.4, 0.66, 0.84], zen: [0.16, 0.26, 0.56], hor: [1, 0.68, 0.62], shade: [0.3, 0.42, 0.72] },
];

export class World {
  /** land: keep to one land (races). Without it the lands take turns. */
  constructor(seed, land = null) { this.seed = Math.floor(seed) | 0; this.only = land; this.cells = new Map(); this.p = Array.from({ length: 8 }, (_, i) => hash(this.seed, 100 + i) * TAU); this.gates = false; }
  /** Gates stand on open ground, one every GATE metres. Returns the next one at or after s. */
  gate(s) { return GATE0 + Math.max(0, Math.ceil((s - GATE0) / GATE)) * GATE; }
  /** Which land is at s: the two that meet there, and how far across. */
  land(s) { if (this.only !== null) return { a: this.only, b: this.only, t: 0 }; const n = LANDS.length, k = Math.max(0, Math.floor(s / LAND)), i = k % n, q = s - k * LAND, o = (j) => j % n; return q > LAND - BLEND ? { a: i, b: o(i + 1), t: smooth(LAND - BLEND, LAND, q) } : { a: i, b: i, t: 0 }; }
  val(s, k) { const l = this.land(s); return l.t ? mix(LANDS[l.a][k], LANDS[l.b][k], l.t) : LANDS[l.a][k]; }
  /** Middle of the channel, and its slope. */
  mid(s) { const p = this.p, e = smooth(0, 500, s); return e * (34 * Math.sin(s / 236 + p[0]) + 21 * Math.sin(s / 127 + p[1])); }
  lean(s) { return (this.mid(s + 4) - this.mid(s - 4)) / 8; }
  wide(s) { return this.val(s, 'wide') * (1 + 0.2 * Math.sin(s / 173 + this.p[2])); }
  /** Ground height. The hills roll along the way so that crests throw you and hollows catch you. */
  y(x, s) {
    const l = this.land(s), A = LANDS[l.a], B = LANDS[l.b], p = this.p; const h1 = this.hills(A, x, s), h = l.t ? mix(h1, this.hills(B, x, s), l.t) : h1;
    const u = x - this.mid(s), w = this.wide(s), d = Math.abs(u) - w; let wall = 0;
    if (d > -8) { const H = (l.t ? mix(A.wall, B.wall, l.t) : A.wall) * (0.62 + 0.38 * Math.sin(s / 61 + (u > 0 ? p[3] : p[4])) * Math.sin(s / 143 + p[5])), t = cl((d + 8) / (H * 1.5 + 10)); wall = H * t * t * (3 - 2 * t) + Math.max(0, d - 34) * 0.05 * (1 + Math.sin(s / 47 + x / 31)); }
    return h + wall;
  }
  hills(L, x, s) { const p = this.p, q = (s + x * 0.32 + 26 * Math.sin(s / 330 + p[6])) / L.len * TAU, k = 0.72 + 0.28 * Math.sin(s / 410 + p[7]); return L.amp * k * (0.5 + 0.5 * Math.sin(q + 0.45 * Math.sin(q))) * smooth(20, 160, s) + L.amp * 0.13 * Math.sin(s / 17.3 + x / 9.1) * Math.sin(x / 13.7 + p[1]); }
  slope(x, s) { return (this.y(x, s + 0.8) - this.y(x, s - 0.8)) / 1.6; }
  tilt(x, s) { return (this.y(x + 0.8, s) - this.y(x - 0.8, s)) / 1.6; }

  /** The tall things in one stretch of 60 m. k: pillar (tapering), tree (trunk and round crown), berg (wide cone), column (straight), wall (box), beam (a bar up high). */
  cell(i) {
    let c = this.cells.get(i); if (c) return c; c = { things: [], motes: [] }; this.cells.set(i, c); if (this.cells.size > 90) { const k = this.cells.keys().next().value; if (Math.abs(k - i) > 12) this.cells.delete(k); }
    if (i < 3) { if (i === 2) this.motes(c, i, rng(this.seed + i * 131, 5)); return c; }
    const s0 = i * CELL, r = rng(this.seed + i * 131, 3), l = this.land(s0 + 30), L = LANDS[hash(this.seed + i, 9) < l.t ? l.b : l.a], add = (k, u, s, o) => { const m = this.mid(s), x = m + u; c.things.push({ k, x, s, y: this.y(x, s) - 1, id: i * 100 + c.things.length, a: r() * TAU, v: r(), ...o }); };
    const open = this.gates && Math.abs(s0 + 30 - this.gate(s0 - 60)) < 75, early = smooth(0, 1500, s0), n = open ? 0 : Math.floor(L.dens * (0.7 + early * 0.65) + r()), W = this.wide(s0 + 30);
    const spot = (gap) => { for (let t = 0; t < 8; t++) { const s = s0 + r() * CELL, u = (r() * 2 - 1) * W * 0.95; if (c.things.every((o) => Math.hypot(o.x - this.mid(s) - u, o.s - s) > gap + o.r)) return [u, s]; } return null; };
    if (L.id === 'dunes') { for (let j = 0; j < n; j++) { const q = spot(11); if (q) add('pillar', ...q, { r: 1.7 + r() * 2.1, h: 15 + r() * 21 }); } if (!open && r() < 0.13) { const u = (r() - 0.5) * W * 0.7, s = s0 + 30, g = 9 + r() * 3, h = 13 + r() * 4; if (c.things.every((o) => Math.abs(o.s - s) > 12)) { add('pillar', u - g, s, { r: 2.4, h }); add('pillar', u + g, s, { r: 2.4, h }); const y = Math.max(c.things.at(-1).y, c.things.at(-2).y) + h - 1.6; add('beam', u, s, { r: g + 2.6, h: 3.2, d: 2.2, y }); } } }
    else if (L.id === 'mirror') for (let j = 0; j < n; j++) { const q = spot(7); if (q) add('pillar', ...q, { r: 0.8 + r() * 0.8, h: 20 + r() * 30 }); }
    else if (L.id === 'grove') for (let j = 0; j < n; j++) { const q = spot(13); if (q) add('tree', ...q, { r: 0.9 + r() * 0.5, h: 15 + r() * 9, c: 6.5 + r() * 4.5 }); }
    else if (L.id === 'ruins' && !open) {
      const kind = hash(this.seed + Math.floor(i / 3), 21), side = hash(this.seed + Math.floor(i / 3), 22) - 0.5;
      if (kind < 0.62) { const g = 11 + Math.abs(side) * 14; for (let j = 0; j < 4; j++) for (const d of [-1, 1]) if (r() > 0.16) add('column', side * W * 0.7 + d * g, s0 + 7.5 + j * 15, { r: 1.25, h: r() < 0.24 ? 5 + r() * 6 : 17 }); }
      else for (let j = 0; j < 2; j++) { const u = (j === (i & 1) ? -1 : 1) * W * (0.42 + r() * 0.2); add('wall', u, s0 + 14 + j * 30, { r: 7 + r() * 5, h: 9 + r() * 9, d: 1.4 }); }
    } else if (L.id === 'ice') for (let j = 0; j < n; j++) { const q = spot(16); if (q) add('berg', ...q, { r: 3.4 + r() * 4.4, h: 12 + r() * 17 }); }
    // side scenery, up on the walls
    for (const d of [-1, 1]) if (r() < 0.75) { const u = d * (W + 16 + r() * 46), s = s0 + r() * CELL; if (L.id === 'grove') add('tree', u, s, { r: 1.2, h: 13 + r() * 9, c: 7 + r() * 4 }); else if (L.id === 'ice') add('berg', u, s, { r: 5 + r() * 6, h: 14 + r() * 22 }); else if (L.id === 'ruins') add('column', u, s, { r: 1.6, h: 12 + r() * 12 }); else add('pillar', u, s, { r: 2.4 + r() * 3, h: 16 + r() * 26 }); }
    if (!open) this.motes(c, i, r); return c;
  }
  /** Drops of light, strung along a line you can ride. */
  motes(c, i, r) {
    if (r() > 0.62) return; const s0 = i * CELL + r() * 14, n = 5 + Math.floor(r() * 3), W = this.wide(s0), u0 = (r() * 2 - 1) * W * 0.62, du = (r() * 2 - 1) * 1.5;
    for (let j = 0; j < n; j++) { const s = s0 + j * 6.5, x = this.mid(s) + cl(u0 + du * j, -W * 0.8, W * 0.8); if (this.touch(c.things, x, s, 3)) continue; c.motes.push({ x, s, y: this.y(x, s) + 1.5, id: i * 100 + j }); }
  }
  touch(L, x, s, m = 0) { for (const o of L) { if (o.k === 'beam') continue; const w = o.k === 'wall' ? Math.max(0, Math.abs(x - o.x) - o.r) : 0; if (o.k === 'wall' ? Math.hypot(w, Math.max(0, Math.abs(s - o.s) - o.d)) < m : Math.hypot(x - o.x, s - o.s) < o.r + m) return o; } return null; }

  /** Half width of a thing at height q above its foot. */
  static girth(o, q) { if (q < 0 || q > o.h) return 0; const t = q / o.h; return o.k === 'pillar' ? o.r * (1 - 0.55 * t * t) : o.k === 'berg' ? o.r * (1 - t) : o.r; }
  /** How much sun reaches a point, 0 to 1. el and az are the sun's height and bearing in radians. */
  light(x, y, s, el, az) {
    if (el <= 0.012) return 0; const te = Math.tan(el) / Math.cos(az), ta = Math.tan(az); let lit = 1;
    for (const d of [3, 7, 13, 21, 31, 44, 60, 80, 104, 134, 170, 215]) { const h = y + d * te; if (h > 62) break; const g = this.y(x + d * ta, s + d) - h; if (g > -0.3) { lit = Math.min(lit, cl(-g / 0.3)); if (!lit) return 0; } }
    const far = Math.min(REACH, 62 / te), i0 = Math.floor(s / CELL), i1 = Math.floor((s + far) / CELL);
    for (let i = i0; i <= i1; i++) for (const o of this.cell(i).things) {
      const d = o.s - s; if (d < -1) continue; const dx = Math.abs(x + d * ta - o.x), q = y + d * te - o.y; let m; // m: metres of clear air beside the thing
      if (o.k === 'tree') { const cy = o.h - o.c * 0.35, dd = Math.hypot(dx, (q - cy) / 0.8); m = dd - o.c; if (q < cy) m = Math.min(m, dx - o.r); }
      else { if (dx > (o.r || 0) + 1) continue; const g = World.girth(o, q); if (!g) continue; m = dx - g; }
      if (m < 0.4) { lit = Math.min(lit, cl(m / 0.8 + 0.5)); if (!lit) return 0; }
    }
    return lit;
  }
}
