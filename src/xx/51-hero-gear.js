// src/xx/51-hero-gear.js — 裝備 → 漣月手上的兵器與身上的衣色（XX.heroGear）。純對照表，不碰 WebGL；51-hero-body.js 來問「現在該長怎樣」。
//   weaponOf(id)  → { id, tier, elements } 或 null（空手）   lookup(名稱, 類別) → 21 把兵器之一   robeTint(id) → { 色槽: '#hex' }
// 只決定外觀：招式熟練與數值仍由 62-realm 的 weaponType() 等決定，這裡不改任何數字。說明見 docs/modules/lianyue.md「兵器與法衣」。
const XX = window.XX; if (!XX) return;
const G = XX.heroGear = {};

// 每一件兵器：名稱 → 她的兵器（劍 太素／裂嶽重劍／凰羽彎刃／蟠龍波刃／星闕雙鋒／古劍，刀 雁翎／偃月／天狼／長風／本命／妖刀，長兵 齊眉／定海／九環／龍首／玉蓮，拳 金剛／虎魄／天蠶）
const BY = {
  // 劍
  taisu: '青鋒劍 龍泉劍 太阿劍 承影劍 含光劍 君子劍 淑女劍 長生劍 倚天劍 誅仙劍 青竹蜂雲靈劍',
  gujian: '湛盧劍 純鈞劍 魚腸劍 干將劍 七星龍淵 軒轅劍',
  liyue: '巨闕劍 玄鐵重劍 絕仙劍 玄鐵長劍',
  huangyu: '莫邪劍 赤霄劍 碧血劍 戮仙劍',
  panlong: '金蛇劍 紫薇軟劍 青釭劍 軟鞭 九節鞭',
  xingque: '宵練劍 陷仙劍 庚金太白誅邪劍',
  mujian: '天師桃木雷符劍',
  // 刀
  yanling: '柴刀 樸刀 雁翎刀 柳葉刀 斷水刀 精鋼快意刀',
  dadao: '鬼頭刀 九環刀 金背砍山刀 紫金八卦刀 青龍偃月刀 三尖兩刃刀 盤古斧',
  changdao: '斬馬刀 苗刀 霜月刀 破軍刀',
  wandao: '圓月彎刀 冷月寶刀 鴛刀 鴦刀 離別鉤',
  benming: '碧玉刀 屠龍刀 飛刀',
  yaodao: '修羅刀 血刀',
  // 長兵
  qimei: '白蠟桿 齊眉棍 盤龍棍 水火棍 烏木棍 打狗棒 神農藥鋤 拂塵 紅纓槍 鐵槍 梨花槍',
  dinghai: '混鐵棍 紫金棍 如意金箍棒 熟銅棍 鑌鐵棍 打神鞭 霸王槍 龍膽亮銀槍 瀝泉槍',
  xizhang: '降魔杵 鳳翅鎏金鏜 九齒釘耙 方天畫戟 紫金鈴',
  longshou: '龍頭拐杖 虎頭湛金槍 丈八蛇矛 火尖槍',
  yulian: '神農骨火丹藥杖 玉簫 碧玉簫 判官筆 春秋筆 伏羲琴 玄陰離火雙儀扇 鐵骨扇 玉骨摺扇 芭蕉扇 孔雀翎',
  // 拳
  jingang: '鐵指虎 牛皮拳套 鐵砂掌套 玄鐵護腕 赤焰拳套 金剛拳套 大力金剛鐲 玄武鐵掌 降龍護臂 如來佛手套 混元護手 乾坤圈 多情環 流星錘',
  hupo: '虎頭拳套 龍爪手 鷹爪鉤 白虎爪 九陰爪套 白虎噬血妖爪套 峨嵋刺',
  tiancan: '金絲手套 寒冰綿掌套 烏蠶手套 天蠶手套 混天綾 冰魄銀針 透骨釘 袖箭'
};
const NAME = {}; for (const id in BY) for (const n of BY[id].split(' ')) NAME[n] = id;
// 名稱沒列到的（日後新增、伺服器資料）：先看字面，再看類別
const WORDS = [[/重劍|巨/, 'liyue'], [/軟劍|蛇|鞭/, 'panlong'], [/雙劍|雙鋒/, 'xingque'], [/木劍|桃木/, 'mujian'], [/劍/, 'taisu'], [/偃月|大刀|斧|環刀/, 'dadao'], [/彎刀|鉤/, 'wandao'], [/長刀|苗刀|斬馬/, 'changdao'], [/妖刀|血|魔刀/, 'yaodao'], [/刀/, 'yanling'],
  [/爪|刺/, 'hupo'], [/絲|蠶|綾|針|釘|箭/, 'tiancan'], [/拳|掌|手套|護腕|護手|環|圈|錘/, 'jingang'], [/杖|拐/, 'longshou'], [/杵|禪|鏟|戟|耙/, 'xizhang'], [/扇|簫|笛|琴|筆|翎/, 'yulian'], [/鐵棍|金棍|銅棍|槍|矛/, 'dinghai'], [/棍|棒|桿|槍|塵|鋤/, 'qimei']];
const CAT = { sword: 'taisu', sabre: 'yanling', fist: 'jingang', pole: 'qimei', exotic: 'yulian' };
G.lookup = function (name, cat) {
  const n = String(name || ''); if (Object.prototype.hasOwnProperty.call(NAME, n)) return NAME[n];
  for (const [re, id] of WORDS) if (re.test(n)) return id;
  return Object.prototype.hasOwnProperty.call(CAT, cat) ? CAT[cat] : 'taisu';
};
G.names = () => Object.assign({}, NAME);

// 固定的老裝備沒有品階欄位：[品階 0–4, 屬性…]
const FIXED = {
  woodSword: [0], eq_wp_01: [0, 'metal'], eq_wp_02: [1, 'metal'], eq_wp_06: [2, 'wood'], eq_wp_07: [2, 'wood', 'lightning'], eq_wp_09: [3, 'fire', 'poison_yin'], eq_wp_10: [3, 'metal'], eq_wp_12: [3, 'wood', 'fire'], eq_wp_14: [4, 'metal'],
  eq_rb_01: [0, 'earth'], eq_rb_02: [1, 'wood'], eq_rb_06: [2, 'wood'], eq_rb_07: [2, 'earth'], eq_rb_09: [3, 'fire', 'ice'], eq_rb_14: [4, 'metal']
};
G.fixed = FIXED;
const EL = ['metal', 'wood', 'water', 'fire', 'earth', 'ice', 'wind', 'lightning', 'holy_zen', 'poison_yin'];
const item = id => { const T = XX.townLife; return id && T && T.items && Object.prototype.hasOwnProperty.call(T.items, id) ? T.items[id] : null; };
/** 裝備編號 → { grade 0–4, els 最多兩種, name 基底名稱, cat } */
function spec(id) {
  const it = item(id); if (!it) return null; const f = FIXED[id];
  let g = f ? f[0] : it.grade, e = f ? f.slice(1) : Array.isArray(it.els) && it.els.length ? it.els : it.element ? [it.element] : [];
  if (typeof g !== 'number' || !isFinite(g)) g = 0;
  return { grade: Math.min(4, Math.max(0, g | 0)), els: e.filter((x, i) => EL.indexOf(x) >= 0 && e.indexOf(x) === i).slice(0, 2), name: it.base || it.name || '', cat: it.cat || '' };
}
G.spec = spec;
G.weaponOf = function (id) { const s = spec(id); return s ? { id: G.lookup(s.name, s.cat), tier: s.grade, elements: s.els } : null; };

// 法衣：不換款式，只把還沒親自染過的地方帶上五行色澤，品階越高越鮮明、金飾越亮。不存檔
const RC = { metal: '#d9b45a', wood: '#4f9f6c', water: '#3f86c8', fire: '#d0503c', earth: '#a9793f', ice: '#7cc3e0', wind: '#5fc0a2', lightning: '#8a6bd6', holy_zen: '#dcb85a', poison_yin: '#7fae3c' };
const GOLD = ['#a98f66', '#c9ab74', null, '#e6bd62', '#f3cd72'], K = [.22, .42, .58, .72, .85];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => { a = rgb(a); b = rgb(b); return '#' + a.map((x, i) => Math.round(x + (b[i] - x) * k).toString(16).padStart(2, '0')).join(''); };
G.mix = mix;
G.robeTint = function (id) {
  const s = spec(id); if (!s) return null; const k = K[s.grade], c = s.els[0] && RC[s.els[0]], d = (s.els[1] && RC[s.els[1]]) || c, o = {};
  if (GOLD[s.grade]) o.gold = GOLD[s.grade];
  // 不從原本的青色往五行色混（紅＋青會變成灰泥）：低階是同色相的粗布淡染，高階才是正色
  if (c) { const dye = (x, pale) => mix(mix(x, pale, .58), x, k), deep = mix(d, '#1c1b26', .55); Object.assign(o, { a_teal: dye(c, '#d2cdc2'), a_navy: mix(mix(deep, '#45434f', .7), deep, k), a_main: mix('#f4f4f1', c, k * .09), jade: dye(d, '#e6e4d8'), b_veil: mix('#eeedf2', c, k * .36), b_sash: dye(c, '#d2cdc2'), b_main: mix('#f6f5fb', c, k * .07) }); }
  return o;
};
const worn = slot => { try { const s = XX.townLife && XX.townLife.state, g = s && s.gear && s.gear[slot]; return (g && g.id) || null; } catch (e) { return null; } };
/** 現在身上的：{ weapon, tint }。沒有配兵器時 weapon 是 null（由 heroTune.weapon.none 決定拿什麼） */
G.now = () => ({ weapon: G.weaponOf(worn('blade')), tint: G.tintOff ? null : G.robeTint(worn('robe')) });
