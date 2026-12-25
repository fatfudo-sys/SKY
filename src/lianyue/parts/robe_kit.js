// 長袍工具：接在 tailor_kit 之後，做「飄逸」的那幾樣。
//   band()　貼著衣面走的布帶（交領、衣緣）：路徑與寬度都沿布面量，繡紋不會被拉歪，邊緣平滑。
//   wide()　廣袖：手臂下垂掛的一整圈布，由四條骨鏈帶動；外袖、襯裡、外罩薄紗共用同一張曲面與權重。
//   tail()　飄帶、腰帶垂頭；bow() 結；edge() 任意折線滾邊；art() 以公釐作畫的繡片。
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
  function wide({ x0, x1, drop, mat, lining = null, veil = null, ext = 0.030, segs = 4, chains = 4, back = 0.08, body = 0.034, e: e1 = 0.019, nu = 36, nv = 16, r = [0.0034, 0.0022], under = 0.02, opt = {}, veilFrom = 0, veilRect = null, corner = 0.11 }) {
    const E = J.L_forearm[0], top = (s) => lerp(x0, x1, s), bot = (s) => { const e = e1, [cy, , ry] = armC(top(clamp(s))); return cy - lerp(ry + e + under, drop, Math.pow(smooth(-0.10, 0.92, s), 0.9)); };
    const axis = (s, t) => armC(top(clamp(s)))[1] + (0.022 * s - back * (1 - s) * (1 - 0.25 * s)) * Math.pow(clamp(t), 1.15); // 深度：越靠手肘的布越往後垂，手臂放下時袖子才有寬度
    /** u 0 頂 → 前片 → .5 底 → 後片 → 1；s 0 肩側 1 袖口 */
    const at = (u, s, o = 0, long = 0) => {
      const e = lerp(e1 * 0.5, e1, smooth(0, 0.28, s)), sd = u < 0.5 ? 1 : -1, h = u < 0.5 ? u * 2 : 2 - u * 2, X = top(s) + long * s, [cy, cz, ry, rz] = armC(Math.min(X, J.L_hand[0])), h0 = 0.24, yb = bot(s) - long * smooth(0.2, 1, s) * 0.9 - o; let y, d, t;
      if (h < h0) { const a = (1 - h / h0) * PI / 2; y = cy + Math.sin(a) * (ry + e + o); d = Math.cos(a) * (rz + e * 0.8); t = 0; }
      else { const k = (h - h0) / (1 - h0); t = 1 - Math.pow(1 - k, 1.25); y = lerp(cy, yb, t); const low = lerp(body * 0.7, body, s); d = lerp(rz + e * 0.8, low, smooth(0, 0.55, t)); d += (0.0075 * Math.sin(X * 92 + t * 2.2 + sd) + 0.0045 * Math.sin(X * 171 - t * 3 + sd * 2)) * smooth(0.08, 0.5, t) * smooth(0, 0.3, s); d *= Math.sqrt(Math.max(0, 1 - Math.pow(clamp((t - 0.80) / 0.20), 2))); }
      const dep = clamp((cy - y) / (cy - yb)), up = y - yb, rc = corner * smooth(0.45, 1, s), cut = up < rc && rc > 0.001 ? rc - Math.sqrt(Math.max(0, rc * rc - (rc - up) ** 2)) : 0;
      return [X - cut * 0.8 + 0.020 * s * t, y, axis(s, dep) + (d + (d > 0.003 ? o : 0)) * sd];
    };
    const SK = Array.from({ length: chains }, (_, k) => lerp(0.20, 1, k / (chains - 1))), Y0 = (s) => armC(top(s))[0], CH = {};
    for (const [n, m] of [['L_', 1], ['R_', -1]]) CH[n] = SK.map((s, k) => rig.chain(`${n}${id}_sleeve${k}`, n + (top(s) < E - 0.01 ? 'upperArm' : 'forearm'), Array.from({ length: segs + 1 }, (_, j) => { const t = j / segs; return [top(s) * m, lerp(Y0(s), bot(s), t), axis(s, t)]; }), { like: `${n}sleeve${k}`, lattice: `${n}${id}_sleeve`, order: k, stiffness: 0.10, damping: 0.16, gravity: 1, radius: 0.016, wind: 0.9, ignore: [n + 'upperArm', n + 'forearm'], ...opt }));
    const skin = (p) => { const s = clamp((p[0] - x0) / (x1 - x0)), k = clamp((s - 0.20) / 0.80) * (chains - 1), i = Math.min(chains - 2, Math.floor(k)), t = clamp((Y0(s) - p[1]) / (Y0(s) - bot(s))), a = T.armSkin(p), m = smooth(0.06, 0.34, t) * smooth(-0.02, 0.22, s); if (m < 1e-3) return a; const C = CH.L_, wc = mixW(chainW(C[i], t), chainW(C[i + 1], t), k - i); return mixW(a, wc, m).sort((x, y) => y[1] - x[1]).slice(0, 4); };
    const put = (f, m, { a = nu, b = nv, flip = false, s0 = 0, rect, ...x } = {}) => both(kit.grid((u, v) => f(u, lerp(s0, 1, v)), a, b, { closedU: true, flip, ...(rect && { uvRect: rect }) }), m, { name: `${id}_wide`, skin, lod: 0.65, ...x });
    put((u, s) => at(u, s), mat, { outline: true, shade: (p, i, uv) => 1 - 0.22 * smooth(0.10, 0, uv[1]) }); if (lining) put((u, s) => at(u, s, -0.0045), lining, { a: Math.round(nu * 0.8), b: 8, s0: 0.45, flip: true, outline: false, shade: (p, i, uv) => lerp(0.70, 1, uv[1]) });
    if (veil) put((u, s) => at(u, s, 0.0080, ext), veil, { s0: veilFrom, rect: veilRect, name: `${id}_veil`, outline: false });
    if (gold) both(kit.tube(kit.curve(Array.from({ length: 34 }, (_, i) => at(i / 34, 1, 0.0002)), true), r, { segs: 60, radial: 5, closed: true, up: [1, 0, 0] }), gold, { name: `${id}_trim`, skin, outlineScale: 0.5 });
    return { at, skin, CH, bot, axis, top };
  }
  /** 袖角流蘇：掛在袖口那條鏈的末端 */
  function sleeveTassel(Z, { len = 0.055, cord }) { const k = Z.CH.L_.length - 2, sx = lerp(0.20, 1, k / (k + 1)), tip = Array.from({ length: 61 }, (_, i) => Z.at(0.5, 0.5 + i / 120, 0)).reduce((a, b) => (Math.abs(b[0] - Z.top(sx)) < Math.abs(a[0] - Z.top(sx)) ? b : a)), /* 正對一條骨鏈的袖底，袖子怎麼摺都不會離開 */ y0 = tip[1] + 0.004, y1 = y0 - 0.030 - len; for (const [n, m] of [['L_', 1], ['R_', -1]]) { const c = rig.chain(`${n}${id}_sleeveTassel`, Z.CH[n][k].bones.at(-1), [y0, lerp(y0, y1, 0.4), y1].map((y) => [tip[0] * m, y, tip[2]]), { like: `${n}sleeveTassel`, stiffness: 0.05, damping: 0.12, radius: 0.012, ignore: [n + 'upperArm', n + 'forearm'] }), sk = (p) => chainW(c, (y0 - p[1]) / (y0 - y1)), t = kit.tassel([tip[0] * m, y0 - 0.014, tip[2]], len, 0.0062, 8); rig.add(kit.bead([tip[0] * m, y0 - 0.009, tip[2]], 0.0058, 9), jade, { name: `${id}_bead`, skin: sk, outlineScale: 0.6 }); rig.add(t.knot, gold, { name: `${id}_bead`, skin: sk, outlineScale: 0.5 }); rig.add(t.threads, cord, { name: `${id}_tassel`, skin: sk, shade: 0.9 }); } }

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

  /** 繡片貼圖：以公釐為單位作畫（X 向右、Y 往衣襬），貼圖比例與實物不同也不會變形 */
  const art = (tw, th, wm, hm, f, o) => canvasTex(tw, th, (x, w, h) => { x.save(); x.scale(w / wm, h / hm); f(x, wm, hm); x.restore(); }, o), panelArt = (tw, th, wm, hm, f) => canvasTex(tw, th, (x, w, h) => { x.save(); x.translate(0, h); x.scale(w / wm, -h / hm); f(x, wm, hm); x.restore(); }); // panel 的 v 由上往下
  /** 廣袖貼圖：前後片各半，X 沿手臂往袖口、Y 往下；f 畫一片，另一片鏡射 */
  const sleevePaint = (x, w, h, wm, hm, f) => { for (const s of [1, -1]) { x.save(); x.beginPath(); x.rect(s > 0 ? 0 : w / 2, 0, w / 2, h); x.clip(); x.transform(0, -h / wm, s * w / 2 / hm, 0, s > 0 ? 0 : w, h); f(x, wm, hm); x.restore(); } }, sleeveArt = (tw, th, wm, hm, f) => canvasTex(tw, th, (x, w, h) => sleevePaint(x, w, h, wm, hm, f));
  /** 外罩薄紗的材質：深度略往前，底下的布起皺時不會一塊塊穿出來 */
  const gauze = (name, map, z = '.016') => T.fabric(name, { sheer: true, veil: 0.35, lineW: 0, soft: 0.2, spec: '#000000', recv: 0.3, map, hook: { pre: z, vmain: `{ vec4 q2 = projectionMatrix * (pView + vec4(0., 0., ${z}, 0.)); gl_Position.z = q2.z / q2.w * gl_Position.w; }` } });
  void PAL; void stroke; void form; void cone; void yW; void S;
  return { band, neckArc, wide, sleeveTassel, tail, bow, bootCuff, art, panelArt, sleeveArt, sleevePaint, on, jade, gauze };
}
