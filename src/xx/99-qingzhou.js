// 99-qingzhou.js — 青州實景：大地圖上的據點＝雲海之下青州平原（99-qingming.js）上的實際地點
//   · 青州城（宋城＋虹橋街市）居中；鏡湖、巨木森林、黑風礦場、山洞在平原與山腳；平原四周的山區是任務地圖預留地，
//     丹霞谷、紫雲主脈、劍廬洞府、血祭壇、萬獸谷、符籙峰、青嵐宗、試劍台各在山中平台上；青溪坊市（宗門外市集）在仙山腳下（99-qz-market.js）。
//   · 大地圖「乘飛舟前往 / 傳送陣瞬移」即傳送到該地；返回雲夢仙山則落在雲海飛舟台。各地的傳送陣〔F〕再開大地圖。
//     平原是連成一片的：步行、御劍、或從仙山縱身躍下雲海都能抵達；所在據點會自動更新。
//   · 妖怪：第二章新妖怪（沿用既有模型、換名換屬性），境界按下游 / 中游 / 上游遞增；宗門、城池與傳送陣周圍是安全區。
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
  // 1. regions: places on the 青州 plain (99-qingming.js spots)
  // ---------------------------------------------------------------------------------------------
  const QM = XX.qingming;
  if (!QM) { XX.logErr && XX.logErr('qingzhou', new Error('qingming missing — 青州實景 disabled')); return; }
  const TIERP = { downstream: [12, 16], midstream: [17, 23], upstream: [25, 32] };
  const PLV = { qz_east_sea: [20, 25], qz_blood_altar: [28, 34], qz_arena_island: [30, 36] };
  const SAFE_ALL = { qz_market: 1, qz_qinglan: 1, qz_ziyun: 1, qz_talisman_peak: 1, qz_arena_island: 1, qz_city: 1 };
  const ELN = { qz_forest: 'wood', qz_mine: 'earth', qz_danxia: 'fire', qz_lake: 'water', qz_grotto_bixia: 'metal', qz_beast_valley: 'wood', qz_bone_cave: 'poison_yin',
    qz_qinglan: 'wood', qz_east_sea: 'water', qz_ziyun: 'metal', qz_grotto_sword: 'metal', qz_talisman_peak: 'wood', qz_blood_altar: 'poison_yin', qz_arena_island: 'metal', qz_market: 'wood' };
  const SPEC = {};         // id -> spot (world): kept for 99-qz-market.js
  const REG = [];          // { id, x, z, y, rb, h(x,z) -> y | null, own (h overrides the plain), arrive: {x,z,yaw}, gate: {x,z} }
  const REGI = {};
  function addRegion(r) { if (!r || !r.id || REGI[r.id]) return null; REG.push(r); REGI[r.id] = r; return r; }
  // forward (yaw) frame: a = [right, forward] metres
  const fwd = (s, a) => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return { x: s.x + a[1] * n - a[0] * c, z: s.z + a[1] * c + a[0] * n }; };
  // nearest standable point: on dry plain ground, not in a house / wall, not too steep
  function freeNear(x, z, rMax) {
    for (let k = 0; k < 90; k++) {
      const a = k * 2.39996, d = k === 0 ? 0 : 1.2 * Math.sqrt(k) * ((rMax || 12) / 11), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      const y = hAt(px, pz); if (QM.waterAt(px, pz) || QM.blocked(px, pz, y, .6)) continue;
      const e = .9, sl = hyp(hAt(px + e, pz) - hAt(px - e, pz), hAt(px, pz + e) - hAt(px, pz - e)) / (2 * e); if (sl > .55) continue;
      return { x: px, z: pz, y };
    }
    return { x, z, y: hAt(x, z) };
  }
  for (const id in QM.spots) {
    const s = QM.spot(id); if (!s) continue; SPEC[id] = s;
    if (id === 'qz_market' || (!NODES[id] && id !== 'qz_city')) continue;
    const a = freeNear(s.x, s.z, 10), g = fwd(Object.assign({}, s, { x: a.x, z: a.z }), [0, -3.5]);
    addRegion({ id, x: s.x, z: s.z, y: s.y, rb: s.r, spot: s, h: (x, z) => hAt(x, z),
      arrive: { x: a.x, z: a.z, yaw: s.yaw }, gate: { x: g.x, z: g.z } });
  }
  // regions that carry their own ground (the market) answer before the plain does
  if (typeof hAt === 'function' && !hAt.qingzhou) {
    const h0 = hAt;
    const hQ = function (x, z) {
      for (let i = 0; i < REG.length; i++) {
        const r = REG[i]; if (!r.own) continue; const dx = x - r.x, dz = z - r.z;
        if (dx * dx + dz * dz < r.rb * r.rb) { const y = r.h(x, z); if (y != null) return y; }
      }
      return h0(x, z);
    };
    hQ.qingzhou = true;
    hAt = hQ;   // eslint-disable-line no-global-assign
  }
  function at(x, z, m) { let best = null, bd = 1e9; for (const r of REG) { const d = hyp(x - r.x, z - r.z) - r.rb - (m || 0); if (d < 0 && d < bd) { bd = d; best = r; } } return best; }

  // ---- 大地圖：節點座標改依實際地理（平原在左上、雲夢仙山在右下），並畫出平原俯瞰、雲霧層與仙山 --------------------
  if (!NODES.qz_city) NODES.qz_city = { id: 'qz_city', name: '青州城', x: 300, y: 300, biome: 'market', tier: 'downstream', aura: 1.0, owner: null, tp: 1, tpl: null,
    res: [], drops: [], nb: ['qz_market', 'qz_lake', 'qz_arena_island', 'qz_east_sea', 'qz_grotto_sword'] };
  const R0 = QM.rect, MK = .66;
  const mp = (x, z) => ({ x: x >= R0.x0 ? 40 + (R0.x1 - x) * MK : 40 + (R0.x1 - R0.x0) * MK + (R0.x0 - x) * .3, y: 70 + (R0.z1 - z) * MK });
  for (const id in NODES) {
    const sp = id === 'qz_yunmeng' ? { x: 0, z: 0 } : SPEC[id]; if (!sp) continue;
    const m = mp(sp.x, sp.z); NODES[id].x = Math.round(m.x); NODES[id].y = Math.round(m.y);
  }
  if (NODES.qz_market && NODES.qz_market.nb.indexOf('qz_city') < 0) NODES.qz_market.nb.push('qz_city');
  function paintMap(g, sx, sy, Wc, Hc) {
    const L = QM.mapLayer && QM.mapLayer(); if (!L) return false;
    const a = mp(R0.x1, R0.z1), b = mp(R0.x0, R0.z0), w = (b.x - a.x) * sx, h = (b.y - a.y) * sy;
    g.save();
    g.globalAlpha = .9; g.drawImage(L.cv, a.x * sx, a.y * sy, w, h);
    g.globalAlpha = 1; g.fillStyle = 'rgba(236,226,200,.28)'; g.fillRect(a.x * sx, a.y * sy, w, h);
    g.strokeStyle = 'rgba(60,48,32,.55)'; g.lineWidth = 2; g.strokeRect(a.x * sx, a.y * sy, w, h);
    g.font = '12px "Noto Serif TC",serif'; g.fillStyle = 'rgba(60,48,32,.75)'; g.textAlign = 'center';
    g.fillText('四方山區・任務秘境（預留）', (a.x + (b.x - a.x) / 2) * sx, (a.y - 8) * sy);
    // 雲霧層：平原與仙山之間
    const cx0 = b.x, m = mp(0, 0);
    for (let k = 0; k < 26; k++) { const yy = (60 + k * 33) * sy, xx = (cx0 + 22 + 16 * Math.sin(k * 1.7)) * sx, r = (34 + 12 * Math.sin(k * 2.3)) * sx;
      const gr = g.createRadialGradient(xx, yy, 0, xx, yy, r); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(xx, yy, r, 0, 7); g.fill(); }
    g.save(); g.translate((cx0 + 30) * sx, (a.y + 40) * sy); g.rotate(Math.PI / 2); g.font = '700 13px "Noto Serif TC",serif'; g.fillStyle = 'rgba(90,110,120,.8)'; g.fillText('雲　霧　層', 0, 0); g.restore();
    // 雲夢仙山
    g.fillStyle = 'rgba(60,72,66,.82)'; g.beginPath(); g.moveTo((m.x - 70) * sx, (m.y + 120) * sy); g.lineTo((m.x - 20) * sx, (m.y - 70) * sy); g.lineTo(m.x * sx, (m.y - 40) * sy);
    g.lineTo((m.x + 22) * sx, (m.y - 96) * sy); g.lineTo((m.x + 70) * sx, (m.y + 120) * sy); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(m.x * sx, (m.y + 46) * sy, 92 * sx, 16 * sy, 0, 0, 7); g.fill();
    g.font = '11px "Noto Serif TC",serif'; g.fillStyle = 'rgba(40,40,40,.7)'; g.fillText('仙界・雲上', m.x * sx, (m.y - 104) * sy); g.fillText('凡間・雲下', (a.x + 70) * sx, (b.y + 16) * sy);
    g.restore();
    return true;
  }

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
  const ZW = (XX.world && XX.world.zones) || null;
  for (const r of REG.concat([{ id: 'qz_market', x: SPEC.qz_market.x, z: SPEC.qz_market.z, rb: 58 }])) {
    const n = NODES[r.id]; if (!n || !ZW) continue;
    const lv = PLV[r.id] || TIERP[n.tier] || [14, 18];
    ZW.push({ id: r.id, name: n.name, kind: SAFE_ALL[r.id] ? 'scenic' : 'wild', x: r.x, z: r.z, r: r.rb, lv, element: ELN[r.id] || 'wood', safe: !!SAFE_ALL[r.id], prio: 3, qz: true });
    if (!SAFE_ALL[r.id]) ZW.push({ id: r.id + '_gate', name: n.name + '・傳送陣', kind: 'scenic', x: r.arrive.x, z: r.arrive.z, r: 9, lv: [1, 1], safe: true, prio: 5, qz: true });
    const mix = (MIX[r.id] || []).map(m => [T(m[0]), m[1]]).filter(m => m[0]);
    if (mix.length && ES.zonePop) ES.zonePop[r.id] = { cap: r.id === 'qz_blood_altar' || r.id === 'qz_bone_cave' ? 9 : 8, mix, tune: { leash: 26, giveUp: 30, respawn: 50, minSpawnDist: 14 } };
  }

  // ---------------------------------------------------------------------------------------------
  // 4. travel: the map's 乘飛舟 / 傳送陣 now really moves the player
  // ---------------------------------------------------------------------------------------------
  let SYNC = false;
  const tpFx = () => { try { XX.xvfx && XX.xvfx.teleportFx && XX.xvfx.teleportFx({ x: P.x, y: P.y, z: P.z }); } catch (e) { /* fx */ } };
  function arriveAt(id) {
    const r = REGI[id];
    if (!r) {
      if (id === 'qz_yunmeng' && (QM.inPlain(P.x, P.z) || hyp(P.x, P.z) > 250)) { const b = W2.POS_BOAT || { x: 32, z: -32 }; tpFx(); XX.teleport(b.x, b.z - 3, Math.PI); tpFx(); }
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
  // 5. people: 傳送陣 + chapter NPCs / rivals standing at their place
  // ---------------------------------------------------------------------------------------------
  // spot: offset in the place's own frame (right, forward) (or market-local helper); duel: single rival def; kill: foes to clear first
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
  // who stands where (offset in the place's own frame; the market gives its own spots)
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
    if (pe.spot) return pe.spot;                                     // set by the market module (or cached)
    const r = REGI[pe.node]; if (!r || !pe.at) return null;
    const s = r.spot || r, p = fwd(s, pe.at), f = freeNear(p.x, p.z, 9);
    pe.spot = { x: f.x, z: f.z, y: f.y, yaw: Math.atan2(r.x - f.x, r.z - f.z) };
    return pe.spot;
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
        const a = rnd() * TAU, d = 8 + Math.sqrt(rnd()) * (r.rb - 8), x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d;
        if (!QM.inPlain(x, z) || QM.waterAt(x, z) || QM.occupied(x, z)) continue;
        const y = hAt(x, z); if (Math.abs(y - r.y) > 28) continue;
        if (hyp(x - r.arrive.x, z - r.arrive.z) < 11) continue;
        const e = .8, sl = hyp(hAt(x + e, z) - hAt(x - e, z), hAt(x, z + e) - hAt(x, z - e)) / (2 * e); if (sl > .7) continue;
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
      const r = at(P.x, P.z, 0);
      if (r && NODES[r.id]) { if (ST().curNode !== r.id) { SYNC = true; setNode(r.id); SYNC = false; } }
      else if (!QM.inPlain(P.x, P.z) && hyp(P.x, P.z) < 520 && ST().curNode !== 'qz_yunmeng' && REGI[ST().curNode]) setNode('qz_yunmeng');
      const nr = at(P.x, P.z, 110);
      if (nr !== near) { if (near) showPeople(near.id, false); near = nr; if (near) showPeople(near.id, true); }
      check10();
    } catch (e) { XX.logErr('qz.tick', e); }
  }, 'qzTick');

  XX.qingzhou = {
    regions: REG, spec: SPEC, people: PEOPLE, objectives: OBJ, paintMap, mapXY: mp,
    region: id => REGI[id] || null, at, addRegion, arriveAt,
    go(id) { const r = REGI[id]; if (!r) return false; arriveAt(id); return true; },
    objective: () => { const o = obj(); return o ? Object.assign({ step: stepOf(), progress: Object.assign({}, Q()) }, o) : null; },
    npcs: () => Object.keys(FIG),
    talkTo: pid => talk(personDlg(pid)), duel,
    debugWinDuel() { if (!LASTD) return false; for (const e of LASTD) { try { C.damageEnemy(e, 1e9, {}); } catch (er) { /* */ } } return true; },
    debugKills(n) { const q = Q(); q.k += n | 0; W2.save(); checkAuto(); return q; }
  };
})();
