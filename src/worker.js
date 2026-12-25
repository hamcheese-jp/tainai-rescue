'use strict';
// ───────── 裏かたの 計算係：体の中の場所・物の形・体の表面の絵を、画面とは別の スレッドで 用意する ─────────
const touch = /touch=1/.test(location.search);
// 形づくりに 要らない物は、名前だけ 置いておく
const blank = () => new Proxy(function () { }, { get: (t, k) => k in t ? t[k] : t[k] = blank() }), Host = blank(), Snd = blank(), ENDS = blank(), G = blank(), UI = blank(), Hero = blank(), Mission = blank();
const V9 = (location.search.match(/[?&](v=\w+)/) || [])[1]; importScripts(...['util', 'sdf', 'world', 'things', 'organs', 'ports', 'move'].map(f => f + '.js' + (V9 ? '?' + V9 : '')));
Slice.rest = async () => { };
// たくさんの 小さな 配列は 1つに つないで わたす（受けとる 画面の側を 止めないため）
const pack = c => { const K = new Int32Array(c.size), N = new Int32Array(c.size); let n = 0, i = 0; for (const a of c.values()) n += a.length; const D = new Float32Array(n); n = 0; for (const [k, a] of c) { K[i] = k; N[i++] = a.length; D.set(a, n); n += a.length; } return [K, N, D]; };
onmessage = async (e) => {
  const q = e.data; try {
    if (q.th) { const g = await shapeTh(q.th, q.q); postMessage({ v: g.v, i: g.i, n: g.n }, [g.v.buffer, g.i.buffer]); return; }
    if (q.ph) { const p = await picture(q.ph); postMessage(p, [p.c.buffer, p.b.buffer]); return; }
    const g = await shapeOf(Z[q.id]), { d, n, h, min, max } = g.F, cells = g.cells.map(pack), pts = new Float32Array(g.pts.flatMap(p => [...p.p, ...p.n, p.ao]));
    postMessage({ F: { d, n, h, min, max }, m: g.m, cells, pts, liqs: g.liqs }, [d.buffer, g.m.v.buffer, g.m.i.buffer, g.m.ch.buffer, pts.buffer, ...cells.flat().map(a => a.buffer)]);
  } catch (x) { postMessage({ err: String(x && x.stack || x) }); }
};
// 写真の絵：点の色と、凹凸の 絵
async function picture(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('picture ' + r.status); const im = await createImageBitmap(await r.blob()), N = im.width, H = N >> 1, cv = new OffscreenCanvas(N, N), x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const c = x.getImageData(0, 0, N, N).data; x.drawImage(im, 0, 0, H, H); const b = await bumpOf(x.getImageData(0, 0, H, H).data, H); return { N, H, c: new Uint8Array(c.buffer), b };
}
