// 86-d-item-page.js — 行囊・道具頁：分類、圖格、物品卡（裝備另頁，見 86-equip-ui.js）
// Pictures come from XX.itemIcons; every action goes through XX.townLife (useItem), so rules and cooldowns live there.
// API XX.itemPage { open(id?), close(), toggle(), isOpen(), catOf(id), icon(id, px), sources(id), uses(id), idOf(name) } — docs/modules/bag.md
const XX = window.XX;
const TL = XX && XX.townLife, I = XX && XX.itemIcons;
if (!TL || !TL.items || !I) return;
const D = document, ITEMS = TL.items, PL = XX.player;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const isGear = id => { const it = ITEMS[id]; return !it || !!it.gen || !!TL.gearSlotOf(it); };
const iname = id => (ITEMS[id] ? ITEMS[id].name : id);
/** Paint the pictures of a small part of the page at once instead of waiting in the queue behind the grid. */
const paint = n => { for (const c of n.querySelectorAll('canvas.xx-ii:not([data-ok])')) { c.dataset.ok = 1; const i = c.dataset.ii, x = i[1] === ':' && I.engine.ext[i[0]]; if (x) x.draw(c.getContext('2d'), i, c.width); else c.getContext('2d').drawImage(I.canvas(i, c.width), 0, 0, c.width, c.height); } };
/** Picture html for lists elsewhere (equipment on its slot plate); '' for unknown ids, so callers can use it blindly. */
const icon = (id, px, key) => (!ITEMS[id] ? '' : !isGear(id) ? (key && XX.itemVar ? XX.itemVar.tag(id, px || 28, key) : I.tag(id, px || 28)) : XX.gearIcons ? XX.gearIcons.tag(id, px || 28, { plate: true }) : '');
// ---- equipment in long lists: a dark seat in the markup, the picture once the row comes near the visible part ----
const ref = s => { if (s[0] !== '@') return s; const a = s.slice(1).split(','); return { cat: a[0], b: +a[1], g: +a[2], q: +a[3], els: a[4] ? a[4].split('-') : [] }; };
/** r: an item id or { cat, b, g, q, els }. Call gearFill(scroller) after the markup is in the page. */
function gearTag(r, px) { const G = XX.gearIcons, k = G ? G.key(r) : ''; return k ? '<span class="xx-gl" data-gl="' + esc(typeof r === 'string' ? r : '@' + [r.cat, r.b, r.g | 0, r.q == null ? 1 : r.q, (r.els || []).join('-')].join()) + '" data-k="' + k + '" data-p="' + px + '" style="width:' + px + 'px;height:' + px + 'px"></span>' : ''; }
const eyes = new WeakMap(), fillOne = e => { if (!e.firstChild) e.innerHTML = XX.gearIcons.tag(ref(e.dataset.gl), +e.dataset.p, { plate: true }); };
function gearFill(root) {
  let io = eyes.get(root); if (io) io.disconnect(); else if (window.IntersectionObserver) eyes.set(root, io = new IntersectionObserver(L => { for (const x of L) if (x.isIntersecting) { io.unobserve(x.target); fillOne(x.target); } }, { root, rootMargin: '140px 0px' }));
  const k = Math.min(2, window.devicePixelRatio || 1); for (const e of root.querySelectorAll('.xx-gl:empty')) if (!io || XX.gearIcons.cached(ref(e.dataset.gl), Math.round(e.dataset.p * k))) fillOne(e); else io.observe(e);
}
/** Pieces named in a text, as things gearIcons understands: 「［地品］［火雷］絕仙劍 +9」 or the name of a fixed piece. Works for pieces that are gone or belong to others. */
let bases = null;
function gearIn(t) {
  const G = XX.gearGen, o = []; if (!G || !XX.gearIcons || !t) return o;
  if (!bases) { bases = []; for (const c in G.BASES) G.BASES[c].forEach((b, i) => bases.push([b.n, c, i])); bases.sort((a, b) => b[0].length - a[0].length); }
  for (const m of t.matchAll(/［([^］]+)］(?:［([^］]+)］)?([^\s　、，。：；「」（）［+＋]+)/g)) { const g = G.GRADES.findIndex(q => q.n === m[1]), b = g < 0 ? null : bases.find(q => m[3].endsWith(q[0])); if (b) o.push({ cat: b[1], b: b[2], g, q: 1, els: m[2] ? [...m[2]].map(c => G.EL_IDS.find(e => G.ELS[e].n === c)).filter(Boolean).slice(0, 2) : [] }); }
  if (!o.length) for (const id of XX.gearIcons.FIX ? Object.keys(XX.gearIcons.FIX) : []) if (ITEMS[id] && ITEMS[id].name && t.includes(ITEMS[id].name)) o.push(id);
  return o;
}

// =====================================================================================================
// 1. 分類
// =====================================================================================================
const CATS = [['all', '全部', 'ui_all'], ['pill', '丹藥', 'ui_pill'], ['herb', '靈草', 'ui_herb'], ['ore', '礦材', 'ui_ore'], ['beast', '妖材', 'ui_beast'], ['spirit', '靈物法材', 'ui_spirit'], ['misc', '食糧雜用', 'ui_food'], ['seed', '種子', 'ui_seed'], ['quest', '任務', 'ui_quest']];
const CAT_N = {}; CATS.forEach((c, i) => { CAT_N[c[0]] = [c[1], i]; });
const LIST = {
  herb: 'herb honeysuckle mint tr_01 tr_02 tr_03 tr_03r tr_04 tr_05 tr_06 tr_07 tr_08 tr_09 tr_10 tr_11 tr_12 mj_jade mj_ginseng mj_thunderfire dt_03',
  ore: 'it_25 oldIron tr_18 tr_19 tr_20 tr_22 tr_23 tr_24 tr_25 tr_27 mt_sand it_50 it_51 it_52',
  beast: 'zlMarrow foxPelt toadVenom wolfFang boarHide spiderSilk treeHeart tigerBone harePelt q_maple_core q_jiao_scale q_ember_leaf tr_33 tr_34 tr_35 tr_36 tr_37 tr_38 tr_39',
  misc: 'ration qingcha spiritFish hareMeat wood bamboo oldCoin antiqueCoin it_40 it_43 it_44 fert_spirit',
  spirit: 'tr_45 lingquan dt_02 it_compass it_aura_talisman'
};
const MAP = {}; for (const k in LIST) for (const id of LIST[k].split(' ')) MAP[id] = k;
function catOf(id) {
  if (MAP[id]) return MAP[id]; const it = ITEMS[id]; if (!it) return 'misc';
  if (it.kind === 'quest') return 'quest'; if (/^seed_/.test(id)) return 'seed'; if (/^crop_/.test(id)) return 'misc';
  if (it.kind === 'pill' || it.kind === 'brk' || /^(pill|dt)_/.test(id)) return 'pill'; if (it.kind === 'treasure') return 'herb'; if (it.kind === 'use') return 'misc';
  const n = it.name; return /種$/.test(n) ? 'seed' : /草|花|參|芝|果$/.test(n) ? 'herb' : /鐵|礦|銅|石$/.test(n) ? 'ore' : /皮|骨|牙|角|鱗|妖丹|絲$/.test(n) ? 'beast' : 'spirit';
}
const GN = ['', '凡品', '靈品', '玄品', '地品', '天品'], grade = id => I.grade(id);

// =====================================================================================================
// 2. 說明、效果、來源與用途（一律取自遊戲資料；查不到就不寫）
// =====================================================================================================
const LORE = {
  pill_01: '江湖名門賜予外門弟子的鍛骨藥丸。', pill_02: '助武者引出第一縷先天真氣。', pill_03: '卡在先天極限的老江湖，夢裡都在找它。', pill_04: '將凡塵內力與經脈一併洗鍊，化作靈脈。', pill_05: '各宗大比頭名爭搶的靈丹。', pill_06: '散修常以多枚降塵丹拼命衝擊築基。', pill_07: '百種靈藥於一爐九轉而成，開爐時天降丹香。', pill_08: '即使結丹失敗，也能護住幾分修為。', pill_09: '古方所煉，丹成渾圓無瑕。', pill_11: '走鏢武館最實用的外傷藥粉。', pill_12: '廣濟武林的療傷靈藥。', pill_13: '激戰中續航內力的藥散。', pill_14: '名震江湖的療傷聖藥。', pill_16: '散修口袋裡最常備的丹。', pill_41: '大戶子弟用來堆砌根基的藥。', pill_47: '擴寬丹田的奇丹。',
  tr_01: '葉呈七瓣鋸齒，汁液凝血有奇效。', tr_02: '根鬚完整如人形，百年火候已具微弱靈氣。', tr_03: '花瓣潔白如玉，凌晨吐露一滴無瑕靈露。', tr_04: '生於終年積雪的冰峰，花心清香刺骨。', tr_05: '紫金色九層菌蓋，宛若仙芝臨世。', tr_06: '形似紫毛小猴，散發奇異甜香。', tr_07: '透明如白玉，咬開流出濃郁白髓。', tr_08: '花心流淌墨綠毒蜜，方圓三丈不生蟲鳥。', tr_09: '據傳受真龍血滴滋養而生，通體赤紅滾燙。', tr_10: '通體盤如金龍，藥力極為厚重。', tr_11: '三葉青蓮相伴而生，散發驅除雜念之清氣。', tr_12: '葉片如燃燒的鳳羽般捲曲。',
  tr_18: '色澤漆黑，份量比尋常鐵沉十倍。', tr_19: '冰涼刺骨的銀藍礦晶。', tr_20: '生於靈脈深處、導靈極佳的碧綠寶玉。', tr_21: '遭天雷劈中而不死，反而化晶的桃樹心。', tr_22: '觸手溫熱如火炭，導火極快。', tr_23: '透明中閃爍銀色波紋的奇異礦石。', tr_24: '白金神鐵，僅氣息便可割裂皮肉。', tr_25: '自星空墜落的玄黑神鐵。', tr_27: '戰場怨血滲入地底，萬載凝結而成。', tr_33: '火紅圓潤，仍散著熾熱靈力。', tr_34: '千年毒蜈的毒腺結晶。', tr_35: '韌性驚人、水火難侵的妖蛟主筋。', tr_36: '殺伐氣息極重的妖丹。', tr_37: '厚足三寸，堅勝精鐵。', tr_38: '萬載冰蠶吐絲結成的晶瑩神繭。', tr_39: '吸食妖血吐出的暗紅絲線。',
  tr_45: '地底岩漿孕育的穩定火種。', tr_46: '一滴重若千鈞的極陰神水。', tr_47: '被玉瓶封住的一線紫雷。', tr_50: '歷萬年滴落匯聚的乳白玉液。', tr_53: '沉重無浮力、專蝕靈光的漆黑冥水。', tr_55: '殘留一絲鋒銳劍意的水墨拓片。', tr_62: '武道強者破碎虛空時留下的真意結晶。', it_24: '宗門長老方能持有。', it_25: '凡間鐵匠與低階器修常用。', it_41: '羊皮卷上繪有詭秘的山川走勢。', it_43: '刀客劍俠開戰前習慣性的動作。', it_44: '書院與佛寺打坐時常燃的線香。', it_50: '灰白透明，蘊含一絲天地靈氣。', it_51: '碧綠晶石，靈氣濃郁十倍。', it_52: '光芒純淨的無瑕仙石。', it_56: '青玉小劍造型，刻有持令者的神識印記。', it_57: '雕有八卦雷紋的紫銅腰牌。', it_58: '以四階虎牙穿繩製成。', it_59: '觸手陰寒刺骨的血玉鬼牌。', it_61: '透出淡淡藥香的翡翠牌。'
};
const EFF = { pill_45: '服下增修為 +280', pill_47: '服下增修為 +180' };       // amounts fixed in TL.useItem
function effectOf(id) {
  const it = ITEMS[id], b = it.buff && TL.buffs[it.buff];
  if (b) return b.name + '：' + b.desc + '，持續 ' + Math.round(b.dur / 60) + ' 分鐘';
  const p = it.kind === 'pill' && XX.DB.pill && XX.DB.pill[id]; if (p && p.name === it.name && p.desc) return p.desc;      // what the pill really does
  if (EFF[id]) return EFF[id]; return it.kind === 'pill' || it.kind === 'brk' || it.kind === 'treasure' || it.kind === 'use' ? it.desc || '' : '';
}
const nameIdx = {}; let nameN = 0;
/** Item id from its display name (non-equipment only). */
function idOf(name) { const n = Object.keys(ITEMS).length; if (n !== nameN) { nameN = n; for (const k in ITEMS) if (!isGear(k) && !nameIdx[ITEMS[k].name]) nameIdx[ITEMS[k].name] = k; } return Object.prototype.hasOwnProperty.call(nameIdx, name) ? nameIdx[name] : null; }

const few = (a, n) => { a = [...new Set(a)]; return a.slice(0, n || 4).join('、') + (a.length > (n || 4) ? ' 等' : ''); };
const TOWN = { ye: ['葉郎中', ['pill_11', 'pill_12', 'pill_13', 'pill_01', 'tr_02']], wu: ['吳貨郎', ['ration', 'harePelt', 'boarHide', 'spiderSilk', 'it_25', 'it_aura_talisman', 'it_compass', 'mt_sand']], zhou: ['周鐵匠', ['it_25', 'it_43']], xubo: ['徐伯', ['it_44']] };
const mobName = t => { const T = XX.enemySys && XX.enemySys.types && XX.enemySys.types[t]; return T && T.name ? T.name : ''; };
const inMats = (L, id) => !!L && L.some(m => m[0] === id);
const JP = /^mt_jp_/;
// 寫在程式流程裡、沒有資料表可查的來源（各檔 give() 之處）
const MISC_SRC = {
  tr_02: ['掉落', '古木精（少見）'], tr_04: ['掉落', '冰魄精英（少見）'], pill_04: ['掉落', '寒潭、北嶺的精英妖物（少見）'], q_jiao_scale: ['掉落', '寒蛟（主線）'], q_maple_core: ['掉落', '赤楓狼（主線）'], q_ember_leaf: ['掉落', '楓葉妖（主線）'], q_sword_seal_frag: ['掉落', '劍傀（主線）'],
  q2_boat_core: ['飛舟', '沈千帆的差事；鐵無鋒打造'],
  mt_sand: ['煉器', '拆解裝備；精英與首領妖物亦有'], mt_spirit: ['煉器', '拆解地品以上裝備；首領、世界首領、修練塔亦有'], mt_soul: ['煉器', '拆解裝備'],
  dt_01: ['機緣', '回春堂有售；修練塔每十層首通'], dt_02: ['機緣', '世界首領；修練塔每二十五層首通'], dt_03: ['機緣', '世界首領（少見）；天梯榜首'],
  yh_drill: ['掉落', '領主與首領妖物；修練塔每十層首通'], yh_drill2: ['機緣', '世界首領（少見）；修練塔每五十層首通'],
  dan_page: ['機緣', '精英與首領妖物、秘境；丹師考核與丹單亦有'], qi_page: ['機緣', '精英與首領妖物、秘境；煉器坊有售'],
  oldCoin: ['採集', '沈家小院水缸邊'], antiqueCoin: ['鑑定', '舊錢請當鋪錢朝奉過目'], it_18: ['任務', '支線「算錯的人」等劇情'], tr_23: ['掉落', '紫霄雷麟（少見）；支線「赤砂內亂」謝禮一枚'],
  lingquan: ['採集', '寒潭靈泉，一日一份'], spiritFish: ['採集', '湖邊、渠邊捕捉錦紋靈鯉'], fert_spirit: ['靈田', '靈田面板 15 文一份，或以錦紋靈鯉煉製'], harePelt: ['掉落', '野兔'], hareMeat: ['掉落', '野兔'], tr_03: ['煉製', '先天無漏花（生）請葉郎中煉化']
};
function sources(id) {
  const G = {}, add = (k, t) => { if (t) (G[k] = G[k] || []).push(t); }, P = TL.prices || {};
  try {
    if (XX.home && XX.home.cook) XX.home.cook.src(id, add);
    if (XX.cityShop) XX.cityShop.src(id, add);
    const CR = XX.craft; if (CR) for (const r of CR.recipes) if (r.out === id) { const w = r.type === 'alchemy' && XX.dan && XX.dan.whereText ? XX.dan.whereText(r.id) : ''; add('煉製', (r.type === 'alchemy' ? '煉丹' : '煉器') + ' ' + r.reqLv + ' 級' + (w ? '，' + w : '')); }
    for (const k in TOWN) if (TOWN[k][1].includes(id) && P[id]) add('購買', TOWN[k][0] + '（' + P[id] + ' 文）');
    if (XX.dan) for (const v of Object.values(XX.dan.venues)) if (inMats(v.mats, id) || inMats(v.pills, id)) add('購買', v.full);
    if (XX.qzMarket) for (const k of ['mk_clinic', 'mk_shop']) { const f = XX.qzMarket.folk[k], d = f && f.dlg(); if (d && d.cols) for (const c of d.cols[0].items) if (idOf(c.label.replace(/ ×\d+$/, '')) === id) add('購買', '青溪坊市・' + f.name + '（' + c.note + '）'); }
    if (XX.people) for (const n of XX.people.list) { if (inMats(n.shop, id)) add('購買', n.name); for (const s of n.swap || []) if (s[2] === id) add('交換', n.name + '（' + iname(s[0]) + ' ×' + s[1] + '）'); }
    const F = XX.farm; if (F) for (const c of Object.values(F.crops)) { if (c.id === id) add('靈田', '洞府的田栽種' + iname(c.seed) + '（' + ['', '一品', '二品', '三品', '四品'][c.tier] + '以上的田）'); if (c.seed === id) add('靈田', '靈田面板購買（' + c.seedCost + ' 文）'); }
    if (XX.wildHerbs) add('採集', XX.wildHerbs.where(id));
    if (id === 'wood' || id === 'bamboo') add('採集', '鎮外' + (id === 'wood' ? '枯枝' : '竹叢') + '（按 F）'); if (['herb', 'honeysuckle', 'mint', 'tr_01'].includes(id)) add('採集', '鎮外花草');
    if (XX.worldGather) for (const n of XX.worldGather.ecoNodes()) if (n.area) continue; else if (n.drop === id) add('採集', (n.sort ? '黑風礦洞・' : '') + n.name + (n.star ? '（一日一份）' : '')); else if (n.wild && n.wild[0] === id) add('採集', '黑風礦洞・' + n.name + '（稀有）');
    if (['q2_array_stone', 'tr_19', 'tr_22', 'tr_18', 'tr_20', 'it_50'].includes(id)) add('採集', '敲擊山石探礦'); if (['tr_21', 'tr_06', 'tr_01', 'herb', 'wood'].includes(id)) add('採集', '對樹木練功');
    if (XX.ch2World) for (const n of Object.values(XX.ch2World.NODES)) if (n.drops && n.drops.includes(id)) add('採集', '青州・' + n.name); else if (n.rare && n.rare[0] === id) add('採集', '青州・' + n.name + '（稀有）');
    if (TL.drops) for (const t in TL.drops) if (TL.drops[t] === id) add('掉落', mobName(t)); if (id === 'herb') add('掉落', '青冥林妖物');
    if (JP.test(id)) { add('掉落', '各地妖物（少見）'); add('煉器', '拆解同屬性裝備'); }
    if (XX.mijing) for (const m of Object.values(XX.mijing.list)) m.get.forEach((g, t) => { if (g && g[id]) add('秘境', m.name + ' 第' + '一二三'[t - 1] + '重'); });
    if (XX.realm && XX.realm.jiyuan) for (const j of XX.realm.jiyuan) if (j.item === id) add('機緣', '雲夢山中，僅此一回');
    if (XX.fuse && XX.fuseUi) fuseT(XX.fuse.sourcesOf(id).map(r => [r, add]));
    const m = MISC_SRC[id]; if (m) add(m[0], m[1]); if (ITEMS[id].kind === 'quest' && !Object.keys(G).length) add('任務', '劇情與差事所得');
  } catch (e) { XX.logErr('itemPage.sources', e); }
  return Object.keys(G).map(k => [k, few(G[k], 3)]);
}
function uses(id) {
  const G = {}, add = (k, t) => { if (t) (G[k] = G[k] || []).push(t); }, it = ITEMS[id];
  try {
    if (XX.home && XX.home.cook) XX.home.cook.uses(id, add);
    if (XX.cityShop) XX.cityShop.uses(id, add);
    const CR = XX.craft; if (CR) {
      for (const r of CR.recipes) if (inMats(r.mats, id)) add(r.type === 'alchemy' ? '煉丹' : '煉器', r.name);
      for (const t in CR.furnaces) for (const f of CR.furnaces[t]) if (inMats(f.mats, id)) add('爐鼎', '升級「' + f.name + '」');
      const u = CR.upgradeCurve.filter(c => c && c.mat === id); if (u.length) add('淬鍊', '裝備 +' + u[0].lv + (u.length > 1 ? '～+' + u[u.length - 1].lv : ''));
    }
    const CD = XX.craftData; if (CD) { if (Object.values(CD.GEAR_MATS).some(L => L.some(m => inMats(m, id)))) add('煉器', '鍛造裝備'); if (CD.EL_MAT[id]) add('煉器', '定五行（' + XX.gearGen.ELS[CD.EL_MAT[id][0]].n + '）'); if (CD.FIRE_FUEL[id]) add('靈火', '餵養靈火'); }
    if (id === 'dan_page') add('丹方', '替丹方升星'); if (id === 'qi_page') add('器譜', '替器譜升星');
    if (id === 'mt_sand') add('煉器', '重鑄詞綴'); if (id === 'mt_spirit') add('煉器', '裝備開光'); if (id === 'mt_soul') add('煉器', '熔煉鍛造、兌換傳世器'); if (JP.test(id)) add('煉器', '裝備注靈'); if (id === 'it_27') add('煉製', '煉丹、煉器、淬鍊時護爐'); if (/^yh_drill/.test(id)) add('妖核', '為裝備開妖核孔');
    if (XX.farm) for (const c of Object.values(XX.farm.crops)) if (c.seed === id) add('靈田', '種出' + iname(c.id)); if (id === 'fert_spirit') add('靈田', '施肥'); if (id === 'spiritFish') add('靈田', '煉成靈土花肥');
    if (XX.boat && XX.boat.uses) for (const t of XX.boat.uses(id)) add('飛舟', t);
    if (id === 'q2_array_stone') add('青州', '點亮傳送陣眼'); if (id === 'q2_beast_talisman') add('青州', '契約靈獸'); if (id === 'q2_annex_flag') add('青州', '吞併靈脈'); if (id === 'tr_03r') add('煉化', '葉郎中'); if (id === 'oldCoin') add('鑑定', '錢朝奉');
    if (XX.fuse && XX.fuseUi) fuseT(XX.fuse.usesOf(id).map(r => [r, add]));
    if (it.kind === 'brk') add('衝關', id === 'lingquan' ? '引氣入體時作為機緣' : '衝關時在角色面板勾選');
    if (XX.people) for (const n of XX.people.list) for (const s of n.swap || []) if (s[0] === id) add('交換', n.name + '（換' + iname(s[2]) + '）');
    if (it.sell && it.kind !== 'quest') { const F = XX.farm; add('出售', '每份 ' + it.sell + ' 文' + (F && F.crops[id] ? '（一天賣超過 ' + F.buyLimit() + ' 份就跌價）' : '')); }
  } catch (e) { XX.logErr('itemPage.uses', e); }
  return Object.keys(G).map(k => [k, few(G[k], 4)]);
}

// ---- 可服用、使用的數量：有共用冷卻的丹藥與計時增益一次一份，其餘可一次多份（逐份走 TL.useItem，被拒即停） ----
const canUse = id => ['pill', 'treasure', 'use'].includes(ITEMS[id].kind);
function maxUse(id) {
  const it = ITEMS[id], n = TL.has(id); if (it.kind === 'use') return 1;
  if (it.kind === 'pill') return XX.DB.pill && XX.DB.pill[id] ? 1 : Math.min(99, n);
  const f = XX.DB.treasures && XX.DB.treasures[id] && XX.DB.treasures[id].fx; return f && f.medMul ? 1 : Math.min(99, n);
}
// 成色（星等、丹紋）：vk＝指定吃哪一種，null 照設定。只在有兩種以上或不是素品時才出現
let vk = null;
/** 手上最好的成色（沒有星與丹紋就是 '0'）：格子裡的圖畫這一種 */
function bestKey(id) { const SR = XX.stars; if (!SR || !XX.vr || !TL.mix || !(SR.able(id) || SR.isPill(id))) return '0'; let b = '0', q = 0; for (const k in TL.mix(id)) { const v = XX.vr.rank(k); if (v > q) { q = v; b = k; } } return b; }
function mixHTML(id) {
  const SR = XX.stars, P = XX.pills; if (!SR || !TL.mix || !(SR.able(id) || SR.isPill(id))) return ''; const m = TL.mix(id), L = Object.keys(m); if (vk && !m[vk]) vk = null; if (!L.length || (L.length === 1 && L[0] === '0')) return '';
  const b = (k, t) => '<button type="button" data-a="vk" data-v="' + k + '" class="' + ((vk || '') === k ? 'on' : '') + '">' + t + '</button>';
  return '<div class="vr">' + (SR.isPill(id) ? b('', P.use() === 'high' ? '先用好的' : '先用尋常的') : '') + L.map(k => b(k, (SR.isPill(id) ? esc(SR.short(id, k)) : k === '0' ? '零星' : '<i>' + '★'.repeat(+k) + '</i>') + ' ×' + m[k])).join('') + '</div>' + (vk && SR.isPill(id) ? '<p class="lo">' + esc(P.info(id, vk)) + '</p>' : '');
}
/** 三合升品的入口（93-f-fuse-ui.js）：這樣東西能升品、能升階才有鈕 */
function fuseHTML(id) {
  const U = XX.fuse; if (!U || !XX.fuseUi || !U.kindOf(id)) return ''; const b = (a, t) => (U.isKept(id) || !U.barred(id, a) ? '<button type="button" data-a="fuse" data-v="' + a + '">' + t + '</button>' : ''), h = b('q', '三合升品') + b('g', '三合升階'); return h ? '<div class="vr fz">' + h + '</div>' : '';
}
const fuseT = L => { for (const [f, add] of L) { const R = XX.fuse.rec(f); if (R) add('三合', '「' + R.name + '」'); } };
function useMany(id, n) {
  if (vk) n = Math.min(n, TL.mix(id)[vk] | 0);
  let r = '', k = 0;
  for (let i = 0; i < n; i++) { const b = TL.has(id); r = TL.useItem(id, vk); if (TL.has(id) >= b) break; k++; }
  r = typeof r === 'string' && r ? r : '已使用。'; return k > 1 ? r + '（共用了 ' + k + ' 份）' : r;
}

// =====================================================================================================
// 3. 新得標記（存檔鍵 bagui：nw 未看過、sq 得到的先後）
// =====================================================================================================
let SV = null, last = {};
function load() { let v = null; try { v = XX.save.get('bagui', null); } catch (e) { v = null; } const o = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}); v = o(v); SV = { nw: o(v.nw), sq: o(v.sq), n: +v.n || 0, by: ['grade', 'count', 'new'].includes(v.by) ? v.by : 'grade' }; last = Object.assign({}, TL.state && TL.state.bag); }
const save = () => { try { XX.save.set('bagui', SV); } catch (e) { /* storage */ } };
load();
XX.on('saveModeChanged', load); XX.on('state', (s, p) => { if (p === 'title' || s === 'title') load(); });
XX.on('bagChanged', (id, n) => {
  const was = last[id] | 0; last[id] = n | 0;
  if (!isGear(id) && (n | 0) > was) { SV.sq[id] = ++SV.n; if (!was) SV.nw[id] = 1; save(); } else if (!(n > 0) && SV.nw[id]) { delete SV.nw[id]; save(); }
  later();
});

// =====================================================================================================
// 4. 版面
// =====================================================================================================
const CSS = `
#xxBag{--g:#c9a55c;--gl:#efd9a2;--ink:#2a211a;--pp:#efe4ca;--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px);
 position:fixed;inset:0;z-index:60;display:none;font-family:"Noto Serif TC","Songti TC",serif;color:#e9dcc0;user-select:none;-webkit-user-select:none;touch-action:manipulation;
 background:radial-gradient(60% 50% at 18% 0,rgba(126,104,74,.22),transparent 70%),radial-gradient(50% 60% at 88% 100%,rgba(96,42,32,.3),transparent 70%),linear-gradient(165deg,#241b16,#150f0c 60%,#1b120e)}
#xxBag.on{display:block}
#xxBag:before{content:"";position:absolute;inset:calc(6px + var(--st)) calc(6px + var(--sr)) calc(6px + var(--sb)) calc(6px + var(--sl));border:1px solid rgba(201,165,92,.38);border-radius:3px;pointer-events:none}
#xxBag button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
#xxBag button:focus{outline:none}#xxBag button:focus-visible{outline:1px solid var(--gl);outline-offset:1px}
#xxBag .wr{position:absolute;inset:0;max-width:1500px;margin:0 auto;display:grid;grid-template:auto minmax(0,1fr) auto/minmax(0,1fr) clamp(320px,31vw,430px);column-gap:26px;padding:calc(18px + var(--st)) calc(34px + var(--sr)) calc(16px + var(--sb)) calc(34px + var(--sl))}
#xxBag .hd{grid-column:1/-1;display:flex;align-items:center;gap:20px;padding-bottom:12px;border-bottom:1px solid rgba(201,165,92,.32);margin-bottom:12px}
.xx-sw{display:inline-flex;flex:none;border:1px solid #a98442;border-radius:3px;overflow:hidden;background:rgba(0,0,0,.25)}
#xxBag .xx-sw button,#xxEq .xx-sw button{border:0;margin:0;min-width:74px;height:40px;padding:0 14px;font:700 17px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.24em;text-indent:.24em;color:#cdb88e;background:none;cursor:pointer}
#xxBag .xx-sw button+button,#xxEq .xx-sw button+button{border-left:1px solid #a98442}
#xxBag .xx-sw button.on,#xxEq .xx-sw button.on{background:linear-gradient(#a93a2c,#7c241b);color:#fdeed3;cursor:default}
#xxBag .cats{flex:1;min-width:0;display:flex;justify-content:center;gap:4px;overflow-x:auto;scrollbar-width:none}#xxBag .cats::-webkit-scrollbar{display:none}
#xxBag .cats button{position:relative;flex:0 1 84px;min-width:48px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:2px 0 6px;font-size:13px;line-height:1.1;white-space:nowrap;opacity:.62;transition:opacity .15s}
#xxBag .cats button:hover{opacity:.9}#xxBag .cats button.z{opacity:.24;cursor:default}#xxBag .cats button.on{opacity:1;color:var(--gl)}
#xxBag .cats button.on:after{content:"";position:absolute;left:18%;right:18%;bottom:0;height:2px;background:linear-gradient(90deg,transparent,var(--g),transparent)}
#xxBag .cats canvas{width:34px!important;height:34px!important}
#xxBag .cats i{position:absolute;top:1px;left:calc(50% + 14px);width:8px;height:8px;border-radius:50%;background:#c8402e;box-shadow:0 0 0 1.5px #1c1410}
#xxBag .x{flex:none;width:44px;height:44px;border:1px solid rgba(201,165,92,.5)!important;border-radius:50%;font-size:20px!important;line-height:1!important;color:var(--gl)!important;background:rgba(0,0,0,.25)!important}
#xxBag .x:hover{background:rgba(168,50,42,.55)!important}
#xxBag .lf{grid-column:1;min-height:0;display:flex;flex-direction:column}
#xxBag .br{flex:none;display:flex;align-items:center;gap:10px;padding:0 6px 8px 2px;font-size:13px;color:#b8a57e}
#xxBag .br b{font:700 20px/1.2 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.2em;color:var(--gl)}
#xxBag .so{margin-left:auto;display:flex;align-items:center;gap:2px}#xxBag .so button{height:32px;padding:0 11px;font-size:13px;border-radius:2px;color:#b8a57e}
#xxBag .so button.on{color:#241a12;background:linear-gradient(#e2c582,#bd9750)}
#xxBag .gr{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:12px;align-content:start;padding:5px 8px 14px 5px;scrollbar-width:thin;scrollbar-color:rgba(201,165,92,.45) transparent}
#xxBag .t{position:relative;display:flex!important;flex-direction:column;border-radius:3px;background:#120c09!important;box-shadow:0 0 0 1px var(--c1),0 3px 8px rgba(0,0,0,.45);contain:layout style}
#xxBag .t .p{position:relative;display:block;aspect-ratio:1;border-radius:3px 3px 0 0;background:radial-gradient(62% 58% at 50% 46%,var(--c3),transparent 100%),linear-gradient(160deg,var(--c2),#17100c 130%);box-shadow:inset 0 0 0 1px rgba(255,238,200,.09)}
#xxBag .t .p canvas{position:absolute;left:6%;top:3%;width:88%!important;height:88%!important}
#xxBag .t .s{position:absolute;left:0;top:0;min-width:18px;font:700 12px/18px "Kaiti TC","STKaiti","KaiTi",serif;text-align:center;color:#f8ecd0;background:var(--c1);border-radius:3px 0 4px 0;text-shadow:0 1px 1px rgba(0,0,0,.65)}
#xxBag .t .n{display:block;height:21px;font:600 13px/21px Georgia,"Noto Serif TC",serif;text-align:center;color:#eadcb8;border-top:1px solid var(--c1)}
#xxBag .t .w{position:absolute;right:-3px;top:-3px;width:20px;height:20px;font:700 12px/20px "Kaiti TC","STKaiti","KaiTi",serif;text-align:center;color:#fdeed3;background:#b23426;border-radius:3px;box-shadow:0 1px 4px rgba(0,0,0,.5);z-index:1}
#xxBag .t.on{box-shadow:0 0 0 2px var(--gl),0 0 14px rgba(239,217,162,.45)}
@media (hover:hover){#xxBag .t:hover{box-shadow:0 0 0 1.5px var(--gl)}#xxBag .t.on:hover{box-shadow:0 0 0 2px var(--gl),0 0 14px rgba(239,217,162,.45)}}
#xxBag .g1{--c1:#6d6355;--c2:#4d463c;--c3:rgba(190,178,152,.24)}#xxBag .g2{--c1:#a8873c;--c2:#54461f;--c3:rgba(214,184,96,.3)}#xxBag .g3{--c1:#8a6fc4;--c2:#3f3166;--c3:rgba(168,140,226,.34)}
#xxBag .g4{--c1:#c65a44;--c2:#662a20;--c3:rgba(232,122,90,.34)}#xxBag .g5 .s{color:#3a2408!important;text-shadow:none!important}#xxBag .g5{--c1:#f0cf7c;--c2:#8a6a24;--c3:rgba(255,238,184,.6)}
#xxBag .no{grid-column:1/-1;padding:60px 0;text-align:center;color:#9a8866;letter-spacing:.1em}
#xxBag .ft{grid-column:1;display:flex;align-items:center;gap:22px;padding:9px 4px 0;font-size:14px;color:#d8c7a0;border-top:1px solid rgba(201,165,92,.22)}
#xxBag .ft span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}#xxBag .ft b{font:600 16px/1 Georgia,serif;color:var(--gl)}#xxBag .ft canvas{width:26px!important;height:26px!important}
#xxBag .ft small{margin-left:auto;font-size:12px;color:#8d7c5c}body.touch #xxBag .ft small{display:none}@media (max-width:1000px),(max-height:540px){#xxBag .ft small{display:none}}
#xxBag .cd{grid-column:2;grid-row:2/4;min-height:0;display:flex;flex-direction:column;border-radius:4px;overflow:hidden;background:linear-gradient(168deg,#f6eeda,#e6d8ba);color:var(--ink);box-shadow:0 0 0 1px #a98442,0 0 0 4px #1d1511,0 0 0 5px rgba(169,132,66,.55),0 14px 34px rgba(0,0,0,.5)}
#xxBag .ct{position:relative;flex:none;height:178px;padding:16px 18px;color:#f6ead0;background:radial-gradient(46% 90% at 78% 55%,var(--c3),transparent),linear-gradient(105deg,#1d1511 8%,var(--c2) 120%);border-bottom:2px solid var(--c1)}
#xxBag .ct h3{margin:0 40% 7px 0;font:700 23px/1.28 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.06em;text-shadow:0 1px 3px #000}
#xxBag .ct .k{font-size:13px;color:#d9c9a4;margin-right:40%}#xxBag .ct .s{margin-top:8px;font-size:17px;line-height:1;color:#f3cf76;letter-spacing:.06em;text-shadow:0 1px 2px #000}
#xxBag .ct canvas{position:absolute;right:10px;top:50%;width:160px!important;height:160px!important;margin-top:-80px}
#xxBag .ct .h{position:absolute;left:18px;bottom:13px;font-size:13px;color:#d9c9a4}#xxBag .ct .h b{font:600 17px/1 Georgia,serif;color:#fff2d0;margin-left:5px}
#xxBag .cb{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:14px 18px;font-size:14.5px;line-height:1.7;scrollbar-width:thin;scrollbar-color:#b79a62 transparent}
#xxBag .cb p{margin:0 0 9px}#xxBag .cb .ef{padding-left:10px;border-left:3px solid #a8362a;color:#7c241b;font-weight:600}#xxBag .cb .lo{color:#6d5a40}
#xxBag .cb h4{margin:12px 0 4px;font:700 15px/1.3 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.2em;color:#8c6420;border-bottom:1px solid rgba(140,100,32,.3)}
#xxBag .cb .r{display:flex;gap:9px;font-size:13.5px;line-height:1.6;margin-top:3px}#xxBag .cb .r b{flex:none;font-weight:600;color:#8c4a2a}#xxBag .cb .r span{min-width:0}
#xxBag .ca{flex:none;display:flex;align-items:center;gap:10px;padding:10px 16px 12px;border-top:1px solid rgba(140,100,32,.35)}#xxBag .ca:empty{display:none}
#xxBag .am{display:flex;align-items:center;gap:2px}#xxBag .am button{width:44px;height:44px;font-size:20px;color:#5a4128;border:1px solid #b7965a;border-radius:3px;background:rgba(255,252,240,.5)}#xxBag .am button.mx{font-size:13px}#xxBag .am button:disabled{opacity:.35}
#xxBag .vr{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}#xxBag .vr :is(span,button){font:600 13px/1.2 inherit;font-family:inherit;color:#5a4128;border:1px solid #b7965a;border-radius:3px;background:rgba(255,252,240,.5);padding:5px 9px}#xxBag .vr i{font-style:normal;color:#b9811f;letter-spacing:-.02em}#xxBag .vr button.on i{color:#ffd980}#xxBag .vr button.on{background:#8a5a2c;color:#fff6dc;border-color:#6a4018}#xxBag .fz button{min-height:36px;padding:5px 14px;font:700 15px/1.2 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.06em;color:#7c241b;border-color:#a8542f}body.touch #xxBag .vr button{min-height:44px}
#xxBag .am b{min-width:38px;text-align:center;font:600 18px/1 Georgia,serif}
#xxBag .go{flex:1;height:46px;border-radius:3px!important;font:700 18px/1 "Kaiti TC","STKaiti","KaiTi",serif!important;letter-spacing:.3em;text-indent:.3em;color:#fdeed3!important;background:linear-gradient(#b43f30,#80251b)!important;box-shadow:inset 0 0 0 1px rgba(255,220,170,.35)}
#xxBag .go:active{filter:brightness(.88)}
#xxBag .ms{flex:none;padding:7px 18px;font-size:13.5px;line-height:1.45;color:#fdeed3;background:#4c3222}#xxBag .ms:empty{display:none}
#xxBag .dw{display:none}
/* 手機橫向：兩欄，標題、分類與關閉同一列 */
@media (max-height:540px){
 #xxBag .wr{grid-template-columns:minmax(0,1fr) clamp(262px,34vw,350px);column-gap:14px;padding:calc(9px + var(--st)) calc(14px + var(--sr)) calc(8px + var(--sb)) calc(14px + var(--sl))}
 #xxBag:before{display:none}#xxBag .hd{gap:8px;padding-bottom:4px;margin-bottom:6px}
 #xxBag .xx-sw button{min-width:52px;height:44px;padding:0 6px;font-size:15px;letter-spacing:.1em;text-indent:.1em}
 #xxBag .cats{gap:0}#xxBag .cats button{flex:1 1 44px;min-width:44px;max-width:68px;min-height:44px;gap:0;padding:0 0 3px;font-size:10.5px}#xxBag .cats canvas{width:27px!important;height:27px!important}
 #xxBag .br{padding-bottom:3px;gap:8px;font-size:12px}#xxBag .br b{font-size:16px}#xxBag .so button{height:30px;padding:0 9px;font-size:12px}
 #xxBag .gr{grid-template-columns:repeat(auto-fill,minmax(62px,1fr));gap:8px}#xxBag .t .n{height:17px;font-size:12px;line-height:17px}#xxBag .t .w{width:17px;height:17px;font-size:11px;line-height:17px}
 #xxBag .ft{padding-top:4px;gap:16px;font-size:12px}#xxBag .ft b{font-size:14px}#xxBag .ft canvas{width:20px!important;height:20px!important}
 #xxBag .ct{height:98px;padding:9px 12px}#xxBag .ct h3{font-size:17px;margin:0 88px 3px 0;line-height:1.2}#xxBag .ct .k{font-size:11.5px;margin-right:88px}#xxBag .ct .s{font-size:13px;margin-top:4px}#xxBag .ct .h{left:12px;bottom:7px;font-size:12px}#xxBag .ct .h b{font-size:14px}
 #xxBag .ct canvas{width:88px!important;height:88px!important;margin-top:-44px;right:4px}
 #xxBag .cb{padding:8px 12px;font-size:13px;line-height:1.55}#xxBag .cb p{margin-bottom:5px}#xxBag .cb h4{margin-top:7px;font-size:13px}#xxBag .cb .r{font-size:12px;margin-top:1px}
 #xxBag .ca{padding:6px 10px;gap:8px}#xxBag .am button{width:40px;height:42px}#xxBag .am button.mx{width:38px;font-size:12px}#xxBag .am b{min-width:28px;font-size:16px}#xxBag .go{height:44px;font-size:16px!important;letter-spacing:.15em;text-indent:.15em}#xxBag .ms{padding:4px 12px;font-size:12px}
}
/* 直向：物品卡改為底部抽屜 */
@media (max-width:700px) and (min-height:541px){
 #xxBag .wr{grid-template-columns:minmax(0,1fr);padding:calc(10px + var(--st)) calc(12px + var(--sr)) calc(10px + var(--sb)) calc(12px + var(--sl))}#xxBag:before{display:none}
 #xxBag .hd{flex-wrap:wrap;gap:8px;justify-content:space-between;padding-bottom:6px;margin-bottom:8px}#xxBag .cats{order:3;flex:0 0 100%;justify-content:flex-start}#xxBag .cats button{flex:0 0 58px;min-height:52px;font-size:12px}
 #xxBag .gr{grid-template-columns:repeat(auto-fill,minmax(68px,1fr));gap:10px}#xxBag.up .gr{padding-bottom:56vh}
 #xxBag .so button{height:36px;padding:0 10px}
 #xxBag .dw{display:block;position:absolute;inset:0;background:rgba(8,5,4,.35);opacity:0;pointer-events:none;transition:opacity .2s}
 #xxBag .cd{grid-area:auto;position:absolute;left:0;right:0;bottom:0;max-height:62%;border-radius:10px 10px 0 0;padding-bottom:var(--sb);transform:translateY(105%);visibility:hidden;transition:transform .22s ease-out,visibility 0s .22s;z-index:3;box-shadow:0 0 0 1px #a98442,0 -10px 34px rgba(0,0,0,.6)}
 #xxBag.up .cd{transform:none;visibility:visible;transition:transform .22s ease-out}
 #xxBag .ct{height:132px;padding:13px 16px}#xxBag .ct h3{font-size:20px;margin-right:130px}#xxBag .ct .k{margin-right:130px}#xxBag .ct canvas{width:122px!important;height:122px!important;margin-top:-61px}
}
@media (max-width:1100px) and (min-height:541px) and (min-width:701px){#xxBag .wr{padding-left:calc(18px + var(--sl));padding-right:calc(18px + var(--sr));column-gap:16px}#xxBag .hd{gap:10px}#xxBag .cats button{flex-basis:64px;font-size:12px}#xxBag .gr{grid-template-columns:repeat(auto-fill,minmax(76px,1fr))}}
/* 其他清單裡的小圖 */
.xx-bi{display:inline-flex;flex:none;vertical-align:middle;margin:-3px 7px -3px 0}#xhTalk .l>.xx-bi{margin:-5px 6px -5px 0}
.xx-bi:has(.xx-gi){gap:4px}.xx-gl{display:inline-block;flex:none;border-radius:4px;background:#241a14;vertical-align:middle}.xx-gl canvas{display:block}.xx-won{display:flex;gap:8px;flex:1 0 100%}`;

const swHTML = on => '<div class="xx-sw" role="tablist"><button type="button" role="tab" data-a="page" data-v="item"' + (on === 'item' ? ' class="on" aria-selected="true"' : '') + '>道具</button><button type="button" role="tab" data-a="page" data-v="gear"' + (on === 'gear' ? ' class="on" aria-selected="true"' : '') + '>裝備</button></div>';
{ const st = D.createElement('style'); st.textContent = CSS; D.head.appendChild(st); }

let el = null, $ = null, open = false, prev = 'play', cat = 'all', sel = null, amt = 1, list = [], msg = '', msgT = 0, raf = 0, cardKey = '';
const tiles = new Map();
const small = () => innerHeight <= 540 || innerWidth <= 700;                 // phone tiles are 62–80 px wide: 128 px pictures are enough, 192 would cost twice the memory
const portrait = () => innerWidth <= 700 && innerHeight > 540;
function ensure() {
  if (el) return el;
  el = D.createElement('div'); el.id = 'xxBag'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '行囊・道具');
  el.innerHTML = '<div class="wr"><div class="hd">' + swHTML('item') + '<div class="cats"></div><button class="x" type="button" data-a="close" aria-label="關閉">✕</button></div>' +
    '<div class="lf"><div class="br"></div><div class="gr"></div></div><div class="ft"></div><div class="dw" data-a="down"></div><div class="cd"><div class="ct"></div><div class="cb"></div><div class="ms" role="status"></div><div class="ca"></div></div></div>';
  D.body.appendChild(el);
  $ = {}; for (const k of ['cats', 'br', 'gr', 'ft', 'cd', 'ct', 'cb', 'ms', 'ca']) $[k] = el.querySelector('.' + k);
  $.br.innerHTML = '<b></b><span></span><div class="so">' + [['grade', '品階'], ['count', '數量'], ['new', '新得']].map(([k, n]) => '<button type="button" data-a="sort" data-v="' + k + '">' + n + '</button>').join('') + '</div>';
  $.ft.innerHTML = '<span>' + I.tag('ui_coin', 26) + '銅錢 <b></b></span><span>' + I.tag('ui_stone', 26) + '靈石 <b></b></span><small>方向鍵選取・Enter 使用・Q／E 換類・Esc 關閉</small>';
  $.cats.innerHTML = CATS.map(([k, n, ic]) => '<button type="button" data-a="cat" data-v="' + k + '" aria-label="' + n + '">' + I.tag(ic, 34) + '<span>' + n + '</span></button>').join('');
  paint(el); $.gr.addEventListener('scroll', view, { passive: true });
  for (const t of ['pointerdown', 'pointerup', 'mousedown', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart', 'touchmove'])
    el.addEventListener(t, e => { e.stopPropagation(); if (t === 'contextmenu') e.preventDefault(); }, { passive: t !== 'contextmenu' });
  el.addEventListener('click', e => {
    const t = e.target.closest ? e.target.closest('[data-a]') : null; if (!t || t.disabled) return; const a = t.dataset.a, v = t.dataset.v; if (t.blur) t.blur();
    if (a === 'item') pick(v, true); else if (a === 'cat') setCat(v); else if (a === 'close') close(); else if (a === 'page') { if (v === 'gear') toGear(); }
    else if (a === 'sort') { SV.by = v; save(); render(); $.gr.scrollTop = 0; } else if (a === 'down') el.classList.remove('up');
    else if (a === 'am') { const m = maxUse(sel); amt = v === 'max' ? m : Math.max(1, Math.min(m, amt + +v)); card(); } else if (a === 'vk') { vk = v || null; card(); } else if (a === 'fuse') { if (!XX.hud.atStove()) return void XX.hud.stove(() => 0); const id = sel, k = vk; close(); XX.fuseUi.open({ id, k, act: v, back: () => openPage(TL.has(id) ? id : null) }); } else if (a === 'use') doUse();
  });
  return el;
}
function setCat(k) { if (k === cat || (k !== 'all' && !counts[k])) return; cat = k; sel = null; el.classList.remove('up'); render(); $.gr.scrollTop = 0; }
function seen(id) { if (SV.nw[id]) { delete SV.nw[id]; save(); const t = tiles.get(id), w = t && t.querySelector('.w'); if (w) w.remove(); catBar(); } }
function pick(id, up) {
  if (sel !== id) { const o = tiles.get(sel), n = tiles.get(id); if (o) o.classList.remove('on'); if (n) n.classList.add('on'); sel = id; amt = 1; msg = ''; vk = null; }
  seen(id); card(); if (up && portrait()) { el.classList.add('up'); }
  const t = tiles.get(id); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest' });
}
function say(s) { msg = s || ''; clearTimeout(msgT); if (msg) msgT = setTimeout(() => { msg = ''; if ($) $.ms.textContent = ''; }, 5000); }
function doUse() {
  const id = sel; if (!id || !TL.has(id) || !canUse(id)) return; let r = '';
  try { r = useMany(id, Math.min(amt, maxUse(id))); } catch (e) { XX.logErr('itemPage.use', e); r = '……'; }
  const i = list.indexOf(id); if (!TL.has(id)) { const nx = list[i + 1] || list[i - 1] || null; sel = nx; el.classList.remove('up'); try { if (portrait()) XX.ui.toast(r); } catch (e) { /* hud */ } }
  amt = 1; say(r); render();
}

let counts = {};
const cnt = n => (n > 99999 ? Math.floor(n / 1000) + 'k' : String(n));
function collect() {
  const bag = (TL.state && TL.state.bag) || {}, A = []; counts = { all: 0 }; const fresh = {};
  for (const id in bag) { if (!(bag[id] > 0) || !ITEMS[id] || isGear(id)) continue; const c = catOf(id); counts[c] = (counts[c] | 0) + 1; counts.all++; if (SV.nw[id]) fresh[c] = fresh.all = 1; A.push({ id, c, n: bag[id], g: grade(id), q: SV.sq[id] | 0 }); }
  counts.fresh = fresh; return A;
}
function catBar() { const f = {}; for (const id in SV.nw) if (TL.has(id) && ITEMS[id]) f[catOf(id)] = f.all = 1; for (const b of $.cats.children) { const k = b.dataset.v, z = k !== 'all' && !counts[k]; b.className = (k === cat ? 'on' : '') + (z ? ' z' : ''); b.disabled = z; const d = b.querySelector('i'); if (f[k] && !d) b.appendChild(D.createElement('i')); else if (!f[k] && d) d.remove(); } }
function tile(o) {
  let t = tiles.get(o.id);
  if (!t) { t = D.createElement('button'); t.type = 'button'; t.className = 't g' + o.g; t.dataset.a = 'item'; t.dataset.v = o.id; t.title = iname(o.id); t.innerHTML = '<span class="p"><span class="s">' + GN[o.g][0] + '</span></span><span class="n"></span>'; tiles.set(o.id, t); }
  const bk = bestKey(o.id); if (t._k !== bk) { t._k = bk; const c = t.querySelector('canvas'), p = t.firstChild; if (c) c.remove(); p.insertAdjacentHTML('afterbegin', icon(o.id, small() ? 64 : 80, bk)); t.title = iname(o.id) + (bk === '0' ? '' : '（最好的 ' + XX.stars.short(o.id, bk) + '）'); }
  const s = cnt(o.n), n = t.lastElementChild.className === 'n' ? t.lastElementChild : t.querySelector('.n'); if (n.textContent !== s) { n.textContent = s; t.setAttribute('aria-label', iname(o.id) + '，' + o.n); }
  const w = t.querySelector('.w'); if (SV.nw[o.id] && !w) { const x = D.createElement('span'); x.className = 'w'; x.textContent = '新'; t.appendChild(x); } else if (!SV.nw[o.id] && w) w.remove();
  t.classList.toggle('on', o.id === sel); return t;
}
function render() {
  if (!open || !el) return;
  const all = collect(); if (cat !== 'all' && !counts[cat]) cat = 'all';
  const L = all.filter(o => cat === 'all' || o.c === cat), by = SV.by, ci = o => CAT_N[o.c][1];
  L.sort((a, b) => (by === 'count' ? b.n - a.n : by === 'new' ? b.q - a.q : 0) || b.g - a.g || ci(a) - ci(b) || (a.id < b.id ? -1 : 1));
  list = L.map(o => o.id); if (!list.includes(sel)) { sel = list[0] || null; amt = 1; el.classList.remove('up'); }
  const top = $.gr.scrollTop, els = L.map(tile), cur = $.gr.children;
  if (!els.length) $.gr.innerHTML = '<div class="no">囊中空空，出門走走吧</div>';
  else if (cur.length !== els.length || els.some((e, i) => cur[i] !== e)) { $.gr.replaceChildren(...els); $.gr.scrollTop = top; }
  I.fill(); view(); catBar();
  $.br.firstChild.textContent = CAT_N[cat][0]; $.br.children[1].textContent = L.length + ' 種';
  for (const b of $.br.querySelectorAll('.so button')) b.className = b.dataset.v === by ? 'on' : '';
  purse(); card();
}
function purse() { const b = $.ft.querySelectorAll('b'); b[0].textContent = (TL.coins() | 0).toLocaleString(); b[1].textContent = (PL.stones | 0).toLocaleString(); }
const rows = L => L.map(([k, t]) => '<div class="r"><b>' + k + '</b><span>' + esc(t) + '</span></div>').join('');
function card() {
  const id = sel, it = id && ITEMS[id];
  if (!it) { cardKey = ''; $.cd.style.visibility = 'hidden'; return; } $.cd.style.visibility = '';
  const n = TL.has(id), g = grade(id);
  if (cardKey !== id) {
    cardKey = id; vk = null; const ef = effectOf(id), lo = LORE[id], so = sources(id), us = uses(id), d = it.desc || '';
    $.ct.className = 'ct g' + g; $.ct.innerHTML = '<h3>' + esc(it.name) + '</h3><div class="k">' + GN[g] + '・' + CAT_N[catOf(id)][0] + '</div><div class="s"></div><span class="pp"></span><div class="h">持有<b></b></div>';
    $.cb.innerHTML = '<div data-mx></div>' + (ef ? '<p class="ef">' + esc(ef) + '</p>' : '') + (d && d !== ef && !(ef && (d.length < 9 || (it.buff && /分鐘/.test(d)))) ? '<p>' + esc(d) + '</p>' : '') + (lo ? '<p class="lo">' + esc(lo) + '</p>' : '') + (so.length ? '<h4>來源</h4>' + rows(so) : '') + (us.length ? '<h4>用途</h4>' + rows(us) : '');
    $.cb.scrollTop = 0; paint($.ct);
  }
  { const x = $.cb.querySelector('[data-mx]'), h = mixHTML(id) + fuseHTML(id); if (x && x._h !== h) { x._h = h; x.innerHTML = h; }
    const k = vk || bestKey(id), w = $.ct.querySelector('.pp'), SR = XX.stars; if (w && w._k !== k) { w._k = k; w.innerHTML = icon(id, 160, k); $.ct.querySelector('.s').textContent = k === '0' ? '' : SR.isPill(id) ? SR.short(id, k) : '★'.repeat(+k); paint($.ct); } }
  $.ct.querySelector('.h b').textContent = n.toLocaleString(); $.ms.textContent = msg;
  if (canUse(id) && n > 0) {
    const m = maxUse(id); amt = Math.max(1, Math.min(m, amt)); const b = (v, t, d, c) => '<button type="button" data-a="am" data-v="' + v + '"' + (c ? ' class="' + c + '"' : '') + (d ? ' disabled' : '') + '>' + t + '</button>';
    $.ca.innerHTML = (m > 1 ? '<div class="am">' + b(-1, '−', amt <= 1) + '<b>' + amt + '</b>' + b(1, '＋', amt >= m) + b('max', '最多', amt >= m, 'mx') + '</div>' : '') + '<button type="button" class="go" data-a="use">' + (it.kind === 'use' && !/^pill_/.test(id) ? '使用' : '服用') + '</button>';
  } else $.ca.innerHTML = '';
}
/** Pictures in view come before the rest of the grid; at most 8 ms a frame. */
let vr = 0;
function inView() {
  vr = 0; if (!open) return; const g = $.gr, a = g.scrollTop - 20, b = a + g.clientHeight + 40, t0 = performance.now(), top = g.offsetTop;
  for (const t of g.children) { const y = t.offsetTop - (t.offsetParent === g ? 0 : top); if (y > b) break; if (y + t.offsetHeight < a) continue; if (!t.querySelector('canvas:not([data-ok])')) continue; if (performance.now() - t0 > 8) { vr = requestAnimationFrame(inView); return; } paint(t); }
}
const view = () => { if (!vr) vr = requestAnimationFrame(inView); };
function later() { if (open && !raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); }

// =====================================================================================================
// 5. 開關、鍵盤
// =====================================================================================================
function openPage(id) {
  if (XX.state !== 'play' && XX.state !== 'paused') return false;
  ensure(); prev = XX.state; open = true; if (prev === 'play') XX.setState('menu');     // the hero stands still; the world runs on, as on the equipment page
  el.classList.add('on'); el.classList.remove('up'); D.body.classList.add('xh-modal'); cardKey = ''; msg = '';
  try { if (D.pointerLockElement && D.exitPointerLock) D.exitPointerLock(); } catch (e) { /* lock */ }
  if (id && TL.has(id) && !isGear(id)) { cat = 'all'; sel = id; }
  render(); if (id && sel === id) pick(id, true); return true;
}
function close() {
  if (!open) return true; open = false; el.classList.remove('on', 'up');
  let ch = false; for (const id of list) if (SV.nw[id]) { delete SV.nw[id]; ch = true; } if (ch) save();       // 這一類都看過了
  if (XX.state === 'menu') XX.setState(prev === 'paused' ? 'paused' : 'play');
  if (!D.querySelector('.xh-panel.on,#xhBook.on,#xhSheet.on')) D.body.classList.remove('xh-modal'); return true;
}
function toGear() { close(); if (XX.equipUi) XX.equipUi.open(); }
const toggle = id => (open ? close() : openPage(typeof id === 'string' && ITEMS[id] ? id : null));
/** 囊 button, key I: closes whichever bag page is open, otherwise opens 道具. From a dialog choice it waits until the dialog has closed. */
const talking = () => !!(XX.ui && XX.ui.talkOpen && XX.ui.talkOpen());
function openBag(id) {
  if (XX.equipUi && XX.equipUi.isOpen()) return XX.equipUi.close();
  if (!open && talking()) { let n = 0; const go = () => { if (open) return; if (talking()) { if (++n < 40) setTimeout(go, 30); } else if (XX.state === 'play') toggle(id); }; setTimeout(go, 30); return true; }
  return toggle(id);
}
function step(dx, dy) {
  if (!list.length) return; const i = Math.max(0, list.indexOf(sel)); let cols = 1; const c = $.gr.children; while (cols < c.length && c[cols].offsetTop === c[0].offsetTop) cols++;
  let j = i + dx + dy * cols; if (dy > 0 && j >= list.length && Math.floor(i / cols) < Math.floor((list.length - 1) / cols)) j = list.length - 1; if (j < 0 || j >= list.length) return; pick(list[j], false);
}
addEventListener('keydown', e => {
  if (!open || e.altKey || e.ctrlKey || e.metaKey) return; const c = e.code; let hit = true;
  if (c === 'Escape' || (XX.keyMap.bag || []).includes(c)) { if (!e.repeat) { if (c === 'Escape' && el.classList.contains('up')) el.classList.remove('up'); else close(); } }
  else if (c === 'ArrowLeft') step(-1, 0); else if (c === 'ArrowRight') step(1, 0); else if (c === 'ArrowUp') step(0, -1); else if (c === 'ArrowDown') step(0, 1);
  else if (c === 'KeyQ' || c === 'KeyE') { const L = CATS.filter(k => k[0] === 'all' || counts[k[0]]), i = L.findIndex(k => k[0] === cat); setCat(L[(i + (c === 'KeyE' ? 1 : L.length - 1)) % L.length][0]); }
  else if (c === 'Enter' || c === 'NumpadEnter') { if (!e.repeat) doUse(); } else if (c !== 'Space') hit = false;
  if (hit) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
XX.on('coinsChanged', () => { if (open) purse(); }); XX.on('stonesChanged', () => { if (open) purse(); });
XX.on('state', s => { if (open && s !== 'play' && s !== 'paused' && s !== 'menu') close(); });

TL.openBagDialog = TL.openBag;            // the old dialog-style bag stays reachable
TL.openBag = openBag;                     // HUD / 囊 button / I key all route here
XX.itemPage = { open: openPage, close, toggle, isOpen: () => open, catOf, icon, gearTag, gearFill, gearIn, sources, uses, idOf, swHTML, maxUse };

// =====================================================================================================
// 6. 其他介面的小圖：對話中的買賣清單、獲得提示（只看文字裡的物品名，找不到就不動）
// =====================================================================================================
const talkId = s => { s = s.replace(/^\d/, '').replace(/^(買|賣|送上)/, '').replace(/( ×\d+|（.*）)$/, ''); return idOf(s) || null; };
function watch(sel0, fn) { const n = D.querySelector(sel0); if (!n) return false; new MutationObserver(L => { try { fn(n, L); } catch (e) { XX.logErr('itemPage.watch', e); } }).observe(n, { childList: true }); return true; }
/** 「七葉金創草 ★★」「少林小還丹・二紋」→ [物品, 成色]，讀的是 XX.stars.tag 寫的字 */
function nameKey(n, rest) {
  let id = idOf(n), k = '0', m; if (id) { m = /^\s*(★{1,3})/.exec(rest); return [id, m ? String(m[1].length) : '0']; }
  m = /^(.+)・(?:([一二三])紋|完美(.*))$/.exec(n); id = m && idOf(m[1]); if (!id) return null; if (m[2]) k = String('一二三'.indexOf(m[2]) + 1); else { const b = XX.pills && XX.pills.bonuses(id).find(x => XX.pills.bonusName(x.key) === m[3]); k = b ? b.key : '3'; } return [id, k];
}
const deco = (at, id, px, key) => { if (at.querySelector('.xx-bi')) return; const s = D.createElement('span'); s.className = 'xx-bi'; s.innerHTML = [].concat(id).slice(0, 3).map(r => typeof r === 'string' && !isGear(r) ? icon(r, px, key) : XX.gearIcons.tag(r, px + 6, { plate: true })).join(''); at.insertBefore(s, at.firstChild); };
function hookLists() {
  watch('#xhTalk .tk-ch', n => { for (const l of n.querySelectorAll('.xh-btn .l')) { const tx = l.firstChild && l.firstChild.nodeType === 3 ? l.firstChild.nodeValue : ''; const id = tx && (talkId(tx) || gearIn(tx)[0]); if (id) { deco(l, id, 26); l.style.display = 'flex'; l.style.alignItems = 'center'; } } });
  watch('#xhToasts', (n, L) => { for (const m of L) for (const t of m.addedNodes) { if (t.nodeType !== 1) continue; const r = /(?:獲得|取得|購得|購入|買下|得到)[\s　「【]*([^\s（×、，。「」【】]+(?:（生）)?)/.exec(t.textContent), q = r && nameKey(r[1], t.textContent.slice(r.index + r[0].length)); if (q) deco(t, q[0], 26, q[1]); else { const g = gearIn(t.textContent); if (g.length) deco(t, g, 26); } } });
  // rewards listed in the text of a dialog (tower, sparring, bonds, story): the pieces as a row of pictures above the answers
  const talk = XX.ui && XX.ui.talk; let won = [];
  if (typeof talk === 'function') { XX.ui.talk = function (d) { try { won = d && typeof d.text === 'string' && /獲得|獲賜|裝備：|賜|得到/.test(d.text) ? gearIn(d.text) : []; } catch (e) { won = []; } return talk.apply(this, arguments); };
    watch('#xhTalk .tk-ch', n => { if (!won.length || !n.firstChild || n.querySelector('.xx-won')) return; const s = D.createElement('div'); s.className = 'xx-won'; s.innerHTML = won.slice(0, 6).map(r => XX.gearIcons.tag(r, 48, { plate: true })).join(''); n.insertBefore(s, n.firstChild); }); }
}
if (XX.onReady) XX.onReady(hookLists, 'itemPageLists'); else setTimeout(hookLists, 500);

// =====================================================================================================
// 7. 介面用圖（單色金件；若圖像模組已有同名者則沿用）
// =====================================================================================================
const ui = (id, fn, o) => { if (!I.has(id)) I.def(id, fn, o); }, AU = '#d8b468', AM = { mat: 'metal', bevel: 6, gloss: .5 };
ui('ui_all', (g, K) => { K.shadow(); K.solid(K.blob([[34, 34], [50, 37], [66, 34], [86, 60], [80, 84], [50, 91], [20, 84], [14, 60]]), AU, { mat: 'metal', bevel: 12 }); K.solid(K.blob([[30, 10], [42, 18], [50, 9], [58, 18], [70, 10], [65, 30], [50, 33], [35, 30]]), AU, AM); K.rope([[33, 32], [50, 37], [67, 32]], 5, '#a8402c'); K.line(K.ell(50, 63, 13), '#5d4218', 4); });
ui('ui_pill', (g, K) => { K.shadow(); K.lathe(50, [[14, 6], [20, 7], [24, 15], [34, 20], [43, 15], [47, 13], [54, 24], [70, 32], [84, 27], [90, 14]], AU, { mat: 'metal' }); K.tube([[50, 14], [53, 7], [61, 5]], 5, 3, AU); K.rope([[37, 46], [50, 49], [63, 46]], 5, '#a8402c'); });
ui('ui_herb', (g, K) => { K.shadow(); K.tube([[50, 94], [50, 60], [50, 44]], 5, 3, '#a8843c'); K.leaf(50, 62, 0, 56, 25, AU, { prof: 'ovate', vein: 4 }); K.leaf(50, 80, -56, 48, 22, AU, { prof: 'ovate', vein: 4 }); K.leaf(50, 80, 56, 48, 22, AU, { prof: 'ovate', vein: 4 }); });
ui('ui_ore', (g, K) => { K.shadow(); K.gem([[24, 86], [10, 58], [22, 38], [38, 52], [40, 88]], '#c39a4c', { table: .2 }); K.gem([[76, 88], [64, 56], [78, 34], [92, 54], [88, 80]], '#c39a4c', { table: .2 }); K.gem([[36, 92], [30, 40], [48, 6], [66, 34], [66, 92]], AU, { table: .3 }); });
ui('ui_beast', (g, K) => { K.shadow(); for (const q of [[20, 20, 26, 58, 46, 88], [44, 10, 50, 50, 66, 80], [68, 14, 74, 42, 86, 66]]) K.tube([[q[0], q[1]], [q[2], q[3]], [q[4], q[5]]], 17, 1.5, AU); });
ui('ui_spirit', (g, K) => { K.shadow(); K.ring(50, 50, 38, 38, 0, 7, AU); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; K.line(K.P('M' + (50 + Math.cos(a) * 26) + ' ' + (50 + Math.sin(a) * 26) + ' L' + (50 + Math.cos(a) * 34) + ' ' + (50 + Math.sin(a) * 34)), '#8a6a2c', 3); } K.gem([[50, 26], [66, 50], [50, 74], [34, 50]], AU, { table: .35 }); });
ui('ui_food', (g, K) => { K.shadow(); K.solid(K.blob([[16, 50], [30, 34], [50, 26], [70, 34], [84, 50], [50, 58]]), '#e6d2a0', { bevel: 8 }); K.solid(K.P('M8 50 L92 50 C90 72 76 84 66 86 L66 92 L34 92 L34 86 C24 84 10 72 8 50Z'), AU, { mat: 'metal', bevel: 9 }); K.line(K.P('M18 62 C36 68 64 68 82 62'), '#8a6a2c', 3); for (const x of [38, 56]) K.line(K.P(`M${x} 22 C${x - 6} 16 ${x + 6} 12 ${x} 5`), '#d8c49a', 3.4); });
ui('ui_seed', (g, K) => { K.shadow(); K.solid(K.blob([[50, 56], [70, 66], [74, 82], [50, 94], [26, 82], [30, 66]]), AU, { mat: 'metal', bevel: 9 }); K.tube([[50, 60], [49, 44], [52, 32]], 6, 4, '#c39a4c'); K.leaf(51, 36, -58, 38, 22, AU, { prof: 'ovate', vein: 3 }); K.leaf(51, 36, 50, 42, 24, AU, { prof: 'ovate', vein: 3 }); });
ui('ui_quest', (g, K) => { K.shadow(); K.solid(K.P('M24 18 L76 18 L76 82 L24 82Z'), '#e6d2a0', { mat: 'paper', bevel: 5 }); K.marks(32, 28, 36, 44, '#6b4a20', { cols: 2, rows: 3, lw: 3.4 }); for (const y of [16, 84]) K.solid(K.rrect(12, y - 7, 76, 14, 6), AU, AM); K.solid(K.ell(66, 66, 9), '#a8362a', { bevel: 3 }); });
ui('ui_coin', (g, K) => { K.shadow(); K.solid(K.ell(50, 50, 41), '#b98a3e', { mat: 'metal', bevel: 8 }); K.line(K.ell(50, 50, 33), '#7a5520', 2.4); K.marks(43, 17, 14, 17, '#6b4718', { rows: 1, lw: 3 }); K.marks(43, 66, 14, 17, '#6b4718', { rows: 1, lw: 3 }); K.solid(K.P('M37 37 L63 37 L63 63 L37 63Z'), '#2a1c10', { bevel: 1 }); K.line(K.P('M37 37 L63 37 L63 63 L37 63Z'), '#d8b468', 3); });
ui('ui_stone', (g, K) => { K.shadow(); K.gem([[26, 40], [40, 12], [66, 10], [80, 36], [70, 80], [46, 92], [28, 74]], '#7fc4c8', { table: .4, glow: '#d8fff4' }); K.spark(38, 28, 9, '#ffffff'); });
