'use strict';
// ── 絵の材料をまとめる ──
const DU = new Float32Array(16), DV = new Float32Array(16), WV = new Float32Array(16), WP = new Float32Array(16), WD = new Float32Array(48), SM = { near: 0.12, far: 130 };
const ZW = new Float32Array(16), ZP = new Float32Array(16).map((v, i) => i % 4 ? 0 : 1), PTC = () => new Float32Array(8);
// 4つの 数を 1つずつ 入れる。入れ物より 多い 分は 捨てられる だけなので、数が 合わなくても 絵は 止まらない（.set だと まちがいに なって、画面が 止まる）
const P4 = (A, i, p, w) => { i *= 4; A[i] = p[0]; A[i + 1] = p[1]; A[i + 2] = p[2]; A[i + 3] = w; };
// つなぎ目：動きを 止める・色を なじませる。L は [まん中, 向き, 太さ, 強さ, 色]
function portU(L) { const c = PTC(), n = PTC(), q = new Float32Array(6), m = new Float32Array(6); L.slice(0, 2).forEach((k, i) => { P4(c, i, k[0], k[2]); P4(n, i, k[1], k[3]); q.set(k[4], i * 3); m.set(k[5], i * 3); }); return { uPt: c, uPn: n, uPc: q, uPe: m }; }
// 1つの 場所の 絵の 材料（その場所の 座標での カメラと ライト e）
function zoneU(z, e) {
  const L = z.look, o = z.out, big = z.lamp || 1, fl = G.lamp ? 1 : 0;
  return { uVP: e.VP, uSm: e.sm, uCam: e.cam, uT: G.t, uLp: e.lp, uLd: e.ld, uLcol: [1.0, 0.95, 0.86], uLs: [0.52, 0.80, 7.5 * fl * (big > 1 ? 1.5 : 1), 34 * big * big], uCl0: e.cl0, uCs: [(G.lamp ? G.show ? 1.05 : 1.25 : 2.2) * (big > 1 ? 1.6 : 1), 46 * big * big, 0, 0], uCcol: [1, 0.97, 0.92], uPo: o ? o.p : [0, 0, 0], uPa: o ? o.a : [0, 0, 1], uPcol: o ? o.c : [0, 0, 0], uPl: o ? o.l : 0, uAmb: z.amb, uFog: z.fog, uFc: [0, 0, 0, -1], uFp: [0, 0, 0, 0], uLiq: [-1e9, 0, 0, 0], uLiqC: z.liq ? z.liq.c : [1, 1, 1], uShOn: G.lamp && R.shadows !== false ? 1 : 0, uBre: [z.bre[0] * G.br * calmK(), z.bre[1], 0, G.hb], uWv: ZW, uWp: ZP, uDC: ZW, uDV: ZW, uDry: z.air && !z.swim ? 1 : 0, uUp: [0, 1, 0], uLqU: [0, 1, 0], uLqX: [1, 0, 0], uLqZ: [0, 0, 1], uMuc: z.muc || [0, 0, 0, 0], uMuT: z.muc ? G.t * (z.mucV || 0) : 0, uJaw: z.jaw ? [jawRest(), z.jaw[0], z.jaw[1], 1] : [0, 0, 0, 0], uKind: z.kind, uA0: L.a0, uA1: L.a1, uA2: L.a2, uSkin: L.skin, uB: L.b, uF: L.f, uVs: L.vs, uWet: L.wet, uW: WZ, uAng: clamp((G.irr - 35) / 65, 0, 1), uDrum: z.drum ? new Float32Array(z.drum.flat()) : new Float32Array(8), uFin: R.fine ? 1 : 0, uX: L.x || [0, 0, 0, 0], uCz: L.cz || [1, 1, 1] };
}
const WZ = new Float32Array(48), SMK = { w: null, m: null, n: 9 };
// 動かない 物：歯・よごれ・宝・場所の 飾り
function fixtures(w, put, C, cam) {
  const z = w.z, ja = w === G.W ? G.jaw : jawRest();
  if (w.teeth) for (const t of w.teeth) { let p = t.p, x = t.x, y = t.y, zz = t.z; if (t.low) { p = jawPt(p, z, ja); const c = Math.cos(ja), s = Math.sin(ja), rj = q => [q[0], q[1] * c - q[2] * s, q[1] * s + q[2] * c]; x = rj(x); y = rj(y); zz = rj(zz); } put(C['tooth' + t.k], M.basis(p, x, y, zz), LOOK.tooth); }
  for (const d of w.dirt || []) { if (d.left <= 0) continue; const p = d.low ? jawPt(d.p, z, ja) : d.p, s = d.s * (0.35 + 0.65 * d.left); if (V.dist(p, cam) < 90) put(C.wax, Q.mat(d.q, p, s), LOOK[z.dirt.look || 'wax'], { col: [...z.dirt.col, 0] }); }
  for (const g of w.gems || []) if (!g.got && V.dist(g.p, cam) < 120) put(C[g.k], M.mul(M.basis(g.p, g.x, g.n, V.cross(g.x, g.n)), M.mul(M.ry(g.sp), M.rx(0.25))), LOOK[g.k]);
  if (z.kind === 1 && C.grommet) { const n = z.drum[1].slice(0, 3), x = V.norm(V.cross([0, 1, 0], n)); put(C.grommet, M.basis(V.mad(z.hole, n, 0.05), x, V.cross(n, x), n), LOOK.grommet); } if (z.draw) z.draw(put, C);
}
const putTo = things => (mesh, M0, lk, o2) => { if (mesh) things.push(Object.assign({ mesh, M: M0, mat: lk.mat, col: lk.col, pm: lk.pm, bf: lk.bf, ph: lk.ph && Photo.of(lk) }, o2)); };
function strandsOf(w, cam, F, sway) { const L = []; w.strands.forEach((s, i) => { const m = Strand.fill(s, cam, F, w, i); if (m) L.push({ m, u: { uSt: [s.s.r, 1, s.s.bend, s.s.type === 1 ? 0.5 : 0], uSway: sway, uEye: cam, uTouch: w === G.W ? [...V.mad(G.p, G.gn, -0.5), s.s.type === 0 ? 0.25 : 0.55] : [0, 0, 0, 0], uType: s.s.type, uC0: s.s.c0, uC1: s.s.c1 } }); }); return L; }
// つなぎ目の 丸が 画面の どこに 見えるか（-1〜1 の 四角）。見えないなら null
function discRect(VP, c, n, r, cam) {
  if (V.dist(c, cam) < r + 2.5) return [-1, -1, 1, 1]; const s = V.norm(V.cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), t = V.cross(n, s); let x0 = 9, y0 = 9, x1 = -9, y1 = -9, bk = 0; r += 0.5;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, p = V.mad(V.mad(c, s, Math.cos(a) * r * 1.04), t, Math.sin(a) * r * 1.04), w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; if (w < 0.05) { bk++; continue; } const x = (VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w, y = (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (bk === 12) return null; if (bk) return [-1, -1, 1, 1]; x0 = Math.max(x0, -1); y0 = Math.max(y0, -1); x1 = Math.min(x1, 1); y1 = Math.min(y1, 1); return x1 - x0 < 0.002 || y1 - y0 < 0.002 ? null : [x0, y0, x1, y1];
}
// 面より 手前を 切りおとす 投影（C：カメラから 見た 面。残すのは 正の側）
function clipP(P, C) { const q = [(Math.sign(C[0]) + P[8]) / P[0], (Math.sign(C[1]) + P[9]) / P[5], -1, (1 + P[10]) / P[14]], d = C[0] * q[0] + C[1] * q[1] + C[2] * q[2] + C[3] * q[3], k = 2 / d, o = new Float32Array(P); o[2] = C[0] * k; o[6] = C[1] * k; o[10] = C[2] * k + 1; o[14] = C[3] * k; return o; }
// カメラの すぐ前の 物と、主人公を かくす 物は 透かす（目の前を 大きな 物が 横切ると 酔いやすい）
function seeThru(L) {
  const H = V.sub(G.p, G.cam), hl = V.len(H), h = V.mul(H, 1 / Math.max(hl, 0.01)); for (let i = L.length - 1; i >= 0; i--) {
    const t = L[i]; if (t.keep) continue; const M = t.M, r = (t.mesh.rad || 1) * Math.sqrt(Math.max(M[0] ** 2 + M[1] ** 2 + M[2] ** 2, M[4] ** 2 + M[5] ** 2 + M[6] ** 2, M[8] ** 2 + M[9] ** 2 + M[10] ** 2)), d = Math.sqrt(t.z); if (d > hl + r + 3) continue;
    let f = clamp((d - r * 0.8 - 0.5) / 1.6, 0, 1); if (hl > 1.5) { const a = (M[12] - G.cam[0]) * h[0] + (M[13] - G.cam[1]) * h[1] + (M[14] - G.cam[2]) * h[2]; const b2 = Math.max(t.z - a * a, 0), hid = hl - (a - Math.sqrt(Math.max(r * r * 0.6 - b2, 0))); if (a > 0 && hid > 0.4) f = Math.min(f, 1 - 0.76 * sstep(0.4, 1.8, hid) * sstep(r * 0.85 + 0.4, r * 0.55, Math.sqrt(b2))); }
    if (f < 0.03) L.splice(i, 1); else if (f < 1) t.fade = Math.min(t.fade === undefined ? 1 : t.fade, f);
  }
}
const planeV = (view, n, c) => { const m = M.dir(view, n), p = M.pt(view, c); return [m[0], m[1], m[2], -V.dot(m, p)]; };
function scene() {
  const W = G.W, z = W.z, asp = R.cv.clientWidth / Math.max(1, R.cv.clientHeight), fov = fovNow(asp), F = G.camF, U = V.norm(V.sub(G.u, V.mul(F, V.dot(G.u, F)))), Rr = V.cross(F, U);
  const view = M.look(G.cam, V.add(G.cam, F), U), P = M.persp(fov, asp, G.nr || 0.1, 420), VP = M.mul(P, view); G.VP = VP; const lp = Hero.lamp || G.p, ld = V.norm(V.lerp(G.f, F, 0.5)), U2 = Math.abs(ld[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], old = touch && SMK.w === W && SMK.n++ < 1 && G.lamp ? SMK.m : null, sm = old || M.mul(M.persp(1.75, 1, SM.near, SM.far), M.look(lp, V.add(lp, ld), U2)), sh = G.show && showNow()[5], cl0 = sh ? V.mad(V.mad(G.cam, Rr, 1.4 * sh), U, 0.55) : V.mad(V.mad(G.cam, Rr, 0.7), U, 0.8);
  // カメラが つなぎ目の 向こう（もと居た場所）に あるか
  let cs = null; for (const k of Near.L) { const d = V.sub(G.cam, k.c), a = V.dot(d, k.n); if (a > 0.02 && a < 18 && V.dot(d, d) - a * a < (k.r + 1) ** 2) cs = k; }
  let VPm = VP, rm = [-1, -1, 1, 1]; if (cs) { rm = discRect(VP, cs.c, cs.n, cs.r, G.cam); if (V.dot(V.sub(G.cam, cs.c), cs.n) > 0.4) VPm = M.mul(clipP(P, planeV(view, V.mul(cs.n, -1), V.mad(cs.c, cs.n, 0.2))), view); }
  const u = zoneU(z, { VP: VPm, sm, cam: G.cam, lp, ld, cl0 });
  DU.fill(0); DV.fill(0); WV.fill(0); WP.set(ZP); WD.fill(0); G.df.forEach((d, i) => { if (d) { P4(DU, i, d.c, d.r); P4(DV, i, d.v, 0); } }); G.wv.forEach((w, i) => { if (w) { P4(WV, i, w.d, w.p); P4(WP, i, [w.w, w.a, w.m || 0], 0); } }); G.wounds.forEach((w, i) => P4(WD, i, w.p, w.a));
  const liq = z.liq, ly = liqLevel(), hasL = ly > -1e8, rf = G.reflux != null, lv = rf ? null : Liq.lv; Object.assign(u, { uFog: [z.fog[0], z.fog[1], z.fog[2], z.fog[3] * (1 + 3 * (G.steam || 0)) * (sh ? 0.45 : 1)], uLiq: [ly, rf ? 0.07 : liq ? liq.d : 0, 0, hasL ? 1 : 0], uLiqC: rf ? [0.72, 0.60, 0.20] : u.uLiqC, uBre: [z.bre[0] * G.br * calmK(), z.bre[1], G.spasm, G.hb], uWv: WV, uWp: WP, uDC: DU, uDV: DV, uUp: G.Up, uLqU: lqU(), uLqX: lv ? lv.X : [1, 0, 0], uLqZ: lv ? lv.Z : [0, 0, 1], uW: WD }, z.jaw ? { uJaw: [G.jaw, z.jaw[0], z.jaw[1], 1] } : null, portU(Near.L.map(k => [k.c, k.n, k.r, k.am, k.col, k.amb])));
  if (cs) { u.uFc = cs.w.z.fog; u.uFp = [...cs.n, -V.dot(cs.n, cs.c)]; }
  const things = [], put = putTo(things), C = Things.cache; fixtures(W, put, C, G.cam);
  for (const e of G.ents) put(C[e.mesh || e.k], Q.mat(e.q, e.p, e.s), LOOK[e.k], e.tint ? { col: e.tint } : e.brown ? { col: [LOOK[e.k].col[0] * 0.75, LOOK[e.k].col[1] * 0.55, LOOK[e.k].col[2] * 0.4, LOOK[e.k].col[3]] } : null);
  for (const s of G.shots) { const y = Math.abs(s.d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = V.norm(V.cross(y, s.d)); put(C.dart, M.basis(V.mad(s.p, s.d, s.stuck ? -0.75 : -1), x, V.cross(s.d, x), s.d, 1), s.med ? { mat: 9, col: [...s.med.tint, 1.6] } : { mat: 5, col: [0.8, 0.82, 0.85, 0], pm: [0.2, 0.8, 0, 0], bf: [0, 1] }); }
  if (G.tool && G.tool.draw) G.tool.draw(put, C); if (G.mis) Mission.draw(put, C);
  for (const t of things) t.z = (t.M[12] - G.cam[0]) ** 2 + (t.M[13] - G.cam[1]) ** 2 + (t.M[14] - G.cam[2]) ** 2; things.sort((a, b) => a.z - b.z); // 近い 物から
  seeThru(things); Guide.draw(things);
  // となりの 場所
  const nb = []; for (const k of Near.L) {
    const near = k === cs, rc = near ? [-1, -1, 1, 1] : discRect(VP, k.c, k.n, k.r, G.cam), sh = k.d < 46 && G.lamp; if (!rc && !sh) continue; const w = k.w, X = k.Ti, cam = M.pt(X, G.cam), f2 = M.dir(X, F), up = k.up || V.norm(M.dir(X, G.Up)), l2 = Liq.of(w, up), b = k.b;
    let Pv = P; if (!near && V.dot(V.sub(G.cam, k.c), k.n) < -0.4) Pv = clipP(P, planeV(view, k.n, V.mad(k.c, k.n, -0.2)));
    const un = zoneU(w.z, { VP: M.mul(M.mul(Pv, view), k.T), sm: M.mul(sm, k.T), cam, lp: M.pt(X, lp), ld: M.dir(X, ld), cl0: M.pt(X, cl0) }); un.uUp = up; if (l2) Object.assign(un, { uLiq: [l2.y, w.z.liq.d, 0, 1], uLqU: up, uLqX: l2.X, uLqZ: l2.Z }); Object.assign(un, portU([[b.c, b.n, b.r, k.am, k.col, k.amb]])); if (!near) { const cz = cs ? cs.w.z : z; un.uFc = cz === z ? u.uFog : cz.fog; un.uFp = [...b.n, -V.dot(b.n, b.c)]; }
    const T2 = [], see = rc && k.d < 100; if (see) fixtures(w, putTo(T2), C, cam); nb.push({ w, big: w.z.lamp || 1, u: un, near, rc, sh, photo: Photo.of(w.z), vt: w.z.vt ? w.z.vt() : null, world: [w.gl], pad: 2, strands: see && k.d < 34 ? strandsOf(w, cam, f2, [0, 0, 0, w.z.air ? 0.03 : 0.12]) : [], things: T2.filter(t => V.dot([t.M[12] - b.c[0], t.M[13] - b.c[1], t.M[14] - b.c[2]], b.n) < 1), cells: see && k.d < 60 ? Cells.frame(w, cam, M.pt(X, G.p), f2) : null, liquid: l2 && see ? [...l2.q, w.z.liq.w] : null, pq: [...b.c, b.r], pn: b.n, z: w.z, X });
  }
  // 粒
  const D = R.pt.data; let n = 0; const add = (p, s, ty, a, r0, x) => { if (n >= R.pt.max) return; const k = n++ * 8; D[k] = p[0]; D[k + 1] = p[1]; D[k + 2] = p[2]; D[k + 3] = s; D[k + 4] = ty; D[k + 5] = a; D[k + 6] = r0; D[k + 7] = x; };
  const box = (z.big || 1) > 1.4 ? 26 : 11, b2 = 2 * box, mp = [0, 0, 0]; for (const m of motes) { if (touch && m.r > 0.6) continue; for (let i = 0; i < 3; i++) { const c = G.cam[i] + F[i] * box * 0.8, q = m.p[i] * box + Math.sin(G.t * 0.2 + m.r * 40 + i * 2) * 0.5 + (G.drift ? G.drift[i] : 0); mp[i] = ((q - c + box) % b2 + b2) % b2 - box + c; } if (free(mp) > 0.05) add(mp, m.s * (box > 20 ? 2 : 1) * (z.air ? 1 : 1.8), z.mote || (z.air ? 0 : 5), z.air ? 1 : 0.5, m.r, 0); }
  G.drift = V.mad(G.drift || [0, 0, 0], flowAt(G.p), 0.016 * 0.8); const S0 = G.pts.map(a => [a, V.dist(a.p, G.cam)]).sort((a, b) => b[1] - a[1]); Guide.puffs(add); for (const [a] of S0) add(a.p, a.s, a.ty, a.a * clamp(a.l / Math.min(a.m, 0.5), 0, 1), a.r, 1);
  const iv = M.id(); { const t = Math.tan(fov / 2); for (let i = 0; i < 3; i++) { iv[i] = Rr[i] * t * asp; iv[4 + i] = U[i] * t; iv[8 + i] = F[i]; iv[12 + i] = 0; } iv[15] = 1; }
  const skyOf = (z, cam, iv) => { const o = z.out; return !o ? { uIv: iv, uRoom: new Float32Array(6), uOut: 0, uOpen: [0, 0, 0, 0], uDark: [0, 0, 0] } : { uIv: iv, uRoom: new Float32Array([...V.norm(V.cross(o.a, Math.abs(o.a[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), ...V.mul(o.a, -1)]), uOut: 0.55, uOpen: [...V.norm(V.sub(V.mad(o.p, o.a, -(o.far || 6)), cam)), V.dot(V.sub(cam, o.p), o.a) < 1.5 ? 1 : 0], uDark: [z.amb[0] * 0.3, z.amb[1] * 0.3, z.amb[2] * 0.3] }; };
  let sky = skyOf(z, G.cam, iv), su = u; if (!z.out) { const k = nb.find(k => k.z.out && k.rc); if (k) { const r3 = new Float32Array(k.X); r3[12] = r3[13] = r3[14] = 0; sky = skyOf(k.z, k.u.uCam, M.mul(r3, iv)); su = k.u; } }
  // まだ 用意できていない つなぎ目（いちばん 近い もの）
  { let h = null, hd = 1e9; for (const e of G.exits) { if (!e.q || Near.L.some(k => k.e.p === e.p)) continue; const o = z.ports[e.p], d = V.dist(G.cam, o.c); if (d < hd && V.dot(V.sub(G.cam, o.c), o.n) < 0) { h = [o, Z[e.to].look]; hd = d; } } sky.uHn = h && su === u ? [...h[0].n, 1] : [0, 0, 1, 0]; sky.uHl = h ? [...h[0].c, h[0].r] : [0, 0, 0, 1]; sky.uHc = h ? V.lerp(h[1].a0, h[1].a1, 0.55) : [0, 0, 0]; }
  const lq = hasL && (liq || rf) ? (rf ? [2, 1, 12, 0.12] : [...lv.q, liq.w + (G.slosh || 0) * 0.5]) : null, kw = z.key || 0.17; G.key0 = G.key0 ? lerp(G.key0, kw, 0.02) : kw; let pad = 2; for (const w of G.wv) if (w) pad = Math.max(pad, Math.abs(w.a) + 1); for (const d of G.df) if (d) pad = Math.max(pad, V.len(d.v) + 1);
  const discs = (cs ? [cs] : Near.L).filter(k => nb.some(n => n.w === k.w && (cs || n.rc))).map(k => cs ? [k.b.c, k.b.n, k.r + 0.32] : [k.c, k.n, k.r + 0.32]); if (cs) nb.find(n => n.near).discs = discs;
  if (!old) { SMK.w = W; SMK.m = sm; SMK.n = 0; } // スマホでは、影は 1枚おきに 作りなおす
  return { noSh: !!old, big: z.lamp || 1, discs: cs ? null : discs, u, u0: cs ? { ...u, uVP: VP } : u, far: !!cs, rc: rm, nb, pad, photo: Photo.of(z), vt: z.vt ? z.vt() : null, world: [W.gl], strands: strandsOf(W, G.cam, F, swayOf(z)), things, diver: { bones: Hero.bones, col: Hero.col(), dirt: Hero.dirt, fade: Hero.fade, meshes: Hero.fade > 0.02 ? G.dist < 2.4 || G.show ? Hero.meshes : Hero.meshL : [] }, sky, su, cells: Cells.frame(W, G.cam, G.p, F), liquid: lq, np: n, proj11: P[5] * 0.5, camR: Rr, camU: U, camF: F, adapt: G.fast2 ? 1 : 0.045,
    fx: { uFx: [clamp(G.fx.red + (G.hp < 30 && G.mode === 'play' ? 0.25 + 0.15 * G.hb : 0), 0, 1), G.fx.black, G.drop, G.shake], uFx2: [Scope.bl, 1, G.fx.white, 0], uFrm: Scope.frame(), uTint: [1.02, 1, 0.97], uKey: G.key0, uFoc: G.first ? 6 : Math.max(G.dist, 2) } };
}
function swayOf(z) { const f = flowAt(G.p), l = V.len(f), k = Math.min(0.75, l * 0.028); return [...(l > 0.01 ? V.mul(f, k / l) : [0, 0, 0]), z.air ? 0.03 : 0.12]; }

// たくさんの細胞：流れる（flow）・ただよう（free）・壁に くっつく（wall）
const Cells = {
  async fill(w) {
    if (w.cel) return; const z = w.z, out = []; if (!w.fr && z.cells) { w.fr = []; let x = null; for (let s = 0; s <= w.path.len; s++) { const a = w.path.at(s); x = V.norm(V.sub(x || (Math.abs(a.d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), V.mul(a.d, V.dot(x || (Math.abs(a.d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), a.d)))); w.fr.push([a.p, x, V.cross(a.d, x), Math.min(w.F.at(...a.p), z.rmax || 99)]); } }
    for (const c of z.cells || []) {
      const it = [], n = Math.round(c.n * (touch ? 0.6 : 1)), base = await Things.get(c.k); if (c.mode === 'flow') for (let i = 0; i < n; i++) it.push({ b: rnd(130), a: rnd(TAU), r: Math.sqrt(Math.random()) * 0.86, s: rnd(...c.size), k: rnd(0.75, 1.2), q: Q.rand(), w: V.mul(V.rand(), rnd(0.2, 1.3)) });
      else if (c.mode === 'wall') { let g = 0; while (it.length < n && g++ < n * 12) { const q = pick(w.pts), s = rnd(...c.size); if (c.ok && !c.ok(...q.p, q.n)) continue; const j = V.mul(V.rand(), s * 1.4), p = V.mad(V.add(q.p, j), q.n, s * 0.55); if (w.F.at(...p) < s * 0.2 || w.F.at(...p) > s * 1.6) continue; it.push({ p, s, q: Q.rand(), w: null }); } }
      else { const F = w.F; let g = 0; while (it.length < n && g++ < n * 60) { const p = [0, 1, 2].map(i => rnd(F.min[i], F.max[i])), s = rnd(...c.size); if (F.at(...p) < s * 1.05 || (c.ok && !c.ok(...p))) continue; it.push({ p, s, q: Q.rand(), w: V.mul(V.rand(), rnd(0.1, 0.6)) }); } }
      out.push({ c, it, m: R.inst(base, n), ml: R.inst(await Things.low(c.k), n) });
    } w.cel = { L: out, t: G.t };
  },
  frame(w, cam, P, F) {
    const q = w.cel; if (!q || !q.L.length) return null; const dt = clamp(G.t - q.t, 0, 0.1), gu = w === G.W ? G.gust * 0.8 : 0, cs = w.path.near(...cam).s - 34, res = [], fr = w.fr, end = w.path.len - 1, [cx, cy, cz] = cam, [px, py, pz] = P, [fx, fy, fz] = F, hd = dt * 0.5, mine = w === G.W, sh = G.show && mine, sx = px - cx, sy = py - cy, sz = pz - cz, sl = Math.max(sx * sx + sy * sy + sz * sz, 0.04); q.t = G.t;
    for (const o of q.L) {
      const DA = o.m.data, DB = o.ml.data, c = o.c, lk = LOOK[c.k], flow = c.mode === 'flow', loose = c.mode === 'free', sp = (c.speed || 0) * (0.55 + 1.5 * G.hb) + gu; let nA = 0, nB = 0; for (const e of o.it) {
        let x, y, z; const es = e.s; if (flow) { e.b += sp * e.k * (1.15 - e.r * 0.6) * dt; const s = cs + ((e.b - cs) % 130 + 130) % 130; if (s < 0 || s >= end) { e.z = 1e9; continue; } const f = fr[s | 0], g = fr[(s | 0) + 1], k = s % 1, f0 = f[0], g0 = g[0], f1 = f[1], f2 = f[2], rr = Math.max(0, f[3] + (g[3] - f[3]) * k - es * 1.05) * e.r, a = e.a + s * 0.01, ca = Math.cos(a) * rr, sa = Math.sin(a) * rr; x = f0[0] + (g0[0] - f0[0]) * k + f1[0] * ca + f2[0] * sa; y = f0[1] + (g0[1] - f0[1]) * k + f1[1] * ca + f2[1] * sa; z = f0[2] + (g0[2] - f0[2]) * k + f1[2] * ca + f2[2] * sa; }
        else { x = e.p[0]; y = e.p[1]; z = e.p[2]; if (loose) { x += Math.sin(G.t * 0.7 + es * 90) * 0.35; y += Math.cos(G.t * 0.6 + es * 70) * 0.35; } }
        let ex = x - cx, ey = y - cy, ez = z - cz; if (sh || mine && (flow || loose)) { const k = clamp((ex * sx + ey * sy + ez * sz) / sl, 0, 1), ax = ex - sx * k, ay = ey - sy * k, az = ez - sz * k, d = Math.hypot(ax, ay, az), m = es + (sh ? 1.1 : 2.6 - 1.9 * k); if (d < m && d > 1e-3) { const g = (m - d) / d; x += ax * g; y += ay * g; z += az * g; ex = x - cx; ey = y - cy; ez = z - cz; } } /* カメラの まわりと、主人公までの 間を あける */ e.z = ex * ex + ey * ey + ez * ez; if (ex * fx + ey * fy + ez * fz < -es * 1.6 - 2) continue; const Qe = e.q; // カメラの 後ろは 計算しない
        if (e.w) { // ゆっくり 回る／主人公に おされて よける
          const a = e.w[0] * hd, b = e.w[1] * hd, d = e.w[2] * hd, q0 = Qe[0], q1 = Qe[1], q2 = Qe[2], q3 = Qe[3], n0 = q0 + a * q3 + b * q2 - d * q1, n1 = q1 - a * q2 + b * q3 + d * q0, n2 = q2 + a * q1 - b * q0 + d * q3, n3 = q3 - a * q0 - b * q1 - d * q2, l = 1 / Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2 + n3 * n3); Qe[0] = n0 * l; Qe[1] = n1 * l; Qe[2] = n2 * l; Qe[3] = n3 * l;
          const dx = x - px, dy = y - py, dz = z - pz, m = es + 0.75, dd = dx * dx + dy * dy + dz * dz; if (dd < m * m && dd > 1e-4) { const dl = Math.sqrt(dd), k = (m - dl) / dl; x += dx * k; y += dy * k; z += dz * k; } }
        const hi = e.z < (15 * es + 3) ** 2, D = hi ? DA : DB, i = (hi ? nA++ : nB++) * 8; D[i] = x; D[i + 1] = y; D[i + 2] = z; D[i + 3] = es; D[i + 4] = Qe[0]; D[i + 5] = Qe[1]; D[i + 6] = Qe[2]; D[i + 7] = Qe[3];
      } const A = o.it; for (let i = 1; i < A.length; i++) { const e = A[i], d = e.z; let j = i - 1; while (j >= 0 && A[j].z > d) { A[j + 1] = A[j]; j--; } A[j + 1] = e; } o.m.upload(nA); o.ml.upload(nB); // つぎは 近い 順に（かくれる 所を 塗らない）
      const q2 = { mat: lk.mat, col: c.col || lk.col, pm: lk.pm, bf: lk.bf }; res.push({ m: o.m, ...q2 }, { m: o.ml, far: 1, ...q2 });
    } return res;
  },
};
// 毛・絨毛の入れかえ
const Strand = {
  cap: { 0: 900, 1: 5200, 2: 3600, 3: 4600 }, rad: { 0: 60, 1: 15, 2: 15, 3: 24 }, m: {}, buf: new Float32Array(5200 * 8), k: 1,
  shape(t, id) { return this.m[id] || (this.m[id] = t === 0 ? R.strands(5, 9, t => 1 - 0.85 * t * t, this.cap[0]) : t === 1 ? R.strands(7, 6, t => (0.92 + 0.12 * Math.sin(t * 3)) * Math.pow(Math.max(0, 1 - Math.pow(t, 6)), 0.5) + 0.001, this.cap[1]) : t === 3 ? R.strands(5, 3, t => 0.62 + 0.4 * t - 0.5 * Math.pow(t, 9), this.cap[3]) : R.strands(6, 4, t => (1.1 - 0.75 * t) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 6))) + 0.001, this.cap[2])); },
  fill(s, c, f, w, i) {
    const ty = s.s.type, m = this.shape(ty, ty + (w === G.W ? '_' : 'n') + i), cap = this.cap[ty] * (ty ? this.k : 1) | 0, rad = this.rad[ty], key = w.id + i; if (s.at && V.dist(s.at, c) < 0.7 && V.dot(s.fw, f) > 0.97 && m.own === key) return m; s.at = [...c]; s.fw = [...f]; m.own = key; const b = this.buf, o = V.mad(c, f, rad * 0.45); let n = 0; const list = [], r = Math.ceil(rad / 4);
    const ix = Math.floor(o[0] / 4), iy = Math.floor(o[1] / 4), iz = Math.floor(o[2] / 4); for (let k = -r; k <= r; k++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const g = s.cells.get(ix + i + 64 + (iy + j + 64) * 128 + (iz + k + 64) * 16384); if (g) { const d = Math.hypot((ix + i + 0.5) * 4 - c[0], (iy + j + 0.5) * 4 - c[1], (iz + k + 0.5) * 4 - c[2]); const fr = ((ix + i + 0.5) * 4 - c[0]) * f[0] + ((iy + j + 0.5) * 4 - c[1]) * f[1] + ((iz + k + 0.5) * 4 - c[2]) * f[2]; if (fr > -4) list.push([d, g]); } } list.sort((a, b) => a[0] - b[0]);
    out: for (const [d, g] of list) { if (d > rad * 1.45) break; const th = ty ? clamp(1.35 - d / rad * 0.85, 0.12, 1) : 1; for (let i = 0; i < g.length; i += 8) { if (g[i + 7] > th) continue; if (n >= cap) break out; const o2 = n * 8; for (let k = 0; k < 8; k++) b[o2 + k] = g[i + k]; const dd = Math.hypot(g[i] - c[0], g[i + 1] - c[1], g[i + 2] - c[2]); if (ty) b[o2 + 3] *= sstep(rad * 1.45, rad * 1.05, dd); n++; } } m.upload(b, n); return m;
  },
};
