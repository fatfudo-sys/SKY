// 79-map-ink-2b-demon.js — 輿圖上的魔宗城寨（幽冥血魔殿・青州分壇）：三階黑城牆、登天階、上殿臺與幽冥殿、塔、圓壇、黑峰、血瀑。
//   位置、大小、朝向都取自 98-mz-ground.js 的版面（XX.mz.L），不另抄數字。走得到的地方（壇、階、臺、院、步道）是金地與紙色，走不到的是黑石。
//   量地時：facts(a, M) 補上路、台與要畫的東西；dark(a, x, z) 這裡有多黑（峰、底色用）。畫的時候：3-paint 的 draw() 遇到 'mz…' 就叫 I.demon.draw。說明見 docs/modules/inkmap.md
const XX = window.XX, I = XX.mapInk; if (!I || !I.B) return;
const B = I.B, { C, TAU, clamp, lerp, step, mix, rgb, path, poly } = B, hyp = Math.hypot;
const K = { stone: [62, 55, 58], top: [92, 82, 82], deep: [40, 34, 37], roof: [66, 54, 58], wall: [104, 44, 36], lacq: [132, 44, 34], glow: [226, 92, 48], blood: [118, 20, 18], bloodD: [58, 8, 10], bloodL: [176, 44, 34], floor: [206, 176, 128] };
const N = I.demon = {};
// 量地要的數字：只有資料，map-lab 存得下來
N.env = Z => { if (!Z || !Z.L) return null; const o = Z.W(0, 0), p = Z.W(1, 0), q = Z.W(0, 1); return { o, n: [p[0] - o[0], p[1] - o[1]], e: [q[0] - o[0], q[1] - o[1]], L: Z.L, crags: Z.crags || [] }; };
const at = (M, d, s) => [M.o[0] + M.n[0] * d + M.e[0] * s, M.o[1] + M.n[1] * d + M.e[1] * s];
N.dark = (a, x, z) => a.mz ? 1 - step(58, 118, hyp(x - a.mz.c[0], z - a.mz.c[1])) : 0;
N.facts = (a, M, region) => {
  const L = M.L, W = (d, s) => at(M, d, s), S = L.stair, T = L.top, E = S.s1 + S.land / 2, c = W(26, -4); a.mz = { M, c, W };
  if (region) { const p = W(30, 0); a.courts.push({ id: 'qz_blood_altar', x: p[0], z: p[1] - 27, r: 24, mz: 1 }); a.build.push({ k: 'mzicon', x: p[0], z: p[1] - 14, s: 104, h: 84, w: 104, big: 1, q1: 1 }); return; }      // 青州大地圖：正面小景，前面一塊圓壇
  // 路：第二條路、灶院小徑、校場小徑、登天階（之字形，三段）
  for (const k in L.paths) { const P = L.paths[k]; a.roads.push({ p: P.p.map(q => W(q[0], q[1])), w: P.w * 2, m: 1, st: false, id: 'mz_' + k }); }
  a.roads.push({ p: [W(-24, -36), W(L.yard.d, L.yard.s)], w: 6, m: 1, id: 'mz_yard' }, { p: [W(45, 42.5), W(L.link.d, L.link.s)], w: 4.4, m: 1, id: 'mz_link' }, { p: [W(18, 48), W(L.pen.d, L.pen.s)], w: 4.6, m: 1, id: 'mz_pen' }, { p: [W(48, -33), W(L.kitchen.d, L.kitchen.s)], w: 4.4, m: 1, id: 'mz_cook' });
  const mid = L.wall.tiers.map(t => (t.run[0] + t.run[1]) / 2), z = [[23, E], [mid[0], E], [mid[0], -E], [mid[1], -E], [mid[1], E], [mid[2], E], [mid[2], -E], [T.d0 + 4, -E], [T.d0 + 6, 2]]; a.roads.push({ p: z.map(q => W(q[0], q[1])), w: S.w - .6, m: .5, st: false, id: 'mz_stair', hide: 1 });
  a.strips = []; for (const s of [-15, -6, 3, 12, 22]) { const p = W(T.d0 + 6.6, s), q = W(T.d1 - 8, s); a.strips.push([p[0], p[1], q[0], q[1], 6]); }
  for (const [k, r] of [['yard', L.yard.r], ['pen', L.pen.r], ['kitchen', L.kitchen.r], ['link', L.link.r]]) { const p = W(L[k].d, L[k].s); a.courts.push({ id: 'mz_' + k, x: p[0], z: p[1], r, mz: 1 }); }
  { const D = L.dorm, cd = (D.u0 + D.u1) / 2, cv = (D.v0 + D.v1) / 2, X = u => M.o[0] + 430 - u, Zz = v => M.o[1] + 440 + v; a.courts.push({ id: 'mz_dorm', x: X(cd), z: Zz(cv), hx: (D.u1 - D.u0) / 2 - 2, hz: (D.v1 - D.v0) / 2 - 2, mz: 1 }); for (const e of [-15, 0, 15]) a.build.push({ k: 'house', x: X(cd + 3), z: Zz(cv + e), w: 15, d: 8, yaw: 0, h: 8, tiers: 1, hip: 2, roof: 'black', wall: 'black', keep: 1 }); }
  // 立起來的東西
  const add = (k, d, s, o) => { const p = W(d, s); a.build.push(Object.assign({ k, x: p[0], z: p[1], q1: 1 }, o)); }, yaw = Math.atan2(-M.n[0], -M.n[1]);
  a.build.push({ k: 'mzplan', x: c[0], z: c[1], s: 8, h: 0, q1: 1, first: 1, m: 90 });
  L.wall.tiers.forEach((t, i) => { const gap = i & 1 ? [-S.s1 - S.land, -S.s1] : [S.s1, S.s1 + S.land], d = (t.f[0] + t.f[1]) / 2 + .2; for (const [s0, s1] of [[L.wall.s0, gap[0]], [gap[1], L.wall.s1]]) { const n = Math.max(1, Math.round((s1 - s0) / 9)); for (let j = 0; j < n; j++) { const p = W(d, lerp(s0, s1, j / n)), q = W(d, lerp(s0, s1, (j + 1) / n)); a.build.push({ k: 'mzwall', a: p, b: q, w: 1.7, h: 1.9 }); } } });
  { const n = 5; for (let j = 0; j < n; j++) { const p = W(lerp(T.d0 + 2.2, T.d1, j / n), T.s0), q = W(lerp(T.d0 + 2.2, T.d1, (j + 1) / n), T.s0); a.build.push({ k: 'mzwall', a: p, b: q, w: 1.7, h: 2, face: 9 }); } }      // 西牆：朝灶院的那一面看得見
  const H = L.keep; add('mzhall', H.d, H.s, { s: H.w, w: H.w, d: H.dp, h: 15.5, yaw });
  for (const k in L.towers) { const q = L.towers[k]; add('mztower', q.d, q.s, { s: q.w * 1.05, h: clamp((q.top - q.h) * .52, 9, 24), n: q.w }); }
  add('house', 5, -14.5, { k: 'house', w: 9, d: 7, yaw: yaw + .6, h: 8, tiers: 1, hip: 2, roof: 'black', wall: 'black', keep: 1 });
  add('house', L.kitchen.d + 2, L.kitchen.s - 5.5, { k: 'house', w: 9, d: 6, yaw: yaw + 1.57, h: 7, tiers: 1, roof: 'black', wall: 'black', keep: 1 });
  add('mzgate', 25.6, E, { s: 9, h: 7 });
  a.mz.falls = L.falls.map(f => { const p = W(f.d + f.back - 3, f.s), q = W(f.d - 1, f.s); return { k: 'mzfall', x: p[0], z: p[1], x2: q[0], z2: q[1], w: f.r * 1.05, h: (f.top - f.h) * .56, r: f.r }; });
  a.mz.crags = M.crags.map(q => { const p = W(q[0], q[1]); return { x: p[0], z: p[1], r: q[2], top: q[3] }; });
};
const NAMES = [['幽冥殿', L => [L.keep.d, L.keep.s], 1.05, 6.1], ['登天階', L => [33, -4], 1.75, 6.3], ['校場', L => [L.yard.d, L.yard.s], 1.45, 6.4], ['弟子寮', L => [-18, -78], 2.3, 6.6], ['獸欄坪', L => [L.pen.d, L.pen.s], 1.9, 6.4], ['灶院', L => [L.kitchen.d, L.kitchen.s], 2.1, 6.5], ['鎖橋臺', L => [L.link.d, L.link.s], 2.6, 6.7], ['西血瀑', L => [L.falls[0].d, L.falls[0].s], 2.3, 6.6], ['東血瀑', L => [L.falls[1].d, L.falls[1].s], 2.7, 6.7]];
// 放大後才寫的小地名（79-map-ink-6-view.js 的 marks() 來要）
N.names = () => { const Z = XX.mz; if (!Z || !Z.L) return []; const L = Z.L, D = L.dorm; return NAMES.map(([t, f, from, p]) => { const q = f(L), w = t === '弟子寮' ? [Z.OX - (D.u0 + D.u1) / 2, Z.OZ + (D.v0 + D.v1) / 2] : Z.W(q[0], q[1]); return { t, x: w[0], z: w[1], from, p }; }); };

// ---- 畫 --------------------------------------------------------------------------------------------------------------------
// 挑角的黑簷：兩端往上勾
function eave(g, x, y, w, h, lw, top, hook) {
  const t = w * (top == null ? .5 : top), e = w / 2, u = h * (hook || .75); g.beginPath(); g.moveTo(x - e, y - u); g.quadraticCurveTo(x - e * .78, y + h * .06, x, y + h * .06); g.quadraticCurveTo(x + e * .78, y + h * .06, x + e, y - u); g.quadraticCurveTo(x + e * .66, y - h * .42, x + t / 2, y - h); g.lineTo(x - t / 2, y - h); g.quadraticCurveTo(x - e * .66, y - h * .42, x - e, y - u); g.closePath(); g.fillStyle = rgb(K.roof); g.fill(); g.lineWidth = lw; g.strokeStyle = rgb(C.ink, .95); g.stroke();
  if (w > 12) { g.beginPath(); const n = Math.max(3, Math.round(w / Math.max(3, lw * 3))); for (let i = 1; i < n; i++) { const v = i / n - .5; path(g, [x + v * w * .84, y - h * .03 - v * v * h * 1.3, x + v * t * .96, y - h * .96]); } g.lineWidth = lw * .5; g.strokeStyle = 'rgba(170,140,132,.5)'; g.stroke(); }
}
const lit = (g, x, y, w, h, n, fr) => { g.fillStyle = rgb(K.glow, .95); g.beginPath(); for (let i = 0; i < n; i++) g.rect(x + w * ((i + .5) / n - .5) - w * fr / n / 2, y - h, w * fr / n, h); g.fill(); };
const box = (g, x, y, w, h, t, f, lw) => poly(g, [x - w / 2, y, x + w / 2, y, x + t / 2, y - h, x - t / 2, y - h], rgb(f), rgb(C.ink, .95), lw);
function hornTop(g, x, y, s, lw) { g.beginPath(); for (const e of [-1, 1]) { g.moveTo(x, y); g.quadraticCurveTo(x + e * s * .55, y - s * .05, x + e * s * .5, y - s * .8); } g.lineWidth = lw * 1.6; g.strokeStyle = rgb(C.ink, .95); g.stroke(); g.beginPath(); g.arc(x, y - s * .42, Math.max(1, s * .17), 0, TAU); g.fillStyle = rgb(K.glow); g.fill(); g.lineWidth = lw * .7; g.stroke(); }
function tower(g, x, y, s, h, lw, mini) { const w = s, b = h * .62; box(g, x, y, w, b, w * .8, K.stone, lw); if (w > 9 && !mini) { g.beginPath(); for (const v of [.28, .56, .82]) path(g, [x - w * (.5 - v * .1), y - b * v, x + w * (.5 - v * .1), y - b * v]); g.lineWidth = lw * .5; g.strokeStyle = 'rgba(150,130,126,.55)'; g.stroke(); poly(g, [x - w * .1, y - b * .78, x + w * .1, y - b * .78, x + w * .1, y - b * .36, x, y - b * .28, x - w * .1, y - b * .36], rgb(K.lacq), rgb(C.ink, .8), lw * .6); } let yy = y - b; box(g, x, yy, w * .84, h * .15, w * .84, K.wall, lw * .8); if (w > 6) lit(g, x, yy - h * .03, w * .84, h * .08, 4, .55); yy -= h * .13; eave(g, x, yy, w * 1.34, h * .24, lw, .12, .9); g.beginPath(); path(g, [x, yy - h * .22, x, yy - h * .36]); g.lineWidth = lw * 1.4; g.strokeStyle = rgb(C.ink, .95); g.stroke(); }
// 血瀑：一匹暗紅，兩側黑石，落處一潭
function fall(g, x0, y0, x1, y1, w, r, lw, mini) {
  g.beginPath(); g.ellipse(x1, y1, r * 1.25, r * .72, 0, 0, TAU); g.fillStyle = rgb(K.blood); g.fill(); g.lineWidth = lw; g.strokeStyle = rgb(C.ink, .9); g.stroke();
  const Q = (u, t) => { const c = lerp(x0, x1, t * t); return [c + u * w * (t < .58 ? .8 : 1.25), lerp(y0, y1, t)]; }, L = []; for (let i = 0; i <= 6; i++) { const p = Q(-.5, i / 6); L.push(p[0] + Math.sin(i * 2.3) * w * .05, p[1]); } for (let i = 6; i >= 0; i--) { const p = Q(.5, i / 6); L.push(p[0] + Math.sin(i * 1.9) * w * .05, p[1]); }
  poly(g, L, rgb(K.blood), rgb(C.ink, .95), lw); if (mini) return; g.beginPath(); for (const [u, a, b] of [[-.28, .04, .5], [.05, .1, .98], [.3, .02, .44], [-.1, .56, .96], [.32, .6, .94]]) { for (let j = 0; j <= 5; j++) { const p = Q(u, lerp(a, b, j / 5)); if (j) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } } g.lineWidth = lw * .9; g.strokeStyle = rgb(K.bloodD, .9); g.stroke(); g.beginPath(); for (const [u, a, b] of [[.18, .06, .5], [-.38, .6, .92], [.12, .62, .9]]) path(g, [...Q(u, a), ...Q(u, b)]); g.lineWidth = lw * .7; g.strokeStyle = rgb(K.bloodL, .95); g.stroke();
  g.beginPath(); for (const v of [.55, .85]) { g.moveTo(x1 - r * v, y1 + r * .1); g.quadraticCurveTo(x1, y1 + r * .62 * v, x1 + r * v, y1 + r * .1); } g.lineWidth = lw * .7; g.strokeStyle = rgb(K.bloodL, .8); g.stroke();
}
// 貼在地上的：黑石城基、登天階、上殿臺的鋪石、圓壇
function plan(g, M, X, Y, k, lw, mini) {
  const L = M.L, P = (d, s) => { const p = at(M, d, s); return [X(p[0]), Y(p[1])]; }, S = L.stair, T = L.top, ink = rgb(C.ink, .92), quad = (d0, d1, s0, s1, f, w) => poly(g, [].concat(P(d0, s0), P(d0, s1), P(d1, s1), P(d1, s0)), rgb(f), ink, w == null ? lw : w), E = S.s1 + S.land;
  quad(L.wall.tiers[0].f[0] - .4, T.d0 + .8, L.wall.s0, L.wall.s1, K.stone, lw * 1.4);
  if (!mini) { g.beginPath(); for (let s = L.wall.s0 + 3; s < L.wall.s1; s += 3.4) if (Math.abs(s) > E + .6) for (const d of [31.6, 36.6]) path(g, [...P(d, s), ...P(d + 2.6, s)]); g.lineWidth = lw * .5; g.strokeStyle = 'rgba(150,132,128,.45)'; g.stroke(); }
  const pave = [232, 206, 150]; quad(T.d0 + 1, T.d1 - 1, T.s0 + 1, T.s1 - 1, pave); if (!mini) { g.beginPath(); for (let s = T.s0 + 5; s < T.s1 - 2; s += 5) path(g, [...P(T.d0 + 1, s), ...P(T.d1 - 1, s)]); for (let d = T.d0 + 6; d < T.d1 - 2; d += 5) path(g, [...P(d, T.s0 + 1), ...P(d, T.s1 - 1)]); g.lineWidth = lw * .45; g.strokeStyle = rgb(C.inkB, .4); g.stroke(); const r0 = P(T.d0 + 1, L.keep.s - 2.6), r1 = P(T.d0 + 1, L.keep.s + 2.6), r2 = P(L.keep.d - 10, L.keep.s + 2.6), r3 = P(L.keep.d - 10, L.keep.s - 2.6); poly(g, [...r0, ...r1, ...r2, ...r3], rgb([150, 66, 50], .85), rgb(C.inkB, .7), lw * .6); }
  L.wall.tiers.forEach((t, i) => { const d0 = t.run[0], d1 = t.run[1], q = i & 1 ? -1 : 1; quad(d0, d1, -E, E, pave, lw * .9); if (i < 2) quad(d0, d1 + 1.4, q < 0 ? S.s1 : -E, q < 0 ? E : -S.s1, pave, lw * .4); else quad(d0, T.d0 + 1.6, -E, -S.s1, pave, lw * .4); if (mini) return; g.beginPath(); const gap = Math.max(.95, 2.3 / k); for (let s = -S.s1; s <= S.s1 + .01; s += gap) path(g, [...P(d0 + .25, s), ...P(d1 - .25, s)]); g.lineWidth = lw * .7; g.strokeStyle = rgb(C.ink, .72); g.stroke(); });
  // 圓壇：環砌石板、暗紅符文帶、八道水槽、十二根鏈柱
  const [x, y] = P(0, 0), R = L.altar.r * k, ring = (r, f, w, c) => { g.beginPath(); g.arc(x, y, R * r, 0, TAU); if (f) { g.fillStyle = rgb(f); g.fill(); } if (w) { g.lineWidth = w; g.strokeStyle = c || ink; g.stroke(); } };
  ring(1, K.top, lw * 1.3); ring(.88, [226, 198, 144], lw * .9); if (!mini) { g.beginPath(); for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * TAU, r = i % 3 ? .66 : .36; path(g, [x + Math.cos(a) * R * r, y + Math.sin(a) * R * r, x + Math.cos(a) * R * .86, y + Math.sin(a) * R * .86]); } g.lineWidth = lw * .45; g.strokeStyle = rgb(C.inkB, .5); g.stroke(); ring(.66, null, lw * .6); }
  ring(.51, null, Math.max(1.4, R * .085), rgb(K.lacq, .95)); if (!mini) { ring(.55, null, lw * .6); ring(.465, null, lw * .6); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = Math.cos(a), s = Math.sin(a); path(g, [x + c * R * .56, y + s * R * .56, x + c * R * .86, y + s * R * .86]); } g.lineWidth = Math.max(1, R * .03); g.strokeStyle = rgb(K.blood, .9); g.stroke(); }
  poly(g, [x - R * .17, y - R * .08, x + R * .17, y - R * .08, x + R * .07, y + R * .1, x, y + R * .26, x - R * .07, y + R * .1], rgb(K.lacq), ink, lw * .7);      // 倒懸的燈
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU, r = R * L.pillar.r / L.altar.r, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r, s = Math.max(1.2, k * 1.1); if (mini) { g.fillStyle = rgb(K.deep); g.fillRect(px - s * .7, py - s, s * 1.4, s * 1.6); } else { poly(g, [px - s * .8, py + s * .5, px + s * .8, py + s * .5, px + s * .5, py - s * 2.6, px - s * .5, py - s * 2.6], rgb(K.deep), rgb(C.ink), lw * .6); g.fillStyle = rgb(K.glow); g.fillRect(px - s * .3, py - s * 2.4, s * .6, s * .7); } }
}
// 青州大地圖與遠看：正面小景
function icon(g, x, y, s, lw) {
  const w = s, u = s * .115, ay = y + s * .125, ar = s * .2; for (const [q, f, c, l] of [[1, [226, 198, 144], C.ink, lw], [.52, null, K.lacq, Math.max(1.4, s * .022)]]) { g.beginPath(); g.ellipse(x, ay, ar * q, ar * q * .62, 0, 0, TAU); if (f) { g.fillStyle = rgb(f); g.fill(); } g.lineWidth = l; g.strokeStyle = rgb(c, .95); g.stroke(); } poly(g, [x - ar * .2, ay - ar * .14, x + ar * .2, ay - ar * .14, x, ay + ar * .2], rgb(K.lacq));
  for (const [e, h, q] of [[-.62, .78, .2], [-.46, .5, .22], [.6, .7, .22], [.74, .46, .2]]) poly(g, [x + (e - q / 2) * w, y, x + (e - q * .28) * w, y - h * s * .72, x + e * w, y - h * s, x + (e + q * .22) * w, y - h * s * .66, x + (e + q / 2) * w, y], rgb([84, 78, 80]), rgb(C.ink, .9), lw);
  fall(g, x + w * .56, y - s * .5, x + w * .55, y - s * .02, s * .075, s * .07, lw * .8, s < 30);
  for (let i = 0; i < 3; i++) { const ww = w * (.98 - i * .12), yy = y - i * u; box(g, x, yy, ww, u, ww * .985, i & 1 ? [74, 65, 67] : K.stone, lw); g.beginPath(); for (let q = 0; q < ww / (s * .05); q++) path(g, [x - ww / 2 + (q + .3) * s * .05, yy - u - lw, x - ww / 2 + (q + .75) * s * .05, yy - u - lw]); g.lineWidth = Math.max(1.2, s * .02); g.strokeStyle = rgb(C.ink, .95); g.stroke(); const e = i & 1 ? 1 : -1; g.beginPath(); path(g, [x + e * w * .15, yy, x - e * w * .15, yy - u]); g.lineWidth = Math.max(2, s * .045); g.strokeStyle = rgb([236, 206, 146]); g.stroke(); g.lineWidth = lw * .5; g.strokeStyle = rgb(C.ink, .7); }
  const y0 = y - u * 3; tower(g, x - w * .4, y - u, s * .15, s * .56, lw * .9); tower(g, x + w * .4, y - u, s * .15, s * .6, lw * .9); box(g, x, y0, w * .42, s * .13, w * .42, K.wall, lw); lit(g, x, y0 - s * .025, w * .4, s * .075, 7, .5); eave(g, x, y0 - s * .12, w * .6, s * .13, lw, .62, .8); box(g, x, y0 - s * .24, w * .3, s * .09, w * .3, K.wall, lw); lit(g, x, y0 - s * .26, w * .28, s * .05, 5, .5); eave(g, x, y0 - s * .32, w * .46, s * .17, lw, .3, .8); hornTop(g, x, y0 - s * .49, s * .1, lw);
}
N.ROOF = [70, 60, 63]; N.WALL = [88, 50, 44];
N.draw = (g, o, X, Y, k, lw, a, mini) => {
  const x = o.x != null ? X(o.x) : 0, y = o.bz != null ? Y(o.bz) : Y(o.z);
  switch (o.k) {
    case 'mzplan': plan(g, a.mz.M, X, Y, k, lw, mini); return 8;
    case 'mzicon': icon(g, x, y, o.s * k, lw * .85); return 8;
    case 'mzhall': { const w = o.w * k, d = o.d * k, h = o.h * k; B.house(g, x, y, w, d, o.yaw, h, { lw: lw * .85, plain: mini, tiers: 3, hip: 2, roof: K.roof, wall: K.wall, post: K.lacq, base: 1.6 * k }); let z0 = h * .16, r = 0; for (let t = 0; t < 3; t++) { const wh = h * (t ? .34 : .5), rh = h * (t < 2 ? .26 : .5); if (t === 2) r = z0 + wh + rh; z0 += wh + rh * .72; } hornTop(g, x, y - r + lw, Math.max(4, w * .11), lw); return 8; }
    case 'mztower': tower(g, x, y, o.s * k, o.h * k, lw * .85, mini); return 4;
    case 'mzgate': if (!mini) B.gate(g, x, y, o.s * k, lw * .8, { roof: K.roof }); return 2;
    case 'mzfall': fall(g, x, Math.min(Y(o.z0), Y(o.z2)) - o.h * k, X(o.x2), Y(o.z2), o.w * k, o.r * k, lw * .9, mini); return 3;
    case 'mzwall': {
      const ax = X(o.a[0]), ay = Y(o.a[1]), bx = X(o.b[0]), by = Y(o.b[1]), h = o.h * k, dx = bx - ax, dy = by - ay, L = hyp(dx, dy) || 1, nx = -dy / L * o.w * k * .5, ny = dx / L * o.w * k * .5, s = ny > 0 ? 1 : -1, ink = rgb(C.ink, .95), f = (o.face || 0) * k * .42;
      const p = [ax + nx * s, ay + ny * s, bx + nx * s, by + ny * s]; poly(g, [p[0], p[1] + f, p[2], p[3] + f, p[2], p[3] - h, p[0], p[1] - h], rgb(K.deep), ink, lw * .8);
      if (f && !mini && k > 1) { g.fillStyle = rgb(K.glow, .9); for (const u of [.25, .75]) g.fillRect(lerp(p[0], p[2], u) - k * .35, lerp(p[1], p[3], u) + f * .1, k * .7, k * 1.5); }
      poly(g, [ax - nx, ay - ny - h, bx - nx, by - ny - h, bx + nx, by + ny - h, ax + nx, ay + ny - h], rgb(K.top), ink, lw * .7);
      g.beginPath(); const m = Math.max(1.9 * k, 3.4), c = Math.max(1, Math.floor(L / m)); for (let i = 0; i < c; i++) { const u = (i + .5) / c, q = h * .75, e = m * .24; const qx = ax + dx * u, qy = ay + dy * u - h; path(g, [qx - e, qy + lw * .4, qx, qy - q, qx + e, qy + lw * .4]); } g.fillStyle = ink; g.fill(); return 2; }      // 牆頂的鉤齒
  }
  return 0;
};
