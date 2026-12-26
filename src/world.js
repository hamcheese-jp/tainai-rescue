'use strict';
// ───────── 体の中の場所 その1：口・鼻・耳から 小腸まで（単位は mm。y が上、宿主は起きて座っている） ─────────
// f(x,y,z)：空いている所までの距離（正＝空間）　m(x,y,z,n)：[皮ふ, とくべつ, 白さ(軟骨・骨)]
// path：入口から奥への中心線　gate：開いている時だけ通れる　finds：見どころ
const Z = {};
const nz1 = (x, y, z, f) => NZ(x * f, y * f, z * f);

// 1. 外耳道 ───────────────
Z.ear = (() => {
  const T = [[0, 0, -5, 6], [0, 0.2, 0, 4.6], [0.8, 1.3, 7, 3.8], [0.3, 1.5, 14, 3.3], [-0.3, 0.6, 20, 3.7], [-0.2, -0.2, 28, 4.6]], c = [-0.2, 0, 25], n = V.norm([-0.25, -0.42, -0.87]);
  const u = V.norm(V.cross([1, 0, 0], n)), v = V.cross(n, u), hole = V.mad(V.mad(c, v, 1.95), u, -1.75), h0 = [...V.mad(hole, n, 1.2), 0.62], h1 = [...V.mad(hole, n, -4), 0.62];
  const drum = (x, y, z) => { const q = [x - c[0], y - c[1], z - c[2]], d = V.dot(q, n), r = Math.sqrt(Math.max(V.dot(q, q) - d * d, 0)); return d + 1.25 * Math.max(0, 1 - r / 4.7); };
  return {
    outAt: 6.6, name: '外耳道', en: 'External auditory canal', where: '耳のあな', kind: 1, ups: { stand: [0, 1, 0], lie: [1, 0, 0], left: [0, 0, 1] }, h: 0.2, min: [-10, -10, -10], max: [10.4, 10, 31], ao: 1, drum: [[...c, 0], [...n, 0]], hole, n,
    f(x, y, z) {
      let e = -(z + 1.6 + 0.05 * (x * x + y * y)) * 0.78; e = S.smin(e, S.ell(x, y, z, 7.6, -0.5, -4.6, 2.8, 4.6, 3.2), 1.6);
      let f = S.smax(S.tube(x, y * 0.9, z, T, 3), e, 3); f += 0.08 * nz1(x, y, z, 0.32) + 0.02 * nz1(x, y, z + 40, 1.1);
      f = S.smin(f, drum(x, y, z), 0.5); return S.smax(f, -S.cone(x, y, z, h0, h1), 0.06);
    },
    m(x, y, z) { const d = drum(x, y, z); return [1 - 0.75 * sstep(12, 21, z), sstep(0.55, 0.12, d) * (z > 18 ? 1 : 0), 0]; },
    path: [[0, 0, -9], [0, 0.2, 0], [0.8, 1.3, 7], [0.3, 1.5, 14], [-0.2, 0.4, 20], V.mad(hole, n, 1.5)], start: [0, 0.3, -5.6], face: [0, 0, 1],
    photo: 'ear', look: { a0: [0.46, 0.17, 0.12], a1: [0.70, 0.40, 0.31], a2: [0.66, 0.44, 0.32], skin: [0.62, 0.385, 0.27], b: [0.10, 0.16, 0.22, 0.10], f: [0.05, 0.33, 1.9, 0.62], vs: [0.35, 0.55, 0.11, 0], wet: [0.44, 0.35, 0.22, 0.2] },
    out: { p: [0, 0, -1.5], a: [0, 0, 1], c: [2.5, 2.35, 2.15], l: 7 }, amb: [0.030, 0.016, 0.012], fog: [0.9, 0.7, 0.6, 0.004], bre: [0.02, 0.03], air: true,
    strands: [{ type: 0, dens: 0.8, len: [1.2, 3.4], r: 0.022, bend: 0.45, c0: [0.05, 0.03, 0.02], c1: [0.16, 0.09, 0.05], tilt: [0, 0, -1.1], ok: (x, y, z) => z > -3.5 && z < 10 && Math.hypot(x, y) < 7 }],
    dirt: { n: 5, col: [0.62, 0.34, 0.10], size: [0.7, 1.5], ok: (x, y, z) => z > 3 && z < 19, name: '耳あか' },
    loot: ['bead', 'sesame'], lootOk: (x, y, z) => z > 8 && z < 22 && y < 1,
    exits: [{ to: 'midear', at: hole, r: 1.0, in: 'drum', label: '鼓膜のチューブ', hint: '鼓膜にはめた 換気チューブ（穴 1.2mm）を 通れる' }],
    finds: [{ p: [0, 2, 3], r: 4, name: '耳毛と 耳垢腺', txt: '外がわ3分の1だけに毛と脂の腺がある。耳あかは皮ふといっしょに 少しずつ外へ運ばれる。' }, { p: V.mad(c, n, 1.2), r: 3.6, name: '鼓膜', txt: '直径 約9mm・厚さ 約0.1mm。すけて見える白い棒は「つち骨」の柄。' }],
    rage: 'swab', idle: 10,
  };
})();

// 2. 中耳（鼓室） ───────────────
Z.midear = (() => {
  const E = [[4.5, -1.6, 3.4, 2.6], [9, -4, 4.6, 1.7], [13, -6.5, 6, 0.95], [18, -9.5, 8, 1.3], [25, -13.5, 10.5, 2.3]];
  const bone = (x, y, z) => {
    let d = S.sph(x, y, z, 0.9, 8.0, 2.4, 1.25); d = S.smin(d, S.cone(x, y, z, [0.9, 8, 2.4, 0.95], [0.8, 5.2, 1.3, 0.48]), 0.7); d = S.smin(d, S.cone(x, y, z, [0.8, 5.2, 1.3, 0.48], [0.3, 0.4, 0.35, 0.28]), 0.3); // つち骨
    let i = S.ell(x, y, z, -1.0, 8.1, 2.9, 1.5, 1.15, 0.95); i = S.smin(i, S.cone(x, y, z, [-1.8, 8, 3, 0.75], [-3.6, 7.7, 3.1, 0.35]), 0.5); i = S.smin(i, S.cone(x, y, z, [-1.3, 7.6, 3, 0.6], [-1.6, 3.6, 3.2, 0.3]), 0.5); i = S.smin(i, S.cone(x, y, z, [-1.6, 3.6, 3.2, 0.3], [-1.55, 3.2, 3.9, 0.32]), 0.2); // きぬた骨
    let s = S.sph(x, y, z, -1.55, 3.15, 4.35, 0.36); for (const k of [-1, 1]) { s = S.smin(s, S.cone(x, y, z, [-1.55, 3.15, 4.4, 0.17], [-1.55 + k * 1.15, 3.1, 5.4, 0.15]), 0.15); s = S.smin(s, S.cone(x, y, z, [-1.55 + k * 1.15, 3.1, 5.4, 0.15], [-1.55 + k * 1.2, 3.1, 6.5, 0.17]), 0.15); } // あぶみ骨
    return Math.min(d, i, s);
  };
  const str = (x, y, z) => Math.min(S.cone(x, y, z, [0.75, 4.7, 1.3, 0.2], [0.9, 4.4, 7, 0.26]), S.cone(x, y, z, [-6.4, 4.2, 1.2, 0.17], [0.2, 5.9, 1.9, 0.17]), S.cone(x, y, z, [0.2, 5.9, 1.9, 0.17], [6, 5, 1.3, 0.17]), S.cone(x, y, z, [-1.6, 3.1, 4.4, 0.12], [-5.6, 3.3, 5, 0.2]));
  const cav = (x, y, z) => {
    let f = -S.ell(x, y, z, 0, 0, 3.2, 6.8, 7.4, 4.0); f = S.smax(f, -S.ell(x, y, z, -0.6, 7.6, 3, 5, 4, 3.3), 2); f = S.smax(f, -S.sph(x, y, z, -6.2, 7.2, 4.4, 2.5), 1.4); f = Math.min(f, z + 0.1 + 0.25 * Math.cos(Math.hypot(x, y) * 0.6));
    f = S.smin(f, S.ell(x, y, z, 0.3, -1.2, 8.0, 4.0, 3.5, 2.9), 1.2); f = S.smax(f, -S.sph(x, y, z, -4.3, -3.4, 6.6, 1.2), 0.5); f = S.smax(f, S.tube(x, y, z, E, 1.5), 1.6);
    f += 0.08 * nz1(x, y, z, 0.4) + (y > 5 ? 0.12 * sstep(5, 9, y) * nz1(x, y, z, 1.0) : 0); return f;
  };
  return {
    name: '中耳', en: 'Tympanic cavity', where: '鼓膜のうら', kind: 2, ups: { stand: [0, 1, 0], lie: [1, 0, 0], left: [0, 0, 1] }, h: 0.2, min: [-10, -17, -2], max: [27, 13, 13.6], ao: 0.7,
    f: (x, y, z) => S.smin(S.smin(cav(x, y, z), bone(x, y, z), 0.22), str(x, y, z), 0.2),
    m(x, y, z) { const b = bone(x, y, z), s = str(x, y, z); return [0, z < 0.7 && Math.hypot(x, y) < 5 ? -0.25 : 0, b < 0.12 ? 1 : s < 0.1 ? 0.75 : 0.22]; },
    path: [[1.6, -2, 0.6], [2, -1.4, 3], [4.6, -1.6, 3.4], [9, -4, 4.6], [13, -6.5, 6], [18, -9.5, 8], [25, -13.5, 10.5]], start: [1.6, -2, 1.6], face: [0.1, 0.35, 1],
    photo: 'midear', look: { a0: [0.55, 0.20, 0.15], a1: [0.76, 0.46, 0.37], a2: [0.72, 0.50, 0.38], skin: [0.6, 0.36, 0.25], b: [0.12, 0.12, 0.10, 0.03], f: [0.09, 0.42, 2.2, 0.7], vs: [1.0, 0.9, 0.12, 0], wet: [0.27, 1.0, 0.13, 0.3] },
    amb: [0.045, 0.022, 0.016], fog: [0.8, 0.5, 0.4, 0.006], bre: [0.01, 0.04], air: true, strands: [],
    gate: { p: [13, -6.5, 6], w: 3.4, amp: -0.85, label: '耳管', msg: '耳管は とじている。宿主が「ごくん」と のみこむと ひらく' },
    dirt: { n: 3, col: [0.70, 0.52, 0.22], size: [0.6, 1.1], ok: (x, y, z) => x < 7 && y < 2 && z > 1.5, name: 'ねばる液' },
    loot: ['bead'], lootOk: (x, y, z) => x < 5 && y < -3,
    exits: [{ to: 'cochlea', at: [-1.55, 1.9, 5.9], r: 1.2, in: 'top', label: '内耳へ（小さくなる）' }, { to: 'throat', at: [24.4, -13.2, 10.2], r: 1.8, in: 'eust', label: '耳管 → のど', hint: '' }, { to: 'ear', at: [1.6, -2, 0.1], r: 0.7, in: 'drum', label: '外耳道へ もどる', back: 1 }],
    finds: [{ p: [-1.5, 3.2, 4.6], r: 2.6, name: 'あぶみ骨', txt: '約3mm。体でいちばん小さい骨。音のふるえを、おくの内耳へ伝える。' }, { p: [0.4, 7.6, 2.8], r: 2.8, name: 'つち骨と きぬた骨', txt: '鼓膜のふるえを てこのように大きくして、あぶみ骨へわたす。' }, { p: [12, -5.8, 5.6], r: 2.6, name: '耳管', txt: '長さ 約3.5cm。ふだんは とじていて、のみこむと開き、耳の気圧を合わせる。' }],
    rage: 'pop', idle: 12,
  };
})();

// 3. 鼻腔 ───────────────
Z.nose = (() => {
  const VS = [[0, -6, 0, 5.2], [0, 1, 0.6, 4.7], [0.5, 8, 4, 4.3], [1.4, 12, 11, 3.9], [1.8, 13, 17, 4.2]], VL = [[-14, -6, 0, 5.2], [-14, 1, 0.6, 4.7], [-14.5, 9, 4, 4.0]];
  const turb = (x, y, z) => { const w = 0.45 * nz1(x, y, z, 0.09); let a = S.cone(x + w, y * 0.86 + w, z, [7.4, 8.6, 18, 2.6], [7.2, 8.0, 63, 3.2]); a = S.smin(a, S.cone(x, y, z, [10.4, 14.5, 18, 1.8], [10.4, 14, 63, 2]), 3); let b = S.cone(x - w * 0.7, y, z + w, [6.3, 21.5, 28, 1.8], [5.9, 19.8, 62, 2.2]); b = S.smin(b, S.cone(x, y, z, [7.4, 26, 28, 1.4], [7.4, 25, 62, 1.6]), 2.5); const c = S.cone(x, y, z, [4.3, 32, 42, 1.2], [4.1, 30, 60, 1.4]); return Math.min(a, b, c); };
  return {
    name: '鼻腔', en: 'Nasal cavity', where: '鼻のあな', kind: 3, h: 0.55, min: [-26, -17, -14], max: [13, 44, 80], ao: 1.4,
    f(x, y, z) {
      const hx = 7.4 - 0.13 * Math.max(0, y - 13), sep = 0.7 * nz1(3, y, z, 0.045) + 0.5; let f = -S.box(x - sep, y, z, 3.1, 21.5, 43, hx, 18.5, 30, 4.5); f = S.smin(f, turb(x, y, z), 1.2);
      f = S.smax(f, S.tube(x * 1.12, y, z * 0.86, VS, 3), 3); f = S.smax(f, S.tube(x * 1.12 + 1.6, y, z * 0.86, VL, 3), 1); f = S.smax(f, S.tube(x, y, z, [[2.5, 14, 66, 7.5], [2.5, 12, 84, 8]]), 3);
      let e = -(y + 2.2 - 0.010 * (x + 7) * (x + 7) + 0.02 * z * z * (z < 0 ? 0.5 : 0)) * 0.92; e = S.smin(e, S.ell(x, y, z, -7, -13, 17, 22, 10, 8.5), 3); f = S.smax(f, e, 2.6);
      return f + 0.12 * nz1(x, y, z, 0.16) + 0.04 * nz1(x, y, z, 0.55);
    },
    m(x, y, z) { const s = z < 16 ? sstep(9.5, 4.5, y) : 0; return [s, 0, x < 0.4 && y > 10 && z < 30 && z > 10 ? 0.22 : 0]; },
    path: [[0, -13, -3], [0, -4, 0], [0.2, 3, 1.6], [0.8, 9.5, 6], [1.2, 13, 14], [0.4, 13.5, 24], [0.2, 14, 44], [1.6, 14, 64], [2.5, 12, 79]], start: [0, -9.5, -1.6], face: [0, 1, 0.1], fly: 1.7,
    photo: 'nose', look: { a0: [0.42, 0.095, 0.080], a1: [0.70, 0.29, 0.235], a2: [0.60, 0.22, 0.24], skin: [0.62, 0.385, 0.27], b: [0.16, 0.20, 0.14, 0.05], f: [0.045, 0.20, 1.3, 0.42], vs: [0.85, 0.75, 0.062, 0], wet: [0.26, 1.15, 0.12, 0.3] },
    out: { p: [0, -2, 0], a: [0, 1, 0], c: [2.5, 2.4, 2.25], l: 7 }, muc: [0, 0, 1, 0.75], mucV: 0.10, amb: [0.040, 0.014, 0.011], fog: [0.9, 0.7, 0.6, 0.006], bre: [0.05, 0.05], air: true, wind: 5,
    strands: [{ type: 0, dens: 0.42, len: [3.5, 8], r: 0.045, bend: 0.38, c0: [0.012, 0.009, 0.008], c1: [0.05, 0.03, 0.02], tilt: [0, -1.0, 0], ok: (x, y, z) => x > -7 && y > -1.6 && y < 7.5 && z < 12 }, { type: 0, dens: 0.30, len: [3, 6], r: 0.045, bend: 0.4, c0: [0.012, 0.009, 0.008], c1: [0.05, 0.03, 0.02], tilt: [0, -1.0, 0], ok: (x, y, z) => x < -8 && y > -1.6 && y < 5 && z < 10 }],
    dirt: { n: 5, col: [0.42, 0.44, 0.14], size: [0.9, 2.0], ok: (x, y, z) => x > -5 && y > 3 && z < 40, name: '鼻くそ' },
    loot: ['bead', 'rice1', 'button'], lootOk: (x, y, z) => x > -5 && z > 18 && z < 60 && y < 12,
    exits: [{ to: 'throat', at: [2.5, 12, 78], r: 6, in: 'nose', label: 'のどへ' }, { to: 'eye', at: [8.2, 4.4, 24], r: 1.9, in: 'top', label: '涙の道 → 目' }],
    finds: [{ p: [0, 3, 2], r: 5, name: '鼻毛', txt: '大きなほこりを つかまえる網。息といっしょに ゆれている。' }, { p: [-3, 14, 15], r: 5, name: 'キーゼルバッハ部位', txt: '細い血管があつまる所。鼻血の 約9割は ここから出る。' }, { p: [3, 9, 32], r: 6, name: '下鼻甲介', txt: 'すった空気を 温めて しめらせるひだ。粘液は 毎分 約6mm で のどへ流れる。' }],
    rage: 'sneeze', idle: 14,
  };
})();

// 4. 口腔 ───────────────
const ARCH = (A, C, y, r, up = 0) => { const o = []; for (let i = 0; i <= 14; i++) { const t = (i / 14 * 2 - 1) * 1.42, z = 8 + C * (1 - Math.cos(t)); o.push([A * Math.sin(t), y + up * (z - 8) / 36, z, r]); } return o; }; // 歯ならびの曲線
Z.mouth = (() => {
  const U = ARCH(25, 44, 13.5, 4.2), L = ARCH(23.4, 42, -15, 4.0, 5.5);
  const roof = (x, z) => { const e = z < 52 ? Math.hypot(x / 25, (z - 52) / 44) : Math.abs(x) / 25; let r = e < 1 ? 12 + 7 * (1 - e * e) : 16; r = lerp(r, 5.5 - 0.018 * x * x, sstep(50, 66, z)); if (z < 34 && z > 10 && e < 0.85) r -= 0.55 * Math.max(0, Math.sin(z * 1.25 + Math.abs(x) * 0.42)) * sstep(34, 24, z) * sstep(0.5, 2, Math.abs(x)); return r; };
  const tongue = (x, y, z) => S.ell(x, y + (1.3 * Math.exp(-x * x / 5) + 0.25 * nz1(x, 0, z, 0.10)), z, 0, -15, 43, 18.4, 13.6, 34);
  return {
    name: '口腔', en: 'Oral cavity', where: '口', kind: 4, h: 0.72, min: [-34, -27, -15], max: [34, 23, 89], ao: 2,
    f(x, y, z) {
      let f = -S.ell(x, y, z, 0, 0, 40, 31, 25, 39); f = S.smin(f, roof(x, z) - y, 3); f = S.smin(f, y + 19.5, 3); f = S.smin(f, S.tube(x, y, z, U, 0.5) * -1, 1.6); f = S.smin(f, S.tube(x, y, z, L, 0.5) * -1, 1.6); f = S.smin(f, tongue(x, y, z), 1);
      f = S.smax(f, S.tube(x * 0.94, y, z, [[0, -1, 60, 12], [0, -3, 92, 12.5]]), 4);
      const ax = Math.abs(x); f = S.smin(f, S.cone(ax, y, z, [10, 9, 61, 2.6], [16, -9, 60, 2.8]), 2); f = S.smin(f, S.ell(ax, y, z, 15.5, -3, 70, 4.2, 7.5, 5), 1.5); f = S.smin(f, Math.min(S.cone(x, y, z, [0, 7, 65, 3.6], [0, -1, 67, 2.6]), S.cone(x, y, z, [0, -1, 67, 2.6], [0, -5.5, 67.4, 1.7])), 1.6);
      const el = (1 - Math.hypot(x / 22, (y + 1) / 11)) * 9; f = S.smax(f, Math.min(el, 12 - z), 2); const q = (Math.hypot(x / 25, (y + 1) / 15) - 1) * 14.5, up = y > -1 ? 4.2 : 5; f = S.smax(f, -(z + 4.6 - 0.006 * x * x), 2); f = S.smin(f, Math.hypot(q, (z + 1.8) * 0.85) - up, 1.4);
      return f + 0.10 * nz1(x, y, z, 0.2);
    },
    m(x, y, z, n) { const q = Math.hypot(x / 25, (y + 1) / 15), t = tongue(x, y, z); return [z < 1 ? sstep(1.16, 1.34, q) : 0, t < 0.7 ? sstep(-0.1, 0.45, n[1]) * sstep(74, 62, z) : 0, y > 8 && z < 52 && z > 5 ? 0.28 : 0]; },
    U, L, path: [[0, -1, -12], [0, -1, 0], [0, 2, 16], [0, 4.5, 34], [0, 3, 52], [5, -1, 66], [2, -3, 87]], start: [0, -1.5, -9.5], face: [0, 0, 1], fly: 1.9, jaw: [14, 80],
    photo: 'mouth', look: { a0: [0.44, 0.11, 0.095], a1: [0.70, 0.31, 0.26], a2: [0.72, 0.40, 0.33], skin: [0.62, 0.385, 0.27], b: [0.14, 0.17, 0.15, 0.10], f: [0.035, 0.17, 1.15, 0.36], vs: [0.6, 0.75, 0.048, 0], wet: [0.27, 1.2, 0.12, 0.3] },
    out: { p: [0, -1, -2], a: [0, 0, 1], c: [2.5, 2.4, 2.25], l: 14 }, muc: [0, 0, 1, 0.40], mucV: 0.06, amb: [0.042, 0.018, 0.014], fog: [0.9, 0.75, 0.68, 0.0045], bre: [0.05, 0.05], air: true, wind: 3, liq: { y: -15.2, d: 0.03, c: [0.78, 0.72, 0.66], w: 0.05, q: [0, 38, 40] },
    strands: [{ type: 2, dens: 3.2, len: [0.45, 0.95], r: 0.17, bend: 0.22, c0: [0.60, 0.22, 0.20], c1: [0.80, 0.60, 0.53], tilt: [0, 0, 0.5], ok: (x, y, z, n) => z > 10 && z < 62 && n[1] > 0.35 && tongue(x, y, z) < 0.6 }],
    dirt: { n: 7, col: [0.60, 0.54, 0.39], look: 'plaq', size: [0.8, 1.5], teeth: true, name: '歯垢' },
    loot: ['filling', 'sesame', 'bone'], lootOk: (x, y, z, n) => n[1] > 0.5 && z > 12 && z < 58 && y < -4,
    exits: [{ to: 'throat', at: [1, -3, 86], r: 9, in: 'mouth', label: 'のどへ' }],
    finds: [{ p: [0, -1, 9], r: 6, name: '前歯', txt: 'エナメル質は 体でいちばん かたい。それでも 酸には とける。' }, { p: [0, 0, 34], r: 5, name: '糸状乳頭', txt: '舌のざらざら。味は感じず、食べものを からめとる。' }, { p: [0, -2, 65], r: 6, name: '口蓋垂（のどちんこ）', txt: 'のみこむとき 上がって、食べものが 鼻へ行かないように ふたをする。' }],
    rage: 'gnash', idle: 14,
  };
})();

// 5. 咽頭・喉頭 ───────────────
Z.throat = (() => {
  const A = [[0, 60, 1, 10], [0, 48, 2, 11.5], [0, 30, 4, 11], [0, 12, 4, 13], [0, -8, 4, 12.5], [0, -24, 4, 10], [0, -32, 5, 7]];
  const epi = (x, y, z) => { const t = clamp((y + 17) / 21, 0, 1), w = 5 + 4.6 * Math.sin(t * 2.7), zc = -10.5 + 4.6 * t + 1.6 * t * t - 0.045 * x * x; const a = Math.max(Math.abs(z - zc) * 0.86 - 0.75, 0), b = Math.max(Math.abs(x) - w, 0), c = Math.max(y - 3.4 + 0.03 * x * x, -17 - y, 0); return Math.hypot(a, b, c) - 0.45; };
  const cord = (x, y, z) => { const g = 0.25 + 2.7 * sstep(-14, -3.5, z), ax = Math.abs(x); return Math.hypot(Math.max(g - ax, 0), Math.max(Math.abs(y + 35) - 0.35 - 0.22 * Math.max(ax - g, 0), 0), Math.max(z + 0.6, 0)) - 0.35; }; // 声帯は 気管の がわだけ（うしろの 食道の 入口には ない）
  return {
    name: 'のど', en: 'Pharynx / Larynx', where: '咽頭と喉頭', kind: 5, h: 0.62, min: [-17, -66, -34], max: [17, 73, 20], ao: 1.8,
    f(x, y, z) {
      const ax = Math.abs(x); let f = S.tube(x * 0.9, y, z, A, 3); f = S.smax(f, S.tube(x * 0.86, y, z, [[0, 13, -36, 11.5], [0, 11, -10, 11]]), 3); f = S.smax(f, S.tube(x, y, z, [[0, 50, -36, 8.5], [0, 50, -4, 9]]), 3);
      f = S.smin(f, S.tube(x * 0.8, y, z, [[0, 31, -36, 3.8], [0, 29, -16, 3.6], [0, 23, -8, 2.8]], 1) * -1, 2); f = S.smin(f, S.cone(x, y, z, [0, 24, -8, 2.7], [0, 13, -7, 1.7]), 1.5); // 軟口蓋と口蓋垂
      f = S.smin(f, S.ell(x, y, z, 0, -4, -20, 15, 11, 11.5), 3); // 舌の根もと
      f = S.smax(f, S.tube(x, y, z, [[0, -12, -4, 7.5], [0, -27, -7, 6.4], [0, -33, -8, 6], [0, -40, -9, 7], [0, -70, -10, 8]], 2), 2); f = S.smax(f, S.tube(x, y, z, [[0, -30, 6, 5], [0, -42, 10, 3.6], [0, -52, 11, 4], [0, -70, 11, 5]], 2), 1.2);
      f = S.smax(f, -S.ell(ax, y, z, 8.6, -25, 1, 3, 7, 4), 1.5); f = S.smin(f, S.cone(ax, y, z, [3.2, -23.8, 2.4, 1.9], [3.4, -33, 0.6, 3.2]), 1.6); f = S.smin(f, S.cone(ax, y, z, [0, -27.5, 2.0, 1.7], [3.2, -26.6, 2.2, 1.7]), 1.2); /* 披裂軟骨の 2つの 山と、その 間の 谷。うしろの かべに つながっている */ f = S.smin(f, epi(x, y, z), 0.9); f = S.smin(f, cord(x, y, z), 0.6);
      f = S.smax(f, -S.cone(ax, y, z, [9, 48, 1, 2.2], [12.4, 48.8, 0.8, 1.3]), 1); f = S.smin(f, S.cone(ax, y, z, [9.2, 52, 4, 2.0], [9, 45, 6, 1.8]), 2);
      return f + 0.12 * nz1(x, y, z, 0.18) + (z > 6 && y > -20 ? 0.15 * Math.max(0, nz1(x, y, z, 0.42)) * -1.6 : 0);
    },
    m(x, y, z) { const g = 0.25 + 2.7 * sstep(-14, -3.5, z), c = sstep(1.0, 0.1, cord(x, y, z)); return [0, 0, Math.max(c * lerp(0.95, 0.25, sstep(1.6, 4.4, Math.abs(x) - g)), 0.35 * sstep(1.2, 0.2, epi(x, y, z)))]; }, // 声帯が 白いのは ふちの ところ
    path: [[0, 52, -26], [0, 48, 1], [0, 30, 6], [0, 12, 4], [0, -8, 5], [0, -24, 5], [0, -40, 9.5], [0, -64, 11]], start: [0, 13, -27], face: [0, -0.1, 1],
    entry: { nose: { p: [0, 50, -26], d: [0, -0.1, 1] }, mouth: { p: [0, 13, -27], d: [0, -0.1, 1] }, eust: { p: [8.2, 48, 1], d: [-1, -0.2, 0.1] }, trachea: { p: [0, -46, -9], d: [0, 1, 0] }, esoph: { p: [0, -46, 10.4], d: [0, 1, 0] } },
    photo: 'throat', look: { a0: [0.42, 0.085, 0.070], a1: [0.70, 0.27, 0.215], a2: [0.72, 0.36, 0.28], skin: [0.6, 0.36, 0.25], b: [0.16, 0.19, 0.13, 0.12], f: [0.036, 0.17, 1.1, 0.22], vs: [1.0, 0.8, 0.045, 0], wet: [0.25, 1.25, 0.11, 0.3] },
    muc: [0, -1, 0, 0.65], mucV: 0.10, amb: [0.036, 0.012, 0.009], fog: [0.9, 0.6, 0.5, 0.0045], bre: [0.06, 0.06], air: true, wind: 5, strands: [],
    gate: { p: [0, -43, 10], w: 6, amp: -3.4, label: '食道の入口', msg: '食道の入口は しまっている。「ごくん」の しゅんかんだけ ひらく', swallow: 1 },
    dirt: { n: 5, col: [0.66, 0.58, 0.28], size: [0.9, 1.7], ok: (x, y, z) => y > -26 && y < 44 && z > -14, name: 'たん' },
    loot: ['fishbone', 'pill'], lootOk: (x, y, z) => y > -26 && y < 14 && z > -16,
    exits: [{ to: 'esoph', at: [0, -56, 11], r: 4.2, in: 'top', label: '食道 → 胃' }, { to: 'trachea', at: [0, -56, -9.6], r: 7, in: 'top', label: '気管 → 肺' }, { to: 'nose', at: [0, 50, -32], r: 6, in: 'back', label: '鼻へ', back: 1 }, { to: 'mouth', at: [0, 13, -33], r: 8, in: 'back', label: '口へ', back: 1 }],
    finds: [{ p: [0, -3, -4], r: 7, name: '喉頭蓋', txt: 'のみこむとき たおれて、気管にふたをする。まちがうと むせる。' }, { p: [0, -31, -8], r: 5, name: '声帯', txt: '話すとき 1秒に100〜200回も ふるえて 声になる。' }, { p: [8, 48, 1], r: 5, name: '耳管の出口', txt: '中耳と つながる小さな穴。かぜのとき ここから中耳炎になることがある。' }],
    rage: 'gag', idle: 14,
  };
})();

// 6. 気管・気管支 ───────────────
Z.trachea = (() => {
  const G = [[[0, 8, 0, 8.6], [0, -40, 0, 8.6], [0, -78, 0, 8.8]], [[0, -76, 0, 7.5], [12, -98, 0, 6.6], [22, -118, 1, 6]], [[0, -76, 0, 7.5], [-17, -94, 0, 5.8], [-34, -110, 2, 5.2]], [[22, -118, 1, 5], [35, -130, 5, 3.8], [47, -139, 8, 2.6]], [[22, -118, 1, 5.2], [26, -138, -3, 4], [25, -156, -7, 2.8]], [[-34, -110, 2, 4.6], [-47, -116, 6, 3.4], [-59, -119, 9, 2.4]], [[-34, -110, 2, 4.8], [-39, -130, -3, 3.6], [-41, -148, -6, 2.6]], [[26, -138, -3, 3], [36, -148, -8, 2.2], [44, -157, -10, 1.7]], [[-39, -130, -3, 2.8], [-50, -139, -8, 2.1], [-58, -147, -10, 1.7]]];
  const ring = (x, y, z) => { if (y > -78) return y < 7 ? Math.exp(-(((((y % 4.7) + 4.7) % 4.7) - 2.35) ** 2) / 1.7) * sstep(5.2, 2.2, z) : 0; const s = Math.hypot(x, y + 76, z) + 1.2 * nz1(x, y, z, 0.2); return Math.exp(-((((s % 4.1) - 2.05) ** 2)) / 1.3) * 0.75 * sstep(-0.35, 0.1, nz1(x, y, z, 0.13)); };
  return {
    name: '気管', en: 'Trachea / Bronchi', where: '気管と気管支', kind: 6, h: 0.8, min: [-64, -164, -15], max: [52, 9, 15.4], ao: 1.6,
    f(x, y, z) { let f = -1e9; for (const g of G) { const d = S.tube(x, y, z, g, 2); f = f < -1e8 ? d : S.smax(f, d, 1.6); } if (y > -80) f = S.smin(f, 6.2 + 0.12 * nz1(x, y, z, 0.1) - z, 3); return f - 0.62 * ring(x, y, z) + 0.06 * nz1(x, y, z, 0.2); },
    m: (x, y, z) => [0, 0, 0.62 * ring(x, y, z)],
    path: [[0, 6, 0], [0, -40, -0.5], [0, -74, -0.5], [12, -98, 0], [22, -118, 1], [26, -138, -3], [25, -154, -7]], start: [0, 0, 0], face: [0, -1, 0.02],
    photo: 'trachea', look: { a0: [0.50, 0.135, 0.105], a1: [0.76, 0.37, 0.29], a2: [0.76, 0.46, 0.36], skin: [0.6, 0.36, 0.25], b: [0.10, 0.12, 0.10, 0.03], f: [0.05, 0.26, 1.5, 0.5], vs: [0.85, 1.15, 0.062, 0], wet: [0.24, 1.2, 0.10, 0.25] },
    muc: [0, 1, 0, 0.85], mucV: 0.13, amb: [0.036, 0.014, 0.010], fog: [0.9, 0.62, 0.52, 0.0045], bre: [0.10, 0.06], air: true, wind: 7, strands: [], esc: 1.2,
    dirt: { n: 7, col: [0.62, 0.62, 0.36], size: [0.9, 1.9], ok: (x, y, z) => y < -8, name: 'たん' },
    loot: ['peanut', 'bead', 'bb'], lootOk: (x, y, z) => y < -92,
    exits: [{ to: 'alveoli', at: [25, -153, -6.6], r: 3, in: 'top', label: '肺胞へ（小さくなる）' }, { to: 'throat', at: [0, 5, 0], r: 6, in: 'trachea', label: 'のどへ もどる', back: 1 }],
    finds: [{ p: [0, -20, -6], r: 6, name: '気管軟骨', txt: 'C の形の軟骨が 16〜20個。空気の道が つぶれないように ささえる。' }, { p: [0, -80, 0], r: 6, name: '気管分岐部', txt: 'せきを起こすセンサーが いちばん多い所。さわると 大変なことに。' }, { p: [26, -138, -3], r: 7, name: '右の気管支', txt: '左より太くて まっすぐ。まちがって入った物は 右に落ちやすい。' }],
    rage: 'cough', idle: 14,
  };
})();

// 7. 食道 ───────────────
Z.esoph = (() => {
  const T = [[0, 4, 0, 5], [0, -6, 0, 6.5], [1, -40, 1, 7.4], [-1, -80, -1, 7.6], [0, -124, 1, 7.2], [2, -140, 1, 4], [3, -150, 1, 5.5], [4, -160, 1, 8]], P = new Path(T, 5), o = {};
  return {
    name: '食道', en: 'Esophagus', where: '食道', kind: 7, h: 0.5, min: [-11, -160, -11], max: [13, 6, 11], ao: 1.4,
    f(x, y, z) { P.near(x, y, z, o); const th = Math.atan2(z - o.cz, x - o.cx) + 0.25 * nz1(0, y, 3, 0.05), k = 0.5 + 0.5 * Math.cos(th * 6 + 0.9 * nz1(1, y, 7, 0.045)), k2 = 0.5 + 0.5 * Math.cos(th * 11 + 2); return o.r - o.d - (0.6 * k * k + 0.10 * k2) * clamp(o.r / 7, 0.3, 1) + 0.08 * nz1(x, y, z, 0.17) - 0.9 * Math.exp(-(((y + 44) / 6) ** 2)) * sstep(0, -6, x); },
    m(x, y, z) { const e = y + 141 + 2.6 * Math.sin(Math.atan2(z, x) * 5) + 2 * nz1(x, y, z, 0.2); return [0, sstep(1.2, -1.2, e), sstep(-1.2, 1.2, e) * 0.16]; },
    path: [[0, 4, 0], [0, -6, 0], [1, -40, 1], [-1, -80, -1], [0, -124, 1], [2, -140, 1], [3, -150, 1], [4, -158, 1]], start: [0, -2, 0], face: [0, -1, 0.02],
    photo: 'esoph', look: { a0: [0.56, 0.22, 0.175], a1: [0.76, 0.42, 0.345], a2: [0.76, 0.47, 0.38], skin: [0.6, 0.36, 0.25], b: [0.10, 0.12, 0.08, 0.02], f: [0.045, 0.21, 1.3, 0.5], vs: [0.75, 0.9, 0.05, 0], wet: [0.22, 1.4, 0.10, 0.25] },
    muc: [0, -1, 0, 0.35], mucV: 0.10, amb: [0.040, 0.018, 0.013], fog: [0.9, 0.7, 0.6, 0.005], bre: [0.08, 0.10], air: true, strands: [], sink: 1.5,
    gate: { p: [2, -140, 1], w: 7, amp: -3.4, label: '噴門', msg: '噴門（胃の入口）が しまっている。「ごくん」と のみこむ 波を まとう', swallow: 1 },
    dirt: { n: 5, col: [0.70, 0.60, 0.40], size: [0.9, 1.6], ok: (x, y, z) => y < -8 && y > -130, name: '食べかす' },
    loot: ['pill', 'battery'], lootOk: (x, y, z) => y < -20 && y > -125,
    exits: [{ to: 'stomach', at: [4, -156, 1], r: 6, in: 'top', label: '胃へ' }, { to: 'throat', at: [0, 3, 0], r: 4, in: 'esoph', label: 'のどへ もどる', back: 1 }],
    finds: [{ p: [0, -44, 1], r: 8, name: '大動脈の おしこみ', txt: '太い血管が すぐ外を通る せまい所。脈に合わせて 壁が動く。' }, { p: [2, -138, 1], r: 6, name: '境目の Z ライン', txt: '白っぽい食道と 赤い胃の粘膜が ギザギザに さかいを作る。' }],
    rage: 'reflux', idle: 12,
  };
})();

// 8. 胃 ───────────────
Z.stomach = (() => {
  const B = [[20, 24, 0, 25], [19, 2, 0, 27], [20, -28, 0, 25], [10, -56, 3, 20.5], [-12, -72, 5, 16], [-36, -67, 5, 11.5], [-50, -60, 5, 5.5], [-60, -56, 5, 3.6], [-78, -51, 5, 8]], C = [[-6, 46, 0, 5], [0, 32, 0, 5.4], [8, 20, 0, 9]], P = new Path(B, 5), o = {};
  return {
    name: '胃', en: 'Stomach', where: '胃の中', kind: 8, big: 2, h: 1.12, min: [-80, -94, -30], max: [49, 52, 31], ao: 4,
    f(x, y, z) {
      P.near(x, y, z, o); const ny = y - o.cy, nx = x - o.cx, th = Math.atan2(z - o.cz, Math.hypot(nx, ny) * Math.sign(nx + 0.001 + (o.i > 18 ? -ny : 0))), k = nz1(x, y, z, 0.03), rg = 0.5 + 0.5 * Math.cos(th * o.r / 9.5 * TAU * 0.92 + k * 5 + o.s * 0.012);
      const am = 2.3 * sstep(8, 18, o.r) * sstep(30, 6, y) * sstep(-66, -44, y) * sstep(2.5, 1.0, Math.abs(th)) * (0.7 + 0.3 * sstep(-0.3, 0.3, nz1(x, y, z + 50, 0.05))); // 大弯の ひだ
      let f = o.r - o.d; f = S.smax(f, -S.ell(x, y, z, 22, 27, 0, 25, 21, 23), 8); f = S.smax(f, S.tube(x, y, z, C, 3), 4); return (f - am * Math.pow(rg, 1.6)) * 0.86 + 0.12 * nz1(x, y, z, 0.11) + 0.5 * k;
    },
    m: (x, y, z) => [0, 0, y > 33 ? 0.1 : 0],
    ups: { stand: [0, 1, 0], lie: [0, 0, 1], left: [-1, 0, 0] }, path: [[-6, 46, 0], [2, 30, 0], [12, 12, 0], [19, -10, 0], [20, -28, 0], [10, -56, 3], [-12, -72, 5], [-36, -67, 5], [-50, -60, 5], [-60, -56, 5], [-74, -52, 5]], start: [1, 31, 0], face: [0.5, -0.85, 0.1],
    photo: 'stomach', look: { a0: [0.47, 0.115, 0.070], a1: [0.73, 0.31, 0.215], a2: [0.75, 0.39, 0.27], skin: [0.6, 0.36, 0.25], b: [0.13, 0.18, 0.13, 0.16], f: [0.017, 0.085, 0.75, 0.10], vs: [0.45, 0.7, 0.026, 0], wet: [0.24, 1.35, 0.11, 0.3] },
    muc: [0, -1, 0, 0.70], mucV: 0.05, amb: [0.036, 0.013, 0.007], fog: [0.95, 0.66, 0.48, 0.0035], bre: [0.25, 0.12], air: true, strands: [], lamp: 2.2, liq: { y: -53, d: 0.040, c: [0.84, 0.78, 0.48], w: 0.35, q: [-14, 2, 72], acid: 1 },
    gate: { p: [-58, -56.8, 5], w: 8, amp: -3.4, label: '幽門', msg: '幽門（胃の出口）が しまっている。胃が 波うつと 少しだけ ひらく' },
    dirt: { n: 5, col: [0.60, 0.50, 0.26], size: [1.2, 2.4], ok: (x, y, z) => y < 5 && y > -50, name: 'こびりついた食べかす' },
    loot: ['coin', 'button', 'filling', 'battery', 'ring'], lootOk: (x, y, z, n) => y < -30 && n[1] > 0.2 && x > -44,
    exits: [{ to: 'gut', at: [-70, -53, 5], r: 6, in: 'top', label: '小腸へ' }, { to: 'esoph', at: [-4, 42, 0], r: 5, in: 'back', label: '食道へ もどる', back: 1 }],
    finds: [{ p: [28, -6, 8], r: 24, name: '胃のひだ', txt: '食べると のびて、からっぽのときの 何倍もの 1.5リットルほどに ふくらむ。' }, { p: [6, -50, 3], r: 13, name: '胃液の池', txt: 'pH1〜2 の強い酸。粘液の膜が 胃じしんを 守っている。' }, { p: [-48, -61, 5], r: 7, name: '幽門', txt: 'どろどろになった分だけ 少しずつ 小腸へ送る 出口の輪。' }],
    rage: 'vomit', idle: 16,
  };
})();

// 9. 十二指腸〜小腸 ───────────────
Z.gut = (() => {
  const T = [[0, 0, -8, 9], [0, 0, 6, 12], [5, -5, 34, 12.5], [-5, -11, 66, 12.5], [7, -6, 100, 12.5], [0, -15, 134, 12.5], [-9, -12, 170, 12.5], [-9, -10, 184, 12]], P = new Path(T, 6), o = {}, r = rng(5), F = [...Array(30)].map(() => [r() * TAU, 1.2 + r() * 1.5, 1.5 + r() * 0.8, (r() * 2 - 1) * 0.5]);
  return {
    name: '小腸', en: 'Small intestine', where: '十二指腸から小腸', kind: 9, ups: { stand: [0, 1, 0] }, h: 0.62, min: [-24, -30, -8], max: [22, 14, 182], ao: 1.8, T,
    f(x, y, z) {
      P.near(x, y, z, o); const h = o.r - o.d, th = Math.atan2(y - o.cy, x - o.cx), i = Math.round((o.s - 14) / 7.6); let f = h + 0.10 * nz1(x, y, z, 0.13); const low = 1 - 0.5 * sstep(1.1, 0.5, Math.abs(th + Math.PI / 2));
      for (let k = i - 1; k <= i + 1; k++) { if (k < 0 || k > 22) continue; const g = F[k]; let da = Math.abs(((th - g[0]) % TAU + TAU * 1.5) % TAU - Math.PI); const hh = g[2] * low * sstep(g[1] + 0.9, g[1], da); if (hh < 0.05) continue; const ds = o.s - 14 - k * 7.6 - g[3] - 1.1 * Math.sin(th * 1.3 + k) - 0.35 * h * 0.3; f = S.smin(f, Math.hypot(ds, Math.max(h - hh, 0)) - 0.98, 1.3); }
      return S.smin(f, S.ell(x, y, z, 14.5, -4.5, 30, 5, 3, 4), 1.4);
    },
    m: (x, y, z) => [0, 0, 0],
    path: [[0, 0, -6], [0, 0, 6], [5, -5, 34], [-5, -11, 66], [7, -6, 100], [0, -15, 134], [-9, -12, 170], [-9, -10, 180]], start: [0, 0, -1], face: [0, 0, 1],
    photo: 'gut', look: { a0: [0.50, 0.155, 0.085], a1: [0.74, 0.36, 0.215], a2: [0.74, 0.42, 0.22], skin: [0.6, 0.36, 0.25], b: [0.14, 0.18, 0.22, 0.16], f: [0.045, 0.22, 1.2, 0.55], vs: [0.4, 0.7, 0.05, 0], wet: [0.34, 0.9, 0.16, 0.3] },
    muc: [0, 0, 1, 0.45], mucV: 0.10, amb: [0.040, 0.016, 0.009], fog: [0.95, 0.72, 0.36, 0.011], bre: [0.12, 0.08], air: true, thin: 0.5, drift: 1.6,
    strands: [{ type: 1, dens: 10, len: [0.6, 1.05], r: 0.115, bend: 0.16, c0: [0.60, 0.22, 0.15], c1: [0.86, 0.52, 0.38], tilt: [0, 0, 0], ok: () => true }],
    dirt: { n: 6, col: [0.52, 0.42, 0.14], size: [1, 1.9], ok: (x, y, z) => z > 8 && z < 170, name: '食べかす' },
    loot: ['corn1', 'bead', 'bb', 'pill'], lootOk: (x, y, z) => z > 20,
    exits: [{ to: 'colon', at: [-9, -11, 176], r: 9, in: 'top', label: '大腸へ' }, { to: 'capillary', at: [11, -10, 84], r: 1.9, in: 'gut', label: '絨毛の血管へ（小さくなる）' }, { to: 'stomach', at: [0, 0, -7], r: 4, in: 'back', label: '胃へ もどる', back: 1 }],
    finds: [{ p: [10, -3, 30], r: 7, name: '十二指腸乳頭', txt: '胆汁と すい液が 出てくる 小さな出口。便の色は 胆汁の色。' }, { p: [2, -8, 52], r: 8, name: '絨毛の森', txt: '長さ 0.5〜1mm。君の身長の半分もある。ここから 栄養を すいとる。' }, { p: [4, -8, 108], r: 9, name: '輪状ひだ', txt: 'ひだと絨毛で 栄養を すいとる面積を 広げる。小腸の 長さは 約4〜6m。' }],
    rage: 'flush', idle: 14,
  };
})();
const ZORDER = ['ear', 'midear', 'nose', 'mouth', 'throat', 'trachea', 'esoph', 'stomach', 'gut'];

// 表面の写真（Nano Banana 3 で 作った絵）。場所に入る前に 1枚だけ 読みこむ。ないとき・読めないときは 計算の絵のまま
const Photo = {
  on: !/[?&]photo=0/.test(location.search), cache: new Map(),
  key(z) { const k = z.photo || z.ph; return k && typeof PHOTOS !== 'undefined' && PHOTOS[k] ? k : null; },
  async load(z) { const k = this.on && this.key(z); if (!k || this.cache.has(k)) return; const d = PHOTOS[k]; this.cache.set(k, null); try { const t = await R.photo(`tex/${k}.webp?v=${d.v}`); t.m = d.m; t.u = [1 / d.s, d.b, d.vs || 0, d.k === undefined ? 0.25 : d.k]; this.cache.set(k, t); } catch (e) { console.warn('photo', k, e); } },
  of(z) { const k = this.on && this.key(z); return k && this.cache.get(k) || null; },
};
// 場所を組み立てる（一度作ったら取っておく。古いものから捨てる）
// 任務で 中身が かわる 場所（肺炎で 液が たまった 肺胞 など）：もとの 場所に over を かさねる
const zoneOf = id => { const d = G.mis && G.mis.d; return d && d.over && d.zone === id ? Object.assign(Object.create(Z[id]), d.over) : Z[id]; };
const World = {
  cache: new Map(), doing: {}, hold: null, // doing：いま 作っている とちゅうの 場所（同じ場所を 何回も たのまない）、hold：これから 入る 場所（用意の 間に 捨てない）
  async get(id) {
    const w = this.cache.get(id); if (w) { this.cache.delete(id); this.cache.set(id, w); return w; }
    const j = this.job; if (j) { if (j.id === id) { j.bg = false; Slice.flush(); const r = await j.p; if (r) return r; } else if (!Crew.ok) { j.abort = true; Slice.flush(); await j.p; } } return this.cache.get(id) || this.doing[id] || (this.doing[id] = this.build(id).finally(() => { delete this.doing[id]; }));
  },
  // 遊んでいる間に 裏で 作っておく
  prefetch(id, ms = 5) { if (!id || !Z[id] || this.cache.has(id) || this.doing[id] || this.job || G.busy && !Near.L.length || G.starting) return; const j = this.job = { id, bg: true, ms }; j.p = this.build(id, j).catch(e => { if (e !== j) console.error(e); return null; }).finally(() => { if (this.job === j) this.job = null; }); },
  async build(id, job, pre) {
    const z = Z[id], ph = Photo.load(z), g = await (pre || Crew.shape(id)) || await shapeOf(z, job); if (this.cache.has(id)) return this.cache.get(id); const w = { id, z: zoneOf(id), F: g.F, path: new Path(z.path, 2), tris: g.m.i.length / 3, liqs: g.liqs };
    w.gl = await R.meshOf(g.m); w.strands = z.strands.map((s, i) => ({ s, cells: g.cells[i] })); w.pts = g.pts; // pts：宝・よごれを置くための、壁の点
    await Promise.race([ph, new Promise(r => setTimeout(r, 6000))]); /* 電波が 悪くて 写真が 来ない ときは、待たずに 始める（とどいたら 写真の 見た目に かわる） */ this.cache.set(id, w); if (this.cache.size > (touch ? 4 : 6)) for (const [k, o] of this.cache) if (k !== id && o !== this.hold && !(G.W && G.W.id === k) && !Near.L.some(n => n.w === o)) { o.gl.free(); if (o.cel) for (const c of o.cel.L) { c.m.free(); c.ml.free(); } this.cache.delete(k); break; }
    return w;
  },
};
// 裏かたの 計算係（別スレッド）。使えない所では null を返し、画面の側で 作る
const Crew = {
  ok: typeof Worker !== 'undefined' && typeof document !== 'undefined' && location.protocol !== 'file:' && !/[?&]crew=0/.test(location.search), free: [], n: 0, max: 2, wait: [], ng: 0,
  open(run) { this.n++; let k = null; try { k = new Worker('src/worker.js?v=' + ((window.TAINAI || {}).build || 'dev') + (touch ? '&touch=1' : '')); } catch (e) { this.ok = false; } run(k); },
  ask(msg) {
    if (!this.ok) return Promise.resolve(null);
    return new Promise(res => {
      const run = k => {
        if (!k || !this.ok) { res(null); return; } let left = msg.id ? 60 : 25; const end = r => { clearInterval(tm); k.onmessage = k.onerror = null; const nx = this.wait.shift(); if (nx) nx(k); else this.free.push(k); res(r); };
        k.onmessage = e => { const d = e.data; if (d.err) console.warn('worker', d.err); end(d.err ? null : d); };
        const bad = () => { clearInterval(tm); k.onmessage = k.onerror = null; k.terminate(); this.n--; if (++this.ng > 2) { this.ok = false; this.wait.splice(0).forEach(f => f(null)); } else { const nx = this.wait.shift(); if (nx) this.open(nx); } res(null); }; k.onerror = e => { e.preventDefault && e.preventDefault(); bad(); }; const tm = setInterval(() => { if (!document.hidden && --left < 0) bad(); }, 1000); /* 画面が かくれている 間は 数えない（ほかの アプリを 見ている 間に あきらめない） */ k.postMessage(msg);
      };
      if (this.free.length) run(this.free.pop()); else if (this.n < this.max) this.open(run); else this.wait[msg.id ? 'unshift' : 'push'](run); // 場所の 形を 先に（つなぎ目で 待たせない）
    });
  },
  async shape(id) {
    const d = await this.ask({ id }); if (!d) return null; d.F.f = Z[id].f; Object.setPrototypeOf(d.F, Field.prototype); d.cells = d.cells.map(([K, N, D]) => { const m = new Map(); let o = 0; for (let i = 0; i < K.length; i++) { m.set(K[i], D.subarray(o, o + N[i])); o += N[i]; } return m; });
    const P = d.pts; d.pts = []; for (let i = 0; i < P.length; i += 7) d.pts.push({ p: [P[i], P[i + 1], P[i + 2]], n: [P[i + 3], P[i + 4], P[i + 5]], ao: P[i + 6] }); return d;
  },
};
async function shapeOf(z, job) {
  const F = await new Field(z.f, z.min, z.max, z.h * (touch && z.hk || 1)).build(job), m = cutPorts(z, await F.mesh(z.m, z.ao, 1, job)), w = { z, F, path: new Path(z.path, 2) }, r = rng(z.name.length * 977 + 13), cells = [];
  for (const s of z.strands) cells.push(s.gen ? binned(s.gen(w)) : await scatter(m, s, r, job)); chunk(m, 13); if (z.liq) for (const p in POSE) Liq.of(w, upOf(z, p)); /* たまる液の 高さも 先に 計算しておく */ return { F, m, cells, pts: pickPoints(m, r), liqs: w.liqs };
}
// 壁の上に毛や絨毛を散らす（4mm の升ごとにまとめる）
async function scatter(m, s, r, job) {
  const v = m.v, I = m.i, cells = new Map(); let carry = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 10, b = I[t + 1] * 10, c = I[t + 2] * 10, ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
    carry += Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) * 0.5 * s.dens * (0.4 + 1.2 * r());
    while (carry >= 1) {
      carry--; let p = r(), q = r(); if (p + q > 1) { p = 1 - p; q = 1 - q; } const x = v[a] + ux * p + wx * q, y = v[a + 1] + uy * p + wy * q, z = v[a + 2] + uz * p + wz * q, n = [v[a + 3], v[a + 4], v[a + 5]]; if (!s.ok(x, y, z, n)) continue;
      const d = V.norm([n[0] + s.tilt[0] + (r() - 0.5) * 0.5, n[1] + s.tilt[1] + (r() - 0.5) * 0.5, n[2] + s.tilt[2] + (r() - 0.5) * 0.5]), k = (Math.floor(x / 4) + 64) + (Math.floor(y / 4) + 64) * 128 + (Math.floor(z / 4) + 64) * 16384; let g = cells.get(k); if (!g) cells.set(k, g = []);
      g.push(x - n[0] * 0.05, y - n[1] * 0.05, z - n[2] * 0.05, lerp(s.len[0], s.len[1], r()), d[0], d[1], d[2], r());
    }
    if (t % 9000 === 0) await Slice.rest(job);
  }
  return cells;
}
function binned(L) { const c = new Map(); for (const a of L) { const k = (Math.floor(a[0] / 4) + 64) + (Math.floor(a[1] / 4) + 64) * 128 + (Math.floor(a[2] / 4) + 64) * 16384; let g = c.get(k); if (!g) c.set(k, g = []); g.push(...a); } return c; }
function pickPoints(m, r) { const o = [], n = m.n, v = m.v; for (let i = 0; i < 1400; i++) { const k = (r() * n | 0) * 10; o.push({ p: [v[k], v[k + 1], v[k + 2]], n: [v[k + 3], v[k + 4], v[k + 5]], ao: v[k + 9] }); } return o; }
