// 99-rv-live.js — 院子裡的人、靈獸、傀儡互相讓路。三邊各走各的（99-rt-beast-3-home、99-rv-auto-3-home、99-rv-guest-2-people），這裡在每幀最後看誰太靠近：
//   走著的那個往自己的右手邊讓半步，讓過了照原來的路走；坐著、做事、停著的不動，由走的人繞過去。讓的那一步一定走得到、也看得見下一個路口，所以不會被擠進牆裡、擠下臺地。
//   讓了兩秒半還過不去（窄橋、門口）就側身穿過，不會僵在那裡。選落腳處時用 taken() 先避開別人站的地方。
//   XX.home.live：units()、taken(x, z, 自己)、stats { hit 讓過幾次, ghost 側身穿過幾次 }
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home; if (!H || !IN.clear) return;
const hyp = Math.hypot, U = [], LV = H.live = { stats: { hit: 0, ghost: 0 } }; let n = 0;
const unit = (a, x, z, r, way, i) => { const u = U[n] || (U[n] = {}); n++; u.a = a; u.x = x; u.z = z; u.r = r; u.way = way; u.i = i; u.goal = null; return u; };
const units = LV.units = function () {      // way：正在走的路（沒有就是停著的）
  n = 0; const B = H.beast, PU = H.puppet, V = H.guest, o = V && V.obj ? V.obj() : null;
  if (B && B.acts) for (const a of B.acts) if (a.bed == null && a.st !== 'in' && !a.o.hide) unit(a, a.x, a.z, a.o.r || .25, a.st === 'go' && !a.pre && a.path, a.i).goal = a.goal;
  if (PU && PU.acts) for (const a of PU.acts) if (!a.seat && !a.o.hide) unit(a, a.x, a.z, .27, a.st === 'go' && a.path, a.i).goal = a.goal;
  if (V && V.list) for (const g of V.list) if (g.st !== 'sit') unit(g, g.x, g.z, .24, g.path && !(o && hyp(g.x - o.x, g.z - o.z) < 2.6) && g.path, g.i);      // 亭子裡的幾步照座位走，不擠
  const mt = H.mate && H.mate.act; if (mt && !mt.hid && !mt.seat) unit(mt, mt.x, mt.z, .24, mt.free ? null : mt.path, mt.i);      // 同住的人（99-rw-mate-2-body）
  for (const q of IN.people) if (q.fig && !/^(guest|mate)_/.test(q.q.id || '')) unit(q, q.x, q.z, .26, null, 0);
  U.length = n; return U;
};
LV.taken = (x, z, me, r) => { for (const u of units()) if (u.a !== me && hyp((u.goal ? u.goal[0] : u.x) - x, (u.goal ? u.goal[1] : u.z) - z) < u.r + (r || .3)) return true; return false; };
IN._on.push({ tick(dt) {
  if (!H.isHome() || H.place && H.place.on || H.hush) return; dt = Math.min(dt, .1); units();
  for (const m of U) {
    const a = m.a; if (!m.way) { a.lvT = 0; continue; } const w = m.way[m.i]; if (!w) continue; if (a.lvG > 0) { a.lvG -= dt; continue; }
    let px = 0, pz = 0, hit = 0; const hx = w[0] - a.x, hz = w[1] - a.z, hl = hyp(hx, hz) || 1;
    for (const u of U) {
      if (u === m) continue; const dx = a.x - u.a.x, dz = a.z - u.a.z, d = hyp(dx, dz) || .01, R = m.r + u.r + .14; if (d >= R || Math.abs(IN.heightAt(a.x, a.z) - IN.heightAt(u.a.x, u.a.z)) > .4) continue;
      if (hyp(w[0] - u.a.x, w[1] - u.a.z) < R) { if (m.way[m.i + 1] && IN.clear([a.x, a.z], m.way[m.i + 1])) a.i++; continue; }      // 下一個路口就站著人：能看到再下一個就直接過去
      const s = (R - d) / R, ahead = -(dx * hx + dz * hz) / d / hl; hit = 1; px += dx / d * s; pz += dz / d * s; if (ahead > -.2) { px += -hz / hl * (.35 + s); pz += hx / hl * (.35 + s); }
    }
    if (!hit) { if (a.lvT > 0) a.lvT = Math.max(0, a.lvT - dt * .5); continue; } if (!(a.lvT > 0)) LV.stats.hit++;
    if ((a.lvT = (a.lvT || 0) + dt) > 2.5) { a.lvT = 0; a.lvG = 1.6; LV.stats.ghost++; continue; }
    const l = hyp(px, pz) || 1, k = Math.min(1, l * 2.2) * 1.15 * dt / l; for (const s of [1, -1]) { const x = a.x + (s > 0 ? px : px - 2 * -hz / hl * .6) * k, z = a.z + (s > 0 ? pz : pz - 2 * hx / hl * .6) * k; if (IN.reachable(x, z) && IN.clear([a.x, a.z], [x, z]) && IN.clear([x, z], w)) { a.x = x; a.z = z; break; } }
  }
} });
})();
