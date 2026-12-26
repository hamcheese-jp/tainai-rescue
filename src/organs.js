'use strict';
// ───────── 体の中の場所 その2：小さくなって入る所と、全身の臓器 ─────────
// size：その場所での 主人公の身長(mm)。画面の中では いつも高さ2なので、1 = size/2 mm

// たくさんの棒（血管・神経の枝・腱など）への距離を、近い物だけ調べて すばやく出す
class Segs {
  constructor(L, R, k = 0.6) {
    this.L = L; this.R = R; this.k = k; const m = this.m = new Map(), c = this.c = Math.max(R, 3);
    L.forEach((s, i) => { const [a, b] = s, r = Math.max(a[3], b[3]) + R, lo = [0, 1, 2].map(j => Math.floor((Math.min(a[j], b[j]) - r) / c)), hi = [0, 1, 2].map(j => Math.floor((Math.max(a[j], b[j]) + r) / c)); for (let z = lo[2]; z <= hi[2]; z++) for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) { if (S.cone((x + 0.5) * c, (y + 0.5) * c, (z + 0.5) * c, a, b) > R + c * 0.87) continue; const q = this.key(x, y, z); let g = m.get(q); if (!g) m.set(q, g = []); g.push(i); } });
  }
  key(x, y, z) { return x + 512 + (y + 512) * 1024 + (z + 512) * 1048576; }
  at(x, y, z, o) {
    const c = this.c, g = this.m.get(this.key(Math.floor(x / c), Math.floor(y / c), Math.floor(z / c))); if (o) o.i = -1; if (!g) return this.R; let d = this.R, bd = 1e9;
    for (const i of g) { const s = this.L[i], q = S.cone(x, y, z, s[0], s[1]); d = S.smin(d, q, this.k); if (o && q < bd) { bd = q; o.i = i; } } return d;
  }
}
// くねくねした枝を1本（点の列）
const wander = (r, p, d, n, step, r0, r1, bend) => { const o = [[...p, r0]]; for (let i = 1; i <= n; i++) { d = V.norm(V.add(d, [(r() - 0.5) * bend, (r() - 0.5) * bend, (r() - 0.5) * bend])); p = V.mad(p, d, step); o.push([...p, lerp(r0, r1, i / n)]); } return o; };
const CLOOK = { a0: [0.56, 0.17, 0.14], a1: [0.78, 0.40, 0.33], a2: [0.78, 0.46, 0.38], skin: [0.62, 0.385, 0.27], b: [0.16, 0.18, 0.16, 0.42], f: [0.05, 0.21, 1.3, 0.045], vs: [0, 0.25, 0.05, 0], wet: [0.26, 1.1, 0.13, 0.3], x: [0.5, 0.45, 0, 0], cz: [1, 1, 1] };
const cellLook = o => Object.assign({}, CLOOK, o);
const RED = { k: 'rbc', mode: 'flow' };

// 10. 内耳（蝸牛管） ───────────────
Z.cochlea = (() => {
  const T = []; for (let i = 0; i <= 22; i++) { const t = i / 22, a = t * 5.3, R0 = 45 - 15 * t; T.push([Math.cos(a) * R0, t * 9, Math.sin(a) * R0, 9 * Math.min(1, 0.15 + Math.min(i, 22 - i) * 0.9)]); }
  const P = new Path(T, 4), o = {}, top = a => -9 + 5.4 * Math.exp(-(((a - 3) / 6.2) ** 2)), ROW = [-3.0, 3.0, 5.7, 8.4], loc = (x, y, z) => { P.near(x, y, z, o); const l = Math.hypot(o.cx, o.cz), ex = o.cx / l, ez = o.cz / l; return [(x - o.cx) * ex + (z - o.cz) * ez, y - o.cy, o.s]; };
  return {
    name: '内耳', en: 'Cochlear duct', where: 'うずまき管の中', size: 0.01, kind: 10, h: 0.6, min: [-50, -11, -46], max: [59, 20, 55], ao: 1.8,
    f(x, y, z) {
      const [a, b, s] = loc(x, y, z), l2 = o.d * o.d - a * a - b * b; let f = -(Math.hypot(Math.max(Math.abs(a) - 8, 0), Math.max(Math.abs(b) - 5, 0)) - 4 + Math.min(Math.max(Math.abs(a) - 8, Math.abs(b) - 5), 0)); if (l2 > 0.05) f = Math.min(f, 2.5 - Math.sqrt(l2));
      f = S.smin(f, (9.2 - b - 0.34 * (a + 12)) * 0.94 + 4, 2); const bt = top(a); f = S.smin(f, (b - bt) * 0.82, 1.2); const ds = ((s % 2.3) + 2.3) % 2.3 - 1.15; if (b < 0) for (const r of ROW) if (Math.abs(a - r) < 3) f = S.smin(f, Math.hypot(a - r, b - bt + 0.35, ds) - 1.02, 0.3);
      const q = Math.hypot(Math.max(Math.abs(a + 2.6) - 9.4, 0), b - 1.6 - 0.018 * a * a) - 0.5 - 0.5 * sstep(8, -8, a); f = S.smin(f, q * 0.9, 1.2); return f + 0.05 * nz1(x, y, z, 0.3);
    },
    m(x, y, z) { const [a, b] = loc(x, y, z); return [0, 0, b > 0.2 && b < 4.5 && a < 8.5 && Math.abs(b - 1.6 - 0.018 * a * a) < 1.6 ? 0.85 : a > 9 ? 0 : 0.15]; },
    path: T.map(p => [p[0] * 1.02, p[1] - 0.6, p[2] * 1.02]), start: [47, -0.5, 6], face: [-0.15, 0, 1], still: true, entry: { brain: { p: P.at(P.len - 9).p, d: V.mul(P.at(P.len - 9).d, -1) } },
    look: cellLook({ a0: [0.52, 0.26, 0.20], a1: [0.78, 0.54, 0.44], a2: [0.80, 0.60, 0.46], x: [0.55, 0.4, 0, 0] }), amb: [0.040, 0.030, 0.028], fog: [0.75, 0.78, 0.9, 0.012], bre: [0.02, 0.05], air: false, thin: 0.4,
    strands: [{ type: 3, r: 0.046, bend: 0.03, c0: [0.62, 0.50, 0.40], c1: [0.95, 0.88, 0.74], gen() { const L = [], r = rng(31); for (let s = 3.45; s < P.len - 4; s += 2.3) { const q = P.at(s), l = Math.hypot(q.p[0], q.p[2]), e = [q.p[0] / l, 0, q.p[2] / l]; ROW.forEach((a0, i) => { for (let k = 0; k < 3; k++) for (let j = -7; j <= 7; j++) { const u = j / 7, a = a0 + (i ? Math.abs(u) * -0.95 + 0.45 : -Math.abs(u) * 0.12) + k * 0.15 - 0.1, p = V.mad(V.mad(q.p, e, a), q.d, u * 0.80); p[1] += top(a) + 0.55; L.push([...p, (i ? 0.45 : 0.6) + k * 0.42, e[0] * 0.10, 1, e[2] * 0.10, r()]); } }); } return L; } }],
    dirt: { n: 4, col: [0.80, 0.74, 0.52], size: [0.7, 1.2], ok: (x, y, z, n) => n[1] > 0.4, name: 'こわれた 細胞の かけら' }, loot: ['kali', 'kali', 'sugar'], lootOk: (x, y, z, n) => n[1] > 0.3,
    exits: [{ to: 'brain', at: P.at(P.len - 2).p, r: 5, in: 'nerve', label: '聴神経 → 脳' }, { to: 'midear', at: P.at(1).p, r: 4, in: 'back', label: '中耳へ もどる（大きくなる）', back: 1 }],
    finds: [{ p: V.add(P.at(30).p, [0, -2, 0]), r: 9, name: '有毛細胞', txt: '太さ 約0.009mm。先の 毛の束が 音のふるえで かたむくと、電気の信号に かわる。人では こわれると 生えかわらない。' }, { p: V.add(P.at(95).p, [0, 2, 0]), r: 9, name: '蓋膜', txt: '毛の束の 上に かぶさる ゼリーの ひさし。外がわの 有毛細胞の いちばん長い毛は、これに ふれている。' }, { p: V.add(P.at(160).p, [0, 0, 0]), r: 10, name: 'うずまき管', txt: '約2巻き半。のばすと 3〜4cm。入口は 高い音、おくは 低い音を 聞きわける。' }],
    rage: 'noise', idle: 12, warn: '耳の おくで キーンと…', cells: [],
    live(dt) { const a = 0.35 + (G.ev ? 1.6 : 0) + (G.talk > 0 ? 0.9 : 0); G.df[0] = { c: [G.p[0], G.p[1] - 3, G.p[2]], r: 16, v: [0, Math.sin(G.t * 23) * 0.16 * a, 0] }; },
  };
})();

// 11. 目（硝子体と網膜） ───────────────
Z.eye = (() => {
  const od = V.norm([-0.31, 0.04, 1]), mc = V.norm([0.10, -0.02, 1]);
  // 網膜の血管：視神経の入口から 上下・耳がわ・鼻がわへ。耳がわは 黄斑を よけて 弓の形に 曲がる。動脈と 静脈の太さは 約2:3、入口の近くで 0.12mmと 0.18mm
  let VT = null; const vt = () => {
    if (VT) return VT; const W = 1536, S1 = W * 0.18 / 11.6, cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d'), pr = d => [(d[0] / (1 + d[2]) * 0.36 + 0.5) * W, (d[1] / (1 + d[2]) * 0.36 + 0.5) * W], D = pr(od), F0 = pr(mc); x.fillStyle = '#000'; x.fillRect(0, 0, W, W); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; const q = rng(1851);
    const grow = (px, py, an, w, col, k, len, lv) => { let s = 0, nb = 0.7 + q() * 0.9, sd = q() < 0.5 ? -1 : 1, wob = 0; while (w > 0.022 && s < len) { const st = 0.16; wob = wob * 0.9 + (q() - 0.5) * 0.10; an += (k * Math.exp(-s / 9) + wob * 0.35) * st; const fx = px - F0[0], fy = py - F0[1], fd = Math.hypot(fx, fy) / S1; if (fd < 0.45) return; if (fd < 3.4 && w > 0.055) { const t = Math.atan2(fy, fx), da = Math.atan2(Math.sin(t - an), Math.cos(t - an)); an += clamp(da, -1, 1) * st * 0.7; } const bx = px + Math.cos(an) * st * S1, by = py + Math.sin(an) * st * S1; x.strokeStyle = col; x.lineWidth = Math.max(w * S1, 0.9); x.beginPath(); x.moveTo(px, py); x.lineTo(bx, by); x.stroke(); px = bx; py = by; s += st; w *= 0.9935; if (s > nb && lv < 5) { nb = s + (0.8 + q() * 1.5) * (lv ? 0.7 : 1); sd = -sd; const u = 0.40 + q() * 0.3; grow(px, py, an + sd * (0.65 + q() * 0.45), w * u, col, sd * -0.05, 9 - lv, lv + 1); w *= 1 - u * 0.14; an -= sd * 0.08; } } };
    for (const [a, k] of [[1.72, -0.24], [2.45, 0.05], [-1.72, 0.24], [-2.45, -0.05]]) for (const [w, c, e] of [[0.12, 'rgb(230,0,0)', 0.16], [0.18, 'rgb(0,230,0)', -0.16]]) grow(D[0] + Math.cos(a + e) * 0.25 * S1, D[1] + Math.sin(a + e) * 0.25 * S1, a + e * 1.6, w, c, k * (1 + e * 0.8), 26, 0);
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.2; grow(D[0] + Math.cos(a) * 0.8 * S1, D[1] + Math.sin(a) * 0.8 * S1, a, 0.045, i % 2 ? 'rgb(210,0,0)' : 'rgb(0,210,0)', 0, 3.4, 3); } return VT = R.canvasTex(cv);
  };
  const hole = [...V.mul(od, 11), 0.72], hole2 = [...V.mul(od, 17), 1.0];
  return {
    name: '目の中', en: 'Vitreous / Retina', where: '眼球の中', kind: 16, h: 0.30, min: [-13, -13, -13], max: [13, 13, 15.8], ao: 0.7,
    f(x, y, z) { const R0 = Math.hypot(x, y, z); let f = 11.6 - R0; const c = Math.hypot(x, y); f = S.smin(f, Math.hypot(Math.max(5.1 - c, 0), (z + 9.6) * 1.0) - 0.0 + (c < 2.1 ? 9 : 0) - 0.35, 0.5); f = S.smax(f, -Math.hypot(c * 1.0, Math.max(-(z + 9), 0) * 0.35) + 2.0 - (z > -8.5 ? 9 : 0), 0.3); const pr = Math.cos(Math.atan2(y, x) * 34) * 0.32 * Math.exp(-(((z + 8.0) / 1.0) ** 2)); f -= Math.max(0, pr) * (R0 > 9 ? 1 : 0); return S.smax(f, -S.cone(x, y, z, hole, hole2), 0.7); },
    vt, m(x, y, z) { return [0, 0, z < -7.4 ? 0.10 : 0]; },
    path: [[7, -4.5, -5.5], [3, -2, -2], [0, 0, 2], V.mul(od, 8), V.mul(od, 15)], start: [6.6, -4.4, -5.4], face: [-0.5, 0.35, 0.9], still: true, entry: { brain: { p: V.mul(od, 8.4), d: V.mul(od, -1) } },
    look: { a0: [0.40, 0.10, 0.05], a1: [0.62, 0.22, 0.10], a2: [0.66, 0.26, 0.12], skin: [0.6, 0.4, 0.3], b: [0.05, 0.06, 0.05, 0.04], f: [0.06, 0.3, 1.6, 0.5], vs: [0, 0, 0.05, 0], wet: [0.30, 0.9, 0.14, 0.15] },
    out: { p: [0, 0, -10], a: [0, 0, 1], c: [2.6, 2.5, 2.3], l: 10, far: 3 }, noout: true, amb: [0.07, 0.034, 0.018], fog: [1.0, 0.86, 0.72, 0.006], bre: [0.01, 0.03], air: false, thin: 0.4, strands: [], need: ['lens'],
    dirt: { n: 4, col: [0.55, 0.50, 0.44], size: [0.5, 0.9], ok: (x, y, z) => z > -4, name: 'にごり（飛蚊症のもと）' }, loot: ['cryl', 'cryl', 'melan'], lootOk: (x, y, z) => z < 6,
    exits: [{ to: 'brain', at: V.mul(od, 12.4), r: 1.5, in: 'eye', label: '視神経 → 脳（小さくなる）' }, { to: 'nose', at: [7.6, -5.1, -6.2], r: 1.7, in: 'eye', label: '鼻へ もどる', back: 1 }],
    finds: [{ p: V.mul(mc, 10.5), r: 4.2, name: '黄斑', txt: 'ものを くっきり見る所。まん中の くぼみ「中心窩」は 直径 約1.5mmで、君より 小さい。ここには 血管が ない。' }, { p: V.mul(od, 10.5), r: 3.6, name: '視神経の入口', txt: '直径 約1.8mm。約100万本の神経が 束になって 出ていく。ここだけ 光を感じない「盲点」。' }, { p: [0, 0, -7.5], r: 5, name: '水晶体', txt: '厚みを かえて ピントを合わせる 生きたレンズ。中には 血管が 1本もない。' }],
    rage: 'rub', idle: 12, warn: '目が ゴロゴロする…',
    live(dt) { G.df[1] = null; if (!G.ev) G.df[0] = null; }, draw(put, C) { put(C.lens, M.trs(0, 0, -8.7), LOOK.lens); },
  };
})();

// 12. 肺胞 ───────────────
Z.alveoli = (() => {
  const r = rng(12), T = [[0, 0, -6, 5], [0, 0, 6, 5], [2, 1, 24, 5], [0, 3, 42, 5], [-3, 1, 60, 5], [-3, 0, 66, 5]], P = new Path(T, 4), o = {}, B = [];
  for (let i = 0; i < 8; i++) { const s = 14 + i * 7.6, a = P.at(s), x = V.norm(V.cross([0, 1, 0], a.d)), y = V.cross(a.d, x); for (let j = 0; j < 5; j++) { const k = j % 4 ? 1 : 0, g = (57 + j * 61.5 + k * ((i % 2 ? 9 : -9) + (r() - 0.5) * 12)) / 360 * TAU - TAU / 4, q = 8.9 + r() * 1.0; /* 足もと（下）は 仕切りの 上。その 左右から ぐるりと 5つ */ B.push([...V.mad(V.mad(a.p, x, Math.cos(g) * q), y, Math.sin(g) * q), 5.6 + r() * 0.8]); } } { const a = P.at(P.len - 3); B.push([...V.mad(a.p, a.d, 5), 6.4]); }
  const last = B[B.length - 1], gate = V.mad(last, V.norm(V.sub(last, P.at(P.len - 6).p)), 4.6);
  return {
    hk: 1.15, name: '肺胞', en: 'Alveoli', where: '肺の いちばん おく', size: 0.04, kind: 12, ups: { stand: [0, 1, 0] }, h: 0.42, min: [-20, -18, -8], max: [20, 20, 82], ao: 1.4,
    f(x, y, z) { P.near(x, y, z, o); let a = -99, b = -99; for (const q of B) { if (Math.abs(q[2] - z) > 9) continue; const d = q[3] - Math.hypot(x - q[0], y - q[1], z - q[2]); if (d > a) { b = a; a = d; } else if (d > b) b = d; } const f = S.smax(o.r - o.d + 0.2 * nz1(x, y, z, 0.2), Math.min(a, (a - b) * 0.55 - 0.52), 1.7); return f + 0.05 * nz1(x, y, z, 0.5); }, // 仕切りの 入口の ふちは、弾性線維の 輪で 太く 丸い
    m: () => [0, 0, 0], path: [[0, 0, -5], [0, 0, 6], [2, 1, 24], [0, 3, 42], [-3, 1, 60], gate], start: [0, 0, 1], face: [0, 0, 1], entry: { capillary: { p: V.lerp(gate, last, 0.6), d: V.norm(V.sub(last, gate)) } },
    look: { a0: [0.60, 0.20, 0.17], a1: [0.86, 0.52, 0.46], a2: [0.86, 0.56, 0.48], skin: [0.6, 0.4, 0.3], b: [0.10, 0.12, 0.10, 0.05], f: [0.07, 0.3, 1.6, 0.5], vs: [0.8, 1.2, 0.085, 0], wet: [0.22, 1.5, 0.10, 0.3], x: [0, 0, 0, 0] },
    amb: [0.060, 0.030, 0.026], fog: [1.0, 0.74, 0.68, 0.007], bre: [0.42, 0.06], air: true, wind: 3, strands: [], cells: [{ k: 'cell', mode: 'wall', n: 26, size: [0.35, 0.5], col: [0.72, 0.66, 0.78, 1] }],
    dirt: { n: 6, col: [0.07, 0.065, 0.06], size: [0.7, 1.4], ok: () => true, name: 'すす（よごれた空気）' }, loot: ['o2', 'o2', 'sugar'], lootOk: () => true, germ: 2, germK: 'colony',
    exits: [{ to: 'capillary', at: gate, r: 2.0, in: 'alveoli', label: '毛細血管へ（小さくなる）' }, { to: 'trachea', at: [0, 0, -5], r: 4, in: 'back', label: '気管支へ もどる', back: 1 }],
    finds: [{ p: [1, 1, 16], r: 8, name: '肺胞', txt: '直径 約0.2mmの 空気のふくろ。両方の肺で 平均 約4億8千万個。広げると 70〜100平方メートルにも なる。' }, { p: [0, 3, 42], r: 8, name: 'ガス交換', txt: '空気と 血を へだてる膜は、うすい所で 約0.0005mm。酸素が しみこみ、二酸化炭素が 出てくる。' }],
    rage: 'cough', idle: 12, warn: 'むせそう…',
  };
})();

// 13. 血管（全身への わかれ道） ───────────────
// 3つ目：わかれる 向き（0＝右 π＝左）。真上や 真下へ まがらせると 酔いやすいので、左右へ かわるがわる
const VTO = [['gutcap', '小腸の 毛細血管へ', 3.35], ['liver', '肝臓へ', 0.25], ['kidney', '腎臓へ', 3.0], ['muscle', '筋肉へ', 0.35], ['brain', '脳へ', 2.75], ['marrow', '骨髄へ', 6.0], ['skin', '皮ふへ', 3.3]];
Z.vessel = (() => {
  const T = [[0, 0, -8, 11], [0, 0, 8, 11.5], [7, 4, 45, 11], [-5, 8, 90, 11.5], [-9, -3, 130, 11], [3, -8, 170, 11.5], [6, -2, 204, 11], [6, -2, 214, 11]], P = new Path(T, 4), o = {};
  const Br = VTO.map(([id, nm, g], i) => { const a = P.at(24 + i * 24), x = V.norm(V.cross([0, 1, 0], a.d)), y = V.cross(a.d, x), rad = V.add(V.mul(x, Math.cos(g)), V.mul(y, Math.sin(g))), d = V.norm(V.mad(V.mul(rad, 0.68), a.d, 0.73)); return { id, nm, z: a.p[2], a: [...V.mad(a.p, d, 5), 6.4], b: [...V.mad(a.p, d, 19), 5.2], c: [...V.mad(a.p, d, 35), 4.6], at: V.mad(a.p, d, 29.5), d }; }), entry = {}; for (const b of Br) entry[b.id] = { p: V.mad(b.at, b.d, -9), d: V.mul(b.d, -1) };
  return {
    name: '血管', en: 'Blood vessel', where: '全身を めぐる 川', size: 0.01, kind: 13, h: 0.74, min: [-39, -25, -8], max: [39, 25, 212], ao: 1.8,
    f(x, y, z) { P.near(x, y, z, o); const th = Math.atan2(y - o.cy, x - o.cx); let f = o.r - o.d - 0.18 * (0.5 + 0.5 * Math.cos(th * 13 + 1.6 * nz1(1, 2, z, 0.05))) + 0.06 * nz1(x, y, z * 0.35, 0.3); for (const b of Br) if (Math.abs(z - b.z) < 38) f = S.smax(f, Math.max(-S.cone(x, y, z, b.a, b.b), -S.cone(x, y, z, b.b, b.c)), 2.4); return f; },
    m: () => [0, 0, 0], path: [[0, 0, -6], ...T.slice(1, 7).map(p => p.slice(0, 3)), [6, -2, 211]], start: [0, 0, 3], face: [0, 0, 1], entry,
    look: cellLook({ a0: [0.52, 0.10, 0.075], a1: [0.76, 0.28, 0.21], a2: [0.78, 0.36, 0.27], b: [0.10, 0.14, 0.12, 0.5], f: [0.05, 0.2, 1.2, 0.030], x: [0.6, 0.35, 0, 0], cz: [1, 1, 0.34], wet: [0.25, 1.25, 0.12, 0.3] }),
    amb: [0.050, 0.014, 0.010], fog: [1.0, 0.55, 0.38, 0.013], bre: [0.05, 0.5], air: false, thin: 0.35, drift: 7, strands: [], cells: [{ ...RED, n: 430, size: [0.74, 0.86], speed: 13 }, { k: 'plate', mode: 'flow', n: 46, size: [0.22, 0.32], speed: 12 }, { k: 'cell', mode: 'wall', n: 14, size: [1.0, 1.4], col: [0.80, 0.76, 0.86, 1] }],
    dirt: { n: 6, col: [0.86, 0.72, 0.30], size: [1.0, 2.2], ok: () => true, name: 'コレステロールの かたまり' }, loot: ['sugar', 'chol', 'horm', 'iron'], lootOk: () => true, germ: 4, need: ['wbc', 'rbc'],
    exits: [...Br.map(b => ({ to: b.id === 'gutcap' ? 'capillary' : b.id, at: b.at, r: 3.4, in: b.id === 'gutcap' ? 'gutv' : 'vessel', label: b.nm })), { to: 'capillary', at: [6, -2, 208], r: 9, in: 'lung', label: '静脈 → 右の心臓 → 肺へ' }],
    finds: [{ p: [3, 2, 24], r: 13, name: '赤血球', txt: '直径 約0.0077mm。君より 少し小さい、まん中の へこんだ円ばん。1秒に 200万個 以上 生まれている。' }, { p: [-5, 8, 92], r: 13, name: '血管の内がわ', txt: '細長い細胞が、流れの向きに タイルのように ならぶ。全身の血管は 10万kmと いわれてきたが、近年の 見なおしでは 約1〜2万kmとも。' }, { p: [3, -8, 168], r: 13, name: '白血球', txt: '壁を ころがりながら 見はりをする。あやしい物を 見つけると 食べてしまう。君も あやしい。' }],
    rage: 'fever', idle: 12, warn: 'なんだか 熱っぽい…',
    begin() { for (let i = 0; i < 5; i++) flowEnt('rbc', 20 + i * 36, 0.82, 11, 0.55); for (let i = 0; i < 2; i++) flowEnt('wbc', 50 + i * 90, 1, 3.4, 0.98); }, live() { if (!G.ev) G.gust = 11 * G.hb; },
    // 血は わかれ道にも 流れこむ
    field(p) { let f = [0, 0, 0]; for (const b of Br) { const q = V.sub(p, b.a), h = V.dot(q, b.d); if (h < -7 || h > 26) continue; const ro = V.len(V.mad(q, b.d, -h)), k = sstep(-7, 1, h) * sstep(26, 14, h) * sstep(6.8, 3.5, ro) * (G.ng && V.dist(G.ng.at, b.at) < 0.1 ? 1 : 0.25); if (k > 0) f = V.mad(f, b.d, k * (3 + 5 * G.hb)); } return f; },
  };
})();
// 流れに のって 進む物（赤血球・白血球）
function flowEnt(k, s, sc, sp, off) {
  const w = G.W, a = w.path.at(s), g = rnd(TAU); const e = food(k, a.p, V.mul(a.d, sp), sc, { life: 1e9, g: 0, cell: 1, soft: 1, wbc: k === 'wbc' ? 1 : 0, sit: k === 'rbc' ? 0.28 : 0.8, a: g }); e.w = V.mul(V.rand(), 0.4);
  e.ctl = (e, dt) => { if (e.chase && chase(e, dt)) return; const n = w.path.near(...e.p), t = w.path.at(n.s), c = [n.cx, n.cy, n.cz], x = V.norm(V.cross(Math.abs(t.d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], t.d)), y = V.cross(t.d, x), f = w.F.at(...c), rr = Math.max(0, f - e.r * e.s) * off, q = V.mad(V.mad(c, x, Math.cos(e.a) * rr), y, Math.sin(e.a) * rr); e.v = V.lerp(e.v, V.mad(V.mul(t.d, sp * (0.6 + 1.3 * G.hb)), V.sub(q, e.p), 2.2), Math.min(1, dt * 4)); if (G.ride === e) { e.w = V.mul(e.w, 0.95); } if (e.mesh) { const d = t.d, l = Math.hypot(d[0], d[2]) || 1e-4; e.q = Q.axis([d[2] / l, 0, -d[0] / l], Math.acos(clamp(d[1], -1, 1)) + 0.12 * Math.sin(G.t * 2.1 + e.a)); } if (n.s > w.path.len - 4 && G.ride !== e) { const b = w.path.at(2); e.p = [...b.p]; e.a = rnd(TAU); } }; return e;
}
// 白血球が 追いかけてくる
function chase(e, dt) { if (e.stun > 0) { e.stun -= dt; e.v = V.mul(e.v, Math.exp(-dt * 3)); return true; } const d = V.sub(G.p, e.p), l = V.len(d); if (l > 70) return false; let w = V.mul(d, (e.fastness || 8.6) / (l || 1)); const f = free(e.p), R0 = e.r * e.s; if (f < R0 * 1.3) w = V.mad(w, wallN(e.p), 5); e.v = V.lerp(e.v, V.add(w, V.mul(flowAt(e.p), 0.5)), Math.min(1, dt * 2.4)); e.w = V.mul(V.norm(V.cross([0.3, 1, 0], d)), 1.5); if (l < R0 + 0.8 && G.inv <= 0) { hurt(7, '白血球に つかまった'); G.inv = Math.max(G.inv, 1.7); G.v = V.mad(G.v, d, 10 / (l || 1)); e.stun = 0.9; } return true; }

// 14. 脳（神経細胞の森） ───────────────
Z.brain = (() => {
  const r = rng(2024), T = [[0, 0, -56, 13], [4, 2, -34, 16], [-5, 4, -8, 17], [4, -3, 20, 17], [0, 0, 44, 15], [0, 0, 58, 11]], P = new Path(T, 5), o = {}, q = {}, L = [], D = [], N = [];
  for (let i = 0; i < 15; i++) { const a = P.at(9 + i * 7), g = i * 2.4 + r(), x = V.norm(V.cross([0, 1, 0], a.d)), y = V.cross(a.d, x), k = 5.5 + r() * 6.5; N.push([...V.mad(V.mad(a.p, x, Math.cos(g) * k), y, Math.sin(g) * k), 2.0 + r() * 1.1]); }
  const add = (pts, n, g0, g1, bump) => { for (let i = 0; i < pts.length - 1; i++) { const a = [...pts[i]], b = [...pts[i + 1]]; if (bump) { a[3] *= i % 2 ? 0.85 : 1.15; b[3] *= i % 2 ? 1.15 : 0.85; } L.push([a, b]); D.push([n, lerp(g0, g1, i / (pts.length - 1)), lerp(g0, g1, (i + 1) / (pts.length - 1))]); } };
  N.forEach((s, i) => {
    L.push([[...s], [s[0], s[1] + s[3] * 0.7, s[2], s[3] * 0.62]]); D.push([i / 15, 0, 0.02]); const m = 6; for (let j = 0; j < m; j++) { const d = V.rand0(r), p = V.mad(s, d, s[3] * 0.7), t = wander(r, p, d, 7, 2.4, 0.86, 0.55, 0.75); add(t, i / 15, 0.03, 0.7); for (const k of [2, 4]) { const e = t[k], d2 = V.norm(V.add(V.sub(t[k + 1].slice(0, 3), e.slice(0, 3)), V.mul(V.rand0(r), 1.7))); add(wander(r, e.slice(0, 3), d2, 5, 2.0, 0.60, 0.50, 0.8), i / 15, 0.03 + k * 0.1, 0.9); } }
    const n = N[(i + 1) % N.length], e = V.sub(n.slice(0, 3), s.slice(0, 3)), dl = V.len(e); if (dl < 40) { const u = V.norm(e), c = 8, pt = []; const w = V.rand0(r); for (let j = 0; j <= c; j++) { const t = j / c; pt.push([...V.mad(V.mad(s.slice(0, 3), e, t * (1 - (n[3] + 0.4) / dl)), w, Math.sin(t * 3.14) * 5), j === c ? 0.85 : 0.60]); } add(pt, i / 15, 0.02, 1, 1); }
  });
  const G0 = new Segs(L, 4.2, 0.5);
  return {
    name: '脳', en: 'Cerebral cortex', where: '神経細胞の森', size: 0.01, kind: 14, h: 0.54, min: [-24, -22, -60], max: [24, 25, 62], ao: 1.6, seg: N,
    f(x, y, z) { P.near(x, y, z, o); let f = o.r - o.d + 1.6 * nz1(x, y, z, 0.08) + 0.2 * nz1(x, y, z, 0.33); return S.smin(f, G0.at(x, y, z), 1.0); },
    m(x, y, z) { const d = G0.at(x, y, z, q); if (q.i < 0 || d > 0.55) return [0, 0, 0]; const s = L[q.i], g = D[q.i]; const a = s[0], b = s[1], e = V.sub(b, a), t = clamp(((x - a[0]) * e[0] + (y - a[1]) * e[1] + (z - a[2]) * e[2]) / (V.dot(e, e) || 1), 0, 1); return [g[0], Math.max(0.012, lerp(g[1], g[2], t)), 0.30]; },
    path: [[0, 0, -54], ...T.slice(1, 5).map(p => p.slice(0, 3)), [0, 0, 57]], start: [0, 0, -49], face: [0, 0, 1], still: true, entry: { vessel: { p: [0, 0, 50], d: [0, 0, -1] } },
    look: cellLook({ a0: [0.42, 0.24, 0.24], a1: [0.70, 0.52, 0.48], a2: [0.72, 0.56, 0.54], skin: [0.72, 0.60, 0.55], b: [0.14, 0.20, 0.16, 0.16], f: [0.06, 0.25, 1.4, 0.11], vs: [0.2, 0.5, 0.05, 0], wet: [0.30, 0.95, 0.14, 0.3], x: [0, 0.15, 1, 0] }),
    amb: [0.026, 0.030, 0.044], fog: [0.50, 0.62, 0.95, 0.017], bre: [0.04, 0.14], air: false, thin: 0.35, strands: [], cells: [{ k: 'cell', mode: 'free', n: 60, size: [0.16, 0.3], col: [0.62, 0.70, 0.86, 1] }],
    dirt: { n: 5, col: [0.44, 0.34, 0.18], size: [0.8, 1.5], ok: () => true, name: 'つかれの たまったゴミ' }, loot: ['spark', 'horm', 'sugar'], lootOk: () => true,
    exits: [{ to: 'vessel', at: [0, 0, 56], r: 5, in: 'brain', label: '血管へ（小さくなる）' }, { to: 'cochlea', at: [-1, 0, -55], r: 4, in: 'brain', label: '内耳へ', back: 1 }],
    finds: [{ p: N[2].slice(0, 3), r: 9, name: '神経細胞', txt: '木のように 枝を のばす細胞。脳ぜんたいで 約860億個。そのうち 大脳の表面には 約2割。' }, { p: N[7].slice(0, 3), r: 9, name: '電気の信号', txt: '光って 走るのは 信号。速い神経では 秒速 数十m。いま 宿主が 考えごとを している。' }, { p: N[12].slice(0, 3), r: 9, name: 'シナプス', txt: '細胞どうしの 手まえには 約0.00002mm の すきま。電気は ここで 薬のような物質に かわって わたる。' }],
    rage: 'shock', idle: 12, warn: 'あたまが ズキズキする…', live(dt) { if (Math.random() < dt * 0.35) { const s = pick(N); burst(8, s.slice(0, 3), 5, 6, 0.4, 0.7, { k: 2 }); if (V.dist(s, G.p) < 14) Snd.zapS(); } },
  };
})();

// 15. 心臓（左心室） ───────────────
Z.heart = (() => {
  const r = rng(8), PA = [[-14, -20, 9, 6.6], [-8.5, -3, 5.5, 3.0]], PB = [[13, -21, -8, 6.4], [3.5, -4, -5.5, 2.9]], L = []; for (const [b, z0] of [[PA[1], 1], [PB[1], -1]]) for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.7 + (z0 > 0 ? Math.PI / 2 : -Math.PI / 2), e = [-11 + Math.cos(a) * 5.7, 15 + r() * 3, Math.sin(a) * 5.7], m = V.mad(V.lerp(b.slice(0, 3), e, 0.55), V.rand0(r), 0.8); L.push([[...V.mad(b, V.rand0(r), 1.4), 0.62], [...m, 0.52]], [[...m, 0.52], [...e, 0.5]]); if (i % 2) L.push([[...m, 0.5], [...V.add(e, [Math.sin(a) * -2.4, 0.6, Math.cos(a) * 2.4]), 0.46]]); }
  const leaf = (x, y, z) => { const a = x + 11, q = Math.hypot(a, z), t = Math.atan2(z, a), lo = 14.6 + 2.2 * Math.abs(Math.sin(t * 1.5)), rr = lerp(9.6, 5.4, sstep(33, 15, y)) + 0.35 * Math.sin(t * 9); return Math.hypot(Math.max(Math.abs(q - rr) - 0.25, 0), Math.max(y - 33, lo - y, 0)) - 0.78; };
  const cusp = (x, y, z) => { const a = Math.atan2(z, x - 14), q = Math.hypot(x - 14, z), c = Math.abs(((a / TAU * 3) % 1 + 1.5) % 1 - 0.5) * 2; return Math.max(Math.abs(Math.hypot(8.4 - q, Math.max(0, y - 36) * 0.9) - 3.2 - 1.1 * c) - 0.8, y - 41.5, 34.5 - y); }; // 大動脈弁の 3まいの ポケット
  return {
    photo: 'heart', name: '心臓', en: 'Left ventricle', where: '左心室', kind: 15, big: 1.7, h: 0.78, min: [-30, -42, -28], max: [30, 68, 28], ao: 3,
    f(x, y, z) {
      const w = nz1(x, y, z, 0.06), th = Math.atan2(z, x), t = sstep(18, -12, y), rg = Math.pow(0.5 + 0.5 * Math.cos(th * 9 + w * 7 + y * 0.10), 1.5), r2 = Math.pow(0.5 + 0.5 * Math.cos(th * 5 - y * 0.32 + w * 6), 3); let f = -S.ell(x, y, z, 0, -3, 0, 24, 37, 23) - t * (2.3 * rg + 1.2 * r2);
      f = S.smax(f, -S.sph(x, y, z, -13, 50, 0, 14), 1.5); f = S.smax(f, -S.cone(x, y, z, [-11, 24, 0, 9.4], [-12, 42, 0, 9.8]), 1.2); f = S.smax(f, S.tube(x, y, z, [[9, 20, 0, 9], [14, 38, 0, 8], [16, 50, 0, 9.4], [18, 70, 0, 9.2]], 2), 2); f = S.smin(f, S.cone(x, y, z, PA[0], PA[1]), 3); f = S.smin(f, S.cone(x, y, z, PB[0], PB[1]), 3); f = S.smin(f, leaf(x, y, z), 0.6);
      if (y > 30 && y < 46 && x > 4) { const a = Math.atan2(z, x - 14), q = Math.hypot(x - 14, z), c = Math.abs(((a / TAU * 3) % 1 + 1.5) % 1 - 0.5) * 2; f = S.smin(f, cusp(x, y, z), 0.5); } // 大動脈弁の 3まいの ポケット
      return f + 0.3 * w + 0.07 * nz1(x, y, z, 0.3);
    },
    m(x, y, z) { return [0, 0, leaf(x, y, z) < 1.5 ? 0.62 : y > 33 && y < 43 && x > 4 && cusp(x, y, z) < 1.2 ? 0.55 : y > 34 && x > 4 ? 0.35 : 0]; },
    path: [[-13, 54, 0], [-11, 36, 0], [-11, 20, 0], [-8, 7, 0], [0, 1, 0], [7, 8, 0], [9.5, 20, 0], [14, 38, 0], [17, 64, 0]], trunk: 1, start: [-13, 52, 0], face: [0.08, -1, 0.05], up: [0, 0, -1], still: true, entry: {},
    look: { a0: [0.40, 0.060, 0.040], a1: [0.64, 0.17, 0.115], a2: [0.66, 0.24, 0.16], skin: [0.6, 0.36, 0.25], b: [0.16, 0.20, 0.14, 0.05], f: [0.030, 0.13, 1.0, 0.2], vs: [0.4, 0.6, 0.03, 0], wet: [0.23, 1.45, 0.10, 0.3] },
    amb: [0.040, 0.010, 0.007], fog: [1.0, 0.36, 0.24, 0.008], bre: [0.1, 0.3], air: false, thin: 0.35, strands: [], need: ['rbc', 'ray'], cam: 9.5, mote: 2,
    // 腱索：太さ 約1mm。細いので 形の あみめとは 別に 描く
    draw(put, C) { for (const [a, b] of L) { const p = warpPt(a.slice(0, 3)), q = warpPt(b.slice(0, 3)), d = V.sub(q, p), l = V.len(d), u = V.mul(d, 1 / l), x = V.norm(V.cross(Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u)), r0 = a[3] * 0.85; put(C.ray, M.basis(V.mad(p, u, -0.7), V.mul(x, r0), V.mul(u, l + 1.4), V.mul(V.cross(x, u), r0)), LOOK.cord); } },
    dirt: { n: 4, col: [0.34, 0.04, 0.035], size: [1.2, 2.2], ok: (x, y, z) => y < 12, name: '血の かたまり' }, loot: ['iron', 'calc'], lootOk: (x, y, z) => y < 5,
    exits: [{ to: 'vessel', at: [17, 62, 0], r: 7.5, in: 'top', label: '大動脈 → 全身（小さくなる）' }],
    finds: [{ p: [-11, 24, 0], r: 9, name: '僧帽弁', txt: '2まいの うすい とびら。血が もどらないように、1日に 約10万回 開けしめする。' }, { p: [-7, 5, 3], r: 9, name: '腱索', txt: '弁を ひっぱる 細い糸。太さは 1mmほど。弁が うらがえるのを ふせいでいる。' }, { p: [2, -24, 0], r: 11, name: '肉柱', txt: '内がわの でこぼこの 筋肉。ひと打ちで 約70mL の血を 全身へ おし出す。' }],
    rage: 'palp', idle: 12, warn: 'どうきが する…',
    // 血の流れ：ゆるむと 僧帽弁から 先のほうへ 入って うずを まき、縮むと 大動脈へ 出ていく
    field(p) {
      const B = BEAT, m = G.ev ? 1.6 : 1, y = p[1], ax = Math.hypot(p[0] + 11, p[2]); if (p[0] > 3 && y > 24) return [4 * B.out, 48 * B.out * m, 0];
      let f = [0, -30 * B.fill * m * Math.exp(-(ax * ax) / 70) * sstep(-20, -4, y), 0]; if (y > 30) return f; const cx = p[0] + 1, cy = y + 5, q = Math.exp(-(cx * cx + cy * cy) / 420) * (0.10 + 0.55 * B.fill) * (1 - B.s); f = V.add(f, [-cy * q, cx * q, 0]);
      const d = V.sub([11, 28, 0], p), l = V.len(d); return V.mad(f, d, B.out * m * 36 * Math.exp(-l / 30) / (l || 1));
    },
    live(dt) {
      const B = BEAT, m = G.ev ? 1.15 : 1, s = B.s * m, c = 1 - B.mv; // 壁は 内がわへ、弁の輪は 先のほうへ 引きよせられる
      G.wv[0] = { m: 1, d: [0, -10, 0], p: 27, w: 12, a: 5 * s + 0.01 }; G.wv[2] = { m: 1, d: [-11, 21, 0], p: 0, w: 9, a: -4.2 * s - 0.01 }; G.wv[3] = { m: 1, d: [14, 38, 0], p: 0, w: 4.6, a: 3.2 * (1 - B.av) + 0.01 };
      G.df[0] = { c: [-11, 30, 0], r: 12, v: [0, -4.5 * s, 0] }; for (const k of [1, -1]) G.df[k > 0 ? 1 : 2] = { c: [-11, 17, 6 * k], r: 6, v: [0, 1.2 * c, -4.4 * k * c] };
      const near = V.len(V.sub(G.p, [0, 0, 0])) < 70; if (near) { // 赤い すじ：血の 動きが 見えるように
        if (B.fill > 0.1 && Math.random() < dt * 55 * B.fill) { const a = rnd(TAU), r = 5 * Math.sqrt(Math.random()); pt(9, [-11 + Math.cos(a) * r, rnd(20, 32), Math.sin(a) * r], [0, -18, 0], rnd(2.2, 4.2), 2.4, { k: 3, a: 1, grow: 1.4 }); }
        if (B.out > 0.1 && Math.random() < dt * 55) pt(9, [rnd(-6, 12), rnd(-10, 16), rnd(-9, 9)], [0, 6, 0], rnd(2.2, 4.2), 1.6, { k: 4, a: 1, grow: 1 }); }
      if (!G.busy && B.out > 0.2 && B.out < 0.75 && G.hbt < 0.2) G.shake = Math.max(G.shake, 0.14 * m);
    },
  };
})();

// 17. 毛細血管 ───────────────
Z.capillary = (() => {
  const T = [[0, 0, -4, 2.6], [0, 0, 8, 2.6], [6, 3, 26, 2.45], [2, 9, 42, 2.5], [-8, 6, 58, 2.45], [-6, -3, 76, 2.5], [4, -5, 94, 2.7], [6, -2, 112, 3.0]], P = new Path(T, 3), o = {}, A = P.at(30), B = P.at(66), la = [[...A.p, 2.6], [15, 8, 40, 2.6], [22, 9, 47, 2.8]], lb = [[...B.p, 2.6], [-18, 0, 72, 2.6], [-25, -3, 77, 2.8]], loop = [[...P.at(44).p, 2.4], [8, 16, 58, 2.4], [6, 10, 76, 2.4], [...P.at(92).p, 2.4]];
  return {
    name: '毛細血管', en: 'Capillary', where: 'いちばん 細い血管', size: 0.005, rmax: 2.4, kind: 17, h: 0.40, min: [-28, -10, -4], max: [25, 21, 112], ao: 1.2,
    f(x, y, z) { P.near(x, y, z, o); let f = o.r - o.d; f = S.smax(f, S.tube(x, y, z, la, 1.4), 1.6); f = S.smax(f, S.tube(x, y, z, lb, 1.4), 1.6); f = S.smax(f, S.tube(x, y, z, loop, 1.4), 1.6); const c = ((o.s % 13) + 13) % 13 - 6.5, g = Math.floor(o.s / 13) * 2.4, n = [Math.cos(g), Math.sin(g)]; f = S.smin(f, S.ell(x, y, z, o.cx + n[0] * 3.1, o.cy + n[1] * 3.1, z - c, 1.3, 1.3, 2.4), 1); return f + 0.05 * nz1(x, y, z, 0.35); },
    m(x, y, z) { P.near(x, y, z, o); const c = ((o.s % 13) + 13) % 13 - 6.5; return [0, 0, 0]; },
    path: T.map(p => p.slice(0, 3)), start: [0, 0, 2], face: [0, 0, 1], entry: { alveoli: { p: [19, 8.5, 44], d: [-0.8, -0.1, -0.6] }, gut: { p: [-21, -1.5, 74.5], d: [0.8, 0.2, -0.3] } },
    look: cellLook({ a0: [0.60, 0.15, 0.11], a1: [0.84, 0.40, 0.31], a2: [0.86, 0.46, 0.36], f: [0.06, 0.24, 1.3, 0.016], x: [0.7, 0.3, 0, 0], cz: [1, 1, 0.4], b: [0.10, 0.14, 0.10, 0.4], wet: [0.22, 1.4, 0.11, 0.3] }), amb: [0.060, 0.018, 0.013], fog: [1.0, 0.55, 0.42, 0.016], bre: [0.03, 0.12], air: false, thin: 0.35, drift: 3.4, strands: [], need: ['wbc', 'rbc', 'rbcp'], cells: [{ k: 'plate', mode: 'flow', n: 14, size: [0.4, 0.6], speed: 6 }, { k: 'cell', mode: 'flow', n: 24, size: [0.10, 0.18], speed: 8, col: [0.95, 0.80, 0.45, 0.4] }],
    dirt: { n: 3, col: [0.86, 0.72, 0.30], size: [0.6, 1.0], ok: () => true, name: '血管の つまり' }, loot: ['o2', 'sugar', 'horm'], lootOk: () => true, germ: 2,
    links: ['heart', 'alveoli', 'liver', 'gut'], exits: [], pre(how) { // 肺の毛細血管か、小腸の毛細血管か。血の行き先が ちがう
      const lung = !(how === 'gut' || how === 'gutv'); this.where = lung ? '肺の 毛細血管' : '小腸の 毛細血管'; this.exits = lung ? [{ to: 'heart', at: [6, -2, 110], r: 3, in: 'top', label: '肺静脈 → 左の心臓へ（大きくなる）' }, { to: 'alveoli', at: [21, 9, 46.4], r: 1.8, in: 'capillary', label: '肺胞へ（大きくなる）' }] : [{ to: 'liver', at: [6, -2, 110], r: 3, in: 'portal', label: '門脈 → 肝臓へ' }, { to: 'gut', at: [-24, -2.8, 76.5], r: 1.8, in: 'capillary', label: '小腸へ（大きくなる）' }]; },
    finds: [{ p: [6, 3, 26], r: 6, name: '毛細血管', txt: '太さ 0.005〜0.01mm。髪の毛の 10分の1ほど。赤血球は 1列になり、折れまがって 通りぬける。' }, { p: [-6, -3, 76], r: 6, name: '内皮細胞', txt: 'うすい細胞が 1まい、くるりと まるまって 管に なっている。ふくらんだ所が 核。' }],
    rage: 'fever', idle: 12, warn: 'なんだか 熱っぽい…', begin() { for (let i = 0; i < 6; i++) { const e = flowEnt('rbc', 12 + i * 18, 1.36, 6, 0.1); e.mesh = 'rbcp'; e.w = [0, 0, 0]; } },
  };
})();

// 18. 肝臓 ───────────────
Z.liver = (() => {
  const w = TAU / 21, T = [[0, 0, -38, 6], [2, 1, -16, 6.4], [-2, -1, 10, 6.2], [0, 0, 38, 5.6]], P = new Path(T, 5), o = {};
  return {
    hk: 1.2, name: '肝臓', en: 'Hepatic sinusoid', where: '体の 化学工場', size: 0.01, kind: 18, h: 0.56, min: [-27, -23, -41], max: [27, 23, 41], ao: 1.7,
    f(x, y, z) { P.near(x, y, z, o); const n = 1.3 * nz1(x, y, z, 0.07), X = (x + n * 2) * w, Y = (y - n) * w, U = (z + n) * w, g = Math.sin(X) * Math.cos(Y) + Math.sin(Y) * Math.cos(U) + Math.sin(U) * Math.cos(X); let f = (g - 0.22) * 2.6; f = S.smax(f, o.r - o.d, 2.2); f = Math.min(f, -S.box(x, y, z, 0, 0, 0, 25.5, 21.5, 39.4, 6)); return f + 0.08 * nz1(x, y, z, 0.42); },
    m: () => [0, 0, 0], path: T.map(p => p.slice(0, 3)), start: [0, 0, -33], face: [0, 0, 1], entry: { gut: { p: [0, 0, 32], d: [0, 0, -1] } },
    look: cellLook({ a0: [0.34, 0.095, 0.055], a1: [0.60, 0.25, 0.145], a2: [0.62, 0.32, 0.18], f: [0.06, 0.24, 1.3, 0.023], b: [0.12, 0.16, 0.16, 0.62], x: [0.75, 0.6, 0, 0], wet: [0.26, 1.1, 0.13, 0.3] }), amb: [0.040, 0.014, 0.009], fog: [1.0, 0.52, 0.32, 0.013], bre: [0.05, 0.10], air: false, thin: 0.35, drift: 1.6, strands: [], need: ['wbc'],
    cells: [{ k: 'rbc', mode: 'free', n: 210, size: [0.74, 0.84] }, { k: 'cell', mode: 'wall', n: 16, size: [1.2, 1.6], col: [0.72, 0.64, 0.86, 1] }],
    dirt: { n: 7, col: [0.88, 0.70, 0.22], size: [1.0, 2.0], ok: () => true, name: 'たまった しぼう' }, loot: ['iron', 'sugar', 'chol'], lootOk: () => true, germ: 2,
    exits: [{ to: 'gut', at: [0, 0, 36.5], r: 4, in: 'top', label: '胆汁の道 → 小腸（大きくなる）' }, { to: 'vessel', at: [0, 0, -37], r: 3, in: 'liver', label: '血管へ もどる', back: 1 }],
    finds: [{ p: [0, 0, -20], r: 9, name: '肝細胞', txt: 'かべの 1つ1つの ふくらみが 細胞。大きさ 約0.025mm。毒を こわし、栄養を ためるなど 500をこえる 仕事を している。' }, { p: [0, 0, 14], r: 9, name: 'クッパー細胞', txt: '壁に すみついた 白血球のなかま。血にまじった ゴミや 細菌を 食べる。' }],
    rage: 'fever', idle: 12, warn: 'からだが だるい…',
  };
})();

// 19. 腎臓（糸球体） ───────────────
Z.kidney = (() => {
  const r = rng(41), L = []; for (let i = 0; i < 19; i++) { let p = [r() * 3 - 1.5, 10.5, r() * 3 - 1.5], d = V.norm([r() - 0.5, -1, r() - 0.5]); const n = 26; for (let j = 0; j < n; j++) { d = V.norm(V.add(d, V.mul(V.rand0(r), 0.95))); const l = V.len(p); if (l > 8.2) d = V.norm(V.mad(d, p, -0.10 * (l - 7.2))); if (j > n - 7) d = V.norm(V.mad(d, V.sub([0, 11, 0], p), 0.06)); const q = V.mad(p, d, 1.7); L.push([[...p, 0.92], [...q, 0.92]]); p = q; } }
  const TF = new Segs(L, 4.2, 0.35), D = [[0, -14, 0, 4.8], [2, -23, 3, 3.7], [9, -31, 6, 3.5], [14, -40, 1, 3.4], [7, -50, -6, 3.5], [-3, -58, -2, 3.8], [-5, -66, 0, 4]];
  return {
    name: '腎臓', en: 'Glomerulus', where: '血を こす 毛玉', size: 0.02, kind: 19, up: [0.02, 0.1, -0.995], h: 0.50, min: [-18, -66, -18], max: [19, 19, 18], ao: 1.4,
    f(x, y, z) { const R0 = Math.hypot(x, y, z); let f = 16.6 - R0; if (y < -8) f = S.smax(f, S.tube(x, y, z, D, 2), 2); if (R0 < 16) f = S.smin(f, TF.at(x, y, z), 0.6); f = S.smin(f, S.cone(x, y, z, [0, 10, 0, 3], [0, 18, 0, 4]), 1); return f + 0.06 * nz1(x, y, z, 0.35); },
    m: () => [0, 0, 0], path: [[0, 9, 10], [9, 1, 10.5], [10, -9, 4], [0, -15, 0], ...D.slice(1).map(p => p.slice(0, 3))], start: [0, 8, 11], face: [0.6, -0.7, 0.1], still: true, entry: {},
    look: cellLook({ a0: [0.50, 0.15, 0.12], a1: [0.80, 0.42, 0.34], a2: [0.82, 0.50, 0.36], f: [0.06, 0.24, 1.4, 0.085], b: [0.12, 0.16, 0.14, 0.6], x: [0.7, 0.4, 0, 0], wet: [0.22, 1.4, 0.11, 0.3] }), amb: [0.050, 0.026, 0.014], fog: [1.0, 0.80, 0.42, 0.011], bre: [0.05, 0.40], air: false, thin: 0.35, strands: [], cells: [{ k: 'cell', mode: 'wall', n: 44, size: [0.45, 0.8], col: [0.84, 0.58, 0.54, 1], ok: (x, y, z) => Math.hypot(x, y, z) < 12.5 }],
    dirt: { n: 5, col: [0.72, 0.62, 0.34], size: [0.8, 1.5], ok: () => true, name: '老廃物' }, loot: ['stone', 'calc', 'sugar'], lootOk: (x, y, z) => y < -4,
    exits: [{ to: 'bladder', at: [-5, -64, 0], r: 3, in: 'top', label: '尿の道 → ぼうこう（大きくなる）' }, { to: 'vessel', at: [0, 13.2, 7.5], r: 1.9, in: 'kidney', label: '血管へ もどる', back: 1 }],
    finds: [{ p: [8, 0, 10], r: 7, name: '糸球体', txt: '直径 約0.2mmの、毛細血管の 毛玉。片方の腎臓に 約100万個。1日に こし出す 水は 150〜180L。' }, { p: [8, -31, 5.5], r: 6, name: '尿細管', txt: 'こした水の 99% を ここで 取りもどす。のこりの 1〜2L が おしっこになる。' }],
    rage: 'rush', idle: 12, warn: 'こしが 重い…', live() { if (!G.ev) { const y = G.p[1]; G.flow = y < -12 ? V.mul(tdir(tube(G.p).s), 3.5) : V.mul(V.norm(G.p), 1.2 * G.hb); } },
  };
})();

// 20. ぼうこう ───────────────
Z.bladder = (() => ({
  photo: 'bladder', name: 'ぼうこう', en: 'Urinary bladder', where: '尿を ためる ふくろ', kind: 20, ups: { stand: [0, 1, 0], lie: [0, 0, 1], left: [-1, 0, 0] }, big: 1.7, h: 0.86, min: [-33, -46, -31], max: [33, 30, 31], ao: 3,
  f(x, y, z) { const w = nz1(x, y, z, 0.05), a = Math.abs(nz1(x + 9, y, z, 0.10)), b = Math.abs(nz1(x, y + 5, z, 0.13)); let f = -S.ell(x, y, z, 0, 0, 0, 30, 25, 27) + 1.0 * w - 0.45 * Math.exp(-a * 8) - 0.3 * Math.exp(-b * 9); f = S.smax(f, S.tube(x, y, z, [[0, -19, 6, 9], [0, -27, 8, 4.6], [0, -34, 9, 3.4], [0, -48, 10, 3.8]], 2), 4); for (const s of [-1, 1]) { f = S.smin(f, S.ell(x, y, z, s * 14, -10, -21, 4.4, 3, 3.4), 2); f = S.smax(f, -S.cone(x, y, z, [s * 13.4, -9.4, -17, 1.3], [s * 17, -7, -27, 1.6]), 0.8); } return f + 0.05 * nz1(x, y, z, 0.32); },
  m: () => [0, 0, 0], path: [[13.4, -8, -16], [6, 0, -8], [0, -6, 0], [0, -20, 6], [0, -30, 8.4], [0, -44, 9.8]], start: [12, -6, -13], face: [-0.7, 0.2, 0.6],
  look: { a0: [0.54, 0.19, 0.14], a1: [0.78, 0.44, 0.33], a2: [0.78, 0.52, 0.36], skin: [0.6, 0.36, 0.25], b: [0.12, 0.15, 0.10, 0.04], f: [0.03, 0.14, 1.0, 0.3], vs: [1.1, 1.0, 0.032, 0], wet: [0.23, 1.35, 0.10, 0.25] },
  amb: [0.050, 0.024, 0.012], fog: [1.0, 0.80, 0.48, 0.0035], bre: [0.12, 0.10], air: true, thin: 0.3, strands: [], liq: { y: -4, d: 0.018, c: [0.98, 0.80, 0.20], w: 0.25, q: [0, 0, 34] },
  dirt: { n: 5, col: [0.80, 0.72, 0.50], size: [1.0, 2.0], ok: (x, y, z) => y > -20, name: '尿の けっしょう' }, loot: ['stone', 'stone', 'calc'], lootOk: (x, y, z) => y < 4 && y > -22,
  gate: { p: [0, -30, 8.4], w: 6.5, amp: -4, label: '出口', msg: '出口は しまっている。攻撃して おこらせるか、トイレの時間を まとう' },
  exits: [{ to: 'end', end: 'pee', at: [0, -42, 9.7], r: 3.4, label: '体の外へ（トイレ）' }, { to: 'kidney', at: [14, -8.8, -19.5], r: 1.6, in: 'top', label: '腎臓へ もどる', back: 1 }],
  finds: [{ p: [0, 12, 0], r: 13, name: '移行上皮', txt: '厚さを かえて のびちぢみする壁。からっぽの しわしわから、約400mL まで ふくらむ。' }, { p: [13, -9, -15], r: 7, name: '尿管口', txt: '腎臓からの 2つの 出口。それぞれ 1分に 2〜3回、数秒ずつ 尿が ふき出す。' }],
  rage: 'pee', idle: 14, warn: 'トイレに 行きたい…', live(dt) { const J = this.jet || (this.jet = [3, 14]); for (const i of [0, 1]) { J[i] -= dt; const s = i ? -1 : 1, on = J[i] < 0 && J[i] > -3.2; if (J[i] < -3.2) J[i] = rnd(17, 26); if (on) { const k = Math.sin(-J[i] / 3.2 * Math.PI), n = Math.random() < dt * 60 * k ? 1 : 0; for (let q = 0; q < n; q++) pt(3, [s * 13.4 + rnd(-0.4, 0.4), -9.2, -16.6], [-s * rnd(9, 14) * k, rnd(3, 7) * k, rnd(12, 18) * k], rnd(0.35, 0.8), 2.4, { g: 0.6, k: 0.9, a: 0.8, grow: 0.7 }); } } if (!G.ev) G.liqY = Math.min(4, G.liqY + dt * 0.02); G.pee = (G.pee || 60) - dt; if (G.pee < 0 && !G.ev && G.mode === 'play') { G.pee = 90; Host.rage('pee'); } },
}))();

// 21. 大腸 ───────────────
Z.colon = (() => {
  const T = [[0, 0, -10, 15], [0, 0, 8, 17], [6, 3, 45, 17.5], [-5, 6, 85, 17], [-7, -3, 125, 16.5], [3, -6, 162, 15], [4, -6, 190, 12], [4, -6, 204, 11]], P = new Path(T, 6), o = {};
  return {
    photo: 'colon', name: '大腸', en: 'Large intestine', where: 'うんちの 工場', kind: 21, ups: { stand: [0, 1, 0] }, big: 1.5, h: 0.92, min: [-26, -26, -9], max: [27, 27, 200], ao: 2.8,
    f(x, y, z) { P.near(x, y, z, o); const th = Math.atan2(y - o.cy, x - o.cx) + Math.PI / 2, u = o.s + 1.2 * Math.sin(th * 1.5 + 1) + 5 * Math.floor(((th / TAU + 1) * 3) % 3), c = Math.pow(0.5 + 0.5 * Math.cos(u / 19 * TAU), 6), tn = Math.pow(Math.abs(Math.cos(th * 1.5)), 5), am = sstep(4, 20, o.s) * sstep(196, 170, o.s); let f = o.r - o.d - am * (4.4 * c * (0.16 + 0.84 * (1 - tn)) + 1.0 * tn) + 0.25 * nz1(x, y, z, 0.07) + 0.05 * nz1(x, y, z, 0.24); return S.smax(f, -S.cone(x, y, z, [3, -14, 14, 2.6], [8, -24, 12, 2.0]), 1.4); },
    m: () => [0, 0, 0], path: [[0, 0, -8], ...T.slice(1, 7).map(p => p.slice(0, 3)), [4, -6, 198]], start: [0, 0, 0], face: [0, 0, 1],
    look: { a0: [0.52, 0.17, 0.12], a1: [0.76, 0.41, 0.30], a2: [0.74, 0.46, 0.30], skin: [0.6, 0.36, 0.25], b: [0.11, 0.14, 0.12, 0.10], f: [0.028, 0.13, 1.0, 0.30], vs: [1.2, 1.1, 0.036, 0], wet: [0.22, 1.45, 0.10, 0.3] }, muc: [0, 0, 1, 0.55], mucV: 0.03, amb: [0.040, 0.018, 0.011], fog: [0.95, 0.70, 0.46, 0.0042], bre: [0.15, 0.10], air: true, thin: 0.45, strands: [], cam: 9.5, need: ['chunk'],
    dirt: { n: 7, col: [0.34, 0.22, 0.08], size: [1.2, 2.4], ok: () => true, name: '宿便' }, loot: ['seed', 'corn1', 'coin', 'button'], lootOk: () => true,
    exits: [{ to: 'end', at: [4, -6, 196], r: 8, label: '自然な 出口' }, { to: 'gut', at: [0, 0, -8], r: 6, in: 'back', label: '小腸へ もどる', back: 1 }],
    finds: [{ p: [4, -10, 14], r: 8, name: '虫垂の入口', txt: '「もうちょう」と よばれる 小さなトンネル。よい細菌の かくれ家と 考えられている。' }, { p: [-5, 6, 85], r: 13, name: '半月ひだ', txt: 'くびれと ふくらみが つづく。約1.5m を 1日ほど かけて、水分を すいとりながら 進む。' }, { p: [3, -6, 160], r: 12, name: '腸内細菌', txt: 'およそ 40兆個の 細菌が くらす。1つは 0.001mmほどで、いまの君には 小さすぎて 見えない。' }],
    rage: 'flush', idle: 14, warn: 'おなかが 張ってきた…',
    begin() { for (let i = 0; i < 4; i++) food('chunk', V.add(P.at(40 + i * 40).p, [rnd(-4, 4), -6, 0]), [0, 0, 0], rnd(0.7, 1.1), { life: 1e9, brown: 1 }); }, live(dt) { const w = G.wv[1] || (G.wv[1] = { m: 0, d: [0, 0, 1], p: -20, w: 9, a: 1, push: 9 }); w.a = G.ev ? 2.2 : 1; w.p += dt * (G.ev ? 24 : 4); w.push = G.ev ? 34 : 4; if (w.p > 214) { w.p = -24; Snd.gurgle(0.6); } if (Math.random() < dt * 0.05) { Snd.gurgle(0.8); G.gust = 9; } G.gust *= G.ev ? 1 : Math.exp(-dt * 1.4); },
  };
})();

// 22. 筋肉 ───────────────
Z.muscle = (() => {
  const r = rng(63), F = [], T = [[0, 0, -56], [1, 0.5, -20], [-1, -0.5, 20], [0, 0, 56]]; for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) { const x = (i + (j & 1) * 0.5) * 9.4 + (r() - 0.5) * 1.2, y = j * 8.1 + (r() - 0.5) * 1.2; if (Math.hypot(x, y) < 4.2) continue; F.push([x, y, 3.35 + r() * 0.75, r() * 6, r() * 6]); }
  const C = []; for (let i = 0; i < 9; i++) { const p = [(r() - 0.5) * 40, (r() - 0.5) * 28, -50 + i * 12]; const t = wander(r, p, V.norm([r() - 0.5, r() - 0.5, 0.6]), 9, 4, 0.62, 0.62, 0.8); for (let k = 0; k < t.length - 1; k++) C.push([t[k], t[k + 1]]); }
  const cap = new Segs(C, 4.2, 0.4), FX = new Float64Array(F.length), FY = new Float64Array(F.length); let lz = NaN; const fib = (x, y, z) => { if (z !== lz) { lz = z; F.forEach((f, i) => { FX[i] = f[0] + 0.9 * Math.sin(z * 0.05 + f[3]); FY[i] = f[1] + 0.9 * Math.cos(z * 0.045 + f[4]); }); } let d = 9; for (let i = 0; i < F.length; i++) { const a = x - FX[i], b = y - FY[i], l = a * a + b * b, m = d + F[i][2]; if (l < m * m) d = Math.sqrt(l) - F[i][2]; } return d; };
  return {
    hk: 1.25, name: '筋肉', en: 'Skeletal muscle', where: 'うでの 筋肉の せんい', size: 0.02, kind: 22, swim: true, h: 0.74, min: [-30, -20, -57], max: [30, 20, 57], ao: 1.5,
    f(x, y, z) { let f = Math.min(fib(x, y, z), -S.box(x, y, z, 0, 0, 0, 28, 18.5, 55.8, 4)); return S.smin(f, cap.at(x, y, z), 0.6) + 0.05 * nz1(x, y, z, 0.3); },
    m(x, y, z) { return [0, fib(x, y, z) < 0.6 ? 1 : 0, 0]; }, path: T, start: [0, 0, -49], face: [0, 0, 1],
    look: cellLook({ a0: [0.46, 0.08, 0.055], a1: [0.72, 0.24, 0.17], a2: [0.74, 0.32, 0.22], f: [0.05, 0.2, 1.2, 0.03], b: [0.08, 0.12, 0.10, 0.16], x: [0.25, 0.12, 0, 4.6], cz: [1, 1, 0.3], wet: [0.26, 1.15, 0.13, 0.25] }), amb: [0.040, 0.014, 0.010], fog: [1.0, 0.55, 0.42, 0.011], bre: [0.04, 0.10], air: true, thin: 0.3, strands: [], cells: [{ k: 'fatc', mode: 'wall', n: 12, size: [0.9, 1.6] }], need: ['wbc'],
    dirt: { n: 6, col: [0.78, 0.76, 0.62], size: [0.8, 1.6], ok: () => true, name: 'つかれの もと' }, loot: ['sugar', 'iron', 'calc'], lootOk: () => true,
    exits: [{ to: 'vessel', at: [0, 0, -53.6], r: 3.0, in: 'muscle', label: '血管へ もどる', back: 1 }, { to: 'skin', at: [0, 0, 53.6], r: 3.4, in: 'vessel', label: '皮ふへ' }],
    finds: [{ p: [0, 0, -16], r: 9, name: '筋線維', txt: '細長い 1本が 1つの細胞。太さ 約0.05mm、長さは 10cm をこえる ものもある。' }, { p: [0, 0, 22], r: 9, name: '横紋（しま もよう）', txt: '2種類の たんぱく質が すべりこんで ちぢむ。しまの 1つ1つが その ちぢむ しかけ。' }],
    rage: 'cramp', idle: 12, warn: 'うでが ピクピクする…',
  };
})();

// 23. 骨髄 ───────────────
Z.marrow = (() => {
  const r = rng(90), T = [[0, 0, -46, 11], [5, 3, -22, 13], [-5, -2, 4, 13.5], [4, 2, 28, 13], [0, 0, 46, 10]], P = new Path(T, 5), o = {}, B = [], FT = []; for (let i = 0; i < 8; i++) { const s = 8 + i * 11, a = P.at(s), g = r() * TAU, d = V.norm([Math.cos(g), Math.sin(g), (r() - 0.5) * 0.9]), c = V.mad(a.p, V.norm([Math.sin(g), -Math.cos(g), 0]), 6 + r() * 4); B.push([[...V.mad(c, d, -20), 6.2], [...c, 3.6 + r()]], [[...c, 3.6 + r()], [...V.mad(c, d, 20), 6.4]]); } for (let i = 0; i < 20; i++) { const a = P.at(8 + r() * 84), g = r() * TAU, k = 7 + r() * 5; FT.push([a.p[0] + Math.cos(g) * k, a.p[1] + Math.sin(g) * k, a.p[2], 3 + r() * 1.8]); }
  const bone = new Segs(B, 4.6, 1.5);
  return {
    name: '骨髄', en: 'Bone marrow', where: '血を つくる 畑', size: 0.02, kind: 23, swim: true, h: 0.56, min: [-23, -21, -46], max: [23, 21, 46], ao: 1.7,
    f(x, y, z) { P.near(x, y, z, o); let f = o.r - o.d + 1.8 * nz1(x, y, z, 0.07) + 0.3 * nz1(x, y, z, 0.24); f = S.smin(f, bone.at(x, y, z), 1); for (const q of FT) if (Math.abs(q[2] - z) < 9) f = S.smin(f, Math.hypot(x - q[0], y - q[1], z - q[2]) - q[3], 0.4); return f; },
    m(x, y, z) { if (bone.at(x, y, z) < 0.5) return [0, 0, 1]; for (const q of FT) if (Math.hypot(x - q[0], y - q[1], z - q[2]) - q[3] < 0.45) return [0, -0.9, 0.1]; return [0, 0, 0]; }, path: T.map(p => p.slice(0, 3)), start: [0, 0, -39], face: [0, 0, 1],
    look: cellLook({ a0: [0.46, 0.07, 0.055], a1: [0.70, 0.21, 0.16], a2: [0.74, 0.34, 0.26], f: [0.06, 0.24, 1.4, 0.10], b: [0.14, 0.20, 0.14, 0.6], x: [0.5, 0.5, 0, 0], wet: [0.26, 1.15, 0.13, 0.3] }), amb: [0.046, 0.018, 0.014], fog: [1.0, 0.60, 0.48, 0.011], bre: [0.03, 0.10], air: true, thin: 0.3, strands: [], need: ['wbc'],
    cells: [{ k: 'cell', mode: 'wall', n: 210, size: [0.45, 0.75], col: [0.74, 0.24, 0.22, 1], ok: (x, y, z, n) => true }, { k: 'cell', mode: 'wall', n: 170, size: [0.5, 0.85], col: [0.72, 0.60, 0.84, 1] }, { k: 'rbc', mode: 'wall', n: 110, size: [0.38, 0.44] }, { k: 'cell', mode: 'wall', n: 5, size: [2.5, 3.2], col: [0.84, 0.62, 0.72, 1] }],
    dirt: { n: 5, col: [0.80, 0.70, 0.52], size: [0.9, 1.6], ok: () => true, name: '骨の けずりかす' }, loot: ['calc', 'iron', 'calc'], lootOk: () => true,
    exits: [{ to: 'vessel', at: [0, 0, 44], r: 5, in: 'marrow', label: '血管へ' }],
    finds: [{ p: [5, 3, -22], r: 10, name: '骨髄', txt: '骨の中の やわらかい畑。赤血球・白血球・血小板は みんな ここで 生まれる。' }, { p: [4, 2, 28], r: 10, name: '骨梁', txt: '白い柱は 骨。太さ 約0.13mm。すかすかに 見えて、力の かかる向きに そろい、軽くて じょうぶ。' }],
    rage: 'fever', idle: 12, warn: 'ほねの しんが 重い…',
  };
})();

// 24. 皮ふ（汗腺） ───────────────
Z.skin = (() => {
  // 糸玉の 形：となりの 段と くっつかず、まがりが ゆるい ように 選んだ点（本物の 糸玉も、管の 太さの 10倍いじょうの 大きさ）
  const T = [[0, 0, 0, 3.4], [1.0, 3.2, 3.5, 3.2], [3.1, 4.4, 10.9, 3.1], [-4.7, 9.2, 16.3, 3.1], [-14.5, 9, 13.2, 3.1], [-16.1, 5.2, 3.1, 3.1], [-10, 4.5, -3.8, 3.1], [-5.1, 8.9, -6.7, 3.1], [-1.2, 13.3, -11.8, 3.1], [7.6, 12.3, -15.8, 3.1], [16.4, 8.5, -10.6, 3.1], [15.9, 8.6, -0.3, 3.1], [8.8, 13.5, 5.2, 3.1], [2, 24, 2, 3.0], [0, 32, 0, 2.9], [2, 39, 1, 2.8], [0, 45, 2, 2.8], [-1.6, 51, 0, 2.8], [0, 57, -1.6, 2.9], [1.2, 63, 0, 3.3], [0, 69, 0, 4.4], [0, 75, 0, 6.5]];
  const P = new Path(T, 2.4), o = {}, E = P.p[P.p.length - 1];
  return {
    name: '皮ふ', en: 'Sweat gland', where: '汗の くだ', size: 0.01, kind: 24, swim: true, up: V.norm([-0.87, -0.46, -0.19]), /* 体の 外は 横の ほう。立って うでを 下ろすと、皮ふは 縦に なる */ h: 0.46, min: [-21, -5, -21], max: [21, 79, 21], ao: 1.2,
    f(x, y, z) { P.near(x, y, z, o); let f = o.r - o.d; if (y > 60) f = S.smax(f, (y - 71 - 0.05 * (x * x + z * z) + 1.2 * nz1(x, y, z, 0.2)) * 0.8, 2); return f - 0.25 * (0.5 + 0.5 * Math.sin(o.s * 1.7 + 3 * nz1(x, y, z, 0.12))) * sstep(30, 24, y) + 0.06 * nz1(x, y, z, 0.4); },
    m(x, y, z) { return [sstep(49, 65, y), 0, sstep(39, 53, y) * 0.25]; }, path: T.map(p => p.slice(0, 3)).concat([[0, 78, 0]]), start: P.at(4).p, face: P.at(5).d, entry: {},
    look: cellLook({ a0: [0.56, 0.20, 0.15], a1: [0.82, 0.50, 0.38], a2: [0.84, 0.58, 0.42], skin: [0.64, 0.41, 0.29], f: [0.06, 0.24, 1.4, 0.075], b: [0.10, 0.14, 0.12, 0.6], x: [0.7, 0.45, 0, 0], wet: [0.20, 1.5, 0.10, 0.3] }),
    outAt: 2.6, out: { p: [0, 71, 0], a: [0, -1, 0], c: [2.5, 2.4, 2.2], l: 9 }, amb: [0.050, 0.026, 0.018], fog: [1.0, 0.80, 0.66, 0.008], bre: [0.03, 0.06], air: true, thin: 0.2, strands: [], cells: [{ k: 'cell', mode: 'wall', n: 30, size: [0.35, 0.6], col: [0.42, 0.26, 0.16, 1], ok: (x, y, z) => y > 45 }],
    dirt: { n: 5, col: [0.84, 0.76, 0.58], size: [0.7, 1.3], ok: (x, y, z) => y < 65, name: 'つまった 角質' }, loot: ['melan', 'melan', 'calc'], lootOk: (x, y, z) => y > 25 && y < 67, germ: 3, germK: 'colony',
    exits: [{ to: 'vessel', at: P.at(1).p, r: 2.6, in: 'skin', label: '血管へ もどる', back: 1 }],
    finds: [{ p: T[6].slice(0, 3), r: 5, name: '汗腺', txt: '糸玉のように まいた 細い管。体じゅうに 約200万〜400万個。汗で 体を ひやす。' }, { p: [0, 45, 2], r: 5, name: '表皮', txt: '下で 生まれた細胞が 約1か月かけて 上へ おし上げられ、さいごは あかになる。' }],
    rage: 'scratch', idle: 12, warn: 'かゆい…',
  };
})();
ZORDER.splice(2, 0, 'cochlea'); ZORDER.splice(4, 0, 'eye'); ZORDER.splice(8, 0, 'alveoli'); ZORDER.push('colon', 'capillary', 'vessel', 'heart', 'brain', 'liver', 'kidney', 'bladder', 'muscle', 'marrow', 'skin');

// ───────── 新しい場所での 暴れかた ─────────
Object.assign(Host.R, {
  noise: { title: 'イヤホンの 音量を 上げた！', tip: '音の波が くる。壁に つかまって（E）たえよう', step(e, dt) { if (once(e, 'a')) UI.say('この曲 すき！', 1.8); const T = e.t - 1, b = T * 2.1 % 1; if (T > 0 && T < 8) { const i = Math.floor(T * 2.1); if (once(e, 'b' + i)) { Snd.tone(0, 0.3, 'sine', 70, 38, 1.0); Snd.noise(0, 0.12, 'highpass', 5000, 3000, 1, 0.12); G.shake = 0.75; if (!G.hold) { G.v = V.add(G.v, [rnd(-9, 9), rnd(9, 17), rnd(-9, 9)]); if (Math.random() < 0.5) hurt(6, '大きな音に はじかれた'); } } G.spasm = 0.5 * Math.exp(-b * 4); } if (T > 8.6) return false; } },
  rub: { title: '目を こすりはじめた！', tip: '外から ぐいぐい おされる。まん中へ にげて', step(e, dt) { if (once(e, 'a')) { UI.say('目が かゆい…', 1.8); e.d = [0, 1, 0]; } const T = e.t - 1, q = T % 1.5, i = Math.floor(T / 1.5); if (T > 0 && T < 7.5) { if (once(e, 'n' + i)) { e.d = V.norm([rnd(-1, 1), rnd(-1, 1), rnd(-0.6, 0.3)]); Snd.rub(); G.shake = 0.5; } const k = Math.sin(clamp(q / 1.2, 0, 1) * Math.PI); G.df[0] = { c: V.mul(e.d, 11.6), r: 7, v: V.mul(e.d, -6.5 * k) }; if (k > 0.5 && V.dist(G.p, V.mul(e.d, 11.6 - 6.5 * k)) < 4) { G.v = V.mad(G.v, e.d, -40 * dt); hurt(9, '指で おされた'); } G.spasm = 0.3; } else G.df[0] = null; if (T > 8) return false; } },
  fever: { title: '熱が 上がった！ 白血球が 集まってくる', tip: '追いつかれないように にげて。針で つくと ひるむ', step(e, dt) { if (once(e, 'a')) { UI.say('ゾクゾクする…', 2); e.w = []; } const n = G.W.z.air ? 3 : 5; if (e.w.length < n && e.t > 0.8 + e.w.length * 0.9 && Things.cache.wbc) { let p = null; for (let i = 0; i < 24 && !p; i++) { const c = V.mad(G.p, V.rand(), rnd(12, 22)); if (free(c) > 1.5) p = c; } if (p) { const w = food('wbc', p, [0, 0, 0], rnd(0.9, 1.25), { life: 1e9, wbc: 1, soft: 1, chase: 1, g: 0, fastness: rnd(6.5, 9.5), ctl: (a, d) => { if (!chase(a, d)) a.v = V.mul(a.v, 0.9); } }); e.w.push(w); } else e.w.push({}); } G.fx.red = Math.max(G.fx.red, 0.10 + 0.05 * Math.sin(e.t * 5)); if (e.t > 14) { for (const w of e.w) if (w.p) { w.dead = 1; burst(4, w.p, 8, 3, 0.3, 1, { k: 2 }); } return false; } } },
  palp: { title: '心臓が バクバク しはじめた！', tip: '大きな波が くる。壁に つかまるか、大動脈へ とびこもう', step(e, dt) { if (once(e, 'a')) UI.say('む、むねが…', 1.8); G.hbt += dt * 1.3; G.spasm = 0.35; if (G.hb > 0.7 && G.t - (e.h || 0) > 0.35) { e.h = G.t; G.shake = 0.7; if (!G.hold) { G.v = V.add(G.v, V.mul(V.rand(), 10)); if (free(G.p) < 1.4) hurt(6, '心臓の壁に たたかれた'); } } if (e.t > 10) return false; } },
  shock: { title: '頭痛だ！ 電気の あらし', tip: '光る枝に さわると しびれる。枝から はなれて', step(e, dt) { if (once(e, 'a')) UI.say('あたま いたっ！', 1.8); G.spasm = 0.3; if (Math.random() < dt * 5) { Snd.zap(); G.fx.white = 0; const N = G.W.z.seg, s = pick(N); burst(8, s.slice(0, 3), 12, 16, 0.6, 0.6, { k: 2 }); } if (e.t > 1 && free(G.p) < 1.15 && G.t - (e.h || 0) > 1.1) { e.h = G.t; Snd.zap(); G.shake = 0.8; burst(8, G.p, 16, 9, 0.4, 0.5, { k: 2 }); hurt(8, '電気に しびれた'); G.v = V.mad(G.v, wallN(G.p), 13); } if (e.t > 10) return false; } },
  rush: { title: '水を がぶがぶ 飲んだ！', tip: '尿が ふえて 一気に 流される。つかまる（E）と のこれる', step(e, dt) { if (once(e, 'a')) { UI.say('ぷはー！', 1.6); Snd.gulp(); } const k = sstep(0.8, 2.5, e.t) * sstep(9.5, 8, e.t), y = G.p[1]; G.flow = y < -10 ? V.mul(tdir(tube(G.p).s), 44 * k) : V.add(V.mul(V.norm(V.sub([0, -14, 0], G.p)), 20 * k), V.mul(V.norm(G.p), 3 * k)); G.shake = Math.max(G.shake, 0.2 * k); if (e.t > 9.6) { G.flow = [0, 0, 0]; return false; } } },
  pee: { title: 'トイレに かけこんだ！', tip: '出口が ひらく。のって 帰るか、壁に つかまる（E）', step(e, dt) { if (once(e, 'a')) { UI.say('もれる もれる…！', 2); Snd.gurgle(0.6); } const T = e.t; e.open = T > 2.2 && T < 9.5; if (T > 2.2 && T < 9.5) { if (once(e, 'b')) { UI.say('ふう…', 1.8); Snd.noise(0, 6.5, 'bandpass', 900, 700, 0.8, 0.5, 0.4); } const d = V.sub([0, -26, 7.6], G.p), l = V.len(d); G.flow = G.p[1] < -22 ? [0, -46, 1.5] : G.p[1] < liqLevel() + 2 ? V.mul(d, 30 / (l || 1)) : [0, 0, 0]; G.liqY = lerp(G.liqY, -15, dt * 0.35); } else { G.flow = [0, 0, 0]; if (T >= 9.5) G.liqY = lerp(G.liqY, 0, dt * 0.2); } if (T > 11) return false; } },
  cramp: { title: 'うでが つった！', tip: 'せんいが ふくらんで せまくなる。広い所へ にげて', step(e, dt) { if (once(e, 'a')) { UI.say('いたたた、つった！', 2); Snd.voice([['i', 0.2, 1.5], ['a', 0.3, 1.3]], 140, 0.9); } const T = e.t, k = sstep(0.8, 2, T) * sstep(9.5, 8, T) * (0.72 + 0.28 * Math.sin(T * 7)); G.wv[0] = { m: 0, d: [0, 0, 1], p: 0, w: 400, a: 1.0 * k + 0.001 }; G.wv[1] = { m: 0, d: [0, 0, 1], p: -60 + (T * 30 % 130), w: 6, a: 0.8 * k + 0.001, push: 20 }; G.shake = Math.max(G.shake, 0.3 * k); if (k > 0.6 && free(G.p) < 0.45) hurt(7, '筋肉に しめつけられた'); if (T > 9.8) { G.wv[0] = G.wv[1] = null; return false; } } },
  scratch: { title: '皮ふを ボリボリ かきはじめた！', tip: '大きな つめが 出口の ほうを 通る。おくに いれば 安全', step(e, dt) { if (once(e, 'a')) UI.say('かゆい かゆい！', 1.8); const T = e.t - 0.8, q = T * 1.7 % 1, i = Math.floor(T * 1.7); if (T > 0 && T < 7.6) { if (once(e, 's' + i)) { Snd.rub(); G.shake = 0.7; if (G.p[1] > 57) hurt(12, 'つめに ひっかかれた'); } const s = i % 2 ? 1 : -1; G.df[0] = { c: [0, 67, 0], r: 16, v: [s * 6 * Math.sin(q * Math.PI), -3 * Math.sin(q * Math.PI), 0] }; G.df[1] = { c: [0, 41, 0], r: 16, v: [s * 2.4 * Math.sin(q * Math.PI), 0, 0] }; } else G.df[0] = G.df[1] = null; if (T > 8) return false; } },
});
Snd.zapS = () => { if (Snd.t9 && G.t - Snd.t9 < 0.6) return; Snd.t9 = G.t; Snd.noise(0, 0.06, 'highpass', 4200, 2400, 3, 0.10, 0.001); };
Object.assign(ENDS, { pee: ['トイレで 帰還', 'ザーッという 音のなか、うずに のって 下水道へ。'], sweat: ['汗と いっしょに 帰還', '皮ふの 小さな穴から、朝つゆのような 汗の玉に のって 出てきた。'] });
