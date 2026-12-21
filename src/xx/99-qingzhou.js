// 99-qingzhou.js — 青州實景：大地圖上的據點化為主峰外圍雲海中的浮島
//   · 十四處據點各一座浮島（青溪散修坊市另見 99-qz-market.js），依生態有地形起伏、林木、礦晶、熔岩、靈湖、礁石、宗門山門；
//     上中下游的浮島高度不同，彼此遙遙相望。
//   · 大地圖「乘飛舟前往 / 傳送陣瞬移」即真正傳送到該島的傳送陣；返回雲夢仙山則落在南崖雲海飛舟台。
//     島上傳送陣〔F〕再開大地圖。御劍飛離浮島、回到雲夢地界，所在據點會自動更新。
//   · 島面高度經 hAt 回報，玩家與妖怪都站在島上；島外是雲海，墜落會被接回傳送陣。
//   · 妖怪：第二章新妖怪（沿用既有模型、換名換屬性），境界按下游 / 中游 / 上游遞增；宗門島與傳送陣周圍是安全區。
//   · 第二章各回在對應據點有實際目標（交談 / 討伐 / 對決），任務列會顯示進度與目標位置。
//   API XX.qingzhou { regions, region(id), at(x,z), go(id), addRegion(reg), objective(), npcs() }
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const W2 = XX.ch2World, ES = XX.enemySys, C = XX.combat, TL = XX.townLife, PL = XX.player, P = S.player;
  if (!W2 || !W2.NODES || !ES || !ES.spawn) { XX.logErr && XX.logErr('qingzhou', new Error('ch2World / enemySys missing — 青州實景 disabled')); return; }
  const RL = XX.route && XX.route.life;
  const TAU = Math.PI * 2, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = t => t * t * (3 - 2 * t);
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const banner = (a, b, k) => { try { XX.ui.banner(a, b, k); } catch (e) { /* hud */ } };
  const talk = d => { try { return XX.ui.talk(d); } catch (e) { XX.logErr('qz.talk', e); return false; } };
  const has = id => (TL && TL.has ? TL.has(id) : 0), give = (id, n) => (TL && TL.give ? TL.give(id, n || 1) : 0);
  const iname = id => (TL && TL.items && TL.items[id] ? TL.items[id].name : id);
  const NODES = W2.NODES, ST = () => W2.state;
  const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null);
  const pP = () => { const r = RLM(); return r ? r.P() : Math.max(1, (PL.lv | 0) / 3); };
  function seeded(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }

  // ---------------------------------------------------------------------------------------------
  // 1. regions: placement (probed clear of the backdrop peaks), biome, height
  // ---------------------------------------------------------------------------------------------
  // y: 下游 ~118-135, 中游 ~150-180, 上游 ~200-230. R: island radius. amp: hills. pal: ground palette.
  const SPEC = {
    qz_market:        { x: 450,  z: -350, y: 118 },                                                   // 99-qz-market.js
    qz_forest:        { x: 160,  z: -290, y: 126, R: 44, amp: 3.2, pal: 'forest', trees: 34, rocks: 8 },
    qz_mine:          { x: 300,  z: -30,  y: 134, R: 42, amp: 4.0, pal: 'cavern', crystals: [.62, .5, 1], cave: 1, rocks: 16 },
    qz_danxia:        { x: 270,  z: -450, y: 168, R: 44, amp: 5.0, pal: 'danxia', lava: 1, rocks: 14, peak: { a: 2.2, d: 26, h: 16, s: 11 } },
    qz_lake:          { x: 160,  z: -450, y: 150, R: 46, amp: 1.6, pal: 'lake', pond: { a: .6, d: 22, r: 12 }, trees: 14, pavilion: 1 },
    qz_grotto_bixia:  { x: -300, z: -450, y: 160, R: 42, amp: 3.0, pal: 'grotto', grotto: 1, trees: 12, rocks: 10 },
    qz_beast_valley:  { x: -410, z: -450, y: 156, R: 46, amp: 3.6, pal: 'forest', trees: 26, rocks: 12, peak: { a: -1.2, d: 28, h: 9, s: 10 } },
    qz_bone_cave:     { x: 400,  z: 450,  y: 176, R: 42, amp: 3.6, pal: 'bone', crystals: [.78, .32, 1], cave: 1, rocks: 14, bones: 1 },
    qz_qinglan:       { x: 440,  z: 240,  y: 186, R: 44, amp: 1.8, pal: 'sect', sect: 1, trees: 14 },
    qz_east_sea:      { x: 450,  z: 350,  y: 108, R: 44, amp: 1.0, pal: 'sea', reef: 1, wreck: 1, rocks: 6 },
    qz_ziyun:         { x: -450, z: -90,  y: 228, R: 46, amp: 2.4, pal: 'ziyun', sect: 1, trees: 16, peak: { a: Math.PI, d: 26, h: 30, s: 12 } },
    qz_grotto_sword:  { x: -430, z: -310, y: 214, R: 42, amp: 3.0, pal: 'grotto', grotto: 1, swords: 1, rocks: 10, trees: 6 },
    qz_talisman_peak: { x: -450, z: 200,  y: 224, R: 46, amp: 2.0, pal: 'sect', sect: 1, trees: 18, peak: { a: Math.PI * .9, d: 28, h: 22, s: 11 } },
    qz_blood_altar:   { x: -320, z: 450,  y: 204, R: 42, amp: 3.0, pal: 'blood', crystals: [1, .2, .25], altar: 1, rocks: 12, bones: 1 },
    qz_arena_island:  { x: 100,  z: 310,  y: 200, R: 46, amp: .8, pal: 'sea', arena: 1, rocks: 6 }
  };
  const PAL = {
    forest: { g: [.30, .44, .23], a: [.22, .35, .19], r: [.37, .35, .31] },
    cavern: { g: [.40, .38, .35], a: [.31, .30, .29], r: [.27, .26, .27] },
    danxia: { g: [.58, .34, .23], a: [.68, .42, .26], r: [.44, .24, .19] },
    lake:   { g: [.36, .50, .31], a: [.28, .43, .27], r: [.40, .40, .37] },
    grotto: { g: [.34, .41, .29], a: [.27, .34, .25], r: [.38, .38, .35] },
    bone:   { g: [.38, .34, .36], a: [.29, .26, .30], r: [.25, .22, .26] },
    sect:   { g: [.38, .47, .32], a: [.31, .41, .28], r: [.46, .46, .43] },
    sea:    { g: [.76, .70, .52], a: [.66, .61, .45], r: [.40, .41, .40] },
    ziyun:  { g: [.40, .46, .37], a: [.52, .50, .58], r: [.50, .49, .52] },
    blood:  { g: [.36, .27, .27], a: [.28, .19, .20], r: [.24, .19, .20] }
  };
  const TIERP = { downstream: [12, 16], midstream: [17, 23], upstream: [25, 32] };
  const PLV = { qz_east_sea: [20, 25], qz_blood_altar: [28, 34], qz_arena_island: [30, 36] };
  const SAFE_ALL = { qz_market: 1, qz_qinglan: 1, qz_ziyun: 1, qz_talisman_peak: 1, qz_arena_island: 1 };

  const REG = [];          // { id, x, z, y, rb (bounding radius), h(x,z) -> y | null, arrive: {x,z,yaw}, gate: {x,z} }
  const REGI = {};
  function addRegion(r) { if (!r || !r.id || REGI[r.id]) return null; REG.push(r); REGI[r.id] = r; return r; }
  function islandFns(id, sp) {
    const r = seeded('qz-' + id), ph = []; for (let i = 0; i < 8; i++) ph.push(r() * TAU);
    const R = sp.R || 44;
    const edge = a => R * (.87 + .07 * Math.sin(3 * a + ph[0]) + .04 * Math.sin(5 * a + ph[1]) + .02 * Math.sin(9 * a + ph[2]));
    const hill = (x, z) => .5 * Math.sin(x * .085 + ph[3]) * Math.cos(z * .075 + ph[4]) + .3 * Math.sin((x + z) * .16 + ph[5]) + .2 * Math.sin(x * .21 - z * .18 + ph[6]);
    const pk = sp.peak ? { x: Math.cos(sp.peak.a) * sp.peak.d, z: Math.sin(sp.peak.a) * sp.peak.d } : null;
    const pd = sp.pond ? { x: Math.cos(sp.pond.a) * sp.pond.d, z: Math.sin(sp.pond.a) * sp.pond.d, r: sp.pond.r } : null;
    // local height (dx, dz from the centre); null outside the rim
    function hl(dx, dz) {
      const d = hyp(dx, dz), e = edge(Math.atan2(dz, dx)); if (d > e) return null;
      let y = sp.y;
      const fl = sm(clamp((d - 10) / 12, 0, 1));
      y += (sp.amp || 2) * (hill(dx, dz) * .5 + .5) * fl;
      if (pk) { const q = (dx - pk.x) * (dx - pk.x) + (dz - pk.z) * (dz - pk.z); y += sp.peak.h * Math.exp(-q / (sp.peak.s * sp.peak.s)) * fl; }
      if (pd) { const q = hyp(dx - pd.x, dz - pd.z) / pd.r; if (q < 1.25) y -= 1.6 * sm(clamp(1.25 - q, 0, 1)); }
      y -= 1.3 * sm(clamp((d / e - .9) / .1, 0, 1));
      return y;
    }
    return { edge, hill, hl, pk, pd, R, ph };
  }
  const ISL = {};
  for (const id in SPEC) {
    if (id === 'qz_market' || !NODES[id]) continue;
    const sp = SPEC[id], F = islandFns(id, sp); ISL[id] = F;
    addRegion({ id, x: sp.x, z: sp.z, y: sp.y, rb: F.R * 1.0 + 2, sp, F,
      h: (x, z) => F.hl(x - sp.x, z - sp.z),
      arrive: { x: sp.x, z: sp.z - 3.5, yaw: 0 }, gate: { x: sp.x, z: sp.z } });
  }

  // hAt: islands report their own ground; the mainland and the void are untouched
  if (typeof hAt === 'function' && !hAt.qingzhou) {
    const h0 = hAt;
    const hQ = function (x, z) {
      if (x * x + z * z < 62500) return h0(x, z);       // mainland (every island lies past r 250)
      for (let i = 0; i < REG.length; i++) {
        const r = REG[i], dx = x - r.x, dz = z - r.z;
        if (dx * dx + dz * dz < r.rb * r.rb) { const y = r.h(x, z); if (y != null) return y; }
      }
      return h0(x, z);
    };
    hQ.qingzhou = true;
    hAt = hQ;   // eslint-disable-line no-global-assign
  }
  function at(x, z, m) { for (const r of REG) if (hyp(x - r.x, z - r.z) < r.rb + (m || 0)) return r; return null; }

  // ---------------------------------------------------------------------------------------------
  // 2. 第二章新妖怪: existing models, new names / elements (NEW_ENEMIES in 90-ch2-story.js)
  // ---------------------------------------------------------------------------------------------
  const BASE = { greywolf: 'huilang', boar: 'yezhu', treant: 'gumu', puppet: 'jiankui', spider: 'mozhu', toad: 'shichan', fox: 'qinghu', serpent: 'hanjiao', icewisp: 'bingpo', golem: 'shikui', tiger: 'yezhu', human: 'jiankui', leafwisp: 'fengyao' };
  const NEW = (XX.ch2 && XX.ch2.newEnemies) || [];
  for (const [id, name, el, model] of NEW) {
    const b = ES.types[BASE[model] || 'huilang']; if (!b || ES.types['qz_' + id]) continue;
    const t = Object.assign({}, b, { id: 'qz_' + id, name, element: el || b.element, qz: true });
    if (model === 'tiger') { t.hp = (b.hp || 1) * 1.25; t.atk = (b.atk || 1) * 1.1; }
    ES.types['qz_' + id] = t;
  }
  const T = id => (ES.types['qz_' + id] ? 'qz_' + id : null);
  const MIX = {
    qz_forest:       [['qingya_wolf', 3], ['moss_treant', 1.2], ['ember_fox', .01]],
    qz_mine:         [['ore_spider', 3], ['heisha_thug', 2], ['iron_boar', 1.5]],
    qz_danxia:       [['lava_toad', 3], ['ember_fox', 3]],
    qz_lake:         [['lake_serpent', 2], ['frost_spirit', 3]],
    qz_grotto_bixia: [['bixia_guard', 3], ['qingya_wolf', 1]],
    qz_beast_valley: [['valley_tiger', 2], ['iron_boar', 3], ['qingya_wolf', 2]],
    qz_bone_cave:    [['bone_puppet', 3], ['corpse_spider', 3]],
    qz_east_sea:     [['sea_pirate', 3], ['lake_serpent', 2], ['reef_jiao', .7]],
    qz_grotto_sword: [['ancient_sword', 3], ['bixia_guard', 1]],
    qz_blood_altar:  [['blood_cultist', 3], ['corpse_spider', 2], ['blood_golem', 1]]
  };
  const ELN = { forest: 'wood', cavern: 'earth', danxia: 'fire', lake: 'water', grotto: 'metal', bone: 'poison_yin', sect: 'wood', sea: 'water', ziyun: 'metal', blood: 'poison_yin' };
  const ZW = (XX.world && XX.world.zones) || null;
  for (const r of REG.concat([{ id: 'qz_market', x: SPEC.qz_market.x, z: SPEC.qz_market.z, rb: 58 }])) {
    const n = NODES[r.id]; if (!n || !ZW) continue;
    const lv = PLV[r.id] || TIERP[n.tier] || [14, 18];
    ZW.push({ id: r.id, name: n.name, kind: SAFE_ALL[r.id] ? 'scenic' : 'wild', x: r.x, z: r.z, r: r.rb, lv, element: ELN[(SPEC[r.id] || {}).pal] || 'wood', safe: !!SAFE_ALL[r.id], prio: 3, qz: true });
    if (!SAFE_ALL[r.id]) ZW.push({ id: r.id + '_gate', name: n.name + '・傳送陣', kind: 'scenic', x: r.x, z: r.z, r: 9, lv: [1, 1], safe: true, prio: 5, qz: true });
    const mix = (MIX[r.id] || []).map(m => [T(m[0]), m[1]]).filter(m => m[0]);
    if (mix.length && ES.zonePop) ES.zonePop[r.id] = { cap: r.id === 'qz_blood_altar' || r.id === 'qz_bone_cave' ? 9 : 8, mix, tune: { leash: 26, giveUp: 30, respawn: 50, minSpawnDist: 14 } };
  }

  // ---------------------------------------------------------------------------------------------
  // 3. geometry: islands (top grid + rock skirt) and their biome props
  // ---------------------------------------------------------------------------------------------
  function ringQ(K, cx, y, cz, r0, r1, n) {
    for (let k = 0; k < n; k++) {
      const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, s0 = Math.sin(a0), c0 = Math.cos(a0), s1 = Math.sin(a1), c1 = Math.cos(a1);
      K.face([cx + s0 * r1, y, cz + c0 * r1], [cx + s1 * r1, y, cz + c1 * r1], [cx + s1 * r0, y, cz + c1 * r0], [cx + s0 * r0, y, cz + c0 * r0], 0, 0, 1, 1);
    }
  }
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function buildIsland(K, reg) {
    const sp = reg.sp, F = reg.F, pal = PAL[sp.pal] || PAL.forest, M = K.M, cx = sp.x, cz = sp.z;
    const NS = 56, NR = 10, rr = seeded('qzb-' + reg.id);
    const top = [];   // [ring][seg] -> vertex index
    const hgt = (x, z) => { const y = F.hl(x - cx, z - cz); return y == null ? sp.y - 1.3 : y; };
    const nrm = (x, z) => { const e = .8, a = hgt(x + e, z) - hgt(x - e, z), b = hgt(x, z + e) - hgt(x, z - e); const l = hyp(a, 2 * e, b); return [-a / l, 2 * e / l, -b / l]; };
    K.mat(M.PLAIN); K.emis(0);
    const vtx = (x, z, t) => {
      const y = hgt(x, z), n = nrm(x, z), d = hyp(x - cx, z - cz);
      let c = mix3(pal.g, pal.a, clamp(F.hill(x - cx, z - cz) * .5 + .5 + (rr() - .5) * .25, 0, 1));
      c = mix3(c, pal.r, clamp((1 - n[1]) * 3.2, 0, 1));
      if (t > .93) c = mix3(c, pal.r, .5);
      if (d < 7.5) c = mix3(c, [.56, .55, .51], sm(clamp((7.5 - d) / 1.5, 0, 1)));
      if (F.pd && hyp(x - cx - F.pd.x, z - cz - F.pd.z) < F.pd.r * 1.12) c = mix3(c, [.42, .44, .36], .6);
      K.col(c, .03);
      return K.V(x, y, z, n[0], n[1], n[2], x * .5, z * .5);
    };
    const c0 = vtx(cx, cz, 0);
    for (let j = 1; j <= NR; j++) {
      const t = j / NR, row = [];
      for (let k = 0; k < NS; k++) { const a = k / NS * TAU, e = F.edge(a) * Math.min(t, .998); row.push(vtx(cx + Math.cos(a) * e, cz + Math.sin(a) * e, t)); }
      top.push(row);
    }
    for (let k = 0; k < NS; k++) { const k1 = (k + 1) % NS; K.TRI(c0, top[0][k], top[0][k1]); }
    for (let j = 1; j < NR; j++) for (let k = 0; k < NS; k++) { const k1 = (k + 1) % NS; K.Q(top[j - 1][k], top[j][k], top[j][k1], top[j - 1][k1]); }
    // rock skirt down to a jagged tip
    const DEP = [0, 1.6, 5, 11, 19, 29, 40], SC = [1, .99, .92, .78, .57, .32, .06];
    let prev = null;
    for (let i = 0; i < DEP.length; i++) {
      const row = [];
      for (let k = 0; k < NS; k++) {
        const a = k / NS * TAU, e = F.edge(a) * .998, j = i ? 1 + .09 * Math.sin(a * 7 + i * 1.7 + F.ph[1]) + .05 * Math.sin(a * 13 + i) : 1;
        const x = cx + Math.cos(a) * e * SC[i] * j, z = cz + Math.sin(a) * e * SC[i] * j, y = (i ? sp.y - 1.3 : hgt(cx + Math.cos(a) * e, cz + Math.sin(a) * e)) - DEP[i] - (i ? (Math.sin(a * 5 + i) + 1) * 1.2 : 0);
        K.col(mix3(pal.r, [.16, .16, .18], i / (DEP.length - 1) * .8), .06);
        const nx = Math.cos(a), nz = Math.sin(a), ny = i < 2 ? 0 : -.55, l = hyp(nx, ny, nz);
        row.push(K.V(x, y, z, nx / l, ny / l, nz / l, a * e * .3, y * .3));
      }
      if (prev) for (let k = 0; k < NS; k++) { const k1 = (k + 1) % NS; K.Q(prev[k], prev[k1], row[k1], row[k]); }
      prev = row;
    }
    K.col([.16, .16, .18]); const tip = K.V(cx, sp.y - 48, cz, 0, -1, 0, 0, 0);
    for (let k = 0; k < NS; k++) K.TRI(prev[k], tip, prev[(k + 1) % NS]);

    // --- plaza: paved disc + 傳送陣 rune rings + four lamp posts
    const py = hgt(cx, cz);
    K.style(K.C.step, M.STONE, .02, 3); K.polyTop(K.ngon(24, 6.6, cx, cz), py + .03);
    K.style(K.C.stoneDk, M.STONE, .02); K.band(K.ngon(24, 6.6, cx, cz), py - .3, py + .03, 0, 0);
    K.style(K.C.rune, M.GLOW); K.emis(.75); ringQ(K, cx, py + .06, cz, 3.1, 3.45, 40); ringQ(K, cx, py + .06, cz, 1.1, 1.3, 24);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; K.sub(cx + Math.sin(a) * 2.2, py + .06, cz + Math.cos(a) * 2.2, a, () => K.face([-.08, 0, -.8], [.08, 0, -.8], [.08, 0, .8], [-.08, 0, .8], 0, 0, 1, 1)); }
    K.emis(0);
    for (let k = 0; k < 4; k++) {
      const a = (k + .5) / 4 * TAU, x = cx + Math.sin(a) * 5.4, z = cz + Math.cos(a) * 5.4;
      K.style(K.C.stoneDk, M.STONE, .03); K.box(x, py, z, .5, 1.5, .5); K.style(K.C.lampPaper, M.GLOW); K.emis(1); K.box(x, py + 1.5, z, .34, .34, .34); K.emis(0);
      K.colCircle(x, z, .35, py - 1, py + 2);
    }
    K.light(cx, py + 2.2, cz, 12, [.72, .62, 1], .8, 'lantern', true);

    const RP = (minD, maxD, tries, okFn) => { for (let i = 0; i < (tries || 30); i++) { const a = rr() * TAU, d = minD + rr() * (maxD - minD), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; const y = F.hl(x - cx, z - cz); if (y == null) continue; if (F.pd && hyp(x - cx - F.pd.x, z - cz - F.pd.z) < F.pd.r + 2.5) continue; if (okFn && !okFn(x, z)) continue; return [x, y, z]; } return null; };
    const R = F.R;
    // trees
    for (let i = 0; i < (sp.trees || 0); i++) {
      const p = RP(9, R * .86); if (!p) continue;
      const s = .8 + rr() * .7, pine = sp.pal === 'ziyun' || sp.pal === 'sect' ? rr() < .7 : rr() < .35;
      K.sub(p[0], p[1] - .1, p[2], rr() * TAU, () => {
        K.style([.30, .21, .14], M.WOOD, .05); K.cyl(0, 0, 0, .28, .18, pine ? 3.4 : 2.6, 6);
        if (pine) { K.style([.16, .30, .20], M.PLAIN, .08); for (let j = 0; j < 3; j++) K.lathe(0, 1.6 + j * 1.15, 0, [[1.9 - j * .45, 0], [0, 1.9 - j * .2]], 7); }
        else { K.style(mix3(pal.g, [.20, .40, .18], .6), M.PLAIN, .1); K.lathe(0, 1.8, 0, [[0, 0], [1.5, .5], [2.0, 1.5], [1.5, 2.6], [0, 3.1]], 7); }
      }, { scale: s });
      K.colCircle(p[0], p[2], .35 * s, p[1] - 1, p[1] + 4);
    }
    // rocks
    for (let i = 0; i < (sp.rocks || 0); i++) {
      const p = RP(10, R * .9); if (!p) continue;
      const s = .7 + rr() * 1.6;
      K.sub(p[0], p[1] - .3, p[2], rr() * TAU, () => { K.style(pal.r, M.STONE, .08); K.lathe(0, 0, 0, [[1, 0], [1.15, .45], [.85, 1.05], [.35, 1.45], [0, 1.55]], 6); }, { scale: s, tx: (rr() - .5) * .3 });
      K.colCircle(p[0], p[2], .95 * s, p[1] - 1, p[1] + 1.4 * s);
    }
    // crystals (礦洞 / 萬骨洞 / 血魔分壇)
    if (sp.crystals) for (let i = 0; i < 12; i++) {
      const p = RP(9, R * .85); if (!p) continue;
      const s = .6 + rr() * .9;
      for (let j = 0; j < 3; j++) K.sub(p[0] + (rr() - .5) * 1.2, p[1] - .2, p[2] + (rr() - .5) * 1.2, rr() * TAU, () => { K.style(sp.crystals, M.GLOW); K.emis(.55); K.lathe(0, 0, 0, [[.28, 0], [.22, 1.7], [0, 2.4]], 5); K.emis(0); }, { scale: s * (1 - j * .25), tx: (rr() - .5) * .6, tz: (rr() - .5) * .6 });
      if (i % 4 === 0) K.light(p[0], p[1] + 1.5, p[2], 7, sp.crystals, .7, 'lantern');
    }
    // cave mouth: a rock arch over a dark recess
    if (sp.cave) {
      const a = Math.PI / 2, x = cx + Math.cos(a) * (R * .62), z = cz + Math.sin(a) * (R * .62), y = hgt(x, z), yaw = Math.atan2(cx - x, cz - z);
      K.sub(x, y - .4, z, yaw, () => {
        K.style(pal.r, M.STONE, .07);
        K.lathe(0, 0, -2.5, [[7.5, 0], [7, 3.2], [5, 6.5], [2, 8.2], [0, 8.6]], 9);
        K.style([.05, .05, .06], M.PLAIN); K.box(0, 0, 1.6, 4.2, 4.4, 2.6);
        K.style(pal.r, M.STONE, .07); for (const sx of [-2.5, 2.5]) K.lathe(sx, 0, 3.6, [[1.1, 0], [1, 3.4], [.6, 5.2], [0, 5.6]], 6);
      });
      K.colCircle(x - Math.sin(yaw) * 2.5, z - Math.cos(yaw) * 2.5, 6.6, y - 1, y + 8);
    }
    // lava cracks (丹霞)
    if (sp.lava) for (let i = 0; i < 10; i++) {
      const p = RP(10, R * .85); if (!p) continue;
      K.sub(p[0], p[1] + .04, p[2], rr() * TAU, () => { K.style([1, .42, .12], M.GLOW); K.emis(.9); for (let j = 0; j < 4; j++) K.face([-.12 + j * .3, 0, -1.4 + j * .5], [.12 + j * .3, 0, -1.4 + j * .5], [.18 + j * .3, 0, -.6 + j * .5], [-.06 + j * .3, 0, -.6 + j * .5], 0, 0, 1, 1); K.emis(0); });
      if (i % 3 === 0) K.light(p[0], p[1] + 1, p[2], 6, [1, .45, .15], .8, 'lantern');
    }
    // pond (靈湖)
    if (F.pd) {
      const x = cx + F.pd.x, z = cz + F.pd.z, y = sp.y - .55;
      K.style([.22, .46, .52], M.PLAIN); K.emis(.12); K.polyTop(K.ngon(28, F.pd.r * 1.08, x, z), y); K.emis(0);
      K.style(K.C.stone, M.STONE, .05); K.band(K.ngon(28, F.pd.r * 1.12, x, z), y - .2, y + .25, 0, 0);
      K.colCircle(x, z, F.pd.r * 1.05, y - 2, y + 2.5);
      if (sp.pavilion) {
        const a = Math.atan2(F.pd.z, F.pd.x) + .9, px = x + Math.cos(a) * (F.pd.r + 4.5), pz = z + Math.sin(a) * (F.pd.r + 4.5), py2 = hgt(px, pz);
        K.sub(px, py2, pz, 0, () => {
          K.style(K.C.stone, M.STONE); K.polyTop(K.ngon(6, 2.6), .25); K.band(K.ngon(6, 2.6), -.4, .25, 0, 0);
          for (const q of K.ngon(6, 2.2)) { K.style(K.C.verm, M.WOOD); K.cyl(q[0], .25, q[1], .13, .12, 2.5, 6); }
          K.style(K.C.tile, M.TILE, .03); K.lathe(0, 2.7, 0, [[3.2, 0], [2.2, .5], [.6, 1.4], [0, 1.9]], 6);
        });
      }
    }
    // grotto: a mossy mound with a stone door and steles
    if (sp.grotto) {
      const a = -Math.PI / 2, x = cx + Math.cos(a) * (R * .6), z = cz + Math.sin(a) * (R * .6), y = hgt(x, z), yaw = Math.atan2(cx - x, cz - z);
      K.sub(x, y - .5, z, yaw, () => {
        K.style(pal.r, M.STONE, .06); K.lathe(0, 0, -3, [[8, 0], [7.6, 2.8], [5.5, 5.8], [2.5, 7.4], [0, 7.8]], 10);
        K.style([.30, .31, .30], M.STONE, .03); K.box(0, 0, 1.3, 3.6, 4.2, .6); K.style([.20, .21, .22], M.STONE); K.box(0, .2, 1.62, 2.4, 3.3, .08);
        K.style(K.C.gold, M.GOLD); K.box(0, 1.8, 1.68, .3, .3, .05);
        for (const sx of [-3.4, 3.4]) { K.style([.34, .35, .34], M.STONE, .04); K.box(sx, 0, 2.6, .9, 2.4, .3); }
      });
      K.colCircle(x - Math.sin(yaw) * 3, z - Math.cos(yaw) * 3, 6.8, y - 1, y + 7);
    }
    // swords (太古劍修洞府): broken blades in the ground
    if (sp.swords) for (let i = 0; i < 16; i++) {
      const p = RP(9, R * .8); if (!p) continue;
      K.sub(p[0], p[1] - .2, p[2], rr() * TAU, () => { K.style([.70, .72, .76], M.GOLD, .04); K.box(0, 0, 0, .1, 1.5 + rr(), .03); K.box(0, .1, 0, .4, .07, .07); }, { tz: (rr() - .5) * .5, tx: (rr() - .5) * .4 });
    }
    // bones
    if (sp.bones) for (let i = 0; i < 14; i++) {
      const p = RP(9, R * .85); if (!p) continue;
      K.sub(p[0], p[1] + .05, p[2], rr() * TAU, () => { K.style([.82, .78, .70], M.PLAIN, .05); K.cyl(0, .1, 0, .09, .07, 1.3, 5, {}); K.lathe(0, 1.3, 0, [[.0, 0], [.18, .08], [.2, .25], [0, .4]], 5); }, { tz: Math.PI / 2 * .95 });
    }
    // reef + wreck (東海)
    if (sp.reef) for (let i = 0; i < 10; i++) {
      const a = rr() * TAU, e = F.edge(a) * (.9 + rr() * .2), x = cx + Math.cos(a) * e, z = cz + Math.sin(a) * e;
      K.sub(x, sp.y - 3, z, rr() * TAU, () => { K.style([.34, .40, .42], M.STONE, .08); K.lathe(0, 0, 0, [[1.6, 0], [1.4, 2.5], [.7, 4.2], [0, 5]], 6); }, { scale: .7 + rr() * .8 });
    }
    if (sp.wreck) {
      const p = RP(16, R * .7); if (p) K.sub(p[0], p[1] - .5, p[2], rr() * TAU, () => {
        K.style([.30, .20, .13], M.WOOD, .05);
        const hull = [[0, 4.5], [1.6, 2.4], [1.9, -1], [1.3, -4], [-1.3, -4], [-1.9, -1], [-1.6, 2.4]];
        K.band(hull, 0, 1.8, -.4, 0); K.band(hull, 1.8, 2.1, 0, 0);
        K.style([.25, .17, .11], M.WOOD); K.cyl(0, 0, -.5, .16, .12, 5.5, 6);
        K.style([.80, .74, .60], M.CLOTH); K.face([0, 2.6, -.4], [0, 2.4, 1.8], [0, 5, -.2], [0, 5.2, -.4], 0, 0, 1, 1);
      }, { tz: .25 });
      if (p) K.colCircle(p[0], p[2], 3.2, p[1] - 1, p[1] + 3);
    }
    // altar (血魔分壇)
    if (sp.altar) {
      const a = Math.PI / 2, x = cx + Math.cos(a) * 18, z = cz + Math.sin(a) * 18, y = hgt(x, z);
      K.sub(x, y, z, 0, () => {
        for (let i = 0; i < 3; i++) { K.style(i ? [.30, .16, .16] : [.22, .14, .14], M.STONE, .04); K.polyTop(K.ngon(8, 6 - i * 1.6), .5 + i * .5); K.band(K.ngon(8, 6 - i * 1.6), -.4 + i * .5, .5 + i * .5, 0, 0); }
        K.style([1, .16, .2], M.GLOW); K.emis(.9); K.lathe(0, 1.5, 0, [[.6, 0], [.45, 4.5], [0, 5.5]], 6); K.emis(0);
      });
      K.light(x, y + 4, z, 14, [1, .2, .2], 1, 'lantern', true);
      K.colCircle(x, z, 2.2, y - 1, y + 7);
      for (let k = 0; k < 5; k++) { const b = k / 5 * TAU, bx = x + Math.sin(b) * 9, bz = z + Math.cos(b) * 9; K.banner(bx, hgt(bx, bz), bz, b + Math.PI, { col: [.45, .08, .1], h: 4.6, len: 2.8 }); }
    }
    // sect gate (宗門島 + 演武島), plaque from the owner's plaque name
    if (sp.sect || sp.arena) {
      const n = NODES[reg.id], s = n && n.owner && W2.SECTS[n.owner], gz = cz - 9.5, gy = hgt(cx, gz);
      K.sub(cx, gy, gz, 0, () => {
        K.style(K.C.stoneDk, M.STONE, .03); for (const sx of [-3, 3]) K.box(sx, -.2, 0, 1, .7, 1);
        K.style(K.C.verm, M.WOOD, .03); for (const sx of [-3, 3]) K.cyl(sx, .5, 0, .32, .28, 5.2, 10);
        K.style(K.C.beam, M.BEAM, .02); K.box(0, 5.1, 0, 7.8, .5, .5, { bot: 1 });
        K.style(K.C.tile, M.TILE, .03); K.box(0, 5.6, 0, 8.8, .32, 1.5, { bot: 1 }); K.style(K.C.ridge, M.TILE); K.box(0, 5.92, 0, 8.2, .22, .3, { bot: 1 });
        const txt = s ? s.plaque : (n ? n.name : '');
        if (txt && K.plaqueTry(txt) >= 0) K.plaque(0, 4.45, .32, 2.3, .8, txt, 0, .08);
      });
      for (const sx of [-3, 3]) K.colCircle(cx + sx, gz, .55, gy - 1, gy + 6);
      for (const sx of [-7, 7]) K.banner(cx + sx, hgt(cx + sx, gz), gz, 0, { col: sx < 0 ? K.C.lilac : [.30, .55, .70], h: 5.2, len: 3 });
    }
    if (sp.arena) {
      const ay = py;
      K.style(K.C.stone, M.STONE, .02, 3); K.polyTop(K.ngon(32, 15, cx, cz + 12), ay + .02);
      K.style(K.C.gold, M.GOLD); ringQ(K, cx, ay + .05, cz + 12, 14.4, 14.8, 48);
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, x = cx + Math.sin(a) * 16, z = cz + 12 + Math.cos(a) * 16, y = hgt(x, z); K.style(K.C.verm, M.WOOD); K.cyl(x, y, z, .35, .3, 6, 8); K.style(K.C.lampPaper, M.GLOW); K.emis(1); K.box(x, y + 6, z, .5, .5, .5); K.emis(0); K.colCircle(x, z, .5, y - 1, y + 7); }
    }
  }
  XX.arch && XX.arch.addBuilder && XX.arch.addBuilder('qingzhou', function qzBuild(K) {
    for (const r of REG) {
      if (!r.sp || !r.F) continue;
      try { K.beginChunk('qz:' + r.id, { far: 620, farLow: 420 }); buildIsland(K, r); K.endChunk(); } catch (e) { K.endChunk(); XX.logErr('qz.build:' + r.id, e); }
    }
  });

  // ---------------------------------------------------------------------------------------------
  // 4. travel: the map's 乘飛舟 / 傳送陣 now really moves the player
  // ---------------------------------------------------------------------------------------------
  let SYNC = false;
  const tpFx = () => { try { XX.xvfx && XX.xvfx.teleportFx && XX.xvfx.teleportFx({ x: P.x, y: P.y, z: P.z }); } catch (e) { /* fx */ } };
  function arriveAt(id) {
    const r = REGI[id];
    if (!r) {
      if (id === 'qz_yunmeng' && hyp(P.x, P.z) > 250) { const b = W2.POS_BOAT || { x: 32, z: -32 }; tpFx(); XX.teleport(b.x, b.z - 3, Math.PI); tpFx(); }
      return false;
    }
    const a = r.arrive; tpFx();
    XX.teleport(a.x, a.z, a.yaw, r.h(a.x, a.z) != null ? r.h(a.x, a.z) + .2 : undefined);
    tpFx();
    return true;
  }
  XX.on('ch2Node', (nid, mode) => {
    if (SYNC || mode === 'silent') return;
    try { W2.closeMap && W2.closeMap(); arriveAt(nid); } catch (e) { XX.logErr('qz.arrive', e); }
  });
  function setNode(id) {
    const s = ST(); if (s.curNode === id) return;
    s.curNode = id; if (s.discovered.indexOf(id) < 0) s.discovered.push(id);
    try { W2.applySectCMF(NODES[id] && NODES[id].owner || 'sect_yunmeng'); W2.applyAuraToRealm(); W2.save(); } catch (e) { /* */ }
    const n = NODES[id]; if (n && id !== 'qz_yunmeng') banner(n.name, (n.owner ? W2.SECTS[n.owner].name : '無主秘境'));
  }

  // ---------------------------------------------------------------------------------------------
  // 5. people: 傳送陣 + chapter NPCs / rivals standing on their island
  // ---------------------------------------------------------------------------------------------
  // spot: offset from the island centre (or market-local helper); duel: single rival def; kill: foes to clear first
  const OBJ = {
    2:  { node: 'qz_market', talk: 'bai' },
    3:  { node: 'qz_forest', kill: 6, talk: 'qinzhi' },
    4:  { node: 'qz_mine', kill: 6, duel: ['shoujiang'] },
    5:  { node: 'qz_mine', duel: ['tulie'] },
    6:  { node: 'qz_lake', talk: 'luo' },
    7:  { node: 'qz_grotto_bixia', kill: 4, duel: ['sha'] },
    8:  { node: 'qz_danxia', kill: 5, talk: 'chilu' },
    9:  { node: 'qz_danxia', talk: 'chilu' },
    10: { node: null },
    11: { node: 'qz_qinglan', duel: ['liu', 'shi'] },
    12: { node: 'qz_qinglan', duel: ['ye'] },
    13: { node: 'qz_bone_cave', kill: 8, duel: ['li'] },
    14: { node: 'qz_east_sea', kill: 8, talk: 'cangming' },
    15: { node: 'qz_east_sea', talk: 'cangming' },
    16: { node: 'qz_grotto_sword', kill: 5, talk: 'stele' },
    17: { node: 'qz_ziyun', talk: 'shen' },
    18: { node: 'qz_blood_altar', kill: 8, duel: ['xuesha'] },
    19: { node: 'qz_arena_island', talk: 'zhishi' },
    20: { node: 'qz_arena_island', duel: ['lu'] }
  };
  // who stands where (offset from the island centre; the market gives its own spots)
  const PEOPLE = {
    bai:       { node: 'qz_market', name: '白玉衡', title: '赤砂幫・青溪分舵主', look: 'man,young,indigo,silver,fan' },
    qinzhi:    { node: 'qz_forest', name: '秦芷', title: '翠微門・藥圃弟子', look: 'woman,young,teal,topknot,sword', at: [6, 10] },
    shoujiang: { node: 'qz_mine', name: '馮岩', title: '黑煞門・護礦守將', look: 'man,stocky,blue,headband,spear', at: [0, 15], foe: { kit: 'jw', p: 1.2, hpK: 3.2 } },
    tulie:     { node: 'qz_mine', name: '屠烈', title: '黑煞門主', look: 'man,big,monkCap,staff', at: [-6, 17], foe: { kit: 'mo', p: 2.4, hpK: 4.2 } },
    luo:       { node: 'qz_lake', name: '洛清漪', title: '玄水宗・聖女', look: 'woman,young,indigo,silver,fan', at: [-8, 6] },
    sha:       { node: 'qz_grotto_bixia', name: '沙無忌', title: '赤砂幫主', look: 'man,black,mask,daggers2', at: [0, -14], foe: { kit: 'mu', p: 2.0, hpK: 3.8 } },
    chilu:     { node: 'qz_danxia', name: '赤爐', title: '碧竹丹宗・丹師', look: 'man,grey,topknot,sword', at: [-7, -6] },
    liu:       { node: 'qz_qinglan', name: '柳青霜', title: '青嵐劍閣・內門', look: 'woman,young,white,topknot,sword', at: [-5, 9], foe: { kit: 'sw', p: 1.6, hpK: 3.0 } },
    shi:       { node: 'qz_qinglan', name: '石破天', title: '翠微門・首徒', look: 'man,stocky,blue,headband,spear', at: [5, 9], foe: { kit: 'jw', p: 1.9, hpK: 3.4 } },
    ye:        { node: 'qz_qinglan', name: '葉驚鴻', title: '青嵐劍閣・少主', look: 'man,young,white,gold,topknot,sword', at: [0, 14], foe: { kit: 'sw', p: 2.8, hpK: 4.4 } },
    li:        { node: 'qz_bone_cave', name: '厲無魂', title: '陰煞谷主', look: 'man,black,mask,daggers2', at: [0, 16], foe: { kit: 'mu', p: 2.6, hpK: 4.4 } },
    cangming:  { node: 'qz_east_sea', name: '滄溟散人', title: '東海散修', look: 'man,grey,topknot,sword', at: [7, 5] },
    stele:     { node: 'qz_grotto_sword', name: '同源古劍碑', title: '太古遺刻', stele: true, at: [0, -17] },
    shen:      { node: 'qz_ziyun', name: '沈青冥', title: '青雲御劍宗・長老', look: 'man,grey,topknot,sword', at: [4, 9] },
    xuesha:    { node: 'qz_blood_altar', name: '血煞真人', title: '幽冥血魔殿・分壇主', look: 'man,big,monkCap,staff', at: [0, 11], foe: { kit: 'mo', p: 3.0, hpK: 5.0 } },
    zhishi:    { node: 'qz_arena_island', name: '鍾離衡', title: '演武島・執事', look: 'man,grey,topknot,sword', at: [6, 2] },
    lu:        { node: 'qz_arena_island', name: '陸星河', title: '青州魁首', look: 'man,young,white,gold,topknot,sword', at: [0, 20], foe: { kit: 'sw', p: 3.4, hpK: 5.2 } }
  };
  function spotOf(pid) {
    const pe = PEOPLE[pid]; if (!pe) return null;
    if (pe.spot) return pe.spot;                                     // set by the market module
    const r = REGI[pe.node]; if (!r || !pe.at) return null;
    const x = r.x + pe.at[0], z = r.z + pe.at[1], y = r.h(x, z); return { x, z, y: y == null ? r.y : y, yaw: Math.atan2(r.x - x, r.z - z) };
  }
  const FIG = {};    // pid -> figure
  const INT = [];
  function showPeople(nodeId, on) {
    for (const pid in PEOPLE) {
      const pe = PEOPLE[pid]; if (pe.node !== nodeId || pe.stele || !pe.look) continue;
      if (on && !FIG[pid] && !(pe.foe && done(pid))) {
        const s = spotOf(pid); if (!s) continue;
        const f = ES.figure({ T: { model: 'human', hover: 0, far: 120 }, x: s.x, y: s.y, z: s.z, yaw: s.yaw, r: .42, h: 1.75, look: pe.look, glow: 0, pose: 'guard' });
        Object.assign(f, { name: pe.name, title: pe.title, qz: pid });
        ES.figures.push(f); FIG[pid] = f;
      } else if ((!on || (pe.foe && done(pid))) && FIG[pid]) {
        const f = FIG[pid]; f.dead = true; f.hide = true; const i = ES.figures.indexOf(f); if (i >= 0) ES.figures.splice(i, 1); delete FIG[pid];
      }
    }
  }
  // progress kept in ch2 flags
  function Q() { const s = ST(); const f = s.flags || (s.flags = {}); if (!f.qz || f.qz.ch !== (s.chapter | 0)) f.qz = { ch: s.chapter | 0, k: 0, d: 0, t: 0 }; return f.qz; }
  function done(pid) { const f = ST().flags || {}; return !!(f.qzBeat && f.qzBeat[pid]); }
  function beat(pid) { const s = ST(); s.flags = s.flags || {}; (s.flags.qzBeat || (s.flags.qzBeat = {}))[pid] = 1; W2.save(); }
  function obj() { const s = ST(), ch = s.chapter | 0; return ch >= 1 && ch <= 20 ? Object.assign({ ch }, OBJ[ch] || {}) : null; }
  function complete() { try { XX.ch2.completeCurrent(); } catch (e) { XX.logErr('qz.complete', e); } refresh(); }

  // the chapter step the player is on: 'go' (wrong place) / 'kill' / 'duel' / 'talk' / null
  function stepOf() {
    const o = obj(); if (!o || !o.node) return null;
    const q = Q();
    if (o.kill && q.k < o.kill) return 'kill';
    if (o.duel && q.d < o.duel.length) return 'duel';
    if (o.talk) return 'talk';
    return null;
  }

  // dialogs ---------------------------------------------------------------------------------------
  const DLG = {
    bai(o, mine) {
      if (!mine) return { text: '白玉衡：「青溪坊市，赤砂幫只收一成抽頭。道友想買什麼，坊裡都有。」' };
      return { text: '白玉衡：「雲夢宗的道友？久仰。青州十四處據點，坊市是下游第一站——這枚陣眼定位靈石送你，先點亮此處陣眼，往後來去便利。」\n\n「往西是萬年古木靈森，翠微門的藥圃正遭妖獸侵擾，道友若順路，不妨相助。」',
        go: '收下靈石並點亮陣眼', act: () => { if (has('q2_array_stone') < 1) give('q2_array_stone', 1); W2.activateArray('qz_market'); complete(); } };
    },
    qinzhi(o, mine) {
      if (!mine) return { text: '秦芷：「藥圃總算清靜了。紫猴花要開了，香得很。」' };
      return { text: '秦芷：「多謝道友擊退妖獸！這兩株紫猴花是煉築基丹的主藥，請收下。」\n\n「林中有隻青鸞幼雛一直跟著你——拿這張御獸靈符，結個契吧。」',
        go: '收下紫猴花，契約青鸞幼雛', act: () => { give('tr_06', 2); if (has('q2_beast_talisman') < 1) give('q2_beast_talisman', 1); try { W2.tameBeast('beast_qingluan'); } catch (e) { /* */ } complete(); } };
    },
    luo(o, mine) {
      if (!mine) return { text: '洛清漪：「湖心靈氣三倍於下游，在此打坐，事半功倍。」' };
      return { text: '洛清漪：「下游靈脈枯竭，是因為上游有人以陣法截流。這瓶萬年鐘乳靈乳液與青州靈脈輿圖，算是玄水宗的謝禮。」',
        go: '收下鐘乳液與輿圖', act: () => { give('tr_50', 1); complete(); } };
    },
    chilu(o, mine) {
      const ch = ST().chapter | 0;
      if (mine && ch === 8) return { text: '赤爐：「地肺火種給你。山裡那隻赤炎火狐盯你很久了，靈符拿去。」', go: '收下火種，契約赤炎火狐', act: () => { give('tr_45', 1); if (has('q2_beast_talisman') < 1) give('q2_beast_talisman', 1); try { W2.tameBeast('beast_flame_fox'); } catch (e) { /* */ } complete(); } };
      if (mine && ch === 9) {
        const need = [['tr_06', 2], ['tr_07', 2], ['tr_50', 1], ['tr_45', 1]], miss = need.filter(([id, n]) => has(id) < n);
        const cost = miss.reduce((s, [id, n]) => s + (n - has(id)) * 120, 0);
        return { text: '赤爐：「天地築基丹：紫猴花×2、玉髓天靈果×2、萬年鐘乳靈乳液、地肺火種，以地火凝之。」\n\n' + (miss.length ? '尚缺：' + miss.map(([id, n]) => iname(id) + ' ×' + (n - has(id))).join('、') + (cost ? '（可向丹宗補購，共 ' + cost + ' 靈石）' : '') : '材料齊全。'),
          go: miss.length ? '補購藥材（' + cost + ' 靈石）' : '地火凝丹', act: () => {
            if (miss.length) { if ((P.stones | 0) < cost && (PL.stones | 0) < cost) { toast('靈石不足（需 ' + cost + '）。'); return; } try { C.addStones(-cost); } catch (e) { /* */ } for (const [id, n] of miss) give(id, n - has(id)); toast('已補齊藥材。'); return 'again'; }
            XX.ch2.craftFoundationPill(); refresh();
          } };
      }
      return { text: '赤爐：「丹道講火候，急不得。」' };
    },
    cangming(o, mine) {
      const ch = ST().chapter | 0;
      if (mine && ch === 14) return { text: '滄溟散人：「海寇散了，潮蛟也安分了。拿這張靈符去，牠會認你。」', go: '契約歸墟潮蛟', act: () => { if (has('q2_beast_talisman') < 1) give('q2_beast_talisman', 1); try { W2.tameBeast('beast_tide_jiao'); } catch (e) { /* */ } complete(); } };
      if (mine && ch === 15) {
        const t = ST().boatTier | 0;
        if (t >= 2) return { text: '滄溟散人：「鎏金穿雲舟，夠資格往上游去了。血魔殿的分壇在西北，紫雲主脈的人正在集結。」', go: '收下上游情報', act: () => complete() };
        return { text: '滄溟散人：「你這艘青木靈舟過不了上游的罡風。這顆飛舟靈核送你——在大地圖上把飛舟升到二階再來。」\n\n（升級需 300 靈石、飛舟靈核、' + iname('tr_20') + ' ×3）',
          go: has('q2_boat_core') ? '打開大地圖升級飛舟' : '收下飛舟靈核', act: () => { if (has('q2_boat_core') < 1) give('q2_boat_core', 1); if (has('tr_20') < 3) give('tr_20', 3 - has('tr_20')); try { W2.openMap(); } catch (e) { /* */ } } };
      }
      return { text: '滄溟散人：「東海歸墟，潮起潮落，皆是靈氣。」' };
    },
    stele(o, mine) {
      if (!mine) return { text: '古劍碑上劍痕縱橫，隱隱有劍鳴。' };
      return { text: '你以青冥劍心佩觸碑——碑上劍痕次第亮起，與你的劍心同聲相應。\n\n（二階共鳴：劍意大進）', go: '引發共鳴', act: () => { try { XX.fx && XX.fx.pillar && XX.fx.pillar({ x: P.x, y: P.y, z: P.z, r: 2, taper: .5, h: 24, style: 0, element: 'metal', dur: 1.6, a: 1.2 }); } catch (e) { /* */ } complete(); } };
    },
    shen(o, mine) {
      if (!mine) return { text: '沈青冥：「伐魔之事，各宗都在等一個能打的人。」' };
      return { text: '沈青冥：「雲夢宗的後起之秀？好。紫雲、玄清、百草、萬獸四宗已議定——伐魔聯軍由你做先鋒，直搗血魔分壇。」', go: '應下先鋒之職', act: () => { W2.activateArray && W2.activateArray('qz_ziyun'); complete(); } };
    },
    zhishi(o, mine) {
      if (!mine) return { text: '鍾離衡：「演武島只認拳頭。」' };
      return { text: '鍾離衡：「青州天道論劍，各宗魁首齊聚。點亮島上陣眼，便是報名。」', go: '點亮陣眼報名', act: () => { if (has('q2_array_stone') < 1) give('q2_array_stone', 1); W2.activateArray('qz_arena_island'); complete(); } };
    }
  };
  function personDlg(pid) {
    const pe = PEOPLE[pid], o = obj(), step = stepOf();
    if (pe.dlg && !(o && o.talk === pid && o.node === pe.node && step === 'talk')) return pe.dlg();
    const mine = !!(o && o.node === pe.node && ((o.talk === pid && step === 'talk') || (o.duel && o.duel[Q().d] === pid && step === 'duel')));
    if (pe.foe) {
      if (done(pid)) return { id: 'qz_' + pid, seal: pe.name[0], name: pe.name, title: pe.title, text: pe.name + '：「……技不如人。」', choices: [{ label: '離開', leave: true, act: () => null }] };
      const block = o && o.node === pe.node && o.kill && Q().k < o.kill;
      return { id: 'qz_' + pid, seal: pe.name[0], name: pe.name, title: pe.title,
        text: mine ? pe.name + '：「雲夢宗的人？來得正好——」' : block ? pe.name + '：「先過了我手下那些再說。」（尚需討伐 ' + (o.kill - Q().k) + ' 隻）' : pe.name + '：「你還不配與我交手。」',
        choices: [mine ? { label: '對決' + pe.name, pri: true, act: () => { duel(pid); return null; } } : { label: '對決（主線尚未到此）', disabled: true, reason: '主線尚未到此', act: () => null }, { label: '離開', leave: true, act: () => null }] };
    }
    const d = (DLG[pid] || (() => ({ text: pe.name + '：「……」' })))(o, mine);
    const ch = [];
    if (d.go) ch.push({ label: d.go, pri: true, act: () => { const r = d.act(); return r === 'again' ? personDlg(pid) : null; } });
    ch.push({ label: '離開', leave: true, act: () => null });
    return { id: 'qz_' + pid, seal: pe.name[0], name: pe.name, title: pe.title, text: d.text, choices: ch };
  }
  let LASTD = null;
  function duel(pid) {
    const pe = PEOPLE[pid], r = REGI[pe.node] || { x: P.x, z: P.z, y: P.y }, n = NODES[pe.node];
    const lv = PLV[pe.node] || TIERP[n.tier] || [14, 18], f = pe.foe;
    const def = { name: pe.name, title: pe.title, p: lv[1] + (f.p || 1), kit: f.kit || 'sw', look: pe.look, named: true, hpK: f.hpK || 3, atkK: 1.05,
      ch: '雲夢宗的人？來得正好！', yl: '……技不如人。', win: '回去再練幾年。', offA: 0, dist: 9 };
    const s = spotOf(pid) || { x: r.x, z: r.z, y: r.y };
    showPeople(pe.node, false);
    const rs = RL && RL.startCustomDuel ? RL.startCustomDuel([def], { arena: { x: s.x, y: s.y, z: s.z, r: 22 }, noExp: false, tokens: 2, banner: [n.name, '對決・' + pe.name],
      onWin: () => { beat(pid); Q().d++; W2.save(); toast('擊敗' + pe.name + '！'); setTimeout(() => { showPeople(pe.node, true); checkAuto(); }, 600); },
      onLose: () => { toast('敗於' + pe.name + '之手，調息後再來。'); setTimeout(() => showPeople(pe.node, true), 1500); } }) : null;
    if (!rs) { toast('此刻無法對決。'); showPeople(pe.node, true); }
    LASTD = rs || null;
  }
  function checkAuto() {
    const o = obj(); if (!o) return;
    const step = stepOf();
    if (o.node && step === null) complete();            // kill / duel-only chapters finish by themselves
  }
  // chapter 10: already 築基 (the 99-zhuji path) → do not wait for a breakthrough event that will never come
  function check10() {
    const s = ST(); if ((s.chapter | 0) !== 10) return;
    try { const r = RLM(), st = r && r.state && r.state(); if (st && st.i && st.i.r >= 5) complete(); } catch (e) { /* */ }
  }

  XX.on('enemyKilled', e => {
    try {
      if (!e) return; const o = obj(); if (!o || !o.kill) return;
      const r = at(e.x, e.z, 6); if (!r || r.id !== o.node) return;
      const q = Q(); if (q.k >= o.kill) return;
      q.k++; W2.save();
      if (q.k >= o.kill) { toast('討伐完成（' + q.k + '/' + o.kill + '）'); checkAuto(); }
      else if (q.k % 2 === 0) toast('討伐 ' + q.k + '/' + o.kill);
    } catch (er) { XX.logErr('qz.kill', er); }
  });

  // interactables: 傳送陣 per island + each person / stele
  // the enemy spawner asks XX.world.randomPoint for open ground; the mainland test (inIsland / paths) knows nothing of
  // the islands, so island zones pick their own points: on the island, off the plaza and the pond
  function hookSpawn() {
    const Wd = XX.world; if (!Wd || typeof Wd.randomPoint !== 'function' || Wd.randomPoint.qz) return;
    const rp0 = Wd.randomPoint;
    const rp = function (zone, rnd, tries) {
      const zn = typeof zone === 'string' ? (Wd.zones || []).find(q => q.id === zone) : zone;
      const r = zn && zn.qz ? REGI[zn.id] : null;
      if (!r) return rp0.apply(this, arguments);
      rnd = rnd || Math.random;
      for (let k = 0; k < (tries || 30); k++) {
        const a = rnd() * TAU, d = 11 + Math.sqrt(rnd()) * (r.rb - 15), x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d, y = r.h(x, z);
        if (y == null || y < r.y - .8) continue;
        const F = r.F; if (F && F.pd && hyp(x - r.x - F.pd.x, z - r.z - F.pd.z) < F.pd.r + 2) continue;
        const e = .8, sl = hyp((r.h(x + e, z) || y) - (r.h(x - e, z) || y), (r.h(x, z + e) || y) - (r.h(x, z - e) || y)) / (2 * e); if (sl > .7) continue;
        return { x, y, z };
      }
      return null;
    };
    rp.qz = true; Wd.randomPoint = rp;
  }
  function initInter() {
    hookSpawn();
    const FXI = XX.playerFx; if (!FXI || !FXI.addInteractable || INT.length) return;
    for (const r of REG) {
      const g = r.gate || { x: r.x, z: r.z };
      INT.push(FXI.addInteractable({ id: 'qz_gate_' + r.id, x: g.x, y: null, z: g.z, r: 3.4, prio: .4, label: () => '傳送陣・青州大地圖（' + (NODES[r.id] ? NODES[r.id].name : '') + '）', onInteract: () => W2.openMap(r.id) }));
    }
    for (const pid in PEOPLE) {
      const s = spotOf(pid); if (!s) continue; const pe = PEOPLE[pid];
      INT.push(FXI.addInteractable({ id: 'qz_p_' + pid, x: s.x, y: null, z: s.z, r: 2.8, prio: .8, label: () => (pe.foe && !done(pid) ? '挑戰・' : '交談・') + pe.name, onInteract: () => talk(personDlg(pid)) }));
    }
  }
  // stele geometry (太古劍修洞府) — part of the island chunk
  XX.arch && XX.arch.addBuilder && XX.arch.addBuilder('qingzhouStele', function (K) {
    const s = spotOf('stele'); if (!s) return;
    K.beginChunk('qz:stele', { far: 400 });
    K.sub(s.x, s.y - .05, s.z, s.yaw, () => {
      K.style([.32, .33, .34], K.M.STONE, .05, 5); K.box(0, -.4, 0, 2.6, .8, 1.3);
      K.style([.27, .28, .30], K.M.STONE, .04, 5); K.box(0, .4, 0, 2.0, 3.6, .45);
      K.style([.78, .80, .86], K.M.GOLD, .03); for (let k = 0; k < 7; k++) K.sub(-.7 + k * .23, 1.2 + (k % 2) * .3, .24, 0, () => K.box(0, 0, 0, .04, 1.5, .02), { tz: (k - 3) * .08 });
    });
    K.colBox(s.x, s.z, 1.3, .7, s.yaw, s.y - 1, s.y + 4);
    K.endChunk();
  });

  // ---------------------------------------------------------------------------------------------
  // 6. quest line: progress + target on the HUD
  // ---------------------------------------------------------------------------------------------
  if (XX.ch2 && typeof XX.ch2.quest === 'function') {
    const q0 = XX.ch2.quest;
    XX.ch2.quest = function () {
      const QO = q0.apply(this, arguments); if (!QO) return QO;
      try {
        const o = obj(); if (!o || !o.node) return QO;
        const s = ST(), n = NODES[o.node], here = s.curNode === o.node, step = stepOf(), q = Q();
        let extra = '';
        if (!here) { extra = '（按 N 開啟青州大地圖，乘飛舟前往「' + n.name + '」）'; if (s.curNode === 'qz_yunmeng' && W2.POS_BOAT) QO.target = { id: 'ch2_boat', x: W2.POS_BOAT.x, z: W2.POS_BOAT.z, y: W2.POS_BOAT.y, h: 2.8 }; }
        else if (step === 'kill') { extra = '（討伐 ' + q.k + '/' + o.kill + '）'; QO.target = null; }
        else if (step === 'duel') { const pid = o.duel[q.d], sp = spotOf(pid); extra = '（對決「' + PEOPLE[pid].name + '」' + (o.duel.length > 1 ? ' ' + (q.d + 1) + '/' + o.duel.length : '') + '）'; if (sp) QO.target = { id: 'qz_' + pid, x: sp.x, z: sp.z, y: sp.y, h: 2.4 }; }
        else if (step === 'talk') { const pid = o.talk, sp = spotOf(pid); extra = '（與「' + PEOPLE[pid].name + '」交談）'; if (sp) QO.target = { id: 'qz_' + pid, x: sp.x, z: sp.z, y: sp.y, h: 2.4 }; }
        QO.text = (QO.text || '').replace(/（[^（）]*）$/, '') + extra;
      } catch (e) { XX.logErr('qz.quest', e); }
      return QO;
    };
  }
  function refresh() { try { TL && TL.refreshMarkers && TL.refreshMarkers(); } catch (e) { /* */ } }

  // ---------------------------------------------------------------------------------------------
  // 7. tick: which node am I on, falling, people in / out of view
  // ---------------------------------------------------------------------------------------------
  let tT = 0, near = null;
  XX.reg('tick', function qzTick(dt) {
    if (XX.state !== 'play') return;
    if ((tT -= dt) > 0) return; tT = .5;
    try {
      initInter();
      const rf = at(P.x, P.z, 45);
      if (rf && !P.fly && !PL.dead && P.y < rf.y - 25) { const a = rf.arrive; XX.teleport(a.x, a.z, a.yaw); toast('雲海罡風將你托回傳送陣。'); }
      const r = at(P.x, P.z, 12);
      if (r) {
        if (false) { const a = r.arrive; XX.teleport(a.x, a.z, a.yaw); toast('雲海罡風將你托回傳送陣。'); }
        if (ST().curNode !== r.id && hyp(P.x - r.x, P.z - r.z) < r.rb) { SYNC = true; setNode(r.id); SYNC = false; }
      } else if (hyp(P.x, P.z) < 260 && ST().curNode !== 'qz_yunmeng' && REGI[ST().curNode]) { setNode('qz_yunmeng'); }
      const nr = at(P.x, P.z, 140);
      if (nr !== near) { if (near) showPeople(near.id, false); near = nr; if (near) showPeople(near.id, true); }
      check10();
    } catch (e) { XX.logErr('qz.tick', e); }
  }, 'qzTick');

  XX.qingzhou = {
    regions: REG, spec: SPEC, people: PEOPLE, objectives: OBJ,
    region: id => REGI[id] || null, at, addRegion, arriveAt,
    go(id) { const r = REGI[id]; if (!r) return false; arriveAt(id); return true; },
    objective: () => { const o = obj(); return o ? Object.assign({ step: stepOf(), progress: Object.assign({}, Q()) }, o) : null; },
    npcs: () => Object.keys(FIG),
    talkTo: pid => talk(personDlg(pid)), duel,
    debugWinDuel() { if (!LASTD) return false; for (const e of LASTD) { try { C.damageEnemy(e, 1e9, {}); } catch (er) { /* */ } } return true; },
    debugKills(n) { const q = Q(); q.k += n | 0; W2.save(); checkAuto(); return q; }
  };
})();
