/** Fingers, mouse and keys. Tells the game about taps, drags, looking round and zooming; knows nothing about paper. */
export class Input {
  constructor(el, on) {
    this.p = new Map(); this.keys = new Set(); this.mode = null; const at = (e) => [e.clientX, e.clientY];
    el.addEventListener('pointerdown', (e) => { if (e.button > 2) return; try { el.setPointerCapture(e.pointerId); } catch { /* gone already */ } this.p.set(e.pointerId, at(e)); if (this.p.size === 1) { this.from = at(e); this.t0 = e.timeStamp; this.mode = 'wait'; this.right = e.button === 2; on.down(...at(e)); } else { if (this.mode === 'fold') on.drop(false); this.mode = 'two'; this.two = null; } });
    el.addEventListener('pointermove', (e) => {
      const p = this.p.get(e.pointerId); if (!p) return; const [x, y] = at(e), dx = x - p[0], dy = y - p[1]; this.p.set(e.pointerId, [x, y]);
      if (this.p.size > 1) { const [a, b] = [...this.p.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (this.two) { on.zoom(d / this.two[0]); on.look(m[0] - this.two[1][0], m[1] - this.two[1][1]); } this.two = [d, m]; return; }
      if (this.mode === 'wait' && Math.hypot(x - this.from[0], y - this.from[1]) > 9) { this.mode = !this.right && on.grab(...this.from) ? 'fold' : 'look'; if (this.mode === 'look') { on.look(x - this.from[0], y - this.from[1]); return; } } if (this.mode === 'fold') on.pull(x, y); else if (this.mode === 'look') on.look(dx, dy);
    });
    const up = (e, ok) => { if (!this.p.delete(e.pointerId)) return; if (this.p.size) { this.two = null; return; } const m = this.mode; this.mode = null; if (m === 'fold') on.drop(ok); else if (m === 'wait' && ok && e.timeStamp - this.t0 < 600) on.tap(...at(e)); on.up(); };
    el.addEventListener('pointerup', (e) => up(e, true)); el.addEventListener('pointercancel', (e) => up(e, false)); el.addEventListener('contextmenu', (e) => e.preventDefault()); el.addEventListener('wheel', (e) => { e.preventDefault(); on.zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.004)); }, { passive: false });
    for (const t of ['touchstart', 'touchmove', 'gesturestart', 'gesturechange']) el.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (/^(Arrow|Key[WASD]$)/.test(e.code) && on.playing()) { e.preventDefault(); this.keys.add(e.code); return; } if (!e.repeat && on.key(e.code)) e.preventDefault(); }); addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => this.reset());
  }
  reset() { this.keys.clear(); this.p.clear(); this.mode = null; }
  held() { const k = (...c) => (c.some((x) => this.keys.has(x)) ? 1 : 0); return [k('ArrowLeft', 'KeyA') - k('ArrowRight', 'KeyD'), k('ArrowUp', 'KeyW') - k('ArrowDown', 'KeyS')]; }
}
