'use strict';
// ───────── 場所から 場所へ：暗くせずに 歩いて 通りぬける ─────────
// となりの 場所を 先に 用意して、つなぎ目の 穴の 向こうに 本当に 描く。平らな面を こえたら 主人公の 場所・向き・速さを そのまま うつす
M.rinv = m => { const o = M.id(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 4 + j] = m[j * 4 + i]; for (let j = 0; j < 3; j++) o[12 + j] = -(m[12] * m[j * 4] + m[13] * m[j * 4 + 1] + m[14] * m[j * 4 + 2]); return o; };
// 体の 向き（x 右・y 頭・z 背中）と 同じ 向きの 場所。耳は 左耳（おくが 体の右・x が 前）、胃は 前後と 左右が 逆（x 左・z 前）
const FRB = { nose: 1, mouth: 1, throat: 1, trachea: 1, esoph: 1 }, FRE = { ear: 1, midear: 1 }, FRS = { stomach: 1 };
const toBody = (id, v) => FRE[id] ? [v[2], v[1], -v[0]] : FRS[id] ? [-v[0], v[1], -v[2]] : v, ofBody = (id, v) => FRE[id] ? [-v[2], v[1], v[0]] : FRS[id] ? [-v[0], v[1], -v[2]] : v, bodied = id => FRB[id] || FRE[id] || FRS[id];
const Near = {
  L: [], n: 0,
  clear() { this.L = []; },
  // 相手の 場所 → いまの 場所 への 変換
  make(e, w) {
    const id = G.W.id, a = G.W.z.ports[e.p], b = w.z.ports[e.q], z = w.z; let X, Y, Zx; if (bodied(id) && bodied(w.id)) [X, Y, Zx] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => ofBody(id, toBody(w.id, v)));
    else { const d1 = a.n, d2 = V.mul(b.n, -1), side = (u, d) => { let s = V.mad(u, d, -V.dot(u, d)); if (V.len(s) < 0.2) return null; return V.norm(s); }, any = d => side(Math.abs(d[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0], d), s1 = side(G.Up, d1) || side(G.u, d1) || any(d1), s2 = side(upOf(z), d2) || any(d2), t1 = V.cross(d1, s1), t2 = V.cross(d2, s2); [X, Y, Zx] = [0, 1, 2].map(i => V.add(V.add(V.mul(d1, d2[i]), V.mul(s1, s2[i])), V.mul(t1, t2[i]))); }
    const T = M.basis([0, 0, 0], X, Y, Zx), t = V.sub(a.c, M.dir(T, b.c)); T[12] = t[0]; T[13] = t[1]; T[14] = t[2]; return this.wrap(e, w, T, M.rinv(T));
  },
  wrap(e, w, T, Ti) { const a = G.W.z.ports[e.p], b = w.z.ports[e.q], m = z => V.lerp(z.look.a0, z.look.a1, 0.55); return { e, w, T, Ti, c: a.c, n: a.n, r: a.r, b, am: 0, d: 0, up: upOf(w.z), col: V.lerp(m(G.W.z), m(w.z), 0.5), amb: V.lerp(G.W.z.amb, w.z.amb, 0.5) }; },
  async prep(w, how) { if (w.busy) return w.busy; if (w.rdy) return; w.busy = (async () => { await stock(w); if (G.mis) await Things.need(['ray', 'loop', 'spot', 'orb', ...(G.mis.d.need || [])]); await Cells.fill(w); w.rdy = 1; })().finally(() => { w.busy = null; }); return w.busy; },
  step(dt) {
    for (const k of this.L) { k.d = V.dist(G.p, k.c); k.near = k.d < 20 + k.r; k.am = Math.min(1, k.am + dt * 1.5); } if (this.n++ % 8 || G.mode !== 'play' && G.mode !== 'title') return;
    const L = G.exits.filter(e => e.q).map(e => [V.dist(G.p, e.at), e]).sort((a, b) => a[0] - b[0]); let k = 0; const on = []; for (const [, e] of L.slice(0, 3).reverse()) { const w = World.cache.get(e.to); if (w) { World.cache.delete(e.to); World.cache.set(e.to, w); } } // 近い 場所ほど 取っておく
    for (const [d, e] of L) { if (k++ > 2) break; const w = World.cache.get(e.to); if (!w) { if (G.mode === 'play' && (d < 90 || k < 3)) World.prefetch(e.to); continue; } if (!w.rdy) { this.prep(w, e.in); continue; } if (d > 150 || on.length > 1) continue; if (w.z.pre && !this.L.some(q => q.e.p === e.p)) { if (this.L.some(q => q.w === w)) continue; w.z.pre(e.in); } on.push(this.L.find(q => q.e.p === e.p && q.w === w) || this.make(e, w)); }
    this.L = on;
  },
  // つなぎ目の 面より 先：同じ 太さの 管が つづいている ものとして あつかう（カメラが まだ 手前の 場所に いるとき など）
  at(p) { for (const k of this.L) { if (!k.near) continue; const x = p[0] - k.c[0], y = p[1] - k.c[1], z = p[2] - k.c[2], a = x * k.n[0] + y * k.n[1] + z * k.n[2]; if (a <= 0 || a > 18) continue; const ro = Math.sqrt(Math.max(0, x * x + y * y + z * z - a * a)); if (ro < k.r + 3) return [k.r - ro, k, a, ro]; } return null; },
  // 面を こえたか
  gate(dt) {
    for (const e of G.exits) { if (!e.q) continue; const P = G.W.z.ports[e.p], d = V.sub(G.p, P.c), a = V.dot(d, P.n); if (a < 0.05 || a > 5 || V.dot(d, d) - a * a > (P.r + 1.5) ** 2) continue; const k = this.L.find(q => q.e.p === e.p); if (k && k.w.rdy) { cross(k); return true; }
      G.p = V.mad(G.p, P.n, -a - 0.02); const vn = V.dot(G.v, P.n); if (vn > 0) G.v = V.mad(G.v, P.n, -vn); this.wt = (this.wt || 0) + dt; if (this.wt > 0.6 && G.t - (this.wm || -9) > 5) { this.wm = G.t; UI.msg('この先を 用意しています…'); } const w = World.cache.get(e.to); if (w) this.prep(w, e.in); else World.get(e.to).catch(() => 0); return false; } this.wt = 0; return false;
  },
};
function cross(k) {
  const X = k.Ti, e = k.e, w = k.w, z = w.z, old = G.W, how0 = G.how, D = v => M.dir(X, v), Pt = p => M.pt(X, p), P = z.ports[e.q]; if (z.pre) z.pre(e.in);
  const Up = upOf(z) /* 向きは make で 合わせてあるので、まっすぐ 通れば 画面は 回らない */, sw = G.sw && z.kind === 7 && old.z.kind === 5, ride = G.ride, ents = G.ents.filter(q => q === ride || !q.cell && !q.germ && V.dist(q.p, G.p) < 16), pts = G.pts.filter(q => V.dist(q.p, G.p) < 26); for (const q of ents) { q.p = Pt(q.p); q.v = D(q.v); if (q.up) q.up = D(q.up); q.life = Math.min(q.life, q.t + 30); } for (const q of pts) { q.p = Pt(q.p); q.v = D(q.v); }
  const st = { p: Pt(G.p), v: D(G.v), f: D(G.f), u: D(G.u), body: D(G.body), lo: G.lo && D(G.lo), upv: D(G.upv || G.u), cam: Pt(G.cam), camF: D(G.camF), climb: G.climb && D(G.climb), wire: G.wire && { ...G.wire, t: D(G.wire.t), n: D(G.wire.n) }, Up }, go2 = { ground: G.ground, hT: G.hT, airT: G.airT, y0: 0, gust: 0 }, ca = G.mis && G.mis.carry; if (ca) { ca.p = Pt(ca.p); ca.at = ca.p; }
  settle(w, e.in, st, true); Object.assign(G, go2); Scope.warp(Pt, D); Guide.cross(X); G.y0 = V.dot(G.p, Up); if (G.climb) G.ground = false; G.ents = ents.concat(G.ents.filter(q => V.dist(q.p, G.p) > 30)); G.ride = ride && ents.includes(ride) && !ride.cell ? ride : null; if (ride && !G.ride) G.ents = G.ents.filter(q => q !== ride); G.pts = pts; if (sw) G.sw = { t: 0.36 };
  // もと来た 口は、もと来た 場所へ つながる
  const i = G.exits.findIndex(q => q.p === e.q), o = G.exits[i], b = { to: old.id, p: e.q, q: e.p, in: how0, r: P.r, at: P.c, back: 1, label: o && o.to === old.id ? o.label : `${old.z.name}へ もどる` }; if (i >= 0) G.exits[i] = b; else G.exits.push(b); UI.marks(z);
  const m = Near.wrap(b, old, X, k.T); m.am = 1; m.near = true; m.d = V.dist(G.p, m.c); m.col = k.col; Near.L = [m]; Near.n = 1; if (G.mis) Mission.enter(true); if (z.gate && V.dist(z.gate.p, G.p) < 45) { G.gate = 1; G.gateT = 12; }
}
