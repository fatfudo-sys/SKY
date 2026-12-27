// 79-map-ink-1-brush.js — 輿圖的筆墨：青綠山水的畫法（紙、線、峰、樹、屋、橋、雲）。只管「怎麼畫」，不認得任何地方。
//   座標一律是畫布像素；k＝每公尺幾個像素；亂數全由種子來，同一處永遠畫成同一個樣子。說明見 docs/modules/inkmap.md
const XX = window.XX;
const I = XX.mapInk = XX.mapInk || {};
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t), step = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1));
const rng = s => { let a = (s * 2654435761) >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const h2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 7, y * 2.1 + 3) * .3 + noise(x * 4.3 + 1, y * 4.3 + 9) * .15;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], rgb = (c, a) => a == null ? 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')' : 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a.toFixed(3) + ')';
// 顏料：絹底、石綠、石青、赭石、泥金、墨
const C = {
  paper: [206, 184, 146], paperL: [226, 208, 172], paperD: [128, 102, 70], ink: [38, 29, 22], inkB: [66, 48, 34],
  gold: [214, 160, 74], goldL: [230, 182, 98], goldD: [178, 122, 52], rim: [92, 62, 42],
  jade: [66, 132, 108], jade2: [98, 158, 124], azur: [72, 108, 116], slate: [104, 116, 100], umber: [124, 104, 80], earth: [150, 122, 90],
  water: [112, 164, 142], waterL: [166, 202, 172], waterD: [42, 98, 90], roof: [70, 122, 108], roofD: [40, 72, 70], grey: [104, 108, 104], wall: [224, 206, 170], red: [150, 62, 42], wood: [112, 74, 46], cloud: [238, 226, 200]
};
const path = (g, p, close) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); if (close) g.closePath(); };
const poly = (g, p, fill, stroke, lw) => { g.beginPath(); path(g, p, true); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw || 1; g.strokeStyle = stroke; g.stroke(); } };
// 一筆：入筆細、中間按、收筆尖；只把輪廓加進目前的路徑，一座山的所有筆畫一次填
function brush(g, p, w, taper) {
  const n = p.length >> 1; if (n < 2) return; const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1) * 2, b = Math.min(n - 1, i + 1) * 2, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], d = Math.hypot(dx, dy) || 1, t = i / (n - 1);
    const e = taper === 0 ? .55 + .45 * Math.sin(t * Math.PI) : taper === 1 ? (1 - t) * .95 + .05 : Math.sin(Math.pow(t, .7) * Math.PI) * .85 + .15, q = w * .5 * e * (.8 + .4 * h2(p[i * 2] * 3, p[i * 2 + 1] * 3 + i));
    L.push(p[i * 2] - dy / d * q, p[i * 2 + 1] + dx / d * q); R.push(p[i * 2] + dy / d * q, p[i * 2 + 1] - dx / d * q);
  }
  g.moveTo(L[0], L[1]); for (let i = 1; i < n; i++) g.lineTo(L[i * 2], L[i * 2 + 1]); for (let i = n - 1; i >= 0; i--) g.lineTo(R[i * 2], R[i * 2 + 1]); g.closePath();
}

// ---- 紙：一小塊絹紋重複鋪；水漬與舊黃由 3-paint 依世界座標上 ------------------------------------------------------------------
let TILE = null;
function* silkSteps() {      // 一次做 16 行，免得頭一張圖卡一下
  if (TILE) return TILE; const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, wrap = (x, y, s) => { const q = n / s; return noiseW(x / s, y / s, q); };
  for (let y = 0; y < n; y++) { if (!(y & 15)) yield; for (let x = 0; x < n; x++) {      // 橫紋長、縱紋短；四邊接得起來
    const a = wrap(x, y * 7, 16) - .5, b = h2(x, y) - .5, w = wrap(x * 5, y, 16) - .5, f = wrap(x, y, 8) - .5, v = a * 34 + b * 20 + w * 16 + f * 12, o = (y * n + x) * 4;
    d[o] = d[o + 1] = d[o + 2] = v < 0 ? 40 : 255; d[o + 2] = v < 0 ? 20 : 230; d[o + 3] = Math.min(60, Math.abs(v) * 1.15);
  } }
  g.putImageData(im, 0, 0); return TILE = c;
}
const silk = () => { let r; const g = silkSteps(); do r = g.next(); while (!r.done); return r.value; };
function noiseW(x, y, q) { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j), m = a => ((a % q) + q) % q; return lerp(lerp(h2(m(i), m(j)), h2(m(i + 1), m(j)), u), lerp(h2(m(i), m(j + 1)), h2(m(i + 1), m(j + 1)), u), v); }

// ---- 山 -----------------------------------------------------------------------------------------------------------------
// 一塊石＝一根「指」：外輪廓、由上而下淡掉的石綠、幾道皴。山峰由幾根指前後疊成，後高前低。
// sh 0 圓頂石指 1 肩聳 2 尖峰 3 平崖 4 緩丘
function finger(g, x, y, w, h, sh, top, bot, R, o) {
  const n = o.fine ? 13 : 9, L = [], hw = w / 2, lean = (R() - .5) * w * .34, k1 = 2 + (R() * 3 | 0), ph = R() * 6, amp = (sh === 2 ? .05 : .045) * w, pw = sh === 0 ? 2.5 + R() * 1.1 : sh === 1 ? 1.7 : sh === 2 ? 1.02 + R() * .2 : sh === 3 ? 4.5 : 1.7, as = (R() - .5) * .5;
  for (let i = 0; i <= n; i++) {
    let u = i / n * 2 - 1; u = Math.sign(u) * Math.pow(Math.abs(u), .82); const a = Math.abs(u), v = clamp(u + as * (1 - a) * .5, -1, 1);
    let t = 1 - Math.pow(Math.abs(v), pw); if (sh === 2) t = Math.pow(t, 1.12); if (sh === 1) t = Math.max(t * .82, 1 - Math.pow(Math.min(1, Math.abs(v - .25) * 1.9), 1.7));
    if (sh === 0) t = Math.pow(Math.max(0, t), .56);
    const b = Math.abs(Math.sin((u + 1) * k1 * 1.57 + ph)) * amp * (1 - a * .4) * (i && i < n ? 1 : 0), foot = a > .8 ? (a - .8) * 5 : 0;
    L.push(x + u * hw * (1 + foot * .1) + lean * t + (o.fine ? (h2(i, ph * 99) - .5) * w * .03 : 0), y - Math.max(0, t) * h - b + foot * h * .02);
  }
  const G = g.createLinearGradient(0, y - h, 0, y + h * .04); G.addColorStop(0, rgb(top)); G.addColorStop(.42, rgb(mix(top, bot, .42))); G.addColorStop(.78, rgb(bot, o.fade ? .8 : 1)); G.addColorStop(1, rgb(bot, 0));
  g.beginPath(); path(g, L); g.fillStyle = G; g.fill();
  const lw = o.lw, F = [];      // 皴：從輪廓往下走的長線，越近山腳越往外撇
  const m = o.folds == null ? 1 + (R() * 2.3 | 0) : o.folds;
  for (let q = 0; q < m; q++) {
    const i = clamp(Math.round(n * (.24 + .52 * (q + .25 + R() * .5) / m)), 1, n - 1), x0 = L[i * 2], y0 = L[i * 2 + 1], ln = (y - y0) * (.42 + R() * .42), u = (x0 - x - lean) / hw, bow = (u * .24 + (R() - .5) * .16) * w, s = [], st = .05 + R() * .16;
    for (let j = 0; j <= 5; j++) { const t = j / 5; s.push(x0 + (x - x0 + lean * .2) * .16 * Math.sin(t * 2.6) + bow * t * t, y0 + (y - y0) * st * .4 + ln * t); } F.push(s);
  }
  if (o.wash && o.fine) {      // 頂上一抹亮石綠
    const q = L.slice(4, (n - 1) * 2), z = []; for (let i = 0; i < q.length; i += 2) z.push(lerp(q[i], x + lean, .2), q[i + 1] + h * .06); for (let i = q.length - 2; i >= 0; i -= 2) z.push(lerp(q[i], x + lean * .7, .34), q[i + 1] + h * (.2 + .1 * R()));
    g.beginPath(); path(g, z, true); g.fillStyle = rgb(mix(top, [178, 206, 150], .5), .34); g.fill();
  }
  if (o.fine) { g.beginPath(); brush(g, L, lw * 1.9, o.fade ? 2 : 0); g.fillStyle = o.ink; g.fill(); g.beginPath(); for (const s of F) brush(g, s, lw * 1.35, 1); g.fillStyle = o.ink2; g.fill(); }
  else { g.lineWidth = lw * 1.12; g.strokeStyle = o.ink; g.beginPath(); path(g, L); g.stroke(); if (F.length) { g.lineWidth = lw * .72; g.strokeStyle = o.ink2; g.beginPath(); for (const s of F) path(g, s); g.stroke(); } }
}
// 一座山：主峰一根，左右肩、前面的矮石依次疊上。tone 0…1＝石綠…赭墨，az＝偏石青
function peak(g, x, y, w, h, seed, o) {
  const R = rng(seed), px = Math.max(w, h), pl = o.pale || 0, al = (o.a == null ? .88 : o.a) * (1 - pl * .5), S = { fine: px > 26, lw: o.lw, ink: rgb(mix(C.ink, C.inkB, pl), al), ink2: rgb(mix(C.ink, C.inkB, .5), al * .6), fade: o.fade, wash: pl < .4 };
  const hue = mix(mix(C.jade, C.jade2, R() * .8), C.azur, clamp(o.az + (R() - .5) * .3, 0, 1)), D = o.dark || 0, top = mix(mix(mix(hue, C.slate, clamp(o.tone * .9 + (R() - .5) * .3, 0, 1)), C.paper, pl * .5), [58, 50, 56], D * .9), bot = mix(mix(mix(mix(C.slate, C.umber, .62 + R() * .25), C.earth, o.tone * .6), C.paper, pl * .6), [104, 90, 90], D * .85), sh = o.sh;
  if (o.one || px < 9) { S.folds = px < 9 ? 1 : 2; finger(g, x, y, w, h, sh, top, bot, R, S); return; }
  const c = [], n = sh === 4 ? 2 : 1 + (R() * 2.6 | 0); finger(g, x + (R() - .5) * w * .16, y - h * .05, w * (sh === 2 ? .8 : .56 + R() * .14), h * .96, sh, top, bot, R, S);
  let d = R() < .5 ? 1 : -1; for (let i = 0; i < n; i++) { const q = .2 + R() * .2 + (i > 1 ? .08 : 0); c.push([x + d * q * w, y - h * .03 * R(), w * (.36 + R() * .2), h * clamp(.92 - q * 1.1 + (R() - .5) * .36, .3, .9), sh === 2 ? (R() < .6 ? 2 : 0) : R() < .82 ? 0 : 1]); d = -d; }
  if (R() < .75) c.push([x + (R() - .5) * w * .5, y + h * .03, w * (.3 + R() * .22), h * (.26 + R() * .24), 0]);
  c.sort((a, b) => b[3] - a[3]);
  for (const q of c) { const t = 1 - q[3] / h; finger(g, q[0], q[1], q[2], q[3], q[4], mix(top, bot, t * .5 + (R() - .5) * .14), bot, R, S); }
}
// 平遠皴：山腳與雲氣之間幾道橫線
function flats(g, x, y, w, seed, lw, a) { const R = rng(seed), n = 2 + (R() * 3 | 0); g.beginPath(); for (let i = 0; i < n; i++) { const q = w * (.3 + R() * .4), xx = x + (R() - .5) * w * .6, yy = y + (i - n / 2) * w * .075, L = [], m = 6; for (let j = 0; j <= m; j++) { const u = j / m; L.push(xx + (u - .5) * q * 2, yy - Math.sin(u * Math.PI) * w * .025 * (1 + R()) - (j === 2 || j === 3 ? w * .02 * R() : 0)); } brush(g, L, lw * 1.25, 0); } g.fillStyle = rgb(C.inkB, .5 * a); g.fill(); }
// 遠山：一兩筆淡墨輪廓、一片平塗的影子，浮在空紙上
function farHill(g, x, y, w, h, seed, k, a) {
  const R = rng(seed), m = 1 + (R() * 2.6 | 0), col = mix(C.jade, mix(C.slate, C.umber, .4), R() * .9);
  g.fillStyle = rgb(C.paperD, .16 * a); g.beginPath(); for (let i = 0; i < 3; i++) { const q = w * (.7 + R() * .8), xx = x + (R() - .5) * w * .8, yy = y + (i - 1) * h * .12; g.moveTo(xx - q, yy); g.quadraticCurveTo(xx, yy - h * .16, xx + q, yy); g.quadraticCurveTo(xx, yy + h * .1, xx - q, yy); } g.fill();
  const P = []; for (let i = 0; i < m; i++) P.push([x + (i ? (R() - .5) * w * 1.1 : 0), y + i * h * .07, w * (i ? .5 + R() * .25 : 1), h * (i ? .38 + R() * .25 : 1)]);
  for (const p of P) {
    const L = [], n = 14, s = .3 + R() * .4, j = R() * 50; for (let i = 0; i <= n; i++) { const u = i / n, d = u < s ? u / s : (1 - u) / (1 - s), t = Math.pow(d, 1.35 + .3 * Math.sin(j)) * (1 - .22 * Math.abs(Math.sin(u * 9 + j)) * (1 - d * d)); L.push(p[0] + (u - .5) * p[2] * 1.25, p[1] - t * p[3]); }
    const G = g.createLinearGradient(0, p[1] - p[3], 0, p[1]); G.addColorStop(0, rgb(col, .82 * a)); G.addColorStop(1, rgb(mix(col, C.paper, .5), .25 * a)); g.beginPath(); path(g, L); g.fillStyle = rgb(mix(C.paper, C.paperD, .12), .8); g.fill(); g.fillStyle = G; g.fill();
    g.beginPath(); brush(g, L, 1.5 * k, 2); const tp = L.indexOf(Math.min(...L.filter((v, i) => i & 1))); for (let q = 0; q < 3; q++) { const x0 = L[tp - 1] + (q - 1) * p[2] * .05, y0 = L[tp] + p[3] * (.08 + q * .05), d = (q - 1) * p[2] * .22; brush(g, [x0, y0, x0 + d * .3, y0 + p[3] * .25, x0 + d, y0 + p[3] * (.5 + R() * .2)], 1.1 * k, 1); } g.fillStyle = rgb(C.ink, .62 * a); g.fill();
  }
}

// ---- 樹：0 闊葉 1 柳／細枝 2 松 3 竹 4 楓 5 花 ------------------------------------------------------------------------------
const LEAF = [[74, 108, 74], [98, 132, 84], [44, 88, 76], [84, 128, 76], [184, 92, 48], [198, 132, 120]];
function tree(g, x, y, s, kind, seed, lw) {
  const R = rng(seed), ink = rgb(C.ink, .88), col = mix(LEAF[kind] || LEAF[0], C.ink, R() * .16);
  if (s < 5) { g.fillStyle = rgb(col, .95); g.beginPath(); if (kind === 2) { g.moveTo(x - s * .4, y); g.lineTo(x, y - s * 1.1); g.lineTo(x + s * .4, y); } else g.ellipse(x, y - s * .55, s * .46, s * .42, 0, 0, TAU); g.fill(); g.lineWidth = lw * .7; g.strokeStyle = rgb(C.ink, .7); g.stroke(); return; }
  if (kind === 3) {      // 竹：幾竿一叢，竿頭微垂，葉是一撇一撇的「个」字
    const n = 5; g.lineWidth = Math.max(lw * .8, s * .035); g.strokeStyle = rgb([92, 118, 70]); const T = []; g.beginPath(); for (let i = 0; i < n; i++) { const a = x + (i - (n - 1) / 2) * s * .15, h = s * (.95 + R() * .45), b = ((i - (n - 1) / 2) * .09 + (R() - .5) * .12) * s; g.moveTo(a, y - R() * s * .06); g.quadraticCurveTo(a, y - h * .65, a + b, y - h); T.push([a, b, h]); } g.stroke();
    for (const c of [rgb([48, 84, 58]), rgb([98, 128, 80])]) { g.fillStyle = c; g.beginPath(); for (const t of T) for (let j = 0; j < 4; j++) { const u = .45 + j * .17 + R() * .08, X = t[0] + t[1] * u * u, Y = y - t[2] * u, q = s * (.15 + R() * .07); for (const d of [-1, 0, 1]) { const e = d * .8 + (R() - .5) * .4, ex = X + Math.sin(e) * q * 1.2, ey = Y + Math.cos(e) * q * .8; g.moveTo(X, Y); g.quadraticCurveTo((X + ex) / 2 + q * .14, (Y + ey) / 2 - q * .1, ex, ey); g.quadraticCurveTo((X + ex) / 2 - q * .14, (Y + ey) / 2 + q * .05, X, Y); } } g.fill(); } return;
  }
  const h = s * (kind === 2 ? 1.25 : 1), b = (R() - .5) * s * .3, T = [x, y, x + b * .5, y - h * .28, x + b, y - h * .62];
  g.beginPath(); brush(g, T, Math.max(lw * 1.8, s * .12), 1); brush(g, [x + b * .5, y - h * .3, x + b * .5 + s * .2, y - h * .5, x + b * .5 + s * .3, y - h * .58], Math.max(lw, s * .06), 1); g.fillStyle = rgb(C.inkB); g.fill();
  if (kind === 1) { g.lineWidth = lw * .75; g.strokeStyle = rgb(mix(col, C.ink, .2)); g.beginPath(); const cx = x + b, cy = y - h * .82; for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; g.moveTo(cx + u * s * .1, cy); g.quadraticCurveTo(cx + u * s * .5, cy - s * .1, cx + u * s * .52, cy + s * (.35 + R() * .3)); } g.stroke(); g.fillStyle = rgb(col, .55); g.beginPath(); g.ellipse(cx, cy + s * .08, s * .42, s * .2, 0, 0, TAU); g.fill(); return; }
  const m = kind === 2 ? 4 : 5; g.lineWidth = lw * .9;      // 松：平展的針葉雲片；其餘：一團團葉
  for (let i = 0; i < m; i++) {
    let cx, cy, rx, ry; if (kind === 2) { const t = i / (m - 1); cx = x + b * (.4 + t * .6) + (i & 1 ? 1 : -1) * s * .17 * (1 - t); cy = y - h * (.46 + t * .5); rx = s * (.4 - t * .17); ry = s * .13; } else { const a = i / m * TAU + R(); cx = x + b + (i < m - 1 ? Math.cos(a) * s * .26 : 0); cy = y - h * .72 + (i < m - 1 ? Math.sin(a) * s * .17 : -s * .04); rx = s * (.22 + R() * .06); ry = s * (.18 + R() * .05); }
    g.beginPath(); const e = 9; for (let j = 0; j <= e; j++) { const a = j / e * TAU, q = 1 + .13 * Math.sin(j * 4.1 + i + seed), X = cx + Math.cos(a) * rx * q, Y = cy + Math.sin(a) * ry * q; if (j) g.quadraticCurveTo(cx + Math.cos(a - .35) * rx * 1.18, cy + Math.sin(a - .35) * ry * 1.18, X, Y); else g.moveTo(X, Y); }
    g.fillStyle = rgb(mix(col, [150, 172, 110], i / m * .22)); g.fill(); g.strokeStyle = rgb(C.ink, .72); g.stroke();
  }
  if (s > 12) { g.fillStyle = rgb(C.ink, .5); g.beginPath(); for (let i = 0; i < s * .6; i++) { const X = x + b + (R() - .5) * s * .62, Y = y - h * (kind === 2 ? .45 + R() * .5 : .55 + R() * .32), q = lw * .5; g.moveTo(X + q, Y); g.arc(X, Y, q, 0, TAU); } g.fill(); }
}
function tuft(g, x, y, s, seed, lw) { const R = rng(seed); g.beginPath(); for (let i = 0; i < 5; i++) { const u = i - 2; g.moveTo(x + u * s * .1, y); g.quadraticCurveTo(x + u * s * .14, y - s * .4, x + u * s * .3, y - s * (.75 - Math.abs(u) * .13 + R() * .15)); } g.lineWidth = lw * .7; g.strokeStyle = rgb([72, 96, 62], .8); g.stroke(); }

// ---- 屋：斜看下去（平面壓扁成六成、往上抬高度），方向與大小都是真的 --------------------------------------------------------------------
// o: { roof, wall, hip, tiers, base, lw, thatch, open }；w 面闊 d 進深（像素），yaw 是世界朝向（畫布上 +x 向左、+z 向上）
function house(g, x, y, w, d, yaw, h, o) {
  const lw = o.lw, ink = rgb(C.ink, .92), fx = -Math.sin(yaw), fy = -Math.cos(yaw), rx = -fy, ry = fx;      // f 前方、r 右方（畫布）
  const P = (a, b, z) => [x + rx * a + fx * b, y + (ry * a + fy * b) * .6 - z], face = (p, f, s) => { g.beginPath(); path(g, [].concat(...p), true); g.fillStyle = f; g.fill(); if (s !== 0) { g.lineWidth = lw; g.strokeStyle = ink; g.stroke(); } };
  const roof = o.thatch ? [172, 142, 88] : o.roof || C.roof, wall = o.wall || C.wall; let hw = w / 2, hd = d / 2, z0 = 0, H = h; g.lineJoin = 'round';
  if (o.base) { const e = o.base, bz = h * .16; for (const [a, b, s] of [[[-1, 1], [1, 1], fy], [[1, 1], [1, -1], ry], [[1, -1], [-1, -1], -fy], [[-1, -1], [-1, 1], -ry]]) if (s > .02) face([P(a[0] * (hw + e), a[1] * (hd + e), 0), P(b[0] * (hw + e), b[1] * (hd + e), 0), P(b[0] * (hw + e), b[1] * (hd + e), bz), P(a[0] * (hw + e), a[1] * (hd + e), bz)], rgb([176, 158, 126])); face([P(-hw - e, hd + e, bz), P(hw + e, hd + e, bz), P(hw + e, -hd - e, bz), P(-hw - e, -hd - e, bz)], rgb([206, 184, 142])); z0 = bz; }
  for (let t = 0; t < (o.tiers || 1); t++) {
    const wh = H * (t ? .34 : .5), rh = H * (t < (o.tiers || 1) - 1 ? .26 : .5), ov = Math.min(w, d) * .13;
    for (const [a, b, s, len] of [[[-1, 1], [1, 1], fy, w], [[1, 1], [1, -1], ry, d], [[1, -1], [-1, -1], -fy, w], [[-1, -1], [-1, 1], -ry, d]]) if (s > .02) {
      const q0 = P(a[0] * hw, a[1] * hd, z0), q1 = P(b[0] * hw, b[1] * hd, z0); face([q0, q1, [q1[0], q1[1] - wh], [q0[0], q0[1] - wh]], rgb(mix(wall, C.ink, s > .7 ? .02 : .2)));
      const n = Math.min(7, Math.max(2, Math.round(len / 5))); if (len > 7 && !o.plain) { g.beginPath(); for (let i = 1; i < n; i++) { const u = i / n; g.moveTo(lerp(q0[0], q1[0], u), lerp(q0[1], q1[1], u)); g.lineTo(lerp(q0[0], q1[0], u), lerp(q0[1], q1[1], u) - wh); } g.lineWidth = lw * 1.1; g.strokeStyle = rgb(o.post || C.wood); g.stroke(); }
      if (len > 9 && (a[1] === 1 && b[1] === 1 || s > .7)) { const m = P((a[0] + b[0]) / 2 * hw, (a[1] + b[1]) / 2 * hd, z0), e = Math.min(len * .13, 6), dx = (q1[0] - q0[0]) / len, dy = (q1[1] - q0[1]) / len; g.fillStyle = rgb(C.ink, .75); g.beginPath(); path(g, [m[0] - dx * e, m[1] - dy * e, m[0] + dx * e, m[1] + dy * e, m[0] + dx * e, m[1] + dy * e - wh * .72, m[0] - dx * e, m[1] - dy * e - wh * .72], true); g.fill(); }
    }
    const zE = z0 + wh, zR = zE + rh, long = w >= d, A = (long ? hw : hd) + ov, B = (long ? hd : hw) + ov, rl = o.hip === 1 ? 0 : o.hip ? Math.max(0, A - B * .9) : A, K = (a, b, z) => long ? P(a, b, z) : P(b, a, z), up = Math.max(ov * .75, Math.min(w, d) * .05);
    const last = t === (o.tiers || 1) - 1, topA = last ? rl : A * .74, topB = last ? 0 : B * .74, S = [];
    const c = [K(-A, B, zE + up), K(A, B, zE + up), K(A, -B, zE + up), K(-A, -B, zE + up)], r1 = K(-topA, topB, zR), r2 = K(topA, topB, zR), r3 = K(topA, -topB, zR), r4 = K(-topA, -topB, zR), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + up * 1.7];
    S.push([c[0], c[1], r2, r1, 0], [c[2], c[3], r4, r3, 0]); if (o.hip || !last) S.push([c[1], c[2], r3, r2, 1], [c[3], c[0], r1, r4, 1]); else if (rh > 2) S.push([c[1], c[2], r2, r2, 2], [c[3], c[0], r1, r1, 2]);
    S.sort((p, q) => (p[0][1] + p[1][1]) - (q[0][1] + q[1][1]));
    for (const p of S) {
      const m = mid(p[0], p[1]), lit = (p[0][1] + p[1][1]) / 2 > y - (zE + up) ? 0 : .16; g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.quadraticCurveTo(m[0], m[1], p[1][0], p[1][1]); g.lineTo(p[2][0], p[2][1]); g.lineTo(p[3][0], p[3][1]); g.closePath(); g.fillStyle = rgb(p[4] === 2 ? mix(wall, C.ink, .12) : mix(roof, C.ink, lit)); g.fill();
      if (p[4] !== 2) { const len = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), n = Math.round(len / Math.max(2.6, lw * 2.6)); if (len > 8 && !o.plain) { g.beginPath(); for (let i = 1; i < n; i++) { const u = i / n, e = 4 * u * (1 - u) * up * .85; g.moveTo(lerp(p[0][0], p[1][0], u), lerp(p[0][1], p[1][1], u) + e); g.lineTo(lerp(p[3][0], p[2][0], u), lerp(p[3][1], p[2][1], u)); } g.lineWidth = lw * .5; g.strokeStyle = rgb(C.ink, .42); g.stroke(); } }
      g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.quadraticCurveTo(m[0], m[1], p[1][0], p[1][1]); g.lineTo(p[2][0], p[2][1]); g.lineTo(p[3][0], p[3][1]); g.closePath(); g.lineWidth = lw; g.strokeStyle = ink; g.stroke();
    }
    if (last && rl > 0) { g.beginPath(); path(g, [r1[0], r1[1], r2[0], r2[1]]); g.lineWidth = lw * 2; g.strokeStyle = ink; g.stroke(); g.lineWidth = lw * .8; g.strokeStyle = rgb(mix(roof, [230, 214, 170], .55)); g.stroke(); }
    if (last && !rl) { g.fillStyle = ink; g.beginPath(); g.arc(r1[0], r1[1] - lw * 1.4, lw * 1.5, 0, TAU); g.fill(); }
    z0 = zE + rh * .72; hw *= .76; hd *= .76;
  }
}
// 正面小景（大門、塔、樓、壇）：s＝寬
function eave(g, x, y, w, h, col, lw, top) { const t = w * (top || .55); g.beginPath(); g.moveTo(x - w / 2, y - h * .22); g.quadraticCurveTo(x - w * .3, y + h * .1, x, y + h * .06); g.quadraticCurveTo(x + w * .3, y + h * .1, x + w / 2, y - h * .22); g.quadraticCurveTo(x + w * .34, y - h * .34, x + t / 2, y - h); g.lineTo(x - t / 2, y - h); g.quadraticCurveTo(x - w * .34, y - h * .34, x - w / 2, y - h * .22); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = lw; g.strokeStyle = rgb(C.ink, .95); g.stroke(); if (w > 12) { g.beginPath(); const n = Math.round(w / Math.max(2.8, lw * 2.6)); for (let i = 1; i < n; i++) { const u = i / n - .5; g.moveTo(x + u * w * .86, y - h * .02 - Math.abs(u) * h * .3); g.lineTo(x + u * t * .96, y - h * .96); } g.lineWidth = lw * .5; g.strokeStyle = rgb(C.ink, .45); g.stroke(); } g.beginPath(); path(g, [x - t / 2 - lw, y - h, x + t / 2 + lw, y - h]); g.lineWidth = lw * 1.9; g.strokeStyle = rgb(C.ink, .95); g.stroke(); }
const rect = (g, x, y, w, h, f, lw) => { g.fillStyle = f; g.fillRect(x, y, w, h); g.lineWidth = lw; g.strokeStyle = rgb(C.ink, .92); g.strokeRect(x, y, w, h); };
function gate(g, x, y, s, lw, o) {      // 牌坊式山門
  const col = rgb((o && o.roof) || C.roof), red = rgb(C.red), h = s * .62; for (const u of [-.42, -.17, .17, .42]) rect(g, x + u * s - s * .028, y - h * (Math.abs(u) < .3 ? .98 : .74), s * .056, h * (Math.abs(u) < .3 ? .98 : .74), red, lw * .8);
  rect(g, x - s * .46, y - h * .66, s * .92, s * .05, red, lw * .7); rect(g, x - s * .2, y - h * .92, s * .4, s * .12, rgb(C.wall), lw * .7); rect(g, x - s * .5, y - s * .03, s, s * .05, rgb([176, 158, 126]), lw * .7);
  eave(g, x - s * .32, y - h * .74, s * .38, s * .17, col, lw); eave(g, x + s * .32, y - h * .74, s * .38, s * .17, col, lw); eave(g, x, y - h * .98, s * .58, s * .22, col, lw);
}
function pagoda(g, x, y, s, n, lw, o) {
  const col = rgb((o && o.roof) || C.roof), H = s * .36; let w = s, yy = y; rect(g, x - s * .56, y - s * .1, s * 1.12, s * .12, rgb([176, 158, 126]), lw * .8); yy -= s * .1;
  for (let i = 0; i < n; i++) { const b = w * .62; rect(g, x - b / 2, yy - H * .62, b, H * .62, rgb(i & 1 ? C.wall : [206, 176, 130]), lw * .8); if (s > 11) { g.fillStyle = rgb(C.ink, .8); g.fillRect(x - b * .1, yy - H * .5, b * .2, H * .46); g.fillStyle = rgb(C.red); g.fillRect(x - b * .42, yy - H * .6, b * .1, H * .58); g.fillRect(x + b * .32, yy - H * .6, b * .1, H * .58); } yy -= H * .56; eave(g, x, yy, w, H * .42, col, lw, .56); yy -= H * .36; w *= .86; }
  g.beginPath(); path(g, [x - lw * 1.3, yy, x, yy - s * .42, x + lw * 1.3, yy]); g.fillStyle = rgb(C.ink); g.fill(); g.beginPath(); g.arc(x, yy - s * .12, lw * 1.7, 0, TAU); g.fill();
}
function pavilion(g, x, y, s, lw, o) { const col = rgb((o && o.roof) || C.roof), h = s * .5; rect(g, x - s * .46, y - s * .08, s * .92, s * .1, rgb([176, 158, 126]), lw * .7); g.beginPath(); for (const u of [-.36, -.13, .13, .36]) { g.moveTo(x + u * s, y - s * .06); g.lineTo(x + u * s, y - h); } g.lineWidth = Math.max(lw * 1.4, s * .055); g.strokeStyle = rgb(C.red); g.stroke(); rect(g, x - s * .38, y - s * .2, s * .76, s * .04, rgb(C.red), lw * .5); eave(g, x, y - h, s * 1.12, s * .42, col, lw, .1); g.fillStyle = rgb(C.ink); g.beginPath(); g.arc(x, y - h - s * .46, lw * 1.7, 0, TAU); g.fill(); }
function tower(g, x, y, s, lw, o) { const col = rgb((o && o.roof) || C.roof); rect(g, x - s * .5, y - s * .3, s, s * .32, rgb([170, 154, 126]), lw * .8); let yy = y - s * .3, w = s; for (let i = 0; i < 3; i++) { rect(g, x - w * .34, yy - s * .34, w * .68, s * .34, rgb(C.wall), lw * .8); g.beginPath(); for (const u of [-.28, -.1, .1, .28]) { g.moveTo(x + u * w, yy); g.lineTo(x + u * w, yy - s * .34); } g.lineWidth = lw * 1.3; g.strokeStyle = rgb(C.red); g.stroke(); yy -= s * .32; eave(g, x, yy, w * 1.08, s * .24, col, lw, i === 2 ? .1 : .6); yy -= s * .2; w *= .82; } }
function altar(g, x, y, s, lw) { for (let i = 0; i < 3; i++) { const w = s * (1 - i * .24), yy = y - i * s * .13; g.beginPath(); g.ellipse(x, yy, w / 2, w * .23, 0, 0, Math.PI); g.lineTo(x - w / 2, yy - s * .11); g.lineTo(x + w / 2, yy - s * .11); g.closePath(); g.fillStyle = rgb([168, 150, 122]); g.fill(); g.lineWidth = lw; g.strokeStyle = rgb(C.ink, .9); g.stroke(); g.beginPath(); g.ellipse(x, yy - s * .11, w / 2, w * .23, 0, 0, TAU); g.fillStyle = rgb([204, 186, 150]); g.fill(); g.stroke(); } }
function sword(g, x, y, s, a, lw) { const c = Math.cos(a), q = Math.sin(a), P = (u, v) => [x + c * u + q * v, y - (-q * u + c * v)]; poly(g, [].concat(P(-s * .06, 0), P(-s * .06, s * .7), P(s * .06, s * .7), P(s * .06, 0)), rgb([150, 158, 150]), rgb(C.ink, .9), lw * .7); poly(g, [].concat(P(-s * .2, s * .7), P(s * .2, s * .7), P(s * .2, s * .77), P(-s * .2, s * .77)), rgb(C.wood), rgb(C.ink, .9), lw * .7); poly(g, [].concat(P(-s * .05, s * .77), P(s * .05, s * .77), P(s * .05, s), P(-s * .05, s)), rgb(C.red), rgb(C.ink, .9), lw * .7); }
function cave(g, x, y, s, lw) { g.beginPath(); g.moveTo(x - s * .6, y); g.bezierCurveTo(x - s * .7, y - s * .9, x - s * .1, y - s * 1.1, x + s * .1, y - s); g.bezierCurveTo(x + s * .6, y - s * .95, x + s * .75, y - s * .3, x + s * .62, y); g.closePath(); g.fillStyle = rgb(C.slate); g.fill(); g.lineWidth = lw * 1.3; g.strokeStyle = rgb(C.ink, .92); g.stroke(); g.beginPath(); g.moveTo(x - s * .32, y); g.quadraticCurveTo(x - s * .34, y - s * .66, x, y - s * .68); g.quadraticCurveTo(x + s * .36, y - s * .62, x + s * .34, y); g.closePath(); g.fillStyle = rgb(C.ink, .92); g.fill(); }
// 橋：a→b（畫布），微拱，欄杆一根一根
function bridge(g, ax, ay, bx, by, w, lw, arch) {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2, n = Math.max(4, Math.min(24, Math.round(L / 4))), A = [], B = [], z = t => -arch * Math.sin(t * Math.PI);
  for (let i = 0; i <= n; i++) { const t = i / n; A.push(ax + dx * t + nx, ay + dy * t + ny + z(t)); B.push(ax + dx * t - nx, ay + dy * t - ny + z(t)); }
  const bk = B.slice(), P = A.slice(); for (let i = n; i >= 0; i--) P.push(bk[i * 2], bk[i * 2 + 1]);
  poly(g, P.map((v, i) => i & 1 ? v + Math.max(lw, w * .14) : v), rgb(C.ink, .8)); poly(g, P, rgb([176, 126, 74]), rgb(C.ink, .95), lw);
  g.beginPath(); for (let i = 0; i <= n; i++) { g.moveTo(A[i * 2], A[i * 2 + 1]); g.lineTo(bk[i * 2], bk[i * 2 + 1]); } g.lineWidth = lw * .6; g.strokeStyle = rgb(C.ink, .6); g.stroke();
  const up = Math.max(lw * 1.6, w * .24); for (const Q of [A, bk]) { g.beginPath(); for (let i = 0; i <= n; i++) { g.moveTo(Q[i * 2], Q[i * 2 + 1]); g.lineTo(Q[i * 2], Q[i * 2 + 1] - up); } path(g, Q.map((v, i) => i & 1 ? v - up : v)); g.lineWidth = lw * .9; g.strokeStyle = rgb(C.red); g.stroke(); }
}
// 雲：橫臥的細長白片，下緣平、上緣鼓；勾淡墨
function cloud(g, x, y, w, h, seed, lw, a) {
  const R = rng(seed), n = 2 + (R() * 4 | 0), T = [x - w / 2, y], pk = .25 + R() * .5; let px = x - w / 2;
  const go = () => { let q = x - w / 2; g.beginPath(); g.moveTo(q, y); for (const e of E) { g.quadraticCurveTo((q + e[0]) / 2, e[2], e[0], e[1]); q = e[0]; } g.quadraticCurveTo(x + w * .3, y + h * .42, x + w * .06, y + h * .2); g.quadraticCurveTo(x - w * .2, y + h * .46, x - w / 2, y); g.closePath(); }, E = [];
  for (let i = 0; i < n; i++) { const u = (i + .75 + R() * .5) / n, nx = i === n - 1 ? x + w / 2 : x - w / 2 + w * Math.min(.94, u), m = ((px + nx) / 2 - x) / w + .5, e = Math.max(0, 1 - Math.abs(m - pk) * 1.5); E.push([nx, y - (i < n - 1 ? h * .55 * e : 0), y - h * (.25 + e * 1.15)]); px = nx; }
  go(); g.fillStyle = rgb(C.cloud, a); g.fill(); g.lineWidth = lw * .7; g.strokeStyle = rgb(C.inkB, .5 * a); g.stroke();
}
I.B = { flats, C, TAU, clamp, lerp, sm, step, rng, h2, noise, fbm, mix, rgb, path, poly, brush, silk, silkSteps, finger, peak, farHill, tree, tuft, house, gate, pagoda, pavilion, tower, altar, sword, cave, bridge, cloud };
