/** All sound is made here in code: a slow music box, a quiet hum while you turn, and small wooden noises. */
const SC = { wood: [0, 2, 3, 7, 9], sea: [0, 2, 4, 7, 9], grass: [0, 2, 5, 7, 9], town: [0, 2, 3, 7, 8], peaks: [0, 2, 3, 5, 10], sky: [0, 2, 4, 6, 9], stage: [0, 2, 3, 7, 10], ruins: [0, 1, 4, 7, 8], snow: [0, 2, 4, 7, 11], night: [0, 3, 5, 7, 10] }, ROOT = { wood: 50, sea: 48, grass: 52, town: 45, peaks: 47, sky: 53, stage: 50, ruins: 46, snow: 55, night: 45 };
export class Audio {
  constructor(set) { this.set = set; this.on = false; this.scene('wood'); this.step = 0; this.hurry = 0; this.busy = 0; }
  scene(id) { this.sc = SC[id] || SC.wood; this.root = ROOT[id] || 50; }
  /** Must be called from a tap or key press the first time. */
  unlock() { if (!this.on) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { this.build(new AC({ latencyHint: 'interactive' })); this.on = true; } catch { return; } } if (this.c.state !== 'running') this.c.resume().catch(() => {}); }
  build(c) {
    this.c = c; const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, comp = c.createDynamicsCompressor(); comp.threshold.value = -15; comp.ratio.value = 4; comp.connect(c.destination); this.master = G(0.9, comp); this.sfx = G(this.set.sfx ? 1 : 0, this.master); this.mus = G(this.set.music ? 1 : 0, this.master);
    const len = c.sampleRate * 2.8, ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); } const cv = c.createConvolver(); cv.buffer = ir; cv.connect(G(0.42, this.master)); this.revM = G(0.9, cv); this.mus.connect(this.revM); this.revS = G(0.55, cv); this.sfx.connect(this.revS);
    const nb = (this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // the hum of a turning tangle
    this.dl = c.createBiquadFilter(); this.dl.type = 'lowpass'; this.dl.frequency.value = 300; this.dg = G(0, this.sfx); this.dl.connect(this.dg); this.dr = [1, 1.004, 1.41, 2.03].map((k) => { const o = c.createOscillator(); o.type = k > 1.9 ? 'sine' : 'triangle'; o.frequency.value = 130 * k; const g = G(k > 1.9 ? 0.3 : 0.5, this.dl); o.connect(g); o.start(); return o; }); this.next = c.currentTime + 0.2; clearInterval(this.iv); this.iv = setInterval(() => this.sched(), 70);
  }
  apply() { if (!this.on) return; const t = this.c.currentTime; this.sfx.gain.setTargetAtTime(this.set.sfx ? 1 : 0, t, 0.05); this.mus.gain.setTargetAtTime(this.set.music ? 1 : 0, t, 0.1); }
  hz(deg, oct = 0) { const s = this.sc, n = s.length; return 440 * 2 ** ((this.root + s[((deg % n) + n) % n] + 12 * (Math.floor(deg / n) + oct) - 69) / 12); }
  voice(type, f, t, a, d, v, out) { const o = this.c.createOscillator(), g = this.c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + 0.05); }
  box(f, t, v, out) { this.voice('sine', f, t, 0.003, 1.9, v, out); this.voice('sine', f * 3.01, t, 0.002, 0.5, v * 0.28, out); this.voice('sine', f * 5.4, t, 0.001, 0.14, v * 0.14, out); }
  puff(t, d, f, q, v, type = 'bandpass', to = f) { const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.02, d * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(this.sfx); s.start(t, Math.random() * 0.8); s.stop(t + d + 0.05); }
  sched() {
    if (this.c.state !== 'running') return; const now = this.c.currentTime; if (this.next < now - 0.4) this.next = now + 0.05;
    while (this.next < now + 0.25) { const t = this.next, s = this.step++, q = s % 16, bar = Math.floor(s / 16), ch = [0, 3, 1, 4][bar % 4]; this.next += 0.27 - this.hurry * 0.11; if (!this.set.music) continue; if (q === 0) for (const d of [0, 2, 4]) this.voice('triangle', this.hz(ch + d, -1), t, 1.3, 3.2, 0.03, this.mus); if (q % 8 === 0) this.voice('sine', this.hz(ch, -2), t, 0.03, 2.2, 0.09, this.mus); const h = Math.abs(Math.sin((bar % 8) * 7.3 + q * 3.7)); if (q % 2 === 0 && h > (this.hurry > 0.3 ? 0.3 : 0.56)) this.box(this.hz(ch + Math.floor(h * 17) % 7, 1), t + h * 0.012, 0.045 + 0.03 * h, this.mus); }
  }
  /** A quiet hum while something is being turned. It never changes with how close you are. */
  tick(busy, dt) { if (!this.on) return; this.busy += ((busy ? 1 : 0) - this.busy) * Math.min(1, dt * (busy ? 9 : 2.2)); const t = this.c.currentTime, b = this.hz(0, -1); this.dg.gain.setTargetAtTime(this.busy * 0.06, t, 0.06); this.dl.frequency.setTargetAtTime(420, t, 0.08); this.dr.forEach((o, i) => o.frequency.setTargetAtTime(b * [1, 1.004, 1.5, 2.001][i], t, 0.1)); }
  click() { if (!this.on) return; const t = this.c.currentTime; this.puff(t, 0.035, 1300, 5, 0.10); this.voice('sine', 430, t, 0.001, 0.04, 0.05, this.sfx); }
  tap() { if (!this.on) return; const t = this.c.currentTime; this.puff(t, 0.05, 1400, 3, 0.14); this.voice('sine', 520, t, 0.001, 0.06, 0.08, this.sfx); }
  lock() { if (!this.on) return; const t = this.c.currentTime; [0, 2, 4].forEach((d, i) => this.box(this.hz(d, 1), t + i * 0.07, 0.16, this.sfx)); this.voice('sine', 95, t, 0.003, 0.22, 0.4, this.sfx); }
  solve(streak = 0) { if (!this.on) return; const t = this.c.currentTime; this.voice('sine', this.hz(0, -2), t, 0.004, 1.2, 0.4, this.sfx); [0, 2, 4, 5, 7, 9, 10].forEach((d, i) => this.box(this.hz(d + Math.min(streak, 4), 1), t + 0.06 + i * 0.075, 0.15, this.sfx)); for (const d of [0, 2, 4]) this.voice('triangle', this.hz(d, 0), t + 0.05, 0.25, 2.6, 0.07, this.sfx); this.puff(t, 1.1, 500, 0.8, 0.13, 'bandpass', 3800); }
  match() { if (!this.on) return; const t = this.c.currentTime; this.puff(t, 0.16, 2600, 1, 0.3, 'highpass'); this.puff(t + 0.13, 0.8, 1500, 0.6, 0.26, 'bandpass', 380); }
  gust() { if (!this.on) return; this.puff(this.c.currentTime, 0.7, 260, 0.9, 0.22, 'bandpass', 900); }
  out() { if (!this.on) return; const t = this.c.currentTime; this.puff(t, 1.1, 1200, 0.7, 0.28, 'bandpass', 180); [4, 2, 0].forEach((d, i) => this.box(this.hz(d, 0), t + 0.3 + i * 0.32, 0.14, this.sfx)); }
  beat() { if (!this.on) return; const t = this.c.currentTime; this.voice('sine', 70, t, 0.004, 0.16, 0.42, this.sfx); this.voice('sine', 62, t + 0.17, 0.004, 0.16, 0.28, this.sfx); }
  sleep() { this.c?.suspend?.().catch(() => {}); } wake() { if (this.on) this.c.resume().catch(() => {}); }
}
