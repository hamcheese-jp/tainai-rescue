'use strict';
// ───────── ゲーム本体：動き・当たり・カメラ・粒・画面づくり ─────────
const SAVE = 'tainai-tanken.v1';
const Save = (() => { let d = { coin: 0, finds: [], loot: {}, rides: [], went: [], germ: 0, wears: [0], wear: 0, mis: {}, best: {}, dives: 0, home: 0, shake: 1, pose: 'stand', q: 'auto', at: 0 }; try { d = Object.assign(d, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (e) { } return { d, put() { d.at = Date.now(); try { localStorage.setItem(SAVE, JSON.stringify(d)); } catch (e) { } if (window.Cloud) Cloud.later(); } }; })();

const G = {
  mode: 'boot', t: 0, W: null, p: [0, 0, 0], v: [0, 0, 0], f: [0, 0, 1], u: [0, 1, 0], body: [0, 0, 1], cam: [0, 0, -5], camF: [0, 0, 1], dist: 5, first: false, lamp: true,
  hp: 100, air: 100, irr: 0, coin: 0, loot: [], cleaned: 0, nf: 0, ents: [], dirt: [], gems: [], shots: [], wounds: [], pts: [], teeth: null, tool: null,
  wv: [null, null, null, null], df: [null, null, null, null], jaw: -0.1, jawT: -0.1, spasm: 0, shake: 0, roll: 0, gust: 0, flow: [0, 0, 0], liqY: 0, gate: 0, br: 0, brS: 0, bpm: 68, hbt: 0, hb: 0,
  key: {}, mx: 0, my: 0, stick: [0, 0], up: 0, Up: [0, 1, 0], pose: 'stand', climb: null, dash: false, act: false, cool: 0, hurtT: 0, inv: 0, drop: 0, kick: 0, ride: null, hold: false, tgt: null, fx: { red: 0, black: 1, white: 0 }, arrive: 0, seen: {}, ev: null, eat: null, sw: null, nextEat: 40, nextSw: 10, quiet: 0,
  size: 2, ground: false, gn: [0, 1, 0], hT: 1.146, airT: 0, jl: false, aimT: 0, grow: 0, squish: 0, trig: false, mis: null, wish: [0, 0, 0], wishL: 0, lookT: 9, turn: 0,
};
const HS = 1.146; // 立っているときの 腰の少し上の高さ（身長2に対して）
const mmOf = u => u * G.size / 2; // 画面の中の長さ → 本当の長さ(mm)
const mmTxt = m => m >= 0.95 ? (m < 10 ? Math.round(m * 10) / 10 : Math.round(m)) + 'mm' : m >= 0.1 ? m.toFixed(1) + 'mm' : m >= 0.01 ? m.toFixed(2) + 'mm' : m.toFixed(3) + 'mm';

// 動く壁：見た目（シェーダー）と同じ式で、当たりも動かす
const calm = (x, y, z) => { let k = 1; for (const q of Near.L) if (q.d < 90) k *= lerp(1, sstep(q.r + 0.4, q.r + 7, Math.hypot(x - q.c[0], y - q.c[1], z - q.c[2])), q.am); return k; };
function unwarp(p) {
  let [x, y, z] = p; const w = G.W, zd = w.z, cm = calm(x, y, z);
  // 下あご：下の歯から 下は まるごと 回し、上の歯との 間は のびた すき間として もどす
  if (zd.jaw && G.jaw && y < 3) { const c = Math.cos(G.jaw), s = -Math.sin(G.jaw), ry = y - zd.jaw[0], rz = z - zd.jaw[1], Y = zd.jaw[0] + ry * c - rz * s, Zz = zd.jaw[1] + ry * s + rz * c; if (Y < -4) { y = Y; z = Zz; } else { const t = Math.min(1, (3 - y) / Math.max(7 + Y - y, 0.5)); y = 3 - 7 * t; z = lerp(z, Zz, t); } }
  for (const d of G.df) { if (!d) continue; const q = (x - d.c[0]) ** 2 + (y - d.c[1]) ** 2 + (z - d.c[2]) ** 2, k = Math.exp(-q / (d.r * d.r)) * cm; x -= d.v[0] * k; y -= d.v[1] * k; z -= d.v[2] * k; } return [x, y, z, cm];
}
function waveAt(q) { let a = 0; for (const w of G.wv) { if (!w || !w.a) continue; const s = ((w.m ? Math.hypot(q[0] - w.d[0], q[1] - w.d[1], q[2] - w.d[2]) : q[0] * w.d[0] + q[1] * w.d[1] + q[2] * w.d[2]) - w.p) / w.w; a += w.a * Math.exp(-s * s); } return a * (q[3] === undefined ? calm(q[0], q[1], q[2]) : q[3]); }
// 歯：見た目と 同じ 形の式で、主人公・カメラ・針に 当てる（SOLID の 間だけ。食べものは すきまを 通す）。下の歯は あごと いっしょに 動く
let SOLID = 0; const TF = [];
function toothAt(p) {
  let b = 1e9; const j = G.W.z.jaw, c = Math.cos(G.jaw), s = Math.sin(G.jaw), yy = p[1] - j[0], zz = p[2] - j[1], ly = j[0] + yy * c + zz * s, lz = j[1] - yy * s + zz * c;
  for (const t of G.teeth) {
    const x = p[0] - t.p[0], y = (t.low ? ly : p[1]) - t.p[1], z = (t.low ? lz : p[2]) - t.p[2], e = y - t.y[1] * 4, r2 = x * x + e * e + z * z; if (r2 > 130) { if (r2 < 1100) b = Math.min(b, Math.sqrt(r2) - 8.5); continue; }
    const q = t.q || (t.q = [1 / V.dot(t.x, t.x), 1 / V.dot(t.y, t.y), 1 / V.dot(t.z, t.z)]), f = TF[t.k] || (TF[t.k] = TH['tooth' + t.k]()[0]); b = Math.min(b, 0.92 * f((x * t.x[0] + y * t.x[1] + z * t.x[2]) * q[0], (x * t.y[0] + y * t.y[1] + z * t.y[2]) * q[1], (x * t.z[0] + y * t.z[1] + z * t.z[2]) * q[2]));
  } return b;
}
function free(p) { const k = Near.at(p); if (k) return k[0]; const q = unwarp(p), f = G.W.F.at(q[0], q[1], q[2]) - waveAt(q); return SOLID && G.teeth ? Math.min(f, toothAt(p)) : f; }
function wallN(p) {
  const k = Near.at(p); if (k && k[3] > 0.01) { const c = V.mad(k[1].c, k[1].n, k[2]); return V.norm(V.sub(c, p)); } const q = unwarp(p);
  if (SOLID && G.teeth) { const d = toothAt(p); if (d < G.W.F.at(q[0], q[1], q[2])) { const h = 0.12, [x, y, z] = p; return V.norm([toothAt([x + h, y, z]) - toothAt([x - h, y, z]), toothAt([x, y + h, z]) - toothAt([x, y - h, z]), toothAt([x, y, z + h]) - toothAt([x, y, z - h])]); } }
  return G.W.F.grad(q[0], q[1], q[2]); }
function rayWall(o, d, max) { let t = 0; for (let i = 0; i < 70 && t < max; i++) { const v = free(V.mad(o, d, t)); if (v < 0.03) return t; t += Math.max(v * 0.8, 0.05); } return max; }
// 足もとの向き：まわりの5点を ならす
function groundN(p, f, r, e = 0.7) { let n = [0, 0, 0]; for (const [a, b] of [[0, 0], [e, 0], [-e, 0], [0, e], [0, -e]]) n = V.add(n, wallN(V.mad(V.mad(p, f, a), r, b))); return V.len(n) < 0.3 ? wallN(p) : V.norm(n); }
const tube = p => G.W.path.near(p[0], p[1], p[2]), tdir = s => G.W.path.at(s).d;

// ── 粒 ──
function pt(ty, p, v, size, life, o) { if (G.pts.length > 720) G.pts.splice(0, 40); G.pts.push(Object.assign({ ty, p: [...p], v: [...v], s: size, l: life, m: life, a: 1, g: 0, k: 1.5, r: Math.random() }, o)); }
const burst = (ty, p, n, sp, size, life, o, dir) => { for (let i = 0; i < n; i++) { let d = V.rand(); if (dir) d = V.norm(V.mad(d, dir, 1.3)); pt(ty, V.mad(p, d, size * 0.5), V.mul(d, sp * rnd(0.3, 1)), size * rnd(0.5, 1.4), life * rnd(0.6, 1.3), o); } };
// 壁から にじみ出る しずく（だ液・胃液・粘液）：近くの 壁の点から 生まれて、たれおちる
function ooze(ty, rate, rad, size) { if (G.mode !== 'play' || Math.random() > rate / 60) return; const L = G.W.pts; for (let i = 0; i < 14; i++) { const c = pick(L), d = V.dist(c.p, G.p); if (d > rad || d < 1.5 || hgt(c.p) < liqLevel() + 1) continue; const p = warpPt(c.p), up = V.dot(c.n, G.Up); pt(ty, V.mad(p, c.n, size * 0.3), up > 0.1 ? [0, 0, 0] : V.mul(c.n, 0.4), rnd(0.5, 1.2) * size, 3.2, { g: up > 0.1 ? 0 : -9, k: 0.2, grow: up > 0.1 ? 0.03 : 0 }); return; } }
const motes = [...Array(130)].map(() => ({ p: [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)], s: rnd(0.02, 0.07), r: Math.random() }));

// ── 場所の移動 ──
Slice.soft = () => G.mode === 'play' && !G.busy && !G.starting ? Near.wt > 0.2 ? 13 : 4 : 0; // つなぎ目の 前で 待っているときは 急ぐ
async function enter(id, how, title) {
  G.busy = true; const w = await World.get(id), z = w.z; if (z.pre) z.pre(how); w.rdy = 0; await Near.prep(w, how);
  let p, d; if (z.entry && z.entry[how]) { p = z.entry[how].p; d = z.entry[how].d; } else if (how === 'back' || (id === 'ear' && how === 'drum')) { const a = w.path.at(w.path.len - (id === 'esoph' ? 24 : z.gate && !z.gate.swallow ? 20 : z.kind > 9 ? 12 : 5)); p = a.p; d = V.mul(a.d, -1); } else { p = z.start; d = z.face; } d = V.norm(d);
  const U = upOf(z), f = level(d, U, 0.75), u = V.norm(V.mad(U, f, -V.dot(U, f))); Near.clear(); settle(w, how, { p: [...p], v: V.mul(d, 2), f, u, body: [...f], upv: U, cam: V.mad(p, f, -3), camF: f, climb: null, Up: U }, title); G.fly = p === z.start && z.fly || 0; G.fast = 1; G.key0 = 0; R.adI = 0; if (G.mis) await Mission.enter(); G.busy = false;
}
// 場所を 切りかえる（待たずに すむ所だけ）
function settle(w, how, st, title) {
  const z = w.z, was = G.size; G.from2 = G.W ? G.W.id : null; G.W = w; G.how = how; G.size = z.size || 2; Object.assign(G, { shots: [], wounds: [], ents: [], pts: [], tool: null, wv: [null, null, null, null], per: 0, juice: 0.2, df: [null, null, null, null], ev: null, sw: null, eat: null, ride: null, gust: 0, spasm: 0, liqY: 0, jaw: jawRest(), jawT: jawRest(), nextEat: G.mis ? (G.mis.d.scope ? 1e9 : rnd(42, 64)) : rnd(18, 30), /* 内視鏡の ときは 食べない */ nextSw: rnd(6, 11), idleT: 0, quiet: 1.5, fly: 0, gate: 0, gateT: 0, ground: false, airT: 0, hT: HS, flow: [0, 0, 0], reflux: null, gn: st.Up }, st); UI.alert('');
  G.exits = z.exits.map(e => ({ ...e })); Liq.setup(w, G.Up); w.armed = G.exits.map(e => V.dist(e.at, G.p) > exitR(e) + 0.6); G.arrive = title === true ? 0 : 1.2; G.dirt = w.dirt; G.gems = w.gems; G.teeth = w.teeth || null; germs(w); if (z.begin) z.begin(z); UI.zone(z);
  if (title !== false) { if (!Save.d.went.includes(w.id)) { Save.d.went.push(w.id); Save.put(); } UI.title(z, was !== G.size && G.mode === 'play' ? was : 0, title === true); if (was !== G.size && title === true) Snd.shrink(was > G.size); }
}
async function stock(w) {
  const z = w.z; if (!w.pop) {
    w.pop = 1; await Things.need(['wax', 'dart', ...(z.need || [])]); w.dirt = []; w.gems = []; const far = (p, L, d) => L.every(q => V.dist(p, q.p) > d);
    if (z.dirt.teeth) { await Things.need(['tooth0', 'tooth1', 'tooth2', 'tooth3']); w.teeth = teethOf(z); const T = w.teeth.filter(t => !t.low), L = w.teeth.filter(t => t.low); for (let i = 0; i < z.dirt.n; i++) { const t = i % 2 ? pick(T) : pick(L); w.dirt.push({ p: V.mad(V.mad(t.p, t.y, rnd(0.5, 2)), t.z, t.k > 1 ? 3.6 : 2.6), n: t.z, s: rnd(...z.dirt.size), low: t.low, q: Q.rand(), left: 1 }); } }
    else for (const c of w.pts) { if (w.dirt.length >= z.dirt.n) break; if (z.dirt.ok(...c.p, c.n) && far(c.p, w.dirt, 6)) w.dirt.push({ p: V.mad(c.p, c.n, 0.1), n: c.n, s: rnd(...z.dirt.size), q: Q.rand(), left: 1 }); }
    for (const k of z.loot) { if (Math.random() < 0.12) continue; const c = w.pts.find(c => z.lootOk(...c.p, c.n) && far(c.p, w.gems, 8) && far(c.p, w.dirt, 3) && !c.used); if (!c) continue; c.used = 1; await Things.get(k); const y = Math.abs(c.n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = V.norm(V.cross(y, c.n)); w.gems.push({ k, p: V.mad(c.p, c.n, LOOT[k][2] * 0.55), n: c.n, x, y: V.cross(c.n, x), sp: rnd(TAU) }); }
  }
  if (z.germ) await Things.need([z.germK || 'germ']); if (z.kind < 3) await Things.need(['grommet', 'swab']); if (z.kind === 3) await Things.need(['finger']);
}
function germs(w) { const z = w.z, gk = z.germK || 'germ'; for (let i = 0; i < (z.germ || 0); i++) { const c = pick(w.pts), g = food(gk, V.mad(c.p, c.n, 1.6), V.mul(V.rand(), 1.5), gk === 'germ' ? rnd(0.45, 0.62) : rnd(0.5, 0.8), { life: 1e9, ctl: germStep, noride: true, germ: 1, h: pick(w.pts) }); if (free(g.p) < 0.8) g.p = V.mad(g.p, wallN(g.p), 1); } }
// 歯をならべる：前歯から奥歯へ、すき間なく
function teethOf(z) {
  const out = []; for (const low of [0, 1]) {
    const P = new Path(low ? z.L : z.U, 1), W = low ? [5.6, 6.2, 7, 7.2, 7.4, 11, 10.6] : [8.8, 6.8, 7.8, 7.2, 7, 10.6, 10], K = [0, 0, 1, 2, 2, 3, 3], N = [8.4, 8.4, 7.4, 7.4, 7.4, 10.6, 10.6], sum = W.reduce((a, b) => a + b), sc = (P.len / 2 - 1) / sum;
    for (const s of [-1, 1]) { let a = 0; W.forEach((w, i) => { const m = P.at(P.len / 2 + s * (a + w / 2) * sc); a += w; const y = [0, low ? 1 : -1, 0], x = V.norm([m.d[0], 0, m.d[2]]), zz = V.cross(x, y), o = V.dot(zz, [m.p[0], 0, m.p[2] - 45]) < 0 ? -1 : 1, q = [m.p[0], m.p[1] + (low ? 3.1 : -3.3), m.p[2]]; const S1 = w * sc / N[i] * 1.03; out.push({ low, k: K[i], p: q, x: V.mul(x, o * S1), y: V.mul(y, i === 1 ? 0.92 : 1), z: V.mul(zz, o * (K[i] > 1 ? 1 : 0.95)), tilt: rnd(-0.05, 0.05) }); }); }
  } return out;
}
const jawRest = () => G.mis && G.mis.d.scope ? -0.22 : -0.10; // 口の ひらきぐあい（内視鏡の ときは 器具で あけておく）
const jawPt = (p, zz = G.W.z, a = G.jaw) => { const j = zz.jaw, c = Math.cos(a), s = Math.sin(a), y = p[1] - j[0], z = p[2] - j[1]; return [p[0], j[0] + y * c - z * s, j[1] + y * s + z * c]; };

// ── 傷つく・おこらせる ──
function hurt(n, why) { if (G.inv > 0 || G.mode !== 'play') return; G.hp -= n; G.inv = 0.9; G.fx.red = Math.min(1, 0.45 + n / 30); G.shake = Math.max(G.shake, 0.4); Snd.hurt(); G.why = why; if (G.hp <= 0) { G.hp = 0; finish('lost'); } }
function annoy(n) { G.irr = clamp(G.irr + n, 0, 100); if (n >= 3) G.quiet = 3; }

// ── 針 ──
function fire() {
  if (G.cool > 0 || G.mode !== 'play' || G.hold) return; const tl = Mission.tool(), med = tl && tl.tool === 'dart' ? tl : null; if (tl && !med) return; G.cool = med ? 0.32 : 0.55; Hero.recoil = 1; G.aimT = 1.6; const o = Hero.muzzle || G.p; const hit = rayWall(G.cam, G.camF, 90); let tg = Mission.aim('dart') || V.mad(G.cam, G.camF, Math.max(hit, G.dist + 1)); let d = V.norm(V.sub(tg, o)); if (V.dot(d, G.camF) < 0.1) d = G.camF; G.shots.push({ p: [...o], d, l: 1.6, med }); Snd.shot(); if (!G.W.z.air) burst(1, o, 7, 6, 0.12, 0.9, { g: 3 }); if (!G.ground) G.v = V.mad(G.v, d, med ? -1 : -3.5);
}
function stepShots(dt) {
  SOLID = 1;
  for (const s of G.shots) {
    s.l -= dt; if (s.stuck) { s.l -= dt; continue; } let left = 95 * dt; while (left > 0 && !s.stuck) {
      const st = Math.min(left, 0.35); left -= st; s.p = V.mad(s.p, s.d, st);
      for (const e of G.ents) { if (s.med && e.soft && !e.germ && !e.chase) continue; if (V.dist(e.p, s.p) < e.r * e.s + 0.25) { s.stuck = 1; s.l = 0.1; hitFood(e, s); break; } } if (s.stuck) break;
      if (G.mis && Mission.hit(s.p)) { s.stuck = 1; s.l = 0.35; Snd.pop2(); burst(3, s.p, 6, 4, 0.18, 0.8, { k: 2, g: 0 }); break; } const T = G.tool; if (T && T.hit && T.hit(s.p)) { s.stuck = 1; s.l = 0.2; Snd.stab(); T.pain && T.pain(); break; }
      if (free(s.p) < 0.02) { s.stuck = 1; s.l = 2.4; hitWall(s); }
    }
  } G.shots = G.shots.filter(s => s.l > 0); SOLID = 0;
}
function hitWall(s) {
  if (s.med) { Snd.noise(0, 0.08, 'lowpass', 900, 300, 1, 0.3, 0.002); burst(3, s.p, 5, 3, 0.14, 0.7, { k: 2, g: -4 }); annoy(2.5); return; }
  const q = unwarp(s.p), n = wallN(s.p), tooth = G.teeth && nearTooth(s.p, 5); if (tooth || G.W.z.m(q[0], q[1], q[2], n)[2] > 0.85) { Snd.clink(); burst(5, s.p, 8, 8, 0.06, 0.6, { g: -20 }, n); annoy(5); return; }
  const m = G.W.z.m(q[0], q[1], q[2], n); Snd.stab(); G.wounds.push({ p: q, a: 0.02, n }); if (G.wounds.length > 12) G.wounds.shift(); burst(2, V.mad(s.p, n, 0.15), 16, 7, 0.13, 1.5, { g: G.W.z.air ? -16 : -1, k: G.W.z.air ? 0.8 : 3 }, n); if (!G.W.z.air) burst(2, s.p, 8, 2, 0.35, 3, { g: 0, k: 3, a: 0.4 }, n);
  G.shake = Math.max(G.shake, 0.35); G.spasm = Math.max(G.spasm, 0.45); annoy(m[2] > 0.6 ? 12 : 20); const d = V.dist(s.p, G.p); if (d < 7) G.v = V.mad(G.v, n, 5); UI.say(pick(['いたっ！', 'ん？ なにか チクッとした', 'いてて…', 'なんだ！？']), 1.6); if (!G.said1) { G.said1 = 1; UI.msg('攻撃すると 宿主が いらいらする。ためすぎると 暴れだす'); }
}
function nearTooth(p, r) { let b = null, bd = r; for (const t of G.teeth) { const c = V.mad(t.low ? jawPt(t.p) : t.p, t.y, 4), d = V.dist(p, c); if (d < bd) { bd = d; b = t; } } return b; }
// 体に わるい細菌：ただよいながら 逃げる。針で やっつけると 宿主が 楽になる
function germStep(e, dt) { const d = V.sub(e.h.p, e.p), l = V.len(d); if (l < 4 || Math.random() < dt * 0.15) e.h = pick(G.W.pts); let w = V.mul(d, 2.4 / (l || 1)); const a = V.sub(e.p, G.p), m = V.len(a); if (m < 8) w = V.mad(w, a, 4.5 / m); const f = free(e.p); if (f < 1.6) w = V.mad(w, wallN(e.p), (1.6 - f) * 3); e.v = V.lerp(e.v, w, Math.min(1, dt * 2)); e.w = V.mul(e.v, 0.5); }
function hitFood(e, s) {
  if (e.germ) { e.dead = 1; Snd.pop2(); burst(9, e.p, 16, 6, 0.3, 1.2, { k: 2, g: 0 }); G.coin += 8; UI.pop('+8'); Snd.coin(); Save.d.germ++; Save.put(); G.irr = Math.max(0, G.irr - 12); UI.msg('細菌を やっつけた。宿主の 体が 少し 楽になった'); return; }
  if (e.wbc) { Snd.stab(); e.stun = 1.6; e.v = V.mul(s.d, 16); burst(4, e.p, 8, 5, 0.25, 0.9, { k: 3 }); return; }
  Snd.stab(); burst(5, e.p, 22, 9, 0.22, 1.6, { g: -9 }); e.s *= 0.72; e.v = V.mad(e.v, s.d, 7); e.w = V.mul(V.rand(), 6); if (e.s < 0.5) { e.dead = 1; if (G.ride === e) G.ride = null; G.coin += 3; UI.pop('+3'); } }

// ── 食べもの・流れてくる物 ──
function food(k, p, v, s = 1, o) { const e = Object.assign({ k, p: [...p], v: [...v], q: Q.rand(), w: V.mul(V.rand(), rnd(0.5, 2.5)), r: FOODR[k] || 2, s, t: 0, life: 60 }, o); G.ents.push(e); return e; }
function stepEnts(dt) {
  const z = G.W.z, ly = liqLevel(); for (const e of G.ents) {
    e.t += dt; const R0 = e.r * e.s * 0.72, wet = z.liq && hgt(e.p) < ly; let g = e.g === undefined ? (z.air ? -26 : -2) : e.g; if (e.ctl) { e.ctl(e, dt); } else {
      if (wet) { g = clamp((ly - hgt(e.p) - R0 * 0.2) * 9, -2, 14); e.v = V.mul(e.v, Math.exp(-dt * 2.6)); if (!e.splash) { e.splash = 1; const vu = V.dot(e.v, G.Up); if (vu < -8) { Snd.splash(clamp(-vu / 30, 0.3, 1)); burst(3, V.mad(e.p, G.Up, ly - hgt(e.p)), 26, 15, 0.45, 1.4, { g: -26, k: 0.4 }, V.mul(G.Up, 1.4)); G.slosh = 1.2; } } } else e.v = V.mul(e.v, Math.exp(-dt * (z.air ? 0.4 : 1.8)));
      e.v = V.mad(e.v, G.Up, g * dt); const fl = flowAt(e.p); e.v = V.mad(e.v, V.sub(fl, e.v), Math.min(1, dt * (z.air ? 0.5 : 2.2) * (V.len(fl) > 1 ? 1 : 0)));
    }
    e.p = V.mad(e.p, e.v, dt); if (!e.ghost) { const d = free(e.p); if (d < R0) { const n = wallN(e.p); e.p = V.mad(e.p, n, (R0 - d) * 0.8); const vn = V.dot(e.v, n); if (vn < 0) { e.v = V.mad(e.v, n, -vn * 1.25); e.v = V.mul(e.v, 1 - Math.min(0.9, dt * 3)); e.w = V.mul(V.cross(n, e.v), 1 / Math.max(R0, 1)); if (vn < -9 && !e.thud) { e.thud = 1; Snd.noise(0, 0.15, 'lowpass', 300, 80, 1, 0.4); } } } }
    const wl = V.len(e.w); if (wl > 0.01) e.q = Q.norm(Q.mul(Q.axis(e.w, wl * dt), e.q)); if (z.liq && z.liq.acid && wet) { e.s *= 1 - dt * 0.006; if (Math.random() < dt * 5) pt(1, V.mad(e.p, V.rand(), e.r * 0.9), V.mul(G.Up, 4), rnd(0.12, 0.4), 1.6, { g: 6 }); }
    // 人にぶつかる
    if (G.ride !== e && G.mode === 'play' && !e.soft) { const d = V.sub(G.p, e.p), l = V.len(d), m = e.r * e.s * 0.86 + 0.4; if (l < m) { const n = V.mul(d, 1 / (l || 1)); G.p = V.mad(G.p, n, (m - l)); const rv = V.dot(V.sub(e.v, G.v), n); if (rv > 0) { G.v = V.mad(G.v, n, rv * 1.1); if (rv > 17 && G.size > 1) hurt(clamp(rv * 0.45, 6, 18), FNAME[e.k] + 'に ぶつかった'); } } }
    if (e.t > e.life) e.dead = 1;
  } G.ents = G.ents.filter(e => !e.dead); if (G.ride && G.ride.dead) G.ride = null;
}

const wetAt = p => swims(G.W.z) || hgt(p) < liqLevel();
// ── 流れ（息・せき・のみこみ・ぜん動） ──
function flowAt(p) {
  const z = G.W.z; if (z.still && !G.gust) return G.flow; const n = tube(p), d = tdir(n.s); let k = G.gust; if (z.wind) k += z.wind * G.br * (0.6 + G.irr / 160); if (z.drift) k += z.drift; const edge = clamp(free(p) / 2.2, 0.15, 1); let f = V.mul(d, k * edge); if (z.esc) f = V.mad(f, d, -z.esc * (1 - edge)); f = V.add(f, G.flow); if (z.sink && !wetAt(p)) f = V.mad(f, [0, -1, 0], z.sink);
  if (z.field) f = V.add(f, z.field(p));
  for (let i = 1; i < 4; i++) { const w = G.wv[i]; if (!w || !w.push) continue; const s = ((w.m ? V.dist(p, w.d) : V.dot(p, w.d)) - w.p) / w.w; if (Math.abs(s) < 2.2) f = V.mad(f, w.m ? V.norm(V.sub(w.d, p)) : w.d, w.push * Math.exp(-(s - 0.7) * (s - 0.7))); } return f;
}

// 心臓の 1拍。0.8秒の拍なら 縮むのは 約0.27秒、のこりは ゆるんで 血を ためる（OpenStax 19.3）。
// hb：動脈の 脈の波（切れこみの あとの 小さな山まで）、s：左心室の 縮みぐあい、out・fill：血が 出る・入る いきおい、mv・av：僧帽弁・大動脈弁の ひらき
const BEAT = { s: 0, out: 0, fill: 0, mv: 1, av: 0 };
function beat() {
  const T = 60 / G.bpm, t = G.hbt * T, es = Math.min(0.30, T * 0.48), u = t / es, k = Math.min(1, (T - es) / 0.5), a = es + 0.06 * k, b = a + 0.18 * k, c = T - 0.13 * k, hump = (x, p, q) => x > p && x < q ? Math.sin((x - p) / (q - p) * Math.PI) : 0;
  G.hb = Math.exp(-(((G.hbt - 0.11) / 0.07) ** 2)) + 0.32 * Math.exp(-(((G.hbt - 0.43) / 0.08) ** 2));
  BEAT.s = sstep(0.16, 0.95, u) * (1 - 0.78 * sstep(a, b, t) - 0.22 * sstep(c, T, t)); BEAT.out = hump(u, 0.14, 1); BEAT.fill = hump(t, a, b + 0.05 * k) + 0.55 * hump(t, c - 0.03 * k, T);
  BEAT.mv = Math.max(sstep(0.05, 0, t), sstep(es + 0.04 * k, es + 0.09 * k, t) * (1 - 0.45 * sstep(b, b + 0.08, t) * sstep(c, c - 0.08, t))); BEAT.av = sstep(0.12, 0.26, u) * sstep(1.08, 0.94, u);
}

// ── 1コマ進める ──
function step(dt) {
  G.t += dt; const z = G.W.z, play = G.mode === 'play'; for (const k of ['cool', 'inv', 'arrive', 'quiet']) G[k] = Math.max(0, G[k] - dt); G.fx.red = Math.max(0, G.fx.red - dt * 1.3); G.shake = Math.max(0, G.shake - dt * 1.4); G.spasm = Math.max(0, G.spasm - dt * 0.5); G.drop = Math.max(0, G.drop - dt * 0.12); G.slosh = Math.max(0, (G.slosh || 0) - dt * 0.4); for (const w of G.wounds) { w.a += dt; if (play && w.a < 14 && Math.random() < dt * (z.air ? 1.5 : 7) * (0.4 + G.hb) * (1 - w.a / 14)) { const p = warpPt(w.p); if (!z.air) pt(9, V.mad(p, w.n || [0, 1, 0], 0.15), V.mul(w.n || [0, 1, 0], 1.2), rnd(0.5, 0.9), 3.4, { k: 1.4, a: 1, grow: 0.45 }); else if (V.dot(w.n || G.Up, G.Up) < 0.35) pt(2, V.mad(p, G.Up, -Math.min(w.a * 0.5, 3)), [0, 0, 0], rnd(0.10, 0.22), 1.6, { g: -16, k: 0.2 }); } }
  Near.step(dt); // 宿主の体：息と脈
  const per = lerp(4.6, 2.4, G.irr / 100); G.brS += dt / per * TAU; G.br = G.holdBreath > 0 ? G.br * 0.9 : Math.sin(G.brS) * (0.8 + 0.2 * Math.sin(G.brS * 0.37)); G.holdBreath = Math.max(0, (G.holdBreath || 0) - dt); G.bpm = lerp(G.bpm, 66 + G.irr * 0.75 + (G.ev ? 25 : 0), dt * 0.6); G.hbt += dt * G.bpm / 60; if (G.hbt > 1) { G.hbt -= 1; if (G.mode !== 'boot') Snd.heart(lerp(0.35, 1.1, G.irr / 100)); } beat(); 
  if (play && G.fly > 0) { G.fly -= dt; const q = tube(G.p), a = G.W.path.at(Math.min(q.s + 1.5, G.W.path.len)), d = V.norm(V.add(V.mul(a.d, 3), V.sub(a.p, G.p))); G.v = V.lerp(G.v, V.add(V.mul(d, 31), [0, 3 * Math.sin(G.fly * 2.4), 0]), Math.min(1, dt * 9)); } // 息に のって 入る
  G.nt = Math.max(0, (G.nt || 0) - dt); SOLID = G.nt > 0 ? 0 : 1; look(dt, play); const { mode, vis, up, face, r, ix, wet, wind } = move(dt, play);
  let q = V.mad(G.p, G.v, dt); for (let i = 0; i < 3; i++) { const d = free(q), rr = 0.36; if (d < rr) { const n = wallN(q); q = V.mad(q, n, Math.min(rr - d, 0.8)); const vn = V.dot(G.v, n); if (vn < 0) { G.v = V.mad(G.v, n, -vn); if (vn < -15 && wind > 22 && play) { hurt(clamp(-vn * 0.32, 4, 16), '壁に たたきつけられた'); annoy(3); } } } }
  SOLID = 0; const F = G.W.F; if (!Near.at(q)) for (let i = 0; i < 3; i++) q[i] = clamp(q[i], F.min[i] + 0.4, F.max[i] - 0.4); G.p = q; if (G.show) { G.p = V.mad(G.show.p || (G.show.p = q), G.u, 0.14 * Math.sin(G.t * 1.1)); G.v = V.mad(V.mul(flowAt(G.p), 0.6), G.f, 3.2); } // 題字の 画面：流れの 中で 同じ所に いる
  if (face) G.body = V.norm(V.lerp(G.body, face, Math.min(1, dt * (mode === 'walk' || mode === 'climb' ? 11 : 5)))); else if (mode === 'ride' || mode === 'hold') G.body = V.norm(V.lerp(G.body, G.f, Math.min(1, dt * 4)));
  G.upv = V.norm(V.lerp(G.upv || up, up, Math.min(1, dt * 14))); let bf = G.body; if (mode !== 'swim' && mode !== 'climb' && mode !== 'hold') { bf = V.sub(bf, V.mul(G.upv, V.dot(bf, G.upv))); bf = V.len(bf) < 0.05 ? V.norm(V.cross(r, G.upv)) : V.norm(bf); }
  if (play) {
    if (hgt(G.p) < liqLevel()) { const acid = z.liq && z.liq.acid || G.reflux != null; if (acid) { G.burn = (G.burn || 0) + dt; if (G.burn > 1) { G.burn = 0; G.inv = 0; hurt(4, '胃酸に とけた'); UI.msg('胃酸で 服が とけていく！ 液から 出て'); } } G.air -= dt * 1.1; if (Math.random() < dt * 4) bub(); } else { G.burn = 0; G.air = clamp(G.air + (z.thin ? -z.thin : z.air ? 5 : -0.75) * dt, 0, 100); if (G.air < 25 && G.t - (G.airm || -99) > 20) { G.airm = G.t; UI.msg(z.size && z.size < 1 ? '息が 苦しい。赤血球に さわると 酸素を もらえる' : '息が 苦しい。空気の ある所へ'); } } if (!z.air && Math.random() < dt * 2.2) bub(); if (G.air <= 0) { G.air = 0; G.suf = (G.suf || 0) + dt; if (G.suf > 1) { G.suf = 0; G.inv = 0; hurt(5, '息が つづかなくなった'); } }
    if (G.quiet <= 0 && !G.ev) G.irr = Math.max(0, G.irr - dt * 1.6); exits(dt); finds(); gems();
  }
  Host.step(dt); if (z.live) z.live(dt, z); G.grow *= Math.exp(-dt * 2.6); stepEnts(dt); stepShots(dt); Mission.step(dt); G.jaw += (G.jawT - G.jaw) * Math.min(1, dt * 13);
  // 粒
  for (const a of G.pts) { a.l -= dt; const fl2 = a.k > 0 && a.ty !== 8 ? flowAt(a.p) : [0, 0, 0]; a.v = V.mad(a.v, V.sub(fl2, a.v), Math.min(1, dt * a.k)); a.v = V.mad(a.v, G.Up, a.g * dt); a.p = V.mad(a.p, a.v, dt); if (a.g < -5 && free(a.p) < 0.03) { a.v = [0, 0, 0]; a.g = 0; a.k = 0; a.l = Math.min(a.l, 1.2); } if (a.grow) a.s += a.grow * dt; } G.pts = G.pts.filter(a => a.l > 0);
  camera(dt); G.kind = mode; if (G.show) Hero.ph = showNow()[6] + 0.30 * Math.sin(G.t * 0.9); Hero.pose({ p: G.p, f: bf, u: mode === 'swim' ? G.u : G.upv, aim: G.f, aimT: Math.min(1, G.aimT * 2.5), sp: vis, mode, roll: mode === 'swim' ? clamp(-ix * 0.35, -0.4, 0.4) : 0, act: G.cleaning ? 'clean' : '' }, G.t, dt); Hero.dirt = lerp(Hero.dirt, G.wounds.length ? 0.35 : mode === 'swim' ? 0.2 : 0, dt * 0.2);
  Snd.tick({ wind: clamp(Math.abs(z.wind ? G.br * 0.16 : 0) + Math.abs(G.gust) / 90 + V.len(G.v) / 160, 0, 1), water: (z.kind >= 8 ? 0.35 : 0.08) + (wet ? 0.4 : 0), gas: Math.sin(G.t * 1.55) * (play ? 1 : 0.4), gas2: Math.cos(G.t * 1.55) < 0 });
}
function bub() { if (Hero.mouth) { pt(1, V.mad(Hero.mouth, V.rand(), 0.06), V.mad(V.mul(G.Up, 3), V.rand(), 1), rnd(0.05, 0.22), rnd(1, 2.4), { g: 7, k: 2 }); if (Math.random() < 0.3) Snd.bubble(); } }

// ── 手のとどく物をえらぶ：そうじ > のる > つかまる ──
function pickTarget(dt) {
  const mt = G.mis ? Mission.near() : null; let t = null, bd = 2.1; for (const d of G.dirt) { if (d.left <= 0) continue; const p = d.low ? jawPt(d.p) : d.p, l = V.dist(p, G.p) - d.s; if (l < bd) { bd = l; t = { k: 'clean', d, p }; } }
  if (mt) t = mt; if (!t && !G.ride) { bd = 1.7; for (const e of G.ents) { const l = V.dist(e.p, G.p) - e.r * e.s; if (l < bd && !e.noride && !e.germ && !e.wbc) { bd = l; t = { k: 'ride', e, p: e.p }; } } }
  if (!t && !G.ride && free(G.p) < 1.6) t = { k: 'hold' }; if (G.ride) t = { k: 'off' }; G.tgt = t; const on = G.act; G.cleaning = false;
  if (on && t && t.k === 'clean') { G.cleaning = true; G.v = V.mul(G.v, Math.exp(-dt * 8)); const d = t.d; d.left -= dt / (0.7 + d.s * 0.55); if (Math.random() < dt * 9) { Snd.scrub(); burst(5, t.p, 2, 3, 0.14, 1.1, { g: G.W.z.air ? -9 : -1 }, d.n); } if (d.left <= 0) { G.cleaned++; const c = 5 + Math.round(d.s * 3); G.coin += c; UI.pop('+' + c); Snd.coin(); annoy(-14); G.quiet = 0; burst(5, t.p, 14, 5, 0.2, 1.2, { g: -7 }, d.n); UI.msg(`${G.W.z.dirt.name}を きれいにした。宿主は すっきりしている`); } }
  if (on && !G.wasAct) { if (t && t.k === 'ride') { G.ride = t.e; t.e.up = V.norm(V.lerp(V.norm(V.sub(G.p, t.e.p)), G.gn, 0.5)); G.act = false; G.rideOff = false; if (t.e.k === 'rbc') { G.air = 100; Snd.breath(); } Snd.noise(0, 0.12, 'lowpass', 600, 200, 1, 0.4); UI.msg(t.e.k === 'rbc' ? '赤血球に のった！ 酸素を わけてもらって 息が もどった' : `${FNAME[t.e.k] || t.e.nm}に のった！`); if (!Save.d.rides.includes(t.e.k)) { Save.d.rides.push(t.e.k); Save.put(); G.coin += 20; UI.pop('+20'); Snd.coin(); } } else if (G.ride) { G.v = V.mad(G.ride.v, G.ride.up, 6); G.ride = null; G.act = false; } }
  G.hold = !!(on && t && t.k === 'hold') || (G.hold && on && free(G.p) < 2); G.wasAct = on;
}
function gems() { for (const g of G.gems) { if (g.got) continue; if (V.dist(g.p, G.p) < LOOT[g.k][2] + 1.8) { g.got = 1; const [n, c] = LOOT[g.k]; G.loot.push(g.k); G.coin += c; Snd.coin(); Snd.find(); UI.pop('+' + c); UI.msg(`宝を見つけた：${n}`); Save.d.loot[g.k] = (Save.d.loot[g.k] || 0) + 1; Save.put(); burst(8, g.p, 14, 5, 0.3, 0.9, { k: 2 }); } else if (V.dist(g.p, G.p) < 26 && Math.random() < 0.012) pt(8, V.mad(g.p, V.rand(), LOOT[g.k][2] * 0.8), [0, 0, 0], rnd(0.3, 0.6), 0.6, { k: 0 }); } }
function finds() { const z = G.W.z; z.finds.forEach((f, i) => { const id = G.W.id + i; if (G.seen[id] || V.dist(f.p, G.p) > f.r || rayBlocked(f.p)) return; G.seen[id] = 1; G.nf++; const nw = !Save.d.finds.includes(id); if (nw) { Save.d.finds.push(id); Save.put(); G.coin += 10; } UI.card(f, nw); Snd.find(); }); }
function rayBlocked(p) { const d = V.sub(p, G.p), l = V.len(d); return l > 3 && rayWall(G.p, V.mul(d, 1 / l), l) < l - 5; }

function exits(dt) {
  const z = G.W.z; if (z.out && !G.busy) { const s = V.dot(V.sub(G.p, z.out.p), z.out.a); if (s < -(z.outAt || 9.2) && G.arrive <= 0 || (s < -7 && V.dot(G.v, z.out.a) < -25) || (s < -3.5 && !swims(z) && !G.ground && !G.climb && G.airT > 1 && V.dot(G.v, G.Up) < -8 && G.arrive <= 0) /* くちびるの 外で 下へ 落ちた */) { finish(G.ev ? G.ev.name : G.W.id === 'skin' ? 'sweat' : 'out'); return; } }
  const g = z.gate; if (g && G.gate < 0.4) { const d = V.dist(g.p, G.p); if (d < g.w + 3.5 && (G.key.w || G.stick[1] > 0.3) && G.t - (G.gm || -9) > 7) { G.gm = G.t; UI.msg(g.msg); } }
  if (!G.busy && Near.gate(dt)) return; if (G.arrive > 0 || G.busy) return; const A = G.W.armed || []; G.exits.forEach((e, i) => { if (G.busy || e.to !== 'end') return; const d = V.dist(e.at, G.p), R0 = exitR(e); if (!A[i]) { if (d > R0 + 1) A[i] = true; return; } if (d < R0) go(e.to, e.in, e); });
}
// つぎに 目ざす所：任務なら 目標、自由なら いちばん近い 新しい場所への道
function navGoal() { if (G.mis) return Mission.goal(); const z = G.W.z; let b = null, bd = 1e9; for (const e of G.exits) { const l = V.dist(e.at, G.p) + (e.back ? 400 : 0) + (Save.d.went.includes(e.to) ? 150 : 0); if (l < bd) { bd = l; b = e; } } return b ? { p: b.at, n: b.label } : null; }
// 体の外へ 出る 目じるし：歩いて 出られる 高さ（くちびるの 上など）に おく
function outPt(z) { const o = z.out, up = G.Up, q = V.mad(o.p, o.a, -(z.outAt || 9) - 0.6); if (swims(z) || Math.abs(V.dot(up, o.a)) > 0.5) return q; return V.mad(q, up, -Math.max(0, rayWall(o.p, V.mul(up, -1), 40) - 3)); }
const exitR = e => e.r + (e.r < 2 ? 0.5 : e.r < 4 ? 1.1 : 2.2);
function go(id, how, ex) { if (G.busy) return; G.busy = true; finish(ex && ex.end || 'exit'); }

// ── カメラ：後ろからついていく。壁に近いときは寄る ──
// 題字の 画面の カメラ：[横の 角度, 上下の 角度, 遠さ, 見る所の 上ずれ, 右ずれ]（横の 角度 0 は まうしろ）。ゆっくり まわりこむ
// はじめの 画面：顔が 見える 前からの カメラ。[横の角度（3.14で 真正面）, 縦, 遠さ, 見る 高さ, 横ずれ, 光の 側（顔の 向く ほう）, 泳ぐ しぐさの 位相]
const SHOW = { tall: [2.6, -0.05, 1.55, 0.74, -0.17, 1, 4.5], wide: [-2.75, -0.05, 1.4, 0.66, 1.2, -1, 4.5] }, showNow = () => SHOW[R.cv.clientWidth < R.cv.clientHeight ? 'tall' : 'wide'];
function showCam() {
  const [y0, pi, d, up, sx] = showNow(), ya = y0 + 0.07 * Math.sin(G.t * 0.21), U = G.u, F = V.norm(V.mad(G.body, U, -V.dot(G.body, U))), S = V.cross(F, U), dir = V.mad(V.mul(V.mad(V.mul(F, -Math.cos(ya)), S, Math.sin(ya)), Math.cos(pi)), U, Math.sin(pi));
  G.cam = V.mad(G.show.p || G.p, dir, d); const wd = R.cv.clientWidth / R.cv.clientHeight, u2 = up + (wd < 1 ? 0.10 * clamp((wd - 0.46) / 0.1, 0, 1) : 0); G.camF = V.norm(V.sub(V.mad(V.mad(G.show.p || G.p, U, u2), S, sx), G.cam)); G.dist = d; G.nr = 0.05; G.roll = 0; Hero.fade = 1;
}
function camera(dt) {
  if (G.show) return showCam(); SOLID = 1;
  const z = G.W.z, tight = clamp(free(G.p) * 1.5, 1.2, 9), want = G.first ? 0 : clamp(z.cam || (z.kind === 8 ? 8.5 : 5.4), 0, tight + 3), qz = G.first ? 0 : G.sq || 0, back = V.mul(G.f, -1), d = V.norm(V.mad(back, G.u, G.first ? 0 : lerp(0.10, 0.02, qz))), room = b => Math.min(want, Math.max(rayWall(b, d, want + 0.5) - 0.45, 0.25)); const b0 = G.first ? 0.45 : lerp(0.85, 0.12, qz); let bh = b0;
  // 天井や 壁の すぐそばでは、カメラの 支点を 頭の上から 体の まん中へ 下げる（支点が 壁に 当たって カメラが 主人公に くっつくのを ふせぐ。見る先も いっしょに 下げて、向きは かえない）
  if (!G.first) { let h = 0, m = -9; for (let i = 0; i < 5; i++) { const q = bh * (1 - i / 4), f = free(V.mad(G.p, G.u, q)); if (f > (G.kind === 'swim' ? 0.45 : 0.3)) { h = q; break; } if (f > m) { m = f; h = q; } } G.bh = G.fast || G.bh == null ? h : lerp(G.bh, h, Math.min(1, dt * (h < G.bh ? 10 : 2.5))); bh = G.bh; } let base = V.mad(G.p, G.u, bh);
  // うしろの 坂に ふさがれて 主人公に くっつきすぎる ときは、カメラを まっすぐ 上へ ずらす（向きは かえない・いちど 上げたら しばらく そのまま＝画面酔いを さけるため）
  { let k = G.lk || 0; if (!G.ground || G.first || qz > 0.3 || want < 3) k = 0; else { const b = room(base), hi = Math.min(1.5, rayWall(base, G.u, 2.4) - 0.7); if (hi < 0.6) k = 0; else if (!k) { if (b < 2.6 && room(V.mad(base, G.u, hi)) > b + 0.8) { k = hi; G.lt = 0; } } else { k = Math.min(k, hi); G.lt = b > 3.6 ? G.lt + dt : 0; if (G.lt > 0.8) k = 0; } } G.lk = k; G.lift = lerp(G.lift || 0, k, G.fast ? 1 : Math.min(1, dt * 2.5)); base = V.mad(base, G.u, G.lift); }
  let L = want; if (L > 0.1) L = Math.min(L, room(base)); if (free(base) < 0.15) L = Math.min(L, 0.6); if (G.mis) L = Mission.camL(base, d, L); G.dist += (L - G.dist) * Math.min(1, dt * (L < G.dist ? 14 : 3)); if (G.fast) { G.dist = L; G.fast = 0; }
  let c = V.mad(base, d, G.dist); if (G.first) c = V.mad(c, G.f, 0.25); const fr = free(c); if (fr < 0.28) c = V.mad(c, wallN(c), 0.28 - fr); G.nr = clamp((fr < 0.28 ? free(c) : fr) * 0.5, 0.025, 0.1); /* せまい所では、すぐ前の 壁が 切れて 外が 見えないように */ const s = Math.min(1.2, G.shake * G.shake) * [0, 0.45, 0.9][Save.d.shake], T = G.t * 31; G.cam = [c[0] + Math.sin(T) * s * 0.35, c[1] + Math.sin(T * 1.37 + 2) * s * 0.35, c[2] + Math.sin(T * 0.83 + 4) * s * 0.35]; const look = V.mad(V.mad(G.p, G.u, G.first ? 0.45 : lerp(0.55, 0.1, qz) + G.lift * 0.7 + bh - b0), G.f, 14); G.camF = V.norm(V.sub(look, G.cam)); if (s > 0.001) G.camF = V.norm(V.mad(G.camF, [Math.sin(T * 0.9), Math.sin(T * 1.1), Math.sin(T * 0.7)], s * 0.05));
  Hero.fade = G.first ? 0 : clamp((G.dist - 0.7) / 0.9, 0, 1); G.roll = 0; SOLID = 0;
}

