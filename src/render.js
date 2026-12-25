'use strict';
// ───────── 描画（WebGL2）：影 → 本番(HDR) → ぼかし → 明るさ合わせ → 仕上げ ─────────
const R = {
  gl: null, P: {}, T: {}, scale: 0.8, ms: 4, shadowSize: 1024, w: 0, h: 0, fine: true, adI: 0,

  init(cv) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    this.cv = cv; this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear'); this.par = gl.getExtension('KHR_parallel_shader_compile');
    if (!this.hdr) throw new Error('hdr');
    this.vao0 = gl.createVertexArray();
    this.pt = { vao: gl.createVertexArray(), buf: gl.createBuffer(), max: 900 }; this.pt.data = new Float32Array(this.pt.max * 8);
    gl.bindVertexArray(this.pt.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.pt.buf); gl.bufferData(gl.ARRAY_BUFFER, this.pt.data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    // 液面の網
    const n = 48, g = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) g.push(i / n * 2 - 1, 0, j / n * 2 - 1, 0, 1, 0, 0, 0, 0, 1); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
    this.liq = this.mesh({ v: new Float32Array(g), i: new Uint32Array(ix) });
    gl.bindVertexArray(null);
  },

  // まず全部を組み立て始め、あとで結果を受けとる（同時に組み立てられるので早い）
  async programs(tick) {
    const gl = this.gl, L = [['world', 'worldV', 'worldF'], ['worldP', 'worldV', 'worldPF'], ['shWorld', 'shWorldV', 'shF'], ['str', 'strV', 'strF'], ['shStr', 'shStrV', 'shF'], ['obj', 'objV', 'objF'], ['objP', 'objV', 'objPF'], ['shObj', 'shObjV', 'shF'], ['cel', 'celV', 'objF'], ['shCel', 'shCelV', 'shF'], ['div', 'divV', 'divF'], ['shDiv', 'shDivV', 'shF'], ['pt', 'ptV', 'ptF'], ['liq', 'liqV', 'liqF'], ['sky', 'fsV', 'skyF'], ['down', 'fsV', 'downF'], ['blur', 'fsV', 'blurF'], ['ad', 'fsV', 'adF'], ['comp', 'fsV', 'compF']];
    const go = L.map(([n, v, f]) => { const p = gl.createProgram(), a = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((t, i) => { const s = gl.createShader(t); gl.shaderSource(s, SH[i ? f : v]); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); return { n, p, a }; });
    let done = 0;
    for (const { n, p, a } of go) {
      while (this.par && !gl.getProgramParameter(p, this.par.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 12));
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(n + ': ' + a.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(p));
      const u = {}, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < k; i++) { const x = gl.getActiveUniform(p, i); u[x.name.replace('[0]', '')] = { l: gl.getUniformLocation(p, x.name), t: x.type }; }
      this.P[n] = { p, u }; tick && tick(++done / L.length); await Slice.next();
    }
  },
  set(P, o) {
    const gl = this.gl;
    for (const k in o) {
      const x = P.u[k]; if (!x) continue; const v = o[k];
      switch (x.t) {
        case gl.FLOAT: gl.uniform1f(x.l, v); break; case gl.INT: gl.uniform1i(x.l, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(x.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(x.l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(x.l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(x.l, false, v); break;
      }
    }
  },
  tex(P, name, unit, target, t) { const x = P.u[name]; if (!x) return; const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, t); gl.uniform1i(x.l, unit); },
  use(n) { const P = this.P[n]; this.gl.useProgram(P.p); return P; },

  mesh(m) { // 位置3・向き3・材料4（骨つきは さらに 番号4・重み4）
    const gl = this.gl, vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), st = m.skin ? 72 : 40; gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW);
    const A = [[0, 3, 0], [1, 3, 12], [2, 4, 24]]; if (m.skin) A.push([3, 4, 40], [4, 4, 56]); for (const [l, n, o] of A) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, st, o); }
    gl.bindVertexArray(null); return { vao, vb, ib, st, n: m.i.length, free() { gl.deleteVertexArray(vao); gl.deleteBuffer(vb); gl.deleteBuffer(ib); } };
  },
  // たくさんの細胞（赤血球など）：同じ網を、場所と向きを変えて一度に描く
  inst(m, cap) {
    const gl = this.gl, vao = gl.createVertexArray(), nb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); for (const [l, n, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, m.st, o); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
    gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, cap * 32, gl.DYNAMIC_DRAW); for (let l = 3; l < 5; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 3) * 16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null);
    return { vao, n: m.n, cap, count: 0, data: new Float32Array(cap * 8), upload(c) { this.count = c; if (c) { gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, c * 8); } }, free() { gl.deleteVertexArray(vao); gl.deleteBuffer(nb); } };
  },
  // 毛・絨毛：1本の形（先は丸い／とがる）と、並べる場所
  strands(sides, segs, prof, cap) {
    const gl = this.gl, v = [], ix = []; for (let j = 0; j <= segs; j++) { const t = j / segs, r = prof(t); for (let i = 0; i < sides; i++) { const a = i / sides * TAU; v.push(Math.cos(a) * r, t, Math.sin(a) * r); } }
    for (let j = 0; j < segs; j++) for (let i = 0; i < sides; i++) { const a = j * sides + i, b = j * sides + (i + 1) % sides; ix.push(a, b, a + sides, b, b + sides, a + sides); }
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), nb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, cap * 32, gl.DYNAMIC_DRAW);
    for (let l = 1; l < 3; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 1) * 16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null);
    return { vao, n: ix.length, nb, cap, count: 0, upload(a, c) { this.count = c; if (!c) return; gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a, 0, c * 8); }, free() { gl.deleteVertexArray(vao); gl.deleteBuffer(vb); gl.deleteBuffer(ib); gl.deleteBuffer(nb); } };
  },

  // むら・細胞・血管の絵（写真は使わず、その場で計算する）
  async textures(tick) {
    const gl = this.gl, N = 64;
    const up3 = (d) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_3D, t); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, N, N, N, 0, gl.RGBA, gl.FLOAT, d); gl.generateMipmap(gl.TEXTURE_3D); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
    const grad = (v, g) => { const d = new Float32Array(N * N * N * 4), at = (x, y, z) => v[(x & 63) + ((y & 63) << 6) + ((z & 63) << 12)]; for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) { d[o * 4] = (at(x + 1, y, z) - at(x - 1, y, z)) * g; d[o * 4 + 1] = (at(x, y + 1, z) - at(x, y - 1, z)) * g; d[o * 4 + 2] = (at(x, y, z + 1) - at(x, y, z - 1)) * g; d[o * 4 + 3] = v[o]; } return d; };
    const a = new Float32Array(N * N * N); for (let z = 0, o = 0; z < N; z++) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) a[o] = (NZ(x / 8, y / 8, z / 8, 8) + 0.5 * NZ(x / 4 + 9, y / 4, z / 4, 16) + 0.25 * NZ(x / 2, y / 2 + 5, z / 2, 32)) * 1.15; await Slice.rest(); }
    this.T.nz = up3(grad(a, 2.6)); tick && tick(0.4);
    const C = 9, r = rng(99), pt = []; for (let i = 0; i < C * C * C; i++) pt.push(r(), r(), r());
    const b = new Float32Array(N * N * N), cs = N / C; for (let z = 0, o = 0; z < N; z++) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) { const X = x / cs, Y = y / cs, Z = z / cs, xi = X | 0, yi = Y | 0, zi = Z | 0; let m = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = ((xi + i + C) % C + (yi + j + C) % C * C + (zi + k + C) % C * C * C) * 3, dx = xi + i + pt[c] - X, dy = yi + j + pt[c + 1] - Y, dz = zi + k + pt[c + 2] - Z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } b[o] = Math.sqrt(m); } await Slice.rest(); }
    this.T.ce = up3(grad(b, 2.2)); tick && tick(0.7);
    // 血管：枝分かれしながら細くなる線を描く。赤＝動脈、緑＝静脈、青＝毛細血管
    const W = 1024, cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, W); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; const q = rng(4242), gs = () => (q() + q() + q() - 1.5) * 1.2;
    const seg = (ax, ay, bx, by, w, col) => { x.strokeStyle = col; x.lineWidth = w; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const X = ax + i * W, Y = ay + j * W; if (X < -30 || Y < -30 || X > W + 30 || Y > W + 30) continue; x.beginPath(); x.moveTo(X, Y); x.lineTo(bx + i * W, by + j * W); x.stroke(); } };
    const grow = (px, py, an, w, col, step, min, br) => { let cur = 0, n = 0; while (w > min && n++ < 260) { cur = cur * 0.86 + gs() * 0.075; an += cur; const bx = px + Math.cos(an) * step, by = py + Math.sin(an) * step; seg(px, py, bx, by, w, col); px = bx; py = by; w *= 0.994; if (q() < br) { const s = q() < 0.5 ? -1 : 1, k = 0.5 + q() * 0.28; grow(px, py, an + s * (0.45 + q() * 0.6), w * k, col, step, min, br * 1.12); w *= 0.9; an -= s * 0.16; } } };
    for (let i = 0; i < 7; i++) grow(q() * W, q() * W, q() * TAU, 5.6, 'rgb(210,0,0)', 6, 0.8, 0.05);
    for (let i = 0; i < 6; i++) grow(q() * W, q() * W, q() * TAU, 8, 'rgb(0,190,0)', 7, 1.4, 0.04);
    for (let i = 0; i < 190; i++) { grow(q() * W, q() * W, q() * TAU, 1.7 + q() * 0.8, 'rgb(0,0,120)', 4, 0.75, 0.035); if (i % 30 === 0) await Slice.rest(); }
    const t = this.T.vt = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); this.vesselCanvas = cv;
    tick && tick(1);
  },

  // 写真の絵を 読みこんで、色と 凹凸の 2枚に する
  async photo(url) {
    const gl = this.gl, im = new Image(); im.src = url; await im.decode(); const N = im.naturalWidth, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const up = (src, fmt, n) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); if (n) gl.texImage2D(gl.TEXTURE_2D, 0, fmt, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, fmt, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
    const c = up(cv, gl.SRGB8_ALPHA8); await Slice.rest(); const H = N >> 1; x.drawImage(im, 0, 0, H, H); const d = x.getImageData(0, 0, H, H).data, h = new Float32Array(H * H), o = new Uint8Array(H * H * 4); let m = 0; for (let i = 0; i < h.length; i++) { h[i] = (d[i * 4] * 0.35 + d[i * 4 + 1] * 0.5 + d[i * 4 + 2] * 0.15) / 255; m += h[i]; } m /= h.length;
    for (let j = 0; j < H; j++) { const u = ((j + H - 1) % H) * H, w = ((j + 1) % H) * H, r = j * H; for (let i = 0; i < H; i++) { const k = (r + i) * 4, q = v => clamp(Math.round(v * 255), 0, 255); o[k] = q(0.5 + (h[r + (i + 1) % H] - h[r + (i + H - 1) % H]) * 2.2); o[k + 1] = q(0.5 + (h[w + i] - h[u + i]) * 2.2); o[k + 2] = q(0.5 + (h[r + i] - m) * 1.6); o[k + 3] = 255; } if ((j & 63) === 63) await Slice.rest(); }
    return { c, n: up(o, gl.RGBA8, H) };
  },
  canvasTex(cv) { const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; },
  target(w, h, fmt, filt) { const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filt], [gl.TEXTURE_MAG_FILTER, filt], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; },
  resize() {
    const gl = this.gl, dpr = Math.min(window.devicePixelRatio || 1, 2), cw = Math.max(2, Math.round(this.cv.clientWidth * dpr)), ch = Math.max(2, Math.round(this.cv.clientHeight * dpr));
    if (this.cv.width !== cw || this.cv.height !== ch) { this.cv.width = cw; this.cv.height = ch; }
    // 画面が大きくても、中の計算は決まった細かさまで
    const k = this.scale * Math.min(1, Math.sqrt(1500000 / (cw * ch))), w = Math.max(64, Math.round(cw * k)), h = Math.max(64, Math.round(ch * k)); if (w === this.w && h === this.h && this.ms === this.ms0) return; this.w = w; this.h = h; this.ms0 = this.ms;
    if (this.fb) { gl.deleteFramebuffer(this.fb); gl.deleteRenderbuffer(this.rc); gl.deleteRenderbuffer(this.rd); for (const t of [this.res, this.q1, this.q2, this.s1, this.s2]) { gl.deleteFramebuffer(t.f); gl.deleteTexture(t.t); } }
    const ms = Math.min(this.ms, gl.getParameter(gl.MAX_SAMPLES)); this.fb = gl.createFramebuffer(); this.rc = gl.createRenderbuffer(); this.rd = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.RGBA16F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.rc); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.rd);
    const F = gl.RGBA16F, L = gl.LINEAR; this.res = this.target(w, h, F, L); const q = (d) => [Math.max(8, w / d | 0), Math.max(8, h / d | 0)]; this.q1 = this.target(...q(4), F, L); this.q2 = this.target(...q(4), F, L); this.s1 = this.target(...q(16), F, L); this.s2 = this.target(...q(16), F, L);
    if (!this.ad) { this.ad = [this.target(1, 1, F, gl.NEAREST), this.target(1, 1, F, gl.NEAREST)]; for (const a of this.ad) { gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } }
    if (!this.sh) { const t = gl.createTexture(), z = this.shadowSize; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, z, z); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, L], [gl.TEXTURE_MAG_FILTER, L], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); this.sh = { t, f, z }; }
  },

  draws(sc, sh) { // sh：影の地図のとき
    const gl = this.gl, T3 = gl.TEXTURE_3D, T2 = gl.TEXTURE_2D, un = sh ? { ...sc.u, uVP: sc.u.uSm } : sc.u; let P;
    const common = (n) => { const p = this.use(n); this.set(p, un); this.tex(p, 'uNz', 0, T3, this.T.nz); this.tex(p, 'uCe', 1, T3, this.T.ce); this.tex(p, 'uVt', 2, T2, this.T.vt); if (!sh) this.tex(p, 'uSh', 3, T2, this.sh.t); return p; };
    const ph = !sh && sc.photo; P = common(sh ? 'shWorld' : ph ? 'worldP' : 'world'); if (ph) { this.set(P, { uPh: ph.u, uPhM: ph.m }); this.tex(P, 'uPhC', 4, T2, ph.c); this.tex(P, 'uPhN', 5, T2, ph.n); } if (sc.vt && !sh) this.tex(P, 'uVt', 2, T2, sc.vt); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); for (const m of sc.world) { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); } gl.disable(gl.CULL_FACE);
    if (sc.strands.length) { P = common(sh ? 'shStr' : 'str'); for (const s of sc.strands) { if (!s.m.count) continue; this.set(P, s.u); gl.bindVertexArray(s.m.vao); gl.drawElementsInstanced(gl.TRIANGLES, s.m.n, gl.UNSIGNED_SHORT, 0, s.m.count); } }
    for (const f of sh || !sc.things.some(t => t.ph) ? [0] : [0, 1]) if (sc.things.length) { P = common(sh ? 'shObj' : f ? 'objP' : 'obj'); for (const t of sc.things) { if (sh ? t.noShadow : !!t.ph !== !!f) continue; if (f) { this.set(P, { uPh: t.ph.u, uPhM: t.ph.m }); this.tex(P, 'uPhC', 4, T2, t.ph.c); this.tex(P, 'uPhN', 5, T2, t.ph.n); } this.set(P, { uM: t.M, uMat: t.mat, uCol: t.col, uPm: t.pm || [0.4, 0.04, 0.3, 0.5], uBf: t.bf || [0.2, 0.4], uFade: t.fade === undefined ? 1 : t.fade }); gl.bindVertexArray(t.mesh.vao); gl.drawElements(gl.TRIANGLES, t.mesh.n, gl.UNSIGNED_INT, 0); } }
    if (sc.cells && sc.cells.length) { P = common(sh ? 'shCel' : 'cel'); for (const t of sc.cells) { if (!t.m.count) continue; this.set(P, { uMat: t.mat, uCol: t.col, uPm: t.pm || [0.4, 0.04, 0.3, 0.5], uBf: t.bf || [0.2, 0.4], uFade: 1 }); gl.bindVertexArray(t.m.vao); gl.drawElementsInstanced(gl.TRIANGLES, t.m.n, gl.UNSIGNED_INT, 0, t.m.count); } }
    if (sc.diver && !(sh && sc.diver.fade < 0.5)) { P = common(sh ? 'shDiv' : 'div'); this.set(P, { uBn: sc.diver.bones, uC: sc.diver.col, uDirt: sc.diver.dirt, uFade: sc.diver.fade }); for (const m of sc.diver.meshes) { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); } }
  },

  frame(sc) {
    this.resize(); const gl = this.gl, T2 = gl.TEXTURE_2D; gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE);
    if (sc.u.uShOn > 0.5) { for (let i = 0; i < 8; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(T2, null); } gl.bindFramebuffer(gl.FRAMEBUFFER, this.sh.f); gl.viewport(0, 0, this.sh.z, this.sh.z); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); this.draws(sc, true); gl.disable(gl.POLYGON_OFFSET_FILL); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.w, this.h); gl.clearColor(0, 0, 0, 400); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.draws(sc, false);
    { const P = this.use('sky'); gl.depthFunc(gl.LEQUAL); this.set(P, { ...sc.u, ...sc.sky }); this.tex(P, 'uNz', 0, gl.TEXTURE_3D, this.T.nz); gl.bindVertexArray(this.vao0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS); }
    gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    if (sc.liquid) { const P = this.use('liq'); this.set(P, sc.u); this.set(P, { uLqc: sc.liquid }); this.tex(P, 'uNz', 0, gl.TEXTURE_3D, this.T.nz); this.tex(P, 'uCe', 1, gl.TEXTURE_3D, this.T.ce); this.tex(P, 'uSh', 3, T2, this.sh.t); gl.bindVertexArray(this.liq.vao); gl.drawElements(gl.TRIANGLES, this.liq.n, gl.UNSIGNED_INT, 0); }
    if (sc.np) { const P = this.use('pt'); this.set(P, sc.u); this.set(P, { uPx: this.h * sc.proj11, uR: sc.camR, uU: sc.camU, uFw: sc.camF }); this.tex(P, 'uSh', 3, T2, this.sh.t); gl.bindVertexArray(this.pt.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.pt.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pt.data, 0, sc.np * 8); gl.drawArrays(gl.POINTS, 0, sc.np); }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.res.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindVertexArray(this.vao0);
    const pass = (n, dst, src, o, more) => { const P = this.use(n); gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : this.cv.width, dst ? dst.h : this.cv.height); this.tex(P, 'uS', 0, T2, src.t); more && more(P); this.set(P, o); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const { res, q1, q2, s1, s2 } = this; pass('down', q1, res, { uD: [1 / this.w, 1 / this.h] }); pass('blur', q2, q1, { uD: [1 / q1.w, 0] }); pass('blur', q1, q2, { uD: [0, 1 / q1.h] }); pass('down', s1, q1, { uD: [1 / q1.w, 1 / q1.h] }); pass('blur', s2, s1, { uD: [1.3 / s1.w, 0] }); pass('blur', s1, s2, { uD: [0, 1.3 / s1.h] });
    const A = this.ad[this.adI], B = this.ad[this.adI ^= 1]; pass('ad', B, s1, { uK: [sc.adapt, 0, 0] }, P => this.tex(P, 'uP', 1, T2, A.t));
    pass('comp', null, res, { ...sc.fx, uT: sc.u.uT % 100, uRes: [this.w, this.h, 1 / this.w, 1 / this.h] }, P => { this.tex(P, 'uB1', 1, T2, q1.t); this.tex(P, 'uB2', 2, T2, s1.t); this.tex(P, 'uAd', 3, T2, B.t); });
    gl.bindVertexArray(null);
  },
};
