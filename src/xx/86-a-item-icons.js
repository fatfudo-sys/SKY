// 86-a-item-icons.js — 物品圖像：全部以 Canvas2D 程式繪製（docs/modules/icons.md）
// XX.itemIcons = { def, has, canvas, url, tag, grade, fill, kit }. Design box 100×100, light from the upper left.
// This file holds the engine and the shared painting kit; painters live in 86-a2- (丹、天材、用品、草木), 86-b-, 86-c-.
const XX = window.XX = window.XX || {};
const D = document, INK = '#1c1620', TAU = Math.PI * 2, RAD = Math.PI / 180;
const items = () => (XX.townLife && XX.townLife.items) || {};

// ===== colour =====
const cc = new Map();
function rgb(c) {
  let v = cc.get(c); if (v) return v;
  const h = c.length === 4 ? c.replace(/[0-9a-f]/gi, '$&$&') : c;
  v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  if (cc.size > 3000) cc.clear(); cc.set(c, v); return v;
}
const h2 = v => (v < 16 ? '0' : '') + v.toString(16);
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + h2(Math.round(p[0] + (q[0] - p[0]) * t)) + h2(Math.round(p[1] + (q[1] - p[1]) * t)) + h2(Math.round(p[2] + (q[2] - p[2]) * t)); };
const al = (c, a) => { const p = rgb(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; };
const sat = (c, k) => { const p = rgb(c), m = (p[0] + p[1] + p[2]) / 3, q = v => h2(Math.max(0, Math.min(255, Math.round(m + (v - m) * k)))); return '#' + q(p[0]) + q(p[1]) + q(p[2]); };
const memo = new Map(), tone = (c, t, to, k) => { const key = c + to + t.toFixed(2); let v = memo.get(key); if (!v) { v = sat(mix(c, to, t), 1 + k * t * (1 - t)); if (memo.size > 4000) memo.clear(); memo.set(key, v); } return v; };
const lit = (c, t) => tone(c, t, '#fff4d8', 1.7);      // light is warm; mid tones keep their colour
const shade = (c, t) => tone(c, t, '#1b1430', 1.2);    // shadow is a cool ink violet
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const mk = (w, h) => { const c = D.createElement('canvas'); c.width = w; c.height = h || w; return c; };
const cx2 = c => c.getContext('2d', { willReadFrequently: true });   // stays on the CPU: many tiny draws, no GPU memory

// ===== leaf outlines: half width (0–1) along the length =====
const PROF = {
  lance: t => Math.pow(Math.sin(Math.PI * Math.pow(t, .8)), .9),
  ovate: t => Math.sin(Math.PI * Math.pow(t, .62)) * (1 - .12 * t),
  oval: t => Math.pow(Math.sin(Math.PI * t), .6),
  blade: t => Math.min(1, t * 6) * (1 - Math.pow(t, 2.2)) * .9 + .02,
  petal: t => Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(t, 1.5) * .93 + .03)), .62),
  lotus: t => Math.sin(Math.PI * Math.pow(t, .95)) * (t > .75 ? 1 - (t - .75) * .9 : 1),
  spoon: t => .22 + .78 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - .28) / .72)))), .55) * (t > .97 ? 0 : 1),
  heart: t => Math.min(1, Math.pow(t * 5, .5)) * Math.pow(1 - t, .7) * 1.15
};

// ===== the kit =====
// One instance per icon: g = 2D context already scaled to 100×100 units, R = seeded random.
function makeKit(g, R, px) {
  const back = [], front = [];
  const K = { g, R, px, INK, mix, sat, al, lit, shade, back: f => back.push(f), front: f => front.push(f), _b: back, _f: front, shadowOn: null };
  K.rr = (a, b) => a + (b - a) * R();

  // ---- paths (Path2D with a bounding box .b used for gradients) ----
  const box = (p, a) => { p.b = a; return p; };
  const bounds = pts => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of pts) { if (q[0] < a) a = q[0]; if (q[0] > c) c = q[0]; if (q[1] < b) b = q[1]; if (q[1] > d) d = q[1]; } return [a, b, c, d]; };
  /** SVG path string: absolute M L C Q S T Z only (the box comes from its points). */
  K.P = d => { const n = d.match(/-?\d*\.?\d+/g).map(Number), pts = []; for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]); return box(new Path2D(d), bounds(pts)); };
  K.poly = (pts, open) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (!open) p.closePath(); return box(p, bounds(pts)); };
  /** Smooth curve through points (closed unless open). */
  K.blob = (pts, open) => {
    const p = new Path2D(), n = pts.length, at = i => open ? pts[Math.max(0, Math.min(n - 1, i))] : pts[(i + n) % n];
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (open ? n - 1 : n); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    }
    if (!open) p.closePath(); return box(p, bounds(pts));
  };
  K.ell = (x, y, rx, ry, rot) => { const p = new Path2D(); p.ellipse(x, y, rx, ry == null ? rx : ry, (rot || 0) * RAD, 0, TAU); const m = Math.max(rx, ry || 0); return box(p, rot ? [x - m, y - m, x + m, y + m] : [x - rx, y - (ry == null ? rx : ry), x + rx, y + (ry == null ? rx : ry)]); };
  K.rrect = (x, y, w, h, r) => { const p = new Path2D(); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return box(p, [x, y, x + w, y + h]); };
  /** Points along a smooth open curve. */
  K.curve = (pts, n) => {
    const out = [], m = pts.length - 1, at = i => pts[Math.max(0, Math.min(m, i))]; n = n || 24;
    for (let k = 0; k <= n; k++) {
      const u = k / n * m, i = Math.min(m - 1, u | 0), t = u - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), q = [0, 0];
      for (let j = 0; j < 2; j++) q[j] = .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push(q);
    }
    return out;
  };
  // ---- fills ----
  const stops = (gr, s) => { for (let i = 0; i < s.length; i += 2) gr.addColorStop(s[i], s[i + 1]); return gr; };
  K.lin = (x0, y0, x1, y1, ...s) => stops(g.createLinearGradient(x0, y0, x1, y1), s);
  K.rad = (x, y, r, ...s) => stops(g.createRadialGradient(x, y, 0, x, y, r), s);
  K.fill = (p, f) => { g.fillStyle = f; g.fill(p); };
  K.line = (p, c, w, cap) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = cap || 'round'; g.lineJoin = 'round'; g.stroke(p); };
  K.clip = (p, f) => { g.save(); g.clip(p); f(); g.restore(); };
  /** Soft round light or stain. */
  K.soft = (x, y, r, c, a, sy) => { g.save(); g.translate(x, y); g.scale(1, sy || 1); g.fillStyle = K.rad(0, 0, r, 0, al(c, a), .5, al(c, a * .45), 1, al(c, 0)); g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); };
  /** Local transform: at(x, y, degrees, scale, fn) — for repeated motifs; the light turns with it, so keep angles small. */
  K.at = (x, y, rot, s, f) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot * RAD); if (s !== 1) g.scale(s, s); f(); g.restore(); };

  /** Pillow shading inside a path: dark toward the lower right, light toward the upper left. */
  K.bevel = (p, c, k, o) => { g.save(); g.clip(p); bev(p, c, k, o || {}); g.restore(); };
  const bev = (p, c, k, o) => {                                        // inside an active clip; fewer passes on small parts
    const n = (k < 3 ? 1 : k < 7 ? 2 : 3) * (K.fine || 1), u = 4 / n; g.lineJoin = 'round';
    g.translate(-k * .3, -k * .34); g.strokeStyle = al(shade(c, .72), .15 * u * .92 * (o.dk == null ? 1 : o.dk)); for (let i = 1; i <= n; i++) { g.lineWidth = k * i * u * .5; g.stroke(p); }
    g.translate(k * .62, k * .7); g.strokeStyle = al(lit(c, .7), .125 * u * .92 * (o.lt == null ? 1 : o.lt)); for (let i = 1; i <= n; i++) { g.lineWidth = k * i * u * .42; g.stroke(p); }
    g.translate(-k * .32, -k * .36);
  };
  /** Shaded solid. o: hi, lo, bevel (depth), mat 'metal'|'jade'|'wood'|'stone'|'cloth'|'paper', gloss 0–1, line 0–1, in(fn: surface detail, clipped). */
  K.solid = (p, c, o) => {
    o = o || {}; const b = p.b, w = b[2] - b[0], h = b[3] - b[1], m = Math.min(w, h), hi = o.hi || lit(c, .42), lo = o.lo || shade(c, .5), M = o.mat;
    const x0 = b[0] + w * .1, y0 = b[1], x1 = b[2] - w * .1, y1 = b[3];
    if (M === 'metal') g.fillStyle = K.lin(b[0], b[1], b[2], b[3], 0, lit(c, .35), .16, lit(c, .75), .3, c, .48, shade(c, .42), .6, lit(c, .4), .72, c, 1, shade(c, .62));
    else if (M === 'jade') g.fillStyle = K.lin(x0, y0, x1, y1, 0, lit(c, .55), .35, c, .7, shade(c, .22), 1, lit(c, .3));
    else g.fillStyle = K.lin(x0, y0, x1, y1, 0, hi, .5, c, 1, lo);
    g.fill(p); g.save(); g.clip(p);
    if (M === 'jade') for (let i = 0; i < 5; i++) K.soft(K.rr(b[0], b[2]), K.rr(b[1], b[3]), m * K.rr(.2, .45), i % 2 ? shade(c, .3) : lit(c, .7), .3);
    if (M === 'wood') { const v = o.vert; g.lineWidth = .7; for (let i = 0; i < 9; i++) { const t = (i + R() * .7) / 9; g.strokeStyle = al(i % 3 ? shade(c, .6) : lit(c, .4), K.rr(.22, .5)); g.beginPath(); if (v) { const x = b[0] + w * t; g.moveTo(x, b[1]); g.bezierCurveTo(x + K.rr(-2, 2), b[1] + h * .3, x + K.rr(-3, 3), b[1] + h * .6, x, b[3]); } else { const y = b[1] + h * t; g.moveTo(b[0], y); g.bezierCurveTo(b[0] + w * .3, y + K.rr(-2, 2), b[0] + w * .6, y + K.rr(-3, 3), b[2], y); } g.stroke(); } }
    if (M === 'stone') for (let i = 0; i < 26; i++) { const s = K.rr(.5, 2.4); g.fillStyle = al(i % 2 ? shade(c, .6) : lit(c, .5), K.rr(.12, .4)); g.fillRect(K.rr(b[0], b[2]), K.rr(b[1], b[3]), s, s * .7); }
    if (M === 'paper') for (let i = 0; i < 14; i++) { const x = K.rr(b[0], b[2]), y = K.rr(b[1], b[3]); g.strokeStyle = al(i % 2 ? '#8a6a3c' : '#fffaf0', .25); g.lineWidth = .5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + K.rr(-5, 5), y + K.rr(-2, 2)); g.stroke(); }
    if (o.in) { g.save(); o.in(); g.restore(); }
    const k = o.bevel == null ? m * .2 : o.bevel; if (k > 0) bev(p, c, k, o);
    g.translate(-.9, -1); g.strokeStyle = al(lit(c, .55), M === 'jade' || M === 'metal' ? .5 : .24); g.lineWidth = 1.1; g.stroke(p); g.translate(.9, 1);     // reflected light along the shadow edge
    if (o.gloss) K.soft(b[0] + w * .3, b[1] + h * .24, m * .34, '#ffffff', .75 * o.gloss, .7); g.restore();
    if (o.line !== 0) K.line(p, al(shade(c, .8), .6 * (o.line == null ? 1 : o.line)), 1.1);
  };
  /** Ball (pill, berry, pearl). o: gloss 0–1, line, sss (inner light colour), in(fn: surface detail, clipped). */
  K.ball = (x, y, r, c, o) => {
    o = o || {}; const p = K.ell(x, y, r), q = g.createRadialGradient(x - r * .38, y - r * .42, r * .04, x - r * .08, y - r * .1, r * 1.12), gl = o.gloss == null ? .7 : o.gloss;
    stops(q, [0, lit(c, .62), .28, lit(c, .2), .58, c, .84, shade(c, .5), 1, shade(c, .34)]); K.fill(p, q);
    g.save(); g.clip(p);
    if (o.sss) K.soft(x + r * .32, y + r * .4, r * .85, o.sss, .75);
    if (o.in) o.in();
    if (o.in) { g.fillStyle = K.lin(x - r * .7, y - r * .8, x + r * .7, y + r * .8, 0, al('#fff4d8', .3), .4, al('#fff4d8', 0), .5, al('#1b1430', 0), 1, al('#1b1430', .55)); g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.strokeStyle = al(lit(c, .7), .5); g.lineWidth = r * .09; g.beginPath(); g.arc(x, y, r * .92, .15, 1.45); g.stroke();
    g.restore();
    if (gl) { if (r > 3) K.soft(x - r * .38, y - r * .46, r * .42, '#ffffff', gl, .75); g.fillStyle = al('#ffffff', gl * .9); g.beginPath(); g.ellipse(x - r * .42, y - r * .52, r * .15, r * .085, -.6, 0, TAU); g.fill(); }
    if (o.line !== 0) K.line(p, al(shade(c, .82), .65), 1.1);
  };
  /** Tapered round tube through points: stems, roots, cords, bones. */
  K.tube = (pts, w0, w1, c, o) => {
    o = o || {}; const q = K.curve(pts, o.n || 22), n = q.length - 1;
    const band = (f, dx, dy, col) => {
      const L = [], Q = [];
      for (let i = 0; i <= n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / n, w = (o.w ? o.w(t) : w0 + (w1 - w0) * t) * .5, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, x = q[i][0] + dx * w, y = q[i][1] + dy * w; L.push([x + nx * w * f, y + ny * w * f]); Q.push([x - nx * w * f, y - ny * w * f]); }
      const p = K.poly(L.concat(Q.reverse())); g.fillStyle = col; g.fill(p); return p;
    };
    const p = band(1, 0, 0, shade(c, .42)); if (o.line !== 0) K.line(p, al(shade(c, .85), .55), 1);
    band(.74, -.16, -.2, c); band(.34, -.34, -.4, lit(c, .42)); return q;
  };
  /**
   * Leaf or petal. Root (x, y), a = degrees from straight up (clockwise), len, w = full width.
   * o: bend (degrees over the length), prof (PROF name or fn), serr (teeth), lobe (deep teeth 0–1), vein (count), va, vc, tip, base (colours), sheen, edge, line.
   */
  K.leaf = (x, y, a, len, w, c, o) => {
    o = o || {}; const pf = typeof o.prof === 'function' ? o.prof : PROF[o.prof || 'lance'], n = o.serr ? o.serr * 2 : 14, L = [], M = [], Q = [], bend = o.bend || 0, dp = o.lobe || .16;
    let ang = a * RAD, X = x, Y = y;
    for (let i = 0; i <= n; i++) {
      const t = i / n; ang = (a + bend * t) * RAD; if (i) { X += Math.sin(ang) * len / n; Y -= Math.cos(ang) * len / n; }
      let h = pf(t) * w * .5; if (o.serr && i % 2 === 0) h *= 1 - dp; const nx = Math.cos(ang), ny = Math.sin(ang), back = o.serr && i % 2 ? len / n * .55 : 0;   // teeth lean toward the tip
      M.push([X, Y]); Q.push([X + nx * h + Math.sin(ang) * back, Y + ny * h - Math.cos(ang) * back]); L.push([X - nx * h + Math.sin(ang) * back, Y - ny * h - Math.cos(ang) * back]);
    }
    const mid = (a + bend * .5) * RAD, s = -.6 * Math.cos(mid) - .8 * Math.sin(mid);              // light on the right half
    const all = L.concat(Q.slice().reverse()), p = o.serr ? K.poly(all) : K.blob(all), tip = o.tip || c, bs = o.base || shade(c, .3), e = M[n], fo = o.fold == null ? 1 : o.fold;
    const col = v => { const f = k => v > 0 ? lit(k, v * .42 * fo) : shade(k, -v * .46 * fo); return K.lin(x, y, e[0], e[1], 0, f(bs), .45, f(c), 1, f(tip)); };
    K.fill(p, col(-s * .85));
    const half = M.concat(Q.slice().reverse()); g.save(); g.clip(p); K.fill(K.poly(half), col(s * .85));
    if (o.sheen !== 0) { const S = s > 0 ? Q : L; g.strokeStyle = al(lit(c, .8), .28 * (o.sheen || 1)); g.lineWidth = w * .13; g.lineCap = 'round'; g.beginPath(); for (let i = n * .25 | 0; i <= n * .8; i++) { const u = [M[i][0] * .5 + S[i][0] * .5, M[i][1] * .5 + S[i][1] * .5]; i === (n * .25 | 0) ? g.moveTo(u[0], u[1]) : g.lineTo(u[0], u[1]); } g.stroke(); }
    if (o.vein !== 0) {
      const v = o.vein || 5; g.strokeStyle = o.vc ? al(o.vc, o.va || .8) : al(lit(c, .6), o.va || .42); g.lineWidth = Math.max(.45, w * .028); g.beginPath();
      for (let k = 1; k <= v; k++) { const i = Math.round(k / (v + 1.3) * n), j = Math.min(n, i + Math.max(1, Math.round(n * .16))); for (const S of [L, Q]) { g.moveTo(M[i][0], M[i][1]); g.quadraticCurveTo((M[i][0] + S[i][0]) * .5 + (M[j][0] - M[i][0]) * .35, (M[i][1] + S[i][1]) * .5 + (M[j][1] - M[i][1]) * .35, S[j][0], S[j][1]); } }
      g.stroke(); g.lineWidth = Math.max(.7, w * .055); g.beginPath(); M.forEach((m, i) => i ? g.lineTo(m[0], m[1]) : g.moveTo(m[0], m[1])); g.stroke();
    }
    if (o.edge) { g.strokeStyle = al(o.edge, .85); g.lineWidth = 1.7; g.stroke(p); }
    g.restore();
    if (o.line !== 0) K.line(p, al(shade(c, .82), .55 * (o.line == null ? 1 : o.line)), .9);
    return M;
  };
  /** Small simple leaflet or grain without gradients: cheap, for dozens at a time. */
  K.bit = (x, y, a, len, w, c, o) => { o = o || {}; g.save(); g.translate(x, y); g.rotate(a * RAD); const s = -.6 * Math.cos(a * RAD) - .8 * Math.sin(a * RAD), h = w * .5, p = new Path2D(); p.moveTo(0, 0); p.bezierCurveTo(-h * 1.3, -len * .25, -h * 1.1, -len * .75, 0, -len); p.bezierCurveTo(h * 1.1, -len * .75, h * 1.3, -len * .25, 0, 0); if (o.line !== 0) { g.strokeStyle = al(shade(c, .8), .8); g.lineWidth = 1.2; g.stroke(p); } g.fillStyle = s > 0 ? shade(c, .22) : lit(c, .3); g.fill(p); g.fillStyle = s > 0 ? lit(c, .3) : shade(c, .22); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(h * 1.3, -len * .25, h * 1.1, -len * .75, 0, -len); g.fill(); if (o.tip) { g.fillStyle = o.tip; g.beginPath(); g.ellipse(0, -len * .82, h * .5, len * .16, 0, 0, TAU); g.fill(); } g.restore(); };
  /** Open blossom seen from slightly above. o: tilt (0–1 vertical squash), rows, prof, tip, base, eye (centre colour), turn, stamen. */
  K.bloom = (x, y, r, n, c, o) => {
    o = o || {}; const ti = o.tilt || .8, rows = o.rows || 1, turn = o.turn || 0;
    g.save(); g.translate(x, y); g.scale(1, ti);
    for (let k = 0; k < rows; k++) {
      const R0 = r * (1 - k * .27), ord = []; for (let i = 0; i < n; i++) ord.push((i + (k % 2) * .5) * 360 / n + turn);
      ord.sort((p, q) => Math.cos(q * RAD) - Math.cos(p * RAD));
      for (const a of ord) K.leaf(Math.sin(a * RAD) * r * .08, -Math.cos(a * RAD) * r * .08, a, R0 * .92, R0 * (o.w || TAU / n * .95), k ? lit(c, .16 * k) : c, { prof: o.prof || 'petal', vein: o.vein == null ? 3 : o.vein, va: .3, vc: o.vc, tip: o.tip, base: o.base, sheen: .8, fold: .45 });
    }
    g.restore();
    if (o.eye) { K.ball(x, y, r * (o.er || .2), o.eye, { gloss: .3 }); if (o.stamen) for (let i = 0; i < o.stamen; i++) { const a = i / o.stamen * TAU + .3, q = r * .34; g.strokeStyle = al(lit(o.eye, .5), .9); g.lineWidth = .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * ti); g.stroke(); g.fillStyle = lit(o.eye, .35); g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q * ti, 1.2, 0, TAU); g.fill(); } }
  };
  /** Lotus seen from the side. s = petal length. o: tip, base, heart(fn drawn between back and front petals), open 0–1. */
  K.lotus = (x, y, s, c, o) => {
    o = o || {}; const q = { prof: 'lotus', fold: .5, vein: 4, va: .28, tip: o.tip, base: o.base || lit(c, .4), vc: o.vc, edge: o.edge }, op = o.open == null ? 1 : o.open;
    const ring = (L, len, w, dy, m) => L.forEach(a => K.leaf(x + a * .1 * s / 30, y + dy, a * (.35 + .65 * op), s * len * (1 - Math.abs(a) * .0012), s * w, m ? shade(c, m) : c, Object.assign({ bend: a * .22 }, q)));
    ring([-58, 58, -30, 30, 0], 1, .5, -s * .06, .14); if (o.heart) o.heart();
    ring([-88, 88, -62, 62], .92, .46, 0, .04); ring([-42, 42, -16, 16], .8, .48, s * .06, 0); ring([-104, 104], .7, .36, s * .06, .1); ring([0], .66, .5, s * .1, 0);
  };
  /** Solid of revolution, standing: prof = [[y, radius], …] top to bottom. o: mat 'glass' for none, in(fn), line, gloss, hard (straight profile). */
  K.lathe = (x, prof, c, o) => {
    o = o || {}; const L = prof.map(q => [x - q[1], q[0]]), Q = prof.map(q => [x + q[1], q[0]]).reverse(), n = prof.length, b = prof[n - 1], tp = prof[0], r = Math.max(...prof.map(q => q[1])), sq = o.sq == null ? .22 : o.sq;
    const p = new Path2D(), side = S => { if (o.hard) return S.forEach(q => p.lineTo(q[0], q[1])); for (let i = 0; i < S.length - 1; i++) { const a = S[Math.max(0, i - 1)], u = S[i], v = S[i + 1], d = S[Math.min(S.length - 1, i + 2)]; p.bezierCurveTo(u[0] + (v[0] - a[0]) / 6, u[1] + (v[1] - a[1]) / 6, v[0] - (d[0] - u[0]) / 6, v[1] - (d[1] - u[1]) / 6, v[0], v[1]); } };
    p.moveTo(L[0][0], L[0][1]); side(L); p.quadraticCurveTo(x, b[0] + b[1] * sq * 2, x + b[1], b[0]); side(Q); p.quadraticCurveTo(x, tp[0] - tp[1] * sq * 2, x - tp[1], tp[0]); p.closePath(); p.b = [x - r, tp[0], x + r, b[0] + b[1] * sq];
    if (o.path) return p;
    const f = o.mat === 'metal' ? [0, shade(c, .35), .12, c, .24, lit(c, .85), .34, lit(c, .2), .52, shade(c, .3), .66, c, .82, shade(c, .5), .93, lit(c, .2), 1, shade(c, .5)] : [0, shade(c, .12), .2, lit(c, .5), .36, lit(c, .28), .6, c, .86, shade(c, .48), .95, shade(c, .3), 1, shade(c, .42)];
    K.fill(p, K.lin(x - r, 0, x + r, 0, ...f)); K.clip(p, () => { if (o.in) o.in(); g.fillStyle = K.lin(0, p.b[1], 0, p.b[3], 0, al('#fff4d8', .22), .3, al('#fff4d8', 0), .55, al('#1b1430', 0), 1, al('#1b1430', .42)); g.fillRect(p.b[0], p.b[1] - 4, 2 * r, p.b[3] - p.b[1] + 8); if (o.gloss) { const m = r * .16; g.fillStyle = al('#ffffff', .55 * o.gloss); g.beginPath(); g.ellipse(x - r * .55, (p.b[1] * .45 + p.b[3] * .55), m * .6, (p.b[3] - p.b[1]) * .17, .08, 0, TAU); g.fill(); } });
    if (o.line !== 0) K.line(p, al(shade(c, .82), .6), 1.1); return p;
  };
  /** Clear vessel with liquid: p = path (lathe({path:true}) or any), level = y of the surface. */
  K.glass = (p, liquid, level, o) => {
    o = o || {}; const b = p.b, w = b[2] - b[0], h = b[3] - b[1], x = (b[0] + b[2]) / 2;
    K.fill(p, K.lin(b[0], b[1], b[2], b[3], 0, al('#eef6f4', .62), .5, al('#9fb8bc', .38), 1, al('#5d7480', .62)));
    K.clip(p, () => {
      g.fillStyle = K.lin(b[0], level, b[2], b[3], 0, lit(liquid, .35), .45, liquid, 1, shade(liquid, .5)); g.beginPath(); g.moveTo(b[0], level); g.quadraticCurveTo(x, level + 4, b[2], level); g.lineTo(b[2], b[3] + 4); g.lineTo(b[0], b[3] + 4); g.fill();
      K.soft(x + w * .14, b[3] - h * .2, w * .36, lit(liquid, .75), .75); g.fillStyle = al(lit(liquid, .7), .7); g.beginPath(); g.ellipse(x, level + .4, w * .5, 2.6, 0, 0, TAU); g.fill();
      if (o.in) o.in(); for (let i = 0; i < 5; i++) { g.fillStyle = al('#ffffff', .5); g.beginPath(); g.arc(K.rr(b[0] + w * .2, b[2] - w * .2), K.rr(level + 5, b[3] - 3), K.rr(.5, 1.2), 0, TAU); g.fill(); }
      g.strokeStyle = al('#ffffff', .4); g.lineWidth = 2.4; g.stroke(p);
    });
    g.fillStyle = al('#ffffff', .75); g.beginPath(); g.ellipse(b[0] + w * .24, b[1] + h * .56, w * .045, h * .16, .1, 0, TAU); g.fill(); K.line(p, al('#1f2c38', .75), 1.3);
  };
  /** Cut gem or crystal: outline points (clockwise). o: table 0–1 (size of the flat top), tx, ty (shift), glow. */
  K.gem = (pts, c, o) => {
    o = o || {}; const n = pts.length, s = o.table == null ? .5 : o.table; let X = 0, Y = 0; for (const q of pts) { X += q[0] / n; Y += q[1] / n; } X += o.tx || 0; Y += o.ty || 0;
    const inn = pts.map(q => [X + (q[0] - X) * s, Y + (q[1] - Y) * s]), P = K.poly(pts); K.fill(P, c);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], d = inn[(i + 1) % n], e = inn[i], nx = (a[0] + b[0]) / 2 - X, ny = (a[1] + b[1]) / 2 - Y, l = Math.hypot(nx, ny) || 1, v = (-.6 * nx - .8 * ny) / l + K.rr(-.18, .18);
      const f = K.poly([a, b, d, e]); K.fill(f, K.lin(a[0], a[1], d[0], d[1], 0, v > 0 ? lit(c, v * .75) : shade(c, -v * .62), 1, v > 0 ? lit(c, v * .4) : shade(c, -v * .35))); K.line(f, al(lit(c, .75), .4), .6);
    }
    if (s > .06) { const T = K.poly(inn); K.fill(T, K.lin(T.b[0], T.b[1], T.b[2], T.b[3], 0, lit(c, .7), .45, lit(c, .12), .55, shade(c, .2), 1, lit(c, .35))); K.line(T, al(lit(c, .85), .75), .8); }
    if (o.glow) K.clip(P, () => K.soft(X, Y, (P.b[2] - P.b[0]) * .45, o.glow, .7)); K.line(P, al(shade(c, .8), .75), 1.2);
  };
  /** Fur over a path: base solid plus strands that break the outline. dir = degrees from up. */
  K.fur = (p, c, o) => {
    o = o || {}; K.solid(p, c, { line: 0, bevel: o.bevel }); const b = p.b, d = (o.dir == null ? 160 : o.dir), n = o.n || 150, L = o.len || 6; g.lineCap = 'round';
    for (let i = 0, k = 0; i < n && k < n * 4; k++) { const x = K.rr(b[0], b[2]), y = K.rr(b[1], b[3]); const v0 = g.getTransform(); if (!g.isPointInPath(p, v0.a * x + v0.c * y + v0.e, v0.b * x + v0.d * y + v0.f)) continue; i++; const a = (d + K.rr(-22, 22) + (o.fan || 0) * (x - (b[0] + b[2]) / 2)) * RAD, v = R(), t = (x - b[0]) / (b[2] - b[0]) * .5 + (y - b[1]) / (b[3] - b[1]) * .5; g.strokeStyle = v > .55 ? al(lit(c, .55 * (1.2 - t)), .75) : al(shade(c, .3 + .4 * t), .6); g.lineWidth = K.rr(.5, 1.1); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(a) * L * .6, y - Math.cos(a) * L * .6, x + Math.sin(a + .25) * L, y - Math.cos(a + .25) * L); g.stroke(); }
  };
  /** Overlapping scales inside the current clip area. */
  K.scales = (b, s, c, o) => {
    o = o || {}; let row = 0; for (let y = b[3] + s; y > b[1] - s; y -= s * .62, row++) for (let x = b[0] - s + (row % 2) * s * .5; x < b[2] + s; x += s) { const t = ((x - b[0]) / (b[2] - b[0]) + (y - b[1]) / (b[3] - b[1])) * .5, k = t < .5 ? lit(c, (.5 - t) * .7) : shade(c, (t - .5) * .8); g.fillStyle = K.lin(x, y - s * .6, x, y + s * .6, 0, shade(k, .3), 1, lit(k, .25)); g.beginPath(); g.moveTo(x - s * .52, y - s * .5); g.quadraticCurveTo(x - s * .5, y + s * .35, x, y + s * .6); g.quadraticCurveTo(x + s * .5, y + s * .35, x + s * .52, y - s * .5); g.fill(); g.strokeStyle = al(shade(c, .75), o.la || .55); g.lineWidth = .6; g.stroke(); }
  };
  /** Bone: tube with knuckles at both ends and hairline cracks. */
  K.bone = (x0, y0, x1, y1, w, c) => { c = c || '#e8dcc0'; const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l, ny = (x1 - x0) / l; for (const q of [[x0, y0], [x1, y1]]) for (const s of [-1, 1]) K.ball(q[0] + nx * w * .42 * s, q[1] + ny * w * .42 * s, w * .55, c, { gloss: .25 }); K.tube([[x0, y0], [(x0 + x1) / 2 + nx, (y0 + y1) / 2 + ny], [x1, y1]], 0, 0, c, { line: 0, w: t => w * (1.15 - .45 * Math.sin(Math.PI * t)) }); g.strokeStyle = al('#6b5232', .5); g.lineWidth = .6; for (let i = 0; i < 4; i++) { const t = K.rr(.2, .7), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x1 - x0) * .12 + K.rr(-1, 1), y + (y1 - y0) * .12 + K.rr(-1, 1)); g.stroke(); } };
  /** Twisted cord through points. */
  K.rope = (pts, w, c) => { const q = K.tube(pts, w, w, c, { n: 40 }); g.strokeStyle = al(shade(c, .7), .6); g.lineWidth = Math.max(.5, w * .16); g.beginPath(); for (let i = 1; i < q.length - 1; i++) { const a = q[i - 1], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l * w * .5, uy = (b[1] - a[1]) / l * w * .5; g.moveTo(q[i][0] - uy - ux, q[i][1] + ux - uy); g.lineTo(q[i][0] + uy + ux, q[i][1] - ux + uy); } g.stroke(); return q; };
  /** Tassel hanging from (x, y). */
  K.tassel = (x, y, len, w, c) => { for (let i = 0; i < 9; i++) { const t = i / 8 - .5; g.strokeStyle = i % 2 ? shade(c, .3 + t * .4) : lit(c, .25 - t * .3); g.lineWidth = w * .17; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + t * w * .5, y + 3); g.quadraticCurveTo(x + t * w * 1.1, y + len * .5, x + t * w * 1.2 + 1, y + len + K.rr(-1.5, 1)); g.stroke(); } K.ball(x, y + 2, w * .36, c, { gloss: .4 }); };
  /** Soft folds drawn inside a cloth: list of [x0, y0, cx, cy, x1, y1]. */
  K.folds = (L, c, w) => { for (const f of L) for (const s of [0, 1]) { g.strokeStyle = s ? al(lit(c, .6), .4) : al(shade(c, .7), .34); g.lineCap = 'round'; for (const k of s ? [.5] : [1.5, .8]) { g.lineWidth = (w || 2) * k; g.beginPath(); g.moveTo(f[0] - s * 1.2, f[1] - s); g.quadraticCurveTo(f[2] - s * 1.2, f[3] - s, f[4] - s * 1.2, f[5] - s); g.stroke(); } } };
  /** Written marks that are not real characters: n columns of brush strokes. */
  K.marks = (x, y, w, h, c, o) => { o = o || {}; const cols = o.cols || 1, rows = o.rows || 4, a = w / cols, b = h / rows; g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = o.lw || Math.min(a, b) * .14; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const X = x + a * (i + .5), Y = y + b * (j + .5), s = Math.min(a, b) * .36; g.beginPath(); g.moveTo(X - s, Y - s * K.rr(.4, .9)); g.lineTo(X + s, Y - s * K.rr(.5, 1)); if (R() > .3) { g.moveTo(X, Y - s); g.lineTo(X + K.rr(-.3, .3) * s, Y + s); } if (R() > .35) { g.moveTo(X - s * .8, Y + s * .2); g.lineTo(X + s * .9, Y + s * .1); } if (R() > .4) { g.moveTo(X - s * .2, Y); g.quadraticCurveTo(X - s * .5, Y + s * .8, X - s, Y + s); } if (R() > .5) { g.moveTo(X + s * .2, Y + s * .1); g.lineTo(X + s, Y + s); } g.stroke(); } };
  /** Pointed flame with a bright core; (x, y) = middle of the base. */
  K.flame = (x, y, w, h, c, o) => {
    o = o || {}; const f = (k, col, a) => { const W = w * k * .5, H = h * (.35 + .65 * k), s = (o.lean || 0) * k; const p = K.P(`M${x} ${y} C${x - W * 1.5} ${y - H * .02} ${x - W * 1.25} ${y - H * .42} ${x - W * .5} ${y - H * .56} C${x - W * .35} ${y - H * .74} ${x - W * .2 + s} ${y - H * .84} ${x + s} ${y - H} C${x + W * .1 + s} ${y - H * .78} ${x + W * .9} ${y - H * .7} ${x + W * .85} ${y - H * .46} C${x + W * 1.5} ${y - H * .3} ${x + W * 1.3} ${y} ${x} ${y}Z`); K.fill(p, K.lin(x, y, x, y - H, 0, al(lit(col, .35), a), .5, al(col, a), 1, al(shade(col, .12), a * .85))); return p; };
    f(1, c, 1); f(.7, mix(c, '#ffb648', o.cool ? 0 : .55), .9); f(.42, lit(c, .75), .95);
  };
  /** Auspicious cloud bank, w wide, sitting on (x, y). */
  K.cloud = (x, y, w, c) => {
    const s = w / 10, L = [[-3.7, -.9, 1.25, .95], [3.7, -.8, 1.2, .9], [-1.9, -1.9, 1.6, 1.4], [1.8, -1.7, 1.55, 1.3], [0, -1, 2.6, 1.15], [-2.6, -.35, 1.9, .75], [2.5, -.3, 1.9, .7]], p = new Path2D(); p.b = [x - 5 * s, y - 3.3 * s, x + 5 * s, y + .5 * s];
    for (const q of L) { const X = x + q[0] * s, Y = y + q[1] * s; p.moveTo(X + q[2] * s, Y); p.ellipse(X, Y, q[2] * s, q[3] * s, 0, 0, TAU); }
    g.strokeStyle = shade(c, .7); g.lineWidth = 2.2; g.stroke(p); K.fill(p, K.lin(x - 3 * s, y - 3.2 * s, x + 2 * s, y + s, 0, lit(c, .85), .5, c, 1, shade(c, .42)));
    K.clip(p, () => { for (const q of L) K.soft(x + (q[0] - q[2] * .3) * s, y + (q[1] - q[3] * .45) * s, q[2] * s * .8, '#ffffff', .55, .7); g.lineCap = 'round'; for (const q of [[-2.1, -1.6, .85, 1], [2, -1.4, .8, -1], [0, -.6, .8, 1], [-3.8, -.7, .5, 1], [3.8, -.6, .5, -1]]) { g.strokeStyle = al(shade(c, .5), .75); g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i <= 18; i++) { const a = 3.4 + i * .42, r = q[2] * s * (1 - i / 24), X = x + q[0] * s + Math.cos(a) * r * q[3], Y = y + q[1] * s + Math.sin(a) * r * .8; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); } });
  };
  /** Metal or light ring around a point. half: 'back' | 'front' | undefined (whole). */
  K.ring = (x, y, rx, ry, rot, w, c, half) => { const a = half === 'back' ? Math.PI : 0, b = half ? a + Math.PI : TAU; g.lineCap = half ? 'butt' : 'round'; for (const q of [[w + 1.2, shade(c, .8), 0], [w, shade(c, .2), 0], [w * .55, lit(c, .35), -.16], [w * .2, lit(c, .9), -.24]]) { g.strokeStyle = q[1]; g.lineWidth = q[0]; g.beginPath(); g.ellipse(x + q[2] * w, y + q[2] * w, rx, ry, (rot || 0) * RAD, a, b); g.stroke(); } };
  /** Glowing thread (energy, lightning, veins of light). */
  K.beam = (p, c, w) => { for (const q of [[w * 3.4, al(c, .22)], [w * 1.8, al(c, .5)], [w, lit(c, .55)], [w * .42, '#ffffff']]) K.line(p, q[1], q[0]); };
  /** Jagged bolt from a to b. */
  K.bolt = (x0, y0, x1, y1, c, w, amp) => { const L = [[x0, y0]], n = 5; for (let i = 1; i < n; i++) { const t = i / n; L.push([x0 + (x1 - x0) * t + K.rr(-1, 1) * (amp || 5), y0 + (y1 - y0) * t + K.rr(-1, 1) * (amp || 5)]); } L.push([x1, y1]); K.beam(K.poly(L, true), c, w || 1); };
  /** Picture of another item, painted small. */
  K.sub = (id, x, y, s, rot) => { const c = api.canvas(id, Math.max(48, s * px / 100 * 1.1)); g.save(); g.translate(x, y); if (rot) g.rotate(rot * RAD); g.imageSmoothingQuality = 'high'; g.drawImage(c, -s / 2, -s / 2, s, s); g.restore(); };
  // ---- effects outside the silhouette: painted after the outline, so they get no dark edge ----
  K.glow = (x, y, r, c, a) => back.push(() => K.soft(x, y, r, c, a == null ? .6 : a));
  K.spark = (x, y, r, c) => front.push(() => { K.soft(x, y, r * .8, c || '#ffffff', .7); g.fillStyle = al(lit(c || '#ffffff', .8), .95); const s = r * .12; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? s : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.closePath(); g.fill(); });
  K.motes = (n, c, x0, y0, x1, y1) => front.push(() => { for (let i = 0; i < n; i++) { const x = K.rr(x0, x1), y = K.rr(y0, y1), r = K.rr(.7, 1.6); K.soft(x, y, r * 3, c, .6); g.fillStyle = al(lit(c, .8), .95); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } });
  /** Rising smoke or qi through points, in front of the picture (behind: true = at the back). */
  K.smoke = (pts, w, c, a, behind) => (behind ? back : front).push(() => { const p = K.blob(pts, true); for (const k of [1, .62, .3]) K.line(p, al(c, (a || .3) * (1.25 - k * .7)), w * k); });
  /** Contact shadow. Call with no arguments to turn off the default one. */
  K.shadow = (x, y, rx, ry, a) => { K.shadowOn = x == null ? 0 : [x, y, rx, ry || rx * .24, a || .5]; };
  return K;
}

// ===== finishing: grain, one light, ink outline, back and front layers =====
let grain = null, T = null;
function grainTile() {                                                  // soft mottling, like pigment settling in paper
  if (grain) return grain; const a = mk(24), g = cx2(a), R = rng(77), d = g.createImageData(24, 24);
  for (let i = 0; i < 576; i++) { const v = R(), l = v > .5; d.data[i * 4] = l ? 255 : 30; d.data[i * 4 + 1] = l ? 244 : 18; d.data[i * 4 + 2] = l ? 220 : 44; d.data[i * 4 + 3] = Math.abs(v - .5) * 34; }
  g.putImageData(d, 0, 0); grain = mk(96); const q = cx2(grain); q.imageSmoothingQuality = 'high'; q.drawImage(a, 0, 0, 96, 96); return grain;
}
function render(id, px) {
  const d = find(id), it = items()[id] || {};
  return paint(d, id, Object.assign({}, d.opts, { id, name: it.name || d.opts.name || id, kind: it.kind || '' }), px);
}
/** Paint any { paint, opts } with the shared finishing. ext (gear icons, 86-g0-): kit(K, o) adds tools before painting, after(c, g, K, o) runs behind the finished outline. */
function paint(d, id, o, px, ext) {
  const c = mk(px), g = cx2(c), s = px / 100, K = makeKit(g, rng(hash(d.opts.seed || id)), px); if (ext) ext.kit(K, o);
  const ft = d.opts.fit || 1, dx = 50 - 50 * ft + (d.opts.dx || 0), dy = 50 - 50 * ft + (d.opts.dy || 0), unit = () => { g.scale(s, s); g.translate(dx, dy); g.scale(ft, ft); };
  g.save(); unit();
  try { d.paint(g, K, o); } catch (e) { if (XX.logErr) XX.logErr('itemIcons:' + id, e); else console.error(id, e); }
  g.restore();
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(grainTile(), 'repeat'); g.fillRect(0, 0, px, px);
  const q = g.createLinearGradient(px * .15, 0, px * .8, px); q.addColorStop(0, 'rgba(255,240,205,.1)'); q.addColorStop(.45, 'rgba(255,240,205,0)'); q.addColorStop(.55, 'rgba(24,16,44,0)'); q.addColorStop(1, 'rgba(24,16,44,.26)'); g.fillStyle = q; g.fillRect(0, 0, px, px); g.restore();
  if (d.opts.outline !== 0) {
    if (!T) T = mk(px); if (T.width !== px) T.width = T.height = px;
    const t = cx2(T); t.globalCompositeOperation = 'copy'; t.drawImage(c, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = INK; t.fillRect(0, 0, px, px);
    g.save(); g.globalCompositeOperation = 'destination-over'; g.globalAlpha = .8; const w = Math.max(.7, px * .0105) * (d.opts.ink || 1);
    for (let i = 0; i < 8; i++) g.drawImage(T, Math.cos(i * Math.PI / 4) * w, Math.sin(i * Math.PI / 4) * w); g.restore();
  }
  if (ext && ext.after) ext.after(c, g, K, o);
  g.save(); unit(); g.globalCompositeOperation = 'destination-over';
  if (K.shadowOn !== 0) { const h = K.shadowOn || [52, 90, 30, 6, .45]; K.soft(h[0], h[1], h[2], '#120c18', h[4], h[3] / h[2]); }
  for (const f of K._b) f(); g.globalCompositeOperation = 'source-over'; for (const f of K._f) f(); g.restore();
  return c;
}

// ===== registry, cache =====
const defs = new Map(), cache = new Map(), urls = new Map();
let bytes = 0; const CAP = 14e6, UCAP = 80;
let guess = null;                                                       // (id, item) → { paint, opts }, set by 86-a2-
function find(id) { return defs.get(id) || (guess && guess(id, items()[id] || {})) || { paint: (g, K) => K.ball(50, 52, 28, '#b8a888'), opts: {} }; }
const snap = px => { for (const v of [48, 64, 96, 128, 192, 256, 384]) if (px <= v) return v; return 512; };

// 1 凡 2 靈 3 玄 4 地 5 天 — explicit where neither price nor text tells enough
const GR = { pill_01: 2, pill_02: 3, pill_03: 3, pill_04: 3, pill_05: 4, pill_06: 3, pill_07: 5, pill_08: 4, pill_09: 5, pill_10: 5, pill_16: 2, pill_45: 2, pill_47: 3, pill_b1: 2, pill_b2: 3, pill_b3: 3, pill_b4: 4, tr_01: 2, tr_02: 3, tr_03r: 3, tr_03: 4, tr_04: 4, tr_07: 5, tr_09: 5, tr_11: 4, lingquan: 3, dt_01: 2, dt_02: 4, dt_03: 5, mt_soul: 3, oldCoin: 1, parcel: 1, crate: 1, letter: 2, token: 2, moxa: 2, it_38: 3, q_outer_badge: 1, q_rogue_note: 2, q_jade_pendant: 4, q_corrupt_flag: 3, q_sword_seal: 4, q_secret_order: 3, q_sword_heart_jade: 5, q_core_token: 4, q_master_scroll: 5, q2_exit_pass: 4, q2_annex_flag: 3, q2_vein_map: 3, q2_bixia_key: 4, q2_t2_invite: 3, q2_t2_badge: 4, q2_parents_diary: 4, q2_t1_invite: 4, q2_t1_seal: 5, it_24: 5 };
const PLACE = { 凡: 1, 黃: 2, 靈: 2, 玄: 3, 地: 4, 天: 5, 仙: 5 };
const api = XX.itemIcons = {
  /** Register a painter: def(id | [ids], painter(g, kit, o), opts). opts reach the painter as o (with id, name, kind); opts.fit (scale about the centre), .dx, .dy, .grade, .outline = 0, .seed are read here. */
  def(ids, paint, opts) { for (const id of [].concat(ids)) { defs.set(id, { paint, opts: opts || {} }); for (const k of [...cache.keys()]) if (k.startsWith(id + '@')) { bytes -= cache.get(k).width ** 2 * 4; cache.delete(k); urls.delete(k); } } },
  has: id => defs.has(id),
  ids: () => [...defs.keys()],
  setGuess(f) { guess = f; },
  /** Finished picture (shared, do not draw on it). px is rounded up to a fixed size. */
  canvas(id, px) {
    px = snap(px || 128); const k = id + '@' + px; let c = cache.get(k);
    if (c) { cache.delete(k); cache.set(k, c); return c; }
    c = render(id, px); cache.set(k, c); bytes += px * px * 4;
    for (const [q, v] of cache) { if (bytes <= CAP || q === k) break; bytes -= v.width ** 2 * 4; cache.delete(q); } return c;
  },
  cached: (id, px) => cache.has(id + '@' + snap(px || 128)),
  url(id, px) { const k = id + '@' + snap(px || 128); let u = urls.get(k); if (u) return u; u = api.canvas(id, px).toDataURL(); urls.set(k, u); if (urls.size > UCAP) urls.delete(urls.keys().next().value); return u; },
  /** HTML for one picture, px in CSS pixels. Filled before the next paint when cached, otherwise a few per frame. */
  tag(id, px) { px = px || 56; const n = snap(px * Math.min(2, window.devicePixelRatio || 1)); wake(); return '<canvas class="xx-ii" data-ii="' + String(id).replace(/[^\w-]/g, '') + '" width="' + n + '" height="' + n + '" style="width:' + px + 'px;height:' + px + 'px" aria-hidden="true"></canvas>'; },
  fill: () => wake(),
  /** Cache size, for tests. */
  stats: () => ({ n: cache.size, bytes, cap: CAP }),
  /** Rarity 1–5. */
  grade(id) {
    const d = defs.get(id); if (d && d.opts.grade) return d.opts.grade; const it = items()[id], B = XX.DB || {}, r = it && ((B.pill && B.pill[id]) || (B.treasures && B.treasures[id]));
    if (r && r.name === it.name && PLACE[(r.rarity || '')[0]]) return PLACE[r.rarity[0]];       // the game's own table comes first
    if (GR[id]) return GR[id]; if (!it) return 1; const t = (it.name || '') + (it.desc || ''), m = /([天地玄黃靈凡])品/.exec(t); let v = m ? PLACE[m[1]] : 0;
    const s = it.sell || 0, p = s >= 200 ? 5 : s >= 80 ? 4 : s >= 35 ? 3 : s >= 10 ? 2 : 1; if (!v) v = s ? p : (it.kind === 'quest' ? 3 : 2);
    return Math.max(1, Math.min(5, v));
  }
};

// Other picture families (gear, 86-g0-) share the engine and the filler: ids 'x:…' go to ext.x = { cached(id, w), draw(ctx, id, w) }.
const ext = {};
api.engine = { paint, hash, rgb, ext, wake: () => wake() };

// ===== lazy filling of tags: cached ones at once, new ones within MS per frame =====
// slow frames (a weak GPU) get a bigger share, up to 40 ms, so a full store does not trickle in one picture per frame; .xx-i1 areas (what the player is acting on) come first
let micro = false, raf = 0, tries = 0, MS = 5, last = 0;
const own = { cached: (id, w) => api.cached(id, w), draw: (x, id, w) => x.drawImage(api.canvas(id, w), 0, 0, w, w) };
function scan(budget) {
  const L = [...D.querySelectorAll('.xx-i1 canvas.xx-ii:not([data-ok])'), ...D.querySelectorAll('canvas.xx-ii:not([data-ok])')]; let left = 0; const t0 = performance.now(); let made = 0;
  for (const e of L) {
    if (e.dataset.ok) continue; const id = e.dataset.ii, S = (id[1] === ':' && ext[id[0]]) || own, hit = S.cached(id, e.width); if (!hit) { if (!budget || (made && performance.now() - t0 >= MS)) { left++; continue; } made++; }
    e.dataset.ok = 1; S.draw(e.getContext('2d'), id, e.width);
  }
  return left;
}
function wake() {
  tries = 0; if (!micro) { micro = true; Promise.resolve().then(() => { micro = false; scan(false); }); }
  if (!raf) { last = 0; raf = requestAnimationFrame(pump); }
}
function pump(now) { raf = 0; MS = last ? Math.max(5, Math.min(40, (now - last) * .25)) : 5; last = now; if (scan(true) || ++tries < 3) raf = requestAnimationFrame(pump); }     // two extra looks for tags inserted late
