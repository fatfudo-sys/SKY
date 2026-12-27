// 99-s-field-4-join.js — 田地接進遊戲：腳下的高度、移開的樹、尋路的落點、舊存檔救援、兩張輿圖。版面見 05-fields-early.js，說明見 docs/modules/fields.md
(() => {
'use strict';
const XX = window.XX, F = XX && XX.fields; if (!F) return; const { OX, OY, OZ } = F, T = F.terr;
// ---- 腳下 ----
XX.groundFns.push(Object.assign(function fieldGround(x, z, curY) { const y = F.ground(x, z); return y == null || curY < y - 60 || curY > y + 400 && curY < 1e8 ? null : y; }, { label: 'fields:ground' }));
// 妖怪只認高度格與 XX.arch.groundAt：田裡的泥面、埂面也報給牠們，才不會陷在整低的地裡
XX.onReady(() => { const A = XX.arch; if (!A) return; const g0 = A.groundAt; A.groundAt = (x, z, h) => { const a = g0 ? g0(x, z, h) : null, y = F.ground(x, z); return y != null && Math.abs(y - h) < 6 && (a == null || y > a) ? y : a; }; }, 'fields:arch');
// ---- 樹與石：田裡的移開；田邊擋住日頭的也移 ----
XX.onReady(() => { const hit = t => { const a = F.areaAt(t.x, t.z, t.x > 57 && t.z > -322 && t.z < -290 ? 6 : 3.4); return !!a && a.world === 'up'; }; for (const L of [typeof trees !== 'undefined' ? trees : null, typeof rocks !== 'undefined' ? rocks : null]) if (L) for (let i = L.length - 1; i >= 0; i--) if (hit(L[i])) L.splice(i, 1); }, 'fields:trees');
// ---- 尋路 ----
{ const w = (u, v, y) => [OX - u, OY + y, OZ + v], N = XX.nav; if (N && N.anchors) { const p = (x, z, y) => [x, y, z];
  N.anchors.push({ map: 'up', id: 'field_town', pts: [p(38.6, -309.2, 2.06), p(56.6, -309.2, 2.06), p(72, -309.2, 1.8), p(56, -272, 2.06), p(41, -349.6, 1.46)] }, { map: 'up', id: 'field_sect', pts: [p(15.5, 76, 155.2), p(15.5, 85.7, 155.06), p(36.4, 85.7, 155.06), p(41.9, 101.8, 154.6)] },
    { map: 'qz', id: 'field_qzP', pts: [w(29, 103.4, 3.05), w(29, 131, 3.05), w(29, 158, 3.05)] }, { map: 'qz', id: 'field_qzT', pts: T.stairs.reduce((L, u) => L.concat([w(u, -107.5, 3.05)], [1, 4, 7, 10].map(k => w(u, -(T.S(k, u) + 1), T.lv(k)))), []) }, { map: 'qz', id: 'field_qzN', pts: [w(230, -40.8, 3.05)] }); if (N.regraph) N.regraph(); } }
// ---- 舊存檔：站在如今是田的地方，放到田面上；卡在藥園籬邊的，請到園門外 ----
F.rescue = P => { const a = P && F.areaAt(P.x, P.z, .8); if (!a || P.fly) return false; if (a.id === 'sect' && Math.abs(F.edgeDist('sect', P.x, P.z)) < .7) { XX.teleport(15.5, 75.6, 0); return true; } const y = F.ground(P.x, P.z); if (y != null && P.y < y - .25 && P.y > y - 40) { P.y = y; P.vy = 0; return true; } return false; };
if (typeof XX.on === 'function') { let once = 0; XX.on('state', s => { if (s === 'play' && once++ < 4) F.rescue(S.player); }); }
{ let t = 0; if (XX.reg) XX.reg('tick', function fieldsTick(dt) { if ((t += dt || 0) < .5) return; t = 0; const P = S.player; if (P && !P.fly && !P.air) { const y = F.ground(P.x, P.z); if (y != null && P.y < y - .5 && P.y > y - 3) { P.y = y; P.vy = 0; } } }); }
})();
