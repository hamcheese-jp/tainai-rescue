'use strict';
// ───────── つなぎ目：となりの 場所と、同じ太さの 丸い管で ぴったり つなぐ ─────────
// c：つなぎ目の まん中 / n：外への 向き / r：太さ / q：ここから 穴を ほる（壁で とじている所） / L：なじませる 長さ / R：まわりの 広さ / cap：行き止まり
// 画面（index）と 計算係（worker）の 両方で 読む。形の式 z.f を 包みなおす
const PORTS = (() => {
  const e = Z.ear, eh = e.hole, en = V.norm(V.mul(e.n, -1)), at = (z, to) => z.exits.find(x => x.to === to).at, br = id => { const b = Z.vessel.exits.find(x => x.in === (id === 'gutcap' ? 'gutv' : 'vessel') && (x.to === id || id === 'gutcap')), i = Z.vessel.entry[id]; return { c: V.mad(b.at, V.mul(i.d, -1), 1), n: V.mul(i.d, -1) }; };
  const co = Z.cochlea.path, cP = new Path(co, 2), c0 = cP.at(0), c1 = cP.at(cP.len), al = at(Z.alveoli, 'capillary'), ad = V.mul(Z.alveoli.entry.capillary.d, -1), od = V.norm(at(Z.eye, 'brain')), en0 = V.norm([0.70, -0.43, -0.58]), sk = Z.skin.exits[0].at, md = V.norm([-0.95, 0, 0]);
  return {
    ear: { drum: { c: V.mad(eh, en, 1.6), n: en, r: 0.62, L: 1.0, R: 1.4, F: 0.8 } },
    midear: { drum: { c: V.mad([1.6, -2, 0.1], en, -1.1), n: V.mul(en, -1), r: 0.62, q: V.mad([1.6, -2, 0.1], en, 0.9), L: 0.9, R: 1.4, F: 0.8 }, win: { c: [-1.7, 1.3, 8.6], n: [0, 0, 1], r: 1.0, q: [-1.6, 1.5, 5.4], L: 1.2, R: 1.8, F: 1 }, eust: { c: [27.4, -15.0, 13.4], n: V.norm([0.55, -0.35, 0.75]), r: 1.6, q: [24.0, -12.9, 10.0], L: 2, R: 2.6, F: 1.4 } },
    nose: { back: { c: [2.5, 12, 77.5], n: [0, 0, 1], r: 8, L: 8, R: 13 }, lac: { c: [13.2, 8.6, 23.6], n: V.norm([0.75, 0.65, -0.1]), r: 1.3, q: [7.8, 4.0, 24.2], L: 2, R: 2.6, F: 1 } },
    mouth: { back: { c: [1, -3, 86], n: [0, 0, 1], r: 11.5, L: 8, R: 18 } },
    throat: { nose: { c: [0, 50, -31], n: [0, 0, -1], r: 8, L: 6, R: 11 }, mouth: { c: [0, 13, -31], n: [0, 0, -1], r: 11.5, L: 6, R: 17 }, eso: { c: [0, -62, 11], n: [0, -1, 0], r: 4.2, L: 6, R: 6.4, F: 2 }, tra: { c: [0, -62, -9.8], n: [0, -1, 0], r: 7, L: 6, R: 9.4, F: 2 }, eust: { c: [-14.4, 50.6, 5.0], n: V.norm([-0.75, 0.35, 0.55]), r: 1.6, q: [-7.8, 47.6, 0.4], L: 2.4, R: 2.8, F: 1.4 } },
    trachea: { top: { c: [0, 6.5, 0], n: [0, 1, 0], r: 7, L: 7, R: 12 }, end: { c: [25.0, -155.4, 3.6], n: V.norm([0, -0.5, 0.866]), r: 3.4, q: [25.1, -150, -5.6], L: 3.4, R: 5 } },
    esoph: { top: { c: [0, 4.5, 0], n: [0, 1, 0], r: 4.2, L: 6, R: 9 }, bot: { c: [4.2, -157, 1], n: [0, -1, 0], r: 5.6, L: 6, R: 10 } },
    stomach: { top: { c: [-6.5, 49.5, 0], n: [0, 1, 0], r: 5.6, q: [-3.4, 40.5, 0], L: 6, R: 11 }, pyl: { c: [-77, -52, 5], n: [-1, 0, 0], r: 5.8, q: [-68.5, -53.4, 5], L: 6, R: 11 } },
    gut: { top: { c: [0, 0, -6.4], n: [0, 0, -1], r: 5.8, L: 8, R: 15 }, end: { c: [-9, -10.4, 179], n: [0, 0, 1], r: 12, L: 7, R: 16 }, vil: { c: [15.2, -11.4, 82.2], n: V.norm([0.89, -0.29, -0.36]), r: 2.1, q: [9.6, -9.5, 84.4], L: 2.6, R: 3.6, F: 1.4 }, pap: { c: [18.4, -4.5, 30], n: [1, 0, 0], r: 1.8, q: [8.6, -4.5, 30], L: 3, R: 3.4, F: 1.4 } },
    cochlea: { base: { c: V.mad(c0.p, c0.d, -2.2), n: V.mul(c0.d, -1), r: 1.0, q: V.add(cP.at(5).p, [0, -2.2, 0]), L: 7, R: 15 }, end: { c: V.mad(c1.p, c1.d, 2.2), n: c1.d, r: 2.2, q: V.add(cP.at(cP.len - 5).p, [0, -1.6, 0]), L: 7, R: 15 } },
    eye: { nerve: { c: V.mul(od, 14), n: od, r: 1.0, L: 1.6, R: 2 }, lac: { c: V.mad([7.6, -5.1, -6.2], en0, 4.4), n: en0, r: 1.3, q: [6.4, -4.2, -5.2], L: 2, R: 2.6, F: 1 } },
    alveoli: { top: { c: [0, 0, -5.4], n: [0, 0, -1], r: 3.4, L: 6, R: 8 }, cap: { c: V.mad(al, ad, 5.4), n: ad, r: 2.1, q: V.mad(al, ad, -2.4), L: 2.6, R: 4 } },
    vessel: { start: { c: [0, 0, -5.4], n: [0, 0, -1], r: 9.2, L: 8, R: 15 }, end: { c: [6, -2, 209.5], n: [0, 0, 1], r: 2.5, L: 17, R: 15 }, gutcap: { ...br('gutcap'), r: 2.5, L: 8, R: 7 }, liver: { ...br('liver'), r: 2.8, L: 8, R: 7 }, kidney: { ...br('kidney'), r: 2.8, L: 8, R: 7 }, muscle: { ...br('muscle'), r: 3.2, L: 7, R: 7 }, brain: { ...br('brain'), r: 3.6, L: 7, R: 7 }, marrow: { ...br('marrow'), r: 3.6, L: 7, R: 7 }, skin: { ...br('skin'), r: 2.8, L: 8, R: 7 } },
    brain: { start: { c: [-0.4, 0, -57], n: [0, 0, -1], r: 2.2, L: 10, R: 19 }, end: { c: [0, 0, 58.4], n: [0, 0, 1], r: 3.6, L: 12, R: 18 }, eye: { c: [3, -20.4, -36], n: [0, -1, 0], r: 1.0, q: [3.4, -11, -35], L: 2.4, R: 3.4 } },
    heart: { atr: { c: [-13, 66.6, 0], n: [0, 1, 0], r: 2.8, q: [-13, 59, 0], L: 2.6, R: 4.4 }, ao: { c: [17.4, 64.6, 0], n: [0, 1, 0], r: 9.2, L: 6, R: 13 } },
    capillary: { start: { c: [0, 0, -2.4], n: [0, 0, -1], r: 2.5, L: 4, R: 5 }, end: { c: [6, -2, 109.6], n: V.norm([0.06, 0.1, 0.99]), r: 2.8, L: 4, R: 5.4 }, sideA: { c: [22.6, 9.05, 47.1], n: V.norm([0.93, 0.03, 0.37]), r: 2.1, L: 3.4, R: 4.6 }, sideG: { c: [-25.6, -2.9, 77], n: V.norm([-0.97, -0.07, 0.24]), r: 2.1, L: 3.4, R: 4.6 } },
    liver: { start: { c: [0, 0, -40.4], n: [0, 0, -1], r: 2.8, q: [0, 0, -34], L: 3, R: 5.4, F: 2 }, end: { c: [0, 0, 40.4], n: [0, 0, 1], r: 1.8, q: [0, 0, 33], L: 3, R: 4.4, F: 2 } },
    kidney: { start: { c: V.mad([0, 11.4, 9.4], V.norm([-0.5, 0.55, 0.67]), 6.2), n: V.norm([-0.5, 0.55, 0.67]), r: 2.8, q: [0.6, 9.6, 10.2], L: 2.6, R: 4.6, F: 2 }, end: { c: [-5, -63.6, 0], n: [0, -1, 0], r: 2.2, L: 6, R: 8 } },
    bladder: { ur: { c: V.mad([14, -8.8, -19.5], V.norm([0.6, 0.25, -0.76]), 6.4), n: V.norm([0.6, 0.25, -0.76]), r: 2.2, q: [11.6, -9.4, -16], L: 3, R: 4.4, F: 2 }, out: { c: [0, -45, 9.9], n: V.norm([0, -1, 0.08]), r: 3.5, R: 8, cap: 1 } },
    colon: { top: { c: [0, 0, -6], n: [0, 0, -1], r: 12, L: 8, R: 21 }, out: { c: [4, -6, 199], n: [0, 0, 1], r: 9, R: 17, cap: 1 } },
    muscle: { start: { c: [0, 0, -56.6], n: [0, 0, -1], r: 3.2, q: [0, 0, -50], L: 3, R: 6, F: 2 }, end: { c: [0, 0, 56.6], n: [0, 0, 1], r: 2.8, q: [0, 0, 50], L: 3, R: 6, F: 2 } },
    marrow: { start: { c: [0, 0, -44], n: [0, 0, -1], r: 3.6, q: [0, 0, -37], L: 9, R: 18 }, end: { c: [0, 0, 44.6], n: [0, 0, 1], r: 3.6, q: [0, 0, 36], L: 9, R: 18 } },
    skin: { start: { c: V.mad(sk, V.norm([-0.19, -0.68, -0.71]), 1.6), n: V.norm([-0.19, -0.68, -0.71]), r: 2.8, L: 2.6, R: 4 } },
  };
})();
// どこと どこが つながるか：[行き先, 自分の 口, 相手の 口, 相手への 入りかた, 名前(ない分だけ), 道あんないに 使わない]
const LINKS = {
  ear: [['midear', 'drum', 'drum']], midear: [['cochlea', 'win', 'base'], ['throat', 'eust', 'eust'], ['ear', 'drum', 'drum']], nose: [['throat', 'back', 'nose'], ['eye', 'lac', 'lac']], mouth: [['throat', 'back', 'mouth']],
  throat: [['esoph', 'eso', 'top'], ['trachea', 'tra', 'top'], ['nose', 'nose', 'back'], ['mouth', 'mouth', 'back'], ['midear', 'eust', 'eust', 'eust', '耳管 → 中耳', 1]], trachea: [['alveoli', 'end', 'top'], ['throat', 'top', 'tra']], esoph: [['stomach', 'bot', 'top'], ['throat', 'top', 'eso']], stomach: [['gut', 'pyl', 'top'], ['esoph', 'top', 'bot']],
  gut: [['colon', 'end', 'top'], ['capillary', 'vil', 'sideG'], ['stomach', 'top', 'pyl'], ['liver', 'pap', 'end', 'gut', '胆管 → 肝臓', 1]], cochlea: [['brain', 'end', 'start'], ['midear', 'base', 'win']], eye: [['brain', 'nerve', 'eye'], ['nose', 'lac', 'lac']], alveoli: [['capillary', 'cap', 'sideA'], ['trachea', 'top', 'end']],
  vessel: [['capillary', 'gutcap', 'start', 'gutv'], ['liver', 'liver', 'start'], ['kidney', 'kidney', 'start'], ['muscle', 'muscle', 'start'], ['brain', 'brain', 'end'], ['marrow', 'marrow', 'start'], ['skin', 'skin', 'start'], ['capillary', 'end', 'start', 'lung'], ['heart', 'start', 'ao', 'vessel', '心臓へ', 1]],
  brain: [['vessel', 'end', 'brain'], ['cochlea', 'start', 'end'], ['eye', 'eye', 'nerve', 'brain', '視神経 → 目', 1]], heart: [['vessel', 'ao', 'start'], ['capillary', 'atr', 'end', 'heart', '肺の 毛細血管へ', 1]], liver: [['gut', 'end', 'pap'], ['vessel', 'start', 'liver']], kidney: [['bladder', 'end', 'ur'], ['vessel', 'start', 'kidney']], bladder: [['end', 'out'], ['kidney', 'ur', 'end']], colon: [['end', 'out'], ['gut', 'top', 'end']],
  muscle: [['vessel', 'start', 'muscle'], ['skin', 'end', 'start']], marrow: [['vessel', 'end', 'marrow'], ['vessel', 'start', 'marrow', 'marrow', '血管へ もどる', 1]], skin: [['vessel', 'start', 'skin']],
};
(() => {
  for (const id in PORTS) {
    const z = Z[id], P = PORTS[id], f0 = z.f, L = []; z.ports = P;
    for (const k in P) {
      const p = P[k]; p.k = k; p.L = p.L || 6; p.R = p.R || p.r + 4; p.F = p.F || 3; p.E = 3; L.push(p); const e = V.mad(p.c, p.n, 1.6), m = p.cap ? p.R : Math.max(p.r + 1.4, Math.min(p.R, p.r + 3)); // 入れものを ひろげる
      p.B = Math.max(p.q ? V.dist(p.q, p.c) + p.r + 3 : 0, Math.hypot(Math.max(p.L, p.cap ? 26 : 0), p.R + p.F)) + 0.5; p.B2 = p.B * p.B; for (let i = 0; i < 3; i++) { const s = Math.sqrt(Math.max(0, 1 - p.n[i] * p.n[i])) * (p.r + 1.2); z.min[i] = Math.min(z.min[i], e[i] - s - 0.2); z.max[i] = Math.max(z.max[i], e[i] + s + 0.2); }
      if (p.q) p.c2 = [...V.mad(p.c, p.n, 5), p.r]; if (p.q) p.q1 = [...p.q, Math.min(p.r * 1.12, p.r + 0.4)];
    }
    z.f0 = f0; z.f = (x, y, w) => {
      let f = f0.call(z, x, y, w); for (const p of L) {
        const dx = x - p.c[0], dy = y - p.c[1], dz = w - p.c[2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > p.B2) continue; const a = dx * p.n[0] + dy * p.n[1] + dz * p.n[2], ro = Math.sqrt(Math.max(d2 - a * a, 0));
        if (p.cap) { if (a > -26 && ro < p.R + p.F) f = lerp(f, S.smin(f, -a * 0.42 - 0.3 + 0.5 * Math.cos(Math.atan2(dy, dx) * 9) * sstep(-9, -1, a), 2), sstep(p.R + p.F, p.R, ro)); continue; }
        if (p.q && a < p.E + 2) f = S.smax(f, -S.cone(x, y, w, p.q1, p.c2), Math.min(1.2, p.r * 0.6)); if (a > -p.L && a < p.E + 3) { const k = sstep(-p.L, -p.L * 0.2, a) * sstep(p.R + p.F, p.R, ro) * sstep(p.E + 3, p.E, a); if (k > 0) f += (p.r - ro - f) * k; }
      } return f;
    };
    // 出口の 場所を つなぎ目に そろえる
    const fix = E => { for (const l of LINKS[id] || []) { let e = E.find(x => x.to === l[0] && !x.p && (l[3] === undefined || x.in === l[3])) || (l[4] ? null : E.find(x => x.to === l[0] && !x.p)); if (!e && l[4]) E.push(e = { to: l[0], in: l[3], label: l[4], back: 1, nr: 1, r: P[l[1]].r }); if (e) { e.p = l[1]; e.q = l[2]; e.at = [...P[l[1]].c]; } } return E; };
    if (id !== 'capillary') fix(z.exits); else { const pre = z.pre; z.pre = function (how) { pre.call(this, how); const lung = this.exits[0].to === 'heart', at = k => [...P[k].c], E = this.exits; E[0].p = 'end'; E[0].q = lung ? 'atr' : 'start'; E[1].p = lung ? 'sideA' : 'sideG'; E[1].q = lung ? 'cap' : 'vil'; E.push({ to: 'vessel', p: 'start', q: lung ? 'end' : 'gutcap', in: lung ? 'lung' : 'gutcap', label: '血管へ もどる', back: 1, nr: 1, r: 2.5 }, { ...E[1], p: lung ? 'sideG' : 'sideA', nr: 1 }); for (const e of E) e.at = at(e.p); }; z.pre('lung'); }
  }
})();
// つなぎ目の 平らな面より 外の 網を すて、ふちを きれいな 丸に そろえる（向こうは となりの 場所が 描く）
function cutPorts(z, m) {
  if (!z.ports) return m; const v = m.v, I = m.i, L = Object.values(z.ports).filter(p => !p.cap), nV = v.length / 10, tag = new Int8Array(nV), A = new Float32Array(nV); let n = 0;
  for (let i = 0; i < nV; i++) for (let k = 0; k < L.length; k++) { const p = L[k], o = i * 10, x = v[o] - p.c[0], y = v[o + 1] - p.c[1], w = v[o + 2] - p.c[2], a = x * p.n[0] + y * p.n[1] + w * p.n[2]; if (a > -3 && a < p.E + p.r + 3 && x * x + y * y + w * w - a * a < (p.r + 1.6) ** 2) { tag[i] = k + 1; A[i] = a; break; } }
  for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (tag[a] && tag[a] === tag[b] && tag[a] === tag[c] && A[a] > 0 && A[b] > 0 && A[c] > 0) continue; I[n] = a; I[n + 1] = b; I[n + 2] = c; n += 3; }
  // 面を またぐ 三角は、はみ出した 点を 面の すぐ先へ もどす。ふちは 少し 外へ ひらいて、すきまを かくす
  for (let i = 0; i < nV; i++) { if (!tag[i] || A[i] <= 0) continue; const p = L[tag[i] - 1], o = i * 10, q = [v[o] - p.c[0], v[o + 1] - p.c[1], v[o + 2] - p.c[2]], ra = V.mad(q, p.n, -A[i]), l = V.len(ra) || 1, R = p.r + Math.min(0.3, p.r * 0.14); for (let k = 0; k < 3; k++) v[o + k] = p.c[k] + ra[k] / l * R + p.n[k] * 0.14; }
  m.i = I.slice(0, n); return m;
}
// 網を 小さな かたまりに 分けておく：見えない所を 描かないため。ch = [始まり, 数, まん中xyz, 半径]…
function chunk(m, S0) {
  const v = m.v, I = m.i, g = new Map(), nT = I.length / 3, key = new Int32Array(nT); for (let t = 0; t < nT; t++) { const o = I[t * 3] * 10, k = Math.floor(v[o] / S0 + 50) + 100 * (Math.floor(v[o + 1] / S0 + 50) + 100 * Math.floor(v[o + 2] / S0 + 50)); key[t] = k; g.set(k, (g.get(k) || 0) + 1); }
  const st = new Map(), ch = []; let a = 0; for (const [k, n] of [...g].sort((x, y) => x[0] - y[0])) { st.set(k, a); ch.push([k, a * 3, n * 3, 1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); a += n; } const by = new Map(ch.map(c => [c[0], c])), J = new Uint32Array(I.length);
  for (let t = 0; t < nT; t++) { const p = st.get(key[t]); st.set(key[t], p + 1); const c = by.get(key[t]); for (let j = 0; j < 3; j++) { const i = I[t * 3 + j], o = i * 10; J[p * 3 + j] = i; for (let q = 0; q < 3; q++) { if (v[o + q] < c[3 + q]) c[3 + q] = v[o + q]; if (v[o + q] > c[6 + q]) c[6 + q] = v[o + q]; } } }
  m.i = J; m.ch = new Float32Array(ch.flatMap(c => [c[1], c[2], (c[3] + c[6]) / 2, (c[4] + c[7]) / 2, (c[5] + c[8]) / 2, Math.hypot(c[6] - c[3], c[7] - c[4], c[8] - c[5]) / 2])); return m;
}
