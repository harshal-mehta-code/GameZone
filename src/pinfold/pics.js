/** What the pins make when a board is finished. Each is a list of [height, shape...] on a 100 by 100 square, later ones over earlier. */
const C = (x, y, r, k = r) => `M${x - r} ${y}a${r} ${k} 0 1 0 ${2 * r} 0a${r} ${k} 0 1 0 ${-2 * r} 0Z`, L = (x, y, X, Y, w) => { const d = Math.hypot(X - x, Y - y), a = ((Y - y) / d) * w, b = (-(X - x) / d) * w; return `M${x + a} ${y + b}L${x - a} ${y - b}L${X - a} ${Y - b}L${X + a} ${Y + b}Z${C(x, y, w)}${C(X, Y, w)}`; }, P = (...p) => 'M' + p.map((q) => q.join(' ')).join('L') + 'Z', star = (n, a, b) => P(...Array.from({ length: n * 2 }, (_, i) => { const t = (i * Math.PI) / n - Math.PI / 2, r = i % 2 ? b : a; return [50 + Math.cos(t) * r, 51 + Math.sin(t) * r]; }));
export const PICS = [
  { id: 'hand', name: 'Hand', d: [[1, L(36, 52, 30, 22, 6), L(47, 50, 46, 13, 6), L(58, 50, 61, 17, 6), L(68, 55, 75, 29, 5.5), L(34, 74, 15, 54, 6.5), 'M30 50L71 50Q76 74 66 90L38 90Q26 74 30 50Z']] },
  { id: 'heart', name: 'Heart', d: [[1, 'M50 88C8 58 6 20 30 16C42 15 50 26 50 32C50 26 58 15 70 16C94 20 92 58 50 88Z']] },
  { id: 'cat', name: 'Cat', d: [[1, P([18, 12], [44, 30], [20, 52]), P([82, 12], [56, 30], [80, 52]), C(50, 56, 35, 31)], [0.15, C(36, 52, 5, 7), C(64, 52, 5, 7), P([45, 64], [55, 64], [50, 70])], [0.45, L(49, 71, 41, 77, 1.6), L(51, 71, 59, 77, 1.6)]] },
  { id: 'star', name: 'Star', d: [[1, star(5, 45, 20)]] },
  { id: 'fish', name: 'Fish', d: [[1, 'M10 50C24 20 56 22 72 48L92 26L88 50L92 74L72 52C56 78 24 80 10 50Z'], [0.15, C(28, 45, 4.5)], [0.45, L(42, 36, 42, 63, 1.8)]] },
  { id: 'moon', name: 'Moon', d: [[1, 'M60 10A42 42 0 1 0 90 66A36 36 0 1 1 60 10Z', C(78, 26, 5), C(88, 42, 3)]] },
  { id: 'mushroom', name: 'Toadstool', d: [[0.7, 'M38 50L62 50Q60 74 68 90L32 90Q40 74 38 50Z'], [1, 'M8 56C10 0 90 0 92 56Q50 66 8 56Z'], [0.35, C(34, 34, 8), C(60, 26, 6.5), C(74, 44, 6)]] },
  { id: 'boat', name: 'Boat', d: [[1, 'M10 68L90 68Q82 88 66 88L34 88Q18 88 10 68Z', P([47, 10], [47, 62], [14, 62])], [0.7, P([54, 20], [54, 62], [82, 62])]] },
  { id: 'paw', name: 'Paw', d: [[1, C(50, 68, 24, 20), C(20, 46, 9, 12), C(38, 26, 9.5, 13), C(62, 26, 9.5, 13), C(80, 46, 9, 12)]] },
  { id: 'key', name: 'Key', d: [[1, C(28, 50, 21), L(46, 50, 88, 50, 5.5), L(74, 52, 74, 68, 5), L(86, 52, 86, 64, 5)], [0, C(28, 50, 9)]] },
  { id: 'cup', name: 'Cup of tea', d: [[1, C(78, 54, 15)], [0, C(77, 54, 7)], [1, 'M14 34L74 34Q74 82 54 84L34 84Q14 82 14 34Z'], [0.5, L(34, 24, 38, 10, 2.6), L(52, 24, 56, 10, 2.6)]] },
  { id: 'snail', name: 'Snail', d: [[0.7, L(20, 82, 84, 82, 7), L(82, 80, 84, 50, 7), L(82, 48, 76, 30, 2.4), L(87, 48, 92, 31, 2.4)], [1, C(42, 52, 27)], [0.4, C(43, 53, 16)], [1, C(43, 54, 8)]] },
  { id: 'tree', name: 'Tree', d: [[0.6, L(50, 70, 50, 92, 5)], [1, P([50, 6], [70, 32], [30, 32]), P([50, 20], [78, 54], [22, 54]), P([50, 38], [88, 78], [12, 78])]] },
  { id: 'duck', name: 'Duck', d: [[1, C(32, 32, 17), 'M20 44Q50 52 88 40Q90 82 52 84Q18 84 20 44Z'], [0.6, P([4, 36], [20, 26], [20, 42]), C(58, 62, 15, 9)], [0.1, C(29, 28, 3.4)]] },
  { id: 'crown', name: 'Crown', d: [[1, P([10, 30], [32, 52], [50, 16], [68, 52], [90, 30], [82, 84], [18, 84]), C(10, 28, 5), C(50, 14, 6), C(90, 28, 5)], [0.4, C(34, 70, 5), C(50, 70, 5), C(66, 70, 5)]] },
  { id: 'smile', name: 'Smile', d: [[1, C(50, 50, 42)], [0.1, C(35, 40, 6, 8), C(65, 40, 6, 8), 'M26 58Q50 92 74 58Q50 70 26 58Z']] } ];
const N = 64, MAPS = new Map();
/** The picture as heights from 0 to 1, softened so the edges slope. */
export function map(i) { let o = MAPS.get(i); if (o) return o; const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(N / 100, N / 100); for (const [v, ...s] of PICS[i].d) { x.fillStyle = `rgb(${v * 255},${v * 255},${v * 255})`; for (const d of s) x.fill(new Path2D(d)); } const D = x.getImageData(0, 0, N, N).data; o = Float32Array.from({ length: N * N }, (_, k) => (D[k * 4] / 255) * (D[k * 4 + 3] / 255)); for (let p = 0; p < 2; p++) { const q = o.slice(); for (let j = 1; j < N - 1; j++) for (let k = 1; k < N - 1; k++) { let s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) s += q[(j + a) * N + k + b]; o[j * N + k] = s / 9; } } MAPS.set(i, o); return o; }
export const at = (m, u, v) => { const i = Math.round(u * (N - 1)), j = Math.round(v * (N - 1)); return i < 0 || j < 0 || i >= N || j >= N ? 0 : m[j * N + i]; };
