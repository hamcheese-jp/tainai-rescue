'use strict';
// ───────── 形づくりの 計算係：体の中の場所を、画面とは別の スレッドで 作る ─────────
const touch = /touch=1/.test(location.search);
// 形づくりに 要らない物は、名前だけ 置いておく
const blank = () => new Proxy(function () { }, { get: (t, k) => k in t ? t[k] : t[k] = blank() }), Host = blank(), Snd = blank(), ENDS = blank(), G = blank(), UI = blank(), Hero = blank(), Mission = blank();
const V9 = (location.search.match(/[?&](v=\w+)/) || [])[1]; importScripts(...['util', 'sdf', 'world', 'things', 'organs'].map(f => f + '.js' + (V9 ? '?' + V9 : '')));
Slice.rest = async () => { };
onmessage = async (e) => {
  const id = e.data; try {
    const g = await shapeOf(Z[id]), pack = c => { const m = new Map(); for (const [k, a] of c) m.set(k, new Float32Array(a)); return m; }, { d, n, h, min, max } = g.F;
    postMessage({ id, F: { d, n, h, min, max }, m: g.m, cells: g.cells.map(pack), pts: g.pts }, [d.buffer, g.m.v.buffer, g.m.i.buffer]);
  } catch (x) { postMessage({ id, err: String(x && x.stack || x) }); }
};
