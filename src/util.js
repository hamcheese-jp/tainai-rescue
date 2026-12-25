'use strict';
// ───────── 計算の道具（ベクトル・行列・乱数・ノイズ） ─────────
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

function rng(seed) { let s = seed >>> 0 || 1; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];

const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  rand0: r => { const z = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), q * Math.sin(a), z]; },
  rand: () => { const z = Math.random() * 2 - 1, a = Math.random() * TAU, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; },
};

// 4x4 行列（列優先）
const M = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  look(e, c, u) {
    const z = V.norm(V.sub(e, c)); let x = V.cross(u, z); if (V.len(x) < 1e-4) x = V.cross([0, 0, 1], z); x = V.norm(x); const y = V.cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]);
  },
  // 位置・向き（x,y,z の軸）・大きさ
  basis: (p, x, y, z, s = 1) => new Float32Array([x[0] * s, x[1] * s, x[2] * s, 0, y[0] * s, y[1] * s, y[2] * s, 0, z[0] * s, z[1] * s, z[2] * s, 0, p[0], p[1], p[2], 1]),
  trs: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  rx: a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  ry: a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  rz: a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  scl: (x, y, z) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
  pt: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  dir: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]],
};

// クオータニオン（食べものの回転）
const Q = {
  axis(a, t) { const s = Math.sin(t / 2), n = V.norm(a); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(t / 2)]; },
  mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  norm(q) { const l = Math.hypot(...q) || 1; return q.map(v => v / l); },
  rand: () => Q.axis(V.rand(), Math.random() * TAU),
  mat(q, p, s) {
    const [x, y, z, w] = q, sx = s.length ? s[0] : s, sy = s.length ? s[1] : s, sz = s.length ? s[2] : s;
    return new Float32Array([(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, p[0], p[1], p[2], 1]);
  },
};

// なめらかなノイズ（くり返しの幅 per を決められる）
const NZ = (() => {
  const P = new Uint8Array(512), r = rng(7331), a = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; }
  for (let i = 0; i < 512; i++) P[i] = a[i & 255];
  const G = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]];
  const GX = new Float32Array(256), GY = new Float32Array(256), GZ = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const g = G[i % 12]; GX[i] = g[0]; GY[i] = g[1]; GZ[i] = g[2]; }
  const f = t => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y, z, per = 256) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi, u = f(fx), v = f(fy), w = f(fz);
    const w0 = n => ((n % per) + per) % per & 255, X = w0(xi), X1 = w0(xi + 1), Y = w0(yi), Y1 = w0(yi + 1), Z = w0(zi), Z1 = w0(zi + 1);
    const g = (ix, iy, iz, a, b, c) => { const h = P[P[P[ix] + iy] + iz]; return GX[h] * a + GY[h] * b + GZ[h] * c; };
    const x00 = lerp(g(X, Y, Z, fx, fy, fz), g(X1, Y, Z, fx - 1, fy, fz), u), x10 = lerp(g(X, Y1, Z, fx, fy - 1, fz), g(X1, Y1, Z, fx - 1, fy - 1, fz), u);
    const x01 = lerp(g(X, Y, Z1, fx, fy, fz - 1), g(X1, Y, Z1, fx - 1, fy, fz - 1), u), x11 = lerp(g(X, Y1, Z1, fx, fy - 1, fz - 1), g(X1, Y1, Z1, fx - 1, fy - 1, fz - 1), u);
    return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
  };
})();

// 長い計算のあいだに画面を止めないための一休み
// 重い計算を こまぎれに する。job.bg のときは 1コマに 少しずつ（遊びながら 次の場所を 用意する）
const Slice = {
  t: performance.now(), q: [],
  // 遊んでいる間は、1枚の 絵ごとに 少し（soft ミリ秒）だけ 進めて、つづきは つぎの 絵の あとで
  soft: () => 0, tm: 0,
  async rest(job) { if (job && job.abort) throw job; const u = performance.now() - Slice.t, ms = job ? job.bg && job.ms : Slice.soft(); if (ms) { if (u > ms) { await new Promise(r => { Slice.q.push(r); if (!Slice.tm) Slice.tm = setTimeout(() => { Slice.tm = 0; Slice.flush(); }, 120); }); if (job && job.abort) throw job; } } else if (u > 14) { await Slice.next(); Slice.t = performance.now(); } },
  // 画面に いちど もどす。setTimeout は 裏の タブで 1秒ずつに 遅くなるので、使えるときは MessageChannel
  next: (() => { if (typeof MessageChannel === 'undefined' || typeof document === 'undefined') return () => new Promise(r => setTimeout(r)); const c = new MessageChannel(), w = []; c.port1.onmessage = () => { const f = w.shift(); f && f(); }; return () => new Promise(r => { w.push(r); c.port2.postMessage(0); }); })(),
  flush() { if (!Slice.q.length) return; const q = Slice.q; Slice.q = []; Slice.t = performance.now(); q.forEach(r => r()); },
};
