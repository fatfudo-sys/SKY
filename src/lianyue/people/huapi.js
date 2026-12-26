// 畫皮使：一張人。側面薄得像紙；臉是一片沒有五官的白宣，頭髮是一筆刷下來的墨。換臉的時候，整張臉從下巴往上捲起來，被自己的手揭走，底下是另一張畫好的臉。
//   'huapi:outfit' 紙衣、'huapi:hair' 髮、臉與要揭的那張紙。色槽：a_main 宣紙白、a_navy 墨、a_teal 淡墨、hairband 與 gold 胭脂。
//   揭紙：片段把 rig.map.head.userData.peel 寫成 { p, hand }——p 0 貼著、1 捲到額頭；hand 0..1 離開臉、從右手指間垂下來；沒有寫就貼好。
import { modes, DARK } from '../parts/robe_modes.js';
import { grad, stroke } from '../parts/broider.js';
import { compose, UNDER, cape } from '../parts/hair_set.js';
import { thin } from './xuansong.js';

const WH = '#f4f4f1', TL = '#4c9196', NV = '#474b6e', DK = '#343850', HB = '#4c5f9a', { PI, sin, cos, abs, max, min } = Math, TAU = 2 * PI;
export const build = (ctx) => (ctx.only === 'hair' ? hair(thin(ctx, 1.1)) : outfit(thin(ctx, 1.05)));
/** 潑墨：邊緣濕、筆鋒乾 */
const ink = (x, x0, y0, x1, y1, w, c, s = 1) => { const n = 13, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), px = -dy / l, py = dx / l; for (let i = 0; i < n; i++) { const o = (i / (n - 1) - 0.5) * w, e = 0.70 + 0.30 * abs(sin(i * 12.9 + s * 3)), b = 0.05 * sin(i * 4.1 + s); x.globalAlpha = 0.55 + 0.45 * abs(sin(i * 3.7 + s)); stroke(x, (t) => { const k = b + (e - b) * t, a = 0.10 * l * sin(k * PI) * sin(s * 2.3); return [x0 + dx * k + px * (o + a), y0 + dy * k + py * (o + a)]; }, w / n * 1.5, c, { a: 1, b: 0.15, m: 0, n: 14 }); } x.globalAlpha = 1; };

async function outfit(ctx) {
  const { kit, form, canvasTex, rest, GX } = ctx, { ease } = kit, id = 'hp', J = form.joints, xS = J.L_forearm[0] - 0.030, M = await modes(ctx, { id, xEnd: xS + 0.03, ease: 0.0056, sleeveEase: ease([[0, 0.0040], [0.3, 0.0070], [1, 0.0100]]) }), { T, R, K } = M, { fy } = R, { fabric } = T, paper = { shade: '#cfc9c0', shade2: '#aba59f', line: '#2a2628', rim: 0 }, crease = (x, w, h) => { x.strokeStyle = 'rgba(90,84,84,.34)'; x.lineWidth = 1.6; for (const u of [0.25, 0.5, 0.75]) { x.beginPath(); x.moveTo(u * w, 0); x.lineTo(u * w, h); x.stroke(); } for (const v of [0.34, 0.67]) { x.beginPath(); x.moveTo(0, v * h); x.lineTo(w, v * h); x.stroke(); } };
  await K.upper({ low: fy(1.10), xS, base: WH, edge: NV, seam: '#8f8a88', ink: '60,56,60', cloth: paper, up: 0.040, wide: 0.034, lapel: (x, w, h) => { x.fillStyle = NV; x.fillRect(0, 0, w, h); x.fillStyle = WH; for (let i = 0; i < 40; i++) x.fillRect(w * (0.70 + 0.30 * abs(sin(i * 7.1))), i * h / 40, w, h / 90); },
    draw: (x, b, P) => { x.save(); x.scale(0.001, 0.001); const at = (u, y) => P(u, y).map((v) => v * 1000); if (!b) ink(x, ...at(0.13, fy(1.40)), ...at(-0.02, fy(1.13)), 74, NV, 2); else { ink(x, ...at(-0.10, fy(1.42)), ...at(0.10, fy(1.12)), 96, NV, 3); } x.restore(); } });
  await M.wide({ xS, drop: 0.46, sq: 0.98, cl: paper, d1: 0.030, cuffC: NV, cuffG: NV, back: 0.026, body: 0.016, corner: 0.02, pic: (x, w, h) => { x.fillStyle = WH; x.fillRect(0, 0, w, h); crease(x, w, h); ink(x, w * 0.05, h * 0.92, w * 0.98, h * 0.66, h * 0.26, NV, 1); ink(x, w * 0.25, h * 0.52, w * 0.96, h * 0.40, h * 0.07, TL, 4); }, lin: [[0, '#dddad4'], [1, WH]], len: 0, inner: WH });
  /* 前後兩片紙，側面幾乎沒有厚度；下緣潑墨 */
  const rows = [[1.25, 0.104, 0, 0.060, 0.056], [1.10, 0.112, 0, 0.064, 0.060], [1.00, 0.150, 0, 0.072, 0.070], [0.86, 0.180, 0, 0.078, 0.076], [0.62, 0.204, 0, 0.086, 0.088], [0.36, 0.240, 0, 0.092, 0.098], [0.10, 0.280, 0, 0.098, 0.110]];
  await M.round('skirt_side', { y: (u) => 0.120 + 0.016 * sin(u * 23) * sin(u * 7), rows, amp: 0.004, off: 0.0160, chains: 8, nu: 60, cl: paper, stops: [[0, WH], [1, WH]], wm: 1200, tw: 2048, lining: fabric('hemin', { color: '#dddad4', side: GX.FrontSide }), legs: 0.34, art: (x, w, h) => { crease(x, w, h); ink(x, w * 0.36, h * 0.96, w * 0.70, h * 0.70, h * 0.26, NV, 5); ink(x, w * 0.02, h * 0.94, w * 0.30, h * 0.78, h * 0.22, NV, 2); ink(x, w * 0.74, h * 0.95, w * 0.99, h * 0.80, h * 0.20, NV, 3); ink(x, w * 0.42, h * 0.62, w * 0.60, h * 0.48, h * 0.06, TL, 1); for (let i = 0; i < 26; i++) { x.fillStyle = i % 4 ? NV : TL; x.beginPath(); x.arc(w * abs(sin(i * 9.7)), h * (0.55 + 0.4 * abs(sin(i * 5.3))), 2 + 7 * abs(sin(i * 3.3)) ** 3, 0, 7); x.fill(); } } });
  await M.slacks({ color: WH }, { bottom: 0.150, e1: 0.003, under: 0.17 }); await M.shoes({ top: 0.185, base: NV, cl: DARK, sole: DK, gold: null });
  /* 腰：胭脂的一道，像印章壓上去的 */
  const rouge = { ...paper, shade: '#9a4a50', shade2: '#74343e', tint: 'hairband' }; await M.waist({ y0: 1.086, y1: 1.140, off: 0.0110, bulge: 0.001, kick: 0, edge: 0, color: HB, cl: rouge, paint: () => 0 });
  await M.tie({ a: 0.50, y: 1.112, g: 0.0190, s: 0.046, mat: fabric('knot', { ...rouge, color: HB }), trim: null, center: false, rows, tails: [[0.04, 0.58, 0.0170, 0.030], [-0.08, 0.40, 0.0160, 0.034]] }); await rest();
  /* 左胸一方朱印：畫這張皮的人蓋的 */
  void canvasTex; void TAU; void grad;
}

/* 臉：一片平滑的紙貼在（藏起來的）五官外面，蓋到髮裡；上面再疊一張空白的，就是會被揭走的那張 */
const N = 9;
function faces(h, ctx) {
  const { kit, rig, form, GX, canvasTex } = ctx, { lerp, clamp, smooth } = kit, F = form.face.F, DY = form.headDy, yB = F.chinY - 0.004, yT = 1.606, V = (...a) => new GX.Vector3(...a);
  const zz = new Map(), z0 = (x, y) => F.faceZ(clamp(x, -0.066, 0.066), clamp(y, yB + 0.006, 1.600)), Z = (x, y) => { const k = `${Math.round(x * 2e3)},${Math.round(y * 2e3)}`; let r = zz.get(k); if (r === undefined) { let s = 0, w = 0; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const g = Math.exp(-(i * i + j * j) / 5); s += g * z0(x + i * 0.009, y + j * 0.009); w += g; } r = s / w + 0.0030; zz.set(k, r); } return r; };
  const half = (v) => { const y = lerp(yT, yB, v); return y > 1.50 ? 0.0700 : 0.0700 * Math.sqrt(max(0.05, 1 - ((1.50 - y) / (1.50 - yB + 0.004)) ** 2.4)); }, P = (u, v, o) => { const y = lerp(yT, yB, v), x = (u * 2 - 1) * half(v); return [x, y, Z(x, y) + o - 0.006 * smooth(0.90, 1, abs(u * 2 - 1)) - 0.007 * smooth(0.10, 0, v)]; };
  const tex = (f) => canvasTex(512, 640, (x, w, H) => { x.fillStyle = '#faf7f0'; x.fillRect(0, 0, w, H); const r = kit.rng(9); x.strokeStyle = 'rgba(150,140,128,.20)'; x.lineWidth = 1; for (let i = 0; i < 90; i++) { const a = r() * w, b = r() * H, t = r() * 7; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + cos(t) * 14, b + sin(t) * 14, a + cos(t + 0.7) * 30, b + sin(t + 0.7) * 30); x.stroke(); } f?.(x, w, H); }), m = (name, f, o) => ctx.toon({ name, kind: 'cloth', tint: false, color: '#ffffff', shade: '#cfcac4', shade2: '#b2aca8', line: '#3a3436', rim: 0, recv: 0.25, map: tex(f), side: GX.DoubleSide, ...o });
  /* 底下那張：墨眉、閉著的笑眼、兩團胭脂、一點朱唇 */
  const X = (w, mm) => w * (0.5 + mm / 140), Y = (H, y) => H * (yT - y) / (yT - yB), E = F.EYE, painted = (x, w, H) => { x.translate(0, H); x.scale(1, -1); for (const s of [1, -1]) { const c = s * E.x * 1000, S = (A, wd, col, q) => stroke(x, (t) => { const i = min(A.length - 2, Math.floor(t * (A.length - 1))), f = t * (A.length - 1) - i, p = A.map(([a, b]) => [X(w, c + s * a), Y(H, E.y + b * 0.001)]), g = (k) => { const p0 = p[max(0, i - 1)][k], p1 = p[i][k], p2 = p[i + 1][k], p3 = p[min(p.length - 1, i + 2)][k]; return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3); }; return [g(0), g(1)]; }, wd, col, { m: 0, n: 26, a: 0.6, b: 0.1, ...q });
      const gr = x.createRadialGradient(X(w, s * 38), Y(H, E.y - 0.030), 4, X(w, s * 38), Y(H, E.y - 0.030), 62); gr.addColorStop(0, 'rgba(196,44,58,.80)'); gr.addColorStop(0.55, 'rgba(205,64,72,.42)'); gr.addColorStop(1, 'rgba(210,80,84,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, H);
      S([[-14, 20], [-4, 26], [8, 28], [20, 23], [30, 15]], 15, '#17141a'); S([[-17, -2], [-7, 5], [4, 7], [15, 4], [25, -3]], 9, '#17141a', { b: 0.4 }); S([[17, 3], [24, 1], [31, 4]], 5, '#b0303c'); }
    x.fillStyle = '#b4202e'; const c = w / 2, y = Y(H, F.MY); x.beginPath(); x.moveTo(c - 26, y); x.quadraticCurveTo(c - 12, y - 19, c, y - 8); x.quadraticCurveTo(c + 12, y - 19, c + 26, y); x.quadraticCurveTo(c, y + 27, c - 26, y); x.fill(); x.strokeStyle = '#5a0f18'; x.lineWidth = 3; x.beginPath(); x.moveTo(c - 34, y - 6); x.quadraticCurveTo(c, y + 9, c + 34, y - 6); x.stroke(); };
  h.put(kit.grid((u, v) => P(u, v, 0.0004), 20, 40), 'head', { mat: m('hp_face', painted), lod: 0.7 });
  /* 上面那張：由額頭往下九節骨頭 */
  const at = (i) => { const y = lerp(yT, yB, i / N); return [0, y + DY, Z(0, y) + 0.0042]; }, B = []; for (let i = 0; i < N; i++) { const n = `hp_peel${i}`; rig.bone(n, i ? `hp_peel${i - 1}` : 'head', at(i)); B.push(rig.map[n]); }
  h.put(kit.grid((u, v) => P(u, v, 0.0042), 20, 40), (p) => { const f = clamp((yT + (p.y ?? p[1]) * 0 + 0 - ((p.y ?? p[1]) - DY)) / (yT - yB) * N, 0, N - 0.001), i = Math.floor(f), k = f - i, a = smooth(0, 0.5, k); return i ? [[`hp_peel${i - 1}`, 1 - a], [`hp_peel${i}`, a]] : [['hp_peel0', 1]]; }, { mat: m('hp_sheet'), lod: 0.7 });
  const root = B[0], home = root.position.clone(), H = rig.map.head, D = rig.map.R_hand, p = V(), hq = new GX.Quaternion(), q = new GX.Quaternion(), e = new GX.Euler(0, 0, 0, 'YXZ');
  rig.updaters.push(() => { for (const n of ['head_eye', 'head_line']) if (rig.meshes[n]) rig.meshes[n].visible = false; const o = H.userData.peel, k = o?.p || 0, w = o?.hand || 0; H.userData.peel = null;
    const front = lerp(N + 1.5, -0.5, k); for (let i = 0; i < N; i++) B[i].rotation.set(-0.62 * smooth(front - 0.6, front + 2.6, i) * (k > 0 ? 1 : 0), 0, 0);
    root.position.copy(home); if (w > 0) { H.getWorldQuaternion(hq); H.worldToLocal(D.localToWorld(p.set(-0.120, -0.040, 0.0))); root.position.lerp(p, smooth(0, 1, w)); q.setFromEuler(e.set(-0.25, Math.atan2(2 * (hq.w * hq.y + hq.x * hq.z), 1 - 2 * (hq.x ** 2 + hq.y ** 2)) - 0.35, 0.10 * sin(performance.now() * 0.0021))); root.quaternion.slerp(hq.invert().multiply(q), smooth(0, 1, w)); } });
}

/* 髮：一大筆由頂上刷下來，尾端是乾筆的飛白；沒有一根髮絲，只有筆鋒 */
const SHEET = { opt: { pole: [0, .965, -.26], ring: .52, swirl: 0 }, under: UNDER.drop, build(h, ctx) { const { kit } = ctx, r = (i) => abs(sin(i * 12.99 + 4) * 43.7 % 1), tips = (n, y, d) => Array.from({ length: n }, (_, i) => [(i + 0.5) / n, y + d * r(i), 0.02 * sin(i)]);
  const B = h.backSheet({ y1: 0.900, segs: 7, wide: 1.06, flare: 0.10 }); for (const [s0, s1, w, y, o, pw, m] of [[0, 0, 1.08, 0.900, 0.0060, 0.62, 0], [-0.34, -0.12, 0.20, 1.020, 0.0120, 1.0, 1], [0.36, 0.14, 0.22, 0.965, 0.0115, 1.0, 1], [0.10, 0.02, 0.10, 0.850, 0.0135, 1.1, 1], [-0.70, -0.46, 0.13, 1.130, 0.0100, 1.1, 1], [0.72, 0.50, 0.12, 1.090, 0.0100, 1.1, 1]]) B.lk({ s0, s1, w, y0: 1.640 - m * 0.02, y, o, pw, puff: m ? 0.0036 : 0.0050, nu: m ? 4 : 18, nv: 30, col: m, root: m ? 0.5 : 0.92, peak: 0.42, line: !m });
  cape(h, kit, { a: [0.262, 1.738], top: 1.690, tips: tips(15, 1.425, 0.070), notch: 0.050, edge: 0.03, pow: 0.7, o: 0.0165, hang: 1.540, turn: -0.006, puff: 0.0035, nv: 26, seam: 0, uneven: 0.0006 }); faces(h, ctx); } };
const FRONT = { back: false, temple: 0, fringe: [{ a: [-0.30, 0.30], top: 1.690, o: 0.0185, notch: 0.005, edge: 0.004, pow: 0.7, fan: 0.75, mid: 0, puff: 0.0035, seam: 0, uneven: 0.0004, tips: [[0.08, 1.532, 0], [0.24, 1.576, 0], [0.42, 1.600, 0], [0.60, 1.603, 0], [0.77, 1.580, 0], [0.93, 1.528, 0]] }], L: [] };
const hair = (ctx) => compose(ctx, { id: 'hp_hair', back: SHEET, front: FRONT });
