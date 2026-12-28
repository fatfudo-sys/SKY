// 99-sx-fb-w2-2-up.js — 上洞的規矩：吹笛人的廳、四面旗、守燈的骨傀、岔路、毒圃。
//   旗：每面旗上染著一個日頭。中間的石頭刻著同樣的四個，從左到右；地上有一條冷絲，照著順序從一面旗流到下一面。順序錯了，旗會再站起來，地上的骨頭也會。
//   四面都收了，往裡走的骨簾才會升起。收旗、熄燈都要站著一會兒（畫一圈），走開或挨打就斷。
const XX = window.XX, W = XX && XX.wangu, MD = XX && XX.modi, K = XX && XX.qzKit; if (!W || !W.call) return;
const P = S.player, FI = MD.fires, FB = XX.fuben, M = K.M, { clamp, lerp, sst, hyp } = W.math, sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, on = W.on;
const ORDER = ['e', 's', 'w', 'n'], WORD = { e: '日出', s: '日正中', w: '日落', n: '夜裡' }, AT = W.flags = { e: [14.4, -18.6], s: [-3, .2], w: [-14.6, -17.6], n: [6.4, -30.2] }, STONE = [0, -16];
const FOUND = { e: '旗底下壓著一條紅頭繩。', s: '旗底下有一隻草編的蚱蜢。', w: '旗底下有一艘摺好的紙船。', n: '旗底下有一顆乳牙，用布包得很好。' };
const HERB = [[-38.2, 15.4], [-33.4, 18.8], [-29.4, 15.4]], GUARD = { a3ag: [31.6, 1.6], a3bg: [8.6, 31.2] };
W.loops.a3a = [[25.4, 8.6], [27.2, 4.2, 1.2, PI], [33.6, 5.0], [36.0, 9.2], [31.6, 11.4], [29.0, 13.4, 1.4, 0]]; W.loops.a3s = [[11.6, 31.2, .8, 1.6], [7.2, 33.2], [2.6, 35.8, 1.0, -1.2], [7.2, 33.2]];

MD.floor('wangu', 1, {
  groups: [
    { id: 'a1', list: [['wg_flute', 2, { hpK: .40 }]] },
    { id: 'a1x', hall: 0, when: 'call', up: 1.5, list: [['qz_bone_puppet', 4]], at: [[-6.0, -45.2, .8], [6.0, -45.4, -.8], [-3.0, -40.6, 3], [3.2, -40.8, 3]] },
    { id: 'a2x', hall: 1, r: 11, when: 'call', up: 1.5, away: 7, list: [['qz_bone_puppet', 4]] },
    { id: 'a3a', asleep: true, list: [['wg_watch', 1, { hpK: 1.1 }], ['qz_bone_puppet', 4]], at: [[25.4, 8.6, 0], [36.2, 6.4, -1.6], [35.4, 11.8, -2.2], [26.0, 12.4, 2.2], [24.4, 5.6, 1.4]] },
    { id: 'a3s', x: 7, z: 33.4, r: 3, near: 20, asleep: true, list: [['wg_watch', 1, { hpK: 1.1 }], ['qz_bone_puppet', 2]], at: [[7.2, 33.2, 1.6], [4.2, 33.0, 1.2], [5.0, 36.9, 1.8]] }
  ],
  fires: [
    { id: 'a3ag', x: GUARD.a3ag[0], z: GUARD.a3ag[1], y: 1.15, kind: 'bowl', R: 13, k: 1.35, temp: true, label: '再點起來' },
    { id: 'a3bg', x: GUARD.a3bg[0], z: GUARD.a3bg[1], y: 1.15, kind: 'bowl', R: 13, k: 1.35, temp: true, label: '再點起來' }
  ],
  doors: [{ id: 'veil', x: 17.3, z: -3.3, yaw: Math.atan2(8, 9), w: 8.2, h: 6.6, up: true, open: 'call', frame: false, build: (b, d) => (W.look.curtain || curtain)(b, d) }],
  build, enter, tick, unload() { FM = HM = null; }, clear(G) { if (G.id === 'a1') W.say('', W.bag().a1 ? '笛聲停了。' : '笛聲停了。沒有人聽見你來。'); if (G.id === 'a3c') W.bag().lead = 1; }
});

// ================= 樣子 =================
const DYE = [.60, .22, .09], DYEB = [.86, .40, .16];
// 四個日頭：出（半個，往上冒光）、中（一整個，四面都是光）、落（半個沉在水紋裡）、夜（月牙與三顆星）。原點在中心，朝 +z；石頭上與旗上畫的是同一個
const disc = (b, x, y, r, z, a0, a1) => { const n = 14; for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n; b.tri([x, y, z], [x + cos(p) * r, y + sin(p) * r, z], [x + cos(q) * r, y + sin(q) * r, z], 0, 0, 1); } };
const bar = (b, x0, y0, x1, y1, w, z) => { const l = hyp(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2; b.face([x0 - nx, y0 - ny, z], [x1 - nx, y1 - ny, z], [x1 + nx, y1 + ny, z], [x0 + nx, y0 + ny, z]); };
const SIGN = W.sign = {
  e(b, s, z) { disc(b, 0, -.10 * s, .26 * s, z, 0, PI); bar(b, -.42 * s, -.13 * s, .42 * s, -.13 * s, .05 * s, z); for (let i = 1; i < 6; i++) { const a = i / 6 * PI; bar(b, cos(a) * .33 * s, -.10 * s + sin(a) * .33 * s, cos(a) * .47 * s, -.10 * s + sin(a) * .47 * s, .045 * s, z); } },
  s(b, s, z) { disc(b, 0, 0, .24 * s, z, 0, TAU); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; bar(b, cos(a) * .31 * s, sin(a) * .31 * s, cos(a) * .46 * s, sin(a) * .46 * s, .045 * s, z); } },
  w(b, s, z) { disc(b, 0, .02 * s, .26 * s, z, 0, PI); for (let r = 0; r < 3; r++) { const y = -.04 * s - r * .11 * s, w = (.42 - r * .10) * s; bar(b, -w, y, -w * .15, y, .045 * s, z); bar(b, w * .1, y, w, y, .045 * s, z); } },
  n(b, s, z) { const n = 14; for (let i = 0; i < n; i++) { const p = -PI * .62 + i / n * PI * 1.24 + PI, q = -PI * .62 + (i + 1) / n * PI * 1.24 + PI, R = .33 * s, f = a => { const e = 1 - ((a - PI) / (PI * .62)) ** 2; return R - .21 * s * Math.max(0, e); }, a = f(p), c = f(q); b.face([cos(p) * a, sin(p) * a, z], [cos(q) * c, sin(q) * c, z], [cos(q) * R, sin(q) * R, z], [cos(p) * R, sin(p) * R, z]); } for (const [x, y] of [[.12, .20], [.28, -.02], [.08, -.18]]) { b.face([x * s, (y - .05) * s, z], [(x + .04) * s, y * s, z], [x * s, (y + .05) * s, z], [(x - .04) * s, y * s, z]); } }
};
// 一面旗：長骨綁成的杆、橫木、粗布。t 時間、k 0 站著…1 倒下沉進地裡
function flag(b, q) {
  const t = q.t, k = q.k, H = 3.7; b.push(0, -2.4 * sst(.55, 1, k), 0, 0, 1.15 * sst(0, .8, k), 0);
  b.mat(M.STONE, [.80, .73, .60], .95).aux(0); let y = 0; for (let i = 0; i < 4; i++) { const h = H / 4; b.lathe(0, y - .04, 0, [[.095, 0], [.070, .10], [.052, h * .5], [.066, h - .06], [.10, h + .02], [.04, h + .07]], 7); y += h; }
  b.mat(M.WOOD, [.42, .32, .25], .95); b.beam([-.74, H - .22, .06], [.74, H - .22, .06], .07, .07); b.mat(M.CLOTH, [.50, .14, .11], 1); for (const x of [-.66, 0, .66]) b.beam([x, H - .20, .06], [x, H - .36, .07], .02, .02); b.beam([-.08, H - .30, .09], [.08, H - .14, .09], .035, .035); b.beam([.08, H - .30, .09], [-.08, H - .14, .09], .035, .035);
  const nx = 5, ny = 7, w = 1.28, h = 2.05, y0 = H - .34, pt = (i, j) => { const u = i / nx - .5, v = j / ny, s = v * v; return [u * w * (1 - .05 * v), y0 - h * v + .03 * sin(u * 19 + j) * (j === ny ? 1 : 0) * 2.4, .08 + .11 * s * sin(t * 1.15 + u * 2.4 + v * 2.1) + .05 * s * sin(t * 2.3 + v * 4)]; };
  b.mat(M.CLOTH, [.70, .65, .55], 1).aux(0); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const A = pt(i, j + 1), B = pt(i + 1, j + 1), C = pt(i + 1, j), D = pt(i, j); b.face(A, B, C, D); b.face(B, A, D, C); }
  const mid = pt(nx / 2, 3); for (const f of [0, PI]) { b.push(mid[0], mid[1] + .12, mid[2], f, (f ? 1 : -1) * .05 * sin(t * 1.15 + 1)); b.mat(M.GLOW, q.ok ? DYEB : DYE, 1).aux(0); SIGN[q.id](b, 1.08, .045); b.pop(); }
  b.pop();
}
function stone(b, lod) {
  if (lod === 3) { b.box(0, -.3, 0, 2.5, 1.75, .55, { skip: 4 }); return; } b.mat(M.ROCK, [.62, .60, .60], .9).aux(0); 
  // 一塊立著的大石：正面磨平了，邊緣是崩過的，底下塞著幾塊扶石
  const N = lod === 2 ? 10 : 22, pt = (i, k, zf) => { const a = i / N * TAU + .13, c = cos(a), s = sin(a), e = Math.pow(Math.abs(c), .42) * Math.sign(c), g = Math.pow(Math.abs(s), .42) * Math.sign(s), j = 1 + .035 * sin(i * 5.1) + .03 * sin(i * 2.3 + 1), y = .66 + g * .92 * (g > 0 ? j * (1 - .05 * e) : 1) * k; return [e * (1.24 - .07 * y) * j * k, y, zf - .038 * (y - .2)]; }, ring = (k, z) => Array.from({ length: N }, (_, i) => pt(i, k, z)), F = [ring(.93, .23), ring(1.0, .15), ring(1.03, -.10), ring(.95, -.24)];
  for (let i = 1; i < N - 1; i++) { b.tri(F[0][0], F[0][i], F[0][i + 1], F[0][0][0], F[0][0][1], .95); b.tri(F[3][0], F[3][i + 1], F[3][i], F[3][0][0], F[3][0][1], .7); } for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) { const q = (i + 1) % N; b.face(F[k + 1][i], F[k + 1][q], F[k][q], F[k][i], i * .3, k, 0, .7, .95); }
  { let r = .37; const rn = () => (r = (r * 7.31 + .17) % 1); for (let i = 0; i < 7; i++) { b.seed(i * 31); const x = -1.25 + i * .42; b.lump(x, .02, (i & 1 ? .34 : -.30), .24 + .08 * sin(i * 3), .16 + .07 * sin(i * 2.1), .22, lod === 2 ? 5 : 9, lod === 2 ? 3 : 6, .14, rn); } }
 
  const X = [-.80, -.28, .28, .80], Y = [.78, 1.12, 1.12, .78]; b.mat(M.GLOW, [.34, .13, .07], 1).aux(0); ORDER.forEach((q, i) => { b.push(X[i], Y[i], .205, 0, -.038); SIGN[q](b, .44, .035); b.pop(); }); b.mat(M.GLOW, [.16, .24, .36], 1); for (let i = 0; i < 3; i++) for (let j = 1; j < 4; j++) { const u = j / 4, x = lerp(X[i] + .19, X[i + 1] - .19, u), y = lerp(Y[i], Y[i + 1], u) + .05 * sin(u * PI); const D = Array.from({ length: 6 }, (_, k) => [x + cos(k / 6 * TAU) * .021, y + sin(k / 6 * TAU) * .021, .24 - .038 * (y - .2)]); for (let k = 1; k < 5; k++) b.tri(D[0], D[k], D[k + 1], 0, 0, 1); }
}
// 骨簾：紅線串著一節一節的長骨，從一根橫木垂下來
function curtain(b, d) {
  const w = d.w, h = d.h, n = 15; b.mat(M.WOOD, [.40, .31, .25], .9).aux(0); b.beam([-w / 2, h - .12, 0], [w / 2, h - .12, 0], .24, .24); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n, q = sin(i * 5.7) * .5 + .5; b.mat(M.CLOTH, [.52, .12, .10], 1); b.box(x, .25 + q * .3, 0, .025, h - .5 - q * .3, .025, { skip: 4 }); let y = .3 + q * .35; for (let j = 0; y < h - .7; j++) { const l = .48 + .30 * (sin(i * 3.1 + j * 2.3) * .5 + .5); b.mat(M.STONE, [.84 - q * .08, .77 - q * .07, .64], .95).aux(0); b.lathe(x, y, 0, [[.03, 0], [.085, .03], [.06, .10], [.045, l * .5], [.06, l - .10], [.085, l - .03], [.03, l]], 6); y += l + .12; } }
}
const herb = (b, q) => { if (q.k <= .02) return; b.push(q.x, q.y, q.z, q.a); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, L = (.30 + .08 * (i & 1)) * q.k, c = cos(a), s = sin(a); b.mat(M.LEAF, [.20, .34, .30], 1).aux(0); const w = .055; b.face([-s * w, .02, c * w], [c * L * .6 - s * w, .20 * q.k, s * L * .6 + c * w], [c * L, .12 * q.k, s * L], [c * L * .6 + s * w, .20 * q.k, s * L * .6 - c * w]); } b.mat(M.CERAMIC, [.44, .36, .50], 1); b.lathe(0, 0, 0, [[.014, 0], [.010, .34 * q.k], [0, .36 * q.k]], 5); b.mat(M.GLOW, [.34, .52, .86], 1).aux(0); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = cos(a), s = sin(a), y = .36 * q.k; b.tri([0, y - .02, 0], [c * .10 - s * .035, y + .06, s * .10 + c * .035], [c * .10 + s * .035, y + .06, s * .10 - c * .035], 0, 0, 1); b.tri([0, y - .02, 0], [c * .10 + s * .035, y + .06, s * .10 - c * .035], [c * .10 - s * .035, y + .06, s * .10 + c * .035], 0, 0, 1); } b.pop(); };

let FM = null, HM = null; const FK = {}, HK = [1, 1, 1];
function build(o) {
  for (const id of ORDER) if (FK[id] == null) FK[id] = 0;
  FM = ORDER.map(id => { const [x, z] = AT[id], y = o.h(x, z), a = Math.atan2(STONE[0] - x, STONE[1] - z), m = W.batch(o, { x, z, y, r: 3.4, far: 70, build(b) { if (FK[id] >= 1) { b.mat(M.DARK).box(x, y - 3, z, .01, .01, .01, {}); return; } b.push(x, y, z, a); (W.look.flag || flag)(b, { id, t: XX.time || 0, k: FK[id], ok: W.on() && W.tryOk === id }); b.pop(); } }); m.id = id; o.at(x, z, a, (b, lod) => { if (lod === 3) return; b.mat(M.ROCK, [.58, .56, .55], .9).aux(0); for (let i = 0; i < 7; i++) { const q = i / 7 * TAU, r = .34 + .05 * sin(i * 4.1); b.lump ? b.lump(cos(q) * r, .02, sin(q) * r, .17, .13, .16) : b.box(cos(q) * r, -.05, sin(q) * r, .28, .22, .25, { ch: .05 }); } }, { r: 1 }); return m; });
  o.at(STONE[0], STONE[1], PI, W.look.stone || stone, { r: 2 }); o.block(STONE[0], STONE[1], [2.6, .8, 0]);
  HM = W.batch(o, { x: -34, z: 16, y: o.h(-34, 16), r: 6, far: 36, build(b) { b.mat(M.DARK).box(-34, o.h(-34, 16) - 2, 16, .01, .01, .01, {}); HERB.forEach((q, i) => herb(b, { x: q[0], z: q[1], y: o.h(q[0], q[1]), a: i * 2, k: HK[i] })); } });
  // 刻在石頭上的字、貼在藥架旁的紙
  const plate = (x, z, yaw, paper) => o.at(x, z, yaw, (b, lod) => { if (lod === 3) { b.box(0, 0, 0, .9, 1.1, .4, { skip: 4 }); return; } b.mat(M.ROCK, [.60, .58, .57], .9).aux(0); b.tbox(0, -.3, 0, 1.0, .46, .72, .30, 1.5, {}); b.mat(paper ? M.PAPER : M.STONE, paper ? [.92, .86, .72] : [.78, .75, .70], 1).aux(0); if (paper) b.face([-.17, .78, .212], [.17, .78, .212], [.17, 1.10, .180], [-.17, 1.10, .180]); else for (let i = 0; i < 5; i++) bar(b, -.26 + (i % 2) * .05, .52 + i * .11, .16 + (i * 7 % 3) * .05, .55 + i * .11, .022, .238 - i * .012); }, { r: 1.2 });
  plate(-36.8, 5.4, .5, true); plate(14.6, 51.4, PI - .5, false);
}

// ================= 進來 =================
let hintT = 0, wispT = 0, wisp = null, wispA = 0, drew = 0, stoneT = 0;
function enter(run) {
  const g = W.bag(); for (const id of ORDER) FK[id] = g.flag.includes(id) ? 1 : 0; W.tryOk = null; hintT = g.flag.length || g.wrong ? 99 : 0; wispT = 3; wisp = null; FM && FM.forEach(m => { m.hide = FK[m.id] >= 1; m.redo(); });
  for (let i = 0; i < 3; i++) HK[i] = FB.once('wangu_herb' + i, true) ? 1 : 0; if (HM) HM.redo();
  for (const id in GUARD) { if (!g.out.includes(id)) FI.set(id, true, { quick: true }); MD.act({ id: 'wg_out_' + id, x: GUARD[id][0], z: GUARD[id][1], r: 2.3, prio: .72, label: '捏熄', when: () => FI.is(id) && !W.busy() && FI.warm < .3, onInteract() { const f = FI.get(id); W.hold({ x: f.x, z: f.z, y: f.y + .3, sec: .55, done() { FI.set(id, false, { sec: .35 }); W.sfx.puff(); W.put('out', id); W.once('out', '', '暗下來了。他看不遠了，你也是。'); } }); } }); }
  for (const id of ORDER) MD.act({ id: 'wg_flag_' + id, x: AT[id][0], z: AT[id][1], r: 2.3, prio: .68, label: '收旗・' + WORD[id], when: () => !W.bag().flag.includes(id) && FK[id] < .05 && !W.busy(), onInteract: () => pull(id) });
  MD.act({ id: 'wg_stone', x: STONE[0], z: STONE[1] - .7, r: 2.3, prio: .5, label: '看看石頭', when: () => W.bag().flag.length < 4, onInteract() { W.say('', run.past ? '「日頭從哪裡起，就從哪裡收。」\n這次你記得順序。' : '「日頭從哪裡起，就從哪裡收。」\n石頭上畫著四個日頭，從左到右。'); W.put('read', 'stone'); wispT = 0; stoneT = 0; } });
  HERB.forEach((q, i) => MD.act({ id: 'wg_herb' + i, x: q[0], z: q[1], r: 1.9, prio: .6, label: '採藥', when: () => HK[i] >= 1 && !W.busy(), onInteract() { const w = W.L(q[0], q[1]); W.hold({ x: w[0], z: w[1], sec: .7, done() { if (!FB.once('wangu_herb' + i)) { HK[i] = 0; HM.redo(); return; } HK[i] = .99; try { XX.townLife.give('tr_08', 1); XX.ui.floatText(w[0], MD.ground(w[0], w[1]) + 1.2, w[1], '腐骨千蛛毒花 ×1', '#cfe0ff', .9); } catch (e) { W.err('herb', e); } if (HERB.every((_, j) => HK[j] < 1)) W.say('', '今天能採的都採了。明天還會再開。'); } }); } }));
  MD.act({ id: 'wg_note1', x: -36.8, z: 5.9, r: 2.1, prio: .5, label: '看看紙條', onInteract() { FB.first('wangu_note1'); W.say('紙條', '「白芷，十三號。\n今天沒有哭。」', 6); W.put('read', 'note1'); W.tell && W.tell('note'); } });
  MD.act({ id: 'wg_note2', x: 14.4, z: 50.9, r: 2.3, prio: .5, label: '看看刻痕', onInteract() { FB.first('wangu_note2'); W.say('刻痕', '「往前摸，有風的那邊是外面。」', 5.5); W.put('read', 'note2'); } });
}

// ================= 收旗 =================
W.nextFlag = () => on() ? ORDER[W.bag().flag.length] || null : null;
/** 指路該不該直接指下一面：看過石頭過了一會兒，或錯過一次 */
W.flagTold = () => on() && (W.bag().wrong > 0 || W.bag().flag.length > 0 && stoneT > 22 || stoneT > 40);
function pull(id) {
  const w = W.L(AT[id][0], AT[id][1]); W.tryOk = id; W.hold({ x: w[0], z: w[1], y: MD.ground(w[0], w[1]) + 1.7, sec: 1.1, cancel() { W.tryOk = null; }, done() {
    W.tryOk = null; const g = W.bag(); W.sfx.pull();
    if (id === ORDER[g.flag.length]) { FK[id] = Math.max(FK[id], .05); W.put('flag', id); stoneT = 0; wispT = 1.2; const all = g.flag.length >= 4; W.say('', FOUND[id] + (all ? '\n四面旗都收了。裡面的骨簾升起來了。' : '')); if (all) { MD.openDoor('veil'); MD.note(); W.sfx.bones(); } return; }
    g.wrong = (g.wrong | 0) + 1; g.flag.length = 0; MD.note(); W.sfx.bones(); W.shake = .9; wispT = .6; stoneT = 99; W.say('', '順序不對。旗又站了起來。\n看看石頭上的日頭。'); W.call('a2x');
  } });
}
function lead() {      // 清了第三道石廊：等你走近、看得見、也沒有人追著，才有個小小的影子先一步往下走
  const L = MD.run.F.down, a = W.L(-6.4, 43.4); if (hyp(a[0] - P.x, a[1] - P.z) > 14 || W.chased(26) || !MD.sight({ x: a[0], y: MD.ground(a[0], a[1]), z: a[1], h: 1 }, P)) return; W.bag().lead = 2; MD.note(); const b = W.L(L.x, L.z + 3.4), k = { x: a[0], z: a[1], y: MD.ground(a[0], a[1]), h: 1, pose: 1, a: .95, hair: 1, seed: .3 }, p = W.path(a[0], a[1], b[0], b[1], 99, 1); if (p.length < 3) return; W.walk(k, p.concat([b]), { look: Math.max(1, Math.round(p.length * .55)), wait: .6, wave: true, sp: 1.2, seen: () => W.say('', '有個小小的影子，往下走了。\n他回頭看了你一眼。') }); W.sfx.steps();
}

// ================= 每幀 =================
function tick(dt, run) {
  const g = W.bag(), lx = P.x - run.s.x, lz = P.z - run.s.z, hall = hyp(lx, lz + 16) < 21; stoneT += hall && g.flag.length < 4 ? dt : 0; if (!FM) return;
  // 旗：只有看得見的時候才重畫
  let mv = false; for (const id of ORDER) { const goal = g.flag.includes(id) ? 1 : 0; if (FK[id] !== goal) { FK[id] += clamp(goal - FK[id], -dt * .9, dt * .8); mv = true; } } drew -= dt; if ((hall || mv) && drew <= 0) { drew = qName === 'low' ? .06 : .033; for (const m of FM) { m.hide = FK[m.id] >= 1; const w = m; if (!m.hide && hyp(P.x - w.x, P.z - w.z) < 34) m.redo(); } }
  for (let i = 0; i < 3; i++) if (HK[i] > 0 && HK[i] < 1) { HK[i] = Math.max(0, HK[i] - dt * 2); HM.redo(); }
  // 冷絲：從石頭出發，照順序流過還站著的旗
  if (hall && g.flag.length < 4) { if (!wisp && (wispT -= dt) <= 0) { const L = []; let a = W.L(STONE[0], STONE[1] - 1.4); for (const id of ORDER.slice(g.flag.length)) { const q = W.L(AT[id][0], AT[id][1]); L.push(...W.path(a[0], a[1], q[0], q[1], 60, 1)); a = q; } if (L.length > 6) { wisp = L; wispA = 0; W.sfx.wisp(P.x, P.z); } wispT = 6; }
    if (wisp) { wispA += dt * 13 / wisp.length; W.fx.thread(wisp, wispA, .34, .48, [.24, .44, .82], .22); W.fx.thread(wisp, wispA, .10, .16, [.5, .64, .95], .16, .02); if (wispA > 1.36) { wisp = null; wispT = 5; } }
    const n = W.flagTold() && W.nextFlag(); if (n) { const q = W.L(AT[n][0], AT[n][1]), k = (XX.time * .5) % 1; W.fx.ring(q[0], q[1], .5 + k * 1.5, .22, [1.1, .62, .24], .8 * (1 - k)); } } else wisp = null;
  if (W.shake > 0) { W.shake -= dt; for (const id of ORDER) { const q = W.L(AT[id][0], AT[id][1]), k = 1 - W.shake / .9; W.fx.ring(q[0], q[1], .4 + 4 * k, .4, [1.15, .26, .12], 1 - k); } }
  // 第一次走近：一句話，其餘用眼睛看
  if ((hintT += dt) > .5) { hintT = 0; if (run.done.has('a3c') && g.lead !== 2) lead(); if (run.done.has('a3c') && hyp(lx + 11.5, lz - 49) < 5) { const n = FI.list().filter(f => !f.d.temp && !FI.is(f.id)).length; if (n && g.lead === 2) W.once('left', '', '上面還有' + '零一二三四五六七八九十'[Math.min(n, 10)] + '盞沒亮。\n點完再下去，路會更亮。'); } if (lz > -52.5 && lz < -38 && MD.alive('a1') && !g.a1) W.once('a1', '', run.past ? '笛聲。響的時候別動，歇了再走。' : '笛聲響的時候，他們在聽。\n歇了，再走。'); if (hyp(lx, lz + 31) < 5) W.once('a2', '', run.past ? '四面旗。跟著日頭走。' : '四面旗插在骨頭堆裡。\n旗上染著不一樣的日頭。'); if (hyp(lx - 23.5, lz - 2) < 4) W.once('a3a', '', '他看的地方，地上有藍光。\n燈下太亮，他看得更遠。'); if (hyp(lx - 18, lz - 32) < 6 && (run.done.has('a3b') || hyp(lx - 18, lz - 32) < 3)) W.once('fork', '', '一條近，有燈，有人守著。\n一條遠，什麼也看不見。'); }
}
W.up = { ORDER, FK, HK, get wisp() { return !!wisp; } };
