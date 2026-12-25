'use strict';
// ───────── 治療の任務：しくみ ─────────
// 物（objs）には by で「なおしかた」を決める。dart 薬の針 / beam 光や水を 出しつづける / grab つかんで 引く / hold そばで 押しつづける / see 近くへ 行く
const warpPt = (p, n) => { let q = n ? V.mad(p, n, waveAt(p)) : [...p]; for (const d of G.df) { if (!d) continue; const k = Math.exp(-((p[0] - d.c[0]) ** 2 + (p[1] - d.c[1]) ** 2 + (p[2] - d.c[2]) ** 2) / (d.r * d.r)); q = V.mad(q, d.v, k); } return q; };
const wallFrom = (p, d) => { const F = G.W.F; d = V.norm(d); let q = [...p]; for (let i = 0; i < 260; i++) { const f = F.at(...q); if (f < 0.06) break; q = V.mad(q, d, Math.max(f * 0.8, 0.05)); } return { p: q, n: F.grad(...q) }; };
// 壁の上の、歩いて行ける場所を n か所
const spots = (n, ok, gap = 5, room = 1.7) => { const o = []; for (let g = gap; o.length < n && g > 0.8; g *= 0.7) for (const c of G.W.pts) { if (o.length >= n) break; if (ok && !ok(...c.p, c.n)) continue; if (G.W.F.at(...V.mad(c.p, c.n, room)) < room * 0.7 || o.some(q => V.dist(q.p, c.p) < g)) continue; o.push({ p: [...c.p], n: [...c.n] }); } return o; };
const basisN = (p, n, s, sp = 0) => { const y = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x0 = V.norm(V.cross(y, n)), z0 = V.cross(x0, n), c = Math.cos(sp), q = Math.sin(sp), x = V.add(V.mul(x0, c), V.mul(z0, q)); return M.basis(p, x, n, V.cross(x, n), s); };

const Mission = {
  // ── はじめる・おわる ──
  start(id) { const d = MIS.find(x => x.id === id); startDive(d.from, d.how || 'out', { d, st: -1, t: 0, rage: 0, objs: [], cur: [], pals: [], carry: null, grip: null, T: 0, clock: d.limit || 0 }); },
  async enter() {
    const m = G.mis; if (!m) return; await Things.need(['ray', 'loop', 'spot', 'orb', ...(m.d.need || [])]); m.grip = null; m.T = 0; if (m.carry) { m.carry.p = V.mad(G.p, G.f, -(m.carry.r + 1)); m.carry.at = m.carry.p; }
    if (G.W.id === m.d.zone && m.st < 0) this.next(); UI.mis();
  },
  next() {
    const m = G.mis; m.st++; const s = m.s = m.d.steps[m.st]; if (!s) { this.win(); return; } m.cur = (s.make ? s.make(m) : []).filter(Boolean); for (const o of m.cur) this.add(o); UI.mis(); UI.msg(s.msg || s.t, 4.6); if (m.st) Snd.find();
  },
  add(o) { const m = G.mis; o.hp = o.hp || 1; o.max = o.hp; o.s = o.s || 1; o.s0 = o.s; o.r = o.r || 1; o.sp = o.sp === undefined ? rnd(TAU) : o.sp; o.at = [...o.p]; o.t = 0; m.objs.push(o); if (!m.cur.includes(o)) m.cur.push(o); return o; },
  win() { const m = G.mis; if (m.over) return; m.over = 1; const st = 1 + (m.rage ? 0 : 1) + (m.t <= m.d.par ? 1 : 0), S = Save.d, old = S.mis[m.d.id] || 0; m.stars = st; m.first = !old; G.coin += m.d.pay + (st - 1) * 20 + (m.d.id === Mission.today() ? m.d.pay : 0); S.mis[m.d.id] = Math.max(old, st); if (!S.best[m.d.id] || m.t < S.best[m.d.id]) S.best[m.d.id] = Math.round(m.t); S.coin += G.coin; S.dives++; S.home++; Save.put(); this.close(true); },
  fail(why) { const m = G.mis; if (!m || m.over) return; m.over = 1; m.why = why; Save.d.coin += Math.floor(G.coin / 2); Save.d.dives++; Save.put(); this.close(false); },
  async close(ok) { G.mode = 'end'; G.busy = true; G.trig = false; if (ok) { Snd.fanfare(); UI.banner('治療 せいこう！'); await new Promise(r => setTimeout(r, 1500)); } await UI.fade(1, 700); G.ev = G.eat = G.tool = null; G.gust = 0; G.reflux = null; UI.mresult(ok); },
  // 体の外へ 出たとき・力つきたとき。任務の中なら true
  finish(k) { const m = G.mis; if (!m) return false; if (m.over) return true; if (k !== 'lost' && m.s && m.s.out && (!m.s.carry || m.carry)) this.win(); else this.fail(k === 'lost' ? (G.why || '力つきた') : '治療が 終わる前に、体の外へ 出てしまった'); return true; },
  today() { const d = Math.floor((Date.now() + 9 * 36e5) / 864e5); return MIS[(d * 7) % MIS.length].id; },
  open(d) { const n = Object.keys(Save.d.mis).length; return n >= (d.tier || 0); },
  tool() { const m = G.mis; return m && m.s && !m.over && m.s.tool && (G.W.id === m.d.zone) ? m.s : null; },

  // ── 道すじ：つぎに 行く所 ──
  edges(id) { const z = Z[id]; return id === 'capillary' ? z.links : z.exits.map(e => e.to).filter(t => t !== 'end'); },
  route(a, b) { if (a === b) return a; const from = { [a]: null }, q = [a]; while (q.length) { const c = q.shift(); for (const n of this.edges(c)) if (!(n in from)) { from[n] = c; if (n === b) { let x = n; while (from[x] !== a) x = from[x]; return x; } q.push(n); } } return null; },
  // つぎに 用意しておく 場所
  soon() { const m = G.mis, h = G.W.id; if (!m) { const g = navGoal(), e = g && G.W.z.exits.find(e => e.at === g.p); return e && e.to !== 'end' ? e.to : null; } if (m.over) return null; const L = [m.d.zone, ...m.d.steps.slice(Math.max(m.st, 0)).map(s => s.zone || s.out).filter(Boolean)]; for (const t of L) if (t !== h && !(t === m.d.zone && m.st >= 0)) return this.route(h, t); return null; },
  goal() {
    const m = G.mis; if (!m || m.over) return null; const s = m.s, to = !s ? m.d.zone : s.out ? s.out : s.zone || m.d.zone, z = G.W.z; if (G.W.id !== to) { const n = this.route(G.W.id, to), e = z.exits.find(e => e.to === n); return e ? { p: e.at, n: e.label } : null; }
    if (s && s.out) return s.at ? { p: s.at, n: '体の外へ' } : z.out ? { p: V.mad(z.out.p, z.out.a, -(z.outAt || 9) - 0.6), n: '体の外へ' } : null; let b = null, bd = 1e9; for (const o of m.cur) { if (o.done || o.open) continue; const l = V.dist(o.at, G.p); if (l < bd) { bd = l; b = o; } } return b ? { p: b.at, n: b.nm || m.d.goal || '目標', o: b } : null;
  },
  prog() { const m = G.mis, s = m.s; if (!s || !m.cur.length) return [0, '']; let v = 0, n = 0; for (const o of m.cur) { v += o.done ? 1 : (1 - o.hp / o.max) * (o.open ? 0.9 : 0.8); if (o.done) n++; } return [v / m.cur.length, m.cur.length > 1 ? `${n} / ${m.cur.length}` : '']; },

  // ── 手のとどく治療の相手（E・右の丸ボタン） ──
  near() { const m = G.mis; if (!m || m.over || !m.s || G.W.id !== m.d.zone) return null; if (m.grip) return { k: 'mis', o: m.grip, p: m.grip.at, nm: 'ひっぱる' }; let b = null, bd = 1e9; for (const o of m.cur) { if (o.done || (o.by !== 'grab' && o.by !== 'hold')) continue; const l = V.dist(o.at, G.p) - o.r; if (l < (o.reach || 2.2) && l < bd) { bd = l; b = o; } } return b ? { k: 'mis', o: b, p: b.at, nm: b.by === 'grab' ? 'つかむ' : m.s.act || 'おさえる' } : null; },
  // ねらいの 手助け：見ている向きに 近い相手へ
  aim(kind) {
    const o0 = Hero.muzzle || G.p, wide = touch ? 0.42 : 0.2; let b = null, bs = 1e9; const L = []; const m = G.mis; if (m && !m.over && G.W.id === m.d.zone) for (const o of m.cur) if (!o.done && !o.open && o.by === kind) L.push([o.at, o.r]); if (kind === 'dart') for (const e of G.ents) if (e.germ || (e.wbc && e.chase)) L.push([e.p, e.r * e.s]);
    for (const [p, r] of L) { const d = V.sub(p, G.cam), l = V.len(d), c = V.dot(d, G.camF) / l; if (c < 0.2) continue; const a = Math.max(0, Math.acos(Math.min(1, c)) - Math.atan(r / l)); if (a > wide || a + l * 0.004 > bs) continue; const h = V.sub(p, o0), hl = V.len(h); if (hl > 95 || (hl > r + 1.5 && rayWall(o0, V.mul(h, 1 / hl), hl) < hl - r - 1.5)) continue; bs = a + l * 0.004; b = p; } return b;
  },
  hit(p) { const m = G.mis; if (!m || m.over || G.W.id !== m.d.zone) return false; for (const o of m.cur) if (!o.done && !o.open && o.by === 'dart' && V.dist(o.at, p) < o.r + 0.35) { this.apply(o, 1); return true; } for (const o of m.objs) if (!o.done && o.solid && V.dist(o.at, p) < o.r) return true; return false; },
  apply(o, a) { const m = G.mis; o.hp -= a; o.fl = 1; if (o.on) o.on(o, m); if (o.hp <= 0) { o.hp = 0; if (o.then) { o.open = 1; Snd.pop2(); if (m.s.opened && !m.said) { m.said = 1; UI.msg(m.s.opened, 4); } } else this.done(o); } },
  done(o) { if (o.done) return; const m = G.mis; o.done = 1; o.t = 0; G.coin += 4; Snd.coin(); if (o.end) o.end(o, m); },

  // ── 1コマ ──
  step(dt) {
    const m = G.mis; if (!m || m.over || G.mode !== 'play' || G.busy) return; m.t += dt; const d = m.d, here = G.W.id === d.zone, s = m.s; if (d.limit && !m.stop) { m.clock -= dt; if (m.clock <= 0) { this.fail(d.late); return; } }
    if (s && s.zone && G.W.id === s.zone && !s.make) { this.next(); return; }
    for (const o of m.objs) {
      o.t += dt; o.fl = Math.max(0, (o.fl || 0) - dt * 3); if (o === m.carry) continue; if (!here) continue; o.at = o.low ? jawPt(o.p) : o.fix ? o.p : warpPt(o.p, o.n);
      if (o.solid && !o.done) { const q = V.sub(G.p, o.at), l = V.len(q), r = o.r + 0.42; if (l < r && l > 0.01) { G.p = V.mad(G.p, q, (r - l) / l); const vn = V.dot(G.v, q) / l; if (vn < 0) G.v = V.mad(G.v, q, -vn / l); } }
      if (o.by === 'see' && !o.done && m.cur.includes(o) && V.dist(o.at, G.p) < o.r) this.done(o);
    }
    this.hands(dt, m); if (here) { this.pals(dt, m); this.beam(dt, m); if (s && s.tick) s.tick(m, dt); }
    if (m.carry) this.haul(dt, m); if (s && here && m.cur.length && !s.out && m.cur.every(o => o.done)) { if (s.end) s.end(m); this.next(); }
  },
  // つかんで 引く：強すぎると はずれて いたがる。ちょうどよい強さで 少しずつ
  hands(dt, m) {
    const t = G.tgt, on = G.act; if (m.grip) { const o = m.grip; if (!on || o.done) { m.grip = null; m.T = 0; } else {
      const a = V.sub(G.p, o.at), l = V.len(a) || 1, u = V.mul(a, 1 / l); if (G.lookT > 0.15) { G.f = V.norm(V.lerp(G.f, V.mul(u, -1), Math.min(1, dt * 5))); G.u = V.norm(V.sub(G.u, V.mul(G.f, V.dot(G.u, G.f)))); } const pull = clamp(Math.max(V.dot(G.wish || [0, 0, 0], u), (G.wishL || 0) * 0.85 * (V.dot(G.wish || u, u) > -0.3 ? 1 : 0)), 0, 1); m.T += (pull * 1.3 - m.T) * Math.min(1, dt * (pull > 0.05 ? 1.25 : 2.6)); const L = o.r + 2.4; if (l > L) { G.p = V.mad(o.at, u, L); G.v = V.mul(G.v, 0.4); } G.aimT = 0.2; G.cleaning = true;
      if (m.T > 1) { m.T = 0; m.grip = null; G.act = false; Snd.stab(); annoy(16); G.shake = 0.5; o.hp = Math.min(o.max, o.hp + o.max * 0.25); UI.msg(o.slip || '強く 引きすぎた！ すべって はずれた'); } else if (m.T > 0.42) { o.hp -= dt; o.fl = 0.5; if (Math.random() < dt * 5) { Snd.rub(); if (o.blood !== 0) burst(2, o.at, 3, 3, 0.12, 1, { g: -4 }); } if (o.hp <= 0) { m.grip = null; m.T = 0; Snd.pop(); G.shake = 0.3; if (o.stow) this.done(o); else { o.done = 1; m.carry = o; o.p = [...o.at]; G.act = false; if (o.end) o.end(o, m); } } } }
    } else if (on && t && t.k === 'mis') { if (t.o.by === 'grab') { m.grip = t.o; m.T = 0; Snd.noise(0, 0.12, 'lowpass', 700, 200, 1, 0.4); if (!m.saidPull) { m.saidPull = 1; UI.msg(touch ? 'スティックを 手前へ たおして 引く。緑の所を たもって' : 'S で 手前へ 引く。押したり はなしたりして 緑の所を たもって', 4.5); } } else { const o = t.o; G.cleaning = true; G.v = V.mul(G.v, Math.exp(-dt * 9)); this.apply(o, dt); if (Math.random() < dt * 7) { Snd.scrub(); if (m.s.dust !== undefined) burst(m.s.dust, o.at, 3, 3, 0.16, 1, { g: G.W.z.air ? -8 : -1 }, o.n); } } }
  },
  // カメラが 大きな物の 中に 入らないように
  camL(b, d, L) { const m = G.mis; if (G.W.id !== m.d.zone) return L; for (const o of m.objs) { if (o.hide || o.done && !o.keep || o === m.carry || o.r < 1.6 || !o.solid && !o.big) continue; const q = V.sub(b, o.cen ? V.mad(o.at, o.n, o.cen) : o.at), R0 = o.r + 0.5, B = V.dot(q, d), c = V.dot(q, q) - R0 * R0; if (c < 0) continue; const k = B * B - c; if (k > 0 && B < 0) L = Math.min(L, Math.max(-B - Math.sqrt(k), 0.3)); } return L; },
  // 引きずって 運ぶ。物は カメラの 後ろへ 回して、前を 見えるように
  haul(dt, m) { const o = m.carry, L = Math.max(o.r * 0.9 + 1.5, G.first ? 0 : G.dist + o.r + 1.2); let a = V.sub(o.p, G.p), l = V.len(a) || 1; if (l > L) o.p = V.mad(G.p, a, L / l); const f = free(o.p), R0 = Math.min(o.r * 0.8, 3); if (f < R0) o.p = V.mad(o.p, wallN(o.p), (R0 - f) * Math.min(1, dt * 10)); o.at = o.p; o.sp += dt * V.len(G.v) * 0.04; },
  // なかまの細胞：目印の ついた相手へ 集まって やっつける
  pals(dt, m) {
    m.pals.forEach((a, i) => {
      let b = null, bd = 1e9; for (const o of m.cur) { if (!o.open || o.done) continue; const l = V.dist(o.at, a.p) + m.pals.filter(q => q !== a && q.o === o).length * 6; if (l < bd) { bd = l; b = o; } } a.o = b; const an = i / m.pals.length * TAU + G.t * 0.3, tg = b ? b.at : V.add(V.mad(G.p, G.f, 4), V.mad(V.mul(V.cross(G.f, G.u), Math.cos(an) * 4), G.u, 1.5 + Math.sin(an) * 2.5)); const d = V.sub(tg, a.p), l = V.len(d), stop = b ? b.r + a.r * 0.8 : 0.5; let w = l > stop ? V.mul(d, Math.min(b ? 9 : 7, l * 1.4) / l) : [0, 0, 0]; const f = free(a.p); if (f < a.r * 1.2) w = V.mad(w, wallN(a.p), (a.r * 1.2 - f) * 7); for (const q of m.pals) if (q !== a) { const e = V.sub(a.p, q.p), k = V.len(e); if (k < a.r * 2 && k > 0.01) w = V.mad(w, e, 3 / k); } a.v = V.lerp(a.v, w, Math.min(1, dt * 2.6)); a.p = V.mad(a.p, a.v, dt); a.q = Q.norm(Q.mul(Q.axis([a.v[2], 0.3, -a.v[0]], dt * 0.7), a.q));
      if (b && l < stop + 0.8) { b.eat = (b.eat || 0) + dt / (b.then || 3); b.fl = Math.max(b.fl, 0.4); if (Math.random() < dt * 4) burst(4, b.at, 2, 3, 0.2, 0.8, { k: 2 }); if (b.eat >= 1) { burst(4, b.at, 20, 6, 0.32, 1.4, { k: 2 }); Snd.pop2(); this.done(b); } }
    });
  },
  pal(k, n, r, s) { const m = G.mis; for (let i = 0; i < n; i++) m.pals.push({ k, r: r * s, s, p: V.mad(G.p, V.rand(), 3), v: [0, 0, 0], q: Q.rand() }); },
  // 光・水：ボタンを 押しているあいだ 出つづける
  beam(dt, m) {
    const s = m.s; m.b = null; if (!s || s.tool !== 'beam' || !G.trig || G.hold) return; const o0 = Hero.muzzle || G.p; let to = this.aim('beam'), tg = null; if (to) tg = m.cur.filter(o => o.by === 'beam' && !o.done).sort((a, b) => V.dist(a.at, to) - V.dist(b.at, to))[0]; else to = V.mad(G.cam, G.camF, rayWall(G.cam, G.camF, 70)); const d = V.sub(to, o0), l = V.len(d), u = V.mul(d, 1 / (l || 1)); G.aimT = 1; Hero.recoil = 0.25; m.b = { o: o0, u, l: tg ? Math.max(0.3, l - tg.r * 0.8) : l, wet: s.wet }; const e = V.mad(o0, u, m.b.l); m.bs = (m.bs || 0) - dt;
    if (s.wet) { for (let i = 0; i < 2; i++) pt(s.wet, V.mad(o0, u, 0.2), V.mad(V.mul(u, 34), V.rand(), 2.5), rnd(0.10, 0.24), 0.9, { g: G.W.z.air ? -6 : 0, k: 0.1 }); if (m.bs <= 0) { m.bs = 0.16; Snd.noise(0, 0.22, 'bandpass', 1500, 1100, 0.7, 0.16, 0.05); } if (tg && Math.random() < dt * 30) burst(s.wet, e, 2, 8, 0.2, 0.7, { g: -9 }, V.mul(u, -1)); }
    else { if (m.bs <= 0) { m.bs = 0.12; Snd.tone(0, 0.10, 'square', 1500, 1200, 0.018); if (tg) Snd.noise(0, 0.08, 'highpass', 3200, 2000, 2, 0.14, 0.002); } if (Math.random() < dt * 22) pt(tg ? 6 : 8, e, V.mad(V.rand(), u, -2), rnd(0.12, 0.35), 0.8, { k: 1, g: 1 }); }
    if (tg) this.apply(tg, dt); else if (!s.wet && l < 60) { m.off = (m.off || 0) + dt; if (s.no && s.no(to, m)) { annoy(60 * dt); G.shake = 0.4; } if (m.off > 0.35) { m.off = 0; const q = unwarp(to); G.wounds.push({ p: q, a: 0.02, n: wallN(to) }); if (G.wounds.length > 12) G.wounds.shift(); annoy(5); if (!m.saidOff) { m.saidOff = 1; UI.msg('元気な所を 焼いてしまった！ 目標だけを ねらって'); } } }
  },
  // ── 絵 ──
  draw(put, C) {
    const m = G.mis, here = G.W.id === m.d.zone; if (!C.ray) return; for (const o of m.objs) {
      if (o === m.carry) { if (V.dist(G.cam, o.at) > o.r + 0.3) put(C[o.k], basisN(o.at, V.norm(V.sub(G.p, o.at)), o.s, o.sp), LOOK[o.k], o.col ? { col: o.col } : null); continue; } if (!here || o.hide || !C[o.k]) continue; let k = 1; if (o.done && !o.keep) { k = 1 - o.t * 2.2; if (k <= 0) continue; } else if (o.shrink && !o.done) k = lerp(o.shrink, 1, o.hp / o.max); if (o.eat && !o.done) k = 1 - 0.55 * o.eat;
      const p = o.up ? V.mad(o.at, o.n, o.up) : o.at, w = o.wig ? Math.sin(G.t * o.wig + o.sp) : 0, lk = LOOK[o.k]; let col = o.col || (o.cols ? o.cols(o) : lk.col); if (o.fl > 0) col = [col[0] * (1 + o.fl * 0.7), col[1] * (1 + o.fl * 0.7), col[2] * (1 + o.fl * 0.7), col[3]]; put(C[o.k], o.M ? o.M(o, p, k) : o.q ? Q.mat(o.q, p, o.s * k) : o.n ? basisN(p, V.norm(V.mad(o.n, [Math.cos(G.t * 1.7), 0, Math.sin(G.t * 1.3)], w * 0.12)), o.s * k, o.sp + w * 0.5) : M.mul(M.trs(...p), M.scl(o.s * k, o.s * k, o.s * k)), lk, { col });
      // 細胞の 表面の 目印（ブレーキの分子 → 薬の抗体で おおわれる）
      if (o.tags && !o.done) for (let i = 0; i < o.tags.length; i++) { const hid = i / o.tags.length < 1 - o.hp / o.max || o.open, q = V.mad(p, V.norm(V.add(o.tags[i], [0, 0, 0])), o.r * k * 1.02); put(C.orb, M.mul(M.trs(...q), M.scl(0.2, 0.2, 0.2)), LOOK.orbT, { col: hid ? o.tag1 : o.tag0 }); }
      if (o.by === 'hold' && m.s.act === 'しめる' && o.at && !o.done) { const q = V.mad(p, o.n, o.s * 1.6), r = lerp(o.s * 1.25, o.s * 4, clamp(o.hp / o.max, 0, 1)); if (V.dist(G.p, o.at) < 12) put(C.loop, basisN(q, o.n, r), LOOK.loop); }
    }
    if (here) for (const a of m.pals) put(C[a.k], Q.mat(a.q, a.p, a.s), LOOK[a.k]);
    if (m.b && !m.b.wet) { const u = m.b.u, y = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = V.norm(V.cross(y, u)), w = 0.022 + 0.008 * Math.sin(G.t * 60); put(C.ray, M.basis(m.b.o, V.mul(x, w), V.mul(u, m.b.l), V.mul(V.cross(x, u), w)), LOOK.ray, { noShadow: true, col: m.s.ray || LOOK.ray.col }); put(C.orb, M.mul(M.trs(...V.mad(m.b.o, u, m.b.l)), M.scl(0.14, 0.14, 0.14)), LOOK.ray, { noShadow: true, col: m.s.ray || LOOK.ray.col }); }
    if (m.grip) { const o = m.grip, a = V.sub(o.at, Hero.muzzle || G.p), l = V.len(a), u = V.mul(a, 1 / (l || 1)), x = V.norm(V.cross(Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u)); put(C.ray, M.basis(Hero.muzzle || G.p, V.mul(x, 0.035), V.mul(u, l), V.mul(V.cross(x, u), 0.035)), LOOK.wire); }
    if (m.carry) { const o = m.carry, a = V.sub(V.mad(o.at, G.u, -2.4), G.p), l = V.len(a), u = V.mul(a, 1 / (l || 1)), x = V.norm(V.cross(Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u)); put(C.ray, M.basis(G.p, V.mul(x, 0.03), V.mul(u, l), V.mul(V.cross(x, u), 0.03)), LOOK.wire); }
    if (m.s && m.s.draw && here) m.s.draw(m, put, C);
  },
};
CELLM.ray = () => lathe([[1, 1], [1, 0]], 8);
TH.loop = () => [(x, y, z) => Math.hypot(Math.hypot(x, z) - 1, y) - 0.05, [-1.15, -0.15, -1.15], [1.15, 0.15, 1.15], 0.045];
Object.assign(LOOK, { ray: { mat: 9, col: [0.5, 2.6, 1.0, 2] }, orb: { mat: 9, col: [1, 1, 1, 1] }, orbT: { mat: 7, col: [0.5, 0.3, 0.9, 1] }, wire: { mat: 5, col: [0.75, 0.78, 0.8, 0], pm: [0.25, 0.8, 0, 0], bf: [0, 1] }, loop: { mat: 5, col: [0.95, 0.92, 0.80, 0], pm: [0.2, 0.8, 0, 0], bf: [0, 1] } });
Snd.fanfare = () => { [[0, 784], [0.13, 988], [0.26, 1175], [0.42, 1568]].forEach(([t, f]) => { Snd.tone(t, 0.5, 'triangle', f, f, 0.16, 0.01); Snd.tone(t, 0.6, 'sine', f / 2, f / 2, 0.12, 0.01); }); };
