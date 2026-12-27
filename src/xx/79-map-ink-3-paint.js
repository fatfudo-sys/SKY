// 79-map-ink-3-paint.js — 輿圖上色：紙 → 遠山 → 山地底色 → 泥金平地 → 水 → 峰樹屋橋（由北到南疊）→ 雲。
//   *paint(g, S, V)：V = { x1, z1（左上角世界座標）, k（每公尺像素）, w, h, mini }，分小步；任何一塊、任何倍率都能單獨畫，線條接得起來。
const XX = window.XX, I = XX.mapInk; if (!I || !I.Field) return;
const B = I.B, { C, TAU, clamp, lerp, step, rng, noise, fbm, h2, mix, rgb, brush, path, poly } = B, hyp = Math.hypot;
const ROOF = { jade: C.roof, grey: [118, 130, 120], red: [140, 74, 48], black: I.demon ? I.demon.ROOF : [70, 60, 63] }, WALL = { black: I.demon ? I.demon.WALL : [88, 50, 44], red: [178, 100, 66], brick: [176, 160, 132] };

// 世界座標的折線 → 路徑；線段中點當端點，輪廓就圓
function curve(g, L, X, Y, close) {
  const n = L.length; if (n < 6) return; let ax = X(L[0]), ay = Y(L[1]);
  if (close) { const mx = (ax + X(L[n - 2])) / 2, my = (ay + Y(L[n - 1])) / 2; g.moveTo(mx, my); for (let i = 2; i <= n; i += 2) { const bx = X(L[i % n]), by = Y(L[(i + 1) % n]); g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); ax = bx; ay = by; } g.closePath(); }
  else { g.moveTo(ax, ay); for (let i = 2; i < n; i += 2) { const bx = X(L[i]), by = Y(L[i + 1]); g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); ax = bx; ay = by; } g.lineTo(ax, ay); }
}
const near = (L, V) => { if (!L.bb) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < L.length; i += 2) { a = Math.min(a, L[i]); b = Math.max(b, L[i]); c = Math.min(c, L[i + 1]); d = Math.max(d, L[i + 1]); } L.bb = [a, b, c, d]; } return !(L.bb[0] > V.x1 + 20 || L.bb[1] < V.x0 - 20 || L.bb[2] > V.z1 + 20 || L.bb[3] < V.z0 - 20); };

// 低解析底色（水漬、舊黃、山腳的淡墨），放大後就是暈開的水色
// 秘境與塔裡的場地在仙山四角的雲外，另有入口，大地圖不畫（從前的框裡本來就看不到；小地圖照畫，人在裡面時用得到）
const isles = S => S.isles || (S.isles = S.a.id !== 'sect' ? [] : S.goldL.map(L => { near(L, { x0: 0, x1: 0, z0: 0, z1: 0 }); return L.bb; }).filter(b => Math.max(b[2] > 300 ? b[2] : 0, b[3] < -385 ? -b[3] : 0, b[0] > 330 ? b[0] : 0, b[1] < -330 ? -b[1] : 0)).map(b => [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, Math.max(b[1] - b[0], b[3] - b[2]) / 2 + 34]));
const outer = (S, x, z) => { for (const q of isles(S)) if (hyp(x - q[0], z - q[1]) < q[2]) return true; return false; };
function* washes(g, S, V) {
  const cell = Math.max(3, Math.min(7, V.k * 3)), w = Math.ceil(V.w / cell), h = Math.ceil(V.h / cell), c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), im = q.createImageData(w, h), d = im.data, s = 1 / S.a.g, plain = S.a.id !== 'sect';
  for (let j = 0; j < h; j++) { const z = V.z1 - (j + .5) * cell / (V.ky || V.k); for (let i = 0; i < w; i++) {
    const x = V.x1 - (i + .5) * cell / V.k, L = !V.mini && isles(S).length && outer(S, x, z) ? -90 : S.dL.at(x, z) - I.over_(S.a, x, z), n = fbm(x * .011 * s + 5, z * .02 * s), n2 = fbm(x * .035 * s, z * .075 * s + 30), o = (j * w + i) * 4;
    let c1 = mix(C.paper, C.paperL, step(.35, .62, n)); c1 = mix(c1, C.paperD, step(.52, .56, fbm(x * .006 * s + 11, z * .015 * s + 2)) * .13 + step(.62, .64, n2) * .06);
    const t = L + (n2 - .5) * 46; if (L < 26) c1 = mix(c1, [150, 118, 84], .3 * step(-24, -20, t) + .2 * step(-9, -6, t) + .1 * step(-52, -46, L + (n - .5) * 90));      // 山外的水漬，一層一層
    if (L > -5) { const dg = -S.dG.at(x, z), ms = dg > 0 ? step(.49, .57, S.mist(x, z, L, dg)) : 0, e = clamp((S.H.at(x, z) - (S.a.y0 || 0)) / (plain ? 100 : 180), 0, 1), m0 = mix(mix(C.earth, C.umber, .5), mix(C.slate, C.jade, .2 + n2 * .3), .2 + e * .3), dk = S.a.mz ? I.demon.dark(S.a, x, z) : 0, m = dk ? mix(m0, [78, 66, 70], dk * .85) : m0; c1 = mix(c1, m, step(-5, 14, L + (n2 - .5) * 14) * .86 * (1 - ms * .92)); }
    d[o] = c1[0]; d[o + 1] = c1[1]; d[o + 2] = c1[2]; d[o + 3] = 255; } if (j & 1) yield; }
  q.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w * cell, h * cell); c.width = c.height = 0; yield;
}
function silkOver(g, w, h, k, a) { const p = g.createPattern(B.silk(), 'repeat'); g.save(); g.globalAlpha = a; g.scale(k, k); g.fillStyle = p; g.fillRect(0, 0, w / k, h / k); g.restore(); }

function* paint(g, S, V) {
  const k = V.k, a = S.a, mini = !!V.mini, X = x => (V.x1 - x) * k, ky = V.ky || k, Y = z => (V.z1 - z) * ky, lw = mini ? Math.max(.8, k * .6) : clamp(k * .62, .75, 3.2); V.x0 = V.x1 - V.w / k; V.z0 = V.z1 - V.h / ky; g.lineJoin = 'round'; g.lineCap = 'round';
  const see = (o, m) => { if (!mini && o.x != null && isles(S).length && outer(S, o.x, o.z)) return false; const x = X(o.x != null ? o.x : (o.a[0] + o.b[0]) / 2), y = Y(o.z), r = m * k; return x > -r && x < V.w + r && y > -r * .6 && y < V.h + r; };
  yield* B.silkSteps(); yield* washes(g, S, V);
  if (!mini) for (const o of S.far) if (see(o, 60)) { B.farHill(g, X(o.x), Y(o.z), o.w * k, o.h * k, o.s, lw, o.a); yield; }
  // 平地：泥金平塗、暗邊、墨緣
  const G = S.goldL.filter(L => near(L, V) && (mini || !outer(S, (L.bb[0] + L.bb[1]) / 2, (L.bb[2] + L.bb[3]) / 2))), W = S.wetL.filter(L => near(L, V)), all = (Ls, cl) => { g.beginPath(); for (const L of Ls) curve(g, L, X, Y, cl !== false); };
  if (G.length) {
    all(G); g.lineWidth = 5.2 * k * Math.sqrt(a.g); g.strokeStyle = rgb(C.rim, .5); g.stroke(); yield; g.lineWidth = Math.max(2.2, 2.6 * k); g.strokeStyle = rgb(C.rim, .9); g.stroke(); yield; g.fillStyle = rgb(C.gold); g.fill('evenodd'); yield;
    g.save(); all(G); g.clip('evenodd'); g.lineWidth = 6.5 * k; g.strokeStyle = rgb(C.goldD, .4); g.stroke(); yield; g.lineWidth = 3 * k; g.strokeStyle = rgb([140, 90, 44], .4); g.stroke(); yield;
    { const R = rng(5), m = a.g * 15; for (let z = Math.ceil(V.z1 / m) * m; z > V.z0 - m; z -= m) { for (let x = Math.ceil(V.x1 / m) * m; x > V.x0 - m; x -= m) { const q = h2(x | 0, z | 0), q2 = h2(z | 0, x | 0); if (S.dG.at(x, z) < 1) continue; g.fillStyle = rgb(q < .5 ? C.goldL : C.goldD, .1 + q2 * .14); g.beginPath(); g.ellipse(X(x + (q - .5) * m), Y(z + (q2 - .5) * m), (8 + q * 16) * k * a.g, (2.5 + q2 * 4) * k * a.g, 0, 0, TAU); g.fill(); } yield; } }
    yield* ground(g, S, V, X, Y, lw, mini); g.restore();
    all(G); g.lineWidth = lw * 1.7; g.strokeStyle = rgb(C.ink, .85); g.stroke(); yield;
  }
  if (W.length) yield* water(g, S, V, W, X, Y, lw, mini);
  for (const o of S.obj) { if (!see(o, o.m || 50)) continue; if (mini && (o.k === 'tuft' || o.k === 'peak' && o.h < 5)) continue; if (draw(g, o, X, Y, k, lw, a, mini)) yield; }
  if (!mini) for (const c of S.cloud) if (see(c, 40)) { B.cloud(g, X(c.x), Y(c.z), c.w * k, c.h * k, c.s, lw, .93); yield; }
  if (mini) { g.fillStyle = rgb(C.paper, .15); g.fillRect(0, 0, V.w, V.h); }      // 小地圖罩一層薄紙，記號才跳得出來
  silkOver(g, V.w, V.h, Math.max(1, k * .45), .8); yield;
}
// 金地上的東西：路影、石階、廣場的磚線、田畝
function* ground(g, S, V, X, Y, lw, mini) {
  const k = V.k, a = S.a;
  if (!mini) for (const [x0, z0, w, h, q] of S.plots) { if (x0 < V.x0 - 40 || x0 > V.x1 + 40 || z0 < V.z0 - 40 || z0 > V.z1 + 40) continue; g.lineWidth = lw * .55; const sk = h * .5, P = (u, v) => [X(x0 + u * w + v * sk), Y(z0 + v * h)], c = q < .35 ? [150, 156, 92] : q < .7 ? [200, 172, 96] : [120, 148, 104]; g.beginPath(); path(g, [...P(-1, -1), ...P(1, -1), ...P(1, 1), ...P(-1, 1)], true); g.fillStyle = rgb(c, .55); g.fill(); g.strokeStyle = rgb(C.inkB, .6); g.stroke(); g.beginPath(); const n = Math.max(3, Math.min(8, Math.round(h * V.k / 2.4))); for (let i = 1; i < n; i++) { const v = i / n * 2 - 1; path(g, [...P(-.96, v), ...P(.96, v)]); } g.strokeStyle = rgb(mix(c, C.ink, .55), .5); g.stroke(); yield; }
  if (a.mz && !mini) { const c = a.mz.c, x = X(c[0]), y = Y(c[1]), q = g.createRadialGradient(x, y, 30 * k, x, y, 118 * k); q.addColorStop(0, 'rgba(58,40,44,.46)'); q.addColorStop(.6, 'rgba(58,40,44,.36)'); q.addColorStop(1, 'rgba(70,52,52,0)'); g.fillStyle = q; g.fillRect(x - 118 * k, y - 118 * k, 236 * k, 236 * k); }      // 黑礫地：金色壓暗一點，仍是平地
  for (const r of a.roads) { if (r.br || r.hide) continue; const L = [].concat(...r.p); if (!near(L, V)) continue; const pt = () => { g.beginPath(); curve(g, L, X, Y); };
    if (r.st && !mini) { let acc = 0; const P = r.p, hw = r.w * .5, gap = Math.max(2.2, 2.4 / k); pt(); g.lineWidth = (r.w + 1) * k; g.strokeStyle = rgb([234, 206, 146], .85); g.lineCap = 'butt'; g.stroke(); g.lineCap = 'round'; g.beginPath(); for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l = hyp(dx, dz) || 1; for (; acc < l; acc += gap) { const x = P[i - 1][0] + dx * acc / l, z = P[i - 1][1] + dz * acc / l; g.moveTo(X(x - dz / l * hw), Y(z + dx / l * hw)); g.lineTo(X(x + dz / l * hw), Y(z - dx / l * hw)); } acc -= l; } g.lineWidth = lw * .75; g.strokeStyle = rgb(C.ink, .62); g.stroke(); }
    else if (a.id !== 'sect') { pt(); g.lineWidth = (r.w + 2.4) * k + lw * 1.6; g.strokeStyle = rgb(C.inkB, .5); g.stroke(); g.lineWidth = (r.w + 2.4) * k; g.strokeStyle = rgb([236, 204, 136]); g.stroke(); }
    else { pt(); g.lineWidth = r.w * k * .8; g.strokeStyle = rgb([236, 204, 136], .6); g.stroke(); } yield; }
  if (!mini) for (const c of a.courts) { if (!c.r || c.soft || c.r < 9 || !(c.x > V.x0 - 60 && c.x < V.x1 + 60 && c.z > V.z0 - 60 && c.z < V.z1 + 60)) continue; const x = X(c.x), y = Y(c.z), r = c.r * k * (c.id === 'terrace' ? .68 : .74); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = rgb([232, 206, 150], .7); g.fill(); g.lineWidth = lw * .8; g.strokeStyle = rgb(C.inkB, .7); g.stroke(); g.beginPath(); g.arc(x, y, r * .9, 0, TAU); if (c.r > 20) { g.moveTo(x + r * .45, y); g.arc(x, y, r * .45, 0, TAU); for (let i = 0; i < 16; i++) { const q = i / 16 * TAU; g.moveTo(x + Math.cos(q) * r * .45, y + Math.sin(q) * r * .45); g.lineTo(x + Math.cos(q) * r * .9, y + Math.sin(q) * r * .9); } } g.lineWidth = lw * .5; g.strokeStyle = rgb(C.inkB, .55); g.stroke(); yield; }
}
// 水：石綠底，順著岸一圈一圈的水紋（離岸距離的等值線加亂數），斷斷續續
function* water(g, S, V, W, X, Y, lw, mini) {
  const k = V.k; g.beginPath(); for (const L of W) curve(g, L, X, Y, true); g.lineWidth = 2.6 * k; g.strokeStyle = rgb(C.rim, .55); g.stroke(); g.fillStyle = rgb(C.water); g.fill('evenodd'); yield;
  g.save(); g.clip('evenodd'); g.lineWidth = 3.4 * k; g.strokeStyle = rgb(C.waterD, .38); g.stroke();
  if (!mini) for (let q = 0; q < S.flow.length; q++) for (const L of S.flow[q]) { if (!near(L, V)) continue; g.beginPath(); const n = L.length >> 1; let on = false, ax = 0, ay = 0; for (let i = 0; i <= n; i++) { const p = i % n * 2, v = noise(L[p] * .055 + q * 7, L[p + 1] * .055) > (q ? .36 : .28), bx = X(L[p]), by = Y(L[p + 1]); if (v && on) g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); else if (v) g.moveTo(bx, by); ax = bx; ay = by; on = v; } g.lineWidth = lw * (q ? .8 : .95); g.strokeStyle = q & 1 ? rgb(C.waterL, .9) : rgb(C.waterD, .82); g.stroke(); yield; }
  if (!mini) { const m = 9 * S.a.g; g.beginPath(); for (let z = Math.ceil(V.z1 / m) * m; z > V.z0 - m; z -= m) for (let x = Math.ceil(V.x1 / m) * m; x > V.x0 - m; x -= m) { const q = h2(x | 0, z | 0), q2 = h2(z | 0, x | 0), wx = x + (q - .5) * m, wz = z + (q2 - .5) * m, d = S.dW.at(wx, wz); if (d < 4.5 || q > .62) continue; const r = (1 + q2 * 1.1) * k * S.a.g, px = X(wx), py = Y(wz); for (const u of [-1, 0, 1]) { g.moveTo(px + u * r * 1.7 - r, py + Math.abs(u) * r * .25); g.quadraticCurveTo(px + u * r * 1.7, py - r * .9 + Math.abs(u) * r * .25, px + u * r * 1.7 + r, py + Math.abs(u) * r * .25); } } g.lineWidth = lw * .7; g.strokeStyle = rgb([214, 226, 196], .75); g.stroke(); yield; }      // 水心的小浪
  g.restore(); g.beginPath(); for (const L of W) curve(g, L, X, Y, true); g.lineWidth = lw * 1.5; g.strokeStyle = rgb(C.ink, .85); g.stroke(); yield;
}
let cost = 0;      // 小東西攢幾件才讓一步
function draw(g, o, X, Y, k, lw, a, mini) {
  const x = X(o.x || 0), y = Y(o.z);
  switch (o.k) {
    case 'peak': B.peak(g, x, y, o.w * k, o.h * k, o.s, { lw: mini ? lw * .8 : lw * clamp(.55 + o.h * k / 52, .62, 1.15), sh: o.sh, tone: o.tone, az: o.az, fade: o.fade, pale: o.pale, dark: o.dark, a: mini ? .55 : .9, one: mini || o.h * k < 6 }); cost += 3; break;
    case 'flats': if (!mini) B.flats(g, x, y, o.w * k, o.s, lw, 1); cost++; break;
    case 'far': B.farHill(g, x, y, o.w * k, o.h * k, o.s, lw, o.a || .9); cost += 3; break;
    case 'tree': B.tree(g, x, y, o.s * k, o.t, o.s0, lw * .85); cost++; break;
    case 'tuft': B.tuft(g, x, y, o.s * k, o.s0, lw); cost++; break;
    case 'house': B.house(g, x, Y(o.bz), o.w * k * o.q, o.d * k * o.q, o.yaw || 0, o.h * k * (o.q > 1.3 ? 1.2 : 1), { lw: lw * .85, plain: mini && !o.big && !o.base, tiers: o.tiers, hip: o.hip, roof: o.roof === 'grey' ? mix(ROOF.grey, o.v < .5 ? [96, 122, 116] : [138, 128, 106], Math.abs(o.v - .5) * 1.6) : ROOF[o.roof], thatch: o.roof === 'thatch', wall: WALL[o.wall], base: o.base ? o.base * k : 0 }); cost += o.tiers > 1 ? 8 : 4; break;
    case 'gate': B.gate(g, x, Y(o.bz), o.s * k * o.q, lw); cost += 4; break;
    case 'pagoda': B.pagoda(g, x, Y(o.bz), o.s * k * o.q, o.n, lw * .9); cost += 6; break;
    case 'pavilion': B.pavilion(g, x, Y(o.bz), o.s * k * o.q, lw * .9); cost += 3; break;
    case 'tower': B.tower(g, x, Y(o.bz), o.s * k * o.q, lw * .9); cost += 5; break;
    case 'altar': B.altar(g, x, Y(o.bz), o.s * k * o.q, lw * .9); if (o.sword) B.sword(g, x, Y(o.bz) - o.s * k * .32, o.s * k * .95, 0, lw); cost += 3; break;
    case 'sword': B.sword(g, x, Y(o.bz), o.s * k * o.q, (h2(o.x | 0, 3) - .5) * .4, lw); cost++; break;
    case 'cave': B.cave(g, x, Y(o.bz), o.s * k * o.q * .8, lw); cost += 2; break;
    case 'derrick': { const s = o.s * k * o.q, yy = Y(o.bz); g.beginPath(); path(g, [x - s * .35, yy, x, yy - s, x + s * .35, yy]); path(g, [x - s * .18, yy - s * .45, x + s * .18, yy - s * .45]); path(g, [x, yy - s, x, yy - s * .2]); g.lineWidth = lw * 1.7; g.strokeStyle = rgb(C.inkB, .95); g.stroke(); cost++; break; }
    case 'furnace': { const s = o.s * k * o.q, yy = Y(o.bz); g.beginPath(); g.ellipse(x, yy - s * .42, s * .4, s * .36, 0, 0, TAU); g.fillStyle = rgb([176, 104, 52]); g.fill(); g.lineWidth = lw; g.strokeStyle = rgb(C.ink, .92); g.stroke(); g.beginPath(); path(g, [x - s * .3, yy - s * .2, x - s * .36, yy]); path(g, [x + s * .3, yy - s * .2, x + s * .36, yy]); path(g, [x - s * .42, yy - s * .5, x + s * .42, yy - s * .5]); g.lineWidth = lw * 1.6; g.stroke(); poly(g, [x - s * .16, yy - s * .76, x + s * .16, yy - s * .76, x, yy - s * 1.05], rgb([206, 96, 44]), rgb(C.ink, .9), lw); cost++; break; }
    case 'boat': { const s = o.s * k * o.q, yy = Y(o.bz); g.beginPath(); g.moveTo(x - s * .6, yy - s * .16); g.quadraticCurveTo(x, yy + s * .2, x + s * .6, yy - s * .16); g.lineTo(x + s * .4, yy + s * .06); g.lineTo(x - s * .4, yy + s * .06); g.closePath(); g.fillStyle = rgb(C.wood); g.fill(); g.lineWidth = lw; g.strokeStyle = rgb(C.ink, .92); g.stroke(); poly(g, [x - s * .02, yy - s * .02, x - s * .02, yy - s, x + s * .42, yy - s * .2], rgb(C.cloud), rgb(C.ink, .9), lw); cost++; break; }
    case 'bridge': { const w = Math.max(3.4, o.w * k), ar = o.arch * k * (o.big ? 1.6 : 1.3); B.bridge(g, X(o.a[0]), Y(o.a[1]), X(o.b[0]), Y(o.b[1]), w, lw, ar); cost += 3; break; }
    case 'wall': { const ax = X(o.a[0]), ay = Y(o.a[1]), bx = X(o.b[0]), by = Y(o.b[1]), h = o.h * k, dx = bx - ax, dy = by - ay, L = hyp(dx, dy), nx = -dy / L * o.w * k * .5, ny = dx / L * o.w * k * .5, f = rgb([150, 136, 112]), t = rgb([196, 178, 142]), I2 = rgb(C.ink, .92); const s = ny > 0 ? 1 : -1;
      poly(g, [ax - nx, ay - ny, bx - nx, by - ny, bx + nx, by + ny, ax + nx, ay + ny].map((v, i) => i & 1 ? v - h : v), t, I2, lw); if (Math.abs(ny) > .3) { const p = [ax + nx * s, ay + ny * s, bx + nx * s, by + ny * s]; poly(g, [p[0], p[1], p[2], p[3], p[2], p[3] - h, p[0], p[1] - h], f, I2, lw); g.beginPath(); for (let i = 1; i * 6 * k < L; i++) { const u = i * 6 * k / L; path(g, [lerp(p[0], p[2], u), lerp(p[1], p[3], u) - h * (i & 1 ? .33 : .66), lerp(p[0], p[2], u + 3 * k / L), lerp(p[1], p[3], u + 3 * k / L) - h * (i & 1 ? .33 : .66)]); } g.lineWidth = lw * .5; g.strokeStyle = rgb(C.ink, .5); g.stroke(); } else { const yy = Math.max(ay, by); poly(g, [ax - nx * 1, yy, ax + nx * 1, yy, ax + nx * 1, yy - h, ax - nx * 1, yy - h], f, I2, lw); }
      g.beginPath(); const m = 5 * k; for (const q of [-1, 1]) for (let i = 0; i < L / m; i++) { const u = (i + .25) * m / L, v = (i + .75) * m / L; if (v > 1) break; path(g, [ax + dx * u + nx * q, ay + dy * u + ny * q - h - lw, ax + dx * v + nx * q, ay + dy * v + ny * q - h - lw]); } g.lineWidth = Math.max(1.4, k * 1.8); g.lineCap = 'butt'; g.strokeStyle = I2; g.stroke(); g.lineCap = 'round'; cost += 4; break; }
    case 'fall': {      // 飛瀑：一匹白練，幾道長線，落處翻白浪
      const w = o.w * k, h = o.h * k, y1 = Y(o.z2), y0 = Math.min(Y(o.z0), y1) - h, x1 = X(o.x2), x0 = lerp(x1, X(o.x), .6), R = rng(o.s + 3), my = lerp(y0, y1, .42), Q = (u, t) => { const c = t < .42 ? lerp(x0, lerp(x0, x1, .3), t / .42) : lerp(lerp(x0, x1, .3), x1, Math.pow((t - .42) / .58, 1.3)); return [c + u * w * (.55 + .5 * t), lerp(y0, y1, t)]; }; if (mini && h < 6) break;
      const E = []; for (let i = 0; i <= 8; i++) E.push(...Q(-.5 - .07 * Math.sin(i * 2.1), i / 8)); for (let i = 8; i >= 0; i--) E.push(...Q(.5 + .07 * Math.sin(i * 1.7 + 1), i / 8)); poly(g, E, rgb([206, 222, 196]), rgb(C.waterD, .95), lw * .9);
      g.beginPath(); const n = Math.max(2, Math.min(8, Math.round(w / 2.6))); for (let i = 1; i < n; i++) { const u = i / n - .5 + (R() - .5) * .05, a = R() * .3, e = .72 + R() * .28; for (let j = 0; j <= 6; j++) { const p = Q(u, lerp(a, e, j / 6)); if (j) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } } g.lineWidth = lw * .65; g.strokeStyle = rgb(C.waterD, .7); g.stroke();
      if (!mini && w > 5) { g.lineWidth = lw * .8; for (let i = 0; i < 5; i++) { const u = (i - 2) / 4, r = w * (.17 + R() * .1), p = Q(u * 1.5, 1); g.beginPath(); g.arc(p[0], p[1] + r * .5 - Math.abs(u) * r * .5, r, Math.PI * .95, TAU + .2); g.fillStyle = rgb([228, 232, 212]); g.fill(); g.strokeStyle = rgb(C.waterD, .9); g.stroke(); g.beginPath(); g.arc(p[0] + r * .2, p[1] + r * .5 - Math.abs(u) * r * .5, r * .45, Math.PI, TAU); g.stroke(); } }
      cost += 3; break; }
    default: if (I.demon) cost += I.demon.draw(g, o, X, Y, k, lw, a, mini);      // 'mz…'
  }
  if (cost >= 8) { cost = 0; return true; } return false;
}
I.paint = paint; I.silkOver = silkOver;
