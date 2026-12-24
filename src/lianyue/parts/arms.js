// 手掌手指、藏青護腕、分離式大袖（護肩花瓣、金花、繩結、垂袖、內襯、流蘇）。
// 全部先做 +X 側（角色左手），再鏡射成 -X 側。前後對稱件以 z=CZ 平面鏡射。
import * as GX from '../gl/index.js';
import { outlineMaterial } from '../core/toon.js';

const CZ = -0.0195;                 // 手臂中心 z
const AT = 2048;                    // 圖集尺寸
// 袖面貼圖的世界範圍 → 圖集矩形 [x,y,w,h]（畫布座標，y 朝下）
const SL = { x0: 0.165, x1: 0.415, y0: 0.685, y1: 1.385 };
const R = {
  sleeve: [0, 0, 768, 2048], lining: [800, 0, 380, 2048],
  wing: [1200, 10, 836, 300], petal: [1200, 330, 836, 300], flap: [1200, 650, 836, 420], cuff: [1200, 1090, 836, 150],
  bracer: [1200, 1260, 836, 420], cord: [1200, 1700, 400, 60], tassel: [1200, 1780, 400, 250], fold: [1620, 1700, 416, 330],
};
/** 頂點著色器片段：深度往鏡頭反方向退 k 公尺（畫面位置不變） */
const BACK = (k) => `{ vec4 q2 = projectionMatrix * (pView - vec4(0., 0., ${k}, 0.)); gl_Position.z = q2.z / q2.w * gl_Position.w; }`;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const add = (a, n, k) => [a[0] + n[0] * k, a[1] + n[1] * k, a[2] + n[2] * k];
/** 折線插值（線性，keys 依 t 遞增） */
const pl = (keys) => (t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[keys.length - 1][1]; };
/** 平滑版折線（單調切線，不過衝） */
const cr = (K) => { const n = K.length, d = K.map((k, i) => (i < n - 1 ? (K[i + 1][1] - k[1]) / (K[i + 1][0] - k[0]) : 0)), m = K.map((k, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]))); return (t) => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (K[i + 1][0] < t) i++; const h = K[i + 1][0] - K[i][0], x = (t - K[i][0]) / h, x2 = x * x, x3 = x2 * x; return (2 * x3 - 3 * x2 + 1) * K[i][1] + (x3 - 2 * x2 + x) * h * m[i] + (3 * x2 - 2 * x3) * K[i + 1][1] + (x3 - x2) * h * m[i + 1]; }; };
const at = (r, u, v) => [(r[0] + 2 + u * (r[2] - 4)) / AT, 1 - (r[1] + 2 + v * (r[3] - 4)) / AT];

/* ───────────────────────── 手 ───────────────────────── */
// 指骨關節（+X 側世界座標）與各關節半徑
const FINGERS = {
  thumb: { j: [[0.5130, 1.3145, 0.0000], [0.5330, 1.3040, 0.0190], [0.5515, 1.2935, 0.0310], [0.5665, 1.2850, 0.0375]], r: [0.0092, 0.0062, 0.0050, 0.0028] },
  index: { j: [[0.5590, 1.3215, 0.0050], [0.5885, 1.3232, 0.0070], [0.6085, 1.3208, 0.0076], [0.6235, 1.3165, 0.0076]], r: [0.0060, 0.0047, 0.0040, 0.0024] },
  middle: { j: [[0.5620, 1.3230, -0.0086], [0.5950, 1.3232, -0.0084], [0.6175, 1.3192, -0.0080], [0.6345, 1.3135, -0.0078]], r: [0.0061, 0.0048, 0.0041, 0.0025] },
  ring: { j: [[0.5585, 1.3208, -0.0216], [0.5890, 1.3185, -0.0236], [0.6095, 1.3135, -0.0240], [0.6250, 1.3075, -0.0238]], r: [0.0059, 0.0046, 0.0039, 0.0024] },
  pinky: { j: [[0.5515, 1.3165, -0.0328], [0.5745, 1.3130, -0.0372], [0.5895, 1.3085, -0.0386], [0.6020, 1.3035, -0.0388]], r: [0.0052, 0.0040, 0.0034, 0.0021] },
};
const FN = Object.keys(FINGERS);
/** 漸變膠囊（帶指節微隆） */
const cone = (p, a, b, ra, rb, dip = 0) => { const ba = sub(b, a), pa = sub(p, a), t = clamp(dot(pa, ba) / dot(ba, ba)); return Math.hypot(pa[0] - ba[0] * t, pa[1] - ba[1] * t, pa[2] - ba[2] * t) - lerp(ra, rb, t) + dip * Math.sin(t * Math.PI); };
const fingerSDF = (p, f) => { let d = 1; for (let i = 0; i < 3; i++) d = smin(d, cone(p, f.j[i], f.j[i + 1], f.r[i], f.r[i + 1], i < 2 ? 0.0005 : -0.0003), 0.0016); return d; };
function palmSDF(p) {
  // 手腕橢圓 → 掌骨四條 → 大拇指根肌群
  const W = [0.470, 1.3225, -0.018]; let d = (() => { const x = clamp(p[0], 0.44, 0.515), w = smooth(0.440, 0.522, p[0]), k = Math.hypot((p[1] - lerp(1.3230, 1.3205, w)) / lerp(0.0222, 0.0128, w), (p[2] + 0.018) / lerp(0.0232, 0.0200, w)); const e = (k - 1) * 0.0150; return Math.hypot(Math.max(e, 0), p[0] - x) + Math.min(e, 0); })();
  for (const [n, z, k] of [['index', -0.0075, 0.0095], ['middle', -0.0145, 0.0100], ['ring', -0.0215, 0.0096], ['pinky', -0.0275, 0.0088]]) { const f = FINGERS[n]; d = smin(d, cone(p, [0.512, 1.3205, z], [f.j[0][0] - 0.001, f.j[0][1] - 0.0014, f.j[0][2]], k, f.r[0] + 0.0012), 0.015); }
  d = smin(d, cone(p, [0.508, 1.3150, -0.004], [0.533, 1.3050, 0.0165], 0.0105, 0.0068), 0.013); // 拇指丘
  d = smin(d, cone(p, [0.530, 1.3110, 0.0115], [0.549, 1.3175, 0.0045], 0.0042, 0.0046), 0.012);   // 虎口蹼
  return d;
}
const joinSDF = (palm, fin, n) => smin(palm, fin, n === 'thumb' ? 0.008 : 0.0055);
/** 掌部網格用：手指只留一小段殘根（藏在放樣手指內） */
function palmStubSDF(p) {
  let d = palmSDF(p), f = d; for (const n of FN) { const F = FINGERS[n], k = n === 'thumb' ? 1 : 0; f = Math.min(f, joinSDF(d, Math.max(fingerSDF(p, F) + 0.0003, dot(sub(p, F.j[k]), norm(sub(F.j[k + 1], F.j[k]))) - 0.0085), n)); } return Math.max(f, 0.458 - p[0]);
}
/** 腕部混合：拉長並藏在護腕內，扭轉時不會擰毛巾 */
const wristK = (x) => smooth(0.456, 0.534, x);
/** 護腕手端邊緣 x（u=0 手背尖角） */
const BRX = (u) => 0.4770 + 0.0575 * Math.pow((1 + Math.cos(u * Math.PI * 2)) / 2, 2.6) - 0.003 * Math.sin(u * Math.PI * 2);
/** 手掌/手指權重（護腕手背片共用前臂→手的混合，因此不會穿模） */
function handWeights(p, S = 'L_') {
  const h = wristK(p[0]); if (p[0] < 0.505) return [[S + 'forearm', 1 - h], [S + 'hand', h]].filter((e) => e[1] > 1e-4);
  const dp = palmSDF(p), ds = FN.map((n) => fingerSDF(p, FINGERS[n])), m = Math.min(...ds), o = {}; let tot = 0; const put = (b, w) => { if (w > 1e-4) o[b] = (o[b] || 0) + w; };
  FN.forEach((n, i) => {
    const w = Math.exp(-(ds[i] - m) / 0.0011); if (w < 0.02) return; tot += w; const f = FINGERS[n], th = n === 'thumb';
    const along = (a, b) => dot(sub(p, f.j[a]), norm(sub(f.j[b], f.j[a]))); // 相對關節 a 的前進量
    const bis = (k) => dot(sub(p, f.j[k]), norm(add(norm(sub(f.j[k], f.j[k - 1])), norm(sub(f.j[k + 1], f.j[k])), 1)));
    const k1 = th ? smooth(-0.006, 0.014, along(0, 1)) * smooth(0.013, 0.003, ds[i]) : smooth(-0.0075, 0.0075, along(0, 1)), k2 = smooth(-0.0062, 0.0062, bis(1)), k3 = smooth(-0.0052, 0.0052, bis(2));
    put(S + 'hand', w * (1 - k1)); put(S + n + '1', w * k1 * (1 - k2)); put(S + n + '2', w * k1 * k2 * (1 - k3)); put(S + n + '3', w * k1 * k2 * k3);
  });
  const e = Object.entries(o).map(([b, w]) => [b, (w / tot) * h]); if (h < 1) e.push([S + 'forearm', 1 - h]); return e;
}

/* ───────────────────────── 袖面 ───────────────────────── */
const XIN = cr([[0.70, 0.2275], [0.88, 0.2267], [1.05, 0.2290], [1.14, 0.2275], [1.1945, 0.2150], [1.267, 0.1735], [1.30, 0.1760], [1.40, 0.1800]]);
const XOUT = cr([[0.699, 0.3905], [0.72, 0.3945], [0.85, 0.4015], [1.05, 0.4000], [1.34, 0.3985]]);
const YB = (v) => 0.699 + 0.176 * Math.pow(1 - Math.pow(clamp(v), 0.6), 1.5);
const RA = 0.0375;                  // 袖山（手臂上方圓拱）半徑
const HU = 23;                      // 袖面半環分段
const E = [0.262, 1.232];           // 褶線放射中心（肘下）
// 放射褶：[角度(rad, 0=+X, 負=往下), 角寬, 高度, 起, 迄]
const FOLDS = [[0.78, 0.13, 0.0050, 0.02, 0.13], [-0.98, 0.10, 0.0058, 0.02, 0.17], [-1.30, 0.060, 0.0062, 0.05, 0.42], [-1.50, 0.045, -0.0040, 0.08, 0.40], [-0.40, 0.14, -0.0045, 0.02, 0.13], [-1.13, 0.05, -0.0042, 0.05, 0.30]];

function makeSleeve(anat) {
  const topY = (x) => { const [cy, , ry] = anat.armAt(clamp(x, 0.09, 0.42)); return cy + ry + 0.0045 + 0.001 * smooth(0.25, 0.35, x); };
  /** 半深度與中線偏移 → z。side=+1 前片 -1 後片 */
  function zAt(x, y, v, side, detail = 1) {
    const yt = topY(x), yb = YB(v), h = yt - y;
    const ring = h < RA ? Math.sqrt(Math.max(0, RA * RA - (RA - h) ** 2)) : RA * (1 - smooth(0, 1, (h - RA) / 0.070));
    const P = 0.027 + 0.021 * smooth(1.25, 0.90, y) + 0.002 * Math.sin(y * 13);
    const c = clamp((y - yb) / 0.11), close = Math.sqrt(1 - (1 - c) * (1 - c));
    let D = smax(ring, P * Math.pow(Math.sin(Math.min(v * 1.12, 1) * Math.PI / 2), 0.85) * smooth(-0.005, 0.045, h), 0.012);
    const dx = x - E[0], dy = y - E[1], r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); let f = 0;
    for (const [fa, w, k, r0, r1] of FOLDS) { const q = (a - fa) / w; f += k * Math.exp(-q * q) * smooth(r0 * 0.5, r0 + 0.04, r) * smooth(r1, r1 * 0.55, r); }
    const low = smooth(1.08, 0.86, y); // 下襬柔和波浪
    f += low * 0.0040 * Math.sin((x - 0.23) * 78 + (y - 0.7) * 5 + side * 0.6) * smooth(0, 0.25, v);
    D += detail * f * smooth(0.02, 0.09, h) * smooth(0.02, 0.2, v);
    const sway = (0.007 * Math.sin((y - 1.25) * 7.5) + 0.0045 * Math.sin(x * 42 + y * 5)) * smooth(1.27, 1.0, y);
    return CZ + sway + side * Math.max(0.0014, D) * close * clamp(h / 0.0004); // 頂、底收合成同一點，前後片無縫
  }
  const vOf = (x, y) => clamp((x - XIN(y)) / (XOUT(y) - XIN(y)), -0.05, 1.2);
  /** 環向參數：u 0=頂 → 前片 → .5=底 → 後片 → 1；v 0=內側(肩) 1=袖口 */
  function loop(u, v0) {
    const v = Math.pow(v0, 1.45), ybot = YB(v); // 內側取樣較密，讓袖底圓角平順
    const side = u < 0.5 ? 1 : -1, q = u < 0.5 ? u * 2 : (1 - u) * 2, yt = topY(lerp(XIN(1.37), XOUT(1.34), v)), q0 = 0.16; let y;
    if (q < q0) y = yt - RA * (1 - Math.cos((q / q0) * Math.PI / 2)); else { const t = (q - q0) / (1 - q0); y = yt - RA - (yt - RA - ybot) * (1 - Math.pow(Math.max(0, 1 - t + 0.09 * Math.sin(2 * Math.PI * t)), 1.45)); }
    const x = lerp(XIN(y), XOUT(y), v); return [x, y, zAt(x, y, v, side)];
  }
  /** 環向取樣 k∈[-HU,HU]：0=頂、+HU=前片底、-HU=後片底；所有袖口層共用同一組取樣，彼此永不穿插 */
  const uK = (k) => { const a = Math.abs(k), q = a <= 4 ? a / 4 * 0.16 : 0.16 + 0.84 * (a - 4) / (HU - 4); return k >= 0 ? q / 2 : 1 - q / 2; };
  const pt = (k, v) => loop(uK(k) % 1, v), side = (k) => (k >= 0 ? 1 : -1);
  /** 使該環線上 x 恰為 X 的 v0 */
  const vX = (k, X) => { let a = 0.3, b = 1; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (pt(k, m)[0] < X) a = m; else b = m; } return (a + b) / 2; };
  const nK = (k, v) => { const u = uK(k), e = 0.012, w = (a) => ((a % 1) + 1) % 1, v0 = Math.max(0, v - 0.03), v1 = Math.min(1, v + 0.03); const n = cross(sub(loop(w(u + e), v), loop(w(u - e), v)), sub(loop(u % 1, v1), loop(u % 1, v0))); return Math.hypot(...n) < 1e-9 ? [0, 0, side(k)] : norm(n); };
  /** 袖面 (x,y) → {p,n}（前/後片，浮起 off） */
  function on(x, y, side = 1, off = 0, detail = 1) {
    const f = (a, b) => [a, b, zAt(a, b, vOf(a, b), side, detail)], e = 0.0012, p = f(x, y);
    let n = norm(cross(sub(f(x + e, y), f(x - e, y)), sub(f(x, y + e), f(x, y - e)))); if (n[2] * side < 0) n = n.map((q) => -q); return { p: add(p, n, off), n };
  }
  return { topY, zAt, on, vOf, pt, vX, nK };
}

/* ───────────────────────── 幾何小工具 ───────────────────────── */
/** 重寫 shell 的 uv：依頂點序區分外/內層，fn(u,v,inner,p)->[U,V] */
function reUV(g, nu, nv, fn) {
  const M = (nu + 1) * (nv + 1), U = g.attributes.uv, P = g.attributes.position;
  for (let i = 0; i < U.count; i++) { const inner = i >= M && i < 2 * M, u = inner ? (U.getX(i) - 0.5) * 2 : U.getX(i) * 2, q = fn(clamp(u), U.getY(i), inner, [P.getX(i), P.getY(i), P.getZ(i)]); U.setXY(i, q[0], q[1]); } return g;
}
/** 以 z=CZ 平面鏡射（前片→後片） */
function mirrorZ(g0) {
  const g = g0.clone(); for (const k of ['position', 'normal', 'aTan']) { const a = g.attributes[k]; if (a) for (let i = 0; i < a.count; i++) a.setZ(i, k === 'position' ? 2 * CZ - a.getZ(i) : -a.getZ(i)); }
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); const I = g.index; for (let i = 0; i < I.count; i += 3) { const t = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, t); } return g;
}
/** 曲面 f(u,v) 上的邊線 → piping 用 [{p,n}]；path(t)->[u,v] */
const edge = (f, path, n = 24, off = 0) => Array.from({ length: n + 1 }, (_, i) => { const [u, v] = path(i / n), e = 0.012, c = (a) => clamp(a); const N = norm(cross(sub(f(c(u + e), v), f(c(u - e), v)), sub(f(u, c(v + e)), f(u, c(v - e))))); return { p: add(f(u, v), N, off), n: N }; });

/** 垂直金邊的法線略往上偏，讓金屬 matcap 落在亮階 */
const tilt = (g, k = 0.38) => { const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, ...norm([N.getX(i), N.getY(i) + k, N.getZ(i)])); return g; };

/* ───────────────────────── 貼圖 ───────────────────────── */
/** 變寬筆觸：pts 控制點（Catmull-Rom），w(t) 半寬 */
function brush(x, pts, w, partial = false) {
  const P = new GX.CatmullRomCurve3(pts.map((p) => new GX.Vector3(p[0], p[1], 0)), false, 'centripetal').getSpacedPoints(90), A = [], B = [];
  P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, k = w(i / (P.length - 1)); A.push([p.x + nx * k, p.y + ny * k]); B.unshift([p.x - nx * k, p.y - ny * k]); });
  if (!partial) x.beginPath(); [...A, ...B].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); if (!partial) x.fill();
}
const TX = (X) => ((X - SL.x0) / (SL.x1 - SL.x0)) * R.sleeve[2], TY = (Y) => ((SL.y1 - Y) / (SL.y1 - SL.y0)) * R.sleeve[3];
// 設定圖裁圖座標（r_bot：原點 460,740、6 倍；r_top：原點 430,560）→ 袖面貼圖座標
const REF = (ox, oy) => ([bx, by]) => { const X = (ox + bx / 6 - 351) / 600, Y = (1412 - (oy + by / 6)) / 600; return [TX(0.13 + (X - 0.13) * 1.24), TY(Y)]; };
const refB = REF(460, 740), refT = REF(430, 560);

function embroidery(x, w = 1) { // 藤蔓＋蓮花＋捲浪
  const B = (pts, a, b = a, c = a) => brush(x, pts.map(refB), (t) => (t < 0.5 ? lerp(a, b, t * 2) : lerp(b, c, t * 2 - 1)) * w);
  B([[388, 150], [418, 190], [420, 245], [385, 305], [310, 350], [245, 415], [221, 490], [240, 560], [302, 625], [362, 680], [396, 745], [388, 815], [345, 868], [296, 892]], 0.8, 4.2, 2.6);
  B([[318, 455], [345, 488], [376, 462], [366, 415], [322, 392], [280, 425], [270, 495], [305, 562], [370, 622], [425, 690], [450, 765], [434, 842], [388, 900], [315, 945], [258, 995], [240, 1050], [268, 1108]], 2.0, 4.6, 2.4);
  B([[293, 880], [298, 915], [240, 962], [198, 1030], [212, 1090], [262, 1134]], 2.4, 3.8, 1.2);
  B([[492, 1040], [430, 1014], [350, 1034], [290, 1092], [256, 1165], [276, 1232], [335, 1274], [392, 1258], [418, 1212], [394, 1180], [362, 1200]], 3.2, 4.6, 1.6);
  B([[492, 1152], [440, 1114], [380, 1114], [334, 1152], [316, 1205], [336, 1250]], 3.2, 4.2, 1.8);
  B([[486, 1330], [440, 1318], [400, 1335], [382, 1372]], 2.8, 3.4, 0.8);
  // 蓮瓣（基部→尖端，半寬）
  const petal = (b, t, k) => { const p = refB(b), q = refB(t), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); x.save(); x.translate(...p); x.rotate(Math.atan2(dy, dx) + Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-k * L, -L * 0.30, -k * L * 0.95, -L * 0.70, 0, -L); x.bezierCurveTo(k * L * 0.95, -L * 0.70, k * L, -L * 0.30, 0, 0); x.fill(); x.stroke(); x.restore(); };
  const f = x.fillStyle; x.strokeStyle = f; x.lineWidth = 5 * w; x.lineJoin = 'round'; x.fillStyle = 'rgba(126,176,186,.92)';
  petal([294, 866], [324, 690], 0.27); petal([294, 868], [400, 746], 0.24); petal([284, 870], [150, 778], 0.24); petal([284, 874], [138, 890], 0.16); petal([289, 870], [230, 704], 0.34); x.fillStyle = f;
  for (const [a, b, r] of [[430, 960, 5], [455, 930, 3], [180, 700, 4], [335, 545, 3.5], [200, 640, 2.6]]) { const p = refB([a, b]); x.beginPath(); x.arc(p[0], p[1], r * w, 0, 7); x.fill(); }
}

function paintMap(x, W, H, { PAL, motif }) {
  const poly = (pts, f = (p) => p) => { x.beginPath(); pts.forEach((p, i) => { const q = f(p); i ? x.lineTo(...q) : x.moveTo(...q); }); x.closePath(); };
  const clip = (r, fn) => { x.save(); x.beginPath(); x.rect(r[0] - 8, r[1] - 8, r[2] + 16, r[3] + 16); x.clip(); x.translate(r[0], r[1]); fn(r[2], r[3]); x.restore(); };
  const vg = (y0, y1, st) => { const g = x.createLinearGradient(0, y0, 0, y1); st.forEach(([t, c]) => g.addColorStop(t, c)); return g; };
  const hg = (x0, x1, st) => { const g = x.createLinearGradient(x0, 0, x1, 0); st.forEach(([t, c]) => g.addColorStop(t, c)); return g; };
  x.fillStyle = PAL.white; x.fillRect(0, 0, W, H);
  // ── 袖面 ──
  clip(R.sleeve, (w, h) => {
    const Y = (y) => TY(y) / h; x.fillStyle = vg(0, h, [[0, PAL.white], [Y(1.14), '#f6f7f5'], [Y(1.05), '#dfecee'], [Y(0.95), '#a9cdd2'], [Y(0.86), '#72a6b1'], [Y(0.77), '#4f8794'], [1, '#3c7384']]); x.fillRect(-8, -8, w + 16, h + 16);
    // 肘部放射褶影：尖尾筆觸聯集（單次填色，不重疊加深），由上往下淡出
    const spikes = (list, f, w0, col, y0, y1, a0, a1) => { x.fillStyle = vg(y0, y1, [[0, `rgba(${col},${a0})`], [1, `rgba(${col},${a1})`]]); x.beginPath(); for (const [pts, a, b = 0.6] of list) brush(x, pts.map(f), (t) => lerp(a, b, Math.pow(t, 0.8)) * w0, true); x.fill(); };
    const y = (v) => refT([0, v])[1];
    spikes([[[[230, 330], [300, 420], [330, 560], [345, 700]], 70, 34], [[[320, 330], [420, 330], [560, 278]], 62], [[[330, 500], [400, 515], [530, 440]], 44], [[[330, 590], [400, 690], [530, 895]], 46], [[[300, 640], [380, 900], [470, 1180], [560, 1520]], 60], [[[285, 640], [300, 900], [308, 1300], [330, 1750]], 50], [[[262, 780], [276, 1100], [278, 1500], [268, 2100]], 34, 20]], refT, 1, '150,147,196', y(300), y(1750), 0.55, 0.10);
    spikes([[[[250, 380], [310, 520], [330, 640]], 30], [[[330, 560], [392, 590], [450, 540]], 16], [[[300, 640], [345, 820], [385, 1010]], 24]], refT, 1, '122,118,178', y(300), y(1000), 0.40, 0.15);
    // 下襬：由底往上的淡長褶
    spikes([[[[116, 1100], [140, 700], [150, 300], [170, 0]], 26], [[[300, 1330], [262, 1000], [250, 700], [262, 330]], 20], [[[470, 1480], [440, 1150], [452, 800], [440, 480]], 18]], refB, 1, '36,74,122', refB([0, 200])[1], refB([0, 1300])[1], 0.05, 0.22);
    // 底緣加深與細金線
    x.fillStyle = '#eee3bb'; embroidery(x, 1.55);
    // 藏青外緣 + 上段青色翻邊
    const col = (a, b, c, y0 = 1.39, y1 = 0.68) => { x.fillStyle = c; x.fillRect(TX(a), TY(y0), TX(b) - TX(a), TY(y1) - TY(y0)); };
    x.fillStyle = hg(TX(0.372), TX(0.404), [[0, PAL.navyDeep], [0.35, PAL.navy], [0.8, '#4a4c78'], [1, PAL.navyDeep]]); x.fillRect(TX(0.366), 0, w, h);
    col(0.3550, 0.3725, PAL.goldDeep, 1.331); col(0.3565, 0.3712, PAL.gold, 1.331); col(0.34, 0.3730, PAL.white, 1.39, 1.331);
    x.fillStyle = 'rgba(90,96,140,.30)'; x.fillRect(TX(0.3515), TY(1.325), TX(0.3552) - TX(0.3515), h);
  });
  // ── 內襯 ──
  // 內襯：u 0=袖口 → 1=深處，v 沿高度；亮青漸層＋幾道柔和長褶
  clip(R.lining, (w, h) => {
    x.fillStyle = hg(0, w, [[0, PAL.tealLight], [0.30, '#88b9bd'], [0.62, PAL.lining], [1, '#6796a2']]); x.fillRect(-8, -8, w + 16, h + 16);
    const Y = (y) => (SL.y1 - y) / (SL.y1 - SL.y0) * h; for (const [a, b, k, c] of [[0.20, 0.10, 20, '70,120,140'], [0.42, 0.36, 26, '70,120,140'], [0.66, 0.70, 30, '60,105,130'], [0.31, 0.22, 12, '205,234,232'], [0.54, 0.54, 14, '190,222,224']]) { x.fillStyle = vg(Y(1.26), Y(0.80), [[0, `rgba(${c},0)`], [0.45, `rgba(${c},.34)`], [1, `rgba(${c},.10)`]]); brush(x, [[w * a, Y(1.28)], [w * (a * 0.6 + b * 0.4), Y(1.05)], [w * b, Y(0.74)]], (t) => k * Math.pow(Math.sin(Math.PI * clamp(t, 0.02, 0.98)), 0.7)); }
    x.fillStyle = vg(Y(0.95), Y(0.72), [[0, 'rgba(70,128,146,0)'], [1, 'rgba(70,128,146,.45)']]); x.fillRect(-8, -8, w + 16, h + 16);
  });
  // ── 肩翼 (u 環向, v: 0 內緣→1 外緣) ──
  clip(R.wing, (w, h) => {
    x.fillStyle = PAL.white; x.fillRect(-8, -8, w + 16, h + 16); x.fillStyle = vg(0, h * 0.36, [[0, PAL.navyDeep], [0.5, PAL.navy], [1, PAL.navy]]); x.fillRect(-8, -8, w + 16, h * 0.36 + 8);
    x.fillStyle = PAL.gold; x.fillRect(-8, h * 0.36, w + 16, h * 0.10); x.fillStyle = 'rgba(148,146,190,.35)'; x.fillRect(-8, h * 0.46, w + 16, h * 0.05); x.fillStyle = PAL.thread; x.fillRect(-8, h * 0.62, w + 16, h * 0.028);
    x.fillStyle = vg(h * 0.7, h, [[0, 'rgba(148,146,190,0)'], [1, 'rgba(148,146,190,.35)']]); x.fillRect(0, h * 0.7, w, h * 0.3 + 8);
  });
  // ── 護肩上瓣 (u 環向, v 沿手臂) ──
  clip(R.petal, (w, h) => {
    x.fillStyle = vg(0, h, [[0, '#dcdbea'], [0.22, '#f3f2f3'], [0.4, PAL.white], [1, PAL.white]]); x.fillRect(-8, -8, w + 16, h + 16);
    x.strokeStyle = PAL.thread; x.lineWidth = 5; for (const k of [0.10, 0.16]) { x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60, X = w * lerp(k, 1 - k, a), Yy = h * (0.995 - k * 0.8) ; i ? x.lineTo(X, Yy) : x.moveTo(X, Yy); } x.stroke(); x.beginPath(); x.moveTo(w * k, 0); x.lineTo(w * k, h * (0.995 - k * 0.8)); x.moveTo(w * (1 - k), 0); x.lineTo(w * (1 - k), h * (0.995 - k * 0.8)); x.stroke(); }
  });
  // ── 護肩下瓣 (u 0 內緣→1 金邊, v 0 上→1 尖) ──
  clip(R.flap, (w, h) => {
    x.fillStyle = PAL.white; x.fillRect(-8, -8, w + 16, h + 16); x.fillStyle = 'rgba(150,147,196,.52)'; x.beginPath(); for (const [pts, a, b] of [[[[0.0, 0.10], [0.05, 0.5], [0.10, 1.05]], 150, 130], [[[0.06, 0.42], [0.36, 0.40], [0.66, 0.30]], 42, 0], [[[0.10, 0.52], [0.42, 0.62], [0.72, 0.78]], 52, 0], [[[0.12, 0.70], [0.40, 0.84], [0.60, 1.0]], 60, 20]]) brush(x, pts.map(([p, q]) => [p * w, q * h]), (t) => lerp(a, b, t), true); x.fill();
    x.fillStyle = 'rgba(148,146,190,.30)'; x.fillRect(-8, -8, w + 16, h * 0.16); x.fillStyle = PAL.thread; x.fillRect(w * 0.80, 0, w * 0.014, h);
  });
  // ── 袖束帶（v 0 內→1 外） ──
  clip(R.cuff, (w, h) => { x.fillStyle = vg(0, h * 0.62, [[0, PAL.navyDeep], [0.45, '#494b76'], [1, PAL.navyDeep]]); x.fillRect(-8, -8, w + 16, h * 0.62 + 8); x.fillStyle = PAL.gold; x.fillRect(-8, h * 0.60, w + 16, h * 0.07); x.fillStyle = vg(h * 0.67, h, [[0, PAL.teal], [0.3, PAL.tealLight], [0.8, '#78b2b5'], [1, PAL.teal]]); x.fillRect(-8, h * 0.67, w + 16, h * 0.33 + 8); });
  // ── 護腕（u 環向 0=手背, v 沿手臂 0→1 手端） ──
  clip(R.bracer, (w, h) => {
    x.fillStyle = vg(0, h, [[0, PAL.navyDeep], [0.3, PAL.navy], [0.75, '#44466f'], [1, PAL.navy]]); x.fillRect(-8, -8, w + 16, h + 16);
    x.fillStyle = 'rgba(120,124,176,.35)'; for (const c of [0.17, 0.83]) x.fillRect(w * (c - 0.035), 0, w * 0.05, h); // 緞面高光帶
    const VX = (X) => (X - 0.352) / 0.19 * h; // 世界 x → 畫布 y（u 環向約 0.155m、v 0.19m，比例需補正）
    x.strokeStyle = 'rgba(128,132,184,.75)'; x.lineWidth = 3; for (let k = 0; k < 6; k++) { x.save(); x.translate(w * (k + 0.5) / 6, VX(0.4235)); x.scale(1, 0.41); motif.ruyi(x, 0, 0, 118); x.restore(); }
    for (const c of [0, 1]) { const X = (q) => w * c + (c ? -1 : 1) * q * w; // 手背金環兩側的尖飾
      for (const [a, b, k] of [[0.4425, 0.4270, 0.075], [0.4575, 0.4850, 0.085]]) { x.beginPath(); x.moveTo(X(-0.01), VX(b)); x.quadraticCurveTo(X(k * 0.35), VX(lerp(b, a, 0.75)), X(k), VX(a)); x.lineTo(X(-0.01), VX(a)); x.closePath(); x.fillStyle = '#8d8fbe'; x.fill(); x.strokeStyle = PAL.gold; x.lineWidth = 7; x.stroke(); } }
    x.strokeStyle = PAL.gold; x.lineWidth = 6; x.beginPath(); for (let i = 0; i <= 80; i++) { const u = i / 80, X = BRX(u) - 0.0065; i ? x.lineTo(u * w, VX(X)) : x.moveTo(u * w, VX(X)); } x.stroke();
  });
  clip(R.cord, (w, h) => { x.fillStyle = PAL.tealLight; x.fillRect(-8, -8, w + 16, h + 16); x.fillStyle = PAL.teal; x.fillRect(-8, -8, w + 16, h * 0.2 + 8); x.fillRect(-8, h * 0.8, w + 16, h * 0.2 + 8); });
  clip(R.tassel, (w, h) => { x.fillStyle = vg(0, h, [[0, '#e4cb95'], [0.22, '#e2d2a8'], [0.5, '#9fc9c6'], [0.8, '#5b9aa1'], [1, '#3f7c88']]); x.fillRect(-8, -8, w + 16, h + 16); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(40,60,90,${i % 2 ? 0.13 : 0.03})`; x.fillRect(i * w / 40, 0, w / 90, h); } });
  clip(R.fold, (w, h) => { x.fillStyle = hg(0, w, [[0, PAL.teal], [0.10, '#8cc3c4'], [0.62, '#7fb8bb'], [0.66, '#64a2a8'], [1, '#5b9aa1']]); x.fillRect(-8, -8, w + 16, h + 16); });
}
function paintMask(x, W, H) {
  x.fillStyle = '#00ff00'; x.fillRect(0, 0, W, H); const [, , , h] = R.sleeve; x.fillStyle = '#ffff00'; x.fillRect(TX(0.3565), TY(1.331), TX(0.3712) - TX(0.3565), h);
  x.fillRect(R.wing[0] - 8, R.wing[1] + R.wing[3] * 0.36, R.wing[2] + 16, R.wing[3] * 0.10); x.fillRect(R.cuff[0] - 8, R.cuff[1] + R.cuff[3] * 0.60, R.cuff[2] + 16, R.cuff[3] * 0.07);
}

/* ───────────────────────── 建置 ───────────────────────── */
/** ctx.only==='hands'：只建手（骨骼＋皮膚，屬於身體，各套衣服共用）；否則只建衣袖、護腕、護肩（需先有手） */
export async function build(ctx) {
  const { rest } = ctx; // 讓出畫面：做滿幾毫秒就等下一幀（見 character.js）
  const { rig, anat, kit, toon, canvasTex, PAL, motif, mixW, skinLattice, skinChain } = ctx;
  const LOW = '-.018 * smoothstep(1.04, .94, vO.y)'; // 垂下的袖身深度略往前：靠近裙側時，裡面的藏青褶裙不會穿出袖面
  const front = `{ vec4 q2 = projectionMatrix * (pView + vec4(0., 0., .018 * smoothstep(1.04, .94, vO.y), 0.)); gl_Position.z = q2.z / q2.w * gl_Position.w; }`, gold = toon({ name: 'arms_gold', kind: 'metal', color: PAL.gold, hook: { vmain: front } }), jade = toon({ name: 'arms_jade', kind: 'jade', color: PAL.jade, hook: { vmain: front } });
  const skin = toon({ name: 'arms_skin', kind: 'skin', color: PAL.skin, soft: 0.085, recv: 0.45 });
  // 手肘折起時布片局部會被蒙皮「翻面」（行列式 < 0）：雙面繪製＋修正法線，描邊同時收掉，外觀維持正確
  // 真實法線（蒙皮後）背對鏡頭的那一面，深度往後退 → 布層極近或翻面時，永遠是「朝外的袖面／朝內的襯裡」被看見
  const FLIP = (k0, k1) => '{ float bz = dot(vN, cameraPosition - vW) < 0. ? ' + k1 + ' : ' + k0 + '; bz += ' + LOW + '; vec4 q2 = projectionMatrix * (pView - vec4(0., 0., bz, 0.)); gl_Position.z = q2.z / q2.w * gl_Position.w; }\n#ifdef GX_SKIN\n if (determinant(mat3(mBone)) < 0.) vN = -vN;\n#endif\n';
  const noFlipLine = (m) => { const o = outlineMaterial(m); if (!o.vertexShader.includes('determinant')) o.vertexShader = o.vertexShader.replace('* uW * aOutline;', '* uW * aOutline;\n#ifdef GX_SKIN\n w *= smoothstep(.12, .45, determinant(mat3(mBone)));\n#endif\n').replace('mv.z -= ', 'mv.z -= (abs(aOutline - .9) < .02 ? .020 : 0.) + '); }; // aOutline=.9 為袖面專用：描邊殼退到襯裡之後，從袖口往內看不到黑片
  const cloth = toon({ name: 'arms_cloth', side: GX.DoubleSide, hook: { vmain: FLIP('.022 * smoothstep(.9978, .9968, vShade)' /* 護腕藏在袖內的一端略退 */, '(vShade > .999 ? .012 : 0.)' /* 翻邊、內層（shade .998）不退，永遠蓋住藏青邊 */) }, kind: 'silk', map: canvasTex(AT, AT, (x, w, h) => paintMap(x, w, h, { PAL, motif })), mask: canvasTex(AT / 2, AT / 2, (x) => { x.scale(0.5, 0.5); paintMask(x, AT, AT); }, { srgb: false }) });
  const lining = toon({ name: 'arms_lining', kind: 'silk', map: cloth.uniforms.uMap.value, shade: '#dde5ee', shade2: '#c3d0e0', recv: 0.35, spec: '#000000', rim: 0.15, lineW: 0, side: GX.DoubleSide, hook: { vmain: FLIP('.010 * smoothstep(.0, .05, 1. - vShade)' /* 深處的襯裡一律略退 */, '.016') } });
  noFlipLine(cloth); noFlipLine(gold);
  const S = makeSleeve(anat);
  /** 左右各加一份 */
  const both = (g, mat, o0) => { let o = o0; if (typeof o.skin === 'function') { const f = o.skin, M = []; o = { ...o, skin: (p, i, t) => (M[i] ||= f(p, i, t)) }; } rig.add(g, mat, o); rig.add(kit.mirrorX(g), mat, { ...o, skin: kit.mirrorSkin(o.skin), color: typeof o.color === 'function' ? (p, i, t) => o.color([-p[0], p[1], p[2]], i, t) : o.color, shade: typeof o.shade === 'function' ? (p, i, t, n) => o.shade([-p[0], p[1], p[2]], i, t, n) : o.shade }); };

  const mx = (p, s) => [p[0] * s, p[1], p[2]], chains = {}, tas = {};
  if (ctx.only === 'hands') { for (const [s, m] of [['L_', 1], ['R_', -1]]) for (const n of FN) { let p = s + 'hand'; for (let i = 0; i < 3; i++) { rig.bone(s + n + (i + 1), p, mx(FINGERS[n].j[i], m)); p = s + n + (i + 1); } } await hands(); return { fingers: FN }; }
  /* 袖鏈（左右） */
  const CX = [0.236, 0.290, 0.345, 0.396], CB = CX.map((x) => YB((x - 0.2267) / 0.173)), Y0 = 1.315;
  for (const [s, m] of [['L_', 1], ['R_', -1]]) {
    chains[s] = CX.map((x, k) => rig.chain(`${s}sleeve${k}`, s + (k < 2 ? 'upperArm' : 'forearm'), Array.from({ length: 6 }, (_, i) => mx([x, lerp(Y0, CB[k], i / 5), CZ], m)), { lattice: s + 'sleeve', order: k, stiffness: 0.10, damping: 0.16, gravity: 1, radius: 0.016, wind: 1, collide: true, ignore: [s + 'upperArm', s + 'forearm'] }));
    tas[s] = rig.chain(`${s}sleeveTassel`, chains[s][3].bones[4], [[0.3690, 0.7080], [0.3690, 0.6640], [0.3690, 0.6180], [0.3690, 0.5720]].map((p) => mx([p[0], p[1], (S.zAt(0.369, 0.712, 0.83, 1) + S.zAt(0.369, 0.712, 0.83, -1)) / 2], m)), { stiffness: 0.05, damping: 0.12, radius: 0.012, collide: true, ignore: [s + 'upperArm', s + 'forearm'] });
  }
  /* 袖子蒙皮：手臂附近跟骨、往下混入垂鏈 */
  const armW = (p) => { const k = smooth(0.310, 0.360, p[0]); /* 與 bodyWeights 的手肘一致 */ return [['L_upperArm', 1 - k], ['L_forearm', k]].filter((q) => q[1] > 0); };
  const uC = pl(CX.map((x, i) => [x, i / 3])), lat = skinLattice(chains.L_, (p) => uC(p[0]), (p) => (Y0 - p[1]) / (Y0 - pl(CX.map((x, i) => [x, CB[i]]))(p[0])));
  const sleeveSkin = (p, i, uv) => { const k = smooth(1.300, 1.160, p[1]) /* 套住手臂的圓環完全跟骨，往下很長一段才交給垂鏈 → 不折角 */; if (k <= 0) return armW(p); const w = mixW(armW(p), lat(p, i, uv), k).sort((a, b) => b[1] - a[1]), c = w[4]?.[1] || 0 /* 減去第五大者 → 截到四骨仍連續 */, r = w.slice(0, 4).map(([b, q]) => [b, q - c]), t = r.reduce((a, b) => a + b[1], 0); return r.map(([b, q]) => [b, q / t]); };

  // 肘部皮膚：只為了從袖口往裡看時手臂不斷開。折肘時袖布會貼進手臂 → 深度往後退，永遠讓外側袖面蓋住（獨立材質，共用的手部不受影響）
  const elbow = toon({ name: 'arms_elbow', kind: 'skin', color: PAL.skin, soft: 0.085, recv: 0.45, hook: { vmain: BACK('.026') } });
  both(kit.grid((u, v) => { const x = lerp(0.296, 0.380, v), [cy, cz, ry, rz] = anat.armAt(x), a = u * Math.PI * 2, k = lerp(1, 0.86, smooth(0, 0.4, v)); /* 內端套進上臂皮膚，兩段之間不留縫 */ return [x, cy + Math.cos(a) * ry * k, cz + Math.sin(a) * rz * k]; }, 10, 3, { closedU: true }), elbow, { skin: 'body', outline: false, name: 'arms_elbow' });
  await bracer(); await rest(); await sleeve(); await rest(); shoulder(); await rest(); tassel();
  return { chains: { L: chains.L_.map((c) => c.name), R: chains.R_.map((c) => c.name) }, fingers: FN };

  async function hands() {
    const tint = (p) => { let k = 0; for (const n of FN) { const f = FINGERS[n]; k = Math.max(k, 0.85 * smooth(0.012, 0.002, Math.hypot(...sub(p, f.j[3])))); if (n !== 'thumb') k = Math.max(k, 0.20 * smooth(0.0085, 0.002, Math.hypot(...sub(p, add(f.j[0], [0, 1, 0], 0.005)))), 0.16 * smooth(0.0065, 0.002, Math.hypot(...sub(p, add(f.j[1], [0, 1, 0], 0.004))))); } return [1, lerp(1, 0.80, k), lerp(1, 0.76, k)]; };
    const ao = (p, i, t, n) => 1 - 0.07 * smooth(-0.2, -0.9, n[1]) * smooth(0.50, 0.53, p[0]); // 掌心遮蔽
    const o = { skin: (p) => handWeights(p), color: tint, shade: ao, name: 'arms_skin', outlineScale: 0.8 };
    both(await kit.fromSDFLazy(rest, palmStubSDF, [[0.450, 1.280, -0.050], [0.580, 1.348, 0.036]], 0.0053, { normalEps: 0.0016 }), skin, o);
    // 手指：沿指骨放樣，截面由內往外打到「掌＋指」融合曲面，與掌部同一等值面 → 無接縫
    await rest();
    for (const n of FN) {
      await rest();
      const f = FINGERS[n], k0 = n === 'thumb' ? 1 : 0, J = f.j.slice(k0), d0 = norm(sub(J[1], J[0])), dl = norm(sub(f.j[3], f.j[2])), F = (p) => joinSDF(palmSDF(p), fingerSDF(p, f), n);
      const c = kit.curve([add(J[0], d0, -0.004), ...J]), nu = 8, nv = 14, VC = 10 / 14, refUp = n === 'thumb' ? [0.25, 0.75, 0.62] : [0, 1, 0];
      const g = kit.grid((u, v) => {
        const cap = Math.max(0, (v - VC) / (1 - VC)), tt = Math.min(v / VC, 1), p0 = c(tt), T = c.tangent(tt).normalize().toArray(), B = norm(cross(refUp, T)), U = cross(T, B), a = u * Math.PI * 2;
        let d = add(add([0, 0, 0], B, Math.cos(a)), U, Math.sin(a)); if (cap > 0) { const e = Math.min(cap, 0.985) * Math.PI / 2; d = add(d.map((q) => q * Math.cos(e)), dl, Math.sin(e)); }
        const o = p0.toArray(), lim = cap > 0 ? 0.02 : 0.0105; let s = 0; for (let i = 0; i < 14; i++) { const q = F(add(o, d, s)); if (q > -1e-5) break; s = Math.min(s - q, lim); } return add(o, d, s);
      }, nu, nv, { closedU: true });
      const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) N.setXYZ(i, ...anat.grad(F, [P.getX(i), P.getY(i), P.getZ(i)], 0.0014).n);
      both(g, skin, o);
      // 指甲：貼在末節背面的弧片
      const L = n === 'pinky' ? 0.0070 : 0.0082, w = f.r[3] * 1.22; let up = norm(refUp); up = norm(add(up, dl, -dot(up, dl))); const sd = cross(up, dl);
      const nail = kit.grid((u, v) => { const s = u * 2 - 1, e = 1 - 0.55 * Math.pow(Math.abs(v * 2 - 1), 3.2), o = add(add(f.j[3], dl, -0.0050 + L * v), sd, s * w * e); let h = 0.0085; for (let i = 0; i < 12; i++) { const q = F(add(o, up, h)); if (q < 1e-5) break; h -= q; } return add(o, up, Math.max(h, -0.001) + 0.00035); }, 3, 4, { flip: true });
      both(nail, skin, { skin: `L_${n}3`, color: () => [1.0, 0.80, 0.80], outlineScale: 0, name: 'arms_nail' });
    }
  }

  async function bracer() {
    const f = (p) => smin(anat.armSDF(p), palmSDF(p), 0.008), xe = BRX;
    const F = (u, v) => { const a = u * Math.PI * 2, x = lerp(0.374, xe(u), v), [cy, cz] = anat.armAt(Math.min(x, 0.5)), d = [0, Math.cos(a), Math.sin(a)], lift = 0.0016 * smooth(0.75, 1, v) * smooth(0.505, 0.53, x), q = anat.hit([x, cy + d[1] * 0.05, cz + d[2] * 0.05], [0, -d[1], -d[2]], 0.0036, f, 0.05); return q ? [q.p[0], q.p[1] + lift, q.p[2]] : [x, cy + d[1] * 0.02, cz + d[2] * 0.02]; };
    const skinB = (p) => { const h = wristK(p[0]); return [['L_forearm', 1 - h], ['L_hand', h]].filter((e) => e[1] > 0); }, nrm = (u) => [0, Math.cos(u * Math.PI * 2), Math.sin(u * Math.PI * 2)];
    const g = kit.grid(F, 28, 7, { closedU: true }), U = g.attributes.uv, P0 = g.attributes.position; for (let i = 0; i < U.count; i++) U.setXY(i, ...at(R.bracer, U.getX(i), (P0.getX(i) - 0.352) / 0.19));
    both(g, cloth, { skin: skinB, shade: (p) => lerp(0.9965, 1, smooth(0.378, 0.394, Math.abs(p[0]))) });
    // 手端金滾邊、腕部金環
    const ring = (vf, n, off) => Array.from({ length: n }, (_, i) => { const u = i / n; return { p: add(F(u, vf(u)), nrm(u), off), n: nrm(u) }; }), vb = (x) => (u) => (x - 0.374) / (xe(u) - 0.374);
    both(kit.piping(ring(() => 1, 36, 0), (t) => 0.0025 - 0.0008 * smooth(0.06, 0, Math.min(t, 1 - t)), 0.0021, { closed: true, segs: 40, radial: 4 }), gold, { skin: skinB });
    both(kit.piping(ring(vb(0.4500), 24, 0.0006), 0.0031, 0.0019, { closed: true, segs: 26, radial: 4 }), gold, { skin: skinB });
    both(kit.piping(ring(vb(0.4405), 24, 0.0002), 0.0010, 0.0011, { closed: true, segs: 24, radial: 3 }), gold, { skin: skinB });
    // 金環上的菱形飾＋玉粒（前上、後上）
    for (const u of [0.125, 0.875]) { const n = nrm(u), p = add(F(u, vb(0.450)(u)), n, 0.0022); both(kit.place(kit.plate([[0, 0.0066], [0.0085, 0], [0, -0.0066], [-0.0085, 0]], 0.0026, 0.0008, { bevelSegments: 1 }), p, n), gold, { skin: 'L_forearm' }); both(kit.xf(new GX.SphereGeometry(0.0026, 7, 4), { p: add(p, n, 0.0012) }), jade, { skin: 'L_forearm' }); }
  }

  /** 袖面取樣網格：ks 環向整數列、cols 個 (k)->{p,b}（p 位置、b 蒙皮基準點）；同一列的各層權重相同 */
  function sheet(ks, cols, uv, { flip = false, normals = null } = {}) {
    const B = [], nu = ks.length - 1, nv = cols.length - 1, g = kit.grid((u, v) => { const q = cols[Math.round(v * nv)](ks[Math.round(u * nu)], Math.round(u * nu)); B.push(q.b || q.p); return q.p; }, nu, nv, { closedU: ks.length === 2 * HU + 1, flip });
    const U = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < U.count; i++) U.setXY(i, ...uv([P.getX(i), P.getY(i), P.getZ(i)], i % (nu + 1), Math.floor(i / (nu + 1))));
    if (normals) for (let i = 0; i < U.count; i++) g.attributes.normal.setXYZ(i, ...normals(ks[i % (nu + 1)], Math.floor(i / (nu + 1))));
    return [g, (p, i) => sleeveSkin(B[i])];
  }
  async function sleeve() {
    const xy = (p) => [(p[0] - SL.x0) / (SL.x1 - SL.x0), (SL.y1 - p[1]) / (SL.y1 - SL.y0)], range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    const ALL = range(-HU, HU), VG = new Map(ALL.map((k) => [k, S.vX(k, 0.3640)])), VF = new Map(ALL.map((k) => [k, S.vX(k, 0.3728)]));
    // 欄位：內側→金線→翻邊起點→袖口，金線與翻邊沿著固定的 x
    const VC = [...[0, 0.16, 0.30, 0.43, 0.56, 0.69, 0.84].map((a) => (k) => a * VG.get(k)), (k) => VG.get(k), (k) => VF.get(k), (k) => (1 + VF.get(k)) / 2, () => 1];
    const lift = (k, v, off) => { const b = S.pt(k, v); return { p: add(b, S.nK(k, v), off), b }; };
    // 1) 袖面（單層；內側由內襯封閉）
    const [g0, s0] = sheet(ALL, VC.map((v) => (k) => ({ p: S.pt(k, v(k)) })), (p) => at(R.sleeve, ...xy(p)), { normals: (k, j) => S.nK(k, VC[j](k)) }); both(g0, cloth, { skin: s0, name: 'arms_cloth', outlineScale: 0.9 });
    // 2) 內襯：袖口 → 深處，往內縮；深處前後片相接
    const W = [0, 0.07, 0.15, 0.20, 0.45, 0.66, 0.86, 1], IV = [10, 9, 8, 7, 5, 3, 1, 0].map((i) => VC[i]), inn = (vk, j) => (k) => { const v = vk(k), b = S.pt(k, v), n = S.nK(k, v), d = [0.0010, 0.0028, 0.0034, 0.0038, 0.0058, 0.0062, 0.0050, 0.0030][j], p = add(b, n, -d), sd = k >= 0 ? 1 : -1, c = (S.zAt(b[0], b[1], S.vOf(b[0], b[1]), 1) + S.zAt(b[0], b[1], S.vOf(b[0], b[1]), -1)) / 2; if ((p[2] - c) * sd < 0) p[2] = c; return { p, b }; };
    await rest();
    const [g1, s1] = sheet(ALL, IV.map(inn), (p, i, j) => at(R.lining, W[j], xy(p)[1])); both(g1, lining, { skin: s1, name: 'arms_lining', cast: false, outlineScale: 0, shade: (p, i) => lerp(1, 0.90, smooth(0.1, 0.9, W[Math.floor(i / (2 * HU + 1))])) });
    // 3) 袖口金色滾邊：整圈
    const loopStrip = (ks, v, sec, uvR) => sheet(ks, sec.map(([a, h]) => (k) => { const v0 = v(k), b = S.pt(k, v0), n = S.nK(k, v0), q = S.pt(k, Math.max(0, v0 - 0.05)), t = sub(b, q), T = norm(add(t, n, -dot(t, n))); return { p: add(add(b, T, a), n, h), b }; }), () => at(R.cord, 0.5, 0.5));
    { const [g, sk] = loopStrip(ALL, () => 1, [[-0.0030, -0.0014], [-0.0026, 0.0012], [0.0008, 0.0019], [0.0024, -0.0004], [0.0004, -0.0026], [-0.0030, -0.0024]]); both(g, gold, { skin: sk }); }
    // 4) 藏青邊內側的金線：前片 → 繞過袖底 → 後片
    const low = (y) => range(-HU, HU).filter((k) => k >= 0 && S.pt(k, 0.8)[1] < y); // 前片由上往下
    const down = low(1.332), wrap = [...down, ...down.slice(0, -1).reverse().map((k) => -k)];
    { const [g, sk] = loopStrip(wrap, (k) => VG.get(k), [[-0.0066, -0.0004], [-0.0046, 0.0022], [0.0046, 0.0022], [0.0066, -0.0004]]); both(tilt(g), gold, { skin: sk }); }
    // 5) 袖口青色翻邊：蓋住藏青邊上段並包過袖口，下端斜切
    const K = low(9).filter((k) => S.pt(k, 0.9)[1] > 1.150).pop() + 1, FS = [[(k) => VF.get(k), 0, 0.0002], [(k) => VF.get(k) + 0.004, 0, 0.0036], [(k) => (1 + VF.get(k)) / 2, 0, 0.0042], [() => 1, 0.0026, 0.0034], [() => 1, 0.0044, -0.0006], [() => 1, 0.0010, -0.0040], [() => 0.94, 0, -0.0036]], YE = [1.142, 1.141, 1.127, 1.112, 1.112, 1.112, 1.112];
    const cut = (k, v, y) => { const b = S.pt(k, v); if (Math.abs(k) < K) return { b, n: S.nK(k, v) }; const q = S.on(Math.min(b[0], 0.3990), y, Math.sign(k), 0); return { b: q.p, n: q.n }; };
    const [g2, s2] = sheet(range(-K, K), FS.map(([v, dx, off], j) => (k) => { const { b, n } = cut(k, v(k), YE[j]), p = add(b, n, Math.abs(k) === K && j > 4 ? -0.0008 : off); p[0] += dx; return { p, b }; }), (p, i, j) => at(R.fold, [0, 0.06, 0.5, 0.9, 1, 1, 1][j], 0.5)); both(g2, cloth, { skin: s2, name: 'arms_cloth', shade: 0.998 });
    // 6) 內層青襯：由袖口內露出一段，往下收尖
    const xo = cr([[1.05, 0.386], [1.116, 0.3985], [1.20, 0.4095], [1.262, 0.4155], [1.290, 0.4140], [1.315, 0.4070], [1.332, 0.4000], [1.38, 0.3990]]), K2 = low(9).filter((k) => S.pt(k, 0.9)[1] > 1.085).pop() + 1;
    const LP = [[0.90, 0, -0.0012], [1, 0, -0.0078], [1, 1, -0.0070]], lu = 2 * K2, lip = (u, v) => { const k = Math.round(u * lu) - K2, [v0, e, off] = LP[Math.round(v * 2)]; let b = S.pt(k, v0), n = S.nK(k, v0); if (Math.abs(k) === K2) return add(b, n, -0.0012); const p = add(b, n, off + 0.0026 * smooth(1.262, 1.300, b[1]) /* 圓環段貼近袖口，避開護腕 */); if (e) p[0] = Math.max(xo(b[1]), 0.388); return p; }; /* 末列收進內襯 → 尖尾，無硬邊 */
    both(reUV(kit.shell(lip, lu, 2, { thickness: 0.0010 }), lu, 2, (u, v, inner, p) => at(R.lining, inner ? 0.3 : 0.0, xy(p)[1])), cloth, { shade: 0.998, skin: (p) => sleeveSkin([Math.min(p[0], 0.3985), p[1], p[2]]), outlineScale: (p) => (p[0] < 0.4005 ? 0.03 : 0.6) });
    // 7) 金線頂端捲雲＋雲葉
    await rest();
    for (const sd of [1, -1]) {
      const cl = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = -0.15 + t * Math.PI * 2 * 1.2, r = lerp(0.0150, 0.0024, Math.pow(t, 0.75)); cl.push(S.on(0.3535 + Math.cos(a) * r, 1.3190 + Math.sin(a) * r * 1.05, sd, 0.0028)); }
      both(kit.piping(cl, (t) => lerp(0.0046, 0.0028, t), 0.0022, { segs: 24, radial: 4 }), gold, { skin: sleeveSkin });
      for (const [pts, w] of [[[[0.3440, 1.3345], [0.3330, 1.3385], [0.3200, 1.3420], [0.3040, 1.3480]], 0.0060], [[[0.3400, 1.3230], [0.3310, 1.3255], [0.3240, 1.3310], [0.3170, 1.3365]], 0.0042]]) { const P = pts.map(([a, b]) => S.on(a, b, sd, 0.0022)); both(kit.strand(kit.curve(P.map((q) => q.p)), { width: (t) => w * Math.sin(Math.PI * Math.pow(clamp(t * 0.97 + 0.03), 0.7)), thick: (t) => 0.0018 * Math.sin(Math.PI * clamp(t, 0.04, 0.96)) + 0.0004, out: P[1].n, segs: 7, radial: 5, ridge: 0.6 }), gold, { skin: sleeveSkin }); }
    }
  }

  function shoulder() {
    const up = 'L_upperArm', ZF = [(g) => g, mirrorZ], topA = (x) => { const [cy, , ry] = anat.armAt(x); return cy + ry; };
    const inUV = at(R.bracer, 0.3, 0.1), gridUV = (g, rect) => { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, ...at(rect, U.getX(i), U.getY(i))); return g; };
    // 1) 肩翼：前 → 頂尖 → 後；內緣藏青高高翹起、外緣收到金花下
    const wing = (u, t) => {
      const s = u * 2 - 1, a = Math.abs(s), sd = s < 0 ? 1 : -1;
      const I = [lerp(0.1680, 0.1535, Math.sin(Math.min(a / 0.6, 1) * Math.PI / 2)) + 0.008 * smooth(0.6, 1, a), 1.4030 - 0.087 * Math.pow(a, 1.22), 0.0495 * Math.pow(Math.sin(a * Math.PI / 2), 0.78)];
      const b = a * 1.72, rO = 0.0415, O = [0.2130 - 0.018 * smooth(0.45, 1, a), topA(0.212) + 0.0095 - rO * (1 - Math.cos(b)), (rO + 0.0045) * Math.sin(b)], bow = -0.0050 * Math.sin(Math.PI * t);
      return [lerp(I[0], O[0], t), lerp(I[1], O[1], t) + bow * (1 - a), CZ + sd * (lerp(I[2], O[2], t) + bow * a * 0.5)];
    };
    const wu = 24, wv = 4; both(reUV(kit.shell(wing, wu, wv, { thickness: 0.0024, flip: true }), wu, wv, (u, v, inner) => (inner ? inUV : at(R.wing, u, v))), cloth, { skin: up });
    // 2) 藏青＋青邊束帶（斜環）
    const cuff = (u, v) => { const a = u * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), top = (1 + c) / 2, x = lerp(0.1480, 0.1790, top) + 0.0310 * v - 0.004 * (1 - top) * v, k = 1 + 0.045 * Math.sin(Math.PI * v) + 0.03 * v; return [x, lerp(1.3265, 1.3290, v) + c * lerp(0.0480, 0.0420, top) * k, CZ + sn * 0.0425 * k]; };
    both(gridUV(kit.grid(cuff, 26, 3, { closedU: true }), R.cuff), cloth, { skin: up });
    both(kit.piping(Array.from({ length: 28 }, (_, i) => { const u = i / 28, a = u * Math.PI * 2; return { p: cuff(u, 0), n: [0, Math.cos(a), Math.sin(a)] }; }), 0.0012, 0.0016, { closed: true, segs: 28, radial: 3 }), gold, { skin: up });
    // 3) 下瓣：披在袖上的弧形花瓣，前後各一，內緣相接
    const xa = cr([[1.186, 0.2165], [1.200, 0.2270], [1.220, 0.2375], [1.245, 0.2470], [1.270, 0.2520], [1.295, 0.2530], [1.318, 0.2490], [1.336, 0.2420]]), xi = cr([[1.186, 0.2150], [1.267, 0.1715], [1.285, 0.1760], [1.336, 0.1900]]);
    const flap = (u, v) => { const y = lerp(1.336, 1.186, Math.pow(v, 0.92)), x = lerp(xi(y), xa(y), u), z = S.zAt(Math.max(x, XIN(y) + 0.001), y, S.vOf(Math.max(x, XIN(y) + 0.001), y), 1, 0), seam = smooth(1.294, 1.262, y), r = lerp(1, Math.sqrt(1 - (1 - Math.min(u / 0.35, 1)) ** 2), seam); return [x, y, CZ + (z - CZ + lerp(0.0015, 0.0072 + 0.0045 * u * u, smooth(1.332, 1.300, y)) * lerp(0.22, 1, smooth(1.184, 1.232, y))) * r]; };
    const lu = 6, lv = 9, fg = reUV(kit.shell(flap, lu, lv, { thickness: 0.0022, flip: true }), lu, lv, (u, v, inner) => (inner ? at(R.lining, 0.5, 0.15) : at(R.flap, u, v)));
    const rim = tilt(kit.piping(edge(flap, (t) => [1, t * 0.99], 20).map((q) => ({ p: q.p, n: norm([q.n[0] * Math.sign(q.n[2]) * 0.6, 0, Math.abs(q.n[2])]) })), (t) => 0.0052 * (1 - 0.6 * smooth(0.88, 1, t)), 0.0022, { segs: 24, radial: 4 }));
    // 4) 上瓣：跨在手臂上的鞍形花瓣，尖端朝手
    const al = (s) => (1.45 + 0.55 * smooth(0, 0.42, s)) * Math.pow(Math.max(0, 1 - Math.pow(s, 4.0)), 0.62), sad = (u, s) => { const x = lerp(0.1960, 0.3160, s), a = -(u * 2 - 1) * al(s), rr = 0.0435, c = topA(x) + 0.0072 + 0.0085 * smooth(0.55, 1, s) - rr; return [x, c + Math.cos(a) * rr, CZ + Math.sin(a) * (rr + 0.0020)]; };
    const sv = (v) => 1 - Math.pow(1 - v, 1.9), sg = kit.grid((u, v) => sad(u, sv(v)), 18, 9, { flip: true }), sU = sg.attributes.uv; for (let i = 0; i < sU.count; i++) sU.setXY(i, ...at(R.petal, sU.getX(i), sv(sU.getY(i)))); // 尖端取樣加密
    both(sg, cloth, { skin: armW });
    const sr = Array.from({ length: 41 }, (_, i) => { const t = i / 40, w = t < 0.5 ? t * 2 : (1 - t) * 2, v = 1 - Math.pow(1 - w, 2.2) * 0.999 - 0.0005, u = t < 0.5 ? 0 : 1, p = sad(u, v), n = norm([0.25 * v, p[1] - 1.324, p[2] - CZ]); return { p: add(p, n, 0.0004), n }; });
    both(tilt(kit.piping(sr, 0.0044, 0.0021, { segs: 40, radial: 4 }), 0.2), gold, { skin: armW });
    // 5) 金花結＋飛葉、青繩環與垂帶（前後對稱）
    const fnN = norm([0.02, 0.62, 1]), fp = [0.2150, 1.3580, CZ + 0.0395], flower = [];
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI / 2; flower.push(kit.xf(new GX.SphereGeometry(1, 7, 4), { p: [Math.cos(a) * 0.0088, Math.sin(a) * 0.0088, 0], r: [0, 0, a], s: [0.0066, 0.0062, 0.0036] })); }
    flower.push(kit.xf(new GX.TorusGeometry(0.0046, 0.0013, 3, 8), { p: [0, 0, 0.0034] }));
    const leaf = (pts, w) => kit.strand(pts, { width: (t) => w * Math.pow(Math.sin(Math.PI * clamp(t, 0.02, 0.985)), 0.7), thick: (t) => 0.0026 * Math.sin(Math.PI * clamp(t, 0.05, 0.97)) + 0.0003, out: [0, 0, 1], segs: 7, radial: 5, ridge: 0.7 });
    flower.push(leaf([[-0.004, 0.008, 0], [-0.0085, 0.017, 0.002], [-0.0150, 0.0275, 0.003]], 0.0046), leaf([[0.006, 0.007, 0], [0.018, 0.0150, 0.001], [0.0330, 0.0155, -0.002]], 0.0046), leaf([[0.001, 0.010, -0.001], [0.0065, 0.0190, 0.0], [0.0140, 0.0260, 0]], 0.0042));
    const fl = kit.place(kit.merge(flower), fp, fnN), core = kit.place(kit.xf(new GX.SphereGeometry(0.0034, 8, 5), { p: [0, 0, 0.0032] }), fp, fnN);
    const cordUV = (g) => { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) { const a = Math.abs(((U.getX(i) * 2) % 1) - 0.5) * 2; U.setXY(i, ...at(R.cord, 0.5, 0.5 + 0.45 * (1 - a))); } return g; };
    const lc = [0.2005, 1.3190, CZ + 0.0530], ln = norm([0, 0.10, 1]), lp = [[0.0095, 0.0230, -0.003], [0.0165, 0.0070, 0], [0.0145, -0.0100, 0.0008], [0.0020, -0.0185, 0.0010], [-0.0120, -0.0130, 0.0006], [-0.0155, 0.0020, 0], [-0.0050, 0.0185, -0.0016]].map((q) => ({ p: q, n: [0, 0, 1] }));
    const lace = cordUV(kit.place(kit.piping(lp, 0.0052, 0.0024, { closed: true, segs: 26, radial: 6 }), lc, ln));
    const band = cordUV(kit.piping([{ p: [0.1965, 1.3045, CZ + 0.0510], n: norm([0, -0.1, 1]) }, ...[0.355, 0.405, 0.455].map((u, i) => { const a = u * Math.PI * 2, n = norm([0.12, Math.cos(a), Math.sin(a)]); return { p: add(cuff(u, 0.88), n, [0.0044, 0.0030, 0.0020][i]), n }; })], (t) => 0.0060 - 0.0008 * smooth(0.8, 1, t), 0.0017, { segs: 10, radial: 6 }));
    for (const m of ZF) { both(m(fg), cloth, { skin: sleeveSkin }); both(m(rim), gold, { skin: sleeveSkin }); both(m(fl), gold, { skin: up }); both(m(core), jade, { skin: up }); both(m(lace), cloth, { skin: up }); both(m(band), cloth, { skin: up }); }
  }

  function tassel() {
    const c = tas.L_, [x, y, z] = [c.points[0].x, 0.7080, c.points[0].z], last = [[chains.L_[3].bones[4], 1]];
    const w = (p) => (p[1] > 0.7005 ? last : skinChain(c, (q) => (0.7005 - q[1]) / 0.13)(p, 0, [0, 0]));
    const gs = [kit.xf(new GX.TorusGeometry(0.0072, 0.0016, 4, 14), { p: [x, y - 0.0010, z], r: [0, 0.35, 0] }), kit.lathe([[0.0001, -0.0045], [0.0038, -0.0040], [0.0046, -0.0010], [0.0030, 0.0020], [0.0022, 0.0055], [0.0001, 0.0060]], [x, 0.6955, z], 8), kit.lathe([[0.0001, -0.010], [0.0056, -0.0095], [0.0062, -0.0050], [0.0046, -0.0025], [0.0050, 0.0002], [0.0030, 0.0025], [0.0001, 0.0030]], [x, 0.6680, z], 9)];
    both(kit.merge(gs), gold, { skin: w }); both(kit.xf(new GX.SphereGeometry(0.0112, 12, 8), { p: [x, 0.6815, z] }), jade, { skin: w });
    const len = 0.088, n = 7, th = kit.grid((u, v) => { const a = -u * Math.PI * 2, t = Math.min(v / 0.86, 1), end = v > 0.87, w = Math.cos(a * n), R0 = 0.0112 * lerp(0.62, 1.12, smooth(0, 0.6, t)) * (1 + 0.10 * w * smooth(0, 0.25, t)) * (end ? 0.02 : 1); return [x + Math.sin(a) * R0, 0.6605 - t * len + (end ? 0.004 : t > 0.99 ? 0.0025 * w : 0), z + Math.cos(a) * R0]; }, n * 4, 7, { closedU: true });
    const U = th.attributes.uv, P = th.attributes.position; for (let i = 0; i < U.count; i++) U.setXY(i, ...at(R.tassel, U.getX(i), clamp((0.6605 - P.getY(i)) / 0.09)));
    both(th, cloth, { skin: w });
  }
}
