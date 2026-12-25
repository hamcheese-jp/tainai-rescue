'use strict';
// ───────── 治療の任務：患者さんのカルテ ─────────
// 事実は src の資料で確かめたもの。ゲームのために変えた所は dep に書き、画面にも出す
const SRC = {
  wax: ['AAO-HNS 耳垢栓塞の診療ガイドライン（2017）', 'https://pubmed.ncbi.nlm.nih.gov/28045591/'], epis: ['AAO-HNS 鼻出血の診療ガイドライン（2020）', 'https://pubmed.ncbi.nlm.nih.gov/31910111/'], epis2: ['AAFP 鼻血の外来診療（2018）', 'https://www.aafp.org/afp/2018/0815/p240'],
  fiss: ['奥歯のみぞのむし歯とシーラント（コクラン）', 'https://www.cochrane.org/evidence/CD001830_sealants-preventing-dental-caries-permanent-teeth'], caries: ['むし歯と再石灰化の総説', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4712139/'], bone: ['魚の骨の異物 368例（東北大学 2021）', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8370622/'], bone2: ['魚の骨のつまりの総説', 'https://link.springer.com/article/10.1186/s13017-025-00611-9'],
  nuts: ['気道異物の総説', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9716988/'], batt: ['ボタン電池の誤飲（NCPC 指針）', 'https://www.poison.org/battery/guideline'], batt2: ['ボタン電池：時間との勝負', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10158409/'],
  peri: ['ぜん動の しくみ（StatPearls）', 'https://www.ncbi.nlm.nih.gov/books/NBK556137/'],
  anis: ['アニサキス症の総説', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4566497/'], bez: ['胃石をコーラでとかす治療（系統的レビュー）', 'https://pubmed.ncbi.nlm.nih.gov/25901212/'], bez2: ['胃石の診断と治療', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4400622/'], cbd: ['総胆管結石の内視鏡治療', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3653019/'],
  polyp: ['大腸ポリープの切除（コールドスネア）', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11325874/'], tpa: ['アルテプラーゼ（StatPearls）', 'https://www.ncbi.nlm.nih.gov/books/NBK499977/'], brain: ['Time is brain—quantified（Saver 2006）', 'https://pubmed.ncbi.nlm.nih.gov/16339467/'], ie: ['感染性心内膜炎の総説', 'https://www.ncbi.nlm.nih.gov/books/NBK557641/'],
  ici: ['免疫チェックポイント阻害薬（NCI）', 'https://www.cancer.gov/about-cancer/treatment/types/immunotherapy/checkpoint-inhibitors'], ctl: ['T細胞ががん細胞をこわすしくみ', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8849291/'], hcc: ['肝がんの免疫治療 IMbrave150', 'https://pubmed.ncbi.nlm.nih.gov/34902530/'], amy: ['レカネマブとミクログリア', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12779577/'],
  tear: ['網膜剥離と裂孔の治療（NEI）', 'https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/retinal-detachment'], bst: ['膀胱結石の治療', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6983873/'], iron: ['赤芽球の鉄の取りこみ', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4424413/'], iron2: ['鉄欠乏性貧血（StatPearls）', 'https://www.ncbi.nlm.nih.gov/books/NBK448065/'], mil: ['あせも（StatPearls）', 'https://www.ncbi.nlm.nih.gov/books/NBK537176/'],
};
const toothTop = t => ({ p: V.mad(t.p, t.y, t.k > 2 ? 6.6 : 7.4), n: t.y, low: t.low }); // 奥歯の かみ合わせの みぞ（子どもの むし歯が いちばん 多い所）
const BACK = () => { const L = G.teeth.filter(t => t.low && t.k > 1); return [...L.filter(t => t.k > 2), L.find(t => t.k === 2)]; };
const flat = (o, p, k) => M.mul(basisN(p, o.n, o.s * k, o.sp), M.scl(1, 0.28, 1));
const DEP_GERM = '菌は 本当は もっと小さい。見て ねらえるように、大きく描いている。';
const MIS = [
  { id: 'wax', pose: 'stand', zone: 'ear', from: 'ear', organ: '耳', name: 'きこえない耳', who: '71歳の 男性', sym: '左の 耳だけ 音が 遠い。綿棒で そうじを していたら、急に きこえなくなった。', find: '耳あかの栓が 耳のあなを ふさいでいる（耳垢栓塞）', par: 85, pay: 60, need: ['plug', 'wax'],
    steps: [
      { t: 'やわらかくする薬を 栓に かける', tool: 'dart', tn: '薬', tint: [0.55, 0.8, 1], msg: '奥に 茶色い栓が ある。まず 薬で やわらかくしよう', make: m => [m.v = { k: 'plug', nm: '耳あかの栓', p: G.W.path.at(24).p, q: Q.axis([1, 0, 0], Math.PI / 2), s: 5.0, r: 3.9, solid: 1, fix: 1, by: 'dart', hp: 8, keep: 1, cols: o => [0.17 + 0.12 * (1 - o.hp / o.max), 0.075 + 0.07 * (1 - o.hp / o.max), 0.022, 0], on: o => burst(3, o.at, 6, 4, 0.2, 1, { g: -8 }) }] },
      { t: 'ぬるま湯で すきまから あらい流す', tool: 'beam', tn: '水', wet: 3, make: m => { m.v.hide = 1; return [{ ...m.v, hide: 0, done: 0, by: 'beam', hp: 6, keep: 0, solid: 1, shrink: 0.62, end: o => { G.shake = 0.6; for (let i = 0; i < 7; i++) food('wax', V.mad(o.at, V.rand(), 2), [rnd(-2, 2), rnd(-1, 3), rnd(-22, -12)], rnd(0.9, 1.7), { life: 5, noride: true, soft: 1, tint: [0.28, 0.13, 0.04, 0] }); burst(3, o.at, 40, 12, 0.35, 1.4, { g: -12 }, [0, 0, -1]); } }]; } },
      { t: '鼓膜に きずが ないか 見に行く', make: () => [{ k: 'none', nm: '鼓膜', p: V.mad(V.mad([-0.2, 0, 25], G.W.z.n, 1.2), [0, 1, 0], 0), by: 'see', r: 4.2 }] },
    ], why: '耳あかは 自分で 外へ 出ていくのが ふつう。綿棒は かえって 奥へ おしこんで、栓を 作ってしまう ことが ある。', how: '病院では、とかす薬・水での 洗浄・器具の どれかで 取る。綿棒を 奥まで 入れるのは すすめられていない。', src: ['wax'] },

  { id: 'epis', pose: 'stand', zone: 'nose', from: 'nose', organ: '鼻', name: 'とまらない鼻血', who: '9歳の 女の子', sym: '鼻を さわったあと、鼻血が 20分 つづいている。', find: '鼻の入口に 近い 仕切りの壁（キーゼルバッハ部位）の 細い血管が 切れた', par: 75, pay: 60,
    steps: [
      { t: '血の出る所を おさえつづける', act: 'おさえる', msg: '鼻の 仕切りの壁から 血が 出ている。そばへ 行って おさえよう', make: m => { const a = wallFrom([0.5, 13, 14], [-1, 0.05, 0]); m.v = a; return [{ k: 'none', nm: '血の出る所', ...a, by: 'hold', r: 1, reach: 2.6, hp: 6 }]; }, tick: (m, dt) => { const o = m.cur[0]; if (Math.random() < dt * 34 * (0.25 + 0.75 * o.hp / o.max)) pt(2, V.mad(o.at, o.n, 0.15), V.mad(V.mul(o.n, 5 + 7 * G.hb), V.rand(), 2), rnd(0.15, 0.4), 1.7, { g: -18, k: 0.3 }); } },
      { t: '切れた血管だけを 電気で 焼いて 止める', tool: 'beam', tn: '電気', ray: [1.2, 1.6, 3.4, 2], make: m => { const L = [[0, 0], [1.9, 1.1], [-0.6, 2.4]].map(([a, b]) => wallFrom([0.8, 13 + b, 14 + a], [-1, 0.05, 0])); return L.map((a, i) => ({ k: 'burn', nm: '切れた血管', ...a, by: 'beam', hp: 1.5, s: 0.6, r: 0.8, keep: 1, M: flat, cols: o => o.done ? [0.90, 0.84, 0.70, 0] : [0.55, 0.02, 0.02, 0] })); }, tick: (m, dt) => { for (const o of m.cur) if (!o.done && Math.random() < dt * 7) pt(2, V.mad(o.at, o.n, 0.1), V.mad(V.mul(o.n, 3 + 4 * G.hb), V.rand(), 1), rnd(0.10, 0.26), 1.4, { g: -18, k: 0.3 }); } },
    ], why: '鼻血の 約9割は、鼻の入口に 近い 仕切りの壁から 出る。ここには 細い血管が 集まっている。', how: '小鼻（鼻の 下3分の1）を しっかり つまんで 5分以上 おさえつづける。止まらないときに、出血点を さがして 焼いたり つめ物を する。', src: ['epis', 'epis2'] },

  { id: 'caries', pose: 'stand', zone: 'mouth', from: 'mouth', organ: '口', name: 'むし歯の はじまり', who: '12歳の 男の子', sym: '痛くは ないが、奥歯に 白く にごった所が ある。', find: '奥歯の みぞに たまった 歯垢の 菌が 酸を 出し、エナメル質が とけはじめている', prep: 'いすに すわり、口を 大きく あけている。つばは 吸い取ってある', scope: 1, par: 110, pay: 60, need: ['plaq', 'burn'],
    steps: [
      { t: '歯垢を こすり落とす', act: 'こする', dust: 5, make: () => BACK().map(t => ({ k: 'plaq', nm: '歯垢', ...toothTop(t), by: 'hold', hp: 1.6, s: 1.7, r: 1.3, reach: 2.6, shrink: 0.3 })) },
      { t: 'フッ素を 白い所に ぬる', tool: 'dart', tn: 'フッ素', tint: [0.6, 0.9, 1], make: () => BACK().map(t => ({ k: 'burn', nm: '白い にごり', ...toothTop(t), by: 'dart', hp: 3, s: 1.5, r: 1.3, shrink: 0.3, M: flat, col: [0.98, 0.97, 0.94, 0] })) },
    ], why: '歯垢は 菌の かたまり。菌が 糖から 作る酸で 歯の表面が とける。食べるたびに とけて、だ液が 少しずつ もどしている。子どもの むし歯は、奥歯の かみ合わせの みぞに いちばん できやすい。', how: '穴が あく前の 白い にごりなら、歯みがきと フッ素で もどせる（再石灰化）。穴が あいたら、けずって つめる 治療に なる。', src: ['caries', 'fiss'] },

  { id: 'fishbone', pose: 'stand', zone: 'throat', from: 'mouth', organ: 'のど', name: 'ささった 魚の骨', who: '34歳の 女性', sym: 'カレイの 煮つけを 食べてから、のみこむたびに チクッと痛い。', find: '骨が のどの まん中（中咽頭）の 壁に ささっている', prep: 'いすに すわり、口を 大きく あけている。つばは 吸い取ってある', scope: 1, par: 120, pay: 80, need: ['fishbone'],
    steps: [
      { t: '骨を つかんで、ゆっくり 引きぬく', make: m => { const a = wallFrom([0, 4, 5], [1, 0.05, 0.1]); return [m.v = { k: 'fishbone', nm: '魚の骨', p: a.p, n: a.n, up: 4.6, by: 'grab', hp: 3.2, r: 5.2, reach: 2.0, sp: 0, M: (o, p, k) => { const x = V.mul(o.n, -1), y = V.norm(V.cross([0, 1, 0.2], x)); return M.basis(p, x, V.cross(x, y), y, 1.05); }, slip: '強く 引きすぎた！ 折れて のこると 大変だ' }]; } },
      { t: '骨を 引いて、口から 外へ 出る', out: 'mouth', carry: 1, make: () => [] },
    ], why: '魚の骨は のどの まん中あたりに ささりやすい。ある 調査では、のどに ささった骨の 約87%が ここだった。', how: '病院で、見ながら 専用の はさみで 抜く。ごはんを 丸のみして 押しこむのは、深く ささる きけんが あるので しない。', src: ['bone', 'bone2'] },

  { id: 'anis', pose: 'left', zone: 'stomach', from: 'stomach', organ: '胃', name: '胃を かむ虫', who: '45歳の 男性', sym: 'しめさばを 食べた 数時間あと、みぞおちが はげしく 痛みだした。', find: 'アニサキス（体長 2〜3cm の 白い線虫）が 胃の壁に 頭を もぐりこませている', prep: '食事は ぬいてある。胃液は 内視鏡で 先に 吸い取った', scope: 1, dry: 1, par: 130, pay: 90, need: ['worm'],
    steps: [
      { t: '虫を つかんで、頭まで 引きぬく', make: () => spots(3, (x, y, z, n) => y < 12 && y > -44 && x > -2 && V.dot(n, G.Up) > -0.1, 22, 2.4).map(a => ({ k: 'worm', nm: 'アニサキス', ...a, by: 'grab', stow: 1, hp: 2.8, s: 1.0, r: 2.4, reach: 3.4, wig: 5, slip: '強く 引きすぎた！ 頭が のこってしまう' })) },
    ], why: '本当は クジラや イルカの おなかで くらす 寄生虫。サバや イカの身に いて、人の胃では 生きつづけられないが、壁に もぐろうとする。', how: '胃カメラで 見つけて つまみ出すと、痛みは すぐに おさまる。身を よく加熱するか、しっかり 冷凍すると 防げる。', src: ['anis'] },

  { id: 'bezoar', pose: 'left', zone: 'stomach', from: 'esoph', organ: '胃', name: '胃に つまった かたまり', who: '68歳の 女性', sym: '柿を たくさん 食べたあと、何日も 胃が もたれて 吐きけが する。', find: '柿の しぶ（タンニン）が 胃酸で かたまった「胃石」', prep: '食事は ぬいてある。胃液は 内視鏡で 先に 吸い取った', scope: 1, dry: 1, par: 170, pay: 100, need: ['bezoar', 'stone'],
    steps: [
      { t: 'コーラを かけて やわらかくする', tool: 'beam', tn: 'コーラ', wet: 5, msg: '胃の中に 茶色い かたまり「胃石」が ある。コーラを かけて とかそう', make: m => { const a = wallFrom([12, -30, 2], [0.1, -1, 0]); return [m.v = { k: 'bezoar', nm: '胃石', p: V.mad(a.p, a.n, 6.2), q: Q.rand(), s: 1.05, r: 7.6, solid: 1, fix: 1, by: 'beam', hp: 7, keep: 1, cols: o => { const t = 1 - o.hp / o.max; return [0.15 + 0.09 * t, 0.075 + 0.05 * t, 0.028 + 0.016 * t, 0]; } }]; }, tick: (m, dt) => { const o = m.cur[0]; if (o.hp < o.max && Math.random() < dt * 16) pt(1, V.mad(o.at, V.rand(), o.r), [0, 5, 0], rnd(0.15, 0.5), 1.3, { g: 6 }); } },
      { t: 'レーザーで 小さく くだく', tool: 'beam', tn: 'レーザー', make: m => { m.v.hide = 1; return [{ ...m.v, hide: 0, done: 0, by: 'beam', hp: 7, keep: 0, shrink: 0.5, r: 7, on: o => { const c = Math.ceil(o.hp * 1.4); if (c !== o.c) { o.c = c; Snd.clink(); G.shake = Math.max(G.shake, 0.3); food('stone', V.mad(o.at, V.rand(), 5), V.mul(V.rand(), 10), rnd(0.9, 1.6), { life: 26, noride: true, soft: 1, tint: [0.20, 0.10, 0.04, 0] }); burst(5, o.at, 16, 10, 0.4, 1.4, { g: -16 }); } }, end: o => { for (let i = 0; i < 6; i++) food('stone', V.mad(o.at, V.rand(), 3), V.mul(V.rand(), 12), rnd(1, 1.8), { life: 26, noride: true, soft: 1, tint: [0.20, 0.10, 0.04, 0] }); G.shake = 0.8; } }]; } },
    ], why: 'とけない 食べものの せんいや しぶが、胃の中で 石のように かたまることが ある。大きいと 出口を ふさぐ。', how: 'コーラなどの 炭酸飲料で とかす 治療が 本当に ある。とけるのは およそ 半分で、内視鏡で くだく方法と 合わせると 9割を こえる。柿の胃石は とくに かたい。', dep: '本当は 何時間も かけて とかす。ここでは 時間を ちぢめている。', src: ['bez', 'bez2', 'peri'] },

  { id: 'peanut', pose: 'left', tier: 1, zone: 'trachea', from: 'trachea', organ: '気管支', name: 'ピーナッツを すいこんだ', who: '2歳の 男の子', sym: 'ピーナッツを 食べながら わらった直後から、ゼーゼーと せきが 止まらない。', find: '右の 気管支に ピーナッツが はまっている', prep: '全身麻酔で ねむっている。口は 器具で あけ、つばは 吸い取ってある', scope: 1, par: 130, pay: 110, need: ['peanut'],
    steps: [
      { t: 'ピーナッツを つかんで 引きぬく', make: m => [m.v = { k: 'peanut', nm: 'ピーナッツ', p: [17.5, -108, 0.4], n: V.norm([-10, 20, -1]), fix: 1, solid: 1, by: 'grab', hp: 4, s: 0.9, r: 4.4, reach: 2.4, sp: 1, blood: 0, slip: '強く 引きすぎた！ つるっと すべった' }], msg: '下の 分かれ道を「右の気管支」へ。ピーナッツが はまっている' },
      { t: 'ピーナッツを 引いて、口から 外へ 出る', out: 'mouth', carry: 1, make: () => [] },
    ], why: '右の気管支は 左より 太くて まっすぐなので、すいこんだ物が 入りやすい。小さな子では ナッツ類が とくに 多い。', how: '全身麻酔を して、硬い 気管支鏡で つかんで 取り出す。小さな子には かたい豆や ナッツを 食べさせないことが いちばんの 予防。', dep: '体の大きさは 大人のまま。小さな子の 気管支は もっと 細い。体の向きは、歩いて 運べるように 横向きに した（本当は あおむけで 取る）。', src: ['nuts'] },

  { id: 'battery', pose: 'left', tier: 1, zone: 'esoph', from: 'esoph', organ: '食道', name: 'ボタン電池を のんだ', who: '1歳の 女の子', sym: 'おもちゃの ボタン電池が 1つ 足りない。よだれが 多く、ミルクを のまない。', find: '食道の せまい所に 電池が ひっかかっている。2時間で 壁に 深い きずが できる', prep: '全身麻酔で ねむっている。口は 器具で あけ、つばは 吸い取ってある', scope: 1, par: 110, pay: 120, need: ['battery'], limit: 120, clockT: s => `あと ${Math.ceil(s)}分`, late: '2時間が すぎて、食道の壁に 深い きずが できてしまった。急いで 手術に 切りかえる',
    steps: [
      { t: '電池を つかんで はがす', make: m => [m.v = { k: 'battery', nm: 'ボタン電池', p: V.mad(G.W.path.at(46).p, [1, 0, 0], 0.6), n: V.norm([0.25, 0.1, 1]), fix: 1, solid: 1, by: 'grab', hp: 3.2, s: 1.05, r: 5.4, reach: 2.4, blood: 0, end: (o, m) => { m.stop = 1; } }], tick: (m, dt) => { const o = m.cur[0]; if (Math.random() < dt * 9) pt(1, V.mad(o.at, V.rand(), 6), [0, 2, 0], rnd(0.1, 0.35), 1.2, { g: 3 }); if (!m.x1 && m.clock < 60) { m.x1 = 1; UI.msg('のこり 1時間。電気で 食道の壁が とけはじめている'); } } },
      { t: '電池を 引いて、口から 外へ 出る', out: 'mouth', carry: 1, make: () => [] },
    ], why: '電池が ぬれた粘膜に ふれると 電気が 流れて、強い アルカリが できる。それが 壁を とかす。直径 20mm以上の リチウム電池は とくに 危険。', how: 'すぐに 救急へ。食道に あるときは、2時間以内を めざして 内視鏡で 取り出す。', dep: 'ゲームの 1秒を 本当の 1分に している。', src: ['batt', 'batt2'] },

  { id: 'polyp', pose: 'left', tier: 1, zone: 'colon', from: 'colon', organ: '大腸', name: 'がんに なる前の 芽', who: '56歳の 男性', sym: '自覚する 症状は なし。検診で 便に 血が まじっていると いわれた。', find: '大腸に、将来 がんに なることも ある「ポリープ」が 2つ', prep: '下剤を のんで、腸の 中は ほとんど からっぽ', scope: 1, par: 130, pay: 100, need: ['polyp'], goal: 'ポリープ',
    steps: [
      { t: 'ポリープの 根もとに 輪を かけて しめる', act: 'しめる', make: m => { const L = [[60, 0.4], [118, 2.6]].map(([s, a]) => { const q = G.W.path.at(s), x = V.norm(V.cross([0, 1, 0], q.d)), y = V.cross(q.d, x); return wallFrom(q.p, V.add(V.mul(x, Math.cos(a)), V.mul(y, -Math.abs(Math.sin(a)) - 0.4))); }); return m.v = L.map(a => ({ k: 'polyp', nm: 'ポリープ', ...a, by: 'hold', hp: 3.4, s: 1.05, r: 3.0, reach: 3.2, up: 0, keep: 1, big: 1, cen: 4.4, end: o => { Snd.pop(); burst(2, V.mad(o.at, o.n, 1.4), 12, 4, 0.2, 1.2, { g: -10 }); o.hide = 1; } })); } },
      { t: '切った ポリープを 回収して 検査に 出す', make: m => m.v.map(a => ({ k: 'polyp', nm: '切った ポリープ', p: V.mad(a.p, a.n, 2.2), q: Q.axis(V.rand(), 1.4), s: 0.95, r: 2.8, reach: 3.0, by: 'grab', hp: 0.5, stow: 1, blood: 0 })) },
    ], why: '大腸がんの 多くは、ポリープの 一部が 何年も かけて 変わったもの。小さいうちは 痛みも 症状も ない。', how: '大腸カメラで 金属の輪を かけて 切りとる。見つけて 切ることで、大腸がんで 亡くなる人が へることが わかっている。', src: ['polyp'] },

  { id: 'clot', pose: 'lie', tier: 1, zone: 'vessel', from: 'vessel', organ: '脳の血管', name: '脳の血管が つまった', who: '74歳の 女性', sym: 'とつぜん 右の 手足が 動かない。言葉が うまく 出ない。', find: '脳へ行く 血管に 血の かたまり（血栓）が つまった「脳梗塞」。いま 発症から 1時間', par: 100, pay: 130, need: ['clot'], limit: 210, clockT: s => `治療できる時間 あと ${Math.floor(s / 60)}時間${String(Math.floor(s % 60)).padStart(2, '0')}分`, late: '発症から 4時間半が すぎた。血栓を とかす薬は もう 使えない。カテーテルで 取り出す 治療に 切りかえる',
    steps: [
      { t: 'tPA（とかす薬）を 血栓に うちこむ', tool: 'dart', tn: 'tPA', tint: [1, 0.85, 0.3], msg: '「脳へ」の 分かれ道が 血栓で つまっている。急ごう', make: m => { const b = G.W.z.exits.find(e => e.to === 'brain'), bd = V.mul(G.W.z.entry.brain.d, -1); return [m.v = { k: 'clot', nm: '血栓', p: V.mad(b.at, bd, -9.5), n: bd, fix: 1, solid: 1, by: 'dart', hp: 14, s: 1.32, r: 5.8, shrink: 0.45, on: o => burst(5, o.at, 6, 6, 0.3, 1.2, { k: 2, g: 0 }), end: o => { burst(2, o.at, 60, 12, 0.5, 2, { k: 2, g: 0 }); G.shake = 0.7; } }]; } },
      { t: '流れに のって 脳へ。血が とどいたか 見る', zone: 'brain' },
    ], why: '脳の血が 止まると、1分ごとに 約190万個の 神経細胞が 失われるという 計算が ある。', how: '発症から 4時間半以内なら、血栓を とかす薬 tPA を 点滴できる。血栓を カテーテルで 取り出す 治療も ある。顔の ゆがみ・片腕が 上がらない・言葉が 出ない、の どれかが 急に 出たら すぐ 119番。', dep: 'ゲームの 1秒を 本当の 1分に している。', src: ['tpa', 'brain'] },

  { id: 'pneumo', pose: 'stand', tier: 2, zone: 'alveoli', from: 'alveoli', organ: '肺', name: '肺の おくの 火事', who: '80歳の 男性', sym: '高い熱と せき。さびのような 色の たんが 出て、息が 苦しい。', find: '肺炎球菌が ふえ、肺胞に しみ出した 液と 白血球が たまっている', over: { air: false, wind: 0.5, thin: 0.35, fog: [1.0, 0.82, 0.60, 0.030], amb: [0.070, 0.044, 0.028], where: '肺炎で 液が たまった 肺胞' }, par: 120, pay: 120, need: ['colony', 'wbc'], goal: '肺炎球菌',
    steps: [
      { t: '抗菌薬で 菌の かたまりを たおす', tool: 'dart', tn: '抗菌薬', tint: [0.5, 1, 0.6], make: () => { Mission.pal('wbc', 3, 1.5, 0.62); return spots(8, null, 9).map(a => ({ k: 'colony', nm: '肺炎球菌', p: V.mad(a.p, a.n, 0.7), n: a.n, by: 'dart', hp: 2, s: 0.8, r: 1.35, wig: 2 })); }, tick: (m, dt) => { m.g = (m.g || 0) + dt; const L = m.cur.filter(o => !o.done); if (m.g > 16 && L.length && L.length < 9) { m.g = 0; const a = spots(1, (x, y, z) => { const d = V.dist([x, y, z], L[0].p); return d > 3 && d < 14; }, 2)[0]; if (a) { Mission.add({ k: 'colony', nm: '肺炎球菌', p: V.mad(a.p, a.n, 0.7), n: a.n, by: 'dart', hp: 2, s: 0.8, r: 1.35, wig: 2 }); UI.msg('菌が 分かれて ふえた！ 急いで'); } } for (const o of L) if (o.hp < o.max && !o.open && m.pals.some(p => V.dist(p.p, o.at) < 3.5)) Mission.apply(o, dt * 0.4); } },
    ], why: '肺炎球菌は ２つずつ ならぶ 丸い菌。肺胞に 水と 白血球が たまり、酸素を 取りこめなくなる。', how: '抗菌薬で 菌を おさえ、白血球（好中球）が 食べて かたづける。高齢の人には 予防の ワクチンが ある。', dep: DEP_GERM + 'たまった液は 本当は もっと にごっていて、先が 見えない。', src: [], ref: '病理の 教科書的な 所見（肺炎球菌性肺炎）' },

  { id: 'stone', pose: 'lie', tier: 2, zone: 'gut', from: 'gut', organ: '胆のう・胆管', name: 'まちぶせる 胆石', who: '52歳の 女性', sym: '右の わき腹が 痛み、白目が 黄色くなってきた。', find: '胆石が 胆管の出口（十二指腸乳頭）に つまり、胆汁が せき止められている', par: 80, pay: 110, need: ['stone'],
    steps: [
      { t: '電気メスで 出口を 少し 切りひろげる', tool: 'beam', tn: '電気メス', ray: [1.2, 1.6, 3.4, 2], make: m => { let x = 4; while (x < 16 && G.W.z.f0(x, -4.5, 30) > 0.06) x += 0.05; const n = [-1, 0, 0], a = m.v = { p: [x - 0.1, -4.5, 30], n }, c = { k: 'stone', p: V.mad(a.p, n, -0.5), n, s: 1.15, r: 1.9, sp: 1, done: true, keep: 1, col: [0.27, 0.20, 0.05, 0] }; c.at = c.p; c.t = 0; c.hp = c.max = 1; m.objs.push(m.plug = c); /* 石は 出口に はまっている。切るのは 時計の 11時の 向き */ return [{ k: 'burn', nm: '十二指腸乳頭', ...wallFrom([x - 3, -2.0, 29.2], [1, 0, 0]), by: 'beam', hp: 3, s: 1.1, r: 1.6, cols: () => [0.62, 0.12, 0.09, 0] }]; } },
      { t: '石を つかんで 引き出す', make: m => { m.plug.hide = 1; return [{ k: 'stone', nm: '胆石', p: m.plug.p, n: m.v.n, by: 'grab', hp: 3.4, s: 1.15, sp: 1, r: 2.0, reach: 2.8, stow: 1, blood: 0, col: [0.27, 0.20, 0.05, 0], end: o => { Snd.gurgle(1); for (let i = 0; i < 70; i++) pt(7, V.mad(o.at, o.n, 0.6), V.mad(V.mul(o.n, rnd(4, 14)), V.rand(), 4), rnd(0.4, 1.1), rnd(2, 5), { g: -3, k: 0.6, grow: 0.15 }); } }]; } },
      { t: '胆汁が 流れるのを 見とどける', make: () => [{ k: 'none', p: V.add(G.p, [0, 0, 0]), by: 'hold', hp: 1, r: 99, nm: '胆汁' }], tick: (m, dt) => { if (m.cur[0]) Mission.apply(m.cur[0], dt / 2.2); if (Math.random() < dt * 26) pt(7, V.mad(m.v.p, m.v.n, 0.4), V.mad(V.mul(m.v.n, 7), V.rand(), 2), rnd(0.4, 1), 4, { g: -3, k: 0.6, grow: 0.15 }); } },
    ], why: '胆汁は 肝臓で 作られる 黄色い 消化液。出口が つまると 体に もどって、皮ふや 白目が 黄色くなる（黄疸）。', how: '内視鏡を 十二指腸まで 入れて、出口を 切りひろげ、かごや 風船で 石を 引き出す（ERCP）。', src: ['cbd'] },

  { id: 'bstone', pose: 'lie', tier: 2, zone: 'bladder', from: 'kidney', organ: 'ぼうこう', name: 'ぼうこうの 石', who: '66歳の 男性', sym: 'おしっこが とちゅうで 止まる。血が まじる。', find: 'ぼうこうに 直径 12mmほどの 結石', par: 150, pay: 120, need: ['bstone', 'stone'],
    steps: [
      { t: 'レーザーで 石を くだく', tool: 'beam', tn: 'レーザー', msg: '尿の中に もぐると 石が ある。レーザーで くだこう', make: () => { const a = wallFrom([-3, -6, -2], [0, -1, 0]); return [{ k: 'bstone', nm: '結石', p: V.mad(a.p, a.n, 5.2), q: Q.rand(), fix: 1, solid: 1, by: 'beam', hp: 9, s: 1, r: 6, shrink: 0.35, on: o => { const c = Math.ceil(o.hp * 1.3); if (c !== o.c) { o.c = c; Snd.clink(); G.shake = Math.max(G.shake, 0.25); food('stone', V.mad(o.at, V.rand(), 4), V.mul(V.rand(), 9), rnd(0.5, 0.95), { life: 1e9, noride: true, soft: 1 }); burst(5, o.at, 14, 9, 0.35, 1.6, { g: -4 }); } } }]; } },
      { t: 'くだいた石と いっしょに 尿で 外へ 出る', out: 'bladder', at: [0, -34, 9], msg: '石は 小さくなった。トイレの 流れに のって 外へ 出よう', make: () => { G.pee = 5; return []; } },
    ], why: '尿が ぼうこうに のこりやすいと、尿の 成分が かたまって 石に なる。', how: '尿道から 細い 内視鏡を 入れ、レーザーや 空気の 振動で くだいて、かけらを 洗い流す。', src: ['bst'] },

  { id: 'iron', pose: 'stand', tier: 2, zone: 'marrow', from: 'marrow', organ: '骨髄', name: '鉄が 足りない', who: '17歳の 女性', sym: '少しの 階段で 息が 切れる。顔色が 白い。', find: '鉄が 足りず、赤血球の もと（赤芽球）が ヘモグロビンを 作れない「鉄欠乏性貧血」', par: 130, pay: 110, need: ['iron', 'ery', 'rbc'],
    steps: [
      { t: '鉄の つぶを 5つ 集める', make: () => spots(5, null, 13).map(a => ({ k: 'iron', nm: '鉄', p: V.mad(a.p, a.n, 1.1), n: a.n, s: 1.05, by: 'see', r: 2.6, wig: 1.4, end: () => Snd.pop2() })) },
      { t: '鉄を 赤芽球に とどける', tool: 'dart', tn: '鉄', tint: [1, 0.5, 0.3], make: () => spots(5, null, 12).map(a => ({ k: 'ery', nm: '赤芽球', p: V.mad(a.p, a.n, 0.9), n: a.n, by: 'dart', hp: 3, s: 0.62, r: 1.35, wig: 2, cols: o => { const t = 1 - o.hp / o.max; return [0.66 + 0.2 * t, 0.58 - 0.42 * t, 0.84 - 0.70 * t, 1]; }, end: o => { for (let i = 0; i < 4; i++) food('rbc', V.mad(o.at, V.rand(), 0.8), V.mul(V.rand(), 5), 0.42, { life: 14, soft: 1, noride: true, g: 0 }); } })) },
    ], why: '赤血球の 赤い色は、鉄を ふくむ ヘモグロビン。鉄は 血の中を「トランスフェリン」に のって 運ばれ、赤芽球に わたされる。', how: '鉄の薬を のむ。貧血が なおったあとも、体の 貯金が もどるまで 数か月 つづける。どこかで 血が 出ていないか、原因も しらべる。', dep: '赤芽球から 赤血球に 育つのには 本当は 数日 かかる。1つの 赤芽球からは 何回も 分かれて ふえる。', src: ['iron', 'iron2'] },

  { id: 'sweat', pose: 'stand', tier: 2, zone: 'skin', from: 'skin', organ: '皮ふ', name: 'あせもの 正体', who: '生後8か月の 男の子', sym: '右の ひじの 内がわに 赤い ぶつぶつ。かゆくて きげんが 悪い。', find: '汗の くだが あかなどで つまり、汗が 皮ふの中に もれている', par: 110, pay: 90, need: ['wax'], goal: 'つまり',
    steps: [
      { t: '汗の くだの つまりを 取りのぞく', act: 'はがす', dust: 5, make: () => { const P = G.W.path, L = P.len; return [0.45, 0.62, 0.78].map(k => ({ k: 'wax', nm: 'つまり', p: P.at(L * k).p, q: Q.rand(), fix: 1, solid: 1, by: 'hold', hp: 2.4, s: 3.0, r: 2.3, reach: 2.4, shrink: 0.35, col: [0.30, 0.25, 0.17, 0] })); }, tick: () => { G.flow = V.mul(tdir(tube(G.p).s), 1.5); } },
      { t: '汗に のって 皮ふの 外へ 出る', out: 'skin', make: () => [], msg: '汗が 流れはじめた！ のって 外へ', tick: (m, dt) => { G.flow = V.mul(tdir(tube(G.p).s), 9); if (Math.random() < dt * 20) pt(3, V.mad(V.mad(G.p, tdir(tube(G.p).s), -4), V.rand(), 2), V.mul(tdir(tube(G.p).s), 10), rnd(0.15, 0.5), 1.4, { g: 0, k: 2 }); } },
    ], why: '汗を 出す くだが つまると、出口を なくした 汗が まわりに もれて 赤くなる。赤ちゃんは くだが 育ちきっていないので なりやすい。', how: 'すずしくして、汗を こまめに 流し、ゆったりした 服に する。たいていは 自然に なおる。', dep: '本当は つまりを 1つずつ 取るのではなく、皮ふが 生まれかわって 自然に 取れる。', src: ['mil'] },

  { id: 'tear', pose: 'lie', tier: 3, zone: 'eye', from: 'eye', organ: '目', name: '網膜の さけ目', who: '58歳の 女性', sym: '急に 黒い 虫のような 物が ふえ、暗い所で 光が 走って見える。', find: '網膜に 小さな さけ目（裂孔）。水が 入ると 網膜が はがれる', par: 90, pay: 140, need: ['tear', 'flap', 'burn'],
    steps: [
      { t: 'さけ目の まわりを レーザーで 3重に かこむ', tool: 'beam', tn: 'レーザー', msg: 'さけ目の まわりの 光る点を 焼こう。黄斑と 視神経は ぜったいに 焼かない', no: p => { const d = V.norm(p); return V.dist(d, V.norm([0.10, -0.02, 1])) < 0.24 || V.dist(d, V.norm([-0.31, 0.04, 1])) < 0.16; }, make: m => { const d = V.norm([0.72, 0.52, 0.30]), c = wallFrom(V.mul(d, 7), d), x = V.norm(V.cross([0, 1, 0], d)), y = V.cross(d, x), L = []; m.v = c; [[2.3, 9], [3.0, 12], [3.7, 14]].forEach(([r, n], j) => { for (let i = 0; i < n; i++) { const a = (i + j * 0.5) / n * TAU, e = V.norm(V.add(V.mul(d, 11), V.add(V.mul(x, Math.cos(a) * r), V.mul(y, Math.sin(a) * r)))); L.push({ k: 'burn', nm: '焼く所', ...wallFrom(V.mul(e, 8), e), by: 'beam', hp: 0.24, s: 0.34, r: 0.34, keep: 1, sp: 0, M: flat, cols: o => o.done ? [0.98, 0.93, 0.76, 0] : [0.10, 0.75, 0.45, 0] }); } }); return L; }, draw: (m, put, C) => { if (C.tear) { const B = basisN(V.mad(m.v.p, m.v.n, 0.03), m.v.n, 1.25, 0.6); put(C.tear, B, LOOK.tear); put(C.flap, B, LOOK.flap); } } },
    ], why: '目の中の ゼリー（硝子体）が 年とともに ちぢみ、網膜を ひっぱって さけ目を 作ることが ある。', how: 'さけ目の まわりを レーザーで 焼くと、2週間ほどで 傷あとが できて 網膜が くっつき、はがれるのを 防げる。黒い点が 急に ふえたら、すぐ 眼科へ。', src: ['tear'] },

  { id: 'cancer', pose: 'lie', tier: 3, zone: 'liver', from: 'vessel', organ: '肝臓', name: 'がんの ブレーキを はずせ', who: '63歳の 男性', sym: '自覚する 症状は ほとんどない。検査で 肝臓に かげが 見つかった。', find: '肝細胞がん。がん細胞が 分子（PD-L1）で、免疫の T細胞に ブレーキを かけている', par: 170, pay: 160, need: ['cancer', 'tcell'], goal: 'がん細胞',
    steps: [
      { t: '抗体の薬で がんの ブレーキを ふさぐ', tool: 'dart', tn: '抗体', tint: [0.4, 0.8, 1], opened: 'ブレーキが はずれた！ T細胞が がん細胞に 穴を あけて たおす', msg: '紫の つぶは がんの ブレーキ分子。抗体で ふさぐと、T細胞（水色）が 攻撃できる', make: m => { Mission.pal('tcell', 5, 0.9, 1.05); return spots(6, null, 10, 2.4).map(a => Mission.cc(a)); }, tick: (m, dt) => { m.g = (m.g || 0) + dt; const L = m.cur.filter(o => !o.done && !o.open); if (m.g > 24 && L.length && m.cur.filter(o => !o.done).length < 8) { m.g = 0; const b = pick(L), a = spots(1, (x, y, z) => { const d = V.dist([x, y, z], b.p); return d > 4 && d < 14; }, 3, 2.2)[0]; if (a) { Mission.add(Mission.cc(a)); UI.msg('がん細胞が 分かれて ふえた！'); } } } },
    ], why: 'T細胞は がん細胞に くっつき、膜に 穴を あけて、自分から こわれる スイッチを 入れる。がんは PD-L1 という分子で T細胞に「攻撃するな」と つたえて にげている。', how: '抗体の薬（免疫チェックポイント阻害薬）で この ブレーキを はずす。肝臓の がんでは、血管を 作らせない薬と 合わせて 使う 治療が ある。だれにでも 効くわけでは ない。', dep: '本当の がんは 何億個もの 細胞の かたまりで、治療には 何か月も かかる。', src: ['ici', 'ctl', 'hcc'] },

  { id: 'ie', pose: 'left', tier: 3, zone: 'heart', from: 'heart', organ: '心臓', name: '心臓の弁に ついた 菌', who: '49歳の 男性', sym: '歯の治療のあと、原因の わからない熱が 3週間 つづく。', find: '心臓の弁に、菌と 血の かたまりの「いぼ（疣贅）」が できた「感染性心内膜炎」', par: 130, pay: 150, need: ['vege'], goal: 'いぼ',
    steps: [
      { t: '抗菌薬を いぼの 中まで うちこむ', tool: 'dart', tn: '抗菌薬', tint: [0.5, 1, 0.6], msg: '左の 入口の弁（僧帽弁）に いぼが 3つ。脈の あいまを ねらおう', make: () => [0.6, 2.5, 4.4].map(a => ({ k: 'vege', nm: 'いぼ', ...wallFrom([-11, 21.5, 0], [Math.cos(a), 0.05, Math.sin(a)]), by: 'dart', hp: 7, s: 0.62, r: 2.3, shrink: 0.35, wig: 3 })) },
    ], why: '血の中に 入った菌が、きずついた 弁に くっつく。菌は かたまった血に かくれるので、白血球も 薬も とどきにくい。', how: '抗菌薬の 点滴を 2〜6週間 つづける。いぼが 大きいときや 弁が こわれたときは 手術を する。いぼが ちぎれて 流れると、脳梗塞などを 起こす。', dep: '何週間もの 点滴を、数十回の 針に まとめている。', src: ['ie'] },

  { id: 'amy', pose: 'lie', tier: 3, zone: 'brain', from: 'brain', organ: '脳', name: 'わすれていく 森', who: '70歳の 女性', sym: '同じことを 何度も 聞くように なった。', find: '神経細胞の あいだに アミロイドβの かたまり（老人斑）が たまっている。早い 段階の アルツハイマー病', par: 150, pay: 160, need: ['amyloid', 'glia'], goal: 'アミロイド',
    steps: [
      { t: '抗体で 目印を つける', tool: 'dart', tn: '抗体', tint: [0.4, 0.8, 1], opened: '目印が ついた！ ミクログリア（緑の 掃除細胞）が 食べに くる', msg: 'だいだい色の かたまりが アミロイド。抗体の 目印を つけると、掃除細胞が 食べてくれる', make: () => { Mission.pal('glia', 4, 1.2, 0.85); return spots(5, null, 13, 2.2).map(a => ({ k: 'amyloid', nm: 'アミロイド', p: V.mad(a.p, a.n, 1.4), n: a.n, by: 'dart', then: 3.4, hp: 4, s: 0.95, r: 2.3, tags: [...Array(9)].map(() => V.rand()), tag0: [0.5, 0.3, 0.1, 1], tag1: [0.3, 0.75, 1, 1] })); } },
    ], why: 'アミロイドβは、症状が 出る 15〜20年ほど前から たまりはじめると 考えられている。', how: '抗体の薬（レカネマブなど）は、かたまりに くっついて 掃除細胞を 呼ぶ。悪くなる 速さを 約27% おそくしたが、もとに もどす薬では ない。脳の むくみや 出血の 副作用も ある。', src: ['amy'] },
];
Mission.cc = a => ({ k: 'cancer', nm: 'がん細胞', p: V.mad(a.p, a.n, 1.5), n: a.n, by: 'dart', then: 3.6, hp: 4, s: 1.15, r: 2.0, wig: 1.2, tags: [...Array(12)].map(() => V.rand()), tag0: [0.55, 0.22, 0.95, 1], tag1: [0.3, 0.75, 1, 1] });
const RANKS = [[0, '見習い'], [5, '研修医'], [14, '専門医'], [28, '名医'], [45, '伝説の 名医']];
const rankOf = () => { const n = Object.values(Save.d.mis).reduce((a, b) => a + b, 0); let r = RANKS[0], x = null; for (const q of RANKS) if (n >= q[0]) r = q; else { x = q; break; } return { n, name: r[1], next: x }; };
// ゲームのために わざと変えた所（学びの ページと あそびかたに 出す）
const DEPART = ['人が 小さくなることは できない。もし なれても、水の分子の ぶつかりや ねばりけが 大きすぎて、歩いたり 泳いだり できない。', '壁を よじのぼれる・風で とばされにくいのは、遊びやすくするため。歩く速さも、この身長の 人としては 少し 速い。', '体の中は 本当は まっ暗。頭と カメラの ライトで、本物より 明るく見せている。血は 本当は 赤血球で いっぱいで、まわりが 見えない。', '血管や 組織の中では 息が できない。', '薬は 本当は 点滴や 飲み薬で 体じゅうに とどく。針で 1つずつ うつのは ゲームの やりかた。', '場所どうしの 道のりは 短くして、すぐ となりに つないでいる。つなぎ目では 主人公の 大きさが かわる。耳の おくの 骨の かべなど、本当は 通れない所も ある。', '脈・ぜん動・細胞の 動きは、見やすい 速さに 変えている。'];
