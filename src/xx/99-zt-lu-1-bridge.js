// 99-zt-lu-1-bridge.js — 青州官道東頭的水塘：修橋以前的一條木板道、修橋的三個階段、修好的三孔石橋（〈修橋鋪路〉，故事在 99-zt-lu-2-tale.js）。
//   水塘在官道上，u 296–322（平原座標 u 往西變小；世界 x = 1200 − u，z = 300 + v，y = −175 + h）。水面 h = 0，兩岸 h ≈ 3。
//   階段 stage()：0 木板道　1 打樁　2 砌石　3 完工。只存在本機的存檔裡（state.fl.luSt、luName），不送網路：同一座世界裡，每個人走的是自己修到的那一座。
//   高度：木板道與橋面都是 hAt 的一層（人群、導航、鏡頭、地圖都讀它）；欄杆、樁、石料堆另有碰撞（XX.solid 的可開關物體）。
//   0–2 階段官道的折線暫時繞到木板道上（ROAD_MAIN.pts 就地改），行人、尋路、輿圖自然跟著走；完工、開了橋才改回原線。
//   完工但還沒開橋（SH）：橋頭攔著紅布，大家仍走木板道。開橋以後，已經在板子上的人走完那一段才換到石橋上（ease()），板子等玩家走遠才收。
//   API XX.luBridge = { stage(), set(n), names, setText(), at(u, l) → {x, z, y}, deck(u), off(u), masons, lamps, sync() }；說明見 docs/modules/lu.md
const XX = window.XX, K = XX && XX.qzKit, QG = XX && XX.qingming, G = XX && XX.saga; if (!K || !K.add || !K.parts || !QG || !QG.QM || !G) return;
const { M, parts: P } = K, TC = P.TC, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const O = QG.O, OX = O.x, OY = O.y, OZ = O.z, ROAD = QG.QM.ROADS[0][0], UA = 286.5, UB = 331.5, HW = 3.62, HO = 4.05, WLK = 1.7;

// ═══════════════ 1. 座標：u 沿路、l 離路中線（正的在北，田家莊那一側）、y 離水面 ═══════════════
const vr = u => 26 + 8 * sin((u - 70) / 45);
const ax = u => { const d = 8 / 45 * cos((u - 70) / 45), n = 1 / hyp(1, d); return [n, d * n]; };
const W = (u, l) => { const a = ax(u); return [OX - (u - a[1] * l), OZ + vr(u) + a[0] * l]; };
const RIB = { u: 331.2 };      // 橋頭的紅布（模型與落下在 lu-2）
const V3 = (u, l, y) => { const w = W(u, l); return [w[0], OY + y, w[1]]; };
const yawAt = u => { const a = ax(u); return Math.atan2(-a[1], -a[0]); };          // 區域 +x 沿 u（往坊市），+z 朝南（l 負）
const at = (b, u, l, y, fn, turn) => { const p = V3(u, l, y); b.push(p[0], p[1], p[2], yawAt(u) + (turn || 0)); fn(b); b.pop(); };
const h0 = QG.h, gnd = (u, l) => { const w = W(u, l); return h0(OX - w[0], w[1] - OZ); };      // 原來的地面
const deckY = u => { const t = (u - UA) / (UB - UA); return lerp(3.03, 3.22, t) + .86 * 4 * t * (1 - t); };
let ST = 0, SH = false, LG = false, ready = false;                                // 階段、橋好了還沒開、開了但板子上還有人
const wood = () => ST < 3 || SH;
const offM = u => 7.2 * sst(337, 324, u) * sst(279, 291.5, u), offAt = u => ST < 3 ? offM(u) : 7.2 * sst(343.5, 334.5, u) * sst(274, 282.5, u);      // 木板道在官道北邊 7.2 公尺；石橋蓋好以後，要繞過欄杆頭才轉過去
const PLK = .42;                                                                   // 木板面高出水面

// ═══════════════ 2. 高度：木板道、橋面 ═══════════════
const LIP = 1.15, ramp = d => d < WLK ? PLK : PLK - (d - WLK) * LIP;                  // 板子兩側有護木與踏腳石：由水裡一步一步踩得上來
const lift = (u, v, h) => {
  if (u < 278 || u > 338 || v < 4 || v > 40) return h; const a = ax(u), l = (v - vr(u)) * a[0];
  if (ST >= 2 && u > UA && u < UB && abs(l) < HO) h = max(h, deckY(u) - (ST < 3 ? .26 : 0));
  if ((wood() || LG) && h < PLK) { const d = abs(l - offAt(u)); if (d < WLK + 1.1) h = max(h, ramp(d)); } return h;
};
const over = (x, z) => { const u = OX - x, v = z - OZ; if (u < 278 || u > 338 || v < 4 || v > 40) return false; const h = h0(u, v); const y = lift(u, v, h); return y > h + .001 && y > -.02; };
QG.h = (u, v) => lift(u, v, h0(u, v));
{ const g0 = hAt, g1 = function (x, z) { const h = g0(x, z); if (x < OX - 338 || x > OX - 278 || z < OZ + 4 || z > OZ + 40) return h; return lift(OX - x, z - OZ, h - OY) + OY; }; for (const k in g0) g1[k] = g0[k]; hAt = g1; }   // eslint-disable-line no-global-assign
{ const w0 = waterH; waterH = function (x, z) { return over(x, z) ? -1e3 : w0(x, z); }; for (const k in w0) waterH[k] = w0[k]; }   // eslint-disable-line no-global-assign

// ═══════════════ 3. 模型 ═══════════════
const g = { lu0: () => ST < 1, luD: () => wood() || LG, luG: () => ST < 3, luC: () => ST < 2, luP: () => ST === 1 || ST === 2, lu1: () => ST === 1, luW: () => ST >= 2, lu2: () => ST === 2, lu3: () => ST >= 3 }; Object.assign(K.gate, g);
const add = (u, l, grp, fn, o) => { const w = W(u, l); K.add(Object.assign({ x: w[0], z: w[1], k: 'lu', grp, solid: false, fn(b, lod) { if (lod < 3) fn(b, lod); } }, o)); };
const LAMPS = [], lamp = (u, l, y, o) => { const p = V3(u, l, y); LAMPS.push(K.lamp(Object.assign({ x: p[0], y: p[1], z: p[2], R: 7.6, k: 0, h: .24, ck: 0, k1: 1.25 }, o))); };
const BLU = [.78, .83, .84], WORN = [.90, .89, .83], WET = [.46, .52, .47], OLD = [.70, .73, .65];
const ARC = [{ u: 301.9, a: 2.35, y: .30, r: 2.15, n: 11 }, { u: 309.0, a: 3.15, y: .30, r: 2.72, n: 13 }, { u: 316.1, a: 2.35, y: .30, r: 2.15, n: 11 }], PIER = [305.2, 312.8], ABUT = [299.0, 319.0];
const arcTop = u => { for (const q of ARC) { const t = (u - q.u) / q.a; if (abs(t) < 1) return q.y + q.r * Math.sqrt(1 - t * t); } return null; };

// ---- 3a. 橋身：兩側石牆、拱券、分水尖、雁翅（砌石以後一直在）----
for (const sd of [-1, 1]) for (const [ua, ub] of [[UA - .6, 305.2], [305.2, 312.8], [312.8, UB + .6]]) add((ua + ub) / 2, sd * HO, 'luW', (b, lod) => {
  const cut = [ua, ub]; for (const q of ARC) for (let k = 0; k <= (lod ? 8 : 18); k++) { const u = q.u - q.a * cos(k / (lod ? 8 : 18) * PI); if (u > ua && u < ub) cut.push(u); } const st = [1.0, 1.6, 3][lod]; for (let u = ua + st; u < ub; u += st) if (arcTop(u) == null) cut.push(u); cut.sort((p, q) => p - q);
  for (let i = 0; i < cut.length - 1; i++) {
    const u0 = cut[i], u1 = cut[i + 1]; if (u1 - u0 < .004) continue; const m = (u0 + u1) / 2, t = arcTop(m), e0 = t == null ? null : arcTop(u0 + 1e-4) || ARC.find(q => abs(m - q.u) < q.a).y, e1 = t == null ? null : arcTop(u1 - 1e-4) || ARC.find(q => abs(m - q.u) < q.a).y;
    const lo0 = e0 == null ? min(-1.4, gnd(u0, sd * HO) - .6) : e0, lo1 = e1 == null ? min(-1.4, gnd(u1, sd * HO) - .6) : e1, F = (y0, z0, y1, z1, c, k, a0, a1) => { b.mat(M.ASHLAR, c, k).aux(1).seed(sd > 0 ? 9 : 40); const A = V3(u0, sd * HO, y0), B = V3(u1, sd * HO, z0), C = V3(u1, sd * HO, z1), D = V3(u0, sd * HO, y1); const w = ax(m), nx = -w[1] * sd, nz = w[0] * sd, i = b.nv, a = [[A, u0 - 309, y0, a0], [B, u1 - 309, z0, a0], [C, u1 - 309, z1, a1], [D, u0 - 309, y1, a1]]; b.need(4, 6); for (const q of a) b.V(q[0][0], q[0][1], q[0][2], nx, 0, nz, w[0], 0, w[1], q[1], q[2], q[3]); b.Q(i, i + 1, i + 2, i + 3); };      // 石縫照真正的水平與垂直，不跟著拱頂斜
    const wl = .34, d0 = deckY(u0) - .10, d1 = deckY(u1) - .10; if (lo0 < wl) { F(lo0, lo1, wl, wl, WET, 1, .7, .85); F(wl, wl, d0, d1, BLU, .98, .86, 1); } else F(lo0, lo1, d0, d1, BLU, .98, .92, 1);
  }
});
for (const q of ARC) {
  // 券洞裡面
  add(q.u, 0, 'luW', (b, lod) => {
    const n = [22, 14, 8][lod], nl = lod ? 2 : 6, p = i => { if (i === 0) return [q.u - q.a, -1.4]; if (i === n + 2) return [q.u + q.a, -1.4]; const t = (i - 1) / n * PI; return [q.u - q.a * cos(t), q.y + q.r * sin(t)]; };
    for (let i = 0; i < n + 2; i++) { const A = p(i), B = p(i + 1), w = i === 0 || i === n + 1; for (let j = 0; j < nl; j++) { const l0 = lerp(-HO, HO, j / nl), l1 = lerp(-HO, HO, (j + 1) / nl), e = x => lerp(.92, .42, 1 - Math.pow(abs(x) / HO, 1.6)); b.mat(M.ASHLAR, w ? WET : BLU, w ? 1 : .86).aux(1).seed(21); const s = i * .55; b.face(V3(A[0], l0, A[1]), V3(A[0], l1, A[1]), V3(B[0], l1, B[1]), V3(B[0], l0, B[1]), l0 + 5, s, 0, e((l0 + l1) / 2), e((l0 + l1) / 2)); } }
  });
  // 券石：一塊一塊，正中的龍門石大一號
  for (const sd of [-1, 1]) add(q.u, sd * 4.2, 'luW', (b, lod) => {
    const r = P.rng(q.u % 1 * .7 + (sd > 0 ? .2 : .1)); if (lod === 2) { b.mat(M.STONE, WORN, .94); for (let k = 0; k < 7; k++) { const a = k / 7 * PI, c = (k + 1) / 7 * PI, f = (t, R) => V3(q.u - (q.a + R) * cos(t), sd * (HO + .07), q.y + (q.r + R) * sin(t)); b.face(f(a, 0), f(c, 0), f(c, .42), f(a, .42)); } return; }
    for (let k = 0; k < q.n; k++) {
      const key = k === q.n >> 1, gp = lod ? 0 : .012, a = k / q.n * PI + gp, c = (k + 1) / q.n * PI - gp, H = key ? .60 : .40 + (k & 1 ? .05 : 0), pr = key ? .15 : .075, f = (t, R, z) => V3(q.u - (q.a + R) * cos(t), sd * (HO + z), q.y + (q.r + R) * sin(t)), bv = lod ? 0 : .022, sg = key ? .035 : 0;
      b.mat(M.STONE, key ? WORN : BLU, (key ? 1.02 : .96) + r() * .14).seed((r() * 255) | 0); const I = [[a + bv / 2, bv], [c - bv / 2, bv], [c - bv / 2 + sg, H - bv], [a + bv / 2 - sg, H - bv]], E = [[a, 0], [c, 0], [c + sg, H], [a - sg, H]];
      b.face(...I.map(e => f(e[0], e[1], pr)), k, 0); if (bv) for (let j = 0; j < 4; j++) { const m = (j + 1) & 3; b.face(f(E[j][0], E[j][1], pr - bv), f(E[m][0], E[m][1], pr - bv), f(I[m][0], I[m][1], pr), f(I[j][0], I[j][1], pr)); }
      for (let j = 0; j < 4; j++) { const m = (j + 1) & 3; b.face(f(E[j][0], E[j][1], -.02), f(E[m][0], E[m][1], -.02), f(E[m][0], E[m][1], pr - bv), f(E[j][0], E[j][1], pr - bv), k, 0, 0, .8, 1); }
    }
    // 中孔的龍門石上，一張看水的獸臉
    if (q.a > 3) at(b, q.u, sd * (HO + .13), q.y + q.r + .29, b => { const L = lod ? 7 : 13, R = lod ? 5 : 9, s = P.rng(.31); b.mat(M.STONE, WORN, 1.02); b.lump(0, .02, .04, .22, .20, .16, L, R, .03, s); b.lump(0, -.07, .15, .13, .085, .12, L, R, .02, s); b.lump(0, .015, .23, .055, .05, .05, L, R, 0, s); for (const e of [-1, 1]) { b.lump(e * .095, .07, .15, .045, .045, .04, L, R, 0, s); b.lump(e * .10, .125, .14, .075, .03, .05, L, R, .05, s); b.lump(e * .19, .10, .02, .05, .10, .04, L, R, 0, s); b.pole([e * .10, .16, .03], [e * .17, .31, -.02], .034, .012, lod ? 5 : 8, 2); if (!lod) for (let i = 0; i < 4; i++) b.lump(e * (.12 + i * .025), -.09 - i * .035, .10 - i * .02, .045, .035, .04, 8, 5, .06, s); } if (!lod) { b.mat(M.DARK, [.3, .3, .3]); b.box(0, -.115, .20, .16, .018, .09, { skip: 0 }); for (const e of [-1, 1]) b.lump(e * .095, .07, .185, .016, .016, .012, 7, 5, 0, s); } }, sd > 0 ? PI : 0);
  });
}
// 分水尖
for (const p of PIER) for (const sd of [-1, 1]) add(p, sd * 4.6, 'luW', (b, lod) => at(b, p, 0, 0, b => {
  const s = -sd, z = s * HO, k = .80, t = s * (HO + 1.12), f = (y0, y1, c, q, a0, a1) => { b.mat(M.ASHLAR, c, q).aux(1); for (const e of [-1, 1]) b.face([e * k, y0, z], [0, y0, t], [0, y1, t], [e * k, y1, z], 0, y0, 0, a0, a1); }; f(-1.4, .34, WET, 1, .7, .85); f(.34, 1.42, BLU, 1, .9, 1);
  b.mat(M.STONE, WORN, .98); const E = .06, y = 1.42, A = [-k - E, y, z], B = [0, y, t + s * E * 1.6], C = [k + E, y, z], a = [-k - E, y + .13, z], c = [k + E, y + .13, z], d = [0, y + .13, t + s * E * 1.6], tp = [0, y + .62, z]; b.face(A, B, d, a); b.face(B, C, c, d); b.tri(a, d, tp); b.tri(d, c, tp); if (!lod) b.lathe(0, y + .10, t - s * .10, [[.09, 0], [.10, .05], [.05, .13], [0, .15]], 8);
}));

// ---- 3b. 完工：石板橋面、地栿、欄杆、抱鼓石、燈 ----
const top = (u, l) => max(deckY(u), gnd(u, l) + .015), COL = [-3.62, -2.78, -1.93, -1.16, -.74, .74, 1.16, 1.93, 2.78, 3.62], RUT = [3, 5], NB = 19, BU0 = UA + 1.0, BU1 = UB - 1.0, BAY = (BU1 - BU0) / NB, bu = i => BU0 + i * BAY, RL = 3.84;
for (let q = 0; q < 6; q++) { const ua = lerp(UA - 1.6, UB + 1.6, q / 6), ub = lerp(UA - 1.6, UB + 1.6, (q + 1) / 6); add((ua + ub) / 2, 0, 'lu3', (b, lod) => {
  if (lod) { const st = lod === 2 ? (ub - ua) / 3 : .95, n = Math.round((ub - ua) / st); for (let i = 0; i < n; i++) { const u0 = lerp(ua, ub, i / n), u1 = lerp(ua, ub, (i + 1) / n); if (lod === 2) { b.mat(M.FLAG, WORN, .96).aux(0); b.face(V3(u0, -HW, top(u0, 0)), V3(u1, -HW, top(u1, 0)), V3(u1, HW, top(u1, 0)), V3(u0, HW, top(u0, 0)), u0 - 309, 0); continue; } for (let c = 0; c < 9; c++) { const ru = RUT.includes(c), dy = ru ? .025 : 0, l0 = COL[c], l1 = COL[c + 1]; b.mat(M.STONE, ru ? BLU : WORN, (ru ? .80 : .90) + P.hash(i * 3 + q * 40, c) * .16).seed(i * 7 + c); b.face(V3(u0, l0, top(u0, l0) - dy), V3(u1, l0, top(u1, l0) - dy), V3(u1, l1, top(u1, l1) - dy), V3(u0, l1, top(u0, l1) - dy), u0 - 309, l0); } } return; }
  for (let c = 0; c < 9; c++) {
    const r = P.rng((c * .137 + q * .291 + .07) % 1), ru = RUT.includes(c), l0 = COL[c], l1 = COL[c + 1]; let u = ua; while (u < ub - .02) {
      let e = u + (c === 4 ? .52 + r() * .26 : ru ? 1.1 + r() * .5 : .72 + r() * .62); if (e > ub - .3) e = ub; const g1 = .010, B = .020, dy = (r() - .5) * .016, a0 = u + g1, a1 = e - g1, b0 = l0 + g1, b1 = l1 - g1, y = (x, z, d) => V3(x, z, top(x, z) + dy - (d || 0)); const k = (ru ? .84 : c === 4 ? 1.0 : .90) + r() * .17, moss = c === 0 || c === 8 ? r() * .10 : 0; u = e;
      if ((a0 < UA - .4 || a1 > UB + .4) && r() < .28) continue;
      b.mat(M.STONE, [WORN[0] - moss, WORN[1] - moss * .55, WORN[2] - moss], k).seed((r() * 255) | 0);
      if (ru) { const m = (b0 + b1) / 2, w = .085; b.face(y(a0, b0), y(a1, b0), y(a1, m - w), y(a0, m - w), u - 309, 0); b.face(y(a0, m - w), y(a1, m - w), y(a1, m, .045), y(a0, m, .045), u - 309, .4, 0, .82, .7); b.face(y(a0, m, .045), y(a1, m, .045), y(a1, m + w), y(a0, m + w), u - 309, .6, 0, .7, .82); b.face(y(a0, m + w), y(a1, m + w), y(a1, b1), y(a0, b1), u - 309, .8); continue; }
      b.face(y(a0 + B, b0 + B), y(a1 - B, b0 + B), y(a1 - B, b1 - B), y(a0 + B, b1 - B), u - 309, l0); const Q = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], q2 = [[a0 + B, b0 + B], [a1 - B, b0 + B], [a1 - B, b1 - B], [a0 + B, b1 - B]]; for (let j = 0; j < 4; j++) { const m = (j + 1) & 3; b.face(y(Q[j][0], Q[j][1], .022), y(Q[m][0], Q[m][1], .022), y(q2[m][0], q2[m][1]), y(q2[j][0], q2[j][1]), 0, 0, 0, .6, .95); }
    }
  }
  b.mat(M.SOIL, [.62, .60, .52]).aux(0); for (let i = 0; i < 8; i++) { const u0 = lerp(ua, ub, i / 8), u1 = lerp(ua, ub, (i + 1) / 8); b.face(V3(u0, -HW, top(u0, 0) - .026), V3(u1, -HW, top(u1, 0) - .026), V3(u1, HW, top(u1, 0) - .026), V3(u0, HW, top(u0, 0) - .026), u0 - 309, 0, 0, .55, .55); }
}); }
const lotus = [[.075, 0], [.10, .025], [.062, .055], [.115, .10], [.125, .165], [.085, .235], [.03, .285], [0, .295]];
function lion(b, lod, sdd) { // 望柱上的小獅子：每一隻的頭都轉得不一樣
  const L = lod ? 6 : 12, R = lod ? 4 : 8, s = P.rng(sdd), tw = (s() - .5) * 1.3, nod = (s() - .3) * .3; b.lathe(0, 0, 0, [[.085, 0], [.115, .02], [.115, .055], [.09, .07], [0, .07]], lod ? 6 : 10); b.lump(0, .17, -.03, .085, .11, .10, L, R, .03, s); b.lump(0, .22, .04, .075, .085, .065, L, R, .03, s); for (const e of [-1, 1]) { b.pole([e * .055, .22, .07], [e * .05, .075, .10], .026, .024, lod ? 4 : 7, 2); b.lump(e * .075, .11, -.02, .04, .05, .075, L, R, 0, s); }
  b.push(0, .325, .05, tw, nod); b.lump(0, .02, -.03, .115, .11, .085, L, R, .14, s); b.lump(0, .01, .04, .078, .072, .07, L, R, .02, s); b.lump(0, -.02, .10, .048, .036, .036, L, R, 0, s); for (const e of [-1, 1]) { b.lump(e * .075, .075, .01, .026, .03, .018, L, R, 0, s); if (!lod) b.lump(e * .034, .028, .092, .018, .016, .014, 7, 5, 0, s); } b.pop(); if (!lod && s() < .45) b.lump(.10, .11, .09, .045, .042, .045, 8, 6, .06, s);      // 有幾隻腳邊踩著球
}
const isLion = i => i === 0 || i === NB || i % 3 === 0, isLamp = (i, sd) => (sd > 0 ? i % 6 === 1 : i % 6 === 4) || i === NB - 1 && sd < 0 && false;
for (const sd of [-1, 1]) for (let q = 0; q < 4; q++) { const i0 = [0, 5, 10, 15][q], i1 = [5, 10, 15, 19][q]; add(bu((i0 + i1) / 2), sd * RL, 'lu3', (b, lod) => {
  const st = [.80, .83, .79], y = u => max(deckY(u), 0), pt = (u, h, z) => V3(u, sd * (RL + (z || 0)), y(u) + h);
  { const L = LAMPS.filter(o => abs(OX - o.x - bu((i0 + i1) / 2)) < 9 && o.lu), A = []; for (const o of L) A.push(o.x, o.y, o.z, 2.6, .55); b.lt = lod < 2 && A.length ? A : null; }
  // 地栿：壓在橋邊、挑出牆外的一道長石
  for (let i = i0; i < i1; i++) { const u0 = bu(i) - (i ? 0 : 1.2), u1 = bu(i + 1) + (i === NB - 1 ? 1.2 : 0), m = (u0 + u1) / 2, r = P.hash(i * 5, sd * 3 + 9); b.mat(M.STONE, BLU, .97 + r * .12).seed(i * 31); for (const [a, c] of lod === 2 ? [[u0, u1]] : [[u0, m - .006], [m + .006, u1]]) b.beam(pt(a, -.035, .03), pt(c, -.035, .03), .62, .20, { ch: .03 }); }
  for (let i = i0; i <= i1; i++) {
    if (i === i1 && q < 3) continue; const u = bu(i); b.mat(M.STONE, st, .98 + P.hash(i, sd + 3) * .1).seed(i * 17 + (sd > 0 ? 90 : 0));
    at(b, u, sd * RL, y(u) + .06, b => { b.box(0, 0, 0, .23, 1.14, .23, { ch: .022, a0: .8 }); if (lod === 2) { b.box(0, 1.14, 0, .2, .28, .2); return; } if (!lod) { for (const f of [-1, 1]) { b.box(0, .16, f * .115, .13, .80, .02, { ch: .008, skip: 0 }); b.box(f * .115, .16, 0, .02, .80, .13, { ch: .008, skip: 0 }); } } b.box(0, 1.14, 0, .27, .05, .27, { ch: .012, skip: 0 }); if (isLion(i)) { b.push(0, 1.18, 0); lion(b, lod, (i * .173 + (sd > 0 ? .31 : .07)) % 1); b.pop(); } else b.lathe(0, 1.19, 0, lod ? lotus.filter((e, k) => k % 2 === 0 || k > 5) : lotus, lod ? 6 : 14); }, sd > 0 ? 0 : PI);
  }
  // 尋杖、雲栱、華版
  for (let i = i0; i < i1; i++) {
    const u0 = bu(i) + .11, u1 = bu(i + 1) - .11, um = (u0 + u1) / 2; b.mat(M.STONE, st, 1.0 + P.hash(i, sd * 7 + 20) * .08).seed(i * 23 + 5);
    b.beam(pt(u0, 1.02), pt(u1, 1.02), .16, .135, { ch: .04, noCap: 1 }); if (lod === 2) { b.beam(pt(u0, .36), pt(u1, .36), .10, .58, { noCap: 1 }); continue; }
    b.beam(pt(u0, .69), pt(u1, .69), .17, .075, { ch: .018, noCap: 1 }); b.beam(pt(u0, .11), pt(u1, .11), .17, .12, { ch: .018, noCap: 1 }); b.beam(pt(u0, .41), pt(u1, .41), .085, .50, { noCap: 1, ao: .94 });
    for (const t of [.26, .5, .74]) { const u = lerp(u0, u1, t); at(b, u, sd * RL, y(u) + .725, b => { b.tbox(0, 0, 0, .14, .09, .09, .07, .10, { skip: 12 }); b.tbox(0, .10, 0, .10, .08, .30, .12, .125, { skip: 12 }); if (!lod) for (const e of [-1, 1]) b.lump(e * .115, .20, 0, .05, .035, .065, 8, 6, 0, () => .5); }); }
    if (!lod) for (const e of [-1, 1]) for (const f of [-1, 1]) { const c = um + e * (u1 - u0) * .25, w = (u1 - u0) / 2 - .12; at(b, c, sd * RL, y(c), b => { b.push(0, 0, 0, 0, 0, 0); for (const h of [.19, .60]) b.box(0, h, f * .046, w, .026, .022, { ch: .007, skip: 0 }); for (const k of [-1, 1]) b.box(k * (w / 2 - .013), .19, f * .046, .026, .43, .022, { ch: .007, skip: 0 }); // 版心：蓮，捲草
      b.lathe(0, .405, f * .043, [[0, -.10], [.085, -.06], [.115, 0], [.085, .06], [0, .10]], 12, .92, .20); for (const k of [-1, 1]) { let pv = null; for (let j = 0; j <= 7; j++) { const t = j / 7, a = 1.0 + t * 4.4, r = .105 * (1 - t * .72), p = [k * (.135 + .105 + cos(a) * r * 1.0), .395 + sin(a) * r, f * .048]; if (pv) b.pole(pv, p, .016 * (1 - t * .4), .013, 5, 0, .95); pv = p; } b.lump(k * .335, .50, f * .046, .05, .022, .016, 7, 5, 0, () => .5); } b.pop(); }); }
  }
  // 抱鼓石：欄杆兩頭收尾
  for (const [i, s] of [[0, -1], [NB, 1]]) if (i >= i0 && i <= i1 && (i === 0 || q === 3)) { const u = bu(i) + s * .62; at(b, u, sd * RL, max(y(u), gnd(u, sd * RL)) + .02, b => { b.mat(M.STONE, st, 1.02); b.push(0, 0, 0, s > 0 ? 0 : PI); b.tbox(-.02, 0, 0, 1.0, .20, .86, .17, .20, { skip: 0 }); const n = lod ? 9 : 20; b.pole([-.10, .52, -.085], [-.10, .52, .085], .36, .36, n, 3); if (!lod) for (const f of [-1, 1]) { b.pole([-.10, .52, f * .085], [-.10, .52, f * .105], .27, .25, 18, 2); b.lump(-.10, .52, f * .105, .09, .09, .035, 10, 6, 0, () => .5); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; b.lump(-.10 + cos(a) * .315, .52 + sin(a) * .315, f * .088, .018, .018, .014, 5, 4, 0, () => .5); } } b.tbox(.34, .18, 0, .52, .17, .16, .15, .20, { skip: 0 }); b.pop(); }); }
  // 夜燈
  for (let i = i0; i < i1; i++) if (isLamp(i, sd)) { const u = bu(i) + .17; b.lt = null; at(b, u, sd * (RL - .20), y(u) + .02, b => { P.hookLamp(b, lod, 0, 0, 0, 1, .18); if (lod < 2) { b.mat(M.STRAW, [.9, .78, .55]); b.pole([0, .98, 0], [0, 1.08, 0], .06, .06, 6, 3); } }, sd > 0 ? -PI / 2 : PI / 2); }
}); }
for (const sd of [-1, 1]) for (let i = 0; i < NB; i++) if (isLamp(i, sd)) lamp(bu(i) + .17, sd * (RL - .64), deckY(bu(i)) + 2.25, { lu: 1 });

// ---- 3c. 橋名、龜趺碑、橋頭小石 ----
const NAMEV = 79, NAMEH = 78, TABA = 76, TABB = 77;   // 字圖最後一列，K.WORDS 用不到
const quad = (b, cell, cx, cy, w, h, z, gold) => { b.mat(M.TEXT, [1, 1, 1]).aux(cell).seed(gold ? 200 : 60); const i = b.nv; b.need(4, 6); b.V(cx - w / 2, cy - h / 2, z, 0, 0, 1, 1, 0, 0, 0, 0); b.V(cx + w / 2, cy - h / 2, z, 0, 0, 1, 1, 0, 0, 1, 0); b.V(cx + w / 2, cy + h / 2, z, 0, 0, 1, 1, 0, 0, 1, 1); b.V(cx - w / 2, cy + h / 2, z, 0, 0, 1, 1, 0, 0, 0, 1); b.Q(i, i + 1, i + 2, i + 3); };
for (const sd of [-1, 1]) add(309, sd * 4.3, 'lu3', (b, lod) => { b.push(0, 0, 0); at(b, 309, sd * (HO + .33), deckY(309) - .26, b => { b.mat(M.STONE, WORN, 1.06); b.box(0, .03, -.05, 1.62, .56, .16, { ch: .03, skip: 0 }); if (lod < 2) { b.mat(M.STONE, BLU, .84); b.box(0, .08, .035, 1.44, .46, .012, { skip: 0 }); quad(b, NAMEH, 0, .31, 1.36, 1.36 / 1, .046, 0); } }, sd > 0 ? PI : 0); b.pop(); });
const STELE = { u: 334.6, l: -6.0 }, NAMEROCK = { u: 283.4, l: 5.4 };
add(STELE.u, STELE.l, 'lu3', (b, lod) => at(b, STELE.u, STELE.l, gnd(STELE.u, STELE.l), b => {
  const L = lod === 0 ? 20 : lod === 1 ? 11 : 7, R = lod === 0 ? 12 : lod === 1 ? 7 : 5, r = P.rng(.27), t = BLU, f = lod < 2; b.mat(M.ASHLAR, OLD, 1.04).aux(1); b.box(0, -.4, 0, 2.7, .52, 2.0, { ch: .05 }); b.push(0, .12, 0);
  // 贔屭：馱著碑的老龜，頭朝著路
  b.mat(M.STONE, t, .98); b.lump(0, .30, -.02, .72, .34, .86, L, R, .012, r); b.lathe(0, .18, -.02, [[.70, -.06], [.80, .0], [.78, .06], [.66, .09]], L + 4, 1, 1.18); for (const e of [-1, 1]) for (const z of [-1, 1]) { b.lump(e * .62, .12, z * .60, .19, .15, .24, L, R, .03, r); if (f) for (let k = -1; k < 2; k++) b.lump(e * .62 + k * .085, .05, z * .60 + (z > 0 ? .22 : .16), .035, .04, .06, 6, 4, 0, r); }
  b.pole([0, .30, .72], [0, .50, 1.05], .19, .15, L, 0); b.lump(0, .55, 1.12, .19, .165, .24, L, R, .02, r); b.lump(0, .50, 1.31, .13, .095, .12, L, R, .02, r); for (const e of [-1, 1]) { b.lump(e * .13, .63, 1.17, .045, .05, .05, 8, 6, 0, r); if (f) b.lump(e * .06, .535, 1.42, .018, .016, .014, 6, 4, 0, r); } if (f) { b.mat(M.DARK, [.32, .32, .30]); b.box(0, .455, 1.36, .20, .014, .16, { skip: 0 }); b.mat(M.STONE, t, .90); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.lump(sin(a) * .40, .52, cos(a) * .48, .20, .10, .22, lod ? 6 : 7, 4, 0, r); } } b.pole([0, .22, -.80], [.12, .12, -1.06], .09, .03, 8, 2);
  // 碑座、碑身、碑首
  b.mat(M.STONE, WORN, .96); b.box(0, .56, 0, 1.24, .16, .46, { ch: .03, skip: 0 }); b.box(0, .70, 0, 1.08, 1.86, .26, { ch: .03, a0: .85 }); b.box(0, 2.54, 0, 1.20, .42, .34, { ch: .07, skip: 0 }); if (f) { for (const e of [-1, 1]) { b.lump(e * .40, 2.96, 0, .22, .13, .17, L, R, .06, r); b.lump(e * .16, 3.02, 0, .20, .13, .17, L, R, .06, r); let pv = null; for (let k = 0; k <= 10; k++) { const s = k / 10, p = [e * (.50 - s * .34 + .05 * sin(s * 9)), 2.60 + .16 * sin(s * 7 + 1) + s * .10, .175]; if (pv) b.pole(pv, p, .028, .026, 6, 0); pv = p; } } b.box(0, 2.62, .16, .36, .26, .03, { ch: .01, skip: 0 }); } else b.box(0, 2.94, 0, .8, .14, .3, { ch: .03 });
  b.mat(M.STONE, BLU, .80); b.box(0, .80, .128, .94, 1.68, .010, { skip: 0 }); quad(b, TABA, 0, 2.06, .92, .84, .147, 0); quad(b, TABB, 0, 1.22, .92, .84, .147, 0); b.pop();
}, PI));
add(NAMEROCK.u, NAMEROCK.l, 'lu3', (b, lod) => at(b, NAMEROCK.u, NAMEROCK.l, gnd(NAMEROCK.u, NAMEROCK.l), b => { const r = P.rng(.63); b.mat(M.ROCK, [.98, 1.0, .98]).aux(0); b.lump(0, .55, 0, .62, 1.05, .34, lod ? 9 : 16, lod ? 6 : 11, .06, r); b.lump(-.55, .05, .1, .35, .30, .30, lod ? 7 : 11, lod ? 5 : 7, .10, r); b.lump(.6, .02, -.1, .28, .24, .26, lod ? 7 : 11, lod ? 5 : 7, .10, r); b.mat(M.STONE, BLU, .86); b.box(0, .16, .30, .46, 1.14, .10, { ch: .03, skip: 0 }); if (lod < 2) quad(b, NAMEV, 0, .73, 1.10, 1.10, .358, 0); }, PI));

// ---- 3d. 田埂道接到橋頭：順著塘的北岸鋪的散石 ----
{ const PT = [[283.5, 21.8], [285.5, 26.5], [288.5, 31], [292.5, 35.2], [297.5, 38.6], [302.2, 41.2]], L = []; for (let i = 0; i < PT.length - 1; i++) { const a = PT[i], c = PT[i + 1], n = Math.round(hyp(c[0] - a[0], c[1] - a[1]) / .82); for (let k = 0; k < n; k++) L.push([lerp(a[0], c[0], k / n), lerp(a[1], c[1], k / n)]); }
  for (let i = 0; i < L.length; i += 10) { const T = L.slice(i, i + 10), m = T[T.length >> 1]; K.add({ x: OX - m[0], z: OZ + m[1], k: 'lu', grp: 'lu3', solid: false, noSh: 1, fn(b, lod) { if (lod > 1) return; T.forEach((p, j) => { const r = P.rng(((i + j) * .173 + .05) % 1); for (const s of r() < .4 ? [-.42, .40] : [(r() - .5) * .3]) { const R = s ? .34 + r() * .1 : .46 + r() * .14, X = OX - p[0] + s * .8, Z = OZ + p[1] + s * .5 + (r() - .5) * .2, n = 8, a0 = r() * TAU, c = [], y = h0(OX - X, Z - OZ) + OY; b.mat(M.STONE, OLD, 1.02 + r() * .2).seed((r() * 255) | 0); for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU, q = R * (.8 + r() * .35); c.push([X + cos(a) * q, Z + sin(a) * q]); } const Y = (q, d) => [q[0], h0(OX - q[0], q[1] - OZ) + OY + d, q[1]]; for (let k = 0; k < n; k++) { const a = c[k], e = c[(k + 1) % n], q = (w, f) => [lerp(X, w[0], f), lerp(Z, w[1], f)]; b.tri([X, y + .055, Z], Y(q(e, .86), .05), Y(q(a, .86), .05), 0, 0); b.face(Y(a, -.03), Y(e, -.03), Y(q(e, .86), .05), Y(q(a, .86), .05), 0, 0, 0, .7, 1); } } }); } }); } }

// ---- 3e. 木板道（完工以前）----
for (let q = 0; q < 4; q++) { const ua = 289 + q * 9.25, ub = ua + 9.25; add((ua + ub) / 2, 7.2, 'luD', (b, lod) => {
  const r = P.rng(.17 + q * .19), G0 = (u, l) => gnd(u, l), wl = u => G0(u, offM(u)) < .36;
  // 樁、橫木、縱木
  for (let u = Math.ceil(ua / 2.3) * 2.3; u < ub; u += 2.3) { if (!wl(u)) continue; const o = offM(u); for (const e of [-1, 1]) { const l = o + e * (1.38 + r() * .16), t = .30 + r() * .55, a = V3(u + (r() - .5) * .2, l + e * .12, -1.2), c = V3(u, l, t); b.mat(M.BARK, [1.05, .98, .88], .9 + r() * .2).seed((r() * 255) | 0); if (lod === 2) b.beam(a, c, .16, .16); else b.pole(a, c, .085, .07, lod ? 5 : 8, 2); if (!lod) { b.mat(M.STRAW, [.85, .74, .52]); b.pole(V3(u, l, .20), V3(u, l, .30), .10, .10, 7, 0); } } b.mat(M.BARK, [.92, .86, .78]); b.pole(V3(u, o - 1.75, .21), V3(u, o + 1.75, .23), .075, .06, lod ? 5 : 8, 3); }
  if (lod < 2) for (const e of [-1.05, 0, 1.05]) for (let u = ua; u < ub; u += 2.3) if (wl(u) || wl(u + 2.3)) { b.mat(M.BARK, [.90, .82, .72]); b.pole(V3(u - .15, offM(u) + e, .30), V3(u + 2.45, offM(u + 2.3) + e + (r() - .5) * .1, .30), .065, .055, lod ? 4 : 7, 3); }
  // 板：長短、顏色都不齊；有兩處補過
  let u = ua; while (u < ub) { const w = .24 + r() * .12, m = u + w / 2, o = offM(m), g1 = G0(m, o), k = r(); u += w + .015 + (r() < .12 ? .05 : 0); if (g1 > 1.15) continue; const bank = g1 > .34, fresh = r() < .10, len = (bank ? 1.5 : 1.62) + r() * .24, sh = (r() - .5) * .22, sk = (r() - .5) * .10, y = l => bank ? max(G0(m, l) + .045, PLK) : PLK + (k - .5) * .02;
    if (bank && r() < .22) continue; b.mat(bank ? M.BARK : M.PLANK, fresh ? [1.35, 1.18, .92] : [.92, .86, .78], .80 + r() * .34).seed((r() * 255) | 0); const A = V3(m - sk, o - len + sh, y(o - len) - .035), B = V3(m + sk, o + len + sh, y(o + len) - .035); if (bank && lod < 2) b.pole(A, B, .10, .085, lod ? 5 : 8, 3); else b.beam(A, B, w, .06, { ch: .008 }); }
  // 兩側的護木與踏腳石：掉進水裡的人踩得上來
  if (lod < 2) for (const e of [-1, 1]) { for (let u = ua; u < ub - .1; u += 3.1) { const v = min(u + 3.0, ub); if (!wl(u) || !wl(v)) continue; const d = WLK + .26; b.mat(M.BARK, [1.0, .92, .80], .85 + r() * .2); b.pole(V3(u, offM(u) + e * d, .10), V3(v, offM(v) + e * (d + (r() - .5) * .06), .08), .12, .10, lod ? 5 : 9, 3); }
    for (let k = 0; k < 3; k++) { const u = ua + 1.4 + k * 3.1 + r() * .7; if (!wl(u) || u > ub) continue; const p = V3(u, offM(u) + e * (WLK + .62), -.24); b.mat(M.STONE, [.80, .84, .74], .92 + r() * .16).seed((r() * 255) | 0); b.lump(p[0], p[1], p[2], .42 + r() * .10, .30, .30 + r() * .06, lod ? 7 : 12, lod ? 4 : 7, .10, r); } }
  // 一邊有繩：繫著破布，提醒夜裡過路的人
  let pv = null; for (let v = Math.ceil(ua / 4.6) * 4.6 - 4.6; v < ub + 4.6; v += 4.6) { const q1 = v > 292 && v < 322, o = offM(v) + 1.72, h = .42 + .95 + P.hash(v * 3, 7) * .2; if (q1 && v >= ua && v < ub) { b.mat(M.BARK, [1, .92, .8]); b.pole(V3(v, o + .06, -1.0), V3(v, o, h + .08), .05, .04, lod ? 4 : 7, 2); } if (q1 && pv && lod < 2 && v > ua - .1 && v < ub + 4.5 && pv[0] >= ua - .1) { b.mat(M.STRAW, [.92, .80, .58]); let a = V3(pv[0], pv[1], pv[2]); for (let j = 1; j <= 6; j++) { const t = j / 6, c = V3(lerp(pv[0], v, t), lerp(pv[1], o, t), lerp(pv[2], h, t) - .22 * 4 * t * (1 - t)); b.pole(a, c, .013, .013, 4, 0); a = c; } if (!lod) { const c = V3((pv[0] + v) / 2, (pv[1] + o) / 2, (pv[2] + h) / 2 - .22); b.mat(M.CLOTH, [.70, .30, .22]).aux(0); b.sheet((s, t) => [c[0] + (s - .5) * .10 + .02 * sin(t * 5), c[1] - t * .34, c[2] + .02 * sin(s * 4)], 2, 4, .1, .34, (s, t) => t * .6); } } pv = q1 ? [v, o, h] : null; }
}); }

// ---- 3f. 修橋以前：陷在泥裡的車、水裡的舊橋石、攔路的繩 ----
add(292.6, -1.0, 'lu0', (b, lod) => { const r = P.rng(.41), s = (u, l, w, h, d, y, ro, k) => at(b, u, l, y, b => { b.push(0, 0, 0, 0, ro * .5, ro); b.mat(M.ASHLAR, OLD, k || .92).aux(1); b.box(0, 0, 0, w, h, d, { ch: .05, skip: 0 }); b.pop(); }, r() * 1.2 - .6);
  s(303.2, -1.6, 1.5, .8, .9, -.5, .16); s(305.0, .6, 1.2, .7, .8, -.45, -.22); s(304.4, 2.0, .9, .6, .7, -.42, .3, .8); s(313.4, -2.2, 1.6, .9, .9, -.55, -.12); s(314.6, .3, 1.1, .7, .8, -.42, .2); s(312.6, 1.7, 1.3, .5, .8, -.40, -.3, .8); s(309.4, -.4, 2.1, .32, .7, -.36, .10, .84); for (let k = 0; k < 5; k++) s(301 + k * 3.4, -3.4 + r() * 1.5, .5 + r() * .4, .4, .5, -.45, r() - .5, .8); }, {});
add(294.4, -1.6, 'lu0', (b, lod) => at(b, 294.6, -1.5, gnd(294.6, -1.5) + .10, b => { b.push(0, .30, 0, .5, .10, .30); b.mat(M.PLANK, TC.mid, .9); b.box(0, 0, 0, 1.9, .07, 1.15, { ch: .01, skip: 0 }); for (const e of [-1, 1]) { b.box(0, .05, e * .56, 1.9, .32, .05, { ch: .01, skip: 0 }); b.mat(M.WOOD, TC.mid); b.beam([-.9, -.02, e * .48], [2.5, -.05, e * .42], .08, .09, { ch: .01 }); b.mat(M.PLANK, TC.mid, .9); } const wh = (x, y, z, t) => { b.push(x, y, z, 0, t); const n = lod ? 10 : 20; b.mat(M.WOOD, TC.dark); let p = null; for (let k = 0; k <= n; k++) { const a = k / n * TAU, c = [cos(a) * .52, sin(a) * .52, 0]; if (p) b.beam(p, c, .07, .08, { noCap: 1, up: [0, 0, 1] }); p = c; } b.pole([0, 0, -.12], [0, 0, .12], .085, .085, lod ? 6 : 10, 3); for (let k = 0; k < 10; k++) { if (k === 3) continue; const a = k / 10 * TAU; b.pole([cos(a) * .08, sin(a) * .08, 0], [cos(a) * .50, sin(a) * .50, 0], .022, .02, 4, 0); } b.pop(); }; wh(-.2, -.02, .70, 0); wh(.5, -.10, -1.35, 1.35); b.pop(); b.mat(M.CLOTH, [.80, .74, .58]).aux(0); for (const [x, z] of [[.9, 1.2], [1.35, .75]]) b.lump(x, .12, z, .36, .20, .26, lod ? 7 : 12, lod ? 5 : 8, .06, P.rng(x % 1)); }));
// 路口的攔繩：西岸擋滿，東岸南邊留一個口（從水裡爬上來的人走得出去）。鋪石板的時候要上橋，就拆了
const SHUT = [[290.4, -3.2], [327.6, -1.0]];
for (const [u, lo] of SHUT) add(u, 0, 'luC', (b, lod) => { const n = lo < -2 ? 5 : 4, dl = (3.3 - lo) / (n - 1), h = i => gnd(u, lo + i * dl); for (let i = 0; i < n; i++) { const l = lo + i * dl, y = h(i); b.mat(M.BARK, [1.05, .95, .82]); b.pole(V3(u, l, y - .4), V3(u + .05, l, y + .92 + (i % 2) * .08), .05, .042, lod ? 5 : 8, 2); if (i && lod < 2) { const l0 = l - dl, y0 = h(i - 1); b.mat(M.STRAW, [.95, .82, .6]); let p = V3(u, l0, y0 + .82); for (let k = 1; k <= 5; k++) { const t = k / 5, c = V3(u, lerp(l0, l, t), lerp(y0, y, t) + .82 - .5 * t * (1 - t)); b.pole(p, c, .014, .014, 4, 0); p = c; } b.mat(M.CLOTH, [.74, .30, .20]).aux(0); const c = V3(u, l - .8, (y0 + y) / 2 + .69); b.sheet((s, t) => [c[0] + .01, c[1] - t * .28, c[2] + (s - .5) * .11], 2, 3, .1, .3, (s, t) => t * .5); } } });

// 東岸的繩欄：從路口的攔繩一路接到木板道的南緣，把人引上板子（也擋著人與尋路，不往淺水裡抄近路）
const GUARD = [[327.6, 3.3]], GUARDW = [[290.4, 3.3]]; for (let u = 325.4; u > 312; u -= 2.2) GUARD.push([u, offM(u) - 1.95]); for (let u = 292.2; u < 301; u += 2.2) GUARDW.push([u, offM(u) - 1.95]);      // 西岸也有一道，城裡來的人一樣看得到該往哪裡走
for (const [gu, GUARD_] of [[320, GUARD], [296, GUARDW]]) add(gu, 4.5, 'luG', (b, lod) => { let q = null; GUARD_.forEach(([u, l], i) => { const y = max(gnd(u, l), -.3), t = max(y, .1) + .95 + (i % 2) * .06; b.mat(M.BARK, [1.05, .95, .82]); b.pole(V3(u, l, y - .5), V3(u + .04, l, t), .05, .04, lod ? 5 : 8, 2); if (q && lod < 2) { let p = q; for (let k = 1; k <= 5; k++) { const f = k / 5, c = V3(lerp(q.u, u, f), lerp(q.l, l, f), lerp(q.t, t, f) - .10 - .4 * f * (1 - f)); if (k > 1) { b.mat(M.STRAW, [.95, .82, .6]); b.pole(p, c, .014, .014, 4, 0); } else { b.mat(M.STRAW, [.95, .82, .6]); b.pole(V3(q.u, q.l, q.t - .10), c, .014, .014, 4, 0); } p = c; } if (i % 2) { const c = V3((q.u + u) / 2, (q.l + l) / 2, (q.t + t) / 2 - .2); b.mat(M.CLOTH, [.70, .30, .22]).aux(0); b.sheet((s, t) => [c[0] + (s - .5) * .11, c[1] - t * .3, c[2] + .02 * sin(t * 5)], 2, 3, .1, .3, (s, t) => t * .5); } } q = { u, l, t }; }); });

// ---- 3g. 第一階段：木樁、基石、打樁架、施工的走道 ----
const PROW = [ABUT[0], PIER[0], PIER[1], ABUT[1]];
PROW.forEach((p, q) => add(p, 0, 'lu1', (b, lod) => {
  const r = P.rng(.23 + q * .21); for (const du of [-.58, 0, .58]) for (let i = 0; i < 9; i++) { const l = -3.9 + i * .975 + (du ? .0 : .48); if (l > 4.2) continue; const t = .55 + r() * .85; b.mat(M.BARK, [1.22, 1.06, .84], .86 + r() * .3).seed((r() * 255) | 0); const a = V3(p + du + (r() - .5) * .05, l, -1.4), c = V3(p + du + (r() - .5) * .08, l + (r() - .5) * .06, t); if (lod === 2) b.beam(a, c, .22, .22); else { b.pole(a, c, .135, .125, lod ? 6 : 10, 0); b.mat(M.WOOD, [1.45, 1.25, .95]); b.pole(c, [c[0], c[1] + .03, c[2]], .135, .10, lod ? 6 : 10, 2); if (!lod) { b.mat(M.IRON); b.pole([c[0], c[1] - .16, c[2]], [c[0], c[1] - .09, c[2]], .145, .145, 10, 0); } } }
  b.mat(M.ASHLAR, WET, 1.1).aux(1); for (let i = 0; i < 8; i++) at(b, p, -3.6 + i * 1.03, -.9, b => b.box(0, 0, 0, 2.2, .82 + r() * .16, .95, { ch: .04 }));      // 樁間的基石
  if (lod < 2) for (const e of [-1, 1]) { b.mat(M.BARK, [1.0, .9, .74]); b.pole(V3(p + e * .80, -4.4, .48), V3(p + e * .80, 4.4, .50), .06, .05, lod ? 5 : 7, 3); }
}));
add(309, 4.4, 'lu1', (b, lod) => { const r = P.rng(.57); for (let u = 298; u < 320.5; u += 2.75) { b.mat(M.BAMBOO, [1.05, 1, .82]); for (const l of [3.0, 4.6]) b.pole(V3(u, l, -1.2), V3(u + (r() - .5) * .1, l, 1.25 + r() * .5), .045, .04, lod ? 4 : 7, 2); b.pole(V3(u, 2.8, .95), V3(u, 4.8, .95), .04, .04, lod ? 4 : 6, 3); } for (const l of [3.35, 3.72, 4.09, 4.44]) for (let u = 298; u < 319; u += 2.75) { b.mat(M.PLANK, [1.25, 1.12, .9], .85 + r() * .25).seed((r() * 255) | 0); b.beam(V3(u - .15, l, 1.02 + (r() - .5) * .02), V3(u + 2.8, l, 1.02), .32, .045, { ch: .006, up: [0, 1, 0] }); } });
add(312.8, -1.2, 'lu1', (b, lod) => { const s = lod ? 5 : 9, top1 = V3(312.8, -1.2, 6.6), F = [[310.6, -3.2], [315.0, -3.2], [312.8, 2.0]]; b.mat(M.BARK, [1.15, 1.02, .84]); for (const [u, l] of F) b.pole(V3(u, l, -1.2), [top1[0] + (r3(u) - .5) * .2, top1[1] + .25, top1[2] + (r3(l) - .5) * .2], .12, .085, s, 3); b.pole(V3(310.9, -2.95, 1.0), V3(314.7, -2.95, 1.0), .06, .06, s, 3); b.mat(M.STRAW, [.95, .82, .6]); b.pole([top1[0], top1[1] - .16, top1[2]], [top1[0], top1[1] + .14, top1[2]], .20, .20, s, 0); b.pole(top1, V3(312.8, -1.2, 3.1), .022, .022, 5, 0); for (const l of [1.6, 2.6]) b.pole(top1, V3(309.2, l, 1.5), .016, .016, 4, 0);
  at(b, 312.8, -1.2, 2.2, b => { b.mat(M.ASHLAR, OLD, 1.0).aux(1); b.lathe(0, 0, 0, [[.30, 0], [.36, .06], [.36, .74], [.28, .84], [0, .84]], lod ? 8 : 14); b.mat(M.STRAW, [.95, .82, .6]); for (const y of [.2, .55]) b.lathe(0, y, 0, [[.375, 0], [.39, .025], [.375, .05]], lod ? 8 : 14); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; b.pole([cos(a) * .36, .5, sin(a) * .36], [0, .95, 0], .015, .015, 4, 0); } }); });
function r3(x) { return P.hash(x * 2.7, x * 5.1); }

// ---- 3h. 第二階段：拱架、鷹架、還沒鋪石板的橋面、吊石頭的架子 ----
ARC.forEach(q => add(q.u, 0, 'lu2', (b, lod) => { const n = lod === 2 ? 5 : 9; for (const l of [-3.4, -1.7, 0, 1.7, 3.4]) { let p = null; b.mat(M.WOOD, [1.25, 1.1, .88], .92).seed((l * 20 + 90) | 0); for (let k = 0; k <= n; k++) { const a = k / n * PI, c = V3(q.u - (q.a - .11) * cos(a), l, q.y + (q.r - .11) * sin(a)); if (p) b.beam(p, c, .14, .20, { ch: .012, noCap: 1 }); p = c; } b.beam(V3(q.u - q.a + .05, l, q.y), V3(q.u + q.a - .05, l, q.y), .14, .16, { ch: .012 }); if (lod < 2) { for (const e of [-.5, 0, .5]) b.beam(V3(q.u + e * q.a, l, q.y), V3(q.u + e * q.a, l, q.y + q.r * Math.sqrt(1 - e * e) - .2), .11, .11); for (const e of [-1, 1]) b.beam(V3(q.u, l, q.y + .1), V3(q.u + e * q.a * .72, l, q.y + q.r * .62), .09, .09); } } if (lod < 2) for (let k = 1; k < (lod ? 8 : 16); k++) { const a = k / (lod ? 8 : 16) * PI, u = q.u - (q.a - .02) * cos(a), y = q.y + (q.r - .02) * sin(a); b.mat(M.PLANK, [1.2, 1.06, .85]); b.beam(V3(u, -3.95, y), V3(u, 3.95, y), .20, .04, { up: [0, 1, 0] }); } }));
add(309, 0, 'lu2', (b, lod) => {
  const n = [44, 22, 10][lod], m = lod < 2 ? 6 : 2, r = P.rng(.83), Y = (u, l) => max(deckY(u) - .27, gnd(u, l) + .01) + (P.hash(u * 3, l * 3) - .5) * .05; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u0 = lerp(UA, UB, i / n), u1 = lerp(UA, UB, (i + 1) / n), l0 = lerp(-HO, HO, j / m), l1 = lerp(-HO, HO, (j + 1) / m); b.mat(M.COBBLE, [.98, .90, .74], .92); b.face(V3(u0, l0, Y(u0, l0)), V3(u1, l0, Y(u1, l0)), V3(u1, l1, Y(u1, l1)), V3(u0, l1, Y(u0, l1)), u0 - 309, l0); } if (lod === 2) return;
  // 剛鋪好的一小段與還堆著的石板
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { if (i === 5 && j > 2) continue; const u = 328.4 - i * .86, l = -3.0 + j * 1.2; at(b, u, l, deckY(u) - .16, b => { b.mat(M.STONE, WORN, .9 + r() * .16); b.box(0, 0, 0, .82, .15, 1.16, { ch: .015 }); }); }
  for (const [u, l, k] of [[320.2, 2.7, 4], [321.4, 2.6, 3], [298.4, -2.7, 4]]) for (let i = 0; i < k; i++) at(b, u, l, deckY(u) - .26 + i * .16, b => { b.mat(M.STONE, WORN, .9 + r() * .16); b.push(0, 0, 0, (r() - .5) * .14); b.box(0, 0, 0, .9, .15, 1.2, { ch: .015, skip: 0 }); b.pop(); });
});
for (const sd of [-1, 1]) add(309, sd * 5.0, 'lu2', (b, lod) => { const r = P.rng(.3 + sd * .1), l0 = sd * 4.45, l1 = sd * 5.35; for (let u = 297.2; u < 321.5; u += 2.6) { b.mat(M.BAMBOO, [1.05, 1, .82]); for (const l of [l0, l1]) b.pole(V3(u, l, -1.2), V3(u + (r() - .5) * .12, l, 4.3 + r() * .7), .048, .036, lod ? 4 : 7, 2); if (lod < 2) for (const y of [1.55, 3.1]) b.pole(V3(u, sd * 4.2, y), V3(u, sd * 5.6, y), .04, .036, lod ? 4 : 6, 3); } for (const y of [1.55, 3.1]) { b.mat(M.BAMBOO, [1.1, 1.02, .82]); for (const l of [l0, l1]) b.pole(V3(296.6, l, y - .06), V3(321.4, l, y - .02), .042, .036, lod ? 4 : 7, 3); if (y < 2 || sd > 0) for (const l of [.25, .55]) for (let u = 297.2; u < 320; u += 2.6) { b.mat(M.PLANK, [1.22, 1.08, .86], .85 + r() * .3).seed((r() * 255) | 0); b.beam(V3(u - .1, lerp(l0, l1, l), y + .06), V3(u + 2.7, lerp(l0, l1, l), y + .06), .27, .04, { up: [0, 1, 0], ch: .006 }); } } if (lod < 2) { b.mat(M.BAMBOO, [1.05, 1, .82]); for (const u of [299, 309.5, 317]) b.pole(V3(u, l1 + sd * .05, -.3), V3(u + 2.4, l1 + sd * .05, 4.2), .036, .032, lod ? 4 : 6, 3); } });

// ---- 3i. 工地：料堆、木馬、棚子（第一、二階段）；魯大娘的工具 ----
const YARD = { u: 339.0, l: 9.0 };
add(YARD.u, YARD.l + 3.4, 'luP', (b, lod) => at(b, YARD.u, YARD.l + 3.4, gnd(YARD.u, YARD.l + 3.4), b => { const f = lod < 2, r = P.rng(.44); b.mat(M.BAMBOO); for (const x of [-2.1, 0, 2.1]) for (const z of [-1.3, 1.3]) b.pole([x, -.3, z], [x, 2.35 + (z < 0 ? .5 : 0), z], .055, .045, f ? 7 : 4, 2); b.mat(M.MATTING, [.95, .92, .8]); const F = (s, t) => [lerp(-2.5, 2.5, s), 2.95 - .75 * t - .06 * sin(s * TAU * 1.0) * sin(t * PI), lerp(-1.7, 1.75, t)]; b.sheet(F, f ? 10 : 2, f ? 5 : 1, 5, 3.5, 0); if (f) { P.table(b, lod, -1.0, 0, -.5, 1.7, .8, .76, TC.mid); b.mat(M.IRON); b.box(-1.3, .77, -.5, .32, .03, .06, { skip: 0 }); b.mat(M.WOOD, TC.pale); b.box(-.8, .77, -.42, .5, .06, .07, { skip: 0 }); b.mat(M.PAPER, [1.05, 1.02, .92]); b.box(-1.2, .772, -.72, .5, .008, .32, { skip: 0 }); P.jar(b, lod, 1.5, 0, -.7, .24, .48, P.CER.brown, 0); P.basket(b, lod, 1.0, 0, .3, .26, .26, { n: 8, r: .06, m: M.CERAMIC, c: [.86, .80, .66] }, r); } }, PI));
const pile = (u, l, grp, n) => add(u, l, grp, (b, lod) => at(b, u, l, gnd(u, l), b => { const r = P.rng(u % 1 * .9 + .05); if (lod === 2) { b.mat(M.ASHLAR, BLU).aux(1); b.box(0, 0, 0, 2.2, .3 * n, 1.2); return; } for (let j = 0; j < n; j++) for (let i = 0; i < 2 - (j === n - 1 ? 1 : 0) + 1; i++) for (const z of [-.33, .33]) { if (j === n - 1 && r() < .4) continue; b.push(-.78 + i * .8 + (r() - .5) * .06, j * .31, z + (r() - .5) * .05, (r() - .5) * .08); b.mat(M.STONE, BLU, .88 + r() * .24).seed((r() * 255) | 0); b.box(0, 0, 0, .76, .30, .60, { ch: .03, skip: 0 }); b.pop(); } }));
const logs = (u, l, grp, n) => add(u, l, grp, (b, lod) => at(b, u, l, gnd(u, l), b => { const r = P.rng(u % 1 * .8 + .11); b.mat(M.BARK, [1.1, .98, .82]); for (let j = 0; j < 3; j++) for (let i = 0; i < n - j; i++) { b.seed((r() * 255) | 0); const z = (i - (n - 1 - j) / 2) * .30, x = (r() - .5) * .3; b.mat(M.BARK, [1.1, .98, .82], .85 + r() * .3); b.pole([-2.0 + x, .14 + j * .25, z], [2.0 + x, .14 + j * .25, z], .15, .13, lod ? 6 : 11, 0); b.mat(M.WOOD, [1.5, 1.3, 1.0]); for (const e of [-1, 1]) b.pole([e * (e < 0 ? 2.0 - x : 2.0 + x) - e * .005, .14 + j * .25, z], [e * (e < 0 ? 2.0 - x : 2.0 + x) + e * .01, .14 + j * .25, z], e < 0 ? .148 : .128, .12, lod ? 6 : 11, 3); } for (const e of [-1, 1]) { b.mat(M.WOOD, TC.mid); b.box(e * 1.3, 0, n * .17 + .05, .12, .34, .10, { ch: .01 }); b.box(e * 1.3, 0, -n * .17 - .05, .12, .34, .10, { ch: .01 }); } }, .1));
pile(335.8, 13.2, 'luP', 3); pile(332.6, 13.8, 'luP', 2); logs(343.6, 7.4, 'luP', 5); pile(340.4, 5.6, 'lu0', 1);
const BENCH = [[336.6, 7.4], [334.2, 9.9], [340.8, 6.6]];      // 石匠面前的石頭
for (const [u, l] of BENCH) add(u, l, 'luP', (b, lod) => at(b, u, l, gnd(u, l), b => { b.mat(M.STONE, WORN, .98); b.box(0, 0, 0, .95, .58, .62, { ch: .035 }); if (!lod) { const r = P.rng(u % 1); b.mat(M.STONE, WORN, 1.1); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = .5 + r() * .7; b.box(cos(a) * d, 0, sin(a) * d, .04 + r() * .06, .03, .05, { skip: 4 }); } } }));

// ═══════════════ 4. 碰撞：欄杆、碑、樁、料堆（按階段開關）═══════════════
function bodies() {
  const SO = XX.solid; if (!SO || !SO.shape || !SO.addBody) return; const C = V3(309, 0, 0);
  const mk = (on, label, fn) => { const b = new K.Bld(1 << 10); b.reset(); b.lod = 3; fn(b); const D = new Float32Array(b.ni * 6); for (let i = 0; i < b.ni; i++) { const v = b.ix[i] * 7; D[i * 6] = b.f[v] - C[0]; D[i * 6 + 1] = b.f[v + 1] - C[1]; D[i * 6 + 2] = b.f[v + 2] - C[2]; D[i * 6 + 4] = 1; } const y = SO.addBody(SO.shape(D, 6, null, label, true), q => { if (!ready || !on()) return false; q.x = C[0]; q.y = C[1]; q.z = C[2]; q.yaw = 0; }); if (y) y.r += 45; return y; };      // 尋路在遠處就要看得見它們
  const bx = (b, u, l, w, h, d, y, t) => at(b, u, l, (y == null ? gnd(u, l) : y) - .4, b => b.box(0, 0, 0, w, h + .4, d, {}), t);
  mk(g.lu3, 'lu:rail', b => { for (const sd of [-1, 1]) { for (let i = 0; i < NB; i++) { const m = (bu(i) + bu(i + 1)) / 2; at(b, m, sd * RL, deckY(m) - .5, b => b.box(0, 0, 0, BAY + .1, 1.72, .24, { skip: 0 })); } for (const [u, s] of [[bu(0) - .55, -1], [bu(NB) + .55, 1]]) bx(b, u, sd * RL, 1.05, .9, .24); } bx(b, STELE.u, STELE.l, 2.7, 1.0, 2.1); bx(b, STELE.u, STELE.l, 1.1, 3.0, .4); bx(b, NAMEROCK.u, NAMEROCK.l, 1.3, 1.5, .7); });
  mk(g.luW, 'lu:pier', b => { for (const p of PIER) for (const sd of [-1, 1]) at(b, p, sd * (HO + .45), -1.4, b => b.box(0, 0, 0, 1.1, 3.1, .95, {})); });
  mk(g.lu1, 'lu:piles', b => { for (const p of PROW) at(b, p, 0, -1.4, b => b.box(0, 0, 0, 1.6, 2.6, 8.6, {})); at(b, 309, 3.9, .2, b => b.box(0, 0, 0, 22, .85, 1.7, { skip: 0 })); });
  mk(g.lu2, 'lu:slabs', b => { for (const [u, l, k] of [[320.8, 2.7, .7], [298.4, -2.7, .7]]) bx(b, u, l, u > 310 ? 2.2 : 1.0, k, 1.25, deckY(u) - .26); });
  mk(g.luP, 'lu:yard', b => { bx(b, 335.8, 13.2, 2.5, .95, 1.3); bx(b, 332.6, 13.8, 2.5, .65, 1.3); bx(b, 343.6, 7.4, 4.2, .75, 1.6, null, .1); for (const [u, l] of BENCH) bx(b, u, l, .95, .58, .62); at(b, YARD.u, YARD.l + 3.4, gnd(YARD.u, YARD.l + 3.4) - .3, b => { b.box(1.0, 0, .5, 1.7, 1.06, .8, {}); for (const x of [-2.1, 2.1]) for (const z of [-1.3, 1.3]) b.box(x, 0, z, .12, 2.6, .12, {}); }); });
  for (const [on, k] of [[g.luG, 0], [g.luC, 1]]) mk(on, 'lu:guard' + k, b => { const seg = (a, c) => { const n = Math.ceil(hyp(a[0] - c[0], a[1] - c[1]) / .8); for (let i = 0; i <= n; i++) { const u = lerp(a[0], c[0], i / n), l = lerp(a[1], c[1], i / n), y = max(gnd(u, l), -.3); at(b, u, l, y - .4, b => b.box(0, 0, 0, .85, 1.5, .16, {}), a[0] === c[0] ? PI / 2 : 0); } }; if (k) for (const [u, lo] of SHUT) seg([u, lo], [u, 3.3]); else for (const L of [GUARD, GUARDW]) for (let i = 1; i < L.length; i++) seg(L[i - 1], L[i]); });
  mk(() => SH, 'lu:ribbon', b => bx(b, RIB.u, 0, .16, 1.1, 7.5));
  mk(g.lu0, 'lu:wreck', b => { bx(b, 294.6, -1.5, 2.0, .9, 1.4, null, .5); bx(b, 340.4, 5.6, 2.4, .32, 1.3); });
}

// ═══════════════ 5. 石匠：蹲在石頭前、站在樁上，一錘一錘 ═══════════════
const LIFE = XX.qzLife, FIG = LIFE && LIFE.fig, MO = LIFE && LIFE.motion, MAS = [];
if (LIFE && LIFE.person && FIG && FIG.CARRY && MO && MO.reserveClip) {
  const { SL, BN, RIGS, rod, boxM, ARCH, CARRY } = FIG, { rigid, eul, add: vadd, sub, app } = MO, up = q => sst(0, .46, q) * (1 - sst(.54, .64, q));
  MO.CLIPS.luHammer = { R: RIGS.M, n: 36, dur: 1.1, lean: .30, head: [.20, 0, 0], feet: [[.10, .06], [-.10, -.08]], prop(p, q, s) { const k = up(q), o = [-.17 * s, 1.0 * s, .30 * s], RR = eul(.42 - 1.75 * k, 0, 0); rigid(p, 'prop', RR, sub(vadd(o, [0, -.12 + .34 * k, .04 - .10 * k]), app(RR, o))); return {}; }, arms: (k, q, s, R, p) => k < 0 ? { grip: [p.at(BN.prop, [-.17 * s, 1.0 * s, .30 * s]), [0, 0, 1], [0, 1, 0]], pole: [-.8, -.5, -.3] } : { hand: [.06 * s, .80 * s, .46 * s], pole: [.8, -.4, -.3], up: [-.3, .2, .9], fwd: [-.6, -.4, .4] } }; MO.reserveClip('luHammer');
  CARRY.luMallet = (B, R, Q) => { const s = R.top / 1.7, b = BN.prop, g0 = [-.17 * s, 1.0 * s, .30 * s]; rod(B, [g0[0], g0[1], g0[2] - .10], [g0[0], g0[1], g0[2] + .36], .014, b, SL.WOOD, [7, 5, 4, 3][Q], { c: [.9, .74, .52] }); boxM(B, [g0[0], g0[1], g0[2] + .36], [.055, .10, .055], b, SL.WOOD, { c: [.62, .50, .38] }); };
  const add1 = (k, o) => { ARCH[k] = Object.assign({ up: 1, R: RIGS.M, carry: ['luMallet'], grip: 'R', walk: 'walk', stand: ['luHammer'], tint: 'work' }, o); };
  add1('luMason', { wear: ['work', { seed: 2.2, bare: 1 }], head: ['jin', 'm2', 'mus'] }); add1('luMason2', { wear: ['work', { seed: 1.3, roll: 1, legs: 'bare' }], head: ['band', 'm4'] });
  // [造型, u, l, 高（缺省＝地面）, 朝向的 u, l, 哪些階段, 站姿]
  const CREW = [['luMason', 336.6, 6.65, null, 336.6, 7.4, 3], ['luMason2', 334.2, 10.65, null, 334.2, 9.9, 3], ['luMason', 340.8, 7.35, null, 340.8, 6.6, 3], ['luMason2', 304.0, 3.9, 1.05, 305.0, 2.6, 1], ['luMason', 311.6, 3.9, 1.05, 312.6, 2.6, 1], ['luMason2', 318.0, 3.9, 1.05, 318.8, 2.6, 1], ['luMason', 325.0, -1.6, 'd', 324.0, -1.6, 2], ['luMason2', 324.8, 1.4, 'd', 323.8, 1.4, 2], ['luMason2', 306.0, 4.95, 1.64, 306.0, 4.0, 2], ['luMason', 313.5, 4.95, 3.19, 313.5, 4.0, 2], ['labour', 330.6, 5.0, null, 331.5, 2.0, 3, 'akimbo'], ['hodman', 300.6, 2.2, 'd', 296, 0, 2], ['porterW', 338.4, 4.2, null, 330, 2, 3]];
  const live = (a, now, dt) => { a.fk = ready && a.q[6] & (ST === 1 ? 1 : ST === 2 ? 2 : 0) ? 1 : 0; void dt; };
  XX.onReady(() => { if (!LIFE.agents.length && LIFE.err) return; for (const q of CREW) { const h = q[3] === 'd' ? deckY(q[1]) - .24 : q[3] == null ? gnd(q[1], q[2]) : q[3], p = V3(q[1], q[2], h), t = V3(q[4], q[5], h), a = LIFE.person(q[0], { fn: live, q, X: p[0], Y: p[1], Z: p[2], W: Math.atan2(t[0] - p[0], t[2] - p[2]), fk: 0 }, q[7] ? { stand: q[7] } : {}); MAS.push(a); } }, 'lu:crew');
}

// ═══════════════ 6. 橋名與碑文：寫進招牌字圖最後四格（畫布 fillText，名字裡有什麼字元都只是字）═══════════════
const F0 = '"Kaiti TC","STKaiti","KaiTi","Noto Serif TC","Noto Serif CJK TC","Songti TC",serif', clean = (s, n) => [...String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, '').trim()].slice(0, n).join('');
const me = () => { let n = ''; try { n = clean((XX.profile && XX.profile.name) || (XX.player && XX.player.name) || '', 8); } catch (e) { n = ''; } return n || '過路人'; };
let inked = '';
function setText() {
  if (!K.txt || !K.on) return false; const f = G.state && G.state.fl || {}, done = !!(G.state && G.state.done && G.state.done.lu1), name = clean(f.luName || (done ? '同渡橋' : ''), 4), who = me(), key = name + '|' + who; if (key === inked) return true; const Z = 192, cv = document.createElement('canvas'); cv.width = Z * 4; cv.height = Z; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, Z); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const col = (s, x, y0, y1, z, sp) => { const L = [...s], h = Math.min(z * (sp || 1.16), (y1 - y0) / L.length); c.font = '900 ' + Math.min(z, h * .96) + 'px ' + F0; L.forEach((ch, i) => c.fillText(ch, x, y0 + h * (i + .5))); };
  // 上半：題名；下半：名字。兩格疊起來是一整面碑（192 × 384）
  const T = ['修橋人', '魯大娘', '田老漢', '孟獵戶', who], X = [162, 124, 92, 60, 28]; for (const part of [0, 1]) { c.save(); c.beginPath(); c.rect(part * Z, 0, Z, Z); c.clip(); c.translate(part * Z, -part * Z); T.forEach((s, i) => col(s, X[i], i ? 70 : 14, i ? 318 : 206, i ? 31 : 40, i ? 1.34 : 1.25)); col('與每一位過路的人', 162, 216, 378, 20); col('同立', 28, 326, 378, 23); c.restore(); }
  { const L = [...name], w = 176 / L.length; c.font = '900 ' + Math.min(62, w * .94) + 'px ' + F0; L.forEach((ch, i) => c.fillText(ch, Z * 2 + 8 + w * (L.length - 1 - i + .5), Z / 2)); } col(name, Z * 3.5, 6, 186, 62);
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, K.txt); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, Z * 4, 0, gl.RED, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0); inked = key; return true;
}

// ═══════════════ 7. 換階段：路線、導航、地圖、燈 ═══════════════
const PTS0 = ROAD.pts.map(p => p.slice()), relen = () => { const p = ROAD.pts, c = ROAD.cum; let s = 0; for (let i = 0; i < p.length; i++) { if (i) s += hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); c[i] = s; } ROAD.len = s; };
const AG = () => LIFE && LIFE.agents || [], idx = u => { let b = 0, d = 1e9; PTS0.forEach((q, i) => { const e = abs(q[0] - u); if (e < d) { d = e; b = i; } }); return ROAD.cum[b]; };
const END = () => [ROAD.len - 3, ROAD.len + 3];      // 西端到鎮西關就回頭（同 99-qz-0c-crowd.js 的 wetOf）
const CARTR = Object.create(ROAD); CARTR.wet = [];      // 牛車走的官道：同一條折線，橋開以前到水塘就掉頭（板子窄，載了貨過不去）
let WOODR = null, CARTS = null;                         // 開橋時還在板子上的人，沿原來的線走完
function route() {
  const w = wood(); ROAD.pts.forEach((p, i) => { const q = PTS0[i]; if (q[0] < 270 || q[0] > 346) return; const l = w ? offAt(q[0]) : 0, a = ax(q[0]); p[0] = q[0] - a[1] * l; p[1] = q[1] + a[0] * l; }); relen(); ROAD.wet = [END()]; { const a = idx(350), c = idx(276); const s0 = min(a, c), s1 = max(a, c); CARTR.wet = w ? [[s0, s1], END()] : [END()]; if (w) for (const o of CARTS || []) if (!o.lead) { const s = ((o.s % ROAD.len) + ROAD.len) % ROAD.len; if (s > s0 - 1 && s < s1 + 1) o.s = s - s0 < s1 - s ? s0 - 2 - o.seed * 20 : s1 + 2 + o.seed * 20; } }
  // 木板道只有三公尺寬：走到那裡，並排的人靠攏
  if (w) { const s0 = idx(326), s1 = idx(289), a = min(s0, s1), c = max(s0, s1); ROAD.nar = x => { x = ((x % ROAD.len) + ROAD.len) % ROAD.len; return 1 - .62 * sst(a - 9, a, x) * sst(c + 9, c, x); }; } else ROAD.nar = null;
}
function carts() { if (!CARTS) { CARTS = AG().filter(a => a.P === ROAD && (a.key === 'oxcart' || a.lead && a.lead.key === 'oxcart')); for (const a of CARTS) { a.P = CARTR; a.lat0 = a.lat * a.dir; } } return CARTS; }
// 開橋：不在水塘這一段的人直接換到原線；還在板子上的人留在舊線，走出去才換
function open() { const W0 = WOODR = Object.create(ROAD); W0.pts = ROAD.pts.map(p => p.slice()); W0.cum = ROAD.cum.slice(); W0.len = ROAD.len; W0.nar = ROAD.nar; W0.wet = [END()]; for (const a of AG()) if (a.P === ROAD) a.P = W0; LG = true; SH = false; }
function ease() {
  let n = 0; if (WOODR) { const c = WOODR.cum, m = ROAD.cum; for (const a of AG()) { if (a.P !== WOODR) continue; const s = ((a.s % WOODR.len) + WOODR.len) % WOODR.len; let k = 0; while (k < c.length - 2 && c[k + 1] <= s) k++; const u = WOODR.pts[k][0]; if (u > 268 && u < 348) { n++; continue; } a.s = m[k] + (s - c[k]) / (c[k + 1] - c[k] || 1) * (m[k + 1] - m[k]); a.P = ROAD; } if (!n) WOODR = null; }
  if (LG && !WOODR) { const p = S.player, q = W(309, 0); if (hyp(p.x - q[0], p.z - q[1]) > 75) { LG = false; regraph(); } }
}
const regraph = () => { try { XX.nav && XX.nav.clear && XX.nav.clear(); XX.nav && XX.nav.regraph && XX.nav.regraph(); } catch (e) { /* 尋路還沒起來 */ } };
function apply(n, quiet) {
  const old = ST, sh = shutNow(n), op = SH && !sh && n >= 3; if (!op && WOODR) { for (const a of AG()) if (a.P === WOODR) a.P = ROAD; WOODR = null; } LG = false; ST = n; if (op) open(); else SH = sh; route(); for (const o of LAMPS) o.k = n >= 3 ? o.k1 : 0; setText();
  regraph();
  if (!quiet || old !== n || op) try { if (XX.hud && XX.hud.rebuildMap) XX.hud.rebuildMap(); } catch (e) { /* 地圖還沒畫過 */ }
  const p = S.player; if (p && QG.inPlain(p.x, p.z) && p.y < OY + 60) { const h = hAt(p.x, p.z); if (over(p.x, p.z) && p.y < h && p.y > h - 6) { p.y = h; p.vy = 0; } }
  for (const o of MAS) o.lt = 0; if (old !== n) { if (XX.EVENTS && XX.EVENTS.indexOf('luStage') < 0) XX.EVENTS.push('luStage'); XX.emit('luStage', n, old); };
}
const want = () => { const z = G.state; return z && z.fl ? clamp((z.done && z.done.lu1 ? 3 : z.fl.luSt) | 0, 0, 3) : 0; };
// 〈修橋鋪路〉走到「開橋」那一步、紅布還沒解開
const shutNow = n => { const z = G.state, a = z && z.on && z.on.lu1; return n >= 3 && !!a && a.s === 7 && !(z.fl && z.fl.luOp) && !(z.done && z.done.lu1); };
let chk = 0; const settled = () => QG.prepared && K.on && (!LIFE || LIFE.err || LIFE.agents.length > 40);
function sync() { if (!settled()) return false; const n = want(); if (!ready) { ready = true; carts(); bodies(); apply(n, n === 0); return true; } if (n !== ST || SH !== shutNow(n)) apply(n); else if (n >= 3) setText(); return true; }
XX.reg('tick', dt => { if ((chk -= dt) > 0) return; chk = .5; sync(); ease(); }, 'luBridge');
XX.reg('tick', dt => { if (CARTS) for (const a of CARTS) a.lat += (a.lat0 * a.dir - a.lat) * min(1, dt * .8); }, 'lu:carts');      // 掉頭以後換到另一邊走
// 自動尋路不走進水塘：板道、石橋都在旁邊
if (XX.nav) XX.nav.shun = (x, z) => { const u = OX - x, v = z - OZ; return ready && u > 284 && u < 332 && v > 2 && v < 44; };

// 輿圖：板道是細細一道木橋，完工後是一座石拱橋
{ const I = XX.mapInk; if (I && I.facts) { const f0 = I.facts; I.facts = function (id, E) { const a = f0.apply(this, arguments); if (a && a.build && (id === 'plain' || id === 'region')) { const c = !wood() ? [W(UA + 6, 0), W(UB - 8, 0), 7.6, 2.6] : [W(296.5, offAt(296.5)), W(316, offAt(316)), 3.4, .5]; a.build.push({ k: 'bridge', a: c[0], b: c[1], w: c[2], arch: c[3] }); const L = []; for (let u = 338; u >= 278; u -= 4) L.push(W(u, wood() ? offAt(u) : 0)); a.roads.push({ p: L, w: wood() ? 3.6 : 7, m: 0, br: 1 }); } return a; }; } }

XX.luBridge = { stage: () => ST, shut: () => SH, linger: () => LG, carts, RIB, set(n) { G.state.fl.luSt = n; if (!settled()) return; if (!ready) sync(); else apply(clamp(n | 0, 0, 3)); }, names: () => me(), setText, at: (u, l, y) => { const w = W(u, l || 0); return { x: w[0], z: w[1], y: y == null ? hAt(w[0], w[1]) : OY + y }; }, local: (x, z) => { const u = OX - x, v = z - OZ, a = ax(u), l = (v - vr(u)) * a[0]; return [u + a[1] * l, l]; }, deck: deckY, off: offAt, ground: gnd, yawAt, masons: MAS, lamps: LAMPS, sync, ready: () => ready, at3: V3, UA, UB, STELE };
