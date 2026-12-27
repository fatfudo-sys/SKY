// 99-rv-auto-2-body.js — 田傀儡（二）：兩具傀儡的模樣與動作，還有傀儡台。
//   幾何用屋裡家具同一套 Bld 做，分十六個關節部位；每幀在 CPU 上把各部位轉到位，寫回自己的頂點緩衝，不另開著色器，燈、影、透牆都跟家具一樣。
//   動作先給身體、頭、兩手、兩腳、工具的位置（二十九個數），手腳用兩節反算；換動作時兩邊慢慢靠攏，所以不會跳。
//   XX.home.puppet.body(哪一具) → { o 場景物件, set(動作, 選項), tick(dt), at(部位) , dispose() }；動作：idle look wave walk till sow water reap tip sit sleep happy pat
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, PU = H && H.puppet, Kt = IN && IN.kit; if (!PU || !Kt || !Kt.farm) return;
const { M, C, parts: Q } = Kt, { paint, line, arc, disc, leaf } = Kt.farm, rng = Q.rng, PI = Math.PI, TAU = PI * 2, cos = Math.cos, sin = Math.sin, hyp = Math.hypot, abs = Math.abs, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, seg = (t, a, b) => sst((t - a) / (b - a)), bump = (t, a, b) => t <= a || t >= b ? 0 : sin((t - a) / (b - a) * PI);
const STR = 28, PALE = [1.26, 1.10, .86], HONEY = [1.10, .86, .60], DARK = [.58, .46, .36], COP = [1.12, .70, .46], JADE = [.50, 1, .78], INDIGO = [.17, .25, .42], RUST = [.62, .20, .14], TEAL = [.20, .42, .42];

// ---- 部位：樞紐在身上的位置（站直、手垂下）--------------------------------------------------------------------------------------------------------
const BODY = 0, HEAD = 1, EYES = 2, UL = 3, FL = 4, UR = 5, FR = 6, TL_ = 7, SL = 8, TR = 9, SR = 10, HOE = 11, CAN = 12, FILL = 13, TOP = 14, TAIL = 15, NB = 16;
const A1 = .155, A2 = .160, L1 = .150, L2 = .150, HIPY = .345;
const DIM = [{ sh: .205, sy: .265, hd: .335, hip: .082, neck: 0, ey: .135, ez: .150 }, { sh: .245, sy: .270, hd: .345, hip: .105, neck: 0, ey: .125, ez: .158 }];      // 肩寬、肩高、頭的高度、胯寬
const pivots = k => { const d = DIM[k], h = HIPY; return [[0, h, 0], [0, h + d.hd, 0], [0, h + d.hd + d.ey, 0], [-d.sh, h + d.sy, 0], [-d.sh, h + d.sy - A1, 0], [d.sh, h + d.sy, 0], [d.sh, h + d.sy - A1, 0], [-d.hip, h, 0], [-d.hip, h - L1, 0], [d.hip, h, 0], [d.hip, h - L1, 0], [d.sh, h + d.sy - A1 - A2, 0], [d.sh, h + d.sy - A1 - A2, 0], [0, h + .30, -.235], [0, h + d.hd + (k ? .245 : .275), 0], [0, h + d.hd + (k ? .0 : .150), -.15]]; };
const ball = (b, r, n) => b.lathe(0, -r, 0, [[0, 0], [r * .7, r * .29], [r, r], [r * .7, r * 1.71], [0, r * 2]], n);
const PARTS = new Map();

// ---- 阿榫：木頭做的，榫頭當耳朵，頭上發了一枝芽 --------------------------------------------------------------------------------------------------------
function wood(b, P, L) {
  const n = L ? 8 : 16, m = L ? 6 : 10, band = (y, r, w) => { b.mat(M.BRONZE, [1, .82, .58]); b.lathe(0, y, 0, [[r - .004, 0], [r + .007, .003], [r + .007, w], [r - .004, w + .003]], n); };
  P(BODY, () => {
    b.mat(M.WOOD, PALE).aux(0); b.lathe(0, -.035, 0, [[0, 0], [.105, .002], [.150, .035], [.178, .11], [.182, .19], [.162, .275], [.118, .335], [.070, .352], [0, .354]], n, j => j < 2 ? .6 : 1);
    if (!L) { b.mat(M.WOOD, DARK); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .13; b.beam([cos(a) * .180, .075, sin(a) * .180], [cos(a) * .1835, .155, sin(a) * .1835], .0035, .004); } }      // 桶板縫
    band(.035, .170, .022); band(.215, .168, .020);
    b.mat(M.WOOD, DARK); b.pole([0, .30, 0], [0, .35, 0], .045, .040, m, 0);
    // 胸口：銅圈、裡頭一顆器靈石
    b.push(0, .135, .168, 0, -.06); b.push(0, 0, 0, 0, PI / 2); b.mat(M.BRONZE, [1.05, .86, .58]); b.lathe(0, -.004, 0, [[.040, 0], [.058, .004], [.060, .016], [.046, .022], [.040, .016]], n); b.mat(M.GLOW, JADE, .95).aux(0).circ(7); b.lathe(0, .002, 0, [[.041, 0], [.030, .014], [0, .022]], L ? 6 : 8); b.circ(0); b.pop(); b.pop();
    // 靛藍圍裙：補過兩塊
    paint(b, INDIGO); b.sheet((u, v) => { const a = lerp(-1.12, 1.12, u), r = .186 + v * .030 + .006 * sin(u * 19) * v; return [sin(a) * r, .030 - v * .165, cos(a) * r]; }, L ? 6 : 14, L ? 2 : 5, .45, .18); paint(b, [.10, .15, .27]); b.sheet((u, v) => { const a = lerp(-1.14, 1.14, u); return [sin(a) * .190, .046 - v * .026, cos(a) * .190]; }, L ? 6 : 14, 1, .45, .03);
    if (!L) { for (const [a0, y0, c] of [[.42, -.045, [.62, .52, .34]], [-.52, -.080, [.50, .20, .16]]]) { paint(b, c); b.sheet((u, v) => { const a = a0 + (u - .5) * .30, y = y0 - v * .052; return [sin(a) * .208, y, cos(a) * .208]; }, 2, 1, .06, .05); paint(b, [.90, .84, .68]); for (let i = 0; i < 4; i++) for (const q of [0, 1]) { const a = a0 + (i - 1.5) * .075, y = y0 - q * .052; b.beam([sin(a) * .2095, y + .007, cos(a) * .2095], [sin(a) * .2095, y - .007, cos(a) * .2095], .003, .003); } } }
    paint(b, [.70, .52, .30]); b.lathe(0, .020, 0, [[.186, 0], [.192, .006], [.186, .012]], n);
    // 腰上：種子袋、小葫蘆
    paint(b, [.80, .68, .44]); b.lump(-.178, -.035, .055, .052, .060, .046, L ? 6 : 10, L ? 4 : 6, .04, rng(.4)); paint(b, RUST); b.lathe(-.178, .012, .055, [[.030, 0], [.034, .008], [.028, .016]], m); paint(b, [.80, .68, .44]); b.lathe(-.178, .026, .055, [[.026, 0], [.036, .020], [0, .016]], m);
    b.mat(M.CERAMIC, [.84, .58, .28]).aux(0); b.lathe(.182, -.085, .030, [[0, 0], [.034, .012], [.040, .034], [.026, .056], [.014, .068], [.022, .084], [.016, .100], [.006, .106], [.006, .116], [0, .117]], m);
    basket(b, L, [1.02, .86, .60]);
  });
  P(HEAD, () => {
    b.mat(M.WOOD, PALE, 1.04); b.lathe(0, 0, 0, [[0, 0], [.095, .004], [.148, .045], [.168, .110], [.164, .170], [.132, .232], [.070, .268], [0, .276]], n, j => j < 2 ? .72 : 1, .96);
    // 十字榫：耳朵那裡露出斷面
    for (const s of [-1, 1]) { b.mat(M.WOOD, HONEY, .80); b.box(s * .172, .095, 0, .050, .066, .066, { ch: .010, skip: 0 }); b.mat(M.WOOD, PALE, 1.12); b.box(s * .198, .103, 0, .006, .050, .050, { skip: 0 }); if (!L) { b.mat(M.WOOD, DARK); b.box(s * .202, .126, 0, .003, .004, .046, { skip: 0 }); b.box(s * .202, .105, 0, .003, .046, .004, { skip: 0 }); } }
    // 朱紅頭巾
    paint(b, [.70, .17, .12]); b.lathe(0, .168, 0, [[.163, 0], [.171, .008], [.164, .026], [.152, .044], [.143, .043]], n, 1, .96); if (!L) { paint(b, [.92, .82, .60]); for (let i = 0; i < 9; i++) { const a = PI / 2 + (i - 4) * .30; disc(b, cos(a) * .173, .187, sin(a) * .168, .006, 5, 'z'); } }
    // 腮紅、嘴
    for (const s of [-1, 1]) { b.push(sin(s * .66) * .164, .078, cos(s * .66) * .158, s * .66, .12); paint(b, [.92, .46, .36]); disc(b, 0, 0, .002, .021, L ? 7 : 12, 'z'); b.pop(); } b.mat(M.LACQ, [.26, .12, .08]); line(b, arc(L ? 4 : 7, t => { const a = (t - .5) * .34; return [sin(a) * .164, .074 - .016 * sin(t * PI), cos(a) * .160]; }), .0042, 4);
    if (!L) { b.mat(M.WOOD, DARK); for (const s of [-1, 1]) b.beam([s * .038, .170 - .007, .160], [s * .078, .170 - .002, .148], .008, .006); }
  });
  P(EYES, () => { for (const s of [-1, 1]) { b.push(sin(s * .36) * .170, 0, cos(s * .36) * .163, s * .36); b.push(0, 0, 0, 0, PI / 2); b.mat(M.LACQ, [.16, .13, .12]); b.lathe(0, -.006, 0, [[.0225, 0], [.0215, .008], [.012, .013], [0, .0145]], L ? 7 : 12, 1, 1.32); b.pop(); if (!L) { b.mat(M.GLOW, [1, 1, .95], .5).aux(0); disc(b, -.006, .010, .0125, .0062, 7, 'z'); disc(b, .006, -.009, .0105, .0032, 5, 'z'); } b.pop(); } });
  const arm = (s, u, f) => { P(u, () => { b.mat(M.WOOD, DARK); ball(b, .042, m); b.mat(M.WOOD, PALE); b.pole([0, -.02, 0], [0, -A1 + .02, 0], .030, .027, m, 0); if (!L) { b.mat(M.BRONZE, [1, .82, .58]); b.lathe(0, -.095, 0, [[.028, 0], [.034, .004], [.034, .012], [.028, .016]], m); } });
    P(f, () => { b.mat(M.WOOD, DARK); ball(b, .032, m); b.mat(M.WOOD, PALE); b.pole([0, -.015, 0], [0, -A2 + .035, 0], .026, .035, m, 0); paint(b, [.70, .17, .12]); b.lathe(0, -.118, 0, [[.034, 0], [.038, .005], [.037, .018], [.032, .022]], m); b.mat(M.WOOD, HONEY); b.lump(0, -A2, 0, .040, .042, .040, m, L ? 4 : 6, 0, rng(.2)); b.pole([s * -.02, -A2 + .012, .022], [s * -.026, -A2 - .018, .046], .013, .011, 5, 2); }); };
  arm(-1, UL, FL); arm(1, UR, FR);
  const leg = (t, h) => { P(t, () => { b.mat(M.WOOD, DARK); ball(b, .046, m); b.mat(M.WOOD, PALE); b.pole([0, -.02, 0], [0, -L1 + .015, 0], .034, .031, m, 0); });
    P(h, () => { b.mat(M.WOOD, DARK); ball(b, .034, m); b.mat(M.WOOD, PALE); b.pole([0, -.01, 0], [0, -L2 + .03, 0], .029, .034, m, 0); b.mat(M.WOOD, HONEY, .92); b.push(0, -L2, .022); b.lathe(0, -.043, 0, [[.050, 0], [.060, .014], [.056, .042], [.034, .060], [0, .062]], m, 1, 1.42); b.mat(M.STRAW, [1, .90, .66]); b.lathe(0, -.044, 0, [[0, -.001], [.058, 0], [.064, .008], [.058, .016]], m, 1, 1.42); b.pop(); }); };
  leg(TL_, SL); leg(TR, SR);
  P(TOP, () => { b.mat(M.LEAF, [.40, .52, .20]).aux(0); line(b, [[0, -.01, 0], [.004, .035, 0], [-.004, .070, .004]], .0075, 5, .005); for (const [a, up, l] of [[.5, .55, .085], [3.5, .62, .078], [2.0, 1.05, .055]]) { leaf(b, [-.004, .068, .004], a, up, l, l * .60, a === 2.0 ? [.62, .80, .28] : [.42, .66, .22], 0); } });
  P(TAIL, () => { paint(b, [.70, .17, .12]); b.lump(0, .03, -.012, .026, .020, .016, 6, 4, 0, rng(.3)); for (const s of [-1, 1]) b.sheet((u, v) => [s * (.010 + v * .050) + (u - .5) * .034 * (1 - v * .3), .03 - v * .105, -.016 - .018 * sin(v * PI) - v * .012], 2, L ? 2 : 4, .03, .1); });
}
// 背簍：兩具都背著，收成就丟進去
function basket(b, L, c) {
  const n = L ? 9 : 18; b.push(0, .035, -.262, 0, .04); b.mat(M.BAMBOO, c).aux(0); b.lathe(0, 0, 0, [[0, 0], [.088, .002], [.100, .05], [.118, .15], [.132, .235], [.124, .238], [.108, .15], [.088, .02]], n, j => j > 5 ? .5 : 1); b.mat(M.BAMBOO, [.72, .52, .32]); for (const [y, r] of [[.018, .096], [.120, .116], [.226, .133]]) b.lathe(0, y, 0, [[r - .003, 0], [r + .006, .004], [r + .006, .014], [r - .003, .018]], n);
  if (!L) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.beam([cos(a) * .093, .01, sin(a) * .093], [cos(a) * .134, .235, sin(a) * .134], .010, .006); } b.pop();
  paint(b, [.44, .32, .20]); for (const s of [-1, 1]) line(b, [[s * .10, .24, -.16], [s * .125, .305, -.03], [s * .132, .245, .118], [s * .150, .10, .110], [s * .135, .04, -.13]], .0105, L ? 3 : 5);
}
// ---- 阿鉚：一口小鐵爐，肚子裡有火，走起路來一搖一擺 --------------------------------------------------------------------------------------------------------
function iron(b, P, L) {
  const n = L ? 9 : 18, m = L ? 6 : 10, IR = [1.34, 1.36, 1.42], IR2 = [.92, .94, 1.0], cop = () => b.mat(M.BRONZE, COP), riv = (N, y, r, s) => { if (L) return; cop(); for (let i = 0; i < N; i++) { const a = (i + .5) / N * TAU; b.push(cos(a) * r, y, sin(a) * r, PI / 2 - a, PI / 2); b.lathe(0, -.002, 0, [[s, 0], [s * .7, s * .6], [0, s * .8]], 6); b.pop(); } };
  P(BODY, () => {
    b.mat(M.IRON, IR).aux(0); b.lathe(0, -.045, 0, [[0, 0], [.120, .002], [.182, .040], [.220, .115], [.222, .190], [.190, .285], [.128, .350], [.070, .362], [0, .364]], n, j => j < 2 ? .6 : 1); cop(); for (const [y, r] of [[.010, .206], [.170, .221]]) b.lathe(0, y, 0, [[r - .004, 0], [r + .007, .004], [r + .007, .020], [r - .004, .024]], n); riv(16, .022, .214, .0075); riv(16, .182, .229, .0075); riv(12, .265, .186, .006);
    cop(); b.pole([0, .30, 0], [0, .345, 0], .068, .060, m, 0);
    // 爐門：格子後面有火
    b.push(0, .095, .216, 0, -.02); cop(); b.push(0, 0, 0, 0, PI / 2); b.lathe(0, -.012, 0, [[.058, 0], [.078, .004], [.080, .018], [.066, .024], [.058, .018]], n); b.pop(); b.push(0, 0, 0, 0, PI / 2); b.mat(M.GLOW, [1, .50, .16], .95).aux(0).circ(7); b.lathe(0, -.004, 0, [[.060, 0], [.040, .006], [0, .008]], m); b.circ(0); b.pop(); b.mat(M.IRON, IR2); for (const x of [-.030, 0, .030]) b.box(x, -.054, .010, .010, .108, .010, { skip: 0 }); if (!L) { cop(); b.box(.082, -.012, .004, .020, .024, .016, { ch: .004, skip: 0 }); } b.pop();
    // 皮圍裙，工具插在腰帶上
    b.mat(M.CLOTH, [.40, .26, .16]).aux(1); b.sheet((u, v) => { const a = lerp(-1.0, 1.0, u), r = .226 + v * .020; return [sin(a) * r, .002 - v * .150, cos(a) * r]; }, L ? 6 : 12, L ? 2 : 4, .5, .16); b.mat(M.CLOTH, [.26, .16, .10]).aux(1); b.lathe(0, -.010, 0, [[.222, 0], [.231, .004], [.231, .022], [.222, .026]], n); cop(); b.box(.0, -.013, .232, .040, .032, .010, { ch: .004, skip: 0 });
    paint(b, [.66, .54, .36]); b.lump(-.212, -.050, .060, .054, .062, .048, L ? 6 : 10, L ? 4 : 6, .04, rng(.4)); paint(b, TEAL); b.lathe(-.212, .000, .060, [[.030, 0], [.035, .008], [.028, .016]], m);
    if (!L) { b.mat(M.WOOD, HONEY); b.pole([.226, -.100, .045], [.226, .020, .045], .010, .010, 6, 3); b.mat(M.IRON, IR2); b.box(.226, .018, .045, .026, .026, .066, { ch: .004, skip: 0 }); }
    // 小煙囪
    b.mat(M.IRON, IR2); b.pole([-.130, .235, -.120], [-.165, .400, -.150], .030, .027, m, 0); cop(); b.pole([-.165, .400, -.150], [-.171, .428, -.155], .037, .037, m, 3); b.mat(M.DARK); b.pole([-.1712, .4282, -.1552], [-.1715, .4295, -.1555], .026, .026, m, 2);
    basket(b, L, [.86, .80, .62]);
  });
  P(HEAD, () => {
    b.mat(M.IRON, IR); b.lathe(0, 0, 0, [[0, 0], [.100, .002], [.150, .030], [.172, .085], [.172, .150], [.150, .200], [.150, .204]], n, j => j < 2 ? .72 : 1); cop(); b.lathe(0, .188, 0, [[.150, 0], [.176, .004], [.180, .016], [.170, .022], [.120, .048], [.050, .062], [0, .064]], n); riv(14, .198, .1795, .006);
    // 銅面具：做得圓圓的，眉毛是兩道焊縫
    cop(); b.sheet((u, v) => { const a = (u - .5) * 1.62, y = lerp(.032, .172, v), r = .1765 + .006 * sin(v * PI) - .010 * Math.pow(abs(u - .5) * 2, 6); return [sin(a) * r, y, cos(a) * r]; }, L ? 7 : 14, L ? 4 : 8, .28, .14); b.mat(M.IRON, IR2); for (const s of [-1, 1]) b.beam([sin(s * .20) * .185, .160, cos(s * .20) * .185], [sin(s * .52) * .184, .154, cos(s * .52) * .184], .008, .010);
    b.mat(M.IRON, IR2); for (let i = 0; i < (L ? 3 : 5); i++) { const a = (i - (L ? 1 : 2)) * (L ? .16 : .085); b.box(sin(a) * .184, .046, cos(a) * .184, .009, .024 - .003 * abs(i - 2), .006, { skip: 0 }); }
    for (const s of [-1, 1]) { b.push(sin(s * .62) * .186, .080, cos(s * .62) * .182, s * .62); paint(b, [.86, .34, .22]); disc(b, 0, 0, .001, .020, L ? 7 : 12, 'z'); b.pop(); cop(); b.push(s * .168, .108, 0, 0, 0, -s * PI / 2); b.lathe(0, 0, 0, [[.044, 0], [.044, .010], [.028, .016], [.026, .030], [0, .034]], m); b.pop(); }
  });
  P(EYES, () => { for (const s of [-1, 1]) { b.push(sin(s * .33) * .184, 0, cos(s * .33) * .182, s * .33); b.push(0, 0, 0, 0, PI / 2); b.mat(M.IRON, IR2); b.lathe(0, -.006, 0, [[.031, 0], [.033, .006], [.027, .011]], L ? 7 : 12); b.mat(M.GLOW, [1, .80, .34], .98).aux(0).circ(7); b.lathe(0, -.002, 0, [[.0265, 0], [.018, .012], [0, .015]], L ? 7 : 12); b.circ(0); b.pop(); if (!L) { b.mat(M.LACQ, [.12, .08, .06]); disc(b, 0, -.001, .0135, .0095, 8, 'z'); b.mat(M.GLOW, [1, 1, .95], .6).aux(0); disc(b, -.006, .008, .0145, .0045, 6, 'z'); } b.pop(); } });
  const arm = (s, u, f) => { P(u, () => { cop(); ball(b, .050, m); b.mat(M.IRON, IR); b.pole([0, -.02, 0], [0, -A1 + .02, 0], .036, .033, m, 0); });
    P(f, () => { cop(); ball(b, .038, m); b.mat(M.IRON, IR); b.pole([0, -.01, 0], [0, -A2 + .030, 0], .032, .048, m, 2); cop(); b.lathe(0, -.132, 0, [[.044, 0], [.052, .004], [.052, .016], [.044, .020]], m); b.mat(M.IRON, IR2, 1.1); b.lump(0, -A2 - .004, 0, .048, .044, .048, m, L ? 4 : 6, 0, rng(.2)); b.pole([s * -.024, -A2 + .012, .026], [s * -.030, -A2 - .018, .054], .017, .014, 5, 2); }); };
  arm(-1, UL, FL); arm(1, UR, FR);
  const leg = (t, h) => { P(t, () => { cop(); ball(b, .054, m); b.mat(M.IRON, IR); b.pole([0, -.02, 0], [0, -L1 + .01, 0], .042, .040, m, 0); });
    P(h, () => { cop(); ball(b, .042, m); b.mat(M.IRON, IR); b.pole([0, -.01, 0], [0, -L2 + .03, 0], .038, .044, m, 0); b.push(0, -L2, .024); b.mat(M.IRON, IR, .9); b.lathe(0, -.043, 0, [[.062, 0], [.073, .012], [.068, .044], [.042, .064], [0, .066]], m, 1, 1.38); cop(); b.lathe(0, -.044, 0, [[0, -.001], [.070, 0], [.077, .006], [.077, .014], [.070, .018]], m, 1, 1.38); b.pop(); }); };
  leg(TL_, SL); leg(TR, SR);
  P(TOP, () => { cop(); b.lathe(0, 0, 0, [[.030, 0], [.020, .010], [.014, .022], [.026, .034], [.028, .046], [.016, .058], [0, .061]], m); });
  P(TAIL, () => { paint(b, TEAL); b.lathe(0, -.034, .15, [[.120, 0], [.150, .006], [.156, .026], [.132, .046], [.110, .044]], n); b.lump(0, -.010, -.004, .030, .024, .020, 6, 4, 0, rng(.3)); for (const s of [-1, 1]) b.sheet((u, v) => [s * (.012 + v * .055) + (u - .5) * .050 * (1 - v * .2), -.008 - v * .125, -.010 - .022 * sin(v * PI)], 2, L ? 2 : 4, .04, .12); });
}
// ---- 工具 ------------------------------------------------------------------------------------------------------------------------------------------------
function tools(b, P, L) {
  const m = L ? 5 : 8; P(HOE, () => { b.mat(M.WOOD, HONEY).aux(0); b.pole([0, -.24, 0], [0, .52, 0], .0125, .0135, m, 3); b.mat(M.IRON, [1.2, 1.22, 1.26]); b.pole([0, .475, 0], [0, .545, 0], .022, .022, m, 3); b.beam([0, .51, .010], [0, .500, .070], .030, .020, { w1: .050, h1: .014 }); b.beam([0, .500, .068], [0, .470, .180], .100, .012, { w1: .145, h1: .005 }); paint(b, RUST); b.lathe(0, .30, 0, [[.0145, 0], [.018, .008], [.0145, .040]], m); });
  P(CAN, () => { b.mat(M.WOOD, PALE, .96).aux(0); const n = L ? 8 : 14, y = -.215; b.lathe(0, y, .02, [[0, 0], [.066, .001], [.074, .02], [.082, .13], [.076, .13], [.068, .11], [0, .108]], n, j => j > 4 ? .5 : 1); b.mat(M.BRONZE, [1, .82, .58]); for (const [q, r] of [[.022, .0755], [.100, .081]]) b.lathe(0, y + q, .02, [[r - .003, 0], [r + .005, .003], [r + .005, .012], [r - .003, .015]], n); b.mat(M.BAMBOO, [.90, .96, .60]); line(b, [[0, y + .045, .092], [0, y + .100, .170], [0, y + .165, .245]], .014, m, .011); b.mat(M.BRONZE, [1, .82, .58]); b.push(0, y + .165, .245, 0, .75); b.lathe(0, 0, 0, [[.012, 0], [.032, .022], [.030, .026], [0, .027]], n); b.pop(); b.mat(M.WOOD, HONEY); line(b, [[0, y + .125, -.062], [0, y + .200, -.040], [0, y + .215, 0], [0, y + .205, .050], [0, y + .125, .098]], .0095, m); b.mat(M.CERAMIC, [.42, .66, .72]).aux(0); disc(b, 0, y + .116, .02, .070, n); });
  P(FILL, () => { const r = rng(.61), c = [[.86, .66, .26], [.52, .68, .28], [.80, .52, .24], [.92, .80, .46]]; for (let i = 0; i < (L ? 6 : 13); i++) { const a = i * 2.4, q = Math.sqrt(i / 13) * .092; paint(b, c[i % 4], .9 + r() * .2); b.lump(cos(a) * q, .012 + (1 - q * 9) * .028 + r() * .014, -.012 + sin(a) * q, .036, .030, .034, L ? 5 : 7, 4, .14, r); } for (let i = 0; i < (L ? 4 : 9); i++) leaf(b, [cos(i * 1.7) * .07, .03, -.012 + sin(i * 1.7) * .07], i * 1.7, .75, .085, .036, [.42, .60, .24], 0); });
}
IN.kind('pt_puppet', { size: [.5, .5], h: 1.1, layer: 'rug', walk: 1, contact: 0, nobatch: 1, noFade: 1, lod: 1, far: 1, key: o => (o.who & 3) + (o.fig ? 'f' : ''), build(b, o, lod) {
  const k = o.who & 1, pv = pivots(k), R = [], P = (i, fn) => { if (o.fig && (i === HOE || i === CAN || i === FILL)) return; const p = pv[i], a = b.nv; b.push(p[0], p[1], p[2]); fn(); b.pop(); R.push([i, a, b.nv, p]); }; const V = o.who > 1 && PU.VARIANT, mk = () => { (k ? iron : wood)(b, P, lod); tools(b, P, lod); }; if (V) V(b, k, mk, P, lod, { BODY, HEAD, FL, FR, TOP }); else mk(); PARTS.set(((o.who & 3) + (o.fig ? 'f' : '')) + '|' + lod, R);
} });

// ---- 關節轉到位 -----------------------------------------------------------------------------------------------------------------------------------------------
const od = [0, 0, 0], unoct = (a, k) => { let x = a[k] / 127, z = a[k + 1] / 127; const y = 1 - abs(x) - abs(z); if (y < 0) { const t = x; x = (1 - abs(z)) * (t >= 0 ? 1 : -1); z = (1 - abs(t)) * (z >= 0 ? 1 : -1); } const l = hyp(x, y, z) || 1; od[0] = x / l; od[1] = y / l; od[2] = z / l; };
let ex = 0, ez = 0; const oct = (x, y, z) => { const s = 127 / (abs(x) + abs(y) + abs(z) || 1); let p = x * s, q = z * s; if (y < 0) { const t = p; p = (127 - abs(q)) * (t >= 0 ? 1 : -1); q = (127 - abs(t)) * (q >= 0 ? 1 : -1); } ex = Math.round(p); ez = Math.round(q); };
function rigOf(m, key) {      // 頂點依部位分段，座標改記成離樞紐多遠；法線與切線一樣的只算一次
  if (m.rig) return m.rig; const R = PARTS.get(key); if (!R || !m.cv) return null; const u8 = m.cv, f = new Float32Array(u8.buffer, u8.byteOffset, m.nv * 7), i8 = new Int8Array(u8.buffer, u8.byteOffset, u8.length), pos = new Float32Array(m.nv * 3), ni = new Uint16Array(m.nv), T = [], S = [];
  for (const [id, a, e, p] of R) { const M_ = new Map(), t0 = T.length; for (let i = a; i < e; i++) { const o = i * STR, k = u8[o + 12] | u8[o + 13] << 8 | u8[o + 14] << 16 | u8[o + 15] << 24; let j = M_.get(k); if (j === undefined) { M_.set(k, j = T.length); unoct(i8, o + 12); const q = [od[0], od[1], od[2]]; unoct(i8, o + 14); T.push(q.concat(od)); } ni[i] = j; pos[i * 3] = f[i * 7] - p[0]; pos[i * 3 + 1] = f[i * 7 + 1] - p[1]; pos[i * 3 + 2] = f[i * 7 + 2] - p[2]; } S.push({ id, a, e, t0, t1: T.length }); }
  m.cv = null; m.r = .85; m.top = 1.25; return m.rig = { u8, f, i8, i16: new Int16Array(u8.buffer, u8.byteOffset, u8.length / 2), pos, ni, T: new Float32Array(T.flat()), S, out: new Int16Array(T.length * 2) };
}
const W2 = new Uint8Array(4), W2i = new Int8Array(W2.buffer), W2s = new Int16Array(W2.buffer);
function skin(m, X) {      // X：每個部位一個 3×4
  const g = m.rig, { f, i16, pos, ni, T, S, out } = g; for (const s of S) { const q = X[s.id], a = q[0], b = q[1], c = q[2], d = q[3], e = q[4], h = q[5], i = q[6], j = q[7], k = q[8], x = q[9], y = q[10], z = q[11];
    for (let n = s.t0; n < s.t1; n++) { const o = n * 6; let u = T[o], v = T[o + 1], w = T[o + 2]; oct(a * u + b * v + c * w, d * u + e * v + h * w, i * u + j * v + k * w); W2i[0] = ex; W2i[1] = ez; u = T[o + 3]; v = T[o + 4]; w = T[o + 5]; oct(a * u + b * v + c * w, d * u + e * v + h * w, i * u + j * v + k * w); W2i[2] = ex; W2i[3] = ez; out[n * 2] = W2s[0]; out[n * 2 + 1] = W2s[1]; }
    for (let n = s.a, p = s.a * 3, o = s.a * 7, r = s.a * 14 + 6; n < s.e; n++, p += 3, o += 7, r += 14) { const u = pos[p], v = pos[p + 1], w = pos[p + 2]; f[o] = a * u + b * v + c * w + x; f[o + 1] = d * u + e * v + h * w + y; f[o + 2] = i * u + j * v + k * w + z; const l = ni[n] * 2; i16[r] = out[l]; i16[r + 1] = out[l + 1]; } }
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, g.u8, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, null);
}
// 旋轉：先側傾、再俯仰、再轉向
const rot = (o, yaw, p, r, s) => { const cy = cos(yaw), sy = sin(yaw), cp = cos(p), sp = sin(p), cr = cos(r), sr = sin(r); s = s == null ? 1 : s; o[0] = (cy * cr + sy * sp * sr) * s; o[1] = (-cy * sr + sy * sp * cr) * s; o[2] = sy * cp * s; o[3] = cp * sr * s; o[4] = cp * cr * s; o[5] = -sp * s; o[6] = (-sy * cr + cy * sp * sr) * s; o[7] = (sy * sr + cy * sp * cr) * s; o[8] = cy * cp * s; return o; };
const pt = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z + m[9], m[3] * x + m[4] * y + m[5] * z + m[10], m[6] * x + m[7] * y + m[8] * z + m[11]];
const mul = (o, a, b) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
const at = (m, p) => { m[9] = p[0]; m[10] = p[1]; m[11] = p[2]; return m; };
// 兩節反算：從 s 到 e，兩段長 a、b；h：彎的方向。寫進兩個矩陣（本地 −y 沿著骨頭）
function limb(mu, mf, s, e, a, b, h) {
  let dx = e[0] - s[0], dy = e[1] - s[1], dz = e[2] - s[2], d = hyp(dx, dy, dz) || 1e-4; const D = clamp(d, abs(a - b) + .004, a + b - .002); dx /= d; dy /= d; dz /= d; const c = clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1), sn = Math.sqrt(1 - c * c); let k = h[0] * dx + h[1] * dy + h[2] * dz, hx = h[0] - dx * k, hy = h[1] - dy * k, hz = h[2] - dz * k; const l = hyp(hx, hy, hz) || 1; hx /= l; hy /= l; hz /= l;
  const kx = s[0] + (dx * c + hx * sn) * a, ky = s[1] + (dy * c + hy * sn) * a, kz = s[2] + (dz * c + hz * sn) * a, fx = s[0] + dx * D, fy = s[1] + dy * D, fz = s[2] + dz * D, bs = (m, x, y, z, X, Y, Z, L) => { const ux = (x - X) / L, uy = (y - Y) / L, uz = (z - Z) / L; let q = hx * ux + hy * uy + hz * uz, zx = hx - ux * q, zy = hy - uy * q, zz = hz - uz * q; const n = hyp(zx, zy, zz) || 1; zx /= n; zy /= n; zz /= n; m[0] = uy * zz - uz * zy; m[3] = uz * zx - ux * zz; m[6] = ux * zy - uy * zx; m[1] = ux; m[4] = uy; m[7] = uz; m[2] = zx; m[5] = zy; m[8] = zz; m[9] = x; m[10] = y; m[11] = z; };
  bs(mu, s[0], s[1], s[2], kx, ky, kz, a); bs(mf, kx, ky, kz, fx, fy, fz, b);
}

// ---- 姿勢：一串數字 -------------------------------------------------------------------------------------------------------------------------------------------
const BX = 0, BY_ = 1, BZ = 2, BP = 3, BW = 4, BR = 5, HP = 6, HW = 7, HR = 8, LX = 9, LY = 10, LZ = 11, RX = 12, RY = 13, RZ = 14, FLX = 15, FLY_ = 16, FLZ = 17, FLP = 18, FRX = 19, FRY = 20, FRZ = 21, FRP = 22, TP = 23, TW = 24, TZ = 25, EY = 26, SW = 27, TA = 28, NP = 29;
const FY = .043;
const still = (q, k) => { const d = DIM[k], s = d.sh + .035; q.fill(0); q[LX] = -s; q[RX] = s; q[LY] = q[RY] = .315; q[LZ] = q[RZ] = .035; q[FLX] = -d.hip - .008; q[FRX] = d.hip + .008; q[FLY_] = q[FRY] = FY; q[EY] = 1; };
// 每個動作：(q 姿勢, t 進行了幾秒, a 這具傀儡) → 完了回 true。tool：這個動作手上拿什麼
const ACT = {
  idle: { fn(q, t, a) { const s = sin(t * 1.7 + a.k * 2), i = a.k; q[BY_] = -.004 + s * .005; q[BR] = sin(t * .8) * .02; q[HW] = sin(t * .53 + i) * .30; q[HP] = .04 + sin(t * .9) * .04; q[LY] += s * .006; q[RY] += s * .006; q[HR] = sin(t * .37 + 2) * .08; } },
  look: { fn(q, t, a) { ACT.idle.fn(q, t, a); const l = bump(t, .3, 2.0), r = bump(t, 2.2, 4.0); q[HW] = l * .85 - r * .85; q[HP] = -.10 * (l + r); q[BW] = l * .22 - r * .22; q[RX] -= r * .06; q[RY] += r * .30; q[RZ] += r * .13; if (r) { q[RX] = lerp(q[RX], .115, r); q[RY] = lerp(q[RY], .815, r); q[RZ] = lerp(q[RZ], .195, r); } return t > 4.2; } },      // 手搭涼棚
  wave: { fn(q, t, a) { ACT.idle.fn(q, t, a); const e = seg(t, 0, .3) * (1 - seg(t, 1.9, 2.3)); q[RX] = lerp(q[RX], a.sh + .12 + sin(t * 11) * .055, e); q[RY] = lerp(q[RY], .885, e); q[RZ] = lerp(q[RZ], .06, e); q[HR] = -.16 * e; q[HW] = 0; q[HP] = -.10 * e; q[BR] = -.05 * e; q[BY_] += abs(sin(t * 5.5)) * .018 * e; return t > 2.4; } },
  happy: { fn(q, t, a) { const h = abs(sin(t * 6.4)), e = 1 - seg(t, 1.7, 2.1); q[BY_] = h * .085 * e; q[FLY_] += h * .070 * e; q[FRY] += h * .070 * e; q[LX] = -a.sh - .10; q[RX] = a.sh + .10; q[LY] = q[RY] = lerp(.32, .80 + h * .05, e); q[HR] = sin(t * 6.4) * .16 * e; q[EY] = lerp(1, .22, e); q[SW] = sin(t * 13) * .5 * e; q[TA] = -.6 * h; return t > 2.1; } },
  pat: { fn(q, t, a) { ACT.idle.fn(q, t, a); const e = seg(t, 0, .25) * (1 - seg(t, 2.0, 2.4)); q[HW] = sin(t * 7) * .10 * e; q[HP] = .22 * e; q[EY] = lerp(1, .12, e); q[BR] = sin(t * 7) * .05 * e; q[LX] = lerp(q[LX], -.075, e); q[RX] = lerp(q[RX], .075, e); q[LY] = q[RY] = lerp(q[RY], .50, e); q[LZ] = q[RZ] = lerp(q[RZ], .235 + a.k * .04, e); q[SW] = sin(t * 16) * .4 * e; return t > 2.4; } },
  walk: { fn(q, t, a) { const v = a.v, w = a.k ? 5.6 : 7.4, p = a.ph = (a.ph || 0) + a.dt * w * clamp(v / a.sp, .5, 1.4), A = v / w * 1.55, sw = a.k ? .15 : .085, f = (i, x, s) => { const u = p + s; q[i] = x; q[i + 1] = FY + Math.max(0, sin(u)) * (a.k ? .050 : .072); q[i + 2] = -cos(u) * A; q[i + 3] = -Math.max(0, sin(u + .5)) * .35 + Math.max(0, cos(u + 2.6)) * .25; }; f(FLX, q[FLX], 0); f(FRX, q[FRX], PI);
    q[BY_] = -.012 + abs(cos(p)) * (a.k ? .014 : .024); q[BR] = -sin(p) * sw; q[BX] = -sin(p) * (a.k ? .030 : .012); q[BW] = cos(p) * .10; q[BP] = a.k ? .05 : .10; q[HR] = sin(p - .5) * sw * .8; q[HW] = -cos(p) * .07; q[SW] = sin(p * 2) * .22; q[TA] = -.35 + sin(p * 2) * .10; q[LZ] = cos(p) * .115; q[LY] = .335 + abs(cos(p)) * .02; q[LX] -= .015;
    if (a.tool === HOE) { q[RX] = a.sh - .040; q[RY] = .575 + abs(cos(p)) * .012; q[RZ] = .175; q[TP] = -1.08 + sin(p * 2) * .03; q[TW] = .10; } else if (a.tool === CAN) { q[RX] = a.sh + .075; q[RY] = .335; q[RZ] = .04 - cos(p) * .04; q[BR] -= .05; q[TP] = sin(p) * .10; q[LX] -= .07; q[LY] += .05; } else q[RZ] = -cos(p) * .115; } },
  // 翻土：舉高、頓一下、砸下去、往回拖
  till: { tool: HOE, hits: [.62, 1.72], len: 2.2, fn(q, t, a) { const u = (t % 1.1) / 1.1, up = u < .38 ? seg(u, 0, .38) : 1 - seg(u, .46, .56), pl = seg(u, .60, .90) * (1 - seg(u, .92, 1)), hit = u > .56 ? Math.exp(-(u - .56) * 14) : 0; q[TP] = lerp(1.98, -.30, up); q[RX] = .070; q[RY] = lerp(.430, .800, up) + pl * .02; q[RZ] = lerp(.330, .110, up) - pl * .105; q[TW] = -.05; q[BP] = lerp(.46, -.12, up) - pl * .10 + hit * .05; q[BY_] = lerp(-.050, .012, up) - hit * .012; q[BZ] = -pl * .035 - .02; q[HP] = lerp(-.12, .10, up); q[HR] = sin(u * TAU) * .05; q[FLZ] = .095; q[FRZ] = -.075; q[FLX] -= .012; q[FRX] += .012; q[SW] = hit * .5; q[TA] = -up * .5; q[EY] = 1 - hit * .7; return t >= 2.2; } },
  // 播種：左手按著袋口，右手一把一把往外撒，邊撒邊點頭
  sow: { hits: [.42, 1.12, 1.82], len: 2.2, fn(q, t, a) { const u = ((t + .02) % .70) / .70, g = 1 - seg(u, .10, .30) + seg(u, .80, 1), th = seg(u, .34, .62) * (1 - seg(u, .72, .95)); q[LX] = -a.sh - .010; q[LY] = .375; q[LZ] = .115; q[RX] = lerp(.135, a.sh + .10, th) - g * .185; q[RY] = lerp(.50, .53, th) - g * .085; q[RZ] = lerp(.21, .265, th) - g * .035; q[BW] = lerp(.18, -.26, th); q[BP] = .16; q[HP] = .20; q[HW] = lerp(.12, -.18, th); q[HR] = sin(t * 9) * .035; q[BR] = sin(t * 4.5) * .04; q[BY_] = -.016 + abs(sin(t * 4.5)) * .012; q[FLZ] = .03; q[FRZ] = -.03; q[SW] = sin(t * 9) * .2; return t >= 2.2; } },
  water: { tool: CAN, hits: [.45], len: 2.5, fn(q, t, a) { const e = seg(t, .05, .42) * (1 - seg(t, 2.05, 2.4)), s = sin(t * 2.6); q[RX] = lerp(a.sh + .07, .060 + s * .10, e); q[RY] = lerp(.34, .560, e); q[RZ] = lerp(.05, .265, e); q[LX] = lerp(q[LX], -.030 + s * .10, e); q[LY] = lerp(q[LY], .450, e); q[LZ] = lerp(q[LZ], .270, e); q[TP] = e * .62; q[TW] = e * -s * .32; q[BW] = -s * .24 * e; q[BP] = .14 * e; q[BR] = s * .06 * e; q[HP] = .16 * e; q[HR] = s * .12 * e; q[BY_] = -.012 * e; q[FLX] -= .015; q[FRX] += .015; q[TA] = s * .1; return t >= 2.45; } },
  // 收成：彎下去、兩手一攏、往背後一拋，兩回
  reap: { hits: [.62, 1.62], len: 2.3, fn(q, t, a) { const u = t % 1.0, dn = seg(u, .0, .34) * (1 - seg(u, .52, .74)), th = seg(u, .60, .80) * (1 - seg(u, .88, 1)), e = 1 - seg(t, 2.0, 2.3); const c = bump(u, .34, .60); q[BP] = (dn * .78 - th * .16) * e; q[BY_] = -dn * .085 * e + th * .02; q[BZ] = -dn * .05; q[HP] = -dn * .26 + th * .12; for (const [i, s] of [[LX, -1], [RX, 1]]) { q[i] = lerp(lerp(s * (a.sh + .03), s * (.135 - c * .075), dn), s * .115, th); q[i + 1] = lerp(lerp(.33, .150 + c * .05, dn), .960, th); q[i + 2] = lerp(lerp(.04, .345, dn), -.070, th); } q[FLZ] = .035; q[FRZ] = -.02; q[FLX] -= .02; q[FRX] += .02; q[SW] = th * .6; q[TA] = dn * .5; q[EY] = 1 - bump(u, .56, .70) * .9; return t >= 2.3; } },
  // 卸貨：轉過身去彎腰，背簍一傾，再擦擦額頭
  tip: { hits: [.75], len: 3.0, fn(q, t, a) { const e = seg(t, .1, .6) * (1 - seg(t, 1.25, 1.6)), w = seg(t, 1.7, 1.95) * (1 - seg(t, 2.6, 2.9)), j = e * sin(t * 24) * .03; q[BP] = .95 * e; q[BY_] = -.060 * e + j * .3; q[BR] = j; q[LX] = lerp(q[LX], -.10, e); q[RX] = lerp(q[RX], .10, e); q[LY] = lerp(q[LY], .235, e); q[RY] = lerp(q[RY], .235, e); q[LZ] = lerp(q[LZ], .23, e); q[RZ] = lerp(q[RZ], .23, e); q[HP] = -.40 * e - .10 * w; q[RX] = lerp(q[RX], .06 + sin(t * 9) * .075 * w, w); q[RY] = lerp(q[RY], .865, w); q[RZ] = lerp(q[RZ], .185, w); q[EY] = 1 - w * .8; return t >= 3.0; } },
  sit: { fn(q, t, a) { const s = sin(t * 1.5 + a.k); q[BY_] = -.005 + s * .004; q[BP] = -.06; q[FLZ] = q[FRZ] = .235; q[FLY_] = .225 + sin(t * 2.3) * .018; q[FRY] = .225 - sin(t * 2.3) * .018; q[FLP] = q[FRP] = -.25; q[LX] = -.12; q[RX] = .12; q[LY] = q[RY] = .435; q[LZ] = q[RZ] = .175 + a.k * .05; q[HW] = sin(t * .45 + a.k * 2) * .35; q[HP] = .05 + s * .03; q[HR] = sin(t * .31) * .10; } },
  sleep: { fn(q, t, a) { ACT.sit.fn(q, t, a); const s = sin(t * 1.05 + a.k), n = Math.pow(Math.max(0, sin(t * .33 + a.k * 2)), 14); q[BY_] = -.014 + s * .007; q[BP] = .10 + s * .012; q[HW] = 0; q[HP] = .44 + s * .035 - n * .22; q[HR] = (a.k ? -.14 : .16) + s * .01; q[EY] = .10; q[FLY_] = q[FRY] = .220; } }
};
PU.ACTS = Object.keys(ACT);

// ---- 一具傀儡 ----------------------------------------------------------------------------------------------------------------------------------------------------
const X = []; for (let i = 0; i < NB; i++) X.push(new Float32Array(12)); const T0 = new Float32Array(12), T1 = new Float32Array(12), few = () => qName === 'low' ? .45 : 1;
const mote = (x, y, z, vx, vy, vz, c, s, a, l, k, g) => { if (parts.length > 1300) return; spawnPart(x, y, z, vx, vy, vz, c, s, a, l, k || 5); const p = parts[parts.length - 1]; if (p) p.g = g || 0; }; PU.mote = mote; PU.few = few;
PU.body = function (who) {
  const k = who & 1, o = IN.add('pt_puppet', 1, 1, 0, { free: true, fixed: true, who }, true); if (!o) return null;
  const a = { who, k, o, sh: DIM[k].sh, act: 'idle', t: 0, tool: 0, fill: 0, fillTo: 0, v: 0, sp: k ? .86 : 1.05, dt: 0, ph: 0, yaw: 0, x: 0, y: 0, z: 0, busy: false, opt: {}, hit: 0, bl: rnd() * 3, tk: 0, q: new Float32Array(NP), p: new Float32Array(NP), w: 1, sm: new Float32Array(NP), B: {}, puff: 1 }; still(a.q, k); a.p.set(a.q); a.sm.set(a.q);
  a.set = (n, opt) => { if (!ACT[n]) return a; if (n === a.act && n === 'walk') return a; a.p.set(a.sm); a.w = 0; a.act = n; a.t = 0; a.hit = 0; a.opt = opt || {}; const t = ACT[n].tool; if (t !== undefined) a.tool = t; else if (n !== 'walk') a.tool = opt && opt.tool || 0; else if (opt && opt.tool != null) a.tool = opt.tool; a.busy = !!ACT[n].len || n === 'wave' || n === 'happy' || n === 'pat' || n === 'look'; return a; };
  a.dispose = () => { if (!o.gone) IN.remove(o); };
  a.at = (id, x, y, z) => { const m = a.B[id]; if (!m) return [a.x, a.y + .5, a.z]; const q = pt(m, x || 0, y || 0, z || 0), c = cos(a.yaw), s = sin(a.yaw); return [a.x + q[0] * c + q[2] * s, a.y + q[1], a.z - q[0] * s + q[2] * c]; };      // 房間座標
  a.back = () => a.at(FILL, 0, .04, -.01);
  a.tick = dt => tick(a, dt); a.pose = () => pose(a, true); return a;
};
const rnd = Math.random;
function tick(a, dt) {
  const A = ACT[a.act], o = a.o; a.dt = dt; a.t += dt; still(a.q, a.k); let end = false; try { end = A.fn(a.q, a.t, a); } catch (e) { XX.logErr('puppet:act', e); end = true; } const hs = A.hits; if (hs && a.hit < hs.length && a.t >= hs[a.hit]) { const i = a.hit++; if (a.opt.on) a.opt.on('hit', i); }
  if ((a.bl -= dt) < 0) a.bl = 2.2 + rnd() * 3.4; if (a.bl < .13) a.q[EY] *= .12;      // 眨眼
  a.gz = (a.gz || 0) + clamp((a.gaze || 0) - (a.gz || 0), -dt * 2.4, dt * 2.4); a.q[HW] = clamp(a.q[HW] * (1 - abs(a.gz)) + a.gz, -1.1, 1.1);
  a.w = Math.min(1, a.w + dt / .22); const e = sst(a.w), s = a.sm; for (let i = 0; i < NP; i++) s[i] = lerp(a.p[i], a.q[i], e);
  a.fill += clamp(a.fillTo - a.fill, -dt * 1.6, dt * 1.6); o.x = a.x; o.y = a.y; o.z = a.z; o.spin = a.yaw; const h = IN.houseAt(a.x, a.z); if (h !== o.house) o.house = h;
  if (o.hide) return end; a.tk += dt; if (qName !== 'low' || a.tk > .030) { a.tk = 0; pose(a); }
  // 阿鉚的煙囪一口一口吐氣；水桶滴水
  if (a.k && (a.puff -= dt) < 0) { const slp = a.act === 'sleep', c = a.at(BODY, -.172, .435, -.156), O = IN.O; a.puff = slp ? 1.6 : a.act === 'idle' || a.act === 'sit' ? .9 : .34; if (few() === 1 || rnd() < .5) mote(O[0] + c[0], O[1] + c[1], O[2] + c[2], (rnd() - .5) * .05, .16 + rnd() * .10, (rnd() - .5) * .05, [.86, .84, .80], .034 + rnd() * .018, .20, 1.0 + rnd() * .5, 3); }
  if (end && a.busy) { a.busy = false; const f = a.opt.on; if (f) f('end'); } return end;
}
const HB = [0, 0, -1], KB = [0, .1, 1];
function pose(a, force) {
  const m = a.o.m; if (!m) return; const rig = rigOf(m, (a.who & 3) + '|' + a.o.mL); if (!rig) return; const q = a.sm, d = DIM[a.k], B = X[BODY]; if (!force && a.o.hide) return;
  at(rot(B, q[BW], q[BP], q[BR]), [q[BX], HIPY + q[BY_], q[BZ]]); rot(T0, q[HW], q[HP], q[HR]); mul(X[HEAD], B, T0); at(X[HEAD], pt(B, 0, d.hd, 0)); const Hd = X[HEAD];
  { const E = X[EYES]; E.set(Hd); const s = clamp(q[EY], .06, 1.1); E[1] *= s; E[4] *= s; E[7] *= s; at(E, pt(Hd, 0, d.ey, 0)); } rot(T0, 0, 0, q[SW] * .6); mul(X[TOP], Hd, T0); at(X[TOP], pt(Hd, 0, a.k ? .245 : .275, 0)); rot(T0, 0, -q[TA] * .5, 0); const tb = a.k ? B : Hd; mul(X[TAIL], tb, T0); at(X[TAIL], a.k ? pt(B, 0, d.hd, -.15) : pt(Hd, 0, .150, -.15));
  // 工具在右手；鋤頭的左手握在柄上
  rot(T1, q[TW], q[TP], q[TZ]); const hr = [q[RX], q[RY], q[RZ]], hl = [q[LX], q[LY], q[LZ]]; at(T1, hr); if (a.act === 'till') { const g = pt(T1, 0, .17, 0), e = sst(a.w); for (let i = 0; i < 3; i++) hl[i] = lerp(hl[i], g[i], e); } a.ts = lerp(a.ts || 0, 1, .3); for (const id of [HOE, CAN]) { const t = X[id]; if (a.tool === id) t.set(T1); else t.fill(0); if (a.tool !== id) at(t, hr); }
  { const w = [B[0] * .4, -.55, -.75]; w[0] = -.55; limb(X[UL], X[FL], pt(B, -d.sh, d.sy, 0), hl, A1, A2, w); w[0] = .55; limb(X[UR], X[FR], pt(B, d.sh, d.sy, 0), hr, A1, A2, w); }
  const ft = (t, s, x, i) => { const h = pt(B, x, 0, 0), y = Math.max(q[i + 1], FY * .6); limb(X[t], X[s], h, [q[i], y, q[i + 2]], L1, L2, KB); if (true) { rot(T0, q[BW] * .3 + (x < 0 ? -.12 : .12), q[i + 3], 0); const f = X[s], px = f[9], py = f[10], pz = f[11], ex_ = px - f[1] * L2, ey = py - f[4] * L2, ez_ = pz - f[7] * L2; f[0] = T0[0]; f[3] = T0[3]; f[6] = T0[6]; f[2] = T0[2]; f[5] = T0[5]; f[8] = T0[8]; void ex_; void ey; void ez_; } };      // 腳掌保持放平：小腿的橫向、前向換成腳的
  ft(TL_, SL, -d.hip, FLX); ft(TR, SR, d.hip, FRX);
  { const f = X[FILL], s = clamp(a.fill, 0, 1); f.set(B); if (s < .02) f.fill(0); else { const v = .55 + .45 * s; for (let i = 0; i < 9; i++) f[i] *= v; } at(f, pt(B, 0, .30 - (1 - clamp(a.fill, 0, 1)) * .10, -.255)); }
  for (const id of [BODY, HEAD, HOE, CAN, FILL, FR]) { if (!a.B[id]) a.B[id] = new Float32Array(12); a.B[id].set(X[id]); } skin(m, X); void HB; void hyp;
}
Object.assign(PU, { HOE, CAN, SPOUT: [0, -.045, .27], HOE_TIP: [0, .47, .18] });

// ---- 傀儡台：後面一堵工具牆、當中一副銅齒輪與器靈石，兩邊各一個座墩 ------------------------------------------------------------------------------------------------------
{ const S = [, [[-.92, .20], [.92, .20]], [[-1.12, .22], [1.12, .22], [-.40, .26], [.40, .26]]], O = [, [[-.92, 1.12], [.92, 1.12]], [[-1.12, 1.12], [1.12, 1.12], [-.40, 1.12], [.40, 1.12]]], l = () => PU.lv() > 1 ? 2 : 1; Object.defineProperty(PU, 'SEAT', { get: () => S[l()] }); Object.defineProperty(PU, 'OUT', { get: () => O[l()] }); } PU.SEATY = .02;      // 二級四個座墩（樣子在 99-ru-style-8-top.js）
const gear = PU.gear = (b, x, y, z, r, n, w, c, L) => { b.push(x, y, z, 0, PI / 2); b.mat(M.BRONZE, c).aux(0); b.lathe(0, -w / 2, 0, [[r * .42, 0], [r * .86, 0], [r * .86, w], [r * .42, w], [r * .42, 0]], L ? 12 : 26); for (let i = 0; i < n; i++) { const a = i / n * TAU; b.push(cos(a) * r * .92, -w / 2, sin(a) * r * .92, -a); b.box(0, 0, 0, r * .20, w, TAU * r / n * .46, { ch: L ? 0 : .003, skip: 0 }); b.pop(); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.beam([cos(a) * r * .10, 0, sin(a) * r * .10], [cos(a) * r * .50, 0, sin(a) * r * .50], r * .12, w * .7); } b.lathe(0, -w * .8, 0, [[0, 0], [r * .16, 0], [r * .18, w * .3], [r * .18, w * 1.3], [r * .12, w * 1.6], [0, w * 1.6]], L ? 7 : 12); b.pop(); };
IN.kind('fc_puppet', { looks: 2, size: [3, 1.5], h: 1.75, contact: .4, lod: 1, on: 'outdoor', onWhy: '要擺在院子裡', lamp: { y: 1.12, z: .10, r: 5, k: .62 }, key: o => String(o.lv | 0 || 1), build(b, o, L) {
  const r = rng(.47), n = L ? 10 : 20, W = 2.86, st = [.92, .94, .92];
  // 石基、台板、前面一級踏步
  b.mat(M.STONE, st).aux(0); b.box(0, -.04, -.03, W, .15, 1.34, { ch: .025, a0: .65 }); for (const s of [-1, 1]) for (const q of [-1, 1]) { b.mat(M.STONE, st, .92 + r() * .14); b.box(s * (W / 2 - .09), -.04, -.03 + q * .59, .24, .20, .22, { ch: .03, a0: .65 }); }
  b.mat(M.PLANK, C.mid); for (let i = 0; i < 7; i++) { b.seed(i * 33 + 20); b.box(0, .11, -.60 + i * .19, W - .10, .055, .182, { ch: .008, a0: .9 }); } b.mat(M.WOOD, C.dark); b.box(0, .10, .655, W - .04, .075, .05, { ch: .012, skip: 0 });
  // 座墩：石鼓、玉環、蒲墊
  for (const s of [-1, 1]) { const x = s * .92, z = .16; b.mat(M.STONE, [1.02, 1.03, .98]); b.lathe(x, .16, z, [[.225, 0], [.262, .025], [.272, .07], [.262, .115], [.232, .135], [0, .135]], n, j => j ? 1 : .6); b.mat(M.GLOW, s < 0 ? JADE : [1, .66, .28], .72).aux(0).circ(7); b.lathe(x, .222, z, [[.268, 0], [.280, .006], [.280, .014], [.268, .020]], n); b.circ(0); b.mat(M.STRAW, [1, .90, .66]); b.lathe(x, .292, z, [[.205, 0], [.226, .012], [.216, .030], [.12, .038], [0, .034]], n); if (!L) { b.mat(M.BRONZE, [1.05, .86, .58]); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; b.push(x + cos(a) * .262, .185, z + sin(a) * .262, PI / 2 - a, PI / 2); b.lathe(0, 0, 0, [[.010, 0], [.006, .007], [0, .008]], 6); b.pop(); } } }
  // 後牆：四柱、壁板、一溜小瓦簷
  const zb = -.60; b.mat(M.WOOD, C.dark); for (const x of [-1.36, -.46, .46, 1.36]) b.box(x, .10, zb, .085, 1.36, .085, { ch: .014, a0: .7 }); b.mat(M.PLANK, C.mid); for (const [x, w] of [[-.91, .82], [0, .84], [.91, .82]]) { b.box(x, .20, zb - .008, w, 1.10, .030, { skip: 0, a0: .75 }); } b.mat(M.WOOD, C.dark); b.box(0, 1.30, zb, W, .075, .075, { ch: .012, skip: 0 }); b.box(0, .74, zb + .020, W - .1, .040, .040, { ch: .008, skip: 0 });
  b.mat(M.ROOF, [.72, .84, .86]); { const S = (u, v, dy) => [lerp(-W / 2 - .10, W / 2 + .10, u), 1.46 + dy - v * .13 - .03 * v * v, zb - .20 + v * .52]; b.sheet((u, v) => S(u, 1 - v, 0), L ? 2 : 6, L ? 1 : 3, 13, .52); b.mat(M.WOOD, C.dark); b.box(0, 1.29, zb + .295, W + .16, .030, .030, { skip: 0 }); if (!L) for (let i = 0; i < 12; i++) b.beam([lerp(-1.40, 1.40, i / 11), 1.425, zb - .16], [lerp(-1.40, 1.40, i / 11), 1.305, zb + .30], .030, .030); b.mat(M.CERAMIC, [.24, .30, .32]).aux(0); b.box(0, 1.445, zb - .20, W + .22, .065, .075, { ch: .014, skip: 0 }); for (const s of [-1, 1]) line(b, arc(5, t => [s * (W / 2 + .11), 1.50 + t * .05 + t * t * .04, zb - .20 + (t - .2) * .05]), .026, 5, .014); }
  // 正中：銅齒輪，大的帶小的；上頭銅爪捧著一顆器靈石
  b.mat(M.STONE, [1.0, 1.02, 1.0]); b.box(0, .16, -.20, .66, .10, .46, { ch: .02 }); b.mat(M.WOOD, C.dark); for (const s of [-1, 1]) { b.box(s * .235, .26, -.20, .060, .74, .10, { ch: .012 }); b.beam([s * .30, .26, -.20], [s * .235, .55, -.20], .05, .05); } b.box(0, .97, -.20, .60, .060, .13, { ch: .012, skip: 0 });
  gear(b, -.045, .625, -.165, .215, L ? 9 : 14, .040, [1.12, .88, .54], L); gear(b, .165, .42, -.150, .105, L ? 6 : 9, .036, COP, L); gear(b, .150, .82, -.150, .080, L ? 6 : 8, .034, [.80, .86, .90], L);
  b.mat(M.BRONZE, [1.05, .86, .58]); b.lathe(0, 1.03, -.20, [[.075, 0], [.085, .014], [.045, .030], [.040, .060]], n); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; line(b, arc(4, t => [cos(a) * (.042 + .055 * sin(t * 2.4)), 1.08 + t * .14, -.20 + sin(a) * (.042 + .055 * sin(t * 2.4))]), .010, 5, .006); } b.mat(M.GLOW, [.52, 1, .84], .98).aux(0).circ(7); b.lathe(0, 1.10, -.20, [[0, 0], [.052, .055], [.058, .10], [.034, .16], [0, .205]], 6); b.circ(0);
  // 牆上：圖樣、備用的手、鋸子與槌
  for (const [x, k] of [[-.92, 0], [.92, 1]]) { b.mat(M.PAPER, [.95, .90, .76]); b.push(x, .80, zb + .012, 0, 0, k ? -.03 : .02); b.box(0, 0, 0, .46, .46, .004, { skip: 16 }); b.mat(M.WOOD, C.dark); for (const y of [-.012, .462]) b.pole([-.25, y, .008], [.25, y, .008], .011, .011, 6, 3); const Z = .009, K = L ? .006 : .0042, ink = () => b.mat(M.LACQ, [.22, .17, .14]), circ = (cx, cy, R, m) => line(b, arc(m || (L ? 7 : 14), t => [cx + cos(t * TAU) * R, cy + sin(t * TAU) * R, Z]), K, 3); ink(); circ(0, .33, .062); circ(0, .185, k ? .092 : .078); for (const s of [-1, 1]) { circ(s * .022, .335, .006, 5); line(b, [[s * .085, .235, Z], [s * .135, .165, Z], [s * .125, .095, Z]], K, 3); line(b, [[s * .035, .105, Z], [s * .042, .035, Z], [s * .070, .030, Z]], K, 3); } if (!L) { b.mat(M.LACQ, [.62, .16, .10]); line(b, [[-.20, .185, Z], [-.10, .185, Z]], .002, 3); line(b, [[.09, .33, Z], [.20, .33, Z]], .002, 3); b.box(.175, .035, Z, .040, .040, .002, { skip: 16 }); } b.pop(); }
  b.mat(M.WOOD, PALE); for (const s of [-1, 1]) { const x = s * .92 - .14; b.pole([x, .68, zb + .06], [x, .53, zb + .06], .024, .022, 7, 3); b.mat(M.WOOD, C.dark); b.push(x, .53, zb + .06); ball(b, .026, 7); b.pop(); b.mat(M.WOOD, PALE); b.pole([x, .52, zb + .06], [x + .04, .40, zb + .07], .020, .026, 7, 3); b.push(x + .046, .385, zb + .072); ball(b, .032, 7); b.pop(); }
  if (!L) { b.mat(M.IRON, [1.2, 1.2, 1.25]); b.push(-.78, .46, zb + .035); b.box(0, 0, 0, .040, .22, .004, { skip: 0 }); b.mat(M.WOOD, HONEY); b.box(0, .22, 0, .052, .05, .020, { ch: .006, skip: 0 }); b.pop(); b.mat(M.WOOD, HONEY); b.pole([1.08, .44, zb + .05], [1.08, .66, zb + .05], .011, .011, 6, 3); b.mat(M.IRON, [1, 1, 1.05]); b.box(1.08, .655, zb + .05, .090, .040, .040, { ch: .006, skip: 0 }); }
  // 左邊：一筒備用的木件；右邊：油罐、工具箱；架上一顆還沒裝好的頭，也在笑
  b.push(-1.26, .165, -.26); b.mat(M.PLANK, C.dark); b.lathe(0, 0, 0, [[.10, 0], [.118, .10], [.124, .25], [.112, .25], [.10, .06], [0, .05]], n); b.mat(M.BRONZE, [1, .82, .58]); for (const y of [.05, .19]) b.lathe(0, y, 0, [[.114, 0], [.124, .004], [.126, .018], [.114, .022]], n); for (let i = 0; i < 5; i++) { const a = i * 1.26 + .3, q = [cos(a) * .05, .10, sin(a) * .05], e = [cos(a) * .115, .40 + r() * .12, sin(a) * .115]; b.mat(M.WOOD, i & 1 ? HONEY : PALE); b.pole(q, e, .018, .021, 6, 2); b.mat(M.WOOD, C.dark); b.push(e[0], e[1], e[2]); ball(b, .026, 6); b.pop(); } b.pop();
  b.push(1.26, .165, -.22); b.mat(M.CERAMIC, [.42, .30, .20]).aux(0); b.lathe(0, 0, -.12, [[.06, 0], [.090, .04], [.095, .11], [.060, .17], [.045, .19], [.055, .205], [0, .20]], n); b.mat(M.WOOD, C.mid); b.box(-.02, 0, .14, .24, .13, .16, { ch: .010 }); b.mat(M.WOOD, C.dark); line(b, [[-.12, .13, .14], [-.12, .20, .14], [.08, .20, .14], [.08, .13, .14]], .011, 5); b.mat(M.IRON, [1.1, 1.1, 1.15]); b.pole([-.10, .14, .10], [.06, .145, .19], .008, .008, 5, 3); b.pop();
  b.mat(M.WOOD, C.dark); b.box(0, .60 - .0, zb + .09, 0.001, .001, .001); b.mat(M.WOOD, PALE, 1.02); b.push(-.22, 1.03, -.21, .35, 0, .10); b.lathe(0, 0, 0, [[0, 0], [.045, .003], [.068, .040], [.062, .085], [.030, .108], [0, .110]], L ? 8 : 14); b.mat(M.LACQ, [.16, .13, .12]); for (const s of [-1, 1]) { b.push(s * .024, .058, .063); ball(b, .0085, 6); b.pop(); } line(b, arc(4, t => [(t - .5) * .034, .036 - .006 * sin(t * PI), .0655]), .0024, 3); b.pop();
} });
H.use('puppet_home', { label: '看看傀儡', r: 1.75, prio: 1.2, fn: () => H.panel.open('puppet') });
})();
