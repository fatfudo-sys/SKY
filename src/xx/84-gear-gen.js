// 84-gear-gen.js — 裝備實例生成器 XX.gearGen（docs/EQUIP_EXPANSION.md 第一期）
// A gear instance is a small spec { uid, cat, b, g, q, els, af, seed } — everything else (name, stats, mods) is derived from
// it by make(spec), so saves stay tiny and balance changes apply to old instances. 85-town-life registers each instance as
// ITEMS[uid] (kind 'gear'), so the bag, equip, gearMods and the equipment panel treat it like any other gear item.
// Naming: ［品階］［屬性］前綴詞＋品質詞＋基底名 — e.g. ［凡品］［冰火］嚐血的傳說青鋒劍
const XX = window.XX; if (!XX) return;

// ---- 品階 / 品質 ----------------------------------------------------------------------------------------------
const GRADES = [
  { id: 0, n: '凡品', mult: 1.0, w: 0, col: '#b8b0a0' },
  { id: 1, n: '黃品', mult: 1.8, w: 1, col: '#d8b45a' },
  { id: 2, n: '玄品', mult: 3.2, w: 2, col: '#9b7ae0' },
  { id: 3, n: '地品', mult: 5.5, w: 3, col: '#e0604a' },
  { id: 4, n: '天品', mult: 9.0, w: 4, col: '#f4d47a' }
];
const QUALS = [
  { id: 0, n: '殘破', word: '殘破', mult: .8, w: -.5, weight: 12 },
  { id: 1, n: '尋常', word: '', mult: 1.0, w: 0, weight: 45 },
  { id: 2, n: '精良', word: '精良', mult: 1.15, w: .3, weight: 25 },
  { id: 3, n: '上乘', word: '上乘', mult: 1.3, w: .6, weight: 12 },
  { id: 4, n: '傳說', word: '傳說', mult: 1.5, w: 1.0, weight: 5 },
  { id: 5, n: '神話', word: '神話', mult: 1.8, w: 1.5, weight: 1 }
];
const DUAL_P = [.005, .02, .25, .5, 1];          // 雙屬性機率（凡品極低）
const NOEL_P = [.3, .1, 0, 0, 0];                // 無屬性機率
const AFFIX_N = [[0, 1, .4], [1, 1, 0], [1, 2, .4], [2, 2, 0], [2, 3, .35]];   // [min, max, p(max)]

// ---- 五行屬性（10 種單屬性；能量色）----------------------------------------------------------------------------------
const ELS = {
  metal: { n: '金', col: '#f0d27a', spark: '#fff6d8', mod: ['crit', 1] },
  wood: { n: '木', col: '#7fd68f', spark: '#d8ffcf', mod: ['hpRegen', 6] },
  water: { n: '水', col: '#6fb8f0', spark: '#d8f0ff', mod: ['mpRegen', 6] },
  fire: { n: '火', col: '#f08a5a', spark: '#ffd28a', mod: ['atk', 2] },
  earth: { n: '土', col: '#d8a868', spark: '#f4e2b8', mod: ['def', 3] },
  ice: { n: '冰', col: '#a8e4f4', spark: '#ffffff', mod: ['statusChance', 2] },
  lightning: { n: '雷', col: '#b99cf2', spark: '#f0e8ff', mod: ['atkSpd', 1.5] },
  wind: { n: '風', col: '#9ee8c8', spark: '#eafff4', mod: ['move', 1.5] },
  poison_yin: { n: '毒', col: '#9ed873', spark: '#5a3a6a', mod: ['lifesteal', .5] },
  holy_zen: { n: '聖', col: '#f4e3a0', spark: '#fffbe8', mod: ['heal', 3] }
};
const EL_IDS = Object.keys(ELS);
const GEN = { metal: 'water', water: 'wood', wood: 'fire', fire: 'earth', earth: 'metal' };          // 相生
const KE = { metal: 'wood', wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', ice: 'fire' }; // 相剋
const PAIR_NAME = { 'ice+fire': '冰火兩儀', 'lightning+fire': '天火', 'wind+lightning': '風雷', 'metal+water': '寒鋒', 'wood+fire': '焚林', 'earth+metal': '鎮岳', 'poison_yin+holy_zen': '善惡' };
function pairKind(a, b) {
  if (!a || !b) return '';
  if (GEN[a] === b || GEN[b] === a) return 'sheng';
  if (KE[a] === b || KE[b] === a) return 'ke';
  return '';
}

// ---- 前綴詞（36）：[名, 類, { mod: 值 }]；傳奇類只出現在地品、天品 -------------------------------------------------
const AFFIXES = [
  ['嚐血的', 'atk', { lifesteal: 3 }], ['破甲的', 'atk', { pen: 10 }], ['嗜殺的', 'atk', { dmg: 4 }], ['疾風的', 'atk', { atkSpd: 8 }],
  ['裂地的', 'atk', { dmgMelee: 6 }], ['穿心的', 'atk', { critDmg: 20 }], ['追魂的', 'atk', { projSpeed: 15, dmgRanged: 4 }], ['斷水的', 'atk', { cdr: 6 }],
  ['霸道的', 'atk', { dmgMartial: 6 }], ['狂怒的', 'atk', { dmg: 5 }], ['連環的', 'atk', { atkSpd: 5 }], ['驚雷的', 'atk', { dmgSpell: 6 }],
  ['不動的', 'def', { def: 8 }], ['金剛的', 'def', { def: 12 }], ['玄龜的', 'def', { shield: 5 }], ['回春的', 'def', { hpRegen: 10 }],
  ['避毒的', 'def', { statusRes: 15 }], ['辟火的', 'def', { statusRes: 10 }], ['凝霜的', 'def', { dr: 3 }], ['堅韌的', 'def', { ccDur: -20 }],
  ['悟道的', 'cult', { exp: 8 }], ['靈通的', 'cult', { mp: 10 }], ['聚靈的', 'cult', { exp: 5 }], ['清心的', 'cult', { mpRegen: 15 }],
  ['長生的', 'cult', { hp: 8 }], ['天眷的', 'cult', { exp: 3 }],
  ['傳說的', 'leg', { allStat: 5 }], ['太古的', 'leg', { radius: 15 }], ['誅邪的', 'leg', { dmg: 10 }], ['逆天的', 'leg', { dr: 6 }],
  ['通神的', 'leg', { dmgSpell: 10 }], ['萬劍的', 'leg', { dmgSword: 15 }], ['焚天的', 'leg', { dmgDot: 15 }], ['葬魂的', 'leg', { lifesteal: 2, dmg: 4 }],
  ['無相的', 'leg', { dodge: 6 }], ['混元的', 'leg', { allStat: 4 }]
];

// ---- 欄位基礎值（凡品・尋常・＋0）與類別 ------------------------------------------------------------------------------
// cat → { slot: ITEMS slot, fam: weapon VFX family, base: stat block }
const CATS = {
  sword: { slot: 'weapon', fam: 'sword', n: '劍', base: { atk: 18, spellAtkFlat: 10 } },
  sabre: { slot: 'weapon', fam: 'sabre', n: '刀', base: { atk: 22, crit: .5 } },
  fist: { slot: 'weapon', fam: 'fist', n: '拳掌', base: { atk: 16, crit: 1 } },
  pole: { slot: 'weapon', fam: 'spear', n: '長兵', base: { atk: 21, hp: 20 } },
  exotic: { slot: 'weapon', fam: 'brush', n: '奇門', base: { atk: 10, spellAtkFlat: 18 } },
  head: { slot: 'head', n: '頭', base: { hp: 40, pdef: 4, crit: .8 } },
  body: { slot: 'robe', n: '身', base: { hp: 90, pdef: 12 } },
  legs: { slot: 'legs', n: '下', base: { hp: 30, pdef: 8, dodge: .5 } },
  feet: { slot: 'feet', n: '腳', base: { move: 3, dodge: .5, pdef: 2 } },
  jewel: { slot: 'jewel', n: '飾', base: { crit: 1, spellAtkFlat: 8, critDmg: 3 } },
  artifact: { slot: 'offhand', n: '法器', base: { spellAtkFlat: 14, cdr: 1.5 } },
  mount: { slot: 'mount', n: '騎', base: { move: 7, hp: 40 } },
  token: { slot: 'token', n: '令', base: { hp: 10 } }
};
// 基底表：'名' 或 '名:屬性' 或 '名~流派'；前置 * ＝ 傳世器（只出地品／天品，每份存檔唯一）
const BASES = {
  sword: ['青鋒劍', '龍泉劍', '湛盧劍', '純鈞劍', '魚腸劍', '巨闕劍', '太阿劍', '干將劍', '莫邪劍', '承影劍', '含光劍', '宵練劍', '赤霄劍:fire', '七星龍淵:water', '青釭劍', '君子劍', '淑女劍', '碧血劍:poison_yin', '金蛇劍:metal', '玄鐵重劍:earth~sabre', '紫薇軟劍~whip', '長生劍', '*倚天劍', '*軒轅劍:holy_zen', '*誅仙劍:metal', '*戮仙劍:fire', '*陷仙劍:poison_yin', '*絕仙劍:lightning'],
  sabre: ['柴刀', '樸刀', '雁翎刀', '柳葉刀', '鬼頭刀', '九環刀', '斬馬刀', '苗刀', '金背砍山刀', '紫金八卦刀', '斷水刀:water', '霜月刀:ice', '修羅刀:poison_yin', '破軍刀', '冷月寶刀:ice', '血刀:poison_yin', '鴛刀', '鴦刀', '碧玉刀:wood', '圓月彎刀', '飛刀~brush', '*屠龍刀:metal', '*青龍偃月刀:wood', '*三尖兩刃刀:lightning'],
  fist: ['鐵指虎', '牛皮拳套', '鐵砂掌套~palm', '金絲手套', '玄鐵護腕', '虎頭拳套', '赤焰拳套:fire', '寒冰綿掌套:ice~palm', '烏蠶手套:poison_yin', '天蠶手套', '金剛拳套:holy_zen', '大力金剛鐲:holy_zen', '龍爪手~claw', '鷹爪鉤~claw', '白虎爪:metal~claw', '玄武鐵掌:earth~palm', '降龍護臂~palm', '如來佛手套:holy_zen~palm', '混元護手~palm', '九陰爪套:poison_yin~claw', '*乾坤圈:metal', '*混天綾:fire~whip'],
  pole: ['紅纓槍', '白蠟桿', '齊眉棍', '混鐵棍', '盤龍棍', '鐵槍', '梨花槍', '霸王槍', '虎頭湛金槍', '鳳翅鎏金鏜', '降魔杵:holy_zen', '龍頭拐杖', '紫金棍', '*方天畫戟', '*丈八蛇矛', '*龍膽亮銀槍', '*瀝泉槍:water', '*火尖槍:fire', '*打狗棒:wood', '*如意金箍棒:earth', '*九齒釘耙:earth', '*盤古斧:earth~sabre'],
  exotic: ['鐵骨扇', '玉骨摺扇', '判官筆', '春秋筆:holy_zen', '軟鞭~whip', '九節鞭~whip', '流星錘~fist', '玉簫:water', '碧玉簫:wood', '拂塵:holy_zen~whip', '峨嵋刺~sword', '多情環~fist', '離別鉤~claw', '冰魄銀針:ice', '透骨釘', '袖箭', '紫金鈴:lightning', '神農藥鋤:wood~whip', '*孔雀翎', '*芭蕉扇:wind', '*打神鞭:lightning~whip', '*伏羲琴:water'],
  head: ['竹編斗笠', '布巾', '青絲束髮帶', '銀簪', '玉冠', '狐尾髮簪', '雪蠶面紗', '紗帷斗笠', '道冠', '蓮花冠', '星冠', '九梁冠', '天師冠', '毗盧帽', '獬豸冠', '虎頭盔', '鳳翅盔', '龍角盔', '鳳冠', '*紫金冠', '*緊箍', '*束髮紫金冠'],
  body: ['粗布短打', '俠客勁裝', '青衫', '儒衫', '道袍', '袈裟', '鶴氅', '雲錦長衫', '羽衣霓裳', '五行靈袍', '星辰法袍', '血煞魔袍:poison_yin', '金絲甲:metal', '烏蠶衣', '明光鎧', '山文甲', '天蠶寶衣', '*軟蝟甲', '*錦襴袈裟:holy_zen', '*八卦紫綬仙衣', '*鎖子黃金甲:metal', '*天衣無縫'],
  legs: ['綁腿褲', '燈籠褲', '馬褲', '羅漢褲', '百褶裙', '襦裙', '戰裙', '獸皮裙', '冰綃裙:ice', '紫綃裙', '霓裳裙', '雲錦仙裙', '蟒紋袴', '護膝', '鐵護腿', '金絲腿甲:metal', '星紋護脛', '赤焰護膝:fire', '*蓮台裳:holy_zen', '*虎皮裙'],
  feet: ['草鞋', '布鞋', '皮靴', '快靴', '雪地靴:ice', '鐵頭靴', '虎頭靴', '無影靴', '追風靴:wind', '千里靴', '草上飛:wind', '飛龍靴', '踏雲靴', '登雲履', '蓮花履', '凌波仙履:water', '*步雲履', '*藕絲步雲履', '*風火輪:fire', '*神行甲馬:wind'],
  jewel: ['平安符', '銅錢串', '香囊', '長命鎖', '手鐲', '戒指', '耳璫', '念珠', '佛珠:holy_zen', '玉珮', '玉墜', '瓔珞', '夜明珠', '玲瓏塔墜', '辟火珠:fire', '九龍玉佩', '五行靈珠串', '*定風珠:wind', '*避水珠:water', '*女媧石:earth', '*通靈寶玉'],
  artifact: ['八卦羅盤', '銅鏡', '陰陽鏡', '乾坤袋', '木魚', '法鈴', '玉如意', '聚寶盆', '拂塵', '*照妖鏡', '*崑崙鏡', '*紫金紅葫蘆:fire', '*玉淨瓶:water', '*捆仙繩', '*番天印:earth', '*崆峒印:earth', '*東皇鐘:metal', '*混元金斗', '*落寶金錢:metal', '*煉妖壺', '*神農鼎:wood', '*昊天塔', '*山河社稷圖'],
  mount: ['老青驢', '黃驃馬', '絕影', '汗血寶馬:fire', '白鹿:wood', '仙鶴:wind', '青鸞:wind', '白澤', '麒麟', '火麒麟:fire', '白虎:metal', '玄龜:water', '金翅大鵬:wind', '*赤兔馬:fire', '*的盧', '*烏騅', '*照夜玉獅子', '*白龍馬:water', '*青牛:earth', '*九色鹿', '*四不像', '*哮天犬'],
  token: ['問道牌', '薦書', '外門令', '內門令', '長老令', '掌門令', '鏢局令旗', '通關文牒', '虎符', '閻王帖', '英雄帖', '天機令', '敕令符', '天師令', '青州令', '雲夢令', '黑木令', '賞善罰惡令', '*武林盟主令', '*聖火令', '*玄鐵令']
};
const BASE_TAB = {};   // cat → [{ i, n, el, fam, heir }]
for (const c in BASES) BASE_TAB[c] = BASES[c].map((s, i) => {
  const heir = s[0] === '*'; let r = heir ? s.slice(1) : s, fam = null, el = null;
  const ti = r.indexOf('~'); if (ti >= 0) { fam = r.slice(ti + 1); r = r.slice(0, ti); }
  const ci = r.indexOf(':'); if (ci >= 0) { el = r.slice(ci + 1); r = r.slice(0, ci); }
  return { i, n: r, el, fam: fam || CATS[c].fam || null, heir };
});

// ---- 隨機 ------------------------------------------------------------------------------------------------------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pickW = (R, arr, wf) => { let tot = 0; for (const x of arr) tot += wf(x); let r = R() * tot; for (const x of arr) { r -= wf(x); if (r <= 0) return x; } return arr[arr.length - 1]; };
const pick = (R, arr) => arr[Math.floor(R() * arr.length) % arr.length];

// ---- 生成 ------------------------------------------------------------------------------------------------------
// opts: { seed, cat, base (index or name), grade, qual, minGrade, maxGrade, heir (true: allow 傳世), owned: { 'cat.i': 1 } }
function roll(opts) {
  const o = opts || {};
  const seed = (o.seed != null ? o.seed : Math.floor(Math.random() * 4294967296)) >>> 0, R = rng(seed);
  const cat = o.cat && CATS[o.cat] ? o.cat : pick(R, Object.keys(CATS).filter(c => c !== 'token'));
  let g = o.grade != null ? Math.max(0, Math.min(4, o.grade | 0)) : pickW(R, GRADES.filter(x => x.id >= (o.minGrade | 0) && x.id <= (o.maxGrade == null ? 4 : o.maxGrade)), x => [50, 28, 14, 6, 2][x.id]).id;
  const tab = BASE_TAB[cat], owned = o.owned || {};
  let b = null;
  if (o.base != null) b = typeof o.base === 'number' ? tab[o.base] : tab.find(x => x.n === o.base);
  if (!b) {
    const canHeir = (o.heir || g >= 3) && R() < (o.heir ? 1 : .03);
    const pool = tab.filter(x => (canHeir ? x.heir : !x.heir) && !(x.heir && owned[cat + '.' + x.i]));
    b = pool.length ? pick(R, pool) : pick(R, tab.filter(x => !x.heir));
  }
  if (b.heir && g < 3) g = 3;
  // quality: 傳世器 fixed 傳說+, otherwise weighted
  let q = o.qual != null ? Math.max(0, Math.min(5, o.qual | 0)) : b.heir ? (R() < .25 ? 5 : 4) : pickW(R, QUALS, x => x.weight * (x.id >= 4 ? 1 + g * .5 : 1)).id;
  // elements
  let els = [];
  if (o.els) els = o.els.filter(e => ELS[e]).slice(0, 2);
  else if (!(R() < NOEL_P[g] && !b.el)) {
    const e1 = b.el && R() < .7 ? b.el : pick(R, EL_IDS); els.push(e1);
    if (R() < DUAL_P[g]) { const e2 = pick(R, EL_IDS.filter(e => e !== e1)); els.push(e2); }
  }
  // affixes
  let af = [];
  if (o.af) af = o.af.filter(i => AFFIXES[i]);
  else {
    const [mn, mx, pm] = AFFIX_N[g], n = mn + (mx > mn && R() < pm ? mx - mn : 0);
    const ok = AFFIXES.map((a, i) => i).filter(i => AFFIXES[i][1] !== 'leg' || g >= 3);
    for (let k = 0; k < n; k++) { const free = ok.filter(i => !af.includes(i) && !af.some(j => AFFIXES[j][1] === AFFIXES[i][1] && Object.keys(AFFIXES[j][2])[0] === Object.keys(AFFIXES[i][2])[0])); if (!free.length) break; af.push(pick(R, free)); }
  }
  return { cat, b: b.i, g, q, els, af, seed, up: 0 };
}
function fmt(n) { return Math.abs(n) >= 10 ? Math.round(n) : Math.round(n * 10) / 10; }
// derive the ITEMS entry for a spec (pure)
function make(spec) {
  const C = CATS[spec.cat], B = BASE_TAB[spec.cat] && BASE_TAB[spec.cat][spec.b]; if (!C || !B) return null;
  const G = GRADES[spec.g] || GRADES[0], Q = QUALS[spec.q] || QUALS[1], els = (spec.els || []).filter(e => ELS[e]);
  const k = G.mult * Q.mult * (1 + .08 * (spec.up | 0));
  const it = { kind: 'gear', slot: C.slot, gen: true, cat: spec.cat, grade: spec.g, qual: spec.q, els: els.slice(), heir: !!B.heir, fam: B.fam, base: B.n, short: B.n };
  for (const s in C.base) {
    const v = C.base[s] * (s === 'move' || s === 'dodge' || s === 'crit' || s === 'cdr' || s === 'critDmg' ? (1 + (k - 1) * .35) : k);
    it[s] = s === 'atk' || s === 'spellAtkFlat' || s === 'hp' || s === 'pdef' ? Math.round(v) : fmt(v);
  }
  it.element = els[0] || 'physical';
  // mods: element passives + affixes (+ 相生 bonus)
  const mods = {};
  const add = (m, v) => { mods[m] = fmt((mods[m] || 0) + v); };
  const sheng = els.length === 2 && pairKind(els[0], els[1]) === 'sheng' ? 1.1 : 1;
  for (const e of els) { const [m, v] = ELS[e].mod; add(m, v * (1 + G.w * .5) * sheng); }
  for (const i of spec.af || []) { const a = AFFIXES[i]; if (!a) continue; for (const m in a[2]) add(m, a[2][m] * (1 + G.w * .15) * (Q.w > 0 ? 1 + Q.w * .2 : 1)); }
  it.mods = mods;
  // name
  const elTag = els.length ? '［' + els.map(e => ELS[e].n).join('') + '］' : '';
  const prefix = B.heir ? '' : (spec.af && spec.af.length ? AFFIXES[spec.af[0]][0] : '');
  const qw = B.heir ? '' : Q.word;
  it.name = '［' + G.n + '］' + elTag + prefix + qw + B.n + ((spec.up | 0) > 0 ? ' +' + spec.up : '');
  it.plain = prefix + qw + B.n;
  const pk = els.length === 2 ? pairKind(els[0], els[1]) : '';
  const pn = els.length === 2 ? (PAIR_NAME[els[0] + '+' + els[1]] || PAIR_NAME[els[1] + '+' + els[0]] || '') : '';
  const affTx = (spec.af || []).map(i => AFFIXES[i] && AFFIXES[i][0].replace(/的$/, '')).filter(Boolean).join('・');
  it.desc = G.n + Q.n + C.n + (B.heir ? '・傳世器' : '') + (els.length ? '・[' + els.map(e => ELS[e].n).join('/') + ']' + (pn ? pn : '') + (pk === 'sheng' ? '（相生）' : pk === 'ke' ? '（相剋）' : '') : '') + (affTx ? '・詞綴：' + affTx : '');
  it.sell = Math.round((12 + spec.g * spec.g * 40) * Q.mult);
  it.vfx = vfxTier(spec);
  return it;
}
// VFX 強度分數 I ＝ 品階權重 ＋ 品質權重 ＋ 強化 × 0.15 → L0–L5
function vfxScore(spec) { return (GRADES[spec.g] || GRADES[0]).w + (QUALS[spec.q] || QUALS[1]).w + (spec.up | 0) * .15; }
function vfxTier(spec) { const I = vfxScore(spec); return I >= 4.5 ? 5 : I >= 3.5 ? 4 : I >= 2.5 ? 3 : I >= 1.5 ? 2 : I >= .5 ? 1 : 0; }
XX.gearGen = {
  roll, make, vfxScore, vfxTier, pairKind, rng,
  GRADES, QUALS, ELS, EL_IDS, AFFIXES, CATS, BASES: BASE_TAB,
  counts: () => { const o = {}; for (const c in BASE_TAB) o[c] = BASE_TAB[c].length; return o; }
};
