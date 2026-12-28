// 99-rz-mz-e9-2-shade.js — 血相的身體（model 'mzshade'）：池水聚成的一件長袍，兜帽裡沒有臉，只有一面靜靜的水；六隻長袖，兩條水帶。沒有手、沒有腳，下襬連著池水。
//   料子是 'poolcloth'（73-mob-materials.js 模式 55）：水的反光、往上流的光紋、碎成水滴的袖口。只有布的形狀與水的顏色，沒有別的。
//   姿勢看招式進度與三個欄位：e.rise 0…1 從池裡升起、e.stage 1…3（光的顏色）、e.ebb 0…1 退潮時擱淺（袍子塌下來、變慢）。說明：docs/modules/modi-boss.md
const XX = window.XX, KIT = XX && XX.mobKit; if (!KIT || !KIT.arm || !KIT.MODE || !KIT.MODE.poolcloth) return;
const { sst, clamp, norm3, cross3, spl, noise3 } = KIT.math, { add3, sub3 } = KIT.vec, { reg, lerp } = KIT.sp, { arc } = KIT.arm;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2;
const DEEP = [.36, .035, .085], ROSE = [.60, .075, .105], INK = [.150, .030, .085], PALE = [.80, .50, .36], GOLD = [.62, .47, .24];
const NS = 8, SK = [[.30, 1.95], [.52, 1.15], [.92, .42]];                // 裙：八束，各兩節骨頭；[半徑, 高]
// 六隻袖：肩、肘、袖口、垂下的水袖。side 由 mirror 給
const SL = [
  { n: 'a', p: [[.20, 3.42, -.10], [.92, 3.92, -.22], [1.62, 4.38, -.16], [2.02, 3.80, -.06], [2.10, 2.90, .02]], w: [.13, .23, .40, .50, .40] },
  { n: 'b', p: [[.26, 3.22, .00], [1.02, 3.16, .10], [1.80, 3.10, .30], [2.22, 2.44, .40], [2.26, 1.56, .42]], w: [.14, .24, .42, .54, .42] },
  { n: 'c', p: [[.22, 3.00, .10], [.74, 2.60, .52], [1.10, 2.42, 1.10], [1.22, 1.78, 1.26], [1.22, 1.02, 1.28]], w: [.13, .22, .38, .48, .36] }
];
function shadeBody(b) {
  const up = { flow: [0, 1, 0] }, dn = { flow: [0, -1, 0] }; b.bone('root', null, [0, 0, 0], up); b.bone('hips', 'root', [0, 1.95, 0], up); b.bone('waist', 'hips', [0, 2.45, 0], up); b.bone('chest', 'waist', [0, 2.95, 0], up); b.bone('neck', 'chest', [0, 3.55, 0], up); b.bone('head', 'neck', [0, 3.82, .02], up);
  for (let i = 0; i < NS; i++) { const a = i / NS * TAU, s = sin(a), c = cos(a); b.bone('k' + i + '0', 'hips', [s * SK[0][0], SK[0][1], c * SK[0][0]], dn); b.bone('k' + i + '1', 'k' + i + '0', [s * SK[1][0], SK[1][1], c * SK[1][0]], dn); }
  b.mirror(() => { for (const q of SL) for (let i = 0; i < 4; i++) b.bone(q.n + i, i ? q.n + (i - 1) : 'chest', q.p[i], { flow: sub3(q.p[i + 1], q.p[i]) }); for (let i = 0; i < 3; i++) b.bone('r' + i, i ? 'r' + (i - 1) : 'chest', [[.30, 3.52, -.22], [.62, 2.95, -.80], [.70, 2.10, -1.15]][i], dn); });
  b.with({ res: .09, k: .05 }, () => { b.cap('hips', [0, 2.1, 0], [0, 2.4, 0], .13, .12); b.cap(['waist', 'chest'], [0, 2.4, 0], [0, 3.35, 0], .12, .16); });
  const W = { mode: 'poolcloth', col: DEEP, col2: ROSE, rough: .25, trans: .85, lod: 2, ao: false };
  // 骨與骨之間平滑分配：裙子左右兩束各一半
  // 裙：一整圈，十六道深淺不一的摺；下襬散開成一圈水
  const fold = (a, v) => 1 + (.045 + .10 * v) * (.65 * sin(a * 9 + v * 1.7) + .35 * sin(a * 17 + 1.3)), prof = v => v < .5 ? lerp(.285, .56, Math.pow(v * 2, 1.1)) : lerp(.56, 1.72, Math.pow(v * 2 - 1, 1.75));
  for (let i = 0; i < NS; i++) { const a0 = (i - .5) / NS * TAU, a1 = (i + .5) / NS * TAU, me = i;
    b.surf(7, 16, (u, v) => { const a = a0 + (a1 - a0) * u, r = prof(v) * fold(a, v), y = 2.12 * Math.pow(1 - v, .92) + .02 - .02 * v; return [sin(a) * r, y, cos(a) * r]; }, Object.assign({}, W, { uv: (u, v) => [(a0 + (a1 - a0) * u) * 1.0, v * 2.4], t: (u, v) => Math.pow(v, 2.2) * .92, bw: (u, v) => v < .22 ? ['hips', 'k' + me + '0', v / .22] : v < .85 ? ['k' + me + '0', 'k' + me + '1', sst(.25, .80, v)] : ['k' + me + '1', 'root', sst(.80, 1, v) * .85] })); }
  // 外層短裙，前面開一道
  b.surf(26, 9, (u, v) => { const a = .22 + (TAU - .44) * u, r = (.31 + .46 * Math.pow(v, 1.15)) * (1 + .07 * v * sin(a * 11)); return [sin(a) * r, 2.30 - 1.18 * v, cos(a) * r]; }, Object.assign({}, W, { col: INK, col2: DEEP, uv: (u, v) => [u * 3, v * 1.3], t: (u, v) => v * .93, bw: (u, v) => { const f = u * NS, i = Math.round(f) % NS; return v < .3 ? ['hips', 'k' + i + '0', v] : ['k' + i + '0', 'k' + i + '1', (v - .3) * .8]; } }));
  // 軀幹：束腰，交領
  const tr = [[2.02, .300, .235], [2.22, .262, .205], [2.42, .245, .190], [2.72, .300, .215], [3.02, .375, .245], [3.28, .420, .235], [3.46, .330, .200], [3.60, .175, .165]], tl = tr.map(q => [q[1], q[0], q[2]]);
  b.surf(22, 14, (u, v) => { const a = u * TAU, q = spl(tl, v * (tl.length - 1)), f = 1 + .02 * sin(a * 13 + v * 6); return [sin(a) * q[0] * f, q[1], cos(a) * q[2] * f]; }, Object.assign({}, W, { flip: true, col: INK, col2: DEEP, uv: (u, v) => [u * 2, v * 1.6], t: () => .12, bw: (u, v) => v < .3 ? ['hips', 'waist', v / .3] : v < .62 ? ['waist', 'chest', (v - .3) / .32] : ['chest', 'neck', sst(.8, 1, v) * .6] }));
  for (const s of [1, -1]) b.surf(3, 12, (u, v) => { const y = lerp(3.62, 2.44, v), x = s * lerp(.20, -.17, Math.pow(v, .9)), z = .175 + .125 * sin(clamp(v * 1.15, 0, 1) * PI) + (s > 0 ? .02 : .006), w = (u - .5) * .13; return [x + w * .85, y + w * .45 * s, z - abs(w) * .25]; }, Object.assign({}, W, { col: ROSE, col2: PALE, uv: (u, v) => [u * .2, v * 1.5], t: () => .35, bw: (u, v) => v < .15 ? ['neck', 'chest', v / .15] : ['chest', 'waist', sst(.4, 1, v)] }));
  // 腰：暗金的束帶與一塊圓佩（一圈水紋）
  b.pole('hips', arc(18, u => { const a = u * TAU; return [sin(a) * .272, 2.30, cos(a) * .212]; }), [.045, .045], { mode: 'gold', col: GOLD, col2: INK, rough: .34, metal: .8, sides: 6, seg: 18, lod: 2 });
  b.lathe('hips', [0, 2.30, .235], [[.115, 0], [.112, .022], [.094, .026], [.088, .010], [.062, .010], [.058, .024], [.040, .024], [.034, .008], [0, .010]], { mode: 'gold', col: GOLD, rough: .3, metal: .85, rot: [PI / 2, 0, 0], lod: 1 });
  // 兜帽：高而長，尖端往後垂；裡層是深色，中間一面水
  const hood = (g, k) => (u, v) => { const a = (u - .5) * TAU * .80, open = Math.pow(abs(u - .5) * 2, 6), q = v, r = (.30 + .055 * sin(q * PI)) * g * (1 - .80 * Math.pow(q, 3.0)), y = 3.56 + .98 * q - .10 * open * (1 - q), back = -.02 - .32 * Math.pow(q, 2.2), dir = PI + a; return [sin(dir) * r * 1.02, y, cos(dir) * r * 1.22 + back + (.06 * open + .13 * sin(q * PI) * open) * k]; };
  b.surf(20, 14, hood(1, 1), Object.assign({}, W, { col: DEEP, col2: ROSE, uv: (u, v) => [u * 1.8, v * 1.2], t: (u, v) => .10 + .28 * Math.pow(abs(u - .5) * 2, 5), bw: (u, v) => ['neck', 'head', sst(0, .3, v)] }));
  b.surf(16, 10, hood(.90, .8), Object.assign({}, W, { flip: true, col: [.022, .008, .012], col2: [.05, .012, .018], uv: (u, v) => [u * 1.8, v * 1.2], t: () => .1, lod: 1, bw: () => ['head', 'head', 0] }));
  b.surf(16, 3, (u, v) => { const a = (u - .5) * TAU, r = v; return [sin(a) * r * .185, 4.03 + cos(a) * r * .27 - .02, .085 + .035 * (1 - r * r)]; }, { mode: 'ember', flip: true, col: [.34, .24, .22], col2: [.95, .80, .66], trans: 0, ao: false, em: .04, lod: 2, uv: (u, v) => [3.1 + u * .02, v * .1], t: () => .10, bone: 'head' });      // 沒有臉：一面水
  b.surf(24, 1, (u, v) => { const a = u * TAU, r = 1 + v * .10; return [sin(a) * r * .185, 4.01 + cos(a) * r * .27, .083]; }, { mode: 'gold', flip: true, col: GOLD, rough: .3, metal: .85, trans: 0, ao: false, lod: 1, uv: (u, v) => [u, v], t: () => 0, bone: 'head' });
  // 頸後兩條水帶
  b.mirror(() => { b.surf(3, 16, (u, v) => { const P = [[.26, 3.50, -.20], [.52, 3.20, -.62], [.66, 2.50, -1.00], [.72, 1.60, -1.22], [.80, .85, -1.42]], p = spl(P, v * 4), w = (u - .5) * (.18 + .16 * sin(v * PI)); return [p[0] + w, p[1] + .05 * sin(v * 9), p[2] + w * .4]; }, Object.assign({}, W, { col: ROSE, col2: PALE, uv: (u, v) => [u * .3, v * 3.2], t: (u, v) => Math.pow(v, 1.6), bw: (u, v) => v < .3 ? ['chest', 'r0', v / .3] : v < .62 ? ['r0', 'r1', (v - .3) / .32] : ['r1', 'r2', (v - .62) / .38] }));
    // 袖：上臂細，袖口開得很大，再垂下一長截；截面是扁的
    SL.forEach((q, k) => { const P = q.p, wd = q.w.map(x => [x, 0, 0]);
      const at = g => (u, v) => { const t = v * 4, c = spl(P, t), d = norm3(sub3(spl(P, min(4, t + .06)), spl(P, max(0, t - .06)))), sd = norm3(cross3(d, [0, .35, 1])), nn = cross3(sd, d), w = spl(wd, t)[0] * g, a = u * TAU, fl = .50 - .30 * sst(.45, .95, v), f = 1 + .16 * sst(.35, .9, v) * sin(a * 5 + v * 7 + k); return add3(add3(c, sd, cos(a) * w * f), nn, sin(a) * w * fl * (2 - f)); };
      const bw = (u, v) => { const x = clamp(v * 4 - .12, 0, 3.99), i = Math.floor(x); return i < 1 ? ['chest', q.n + 0, clamp(.35 + x * 1.3, 0, 1)] : [q.n + (i - 1), q.n + min(3, i), sst(.2, .9, x - i)]; };
      b.surf(14, 20, at(1), Object.assign({}, W, { col: k === 1 ? [.27, .028, .085] : DEEP, uv: (u, v) => [u * 3.4 + k * 5, v * 3.4 + k], t: (u, v) => Math.pow(v, 2.4), bw }));
    }); });
}
const ATK = {   // 每隻袖的 [蓄 x y z, 打 x y z]；a 上、b 中、c 下（右邊自動鏡像 y、z）
  brush: { a: [-.2, 0, .35, .5, 0, -.3], b: [-.1, -.5, .30, -.35, .95, -.15], c: [.1, -.35, .1, -.75, .35, 0], chest: [-.12, 0, 0, .28, 0, 0] },
  fan: { a: [-.35, 0, .65, .55, 0, -.55], b: [-.35, 0, .75, .35, 0, -.35], c: [-.55, 0, .45, .25, 0, -.1], chest: [-.24, 0, 0, .34, 0, 0] },
  pearl: { a: [-.15, 0, .55, -.45, 0, .70], b: [-.55, .3, .35, -.85, .35, .55], c: [-.85, 0, .1, -1.15, 0, .15], chest: [.10, 0, 0, -.22, 0, 0] },
  bell: { a: [-.2, 0, .8, .2, 0, 1.0], b: [-.45, 0, .8, -.2, 0, 1.0], c: [-.9, 0, .6, -.6, 0, .85], chest: [-.30, 0, 0, -.12, 0, 0] },
  crush: { a: [-.65, 0, 1.0, 1.15, .15, -.25], b: [-1.1, 0, 1.05, .75, .25, -.10], c: [-1.6, 0, .55, .45, 0, 0], chest: [-.42, 0, 0, .62, 0, 0] },
  sweep: { a: [0, 0, .3, 0, 0, .2], b: [0, 0, .55, 0, 0, .5], c: [0, .2, .35, 0, 0, .5], chest: [-.05, -.75, 0, .05, .95, 0] }
}; ATK.any = ATK.brush;
const GC = [[1, .60, .46], [1, .60, .46], [1, .50, .58], [1, .76, .48]];
function shadePose(r, A, e) {
  const B = r.B, s = r.st, t = A.t, d = A.die, act = max(A.pull, A.hit), rise = e.rise == null ? 1 : e.rise, eb = (e.ebb || 0) * (d > 0 ? 0 : 1), q = d > 0 ? sst(0, .55, d) : 0, T = act > 0 && !(d > 0) ? ATK[A.ak] || ATK.any : null, fl = A.fl || 0;
  const vz = r.spring(clamp(s.vz * .10, -.5, .6), .9, .5), vx = r.spring(clamp(s.vx * .10, -.45, .45), .9, .5), tn = r.spring(clamp(s.turn * .10, -.4, .4), .8, .5);
  r.mov(B.hips, sin(t * .55) * .06, sin(t * .9) * .07 - .62 * eb + (d > 0 ? .55 * q : 0) - .1 * act, cos(t * .47) * .05); r.rot(B.hips, vz * .30 + .16 * eb, 0, -vx * .35); r.rot(B.waist, sin(t * .7) * .03 + .10 * eb, sin(t * .43) * .06, sin(t * .6) * .03);
  r.rot(B.chest, .02 + sin(t * .9 - .6) * .03 + .20 * eb - fl * .16 - .20 * q, -tn * .3, sin(t * .6 - .5) * .025); r.rot(B.head, .10 + .34 * eb - .55 * q + sin(t * .9 - 1.2) * .03 + (A.lookPitch || 0) * .4, (A.lookYaw || 0) * .55, sin(t * .37) * .10);
  if (T && T.chest) { const c = T.chest; r.rot(B.chest, c[0] * A.pull + c[3] * A.hit, c[1] * A.pull + c[4] * A.hit, c[2] * A.pull + c[5] * A.hit); }
  // 裙：一圈慢慢轉的水
  for (let i = 0; i < NS; i++) { const a = i / NS * TAU, sa = sin(a), ca = cos(a), w = sin(t * 1.25 - i * TAU / NS) * .055 + sin(t * 2.1 + i * 1.7) * .025, o = w + .05 * eb - .16 * act * sin(t * 3 + i) * .4 + .22 * q, bx = -vz * .55, bz = vx * .55; r.rot(B['k' + i + '0'], -ca * o + bx * -1, 0, sa * o + bz * -1); r.rot(B['k' + i + '1'], -ca * o * 1.6 + bx * -1.2, 0, sa * o * 1.6 + bz * -1.2); }
  // 袖：從肩到水袖一節比一節慢半拍
  for (const side of ['L', 'R']) { const g = side === 'L' ? 1 : -1; for (let k = 0; k < 3; k++) { const n = SL[k].n, p = t * (.95 + .08 * k) + k * 1.3 + (g < 0 ? .7 : 0); let x = 0, y = 0, z = sin(p) * .06 + .02; const c = T && T[n]; if (c) { x += c[0] * A.pull + c[3] * A.hit; y += c[1] * A.pull + c[4] * A.hit; z += c[2] * A.pull + c[5] * A.hit; } z -= eb * [.75, .45, .25][k]; z += q * [.35, .55, .4][k]; x -= q * .4;
    for (let i = 0; i < 4; i++) { const m = [.62, .30, .22, .20][i], lag = i * .75, wv = sin(p * 1.0 - lag) * (.03 + .035 * i); r.rot(B[n + i + side], (T ? x * m : x * m) + sin(p * .8 - lag) * (.02 + .03 * i) - (i ? vz * .22 : vz * .1), g * y * m, g * (z * m + wv) + (i ? vx * .20 : 0)); } }
    for (let i = 0; i < 3; i++) r.rot(B['r' + i + side], .10 * i * sin(t * 1.1 - i * .8 + g) - .35 * vz + (i ? .12 * act : 0) + q * .5, 0, g * .07 * sin(t * .83 - i) + vx * .25); }
  // 升起：整件袍子由一個旋渦拉高；下面的先長，兜帽最後
  if (rise < 1) { const u = 1 - rise; r.mov(B.hips, 0, -2.6 * u * u - .6 * u, 0); r.rot(B.chest, .9 * u, 0, 0); r.rot(B.head, .6 * u, 0, 0); r.rot(B.root, 0, 5 * u * u, 0); for (const n of ['aL', 'bL', 'cL', 'aR', 'bR', 'cR']) r.rot(B[n[0] + '0' + n[1]], 0, 0, (n[1] === 'L' ? -1 : 1) * .9 * u); }
  if (d > 0) r.mov(B.root, 0, .35 * q, 0);
  s.gc = GC[clamp(e.stage || 1, 1, 3)]; s.gk = d > 0 ? 1.6 * (1 - q) + .4 : .7 + act * 1.9 + (e.stage > 2 ? .6 : 0) - .5 * eb;
}
reg('mzshade', { tris: [30000, 9000, 2600], lodK: 1.5, mode: 'poolcloth', aoR: .2, lazy: true, onCall: true, noFur: true, glow: [1, .60, .46, 1], body(b) { b.far2 = true; shadeBody(b); }, coat(v) { v.mode = 'poolcloth'; v.base(INK); v.rough = .3; v.em = 0; }, pose: shadePose, variants: { '': {} } });
