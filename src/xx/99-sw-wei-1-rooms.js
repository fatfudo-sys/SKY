// 99-sw-wei-1-rooms.js — 第四章前四回的場所：庶務院、外門寢舍兩棟屋子（外殼借 XX.home.sect.yard），四間室內（外門寢舍、庶務堂、藏經外樓、塔頂密室），
//   山上擺著的幾樣東西（西門抄本、丹房火簿、地火口、暗渠、貓）。查案的規則在 99-sw-wei-2-clue.js；這裡只管「東西長什麼樣、放在哪裡」。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, Kt = IN && IN.kit, G = XX && XX.saga, BK = XX && XX.qzKit, SK = XX.home && XX.home.sect; if (!Kt || !G || !G.kind || !BK || !SK || !SK.yard) return;
const { C, M, parts: Q } = Kt, CER = Q.CER, PI = Math.PI, P = S.player, text = Kt.text, rng = Q.rng, hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t;
const PAPER = [.88, .83, .70], NEW = [.93, .90, .81], INK = [.13, .11, .10], RED = [.62, .16, .12], D = (id, o) => IN.kind('wei_' + id, o);
const cloth = (b, c, k) => b.mat(M.CLOTH, c, k).aux(1), quad = (b, x0, y0, x1, y1, z) => b.face([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
const flat = (b, x0, z0, x1, z1, y) => b.face([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]), WALL = -.15;
const dot = (b, x, y, z, r) => { const L = []; for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; L.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); } for (let i = 1; i < 6; i++) b.face(L[0], L[i], L[i + 1], L[i + 1]); };
const ring = (b, x, y, z, R, t, m) => { let p = null; for (let i = 0; i <= 9; i++) { const a = i / 9 * PI * 2, q = m ? [x + Math.sin(a) * R, y, z + Math.cos(a) * R] : [x + Math.sin(a) * R, y + Math.cos(a) * R, z]; if (p) b.pole(p, q, t, t, 5); p = q; } };
// 攤平在桌上寫字：把直立的一頁放倒
const lay = (b, y, a, fn) => { b.push(0, y, 0, a || 0, -PI / 2); fn(); b.pop(); };

// =====================================================================================================
// 1. 物件
// =====================================================================================================
// 通鋪的一張床：被子疊得四四方方，枕頭底下壓著靈石袋
D('bed', { size: [1, 2], h: .8, contact: .3, key: o => '' + (o.v || 0), build(b, o, lod) {
  const v = o.v || 0, q = v ? [.36, .44, .52] : [.50, .56, .60]; b.mat(M.WOOD, C.dark); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * .43, 0, z * .92, .08, z < 0 ? .78 : .46, .08, { ch: .012, a0: .7 }); b.box(0, .30, 0, .90, .12, 1.88, { ch: .012 }); b.box(0, .56, -.93, .88, .16, .045, { ch: .01, skip: 0 }); b.mat(M.PLANK, C.mid); b.box(0, .41, 0, .88, .03, 1.84);
  b.mat(M.MATTING); b.box(0, .44, 0, .84, .025, 1.78); b.mat(M.CLOTH, [.82, .78, .68]).aux(1); b.box(0, .465, .06, .80, .03, 1.60, { ch: .012 });
  // 疊好的被：四層，角對著角
  b.push(0, .495, -.18, 0); for (let i = 0; i < 4; i++) { cloth(b, i & 1 ? [q[0] * .82, q[1] * .82, q[2] * .82] : q); b.box(0, i * .058, 0, .62 - i * .006, .062, .46 - i * .006, { ch: .024 }); } cloth(b, [.86, .83, .74]); b.box(0, .06, .232, .60, .02, .008); b.pop();
  cloth(b, v ? [.62, .58, .48] : [.44, .40, .36]); b.push(0, .50, -.66, 0); b.lump(0, .075, 0, .28, .075, .12, lod ? 8 : 14, 6, 0, rng(.3)); b.pop();
  // 靈石袋露出一角
  cloth(b, [.30, .24, .42]); b.lump(.24, .52, -.52, .06, .035, .05, 8, 5, 0, rng(.7)); b.mat(M.CLOTH, [.80, .66, .32]).aux(1); ring(b, .24, .548, -.485, .018, .004, 1); if (!lod) { b.mat(M.CERAMIC, [.62, .82, .88]); b.lump(.275, .525, -.475, .014, .010, .012, 5, 3, .3, rng(.2)); }
  // 床前的鞋，頭朝外擺齊
  for (const s of [0, 1]) { b.push(.10 + s * .13 - .2, 0, .99 - .02, 0); cloth(b, [.20, .22, .28]); b.box(0, 0, -.08, .085, .055, .20, { ch: .022 }); cloth(b, [.80, .76, .66]); b.box(0, 0, -.08, .092, .014, .208); b.pop(); }
} });
// 牆上掛著的兩把劍
D('swords', { size: [2, .5], h: 1.9, layer: 'wall', contact: 0, noFade: 1, build(b, o, lod) {
  b.mat(M.PLANK, C.dark); b.box(0, 1.12, WALL + .03, 1.62, .10, .05, { ch: .012, skip: 0 }); b.box(0, 1.56, WALL + .03, 1.62, .10, .05, { ch: .012, skip: 0 });
  [[1.62, [.20, .30, .42]], [1.18, [.40, .24, .16]]].forEach(([y, c], i) => { for (const s of [-1, 1]) { b.mat(M.WOOD, C.mid); b.beam([s * .42, y - .06, WALL + .05], [s * .42, y + .02, WALL + .16], .03, .03, { ch: .006 }); } b.push(0, y + .045, WALL + .12, 0, 0, i ? .02 : -.02); b.mat(M.LACQ, c); b.pole([-.58, 0, 0], [.34, 0, 0], .020, .024, 8, 3); b.mat(M.BRONZE); for (const x of [-.58, -.2, .1, .335]) b.pole([x, 0, 0], [x + .03, 0, 0], .027, .027, 8, 3); b.box(.375, -.045, 0, .03, .09, .04, { ch: .008 }); b.mat(M.LACQ, [.16, .13, .12]); b.pole([.39, 0, 0], [.60, 0, 0], .017, .016, 7, 3); b.mat(M.BRONZE); b.lump(.62, 0, 0, .022, .024, .022, 7, 5, 0, rng(.4)); cloth(b, i ? [.62, .30, .20] : [.24, .42, .52]); b.beam([.62, -.02, .01], [.60, -.24, .02], .016, .012, { w1: .03 }); b.pop(); });
  cloth(b, PAPER); for (const [y, n] of [[1.42, '陳松'], [.98, '李阿牛']]) { cloth(b, PAPER); quad(b, -.72 - .07, y - .02, -.72 + .07, y + .30, WALL + .058); if (!lod) { cloth(b, INK); text(b, n, -.72, y + .14, WALL + .063, .085, { v: 1, n: 18 }); } }
} });
// 窗框：外面有月光；木頭上一道乾乾的冷痕
D('window', { size: [1.5, .5], h: 2.1, layer: 'wall', contact: 0, noFade: 1, build(b) { b.mat(M.WOOD, C.dark); b.box(0, .78, WALL + .10, 1.42, .07, .22, { ch: .014, skip: 0 }); b.mat(M.IRON, [.72, .80, .92]); for (let i = 0; i < 6; i++) b.box(.18 + i * .055, .851, WALL + .10 + (i % 3 - 1) * .035, .045, .002, .012, { skip: 0 }); } });

// 輪值表：牆上一面大木板，貼著一個月的輪值。東坡那一欄：陳松、李阿牛，每一筆末尾一個小墨點
const ROWS = [['初三', '山門', '石敢言', '趙鐵柱'], ['初三', '東坡', '陳松', '李阿牛'], ['初三', '膳堂', '小饅頭', '杜小七'], ['初四', '山門', '丁松', '韓石'], ['初四', '東坡', '葉小舟', '容若川'], ['初四', '膳堂', '賀三斤', '蒙薇']];
D('roster', { size: [2, .5], h: 2.3, layer: 'wall', contact: 0, noFade: 1, lod: 1, build(b, o, lod) {
  const z = WALL + .06; b.mat(M.WOOD, C.dark); b.box(0, .86, z - .02, 1.92, 1.32, .05, { ch: .014, skip: 0 }); b.mat(M.PLANK, C.pale); b.box(0, .93, z + .004, 1.80, 1.18, .02, { skip: 0 }); cloth(b, RED); quad(b, -.42, 1.97, .42, 2.08, z + .018); cloth(b, [.94, .84, .52]); text(b, '輪值', 0, 2.025, z + .022, .09, { n: 18, gap: 1.6 });
  cloth(b, NEW); quad(b, -.84, .98, .84, 1.93, z + .018); cloth(b, [.60, .24, .18]); for (let i = 0; i <= 6; i++) quad(b, -.80 + i * .2667 - .002, 1.0, -.80 + i * .2667 + .002, 1.91, z + .021); quad(b, -.80, 1.735, .80, 1.739, z + .021);
  ROWS.forEach((r, i) => { const x = .80 - (i + .5) * .2667; cloth(b, INK); if (lod) { quad(b, x - .02, 1.05, x + .02, 1.70, z + .024); return; } text(b, r[0], x, 1.875, z + .024, .052, { n: 14 }); text(b, r[1], x, 1.80, z + .024, .066, { n: 16 }); text(b, r[2], x + .055, 1.60 - (r[2].length - 2) * .04, z + .024, .078, { v: 1, n: 18 }); text(b, r[3], x + .055, 1.27 - (r[3].length - 2) * .04, z + .024, .078, { v: 1, n: 18 }); dot(b, x - .045, 1.045, z + .024, .009); });
  for (const s of [-1, 1]) { b.mat(M.BRONZE); b.lump(s * .82, 1.91, z + .024, .014, .014, .008, 7, 4, 0, rng(.3)); }
} });
// 鑰匙板：三排掛鉤。西渠兩把：一把底下夾著借條，另一把的掛鉤抹過油，亮得照得出燈；牌子寫著「孫」
D('keys', { size: [1.5, .5], h: 2.1, layer: 'wall', contact: 0, noFade: 1, lod: 1, build(b, o, lod) {
  const z = WALL + .06, L = ['東坡', '東坡', '山門', '丹房', '膳堂', '藏經', '寒潭', '後山', '西渠', '西渠']; b.mat(M.WOOD, C.dark); b.box(0, .86, z - .02, 1.40, 1.08, .06, { ch: .014, skip: 0 }); b.mat(M.PLANK, C.mid); b.box(0, .92, z + .012, 1.28, .96, .02, { skip: 0 });
  L.forEach((n, i) => { const lo = i > 7, k = lo ? i - 8 : i, x = lo ? -.22 + k * .44 : -.45 + (k % 4) * .30, y = lo ? 1.22 : 1.74 - (k >> 2) * .27, oil = i === 9; if (oil) { b.mat(M.DARK, [.30, .20, .10]); quad(b, x - .075, y - .10, x + .075, y + .07, z + .024); } b.mat(oil ? M.BRONZE : M.IRON, oil ? [1.7, 1.55, 1.1] : [.62, .56, .50]); b.beam([x, y, z + .02], [x, y - .012, z + .075], .018, .016); b.beam([x, y - .012, z + .075], [x, y + .026, z + .092], .016, .014);
    b.mat(M.IRON, oil ? [1.5, 1.42, 1.3] : [.95, .90, .84]); ring(b, x, y - .045, z + .062, .030, .0055); b.pole([x, y - .075, z + .062], [x, y - .195, z + .058], .0075, .0075, 6, 2); b.box(x + .018, y - .195, z + .058, .036, .018, .010); b.box(x + .014, y - .165, z + .058, .028, .014, .010);
    b.mat(M.PLANK, C.pale); b.box(x, y + .05, z + .022, .16, .065, .012, { skip: 0 }); cloth(b, INK); if (!lod) text(b, n, x, y + .082, z + .036, .055, { n: 16 }); });
  b.mat(M.PLANK, C.pale); b.box(.22, .945, z + .024, .11, .075, .014, { skip: 0 }); cloth(b, RED); text(b, '孫', .22, .983, z + .040, .062, { n: 18 }); cloth(b, NEW); b.push(-.22, .985, z + .026, 0, 0, .05); quad(b, -.105, -.07, .105, .06, .004); cloth(b, INK); if (!lod) { text(b, '丁松', 0, .025, .008, .044, { n: 14 }); text(b, '亥借子還', 0, -.032, .008, .038, { n: 13 }); } b.pop();
} });
// 攤開的一本冊子；t：左頁一行、右頁一行、簽名
D('book', { size: [.5, .5], h: .1, layer: 'top', contact: 0, key: o => (o.t || []).join(), build(b, o, lod) {
  cloth(b, o.c || [.24, .30, .36]); b.box(0, 0, 0, .47, .012, .33, { ch: .004 }); for (const s of [-1, 1]) { cloth(b, o.old ? PAPER : NEW); b.sheet((u, v) => { const x = s * (.006 + u * .216); return [x, .013 + .022 * Math.sin(Math.min(1, u * 1.25) * PI * .8), (v - .5) * .30 * s]; }, 8, 1, .2, .3); }
  if (lod || !o.t) return; lay(b, .037, 0, () => { cloth(b, INK); const t = o.t; text(b, t[0] || '', .165, .02, .002, .030, { v: 1, n: 14 }); text(b, t[1] || '', .115, .01, .003, .030, { v: 1, n: 14 }); text(b, t[2] || '', -.10, .03, .003, .030, { v: 1, n: 14 }); cloth(b, RED); text(b, t[3] || '', -.165, -.09, .002, .040, { n: 16 }); });
} });
// 夜明珠：密室裡唯一的光
D('pearl', { size: [.5, .5], h: 1.5, round: 1, contact: .5, noFade: 1, lamp: { y: 1.34, z: 0, r: 8.5, k: 1.15, col: [.66, .86, .98], halo: .7, always: 1 }, build(b) { b.mat(M.LACQ, C.black); b.lathe(0, 0, 0, [[.19, 0], [.20, .05], [.09, .10], [.05, .30], [.05, .92], [.10, 1.04], [.16, 1.10], [.15, 1.13]], 14); b.mat(M.BRONZE); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; b.beam([Math.cos(a) * .13, 1.12, Math.sin(a) * .13], [Math.cos(a) * .10, 1.27, Math.sin(a) * .10], .02, .016); } b.mat(M.GLOW, [.80, .96, 1]).aux(0); b.lump(0, 1.31, 0, .105, .105, .105, 16, 12, 0, rng(.2)); } });
// 布上的一根釘
const nail = (b, k) => { b.mat(M.BRONZE, [.92, .72, .40]); b.pole([-.10 * k, 0, 0], [.07 * k, 0, 0], .0035 * k, .009 * k, 8, 3); b.mat(M.BRONZE, [.62, .46, .28]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.beam([(.05 + i * .017) * k, 0, 0], [(.078 + i * .017) * k, s * .004 * k, s * .026 * k], .005 * k, .003 * k, { w1: .001 }); b.pole([.07 * k, 0, 0], [.125 * k, 0, 0], .006 * k, .003 * k, 6, 3); };
D('nail', { size: [.5, .5], h: .1, layer: 'top', contact: 0, build(b) { cloth(b, [.72, .70, .64]); b.sheet((u, v) => [(u - .5) * .42, .006 + .010 * Math.sin(u * 9) * Math.sin(v * 8), (v - .5) * .34], 10, 8, .4, .3); b.push(0, .024, 0, .35); nail(b, 1.25); b.pop(); } });
// 山路圖：密室桌上攤著，七處接頭各一點
D('map', { size: [1, .5], h: .06, layer: 'top', contact: 0, build(b, o, lod) { cloth(b, PAPER); b.sheet((u, v) => [(u - .5) * .86, .004 + .03 * Math.pow(Math.abs(u - .5) * 2, 8), (v - .5) * .44], 12, 2, .8, .4); if (lod) return; lay(b, .012, 0, () => { b.mat(M.CLOTH, [.36, .40, .36]).aux(1); const r = rng(.61); let p = null; for (let i = 0; i < 9; i++) { const q = [-.36 + i * .09, -.05 + r() * .12]; if (p) { const a = Math.atan2(q[1] - p[1], q[0] - p[0]), dx = -Math.sin(a) * .003, dy = Math.cos(a) * .003; b.face([p[0] - dx, p[1] - dy, 0], [q[0] - dx, q[1] - dy, 0], [q[0] + dx, q[1] + dy, 0], [p[0] + dx, p[1] + dy, 0]); } p = q; } cloth(b, RED); for (let i = 0; i < 7; i++) dot(b, -.33 + i * .11, -.14 + r() * .28, .004, .011); }); } });
// 查閱用的高架：書脊朝外，一格插一塊木牌
const SPINE = [[.24, .30, .40], [.42, .34, .22], [.34, .22, .20], [.30, .36, .28], [.52, .46, .34]];
D('stack', { size: [1.5, .5], h: 2.3, contact: .3, lod: 1, key: o => (o.v || 0) + (o.t || ''), build(b, o, lod) {
  const r = rng(.17 + (o.v || 0) * .21), W = 1.46, H = 2.24, n = 5; b.mat(M.PLANK, C.dark, .8); b.box(0, 0, -.18, W, H, .03, { skip: 32 }); b.mat(M.WOOD, C.dark); for (const s of [-1, 1]) b.box(s * (W / 2 - .025), 0, 0, .05, H, .40, { ch: .01, a0: .75 }); for (let i = 0; i <= n; i++) b.box(0, .06 + i * (H - .10) / n - .02, 0, W - .06, .035, .39, { ch: .006, skip: 0 });
  for (let i = 0; i < n; i++) { const y = .08 + i * (H - .10) / n; let x = -W / 2 + .07; while (x < W / 2 - .12) { const lyn = r() < .3, w = lyn ? .20 : .035 + r() * .03, h = lyn ? .06 + r() * .16 : .24 + r() * .09; if (x + w > W / 2 - .06) break; if (r() < .10) { x += .10; continue; } const c = SPINE[r() * 5 | 0], k = .8 + r() * .4; cloth(b, c, k); if (lod) { b.box(x + w / 2, y, .02, w, h, .28, { skip: 8 }); x += w; continue; } b.box(x + w / 2, y, .01 + r() * .03, w - .004, h, .28, { ch: .004, skip: 8 }); cloth(b, PAPER); if (!lyn) quad(b, x + w * .28, y + h * .5, x + w * .72, y + h * .86, .19); x += w; } }
  if (o.t) { b.mat(M.PLANK, C.pale); b.box(0, H - .02, .20, .42, .14, .02, { skip: 0 }); cloth(b, INK); text(b, o.t, 0, H + .05, .216, .10, { n: 18, gap: 1.2 }); }
} });

// ---- 山上露天的幾樣 ----------------------------------------------------------------------------------------------------------------------
// 小書案，上面一本冊子，邊上一盞燈、一塊牌
function stand(b, lod, t, sign, c) {
  b.mat(M.WOOD, C.mid); if (lod === 3) { b.box(0, 0, 0, 1.2, .95, .6); return; } Kt.desk(b, 1.2, .56, .86, C.mid, { t: .05, leg: .06 }); b.mat(M.PLANK, C.dark); for (const s of [-1, 1]) b.beam([s * .56, .86, -.24], [s * .56, 1.92, -.24], .055, .055, { ch: .01 }); b.box(0, 1.88, -.16, 1.44, .05, .62, { ch: .014, skip: 0 }); b.mat(M.ROOF, [.80, .86, .90]); b.box(0, 1.93, -.16, 1.52, .06, .70, { ch: .02 });
  if (lod < 2) { b.push(-.12, .866, .02, 0); IN.kinds.wei_book.build(b, { t, c, old: 1 }, lod); b.pop(); b.mat(M.LACQ, C.black); b.box(.34, .866, .06, .15, .03, .11, { ch: .008 }); b.mat(M.BAMBOO); b.pole([.46, .87, .10], [.44, .885, -.10], .007, .005, 6, 3); b.push(0, 1.62, -.20); b.mat(M.PLANK, C.dark); b.box(0, -.10, 0, .72, .22, .03, { skip: 0 }); cloth(b, [.90, .80, .55]); text(b, sign, 0, .01, .02, .13, { n: lod ? 12 : 20, gap: 1.25 }); b.pop(); }
}
// 一排地火口：五、六、八號燒著，七號封死，灰泥裂開，裂縫裡長著青苔
function ports(b, lod) {
  b.mat(M.BRICK, [.80, .74, .70]); if (lod === 3) { b.box(0, -.3, 0, 6.2, 1.5, .9); return; } b.box(0, -.4, 0, 6.2, 1.5, .9, { ch: .03 }); b.mat(M.STONE, C.stone); b.box(0, 1.10, 0, 6.34, .12, 1.04, { ch: .025, skip: 0 }); b.box(0, -.4, .10, 6.34, .52, .96, { ch: .02 }); const r = rng(.44);
  for (let i = 0; i < 4; i++) { const x = -2.25 + i * 1.5, shut = i === 2; b.push(x, 0, .455); b.mat(M.STONE, C.stone, .9); const n = lod ? 7 : 11; for (let k = 0; k < n; k++) { const a = PI * (k + .5) / n; b.push(Math.cos(a) * .40, .52 + Math.sin(a) * .36, 0, 0, 0, a - PI / 2); b.box(0, -.06, .02, .80 / n * 1.3, .13, .12, { ch: lod ? 0 : .012 }); b.pop(); } for (const s of [-1, 1]) b.box(s * .40, .12, .02, .13, .42, .12, { ch: .012 });
    if (!shut) { b.mat(M.DARK, [.06, .04, .03]); b.box(0, .13, -.02, .68, .62, .03, { skip: 0 }); b.mat(M.GLOW, [1, .42, .12]).aux(0); b.lump(0, .17, .02, .28, .05, .03, 8, 4, .3, r); b.mat(M.GLOW, [1, .66, .26]).aux(0); if (lod < 2) for (let k = 0; k < 4; k++) b.sheet((u, v) => [(k - 1.5) * .13 + (u - .5) * .13 * (1 - v), .17 + v * (.20 + .08 * (k & 1)), .03], 2, 3, .2, .2); }
    else { // 封泥
      b.mat(M.PLASTER, [.74, .70, .62]).aux(0); b.sheet((u, v) => { const xx = (u - .5) * .70, h = .13 + v * (.40 + .34 * Math.sqrt(Math.max(0, 1 - Math.pow(xx / .37, 2)))); return [xx, h, .035 + .02 * Math.sin(u * 9 + v * 5)]; }, 10, 8, .7, .7);
      if (lod < 2) { const K = [[-.22, .74], [-.10, .60], [-.14, .46], [.02, .36], [.10, .22], [.06, .14]], K2 = [[-.10, .60], [.08, .62], [.20, .72]], cr = L => { for (let k = 0; k < L.length - 1; k++) { const p = L[k], q = L[k + 1]; b.mat(M.DARK, [.10, .09, .07]); b.beam([p[0], p[1], .060], [q[0], q[1], .060], .018, .012); for (let j = 0; j < (lod ? 3 : 13); j++) { const t = r(), g = .7 + r() * .6; b.mat(M.LEAF, [.22 * g, .36 * g, .13 * g]).aux(1); b.lump(lerp(p[0], q[0], t) + (r() - .5) * .05, lerp(p[1], q[1], t) + (r() - .5) * .03, .062, .020 + r() * .022, .012 + r() * .012, .012, 6, 4, .3, r); } } }; cr(K); cr(K2);
        for (let j = 0; j < (lod ? 5 : 16); j++) { const g = .7 + r() * .6; b.mat(M.CLOTH, [.08 * g, .10 * g, .045 * g]).aux(1); b.lump((r() - .5) * .74, .13 + r() * .05, .06 + r() * .03, .035 + r() * .03, .014, .02, 6, 4, .3, r); } } }
    if (lod < 2) { b.mat(M.PLANK, [.36, .26, .18]); b.box(0, .90, .03, .34, .16, .03, { ch: .008, skip: 0 }); cloth(b, [.90, .78, .50]); text(b, '五六七八'[i] + '號', 0, .98, .05, .11, { n: 16 }); } b.pop(); }
}
// 洗靈池邊的暗渠：三塊石蓋板，最外一塊翹起一角，底下有水光
function drain(b, lod) {
  b.mat(M.STONE, C.stone, .85); if (lod === 3) return; for (const s of [-1, 1]) b.box(0, -.3, s * .44, 3.1, .40, .16, { ch: .03 }); b.mat(M.POND, [.10, .20, .22]); flat(b, -1.5, -.36, 1.5, .36, .015); const r = rng(.27);
  for (let i = 0; i < 3; i++) { b.push(-1.02 + i * .92 + (i === 2 ? .22 : 0), i === 2 ? .085 : .05, 0, i === 2 ? .16 : (r() - .5) * .04, 0, i === 2 ? .07 : 0); b.mat(M.STONE, C.stone, .88 + r() * .15); b.seed(r() * 255); b.box(0, 0, 0, .86, .10, .96, { ch: .025, skip: 0 }); if (!lod) { b.mat(M.DARK, [.2, .2, .2]); for (const s of [-1, 1]) b.lump(s * .24, .10, 0, .035, .004, .035, 8, 3, 0, r); } b.pop(); }
  if (!lod) for (let j = 0; j < 14; j++) { const g = .7 + r() * .5; b.mat(M.LEAF, [.20 * g, .32 * g, .14 * g]).aux(1); b.lump((r() - .5) * 3, .10, (r() < .5 ? -1 : 1) * (.40 + r() * .1), .05 + r() * .05, .016, .04, 6, 4, .3, r); }
}
const outside = (x, z, yaw, r, fn) => { const y = XX.groundY(x, z, 400); BK.add({ x, z, r, k: 'home', fn(b, lod) { b.push(x, y, z, yaw); try { fn(b, lod); } finally { b.pop(); } } }); return { x, z, y, yaw }; };

// =====================================================================================================
// 2. 山上的位置
// =====================================================================================================
const OUT = {
  gate: outside(8.6, -34.6, -.25, 1.4, (b, lod) => stand(b, lod, ['初三　西渠', '陳松　李阿牛', '初四　東坡', ''], '夜巡抄本', [.30, .34, .30])),
  fire: outside(-29.2, -.6 - 2.2, PI / 2, 1.4, (b, lod) => stand(b, lod, ['夜查七號火口', '李阿牛', '夜查五號火口', '錢'], '丹房火簿', [.46, .24, .16])),
  port: outside(-38.35, 3, -PI / 2, 3.6, ports),
  drain: outside(27.4, 11.6, .5, 2.2, drain)
};
BK.lamp && BK.lamp({ x: 8.6, y: OUT.gate.y + 1.6, z: -34.6, R: 4, k: .7, ck: 0 });
// 庶務院：膳堂後面、靠山壁的一棟
const yard = SK.yard, S1 = yard.place(43.6, 14.2, 150), S2 = yard.place(-25, 34.6, 150), WOOD = [.36, .25, .17];
yard.house(S1, { x: 0, z: 0, w: 7.6, d: 4.6, h: 2.9, porch: 1, wood: WOOD, sd: 31, win: [{ x: 1.5, w: 1.6, h: 1.2, y: .95, pat: 1, lit: .9 }, { x: 6.1, w: 1.6, h: 1.2, y: .95, pat: 1, lit: .9 }], door: { x: 3.8, w: 1.5, h: 2.2 }, side: [{ x: 2.3, w: 1.4, h: 1, y: 1, pat: 1, lit: .7 }], roof: { kind: 'xie', rh: 2.0, up: .38, tint: [.80, .92, .98], tc: .35 } });
yard.house(S2, { x: 0, z: 0, w: 9.4, d: 4.4, h: 2.7, porch: 1, wood: WOOD, skirt: 'plank', sd: 37, win: [{ x: 1.3, w: 1.4, h: 1.1, y: .95, pat: 0, lit: .8 }, { x: 3.2, w: 1.4, h: 1.1, y: .95, pat: 0, lit: .8 }, { x: 8.1, w: 1.4, h: 1.1, y: .95, pat: 0, lit: .8 }], door: { x: 5.6, w: 1.4, h: 2.1 }, side: [{ x: 2.2, w: 1.3, h: 1, y: 1, pat: 0, lit: .6 }], roof: { kind: 'gable', rh: 1.8, tint: [.88, .94, .98] } });
for (const [S0, t, w] of [[S1, '庶務院', 1.7], [S2, '外門寢舍', 2.1]]) S0.add(0, 2.6, 'home', (b, lod) => { if (lod > 1) return; const h = S0 === S1 ? 2.42 : 2.28; b.push(S0 === S1 ? 0 : -.9, h + .3, S0 === S1 ? 2.42 : 2.32, 0, .08); b.mat(M.LACQ, C.black); b.box(0, 0, 0, w, .42, .05, { ch: .01, skip: 0 }); b.mat(M.CLOTH, [.92, .74, .36]).aux(1); text(b, t, 0, .21, .03, .28, { n: lod ? 14 : 26, gap: 1.25 }); b.pop(); });
// 院子佔到的樹與高草讓開
XX.onReady(() => { if (typeof trees !== 'undefined') for (let i = trees.length - 1; i >= 0; i--) { const t = trees[i]; if (hyp(t.x - 43.6, t.z - 14.2) < 5.5 || hyp(t.x + 25, t.z - 34.6) < 6) trees.splice(i, 1); } }, 'wei:trees');

// =====================================================================================================
// 3. 四間室內
// =====================================================================================================
const W = {}, room = (id, name, sub, o) => { IN.define(Object.assign({ id, name, sub, ground: null }, o)); W[id] = { name }; };
const win = L => ({ win: L }), house = (w, d, o) => [Object.assign({ x: .5, z: .5, w, d, y: 0, h: 2.8, roof: null, dim: 1, style: 'plaster' }, o)];
room('wei-dorm', '外門寢舍', '雲夢宗 · 東廂', { size: [9, 7], spawn: { x: 5, z: 5, yaw: PI },
  houses: house(8, 6, { style: 'wood', floor: 'plank', walls: { n: win([{ at: 6.4, w: 1.4, pat: 0 }]), e: win([{ at: 3.4, w: 1.4, pat: 0 }]), s: { door: [{ at: 4.5, w: 1.4, style: 'closed' }] }, w: win([{ at: 3, w: 1.6, pat: 0 }]) } }),
  doors: [{ id: 'out', x: 5, z: 5.7, yaw: PI, r: 1.3, to: 'exit', label: '離開寢舍' }],
  objects: [{ k: 'wei_bed', at: [1.5, 1.75], r: 0 }, { k: 'wei_bed', at: [3.5, 1.75], r: 0, v: 1 }, { k: 'wei_swords', at: [2.5, .75], r: 0, free: 1 }, { k: 'chest', at: [5, 1], r: 0 }, { k: 'wei_window', at: [6.75, .75], r: 0, free: 1 }, { k: 'candle', at: [5, 1] }, { k: 'table', at: [6, 3.5] }, { k: 'stool', at: [6, 4.75] }, { k: 'stool', at: [4.75, 3.5] }, { k: 'teaset', at: [5.75, 3.5] }, { k: 'chest', at: [8, 5], r: 3 }, { k: 'lampstand', at: [8, 1] }, { k: 'jar', at: [1, 5.75] }, { k: 'crate', at: [1, 4.75] }, { k: 'mat', at: [2.5, 3.75], size: [2.5, 1] }] });
room('wei-office', '庶務院', '雲夢宗 · 裡間', { size: [10, 7.5], spawn: { x: 5, z: 5.4, yaw: PI },
  houses: house(9, 6.5, { floor: 'plank', walls: { n: win([]), e: win([{ at: 4.6, w: 1.4, pat: 1 }]), s: { door: [{ at: 4.5, w: 1.6, style: 'closed' }] }, w: win([{ at: 3, w: 1.6, pat: 1 }]) } }),
  doors: [{ id: 'out', x: 5, z: 6.2, yaw: PI, r: 1.3, to: 'exit', label: '離開庶務院' }],
  objects: [{ k: 'wei_roster', at: [3, .75], r: 0, free: 1 }, { k: 'wei_keys', at: [9.25, 3], r: 3, free: 1 }, { k: 'hc_plaque', at: [6.75, .75], r: 0, t: '日有所記', w: 1.9, free: 1 }, { k: 'shelf', at: [6, 1], r: 0 }, { k: 'shelf', at: [7.75, 1], r: 0, v: 1 },
    { k: 'hc_counter', at: [6.5, 3.5], r: 0 }, { k: 'hc_abacus', at: [5.75, 3.5] }, { k: 'wei_book', at: [6.5, 3.5], t: ['初四　領油', '一罐', '初三　領燈', '孫'] }, { k: 'candle', at: [7.25, 3.5] }, { k: 'chair', at: [6.5, 2.5] }, { k: 'rug', at: [4, 4.5], size: [3, 2], c: 'indigo' }, { k: 'chest', at: [1, 2.5], r: 1 }, { k: 'chest', at: [1, 3.5], r: 1, red: 1 }, { k: 'lampstand', at: [1.25, 1.25] }, { k: 'lampstand', at: [9, 5.75] }, { k: 'table', at: [2, 5.75] }, { k: 'teaset', at: [2, 5.75] }, { k: 'stool', at: [3.25, 5.75] }, { k: 'hc_sack', at: [9, 1.25], v: 1 }, { k: 'crate', at: [8.75, 6.5] }] });
room('wei-library', '藏經外樓', '雲夢宗 · 藏經塔下', { size: [11, 7.5], spawn: { x: 5.5, z: 5.4, yaw: PI },
  houses: house(10, 6.5, { h: 3, style: 'wood', floor: 'plank', walls: { n: win([]), e: win([{ at: 1.6, w: 1.4, pat: 1 }]), s: { door: [{ at: 5, w: 1.6, style: 'closed' }] }, w: win([{ at: 3, w: 1.6, pat: 1 }]) } }),
  doors: [{ id: 'out', x: 5.5, z: 6.2, yaw: PI, r: 1.3, to: 'exit', label: '離開外樓' }],
  objects: [{ k: 'wei_stack', at: [1.75, 1], r: 0, v: 0, t: '山志' }, { k: 'wei_stack', at: [3.25, 1], r: 0, v: 1, t: '陣譜' }, { k: 'wei_stack', at: [4.75, 1], r: 0, v: 2, t: '丹方' }, { k: 'wei_stack', at: [6.25, 1], r: 0, v: 3, t: '器物' }, { k: 'wei_stack', at: [10.25, 5.25], r: 3, v: 4 }, { k: 'hc_plaque', at: [8.5, .75], r: 0, t: '惜紙', w: 1.2, free: 1 },
    { k: 'table', at: [8, 3.5], size: [2, 1] }, { k: 'wei_book', at: [7.75, 3.5], t: ['修陣用鐵　七寸', '三根', '補瓦用釘　一寸', '吳'], c: [.30, .28, .24] }, { k: 'candle', at: [8.75, 3.5] }, { k: 'chair', at: [8, 2.5] }, { k: 'scrolls', at: [7.25, 3.25] }, { k: 'rug', at: [4, 4], size: [3, 2], c: 'sage' }, { k: 'lowtable', at: [4, 4] }, { k: 'scrolls', at: [4, 4] }, { k: 'cushion', at: [4, 5], c: 'ochre' }, { k: 'lampstand', at: [9.75, 1.25] }, { k: 'lampstand', at: [1.25, 6] }, { k: 'crate', at: [1, 3.75] }, { k: 'crate', at: [1, 4.25] }] });
room('wei-secret', '塔頂密室', '雲夢宗 · 藏經塔', { size: [8, 7], spawn: { x: 4, z: 5, yaw: PI }, cam: { h: 9 },
  houses: house(7, 6, { h: 2.7, style: 'wood', floor: 'plank', walls: { n: win([]), e: win([]), s: { door: [{ at: 3.5, w: 1.3, style: 'closed' }] }, w: win([]) } }),
  doors: [{ id: 'out', x: 4, z: 5.7, yaw: PI, r: 1.3, to: 'exit', label: '下塔' }],
  objects: [{ k: 'mat', at: [4, 3], size: [4, 3] }, { k: 'table', at: [4, 3], size: [2, 1] }, { k: 'wei_map', at: [3.75, 3] }, { k: 'wei_nail', at: [4.75, 3.25], show: 1 }, { k: 'wei_pearl', at: [1.25, 1.25] }, { k: 'wei_stack', at: [3.25, 1], r: 0, v: 5 }, { k: 'wei_stack', at: [4.75, 1], r: 0, v: 6 }, { k: 'wei_stack', at: [7.25, 4.5], r: 3, v: 7 }, { k: 'scroll', at: [6.5, .75], r: 0 }, { k: 'cushion', at: [2.25, 3], c: 'ink' }, { k: 'cushion', at: [5.75, 3], c: 'sage' }, { k: 'chest', at: [1, 4.75], r: 1 }] });

// ---- 門。這幾間在第四章開始以後才進得去；密室只在有事的時候開 -----------------------------------------------------------------
const M4 = () => { try { return G.state.m >= 36; } catch (e) { return false; } }, wait = t => () => (M4() ? '' : t), lib = G.place('library');
const DOOR = {
  'wei-dorm': (() => { const a = S2.w(.9, 3.1), o = S2.w(.9, 4.4); return { x: a[0], z: a[1], ox: o[0], oz: o[1], label: '進外門寢舍', no: '裡頭的人還在睡。' }; })(),
  'wei-office': (() => { const a = S1.w(0, 3.2), o = S1.w(0, 4.6); return { x: a[0], z: a[1], ox: o[0], oz: o[1], label: '進庶務院', no: '門上掛著牌子：「盤點，請稍候。」' }; })(),
  'wei-library': { x: lib.x - .2, z: lib.z + 2.2, ox: lib.x, oz: lib.z - .4, label: '進藏經外樓', no: '門上掛著牌子：「曬書，請稍候。」' },
  'wei-secret': { x: lib.x + 2.7, z: lib.z + 3.3, ox: lib.x + 2.2, oz: lib.z + 1.2, label: '上塔頂密室' }      // 沒有平常的門：只有案子查到這裡的時候，暗梯才上得去
};
for (const id in DOOR) { const d = DOOR[id]; d.y = XX.groundY(d.x, d.z, /library|secret/.test(id) ? 163.5 : 153); d.id = id; if (id !== 'wei-secret') IN.door({ id, x: d.x, z: d.z, y: d.y, r: 1.9, prio: .35, room: id, at: 'out', label: d.label, lock: wait(d.no), outX: d.ox, outZ: d.oz, yaw: PI, cy: PI }); }
// 大殿後面的草坡：一隻貓，一只碗。摘星樓前：三級玉階，坐得下兩個人
const CAT = outside(24.6, 38.9, -2.4, 1.6, (b, lod) => { b.mat(M.STONE, C.stone, .9); for (const [x, z, w, d, a] of [[-.1, -.1, 1.5, 1.3, .1], [.2, 1.0, 1.3, .9, -.15], [-1.1, .7, .8, .9, .3]]) { b.push(x, 0, z, a); b.box(0, -.3, 0, w, .37, d, { ch: lod ? 0 : .03 }); b.pop(); } if (lod > 2) return; b.push(0, .07, 0); const k = IN.kinds.c_cat; if (k && k.build) k.build(b, { v: 1 }, lod); b.push(.05, 0, .62); b.mat(CER, [.80, .84, .82]).aux(1); { const r = rng(.2); b.lump(0, .045, 0, .13, .05, .13, 14, 6, 0, r); b.mat(M.CLOTH, [.70, .62, .50]).aux(1); b.lump(0, .088, 0, .095, .018, .095, 10, 4, .2, r); } b.pop(); b.pop(); });
const STEP = outside(-203.6, -29, PI / 2, 2.4, (b, lod) => { const ch = lod ? 0 : .025; b.mat(M.STONE, [.80, .82, .80], 1); b.box(0, -.4, .35, 4.0, .47, 3.3, { ch }); if (lod === 3) return; /* 坐的那一階不擋人：坐下來的時候腳踩在下面這一塊上 */ b.mat(M.STONE, [.84, .86, .84], 1); b.box(0, -.3, -.82, 2.7, .74, .84, { ch }); b.box(1.72, -.3, -.66, .74, .56, 1.16, { ch }); b.box(-.2, -.3, -1.5, 3.6, .90, .56, { ch }); });
BK.space && BK.space(6, 6, 60);

XX.weiSite = { out: OUT, cat: CAT, step: STEP, doors: DOOR, rooms: W, nail, S1, S2,
  /** 房間裡的一點 → 世界座標（不在那間房裡就給門口） */
  at(id, x, z) { if (IN.active && IN.room && IN.room.id === id) { const w = IN.toWorld(x, z); return { x: w[0], z: w[1], y: IN.O[1] + IN.heightAt(x, z), up: true, in: true }; } const d = DOOR[id]; return d ? { x: d.x, z: d.z, y: d.y, up: true } : null; },
  inside: id => !!(IN.active && IN.room && IN.room.id === id),
  enter(id) { const d = DOOR[id] || DOOR['wei-library']; return IN.enter(id, { at: 'out', from: { x: d.ox, z: d.oz, yaw: PI, cy: PI } }); } };
})();
