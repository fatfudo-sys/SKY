// 41-sect-3-gl.js — detail layer of the sect architecture, part 3: ornament atlas (canvas), shader on the material library, instance buffers,
// LOD selection, draw and shadow passes. docs/modules/arch.md "Detail layer".
const XX = window.XX, A = XX && XX.arch, D = A && A.sect; if (!D) return;
const K = A.kit, hyp = Math.hypot, TAU = Math.PI * 2, STR = 52, VSZ = 32;

// ================================================================ ornament atlas ================================================================
// 2048 × 2048: upper half = painting (colour) and relief (grey = height) cells, lower half = name boards (rgb gilding / ground)
const CELL = { beam: [0, 0, 1024, 256], fang: [1024, 0, 1024, 256], disc: [0, 256, 256, 256], drip: [256, 256, 256, 256], drum: [512, 256, 256, 256], raf: [768, 256, 256, 256], fly: [1024, 256, 256, 256], ruyi: [1280, 256, 256, 256], panel: [1536, 256, 512, 256],
  gable: [0, 512, 512, 256], board: [512, 512, 256, 256], ridge: [768, 512, 512, 256], cap: [1280, 512, 256, 256], coffer: [1536, 512, 256, 256], cloud: [1792, 512, 256, 256], scroll: [0, 768, 1024, 128], lotus: [1024, 768, 512, 128], lotus2: [1536, 768, 512, 128], fret: [0, 896, 512, 128], knob: [512, 896, 512, 128] };
function paintAtlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 2048; const g = cv.getContext('2d'); g.fillStyle = '#404040'; g.fillRect(0, 0, 2048, 2048); g.lineCap = g.lineJoin = 'round';
  const cell = (n, bg, fn) => { const [x, y, w, h] = CELL[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.fillStyle = bg; g.fillRect(0, 0, w, h); fn(w, h); g.restore(); };
  const gy = v => { v = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${v},${v},${v})`; };
  const bead = (path, w, lo, hi, n) => { n = n || 6; for (let i = 0; i < n; i++) { const t = i / (n - 1); g.lineWidth = w * Math.sqrt(1 - t * .94); g.strokeStyle = gy(lo + (hi - lo) * Math.sin(t * 1.57)); g.beginPath(); path(); g.stroke(); } };
  const blob = (path, n, lo, hi, cx, cy) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), k = 1 - t * .85; g.save(); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); g.fillStyle = gy(lo + (hi - lo) * Math.sin(t * 1.57)); g.beginPath(); path(); g.fill(); g.restore(); } };
  const spiral = (x, y, r, a0, dir, turns) => { const N = 26; for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + dir * turns * TAU * t, q = r * (1 - t * .86); i ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } };
  const leaf = (x, y, l, w, a) => { const c = Math.cos(a), s = Math.sin(a), p = (u, v) => [x + c * u - s * v, y + s * u + c * v]; return () => { g.moveTo(...p(0, 0)); g.quadraticCurveTo(...p(l * .45, w), ...p(l, 0)); g.quadraticCurveTo(...p(l * .4, -w * .6), ...p(0, 0)); }; };
  // 卷草: undulating stem, curls and leaves; closes after w
  const scroll = (w, y0, amp, per, th, lo, hi) => {
    const n = Math.round(w / per); bead(() => { for (let x = -20; x <= w + 20; x += 6) { const y = y0 + Math.sin(x / w * n * TAU) * amp; x === -20 ? g.moveTo(x, y) : g.lineTo(x, y); } }, th, lo, hi);
    for (let i = -1; i <= n * 2; i++) { const x = (i + .5) * w / n / 2, s = i % 2 ? 1 : -1, y = y0 + s * amp * -.15; bead(() => spiral(x, y, amp * .78, s * 1.2, s, 1.5), th * .72, lo, hi); for (const [a, l] of [[-.5, 1], [.6, .9], [2.4, .8]]) blob(leaf(x + Math.cos(a * s) * amp * .7, y + Math.sin(a * s) * amp * .7 * s, amp * .85 * l, amp * .26, a * s + s * .7), 4, lo, hi * .95, x + Math.cos(a * s) * amp, y + Math.sin(a * s) * amp * s); }
  };
  const petals = (w, h, n, up) => { for (const row of [0, 1]) for (let i = -1; i <= n; i++) { const cx = (i + (row ? .5 : 0) + .5) * w / n, hw = w / n * .52, y = v => up ? h - v * h : v * h, tip = row ? .92 : 1.02, p = () => { g.moveTo(cx - hw, y(0)); g.bezierCurveTo(cx - hw * 1.05, y(tip * .55), cx - hw * .5, y(tip * .82), cx, y(tip)); g.bezierCurveTo(cx + hw * .5, y(tip * .82), cx + hw * 1.05, y(tip * .55), cx + hw, y(0)); }; blob(p, 7, .12 + row * .12, .78 + row * .12, cx, y(.12)); bead(() => { p(); }, 4, .3, .9, 3); bead(() => { g.moveTo(cx, y(.1)); g.lineTo(cx, y(tip * .7)); }, 5, .6, 1, 3); } };
  // ---- relief cells
  cell('disc', gy(.32), (w) => { const c = w / 2; bead(() => g.arc(c, c, c * .90, 0, TAU), 18, .4, .95); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; blob(() => g.arc(c + Math.cos(a) * c * .74, c + Math.sin(a) * c * .74, 6, 0, TAU), 3, .45, .85, c + Math.cos(a) * c * .74, c + Math.sin(a) * c * .74); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = c + Math.cos(a) * c * .40, y = c + Math.sin(a) * c * .40; g.save(); g.translate(x, y); g.rotate(a); blob(() => g.ellipse(0, 0, 28, 15, 0, 0, TAU), 6, .4, .95, 0, 0); g.restore(); } blob(() => g.arc(c, c, 20, 0, TAU), 6, .4, 1, c, c); });
  cell('drip', gy(.34), (w, h) => { bead(() => { g.moveTo(8, 10); g.bezierCurveTo(14, h * .55, w * .3, h * .7, w / 2, h - 12); g.bezierCurveTo(w * .7, h * .7, w - 14, h * .55, w - 8, 10); }, 14, .4, .9); bead(() => { spiral(w * .33, h * .34, 34, 0, 1, 1.4); }, 11, .4, .95); bead(() => { spiral(w * .67, h * .34, 34, Math.PI, -1, 1.4); }, 11, .4, .95); blob(leaf(w / 2, h * .82, h * .5, 26, -1.57), 6, .4, 1, w / 2, h * .55); });
  cell('drum', gy(.36), (w) => { const c = w / 2; bead(() => g.arc(c, c, c * .92, 0, TAU), 12, .4, .9); bead(() => spiral(c, c, c * .74, .6, 1, 2.6), 21, .38, .98); for (let i = 0; i < 5; i++) { const a = i * 1.26; blob(leaf(c + Math.cos(a) * c * .5, c + Math.sin(a) * c * .5, 44, 16, a + .8), 5, .4, .85, c + Math.cos(a) * c * .6, c + Math.sin(a) * c * .6); } });
  cell('ruyi', gy(.42), (w, h) => { bead(() => g.rect(13, 13, w - 26, h - 26), 9, .5, .85, 4); bead(() => g.rect(27, 27, w - 54, h - 54), 5, .45, .7, 3); const c = w / 2; for (const s of [1, -1]) for (const t of [1, -1]) { const X = u => c + s * u, Y = u => c + t * u; bead(() => spiral(X(56), Y(60), 25, s * t > 0 ? .8 : 2.3, s * t, 1.35), 9, .44, .95); bead(() => { g.moveTo(X(12), Y(88)); g.quadraticCurveTo(X(40), Y(98), X(80), Y(72)); g.quadraticCurveTo(X(92), Y(50), X(82), Y(14)); }, 8, .44, .9); blob(leaf(X(74), Y(80), 24, 8, Math.atan2(t, s)), 4, .44, .85, X(80), Y(86)); blob(leaf(X(84), Y(34), 30, 9, Math.atan2(-t * .4, -s)), 4, .44, .85, X(74), Y(32)); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.save(); g.translate(c + Math.cos(a) * 24, c + Math.sin(a) * 24); g.rotate(a); blob(() => g.ellipse(0, 0, 15, 8.5, 0, 0, TAU), 5, .45, .95, 0, 0); g.restore(); } blob(() => g.arc(c, c, 11, 0, TAU), 5, .5, 1, c, c); });
  cell('panel', gy(.4), (w, h) => { bead(() => g.roundRect ? g.roundRect(20, 20, w - 40, h - 40, 34) : g.rect(20, 20, w - 40, h - 40), 13, .5, .9); g.save(); g.beginPath(); g.rect(34, 34, w - 68, h - 68); g.clip(); scroll(w, h * .5, 46, 256, 14, .42, .95); g.restore(); const c = w / 2; blob(() => g.arc(c, h / 2, 40, 0, TAU), 3, .4, .5, c, h / 2); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.save(); g.translate(c + Math.cos(a) * 25, h / 2 + Math.sin(a) * 25); g.rotate(a); blob(() => g.ellipse(0, 0, 16, 10, 0, 0, TAU), 5, .45, .95, 0, 0); g.restore(); } blob(() => g.arc(c, h / 2, 13, 0, TAU), 5, .5, 1, c, h / 2); });
  cell('gable', gy(.36), (w, h) => { const c = w / 2; bead(() => { g.moveTo(c, 40); g.lineTo(c, h); }, 12, .45, .9); for (const s of [1, -1]) for (const [dx, y, r, t] of [[52, h - 60, 40, 1.4], [120, h - 44, 34, 1.4], [178, h - 30, 24, 1.3], [44, h - 142, 30, 1.4], [98, h - 112, 24, 1.3]]) { bead(() => spiral(c + s * dx, y, r, s > 0 ? 2.4 : .7, s, t), 12, .42, .95); blob(leaf(c + s * (dx + r * .6), y - r * .7, 46, 13, s > 0 ? -.5 : Math.PI + .5), 5, .42, .9, c + s * (dx + r), y - r * .8); } blob(() => g.arc(c, h - 90, 26, 0, TAU), 6, .5, 1, c, h - 90); });
  cell('ridge', gy(.38), (w, h) => { bead(() => { g.moveTo(-9, 18); g.lineTo(w + 9, 18); g.moveTo(-9, h - 18); g.lineTo(w + 9, h - 18); }, 13, .5, .95); scroll(w, h / 2, 54, 256, 20, .42, 1); });
  cell('scroll', gy(.4), (w, h) => { scroll(w, h / 2, 30, 128, 11, .42, .98); bead(() => { g.moveTo(-9, 7); g.lineTo(w + 9, 7); g.moveTo(-9, h - 7); g.lineTo(w + 9, h - 7); }, 7, .5, .9, 4); });
  cell('lotus', gy(.1), (w, h) => petals(w, h, 4, 1)); cell('lotus2', gy(.1), (w, h) => petals(w, h, 4, 0));
  cell('fret', gy(.4), (w, h) => { const n = 4, u = w / n; for (let i = 0; i < n; i++) { const x = i * u; bead(() => { [[0, 100], [0, 24], [100, 24], [100, 84], [44, 84], [44, 54], [72, 54]].forEach((p, k) => k ? g.lineTo(x + 14 + p[0], p[1] + 4) : g.moveTo(x + 14 + p[0], p[1] + 4)); g.moveTo(x + 14, 104); g.lineTo(x + u + 14, 104); }, 12, .45, .95, 4); } });
  cell('cloud', gy(.4), (w, h) => { for (let r = 0; r < 3; r++) for (let i = -1; i < 3; i++) { const x = (i + (r % 2) * .5 + .3) * w / 2, y = (r + .5) * h / 3; bead(() => { spiral(x, y, 25, 0, 1, 1.3); }, 11, .42, .95); bead(() => { spiral(x + 48, y + 8, 21, 3.1, -1, 1.2); }, 10, .42, .95); bead(() => { g.moveTo(x - 24, y + 26); g.quadraticCurveTo(x + 22, y + 40, x + 72, y + 26); }, 9, .42, .9); } });
  // ---- painting: aged mineral blue / green, white lines with stepped tones, sparing gold (旋子彩畫)
  const BL = ['#1d3a63', '#3f6590', '#8fa9bd'], GR = ['#1f4d42', '#477a68', '#97b3a0'], WH = '#cfc8ae', GD = '#b08a3e', RD = '#7a2f22', INK = '#1a1c1c';
  const tone = (path, C3) => { g.beginPath(); path(); g.fillStyle = C3[0]; g.fill(); g.save(); g.clip(); g.beginPath(); path(); g.strokeStyle = WH; g.lineWidth = 10; g.stroke(); g.strokeStyle = C3[2]; g.lineWidth = 26; g.globalCompositeOperation = 'destination-over'; g.globalCompositeOperation = 'source-over'; g.beginPath(); path(); g.lineWidth = 30; g.strokeStyle = C3[1]; g.stroke(); g.beginPath(); path(); g.lineWidth = 17; g.strokeStyle = C3[2]; g.stroke(); g.beginPath(); path(); g.lineWidth = 8; g.strokeStyle = WH; g.stroke(); g.restore(); g.beginPath(); path(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); };
  const flower = (x, y, r, c1, c2) => { for (const [R, n, c] of [[r, 10, c1], [r * .62, 8, c2]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + (R < r ? .3 : 0), q = R * 3.0 / n; g.save(); g.translate(x + Math.cos(a) * (R - q), y + Math.sin(a) * (R - q)); g.rotate(a); g.beginPath(); g.arc(0, 0, q, 0, TAU); g.fillStyle = c[0]; g.fill(); g.lineWidth = 3.5; g.strokeStyle = WH; g.stroke(); g.beginPath(); spiral(0, 0, q * .68, .4, 1, 1.1); g.lineWidth = q * .24; g.strokeStyle = c[1]; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = c[2]; g.stroke(); g.restore(); } g.beginPath(); g.arc(x, y, r * .24, 0, TAU); g.fillStyle = GD; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(x, y, r * .11, 0, TAU); g.fillStyle = RD; g.fill(); };
  cell('beam', GR[0], (w, h) => {   // end piece, u 0 = column: 箍頭 – 盒子 – 皮條線 – 旋花 – 岔口
    const bar = (x, bw, C3) => { g.fillStyle = C3[0]; g.fillRect(x, 0, bw, h); g.fillStyle = C3[1]; g.fillRect(x + bw * .22, 0, bw * .56, h); g.fillStyle = C3[2]; g.fillRect(x + bw * .38, 0, bw * .24, h); g.fillStyle = WH; g.fillRect(x, 0, 4, h); g.fillRect(x + bw - 4, 0, 4, h); };
    bar(0, 74, BL); g.fillStyle = BL[0]; g.fillRect(74, 0, 250, h); tone(() => { g.moveTo(199, 14); g.quadraticCurveTo(250, 60, 312, 128); g.quadraticCurveTo(250, 196, 199, h - 14); g.quadraticCurveTo(148, 196, 86, 128); g.quadraticCurveTo(148, 60, 199, 14); }, GR); flower(199, 128, 52, BL, GR); bar(324, 74, GR);
    g.fillStyle = BL[0]; g.fillRect(398, 0, 640, h); flower(590, 128, 122, GR, BL); for (const y of [0, h]) flower(398, y, 96, GR, BL), flower(782, y, 96, GR, BL); for (const [o, C3] of [[0, GR], [58, BL]]) tone(() => { g.moveTo(812 + o, -20); g.lineTo(896 + o, 128); g.lineTo(812 + o, h + 20); g.lineTo(1100, h + 20); g.lineTo(1100, -20); }, C3); g.strokeStyle = GD; g.lineWidth = 6; g.beginPath(); g.moveTo(800, -10); g.lineTo(882, 128); g.lineTo(800, h + 10); g.stroke();
  });
  cell('fang', BL[0], (w, h) => {   // 枋心: running dragons and clouds in worn gold; closes after w, mirrored use
    for (const y of [10, h - 10]) { g.strokeStyle = WH; g.lineWidth = 7; g.beginPath(); g.moveTo(-9, y); g.lineTo(w + 9, y); g.stroke(); g.strokeStyle = BL[1]; g.lineWidth = 12; g.beginPath(); g.moveTo(-9, y + (y < 99 ? 13 : -13)); g.lineTo(w + 9, y + (y < 99 ? 13 : -13)); g.stroke(); }
    const run = (lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for (let x = -20; x <= w + 20; x += 8) { const y = 128 + Math.sin(x / w * TAU * 4) * 34; x < -12 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); for (let i = -1; i < 9; i++) { const x = (i + .5) * 128, s = i % 2 ? 1 : -1; g.beginPath(); spiral(x, 128 - s * 6, 40, s * 1.2, s, 1.5); g.stroke(); } };
    run(17, INK); run(12, '#8d6c30'); run(5, '#c09a50'); for (let i = -1; i < 9; i++) for (const [a, l, k] of [[.5, 46, '#47796a'], [-.7, 38, '#8d6c30'], [2.5, 40, '#5f88a0']]) { const x = (i + .5) * 128, s = i % 2 ? 1 : -1; g.beginPath(); leaf(x + Math.cos(a) * 34, 128 + Math.sin(a) * 34 * s, l, 15, a * s + .4 * s)(); g.fillStyle = k; g.fill(); g.lineWidth = 2.5; g.strokeStyle = WH; g.stroke(); }
    for (let i = 0; i < 4; i++) flower(i * 256 + 128, 128, 40, i % 2 ? GR : BL, i % 2 ? BL : GR);
  });
  cell('raf', INK, (w) => { const c = w / 2; [[.99, BL[0]], [.86, '#9a9782'], [.80, BL[1]], [.60, BL[0]], [.46, GR[1]], [.26, GD]].forEach(([r, k]) => { g.fillStyle = k; g.beginPath(); g.arc(c, c + (1 - r) * c * .45, c * r, 0, TAU); g.fill(); }); });
  cell('fly', GR[0], (w, h) => { g.strokeStyle = GD; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28); const c = w / 2; for (let i = 0; i < 4; i++) { g.save(); g.translate(c, c); g.rotate(i * TAU / 4 + TAU / 8); g.beginPath(); g.ellipse(50, 0, 40, 24, 0, 0, TAU); g.fillStyle = GD; g.fill(); g.restore(); } g.beginPath(); g.arc(c, c, 20, 0, TAU); g.fillStyle = RD; g.fill(); });
  cell('board', '#5a2a1e', (w, h) => { tone(() => { g.moveTo(w / 2, 26); g.bezierCurveTo(w * .86, 60, w * .9, h * .66, w * .74, h - 40); g.lineTo(w * .26, h - 40); g.bezierCurveTo(w * .1, h * .66, w * .14, 60, w / 2, 26); }, GR); g.strokeStyle = GD; g.lineWidth = 9; g.beginPath(); spiral(w * .40, h * .56, 27, 0, 1, 1.3); g.stroke(); g.beginPath(); spiral(w * .60, h * .56, 27, Math.PI, -1, 1.3); g.stroke(); g.fillStyle = '#84382a'; g.beginPath(); g.arc(w / 2, h * .36, 20, 0, TAU); g.fill(); g.strokeStyle = GD; g.lineWidth = 5; g.stroke(); });
  cell('cap', GR[0], (w, h) => { for (const y of [14, h - 14]) { g.strokeStyle = WH; g.lineWidth = 8; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } tone(() => { g.moveTo(w / 2, 34); g.lineTo(w - 30, h / 2); g.lineTo(w / 2, h - 34); g.lineTo(30, h / 2); g.closePath(); }, BL); flower(w / 2, h / 2, 44, GR, BL); for (const x of [0, w]) flower(x, h / 2, 40, BL, GR); });
  cell('coffer', GR[0], (w, h) => { g.fillStyle = '#6b2a1e'; g.fillRect(0, 0, w, h); g.fillStyle = GR[0]; g.fillRect(20, 20, w - 40, h - 40); g.strokeStyle = GD; g.lineWidth = 6; g.strokeRect(20, 20, w - 40, h - 40); g.strokeStyle = GR[2]; g.lineWidth = 5; g.strokeRect(32, 32, w - 64, h - 64); for (const [x, y] of [[48, 48], [w - 48, 48], [48, h - 48], [w - 48, h - 48]]) { g.beginPath(); spiral(x, y, 15, 0, 1, 1.2); g.stroke(); } g.beginPath(); g.arc(w / 2, h / 2, 84, 0, TAU); g.fillStyle = BL[0]; g.fill(); g.lineWidth = 6; g.strokeStyle = WH; g.stroke(); flower(w / 2, h / 2, 66, GR, BL); });
  // ---- name boards
  const n = Math.max(D.plaques.length, 1), rows = Math.ceil(n / 4), ch = Math.min(256, Math.floor(1024 / rows)); D.plqRows = [512 / 2048, ch / 2048];
  D.plaques.forEach((name, i) => {
    const x = i % 4 * 512, y = 1024 + (i >> 2) * ch, gr = g.createLinearGradient(0, y, 0, y + ch); gr.addColorStop(0, '#15222f'); gr.addColorStop(1, '#0d161f'); g.fillStyle = gr; g.fillRect(x, y, 512, ch);
    g.save(); g.beginPath(); g.rect(x, y, 512, ch); g.clip(); const m = Math.max(name.length, 1), fs = Math.min(ch * .70, 430 / m), sp = Math.min(fs * 1.1, 440 / m); g.font = `900 ${fs}px "Noto Serif TC","Noto Serif CJK TC","Songti TC","PMingLiU",serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let k = 0; k < name.length; k++) { const px = x + 256 + (k - (m - 1) / 2) * sp, py = y + ch * .53; g.fillStyle = '#05080b'; g.fillText(name[k], px + 3, py + 4); g.fillStyle = '#c79a45'; g.fillText(name[k], px, py); }
    g.restore();
  });
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const ex = gl.getExtension('EXT_texture_filter_anisotropic'); if (ex) gl.texParameterf(gl.TEXTURE_2D, ex.TEXTURE_MAX_ANISOTROPY_EXT, XX.aniso(4)); gl.activeTexture(gl.TEXTURE0); return t;
}

// ================================================================ shader =========================================================================
const VS = `layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUV; layout(location=2) in vec4 aNor; layout(location=3) in vec4 aCol; layout(location=4) in vec4 aMat;
layout(location=5) in vec4 iA; layout(location=6) in vec4 iB; layout(location=7) in vec4 iC; layout(location=8) in vec4 iCol;
out vec3 vW; out vec3 vN; out vec2 vUV; out vec4 vC; out vec4 vX; flat out vec4 vM;
void main(){
  vec4 q=vec4(aPos,1.); vec3 p=vec3(dot(iA,q),dot(iB,q),dot(iC,q)), m=aMat.xyz*255.; float w=floor(aMat.w*255.+.5), gr=step(127.5,w); w-=gr*128.;
  vec3 c0=cross(iB.xyz,iC.xyz), n=vec3(dot(c0,aNor.xyz),dot(cross(iC.xyz,iA.xyz),aNor.xyz),dot(cross(iA.xyz,iB.xyz),aNor.xyz)); n*=sign(dot(iA.xyz,c0))/max(length(n),1e-9);
  bool inst=iCol.a<.75; float hb=inst?aPos.y*length(vec3(iA.y,iB.y,iC.y)):w>126.5?99.:w*.05;
  if(abs(m.x-8.)<.5&&m.z<249.){ float k=aMat.y; float ph=uTime*1.7+p.x*.6+p.z*.6+p.y*1.1; p+=n*(sin(ph)*.16+sin(ph*2.3+1.)*.06)*k; p.y+=abs(sin(ph*.5))*.05*k; }
  if(abs(m.x-13.)<.5){ float k=clamp(aUV.y*1.2,0.,1.); float ph=uTime*7.+p.x*3.+p.z*2.; p.x+=sin(ph+p.y*4.)*.07*k; p.z+=cos(ph*1.3+p.y*5.)*.07*k; p.y+=sin(ph*1.7)*.06*k; }
  vW=p; vN=n; vUV=aUV; vC=aCol; if(inst&&m.z<254.5)vC.rgb*=iCol.rgb*1.25; vX=vec4(aNor.w,hb,gr,iCol.a*2.); vM=vec4(m,inst?1.:0.); gl_Position=uVP*vec4(p,1.);
}`;
const cellG = () => Object.keys(CELL).map(k => { const c = CELL[k]; return `const vec4 C_${k}=vec4(${c.map(v => (v / 2048).toFixed(7)).join(',')});`; }).join('\n');
const FS = () => `${window.XM_GLSL}
in vec3 vW; in vec3 vN; in vec2 vUV; in vec4 vC; in vec4 vX; flat in vec4 vM; out vec4 o;
uniform vec4 xaLamp; uniform highp sampler2D xaTex; uniform highp sampler2D uXsO; uniform vec4 xaCmfTile; uniform vec4 xaCmfVerm; uniform vec2 uXs; uniform vec2 uXsP;
${cellG()}
vec2 gX,gY; vec3 T,B;
vec3 orn(vec4 c,vec2 f,vec2 s){ f=clamp(f,.004,.996); vec2 k=c.zw*s; return textureGrad(uXsO,c.xy+vec2(f.x,1.-f.y)*c.zw,gX*k,gY*k).rgb; }          // f: 0..1 in the cell, v up; s: cell units per unit of vUV
// relief cell: height, and the slope it adds to the normal. sz = size of the cell in metres, d = depth in metres
float rel(vec4 c,vec2 f,vec2 s,vec2 sz,float d,inout vec3 N){ vec2 e=max(vec2(1.6)/(c.zw*2048.),max(abs(gX),abs(gY))*s*.7); float h=orn(c,f,s).r, hx=orn(c,vec2(f.x+e.x,f.y),s).r-orn(c,vec2(f.x-e.x,f.y),s).r, hy=orn(c,vec2(f.x,f.y+e.y),s).r-orn(c,vec2(f.x,f.y-e.y),s).r;
  N=xmBump(N,-(T*hx/(2.*e.x*sz.x)+B*hy/(2.*e.y*sz.y))*d); return h; }
void main(){
  if(vW.y<uClipY)discard; float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(uXs.x>0.&&(uXs.y>.5?ign<uXs.x:ign>=uXs.x))discard;
  float nl=length(vN), edge=1.-smoothstep(.76,.97,nl); vec3 N=vN/max(nl,1e-4), V=normalize(uCam-vW); bool back=dot(N,V)<0.; if(back)N=-N; vec3 Ng=N;
  int m=int(vM.x+.5); float p1=vM.y,p2=vM.z,d=distance(uCam,vW),ao=vX.x,hb=vX.y,seed=vX.w; vec3 c=vC.rgb; float em=vC.a;
  vec3 dx=dFdx(vW),dy=dFdy(vW); gX=dFdx(vUV); gY=dFdy(vUV); { vec3 a=cross(dy,N),b=cross(N,dx); T=a*gX.x+b*gY.x; B=a*gX.y+b*gY.y; } float tt=dot(T,T),bb=dot(B,B),mx=max(tt,bb),il=inversesqrt(max(mx,1e-12)); bool flat2=min(tt,bb)<mx*.0004; T*=il; B*=il; xmEye=V;
  float px=max(length(gX),length(gY)); vec2 wh=vW.xz+vW.y*vec2(.73,.41); float n1=vnoise(wh*1.1),n2=vnoise(vW.xz*3.7+vW.y*2.9),up=max(N.y,0.);
  float side=abs(N.x)>abs(N.z)?vW.z:vW.x, dw=side+(n2-.5)*.22, drip=smoothstep(.50,.92,vnoise(vec2(dw*2.3,vW.y*.55))*.55+vnoise(vec2(dw*8.7,vW.y*1.3+9.))*.45)*(1.-up)*smoothstep(.25,.75,n1*.7+n2*.3);   // runs of damp here and there, not a barcode
  XMat k; k.alb=c; k.n=N; k.rough=.8; k.ao=1.; k.h=.5; vec3 alb=c,glow=vec3(0.),tr=vec3(0.); float metal=0.,ro=1.; int L=-1; bool red=c.r>c.g*1.7;
  // ---- colours of the coarse version: the vivid palette of 40-arch.js becomes the aged one used by the parts
  if(m<20&&(m==4||m==3||m==12||(m==0&&red))&&red){ c=vec3(.325,.136,.110)*clamp(dot(c,vec3(.3,.6,.1))/.235,.55,1.15); }
  if(m==1){ float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,.62)*.78; }
  if((m==4||m==23)&&!red){ float l=dot(c,vec3(.3,.6,.1)); c=mix(c,mix(vec3(l),c,.62)*.74,smoothstep(.24,.36,l)); }
  if(vW.z>-195.){ float l=dot(c,vec3(.3,.6,.1)); if((m==20||m==1)&&!back&&xaCmfTile.w>0.)c=mix(c,xaCmfTile.rgb*l*2.4,xaCmfTile.w); else if((m==23||m==4)&&red&&xaCmfVerm.w>0.)c=mix(c,xaCmfVerm.rgb*l*3.2,xaCmfVerm.w); }

  // Every material names what it wants, and the relief and the material are each read at ONE place below. The Windows shader compiler copies every call out in
  // full: with a call in each branch this program took it minutes. Keep it that way: no xmTri / xmUVg / rel in the branches.
  bool stone=m==21||m==2||m==14||(m==0&&!red),lacq=m==23||m==4||(m==0&&red)||(m==22&&(p1<.5||p1>6.5)),wt=m==21&&c.r>.42&&dot(c,vec3(.333))>.40;
  float h=stone?-1.:m==20?.6:1.; { vec4 rc=vec4(0.); vec2 rf=vUV,rs=vec2(1.),rz=vec2(1.); float rd=0.;
    if(m==20){ if(p1<1.5); else if(p1<2.5){ rc=C_disc; rf=(vUV-.5)*1.02+.5; rz=vec2(.17); rd=.006; } else if(p1<3.5){ rc=C_drip; rz=vec2(.16,.14); rd=.006; } else if(p1>4.5&&p1<5.5){ rc=C_ridge; rf=vec2(fract(vUV.x*.5+floor(seed*2.)*.5),vUV.y); rs=vec2(.5,1.); rz=vec2(.92,.27); rd=.014; } }
    else if(m==21){ if(p1<.5); else if(p1<1.5){ rf=vec2(fract(vUV.x/1.25),vUV.y/.156+.08); if(vUV.y<.0||rf.y>1.)h=.4; else{ rc=C_scroll; rs=vec2(.8,6.4); rz=vec2(1.25,.156); rd=.012; } } else if(p1<2.5||(p1>4.5&&p1<5.5)){ rf=vec2(fract(vUV.x/.9),p1<2.5?fract(clamp(1.-vUV.y/.10,.02,.98)):clamp(vUV.y/.12,.02,.98)); rc=p1<2.5?C_lotus:C_lotus2; rs=vec2(1.1,6.); rz=vec2(.9,.14); rd=.016; }
      else if(p1<3.5){ rf=vec2(fract(vUV.x/1.6),vUV.y/.40); if(rf.y<1.&&rf.y>0.){ rc=C_panel; rs=vec2(.625,2.5); rz=vec2(1.6,.4); rd=.018; } else h=.4; } else if(p1<4.5){ rc=C_panel; rz=vec2(.9,.32); rd=.014; } else if(p1<6.5){ rc=C_drum; rz=vec2(.67); rd=.018; } else{ rc=C_cloud; rs=vec2(3.2,4.5); rf=fract(vUV*rs); rz=vec2(.31,.22); rd=.010; } }
    else if(m==22){ if(p1>9.5&&p1<10.5){ rc=C_ridge; rs=vec2(1.1,2.2); rf=fract(vUV*rs); rz=vec2(.9,.45); rd=.012; } else if(p1>=4.5&&p1<6.5){ rc=C_gable; rf=vec2(vUV.x,vUV.y*1.25); rs=vec2(1.,1.25); rz=vec2(5.,2.4); rd=.05; } }
    else if(m==23&&p1>2.5){ rc=C_ruyi; if(p1>3.5)rf=vUV.yx; rz=vec2(.45); rd=.016; }
    else if(m==7&&p1>1.5){ if(p1<2.5){ rc=C_fret; rf=vec2(fract(vUV.x*1.25),clamp(vUV.y*5.,0.,1.)); rs=vec2(1.25,5.); rz=vec2(.8,.2); rd=.014; } else{ rc=C_cloud; rs=vec2(2.2,2.6); rf=fract(vUV*rs); rz=vec2(.45,.38); rd=.016; } }
    if(rd>0.)h=rel(rc,rf,rs,rz,rd,N); }
  int kL=-1; bool kU=false; vec2 ku=vec2(0.),k1=ku,k2=ku; vec3 kT=T,kB=B; float cap=0.,gild=0.; vec4 rt=vec4(0.);
  if(m==1&&!back){                                                                                   // far roofs: rows and courses in the shader
    vec2 g=vUV/vec2(.29,.34),i=floor(g),f=g-i; float x=(f.x-.5)*2.,ax=abs(x),fd=1.-smoothstep(.25,.75,px/.29); cap=smoothstep(.60,.50,ax); float sl=cap>.5?x*1.4/sqrt(max(1.-x*x*2.9,.14)):-(1.-ax)*sign(x)*.7,id=hash12(i+3.7);
    N=xmBump(N,(T*sl-B*smoothstep(.86,1.,f.y)*.8)*fd); rt=vec4(id,ax,f.y,fd); kL=TILE_CLAY; kU=true; ku=g*vec2(.58,.68)+floor(id*8.)*.37; k1=gX/.29*.58; k2=gY/.34*.68;
  }else if(m==20){ kL=TILE_CLAY; if(p1<1.5){ kU=true; ku=vUV*vec2(.58,.68)+seed*vec2(17.,31.); k1=gX*.58; k2=gY*.68; }
  }else if(m==1)kL=WOOD_PLANK;
  else if(stone){ float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); kL=m==14?PLASTER:m==0&&sat>.14&&c.g<=c.r?WOOD_BEAM:m==2&&!flat2?-1:wt?MARBLE:ASHLAR; }
  else if(lacq){ kL=WOOD_BEAM; kU=!(flat2||m==0||m==4); bool gr=vX.z>.5; float S=1./XM_SD[WOOD_BEAM].x; ku=((gr?vUV.yx:vUV)+seed*vec2(3.1,7.7))*S; k1=(gr?gX.yx:gX)*S; k2=(gr?gY.yx:gY)*S; kT=gr?B:T; kB=gr?T:B; }
  else if(m==22){ kL=WOOD_BEAM; kU=!flat2; ku=vUV.yx*.45+seed*3.; k1=gX.yx*.45; k2=gY.yx*.45; kT=B; kB=T; }
  else if(m==24||m==3)kL=PAPER; else if(m==5)kL=SILK; else if(m==7)kL=p1>.5?METAL_BRONZE:METAL_GOLD;
  else if(m==8){                                                                                     // cloth: the pattern and the wind come before the weave
    if(p2>9.5&&p2<249.){ float idx=p2-10.; vec2 uv=vec2(vUV.y,vUV.x),s=vec2(.25,1./12.); c=textureGrad(xaTex,vec2((mod(idx,4.)+uv.x)/4.,(floor(idx/4.)+1.-uv.y)/12.),gX.yx*s,gY.yx*s).rgb; c*=c; }
    else if(p2<2.5){ float bd=max(max(step(vUV.x,.09),step(.91,vUV.x)),max(step(vUV.y,.03),step(.955,vUV.y))); vec3 g=vec3(.60,.44,.19); c=mix(c,vec3(dot(c,vec3(.333))),.25)*.82; vec3 bo=c; c=mix(c,g,bd); vec2 e=vec2(vUV.x-.5,(vUV.y-.3)*3.8); float r=length(e),a=atan(e.y,e.x),aa=px*1.5; float ring=smoothstep(.37,.37-aa-.01,r)*smoothstep(.31,.31+aa+.01,r)+smoothstep(.30,.44,.5+.5*cos(a*8.)-abs(r-.17)*4.6)+smoothstep(.06,.05,r); float st=step(abs(vUV.x-.5),.030)*step(.52,vUV.y)*step(vUV.y,.88)*step(.25,fract(vUV.y*14.)); c=mix(c,g*1.1,clamp(max(ring,st),0.,1.)*(1.-bd)*.85); if(vUV.y>.97&&fract(vUV.x*5.)>.5)discard; c*=1.-.18*smoothstep(.6,1.,vUV.y); float th=clamp(max(max(ring,st),bd),0.,1.),fw=1.-smoothstep(.0012,.004,length(dx)+length(dy)); N=xmBump(N,T*sin((vUV.x*.9+vUV.y*3.4)*1100.)*.22*th*fw); }      // satin stitch
    if(p2<249.){                                                                                       // the wind of the vertex shader bends the light as well; soft pleats fall from the rod
      float ph=uTime*1.7+vW.x*.6+vW.z*.6+vW.y*1.1,sw=(cos(ph)*.16+cos(ph*2.3+1.)*.138)*p1/255.; vec3 g=vec3(.6,1.1,.6)*sw; N=normalize(N-(g-N*dot(g,N)));
      float pf=vUV.x*17.+sin(vUV.y*4.1+vC.g*40.)*1.1+sin(uTime*.9+vUV.y*3.)*.35*vUV.y,am=.16+.20*vUV.y; N=xmBump(N,T*(cos(pf)+.45*cos(pf*2.3+1.7))*am); ao*=.90+.10*sin(pf);
      vec2 tw=vUV*vec2(.95,3.4)*620.; float wf=1.-smoothstep(.0012,.0035,length(dx)+length(dy)); c*=1.+.16*wf*sin(tw.x)*sin(tw.y); c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.16); }
    kL=CLOTH;
  }else if(m==25){ vec4 q=vec4(mod(p1,4.)*.25,.5+floor(p1/4.)*uXsP.y,uXsP); c=orn(q,vUV,vec2(1.)); vec3 r=orn(q,vUV+vec2(.004,.008),vec2(1.)); float g2=smoothstep(.22,.42,r.r); gild=smoothstep(.22,.42,c.r); N=xmBump(N,(T+B)*(g2-gild)*-.7); kL=LACQUER; }
  if(kL>=0){ if(kU)k=xmUVg(kL,ku,k1,k2,N,kT,kB,d); else k=xmTriG(kL,vW,dx,dy,N,0.,d); }

  if(m==20||(m==1&&!back)){                                                                          // ---- glazed roof
    float worn=smoothstep(.60,.82,n2*.55+n1*.45+edge*.25),moss=smoothstep(.50,.78,n1)*.55;
    if(m==1){ c*=.86+.28*rt.x; ao*=mix(.80,1.-.50*smoothstep(.2,0.,abs(rt.y-.55))-.25*(1.-cap)-.3*smoothstep(.12,.0,rt.z),rt.w); moss*=1.-cap*.6;
    }else if(p1<1.5){ cap=1.-p1; ao*=mix(1.,.55,smoothstep(.80,1.,vUV.y)); worn=max(worn,(1.-smoothstep(.0,.09,vUV.y))*.55*n2); moss*=mix(1.3,.35,cap); if(p1>.5)c*=.90; }
    else{ if(p1<5.5&&p1!=4.){ c*=.62+.62*h; worn=max(worn*.7,smoothstep(.72,1.,h)*.35); } moss*=.5+.5*up; if(p1>5.5)c*=.75+.35*ao; }
    vec3 clay=vec3(.40,.33,.265)*k.alb/XM_MEAN[TILE_CLAY].rgb; alb=xmTint(k,TILE_CLAY,c); alb=mix(alb,clay,worn*.62); float dust=smoothstep(.35,.9,n1*.6+n2*.4)*(.35+.65*up); alb=mix(alb,vec3(.33,.32,.285),dust*.30); alb=mix(alb,vec3(.17,.20,.10)*(.7+.6*k.h),moss*(1.-.6*k.h)*(.4+.6*up)); ro=mix(.50,1.05,max(worn,max(dust*.6,moss)));
  }else if(m==1){ c=red?c*.9:vec3(.30,.20,.14); L=WOOD_PLANK; float r=smoothstep(.40,.5,abs(fract(vUV.x/.29)-.5)); c*=mix(.62,1.05,r); ao*=.75;                    // underside of the roof boards
  }else if(stone){                                                        // ---- stone, plaster
    float jn=0.;
    if(m==2&&!flat2){ vec2 sz=p1<.5?vec2(.92,.46):p1<1.5?vec2(1.35,.58):p1<2.5?vec2(1.6,3.):p1<3.5?vec2(.92,.92):p1<4.5?vec2(.5,2.):p1<5.5?vec2(3.,1.6):p1<6.5?vec2(.30,.076):p1<7.5?vec2(1.34,3.):vec2(1.62,9.); vec2 uv=vUV; if(p1>7.5)uv.x+=fract(vC.r*317.)*1.62; k=xmBlocks(p1>5.5&&p1<6.5?ASHLAR:ASHLAR,uv,sz,p1>6.5?0.:.5,p1>5.5&&p1<6.5?.007:.009,N,T,B,d); jn=xmJ; alb=mix(xmTint(k,ASHLAR,c),k.alb*c/.57,.25)*(p1>2.5&&p1<3.5?.92+.16*xmId.y:1.); }
    else{ alb=xmTint(k,kL,c); if(wt)ro=1.35; if(h>=0.){ alb*=.80+.25*h; k.ao*=.66+.34*smoothstep(.2,.7,h); } }
    // weathering: rain streaks under edges, soil near the ground, lichen and moss where water stays
    float low=(1.-smoothstep(.0,.55+.5*n1,hb))*(vM.w>.5?.35:1.), cav=1.-smoothstep(.35,.85,ao*k.ao); alb*=mix(1.,.72,drip*.6); alb=mix(alb,alb*vec3(.66,.61,.52),low*.6*(.6+.8*n2)*(1.-.5*up)); alb=mix(alb,alb*vec3(.66,.64,.58),cav*.55); if(!wt&&m!=14)alb=mix(alb,c,.38); alb*=1.+.14*edge*(1.-low);
    float li=smoothstep(.66,.80,vnoise(wh*5.3)*.6+n1*.4)*(1.-smoothstep(12.,60.,d)*.5); alb=mix(alb,vec3(.50,.51,.41),li*.38); float mo=smoothstep(.52,.86,n1*.55+n2*.25+low*.22+cav*.25+jn*.35)*(p1>2.5&&p1<3.5&&m==2?.35:.8)*(m==14?.2:1.); alb=mix(alb,vec3(.19,.225,.10)*(.7+.6*n2),mo*(1.-.5*k.h)); ro=mix(ro,1.1,mo);
  }else if(lacq){                                // ---- lacquer, timber, plain pigment
    bool gr=vX.z>.5; vec2 uv=(gr?vUV.yx:vUV)+seed*vec2(3.1,7.7); float lac=(m==23&&p1>.5&&p1<1.5)?.35:m==22?.6:1.; bool pan=m==23&&p1>2.5;
    if(m==22){ if(p1>7.5&&p1<8.5){ c=pow(orn(C_board,vec2(fract(vUV.x+.5),clamp(vUV.y/.9,0.,1.)),vec2(1.,1.1)),vec3(1.)); } else if(p1>8.5&&p1<9.5){ float t=fract(vUV.x*.55),b=step(.5,t); c=mix(c,vec3(.17,.33,.28),b); c=mix(c,vec3(.56,.53,.43),smoothstep(.035,.02,min(min(t,1.-t),abs(t-.5)))*.8); } else if(p1>9.5&&p1<10.5){ c=mix(c*.75,vec3(.66,.50,.23),smoothstep(.62,.80,h)*.7); } else if(p1>11.5)c=orn(C_coffer,fract(vUV),vec2(1.)); else if(p1>10.5)c=orn(C_cap,vec2(fract(vUV.x),vUV.y),vec2(1.)); }
    XMat w=k; if(pan)w.n=N;
    float low=1.-smoothstep(.02,.40+.25*n1,hb),fl=vnoise(uv*vec2(9.,2.6))*.55+vnoise(uv*vec2(31.,8.))*.45; bool col=m==23&&p1>1.5&&p1<2.5; if(col)fl=mix(fl,vnoise(vW.xz*7.+vW.y*vec2(1.7,2.3))*.6+n1*.4,.72); float worn=smoothstep(.60,.80,fl*.62+(1.-w.h)*.16+edge*.34+low*.24+.10*n1-.02); if(m==22)worn=smoothstep(.70,.86,fl*.62+(1.-w.h)*.2+edge*.25+.08*n1);
    k=w; k.n=normalize(mix(N,w.n,mix(.95,.16,lac*(1.-worn)))); vec3 wood=xmTint(w,WOOD_BEAM,mix(vec3(.34,.25,.185),c,.20)),lq=c*(.88+.24*fl)*mix(1.,.80+.20*w.h/.7,1.-lac*.7); lq=mix(lq,lq*1.08+vec3(.030,.028,.024),smoothstep(.35,.8,n1)*.7);                   // sun-bleached, chalky
    if(m==22)lq=mix(lq,vec3(dot(lq,vec3(.333))),.22); if(pan){ lq*=.72+.42*h; lq=mix(lq,vec3(.62,.46,.21),smoothstep(.66,.84,h)*.42); } alb=mix(lq,wood,worn*mix(1.,.8,lac)); if(col){ alb=mix(alb,vec3(dot(alb,vec3(.333))),.12)*mix(.90,.74,drip*.5); if(d<9.){ float cr=abs(vnoise(uv*vec2(14.,5.))-.5)+abs(vnoise(uv*vec2(46.,19.)+7.)-.5)*.6; alb*=1.-.38*smoothstep(.05,.015,cr)*(1.-d/9.); } }
    alb=mix(alb,alb*vec3(.62,.58,.52)+vec3(.012),low*.55); k.rough=mix(mix(.86,m==22?.80:.46,lac),.88,worn); k.rough=mix(k.rough,.8,smoothstep(.45,.85,n2)*.45); k.ao=mix(1.,w.ao,mix(.6,.12,lac*(1.-worn)));
  }else if(m==22){                                                                                    // ---- painted timber
    vec3 q=c; if(p1<2.5){ float Lh=max(p2/5.,.5),e=min(4.,Lh*.36),u=vUV.x,s=min(u,Lh-u); if(s<e){ float f=s/e; q=orn(C_beam,vec2(f,vUV.y),vec2(1./e,1.)); }else{ float f=fract((s-e)/4.); q=orn(C_fang,vec2(f,vUV.y),vec2(.25,1.)); if(p1>1.5)q=mix(q,q.bgr*vec3(.5,1.05,.75),.6); } }
    else if(p1<3.5)q=orn(C_raf,vUV,vec2(1.)); else if(p1<4.5)q=orn(C_fly,vUV,vec2(1.)); else if(p1<6.5){ q=mix(c*(.55+.6*h),vec3(.60,.45,.21),smoothstep(.62,.8,h)*.75); }
    float fl=vnoise(vUV*vec2(5.,17.))*.6+vnoise(vUV*vec2(23.,61.))*.4,worn=smoothstep(.64,.80,fl*.72+(1.-k.h)*.22+.12*n1); alb=mix(q*(.86+.2*k.h),xmTint(k,WOOD_BEAM,vec3(.33,.25,.19)),worn*.8); alb=mix(alb,vec3(dot(alb,vec3(.333))),.20); k.n=normalize(mix(N,k.n,.6)); k.rough=.84; k.ao=mix(1.,k.ao,.6);
  }else if(m==24||m==3){                                                                              // ---- paper windows; far lattice in the shader
    float bar=0.,pap=1.; bool opn=m==24&&p1>9.5; if(opn)p1-=10.; vec3 bc=vec3(.40,.115,.085);
    if(m==24){ if(p1>.5){ float s=p2/1000.; vec2 g=vUV/s; float w=.018/s,a=px/s; vec2 t; if(p1>2.5){ g=vec2(g.x+g.y,g.x-g.y)/1.35; w/=.95; } t=abs(fract(g)-.5); float cv=w*(2.-w); vec2 b=smoothstep(vec2(.5-w*.5-a),vec2(.5-w*.5+a),t); bar=mix(max(b.x,b.y),cv,smoothstep(.35,.9,a)); bc=vC.rgb*.95; } else bc=c; c=vec3(.76,.70,.57); }
    else{ float fu=fract(vUV.x),v=vUV.y,Hm=max(p2/20.,.5),lat0=p1<.5?.36:(p1<1.5?.44:(p1<2.5?0.:.36)); bc=c; if(p1>.5&&p1<1.5&&v<lat0){ c=vec3(.42,.41,.39); bar=0.; pap=0.; } else if(v<lat0){ bar=1.; bc*=.82+.18*step(abs(fu-.5),.32); } else { vec2 g=vec2(fu,(v-lat0)*Hm)/.115; float a=px/.115,w=.16; vec2 b=smoothstep(vec2(.5-w*.5-a),vec2(.5-w*.5+a),abs(fract(g)-.5)); bar=mix(max(b.x,b.y),.30,smoothstep(.35,.9,a)); bar=max(bar,max(step(fu,.07),step(.93,fu))); } c=pap>.5?vec3(.76,.70,.57):c; }
    if(opn&&bar<max(ign,.04))discard;
    alb=mix(xmTint(k,PAPER,c),bc,bar); float hs=hash12(floor(vW.xz*.23)+floor(vW.y*.21)*3.7),lit=smoothstep(.22,.40,hs); float mot=.78+.44*vnoise(vW.xz*1.3+vW.y*.9);
    alb*=mix(1.,.80,smoothstep(.45,.9,n1)*.6); tr=alb*(1.-bar)*.35*pap; glow=vec3(1.,.60,.27)*xaLamp.x*(.18+.92*lit)*mot*(1.-bar)*pap*.80; if(back)glow*=1.1; k.rough=.86;
  }else if(m==5){                                                                                     // ---- lit silk / oiled paper
    float on=max(xaLamp.x,m==5&&vM.w<.5?p1/255.:0.),fl=.90+.10*sin(uTime*5.+hash12(floor(vW.xz*2.))*40.),f=max(dot(N,V),0.); vec3 cs=c; alb=xmTint(k,SILK,cs*.92); alb*=1.-.35*smoothstep(.6,.95,n2); float rb=1.; if(vM.w>.5&&p1>8.5&&p1<9.5){ float w=abs(sin(vUV.x/.232*6.)); rb=mix(.80,smoothstep(.0,.30,w),1.-smoothstep(12.,45.,d)); alb*=.42+.58*rb; alb*=.80+.20*smoothstep(.0,.16,vUV.y)*smoothstep(.60,.44,vUV.y); } tr=cs*.55; glow=mix(cs,cs*vec3(1.05,.86,.62)+vec3(.10,.04,0.),f*f)*em*fl*(.04+1.55*on*(.35+.80*f*f))*(.45+.55*rb); k.rough=.62;
  }else if(m==7){                                                                                     // ---- gilding / bronze
    bool br=p1>.5; c*=mix(vec3(1.),vec3(.82,.95,.92),float(br)); if(br){ if(p1>1.5)ao*=.6+.4*h; alb=mix(k.alb,xmTint(k,METAL_BRONZE,c*.8),.35)*.62; metal=xmMetal(METAL_BRONZE,k); float ve=smoothstep(.45,.8,n1*.6+drip*.35+(1.-ao)*.5); alb=mix(alb,vec3(.23,.40,.34),ve*.45); metal*=1.-ve*.6; ro=1.05; }
    else{ alb=mix(k.alb,xmTint(k,METAL_GOLD,c),.6); float ta=smoothstep(.50,.85,n2*.5+n1*.3+(1.-ao)*.5); alb=mix(alb,vec3(.30,.17,.09),ta*.55); metal=xmMetal(METAL_GOLD,k)*(1.-ta*.7); ro=1.25+ta*.6; }
  }else if(m==8){                                                                                     // ---- cloth
    alb=xmTint(k,CLOTH,c); tr=alb*.38; k.rough=.9; ao=max(ao,.72);
  }else if(m==9||m==25){                                                                              // ---- name boards
    if(m==9){ float idx=p1; vec2 uv=p2>.5?vec2(1.-vUV.y,vUV.x):vUV; c=textureLod(xaTex,vec2((mod(idx,4.)+uv.x)/4.,(floor(idx/4.)+1.-uv.y)/12.),1.5).rgb; c*=c; alb=c; }
    else{ float g=gild; alb=mix(c*(.8+.4*n2),c*(.85+.3*n1),g); metal=g*.75*(1.-.5*smoothstep(.5,.8,n2)); k.rough=mix(.42,.40,g); }
    glow=c*vec3(1.,.8,.5)*.16*xaLamp.x;
  }else if(m==12||m==6){                                                                              // ---- far beams and bracket bands
    if(m==12){ float f=fract(vUV.x/4.),s=min(f,1.-f)*2.; c=s<.7?orn(C_beam,vec2(s/.7,clamp(vUV.y,0.,1.)),vec2(.7,1.)):orn(C_fang,vec2(s*.6,clamp(vUV.y,0.,1.)),vec2(.3,1.)); }
    else{ float u=vUV.x/.52,fu=abs(fract(u)-.5),v=vUV.y,ti=floor(v*3.),w=.17+.09*ti; vec3 a=mod(floor(u)+ti,2.)<.5?vec3(.11,.19,.29):vec3(.14,.28,.235); float in1=smoothstep(w+px,w-px,fu); c=mix(vec3(.17,.075,.05),a,in1); c=mix(c,vec3(.50,.47,.37),in1*smoothstep(w-.07,w-.03,fu)*.6); c*=.62+.38*v; ao*=.75+.25*in1; } alb=c; k.rough=.85;
  }else if(m==11){ float f=fract(vUV.x/.29),r=length(vec2((f-.5)*.29,(vUV.y-.5)*.2))/.075; float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,.6)*.8; alb=c*mix(.45,1.05,smoothstep(1.1,.9,r))*(1.+.25*smoothstep(.8,.6,r)*smoothstep(.4,.55,r)); k.rough=.55;
  }else if(m==13){ float t=clamp(vUV.y/(p1>.5&&p1<200.?p1/128.:1.2),0.,1.),fn=vnoise(vec2((vW.x+vW.z)*3.2,vW.y*2.4-uTime*3.6))*.7+vnoise(vec2((vW.x-vW.z)*7.,vW.y*5.-uTime*6.))*.3; if(fn<t*1.25-.22)discard; vec3 f=mix(vec3(1.,.84,.40),vec3(1.,.30,.06),clamp(t*1.2+(.5-fn)*.5,0.,1.)); o=vec4(fog(f*(1.6-.8*t)*(.85+.15*sin(uTime*11.+vW.x*5.))*xaLamp.y,vW),1.); return; }

  if(L>=0)alb=xmTint(k,L,c);
  float sh=treeSh(vW,Ng); ao=clamp(ao*k.ao,0.,1.); vec3 nn=m==22||m==23||m==4?k.n:(m==21||m==20||m==1||m==2||m==14||m==0||m==7||m==24||m==8)?k.n:N;
  vec3 col=xmCore(alb,nn,V,vW,clamp(k.rough*ro,.06,1.),metal,ao,sh,tr);
  { vec3 a=alb*alb; float dn=clamp(.62-.5*nn.y,0.,1.); vec3 bo=uSunC*uSunC*max(uL.y,.0)*vec3(.115,.102,.080)*dn*(1.-.75*max(dot(Ng,uL),0.)*sh)*(.35+.65*ao);                    // sunlit paving lights the timber under the eaves
    vec3 lp=vec3(1.,.50,.20)*xaLamp.x*(uXs.y>-1.?.090:0.)*(.35+.65*ao)*smoothstep(9.,1.,hb>50.?4.:hb); col=sqrt(col*col+a*(1.-metal)*(bo+lp)); }
  col+=glow*xaLamp.z; o=vec4(fog(col,vW),1.);
}`;

// ================================================================ buffers =========================================================================
let prog = null, shProg = null, atlas = null, vaoC = null, vaoF = null, vaoI = null, instB = null, H = null, failed = false, lastPtr = -1;
const loc = (l, n, t, norm, s, o, div) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, norm, s, o); if (div) gl.vertexAttribDivisor(l, div); };
function meshAttr() { loc(0, 3, gl.FLOAT, false, VSZ, 0); loc(1, 2, gl.FLOAT, false, VSZ, 12); loc(2, 4, gl.BYTE, true, VSZ, 20); loc(3, 4, gl.UNSIGNED_BYTE, true, VSZ, 24); loc(4, 4, gl.UNSIGNED_BYTE, true, VSZ, 28); }
function identity() { gl.vertexAttrib4f(5, 1, 0, 0, 0); gl.vertexAttrib4f(6, 0, 1, 0, 0); gl.vertexAttrib4f(7, 0, 0, 1, 0); gl.vertexAttrib4f(8, 1, 1, 1, 1); }
// The fine surfaces of a chunk are cut into blocks of BLK metres. Every block has three versions over the same vertices: 0 as built, 1 and 2 with
// the vertices merged on a grid of GRID[l] metres (chamfers, mouldings, tread wear go), so a building drops detail by its size on screen, part by part.
const BLK = 10, GRID = [0, .045, .13]; D.GRID = GRID;
function levels(FB) {
  const t0 = performance.now(), F = FB.F, I8 = FB.I8, B = FB.B, src = FB.IX, out = new Uint32Array(FB.ni * 2 + 64), pr = []; let w = 0;
  for (const p of D.partList) for (const l of p.L) { pr.push([l[0], l[0] + l[1]]); out.set(src.subarray(l[0], l[0] + l[1]), w); l[0] = w; w += l[1]; } pr.sort((a, b) => a[0] - b[0]);
  const rep = new Int32Array(FB.nv), cel = new Float64Array(FB.nv);
  let H2 = new Float64Array(1 << 17), V2 = new Int32Array(1 << 17);
  for (const g of D.groups) {
    const c = g.chunk, run = []; c.fb = []; let q = c.f0; const e = c.f0 + c.fn; for (const r of pr) if (r[0] >= q && r[0] < e) { if (r[0] > q) run.push([q, r[0]]); q = r[1]; } if (q < e) run.push([q, e]);      // part meshes were built inside the chunk that asked for them first
    let N = 0; for (const r of run) N += r[1] - r[0]; if (!N) continue; const ix = new Uint32Array(N); { let o = 0; for (const r of run) { ix.set(src.subarray(r[0], r[1]), o); o += r[1] - r[0]; } }
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, v0 = 1e9, v1 = 0; for (let i = 0; i < N; i++) { const v = ix[i], o = v * 8; if (F[o] < x0) x0 = F[o]; if (F[o + 1] < y0) y0 = F[o + 1]; if (F[o + 2] < z0) z0 = F[o + 2]; if (v < v0) v0 = v; if (v > v1) v1 = v; }
    let x1 = -1e9, y1 = -1e9; for (let i = 0; i < N; i++) { const o = ix[i] * 8; if (F[o] > x1) x1 = F[o]; if (F[o + 1] > y1) y1 = F[o + 1]; }
    const T = N / 3, key = new Int32Array(T), nx = Math.floor((x1 - x0) / BLK) + 1, ny = Math.floor((y1 - y0) / BLK) + 1, map = new Map(), bl = [], num = []; let lk = -1, lj = 0;
    const iB = 1 / BLK, nxy = nx * ny; for (let t = 0, i = 0; t < T; t++, i += 3) {
      const a = ix[i] * 8, b = ix[i + 1] * 8, d = ix[i + 2] * 8, k = (((F[a] + F[b] + F[d]) / 3 - x0) * iB | 0) + (((F[a + 1] + F[b + 1] + F[d + 1]) / 3 - y0) * iB | 0) * nx + (((F[a + 2] + F[b + 2] + F[d + 2]) / 3 - z0) * iB | 0) * nxy;
      let j = k === lk ? lj : map.get(k); if (j === undefined) { j = bl.length; map.set(k, j); bl.push({ k, n: 0, i: [0, 0, 0], c: [0, 0, 0], b: null }); num.push(0); } lk = k; lj = j; key[t] = j; num[j]++;
    }
    const ord = bl.map((_, i) => i).sort((i, j) => bl[i].k - bl[j].k), at = new Int32Array(bl.length + 1), pos = new Int32Array(bl.length); { let o = 0; for (const j of ord) { pos[j] = at[j] = o; o += bl[j].n = num[j]; } } const srt = new Int32Array(T); for (let t = 0; t < T; t++) srt[pos[key[t]]++] = t;
    for (const j of ord) { let a0 = 1e9, a1 = 1e9, a2 = 1e9, b0 = -1e9, b1 = -1e9, b2 = -1e9; for (let n = at[j], e = n + bl[j].n; n < e; n++) for (let i = srt[n] * 3, h = i + 3; i < h; i++) { const o = ix[i] * 8, x = F[o], y = F[o + 1], z = F[o + 2]; if (x < a0) a0 = x; if (x > b0) b0 = x; if (y < a1) a1 = y; if (y > b1) b1 = y; if (z < a2) a2 = z; if (z > b2) b2 = z; } bl[j].b = [a0, a1, a2, b0, b1, b2]; }
    let cap = 1 << 10; while (cap < Math.min(v1 - v0, N) * 1.6) cap *= 2; if (H2.length < cap) { H2 = new Float64Array(cap); V2 = new Int32Array(cap); } const cm = cap - 1;
    for (let l = 0; l < 3; l++) {
      const gs = GRID[l] ? 1 / GRID[l] : 0; if (l) { H2.fill(-1, 0, cap); rep.fill(-1, v0, v1 + 1); }
      for (const j of ord) {
        const bk = bl[j]; bk.i[l] = w; if (l && bk.n < 24) { bk.i[l] = bk.i[0]; bk.c[l] = bk.c[0]; continue; }
        for (let n = at[j]; n < at[j] + bk.n; n++) {
          const t = srt[n] * 3; let a = ix[t], b = ix[t + 1], d = ix[t + 2]; if (l) {
            for (let m = 0; m < 3; m++) { const v = ix[t + m]; if (rep[v] >= 0) continue; const o = v * 8, y = v * VSZ + 20, qx = (F[o] - x0) * gs + 1.5 | 0, qy = (F[o + 1] - y0) * gs + 1.5 | 0, qz = (F[o + 2] - z0) * gs + 1.5 | 0, P = (qx * 4096 + qy) * 4096 + qz, nb = ((I8[y] + 128) / 86 | 0) * 9 + ((I8[y + 1] + 128) / 86 | 0) * 3 + ((I8[y + 2] + 128) / 86 | 0), Kk = P * 65536 + (nb * 64 + (B[y + 8] & 63)) * 16 + (B[y + 9] & 15);
              cel[v] = P; let h = Math.imul((qx * 73856093 ^ qy * 19349663 ^ qz * 83492791) + nb * 7919 + B[y + 8] * 104729, 0x85EBCA6B) >>> 9 & cm; while (H2[h] !== -1 && H2[h] !== Kk) h = h + 1 & cm; if (H2[h] === -1) { H2[h] = Kk; V2[h] = v; } rep[v] = V2[h]; }
            if (cel[a] === cel[b] || cel[b] === cel[d] || cel[a] === cel[d]) continue; a = rep[a]; b = rep[b]; d = rep[d];
          }
          out[w++] = a; out[w++] = b; out[w++] = d;
        } bk.c[l] = w - bk.i[l];
      }
    }
    for (const j of ord) { const k = bl[j], b = k.b; c.fb.push({ x: (b[0] + b[3]) / 2, y: (b[1] + b[4]) / 2, z: (b[2] + b[5]) / 2, r: hyp(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2, i: k.i, c: k.c }); }
  }
  FB.IX = out; FB.ni = w; D.stats.lodMs = Math.round(performance.now() - t0);
}
(XX.warm = XX.warm || []).push(low => GQ.bootLow('mat', low) ? [] : [[VS, FS(), true]]);   // [boot] late: the coarse version of 40-arch.js stands in until it is ready
let ready = null;
// after buildAll(): order the instances by part and grid cell, keep compact CPU copies until the GPU needs them
D.pack = function () {
  const FB = K.fb; if (!FB.AB) return; levels(FB); let total = 0; const S = D.stats, one = 1 / D.cfg.cell; for (const g of D.groups) for (const n in g.inst) total += g.inst[n].length / 13;
  const f = new Float32Array(total * 13), u = new Uint32Array(f.buffer); let w = 0;
  for (const g of D.groups) {
    for (const n in g.inst) {
      const a = g.inst[n], N = a.length / 13, p = D.parts[n], id = [], key = new Float64Array(N); let x0 = 1e9, z0 = 1e9; for (let i = 0; i < N; i++) { x0 = Math.min(x0, a[i * 13 + 3]); z0 = Math.min(z0, a[i * 13 + 11]); }
      for (let i = 0; i < N; i++) { const o = i * 13, cx = Math.floor((a[o + 3] - x0) * one), cz = Math.floor((a[o + 11] - z0) * one), up = p.name === 'tile' ? (Math.abs(a[o + 1]) > Math.abs(a[o + 9]) ? (a[o + 1] > 0 ? 1 : 2) : a[o + 9] > 0 ? 3 : 4) : 0; key[i] = up * 1e6 + cz * 1e3 + (cz % 2 ? 999 - cx : cx); id.push(i); }
      id.sort((i, j) => key[i] - key[j]); const cells = []; let c = null, last = -1;
      for (const i of id) { const o = i * 13, q = w * 13; if (key[i] !== last) { c = { i0: w, n: 0, b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], ux: 0, uy: 0, uz: 0, s: 0 }; cells.push(c); last = key[i]; } for (let j = 0; j < 12; j++) f[q + j] = a[o + j]; u[q + 12] = a[o + 12]; w++; c.n++; c.s = Math.max(c.s, hyp(a[o], a[o + 4], a[o + 8]), hyp(a[o + 1], a[o + 5], a[o + 9]), hyp(a[o + 2], a[o + 6], a[o + 10])); c.ux += a[o + 1]; c.uy += a[o + 5]; c.uz += a[o + 9]; for (let j = 0; j < 3; j++) { const v = a[o + 3 + j * 4]; if (v < c.b[j]) c.b[j] = v; if (v > c.b[j + 3]) c.b[j + 3] = v; } }
      for (const c of cells) { const b = c.b, l = hyp(c.ux, c.uy, c.uz) || 1; c.x = (b[0] + b[3]) / 2; c.y = (b[1] + b[4]) / 2; c.z = (b[2] + b[5]) / 2; c.r = hyp(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2 + p.r * c.s; c.ux /= l; c.uy /= l; c.uz /= l; delete c.b; c.flat = p.name === 'tile'; }
      { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; let sm = 0; for (const c of cells) { b[0] = Math.min(b[0], c.x - c.r); b[1] = Math.min(b[1], c.y - c.r); b[2] = Math.min(b[2], c.z - c.r); b[3] = Math.max(b[3], c.x + c.r); b[4] = Math.max(b[4], c.y + c.r); b[5] = Math.max(b[5], c.z + c.r); sm = Math.max(sm, c.s); } g.seg.push({ p, cells, x: (b[0] + b[3]) / 2, y: (b[1] + b[4]) / 2, z: (b[2] + b[5]) / 2, r: hyp(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2, s: sm }); }
    }
    g.inst = null; const c = g.chunk; g.any = c.fb.length > 0 || g.seg.length > 0;
    // the chunk's sphere must hold its parts too (roof tiles, ridge ornaments)
  }
  H = { v: new Uint8Array(FB.AB.slice(0, FB.nv * VSZ)), i: FB.IX.slice(0, FB.ni), inst: f }; S.inst = total; S.verts = FB.nv; S.tris = FB.ni / 3; S.parts = D.partList.length; FB.AB = FB.F = FB.B = FB.I8 = FB.IX = null;
};
function upload() {
  const G = D.gl; prog = program(VS, FS(), 'xaSect'); shProg = program(VS, `flat in vec4 vM; out vec4 o; void main(){ if(abs(vM.x-13.)<.5)discard; o=vec4(1.); }`, 'xaSectSh'); atlas = paintAtlas();
  vaoC = gl.createVertexArray(); gl.bindVertexArray(vaoC); gl.bindBuffer(gl.ARRAY_BUFFER, G.vb); meshAttr(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.ib);
  const vb = buf(H.v); vaoF = gl.createVertexArray(); gl.bindVertexArray(vaoF); gl.bindBuffer(gl.ARRAY_BUFFER, vb); meshAttr(); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, H.i, gl.STATIC_DRAW);
  gl.bindVertexArray(null); instB = buf(H.inst); vaoI = gl.createVertexArray(); gl.bindVertexArray(vaoI); gl.bindBuffer(gl.ARRAY_BUFFER, vb); meshAttr(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindBuffer(gl.ARRAY_BUFFER, instB); instPtr(0); for (const l of [5, 6, 7, 8]) gl.vertexAttribDivisor(l, 1); gl.bindVertexArray(null); H = null;
}
function instPtr(i) { const o = i * STR; loc(5, 4, gl.FLOAT, false, STR, o); loc(6, 4, gl.FLOAT, false, STR, o + 16); loc(7, 4, gl.FLOAT, false, STR, o + 32); loc(8, 4, gl.UNSIGNED_BYTE, true, STR, o + 48); }
D.on = tier => { if (tier < 1 || failed || D.cfg.off || !D.gl) return false; if (!prog) { if (!H || !window.XM_GLSL || !(ready || (ready = progLate(VS, FS())))()) return false; try { upload(); } catch (e) { failed = true; XX.logErr('arch:sect', e); return false; } } return true; };

// ================================================================ draw ============================================================================
// Everything here chooses by size on screen: FPX = pixels per metre at 1 m in the picture that is really drawn (FSR: the internal one).
let FPX = 700, TIER = 2; const PLN = new Float64Array(24);
const nearOf = tier => XX.ultra() ? 135 : Math.min(D.cfg.near, Math.max(FPX * .10, 55)) * (tier > 1 ? 1 : .55);
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z), dist = (c, cam) => Math.max(len3(c.x - cam[0], c.y - cam[1], c.z - cam[2]) - c.r, 0);
function measure(tier) {   // once per frame and tier: switch distances per part, for scale 1
  let h = 900; try { h = rndH(); } catch (e) { h = canvas.height; } FPX = h * .902; TIER = tier; const k = D.cfg.lod * (XX.ultra() ? 2.2 : tier > 1 ? 1 : .62), f = FPX * k * Math.sqrt(.5 / D.cfg.triPx);
  for (const p of D.partList) { const n = p.L.length, q = p.q || (p.q = new Float64Array(n + 1)); for (let i = 0; i < n; i++) q[i] = p.L[i][2] * f; q[n] = 0; }
  D.kd = k;
}
function planesOf() { for (let k = 0; k < 24; k += 4) { const l = 1 / (len3(planes[k], planes[k + 1], planes[k + 2]) || 1); PLN[k] = planes[k] * l; PLN[k + 1] = planes[k + 1] * l; PLN[k + 2] = planes[k + 2] * l; PLN[k + 3] = planes[k + 3] * l; } }
function side(x, y, z, r) { let q = 1; for (let k = 0; k < 24; k += 4) { const d = PLN[k] * x + PLN[k + 1] * y + PLN[k + 2] * z + PLN[k + 3]; if (d < -r) return -1; if (d < r) q = 0; } return q; }      // −1 outside, 0 on the edge, 1 inside
// level of a part at distance d (already free of the cell's radius); −1 = not drawn
function levelOf(p, d, s) { const n = p.L.length, D0 = p.d, dk = d / (D.kd * (s < 1 ? 1 : s > 1.6 ? 1.6 : s)); if (dk > D0[D0.length - 1]) return -1; let q = 0; while (q < n - 1 && (dk > D0[q] || d > p.q[q] * s)) q++; return q; }
// runs of neighbouring cells with the same level become one instanced call; hidden cells in between go along while they are cheaper than a call
function drawInst(g, cam, sh) {
  gl.bindBuffer(gl.ARRAY_BUFFER, instB); const cx = cam[0], cy = cam[1], cz = cam[2], lo = sh ? sh.i + 1 : 0, vk = D.kd;
  for (let j = 0; j < g.seg.length; j++) {
    const S = g.seg[j], p = S.p; if (sh && !p.sh) continue; const far = p.d[p.d.length - 1] * vk * (S.s > 1.6 ? 1.6 : S.s < 1 ? 1 : S.s); if (len3(S.x - cx, S.y - cy, S.z - cz) - S.r > far) continue;
    let all = 0; if (sh) { if (!sh.vis(S.x, S.y, S.z, S.r)) continue; } else { all = side(S.x, S.y, S.z, S.r); if (all < 0) continue; }
    const C = S.cells, n = p.L.length; let a = 0, e = 0, lv = -1;
    for (let i = 0; i < C.length; i++) {
      const c = C[i], ax = cx - c.x, ay = cy - c.y, az = cz - c.z, d = len3(ax, ay, az) - c.r * .8; let q = levelOf(p, d > 0 ? d : 0, c.s); if (q < 0) continue; if (sh) { if (q < lo) q = lo < n ? lo : n - 1; if (!sh.vis(c.x, c.y, c.z, c.r)) continue; }
      else if ((c.flat && ax * c.ux + ay * c.uy + az * c.uz < -c.r * .75) || (!all && side(c.x, c.y, c.z, c.r) < 0)) continue;
      if (q === lv && (c.i0 - e) * p.L[q][1] <= 1800) { e = c.i0 + c.n; continue; } if (lv >= 0) emit(p.L[lv], a, e - a); a = c.i0; e = a + c.n; lv = q;
    } if (lv >= 0) emit(p.L[lv], a, e - a);
  }
}
let dr = 0, tr = 0; function emit(l, a, m) { instPtr(a); gl.drawElementsInstanced(gl.TRIANGLES, l[1], gl.UNSIGNED_INT, l[0] * 4, m); dr++; tr += l[1] / 3 * m; }
// fine surfaces: a block may lose GRID[l] metres of shape once that is less than cfg.err pixels
let bA = 0, bE = 0; const putB = () => { if (bE > bA) { gl.drawElements(gl.TRIANGLES, bE - bA, gl.UNSIGNED_INT, bA * 4); dr++; tr += (bE - bA) / 3; } bA = bE = 0; };
function drawFine(c, cam, sh) {
  const k = FPX * D.kd / D.cfg.err, d1 = GRID[1] * k, d2 = GRID[2] * k, lo = sh ? sh.i + 1 : 0; bA = bE = 0;
  for (let l = 0; l < 3; l++) for (let i = 0; i < c.fb.length; i++) { const b = c.fb[i], d = len3(b.x - cam[0], b.y - cam[1], b.z - cam[2]) - b.r; let q = d > d2 ? 2 : d > d1 ? 1 : 0; if (q < lo) q = lo; if (q !== l || !b.c[q] || (sh ? !sh.vis(b.x, b.y, b.z, b.r) : side(b.x, b.y, b.z, b.r) < 0)) continue; if (bE && b.i[q] >= bE && b.i[q] - bE <= 1800) bE = b.i[q] + b.c[q]; else { putB(); bA = b.i[q]; bE = bA + b.c[q]; } } putB();
}
const batch = []; const byDist = (a, b) => a.dd - b.dd;
D.begin = () => { batch.length = 0; };
D.add = c => { batch.push(c); };                          // visible sect chunks of this frame (40-arch.js archDraw)
function range(a, n) { if (n > 0) { gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, a * 4); dr++; tr += n / 3; } }
D.flush = function (cam, tier, lamp, tex) {
  if (!batch.length) return; measure(tier); planesOf(); dr = tr = 0; const near = nearOf(tier), p = prog;
  gl.useProgram(p); setCommon(p); gl.uniform4f(p.u('xaLamp'), lamp, 1, A.cfg.lampGain, 0); gl.uniform2f(p.u('uXsP'), D.plqRows[0], D.plqRows[1]); D.cmf(p); if (tex) { XX.bindTex(tex, 7); gl.uniform1i(p.u('xaTex'), 7); } gl.activeTexture(gl.TEXTURE19); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(p.u('uXsO'), 19); gl.activeTexture(gl.TEXTURE0); identity();
  const us = p.u('uXs'); for (const c of batch) { c.dd = dist(c, cam); c.f = c.g && c.g.any ? Math.min(1, Math.max(0, (c.dd - near + 10) / 10)) : 1; c.dt = 0; } batch.sort(byDist);
  gl.bindVertexArray(vaoF); for (const c of batch) if (c.f < 1 && c.fb.length) { const t = tr; gl.uniform2f(us, c.f, 1); drawFine(c, cam, null); c.dt += tr - t; }
  gl.bindVertexArray(vaoI); for (const c of batch) if (c.f < 1) { const t = tr; gl.uniform2f(us, c.f, 1); drawInst(c.g, cam, null); c.dt += tr - t; }
  gl.bindVertexArray(vaoC); identity(); for (const c of batch) {
    const t = tr; if (c.f >= 1) { gl.uniform2f(us, 0, 0); range(c.i0, c.n); } else { if (c.n > c.nc) { gl.uniform2f(us, 0, 0); range(c.i0 + c.nc, c.n - c.nc); } if (c.f > 0 && c.nc) { gl.uniform2f(us, c.f, 0); range(c.i0, c.nc); } } c.dt += tr - t;
  }
  gl.bindVertexArray(null); D.stats.calls = dr; D.stats.drawnTris = tr;
};
// shadow pass: near and middle cascades take a lighter version of the geometry the main pass shows (a coarse caster would put the finer surface inside it in shade)
D.shadow = function (list, s, cam, tier) {
  if (!list.length) return; measure(tier); dr = tr = 0; const near = nearOf(tier) - 5, nr = s.i ? near * .5 : near; gl.useProgram(shProg); setCommon(shProg); identity();
  for (const c of list) c.sf = s.i < 2 && c.g && c.g.any && dist(c, cam) < nr;
  gl.bindVertexArray(vaoC); for (const c of list) { const a = c.sf ? c.nc : 0; range(c.i0 + a, c.n - a); }
  gl.bindVertexArray(vaoF); for (const c of list) if (c.sf) drawFine(c, cam, s);
  gl.bindVertexArray(vaoI); for (const c of list) if (c.sf) drawInst(c.g, cam, s); gl.bindVertexArray(null); D.stats['shadow' + s.i] = tr;
};
