// Everything that is drawn by hand: the board's inlay, the tablecloth and the faces of the coins.
const TAU = Math.PI * 2;
export const THEMES = {
  honey: { n: 'Honey', wood: '#f3c27c', ink: '#3a130a', red: '#b3141f', leaf: '#1d6b4f', frame: '#c98b62', cloth: ['#0c4a4a', '#0f5a57', '#d9a441'] },
  jade: { n: 'Jade', wood: '#c9d9a0', ink: '#12322a', red: '#c2371d', leaf: '#0d6a5a', frame: '#b08a5e', cloth: ['#4a1030', '#5a1539', '#e0a24a'] },
  indigo: { n: 'Indigo', wood: '#cfc4e6', ink: '#1c1650', red: '#c4204e', leaf: '#3340a0', frame: '#9a7a9a', cloth: ['#5b3410', '#6c3f14', '#f0c060'] },
  rose: { n: 'Rose', wood: '#f2b6a4', ink: '#4a0d2a', red: '#c0123c', leaf: '#8a1c52', frame: '#c07a6a', cloth: ['#123a5a', '#16466b', '#e8b45c'] },
  ash: { n: 'Ash', wood: '#d8d2c6', ink: '#1a1a20', red: '#d0202a', leaf: '#4a4a55', frame: '#7a6a66', cloth: ['#3a0c10', '#4a1015', '#c98a3a'] },
  midnight: { n: 'Midnight', wood: '#51618f', ink: '#f2d59a', red: '#ff4a55', leaf: '#8fd0c8', frame: '#6a5a86', cloth: ['#0a1030', '#0e163e', '#8a74c8'] },
};
const cv = (s, h = s) => { const c = document.createElement('canvas'); c.width = s; c.height = h; return c; };
export function board(wood, theme) {
  const S = 2048, M = 1.04, c = cv(S), g = c.getContext('2d'), T = THEMES[theme]; g.drawImage(wood, 0, 0, S, S); g.globalCompositeOperation = 'multiply'; g.fillStyle = T.wood; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over';
  const v = g.createRadialGradient(S / 2, S / 2, S * 0.25, S / 2, S / 2, S * 0.74); v.addColorStop(0, 'rgba(60,20,0,0)'); v.addColorStop(1, 'rgba(50,14,0,.34)'); g.fillStyle = v; g.fillRect(0, 0, S, S);
  g.translate(S / 2, S / 2); g.scale(S / 2 / M, S / 2 / M); g.lineCap = 'round'; g.lineJoin = 'round'; const line = (w, col) => { g.lineWidth = w; g.strokeStyle = col; }, circ = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } else g.stroke(); };
  const petal = (x, y, a, len, w, col, stroke) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, -len * 0.3, w, -len * 0.7, 0, -len); g.bezierCurveTo(-w, -len * 0.7, -w, -len * 0.3, 0, 0); if (col) { g.fillStyle = col; g.fill(); } if (stroke) g.stroke(); g.restore(); };
  for (let q = 0; q < 4; q++) { g.save(); g.rotate((q * Math.PI) / 2);
    // the baseline the striker stands on
    line(0.011, T.ink); g.beginPath(); g.moveTo(-0.585, 0.768); g.lineTo(0.585, 0.768); g.stroke(); line(0.005, T.ink); g.beginPath(); g.moveTo(-0.585, 0.632); g.lineTo(0.585, 0.632); g.stroke();
    for (const s of [-1, 1]) { line(0.007, T.ink); circ(s * 0.585, 0.7, 0.068, T.red); circ(s * 0.585, 0.7, 0.068); line(0.004, T.ink); circ(s * 0.585, 0.7, 0.052); }
    // a running vine along the edge
    line(0.0035, T.leaf); g.beginPath(); for (let i = 0; i <= 80; i++) { const x = -0.62 + (i / 80) * 1.24, y = 0.885 + Math.sin(i * 0.471) * 0.018; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); for (let i = 0; i < 13; i++) { const x = -0.57 + i * 0.095, u = i % 2 ? 1 : -1; petal(x, 0.885 + u * 0.004, u > 0 ? 0.5 : 2.6, 0.05, 0.014, i % 3 ? T.leaf : T.red); }
    // the arrow into the corner
    g.save(); g.rotate(-Math.PI / 4); line(0.008, T.ink); g.beginPath(); g.moveTo(0, 0.5); g.lineTo(0, 1.05); g.stroke(); g.beginPath(); g.moveTo(-0.03, 1.0); g.lineTo(0, 1.06); g.lineTo(0.03, 1.0); g.closePath(); g.fillStyle = T.ink; g.fill(); line(0.006, T.ink); g.beginPath(); g.arc(0, 0.5, 0.075, Math.PI * 0.72, Math.PI * 2.28); g.stroke(); for (const s of [-1, 1]) petal(0, 0.5, s * 0.75 , 0.06, 0.018, T.red); petal(0, 0.5, 0, 0.07, 0.018, T.leaf); g.restore(); g.restore(); }
  // the middle: a lotus inside two rings
  line(0.011, T.ink); circ(0, 0, 0.3); line(0.004, T.ink); circ(0, 0, 0.322); circ(0, 0, 0.278); for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; circ(Math.cos(a) * 0.342, Math.sin(a) * 0.342, i % 4 ? 0.004 : 0.008, i % 4 ? T.ink : T.red); }
  line(0.003, T.ink); g.globalAlpha = 0.92; for (let i = 0; i < 16; i++) petal(0, 0, (i / 16) * TAU, 0.262, 0.045, i % 2 ? T.leaf : null, true); for (let i = 0; i < 8; i++) petal(0, 0, (i / 8) * TAU, 0.2, 0.05, T.red, true); for (let i = 0; i < 8; i++) petal(0, 0, ((i + 0.5) / 8) * TAU, 0.13, 0.034, T.wood, true); g.globalAlpha = 1; circ(0, 0, 0.056, T.red); line(0.005, T.ink); circ(0, 0, 0.056);
  return c;
}
/** A repeating woven pattern of paisley and buds. */
export function cloth(theme) {
  const S = 512, c = cv(S), g = c.getContext('2d'), [a, b, gold] = THEMES[theme].cloth; g.fillStyle = a; g.fillRect(0, 0, S, S); const leaf = (x, y, r, k, col) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); g.fillStyle = col; g.beginPath(); g.moveTo(0, -60); g.bezierCurveTo(50, -40, 46, 40, 0, 44); g.bezierCurveTo(-46, 44, -46, -10, -12, -18); g.bezierCurveTo(8, -24, 14, -44, 0, -60); g.fill(); g.restore(); };
  for (const [ox, oy] of [[0, 0], [S / 2, S / 2]]) for (const dx of [0, S]) for (const dy of [0, S]) { const x = ox + dx, y = oy + dy; for (let i = 0; i < 4; i++) { const r = (i * Math.PI) / 2; leaf(x + Math.cos(r) * 62, y + Math.sin(r) * 62, r + 1.57, 0.92, b); g.globalAlpha = 0.5; leaf(x + Math.cos(r) * 62, y + Math.sin(r) * 62, r + 1.57, 0.5, gold); g.globalAlpha = 1; leaf(x + Math.cos(r) * 62, y + Math.sin(r) * 62, r + 1.57, 0.34, a); } g.fillStyle = gold; g.globalAlpha = 0.6; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.globalAlpha = 1; }
  for (const [x, y] of [[S / 2, 0], [0, S / 2], [S / 2, S], [S, S / 2]]) for (let i = 0; i < 8; i++) { g.save(); g.translate(x, y); g.rotate((i / 8) * TAU); g.fillStyle = b; g.beginPath(); g.ellipse(0, -26, 7, 18, 0, 0, TAU); g.fill(); g.restore(); }
  const id = g.getImageData(0, 0, S, S), d = id.data; for (let i = 0; i < d.length; i += 4) { const p = i / 4, x = p % S, y = (p / S) | 0, w = ((x + y * 2) % 4 < 2 ? 1.06 : 0.92) * (0.95 + Math.random() * 0.1); d[i] *= w; d[i + 1] *= w; d[i + 2] *= w; } g.putImageData(id, 0, 0); return c;
}
const crown = (g, s) => { g.beginPath(); g.moveTo(-s, s * 0.62); g.lineTo(-s * 1.12, -s * 0.42); g.lineTo(-s * 0.5, s * 0.08); g.lineTo(0, -s * 0.82); g.lineTo(s * 0.5, s * 0.08); g.lineTo(s * 1.12, -s * 0.42); g.lineTo(s, s * 0.62); g.closePath(); g.fill(); for (const [x, y] of [[-1.12, -0.5], [0, -0.95], [1.12, -0.5]]) { g.beginPath(); g.arc(x * s, y * s, s * 0.15, 0, TAU); g.fill(); } };
export const POWER_COLOR = { thump: '#d8262f', dash: '#e07a12', recall: '#0f8f7a', split: '#5a49c8', pull: '#0f78b8' };
/** The face of one coin, drawn on a clear square. */
export function face(kind, power = 'thump') {
  const S = 256, c = cv(S), g = c.getContext('2d'); g.translate(S / 2, S / 2); g.lineCap = g.lineJoin = 'round'; const ring = (r, w, col) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
  if (kind === 'queen') { ring(92, 6, '#ffd27a'); ring(78, 2, '#ffd27a'); g.fillStyle = '#ffdc8c'; crown(g, 40); g.fillStyle = '#7a0010'; for (const x of [-22, 0, 22]) { g.beginPath(); g.arc(x, 12, 5, 0, TAU); g.fill(); } }
  if (kind === 'striker' || kind === 'clone') { const col = POWER_COLOR[power]; ring(100, 9, col); ring(84, 2.5, '#2a1208'); for (let i = 0; i < 12; i++) { g.save(); g.rotate((i / 12) * TAU); g.fillStyle = i % 2 ? col : '#2a1208'; g.beginPath(); g.ellipse(0, -52, 9, 24, 0, 0, TAU); g.fill(); g.restore(); } g.fillStyle = col; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill(); ring(17, 4, '#2a1208'); }
  if (kind === 'ember') { g.strokeStyle = '#ff8a2a'; g.shadowColor = '#ff5a00'; g.shadowBlur = 18; for (let i = 0; i < 9; i++) { let a = (i / 9) * TAU, r = 14; g.lineWidth = 8; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); for (let k = 0; k < 4; k++) { a += (((i * 7 + k * 13) % 9) / 9 - 0.5) * 0.7; r += 24; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineWidth = 8 - k * 1.6; g.stroke(); } } g.fillStyle = '#ffd08a'; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill(); }
  if (kind === 'gold') { ring(94, 5, '#8a5a08'); g.fillStyle = '#8a5a08'; for (let i = 0; i < 8; i++) { g.save(); g.rotate((i / 8) * TAU); g.beginPath(); g.moveTo(0, -74); g.lineTo(13, -24); g.lineTo(-13, -24); g.fill(); g.restore(); } g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill(); }
  if (kind === 'glass' || kind === 'shard') { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 100, Math.sin(a) * 100); g.stroke(); } g.beginPath(); for (let i = 0; i < 7; i++) { const a = (i / 6) * TAU; g.lineTo(Math.cos(a) * 58, Math.sin(a) * 58); } g.stroke(); ring(104, 7, '#fff'); }
  if (kind === 'lode') { g.lineWidth = 26; for (const [s, col] of [[0, '#e0323a'], [Math.PI, '#d8dde6']]) { g.strokeStyle = col; g.beginPath(); g.arc(0, 0, 62, s + 0.25, s + Math.PI - 0.25); g.stroke(); } }
  if (kind === 'ghost') { g.fillStyle = 'rgba(235,250,255,.95)'; g.beginPath(); g.arc(0, -14, 46, Math.PI, 0); g.lineTo(46, 52); for (let i = 0; i < 4; i++) g.quadraticCurveTo(34.5 - i * 23, i % 2 ? 66 : 30, 23 - i * 23, 52); g.closePath(); g.fill(); g.fillStyle = '#20405a'; for (const x of [-17, 17]) { g.beginPath(); g.ellipse(x, -14, 8, 11, 0, 0, TAU); g.fill(); } }
  if (kind === 'stone') { g.strokeStyle = 'rgba(20,20,24,.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(-90, -20); g.lineTo(-40, 0); g.lineTo(-10, -40); g.lineTo(30, -20); g.lineTo(60, -70); g.moveTo(-10, -40); g.lineTo(-20, -90); g.moveTo(-40, 0); g.lineTo(-30, 60); g.lineTo(10, 90); g.stroke(); }
  if (kind === 'ice') { g.strokeStyle = '#fff'; g.lineWidth = 8; for (let i = 0; i < 6; i++) { g.save(); g.rotate((i / 6) * TAU); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -84); g.moveTo(-18, -70); g.lineTo(0, -50); g.lineTo(18, -70); g.moveTo(-14, -42); g.lineTo(0, -26); g.lineTo(14, -42); g.stroke(); g.restore(); } }
  return c;
}
export const HAS_FACE = new Set(['queen', 'striker', 'clone', 'ember', 'gold', 'glass', 'shard', 'lode', 'ghost', 'stone', 'ice']);
