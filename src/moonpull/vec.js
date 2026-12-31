// Small vector helpers. Every place on the planet is a unit vector [x, y, z].
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Angle between two places, which on a planet of radius 1 is also the distance. */
export const ang = (a, b) => Math.acos(clamp(dot(a, b), -1, 1));
/** Unit direction along the ground from a towards b. */
export const toward = (a, b) => { const t = add(b, a, -dot(a, b)), l = len(t); return l < 1e-7 ? [0, 0, 0] : mul(t, 1 / l); };
/** The place d radians from a in ground direction t. */
export const step = (a, t, d) => norm(add(mul(a, Math.cos(d)), t, Math.sin(d)));
/** Keeps a velocity lying along the ground at p. */
export const flat = (v, p) => add(v, p, -dot(v, p));
export const slerp = (a, b, t) => { const d = ang(a, b); return d < 1e-6 ? a.slice() : step(a, toward(a, b), d * t); };
/** Longitude and latitude in degrees. [0, 0] faces the camera when a planet opens. */
export const place = (lon, lat) => { const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180; return [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; };
/** Any ground direction at p, turned by angle a. */
export const heading = (p, a) => { const u = norm(cross(Math.abs(p[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], p)), v = cross(p, u); return add(mul(u, Math.cos(a)), v, Math.sin(a)); };
export function rng(seed) { let s = seed >>> 0 || 1; const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.range = (a, b) => a + (b - a) * f(); f.int = (n) => Math.floor(f() * n); f.pick = (a) => a[Math.floor(f() * a.length)]; f.dir = () => { const z = f() * 2 - 1, a = f() * Math.PI * 2, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), z, r * Math.sin(a)]; }; return f; }
/** Smooth 3D noise in -1..1. */
export function noise3(seed) {
  const r = rng(seed), P = new Uint8Array(512), G = new Float32Array(256); for (let i = 0; i < 256; i++) { P[i] = i; G[i] = r() * 2 - 1; } for (let i = 255; i > 0; i--) { const j = r.int(i + 1), t = P[i]; P[i] = P[j]; P[j] = t; } for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const h = (x, y, z) => G[P[P[P[x & 255] + (y & 255)] + (z & 255)]], n = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * t * (t * (t * 6 - 15) + 10), u = f(x - X), v = f(y - Y), w = f(z - Z); return lerp(lerp(lerp(h(X, Y, Z), h(X + 1, Y, Z), u), lerp(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v), lerp(lerp(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), lerp(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w); };
  return (p, f = 1, o = 3) => { let s = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { s += a * n(p[0] * f + 9.1 * i, p[1] * f + 3.7 * i, p[2] * f - 5.3 * i); t += a; a *= 0.5; f *= 2.03; } return s / t; };
}
