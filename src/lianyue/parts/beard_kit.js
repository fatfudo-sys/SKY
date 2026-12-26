// 鬍鬚：五種樣式共用一片「鬚底」（貼著下顎的薄片）與髮束工具（hair_kit），跟髮色走。樣式由臉型規格的 beard 決定（forms/features.js 的 BEARDS）。
//   h_tash 八字鬍、h_short 短髯、h_goat 山羊鬚、h_long 長鬚（一條骨鏈，會飄）、h_flame 火焰短鬚。青鬍影只是著色，不進這裡。
// 座標：頭部座標；x、離面以公釐寫，y 以公釐相對口裂（M）或頦尖（C）。
import { makeHair } from './hair_kit.js';
export async function build(ctx) {
  const kind = ctx.form.face.spec.beard; if (!kind) return {}; const K = await makeHair(ctx, { id: 'beard' }), { V, S, lens, lockSurf, taper, put, chain } = K, { clamp, lerp, smooth, ease } = ctx.kit, { rest, chainW, mixW, form } = ctx, F = form.face.F, MM = 0.001, my = F.MY, cy = F.chinY, W = F.SP.mouth.w;
  const M = (x, y, o) => S(x * MM, my + y * MM, o * MM), zc = F.faceZ(0, cy + 0.008), C = (x, y, z) => V(x * MM, cy + y * MM, zc + z * MM), low = ctx.rig.level === 'low';
  const out = (v, p) => V(p.x * 14, -0.10, clamp((p.z - 0.002) * 18, -0.1, 1)).normalize();
  /** 一束：pts 已是 Vector3 */
  const lock = (pts, w, { skin = 'head', puff = 0.55, root = 0.5, peak = 0.35, pw = 0.95, nu = 4, nv = 12, col = 1, ao = (u, v) => lerp(0.74, 1, smooth(0, 0.3, v)), outline = 0.7 } = {}) => put(lens(lockSurf(pts, taper(w * MM, root, peak, pw), out), low ? Math.max(2, nu - 1) : nu, low ? Math.ceil(nv * 0.6) : nv, { puff: w * puff * MM, under: w * 0.25 * MM, col, nk: 0.3, ao, proxy: (p) => out(0, p) }), skin, { outlineScale: outline });
  const both = (f) => { for (const s of [1, -1]) f(s); };

  /** 八字：每邊三束，由人中往外疊；d 尾端下垂、up 尾端上翹、k 粗細 */
  const tash = ({ d = 9, up = 1, k = 1, reach = 9 } = {}) => both((s) => {
    lock([M(s * -0.7, 9.9, 0.4), M(s * 7, 9.4, 1.6), M(s * 14, 6.0, 2.2), M(s * (W + 1), 0.5, 2.6), M(s * (W + reach * 0.6), -d * 0.8, 3.0), M(s * (W + reach), -d + 2.6 * up, 4.4)], 2.9 * k, { nv: 16, peak: 0.30 });
    lock([M(s * -0.7, 6.8, 0.5), M(s * 7, 6.6, 1.8), M(s * 13, 3.6, 2.4), M(s * (W + 0.5), -2.0, 2.6), M(s * (W + reach * 0.45), -d * 1.05, 3.0)], 2.0 * k, { col: 2 });
    lock([M(s * 0.2, 12.6, 0.4), M(s * 6, 11.8, 1.2), M(s * 12.5, 8.8, 2.4), M(s * (W + 1), 4.2, 3.2), M(s * (W + reach * 0.7), 1.0 - d * 0.35, 4.0)], 1.7 * k, { col: 2 });
  });

  /* 鬚底：a∈[-1,1] 由右耳前繞過頦到左耳前；上緣留出唇下與臉頰，下緣包過下顎 */
  const mL = (my - cy) / MM, jy = ease([[0, 6], [0.25, 7], [0.5, 13], [0.7, 26], [0.85, 46], [1, 78]]), jr = ease([[0, 0], [0.25, 0.60], [0.5, 0.96], [0.7, 1.36], [0.85, 1.70], [1, 1.95]]), uy = ease([[0, mL - 13], [0.12, mL - 14], [0.30, mL - 4], [0.42, mL + 1], [0.55, 45], [0.7, 48], [0.85, 62], [1, 98]]), ur = ease([[0, 0], [0.12, 0.19], [0.30, 0.49], [0.42, 0.62], [0.55, 0.84], [0.7, 1.12], [0.85, 1.50], [1, 1.82]]);
  /** r：0 正中 → 1 臉頰轉角（用 x 量）→ 2 耳前（用 z 量，繞到側面） */
  const ZE = -0.006, on = (r, y, o) => { const Y = cy + y * MM, [, w, , zc0, zb] = F.sect(Y), q = Math.abs(r), sg = Math.sign(r) || 1, X = 0.86; if (q <= 1) return S(r * X * w, Y, o * MM); const z = lerp(F.faceZ(X * w, Y), ZE, q - 1); let x = w; if (z < zc0) x = w * Math.sqrt(Math.max(0, 1 - ((z - zc0) / (zb - zc0)) ** 2)); else { let lo = X * w, hi = w; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; F.faceZ(m, Y) > z ? (lo = m) : (hi = m); } x = lo; } const n = V(1, 0, clamp((z - zc0) * 14, -0.4, 1)).normalize(); return V(sg * (x + n.x * o * MM), Y, z + n.z * o * MM); };
  /** 下顎線上的一點；h 0＝下顎線、1＝上緣 */
  const jaw = (a, h, o) => { const s = Math.sign(a) || 1, t = Math.abs(a); return on(s * lerp(jr(t), ur(t), h), lerp(jy(t), uy(t), h), o); };
  const base = async (R = 1) => { const surf = (u, v) => { const q = 2 * u - 1, a = q * R, e = R < 1 ? 1 - Math.abs(q) ** 3 : 1, h0 = 1 - v / 0.62, h = h0 < 0 ? h0 * e * e * (R < 1 ? 0.6 : 1) : h0; let p = jaw(a, Math.max(0, h) * e, -0.5 + (1.6 + 1.1 * Math.sin(Math.PI * Math.min(1, v))) * e); if (h < 0) p = p.add(V(-p.x * 0.10 * -h, 0.034 * h, -0.030 * h * h)); const n = V(p.x * 14, h < 0 ? -0.5 : 0, clamp((p.z - 0.004) * 16, -0.1, 1)).normalize(); return { p, n }; };
    put(lens(surf, low ? 20 : 34, 8, { puff: 0.0008, under: 0.0004, col: 3, nk: 0.2, proxy: (p) => V(p.x * 14, 0, clamp((p.z - 0.004) * 16, -0.1, 1)).normalize(), round: 0.3, ao: (u, v) => lerp(1, 0.72, smooth(0.5, 1, v)) }), 'head', { outlineScale: 0.35 }); await rest(); };

  if (kind === 'h_tash') tash({ d: 5, up: 2.6, k: 0.74, reach: 8.5 });
  if (kind === 'h_goat' || kind === 'h_long') {
    const long = kind === 'h_long', L = long ? 215 : 74, wide = long ? 25 : 10.5; tash(long ? { d: 26, up: 0, k: 1.05, reach: 7 } : { d: 7, up: 0.6, k: 0.72, reach: 6 }); await rest();
    await base(long ? 0.62 : 0.30); const y1 = cy - L * MM, chest = (x, y) => K.bodyZ(clamp(x, -0.05, 0.05), y, 0.030), mid = (t) => { const y = lerp(cy, y1, t), z = lerp(zc + 0.004, zc + (long ? 0.012 : 0.002), t); return Math.max(z, long && t > 0.25 ? lerp(z, chest(0, y), smooth(0.25, 0.55, t)) : 0); };
    const ch = long ? chain('main', [0, 0.16, 0.34, 0.52, 0.70, 0.86, 1].map((t) => V(0, lerp(cy - 0.004, y1, t), mid(t) - 0.004)), { like: 'hair_L_side', stiffness: 0.20, damping: 0.24, radius: 0.016, gravity: 1.3, wind: 0.35 }) : null;
    const skin = ch ? (p) => mixW([['head', 1]], chainW(ch, clamp((cy - 0.004 - p[1]) / (L * MM - 0.004))), smooth(cy + 0.002, cy - 0.030, p[1])) : 'head';
    /** 由頦（a 沿下顎）垂下的一束：len 長度比例，x1 尾端橫移 */
    const drop = (a, h, w, len, x1, lift, o = {}) => { const p0 = jaw(a, h, 0.8), q = [p0, jaw(a, h * 0.4, 2.0 + lift * 0.4)]; for (const t of [0.10, 0.28, 0.5, 0.75, 1]) { const k = t * len, x = lerp(p0.x * 0.92, x1 * MM, smooth(0, 1, t)) + 0.0022 * Math.sin(t * 5 + a * 9) * (long ? 1 : 0.4); q.push(V(x, lerp(cy - 0.002, y1, k), mid(k) + (lift - 5 * Math.abs(a) * (1 - t)) * MM - Math.abs(p0.x) * 0.34 * (1 - t))); } lock(q, w, { skin, nv: long ? 26 : 16, root: 0.12, peak: 0.34, pw: 1.0, puff: 0.42, ...o }); };
    if (long) { drop(0, 0.5, 17, 0.80, 0, -5, { nu: 6, col: 3, root: 0.6 }); for (const [a, h, w, len, x1, l] of [[0.02, 0.7, 13, 1, 1, 1], [0.22, 0.6, 11, 0.92, 6, 0], [-0.22, 0.6, 11, 0.95, -5, 0], [0.40, 0.28, 8.5, 0.78, 13, -2], [-0.40, 0.28, 8.5, 0.80, -13, -2], [0.50, 0.12, 6.0, 0.56, 20, -2], [-0.50, 0.12, 6.0, 0.58, -20, -2]]) drop(a, h, w, len, x1, l, { nu: 6 }); await rest();
      for (const [a, w, len, x1, l] of [[0.10, 4.6, 0.97, 5, 6], [-0.12, 4.4, 0.90, -3, 6.5], [0.30, 4.0, 0.84, 11, 4], [-0.30, 4.0, 0.86, -10, 4], [0.0, 3.0, 1.04, -2, 8]]) drop(a, 0.75, w, len, x1, l, { col: 2, nu: 3 }); }
    else for (const [a, h, w, len, x1, l] of [[0.0, 0.62, 6.4, 1, 0.6, 1], [0.15, 0.5, 5.0, 0.90, 2, 0.4], [-0.15, 0.5, 5.0, 0.86, -1.5, 0.4], [0.07, 0.8, 2.6, 0.97, 1.4, 3.4], [-0.08, 0.8, 2.6, 0.88, -0.6, 3.4], [0.26, 0.3, 3.2, 0.60, 4, 0], [-0.26, 0.3, 3.2, 0.62, -4, 0]]) drop(a, h, w, len, x1, l);
    // 唇下一小撮
    for (const x of [-2.6, 0, 2.6]) lock([M(x, -9.5, 0.3), M(x * 1.1, -14, 1.4), M(x * 0.8, -20, 2.6)], 1.9, { nv: 7, col: 2 });
  }
  if (kind === 'h_short' || kind === 'h_flame') {
    const flame = kind === 'h_flame', r = ctx.kit.rng(97); await base(); tash(flame ? { d: 3, up: 3.0, k: 0.85, reach: 9 } : { d: 11, up: 0, k: 0.82, reach: 5 }); await rest();
    const tuft = (a, h, l, w, curl, lift) => { const p = jaw(a, h, 0.8), q = jaw(a, h * 0.45, 2.2), s = Math.sign(a) || (r() < 0.5 ? 1 : -1), t = Math.abs(a), side = smooth(0.25, 0.8, t), d = V(s * lerp(0.10, flame ? 0.42 : -0.10, side), -1, lerp(0.34, flame ? 0.10 : 0.22, side)).normalize(), e = q.clone().addScaledVector(d, l * 0.55 * MM), g = e.clone().addScaledVector(d, l * 0.45 * MM).add(V(s * curl * 0.7 * MM * lerp(0.35, 1, side), curl * MM, lift * MM)); lock([p, q, e, g], w, { nv: 8, nu: 3, peak: 0.42, col: 2, puff: 0.5 }); };
    const N = flame ? 13 : 19; for (const [h, k, o] of [[0.10, 1, 0], [0.62, 0.86, 0.5]]) { for (let i = 0; i < N - (o ? 1 : 0); i++) { const a = ((i + o) / (N - 1) * 2 - 1) * 0.96, t = Math.abs(a), c = 1 - smooth(0.1, 0.75, t); if (o && t < 0.06) continue; if (flame) tuft(a, h, (lerp(15, 27, c) + 5 * r()) * k, lerp(4.4, 6.2, c), 6 + 4 * r(), 2 + 3 * r()); else tuft(a, h, (lerp(10, 17, c) + 3 * r()) * k, lerp(3.4, 4.6, c), 0.6, 1); } await rest(); }
  }
  return {};
}
