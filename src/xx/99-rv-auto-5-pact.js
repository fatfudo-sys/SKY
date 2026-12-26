// 99-rv-auto-5-pact.js — 靈契傳承的那一刻：規則與面板在 99-rt-beast-*.js；結好契以後，兩隻在院子裡面對面，師傅額上的光一點一點渡給同伴。
//   不擋操作，也不等人：關了靈獸冊就看得到。畫質低時院裡同時只有三隻，沒在外面的就不演。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, B = H && H.beast; if (!B || !B.teach || !B.acts || !H.puppet || !H.puppet.mote) return;
const rnd = Math.random, TAU = Math.PI * 2, C = { 木: [.62, 1, .52], 水: [.45, .82, 1], 土: [1, .84, .48], 火: [1, .60, .32], 金: [1, .93, .70], 水雷: [.52, .74, 1], 雷金: [.82, .66, 1] }; let S_ = null, next = null;
{ const f = B.teach; B.teach = function (from, to) { const r = f.apply(this, arguments); if (r && r.ok) next = [from, to, r.t && r.t[2] || '']; return r; }; }
const plot = (x, z) => XX.farm && XX.farm.plots.some(p => p.home && Math.abs(p.x - x) < 1.25 && Math.abs(p.z - z) < 1.25);
const ok = (x, z) => !plot(x, z) && IN.reachable(x, z) && IN.reachable(x + .3, z) && IN.reachable(x - .3, z) && IN.reachable(x, z + .3) && IN.reachable(x, z - .3);
function spot() { const m = IN.toRoom(S.player.x, S.player.z); for (let r = 1.6; r < 7; r += .4) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .8, x = m[0] + Math.cos(a) * r, z = m[1] + Math.sin(a) * r; if (ok(x, z) && ok(x + .55, z + .55) && ok(x - .55, z - .55) && ok(x - .5, z + .5)) return [x, z]; } return null; }
function start(q) {
  const A = B.actOf(q[0]), D = B.actOf(q[1]), p = A && D && spot(); if (!p) return; const d = .38 + (A.o.r + D.o.r) * .6, k = Math.SQRT1_2; [[A, 1], [D, -1]].forEach(([a, s]) => { a.bed = null; a.resv = -1; a.pre = a.path = a.want = a.goal = a.after = null; a.x = p[0] + s * d * k; a.z = p[1] + s * d * k; a.y = IN.heightAt(a.x, a.z); a.yaw = Math.atan2(-s, -s) + s * .45;      // 橫著排，兩張臉都看得到
    a.face = null; a.st = 'rest'; a.t = 7; a.o.set('sit'); const w = IN.toWorld(a.x, a.z); a.o.x = w[0]; a.o.y = IN.O[1] + a.y; a.o.z = w[1]; a.o.yaw = a.yaw; B.shine(a.o, [1, .96, .82], 12); }); S_ = { A, D, t: 0, e: 0, n: q[2] }; try { H.place.snd('open'); } catch (e) { /* audio */ }
}
IN._on.push({ tick(dt) {
  if (next && XX.state === 'play' && !H.place.on) { const q = next; next = null; if (H.isHome()) start(q); } const s = S_; if (!s) return; if (s.A.dead || s.D.dead || !H.isHome()) { S_ = null; return; } s.t += dt;
  const a = s.A.o.head(), b = s.D.o.head(), c = C[B.KIND[s.A.b.k].el] || [1, .9, .6]; if (s.t > .6 && s.t < 4.2) { s.e += dt * (qName === 'low' ? 14 : 34); while (s.e > 1) { s.e--; const T = 1.0, u = (rnd() - .5) * .10; H.puppet.mote(a.x + u, a.y + .06, a.z + u, (b.x - a.x) / T + (rnd() - .5) * .10, .55 + (b.y - a.y) / T + (rnd() - .5) * .12, (b.z - a.z) / T + (rnd() - .5) * .10, rnd() < .25 ? [1, 1, .94] : c, .016 + rnd() * .016, .95, T, 5, 1.1); } }
  if (s.t > 4.4 && !s.done) { s.done = 1; B.shine(s.D.o, c, 40, true); s.D.o.set('happy'); s.A.o.set('happy'); s.D.t = s.A.t = 3; try { XX.ui.floatText(s.D.o.x, s.D.o.y + s.D.o.h + .4, s.D.o.z, s.n, '#ffe2a0', 1.1); H.place.snd('done'); } catch (e) { /* hud */ } } if (s.t > 6) S_ = null;
}, close() { S_ = null; } });
B.pact = { get on() { return !!S_; } };
})();
