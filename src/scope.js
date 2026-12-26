'use strict';
// ───────── 内視鏡カメラ：本物の 内視鏡の ように、管の まん中を なめらかに 進む（画面酔いを ふせぐ） ─────────
//  1. カメラは 床の でこぼこに ついていかない。管の まん中の 線（Rail）に そって、主人公の 少し 後ろの 高い 所を 進む
//  2. 前へ 進むと、見る 向きも 管の 奥へ ゆっくり そろう（Route＝行き先までの 道）。指で 見まわした あとは 少し 待つ
//  3. 大きく 向きを かえる ときは、回さずに 一しゅん 暗くして 切りかえる
//  4. 速く 動く 間だけ、画面の まわりを 内視鏡の 黒い ふちで せまくする
//  出典は cases.js の SRC（yoi…）
function fovNow(asp) { return (asp < 1 ? 74 : clamp(66 - 5 * asp, 54, 60)) * Math.PI / 180; } // 縦の 画角
const yoi = () => Save.d.yoi === 0 || Save.d.yoi === 1 ? Save.d.yoi : 2; // 酔い止め：2 つよい 1 ふつう 0 なし
const calmK = () => [1, 0.7, 0.4][yoi()]; // 息や 舌の ゆっくりした ゆれ（1秒に 0.2回くらいが いちばん 酔いやすい）を 小さく 見せる
// 太さ rad の 球が まっすぐ 進める 長さ
function cast(o, d, max, rad) { const f0 = free(o); if (f0 < 0.05) return 0; rad = Math.min(rad, f0 * 0.8); let t = 0; for (let i = 0; i < 40 && t < max; i++) { const v = free(V.mad(o, d, t)) - rad; if (v < 0.02) return t; t += Math.max(v, 0.08); } return Math.min(t, max); }

// 長い 計算を 1コマに ms ミリ秒ずつ 進める（遊んでいる 間に 引っかからない ように）。終わったら { value } を かえす
function spend(g, ms) { const t0 = performance.now(); do { const r = g.next(); if (r.done) return r; } while (performance.now() - t0 < ms); return null; }

// ── 管の まん中の 線 ──
const Rail = {
  // 点の 列を、まわりの 壁から 遠い ほうへ よせながら なめらかに する（広い 所は よせない）。from より 前は なめらかに するだけ
  *relax(F, q, it, from = 0) {
    for (let k = 0; k < it; k++) { yield; const st = lerp(0.7, 0.12, k / it); q = q.map((p, i) => { if (!i || i === q.length - 1) return p; const a = q[i - 1], b = q[i + 1]; let m = V.lerp(p, V.lerp(a, b, 0.5), 0.5); if (i < from) return m; const f = F.at(p[0], p[1], p[2]); if (f < 9) { const t = V.norm(V.sub(b, a)); let g = F.grad(p[0], p[1], p[2], 0.8); g = V.mad(g, t, -V.dot(g, t)); m = V.mad(m, g, st * sstep(9, 4, f)); } return m; }); } return q;
  },
  wide(F, q) { let r = q.map(p => clamp(F.at(p[0], p[1], p[2]), 0.5, 40)); for (let k = 0; k < 5; k++) r = r.map((v, i) => (v * 2 + r[Math.max(0, i - 1)] + r[Math.min(r.length - 1, i + 1)]) / 4); return q.map((p, i) => [p[0], p[1], p[2], r[i]]); },
  thin(L, d = 0.8) { const o = [L[0]]; for (let i = 1; i < L.length; i++) if (V.dist(L[i], o[o.length - 1]) > d) o.push(L[i]); return o; },
  even(L, st = 1.6) { const P = new Path(this.thin(L), st), n = Math.max(3, Math.round(P.len / st)), o = []; for (let i = 0; i <= n; i++) o.push(P.at(P.len * i / n).p); return o; },
  // 場所ごとに 1回だけ：まん中の 線 main と、つなぎ目への 枝 stub
  of(w) { if (!w.rail) for (const _ of this.make(w)); return w.rail; },
  *make(w) {
    const F = w.F, q = yield* this.relax(F, this.even(this.ends(w)), 28), main = new Path(this.wide(F, q), 1.6), stub = {}; yield;
    for (const k in w.z.ports || {}) { const a = w.z.ports[k], h = a.q || V.mad(a.c, a.n, -Math.min(a.L || 6, 6)), s = main.near(h[0], h[1], h[2]).s, L = this.thin([main.at(s).p, ...(a.q ? [a.q] : []), a.c, V.mad(a.c, a.n, 9)]); stub[k] = { s, L, P: new Path(L.map(p => [p[0], p[1], p[2], a.r]), 1.6) }; }
    w.rail = { main, stub };
  },
  // 道の はしが つなぎ目なら、その 先まで のばす（カメラが 手前の 場所に のこっている 間も まっすぐ）
  ends(w) { const q = w.path.p.map(p => [p[0], p[1], p[2]]), P = Object.values(w.z.ports || {}); for (const e of [0, 1]) { const a = q[e ? q.length - 1 : 0]; let b = null, bd = 1e9; for (const p of P) { const d = V.dist(p.c, a) - p.r; if (d < bd) { bd = d; b = p; } } if (b && bd < 4) { const L = [b.c, V.mad(b.c, b.n, 9)]; if (e) q.push(...L); else q.unshift(...L.reverse()); } } return q; },
  // 線の いちばん 近い 点。前に いた 所の 近くを 先に 見る（となりの 段へ 飛びうつらない）
  near(P, p) {
    const o = P.o || (P.o = { s: -1, id: 0 }), L = P.p, S = P.s; if (o.s >= 0) { let bi = -1, bd = 1e18; for (let i = 0; i < L.length; i++) { if (S[i] < o.s - 9) continue; if (S[i] > o.s + 9) break; const q = L[i], d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (d < bd) { bd = d; bi = i; } }
      if (bi >= 0 && Math.sqrt(bd) < L[bi][3] * 1.5 + 2) { let best = 1e18; for (let i = Math.max(0, bi - 1); i <= Math.min(L.length - 2, bi); i++) { const a = L[i], b = L[i + 1], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = clamp(((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1] + (p[2] - a[2]) * e[2]) / (e[0] * e[0] + e[1] * e[1] + e[2] * e[2] || 1), 0, 1), c = V.mad(a, e, t), d = V.dist(c, p); if (d < best) { best = d; o.d = d; o.s = lerp(S[i], S[i + 1], t); o.r = lerp(a[3], b[3], t); o.cx = c[0]; o.cy = c[1]; o.cz = c[2]; } } return o; } }
    return P.near(p[0], p[1], p[2], o);
  },
  // いま いる 管：行き先への 道 → 本線 → 枝 の 順に さがす。w＝どのくらい その 管の 中か（1＝まんなか 0＝はずれ）
  lane(p) {
    const rl = this.of(G.W), see = P => { const n = this.near(P, p); n.k = (n.d - 1) / Math.max(n.r, 1.6); return n; }; let b = null, bn = null;
    for (const P of [Route.P && Route.id === G.W.id ? Route.P : null, rl.main]) { if (!P) continue; const n = see(P); if (n.k < 1.5) { b = P; bn = n; break; } if (!bn || n.k < bn.k) { b = P; bn = n; } }
    if (bn.k > 1.2) for (const k in rl.stub) { const P = rl.stub[k].P, n = see(P); if (n.k < bn.k) { b = P; bn = n; } }
    return { P: b, s: bn.s, r: bn.r, d: bn.d, c: [bn.cx, bn.cy, bn.cz], w: sstep(2.7, 1.5, bn.k) };
  },
  // 線の 上の 点。はしより 先は まっすぐ のばす
  at(P, s) { if (s < 0) { const a = P.at(0); return V.mad(a.p, a.d, s); } if (s > P.len) { const a = P.at(P.len); return V.mad(a.p, a.d, s - P.len); } return P.at(s).p; },
  dir(P, s, a, b) { return V.norm(V.sub(this.at(P, s + a), this.at(P, s - b))); },
};

// ── 行き先から 体の中の 空いている 所を たどって、全部の 升目に「つぎは どちらへ」を 書く。少しずつ 進めるので、画面は 止まらない ──
const Way = {
  id: '', g: null, gen: null, ok: false, D: null, C: null, T: null, K: null, gr: null,
  cell(p) { const { s, n, a } = this.gr, i = [0, 1, 2].map(k => clamp(Math.floor((p[k] - a[k]) / s), 0, n[k] - 1)); return i[0] + n[0] * (i[1] + n[1] * i[2]); },
  mid(c) { const { s, n, a } = this.gr, x = c % n[0], y = (c / n[0] | 0) % n[1], z = c / (n[0] * n[1]) | 0; return [a[0] + (x + 0.5) * s, a[1] + (y + 0.5) * s, a[2] + (z + 0.5) * s]; },
  // 近くの 通れる 升
  open(p, ok, R = 3) { const { s } = this.gr; let b = -1, bd = 1e9; for (let r = 0; r <= R && b < 0; r++) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) { if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) !== r) continue; const c = this.cell([p[0] + x * s, p[1] + y * s, p[2] + z * s]), d = V.dist(this.mid(c), p); if (d < bd && ok(c)) { bd = d; b = c; } } return b; },
  start(w, g) { this.id = w.id; this.g = [...g]; this.ok = false; this.gen = this.flood(w, g); },
  step(ms) { if (this.gen && spend(this.gen, ms)) this.gen = null; },
  *flood(w, g) {
    const F = w.F, a = F.min, b = F.max, s = Math.max(Math.cbrt((b[0] - a[0]) * (b[1] - a[1]) * (b[2] - a[2]) / 70000), F.h * 1.2, 0.7), n = [0, 1, 2].map(i => Math.max(2, Math.floor((b[i] - a[i]) / s))), [nx, ny, nz] = n, N = nx * ny * nz; this.gr = { s, n, a }; if (!this.D || this.D.length < N) { this.D = new Float32Array(N); this.C = new Float32Array(N); this.K = new Float32Array(N); this.T = new Int32Array(N); }
    const D = this.D, C = this.C, T = this.T, K = this.K; D.fill(1e9, 0, N); C.fill(-99, 0, N); K.fill(0, 0, N); T.fill(-1, 0, N); const cl = c => { if (C[c] > -98) return C[c]; const p = this.mid(c); return C[c] = F.at(p[0], p[1], p[2]); }, J = []; for (let z = -1; z < 2; z++) for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if (x || y || z) J.push([x, y, z, x + nx * (y + ny * z), Math.hypot(x, y, z) * s]);
    // その 升の 通りにくさ。歩く 所では：床の 上は 楽、壁は よじのぼれる、宙には うけない（泳ぐ 所では まん中が 楽）
    const walk = !swims(w.z), U = G.Up, ly = walk ? liqLevel() : 0, lu = lqU(), d1 = s * 0.6 + 0.9, d2 = s * 1.2 + 1.3, up = (p, d) => F.at(p[0] + U[0] * d, p[1] + U[1] * d, p[2] + U[2] * d);
    const hard = c => { if (K[c]) return K[c]; const f = C[c]; let k = 1 + 2.4 * Math.max(0, 1 - f / (walk ? 1.5 : 3.2)); if (walk) { const p = this.mid(c); if (V.dot(p, lu) < ly) k *= 1.2; else if (up(p, -d1) > 0.5 && up(p, -d2) > 0.4) k *= f < s * 0.7 + 1.3 && up(p, d1) > 0.4 ? 2 : 3.6; } return K[c] = k; };
    const thr = 0.35, B = Array.from({ length: 256 }, () => []), u = s / 9, c0 = this.open(g, c => cl(c) > thr, 4); if (c0 < 0) return; D[c0] = 0; B[0].push(c0); let k = 0, left = 1, m = 0;
    while (left) {
      const q = B[k & 255]; if (!q.length) { k++; continue; } const c = q.pop(); left--; const d = D[c]; if (Math.floor(d / u) < k) continue; const x = c % nx, y = (c / nx | 0) % ny, z = c / (nx * ny) | 0;
      for (const j of J) { const X = x + j[0], Y = y + j[1], Zz = z + j[2]; if (X < 0 || Y < 0 || Zz < 0 || X >= nx || Y >= ny || Zz >= nz) continue; const e = c + j[3], f = cl(e); if (f < thr) continue; let h = hard(e); if (walk && h > 1.3 && (j[0] * U[0] + j[1] * U[1] + j[2] * U[2]) * s > 0.6 * j[4]) h = 1.3; /* 落ちるのは 楽 */ const v = d + j[4] * h; if (v < D[e] - 1e-4) { if (C[c] + f < j[4]) { const p = this.mid(c), m = s / 2; if (F.at(p[0] + j[0] * m, p[1] + j[1] * m, p[2] + j[2] * m) < 0.25) continue; } /* うすい 壁（弁など）を すりぬけない */ D[e] = v; T[e] = c; B[Math.floor(v / u) & 255].push(e); left++; } }
      if (++m % 40 === 0) yield;
    } this.ok = true;
  },
  // p から 行き先までの 点の 列（たどれないときは null）
  trace(p) { if (!this.ok) return null; let c = this.open(p, c => this.D[c] < 1e8, 3); if (c < 0) return null; const L = []; for (let i = 0; i < 3000 && c >= 0; i++) { L.push(this.mid(c)); c = this.T[c]; } return L; },
};
// ── 行き先までの 道（カメラの 向きと 道しるべの 糸に つかう。線は かならず 行き先へ むかう） ──
const Route = {
  P: null, id: '', g: null, n: 0, ver: 0, tb: -9, gen: null,
  step() {
    const id = G.W.id; if (this.id !== id) { this.P = null; this.g = null; this.id = id; this.n = 0; this.tb = -9; this.gen = null; } if (this.gen) { if (spend(this.gen, this.P ? 1.5 : 3)) this.gen = null; return; } if (Way.gen) { Way.step(this.P ? 1.5 : 4); if (!Way.gen) this.n = 0; } if (this.n++ % 15 || G.mode !== 'play') return; const g = navGoal(); if (!g) { if (this.P) { this.P = null; this.g = null; this.ver++; } return; }
    const rl = Rail.of(G.W), e = G.exits.find(e => e.p && V.dist(e.at, g.p) < 0.1), out = e && rl.stub[e.p], a = e && e.p && G.W.z.ports[e.p], h = a ? a.q || V.mad(a.c, a.n, -1.5) : g.p, far = !Way.g || Way.id !== id ? 1e9 : V.dist(Way.g, h);
    if (far > (Way.gen ? 12 : 2.5) && G.t - this.tb > (far > 1e8 ? -99 : 1.5)) { this.tb = G.t; Way.start(G.W, h); return; } if (Way.gen) return;
    if (this.P && this.g && V.dist(this.g, g.p) < 2.5) { const n = this.P.near(...G.p); if (n.d < 2.4 * n.r + 5 || G.t - this.tb < 0.8) return; } this.gen = this.build(g, rl, out);
  },
  *build(g, rl, out) {
    const w = G.W, F = w.F, p = G.p, M0 = rl.main, m = M0.near(...p), inM = m.d < m.r + 1.5 && F.at(m.cx, m.cy, m.cz) > 0.6, p0 = inM && (m.r < 6 || swims(w.z)) ? M0.at(m.s).p : p, T = w.z.trunk && out && inM ? null /* 心臓：弁の はしを かすめず、血と 同じ ように 先の ほうへ 大きく まわる 本線を 通る */ : Way.trace(p0) || Way.trace(p); this.tb = G.t; this.g = [...g.p]; let L; yield;
    const tail = out ? out.L.slice(1) : g.o ? [V.mad(g.p, g.o.n || [0, 0, 0], g.o.n ? Math.min((g.o.r || 1) + 1.5, 4) : 0)] : [g.p];
    if (T) { L = [p0, ...T.slice(1), ...tail]; if (inM && T.length > 3) { const d = V.dot(V.sub(T[Math.min(6, T.length - 1)], p0), M0.at(m.s).d) > 0 ? -1 : 1, q = []; for (let i = 1; i < 9; i++) { const s = m.s + d * i * 1.6; if (s < 0 || s > M0.len) break; const c = M0.at(s).p; if (F.at(...c) < 0.6) break; q.push(c); } L.unshift(...q.reverse()); } } // 主人公の 後ろにも 少し のばす（カメラが 後ろに いるので）
    else { const sg = out ? out.s : M0.near(...g.p).s, k = Math.max(1, Math.round(Math.abs(sg - m.s) / 1.6)); L = []; for (let i = 0; i <= k; i++) L.push(M0.at(lerp(m.s, sg, i / k)).p); L.push(...tail); }
    if (L.length < 3) L.splice(1, 0, V.lerp(L[0], L[1] || g.p, 0.5)); L = yield* Rail.relax(F, Rail.thin(L), 6, 1e9); L = yield* Rail.relax(F, Rail.even(L), 16); L = Rail.wide(F, L); yield; this.P = new Path(L, 1.6); this.id = w.id; this.ver++;
  },
};

// ── カメラ ──
const Scope = {
  A: null, Av: [0, 0, 0], S: [0, 0, 0], bn: [0, 0, 0], po: [0, 0, 0], D: 6, wd: 6, bk: 1, ex: 0, ey: 0, fr: 0, bl: 0, bt: 0, bf: null, ln: null, lp: null, sg: 1, hid: 0, st: 0, go: 0, yv: 0, pv: 0, rx: 0, ry: 0, tg: null, f0: null, c0: null,
  // 場所が かわった ときは、そのまま うつす
  warp(Pt, Dr) { this.go = 0; if (this.A) { this.A = Pt(this.A); for (const k of ['Av', 'S', 'bn']) this[k] = Dr(this[k]); if (this.f0) this.f0 = Dr(this.f0); if (this.c0) this.c0 = Pt(this.c0); if (this.tg) this.tg = null; } this.ln = null; },
  snap() { this.hid = this.st = 0; this.A = [...G.p]; this.Av = [0, 0, 0]; this.S = [0, 0, 0]; this.yv = this.pv = this.rx = this.ry = 0; this.ln = null; this.f0 = this.c0 = null; },
  // 一しゅん 暗くして 切りかえる（大きく 回す・遠くへ 追いつく とき。なめらかに 回すより 酔いにくい）
  blink(f) { if (this.bf || this.bt > 0) return; this.bf = f; this.bt = 1e-6; },
  stepBlink(dt) { if (!(this.bt > 0)) return; this.bt += dt; if (this.bf && this.bt > 0.12) { const f = this.bf; this.bf = null; this.bt = 0.12; f(); } this.bl = this.bf ? Math.min(1, this.bt / 0.11) : clamp(1 - (this.bt - 0.16) / 0.24, 0, 1); if (!this.bf && this.bt > 0.42) this.bt = this.bl = 0; },

  // 行き先の ほう：見えていれば まっすぐ、見えなければ 道の 先
  goalDir() { const g = navGoal(); if (!g) return null; const d = V.sub(g.p, G.p), l = V.len(d), u = V.mul(d, 1 / (l || 1)), R0 = g.o ? g.o.r || 1 : 1; if (l < 4 || l < 70 && rayWall(G.p, u, l) > l - R0 - 3) return u; if (Route.P && Route.id === G.W.id) { const n = Route.P.near(...G.p); return Rail.dir(Route.P, n.s, clamp(n.r * 1.3, 6, 16), 0); } return u; },
  // 任務の 札を おしたとき：小さい 角度は ゆっくり 回し、大きい 角度は 切りかえる
  face(h) {
    const d = this.goalDir(); if (!d) return; const U = G.Up, c = V.dot(d, U), dh = V.mad(d, U, -c), a = V.len(dh) > 0.05 ? Math.acos(clamp(V.dot(h, V.norm(dh)), -1, 1)) : 0; if (a < 0.9 || !yoi()) { this.tg = { d, t: 1.8 }; return; }
    this.blink(() => { const f = level(d, U, 0.92); G.f = f; G.u = V.norm(V.mad(U, f, -V.dot(U, f))); G.lookT = 0.3; G.fast = 1; });
  },
  tube() { const l = this.ln; return l && l.w > 0.4 && l.r < 10 ? 1 : 0; },
  tgStep(dt) { const T = this.tg; T.t -= dt; if (T.t <= 0) this.tg = null; return { d: T.d, k: T.k || 3, m: T.m || 1.2 }; },

  // ── 向きを そろえる 相手：{ d 向き, k 強さ, m 1秒に 回る 上限(rad) }。止まっている 間と、指で 見まわした すぐ あとは 動かさない ──
  auto(play) {
    if (!play || G.ride || G.hold || G.first) return null; if (G.sq > 0 && G.sqd && G.lookT > 0.15) return { d: G.sqd, k: 2.4 * G.sq, m: 0.9 }; const fw = G.stick[1] + (G.key.w || G.key.arrowup ? 1 : 0); if (fw < 0.3 || G.lookT < 0.7) return null;
    const ln = this.ln, U = G.Up, swim = G.kind === 'swim', g = G.mis && Mission.goal(), sl = yoi() > 1 ? 0.85 : 1; let fh = V.mad(G.f, U, -V.dot(G.f, U)); fh = V.len(fh) > 0.02 ? V.norm(fh) : V.norm(V.mad(G.u, U, -V.dot(G.u, U))); const flat = e => ({ d: V.mad(V.mul(fh, Math.cos(e)), U, Math.sin(e)), k: 0.8, m: 0.35 });
    if (g && g.o && !g.o.hide) { const d = V.sub(g.p, G.p), l = V.len(d), R0 = g.o.r || 1; if (l < 20 + R0 && l > R0 + 0.8 && !G.climb && rayWall(G.p, V.mul(d, 1 / l), l) > l - R0 - 1.4) { const q = V.norm(swim ? d : V.mad(d, U, -0.6 * V.dot(d, U))); if (V.dot(q, G.f) > -0.2) return { d: q, k: 1.3, m: 0.6 * sl }; } } // 目標が 見えて いれば、そちらへ
    if (!ln || ln.w < 0.3) return swim ? null : flat(G.climb ? 0.5 : -0.04);
    // 管の どちらへ 進んでいるか：見ている 向き、わからなければ 動いている 向き
    const T0 = Rail.dir(ln.P, ln.s, 2, 2), c0 = V.dot(G.f, T0), v0 = V.dot(G.v, T0); if (ln.P !== this.lp) { this.lp = ln.P; this.sg = Math.abs(c0) > 0.1 ? Math.sign(c0) : ln.P === Route.P ? 1 : this.sg; } if (c0 * this.sg < -0.35) this.sg = -this.sg; else if (Math.abs(c0) < 0.3 && v0 * this.sg < -1.2) this.sg = -this.sg;
    const wide = sstep(6, 16, ln.r), t = Rail.dir(ln.P, ln.s, this.sg * clamp(ln.r * 1.3 + 0.7 * Math.abs(v0), 5, 14), 0) /* 速いほど 先を 見て、早めに ゆっくり まがる */, c = V.dot(t, U), tf = V.mad(t, U, -c), th = V.len(tf), a = th > 0.05 ? Math.acos(clamp(V.dot(fh, V.mul(tf, 1 / th)), -1, 1)) : 0, cap = lerp(1.45, ln.P === Route.P ? 1.15 : 0.8, wide);
    if (swim) return this.st > 0.5 && ln.P === Route.P ? { d: t, k: 1.4, m: 0.7 * sl } /* 壁に おしつけた まま 進めない：道の ほうへ */ : V.dot(G.f, t) < Math.cos(cap) ? null : { d: t, k: 1.4 * ln.w, m: lerp(0.5, 1, sstep(0.35, 1.1, Math.acos(clamp(V.dot(G.f, t), -1, 1)))) * sl }; if (a * sstep(0.12, 0.5, th) > cap) return flat(G.climb ? 0.5 : -0.04); // 自分で よそを 向いて 進んでいる
    if (G.climb) { const n = G.climb, ux = V.mad(U, n, -V.dot(U, n)), ul = V.len(ux); if (ul > 0.1 && Math.abs(V.dot(ux, t)) / ul < 0.55) return flat(0.5); } // 管の 横の 壁を 登っている
    const e = Math.asin(clamp(c, -1, 1)), ee = G.ground ? clamp(e * lerp(1, 0.4, wide), -0.5, 0.4) - 0.03 : e, d = th > 0.05 ? V.mul(tf, 1 / th) : fh; return { d: V.mad(V.mul(V.norm(V.lerp(fh, d, sstep(0.05, 0.4, th))), Math.cos(ee)), U, Math.sin(ee)), k: 1.5 * ln.w, m: lerp(0.62, 0.45, wide) * lerp(0.85, 1.5, sstep(0.4, 1.2, a)) * sl };
  },

  step(dt) {
    this.stepBlink(dt); Route.step(); const z = G.W.z, U = G.u, swim = G.kind === 'swim', sq = G.sq || 0; if (!G.fast && this.A && (V.dist(G.p, this.A) > 24 || this.hid > 0.24)) { this.hid = 0; this.blink(() => { G.fast = 1; }); }
    if (this.go && Route.P && Route.id === G.W.id && G.mode === 'play') { this.go = 0; if (!G.ride && !(G.fly > 0)) { const f = V.mad(G.f, G.Up, -V.dot(G.f, G.Up)); this.face(V.len(f) > 0.05 ? V.norm(f) : G.f); } } // はじめて 入った 所では、道の ほうを 向いて はじまる
    this.st = swim && G.stick[1] > 0.5 && V.dot(G.v, G.f) < 2 ? this.st + dt : 0; const fast = G.fast || !this.A, ez = r => fast ? 1 : 1 - Math.exp(-dt * r); if (fast) this.snap();
    const ln = this.ln = Rail.lane(this.A), T = Rail.dir(ln.P, ln.s, 2.5, 2.5);
    // 主人公を 追う 点 A：管に そった 動きには すぐ、床の でこぼこには ゆっくり ついていく
    { const e = V.sub(G.p, this.A), t = V.mul(T, V.dot(e, T) * ln.w), n = V.sub(e, t), l = V.len(n), kn = (swim ? 2.6 : 0.9) + 5.6 * sstep(0.7, 3.4, l), want = V.add(V.mul(t, 7), V.mul(n, kn)), wl = V.len(want); if (wl > 34) for (let i = 0; i < 3; i++) want[i] *= 34 / wl; this.Av = V.lerp(this.Av, want, ez(11)); this.A = V.mad(this.A, this.Av, dt); }
    const A = this.A, asp = R.cv.clientWidth / Math.max(1, R.cv.clientHeight), th = Math.tan(fovNow(asp) / 2);
    // 管の まん中の ほうへ ずらす：主人公は 画面の 下、奥の 穴は 画面の 上に 見える
    { let c = V.sub(ln.c, A); c = V.mad(c, T, -V.dot(c, T)); const l = V.len(c); let u = l > 0.05 ? V.mul(c, 1 / l) : U; if (l > 6) { const up = V.mad(U, T, -V.dot(U, T)), ul = V.len(up); if (ul > 0.2) u = V.norm(V.lerp(u, V.mul(up, 1 / ul), 0.85 * sstep(6, 14, l))); }
      let S = V.mul(u, Math.min(l * (swim ? 0.45 : 0.74), z.big ? clamp(ln.r * 0.36, 4.4, 6.4) : 4.4) * ln.w); if (ln.w < 1) S = V.mad(S, U, clamp(rayWall(A, U, 9) * 0.42, 0.5, 3.2) * (1 - ln.w)); const su = V.dot(S, U), mn = lerp(swim ? 0.8 : 1.15, 0.12, sq); if (su < mn) S = V.mad(S, U, mn - Math.max(su, -1)); { const X = V.norm(V.cross(G.f, U)), a = V.dot(S, X), m = this.wd * 0.3 * th * asp; S = V.mad(S, X, clamp(a, -m, m) - a); } /* 横へは、主人公が 画面の はしに よらない 分だけ */ this.S = V.lerp(this.S, S, ez(2)); { const X = V.norm(V.cross(G.f, U)), a = V.dot(this.S, X), c = V.dot(this.S, U), D = this.D + 0.6, m = D * 0.55 * th * asp, n = Math.max(D * 0.85 * th, 1); this.S = V.mad(V.mad(this.S, X, clamp(a, -m, m) - a), U, Math.min(c, n) - c); } }
    // ずらした 所が 壁の 中なら、もどす
    { let b = 0; for (let k = 5; k > 0 && !b; k--) { if (free(V.mad(A, this.S, k / 5)) < 0.7) continue; b = k / 5; for (let j = k - 1; j > 1; j--) if (free(V.mad(A, this.S, j / 5)) < 0.2) { b = 0; break; } } this.bk += (b - this.bk) * ez(b < this.bk ? 6 : 2); } const B = V.mad(A, this.S, this.bk);
    // 後ろへ さがる：管が まがって いれば、まがりに そって さがる
    { const wd = lerp(z.cam || clamp(3.4 + ln.r * 0.55, 5, z.big ? 12.5 : 7.8), 2.6, sq), cs = V.dot(G.f, T), sg = cs < 0 ? -1 : 1, w2 = this.bend(ln, sg, wd); this.wd += (w2 - this.wd) * ez(w2 < this.wd ? 3 : 1.4); const al = ln.w * sstep(0.5, 0.9, Math.abs(cs)); this.bn = V.lerp(this.bn, V.mul(V.mad(V.norm(V.sub(Rail.at(ln.P, ln.s - sg * this.wd), Rail.at(ln.P, ln.s))), G.f, 1), al), ez(2.6)); }
    if (this.D > 2 && G.cam && !fast) { const e = V.sub(G.p, G.cam), l = V.len(e); this.hid = l > 2.5 && rayWall(G.cam, V.mul(e, 1 / l), l) < l - 1.6 ? this.hid + dt : Math.max(0, this.hid - dt * 3); } // 壁の 向こうに かくれている 時間
    let d = V.norm(V.mad(this.bn, G.f, -1)); { const c = -V.dot(d, G.f), m = 0.87; if (c < m) d = V.add(V.mul(G.f, -m), V.mul(V.norm(V.mad(d, G.f, c)), Math.sqrt(1 - m * m))); } /* 急な まがり角でも、主人公が 画面から はみ出さない 所まで */ let L = Math.max(cast(B, d, this.wd, 0.55), 0.4); if (G.mis) L = Mission.camL(B, d, L); this.D += (L - this.D) * ez(L < this.D ? 4.5 + 10 * sstep(0.1, -0.8, free(V.mad(B, d, this.D))) : 1.1); let C = V.mad(B, d, this.D); { const f = free(C), n = f < 0.4 ? V.mul(wallN(C), Math.min(0.4 - f, 1.2)) : [0, 0, 0]; this.po = V.lerp(this.po, n, ez(12)); C = V.add(C, this.po); } // 弁や 舌が 動いて カメラに ぶつかる ときは、おされて よける
    // 見る 向き：主人公が 画面の 下の ほうの まん中に おさまるまで、少しだけ 主人公の ほうへ
    { const X = V.cross(G.f, U), q = V.sub(A, C), zf = Math.max(V.dot(q, G.f), 0.3), ax = Math.atan2(V.dot(q, X), zf), ay = Math.atan2(V.dot(q, U), zf), lx = Math.atan(0.36 * th * asp), lo = Math.atan(0.40 * th), ex = clamp(ax - clamp(ax, -lx, lx), -0.5, 0.5), ey = clamp(ay < -lo ? ay + lo : ay > 0.15 ? ay - 0.15 : 0, -0.5, 0.4); this.ex += (ex - this.ex) * ez(3 + 5 * sstep(0.08, 0.3, Math.abs(ex - this.ex))); this.ey += (ey - this.ey) * ez(3);
      G.camF = V.norm(V.mad(V.mul(V.mad(V.mul(G.f, Math.cos(this.ex)), X, Math.sin(this.ex)), Math.cos(this.ey)), U, Math.sin(this.ey))); }
    this.put(C, dt, fast);
  },
  // 急な まがり角（うすい 弁や ひだを 回りこむ 所）の 少し 手前から、主人公との 間を つめる：後ろへ さがる 線が 壁に かからない 長さ
  bend(ln, sg, wd) { if (ln.w < 0.5 || wd < 3.5) return wd; let m = wd; for (const a of [0, 3, 6]) { const s = ln.s + sg * a, p = Rail.at(ln.P, s); for (let k = 1; k > 0.3; k -= 0.17) { const q = V.sub(Rail.at(ln.P, s - sg * wd * k), p), l = V.len(q); if (l < 0.5 || rayWall(p, V.mul(q, 1 / l), l) > l - 0.3 || k < 0.35) { m = Math.min(m, wd * k + a * 0.35); break; } } } return Math.max(m, Math.min(wd, 3.4)); },
  // 自分の 目で 見る（C キー）
  eye(dt) { this.stepBlink(dt); Route.step(); if (G.fast || !this.A) this.snap(); this.A = V.lerp(this.A, G.p, 1 - Math.exp(-dt * 12)); this.ln = Rail.lane(this.A); G.camF = G.f; this.put(V.mad(V.mad(this.A, G.u, 0.45), G.f, 0.2), dt, G.fast); G.dist = 0; Hero.fade = 0; },
  put(C, dt, fast) {
    const F = G.camF, fr = free(C); G.cam = C; G.dist = V.dist(C, G.p); G.fast = 0; G.roll = 0; G.nr = clamp(fr * 0.5, 0.03, 0.1); Hero.fade = clamp((G.dist - 0.9) / 1.1, 0, 1);
    // 体が ゆれる 演出は、酔い止めが「なし」の ときだけ
    if (!yoi() && G.shake > 0.05) { const s = Math.min(1.2, G.shake * G.shake) * 0.9, t = G.t * 31; G.cam = [C[0] + Math.sin(t) * s * 0.35, C[1] + Math.sin(t * 1.37 + 2) * s * 0.35, C[2] + Math.sin(t * 0.83 + 4) * s * 0.35]; }
    // 内視鏡の ふち：回る 速さと、壁の 流れる 速さから
    let v = 0; if (this.f0 && !fast) v = Math.acos(clamp(V.dot(this.f0, F), -1, 1)) / dt * 57 + V.dist(this.c0, C) / dt / Math.max(fr, 1.2) * 24; this.f0 = F; this.c0 = C; const w = sstep(45, 190, v) * [0, 0.72, 1][yoi()]; this.fr += (w - this.fr) * (1 - Math.exp(-dt * (w > this.fr ? 5 : 1.2)));
  },
  // 見えている 所の 大きさ：[横, 縦, ぼかし, こさ]
  frame() { if (G.show) return [2, 2, 1, 0]; const a = R.cv.clientWidth / Math.max(1, R.cv.clientHeight), k = this.fr; return a < 1 ? [lerp(1.75, 1.12, k), lerp(1.45, 0.82, k), lerp(0.55, 0.36, k), Math.min(0.96, k * 1.5)] : [lerp(1.45, 0.74, k), lerp(1.75, 1.12, k), lerp(0.55, 0.36, k), Math.min(0.96, k * 1.5)]; },
};
// 測る 道具（tools/yoi.js）用：画面の その 点が どのくらい 見えているか
function frameAt(x, y) { const [w, h, s, a] = Scope.frame(), ex = Math.abs(x) / w, ey = Math.abs(y) / h, d = Math.max((ex ** 5 + ey ** 5) ** 0.2, (ex + ey) * 0.66); return 1 - a * sstep(1, 1 + s, d); }
