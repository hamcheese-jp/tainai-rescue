'use strict';
// ───────── 主人公：探検服の ふつうの人。体の式から網を作り、骨で動かす ─────────
// 立った姿勢・単位は m（身長1.78m）で作り、画面の中では いつも高さ 2 にして使う。+z が正面、+x が左手がわ
const OUTFIT = [
  { name: '探検服', price: 0, c: [[0.46, 0.33, 0.17], [0.075, 0.075, 0.045], [0.02, 0.27, 0.30], [0.80, 0.46, 0.03]] },
  { name: '白衣', price: 300, c: [[0.80, 0.82, 0.82], [0.04, 0.07, 0.13], [0.05, 0.22, 0.42], [0.82, 0.83, 0.82]] },
  { name: 'レスキュー', price: 600, c: [[0.80, 0.16, 0.02], [0.05, 0.055, 0.07], [0.06, 0.06, 0.07], [0.82, 0.82, 0.80]] },
  { name: '夜の探検', price: 1000, c: [[0.035, 0.045, 0.07], [0.02, 0.022, 0.028], [0.45, 0.03, 0.03], [0.05, 0.06, 0.07]] },
];
const Hero = {
  K: 2 / 1.78, C: [0, 1.02, 0], bones: new Float32Array(19 * 16), meshes: [], fit: 0, dirt: 0, fade: 1, ph: 0, inc: 0.1, recoil: 0, sw: 0, air: 0,
  J: { sh: [0.180, 1.40, -0.01], el: [0.285, 1.165, -0.01], wr: [0.375, 0.945, 0.015], hip: [0.095, 0.93, 0], kn: [0.105, 0.51, 0.01], an: [0.11, 0.09, -0.015], neck: [0, 1.46, -0.01] },

  // 材料：0シャツ 1リュック 2黒い装備 3金具 6肌 7ライト 8ロープ 9ズボン 10くつ 11ヘルメット 12髪
  parts() {
    const c = (a, b) => (x, y, z) => S.cone(x, y, z, a, b), e = (...q) => (x, y, z) => S.ell(x, y, z, ...q), b = (...q) => (x, y, z) => S.box(x, y, z, ...q), m = f => (x, y, z) => f(Math.abs(x), y, z), J = this.J, P = (p, r) => [...p, r];
    const wr = (f, a, k) => (x, y, z) => f(x, y, z) + a * NZ(x * k, y * k * 1.7, z * k); // 布のしわ
    return [
      [0, 0.05, wr(e(0, 1.28, 0.0, 0.165, 0.20, 0.118), 0.010, 9)], [0, 0.05, wr(e(0, 1.09, 0.004, 0.148, 0.16, 0.106), 0.012, 10)], [0, 0.04, m(c([0.02, 1.415, -0.015, 0.058], P([0.165, 1.395, -0.01], 0.060)))], [0, 0.015, (x, y, z) => { const d = Math.hypot(x, z * 1.05) - 0.068; return Math.hypot(d, Math.max(Math.abs(y - 1.475 + z * 0.25) - 0.018, 0)) - 0.011; }],
      [0, 0.03, wr(m(c(P(J.sh, 0.063), P(J.el, 0.049))), 0.006, 14)], [0, 0.012, wr(m(c([0.283, 1.168, -0.01, 0.052], [0.313, 1.095, -0.003, 0.050])), 0.004, 18)], [6, 0.02, m(c([0.30, 1.12, -0.004, 0.040], P(J.wr, 0.026)))],
      [2, 0.012, m(c([0.378, 0.935, 0.016, 0.029], [0.398, 0.875, 0.022, 0.033]))], [2, 0.010, m(c([0.400, 0.88, 0.02, 0.026], [0.412, 0.81, 0.035, 0.017]))], [2, 0.010, m(c([0.380, 0.91, 0.03, 0.017], [0.368, 0.85, 0.062, 0.012]))],
      [9, 0.05, wr(e(0, 0.965, -0.008, 0.160, 0.105, 0.118), 0.006, 12)], [9, 0.04, m(e(0.075, 0.925, -0.05, 0.085, 0.09, 0.075))], [9, 0.03, wr(m(c(P(J.hip, 0.095), P(J.kn, 0.068))), 0.009, 11)], [9, 0.02, wr(m(c(P(J.kn, 0.068), [0.11, 0.22, -0.012, 0.062])), 0.009, 13)], [9, 0.010, m(b(0.180, 0.70, 0.004, 0.018, 0.070, 0.052, 0.010))],
      [10, 0.015, m(c([0.11, 0.25, -0.014, 0.060], [0.11, 0.10, -0.016, 0.052]))], [10, 0.03, m(c([0.11, 0.062, -0.045, 0.050], [0.118, 0.045, 0.105, 0.043]))], [2, 0.006, m((x, y, z) => S.box(x, y, z, 0.115, 0.012, 0.03, 0.050, 0.016, 0.135, 0.014))],
      [6, 0.03, c([0, 1.43, -0.01, 0.055], [0, 1.54, 0.0, 0.052])], [6, 0.03, e(0, 1.640, 0.0, 0.076, 0.108, 0.092)], [6, 0.03, e(0, 1.575, 0.030, 0.054, 0.052, 0.058)], [6, 0.014, c([0, 1.655, 0.088, 0.008], [0, 1.622, 0.104, 0.013])], [6, 0.02, m(e(0.030, 1.672, 0.078, 0.026, 0.010, 0.014))], [6, 0.008, m(e(0.079, 1.632, -0.005, 0.010, 0.030, 0.020))], [12, 0.02, e(0, 1.655, -0.022, 0.084, 0.098, 0.088)],
      [11, 0.006, (x, y, z) => Math.max(S.ell(x, y, z, 0, 1.685, -0.004, 0.112, 0.108, 0.130), 1.690 - y + z * 0.10)], [11, 0.006, (x, y, z) => { const q = Math.hypot(x / 0.120, (z - 0.004) / 0.146) - 1; return Math.hypot(Math.max(q * 0.13, 0), Math.max(Math.abs(y - 1.690 - z * 0.10) - 0.003, 0)) - 0.006; }],
      [2, 0.004, b(0, 1.742, 0.118, 0.030, 0.021, 0.018, 0.008)], [7, 0.001, c([0, 1.742, 0.130, 0.017], [0, 1.742, 0.142, 0.016])], [2, 0.004, (x, y, z) => { const d = Math.hypot(x / 0.106, (z + 0.004) / 0.124) - 1; return Math.hypot(d * 0.11, Math.max(Math.abs(y - 1.735 + z * 0.02) - 0.010, 0)) - 0.006; }],
      [1, 0.012, wr(b(0, 1.235, -0.180, 0.135, 0.190, 0.075, 0.050), 0.008, 9)], [1, 0.010, b(0, 1.150, -0.262, 0.095, 0.085, 0.030, 0.026)], [1, 0.010, c([-0.120, 1.440, -0.185, 0.036], [0.120, 1.440, -0.185, 0.036])], [2, 0.006, m((x, y, z) => { const d = Math.hypot(Math.hypot((y - 1.28) / 0.175, (z + 0.035) / 0.158) * 0.16 - 0.16, 0); return Math.hypot(d, Math.max(Math.abs(x - 0.112) - 0.018, 0)) - 0.007 + (y < 1.09 ? 0.1 : 0); })],
      [2, 0.008, (x, y, z) => { const d = Math.hypot(x / 1.36, z + 0.004) - 0.119; return Math.hypot(d, Math.max(Math.abs(y - 1.010) - 0.018, 0)) - 0.009; }], [3, 0.004, b(0, 1.010, 0.124, 0.022, 0.017, 0.006, 0.004)], [2, 0.008, b(-0.150, 0.975, 0.055, 0.026, 0.045, 0.036, 0.012)], [8, 0.006, (x, y, z) => { const a = Math.hypot(y - 0.955, z + 0.01) - 0.060; return Math.hypot(a, Math.max(Math.abs(x - 0.182) - 0.012, 0)) - 0.013 - 0.002 * Math.sin(Math.atan2(y - 0.955, z + 0.01) * 26); }],
    ];
  },

  // 形を 計算で作る（重いので、ふだんは 先に作った tex/hero.bin を読む）
  async geo() {
    const P = this.parts(), f = (x, y, z) => { let d = P[0][2](x, y, z); for (let i = 1; i < P.length; i++) d = S.smin(d, P[i][2](x, y, z), P[i][1]); return d; };
    const mat = (x, y, z) => { let b = 9, m = 0; for (const p of P) { const d = p[2](x, y, z) - (p[0] ? 0.0015 : 0); if (d < b) { b = d; m = p[0]; } } return [m, m === 7 && z > 0.136 ? 1 : 0, 0]; };
    const g = await solid(f, [-0.47, -0.02, -0.32], [0.47, 1.82, 0.18], 0.0118, mat);
    const J = this.J, mx = p => [-p[0], p[1], p[2]], B = [[0, [0, 0.92, 0], [0, 1.03, 0], 0.135], [1, [0, 1.14, 0], [0, 1.39, 0], 0.15], [2, [0, 1.52, 0], [0, 1.68, 0], 0.075], [3, J.sh, J.el, 0.052], [4, J.el, J.wr, 0.036], [5, J.wr, [0.41, 0.83, 0.02], 0.028], [6, mx(J.sh), mx(J.el), 0.052], [7, mx(J.el), mx(J.wr), 0.036], [8, mx(J.wr), [-0.41, 0.83, 0.02], 0.028], [9, J.hip, J.kn, 0.08], [10, J.kn, J.an, 0.055], [11, J.an, [0.118, 0.04, 0.13], 0.045], [12, mx(J.hip), mx(J.kn), 0.08], [13, mx(J.kn), mx(J.an), 0.055], [14, mx(J.an), [-0.118, 0.04, 0.13], 0.045]];
    const n = g.n, v = new Float32Array(n * 18);
    for (let i = 0; i < n; i++) {
      const o = i * 10, x = g.v[o], y = g.v[o + 1], z = g.v[o + 2], m = g.v[o + 6]; for (let k = 0; k < 10; k++) v[i * 18 + k] = g.v[o + k]; let w;
      if (m === 1 || (m === 2 && y > 1.06 && Math.abs(x) < 0.17 && y < 1.5)) w = [[1, 1]]; else if (m === 11 || m === 7 || m === 12 || y > 1.575) w = [[2, 1]]; else if (m === 8 || m === 3) w = [[0, 1]];
      else { w = B.map(b => [b[0], S.cone(x, y, z, [...b[1], b[3]], [...b[2], b[3]])]).sort((a, b) => a[1] - b[1]).slice(0, 3); const q = w[0][1]; w = w.map(a => [a[0], Math.exp(-(a[1] - q) * 46)]); const s = w.reduce((a, b) => a + b[1], 0); w = w.map(a => [a[0], a[1] / s]); }
      for (let k = 0; k < 3; k++) { v[i * 18 + 10 + k] = w[k] ? w[k][0] : 0; v[i * 18 + 14 + k] = w[k] ? w[k][1] : 0; }
      if ((i & 1023) === 0) await Slice.rest();
    }
    return { v, i: g.i };
  },
  async baked() {
    const r = await fetch('tex/hero.bin?v=' + ((window.TAINAI || {}).build || 'dev')); if (!r.ok) throw 0; const b = await r.arrayBuffer(), d = new DataView(b), n = d.getUint32(4, true), ni = d.getUint32(8, true), wide = d.getUint32(12, true); if (d.getUint32(0, true) !== 0x31524548 || b.byteLength < 16 + n * 20 + ni * (wide ? 4 : 2)) throw 0;
    const v = new Float32Array(n * 18); for (let k = 0, o = 16; k < n; k++, o += 20) { const q = k * 18; for (let a = 0; a < 3; a++) { v[q + a] = d.getInt16(o + a * 2, true) / 16000; v[q + 3 + a] = d.getInt8(o + 6 + a) / 127; v[q + 7 + a] = d.getUint8(o + 10 + a) / 255; v[q + 10 + a] = d.getUint8(o + 13 + a); v[q + 14 + a] = d.getUint8(o + 16 + a) / 255; } v[q + 6] = d.getUint8(o + 9) / 10; }
    const o = 16 + n * 20; return { v, i: wide ? new Uint32Array(b.slice(o, o + ni * 4)) : Uint32Array.from(new Uint16Array(b.slice(o, o + ni * 2))) };
  },
  async build(pre) {
    const g = await (pre || this.baked()).catch(() => this.geo()); this.meshes = [R.mesh({ v: g.v, i: g.i, skin: 1 }), R.mesh(this.gun())]; this.meshL = [R.sub(this.meshes[0], this.thin(g, 0.021)), this.meshes[1]];
  },
  // 少し はなれて 見るとき用の、面の 少ない 形：近い 点どうしを 1つに まとめる
  thin(g, c) {
    const v = g.v, n = v.length / 18, S = new Map(), cl = new Int32Array(n); for (let i = 0; i < n; i++) { const o = i * 18, k = (Math.floor(v[o] / c + 100)) + 256 * (Math.floor(v[o + 1] / c + 20) + 256 * Math.floor(v[o + 2] / c + 100)) + 16777216 * Math.round(v[o + 6]); let q = S.get(k); if (!q) S.set(k, q = { id: S.size, x: 0, y: 0, z: 0, n: 0, r: 0, d: 1e9 }); q.x += v[o]; q.y += v[o + 1]; q.z += v[o + 2]; q.n++; cl[i] = q.id; }
    const Q = [...S.values()]; for (let i = 0; i < n; i++) { const o = i * 18, q = Q[cl[i]], d = (v[o] - q.x / q.n) ** 2 + (v[o + 1] - q.y / q.n) ** 2 + (v[o + 2] - q.z / q.n) ** 2; if (d < q.d) { q.d = d; q.r = i; } }
    const I = []; for (let t = 0; t < g.i.length; t += 3) { const a = cl[g.i[t]], b = cl[g.i[t + 1]], d = cl[g.i[t + 2]]; if (a !== b && b !== d && a !== d) I.push(Q[a].r, Q[b].r, Q[d].r); } return new Uint32Array(I);
  },

  // 針を飛ばす 小さな銃（骨18）：筒が +z
  gun() {
    const v = [], I = [], put = (p, n, m) => v.push(...p, ...n, ...m, 1, 18, 0, 0, 0, 1, 0, 0, 0);
    const loft = (pts, sides, mat) => { const b0 = v.length / 18, N = pts.length; pts.forEach((p, j) => { const a = pts[Math.max(j - 1, 0)], c = pts[Math.min(j + 1, N - 1)], d = V.norm(V.sub(c, a)), ref = Math.abs(d[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1], x = V.norm(V.cross(ref, d)), y = V.cross(d, x); for (let i = 0; i < sides; i++) { const g = i / sides * TAU, q = V.add(V.mul(x, Math.cos(g)), V.mul(y, Math.sin(g))); put(V.mad(p, q, p[3]), q, [mat, 0, 0]); } }); for (let j = 0; j < N - 1; j++) for (let i = 0; i < sides; i++) { const a = b0 + j * sides + i, b = b0 + j * sides + (i + 1) % sides; I.push(a, b, a + sides, b, b + sides, a + sides); } for (const j of [0, N - 1]) for (let i = 1; i < sides - 1; i++) I.push(b0 + j * sides, b0 + j * sides + i, b0 + j * sides + i + 1); };
    loft([[0, 0.03, -0.12, 0.024], [0, 0.03, 0.10, 0.026], [0, 0.03, 0.11, 0.016], [0, 0.03, 0.40, 0.014], [0, 0.03, 0.405, 0.020], [0, 0.03, 0.44, 0.020]], 12, 2); loft([[0, 0.03, 0.42, 0.0055], [0, 0.03, 0.58, 0.0055], [0, 0.03, 0.66, 0.0008]], 7, 3); loft([[0, 0.02, -0.03, 0.020], [0, -0.075, -0.055, 0.017]], 8, 2); loft([[0, 0.068, -0.05, 0.016], [0, 0.068, 0.08, 0.016]], 9, 1);
    return { v: new Float32Array(v), i: new Uint32Array(I), skin: 1 };
  },

  colA: new Float32Array(12), col() { const o = OUTFIT[Save.d.wear] || OUTFIT[0]; this.colA.set(o.c.flat()); return this.colA; },
  arc(a, b) { a = V.norm(a); b = V.norm(b); const c = V.cross(a, b), d = V.dot(a, b); if (d < -0.9999) return M.rx(Math.PI); const k = 1 / (1 + d), [x, y, z] = c; return new Float32Array([1 - k * (y * y + z * z), z + k * x * y, -y + k * x * z, 0, -z + k * x * y, 1 - k * (x * x + z * z), x + k * y * z, 0, y + k * x * z, -x + k * y * z, 1 - k * (x * x + y * y), 0, 0, 0, 0, 1]); },
  about: (p, r) => M.mul(M.mul(M.trs(...p), r), M.trs(-p[0], -p[1], -p[2])),
  limb(S0, T, a, b, pole) { let d = V.sub(T, S0), L = V.len(d); const mxl = (a + b) * 0.995; if (L > mxl) { d = V.mul(d, mxl / L); L = mxl; } const u = V.norm(d), q = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1); let w = V.sub(pole, V.mul(u, V.dot(pole, u))); w = V.norm(w); const e = V.mad(V.mad(S0, u, a * q), w, a * Math.sqrt(1 - q * q)); return [e, V.add(S0, d)]; },

  // s：{ p:腰の少し上, f:体の向き, u:上, aim:見ている向き, sp:速さ, mode:'walk'|'air'|'swim'|'crawl'|'ride'|'hold', act }
  pose(s, t, dt) {
    const J = this.J, mode = s.mode, swim = mode === 'swim', crawl = mode === 'crawl', ride = mode === 'ride', climb = mode === 'climb', hold = mode === 'hold' || climb, run = clamp((s.sp - 3.6) / 5, 0, 1), go = clamp(s.sp / 2, 0, 1), k = Math.min(1, dt * 9);
    this.sw += ((swim ? 1 : 0) - this.sw) * k; this.air += ((mode === 'air' ? 1 : 0) - this.air) * k; const tgt = swim ? lerp(0.45, 1.35, clamp(s.sp / 5, 0, 1)) : crawl ? 1.32 : ride ? 0.05 : climb ? 0.10 : hold ? 0.75 : 0.03 + 0.24 * run; this.inc += (tgt - this.inc) * Math.min(1, dt * 7); this.recoil = Math.max(0, this.recoil - dt * 5);
    this.ph += swim ? dt * lerp(2.4, 8, clamp(s.sp / 9, 0, 1)) : s.sp * dt * TAU / lerp(1.9, 3.3, run) * (crawl ? 1.6 : 1); const ph = this.ph, W = 1 - this.sw;
    const f = V.norm(s.f); let u = V.norm(V.sub(s.u, V.mul(f, V.dot(s.u, f)))); const ci = Math.cos(this.inc), si = Math.sin(this.inc), rl = s.roll || 0; if (rl) { const r = V.cross(f, u); u = V.norm(V.mad(V.mul(u, Math.cos(rl)), r, Math.sin(rl))); }
    const by = V.mad(V.mul(f, si), u, ci), bz = V.mad(V.mul(f, ci), u, -si), bx = V.cross(by, bz), bob = W * (0.028 * Math.abs(Math.sin(ph)) * go - (climb ? 0 : hold ? 0.25 : ride ? 0.40 : 0)), root = M.mul(M.basis(s.p, bx, by, bz, this.K), M.trs(-this.C[0], -this.C[1] + bob, -this.C[2]));
    const L = d => [V.dot(d, bx), V.dot(d, by), V.dot(d, bz)], aim = L(s.aim), O = Array(19), breathe = Math.sin(t * 1.9) * 0.012, tw = Math.sin(ph) * lerp(0.10, 0.20, run) * go * W;
    O[0] = this.about([0, 1.0, 0], M.ry(-tw)); O[1] = this.about([0, 1.10, 0], M.mul(M.rx(0.03 + breathe - 0.10 * this.sw), M.ry(tw + this.sw * -Math.sin(ph) * 0.15)));
    const hp = clamp(Math.atan2(aim[1], Math.max(aim[2], 0.05)), -0.8, 1.25), hy = clamp(aim[0], -0.9, 0.9); O[2] = M.mul(O[1], this.about(J.neck, M.mul(M.ry(hy * 0.8), M.rx(-hp * 0.85))));
    [[1, 9], [-1, 12]].forEach(([q0, i]) => {
      const mx = p => [p[0] * q0, p[1], p[2]], q = ph + (q0 > 0 ? 0 : Math.PI), A = lerp(0.42, 0.80, run) * go; let th = -A * Math.sin(q) - 0.10 * go, kn = 0.06 + Math.max(0, Math.cos(q)) ** 1.3 * lerp(0.75, 1.45, run) * go + 0.18 * run, an = -(th + kn) * 0.85 + Math.max(0, -Math.sin(q)) * 0.45 * go;
      if (crawl) { th = -0.5 - 0.35 * Math.sin(q); kn = 1.4 + 0.3 * Math.cos(q); an = 0.6; } if (ride) { th = -1.35; kn = 1.45; an = -0.1; } if (climb) { th = -0.95 - 0.5 * Math.sin(q) * go; kn = 1.45 + 0.35 * Math.sin(q) * go; an = -0.35; } else if (hold) { th = -1.35 + q0 * 0.25; kn = 1.7; an = -0.45; }
      const a = this.air; th = lerp(th, q0 > 0 ? -0.75 : 0.15, a); kn = lerp(kn, q0 > 0 ? 1.05 : 0.55, a); an = lerp(an, 0.35, a); const w = this.sw; th = lerp(th, -0.10 + 0.42 * Math.sin(q), w); kn = lerp(kn, 0.25 + 0.4 * Math.max(0, Math.sin(q - 1.1) + 0.3), w); an = lerp(an, 1.0, w);
      O[i] = M.mul(O[0], this.about(mx(J.hip), M.mul(M.rz(q0 * (ride ? 0.32 : 0.03)), M.rx(th)))); O[i + 1] = M.mul(O[i], this.about(mx(J.kn), M.rx(kn))); O[i + 2] = M.mul(O[i + 1], this.about(mx(J.an), M.rx(an)));
    });
    const la = V.dist(J.sh, J.el), lb = V.dist(J.el, J.wr);
    const arm = (q, T, pole, i) => { const mx = p => [p[0] * q, p[1], p[2]], S0 = M.pt(O[1], mx(J.sh)), [e, w] = this.limb(S0, T, la, lb, pole), dU = V.sub(mx(J.el), mx(J.sh)), dF = V.sub(mx(J.wr), mx(J.el)); O[i] = M.mul(M.mul(M.trs(...S0), this.arc(dU, V.sub(e, S0))), M.trs(...V.mul(mx(J.sh), -1))); O[i + 1] = M.mul(M.mul(M.trs(...e), this.arc(dF, V.sub(w, e))), M.trs(...V.mul(mx(J.el), -1))); O[i + 2] = O[i + 1]; return w; };
    const SR = M.pt(O[1], [-J.sh[0], J.sh[1], J.sh[2]]), SL = M.pt(O[1], J.sh), up = L(u), rdy = clamp(s.aimT || 0, 0, 1), sg = Math.sin(ph);
    const low = climb ? V.add(SR, [0.04, 0.22 + 0.24 * sg * go, 0.30]) : V.add(SR, [0.02, -0.40 + 0.03 * Math.abs(sg) * go, 0.26 + 0.05 * sg * go]), hi = V.mad(V.mad(V.mad(SR, aim, 0.40 - 0.12 * this.recoil), up, -0.04 + 0.06 * this.recoil), [1, 0, 0], 0.08), wr = arm(-1, V.lerp(low, hi, Math.max(rdy, this.sw * 0.6)), [-0.7, -0.7, -0.4], 6);
    let TL; if (s.act === 'clean') TL = V.mad(V.mad(SL, aim, 0.42), V.norm([Math.sin(t * 17), Math.cos(t * 13), 0]), 0.11); else if (climb) TL = V.add(SL, [-0.04, 0.22 - 0.24 * sg * go, 0.30]); else if (hold || crawl) TL = V.add(SL, [0.06, -0.24, 0.32 + (crawl ? 0.10 * Math.cos(ph) : 0)]); else if (ride) TL = V.add(SL, [0.10, -0.40, 0.12]); else { const sA = -sg * lerp(0.16, 0.30, run) * go; TL = V.add(SL, [0.06 + 0.03 * run, -0.44 + 0.16 * run + 0.05 * Math.abs(sA), sA + 0.04 + 0.12 * run]); TL = V.lerp(TL, V.add(SL, [0.34, 0.10, 0.12]), this.air); TL = V.lerp(TL, V.add(SL, [0.16 + 0.20 * Math.sin(ph * 0.5), 0.12 + 0.28 * Math.cos(ph * 0.5), 0.22]), this.sw); } arm(1, TL, [0.7, -0.3, -0.7], 3);
    const gd = V.norm(V.lerp([0.12, -0.35, 1], aim, Math.max(rdy, this.sw * 0.6))), gx = V.norm(V.cross([0, 1, 0.02], gd)), gy = V.cross(gd, gx); O[18] = M.basis(V.mad(wr, gd, 0.05), gx, gy, gd);
    for (let i = 0; i < 19; i++) this.bones.set(M.mul(root, O[i] || M.id()), i * 16);
    const Wp = (i, p) => M.pt(this.bones.subarray(i * 16, i * 16 + 16), p); this.lamp = Wp(2, [0, 1.745, 0.17]); this.mouth = Wp(2, [0, 1.585, 0.12]); this.muzzle = Wp(18, [0, 0.03, 0.66]); this.feet = Wp(0, [0, 0.0, 0]);
  },
};
