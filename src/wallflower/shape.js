/** The moth's outline, in wall units, used both to draw it and to work out how well it blends in. */
const HALF = [[0, -18], [5, -16], [9, -10], [22, -21], [39, -31], [50, -29], [49, -15], [39, 0], [25, 6], [35, 13], [35, 27], [25, 35], [13, 28], [6, 17], [4, 27], [0, 32]];
const ALL = [...HALF, ...HALF.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
/** A smooth closed curve through the points, as bezier segments [c1x,c1y,c2x,c2y,x,y]. */
export const curve = ALL.map((_, i) => { const n = ALL.length, a = ALL[(i + n - 1) % n], b = ALL[i], c = ALL[(i + 1) % n], d = ALL[(i + 2) % n], k = 0.15; return [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]]; });
export const start = ALL[0];
const poly = []; { let p = start; for (const [a, b, c, d, x, y] of curve) { for (let i = 0; i < 6; i++) { const t = i / 6, u = 1 - t; poly.push([u * u * u * p[0] + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * x, u * u * u * p[1] + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * y]); } p = [x, y]; } }
const inside = (x, y) => { let on = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) on = !on; } return on; };
/** Points spread over the wings where paper and moth are compared. */
export const DOTS = []; for (let y = -32; y <= 36; y += 4) for (let x = -50; x <= 50; x += 4) if (inside(x, y)) DOTS.push([x, y]);
