// 素紗仙裙・上身（ref/4.png）：頸肩手臂皮膚、交領白內襯（她的左襟在上）、三層領緣、薄紗罩衫與垂地大袖、腕口小荷葉邊。
// 作法：身體部分由 bodySDF 產生共用底網格再裁片（各層只差外推量，永不互穿）；
//       大袖是「數圈控制環 → 樣條曲面」，內外兩層紗取自同一曲面、內層往內縮，蒙皮也相同，所以動起來也不會互穿。
import * as GX from '../gl/index.js';
import { outlineMaterial } from '../core/toon.js';
import { scope, tintGroup } from '../custom/tint.js';

const CZ = -0.020;          // 手臂中心 z
const X0 = 0.150;           // 紗衣身與袖子的接縫
const W_BAND = 0.0235;      // 領緣寬
const REF = 0.0060;         // 領緣參考面（離身體）
const SEAM_Z = -0.020;
const TAU = Math.PI * 2;

const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ───────── 貼圖配置 ───────── */
const TW = 0.36, TX = 0.18, TY = 1.095;                 // 衣身投影範圍（公尺）
const CW = 2048, CH = 1152, STRIP = 128;                 // 內襯貼圖：上 1024 = 正面|背面，下 128 = 領緣條
const uvF = (p) => [((p[0] + TX) / TW) * 0.5, (STRIP + ((p[1] - TY) / TW) * 1024) / CH];
const uvB = (p) => [0.5 + ((TX - p[0]) / TW) * 0.5, (STRIP + ((p[1] - TY) / TW) * 1024) / CH];
const uvBand = (l, s) => [clamp(l, 0.002, 0.998), (6 + clamp(s) * 116) / CH];
const SLV = 0.50, SLI = 0.80, BDX = 0.80;                  // 紗貼圖三欄：外層袖｜內層袖（u 環向 × v 沿臂）｜衣身
const uvS = (u, v, inner = 0) => [inner ? SLV + 0.003 + u * (SLI - SLV - 0.006) : 0.004 + u * (SLV - 0.008), clamp(v, 0.004, 0.996)];
const uvG = (p) => [BDX + 0.004 + Math.abs(Math.atan2(p[0], p[2] + 0.002)) / Math.PI * (1 - BDX - 0.010), clamp((p[1] - TY) / TW, 0.004, 0.996)]; // 衣身：繞身角度 × 高度（左右對稱）
/** 褶線座標：同一值 = 同一道褶。由袖山往袖口下角斜掃 */
const SWEEP = 0.34, foldW = (q, v) => v - SWEEP * Math.pow(q, 1.5);

/** 臂上直褶的相位：順著手臂走、略往袖底偏 */
const armFold = (u, v) => TAU * (u * 13 + 0.55 * v * Math.sin(TAU * u) + 0.10 * Math.sin(v * 9 + 3 * TAU * u));

/* ───────── 大袖曲面 ───────── */
/** 站點：[v, x, 環半徑y, 環半徑z, 底y, 底x, 前深, 後深, 前瓣(x,y), 後瓣(x,y)]；環以下依序 5 前瓣、6 底、7 後瓣 */
const ST = [
  // v     x      底y     底x     前深    後深    前瓣x   前瓣y   後瓣x   後瓣y
  [0.00, 0.150, 1.2885, 0.150, 0.030, -0.030, 0.150, 1.2940, 0.150, 1.2940],
  [0.16, 0.208, 1.2300, 0.211, 0.022, -0.042, 0.209, 1.2430, 0.211, 1.2400],
  [0.36, 0.284, 1.1150, 0.296, 0.020, -0.052, 0.289, 1.1330, 0.297, 1.1250],
  [0.56, 0.360, 0.9900, 0.390, 0.026, -0.064, 0.374, 1.0120, 0.396, 0.9980],
  [0.76, 0.430, 0.8850, 0.484, 0.036, -0.080, 0.450, 0.9100, 0.506, 0.8780],
  [0.90, 0.476, 0.8250, 0.552, 0.046, -0.094, 0.500, 0.8560, 0.592, 0.8040],
  [1.00, 0.500, 0.7900, 0.580, 0.052, -0.104, 0.520, 0.8300, 0.636, 0.7580],
];
const cr1 = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3); };

function makeSleeve(anat, off0) {
  // 每個站點一圈 12 個控制點
  const rings = ST.map(([v, x, yb, xb, zf, zb, xf, yf, xk, yk]) => {
    const [cy, , ry, rz] = anat.armAt(Math.min(x, 0.5)), loose = smooth(0.10, 0.9, v), air = smooth(0.0, 0.30, v) * (1 - 0.35 * smooth(0.6, 1, v)), Ry = ry + off0 + 0.0055 * loose + 0.0040 * air, Rz = rz + off0 + 0.0040 * loose + 0.0085 * air, e0 = off0 + 0.0075 * air; // air：袖子離開手臂的空隙 → 遠看有布的外形
    const ring = [0, 45, 90, 128, 150, 166, 180, 194, 210, 232, 270, 315].map((d) => { const a = d * Math.PI / 180; if (x < 0.22) { const u = [0, Math.cos(a), Math.sin(a)], q = anat.hit([x, cy + u[1] * 0.09, CZ + u[2] * 0.09], [0, -u[1], -u[2]], e0, anat.bodySDF, 0.09); if (q) return [x, q.p[1], q.p[2]]; } return [x, cy + Math.cos(a) * Ry, CZ + Math.sin(a) * Rz]; });
    const drop = cy - Ry - yb, w = smooth(0.0, 0.10, drop), yu = cy - Ry * 0.75, hang = ring.slice();
    const at = (k, xe, ye, z) => { const y = lerp(yu, ye, k); return [lerp(x, xe, k * (0.55 + 0.45 * k)), y, z]; };
    hang[3] = at(0.13, xf, yf, lerp(CZ + Rz * 0.86, zf, 0.25)); hang[4] = at(0.55, xf, yf, zf * 0.92); hang[5] = [xf, yf, zf];
    hang[6] = [xb, yb, (zf + zb) * 0.5];
    hang[7] = [xk, yk, zb]; hang[8] = at(0.55, xk, yk, lerp(CZ - Rz, zb, 0.72)); hang[9] = at(0.13, xk, yk, lerp(CZ - Rz * 0.86, zb, 0.22));
    return ring.map((p, i) => mix3(p, hang[i], w));
  });
  const V = ST.map((s) => s[0]), n = V.length;
  /** 樣條環面：u∈[0,1] 環向（0 頂、1/2 底）、v∈[0,1] */
  function base(u, v) {
    let k = 0; while (k < n - 2 && V[k + 1] < v) k++; const h = V[k + 1] - V[k], t = (v - V[k]) / h, t2 = t * t, t3 = t2 * t;
    const x = (((u % 1) + 1) % 1) * 12, i = Math.floor(x) % 12, f = x - Math.floor(x), o = [0, 0, 0];
    const R = (r, c) => { const g = rings[clamp(r, 0, n - 1)]; return cr1(g[(i + 11) % 12][c], g[i][c], g[(i + 1) % 12][c], g[(i + 2) % 12][c], f); };
    for (let c = 0; c < 3; c++) { const p1 = R(k, c), p2 = R(k + 1, c), m1 = k ? (p2 - R(k - 1, c)) / (V[k + 1] - V[k - 1]) * h : p2 - p1, m2 = k < n - 2 ? (R(k + 2, c) - p1) / (V[k + 2] - V[k]) * h : p2 - p1; o[c] = (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * p2 + (t3 - t2) * m2; }
    return o;
  }
  const nrm = (u, v) => { const a = 0.008, v0 = Math.max(0, v - 0.02), v1 = Math.min(1, v + 0.02); return norm(cross(sub(base(u + a, v), base(u - a, v)), sub(base(u, v1), base(u, v0)))); };
  /** 褶：沿掃掠座標的不等寬波，越往下越深 */
  const fold = (u, v) => { const q = 1 - Math.abs(2 * u - 1), w = foldW(q, v), a = smooth(0.30, 0.90, q) * smooth(0.30, 0.95, v) * (1 - 0.55 * smooth(0.85, 1, q)), ph = 1.7 * Math.sin(Math.PI * u) + 0.9 * Math.sin(TAU * u); return a * (0.0080 * Math.sin(w * 26 + ph) + 0.0030 * Math.sin(w * 47 + 1.1 + 2 * ph)) + 0.0016 * smooth(0.12, 0.3, q) * smooth(0.6, 0.3, q) * Math.sin(w * 44 + 0.6) * smooth(0.05, 0.3, v) + 0.0017 * smooth(0.46, 0.34, q) * smooth(0.03, 0.22, v) * smooth(1.0, 0.7, v) * Math.sin(armFold(u, v)); }; // 末項：臂上順著手臂走的淺褶
  return { base, nrm, fold };
}

const AY = 1.318, AZ = -0.022; // 內襯袖襱中心

export async function build(ctx) {
  const { rest } = ctx; // 讓出畫面：做滿幾毫秒就等下一幀（見 character.js）
  const { rig, anat, kit, PAL, toon, mixW } = ctx, { bodySDF } = anat;

  /* ───────── 材質 ───────── */
  // 袖襱線（與下方 gArm 同式）：內襯邊一道細線、皮膚側一道貼邊影 → 隔著紗也看得出乾淨的邊
  const ARMHOLE = `float armG(vec3 p){ float ax = abs(p.x), dy = p.y - ${AY.toFixed(4)}, dz = p.z + ${(-AZ).toFixed(4)}, e = max(0., .112 - ax)*3., r = sqrt(dy*dy + dz*dz + e*e) + 1e-6, s = -dy/r, w = smoothstep(.05,.75,s);
    return (1.-w)*(mix(.1040,.1010,smoothstep(.2,.95,-s)) - ax) + w*(r - .047 + .007*smoothstep(.45,.95,s)); }`;
  const mSkin = toon({ name: 'veil_skin', kind: 'skin', color: PAL.skin, soft: 0.085, recv: 0.45, hook: { fpars: ARMHOLE, shade: `
    { float g = armG(vO); base *= mix(vec3(1.), vec3(.66,.56,.70), smoothstep(-.0070,-.0005,g)*smoothstep(.022,.014,g)*step(1.2,vO.y)*step(.06,abs(vO.x))); }
    { // 鎖骨與胸鎖窩：兩道淡影＋上緣受光；領口內的柔影（座標為靜止姿勢，不受網格粗細影響）
      float ax = abs(vO.x), fr = smoothstep(-.01, .015, vO.z);
      float cy = 1.3625 + ax*.17 - 1.1*(ax-.045)*(ax-.045), d = vO.y - cy, m = smoothstep(.006,.014,ax)*smoothstep(.105,.055,ax)*fr;
      float sh1 = smoothstep(-.0062,-.0008,d)*smoothstep(.0022,-.0008,d)*m;
      float up1 = smoothstep(-.0004,.0022,d)*smoothstep(.0070,.0026,d)*m;
      float notch = exp(-(ax*ax*9000. + (vO.y-1.3605)*(vO.y-1.3605)*14000.))*fr;
      base *= mix(vec3(1.), vec3(.955,.865,.835), clamp(sh1*.85 + notch*.6, 0., 1.)); base += vec3(.030,.028,.026)*up1;
      float nk = smoothstep(-.0016,.0016,vO.y - 1.3905 - 9.*ax*ax)*smoothstep(.062,.055,ax); lit *= 1.-nk; deep = mix(deep,1.,nk);
    }` } });
  { // 腋下、腕口標成「幾乎不描邊」的地方：描邊殼往後退 35 mm（漸變、只退深度；一次推太遠會在邊界留下虛線），免得皮膚擠在一起時從縫裡露出黑線
    const o = outlineMaterial(mSkin); o.vertexShader = o.vertexShader.replace('gl_Position = projectionMatrix * mv;', 'gl_Position = projectionMatrix * mv; { vec4 q3 = projectionMatrix * (mv - vec4(0., 0., .035*(1. - smoothstep(.05, .24, aOutline)), 0.)); gl_Position.z = q3.z / q3.w * gl_Position.w; }');
  }
  const tx = drawCloth(ctx);
  const mCloth = toon({ name: 'veiltop_cloth', kind: 'silk', tint: 'B', map: tx.map, mask: tx.mask, side: GX.DoubleSide, spec: '#101014', line: '#716e98', soft: 0.045, thr: 0.47, shade: '#d5d7ea', shade2: '#c3c5de', thr2: -0.05, recv: 0.4, hook: { fpars: ARMHOLE, shade: `
    { float g = armG(vO), w = max(fwidth(g), .0004); base *= mix(vec3(1.), vec3(.60,.58,.76), (1.-smoothstep(.0016, .0016+w*1.5, g))*step(1.235, vO.y));
      float sv = (vUv.y*${CH}. - 6.)/116., sw = max(fwidth(sv), .012); if (sv < 1.03) base *= mix(vec3(1.), vec3(.64,.62,.78), max(smoothstep(.955-sw, .955, sv), .7*(1.-smoothstep(.02, .02+sw, sv)))); // 領緣上下各一道實線；換色之後才加深，深色衣也清楚
    }` } });
  // 罩衫只跟「薄紗」一色走：貼圖裡的藍紫褶影很接近繫帶的來源色，若用 Bveil（薄紗＋繫帶），換色後袖上會冒出一道道繫帶色。預設色時結果完全相同
  { const G = scope().groups, v = tintGroup('Bveil'), U = v.uniforms; if (!G.has('Bgauze')) G.set('Bgauze', { name: 'Bgauze', n: 1, slots: ['b_veil'], uniforms: { uKs: { value: [U.uKs.value[0]] }, uKt: { value: [U.uKt.value[0]] } } }); }
  const veil = { kind: 'silk', tint: 'Bgauze', sheer: true, veil: 0.34, side: GX.DoubleSide, map: drawGauze(ctx), spec: '#000000', soft: 0.30, thr: 0.40, shade: '#d3d6ee', shade2: '#c6c9e6', thr2: 0.02, bandW: 0.02, recv: 0.30, rim: 0.06, line: '#8f8dbd', lineW: 0.70 }; // 絹紗：無高光、極弱輪廓光、明暗過渡很寬 → 翻折時不閃碎光
  const mVeil = toon({ name: 'veiltop_gauze', ...veil });
  // 內層紗與腕口小袖不寫深度（預繪也關掉）：肘部折起、甩袖翻面時，內外層交錯也不會互相挖出缺口
  const mVeilIn = toon({ name: 'veiltop_gauze_in', ...veil, depthWrite: false });

  { // 紗的描邊：只留外輪廓；布料折疊到翻面的地方不畫，並整體往後退，免得從紗面透出色塊
    const o = outlineMaterial(mVeil); o.vertexShader = o.vertexShader.replace('* uW * aOutline;', '* uW * aOutline;\n#ifdef GX_SKIN\n w *= smoothstep(.12, .45, determinant(mat3(mBone)));\n#endif\n').replace('gl_Position = projectionMatrix * mv;', 'gl_Position = projectionMatrix * mv; vec4 q3 = projectionMatrix * (mv - vec4(0., 0., .020, 0.)); gl_Position.z = q3.z / q3.w * gl_Position.w; /* 只退深度、不動螢幕位置 */');
  }

  /* ───────── 共用底網格 ───────── */
  const CELL = 0.0130, XB = CELL * 13;
  const base = await kit.fromSDFLazy(rest, bodySDF, [[-XB, 1.0860, -0.112], [XB + 1e-6, 1.4525, 0.128]], CELL);
  await rest();
  const BP = base.attributes.position.array, BN = base.attributes.normal.array, BI0 = base.index.array, vP = [], vN = []; let BI, NV = BP.length / 3;
  for (let i = 0; i < NV; i++) { vP.push([BP[i * 3], BP[i * 3 + 1], BP[i * 3 + 2]]); vN.push([BN[i * 3], BN[i * 3 + 1], BN[i * 3 + 2]]); }
  { // 肩頭細分一次（紅綠細分，無 T 接點）：手臂放下時肩線才圓
    const mark = (p) => p[1] > 1.336 && Math.abs(p[0]) > 0.094, mids = new Map(), out = [];
    const mid = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let m = mids.get(k); if (m === undefined) { const c = mix3(vP[a], vP[b], 0.5); if (mark(c)) { const q = anat.project(c, 0, bodySDF, 4); m = vP.length; vP.push(q.p); vN.push(q.n); } else m = -1; mids.set(k, m); } return m; };
    for (let i = 0; i < BI0.length; i += 3) { const t = [BI0[i], BI0[i + 1], BI0[i + 2]], m = [mid(t[0], t[1]), mid(t[1], t[2]), mid(t[2], t[0])], n = m.filter((v) => v >= 0).length;
      if (!n) out.push(...t); else if (n === 3) out.push(t[0], m[0], m[2], m[0], t[1], m[1], m[2], m[1], t[2], m[0], m[1], m[2]);
      else if (n === 1) { const k = m.findIndex((v) => v >= 0), a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3]; out.push(a, m[k], c, m[k], b, c); }
      else { const k = m.findIndex((v) => v < 0), a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], p = m[(k + 1) % 3], q = m[(k + 2) % 3]; out.push(a, b, p, a, p, q, q, p, c); } }
    BI = out; NV = vP.length;
  }
  /** 鄰點平均 → 低頻法線：明暗交界乾淨 */
  const relax = (S, it) => { for (let k = 0; k < it; k++) { const O = new Float64Array(NV * 3); S.forEach((n, i) => { O[i * 3] = n[0]; O[i * 3 + 1] = n[1]; O[i * 3 + 2] = n[2]; }); for (let i = 0; i < BI.length; i += 3) for (let q = 0; q < 3; q++) { const a = BI[i + q] * 3, n = S[BI[i + (q + 1) % 3]], m = S[BI[i + (q + 2) % 3]]; for (let c = 0; c < 3; c++) O[a + c] += (n[c] + m[c]) * 0.3; } S = S.map((_, i) => norm([O[i * 3], O[i * 3 + 1], O[i * 3 + 2]])); } return S; };
  await rest();
  const vS = relax(vP.map((p) => norm([0, 1, 2].map((k) => { const a = p.slice(), b = p.slice(); a[k] += 0.014; b[k] -= 0.014; return bodySDF(a) - bodySDF(b); }))), 3); // 大步距梯度 = 低頻
  await rest();
  const vC = vS.map((n, i) => { const [x, y, z] = vP[i], a = 0.75 * smooth(1.320, 1.350, y), b = 0.55 * smooth(0.06, 0.10, Math.abs(x)) * smooth(1.33, 1.30, y), e = norm([x / 0.040, (y - 1.332) / 0.0036, (z + 0.018) / 0.0025]), t = norm([x / 0.0121, (y - 1.25) / 0.05, z / 0.0064]); return norm([0, 1, 2].map((k) => n[k] * (1 - a - b) + e[k] * a + t[k] * b)); }); // 肩背、側身靠攏橢球 → 交界線是乾淨的弧

  /* ───────── 交領曲線：由頸後沿頸側到胸前交叉、斜入腰際 ───────── */
  const PATH = [[0, 1.4330, -0.062], [0.020, 1.4325, -0.057], [0.0365, 1.4290, -0.040], [0.0440, 1.4210, -0.014], [0.0430, 1.4060, 0.010], [0.0345, 1.3790, 0.034], [0.0195, 1.3490, 0.056], [0.0020, 1.3160, 0.080], [-0.0160, 1.2800, 0.105], [-0.0325, 1.2400, 0.115], [-0.0460, 1.2000, 0.100], [-0.0560, 1.1500, 0.090], [-0.0640, 1.0980, 0.085]];
  const NT = 48, SS = [-0.0125, -0.0060, 0, 0.0060, 0.0120, 0.0180, W_BAND + 0.0005], S0 = SS.indexOf(0);
  /** 參考面上的「測地」方格：T[i][k] = {p,n}，k 為離內緣的距離 */
  const lattice = (() => {
    const c = new GX.CatmullRomCurve3(PATH.map((p) => new GX.Vector3(...p)), false, 'centripetal'), raw = c.getSpacedPoints(NT).map((p) => anat.project([p.x, p.y, p.z], REF, bodySDF, 6));
    const q = raw.map((r, i) => { const w = [0, 0, 0]; let s = 0; for (let k = -2; k <= 2; k++) { const r2 = raw[clamp(i + k, 0, NT)], g = [0.4, 0.24, 0.06][Math.abs(k)]; for (let c2 = 0; c2 < 3; c2++) w[c2] += r2.n[c2] * g; s += g; } return { p: r.p, n: norm(w) }; });
    const G = q.map((r, i) => {
      const T = norm(sub(q[Math.min(NT, i + 1)].p, q[Math.max(0, i - 1)].p)), side = norm(cross(r.n, T)), out = new Array(SS.length), z = SS.indexOf(0); out[z] = r; // n×T：朝衣身外側
      for (const d of [1, -1]) { let p = r.p, n = r.n; for (let k = z + d; k >= 0 && k < SS.length; k += d) { const dir = norm(add(side, n, -dot(side, n))), e = anat.project(add(p, dir, SS[k] - SS[k - d]), REF, bodySDF, 4); p = e.p; n = norm(mix3(e.n, n, 0.45)); out[k] = { p, n }; } }
      return out;
    });
    for (const r of G) for (const e of r) { const k = 0.85 * smooth(1.398, 1.418, e.p[1]); e.n = norm(mix3(e.n, norm([e.p[0], 0.010, e.p[2] + 0.014]), k)); } // 頸邊改用徑向，領子才會乾淨地立起來
    for (let it = 0; it < 10; it++) for (const f of ['p', 'n']) { const O = G.map((r) => r.map((e) => e[f])); for (let i = 1; i < NT; i++) for (let k = 0; k < SS.length; k++) G[i][k] = { ...G[i][k], [f]: mix3(O[i][k], mix3(O[i - 1][k], O[i + 1][k], 0.5), 0.5) }; } // 沿長度抹平 → 領緣線條一筆到底
    return G.map((r) => r.map((e) => ({ p: anat.project(e.p, REF, bodySDF, 2).p, n: norm(e.n) })));
  })();
  await rest();
  const mirrorLat = lattice.map((r) => r.map((e) => ({ p: [-e.p[0], e.p[1], e.p[2]], n: [-e.n[0], e.n[1], e.n[2]] })));
  const poly = lattice.filter((r) => r[S0].p[2] > -0.012).map((r) => [r[S0].p[0], r[S0].p[1]]);
  const lineDist = (L) => { let x0 = NaN, y0 = NaN, v0 = 0, x1 = NaN, y1 = NaN, v1 = 0; return (x, y) => { if (x === x0 && y === y0) return v0; if (x === x1 && y === y1) return v1; let best = 1e9, s = 1; for (let i = 0; i < L.length - 1; i++) { const [ax, ay] = L[i], dx = L[i + 1][0] - ax, dy = L[i + 1][1] - ay, px = x - ax, py = y - ay, t = clamp((px * dx + py * dy) / (dx * dx + dy * dy)), ex = px - dx * t, ey = py - dy * t, d = ex * ex + ey * ey; if (d < best - 1e-12) { best = d; s = dx * py - dy * px >= 0 ? 1 : -1; } } x1 = x0; y1 = y0; v1 = v0; x0 = x; y0 = y; return (v0 = s * Math.sqrt(best)); }; };
  const dW0 = lineDist(poly), dW = (p) => dW0(p[0], p[1]), dU = (p) => dW0(-p[0], p[1]); // 皆：正 = 該襟衣身側
  const rNeck = (p) => (p[1] < 1.345 ? 1 : Math.hypot(p[0], (p[2] + 0.014) * 1.02) - 0.0475); // 離頸軸距離（領緣蓋住的範圍）

  /* ───────── 裁片 ───────── */
  /** 內襯袖襱：>0 = 衣身側 */
  const gArm = (p) => { const ax = Math.abs(p[0]), dy = p[1] - AY, dz = p[2] - AZ, r = Math.hypot(dy, dz, Math.max(0, 0.112 - ax) * 3.0) || 1e-6, s = -dy / r, w = smooth(0.05, 0.75, s); return (1 - w) * (lerp(0.1040, 0.1010, smooth(0.2, 0.95, -s)) - ax) + w * (r - 0.047 + 0.007 * smooth(0.45, 0.95, s)); };
  const front = (p) => p[2] > SEAM_Z, fk = (p) => smooth(SEAM_Z, 0.035, p[2]), waist = (p) => smooth(1.150, 1.205, p[1]);
  /** 由底網格裁出一片布：g>0 保留；off 外推量；邊界三角形細分 levels 次 */
  function sheet({ g, off, uv, thick = 0, levels = 0, roi = null, nor = vC }) {
    const P = [], N = [], G = [], B = [], R = [], map = new Map(), O = typeof off === 'function' ? off : () => off;
    const vert = (b, n, ns, p = add(b, n, O(b))) => { P.push(p); N.push(ns); G.push(clamp(g(b), -1, 1)); B.push(b); R.push(n); return P.length - 1; };
    const src = (i) => { let k = map.get(i); if (k === undefined) { k = vert(vP[i], vS[i], nor[i]); map.set(i, k); } return k; };
    const mids = new Map(), key = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a), mid = (a, b) => { const k = key(a, b); let m = mids.get(k); if (m === undefined) { m = vert(mix3(B[a], B[b], 0.5), norm(add(R[a], R[b])), norm(add(N[a], N[b])), mix3(P[a], P[b], 0.5)); mids.set(k, m); } return m; };
    const cuts = new Map(), cut = (a, b) => { const k = key(a, b); let m = cuts.get(k); if (m === undefined) { if (a > b) [a, b] = [b, a]; let lo = 0, hi = 1, ga = G[a], gb = G[b], t = ga / (ga - gb); for (let i = 0; i < 4; i++) { const v = g(mix3(B[a], B[b], t)); if (v > 0 === ga > 0) { lo = t; ga = v; } else { hi = t; gb = v; } t = lo + (hi - lo) * clamp(ga / (ga - gb || 1), 0.02, 0.98); } m = vert(mix3(B[a], B[b], t), norm(mix3(R[a], R[b], t)), norm(mix3(N[a], N[b], t)), mix3(P[a], P[b], t)); G[m] = 0; cuts.set(k, m); } return m; };
    const idx = [], next = new Map();
    const emit = (a, b, c, lv) => {
      const T = [a, b, c]; if (lv > 0) { let near = false; for (let i = 0; i < 3 && !near; i++) { const u = T[i], v = T[(i + 1) % 3], l = Math.hypot(...sub(P[u], P[v])); if (G[u] > 0 !== G[v] > 0 || Math.min(Math.abs(G[u]), Math.abs(G[v])) < l * 0.55) near = true; } if (near) { const x = mid(a, b), y = mid(b, c), z = mid(c, a); emit(a, x, z, lv - 1); emit(x, b, y, lv - 1); emit(z, y, c, lv - 1); emit(x, y, z, lv - 1); return; } }
      const inn = T.filter((i) => G[i] > 0).length; if (!inn) return; if (inn === 3) { idx.push(a, b, c); return; }
      const pl = []; let ex = -1, en = -1; for (let i = 0; i < 3; i++) { const u = T[i], v = T[(i + 1) % 3]; if (G[u] > 0) pl.push(u); if (G[u] > 0 !== G[v] > 0) { const m = cut(u, v); pl.push(m); G[u] > 0 ? (ex = m) : (en = m); } } for (let i = 1; i < pl.length - 1; i++) idx.push(pl[0], pl[i], pl[i + 1]); next.set(ex, en);
    };
    const inR = roi && vP.map(roi); for (let i = 0; i < BI.length; i += 3) if (!roi || inR[BI[i]] || inR[BI[i + 1]] || inR[BI[i + 2]]) emit(src(BI[i]), src(BI[i + 1]), src(BI[i + 2]), levels);
    const used = new Map(), oP = [], oN = [], oU = [], oI = [], oB = [], put = (p, n, b) => { oP.push(...p); oN.push(...n); oU.push(...uv(b)); oB.push(b); return oB.length - 1; };
    for (const i of idx) { let k = used.get(i); if (k === undefined) { k = put(P[i], N[i], B[i]); used.set(i, k); } oI.push(k); }
    if (thick) for (const [a, b] of next) { if (Math.abs(P[a][2] - SEAM_Z) < 0.0012 && Math.abs(P[b][2] - SEAM_Z) < 0.0012) continue; /* 側縫兩片相接，不封邊 */ const t = norm(sub(P[b], P[a])), o = cross(t, R[a]), i0 = put(P[a], o, B[a]), i1 = put(P[b], o, B[b]), i2 = put(add(P[a], R[a], -thick), o, B[a]), i3 = put(add(P[b], R[b], -thick), o, B[b]); oI.push(i0, i2, i1, i1, i2, i3); }
    const geo = new GX.BufferGeometry(); geo.setAttribute('position', new GX.Float32BufferAttribute(oP, 3)); geo.setAttribute('normal', new GX.Float32BufferAttribute(oN, 3)); geo.setAttribute('uv', new GX.Float32BufferAttribute(oU, 2)); geo.setIndex(oI); geo.userData.B = oB; return geo;
  }
  /** 貼身各層一律用「底網格上的同一點」取權重：腋下權重變化很陡，若各用自己外推後的位置，手臂放下時內襯會從紗裡鑽出來。靠近袖縫才換回自身位置，與大袖相接 */
  const skinB = (...gs) => { const B = gs.flatMap((g) => g.userData.B); return (p, i) => anat.bodyWeights(mix3(B[i], p, smooth(0.136, X0 - 0.002, Math.abs(p[0])))); };

  const bust = (p) => 0.0034 * smooth(0.060, 0.005, Math.hypot((Math.abs(p[0]) - 0.046) * 0.8, p[1] - 1.255)) * smooth(0.02, 0.07, p[2]);
  /* ───────── 皮膚：頸、鎖骨、肩、整條手臂 ───────── */
  {
    const keep = (p) => (p[1] > 1.398 && rNeck(p) < 0.012) || gArm(p) < 0.012 || (front(p) && p[1] > 1.300 && dW(p) < 0.012 && dU(p) < 0.012);
    const kv = vP.map(keep), id = [], used = new Map(), P = [], N = [];
    for (let i = 0; i < BI.length; i += 3) { const t = [BI[i], BI[i + 1], BI[i + 2]]; if (!t.some((k) => kv[k])) continue; for (const k of t) { let m = used.get(k); if (m === undefined) { m = P.length / 3; used.set(k, m); P.push(...add(vP[k], vN[k], -0.0022 * smooth(1.4425, 1.4465, vP[k][1]))); N.push(...norm(add(vN[k], vS[k], 2.5))); } id.push(m); } }
    const g0 = new GX.BufferGeometry(); g0.setAttribute('position', new GX.Float32BufferAttribute(P, 3)); g0.setAttribute('normal', new GX.Float32BufferAttribute(N, 3)); g0.setAttribute('uv', new GX.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g0.setIndex(id);
    // 手臂：末端截面逐漸換成手掌網格的腕部橢圓（arms.js palmSDF），接縫不露
    const XS = [0.116, 0.168, 0.200, 0.235, 0.270, 0.300, 0.320, 0.340, 0.362, 0.390, 0.420, 0.445, 0.4665], NA = 16;
    const armT = kit.grid((u, v) => { const x = XS[Math.round(v * (XS.length - 1))], [cy, cz, ry, rz] = anat.armAt(x), w = smooth(0.440, 0.522, x), k = smooth(0.425, 0.460, x), a = u * TAU, o = x < 0.15 ? -0.0014 : x > 0.46 ? -0.0004 : 0; return [x, lerp(cy, lerp(1.3230, 1.3205, w), k) + Math.cos(a) * (lerp(ry, lerp(0.0222, 0.0128, w), k) + o), lerp(cz, -0.018, k) + Math.sin(a) * (lerp(rz, lerp(0.0232, 0.0200, w), k) + o)]; }, NA, XS.length - 1, { closedU: true });
    const pts = (A) => Array.from({ length: A.length / 3 }, (_, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]]), BA = pts(armT.attributes.position.array), SB = [...pts(P), ...BA, ...BA.map(([x, y, z]) => [-x, y, z])]; // 內收之前的位置：各片以此取權重，接縫一起動
    for (const G of [g0, armT]) { const A = G.attributes.position.array, M = G.attributes.normal.array; for (let i = 0; i < A.length; i += 3) { const k = 0.0090 * smooth(0.094, 0.110, Math.abs(A[i])) * smooth(0.215, 0.150, Math.abs(A[i])) * smooth(1.352, 1.308, A[i + 1]); for (let c = 0; c < 3; c++) A[i + c] -= M[i + c] * k; } } // 腋下略收：手臂放下擠壓時皮膚不頂出薄紗
    const g = kit.merge([g0, armT, kit.mirrorX(armT)]), wr = (x) => smooth(0.456, 0.534, x);
    const sk = (p, i) => { const ax = Math.abs(p[0]); if (ax < 0.40) return anat.bodyWeights(SB[i]); const S = p[0] > 0 ? 'L_' : 'R_', h = wr(ax); return [[S + 'forearm', 1 - h], [S + 'hand', h]]; };
    rig.add(g, mSkin, { skin: sk, name: 'veil_skin', outlineScale: (p) => ((Math.abs(p[0]) < 0.1395 && p[1] > 1.352) || Math.abs(p[0]) > 0.205 ? 0.9 - 0.65 * smooth(0.15, 0.20, Math.abs(p[0])) : 0.05) * (Math.abs(p[0]) > 0.46 ? 0.1 : 1) });
  }

  /* ───────── 內襯衣身 ───────── */
  // 腰帶（y≤1.160，離身約 5 mm）底下整體貼回身體，出了帶緣才慢慢鬆開
  const cinch = (p) => smooth(1.196, 1.158, p[1]);
  const offR = (p) => 0.0030 + bust(p) * 0.8 - 0.0030 * cinch(p), offL = (p) => 0.0030 + bust(p) + 0.0028 * fk(p) * lerp(0.35, 1, waist(p)) - 0.0036 * cinch(p);
  const hem = (p) => p[1] - 1.0985, tuck = (p) => rNeck(p) + 0.007 + 0.010 * smooth(-0.005, -0.030, p[2]), SM = 0.0004;
  await rest();
  const back = sheet({ off: (p) => (p[0] > 0 ? offL(p) : offR(p)), uv: uvB, thick: 0.0014, levels: 0, roi: (p) => p[2] < 0.01, g: (p) => Math.min(SEAM_Z + SM - p[2], gArm(p), tuck(p), hem(p)) });
  const left = sheet({ off: offL, uv: uvF, thick: 0.0014, levels: 0, roi: (p) => p[2] > -0.04, g: (p) => Math.min(p[2] - SEAM_Z + SM, gArm(p), dW(p) - 0.0045, tuck(p), hem(p)) });
  await rest();
  const right = sheet({ off: offR, uv: uvF, thick: 0.0014, levels: 0, roi: (p) => p[2] > -0.04, g: (p) => Math.min(p[2] - SEAM_Z + SM, gArm(p), dU(p) - 0.0045, 0.018 - dW(p), tuck(p), hem(p)) });
  await rest();
  rig.add(kit.merge([back, left, right]), mCloth, { skin: skinB(back, left, right), name: 'veiltop_bodice', outlineScale: (p) => (Math.abs(p[2] - SEAM_Z) < 0.0015 ? 0.02 : 1) });

  /* ───────── 三層領緣 ───────── */
  {
    const at = (row, s) => { let k = 0; while (k < SS.length - 2 && SS[k + 1] < s) k++; const t = clamp((s - SS[k]) / (SS[k + 1] - SS[k])), a = row[k], b = row[k + 1]; return { p: mix3(a.p, b.p, t), n: norm(mix3(a.n, b.n, t)) }; };
    /** 一條領緣：s0~s1 寬、h 高（相對參考面）、d 埋深；i0..i1 沿長度範圍 */
    function band(lat, { s0, s1, h, d = 0.004, end = 1, lines = false, flip = false, low = () => 0 }) {
      const e = 0.0011, sec = !lines ? [[s0, -d * 0.6, -1, 0], [s0, h - 0.0006, -0.9, 0.5], [s0 + e * 0.6, h, -0.2, 1], [s1, h, 0, 1]] : [[s0, -d, -1, 0], [s0, h - 0.0008, -1, 0.35], [s0 + e * 0.6, h, -0.25, 1], [(s0 + s1) / 2, h + 0.0003, 0, 1], [s1 - e, h, 0.15, 1], [s1, h - 0.0009, 1, 0.5], [s1, -d, 1, 0]];
      const LS = lines ? [0.2, 0.55, 1, 1, 1, 0.7, 0.3] : [0.2, 0.55, 1, 1], K = sec.length, pos = [], nor = [], uv = [], idx = [], n = Math.round(NT * end);
      for (let i = 0; i <= n; i++) { const row = lat[i], T = norm(sub(lat[Math.min(NT, i + 1)][S0].p, lat[Math.max(0, i - 1)][S0].p)); for (const [s, y, a, b] of sec) { const q = at(row, s), sd = norm(sub(at(row, s + 0.003).p, at(row, s - 0.003).p)); pos.push(...add(q.p, q.n, y - low(q.p) * (y > 0 ? 1 : 0.4) + bust(q.p))); nor.push(...norm(add(sd.map((v) => v * a), q.n, b))); uv.push(...uvBand(i / NT, lines ? (s - s0) / (s1 - s0) : 0.62)); sh.push(LS[uv.length / 2 - 1 - i * K]); } }
      for (let i = 0; i < n; i++) for (let k = 0; k < K - 1; k++) { const a = i * K + k, b = a + 1, c = a + K, f = c + 1; flip ? idx.push(a, c, b, b, c, f) : idx.push(a, b, c, b, f, c); }
      const g = new GX.BufferGeometry(); g.setAttribute('position', new GX.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new GX.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new GX.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
    }
    const sh = []; // 立邊壓暗：正看也有層次線
    const sink = (p) => 0.0050 * smooth(-0.016, -0.003, dW(p)) * smooth(0.0, 0.03, p[2]);      // 右襟過了交叉點就沉到左襟底下
    const wl = (p) => 0.0068 * cinch(p) + 0.0030 * smooth(0.012, -0.040, p[2]);                                      // 腰際收薄，塞進腰帶
    let eU = 1; for (let i = 0; i <= NT; i++) { const p = mirrorLat[i][S0].p; if (p[2] > 0.02 && dW(p) > 0.020) { eU = i / NT; break; } }
    const G = [
      band(mirrorLat, { s0: -0.0118, s1: -0.002, h: -0.0018, end: eU, low: sink }), band(mirrorLat, { s0: -0.0062, s1: 0.004, h: -0.0004, end: eU, low: sink }), band(mirrorLat, { s0: 0, s1: W_BAND, h: 0.0011, end: eU, low: sink, lines: true }),
      band(lattice, { s0: -0.0118, s1: -0.002, h: 0.0012, d: 0.0052, low: wl, flip: true }), band(lattice, { s0: -0.0062, s1: 0.004, h: 0.0026, d: 0.0052, low: wl, flip: true }), band(lattice, { s0: 0, s1: W_BAND, h: 0.0041, d: 0.0052, low: wl, lines: true, flip: true }),
    ];
    rig.add(kit.merge(G), mCloth, { skin: 'body', name: 'veiltop_collar', outlineScale: 0.85, shade: (p, i) => sh[i] });
  }

  /* ───────── 薄紗罩衫（衣身） ───────── */
  const gz = (p) => 0.0052 - 0.0036 * cinch(p) + bust(p) + 0.0022 * fk(p) * smooth(0.022, 0.050, dW(p)) * lerp(0.2, 1, waist(p)) - 0.0012 * fk(p) * smooth(0, -0.01, dW(p)) + 0.0010 * smooth(0.07, 0.11, Math.abs(p[0])) * smooth(1.18, 1.24, p[1]) + 0.0045 * smooth(0.098, 0.116, Math.abs(p[0])) * smooth(X0, 0.134, Math.abs(p[0])) * smooth(1.335, 1.312, p[1]) * smooth(1.25, 1.275, p[1]);
  const cutX = (p) => X0 - Math.abs(p[0]);
  await rest();
  const vL = sheet({ off: gz, uv: uvG, levels: 0, g: (p) => Math.min(cutX(p), rNeck(p) - 0.001 + 0.010 * smooth(-0.005, -0.030, p[2]), hem(p) - 0.006, front(p) ? Math.max(Math.min(dW(p) - 0.0165, 1), Math.min(dU(p) - 0.0165, -0.0075 - dW(p))) : 1) });

  /* ───────── 大袖 ───────── */
  const S = makeSleeve(anat, 0.0062), L = S.base;
  const VK = [0.30, 0.50, 0.68, 0.85, 1.0], Y0 = 1.316, NB = 7, chains = {};
  const root = VK.map((v) => L(0, v)[0]), tip = VK.map((v) => { const a = L(5 / 12, v), b = L(6 / 12, v), c = L(7 / 12, v); return [(a[0] + b[0] + c[0]) / 3, Math.min(a[1], b[1], c[1]), (a[2] + b[2] + c[2]) / 3]; });
  for (const [s, m] of [['L_', 1], ['R_', -1]]) chains[s] = VK.map((v, k) => rig.chain(`${s}veil_sleeve${k}`, s + (root[k] < 0.335 ? 'upperArm' : 'forearm'), Array.from({ length: NB + 1 }, (_, i) => { const t = i / NB, x = lerp(root[k], tip[k][0], t * (0.55 + 0.45 * t)); return [x * m, lerp(Y0, tip[k][1], t), lerp(CZ, tip[k][2], Math.pow(t, 0.8))]; }), { like: s + 'sleeve' + Math.min(k, 3), lattice: s + 'veil_sleeve', order: k, stiffness: 0.10, damping: 0.16, gravity: 1, radius: 0.016, wind: 1, collide: true, ignore: [s + 'upperArm', s + 'forearm'] }));
  // 物理之後再整理一次布面：沿鏈＋跨鏈平均轉向（骨骼靜止時旋轉皆為零，平均後設計形狀不變）、限制每節彎折角與每幀轉角 → 甩袖時是一整片柔順的弧，不會皺成碎片
  rig.live(() => {
    const Q = () => new GX.Quaternion(), BEND = 0.46, STEP = 0.62, qP = Q(), qI = Q(), qT = Q(), side = ['L_', 'R_'].map((s) => chains[s].map((c) => ({ par: rig.map[c.parent], b: c.bones.map((n) => rig.map[n]), w: c.bones.map(Q), t: c.bones.map(Q), o: c.bones.map(Q), r: c.bones.map(Q) }))), hips = rig.map.hips; let first = true;
    const acc = (out, q, k) => { const g = out.x * q.x + out.y * q.y + out.z * q.z + out.w * q.w < 0 ? -k : k; out.x += q.x * g; out.y += q.y * g; out.z += q.z * g; out.w += q.w * g; };
    return (dt) => {
      const amt = smooth(0.35, 0.65, hips.position.y), bend = lerp(Math.PI, BEND, amt); // 打坐時袖子要堆在蓮座上：交還給物理，不整平
      for (const C of side) {
        for (const c of C) { c.par.getWorldQuaternion(qP); for (let i = 0; i < NB; i++) { c.w[i].copy(qP).multiply(c.b[i].quaternion); qP.copy(c.w[i]); c.r[i].copy(qP); } }
        for (let it = 0; it < 3; it++) { // 兩個方向輪流 1:2:1
          C.forEach((c) => { for (let i = 0; i < NB; i++) { const t = c.t[i].copy(c.w[i]); if (i) acc(t, c.w[i - 1], 0.5); if (i < NB - 1) acc(t, c.w[i + 1], 0.5 * (i ? 1 : 0.6)); t.normalize(); } });
          C.forEach((c, k) => { for (let i = 0; i < NB; i++) { const w = c.w[i].copy(c.t[i]); if (k) acc(w, C[k - 1].t[i], 0.5); if (k < C.length - 1) acc(w, C[k + 1].t[i], 0.5); w.normalize(); } });
        }
        for (const c of C) { c.par.getWorldQuaternion(qP); for (let i = 0; i < NB; i++) { const w = c.w[i]; if (amt < 1) w.copy(qT.copy(c.r[i]).slerp(w, amt)); if (i) { const a = qP.angleTo(w); if (a > bend) w.copy(qT.copy(qP).slerp(w, bend / a)); } qI.copy(qP).invert().multiply(w); if (first) c.o[i].copy(qI); else c.o[i].rotateTowards(qI, STEP * Math.max(0.05, dt * 60)); c.b[i].quaternion.copy(c.o[i]); qP.multiply(c.o[i]); } }
      }
      first = false;
    };
  });
  /** 蒙皮：套住手臂的部分跟骨（與皮膚同權重），往下很長一段才交給垂鏈 */
  const armW = (p) => { if (p[0] > 0.40) return [['L_forearm', 1]]; const ym = lerp(1.286, 1.312, smooth(X0, 0.195, p[0])); return anat.bodyWeights([p[0], Math.max(p[1], ym), p[2]]); };
  const cw = (c, t) => { const n = c.bones.length, s = clamp(t * n - 0.5, 0, n - 1), i = Math.min(n - 2, Math.floor(s)), f = s - i; return [[c.bones[i], 1 - f], [c.bones[i + 1], f]]; }; // 線性混合：彎曲分散到整段，不現折角
  const tipY = (v) => { let k = 0; while (k < VK.length - 2 && VK[k + 1] < v) k++; return lerp(tip[k][1], tip[k + 1][1], clamp((v - VK[k]) / (VK[k + 1] - VK[k]))); };
  const sleeveSkin = (p, v) => {
    const k = smooth(1.300, 1.165, p[1]) * smooth(0.02, 0.2, v), aw = armW([Math.min(p[0], 0.46), p[1], p[2]]); if (k <= 0) return aw; const C = chains.L_; let i = 0; while (i < VK.length - 2 && VK[i + 1] < v) i++; const f = clamp((v - VK[i]) / (VK[i + 1] - VK[i])), t = (Y0 - p[1]) / (Y0 - tipY(v));
    const w = mixW(aw, mixW(cw(C[i], t), cw(C[i + 1], t), f), k).sort((a, b) => b[1] - a[1]), c = w[4]?.[1] || 0, r = w.slice(0, 4).map(([b, q]) => [b, q - c]), s = r.reduce((a, b) => a + b[1], 0); return r.map(([b, q]) => [b, q / s]);
  };
  /** 環向取樣：袖山疏、垂片密 */
  const US = (nr, nh) => { const o = []; for (let i = 0; i < 12; i++) { const m = i < 3 || i > 8 ? nr : nh; for (let j = 0; j < m; j++) o.push((i + j / m) / 12); } o.push(1); return o; };
  /** 一層袖紗。end(u) 收邊位置、inset(u,v) 往內縮量 */
  function layer(us, vs, end, inset, inner) {
    const B = [], VV = [], nu = us.length - 1, nv = vs.length - 1;
    const g = kit.grid((a, b) => { const u = us[Math.round(a * nu)], v = Math.min(1, vs[Math.round(b * nv)] * end(u)), p = L(u, v), n = S.nrm(u, v); B.push(p); VV.push(v); return add(p, n, S.fold(u, v) - inset(u, v)); }, nu, nv, { closedU: true });
    const U = g.attributes.uv; for (let i = 0; i < U.count; i++) { const u = us[i % (nu + 1)], e = vs[Math.floor(i / (nu + 1))]; U.setXY(i, ...uvS(u, e, inner)); }
    return [g, (p, i) => sleeveSkin(B[i], VV[i])];
  }
  const both = (g, m, o) => { rig.add(g, m, o); rig.add(kit.mirrorX(g), m, { ...o, skin: kit.mirrorSkin(o.skin), shade: typeof o.shade === 'function' ? (p, i, t, n) => o.shade([-p[0], p[1], p[2]], i, t, n) : o.shade }); };
  const rows = (n, k = 1) => Array.from({ length: n + 1 }, (_, i) => (i === n ? 1 : i === n - 1 ? 0.978 : Math.pow(i / (n - 1), k) * 0.955)), qOf = (u) => 1 - Math.abs(2 * u - 1);
  const bump = (u, c, w) => Math.exp(-(((u - c) / w) ** 2));
  const endO = (u) => 1 - 0.055 * bump(u, 0.335, 0.045) - 0.045 * bump(u, 0.50, 0.035) - 0.050 * bump(u, 0.665, 0.040);
  const endI = (u) => lerp(1, 0.94, smooth(0.15, 0.4, qOf(u))) - 0.10 * bump(u, 0.42, 0.045) + 0.055 * bump(u, 0.50, 0.040) - 0.095 * bump(u, 0.60, 0.05) + 0.02 * bump(u, 0.70, 0.03);
  const opO = { cast: false, name: 'veiltop_gauze', renderOrder: 5 }, opI = { cast: false, outline: false, name: 'veiltop_gauze_in', renderOrder: 4 };
  await rest();
  const US0 = US(3, 7), [gO, sO] = layer(US0, rows(19, 0.92), endO, () => 0); both(gO, mVeil, { ...opO, skin: sO, outlineScale: (p, i) => 1 - 0.65 * smooth(0.36, 0.62, qOf(US0[i % US0.length])) });
  await rest();
  const [gI, sI] = layer(US(2, 5), rows(13, 0.9), endI, (u, v) => lerp(0.0056, 0.0022, smooth(0, 0.25, v)) + 0.012 * smooth(0.35, 0.95, qOf(u)) * smooth(0.2, 0.9, v), 1); both(gI, mVeilIn, { ...opI, skin: sI });
  rig.add(vL, mVeil, { ...opO, skin: skinB(vL), outlineScale: (p) => (cutX(p) < 0.004 || (front(p) && p[1] < 1.40 && (dW(p) > 0 ? dW(p) < 0.026 : dU(p) < 0.026 || dW(p) > -0.01)) || rNeck(p) < 0.012 ? 0.02 : 0.6) });

  /* ───────── 腕口：貼腕小袖＋荷葉邊 ───────── */
  {
    const nr = 11, nu = nr * 4, RV = [[0.4640, 0.0016, 0, 0.55], [0.4760, 0.0030, 0, 0.60], [0.4835, 0.0024, 0, 0.93], [0.4865, 0.0030, 0.15, 0.90], [0.4960, 0.0066, 0.7, 0.80], [0.5040, 0.0092, 1, 0.975]];
    const g = kit.grid((a, b) => { const i = Math.round(b * 5), [x, o, k] = RV[i], ang = a * TAU, w = smooth(0.440, 0.522, x), r = o + k * 0.0021 * Math.cos(a * nr * TAU + 0.8 * Math.sin(ang * 3)); return [x + k * 0.0022 * Math.cos(ang * 5 + 1), lerp(1.3230, 1.3205, w) + Math.cos(ang) * (lerp(0.0222, 0.0128, w) + r + 0.0012), -0.018 + Math.sin(ang) * (lerp(0.0232, 0.0200, w) + r + 0.0008)]; }, nu, 5, { closedU: true });
    const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, ...uvS(0.02, RV[Math.floor(i / (nu + 1))][3]));
    const wr = (x) => smooth(0.456, 0.534, x); both(g, mVeilIn, { ...opI, shade: 0.998, skin: (p) => [['L_forearm', 1 - wr(p[0])], ['L_hand', wr(p[0])]], outlineScale: 0.8 });
  }
  { // 內層的深度預繪：換成不寫深度的材質
    let done = false; rig.updaters.push(() => { if (done) return; const m = rig.meshes.veiltop_gauze_in?.userData.pre; if (!m) return; done = true; m.material = m.material.clone(); m.material.name = 'veiltop_pre_in'; m.material.depthWrite = false; m.material.visible = false; });
  }
  return { chains: { L: chains.L_.map((c) => c.name), R: chains.R_.map((c) => c.name) } };
}

/* ───────── 內襯貼圖：正面|背面投影＋領緣條；褶影畫在 mask.G（AO）→ 換色時陰影跟著主色 ───────── */
function drawCloth({ canvasTex, kit }) {
  const PXM = 1024 / TW, MM = PXM / 1000, WHITE = '#f6f5fb';
  const C = (x, y) => [(x + TX) * PXM, 1024 - (y - TY) * PXM];
  /** 收尖筆觸：pts 公尺座標、w 最大寬(公釐) */
  const brush = (x, pts, w, c, k0 = 0.12, k1 = 0.12) => { const P = kit.curve(pts.map(([a, b]) => [...C(a, b), 0])).curve.getSpacedPoints(36), A = [], B = [], n = P.length; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, t = i / (n - 1), h = w * MM / 2 * smooth(-0.02, k0, t) * smooth(1.02, 1 - k1, t), nx = -(b.y - a.y) / l * h, ny = (b.x - a.x) / l * h; A.push([p.x + nx, p.y + ny]); B.unshift([p.x - nx, p.y - ny]); }); x.beginPath(); [...A, ...B].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fillStyle = c; x.fill(); };
  const paint = (mask) => (x, W, H) => {
    x.fillStyle = mask ? '#00ff00' : WHITE; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
    if (mask) {
      const ao = (v) => `rgb(0,${Math.round(v * 255)},0)`, soft = (pts, w, v, k0, k1) => { for (const [m, a] of [[2.0, 0.22], [1.5, 0.35], [1, 1]]) { x.globalAlpha = a; brush(x, pts, w * m, ao(v), k0, k1); } x.globalAlpha = 1; };
      // 正面：領緣下的投影、腰際向上收尖的褶、胸下柔影
const K = 0.36; for (const [pts, w, v, a, b] of [
        [[[0.066, 1.3860], [0.049, 1.3560], [0.034, 1.3200], [0.017, 1.2800], [0.001, 1.2390], [-0.012, 1.1980], [-0.026, 1.1200]], 1.3, K, 0.35, 0.1],
        [[[0.026, 1.095], [0.031, 1.135], [0.043, 1.180], [0.052, 1.212]], 3.0, K, 0.02, 0.9], [[[0.050, 1.095], [0.057, 1.130], [0.071, 1.172]], 2.6, K, 0.02, 0.9], [[[0.074, 1.095], [0.079, 1.122], [0.088, 1.150]], 2.6, K, 0.02, 0.9],
        [[[-0.054, 1.095], [-0.058, 1.135], [-0.065, 1.178], [-0.069, 1.205]], 2.8, K, 0.02, 0.9], [[[-0.076, 1.095], [-0.080, 1.125], [-0.088, 1.158]], 2.6, K, 0.02, 0.9],
        [[[0.004, 1.095], [0.010, 1.125], [0.019, 1.152]], 2.2, K, 0.02, 0.9],
      ]) soft(pts, w, v, a, b);
      x.save(); x.translate(1024, 0); // 背面（x 已鏡射）
      for (const s of [1, -1]) for (const [pts, w, v] of [[[[0.016, 1.095], [0.018, 1.140], [0.026, 1.190], [0.036, 1.235]], 3, K], [[[0.044, 1.095], [0.046, 1.140], [0.056, 1.190]], 3, K], [[[0.070, 1.095], [0.074, 1.135], [0.084, 1.175]], 2.8, K], [[[0.098, 1.330], [0.084, 1.312], [0.076, 1.285]], 2.2, K]]) soft(pts.map(([a, b]) => [a * s, b]), w, v, 0.02, 0.9);
      x.restore();
    } else { // 後中縫、側縫：極淡細線
      x.strokeStyle = 'rgba(214,213,226,.9)'; x.lineWidth = 0.6 * MM; x.beginPath(); const a = C(0, 1.42), b = C(0, 1.09); x.moveTo(1024 + a[0], a[1]); x.lineTo(1024 + b[0], b[1]); x.stroke();
    }
    // 領緣條：s 由內緣(下) → 外緣(上)
    const Y = (s) => H - (6 + s * 116); if (mask) { x.fillStyle = '#00ff00'; x.fillRect(0, H - STRIP, W, STRIP); } else {
      x.fillStyle = WHITE; x.fillRect(0, H - STRIP, W, STRIP); const ln = (s, w, c, dash) => { x.strokeStyle = c; x.lineWidth = w; x.setLineDash(dash || []); x.beginPath(); x.moveTo(0, Y(s)); x.lineTo(W, Y(s)); x.stroke(); x.setLineDash([]); };
      x.lineCap = 'butt'; ln(0.36, 3.2, '#cdccda'); ln(0.385, 2.2, '#ffffff'); ln(0.17, 1.8, '#d9d8e3', [7, 5]); ln(0.46, 1.8, '#d9d8e3', [7, 5]); ln(0.90, 1.8, '#d9d8e3', [7, 5]);
    }
  };
  return { map: canvasTex(CW, CH, paint(false)), mask: canvasTex(CW / 2, CH / 2, (x) => { x.scale(0.5, 0.5); paint(true)(x, CW, CH); }, { srgb: false }) };
}

/* ───────── 薄紗貼圖（RGBA）三欄：外層袖、內層袖、衣身。透明度就是紗的厚薄 ───────── */
function drawGauze({ canvasTex, kit, motif }) {
  return canvasTex(2048, 1024, (x, W, H) => {
    const SHO = 0.66, R = kit.rng(41), VEIL = [233, 235, 250], x1 = W * SLV, x2 = W * SLI; x.clearRect(0, 0, W, H);
    const LW = 512, LH = 512, lo = document.createElement('canvas'); lo.width = LW; lo.height = LH; const lx = lo.getContext('2d'), im = lx.createImageData(LW, LH), D = im.data, h1 = LW * SLV, h2 = Math.round(LW * SLI);
    for (let j = 0; j < LH; j++) { const v = 1 - (j + 0.5) / LH; for (let i = 0; i < LW; i++) {
      const o = (j * LW + i) * 4; let a = 0.28, k = 0;
      if (i < h2) { const inn = i >= h1, q = 1 - Math.abs(2 * (inn ? (i - h1) / (h2 - h1) : i / h1) - 1), d = smooth(0.22, 0.85, q) * smooth(0.10, 0.75, v), e = smooth(0.955, 0.985, v); const arm = smooth(0.62, 0.40, q), va = lerp(SHO, 0.46, smooth(0.06, 0.80, v)); a = inn ? lerp(0.03, 0.30, d) : lerp(lerp(lerp(0.40, 0.30, smooth(0.1, 0.5, v)), 0.44, d), va, arm); k = (inn ? 0.30 : 0.20) * smooth(0.45, 1.0, q) * smooth(0.40, 1.0, v); a = lerp(a, inn ? lerp(0.20, 0.40, smooth(0.2, 0.5, q)) : 0.62, e * e); } else { const t = (i - h2) / (LW - h2); a = lerp(0.30, SHO, smooth(1.225, 1.290, TY + v * TW) * smooth(0.20, 0.36, t) * smooth(0.86, 0.70, t)); }
      D[o] = lerp(VEIL[0], 200, k); D[o + 1] = lerp(VEIL[1], 200, k); D[o + 2] = lerp(VEIL[2], 244, k); D[o + 3] = a * 255; } }
    lx.putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; for (const [a, b] of [[0, h1], [h1, h2], [h2, LW]]) x.drawImage(lo, a, 0, b - a, LH, a / LW * W, 0, (b - a) / LW * W, H); x.lineCap = 'round';
    const column = (xa, xb, n1, n2, inn) => { // 絲縷：沿褶線座標的細長筆觸（垂下時就是直褶）
      x.save(); x.beginPath(); x.rect(xa, 0, xb - xa, H); x.clip(); const px = (u, v) => [(uvS(u, 0.5, inn)[0]) * W, (1 - v) * H];
      const line = (side, f0, q0, q1, lw, c) => { const A = [], B = []; for (let i = 0; i <= 26; i++) { const t = i / 26, q = lerp(q0, q1, t), p = px(side > 0 ? q / 2 : 1 - q / 2, f0 + SWEEP * Math.pow(q, 1.5)), h = lw / 2 * smooth(0, 0.65, t) * (q1 < 1 ? smooth(1, 0.7, t) : 1); A.push([p[0], p[1] - h]); B.unshift([p[0], p[1] + h]); } x.fillStyle = c; x.beginPath(); [...A, ...B].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.fill(); };
      for (const s of [1, -1]) {
        for (let i = 0; i < n1; i++) line(s, lerp(-0.25, 0.95, (i + R()) / n1), 0.20 + 0.3 * R(), 1, 8 + 16 * R(), `rgba(206,209,242,${0.10 + 0.14 * R()})`);
        for (let i = 0; i < n2; i++) line(s, lerp(-0.25, 1.0, (i + R()) / n2), 0.12 + 0.35 * R(), 0.75 + 0.3 * R(), 2.5 + 4.5 * R(), `rgba(250,250,255,${(0.05 + 0.13 * R()) * lerp(0.35, 1, smooth(0.0, 0.5, i / n2))})`);
      }
      x.restore(); return px;
    };
    const px = column(0, x1, 24, 44, 0);
    { // 臂上直褶：順著手臂的寬柔影＋細亮脊，由肩縫散開、往前臂漸淡
      x.save(); x.beginPath(); x.rect(0, 0, x1, H); x.clip(); x.filter = 'blur(6px)'; const run = (ph, w, c, v0, v1) => { for (let n = -1; n < 15; n++) { const A = [], B = [], j = R(), a0 = v0 + 0.10 * j, a1 = v1 - 0.25 * R(), wd = w * (0.7 + 0.6 * R()); for (let i = 0; i <= 24; i++) { const t = i / 24, v = lerp(a0, a1, t); let u = (n + ph) / 13; for (let z = 0; z < 8; z++) u = (n + ph - 0.55 * v * Math.sin(TAU * u) - 0.10 * Math.sin(v * 9 + 3 * TAU * u)) / 13; const q = 1 - Math.abs(2 * u - 1), p = px(u, v), h = wd * Math.sin(Math.PI * Math.pow(t, 0.7)) * smooth(0.52, 0.36, q); A.push([p[0] - h, p[1]]); B.unshift([p[0] + h, p[1]]); } x.fillStyle = c; x.beginPath(); [...A, ...B].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.fill(); } };
      x.globalCompositeOperation = 'source-atop'; run(0.75, 17, 'rgba(200,205,239,.95)', -0.02, 0.95); x.globalCompositeOperation = 'source-over'; run(0.25, 7, 'rgba(252,252,255,.34)', 0.0, 0.9); x.restore();
    } column(x1, x2, 16, 26, 1);
    // 同色暗紋：下襬幾朵極淡的蓮與雲
    x.save(); x.beginPath(); x.rect(0, 0, x1, H); x.clip(); x.lineWidth = 2; const orn = (u, v, s, rot, f) => { const p = px(u, v); x.save(); x.translate(...p); x.scale(0.5, 1); x.rotate(rot); x.strokeStyle = 'rgba(255,255,255,.22)'; f(s); x.restore(); };
    for (const [u, v, s, r] of [[0.365, 0.80, 92, 1.45], [0.640, 0.80, 104, -1.45], [0.585, 0.66, 70, -1.4], [0.42, 0.64, 64, 1.4]]) orn(u, v, s, r, (k) => motif.lotus(x, 0, k * 0.3, k));
    for (const [u, v, s, r] of [[0.33, 0.62, 70, 1.4], [0.69, 0.64, 78, -1.4], [0.61, 0.90, 66, -1.4], [0.40, 0.90, 60, 1.4]]) orn(u, v, s, r, (k) => motif.ruyi(x, 0, 0, k));
    x.restore();
    // 衣身：繞身直褶，胸上漸隱
    x.save(); x.beginPath(); x.rect(x2 + 3, 0, W - x2 - 3, H); x.clip(); const gy = (Y) => (1 - (Y - TY) / TW) * H, gw = W - x2;
    for (let i = 0; i < 30; i++) { const c = i % 2, X = x2 + gw * (0.10 + 0.88 * (i + 0.6 * R()) / 30), g = x.createLinearGradient(0, gy(1.10), 0, gy(1.24 + 0.05 * R())), col = c ? '252,252,255' : '206,209,240', al = 0.16 + 0.16 * R(); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(0.5, `rgba(${col},${al * 0.7})`); g.addColorStop(1, `rgba(${col},0)`); x.strokeStyle = g; x.lineWidth = c ? 1.5 + 1.5 * R() : 3 + 4 * R(); x.beginPath(); x.moveTo(X, gy(1.09)); x.lineTo(X + (R() - 0.5) * 6, gy(1.30)); x.stroke(); }
    x.restore();
  });
}
