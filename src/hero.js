'use strict';
// ───────── 主人公：探検服の ふつうの人。体の式から網を作り、骨で動かす ─────────
// 立った姿勢・単位は m（身長1.78m）で作り、画面の中では いつも高さ 2 にして使う。+z が正面、+x が左手がわ
const OUTFIT = [
  { name: '探検服', price: 0, c: [[0.46, 0.33, 0.17], [0.075, 0.075, 0.045], [0.02, 0.27, 0.30], [0.80, 0.46, 0.03]] },
  { name: '白衣', price: 300, c: [[0.80, 0.82, 0.82], [0.04, 0.07, 0.13], [0.05, 0.22, 0.42], [0.82, 0.83, 0.82]] },
  { name: 'RESCUE', price: 600, c: [[0.80, 0.16, 0.02], [0.05, 0.055, 0.07], [0.06, 0.06, 0.07], [0.82, 0.82, 0.80]] },
  { name: '夜の探検', price: 1000, c: [[0.035, 0.045, 0.07], [0.02, 0.022, 0.028], [0.45, 0.03, 0.03], [0.05, 0.06, 0.07]] },
];
const Hero = {
  K: 2 / 1.78, C: [0, 1.02, 0], bones: new Float32Array(19 * 16), meshes: [], fit: 0, dirt: 0, fade: 1, ph: 0, inc: 0.1, recoil: 0, sw: 0, air: 0,
  J: { sh: [0.180, 1.40, -0.01], el: [0.285, 1.165, -0.01], wr: [0.375, 0.945, 0.015], hip: [0.095, 0.93, 0], kn: [0.105, 0.51, 0.01], an: [0.11, 0.09, -0.015], neck: [0, 1.46, -0.01] },

  // 材料：0シャツ 1リュック 2黒い装備 3金具 6肌 7ライト 8ロープ 9ズボン 10くつ 11ヘルメット 12髪
  parts() {
    const c = (a, b) => (x, y, z) => S.cone(x, y, z, a, b), e = (...q) => (x, y, z) => S.ell(x, y, z, ...q), b = (...q) => (x, y, z) => S.box(x, y, z, ...q), m = f => (x, y, z) => f(Math.abs(x), y, z), J = this.J, P = (p, r) => [...p, r];
    const wr = (f, a, k) => (x, y, z) => f(x, y, z) + a * NZ(x * k, y * k * 1.7, z * k); // 布のしわ
    const st = f => (x, y, z) => f(x, y, z) - 0.010 * sstep(0.034, 0.018, Math.abs(Math.abs(x) - 0.112)) * sstep(1.07, 1.12, y); // 肩ひもの もり上がり（色と はしの 線は shaders.js の divF）
    return [
      [0, 0.05, st(wr(e(0, 1.28, 0.0, 0.165, 0.20, 0.118), 0.005, 9))], [0, 0.05, st(wr(e(0, 1.09, 0.004, 0.148, 0.16, 0.106), 0.006, 10))], [0, 0.04, st(m(c([0.02, 1.415, -0.015, 0.058], P([0.165, 1.395, -0.01], 0.060))))], [0, 0.015, (x, y, z) => { const d = Math.hypot(x, z * 1.05) - 0.068; return Math.hypot(d, Math.max(Math.abs(y - 1.475 + z * 0.25) - 0.018, 0)) - 0.011; }],
      [0, 0.03, wr(m(c(P(J.sh, 0.063), P(J.el, 0.049))), 0.004, 14)], [0, 0.012, wr(m(c([0.283, 1.168, -0.01, 0.052], [0.313, 1.095, -0.003, 0.050])), 0.004, 18)], [6, 0.02, m(c([0.30, 1.12, -0.004, 0.040], P(J.wr, 0.026)))],
      [2, 0.012, m(c([0.378, 0.935, 0.016, 0.029], [0.398, 0.875, 0.022, 0.033]))], [2, 0.010, m(c([0.400, 0.88, 0.02, 0.026], [0.412, 0.81, 0.035, 0.017]))], [2, 0.010, m(c([0.380, 0.91, 0.03, 0.017], [0.368, 0.85, 0.062, 0.012]))],
      [9, 0.05, wr(e(0, 0.965, -0.008, 0.160, 0.105, 0.118), 0.006, 12)], [9, 0.04, m(e(0.075, 0.925, -0.05, 0.085, 0.09, 0.075))], [9, 0.03, wr(m(c(P(J.hip, 0.095), P(J.kn, 0.068))), 0.006, 11)], [9, 0.02, wr(m(c(P(J.kn, 0.068), [0.11, 0.22, -0.012, 0.062])), 0.006, 13)], [9, 0.010, m(b(0.180, 0.70, 0.004, 0.018, 0.070, 0.052, 0.010))],
      [10, 0.015, m(c([0.11, 0.25, -0.014, 0.060], [0.11, 0.10, -0.016, 0.052]))], [10, 0.03, m(c([0.11, 0.062, -0.045, 0.050], [0.118, 0.045, 0.105, 0.043]))], [2, 0.006, m((x, y, z) => S.box(x, y, z, 0.115, 0.012, 0.03, 0.050, 0.016, 0.135, 0.014))],
      [1, 0.012, wr(b(0, 1.235, -0.180, 0.135, 0.190, 0.075, 0.050), 0.005, 9)], [1, 0.010, b(0, 1.150, -0.262, 0.095, 0.085, 0.030, 0.026)], [1, 0.010, c([-0.120, 1.440, -0.185, 0.036], [0.120, 1.440, -0.185, 0.036])],
      [2, 0.008, (x, y, z) => { const d = Math.hypot(x / 1.36, z + 0.004) - 0.119; return Math.hypot(Math.max(d, 0), Math.max(Math.abs(y - 1.010) - 0.018, 0)) - 0.009; }], [3, 0.004, b(0, 1.010, 0.124, 0.022, 0.017, 0.006, 0.004)], [2, 0.008, b(-0.150, 0.975, 0.055, 0.026, 0.045, 0.036, 0.012)], [8, 0.006, (x, y, z) => { const a = Math.hypot(y - 0.955, z + 0.01) - 0.060; return Math.hypot(a, Math.max(Math.abs(x - 0.182) - 0.012, 0)) - 0.013 - 0.002 * Math.sin(Math.atan2(y - 0.955, z + 0.01) * 26); }],
    ];
  },

  // 頭：体より 細かい 網で 作る。形は 大人の 男の人の 平均の 寸法（顔の 高さ 12cm・ほお骨の はば 13.8cm・ひとみの 間 6.3cm）を もとに、ほりを 深めに した。目・まゆ・くちびるの 線は 絵の 計算（shaders.js の divF）で かく
  head() {
    const c = (a, b) => (x, y, z) => S.cone(x, y, z, a, b), e = (...q) => (x, y, z) => S.ell(x, y, z, ...q), b = (...q) => (x, y, z) => S.box(x, y, z, ...q), m = f => (x, y, z) => f(Math.abs(x), y, z);
    const skin = [ // [なじませる はば, 式]
      [0, e(0, 1.676, -0.008, 0.076, 0.082, 0.097)], [0.040, e(0, 1.622, 0.020, 0.062, 0.070, 0.070)], // 頭・顔の 土台
      [0.024, m(c([0.0500, 1.5840, 0.006, 0.0135], [0.0385, 1.5610, 0.046, 0.0115]))], [0.020, m(c([0.0385, 1.5610, 0.046, 0.0115], [0.0160, 1.5490, 0.0770, 0.0112]))], [0.030, e(0, 1.574, 0.046, 0.042, 0.026, 0.044)], [0.030, m(e(0.039, 1.602, 0.050, 0.021, 0.026, 0.024))], [0.012, e(0, 1.5482, 0.0815, 0.0195, 0.0122, 0.0136)], // えらから あごの 線・ほお・あご先
      [0.022, m(e(0.049, 1.631, 0.051, 0.018, 0.011, 0.022))], [0.012, m(c([0.007, 1.6655, 0.0875, 0.0075], [0.046, 1.6715, 0.068, 0.0075]))], // ほお骨・まゆの 骨
      [-0.013, m(e(0.0325, 1.6475, 0.0985, 0.0205, 0.0125, 0.0180))], [0.007, m(e(0.0320, 1.6465, 0.0725, 0.0150, 0.0110, 0.0130))], [0.004, m((x, y, z) => { const t = clamp((x - 0.0185) / 0.028, 0, 1); return Math.hypot(Math.max(0.0185 - x, x - 0.0465, 0), y - 1.6490 - 0.0044 * Math.sin(Math.PI * Math.pow(t, 0.85)), z - 0.0832 - 0.0030 * Math.sin(Math.PI * t) + 0.0067 * t * t) - 0.0018; })], // 目の くぼみ・目の玉・上まぶた
      [0.011, c([0, 1.6620, 0.0865, 0.0058], [0, 1.6190, 0.1078, 0.0060])], [0.007, e(0, 1.6134, 0.1090, 0.0078, 0.0068, 0.0088)], [0.006, m(e(0.0096, 1.6086, 0.0965, 0.0050, 0.0054, 0.0084))], [0.004, e(0, 1.6068, 0.1005, 0.0034, 0.0036, 0.0088)], [-0.0015, m(e(0.0060, 1.6036, 0.1010, 0.0026, 0.0028, 0.0050))], // 鼻すじ・鼻先・小鼻・鼻の柱・あな
      [0.016, e(0, 1.5812, 0.0802, 0.0275, 0.0165, 0.0136)], [0.004, m(c([0.0032, 1.5838, 0.0932, 0.0034], [0.0205, 1.5798, 0.0848, 0.0020]))], [0.004, m(c([0, 1.5738, 0.0928, 0.0047], [0.0160, 1.5768, 0.0858, 0.0025]))], // 口もと・くちびる
      [0.006, m(e(0.0780, 1.6400, -0.012, 0.0080, 0.0300, 0.0170))], [-0.005, m(e(0.0872, 1.6365, -0.006, 0.0058, 0.0125, 0.0078))], // 耳
      [0.028, c([0, 1.43, -0.014, 0.056], [0, 1.56, -0.006, 0.053])], [0.016, m(c([0.020, 1.440, 0.036, 0.011], [0.060, 1.600, -0.014, 0.011]))], [0.010, e(0, 1.520, 0.046, 0.011, 0.014, 0.010)], // 首・首の すじ・のどぼとけ
    ];
    const face = (x, y, z) => { let d = skin[0][1](x, y, z); for (let i = 1; i < skin.length; i++) { const [k, f] = skin[i]; d = k < 0 ? S.smax(d, -f(x, y, z), -k) : S.smin(d, f(x, y, z), k); } return d; };
    // 髪：横は 短く、前は ヘルメットの 下から 片がわへ ながす
    const lock = (a, b, d, r) => { const f = c([...a, r], [...b, r * 0.78]), g = c([...b, r * 0.78], [...d, 0.0019]); return (x, y, z) => S.smin(f(x, y, z), g(x, y, z), 0.004); }, locks = [
      lock([0.030, 1.709, 0.083], [0.012, 1.690, 0.0960], [-0.010, 1.6675, 0.0990], 0.0100), lock([0.012, 1.711, 0.088], [-0.010, 1.690, 0.0965], [-0.031, 1.6630, 0.0885], 0.0110), lock([-0.008, 1.712, 0.088], [-0.030, 1.689, 0.0905], [-0.049, 1.6580, 0.0765], 0.0110), lock([-0.028, 1.710, 0.082], [-0.048, 1.686, 0.0780], [-0.062, 1.6500, 0.0560], 0.0110), lock([-0.046, 1.707, 0.070], [-0.063, 1.682, 0.0600], [-0.0715, 1.6440, 0.0400], 0.0100),
      lock([0.022, 1.710, 0.087], [0.010, 1.693, 0.0985], [0.0035, 1.6720, 0.1015], 0.0062), lock([0.040, 1.710, 0.078], [0.050, 1.690, 0.0790], [0.0565, 1.6630, 0.0640], 0.0090), lock([0.052, 1.707, 0.066], [0.064, 1.684, 0.0600], [0.0700, 1.6500, 0.0430], 0.0090)];
    const hair = (x, y, z) => { const X = Math.abs(x), side = Math.max(S.ell(x, y, z, 0, 1.668, -0.014, 0.083, 0.094, 0.100), 1.600 - y + Math.max(0, z + 0.03) * 0.9 /* えりあし→もみあげ */, z - 0.034 - (y - 1.69) * 0.4); let d = Math.max(side, -S.ell(X, y, z, 0.082, 1.640, -0.008, 0.020, 0.036, 0.022)); for (const f of locks) d = S.smin(d, f(x, y, z), 0.0028); return d; };
    // ヘルメット：いまの 救助・洞くつ用の 形。後ろへ 低く、前に 小さな ひさし。ふちは 黒い ゴム
    // すじ・ベルトは 殻を なだらかに もり上げるだけ。黒い 所の はしは 絵の 計算（shaders.js の divF）で ぬる
    const cut = z => 1.681 + 0.150 * z + 0.7 * Math.max(0, z - 0.05) * Math.max(0, z - 0.05), dome = (x, y, z, k = 0) => S.ell(x, y, z, 0, 1.688, -0.006, 0.105 + k, 0.107 + k, 0.127 + k), up = (a, w, s = 0.005) => sstep(w + s, w - s * 0.4, Math.abs(a));
    const bump = (x, y, z) => { const t = sstep(1.752, 1.764, y); return Math.max(0.0055 * up(x, 0.0115) * sstep(cut(z) + 0.004, cut(z) + 0.016, y) * (z > 0.06 ? 0.4 + 0.6 * t : 1), 0.0042 * up(Math.abs(x) - 0.047 + z * z * 1.2, 0.0060) * t, 0.0030 * up(y - 1.740 + z * 0.02, 0.0082, 0.003), z < 0.088 ? 0.0030 * sstep(cut(z) + 0.0095, cut(z) + 0.0055, y) : 0); };
    const P = [
      [6, 0, face], [12, 0.004, hair], [11, 0.004, (x, y, z) => S.smax(dome(x, y, z) - bump(x, y, z), cut(z) - y, 0.004)],
      [11, 0.010, (x, y, z) => { const q = Math.hypot(x / 0.0865, (z - 0.012) / 0.129) - 1; return Math.max(Math.hypot(Math.max(q * 0.11 + 0.001, 0), Math.max(Math.abs(y - cut(z) - 0.003) - 0.0008, 0)) - 0.0042, 0.066 - z); }], // ひさし
      [2, 0.003, b(0, 1.744, 0.124, 0.031, 0.022, 0.015, 0.007)], [2, 0.002, (x, y, z) => S.smax(Math.hypot(x, y - 1.744) - 0.0215, Math.max(0.128 - z, z - 0.1490), 0.003)], [2, 0.003, b(0, 1.742, -0.134, 0.026, 0.018, 0.011, 0.006)], // ライト（まるい レンズは 絵の 計算で かく）・電池
    ];
    const box = [[-0.135, 1.425, -0.165], [0.135, 1.815, 0.165]];
    return { P, box, h: 0.0046, fine: [x => lerp(0.62, 1, sstep(0.056, 0.080, Math.abs(x))), y => lerp(0.62, 1, Math.max(sstep(1.545, 1.520, y), sstep(1.716, 1.738, y))), z => lerp(1, 0.70, sstep(0.030, 0.055, z))] }; // fine：顔の 所だけ 網の 目を つめる
  },
  // 形を 計算で作る（重いので、ふだんは 先に作った tex/hero.bin を読む）。few：面を へらす 道具（tools/bake.js だけ）
  async geo(few, only) {
    const E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], uni = P => (x, y, z) => { let d = P[0][2](x, y, z); for (let i = 1; i < P.length; i++) d = P[i][1] ? S.smin(d, P[i][2](x, y, z), P[i][1]) : Math.min(d, P[i][2](x, y, z)); return d; };
    const gr = (f, p, e) => E.map(q => (f(p[0] + q[0] * e, p[1] + q[1] * e, p[2] + q[2] * e) - f(p[0] - q[0] * e, p[1] - q[1] * e, p[2] - q[2] * e)) / (2 * e));
    const tight = (lo, hi, s) => { const n = 800, d = (hi - lo) / n, A = [0]; for (let i = 0; i < n; i++) A.push(A[i] + d / s(lo + (i + 0.5) * d)); const L = A[n], N = 4096, T = new Float64Array(N + 2); for (let k = 0, a = 0; k <= N; k++) { const w = k / N * L; while (a < n - 1 && A[a + 1] < w) a++; T[k] = lo + d * (a + (w - A[a]) / (A[a + 1] - A[a])); } T[N + 1] = T[N]; return { L, s, at: w => { const q = clamp(w / L * N, 0, N), k = q | 0; return T[k] + (T[k + 1] - T[k]) * (q - k); } }; }; // まっすぐな 目もり → ほんとうの 場所
    const net = async (P, a, b, h, fine) => {
      const f = uni(P), K = [...new Set(P.map(p => p[0]))], U = K.map(k => uni(P.filter(p => p[0] === k))), D = (x, y, z) => U.map((u, i) => u(x, y, z) - (K[i] ? 0.0012 : 0)), top = d => { let a = 0; for (let i = 1; i < d.length; i++) if (d[i] < d[a]) a = i; let b = a ? 0 : 1; for (let i = 0; i < d.length; i++) if (i !== a && d[i] < d[b]) b = i; return [a, b]; };
      const W = fine && fine.map((s, k) => tight(a[k], b[k], s)), [A, B, C] = W || [], g = W ? await solid((x, y, z) => f(A.at(x), B.at(y), C.at(z)), [0, 0, 0], W.map(w => w.L), h, null) : await solid(f, a, b, h, null), loc = p => W ? Math.max(...W.map((w, k) => w.s(p[k]))) : 1, n = g.n, X = new Float64Array(n * 3), M1 = new Uint8Array(n), nb = Array.from({ length: n }, () => []), on = p => { const v = f(...p), q = gr(f, p, h * 0.2), l = V.dot(q, q); return l > 0.05 ? V.mad(p, q, -clamp(v / l, -h, h)) : p; };
      for (let i = 0; i < n; i++) { const p0 = [g.v[i * 10], g.v[i * 10 + 1], g.v[i * 10 + 2]], p = on(on(W ? W.map((w, k) => w.at(p0[k])) : p0)); X.set(p, i * 3); M1[i] = top(D(...p))[0]; if ((i & 1023) === 0) await Slice.rest(); }
      for (let t = 0; t < g.i.length; t += 3) for (let k = 0; k < 3; k++) nb[g.i[t + k]].push(g.i[t + (k + 1) % 3]);
      for (let i = 0; i < n; i++) if (nb[i].some(j => M1[j] !== M1[i])) { let p = [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]]; const p0 = p, [a, b] = top(D(...p)), q = (x, y, z) => U[b](x, y, z) - U[a](x, y, z) - (K[b] ? 0.0012 : 0) + (K[a] ? 0.0012 : 0); for (let k = 0; k < 3; k++) { const N = V.norm(gr(f, p, h * 0.2)); let w = gr(q, p, h * 0.2); w = V.mad(w, N, -V.dot(w, N)); const l = V.dot(w, w); if (l < 0.02) break; p = on(V.mad(p, w, -q(...p) / l)); } if (V.dist(p, p0) < h * 0.75 * loc(p0)) X.set(p, i * 3); }
      const T = new Uint8Array(g.i.length / 3); for (let t = 0; t < T.length; t++) { const c = [0, 1, 2].map(k => (X[g.i[t * 3] * 3 + k] + X[g.i[t * 3 + 1] * 3 + k] + X[g.i[t * 3 + 2] * 3 + k]) / 3); T[t] = K[top(D(...c))[0]]; } // 面 1つに 材料 1つ
      return { X, I: g.i, T, n, f, own: k => U[K.indexOf(k)] };
    };
    const H = this.head(), B0 = this.parts(), f0 = uni(B0), f1 = uni(H.P), all = (x, y, z) => Math.min(y < 1.62 ? f0(x, y, z) : 9, y > 1.36 ? f1(x, y, z) : 9);
    const J = this.J, mx = p => [-p[0], p[1], p[2]], B = [[0, [0, 0.92, 0], [0, 1.03, 0], 0.135], [1, [0, 1.14, 0], [0, 1.39, 0], 0.15], [3, J.sh, J.el, 0.052], [4, J.el, J.wr, 0.036], [5, J.wr, [0.41, 0.83, 0.02], 0.028], [6, mx(J.sh), mx(J.el), 0.052], [7, mx(J.el), mx(J.wr), 0.036], [8, mx(J.wr), [-0.41, 0.83, 0.02], 0.028], [9, J.hip, J.kn, 0.08], [10, J.kn, J.an, 0.055], [11, J.an, [0.118, 0.04, 0.13], 0.045], [12, mx(J.hip), mx(J.kn), 0.08], [13, mx(J.kn), mx(J.an), 0.055], [14, mx(J.an), [-0.118, 0.04, 0.13], 0.045]];
    const out = [], I = [], L = []; for (const hd of only === undefined ? [0, 1] : [only]) {
      const g = hd ? await net(H.P, H.box[0], H.box[1], H.h, H.fine) : await net(B0, [-0.47, -0.02, -0.32], [0.47, 1.52, 0.18], 0.0124), key = new Map(), lod = few ? few(g, hd) : [g.I], put = (i, m) => { // 点：場所・向き・材料・すき間の かげ・骨
        const k = i * 16 + m; let o = key.get(k); if (o !== undefined) return o; key.set(k, o = out.length / 18); const p = [g.X[i * 3], g.X[i * 3 + 1], g.X[i * 3 + 2]], [x, y, z] = p, N = V.norm(gr(g.own(m), p, hd ? 0.0011 : 0.003)); let oc = 0, sw = 0; for (const [t, q] of [[0.006, 0.7], [0.014, 1], [0.03, 1], [0.06, 0.8], [0.11, 0.6]]) { oc += q * clamp(1 - all(x + N[0] * t, y + N[1] * t, z + N[2] * t) / t, 0, 1); sw += q; } let w;
        if (hd) { const k = sstep(1.445, 1.535, y); w = k > 0.99 ? [[2, 1]] : k < 0.01 ? [[1, 1]] : [[2, k], [1, 1 - k]]; } // 頭：首の 下だけ 胴に ついていく
        else if (m === 1) w = [[1, 1]]; else if (m === 8 || m === 3 || m === 2 && y > 0.95 && Math.abs(x) < 0.24) w = [[0, 1]]; // ベルトと 小物は 腰に、手袋は 手に
        else { w = B.map(b => [b[0], S.cone(x, y, z, [...b[1], b[3]], [...b[2], b[3]])]).sort((a, b) => a[1] - b[1]).slice(0, 3); const q = w[0][1]; w = w.map(a => [a[0], Math.exp(-(a[1] - q) * 46)]); const s = w.reduce((a, b) => a + b[1], 0); w = w.map(a => [a[0], a[1] / s]); }
        const bn = [0, 1, 2].map(k => w[k] ? w[k][0] : 0), bw = [0, 1, 2].map(k => w[k] ? w[k][1] : 0); out.push(x, y, z, ...N, m, m === 7 && z > 0.141 ? 1 : 0, 0, 1 - oc / sw * 0.92, ...bn, 0, ...bw, 0); return o; };
      const add = (Q, T, to) => { for (let t = 0; t < Q.length; t += 3) for (let k = 0; k < 3; k++) to.push(put(Q[t + k], T[t / 3])); }; add(lod[0], lod[1] || g.T, I); if (lod[2]) add(lod[2], lod[3], L); await Slice.rest(); }
    return { v: new Float32Array(out), i: new Uint32Array(I), l: L.length ? new Uint32Array(L) : null };
  },
  async baked() {
    const r = await fetch('tex/hero.bin?v=' + ((window.TAINAI || {}).build || 'dev')); if (!r.ok) throw 0; const b = await r.arrayBuffer(), d = new DataView(b), [id, n, ni, nl] = [0, 4, 8, 12].map(o => d.getUint32(o, true)); if (id !== 0x32524548 || b.byteLength < 16 + n * 20 + (ni + nl) * 2) throw 0;
    const v = new Float32Array(n * 18); for (let k = 0, o = 16; k < n; k++, o += 20) { const q = k * 18; for (let a = 0; a < 3; a++) { v[q + a] = d.getInt16(o + a * 2, true) / 16000; v[q + 3 + a] = d.getInt8(o + 6 + a) / 127; v[q + 7 + a] = d.getUint8(o + 10 + a) / 255; v[q + 10 + a] = d.getUint8(o + 13 + a); v[q + 14 + a] = d.getUint8(o + 16 + a) / 255; } v[q + 6] = d.getUint8(o + 9) / 10; }
    const o = 16 + n * 20, u = (a, m) => Uint32Array.from(new Uint16Array(b.slice(a, a + m * 2))); return { v, i: u(o, ni), l: u(o + ni * 2, nl) };
  },
  async build(pre) {
    const g = await (pre || this.baked()).catch(() => this.geo()); this.meshes = [R.mesh({ v: g.v, i: g.i, skin: 1 }), R.mesh(this.gun())]; this.meshL = [R.sub(this.meshes[0], g.l || this.thin(g, 0.021)), this.meshes[1]];
  },
  // 少し はなれて 見るとき用の、面の 少ない 形：近い 点どうしを 1つに まとめる
  thin(g, c) {
    const v = g.v, n = v.length / 18, S = new Map(), cl = new Int32Array(n); for (let i = 0; i < n; i++) { const o = i * 18, hd = v[o + 1] > 1.53 ? 0.5 : 1, C = c * hd, k = (Math.floor(v[o] / C + 100)) + 256 * (Math.floor(v[o + 1] / C + 20) + 256 * Math.floor(v[o + 2] / C + 100)) + 16777216 * (Math.round(v[o + 6]) + (hd < 1 ? 16 : 0)); let q = S.get(k); if (!q) S.set(k, q = { id: S.size, x: 0, y: 0, z: 0, n: 0, r: 0, d: 1e9 }); q.x += v[o]; q.y += v[o + 1]; q.z += v[o + 2]; q.n++; cl[i] = q.id; }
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
