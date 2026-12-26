// 其他體格的滑桿與五官拉點。場的寫法承襲 custom/shape.js（漣月專用，不動），差別是：中心與範圍由體格的關節推得、
// 五官在「頭部座標」（眼高 1.5250）計算，沒有任何模組層級的狀態，多位角色可同時存在。
import { HANDLES } from './shape.js';
const MM = 0.001, gs = (d, s) => Math.exp(-0.5 * (d / s) ** 2), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ORDER = { crease: 0, lashTip: 0, lidTail: 1, eyeIn: 1, eyeOut: 1, lidUp: 2, lidLo: 2, browIn: 2, browOut: 2, browMid: 2, eye: 4, lipUp: 5, lipLo: 5, noseW: 5, mouthC: 6, noseTip: 6, noseBr: 6, mouth: 8, cheek: 9, jaw: 9, chin: 9, temple: 9 }, FOLD = 0.70;
const faceArc = (ax) => { const a = Math.min(ax, 0.058), q = a / 0.0745; return 0.008 + 0.071 * Math.cbrt(1 - q * q * q) - Math.max(0, ax - 0.058) * 0.95; };

/** 這個體格的拉點：名稱、影響半徑同漣月，位置依臉的規格（form.face.handles：{id:[x,y,z]}，頭部座標）覆寫 */
export function handlesOf(form) { const o = {}; for (const k in HANDLES) o[k] = form.face?.handles?.[k] ? { ...HANDLES[k], at: form.face.handles[k] } : HANDLES[k]; return o; }

/** 臉部場（頭部座標）。face: {pts, eyeSize, eyeTilt, mouthSize}；沒有任何調整時回傳 null */
export function faceWarp(form, face = {}) {
  const H = handlesOf(form), Ec = form.face.eye, My = form.face.mouthY, top = 1.64, low = form.face.chinY - 0.04;
  const hs = Object.entries(face.pts || {}).filter(([k, v]) => H[k] && v && (v[0] || v[1] || v[2])).map(([k, v]) => {
    if (form.stage === 'child' && k !== 'fx') v = v.map((x) => x * 0.5); // 孩子的臉小而圓，拉點只動一半
    const h = H[k], k0 = 0.6065 * Math.hypot(h.mid ? 0 : v[0] / h.r[0], v[1] / Math.min(h.r[1], h.r[2] || 99)), s = (k0 > FOLD ? FOLD / k0 : 1) * MM;
    return { o: ORDER[k] ?? 5, eye: h.tab === 'eye', mid: !!h.mid, x: h.at[0], y: h.at[1], ix: 0.5 / (h.r[0] * MM) ** 2, iy: 0.5 / (h.r[1] * MM) ** 2, iu: 0.5 / ((h.r[2] || h.r[1]) * MM) ** 2, side: h.side, dx: h.mid ? 0 : v[0] * s, dy: v[1] * s, dz: clamp(v[2] || 0, -1.6 * h.max, 1.6 * h.max) * MM, tz: k === 'mouthC' ? -0.3 : 0 };
  }).sort((a, b) => a.o - b.o);
  const es = clamp(face.eyeSize || 0, -0.3, 0.3), et = clamp(face.eyeTilt || 0, -16, 16) * Math.PI / 180, ms = clamp(face.mouthSize || 0, -0.4, 0.4); if (!hs.length && !es && !et && !ms) return null;
  const E = hs.filter((h) => h.eye), M = hs.filter((h) => !h.eye && h.o < 9), C = hs.filter((h) => h.o === 9), hasE = E.length || es || et; let ax = 0, y = 0, z = 0, f = 0;
  const step = (h) => {
    const ex = h.side && ax > h.x ? 0 : ax - h.x, ey = y - h.y, q = ex * ex * h.ix + ey * ey * (ey > 0 ? h.iu : h.iy); if (q > 9) return; const w = (Math.exp(-q) - 1.234e-4) * f; let m = 0;
    if (!h.mid) { const ez = ax + h.x, r = ez * ez * h.ix + q - ex * ex * h.ix; if (r < 9) m = (Math.exp(-r) - 1.234e-4) * f; }
    if (h.dx) { const d = h.dx * (w - m); ax += d; z += d * h.tz; } y += h.dy * (w + m); z += h.dz * (w + m);
  };
  return (x0, y0, z0, out) => {
    if (y0 < low || y0 > top || z0 < -0.03) { out[0] = x0; out[1] = y0; out[2] = z0; return; }
    ax = Math.abs(x0); y = y0; z = z0; f = z0 > 0.03 ? 1 : smooth(-0.03, 0.03, z0);
    if (hasE && y > My + 0.001) {
      const a0 = ax; for (const h of E) if (h.o < 4) step(h);
      if (es || et) { const ex = ax - Ec[0], ey = y - Ec[1], r = Math.sqrt(ex * ex / 1.5625 + ey * ey) / MM - 15; if (r < 30) { const w = (r > 0 ? gs(r, 8.5) : 1) * f, c = Math.cos(et * w), s = Math.sin(et * w), k = 1 + es * w, nx = Ec[0] + (ex * c - ey * s) * k; y = Ec[1] + (ex * s + ey * c) * k; ax = a0 < 0.004 ? ax + (nx - ax) * smooth(0, 0.004, a0) : nx; } }
      for (const h of E) if (h.o >= 4) step(h); if (ax !== a0) z += (faceArc(ax) - faceArc(a0)) * f;
    }
    if (y < 1.55) { for (const h of M) if (h.o < 8) step(h);
      if (ms) { const ey = y - My, r = Math.sqrt(ax * ax / 2.56 + ey * ey) / MM - 6; if (r < 24) { const w = (r > 0 ? gs(r, 6) : 1) * f; ax += ax * ms * w; y += ey * ms * w; } }
      for (const h of M) if (h.o === 8) step(h); }
    for (const h of C) step(h);
    out[0] = x0 < 0 ? -Math.max(ax, 1e-6) : ax < 1e-6 ? x0 : Math.max(ax, 1e-6); out[1] = y; out[2] = z;
  };
}

/** 整體場 {body, arm, head, headScale, scale, identity, fx}。滑桿鍵沿用漣月的名稱；體格沒有列在 form.sliders 的鍵一律忽略 */
export function bodyWarp(form, { body = {}, face = {} } = {}) {
  const q = (k) => (form.sliders.includes(k) ? clamp(+body[k] || 0, -1, 1) : 0), sl = q('slim'), sh = q('shoulder'), wa = q('waist'), lg = 1 + 0.075 * q('leg'), hd = (form.headK || 1) * (1 + 0.07 * q('head'));
  const F = faceWarp(form, face), J = form.joints, dy = form.headDy, S = J.L_upperArm, N = J.head, Y0 = J.L_foot[1], Y1 = J.L_thigh[1] + 0.02, up = (Y1 - Y0) * (lg - 1), t = [0, 0, 0], u = S[1] - J.hips[1], yW = J.spine[1] + 0.01, yS = S[1], fat = 1 + 0.14 * sl;
  const B = (x, y, z, o) => {
    const ax = Math.abs(x), low = 1 - smooth(J.neck[1] - 0.03, J.neck[1] + 0.04, y), core = 1 + 0.12 * sl * low * smooth(0.02, 0.12, y) + 0.12 * wa * gs(y - yW, 0.055), chest = 1 + 0.10 * sl * gs(y - (yS - 0.13), 0.10);
    const sho = 1 + 0.13 * sh * smooth(yS - 0.30 * u, yS - 0.01, y) * (1 - smooth(yS + 0.035, yS + 0.085, y)) * smooth(0, 0.06, ax);
    o[0] = x * core * sho; o[1] = y <= Y0 ? y : y < Y1 ? Y0 + (y - Y0) * lg : y + up; o[2] = z * (1 + (core - 1) * 0.9) * chest;
  };
  const p0 = [0, 0, 0], n0 = [0, 0, 0]; B(...S, p0); B(...N, n0); n0[0] = 0;
  const A = (x, y, z, o) => { const s = x < 0 ? -1 : 1, ax = Math.abs(x), near = gs(Math.max(0, Math.hypot(y - S[1], z - S[2]) - 0.04), 0.025), r = 1 + (fat - 1) * near; o[0] = s * (p0[0] + (ax - S[0]) * (1 + 0.03 * q('leg'))); o[1] = p0[1] + (y - S[1]) * r; o[2] = p0[2] + (z - S[2]) * r; };
  const HX = (x, y, z, o) => { if (F) { F(x, y - dy, z, t); x = t[0]; y = t[1] + dy; z = t[2]; } o[0] = n0[0] + (x - N[0]) * hd; o[1] = n0[1] + (y - N[1]) * hd; o[2] = n0[2] + (z - N[2]) * hd; };
  return { body: B, arm: A, head: HX, headScale: hd, scale: 1 + (form.stage === 'child' ? 0.09 : 0.055) * q('height'), fx: face.pts?.fx || null, identity: !F && !sl && !sh && !wa && lg === 1 && hd === 1 };
}
