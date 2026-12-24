/** Touch: drag anywhere to steer (floating stick), quick tap or second finger to flap. Mouse and keyboard on desktop. */
export class Input {
  constructor(el, set, on) {
    this.el = el; this.set = set; this.on = on; this.k = new Set(); this.st = null; this.mouse = null; this.x = this.y = 0; this.dive = 0; this.enabled = false; this.R = 62;
    const opt = { passive: false }; el.addEventListener('pointerdown', (e) => this.down(e), opt); addEventListener('pointermove', (e) => this.move(e), opt); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => this.up(e), opt);
    addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(); if (!this.enabled) { if (!e.repeat) on.key?.(k, e); return; } if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); if (e.repeat) return; this.k.add(k); if (k === ' ') on.flap(); if (k === 'escape' || k === 'p') on.pause(); if (/^(arrow|[wasd]$)/.test(k)) this.mouse = null; });
    addEventListener('keyup', (e) => this.k.delete(e.key.toLowerCase())); addEventListener('blur', () => this.reset());
    for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) el.addEventListener(n, (e) => e.preventDefault(), opt);
  }
  reset() { this.k.clear(); this.st = null; this.mouse = null; this.x = this.y = 0; this.on.stick?.(null); }
  down(e) {
    if (!this.enabled) return; e.preventDefault(); if (e.pointerType === 'mouse') { if (e.button === 0) this.on.flap(); return; }
    if (this.st) { this.on.flap(); this.on.used?.('flap'); return; } this.st = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), far: 0 }; this.on.stick?.(this.st);
  }
  move(e) {
    if (!this.enabled) return; if (e.pointerType === 'mouse') { this.mouse = [e.clientX, e.clientY]; return; } const s = this.st; if (!s || s.id !== e.pointerId) return; s.x = e.clientX; s.y = e.clientY; s.far = Math.max(s.far, Math.hypot(s.x - s.sx, s.y - s.sy)); const dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy); if (d > this.R * 1.15) { const k = 1 - (this.R * 1.15) / d; s.ox += dx * k; s.oy += dy * k; } this.on.stick?.(s);
  }
  up(e) { const s = this.st; if (!s || s.id !== e.pointerId) return; if (this.enabled && e.type === 'pointerup' && performance.now() - s.t < 230 && s.far < 14) { this.on.flap(); this.on.used?.('flap'); } this.st = null; this.on.stick?.(null); }
  read() {
    let x = 0, y = 0; const k = this.k, inv = this.set.invert ? -1 : 1, crv = (v) => Math.sign(v) * Math.pow(Math.min(1, Math.abs(v)), 1.35);
    if (this.st) { const s = this.st, dz = 5, f = (v) => crv((Math.max(0, Math.abs(v) - dz) * Math.sign(v)) / (this.R - dz)); x = f(s.x - s.ox); y = -f(s.y - s.oy) * inv; }
    else if (this.mouse) { const w = innerWidth / 2, h = innerHeight / 2, r = Math.min(w, h) * 0.8, f = (v) => { const a = Math.max(0, Math.abs(v) - 0.05); return Math.sign(v) * Math.min(1, Math.pow(a, 1.2)); }; x = f((this.mouse[0] - w) / r); y = -f((this.mouse[1] - h) / r) * inv; }
    if (k.has('arrowleft') || k.has('a')) x = -1; if (k.has('arrowright') || k.has('d')) x = 1; if (k.has('arrowup') || k.has('w')) y = inv; if (k.has('arrowdown') || k.has('s')) y = -inv; const q = Math.min(1.5, this.set.sens); this.x = Math.max(-1, Math.min(1, x * q)); this.y = Math.max(-1, Math.min(1, y * q)); this.dive = k.has('shift') ? 1 : 0; return this;
  }
}
