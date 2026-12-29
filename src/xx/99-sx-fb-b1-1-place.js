// 99-sx-fb-b1-1-place.js — 〈汴河水寨・冬衣〉兩層的擺設，與 SZ.look.* 的樣子（燈樁、銅鑼、絞盤、箭樓、大樁、貨船、舢板、水柵、高蘆葦）。
//   打底（99-sx-sz-0-map.js）在這個檔之後才載入，所以全部在 XX.onReady 裡登記。擺的東西多半在走得到的地方「外面」（自己打樁立在水上），打鬥的地面空著。
const XX = window.XX, MD = XX && XX.modi, K = XX && XX.qzKit, FB = XX && XX.fuben, NS = FB && FB.shui, A = NS && NS.art; if (!MD || !MD.floor || !K || !A) return;
const M = K.M, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, atan2 = Math.atan2, abs = Math.abs, max = Math.max, min = Math.min, C = A.C, WY = -1.2;
const set = (b, id, c, k) => { b.mat(id, c, k == null ? 1 : k).aux(0); return b; }, seg = (lod, a, c, d) => lod === 0 ? a : lod === 1 ? c : d;
const face = (x, z, tx, tz) => atan2(tx - x, tz - z), bow = (dx, dz) => atan2(-dz, dx);      // bow：船頭朝 (dx, dz)

// ================= 打底留的名字 =================
function looks(SZ) {
  const L = SZ.look;
  // 燈樁：一根剝了皮的圓木，斜撐挑出一根橫臂，掛紙燈籠（火在 (.42, d.y)）
  L.lantern = (b, lod, d) => { const y = d.y, n = seg(lod, 8, 6, 4); set(b, M.BARK, C.bark, .7); b.pole([0, -1.9, 0], [.02, y + .5, 0], .105, .065, n, 2);
    set(b, M.WOOD, C.dark, 1.2); b.beam([-.06, y + .40, 0], [.56, y + .40, 0], .06, .075); if (lod < 2) { b.beam([0, y + .02, 0], [.3, y + .38, 0], .045, .05); set(b, M.CLOTH, C.rope, .9); for (const h of [y + .30, .55]) b.lathe(0, h, 0, [[.10, 0], [.12, .05], [.10, .10]], n); set(b, M.DARK, C.dark); b.pole([.42, y + .39, 0], [.42, y + .24, 0], .007, .007, 4); A.coil(b, lod, .16, 0, .14, .17); }
    A.lantern(b, lod, .42, y, 0, 1); };
  // 銅鑼：兩根柱、一道小簷、繩吊著的鑼、掛著的槌
  L.gong = (b, lod) => { const n = seg(lod, 8, 6, 4); set(b, M.BARK, C.bark, .8); for (const x of [-.6, .6]) b.pole([x, -.3, 0], [x, 1.82, 0], .085, .07, n, 2);
    set(b, M.WOOD, C.dark, 1.2); b.beam([-.8, 1.72, 0], [.8, 1.72, 0], .11, .12); for (const x of [-.6, .6]) b.beam([x, .05, -.36], [x, .05, .36], .12, .12);
    set(b, M.THATCH, C.thatch); for (const s of [1, -1]) b.sheet((u, v) => [-.95 + u * 1.9, 2.12 - v * .3, s * v * .42], 4, 2, 1.9, .5);
    b.mat(M.BRONZE, [.80, .58, .26], 1).aux(0); b.push(0, 1.02, 0, 0, PI / 2); b.lathe(0, -.04, 0, [[0, 0], [.36, 0], [.42, -.02], [.43, .07], [.36, .06], [.16, .055], [.11, .10], [0, .115]], seg(lod, 22, 14, 8)); b.pop();
    if (lod < 2) { set(b, M.CLOTH, C.rope); for (const x of [-.2, .2]) b.beam([x, 1.38, 0], [x, 1.70, 0], .022, .022); set(b, M.WOOD, C.old); b.pole([.66, 1.35, .09], [.66, .86, .09], .025, .025, 5); set(b, M.CLOTH, C.red); b.lathe(.66, .76, .09, [[0, 0], [.07, .05], [.07, .11], [0, .15]], 8); } };
  // 絞盤：大木輪、繞著鐵鍊的捲筒、叉手架、木楔
  L.winch = (b, lod) => { const n = seg(lod, 12, 8, 6); set(b, M.WOOD, C.wood); for (const x of [-.8, .8]) { b.beam([x, -.1, .55], [x, 1.08, 0], .17, .17); b.beam([x, -.1, -.55], [x, 1.08, 0], .17, .17); b.beam([x, .25, -.45], [x, .25, .45], .12, .12); }
    set(b, M.BARK, C.dark, 1.3); b.pole([-1.05, 1.02, 0], [1.05, 1.02, 0], .2, .2, n, 3);
    set(b, M.IRON, C.iron, 1.15); const turns = seg(lod, 11, 7, 3); for (let i = 0; i < turns; i++) { b.push(-.5 + i * 1.0 / turns, 1.02, 0, 0, 0, PI / 2); b.lathe(0, 0, 0, [[.23, -.04], [.285, 0], [.23, .04]], n); b.pop(); }
    // 大輪
    b.push(1.14, 1.02, 0, 0, 0, PI / 2); set(b, M.WOOD, C.old, .9); b.lathe(0, 0, 0, [[.86, -.06], [1.0, -.06], [1.0, .06], [.86, .06], [.86, -.06]], seg(lod, 28, 18, 10)); b.lathe(0, -.1, 0, [[0, 0], [.2, .02], [.2, .18], [0, .2]], n); set(b, M.IRON, C.iron); b.lathe(0, 0, 0, [[1.01, -.03], [1.03, 0], [1.01, .03]], seg(lod, 28, 18, 10)); set(b, M.WOOD, C.wood); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.beam([cos(a) * .18, 0, sin(a) * .18], [cos(a) * .9, 0, sin(a) * .9], .09, .08); if (lod < 2) b.pole([cos(a) * .98, 0, sin(a) * .98], [cos(a) * 1.22, 0, sin(a) * 1.22], .035, .028, 6, 2); } b.pop();
    if (lod < 2) { set(b, M.IRON, C.iron, 1.1); let p = [-.45, 1.0, .3]; for (let i = 1; i <= 16; i++) { const t = i / 16, q = [-.45 - t * .5, max(.05, 1.0 - t * 1.5), .3 + t * 1.5]; A.link(b, p, q, i); p = q; } set(b, M.WOOD, C.dark); b.box(.62, -.02, .55, .22, .14, .3, { ch: .02 }); } };
  // 箭樓與大弩
  L.bow = (b, lod) => { const H = 7; A.tower(b, lod, H, { sd: 21 }); if (lod === 3) return;
    // 弩：弩臂（竹片疊的）、弓弦、上了魚油的暗黃弩身、搭著的粗箭
    set(b, M.WOOD, C.dark, 1.3); b.beam([0, H + .95, .2], [0, H + 1.02, 2.2], .22, .2); b.beam([0, H + .1, .7], [0, H + .9, .9], .2, .2);
    set(b, M.BAMBOO, [.66, .46, .14]); for (const s of [1, -1]) { b.pole([0, H + 1.05, 2.05], [s * .65, H + 1.08, 1.93], .085, .065, seg(lod, 8, 6, 4)); b.pole([s * .65, H + 1.08, 1.93], [s * 1.2, H + 1.1, 1.6], .065, .03, seg(lod, 8, 6, 4), 2); }
    set(b, M.CLOTH, C.rope, 1.1); for (const s of [1, -1]) b.beam([s * 1.2, H + 1.1, 1.6], [0, H + 1.08, .55], .024, .024); set(b, M.IRON, [.5, .42, .2]); b.pole([0, H + 1.17, .6], [0, H + 1.17, 2.5], .03, .03, 6); b.pole([0, H + 1.17, 2.5], [0, H + 1.17, 2.75], .07, 0, 6);
    // 樓腳的弦索、魚油罈、取火的火把
    set(b, M.CLOTH, C.rope, 1.0); b.beam([0, .5, 2.0], [0, H + .95, 1.15], .055, .055); set(b, M.BARK, C.dark); b.pole([0, -.3, 2.0], [0, .65, 2.0], .09, .07, 6, 2); A.coil(b, lod, 0, 0, 2.0, .26);
    A.jar(b, lod, -1.75, 0, 1.7, .9, .2); set(b, M.BARK, C.bark); b.pole([1.8, -.3, 1.8], [1.8, 1.35, 1.8], .06, .05, 6); set(b, M.CLOTH, C.dark); b.lathe(1.8, 1.24, 1.8, [[.07, 0], [.1, .1], [.06, .18]], 8); b.mat(M.GLOW, [1, .52, .14], 1).aux(0); b.lathe(1.8, 1.4, 1.8, [[.04, 0], [.11, .1], [.05, .26], [0, .4]], 7);
    A.banner(b, lod, H + 3.6, .9, 1.5, C.red, 4); };
  // 繫鐵鍊的大樁：圓木、繩箍、鐵箍、盤在樁腳的鐵鍊
  L.post = (b, lod) => { const n = seg(lod, 14, 10, 6); if (lod === 3) { b.pole([0, -2.2, 0], [0, 2.3, 0], .46, .4, 6, 2); return; } set(b, M.BARK, C.bark, .75); b.pole([0, -2.4, 0], [0, 2.25, 0], .47, .37, n, 0); set(b, M.WOOD, C.old); b.lathe(0, 2.25, 0, [[.37, 0], [.3, .1], [0, .14]], n);
    set(b, M.CLOTH, C.rope, .9); for (let i = 0; i < 6; i++) b.lathe(0, 1.05 + i * .09, 0, [[.405, 0], [.45, .045], [.405, .09]], n); set(b, M.IRON, C.iron, 1.2); for (const y of [.3, 1.85]) b.lathe(0, y, 0, [[.43, 0], [.47, .07], [.415, .14]], n);
    if (lod < 2) { const R = .66; let p = [R, .06, 0]; for (let i = 1; i <= 22; i++) { const a = i / 22 * TAU * 1.5, q = [cos(a) * (R - i * .006), .06 + i * .006, sin(a) * (R - i * .006)]; A.link(b, p, q, i); p = q; } for (let i = 0; i < 6; i++) { const q = [.47 - i * .004, .3 + i * .2, .05 * sin(i)]; A.link(b, [q[0], q[1] - .2, q[2]], q, i); } } };
  L.ship = (b, lod) => A.cargo(b, lod);
  L.boat = (b, lod) => A.sampan(b, lod, 4);
  L.chain = (b, lod, st) => { const s = st || {}, P = s.from || [0, 1.2, 0], Q = s.to || [3, .1, 0], d = hyp(Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]), n = max(2, Math.round(d / .2)), sag = s.sag == null ? .35 : s.sag; set(b, M.IRON, C.iron, 1.2); if (s.glow) b.mat(M.GLOW, [1, .62, .2], .5).aux(0); let p = P; for (let i = 1; i <= n; i++) { const t = i / n, q = [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t - sag * 4 * t * (1 - t), P[2] + (Q[2] - P[2]) * t]; A.link(b, p, q, i); p = q; } };
  L.bale = (b, lod, st) => A.bale(b, lod, st && st.s, st && st.k);
  // 水柵：削尖的粗圓木編成一扇，橫木、鐵箍、纏著的鐵鍊
  L.gate = (b, d) => { const w = d.w, n = Math.round(w / .42), R = A.rnd(w * 3 + d.z); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n, k = R(), H = d.h - .6 + .9 * k, r = .15 + .045 * R(); set(b, M.BARK, C.bark, .7 + .55 * k); b.seed(i * 41 % 251); b.pole([x, -.5, 0], [x, H - .34, 0], r, r * .9, 8); set(b, M.WOOD, C.old, .9 + .3 * k); b.lathe(x, H - .34, 0, [[r * .9, 0], [0, .36]], 8); }
    for (const y of [.55, d.h - 1.15]) for (const s of [.22, -.22]) { set(b, M.WOOD, C.dark, 1.2); b.beam([-w / 2, y, s], [w / 2, y + .04 * s, s], .13, .2); }
    set(b, M.CLOTH, C.rope, .9); for (let i = 1; i < 7; i++) { const x = -w / 2 + i * w / 7; for (const y of [.55, d.h - 1.15]) b.box(x, y - .13, 0, .1, .26, .62, {}); }
    set(b, M.IRON, C.iron, 1.2); for (const s of [.3, -.3]) { let p = [-w / 2, d.h - 1.2, s]; for (let i = 1; i <= 36; i++) { const t = i / 36, q = [-w / 2 + w * t, d.h - 1.2 - 1.1 * sin(t * PI) * (s > 0 ? 1 : .6), s]; A.link(b, p, q, i); p = q; } } };
  L.reeds = () => {};      // 高蘆葦由 -2-water.js 一次實例化畫
}
// 一節鐵鍊：兩根短條，一節平一節立
A.link = (b, p, q, i) => { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = hyp(dx, dy, dz) || 1, m = .3, a = [p[0] - dx * .1, p[1] - dy * .1, p[2] - dz * .1], c = [q[0] + dx * .1, q[1] + dy * .1, q[2] + dz * .1]; if (i & 1) b.beam(a, c, .1 * m * 4, .032, { noCap: true }); else b.beam(a, c, .032, .1, { noCap: true }); };

// ================= 擺放的小工具 =================
function kit(o) {
  const f = o.F.f, lamps = NS.lamps[f] = [];
  const T = {
    // 一件東西：原點 (x, z)，高 y（預設木台面 0）
    at(x, z, yaw, fn, q) { q = q || {}; return o.at(x, z, yaw, (b, lod) => { if (lod === 3 && !q.col) return; fn(b, lod); }, { y: q.y == null ? 0 : q.y, r: q.r || 4, noSh: !!q.noSh, solid: q.solid !== false }); },
    // 燈：烘進附近的木頭、有光暈、水面照得到
    lamp(x, y, z, R, k, c, h) { o.lamp({ x, y, z, R: R || 6, k: k == null ? .7 : k, h: h == null ? .3 : h, c: c || [1, .58, .24] }); lamps.push([x, y, z, k == null ? .7 : k]); },
    // 從廳心往角度 a（0 = 上游）走出去，找離走得到的地方至少 rad 的點
    out(i, a, rad, e) { const h = o.F.halls[i]; let d = h.r + (e == null ? rad : e), x, z; for (let n = 0; n < 30; n++) { x = h.x + sin(a) * d; z = h.z + cos(a) * d; if (o.d(x, z) >= rad) break; d += .4; } return [x, z]; }
  };
  return T;
}
// 沿著寨邊的小東西：低矮的繩欄、掛著晾的網、護舷的草捆、台下的斜撐；泥灘邊放石頭。門口不擺
const lod_ = (p, q) => hyp(q[0] - p[0], q[2] - p[2]) > .5;
function edges(o, T, spec) {
  const s = o.slot, gaps = [...o.F.doors.map(d => [d.x, d.z, 6.5]), ...(spec.gaps || [])]; let idx = 0;
  for (const lp of o.walls || []) { const P = lp.p, N = P.length - 1, per = 4;
    for (let a = 0; a + per <= N; a += per) { idx++; const A0 = P[a], A1 = P[a + per], M0 = P[a + 2];
      const pt = (q, off) => [q.x - s.x - q.nx * off, q.h - s.y, q.z - s.z - q.nz * off], p = pt(A0, .2), q = pt(A1, .2), m = pt(M0, .2);
      if (gaps.some(g => hyp(m[0] - g[0], m[2] - g[1]) < g[2]) || hyp(q[0] - p[0], q[2] - p[2]) > 6) continue;
      const R = A.rnd(idx * 1.37 + o.F.f * 11), roll = R(), cx = m[0], cz = m[2], rel = v => [v[0] - cx, v[1], v[2] - cz];
      if (m[1] < WY + .15) { if (lod_(p, q)) T.at(cx, cz, 0, (b, lod) => { if (lod === 2) return; const e = rel(p), f_ = rel(q); for (const t of [.12, .62]) { const x = e[0] + (f_[0] - e[0]) * t - M0.nx * .12, z = e[2] + (f_[2] - e[2]) * t - M0.nz * .12, top = WY + .24 + .2 * R(); set(b, M.BARK, C.bark, .7 + R() * .5); b.pole([x, -2.1, z], [x + (R() - .5) * .08, top, z], .085, .065, seg(lod, 7, 5, 4), 2); set(b, M.WOOD, [.62, .54, .38]); b.lathe(x, top - .005, z, [[0, 0], [.066, .004], [0, .03]], 7); } }, { r: 2, noSh: true, solid: false }); if (roll < .22) T.at(cx - M0.nx * .9, cz - M0.nz * .9, roll * 9, (b, lod) => A.rocks(b, lod, idx, .8), { y: -1.3, r: 2, noSh: true }); continue; }
      T.at(cx, cz, 0, (b, lod) => {
        const P0 = rel(p), Q0 = rel(q), y = m[1], ox = -M0.nx, oz = -M0.nz;
        if (lod < 2) { set(b, M.WOOD, C.wet, 1.2); const u = [P0[0] - ox * .05, y - .2, P0[2] - oz * .05], v = [Q0[0] - ox * .05, y - .2, Q0[2] - oz * .05]; b.beam([u[0], WY - .25, u[2]], v, .08, .1); b.beam([v[0], WY - .25, v[2]], u, .08, .1); }
        if (roll < .44) {      // 繩欄
          const n = seg(lod, 8, 6, 4); for (const e of [P0, Q0]) { set(b, M.BARK, C.bark, .65 + R() * .5); const h = .72 + R() * .34; b.pole([e[0], y - 1.3, e[2]], [e[0] + (R() - .5) * .08, y + h, e[2] + (R() - .5) * .08], .09, .065, n, 2); }
          A.rope(b, lod, [P0[0], y + .68, P0[2]], [Q0[0], y + .68, Q0[2]], .2, .035); if (roll < .2) A.rope(b, lod, [P0[0], y + .36, P0[2]], [Q0[0], y + .36, Q0[2]], .12, .028);
        } else if (roll < .56 && spec.nets !== false) {      // 晾著的網
          set(b, M.BAMBOO, [.48, .38, .2]); for (const e of [P0, Q0]) b.pole([e[0] + ox * .12, y - 1.2, e[2] + oz * .12], [e[0] + ox * .12, y + 1.25, e[2] + oz * .12], .05, .038, 6, 2);
          if (lod < 2) A.net(b, lod, [P0[0] + ox * .12, y + 1.2, P0[2] + oz * .12], [Q0[0] + ox * .12, y + 1.2, Q0[2] + oz * .12], 1.0, .14, idx);
        } else if (roll < .7) {      // 護舷的草捆，垂在台邊
          if (lod < 2) for (const t of [.25, .75]) { const e = [P0[0] + (Q0[0] - P0[0]) * t + ox * .16, y - .48, P0[2] + (Q0[2] - P0[2]) * t + oz * .16]; set(b, M.STRAW, [.55, .42, .2], .8 + R() * .5); b.pole([e[0], e[1] - .3, e[2]], [e[0], e[1] + .24, e[2]], .15, .13, 8, 3); A.rope(b, lod, [e[0], e[1] + .24, e[2]], [e[0] - ox * .2, y + .03, e[2] - oz * .2], 0, .02); }
        } else if (roll < .8) { const e = [(P0[0] + Q0[0]) / 2 - ox * .65, (P0[2] + Q0[2]) / 2 - oz * .65]; A.coil(b, lod, e[0], y, e[1], .36); }
      }, { r: 3, noSh: roll >= .44 });
    }
  }
}
// 台面上的補丁：新舊不一的板、翹起來的一條、鐵釘（貼地，不擋路）
function patches(o, T) {
  o.F.halls.forEach((h, i) => { if (h.h < -.2) return; const R = A.rnd(i * 5.1 + o.F.f * 3);
    for (let k = 0; k < Math.round(h.r * .75); k++) { const a = R() * TAU, d = (.25 + .65 * R()) * h.r, x = h.x + sin(a) * d, z = h.z + cos(a) * d, yaw = (R() - .5) * .18; T.at(x, z, yaw, (b, lod) => { if (lod === 2) return; const n = 1 + (R() * 3 | 0), tone = .55 + R() * .8;
      for (let j = 0; j < n; j++) { set(b, M.PLANK, [.36, .28, .2], tone * (.85 + R() * .3)); const L = 1.0 + R() * 1.6, zz = j * .27; b.box((R() - .5) * .2, -.035, zz, L, .05 + (R() < .15 ? .012 : 0), .245, {}); if (lod === 0) { set(b, M.IRON, C.iron, 1.3); for (const s of [-1, 1]) b.box(s * (L / 2 - .09), .012, zz, .04, .012, .04, {}); } } }, { y: h.h, r: 2, noSh: true }); } });
}

// 台面上的東西：盤好的纜、攤開晾的網、草蓆上的魚簍、掀著的艙口（看得到底下的水）、斜放的槳。都貼著地、不擋人，擺在靠邊的地方；
// 台外幾頂補過的布棚撐在樁上，讓邊上有高低
function dress(o, T) {
  const taken = [...(o.F.ways || []).flatMap(w => w.p.map(q => [q[0], q[1], 3.4])), ...o.F.doors.map(d => [d.x, d.z, 6]), ...o.F.lamps.map(l => [l.x, l.z, 2.6]), ...((XX.shuizhai.winch[o.F.f] || []).map(q => [q.x, q.z, 2.2])), ...((XX.shuizhai.crew[o.F.f] || []).map(q => [q.x, q.z, 1.8])), ...((XX.shuizhai.posts[o.F.f] || []).map(q => [q.x, q.z, 2.6]))];
  o.F.halls.forEach((h, i) => { if (h.h < -.2 || h.r < 7) return; const R = A.rnd(i * 9.7 + o.F.f * 5.3), n = Math.round(h.r * 1.15);
    for (let k = 0; k < n; k++) { const a = (k + .2 + R() * .6) / n * TAU, d = h.r - .9 - R() * R() * h.r * .3, x = h.x + sin(a) * d, z = h.z + cos(a) * d, kind = (k + i) % 5, yaw = R() * TAU;
      if (o.d(x, z) > -.45 || taken.some(q => hyp(x - q[0], z - q[1]) < q[2])) continue;
      T.at(x, z, yaw, (b, lod) => { if (lod === 2) return;
        if (kind === 0) { A.coil(b, lod, 0, 0, 0, .34 + R() * .12); A.rope(b, lod, [.3, .03, 0], [1.1, .03, .5], 0, .025); }
        else if (kind === 1) { A.net(b, lod, [-.9, .05, -.4], [.9, .05, -.4], .02, 0, i + k); A.net(b, lod, [-.9, .04, .25], [.9, .04, .35], .02, 0, i + k + 3); set(b, M.WOOD, C.old); for (let j = 0; j < 5; j++) b.box(-.8 + j * .4, 0, -.42, .09, .07, .09, { ch: .02 }); }
        else if (kind === 2) { set(b, M.MATTING, C.mat, .8 + R() * .5); b.box(0, -.01, 0, 1.3, .03, .9, {}); for (let j = 0; j < 6; j++) { set(b, M.CERAMIC, [.50, .56, .60]); const fx = (R() - .5) * 1.0, fz = (R() - .5) * .6; b.lathe(fx, .02, fz, [[0, 0], [.045, .012], [0, .025]], 6, 1, 3.2); } }
        else if (kind === 3) { set(b, M.DARK, [.012, .028, .036]); b.box(0, .006, 0, .8, .008, .62, {}); set(b, M.WOOD, C.dark, 1.2); for (const s of [-1, 1]) { b.box(s * .46, 0, 0, .1, .07, .82, {}); b.box(0, 0, s * .36, .82, .07, .1, {}); } set(b, M.PLANK, C.old, .9); for (let j = 0; j < 3; j++) b.box(.82 + j * .04, .0, -.2 + j * .2, .5, .045, .18, {}); }
        else { set(b, M.WOOD, C.old, .8 + R() * .4); b.pole([-1.1, .05, 0], [.8, .05, .12], .032, .03, 6); b.beam([.8, .05, .12], [1.45, .05, .16], .2, .035); A.coil(b, lod, -.7, 0, .35, .2); } }, { y: h.h, r: 2, noSh: true, solid: false }); }
    for (let k = 0; k < 3; k++) { const a = (k + .5 + R() * .5) * TAU / 3 + i, d = h.r + 2.1, x = h.x + sin(a) * d, z = h.z + cos(a) * d; if (o.d(x, z) < 1.3 || taken.some(q => hyp(x - q[0], z - q[1]) < q[2] + 1.5)) continue;
      T.at(x, z, a + PI, (b, lod) => { const H1 = 2.5 + R() * .5, H0 = 1.9; set(b, M.BARK, C.bark, .75); for (const [px, pz, top] of [[-1.3, -.7, H1], [1.3, -.7, H1 - .15], [-1.3, .8, H0], [1.3, .8, H0 + .1]]) b.pole([px, -2.2 + h.h * -1, pz], [px, top, pz], .085, .06, seg(lod, 8, 6, 4), 2);
        set(b, M.MATTING, C.mat, .8 + R() * .5); b.sheet((u, v) => [-1.55 + u * 3.1, H1 - .02 - v * .6 - sin(u * PI) * .14 * v + sin(u * 13) * .02, -.85 + v * 1.85], seg(lod, 8, 5, 2), seg(lod, 4, 3, 1), 3, 2);
        if (lod < 2) { set(b, M.CLOTH, C.patch, .9); b.sheet((u, v) => [-.9 + u * .8, H1 + .015 - (.2 + v * .3) * .6 - sin((.21 + u * .26) * PI) * .14 * (.2 + v * .3), -.85 + (.2 + v * .3) * 1.85], 3, 3, 1, 1); set(b, M.WOOD, C.dark); b.beam([-1.4, .3, -.7], [1.4, .3, -.7], .08, .09); A.net(b, lod, [-1.3, 1.7, -.72], [1.3, 1.6, -.72], 1.1, .18, i + k); set(b, M.PLANK, C.old); b.box(0, -.12, 0, 2.9, .09, 1.7, {}); A.jar(b, lod, -.8, -.03, .2, .9, .4); A.basket(b, lod, .7, -.03, .1, 1, true); A.lantern(b, lod, 1.3, H0 - .3, .85, .8); } }, { r: 3 }); }
  });
}

// ================= 第 1 層：蘆葦灣 =================
function floor1(o) {
  const T = kit(o), lamp = T.lamp;
  edges(o, T, {}); patches(o, T); dress(o, T);
  // A1 柳蔭淺灣：垂柳、石頭、繫纜樁、滄溟散人的舊小舟
  for (const [a, sd, lean, e] of [[-1.95, 5, 1.5, 3.2], [2.55, 12, -1.3, 3.5]]) { const [x, z] = T.out(0, a, 2.6, e); T.at(x, z, sd < 8 ? .4 : -.2, (b, lod) => A.willow(b, lod, sd, lean), { y: -.55, r: 6 }); T.at(x + 1, z + .8, sd, (b, lod) => A.rocks(b, lod, sd, 1.3), { y: -1.15, r: 2 }); }
  for (const [a, e] of [[-2.7, 1.2], [1.7, 1.4], [-1.2, 1.3]]) { const [x, z] = T.out(0, a, 1.1, e); T.at(x, z, a, (b, lod) => { A.stake(b, lod, 0, 0, -2.2, .7, .17, .5, false); if (lod < 2) { set(b, M.CLOTH, C.rope, .9); b.lathe(0, .35, 0, [[.18, 0], [.21, .06], [.18, .12], [.21, .18], [.18, .24]], 8); A.rope(b, lod, [0, .45, 0], [-sin(a) * 1.4, -.9, -cos(a) * 1.4], .18, .03); } }, { r: 2 }); }
  { const [x, z] = [8.6, -51]; T.at(x, z, bow(-.45, 1), (b, lod) => { A.hull(b, lod, 3.6, 1.25, .5, { sd: 8 }); if (lod < 2) { set(b, M.BAMBOO, [.55, .45, .22]); b.pole([-.5, .75, 0], [1.6, 1.7, -1.4], .022, .006, 5); set(b, M.CLOTH, [.55, .55, .55]); b.beam([1.6, 1.7, -1.4], [1.62, .05, -1.42], .005, .005); set(b, M.BAMBOO, [.68, .52, .2]); b.lathe(-1.0, .14, .22, [[0, 0], [.11, .03], [.13, .13], [.06, .21], [.085, .28], [.04, .36], [0, .37]], 10); } }, { y: WY, r: 3 }); }
  // A2 蘆葦淺灘：半沉的舊船、舊魚梁的樁排
  { const [x, z] = T.out(1, 1.75, 3.4, 4.6); T.at(x, z, bow(.25, 1), (b, lod) => { b.push(0, -.62, 0, 0, .14, .16); A.hull(b, lod, 7.6, 2.3, 1.05, { sd: 31 }); set(b, M.BARK, C.dark, 1.1); b.pole([-.6, 0, 0], [-.2, 3.1, .3], .11, .08, 7); if (lod < 2) { A.sail(b, lod, .2, .9, .25, 1.7, 1.8, 13, .3); for (let i = 0; i < 5; i++) { set(b, M.WOOD, C.dark); b.beam([-1.8 + i * .9, .1, -.9], [-1.75 + i * .9, 1.2 + .2 * (i % 2), -1.1], .09, .09); } } b.pop(); }, { y: WY, r: 6 }); }
  for (const [x0, z0, x1, z1, sd] of [[-17, -31, -13.5, -36.5, 3], [15.5, -33.5, 9, -39, 4], [-37, -5, -34, -12, 5]]) T.at((x0 + x1) / 2, (z0 + z1) / 2, 0, (b, lod) => { const R = A.rnd(sd), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, n = lod === 2 ? 6 : 14; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = x0 + (x1 - x0) * t - cx, z = z0 + (z1 - z0) * t - cz; if (o.d(x + cx, z + cz) < .6) continue; A.stake(b, lod, x + (R() - .5) * .3, z + (R() - .5) * .3, -2.1, -.55 + R() * .85, .08 + R() * .04, R(), false); } if (lod < 2) A.net(b, lod, [x0 - cx, -.45, z0 - cz], [x1 - cx, -.5, z1 - cz], .7, .2, sd); }, { r: 5 });
  // A3w 蘆葦深處：水鳥窩、蒼鷺、枯木
  { const [x, z] = T.out(2, -1.45, 1.3, 1.5); T.at(x, z, 1.2, (b, lod) => { A.stake(b, lod, 0, 0, -2.2, -.35, .3, .3, false); b.push(0, -.33, 0, 0); A.nest(b, lod, 6); b.pop(); set(b, M.BARK, C.dark); b.pole([.9, -1.6, .4], [1.8, .15, .9], .14, .08, 7); b.pole([1.55, -.3, .75], [1.5, .55, .3], .06, .02, 5); }, { r: 3 }); T.at(x + .5, z + 2.2, 2.2, (b, lod) => A.heron(b, lod), { y: -1.32, r: 2, noSh: false }); }
  { const [x, z] = T.out(2, -2.5, 2.2, 3); T.at(x, z, .5, (b, lod) => A.willow(b, lod, 19, .9), { y: -1.4, r: 6 }); }
  // A3e 浮橋哨：矮哨樓、哨屋、靠著的船
  { const [x, z] = T.out(3, 1.05, 2.6, 3.0); const h = o.F.halls[3]; T.at(x, z, face(x, z, h.x, h.z) + PI, (b, lod) => A.tower(b, lod, 3.6, { sd: 8, foot: 1.25 }), { r: 7 }); lamp(x, 4.9, z, 7, .7); T.at(x, z, 0, (b, lod) => A.lantern(b, lod, 0, 5.05, 0, 1.2, true), { r: 2 }); }
  { const [x, z] = T.out(3, 2.2, 3.0, 4.2), h = o.F.halls[3]; T.at(x, z, face(x, z, h.x, h.z), (b, lod) => A.hut(b, lod, { w: 4.4, d: 3.2, sd: 3, fl: .25 }), { r: 6 }); lamp(x - 2, 1.4, z + 2, 5, .55); }
  for (const [x, z, dx, dz, sd] of [[18.5, -10, 1, 1.3, 6], [36.8, -3.5, 0, 1, 14], [10, -6, 1, 1.25, 7]]) if (o.d(x, z) > 1.0) T.at(x, z, bow(dx, dz), (b, lod) => A.sampan(b, lod, sd), { y: WY, r: 4 });
  for (const [a, e] of [[.35, 1.3], [1.55, 1.3]]) { const [x, z] = T.out(3, a, 1.1, e); T.at(x, z, a, (b, lod) => { A.stake(b, lod, -.5, 0, -2.2, -.02, .14, .4, false); A.stake(b, lod, .6, .1, -2.2, -.02, .14, .7, false); set(b, M.PLANK, C.old); b.box(.05, -.08, .05, 1.8, .09, 1.0, {}); A.barrel(b, lod, -.45, 0, 0, 1); A.jar(b, lod, .2, 0, .15, 1.1, .8); A.basket(b, lod, .7, 0, -.1, .9, true); }, { r: 2.5 }); }
  // A4 水柵台：水門兩邊的寨柵、門柱、燈串、寨旗；門後的寨屋與箭樓剪影
  for (const s of [-1, 1]) { T.at(s * 13, 42, 0, (b, lod) => A.palisade(b, lod, [[s * -7.9, .2], [s * -1, .1], [s * 5, -1.2], [s * 9.5, -5.5]], 2.5, 40 + s), { r: 11 });
    T.at(s * 5.35, 42, 0, (b, lod) => { A.stake(b, lod, 0, 0, -2.2, 5.0, .3, .5, false); set(b, M.CLOTH, C.rope, .85); if (lod < 2) for (const y of [.6, 3.9]) b.lathe(0, y, 0, [[.31, 0], [.36, .08], [.31, .16], [.36, .24], [.31, .32]], 10); }, { r: 5 });
    T.at(s * 9.4, 42.6, s < 0 ? 0 : PI, (b, lod) => A.banner(b, lod, 5.2, 1.1, 2.0, C.red, 7 + s), { r: 4 }); }
  T.at(0, 42, 0, (b, lod) => { set(b, M.BARK, C.bark, .75); b.pole([-5.9, 4.6, 0], [5.9, 4.62, 0], .2, .17, seg(lod, 9, 7, 5), 3); set(b, M.WOOD, C.dark); b.beam([-5.4, 4.2, 0], [5.4, 4.2, 0], .12, .14); for (const x of [-4.2, -2.6, 2.6, 4.2]) b.beam([x, 4.2, 0], [x, 4.6, 0], .1, .1);
    set(b, M.THATCH, C.thatch); for (const s of [1, -1]) b.sheet((u, v) => [-3.0 + u * 6.0, 5.55 - v * .75 - sin(u * PI) * .06, s * v * .95], seg(lod, 9, 6, 3), 2, 6, 1.2); set(b, M.BARK, C.dark); b.pole([-3.1, 5.6, 0], [3.1, 5.6, 0], .08, .08, 6, 3); for (const x of [-2.6, 2.6]) b.beam([x, 4.7, 0], [x, 5.55, 0], .1, .1);
    A.lantern(b, lod, -3.4, 3.7, 0, 1.25, true); A.lantern(b, lod, 3.4, 3.7, 0, 1.25, true); }, { r: 8 });
  lamp(-3.4, 3.7, 41.7, 8, .8, [1, .46, .2]); lamp(3.4, 3.7, 41.7, 8, .8, [1, .46, .2]);
  for (const [x, z, w, sd] of [[-13, 51, 5.2, 11], [12.5, 53, 4.4, 12]]) { T.at(x, z, face(x, z, 0, 26), (b, lod) => A.hut(b, lod, { w, d: 3.4, sd, fl: .4 }), { r: 6 }); lamp(x, 1.5, z - 2.6, 6, .5); }
  for (const [x, z, H, sd] of [[-24, 47, 6.4, 5], [25, 41, 5.6, 6]]) { T.at(x, z, face(x, z, 0, 26) + PI, (b, lod) => A.tower(b, lod, H, { sd }), { r: 8 }); T.at(x, z, 0, (b, lod) => A.lantern(b, lod, 0, H + 1.7, 0, 1.4), { r: 2 }); lamp(x, H + 1.6, z, 7, .6); }
  // A4 兩側的台外：冒出來的木樁群、繫著的船
  for (const [x, z, dx, dz, sd] of [[-19.5, 27, 0, 1, 22], [18.5, 30, .25, 1, 23]]) if (o.d(x, z) > 1.0) T.at(x, z, bow(dx, dz), (b, lod) => A.sampan(b, lod, sd), { y: WY, r: 4 });
  // AS 漁寮：高腳屋、魚架、網架、蓑衣、火上的薑湯鍋
  { const h = o.F.halls[5], [x, z] = T.out(5, -PI / 2, 3.1, 3.4); T.at(x, z, face(x, z, h.x, h.z), (b, lod) => A.hut(b, lod, { w: 5.2, d: 3.6, sd: 27, fl: .12 }), { r: 7 }); lamp(x + 2.6, 1.6, z, 5, .5);
    const [x2, z2] = T.out(5, -.35, 1.3, 1.6); T.at(x2, z2, -.35, (b, lod) => { for (const s of [-1.3, 1.3]) A.stake(b, lod, s, 0, -2.2, -.05, .12, .4, false); set(b, M.PLANK, C.old); b.box(0, -.09, 0, 3.4, .08, 1.1, {}); A.fishRack(b, lod, 2.6, 9); }, { r: 3 });
    const [x3, z3] = T.out(5, -2.75, 1.3, 1.6); T.at(x3, z3, -2.75, (b, lod) => { for (const s of [-1.4, 1.4]) A.stake(b, lod, s, 0, -2.2, -.05, .12, .6, false); set(b, M.PLANK, C.old); b.box(0, -.09, 0, 3.6, .08, 1.2, {}); A.netRack(b, lod, 2.6, 1.7, 14); }, { r: 3 });
    for (const [a, k] of [[-2.1, 0], [-1.05, 1]]) { const px = h.x + sin(a) * (h.r - .55), pz = h.z + cos(a) * (h.r - .55); T.at(px, pz, a + PI, (b, lod) => { if (k) { A.raincoat(b, lod); A.basket(b, lod, .6, 0, .1, .9, true); } else { A.jar(b, lod, 0, 0, 0, 1, .7); A.jar(b, lod, .55, 0, .15, .75, .2); A.stool(b, lod, -.55, 0, .2); } }, { r: 2 }); }
    T.at(-35, 28, 0, (b, lod) => { set(b, M.IRON, C.iron, 1.1); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .7; b.beam([cos(a) * .75, 0, sin(a) * .75], [0, 2.1, 0], .045, .045); } b.beam([0, 2.1, 0], [0, 1.72, 0], .012, .012); b.lathe(0, 1.36, 0, [[0, 0], [.2, .02], [.29, .16], [.27, .3], [.29, .32], [.25, .32], [.23, .22], [0, .2]], seg(lod, 16, 10, 6)); set(b, M.CERAMIC, [.7, .46, .18]); b.lathe(0, 1.62, 0, [[0, .0], [.245, 0], [0, .004]], 14); }, { r: 2 }); }
  // 遠一點的剪影：水上的樁、漁船、蘆洲
  for (const [x, z, sd] of [[42, -20, 41], [-44, -22, 42], [-44, 44, 43], [40, 26, 44]]) if (o.d(x, z) > 3) T.at(x, z, sd, (b, lod) => { A.sampan(b, lod, sd); set(b, M.BARK, C.dark); b.pole([-.2, 0, 0], [-.2, 3.4, 0], .07, .045, 6); if (lod < 2) A.sail(b, lod, .2, .9, 0, 1.7, 2.3, sd, .3); }, { y: WY, r: 5 });
}

// ================= 第 2 層：水寨 =================
function floor2(o) {
  const T = kit(o), lamp = T.lamp, H2 = o.F.halls;
  edges(o, T, { gaps: [[38.2, -4, 3.2], [33.2, -13, 3.2], [33.2, 5, 3.2], [-10, 47, 2], [10, 47, 2], [0, 52.5, 5]] }); patches(o, T); dress(o, T);
  const faceTo = (x, z, i) => face(x, z, H2[i].x, H2[i].z);
  // B1 水門內：高門樓、兩邊寨柵、回頭看得到的船
  for (const s of [-1, 1]) { T.at(s * 12.5, -40.5, 0, (b, lod) => A.palisade(b, lod, [[s * -7, .4], [s * 0, .3], [s * 5.5, -1], [s * 8.5, -6]], 2.6, 51 + s), { r: 11 });
    T.at(s * 4.7, -38.6, 0, (b, lod) => { A.stake(b, lod, 0, 0, -2.2, 4.6, .27, .3 + s * .2, false); if (lod < 2) { set(b, M.CLOTH, C.rope, .85); b.lathe(0, 2.9, 0, [[.28, 0], [.33, .09], [.28, .18]], 10); } A.lantern(b, lod, -s * .5, 2.85, 0, 1.15, true); set(b, M.WOOD, C.dark); b.beam([0, 3.2, 0], [-s * .62, 3.2, 0], .07, .08); }, { r: 5 });
    lamp(s * 4.1, 2.9, -38.6, 6, .65, [1, .46, .2]); T.at(s * 6.2, -38.9, s < 0 ? 0 : PI, (b, lod) => A.banner(b, lod, 4.6, .9, 1.7, C.red, 9 + s), { r: 4 }); }
  T.at(0, -38.6, 0, (b, lod) => { set(b, M.BARK, C.bark, .75); b.pole([-5.2, 4.3, 0], [5.2, 4.3, 0], .18, .16, seg(lod, 9, 7, 5), 3); set(b, M.THATCH, C.thatch); for (const s of [1, -1]) b.sheet((u, v) => [-2.6 + u * 5.2, 5.15 - v * .7, s * v * .85], seg(lod, 8, 5, 3), 2, 5, 1.1); set(b, M.BARK, C.dark); b.pole([-2.7, 5.2, 0], [2.7, 5.2, 0], .07, .07, 6, 3); for (const x of [-2.2, 2.2]) b.beam([x, 4.3, 0], [x, 5.15, 0], .09, .09); }, { r: 7 });
  // B2 曬網場：網架、酒罈、木桶、兩間寨屋
  for (const [a, sd] of [[-1.75, 3], [1.75, 4], [-2.3, 5]]) { const [x, z] = T.out(1, a, 1.5, 1.7); T.at(x, z, a + PI / 2, (b, lod) => { for (const s of [-1.6, 1.6]) A.stake(b, lod, s, .45, -2.2, -.04, .12, .5, false); for (const s of [-1.6, 1.6]) A.stake(b, lod, s, -.45, -2.2, -.04, .12, .3, false); set(b, M.PLANK, C.old); b.box(0, -.09, 0, 3.9, .08, 1.3, {}); A.netRack(b, lod, 3.0, 2.0, sd); }, { r: 3.5 }); }
  for (const [a, k] of [[-1.2, 0], [1.25, 1], [2.3, 2], [-2.75, 3]]) { const h = H2[1], x = h.x + sin(a) * (h.r - .7), z = h.z + cos(a) * (h.r - .7); T.at(x, z, a + PI, (b, lod) => {
      if (k === 0) { A.jar(b, lod, 0, 0, 0, 1.25, .8); A.jar(b, lod, .75, 0, -.12, .95, .3); A.jar(b, lod, .34, 0, .5, .8, .6); }
      else if (k === 1) { A.barrel(b, lod, 0, 0, 0, 1.1); A.barrel(b, lod, .76, 0, .06, .85); A.basket(b, lod, -.7, 0, .2, 1, true); A.coil(b, lod, .4, 0, .7, .3); }
      else if (k === 2) { A.sack(b, lod, 0, 0, 0, 1.1, .4); A.sack(b, lod, .6, 0, .15, .9, .9); A.sack(b, lod, .28, .52, .05, .75, .6); A.raincoat(b, lod); }
      else { set(b, M.PLANK, C.old); b.box(0, .5, 0, 1.3, .08, .8, {}); set(b, M.WOOD, C.dark); for (const [dx, dz] of [[-.55, -.3], [.55, -.3], [-.55, .3], [.55, .3]]) b.beam([dx, 0, dz], [dx * .9, .5, dz * .9], .08, .08); A.jar(b, lod, -.3, .58, 0, .5, .9); for (const [dx, dz] of [[.15, .1], [.4, -.15], [.05, -.22]]) { set(b, M.CERAMIC, [.6, .56, .5]); b.lathe(dx, .58, dz, [[0, 0], [.05, 0], [.085, .05], [.07, .05], [0, .03]], 9); } A.stool(b, lod, -.95, 0, .1); A.stool(b, lod, .9, 0, -.35); } }, { r: 2 }); }
  for (const [x, z, w, sd] of [[-20, -31, 5.0, 61], [20.5, -30, 4.6, 62]]) { T.at(x, z, faceTo(x, z, 1), (b, lod) => A.hut(b, lod, { w, d: 3.4, sd, fl: .35 }), { r: 6 }); lamp(x - Math.sign(x) * 2.6, 1.6, z + 1.4, 6, .55); }
  // 燈串：曬網場兩邊
  for (const [x0, z0, x1, z1, n] of [[-13.6, -30, -13.8, -18, 5], [13.6, -30, 13.8, -19, 5]]) T.at((x0 + x1) / 2, (z0 + z1) / 2, 0, (b, lod) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const [x, z] of [[x0, z0], [x1, z1]]) A.stake(b, lod, x - cx, z - cz, -2.2, 3.6, .11, .6, false); A.lanternLine(b, lod, [x0 - cx, 3.5, z0 - cz], [x1 - cx, 3.5, z1 - cz], lod === 2 ? 0 : n, .55); }, { r: 8 });
  lamp(-13.4, 2.8, -24, 8, .7); lamp(13.4, 2.8, -24, 8, .7);
  // B3w 西箭樓：樓外寨柵、魚架
  T.at(-42.5, -4, 0, (b, lod) => A.palisade(b, lod, [[2, -12], [-.5, -5], [-.5, 5], [2, 12]], 2.7, 71), { r: 13 });
  { const [x, z] = T.out(2, -.55, 1.4, 1.8); T.at(x, z, -.55, (b, lod) => { for (const s of [-1.3, 1.3]) A.stake(b, lod, s, 0, -2.2, -.05, .12, .4, false); set(b, M.PLANK, C.old); b.box(0, -.09, 0, 3.4, .08, 1.0, {}); A.fishRack(b, lod, 2.6, 33); }, { r: 3 }); }
  // B3e 高腳倉：敞著門，裡面一包一包疊好的冬衣、架上一排排小棉鞋
  T.at(44.6, -4, -PI / 2, (b, lod) => { A.hut(b, lod, { w: 10, d: 5.4, h: 2.5, fl: .5, sd: 81, open: true }); const R = A.rnd(83);
    for (const [x, y, z, s, k] of [[-3.7, .58, -1.3, 1.1, .7], [-2.45, .58, -1.45, 1.0, .2], [-3.1, 1.28, -1.4, .95, .5], [3.55, .58, -1.35, 1.15, .4], [2.3, .58, -1.5, .95, .9], [3.0, 1.34, -1.4, 1.0, .1], [.2, .58, -1.7, 1.05, .6], [-3.9, .58, .5, .9, .3]]) { b.push(x, y, z, (R() - .5) * .5); A.bale(b, lod, s, k); b.pop(); }
    if (lod < 2) { set(b, M.WOOD, C.old); for (const y of [1.15, 1.65]) b.box(-.95, y, -2.3, 1.9, .06, .5, {}); for (const x of [-1.9, 0]) b.box(x, .58, -2.3, .08, 1.5, .5, {}); for (let i = 0; i < 6; i++) A.shoes(b, lod, -1.7 + i * .3, i % 2 ? 1.21 : 1.71, -2.22 + R() * .08, (R() - .5) * .5, i % 3 === 0 ? [.20, .30, .50] : i % 3 === 1 ? [.66, .16, .11] : [.30, .24, .18]);
      A.shoes(b, lod, 1.4, .58, .9, .7); A.shoes(b, lod, 1.75, .58, .65, -.4, [.2, .3, .5]); A.basket(b, lod, 4.3, .58, .8, 1.1, false); A.jar(b, lod, 4.4, .58, -.2, 1.2, .2); }
    // 門前的木梯與兩盞燈
    for (let i = 0; i < 4; i++) { set(b, M.PLANK, C.old, .9); b.box(1.9, .36 - i * .28, 2.85 + i * .34, 1.4, .09, .34, {}); } set(b, M.WOOD, C.dark); for (const x of [1.15, 2.65]) b.beam([x, .5, 2.7], [x, -.7, 3.9], .09, .14);
    A.lantern(b, lod, -4.3, 2.35, 2.95, 1.15); A.lantern(b, lod, 4.3, 2.35, 2.95, 1.15); A.lantern(b, lod, -.4, 2.55, 1.2, .9); }, { r: 9 });
  lamp(41.6, 2.4, -8.4, 7, .8); lamp(41.6, 2.4, .4, 7, .8); lamp(43.4, 2.2, -3.6, 5, .9, [1, .66, .34], .2);
  T.at(48, -4, 0, (b, lod) => A.palisade(b, lod, [[-3, -13], [1.5, -7], [1.5, 7], [-3, 13]], 2.8, 72), { r: 14 });
  { const [x, z] = T.out(3, 2.55, 2.4, 3.4); T.at(x, z, faceTo(x, z, 3), (b, lod) => A.hut(b, lod, { w: 3.6, d: 2.8, sd: 85, fl: .3 }), { r: 5 }); }
  // B4 聚義台：虎皮大椅的高臺、寨旗、燈串、兩旁的大屋
  { const x = -10.4, z = 23.8, yaw = faceTo(x, z, 4);      /* 緊挨著台子北緣：一進聚義台就看得見那張虎皮大椅 */ T.at(x, z, yaw, (b, lod) => { for (const [px, pz] of [[-2.4, -1.6], [0, -1.6], [2.4, -1.6], [-2.4, 1.2], [0, 1.2], [2.4, 1.2]]) A.stake(b, lod, px, pz, -2.6, .5, .15, .4, false); const R = A.rnd(90);
      for (let px = -2.8; px < 2.79; px += .4) { set(b, M.PLANK, C.old, .6 + R() * .45); b.box(px + .2, .5, -.2, .375, .1, 3.6, {}); } set(b, M.PLANK, C.wood); for (const [h, dz] of [[.22, 1.85], [-.05, 2.2]]) b.box(0, h, dz, 2.6, .12, .38, {}); set(b, M.WOOD, C.dark, 1.2); b.beam([-2.9, .42, 1.6], [2.9, .42, 1.6], .14, .2);
      b.push(0, .6, -.5, 0); A.throne(b, lod); b.pop(); A.jar(b, lod, 1.7, .6, -.3, 1.1, .9); A.jar(b, lod, 2.25, .6, .2, .8, .2);
      // 兩個火盆架（暗一點的炭光）
      for (const s of [-1, 1]) { set(b, M.IRON, C.iron); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.beam([s * 1.55 + cos(a) * .25, .6, .7 + sin(a) * .25], [s * 1.55, 1.35, .7], .035, .035); } b.lathe(s * 1.55, 1.3, .7, [[0, 0], [.2, .04], [.26, .18], [.22, .18], [0, .1]], seg(lod, 12, 8, 6)); b.mat(M.GLOW, [1, .5, .12], .9).aux(0); b.lathe(s * 1.55, 1.42, .7, [[.14, 0], [.08, .14], [0, .34]], 7); }
      set(b, M.MATTING, C.mat, .9); b.sheet((u, v) => [-2.9 + u * 5.8, 3.5 + sin(u * PI) * .08 - v * .75 + .6, -2.0 + v * 1.35 + sin(u * 11) * .03], seg(lod, 10, 6, 3), 3, 5.8, 1.5); set(b, M.BARK, C.bark, .75); for (const px of [-2.9, 2.9]) { b.pole([px, .5, -2.0], [px, 4.2, -2.0], .12, .1, 7); b.pole([px, .5, -.65], [px, 3.4, -.65], .1, .08, 7); } b.pole([-3.0, 4.12, -2.0], [3.0, 4.12, -2.0], .08, .08, 6, 3); b.pole([-3.0, 3.36, -.65], [3.0, 3.36, -.65], .07, .07, 6, 3); A.lantern(b, lod, -2.9, 2.6, -.35, 1.2, true); A.lantern(b, lod, 2.9, 2.6, -.35, 1.2, true); }, { r: 7 });
    lamp(x + 2, 2.6, z - 1, 9, .9, [1, .50, .22], .36); }
  for (const [x, z, sd, yaw] of [[-15, 25.4, 3, .9], [-6.6, 27.6, 5, .2], [-17.6, 6.5, 6, 1.5], [17.6, 6.5, 8, -1.5], [13.6, 24.6, 9, -.6]]) if (o.d(x, z) > .8) T.at(x, z, yaw, (b, lod) => A.banner(b, lod, 5.6, 1.1, 2.4, sd % 2 ? C.red : [.16, .15, .14], sd), { r: 4 });
  for (const [x, z, w, sd] of [[22.5, 17, 6.4, 91], [-23.5, 11, 5.2, 92]]) { T.at(x, z, faceTo(x, z, 4), (b, lod) => A.hut(b, lod, { w, d: 4, h: 2.4, sd, fl: .5 }), { r: 8 }); lamp(x - Math.sign(x) * 3, 2.0, z - 1.6, 7, .65); }
  T.at(18.5, 14, 0, (b, lod) => { for (const [x, z] of [[-.3, -6], [1.3, 7]]) A.stake(b, lod, x, z, -2.2, 3.8, .12, .5, false); A.lanternLine(b, lod, [-.3, 3.7, -6], [1.3, 3.7, 7], lod === 2 ? 0 : 6, .7); }, { r: 9 }); lamp(18.6, 3, 14, 9, .75);
  for (const s of [-1, 1]) T.at(s * 11, 27.5, 0, (b, lod) => A.palisade(b, lod, [[s * -5.6, -1.4], [s * .5, -1.2], [s * 6.5, -5]], 2.3, 93 + s), { r: 9 });
  for (const s of [-1, 1]) T.at(s * 5.3, 26, 0, (b, lod) => { A.stake(b, lod, 0, 0, -2.2, 4.4, .3, .5, false); set(b, M.WOOD, C.dark, 1.2); b.beam([0, 3.9, 0], [0, 3.92, -.75], .08, .09); b.beam([0, 3.35, -.1], [0, 3.86, -.55], .05, .05); A.lantern(b, lod, 0, 3.45, -.72, 1.1, true); if (lod < 2) { set(b, M.CLOTH, C.rope, .85); for (const y of [.7, 3.4]) b.lathe(0, y, 0, [[.31, 0], [.36, .09], [.31, .18]], 10); } }, { r: 4 });
  lamp(-5.3, 3.5, 25, 6, .55, [1, .46, .2]); lamp(5.3, 3.5, 25, 6, .55, [1, .46, .2]);
  // B5 東灣：貨船、跳板、岸樁、蘆洲
  T.at(0, 54.0, 0, (b, lod) => { for (const x of [-7.6, -5.2, 5.0, 7.4]) A.stake(b, lod, x, 0, -2.2, .25 + .2 * sin(x), .14, .5, false); if (lod < 2) for (const x of [-6.4, 6.2]) A.rope(b, lod, [x - 1.2, .25, 0], [x * 1.18, .5, 1.6], .35, .045); }, { r: 9 });
  for (const s of [-1, 1]) { T.at(s * 18.5, 40, 0, (b, lod) => A.palisade(b, lod, [[s * -1.8, -8], [s * .6, 0], [s * -.6, 8], [s * -4, 13]], 2.4, 95 + s), { r: 14 });
    T.at(s * 16.2, 50, 0, (b, lod) => { A.stake(b, lod, 0, 0, -2.2, 3.4, .16, .5, false); A.lantern(b, lod, 0, 3.75, 0, 1.3); }, { r: 4 }); lamp(s * 16.2, 3.6, 50, 9, .7); }
  lamp(-7.5, 2.3, 57.5, 6, .7);
  // 船上的冬衣要看得見：艙邊兩盞燈照著那一排大包；蹲著的後生腳邊一盞小燈
  lamp(-4.6, 2.4, 54.6, 8, 1.0, [1, .68, .38]); lamp(.8, 2.2, 54.8, 8, .9, [1, .68, .38]);
  T.at(3.3, 46.9, .4, (b, lod) => { if (lod === 2) return; set(b, M.WOOD, C.dark); b.box(0, 0, 0, .22, .04, .22, {}); A.lantern(b, lod, 0, .26, 0, .75); }, { r: 1, noSh: true, solid: false }); lamp(3.3, .8, 46.9, 4.5, .75, [1, .66, .34], .2);
  // 遠處：箭樓剪影、寨屋、泊船
  for (const [x, z, h, sd] of [[-33, 34, 6.5, 7], [34, 32, 7.2, 8]]) { T.at(x, z, face(x, z, 0, 20) + PI, (b, lod) => A.tower(b, lod, h, { sd }), { r: 8 }); T.at(x, z, 0, (b, lod) => A.lantern(b, lod, 0, h + 1.7, 0, 1.4), { r: 2 }); lamp(x, h + 1.6, z, 7, .6); }
  for (const [x, z, w, sd] of [[-41, 17, 5.5, 71], [41, 20, 4.6, 72], [-24, 50, 4.8, 73]]) if (o.d(x, z) > 3) T.at(x, z, face(x, z, 0, 10), (b, lod) => A.hut(b, lod, { w, d: 3.6, sd, fl: .4 }), { r: 6 });
  for (const [x, z, dx, dz, sd] of [[-18, -16, -1, 1, 62], [19, 30, 1, .5, 63], [-19, 34, 0, 1, 64], [15, -44, 1, -.3, 65]]) if (o.d(x, z) > 1.2) T.at(x, z, bow(dx, dz), (b, lod) => A.sampan(b, lod, sd), { y: WY, r: 4 });
}

// ================= 休息燈：露天的風燈（取代石燈） =================
function restLamps(o) {
  for (const l of o.F.lamps) if (l.rest && l.own) { o.at(l.x, l.z, l.yaw || 0, (b, lod) => { if (lod === 3) { b.box(0, 0, 0, .5, 1.6, .5, { skip: 4 }); return; } const n = seg(lod, 9, 7, 5);
      set(b, M.BARK, C.bark, .8); b.pole([0, -.1, 0], [0, 2.05, 0], .09, .065, n, 2); set(b, M.WOOD, C.dark, 1.2); for (let i = 0; i < 4; i++) { const a = i * PI / 2; b.beam([cos(a) * .42, 0, sin(a) * .42], [cos(a) * .06, .5, sin(a) * .06], .07, .09); } b.beam([-.34, 1.98, 0], [.34, 1.98, 0], .06, .07);
      set(b, M.THATCH, [.42, .33, .18]); b.lathe(0, 2.02, 0, [[.34, 0], [.16, .14], [0, .24]], n); b.mat(M.GLOW, [.95, .60, .26], .7).aux(0); b.box(0, 1.34, .16, .24, .36, .24, {}); set(b, M.WOOD, C.dark); for (const x of [-.13, .13]) for (const z of [.03, .29]) b.box(x, 1.31, z, .03, .42, .03, {}); for (const y of [1.29, 1.70]) b.box(0, y, .16, .31, .045, .31, {});
      A.stool(b, lod, -.75, 0, .35); A.jar(b, lod, .6, 0, .15, .6, .9); }, { r: 2.5 });
    o.lamp({ x: l.x, z: l.z, y: 1.55, up: true, R: 8, k: .9, h: .34, c: [1, .62, .28], id: l.id }); (NS.lamps[o.F.f] || []).push([l.x, o.h(l.x, l.z) + 1.55, l.z, .9]); }
}

NS.lamps = NS.lamps || { 1: [], 2: [] };
XX.onReady(function szPlace() {
  const SZ = XX.shuizhai; if (!SZ || !SZ.look || !MD.duns.shuizhai) return;
  looks(SZ);
  MD.floor('shuizhai', 1, { lamps: [{ id: 'cp1', own: true }], build: o => { floor1(o); restLamps(o); } });
  MD.floor('shuizhai', 2, { lamps: [{ id: 'cp2', own: true }, { id: 'cp3', own: true }], build: o => { floor2(o); restLamps(o); } });
}, 'shuizhai:look');
