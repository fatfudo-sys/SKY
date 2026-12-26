// 99-rx-tian-outside.js — 宗門地圖上的「攬月雲庭」：聽濤峰西北，懸崖外浮著三座石島。崖邊一道月洞門，渡雲橋過去是照雲堂，再過去一座高島立著攬月樓；另一邊小島上一座會客雲亭。
//   只有外觀；裡面是 99-rp-sect-9-tian-3-room.js，屋頂用同一套（SK.tianRoofs），遠看近看是同一座樓。門、回府落腳處也在這裡。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, SK = H && H.sect, K = XX && XX.qzKit, Y = SK && SK.yard, T = SK && SK.tk, RR = SK && SK.tianRoofs; if (!SK || !SK.tian || !Y || !SK.out || !RR || !K) return;
const Kt = IN.kit, { M, parts: Q } = Kt, P = K.parts, PI = Math.PI, TAU = PI * 2, cos = Math.cos, sin = Math.sin, hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t, rng = Q.rng, n2 = SK.n2, { JD, JD2, CEL, GOLD, WALL, WD } = T;
// 區域座標：+z 朝宗門（世界 +x）、+x 朝世界 −z；Y0 = 主島島面
const X0 = 62.5, Z0 = 53, GZ = 21, Y0 = Math.max(hAt(X0 + GZ, Z0), hAt(X0 + GZ - 2, Z0)) + 1.1, W = (lx, lz) => [X0 + lz, Z0 - lx], G = (lx, lz) => { const p = W(lx, lz); return hAt(p[0], p[1]) - Y0; };
const add = (lx, lz, fn, k, solid) => { const p = W(lx, lz), it = { x: p[0], z: p[1], k: k || 'home', fn(b, lod) { b.push(X0, Y0, Z0, PI / 2); fn(b, lod); b.pop(); } }; if (solid === false) it.solid = false; K.add(it); }, lamp = (lx, ly, lz, R, k) => { const p = W(lx, lz); if (K.lamp) K.lamp({ x: p[0], y: Y0 + ly, z: p[1], R: R || 6, k: k || .9, ck: 0 }); };

// ---- 浮島：島面草皮、往下收成石筍 --------------------------------------------------------------------------------------------------------------------
const rim = (I, a) => { const w = 1 + .06 * sin(a * 3 + I.sd) + .035 * sin(a * 5 + I.sd * 2); return [I.x + cos(a) * I.rx * w, I.z + sin(a) * I.rz * w]; };
const isle = I => add(I.x, I.z, (b, lod) => {
  const nu = [44, 28, 16, 14][lod], nv = [13, 8, 5, 3][lod], g = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = -i / nu * TAU, t = j / nv, p = rim(I, a), q = Math.pow(t, .52), c = cos(a) * 2.1 + I.sd, s = sin(a) * 2.1, w = j === nv ? 1 : q * (.80 + .34 * n2(c + s, t * 5 + I.sd) + .16 * (n2(c * 2.7 + s, t * 11) - .5) + .07 * sin(a * 9 + t * 3)), y = I.y - .12 - I.dep * Math.pow(1 - t, 1.12) * (1 + .22 * sin(a * 2 + I.sd)); g.push([I.x + (p[0] - I.x) * w, j === nv ? I.y - .05 : y, I.z + (p[1] - I.z) * w]); }
  SK.facets(b, g, nu, nv, { mix: 1, tint: [1.0, 1.04, 1.08], moss: 1, grassAt: .9, ao: (u, v) => .55 + .45 * v }); b.mat(M.SOIL).aux(1); const c0 = b.nv; b.need(nu + 2, nu * 3); b.V(I.x, I.y, I.z, 0, 1, 0, 1, 0, 0, I.x, I.z, 1); for (let i = 0; i <= nu; i++) { const p = g[nv * (nu + 1) + i]; b.V(p[0], I.y - .02, p[2], 0, 1, 0, 1, 0, 0, p[0], p[2], .92); } for (let i = 0; i < nu; i++) b.T(c0, c0 + 1 + i, c0 + 2 + i);
  if (lod > 1) return; const r = rng(.13 + I.sd * .31 % 1), m = lod ? 10 : 26; for (let i = 0; i < m; i++) { const a = r() * TAU, p = rim(I, a), nx = cos(a), nz = sin(a); r() < .55 ? SK.vine(b, p[0] + nx * .05, I.y - .1, p[1] + nz * .05, .8 + r() * 1.9, r, lod, nx, nz) : SK.fern(b, lerp(I.x, p[0], .95), I.y, lerp(I.z, p[1], .95), .3 + r() * .2, r, lod); }
});
const A = { x: 0, z: -.5, rx: 13.6, rz: 10.8, y: 0, dep: 17, sd: 1.7 }, B = { x: -23.5, z: -3, rx: 8.2, rz: 8.4, y: 2.2, dep: 21, sd: 4.1 }, C = { x: 21.5, z: 2.5, rx: 5.6, rz: 5.4, y: -.7, dep: 11, sd: 2.6 }; [A, B, C].forEach(isle);
for (const [x, z, R, y, d, s] of [[-13, -19, 3.4, 5.5, 9, 5.3], [12, -21, 4.4, 3.2, 11, 7.7], [31, -8, 2.8, 4.4, 7, 9.1]]) { const I = { x, z, rx: R, rz: R * .9, y, dep: d, sd: s }; isle(I); add(x, z, (b, lod) => { if (lod > 2) return; const r = rng(s % 1); if (IN.kinds.pine && lod < 2) { b.push(x, y - .05, z); IN.kinds.pine.build(b, {}, lod); b.pop(); } else { b.mat(M.LEAF, [.20, .32, .19]).aux(6); for (let i = 0; i < 4; i++) b.lump(x + (r() - .5) * R, y + .8 + r() * 1.6, z + (r() - .5) * R, 1.1, .7, 1.0, 7, 4, .35, r); } }, 'home', false); }

// ---- 玉欄：沿島緣一段一段，橋口空著 --------------------------------------------------------------------------------------------------------------------
const rails = (I, gaps) => { const n = Math.round((I.rx + I.rz) * PI / 2.6), at = i => { const a = i / n * TAU, p = rim(I, a); return [lerp(I.x, p[0], .955), lerp(I.z, p[1], .955), a]; }; for (let q = 0; q < n; q += 4) { const c = at(q + 2); add(c[0], c[1], (b, lod) => { for (let i = q; i < Math.min(n, q + 4); i++) { const p = at(i), e = at(i + 1), mx = (p[0] + e[0]) / 2, mz = (p[1] + e[1]) / 2; if (gaps.some(g => hyp(mx - g[0], mz - g[1]) < g[2])) continue; const L = hyp(e[0] - p[0], e[1] - p[1]); b.push(e[0], I.y - .02, e[1], Math.atan2(p[1] - e[1], p[0] - e[0]) * -1); if (lod > 1) { b.mat(M.STONE, JD); b.box(L / 2, .1, 0, L, .55, .12, {}); } else T.rail(b, L, .62, rng(.2 + i * .03), lod ? 1 : .5); b.pop(); } }); } };
rails(A, [[0, 10, 2.0], [-13.1, -1.6, 1.9], [12.9, 1, 1.8]]); rails(B, [[-15.8, -2, 1.9]]); rails(C, [[16.3, 1.5, 1.7]]);

// ---- 橋 ----------------------------------------------------------------------------------------------------------------------------------------------------
const GY = Math.max(G(0, GZ), G(0, GZ - 1.4)) + .05; add(0, 14, (b, lod) => { b.push(0, 0, 0, -PI / 2); T.bridge(b, lod > 1 ? 1 : lod, 9.3, GZ - 1.3, 0, 2.8, .02, GY + .02, .95, { dp: 1.6, h: .7 }); b.pop(); });
add(-14.4, -2, (b, lod) => T.bridge(b, lod > 1 ? 1 : lod, -16.4, -12.4, -2, 2, B.y + .02, .02, .1, { dp: .9 })); add(14.7, 1.2, (b, lod) => T.bridge(b, lod > 1 ? 1 : lod, 12.5, 17.0, 1.4, 2, .02, C.y + .02, .35, { dp: .9 }));

// ---- 屋：牆在這裡，頂是院子裡那一套 --------------------------------------------------------------------------------------------------------------------
const bld = (x, z, h, y0, rr, o) => { const pl = .5; add(x, z, (b, lod) => {
  b.mat(M.STONE, JD2); b.box(x, y0 - .5, z + (o.porch ? .8 : 0), h.w + 1.1, .5 + pl, h.d + 1.1 + (o.porch ? 1.6 : 0), { ch: lod < 2 ? .04 : 0, a0: .75 }); b.mat(M.CERAMIC, CEL); if (lod < 2) b.box(x, y0 + pl - .22, z + (o.porch ? .8 : 0), h.w + 1.13, .06, h.d + 1.13 + (o.porch ? 1.6 : 0), { skip: 0 }); const zf = z + h.d / 2 + (o.porch ? 1.6 : 0) + .55; for (let i = 0; i < 3; i++) { b.mat(M.STONE, JD, 1 - i * .03); b.box(x, y0 - .3, zf + .16 + i * .32, 2.8, .3 + pl - (i + 1) * .125, .34, { ch: lod < 2 ? .015 : 0 }); }
  b.push(x, y0 + pl, z); const w2 = h.w / 2, d2 = h.d / 2, S = { w: WALL, wood: WD, skirt: 'brick', sd: o.sd }, E = (yaw, X, Z, L, q) => { b.push(X, 0, Z, yaw); P.wall(b, lod, L, 0, h.h, Object.assign({}, S, q)); b.pop(); };
  if (lod === 3) { b.mat(M.PLASTER); b.box(0, 0, 0, h.w, h.h + (o.up || 2), h.d); } else { b.wk = 4; E(0, -w2, d2, h.w, { win: o.win, door: o.door }); E(PI / 2, w2, d2, h.d, { win: o.side || [] }); E(PI, w2, -d2, h.w, {}); E(-PI / 2, -w2, -d2, h.d, { win: o.side || [] }); b.wk = null; rr(b, Object.assign({}, h, { y: 0 }), lod > 1 ? 1 : lod); } b.pop(); }); };
const win = (x, w, h, y) => ({ x, w, h, y, pat: 1, lit: 1 });
bld(0, -4.2, { x: 17, z: 1, w: 14, d: 8, h: 3.2 }, 0, RR.hall, { porch: 1, up: 4.6, sd: 31, door: { x: 7, w: 1.9, h: 2.4 }, win: [win(1.5, 1.8, 1.8, .55), win(4.1, 1.8, 1.8, .55), win(9.9, 1.8, 1.8, .55), win(12.5, 1.8, 1.8, .55)], side: [win(2.4, 1.7, 1.4, .9), win(5.6, 1.7, 1.4, .9)] });
bld(-23.5, -3.8, { x: 37, z: 1, w: 8, d: 7, h: 3.1 }, B.y, RR.tower, { porch: 1, up: 10.5, sd: 47, door: { x: 4, w: 1.7, h: 2.35 }, win: [win(1.6, 1.7, 1.8, .55), win(6.4, 1.7, 1.8, .55)], side: [win(3.5, 2.0, 1.4, .9)] });
for (const [x, y, z, k] of [[0, 3.2, 2.2, 1.1], [-5, 3.2, 2.2, .9], [5, 3.2, 2.2, .9], [-23.5, 5.4, 2, 1], [-23.5, 9.4, .6, .9], [-23.5, 13, 0, .9]]) lamp(x, y, z, 7.5, k);

// ---- 小島上的會客雲亭、主島的碧桃、燈、鋪面、落水 ------------------------------------------------------------------------------------------------------------
const put = (k, x, y, z, r, o, max, solid) => { const q = IN.kinds[k]; if (q) add(x, z, (b, lod) => { if (lod > (max == null ? 2 : max)) return; b.push(x, y, z, r || 0); b.lt = null; q.build(b, Object.assign({}, o), Math.min(lod, 1), Kt); b.pop(); }, 'home', solid); };
for (const k of ['fc_guest', 'fc_guest_top']) put(k, 21.5, C.y, 2.6, -PI / 2, { lv: 4 }); add(21.5, 2.6, (b, lod) => { if (lod !== 3) return; b.mat(M.STONE); b.box(21.5, C.y, 2.6, 3.8, .25, 3.8); }); lamp(21.5, C.y + 2.2, 2.6, 6.5, .9);
put('t_peach', 9.6, 0, 5.0, .4); lamp(9.6, 2.6, 5.4, 7, .7); put('t_peach', -29.2, B.y, 1.0, 2.2, {}, 1); for (const [x, y, z] of [[-1.9, 0, 8.6], [1.9, 0, 8.6], [-5.2, 0, 4.4], [5.2, 0, 4.4], [-11.4, 0, -.4], [11.2, 0, 2.6], [-17.4, B.y, -.8], [18.2, C.y, -.4]]) { put('t_lamp', x, y, z, 0, {}, 1); lamp(x, y + 1.6, z, 4.6, .7); }
for (const [k, x, z, r] of [['t_chess', 7.2, 6.4, 0], ['h_lotusjar', -3.6, 3.6, 0], ['h_lotusjar', 3.6, 3.6, 0]]) put(k, x, 0, z, r, {}, 1);
add(0, 6, (b, lod) => { if (lod > 2) { return; } T.pave(b, -1.6, 3.2, 1.6, 9.6, .025, 1, { ec: GOLD }); if (lod < 2) { T.pave(b, -12.6, -3, -8.6, -1, .024, .98, { edge: 0 }); T.pave(b, 8.6, .4, 12.7, 2.4, .024, .98, { edge: 0 }); T.pave(b, -9.4, 1.9, 9.4, 3.1, .022, .98, {}); const r = rng(.4); T.drift(b, r, -7.2, 6.2, 0, 2.2, 1.3, lod ? 14 : 30, [[.98, .96, .92], [.86, .82, .97], [.97, .74, .80]], lod); T.drift(b, r, 5.4, 6.8, 0, 1.2, .8, lod ? 8 : 18, [[.62, .72, .98], [.96, .96, .98]], lod); T.rockery(b, -9.4, 0, 4.4, 1.0, .31, lod); } }, 'home', false);
add(6, 9, (b, lod) => { if (lod > 2) return; SK.fall(b, 6.6, -19, 8.6, -.02, 1.7, .42, 1.3, lod); b.mat(M.STONE, JD); b.push(6.4, 0, 8.2, .42); for (const s of [-1, 1]) b.box(s * .95, -.1, 0, .22, .30, 1.6, { ch: 0 }); SK.water(b, -.85, -.8, .85, .8, .10, [.10, .22, .25]); b.pop(); }, 'home', false);

// ---- 崖邊的月洞門、門前石坪、一對長明燈 ------------------------------------------------------------------------------------------------------------------------
add(0, GZ, (b, lod) => { b.push(0, GY, GZ); b.mat(M.ASHLAR, JD2).aux(2); b.box(0, -2.4, 0, 8.2, 2.4, 2.6, { ch: lod < 2 ? .03 : 0, a0: .7 }); if (lod === 3) { b.mat(M.STONE); for (const s of [-1, 1]) b.box(s * 2.95, 0, 0, 1.5, 4.4, .6); } else IN.kinds.t_gate.build(b, {}, Math.min(lod, 1)); b.pop(); }); lamp(0, GY + 2.6, GZ + .9, 8, 1.2);
add(0, GZ + 3, (b, lod) => { if (lod === 3) return; const r = rng(.27); for (let j = 0; j < 4; j++) { let x = -3.4; while (x < 3.38) { let l = .8 + r() * .5; if (3.4 - x - l < .4) l = 3.4 - x; const cx = x + l / 2, cz = GZ + 1.8 + j, y = G(cx, cz) + .07; b.mat(M.STONE, JD2, .80 + r() * .22); b.seed(r() * 255); b.box(cx, y - .5, cz, l - .014, .5, .986, { ch: lod ? 0 : .02 }); x += l; } } });
for (const s of [-1, 1]) { const x = s * 4.6, z = GZ + 1.6, y = G(x, z); put('t_ever', x, y, z, 0, {}, 2); lamp(x, y + 1.6, z, 6, 1); }
{ const p = W(0, GZ + 5.4); Y.path([[p[0], p[1]], [94, 51.5], [101, 46], [105, 38], [107, 30.5]], .37, 1.1); }

// ---- 門、回府落腳處、樹 ----------------------------------------------------------------------------------------------------------------------------------------
{ const a = W(0, GZ + .3), p = W(0, GZ + 2.8), yw = PI / 2; SK.out.tian = { x: p[0], z: p[1], y: hAt(p[0], p[1]) + .1, yaw: yw, cy: yw, dx: a[0], dz: a[1] }; IN.door({ id: SK.tian, x: a[0], z: a[1], y: Y0 + GY, r: 2.6, prio: .5, room: SK.tian, at: 'gate', label: '進攬月雲庭', when: () => H.state().tier === 'tian', outX: p[0], outZ: p[1], yaw: yw, cy: yw }); }
if (K.space) K.space(X0, Y0, Z0);
XX.onReady(() => { if (typeof trees !== 'undefined') for (let i = trees.length - 1; i >= 0; i--) { const t = trees[i], lz = t.x - X0, lx = Z0 - t.z; if (Math.abs(lx) < 6.5 && lz > GZ - 5 && lz < GZ + 8) trees.splice(i, 1); } }, 'sect:tiantrees');
SK.siteT = { x: X0, y: Y0, z: Z0, w: W, gz: GZ, gy: GY };
})();
