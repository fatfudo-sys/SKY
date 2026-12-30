// 99-qz-fort-8-map.js — 鎮河水寨在水墨地圖上的樣子，以及劇情找站位時要避開的牆與屋。
(() => {
  'use strict';
  const XX = window.XX, L = XX && XX.qzFortL; if (!L) return; const hyp = Math.hypot, I = XX.mapInk;
  if (I && I.facts) { const f0 = I.facts; I.facts = function (id, E) { const a = f0.apply(this, arguments); if (!a || !a.build || id !== 'plain' && id !== 'region') return a;
    // 原來渡口那一間小屋、一條船換掉
    a.build = a.build.filter(o => !((o.k === 'boat' || o.k === 'house') && o.x != null && hyp(o.x - L.yard.x, o.z - L.yard.z) < 16));
    for (const w of L.walls) a.build.push({ k: 'wall', a: w.a.slice(), b: w.b.slice(), w: 4, h: 6 }); const s = L.sluice; a.build.push({ k: 'wall', a: [1692, s.z0 - 11], b: [1692, s.z1 + 11], w: 8, h: 9 });
    for (const t of L.towers) a.build.push({ k: 'tower', x: t.x, z: t.z, s: 17, big: 1 });
    const [h, g] = L.halls; a.build.push({ k: 'house', x: h.x, z: h.z, w: h.w, d: h.d, yaw: h.yaw, h: 13, tiers: 2, hip: 2, base: 1.2, roof: 'grey', wall: 'red', big: 1 }, { k: 'house', x: g.x, z: g.z, w: g.w + 3, d: g.d + 2, yaw: 0, h: 22, tiers: 3, hip: 2, base: 2.4, roof: 'jade', wall: 'red', big: 1 }, { k: 'house', x: L.gates[0].x, z: L.gates[0].z, w: 12, d: 8, yaw: 0, h: 12, tiers: 2, hip: 2, roof: 'grey', wall: 'red', big: 1 }, { k: 'altar', x: L.site.altar.x, z: L.site.altar.z, s: 9, big: 1, sword: true });
    for (const o of L.ships) if (o.k !== 'skiff' && o.k !== 'ferry') a.build.push({ k: 'boat', x: o.x, z: o.z, s: o.L * .7, big: 1 });
    if (a.roads) a.roads.push({ p: [[L.gates[0].x, 199], [L.gates[0].x, 180]], w: 5, m: 2, st: false }, { p: [[L.AX, 112], [L.AX, 80]], w: 6, m: 2, st: false }); return a; }; for (const k in f0) I.facts[k] = f0[k]; }
  // 劇情與任務找空位：牆身、門樓、大殿、台座、欄舍都不可以站人
  const box = [], add = (x, z, hw, hd, yaw) => box.push({ x, z, hw, hd, c: Math.cos(yaw || 0), s: Math.sin(yaw || 0) });
  for (const w of L.walls) { const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], n = hyp(dx, dz); let s0 = 0; for (const o of [...w.open].sort((a, b) => a.s - b.s).concat({ s: n, w: 0 })) { const s1 = o.s - o.w / 2; if (s1 > s0) add(w.a[0] + dx / n * (s0 + s1) / 2, w.a[1] + dz / n * (s0 + s1) / 2, (s1 - s0) / 2, w.w / 2 + .6, Math.atan2(-dz, dx)); s0 = o.s + o.w / 2; } }
  for (const t of L.towers) add(t.x, t.z, 5, 5); for (const h of L.halls) add(h.x, h.z, h.w / 2 + .6, h.d / 2 + .6, h.yaw); add(L.drum.x, L.drum.z, 4.2, 3.8, L.drum.yaw); add(L.site.medic.x, L.site.medic.z, 3.4, 2.8, L.site.medic.yaw); add(L.site.swords.x, L.site.swords.z, 3.6, 1.2); add(L.site.pen.x, L.site.pen.z, L.site.pen.w / 2 + .4, L.site.pen.d / 2 + .4); add(L.site.tea.x, L.site.tea.z, 3.4, 2.6, L.site.tea.yaw);
  for (const s of L.stairs) if (!s.open) { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1]; add((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, hyp(dx, dz) / 2 + 1, s.w / 2 + .5, Math.atan2(-dz, dx)); }
  L.solid = (x, z) => { const B = L.box; if (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1) return false; for (const b of box) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) < b.hw && Math.abs(dx * b.s + dz * b.c) < b.hd) return true; } return false; };
  XX.onReady(() => { if (XX.saga && XX.saga.blockers) XX.saga.blockers.push(L.solid); }, 'fort:block');
})();
