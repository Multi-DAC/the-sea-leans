// A soft sea and a few bells. Quiet on purpose: there may be a baby on somebody's lap.
const NOTE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
export class Sound {
  constructor() { this.on = true; }
  wake() { try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; if (!this.a) { const a = this.a = new A(), n = a.sampleRate * 4, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); let s = 0; for (let i = 0; i < n; i++) { s = .985 * s + .015 * (Math.random() * 2 - 1); d[i] = s * 7; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[n - 4000 + i] * (1 - i / 4000);
      const src = a.createBufferSource(); src.buffer = b; src.loop = true; src.loopEnd = 4 - 4000 / a.sampleRate; this.f = a.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 420; this.g = a.createGain(); this.g.gain.value = 0; this.out = a.createGain(); this.out.gain.value = this.on ? .8 : 0; src.connect(this.f).connect(this.g).connect(this.out).connect(a.destination); src.start(); } this.a.resume(); } catch { this.a = null; } }
  sea(m) { if (!this.a) return; const t = this.a.currentTime, k = Math.min(1, m / 130); this.g.gain.setTargetAtTime(.05 + .24 * k, t, .3); this.f.frequency.setTargetAtTime(380 + 900 * k, t, .3); }
  bell(i, when = 0, v = .16) { if (!this.a) return; const a = this.a, t = a.currentTime + when; for (const [h, g] of [[1, 1], [2, .3], [3.01, .1]]) { const o = a.createOscillator(), e = a.createGain(); o.frequency.value = NOTE[i % 8] * h; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * g, t + .012); e.gain.exponentialRampToValueAtTime(.0004, t + 2.1 / h); o.connect(e).connect(this.out); o.start(t); o.stop(t + 2.2); } }
  chord() { [0, 2, 3, 5].forEach((n, i) => this.bell(n, i * .13, .13)); }
  toggle() { this.on = !this.on; if (this.a) this.out.gain.setTargetAtTime(this.on ? .8 : 0, this.a.currentTime, .05); return this.on; }
  hush(q) { if (this.a) q ? this.a.suspend() : this.a.resume(); }
}
