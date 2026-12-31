// 99-sx-sc-0b-map.js — 〈鎮西關・獸潮〉的打底：登記、兩層的版面、存點、燈、敵人組（暫代）、資料表、校場與谷裡先頂著用的擺設、鎮西關裡的鼓臺（入口）、家飾小床弩。
//   建造單與接口：docs/modules/fuben-shouchao.md。獸群、守關、獸與頭目、外觀四份各寫在自己的檔案，用同一個 XX.modi.floor('shouchao', 1 | 2, {…}) 補上：
//   同 id 的組、門、燈後寫的欄位蓋掉先寫的；整個不要的組寫 when: 'call'。殼、山谷、關城、天色在 99-sx-sc-0a-pass.js。
const XX = window.XX, MD = XX && XX.modi, K = XX && XX.qzKit, SC = XX && XX.shouchao, XG = XX && XX.xiguan; if (!MD || !MD.fires || !SC || !K || !XG || !XX.fuben) return;
const M = K.M, KP = K.parts, TC = KP.TC, P = S.player, ES = XX.enemySys, FI = MD.fires, hyp = Math.hypot, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const WZ = SC.WZ, TOP = SC.TOP;

// ================= 這一趟的小抄（會存檔） =================
// { wave 守到第幾波, gate 關門氣數 0…100, drum: [破了的鼓 id], nail 拔了幾根釘, said: [說過的話] }
SC.bag = () => { const B = MD.run && MD.run.bag; if (!B) return null; if (!B.sc || typeof B.sc !== 'object' || Array.isArray(B.sc)) B.sc = {}; const g = B.sc; for (const k of ['drum', 'said']) if (!Array.isArray(g[k])) g[k] = []; g.wave = clamp(g.wave | 0, 0, 9); g.gate = g.gate == null || !isFinite(g.gate) ? 100 : clamp(+g.gate, 0, 100); g.nail = clamp(g.nail | 0, 0, 3); return g; };
// 第 2 層的三面鼓（樓層座標）
SC.drums = [{ id: 'sc_drum1', x: -22.5, z: -15, yaw: 2.3, hall: 1 }, { id: 'sc_drum2', x: 24, z: 3, yaw: -2.2, hall: 2 }, { id: 'sc_drum3', x: -19.5, z: 22.5, yaw: 2.4, hall: 3 }];
SC.tall = [[-17.4, 8.4, 1.7, 1.55], [-24.2, 16.6, 1.6, 1.8], [-14.2, 28.4, 1.9, 1.5], [-6.2, 16.8, 1.25, 1.35]].map(([x, z, r, k]) => [x, z, r * .92, r * k * 1.6]);
SC.pillars = [[-4.5, 36, 1.0, 5], [19.5, 37, .95, 4.6], [-2.5, 49, 1.05, 5.2], [17, 51, .9, 4.4]];      // 獸王坪邊上撞得碎的石柱 [x, z, 半徑, 高]
if (XX.wangu && XX.wangu.share) XX.wangu.share.add('shouchao');

const DEF = XX.fuben.def('shouchao', {
  name: '鎮西關・獸潮', seal: '關', door: 'xiguan', last: 2, night: true,
  tag: { now: '今夜的西關', past: '舊影' },
  lore: { now: '西山谷口的塵土，黃昏的時候就起來了。\n韓鎮說，那不是風，是獸。\n「守得住就守。能不傷牠們，就別傷。」', past: '陣靈把那一夜的塵土又揚了起來。\n蹄聲還是一樣近。這一次，你知道牠們在怕什麼。' },
  rw: { mats: [['tigerBone', 2], ['it_51', 2]], furn: 'nuchuang' }, page: '一人未傷，一獸未殺。天亮的時候，牠們自己走回山裡去了。',
  clear: { now: ['獸群歸山', '一人未傷，一獸未殺。'], past: ['塵土落下來了', '關上的火盆還溫著。'] },
  words: { seal: '關', up: '離開', left: '你從鼓臺邊走了回來。關裡還是平常的樣子。', exit: '後寨門', exitText: '要先離開嗎？守到哪裡都記著，明天以前都可以回來接著守。', exitWon: '獸群回山了。要回去了嗎？', restSeal: '燈', downSub: '開閘出關', back: '回到剛才的燈旁', fail: '關上的煙塵太重，今天進不去。', again: '回到最近的燈旁。\n身上的東西一樣不少。' }
});

// ================= 兩層共用 =================
const LIVE = [10, 12, 14, 16], TURN = [2, 3, 4], FIRE = { hand: 0, open: true, bounce: 0, c: [1, .66, .40] };
const holdAt = i => run => { const h = run.F.halls[i]; return hyp(P.x - run.s.x - h.x, P.z - run.s.z - h.z) > h.r + 4; };
const onWall = run => P.y < run.s.y + TOP - 2;      // 人還沒上牆
const G = (id, hall, live, list, q) => Object.assign({ id, hall, live, list, near: 60, away: 7, hold: holdAt(hall) }, q);
const moreOnWake = (Q, run) => { const m = Q.def.more, L = m && (run.dif >= 2 ? m.top || m.hard : run.dif === 1 ? m.hard : null); for (const [t, n] of L || []) for (let i = 0; i < n; i++) Q.left.push([t, {}]); };
const pan = (id, x, z, o) => Object.assign({ id, x, z, kind: 'bowl', y: 1.15, R: 15, k: .44, size: .30, body: false, act: false, temp: true }, o);
const rest = (id, x, z, yaw, name, text, o) => Object.assign({ id, rest: true, x, z, yaw, name, text }, o);
const lit = () => { for (const f of FI.list()) if (f.d.temp) FI.set(f.id, true, { quick: true }); };
const seeK = () => 1;

// 第 1 層：試弩、一波是黃昏；第二波起月亮升上來；猿王是血月
SC.dusk = w => w >= 4 ? 2 : w === 3 ? 1.6 : w === 2 ? 1 : 0;
MD.floor('shouchao', 1, {
  name: '守關', sub: '鎮西關・守關', seal: '關', turn: TURN, softTele: true, line: '谷口的塵土越來越近。上牆。', minP: 24, base: 24, live: LIVE,
  lore: '關牆十二公尺高。八架床弩，箭頭都包著布。',
  halls: [{ x: 0, z: -41, r: 15, h: 0, H: 20, w: 8 }, { x: -26, z: WZ, r: 7, h: TOP, H: 16, w: 8 }, { x: 26, z: WZ, r: 7, h: TOP, H: 16, w: 8 }], area: SC.area, rough: 0,
  shell: { kind: 'pass', part: 1 }, moodAt: SC.moodAt, mood: SC.moodAt(), fire: FIRE, seeK,
  start: { x: 0, z: -47.6, yaw: 0 }, exit: { x: 0, z: -54.9, label: '後寨門' }, down: { x: 0, z: -28.4, r: 3, label: '開閘出關', when: r => r.done.has('apeking') },
  lamps: [rest('cp0', 6.4, -46.5, -2.3, '校場的風燈', '燈下有人在磨箭頭，磨完了又用布包起來。\n倒下的話，會從這裡再站起來。'), rest('cp1', 14.9, -21.0, 0, '牆頭的風燈', '風很大，燈罩裡的火一點都沒有晃。\n倒下的話，會從這裡再站起來。', { stand: { x: 16.6, z: -19.4, yaw: 0 } })],
  fires: [pan('w1', -31.2, WZ - 4.6, { y: 1.1 }), pan('w2', -18, WZ - 4.6, { y: 1.1 }), pan('w3', 18, WZ - 4.6, { y: 1.1 }), pan('w4', 31.2, WZ - 4.6, { y: 1.1 }), pan('g1', -9.2, WZ - 12, { y: 1.7, k: .20 }), pan('g2', 9.2, WZ - 12, { y: 1.7, k: .20 }), pan('y1', -15.5, -47, { R: 13 }), pan('y2', 15.8, -39, { R: 13 })],
  groups: [
    // 暫代：兩撥翻上牆的猿、一個大的。真的四波由守關那一份接手（到時候這兩組寫 when: 'call'）
    { id: 'wallW', hall: 1, near: 80, hold: onWall, live: 3, away: 5, list: [['sc_ape', 5]], at: [[SC.climb[0].x, -11.6, PI], [-24.6, -12.5, PI], [-36.8, -13, 2.4]], from: [[SC.climb[0].x, -11.6]], gap: 2.2, more: { hard: [['sc_ape', 1]], top: [['sc_ape', 3]] } },
    { id: 'wallE', hall: 2, near: 80, hold: onWall, after: 'wallW', live: 3, away: 5, list: [['sc_ape', 5]], at: [[SC.climb[1].x, -11.6, PI], [24.6, -12.5, PI], [36.8, -13, -2.4]], from: [[SC.climb[1].x, -11.6]], gap: 2.2, more: { hard: [['sc_ape', 1]], top: [['sc_ape', 3]] } },
    { id: 'apeking', hall: 1, near: 80, hold: onWall, after: 'wallE', boss: true, mid: true, sec: 110, name: '裂岩猿王', title: '牠背著一整塊山壁上來', at: [[-26, -16.6, 1.57]], list: [['sc_apeking', 1, { scale: 1.9 }]] }
  ],
  route: [[0, -50], [-20, -48], [-26, -46], [-26, -30], [-26, -20], [-38, -16], [-20, -17], [-6, -8.3], [6, -8.3], [20, -17], [38, -16], [20, -19.5], [6, -23.6], [-6, -23.6], [6, -23.6], [26, -20], [26, -34], [26, -46], [18, -38], [0, -29]],
  build: yard, enter(run) { lit(); SC.mood(SC.dusk(SC.bag().wave), 0); if (run.done.has('apeking')) SC.mood(2, 0); },
  wake(Q, run) { moreOnWake(Q, run); if (Q.id === 'wallE') SC.mood(1, 25); if (Q.id === 'apeking') SC.mood(2, 25); }
});

MD.floor('shouchao', 2, {
  name: '出關', sub: '鎮西關・出關', seal: '關', turn: TURN, softTele: true, line: '鼓聲在谷裡。一下，一下。', minP: 24, base: 24, live: LIVE,
  lore: '谷底的土被踩得像石頭一樣硬。',
  halls: [{ x: 0, z: -46, r: 11, h: 0, H: 20, w: 8 }, { x: -17, z: -22, r: 13, h: 0, H: 20, w: 8 }, { x: 17, z: -2, r: 13, h: 0, H: 20, w: 8 }, { x: -14, z: 18, r: 11, h: 0, H: 20, w: 8 }, { x: 7.5, z: 42, r: 15.5, h: 0, H: 24, w: 8 }],
  ways: [{ p: [[-3, -42, 0], [-14, -26, 0]], w: 5.4, H: 16 }, { p: [[-10, -18, 0], [10, -6, 0]], w: 5, H: 16 }, { p: [[9, 3, 0], [-6, 13, 0]], w: 5, H: 16 }, { p: [[-9, 23, 0], [0, 33, 0]], w: 5.2, H: 16 }],
  rough: 1.5, blend: 2.0, floor: (x, z) => SC.ground2(x, z), pillars: SC.pillars,
  shell: { kind: 'pass', part: 2 }, moodAt: SC.moodAt, mood: SC.moodAt(), fire: FIRE, seeK,
  start: { x: 0, z: -50, yaw: 0 }, exit: { x: 0, z: -54.6, label: '回關裡' },
  lamps: [rest('cp2', 6.6, -46, -1.9, '閘門外的風燈', '門在身後合上了。關上的人舉著火把看你。\n倒下的話，會從這裡再站起來。'), rest('cp3', -21.6, 13.6, 1.2, '石縫裡的風燈', '風從前面吹來，帶著很重的喘氣聲。\n倒下的話，會從這裡再站起來。')],
  doors: [{ id: 'gateA', x: 0, z: -12, yaw: 1.04, w: 13.5, h: 3.4, open: 'v1', frame: false, build: barricade }, { id: 'gateB', x: 1.5, z: 8, yaw: -1.0, w: 13.5, h: 3.4, open: 'v2', frame: false, build: barricade }, { id: 'gateC', x: -4.8, z: 27.8, yaw: .73, w: 14, h: 3.4, open: 'piper', frame: false, build: barricade }],
  fires: [pan('f1', -9.2, -55, { y: 1.7, k: .35 }), pan('f2', 9.2, -55, { y: 1.7, k: .35 }), pan('f3', -9.5, -29.5, { k: .40 }), pan('f4', -27, -25, { k: .40 }), pan('f5', 9.5, -10.8, { k: .40 }), pan('f6', 27, -7, { k: .40 }), pan('f7', -5.8, 11, { k: .40 }), pan('f8', -22.5, 20.5, { R: 12, k: .40 }), pan('f9', -6.2, 40, { k: .40 }), pan('f10', 21.2, 44, { k: .40 })],
  groups: [
    G('v1', 1, 5, [['sc_wolf', 6], ['sc_drummer', 2]], { at: [[-20, -17, PI], [-15, -15, PI], [-24, -20, 2.4], [-11, -17, -2.6]], more: { hard: [['sc_wolf', 2]], top: [['sc_wolf', 3]] } }),
    G('v2', 2, 5, [['sc_boar', 4], ['sc_drummer', 2], ['sc_hawk', 2]], { at: [[21, 2, -2.4], [25, -4, -1.8], [15, 6, PI], [27, 0, -2]], more: { hard: [['sc_boar', 1]], top: [['sc_boar', 2], ['sc_hawk', 1]] } }),
    { id: 'piper', hall: 3, near: 40, hold: run => !MD.doorOpen('gateB') || holdAt(3)(run), boss: true, mid: true, sec: 95, name: '驅獸使', title: '笛聲一響，谷裡的獸就發抖', at: [[-15, 21, PI]], list: [['sc_piper', 1, { scale: 1.1 }]] },
    { id: 'king', hall: 4, near: 24, hold: run => !MD.doorOpen('gateC') || holdAt(4)(run), boss: true, sec: 175, name: '鐵脊獸王', title: '背上釘著三根暗紅的釘', at: [[9, 47, PI]], list: [['sc_king', 1, { scale: 2.6 }]] }
  ],
  route: [[0, -50], [0, -46], [-17, -22], [17, -2], [-14, 18], [7.5, 42], [-14, 18], [17, -2], [-17, -22], [0, -46]],
  chest: { x: 16.5, z: 43 }, build: outside, enter(run) { lit(); SC.mood(run.won ? 3 : 2, 0); }, wake: moreOnWake, bossDown(e, run) { if (run.won || e && e.type === 'sc_king') SC.mood(3, e ? 14 : 0); }
});

// ================= 暫代的敵人：獸與頭目那一份直接改寫 ES.types.sc_*（寫了就不蓋） =================
XX.onReady(function scTypes() {
  const T = ES.types, put = (id, base, o) => { const b = T[base]; if (b && !T[id]) T[id] = Object.assign({}, b, { id }, o); };
  put('sc_wolf', 'huilang', { name: '灰鬃狼' }); put('sc_boar', 'yezhu', { name: '鐵脊山豕' }); put('sc_ape', 'qz_silver_ape', { name: '裂岩猿', elite: false }); put('sc_hawk', 'qz_mist_crane', { name: '鐵羽鷂', elite: false });
  put('sc_apeking', 'qz_silver_ape', { name: '裂岩猿王' }); put('sc_king', 'qz_iron_boar', { name: '鐵脊獸王' }); put('sc_drummer', 'qz_blood_cultist', { name: '鼓手', elite: false }); put('sc_piper', 'qz_blood_cultist', { name: '驅獸使' });
}, 'shouchao:types');

// ================= 擺設：外觀那一份在 SC.look.* 放同名的函數就換掉 =================
// SC.look.yard(o) / outside(o) 整片自己擺；tent cart target drum nuRack medic pillar barricade(b, lod, 資料) 換單件
const look = (k, fn) => (b, lod, d) => (SC.look[k] || fn)(b, lod, d), WD = [.62, .47, .36], ROPE = [.72, .60, .42], LIN = [.86, .80, .68];
const SOLID = (w, h, d) => b => { b.mat(0); b.box(0, -.2, 0, w, h + .2, d); };
// 軍帳：四角斜拉的粗布，前面掀起一角
const tent = (b, lod, q) => { const W = 2.5, L = 3.1, H = 2.9, E = 1.25, c = q && q.c || [.74, .68, .54]; b.mat(M.CLOTH, c).aux(0); const two = (a, b1, c1, d1, k) => { b.ao(k || 1); b.face(a, b1, c1, d1); b.face(d1, c1, b1, a); };
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const z0 = lerp(-L, L, i / 3), z1 = lerp(-L, L, (i + 1) / 3), sag = i === 1 ? .10 : .04; b.seed(i * 31 + s * 7 & 255); two([s * W * 1.12, E - .1, z1], [s * W * 1.12, E - .1, z0], [0, H - sag, z0], [0, H - sag, z1], .95); two([s * W, 0, z1], [s * W, 0, z0], [s * W * 1.02, E + .02, z0], [s * W * 1.02, E + .02, z1], .72); } }
  two([-W, 0, -L], [W, 0, -L], [W, E, -L], [-W, E, -L], .7); two([-W, E, -L], [W, E, -L], [.02, H, -L], [-.02, H, -L], .85); for (const s of [-1, 1]) { two([s * W, 0, L], [s * W * .42, 0, L + .15], [s * W * .3, H * .74, L], [s * W, E, L], .75); two([s * W, E, L], [s * W * .3, H * .74, L], [s * .02, H, L], [s * .02, H, L], .85); }
  b.mat(M.CLOTH, [.40, .30, .20]); two([-W * .9, .02, -.6], [W * .9, .02, -.6], [W * .9, E - .1, -.6], [-W * .9, E - .1, -.6], .5); two([-W * .9, E - .1, -.6], [W * .9, E - .1, -.6], [W * .1, H * .84, -.6], [-W * .1, H * .84, -.6], .4); two([-W * .9, .03, L - .1], [W * .9, .03, L - .1], [W * .9, .03, -.6], [-W * .9, .03, -.6], .6); for (const s of [-1, 1]) two([s * W * .9, .02, -.6], [s * W * .9, .02, L - .2], [s * W * .9, E - .1, L - .2], [s * W * .9, E - .1, -.6], .5);
  if (lod < 2) { b.ao(.8); b.mat(M.WOOD, TC.dark); b.box(-.75, .30, .9, .9, .08, 2.0, {}); b.mat(M.CLOTH, [.62, .54, .42]); b.box(-.75, .38, .9, .84, .10, 1.9, { ch: .03 }); b.mat(M.CLOTH, LIN); b.box(-.75, .48, .25, .5, .10, .3, { ch: .04 }); b.mat(M.PLANK, WD); b.box(.75, 0, .4, .6, .42, .5, {}); b.mat(M.GLOW, [1, .62, .26]).aux(0); b.lathe(.75, .44, .4, [[0, 0], [.09, .03], [.10, .14], [.05, .22], [0, .23]], 9); }      // 帳裡：鋪位、箱子、一盞小燈（原來是一片黑）
  b.ao(1); b.mat(M.WOOD, TC.dark); b.pole([0, 0, L + .05], [0, H + .35, L + .05], .06, .05, 6, 0); b.pole([0, 0, -L - .05], [0, H + .35, -L - .05], .06, .05, 6, 0); b.pole([0, H, -L - .2], [0, H, L + .2], .05, .05, 6, 0);
  if (lod < 2) { b.mat(M.CLOTH, ROPE); for (const s of [-1, 1]) for (const z of [-L, 0, L]) { b.beam([s * W * 1.1, E, z], [s * (W + 1.5), .05, z * 1.12], .022, .022); b.mat(M.WOOD, TC.dark); b.pole([s * (W + 1.5), -.1, z * 1.12], [s * (W + 1.6), .3, z * 1.12], .035, .03, 5, 0); b.mat(M.CLOTH, ROPE); } b.mat(M.CLOTH, [.52, .12, .09]); two([-.24, H - .75, L + .13], [.24, H - .75, L + .13], [.24, H + .1, L + .13], [-.24, H + .1, L + .13]); } };
// 雙輪大車：載著成捆的箭、或糧袋
const cart = (b, lod, q) => { const n = lod === 0 ? 16 : lod === 1 ? 10 : 6; b.mat(M.PLANK, WD); b.box(0, .78, 0, 1.5, .12, 2.7, {}); b.mat(M.WOOD, TC.dark); for (const s of [-1, 1]) { b.beam([s * .62, .74, -1.4], [s * .5, .52, 3.0], .11, .13); b.box(s * .76, .9, 0, .07, .42, 2.7, { skip: 0 }); if (lod < 2) for (const z of [-1.1, 0, 1.1]) b.box(s * .81, .8, z, .06, .62, .09, { skip: 0 }); }
  for (const s of [-1, 1]) { b.mat(M.WOOD, TC.dark); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = (i + 1) / n * 2 * PI; b.beam([s * .98, .68 + Math.sin(a) * .64, -.1 + Math.cos(a) * .64], [s * .98, .68 + Math.sin(c) * .64, -.1 + Math.cos(c) * .64], .09, .10); if (i % 2 === 0) b.beam([s * .98, .68, -.1], [s * .98, .68 + Math.sin(a) * .62, -.1 + Math.cos(a) * .62], .05, .06); } b.mat(M.IRON, [.9, .88, .9]); b.pole([s * .86, .68, -.1], [s * 1.12, .68, -.1], .12, .10, 8, 2); } b.mat(M.WOOD, TC.dark); b.pole([-.98, .68, -.1], [.98, .68, -.1], .06, .06, 6, 0);
  const R = KP.rng(q && q.sd || .3); if (q && q.arrows) { for (let k = 0; k < (lod < 2 ? 14 : 4); k++) { const x = (k % 5 - 2) * .25, y = .98 + (k / 5 | 0) * .19; b.mat(M.WOOD, [.8, .62, .42]); b.pole([x, y, -1.3], [x, y + .03, 1.25], .05, .045, 5, 0); b.mat(M.CLOTH, LIN); b.pole([x, y + .03, 1.2], [x, y + .03, 1.62], .10, .085, 6, 2); } b.mat(M.CLOTH, ROPE); for (const z of [-.8, .6]) b.box(0, .9, z, 1.5, .62, .06, { skip: 4 }); } else if (!(q && q.bare)) for (let k = 0; k < 7; k++) KP.sack(b, lod, (k % 2 - .5) * .7, .88 + (k > 3 ? .42 : 0), -1 + (k % 4) * .62, 1.25, k & 1 ? [.90, .84, .66] : [.80, .68, .46], R); };
// 箭垛：草編的靶
const target = (b, lod) => { const n = lod === 0 ? 20 : lod === 1 ? 12 : 7; b.mat(M.WOOD, TC.dark); for (const s of [-1, 1]) b.beam([s * .7, 0, -.55], [s * .34, 2.1, .02], .09, .09); b.beam([0, 0, -1.1], [0, 1.8, -.05], .09, .09); b.push(0, 1.28, .1, 0, -.12); b.mat(M.STRAW, [.92, .78, .50]); b.pole([0, 0, -.12], [0, 0, .14], .78, .78, n, 3); b.mat(M.CLOTH, [.62, .14, .10]); b.pole([0, 0, .14], [0, 0, .155], .46, .46, n, 2); b.mat(M.CLOTH, LIN); b.pole([0, 0, .155], [0, 0, .165], .30, .30, n, 2); b.mat(M.CLOTH, [.62, .14, .10]); b.pole([0, 0, .165], [0, 0, .175], .13, .13, n, 2); if (lod < 2) for (const [x, y] of [[.12, .1], [-.2, .26], [.28, -.3], [.02, -.05]]) { b.mat(M.WOOD, [.8, .62, .42]); b.pole([x, y, .1], [x + .05, y + .12, .95], .016, .014, 4, 0); b.mat(M.CLOTH, [.9, .88, .84]); b.beam([x + .04, y + .10, .78], [x + .05, y + .12, .95], .09, .012); } b.pop(); };
// 藥攤：一口大鍋、曬乾的草藥、包箭頭的布捲
const medic = (b, lod) => { b.mat(M.WOOD, TC.dark); for (let i = 0; i < 3; i++) { const a = i * 2.09; b.beam([Math.sin(a) * .7, 0, Math.cos(a) * .7], [0, 1.75, 0], .06, .06); } b.mat(M.IRON, [.55, .54, .56]); b.lathe(0, .42, 0, [[0, 0], [.34, .05], [.52, .26], [.50, .44], [.46, .44], [.42, .28], [0, .16]], lod === 0 ? 18 : 9); b.mat(M.CERAMIC, [.36, .52, .40]); b.lathe(0, .72, 0, [[.46, 0], [0, .03]], 10); b.beam([0, 1.7, 0], [0, .9, 0], .02, .02); b.mat(M.GLOW, [1, .42, .12]).aux(0); b.lathe(0, .06, 0, [[.0, 0], [.26, .05], [.16, .16], [0, .30]], 7); b.mat(M.BARK, [.4, .3, .24]); for (let i = 0; i < 5; i++) { const a = i * 1.26; b.pole([Math.sin(a) * .62, .05, Math.cos(a) * .62], [Math.sin(a) * .1, .12, Math.cos(a) * .1], .06, .05, 5, 0); }
  b.push(1.9, 0, .2, .25); b.mat(M.PLANK, WD); b.box(0, .62, 0, 1.7, .08, .8, { skip: 0 }); b.mat(M.WOOD, TC.dark); for (const x of [-.75, .75]) for (const z of [-.3, .3]) b.box(x, 0, z, .08, .64, .08, {}); if (lod < 2) { b.mat(M.CLOTH, LIN); for (let i = 0; i < 4; i++) b.pole([-.6 + i * .3, .78, -.2], [-.6 + i * .3, .78, .12], .09, .09, 8, 3); for (let i = 0; i < 3; i++) KP.jar(b, lod, .45 + (i % 2) * .22, .70, -.2 + i * .2, .10, .24, [.52, .40, .30], 1); } b.pop(); };
// 血骨鼓：獸骨撐起的大鼓，皮上有暗紅的筋（+z 是鼓面）
const drum = (b, lod) => { const n = lod === 0 ? 26 : lod === 1 ? 16 : 9; b.push(0, 1.95, 0, 0, -.10); b.mat(M.LACQ, [.30, .07, .06]); b.pole([0, 0, -.75], [0, 0, 0], 1.22, 1.42, n, 0); b.pole([0, 0, 0], [0, 0, .75], 1.42, 1.22, n, 0); b.mat(M.CLOTH, [.70, .50, .40]); b.pole([0, 0, .73], [0, 0, .77], 1.20, 1.19, n, 2); b.pole([0, 0, -.77], [0, 0, -.73], 1.19, 1.20, n, 1); if (lod < 2) { b.mat(M.CLOTH, [.42, .05, .04]); for (let i = 0; i < 7; i++) { const a = i * .9 + .3; let x = 0, y = 0; for (let k = 0; k < 4; k++) { const q = a + Math.sin(i * 3 + k * 2) * .35, X = x + Math.sin(q) * .29, Y = y + Math.cos(q) * .29; b.beam([x, y, .785], [X, Y, .785], .045 - k * .008, .02); x = X; y = Y; } } b.mat(M.IRON, [.62, .52, .44]); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; for (const z of [.66, -.66]) b.pole([Math.sin(a) * 1.22, Math.cos(a) * 1.22, z], [Math.sin(a) * 1.30, Math.cos(a) * 1.30, z], .045, .03, 5, 2); } } b.pop();
  b.mat(M.PLASTER, [.92, .86, .74]).aux(0); for (const s of [-1, 1]) for (const z of [-.62, .62]) { let p = [s * 1.0, 0, z * 1.6]; for (let i = 0; i < 5; i++) { const t = (i + 1) / 5, q = [s * (1.0 + Math.sin(t * PI) * .78), t * 3.9, z * (1.6 - t * .9)]; b.pole(p, q, .15 - i * .022, .13 - i * .022, lod === 2 ? 4 : 7, 0); p = q; } } for (const z of [-.6, .6]) b.pole([-1.3, .42, z], [1.3, .42, z], .13, .13, 7, 0);
  if (lod < 2) { b.mat(M.PLASTER, [.90, .84, .72]); b.lathe(0, 3.62, .2, [[0, 0], [.2, .05], [.26, .22], [.2, .42], [0, .48]], 9); for (const s of [-1, 1]) { b.pole([s * .2, 3.95, .2], [s * .62, 4.3, .25], .08, .05, 6, 0); b.pole([s * .62, 4.3, .25], [s * .72, 4.85, .3], .05, .01, 6, 0); } b.mat(M.DARK, [.2, .1, .08]); for (const s of [-1, 1]) b.box(s * .1, 3.78, .42, .09, .10, .06, {}); } };
// 獸群撞塌又堆起來的木柵：斷木、車輪、荊條（門；沒有 lod）
function barricade(b, d) {
  if (SC.look.barricade) return SC.look.barricade(b, 0, d); const w = d.w, R = KP.rng((d.x * .37 + d.z * .11 + 9) % 1), H = d.h; b.box(0, 0, 0, .01, .01, .01);
  for (let i = 0; i < 24; i++) { const x = -w / 2 + (i + .5) * w / 24, a = (R() - .5) * 1.5, l = 2.4 + R() * 1.8, y = R() * .8, r = .10 + R() * .09, t = .72 + R() * .4; b.mat(M.BARK, [.74 * t, .60 * t, .48 * t]).aux(0); b.seed(i * 47 & 255); b.pole([x - Math.sin(a) * l / 2, y - .3, (R() - .5) * 1.0], [x + Math.sin(a) * l / 2, Math.min(H, y + Math.cos(a) * l), (R() - .5) * .9], r, r * .75, 7, 3); }
  b.mat(M.PLANK, WD); for (let i = 0; i < 9; i++) { b.push(-w / 2 + R() * w, .3 + R() * 1.5, (R() - .5) * .8, R() * .8 - .4, R() * .5, (R() - .5) * 1.6); b.box(0, 0, 0, 1.9 + R(), .22, .07, { skip: 0 }); b.pop(); }
  for (let i = 0; i < 5; i++) { const x = -w / 2 + 1.3 + i * (w - 2.6) / 4; b.mat(M.WOOD, [.6, .46, .36]); b.pole([x - .8, -.2, -1.0], [x + .7, 2.6, .9], .10, .03, 6, 0); b.pole([x + .8, -.2, -1.0], [x - .7, 2.5, .9], .10, .03, 6, 0); }
  b.push(w * .22, .72, .55, .2, -.4); b.mat(M.WOOD, TC.dark); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, c = (i + 1) / 14 * 6.283; b.beam([Math.cos(a) * .72, Math.sin(a) * .72, 0], [Math.cos(c) * .72, Math.sin(c) * .72, 0], .11, .09); if (i % 2 === 0) b.beam([0, 0, 0], [Math.cos(a) * .7, Math.sin(a) * .7, 0], .06, .05); } b.pop();
}
const hedge = (b, lod) => { b.mat(M.WOOD, [.62, .48, .38]); b.pole([-1.9, .75, 0], [1.9, .75, 0], .12, .12, lod < 2 ? 7 : 4, 3); const n = lod < 2 ? 9 : 5; for (let i = 0; i < n; i++) { const x = -1.7 + i * 3.4 / (n - 1), a = i & 1 ? 1 : -1; b.pole([x, -.1, -a * .95], [x, 1.55, a * .95], .075, .02, lod < 2 ? 6 : 4, 0); } };
const pillar = (b, lod, q) => { const R = KP.rng(q[0] * .013 + .5), N = lod === 0 ? 13 : lod === 1 ? 10 : 7, m = lod === 2 ? 5 : 9, H = q[3] + .6, C = SC.kit.LAYER; let y = -.6; b.mat(M.ROCK, [1, 1, 1], 1).aux(4); const jag = Array.from({ length: N }, () => .85 + R() * .28), ring = (y, r, tw, ox, oz, j) => jag.map((k, i) => { const a = (i + tw) / N * 6.283, q = r * (k + (j ? (Math.sin(i * 7.1 + j * 3.7) * .5) * .09 : 0)); return [Math.sin(a) * q + y * .05 + (ox || 0), y + (j ? Math.sin(i * 2.3 + j) * .07 : 0), Math.cos(a) * q + (oz || 0)]; }); let r = q[2] * 1.05, L0 = ring(y, r * 1.12, 0);
  for (let i = 0; i < m; i++) { const h = H / m * (.7 + R() * .6), t = i / m, c = C[(i * 2 + 1) % 6], v = .95 + R() * .22, r1 = r * (.92 + R() * .16) * (1 - t * .22), ox = (R() - .5) * r * .22, oz = (R() - .5) * r * .22, L1 = ring(Math.min(q[3], y + h * .80), r1, R() * .2, ox, oz, i + 1), L2 = ring(Math.min(q[3], y + h), r1 * (lod === 2 ? .96 : .90 + R() * .05), R() * .2, ox, oz, i + 1.5); b.mat(M.ROCK, [(c[0] * .5 + .33) * v, (c[1] * .5 + .29) * v, (c[2] * .5 + .25) * v], 1).aux(4); b.seed(40); for (const [A, B] of [[L0, L1], [L1, L2]]) for (let k = 0; k < N; k++) { const n = (k + 1) % N; b.face(A[k], A[n], B[n], B[k]); } L0 = L2; y += h; }
  const T = L0; for (let k = 1; k < N - 1; k++) b.tri(T[0], T[k], T[k + 1], .5, 1, .5); };
SC.props = { tent, cart, target, medic, drum, barricade, hedge, pillar };

// 校場：軍帳靠兩邊山腳，糧車與箭車靠近石階，中間空出來
function yard(o) {
  for (const l of o.F.lamps) if (l.rest) MD.shell.restLamp(o, Object.assign({ k: .42 }, l));
  for (const l of o.F.fires) if (l.id[0] === 'y') { o.at(l.x, l.z, 0, (b, lod) => { if (lod === 3) { b.box(0, 0, 0, .7, 1, .7, { skip: 4 }); return; } FI.body.bowl(b, lod, l.y); }, { r: 2 }); o.lamp({ x: l.x, y: l.y + .25, z: l.z, R: 9, k: .45, h: .55, c: [1, .58, .28] }); }
  if (SC.look.yard) return SC.look.yard(o);
  const put = (k, fn, x, z, yaw, sz, d) => { o.at(x, z, yaw, (b, lod) => { if (lod === 3) SOLID(...sz)(b); else look(k, fn)(b, lod, d); }, { r: Math.max(sz[0], sz[2]) * .8 }); o.block(x, z, [sz[0], sz[2], yaw]); };
  put('tent', tent, -21.4, -51, PI / 2, [5.2, 2.4, 6.4], { c: [.76, .70, .56] }); put('tent', tent, -18.7, -40.8, PI / 2 - .06, [5.2, 2.4, 6.4], { c: [.70, .64, .50] }); put('tent', tent, 21.4, -50.6, -PI / 2, [5.2, 2.4, 6.4], { c: [.72, .67, .54] });
  put('cart', cart, 17.6, -31.6, .3, [2, 1.5, 3], { arrows: true, sd: .2 }); put('cart', cart, -17.4, -31.4, -.25, [2, 1.5, 3], { arrows: true, sd: .7 }); put('cart', cart, 13.4, -52.4, 1.9, [2, 1.6, 3], { sd: .4 });
  for (const [x, z] of [[19.6, -44.6], [19.6, -42.2]]) put('target', target, x, z, -PI / 2, [1.4, 2, .9]);
  put('medic', medic, -13.6, -51.5, .5, [1.5, 1.6, 1.5]); o.block(-11.8, -51.8, 1.1);
  o.at(-15.8, -35.6, .2, (b, lod) => { if (lod === 3) { SOLID(3.2, 1.2, 1.6)(b); return; } const R = KP.rng(.61); for (let i = 0; i < 11; i++) KP.sack(b, lod, -1.2 + (i % 4) * .76 + (i > 7 ? .4 : 0), i > 7 ? .92 : i > 3 ? .46 : 0, (i % 3 - 1) * .34, 1.35, i % 3 ? [.88, .82, .64] : [.76, .62, .42], R); }, { r: 2.4 }); o.block(-15.8, -35.6, [3.4, 1.8, .2]);
  o.at(12, -46.2, .4, (b, lod) => { if (lod === 3) { SOLID(1.8, 1.0, .9)(b); return; } for (let i = 0; i < 4; i++) KP.jar(b, lod, (i % 2) * .62 - .3, 0, (i >> 1) * .6 - .3, .29, .72, i & 1 ? [.50, .38, .28] : [.40, .32, .26], 1); }, { r: 1.6 }); o.block(12, -46.2, 1);
  for (const [x, z, c] of [[-10.6, -55, [.44, .06, .05]], [10.6, -55, [.44, .06, .05]], [-4.6, -55.4, [.10, .13, .20]], [4.6, -55.4, [.10, .13, .20]]]) o.at(x, z, 0, (b, lod) => { if (lod === 3) { b.box(0, 0, 0, .2, 3, .2); return; } b.mat(M.WOOD, TC.dark); b.pole([0, -.3, 0], [0, 6.6, 0], .08, .05, lod ? 5 : 8, 0); b.mat(M.IRON, [1.3, 1.2, 1]); b.lathe(0, 6.6, 0, [[.05, 0], [.09, .06], [.03, .16], [0, .4]], 6); KP.banner(b, lod, .82, 6.3, 0, 1.5, 4.2, c); }, { r: 5 });
  // 號角臺、令旗：關牆根，正對校場
  o.block(20.6, WZ - 11.4, [3.6, 1.2, 0]); o.block(-20.6, WZ - 11.4, [3.6, 1.2, 0]); o.block(12.4, WZ - 13.4, [2.6, 1.5, 0]); o.block(-12.4, WZ - 13.4, [2.6, 1.5, 0]); o.block(9.2, WZ - 12, 1); o.block(-9.2, WZ - 12, 1);
  // 牆頭：備用的滾石靠著城樓欄杆，一架一塊
  for (const q of SC.rocks) o.at(q.x, q.z, 0, (b, lod) => { if (SC.look.rock) return SC.look.rock(b, lod, q); if (lod === 3) { b.mat(0); b.box(0, 0, 0, 1.3, 1.4, 1.1); return; } b.mat(M.WOOD, TC.dark); for (const s of [-1, 1]) { b.beam([s * .55, .12, -.75], [s * .55, .12, .75], .14, .16); b.beam([s * .55, .1, -.7], [s * .55, .8, -.42], .1, .1); } b.mat(M.ROCK, [.78, .74, .68]).aux(0); b.lump(0, .82, .05, .68, .66, .66, lod === 0 ? 14 : 8, lod === 0 ? 10 : 6, .16, KP.rng(q.x * .03 + .5)); }, { r: 2 });
}

// 谷裡一區一個樣子：閘外滿地的鈍箭、斷車坡翻倒的車、枯河床的漂木、亂石隘立著的大石；邊上幾棵枯樹
function relics(o) {
  const KT = SC.kit, R0 = KP.rng(.283), hh = (x, z) => o.h(x, z);
  // 斷車坡：車翻在坡邊，糧袋、車輪、車板散了一地
  for (const [x, z, y, sd] of [[-25.4, -30.2, .7, .2], [-14.6, -32.6, -1.1, .6], [-28.2, -19.6, 2.5, .9]]) { o.block(x, z, 1.7);
    o.at(x, z, y, (b, lod) => { if (lod === 3) { SOLID(1.5, 1.8, 3)(b); return; } const R = KP.rng(sd); b.push(.55, 1.02, 0, 0, .05, 1.36 + sd * .2); cart(b, lod, { bare: true, sd }); b.pop();
      b.mat(M.WOOD, TC.dark); b.push(-1.7, .10, 1.5, sd * 6, .12, .08); const n = lod === 0 ? 16 : 8; for (let i = 0; i < n; i++) { const a = i / n * 6.283, c = (i + 1) / n * 6.283; b.beam([Math.cos(a) * .66, 0, Math.sin(a) * .66], [Math.cos(c) * .66, 0, Math.sin(c) * .66], .10, .09); if (i % 2 === 0) b.beam([0, 0, 0], [Math.cos(a) * .64, 0, Math.sin(a) * .64], .06, .05); } b.pop();
      for (let i = 0; i < 5; i++) KP.sack(b, lod, -1.0 - R() * 1.5, 0, -1.6 + i * .75 + R() * .3, 1.2, i & 1 ? [.88, .80, .62] : [.74, .60, .42], R);
      b.mat(M.PLANK, WD); for (let i = 0; i < 7; i++) { b.push(-2.4 + R() * 3.6, .05 + R() * .06, -2.2 + R() * 4.4, R() * 6.3, (R() - .5) * .16, (R() - .5) * .2); b.box(0, 0, 0, 1.1 + R() * .9, .05, .2, { skip: 0 }); b.pop(); } }, { r: 3.6 }); }
  // 亂石隘、枯河床：立著的大石，一大帶兩小。高的四根，上半截是機關（SC.tall，3d-kit 立起來）：擋到鏡頭時收掉，只剩這裡的底
  for (const [x, z, r, sq, sd] of [[-17.4, 8.4, 1.7, 1.55, .31], [-24.2, 16.6, 1.6, 1.8, .52], [-14.2, 28.4, 1.9, 1.5, .77], [-6.2, 16.8, 1.25, 1.35, .13], [28.2, -8.6, 1.6, 1.0, .44], [23.2, 9.2, 1.5, 1.2, .66]]) { o.block(x, z, r * .95);
    o.at(x, z, sd * 6.28, (b, lod) => { if (lod === 3) { SOLID(r * 1.5, r * sq * 1.6, r * 1.5)(b); return; } if (sq > 1.3) pillar(b, lod, [x, z, r * .90, .7]); else KT.stone(b, lod, r, sd, .8); b.push(r * .95, -.1, r * .5, 2, .2, 0); KT.stone(b, lod, r * .55, (sd * 7) % 1, .66); b.pop(); b.push(-r * .8, -.1, -r * .55, 4, 0, .25); KT.stone(b, lod, r * .42, (sd * 13) % 1, .66); b.pop(); }, { r: r * 2.4 }); }
  // 枯樹：都在人走不到的坡腳
  const T = []; for (let i = 0; i < 900 && T.length < 11; i++) { const x = (R0() - .5) * 84, z = -54 + R0() * 112, d = o.cv.at(x + o.slot.x, z + o.slot.z).d; if (d < 1.0 || d > 2.6 || T.some(q => hyp(q[0] - x, q[1] - z) < 11)) continue; T.push([x, z]); }
  T.forEach(([x, z], i) => o.at(x, z, i * 1.9, (b, lod) => { if (lod < 3) KT.tree(b, lod, (i * .137 + .21) % 1, 6 + i % 3 * 1.3, 0); }, { y: hh(x, z) + .1, r: 7, solid: false }));
  o.at(24.6, -9.2, -.9, (b, lod) => { if (lod < 3) { b.push(0, -.12, 0, 0); KT.tree(b, lod, .37, 6.4, 1); b.pop(); } }, { r: 6, solid: false });
  // 關上射下來的箭：箭頭包著布，斜斜插在土裡或躺著
  const A = []; for (let i = 0; i < 64; i++) { const x = (R0() - .5) * 24, z = -51 + R0() * R0() * 34, d = o.cv.at(x + o.slot.x, z + o.slot.z).d; if (d < .6) A.push([x, z, R0(), R0()]); }
  for (let k = 0; k < 4; k++) { const L = A.filter((q, i) => i % 4 === k && hyp(q[0] - 4.2, q[1] + 46.4) > 2.9);      /* 收尾那個小兵睡的地方（3i 的 NAP）與鏡頭前空出來 */  o.at(0, -44, 0, (b, lod) => { if (lod > 1) return; for (const [x, z, a, c] of L) { const y = hh(x, z), lie = c < .35, yw = Math.PI + (a - .5) * 1.3; b.push(x, y + (lie ? .06 : -.02), z + 44, yw, lie ? 0 : -(.7 + c * .5)); b.mat(M.WOOD, [.80, .62, .42]); b.pole([0, 0, 0], [0, 0, 1.25], .022, .018, 5, 0); b.mat(M.CLOTH, [.62, .14, .10]); b.beam([0, 0, 1.0], [0, 0, 1.24], .13, .014); b.beam([0, 0, 1.0], [0, 0, 1.24], .014, .13); if (lie) { b.mat(M.CLOTH, LIN); b.pole([0, 0, -.12], [0, 0, .1], .06, .05, 6, 3); } b.pop(); } }, { y: 0, r: 14, noSh: true, solid: false }); }
}
function outside(o) {
  for (const l of o.F.lamps) if (l.rest) MD.shell.restLamp(o, Object.assign({ k: .42 }, l));
  for (const l of o.F.fires) if (!/^f[12]$/.test(l.id)) { o.at(l.x, l.z, 0, (b, lod) => { if (lod === 3) { b.box(0, 0, 0, .6, 1, .6, { skip: 4 }); return; } FI.body.bowl(b, lod, l.y); }, { r: 2 }); o.lamp({ x: l.x, y: l.y + .25, up: true, z: l.z, R: 9, k: .48, h: .5, c: [1, .44, .16] }); }
  o.block(9.2, -55, 1); o.block(-9.2, -55, 1);
  if (SC.look.outside) return SC.look.outside(o);
  relics(o);
  for (const [x, z, y] of [[-6.4, -39.4, .5], [-9.4, -45, 1.4], [8.8, -40.6, -.7]]) { o.at(x, z, y, (b, lod) => { if (lod === 3) SOLID(3.6, 1.1, .8)(b); else hedge(b, lod); }, { r: 3 }); o.block(x, z, [3.8, 1.6, y]); }
  for (const q of SC.drums) { o.at(q.x, q.z, q.yaw, (b, lod) => { if (lod === 3) SOLID(2.8, 3, 1.6)(b); else look('drum', drum)(b, lod, q); }, { r: 4 }); o.block(q.x, q.z, 1.7); }
  for (const q of SC.pillars) { o.at(q[0], q[1], 0, (b, lod) => { if (lod < 3) look('pillar', pillar)(b, lod, q); }, { r: q[3], solid: false }); o.block(q[0], q[1], q[2] + .1); }
}

// ================= 門：鎮西關裡的鼓臺 =================
// 大門內、道路北側，火盆與木箱後面：一面守關的大鼓、一座刻著關名的石碑。走近就能按
{
  const lx = 8.9, lz = -16.4, a = XG.W(lx, lz), h = XG.W(lx - 3.3, lz), y = hAt(a.x, a.z), yaw = XG.yaw - PI / 2;      // 鼓面朝大街
  DEF.doors.xiguan = { x: h.x, y: hAt(h.x, h.z) + .05, z: h.z, yaw: XG.yaw }; const m = XG.W(0, lz - 6); DEF.mouth = { x: m.x, z: m.z };
  K.add({ k: 'fuben', x: a.x, z: a.z, r: 4, fn(b, lod) {
    b.push(a.x, y, a.z, yaw); if (lod === 3) { b.mat(0); b.box(0, -.5, -.1, 3.2, .95, 2.4); b.box(0, .4, -.1, 1.9, 2.1, 1.3); b.pop(); return; } const n = lod === 0 ? 26 : lod === 1 ? 16 : 9, IR = [1.1, 1.1, 1.15];
    b.mat(M.ASHLAR, [.86, .86, .83]).aux(1); b.box(0, -.6, -.1, 3.2, .94, 2.4, { ch: .05 }); b.mat(M.STONE, [1.02, 1.01, .97]); b.box(0, .34, -.1, 3.36, .12, 2.56, { ch: .03 }); b.box(0, -.3, 1.4, 1.7, .48, .6, { ch: .03 });
    b.push(0, 1.62, -.1, 0, -.06); b.mat(M.LACQ, TC.red); b.pole([0, 0, -.55], [0, 0, 0], .84, .96, n, 0); b.pole([0, 0, 0], [0, 0, .55], .96, .84, n, 0); b.mat(M.CLOTH, [.92, .84, .66]); b.pole([0, 0, .54], [0, 0, .57], .83, .82, n, 2); b.pole([0, 0, -.57], [0, 0, -.54], .82, .83, n, 1); if (lod < 2) { b.mat(M.CLOTH, [.50, .10, .07]); b.pole([0, 0, .57], [0, 0, .575], .34, .34, n, 2); b.mat(M.CLOTH, [.92, .84, .66]); b.pole([0, 0, .575], [0, 0, .58], .27, .27, n, 2); b.mat(M.IRON, [1.5, 1.2, .7]); for (let i = 0; i < 24; i++) { const q = i / 24 * 6.283; b.pole([Math.sin(q) * .845, Math.cos(q) * .845, .47], [Math.sin(q) * .90, Math.cos(q) * .90, .47], .032, .02, 5, 2); } for (const s of [-1, 1]) b.lathe(s * .96, -.06, 0, [[0, 0], [.07, .02], [.07, .10], [0, .12]], 8); } b.pop();
    b.mat(M.WOOD, TC.dark); for (const s of [-1, 1]) { b.box(s * 1.12, .46, -.1, .16, 1.75, .2, { ch: .02 }); b.beam([s * 1.12, .5, -.85], [s * 1.12, 1.4, -.12], .1, .12); b.beam([s * 1.12, .5, .65], [s * 1.12, 1.4, -.08], .1, .12); b.box(s * 1.12, .44, -.1, .22, .14, 1.7, {}); } b.beam([-1.2, .98, -.1], [1.2, .98, -.1], .12, .12); b.beam([-1.24, 2.62, -.1], [1.24, 2.62, -.1], .15, .16);
    if (lod < 2) { KP.textBoard(b, lod, 0, 2.62, .06, 1.7, .46, XG.word, [.20, .11, .22], 1, { fc: [1.0, .74, .34] }); for (const s of [-1, 1]) { b.mat(M.WOOD, [.8, .62, .42]); b.beam([s * .55, .5, .82], [s * .34, 1.06, .60], .05, .05); b.mat(M.CLOTH, [.50, .10, .07]); b.lathe(s * .33, 1.02, .59, [[0, 0], [.08, .04], [.08, .12], [0, .16]], 7); } }
    for (const s of [-1, 1]) { b.mat(M.WOOD, TC.dark); b.pole([s * 1.42, .4, -.95], [s * 1.42, 4.9, -.95], .055, .04, lod ? 5 : 8, 0); KP.banner(b, lod, s * 1.42 + s * .46, 4.7, -.95, .84, 2.5, s > 0 ? [.44, .06, .05] : [.10, .13, .20]); }
    b.pop(); } });
  const l = XG.W(lx - 1.5, lz + 1.5); K.lamp({ x: l.x, y: y + 2.0, z: l.z, R: 6, k: .6, h: 0, c: [1, .6, .28], ck: 0 });
  XX.onReady(() => { const F = XX.playerFx, p = XG.W(lx - 1.7, lz); if (!F || !F.addInteractable) return; const it = { id: 'fb_shouchao', x: p.x, z: p.z, y: y + .2, r: 2.8, prio: .8, label: '擂鼓・鎮西關獸潮', onInteract: () => XX.fuben.open('shouchao') }; Object.defineProperty(it, 'off', { get: () => ES.inCombat > 0 }); F.addInteractable(it); }, 'shouchao:door');
}

// ================= 家飾：小床弩 =================
{
  const IN = XX.interior, H = XX.home; if (IN && IN.kind && H && H.item) {
    IN.kind('fb_nuchuang', { size: [.62, .72], h: .46, layer: 'top', contact: .3, build(b) {
      b.mat(M.WOOD, [.34, .20, .15]).aux(0); b.box(0, 0, 0, .56, .045, .66, { ch: .012 }); b.box(0, .045, 0, .50, .02, .60, { ch: .008 }); b.mat(M.BRONZE || M.IRON, [.95, .74, .42]); b.box(0, .012, .333, .20, .024, .006, {});
      b.push(0, .065, -.02, 0); b.m = b.m.map(v => v * .138); XG.bowGun(b, 1); b.pop();
    } });
    H.item('nuchuang', { name: '小床弩', k: 'fb_nuchuang', cat: 'furn', sz: 'small', el: '木', cost: {}, gift: 1, load: 0, text: '守關的兵用邊角料削的。弦上得緊，箭頭包著布，射得到對面的牆。' });
  }
}
