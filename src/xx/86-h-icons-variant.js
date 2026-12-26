// 86-h-icons-variant.js — 物品圖上的星與丹紋：材料的星畫在左下，丹藥的紋是繞著丹飛的金線與右下的丹珠（docs/modules/craftui.md）
//   XX.itemVar { tag(id, px, key), canvas(id, px, key), pearl(px, key), draw }；XX.itemPage.icon(id, px, key) 走這裡。
//   成色鍵見 84-a-variants.js：'0' 素品、'1'–'3' 星或紋、'p:加乘' 完美丹。沒有成色的就是原圖。
const XX = window.XX, I = XX && XX.itemIcons, E = I && I.engine; if (!E) return;
const D = document, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const VR = () => XX.vr, isPill = id => !!(XX.stars && XX.stars.isPill(id));
const mk = w => { const c = D.createElement('canvas'); c.width = c.height = w; return c; };
const COL = [null, ['#e8c27a', '#fff2c8'], ['#ffca55', '#fff6cf'], ['#ffb02e', '#fffbe0'], ['#ffd76a', '#ffffff']];      // 一紋、二紋、三紋、完美

function star(g, x, y, r, f, s) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i & 1 ? r * .46 : r; g.lineTo(x + cos(a) * q, y + sin(a) * q); } g.closePath(); if (s) { g.lineJoin = 'round'; g.lineWidth = r * .62; g.strokeStyle = s; g.stroke(); } g.fillStyle = f; g.fill(); }
/** 一道丹紋：繞丹的一圈金線，後半在圖後、前半在圖前；尾細頭亮 */
function orbit(g, w, i, back, C) {
  const tilt = [-.4, .42, .02][i % 3], rx = w * (.455 - i * .012), ry = w * (.17 + i * .03), cx = w * .5, cy = w * (.55 - i * .02), N = 36, ct = cos(tilt), st = sin(tilt), A = [], B = [], a0 = back ? Math.PI : 0;
  const at = q => { const x = cos(q) * rx, y = sin(q) * ry; return [cx + x * ct - y * st, cy + x * st + y * ct]; };
  for (let k = 0; k <= N; k++) { const t = k / N, q = a0 + t * Math.PI, u = back ? t * .45 : .45 + t * .55, p = at(q), r = at(q + .01), dx = r[0] - p[0], dy = r[1] - p[1], l = Math.hypot(dx, dy) || 1, h = w * (.002 + .012 * u); A.push([p[0] - dy / l * h, p[1] + dx / l * h]); B.push([p[0] + dy / l * h, p[1] - dx / l * h]); }
  const P = new Path2D(); A.concat(B.reverse()).forEach((p, k) => (k ? P.lineTo(p[0], p[1]) : P.moveTo(p[0], p[1]))); P.closePath(); g.save(); g.lineJoin = 'round'; g.lineWidth = w * .014; g.strokeStyle = 'rgba(64,30,6,.6)'; g.stroke(P);
  const L = g.createLinearGradient(cx + rx * ct, 0, cx - rx * ct, 0); L.addColorStop(back ? 1 : 0, back ? 'rgba(190,120,40,.35)' : C[0]); L.addColorStop(back ? 0 : 1, back ? C[0] : C[1]); g.fillStyle = L; g.fill(P);
  if (!back) { const [x, y] = at(Math.PI), r = w * .05, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#fffef2'); q.addColorStop(.3, C[1]); q.addColorStop(1, 'rgba(255,190,70,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.restore();
}
/** 丹珠：幾道紋就刻幾道，小圖也數得出來 */
function pearl(g, x, y, r, n, px) {
  g.save(); g.beginPath(); g.arc(x, y, r * 1.17, 0, TAU); g.fillStyle = '#2a170b'; g.fill(); g.beginPath(); g.arc(x, y, r * 1.06, 0, TAU); g.fillStyle = px ? '#ffe39a' : '#b98a3e'; g.fill();
  const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r); if (px) { q.addColorStop(0, '#fffbe6'); q.addColorStop(.45, '#ffcf56'); q.addColorStop(1, '#a8480f'); } else { q.addColorStop(0, '#fff3d6'); q.addColorStop(.5, '#d99a4c'); q.addColorStop(1, '#6e3412'); }
  g.beginPath(); g.arc(x, y, r * .94, 0, TAU); g.fillStyle = q; g.fill(); g.clip(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * r * .56; for (const [c, l] of [['rgba(255,240,190,.75)', r * .30], ['#6b1408', r * .2]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(x - r * .62, y + o + r * .16); g.bezierCurveTo(x - r * .2, y + o - r * .34, x + r * .2, y + o + r * .34, x + r * .62, y + o - r * .16); g.stroke(); } }
  g.restore();
}
function draw(x, id, key, w) {
  const k = VR().keyOf(key), n = VR().star(k), px = k[0] === 'p'; if (!n) { x.drawImage(I.canvas(id, w), 0, 0, w, w); return; }
  if (!isPill(id)) { x.drawImage(I.canvas(id, w), 0, 0, w, w); const r = w * .082, s = r * 1.72, y = w * .885; for (let i = 0; i < n; i++) star(x, w * .115 + i * s, y, r, '#ffd75e', '#3a1d08'); return; }
  const C = COL[px ? 4 : n]; x.save();
  { const q = x.createRadialGradient(w * .5, w * .52, w * .08, w * .5, w * .52, w * .5), a = px ? .85 : .16 + n * .13; q.addColorStop(0, 'rgba(255,226,140,' + a + ')'); q.addColorStop(.55, 'rgba(255,186,80,' + a * .45 + ')'); q.addColorStop(1, 'rgba(255,170,60,0)'); x.fillStyle = q; x.fillRect(0, 0, w, w); }
  if (px) { const q = x.createRadialGradient(0, 0, w * .2, 0, 0, w * .5); q.addColorStop(0, 'rgba(255,236,170,.6)'); q.addColorStop(1, 'rgba(255,220,130,0)'); x.fillStyle = q; x.translate(w * .5, w * .5); for (let i = 0; i < 18; i++) { x.rotate(TAU / 18); const l = w * (i & 1 ? .4 : .5); x.beginPath(); x.moveTo(-w * .004, 0); x.lineTo(-w * .02, -l); x.lineTo(w * .02, -l); x.lineTo(w * .004, 0); x.fill(); } x.setTransform(1, 0, 0, 1, 0, 0); }
  for (let i = 0; i < n; i++) orbit(x, w, i, true, C); const m = w * .055; x.drawImage(I.canvas(id, w), m, m, w - m * 2, w - m * 2); for (let i = 0; i < n; i++) orbit(x, w, i, false, C);
  pearl(x, w * .815, w * .815, w * .145, n, px); x.restore();
}
// 圖像引擎的外掛族：'v:id~成色'
const cut = s => { const a = s.slice(2).split('~'); return [a[0], a[1] || '0']; };
E.ext.v = { cached: (s, w) => I.cached(cut(s)[0], w), draw: (x, s, w) => { const a = cut(s); draw(x, a[0], a[1], w); } };
const snap = w => { for (const v of [48, 64, 96, 128, 192, 256, 384]) if (w <= v) return v; return 512; };
XX.itemVar = {
  draw,
  tag(id, px, key) { const k = VR() ? VR().keyOf(key) : '0'; if (k === '0') return I.tag(id, px); px = px || 56; const n = snap(px * Math.min(2, window.devicePixelRatio || 1)); E.wake(); return '<canvas class="xx-ii" data-ii="v:' + String(id).replace(/[^\w-]/g, '') + '~' + k + '" width="' + n + '" height="' + n + '" style="width:' + px + 'px;height:' + px + 'px" aria-hidden="true"></canvas>'; },
  canvas(id, px, key) { const w = snap(px || 128), c = mk(w); draw(c.getContext('2d'), id, key, w); return c; },
  /** 只有丹珠（清單裡的小記號） */
  pearl(px, key) { const w = snap(px * 2), c = mk(w), k = VR().keyOf(key); pearl(c.getContext('2d'), w / 2, w / 2, w * .4, VR().star(k), k[0] === 'p'); return c; }
};

// ---- 廢丹、廢器與介面小圖 ----
const def = I.def;
def('ui_waste_pill', (g, K) => {                                       // 燒裂的焦丹，裂縫裡還有一點餘火，旁邊掉了兩塊碎殼
  K.shadow(50, 84, 34, 7); K.ball(50, 50, 32, '#4a4038', { gloss: .18 });
  for (const p of ['M26 38 L38 46 L34 58 L46 66 L44 80', 'M38 46 L52 40 L60 22', 'M46 66 L62 60 L78 64', 'M62 60 L66 46 L80 40']) { K.line(K.P(p), '#1a1210', 4.6); K.line(K.P(p), '#e8622a', 1.7); }
  K.solid(K.P('M12 80 L22 70 L32 78 L24 88Z'), '#3e342d', { mat: 'stone', bevel: 4 }); K.solid(K.P('M74 84 L84 76 L92 86 L82 92Z'), '#3e342d', { mat: 'stone', bevel: 4 }); K.smoke([[58, 26], [64, 16], [54, 8], [60, 0]], 9, '#8a8078');
}, { grade: 1 });
def('ui_waste_gear', (g, K) => {                                       // 斷成兩截的劍胚
  K.shadow(50, 86, 36, 6); K.solid(K.P('M20 88 L14 82 L44 50 L52 56 L46 60 L50 64 L26 92Z'), '#6a6460', { mat: 'metal', bevel: 5 }); K.solid(K.P('M58 44 L64 38 L60 34 L84 8 L92 6 L90 16 L68 48 L62 52Z'), '#7a726c', { mat: 'metal', bevel: 5 });
  K.line(K.P('M24 84 L44 60'), '#2a2422', 2.4); K.line(K.P('M66 40 L84 16'), '#2a2422', 2.4); K.spark(54, 50, 9, '#ff9a4a'); K.solid(K.P('M70 80 L80 74 L86 82 L76 88Z'), '#5a5450', { mat: 'metal', bevel: 3 });
}, { grade: 1 });
def('ui_dan', (g, K) => { K.shadow(); K.solid(K.P('M22 40 C12 40 10 22 20 20 L24 28 M78 40'), '#8a5a24', { bevel: 3 }); K.solid(K.blob([[22, 42], [50, 36], [78, 42], [84, 60], [70, 78], [30, 78], [16, 60]]), '#b07a34', { mat: 'metal', bevel: 12 }); K.solid(K.P('M20 42 L80 42 L76 34 L24 34Z'), '#c99548', { mat: 'metal', bevel: 5 }); K.solid(K.blob([[28, 34], [50, 14], [72, 34], [50, 38]]), '#a8702c', { mat: 'metal', bevel: 7 }); K.ball(50, 13, 6, '#d8b468', { gloss: .6 }); for (const x of [28, 72]) K.tube([[x, 76], [x + (x < 50 ? -5 : 5), 94]], 5, 3.4, '#8a5a24'); K.solid(K.ell(50, 58, 11), '#f08a34', { bevel: 3 }); });
