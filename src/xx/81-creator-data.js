// src/xx/81-creator-data.js — 創角的資料與純函式：六位主角、成品造型、換人時的衣髮對照、卡片上的小畫。XX.looks
// 代號（id）放出去之後不再改名。造型一律經過 XX.hero.fixLook，寫錯的欄位會被丟掉（tools/test-creator.mjs 逐一檢查）。
const XX = window.XX; if (!XX || !XX.hero) return;
const HE = XX.hero, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), cp = o => JSON.parse(JSON.stringify(o));

// ---- 1. 六位主角：澹曦與漣月，各三個年紀 ----
// 漣月青年＝存檔裡沒有造型（她本人）；幼年、成年保住銀白髮、冰藍髮尾與琥珀瞳
const SILVER = { hair: '#f3f4f5', hairTip: '#93c6de', iris: '#e59a2c' };
const HEROES = [
  { id: 'danxi_child', who: '澹曦', sex: 'm', stage: 'child', name: '小曦', age: '幼年・約十歲', look: { form: 'mChild' } },
  { id: 'danxi_youth', who: '澹曦', sex: 'm', stage: 'youth', name: '澹曦', age: '青年・十九以上', look: { form: 'mYouth' } },
  { id: 'danxi_adult', who: '澹曦', sex: 'm', stage: 'adult', name: '澹曦', age: '成年・約三十', look: { form: 'mAdult', hair: 'b_half.f_mid', outfit: 'liuyun' } },
  { id: 'lianyue_child', who: '漣月', sex: 'f', stage: 'child', name: '小月', age: '幼年・約十歲', look: { form: 'fChild', colors: { ...SILVER } } },
  { id: 'lianyue_youth', who: '漣月', sex: 'f', stage: 'youth', name: '漣月', age: '青年・十九以上', look: null },
  { id: 'lianyue_adult', who: '漣月', sex: 'f', stage: 'adult', name: '漣月', age: '成年・約三十', look: { form: 'fAdult', hair: 'b_pinned.f_mid', outfit: 'w_liyi', scheme: 1, colors: { ...SILVER, skin: '#ffeee2' }, face: { lids: 'e_almond' } } }
];
// ---- 2. 成品造型：男六、女六、男孩三、女孩三。scheme 是該款衣裳的第幾組配色 ----
const PRESETS = [
  { id: 'p_songyan', name: '竹窗書生', sex: 'm', look: { form: 'mYouth', build: 'm_lean', outfit: 'm_songyan', scheme: 1, hair: 'b_half.f_mid', colors: { hair: '#2a2a30', hairTip: '#343a44', iris: '#6b5a52', skin: '#fdeee3' }, face: { type: 'm_scholar', lids: 'e_droop', brow: 'b_straight', lips: 'l_smile' } } },
  { id: 'p_biaoshi', name: '大漠鏢師', sex: 'm', look: { form: 'mAdult', build: 'm_mighty', outfit: 'xingbiao', scheme: 1, hair: 'b_topknot.f_swept', colors: { hair: '#2c2420', hairTip: '#3a2e26', iris: '#6f4a2c', skin: '#e0b591' }, face: { type: 'm_martial', lids: 'e_single', brow: 'b_heavy', beard: 'h_short', mark: 'k_cheekscar', age: 'a_light' } } },
  { id: 'p_xuanjin', name: '玄錦公子', sex: 'm', look: { form: 'mYouth', build: 'm_tall', outfit: 'm_xuanjin', scheme: 0, hair: 'b_tail.f_single', colors: { hair: '#1c1b22', hairTip: '#4a2028', iris: '#a83a40', skin: '#fff4f0' }, face: { type: 'm_cold', lids: 'e_phoenix', brow: 'b_flying', lips: 'l_thin' } } },
  { id: 'p_daoren', name: '雲水道長', sex: 'm', look: { form: 'mAdult', build: 'm_even', outfit: 'e_daopao', scheme: 0, hair: 'b_topknot.f_mid', colors: { hair: '#33343c', hairTip: '#4a4d58', iris: '#5a6a72', skin: '#f9e3d3' }, face: { type: 'm_oval', lids: 'e_smile', brow: 'b_arch', beard: 'h_goat', age: 'a_light' } } },
  { id: 'p_shidi', name: '山門小師弟', sex: 'm', look: { form: 'mYouth', outfit: 'xiaochuan', scheme: 1, hair: 'b_crop.f_messy', colors: { hair: '#5a3b2c', hairTip: '#8a5a3a', iris: '#8a5a2c', skin: '#f4d9bf' }, face: { type: 'm_boyish', lids: 'e_round', brow: 'b_short', lips: 'l_smile', mark: 'k_fang' } } },
  { id: 'p_shuangjian', name: '霜天劍客', sex: 'm', look: { form: 'mYouth', build: 'm_tall', outfit: 'shuangque', scheme: 1, hair: 'b_low.f_side', colors: { hair: '#e6eaf0', hairTip: '#9fb6d0', iris: '#4f8fc0', skin: '#fdeee3' }, face: { type: 'm_upright', lids: 'e_fox', brow: 'b_sword', lips: 'l_down' } } },
  { id: 'p_qingci', name: '青瓷姑娘', sex: 'f', look: { form: 'fYouth', outfit: 'w_qingci', scheme: 0, hair: 'b_chignon.f_mid', colors: { hair: '#2a2628', hairTip: '#3a3438', iris: '#6b5a40', skin: '#fdeee3' }, face: { type: 'f_egg', lids: 'e_almond', brow: 'b_willow', lips: 'l_smile' } } },
  { id: 'p_hongyi', name: '赤楓女俠', sex: 'f', look: { form: 'fYouth', build: 'f_heroic', outfit: 'w_xingxia', scheme: 0, hair: 'm_tail', colors: { hair: '#2b1d1e', hairTip: '#6a2a2a', iris: '#9a5a2c', skin: '#f4d9bf' }, face: { type: 'f_square', lids: 'e_phoenix', brow: 'b_sword', lips: 'l_thin' } } },
  { id: 'p_fengkai', name: '鳳翎將軍', sex: 'f', look: { form: 'fAdult', build: 'f_tall', outfit: 'w_fengkai', scheme: 0, hair: 'b_tower.f_sweep', colors: { hair: '#1f1c22', hairTip: '#3a2a30', iris: '#b0702c', skin: '#f9e3d3' }, face: { type: 'f_cool', lids: 'e_fox', brow: 'b_flying', lips: 'l_down' } } },
  { id: 'p_zixia', name: '紫霞掌門', sex: 'f', look: { form: 'fAdult', build: 'f_tall', outfit: 'w_liyi', scheme: 2, hair: 'b_rings.f_tendril', colors: { hair: '#4a4066', hairTip: '#8f7ac0', iris: '#8a63cf', skin: '#fff4f0' }, face: { type: 'f_diamond', lids: 'e_phoenix', brow: 'b_arch', mark: 'k_huadian' } } },
  { id: 'p_chashan', name: '茶山姑娘', sex: 'f', look: { form: 'fYouth', build: 'f_petite', outfit: 'w_subu', scheme: 2, hair: 'b_bob.f_blunt', colors: { hair: '#4a3226', hairTip: '#6a4632', iris: '#5f7a3a', skin: '#ecc4a2' }, face: { type: 'f_round', lids: 'e_round', brow: 'b_short', lips: 'l_smile', mark: 'k_freckle' } } },
  { id: 'p_qinshi', name: '月下琴師', sex: 'f', look: { form: 'fAdult', build: 'f_soft', outfit: 'xiaochuan', scheme: 3, hair: 'b_long.f_eight', colors: { hair: '#29344a', hairTip: '#4a6f9a', iris: '#4f7fa8', skin: '#fdeee3' }, face: { type: 'f_soft', lids: 'e_droop', brow: 'b_willow', mark: 'k_tear' } } },
  { id: 'p_mujian', name: '木劍小俠', sex: 'm', kid: true, look: { form: 'mChild', outfit: 'c_duanhe', scheme: 3, hair: 'b_tuft.f_messy', colors: { hair: '#2a2628', hairTip: '#3a3438', iris: '#6b4a2c', skin: '#f4d9bf' }, face: { type: 'c_square', lids: 'e_grape', brow: 'b_sword', lips: 'l_smile' } } },
  { id: 'p_daotong', name: '小道童', sex: 'm', kid: true, look: { form: 'mChild', outfit: 'c_daopao', scheme: 0, hair: 'b_sprout.f_blunt', colors: { hair: '#1f1d24', hairTip: '#2f2d36', iris: '#5a6a72', skin: '#fdeee3' }, face: { type: 'c_egg', lids: 'e_fawn', brow: 'b_straight', lips: 'l_small' } } },
  { id: 'p_shanwa', name: '山裡娃', sex: 'm', kid: true, look: { form: 'mChild', outfit: 'c_jiaao', scheme: 2, hair: 'b_tuft.f_eight', colors: { hair: '#5a3b2c', hairTip: '#8a5a3a', iris: '#5f7a3a', skin: '#e0b591' }, face: { type: 'c_round', lids: 'e_grape', brow: 'b_short', lips: 'l_gap', mark: 'k_freckle' } } },
  { id: 'p_hongao', name: '紅襖小妹', sex: 'f', kid: true, look: { form: 'fChild', outfit: 'c_jiaao', scheme: 1, hair: 'b_buns.f_blunt', colors: { hair: '#241f24', hairTip: '#3a3038', iris: '#6b4a2c', skin: '#fdeee3' }, face: { type: 'c_round', lids: 'e_grape', brow: 'b_short', lips: 'l_smile' } } },
  { id: 'p_yaotong', name: '小藥童', sex: 'f', kid: true, look: { form: 'fChild', outfit: 'c_daopao', scheme: 1, hair: 'b_plaits.f_eight', colors: { hair: '#4a3226', hairTip: '#6a4632', iris: '#5f7a3a', skin: '#f9e3d3' }, face: { type: 'c_egg', lids: 'e_fawn', brow: 'b_worry', lips: 'l_small', mark: 'k_dimple' } } },
  { id: 'p_tenghua', name: '藤花丫頭', sex: 'f', kid: true, look: { form: 'fChild', outfit: 'c_duanhe', scheme: 4, hair: 'b_buns.f_messy', colors: { hair: '#5a4a6a', hairTip: '#9a86c8', iris: '#8a63cf', skin: '#fff4f0' }, face: { type: 'c_point', lids: 'e_fawn', brow: 'b_straight', lips: 'l_gap' } } }
];

// ---- 3. 體格的目錄（要等主角的程式載入）與有效顏色 ----
const LT = () => HERO.lookTables && HERO.lookTables();
const formOf = l => HE.formInfo(l), F0 = l => { const L = LT(), I = formOf(l); return L && I.id ? L.FORMS[I.id] : null; };
const hairOf = (F, id) => F && own(F.hairs, id) ? F.hairs[id] : null;
/** 沒有寫在造型裡的項目，畫面上實際是什麼 */
const outfitOf = l => (l && l.outfit) || (F0(l) ? F0(l).look.outfit : 'shuangyue'), hairIdOf = l => (l && l.hair) || (F0(l) ? F0(l).look.hair : 'yunfeng');
function colorOf(l, slot) { const L = LT(), F = F0(l), o = F && F.outfits[outfitOf(l)]; return ((l && l.colors && l.colors[slot]) || (o && o.colors && o.colors[slot]) || (F && F.colors[slot]) || L.DYES[slot].src).toLowerCase(); }
/** 資料表裡的一筆（帶 scheme）→ 可存檔的造型 */
function dress(look) {
  if (!look) return null; const o = cp(look), n = o.scheme; delete o.scheme;
  if (n) { const F = F0(o), S = F && LT().outfitChoices(F).find(x => x.id === o.outfit); if (S && S.schemes[n]) o.colors = Object.assign({}, S.schemes[n][1], o.colors); }
  return HE.fixLook(o);
}

// ---- 4. 換性別、換年紀：膚、髮、瞳留著；衣髮換成最接近的一款 ----
const WEAR = {      // 每一組是同一種味道的衣裳：[女, 男, 幼年]
  armor: [['w_fengkai', 'w_xingxia'], ['wuxiu', 'xingbiao'], ['c_duanhe']], robe: [['liuyun', 'w_qingci'], ['liuyun', 'm_songyan'], ['c_daopao']], fine: [['w_liyi', 'shuangque'], ['m_xuanjin', 'shuangque'], ['c_jiaao']], road: [['w_xingxia', 'xingbiao', 'xiaochuan'], ['xingbiao', 'xiaochuan', 'e_doupeng'], ['c_duanhe']],
  plain: [['w_subu', 'm_plain'], ['m_plain', 'm_songyan'], ['c_duanhe']]
};
const KIND = { shuangyue: 'fine', susha: 'robe', wuxiu: 'armor', w_fengkai: 'armor', liuyun: 'robe', w_qingci: 'robe', m_songyan: 'robe', e_daopao: 'robe', shuangque: 'fine', w_liyi: 'fine', m_xuanjin: 'fine', xiaochuan: 'road', xingbiao: 'road', w_xingxia: 'road', e_doupeng: 'road', w_subu: 'plain', m_plain: 'plain', c_duanhe: 'road', c_jiaao: 'plain', c_daopao: 'robe' };
const HAIRS = {      // [女, 男, 幼年]
  up: ['b_tower', 'b_topknot', 'b_sprout'], half: ['b_pinned', 'b_half', 'b_buns'], tail: ['m_tail', 'b_tail', 'b_sprout'], loose: ['b_long', 'b_loose', 'b_tuft'], low: ['b_chignon', 'b_low', 'b_tuft'], short: ['b_bob', 'b_crop', 'b_tuft'], braid: ['b_plait', 'b_braid', 'b_plaits'], buns: ['b_rings', 'b_topknot', 'b_buns']
};
const HKIND = { m_crane: 'up', b_tower: 'up', b_topknot: 'up', b_sprout: 'up', c_knot: 'up', m_plain: 'up', yunfeng: 'half', m_half: 'half', m_cloud: 'half', b_half: 'half', b_pinned: 'half', moon: 'half', tail: 'tail', m_tail: 'tail', b_tail: 'tail', m_loose: 'loose', b_loose: 'loose', b_long: 'loose', m_low: 'low', b_low: 'low', b_chignon: 'low', m_short: 'short', b_crop: 'short', b_bob: 'short', b_tuft: 'short', c_crop: 'short', m_braid: 'braid', b_braid: 'braid', b_plait: 'braid', b_plaits: 'braid', c_braids: 'braid', loops: 'buns', b_rings: 'buns', b_buns: 'buns', c_buns: 'buns' };
/** 只留下真的改過的欄位，用來比較兩個造型是不是同一個樣子 */
function canon(l) {
  const o = cp(HE.fixLook(l) || {}), bare = o.form ? { form: o.form } : null; if (o.outfit === outfitOf(bare)) delete o.outfit; if (o.hair === hairIdOf(bare)) delete o.hair; if (o.face && o.face.eye === 'apricot') delete o.face.eye;
  if (o.colors) { const u = Object.assign({}, o, { colors: {} }); for (const s of Object.keys(o.colors)) if (o.colors[s] === colorOf(u, s)) delete o.colors[s]; }
  for (const k of ['colors', 'face', 'body']) if (o[k] && !Object.keys(o[k]).length) delete o[k]; for (const k of ['colors', 'face', 'body']) if (o[k]) o[k] = Object.fromEntries(Object.entries(o[k]).sort((a, b) => (a[0] < b[0] ? -1 : 1))); return JSON.stringify(['form', 'build', 'outfit', 'hair', 'colors', 'face', 'body'].map(k => o[k] || 0));
}
const KEEP = ['skin', 'hair', 'hairTip', 'iris'];
/** 把造型 l 換到體格 form（null＝漣月本人）。base：這個造型是從哪一份成品改來的——沒動過就直接給新人物原本的樣子。
 *  → { look, notes:['衣裳', '髮型'] }，notes 是不合用、已換成相近款式的項目 */
function toForm(l, form, base) {
  const from = formOf(l), to = formOf({ form }), hero = HEROES.find(h => h.sex === to.sex && h.stage === to.stage), notes = [], same = from.sex === to.sex;
  const def = dress(hero.look) || {}, fresh = canon(l) === canon(base), src = cp(l || {});
  if (fresh && (!from.id || canon({ form: from.id }) === canon(base) || HEROES.some(h => canon(dress(h.look)) === canon(base)))) return { look: to.id === (def.form || null) ? def : { form: to.id }, notes };
  const out = { colors: Object.assign({}, src.colors), face: Object.assign({}, src.face), body: Object.assign({}, src.body) }; if (to.id) out.form = to.id;
  for (const s of KEEP) { if (same || (src.colors && src.colors[s]) || colorOf(l, s) !== colorOf(base, s)) out.colors[s] = colorOf(l, s); }
  for (const s of KEEP) if (out.colors[s] === colorOf(to.id ? { form: to.id } : null, s)) delete out.colors[s];
  const n = to.stage === 'child' ? 2 : to.sex === 'm' ? 1 : 0, K = to.keys;
  // 衣裳
  const o0 = outfitOf(l), okO = K ? K.outfit.indexOf(o0) >= 0 : HE.LOOK_KEYS.outfit.indexOf(o0) >= 0;
  if (okO) out.outfit = o0; else { const c = K ? WEAR[KIND[o0] || 'robe'][n] : [KIND[o0] === 'robe' || KIND[o0] === 'plain' ? 'susha' : 'shuangyue']; out.outfit = c.find(x => !K || K.outfit.indexOf(x) >= 0); notes.push('衣裳'); for (const s of ['a_main', 'a_teal', 'a_navy', 'b_main', 'b_veil', 'b_sash', 'b_shoe', 'gold', 'jade', 'silver', 'iron', 'leather', 'hairband']) delete out.colors[s]; }
  // 髮型：整款認得就留著；否則找同一種味道的後髮，前髮盡量不變
  const h0 = hairIdOf(l), q = h0.split('.'), okH = K ? HE.fixLook({ form: to.id, hair: h0 }).hair === h0 : HE.LOOK_KEYS.hair.indexOf(h0) >= 0;
  if (okH) out.hair = h0; else if (!K) { out.hair = { tail: 'tail', buns: 'loops', loose: 'moon', half: 'yunfeng' }[HKIND[q[0]]] || 'yunfeng'; notes.push('髮型'); }
  else { const b = HAIRS[HKIND[q[0]] || 'half'][n]; if (K.hair.indexOf(b) >= 0) out.hair = b; else { const F = K.odd && K.odd[b] || K.front; out.hair = b + '.' + (F.indexOf(q[1]) >= 0 ? q[1] : F[0]); } notes.push('髮型'); }
  // 臉與身型：同性別的青年、成年之間照留；換性別時找同名的身型，其餘由 fixLook 篩掉
  if (src.build && to.stage !== 'child') out.build = same ? src.build : (to.sex === 'm' ? 'm_' : 'f_') + { tall: 'tall', heroic: 'mighty', mighty: 'heroic', petite: 'lean', lean: 'petite', soft: 'broad', broad: 'soft', even: 'even' }[src.build.slice(2)];
  if (!K) for (const k of ['type', 'lids', 'brow', 'nose', 'lips', 'beard', 'mark', 'age']) delete out.face[k]; else for (const k of ['eye', 'shape', 'mouth']) delete out.face[k];
  if (!same || to.stage === 'child' || from.stage === 'child' || !from.id !== !to.id) { delete out.face.pts; for (const k of ['eyeSize', 'eyeTilt', 'iris', 'mouthSize']) delete out.face[k]; }
  return { look: HE.fixLook(out) || null, notes };
}

// ---- 5. 隨機：只從這個體格的清單裡挑，配色取成套的 ----
const pk = a => a[Math.floor(Math.random() * a.length)];
const HAIRC = ['#1c1b22', '#2a2628', '#29344a', '#5a3b2c', '#4a3226', '#33343c', '#8a5a3a', '#e6eaf0', '#a99bd0', '#8e2b33'], IRISC = ['#e59a2c', '#6b5a52', '#8a5a34', '#3f8fd0', '#3fa873', '#8a63cf', '#c83b46', '#93a3b8'];
function randColors(l) {
  const L = LT(), F = F0(l), id = outfitOf(l), S = F ? L.outfitChoices(F).find(x => x.id === id).schemes : L.SCHEMES[id], c = Object.assign({}, pk(S)[1]), h = pk(HAIRC);
  c.hair = h; if (Math.random() < .4) c.hairTip = pk(L.dyesOf('hairTip'))[1]; else c.hairTip = h; c.iris = pk(IRISC); c.skin = F ? pk(L.faceChoices(F).skins).hex : pk(L.dyesOf('skin').slice(0, 5))[1]; if (!F) c.lip = pk(L.dyesOf('lip'))[1]; return c;
}
/** part：'all' 整個人、'body' 'face' 'hair' 'outfit' 這一頁、'colors' 只換顏色。keepFace：親手捏過的臉不動 */
function random(l, part, keepFace) {
  const L = LT(), F = F0(l), o = cp(l || {}), all = part === 'all', c = randColors(l); o.colors = Object.assign({}, o.colors); o.face = Object.assign({}, o.face);
  const C = F && L.faceChoices(F), slots = () => (F ? F.outfits[outfitOf(o)].slots : L.OUTFITS[outfitOf(o)].slots);
  if (all || part === 'outfit') { o.outfit = pk(F ? L.outfitChoices(F).map(x => x.id) : Object.keys(L.OUTFITS)); const S = F ? L.outfitChoices(F).find(x => x.id === o.outfit).schemes : L.SCHEMES[o.outfit]; for (const s of slots()) delete o.colors[s]; Object.assign(o.colors, pk(S)[1]); }
  if (all || part === 'hair') o.hair = F ? pk(pk(L.hairChoices(F)).fronts).hair : pk(Object.keys(L.HAIRS));
  if (all || part === 'hair') { o.colors.hair = c.hair; o.colors.hairTip = c.hairTip; delete o.colors.brow; }
  if ((all || part === 'body') && F) { if (C.builds.length) o.build = pk(C.builds).id; o.body = { height: Math.round((Math.random() * 1.2 - .6) * 100) / 100 }; }
  if (all || part === 'body') { o.colors.skin = c.skin; if (!F) o.body = Object.fromEntries(HE.LOOK_KEYS.body.filter(k => k !== 'bust' && k !== 'hip' && Math.random() < .5).map(k => [k, Math.round((Math.random() * .8 - .4) * 100) / 100])); }
  if ((all || part === 'face') && !keepFace) {
    if (F) { o.face = {}; for (const [k, L2] of [['type', C.types], ['lids', C.lids], ['brow', C.brow], ['nose', C.nose], ['lips', C.lips]]) if (L2.length) o.face[k] = pk(L2).id; if (C.beard.length && Math.random() < .4) o.face.beard = pk(C.beard).id; if (Math.random() < .3) o.face.mark = pk(C.mark).id; if (C.age.length && Math.random() < .4) o.face.age = pk(C.age).id; }
    else o.face = { eye: pk(Object.keys(L.EYES)) };
    o.colors.iris = c.iris; if (!F) o.colors.lip = c.lip;
  }
  if (part === 'colors') o.colors = c;
  return HE.fixLook(o);
}

// ---- 6. 小畫：五官、臉型、身型的卡片。線條就取自雕臉用的同一份數值，畫一次留著 ----
const PIC = new Map(), INK = '#3a2f28';
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
/** 以公釐為單位的正面臉。kind：type 臉型、lids 眼、brow 眉、nose 鼻、lips 唇、beard 鬍、mark 記號、age 年紀線 */
function facePic(form, kind, id, type) {      // type：目前的臉型，讓「隨臉型」那張畫的是它自己的五官
  const key = [form, kind, id, kind === 'type' ? '' : type].join(); if (PIC.has(key)) return PIC.get(key); const L = LT(), sel = {}; if (type && kind !== 'type') sel.type = type; if (id) sel[kind] = id; const F = L.formOf({ form, face: sel }); const S = F.face.spec, W = 148, H = 124, c = canvas(W, H), x = c.getContext('2d'), kid = F.stage === 'child';
  // 取景（公釐，原點在兩眼之間）
  const V = { type: [0, -20, 236], lids: [33, 1, 72], brow: [35, 16, 86], nose: [0, -30, 84], lips: [0, -63, 78], beard: [0, -52, 150], mark: [0, -14, 176], age: [0, -20, 176] }[kind], k = W / V[2], X = v => W / 2 + (v - V[0]) * k, Y = v => H / 2 - (v - V[1]) * k, mm = r => [r[1] * 1000, (r[0] - 1.525) * 1000];
  const E = S.eye, ex = E.x * 1000, line = (P, w, col, close, fill) => { x.beginPath(); P.forEach(([a, b], i) => { if (!i) x.moveTo(X(a), Y(b)); else if (i < P.length - 1) { const n = P[i + 1]; x.quadraticCurveTo(X(a), Y(b), X((a + n[0]) / 2), Y((b + n[1]) / 2)); } else x.lineTo(X(a), Y(b)); }); if (close) x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (w) { x.lineWidth = w; x.strokeStyle = col || INK; x.stroke(); } };
  x.lineCap = x.lineJoin = 'round';
  const skin = kid ? '#fbe6d8' : F.sex === 'm' ? '#f4dccb' : '#fbe8dc', sect = S.sect.map(mm), top = sect[sect.length - 1], half = sect.concat([[top[0] * .97, top[1] + 26], [top[0] * .74, top[1] + 62], [top[0] * .36, top[1] + 82], [0, top[1] + 86]]), out = half.concat(half.slice().reverse().map(([a, b]) => [-a, b]));
  if (kind !== 'type') { x.fillStyle = skin; x.fillRect(0, 0, W, H); } else line([[-26, -160], [-24, -104], [24, -104], [26, -160]].map(([a, b]) => [a * (kid ? .8 : 1), b]), 1.2, 'rgba(58,47,40,.4)', true, '#e9cdba');
  if (kind === 'type' || kind === 'beard' || kind === 'mark' || kind === 'age') {
    for (const s of [1, -1]) line([[s * 70, 10], [s * 80, 12], [s * 80, -12], [s * 70, -26]], 1.2, INK, true, skin);
    line(out, 1.7, INK, true, skin); x.save(); x.beginPath(); out.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); x.clip();
    const g = x.createLinearGradient(X(-78), 0, X(78), 0); g.addColorStop(0, 'rgba(196,132,108,.34)'); g.addColorStop(.26, 'rgba(196,132,108,0)'); g.addColorStop(.74, 'rgba(196,132,108,0)'); g.addColorStop(1, 'rgba(196,132,108,.34)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore();
    x.fillStyle = '#453c40'; x.beginPath(); const hl = top[1] + 10; x.moveTo(X(-top[0] - 3), Y(4)); x.quadraticCurveTo(X(-top[0] + 2), Y(hl - 8), X(-46), Y(hl + 6)); x.quadraticCurveTo(X(-14), Y(hl + 12), X(0), Y(hl + 5)); x.quadraticCurveTo(X(14), Y(hl + 12), X(46), Y(hl + 6)); x.quadraticCurveTo(X(top[0] - 2), Y(hl - 8), X(top[0] + 3), Y(4)); x.quadraticCurveTo(X(top[0] + 16), Y(hl + 60), X(0), Y(hl + 96)); x.quadraticCurveTo(X(-top[0] - 16), Y(hl + 60), X(-top[0] - 3), Y(4)); x.fill();
  }
  const eye = s => {
    const P = (a) => a.map(([u, v]) => [s * (ex + u), v]), up = P(E.up), lo = P(E.lo), all = up.concat(lo.slice().reverse());
    x.save(); x.beginPath(); all.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); x.closePath(); x.fillStyle = '#fffaf5'; x.fill(); x.clip();
    const cx = X(s * ex), cy = Y(0), rx = E.iris[0] * k, ry = E.iris[1] * k, g = x.createLinearGradient(0, cy - ry, 0, cy + ry); g.addColorStop(0, '#4a3428'); g.addColorStop(.6, '#9a6a3c'); g.addColorStop(1, '#d8a866'); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); x.fillStyle = '#2a1d18'; x.beginPath(); x.ellipse(cx, cy, rx * .42, ry * .46, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - rx * .34, cy - ry * .42, rx * .24, 0, 7); x.fill();
    x.fillStyle = 'rgba(90,60,60,.20)'; x.fillRect(X(s * ex) - 40 * k, Y(E.up[6][1]) - 2, 80 * k, 4.5 * k); x.restore();
    const lt = S.lash ? S.lash.thick : 3; line(up, Math.max(1.6, lt * k * .55), '#2c211f'); const a = up[up.length - 1], w = (S.lash && S.lash.wing || 1) * 2.6; line([a, [a[0] + s * w, a[1] + w * .75]], Math.max(1.2, lt * k * .4), '#2c211f'); line(lo.slice(4), 1, 'rgba(80,50,45,.6)');
    if (E.crease > 1.2) line(up.slice(2, 9).map(([u, v]) => [u, v + E.crease + 1]), .9, 'rgba(110,70,58,.65)');
  };
  const brow = s => { const B = S.brow; if (!B) return; const P = B.path.map(([u, v]) => [s * (ex + u), v]), n = P.length, h2 = i => B.half * (1.05 - .75 * i / (n - 1)) * (i ? 1 : .8), poly = P.map(([a, b], i) => [a, b + h2(i)]).concat(P.map(([a, b], i) => [a, b - h2(i)]).reverse()); line(poly, 0, null, true, 'rgba(52,40,38,' + (B.soft ? .72 : .9) + ')'); if (/cut/.test(kind === 'brow' ? id || '' : '')) { x.strokeStyle = skin; x.lineWidth = 2.2; x.beginPath(); x.moveTo(X(s * (ex + 14)), Y(P[4][1] + 6)); x.lineTo(X(s * (ex + 18)), Y(P[4][1] - 6)); x.stroke(); } };
  const nose = big => {
    const N = S.nose, y0 = (N.profile[4][0] - 1.525) * 1000, w = N.width[0][1] + 3 + N.wing * 2, c2 = 'rgba(122,72,58,' + (big ? .85 : .6) + ')';
    if (big) { x.fillStyle = 'rgba(206,142,118,.30)'; x.beginPath(); x.moveTo(X(4), Y(8)); N.width.slice().reverse().forEach(([y, a]) => x.lineTo(X(a), Y((y - 1.525) * 1000))); x.lineTo(X(w), Y(y0 - 8)); x.lineTo(X(3), Y(y0 - 11)); x.lineTo(X(2.5), Y(y0 + 4)); x.fill(); line([[N.width[3][1] * .6, 6], [N.width[2][1] * .8, -14], [N.width[1][1] * .9, y0 + 4]], 1.2, 'rgba(122,72,58,.45)'); for (const s of [1, -1]) line([[s * w * .84, y0 - 1], [s * w, y0 - 5], [s * w * .86, y0 - 10], [s * w * .55, y0 - 9]], 1.5, c2); }
    line([[-3.4, y0 - 9.5], [0, y0 - 11.5 + (N.up || 0)], [3.4, y0 - 9.5]], big ? 1.8 : 1.2, c2); if (big) for (const s of [1, -1]) line([[s * 3, y0 - 9], [s * 5.4, y0 - 8], [s * 7, y0 - 9.4]], 2, 'rgba(96,48,40,.8)');
  };
  const lips = big => {
    const M = S.mouth, y = (M.y - 1.525) * 1000, w = M.w, u = M.curve * 1.2, C = [[-w, y + u], [-w * .5, y + u * .15], [0, y - .3], [w * .5, y + u * .15], [w, y + u]], col = F.sex === 'm' ? '#c98a7c' : kid ? '#e09a90' : '#d9827c';
    line([[-w, y + u], [-w * .42, y + M.up * 1.25 + .5], [-w * .14, y + M.up * 1.35], [0, y + M.up * 1.02], [w * .14, y + M.up * 1.35], [w * .42, y + M.up * 1.25 + .5], [w, y + u], [w * .5, y], [0, y - .4], [-w * .5, y]], 0, null, true, col); line([[-w, y + u], [-w * .55, y - M.lo * .95], [0, y - M.lo * 1.35], [w * .55, y - M.lo * .95], [w, y + u], [0, y - .4]], 0, null, true, col); line(C, big ? 1.9 : 1.3, '#7a3e38');
    if (id === 'l_gap' && big) { x.fillStyle = '#fff'; x.fillRect(X(-4.4), Y(y - .2), 4 * k, 2.6 * k); x.fillRect(X(1), Y(y - .2), 4 * k, 2.6 * k); }
  };
  if (kind === 'lids') { eye(1); brow(1); } else if (kind === 'brow') { brow(1); eye(1); } else if (kind === 'nose') { nose(true); lips(false); } else if (kind === 'lips') { lips(true); nose(false); }
  else { for (const s of [1, -1]) { brow(s); eye(s); } nose(false); lips(false); }
  if (kind === 'beard' && id && id !== 'h_none') {
    const my = (S.mouth.y - 1.525) * 1000, cy = sect[0][1], jaw = half.filter(p => p[1] < -30); x.save();
    if (id === 'h_shadow' || id === 'h_short' || id === 'h_flame') { const P = jaw.map(([a, b]) => [a * .97, b]), I = [[52, -34], [30, my + 13], [0, my + 11]], poly = P.concat(I, I.slice().reverse().map(([a, b]) => [-a, b]), P.slice().reverse().map(([a, b]) => [-a, b])); line(poly, 0, null, true, id === 'h_shadow' ? 'rgba(96,104,116,.34)' : 'rgba(48,38,36,.86)'); lips(false); if (id === 'h_flame') for (const a of [-24, -12, 0, 12, 24]) line([[a - 7, cy + 5], [a + 3, cy - 14 + Math.abs(a) * .3], [a + 7, cy + 5]], 0, null, true, 'rgba(48,38,36,.9)'); }
    if (/tash|goat|long|short|flame/.test(id)) for (const s of [1, -1]) line([[s * 1.5, my + 11], [s * 14, my + 9], [s * (id === 'h_tash' ? 27 : 23), my - 2], [s * 14, my + 5.5], [s * 1.5, my + 7]], 0, null, true, 'rgba(46,36,34,.92)');
    if (id === 'h_goat' || id === 'h_long') { const l = id === 'h_long' ? 62 : 26; line([[-9, my - 13], [-10, cy - l * .4], [0, cy - l], [10, cy - l * .4], [9, my - 13], [0, my - 10]], 0, null, true, 'rgba(46,36,34,.92)'); }
    x.restore();
  }
  if (kind === 'mark') { const dot = (a, b, r, col) => { x.fillStyle = col || '#4a2c26'; x.beginPath(); x.arc(X(a), Y(b), r * k, 0, 7); x.fill(); }, my = (S.mouth.y - 1.525) * 1000, sc = (P, w) => { line(P, w * k, 'rgba(178,88,76,.85)'); line(P, w * k * .4, 'rgba(255,226,214,.9)'); };
    if (id === 'k_tear') dot(ex + 13, -19, 2.4); if (id === 'k_lipmole') dot(20, my - 9, 2.4); if (id === 'k_dimple') for (const s of [1, -1]) line([[s * 29, my + 9], [s * 33, my + 3], [s * 30, my - 4]], 1.8, 'rgba(150,84,70,.8)');
    if (id === 'k_freckle') for (let i = 0; i < 22; i++) dot((i % 2 ? 1 : -1) * (12 + (i * 17.3) % 38), -20 - (i * 7.7) % 17, 1.05, 'rgba(158,98,66,.8)'); if (id === 'k_sun') { for (const s of [1, -1]) { const g = x.createRadialGradient(X(s * 34), Y(-27), 1, X(s * 34), Y(-27), 26 * k); g.addColorStop(0, 'rgba(206,104,78,.62)'); g.addColorStop(1, 'rgba(206,104,78,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); } }
    if (id === 'k_browscar') { x.strokeStyle = skin; x.lineWidth = 3.6 * k; x.beginPath(); x.moveTo(X(-ex - 12), Y(34)); x.lineTo(X(-ex - 6), Y(12)); x.stroke(); sc([[-ex - 12, 33], [-ex - 9, 23], [-ex - 6, 13]], 1.6); } if (id === 'k_nosescar') sc([[-22, -23], [0, -20], [24, -24]], 2.6); if (id === 'k_cheekscar') sc([[34, -20], [42, -34], [46, -52]], 2.8); if (id === 'k_wavescar') sc([[30, -26], [37, -30], [42, -25], [49, -31], [55, -26]], 2.4);
    if (id === 'k_huadian') { x.fillStyle = '#c63a3c'; for (const a of [-.7, 0, .7]) { x.save(); x.translate(X(0), Y(30)); x.rotate(a); x.beginPath(); x.ellipse(0, -6 * k, 2.3 * k, 6 * k, 0, 0, 7); x.fill(); x.restore(); } dot(0, 27, 2, '#e8b84c'); } if (id === 'k_tired') for (const s of [1, -1]) line([[s * (ex - 14), -14], [s * ex, -19], [s * (ex + 15), -13]], 4 * k, 'rgba(104,112,142,.55)'); if (id === 'k_fang') { x.fillStyle = '#fff'; x.strokeStyle = '#8a5a50'; x.lineWidth = .8; x.beginPath(); x.moveTo(X(5), Y(my + .4)); x.lineTo(X(8), Y(my - 6)); x.lineTo(X(11), Y(my + .8)); x.closePath(); x.fill(); x.stroke(); } }
  if (kind === 'age' && id && id !== 'a_none') { const a = { a_light: .35, a_mid: .62, a_deep: .85 }[id], my = (S.mouth.y - 1.525) * 1000; for (const s of [1, -1]) { line([[s * 13, -34], [s * 22, -46], [s * 25, my + 2]], 1.8, 'rgba(120,66,54,' + a + ')'); line([[s * (ex + 26), 6], [s * (ex + 34), 9]], 1.3, 'rgba(120,66,54,' + a + ')'); line([[s * (ex + 26), 1], [s * (ex + 34), 0]], 1.3, 'rgba(120,66,54,' + a + ')'); if (id !== 'a_light') line([[s * (ex - 14), -14], [s * ex, -19], [s * (ex + 14), -14]], 1.4, 'rgba(120,66,54,' + a + ')'); } }
  if (PIC.size > 260) PIC.clear(); PIC.set(key, c); return c;
}
/** 身型：依體型表畫的正面剪影（肩、腰、胯、腿的寬窄就是真的數字） */
function buildPic(form, id) {
  const key = 'b' + form + id; if (PIC.has(key)) return PIC.get(key); const L = LT(), F = L.formOf({ form, build: id }), W = 72, H = 150, c = canvas(W, H), x = c.getContext('2d'), k = 138 / 1.98, X = v => W / 2 + v * k * 1.12, Y = v => H - 6 - v * k, A = F.anat, J = F.joints;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6f8f92'); g.addColorStop(1, '#3f5a62'); x.fillStyle = g; x.lineJoin = 'round';
  const poly = P => { x.beginPath(); P.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); x.closePath(); x.fill(); };
  const T = [], y0 = J.hips[1] - .06, y1 = J.L_upperArm[1] + .03; for (let i = 0; i <= 18; i++) { const y = y0 + (y1 - y0) * i / 18; T.push([A.torsoAt(y)[0] * 1.06, y]); } T.push([J.L_upperArm[0] * .62, y1 + .012], [.050, J.neck[1] + .012]); poly(T.concat(T.slice().reverse().map(([a, b]) => [-a, b])));
  for (const s of [1, -1]) { const G = [], G2 = []; for (let i = 0; i <= 16; i++) { const y = .05 + (J.hips[1] - .02 - .05) * i / 16, [cx, , a, b] = A.legAt(y), r = (a + b) / 2 * 1.02; G.push([s * (cx + r + .012), y]); G2.push([s * (cx - r + .012), y]); } poly(G.concat(G2.reverse())); const sx = J.L_upperArm[0], sy = J.L_upperArm[1], ln = Math.abs(J.L_hand[0] - sx), I = [], O = []; for (let i = 0; i <= 12; i++) { const u = i / 12, r = A.armAt(sx + ln * u)[2] * 1.08, a = sx + .008 + u * ln * .19, y = sy + .006 - u * ln * .98; O.push([s * (a + r), y]); I.push([s * (a - r), y]); } poly(O.concat(I.reverse())); x.beginPath(); x.arc(X(s * (sx + .004)), Y(sy + .002), A.armAt(sx)[2] * 1.22 * k, 0, 7); x.fill(); x.beginPath(); x.ellipse(X(s * (sx + .012 + ln * .205)), Y(sy - ln - .045), .025 * k * 1.1, .068 * k, -s * .12, 0, 7); x.fill(); x.beginPath(); x.ellipse(X(s * (A.legAt(.08)[0] + .018)), Y(.028), .040 * k, .026 * k, 0, 0, 7); x.fill(); }
  const R = A.HEAD; poly([[-.045, J.neck[1] - .03], [.045, J.neck[1] - .03], [.036, J.head[1] + .03], [-.036, J.head[1] + .03]]); x.beginPath(); x.ellipse(X(0), Y(R.c[1] - .006), R.r[0] * k * 1.12, (R.r[1] + .018) * k, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(X(0), Y(R.c[1] + R.r[1] + .020), .044 * k, .030 * k, 0, 0, 7); x.fill();
  PIC.set(key, c); return c;
}
XX.looks = { HEROES, PRESETS, dress, canon, toForm, random, colorOf, outfitOf, hairOf: hairIdOf, hairInfo: l => hairOf(F0(l), hairIdOf(l)), facePic, buildPic, KEEP, KIND, HKIND };
