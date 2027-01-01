// 89-ch2-world.js — 第二章《青州問道・萬宗爭鋒》世界系統（水墨青州大地圖、護山陣/傳送陣/飛舟、14宗三等外交、CMF換皮、靈脈濃度、資源與靈獸）
// 對應資料：data/json/world_qingzhou.json & docs/archive/STORY_CH2_v1.md
const XX = window.XX; if (!XX) return;
const TL = XX.townLife, C = XX.combat, P = S.player, FX = XX.fx || {};
if (!TL) { XX.logErr('ch2World', new Error('townLife missing — ch2World disabled')); return; }
const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null);
const clamp = XX.clamp || ((v, a, b) => v < a ? a : v > b ? b : v);
const hyp = Math.hypot;
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
const banner = (a, b, k) => { try { XX.ui.banner(a, b, k); } catch (e) { /* hud */ } };
const gY = (x, z) => { let y = 0; try { y = XX.groundY(x, z); } catch (e) { y = 0; } return isFinite(y) ? y : 0; };
const has = id => TL.has ? TL.has(id) : 0;
const give = (id, n, star) => TL.give ? TL.give(id, n, star) : 0;
const take = (id, n) => TL.take ? TL.take(id, n) : false;

if (Array.isArray(XX.EVENTS)) {
  for (const ev of ['ch2Node', 'ch2Annex', 'ch2Rep', 'ch2Beast', 'ch2Rank', 'ch2Done', 'ch2BarrierHit']) {
    if (XX.EVENTS.indexOf(ev) < 0) XX.EVENTS.push(ev);
  }
}

// =====================================================================================================
// 1. 核心世界資料（對齊 data/json/world_qingzhou.json v1.1.0）
// =====================================================================================================
const PROVINCES = [
  ['zhongzhou', '中州', '上三州', 8.0], ['yunzhou', '雲州', '上三州', 6.5], ['xuanzhou', '玄州', '上三州', 6.0],
  ['lizhou', '離州', '中三州', 4.5], ['kunzhou', '坤州', '中三州', 4.2], ['cangzhou', '滄州', '中三州', 4.0],
  ['qingzhou', '青州', '中下游', 5.5], ['youzhou', '幽州', '邊荒', 2.5], ['huangzhou', '荒州', '邊荒', 2.0]
];

const SECTS = {
  sect_yunmeng:  { id: 'sect_yunmeng',  name: '雲夢宗', tier: 3, align: 'righteous', parent: 'sect_qinglan',  home: 'qz_yunmeng',       rep0: 100, self: 1, plaque: '雲夢仙宗', flag: '雲夢', vfx: '#8ee6d8', finish: 'aged_timber_matte',     tile: '#4c666b', verm: '#91291f' },
  sect_cuiwei:   { id: 'sect_cuiwei',   name: '翠微門', tier: 3, align: 'righteous', parent: 'sect_qinglan',  home: 'qz_forest',        rep0: 45,  plaque: '翠微仙門', flag: '翠微', vfx: '#7ee08a', finish: 'moss_bamboo_satin',     tile: '#38704c', verm: '#754724' },
  sect_heisha:   { id: 'sect_heisha',   name: '黑煞門', tier: 3, align: 'demonic',   parent: 'sect_yinsha',   home: 'qz_mine',          rep0: -60, plaque: '黑煞魔門', flag: '黑煞', vfx: '#c94a3c', finish: 'charred_obsidian_rough', tile: '#26212b', verm: '#611417' },
  sect_chisha:   { id: 'sect_chisha',   name: '赤砂幫', tier: 3, align: 'neutral',   parent: null,            home: 'qz_market',        rep0: -10, plaque: '赤砂散盟', flag: '赤砂', vfx: '#f2a65a', finish: 'sandstone_weathered',   tile: '#8a5233', verm: '#a3471f' },
  sect_qinglan:  { id: 'sect_qinglan',  name: '青嵐劍閣', tier: 2, align: 'righteous', parent: 'sect_qingyun', home: 'qz_qinglan',       rep0: 40,  plaque: '青嵐劍閣', flag: '青嵐', vfx: '#7ec8ff', finish: 'glazed_celadon_gloss',  tile: '#335c7a', verm: '#7a2e29' },
  sect_xuanshui: { id: 'sect_xuanshui', name: '玄水宗', tier: 2, align: 'righteous', parent: 'sect_xuanqing', home: 'qz_lake',          rep0: 10,  plaque: '玄水靈宗', flag: '玄水', vfx: '#66d9ff', finish: 'lacquered_frost_jade',  tile: '#294775', verm: '#425c80' },
  sect_bizhu:    { id: 'sect_bizhu',    name: '碧竹丹宗', tier: 2, align: 'neutral',   parent: 'sect_baicao',   home: 'qz_danxia',        rep0: 15,  plaque: '碧竹丹宗', flag: '碧竹', vfx: '#ff8a4c', finish: 'copper_vermilion_satin', tile: '#7a3d2e', verm: '#ad381f' },
  sect_yuling:   { id: 'sect_yuling',   name: '御靈門', tier: 2, align: 'neutral',   parent: 'sect_wanshou',  home: 'qz_beast_valley',  rep0: 5,   plaque: '御靈獸門', flag: '御靈', vfx: '#e0b868', finish: 'raw_cedar_matte',       tile: '#5c4c33', verm: '#854224' },
  sect_yinsha:   { id: 'sect_yinsha',   name: '陰煞谷', tier: 2, align: 'demonic',   parent: 'sect_xuemo',    home: 'qz_bone_cave',     rep0: -75, plaque: '陰煞魔谷', flag: '陰煞', vfx: '#a864e6', finish: 'bone_slate_matte',      tile: '#291f38', verm: '#4c1a42' },
  sect_qingyun:  { id: 'sect_qingyun',  name: '青雲御劍宗', tier: 1, align: 'righteous', parent: null,          home: 'qz_ziyun',         rep0: 35,  fac: 'sect_sword',          plaque: '青雲劍宗', flag: '青雲', vfx: '#b8e8ff', finish: 'white_jade_gilded',     tile: '#3d6175', verm: '#ada8a3' },
  sect_xuanqing: { id: 'sect_xuanqing', name: '玄清符陣閣', tier: 1, align: 'righteous', parent: null,          home: 'qz_talisman_peak', rep0: 15,  fac: 'sect_talisman_array', plaque: '玄清符閣', flag: '玄清', vfx: '#b894ff', finish: 'amethyst_lacquer_gloss', tile: '#473870', verm: '#753d6b' },
  sect_baicao:   { id: 'sect_baicao',   name: '百草丹毒谷', tier: 1, align: 'neutral',   parent: null,          home: 'qz_talisman_peak', rep0: 10,  fac: 'sect_alchemy_poison', plaque: '百草丹谷', flag: '百草', vfx: '#66e09c', finish: 'jade_herbal_satin',     tile: '#336b57', verm: '#6b4c38' },
  sect_wanshou:  { id: 'sect_wanshou',  name: '萬獸妖修谷', tier: 1, align: 'neutral',   parent: null,          home: 'qz_beast_valley',  rep0: 0,   fac: 'sect_yaoxiu',         plaque: '萬獸妖谷', flag: '萬獸', vfx: '#f2b84b', finish: 'bronze_basalt_rough',   tile: '#573d2e', verm: '#94331a' },
  sect_xuemo:    { id: 'sect_xuemo',    name: '幽冥血魔殿', tier: 1, align: 'demonic',   parent: null,          home: 'qz_blood_altar',   rep0: -100, fac: 'sect_demon',         plaque: '血魔分壇', flag: '血魔', vfx: '#ff4242', finish: 'blood_iron_metallic',   tile: '#380f14', verm: '#8f0f14' }
};

const NODES = {
  qz_yunmeng:       { id: 'qz_yunmeng',       name: '雲夢仙山',         x: 860, y: 740, biome: 'sect',     tier: 'downstream', aura: 0.8, owner: 'sect_yunmeng',  tp: 1, tpl: null,           res: [],                              drops: [],                                      nb: ['qz_market', 'qz_forest', 'qz_mine'] },
  qz_market:        { id: 'qz_market',        name: '青溪散修坊市',     x: 760, y: 620, biome: 'market',   tier: 'downstream', aura: 1.2, owner: 'sect_chisha',   tp: 1, tpl: 'tpl_mountain', res: [],                              drops: ['it_50', 'q2_beast_talisman'],          nb: ['qz_yunmeng', 'qz_forest', 'qz_mine', 'qz_danxia', 'qz_qinglan'] },
  qz_forest:        { id: 'qz_forest',        name: '萬年古木靈森',     x: 700, y: 790, biome: 'forest',   tier: 'downstream', aura: 2.2, owner: 'sect_cuiwei',   tp: 1, tpl: 'tpl_forest',   res: ['spirit_field', 'spirit_beast'], drops: ['tr_06', 'tr_05', 'tr_21'],             beasts: ['beast_qingluan'],    nb: ['qz_yunmeng', 'qz_market', 'qz_lake', 'qz_beast_valley'] },
  qz_mine:          { id: 'qz_mine',          name: '黑風礦洞',         x: 830, y: 500, biome: 'cavern',   tier: 'downstream', aura: 1.8, owner: 'sect_heisha',   tp: 1, tpl: 'tpl_cavern',   res: ['stone_mine', 'spirit_beast'],  drops: ['it_50', 'it_51', 'tr_20', 'tr_50'],    beasts: ['beast_rock_ape'],    annex: 1, nb: ['qz_yunmeng', 'qz_market', 'qz_qinglan', 'qz_bone_cave'] },
  qz_danxia:        { id: 'qz_danxia',        name: '丹霞赤焰山',       x: 590, y: 540, biome: 'mountain', tier: 'midstream',  aura: 2.6, owner: 'sect_bizhu',    tp: 1, tpl: 'tpl_mountain', res: ['spirit_field', 'spirit_beast'], drops: ['tr_45', 'tr_22', 'tr_33'],             beasts: ['beast_flame_fox'],   nb: ['qz_market', 'qz_grotto_bixia', 'qz_qinglan', 'qz_lake'] },
  qz_lake:          { id: 'qz_lake',          name: '鏡月靈湖',         x: 560, y: 740, biome: 'lake',     tier: 'midstream',  aura: 2.8, owner: 'sect_xuanshui', tp: 1, tpl: 'tpl_lake',     res: ['spirit_beast', 'spirit_field'], drops: ['tr_50', 'tr_35', 'tr_37', 'tr_46'],    beasts: ['beast_jade_turtle'], nb: ['qz_forest', 'qz_danxia', 'qz_grotto_bixia', 'qz_beast_valley'] },
  qz_grotto_bixia:  { id: 'qz_grotto_bixia',  name: '碧霞散人遺府',     x: 470, y: 620, biome: 'grotto',   tier: 'midstream',  aura: 3.0, owner: null,            tp: 1, tpl: 'tpl_grotto',   res: ['spirit_field', 'stone_mine'],  drops: ['tr_07', 'it_41', 'pill_06'],           nb: ['qz_danxia', 'qz_lake', 'qz_qinglan', 'qz_ziyun', 'qz_grotto_sword'] },
  qz_beast_valley:  { id: 'qz_beast_valley',  name: '百獸幽林谷',       x: 430, y: 820, biome: 'forest',   tier: 'midstream',  aura: 2.5, owner: 'sect_yuling',   tp: 1, tpl: 'tpl_forest',   res: ['spirit_beast'],                drops: ['it_40', 'tr_36', 'tr_38'],             beasts: ['beast_thunder_qilin'], nb: ['qz_forest', 'qz_lake', 'qz_ziyun'] },
  qz_bone_cave:     { id: 'qz_bone_cave',     name: '陰煞萬骨洞',       x: 680, y: 340, biome: 'cavern',   tier: 'midstream',  aura: 3.2, owner: 'sect_yinsha',   tp: 1, tpl: 'tpl_cavern',   res: ['stone_mine', 'spirit_field'],  drops: ['it_51', 'tr_08', 'tr_27'],             annex: 1, nb: ['qz_mine', 'qz_qinglan', 'qz_east_sea', 'qz_blood_altar'] },
  qz_qinglan:       { id: 'qz_qinglan',       name: '青嵐劍閣',         x: 620, y: 440, biome: 'sect',     tier: 'midstream',  aura: 3.0, owner: 'sect_qinglan',  tp: 1, tpl: 'tpl_mountain', res: [],                              drops: ['q2_t2_badge'],                         nb: ['qz_market', 'qz_mine', 'qz_danxia', 'qz_grotto_bixia', 'qz_bone_cave', 'qz_ziyun'] },
  qz_east_sea:      { id: 'qz_east_sea',      name: '汴河渡口・鎮河水寨', x: 900, y: 260, biome: 'sea',      tier: 'midstream',  aura: 3.8, owner: null, by: '青州水師・各派同守', land: '河港',   tp: 1, tpl: 'tpl_sea',      res: ['spirit_field', 'spirit_beast', 'stone_mine'], drops: ['tr_46', 'tr_25', 'it_42', 'it_51'], beasts: ['beast_tide_jiao'], annex: 1, nb: ['qz_bone_cave', 'qz_arena_island'] },
  qz_ziyun:         { id: 'qz_ziyun',         name: '紫雲主脈仙山',     x: 300, y: 510, biome: 'mountain', tier: 'upstream',   aura: 4.5, owner: 'sect_qingyun',  tp: 1, tpl: 'tpl_mountain', res: ['stone_mine', 'spirit_field'],  drops: ['it_52', 'tr_10', 'tr_11', 'tr_47'], rare: ['tr_23', .03],    beasts: ['beast_thunder_qilin'], nb: ['qz_qinglan', 'qz_grotto_bixia', 'qz_beast_valley', 'qz_grotto_sword', 'qz_talisman_peak', 'qz_blood_altar', 'qz_ziyun_foot'] },
  qz_grotto_sword:  { id: 'qz_grotto_sword',  name: '太古劍修洞府',     x: 260, y: 690, biome: 'grotto',   tier: 'upstream',   aura: 5.0, owner: null,            tp: 1, tpl: 'tpl_grotto',   res: ['spirit_field'],                drops: ['tr_55', 'tr_62', 'tr_24'],             nb: ['qz_grotto_bixia', 'qz_ziyun', 'qz_ziyun_foot'] },
  qz_ziyun_foot:    { id: 'qz_ziyun_foot',    name: '紫雲外麓',         x: 256, y: 692, biome: 'mountain', tier: 'upstream',   aura: 4.6, owner: null,            tp: 1, tpl: 'tpl_mountain', res: ['stone_mine', 'spirit_field'],  drops: ['it_52', 'tr_10', 'tr_11', 'tr_47'], rare: ['tr_23', .03],    nb: ['qz_ziyun', 'qz_grotto_sword'] },
  qz_talisman_peak: { id: 'qz_talisman_peak', name: '玄清百草雙靈峰',   x: 230, y: 320, biome: 'sect',     tier: 'upstream',   aura: 4.8, owner: 'sect_xuanqing', tp: 1, tpl: 'tpl_mountain', res: ['spirit_field'],                drops: ['it_15', 'it_20', 'tr_12'],             nb: ['qz_ziyun', 'qz_blood_altar', 'qz_arena_island'] },
  qz_blood_altar:   { id: 'qz_blood_altar',   name: '幽冥血魔殿分壇',   x: 450, y: 190, biome: 'cavern',   tier: 'upstream',   aura: 4.5, owner: 'sect_xuemo',    tp: 1, tpl: 'tpl_cavern',   res: ['stone_mine', 'spirit_field'],  drops: ['it_52', 'it_59', 'tr_27', 'tr_39', 'tr_53'], annex: 1, nb: ['qz_bone_cave', 'qz_ziyun', 'qz_talisman_peak', 'qz_arena_island'] },
  qz_arena_island:  { id: 'qz_arena_island',  name: '青州天道演武島',   x: 680, y: 120, biome: 'sea',      tier: 'upstream',   aura: 5.5, owner: 'sect_qingyun',  tp: 1, tpl: 'tpl_sea',      res: [],                              drops: ['it_63', 'q2_t1_seal'],                 nb: ['qz_east_sea', 'qz_talisman_peak', 'qz_blood_altar'] }
};

// 靈獸：mods 與 60-combat.js 同名（critDmg 為加點，其餘為百分比）；說明由 mods 算出，數字與文字不會各說各的
const BEASTS = {
  beast_qingluan:      { id: 'beast_qingluan',      name: '青鸞幼雛', el: '木',   guard: 30, mods: { mpRegen: 15 } },
  beast_rock_ape:      { id: 'beast_rock_ape',      name: '玄鐵礦猿', el: '土',   guard: 45, mods: { pdef: 5 }, extra: '青州靈石礦產出 +25%' },
  beast_flame_fox:     { id: 'beast_flame_fox',     name: '赤炎火狐', el: '火',   guard: 40, mods: { spellAtk: 12 } },
  beast_jade_turtle:   { id: 'beast_jade_turtle',   name: '玄水靈龜', el: '水',   guard: 75, mods: { hp: 10 } },
  beast_tide_jiao:     { id: 'beast_tide_jiao',     name: '歸墟潮蛟', el: '水雷', guard: 80, mods: { critDmg: 15 } },
  beast_thunder_qilin: { id: 'beast_thunder_qilin', name: '紫霄幼麟', el: '雷金', guard: 95, mods: { physAtk: 5, spellAtk: 5, hp: 5 } }
};
const BMOD_N = { mpRegen: '內力回復', pdef: '外功防禦', spellAtk: '術法攻擊', hp: '氣血上限', critDmg: '暴擊傷害', physAtk: '外功攻擊' };
const beastText = b => Object.keys(b.mods).map(k => (BMOD_N[k] || k) + ' +' + b.mods[k] + '%').concat(b.extra || []).join('、');
for (const k in BEASTS) BEASTS[k].desc = beastText(BEASTS[k]);

const BOATS = [
  null,
  { tier: 1, name: '青木靈舟',     speed: 1.0, avoid: 0,  stones: 0,   items: [] },
  { tier: 2, name: '鎏金穿雲舟',   speed: 1.5, avoid: 25, stones: 300, items: [['q2_boat_core', 1], ['tr_20', 3]] },
  { tier: 3, name: '紫霄破陣戰舟', speed: 2.2, avoid: 50, stones: 800, items: [['tr_23', 2], ['tr_25', 1]] }
];

const TP_COST = { downstream: 15, midstream: 30, upstream: 50 };
const POS_TP = { x: -19, z: -32, y: 150 };        // 廣場東南的雲夢傳送陣（模型在 99-qz-ways.js）
const POS_BOAT = { x: 55, z: -31, y: 150 };      // 渡雲泊台（99-s-boat-3-dock.js）
const BIOME_LABEL = { sect: '宗門', market: '坊市', forest: '靈森', cavern: '溶洞', mountain: '仙山', lake: '靈湖', grotto: '洞府', sea: '東海' };
const TIER_LABEL = { downstream: '下游', midstream: '中游', upstream: '上游' };

// =====================================================================================================
// 2. 存檔狀態 `ch2`（完全相容舊存檔）
// =====================================================================================================
function initReps() { const r = {}; for (const k in SECTS) r[k] = SECTS[k].rep0; return r; }
function defState() {
  return {
    v: 1, chapter: 0, step: 0, curNode: 'qz_yunmeng',
    discovered: ['qz_yunmeng'], arrays: ['qz_yunmeng'], annexed: [],
    boatTier: 1, sectTier: 3, sectId: 'sect_yunmeng',
    reps: initReps(), threat: 0,
    beasts: [], activeBeast: null, guards: {},
    harvestCd: {}, counts: {}, side: {}, flags: {},
    lastYieldT: 0, activeCmf: 'sect_yunmeng'
  };
}
let S2 = defState();
function save() { try { XX.save.set('ch2', S2); } catch (e) { XX.logErr('ch2.save', e); } }
function load() {
  const raw = XX.save.get('ch2', null);
  const d = defState();
  if (raw && typeof raw === 'object') {
    Object.assign(d, raw);
    d.reps = Object.assign(initReps(), raw.reps || {});
    if (!Array.isArray(d.discovered)) d.discovered = ['qz_yunmeng'];
    if (!Array.isArray(d.arrays)) d.arrays = ['qz_yunmeng'];
    if (!Array.isArray(d.annexed)) d.annexed = [];
    for (const id of d.annexed) if (NODES[id] && NODES[id].tp && d.arrays.indexOf(id) < 0) d.arrays.push(id);      // 舊存檔：吞併過的地方，陣也是自己的
    if (!Array.isArray(d.beasts)) d.beasts = [];
    d.guards = raw.guards && typeof raw.guards === 'object' ? raw.guards : {};
    d.harvestCd = raw.harvestCd && typeof raw.harvestCd === 'object' ? raw.harvestCd : {};
    d.counts = raw.counts && typeof raw.counts === 'object' ? raw.counts : {};
    d.side = raw.side && typeof raw.side === 'object' ? raw.side : {};
    d.flags = raw.flags && typeof raw.flags === 'object' ? raw.flags : {};
  }
  S2 = d;
}
load();

// =====================================================================================================
// 3. 外交、靈脈濃度、CMF 換皮與被動加成
// =====================================================================================================
function getRep(sid) { return sid && S2.reps[sid] != null ? S2.reps[sid] : 0; }
function getRelation(sid) {
  if (!sid || sid === S2.sectId || sid === 'sect_yunmeng') return 'self';
  const r = getRep(sid);
  return r >= 30 ? 'friendly' : r <= -30 ? 'hostile' : 'neutral';
}
function relLabel(rel) { return rel === 'self' ? '己方' : rel === 'friendly' ? '友好' : rel === 'hostile' ? '對立' : '中立'; }
function relColor(rel) { return rel === 'self' ? '#3f8d78' : rel === 'friendly' ? '#4ea87b' : rel === 'hostile' ? '#c94a3c' : '#d4a84f'; }
function addRep(sid, delta) {
  if (!sid || !SECTS[sid]) return 0;
  const old = getRelation(sid);
  S2.reps[sid] = clamp(getRep(sid) + (delta | 0), -100, 100);
  const nw = getRelation(sid);
  save();
  XX.emit('ch2Rep', sid, S2.reps[sid], nw);
  if (old !== nw && nw !== 'self') toast('【外交】' + SECTS[sid].name + '關係轉為「' + relLabel(nw) + '」（' + S2.reps[sid] + '）');
  return S2.reps[sid];
}

function feedbackBonus() { return Math.min(2.0, +(S2.annexed.length * 0.2).toFixed(1)); }
function effectiveAura(nid) {
  const n = NODES[nid || S2.curNode] || NODES.qz_yunmeng;
  let a = n.aura;
  if (n.id === 'qz_yunmeng') a += feedbackBonus();
  if (n.id === 'qz_east_sea') {
    const tod = (typeof S !== 'undefined' && S.tod != null) ? S.tod : 12;
    if (XX.day ? XX.day.isNight() : (tod >= 19 || tod < 5)) a += 1.0; // 夜間潮汐靈眼 +1.0×
  }
  return +a.toFixed(1);
}
function applyAuraToRealm() {
  const r = RLM(); if (!r || !r.setAuraOverride) return;
  const n = NODES[S2.curNode] || NODES.qz_yunmeng;
  if (n.id === 'qz_yunmeng') {
    const z = XX.zone && XX.zone.id;
    if (r.nearPool && r.nearPool()) r.setAuraOverride(3 + feedbackBonus() * .5, '洗靈池・聚靈陣眼');
    else if (z === 'town') r.setAuraOverride(0.4, '煙雨鎮・靈脈末梢');
    else r.setAuraOverride(effectiveAura('qz_yunmeng'), '雲夢宗・下游靈脈' + (S2.annexed.length ? '（反哺+' + feedbackBonus().toFixed(1) + '×）' : ''));
  } else {
    r.setAuraOverride(effectiveAura(n.id), n.name + '・' + TIER_LABEL[n.tier] + '靈脈');
  }
}

XX.on('nightChange', () => applyAuraToRealm());      // [XX day] 東海夜潮: the bonus starts and ends with the night
// 宗門 CMF 換皮（複用雲夢宗 40-arch.js 幾何，僅切換調色盤、匾額、旗字與光效色）
function getSectCMF(sid) { return SECTS[sid] || SECTS.sect_yunmeng; }
function applySectCMF(sid) {
  const cmf = getSectCMF(sid);
  S2.activeCmf = cmf.id;
  XX.ch2Cmf = cmf;
  return cmf;
}

// 隨行靈獸的加成：只算跟在身邊的一隻，每次重算現讀，不寫進存檔，所以舊存檔不會重複加
// 有洞府的靈獸（99-rt-beast-1-core.js）就由那邊算，這裡只留著給沒有洞府模組時用
const activeBeast = () => !(XX.home && XX.home.beast) && S2.activeBeast && S2.beasts.indexOf(S2.activeBeast) >= 0 ? BEASTS[S2.activeBeast] || null : null;
if (C && Array.isArray(C.modSources)) C.modSources.push(function ch2BeastMods() { const b = activeBeast(); return b ? b.mods : null; });
(XX.statSources = XX.statSources || []).push(() => { const b = activeBeast(); return b ? { src: '隨行靈獸', name: b.name, text: b.desc } : null; });      // 角色面板「其他加成」

// =====================================================================================================
// 4. 傳送陣、飛舟、採收、靈獸契約、掠奪與奪脈吞併
// =====================================================================================================
function hasExitPass() { return has('q2_exit_pass') > 0 || has('q_core_token') > 0 || S2.chapter >= 1; }
function canEnterNode(nid) { return !!NODES[nid]; }
function travel(nid, mode) {
  if (XX.wei && XX.wei.busy()) return { ok: false, msg: XX.wei.busy() };
  const n = NODES[nid]; if (!n) return { ok: false, msg: '未知地點' };
  if (!hasExitPass() && nid !== 'qz_yunmeng') return { ok: false, msg: '護山大陣封鎖中：須先完成第一章並領取雲夢出山令。' };
  const ownerRel = n.owner ? getRelation(n.owner) : 'neutral';
  if (mode === 'teleport') {
    if (!n.tp) return { ok: false, msg: n.name + ' 沒有傳送陣。' };
    if (S2.arrays.indexOf(nid) < 0) return { ok: false, msg: n.name + ' 陣眼尚未點亮，請先搭船前往並激活。' };
    if (ownerRel === 'hostile' && S2.annexed.indexOf(nid) < 0) return { ok: false, msg: n.name + ' 為對立勢力據點，無法傳送。' };
    const cost = TP_COST[n.tier] || 15;
    if ((XX.player.stones | 0) < cost) return { ok: false, msg: '靈石不足（傳送需 ' + cost + ' 枚）。' };
    try { C.addStones ? C.addStones(-cost) : (XX.player.stones -= cost); } catch (e) { /* */ }
    try { if (XX.xvfx && XX.xvfx.teleportFx) XX.xvfx.teleportFx(XX.body || P); } catch (e) { /* fx */ }
    toast('傳送陣啟：消耗靈石 ' + cost + ' 枚，瞬移至「' + n.name + '」');
  } else {
    if (!ownBoat()) toast('搭宗門渡船前往「' + n.name + '」（靈氣 ' + effectiveAura(nid) + '×）');
  }
  S2.curNode = nid;
  if (S2.discovered.indexOf(nid) < 0) S2.discovered.push(nid);
  applySectCMF(n.owner || 'sect_yunmeng');
  applyAuraToRealm();
  save();
  XX.emit('ch2Node', nid, mode || 'boat', n);
  if (mode !== 'silent' && n.banner !== false && n.id !== 'qz_yunmeng' && !(XX.boat && XX.boat.film)) {
    banner(n.name, TIER_LABEL[n.tier] + '靈脈・靈氣 ' + effectiveAura(nid) + '×' + (n.owner ? '・' + SECTS[n.owner].name : '・無主秘境'));
  }
  renderMap();
  return { ok: true, node: n, aura: effectiveAura(nid) };
}

const hostileAt = n => !!n.owner && getRelation(n.owner) === 'hostile' && S2.annexed.indexOf(n.id) < 0;
function activateArray(nid) {
  const n = NODES[nid || S2.curNode]; if (!n || !n.tp) return false;
  if (S2.arrays.indexOf(n.id) >= 0) return true;
  if (hostileAt(n)) { toast(n.name + ' 還是對立勢力的據點，點亮了也不讓你傳送。先奪脈吞併，或化解敵意。'); return false; }
  if (has('q2_array_stone') < 1) { toast('需要「陣眼定位靈石」×1 方可點亮陣眼。'); return false; }
  take('q2_array_stone', 1);
  S2.arrays.push(n.id);
  save();
  XX.emit('ch2Array', n.id);
  toast('已點亮「' + n.name + '」傳送陣眼，往後可經傳送陣瞬移！');
  renderMap();
  return true;
}

const ownBoat = () => (XX.boat && XX.boat.have ? XX.boat : null);      // 自己的飛舟（99-s-boat-*.js）；還沒領到之前搭宗門渡船
function upgradeBoat() {                  // 地圖上的「我的飛舟」：強化、升階都在整備畫面
  const b = ownBoat(); if (!b) return false; closeMap(); b.openPanel('view'); return true;
}

// 時刻一律用 XX.today.now()（不會倒退）。採收每處三十分鐘；讀到比三十分鐘還久的舊值，當作剛採過
const nowMs = () => (XX.today ? XX.today.now() : Date.now()), HARVEST_MS = 18e5;
XX.on('todayResync', by => {      // 時鐘對過：採收與靈脈的時刻一起往回移，剩下的時間、已經積的靈石都不變
  for (const o of [S2.harvestCd, S2.veins]) if (o) for (const id in o) if (o[id] > by) o[id] -= by; save();
});
function harvestLeft(nid) { const t = +S2.harvestCd[nid] || 0, d = t - nowMs(); if (d > HARVEST_MS) { S2.harvestCd[nid] = nowMs() + HARVEST_MS; return HARVEST_MS; } return Math.max(0, d); }
function harvestNode(nid) {
  const n = NODES[nid || S2.curNode]; if (!n || !n.res.length) { toast('此處無可採收之資源。'); return false; }
  const Q = XX.qzForage, wait = harvestLeft(n.id); if (!Q || !Q.at(n.id, 'harv')) { toast('要親自走到「' + n.name + '」的採收處才能動手。'); return false; }
  if (wait > 0) { toast('資源尚未再生，還要 ' + XX.today.span(wait) + '。'); return false; }
  const wg = XX.worldGather;
  const q = wg && wg.rollQuality ? wg.rollQuality() : null;
  S2.harvestCd[n.id] = nowMs() + HARVEST_MS;
  const got = [];
  if (n.res.indexOf('stone_mine') >= 0) {
    const ape = S2.activeBeast === 'beast_rock_ape' || S2.guards[n.id] === 'beast_rock_ape' ? 1.25 : 1;
    const sMult = (wg && wg.stoneMult ? wg.stoneMult() : 1) * (q ? q.mult : 1);
    const st = Math.round((45 + (n.tier === 'upstream' ? 60 : n.tier === 'midstream' ? 30 : 0)) * ape * sMult);
    try { C.addStones ? C.addStones(st) : (XX.player.stones += st); } catch (e) { /* */ }
    got.push((q && q.tier > 0 ? q.label : '') + '靈石 +' + st);
  }
  if (n.drops && n.drops.length) {
    const rar = wg && wg.rarityMult ? wg.rarityMult() : 1;
    const rareIdx = (n.drops.length > 1 && Math.random() < Math.min(0.65, 0.22 * rar)) ? Math.min(n.drops.length - 1, 1 + Math.floor(Math.random() * (n.drops.length - 1))) : 0;
    const item = n.drops[rareIdx];
    let qty = wg && wg.rollQty ? wg.rollQty(1) : 1;
    if (q && q.tier === 3) qty += 1;
    give(item, qty, q ? q.tier : 0);
    got.push((q ? q.prefix : '') + (TL.iname ? TL.iname(item) : item) + ' ×' + qty);
  }
  if (n.rare && Math.random() < Math.min(.09, n.rare[1] * (wg && wg.rarityMult ? wg.rarityMult() : 1))) {      // 上游主脈的稀有礦：一次一枚，採集再熟也不成批
    give(n.rare[0], 1, XX.stars ? XX.stars.treasure(1) : 0); got.push('稀有・' + (TL.iname ? TL.iname(n.rare[0]) : n.rare[0]) + ' ×1');
  }
  const gInfo = wg && wg.addXp ? wg.addXp(28, 'qz', { quality: q, node: n }) : null;
  if (gInfo) got.push('採集 +' + gInfo.gain);
  S2.counts['harvest_' + n.id] = (S2.counts['harvest_' + n.id] | 0) + 1;
  save();
  toast('採收「' + n.name + '」：' + got.join('、'));
  renderMap();
  return true;
}

function tameBeast(bid) {
  const b = BEASTS[bid], HB = XX.home && XX.home.beast; if (!b) return false; if (HB && HB.of(bid)) return HB.setComp(HB.of(bid).u);
  if (S2.beasts.indexOf(bid) >= 0) { S2.activeBeast = bid; save(); C.recalc && C.recalc(); toast('已切換隨行靈獸：「' + b.name + '」'); return true; }
  if (has('q2_beast_talisman') < 1) { toast('需要「御獸靈符」×1 才能契約靈獸。'); return false; }
  take('q2_beast_talisman', 1);
  S2.beasts.push(bid);
  S2.activeBeast = bid;
  if (HB) { const q = HB.add(bid); if (!HB.comp) HB.setComp(q.u); }
  save();
  try { C.recalc && C.recalc(); } catch (e) { /* */ }
  XX.emit('ch2Beast', bid, b);
  banner('靈獸契約', b.name + '（' + b.desc + '）');
  renderMap();
  return true;
}

function annexNode(nid) {
  const n = NODES[nid || S2.curNode]; if (!n || !n.annex) return false;
  if (S2.annexed.indexOf(n.id) >= 0) return true;
  if (has('q2_annex_flag') < 1) { toast('需要「宗門奪脈陣旗」×1 方可吞併敵對靈脈！'); return false; }
  take('q2_annex_flag', 1);
  S2.annexed.push(n.id);
  const oldOwner = n.owner;
  if (oldOwner) addRep(oldOwner, -35);
  S2.threat = clamp(S2.threat + 35, 0, 100);
  if (n.tp && S2.arrays.indexOf(n.id) < 0) S2.arrays.push(n.id);
  save();
  applyAuraToRealm();
  XX.emit('ch2Annex', n.id, oldOwner, S2.annexed.length);
  banner('奪脈成功', n.name + ' 併入我宗・雲夢靈氣 +' + feedbackBonus().toFixed(1) + '×');
  if (S2.threat >= 60) toast('【警告】魔道反撲值達 ' + S2.threat + '/100，隨時可能襲擊已吞併礦脈！');
  renderMap();
  return true;
}

// 掠奪：到庫房前打退守衛（99-zy-qz-forage.js）才有；每處一天一次，一天三次（98-today.js）
const raidStones = nid => ({ upstream: 280, midstream: 160 })[(NODES[nid] || {}).tier] || 90;
function raidNode(nid) { return XX.qzForage ? XX.qzForage.raid(nid || S2.curNode) : false; }
function raidPay(nid) {
  const n = NODES[nid]; if (!n || !n.owner || !XX.today || !XX.today.use('raid', nid)) return false;
  const st = raidStones(nid);
  try { C.addStones ? C.addStones(st) : (XX.player.stones += st); } catch (e) { /* */ }
  if (n.drops && n.drops.length) give(n.drops[0], 1, XX.stars ? XX.stars.treasure(n.tier === 'upstream' ? 2 : 1) : 0);
  addRep(n.owner, -35);
  S2.threat = clamp(S2.threat + 20, 0, 100);
  save();
  toast('掠奪「' + n.name + '」成功：靈石 +' + st + '（敵意升高，反撲值 ' + S2.threat + '）・今日還可掠奪 ' + XX.today.left('raid') + ' 次');
  renderMap();
  return true;
}

// 靈脈：每處每小時 40 靈石，最多存八小時，要自己收。S2.veins = { 地點: 從何時算起 }
const VEIN = { rate: 40, hours: 8 };
function veinTick() {
  if (!S2.annexed.length) return;
  if (!S2.veins || typeof S2.veins !== 'object') {      // 第一次用新算法：照舊算法已經到期的一筆先付清，再開始計時
    S2.veins = {}; const now = Date.now();
    if (S2.lastYieldT > 0 && now - S2.lastYieldT >= 120000) { const st = S2.annexed.length * 40; try { C.addStones(st); } catch (e) { /* */ } toast('【靈脈歲產】' + S2.annexed.length + ' 處靈脈上繳靈石 +' + st + '。往後按時辰累積，到輿圖或任務錄「今日」收取。'); }
    S2.lastYieldT = now;
  }
  let d = false; for (const id of S2.annexed) if (!(S2.veins[id] > 0) || S2.veins[id] > nowMs()) { S2.veins[id] = nowMs(); d = true; } if (d) save();
  const full = S2.annexed.every(id => veinOf(id) >= VEIN.rate * VEIN.hours); if (full && !VEIN.told) toast('靈脈已存滿 ' + VEIN.hours + ' 小時，該去收了（輿圖或任務錄「今日」）。'); VEIN.told = full;
}
const veinOf = id => { const t = S2.veins && S2.veins[id]; return t > 0 ? Math.floor(Math.min(VEIN.hours, Math.max(0, nowMs() - t) / 36e5) * VEIN.rate) : 0; };
const veins = () => S2.annexed.filter(id => NODES[id]).map(id => ({ id, name: NODES[id].name, st: veinOf(id), max: VEIN.rate * VEIN.hours }));
function collectVeins() {
  const now = nowMs(); let sum = 0; for (const q of veins()) if (q.st > 0) { sum += q.st; S2.veins[q.id] = Math.max(S2.veins[q.id], now - VEIN.hours * 36e5) + q.st / VEIN.rate * 36e5; }
  if (!sum) { toast('靈脈還沒積出靈石。'); return 0; }
  try { C.addStones(sum); } catch (e) { /* */ } VEIN.told = false; save(); toast('收取靈脈：靈石 +' + sum); renderMap(); return sum;
}

// =====================================================================================================
// 5. 水墨青州大地圖（Canvas 2D + DOM 互動抽屜，按 N 或於傳送陣／飛舟台開啟）
// =====================================================================================================
let MAP_EL = null, MAP_CV = null, SEL_NODE = 'qz_yunmeng';
function ensureMapDOM() {
  if (MAP_EL) return MAP_EL;
  const st = document.createElement('style');
  st.textContent = `
#qzMap{position:fixed;inset:0;z-index:90;background:rgba(16,20,22,.82);display:none;align-items:center;justify-content:center;font-family:"Noto Serif TC","Songti TC",serif;color:#2b2620}
#qzMap.open{display:flex}
#qzBox{width:min(1360px,96vw);height:min(860px,94vh);background:linear-gradient(155deg,#f4ede0,#e4dac4);border:2px solid #8c7a5b;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.55);display:grid;grid-template-columns:1fr 290px;overflow:hidden}
#qzLeft{position:relative;display:flex;flex-direction:column;min-height:0}
#qzHdr{padding:10px 16px;background:rgba(43,40,34,.08);border-bottom:1px solid rgba(140,122,91,.35);display:flex;justify-content:space-between;align-items:center;font-size:14px;letter-spacing:.12em}
#qzHdr b{font-size:17px;color:#2d251b}
#qzCv{width:100%;flex:1;min-height:0;height:0;display:block;cursor:pointer}
#qzSide{background:rgba(250,245,232,.92);border-left:1px solid rgba(140,122,91,.35);padding:14px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;font-size:12.5px}
#qzSide h3{margin:0;font-size:17px;color:#2b2419;border-bottom:1px solid rgba(140,122,91,.3);padding-bottom:6px}
.qz-tag{display:inline-block;padding:2px 7px;border-radius:9px;font-size:11px;color:#fff;margin-right:4px}
.qz-btn{width:100%;padding:7px 10px;border-radius:8px;border:1px solid #8c7a5b;background:#fff8eb;color:#2b2419;font-family:inherit;font-size:12.5px;cursor:pointer;font-weight:700}
.qz-btn:hover{background:#f2d98a}.qz-btn.pri{background:#2d5a54;color:#fff;border-color:#1e3f3b}.qz-btn.pri:hover{background:#3a736b}#qzMap .qz-btn.bad{background:#a6382d;color:#fff!important;border-color:#7d261e}#qzMap .qz-btn[disabled]{opacity:.6;cursor:default}
.qz-kv{display:flex;justify-content:space-between;padding:2px 0;border-bottom:1px dashed rgba(140,122,91,.22)}
.qz-close{cursor:pointer;padding:2px 10px;border:1px solid #8c7a5b;border-radius:6px;background:#fff8eb;font-size:12px}`;
  document.head.appendChild(st);
  MAP_EL = document.createElement('div');
  MAP_EL.id = 'qzMap';
  MAP_EL.innerHTML = `<div id="qzBox"><div id="qzLeft"><div id="qzHdr"><span><b>青州大地圖</b>　九州之中下游・靈脈西高東低</span><span><button class="qz-close" id="qzX">${document.body.classList.contains('touch') ? '關閉' : '關閉（N / Esc）'}</button></span></div><canvas id="qzCv" width="760" height="580"></canvas></div><div id="qzSide"></div></div>`;
  document.body.appendChild(MAP_EL);
  MAP_CV = MAP_EL.querySelector('#qzCv');
  MAP_EL.querySelector('#qzX').onclick = closeMap;
  MAP_CV.addEventListener('click', e => {
    const r = MAP_CV.getBoundingClientRect();
    const mx = (e.clientX - r.left) * (1000 / r.width), my = (e.clientY - r.top) * (920 / r.height);
    const lb = (MAP_CV.labels || []).find(q => Math.abs(q.x - (e.clientX - r.left)) < q.w / 2 && Math.abs(q.y - (e.clientY - r.top)) < q.h / 2), nd = lb && Object.keys(NODES).find(k => NODES[k].name === lb.L.t); if (nd) { SEL_NODE = nd; renderMap(); return; }      // 點名字也算
    let best = null, bd = 48;
    for (const k in NODES) { const n = NODES[k], d = hyp(n.x - mx, n.y - my); if (d < bd) { bd = d; best = k; } }
    if (best) { SEL_NODE = best; renderMap(); }
  });
  return MAP_EL;
}

function drawInkMap() {
  if (!MAP_CV) return;
  const W = MAP_CV.clientWidth || 760, H = MAP_CV.clientHeight || 580, q = Math.min(2, window.devicePixelRatio || 1), g = MAP_CV.getContext('2d'), K = XX.mapInk, NT = K && K.notes || []; NT.length = 0;      // 畫布照螢幕像素開，單位＝CSS 像素；NT：別的模組要寫的字（I.note）
  if (MAP_CV.width !== Math.round(W * q) || MAP_CV.height !== Math.round(H * q)) { MAP_CV.width = Math.round(W * q); MAP_CV.height = Math.round(H * q); } g.setTransform(q, 0, 0, q, 0, 0);
  const sx = W / 1000, sy = H / 920;
  g.clearRect(0, 0, W, H);
  // 宣紙底色與東海漸層
  const bg = g.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0, '#e9dfc7'); bg.addColorStop(0.76, '#efe7d6'); bg.addColorStop(1, '#c3d8e0');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // [青州] the real geography (the plain under the clouds, the 雲夢 mountain at the lower right) when 99-qingzhou paints it
  let painted = false;
  try { if (XX.qingzhou && XX.qingzhou.paintMap) painted = XX.qingzhou.paintMap(g, sx, sy, W, H) !== false; } catch (e) { XX.logErr('ch2World.paintMap', e); }
  // 靈脈主幹流向（西高東低）
  if (!painted) {
  g.save(); g.strokeStyle = 'rgba(72,158,150,.28)'; g.lineWidth = 10; g.lineCap = 'round';
  g.beginPath(); g.moveTo(230 * sx, 320 * sy); g.quadraticCurveTo(460 * sx, 460 * sy, 620 * sx, 440 * sy); g.quadraticCurveTo(780 * sx, 600 * sy, 860 * sx, 740 * sy); g.stroke();
  g.strokeStyle = 'rgba(130,210,198,.4)'; g.lineWidth = 3; g.stroke(); g.restore();
  }
  // 航線
  const seen = new Set();
  g.lineWidth = 1.6;
  for (const k in NODES) {
    const a = NODES[k];
    for (const bk of a.nb) {
      const ek = k < bk ? k + '|' + bk : bk + '|' + k;
      if (seen.has(ek)) continue; seen.add(ek);
      const b = NODES[bk];
      g.strokeStyle = 'rgba(58,40,24,.6)';
      g.setLineDash([5, 5]);
      g.beginPath(); g.moveTo(a.x * sx, a.y * sy); g.lineTo(b.x * sx, b.y * sy); g.stroke();
    }
  }
  g.setLineDash([]);
  // 各節點：形狀分關係（不靠顏色），紅圈＝人在這裡，金圈＝正看著的；名字交給 I.place 排，一個都不疊
  const LS = [], hard = [], u = W < 480 ? .82 : 1, flag = { qz_yunmeng: 1, qz_city: 1, qz_qinglan: 1, qz_ziyun: 1, qz_talisman_peak: 1 };
  for (const k in NODES) {
    const n = NODES[k], x = n.x * sx, y = n.y * sy, isSel = k === SEL_NODE, isCur = k === S2.curNode, isAn = S2.annexed.indexOf(k) >= 0, rel = isAn ? 'self' : n.owner ? getRelation(n.owner) : 'none', s = (n.biome === 'sect' ? 10 : 8.4) * u;
    if (isSel) { g.beginPath(); g.arc(x, y, s * 2, 0, Math.PI * 2); g.fillStyle = 'rgba(255,226,140,.72)'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#7a5410'; g.stroke(); }
    if (isCur) { g.beginPath(); g.arc(x, y, s * 1.6, 0, Math.PI * 2); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.moveTo(x + Math.cos(a) * s * 1.6, y + Math.sin(a) * s * 1.6); g.lineTo(x + Math.cos(a) * s * 2.1, y + Math.sin(a) * s * 2.1); } g.lineWidth = 4.4; g.strokeStyle = 'rgba(251,241,217,.9)'; g.stroke(); g.lineWidth = 2.2; g.strokeStyle = '#a8301f'; g.stroke(); }
    nodeShape(g, rel, x, y, s); if (n.tp && S2.arrays.indexOf(k) >= 0) { g.beginPath(); g.arc(x, y, 3 * u, 0, Math.PI * 2); g.fillStyle = '#fff8c8'; g.fill(); g.lineWidth = 1; g.strokeStyle = '#2b2419'; g.stroke(); }
    hard.push([x, y, s * 2.1, s * 2.1]); LS.push({ t: n.name, x, y, p: isSel ? 0 : isCur ? .5 : 1, st: flag[k] && W > 560 && H > 420 ? 'flag' : 'mid', kind: flag[k] && W > 560 && H > 420 ? (k === 'qz_city' ? 'town' : 'safe') : null, col: isSel ? '#7d2517' : '#2b2119', gap: s * 1.15 + 1, r: flag[k] && W > 560 && H > 420 ? s * 2 : null, must: true, wrap: W < 620 });
  }
  if (K && K.place) {
    const at = {}; for (const m of NT) { if (m.k) { let x = m.x, y = m.y; const b = hard.find(b => hyp(b[0] - x, b[1] - y) < 17 * u); if (b) { const i = at[b] = (at[b] || 0) + 1; if (i > 3) continue; x = b[0] + (i & 1 ? 13 : -13) * u; y = b[1] - (i > 2 ? 2 : 13) * u; } K.mark(g, m.k, x, y, (m.k === 'quest' ? 5.4 : 4.6) * u, 1); } else LS.push(m); }
    const note = [[W / 2, 14, W, 30], [W / 2, H - 12, W, 30]]; K.write(g, MAP_CV.labels = K.place(g, LS, hard.concat(note), [], W, H, 1), 1);
  }
  // 九州方位、關係圖例
  g.font = '600 11.5px "Noto Serif TC",serif'; g.fillStyle = 'rgba(40,29,19,.82)'; g.fillRect(0, 0, W, 25); g.fillRect(0, H - 25, W, 25); g.fillStyle = '#f6e9c9'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText(W < 480 ? '← 西：中州／北：幽州' : '← 西：上三州・中州／北：幽州', 12, 13); g.textAlign = 'right'; g.fillText('東：東海歸墟 →', W - 12, 13); g.textAlign = 'left';
  let lx = W - 12; g.textAlign = 'right'; for (const [k, t] of [['none', '無主'], ['hostile', '對立'], ['neutral', '中立'], ['friendly', '友好'], ['self', '己方']]) { g.fillStyle = '#f6e9c9'; g.fillText(t, lx, H - 12); lx -= g.measureText(t).width + 9; nodeShape(g, k, lx, H - 12.5, 5); lx -= 14; }
  g.textAlign = 'left'; const st = '反撲值 ' + S2.threat + '/100　已吞併靈脈 ' + S2.annexed.length + '（雲夢靈氣 +' + feedbackBonus().toFixed(1) + '×）', s2 = '反撲 ' + S2.threat + '　吞併 ' + S2.annexed.length; for (const t of [st, s2]) if (12 + g.measureText(t).width < lx - 6) { g.fillStyle = '#f6e9c9'; g.fillText(t, 12, H - 12); break; }
  g.textBaseline = 'alphabetic';
}
// 己方＝圓中有心、友好＝圓、中立＝方、對立＝尖角、無主＝空圈
function nodeShape(g, rel, x, y, s) {
  g.beginPath(); if (rel === 'hostile') { g.moveTo(x, y - s * 1.2); g.lineTo(x + s * 1.12, y + s * .8); g.lineTo(x - s * 1.12, y + s * .8); g.closePath(); } else if (rel === 'neutral') g.rect(x - s * .85, y - s * .85, s * 1.7, s * 1.7); else g.arc(x, y, s, 0, Math.PI * 2);
  g.lineJoin = 'round'; g.lineWidth = 4.2; g.strokeStyle = 'rgba(251,241,217,.92)'; g.stroke(); g.fillStyle = rel === 'none' ? '#ddcfa8' : relColor(rel); g.fill(); g.lineWidth = 1.9; g.strokeStyle = '#241c15'; g.stroke();
  if (rel === 'self') { g.beginPath(); g.arc(x, y, s * .45, 0, Math.PI * 2); g.fillStyle = '#f6ead0'; g.fill(); }
}

function renderMap() {
  if (!MAP_EL || !MAP_EL.classList.contains('open')) return;
  drawInkMap();
  const n = NODES[SEL_NODE] || NODES.qz_yunmeng;
  const s = n.owner ? SECTS[n.owner] : null;
  const rel = s ? getRelation(s.id) : 'neutral';
  const isAn = S2.annexed.indexOf(n.id) >= 0;
  const isCur = S2.curNode === n.id;
  const side = MAP_EL.querySelector('#qzSide'), hw = harvestLeft(n.id), rw = XX.today ? XX.today.why('raid', n.id) : '', vs = veins().reduce((a, q) => a + q.st, 0);
  side.innerHTML =
    '<h3>' + n.name + '</h3>' +
    '<div><span class="qz-tag" style="background:' + (isAn ? '#3f8d78' : relColor(rel)) + '">' + (isAn ? '已吞併' : s ? relLabel(rel) : n.by ? '友好' : '無主') + '</span>' +
    '<span class="qz-tag" style="background:#6c6252">' + (n.land || BIOME_LABEL[n.biome]) + '</span>' +
    '<span class="qz-tag" style="background:#2d5a54">' + TIER_LABEL[n.tier] + '・' + effectiveAura(n.id) + '×</span></div>' +
    '<div class="qz-kv"><span>控制宗門</span><b>' + (s ? s.name + '（' + s.tier + '等）' : n.by || '無主秘境') + '</b></div>' +
    (s ? '<div class="qz-kv"><span>好感度 / CMF</span><b>' + getRep(s.id) + ' / ' + s.plaque + '</b></div>' : '') +
    '<div class="qz-kv"><span>當前飛舟</span><b>' + (ownBoat() ? XX.boat.name : '宗門渡船') + '</b></div>' +
    '<div class="qz-kv"><span>我的宗門</span><b>' + SECTS[S2.sectId].name + '（' + S2.sectTier + '等）</b></div>' +
    (n.res.length ? '<div class="qz-kv"><span>資源</span><b>' + n.res.map(r => r === 'spirit_field' ? '靈田' : r === 'stone_mine' ? '靈石礦' : '靈獸').join('・') + '</b></div>' : '') +
    '<div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">' +
    (isCur ? '<button class="qz-btn" disabled>已身在此處</button>' :
      '<button class="qz-btn pri" id="qzFly">' + (ownBoat() ? '乘飛舟前往' : '搭宗門渡船') + '</button>' +
      (n.tp && S2.arrays.indexOf(n.id) >= 0 ? '<button class="qz-btn" id="qzTp">傳送陣瞬移（' + TP_COST[n.tier] + ' 靈石）</button>' : '')) +
    (n.tp && isCur && S2.arrays.indexOf(n.id) < 0 && !hostileAt(n) ? '<button class="qz-btn" id="qzAct">點亮傳送陣眼（耗 1 定位靈石）</button>' : '') +
    (n.res.length ? '<button class="qz-btn" id="qzHarv"' + (isCur && !hw ? '>前往採收處' : ' disabled>' + (hw ? '採收：還要 ' + XX.today.span(hw) : '採收：到了當地才行')) + '</button>' : '') +
    (n.annex && !isAn && rel === 'hostile' ? '' + '<button class="qz-btn bad" id="qzRaid"' + (isCur && !rw ? '>前往掠奪・守衛三人（今日剩 ' + XX.today.left('raid') + ' 次）' : ' disabled>' + (rw ? '掠奪：今日已滿，午夜重計' : '掠奪：到了當地才行')) + '</button><button class="qz-btn bad" id="qzAnnex">破陣奪脈吞併（耗奪脈陣旗）</button>' : '') +
    (S2.annexed.length ? '<button class="qz-btn" id="qzVein"' + (vs ? '' : ' disabled') + '>收取靈脈（' + vs + ' 靈石）</button>' : '') +
    (ownBoat() ? '<button class="qz-btn" id="qzBoat">我的飛舟</button>' : '') +
    '</div>';
  const bind = (id, fn) => { const el = side.querySelector('#' + id); if (el) el.onclick = fn; };
  bind('qzFly', () => travel(n.id, 'boat'));
  bind('qzTp', () => travel(n.id, 'teleport'));
  bind('qzAct', () => activateArray(n.id));
  const to = kind => { closeMap(); setTimeout(() => XX.qzForage.go(n.id, kind), 60); };
  bind('qzHarv', () => to('harv'));
  bind('qzRaid', () => to('raid'));
  bind('qzVein', collectVeins);
  bind('qzAnnex', () => annexNode(n.id));
  bind('qzBoat', upgradeBoat);
}

function openMap(nodeId) {
  ensureMapDOM();
  if (nodeId && NODES[nodeId]) SEL_NODE = nodeId; else SEL_NODE = S2.curNode;
  MAP_EL.classList.add('open');
  renderMap();
}
function closeMap() { if (!MAP_EL) return; MAP_EL.classList.remove('open'); if (XX.mapInk && XX.mapInk.shut) XX.mapInk.shut(); }
addEventListener('resize', () => { if (MAP_EL && MAP_EL.classList.contains('open')) drawInkMap(); });
function toggleMap() { if (MAP_EL && MAP_EL.classList.contains('open')) closeMap(); else openMap(); }

// 雲夢廣場互動點：西側「雲夢傳送陣」與南崖「雲海飛舟台」
let PROPS_INIT = false;
function initProps() {
  if (PROPS_INIT) return;
  const pfx = XX.playerFx; if (!pfx || !pfx.addInteractable) return;
  PROPS_INIT = true;
  pfx.addInteractable({
    id: 'ch2_teleport_pad', x: POS_TP.x, y: POS_TP.y, z: POS_TP.z, r: 4.5, prio: .8,
    label: () => '雲夢傳送陣（開啟青州大地圖）',
    onInteract: () => { if (!hasExitPass()) toast('需先完成第一章成為內門親傳弟子，取得出山令後方可啟陣。'); else openMap(); }
  });
}

// 快捷鍵 N 開關青州大地圖
addEventListener('keydown', e => {
  if (XX.game === false || XX.state !== 'play') return;
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.code === 'KeyN' && !e.repeat) toggleMap();
  else if (e.code === 'Escape' && MAP_EL && MAP_EL.classList.contains('open')) closeMap();
});

let slowT = 0;
XX.reg('tick', function ch2WorldTick(dt) {
  if (XX.state !== 'play') return;
  if ((slowT -= dt) > 0) return; slowT = 1.0;
  initProps();
  applyAuraToRealm();
  veinTick();
}, 'ch2WorldTick');

XX.onReady(function ch2WorldInit() {
  try { initProps(); applySectCMF(S2.activeCmf || 'sect_yunmeng'); applyAuraToRealm(); } catch (e) { XX.logErr('ch2World.init', e); }
}, 'ch2WorldInit');

XX.ch2World = {
  get state() { return S2; },
  PROVINCES, SECTS, NODES, BEASTS, BOATS, TP_COST, POS_TP, POS_BOAT,
  save, load, getRep, getRelation, addRep, feedbackBonus, effectiveAura, applyAuraToRealm,
  getSectCMF, applySectCMF, hasExitPass, travel, activateArray, upgradeBoat,
  harvestNode, harvestLeft, tameBeast, annexNode, raidNode, raidPay, raidStones, VEIN, veins, collectVeins, openMap, closeMap, toggleMap, redraw: () => { if (MAP_EL && MAP_EL.classList.contains('open')) drawInkMap(); }
};
