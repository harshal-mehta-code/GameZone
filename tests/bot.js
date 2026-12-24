// Runs in the page. Steers like a decent human: chase the best nearby target, avoid walls, flap when useful.
window.bot = function (wb, o = {}) {
  const g = wb.game, f = g.f, d = f.dir; let best = null, bs = 1e9; const rt = [Math.cos(f.yaw), Math.sin(f.yaw)];
  const consider = (x, y, z, w) => { const dx = x - f.x, dy = y - f.y, dz = z - f.z, q = Math.hypot(dx, dy, dz) || 1, fw = (dx * Math.sin(f.yaw) - dz * Math.cos(f.yaw)) / q; if (fw < 0.1 && w > 0.3) return; const s = (q * (1.9 - fw)) * w; if (s < bs) { bs = s; best = [dx, dy, dz, q]; } };
  for (const i of g.items) if (!i.dead) consider(i.x, i.y, i.z, i.kind === 1 ? 0.8 : 1);
  const R = g.events.find((e) => e.type === 'rings' && !e.done); if (R) { const r = R.rings[R.i]; if (r) consider(r.x, r.y, r.z, 0.5); }
  if (g.portal && !o.noPortal) { const p = g.portal; bs = 0; best = [p.x - f.x, p.y - f.y, p.z - f.z, Math.hypot(p.x - f.x, p.y - f.y, p.z - f.z)]; }
  let x = Math.sin(wb.t || 0) * 0.2, y = 0; if (best) { const yaw = Math.atan2(best[0], -best[2]), a = Math.atan2(Math.sin(yaw - f.yaw), Math.cos(yaw - f.yaw)), p = Math.asin(Math.max(-1, Math.min(1, best[1] / best[3]))); x = Math.max(-1, Math.min(1, a * 2.6)); y = Math.max(-0.8, Math.min(1, (p - f.pitch * 0.3) * 1.6)); }
  const L = 45, up = wb.world.top(f.x + d[0] * L, f.z + d[2] * L, 3); if (up > f.y - 2 && up - f.y < 45) y = 1;
  wb.t = (wb.t || 0) + 1 / 60; if (f.charge >= 2 && Math.random() < 0.02) g.flap(); if (o.clumsy) { wb.n = (wb.n || 0) + 1; if (wb.n % 16 === 1 || !wb.held) wb.held = { x: Math.max(-1, Math.min(1, x * 0.75 + (Math.random() - 0.5) * 0.9)), y: Math.max(-1, Math.min(1, y * 0.7 + (Math.random() - 0.5) * 0.6)), dive: 0 }; const h = wb.held; wb.input.read = () => h; return; } wb.input.read = () => ({ x, y, dive: 0 });
};
