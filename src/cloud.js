'use strict';
// ───────── クラウドセーブ（GAS）と、ホーム画面に置く ─────────
window.Cloud = (() => {
  const KEY = 'tainai-tanken.cloud', PAT = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/, C = window.TAINAI || {}, local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), api = local && !/[?&]cloud=1/.test(location.search) ? '' : C.api || '';
  let st = { id: '', at: 0 }, tm = 0, busy = false, dirty = false, msg = '', pwa = null, ask = ''; try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };
  // まぎらわしい字（0 O 1 I）は 使わない
  const make = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(12)); return [0, 4, 8].map(o => [...r.slice(o, o + 4)].map(x => A[x % 32]).join('')).join('-'); };
  const call = async (fn, args, alive) => { const r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn, args }), redirect: 'follow', keepalive: !!alive }); const j = await r.json(); if (!j.ok) throw new Error(j.error || 'server'); return j.r; };
  const stars = d => Object.values(d.mis || {}).reduce((a, b) => a + (+b || 0), 0), any = d => stars(d) > 0 || (d.finds || []).length > 0 || d.coin > 0;
  // 2つの 記録を 合わせる：★や 見つけた物は 多いほう、コインと 服は 新しいほうを もとに
  const merge = (a, b) => {
    const n = (b.at || 0) > (a.at || 0) ? b : a, o = n === b ? a : b, r = Object.assign({}, o, n), uni = k => [...new Set([...(a[k] || []), ...(b[k] || [])])], mx = (x, y, f) => { const q = Object.assign({}, x); for (const k in y || {}) q[k] = q[k] === undefined ? y[k] : f(q[k], y[k]); return q; };
    for (const k of ['finds', 'rides', 'went', 'wears']) r[k] = uni(k); r.loot = mx(a.loot, b.loot, Math.max); r.mis = mx(a.mis, b.mis, Math.max); r.best = mx(a.best, b.best, Math.min); for (const k of ['germ', 'dives', 'home']) r[k] = Math.max(a[k] || 0, b[k] || 0); return r;
  };
  const okSave = d => d && typeof d === 'object' && !Array.isArray(d) && Number.isFinite(d.coin) && ['finds', 'rides', 'went', 'wears'].every(k => Array.isArray(d[k])) && ['loot', 'mis', 'best'].every(k => d[k] && typeof d[k] === 'object');
  const apply = d => { const q = Save.d.q, m = Save.d.mute; Object.assign(Save.d, merge(Save.d, d)); Save.d.q = q; Save.d.mute = m; if (!OUTFIT[Save.d.wear]) Save.d.wear = 0; try { localStorage.setItem(SAVE, JSON.stringify(Save.d)); } catch (e) { } if (G.mode === 'title') UI.menu(); };
  const pull = async id => { const r = await call('cloudLoad', [id]); if (!r) return false; const d = JSON.parse(r.json); if (!okSave(d)) throw new Error('データを 読めません'); apply(d); return true; };
  const push = async alive => {
    if (!api || busy || !any(Save.d)) return; if (!st.id) { st.id = make(); keep(); } busy = true; dirty = false; clearTimeout(tm);
    try { const r = await call('cloudSave', [st.id, JSON.stringify(Save.d)], alive); if (r.rejected) { await pull(st.id); dirty = true; } st.at = r.savedAt || Date.now(); msg = ''; keep(); } catch (e) { dirty = true; msg = 'いまは 電波か サーバーに つながらない。記録は この端末に 残っている'; } busy = false; if (dirty) { clearTimeout(tm); tm = setTimeout(push, 120000); } show();
  };
  const show = () => { const e = document.getElementById('cl-st'); if (e) e.textContent = line(); };
  const line = () => msg || (busy ? 'つないでいます…' : st.at ? '最後の 保存 ' + new Date(st.at).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '任務を なおすと 自動で 保存される');
  const link = async id => { busy = true; msg = ''; show(); let ok = false; try { ok = await pull(id); if (ok) { st.id = id; st.at = Date.now(); keep(); dirty = true; } else msg = 'その IDの 記録は 見つからない'; } catch (e) { msg = 'つながらなかった。少し 待って もう一度'; } busy = false; if (ok) { msg = '記録を 読みこんだ'; clearTimeout(tm); tm = setTimeout(push, 3000); } return ok; };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pwa = e; }); addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && dirty) push(true); });
  const alone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, web = !local && location.protocol === 'https:' && !!document.querySelector('link[rel=manifest]');
  return {
    merge, make, okSave, get st() { return st; },
    later() { if (!api) return; dirty = true; clearTimeout(tm); tm = setTimeout(push, 8000); },
    async boot() { const p = new URLSearchParams(location.search), q = (p.get('id') || '').toUpperCase(); if (q) try { history.replaceState(null, '', location.pathname); } catch (e) { } if (!api) return; if (PAT.test(q) && q !== st.id) { if (!any(Save.d)) await link(q); else { ask = q; UI.panel(`<h2>記録を 読みこみますか</h2><p>引継ぎID ${q} の 記録を、この端末の 記録に 合わせます。</p><div class="row"><button data-do="cl-yes">読みこむ</button><button class="go" data-do="close">やめる</button></div>`); } } else if (st.id) { try { await pull(st.id); } catch (e) { } } },
    html() {
      let h = ''; if (api) h += `<h3>クラウドセーブ</h3><p class="note" id="cl-st">${line()}</p>${st.id ? `<p>引継ぎID <b class="nw" id="cl-id">${st.id}</b></p><div class="row"><button data-do="cl-copy">IDを コピー</button><button data-do="cl-save">いま 保存</button></div>` : ''}<p class="note">ほかの 端末で 続けるときは、そちらで この IDを 入れる。IDを 知っている人は 記録を 読めるので、人に 見せないこと。</p><div class="row cl"><input id="cl-in" maxlength="14" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX" aria-label="引継ぎID"><button data-do="cl-link">読みこむ</button></div>`;
      if (web && !alone()) h += `<h3>アプリとして 使う</h3>${pwa ? '<div class="row"><button data-do="pwa">ホーム画面に 置く</button></div>' : `<p class="note">${/iPhone|iPad/.test(navigator.userAgent) ? 'Safari の 共有ボタン（四角に 上むきの 矢印）から「ホーム画面に追加」を えらぶ。' : 'ブラウザの メニューから「ホーム画面に追加」または「アプリをインストール」を えらぶ。'}</p>`}`; return h;
    },
    async act(k) {
      if (k === 'cl-copy') { try { await navigator.clipboard.writeText(st.id); msg = 'コピーした'; } catch (e) { msg = 'コピーできなかった。IDを 書きとめて'; } show(); msg = ''; } if (k === 'cl-save') { await push(); }
      if (k === 'cl-link') { const v = document.getElementById('cl-in').value.trim().toUpperCase(); if (!PAT.test(v)) { msg = 'IDは「XXXX-XXXX-XXXX」の 形で 入れる'; show(); msg = ''; return; } await link(v); UI.set(); msg = ''; } if (k === 'cl-yes') { const id = ask; ask = ''; await link(id); UI.set(); msg = ''; }
      if (k === 'pwa' && pwa) { pwa.prompt(); await pwa.userChoice; pwa = null; UI.set(); }
    },
  };
})();
