// 99-sx-fb-w1-map.js — 〈萬骨洞・歸燈〉的版面：上洞與深處兩層的廳、通道、門、存點、二十八盞燈的位置、先頂著用的敵人，以及白骨洞盡頭的入口。
//   規則（旗、籠、鈴、哭聲）、首領、擺設各寫在別的檔案，用同一個 XX.modi.floor('wangu', 1 | 2, {…}) 補上；同 id 的組、門、燈後寫的欄位蓋掉這裡的。介面見 docs/modules/fuben.md
const XX = window.XX, MD = XX && XX.modi, K = XX && XX.qzKit; if (!MD || !MD.fires || !K || !XX.fuben) return;
const M = K.M, hyp = Math.hypot, PI = Math.PI;

const D = XX.fuben.def('wangu', {
  name: '萬骨洞', seal: '燈', door: 'cave', last: 2, night: true, past: z => !!(z.done && z.done.c3_10),
  tag: { now: '今夜的洞', past: '舊影' },
  lore: { now: '洞的盡頭掛著一道墨色的幕。\n風從裡面吹出來，帶著很輕的哭聲。\n你手裡的燈，是現在唯一的光。', past: '陣靈把那一夜的影子留在這裡。\n「不是要你再打一次。」牠說，「是燈還可以再點一次。」' },
  rw: { mats: [['tr_27', 2], ['tr_39', 2]], furn: 'guideng' }, page: '四十一個人，都回家了。',
  clear: { now: ['燈都亮了', '四十一個人，都回家了。'], past: ['燈都亮了', '影子散了。洞裡還是暖的。'] },
  words: { seal: '燈', up: '出洞', left: '你走出了洞口。外面的風是乾淨的。', exit: '出去的路', exitText: '要出去嗎？點過的燈會亮著，明天以前都可以回來接著走。', exitWon: '燈都亮著。要回去了嗎？', restSeal: '燈', downSub: '往更深的地方', back: '回到剛才的燈旁', fail: '洞裡的霧太重，今天進不去。', again: '回到最近的燈旁。\n身上的東西一樣不少。' }
});

// ================= 共用的樣子 =================
const ROCK = { kind: 'rock', cell: .8 };
// 沒有燈的地方是冷的暗藍，看得清地的邊緣；點起燈來才有顏色
const MOOD = { amb: [.48, .54, .68], hor: [.060, .080, .118], fog: .42, dark: 1 }, WARM = { amb: [.80, .68, .54], hor: [.36, .26, .16], fog: .30 };
const LIVE = [12, 12, 16, 20];      // 同時的敵人：低、手機、中、高以上
const seeK = e => MD.fires.at(S.player.x, S.player.z) > .22 ? 1 : .55;      // 站在暗處，要走得很近才會被看見
// 燈下的骨傀慢兩成；敵人自己的速度不改，只在每幀告訴 70-enemies 這一步走多快
const slow = () => { for (const e of XX.enemies) if (e.md && e.alive && e.type === 'qz_bone_puppet') e.mdSlow = MD.fires.at(e.x, e.z) > .30 ? .8 : 1; };
const lamp = (id, x, z, kind, o) => Object.assign({ id, x, z, kind, y: kind === 'flower' ? 1.30 : kind === 'boat' ? .92 : 1.15, R: 18, k: 1.55 }, o);

// ================= 上洞 =================
MD.floor('wangu', 1, {
  name: '上洞', sub: '萬骨洞・上洞', seal: '燈', line: '裡面很黑。有人在很深的地方哭。', minP: 20, base: 20, live: LIVE,
  lore: '洞壁上有許多小小的手印，高度都只到你的腰。\n往裡走，風裡有兩個音的笛聲。',
  halls: [{ x: 0, z: -47, r: 9, h: -1, H: 9, w: 5 }, { x: 0, z: -16, r: 19, h: -2, H: 18, w: 8 }, { x: 30, z: 8, r: 9, h: -3, H: 8, w: 4.6 }, { x: 20, z: 32, r: 10, h: -4, H: 8, w: 4.6 }, { x: -8, z: 40, r: 12, h: -5, H: 9, w: 5 }, { x: -34, z: 12, r: 11, h: -3, H: 10, w: 5.4 }],
  ways: [
    { p: [[0, -53, -1], [0, -57.6, -.8]], w: 1.7, H: 4.2, w1: 2 }, { p: [[-11.5, 49, -5], [-11.5, 55.6, -6.9]], w: 1.8, H: 4.2, w1: 2.2 },      // 洞口、往下的裂口：短短一截，盡頭是黑的
    { p: [[0, -40, -1], [0, -31, -2]], w: 3.8, H: 7.4, w1: 4.6 },                                   // 霧口 → 四旗坪
    { p: [[13, -8, -2], [21, 1, -2.7], [27, 5, -3]], w: 3.6, H: 7.2, w1: 4.4 },                     // → 石廊一
    { p: [[29, 14, -3], [25, 21, -3.6], [22, 26, -4]], w: 3.5, H: 7, w1: 4.2 },                     // → 石廊二
    { p: [[13, 31, -4], [7, 33, -4.5], [1, 36.5, -5]], w: 3.4, H: 7, w1: 4.2 },                     // 岔路：短而亮
    { p: [[22, 39, -4], [17, 48.2, -4.4], [5, 51, -4.8], [-4, 48, -5]], w: 3.4, H: 7, w1: 4.2 },    // 岔路：長而暗
    { p: [[-14, -6, -2], [-23, 1, -2.5], [-29, 7, -3]], w: 3.5, H: 7, w1: 4.2 }                     // → 毒圃
  ],
  rough: .55, blend: 2.4, shell: Object.assign({}, ROCK, { seed: 61, drip: { stal: 1, mite: 1, col: [[-11.5, -21, 1.0], [12.5, -26, .8], [-9, -4.5, .75], [33.5, 12.5, .6], [-14.5, 44.5, .7], [-40, 16, .7], [25.5, 35.5, .6]] } }),
  mood: MOOD, warmMood: WARM, seeK,
  start: { x: 0, z: -51, yaw: 0 }, exit: { x: 0, z: -54, label: '出洞' }, down: { x: -11.5, z: 49.8, r: 3, label: '往深處走', when: r => r.done.has('a3c') },
  lamps: [{ id: 'cp1', rest: true, own: true, x: -14.5, z: 36, yaw: 2.2, stand: { x: -12.6, z: 37.4, yaw: 1.2 }, name: '避風的石凹', text: '石凹裡有一只小小的油盞，不知道是誰留的。\n風吹不到這裡。倒下的話，會從這裡再站起來。' }],
  fires: [
    lamp('a2e', 11.5, -14, 'flower', { R: 20, k: 1.9, word: '東' }), lamp('a2s', 1.5, -3.5, 'bowl', { R: 20, k: 1.9, word: '南' }), lamp('a2w', -12.5, -13.5, 'boat', { R: 20, k: 1.9, word: '西' }), lamp('a2n', -6, -28.5, 'flower', { R: 20, k: 1.9, word: '北' }),
    lamp('a3a1', 25.6, 3.6, 'bowl'), lamp('a3a2', 34.8, 10.2, 'boat'), lamp('a3b1', 25.8, 28, 'flower'), lamp('a3b2', 13.2, 35.6, 'bowl'), lamp('a3c1', -3.5, 32.8, 'boat'), lamp('a3c2', -14.8, 47, 'flower')
  ],
  fire: { hand: .85 },
  groups: [
    { id: 'a1', hall: 0, list: [['qz_blood_cultist', 2]], at: [[-4.6, -42.5, 2.6], [4.8, -43, -2.6]] },
    // 四旗坪：石頭邊先睡著五個，人真的走進來才醒；其餘三個一批從裡面出來
    { id: 'a2', hall: 1, live: 5, pack: 3, gap: .5, near: 30, asleep: true, away: 7, list: [['qz_bone_puppet', 4], ['qz_corpse_spider', 1], ['qz_bone_puppet', 6], ['qz_corpse_spider', 3]], at: [[-5, -17.6, 2.6], [5, -17.4, -2.6], [-3.6, -11, 3], [4.6, -11.4, -3], [0, -8.8, 3.1]], from: [[-13, -8], [13, -10], [0, -1]] },
    { id: 'a3a', hall: 2, near: 26, list: [['qz_bone_puppet', 4]] },
    { id: 'a3b', hall: 3, near: 26, asleep: true, list: [['qz_bone_puppet', 4], ['qz_corpse_spider', 2]] },
    { id: 'a3c', hall: 4, near: 26, asleep: true, list: [['qz_bone_puppet', 5], ['qz_blood_cultist', 1]] }
  ],
  warm: ['qz_blood_cultist', 'qz_bone_puppet', 'qz_corpse_spider'],
  route: [[0, -47], [0, -16], [-34, 12], [0, -16], [30, 8], [20, 32], [5, 51], [-8, 40], [20, 32], [-8, 40], [-11, 47]],
  build: common, tick: slow
});

// ================= 深處 =================
MD.floor('wangu', 2, {
  name: '深處', sub: '萬骨洞・深處', seal: '燈', line: '這裡更冷。', minP: 20, base: 20, off: .4, live: LIVE,
  lore: '石階很小，像是照著小孩的步子鑿的。',
  halls: [{ x: 0, z: -48, r: 8, h: 0, H: 7, w: 4.2 }, { x: -27, z: -26, r: 14, h: -3.5, H: 8, w: 4.8 }, { x: 24, z: -28, r: 10, h: -3, H: 7, w: 4.2 }, { x: 0, z: 2, r: 20, h: -5, H: 18, w: 8.5 }, { x: 0, z: 40, r: 16, h: -5.6, H: 20, w: 9 }],
  ways: [
    { p: [[0, -53, 0], [0, -57.8, 1.5]], w: 1.7, H: 4.2, w1: 2 },
    { p: [[-6, -45, 0], [-12, -40, -1.4], [-18, -35, -3.0], [-20, -32, -3.5]], w: 3.6, H: 7, w1: 4.2 },     // 渠口 → 地牢
    { p: [[6, -45, 0], [12, -40, -1.5], [17, -35, -3]], w: 3.5, H: 7, w1: 4 },                              // 渠口 → 水室
    { p: [[-19, -16, -3.5], [-12, -10, -5]], w: 3.8, H: 7.4, w1: 4.6 }, { p: [[20, -20, -3], [16, -13, -4.4], [13, -9, -5]], w: 3.5, H: 7, w1: 4.2 },
    { p: [[0, 20, -5], [0, 27, -5.6]], w: 4.6, H: 9, w1: 5.6 }
  ],
  rough: .55, blend: 2.4, shell: Object.assign({}, ROCK, { seed: 67, drip: { stal: 1, mite: 1, clear: (x, z) => hyp(x, z - 40) < 13, col: [[-13.5, -7, 1.1], [14.5, 8, 1.1], [-14, 12, .95], [12.5, -9.5, .8], [30, -33, .6], [-36, -21, .7]] } }),
  mood: MOOD, warmMood: WARM, seeK,
  start: { x: 0, z: -51, yaw: 0 }, exit: { x: 0, z: -54, label: '出洞' },
  lamps: [
    { id: 'cp2', rest: true, own: true, x: 4.6, z: -50, yaw: -1.2, stand: { x: 3, z: -48.6, yaw: 0 }, name: '渠口的油盞', text: '渠水從石縫裡慢慢流過去。\n燈火很小，但是暖的。' },
    { id: 'cp3', rest: true, own: true, x: 7.5, z: 18, yaw: 3.6, stand: { x: 5.6, z: 16.8, yaw: 0 }, name: '骨門旁的油盞', text: '門後面，有人在哭。\n聲音很小，像是哭了很久很久。', label: '歇一歇' }
  ],
  doors: [{ id: 'bone', x: 0, z: 22.6, w: 12.8, h: 7, open: 'b4', frame: false, build: boneDoor }],
  fires: [
    lamp('b2a', -33.5, -34, 'bowl'), lamp('b2b', -37, -21, 'boat'), lamp('b2c', -26, -17, 'flower'), lamp('b2d', -17.5, -28.5, 'bowl'), lamp('b3a', 28.5, -34, 'boat'), lamp('b3b', 29.5, -23, 'flower'),
    lamp('b4a', -12, -5, 'bowl', { R: 20, k: 1.8 }), lamp('b4b', 12, -4.5, 'bowl', { R: 20, k: 1.8 }), lamp('b4c', -11, 13.5, 'flower', { R: 20, k: 1.8 }), lamp('b4d', 11.5, 13, 'flower', { R: 20, k: 1.8 }),
    ...Array.from({ length: 8 }, (_, i) => { const a = (i + .5) * PI / 4; return lamp('b5' + 'abcdefgh'[i], +(Math.sin(a) * 11.2).toFixed(2), +(40 + Math.cos(a) * 11.2).toFixed(2), 'boat', { R: 16, temp: true, yaw: a + PI / 2 }); })
  ],
  fire: { hand: .85 },
  groups: [
    { id: 'b2', hall: 1, live: 5, pack: 3, near: 30, list: [['qz_bone_puppet', 4], ['qz_blood_cultist', 1], ['qz_bone_puppet', 3], ['qz_blood_cultist', 2]] },
    { id: 'b3', hall: 2, near: 26, list: [['qz_corpse_spider', 6]] },
    { id: 'b4', hall: 3, near: 22, boss: true, mid: true, name: '骨面使', title: '守骨壇的人', at: [[0, 8, PI]], list: [['qz_blood_cultist', 1, { scale: 1.15 }]] },
    { id: 'b5', hall: 4, near: 14, after: 'b4', boss: true, name: '骨壇', title: '自己站了起來', at: [[0, 44, PI]], list: [['qz_bone_puppet', 1, { scale: 2.2 }]] }
  ],
  warm: ['qz_blood_cultist', 'qz_bone_puppet', 'qz_corpse_spider'],
  route: [[0, -48], [-27, -26], [0, 2], [24, -28], [0, -48], [24, -28], [0, 2], [0, 40], [0, 2]],
  chest: { x: 0, z: 52.6 }, build: common, tick: slow
});

// 骨門：一排舊木樁，綁著很老的長骨，中間一輪淺色的骨環。清了正廳就沉下去
function boneDoor(b, d) {
  const w = d.w, h = d.h, n = 19, mid = (n - 1) / 2; b.box(0, 0, 0, .01, .01, .01); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n, t = Math.abs(i - mid) / mid, H = h * (1 - .34 * t * t) - .3 * (i & 1), q = Math.sin(i * 7.3) * .5 + .5; if (i & 1) { b.mat(M.WOOD, [.50 + q * .06, .42 + q * .05, .34], .9).aux(0); b.lathe(x, 0, .02, [[.31, -.4], [.30, H * .5], [.27, H - .5], [.05, H]], 8, undefined, .8); } else { b.mat(M.STONE, [.86 + q * .06, .80 + q * .05, .68], .95).aux(0); b.lathe(x, 0, .06, [[.30, -.3], [.33, .15], [.20, .55], [.17, H * .5], [.20, H - .8], [.32, H - .35], [.24, H - .05], [0, H]], 9, undefined, .8); } }
  b.mat(M.CLOTH, [.52, .42, .31], .9).aux(0); for (const y of [1.0, h * .45, h * .70]) for (let i = 0; i < 3; i++) b.beam([-w / 2 + .1, y + i * .10, .30], [w / 2 - .1, y + i * .10 + .08 * Math.sin(y * 9 + i), .30], .075, .075);
  b.mat(M.STONE, [.90, .84, .71], 1).aux(0); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, c = (i + 1) / 16 * PI * 2, y = h * .46; b.beam([Math.cos(a) * 1.05, y + Math.sin(a) * 1.05, .42], [Math.cos(c) * 1.05, y + Math.sin(c) * 1.05, .42], .20, .16); }
}

// ================= 兩層都有的：燈座、存點的油盞、進出口 =================
const DARKC = [.10, .11, .14];
function common(o) {
  MD.fires.bodies(o); const F = o.F;
  for (const l of F.lamps) if (l.rest) { o.at(l.x, l.z, l.yaw || 0, (b, lod) => { if (lod === 3) { b.box(0, 0, 0, 1.2, .9, .8, { skip: 4 }); return; } const n = lod === 2 ? 6 : 20; b.mat(M.ROCK, [.74, .69, .62], .9).aux(0); b.lathe(0, 0, 0, [[.85, -.3], [.78, .18], [.62, .52], [.50, .70], [0, .72]], n, undefined, .72); b.mat(M.CERAMIC, [.50, .36, .26]); b.lathe(0, .70, 0, [[.10, 0], [.20, .05], [.22, .12], [.19, .12], [0, .07]], n); if (lod < 2) { b.mat(M.CLOTH, [.46, .40, .36]); b.box(.0, .02, .95, 1.2, .07, .70, { ch: .03, skip: 4 }); } }, { r: 2 }); }
  // 裂口的盡頭：上洞往外是夜裡的山口；往下的、和深處往上的，是照著小孩步子鑿的石階
  sky(o, F); if (F.down) stair(o, F.down.x, F.down.z + .7, F.down.z + 5.4, 0); else stair(o, F.exit.x, F.exit.z + .2, F.exit.z - 3.3, 1);
}
// 一道格子面，顏色寫在頂點上，所以天色是慢慢變的，不是一條一條。at(u, v) → [x, y, z]，col(u, v) → [r, g, b]
function wash(b, nu, nv, at, col) { const i0 = b.nv; b.need((nu + 1) * (nv + 1), nu * nv * 12); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = at(u, v); b.mat(M.GLOW, col(u, v), 1).aux(0); b.V(p[0], p[1], p[2], 0, 0, 1, 1, 0, 0, p[0], p[1], 1); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = i0 + j * (nu + 1) + i, c = a + nu + 1; b.Q(a, a + 1, c + 1, c); b.Q(a + 1, a, c, c + 1); } }
const mixc = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t), st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, n1 = x => .5 * Math.sin(x * 2.1 + 1) + .3 * Math.sin(x * 5.3 + 4) + .2 * Math.sin(x * 11.9 + 2);
function sky(o, F) {
  if (!F.down) return; const x = F.exit.x, z = F.exit.z - 3.0; o.at(x, z, 0, (b, lod) => { const w = 3.2, h = 5.2; if (lod === 3) { b.box(0, -.5, 0, w * 2, h, .3, { skip: 4 }); return; }
    const TOP = [.034, .046, .078], MID = [.080, .108, .160], LOW = [.165, .185, .205], sk = v => v < .42 ? mixc(LOW, MID, st(0, .42, v)) : mixc(MID, TOP, st(.42, 1, v)), nu = lod === 2 ? 4 : 8, q = lod === 2 ? 10 : lod ? 26 : 44, moon = (u, v) => { const d = hyp((u - .70) * 6.4, (v - .72) * 5); return .20 * Math.exp(-d * d * 1.4); };
    wash(b, nu, lod === 2 ? 5 : 12, (u, v) => [-w + 2 * w * u, .2 + (h - .2) * v, -.05], (u, v) => sk(v).map((c, i) => c + moon(u, v) * [.55, .62, .70][i]));
    // 三層遠山：山頭壓得最深，山腳浮著霧，一層比一層近、比一層暗
    [[1.95, .34, 1.3, .62, 0], [1.42, .30, 5.1, .40, .03], [.86, .20, 9.7, .20, .06]].forEach(([y, a, s0, k, dz]) => wash(b, q, 4, (u, v) => [-w + 2 * w * u, -.5 + (y + a * n1(u * 5 + s0) + .5) * v, dz], (u, v) => { const t = sk(.12).map(c => c * k * .55); return v >= 1 ? sk((y + a * n1(u * 5 + s0) - .2) / h).map((c, i) => c * .55 + t[i] * .45) : mixc(LOW.map(c => c * (.35 + .5 * k)), t, st(0, .75, v)); }));
    b.mat(M.GLOW, [.70, .78, .95], 1).aux(0); if (lod < 2) for (let i = 0; i < 17; i++) { const X = -2.0 + 4.0 * (i * .618 % 1), y = 2.75 + 1.9 * (i * .377 % 1), r = .006 + .008 * (i % 4 === 0); b.face([X - r, y, .0], [X, y - r, .0], [X + r, y, .0], [X, y + r, .0]); b.face([X + r, y, .0], [X, y - r, .0], [X - r, y, .0], [X, y + r, .0]); }
    // 洞口外的石緣與蘆葦：黑黑的一排，貼著天
    b.mat(M.ROCK, [.16, .17, .20], .8).aux(0); for (let i = 0; i < 9; i++) { b.seed(i * 29); b.lump(-2.2 + i * .55, .12 + .10 * Math.sin(i * 2.7), .42 + .12 * Math.sin(i * 5), .42, .26 + .10 * Math.sin(i * 4.1), .30, lod === 2 ? 5 : 9, lod === 2 ? 3 : 6, .16, (() => { let r = i * .37; return () => (r = (r * 7.13 + .31) % 1); })()); }
    if (lod < 2) { b.mat(M.GLOW, [.018, .026, .040], 1).aux(0); for (let i = 0; i < 26; i++) { const X = -1.9 + 3.8 * (i * .618 % 1), H = .55 + .75 * (i * .443 % 1), l = .16 * Math.sin(i * 2.3), Z = .30 + .10 * (i % 3); for (const s of [1, -1]) { const P = [X - .014 * s, .15, Z], Q = [X + .014 * s, .15, Z], R = [X + l * .4 + .010 * s, .15 + H * .6, Z], T = [X + l * .4 - .010 * s, .15 + H * .6, Z], E = [X + l, .15 + H, Z]; b.face(P, Q, R, T); b.tri(T, R, E, 0, 0, 1); } if (i % 3 === 0) for (const s of [1, -1]) b.face([X + l - .022 * s, .15 + H * .92, Z], [X + l + .022 * s, .15 + H * .92, Z], [X + l * 1.3 + .010 * s, .15 + H * 1.16, Z], [X + l * 1.3 - .010 * s, .15 + H * 1.16, Z]); } }
  }, { r: 4, dark: true, noSh: true });
}
// 石階：十級，中間被踩得凹下去。z0 → z1，warm 盡頭有一點暖光（往上，通到點過燈的那一層）
function stair(o, x, z0, z1, warm) {
  const n = 10, d = (z1 - z0) / n; o.add({ x, z: (z0 + z1) / 2, r: 4, fn(b, lod) { if (lod === 3) return; for (let i = 0; i < n; i++) { const z = z0 + d * (i + .5), g = o.h(x, z), w = 1.02 + .10 * Math.sin(i * 2.7), k = .92 + .12 * Math.sin(i * 1.9), D = Math.abs(d) * .60, nu = lod === 2 ? 2 : 6, y = g + .045 + (warm ? .035 : .02), dip = .038;
      const T = u => y - dip * (1 - Math.pow(Math.abs(u * 2 - 1), 2.2)) + .012 * Math.sin(u * 9 + i), X = u => x + (u * 2 - 1) * w + .05 * Math.sin(i * 3.3); b.mat(M.ROCK, [.74 * k, .71 * k, .66 * k], 1).aux(0); b.seed(i * 41 % 251);
      for (let j = 0; j < nu; j++) { const u = j / nu, v = (j + 1) / nu, za = z + D, zb = z - D; b.face([X(u), T(u), za], [X(v), T(v), za], [X(v), T(v) + .004, zb], [X(u), T(u) + .004, zb], 0, 0, 0, .95, 1); for (const [zz, s] of [[za, 1], [zb, -1]]) { const A = [X(u), T(u) - .30, zz], B = [X(v), T(v) - .30, zz], C = [X(v), T(v), zz], E = [X(u), T(u), zz]; if (s > 0) b.face(A, B, C, E, 0, 0, 0, .42, .85); else b.face(B, A, E, C, 0, 0, 0, .42, .85); } }
      if (lod < 2) for (const s of [-1, 1]) { b.mat(M.ROCK, [.66, .63, .60], .92).aux(0); b.seed(i * 17 + s + 3); let r = (i * .29 + s * .4 + 1) % 1; b.lump(x + s * (w + .16), g + .07, z, .22, .15 + .05 * Math.sin(i * 4 + s), .27, 7, 5, .18, () => (r = (r * 7.31 + .17) % 1)); } } } });
  const zz = z1 + Math.sign(d) * .35; o.at(x, zz, 0, (b, lod) => { const w = 3.2, h = 5.2; if (lod === 3) { b.box(0, -.5, 0, w * 2, h, .3, { skip: 4 }); return; } if (!warm) { b.mat(M.DARK, DARKC, 1).aux(0); b.face([w, -.5, 0], [-w, -.5, 0], [-w, h, 0], [w, h, 0]); b.face([-w, -.5, 0], [w, -.5, 0], [w, h, 0], [-w, h, 0]); return; }
    wash(b, lod === 2 ? 6 : 14, lod === 2 ? 5 : 14, (u, v) => [-w + 2 * w * u, -.5 + (h + .5) * v, 0], (u, v) => { const e = Math.exp(-Math.pow((u - .5) * 5.4, 2) - Math.pow((v - .36) * 3.4, 2)); return [.014 + .125 * e, .013 + .078 * e, .016 + .044 * e]; }); }, { r: 4, dark: true, noSh: true });
}

// ================= 門：白骨洞的盡頭 =================
// 洞是直的，寬 6.5、深 26 公尺；三個舊籠子在前面，最裡面六公尺是空的。盡頭的岩縫掛著一道墨色的幕
const Q = XX.qingming, sp = Q && Q.spots && Q.spots.qz_bone_cave, c = sp && sp.caveRef;
if (c) {
  const at = (u, v) => { const lx = c.mx + c.dx * u + c.dz * v, lz = c.mz + c.dz * u - c.dx * v; return [Q.O.x - lx, lz + Q.O.z]; }, y = Q.O.y + c.F, out = Math.atan2(c.dx, -c.dz), dp = at(c.L - 1.0, 0), st = at(c.L - 3.4, 0);
  D.doors.cave = { x: st[0], y: y + .1, z: st[1], yaw: out }; D.mouth = { x: Q.O.x - (c.mx - c.dx * 4), z: c.mz - c.dz * 4 + Q.O.z };
  K.add({ k: 'fuben', x: dp[0], z: dp[1], r: 5, y0: y, noSh: true, fn(b, lod) { b.push(dp[0], y, dp[1], out); const w = 1.55, h = 2.9; if (lod === 3) { b.pop(); return; }
    const P = [[-w, 0], [-w * 1.12, 1.2], [-w * .8, 2.3], [0, h], [w * .85, 2.2], [w * 1.1, 1.1], [w, 0]]; b.mat(M.DARK, [.05, .06, .09], 1).aux(0); for (let i = 0; i < P.length - 1; i++) b.tri([0, 0, .10], [P[i + 1][0], P[i + 1][1], .10], [P[i][0], P[i][1], .10], 0, 0, 1);
    b.mat(M.ROCK, [.58, .54, .50], .9).aux(0); for (let i = 0; i < P.length - 1; i++) { const A = P[i], B = P[i + 1]; b.beam([A[0] * 1.12, A[1] * 1.08 - .1, .1], [B[0] * 1.12, B[1] * 1.08 - .1, .1], .55, .62); }
    b.mat(M.GLOW, [.20, .34, .62]).aux(0); for (let i = 0; i < 9; i++) { const x = -1.1 + i * .27 + .1 * Math.sin(i * 5), a = .25 + .2 * Math.sin(i * 3.1), d = 2.35 - Math.abs(x) * .55; b.face([x, a, .13], [x + .025, a, .13], [x + .02, d, .13], [x + .005, d, .13]); }      // 墨幕上一絲一絲的冷光
    b.pop(); } });
  if (K.lamp) K.lamp({ x: dp[0], y: y + 1.5, z: dp[1], R: 5, k: .5, h: .5, c: [.35, .55, 1], ck: 0 });
  XX.onReady(() => { const F = XX.playerFx; if (F && F.addInteractable) F.addInteractable({ id: 'fb_wangu', x: dp[0], z: dp[1], y: y + .2, r: 2.8, prio: .8, label: '走進墨幕・萬骨洞', onInteract: () => XX.fuben.open('wangu') }); }, 'fuben:door');
}

// ================= 家飾：歸燈 =================
// 一盞小船燈，自己會亮。第一次走完送一盞，不能買也不能做
{
  const IN = XX.interior, H = XX.home; if (IN && IN.kind && H && H.item) {
    IN.kind('fb_boat', { size: [.5, .5], h: .34, layer: 'top', contact: .2, lamp: { y: .24, r: 5.6, k: .95, col: [1, .64, .32], halo: .42 }, build(b) {
      b.mat(M.WOOD, [.46, .32, .20]); b.box(0, 0, 0, .15, .022, .13, { ch: .006 }); b.mat(M.CLOTH, [.92, .86, .72]).aux(0); const Y0 = .03, L = .19, W = .085;
      for (const s of [-1, 1]) { const A = [0, Y0, -L * .62], B = [0, Y0, L * .62], C = [s * W, Y0 + .085, 0], D1 = [0, Y0 + .13, -L], E = [0, Y0 + .13, L]; for (const t of [[A, B, C], [A, C, D1], [B, E, C]]) { b.tri(t[0], t[1], t[2], 0, 0, 1); b.tri(t[2], t[1], t[0], 0, 0, 1); } }      // 摺紙的小船
      b.mat(M.CERAMIC, [.62, .46, .20]); b.lathe(0, Y0 + .01, 0, [[.03, 0], [.042, .03], [.036, .032], [0, .02]], 10); b.mat(M.GLOW, [1, .62, .24]).aux(0); b.lathe(0, Y0 + .04, 0, [[.004, 0], [.017, .022], [.012, .05], [0, .092]], 8);
    } });
    H.item('guideng', { name: '歸燈', k: 'fb_boat', cat: 'furn', sz: 'lamp', el: '火', cost: {}, gift: 1, load: 0, text: '一盞小船燈。天一暗，它自己會亮。' });
  }
}
