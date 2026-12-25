'use strict';
// ───────── 音：ぜんぶ その場で合成（心音・呼吸・おなかの音・くしゃみ・せき・針の音など） ─────────
const Snd = {
  ctx: null, vol: 0.8, on: true,
  start() {
    if (this.ctx) { this.ctx.resume && this.ctx.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; let c; try { c = this.ctx = new A(); } catch (e) { return; }
    this.out = c.createGain(); this.out.gain.value = this.on ? this.vol : 0; const cp = c.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; this.out.connect(cp); cp.connect(c.destination);
    const n = c.sampleRate * 3, b = this.nb = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; l = l * 0.97 + w * 0.03; d[i] = w * 0.35 + l * 3.2; }
    // 体の中のこもった ひびき
    const L = c.sampleRate * 1.3 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); let s = 0; for (let i = 0; i < L; i++) { s = s * 0.72 + (Math.random() * 2 - 1) * 0.28; q[i] = s * Math.pow(1 - i / L, 3.2) * 1.6; } }
    this.rv = c.createConvolver(); this.rv.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.5; this.rv.connect(rg); rg.connect(this.out); this.bus = c.createGain(); this.bus.connect(this.out); this.bus.connect(this.rv);
    // ずっと鳴る音：息（風）・水・自分の息
    this.wind = this.loop('bandpass', 420, 0.8); this.water = this.loop('lowpass', 210, 0.7); this.gas = this.loop('bandpass', 1500, 1.4); this.hum = this.loop('lowpass', 90, 0.6); this.hum.g.gain.value = 0.10;
  },
  setOn(v) { this.on = v; if (this.out) this.out.gain.setTargetAtTime(v ? this.vol : 0, this.ctx.currentTime, 0.05); },
  loop(type, f, q) { const c = this.ctx, s = c.createBufferSource(); s.buffer = this.nb; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.bus); s.start(0, Math.random() * 2); return { b, g }; },
  noise(t, dur, type, f0, f1, q, g, at = 0.01) { if (!this.ctx) return; const c = this.ctx, T = c.currentTime + t, s = c.createBufferSource(); s.buffer = this.nb; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, T); b.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), T + dur); const a = c.createGain(); a.gain.setValueAtTime(0.0001, T); a.gain.exponentialRampToValueAtTime(g, T + at); a.gain.exponentialRampToValueAtTime(0.0001, T + dur); s.connect(b); b.connect(a); a.connect(this.bus); s.start(T, Math.random() * 2); s.stop(T + dur + 0.05); },
  tone(t, dur, type, f0, f1, g, at = 0.005) { if (!this.ctx) return; const c = this.ctx, T = c.currentTime + t, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 10), T + dur); const a = c.createGain(); a.gain.setValueAtTime(0.0001, T); a.gain.exponentialRampToValueAtTime(g, T + at); a.gain.exponentialRampToValueAtTime(0.0001, T + dur); o.connect(a); a.connect(this.bus); o.start(T); o.stop(T + dur + 0.05); },
  // 体ごしに聞こえる宿主の声（母音のひびきを通す）
  voice(syl, base = 118, g = 0.5) {
    if (!this.ctx) return; const c = this.ctx, F = { a: [730, 1150], i: [290, 2200], u: [330, 1250], e: [500, 1850], o: [480, 850] }; let T = c.currentTime + 0.05; const o = c.createOscillator(); o.type = 'sawtooth'; const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), lp = c.createBiquadFilter(), a = c.createGain(); f1.type = f2.type = 'bandpass'; f1.Q.value = 6; f2.Q.value = 9; lp.type = 'lowpass'; lp.frequency.value = 900; a.gain.value = 0; o.connect(f1); o.connect(f2); f1.connect(a); f2.connect(a); a.connect(lp); lp.connect(this.bus);
    syl.forEach(([v, d, p], i) => { const f = F[v] || F.a, q = base * (p || 1) * (1 + 0.03 * Math.sin(i * 2)); o.frequency.setTargetAtTime(q, T, 0.03); f1.frequency.setTargetAtTime(f[0], T, 0.025); f2.frequency.setTargetAtTime(f[1], T, 0.025); a.gain.setTargetAtTime(v === '-' ? 0 : g, T, 0.02); a.gain.setTargetAtTime(g * 0.35, T + d * 0.8, 0.03); T += d; }); a.gain.setTargetAtTime(0, T, 0.05); o.start(); o.stop(T + 0.4);
  },
  heart(g) { this.tone(0, 0.16, 'sine', 62, 34, 0.55 * g); this.noise(0, 0.10, 'lowpass', 130, 60, 0.8, 0.30 * g); this.tone(0.29, 0.10, 'sine', 84, 48, 0.32 * g); },
  shot() { this.noise(0, 0.16, 'bandpass', 2600, 500, 1.2, 0.5, 0.002); this.tone(0, 0.12, 'triangle', 480, 120, 0.30); this.noise(0.03, 0.4, 'highpass', 1800, 900, 0.5, 0.06); },
  stab() { this.noise(0, 0.11, 'lowpass', 900, 160, 1.5, 0.9, 0.002); this.tone(0, 0.18, 'sine', 170, 48, 0.6); this.noise(0.05, 0.25, 'bandpass', 420, 260, 5, 0.32); },
  clink() { for (const f of [2300, 3480, 5120]) this.tone(0, 0.5, 'sine', f, f * 0.995, 0.07); },
  scrub() { this.noise(0, 0.12, 'bandpass', rnd(1500, 2300), 1100, 2, 0.16, 0.02); },
  coin() { this.tone(0, 0.09, 'sine', 1180, 1180, 0.16); this.tone(0.08, 0.35, 'sine', 1760, 1760, 0.16); },
  find() { this.tone(0, 0.12, 'sine', 880, 880, 0.10); this.tone(0.10, 0.12, 'sine', 1110, 1110, 0.10); this.tone(0.20, 0.45, 'sine', 1320, 1320, 0.11); },
  hurt() { this.noise(0, 0.22, 'lowpass', 700, 130, 1, 0.8, 0.003); this.tone(0, 0.2, 'square', 130, 60, 0.10); },
  bubble() { const f = rnd(420, 1100); this.tone(0, 0.09, 'sine', f, f * 1.9, 0.07); },
  splash(g = 1) { this.noise(0, 0.5, 'bandpass', 900, 300, 0.7, 0.55 * g, 0.01); for (let i = 0; i < 5; i++) { const f = rnd(200, 700); this.tone(0.05 + i * 0.06, 0.1, 'sine', f, f * 1.7, 0.12 * g); } },
  gurgle(g = 1) { let t = 0; for (let i = 0; i < 9; i++) { const f = rnd(70, 210); this.tone(t, rnd(0.09, 0.22), 'sine', f, f * rnd(1.2, 1.9), 0.30 * g, 0.03); this.noise(t, 0.16, 'bandpass', f * 3, f * 4.4, 6, 0.18 * g, 0.03); t += rnd(0.06, 0.17); } },
  chew() { this.noise(0, 0.10, 'bandpass', 1900, 700, 0.8, 0.7, 0.004); for (let i = 0; i < 6; i++) this.noise(rnd(0.10), 0.03, 'highpass', 1500, 900, 1, rnd(0.2, 0.55), 0.001); this.tone(0, 0.12, 'sine', 120, 55, 0.6); },
  gulp() { this.tone(0, 0.14, 'sine', 230, 80, 0.6, 0.02); this.noise(0.10, 0.22, 'bandpass', 480, 170, 3, 0.7, 0.03); this.tone(0.26, 0.2, 'sine', 90, 170, 0.55, 0.05); this.noise(0.44, 0.3, 'lowpass', 300, 120, 2, 0.35, 0.05); },
  inhale(d = 1.6) { this.noise(0, d, 'bandpass', 380, 1500, 0.9, 0.75, d * 0.8); },
  sneeze() { this.noise(0, 0.75, 'bandpass', 2600, 420, 0.5, 1.7, 0.012); this.noise(0, 1.0, 'lowpass', 1200, 110, 0.6, 1.5, 0.015); this.voice([['a', 0.10, 1.5], ['u', 0.32, 1.1]], 150, 1.0); },
  cough() { this.noise(0, 0.24, 'bandpass', 1500, 380, 0.6, 1.6, 0.006); this.tone(0, 0.2, 'sawtooth', 190, 90, 0.35); this.noise(0.05, 0.4, 'lowpass', 700, 130, 0.8, 1.0, 0.02); },
  retch() { this.voice([['o', 0.28, 0.9], ['e', 0.5, 0.75]], 105, 1.1); this.noise(0, 0.8, 'lowpass', 420, 130, 2, 0.9, 0.12); },
  pop() { this.tone(0, 0.5, 'sine', 48, 30, 1.0, 0.01); this.noise(0, 0.08, 'lowpass', 2400, 400, 1, 1.0, 0.002); },
  rub() { this.noise(0, 0.42, 'bandpass', 520, 900, 1.2, 0.9, 0.15); this.noise(0.05, 0.3, 'highpass', 2600, 1700, 0.7, 0.35, 0.1); },
  step(k, f) { this.noise(0, 0.07, 'lowpass', rnd(420, 700), 170, 2, f ? 0.16 : 0.10, 0.004); this.noise(0.03, 0.06, 'bandpass', rnd(900, 1500), 600, 3, 0.05, 0.01); },
  jump() { this.noise(0, 0.14, 'bandpass', 420, 1100, 2, 0.22, 0.01); this.tone(0, 0.12, 'sine', 190, 330, 0.12); },
  land() { this.noise(0, 0.16, 'lowpass', 520, 120, 1.4, 0.45, 0.003); },
  breath() { this.noise(0, 0.7, 'bandpass', 700, 1900, 1, 0.35, 0.4); },
  pop2() { this.tone(0, 0.10, 'sine', 620, 210, 0.35); this.noise(0, 0.12, 'bandpass', 1700, 600, 2, 0.4, 0.002); },
  shrink(d) { this.tone(0, 1.1, 'sine', d ? 760 : 170, d ? 170 : 760, 0.18, 0.05); this.tone(0.05, 1.1, 'triangle', d ? 1140 : 255, d ? 255 : 1140, 0.07, 0.05); },
  zap() { for (let i = 0; i < 4; i++) this.noise(i * 0.05, 0.05, 'highpass', rnd(2400, 5200), 1500, 3, 0.3, 0.001); this.tone(0, 0.2, 'square', 1700, 90, 0.05); },
  alarm() { for (let i = 0; i < 3; i++) { this.tone(i * 0.26, 0.14, 'square', 740, 740, 0.05); } },
  tick(o) { // o：wind 0..1, water 0..1, inhale -1..1（自分の息）
    if (!this.ctx) return; const t = this.ctx.currentTime, k = 0.09; this.wind.g.gain.setTargetAtTime(o.wind * 0.55, t, k); this.wind.b.frequency.setTargetAtTime(300 + o.wind * 700, t, k); this.water.g.gain.setTargetAtTime(o.water * 0.5, t, 0.2); this.gas.g.gain.setTargetAtTime(Math.max(0, o.gas) * 0.055, t, 0.06); this.gas.b.frequency.setTargetAtTime(o.gas2 ? 700 : 1900, t, 0.05); this.out.gain.setTargetAtTime(this.on ? this.vol : 0, t, 0.05);
  },
};
