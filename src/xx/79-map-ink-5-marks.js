// 79-map-ink-5-marks.js — 輿圖上的記號（墨與朱砂，形狀各不相同，不靠顏色分辨）、名牌與排字。
//   I.mark(g, 種類, x, y, s, d)：記號；I.place(標籤, 記號框, 範圍)：排字，兩個名字永遠不疊；I.write：照排好的位置寫。單位都是畫布像素。
const XX = window.XX, I = XX.mapInk; if (!I || !I.B) return;
const SERIF = '"Noto Serif TC","Songti TC","Source Han Serif TC","PMingLiU",serif', KAI = '"Kaiti TC","STKaiti","DFKai-SB","BiauKai","KaiTi",' + SERIF, TAU = Math.PI * 2;
I.fonts = { SERIF, KAI };
const INK = '#241c15', CIN = '#a8301f', PAP = '#fbf1d9';
const poly = (g, L) => { g.beginPath(); for (let i = 0; i < L.length; i += 2) if (i) g.lineTo(L[i], L[i + 1]); else g.moveTo(L[i], L[i + 1]); g.closePath(); };
const fin = (g, f, d, k, c) => { g.lineJoin = 'round'; g.lineWidth = (k || 1.3) * d + 2.2 * d; g.strokeStyle = 'rgba(251,241,217,.92)'; g.stroke(); g.fillStyle = f; g.fill(); g.lineWidth = (k || 1.3) * d; g.strokeStyle = c || INK; g.stroke(); };      // 外圈留一道紙白，壓在什麼顏色上都看得見
const MARKS = {
  quest(g, x, y, s, d) { g.beginPath(); g.arc(x, y, s * 1.75, 0, TAU); g.fillStyle = 'rgba(255,214,110,.42)'; g.fill(); g.lineWidth = 1.2 * d; g.strokeStyle = CIN; g.stroke(); poly(g, [x, y - s * 1.35, x + s, y, x, y + s * 1.35, x - s, y]); fin(g, '#f0bd3c', d, 1.6); poly(g, [x, y - s * .5, x + s * .36, y, x, y + s * .5, x - s * .36, y]); g.fillStyle = CIN; g.fill(); },
  rumor(g, x, y, s, d) { g.beginPath(); g.arc(x, y - s * .35, s * .92, Math.PI * .72, Math.PI * 2.28); g.lineTo(x, y + s * 1.25); g.closePath(); fin(g, '#2f7a66', d); g.fillStyle = PAP; g.fillRect(x - s * .16, y - s * .95, s * .32, s * .72); g.fillRect(x - s * .16, y - s * .08, s * .32, s * .3); },      // 有話要說的人、聽來的事：一滴墨，裡頭一個驚歎
  place(g, x, y, s, d) { g.beginPath(); g.moveTo(x - s, y - s * .3); g.quadraticCurveTo(x - s * .4, y - s * .5, x, y - s * 1.15); g.quadraticCurveTo(x + s * .4, y - s * .5, x + s, y - s * .3); g.lineTo(x + s * .72, y - s * .3); g.lineTo(x + s * .72, y + s); g.lineTo(x - s * .72, y + s); g.lineTo(x - s * .72, y - s * .3); g.closePath(); fin(g, '#b87a2a', d); g.fillStyle = INK; g.fillRect(x - s * .2, y + s * .25, s * .4, s * .75); },
  yao(g, x, y, s, d) { const L = []; for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + i / 14 * TAU, r = s * (i & 1 ? .82 : 1.5); L.push(x + Math.cos(a) * r, y + Math.sin(a) * r); } poly(g, L); fin(g, '#c6311f', d); g.fillStyle = PAP; for (const u of [-1, 1]) { poly(g, [x + u * s * .16, y + s * .1, x + u * s * .62, y - s * .32, x + u * s * .5, y + s * .16]); g.fill(); } },
  boss(g, x, y, s, d) { poly(g, [x - s * 1.25, y - s * 1.3, x - s * .5, y - s * .72, x + s * .5, y - s * .72, x + s * 1.25, y - s * 1.3, x + s, y + s * .1, x, y + s * 1.2, x - s, y + s * .1]); fin(g, '#5c1510', d); g.fillStyle = '#ffd98a'; for (const u of [-1, 1]) { poly(g, [x + u * s * .14, y + s * .08, x + u * s * .66, y - s * .26, x + u * s * .52, y + s * .2]); g.fill(); } },
  home(g, x, y, s, d) { poly(g, [x - s * 1.25, y - s * .1, x, y - s * 1.2, x + s * 1.25, y - s * .1, x + s * .85, y - s * .1, x + s * .85, y + s, x - s * .85, y + s, x - s * .85, y - s * .1]); fin(g, '#b23a2c', d); g.fillStyle = PAP; g.fillRect(x - s * .22, y + s * .2, s * .44, s * .8); },
  array(g, x, y, s, d) { g.beginPath(); g.arc(x, y, s, 0, TAU); fin(g, '#e9dfc0', d, 1.1); g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .52; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } g.lineWidth = .8 * d; g.stroke(); g.beginPath(); g.arc(x, y, s * .38, 0, TAU); g.fillStyle = '#2d6d78'; g.fill(); },
  dock(g, x, y, s, d) { g.beginPath(); g.moveTo(x - s * 1.15, y + s * .15); g.lineTo(x + s * 1.15, y + s * .15); g.quadraticCurveTo(x + s * .8, y + s, x + s * .4, y + s); g.lineTo(x - s * .5, y + s); g.quadraticCurveTo(x - s * .9, y + s * .8, x - s * 1.15, y + s * .15); g.closePath(); fin(g, '#8a5a2c', d, 1.1); g.beginPath(); g.moveTo(x - s * .1, y - s * 1.2); g.quadraticCurveTo(x + s * 1.05, y - s * .6, x + s * .8, y - s * .05); g.lineTo(x - s * .1, y - s * .05); g.closePath(); fin(g, '#e9dfc0', d, 1); },      // 飛舟泊台：一葉小舟
  peer(g, x, y, s, d) { g.beginPath(); g.arc(x, y - s * .5, s * .5, 0, TAU); g.moveTo(x - s * .85, y + s); g.quadraticCurveTo(x, y - s * .7, x + s * .85, y + s); g.closePath(); fin(g, '#35568e', d, 1); },
  you(g, x, y, s, d, yaw) { g.beginPath(); g.arc(x, y, s * 1.55, 0, TAU); g.fillStyle = 'rgba(255,246,222,.62)'; g.fill(); g.lineWidth = 1.7 * d; g.strokeStyle = CIN; g.stroke(); g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.moveTo(x + Math.cos(a) * s * 1.55, y + Math.sin(a) * s * 1.55); g.lineTo(x + Math.cos(a) * s * 1.85, y + Math.sin(a) * s * 1.85); } g.stroke(); g.save(); g.translate(x, y); g.rotate(-(yaw || 0)); poly(g, [0, -s * 1.12, s * .74, s * .8, 0, s * .36, -s * .74, s * .8]); g.lineJoin = 'round'; g.fillStyle = '#c8321f'; g.fill(); g.lineWidth = 1.5 * d; g.strokeStyle = INK; g.stroke(); g.restore(); },
  seal(g, x, y, s, d, ch) { g.fillStyle = 'rgba(251,241,217,.92)'; g.fillRect(x - s - d, y - s - d, (s + d) * 2, (s + d) * 2); g.fillStyle = CIN; g.fillRect(x - s, y - s, s * 2, s * 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 ' + (s * 1.55).toFixed(1) + 'px ' + KAI; g.fillStyle = '#fff3da'; g.fillText(ch, x, y + s * .08); },
  // 地方的種類：寫在等級旁邊的小記
  safe(g, x, y, s, d) { g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * TAU; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a - .6) * s, y + Math.sin(a - .6) * s, x + Math.cos(a) * s * 1.1, y + Math.sin(a) * s * 1.1); g.quadraticCurveTo(x + Math.cos(a + .6) * s, y + Math.sin(a + .6) * s, x, y); } g.fillStyle = '#2f7a66'; g.fill(); },
  wild(g, x, y, s) { g.fillStyle = '#7a4a1c'; for (const [u, v, r] of [[0, .35, .56], [-.72, -.15, .28], [-.26, -.68, .3], [.26, -.68, .3], [.72, -.15, .28]]) { g.beginPath(); g.ellipse(x + u * s, y + v * s, r * s, r * s * (v > 0 ? .85 : 1.2), 0, 0, TAU); g.fill(); } },
  scenic(g, x, y, s, d) { g.lineWidth = 1.3 * d; g.strokeStyle = '#2d6480'; g.lineCap = 'round'; for (const v of [-.45, .35]) { g.beginPath(); g.moveTo(x - s, y + v * s); g.quadraticCurveTo(x - s * .5, y + (v - .7) * s, x, y + v * s); g.quadraticCurveTo(x + s * .5, y + (v + .7) * s, x + s, y + v * s); g.stroke(); } },
  bossland(g, x, y, s) { poly(g, [x - s, y - s, x - s * .4, y - s * .5, x + s * .4, y - s * .5, x + s, y - s, x + s * .8, y + s * .2, x, y + s, x - s * .8, y + s * .2]); g.fillStyle = CIN; g.fill(); },
  step(g, x, y, s, d) { g.beginPath(); g.moveTo(x - s, y + s * .8); for (const [u, v] of [[-.35, .8], [-.35, .2], [.3, .2], [.3, -.4], [1, -.4]]) g.lineTo(x + u * s, y + v * s); g.lineWidth = 1.7 * d; g.strokeStyle = '#7a4a1c'; g.stroke(); },
  town(g, x, y, s) { poly(g, [x - s, y - s * .15, x, y - s, x + s, y - s * .15, x + s * .7, y - s * .15, x + s * .7, y + s * .8, x - s * .7, y + s * .8, x - s * .7, y - s * .15]); g.fillStyle = '#96621c'; g.fill(); }
};
I.mark = (g, k, x, y, s, d, o) => { g.save(); (MARKS[k] || MARKS.rumor)(g, x, y, s, d, o); g.restore(); };
I.KIND = { safe: ['safe', '#1f5747'], town: ['town', '#6b4410'], scenic: ['scenic', '#21506a'], wild: ['wild', '#5a3512'], meadow: ['wild', '#5a3512'], trial: ['step', '#5a3512'], boss: ['bossland', '#8e2013'] };
I.KNAME = { safe: '淨地', town: '城鎮', scenic: '勝境', wild: '妖獸野地', meadow: '荒地', trial: '天梯', boss: '首領凶地' };

// ---- 標籤：{ t 名字, x, y（真的位置）, p 先後, st 'flag'|'big'|'mid'|'sm', col, lv, kind, r（地方半徑）, must }  →  可能的擺法 ------------------
const MW = new Map(), wid = (g, f, t) => { const k = f + t; let w = MW.get(k); if (w === undefined) { g.font = f; w = g.measureText(t).width; if (MW.size > 900) MW.clear(); MW.set(k, w); } return w; };
const FS = { big: 16.5, mid: 13, sm: 12.5 }, LV = 12;
function shapes(g, L, d) {
  d *= L.big || 1;      // 大螢幕字大一點
  const o = [], C = L.st === 'flag' ? L.t.split('・').filter(s => s) : null;
  if (C) { const f = 15.5 * d, n = Math.max(...C.map(s => [...s].length)), w = C.length * f * 1.18 + 11 * d, h = n * f * 1.1 + 21 * d; if (L.lv) { const f2 = LV * d, F2 = '600 ' + f2.toFixed(1) + 'px ' + SERIF; o.push({ flag: C, f, bw: w, w: Math.max(w, wid(g, F2, L.lv) + 6 * d), h: h + 14 * d, h0: h, lv: [L.lv, F2, 14 * d] }); } else o.push({ flag: C, f, bw: w, w, h, h0: h }); }
  const st = L.st === 'flag' ? 'big' : L.st, f = FS[st] * d, F = (st === 'big' ? '900 ' : '700 ') + f.toFixed(1) + 'px ' + (st === 'big' ? KAI : SERIF), f2 = LV * d, F2 = '600 ' + f2.toFixed(1) + 'px ' + SERIF, w = wid(g, F, L.t), ic = L.kind && st === 'big' ? 12 * d : 0;
  if (L.lv && st === 'big') { const w2 = wid(g, F2, L.lv) + ic; o.push({ rows: [[L.t, F, f, 0], [L.lv, F2, f2, ic]], w: Math.max(w, w2) + 7 * d, h: f * 1.14 + f2 * 1.3 + 2 * d }); }
  o.push({ rows: [[L.t, F, f, L.lv ? 0 : ic]], w: w + (L.lv ? 0 : ic) + 7 * d, h: f * 1.3 });
  if ([...L.t].length > 5 && L.wrap) { const c = [...L.t], cut = L.t.includes('・') ? L.t.indexOf('・') : Math.ceil(c.length / 2), a = c.slice(0, cut).join(''), b = c.slice(cut + (c[cut] === '・' ? 1 : 0)).join(''); o.push({ rows: [[a, F, f, 0], [b, F, f, 0]], w: Math.max(wid(g, F, a), wid(g, F, b)) + 6 * d, h: f * 2.35 }); }
  return o;
}
const hit = (B, x, y, w, h, m) => { for (const b of B) if (Math.abs(b[0] - x) < (b[2] + w) / 2 + m && Math.abs(b[1] - y) < (b[3] + h) / 2 + m) return true; return false; };
// 排字：先後照 p。每個名字試幾個位置（離真的位置最近的先），都放不下就先不寫，放大了自然有位置；must 的一定寫（最先排）
//   hard：蓋不得的記號與按鈕 [x, y, w, h]；soft：最好別蓋的小記號；roofs：大殿、城樓，名牌盡量讓開
I.place = (g, LS, hard, soft, W, H, d, roofs) => {
  const N = [], out = [], gap = 2 * d, own = LS.filter(L => L.r != null), far = (L, x, y, w, h) => { const o = Math.max(Math.abs(x - L.x) - w / 2, 0), v = Math.max(Math.abs(y - L.y) - h / 2, 0), D = Math.hypot(o, v); if (D > Math.max(L.r * .62, 26 * d)) return true; const q = Math.hypot(x - L.x, y - L.y); for (const K of own) if (K !== L && K.t !== L.t && (Math.hypot(x - K.x, y - K.y) < q * .95 || Math.abs(x - K.x) < w / 2 && Math.abs(y - K.y) < h / 2 && K.r < L.r * 1.4)) return true; return false; };      // 名字不得離自己的地方太遠，也不得靠別處更近
  LS.sort((a, b) => a.p - b.p || a.x - b.x || a.y - b.y);
  for (const L of LS) {
    let done = null; const S = shapes(g, L, d), q = (L.gap || 8) * d, R = (L.r || 0);
    for (const s of S) { for (let ps = 0; ps < 2 && !done; ps++) {
      const w = s.w, h = s.h, P = [], up = q + h / 2, sd = q + w / 2;
      if (s.flag) { const e = Math.min(R * .6, 80 * d) + s.bw / 2; for (const v of [-.4, -.1, -.75, .3]) for (const u of [1, -1, .7, -.7, 1.3, -1.3]) P.push([L.x + u * e, L.y + v * h]); for (const u of [0, .5, -.5]) P.push([L.x + u * e, L.y - h / 2 - 4 * d], [L.x + u * e, L.y + h / 2 + 4 * d]); }
      else if (L.r != null) { const o = Math.min(R * .55, 40 * d); for (const v of [-o, 0, o, -o - h, o + h, -o - h * 2]) for (const u of [0, -.45, .45, -.8, .8]) P.push([L.x + u * w, L.y + v]); }
      else for (const v of L.up ? [-up, up] : [up, -up]) P.push([L.x, L.y + v]);
      if (!s.flag && L.r == null) { P.push([L.x + sd, L.y], [L.x - sd, L.y]); for (const v of [up, -up]) for (const u of [-1, 1]) P.push([L.x + u * w * .45, L.y + v]); if (L.must) for (let i = 1; i < 5; i++) P.push([L.x, L.y - up - i * h], [L.x, L.y + up + i * h]); }
      for (const [x0, y0] of P) { let x = x0, y = y0; if (L.must) { x = Math.max(w / 2 + 2 * d, Math.min(W - w / 2 - 2 * d, x)); y = Math.max(h / 2 + 2 * d, Math.min(H - h / 2 - 2 * d, y)); } else if (x - w / 2 < 0 || x + w / 2 > W || y - h / 2 < 0 || y + h / 2 > H) continue; if (L.r != null && far(L, x, y, w, h) || hit(N, x, y, w, h, gap) || hit(hard, x, y, w, h, 0) || !ps && (hit(soft, x, y, w, h, 0) || s.flag && roofs && hit(roofs, x, y - (h - s.h0) / 2, s.bw, s.h0, -3 * d))) continue; done = { L, s, x, y, w, h }; break; }
    } if (done) break; }
    if (!done && L.must) { const s = S[S.length - 1], w = s.w, h = s.h, x = Math.max(w / 2, Math.min(W - w / 2, L.x)); for (let i = 0; i < 40 && !done; i++) { const y = L.y + (i & 1 ? 1 : -1) * (q + h * (.5 + (i >> 1) * .6)); if (y > h / 2 && y < H - h / 2 && !hit(N, x, y, w, h, gap)) done = { L, s, x, y, w, h }; } }      // 實在擠：寧可壓著小記號，也不壓名字
    if (done) { N.push([done.x, done.y, done.w, done.h]); out.push(done); }
  }
  return out;
};
I.write = (g, P, d) => {
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const { L, s, x, y, w, h } of P) if (s.flag) { const q = s.lv ? s.lv[2] : 0; banner(g, L, s, x, y - q / 2, s.bw, h - q, d); if (q) { g.font = s.lv[1]; g.lineWidth = 3.4 * d; g.strokeStyle = 'rgba(250,240,214,.96)'; const cy = y + h / 2 - q * .48; g.strokeText(s.lv[0], x, cy); g.fillStyle = '#5d4020'; g.fillText(s.lv[0], x, cy); } }
  for (const { L, s, x, y, h } of P) if (!s.flag) { let yy = y - h / 2 + d; for (const [t, F, f, ic] of s.rows) { const cy = yy + f * .62; g.font = F; const tw = ic ? wid(g, F, t) : 0, tx = x + ic / 2; g.lineWidth = (f > 13 * d ? 4.2 : 3.4) * d; g.strokeStyle = 'rgba(250,240,214,.96)'; g.strokeText(t, tx, cy); g.fillStyle = s.rows.length > 1 && F !== s.rows[0][1] ? '#5d4020' : L.col || '#33271b'; g.fillText(t, tx, cy); if (ic) { const ix = tx - tw / 2 - ic * .55; g.beginPath(); g.arc(ix, cy, 6.6 * d, 0, TAU); g.fillStyle = 'rgba(250,240,214,.94)'; g.fill(); I.mark(g, I.KIND[L.kind] ? I.KIND[L.kind][0] : 'wild', ix, cy, 4.4 * d, d); } yy += f * 1.2; } }
  g.restore();
};
// 大地方的名牌：一面立在地上的長幡（竹竿挑著素絹，朱砂封頭，燕尾），直寫
function banner(g, L, s, x, y, w, h, d) {
  const a = x - w / 2, b = x + w / 2, t = y - h / 2 + 5 * d, e = y + h / 2, k = 6 * d;
  g.beginPath(); g.moveTo(a - 3 * d, t); g.lineTo(b + 3 * d, t); g.moveTo(x, t); g.lineTo(x, t - 5 * d); g.lineWidth = 5 * d; g.lineCap = 'round'; g.strokeStyle = 'rgba(250,240,214,.8)'; g.stroke(); g.lineWidth = 2.6 * d; g.strokeStyle = INK; g.stroke(); g.lineCap = 'butt';
  poly(g, [a, t, b, t, b, e, x, e - k, a, e]); g.lineWidth = 3.4 * d; g.strokeStyle = 'rgba(250,240,214,.75)'; g.stroke(); g.fillStyle = '#f6ead0'; g.fill(); g.fillStyle = CIN; g.fillRect(a, t, w, 4.5 * d); g.lineWidth = 1.3 * d; g.strokeStyle = INK; g.stroke(); poly(g, [a + 2.6 * d, t + 7 * d, b - 2.6 * d, t + 7 * d, b - 2.6 * d, e - 4.5 * d, x, e - k - 3 * d, a + 2.6 * d, e - 4.5 * d]); g.lineWidth = .7 * d; g.strokeStyle = 'rgba(36,28,21,.55)'; g.stroke();
  g.font = '900 ' + s.f.toFixed(1) + 'px ' + KAI; g.fillStyle = L.col || INK; s.flag.forEach((c, i) => [...c].forEach((ch, j) => g.fillText(ch, x + ((s.flag.length - 1) / 2 - i) * s.f * 1.18, t + 11 * d + s.f * (.52 + j * 1.1))));
  if (L.kind) { /* 種類記在封頭上 */ g.beginPath(); g.arc(x, t + 1.5 * d, 5.6 * d, 0, TAU); g.fillStyle = '#f6ead0'; g.fill(); g.lineWidth = 1 * d; g.strokeStyle = INK; g.stroke(); I.mark(g, I.KIND[L.kind] ? I.KIND[L.kind][0] : 'wild', x, t + 1.5 * d, 3.6 * d, d); }
}
// 別的模組在青州大地圖（paintMap 裡）要寫字：放進來，和據點的名字一起排，不會疊
const NOTE = I.notes = []; I.note = (t, x, y, col, o) => { NOTE.push(Object.assign({ t, x, y, col, st: 'mid', p: 5, gap: 9 }, o)); };
