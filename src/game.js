'use strict';
// ───────── ゲーム本体：動き・当たり・カメラ・粒・画面づくり ─────────
const SAVE = 'tainai-tanken.v1';
const Save = (() => { let d = { coin: 0, finds: [], loot: {}, rides: [], went: [], germ: 0, wears: [0], wear: 0, mis: {}, best: {}, dives: 0, home: 0, q: 'auto', at: 0 }; try { d = Object.assign(d, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (e) { } return { d, put() { d.at = Date.now(); try { localStorage.setItem(SAVE, JSON.stringify(d)); } catch (e) { } if (window.Cloud) Cloud.later(); } }; })();

const G = {
  mode: 'boot', t: 0, W: null, p: [0, 0, 0], v: [0, 0, 0], f: [0, 0, 1], u: [0, 1, 0], body: [0, 0, 1], cam: [0, 0, -5], camF: [0, 0, 1], dist: 5, first: false, lamp: true,
  hp: 100, air: 100, irr: 0, coin: 0, loot: [], cleaned: 0, nf: 0, ents: [], dirt: [], gems: [], shots: [], wounds: [], pts: [], teeth: null, tool: null,
  wv: [null, null], df: [null, null, null, null], jaw: -0.1, jawT: -0.1, spasm: 0, shake: 0, roll: 0, gust: 0, flow: [0, 0, 0], liqY: 0, gate: 0, br: 0, brS: 0, bpm: 68, hbt: 0, hb: 0,
  key: {}, mx: 0, my: 0, stick: [0, 0], up: 0, dash: false, act: false, cool: 0, hurtT: 0, inv: 0, drop: 0, kick: 0, ride: null, hold: false, tgt: null, fx: { red: 0, black: 1, white: 0 }, arrive: 0, seen: {}, ev: null, eat: null, sw: null, nextEat: 40, nextSw: 10, quiet: 0,
  size: 2, ground: false, gn: [0, 1, 0], hT: 1.146, airT: 0, jl: false, aimT: 0, grow: 0, squish: 0, trig: false, mis: null, wish: [0, 0, 0], wishL: 0, lookT: 9, turn: 0,
};
const HS = 1.146; // 立っているときの 腰の少し上の高さ（身長2に対して）
const mmOf = u => u * G.size / 2; // 画面の中の長さ → 本当の長さ(mm)
const mmTxt = m => m >= 0.95 ? (m < 10 ? Math.round(m * 10) / 10 : Math.round(m)) + 'mm' : m >= 0.1 ? m.toFixed(1) + 'mm' : m >= 0.01 ? m.toFixed(2) + 'mm' : m.toFixed(3) + 'mm';

// 動く壁：見た目（シェーダー）と同じ式で、当たりも動かす
function unwarp(p) {
  let [x, y, z] = p; const w = G.W, zd = w.z;
  if (zd.jaw && G.jaw) { const k = sstep(3, -4, y), a = -G.jaw * k, c = Math.cos(a), s = Math.sin(a), ry = y - zd.jaw[0], rz = z - zd.jaw[1]; y = zd.jaw[0] + ry * c - rz * s; z = zd.jaw[1] + ry * s + rz * c; }
  for (const d of G.df) { if (!d) continue; const q = (x - d.c[0]) ** 2 + (y - d.c[1]) ** 2 + (z - d.c[2]) ** 2, k = Math.exp(-q / (d.r * d.r)); x -= d.v[0] * k; y -= d.v[1] * k; z -= d.v[2] * k; } return [x, y, z];
}
function waveAt(q) { let a = 0; for (const w of G.wv) { if (!w || !w.a) continue; const s = ((w.m ? Math.hypot(q[0] - w.d[0], q[1] - w.d[1], q[2] - w.d[2]) : q[0] * w.d[0] + q[1] * w.d[1] + q[2] * w.d[2]) - w.p) / w.w; a += w.a * Math.exp(-s * s); } return a; }
function free(p) { const q = unwarp(p); return G.W.F.at(q[0], q[1], q[2]) - waveAt(q); }
function wallN(p) { const q = unwarp(p); return G.W.F.grad(q[0], q[1], q[2]); }
function rayWall(o, d, max) { let t = 0; for (let i = 0; i < 70 && t < max; i++) { const v = free(V.mad(o, d, t)); if (v < 0.03) return t; t += Math.max(v * 0.8, 0.05); } return max; }
// 足もとの向き：まわりの5点を ならす
function groundN(p, f, r, e = 0.7) { let n = [0, 0, 0]; for (const [a, b] of [[0, 0], [e, 0], [-e, 0], [0, e], [0, -e]]) n = V.add(n, wallN(V.mad(V.mad(p, f, a), r, b))); return V.len(n) < 0.3 ? wallN(p) : V.norm(n); }
// 「上」を なめらかに変え、見ている向きも いっしょに回す（壁や天井を 歩けるように）
function turnUp(t, k) { const g = G.gn; if (V.dot(g, t) < -0.86) t = V.norm(V.mad(t, V.norm(V.cross(G.f, G.u)), 1.2)); const n = V.norm(V.lerp(g, t, Math.min(1, k))); if (V.dot(n, g) > 0.9999999) return; const m = Hero.arc(g, n); G.f = V.norm(M.dir(m, G.f)); G.u = V.norm(M.dir(m, G.u)); G.body = V.norm(M.dir(m, G.body)); G.gn = n; }
const tube = p => G.W.path.near(p[0], p[1], p[2]), tdir = s => G.W.path.at(s).d;

// ── 粒 ──
function pt(ty, p, v, size, life, o) { if (G.pts.length > 720) G.pts.splice(0, 40); G.pts.push(Object.assign({ ty, p: [...p], v: [...v], s: size, l: life, m: life, a: 1, g: 0, k: 1.5, r: Math.random() }, o)); }
const burst = (ty, p, n, sp, size, life, o, dir) => { for (let i = 0; i < n; i++) { let d = V.rand(); if (dir) d = V.norm(V.mad(d, dir, 1.3)); pt(ty, V.mad(p, d, size * 0.5), V.mul(d, sp * rnd(0.3, 1)), size * rnd(0.5, 1.4), life * rnd(0.6, 1.3), o); } };
const motes = [...Array(130)].map(() => ({ p: [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)], s: rnd(0.02, 0.07), r: Math.random() }));

// ── 場所の移動 ──
async function enter(id, how, title) {
  G.busy = true; const w = await World.get(id), z = w.z, was = G.size; G.from2 = G.W ? G.W.id : null; G.W = w; G.size = z.size || 2; if (z.pre) z.pre(how); G.ents = []; G.shots = []; G.wounds = []; G.pts = []; G.tool = null; G.wv = [null, null]; G.df = [null, null, null, null]; G.ev = null; G.sw = null; G.eat = null; G.ride = null; G.gust = 0; G.spasm = 0; G.liqY = 0; G.jaw = G.jawT = -0.1; G.nextEat = rnd(18, 30); G.nextSw = rnd(6, 11); G.idleT = 0; G.quiet = 1.5;
  let p, d; if (z.entry && z.entry[how]) { p = z.entry[how].p; d = z.entry[how].d; } else if (how === 'back' || (id === 'ear' && how === 'drum')) { const a = w.path.at(w.path.len - (z.gate && !z.gate.swallow ? 20 : z.kind > 9 ? 12 : 5)); p = a.p; d = V.mul(a.d, -1); } else if (id === 'esoph' && how === 'esoph') { p = z.start; d = z.face; } else { p = z.start; d = z.face; }
  if (id === 'esoph' && how === 'back') { const a = w.path.at(w.path.len - 24); p = a.p; d = V.mul(a.d, -1); }
  G.fly = p === z.start && z.fly || 0; G.p = [...p]; G.v = V.mul(V.norm(d), 2); G.f = V.norm(d); G.body = [...G.f]; const U = z.up || [0, 1, 0]; G.u = V.norm(V.sub(U, V.mul(G.f, V.dot(U, G.f)))); G.cam = V.mad(G.p, G.f, -3); G.arrive = 1.2; G.gate = 0; G.gn = [...G.u]; G.ground = false; G.airT = 0; G.hT = HS; G.flow = [0, 0, 0]; G.reflux = null; w.armed = z.exits.map(e => V.dist(e.at, G.p) > exitR(e) + 0.6); await Cells.fill(w);
  await populate(w); if (G.mis) { await Mission.enter(); G.nextEat = rnd(42, 64); } R.adI = 0; G.fast = 1; G.busy = false; if (z.begin) z.begin(z); UI.zone(z); if (title !== false) { if (!Save.d.went.includes(id)) { Save.d.went.push(id); Save.put(); } UI.title(z, was !== G.size && G.mode === 'play' ? was : 0); if (was !== G.size) { G.grow = was > G.size ? 1 : -1; Snd.shrink(was > G.size); } }
}
async function populate(w) {
  const z = w.z; if (!w.pop) {
    w.pop = 1; await Things.need(['wax', 'dart', ...(z.need || [])]); w.dirt = []; w.gems = []; const far = (p, L, d) => L.every(q => V.dist(p, q.p) > d);
    if (z.dirt.teeth) { await Things.need(['tooth0', 'tooth1', 'tooth2', 'tooth3']); w.teeth = teethOf(z); const T = w.teeth.filter(t => !t.low), L = w.teeth.filter(t => t.low); for (let i = 0; i < z.dirt.n; i++) { const t = i % 2 ? pick(T) : pick(L); w.dirt.push({ p: V.mad(V.mad(t.p, t.y, rnd(0.5, 2)), t.z, t.k > 1 ? 3.6 : 2.6), n: t.z, s: rnd(...z.dirt.size), low: t.low, q: Q.rand(), left: 1 }); } }
    else for (const c of w.pts) { if (w.dirt.length >= z.dirt.n) break; if (z.dirt.ok(...c.p, c.n) && far(c.p, w.dirt, 6)) w.dirt.push({ p: V.mad(c.p, c.n, 0.1), n: c.n, s: rnd(...z.dirt.size), q: Q.rand(), left: 1 }); }
    for (const k of z.loot) { if (Math.random() < 0.12) continue; const c = w.pts.find(c => z.lootOk(...c.p, c.n) && far(c.p, w.gems, 8) && far(c.p, w.dirt, 3) && !c.used); if (!c) continue; c.used = 1; await Things.get(k); const y = Math.abs(c.n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = V.norm(V.cross(y, c.n)); w.gems.push({ k, p: V.mad(c.p, c.n, LOOT[k][2] * 0.55), n: c.n, x, y: V.cross(c.n, x), sp: rnd(TAU) }); }
  }
  if (z.germ) { const gk = z.germK || 'germ'; await Things.need([gk]); for (let i = 0; i < z.germ; i++) { const c = pick(w.pts), g = food(gk, V.mad(c.p, c.n, 1.6), V.mul(V.rand(), 1.5), gk === 'germ' ? rnd(0.45, 0.62) : rnd(0.5, 0.8), { life: 1e9, ctl: germStep, noride: true, germ: 1, h: pick(w.pts) }); if (free(g.p) < 0.8) g.p = V.mad(g.p, wallN(g.p), 1); } }
  if (z.kind === 1) await Things.need(['grommet', 'swab']); if (z.kind === 3) await Things.need(['finger']); G.dirt = w.dirt; G.gems = w.gems; G.teeth = w.teeth || null;
}
// 歯をならべる：前歯から奥歯へ、すき間なく
function teethOf(z) {
  const out = []; for (const low of [0, 1]) {
    const P = new Path(low ? z.L : z.U, 1), W = low ? [5.6, 6.2, 7, 7.2, 7.4, 11, 10.6] : [8.8, 6.8, 7.8, 7.2, 7, 10.6, 10], K = [0, 0, 1, 2, 2, 3, 3], N = [8.4, 8.4, 7.4, 7.4, 7.4, 10.6, 10.6], sum = W.reduce((a, b) => a + b), sc = (P.len / 2 - 1) / sum;
    for (const s of [-1, 1]) { let a = 0; W.forEach((w, i) => { const m = P.at(P.len / 2 + s * (a + w / 2) * sc); a += w; const y = [0, low ? 1 : -1, 0], x = V.norm([m.d[0], 0, m.d[2]]), zz = V.cross(x, y), o = V.dot(zz, [m.p[0], 0, m.p[2] - 45]) < 0 ? -1 : 1, q = [m.p[0], m.p[1] + (low ? 3.1 : -3.3), m.p[2]]; const S1 = w * sc / N[i] * 1.03; out.push({ low, k: K[i], p: q, x: V.mul(x, o * S1), y: V.mul(y, i === 1 ? 0.92 : 1), z: V.mul(zz, o * (K[i] > 1 ? 1 : 0.95)), tilt: rnd(-0.05, 0.05) }); }); }
  } return out;
}
const jawPt = p => { const j = G.W.z.jaw, c = Math.cos(G.jaw), s = Math.sin(G.jaw), y = p[1] - j[0], z = p[2] - j[1]; return [p[0], j[0] + y * c - z * s, j[1] + y * s + z * c]; };

// ── 傷つく・おこらせる ──
function hurt(n, why) { if (G.inv > 0 || G.mode !== 'play') return; G.hp -= n; G.inv = 0.9; G.fx.red = Math.min(1, 0.45 + n / 30); G.shake = Math.max(G.shake, 0.4); Snd.hurt(); G.why = why; if (G.hp <= 0) { G.hp = 0; finish('lost'); } }
function annoy(n) { G.irr = clamp(G.irr + n, 0, 100); if (n >= 3) G.quiet = 3; }

// ── 針 ──
function fire() {
  if (G.cool > 0 || G.mode !== 'play' || G.hold) return; const tl = Mission.tool(), med = tl && tl.tool === 'dart' ? tl : null; if (tl && !med) return; G.cool = med ? 0.32 : 0.55; Hero.recoil = 1; G.aimT = 1.6; const o = Hero.muzzle || G.p; const hit = rayWall(G.cam, G.camF, 90); let tg = Mission.aim('dart') || V.mad(G.cam, G.camF, Math.max(hit, G.dist + 1)); let d = V.norm(V.sub(tg, o)); if (V.dot(d, G.camF) < 0.1) d = G.camF; G.shots.push({ p: [...o], d, l: 1.6, med }); Snd.shot(); if (!G.W.z.air) burst(1, o, 7, 6, 0.12, 0.9, { g: 3 }); if (!G.ground) G.v = V.mad(G.v, d, med ? -1 : -3.5);
}
function stepShots(dt) {
  for (const s of G.shots) {
    s.l -= dt; if (s.stuck) { s.l -= dt; continue; } let left = 95 * dt; while (left > 0 && !s.stuck) {
      const st = Math.min(left, 0.35); left -= st; s.p = V.mad(s.p, s.d, st);
      for (const e of G.ents) { if (s.med && e.soft && !e.germ && !e.chase) continue; if (V.dist(e.p, s.p) < e.r * e.s + 0.25) { s.stuck = 1; s.l = 0.1; hitFood(e, s); break; } } if (s.stuck) break;
      if (G.mis && Mission.hit(s.p)) { s.stuck = 1; s.l = 0.35; Snd.pop2(); burst(3, s.p, 6, 4, 0.18, 0.8, { k: 2, g: 0 }); break; } const T = G.tool; if (T && T.hit && T.hit(s.p)) { s.stuck = 1; s.l = 0.2; Snd.stab(); T.pain && T.pain(); break; }
      if (free(s.p) < 0.02) { s.stuck = 1; s.l = 2.4; hitWall(s); }
    }
  } G.shots = G.shots.filter(s => s.l > 0);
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
    e.t += dt; const R0 = e.r * e.s * 0.72, wet = z.liq && e.p[1] < ly; let g = e.g === undefined ? (z.air ? -26 : -2) : e.g; if (e.ctl) { e.ctl(e, dt); } else {
      if (wet) { g = clamp((ly - e.p[1] - R0 * 0.2) * 9, -2, 14); e.v = V.mul(e.v, Math.exp(-dt * 2.6)); if (!e.splash) { e.splash = 1; if (e.v[1] < -8) { Snd.splash(clamp(-e.v[1] / 30, 0.3, 1)); burst(z.liq.acid ? 3 : 3, [e.p[0], ly, e.p[2]], 26, 15, 0.45, 1.4, { g: -26, k: 0.4 }, [0, 1.4, 0]); G.slosh = 1.2; } } } else e.v = V.mul(e.v, Math.exp(-dt * (z.air ? 0.4 : 1.8)));
      e.v[1] += g * dt; const fl = flowAt(e.p); e.v = V.mad(e.v, V.sub(fl, e.v), Math.min(1, dt * (z.air ? 0.5 : 2.2) * (V.len(fl) > 1 ? 1 : 0)));
    }
    e.p = V.mad(e.p, e.v, dt); if (!e.ghost) { const d = free(e.p); if (d < R0) { const n = wallN(e.p); e.p = V.mad(e.p, n, (R0 - d) * 0.8); const vn = V.dot(e.v, n); if (vn < 0) { e.v = V.mad(e.v, n, -vn * 1.25); e.v = V.mul(e.v, 1 - Math.min(0.9, dt * 3)); e.w = V.mul(V.cross(n, e.v), 1 / Math.max(R0, 1)); if (vn < -9 && !e.thud) { e.thud = 1; Snd.noise(0, 0.15, 'lowpass', 300, 80, 1, 0.4); } } } }
    const wl = V.len(e.w); if (wl > 0.01) e.q = Q.norm(Q.mul(Q.axis(e.w, wl * dt), e.q)); if (z.liq && z.liq.acid && wet) { e.s *= 1 - dt * 0.006; if (Math.random() < dt * 5) pt(1, V.mad(e.p, V.rand(), e.r * 0.9), [0, 4, 0], rnd(0.12, 0.4), 1.6, { g: 6 }); }
    // 人にぶつかる
    if (G.ride !== e && G.mode === 'play' && !e.soft) { const d = V.sub(G.p, e.p), l = V.len(d), m = e.r * e.s * 0.86 + 0.4; if (l < m) { const n = V.mul(d, 1 / (l || 1)); G.p = V.mad(G.p, n, (m - l)); const rv = V.dot(V.sub(e.v, G.v), n); if (rv > 0) { G.v = V.mad(G.v, n, rv * 1.1); if (rv > 17 && G.size > 1) hurt(clamp(rv * 0.45, 6, 18), FNAME[e.k] + 'に ぶつかった'); } } }
    if (e.t > e.life) e.dead = 1;
  } G.ents = G.ents.filter(e => !e.dead); if (G.ride && G.ride.dead) G.ride = null;
}
function liqLevel() { const l = G.W.z.liq; return G.reflux !== undefined && G.reflux !== null ? G.reflux : l ? l.y + G.liqY : -1e9; }

// ── 流れ（息・せき・のみこみ・ぜん動） ──
function flowAt(p) {
  const z = G.W.z; if (z.still && !G.gust) return G.flow; const n = tube(p), d = tdir(n.s); let k = G.gust; if (z.wind) k += z.wind * G.br * (0.6 + G.irr / 160); if (z.drift) k += z.drift; const edge = clamp(free(p) / 2.2, 0.15, 1); let f = V.mul(d, k * edge); if (z.esc) f = V.mad(f, d, -z.esc * (1 - edge)); f = V.add(f, G.flow); if (z.sink) f[1] -= z.sink;
  const w = G.wv[1]; if (w && w.push) { const s = ((w.m ? V.dist(p, w.d) : V.dot(p, w.d)) - w.p) / w.w; if (Math.abs(s) < 2.2) f = V.mad(f, w.m ? V.norm(V.sub(w.d, p)) : w.d, w.push * Math.exp(-(s - 0.7) * (s - 0.7)) * (w.m ? 1 : 1)); } return f;
}

// ── 1コマ進める ──
function step(dt) {
  G.t += dt; const z = G.W.z, play = G.mode === 'play'; for (const k of ['cool', 'inv', 'arrive', 'quiet']) G[k] = Math.max(0, G[k] - dt); G.fx.red = Math.max(0, G.fx.red - dt * 1.3); G.shake = Math.max(0, G.shake - dt * 1.4); G.spasm = Math.max(0, G.spasm - dt * 0.5); G.drop = Math.max(0, G.drop - dt * 0.12); G.slosh = Math.max(0, (G.slosh || 0) - dt * 0.4); for (const w of G.wounds) w.a += dt;
  // 宿主の体：息と脈
  const per = lerp(4.6, 2.4, G.irr / 100); G.brS += dt / per * TAU; G.br = G.holdBreath > 0 ? G.br * 0.9 : Math.sin(G.brS) * (0.8 + 0.2 * Math.sin(G.brS * 0.37)); G.holdBreath = Math.max(0, (G.holdBreath || 0) - dt); G.bpm = lerp(G.bpm, 66 + G.irr * 0.75 + (G.ev ? 25 : 0), dt * 0.6); G.hbt += dt * G.bpm / 60; if (G.hbt > 1) { G.hbt -= 1; if (G.mode !== 'boot') Snd.heart(lerp(0.35, 1.1, G.irr / 100)); } G.hb = Math.exp(-(((G.hbt - 0.08) / 0.07) ** 2)) + 0.55 * Math.exp(-(((G.hbt - 0.30) / 0.09) ** 2));
  if (play && G.fly > 0) { G.fly -= dt; G.v = V.lerp(G.v, V.add(V.mul(z.face, 31), [0, 3 * Math.sin(G.fly * 2.4), 0]), Math.min(1, dt * 9)); } // 息に のって 入る
  // 視線
  const sens = 0.0042, sx = G.stick[0], easy = play && G.lookT > 0.25 && G.stick[1] > -0.6 ? Math.sign(sx) * Math.max(0, Math.abs(sx) - 0.18) * 1.9 * dt : 0, yaw = -(G.mx) * sens - easy, pit = -(G.my) * sens; G.lookT = G.mx || G.my ? 0 : G.lookT + dt; G.mx = G.my = 0; const rt = V.cross(G.f, G.u); if (yaw || pit) { const r = V.norm(rt); G.f = V.norm(V.add(V.mad(V.mul(G.f, Math.cos(yaw)), r, -Math.sin(yaw)), [0, 0, 0])); const r2 = V.norm(V.cross(G.f, G.u)), f0 = G.f; G.f = V.norm(V.mad(V.mul(f0, Math.cos(pit)), G.u, Math.sin(pit))); const c1 = V.dot(G.f, G.gn); if (Math.abs(c1) > 0.94 && Math.abs(c1) > Math.abs(V.dot(f0, G.gn))) G.f = f0; else G.u = V.norm(V.cross(r2, G.f)); }
  if (G.turn > 0) { G.turn -= dt; const g = navGoal(); if (g) { let d = V.norm(V.sub(g.p, G.p)); const c = V.dot(d, G.gn); if (Math.abs(c) > 0.9) d = V.norm(V.mad(d, G.gn, -c * 0.6)); G.f = V.norm(V.lerp(G.f, V.dot(d, G.f) < -0.9 ? V.cross(G.f, G.u) : d, Math.min(1, dt * 7))); G.u = V.norm(V.sub(G.u, V.mul(G.f, V.dot(G.u, G.f)))); } }
  if (touch && play && G.ground && G.lookT > 1 && G.stick[1] > 0.3) { const c = V.dot(G.f, G.gn); G.f = V.norm(V.mad(G.f, G.gn, (-0.14 - c) * dt * 1.6)); }
  { const U = G.gn, c = V.dot(U, G.f), t = V.sub(U, V.mul(G.f, c)), l = V.len(t); if (l > 0.12) G.u = V.norm(V.lerp(G.u, V.mul(t, 1 / l), Math.min(1, dt * 5 * l))); G.u = V.norm(V.sub(G.u, V.mul(G.f, V.dot(G.u, G.f)))); }
  // 動く
  const r = V.cross(G.f, G.u), K = G.key; let ix = G.stick[0] + (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), iy = G.stick[1] + (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0), iz = G.up + (K[' '] ? 1 : 0) - (K.control || K.q ? 1 : 0); if (!play) ix = iy = iz = 0; const il = Math.hypot(ix, iy, iz); if (il > 1) { ix /= il; iy /= il; iz /= il; } if (G.trig && play) fire();
  const fast = (G.dash || K.shift) && play, wet = !z.air || (G.p[1] < liqLevel()), big = z.big || (z.kind >= 4 && z.kind < 10 ? 1.35 : 1), U0 = z.up || [0, 1, 0], fl = flowAt(G.p), wind = V.len(fl); let wish = V.add(V.add(V.mul(r, ix), V.mul(G.f, iy)), V.mul(G.u, iz)), mode = 'walk', vis = 0, up = G.gn, face = null; G.wish = wish; G.wishL = Math.min(1, il); if (G.mis && G.mis.carry) wish = V.mul(wish, 0.85); G.aimT = Math.max(0, G.aimT - dt); if (!(iz > 0)) G.jl = false;
  if (play) pickTarget(dt); if (G.ride) { // のっている
    const e = G.ride; mode = 'ride'; G.ground = false; if (il > 0.5 && fast || !G.act && G.rideOff || iz > 0 && !G.jl) { G.ride = null; G.jl = true; G.v = V.mad(V.mad(e.v, wish, 6), e.up, 7); } else { e.up = V.norm(V.lerp(e.up, V.mad(G.u, G.f, 0.1), 0.02)); turnUp(e.up, dt * 3); up = e.up; const want = V.mad(e.p, e.up, e.r * e.s * (e.sit || 0.80) + 0.62); G.v = V.mul(V.sub(want, G.p), 1 / Math.max(dt, 0.004)); const sp = V.len(G.v), mx = V.len(e.v) + 14; if (sp > mx) G.v = V.mul(G.v, mx / sp); e.v = V.mad(e.v, wish, 9 * dt); }
  } else if (G.hold) { mode = 'hold'; const n = groundN(G.p, G.f, r), d = free(G.p); turnUp(n, dt * 6); up = G.gn; G.v = V.mul(G.v, Math.exp(-dt * 14)); G.v = V.mad(G.v, fl, 0.25 * dt); G.v = V.mad(G.v, n, (HS * 0.72 - d) * 60 * dt); if (wind > 120 && Math.random() < dt * 0.5) { G.hold = false; G.act = false; UI.msg('手が はなれた！'); } G.ground = wind < 40; }
  else if (wet) { // 泳ぐ
    mode = 'swim'; if (G.ground) { G.ground = false; } turnUp(U0, dt * 1.2); const acc = (fast ? 58 : 32) * big; G.v = V.mad(G.v, wish, acc * dt); G.v = V.mad(G.v, V.sub(fl, G.v), 1 - Math.exp(-dt * 3.6)); vis = V.len(V.sub(G.v, V.mul(fl, 0.6))); if (il > 0.1 || vis > 3) face = il > 0.1 ? V.norm(V.mad(wish, G.f, 0.25)) : V.norm(V.mad(G.f, G.v, 0.02)); up = G.u; }
  else if (G.ground) { // 歩く：どの壁でも、天井でも
    const d = free(G.p), n = groundN(G.p, G.f, r), gap = d + rayWall(G.p, n, 2.7), hw = clamp(gap * 0.5, 0.42, HS); G.hT += (hw - G.hT) * Math.min(1, dt * 9); const low = G.hT < 0.86; turnUp(n, dt * (4 + V.len(G.v) * 0.6)); const gn = G.gn;
    let fw = V.sub(G.f, V.mul(gn, V.dot(G.f, gn))); if (V.len(fw) < 0.15) fw = V.mul(G.u, -Math.sign(V.dot(G.f, gn)) || 1); fw = V.norm(fw); const rt2 = V.cross(fw, gn); let w = V.add(V.mul(rt2, ix), V.mul(fw, iy)); const wl = V.len(w); if (wl > 1) w = V.mul(w, 1 / wl); w = V.norm(V.sub(w, V.mul(n, V.dot(w, n)))); const spd = Math.min(1, wl) * (fast ? 14 : 7) * big * (low ? 0.5 : 1) * (G.squish ? 0.6 : 1), slip = V.sub(fl, V.mul(n, V.dot(fl, n))); let vt = V.mad(V.mul(w, spd), slip, 0.35 * sstep(8, 45, wind));
    G.v = V.lerp(G.v, V.mad(vt, n, (G.hT - d) * 13), 1 - Math.exp(-dt * 13)); vis = wl > 0.05 ? spd : 0; mode = low ? 'crawl' : 'walk'; up = n; if (wl > 0.05) face = w; else if (G.aimT > 0 || G.cleaning || V.dot(G.body, fw) < -0.2) face = fw;
    if (iz > 0 && !G.jl) { G.jl = true; G.ground = false; G.airT = 0; G.v = V.mad(V.mad(vt, gn, 11.5 * Math.sqrt(big)), n, 1); Snd.jump(); } else if (d > G.hT + 1.7) { G.ground = false; G.airT = 0; } else if (wind > 62 && play) { G.ground = false; G.airT = -0.4; if (G.t - (G.blm || -9) > 6) { G.blm = G.t; UI.msg('風に とばされた！ E で 壁に つかまれる'); } }
    const st = Math.floor(Hero.ph / Math.PI); if (st !== G.stp && wl > 0.05) { G.stp = st; Snd.step(z.kind, fast); if (Math.random() < 0.5) pt(3, V.mad(G.p, n, -G.hT), V.mad(V.mul(V.rand(), 1), n, 1.5), rnd(0.03, 0.09), 0.4, { g: -8 }); }
  } else { // ジャンプ・落ちる・とばされる
    mode = 'air'; G.airT += dt; const windy = wind > 14, g = (iz > 0 ? 6.5 : 18) * (windy ? 0.12 : 1) * Math.sqrt(big); G.v = V.mad(G.v, G.gn, -g * dt); G.v = V.mad(G.v, wish, (windy ? 20 : 15) * big * dt); G.v = V.mad(G.v, V.sub(fl, G.v), 1 - Math.exp(-dt * (windy ? 3 : 0.55))); face = V.norm(V.mad(G.f, G.v, 0.03)); vis = 2; const d = free(G.p); if (d < HS + 0.35 && G.airT > 0.12 && wind < 60) { const n = groundN(G.p, G.f, r, 0.4), vn = V.dot(G.v, n); if (vn < 1.5) { G.ground = true; G.hT = clamp(d, 0.5, HS); if (vn < -8) { Snd.land(); G.shake = Math.max(G.shake, Math.min(0.3, -vn * 0.012)); } } } }
  let q = V.mad(G.p, G.v, dt); for (let i = 0; i < 3; i++) { const d = free(q), rr = 0.36; if (d < rr) { const n = wallN(q); q = V.mad(q, n, Math.min(rr - d, 0.8)); const vn = V.dot(G.v, n); if (vn < 0) { G.v = V.mad(G.v, n, -vn); if (vn < -15 && wind > 22 && play) { hurt(clamp(-vn * 0.32, 4, 16), '壁に たたきつけられた'); annoy(3); } } } }
  const F = G.W.F; for (let i = 0; i < 3; i++) q[i] = clamp(q[i], F.min[i] + 0.4, F.max[i] - 0.4); G.p = q;
  if (face) G.body = V.norm(V.lerp(G.body, face, Math.min(1, dt * (mode === 'walk' ? 11 : 5)))); else if (mode === 'ride' || mode === 'hold') G.body = V.norm(V.lerp(G.body, G.f, Math.min(1, dt * 4)));
  G.upv = V.norm(V.lerp(G.upv || up, up, Math.min(1, dt * 14))); let bf = G.body; if (mode !== 'swim') { bf = V.sub(bf, V.mul(G.upv, V.dot(bf, G.upv))); bf = V.len(bf) < 0.05 ? V.norm(V.cross(r, G.upv)) : V.norm(bf); }
  if (play) {
    if (G.p[1] < liqLevel()) { const acid = z.liq && z.liq.acid || G.reflux != null; if (acid) { G.burn = (G.burn || 0) + dt; if (G.burn > 1) { G.burn = 0; G.inv = 0; hurt(4, '胃酸に とけた'); UI.msg('胃酸で 服が とけていく！ 液から 出て'); } } G.air -= dt * 1.1; if (Math.random() < dt * 4) bub(); } else { G.burn = 0; G.air = clamp(G.air + (z.thin ? -z.thin : z.air ? 5 : -0.75) * dt, 0, 100); if (G.air < 25 && G.t - (G.airm || -99) > 20) { G.airm = G.t; UI.msg(z.size && z.size < 1 ? '息が 苦しい。赤血球に さわると 酸素を もらえる' : '息が 苦しい。空気の ある所へ'); } } if (!z.air && Math.random() < dt * 2.2) bub(); if (G.air <= 0) { G.air = 0; G.suf = (G.suf || 0) + dt; if (G.suf > 1) { G.suf = 0; G.inv = 0; hurt(5, '息が つづかなくなった'); } }
    if (G.quiet <= 0 && !G.ev) G.irr = Math.max(0, G.irr - dt * 1.6); exits(dt); finds(); gems();
  }
  Host.step(dt); if (z.live) z.live(dt, z); G.grow *= Math.exp(-dt * 2.6); stepEnts(dt); stepShots(dt); Mission.step(dt); G.jaw += (G.jawT - G.jaw) * Math.min(1, dt * 13);
  // 粒
  for (const a of G.pts) { a.l -= dt; const fl2 = a.k > 0 && a.ty !== 8 ? flowAt(a.p) : [0, 0, 0]; a.v = V.mad(a.v, V.sub(fl2, a.v), Math.min(1, dt * a.k)); a.v[1] += a.g * dt; a.p = V.mad(a.p, a.v, dt); if (a.g < -5 && free(a.p) < 0.03) { a.v = [0, 0, 0]; a.g = 0; a.k = 0; a.l = Math.min(a.l, 1.2); } if (a.grow) a.s += a.grow * dt; } G.pts = G.pts.filter(a => a.l > 0);
  camera(dt); G.kind = mode; Hero.pose({ p: G.p, f: bf, u: mode === 'swim' ? G.u : G.upv, aim: G.f, aimT: Math.min(1, G.aimT * 2.5), sp: vis, mode, roll: mode === 'swim' ? clamp(-ix * 0.35, -0.4, 0.4) + G.roll * 0.4 : 0, act: G.cleaning ? 'clean' : '' }, G.t, dt); Hero.dirt = lerp(Hero.dirt, G.wounds.length ? 0.35 : mode === 'swim' ? 0.2 : 0, dt * 0.2);
  Snd.tick({ wind: clamp(Math.abs(z.wind ? G.br * 0.16 : 0) + Math.abs(G.gust) / 90 + V.len(G.v) / 160, 0, 1), water: (z.kind >= 8 ? 0.35 : 0.08) + (wet ? 0.4 : 0), gas: Math.sin(G.t * 1.55) * (play ? 1 : 0.4), gas2: Math.cos(G.t * 1.55) < 0 });
}
function bub() { if (Hero.mouth) { pt(1, V.mad(Hero.mouth, V.rand(), 0.06), V.mad([0, 3, 0], V.rand(), 1), rnd(0.05, 0.22), rnd(1, 2.4), { g: 7, k: 2 }); if (Math.random() < 0.3) Snd.bubble(); } }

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
  const z = G.W.z; if (z.out && !G.busy) { const s = V.dot(V.sub(G.p, z.out.p), z.out.a); if (s < -(z.outAt || 9.2) && G.arrive <= 0 || (s < -7 && V.dot(G.v, z.out.a) < -25)) { finish(G.ev ? G.ev.name : G.W.id === 'skin' ? 'sweat' : 'out'); return; } }
  const g = z.gate; if (g && G.gate < 0.4) { const d = V.dist(g.p, G.p); if (d < g.w + 3.5 && (G.key.w || G.stick[1] > 0.3) && G.t - (G.gm || -9) > 7) { G.gm = G.t; UI.msg(g.msg); } }
  if (G.arrive > 0 || G.busy) return; const A = G.W.armed || []; z.exits.forEach((e, i) => { if (G.busy) return; const d = V.dist(e.at, G.p), R0 = exitR(e); if (!A[i]) { if (d > R0 + 1) A[i] = true; return; } if (d < R0) go(e.to, e.in, e); });
}
// つぎに 目ざす所：任務なら 目標、自由なら いちばん近い 新しい場所への道
function navGoal() { if (G.mis) return Mission.goal(); const z = G.W.z; let b = null, bd = 1e9; for (const e of z.exits) { const l = V.dist(e.at, G.p) + (e.back ? 400 : 0) + (Save.d.went.includes(e.to) ? 150 : 0); if (l < bd) { bd = l; b = e; } } return b ? { p: b.at, n: b.label } : null; }
const exitR = e => e.r + (e.r < 2 ? 0.5 : e.r < 4 ? 1.1 : 2.2);
async function go(id, how, ex) { if (G.busy) return; G.busy = true; if (id === 'end') { finish(ex && ex.end || 'exit'); return; } if (!World.cache.has(id)) UI.wait(Z[id].name); const same = (Z[id].size || 2) === G.size, sp = same && G.ride && !G.ride.cell && G.ride.k, sc = G.ride && G.ride.s; await UI.fade(1, 420); if (G.mode === 'end') return; G.fromIrr = G.irr; await enter(id, how); if (sp && how !== 'back') { const d = V.norm(G.v), e = food(sp, V.mad(G.p, d, 1), V.mul(d, 6), sc); e.up = V.mul(d, -1); G.ride = e; } UI.fade(0, 700); }

// ── カメラ：後ろからついていく。壁に近いときは寄る ──
function camera(dt) {
  const z = G.W.z, tight = clamp(free(G.p) * 1.5, 1.2, 9), want = G.first ? 0 : clamp(z.cam || (z.kind === 8 ? 8.5 : 5.4), 0, tight + 3); const base = V.mad(G.p, G.u, G.first ? 0.45 : 0.85); let d = V.norm(V.mad(V.mul(G.f, -1), G.u, G.first ? 0 : 0.10)); let L = want; if (L > 0.1) L = Math.min(L, Math.max(rayWall(base, d, want + 0.5) - 0.45, 0.25)); if (free(base) < 0.3) L = Math.min(L, 0.6); if (G.mis) L = Mission.camL(base, d, L); G.dist += (L - G.dist) * Math.min(1, dt * (L < G.dist ? 14 : 3)); if (G.fast) { G.dist = L; G.fast = 0; }
  let c = V.mad(base, d, G.dist); if (G.first) c = V.mad(c, G.f, 0.25); const fr = free(c); if (fr < 0.28) c = V.mad(c, wallN(c), 0.28 - fr); const s = Math.min(1.2, G.shake * G.shake) * 0.9, T = G.t * 31; G.cam = [c[0] + Math.sin(T) * s * 0.35, c[1] + Math.sin(T * 1.37 + 2) * s * 0.35, c[2] + Math.sin(T * 0.83 + 4) * s * 0.35]; const look = V.mad(V.mad(G.p, G.u, G.first ? 0.45 : 0.55), G.f, 14); G.camF = V.norm(V.sub(look, G.cam)); if (s > 0.001) G.camF = V.norm(V.mad(G.camF, [Math.sin(T * 0.9), Math.sin(T * 1.1), Math.sin(T * 0.7)], s * 0.05));
  Hero.fade = G.first ? 0 : clamp((G.dist - 0.7) / 0.9, 0, 1); G.roll += ((G.rollT || 0) - G.roll) * Math.min(1, dt * 3);
}

// ── 絵の材料をまとめる ──
const DU = new Float32Array(16), DV = new Float32Array(16), WV = new Float32Array(8), WP = new Float32Array(8), WD = new Float32Array(48), SM = { near: 0.12, far: 130 };
function scene() {
  const z = G.W.z, asp = R.cv.clientWidth / Math.max(1, R.cv.clientHeight), fov = ((asp < 1 ? 78 : 62) + 34 * clamp(G.grow, -0.6, 1)) * Math.PI / 180, F = G.camF; let U = V.norm(V.sub(G.u, V.mul(F, V.dot(G.u, F)))), Rr = V.cross(F, U); const ro = G.roll; if (ro) { const a = V.mad(V.mul(U, Math.cos(ro)), Rr, Math.sin(ro)); U = a; Rr = V.cross(F, U); }
  const view = M.look(G.cam, V.add(G.cam, F), U), P = M.persp(fov, asp, 0.10, 420), VP = M.mul(P, view); G.VP = VP; const lp = Hero.lamp || G.p, ld = V.norm(V.lerp(G.f, F, 0.5)), big = z.lamp || 1; let U2 = Math.abs(ld[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]; const sm = M.mul(M.persp(1.75, 1, SM.near, SM.far), M.look(lp, V.add(lp, ld), U2));
  G.df.forEach((d, i) => { DU.set(d ? [...d.c, d.r] : [0, 0, 0, 0], i * 4); DV.set(d ? [...d.v, 0] : [0, 0, 0, 0], i * 4); }); G.wv.forEach((w, i) => { WV.set(w ? [...w.d, w.p] : [0, 0, 0, 0], i * 4); WP.set(w ? [w.w, w.a, w.m || 0, 0] : [1, 0, 0, 0], i * 4); }); WD.fill(0); G.wounds.forEach((w, i) => WD.set([...w.p, w.a], i * 4));
  const L = z.look, o = z.out, liq = z.liq, ly = liqLevel(), hasL = ly > -1e8, lc = G.reflux != null ? [0.72, 0.60, 0.20] : liq ? liq.c : [1, 1, 1], ld0 = G.reflux != null ? 0.07 : liq ? liq.d : 0, fl = G.lamp ? 1 : 0.0;
  const u = { uVP: VP, uSm: sm, uCam: G.cam, uT: G.t, uLp: lp, uLd: ld, uLcol: [1.0, 0.95, 0.86], uLs: [0.52, 0.80, 7.5 * fl * (big > 1 ? 1.5 : 1), 34 * big * big], uCl0: V.mad(V.mad(G.cam, Rr, 0.7), U, 0.8), uCs: [(G.lamp ? 1.25 : 2.2) * (big > 1 ? 1.6 : 1), 46 * big * big, 0, 0], uCcol: [1, 0.97, 0.92], uPo: o ? o.p : [0, 0, 0], uPa: o ? o.a : [0, 0, 1], uPcol: o ? o.c : [0, 0, 0], uPl: o ? o.l : 0, uAmb: z.amb, uFog: [z.fog[0], z.fog[1], z.fog[2], z.fog[3] * (1 + 3 * (G.steam || 0))], uLiq: [ly, ld0, 0, hasL ? 1 : 0], uLiqC: lc, uShOn: G.lamp && R.shadows !== false ? 1 : 0,
    uBre: [z.bre[0] * G.br, z.bre[1], G.spasm, G.hb], uWv: WV, uWp: WP, uDC: DU, uDV: DV, uJaw: z.jaw ? [G.jaw, z.jaw[0], z.jaw[1], 1] : [0, 0, 0, 0], uKind: z.kind, uA0: L.a0, uA1: L.a1, uA2: L.a2, uSkin: L.skin, uB: L.b, uF: L.f, uVs: L.vs, uWet: L.wet, uW: WD, uAng: clamp((G.irr - 35) / 65, 0, 1), uDrum: z.drum ? new Float32Array(z.drum.flat()) : new Float32Array(8), uFin: R.fine ? 1 : 0, uX: L.x || [0, 0, 0, 0], uCz: L.cz || [1, 1, 1] };
  // 毛・絨毛：カメラのまわりだけ
  const strands = []; for (const s of G.W.strands) { const m = Strand.fill(s, G.cam, F); if (m) strands.push({ m, u: { uSt: [s.s.r, 1, s.s.bend, s.s.type === 1 ? 0.5 : 0], uSway: swayOf(z), uEye: G.cam, uTouch: [...V.mad(G.p, G.gn, -0.5), s.s.type === 0 ? 0.25 : 0.55], uType: s.s.type, uC0: s.s.c0, uC1: s.s.c1 } }); }
  const things = []; const put = (mesh, M0, lk, o2) => things.push(Object.assign({ mesh, M: M0, mat: lk.mat, col: lk.col, pm: lk.pm, bf: lk.bf, ph: lk.ph && Photo.of(lk) }, o2)); const C = Things.cache;
  if (G.teeth) for (const t of G.teeth) { let p = t.p, x = t.x, y = t.y, zz = t.z; if (t.low) { p = jawPt(p); const c = Math.cos(G.jaw), s = Math.sin(G.jaw), rj = q => [q[0], q[1] * c - q[2] * s, q[1] * s + q[2] * c]; x = rj(x); y = rj(y); zz = rj(zz); } put(C['tooth' + t.k], M.basis(p, x, y, zz), LOOK.tooth); }
  for (const d of G.dirt) { if (d.left <= 0) continue; const p = d.low ? jawPt(d.p) : d.p, s = d.s * (0.35 + 0.65 * d.left); if (V.dist(p, G.cam) < 90) put(C.wax, Q.mat(d.q, p, s), LOOK.wax, { col: [...z.dirt.col, 0] }); }
  for (const g of G.gems) if (!g.got && V.dist(g.p, G.cam) < 120) put(C[g.k], M.mul(M.basis(g.p, g.x, g.n, V.cross(g.x, g.n)), M.mul(M.ry(g.sp), M.rx(0.25))), LOOK[g.k]);
  for (const e of G.ents) put(C[e.k], Q.mat(e.q, e.p, e.s), LOOK[e.k], e.tint ? { col: e.tint } : e.brown ? { col: [LOOK[e.k].col[0] * 0.75, LOOK[e.k].col[1] * 0.55, LOOK[e.k].col[2] * 0.4, LOOK[e.k].col[3]] } : null);
  for (const s of G.shots) { const y = Math.abs(s.d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = V.norm(V.cross(y, s.d)); put(C.dart, M.basis(V.mad(s.p, s.d, s.stuck ? -0.75 : -1), x, V.cross(s.d, x), s.d, 1), s.med ? { mat: 9, col: [...s.med.tint, 1.6] } : { mat: 5, col: [0.8, 0.82, 0.85, 0], pm: [0.2, 0.8, 0, 0], bf: [0, 1] }); }
  if (z.kind === 1 && C.grommet) { const n = z.drum[1].slice(0, 3), x = V.norm(V.cross([0, 1, 0], n)); put(C.grommet, M.basis(V.mad(z.hole, n, 0.05), x, V.cross(n, x), n), LOOK.grommet); } if (G.tool && G.tool.draw) G.tool.draw(put, C); if (z.draw) z.draw(put, C); if (G.mis) Mission.draw(put, C);
  // 粒
  const D = R.pt.data; let n = 0; const add = (p, s, ty, a, r0, x) => { if (n >= R.pt.max) return; const k = n++ * 8; D[k] = p[0]; D[k + 1] = p[1]; D[k + 2] = p[2]; D[k + 3] = s; D[k + 4] = ty; D[k + 5] = a; D[k + 6] = r0; D[k + 7] = x; };
  const box = (z.big || 1) > 1.4 ? 26 : 11; for (const m of motes) { const w = i => { const c = G.cam[i] + F[i] * box * 0.8; let q = m.p[i] * box + Math.sin(G.t * 0.2 + m.r * 40 + i * 2) * 0.5 + (G.drift ? G.drift[i] : 0); q = ((q - c + box) % (2 * box) + 2 * box) % (2 * box) - box + c; return q; }; const p = [w(0), w(1), w(2)]; if (free(p) > 0.05) add(p, m.s * (box > 20 ? 2 : 1) * (z.air ? 1 : 1.8), z.air ? 0 : 5, z.air ? 1 : 0.5, m.r, 0); }
  G.drift = V.mad(G.drift || [0, 0, 0], flowAt(G.p), 0.016 * 0.8); const S0 = G.pts.map(a => [a, V.dist(a.p, G.cam)]).sort((a, b) => b[1] - a[1]); for (const [a] of S0) add(a.p, a.s, a.ty, a.a * clamp(a.l / Math.min(a.m, 0.5), 0, 1), a.r, 1);
  const iv = M.id(); { const t = Math.tan(fov / 2); for (let i = 0; i < 3; i++) { iv[i] = Rr[i] * t * asp; iv[4 + i] = U[i] * t; iv[8 + i] = F[i]; iv[12 + i] = 0; } iv[15] = 1; }
  const lq = hasL && (liq || G.reflux != null) ? (G.reflux != null ? [2, 1, 12, 0.12] : [liq.q[0], liq.q[1], liq.q[2], liq.w + (G.slosh || 0) * 0.5]) : null;
  return { u, photo: Photo.of(z), vt: z.vt ? z.vt() : null, world: [G.W.gl], strands, things, diver: { bones: Hero.bones, col: Hero.col(), dirt: Hero.dirt, fade: Hero.fade, meshes: Hero.fade > 0.02 ? Hero.meshes : [] }, sky: !o ? { uIv: iv, uRoom: new Float32Array(6), uOut: 0, uOpen: [0, 0, 0, 0], uDark: [0, 0, 0] } : { uIv: iv, uRoom: new Float32Array([...V.norm(V.cross(o.a, Math.abs(o.a[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), ...V.mul(o.a, -1)]), uOut: 0.55, uOpen: [...V.norm(V.sub(V.mad(o.p, o.a, -(o.far || 6)), G.cam)), V.dot(V.sub(G.cam, o.p), o.a) < 1.5 ? 1 : 0], uDark: [z.amb[0] * 0.3, z.amb[1] * 0.3, z.amb[2] * 0.3] }, cells: Cells.frame(), liquid: lq, np: n, proj11: P[5] * 0.5, camR: Rr, camU: U, camF: F, adapt: G.fast2 ? 1 : 0.045,
    fx: { uFx: [clamp(G.fx.red + (G.hp < 30 && G.mode === 'play' ? 0.25 + 0.15 * G.hb : 0), 0, 1), G.fx.black, G.drop, G.shake], uFx2: [0, 1, G.fx.white, 0], uTint: [1.02, 1, 0.97], uKey: z.key || 0.17, uFoc: G.first ? 6 : Math.max(G.dist, 2) } };
}
function swayOf(z) { const f = flowAt(G.p), l = V.len(f), k = Math.min(0.75, l * 0.028); return [...(l > 0.01 ? V.mul(f, k / l) : [0, 0, 0]), z.air ? 0.03 : 0.12]; }

// たくさんの細胞：流れる（flow）・ただよう（free）・壁に くっつく（wall）
const Cells = {
  L: [], t: 0,
  async fill(w) {
    const old = this.L, z = w.z, out = []; if (!w.fr && z.cells) { w.fr = []; let x = null; for (let s = 0; s <= w.path.len; s++) { const a = w.path.at(s); x = V.norm(V.sub(x || (Math.abs(a.d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), V.mul(a.d, V.dot(x || (Math.abs(a.d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), a.d)))); w.fr.push([a.p, x, V.cross(a.d, x), Math.min(w.F.at(...a.p), z.rmax || 99)]); } }
    for (const c of z.cells || []) {
      const it = [], n = Math.round(c.n * (touch ? 0.6 : 1)), base = await Things.get(c.k); if (c.mode === 'flow') for (let i = 0; i < n; i++) it.push({ b: rnd(130), a: rnd(TAU), r: Math.sqrt(Math.random()) * 0.86, s: rnd(...c.size), k: rnd(0.75, 1.2), q: Q.rand(), w: V.mul(V.rand(), rnd(0.2, 1.3)) });
      else if (c.mode === 'wall') { let g = 0; while (it.length < n && g++ < n * 12) { const q = pick(w.pts), s = rnd(...c.size); if (c.ok && !c.ok(...q.p, q.n)) continue; const j = V.mul(V.rand(), s * 1.4), p = V.mad(V.add(q.p, j), q.n, s * 0.55); if (w.F.at(...p) < s * 0.2 || w.F.at(...p) > s * 1.6) continue; it.push({ p, s, q: Q.rand(), w: null }); } }
      else { const F = w.F; let g = 0; while (it.length < n && g++ < n * 60) { const p = [0, 1, 2].map(i => rnd(F.min[i], F.max[i])), s = rnd(...c.size); if (F.at(...p) < s * 1.05 || (c.ok && !c.ok(...p))) continue; it.push({ p, s, q: Q.rand(), w: V.mul(V.rand(), rnd(0.1, 0.6)) }); } }
      out.push({ c, it, m: R.inst(base, n) });
    } this.L = out; for (const o of old) o.m.free();
  },
  frame() {
    const w = G.W, dt = clamp(G.t - this.t, 0, 0.1); this.t = G.t; if (!this.L.length) return null; const cs = tube(G.cam).s - 34, res = [], P = G.p;
    for (const o of this.L) {
      const D = o.m.data, c = o.c, lk = LOOK[c.k]; let n = 0; const sp = (c.speed || 0) * (0.55 + 1.5 * G.hb) + G.gust * 0.8; for (const e of o.it) {
        let x, y, z; if (c.mode === 'flow') { e.b += sp * e.k * (1.15 - e.r * 0.6) * dt; const s = cs + ((e.b - cs) % 130 + 130) % 130; if (s < 0 || s >= w.path.len - 1) continue; const f = w.fr[s | 0], g = w.fr[(s | 0) + 1], k = s % 1, rr = Math.max(0, lerp(f[3], g[3], k) - e.s * 1.05) * e.r, a = e.a + s * 0.01, ca = Math.cos(a) * rr, sa = Math.sin(a) * rr; x = lerp(f[0][0], g[0][0], k) + f[1][0] * ca + f[2][0] * sa; y = lerp(f[0][1], g[0][1], k) + f[1][1] * ca + f[2][1] * sa; z = lerp(f[0][2], g[0][2], k) + f[1][2] * ca + f[2][2] * sa; } else { [x, y, z] = e.p; if (c.mode === 'free') { x += Math.sin(G.t * 0.7 + e.s * 90) * 0.35; y += Math.cos(G.t * 0.6 + e.s * 70) * 0.35; } }
        if (e.w) { const l = V.len(e.w); e.q = Q.norm(Q.mul(Q.axis(e.w, l * dt), e.q)); const dx = x - P[0], dy = y - P[1], dz = z - P[2], d = Math.hypot(dx, dy, dz), m = e.s + 0.75; if (d < m && d > 0.01) { const k = (m - d) / d; x += dx * k; y += dy * k; z += dz * k; } }
        const i = n++ * 8; D[i] = x; D[i + 1] = y; D[i + 2] = z; D[i + 3] = e.s; D[i + 4] = e.q[0]; D[i + 5] = e.q[1]; D[i + 6] = e.q[2]; D[i + 7] = e.q[3];
      } o.m.upload(n); res.push({ m: o.m, mat: lk.mat, col: c.col || lk.col, pm: lk.pm, bf: lk.bf });
    } return res;
  },
};
// 毛・絨毛の入れかえ
const Strand = {
  cap: { 0: 900, 1: 5200, 2: 3600, 3: 4600 }, rad: { 0: 60, 1: 15, 2: 15, 3: 24 }, m: {}, buf: new Float32Array(5200 * 8), k: 1,
  shape(t, id) { return this.m[id] || (this.m[id] = t === 0 ? R.strands(5, 9, t => 1 - 0.85 * t * t, this.cap[0]) : t === 1 ? R.strands(7, 6, t => (0.92 + 0.12 * Math.sin(t * 3)) * Math.pow(Math.max(0, 1 - Math.pow(t, 6)), 0.5) + 0.001, this.cap[1]) : t === 3 ? R.strands(5, 3, t => 0.62 + 0.4 * t - 0.5 * Math.pow(t, 9), this.cap[3]) : R.strands(6, 4, t => (1.1 - 0.75 * t) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 6))) + 0.001, this.cap[2])); },
  fill(s, c, f) {
    const ty = s.s.type, m = this.shape(ty, ty + '_' + G.W.strands.indexOf(s)), cap = this.cap[ty] * (ty ? this.k : 1) | 0, rad = this.rad[ty], key = G.W.id + G.W.strands.indexOf(s); if (s.at && V.dist(s.at, c) < 0.7 && V.dot(s.fw, f) > 0.97 && m.own === key) return m; s.at = [...c]; s.fw = [...f]; m.own = key; const b = this.buf, o = V.mad(c, f, rad * 0.45); let n = 0; const list = [], r = Math.ceil(rad / 4);
    const ix = Math.floor(o[0] / 4), iy = Math.floor(o[1] / 4), iz = Math.floor(o[2] / 4); for (let k = -r; k <= r; k++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const g = s.cells.get(ix + i + 64 + (iy + j + 64) * 128 + (iz + k + 64) * 16384); if (g) { const d = Math.hypot((ix + i + 0.5) * 4 - c[0], (iy + j + 0.5) * 4 - c[1], (iz + k + 0.5) * 4 - c[2]); const fr = ((ix + i + 0.5) * 4 - c[0]) * f[0] + ((iy + j + 0.5) * 4 - c[1]) * f[1] + ((iz + k + 0.5) * 4 - c[2]) * f[2]; if (fr > -4) list.push([d, g]); } } list.sort((a, b) => a[0] - b[0]);
    out: for (const [d, g] of list) { if (d > rad * 1.45) break; const th = ty ? clamp(1.35 - d / rad * 0.85, 0.12, 1) : 1; for (let i = 0; i < g.length; i += 8) { if (g[i + 7] > th) continue; if (n >= cap) break out; const o2 = n * 8; for (let k = 0; k < 8; k++) b[o2 + k] = g[i + k]; const dd = Math.hypot(g[i] - c[0], g[i + 1] - c[1], g[i + 2] - c[2]); if (ty) b[o2 + 3] *= sstep(rad * 1.45, rad * 1.05, dd); n++; } } m.upload(b, n); return m;
  },
};
TH.dart = () => [(x, y, z) => S.cone(x, y, z, [0, 0, 0, 0.022], [0, 0, 0.82, 0.022]) < S.cone(x, y, z, [0, 0, 0.82, 0.05], [0, 0, 1.05, 0.004]) ? S.cone(x, y, z, [0, 0, 0, 0.022], [0, 0, 0.82, 0.022]) : S.cone(x, y, z, [0, 0, 0.82, 0.05], [0, 0, 1.05, 0.004]), [-0.09, -0.09, -0.06], [0.09, 0.09, 1.1], 0.016];
