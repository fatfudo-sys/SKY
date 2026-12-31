// 98-qz-fort-ground.js — 鎮河水寨的版面與地形：汴河出山口兩岸。南寨靠山臨水，北寨劈三層台地；岸邊砌直駁岸、挖一個泊樓船的塢。
//   版面 XX.qzFortL 用世界座標（x、z；h 是離水面的高度，y = h − 175），建築（99-qz-fort*.js）、人、妖潮都讀它。
//   地形只在 XX.qmLate 裡改高度表，不動場景的亂數；高度格是 2 公尺一格，台地與駁岸的邊都落在偶數座標或由石牆蓋住。
(() => {
  'use strict';
  const XX = window.XX; if (!XX) return;
  const PI = Math.PI, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const h2 = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + 401; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
  const Y = h => h - 175;
  const G0 = 3, WS = 9.5, WN = 8, T2 = 7, T3 = 11, AX = 1646;                                            // 地面、南牆道、北牆道、兩層台地（都是離水高）、北寨中軸
  const zc = x => { const u = 1200 - x; return 300 - 164 + 5 * Math.sin(u * .03 + .5); };                 // 河心
  // ---- 岸線：正值 = 河裡。南岸 z = zc + lat，北岸 z = zc − lat --------------------------------------------------
  const latS = x => lerp(9.4, 11.6, sst(1632, 1642, x)), latN = x => 11.6 + 3.6 * sst(1634, 1640, x) * (1 - sst(1668, 1674, x));
  const eS = x => zc(x) + latS(x), eN = x => zc(x) - latN(x);
  const SLIP = { x: AX - 16, hw: 3.4, z0: 146.6, z1: 153 }, BEACH = { x0: 1597, x1: 1613 };

  const W = (id, a, b, ha, hb, o) => Object.assign({ id, a, b, ha, hb, w: 3.4, g: G0, out: 1, open: [], bast: [] }, o);   // out：走 a→b 時，1 = 右手邊是外側
  const L = XX.qzFortL = {
    water: -175, G: G0, WS, WN, T2, T3, AX, Y, zc, eS, eN, slip: SLIP, beach: BEACH,
    // 牆：a→b、兩端牆道高 ha/hb、厚 w；open = 門洞 {s 離 a 的距離, w, h}；bast = 馬面 {s, w, d}；dead = 尾端咬進山壁
    walls: [
      W('S_river', [1613.7, 150.6], [1679.8, 150.6], WS, WS, { out: -1, open: [{ s: 16.3, w: 6.4, h: 5.6, k: 'slip' }, { s: 34.3, w: 4, h: 4.6, k: 'quay' }], bast: [{ s: 57.3, w: 6, d: 2.8, bow: 1 }] }),
      W('S_west', [1609.5, 157.9], [1609.5, 174], WS, WS, { out: 1, bast: [] }),
      W('S_diag', [1609.5, 174], [1617.5, 186], WS, WS, { out: 1 }),
      W('S_south', [1617.5, 186], [1667, 186], WS, WS, { out: 1, open: [{ s: 23.5, w: 6, h: 6, k: 'main' }], dead: 1 }),
      W('N_river', [1598.2, 113.4], [1679.8, 113.4], WN, WS, { out: 1, ramp: [72.5, 80], open: [{ s: 47.8, w: 6, h: 5.2, k: 'quay' }], bast: [{ s: 25, w: 6, d: 2.8, bow: 1 }, { s: 67, w: 6, d: 2.8, bow: 1 }] }),
      W('N_west', [1594, 108.8], [1594, 80], WN, 12.5, { out: -1, ramp: [15, 24], open: [{ s: 6.6, w: 3.6, h: 3.8, k: 'postern' }], dead: 1 }),
      W('N_east', [1686, 107.8], [1686, 97], WS, WS, { out: 1, dead: 1 })
    ],
    gates: [
      { id: 'south', x: 1641, z: 186, yaw: 0, w: 6, h: 6, name: '鎮河水寨' }, { id: 'slip', x: SLIP.x, z: 150.6, yaw: PI, w: 6.4, h: 5.6 }, { id: 'squay', x: 1648, z: 150.6, yaw: PI, w: 4, h: 4.6 },
      { id: 'nquay', x: AX, z: 113.4, yaw: 0, w: 6, h: 5.2, name: '同舟' }, { id: 'npost', x: 1594, z: 102.2, yaw: -PI / 2, w: 3.6, h: 3.8 }
    ],
    // 望樓：fl = 樓下（牆道）高、top = 弩臺高；yaw = 弩的朝向；A = 第一段梯靠的那面（0：−x、π/2：+z），mz = 左右翻；doors：[哪一面, 門心離塔心]
    towers: [
      { id: 'SW', x: 1609.5, z: 153.7, yaw: PI, fl: WS, top: 17, g: G0, A: 0, mz: -1, doors: [['+x', -2.7], ['+z', 0]] }, { id: 'SE', x: 1684, z: 150.6, yaw: PI / 2, fl: WS, top: 18.5, g: G0, A: PI / 2, mz: 1, doors: [['-x', 0], ['+x', 0]] },
      { id: 'NW', x: 1594, z: 113, yaw: 0, fl: WN, top: 15.5, g: G0, A: 0, mz: 1, doors: [['+x', .4], ['-z', 0]] }, { id: 'NE', x: 1684, z: 112, yaw: PI / 2, fl: WS, top: 18.5, g: G0, A: PI / 2, mz: 1, doors: [['-x', 1.4], ['+x', 1], ['-z', 2]] }
    ].map(t => Object.assign(t, { hw: 4.2, y: Y(t.top) })),
    // 登牆石階：從 a（地面）到 b（牆道），w 寬；全部走 hAt
    stairs: [
      { id: 'S1', a: [1662.6, 182.9], b: [1652.4, 182.9], h0: G0, h1: WS, w: 2.8 }, { id: 'S2', a: [1652.6, 153.7], b: [1662.8, 153.7], h0: G0, h1: WS, w: 2.8 }, { id: 'S3', a: [1612.6, 172.4], b: [1612.6, 162.2], h0: G0, h1: WS, w: 2.8 },
      { id: 'N1', a: [1655, 110.3], b: [1663, 110.3], h0: G0, h1: WN, w: 2.8 }, { id: 'N2', a: [1611, 110.3], b: [1603, 110.3], h0: G0, h1: WN, w: 2.8 },
      { id: 'T2', a: [AX, 98.8], b: [AX, 92], h0: G0, h1: T2, w: 9, open: 1 }, { id: 'T3', a: [AX, 84.8], b: [AX, 78], h0: T2, h1: T3, w: 9, open: 1 }
    ],
    // 台地：lv 高；[x0, z0, x1, z1]；face = 擋土牆那一邊
    terraces: [{ id: 'T2', lv: T2, r: [1606, 76, 1676, 90] }, { id: 'T3', lv: T3, r: [1626, 58, 1666, 76] }],
    halls: [{ id: 'zhenhe', name: '鎮河堂', x: 1672.5, z: 161.5, yaw: -PI / 2, w: 15, d: 11, y: Y(G0 + 1.1), fh: 1.1 }, { id: 'juyi', name: '聚義閣', x: AX, z: 67, yaw: 0, w: 17, d: 12, y: Y(T3 + 1.2), fh: 1.2, floors: [Y(T3 + 1.2), Y(T3 + 6.8), Y(T3 + 12)] }],
    yard: { x: 1630, z: 168, r: 16, y: Y(G0) }, drill: { x: 1617.5, z: 100.6, r: 10, y: Y(G0) }, array: { x: 1643, z: 170, r: 6.7 },
    // 水關：x 閘面、z0/z1 兩墩之間、y 廊橋橋面；open/shut 閘底離水；pier 兩座墩
    sluice: { x: 1697.4, z0: 122.8, z1: 139.2, y: Y(WS), deck: { x0: 1689.4, x1: 1694.6 }, open: 5.6, shut: -2.6, hgt: 7.6, pier: [{ x0: 1688, x1: 1701, z0: 139.2, z1: 152, s: 1 }, { x0: 1688, x1: 1701, z0: 110, z1: 122.8, s: -1 }] },
    drum: { x: 1660.5, z: 172.6, yaw: -PI / 2, y: Y(G0) },
    // 各家的站臺（建築用）；posts 是人站的地方
    site: {
      medic: { x: 1655.5, z: 177.2, yaw: -PI / 2 }, swords: { x: 1617.5, z: 155.6, yaw: 0 }, altar: { x: 1626, z: 83.4, r: 5.2, yaw: 0 }, talis: { x: 1665.5, z: 83.4, r: 5, yaw: 0 },
      pen: { x: 1672.5, z: 101, w: 13, d: 11, yaw: 0 }, tea: { x: 1600.4, z: 94.6, yaw: PI / 2 }, gang: { x: 1660, z: 147.6 }
    },
    ships: [ // 船身中心、長、寬、船頭朝向（+x = 上游）
      { k: 'war', x: 1665, z: 0, side: 1, L: 21, W: 4.2, yaw: PI / 2 }, { k: 'skiff', x: 1645.5, z: 0, side: 1, L: 10, W: 2.4, yaw: PI / 2 },
      { k: 'tower', x: 1652, z: 0, side: -1, L: 27, W: 7, yaw: PI / 2 }, { k: 'war', x: 1624, z: 0, side: -1, L: 19, W: 4.2, yaw: PI / 2 }, { k: 'ferry', x: 1603.6, z: 0, side: -1, L: 9, W: 2.6, yaw: PI / 2 }
    ],
    // 三台兩側的拋石機、兩岸山頭的烽火臺（人走得到，不是必經之路）；沙石路障 [x, z, 朝外]
    trebs: [{ x: 1631.2, z: 66.6, yaw: 0 }, { x: 1660.8, z: 66.6, yaw: 0 }], beacons: [{ x: 1696, z: 203 }, { x: 1612, z: 44 }],
    stakes: [[1603.2, 158.6, -PI / 2], [1603.2, 162.8, -PI / 2], [1604, 173.6, -PI / 2], [1587.6, 84.6, -PI / 2], [1587.6, 89, -PI / 2], [1587.6, 93.4, -PI / 2], [1583.6, 86.8, -PI / 2], [1583.6, 91.2, -PI / 2]],
    bows: [], posts: {}, landing: [{ x: 1630, z: 151, bank: 'S' }, { x: 1651.5, z: 146.6, bank: 'S', big: 1 }, { x: 1676.5, z: 145, bank: 'S' }, { x: 1610.5, z: 121.6, bank: 'N', big: 1 }, { x: 1634.4, z: 121.4, bank: 'N' }, { x: 1674, z: 118, bank: 'N' }],
    foot: [{ x: 1603.6, z: 168, bank: 'S' }, { x: 1632, z: 192, bank: 'S' }, { x: 1654.5, z: 193, bank: 'S' }, { x: 1587.5, z: 102, bank: 'N' }, { x: 1587, z: 116, bank: 'N', via: [1589.6, 106.6] }, { x: 1589, z: 122, bank: 'N', via: [1602.6, 118.6] }]
  };
  for (const s of L.ships) { const e = s.side > 0 ? eS(s.x) : eN(s.x); s.z = e - s.side * (s.W / 2 + .25 + (s.k === 'ferry' ? -1.2 : 0)); s.y = Y(0); s.yaw = Math.atan2(1, (zc(s.x + 5) - zc(s.x - 5)) / 10); }
  // 弩：望樓四架大床弩、馬面上的床弩、水關兩側雷火連弩（k: 'big' | 'bow' | 'fire'）
  for (const t of L.towers) L.bows.push({ x: t.x + Math.sin(t.yaw) * .9, y: Y(t.top) + 1.6, z: t.z + Math.cos(t.yaw) * .9, yaw: t.yaw, k: 'big', at: t.id });
  for (const w of L.walls) for (const b of w.bast) if (b.bow) { const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], n = hyp(dx, dz), ex = dx / n, ez = dz / n, ox = -ez * w.out, oz = ex * w.out, h = w.ha; L.bows.push({ x: w.a[0] + ex * b.s + ox * 1.9, y: Y(h) + 1.3, z: w.a[1] + ez * b.s + oz * 1.9, yaw: Math.atan2(ox, oz), k: 'bow', at: w.id }); }
  for (const p of L.sluice.pier) L.bows.push({ x: 1698.2, y: Y(WS) + 1.3, z: p.s > 0 ? 148.6 : 113.4, yaw: PI / 2, k: 'fire', at: 'pier' });
  { // 站位：y 是腳下高度；yaw 面朝（0 = +z、π/2 = +x）。第一格留給有名有姓的高手
    const q = (h, ...a) => a.map(([x, z, yaw, r]) => ({ x, z, y: Y(h), yaw, r: r || '' })), g = G0, E = PI / 2, S = 0, N = PI, O = -PI / 2;
    L.posts = {
      '青州水師': [...q(g, [1662.6, 161.5, O, 'lead'], [1663.4, 156.8, O, 'vice'], [1636.4, 181.6, N, 'gate'], [1645.6, 181.6, N, 'gate'], [1648.8, 152.6, N, 'gate']), ...q(WS, [1690.6, 143, E, 'sluice'], [1696.6, 148.6, E, 'bow'], [1622, 150.2, N, 'wall'], [1640, 150.2, N, 'wall'], [1671, 151, N, 'bow'], [1660, 186.2, S, 'wall'], [1628, 186.2, S, 'wall']), ...q(17, [1609.5, 155.7, N, 'bow']), ...q(18.5, [1682, 150.6, E, 'bow'])],
      '雲夢宗': q(g, [1652.4, 176, O, 'lead'], [1653, 179.4, O, ''], [1655.8, 174.2, O, '']),
      '青嵐劍閣': q(g, [1618.6, 158, S, 'lead'], [1614.6, 157.8, S, ''], [1621.6, 156, S, '']),
      '汴河漕幫': q(g, [1656.4, 147.4, N, 'lead'], [1662.4, 148, O, ''], [1666.8, 147.2, N, ''], [1675, 146.8, O, '']),
      '青雲御劍宗': q(T2, [1629.8, 88.4, S, 'lead'], [1622.6, 88.6, S, ''], [1619.4, 84, S, ''], [1633, 84.4, S, '']),
      '御靈門': q(g, [1664.4, 103.4, O, 'lead'], [1664.2, 98.6, O, ''], [1669, 108, S, '']),
      '玄清符閣': q(T2, [1662, 88.6, S, 'lead'], [1669.4, 88.4, S, ''], [1672, 84, S, '']),
      '散修盟': q(g, [1604.8, 95.4, E, 'lead'], [1605.6, 93, E, ''], [1613, 100, E, 'train'], [1622, 101.4, O, 'train'], [1617, 105.6, N, 'train'])
    };
    L.posts['青州水師'].push(...q(WN, [1623.2, 113, S, 'bow'], [1665.2, 113, S, 'bow'], [1636, 113.4, S, 'wall']), ...q(WS, [1696.6, 113.4, E, 'bow'], [1690.6, 119, E, 'sluice']), ...q(15.5, [1594, 111, S, 'bow']), ...q(18.5, [1682, 112, E, 'bow']));
  }
  // ---- 階、駁岸的高度（hAt 用）：回傳離水高，沒有就 -1e3 ------------------------------------------------------------
  const BX = { x0: 1590, x1: 1702, z0: 56, z1: 189 };
  const LAND = L.land = 1.8, LAND2 = L.land2 = 2.6;                                                                              // 石階頂端多留一小段平臺，橫著跨上牆道
  L.box = BX;
  L.stairH = (x, z) => { for (const s of L.stairs) { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], n = hyp(dx, dz), t = ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / n, l = Math.abs((x - s.a[0]) * dz - (z - s.a[1]) * dx) / n; if (l <= s.w / 2 && t >= 0 && t <= n + (s.open ? LAND2 : LAND)) return lerp(s.h0, s.h1, Math.min(1, t / n)); } return -1e3; };
  const inSlip = x => Math.abs(x - SLIP.x) < SLIP.hw;
  L.quayH = (x, z) => { if (x > 1613 && x < 1688 && !inSlip(x)) { const e = eS(x); if (z > e && z < e + 5) return G0; } if (x > BEACH.x1 && x < 1688) { const e = eN(x); if (z < e && z > e - 5) return G0; } return -1e3; };
  L.deckH = (x, z) => x < BX.x0 || x > BX.x1 || z < BX.z0 || z > BX.z1 ? -1e3 : Math.max(L.stairH(x, z), L.quayH(x, z));

  // ---- 地形 -----------------------------------------------------------------------------------------------
  const bx = (x, z, x0, z0, x1, z1) => { const a = Math.max(x0 - x, x - x1), b = Math.max(z0 - z, z - z1); return hyp(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };
  const yardS = (x, z) => Math.min(bx(x, z, 1608, 148, 1668, 188), bx(x, z, 1608, 142, 1690, 172), bx(x, z, 1640, 142, 1702, 152));
  const yardN = (x, z) => Math.min(bx(x, z, 1592, 92, 1680, 126), bx(x, z, 1592, 96, 1690, 124), bx(x, z, 1680, 108, 1702, 124)), t2 = (x, z) => bx(x, z, 1604, 76, 1676, 91), t3 = (x, z) => bx(x, z, 1626, 58, 1666, 77);
  const near = (x, z) => Math.min(yardS(x, z), yardN(x, z), t2(x, z), t3(x, z));
  function height(x, z, h0) {
    let h = h0; const rough = d => (vn(x * .19, z * .19) - .4) * 4.5 * sst(.5, 6, d), cut = (lv, d, k) => { if (d <= 0) h = lv; else h = Math.min(h, lv + k * Math.max(0, d - .5) + rough(d)); };
    const dS = yardS(x, z), dN = yardN(x, z), d2 = t2(x, z), d3 = t3(x, z);
    if (z > 134) { if (x > 1655 || dS > 0) { if (dS < 40) cut(G0, dS, 1.75); } else h = G0; }
    else if (dN < 40 || d2 < 40 || d3 < 40) { const hN = Math.max(d3 <= 0 ? T3 : -9, d2 <= 0 ? T2 : -9, dN <= 0 ? G0 : -9); if (hN > 0) h = hN; else { h = Math.min(h, Math.min(G0 + 1.9 * Math.max(0, dN - .5) + rough(dN), Math.min(T2 + 2.1 * Math.max(0, d2 - .5) + rough(d2), T3 + 2 * Math.max(0, d3 - .5) + rough(d3)))); if (h0 < G0) h = Math.min(h, h0); } }
    // 河床與直駁岸
    if (x > 1612 && x < 1703 && z > 134) { const e = z - eS(x); if (inSlip(x) || Math.abs(x - SLIP.x) < SLIP.hw + 1) { if (z < SLIP.z1 + 1) h = Math.min(G0, G0 * (z - 147.2) / (152.6 - 147.2)); h = Math.max(h, -2.4); } else if (e < 2.4) h = Math.min(h, -2.5); }
    else if (x <= 1612 && z > 134) { const e = z - (zc(x) + 9.6); if (e < 2) h = Math.min(h, -2.2); }
    if (x > BEACH.x1 && x < 1703 && z <= 134) { const e = eN(x) - z; if (e < 2.4) h = Math.min(h, -2.5); }
    else if (x <= BEACH.x1 && z <= 134 && x > 1590) { const e = zc(x) - 10.4 - z; if (e * .34 < G0) h = Math.min(h, Math.max(-2.5, e * .34)); }
    return h;
  }
  const late = { id: 'qz_fort', x0: -512, x1: -386, z0: -262, z1: -110,
    shape(G) {
      const { Hq, GN, LH, QTREES, QROCKS, OCC, occKey, hq, deck } = G, old = new Map(), inR = t => t.x > late.x0 && t.x < late.x1 && t.z > late.z0 && t.z < late.z1;
      for (const A of [QTREES, QROCKS]) for (const t of A) if (inR(t)) old.set(t, hq(t.x, t.z));
      for (let j = Math.ceil((late.z0 + LH) / 2); j <= (late.z1 + LH) / 2; j++) for (let i = 0; i <= (late.x1 + LH) / 2; i++) { const u = -LH + i * 2, v = -LH + j * 2, k = j * GN + i, x = 1200 - u, z = 300 + v; if (deck && deck.has(k)) continue; Hq[k] = height(x, z, Hq[k]); }
      for (const A of [QTREES, QROCKS]) for (let i = A.length - 1; i >= 0; i--) { const t = A[i], h = old.get(t); if (h === undefined) continue; const x = 1200 - t.x, z = 300 + t.z, h1 = hq(t.x, t.z); if (near(x, z) < (A === QTREES ? 6 : 2.5) || Math.abs(h1 - h) > 3 || x > 1684 && z > 100 && z < 162) A.splice(i, 1); else t.y += h1 - h; }
      // 南寨背後的山坡：一片松林（自己的雜湊，不動場景的亂數）
      { let n = 0; const put = []; for (let i = 0; i < 420 && n < 72; i++) { const x = 1663 + h2(i, 11) * 45, z = 190 + h2(i, 23) * 100; if (near(x, z) < 7 || L.beacons.some(b => hyp(b.x - x, b.z - z) < 9 || x < b.x && x > b.x - 30 && Math.abs(z - b.z) < 7) || vn(x * .07 + 3, z * .07) < .38 || put.some(p => hyp(p[0] - x, p[1] - z) < 3.6)) continue; const u = 1200 - x, v = z - 300, y = hq(u, v); if (y < 5 || QTREES.some(t => hyp(t.x - u, t.z - v) < 5)) continue; put.push([x, z]); QTREES.push({ x: u, z: v, y: y - .3, s: 1.05 + h2(i, 37) * .75, seed: h2(i, 41), rot: h2(i, 43) * 6.283, type: 2 }); n++; } }
      if (G.drop) G.drop((u, v) => u < late.x1 && near(1200 - u, 300 + v) < 1.5);
      for (let x = 1588; x < 1704; x++) for (let z = 56; z < 190; z++) if (near(x, z) < .5) OCC.add(occKey(1200 - x, 300 + z - 600));
    },
    // 寨內踩實的砂土，兩側劈開的山壁露岩
    col(u, v, h, ny, c) { const x = 1200 - u, z = 300 + v, d = near(x, z), n = .84 + .3 * vn(u * .5, v * .5), f = .82 * (1 - sst(-1, 1.5, d)), r = .85 * sst(.5, 3, d) * (1 - sst(20, 34, d)) * (1 - sst(.72, .93, ny)); if (f > 0) c = [lerp(c[0], .47 * n, f), lerp(c[1], .435 * n, f), lerp(c[2], .365 * n, f)]; return r <= 0 ? c : [lerp(c[0], .43 * n, r), lerp(c[1], .425 * n, r), lerp(c[2], .40 * n, r)]; },
    grid(u, v, sl, g, w, r, gr, b) { const x = 1200 - u, z = 300 + v, d = near(x, z), f = 1 - sst(-1, 1.5, d), m = 1 - sst(2, 9, d); GO.g = g * (1 - Math.max(f, m)); GO.w = lerp(w, .75, f); GO.r = lerp(r, .45, f); GO.gr = lerp(gr, .415, f); GO.b = lerp(b, .345, f); return GO; } };
  const GO = { g: 0, w: 0, r: 0, gr: 0, b: 0 };
  L.near = near; (XX.qmLate = XX.qmLate || []).push(late);
})();
