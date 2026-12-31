/** All sound is made here in code: paper, little feet and a slow kalimba. */
const SC = { meadow: [0, 2, 4, 7, 9], amber: [0, 2, 3, 7, 9], snow: [0, 2, 4, 7, 11], heather: [0, 3, 5, 7, 10], desert: [0, 2, 5, 7, 10], lagoon: [0, 2, 4, 6, 9] }, ROOT = { meadow: 55, amber: 52, snow: 57, heather: 50, desert: 53, lagoon: 54 };
export class Audio {
  constructor(set) { this.set = set; this.on = false; this.scene('meadow'); this.step = 0; this.night = 0; this.rub = 0; }
  scene(id) { this.sc = SC[id] || SC.meadow; this.root = ROOT[id] || 55; }
  /** Must be called from a tap or key press the first time. */
  unlock() { if (!this.on) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { this.build(new AC({ latencyHint: 'interactive' })); this.on = true; } catch { return; } } if (this.c.state !== 'running') this.c.resume().catch(() => {}); }
  build(c) {
    this.c = c; const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(c.destination); this.master = G(0.9, comp); this.sfx = G(this.set.sfx ? 1 : 0, this.master); this.mus = G(this.set.music ? 1 : 0, this.master);
    const len = c.sampleRate * 2, ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; } const cv = c.createConvolver(); cv.buffer = ir; cv.connect(G(0.32, this.master)); this.mus.connect(G(0.9, cv)); this.sfx.connect(G(0.3, cv));
    const nb = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (0.35 + 0.65 * Math.random() ** 6);
    const s = c.createBufferSource(), b = (this.rb = c.createBiquadFilter()); s.buffer = nb; s.loop = true; b.type = 'bandpass'; b.frequency.value = 2600; b.Q.value = 0.8; this.rg = G(0, this.sfx); s.connect(b); b.connect(this.rg); s.start(); this.next = c.currentTime + 0.2; clearInterval(this.iv); this.iv = setInterval(() => this.sched(), 80);
  }
  apply() { if (!this.on) return; const t = this.c.currentTime; this.sfx.gain.setTargetAtTime(this.set.sfx ? 1 : 0, t, 0.05); this.mus.gain.setTargetAtTime(this.set.music ? 1 : 0, t, 0.1); }
  hz(deg, oct = 0) { const s = this.sc, n = s.length; return 440 * 2 ** ((this.root + s[((deg % n) + n) % n] + 12 * (Math.floor(deg / n) + oct) - 69) / 12); }
  voice(type, f, t, a, d, v, out, f2) { const o = this.c.createOscillator(), g = this.c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + 0.05); }
  kal(f, t, v, out) { this.voice('sine', f, t, 0.004, 1.5, v, out); this.voice('sine', f * 2.76, t, 0.002, 0.22, v * 0.3, out); this.voice('triangle', f * 2, t, 0.003, 0.5, v * 0.13, out); }
  puff(t, d, f, q, v, to = f) { const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.012, d * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(this.sfx); s.start(t, Math.random()); s.stop(t + d + 0.05); }
  sched() {
    if (this.c.state !== 'running') return; const now = this.c.currentTime; if (this.next < now - 0.4) this.next = now + 0.05;
    while (this.next < now + 0.25) { const t = this.next, s = this.step++, q = s % 16, bar = Math.floor(s / 16), ch = [0, 3, 1, 4, 0, 2, 3, 1][bar % 8], o = this.night > 0.5 ? -1 : 0; this.next += 0.25 + this.night * 0.05; if (!this.set.music) continue; if (q === 0) for (const d of [0, 2, 4]) this.voice('triangle', this.hz(ch + d, o - 1), t, 0.9, 3.4, 0.024, this.mus); if (q === 0 || q === 10) this.voice('sine', this.hz(ch, -2), t, 0.02, 1.4, 0.1, this.mus); const h = Math.abs(Math.sin(Math.floor(bar / 2) * 5.1 + q * 2.9)), y = Math.abs(Math.sin(bar * 3.3 + q * 7.7)); if (q % 2 === 0 && h > 0.42) this.kal(this.hz(ch + (Math.floor(h * 23) % 6), o + 1), t + y * 0.015, 0.05 + 0.03 * y, this.mus); }
  }
  /** Paper rubbing: louder the faster it bends. */
  tick(speed, night) { if (!this.on) return; this.night = night; const t = this.c.currentTime, v = Math.min(1, speed / 6); this.rg.gain.setTargetAtTime(v * 0.3, t, 0.03); this.rb.frequency.setTargetAtTime(1500 + v * 2600, t, 0.05); }
  lift() { if (this.on) this.puff(this.c.currentTime, 0.09, 3000, 1.4, 0.18, 4200); }
  snap(k = 0) { if (!this.on) return; const t = this.c.currentTime; this.puff(t, 0.07, 1700, 0.9, 0.55, 700); this.voice('sine', 190, t, 0.002, 0.11, 0.35, this.sfx, 90); this.puff(t + 0.05, 0.12, 3800, 1, 0.09, 2200); if (k) for (let i = 0; i < Math.min(3, k); i++) this.kal(this.hz(i * 2, 1), t + 0.09 + i * 0.07, 0.12, this.sfx); }
  block() { if (!this.on) return; const t = this.c.currentTime; this.voice('sine', 130, t, 0.003, 0.14, 0.4, this.sfx, 85); this.puff(t, 0.09, 700, 1, 0.3, 400); }
  foot() { if (!this.on) return; this.puff(this.c.currentTime, 0.022, 2600 + Math.random() * 1200, 3, 0.09); }
  no() { if (!this.on) return; const t = this.c.currentTime; this.voice('triangle', 420, t, 0.01, 0.1, 0.13, this.sfx, 380); this.voice('triangle', 340, t + 0.12, 0.01, 0.15, 0.13, this.sfx, 290); }
  spot(i) { if (!this.on) return; const t = this.c.currentTime; [0, 2, 4, 5].forEach((d, k) => this.kal(this.hz(d + i, 1), t + k * 0.06, 0.17, this.sfx)); }
  tap() { if (!this.on) return; const t = this.c.currentTime; this.puff(t, 0.04, 2200, 1.5, 0.22); this.kal(this.hz(2, 1), t, 0.06, this.sfx); }
  win() { if (!this.on) return; const t = this.c.currentTime; [0, 2, 4, 5, 7, 9, 10].forEach((d, i) => this.kal(this.hz(d, 1), t + i * 0.085, 0.18, this.sfx)); for (const d of [0, 2, 4]) this.voice('triangle', this.hz(d, 0), t + 0.1, 0.2, 2.4, 0.07, this.sfx); this.puff(t, 0.9, 900, 0.6, 0.2, 4200); }
  star(i) { if (this.on) this.kal(this.hz(4 + i * 2, 2), this.c.currentTime, 0.13, this.sfx); }
  end() { if (!this.on) return; const t = this.c.currentTime; [5, 4, 2, 0].forEach((d, i) => this.kal(this.hz(d, 0), t + i * 0.2, 0.16, this.sfx)); this.puff(t, 0.7, 2400, 0.7, 0.3, 500); }
  sleep() { this.c?.suspend?.().catch(() => {}); } wake() { if (this.on) this.c.resume().catch(() => {}); }
}
