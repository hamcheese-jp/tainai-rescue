'use strict';
// ───────── 道しるべ：行き先まで 体の中に のびている 糸（mm の 場所）と、光る 薬（細胞の 大きさの 場所） ─────────
//  本物の 検査でも、細い 管を 先へ 進む ときは「ガイドワイヤー」という 細い 針金を 先に 通し、それに そって 道具を 入れる。血や リンパの 流れは、緑に 光る 薬（ICG）で 見る（出典は cases.js の SRC wire・icg）
//  道は scope.js の Route（歩いて 行ける 所を たどった 線）。ここでは それを 床に 下ろして 見せる だけ
const Guide = {
  ver: -1, cur: null, old: null, t: 0, gen: null,
  on: () => Save.d.guide !== 0 && !G.show,
  // 針金が 入る 大きさの 場所か（目の 中は、本物の 検査と 同じ 緑に 光る 薬）。太さは 本物と 同じ：耳 0.36mm（0.014インチ）、ほか 0.46mm（0.018インチ）
  wired: z => (z.size || 2) > 0.3 && z.kind !== Z.eye.kind, thick: z => z.kind <= 1 ? 0.18 : 0.23,
  // まん中の 線 P を、床の がわ（まっすぐ 上下の 管では 前と 同じ がわ）へ 下ろす
  *lay(w, P) {
    const F = w.F, U = G.Up, deep = swims(w.z) && !this.wired(w.z), air = !swims(w.z), n = Math.max(2, Math.round(P.len / 1.1)), ports = Object.values(w.z.ports || {}), R0 = this.thick(w.z) + 0.03; let q = [], d = null, t0 = 0;
    for (let i = 0; i <= n; i++) {
      if (i % 6 === 5) yield; const a = P.at(P.len * i / n), T = a.d, p = a.p; let g = V.mad(V.mul(U, -1), T, V.dot(U, T)); const gl = V.len(g); if (!d) d = gl > 0.2 ? V.mul(g, 1 / gl) : V.norm(V.cross(Math.abs(T[0]) > 0.8 ? [0, 0, 1] : [1, 0, 0], T));
      d = V.mad(d, T, -V.dot(d, T)); d = V.norm(V.len(d) > 0.05 ? d : g); if (gl > 0.05) d = V.norm(V.lerp(d, V.mul(g, 1 / gl), 0.6 * gl * gl));
      let t = 0; const o = ports.find(o => { const e = V.sub(p, o.c), h = V.dot(e, o.n); return h > -0.4 && h < 12 && V.dot(e, e) - h * h < (o.r + 2) ** 2; }); if (o) t = Math.min(t0 || 99, Math.max(o.r - R0, 0)); // つなぎ目の 先は 同じ 太さの 管
      else { for (let k = 0; k < 30 && t < 16; k++) { const f = F.at(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t) - R0; if (f < 0.02) break; t += Math.max(f * 0.9, 0.05); } if (deep) t = Math.min(t, a.r * 0.55); else if (air) t = Math.min(t, a.r * lerp(0.28, 1.6, sstep(0.3, 0.75, gl))); /* まっすぐ 上下の 管では、まん中の 近くに たれ下がる */ } t0 = t; q.push(V.mad(p, d, t));
    }
    for (let k = 0; k < 6; k++) { yield; q = q.map((p, i) => { if (!i || i === q.length - 1) return p; let m = V.lerp(p, V.lerp(q[i - 1], q[i + 1], 0.5), 0.6); const f = F.at(m[0], m[1], m[2]); if (f < R0 && !ports.some(o => V.dot(V.sub(m, o.c), o.n) > -0.6 && V.dist(m, o.c) < o.r + 12)) m = V.mad(m, F.grad(m[0], m[1], m[2], 0.5), Math.min(R0 - f, 0.8)); return m; }); } return q; // 針金は こしが あるので、ひだの 上を まっすぐ わたる
  },
  *tube(q, r, N = 12) {
    const n = q.length, v = new Float32Array(n * N * 10), ix = new Uint32Array((n - 1) * N * 6); let x = null, s = 0; for (let i = 0; i < n; i++) {
      if (i % 12 === 11) yield; const T = V.norm(V.sub(q[Math.min(n - 1, i + 1)], q[Math.max(0, i - 1)])); x = x || (Math.abs(T[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]); x = V.norm(V.mad(x, T, -V.dot(x, T))); const y = V.cross(T, x); if (i) s += V.dist(q[i], q[i - 1]); const rr = i === n - 1 ? r * 0.4 : r;
      for (let j = 0; j < N; j++) { const a = j / N * TAU, m = V.add(V.mul(x, Math.cos(a)), V.mul(y, Math.sin(a))), o = (i * N + j) * 10; v.set(V.mad(q[i], m, rr), o); v.set(m, o + 3); v[o + 6] = s; v[o + 7] = Math.cos(a); v[o + 8] = Math.sin(a); v[o + 9] = 1; }
      if (i < n - 1) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N, o = (i * N + j) * 6; ix.set([a, b, a + N, b, b + N, a + N], o); }
    } yield; return R.mesh({ v, i: ix });
  },
  *make(w, P) { const q = yield* this.lay(w, P); return { k: 0, M: M.id(), q, len: P.len, m: this.wired(w.z) ? yield* this.tube(q, this.thick(w.z)) : null, s: 0 }; },
  drop(g) { if (g && g.m) g.m.free(); },
  step(dt) {
    this.t += dt; const P = this.on() && Route.id === G.W.id && (G.mode === 'play' || G.mode === 'pause') ? Route.P : null; if (!P) { if (this.cur) { this.drop(this.old); this.old = this.cur; this.cur = null; } this.ver = -1; this.gen = null; }
    else if (this.ver !== Route.ver) { this.ver = Route.ver; this.gen = this.make(G.W, P); }
    if (this.gen) { const r = spend(this.gen, 1.5); if (r) { this.gen = null; this.drop(this.old); this.old = this.cur; this.cur = r.value; } }
    if (this.cur) { this.cur.k = Math.min(1, this.cur.k + dt * 2.2); if (!this.cur.m) { const L = this.cur.q; let b = 0, bd = 1e9; L.forEach((p, i) => { const d = V.dist(p, G.p); if (d < bd) { bd = d; b = i; } }); this.cur.s += (b * 1.1 - this.cur.s) * Math.min(1, dt * 4); } } if (this.old && (this.old.k -= dt * 2.6) <= 0) { this.drop(this.old); this.old = null; }
  },
  // 場所を こえた：前の 糸は そのまま うつして、消えるまで 見せる
  cross(X) { this.drop(this.old); this.old = this.cur ? { ...this.cur, M: X } : null; this.cur = null; this.ver = -1; this.gen = null; },
  draw(L) { for (const g of [this.cur, this.old]) if (g && g.m) L.push({ mesh: g.m, M: g.M, mat: 13, col: [0.03, 0.20, 0.62, 0], pm: [this.thick(G.W.z), 0.045, this.t * 15 % 46, 1.2], bf: [0, 1], fade: g.k < 1 ? g.k : undefined, keep: 1 }); },
  // 光る 薬：道に そって、行き先の ほうへ ゆっくり 流れる
  puffs(add) {
    for (const g of [this.cur, this.old]) { if (!g || g.m) continue; const L = g.q, n = touch ? 64 : 84, span = 42, X = g.M; for (let i = 0; i < n; i++) { const h = (i * 0.61803) % 1, u = ((i / n * span + this.t * 6) % span), s = g.s - 6 + u, k = s / 1.1, j = Math.floor(k); if (j < 0 || j >= L.length - 1) continue; const p = V.lerp(L[j], L[j + 1], k - j), a = i * 2.4 + this.t * 0.3, o = 0.1 + 0.32 * h; p[0] += Math.cos(a) * o; p[1] += Math.sin(a) * o; p[2] += Math.sin(a * 1.7) * o; const q = X ? M.pt(X, p) : p, c = V.dist(q, G.cam); add(q, 0.75 + 0.55 * h + 0.012 * u, 10, g.k * sstep(0, 6, u) * sstep(span, span - 14, u) * sstep(2, 6, c), h, 1); } }
  },
};
