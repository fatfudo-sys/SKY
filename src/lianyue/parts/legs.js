// 腿與靴：大腿皮膚、過膝白襪（青金花瓣襪口）、中筒高跟靴（青翻口、金滾邊、如意鞋頭、雕花跟）。
// 全部以 +X 側（角色左腿）建模，再鏡射到右腿。
// 座標慣例：theta/phi = 0 為正前方，正值轉向外側(+X)，±π 為正後方。
import * as GX from '../gl/index.js';

const PI = Math.PI, RAD = PI / 180, V3 = GX.Vector3;

export async function build({ rig, anat, kit, motif, PAL, toon, canvasTex, shared, rest }) {
  const { lerp, clamp, smooth } = kit, gauss = (x, s) => Math.exp(-(x * x) / (s * s));

  /* ───────── 曲線工具 ───────── */
  // 非均勻 Catmull-Rom 查表：rows=[[key,...values]]（key 遞增）
  const table = (rows) => (k) => {
    const n = rows.length; k = clamp(k, rows[0][0], rows[n - 1][0]); let i = 0; while (i < n - 2 && rows[i + 1][0] < k) i++;
    const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(n - 1, i + 2)], H = c[0] - b[0], t = (k - b[0]) / H, t2 = t * t, t3 = t2 * t;
    return b.slice(1).map((_, q) => { const j = q + 1, m0 = (c[j] - a[j]) / (c[0] - a[0]) * H, m1 = (d[j] - b[j]) / (d[0] - b[0]) * H; return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * m1; });
  };
  const line = (rows) => { const f = table(rows); return (x) => f(x)[0]; };

  /* ───────── 腿形 ───────── */
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // 在 anat.legAt 橢圓上加入肌理：膝蓋骨、膝窩、小腿肚、脛骨（±3mm）
  const muscle = (th, y) => {
    const f = (t0, y0, st, sy, amp) => amp * gauss(wrap(th - t0 * RAD), st * RAD) * gauss(y - y0, sy);
    return f(0, 0.566, 42, 0.026, 0.0026) + f(0, 0.522, 40, 0.016, -0.0010) + f(62, 0.560, 30, 0.030, -0.0013) + f(-62, 0.560, 30, 0.030, -0.0010)
      + f(180, 0.560, 60, 0.035, -0.0022) + f(-140, 0.425, 55, 0.055, 0.0024) + f(145, 0.450, 50, 0.060, 0.0020) + f(0, 0.40, 45, 0.09, -0.0012) + f(10, 0.70, 60, 0.06, 0.0012);
  };
  const legP = (th, y, off = 0) => { const [cx, cz, rx, rz] = anat.legAt(y), r = off + muscle(th, y); return new V3(cx + (rx + r) * Math.sin(th), y, cz + (rz + r) * Math.cos(th)); };

  /* ───────── 靴形：沿「靴筒 → 腳背 → 鞋尖」扇形展開的放樣截面 ─────────
   * h 為截面編號（靴筒處等於高度 y）；A=前/上緣點(z,y)、B=後/下緣點(z,y)、w 半寬、
   * e 最寬處偏向 B 的比例、n 下半截面的方度、cx 中心 x */
  const secT = table([
    [-0.0190, 0.1080, 0.0215, 0.1075, 0.0170, 0.0030, 0.0, 2.0, 0.0612],
    [-0.0160, 0.1060, 0.0305, 0.1050, 0.0155, 0.0135, 0.1, 2.0, 0.0612],
    [-0.0100, 0.1000, 0.0392, 0.0975, 0.0130, 0.0240, 0.2, 2.2, 0.0614],
    [0.0000, 0.0900, 0.0442, 0.0815, 0.0105, 0.0332, 0.3, 2.5, 0.0618],
    [0.0140, 0.0772, 0.0478, 0.0560, 0.0090, 0.0382, 0.35, 2.8, 0.0626],
    [0.0280, 0.0670, 0.0530, 0.0300, 0.0095, 0.0386, 0.32, 2.8, 0.0632],
    [0.0410, 0.0580, 0.0612, 0.0080, 0.0215, 0.0362, 0.25, 2.6, 0.0636],
    [0.0540, 0.0492, 0.0712, -0.0140, 0.0430, 0.0332, 0.15, 2.4, 0.0638],
    [0.0670, 0.0405, 0.0825, -0.0380, 0.0570, 0.0310, 0.08, 2.3, 0.0638],
    [0.0800, 0.0318, 0.0948, -0.0660, 0.0630, 0.0296, 0.05, 2.2, 0.0638],
    [0.0920, 0.0236, 0.1070, -0.0790, 0.0690, 0.0280, 0.02, 2.1, 0.0638],
    [0.1050, 0.0154, 0.1200, -0.0792, 0.0870, 0.0266, 0.0, 2.0, 0.0638],
    [0.1180, 0.0093, 0.1315, -0.0702, 0.1070, 0.0251, 0, 2, 0.0638],
    [0.1310, 0.0058, 0.1410, -0.0634, 0.1250, 0.0243, 0, 2, 0.0638],
    [0.1460, 0.0040, 0.1510, -0.0612, 0.1420, 0.0243, 0, 2, 0.0640],
    [0.1620, 0.0036, 0.1630, -0.0608, 0.1610, 0.0251, 0, 2, 0.0640],
    [0.1800, 0.0044, 0.1800, -0.0636, 0.1800, 0.0281, 0, 2, 0.0642],
    [0.2050, 0.0057, 0.2050, -0.0688, 0.2050, 0.0330, 0, 2, 0.0644],
    [0.2350, 0.0064, 0.2350, -0.0745, 0.2350, 0.0384, 0, 2, 0.0648],
    [0.2650, 0.0068, 0.2650, -0.0795, 0.2650, 0.0428, 0, 2, 0.0650],
    [0.2950, 0.0074, 0.2950, -0.0850, 0.2950, 0.0465, 0, 2, 0.0652],
  ]);
  // 腳踝軟皺褶：幾道環狀、左右不同傾角的褶
  const FOLD = [[180, 75, 0.1475, 0.0080, 0.0030], [180, 60, 0.1610, 0.0075, -0.0012], [180, 70, 0.1330, 0.0075, -0.0018], [85, 50, 0.1445, 0.0080, 0.0021], [-85, 50, 0.1445, 0.0080, 0.0021], [75, 45, 0.1300, 0.0075, -0.0014], [-75, 45, 0.1300, 0.0075, -0.0014], [115, 38, 0.1720, 0.0070, 0.0011], [-115, 38, 0.1720, 0.0070, 0.0011]];
  const fold = (ph, h) => { if (h < 0.105 || h > 0.195) return 0; let d = 0; for (const [t, st, y, sy, a] of FOLD) d += a * gauss(wrap(ph - t * RAD), st * RAD) * gauss(h - y, sy); return d; };
  const bootP = (ph, h, off = 0) => {
    const [Az, Ay, Bz, By, w, e, nl, cx] = secT(h), c = Math.cos(ph), s = Math.sin(ph), k = 0.5 + e / 2, Cz = lerp(Az, Bz, k), Cy = lerp(Ay, By, k);
    const n = c >= 0 ? 2.06 : nl, r = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n), al = Math.abs(c) * r, ez = c >= 0 ? Az : Bz, ey = c >= 0 ? Ay : By;
    const d = off + fold(ph, h), L = Math.hypot(ez - Cz, ey - Cy) || 1e-6, out = clamp(L / 0.012); // 半徑過小處（鞋尖）收斂位移
    return new V3(cx + (w + d) * s * r, Cy + (ey - Cy) * al * (1 + d * out / L), Cz + (ez - Cz) * al * (1 + d * out / L));
  };
  /** 曲面 S(t,k) 的點與外法線，off 沿法線 */
  const onSurf = (S, t, k, off = 0) => { const e = 1e-3, n = S(t + e, k).sub(S(t - e, k)).cross(S(t, k + 5e-4).sub(S(t, k - 5e-4))).normalize(); return { p: S(t, k).addScaledVector(n, off), n }; };
  /** 由正前中線沿截面量弧長 a → 角度 */
  const arc = (S, a, k) => { if (Math.abs(a) < 1e-9) return 0; let t = 0, L = 0, p = S(0, k); const st = Math.sign(a) * 0.04; while (Math.abs(t) < PI) { const q = S(t + st, k), d = q.distanceTo(p); if (L + d >= Math.abs(a)) return t + st * (Math.abs(a) - L) / d; L += d; t += st; p = q; } return t; };
  const legA = (a, y, off = 0) => onSurf(legP, arc(legP, a, y), y, off), bootA = (a, h, off = 0) => onSurf(bootP, arc(bootP, a, h), h, off);

  // 反查：給圖表座標 goal=[u,v]，在靴面找出 (phi,h)
  const TB = []; for (let j = 0; j <= 60; j++) for (let i = 0; i <= 56; i++) { const ph = lerp(-PI, PI, i / 56), h = lerp(-0.0165, 0.14, j / 60); TB.push([ph, h, bootP(ph, h)]); }
  const chart = (T, su = 1, sv = 1) => {
    const tb = TB.map(([a, b, p]) => [a, b, ...T(p)]);
    return (goal, off = 0) => {
      let best = 1e9, q; for (const r of tb) { const d = ((r[2] - goal[0]) * su) ** 2 + ((r[3] - goal[1]) * sv) ** 2; if (d < best) { best = d; q = r; } }
      let [a, b] = q; for (let it = 0; it < 5; it++) { const c = T(bootP(a, b)), ca = T(bootP(a + 1e-3, b)), cb = T(bootP(a, b + 1e-4)), J = [(ca[0] - c[0]) * 1e3, (cb[0] - c[0]) * 1e4, (ca[1] - c[1]) * 1e3, (cb[1] - c[1]) * 1e4], D = J[0] * J[3] - J[1] * J[2]; if (Math.abs(D) < 1e-9) break; const r0 = goal[0] - c[0], r1 = goal[1] - c[1]; a += clamp((J[3] * r0 - J[1] * r1) / D, -0.12, 0.12); b += clamp((J[0] * r1 - J[2] * r0) / D, -0.004, 0.004); }
      return onSurf(bootP, a, clamp(b, -0.018, 0.2), off);
    };
  };
  const CX = 0.0634;
  const heelAt = chart((p) => [Math.atan2(p.x - CX, -0.045 - p.z), p.y], 0.03, 1); // (方位角[0=後], y)
  const toeAt = chart((p) => [Math.atan2(p.x - CX, p.y - 0.012), p.z], 0.03, 1); // (繞腳軸角[0=上], z)

  /* ───────── 幾何工具 ───────── */
  const reUV = (g, f) => { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) { const [u, v] = f(U.getX(i), U.getY(i)); U.setXY(i, u, v); } return g; };
  /** 貼面凸起飾條（尖角斜接）。Q=[{p,n}]，w 半寬|fn(t)，h 高 */
  const strip = (Q, w, h, { closed = false, lift = 0, crown = 1, slim = false } = {}) => {
    const n = Q.length, W = typeof w === 'function' ? w : () => w, at = (i) => Q[closed ? (i + n) % n : clamp(i, 0, n - 1)], S = [];
    for (let i = 0; i < n; i++) { const { p, n: N } = at(i), d0 = p.clone().sub(at(i - 1).p), d1 = at(i + 1).p.clone().sub(p); if (d0.lengthSq() < 1e-14) d0.copy(d1); if (d1.lengthSq() < 1e-14) d1.copy(d0); const s0 = d0.cross(N).normalize(), s1 = d1.cross(N).normalize(), m = s0.clone().add(s1).normalize(); S.push(m.multiplyScalar(1 / Math.max(0.42, m.dot(s0)))); }
    const X = slim ? [[-1, -0.0004], [0, h * crown], [1, -0.0004]] : [[-1, -0.0004], [-0.62, h * 0.94 * crown], [0.62, h * 0.94 * crown], [1, -0.0004]], K = X.length - 1, m = closed ? n : n - 1;
    return kit.smoothCrease(kit.grid((u, v) => { const j = Math.round(v * m), q = at(j), s = S[j % n], [x, y] = X[Math.round(u * K)]; return q.p.clone().addScaledVector(s, x * W(j / m)).addScaledVector(q.n, y + lift); }, K, m), 0.95);
  };
  /** 折線細分 → 貼面點 */
  const poly = (pts, S, sub = 1, closed = false) => { const o = []; const m = closed ? pts.length : pts.length - 1; for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; for (let k = 0; k < sub; k++) o.push(S(lerp(a[0], b[0], k / sub), lerp(a[1], b[1], k / sub))); } if (!closed) o.push(S(...pts[pts.length - 1])); return o; };
  /** 平滑曲線取樣（2D 控制點） */
  const spline = (pts, n, S) => { const c = kit.curve(pts.map((p) => [p[0], p[1], 0])); return Array.from({ length: n + 1 }, (_, i) => { const q = c(i / n); return S(q.x, q.y); }); };
  /** 菱形寶石：斜邊 + 檯面，刻面法線 */
  const gem = (S, cy, hx, up, dn, h) => {
    const R = (k, o) => [[0, up * k], [hx * k, 0], [0, -dn * k], [-hx * k, 0]].map(([x, y]) => S(x, cy + y, o).p), A = R(1, -0.0003), B = R(0.93, h * 0.55), C = R(0.45, h), pos = [], uv = [];
    const quad = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) { pos.push(p.x, p.y, p.z); uv.push(0, 0); } };
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(A[j], A[i], B[i], B[j]); quad(B[j], B[i], C[i], C[j]); } quad(C[0], C[3], C[2], C[1]);
    const g = new GX.BufferGeometry(); g.setAttribute('position', new GX.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new GX.Float32BufferAttribute(uv, 2)); return kit.smoothCrease(g, 0.2);
  };

  /* ───────── 貼圖圖集：左 = 襪 (theta,y)、右 = 靴 (phi,h) ───────── */
  const TS = 2048, SOCK = { x: 0.008, w: 0.592, y0: 0.18, y1: 0.76 }, BOOT = { x: 0.612, w: 0.372, y0: -0.02, y1: 0.30 };
  const uvIn = (R, t, k) => [R.x + R.w * (t / (2 * PI) + 0.5), 0.004 + 0.992 * (k - R.y0) / (R.y1 - R.y0)], WHITE = [0.996, 0.5];
  const px = (R) => (deg, y) => { const [u, v] = uvIn(R, deg * RAD, y); return [u * TS, (1 - v) * TS]; };
  const sP = px(SOCK), bP = px(BOOT);
  const pathOf = (x, pts, close) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); if (close) x.closePath(); };
  // 襪口金線：前方由菱形向兩側揚起，外側有如意垂飾
  const E0 = (th) => { const t = Math.abs(wrap(th)) / RAD, up = Math.pow(Math.sin(Math.min(t / 82, 1) * PI / 2), 0.78); return 0.6875 + 0.0505 * up - 0.014 * smooth(100, 180, t); };
  const goldLines = () => {
    const out = [], e = (d, o) => sP(d, E0(d * RAD) - o), run = (a, b, o) => { const r = []; for (let i = 0; i <= 40; i++) { const d = lerp(a, b, i / 40); r.push(e(d, o + 0.0045 * smooth(15, 70, Math.abs(d)))); } return r; };
    const pend = (c, s) => [[-29, 0.0150], [-22.5, 0.0156], [-18.5, 0.0196], [-21.5, 0.0268], [-18.5, 0.0342], [-9.5, 0.0425], [0, 0.0545]].map(([d, o]) => sP(c + s * d, lerp(E0(c * RAD), E0((c + s * d) * RAD), smooth(9, 22, -d)) - o)); // 垂飾一側輪廓
    const smoothPx = (P) => { const c = kit.curve(P.map((p) => [p[0], p[1], 0])); return Array.from({ length: 31 }, (_, i) => { const q = c(i / 30); return [q.x, q.y]; }); };
    for (const c of [98, -98]) { const L = smoothPx(pend(c, 1)), M = smoothPx(pend(c, -1)); if (c > 0) out.push([...run(9, c - 29, 0.0105), ...L], [...run(180, c + 29, 0.0105), ...M]); else out.push([...run(-9, c + 29, 0.0105), ...M], [...run(-180, c - 29, 0.0105), ...L]); const y = E0(c * RAD) - 0.0655; out.push([sP(c, y + 0.0098), sP(c + 6, y + 0.0066), sP(c + 10.5, y + 0.001), sP(c, y - 0.0135), sP(c - 10.5, y + 0.001), sP(c - 6, y + 0.0066), sP(c, y + 0.0098)]); }
    return out;
  };
  const seams = [[sP(0, 0.645), sP(0, 0.18)], [sP(180, 0.72), sP(180, 0.18)], [sP(-180, 0.72), sP(-180, 0.18)], [bP(0, 0.121), bP(0, 0.047)], [bP(180, 0.26), bP(180, 0.10)], [bP(-180, 0.26), bP(-180, 0.10)]];
  const blob = (x, [cx, cy], rx, ry, color, a) => { x.save(); x.translate(cx, cy); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, color); g.addColorStop(0.55, color); g.addColorStop(1, color + '00'); x.globalAlpha = a; x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); };
  const lav = '#c3c4dc';
  // 襪的手繪陰影：內側一道冷色柔影（前緣俐落、往後漸淡），以乘法疊上，保留往下的淡藍漸層
  const sockShade = (x) => {
    const inn = line([[0.18, -60], [0.27, -62], [0.36, -74], [0.44, -80], [0.52, -68], [0.565, -60], [0.62, -70], [0.70, -78], [0.76, -82]]), Y = Array.from({ length: 41 }, (_, i) => lerp(0.17, 0.77, i / 40));
    x.save(); x.beginPath(); x.rect(0, 0, 0.606 * TS, TS); x.clip(); x.globalCompositeOperation = 'multiply'; x.filter = 'blur(5px)';
    for (const [w, c] of [[0, '#dfe1f0'], [-15, '#e8eaf5']]) { const g = x.createLinearGradient(sP(-64, 0)[0], 0, sP(-158, 0)[0], 0); g.addColorStop(0, c); g.addColorStop(0.45, c); g.addColorStop(1, '#ffffff'); x.fillStyle = g; pathOf(x, [...Y.map((y) => sP(inn(y) + w, y)), sP(-160, 0.77), sP(-160, 0.17)], true); x.fill(); }
    x.restore();
  };
  const map = canvasTex(TS, TS, (x) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, TS, TS);
    const v = (y) => clamp((SOCK.y1 - y) / (SOCK.y1 - SOCK.y0)), split = Math.round(0.606 * TS);
    motif.vgrad(x, 0, 0, split, TS, [[0, PAL.white], [v(0.58), PAL.white], [v(0.47), '#eef2f5'], [v(0.36), '#dde9f0'], [v(0.27), '#cddfe9'], [1, '#c2d7e4']]);
    sockShade(x);
    // 膝下 U 形柔影（手繪感），外加膝窩橫褶
    x.save(); x.filter = 'blur(4px)'; { const g = x.createLinearGradient(0, sP(0, 0.575)[1], 0, sP(0, 0.500)[1]); g.addColorStop(0, '#c3c4dce6'); g.addColorStop(0.5, '#c9cbe0cc'); g.addColorStop(1, '#d6d9e800'); x.fillStyle = g; const U = [[-50, 0.588], [-40, 0.562], [-24, 0.5435], [0, 0.5375], [24, 0.5435], [40, 0.562], [50, 0.588]], D = [[43, 0.553], [36, 0.527], [24, 0.516], [0, 0.509], [-24, 0.516], [-36, 0.527], [-43, 0.553]]; const sm = (q) => { const c = kit.curve(q.map((p) => [...sP(...p), 0])); return Array.from({ length: 41 }, (_, i) => { const e = c(i / 40); return [e.x, e.y]; }); }; pathOf(x, [...sm(U), ...sm(D)], true); x.fill(); } x.lineCap = 'round'; x.strokeStyle = lav;
    x.globalAlpha = 0.35; x.lineWidth = 9; for (const s of [-1, 1]) for (const [a, b] of [[0.566, 0.560], [0.545, 0.550]]) { pathOf(x, [sP(176 * s, a), sP(150 * s, b), sP(126 * s, b + 0.004)]); x.stroke(); } x.restore();
    // 靴身：白，靴口與鞋底附近微微帶灰藍；皺褶暗部
    motif.vgrad(x, split, 0, TS - split - 24, TS, [[0, '#f1f1f3'], [0.2, PAL.white], [1, PAL.white]]);
    x.save(); x.filter = 'blur(2.5px)'; x.fillStyle = lav; const lens = ([ax, ay], [bx, by], [dx, dy], w0, w1) => { x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo((ax + bx) / 2 + dx, (ay + by) / 2 + dy - w0, bx, by); x.quadraticCurveTo((ax + bx) / 2 + dx, (ay + by) / 2 + dy + w1, ax, ay); x.fill(); };
    for (const s of [-1, 1]) for (const [a, h0, b, h1, dy, w0, w1, o] of [[181, 0.1340, 112, 0.1300, -6, 12, 26, 0.85], [181, 0.1585, 126, 0.1500, 4, 10, 16, 0.7], [122, 0.1425, 78, 0.1440, 5, 8, 12, 0.55], [98, 0.1290, 50, 0.1300, 6, 8, 16, 0.6], [62, 0.1240, 30, 0.1160, 3, 5, 9, 0.4]]) { x.globalAlpha = o; lens(bP(a * s, h0), bP(b * s, h1), [0, dy], w0, w1); } x.restore();
    x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#a4a6c0'; x.lineWidth = 2.6; for (const s of seams) { pathOf(x, s); x.stroke(); }
    const L = goldLines(); x.strokeStyle = PAL.goldDeep; x.lineWidth = 12.5; for (const p of L) { pathOf(x, p); x.stroke(); } x.strokeStyle = PAL.goldLight; x.lineWidth = 8; for (const p of L) { pathOf(x, p); x.stroke(); }
    x.fillStyle = '#ffffff'; x.fillRect(TS - 22, 0, 22, TS);
  });
  const mask = canvasTex(TS / 2, TS / 2, (x, w, h) => { x.fillStyle = '#00ff00'; x.fillRect(0, 0, w, h); x.scale(0.5, 0.5); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#ffff00'; x.lineWidth = 8; for (const p of goldLines()) { pathOf(x, p); x.stroke(); } }, { srgb: false });

  /* ───────── 材質 ───────── */
  const M = {
    skin: toon({ name: 'legs_skin', kind: 'skin', color: PAL.skin }),
    cloth: toon({ name: 'legs_cloth', kind: 'silk', map, mask, shade2: '#c3c6dd', thr2: 0.22 }),
    gold: toon({ name: 'gold', kind: 'metal', color: PAL.gold }),
    enamel: toon({ name: 'legs_enamel', kind: 'jade', color: '#6fb4b6', line: PAL.tealDeep }),
  };
  // 蒙皮：與身體一致，但膝上內側不混入另一條腿
  const W = (p) => { const k = smooth(0.87, 0.79, p[1]), o = {}; for (const [b, w] of anat.bodyWeights(p)) { if (b.startsWith('R_')) { o[b] = (o[b] || 0) + w * (1 - k); const l = 'L_' + b.slice(2); o[l] = (o[l] || 0) + w * k; } else o[b] = (o[b] || 0) + w; } const f = (o.L_foot || 0) + (o.L_toe || 0); if (f > 0) { const t = smooth(0.026, 0.074, p[2]) * smooth(0.115, 0.050, p[1]); o.L_foot = f * (1 - t); o.L_toe = f * t; } // 靴頭彎折放緩，飾條才不會陷進皮面
    return Object.entries(o).filter((e) => e[1] > 1e-4); };
  /* 半膝骨：永遠轉到大腿與小腿夾角的一半 → 彎膝時截面不塌陷、膝窩不起銳角。直接覆寫 updateMatrix，任何動畫／IK 都自動生效 */
  for (const S of ['L_', 'R_']) {
    const c = rig.rest[S + 'calf'], k = rig.bone(S + 'knee', S + 'thigh', c), calf = rig.map[S + 'calf'], base = k.position.clone(), I = new GX.Quaternion(), fw = new V3();
    k.updateMatrix = function () { this.quaternion.copy(I).slerp(calf.quaternion, 0.5); const b = Math.sqrt(Math.max(0, 1 - Math.min(1, calf.quaternion.w * calf.quaternion.w))); // sin(夾角/2)
      fw.set(0, 0, 1).applyQuaternion(this.quaternion); this.position.copy(base).addScaledVector(fw, 0.0055 * b); const b3 = b * b * b; this.scale.set(1 + 0.16 * b3, 1, 1 + 0.07 * b + 0.17 * b3); /* b³ 項：深屈時膝頭圓鈍飽滿(膝蓋骨)，行走的小角度幾乎不變 */ this.matrix.compose(this.position, this.quaternion, this.scale); this.matrixWorldNeedsUpdate = true; };
  }
  // 膝部權重前後不對稱：前面(膝蓋)寬而圓順；膝窩極窄 → 深屈時大腿與小腿各自保持飽滿、在膝窩處互相貼合(插入)，不會彎成中空的軟管
  const WK = (p) => { const w = W(p), y = p[1]; if (y > 0.655 || y < 0.465) return w; const o = [], t = w.reduce((a, [b, v]) => a + (/thigh|calf/.test(b) ? v : 0), 0), [, cz, , rz] = anat.legAt(y), q = smooth(0.75, -0.55, (p[2] - cz) / rz), h = lerp(0.070, 0.015, q), a = 1 - smooth(0.560, 0.560 + h, y), b = 1 - smooth(0.560 - h, 0.560, y); for (const e of w) if (!/thigh|calf/.test(e[0])) o.push(e); o.push(['L_thigh', t * (1 - a)], ['L_knee', t * (a - b)], ['L_calf', t * b]); return o.filter((e) => e[1] > 1e-4); };
  const add = (g, mat, o = {}) => {
    const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (!(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) > 0.1)) N.setXYZ(i, 0, 1, 0); // 退化點補法線，避免描邊爆刺
    rig.add(g, mat, { skin: WK, ...o }); const fx = (f) => (typeof f === 'function' ? (p, ...r) => f([-p[0], p[1], p[2]], ...r) : f);
    rig.add(kit.mirrorX(g), mat, { skin: kit.mirrorSkin(WK), ...o, color: fx(o.color), shade: fx(o.shade), outlineScale: fx(o.outlineScale) });
  };
  const flat = (g) => reUV(g, () => WHITE), lin = (hex) => { const c = new GX.Color(hex); return [c.r, c.g, c.b]; }, mixC = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  // 橫向取樣：前方較密
  const front = (u) => { const q = u * 2 - 1, a = Math.abs(q); return PI * Math.sign(q) * (0.80 * a + 0.20 * a * a); };

  /* ───────── 大腿皮膚 ───────── */
  const petalTop = line([[0, 0.687], [12, 0.7065], [30, 0.7270], [55, 0.7450], [78, 0.7590], [92, 0.7690], [97, 0.7735], [102, 0.7690], [116, 0.7580], [140, 0.7440], [160, 0.7355], [172, 0.7295], [180, 0.7242]]);
  const skinE = (th) => { const d = wrap(th) / RAD; return d > 0 ? Math.max(petalTop(d) - 0.003, E0(th)) : E0(th); };
  const squish = (th, y) => { const d = y - skinE(th); return d > -0.004 ? 0.0016 * gauss(d - 0.016, 0.018) : -0.001; }; // 襪口輕微擠出的軟肉
  add(kit.grid((u, v) => { const th = PI * (2 * u - 1), j = Math.round(v * 10), y = j ? lerp(skinE(th), 0.925, Math.pow((j - 1) / 9, 1.25)) : E0(th) - 0.012; return legP(th, y, squish(th, y)); }, 26, 10, { closedU: true }), M.skin, {
    color: (() => { const a = lin('#ffffff'), b = lin('#fde8e0'); return (p) => { const [cx, cz] = anat.legAt(p[1]), th = Math.atan2(p[0] - cx, p[2] - cz); return mixC(b, a, smooth(0.0, 0.020, p[1] - skinE(th) - 0.002)); }; })() });

  /* ───────── 過膝襪 ───────── */
  const sockOff = (th, y) => 0.0018 - 0.0065 * smooth(0.212, 0.188, y) /* 收進靴筒 */ - 0.0011 * gauss(y - E0(th), 0.012);
  const SR = [0.187, 0.208, 0.235, 0.263, 0.291, 0.318, 0.344, 0.369, 0.393, 0.416, 0.438, 0.459, 0.479, 0.498, 0.515, 0.531, 0.547, 0.562, 0.577, 0.594, 0.614, 0.640, 0.668].map((y) => (y - 0.187) / (0.690 - 0.187)).concat(1); // 膝部較密
  const NV = SR.length, sockY = (v, th) => lerp(0.187, E0(th), SR[Math.round(v * (NV - 1))]);
  add(reUV(kit.grid((u, v) => { const th = front(u), j = Math.round(v * NV); return j === NV ? legP(th, E0(th) - 0.0004, -0.0012) : legP(th, sockY(j / (NV - 1), th), sockOff(th, sockY(j / (NV - 1), th)) + (j === NV - 1 ? 0.0002 : 0)); }, 26, NV, { closedU: true }),
    (u, v) => { const th = front(u), j = Math.round(v * NV); return uvIn(SOCK, th, sockY(Math.min(1, j / (NV - 1)), th)); }), M.cloth, { outlineScale: (p) => { const [, cz, , rz] = anat.legAt(p[1]); return 1 - 0.95 * smooth(-0.1, -0.6, (p[2] - cz) / rz) * gauss(p[1] - 0.560, 0.030); } }); // 膝窩摺合處收掉描邊，避免外殼戳出黑點
  // 襪口：全圈細滾邊（內側金色收邊）
  const hem = []; for (let i = 0; i <= 22; i++) { const th = lerp(0, -PI, Math.pow(i / 22, 1.15)); hem.push(onSurf(legP, th, E0(th) - 0.0010, sockOff(th, E0(th)))); }
  add(strip(hem, (t) => 0.0013 * smooth(0, 0.05, t) + 0.0004, 0.0016, { slim: true }), M.gold);
  // 外側青色花瓣（尖端在正側）與金葉
  const goldLow = line([[0, 0.690], [22, 0.7185], [40, 0.7285], [58, 0.7355], [70, 0.7425], [80, 0.7560], [90, 0.7670], [97, 0.7700], [104, 0.7670], [114, 0.7530], [128, 0.7410], [150, 0.7310], [166, 0.7275], [180, 0.7230]]);
  const thOf = (p) => { const [cx, cz] = anat.legAt(p[1]); return Math.atan2(p[0] - cx, p[2] - cz); };
  // 花瓣片：下緣埋入底層、外面、圓上緣、內面（封閉剖面，不會露縫）
  const leaf = (t0, t1, lo, hi, base, o, nu) => { const PR = [[0, base, -0.0004], [0, o, 0.0010], [0.5, o + 0.0003, 0], [1, o + 0.0003, -0.0010], [1, o - 0.0016, -0.0004], [0.5, base - 0.0004, 0]]; return kit.grid((u, v) => { const d = lerp(t0, t1, u), a = lo(d), b = Math.max(hi(d), a + 1e-4), [k, f, dy] = PR[Math.round(v * 5)], y = clamp(lerp(a, b, k) + dy, Math.min(a, b) - 0.0006, b); return legP(d * RAD, y, f); }, nu, 5); };
  const tealC = lin(PAL.teal), tealL = lin('#79b3b6'), tealD = lin(PAL.tealDeep);
  await rest();
  add(flat(leaf(0.5, 179.5, (d) => E0(d * RAD) - 0.0030 * smooth(0, 14, d) * smooth(180, 166, d), (d) => petalTop(d) - 0.0018 * smooth(18, 30, d), 0.0008, 0.0027, 30)), M.cloth, { outlineScale: (p) => { const d = thOf(p) / RAD; return Math.max(0.05, smooth(0, 12, d) * smooth(180, 165, d)); }, color: (p) => { const [cx, cz] = anat.legAt(p[1]), th = Math.atan2(p[0] - cx, p[2] - cz); return mixC(tealC, tealL, smooth(0, 0.032, p[1] - E0(th))); } });
  const goldLeaf = (a, b, n) => leaf(a, b, goldLow, (d) => petalTop(d) + 0.0012, 0.0024, 0.0040, n);
  // 註：描邊倍率不可為 0（core 著色器會把該頂點丟到裁切空間外，與非 0 頂點相連時會拉出長刺）
  const olG = { outlineScale: (p) => { const d = thOf(p) / RAD; return Math.max(0.05, smooth(22, 34, d) * smooth(178, 160, d)); } }; add(goldLeaf(23, 179, 30), M.gold, olG);
  // 正面金菱形
  const S0 = (a, y) => legA(a, y, 0.0020);
  add(strip(poly([[0, 0.6855], [0.0105, 0.6665], [0, 0.6465], [-0.0105, 0.6665]], S0, 2, true), 0.0034, 0.0022, { closed: true }), M.gold);
  add(gem((a, y, o) => legA(a, y, 0.0020 + o), 0.6665, 0.0066, 0.0110, 0.0115, 0.0022), M.enamel);

  /* ───────── 靴身 ───────── */
  const dg = (f) => (th) => f(Math.abs(wrap(th)) / RAD);
  const topE = dg(line([[0, 0.2225], [8, 0.2300], [21, 0.2415], [45, 0.2550], [90, 0.2650], [135, 0.2718], [160, 0.2755], [180, 0.2768]]));
  const lowE = dg(line([[0, 0.1990], [8, 0.2120], [21, 0.2265], [45, 0.2425], [90, 0.2515], [135, 0.2568], [160, 0.2597], [180, 0.2608]]));
  const ROWS = [...Array(3).keys()].map((i) => ({ t: i / 3 })); // 前 3 列跟隨靴口曲線
  for (const h of [0.182, 0.1735, 0.1665, 0.1605, 0.1545, 0.1490, 0.1435, 0.1385, 0.1330, 0.1270, 0.1190, 0.110, 0.099, 0.087, 0.075, 0.063, 0.052, 0.042, 0.032, 0.022, 0.012, 0.003, -0.005, -0.011, -0.0152, -0.0178, -0.019]) ROWS.push({ h });
  const rowH = (v, th) => { const r = ROWS[ROWS.length - 1 - Math.round(v * (ROWS.length - 1))]; return r.h ?? lerp(topE(th) - 0.006, 0.182, r.t); };
  await rest();
  add(reUV(kit.grid((u, v) => bootP(front(u), rowH(v, front(u))), 26, ROWS.length - 1, { closedU: true }), (u, v) => uvIn(BOOT, front(u), rowH(v, front(u)))), M.cloth);
  // 青色翻口：內壁 → 圓邊 → 外翻面
  const CUFF = [(th) => legP(th, topE(th) - 0.034, 0.0036), (th) => bootP(th, topE(th) - 0.012, -0.0034), (th) => bootP(th, topE(th) - 0.0022, -0.0018), (th) => bootP(th, topE(th) + 0.0003, 0.0004), (th) => bootP(th, topE(th) - 0.0022, 0.0028), (th) => bootP(th, lowE(th) + 0.0010, 0.0024), (th) => bootP(th, lowE(th) - 0.0008, -0.0006)];
  add(flat(kit.grid((u, v) => CUFF[Math.round(v * (CUFF.length - 1))](front(u)), 28, CUFF.length - 1, { closedU: true, flip: true })), M.cloth, { color: (p, i) => { const r = Math.floor(i / 29); return r < 2 ? tealD : r < 3 ? mixC(tealD, tealC, 0.5) : tealC; } });
  // 金滾邊：沿翻口下緣一圈，前方收成兩股垂到菱形
  const ring = []; for (let i = 0; i <= 20; i++) { const th = lerp(17 * RAD, PI, i / 20); ring.push([th, lowE(th) - 0.0042]); }
  const strand = kit.curve([[0.0052, 0.1865, 0], [0.0041, 0.1935, 0], [0.0050, 0.2025, 0], [0.0084, 0.2130, 0], ...[ring[1]].map(([th, y]) => [0.0145, y - 0.0012, 0])]);
  const side = (s) => { const q = []; for (let i = 0; i < 7; i++) { const c = strand(i / 7); q.push(bootA(s * c.x, c.y)); } for (const [th, y] of ring.slice(1)) q.push(onSurf(bootP, s * th, y)); return s > 0 ? q : q.reverse(); };
  await rest();
  const R = side(1), Lh = side(-1); add(strip([...R, ...Lh.slice(1)], 0.0034, 0.0024), M.gold);
  const B0 = (a, h) => bootA(a, h, 0.0004);
  add(strip(poly([[0, 0.1935], [0.0118, 0.1760], [0, 0.1550], [-0.0118, 0.1760]], B0, 2, true), 0.0035, 0.0030, { closed: true }), M.gold);
  add(gem((a, h, o) => bootA(a, h, 0.0006 + o), 0.1757, 0.0074, 0.0115, 0.0128, 0.0028), M.enamel);
  add(gem((a, h, o) => bootA(a, h, 0.0002 + o), 0.1345, 0.0078, 0.0128, 0.0135, 0.0024), M.enamel);
  add(strip(poly([[0, 0.1478], [0.0082, 0.1345], [0, 0.1205], [-0.0082, 0.1345]], B0, 2, true), 0.0008, 0.0014, { closed: true }), M.gold);

  /* ───────── 鞋底 ───────── */
  const yT = line([[-0.085, 0.0745], [-0.066, 0.0715], [-0.047, 0.0655], [-0.030, 0.0585], [-0.014, 0.0480], [0.000, 0.0350], [0.012, 0.0235], [0.024, 0.0165], [0.040, 0.0148], [0.080, 0.0150], [0.110, 0.0160]]);
  const yB = line([[-0.085, 0.0600], [-0.060, 0.0580], [-0.040, 0.0530], [-0.026, 0.0465], [-0.012, 0.0350], [0.000, 0.0190], [0.010, 0.0065], [0.020, 0.0010], [0.032, 0.0], [0.070, 0.0003], [0.090, 0.0030], [0.102, 0.0065], [0.112, 0.0105]]);
  const soleTop = (p) => yT(p.z) + 0.0105 * Math.max(0, 1 - Math.abs(p.x - 0.0612) / 0.023) * smooth(0.074, 0.100, p.z);
  const gS = (ph, h) => { const p = bootP(ph, h); return p.y - soleTop(p); };
  const bis = (f, a, b) => { const fa = f(a) > 0; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (f(m) > 0 === fa) a = m; else b = m; } return (a + b) / 2; };
  const hs = bis((h) => gS(PI, h), 0.115, 0.075), he = bis((h) => gS(0, h), 0.0, -0.0189);
  const half = (s, n) => { // 半圈鞋緣：後跟 → 鞋尖，弧長重取樣
    const P = [bootP(PI, hs)]; for (let i = 1; i < 90; i++) { const t = i / 90, h = lerp(hs, he, t - 0.92 * Math.sin(2 * PI * t) / (2 * PI)); P.push(bootP(s * bis((ph) => gS(ph, h), 0, PI), h)); } P.push(bootP(0, he));
    const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1])); const o = []; let k = 0; for (let i = 0; i <= n; i++) { const d = L[L.length - 1] * i / n; while (k < L.length - 2 && L[k + 1] < d) k++; o.push(P[k].clone().lerp(P[k + 1], clamp((d - L[k]) / (L[k + 1] - L[k] || 1)))); } return o;
  };
  const NS = 24, O = half(1, NS), I = half(-1, NS), RG = [...O, ...I.slice(1, -1).reverse()], NR = RG.length;
  const RN = RG.map((_, i) => { const a = RG[(i + NR - 1) % NR], b = RG[(i + 1) % NR]; return new V3(b.z - a.z, 0, -(b.x - a.x)).normalize(); });
  const solePt = (i, o, y) => { const p = RG[i % NR].clone().addScaledVector(RN[i % NR], o); p.y = y(p); return p; };
  const botOff = (p) => yB(p.z), topAt = (i, d) => () => RG[i % NR].y + d;
  // 側壁輪廓：沿條（細圓邊）→ 凹線 → 微弧側壁 → 圓角收底
  const hl = (i) => smooth(-0.022, -0.040, RG[i % NR].z);
  const toeR = (i) => smooth(0.010, 0.060, RG[i % NR].z);
  const SP = [(i) => solePt(i, -0.0012, topAt(i, 0.0008)), (i) => solePt(i, 0.0019, topAt(i, 0.0006)), (i) => solePt(i, 0.0022, topAt(i, -0.0012)), (i) => solePt(i, 0.0012, topAt(i, -0.0026)), (i) => solePt(i, lerp(0.0006 - toeR(i) * 0.0002, 0.0014, hl(i)), (p) => botOff(p) + 0.0052), (i) => solePt(i, lerp(-0.0022 - toeR(i) * 0.0010, 0.0013, hl(i)), (p) => botOff(p) + 0.0018), (i) => solePt(i, lerp(-0.0068 - toeR(i) * 0.0032, 0.0012, hl(i)), botOff)], SN = SP.length - 1;
  add(kit.smoothCrease(kit.grid((u, v) => SP[Math.round(v * SN)](Math.round(u * NR)), NR, SN), 0.9), M.gold);
  add(kit.grid((u, v) => { const j = Math.round(v * NS), a = SP[SN](j), b = SP[SN]((NR - j) % NR); return a.lerp(b, u); }, 1, NS, { flip: true }), M.gold, { outline: false, color: '#b9a58c' });

  /* ───────── 粗跟 ───────── */
  const heelT = table([ // y, 半寬, 後緣 z, 前緣 z
    [0.0000, 0.0146, -0.0668, -0.0428], [0.0040, 0.0150, -0.0675, -0.0425], [0.0180, 0.0156, -0.0705, -0.0418], [0.0330, 0.0176, -0.0742, -0.0405], [0.0460, 0.0212, -0.0782, -0.0375], [0.0560, 0.0246, -0.0808, -0.0325], [0.0640, 0.0262, -0.0816, -0.0260]]);
  const HZ = -0.050, polar = RG.filter((p) => p.z < -0.012).map((p) => [Math.atan2(p.x - CX, p.z - HZ), Math.hypot(p.x - CX, p.z - HZ)]).sort((a, b) => a[0] - b[0]);
  const soleR = (a) => { for (let i = 1; i < polar.length; i++) if (a <= polar[i][0]) { const [a0, r0] = polar[i - 1], [a1, r1] = polar[i]; return lerp(r0, r1, clamp((a - a0) / (a1 - a0))); } return polar[polar.length - 1][1]; };
  const heelP0 = (a, y, o = 0) => { const [w, zb, zf] = heelT(y), c = Math.cos(a), s = Math.sin(a), n = c > 0 ? 5 : 2.5, r = Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, -1 / n), zc = lerp(zb, zf, 0.56), z = zc + (c > 0 ? zf - zc + o : zc - zb + o) * c * r; return new V3(CX + 0.0004 + (w + o) * s * r, y, z); };
  const heelP = (a, y, o = 0) => { const p = heelP0(a, y, o), dx = p.x - CX, dz = p.z - HZ, d = Math.hypot(dx, dz), k = Math.min(1, (soleR(Math.atan2(dx, dz)) + 0.0012) / d); p.x = CX + dx * k; p.z = HZ + dz * k; p.y = Math.min(y, yB(p.z) + 0.0025); return p; }; // 不超出鞋底輪廓、上緣埋入鞋底
  const HY = [0, 0.0045, 0.0052, 0.018, 0.032, 0.043, 0.053, 0.064];
  add(kit.grid((u, v) => { const j = Math.round(v * 7); return heelP(PI * (2 * u - 1), HY[j], j < 2 ? 0.0008 : 0); }, 18, 7, { closedU: true }), M.gold);
  add(kit.grid((u, v) => heelP(PI * (2 * u - 1), 0, 0.0008 - 0).lerp(new V3(CX, 0, -0.0545), 1 - v), 18, 1, { closedU: true }), M.gold, { outline: false, color: '#a8957c' });

  /* ───────── 後跟金護片：雲頭尖拱 ───────── */
  const cEdge = line([[0, 0.1240], [6, 0.1198], [13, 0.1135], [20, 0.1055], [26, 0.0980], [30, 0.0968], [36, 0.0968], [46, 0.0940], [58, 0.0880], [69, 0.0800], [79, 0.0695], [86, 0.0620]]);
  const AM = 84, cLow = (d) => { const p = heelAt([d * RAD, 0.069]).p; return yT(p.z) - 0.0020; };
  const lowC = Array.from({ length: 23 }, (_, i) => cLow(lerp(AM, -AM, i / 22)));
  await rest();
  add(kit.grid((u, v) => { const d = lerp(AM, -AM, u), j = Math.round(v * 4), y0 = lowC[Math.round(u * 22)], y1 = Math.max(cEdge(Math.abs(d)), y0 + 0.0002); return heelAt([d * RAD, lerp(y0, y1, Math.min(1, j / 3))], j === 4 ? -0.0004 : 0.0013).p; }, 22, 4), M.gold);
  add(strip(Array.from({ length: 33 }, (_, i) => { const d = lerp(80, -80, i / 32); return heelAt([d * RAD, cEdge(Math.abs(d))], 0.0004); }), 0.0013, 0.0022, { slim: true }), M.gold);

  /* ───────── 鞋頭如意金飾 ───────── */
  const DS = 0.00056, T0 = (d, z) => toeAt([d / DS * RAD, z], 0.0006); // 角度以腳背半徑換成公尺，曲線參數才均勻
  const ruyi = [[0, 0.0470], [9, 0.0530], [16, 0.0590], [17, 0.0650], [14, 0.0705], [19, 0.0765], [28, 0.0760], [33, 0.0690], [38, 0.0610], [48, 0.0540], [60, 0.0470], [72, 0.0380], [83, 0.0290], [88, 0.0265]].map(([d, z]) => [d * DS, z]);
  const hf = spline(ruyi, 26, T0), hm = spline(ruyi.map(([a, z]) => [-a, z]), 26, T0);
  add(strip([...hf.reverse(), ...hm.slice(1)], (t) => 0.0021 + 0.0010 * gauss(Math.abs(t - 0.5) - 0.2, 0.12), 0.0020), M.gold);
  add(gem((a, y, o) => toeAt([a / 0.034, -y], 0.0008 + o), -0.0590, 0.0034, 0.0052, 0.0052, 0.0018), M.gold);

  shared.legs = { bootP, legP, stockingTop: E0 };
  return { materials: M, stockingTop: E0, bootTop: topE };
}
