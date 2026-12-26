// 長袍工具：接在 tailor_kit 之後，做「飄逸」的那幾樣。
//   band()　貼著衣面走的布帶（交領、衣緣）：路徑與寬度都沿布面量，繡紋不會被拉歪，邊緣平滑。
//   wide()　廣袖：手臂下垂掛的一整圈布，由四條骨鏈帶動；外袖、襯裡、外罩薄紗共用同一張曲面與權重。
//   tail()　飄帶、腰帶垂頭；bow() 結；edge() 任意折線滾邊；art() 以公釐作畫的繡片。
//   coat()　大衣下擺的曲面（橢圓截面逐高度給定）；hemBand() 包住布邊的扁金條；yupei() 鏤雕玉佩與流蘇。
import { stroke } from './broider.js';

export function makeRobe(ctx, T, { id }) {
  const { GX, rig, kit, anat, canvasTex, chainW, mixW, PAL, form } = ctx, { lerp, clamp, smooth } = kit, { W, q, S, J, yN, yW, zN, nx, TAU, PI, cloth, gold, cone } = T, V = T.V;
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], on = (p, it = 5) => anat.project(p, 0, cloth, it), add = (p, n, k) => p.map((v, i) => v + n[i] * k);

  const jade = ctx.toon({ name: 'jade', kind: 'jade', color: PAL.jade });

  /* ───────── 布帶 ───────── */
  /** 繞頸的一段：side 1＝角色左。up 後領高、gap 離頸、drop 由後往前降多少 */
  const neckArc = (side, { up = 0.026, gap = 0, drop = 0.020 } = {}) => [[186, 0], [165, 0], [140, 0.02], [115, 0.14], [92, 0.36], [70, 0.66], [52, 1]].map(([a, f]) => { const r = nx + 0.015 + gap, b = a * PI / 180; return [Math.sin(b) * r * side, yN + up - drop * f, zN + Math.cos(b) * r]; });
  /** 路徑（折線，概略位置即可）→ 貼在衣面上的一條帶子。w 寬；lead 內緣沿寬度方向外移；off 離布面 */
  function band(ctrl, { side = 1, w = 0.03, lead = 0, off = 0.004, mat, nv = 48, rep = 0.30, trim = [1, 1], r = [0.0013, 0.0010], color = null, taper = null }) {
    const c = kit.curve(ctrl), us = [0, 0.10, 0.5, 0.90, 1], uo = [0.25, 1, 1.12, 1, 0.25], L = c.len(), rows = [];
    for (let j = 0; j <= nv; j++) { const v = j / nv, h = on(c(v).toArray(), 8); rows.push(h); }
    const B = rows.map((h, j) => { const a = rows[Math.max(0, j - 1)].p, b = rows[Math.min(nv, j + 1)].p, t = norm(b.map((v, k) => v - a[k])), s = norm(cross(h.n, t)).map((v) => v * side), k = taper ? taper(j / nv) : 1; return us.map((u) => on(add(h.p, s, lead + u * w * k), 4)); });
    const P = (i, j, o = 0) => add(B[j][i].p, B[j][i].n, off * (off < 0 ? 1 : uo[i] * 0.2 + 0.8) + o), at = (u, v) => [Math.round(u * 4), Math.round(v * nv)], g = kit.grid((u, v) => P(...at(u, v)), 4, nv, { flip: side > 0 }), U = g.attributes.uv; for (let i = 0; i < U.count; i++) { U.setXY(i, lerp(0.02, 0.98, us[Math.round(U.getX(i) * 4)]), U.getY(i) * L / rep); }
    const base = (i) => { const j = Math.floor(i / 5); return B[Math.min(nv, j)][i % 5].p; }; rig.add(g, mat, { name: `${id}_band`, skin: (p, i) => W(base(i)), lod: 0.55, ...(color && { color: (p) => color(p) }) });
    trim.forEach((on1, e) => { if (!on1) return; const i = e ? 4 : 0, m = Math.round(nv * 0.8), Q = Array.from({ length: m + 1 }, (_, k) => { const j = Math.round(k / m * nv); return { p: P(i, j, 0.0006), n: B[j][i].n, b: B[j][i].p }; }); rig.add(kit.tube(kit.curve(Q.map((o) => o.p)), r, { segs: m, radial: 5, up: (t) => Q[Math.round(t * m)].n }), gold, { name: `${id}_trim`, skin: (p, k, uv) => W(Q[Math.round(clamp(uv[1]) * m)].b), outlineScale: 0.5 }); });
  }

  /* ───────── 廣袖 ───────── */
  const armC = T.armC, both = T.both;
  /** x0 起、x1 袖口；drop 袖口垂深；mat 外袖、lining 襯裡、veil 外罩薄紗（多長出 ext 公尺） */
  function wide({ x0, x1, drop, mat, lining = null, veil = null, ext = 0.030, segs = 4, chains = 4, back = 0.08, body = 0.034, e: e1 = 0.019, nu = 36, nv = 16, r = [0.0034, 0.0022], under = 0.02, opt = {}, veilFrom = 0, veilRect = null, corner = 0.11, inner = null, innerExt = 0.020, sq = 0, linFrom = 0.45 }) { // inner：比外袖長出一截的裡層袖緣；sq：直筒垂袖，肘側也垂到 drop × sq，袖口側最低、不收圓角
    const E = J.L_forearm[0], top = (s) => lerp(x0, x1, s), bot = (s) => { const e = e1, [cy, , ry] = armC(top(clamp(s))); if (sq) return cy - drop * lerp(sq, 1, Math.pow(clamp(s), 1.25)) + 0.045 * (1 - Math.sqrt(1 - Math.pow(1 - clamp(s / 0.22), 2))); return cy - lerp(ry + e + under, drop, Math.pow(smooth(-0.10, 0.92, s), 0.9)); };
    const axis = (s, t) => armC(top(clamp(s)))[1] + (0.022 * s - back * (1 - s) * (1 - 0.25 * s)) * Math.pow(clamp(t), 1.15); // 深度：越靠手肘的布越往後垂，手臂放下時袖子才有寬度
    /** u 0 頂 → 前片 → .5 底 → 後片 → 1；s 0 肩側 1 袖口 */
    const at = (u, s, o = 0, long = 0) => {
      const e = lerp(e1 * 0.5, e1, smooth(0, 0.28, s)), sd = u < 0.5 ? 1 : -1, h = u < 0.5 ? u * 2 : 2 - u * 2, X = top(s) + long * s, [cy, cz, ry, rz] = armC(Math.min(X, J.L_hand[0])), h0 = 0.24, yb = bot(s) - long * smooth(0.2, 1, s) * 0.9 - o; let y, d, t;
      if (h < h0) { const a = (1 - h / h0) * PI / 2; y = cy + Math.sin(a) * (ry + e + o); d = Math.cos(a) * (rz + e * 0.8); t = 0; }
      else { const k = (h - h0) / (1 - h0); t = 1 - Math.pow(1 - k, 1.25); y = lerp(cy, yb, t); const low = lerp(body * 0.7, body, s); d = lerp(rz + e * 0.8, low, smooth(0, 0.55, t)); d += (0.0075 * Math.sin(X * 92 + t * 2.2 + sd) + 0.0045 * Math.sin(X * 171 - t * 3 + sd * 2)) * smooth(0.08, 0.5, t) * smooth(0, 0.3, s); d *= Math.sqrt(Math.max(0, 1 - Math.pow(clamp((t - 0.80) / 0.20), 2))); if (sq) d *= lerp(1, Math.sqrt(1 - Math.pow(1 - clamp(s / 0.20), 2)), smooth(0.02, 0.22, t)); }
      const dep = clamp((cy - y) / (cy - yb)), up = y - yb, rc = corner * smooth(0.45, 1, s), cut = !sq && up < rc && rc > 0.001 ? rc - Math.sqrt(Math.max(0, rc * rc - (rc - up) ** 2)) : 0;
      return [X - cut * 0.8 + 0.020 * s * t, y, axis(s, dep) + (d + (d > 0.003 ? o : 0)) * sd];
    };
    const SK = Array.from({ length: chains }, (_, k) => lerp(0.20, 1, k / (chains - 1))), Y0 = (s) => armC(top(s))[0], CH = {};
    for (const [n, m] of [['L_', 1], ['R_', -1]]) CH[n] = SK.map((s, k) => rig.chain(`${n}${id}_sleeve${k}`, n + (top(s) < E - 0.01 ? 'upperArm' : 'forearm'), Array.from({ length: segs + 1 }, (_, j) => { const t = j / segs; return [top(s) * m, lerp(Y0(s), bot(s), t), axis(s, t)]; }), { like: `${n}sleeve${k}`, lattice: `${n}${id}_sleeve`, order: k, stiffness: 0.10, damping: 0.16, gravity: 1, radius: 0.016, wind: 0.9, ignore: [n + 'upperArm', n + 'forearm'], ...opt }));
    const skin = (p) => { const s = clamp((p[0] - x0) / (x1 - x0)), k = clamp((s - 0.20) / 0.80) * (chains - 1), i = Math.min(chains - 2, Math.floor(k)), t = clamp((Y0(s) - p[1]) / (Y0(s) - bot(s))), a = T.armSkin(p), m = smooth(0.06, 0.34, t) * (sq ? 1 : smooth(-0.02, 0.22, s)); if (m < 1e-3) return a; const C = CH.L_, wc = mixW(chainW(C[i], t), chainW(C[i + 1], t), k - i); return mixW(a, wc, m).sort((x, y) => y[1] - x[1]).slice(0, 4); };
    const put = (f, m, { a = nu, b = nv, flip = false, s0 = 0, rect, ...x } = {}) => both(kit.grid((u, v) => f(u, lerp(s0, 1, v)), a, b, { closedU: true, flip, ...(rect && { uvRect: rect }) }), m, { name: `${id}_wide`, skin, lod: 0.65, ...x });
    put((u, s) => at(u, s), mat, { outline: true, shade: (p, i, uv) => 1 - 0.22 * smooth(0.10, 0, uv[1]) }); if (lining) put((u, s) => at(u, s, -0.0045), lining, { a: Math.round(nu * 0.8), b: 8, s0: linFrom, flip: true, outline: false, shade: (p, i, uv) => lerp(0.70, 1, uv[1]) });
    if (veil) put((u, s) => at(u, s, 0.0080, ext), veil, { s0: veilFrom, rect: veilRect, name: `${id}_veil`, outline: false });
    if (inner) put((u, s) => at(u, s, -0.0078, innerExt), inner, { s0: 0.80, b: 4, name: `${id}_wide_in`, outline: true, shade: 0.95 });
    if (gold) both(kit.tube(kit.curve(Array.from({ length: 34 }, (_, i) => at(i / 34, 1, 0.0002)), true), r, { segs: 60, radial: 5, closed: true, up: [1, 0, 0] }), gold, { name: `${id}_trim`, skin, outlineScale: 0.5 });
    return { at, skin, CH, bot, axis, top, sq };
  }
  /** 袖角流蘇：掛在袖口那條鏈的末端 */
  function sleeveTassel(Z, { len = 0.055, cord }) { const k = Z.CH.L_.length - (Z.sq ? 1 : 2), sx = lerp(0.20, 1, k / (k + 1)), tip = Z.sq ? Z.at(0.5, 0.985, 0) : Array.from({ length: 61 }, (_, i) => Z.at(0.5, 0.5 + i / 120, 0)).reduce((a, b) => (Math.abs(b[0] - Z.top(sx)) < Math.abs(a[0] - Z.top(sx)) ? b : a)), /* 正對一條骨鏈的袖底，袖子怎麼摺都不會離開 */ y0 = tip[1] + 0.004, y1 = y0 - 0.030 - len; for (const [n, m] of [['L_', 1], ['R_', -1]]) { const c = rig.chain(`${n}${id}_sleeveTassel`, Z.CH[n][k].bones.at(-1), [y0, lerp(y0, y1, 0.4), y1].map((y) => [tip[0] * m, y, tip[2]]), { like: `${n}sleeveTassel`, stiffness: 0.05, damping: 0.12, radius: 0.012, ignore: [n + 'upperArm', n + 'forearm'] }), sk = (p) => chainW(c, (y0 - p[1]) / (y0 - y1)), t = kit.tassel([tip[0] * m, y0 - 0.014, tip[2]], len, 0.0062, 8); rig.add(kit.bead([tip[0] * m, y0 - 0.009, tip[2]], 0.0058, 9), jade, { name: `${id}_bead`, skin: sk, outlineScale: 0.6 }); rig.add(t.knot, gold, { name: `${id}_bead`, skin: sk, outlineScale: 0.5 }); rig.add(t.threads, cord, { name: `${id}_tassel`, skin: sk, shade: 0.9 }); } }

  /* ───────── 飄帶 ───────── */
  /** P 折線、sd 寬度方向（或 fn(t)）、w(t) 半寬。like 決定手感與碰撞；end：尾端剪成斜角 */
  function tail(name, parent, P, sd, w, mat, { like = 'L_skirt_ribbon', segs = 24, nu = 4, end = 0.03, bulge = 0.004, opt = {}, sheer = false, trim = null, wave = 0, rect = null } = {}) {
    const c = kit.curve(P), n = opt.n || P.length - 1, ch = rig.chain(`${id}_${name}`, parent, Array.from({ length: n + 1 }, (_, i) => c(i / n)), { like, stiffness: 0.15, damping: 0.18, gravity: 0.7, radius: 0.012, wind: 0.8, ...opt }), sf = typeof sd === 'function' ? sd : () => sd;
    const at = (u, v) => { const x = u * 2 - 1, p = c(v), s = V(...sf(v)).normalize(), t = c.tangent(v), N = s.clone().cross(t).normalize(); return p.addScaledVector(s, x * w(v)).addScaledVector(N, bulge * (1 - x * x) + wave * Math.sin(v * 9 + x * 1.2) * v).addScaledVector(t, end * v * v * v * x); };
    const g = kit.grid(at, nu, segs), U = g.attributes.uv; if (rect) for (let i = 0; i < U.count; i++) U.setXY(i, lerp(rect[0], rect[2], U.getY(i)), lerp(rect[1], rect[3], U.getX(i))); /* 貼圖橫放在圖集裡 */
    rig.add(g, mat, { name: `${id}_${name}`, skin: (p, i, uv) => chainW(ch, rect ? (uv[0] - rect[0]) / (rect[2] - rect[0]) : uv[1]), lod: 0.5, outline: !sheer }); if (trim) rig.add(kit.tube(kit.curve(Array.from({ length: 7 }, (_, i) => at(i / 6, 1))), [0.0018, 0.0014], { segs: 8, radial: 5 }), trim, { name: `${id}_trim`, skin: () => [[ch.bones.at(-1), 1]], outlineScale: 0.5 }); return { ch, at };
  }
  /** 繩結：在 p 處、朝 n，兩個環加一顆結心 */
  function bow(p, n, s, mat, { skin = 'spine', loops = [[1, 0.35, 1], [-1, 0.25, 0.9]] } = {}) { const G = [], K = new GX.SphereGeometry(1, 10, 8); K.scale(s * 0.24, s * 0.22, s * 0.16); G.push(K); for (const [d, up, k] of loops) { const pts = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * TAU, l = (1 - Math.cos(a)) / 2; return [d * l * s * k, up * l * s * k * 0.6 - Math.sin(a) * s * 0.22 * k * Math.sin(PI * l) - l * l * s * 0.12, Math.sin(PI * l) * s * 0.20 + 0.001]; }); G.push(kit.ribbon(kit.curve(pts), (t) => [0, Math.cos(t * PI * 2) * 0.35, 1], (t) => s * 0.15 * (0.55 + 0.45 * Math.sin(PI * t)), { segs: 18, nu: 3, thickness: 0.0016 })); } rig.add(kit.place(kit.merge(G), p, n), mat, { name: `${id}_bow`, skin, outlineScale: 0.8 }); }

  /* ───────── 靴口：前方帶尖的翻邊、鞋面飾 ───────── */
  function bootCuff({ top, h = 0.055, e = 0.013, mat, notch = 0.035, plate = true }) {
    const rim = (a) => { const f = Math.max(0, Math.cos(a - PI / 2)); return Math.pow(f, 3); }, at = (a, v, o = 0) => { const y = lerp(top - h - notch * rim(a), top + 0.004 + 0.012 * rim(a), v), [cx, z, rx, rz] = anat.legAt(y), k = e + 0.004 * v + o; return [cx + Math.cos(a) * (rx + k), y, z + Math.sin(a) * (rz + k)]; }, sk = (p) => W([Math.max(p[0], 0.03), p[1], p[2]]);
    both(kit.grid((u, v) => at(u * TAU, v), 32, 5, { closedU: true, flip: false }), mat, { name: `${id}_bootcuff`, skin: sk }); for (const v of [0, 1]) both(kit.tube(kit.curve(Array.from({ length: 28 }, (_, i) => at(i / 28 * TAU, v, 0.0006)), true), [0.0021, 0.0017], { segs: 40, radial: 5, closed: true, up: (t, p) => [p.x - 0.08, 0, p.z + 0.03] }), gold, { name: `${id}_trim`, skin: sk, outlineScale: 0.5 });
    if (plate) { const p = at(PI / 2, 0.42, 0.003), d = kit.plate([[0, -0.020], [0.0085, -0.002], [0.0055, 0.010], [0, 0.017], [-0.0055, 0.010], [-0.0085, -0.002]], 0.0034, 0.0010); both(kit.place(d, p, [0, 0.05, 1]), gold, { name: `${id}_stud`, skin: sk, outlineScale: 0.5 }); both(kit.bead([p[0], p[1] - 0.002, p[2] + 0.003], 0.0040, 8), jade, { name: `${id}_bead`, skin: sk, outlineScale: 0.5 }); }
  }

  /* ───────── 大衣下擺 ───────── */
  /** rows：[高, 半寬, 中心 z, 前深, 後深]，以青年的公尺書寫，其他體格按軀幹與腿長換算。回傳 (角, 高, 離身)→點，可直接給 T.panel 的 surf。
   *  folds：[[角頻率, 份量, 相位]…]，amp 為衣襬處褶深；腰臀處平整 */
  const floor = J.L_foot[1], ky = (yW - floor) / 1.031, fy = (y) => floor + (y - 0.088) * ky, kx = ((t) => (t[1] - t[2]) / 0.167)(anat.torsoAt(J.hips[1]));
  function coat(rows, { folds = [[7, 0.62, 0.9], [12.5, 0.38, 2.1]], amp = 0.012, y0 = 0.93, y1 = 0.45 } = {}) {
    const n = rows.length, tab = (y) => { if (y >= rows[0][0]) return rows[0].slice(1); if (y <= rows[n - 1][0]) return rows[n - 1].slice(1).map((v, k) => v + (rows[n - 1][k + 1] - rows[n - 2][k + 1]) / (rows[n - 1][0] - rows[n - 2][0]) * (y - rows[n - 1][0])); let i = 0; while (rows[i + 1][0] > y) i++; const t = (rows[i][0] - y) / (rows[i][0] - rows[i + 1][0]); return rows[i].slice(1).map((v, k) => lerp(v, rows[i + 1][k + 1], t)); };
    const wave = (a, y) => folds.reduce((s, [f, k, p]) => s + k * Math.sin(Math.abs(a) * f + p + (y0 - y) * 0.8), 0), at = (a, y, off = 0) => {
      const Y = 0.088 + (y - floor) / ky, [w, zc, bf, bb] = tab(Y), s = Math.sin(a), c = Math.cos(a), b = (c > 0 ? bf : bb) * kx, f = amp * smooth(y0, y1, Y) * wave(a, Y), r = Math.pow(Math.pow(Math.abs(s) / (w * kx), 2.25) + Math.pow(Math.abs(c) / b, 2.25), -1 / 2.25) + off + f, P = [s * r, y, zc + c * r], k = smooth(1.055, 0.93, Y); if (k >= 1) return P;
      const h = anat.around(y, a, off, anat.torsoSDF, 0, zc).p; return P.map((v, i) => lerp(h[i], v, k)); };
    at.wave = wave; at.tone = (a, y, k = 0.24) => { const Y = 0.088 + (y - floor) / ky; return 1 - k * smooth(0.15, 0.9, -wave(a, Y)) * smooth(y0 + 0.05, y1 + 0.15, Y); }; return at;
  }
  /** 布邊的扁金條。P 為 T.panel 的回傳值；path 為 [u,v] 折線，布在行進方向的左手邊（左緣往下、衣襬往右、右緣往上）；w 寬 */
  function hemBand(P, path, w, { mat = gold, h = 0.0030, side = 1, name = 'trim', center = [0, 0] } = {}) {
    const e = 5e-3, n = path.length, pos = [], uvs = [], idx = [], sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], W1 = typeof w === 'function' ? w : () => w, F = (u, v) => P.at(clamp(u), clamp(v)), Q = path.map(([u, v]) => F(u, v));
    for (let i = 0; i < n; i++) { const [u, v] = path[i], u0 = clamp(u - e), u1 = clamp(u + e), v0 = clamp(v - e), v1 = clamp(v + e), Pu = sub(F(u1, v), F(u0, v)).map((x) => x / (u1 - u0)), Pv = sub(F(u, v1), F(u, v0)).map((x) => x / (v1 - v0)); let N = norm(cross(Pu, Pv)); if ((N[0] * (Q[i][0] - center[0]) + N[2] * (Q[i][2] - center[1])) * side < 0) N = N.map((x) => -x);
      const seg = (j) => { const a = path[j], b = path[j + 1], T1 = norm(sub(Q[j + 1], Q[j])), I = norm(cross(N, T1)), d = [b[1] - a[1], a[0] - b[0]], l = Math.abs(d[0]) + Math.abs(d[1]), ref = Pu.map((x, k) => x * d[0] / l + Pv[k] * d[1] / l); return dot(I, ref) < 0 ? I.map((x) => -x) : I; }, Ia = seg(Math.max(0, i - 1)), Ib = seg(Math.min(n - 2, i)), I = norm(add(Ia, Ib, 1)), m = Math.min(2.6, 1 / Math.max(0.35, dot(I, Ia))), A = dot(Pu, Pu), B = dot(Pu, Pv), D = dot(Pv, Pv), det = A * D - B * B || 1e-12, wi = W1(i / (n - 1));
      for (const [x, hh] of [[-0.0012, -0.0040], [-0.0020, 0.0002], [0.0004, h], [wi - 0.0010, h], [wi, 0.0002]]) { const d = I.map((c) => c * x * m), r0 = dot(d, Pu), r1 = dot(d, Pv), cu = clamp(u + (r0 * D - r1 * B) / det), cv = clamp(v + (r1 * A - r0 * B) / det), p = x < 0 ? add(Q[i], d, 1) : F(cu, cv); pos.push(...add(p, N, hh)); uvs.push(cu, cv); } }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < 4; i++) { const a = j * 5 + i; idx.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
    const g = new GX.BufferGeometry(); g.setAttribute('position', new GX.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new GX.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); const A = g.attributes.normal, k = ((n >> 1) * 5 + 2) * 3, p = [pos[k], pos[k + 2]], q = [A.array[k], A.array[k + 2]]; if ((q[0] * (p[0] - center[0]) + q[1] * (p[1] - center[1])) * side < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
    for (let i = 0; i < A.count; i++) { const m = norm([A.getX(i), A.getY(i) + 0.22, A.getZ(i)]); A.setXYZ(i, ...m); } // 法線略仰，金邊才會落在亮階
    rig.add(g, mat, { name: `${id}_${name}`, skin: (p, i, uv) => P.skinUV(uv[0], uv[1], p), outlineScale: 0.55, lod: 0.45 });
  }
  /** [起, 迄] 之間等分成 n 段的 [u,v] 折線，串起來就是一條滾邊的路徑 */
  const line2 = (...L) => { const o = []; for (let i = 0; i < L.length - 1; i++) { const [a, b, n] = [L[i], L[i + 1], L[i][2]]; for (let k = 0; k < n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } o.push(L.at(-1).slice(0, 2)); return o; };

  /* ───────── 玉佩：雲邊玉牌、金框、上下玉珠、青流蘇 ───────── */
  /** pt(y)→點：垂掛線；y0 掛點高。尺寸與漣月那塊相同（高 84、寬 68 公釐），一看就是一對 */
  function yupei({ name = 'jade', parent = 'spine', pt, y0, yaw = 0.3, thread, like = 'acc_jade', gap = 0.050 }) {
    const g1 = [], g2 = [], yc = y0 - gap - 0.052, yb = yc - 0.070, ye = yb - 0.150, ch = rig.chain(`${id}_acc_${name}`, parent, [y0, y0 - 0.034, yc, yb, ye].map(pt), { like, stiffness: 0.06, damping: 0.11, radius: 0.016, gravity: 1.2, wind: 0.22 }), sk = (y) => () => chainW(ch, y > yc + 0.05 ? 0.25 * (y0 - y) / 0.034 : y > yc - 0.05 ? 0.37 : 0.62), F = (g, y, h = 0.012) => { const a = pt(y + h), b = pt(y - h); return kit.xf(g, { r: [Math.atan2(a[2] - b[2], a[1] - b[1]), yaw, 0], p: pt(y) }); };
    const tb = (P, r, c = false, segs = 0) => kit.tube(kit.curve(P, c), r, { segs: segs || Math.max(8, P.length * 2), radial: 5, closed: c, up: [0, 0, 1] }), ringG = (r, w, y = 0, z = 0) => tb(Array.from({ length: 14 }, (_, i) => [Math.cos(i / 14 * TAU) * r, y + Math.sin(i / 14 * TAU) * r, z]), w, true, 22), spi = (cx, cy, r, a0, d, z, n = 9) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = a0 + d * t * TAU, q = r * (1 - 0.78 * t); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q, z]; });
    const H = [[0, 330], [58, 322], [128, 292], [184, 244], [210, 184], [213, 118], [218, 84], [246, 74], [262, 44], [246, 12], [226, 0]], sym = (h) => { const r = [...h, ...h.slice(0, -1).reverse().map(([x, y]) => [x, -y])]; return [...r, ...r.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * 0.000128, y * 0.000128]); }, all = sym(H), out = new GX.CatmullRomCurve3(all.map((p) => V(...p, 0)), true, 'centripetal').getSpacedPoints(44).slice(0, -1);
    const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(typeof c === 'function' ? c(i, g) : c, i * 3); g.setAttribute('color', new GX.BufferAttribute(a, 3)); return g; }, LT = [1.55, 1.30, 1.36], DK = [0.42, 0.62, 0.62];
    const J1 = [tint(kit.plate(new GX.Shape(out.map((p) => new GX.Vector2(p.x, p.y))), 0.0060, 0.0014, { bevelSegments: 1 }), [1.15, 1.08, 1.1])]; { const inn = kit.curve(sym([[0, 286], [62, 277], [120, 248], [162, 203], [180, 148], [176, 92], [163, 45], [158, 0]]).map((p) => [...p, 0]), true); J1.push(tint(kit.grid((u, v) => { const p = inn((u + 0.25) % 1), a = Math.atan2(p.y, p.x); return [lerp(Math.cos(a) * 0.015, p.x, v), lerp(Math.sin(a) * 0.015, p.y, v), 0.0031 + 0.0009 * Math.sin(v * PI)]; }, 28, 3, { closedU: true }), (i, g) => LT.map((v, k) => lerp(v, DK[k], smooth(0.1, 0.9, g.attributes.uv.getY(i)))))); J1.push(tint(tb(Array.from({ length: 28 }, (_, i) => { const p = inn(i / 28); return [p.x, p.y, 0.0036]; }), [0.0019, 0.0016], true, 50), LT)); }
    { const d = kit.lathe([[0.0002, 0.0030], [0.0060, 0.0028], [0.0110, 0.0019], [0.0146, 0]].reverse(), [0, 0, 0], 20); J1.push(tint(kit.xf(d, { r: [PI / 2, 0, 0], p: [0, 0, 0.0030] }), LT), tint(ringG(0.015, 0.0017, 0, 0.0038), LT)); for (const a of [0, PI]) J1.push(tint(tb(spi(0, 0, 0.0112, a + 0.4, -0.8, 0.0060, 12), (t) => [0.0021 * Math.sqrt(Math.sin(PI * clamp(t, 0.03, 0.97))), 0.0010]), [2.3, 1.35, 1.6])); for (const a of [1, -1]) for (const b of [1, -1]) J1.push(tint(tb([[0.0055 * a, 0.0190 * b, 0.0038], [0.0072 * a, 0.0246 * b, 0.0044], ...spi(0.0140 * a, 0.0226 * b, 0.0050, a > 0 ? b * 1.9 : PI - b * 1.9, -1.1 * a * b, 0.0044)], [0.0014, 0.0014]), LT)); }
    const zM = (g) => { const r = g.clone(), P = r.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, -P.getY(i)); const N = r.attributes.normal; for (let i = 0; i < N.count; i++) N.setY(i, -N.getY(i)); const I = r.index; for (let i = 0; i < I.count; i += 3) { const t = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, t); } return r; };
    { const arc = H.slice(0, 7).map(([x, y]) => [x * 0.000128, y * 0.000128, 0]), half = [tb([...arc.slice(1).reverse().map(([x, y]) => [-x, y, 0]), ...arc], [0.0023, 0.0044], false, 30), kit.xf(kit.bead([0, 0, 0], 1, 9), { s: [0.0052, 0.0100, 0.0026], p: [0, 0.0365, 0.0040] })]; for (const a of [1, -1]) half.push(tb([[0.001 * a, 0.0320, 0.0048], [0.005 * a, 0.0362, 0.0052], ...spi(0.0086 * a, 0.0394, 0.0032, a > 0 ? -2.2 : -0.95, a * 0.95, 0.0050)], 0.0016)); half.push(kit.bead([0, 0.0468, 0], 0.0050, 9)); g1.push(...half.map((g) => F(g, yc, 0.045)), ...half.map((g) => F(zM(g), yc, 0.045))); }
    const glow = ctx.toon({ name: `${id}_yu`, kind: 'jade', color: PAL.jade, emissive: '#0a241b', gloss: 60 }); rig.add(F(kit.merge(J1), yc, 0.045), glow, { name: `${id}_jade`, skin: sk(yc), outlineScale: 0.7 }); rig.add(kit.merge(g1), gold, { name: `${id}_jade`, skin: sk(yc), outlineScale: 0.6 });
    const cd = kit.tube(kit.curve([y0 - gap - 0.008, y0 - 0.012, y0 + 0.004].map(pt)), 0.0021, { segs: 4, radial: 6 }); g2.push(cd); const caps = [], beads = []; for (const [y, r] of [[y0 - gap * 0.52, 0.0092], [yb, 0.0098]]) { beads.push([kit.bead(pt(y), r, 12), y]); for (const s of [1, -1]) { const p = pt(y + s * r * 0.92); caps.push([kit.lathe([[r * 0.30, 0.0022], [r * 0.52, 0.0012], [r * 0.55, -0.0014], [r * 0.30, -0.0022]].reverse(), p, 10), y]); } } for (const [g, y] of beads) rig.add(g, jade, { name: `${id}_bead`, skin: sk(y), outlineScale: 0.6 }); for (const [g, y] of [...caps, [cd, y0 - gap * 0.5]]) rig.add(g, gold, { name: `${id}_bead`, skin: sk(y), outlineScale: 0.5 });
    const tp = pt(yb - 0.011), t = kit.tassel(tp, 0.118, 0.0112, 12), k = (p) => chainW(ch, lerp(0.70, 1, clamp((tp[1] - p[1]) / 0.13))); rig.add(t.knot, gold, { name: `${id}_bead`, skin: k, outlineScale: 0.5 }); rig.add(t.threads, thread, { name: `${id}_tassel`, skin: k, shade: (p, i, uv) => (0.80 + 0.20 * Math.abs(Math.sin(uv[0] * PI * 12))) * lerp(1.12, 0.86, uv[1]) }); return ch;
  }

  /** 繡片貼圖：以公釐為單位作畫（X 向右、Y 往衣襬），貼圖比例與實物不同也不會變形 */
  const art = (tw, th, wm, hm, f, o) => canvasTex(tw, th, (x, w, h) => { x.save(); x.scale(w / wm, h / hm); f(x, wm, hm); x.restore(); }, o), panelArt = (tw, th, wm, hm, f) => canvasTex(tw, th, (x, w, h) => { x.save(); x.translate(0, h); x.scale(w / wm, -h / hm); f(x, wm, hm); x.restore(); }); // panel 的 v 由上往下
  /** 廣袖貼圖：前後片各半，X 沿手臂往袖口、Y 往下；f 畫一片，另一片鏡射 */
  const sleevePaint = (x, w, h, wm, hm, f) => { for (const s of [1, -1]) { x.save(); x.beginPath(); x.rect(s > 0 ? 0 : w / 2, 0, w / 2, h); x.clip(); x.transform(0, -h / wm, s * w / 2 / hm, 0, s > 0 ? 0 : w, h); f(x, wm, hm); x.restore(); } }, sleeveArt = (tw, th, wm, hm, f) => canvasTex(tw, th, (x, w, h) => sleevePaint(x, w, h, wm, hm, f));
  /** 外罩薄紗的材質：深度略往前，底下的布起皺時不會一塊塊穿出來 */
  const gauze = (name, map, z = '.016') => T.fabric(name, { sheer: true, veil: 0.35, lineW: 0, soft: 0.2, spec: '#000000', recv: 0.3, map, hook: { pre: z, vmain: `{ vec4 q2 = projectionMatrix * (pView + vec4(0., 0., ${z}, 0.)); gl_Position.z = q2.z / q2.w * gl_Position.w; }` } });
  void PAL; void stroke; void form; void cone; void yW; void S;
  return { coat, hemBand, line2, yupei, fy, ky, kx, band, neckArc, wide, sleeveTassel, tail, bow, bootCuff, art, panelArt, sleeveArt, sleevePaint, on, jade, gauze };
}
