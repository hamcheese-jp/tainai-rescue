'use strict';
// ───────── 動きかた：上下は 患者の 向きで きまる 重力。空気の所は 歩く・よじのぼる・落ちる、体液と 血の中は 泳ぐ ─────────
// 場所の 向き：y＝頭のほう、z＝背中のほう、x＝患者の 右（鼻・口・のど・気管・食道。胃と 膀胱は x＝左・z＝前、耳は 左耳で x＝前・z＝おく。ちがう 場所は ups で 書く）
const POSE = {
  stand: { nm: '体を 起こしている', up: [0, 1, 0] },
  lie: { nm: 'あおむけ', up: [0, 0, -1] },
  left: { nm: '左を下に ねている', up: [1, 0, 0] },
};
const swims = z => !z.air || !!z.swim;
// その場所での「上」。泳ぐ場所では、見やすい向きに 決めておく（重力は ほとんど 感じない 大きさ・液の中）
function upOf(z, pose = G.pose) { if (swims(z)) return z.up || [0, 1, 0]; const u = z.ups; return u ? u[pose] || u.stand || [0, 1, 0] : POSE[pose].up; }

// ── たまった液：どの 向きでも、同じ 量が いちばん低い所に たまる ──
const Liq = {
  lv: null, // { y:高さ, q:[横, 奥, 半径], X, Z }
  setup(w, up) { const d = G.mis && G.mis.d; return this.lv = d && w.z.liq && (d.dry && w.z.liq.acid || d.scope && w.z.jaw) ? null : this.of(w, up); }, // 内視鏡の ときは 胃液（dry）や つばを 先に 吸い取ってある
  of(w, up) {
    const z = w.z; if (!z.liq) return null; const key = up.join(), C = w.liqs || (w.liqs = {}); if (C[key]) return C[key];
    const F = w.F, cells = w.free || (w.free = (() => { const o = [], s = Math.max(F.h * 1.6, 1); for (let x = F.min[0] + s; x < F.max[0] - s; x += s) for (let y = F.min[1] + s; y < F.max[1] - s; y += s) for (let q = F.min[2] + s; q < F.max[2] - s; q += s) if (F.at(x, y, q) > 0) o.push(x, y, q); return o; })()), n = cells.length / 3, ok = z.liq.ok;
    let vol = 0; for (let i = 0; i < n; i++) if (cells[i * 3 + 1] < z.liq.y && (!ok || ok(cells[i * 3], cells[i * 3 + 1], cells[i * 3 + 2]))) vol++;
    const hs = []; for (let i = 0; i < n; i++) { const x = cells[i * 3], y = cells[i * 3 + 1], q = cells[i * 3 + 2]; if (!ok || ok(x, y, q)) hs.push([x * up[0] + y * up[1] + q * up[2], i]); } hs.sort((a, b) => a[0] - b[0]); const lv = up[1] > 0.99 ? z.liq.y : hs[Math.min(vol, hs.length - 1)][0];
    const X = Math.abs(up[1]) > 0.9 ? [1, 0, 0] : V.norm(V.cross([0, 1, 0], up)), Zx = V.cross(X, up); let a = 0, b = 0, m = 0; for (const [h, i] of hs) if (h < lv + 2) { const p = [cells[i * 3], cells[i * 3 + 1], cells[i * 3 + 2]]; a += V.dot(p, X); b += V.dot(p, Zx); m++; } a /= m || 1; b /= m || 1;
    let R = 0; for (const [h, i] of hs) if (h < lv + 3) { const p = [cells[i * 3], cells[i * 3 + 1], cells[i * 3 + 2]]; R = Math.max(R, Math.hypot(V.dot(p, X) - a, V.dot(p, Zx) - b)); } return C[key] = { y: lv, q: [a, b, R + 4], X, Z: Zx };
  },
};
// 液の 高さを 測る向き。逆流（食道）は 管にそって 上がってくる
const lqU = () => G.reflux != null ? [0, 1, 0] : G.Up, hgt = p => V.dot(p, lqU());
function liqLevel() { return G.reflux != null ? G.reflux : Liq.lv ? Liq.lv.y + G.liqY + (G.W.z.jaw && G.Up[1] > 0.9 ? Math.min(0, (G.jaw + 0.1) * 90) : 0) : -1e9; } // 口を あけると、舌の下の つばも 下あごと いっしょに 下がる

// ── 見まわす：カメラは いつも 重力に まっすぐ（かたむかない） ──
function level(f, up, lim = 0.93) { const c = V.dot(f, up); if (Math.abs(c) <= lim) return f; const s = Math.sign(c); let h = V.mad(f, up, -c); if (V.len(h) < 0.02) h = V.mad(G.u, up, -V.dot(G.u, up)); if (V.len(h) < 0.02) h = Math.abs(up[1]) > 0.7 ? [0, 0, 1] : [0, 1, 0]; h = V.norm(V.mad(h, up, -V.dot(h, up))); return V.norm(V.mad(V.mul(h, Math.sqrt(1 - lim * lim)), up, lim * s)); }
// 手で 回す 分は そのまま、ひとりでに 回る 分は ゆっくり（Scope.auto：管の 奥や 目標の ほうへ そろえる）
function look(dt, play) {
  const Up = G.Up, sens = 0.0042, sx = G.stick[0], S = Scope; if (G.mx || G.my) { G.lookT = 0; S.tg = null; } else G.lookT += dt;
  S.rx -= G.mx * sens; S.ry -= G.my * sens * 0.75; G.mx = G.my = 0; const kd = 1 - Math.exp(-dt * 26), cap = 3.4 * dt, dx = clamp(S.rx * kd, -cap, cap), dy = clamp(S.ry * kd, -cap, cap); S.rx -= dx; S.ry -= dy;
  let c = V.dot(G.f, Up), h = V.mad(G.f, Up, -c), l = V.len(h); h = l > 0.01 ? V.mul(h, 1 / l) : V.norm(V.mad(G.u, Up, -V.dot(G.u, Up))); let el = Math.asin(clamp(c, -1, 1));
  // 左の 親指を 横へ 大きく たおすと、ゆっくり 向きも かわる
  let vy = play && G.lookT > 0.25 && G.stick[1] > -0.6 && !G.climb ? -Math.sign(sx) * sstep(0.34, 1, Math.abs(sx)) * (S.tube() ? 0.45 : 1.05) * sstep(0.12, 0.75, Math.cos(el)) : 0, vp = 0; // 管の 中では、向きは ひとりでに そろうので ゆっくり。真下や 真上を 見ている ときは 回さない（絵が こまのように 回って 酔う）
  if (G.turn > 0) { G.turn = 0; S.face(h); } const T = S.tg ? S.tgStep(dt) : S.auto(play);
  if (T) {
    const tc = V.dot(T.d, Up), th = V.mad(T.d, Up, -tc), tl = V.len(th), q = S.tg ? 1 : 1 - sstep(0.34, 0.8, Math.abs(sx)) * (S.tube() ? 0.5 : 1); if (tl > 0.02) { const t = V.mul(th, 1 / tl), a0 = Math.atan2(V.dot(V.cross(h, t), Up), V.dot(h, t)), a = Math.sign(a0) * Math.max(0, Math.abs(a0) - (S.tg ? 0 : 0.05)); vy += clamp(a * T.k, -T.m, T.m) * q * sstep(0.08, 0.45, tl); }
    vp = clamp((clamp(Math.asin(clamp(tc, -1, 1)), -1.22, 1.22) - el) * T.k, -T.m, T.m) * 0.8;
  } else if (play && !swims(G.W.z) && !G.ground && !G.climb && G.airT > 0.6 && G.lookT > 0.9) vp = clamp((-0.45 - el) * 0.8, -0.4, 0.4); // 落ちる 間は 少し 下
  if (G.lookT < 0.1) S.yv = S.pv = 0; const ke = 1 - Math.exp(-dt * 5); S.yv += (vy - S.yv) * ke; S.pv += (vp - S.pv) * ke;
  const yaw = dx + S.yv * dt; if (yaw) h = V.norm(V.mad(V.mul(h, Math.cos(yaw)), V.cross(Up, h), Math.sin(yaw))); el = clamp(el + dy + S.pv * dt, -1.35, 1.35);
  G.f = V.norm(V.mad(V.mul(h, Math.cos(el)), Up, Math.sin(el))); const u = V.norm(V.mad(Up, G.f, -V.dot(Up, G.f))); G.u = V.dot(G.u, u) > 0.9999 ? u : V.norm(V.lerp(G.u, u, Math.min(1, dt * lerp(1.1, 4.5, sstep(0.15, 0.6, Math.cos(el)))))); /* 真下や 真上を 見ている ときは、絵が くるくる 回らないように ゆっくり */ G.u = V.norm(V.mad(G.u, G.f, -V.dot(G.u, G.f)));
}

// 速さ（1秒に すすむ 長さ。身長は 2）。本物の 人は 歩き 1.6・走り 6 くらい。体の中は 広いので 少しだけ 速くしてある
const SPD = { walk: 3.9, run: 8.2, climb: 3.4, climbF: 6, slide: 10, slideF: 16, swim: 17, swimF: 34 };
// ── せまい つなぎ目に もぐりこむ：穴へ 向かって 進むと、まん中の 線に そって 体が 入っていく ──
function squeeze(iy) {
  if (!(iy > 0.2)) return null; for (const e of G.exits) { if (!e.q) continue; const P = G.W.z.ports[e.p]; if (P.r > 3.5) continue; const q = V.sub(G.p, P.c); if (V.dot(q, q) > 200) continue; const a = V.dot(q, P.n), c = V.dot(G.f, P.n), ax = V.mad(q, P.n, -a), ro = V.len(ax), len = P.q ? V.dist(P.q, P.c) : P.r < 0.8 ? 2.8 : 1.5; if (a > 0.6 || Math.abs(c) < 0.3) continue;
    if (c > 0 ? a > -len - 1.8 && ro < P.r + 1.5 : a > -len + 0.3 && ro < P.r + 0.3) return { P, a, ro, ax, s: Math.sign(c), d: V.mul(P.n, Math.sign(c)), in: ro < P.r * 0.75 + 0.1 }; } return null;
}
// ── 道しるべの 針金に つかまる：落ちつづけると どんどん 速くなって 酔いやすい。本物の 道具が 針金に そって 進むのと 同じに、いつも 同じ 速さで すべりおりる・のぼる ──
const Wire = {
  // いちばん 近い 所：c 点、t 行き先の ほうへの 向き、d きょり、a・b まえと うしろの のこり
  near(p) {
    const g = Guide.cur; if (!g || !g.m || Route.id !== G.W.id) return null; const L = g.q, n = L.length; let b = 0, bd = 1e9, f = 0;
    for (let i = 0; i < n - 1; i++) { const a = L[i], q = L[i + 1], x = q[0] - a[0], y = q[1] - a[1], z = q[2] - a[2], t = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y + (p[2] - a[2]) * z) / (x * x + y * y + z * z || 1), 0, 1), d = (a[0] + x * t - p[0]) ** 2 + (a[1] + y * t - p[1]) ** 2 + (a[2] + z * t - p[2]) ** 2; if (d < bd) { bd = d; b = i; f = t; } }
    return { c: V.lerp(L[b], L[b + 1], f), t: V.norm(V.sub(L[Math.min(n - 1, b + 3)], L[Math.max(0, b - 2)])), d: Math.sqrt(bd), a: n - 1 - b - f, b: b + f };
  },
  // 手が とどく 所に、まっすぐ 上下に のびた 針金が あれば つかむ
  grab(look) {
    if (G.wireT > 0) return false; const q = this.near(G.p); if (!q || q.d > 6.8 || q.a < 3 || q.b < 1 || Math.abs(V.dot(q.t, G.Up)) < 0.5 || look && Math.abs(V.dot(q.t, G.f)) < 0.55) return false; let n = V.sub(G.p, q.c); if (q.d > 0.6 && rayWall(G.p, V.mul(n, -1 / q.d), q.d) < q.d - 0.4) return false;
    n = V.mad(n, q.t, -V.dot(n, q.t)); if (V.len(n) < 0.05) n = V.cross(q.t, Math.abs(q.t[0]) > 0.8 ? [0, 0, 1] : [1, 0, 0]); G.wire = { t: q.t, n: V.norm(n), v: V.dot(G.v, q.t), h: 0 }; G.climb = null; G.ground = false; if (!G.saidW) { G.saidW = 1; UI.msg('針金に つかまった。前で すべりおりる・のぼる、ジャンプで 手を はなす', 5); } return true;
  },
  off(t) { G.wire = null; G.wireT = t; G.airT = 0.01; G.y0 = V.dot(G.p, G.Up); },
};
// ── 動く ──
function climbStart(p, w) { const d = rayWall(p, w, 1.5); if (d > 1.35) return null; const n = wallN(V.mad(p, w, Math.max(0, d - 0.12))); return V.dot(n, w) < -0.35 && V.dot(n, G.Up) < 0.5 ? n : null; }
function move(dt, play) {
  const z = G.W.z, Up = G.Up, Dn = V.mul(Up, -1), r = V.norm(V.cross(G.f, G.u)), K = G.key; G.gn = Up;
  let ix = G.stick[0] + (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), iy = G.stick[1] + (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0), iz = G.up + (K[' '] ? 1 : 0) - (K.control || K.q ? 1 : 0); if (!play) ix = iy = iz = 0; const il = Math.hypot(ix, iy, iz); if (il > 1) { ix /= il; iy /= il; iz /= il; } if (G.trig && play) fire();
  const fast = (G.dash || K.shift) && play, big = z.big || (z.kind >= 4 && z.kind < 10 ? 1.35 : 1), fl = flowAt(G.p), wind = V.len(fl), dep = liqLevel() - hgt(G.p); // dep：水面から どれだけ 下か
  const wet = swims(z) || dep > (G.ground ? 0.55 : 0.05); let wish = V.add(V.add(V.mul(r, ix), V.mul(G.f, iy)), V.mul(wet ? Up : G.u, iz)), mode = 'walk', vis = 0, up = Up, face = null; G.wish = wish; G.wishL = Math.min(1, il); if (G.mis && G.mis.carry) wish = V.mul(wish, 0.85); G.aimT = Math.max(0, G.aimT - dt); if (!(iz > 0)) G.jl = false; G.grabT = Math.max(0, (G.grabT || 0) - dt);
  const fh = V.norm(V.mad(G.f, Up, -V.dot(G.f, Up))), rh = V.cross(fh, Up); let w = V.add(V.mul(rh, ix), V.mul(fh, iy)); const wl = Math.min(1, V.len(w)); if (wl > 0.02) w = V.norm(w); // 床の上で 行きたい 向き
  if (play) pickTarget(dt); if (G.ride || G.hold || wet) G.climb = G.wire = null; G.wireT = Math.max(0, (G.wireT || 0) - dt);
  const sq = play && !G.ride && !G.hold && !(G.fly > 0) ? squeeze(iy) : null; G.sq = clamp((G.sq || 0) + (sq && (sq.in || sq.P.r < 1.4) ? dt * 3 : -dt * 3), 0, 1); if (sq) G.sqd = sq.d;
  if (sq && (sq.P.r < 1.9 || !wet && !G.ground)) { const sp = (fast ? SPD.run : SPD.walk) * 0.62 * iy; mode = wet ? 'swim' : 'crawl'; G.climb = null; G.ground = false; G.airT = 0; G.hT = 0.55; G.y0 = V.dot(G.p, Up); const v = V.mad(V.mul(sq.d, sp * (sq.in ? 1 : 0.35)), sq.ax, -Math.min(5, 2.6 / Math.max(sq.ro, 0.2))); G.v = V.lerp(G.v, v, 1 - Math.exp(-dt * 9)); vis = sp; face = sq.d; up = V.norm(V.mad(Up, sq.d, -V.dot(Up, sq.d))); }
  else if (G.fly > 0) { mode = 'air'; G.ground = false; G.airT = 0; G.climb = null; face = G.f; vis = 2; } // 息に のって 飛んでいる
  else if (G.ride) { // のっている
    const e = G.ride; mode = 'ride'; G.ground = false; if (il > 0.5 && fast || !G.act && G.rideOff || iz > 0 && !G.jl) { G.ride = null; G.jl = true; G.v = V.mad(V.mad(e.v, wish, 6), e.up, 7); } else { e.up = V.norm(V.lerp(e.up, Up, Math.min(1, dt * 1.5))); up = e.up; const want = V.mad(e.p, e.up, e.r * e.s * (e.sit || 0.80) + 0.62); G.v = V.mul(V.sub(want, G.p), 1 / Math.max(dt, 0.004)); const sp = V.len(G.v), mx = V.len(e.v) + 14; if (sp > mx) G.v = V.mul(G.v, mx / sp); e.v = V.mad(e.v, wish, 9 * dt); }
  } else if (G.hold) { mode = 'hold'; const n = groundN(G.p, G.f, r), d = free(G.p); G.v = V.mul(G.v, Math.exp(-dt * 14)); G.v = V.mad(G.v, fl, 0.25 * dt); G.v = V.mad(G.v, n, (0.70 - d) * 60 * dt); const fl0 = V.dot(n, Up) > 0.6; face = fl0 ? fh : V.mul(n, -1); up = fl0 ? n : V.mad(Up, n, -V.dot(Up, n)); if (V.len(up) < 0.2) up = fh; up = V.norm(up); if (wind > 120 && Math.random() < dt * 0.5) { G.hold = false; G.act = false; UI.msg('手が はなれた！'); } G.ground = false; G.airT = 0; }
  else if (wet) { // 泳ぐ
    mode = 'swim'; G.ground = false; G.airT = 0; { const ln = Scope.ln; if (play && iy > 0.4 && ln && ln.P === Route.P && Route.id === G.W.id) { const t = Rail.dir(ln.P, ln.s, 3, 1), c = V.dot(G.f, t), q = V.sub(Rail.at(ln.P, ln.s + 3), G.p), e = V.mad(q, t, -V.dot(q, t)), l = V.len(e); if (c > 0.3 && l > 0.4 && ix * V.dot(e, r) > -0.15 * l && rayWall(G.p, V.mul(e, 1 / l), l) > l - 0.5 /* 壁の 向こうの 道へは よせない */) wish = V.mad(wish, e, 0.42 * Math.min(1, l / 2) / l * iy * sstep(0.3, 0.8, c)); } } /* 道しるべに そって 泳ぐ とき：少しだけ 道の まん中へ よせる（穴の ふちに ひっかからない） */ const acc = (fast ? SPD.swimF : SPD.swim) * big; G.v = V.mad(G.v, wish, acc * dt); G.v = V.mad(G.v, V.sub(fl, G.v), 1 - Math.exp(-dt * 3.6)); if (!swims(z)) { G.v = V.mad(G.v, Up, clamp(dep - 0.35, -0.6, 1) * 7 * dt); if (iz > 0 && dep < 0.7) { const n = climbStart(G.p, fh); if (n) { G.v = V.mad(G.v, Up, 9 * dt * 10); } } } vis = V.len(V.sub(G.v, V.mul(fl, 0.6))); if (il > 0.1 || vis > 3) face = il > 0.1 ? V.norm(V.mad(wish, G.f, 0.25)) : V.norm(V.mad(G.f, G.v, 0.02)); up = G.u;
    if (!swims(z) && wl > 0.3) { const n = climbStart(G.p, w); if (n && dep < 1.0) { G.climb = n; G.climbT = 0; } } // 液から 壁へ 上がる
  } else if (G.wire) { // 針金に つかまっている。場所を こえて 新しい 針金が 出るまでは、管に そって そのまま 進む
    mode = 'climb'; G.ground = false; G.airT = 0; const W = G.wire, q = Wire.near(G.p), ok = q && q.d < 8, ln = Scope.ln; let t = q && q.t; if (ok) W.h = 0; else { W.h += dt; t = ln && ln.w > 0.4 ? Rail.dir(ln.P, ln.s, 2, 2) : W.t; if (V.dot(t, W.t) < 0) t = V.mul(t, -1); } W.t = V.norm(V.lerp(W.t, t, Math.min(1, dt * 8)));
    const rise = V.dot(W.t, Up), k = iy * (V.dot(G.f, W.t) > -0.35 ? 1 : -1), sp = k * (k * rise > 0 ? fast ? SPD.climbF : SPD.climb : fast ? SPD.slideF : SPD.slide) * Math.sqrt(big); W.v += (sp - W.v) * (1 - Math.exp(-dt * 4)); if (ok) { let n = V.sub(G.cam, q.c); n = V.mad(n, W.t, -V.dot(n, W.t)); if (V.len(n) > 0.4) W.n = V.norm(V.lerp(W.n, V.norm(n), Math.min(1, dt * 1.8))); } /* 針金の、カメラの ある 側へ ゆっくり まわる（針金に かくれない） */ W.n = V.norm(V.mad(W.n, W.t, -V.dot(W.n, W.t)));
    let e = ok ? V.sub(V.mad(q.c, W.n, 0.52), G.p) : [0, 0, 0]; e = V.mad(e, W.t, -V.dot(e, W.t)); const el = V.len(e); G.v = V.lerp(G.v, V.mad(V.mul(e, Math.min(7, 6 / Math.max(el, 0.01))), W.t, W.v), 1 - Math.exp(-dt * 10)); vis = k * rise > 0 ? Math.abs(W.v) : 0; face = V.mul(W.n, -1); up = V.mul(W.t, rise < 0 ? -1 : 1);
    const hd = rayWall(G.p, Dn, 2.2); if (iz > 0 && !G.jl) { G.jl = true; Wire.off(1.4); G.grabT = 0.3; G.v = V.mad(V.mul(G.v, 0.5), W.n, 6); Snd.jump(); } else if (wind > 62) { Wire.off(1); G.airT = -0.3; } else if (W.h > 1.8 || ok && (k > 0 ? q.a < 1 : k < 0 && q.b < 0.6)) Wire.off(1); else if (Math.abs(rise) < 0.32) Wire.off(0.5); else if (W.v * rise < 0 && hd < HS + 0.15) { const n = groundN(V.mad(G.p, Dn, hd - 0.2), fh, rh, 0.4); if (V.dot(n, Up) > 0.62) { G.wire = null; G.wireT = 0.4; G.ground = true; G.hT = clamp(hd, 0.5, HS); } }
  } else if (G.climb && !(iy > 0.4 && G.climbT > 0.35 && Scope.tube() && Wire.grab(1))) { // よじのぼる：カメラは かたむけず、体だけ 壁に 向く
    mode = 'climb'; G.ground = false; G.airT = 0; G.climbT += dt; const n = G.climb = V.norm(V.lerp(G.climb, groundN(G.p, Up, r, 0.45), Math.min(1, dt * 9))), d = free(G.p), nu = V.dot(n, Up); // 壁が 上へ つづく向き
    let ux = V.mad(Up, n, -nu); const ul = V.len(ux), into = -V.dot(fh, n), flat = V.mad(fh, n, -V.dot(fh, n)); const dw = V.dot(G.f, Up) < -0.62 ? -1 : 1; /* 下を 見おろして 前へ：壁を つたって おりる */ let t = V.mad(V.mul(flat, 1 - Math.max(0, into)), ux, (Math.max(0, into) + (ul > 0.5 ? 0.15 : 0)) * dw); if (V.len(t) < 0.1) t = ul > 0.1 ? ux : flat; t = V.norm(t); let s = V.mad(r, n, -V.dot(r, n)); s = V.len(s) > 0.1 ? V.norm(s) : V.cross(t, n);
    const sp = (fast ? SPD.climbF : SPD.climb) * big * (nu < -0.6 ? 0.7 : 1), mv = V.add(V.mul(t, iy * sp), V.mul(s, ix * sp * 0.8)); G.v = V.lerp(G.v, V.mad(V.mad(mv, wallN(G.p), (0.66 - d) * 12), V.mad(fl, n, -V.dot(fl, n)), 0.25 * sstep(8, 45, wind)), 1 - Math.exp(-dt * 12)); vis = V.len(mv); face = V.mul(n, -1); /* いちばん 近い 壁へ すいつく（ひだの かどを まわりこめる） */ up = V.norm(ul > 0.35 ? ux : V.len(flat) > 0.1 ? flat : ux);
    const hd = rayWall(G.p, Dn, 2); if (nu > 0.58 || iy < -0.2 && hd < HS * 0.8 && nu < 0.5) { G.climb = null; G.ground = hd < HS + 0.6; G.hT = clamp(hd, 0.5, HS); } else if (iz > 0 && !G.jl) { G.jl = true; G.climb = null; G.grabT = 0.45; G.v = V.mad(V.mad(V.mul(w, wl * 5), n, 7), Up, nu < -0.5 ? 0 : 7); Snd.jump(); } else if (iy > 0.3 && into < -0.45 && G.climbT > 0.3) { G.climb = null; G.grabT = 0.5; G.v = V.mad(V.mad(V.mul(fh, 5.5), n, 1.5), Up, 1.5); /* 壁に 背を むけて 進む：手を はなして とびおりる */ } else if (d > 1.7) { G.climb = null; G.grabT = 0.2; G.v = V.mad(V.mul(Up, 7.5), n, -5); /* 上に 着いた：ひょいと のる */ } else if (wind > 62) { G.climb = null; G.grabT = 0.6; G.airT = -0.3; }
    const st = Math.floor(Hero.ph / Math.PI); if (st !== G.stp && vis > 1) { G.stp = st; Snd.step(z.kind, false); }
  } else if (G.ground) { // 歩く
    const hd = rayWall(G.p, Dn, 3.4), ft = V.mad(G.p, Dn, hd - 0.2), n = groundN(ft, fh, rh, 0.45), sl = V.dot(n, Up), hw = clamp((hd + rayWall(G.p, Up, 2.7)) * 0.5, 0.42, HS); G.hT += (hw - G.hT) * Math.min(1, dt * 9); const low = G.hT < 0.86;
    let ws = V.mad(w, n, -V.dot(w, n)); ws = V.len(ws) > 0.05 ? V.norm(ws) : w; const uphill = V.dot(w, n) < -0.2, spd = wl * (fast ? SPD.run : SPD.walk) * big * (low ? 0.5 : 1) * (dep > -0.4 ? 0.6 : 1) * (uphill ? lerp(0.45, 1, sstep(0.4, 0.85, sl)) : 1), slip = V.mad(fl, n, -V.dot(fl, n));
    G.v = V.lerp(G.v, V.mad(V.mad(V.mul(ws, wl > 0.02 ? spd : 0), slip, 0.35 * sstep(8, 45, wind)), Up, clamp((G.hT - hd) * 13, -14, 14)), 1 - Math.exp(-dt * 13)); vis = wl > 0.05 ? spd : 0; mode = low ? 'crawl' : 'walk'; up = V.norm(V.lerp(Up, n, 0.35)); if (wl > 0.05) face = w; else if (G.aimT > 0 || G.cleaning || V.dot(G.body, fh) < -0.2) face = fh;
    const c = wl > 0.3 && !low ? climbStart(G.p, w) : null; G.cl = c ? (G.cl || 0) + dt : 0; if (G.cl > 0.14) { G.climb = c; G.climbT = 0; G.cl = 0; G.ground = false; if (!G.saidC) { G.saidC = 1; UI.msg('壁に 向かって 進むと よじのぼる。ジャンプか、背を むけて 進むと とびおりる'); } }
    else if (iz > 0 && !G.jl) { G.jl = true; G.ground = false; G.airT = 0; G.v = V.mad(V.mul(w, wl * spd), Up, 11.5 * Math.sqrt(big)); Snd.jump(); } else if (hd > G.hT + 0.9) { G.ground = false; G.airT = 0; G.y0 = V.dot(G.p, Up); } else if (sl < 0.36 && hd < 3) { G.ground = false; G.airT = 0; G.grabT = 0.1; } else if (wind > 62 && play) { G.ground = false; G.airT = -0.4; if (G.t - (G.blm || -9) > 6) { G.blm = G.t; UI.msg('風に とばされた！ 壁の そばで「つかまる」'); } }
    const st = Math.floor(Hero.ph / Math.PI); if (st !== G.stp && wl > 0.05) { G.stp = st; Snd.step(z.kind, fast); if (Math.random() < 0.5) pt(3, V.mad(G.p, Dn, G.hT), V.mad(V.mul(V.rand(), 1), Up, 1.5), rnd(0.03, 0.09), 0.4, { g: -8 }); }
  } else { // ジャンプ・落ちる・すべる・とばされる
    mode = 'air'; if (!(G.airT > 0)) G.y0 = V.dot(G.p, Up); G.airT += dt; if (play && G.airT > 0.16 && wind < 45 && !(iz > 0) && V.dot(G.v, Up) < -2) Wire.grab(); const windy = wind > 14, g = (iz > 0 ? 7 : 18) * (windy ? 0.12 : 1) * Math.sqrt(big); G.v = V.mad(G.v, Up, -g * dt); G.v = V.mad(G.v, V.mul(w, wl), (windy ? 20 : lerp(16, 8, sstep(0.4, 1.2, G.airT))) * big * dt); const rel = V.sub(fl, G.v); G.v = V.mad(G.v, rel, 1 - Math.exp(-dt * (windy ? 3 : 0.6 + 0.8 * sstep(4, 12, -V.dot(G.v, Up))))); /* 小さい 体ほど 空気の ブレーキが きくので、落ちる 速さは すぐ 一定に なる */ face = V.norm(V.mad(fh, w, wl)); vis = 2;
    const hd = rayWall(G.p, Dn, 3), vn = V.dot(G.v, Up); if (hd < HS + 0.3 && G.airT > 0.1 && vn < 1.5 && wind < 60) { const n = groundN(V.mad(G.p, Dn, hd - 0.2), fh, rh, 0.4); if (V.dot(n, Up) > 0.4) { const fell = (G.y0 || 0) - V.dot(G.p, Up); G.ground = true; G.hT = clamp(hd, 0.5, HS); if (vn < -8) { Snd.land(); G.shake = Math.max(G.shake, Math.min(0.3, -vn * 0.01)); } if (fell > 24 && play && !G.saidF) { G.saidF = 1; UI.msg('高い所から 落ちても 平気。体が 小さいほど、空気の ブレーキが よく きく', 5); } } }
    if (!G.ground && !G.wire && wl > 0.35 && G.grabT <= 0 && G.airT > 0.12 && wind < 45) { const n = climbStart(G.p, w); if (n) { G.climb = n; G.climbT = 0; } } }
  return { mode, vis, up, face, r, ix, wet, wind };
}
