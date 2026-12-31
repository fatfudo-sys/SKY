// 99-rsite-1-core.js — 四大祕境場地的共用底座：岩體／洞壁網格、祕境空間登記、入口開啟過場、會動的機關、洞內光線、區域與測試路線。
//   API XX.rsite（版面 L、洞穴 cave() 在 98-rsite-ground.js）；說明見 docs/modules/realmsites.md、版面見 docs/design/REALM_SITES.md
//     skin(o) 隱函數岩體（表面網格，三級共用、直接當碰撞）    cavern(o) 由 cave() 的定義長出洞壁洞頂洞底
//     realm(id, def) 祕境內部空間    entrance(id, def) 入口與開啟過場    mover(o) 會動的機關（石門、爐門）
//     mood(o) 洞內光線    lamp(o) 洞燈（烘進洞壁＋光池）    route(id, pts) 測試用步道    stage(name)
const XX = window.XX, R = XX && XX.rsite, K = XX && XX.qzKit; if (!R || !K || !XX.qingming) return;
const QM = XX.qingming, M = K.M, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const P = S.player, { L, W, vn, O } = R, wy = h => h + O.y;
const err = (w, e) => XX.logErr && XX.logErr('rsite:' + w, e);

// ================= 立體雜訊（兩張平面雜訊斜切相疊，夠便宜）：−.5 … .5 =================
const n3 = (x, y, z) => vn(x + y * .71, z - y * .53) * .5 + vn(z * .9 + y * .83 + 31, x * .9 - y * .37) * .5 - .5;
R.n3 = n3;

// ================= 隱函數岩體 =================
// o = { x0, x1, y0, y1, z0, z1, cell 1.07, f(x, y, z, c) > 0 為石、< 0 為空, col(x, z) → c（每根柱子算一次；回傳 null = 整柱略過）,
//       noSolid(x, y, z) → true 的地方只畫不碰（很高的頂）
//       floorMat 平地（朝上的面）另用的材質（floorAux：它的 aux）, notFloor(x, y, z) → true 的地方不換, lamps 裡 cool: true 的燈以自己的顏色染岩面,
//       open: true（col 回傳 null 的地方當作空氣：獨立的岩石；缺省當作岩石：洞穴）,
//       uv(x, y, z, nx, ny, nz) → [u, v] 公尺（不寫 = 平面投影；樹皮、木紋這類有方向的材質要自己給，v 沿紋理）,
//       tint(x, y, z, nx, ny, nz) → [r, g, b], ao(x, y, z, nx, ny, nz, c), mat 材質（預設 ROCK）, lamps: [燈], clip(x, y, z) → true 不長, grp, solid }
// 每 16 公尺一塊；同一份網格給三級畫面與碰撞，塊與塊之間不會有縫。
const T = 16;
function net(o, ti, tj) {
  const n = Math.round(T / (o.cell || 1.07)), s = T / n, X0 = ti * T, Z0 = tj * T, m = n + 2, my = Math.ceil((o.y1 - o.y0) / s) + 1, G = new Float32Array(m * m * my).fill(o.open ? -1 : 1), C = new Array(m * m); let any = false;
  for (let k = 0; k < m; k++) for (let i = 0; i < m; i++) {
    const x = X0 + (i - 1) * s, z = Z0 + (k - 1) * s; let c = o.col ? o.col(x, z) : 0; if (c === null) continue; if (c) c = Object.assign({}, c); C[k * m + i] = c; any = true;
    for (let j = 0; j < my; j++) G[(k * m + i) * my + j] = o.f(x, o.y0 + j * s, z, c);
  }
  if (!any) return null;
  const id = new Int32Array(m * m * my).fill(-1), pos = [], nor = [], ix = [], g = new Float32Array(8);
  for (let k = 0; k < m - 1; k++) for (let i = 0; i < m - 1; i++) for (let j = 0; j < my - 1; j++) {
    let mask = 0; for (let q = 0; q < 8; q++) { const v = g[q] = G[((k + (q >> 2)) * m + i + (q & 1)) * my + j + (q >> 1 & 1)]; if (v > 0) mask |= 1 << q; } if (mask === 0 || mask === 255) continue;
    let cx = 0, cy = 0, cz = 0, cn = 0; const e = (a, b) => { const A = g[a], B = g[b]; if (A > 0 === B > 0) return; const t = A / (A - B); cx += lerp(a & 1, b & 1, t); cy += lerp(a >> 1 & 1, b >> 1 & 1, t); cz += lerp(a >> 2, b >> 2, t); cn++; };
    e(0, 1); e(2, 3); e(4, 5); e(6, 7); e(0, 2); e(1, 3); e(4, 6); e(5, 7); e(0, 4); e(1, 5); e(2, 6); e(3, 7); cx /= cn; cy /= cn; cz /= cn;
    let nx = 0, ny = 0, nz = 0; for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7]]) nx -= g[b] - g[a]; for (const [a, b] of [[0, 2], [1, 3], [4, 6], [5, 7]]) ny -= g[b] - g[a]; for (const [a, b] of [[0, 4], [1, 5], [2, 6], [3, 7]]) nz -= g[b] - g[a];
    const l = hyp(nx, ny, nz) || 1; id[(k * m + i) * my + j] = pos.length / 3; pos.push(X0 + (i - 1 + cx) * s, o.y0 + (j + cy) * s, Z0 + (k - 1 + cz) * s); nor.push(nx / l, ny / l, nz / l);
  }
  const at = (i, j, k) => id[(k * m + i) * my + j];
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (o.clip) { const h = v => o.clip(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); if (h(a) || h(b) || h(c) || h(d)) return; } if (fl) ix.push(a, c, b, a, d, c); else ix.push(a, b, c, a, c, d); };
  for (let k = 1; k < m - 1; k++) for (let i = 1; i < m - 1; i++) for (let j = 1; j < my - 1; j++) {
    const v = G[(k * m + i) * my + j] > 0;
    if (v !== G[(k * m + i + 1) * my + j] > 0) quad(at(i, j, k), at(i, j - 1, k), at(i, j - 1, k - 1), at(i, j, k - 1), v);
    if (v !== G[(k * m + i) * my + j + 1] > 0) quad(at(i, j, k), at(i, j, k - 1), at(i - 1, j, k - 1), at(i - 1, j, k), v);
    if (v !== G[((k + 1) * m + i) * my + j] > 0) quad(at(i, j, k), at(i - 1, j, k), at(i - 1, j - 1, k), at(i, j - 1, k), v);
  }
  if (!ix.length) return null;
  const nv = pos.length / 3, tint = new Float32Array(nv * 3), ao = new Float32Array(nv);
  for (let q = 0; q < nv; q++) { const a = q * 3, x = pos[a], y = pos[a + 1], z = pos[a + 2], c = o.col ? C[Math.round((z - Z0) / s + 1) * m + Math.round((x - X0) / s + 1)] : 0, t = o.tint ? o.tint(x, y, z, nor[a], nor[a + 1], nor[a + 2], c || null) : [1, 1, 1]; tint[a] = t[0]; tint[a + 1] = t[1]; tint[a + 2] = t[2]; ao[q] = o.ao ? o.ao(x, y, z, nor[a], nor[a + 1], nor[a + 2], c || null) : 1; }
  return { pos, nor, ix, tint, ao, nv };
}
R.skinStat = { tris: 0, ms: 0, max: 0 };
R.skin = function (o) {
  for (let tj = Math.floor(o.z0 / T); tj * T < o.z1; tj++) for (let ti = Math.floor(o.x0 / T); ti * T < o.x1; ti++) {
    if (o.col && !o.keepEmpty) { let hit = false; for (let a = 0; a <= 4 && !hit; a++) for (let b = 0; b <= 4 && !hit; b++) if (o.col((ti + a / 4) * T, (tj + b / 4) * T) !== null) hit = true; if (!hit) continue; }
    let N; K.add({ x: (ti + .5) * T, z: (tj + .5) * T, one: true, noSh: o.noSh, grp: o.grp, k: o.name || 'rock', solid: o.solid, fn(b, lod) {
      if (N === undefined) { const t0 = performance.now(); N = net(o, ti, tj); { const t = performance.now() - t0; R.skinStat.ms += t; R.skinStat.max = Math.max(R.skinStat.max, t); } if (N) R.skinStat.tris += N.ix.length / 3; } if (!N) return;
      const i0 = b.nv, lm = []; for (const l of o.lamps || []) if (l.x > ti * T - l.R * 3 && l.x < (ti + 1) * T + l.R * 3 && !l.cool && l.z > tj * T - l.R * 3 && l.z < (tj + 1) * T + l.R * 3) lm.push(l.x, l.y, l.z, l.R * 1.2, (l.k || 1) * .85);
      const cool = (o.lamps || []).filter(l => l.cool);                                           // 冷色光（玉、水、月）：燈光線路是暖色的，改乘進岩色
      b.lt = lm.length ? lm : null; b.mat(o.mat == null ? M.ROCK : o.mat).aux(o.aux || 0); b.seed(o.seed || 40); b.ao(1); b.need(N.nv * 2, N.ix.length); const fm = o.floorMat, X0 = Math.round(ti * T / 48) * 48, Z0 = Math.round(tj * T / 48) * 48, up = fm == null ? null : new Uint8Array(N.nv);
      if (up) for (let q = 0; q < N.nv; q++) up[q] = N.nor[q * 3 + 1] > .8 && !(o.notFloor && o.notFloor(N.pos[q * 3], N.pos[q * 3 + 1], N.pos[q * 3 + 2])) ? 1 : 0;
      const put = (q, fl) => { const a = q * 3, nx = N.nor[a], ny = N.nor[a + 1], nz = N.nor[a + 2]; let r = N.tint[a], g = N.tint[a + 1], u = N.tint[a + 2];
        for (const l of cool) { const dx = l.x - N.pos[a], dy = l.y - N.pos[a + 1], dz = l.z - N.pos[a + 2], d = hyp(dx, dy, dz), w = (l.k || 1) * .8 / (1 + d * d / (l.R * l.R * .3)) * (.45 + .55 * Math.max(0, (dx * nx + dy * ny + dz * nz) / (d + .01))); if (w > .02) { r *= 1 + w * l.c[0]; g *= 1 + w * l.c[1]; u *= 1 + w * l.c[2]; } }
        b.cr = clamp(r * 128, 0, 255); b.cg = clamp(g * 128, 0, 255); b.cb = clamp(u * 128, 0, 255);
        const h = Math.abs(ny) > .9, l = h ? hyp(ny, nx) : hyp(nz, nx), tx = h ? ny / l : nz / l, ty = h ? -nx / l : 0, tz = h ? 0 : -nx / l; if (o.uv) { const w = o.uv(N.pos[a], N.pos[a + 1], N.pos[a + 2], nx, ny, nz); b.V(N.pos[a], N.pos[a + 1], N.pos[a + 2], nx, ny, nz, tx, ty, tz, w[0], w[1], N.ao[q]); return; } b.V(N.pos[a], N.pos[a + 1], N.pos[a + 2], nx, ny, nz, tx, ty, tz, fl ? N.pos[a] - X0 : N.pos[a] + N.pos[a + 2] - X0 - Z0, fl ? N.pos[a + 2] - Z0 : N.pos[a + 1] - Math.round(o.y0), N.ao[q]); };
      for (let q = 0; q < N.nv; q++) put(q, false); let X = N.ix; const dup = up && new Int32Array(N.nv); let later = []; if (lod === 3 && o.noSolid) { const Y = [], p = N.pos; for (let q = 0; q < X.length; q += 3) { let k = 0; for (let e = 0; e < 3; e++) { const a = X[q + e] * 3; if (o.noSolid(p[a], p[a + 1], p[a + 2])) k++; } if (k < 3) Y.push(X[q], X[q + 1], X[q + 2]); } X = Y; }      // 很高的頂不必有碰撞
      for (let q = 0; q < X.length; q += 3) if (up && up[X[q]] && up[X[q + 1]] && up[X[q + 2]]) later.push(q); else b.T(i0 + X[q], i0 + X[q + 1], i0 + X[q + 2]);
      if (later.length) { b.mat(fm).aux(o.floorAux || 0); b.seed(o.seed || 40); const at = v => dup[v] || (put(v, true), dup[v] = b.nv - 1); for (const q of later) b.T(at(X[q]), at(X[q + 1]), at(X[q + 2])); }
      b.lt = null; if (lod === 3 || o.solid === false) N = undefined;                                 // 遠級與碰撞都寫完就放掉
    } });
  }
};
// 洞壁：o = { cave: R.cave() 的結果, floorY(x, z) 洞底高度（預設洞穴定義）, bump 壁面起伏（公尺）, wall 岩色, ground 地面色, lamps, clip, grp, cell }
R.cavern = function (o) {
  const c = o.cave, bump = o.bump == null ? .9 : o.bump, wall = o.wall || [.62, .60, .58], gr = o.ground || [.66, .60, .53];
  let y0 = 1e9, y1 = -1e9; const S0 = c.spec, see = (h, H) => { y0 = Math.min(y0, h); y1 = Math.max(y1, h + H); }; for (const a of S0.halls || []) see(a.h, a.H); for (const b of S0.ways || []) for (const p of b.p) see(p[2], b.H); y0 -= (o.deep || 0) + 1.6; y1 += 2.2;
  const f = (x, y, z, q) => {
    const Rb = Math.min(5, q.H * .5), a = Math.max(q.d + Rb, 0) / Rb, up = y - q.h - q.w, dome = Math.max(q.H - q.w, .5), b = Math.max(up, 0) / dome, r = a > 0 || b > 0 ? (hyp(a, b) - 1) * Math.min(Rb, dome) : -Math.min(Rb, dome);
    const n = n3(x * .30, y * .34, z * .30) * 1.5 + n3(x * .83 + 9, y * .9, z * .83) * .55, v = r + n * bump * (1 - .55 * Math.max(0, 1 - (y - q.h) / 2.2));
    return Math.max(v, q.h - y);
  };
  R.skin({ name: 'cavern', cell: o.cell || 1.07, x0: c.x0 - 2, x1: c.x1 + 2, z0: c.z0 - 2, z1: c.z1 + 2, y0, y1, grp: o.grp, noSh: o.noSh, aux: o.aux, lamps: o.lamps, clip: o.clip, solid: o.solid, seed: o.seed, mat: o.mat, floorMat: o.floorMat === undefined ? M.SOIL : o.floorMat, notFloor: o.notFloor,
    col: (x, z) => { if (x < c.x0 - 2 || x > c.x1 + 2 || z < c.z0 - 2 || z > c.z1 + 2) return null; const q = c.at(x, z); if (q.d > 3.4) return null; if (o.floorY) q.h = o.floorY(x, z, q.h); return q; }, f,
    tint: o.tint || ((x, y, z, nx, ny, nz, q) => { const h = q ? y - q.h : 3, k = ny > .55 && h < 1.2 ? sst(.55, .85, ny) : 0, n = vn(x * .35 + y * .3, z * .35) - .5, s = 1 + .10 * Math.sin(y * 1.9 + n * 3) + n * .24; return [lerp(wall[0], gr[0], k) * s, lerp(wall[1], gr[1], k) * s, lerp(wall[2], gr[2], k) * s]; }),
    ao: o.ao || ((x, y, z, nx, ny, nz, q) => { if (!q) return .5; const e = sst(.2, -3, q.d); return clamp((ny > .5 ? .42 + .5 * e : .62 + .25 * nz * nz) * (.82 + .5 * (n3(x * .5, y * .5, z * .5) + .3)) * (ny < -.4 ? .72 : 1), .12, 1); }) });
};

// ================= 洞燈：洞壁上的燈色烘在頂點（低畫質也看得見），光暈與光池交給 99-qz-blamp.js =================
// lamp({ x, y, z, R 光照半徑, k 強度, h 光暈半徑, c 色, ck }) → 同時可放進 cavern({ lamps })
R.lamp = o => { K.lamp(Object.assign({ R: 7, k: 1, h: .22, ck: 0 }, o)); return o; };

// ================= 洞內光線 =================
// mood({ k(e) → 0…1 鏡頭在裡面的程度, amb: [r, g, b], sun: [r, g, b]（洞頂漏下的光；0 = 沒有）, dir, hor, fog 0…, dark 燈亮度 })；祕境可給 tier(t) → 部分欄位
const MOODS = [], cur = { k: 0, m: null }; R.mood = m => { MOODS.push(m); return m; };
R.dark = () => cur.k;
{ const prev = window.XX_light, AM = [0, 0, 0], SN = [0, 0, 0], HO = [0, 0, 0], HS = [0, 0, 0], ZE = [0, 0, 0]; window.XX_light = function rsiteLight(l) {
  if (typeof prev === 'function') prev(l); let k = 0, m = null; const e = S.cam && S.cam.pos; if (e && !(XX.interior && XX.interior.active)) for (const q of MOODS) { let v = 0; try { v = q.k(e); } catch (er) { v = 0; } if (v > k) { k = v; m = q; } }
  cur.k = k; cur.m = m; K.dark = m ? k * (m.dark == null ? 1 : m.dark) : 0; if (!m || !l.amb || !l.sun) return;
  const t = R.run && m.tier && m.tier(R.run.tier) || m, mx = (o, a, b) => { for (let i = 0; i < 3; i++) o[i] = a[i] + ((b || [0, 0, 0])[i] - a[i]) * k; return o; };
  l.amb = mx(AM, l.amb, t.amb || m.amb); l.sun = mx(SN, l.sun, t.sun || m.sun); if (l.hor) l.hor = mx(HO, l.hor, t.hor || m.hor || m.amb); if (l.horSun) l.horSun = mx(HS, l.horSun, t.hor || m.hor || m.amb); if (l.zen) l.zen = mx(ZE, l.zen, t.hor || m.hor || m.amb);
  if (m.dir && k > .6) l.dir = m.dir; l.fogK = lerp(l.fogK == null ? 1 : l.fogK, t.fog != null ? t.fog : m.fog || 0, k); if (l.xa && k > .5) l.xa[1] *= 1 - k; if (l.cs0) l.cs0[3] *= 1 - k;
}; }

// ================= 會動的機關 =================
// roll 繞自身 z 軸、pit 繞自身 x 軸（弧度，只影響畫面）；bk 自發光亮度倍率（GLOW、紙窗），逐幀可改；noSh 不投影子（省繪製次數）
// mover({ x, y, z, yaw, build(b) 以自身原點寫幾何（+z 向前）, r 半徑, far 70, solid 預設 true, grp, tick(o, dt) }) → 把手；改 x / y / z / yaw / hide 即時生效
const MV = []; let mvOn = false;
R.mover = function (o) { o.yaw = o.yaw || 0; o.r = o.r || 6; MV.push(o); if (mvOn) prep(o); return o; };
// [modi] 拿掉一件機關（連同網格與碰撞）
R.moverOff = o => { const i = MV.indexOf(o); if (i < 0) return false; MV.splice(i, 1); if (o.mesh) { gl.deleteBuffer(o.mesh.vb); gl.deleteBuffer(o.mesh.ib); gl.deleteVertexArray(o.mesh.vao); o.mesh = null; } if (o.body && XX.solid) { XX.solid.removeBody(o.body); o.body = null; } return true; };
R.movers = MV;
function prep(o) {
  const b = new K.Bld(1 << 12); b.reset(); b.ck = o.ck | 0; b.lod = 0; try { o.build(b); } catch (e) { err('mover', e); return; } o.mesh = K.upload(b);
  if (o.solid === false || !XX.solid || !XX.solid.shape) return; const D = new Float32Array(b.ni * 6), f = b.f; for (let i = 0; i < b.ni; i++) { const v = b.ix[i] * 7; D[i * 6] = f[v]; D[i * 6 + 1] = f[v + 1]; D[i * 6 + 2] = f[v + 2]; D[i * 6 + 4] = 1; }
  o.body = XX.solid.addBody(XX.solid.shape(D, 6, null, 'rsite:mover', true), q => { if (o.hide || o.open) return false; q.x = o.x; q.y = o.y; q.z = o.z; q.yaw = o.yaw; });
}
function moverDraw(shadow, c) {
  if (!K.on || !MV.length) return; const e = S.cam.pos; let p = null;
  for (const o of MV) { if (!o.mesh || o.hide || shadow && o.noSh || hyp(o.x - e[0], o.y - e[1], o.z - e[2]) > (o.far || 70) || o.grp && K.gate[o.grp] && !K.gate[o.grp](e)) continue; if (shadow ? !c.vis(o.x, o.y + o.r * .5, o.z, o.r) : !XX.sphereVisible(o.x, o.y + o.r * .5, o.z, o.r)) continue;
    if (!p) { p = shadow ? K.pD : K.prog(); if (!p) return; K.bind(p); if (!shadow) { gl.uniform1fv(p.u('uCk'), K.sched()); XX.bindTex(K.txt, 7); } gl.disable(gl.CULL_FACE); }
    gl.uniform4f(p.u('uAt'), o.x, o.y, o.z, o.yaw || 1e-6); gl.uniform2f(p.u('uTilt'), o.roll || 0, o.pit || 0); gl.uniform1f(p.u('uBk'), o.bk == null ? 1 : o.bk); gl.bindVertexArray(o.mesh.vao); gl.drawElements(gl.TRIANGLES, o.mesh.n, o.mesh.ty, 0); stats.draws++; }
  if (p) { gl.uniform4f(p.u('uAt'), 0, 0, 0, 0); gl.uniform2f(p.u('uTilt'), 0, 0); gl.uniform1f(p.u('uBk'), 1); gl.bindVertexArray(null); }
}
XX.onReady(() => { const d = () => moverDraw(false), s = c => { if (c.i < 2) moverDraw(true, c); }; d.label = 'rsite:movers'; s.label = 'rsite:moversSh'; XX.draw.push(d); if (XX.drawShadow) XX.drawShadow.push(s); mvOn = true; for (const o of MV) prep(o); }, 'rsite:movers');

// ================= 祕境內部空間 =================
// realm(id, def)：id = mu | shi | shui | huo。def 用以中心為原點的座標（x, y, z；y = 0 是鬥場地面，進來的人面朝 +z）
//   cave   R.cave() 的定義（同一套座標）          look  cavern() 的選項（wall, ground, bump, lamps …）；shell: false 自己做殼
//   r      鬥場半徑（妖物、試煉都在這個圓裡）      start { x, z, yaw }  herb { x, z }  boss { x, z }（缺省 = 圓心）
//   ring(i, n, r) 試煉物件的位置（缺省繞圓心）     foe(i) 妖物現身點（缺省圓內亂數）
//   mood   光線（見 mood()）                      hazard(x, z, y) → 傷害比例（熔岩之類；踩到會被彈回最後站穩的地方）
//   build(o) 建造：o = { x, y, z, grp, add(物件), lamp(燈) }，座標都已換算；進場之後才看得見、才串流
//   tier(t)  每次進場呼叫，換燈色與擺設用          tick(dt, run)
const REALM = R.realms = {}, C0 = { mu: [430, 430], shi: [430, -430], shui: [-430, 430], huo: [-430, -430] }, Y0 = 150, RW = 62;
R.realm = function (id, def) {
  const old = REALM[id]; if (old) { Object.assign(old, def); if (def.build) old.builds.push(def.build); return old; }                // 先有底、後有裝修：同一個 id 可以再補
  const [x, z] = C0[id], D = REALM[id] = Object.assign({ id, x, z, y: Y0, r: 18, start: { x: 0, z: -14, yaw: 0 }, builds: [] }, def); if (def.build) D.builds.push(def.build);
  D.cv = R.cave({ halls: (def.cave.halls || []).map(a => Object.assign({}, a, { x: a.x + x, z: a.z + z, h: a.h + Y0 })), ways: (def.cave.ways || []).map(a => Object.assign({}, a, { p: a.p.map(q => [q[0] + x, q[1] + z, q[2] + Y0]) })), rough: def.cave.rough, blend: def.cave.blend, floor: def.cave.floor && ((a, b, h) => def.cave.floor(a - x, b - z, h - Y0) + Y0) });
  D.h = (a, b) => D.cv.at(a, b).h; D.inside = (a, b, m) => D.cv.inside(a, b, m); K.space(x, Y0, z); K.gate['r_' + id] = e => Math.abs(e[0] - x) < RW + 30 && Math.abs(e[2] - z) < RW + 30 && e[1] > Y0 - 40 && e[1] < Y0 + 60;
  if (def.shell !== false) R.cavern(Object.assign({ cave: D.cv, grp: 'r_' + id }, def.look, { lamps: ((def.look || {}).lamps || []).map(l => R.lamp(Object.assign({}, l, { x: l.x + x, y: l.y + Y0, z: l.z + z }))) }));
  const mm = () => D.mood || {}, md = { k: e => (K.gate['r_' + id](e) ? 1 : 0) }; for (const [k, v] of [['amb', [.3, .3, .3]], ['sun', [0, 0, 0]], ['tier'], ['dark'], ['fog', 0], ['dir'], ['hor']]) Object.defineProperty(md, k, { get: () => (mm()[k] === undefined ? v : mm()[k]) });
  R.mood(md);
  return D;
};
R.realmAt = (x, z) => { for (const id in REALM) { const D = REALM[id]; if (Math.abs(x - D.x) < RW && Math.abs(z - D.z) < RW) return D; } return null; };
XX.onReady(() => { for (const id in REALM) { const D = REALM[id]; for (const f of D.builds) try { f({ x: D.x, y: D.y, z: D.z, grp: 'r_' + id, h: (a, b) => D.h(a + D.x, b + D.z) - D.y, add: it => K.add(Object.assign({}, it, { x: it.x + D.x, z: it.z + D.z, grp: 'r_' + id, fn: (b, l) => { b.push(D.x, D.y, D.z, 0); it.fn(b, l); b.pop(); } })), lamp: l => R.lamp(Object.assign({}, l, { x: l.x + D.x, y: l.y + D.y, z: l.z + D.z })) }); } catch (e) { err('realm ' + id, e); } } }, 'rsite:realms');
if (typeof hAt === 'function') { const h0 = hAt, h1 = function (x, z) { if (x > 366 || x < -366) { if (z > 366 && z < 494 || z < -366 && z > -494) { const D = R.realmAt(x, z); if (D) { const q = D.cv.at(x, z); if (q.d < 2.5) return q.h; } } } return h0(x, z); }; for (const k in h0) h1[k] = h0[k]; h1.rsite = true; hAt = h1; }

// ================= 入口 =================
// entrance(id, { place 地名（99-saga-1-engine 的地點表）, x, z, y, yaw 走出來時面向, r 3.4, label, dur 開啟秒數 2.6, sink 沉下幾公尺, walk: [x, z] 走到哪裡,
//                fade 淡出的顏色, veil [起, 迄] 淡出的時段（缺省 [.62, .98]）, open(k 0…1, dt) 機關隨 k 動, sound })；99-secret-realm.js 的選單確認後由 enter() 播過場再進場
const ENT = R.entrances = {}; let SQ = null, back = 0, backE = null; const veil = document.createElement('div'); veil.id = 'rsVeil'; veil.style.cssText = 'position:fixed;inset:0;z-index:40;pointer-events:none;opacity:0;background:#000'; document.body.appendChild(veil);
R.entrance = function (id, d) { return ENT[id] = Object.assign(ENT[id] || { id, dur: 2.6, r: 3.4, fade: '#0b0906' }, d); };
R.gate = id => { const e = ENT[id]; if (!e) return null; if (e.x == null) { const p = e.place && XX.saga && XX.saga.place(e.place); if (!p) return null; return { x: p.x, y: p.y, z: p.z, yaw: e.yaw || 0 }; } return { x: e.x, y: e.y == null ? hAt(e.x, e.z) : e.y, z: e.z, yaw: e.yaw || 0 }; };
// 回傳 false = 沒有登記入口（直接進場）
R.enter = function (id, go) {
  const e = ENT[id]; if (!e || SQ) return false; SQ = { e, t: 0, go, x: P.x, z: P.z, y: P.y, done: false }; if (XX.lockMove) XX.lockMove('rsite', true); veil.style.background = e.fade; try { if (typeof sfx === 'function') sfx(e.sound || 'hit', .5); } catch (er) { /* 音效 */ } return true;
};
R.entering = () => !!SQ;
R.onExit = id => { const e = ENT[id]; if (e && e.open) { backE = e; back = 1; } };                       // 出來時門還開著，再慢慢合上
function seqTick(dt) {
  if (back > 0 && backE) { back = Math.max(0, back - dt / 2.4); try { backE.open(back, dt); } catch (e) { err('open', e); } }
  const q = SQ; if (!q) { return; } const e = q.e; q.t += dt; const k = clamp(q.t / e.dur, 0, 1);
  if (!q.done) {
    if (e.open) try { e.open(k, dt); } catch (er) { err('open', er); }
    if (typeof HIT !== 'undefined') HIT.shake = Math.max(HIT.shake || 0, .05 + .06 * Math.sin(k * Math.PI));
    if (e.walk && k > .45) { const t = sst(.45, 1, k); P.x = lerp(q.x, e.walk[0], t); P.z = lerp(q.z, e.walk[1], t); }
    veil.style.opacity = (e.veil ? sst(e.veil[0], e.veil[1], k) : sst(.62, .98, k)).toFixed(3); if (k >= 1) { q.done = true; q.t = 0; if (XX.lockMove) XX.lockMove('rsite', false); if (e.open) { backE = e; back = 1; } try { q.go(); } catch (er) { err('go', er); } }
  } else { const o = 1 - sst(.1, .9, q.t); veil.style.opacity = o.toFixed(3); if (o <= 0) SQ = null; }
}
XX.on('state', s => { if (s === 'title') { SQ = null; veil.style.opacity = 0; if (XX.lockMove) XX.lockMove('rsite', false); } });

// ================= 礦洞：區域、出怪、洞頂的山坡 =================
const MC = L.mine.cave, mouthV = -238; R.inCave = (x, z) => z < O.z + mouthV && MC.inside(x, z, -.5);
// 鏡頭（或人）在洞裡：低於洞頂
R.caveK = (x, y, z) => { if (z > O.z + mouthV + 30 || x < MC.x0 - 4 || x > MC.x1 + 4 || z < MC.z0 - 4) return 0; const q = MC.at(x, Math.min(z, O.z + mouthV - 1)); if (q.d > 1.5 || y > q.h + q.H + 2) return 0; return sst(-2, 17, O.z + mouthV - z + (Math.abs(O.x - x - 338) > 12 ? 9 : 0)); };
// 看不見外頭的地方：礦洞離洞口大廳 26 公尺以上、祕境裡。平原的房舍與花草這時不畫
R.deep = e => K.gate.mine(e) && R.inCave(e[0], e[2]) && hyp(O.x - e[0] - 338, e[2] - O.z + 264) > 26; K.sealed = e => e[1] > 100 ? !!R.realmAt(e[0], e[2]) : R.deep(e);
R.regionAt = (x, z) => (R.inCave(x, z) ? 'qz_mine' : null);
K.gate.mine = e => { const u = O.x - e[0], v = e[2] - O.z; return MC.inside(e[0], Math.min(e[2], O.z - 239), -2.5) && e[1] < wy(62) && v < -236 || v > -240 && v < -150 && Math.abs(u - 338) < 12 + (v + 238) * 1.1 && e[1] < wy(58 + (v + 238) * .6); };
{ const ZW = XX.world && XX.world.zones, ES = XX.enemySys, H = L.mine.halls, lvOf = () => { const z = ZW.find(q => q.id === 'qz_mine'); return z ? z.lv : [12, 16]; };
  if (ZW) {
    const pick = (rnd, tries) => { const ks = ['A', 'B', 'D', 'C', 'E', 'F']; for (let n = 0; n < (tries || 30); n++) { const h = H[ks[rnd() * ks.length | 0]], a = rnd() * 6.283, d = Math.sqrt(rnd()) * (h[2] - 2.5), [x, z] = W(h[0] + Math.cos(a) * d, h[1] + Math.sin(a) * d), y = hAt(x, z); if (z > O.z - 246 || !MC.inside(x, z, 1.6) || hyp(O.x - x - L.mine.gate.u, z - O.z - L.mine.gate.v) < 9 || Math.abs(hAt(x + 1, z) - hAt(x - 1, z)) > 1.1 || Math.abs(hAt(x, z + 1) - hAt(x, z - 1)) > 1.1) continue; if (XX.solid && XX.solid.blocked && XX.solid.blocked(x, z, y + .05, .6)) continue; return { x, y, z }; } return null; };
    ZW.push({ id: 'qz_mine_cave', name: '黑風礦洞', kind: 'wild', x0: MC.x0, x1: MC.x1, z0: MC.z0, z1: O.z - 240, get lv() { return lvOf(); }, element: 'earth', safe: false, prio: 4, qz: true, pick });
    const mix = ['ore_spider', 'iron_boar', 'heisha_thug'].map((t, i) => ['qz_' + t, [3, 1.5, 1][i]]).filter(m => ES && ES.types[m[0]]); if (ES && ES.zonePop && mix.length) ES.zonePop.qz_mine_cave = { cap: 6, mix, tune: { leash: 20, giveUp: 24, respawn: 60, minSpawnDist: 13 } };
    const [dx, dz] = W(L.dan.u, L.dan.v); ZW.push({ id: 'qz_danxia_in', name: '碧竹丹宗', kind: 'scenic', x: dx, z: dz, r: 40, lv: [1, 1], safe: true, prio: 5, qz: true });
  } }
R.cliffHoles = [[O.x - 346.5, O.x - 329.5, wy(43 + 12.5), O.z - 252, O.z - 229]];                                // 洞口不長崖皮（31-cliff.js）
let roof = 0; function roofSoup() {                                                                   // 洞頂上看得見的山坡：高度表在這裡是洞底，山坡要另外擋、另外站
  const B = L.mine.box, D = [], h = (u, v) => QM.hv(u, v), dif = (u, v) => h(u, v) - QM.hq(u, v) > .4; const v3 = (u, v) => [O.x - u, wy(h(u, v)), O.z + v];
  for (let v = Math.floor(B.v0 / 2) * 2 - 2; v < -236; v += 2) for (let u = Math.floor(B.u0 / 2) * 2 - 2; u <= B.u1 + 2; u += 2) { if (u >= L.mine.hole[0] && u < L.mine.hole[1] && v >= L.mine.hole[2]) continue; if (!dif(u, v) && !dif(u + 2, v) && !dif(u, v + 2) && !dif(u + 2, v + 2)) continue; const a = v3(u, v), b = v3(u + 2, v), c = v3(u + 2, v + 2), d = v3(u, v + 2); for (const p of [a, d, c, a, c, b]) D.push(p[0], p[1], p[2], 0, 1, 0); }
  const n = XX.solid.sets().length; XX.solid.addSoup(new Float32Array(D), 6, null, 'rsite:hill', true); const s = XX.solid.sets()[n]; if (s) s.hill = true; R.hillTris = D.length / 18;
}
XX.reg('tick', function rsiteTick(dt) {
  dt = Math.min(dt || 0, .1); if (!roof && QM.prepared && XX.solid && XX.solid.sets) { roof = 1; try { roofSoup(); } catch (e) { err('roof', e); } }
  try { seqTick(dt); } catch (e) { err('seq', e); SQ = null; veil.style.opacity = 0; }
  for (const o of MV) if (o.tick) try { o.tick(o, dt); } catch (e) { o.tick = null; err('mover.tick', e); }
});

// ================= 測試步道與舞台網址 =================
// route(名稱, [[u, v], …] 平原座標 或 { realm: 'mu', p: [[x, z], …] })：tools/test-realmsites.mjs 用真的走路程式走一遍
R.routes = {}; R.route = (id, p) => { R.routes[id] = p; };
// #site=dan | dangate | mine | minegate | lake | forest | mu | shi | shui | huo（祕境可加重數：#site=huo3）；XX.rsite.stage('mine') 相同
const SPOT = { dan: [170, -377, 0, 8], dangate: [170, -338, Math.PI, 9], mine: [338, -210, Math.PI, 8], minegate: [340, -312, Math.PI, 8], lake: [168, 216, Math.PI / 2, 8], forest: [426, 288, 0, 8] };
R.stage = function (name) {
  const q = SPOT[name]; if (q) { const [x, z] = W(q[0], q[1]), y = QM.hq(q[0], q[1]) + O.y; XX.teleport(x, z, q[2], y + .3); S.cam.yaw = q[2]; S.cam.pitch = -.06; S.cam.dist = q[3]; return true; }
  const m = /^(mu|shi|shui|huo)([123]?)$/.exec(name); if (!m || !XX.mijing || !XX.mijing.stage) return false;
  if (!K.on) { if (!R.waiting) { const [x, z] = W(338, -190); XX.teleport(x, z, Math.PI); } if ((R.waiting = (R.waiting || 0) + 1) < 240) setTimeout(() => R.stage(name), 500); return true; }   // 平原的建材還沒建好：先站在平原上等
  return XX.mijing.stage(m[1], +(m[2] || 1));
};
{ const m = /[#&]site=(\w+)/.exec(location.hash || ''); let once = m; XX.on('state', s => { if (s === 'play' && once) { once = null; setTimeout(() => R.stage(m[1]), 1500); } }); }
