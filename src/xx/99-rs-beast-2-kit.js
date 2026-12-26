// 99-rs-beast-2-kit.js — 靈獸共用：圓眼睛與真的眼皮、腿腳、耳朵、尾巴，四足的姿勢（坐、趴、蜷、翻身、低頭、跳…），通用動作
const XX = window.XX, KIT = XX && XX.mobKit, BE = XX && XX.beasts; if (!KIT || !BE) return;
const { sst, clamp, norm3, cross3, mix3, spl } = KIT.math, AN = KIT.anim, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot;
const lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), gs = (x, w) => Math.exp(-x * x / (w * w));
const K = BE.kit = {};

// ===============================================================================================================
// 身體零件
// ===============================================================================================================
// 在頭的座標裡做頭（頭骨半徑 1、原點在頭的中心、臉朝 z+）。H = { p: 中心, s: 半徑（公尺） }；上色時用 K.loc(v, H) 換回
K.head = (b, H, fn) => b.xf([0, 0, 0], H.s, H.p, fn);
K.loc = (v, H) => v.local([0, 0, 0], H.s, H.p);
// 骨鏈
K.chain = (b, n, parent, pts, cnt) => { const m = pts.length - 1; for (let i = 0; i < cnt; i++) { const p = spl(pts, i / cnt * m), q = spl(pts, (i + 1) / cnt * m); b.bone(n + i, i ? n + (i - 1) : parent, p, { flow: [q[0] - p[0], q[1] - p[1], q[2] - p[2]] }); } };
// 球帽：以 pole 為中心、半角 ang 的一片，骨頭一轉就是眼皮
function cap(b, bone, c, r, pole, ang, o) {
  const h = b._h(o, { mode: 'skin', lod: 1 }), B = b._b(bone)[0]; c = b._p(c); r *= b.q; const P = norm3(b._d(pole)), X = norm3(cross3(abs(P[1]) < .9 ? [0, 1, 0] : [1, 0, 0], P)), Y = cross3(P, X);
  const mk = (n, m, I) => { const base = h.P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const th = i / n * ang, ph = j / m * TAU, s = sin(th), k = cos(th), a = s * cos(ph), d = s * sin(ph), nn = [P[0] * k + X[0] * a + Y[0] * d, P[1] * k + X[1] * a + Y[1] * d, P[2] * k + X[2] * a + Y[2] * d]; h.P.push(c[0] + nn[0] * r, c[1] + nn[1] * r, c[2] + nn[2] * r); h.N.push(...nn); h.T.push(...P); h.C.push(o.rim ? sst(1 - o.rim, 1 - o.rim * .45, i / n) : 0); h.U.push(i / n, j / m); h.B.push(B, B, 0); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = base + i * (m + 1) + j, d = a + m + 1; I.push(a, d, d + 1, a, d + 1, a + 1); } };
  mk(6, 18, h.I); h.I1 = []; mk(4, 14, h.I1);
}
// 大眼睛：眼球、眼窩、上下眼皮（骨頭 lid / lod，轉了就閉）、兩點亮光。c 中心、r 半徑、dir 朝向，都在目前的座標裡（放在 b.mirror 裡面）
//   o: iris irisR pupil sclera lid（眼皮顏色）lash（睫毛線）open [寬, 高]（比例）tilt gaze lash2: 長睫毛 ld 眼窩厚
K.eye = function (b, s, c, r, dir, o) {
  const g = norm3(dir), yaw = Math.atan2(g[0], g[2]), pit = -Math.asin(g[1]), R = [cos(yaw), 0, -sin(yaw)], U = norm3(cross3(g, R)), bn = o.bone || 'head', fm = [pit, yaw, 0], op = o.open || [1, .96];
  b.bone('eyb', bn, c); b.bone('egl', 'eyb', c); b.bone('lid', 'eyb', c, { frame: fm }); b.bone('lod', 'eyb', c, { frame: fm }); if (s > 0) b.eyeG = [g[0] * r * b.q, g[1] * r * b.q, g[2] * r * b.q, o.sink || .38];
  b.ell(bn, c, r * (1 + (o.ld || .20)), { k: r * (o.k || .75), res: r * .34, tag: 'lid' });
  b.ell(bn, [c[0] + g[0] * r * 1.0, c[1] + g[1] * r * 1.0, c[2] + g[2] * r * 1.0], [r * op[0], r * op[1], r * .92], { rot: [pit, yaw, o.tilt || 0], cut: true, k: r * .22, res: r * .26 });
  b.point('eye', c); b.eye('eyb', c, r, o.gaze || dir, { iris: o.iris, sclera: o.sclera || [.13, .10, .09], irisR: o.irisR || .90, pupil: o.pupil || 0, glow: o.glow || 0, lid: o.lid, seg: 12, metal: o.soft == null ? 1 : o.soft });
  const D = (a, t) => [g[0] * cos(a) + U[0] * sin(a) * t, g[1] * cos(a) + U[1] * sin(a) * t, g[2] * cos(a) + U[2] * sin(a) * t], lc = { col: o.lid, col2: o.lash || [.06, .045, .045], rough: .75, rim: .13, ao: false, grp: 'lid' };
  const D2 = t => { const d = D(2.55, t), k = (o.droop == null ? .42 : o.droop) * t; return [d[0] + R[0] * k, d[1], d[2] + R[2] * k]; };      // 眼皮外側低一點：半閉著是溫和的樣子，不是瞪人
  cap(b, 'lid', c, r * 1.045, D2(1), 1.52, lc); cap(b, 'lod', c, r * 1.035, D2(-1), 1.52, Object.assign({}, lc, { rim: .06 }));
  // 亮光永遠在畫面同一側：左右眼都往世界 +x 上方
  const gl = (q, u, w, e) => { const x = q * s, p = norm3([g[0] + R[0] * x + U[0] * u, g[1] + R[1] * x + U[1] * u, g[2] + R[2] * x + U[2] * u]); b.ball('egl', [c[0] + p[0] * r * .985, c[1] + p[1] * r * .985, c[2] + p[2] * r * .985], [r * w, r * w, r * .030], { rot: [-Math.asin(p[1]), Math.atan2(p[0], p[2]), 0], mode: 'skin', col: [.97, .98, 1], col2: [.97, .98, 1], em: e, rough: .2, lod: 1, ao: false, seg: 5 }); };
  gl(.36, .42, .175, .55); gl(-.30, -.40, .085, .30);
  if (o.lashes) for (let i = 0; i < 4; i++) { const a = .15 + i * .27, q = [g[0] * .62 + R[0] * sin(a) * .62 + U[0] * (.72 - i * .12), g[1] * .62 + R[1] * sin(a) * .62 + U[1] * (.72 - i * .12), g[2] * .62 + R[2] * sin(a) * .62 + U[2] * (.72 - i * .12)], n = norm3(q); b.spike(bn, [c[0] + n[0] * r * 1.02, c[1] + n[1] * r * 1.02, c[2] + n[2] * r * 1.02], [c[0] + n[0] * r * 1.45 + R[0] * r * .16, c[1] + n[1] * r * 1.45 + r * .12, c[2] + n[2] * r * 1.45 + R[2] * r * .16], r * .055, { mode: 'hair', col: [.05, .04, .04], sides: 3, seg: 3, lod: 0, ao: false, bend: [0, -r * .1, 0] }); }
};
// 腿：L = 關節表（quadBones 的名字），q = { f: 前腿粗, h: 後腿粗, paw, pawW, toe 顏色, foot: 'paw' | 'hoof' }，公尺
K.legs = function (b, L, q) {
  const P = (n, dx, dy, dz) => [L[n][0] + (dx || 0), L[n][1] + (dy || 0), L[n][2] + (dz || 0)], f = q.f, h = q.h || f, w = q.paw || f * 1.25;
  b.mirror(() => {
    b.with({ res: f * .55, k: f * .7, tag: 'leg' }, () => {
      b.cap(['hum', 'rad'], P('hum', 0, q.arm ? f * .8 : 0), P('rad'), f * (q.arm || 1.45), f * 1.06, { k: f * (q.arm ? 2.2 : 1), flat: [[1, 0, 0], q.arm ? .72 : 1] }); b.cap('rad', P('rad'), P('mc'), f * 1.05, f * .86); b.cap('mc', P('mc'), P('pawF', 0, f * .1), f * .84, f * .92);
      b.cap(['fem', 'tib'], P('fem', .004), P('tib'), h * (q.thigh || 2.1), h * 1.25, { flat: [[1, 0, 0], .74], tag: 'thigh', k: h * 1.3, w: 1.6 }); b.cap('tib', P('tib'), P('mt'), h * 1.22, h * .84, { w: 1.3 }); b.cap('mt', P('mt'), P('pawH', 0, h * .1), h * .84, h * .88);
    });
    if (q.foot === 'hoof') for (const [n, s] of [['pawF', f], ['pawH', h]]) for (const x of [-1, 1]) {
      const p = L[n], y = p[1]; b.lathe(n, [p[0] + x * s * .46, 0, p[2] + s * .28], [[s * .02, 0], [s * .60, .001], [s * .56, y * .45], [s * .46, y * .95], [s * .02, y * 1.05]], { mode: 'bone', col: q.hoof || [.16, .12, .10], col2: q.hoof2 || [.30, .23, .18], rough: .42, sides: 9, lod: 2, rot: [-.10, 0, 0] });
    }
    else for (const [n, s] of [['pawF', w], ['pawH', w * (q.pawH || 1.05)]]) b.group(s * .3, () => b.with({ res: s * .30, k: s * .26, tag: 'paw' }, () => { const p = L[n], l = n === 'pawH' ? q.hind || 1 : 1; b.ell(n, [p[0], s * .56, p[2] + s * .12 * l], [s * .92, s * .58, s * .95 * l]); for (const x of [-.56, 0, .56]) b.ell(n, [p[0] + x * s, s * .44, p[2] + s * (x ? .74 : .92) * l], [s * .36, s * .40, s * .42]); }));
    if (q.beans && q.foot !== 'hoof') for (const [n, s] of [['pawF', w], ['pawH', w * (q.pawH || 1.05)]]) { const p = L[n], l = n === 'pawH' ? q.hind || 1 : 1; b.ball(n, [p[0], .004, p[2] + s * .08], [s * .46, s * .10, s * .38], { mode: 'skin', col: q.beans, rough: .5, lod: 0, seg: 5 }); for (const x of [-.56, 0, .56]) b.ball(n, [p[0] + x * s, .004, p[2] + s * (x ? .78 : .95) * l], [s * .20, s * .09, s * .20], { mode: 'skin', col: q.beans, rough: .5, lod: 0, seg: 4 }); }
  });
};
// 繞著身體的繩圈：從軸心 c 往四面射到皮膚上。ax 圈面的傾角（繞 x），回傳點列；n 點數，out 離皮膚多遠
K.loop = function (b, hit, c, tilt, n, out) { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, d = [sin(a), cos(a) * sin(tilt), cos(a) * cos(tilt)], h = hit(c, d); p.push([h.p[0] + d[0] * out, h.p[1] + d[1] * out, h.p[2] + d[2] * out]); } return p; };
// 四足的關節表。o: f [x, 肩高, z] h [x, 髖高, z] by 身高 neck neck1 head jaw [y, z] pf ph 腳掌的關節高
K.joints = o => { const [fx, fy, fz] = o.f, [hx, hy, hz] = o.h, pf = o.pf || .022, q = o.hock || 1; return {
  body: [0, o.by, o.bz || 0], hips: [0, o.hy || o.by, hz * .85], chest: [0, o.cy || o.by, fz * .62], neck: [0, ...o.neck], neck1: [0, ...o.neck1], head: [0, ...o.head], jaw: [0, ...o.jaw], scap: [fx * .72, fy * 1.12, fz * .72],
  hum: [fx * .96, fy * .82, fz], rad: [fx * 1.03, fy * .54, fz - fy * .13], mc: [fx, fy * .22, fz + fy * .01], pawF: [fx, pf, fz + fy * .05],
  fem: [hx * .82, hy * .88, hz], tib: [hx * 1.12, hy * .56, hz + hy * .24 * q], mt: [hx * 1.04, hy * .26, hz - hy * .14 * q], pawH: [hx * 1.04, o.ph || pf, hz + hy * .03] }; };
// 臉：圓頭、口鼻、臉頰、大眼睛、鼻頭、一條笑的嘴。座標都以頭骨半徑為 1
//   F: sk 頭骨 [x,y,z]  sy  muz [[p, r, k]…]  chk [p, r]  eye { c, r, dir, o }  nose [p, r, 顏色]  side(sd) mid() 其他零件  mouth [[x,y]…] 右半邊的嘴線  phil [y0,y1] 人中  mw 線寬  mc 線的顏色  mth [x,y,z,r] 張開的嘴
K.face = function (b, h, F) {
  b.headS = h.s * b.q; K.head(b, h, () => {
    b.with({ res: F.res || .115, k: F.k || .34, tag: 'head' }, () => { b.ell('head', [0, F.sy == null ? .04 : F.sy, -.06], F.sk || [1.06, .90, .96], { tag: 'skull' }); for (const m of F.muz || []) b.ell('head', m[0], m[1], { tag: 'muzzle', k: m[2] || .24, res: m[3] || .08 }); });
    b.mirror(sd => { if (F.chk) b.ell('head', F.chk[0], F.chk[1], { tag: 'cheek', k: .30, res: .10 }); for (const m of F.muz2 || []) b.ell('head', m[0], m[1], { tag: 'muzzle', k: m[2] || .10, res: .055 }); K.eye(b, sd, F.eye.c, F.eye.r, F.eye.dir, F.eye.o); b.point('cheek', F.blush || [.74, -.40, .62]); if (F.side) F.side(sd); });
    if (F.mid) F.mid(); b.point('top', F.top || [0, 1.0, .05]); b.point('pat', F.pat || [0, .90, .30]); if (F.nose) K.noseBall(b, F.nose[0], F.nose[1], F.nose[2], F.nose[3]);
  });
  if (F.mth) { const [x, y, z, r] = F.mth, p = [x, h.p[1] + y * h.s, h.p[2] + z * h.s], s = h.s * r, ro = [F.mthR == null ? .25 : F.mthR, 0, 0]; b.bone('mth', 'head', p); b.ball('mth', p, [s, s * .92, s * .34], { mode: 'skin', col: [.36, .10, .13], col2: [.36, .10, .13], rough: .5, ao: false, rot: ro, seg: 8 }); b.ball('mth', [p[0], p[1] - s * .44, p[2] + s * .10], [s * .62, s * .42, s * .32], { mode: 'skin', col: [.90, .46, .48], rough: .4, ao: false, rot: ro, seg: 6 }); }
  const hit = b.toSkin(), mc = F.mc || [.30, .17, .16], w = F.mw || .017; if (F.phil) K.line(b, h, hit, [[0, F.phil[0]], [0, F.phil[1]]], w, mc, { even: 1, z: F.mz }); if (F.mouth) for (const x of [1, -1]) K.line(b, h, hit, F.mouth.map(p => [p[0] * x, p[1]]), w, mc, { z: F.mz }); return hit;
};
// 立體的小葉子、羽片、花瓣：從 a 長到 b，寬 w，side 是葉面的橫向，cup 是弧度
K.leaf = (b, bone, a, m, c, w, side, o) => b.strip(bone, [a, m, c], [w * .25, w, .0005], side, Object.assign({ mode: 'leaf', cup: .35, trans: .5, rough: .5, seg: 6, lod: 1 }, o));
// 臉上的線（嘴、眉）：貼著皮膚的一條細線。hit = b.toSkin()（身體都做完之後），pts = 頭的座標裡的 [x, y]，往 +z 射到皮膚上
K.line = function (b, H, hit, pts, w, col, o) { o = o || {}; const q = pts.map(p => { const h = hit([H.p[0] + p[0] * H.s, H.p[1] + p[1] * H.s, H.p[2] + (o.z || .2) * H.s], [0, 0, 1]); b.pts.push({ n: 'line', p: h.p }); return [h.p[0] + h.n[0] * w * H.s * .8, h.p[1] + h.n[1] * w * H.s * .8, h.p[2] + h.n[2] * w * H.s * .8]; }), n = q.length; b.rod(o.bone || 'head', q, q.map((_, i) => H.s * w * (o.even ? 1 : .45 + .55 * sin(PI * (i + .35) / (n - .3)))), { mode: 'skin', col, rough: .55, sides: 5, seg: (n - 1) * 3, lod: 1, ao: false }); };
// 鼻頭：一顆亮亮的小三角
K.noseBall = (b, c, r, col, o) => { b.ball('head', c, r, Object.assign({ mode: 'skin', col, col2: mix3(col, [1, 1, 1], .25), rough: .22, lod: 2, seg: 8 }, o)); };

// ===============================================================================================================
// 上色小工具
// ===============================================================================================================
// 眼睛四周：毛收短、眼眶深色、眉眼之間亮一點
K.eyes = function (v, H, r, rimC, k) { const d = v.dist('eye') / H.s; v.mix(rimC, sst(r * 1.42, r * 1.16, d) * (k == null ? .85 : k)); v.fur *= sst(r * 1.12, r * 1.75, d); if (v.w('lid') > .5 && d < r * 1.3) v.fur = 0; v.ao = max(v.ao, .80 * sst(r * 2.4, r * 1.5, d)); const m = v.dist('line') / H.s; v.fur *= sst(.03, .15, m); return d; };
K.nose = (v, c) => { if (v.w('nose') > .35) { v.base(c); v.pat = 0; v.fur = 0; v.mode = 'skin'; v.rough = .28; v.em = 0; } const m = v.mouth(); if (m > .02) { v.mix([.42, .13, .13], m); v.pat *= 1 - m; v.fur *= 1 - m; if (m > .5) { v.fur = 0; v.mode = 'skin'; v.rough = .4; } } };
// 臉頰的紅暈
K.blush = (v, name, r, c, k) => v.mix(c, v.near(name, r * .15, r) * (k || .5));
// 羽片：一排一排錯開的圓弧，(a, b) 以一片為 1，b 往後；回傳邊線 0..1
K.scallop = (a, b, w) => { const j = Math.round(b), o = (j & 1) * .5, i = Math.round(a + o) - o; return sst(w || .52, (w || .52) + .20, hyp((a - i) * 1.05, b - j + .28)); };
// 祥雲捲：平面上一個捲雲的線條，回傳 0..1（.5 是邊）。(x, y) 以捲心為原點、半徑 1
K.curl = function (x, y, w) { const r = hyp(x, y), a = Math.atan2(y, x); if (r > 1.25) return 0; const s = fr(r * 1.55 - a / TAU + .08), l = abs(s - .5) * 2; return (1 - sst(w || .34, (w || .34) + .5, 1 - l) * 1) * 0 + sst(.35, .75, l) * sst(1.2, .95, r); };

// ===============================================================================================================
// 四足的姿勢：先照速度走路（mobKit 的步態或兔子跳），再疊上通道
//   G = { gait: 'walk' | 'hop', walk, trot, stride, lift, bounce, hd: [身, 頸, 頸1, 頭] 低頭吃東西的角度, drop: 趴下降多少, rump: 坐下時臀的半徑, sideR: 側躺時的半徑, tails: [骨名…], ears: 骨名數, earUp, look, tailUp, curlTail }
// ===============================================================================================================
// ---------------------------------------------------------------------------------------------------------------
// 鳥。骨頭：body、nk0…nkN 頸、head、jaw 下喙、tail、每側 wg 翅膀、wf0…wf3 飛羽、fem shin foot 腿
// ---------------------------------------------------------------------------------------------------------------
// 收著的翅膀（在 b.mirror 裡）。S 肩 [x,y,z]，L 收起來的長度，h 高，n 飛羽數，w 羽寬，col/tip 顏色；張開時飛羽像扇子一樣往外展
K.wing = function (b, S, L, h, o) {
  o = o || {}; const q = o.th || .026, wr = [S[0] + q * .6, S[1] - h * .10, S[2] - L * .22]; b.bone('wg', 'body', S, { flow: [0, -.25, -1] }); for (let i = 0; i < 4; i++) b.bone('wf' + i, 'wg', [wr[0], wr[1], wr[2]], { flow: [0, -.2, -1] });
  b.group(.02, () => b.with({ res: o.res || .011, k: .02, tag: 'wing' }, () => { b.ell('wg', [S[0] + q * .5, S[1] - h * .30, S[2] - L * .20], [q, h * .52, L * .32], { rot: [.15, 0, o.roll || .12] }); b.ell('wg', [S[0] + q * .5, S[1] - h * .36, S[2] - L * .42], [q * .92, h * .42, L * .30], { rot: [.22, 0, o.roll || .12] }); }));
  const n = o.n || 8; for (let i = 0; i < n; i++) { const u = i / (n - 1), bi = Math.min(3, Math.floor(u * 4)), l = L * (o.l0 == null ? .62 : o.l0) + L * (.40 - .02 * n * 0) * u * (o.l1 || 1), a = .30 - u * .24, x = wr[0] + q * (.55 - u * .5) + .002, y = wr[1] - h * (.52 - u * .40), z = wr[2] - L * .06; b.strip('wf' + bi, [[x, y, z], [x + .006, y - sin(a) * l * .5, z - cos(a) * l * .5], [x - .004, y - sin(a) * l, z - cos(a) * l]], [(o.w || .02) * .7, o.w || .02, (o.w || .02) * .35], [0, 1, 0], { mode: 'feather', cup: .22, trans: .3, rough: .6, seg: 5, lod: 2, col: o.col, col2: u > (o.dark || .5) ? o.tip || o.col : o.mid || o.col, grp: u > (o.dark || .5) ? 'pri' : 'sec' }); }
};
K.birdRig = r => { for (const s of ['L', 'R']) r.addLeg('fem' + s, 'shin' + s, null, 'foot' + s, {}); };
// 腿：hip、膝（腳踝，往後彎）、腳；t 趾長；web 蹼
K.birdLeg = function (b, H, N, F, o) {
  b.bone('fem', 'body', H, { flow: [0, -1, 0] }); b.bone('shin', 'fem', N, { flow: [0, -1, 0] }); b.bone('foot', 'shin', F, { flow: [0, 0, 1] }); const r = o.r, t = o.t, c = { mode: 'skin', col: o.col, col2: o.col2 || o.col, rough: .5, lod: 2, sides: 6 };
  b.cap('fem', H, [H[0] + (N[0] - H[0]) * .7, H[1] + (N[1] - H[1]) * .7, H[2] + (N[2] - H[2]) * .7], o.th || r * 3, r * 1.5, { tag: 'thigh', k: r * 2, res: .010 }); b.rod('fem', [[H[0] + (N[0] - H[0]) * .5, H[1] + (N[1] - H[1]) * .5, H[2] + (N[2] - H[2]) * .5], N], [r, r * 1.15], Object.assign({ seg: 2 }, c)); b.ball('shin', N, r * 1.3, Object.assign({}, c, { mode: 'skin', seg: 4 })); b.rod('shin', [N, [F[0], F[1] + .002, F[2]]], [r, r * .9], Object.assign({ seg: 2 }, c));
  for (const a of [-.50, 0, .50]) b.rod('foot', [F, [F[0] + sin(a) * t * .5, F[1] * .62, F[2] + cos(a) * t * .5], [F[0] + sin(a) * t, r * .5, F[2] + cos(a) * t]], [r * .95, r * .85, r * .45], Object.assign({ seg: 3 }, c)); b.rod('foot', [F, [F[0], r * .5, F[2] - t * .42]], [r * .9, r * .35], Object.assign({ seg: 2 }, c, { lod: 1 }));
  if (o.web) for (const k of [-1, 1]) b.web('foot', [F, [F[0] + k * .01, F[1] * .5, F[2] + t * .5], [F[0], r * .6, F[2] + t * .97]], 'foot', [F, [F[0] + k * sin(.5) * t * .5, F[1] * .5, F[2] + cos(.5) * t * .5], [F[0] + k * sin(.5) * t * .95, r * .6, F[2] + cos(.5) * t * .95]], { mode: 'skin', col: o.col, col2: o.col2 || o.col, rough: .5, ribs: 1, nu: 4, nv: 2, lod: 1 });
};
// G: { nk: 頸骨數, drop 蹲下降多少, stride, lift, hd: [身, …每節頸, 頭] , tuck: 睡覺時頭轉到背上, one: 單腳睡, up: 飛起來的高度（由 D.air 管） }
K.bird = function (r, A, e, G) {
  const B = r.B, b = e.be, c = b.c, s = r.st, t = A.t, R = r.rest, by = B.body * 3, f = c.fly, N = G.nk; AN.biped(r, A, e, { stride: G.stride || .6, lift: G.lift || .05 }); const run = s.run * (1 - f), wp = s.ph * TAU, H = r.legs[0].len; if (!r.nb) { r.nb = []; for (let i = 0; i < N; i++) r.nb.push(B['nk' + i]); }
  const sit = max(c.sit, c.lie, c.curl) * (1 - f), hop = c.hop * (G.hopH || H), flap = c.flap; s.fp = fr((s.fp || 0) + r.dt * (G.beat || 3.4) * (1 + .6 * (1 - f))); const fa = sin(s.fp * TAU), D = G.hd || [.5, .5, .5, .2], h = c.hd * (1 - f);
  r.mov(B.body, 0, hop - sit * (G.drop || H * .6) - c.sq * H * .12 + abs(sin(wp)) * .012 * run * (G.bob || 1) - f * fa * .02, 0); const lie = max(c.lie, c.curl);
  r.rot(B.body, D[0] * h + c.bow * .35 - c.rear * .55 + f * .10 - run * .04, c.spin, sin(wp) * (G.waddle == null ? .12 : G.waddle) * run + c.lean); const lk = K.lookAt(r, A, e, (1 - .9 * c.eye) * (1 - .8 * h) * (1 - c.tuck), b.def.h * .85), Y = lk[0] + c.hy, X = lk[1] + c.hp, bobN = sin(wp * 2) * .07 * run;
  let sum = 0; for (let i = 0; i < N; i++) { const x = (D[i + 1] || 0) * h + (i ? -bobN : bobN) * (i < N - 1 ? 1 : 0) + f * ((G.fn && G.fn[i]) || 0) + c.tuck * ((G.tn && G.tn[i]) || 0) + (c.neck < 0 && G.rn ? -c.neck * G.rn[i] : c.neck * (i ? .1 : -.12)) + sit * ((G.sn && G.sn[i]) || 0) + X * .25 / N; sum += x; r.rot(r.nb[i], x, Y * .5 / N + c.tuck * ((G.ty && G.ty[i]) || 0), c.hr * .4 / N); }
  r.rot(B.head, (D[N + 1] || 0) * h + X * .75 + c.tuck * (G.th || 0) - min(0, c.neck) * (G.rh || 0) + f * (G.fh || 0) + D[0] * -.5 * h * 0 - (G.keep || 0) * sum * (1 - h) * (1 - c.tuck), Y * .5 + c.tuck * (G.thy || 0), c.hr * .6 + Y * .1 - sin(wp) * .08 * run); r.mov(B.head, 0, 0, c.reach * .03);
  // 翅膀：w 張開、拍動
  const w = clamp(max(c.wing, f, flap * .8), 0, 1), am = max(flap * .75, f * (G.amp || .62)); for (const [S, k] of [['L', 1], ['R', -1]]) { const wg = B['wg' + S]; if (wg == null) continue; const up = r.spring(w * (G.open || 1.30) + am * fa + (s.turn || 0) * -.05 * k * f, 6, .7); r.rot(wg, w * .10, k * w * (G.fwd || .0), k * (up + c.puff * .10)); for (let i = 0; i < 4; i++) r.rot(B['wf' + i + S], -w * ((G.fan0 || .12) + i / 3 * (G.fan || 1.35)), 0, k * am * .35 * sin(s.fp * TAU - .9) * (.4 + i * .2)); }
  if (B.tail != null) { r.rot(B.tail, r.spring((c.tu + (G.tailUp || 0)) * .5 - hop * 2 + sit * .1 + f * .15, 2.4, .35), r.spring(-(s.turn || 0) * .12 + sin(t * 17) * .30 * c.tw, 3, .4), 0); }
  // 腳
  for (const L of r.legs) { const sd = L.side; L.tz += c.sit * .01 - D[0] * h * 0; if (hop > .001) L.ty += max(0, hop - H * .08) * .95, L.fp += .6 * c.hop; if (c.spin) { const x = L.tx, z = L.tz, C = cos(c.spin), S = sin(c.spin); L.tx = x * C + z * S; L.tz = -x * S + z * C; L.fy = c.spin; } if (f > .01) { L.follow = max(L.follow, f); L.fp += f * (G.trail == null ? 1.2 : G.trail); } if (G.one && sd < 0) { const o = r.spring(max(c.lie, c.curl) * 0 + (b.action === 'sleep' ? sst(1, 2, b.at) : 0), 1.2, 1); L.ty += o * H * .42; L.fp += o * 1.4; L.tx *= 1 - .4 * o; } if (sd > 0 && c.paw > .01) { L.ty += c.paw * H * .35; L.tz += c.paw * H * .3; L.fp += c.paw * .8; } if (c.dig > .01) { const u = sin(t * 9 + (sd > 0 ? 0 : PI)); L.tz -= c.dig * H * .35 * u; L.ty += c.dig * H * .25 * max(0, cos(t * 9 + (sd > 0 ? 0 : PI))); L.fp += c.dig * .5 * max(0, u); } }
  if (f > .01 && G.trail !== 0) r.rot(B.body, 0, 0, clamp((s.turn || 0) * .25, -.4, .4) * f);
  const bb = 1 + .8 * max(c.eye, lie); r.scl(B.body, 1 + A.br * .012 * bb + c.puff * .10 + c.sq * .04, 1 + A.br * .012 * bb + c.puff * .08 - c.sq * .04, 1 + c.puff * .03); r.rot(B.jaw, c.jaw * (G.jaw || .5), 0, 0); K.mth(r, c); K.lids(r, c); if (G.extra) G.extra(r, A, e, G, c, fa);
};
const EY = 1.42;      // 上眼皮全閉的角度（下眼皮上來 .72 會合）
K.mth = (r, c) => { const m = r.B.mth; if (m == null) return; const j = sst(.10, .55, c.jaw); r.scl(m, max(.01, j * (.75 + .25 * c.jaw)), max(.01, j * (.55 + .6 * c.jaw)), max(.01, j)); };
K.lids = function (r, c) { const B = r.B, bl = 0; if (B.lidL == null) return; const ey = max(clamp(c.eye, 0, 1), c.bk || 0), up = ey * EY, lo = clamp(max(c.smile * .95 * (1 - ey), ey * .74), 0, 1.1); void bl; const G = r.M.b.eyeG, q = G ? sst(.35, 1, ey) * G[3] : 0; for (const s of ['L', 'R']) { r.rot(B['lid' + s], up, 0, 0); r.rot(B['lod' + s], -lo, 0, 0); { const w = 1 - sst(.18, .42, ey); if (B['egl' + s] != null && w < 1) r.scl(B['egl' + s], max(.01, w), max(.01, w), max(.01, w)); } if (q) r.mov(B['eyb' + s], -G[0] * q * (s === 'L' ? 1 : -1), -G[1] * q, -G[2] * q); } };
// 看哪裡：指定的點，否則主角（引擎算好了 A.look）；回傳 [yaw, pitch]
const LK = [0, 0];
K.lookAt = function (r, A, e, k, h) {
  const b = e.be, p = b.eyeAt; let y = 0, q = 0; if (p) { y = Math.atan2(p.x - e.x, p.z - e.z) - e.yaw; y = ((y % TAU) + TAU) % TAU; if (y > PI) y -= TAU; q = -Math.atan2(p.y - e.y - e.air - h, max(.3, hyp(p.x - e.x, p.z - e.z))); if (abs(y) > 2) { y = 0; q = 0; } } else if (A.look > 0) { y = A.lookYaw * A.look * 1.1; q = A.lookPitch * A.look; }
  const run = r.st.run || 0, n1 = sin(A.t * .37 + 1.3) * sin(A.t * .23), n2 = sin(A.t * .53 + 4); y += (1 - run) * n1 * .35 * (p ? .2 : 1); q += (1 - run) * n2 * .07; k *= 1 - .75 * run; LK[0] = r.spring(clamp(y, -1.15, 1.15) * k, 1.7, .82); LK[1] = r.spring(clamp(q, -.6, .55) * k, 1.7, .85); return LK;
};
// 一串骨頭的次要動作：頭一節給目標，後面的跟著慢半拍（每一節一個彈簧，最多用 n 個）
K.sway = function (r, T, x, y, z, o) { const n = T.length, m = min(n, o.n || 3); let px = x, py = y; for (let i = 0; i < n; i++) { if (i < m) { px = r.spring(px, (o.f || 2.4) * (1 - i * .16), o.d || .30); py = r.spring(py, (o.f || 2.4) * (1 - i * .16), o.d || .30); } r.rot(T[i], (i ? px * (o.k || .5) : px) + (o.bx || 0), (i ? py * (o.k || .5) : py) + (o.by || 0), i ? 0 : z || 0); } };

// 兔子跳：c 是週期的位置，照走過的距離前進；兩隻後腳一起蹬，前腳先落地
K.hop = function (r, A, e, G) {
  const B = r.B, s = r.st, v = s.v, run = sst(.05, .35, v), H = r.legs[0].len, fast = sst(G.walk, G.trot, v), L = (G.stride || .30) * (1 + .75 * fast); s.ph = fr(s.ph + v * r.dt / L); if (run < .05 && s.ph > .03) s.ph = fr(s.ph + r.dt * 2.2 * (1 - s.ph + .2)) < s.ph && s.ph > .5 ? 0 : s.ph + r.dt * 2.2 * (1 - s.ph); s.run = run;
  const c = s.ph, a = run, air = clamp((c - .12) / .62, 0, 1), up = (G.lift || .5) * H * (1 + .55 * fast) * sin(PI * air) * a, pit = (-.40 * gs(c - .25, .14) + .32 * gs(c - .66, .13)) * a, ext = (gs(c - .38, .17) - .7 * gs(c - .92, .13)) * a, sq = (gs(c - .05, .07) + gs(c - .97, .06) * .7 + gs(c - .78, .07) * .6) * a, sw = min(L * .30, H * .55);
  r.mov(B.body, 0, up - sq * H * .13, 0); r.rot(B.body, pit, 0, 0); r.rot(B.hips, ext * .34, 0, 0); r.rot(B.chest, -ext * .14, 0, 0); r.rot(B.neck, -pit * .5, 0, 0); r.rot(B.head, -pit * .35, 0, 0); s.up = up; s.sq = sq; s.ext = ext;
  for (const g of r.legs) {
    const hind = !g.front, st = g.side > 0 ? 0 : hind ? .012 : .06; let q = fr(c + 1 - st), z, y, lp; g.on = true;
    if (hind) { const b = min(.26, 1.25 * sw / L); if (q < b) { const u = q / b; z = -1.25 * sw * u; y = 0; lp = 1.0 * u * u; } else { const u = (q - b) / (1 - b), k = sst(.12, .92, u); z = -1.25 * sw + 1.25 * sw * k + sw * .2 * sin(PI * k) * k; y = up * (1 - k * .5) + H * .10 * sin(PI * min(1, u * 1.1)); lp = 1.0 * (1 - sst(.15, .8, u)); } }
    else if (q < .66) { const u = q / .66, k = sst(.1, .95, u); z = sw * 1.1 * k; y = up * .95 + H * .10 * sin(PI * u); lp = .8 * sin(PI * min(1, u * 1.15)) * (1 - .4 * k); } else { const b = min(.28, 1.5 * sw / L), u = (q - .66) / b, w = clamp((q - .66 - b) / max(.02, .34 - b), 0, 1); z = u < 1 ? sw * 1.1 - L * b * u : (sw * 1.1 - L * b) * (1 - sst(0, 1, w)); y = u < 1 ? 0 : H * .08 * sin(PI * w); lp = u < 1 ? .35 * u * u : .35 * (1 - w); }
    g.tx = g.rx; g.tz = g.rz + z * a; g.ty = g.ry + y * a; g.lp = lp * a; g.fp = lp * a * (hind ? .8 : 1.1); g.st = y === 0;
  }
};

K.quad = function (r, A, e, G) {
  const B = r.B, b = e.be, c = b.c, s = r.st, t = A.t, R = r.rest, by = B.body * 3, hp = B.hips * 3, sh = B.humL * 3, H0 = r.legs[0].len, H1 = r.legs[1].len;
  if (!G.o) G.o = { walk: G.walk, trot: G.trot, stride: G.stride, lift: (G.lift || 1) * H0 * .20, bounce: G.bounce == null ? 1 : G.bounce, flex: G.flex, sway: G.sway, look: 0 };
  if (G.gait === 'hop') K.hop(r, A, e, G); else AN.quad(r, A, e, G.o); const run = s.run || 0, st = 1 - run, br = A.br;
  // ---- 坐：繞著臀轉，前腳站直；角度由前腿長決定（算一次）
  if (G.sa == null) { const dy = R[sh + 1] - R[hp + 1], dz = R[sh + 2] - R[hp + 2], want = R[sh + 1] * (G.sitH || 1); let a = 0; for (; a < 1.2; a += .02) if (G.rump + dy * cos(a) + dz * sin(a) >= want) break; G.sa = G.sit != null ? G.sit : a; }
  const sit = c.sit * (1 - c.lie) * (1 - c.side), lie = max(c.lie, c.curl), piv = (k, ang, low) => { if (k < .002) return; const y = R[hp + 1] - R[by + 1], z = R[hp + 2] - R[by + 2], a = -ang * k, C = cos(a), Z = sin(a); r.rot(B.body, a, 0, 0); r.mov(B.body, 0, y - (y * C - z * Z) - (R[hp + 1] - low) * k, z - (y * Z + z * C)); };
  piv(sit, G.sa, G.rump); r.rot(B.hips, -sit * .25, 0, 0); r.rot(B.neck, sit * G.sa * .35, 0, 0); r.rot(B.neck1, sit * G.sa * .30, 0, 0); r.rot(B.head, sit * G.sa * .30, 0, 0);
  const re = c.rear * (1 - lie); piv(re, 1.15, R[hp + 1] * .86); r.rot(B.neck, re * .45, 0, 0); r.rot(B.head, re * .45, 0, 0);
  // ---- 趴、蜷
  const drop = (G.drop || H0 * .6) * lie; r.mov(B.body, 0, -drop - (G.sink || 0) * (1 - .55 * run) * (1 - sit) * (1 - lie) * (1 - c.rear), 0); const q = c.curl, kc = G.curl || 1; const kh = kc * (G.curlH == null ? 1 : G.curlH); r.rot(B.hips, 0, -q * .55 * kh, 0); r.rot(B.chest, 0, q * .18 * kc, 0);
  if (G.nap == null) {      // 睡著時脖子要低多少，下巴才剛好放在前腳上（由骨架算一次）
    const hs = r.M.b.headS || 0, N = B.neck * 3, N1 = B.neck1 * 3, HB = B.head * 3, dr = G.drop || H0 * .6, want = hs * (G.chin || .80) + dr; let a = 0; if (hs && kc) for (; a < 2.2; a += .02) { const a1 = a * .5, y1 = R[N + 1] + (R[N1 + 1] - R[N + 1]) * cos(a1) - (R[N1 + 2] - R[N + 2]) * sin(a1), y2 = y1 + (R[HB + 1] - R[N1 + 1]) * cos(a) - (R[HB + 2] - R[N1 + 2]) * sin(a); if (y2 <= want) break; } G.nap = a;
  }
  r.rot(B.neck, q * G.nap * .5, q * .16 * kc, 0); r.rot(B.neck1, q * G.nap * .5, q * .12 * kc, 0); r.rot(B.head, q * (.10 - G.nap), q * .08 * kc, -q * .14);
  // ---- 前低後高（伸懶腰、撲玩）
  r.rot(B.body, c.bow * .42, 0, 0); r.mov(B.body, 0, -c.bow * H1 * .30, -c.bow * H1 * .10); r.rot(B.neck, -c.bow * .35, 0, 0); r.rot(B.head, -c.bow * .25, 0, 0);
  // ---- 跳、壓低、轉身、左右晃
  const hop = c.hop * H0; r.mov(B.body, 0, hop - c.sq * H0 * .22, 0); r.rot(B.body, 0, c.spin, c.lean); r.rot(B.hips, 0, 0, -c.lean * .4);
  // ---- 低頭到地
  const D = G.hd || [.12, .6, .4, .2], h = c.hd * (1 - .6 * sit); r.rot(B.body, D[0] * h * (1 - lie), 0, 0); r.rot(B.neck, D[1] * h, 0, 0); r.rot(B.neck1, D[2] * h, 0, 0); r.rot(B.head, D[3] * h, 0, 0); r.mov(B.body, 0, -D[0] * h * H1 * .35 * (1 - lie), 0);
  // ---- 側躺、翻肚
  const roll = c.side * 1.38 + c.belly * 2.75; if (roll > .01) { const k = sst(0, 1.2, roll), sy = R[by + 1]; r.lying = k > .3; r.rot(B.body, 0, 0, roll * (G.rollS || 1)); r.mov(B.body, 0, (-(sy - (G.sideR || H0 * .5))) * k * (1 - lie) + drop * k * 0, 0); for (const L of r.legs) { L.follow = max(L.follow, k); L.lp += .55 * k * (L.front ? 1 : .8); L.fp += .75 * k; } r.rot(B.neck, 0, -c.side * .1, -c.side * .55 - c.belly * .5); r.rot(B.head, 0, 0, -c.side * .35 - c.belly * .4); }
  // ---- 看、歪頭、點頭
  const lk = K.lookAt(r, A, e, (G.look == null ? 1 : G.look) * (1 - .92 * c.eye) * (1 - .8 * h) * (1 - .7 * q) * (1 - roll * .3), b.def.h * .8); const Y = lk[0] + c.hy, X = lk[1] + c.hp; r.rot(B.neck, X * .2, Y * .28, c.hr * .25); r.rot(B.neck1, X * .25, Y * .28, c.hr * .3); r.rot(B.head, X * .55, Y * .44, c.hr * .6 + Y * .08); r.mov(B.neck, 0, c.neck * H1 * .25, c.reach * H1 * .3);
  // ---- 腳
  const cs = cos(c.spin), sn = sin(c.spin); for (const L of r.legs) {
    const f = L.front, sd = L.side; L.on = true;
    if (sit > .01) { if (f) L.tz = lerp(L.tz, L.rz - (R[sh + 2] - R[hp + 2]) * (1 - cos(G.sa)) + .1 * H1 * .3, sit); else { L.tz = lerp(L.tz, L.rz + (G.sitZ == null ? .30 : G.sitZ) * H0, sit); L.tx = lerp(L.tx, L.rx + sd * (G.sitX == null ? .16 : G.sitX) * H0, sit); } }
    if (lie > .01) { const a = f ? q * .18 * kc : -q * .55 * kh, z = L.rz + (f ? lerp((G.lieF == null ? .45 : G.lieF), G.lieF1 == null ? .80 : G.lieF1, q * (kc ? 1 : 0)) * H1 : (G.lieH == null ? .22 : G.lieH) * H0), x = L.rx * (f ? .86 : 1.18); L.tx = lerp(L.tx, x * cos(a) + z * sin(a), lie); L.tz = lerp(L.tz, -x * sin(a) + z * cos(a), lie); if (f) { L.lp = lerp(L.lp, -.9, lie * (G.lieLp == null ? 1 : G.lieLp)); L.fp = lerp(L.fp, 0, lie); } else if (G.lieHp !== 0 && G.gait !== 'hop') { L.lp = lerp(L.lp, -(G.lieHp || 1.05), lie); L.fp = lerp(L.fp, 0, lie); } }
    if (G.fold && lie > .01) { L.on = false; const F = G.fold, S = sd > 0 ? 'L' : 'R', k = lie; if (f) { r.rot(B['hum' + S], F[0] * k, 0, sd * .10 * k); r.rot(B['rad' + S], F[1] * k, 0, 0); r.rot(B['mc' + S], F[2] * k, 0, 0); } else { r.rot(B['fem' + S], F[3] * k, 0, sd * .16 * k); r.rot(B['tib' + S], F[4] * k, 0, 0); r.rot(B['mt' + S], F[5] * k, 0, 0); } }      // 長腿的把腿收在身下
    if (c.bow > .01 && f) L.tz += c.bow * H1 * .42;
    if (hop > .001) { const k = sst(.04, .5, c.hop); L.ty += max(0, hop - H0 * .06) * .92; L.tz += (f ? .14 : -.20) * H0 * k; L.lp += (f ? .5 : .5) * k; L.fp += .5 * k; }
    if (re > .01 && f) { L.follow = max(L.follow, re); L.lp += .9 * re; L.fp += .9 * re; }
    if (f) { const u = c.dig > .01 ? sin(t * 13 + (sd > 0 ? 0 : PI)) : 0; if (c.dig > .01) { L.tz += c.dig * H1 * (.18 + .30 * u); L.ty += c.dig * H1 * .24 * max(0, cos(t * 13 + (sd > 0 ? 0 : PI))); L.lp += c.dig * (.25 - .35 * u); L.fp += c.dig * .4; } if (sd > 0 && c.paw > .01) { L.ty += c.paw * H1 * (G.pawUp || .62); L.tz += c.paw * H1 * .55; L.tx -= c.paw * L.rx * .3; L.lp += c.paw * .15; L.fp += c.paw * .9; } }
    if (c.spin) { const x = L.tx, z = L.tz; L.tx = x * cs + z * sn; L.tz = -x * sn + z * cs; L.fy = c.spin; }
  }
  // ---- 呼吸、嘴、眼皮
  const bb = lerp(1, 1.9, max(c.eye, lie)) * (G.breath || 1); r.scl(B.chest, 1 + br * .012 * bb, 1 + br * .010 * bb, 1); r.scl(B.body, 1 + br * .013 * bb + c.sq * .05, 1 + br * .012 * bb - c.sq * .05 + c.puff * .06, 1); r.scl(B.hips, 1 + br * .010 * bb + c.sq * .04, 1 + br * .008 * bb, 1);
  r.rot(B.jaw, c.jaw * (G.jaw || .5), 0, 0); K.mth(r, c); K.lids(r, c); if (G.extra) G.extra(r, A, e, G, c);
  // ---- 耳朵：往後貼（−1）到豎起（1），走動時晚半拍
  if (B.earL != null) { const eu = r.spring(c.ear - run * .35 - (s.up || 0) / H0 * .9 - c.hop * .8 - .25 * h, 3.4, .34), es = r.spring(-(s.turn || 0) * .10, 2.6, .35), tw = sin(t * 1.7) > .93 ? sin(t * 38) * .18 : 0, tw2 = sin(t * 1.27 + 2) > .95 ? sin(t * 41) * .18 : 0, E = G.ear || { x: .55, y: 0, z: .12 };
    for (const [S, k, w] of [['L', 1, tw], ['R', -1, tw2]]) { r.rot(B['ear' + S], -(-eu) * -E.x + w * .3 - (k > 0 ? c.er : -c.er) * .2, k * (E.y * (eu < 0 ? eu : 0)) + w, k * (-E.z * (eu < 0 ? -eu : -eu * .4)) + es + c.er * .5); for (let i = 1; B['ear' + i + S] != null; i++) r.rot(B['ear' + i + S], (E.x * -eu * .55 + (G.droop || 0) * (1 - .6 * max(0, eu)) + .03 * sin(t * 1.3 + k + i)) * (E.f || 1), 0, es * .8 + k * (E.z2 || 0) * eu); } }
  // ---- 尾巴
  if (G.tails && !r.tset) r.tset = G.tails.map(n => { const a = []; for (let i = 0; B[n.replace('#', i)] != null; i++) a.push(B[n.replace('#', i)]); return a; });
  if (r.tset) for (let k = 0; k < r.tset.length; k++) { const T = r.tset[k], n = T.length, ph = k * 2.1, wg = c.wag * (G.wagK || 1), w = sin(t * (3 + 9 * c.tw) + ph) * (.06 + .42 * c.tw) + sin(t * 1.15 + ph) * .16 * wg, up = (c.tu + (G.tailUp || 0)) * (1 - lie) - run * .10 + (s.up || 0) / H0 * -.5 + sin(t * .9 + ph) * .05, wrapY = -q * (G.curlTail == null ? .55 : G.curlTail);
    const X0 = r.spring(up - c.hop * .3 + sit * (G.sitTail == null ? G.sa * .9 : G.sitTail), 1.9, .34), Y0 = r.spring(w - (s.turn || 0) * .14 * run + sin(s.ph * TAU) * .10 * run, 2.3, .30); for (let i = 0; i < n; i++) { const u = i / n; r.rot(T[i], (i ? X0 * .10 : X0) + sin(t * 1.25 - i * .75 + ph) * .045 - lie * (i ? (G.lieTail1 == null ? .10 : G.lieTail1) : (G.lieTail == null ? .45 : G.lieTail)) + sit * (i ? -.10 : 0), (i ? .55 * (sin(t * (3 + 9 * c.tw) + ph - i * .85) * (.06 + .42 * c.tw) + sin(t * 1.15 + ph - i * .7) * .15 * wg) : Y0) + wrapY * (i ? 1 : .4) + sin(s.ph * TAU - i * .7) * .06 * run, 0); void u; } }
};

// ===============================================================================================================
// 通用動作。fn(b 靈獸, g 目標通道, t 動作開始後的秒數)
// ===============================================================================================================
const J = (t, p, a) => { const u = fr(t / p); return u < a ? 4 * (u / a) * (1 - u / a) : 0; };      // 一下一下跳：週期 p、其中 a 在空中
K.J = J;
BE.acts = Object.assign(BE.acts, {
  idle: { fn() { } },
  sit: { fn(b, g, t) { g.sit = 1; g.eye = max(g.eye, .1 * sst(20, 40, t)); } },
  sleepy: { fn(b, g, t) { const u = fr(t / 5.2), n = sst(.05, .62, u) * sst(1, .72, u); g.sit = 1; g.eye = .35 + .62 * n; g.hp = .55 * n; g.ear = -.3 - .3 * n; g.hr = .12 * sin(t * .6); if (u > .84 && u < .99) { g.jaw = sin((u - .84) / .15 * PI); g.hp = -.35 * g.jaw; g.eye = max(g.eye, g.jaw * .9); } g.wag = 0; } },
  sleep: { fn(b, g, t) { const c = sst(.6, 2.6, t); g.lie = sst(0, .8, t); g.curl = c * (b.def.curl == null ? 1 : b.def.curl); g.eye = sst(1, 2.6, t); g.ear = -.45 * c; g.wag = .05; g.smile = .25 * c; if (sin(t * .7) > .985) g.er = .5; } },
  eat: { once: true, dur: 4, fn(b, g, t) { g.hd = sst(0, .35, t); const u = fr(t * 2.6); g.jaw = .55 * max(0, sin(u * TAU)); g.hp = .06 * sin(t * 2.6 * TAU); g.ear = .1; g.smile = .4; g.eye = .12; g.tw = .25; b.beat(.78, .4, 'bite'); } },
  pet: { once: true, dur: 3, fn(b, g, t) { const u = sst(0, .5, t); g.sit = .0; g.eye = .97 * sst(.15, .6, t); g.smile = 1; g.hp = -.22 * u; g.hr = .24 * sin(t * 2.6) * u; g.hy = .16 * sin(t * 1.9) * u; g.lean = .10 * sin(t * 1.3) * u; g.ear = -.55 * u; g.tw = .55; g.tu = .4; g.neck = .5 * u; g.puff = .6; } },
  happy: { once: true, dur: 2.2, fn(b, g, t) { g.hop = J(t, .55, .72) * .62; g.sq = fr(t / .55) > .76 ? 1 : 0; g.spin = TAU * sst(.55, 1.65, t); g.ear = .6; g.tw = 1; g.tu = .6; g.smile = 1; g.eye = .15; g.jaw = .35; if (t > 1.7) { g.spin = TAU; } if (t > 2.05) { b.c.spin = b.c.spin - TAU * Math.round(b.c.spin / TAU); g.spin = 0; } } },
  play: { once: true, dur: 5, fn(b, g, t) { if (t < 1.5) { g.bow = sst(0, .3, t) * (1 - sst(1.25, 1.5, t)); g.tw = 1; g.tu = .7; g.lean = .05 * sin(t * 9) * g.bow; g.ear = .5; g.jaw = .3; } else if (t < 2.3) { g.hop = J(t - 1.5, .8, .7) * .9; g.ear = .4; } else { const u = sst(2.3, 2.9, t) * (1 - sst(4.4, 4.9, t)); g.belly = u; g.lie = u * .2; g.smile = 1; g.jaw = .4; g.hy = .3 * sin(t * 4) * u; g.lean = .22 * sin(t * 5.5) * u; g.tw = .8; } } },
  // 閒著時的小動作
  glance: { fn(b, g, t) { g.hy = .75 * sin(t * 1.4 + b.nf); g.ear = .5; } },
  tilt: { fn(b, g, t) { g.hr = b.nf & 1 ? .42 : -.42; g.ear = .7; g.er = .3; } },
  sniff: { fn(b, g, t) { g.hd = 1; g.hy = .25 * sin(t * 1.7); g.hp = .04 * sin(t * 14); g.tw = .2; } },
  stretch: { fn(b, g, t) { g.bow = 1; g.eye = .8; g.jaw = sst(.4, 1, t) * sst(2.2, 1.6, t); g.tu = .5; } },
  shake: { fn(b, g, t) { g.lean = .20 * sin(t * 25) * sst(1.1, .5, t); g.hr = .5 * sin(t * 25 + .8) * sst(1.1, .5, t); g.er = 1.2 * sin(t * 25 + 1.6); g.eye = .9; } },
  groom: { fn(b, g, t) { g.sit = 1; g.paw = 1; g.hp = .28 + .10 * sin(t * 7); g.hr = .22; g.eye = .55; } },
  rest: { fn(b, g, t) { g.sit = 1; } },
  loaf: { fn(b, g, t) { g.lie = 1; g.eye = .3; } },
  yawn: { fn(b, g, t) { const u = sst(0, .5, t) * sst(1.6, 1.1, t); g.jaw = u; g.hp = -.35 * u; g.eye = .9 * u; g.ear = -.5 * u; } }
});
BE.fidgets = [['glance', 3, 2.6], ['tilt', 2, 1.6], ['sniff', 2, 2.6], ['shake', 1, 1.2], ['groom', 1.4, 3.6], ['rest', 2.4, 6], ['stretch', .9, 2.4], ['yawn', .7, 1.7]];
