// 99-rsite-7-join.js — 四處場地與劇情、妖怪的接合：哪裡是牆裡、岩裡、樹裡。
//   XX.rsite.wall(x, z, r) → null，或推到空地上的 [x, z]。劇情找位置（XX.saga.blockers）與妖怪走路（XX.collide，主角除外）都問它；
//   主角自己撞的是真正的三角面（XX.solid），不經過這裡；只有讀檔與「脫困」之後查一次：舊存檔站的地方若已成了牆心、岩心、樹心，就挪到旁邊的空地。
const XX = window.XX, R = XX && XX.rsite; if (!R || !R.L || !R.L.mine.cave) return;
const { L, W } = R, hyp = Math.hypot, C = L.mine.cave, OUT = [0, 0], [DX, DZ] = W(L.dan.u, L.dan.v), RND = [[DX, DZ, 7.2], [...W(135, 211), 10.6], [...W(136.5, 219), 8.6], [...W(432, 316), 8.6], [...W(432, 324), 9.4], [...W(420.5, 325), 3.6], [...W(443.5, 325), 3.6]], MZ = W(0, -238.5)[1], GZ = W(0, L.mine.gate.v - .6)[1];
const to = (x, z, X, Z, d) => { const a = x - X, b = z - Z, l = hyp(a, b); OUT[0] = X + (l > .01 ? a / l : 0) * d; OUT[1] = Z + (l > .01 ? b / l : 1) * d; return OUT; };
function cave(at, x, z, m) {                                         // 洞裡：離壁不足 m 就沿壁的反方向退回來
  const d = at(x, z).d; if (d < -m || d > 4) return null; const gx = at(x + .3, z).d - at(x - .3, z).d, gz = at(x, z + .3).d - at(x, z - .3).d, l = hyp(gx, gz) || 1, k = Math.min(d + m, 1.5); OUT[0] = x - gx / l * k; OUT[1] = z - gz / l * k; return OUT;
}
R.wall = function (x, z, r) {
  r = r || 0; if (x > 366 || x < -366) if (R.realmAt) { const D = R.realmAt(x, z); if (D) return cave(D.cv.at, x, z, r); }
  if (x < 700 || x > 1120) return null; const t = hyp(x - DX, z - DZ);
  if (t < 40) { if (t > 22.4 - r && t < 38.6 + r && !(z > DZ && Math.abs(x - DX) < 2.4 - Math.min(r, 1.6))) return to(x, z, DX, DZ, t < 31 ? 22.4 - r : 38.7 + r); }
  for (const c of RND) if (hyp(x - c[0], z - c[1]) < c[2] + r) return to(x, z, c[0], c[1], c[2] + r + .01);
  return z < MZ && x > C.x0 && x < C.x1 && z > C.z0 - 6 ? (z < GZ ? to(x, GZ + 1, x, GZ, .8) : cave(C.at, x, z, r)) : null;
};
const c0 = XX.collide; XX.collide = function (o, r) { const q = c0(o, r); if (o && o !== S.player) { const p = R.wall(o.x, o.z, Math.min(r || .3, 1.6)); if (p && (o.y == null || o.y < hAt(p[0], p[1]) + 5)) { o.x = p[0]; o.z = p[1]; } } return q; };
XX.onReady(() => { const B = XX.saga && XX.saga.blockers; if (B) B.push((x, z) => !!R.wall(x, z, z < MZ ? 1.5 : .9)); }, 'rsite:join');
// ---- 舊存檔：站的地方如今是實心的 ----
let was = '', wait = 0;
const settle = () => {
  const P = S.player, x = P.x, z = P.z, t = hyp(x - DX, z - DZ), g = hAt(x, z), hall = t > 22.4 && t < 33.9; if (hall || P.y > g + 6) return false;
  const p = t < 37.4 && t >= 33.9 ? R.wall(x, z, 0) && to(x, z, DX, DZ, t < 35.2 ? 21.6 : 39.6) : R.wall(x, z, z < MZ && x < 1000 ? 1.1 : 0); if (!p && !(z < MZ && C.inside(x, z, 0) && XX.solid.blocked(x, z, g + .05, .2))) return false;
  let X = p ? p[0] : x, Z = p ? p[1] : z; for (let i = 0; i < 6; i++) { const q = R.wall(X, Z, 1.6); if (!q) break; X = q[0]; Z = q[1]; }
  const f = XX.saga && XX.saga._int.freeAt(1200 - X, Z - 300, 5, .6) || { x: X, z: Z }; XX.teleport(f.x, f.z, P.yaw, hAt(f.x, f.z) + .1); return true;
};
XX.on('state', n => { if (n === 'play' && was !== 'play' && was !== 'paused') wait = .4; was = n; }); XX.on('rescue', () => { wait = .1; });
XX.reg('tick', dt => { if (wait > 0 && (wait -= dt) <= 0) settle(); }, 'rsite:settle'); R.settle = settle;
