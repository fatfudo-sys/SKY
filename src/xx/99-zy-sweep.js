// 99-zy-sweep.js — 打掃：土地廟前與藏經塔前各五堆落葉，走近按互動，掃三秒。掃完過一陣子又落下來。只給道韻（98-u-dao-1-core.js），說明見 docs/modules/daoyun.md
//   XX.sweep { SITES, heaps, start(i), busy }
(() => {
'use strict';
const XX = window.XX, K = XX && XX.qzKit, RV = XX && XX.rsite, IN = XX && XX.interior; if (!XX || !XX.dao || !K || !K.parts || !RV || !RV.mover || !IN || !IN.kit || !IN.kit.farm || !XX.playerFx) return;
const P = S.player, { M, parts } = K, leaf = IN.kit.farm.leaf, rng = parts.rng, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, DUR = 3.2, BACK = 480, COL = [[.50, .33, .14], [.56, .42, .16], [.42, .25, .10], [.60, .48, .22]];
const SITES = [      // 每堆 [x, z]；done 掃完一處時說的
  { id: 'temple', at: [[-10.6, -222.6], [-9.2, -220.2], [-10.9, -217.6], [-12.6, -214.9], [-7.6, -221.8]], done: '廟前乾淨了。徐伯朝你點了點頭。' },
  { id: 'library', at: [[-65.3, 86.2], [-62.8, 84.4], [-60.3, 86.4], [-64.6, 81.4], [-62.2, 88.2]], done: '塔前乾淨了。風一吹，又落下一片。' }
];
const pile = sd => b => { const r = rng(sd); for (let i = 0; i < 120; i++) { const a = r() * TAU, d = Math.pow(r(), .8) * .62, h = Math.max(0, .12 - d * .19) + r() * .03; leaf(b, [cos(a) * d, h + .012, sin(a) * d], r() * TAU, (r() - .3) * .8, .11 + r() * .07, .07, COL[r() * 4 | 0], 0); } };
// 竹掃帚：柄在右手，帚苗在身前的地上
const broom = b => { const r = rng(.23); b.mat(M.BAMBOO).aux(0); b.pole([.10, 1.36, .14], [-.02, .42, .60], .014, .015, 8, 3); b.mat(M.STRAW, [.62, .30, .20]); b.pole([-.016, .46, .585], [-.028, .34, .628], .027, .032, 9, 3); b.mat(M.STRAW, [.92, .74, .44]); for (let i = 0; i < 34; i++) { const a = r() * TAU, q = .4 + r() * .6; b.pole([-.03 + cos(a) * .018, .40, .61 + sin(a) * .018], [-.06 + cos(a) * .17 * q, .02 + r() * .03, .80 + sin(a) * .10 * q], .0044, .0022, 4); } };
const heaps = []; let B = null, tool = null;
function start(i) {
  const h = heaps[i]; if (!h || h.m.hide || B || XX.state !== 'play' || P.air || P.fly || P.swim || XX.player.dead) return false;
  if (XX.player.meditating) XX.playerFx.meditate(false); P.yaw = Math.atan2(h.x - P.x, h.z - P.z); P.vx = P.vz = 0; B = { h, t: 0, x: P.x, z: P.z, yaw: P.yaw }; h.it.off = true; tool.hide = false; pose();
  try { const A = XX.heroActs; if (A && !A.h_sweep) A.h_sweep = { clip: 'h_sweep', loop: 1, once: 1, sheathe: 1 }; XX.playClip('h_sweep', 1, { hold: DUR }); } catch (e) { /* 替身沒有這個動作 */ }
  XX.dao.mark('sweep', DUR + 6); return true;
}
function pose() { const s = sin(B.t * TAU / 1.6); tool.x = P.x; tool.y = P.y; tool.z = P.z; tool.yaw = B.yaw + s * .34; }
function stop() { if (!B) return; B.h.m.x = B.h.x; B.h.m.z = B.h.z; B.h.it.off = false; B = null; tool.hide = true; try { if (HERO.stop) HERO.stop(); } catch (e) { /* hero */ } }
function done() {
  const h = B.h; stop(); h.m.hide = true; h.it.off = true; h.back = XX.time + BACK; XX.dao.mark('sweep', 8); XX.dao.first('sweep');
  if (heaps.every(q => q.s !== h.s || q.m.hide)) { for (const q of heaps) if (q.s === h.s) q.back = XX.time + BACK; XX.ui.toast(h.s.done); }
}
let slow = 0;
XX.reg('tick', function sweepTick(dt) {
  if (B) { if (XX.state === 'menu' || XX.state === 'title' || XX.player.dead || P.atk > 0 || P.air || hyp(P.x - B.x, P.z - B.z) > .5) { stop(); return; } B.t += dt; pose(); const k = Math.min(1, B.t / DUR), h = B.h; h.m.x = h.x + sin(B.yaw) * k * .5; h.m.z = h.z + cos(B.yaw) * k * .5; if (k >= 1) done(); return; }
  if ((slow += dt) < 2) return; slow = 0; for (const h of heaps) if (h.m.hide && XX.time > h.back && hyp(P.x - h.x, P.z - h.z) > 9) { h.m.hide = false; h.it.off = false; }
}, 'sweep');
XX.onReady(() => {
  tool = RV.mover({ x: 0, y: -999, z: 0, r: 1, far: 40, solid: false, hide: true, build: broom });
  for (const s of SITES) s.at.forEach((p, j) => { const i = heaps.length, y = XX.groundY(p[0], p[1], hAt(p[0], p[1]) + 1.2), m = RV.mover({ x: p[0], y: y + .01, z: p[1], yaw: i * 1.3, r: .8, far: 55, solid: false, noSh: true, build: pile(.19 + i * .13) }); const it = { id: 'sweep_' + i, x: p[0], y, z: p[1], r: 1.9, off: false, label: '掃落葉', onInteract: () => start(i) }; XX.playerFx.addInteractable(it); heaps.push({ s, x: p[0], y, z: p[1], m, it, back: 0 }); });
}, 'sweep');
XX.sweep = { SITES, heaps, start, get busy() { return !!B; } };
})();
