#!/usr/bin/env node
// 路人的臉：把主角那一套臉型（src/lianyue/forms、core/face.js）減成低模，寫成 src/xx/19-npcface-1-data.js。不開瀏覽器，結果固定。
//   node tools/bake-npc-face.mjs            重做資料檔
//   node tools/bake-npc-face.mjs --check    只檢查資料檔是不是最新的（不同就結束碼 1）
// 減面的方法：臉的表面就是主角用的 z = F(x, y)（後腦是同一份橫斷面）。欄與列挑在五官的線上（眼眶、鼻樑、鼻翼、唇線、下顎），
// 每張臉的列高跟著它自己的五官走；法線取自原來的曲面，所以面數少而大面仍然平滑。遠的幾級是同一張網格抽掉幾欄幾列，切換時不會動。
// 說明見 docs/modules/npc-face.md。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { bundle } from './bundle-esm.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'src/xx/19-npcface-1-data.js');
const LY = (0, eval)('(' + bundle(path.join(ROOT, 'src/lianyue/index.js'), { strip: s => s }).code + ')')();
const { sin, cos, asin, abs, max, min, hypot, PI, pow } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// 代號 → [體格, 五官與臉型, 第二組五官（同一張臉的另一個人）]
const F = 'fYouth', M = 'mYouth', FA = 'fAdult', MA = 'mAdult', ME = 'mElder', FE = 'fElder', KM = 'mChild', KF = 'fChild';
const LIST = {
  fy1: [F, { type: 'f_egg' }, { lids: 'e_fox', brow: 'b_arch', lips: 'l_thin' }], fy2: [F, { type: 'f_seed' }, { lids: 'e_almond', brow: 'b_straight', lips: 'l_full' }],
  fy3: [F, { type: 'f_round' }, { lids: 'e_droop', brow: 'b_arch', lips: 'l_small' }], fy4: [F, { type: 'f_heart' }, { lids: 'e_round', brow: 'b_straight', lips: 'l_smile' }],
  my1: [M, { type: 'm_refined' }, { lids: 'e_phoenix', brow: 'b_straight', lips: 'l_thin' }], my2: [M, { type: 'm_boyish' }, { lids: 'e_smile', brow: 'b_straight', lips: 'l_full' }],
  my3: [M, { type: 'm_oval' }, { lids: 'e_almond', brow: 'b_sword', lips: 'l_smile' }], my4: [M, { type: 'm_scholar' }, { lids: 'e_droop', brow: 'b_short', lips: 'l_thin' }],
  fa1: [FA, { type: 'f_soft' }, { lids: 'e_smile', brow: 'b_arch', lips: 'l_smile' }], fa2: [FA, { type: 'f_square' }, { lids: 'e_almond', brow: 'b_straight', lips: 'l_full' }], fa3: [FA, { type: 'f_diamond' }, { lids: 'e_droop', brow: 'b_arch', lips: 'l_small' }],
  ma1: [MA, { type: 'm_upright' }, { lids: 'e_droop', brow: 'b_straight', lips: 'l_full' }], ma2: [MA, { type: 'm_solid' }, { lids: 'e_almond', brow: 'b_sword', lips: 'l_smile' }],
  ma3: [MA, { type: 'm_martial' }, { lids: 'e_phoenix', brow: 'b_heavy', lips: 'l_thin' }], ma4: [MA, { type: 'm_cold' }, { lids: 'e_almond', brow: 'b_straight', lips: 'l_smile' }],
  em1: [ME, { type: 'e_kind' }, { lids: 'e_droop', brow: 'b_straight', lips: 'l_smile' }], em2: [ME, { type: 'e_ruddy' }, { lids: 'e_smile', brow: 'b_short', lips: 'l_smile' }],
  ef1: [FE, { type: 'e_fortune' }, { lids: 'e_droop', brow: 'b_arch', lips: 'l_smile' }], ef2: [FE, { type: 'e_kind' }, { lids: 'e_almond', brow: 'b_arch', lips: 'l_thin' }],
  kb: [KM, {}, { type: 'c_round' }], kg: [KF, {}, { type: 'c_egg' }]
};
const base = { fYouth: .95, fAdult: .95, mYouth: .93, mAdult: .91, mElder: .905, fElder: .945, mChild: .99, fChild: .99 }; // 頭部座標 → 路人的頭（頂到頦約 23 公分，頭頂一律在原點上方 13 公分）
const TOP = .130;

// ---- 網格的欄（橫斷面的角度：0 正面、π/2 側面、π 後面）與列 ----
const WEYE = .0726, COLX = [0, 3.4, 7.2, 12.2, 19.2, 27.5, 37, 46.5, 55.5].map(x => asin(x / 1000 / WEYE)), A9 = COLX[8];
const COLS = [...COLX, lerp(A9, PI / 2, .42), PI / 2, PI / 2 + .42, PI / 2 + .84, PI / 2 + 1.22, PI];          // 15 欄 → 一圈 28
const rowsOf = (sp, Fc) => {
  const mm = v => v / 1000, P = sp.nose.profile, tip = P.reduce((a, r) => r[1] > a[1] ? r : a)[0], nb = P[0][0] + .0022, my = sp.mouth.y, y0 = Fc.chinY, C = sp.crown, bl = sp.mouth.lo, y1 = 1.585;
  const R = [y1 + C, y1 + C * sin(1.27), y1 + C * sin(.92), y1 + C * sin(.55), y1 + C * .18, 1.5765, 1.5585, 1.5470, 1.5385, 1.5310, 1.5225, 1.5140, 1.5060, lerp(1.5060, tip, .52), tip + mm(2.6), tip - mm(1.4), lerp(tip, nb, .62), nb, lerp(nb, my, .62), my + mm(sp.mouth.up * .75), my, my - mm(bl * .72), my - mm(bl + 3.6), lerp(my, y0, .60), lerp(my, y0, .80), lerp(my, y0, .93), y0];
  for (let i = 1; i < R.length; i++) if (!(R[i] < R[i - 1] - .0006)) R[i] = R[i - 1] - .0008; R[R.length - 1] = min(y0, R[R.length - 1]); return { R, tip };
};
const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', b64 = (v, n) => { let s = ''; for (let k = n - 1; k >= 0; k--) s += CH[(v >> (6 * k)) & 63]; return s; }, q12 = v => b64(clamp(Math.round((v + .16) / .32 * 4095), 0, 4095), 2);
const r1 = v => +(+v).toFixed(1), r2 = v => +(+v).toFixed(2), r4 = v => +(+v).toFixed(4);

/** 一張臉的表面：P(角度, 高)，頭部座標 */
function surface(Fc) {
  const at = (a, y) => { const s = Fc.sect(y), X = min(1, abs(sin(a))), b = a > PI / 2, w = s[1]; if (!b) { const e = X > .9999 ? 1 : X; return [e * w, y, s[3] + (s[2] - s[3]) * Fc.secZ(e, y) + Fc.bumps(e * w, y) * (1 - smooth(.985, 1, e))]; } return [X * w, y, s[3] + (s[4] - s[3]) * abs(cos(a))]; };
  const nor = (a, y) => { const ea = .035, ey = .0016, c = Fc.chinY + .0009, t = Fc.topY - .0009, y2 = min(t, y + ey), y1 = max(c, y - ey), A = b => { const f = b < 0 ? [-1, -b] : b > PI ? [-1, 2 * PI - b] : [1, b], p = at(f[1], clamp(y, c, t)); return [p[0] * f[0], p[1], p[2]]; }, p = A(a + ea), q = A(a - ea), u = at(a, y2), v = at(a, y1); const X = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], Y = [u[0] - v[0], u[1] - v[1], u[2] - v[2]], n = [Y[1] * X[2] - Y[2] * X[1], Y[2] * X[0] - Y[0] * X[2], Y[0] * X[1] - Y[1] * X[0]].map(k => -k), l = hypot(...n) || 1; return n.map(k => k / l); };
  return { at, nor };
}
function geometry(face, s) {
  const { spec: sp, F: Fc } = face, { R, tip } = rowsOf(sp, Fc), S = surface(Fc), ey = TOP - (Fc.topY - 1.525) * s, fy = y => (y - 1.525) * s + ey; let g = '';
  R.forEach((y, j) => {
    g += q12(fy(y)); const pole = j === 0 || j === R.length - 1, sc = Fc.sect(y); g += q12(pole ? 0 : sc[1] * s);
    COLS.forEach(a => { const p = S.at(a, y); g += q12((pole ? sc[3] : p[2]) * s); let n = pole ? [0, j ? -.8 : 1, j ? .6 : 0] : S.nor(a, y); if (!isFinite(n[0] + n[1] + n[2])) throw new Error('法線'); if (n[1] * 0 !== 0) n = [0, 0, 1]; const oct = abs(n[0]) + abs(n[1]) + abs(n[2]); let u = n[0] / oct, v = n[1] / oct; if (n[2] < 0) [u, v] = [(1 - abs(v)) * (u < 0 ? -1 : 1), (1 - abs(u)) * (v < 0 ? -1 : 1)]; g += b64(clamp(Math.round((u * .5 + .5) * 511), 0, 511) * 512 + clamp(Math.round((v * .5 + .5) * 511), 0, 511), 3); });
  });
  return { g, ey, tip };
}
/** 五官：主角的公釐（原點在兩眼中間；畫的人乘上 s、加上 ey 就到路人的頭上） */
const FR = [0, .02, .07, .15, .28, .45, .62, .77, .88, .95, 1], mmY = y => r2((y - 1.525) * 1000);
function features(face, id) {
  const { spec: sp, F: Fc } = face, E = sp.eye, L = sp.lash, B = sp.brow, m = sp.mouth, p = sp.paint, xs = FR.map(t => lerp(E.XI, E.XO, t)), tip = sp.nose.profile.reduce((a, r) => r[1] > a[1] ? r : a)[0];
  const o = { e: [E.x * 1000, E.XI, E.XO, E.CI, E.CO, E.crease ?? 4, E.close, E.iris[0], E.iris[1]].map(r1), u: xs.map(x => r1(Fc.UP(x))), l: xs.map(x => r1(Fc.LO(x))), h: [L.thick, L.wing, L.lower, L.curl || 0].map(r2), b: [r2(B.half), r2(B.soft || 0), ...B.path.flat().map(r1)],
    m: [mmY(m.y), r1(m.w), r1(m.up), r1(m.lo), r1(m.curve), r1(m.bow || 0)], n: [mmY(tip), mmY(sp.nose.profile[0][0]), r1(sp.nose.width[0][1] * 1.35 + .6)], c: mmY(Fc.chinY), p: [p.blush || 0, p.lip, p.under || 0, p.nose || 0, p.plane || 0, p.stubble || 0, p.fold || 0, p.bag || 0].map(r2) };
  if (p.lipC) o.lc = p.lipC; if (sp.age) o.a = sp.age; if ((sp.marks || []).length) o.k = sp.marks.map(k => k.slice(2)); void id; return o;
}
const ear = (sp, s, ey) => [sp.ear.o[0] * s, (sp.ear.o[1] - 1.525) * s + ey, sp.ear.o[2] * s, sp.ear.k * s].map(r4);

const D = {}, form = (f, sel) => LY.formOf({ form: f, face: sel }).face;
for (const [id, [f, sel, v2]] of Object.entries(LIST)) { const A = form(f, sel), s = base[f], G = geometry(A, s), B = form(f, { ...sel, ...v2 }); D[id] = { s, y: r4(G.ey), g: G.g, r: ear(A.spec, s, G.ey), f: [features(A, id), features({ spec: { ...B.spec, mouth: { ...B.spec.mouth, y: A.spec.mouth.y }, nose: A.spec.nose, eye: { ...B.spec.eye, x: A.spec.eye.x }, sect: A.spec.sect }, F: { ...B.F, chinY: A.F.chinY } }, id)] }; }
for (const [id, P] of Object.entries(LY.PEOPLE)) { const fm = LY.FORMS['p_' + id], A = fm.face, s = base[P.base], G = geometry(A, s); D['p_' + id] = { s, y: r4(G.ey), g: G.g, r: ear(A.spec, s, G.ey), f: [features(A, id)] }; }

const txt = `// 19-npcface-1-data.js — 路人的臉：低模與五官位置。由 tools/bake-npc-face.mjs 從 src/lianyue 的臉型算出，不要手改。格式見該工具與 19-npcface-2-core.js
const XX=window.XX;if(!XX||!XX.game)return;
XX.npcFaceData={cols:${JSON.stringify(COLS.map(r4))},nv:27,faces:{
${Object.entries(D).map(([k, v]) => k + ':' + JSON.stringify(v).replace(/"([a-z]+)":/g, '$1:')).join(',\n')}
}};
`;
if (process.argv.includes('--check')) { const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === txt; console.log(ok ? '資料檔是最新的' : '資料檔與臉型不一致，請重跑 node tools/bake-npc-face.mjs'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(OUT, txt); console.log(`${Object.keys(D).length} 張臉，${(txt.length / 1024).toFixed(1)} KB → ${path.relative(ROOT, OUT)}`);
void pow;
