// 99-sx-sz-0-map.js — 〈汴河水寨・冬衣〉的打底：登記、兩層的廳與通道、水柵、存點、燈、敵人組（暫代）、資料表、汴河渡口的小舢板、家飾，以及先頂著用的樣子。
//   建造單與接口：docs/modules/fuben-shuizhai.md。外觀、規矩與潛行、首領與河上三份各寫在自己的檔案，用同一個 XX.modi.floor('shuizhai', 1 | 2, {…}) 補上。
const XX = window.XX, MD = XX && XX.modi, K = XX && XX.qzKit; if (!MD || !MD.fires || !MD.shell || !MD.shell.river || !K || !XX.fuben) return;
const M = K.M, P = S.player, ES = XX.enemySys, FI = MD.fires, hyp = Math.hypot, PI = Math.PI;

// ================= 共用的數字與資料表（樓層座標；第一個鍵是層） =================
const SZ = XX.shuizhai = { WY: -1.2, SHOAL: -1.35, look: {} };
SZ.reeds = { 1: [[-7.5, -27, 3], [6.5, -18, 3], [-5, -13.5, 2.6], [8.5, -28, 2.4], [-30, -3, 3.4], [-21.5, 6.5, 3], [-31, 8, 2.8], [-22.5, -4.5, 2.4]], 2: [] };      // [x, z, 半徑]：高蘆葦，站進去看不見
SZ.gongs = { 1: [{ id: 'g_a3w', x: -33, z: 4, group: 'a3w' }, { id: 'g_a3e', x: 31, z: 8, group: 'a3e' }, { id: 'g_a4', x: 9, z: 32, group: 'a4' }], 2: [{ id: 'g_b2', x: 10, z: -20, group: 'b2' }, { id: 'g_b3e', x: 35, z: 1, group: 'b3e' }, { id: 'g_b4', x: 12, z: 14, group: 'tou' }] };
SZ.winch = { 1: [{ id: 'w_a4', x: 6.5, z: 36, door: 'gate1' }], 2: [{ id: 'w_b2', x: 6.5, z: -14, door: 'gate2' }] };
SZ.bows = { 1: [], 2: [{ id: 'bow_n', x: -33.5, z: 0, yaw: PI / 2 }, { id: 'bow_s', x: -30, z: -11, yaw: PI / 3 }] };
SZ.crew = { 1: [], 2: [[33, -9], [35, -7], [36, -3.5], [34.5, .5], [31.5, 3], [29, 4.5]].map((p, i) => ({ id: 'c' + i, x: p[0], z: p[1], yaw: -PI / 2 + (i - 2.5) * .25 })) };
SZ.bales = { 1: [], 2: [-7, -5, -3, -1, 1, 3, 5, 7].map((x, i) => ({ id: 'k' + i, x, z: 55.4 + (i & 1) * 1.3, y: .5 })) };      // 在貨船上（走不到的那一側）
SZ.posts = { 1: [], 2: [{ id: 'p_w', x: -9.5, z: 36 }, { id: 'p_e', x: 9.5, z: 36 }, { id: 'p_n', x: 0, z: 50.5 }] };      // 繫鐵鍊的大樁
SZ.gaps = { 1: [], 2: [{ x: 38.2, z: -4, yaw: -PI / 2 }, { x: 33.2, z: -13, yaw: -PI / 6 }, { x: 33.2, z: 5, yaw: -2.6 }] };      // 二當家翻上來的缺口（台邊，yaw 朝台內）
SZ.ship = { 2: { x: 0, z: 57.5, yaw: PI / 2 } };      // 貨船
SZ.bag = () => { const B = MD.run && MD.run.bag; if (!B) return null; if (!B.sz || typeof B.sz !== 'object') B.sz = {}; const g = B.sz; for (const k of ['bow', 'crew', 'seen', 'gong', 'out']) if (!Array.isArray(g[k])) g[k] = []; g.wet |= 0; g.chain |= 0; return g; };      // bow 廢掉的弩、crew 解開的人、out 捏熄的燈
if (XX.wangu && XX.wangu.share) XX.wangu.share.add('shuizhai').add('bianhe');

const D = XX.fuben.def('shuizhai', {
  name: '汴河水寨', seal: '水', door: 'dock', last: 2, night: true, past: z => !!(z.done && z.done.c3_11),
  tag: { now: '今夜的水寨', past: '舊影' },
  lore: { now: '東城湊的冬衣，要送給上游鄉下的孤兒過冬。\n連船帶人，扣在上游的水寨裡。\n老槳頭解開了一條小舢板。\n「天黑了再走。燈照得到的地方，他們也看得到。」', past: '陣靈把那一夜的水影留在這裡。\n水是假的，衣裳還是想讓人把它帶回去。' },
  rw: { mats: [['tr_25', 2], ['it_51', 2]], furn: 'yudeng' }, page: '八大包棉衣，趕在冬天前送到了。',
  clear: { now: ['冬衣歸城', '八大包棉衣，八十多雙鞋，一雙也沒少。'], past: ['水影散了', '船燈還亮著。'] },
  words: { seal: '水', up: '上岸', left: '小舢板把你送回了渡口。', exit: '回去的船', exitText: '要回渡口嗎？走過的路記著，明天以前都可以回來接著走。', exitWon: '衣裳找回來了。要回去了嗎？', restSeal: '燈', downSub: '往水寨裡走', back: '回到剛才的燈旁', fail: '河上起了大霧，今天進不去。', again: '回到最近的燈旁。\n身上的東西一樣不少。' }
});

// ================= 兩層共用 =================
const MOOD = { amb: [.68, .80, 1.06], sun: [.56, .67, .94], dir: [-.45, .62, .64], hor: [.070, .105, .150], fog: .16, dark: 1 };
const LIVE = [12, 12, 16, 20], TURN = [2, 3, 4];      // 一次最多幾個人一起出手，其餘的圍著繞
const FIRE = { hand: 0, open: true, bounce: 0 };
const seeK = () => FI.at(P.x, P.z) > .22 ? 1 : .55;      // 暗處要走很近才看得到你
// 一組只在人走到自己那一廳（外加幾步）才站出來：別區叫不醒
const holdAt = i => run => { const h = run.F.halls[i]; return hyp(P.x - run.s.x - h.x, P.z - run.s.z - h.z) > h.r + 4; };
const G = (id, hall, live, list, q) => Object.assign({ id, hall, live, list, near: 60, away: 7, hold: holdAt(hall) }, q);
// 凶險、絕境多出來的人：組醒的時候補進去（more.hard / more.top，top 是絕境全部多的）
const moreOnWake = (Q, run) => { const m = Q.def.more, L = m && (run.dif >= 2 ? m.top || m.hard : run.dif === 1 ? m.hard : null); for (const [t, n] of L || []) for (let i = 0; i < n; i++) Q.left.push([t, {}]); };
// 燈：pinch = 主角捏得熄（規矩那一份做）。全部 temp：進場就亮，不算點燈
const lamp = (id, x, z, o) => Object.assign({ id, x, z, kind: 'post', y: 2.3, R: 13, k: 1.25, size: .17, body: false, act: false, temp: true }, o);
const pan = (id, x, z, o) => lamp(id, x, z, Object.assign({ kind: 'bowl', y: 1.15, R: 15, k: 1.4, size: .30 }, o));
const enter = run => { const b = SZ.bag(); for (const f of FI.list()) if (f.d.temp && !b.out.includes(f.id)) FI.set(f.id, true, { quick: true }); };
const rest = (id, x, z, yaw, name, text) => ({ id, rest: true, x, z, yaw, name, text });

MD.floor('shuizhai', 1, {
  name: '蘆葦灣', turn: TURN, softTele: true, sub: '汴河水寨・蘆葦灣', seal: '水', line: '水面上浮著燈影。遠處有人在划拳。', minP: 20, base: 20, live: LIVE,
  lore: '蘆葦比人高。浮橋一節一節，通向亮著燈的地方。',
  halls: [{ x: 0, z: -47, r: 8, h: -.3, H: 12, w: 5 }, { x: 0, z: -22, r: 15, h: -1.35, H: 12, w: 5 }, { x: -26, z: 2, r: 11, h: -1.35, H: 12, w: 5 }, { x: 24, z: 4, r: 11, h: 0, H: 12, w: 5 }, { x: 0, z: 26, r: 14, h: 0, H: 12, w: 5 }, { x: -32, z: 26, r: 8, h: 0, H: 12, w: 5 }],
  ways: [
    { p: [[0, -41, -.3], [0, -35, -1.35]], w: 4, H: 10 },                                  // 淺灣 → 淺灘
    { p: [[-10, -14, -1.35], [-20, -5, -1.35]], w: 3.4, H: 10 },                           // 木樁小道 → 蘆葦深處
    { p: [[10, -14, -1.35], [13, -11, -.2], [19, -3, 0]], w: 3.4, H: 10 },                 // 浮橋 → 哨樓
    { p: [[-19, 9, -1.35], [-15, 13, -.4], [-9, 19, 0]], w: 3.5, H: 10 }, { p: [[19, 11, 0], [10, 19, 0]], w: 3.5, H: 10 },      // 兩路 → 水柵台
    { p: [[-28, 11, -1.35], [-31, 20, 0]], w: 3.4, H: 10 },                                // → 漁寮
    { p: [[0, 38, 0], [0, 47.5, 0]], w: 4, H: 10 }                                         // 水柵後面
  ],
  rough: 0, blend: 1, shell: { kind: 'river', wy: SZ.WY }, mood: MOOD, fire: FIRE, seeK,
  start: { x: 0, z: -49, yaw: 0 }, exit: { x: 0, z: -53, label: '回去的船' }, down: { x: 0, z: 45.5, r: 3, label: '往水寨裡走', when: r => r.done.has('a4') },
  lamps: [rest('cp1', 9, 22, -2.2, '柵邊的風燈', '柵邊掛著一盞舊風燈。\n水聲蓋住了人聲。倒下的話，會從這裡再站起來。')],
  doors: [{ id: 'gate1', x: 0, z: 42, w: 9.4, h: 3.6, open: 'a4', frame: false, build: stakeGate }],
  fires: [lamp('l1a', -10, -24, { pinch: true }), lamp('l1b', 10, -21, { pinch: true }), lamp('l1c', 28, 0, { pinch: true }), lamp('l1d', 18, 9, { pinch: true }), lamp('l1e', -8, 30, { pinch: true }),
    lamp('l1f', -27, -2, {}), lamp('l1h', -6.3, 39.5, {}), pan('p1a', 23, 9.5), pan('p1b', 4, 24), pan('p1c', -35, 28, { R: 10, k: 1 }), lamp('l1g', 5.5, -47, { R: 10, k: .9 })],
  groups: [
    G('a2a', 1, 3, [['sz_watch', 1], ['sz_knife', 1]], { at: [[-6, -19, 0], [-10, -16, .5]], more: { top: [['sz_knife', 1]] } }),
    G('a2b', 1, 4, [['sz_knife', 2]], { at: [[7, -15, .2], [10.5, -19, -.5]], more: { hard: [['sz_knife', 1]], top: [['sz_knife', 1], ['sz_hook', 1]] } }),
    G('a3w', 2, 5, [['sz_watch', 2], ['sz_hook', 1], ['sz_knife', 1]], { at: [[-23, 3, 2.4], [-29, -1, .8], [-24, -3, 2], [-29, 8, 2.8]], more: { hard: [['sz_knife', 1]], top: [['sz_bow', 1], ['sz_knife', 2]] } }),
    G('a3e', 3, 4, [['sz_knife', 2], ['sz_bow', 1], ['sz_hook', 1]], { at: [[21, 0, -2.4], [27, 4, -2], [24, 8, PI], [28, -2, -1.6]], waves: [[['sz_knife', 2], ['sz_bow', 1]]], waveFar: true, gap: 1.6, more: { hard: [['sz_big', 1]], top: [['sz_big', 1], ['sz_knife', 2]] } }),
    G('a4', 4, 5, [['sz_knife', 3], ['sz_hook', 2], ['sz_watch', 1]], { at: [[-4, 30, PI], [4, 31, PI], [-9, 26, -2.4], [8, 24, 2.4]], more: { hard: [['sz_bow', 1]], top: [['sz_bow', 1], ['sz_big', 1]] } })
  ],
  route: [[0, -47], [0, -22], [-26, 2], [-32, 26], [-26, 2], [0, 26], [24, 4], [0, -22], [0, -47], [0, -22], [24, 4], [0, 26], [0, 45.5]],
  build: common, enter, wake: moreOnWake
});

MD.floor('shuizhai', 2, {
  name: '水寨', turn: TURN, softTele: true, pillars: SZ.posts[2].map(p => [p.x, p.z, .46, 2.4]), sub: '汴河水寨・水寨', seal: '水', line: '寨裡燈多。鐵鍊在水裡響。', minP: 20, base: 20, live: LIVE,
  lore: '木樁打進河床，台板踩上去是濕的。',
  halls: [{ x: 0, z: -46, r: 8, h: 0, H: 12, w: 5 }, { x: 0, z: -24, r: 13, h: 0, H: 12, w: 5 }, { x: -28, z: -4, r: 11, h: 0, H: 12, w: 5 }, { x: 28, z: -4, r: 11, h: 0, H: 12, w: 5 }, { x: 0, z: 10, r: 15, h: .4, H: 14, w: 5 }, { x: 0, z: 40, r: 13, h: 0, H: 14, w: 5 }],
  ways: [{ p: [[0, -40, 0], [0, -34, 0]], w: 3.6, H: 10 }, { p: [[-10, -18, 0], [-21, -10, 0]], w: 3.5, H: 10 }, { p: [[10, -18, 0], [21, -10, 0]], w: 3.5, H: 10 }, { p: [[0, -14, 0], [0, -2, .4]], w: 4, H: 10 }, { p: [[0, 21, .4], [0, 31, 0]], w: 4, H: 10 }],
  rough: 0, blend: 1, shell: { kind: 'river', wy: SZ.WY }, mood: MOOD, fire: FIRE, seeK,
  start: { x: 0, z: -49, yaw: 0 }, exit: { x: 0, z: -52.5, label: '回去的船' },
  lamps: [rest('cp2', 4.6, -48, -1.2, '水門邊的燈', '水門邊的燈還熱著。\n裡面有人在笑，有人在罵。'), rest('cp3', -10.5, 17, 1.8, '聚義台的燈', '台上安靜下來了。\n水底下有什麼在翻身。')],
  doors: [{ id: 'gate2', x: 0, z: -8, w: 9.6, h: 3.8, open: ['b3w', 'b3e', 'er'], frame: false, build: stakeGate }, { id: 'gate3', x: 0, z: 26, w: 9.6, h: 3.8, open: 'tou', frame: false, build: stakeGate }],
  fires: [lamp('l2a', -8, -31, { pinch: true }), lamp('l2b', 9, -29, { pinch: true }), lamp('l2c', 22, -10, { pinch: true }), lamp('l2d', -22, 3, { pinch: true }),
    pan('p2a', -8, -17), pan('p2b', 26, -11), pan('p2c', -11, 3), pan('p2d', 11, 3), lamp('l2e', 8, 20, {}), pan('p2e', -10.5, 46), pan('p2f', 10.5, 45), lamp('l2f', 33, 2, {}), lamp('l2g', -5.6, -10.5, {}), lamp('l2h', 5.8, 23.5, {})],
  groups: [
    G('b2', 1, 5, [['sz_knife', 6], ['sz_hook', 2], ['sz_big', 1]], { at: [[-5, -22, PI], [5, -23, PI], [-7, -28, 2.6], [7, -18, -2.6], [0, -19, PI]], from: [[0, -13], [-10, -20], [10, -20]], more: { hard: [['sz_knife', 2]], top: [['sz_knife', 2], ['sz_big', 1]] } }),
    G('b3w', 2, 5, [['sz_bow', 3], ['sz_knife', 3]], { at: [[-32, -3, 1.6], [-28, -10, .9], [-30, 4, 2]], more: { hard: [['sz_knife', 2]], top: [['sz_knife', 2], ['sz_big', 1]] } }),
    G('b3e', 3, 5, [['sz_knife', 4], ['sz_watch', 1]], { at: [[24, -6, -1.6], [28, -1, -1.6], [31, -6, -2], [25, 2, -1]], more: { hard: [['sz_hook', 1]], top: [['sz_hook', 1], ['sz_big', 1]] } }),
    { id: 'er', hall: 3, near: 40, hold: holdAt(3), after: 'b3e', boss: true, mid: true, sec: 100, name: '二當家', title: '水裡是他的路', at: [[31, -4, -PI / 2]], list: [['sz_er', 1, { scale: 1.05 }]] },
    { id: 'tou', hall: 4, near: 40, hold: run => !MD.doorOpen('gate2') || holdAt(4)(run),      /* 水柵沒升起來以前，台上的人不出來 */ boss: true, mid: true, sec: 130, name: '水寨頭目', title: '黑熊皮，砍山刀', at: [[0, 15, PI]], list: [['sz_tou', 1, { scale: 1.3 }]] },
    { id: 'jiao', hall: 5, near: 14, after: 'tou', boss: true, sec: 150, name: '黑蛟', title: '水底的東西上來了', at: [[0, 46, PI]], list: [['sz_jiao', 1, { scale: 2.4 }]] }
  ],
  route: [[0, -46], [0, -24], [-28, -4], [0, -24], [28, -4], [0, -24], [0, 10], [0, 40], [0, 10], [0, -46]],
  chest: { x: 4.5, z: 47 }, build: common, enter, wake: moreOnWake
});

// ================= 先頂著用的樣子：外觀那一份在 SZ.look.* 放同名的函數就換掉 =================
// SZ.look.lantern / gong / winch / bow / post / ship(b, lod, 資料)；SZ.look.reeds(o, list) 與 SZ.look.gate(b, door) 同樣
const WOOD = [.30, .25, .20], DK = [.17, .14, .11], ROPE = [.42, .34, .22];
const look = (k, fn) => (b, lod, d) => (SZ.look[k] || fn)(b, lod, d);
// 水柵：削尖的圓木，粗細高低不一，兩道橫木
function stakeGate(b, d) {
  if (SZ.look.gate) return SZ.look.gate(b, d); const w = d.w, n = Math.round(w / .46); b.box(0, 0, 0, .01, .01, .01);
  for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n, k = Math.abs(Math.sin(i * 7.31)), H = d.h - .5 + .7 * k, r = .17 + .05 * Math.abs(Math.sin(i * 3.7)); b.mat(M.BARK, [.21 + .08 * k, .17 + .06 * k, .12 + .04 * k], 1).aux(0); b.seed(i * 41 % 251); b.lathe(x, 0, 0, [[r, -.4], [r * .9, H - .4], [0, H]], 8); }
  b.mat(M.WOOD, DK, 1); for (const y of [.7, d.h - 1.1]) { b.beam([-w / 2, y, .24], [w / 2, y, .24], .14, .2); b.beam([-w / 2, y, -.24], [w / 2, y, -.24], .14, .2); }
  b.mat(M.CLOTH, ROPE, .9); for (let i = 1; i < 6; i++) { const x = -w / 2 + i * w / 6; for (const y of [.7, d.h - 1.1]) b.box(x, y - .14, 0, .12, .28, .62, {}); }
}
const lanternStand = (b, lod, d) => { const y = d.y; b.mat(M.WOOD, DK, 1).aux(0); b.pole([0, -1.6, 0], [0, y + .42, 0], .09, .07, lod === 2 ? 4 : 8, 2); b.beam([0, y + .36, 0], [.42, y + .36, 0], .06, .07);
  b.mat(M.PAPER, [.86, .46, .20], 1).aux(0); b.lathe(.42, y - .24, 0, [[.05, 0], [.16, .08], [.19, .22], [.15, .38], [.05, .45]], lod === 2 ? 5 : 10); if (lod < 2) { b.mat(M.GLOW, [.9, .42, .12]); b.lathe(.42, y - .14, 0, [[.0, 0], [.08, .06], [.0, .2]], 6); b.mat(M.DARK, DK); b.lathe(.42, y + .2, 0, [[.09, 0], [.03, .06]], 8); b.lathe(.42, y - .27, 0, [[.04, 0], [.09, .05]], 8); } };
const gong = (b, lod) => { b.mat(M.WOOD, DK, 1).aux(0); for (const x of [-.55, .55]) b.pole([x, -.3, 0], [x, 1.75, 0], .08, .07, 7, 2); b.beam([-.7, 1.68, 0], [.7, 1.68, 0], .1, .1); b.mat(M.BRONZE, [.72, .54, .24], 1); b.pole([0, 1.02, -.04], [0, 1.02, .04], .40, .40, lod === 2 ? 8 : 18, 3); if (lod < 2) { b.pole([0, 1.02, .04], [0, 1.02, .09], .14, .08, 12, 2); b.mat(M.CLOTH, ROPE); b.beam([-.22, 1.35, 0], [-.22, 1.66, 0], .02, .02); b.beam([.22, 1.35, 0], [.22, 1.66, 0], .02, .02); } };
const winch = (b, lod) => { b.mat(M.WOOD, WOOD, 1).aux(0); for (const x of [-.75, .75]) { b.beam([x, -.1, .45], [x, .95, 0], .14, .14); b.beam([x, -.1, -.45], [x, .95, 0], .14, .14); } b.mat(M.BARK, DK, 1); b.pole([-.9, .95, 0], [.9, .95, 0], .24, .24, lod === 2 ? 6 : 12, 3); b.mat(M.IRON, [.30, .29, .30], 1); if (lod < 2) for (let i = 0; i < 9; i++) b.lathe(-.35 + i * .085, .95 - .27, 0, [[.27, .0], [.30, .27], [.27, .54]], 8, .7); b.mat(M.WOOD, WOOD); for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.beam([.98, .95, 0], [.98, .95 + Math.cos(a) * .72, Math.sin(a) * .72], .07, .07); } };
// 箭樓：四根斜腳、交叉撐、三丈高的台、草頂。原點在樓腳，+z 是弩朝的方向
const tower = (b, lod) => { const H = 7, n = lod === 2 ? 4 : 8, foot = 1.5, top = 1.05; b.mat(M.BARK, DK, 1).aux(0); const L = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [x, z] of L) b.pole([x * foot, -1.6, z * foot], [x * top, H, z * top], .17, .12, n, 2);
  if (lod === 3) return; b.mat(M.WOOD, WOOD, .9); for (let i = 0; i < 4; i++) { const [a, c] = [L[i], L[(i + 1) % 4]]; for (const [y0, y1] of [[.3, 3.2], [3.4, 6.2]]) { const k = y => foot + (top - foot) * y / H; b.beam([a[0] * k(y0), y0, a[1] * k(y0)], [c[0] * k(y1), y1, c[1] * k(y1)], .08, .08); b.beam([c[0] * k(y0), y0, c[1] * k(y0)], [a[0] * k(y1), y1, a[1] * k(y1)], .08, .08); } }
  b.mat(M.PLANK, WOOD, 1); b.box(0, H - .1, 0, 2.7, .18, 2.7, {}); for (const [x, z] of L) b.beam([x * 1.2, H, z * 1.2], [x * 1.2, H + 2, z * 1.2], .09, .09); for (let i = 0; i < 4; i++) { const a = L[i], c = L[(i + 1) % 4]; b.beam([a[0] * 1.25, H + .8, a[1] * 1.25], [c[0] * 1.25, H + .8, c[1] * 1.25], .08, .1); }
  b.mat(M.THATCH, [.42, .34, .20], 1); b.lathe(0, H + 1.95, 0, [[2.15, 0], [1.2, .6], [0, 1.25]], lod === 2 ? 4 : 10);
  b.mat(M.WOOD, DK, 1.2); b.beam([0, H + .9, .7], [0, H + 1.0, 2.1], .2, .18); b.beam([-.85, H + 1.0, 1.75], [.85, H + 1.0, 1.75], .1, .1); b.mat(M.CLOTH, ROPE); b.beam([-.85, H + 1.0, 1.75], [0, H + 1.0, 1.0], .025, .025); b.beam([.85, H + 1.0, 1.75], [0, H + 1.0, 1.0], .025, .025);
  // 樓腳的弦索與取火的火把
  b.mat(M.CLOTH, ROPE, 1); b.beam([0, .2, foot + .25], [0, H + .9, 1.1], .05, .05); b.mat(M.BARK, DK); b.pole([1.7, -.3, 1.7], [1.7, 1.3, 1.7], .06, .05, 6); b.mat(M.GLOW, [1, .52, .14]).aux(0); b.lathe(1.7, 1.28, 1.7, [[.05, 0], [.12, .14], [0, .42]], 6); };
const bigPost = (b, lod) => { const n = lod === 2 ? 6 : 14; b.mat(M.BARK, [.24, .19, .14], 1).aux(0); b.pole([0, -2.2, 0], [0, 2.3, 0], .46, .38, n, 2); if (lod === 3) return; b.mat(M.CLOTH, ROPE, .9); for (let i = 0; i < 4; i++) b.lathe(0, 1.15 + i * .11, 0, [[.43, 0], [.47, .05], [.43, .1]], n); b.mat(M.IRON, [.30, .29, .30]); b.lathe(0, 1.85, 0, [[.41, 0], [.46, .06], [.41, .12]], n); };
// 烏篷貨船（+x 是船長的方向）
const hull = (b, lod, L, W, H) => { const n = 8, prof = t => { const w = W * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 2.6)), .55) * .5 + .04, y = H * (.62 + .5 * Math.pow(Math.abs(t * 2 - 1), 3)); return [(t - .5) * L, y, w]; };
  b.mat(M.WOOD, [.24, .19, .15], 1).aux(0); for (let i = 0; i < n; i++) { const a = prof(i / n), c = prof((i + 1) / n); for (const s of [1, -1]) { const A = [a[0], -.25, s * a[2] * .6], B = [c[0], -.25, s * c[2] * .6], C = [c[0], c[1], s * c[2]], E = [a[0], a[1], s * a[2]]; if (s > 0) b.face(A, B, C, E); else b.face(B, A, E, C); b.beam([a[0], a[1], s * a[2]], [c[0], c[1], s * c[2]], .1, .12); } b.mat(M.PLANK, [.33, .27, .21], 1); b.face([a[0], H * .45, a[2] * .9], [c[0], H * .45, c[2] * .9], [c[0], H * .45, -c[2] * .9], [a[0], H * .45, -a[2] * .9]); b.mat(M.WOOD, [.24, .19, .15], 1); } };
const ship = (b, lod) => { hull(b, lod, 17, 4.6, 1.5); if (lod === 3) return; b.mat(M.MATTING, [.20, .17, .12], 1).aux(0); for (let i = 0; i < 9; i++) { const a = i / 9 * PI, c = (i + 1) / 9 * PI, P0 = [Math.cos(a) * 1.9, .7 + Math.sin(a) * 1.7], P1 = [Math.cos(c) * 1.9, .7 + Math.sin(c) * 1.7]; b.face([2.6, P0[1], P0[0]], [2.6, P1[1], P1[0]], [6, P1[1], P1[0]], [6, P0[1], P0[0]]); b.face([6, P0[1], P0[0]], [6, P1[1], P1[0]], [2.6, P1[1], P1[0]], [2.6, P0[1], P0[0]]); }
  b.mat(M.BARK, DK, 1); b.pole([-3, .5, 0], [-3, 9, 0], .14, .08, 8, 2); b.mat(M.CLOTH, [.50, .42, .28], 1); for (let i = 0; i < 6; i++) { const y = 3.2 + i * .9; b.face([-5.4, y, .1], [-1.4, y + .1, .1], [-1.5, y + .95, .1], [-5.2, y + .85, .1]); b.face([-1.4, y + .1, .08], [-5.4, y, .08], [-5.2, y + .85, .08], [-1.5, y + .95, .08]); b.mat(M.WOOD, DK); b.beam([-5.5, y, .1], [-1.3, y + .1, .1], .05, .05); b.mat(M.CLOTH, [.46 + .06 * (i & 1), .39, .26], 1); }
  // 八包冬衣：靛青粗布裹麻繩
  for (let i = 0; i < 8; i++) { const x = -7 + i * 2 * .72, z = (i & 1) * .9 - .45; b.mat(M.CLOTH, [.16, .21, .34], 1); b.box(x, .66, z, 1.0, .7 + .1 * (i % 3), .9, { ch: .16 }); b.mat(M.CLOTH, ROPE, 1); b.box(x, .66, z, .08, .74 + .1 * (i % 3), .94, {}); } };
const boat = (b, lod) => { hull(b, lod, 4.6, 1.5, .7); if (lod < 2) { b.mat(M.BARK, DK, 1).aux(0); b.pole([-1.2, .5, .2], [1.9, 1.25, .5], .035, .03, 6); } };
const reeds = (o, L) => { if (SZ.look.reeds) return SZ.look.reeds(o, L); for (const [x, z, r] of L) { const g = o.h(x, z); o.add({ x, z, r: r + 1, noSh: true, fn(b, lod) { if (lod === 3) return; const rnd = o.rng((x * 7.3 + z * 1.9 + 200) % 1), n = Math.round(r * r * (lod === 2 ? 5 : lod === 1 ? 9 : 17)); for (let i = 0; i < n; i++) { const a = rnd() * PI * 2, d = Math.sqrt(rnd()) * r, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, H = 2.0 + rnd() * 1.0, lx = (rnd() - .5) * .5, lz = (rnd() - .5) * .5, w = lod === 2 ? .07 : .035, k = .7 + rnd() * .5;
      b.mat(M.LEAF, [.20 * k, .28 * k, .15 * k], 1).aux(0); const c = Math.cos(a * 3), s = Math.sin(a * 3), A = [X - c * w, g - .1, Z - s * w], B = [X + c * w, g - .1, Z + s * w], T = [X + lx, g + H, Z + lz]; b.tri(A, B, T, 0, 0, 1); b.tri(B, A, T, 0, 0, 1); if (lod === 0 && i % 4 === 0) { b.mat(M.STRAW, [.46, .34, .20], 1); b.beam([X + lx * .9, g + H - .28, Z + lz * .9], [X + lx, g + H + .02, Z + lz], .05, .05); } } } }); } };

function common(o) {
  const F = o.F, f = F.f;
  for (const l of F.fires) { const y = l.y, gy = o.h(l.x, l.z); o.at(l.x, l.z, l.yaw || 0, (b, lod) => { if (l.kind === 'bowl') { if (lod === 3) { b.box(0, 0, 0, .55, y - .1, .55, { skip: 4 }); return; } FI.body.bowl(b, lod, y); } else { if (lod === 3) { b.box(0, -.2, 0, .18, 1.6, .18, { skip: 4 }); return; } look('lantern', lanternStand)(b, lod, l); } }, { r: 2.6, noSh: false, y: l.kind === 'bowl' ? gy : gy }); }
  for (const l of F.lamps) if (l.rest) MD.shell.restLamp(o, l);
  for (const q of SZ.gongs[f]) o.at(q.x, q.z, Math.atan2(-q.x, 0), (b, lod) => { if (lod === 3) b.box(0, -.2, 0, 1.3, 1.9, .2, { skip: 4 }); else look('gong', gong)(b, lod, q); }, { r: 1.5 });
  for (const q of SZ.winch[f]) o.at(q.x, q.z, 0, (b, lod) => { if (lod === 3) b.box(0, -.1, 0, 1.9, 1.2, .9, { skip: 4 }); else look('winch', winch)(b, lod, q); }, { r: 1.6 });
  for (const q of SZ.bows[f]) o.at(q.x, q.z, q.yaw, (b, lod) => look('bow', tower)(b, lod, q), { r: 7 });
  for (const q of SZ.posts[f]) o.at(q.x, q.z, 0, (b, lod) => look('post', bigPost)(b, lod, q), { r: 3, solid: false });
  const sh = SZ.ship[f]; if (sh) o.at(sh.x, sh.z, 0, (b, lod) => look('ship', ship)(b, lod, sh), { r: 10, y: SZ.WY });
  o.at(F.exit.x + 2.4, F.exit.z - 1.4, -.5, (b, lod) => look('boat', boat)(b, lod, null), { r: 3, y: SZ.WY });
  reeds(o, SZ.reeds[f]);
}

// ================= 暫代的敵人：規矩與首領那兩份直接改寫 ES.types.sz_*（寫在這裡之後就蓋掉） =================
XX.onReady(function szTypes() {
  const p = ES.types.qz_sea_pirate, c = ES.types.qz_blood_cultist, j = ES.types.qz_reef_jiao; if (!p || !c || !j) return;
  const put = (id, b, o) => { if (!ES.types[id]) ES.types[id] = Object.assign({}, b, { id }, o); };
  put('sz_knife', p, { name: '水匪' }); put('sz_hook', p, { name: '撓鉤手' }); put('sz_bow', p, { name: '弩手', attacks: c.attacks, keep: [6, 10] }); put('sz_watch', p, { name: '哨子' }); put('sz_big', p, { name: '刀頭', elite: true });
  put('sz_er', p, { name: '二當家' }); put('sz_tou', p, { name: '水寨頭目' }); put('sz_jiao', j, { name: '黑蛟' });
}, 'shuizhai:types');

// ================= 門：汴河渡口水邊，老槳頭的小舢板 =================
// 渡口的傳送陣往南二十幾公尺就是河（用 XX.qingming.waterAt 找到的岸）
const Q = XX.qingming, at = Q && Q.spot && Q.spot('qz_east_sea');
if (at) {
  let d = 6; while (d < 40 && !Q.waterAt(at.x, at.z - d)) d += .5;
  if (d < 40) {
    const x = at.x, z = at.z - d + 1.3, y = hAt(x, z), wz = at.z - d - 2.2, wy = Q.O.y;
    D.doors.dock = { x, y: y + .05, z, yaw: 0 }; D.mouth = { x: at.x, z: at.z - 8 };
    K.add({ k: 'fuben', x, z: wz, r: 7, y0: wy, fn(b, lod) { if (lod === 3) return; b.push(x + .2, wy, wz, .12); boat(b, lod); b.pop(); b.push(x, 0, 0, 0); b.mat(M.BARK, DK, 1).aux(0); const z0 = at.z - d + .6, z1 = wz + .9, top = wy + .42;
      for (let zz = z0; zz > z1; zz -= .42) { b.mat(M.PLANK, [.33, .27, .21], 1); b.box(-.1, top - .06 + .02 * Math.sin(zz * 9), zz, 1.5, .08, .36, {}); } b.mat(M.BARK, DK, 1); for (const [sx, zz] of [[-.8, z0 - .3], [.6, z0 - .3], [-.8, z1 + .2], [.6, z1 + .2]]) b.pole([sx - .1, wy - 1.6, zz], [sx - .1, top + .45, zz], .09, .07, 7, 2);
      b.mat(M.WOOD, DK); b.pole([-.9, top - .2, z1], [-.9, top + 1.7, z1], .06, .05, 7, 2); b.mat(M.PAPER, [.9, .5, .22], 1); b.lathe(-.9, top + 1.32, z1 + .14, [[.04, 0], [.13, .08], [.15, .2], [.11, .32], [.03, .36]], 10); b.pop(); } });
    if (K.lamp) K.lamp({ x: x - .9, y: wy + 1.9, z: wz + 1.05, R: 6, k: .7, h: .4, c: [1, .6, .25], ck: 0 });
    XX.onReady(() => { const F = XX.playerFx; if (!F || !F.addInteractable) return; const it = { id: 'fb_shuizhai', x, z, y: y + .2, r: 2.8, prio: .8, label: '上船・汴河水寨', onInteract: () => XX.fuben.open('shuizhai') }; Object.defineProperty(it, 'off', { get: () => ES.inCombat > 0 }); F.addInteractable(it); }, 'shuizhai:door');
  }
}

// ================= 家飾：水寨漁燈 =================
{
  const IN = XX.interior, H = XX.home; if (IN && IN.kind && H && H.item) {
    IN.kind('fb_yudeng', { size: [.45, .45], h: .62, layer: 'top', contact: .2, lamp: { y: .34, r: 5.6, k: .95, col: [1, .62, .30], halo: .4 }, build(b) {
      b.mat(M.WOOD, [.40, .28, .16]).aux(0); b.box(0, 0, 0, .26, .04, .26, { ch: .008 }); b.mat(M.PAPER, [.90, .72, .46]); b.lathe(0, .06, 0, [[.07, 0], [.14, .08], [.155, .22], [.12, .36], [.06, .41]], 14); b.mat(M.GLOW, [1, .58, .20]).aux(0); b.lathe(0, .12, 0, [[.0, 0], [.04, .05], [.0, .18]], 8);
      b.mat(M.BAMBOO, [.62, .48, .24]); for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = Math.cos(a), s = Math.sin(a); b.beam([c * .08, .05, s * .08], [c * .165, .27, s * .165], .012, .012); b.beam([c * .165, .27, s * .165], [c * .07, .48, s * .07], .012, .012); } b.lathe(0, .47, 0, [[.085, 0], [.05, .05], [0, .07]], 10); b.beam([-.08, .5, 0], [0, .61, 0], .012, .012); b.beam([.08, .5, 0], [0, .61, 0], .012, .012);
    } });
    H.item('yudeng', { name: '水寨漁燈', k: 'fb_yudeng', cat: 'furn', sz: 'lamp', el: '火', cost: {}, gift: 1, load: 0, text: '一盞竹架紙漁燈。天一暗，它自己會亮。' });
  }
}
