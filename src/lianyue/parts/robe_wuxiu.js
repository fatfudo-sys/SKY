// 武修・布（獅麟戰鎧的布料層）：霜白交領袍、收口蓬袖、白漸青前襬（大捲浪）、青藍戰袍長襬（雲頭、蓮花、回紋角）、
// 腰側青帶與背後蝴蝶結、白長褲、玉佩。照擁有者的男主角設定圖裁剪，線繡的路徑量自圖上。甲片在別的部位檔。
// 同一套裁剪由 robe_liuyun.js（流雲仙袍）取用：dress() 回傳各件衣服的做法，兩套只差款式與配件。
// 給甲片的淨空：胸前衣面離身 7 mm；腰封請離衣面 14 mm 以上；裙甲離 coat 面 0.040 以上，腰側青帶在 0.066。
import { makeTailor } from './tailor_kit.js';
import { makeRobe } from './robe_kit.js';
import { stroke, xian, lian, hou, ce, duo, huijiao, qian, grad } from './broider.js';

/** 戰袍長襬的外形（青年尺寸）：[高, 半寬, 中心 z, 前深, 後深] */
export const COAT = [[1.10, 0.112, 0.004, 0.090, 0.080], [1.00, 0.132, -0.002, 0.100, 0.096], [0.86, 0.170, -0.012, 0.116, 0.126], [0.70, 0.212, -0.024, 0.132, 0.156], [0.55, 0.255, -0.036, 0.146, 0.184], [0.40, 0.304, -0.048, 0.160, 0.210], [0.20, 0.362, -0.064, 0.174, 0.240]];
const WH = '#f4f4f1', TL = '#4c9196', TLL = '#96c2c1', NV = '#474b6e', G = '#d0b180', TH = '#ece0bb', DEEP = '#4a7f92';

export async function dress(ctx, { id, sleeveEase, xEnd, wrinkle, ease = 0.0068, ink = '#7697a8' }) {
  const { kit, form, PAL, canvasTex, rest, rig, GX } = ctx, { lerp, smooth, clamp } = kit, J = form.joints, PI = Math.PI;
  const T = await makeTailor(ctx, { id, ease, sleeveEase, xEnd, neck: 0.0095, metal: ctx.toon({ name: `${id}_gilt`, kind: 'metal', color: '#cdb184' }) }), /* 滾邊用收斂的古金，和甲片同一個色調 */ R = makeRobe(ctx, T, { id }), { q, S, yW, yN, nx, W, gold, fabric, weave, V } = T, { fy, line2 } = R;
  const INK = ink, wl = { line: '#6d6a86', shade: '#d2d4e6', shade2: '#bbbdd7' }, FS = { side: GX.FrontSide }, rep = { repeat: true };
  const white = fabric('white', { rim: 0.2, color: WH, ...wl }), lining = fabric('lining', { ...FS, map: R.panelArt(64, 256, 64, 256, (x, w, h) => grad(x, 0, 0, w, h, [[0, '#7fb0b4'], [0.55, '#6ba3a9'], [1, DEEP]])) });
  const sashM = fabric('sash', { shade: '#b9cfe0', shade2: '#97b4cf', map: canvasTex(128, 256, (x, w, h) => { x.fillStyle = '#a3cdcc'; x.fillRect(0, 0, w, h); for (const [u, k, c] of [[0.02, 0.10, '#6fa9ad'], [0.30, 0.06, '#7db4b6'], [0.46, 0.10, '#bfdfdb'], [0.74, 0.05, '#7db4b6'], [0.98, 0.08, '#6fa9ad']]) { const g = x.createLinearGradient((u - k) * w, 0, (u + k) * w, 0), z = c + '00'; g.addColorStop(0, z); g.addColorStop(0.5, c); g.addColorStop(1, z); x.fillStyle = g; x.fillRect((u - k) * w, 0, 2 * k * w, h); } }) });
  const thread = fabric('thread', { map: R.panelArt(32, 128, 32, 128, (x, w, h) => grad(x, 0, 0, w, h, [[0, '#a9d3d1'], [0.45, TLL], [1, '#5fa3a8']])) });
  /** 衣褶的走向（公尺，靜止姿勢的正面投影；左右對稱）。b：背面 */
  const crea = (ln, b) => { const y0 = S[1], e = J.L_forearm[0], a = S[0]; for (const [L, k, al] of [
    [[[a - 0.010, y0 - 0.075], [a - 0.045, y0 - 0.105], [a - 0.095, y0 - 0.125]], 0.0090, 0.42], [[[a - 0.006, y0 - 0.090], [a - 0.040, y0 - 0.150], [a - 0.070, y0 - 0.215]], 0.0080, 0.34], [[[a + 0.020, y0 - 0.055], [a + 0.070, y0 - 0.020], [a + 0.130, y0 + 0.012]], 0.0085, 0.30], [[[a - 0.030, y0 + 0.010], [a + 0.010, y0 - 0.030], [a + 0.015, y0 - 0.070]], 0.0060, 0.30],
    [[[e + 0.085, y0 - 0.050], [e - 0.020, y0 - 0.046], [e - 0.110, y0 - 0.030]], 0.0150, 0.30], [[[e + 0.090, y0 - 0.002], [e - 0.005, y0 - 0.010], [e - 0.070, y0 + 0.018]], 0.0100, 0.20], [[[e + 0.088, y0 - 0.022], [e + 0.010, y0 - 0.030], [e - 0.045, y0 - 0.012]], 0.0065, 0.30], [[[e + 0.086, y0 + 0.012], [e + 0.012, y0 + 0.026], [e - 0.030, y0 + 0.036]], 0.0055, 0.40], [[[e - 0.080, y0 - 0.055], [e - 0.130, y0 - 0.030], [e - 0.150, y0 + 0.005]], 0.0060, 0.28],
    [[[0.085, yW + 0.030], [0.080, yW + 0.080], [0.095, yW + 0.150]], 0.0070, 0.34], [[[0.040, yW + 0.030], [0.036, yW + 0.070], [0.046, yW + 0.120]], 0.0055, 0.26], ...(b ? [[[[0.030, y0 - 0.050], [0.075, y0 - 0.080], [0.105, y0 - 0.150]], 0.0085, 0.26]] : [])]) ln(L, k, al); };
  const B = await T.garment({ fold: 0.8, wrinkle }); await rest();
  const K = { T, R, B, white, sashM, thread, lining, wl, WH, TL, TLL, NV, G, TH, DEEP, INK: ink };

  /* ───────── 上身：白袍、淺青暗紋交領、青色內緣 ───────── */
  /** low：交領往下做到哪個高度；xS：袖子裁到哪裡 */
  K.upper = async ({ low, xS }) => {
    const yV = 0.018, Vx = [[yN + 0.030, 0.056], [yN - yV, 0], [yN - 0.062, -0.038], [yN - 0.15 * q, -0.080 * q], [yN - 0.26 * q, -0.100 * q], [yW - 0.03, -0.118 * q]], xe = (y) => { if (y >= Vx[0][0]) return Vx[0][1]; for (let i = 1; i < Vx.length; i++) if (y >= Vx[i][0]) return lerp(Vx[i][1], Vx[i - 1][1], (y - Vx[i][0]) / (Vx[i - 1][0] - Vx[i][0])); return Vx.at(-1)[1]; };
    const f = (x, y) => x - xe(y), fL = T.collarOf(f, 1, 0.030), fR = T.collarOf(f, -1, 0.030);
    const Y0 = yW - 0.05, HH = yN + 0.06 - Y0, WW = 2 * (xS + 0.02), zS = S[2]; // 前後兩片各自平攤作畫：腋下、肘彎、腰際的衣褶與中縫
    const robeM = fabric('robe', { rim: 0.2, ...wl, map: canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = WH; x.fillRect(0, 0, w, h); for (const b of [0, 1]) { x.save(); x.beginPath(); x.rect(0, b * h / 2, w, h / 2); x.clip(); x.translate(w / 2, b * h / 2); x.scale(w / WW, h / 2 / HH); x.translate(0, 0); const P = (a, y) => [a, Y0 + HH - y], ln = (L, k, al) => { for (const m of [1, -1]) { const c = kit.curve(L.map(([a, y]) => [a * m, y, 0])); stroke(x, (t) => { const p = c(t); return P(p.x, p.y); }, k * 0.7, `rgba(150,156,190,${al * (b ? 0.5 : 0.7)})`, { a: 0.75, b: 0.8, m: 0 }); } }; crea(ln, b); if (b) { x.fillStyle = '#a9adc4'; x.fillRect(-0.0008, HH - (yN - Y0), 0.0016, yN - yW); } x.restore(); } }) });
    for (const b of [0, 1]) { T.wear(B, robeM, { g: (p) => Math.min(Math.max(fL(p), fR(p)) - 0.022, p[1] - yW + 0.045, xS - Math.abs(p[0]), (p[2] - zS) * (b ? -1 : 1)), uv: (p) => [0.5 + p[0] / WW, (b ? 0 : 0.5) + 0.5 * clamp((p[1] - Y0) / HH, 0.004, 0.996)], off: 0, rim: false }, { lod: 0.42, shade: (p) => 1 - 0.16 * Math.exp(-(((p[1] - yW - 0.05) / 0.03) ** 2)) * smooth(S[0], S[0] - 0.04, Math.abs(p[0])) }); await rest(); }
    /** 領緣：繞頸一圈，兩側到前胸在正面看是一條直線；每一點由頸軸往外找到衣面 */
    const ray = (a, y) => { const sa = Math.sin(a), ca = Math.cos(a); let r0 = 0.030, r1 = r0; while (r1 < 0.17 && T.cloth([sa * r1, y, T.zN + ca * r1]) < 0) { r0 = r1; r1 += 0.006; } for (let i = 0; i < 12; i++) { const m = (r0 + r1) / 2; T.cloth([sa * m, y, T.zN + ca * m]) < 0 ? (r0 = m) : (r1 = m); } return [sa * r1, y, T.zN + ca * r1]; };
    const zOn = (x, y) => { let a = 0, b = 0.2; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; T.cloth([x, y, m]) < 0 ? (a = m) : (b = m); } return b; }; // 沿 z 找衣面：直接投影會把點往上帶，領子會摺到自己
    const path = (side, up, end, cut = false) => [...[190, 180, 162, 140, 120, 104, 90, 74, 58, 43, 29, 16].map((d) => { const a = d * PI / 180, y = d > 90 ? lerp(up, 0.020, Math.pow(Math.max(0, 180 - d) / 90, 1.8)) : lerp(-yV, 0.020, Math.sin(a)), p = ray(a, yN + y); return [p[0] * side, p[1], p[2]]; }), ...[0.036, 0.056, 0.078, 0.105, 0.135, 0.175, 0.22, 0.27, 0.32, 0.37, 0.41].map((d) => yN - d).filter((y) => y > end + (cut ? 0.012 : 0)).concat(cut ? end : []).map((y) => [xe(y) * side, y, zOn(xe(y) * side, y)])];
    const teal = fabric('inner', { color: '#40625f', spec: '#0a0a10' }), lap = fabric('lapel', { ...wl, map: R.art(192, 1024, 54, 300, (x, w, h) => { x.fillStyle = WH; x.fillRect(0, 0, w, h); x.fillStyle = '#dcebea'; x.fillRect(11, 0, 31, h); weave(x, w, h, '#c6dcdc', 0.30, 5); x.fillStyle = WH; x.fillRect(0, 0, 10.4, h); x.fillRect(43, 0, 11, h); const c = '#7fb0b4'; x.fillStyle = '#9fb9bf'; x.fillRect(10.4, 0, 0.9, h); x.fillStyle = '#5b7f8c'; x.fillRect(42, 0, 1.3, h); x.fillStyle = '#b9bccb'; x.fillRect(49, 0, 0.8, h);
      for (let k = 0; k < 4; k++) { x.save(); x.translate(26.5, (k + 0.5) * h / 4); x.scale(k % 2 ? 1 : -1, 1); for (const P of [[[-15, 26], [-10, 14], [2, 12], [9, 4], [6, -6], [-3, -7], [-6, 0], [-1, 4], [3, 0]], [[9, 4], [14, -2], [15, -12]], [[-15, -8], [-8, -14], [0, -15], [8, -22], [6, -30], [-1, -30], [-3, -25], [1, -23]], [[-15, 10], [-11, 4], [-10, -4], [-14, -8]], [[4, 22], [10, 18], [15, 20]], [[-4, 33], [2, 27], [10, 28], [12, 34], [7, 37]], [[-12, -24], [-8, -30], [-10, -35]]]) xian(x, P, 1.2, c); x.restore(); } }, rep) });
    for (const [side, o] of [[-1, 0], [1, 0.0046]]) { const end = side > 0 ? low : Math.max(low, yN - 0.054); R.band(path(side, 0.042, side > 0 ? yN - 0.07 : yN - 0.040, side < 0), { side, w: 0.027, lead: -0.001, off: 0.0008 + o * 0.5, mat: teal, trim: [0, 0], nv: 44 }); R.band(path(side, 0.036, end, side > 0), { side, w: 0.052, lead: 0.0115, off: 0.0034 + o, mat: lap, rep: 0.30, trim: [0, 0], nv: 52 }); await rest(); }
    K.xe = xe; K.path = path;
  };

  /* ───────── 長襬 ───────── */
  const surf = K.surf = R.coat(COAT), top = yW - 0.024, flipU = (sd) => (g) => (sd > 0 ? g : (u) => g(1 - u));
  const mir = (sd, a0, a1) => (sd > 0 ? { a0, a1 } : { a0: -a1, a1: -a0, rect: [1, 0, 0, 1] }), pathOf = (sd, L) => (sd > 0 ? L : L.map(([u, v]) => [1 - u, v]).reverse());
  /** 一左一右的布片：hem(u)、shape(u,v) 以角色左側書寫 */
  K.pair = async (name, { a0, a1, hem, shape = null, mat, path, bw = 0.0135, tone = 0.24, surf: SF = surf, bh, ...o }) => { const L = {}; for (const [n, sd] of [['L', 1], ['R', -1]]) { const F = flipU(sd)(hem), sh = shape && (sd > 0 ? shape : (u, v) => -shape(1 - u, v)), M = mir(sd, a0, a1), an = (u, v) => (sh ? sh(u, v) : lerp(M.a0, M.a1, u)); const { each, like, ...x } = o;
    L[n] = T.panel(`${name}${n}`, { top, phys: true, legs: 0, lining, segs: 5, nu: 28, nv: 26, surf: SF, hem: F, ...M, shape: sh, mat, tone: (u, v) => SF.tone(an(u, v), lerp(x.top ?? top, F(u), v), tone), ...(each && { each: (i) => each(sd > 0 ? i : o.chains - 1 - i) }), like: typeof like === 'function' ? (i) => like(sd > 0 ? i : o.chains - 1 - i) : like, ...x }); if (path) R.hemBand(L[n], pathOf(sd, path), bw, { h: bh }); await rest(); } return L; };
  const len = (hem) => T.hemLen(hem, top) * 1000, art = K.art = (wm, lm, f, tw = 768, th = 1024) => R.panelArt(tw, th, wm, lm, f), OPT = K.OPT = { stiffness: 0.24, damping: 0.20, gravity: 0.8, radius: 0.040, wind: 0.5 };
  const yOf = K.yOf = (py, s = 853, foot = 1665) => (top - fy((foot - py) / s)) * 1000; // 設定圖的高 → 貼圖直向（公釐）
  /** 衣褶：貼圖上寬而淡的直向暗帶 */
  const crease = K.crease = (x, w, h, L) => { x.save(); x.globalCompositeOperation = 'multiply'; for (const [u, k, a, y0] of L) { const g = x.createLinearGradient((u - k) * w, 0, (u + k) * w, 0); g.addColorStop(0, 'rgba(120,134,180,0)'); g.addColorStop(0.62, `rgba(120,134,180,${a})`); g.addColorStop(0.68, 'rgba(120,134,180,0)'); x.fillStyle = g; x.beginPath(); x.moveTo((u - k * 0.1) * w, h * y0); x.lineTo((u - k) * w, h); x.lineTo((u + k) * w, h); x.fill(); } x.restore(); };
  /** 沿衣襬與兩側畫一道底金（立體金條底下的同色，簡化到遠看也不斷線） */
  const rim = K.rim = (x, w, h, prof, bw, [l, b, r] = [1, 1, 0]) => { x.fillStyle = G; if (l) x.fillRect(0, 0, bw, h); if (r) x.fillRect(w - bw, r, bw, h); if (b) { x.beginPath(); x.moveTo(0, h + 9); for (let i = 0; i <= 30; i++) x.lineTo(i / 30 * w, h - prof(i / 30) - bw); x.lineTo(w, h + 9); x.fill(); } };
  const prof = K.prof = (hem) => { const m = Math.min(...Array.from({ length: 41 }, (_, i) => hem(i / 40))); return (u) => (hem(clamp(u)) - m) * 1000; };

  K.AF = 0.92; const A1 = 2.04, AB = 1.84;
  /** 前側長襬：前緣金邊、回紋角、雲頭 */
  K.side = async () => {
    const hem = (u) => fy(0.312 + 0.122 * clamp(u / 0.60) - 0.016 * Math.sin(PI * clamp(u / 0.60)) - 0.012 * smooth(0.6, 1, u)), H = len(hem), wm = 400, P = prof(hem), u90 = (PI / 2 - K.AF) / (A1 - K.AF);
    const at = ([px, py]) => [(240 - (py - 1050) * 0.143 - px) * 1.40 + 1, yOf(py)], at2 = ([a, b]) => [wm * 0.60 + (a - 545) * 1.22, yOf(1190 + (b - 1143) * 1.45)]; // 前緣雲頭照正面圖；體側另一朵取自斜後視圖
    const mat = fabric('side', { ...FS, map: art(wm, H, (x, w, h) => { grad(x, 0, 0, w, h, [[0, WH], [0.30, WH], [0.46, '#a9cccd'], [0.60, '#6fa3aa'], [0.86, '#5d94a0'], [1, '#4f7e94']]); crease(x, w, h, [[0.24, 0.10, 0.30, 0.2], [0.50, 0.13, 0.34, 0.25], [0.78, 0.10, 0.30, 0.2]]); duo(x, at2, 3.6, TH, '#a9c7c3', INK); ce(x, at, 3.6, TH, '#a9c7c3', INK); rim(x, w, h, P, 13.5); huijiao(x, at, 8.6, G, '#3a5a6c'); }), ...wl, shade: '#c4cbe2', shade2: '#a4abcf' });
    return K.pair('skirt_side', { a0: K.AF, a1: A1, shape: (u, v) => lerp(lerp(K.AF, K.AF - 0.07, v), A1, u), hem, mat, chains: 4, knee: 0.55, kneeTo: [0.96, 0.76], off: 0.0310, opt: OPT, each: (i) => (i > 1 ? { ignore: ['L_calf', 'R_calf'] } : null), like: 'skirt_flap0', path: line2([0, 0.02, 24], [0, 1, 26], [1, 1]) });
  };
  /** 後襬：中央開衩、蓮花、雲頭；衩頂金色三葉 */
  K.back = async () => {
    const ys = fy(0.851), hem = (u) => fy(0.336 + 0.075 * Math.pow(1 - u, 1.35) + 0.012 * Math.sin(PI * u)), hs = hem(1), wd = (y) => 0.300 * R.kx - (y - fy(0.41)) * 0.30, slit = (y) => (y > ys ? PI + 0.02 : PI - Math.asin(clamp(0.060 * (ys - y) / (ys - hs) / wd(y), 0, 0.9))), shape = (u, v) => { const y = lerp(top, hem(u), v); return lerp(AB, slit(y), u); }, H = len(hem), wm = 340, P = prof(hem);
    const at = ([px, py]) => { const xs = 353 + (py - 940) * 0.092, xo = 565 + (py - 1080) * 0.2, f = clamp((px - xs) / (xo - xs), -0.1, 1.2), u = 1 - (f <= 1 ? lerp(f, Math.asin(Math.max(-1, f) * 0.985) / 1.396, 0.45) : 1 + (f - 1)); return [u * wm, yOf(py)]; }, vs = (top - ys) / (top - hs);
    const mat = fabric('back', { ...FS, map: art(wm, H, (x, w, h) => { grad(x, 0, 0, w, h, [[0, WH], [0.30, WH], [0.48, '#cfe2e2'], [0.62, TLL], [0.80, '#6fa3aa'], [1, '#588c9b']]); crease(x, w, h, [[0.80, 0.12, 0.26, 0.05], [0.52, 0.12, 0.34, 0.1], [0.22, 0.14, 0.34, 0.1]]); hou(x, at, 3.7, TH, '#a9c7c3', INK); const c = at([447, 1250]); lian(x, c[0], c[1], 96, 3.7, TH, 'rgba(120,175,184,.55)'); rim(x, w, h, P, 13.5, [0, 1, vs * h]); }), ...wl, shade: '#c9cfe4', shade2: '#aab1d3' });
    const L = await K.pair('skirt_outer', { a0: AB, a1: PI, hem, shape, mat, chains: 3, off: 0.0345, bodyTo: 0.22, opt: OPT, like: 'skirt_flap0', path: line2([0, 1, 24], [1, 1, 24], [1, vs * 0.98]) }); await K.flame(L, ys, vs, slit); return L;
  };
  /** 衩頂的金色三葉：菱形火焰加兩側捲鬚，跟著兩片後襬走 */
  K.flame = async (L, ys, vs, slit) => {
    const m = (y) => { const t = (top - y) / (top - ys) * vs; return clamp(t, 0.01, 0.98); }, put = (P, r) => { const Q = P.map(([a, b]) => { const x = (a - 346) / 853, y = ys + (934 - b) / 853, sd = x < 0 ? 1 : -1, th = PI - Math.asin(Math.min(0.9, Math.abs(x) / 0.15)), p = surf(th * sd, y, 0.0345 + 0.0040); return { p, n: [Math.sin(th) * sd, 0, Math.cos(th)] }; }); rig.add(kit.piping(Q, r, 0.0024, { segs: P.length * 3, radial: 6 }), gold, { name: `${id}_flame`, skin: (p) => L[p[0] > 0 ? 'L' : 'R'].skinUV(p[0] > 0 ? 0.96 : 0.04, m(p[1]), p), outlineScale: 0.55 }); };
    for (const k of [1, -1]) { const f = (P) => P.map(([a, b]) => [346 + (a - 346) * k, b]); put(f([[345, 856], [350, 868], [358, 884], [354, 896], [346, 907], [341, 920], [341, 942]]), 0.0034); put(f([[344, 934], [350, 917], [360, 904], [370, 905], [373, 915], [366, 921], [361, 915]]), 0.0030); } void slit; await rest();
  };

  /* ───────── 前襬：左低右高的白漸青布，底下露一截青布 ───────── */
  const zF = kit.ease([[0.50, 0.128], [0.70, 0.128], [0.86, 0.121], [1.00, 0.107], [1.09, 0.094]]), dF = kit.ease([[0.60, 0.020], [0.92, 0.024], [1.02, 0.040], [1.09, 0.046]]);
  K.fsurf = (x, y, off = 0) => { const Y = 0.088 + (y - J.L_foot[1]) / R.ky, u = Math.abs(x - 0.010) / 0.1, k = smooth(1.02, 0.75, Y); return [x * R.kx, y, (zF(Y) - 0.006) * R.kx - dF(Y) * Math.pow(u, 2.1) + off + k * 0.0042 * Math.sin(x * 62 + Y * 3)]; };
  K.front = async ({ under = true, yb = [0.583, 0.676], off = 0.0100 } = {}) => {
    const hem = (u) => fy(lerp(yb[0], yb[1], Math.pow(u, 0.92)) - 0.004 * Math.sin(PI * u)), H = len(hem), wm = 178, P = prof(hem), xl = (y) => lerp(-0.056, -0.070, smooth(fy(0.60), fy(1.07), y)), xr = (y) => lerp(0.109, 0.092, smooth(fy(0.66), fy(1.07), y)), shape = (u, v) => { const y = lerp(top, hem(u), v); return lerp(xl(y), xr(y), u); }, dy = (0.583 - yb[0]) * 853;
    const at = ([px, py]) => { const l = 290 + (py - 760) * 0.037; return [(px - l) / (440 - l + (py - 1090) * 0.03) * wm, yOf(py + dy)]; };
    const mat = fabric('front', { map: art(wm, H, (x, w, h) => { grad(x, 0, 0, w, h, [[0, WH], [0.30, WH], [0.50, '#d3e5e6'], [0.70, '#a3c9cb'], [1, '#70a6ad']]); crease(x, w, h, [[0.30, 0.16, 0.22, 0.02], [0.62, 0.20, 0.26, 0.1], [0.86, 0.10, 0.18, 0.25]]); qian(x, at, 3.5, TH); rim(x, w, h, P, 13, [1, 0, 0]); x.fillStyle = G; x.fillRect(w - 13, 0, 13, h); }, 512, 1024), ...wl });
    const F = T.panel('skirt_front', { top, phys: true, a0: 0, a1: 1, shape, surf: K.fsurf, hem, off, chains: 3, segs: 3, nu: 14, nv: 22, mat, lining, like: 'skirt_front0', legs: 0.30, opt: { stiffness: 0.22, radius: 0.018 } }); await rest();
    for (const p of [line2([0, 0.02, 22], [0, 1]), line2([1, 1, 22], [1, 0.02])]) R.hemBand(F, p, 0.0125, { center: [0, -0.3] }); R.hemBand(F, line2([0, 1, 16], [1, 1]), 0.0032, { center: [0, -0.3], h: 0.0022 }); K.F = F;
    if (under) { const g = kit.grid((u, v) => { const y = lerp(top, fy(lerp(0.722, 0.700, u)), v); return K.fsurf(lerp(lerp(-0.084, -0.112, smooth(0, 0.3, v)), -0.044, u), y, off - lerp(lerp(0.0030, -0.0045, smooth(0, 0.16, v)), 0.0070, smooth(0.45, 0.72, u))); }, 8, 12); rig.add(g, fabric('under', { map: R.panelArt(64, 128, 64, 128, (x, w, h) => { grad(x, 0, 0, w, h, [[0, '#48747a'], [0.5, '#5b8b8f'], [1, '#6f9fa1']]); x.fillStyle = 'rgba(40,80,100,.30)'; x.fillRect(w * 0.42, 0, w * 0.16, h); x.fillRect(w * 0.10, 0, w * 0.07, h); }) }), { name: `${id}_under`, lod: 0.5, skin: (p, i, uv) => F.skinUV(clamp((p[0] + 0.056) / 0.165, 0, 1), clamp((top - p[1]) / (top - fy(0.60))), p) }); } await rest(); return F;
  };

  /* ───────── 褲：膝上蓬起、膝下收口 ───────── */
  K.pants = async ({ bottom = 0.420, tie = 0.462, puff = 0.030 } = {}) => { const yb = fy(bottom), yt = fy(tie), yk = fy(0.525); const g1 = (y, c, w) => Math.exp(-(((y - c) / w) ** 2)), pl = (y, a) => 0.0038 * Math.sin(a * 7 + (y - yt) * 16) * g1(y, yt + 0.035, 0.038) + 0.0026 * Math.sin((y - yk) * 78 + a * 2.2 + 0.8) * g1(y, yk + 0.060, 0.060) + 0.0016 * Math.sin((y - yk) * 46 - a * 2.6) * g1(y, fy(0.70), 0.080);
    /* 褲面的筆觸：正中一道縫線、膝上兩三道 V 形褶、兩側淡紫灰影。前後各自正投影，左右對稱 */
    const xl = J.L_calf[0], X0 = 0.26, YT = yW + 0.02, YB = yb - 0.01, HP = YT - YB, pm = fabric('pants', { rim: 0.2, ...wl, map: canvasTex(512, 1024, (x, w, h) => { x.fillStyle = WH; x.fillRect(0, 0, w, h); for (const m of [1, -1]) { x.save(); x.translate(w / 2, 0); x.scale(m * w / 2 / X0, h / HP); const Y = (y) => YT - y, kx = fy(0.86), poly = (P, c) => { x.fillStyle = c; x.beginPath(); P.forEach(([a, y], i) => (i ? x.lineTo(xl + a, Y(y)) : x.moveTo(xl + a, Y(y)))); x.fill(); }, t = yt, S1 = 'rgba(168,172,206,.50)', S2 = 'rgba(178,182,212,.34)';
      poly([[-0.09, kx], [-0.052, kx], [-0.046, t + 0.15], [-0.060, t + 0.09], [-0.036, t + 0.035], [-0.03, t], [-0.09, t]], S1); poly([[0.09, kx], [0.060, kx], [0.050, t + 0.16], [0.064, t + 0.10], [0.040, t + 0.04], [0.032, t], [0.09, t]], S1);
      poly([[-0.056, t + 0.175], [-0.030, t + 0.125], [-0.002, t + 0.100], [0.028, t + 0.118], [0.056, t + 0.165], [0.030, t + 0.090], [0, t + 0.070], [-0.034, t + 0.092]], S1); poly([[-0.058, t + 0.105], [-0.024, t + 0.062], [0.004, t + 0.050], [0.040, t + 0.070], [0.060, t + 0.105], [0.044, t + 0.048], [0.004, t + 0.026], [-0.036, t + 0.042]], S2); poly([[-0.050, t + 0.30], [-0.030, t + 0.22], [-0.012, t + 0.185], [-0.034, t + 0.195]], S2); poly([[0.052, t + 0.27], [0.036, t + 0.215], [0.014, t + 0.180], [0.040, t + 0.190]], S2);
      x.strokeStyle = 'rgba(120,124,156,.60)'; x.lineWidth = 0.0013; x.beginPath(); x.moveTo(xl, Y(YT)); x.lineTo(xl + 0.001, Y(t)); x.stroke(); x.restore(); } }) });
    await T.trousers(pm, { uv: (p) => [0.5 + clamp(p[0] / X0 / 2, -0.497, 0.497), clamp((p[1] - YB) / HP, 0.003, 0.997)], bottom: yb, cell: 0.0128, wrinkle: pl, shade: (p) => 1 - 0.14 * clamp(-pl(p[1], Math.atan2(p[2], Math.abs(p[0]) - 0.08)) / 0.0035) - 0.20 * g1(p[1], yt + 0.006, 0.018), e: (y) => 0.0085 + 0.0110 * smooth(fy(0.80), fy(0.62), y) + 0.0240 * Math.exp(-(((y - yk - puff) / (0.035 + puff * 0.4)) ** 2)) - 0.0215 * smooth(yt + 0.050, yt + 0.004, y) }); };

  /* ───────── 腰側青帶、背後大蝴蝶結、兩條長垂帶 ───────── */
  /** g0：結與橫帶離身多少（甲版在腰封外）；yk 結心高 */
  K.sash = async ({ yk = fy(1.186), g0 = 0.036, round = false, swag = 0.072, out = 0.016 } = {}) => {
    const up = [0, 1, 0], belt = (a, y, o) => T.beltAt(a, y, o).p, body = (p) => W([p[0], clamp(p[1], yW - 0.10, yW + 0.2), p[2]]);
    { const a0 = round ? 0 : 1.80, n = 36, P = Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, 2 * PI - a0, i / n), e = round ? 1 : smooth(a0, a0 + 0.30, a) * smooth(2 * PI - a0, 2 * PI - a0 - 0.30, a); return belt(a, yk - (round ? 0 : 0.006) * (1 - e), lerp(0.012, g0, e)); }), g = kit.ribbon(kit.curve(P), up, 0.0150, { segs: 54, nu: 4, thickness: 0.003, bulge: 0.0022, flip: true }); rig.add(g, sashM, { name: `${id}_sash`, skin: body, outlineScale: 0.8 }); }
    for (const s of [1, -1]) { // 由結下沿腰臀垂到前側，再收進腰封底
      const P = [[PI - 0.16, 1.160, g0 + 0.004], [2.66, 1.082, 0.058], [2.20, 1.010, swag], [1.68, 0.980, swag], [1.22, 1.000, swag - 0.002], [0.88, 1.052, round ? 0.044 : 0.052], ...(round ? [[0.62, 1.100, 0.010]] : [[0.64, 1.112, 0.022]])].map(([a, y, o]) => { const p = y > 1.09 ? T.beltAt(a, fy(y), o).p : surf(a, fy(y), o); return [p[0] * s, p[1], p[2]]; });
      for (const [w, dz, dy] of [[0.0280, 0, 0], [0.0150, 0.0045, -0.006]]) { const c = kit.curve(P.map((p, i) => { const l = Math.hypot(p[0], p[2]) || 1, k = dz * Math.sin(PI * i / 6); return [p[0] * (1 + k / l), p[1] + dy * Math.sin(PI * i / 6), p[2] * (1 + k / l)]; })), g = kit.ribbon(c, (t) => { const p = c(t), l = Math.hypot(p.x, p.z); return [p.x / l * 0.30, 1, p.z / l * 0.30]; }, (t) => w * lerp(0.62, 1, Math.sin(PI * clamp(t, 0.06, 0.94))), { segs: 34, nu: 5, thickness: 0.0026, bulge: 0.0050, flip: s > 0 }); rig.add(g, sashM, { name: `${id}_sash`, skin: (p) => W([p[0], Math.max(p[1], J.L_thigh[1] + 0.055 * q), p[2]]), outlineScale: 0.8 }); } } await rest();
    const o = belt(PI, yk, g0), L3 = (x, y, z) => [o[0] - x, o[1] + y, o[2] - z], parts = []; // 局部：x 向觀者右、y 上、z 離身
    for (const s of [1, -1]) { const loop = kit.curve([[0.004, 0, 0.008], [0.034, -0.012, 0.024], [0.070, -0.040, 0.034], [0.093, -0.070, 0.028], [0.088, -0.080, 0.014], [0.060, -0.058, 0.008], [0.026, -0.022, 0.006], [0.004, -0.002, 0.004]].map(([x, y, z]) => L3(x * s, y, z))); parts.push(kit.ribbon(loop, (t) => { const k = Math.sin(PI * t); return [-0.62 * s, 0.78, 0.25 * k]; }, (t) => lerp(0.0100, 0.0270, Math.pow(Math.sin(PI * clamp(t, 0.02, 0.98)), 0.8)), { segs: 30, nu: 5, thickness: 0.0026, bulge: 0.0035 })); }
    parts.push(kit.ribbon(kit.curve([[0, 0.022, 0.006], [0, 0.014, 0.022], [0, -0.004, 0.026], [0, -0.022, 0.018], [0, -0.028, 0.002]].map((p) => L3(...p))), [1, 0, 0], (t) => 0.0170 - 0.004 * Math.sin(PI * t), { segs: 12, nu: 5, thickness: 0.003, bulge: 0.005 })); for (const g of parts) rig.add(g, sashM, { name: `${id}_bow`, skin: (p) => W([p[0], clamp(p[1], yk - 0.02, yk + 0.02), p[2] + g0]), outlineScale: 0.8, lod: 0.5 });
    const tailM = fabric('tail', { map: R.panelArt(192, 1024, 192, 1024, (x, w, h) => { grad(x, 0, 0, w, h, [[0, '#a3cdcc'], [0.50, '#a3cdcc'], [0.85, '#7db4b8'], [1, '#5f9fa6']]); for (const [u, a] of [[0.30, 0.18], [0.68, 0.16]]) { x.fillStyle = `rgba(70,130,140,${a})`; x.fillRect(u * w, 0, w * 0.09, h * 0.9); } x.save(); x.scale(w / 48, h / 620); x.fillStyle = G; x.globalAlpha = 1; for (const u of [0, 45.6]) x.fillRect(u, 400, 2.4, 220); x.fillRect(0, 603, 48, 17); const at = ([a, b]) => [a, b]; for (const [k, P] of [[2.2, [[37, 408], [28, 432], [33, 462], [38, 492], [33, 516], [21, 520], [14, 508], [20, 498], [27, 504]]], [2.6, [[38, 492], [40, 522], [28, 545], [15, 562], [10, 598]]], [2.4, [[40, 528], [38, 552], [28, 570], [24, 600]]], [2, [[39, 552], [40, 575], [35, 600]]], [2, [[9, 512], [7, 532], [13, 550]]], [1.8, [[17, 466], [22, 476], [18, 484]]]]) xian(x, P, k, TH, at); x.restore(); }) });
    const xOn = (x, y, off) => { let a = PI * 0.55, b = PI; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; surf(m, y, off)[0] > x ? (a = m) : (b = m); } return surf((a + b) / 2, y, off); };
    for (const [n, s] of [['L', 1], ['R', -1]]) { const P = [[0.012, yk - 0.018, -1], [0.036, yk - 0.095 * R.ky, 0.066], [0.056, fy(0.93), 0.062], [0.078, fy(0.76), 0.060], [0.108, fy(0.585), 0.060]].map(([x, y, off]) => { const p = off < 0 ? [x, y, o[2] - 0.010] : xOn(x, y, off + out * smooth(fy(1.0), fy(0.70), y)); return V(p[0] * s, p[1], p[2]); }); R.tail(`skirt_ribbon${n}`, 'hips', P, [1, 0, 0.25 * s], (t) => lerp(0.0110, 0.0245, smooth(0, 0.55, t)), tailM, { like: 'skirt_flaprib', opt: { radius: 0.05, wind: 0.7 }, end: -0.026 * s, segs: 26, bulge: 0.0035 }); } await rest();
  };

  /* ───────── 玉佩：掛在腰封偏角色左側 ───────── */
  K.jade = async ({ y0 = fy(1.128), x = 0.072, lift = 0.040, fz = 0.0600 } = {}) => {
    const X = x * R.kx, zb = (y) => T.beltAt(0.62, clamp(y, yW - 0.02, yW + 0.08), lift).p[2], yb = fy(1.075), pt = (y) => { const f = K.fsurf(x, Math.max(y, fy(0.70)), fz)[2], k = smooth(yb - 0.075, yb + 0.010, y); return [X, y, Math.max(lerp(f, zb(y), k), f - 0.02 * k)]; };
    const p = pt(y0), G1 = [], tb = (P, r) => G1.push(kit.tube(kit.curve(P, true), r, { segs: 24, radial: 7, closed: true, up: [0, 0, 1] })); tb(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * PI; return [p[0] + Math.cos(a) * 0.0145, p[1] + 0.010 + Math.sin(a) * 0.0145, p[2] + 0.001]; }), 0.0031); rig.add(kit.merge(G1), gold, { name: `${id}_ring`, skin: (q2) => W([q2[0], q2[1], q2[2]]), outlineScale: 0.7 }); R.yupei({ pt, y0, yaw: 0.22, thread, like: 'skirt_front_jade', gap: 0.052 }); await rest();
  };
  return K;
}

/** 布料層全部做完後回傳 K：甲片接著用 makeArmor(ctx, K.T)，T.cone 已換成戰袍長襬的外形，裙甲會貼著它張開 */
export async function cloth(ctx) {
  const { kit, form } = ctx, { smooth } = kit, J = form.joints, x0 = J.L_upperArm[0], xh = J.L_hand[0], tk = (p) => (Math.abs(p[0]) - x0) / (xh - x0), hump = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
  const K = await dress(ctx, { id: 'wx', ink: '#5c8093', xEnd: x0 + (xh - x0) * 0.74, sleeveEase: kit.ease([[0, 0.0050], [0.12, 0.0080], [0.28, 0.0150], [0.43, 0.0290], [0.555, 0.0300], [0.64, 0.0120], [0.70, 0.0050], [1, 0.0040]]),
    wrinkle: (p) => { const t = tk(p); if (t < 0.08 || t > 0.72) return 0; const [cy, cz] = ctx.anat.armAt(Math.abs(p[0])), a = Math.atan2(p[1] - cy, p[2] - cz); return 0.0042 * Math.sin(a * 9 + t * 7) * hump(t, 0.56, 0.075) + 0.0036 * Math.sin(t * 34 + a * 1.4) * hump(t, 0.40, 0.13) + 0.0022 * Math.sin(t * 46 - a * 2) * hump(t, 0.20, 0.08) * smooth(-0.3, 0.4, Math.sin(a) + 0.4); } });
  const { yN, q } = K.T;
  await K.upper({ low: yN - 0.165 * q, xS: x0 + (xh - x0) * 0.72 }); await K.pants({ bottom: 0.368, tie: 0.412, puff: 0.040 }) /* 膝甲要蓋在褲外，蓬起的位置提到膝上 */; await K.side(); await K.back(); await K.front(); await K.sash(); await K.jade(); K.T.cone = K.surf; return K;
}

export async function build(ctx) { await cloth(ctx); }
