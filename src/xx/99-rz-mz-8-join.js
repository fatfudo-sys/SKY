// 99-rz-mz-8-join.js — 魔宗城寨與遊戲其餘部分的接合：誰都踩得到畫出來的階與臺、同行的人沿著主角走過的路跟上登天階。
//   · 地面：城寨的石階、臺面只在實體網格（12-solid.js）裡，地形高度格在牆內是 h 80。在這塊範圍裡，XX.groundY 有給起始高度時也查實體網格，
//     同行的人、道侶、連線的人、特效都不必各自改。妖怪不走 XX.groundY，仍只看地形（牠們不上階），但不可走進牆裡（Z.foeWall）。
//   · 跟隨：XX.mz.trail(f, back) → 該走向的一點 { x, y, z, warp } 或 null（不需要特別處理）。說明見 docs/modules/demon.md「接合」。
(() => {
  'use strict';
  const XX = window.XX, Z = XX && XX.mz, SOL = XX && XX.solid; if (!Z || !SOL) return;
  const P = S.player, hyp = Math.hypot, X0 = Z.OX - Z.L.rect.u1, X1 = Z.OX - Z.L.rect.u0, Z0 = Z.OZ + Z.L.rect.v0, Z1 = Z.OZ + Z.L.rect.v1, inR = (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1;
  const g0 = XX.groundY; XX.groundY = (x, z, y) => { if (y == null || y > 1e6 || SOL.active || !SOL.on || !inR(x, z)) return g0(x, z, y); SOL.active = true; try { return g0(x, z, y); } finally { SOL.active = false; } };
  // 地名：分壇的圈只到壇心四十二公尺，走上登天階就變回「青州」。上殿臺一帶也算分壇（不生怪）
  { const Q = XX.qingzhou, ZW = XX.world && XX.world.zones, w = Z.W(58, 4), R = 42; if (Q && Q.at) { const at0 = Q.at; Q.at = (x, z, m) => at0(x, z, m) || (hyp(x - w[0], z - w[1]) < R + (m || 0) ? Q.region('qz_blood_altar') : null); }
    const b = ZW && ZW.find(q => q.id === 'qz_blood_altar'); if (b) ZW.push({ id: 'qz_blood_altar_keep', name: b.name, kind: 'scenic', x: w[0], z: w[1], r: R, lv: b.lv, element: b.element, noSpawn: true, prio: 2, qz: true }); }
  // 妖怪只看高度格：落腳點再查一次實體網格，才不會走進石籠、石樁、舊殿的牆裡（70-enemies.js canStand、生怪與劇情挑點）
  // 上殿臺另外兩件：殿基與石階是實心的（妖怪只看地形，會走進裡面），臺口外沿的斜坡（會滑下去）
  const topOut = (x, z, h) => { const y = h - Z.OY; if (y < 100 || y > 106) return false; const T = Z.L.top, u = Z.OX - x, v = z - Z.OZ, d = Z.D(u, v), s = Z.S(u, v); if (d < T.d0 || d > T.d1 || s < T.s0 || s > T.s1) return false; return y < T.h - .8 || SOL.heroGround(x, z, h + 3) - h > .6; };
  Z.foeWall = (x, z, h, r) => inR(x, z) && SOL.on && (SOL.blocked(x, z, h + .12, r || .14) || topOut(x, z, h));
  // 舊存檔（或別的原因）站在城牆肚子裡、臺底、大殿與塔裡：這些地方很大，實體網格的「推不動才救」認不出來，直接送回壇心的傳送點
  Z.sealed = (x, z, y) => {
    if (!inR(x, z)) return false; const L = Z.L, u = Z.OX - x, v = z - Z.OZ, d = Z.D(u, v), s = Z.S(u, v), h = y - Z.OY;
    if (d > 30.8 && d < 31.7 && s > L.wall.s0 && s < L.wall.s1 && h < 81.5) return true;
    if (d > 31.6 && d < 45 && s > L.wall.s0 + (d > 41 ? 3 : h > 86 || d < 36 ? .6 : 1.6) && s < L.wall.s1 && h < (d < 36.8 ? 86.6 : d < 42 ? 94.6 : 102.6)) return true;
    if (d > 45 && d < L.top.d1 - 3 && s > L.top.s0 + 1.4 && s < L.top.s1 - 1 && h < 102.6) return true;
    { const K = L.keep, a = Math.abs(s - K.s), b = d - K.d, y = h - K.h; if (y > -1 && (y < 9 ? a < 14.4 && b > -8.2 && b < 8 : y < 14 ? a < 12 && Math.abs(b) < 7 : y < 19 ? a < 10.5 && Math.abs(b) < 6 : y < 27 && a < 6 && Math.abs(b) < 4)) return true; }      // 殿身是空殼：三層各自的牆內；迴廊（牆外 .3 起）與各層屋面不算
    for (let i = 0; i < L.wall.tiers.length; i++) { const t = L.wall.tiers[i], q = i & 1 ? -s : s, T = L.stair, e = T.s1; if (d > t.run[0] + .3 && d < t.f[1] && q < e && q > -e - T.land + .1 && h > t.h0 - 1 && h < t.h0 + (t.h1 - t.h0) * Math.min(1, (e - q) / (2 * e)) - 1.2) return true; }      // 登天階與轉角平台底下的空處
    for (const k in L.towers) { const q = L.towers[k]; if (hyp(d - q.d, s - q.s) < q.w * .33 && h < q.top - 8 && h > q.h - 6) return true; }
    { const q = L.towers.ridge; if (Math.abs(h - q.h) < .6 && hyp(d - q.d, s - q.s) < 4.3 && SOL.sweep(x, y + 1.9, z, x, y + 9, z, .2) < 1) return true; }      // 天臺塔座下的凹處：四面都出不去
    return false;
  };
  // 找路的道路圖（78-nav.js）：登天階、第二條路、灶院、獸欄坪、校場各接一條，都由壇心出發，彼此才接得起來。沒有它，由平原走上殿臺得把整片山坡的格子找完
  XX.onReady(() => { const N = XX.nav; if (!N || !N.anchors) return; const R = Z.routes || {}, cut = ['stair', 'second', 'pen', 'kitchen', 'yard']; for (const k of cut) if (R[k]) N.anchors.push({ map: 'qz', id: 'mz_' + k, pts: R[k].map(q => { const w = Z.W(q[0], q[1]); return [w[0], q[2] + Z.OY, w[1]]; }) }); N.regraph(); }, 'demon:nav');
  // 剛讀檔的頭兩秒多查一項：人在大殿的佔地裡、又不在迴廊的地面上（舊山坡的高度落在石座或夾層裡）
  let fresh = 0; XX.on('state', v => { fresh = v === 'title' ? -1 : v === 'play' && fresh < 0 ? 2.5 : fresh; }); const inKeep = () => { const u = Z.OX - P.x, v = P.z - Z.OZ, K = Z.L.keep, h = P.y - Z.OY; return h > 95 && h < 138 && Math.abs(h - K.h - 2.2) > .4 && Z.D(u, v) > K.d - 12.5 && (Z.D(u, v) > K.d - 9.4 || SOL.sweep(P.x, P.y + 1.9, P.z, P.x, P.y + 40, P.z, .2) < 1) && Z.D(u, v) < K.d + K.dp / 2 + 2 && Math.abs(Z.S(u, v) - K.s) < K.w / 2 + 1; };
  const inLip = () => { const d = Z.D(Z.OX - P.x, P.z - Z.OZ); return fresh < 1.6 && d > 29 && d < 43 && SOL.blocked(P.x, P.z, P.y + .05, .2); };      // 夾在城牆頂緣與鉤齒之間（引擎當成一直在空中，不能看 P.air）
  let t0 = 0; XX.reg('tick', function mzSealed(dt) { if (fresh > 0) fresh -= dt; if ((t0 -= dt) > 0) return; t0 = .5; if (XX.state !== 'play' || P.fly || P.onRaft || !inR(P.x, P.z) || XX.interior && XX.interior.active || !(Z.sealed(P.x, P.z, P.y) || fresh > 0 && (inKeep() || inLip()))) return; const r = XX.qingzhou && XX.qingzhou.region('qz_blood_altar'); if (!r) return; const a = r.arrive; XX.teleport(a.x, a.z, a.yaw, hAt(a.x, a.z) + .1); SOL.resetHero(); try { XX.ui.toast('此處已築起魔宗的城牆，你退回壇前。'); } catch (e) { /* hud */ } }, 'demon:sealed');
  // 被擠進、撞進牆裡的妖怪：挪到旁邊最近的空地（不挪的話四面都算站不得，會一直卡著）
  let t1 = 0; XX.reg('tick', function mzFoes(dt) { if ((t1 -= dt) > 0) return; t1 = .4; if (!inR(P.x, P.z)) return; for (const e of XX.enemies) { if (!e.alive || e.air || !inR(e.x, e.z) || !Z.foeWall(e.x, e.z, hAt(e.x, e.z))) continue; let ok = 0; for (let r = .4; r < 4 && !ok; r += .4) for (let k = 0; k < 12 && !ok; k++) { const a = k * .5236 + r, x = e.x + Math.sin(a) * r, z = e.z + Math.cos(a) * r, h = hAt(x, z); if (Math.abs(h - hAt(e.x, e.z)) < 1 && !Z.foeWall(x, z, h, .3)) { e.x = x; e.z = z; ok = 1; } } } }, 'demon:foes');
  // 主角走過的路：每 .5 公尺一點，傳送、飛行、落地後重新開始
  const T = []; let n0 = 0; const step = (x, z) => { const u = Z.OX - x, v = z - Z.OZ, d = Z.D(u, v), s = Z.S(u, v); return d > 24 && d < 45 && s > -28 && s < 32; };   // 登天階與階門一帶
  XX.reg('tick', function mzTrail() { if (!inR(P.x, P.z) || P.fly) { if (T.length) T.length = 0; return; } if (P.air) return; const l = T[T.length - 1]; if (l) { const e = hyp(P.x - l[0], P.z - l[2]); if (e < .5 && Math.abs(P.y - l[1]) < .5) return; if (e > 7 || Math.abs(P.y - l[1]) > 5) T.length = 0; } T.push([P.x, P.y, P.z, n0++]); if (T.length > 60) T.shift(); }, 'demon:trail');
  const O = { x: 0, y: 0, z: 0, warp: false };
  Z.trail = (f, back) => {
    if (!T.length || P.fly || !inR(P.x, P.z)) return null; const dy = Math.abs(P.y - f.y); if (dy < 2.4 && !step(P.x, P.z) && !step(f.x, f.z)) { f.mzN = -1; return null; }
    let L = hyp(P.x - T[T.length - 1][0], P.z - T[T.length - 1][2]), i = T.length - 1; while (i > 0 && L < back) { L += hyp(T[i][0] - T[i - 1][0], T[i][2] - T[i - 1][2]); i--; }      // i：主角身後 back 公尺的那一點
    let k = f.mzN >= 0 ? f.mzN - T[0][3] : -1; if (k < 0 || k >= T.length || hyp(T[k][0] - f.x, T[k][2] - f.z) > 5 || Math.abs(T[k][1] - f.y) > 2.4) { k = -1; let bd = 4; for (let q = 0; q < T.length; q++) { const e = hyp(T[q][0] - f.x, T[q][2] - f.z); if (Math.abs(T[q][1] - f.y) < 1.6 && e <= bd) { bd = e; k = q; } } }
    O.warp = k < 0; if (k < 0) k = i; while (k < i && hyp(T[k][0] - f.x, T[k][2] - f.z) < .7) k++; if (k > i) k = Math.min(k, T.length - 1); f.mzN = T[k][3]; O.x = T[k][0]; O.y = T[k][1]; O.z = T[k][2]; return O;
  };
})();
