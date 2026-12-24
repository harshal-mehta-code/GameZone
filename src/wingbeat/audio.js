/** Everything you hear is synthesised here: wind, chimes and a generative score that thickens with your flow. */
const SCALES = { nyc: [0, 3, 5, 7, 10], paris: [0, 2, 4, 7, 9], sf: [0, 2, 4, 7, 11], tokyo: [0, 2, 3, 7, 8], london: [0, 2, 3, 7, 10], dubai: [0, 1, 4, 7, 8], hk: [0, 2, 4, 7, 9], chicago: [0, 3, 5, 6, 10], singapore: [0, 2, 5, 7, 9], sydney: [0, 2, 4, 6, 9], rio: [0, 2, 4, 7, 9], barcelona: [0, 1, 4, 5, 8] };
const PROG = [[0, 5, 3, 4], [0, 3, 5, 4], [0, 4, 5, 3], [0, 2, 3, 5]];
export class Audio {
  constructor(set) { this.set = set; this.on = false; this.flow = 0; this.root = 50; this.scale = SCALES.nyc; this.step = 0; this.prog = PROG[0]; }
  /** Must be called from a tap or key press the first time. */
  unlock() {
    if (!this.on) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { this.build(new AC({ latencyHint: 'interactive' })); this.on = true; } catch { return; } }
    if (this.c.state !== 'running') this.c.resume().catch(() => {});
  }
  build(c) {
    this.c = c; const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(c.destination); this.master = G(0.9, comp); this.sfx = G(this.set.sfx ? 1 : 0, this.master); this.mus = G(this.set.music ? 0.62 : 0, this.master);
    const len = c.sampleRate * 2.6, ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); } const cv = c.createConvolver(); cv.buffer = ir; const wet = G(0.5, this.master); cv.connect(wet); this.rev = G(1, cv); this.revM = G(this.set.music ? 0.6 : 0, cv); this.revS = G(this.set.sfx ? 0.8 : 0, cv);
    const nb = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), nd = nb.getChannelData(0); let b = 0; for (let i = 0; i < nd.length; i++) { b = b * 0.96 + (Math.random() * 2 - 1) * 0.2; nd[i] = b + (Math.random() * 2 - 1) * 0.12; }
    const w = c.createBufferSource(); w.buffer = nb; w.loop = true; this.wf = c.createBiquadFilter(); this.wf.type = 'bandpass'; this.wf.frequency.value = 400; this.wf.Q.value = 0.7; this.wg = G(0, this.sfx); w.connect(this.wf); this.wf.connect(this.wg); w.start();
    const r = c.createBufferSource(); r.buffer = nb; r.loop = true; r.playbackRate.value = 1.7; const rf = c.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 1800; this.rg = G(0, this.sfx); r.connect(rf); rf.connect(this.rg); r.start();
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 900; this.lp.connect(this.mus); this.lp.connect(this.revM); this.next = c.currentTime + 0.1; clearInterval(this.iv); this.iv = setInterval(() => this.sched(), 60);
  }
  apply() { if (!this.on) return; const t = this.c.currentTime; this.sfx.gain.setTargetAtTime(this.set.sfx ? 1 : 0, t, 0.05); this.mus.gain.setTargetAtTime(this.set.music ? 0.62 : 0, t, 0.1); this.revM.gain.setTargetAtTime(this.set.music ? 0.6 : 0, t, 0.1); this.revS.gain.setTargetAtTime(this.set.sfx ? 0.8 : 0, t, 0.05); }
  city(id, seed = 0) { this.scale = SCALES[id] || SCALES.nyc; let h = 0; for (const ch of id) h = h * 31 + ch.charCodeAt(0); this.root = 45 + (Math.abs(h) % 9); this.prog = PROG[(Math.abs(h) + seed) % PROG.length]; }
  hz(deg, oct = 0) { const s = this.scale, n = s.length; return 440 * Math.pow(2, (this.root + s[((deg % n) + n) % n] + 12 * (Math.floor(deg / n) + oct) - 69) / 12); }
  voice(type, f, t, a, d, v, out, det = 0) { const o = this.c.createOscillator(), g = this.c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + 0.05); return o; }
  sched() {
    if (this.c.state !== 'running') return; const c = this.c, now = c.currentTime; if (this.next < now - 0.3) this.next = now + 0.05; if (!this.set.music || this.quiet) { this.next = Math.max(this.next, now); }
    while (this.next < now + 0.22) {
      const t = this.next, s = this.step++, bar = Math.floor(s / 16), ch = this.prog[bar % 4], fl = this.flow, q = s % 16; const spd = 0.158 - Math.min(0.03, fl * 0.005); this.next += spd; if (!this.set.music) continue;
      if (q === 0) for (const [d, k] of [[0, 1], [2, 0.8], [4, 0.7]]) { this.voice('sawtooth', this.hz(ch + d), t, 0.9, 3, 0.045 * k, this.lp, -6); this.voice('sawtooth', this.hz(ch + d), t, 0.9, 3, 0.045 * k, this.lp, 7); }
      if (q % 8 === 0 || (fl > 3 && q % 8 === 6)) this.voice('sine', this.hz(ch, -1), t, 0.02, 0.7, 0.2, this.mus);
      const pat = [0, 2, 4, 1, 3, 5, 2, 4]; if (fl > 0.6 ? q % 2 === 0 || fl > 4 : q % 4 === 0 && (bar + q) % 3) this.voice('triangle', this.hz(ch + pat[(s >> (fl > 4 ? 0 : 1)) % 8], 1 + ((s >> 4) % 4 === 3 ? 1 : 0)), t, 0.005, 0.42, 0.05 + Math.min(0.035, fl * 0.008), this.lp);
      if (fl > 1.8 && q % 4 === 0) this.kick(t, 0.32); if (fl > 2.8 && q % 4 === 2) this.hat(t, 0.05); if (fl > 5 && q % 2 === 1) this.hat(t, 0.022);
      if (fl > 3.5 && (q === 4 || q === 12)) this.hat(t, 0.1, 1600, 0.13);
    }
  }
  kick(t, v) { const o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g); g.connect(this.mus); o.start(t); o.stop(t + 0.25); }
  hat(t, v, f = 7000, d = 0.05, out = this.mus) { const s = this.c.createBufferSource(), h = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.noise; h.type = 'highpass'; h.frequency.value = f; g.gain.setValueAtTime(v * 4, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(h); h.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + 0.02); }
  whoosh(v = 0.5, f0 = 500, f1 = 2400, d = 0.35) { if (!this.ok()) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), h = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; h.type = 'bandpass'; h.Q.value = 1.2; h.frequency.setValueAtTime(f0, t); h.frequency.exponentialRampToValueAtTime(f1, t + d * 0.45); h.frequency.exponentialRampToValueAtTime(f0, t + d); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(v, t + d * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + d); s.connect(h); h.connect(g); g.connect(this.sfx); s.start(t, Math.random()); s.stop(t + d + 0.05); }
  ok() { return this.on && this.set.sfx && this.c.state === 'running'; }
  bell(deg, v = 0.12, dl = 0, oct = 1) { if (!this.ok()) return; const t = this.c.currentTime + dl, f = this.hz(deg, oct); this.voice('sine', f, t, 0.004, 0.55, v, this.sfx); this.voice('sine', f * 2.01, t, 0.003, 0.3, v * 0.35, this.revS); }
  light(combo, big) { this.bell(Math.min(combo, 24) % 15, big ? 0.17 : 0.1, 0, 1); if (big) { this.bell((combo % 15) + 2, 0.12, 0.05); this.bell((combo % 15) + 4, 0.1, 0.1); } }
  chord(up = true, v = 0.13) { [0, 2, 4, 7].forEach((d, i) => this.bell(up ? d : 7 - d, v, i * 0.075, 1)); }
  crash() { if (!this.ok()) return; const t = this.c.currentTime; this.kick2(t); this.whoosh(0.9, 1800, 200, 0.4); }
  kick2(t) { const o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.28); g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.45); }
  thunder() { if (!this.ok()) return; const c = this.c, t = c.currentTime + 0.25, s = c.createBufferSource(), h = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.5; h.type = 'lowpass'; h.frequency.setValueAtTime(700, t); h.frequency.exponentialRampToValueAtTime(80, t + 2.4); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(1.6, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 2.8); s.connect(h); h.connect(g); g.connect(this.sfx); s.start(t); s.stop(t + 3); }
  screech() { if (!this.ok()) return; const t = this.c.currentTime, o = this.voice('sawtooth', 1500, t, 0.03, 0.5, 0.07, this.revS); o.frequency.setValueAtTime(1300, t); o.frequency.linearRampToValueAtTime(2100, t + 0.12); o.frequency.exponentialRampToValueAtTime(700, t + 0.5); }
  tweet() { if (!this.ok()) return; const t = this.c.currentTime; for (let i = 0; i < 3; i++) { const o = this.voice('sine', 2200, t + i * 0.09, 0.01, 0.08, 0.07, this.revS); o.frequency.setValueAtTime(2000 + i * 300, t + i * 0.09); o.frequency.linearRampToValueAtTime(3000 + i * 200, t + i * 0.09 + 0.07); } }
  frame(speed, flow, rain, paused) { if (!this.on) return; const t = this.c.currentTime, k = Math.max(0, (speed - 20) / 80); this.flow = flow; this.wg.gain.setTargetAtTime(paused ? 0 : 0.12 + k * k * 0.75, t, 0.12); this.wf.frequency.setTargetAtTime(260 + k * 1300, t, 0.12); this.rg.gain.setTargetAtTime(paused ? 0 : rain * 0.12, t, 0.4); this.lp.frequency.setTargetAtTime(paused ? 380 : 800 + Math.min(flow, 9) * 420, t, 0.4); }
  sleep() { if (this.on && this.c.state === 'running') this.c.suspend().catch(() => {}); }
  wake() { if (this.on) this.c.resume().catch(() => {}); }
}
