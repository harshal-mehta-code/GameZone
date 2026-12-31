/** Phone: drag anywhere to steer, hold the sun button (or a second finger anywhere) to burn. Desktop: A and D or arrows, Space to burn, or hold the mouse. */
export class Input {
  constructor(el, btn, on) {
    this.on = on; this.k = new Set(); this.enabled = false; this.st = null; this.b = new Set(); this.steer = 0; this.R = 62; const opt = { passive: false }; el.addEventListener('pointerdown', (e) => this.down(e), opt); btn.addEventListener('pointerdown', (e) => { e.preventDefault(); on.touch?.(); if (this.enabled) this.b.add(e.pointerId); }, opt); addEventListener('pointermove', (e) => this.move(e), opt); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => this.up(e), opt);
    addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(); if (!this.enabled) { if (!e.repeat) on.key?.(k, e); return; } if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); if (e.repeat) return; this.k.add(k); on.mode?.(true); if (k === 'escape' || k === 'p') on.pause(); });
    addEventListener('keyup', (e) => this.k.delete(e.key.toLowerCase())); addEventListener('blur', () => this.reset()); for (const t of [el, btn]) for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) t.addEventListener(n, (e) => e.preventDefault(), opt);
  }
  reset() { this.k.clear(); this.b.clear(); this.st = null; this.steer = 0; this.on.knob?.(null); }
  down(e) { this.on.touch?.(); if (!this.enabled) return; e.preventDefault(); if (e.pointerType === 'mouse') { this.b.add(e.pointerId); return; } this.on.mode?.(false); if (this.st) { this.b.add(e.pointerId); return; } this.st = { id: e.pointerId, ox: e.clientX, x: e.clientX, y: e.clientY }; this.on.knob?.(this.st); }
  move(e) { const s = this.st; if (!s || s.id !== e.pointerId) return; s.x = e.clientX; const d = s.x - s.ox; if (Math.abs(d) > this.R) s.ox = s.x - Math.sign(d) * this.R; this.on.knob?.(s); }
  up(e) { this.b.delete(e.pointerId); if (this.st?.id === e.pointerId) { this.st = null; this.on.knob?.(null); } }
  read(dt) { const k = this.k, h = (...a) => a.some((c) => k.has(c)); let t = 0; if (this.st) { const d = (this.st.x - this.st.ox) / this.R; t = Math.sign(d) * Math.max(0, Math.abs(d) - 0.05) / 0.95; } if (h('a', 'arrowleft')) t -= 1; if (h('d', 'arrowright')) t += 1; t = Math.max(-1, Math.min(1, t)); this.steer += (t - this.steer) * Math.min(1, dt * (this.st ? 22 : 11)); return this; }
  get hold() { return this.b.size > 0 || [' ', 'shift', 'w', 'arrowup', 'enter'].some((c) => this.k.has(c)); }
}
