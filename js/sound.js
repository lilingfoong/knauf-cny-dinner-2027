// Every sound is synthesised, so there are no audio files to load or license.
const PENTA = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5];
export class Sound {
  constructor() { this.muted = false; this.joinN = 0; }
  unlock() {
    if (this.a) { this.a.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const a = this.a = new A(); this.out = a.createGain(); this.out.gain.value = this.muted ? 0 : 0.8;
    const c = a.createDynamicsCompressor(); this.out.connect(c).connect(a.destination);
    const n = this.noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    a.resume();
  }
  mute(m) { this.muted = m; if (this.a) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.a.currentTime, 0.03); }
  get t() { return this.a ? this.a.currentTime : 0; }
  env(g, t, v, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); }
  osc(type, f, t, d, v, f2) { if (!this.a) return; const o = this.a.createOscillator(), g = this.a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * 0.7); this.env(g, t, v, d); o.connect(g).connect(this.out); o.start(t); o.stop(t + d + 0.05); }
  noise(t, d, v, type = 'bandpass', f = 1200, q = 0.8, f2) { if (!this.a) return; const s = this.a.createBufferSource(), b = this.a.createBiquadFilter(), g = this.a.createGain(); s.buffer = this.noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); this.env(g, t, v, d); s.connect(b).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + d + 0.05); }
  drum(v = 1, at = 0) { const t = this.t + at; this.osc('sine', 165, t, 0.55, 0.95 * v, 48); this.osc('triangle', 95, t, 0.22, 0.5 * v, 60); this.noise(t, 0.07, 0.35 * v, 'lowpass', 900); }
  rim(v = 0.4, at = 0) { const t = this.t + at; this.osc('square', 880, t, 0.05, 0.12 * v, 600); this.noise(t, 0.04, 0.5 * v, 'bandpass', 2400, 3); }
  gong(v = 0.5) { const t = this.t; [98, 147.3, 211, 263, 338, 451, 587].forEach((f, i) => this.osc('sine', f * 1.02, t, 4.2 - i * 0.4, (v * 0.42) / (1 + i * 0.45), f)); this.noise(t, 1.6, 0.14 * v, 'bandpass', 2600, 0.5, 700); }
  crack(n = 1) { for (let i = 0; i < n; i++) { const t = this.t + i * 0.055 + Math.random() * 0.03; this.noise(t, 0.06, 0.5, 'highpass', 1800); this.osc('triangle', 260, t, 0.05, 0.25, 90); } }
  boom() { const t = this.t; this.osc('sine', 90, t, 0.7, 0.35, 34); this.noise(t, 0.6, 0.16, 'lowpass', 700); this.noise(t + 0.15, 0.7, 0.05, 'highpass', 4500); }
  whoosh(d = 0.8) { this.noise(this.t, d, 0.24, 'bandpass', 300, 0.9, 2600); }
  slam() { this.drum(1.1); const t = this.t; this.noise(t, 0.3, 0.4, 'lowpass', 420); this.osc('square', 210, t, 0.12, 0.08, 120); }
  pluck(f, at = 0, v = 0.2) { const t = this.t + at; this.osc('triangle', f * 1.012, t, 0.9, v, f); this.osc('sine', f * 2, t, 0.4, v * 0.35); this.osc('sine', f * 3.01, t, 0.16, v * 0.2); }
  pour(up) { this.noise(this.t, 0.85, 0.16, 'bandpass', up ? 1500 : 260, 1.4, up ? 260 : 1500); for (let i = 0; i < 5; i++) this.blip(i * 0.13 + 0.1); }
  blip(at = 0, v = 0.12) { const f = 300 + Math.random() * 420; this.osc('sine', f, this.t + at, 0.13, v, f * 2.1); }
  boing() { const t = this.t; this.osc('sine', 210, t, 0.32, 0.4, 640); this.osc('triangle', 420, t + 0.05, 0.2, 0.12, 980); }
  crown(k = 1) { [523.3, 659.3, 784, 1046.5, 1318.5].slice(0, k === 1 ? 5 : 3).forEach((f, i) => this.pluck(f * 1.5, i * 0.07, 0.17)); this.osc('sine', 2637, this.t + 0.3, 0.9, 0.05); }
  fuse() { this.noise(this.t, 0.7, 0.1, 'highpass', 5200); }
  sad() { [440, 392, 329.6].forEach((f, i) => this.osc('triangle', f, this.t + i * 0.2, 0.34, 0.2, f * 0.94)); this.blip(0.75); }
  pop() { const t = this.t; this.osc('sine', 340, t, 0.12, 0.7, 1250); this.noise(t, 0.05, 0.3, 'highpass', 2200); for (let i = 1; i < 6; i++) this.blip(i * 0.05, 0.14); }
  join() { this.blip(0, 0.24); this.pluck(PENTA[3 + (this.joinN++ % 7)], 0, 0.26); }
  lock() { this.blip(0, 0.3); }
  flip(i = 0) { this.pluck(PENTA[Math.min(10, 2 + (i % 9))], i * 0.03, 0.09); }
  count(n) { this.drum(0.8); this.boing(); this.pluck([523.3, 440, 392][3 - n] || 392, 0, 0.22); }
  go() { this.gong(0.9); this.drum(1.2); this.crack(9); }
  roll(d = 2) { let at = 0, g = 0.13; while (at < d) { this.drum(0.18 + 0.5 * (at / d), at); at += g; g = Math.max(0.055, g * 0.965); } }
  brass(f, at, d, v = 0.12) { if (!this.a) return; const t = this.t + at, o = this.a.createOscillator(), o2 = this.a.createOscillator(), b = this.a.createBiquadFilter(), g = this.a.createGain(); o.type = o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.006; b.type = 'lowpass'; b.frequency.setValueAtTime(500, t); b.frequency.linearRampToValueAtTime(2600, t + 0.09); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.04); g.gain.setValueAtTime(v, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(b); o2.connect(b); b.connect(g).connect(this.out); o.start(t); o2.start(t); o.stop(t + d); o2.stop(t + d); }
  place() { this.drum(0.8); this.boing(); [392, 523.3, 659.3].forEach((f, i) => this.brass(f, i * 0.09, 0.5, 0.08)); this.crack(4); }
  fanfare() { this.gong(1); [[392, 0], [392, 0.16], [523.3, 0.32], [659.3, 0.5], [587.3, 0.8], [659.3, 0.96], [784, 1.12], [1046.5, 1.5]].forEach(([f, at], i, a) => { const d = (a[i + 1]?.[1] ?? at + 1.6) - at; this.brass(f, at, d, 0.12); this.brass(f / 2, at, d, 0.08); }); [0, 0.32, 0.5, 0.8, 1.12, 1.5, 1.75, 2].forEach((x) => this.drum(0.9, x)); this.crack(26); }
  // Waiting-room tune: an original pentatonic phrase over a lion-dance drum pattern
  music(on) {
    clearInterval(this.loop); this.loop = 0; if (!on || !this.a) return;
    const mel = [7, 0, 5, 4, 5, 0, 3, 0, 4, 5, 7, 0, 8, 7, 5, 0, 9, 0, 8, 7, 5, 0, 4, 0, 3, 4, 5, 3, 2, 0, 3, 0], st = 60 / 116 / 2; let i = 0, next = this.t + 0.1;
    this.loop = setInterval(() => { if (this.a.state !== 'running') return; if (next < this.t - 0.5) next = this.t; while (next < this.t + 0.25) { const at = next - this.t, m = mel[i % 32]; if (m) this.pluck(PENTA[m], at, 0.1); if (i % 8 === 0) this.pluck(PENTA[0] / 2, at, 0.13); if ([0, 3, 6, 10, 12].includes(i % 16)) this.drum(0.2, at); if (i % 4 === 2) this.rim(0.12, at); i++; next += st; } }, 80);
  }
}
