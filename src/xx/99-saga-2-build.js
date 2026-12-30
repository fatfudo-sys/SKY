// 99-saga-2-build.js — 第二、三章用到的宗門駐地建築：原本空著的山頂平台各有一座主殿與宗門特徵物。
//   （丹霞谷的碧竹丹宗另見 99-rsite-2-dan-*.js）紫雲峰・青雲御劍宗巨劍 / 劍廬洞府・劍林 / 血祭壇・血柱與祭台 / 百獸谷・御靈門圖騰 / 符籙峰・玄清閣八卦陣 /
//   青嵐劍閣・主殿與試劍樁 / 汴河渡口・水寨箭樓 / 試劍台・擂台與看台 / 萬骨洞・骨旗牢籠。
//   與其他建築同一個靜態網格（XX.arch.addBuilder）。人物、勘查點都在平台中央（±16 m），主殿放在後緣。
const XX = window.XX; if (!XX || !XX.arch || !XX.arch.addBuilder || !XX.saga || !XX.qingzhou) return;
const QZ = XX.qingzhou, TAU = Math.PI * 2, FOOT = [];             // FOOT: { x, z, c, s, hw, hd } footprints no story point may stand in
const DEF = {
  qz_ziyun:         { back: -25, name: '青雲御劍宗', tile: [.24, .30, .42], wall: [.42, .44, .50], flag: [.45, .58, .82], w: 9, feat: 'sword', site: 'qingyun', fz: -40, fw: 23, fd: 13.5, more: [[-21.5,-19.5,4.6],[21.5,-19.5,4.6],[14.8,20.4,2.2],[-14.8,20.4,2.2],[28,3,3]] },
  qz_qinglan:       { back: -25, name: '青嵐劍閣', tile: [.22, .36, .38], wall: [.36, .42, .42], flag: [.42, .70, .68], w: 9, feat: 'posts', site: 'qinglan', fz: -40, fw: 23, fd: 13.5, more: [[-21.5,-19.5,4.6],[21.5,-19.5,4.6],[22,-8,4.4],[-23,-5,5]] },
  qz_talisman_peak: { back: -21, name: '玄清符陣閣', tile: [.26, .24, .40], wall: [.42, .43, .52], flag: [.58, .50, .80], w: 7, feat: 'bagua', site: 'xuanqing', fz: -40, fw: 23, fd: 13.5, more: [[-21.5,-19.5,4.6],[21.5,-19.5,4.6],[20,-6,3.4],[-20,-6,3.4]] },
  qz_beast_valley:  { back: -25, name: '御靈門', tile: [.38, .28, .18], wall: [.42, .32, .22], flag: [.80, .58, .30], w: 7, feat: 'totem', site: 'yuling', fz: -40, fw: 23, fd: 13.5, more: [[-21.5,-19.5,4.6],[21.5,-19.5,4.6],[17,-11,2],[-17,-11,2],[21,-3,2],[-21,-3,2]] },
  qz_arena_island:  { back: -21, name: '試劍台', tile: [.30, .26, .24], wall: [.50, .24, .18], flag: [.78, .26, .20], w: 7, feat: 'arena', site: 'sword', fz: -38.5, fw: 23, fd: 13.5 },
  qz_blood_altar:   { back: -22, name: null, tile: [.16, .10, .12], wall: [.26, .10, .10], flag: [.55, .06, .08], w: 6, feat: 'blood' },
  qz_grotto_sword:  { feat: 'grove', flag: [.60, .66, .72] },
  qz_bone_cave:     { feat: 'cages', flag: [.24, .20, .26] },
  qz_east_sea:      { feat: 'towers', flag: [.20, .30, .42] }
};
for (const id in DEF) { const r = QZ.region(id), d = DEF[id]; if (!r || !d.back) continue; const y = (r.spot || r).yaw || 0, s = Math.sin(y), c = Math.cos(y), k = d.fz || d.back; FOOT.push({ x: r.x + k * s, z: r.z + k * c, c, s, hw: d.fw || d.w + 2.2, hd: d.fd || 5.6 }); for (const [lx, lz, q] of d.more || []) FOOT.push({ x: r.x + lx * c + lz * s, z: r.z - lx * s + lz * c, c, s, hw: q, hd: q }); }
XX.saga.blockers.push((x, z) => { for (const f of FOOT) { const dx = x - f.x, dz = z - f.z; if (Math.abs(dx * f.c - dz * f.s) < f.hw && Math.abs(dx * f.s + dz * f.c) < f.hd) return true; } return false; });

XX.arch.addBuilder('sagaSects', function sagaBuild(K) {
  const C = K.C, M = K.M;
  const hall = d => {                                             // five-bay hall, front to +Z
    const w = d.w, H = 4.1;
    K.platform(-w - 1.4, w + 1.4, -4.6, 4.8, .9, { sink: 4 });
    K.stepsBlock(0, 4.98, 0, 4.4, 0, .9, 4, .36);
    K.latticeWalls(K.rectPoly(0, -.6, w - .5, 3), .9, .9 + H, { col: d.wall, skip: k => k === 3 });
    K.style(d.wall, M.WOOD, .03); for (const s of [-1, 1]) K.detail(() => K.box(s * (w + .6) / 2 * 1.0 + s * .9, .9, 2.4, w - 2.6, H, .16), D => D.planks(s * (w + .6) / 2 + s * .9, .9, 2.4, w - 2.6, H, .16, d.wall));
    for (let k = 0; k < 4; k++) { const x = -w + 2 * w * k / 3; K.column(x, .9, 3.9, H + .2, .2, { col: d.wall }); }
    K.style([.30, .20, .13], M.WOOD, .03); K.box(0, .9 + H, 0, 2 * w + .8, .4, 8.2, { bot: 1 });
    K.hipRoof(0, 0, w + 1.9, 5.6, 5.5, 3, { tile: d.tile });
    K.detail(() => { K.style([.30, .20, .13], M.WOOD, .03); K.box(0, .9, -2.6, 3.4, 1, .9); K.style(C.gold, M.GOLD); K.lathe(0, 1.9, -2.6, [[.1, 0], [.34, .12], [.38, .42], [.24, .6], [.28, .68]], 8); }, D => D.hallIn(w, d.wall, d.flag));
    K.colBox(0, -3.6, w - .4, .2, 0, 0, 5); for (const s of [-1, 1]) { K.colBox(s * (w - .5), -.6, .2, 3, 0, 0, 5); K.colBox(s * ((w + .6) / 2 + .9), 2.4, w / 2 - 1.3, .15, 0, 0, 5); }
    if (d.name && K.plaqueTry(d.name) >= 0) K.plaque(0, 4.62, 4.16, 2.9, .78, d.name, 0, 0);
    K.light(0, 3.6, 3.2, 9, C.lanternGlow, 1, 'lantern');
  };
  const blade = (x, z, h, tilt, yaw, col) => K.sub(x, -.4, z, yaw, () => {       // sword standing in the ground
    K.style(col || [.62, .67, .72], M.GOLD, .04); K.face([-.05 * h, .1, 0], [.05 * h, .1, 0], [.045 * h, h * .74, 0], [-.045 * h, h * .74, 0], 0, 0, 1, 1); K.box(0, 0, 0, .07 * h, h * .74, .022 * h);
    K.style(C.gold, M.GOLD); K.box(0, h * .74, 0, .24 * h, .035 * h, .05 * h, { bot: 1 }); K.style([.24, .16, .12], M.WOOD, .03); K.cyl(0, h * .77, 0, .018 * h, .018 * h, h * .18, 6); K.style(C.gold, M.GOLD); K.lathe(0, h * .95, 0, [[.02 * h, 0], [.035 * h, .02 * h], [0, .05 * h]], 6);
  }, { tx: tilt || 0 });
  const ring = (r0, r1, y, e, col, n) => K.detail(() => { K.style(col.map(v => v * .5), M.GLOW); K.emis(Math.min(e * 2, 1));   /* dull inlay by day, same light by night */ for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; K.face([Math.sin(a) * r1, y, Math.cos(a) * r1], [Math.sin(b) * r1, y, Math.cos(b) * r1], [Math.sin(b) * r0, y, Math.cos(b) * r0], [Math.sin(a) * r0, y, Math.cos(a) * r0], 0, 0, 1, 1); } K.emis(0); }, D => D.inlay(r0, r1, y, col, e, n));
  let at = null; const FEAT = {
    sword() { K.sub(17, 0, -10, 0, () => { K.ngonPlatform(8, 3, .7, { sink: 4 }); blade(0, 0, 14, 0, .5, [.60, .70, .86]); K.colCircle(0, 0, .7, 0, 12); ring(2.1, 2.4, .73, .8, [.5, .72, 1], 20); K.light(0, 3, 0, 9, [.6, .78, 1], .9, 'lantern'); }); for (const s of [-1, 1]) K.stoneLantern(-17, 0, s * 5 - 6, 0, 1.2); },
    posts() { for (let k = 0; k < 9; k++) { const x = 15 + (k % 3) * 2.2, z = -13 + ((k / 3) | 0) * 2.6, h = 1.1 + (k * 7 % 5) * .32; K.detail(() => { K.style([.44, .33, .22], M.WOOD, .06); K.cyl(x, -.4, z, .24, .22, h + .4, 7); }, D => D.post(x, z, -.4, h + .4, .23)); K.colCircle(x, z, .26, 0, h); } for (let k = 0; k < 5; k++) blade(-16, -14 + k * 2, 2.6, .06 * (k % 2 ? 1 : -1), .4 * k); K.stoneLantern(9, 0, -17, 0, 1.2); K.stoneLantern(-9, 0, -17, 0, 1.2); },
    bagua() {                                                     // 八卦陣
      ring(9.6, 9.9, .07, .55, [.6, .56, 1], 40); ring(6.2, 6.4, .07, .5, [.6, .56, 1], 32);
      const TG = [7, 3, 5, 1, 6, 2, 4, 0]; K.style([.72, .68, 1], M.GLOW); K.emis(.7);
      for (let k = 0; k < 8; k++) K.sub(Math.sin(k / 8 * TAU) * 8, .07, Math.cos(k / 8 * TAU) * 8, k / 8 * TAU, () => { for (let j = 0; j < 3; j++) { const z = -.5 + j * .5, f = (x0, x1) => K.detail(() => { K.style([.72, .68, 1], M.GLOW); K.emis(.7); K.face([x0, 0, z + .14], [x1, 0, z + .14], [x1, 0, z - .14], [x0, 0, z - .14], 0, 0, 1, 1); K.emis(0); }, D => D.yao(x0, x1, z, [.72, .68, 1])); if (TG[k] >> j & 1) f(-.9, .9); else { f(-.9, -.14); f(.14, .9); } } K.emis(0); });
      K.emis(0); for (let k = 0; k < 4; k++) K.sub(-15.5, 0, -11 + k * 2.6, Math.PI / 2, () => { K.detail(() => { K.style([.38, .26, .18], M.WOOD, .04); K.box(0, -.3, 0, .12, 2.9, .12); K.style([.66, .57, .36], M.PLAIN, .03); K.box(0, 1.1, .1, .7, 1.4, .03); K.style([.55, .13, .09], M.PLAIN); K.box(0, 1.35, .13, .12, .9, .02); }, D => D.talisman(k)); });
    },
    totem() {                                                     // 獸首圖騰
      for (const [x, z] of [[16, -12], [-16, -12], [19, -3], [-19, -3]]) K.sub(x, 0, z, Math.atan2(-x, -z), () => { for (let j = 0; j < 3; j++) { const TC = [[.52, .34, .20], [.42, .27, .17], [.58, .42, .25]]; K.detail(() => { K.style(TC[j], M.WOOD, .05); K.lathe(0, j * 1.5 - .3, 0, [[.52, 0], [.66, .4], [.6, 1.1], [.5, 1.5]], 8); K.style([.95, .82, .4], M.GLOW); K.emis(.35); for (const s of [-1, 1]) K.box(s * .24, j * 1.5 + .55, .56, .14, .12, .1, { bot: 1 }); K.emis(0); K.style([.82, .78, .66], M.PLAIN); for (const s of [-1, 1]) K.box(s * .15, j * 1.5 + .2, .6, .07, .2, .06, { bot: 1 }); }, D => { if (!j) D.totem(TC); D.mask(j * 1.5 + .46, .50, TC[j].map(v => v * (j === 1 ? 1.25 : 1)), 1 - j * .08); }); } K.style([.42, .27, .17], M.WOOD, .05); for (const s of [-1, 1]) K.sub(s * .5, 4.1, 0, 0, () => K.lathe(0, 0, 0, [[.16, 0], [.1, .5], [0, .9]], 6), { tz: -s * .5 }); K.colCircle(0, 0, .7, 0, 4.5); });
    },
    arena() {                                                     // 擂台平面＋兩側看台
      ring(13.6, 14, .06, .3, [1, .84, .5], 48); K.style([.60, .56, .50], M.STONE, .03, 3); K.polyTop(K.ngon(24, 13.5), .04);
      for (const s of [-1, 1]) K.sub(s * 19, 0, 0, -s * Math.PI / 2, () => { for (let j = 0; j < 3; j++) { K.style([.46, .34, .24], M.WOOD, .04); K.box(0, -1.4, -j * 1.1, 15, 1.9 + j * .55, 1.1); K.gBox(0, -j * 1.1, 7.5, .55, .5 + j * .55); } K.colBox(0, -1.7, 7.5, 1.1, 0, -1, .9); for (const x of [-7, 0, 7]) K.banner(x, 0, -3.4, 0, { col: [.78, .26, .20], h: 6 }); });
    },
    blood() {                                                     // 血柱與祭台
      ring(11.4, 11.9, .06, .7, [.9, .08, .1], 40); ring(4.4, 4.7, .06, .8, [.95, .1, .12], 28);
      for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU, x = Math.sin(a) * 15.5, z = Math.cos(a) * 15.5; if (z > 13) continue; K.sub(x, -.6, z, a, () => K.detail(() => { K.style([.20, .12, .13], M.STONE, .05); K.lathe(0, 0, 0, [[.8, 0], [.6, .7], [.5, 5.2], [.72, 5.7], [.3, 7]], 6); K.style([1, .12, .12], M.GLOW); K.emis(.9); for (let j = 0; j < 4; j++) K.box(0, 1.2 + j * 1.05, -.53, .12, .62, .1, { bot: 1 }); K.emis(0); }, D => { D.bloodPillar(); D.runes(); })); K.colCircle(x, z, .7, 0, 6); }
      K.light(0, 2.4, 0, 14, [1, .16, .14], 1, 'lantern');
    },
    grove() { for (let k = 0; k < 26; k++) { const a = k * 2.39996, r = 17 + (k * 5 % 6), x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 12) continue; blade(x, z, 2.4 + (k * 7 % 5) * .8, ((k * 3 % 7) - 3) * .07, a * 1.7, [.50 + (k % 3) * .06, .56, .60]); } },
    cages() {      // inside the cave, along its walls, and flags at its mouth (the spot is a steep slope: at fixed offsets they were buried in the hill or hung in the air)
      const Q = XX.qingming, O = Q.O, c = Q.spots.qz_bone_cave.caveRef; if (!c) return;
      const w = (u, v, gr) => { const lx = c.mx + c.dx * u + c.dz * v, lz = c.mz + c.dz * u - c.dx * v, X = O.x - lx - at.x, Z = lz + O.z - at.z; return [X * at.c - Z * at.s, O.y + (gr ? Q.hq(lx, lz) : c.F) - at.y, X * at.s + Z * at.c]; }, cy = Math.atan2(-c.dx, c.dz) - at.yaw;
      for (const [u, v, a] of [[c.ur + 6, 1.95, .06], [c.ur + 10.5, -1.9, -.05], [c.ur + 15, 1.9, -.08]]) { const q = w(u, v); K.sub(q[0], q[1], q[2], cy + a, () => { K.ao(.55); K.detail(() => { K.style([.34, .26, .18], M.WOOD, .06); K.box(0, -.4, 0, 2.6, .55, 2.6); K.box(0, 2.1, 0, 2.7, .16, 2.7, { bot: 1 }); for (let j = 0; j < 6; j++) for (const [px, pz] of [[-1.2 + j * .48, 1.2], [-1.2 + j * .48, -1.2], [1.2, -1.2 + j * .48], [-1.2, -1.2 + j * .48]]) K.box(px, .15, pz, .08, 1.95, .08, { noTop: 1 }); }, D => D.cage([.34, .26, .18])); K.colBox(0, 0, 1.35, 1.35, 0, 0, 2.3); K.ao(1); }); }
      for (const [u, v] of [[-5, 3.6], [-5.6, -3.4], [-14, 3.4]]) { const q = w(u, v, 1); K.banner(q[0], q[1], q[2], cy + .2, { col: [.24, .18, .26], h: 5.4 }); } },
    towers() {                                                    // 水寨箭樓與木柵
      for (const [x, z] of [[-15, -8], [15, -8]]) K.sub(x, 0, z, 0, () => { K.detail(() => { K.style([.40, .29, .19], M.WOOD, .06); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(a * 1.2, -2, b * 1.2, .24, 8.2, .24); K.box(0, 5, 0, 3.4, .2, 3.4, { bot: 1 }); }, D => D.watchtower([.40, .29, .19])); for (const a of [-1, 1]) K.detail(() => { K.box(a * 1.62, 5.2, 0, .1, .9, 3.4); K.box(0, 5.2, a * 1.62, 3.4, .9, .1); }, D => { const c = [.40, .29, .19]; K.sub(a * 1.62, 0, 0, Math.PI / 2, () => D.planks(0, 5.2, 0, 3.4, .9, .1, c)); D.planks(0, 5.2, a * 1.62, 3.4, .9, .1, c); }); K.hipRoof(0, 0, 2.3, 2.3, 7.6, 1.5, { tile: [.34, .28, .20], chiwen: 0 }); K.detail(() => { K.style([.40, .29, .19], M.WOOD, .06); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(a * 1.4, 6, b * 1.4, .14, 1.7, .14, { noTop: 1 }); }, () => 0); K.colBox(0, 0, 1.4, 1.4, 0, -1, 5.2); });
      for (let k = 0; k < 22; k++) { const x = -12 + k * 1.14; if (Math.abs(x) < 2.4) continue; K.style([.42, .30, .20], M.WOOD, .08); K.lathe(x, -1.4, -11, [[.2, 0], [.2, 3.6], [0, 4.2]], 6); }
      for (const s of [-1, 1]) K.colBox(s * 7.4, -11, 5, .25, 0, -1, 3);
    }
  };
  for (const id in DEF) {
    const r = QZ.region(id), d = DEF[id]; if (!r || id === 'qz_blood_altar' && XX.mz || id === 'qz_east_sea' && XX.qzFortL) continue; /* 血祭壇改由 99-rz-mz-*.js 蓋、汴河渡口改由 99-qz-fort-*.js 蓋；FOOT 留著，劇情點照舊避開 */ const yaw = (r.spot || r).yaw || 0, y = hAt(r.x, r.z); at = { x: r.x, y, z: r.z, yaw, c: Math.cos(yaw), s: Math.sin(yaw) };
    if (d.site && XX.qzSites && XX.qzSites[d.site]) { XX.qzSites[d.site](r.x, y, r.z, yaw); continue; }      // 試劍台：99-qz-bsword.js；青雲、青嵐、玄清、御靈四宗：99-qz-bt-sects.js
    K.beginChunk('saga:' + id, { far: 620 });
    K.sub(r.x, y, r.z, yaw, () => {
      if (d.back) { K.sub(0, 0, d.back, 0, () => hall(d)); for (const s of [-1, 1]) K.banner(s * (d.w + 3.4), 0, d.back + 7, 0, { col: d.flag, h: 6.4 }); }
      FEAT[d.feat]();
    });
    K.endChunk();
  }
});
