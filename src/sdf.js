'use strict';
// ───────── 立体の式（SDF）と、式から網（メッシュ）を作る ─────────
// 体の中は「空いている所までの距離」f(p) で表す。f>0 が空間、f<0 が肉。
const S = {
  smax(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; },
  smin(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; },
  // 太さが変わる棒（外側が正）
  cone(x, y, z, a, b) {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1), dx = px - bx * t, dy = py - by * t, dz = pz - bz * t;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (a[3] + (b[3] - a[3]) * t);
  },
  ell(x, y, z, cx, cy, cz, rx, ry, rz) {
    const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.sqrt(a * a + b * b + c * c);
    const d = a / rx, e = b / ry, f = c / rz, k1 = Math.sqrt(d * d + e * e + f * f);
    return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
  },
  sph: (x, y, z, cx, cy, cz, r) => Math.sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) - r,
  box(x, y, z, cx, cy, cz, hx, hy, hz, r) {
    const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
  },
  // 折れ線の管：空間（内側が正）
  tube(x, y, z, pts, k = 2) {
    let v = -1e9; for (let i = 0; i < pts.length - 1; i++) { const d = -S.cone(x, y, z, pts[i], pts[i + 1]); v = v < -1e8 ? d : S.smax(v, d, k); } return v;
  },
};

// 中心線（曲線をこまかい点に）：いちばん近い点・進み具合・向き
class Path {
  constructor(pts, step = 1) {
    this.raw = pts; const P = [], n = pts.length;
    const cat = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    for (let i = 0; i < n - 1; i++) {
      const a = pts[Math.max(i - 1, 0)], b = pts[i], c = pts[i + 1], d = pts[Math.min(i + 2, n - 1)], m = Math.max(1, Math.round(V.dist(b, c) / step));
      for (let j = 0; j < m; j++) { const t = j / m; P.push([cat(a[0], b[0], c[0], d[0], t), cat(a[1], b[1], c[1], d[1], t), cat(a[2], b[2], c[2], d[2], t), lerp(b[3] || 0, c[3] || 0, t)]); }
    }
    P.push([...pts[n - 1]]); this.p = P; this.s = [0]; for (let i = 1; i < P.length; i++) this.s.push(this.s[i - 1] + V.dist(P[i], P[i - 1])); this.len = this.s[P.length - 1];
  }
  // すばやく：全部の点を見て、近い区間で細かく
  near(x, y, z, o) {
    const P = this.p; let bi = 0, bd = 1e18;
    for (let i = 0; i < P.length; i++) { const q = P[i], d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    let best = 1e18, r = o || {};
    for (let i = Math.max(0, bi - 1); i <= Math.min(P.length - 2, bi); i++) {
      const a = P[i], b = P[i + 1], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
      const t = clamp(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz), 0, 1), cx = a[0] + bx * t, cy = a[1] + by * t, cz = a[2] + bz * t;
      const d = (cx - x) ** 2 + (cy - y) ** 2 + (cz - z) ** 2;
      if (d < best) { best = d; r.d = Math.sqrt(d); r.s = lerp(this.s[i], this.s[i + 1], t); r.r = lerp(a[3], b[3], t); r.cx = cx; r.cy = cy; r.cz = cz; r.i = i; }
    }
    return r;
  }
  at(s) {
    s = clamp(s, 0, this.len); let lo = 0, hi = this.s.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (this.s[m] <= s) lo = m; else hi = m; }
    const t = (s - this.s[lo]) / Math.max(1e-6, this.s[hi] - this.s[lo]), a = this.p[lo], b = this.p[hi];
    return { p: V.lerp(a, b, t), r: lerp(a[3], b[3], t), d: V.norm(V.sub(b, a)) };
  }
}

// 格子にためた距離：当たり判定と網づくりに使う
class Field {
  constructor(f, min, max, h) {
    this.f = f; this.min = min; this.h = h; this.n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / h / 4) * 4 + 1); this.max = min.map((m, i) => m + (this.n[i] - 1) * h);
    this.d = new Float32Array(this.n[0] * this.n[1] * this.n[2]);
  }
  async build(job) {
    const [nx, ny, nz] = this.n, { f, min, h, d } = this, B = 4, bx = (nx - 1) / B, by = (ny - 1) / B, bz = (nz - 1) / B;
    const lim = B * h * 0.95; // まわり半分の対角（4マス）より遠ければ、あらい値でよい
    for (let k = 0; k < bz; k++) {
      for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
        const c = f(min[0] + (i + 0.5) * B * h, min[1] + (j + 0.5) * B * h, min[2] + (k + 0.5) * B * h), far = Math.abs(c) > lim * 1.45;
        const ex = i === bx - 1 ? B : B - 1, ey = j === by - 1 ? B : B - 1, ez = k === bz - 1 ? B : B - 1;
        for (let c2 = 0; c2 <= ez; c2++) for (let b2 = 0; b2 <= ey; b2++) {
          let o = i * B + (j * B + b2) * nx + (k * B + c2) * nx * ny; const y = min[1] + (j * B + b2) * h, z = min[2] + (k * B + c2) * h;
          for (let a2 = 0; a2 <= ex; a2++, o++) d[o] = far ? c : f(min[0] + (i * B + a2) * h, y, z);
        }
        if (i === bx - 1) await Slice.rest(job);
      }
    }
    return this;
  }
  at(x, y, z) {
    const { min, h, d } = this, nx = this.n[0], ny = this.n[1], nz = this.n[2];
    const fx = clamp((x - min[0]) / h, 0, nx - 1.001), fy = clamp((y - min[1]) / h, 0, ny - 1.001), fz = clamp((z - min[2]) / h, 0, nz - 1.001);
    const i = fx | 0, j = fy | 0, k = fz | 0, u = fx - i, v = fy - j, w = fz - k, o = i + j * nx + k * nx * ny, A = nx, C = nx * ny;
    const a = d[o] + (d[o + 1] - d[o]) * u, b = d[o + A] + (d[o + A + 1] - d[o + A]) * u, c = d[o + C] + (d[o + C + 1] - d[o + C]) * u, e = d[o + A + C] + (d[o + A + C + 1] - d[o + A + C]) * u;
    const p = a + (b - a) * v, q = c + (e - c) * v; return p + (q - p) * w;
  }
  grad(x, y, z, e = this.h) {
    const g = [this.at(x + e, y, z) - this.at(x - e, y, z), this.at(x, y + e, z) - this.at(x, y - e, z), this.at(x, y, z + e) - this.at(x, y, z - e)];
    const l = Math.hypot(g[0], g[1], g[2]) || 1; return [g[0] / l, g[1] / l, g[2] / l];
  }
  // 光線が壁に当たるまでの長さ
  ray(o, d, max, r = 0) { let t = 0; for (let i = 0; i < 60 && t < max; i++) { const v = this.at(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t) - r; if (v < 0.02) return t; t += Math.max(v * 0.85, 0.05); } return max; }

  // サーフェスネット：格子から、なめらかな網を作る
  async mesh(mat, aoS = 1, flip = 1, job) {
    const [nx, ny, nz] = this.n, { d, min, h } = this, id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], A = nx, C = nx * ny;
    const co = [0, 1, A, A + 1, C, C + 1, C + A, C + A + 1], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    for (let k = 0; k < nz - 1; k++) {
      for (let j = 0; j < ny - 1; j++) {
        let o = j * A + k * C;
        for (let i = 0; i < nx - 1; i++, o++) {
          let m = 0; for (let c = 0; c < 8; c++) if (d[o + co[c]] > 0) m |= 1 << c;
          if (m === 0 || m === 255) continue;
          let x = 0, y = 0, z = 0, n = 0;
          for (let e = 0; e < 12; e++) {
            const a = E[e][0], b = E[e][1]; if ((m >> a & 1) === (m >> b & 1)) continue;
            const va = d[o + co[a]], vb = d[o + co[b]], t = va / (va - vb);
            x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++;
          }
          id[o] = P.length / 3; P.push(min[0] + (i + x / n) * h, min[1] + (j + y / n) * h, min[2] + (k + z / n) * h);
          const s0 = d[o] > 0;
          const quad = (a, b, c, e) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; if (s0) I.push(a, b, c, a, c, e); else I.push(a, c, b, a, e, c); };
          if (j && k && s0 !== d[o + 1] > 0) quad(id[o], id[o - C], id[o - A - C], id[o - A]);
          if (i && k && s0 !== d[o + A] > 0) quad(id[o], id[o - 1], id[o - 1 - C], id[o - C]);
          if (i && j && s0 !== d[o + C] > 0) quad(id[o], id[o - A], id[o - 1 - A], id[o - 1]);
        }
        if ((j & 15) === 15) await Slice.rest(job);
      }
      await Slice.rest(job);
    }
    const N = P.length / 3, out = new Float32Array(N * 10);
    for (let v = 0; v < N; v++) {
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], g = this.grad(x, y, z, h * 0.9); let oc = 0;
      if (aoS) { let w = 1, sw = 0; for (const t of [1, 2.4, 5, 10]) { const q = t * aoS; oc += w * clamp(1 - this.at(x + g[0] * q, y + g[1] * q, z + g[2] * q) / q, 0, 1); sw += w; w *= 0.8; } oc /= sw; }
      const m = mat ? mat(x, y, z, g) : [0, 0, 0], o = v * 10;
      out[o] = x; out[o + 1] = y; out[o + 2] = z; out[o + 3] = g[0] * flip; out[o + 4] = g[1] * flip; out[o + 5] = g[2] * flip; out[o + 6] = m[0]; out[o + 7] = m[1]; out[o + 8] = m[2]; out[o + 9] = 1 - oc;
      if ((v & 511) === 0) await Slice.rest(job);
    }
    return { v: out, i: new Uint32Array(I), n: N };
  }
}

// 物（食べもの・歯など）：外側が正の式から網を作る
async function solid(f, min, max, h, mat) { const F = await new Field(f, min, max, h).build(); return F.mesh(mat, 0, 1); }
// 写真の 明るさから、凹凸の 絵（かたむき x・y と 高さ）を 作る
async function bumpOf(d, H) {
  const h = new Float32Array(H * H), o = new Uint8Array(H * H * 4); let m = 0; for (let i = 0; i < h.length; i++) { h[i] = (d[i * 4] * 0.35 + d[i * 4 + 1] * 0.5 + d[i * 4 + 2] * 0.15) / 255; m += h[i]; } m /= h.length; const q = v => v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255);
  for (let j = 0; j < H; j++) { const u = ((j + H - 1) % H) * H, w = ((j + 1) % H) * H, r = j * H; for (let i = 0; i < H; i++) { const k = (r + i) * 4; o[k] = q(0.5 + (h[r + (i + 1) % H] - h[r + (i + H - 1) % H]) * 2.2); o[k + 1] = q(0.5 + (h[w + i] - h[u + i]) * 2.2); o[k + 2] = q(0.5 + (h[r + i] - m) * 1.6); o[k + 3] = 255; } if ((j & 31) === 31) await Slice.rest(); } return o;
}
