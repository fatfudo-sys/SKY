// 93-gear-refine.js — [equip v4] 煉器：重鑄詞綴／注靈／升階／開光（器靈）／拆解＋器魂兌換（docs/EQUIP_EXPANSION.md §8）
// Works on generated gear (84-gear-gen, spec in town.gx). 淬鍊 +1～+15 stays in 92-craft-alchemy (it also handles gen gear).
// The five tabs render inside the 煉丹・煉器閣 panel (#xxCraft): 92 calls XX.gearRefine.render(tab, sel, listEl, detEl).
const XX = window.XX; if (!XX) return;
const TL = XX.townLife, GG = XX.gearGen, C = XX.combat;
if (!TL || !GG || !TL.gearSpec) return;
const ITEMS = TL.items, PL = XX.player;
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const stones = () => (PL ? PL.stones | 0 : 0);
const addStones = n => { try { if (C && C.addStones) C.addStones(n); else PL.stones = Math.max(0, (PL.stones | 0) + n); } catch (e) { /* combat */ } };
const has = id => TL.has(id), iname = id => TL.iname(id);
const xpForge = n => { try { if (XX.craft && XX.craft.addXp) XX.craft.addXp('forging', n); } catch (e) { /* craft */ } };
const forgeFx = (lv, ok) => { try { if (XX.xvfx && XX.xvfx.forgeFx) XX.xvfx.forgeFx(XX.body || null, lv, ok); } catch (e) { /* fx */ } };
const refresh = () => { try { XX.craft && XX.craft.refresh && XX.craft.refresh(); } catch (e) { /* ui */ } };
const NG = GG.GRADES.length;

// ---- costs ----------------------------------------------------------------------------------------------------
const ASCEND = [null,                                     // target grade → materials, 靈石
  { mats: [['tr_18', 2]], stones: 120 },                  // → 黃
  { mats: [['tr_19', 2], ['tr_20', 1]], stones: 320 },    // → 玄
  { mats: [['tr_24', 2], ['tr_23', 1]], stones: 750 },    // → 地
  { mats: [['tr_25', 2], ['tr_47', 1]], stones: 1600 }    // → 天
];
const SOUL_EXCHANGE = 120;
const cost = {
  recast: sp => ({ mats: [['mt_sand', 1 + sp.g + Math.max(0, sp.af.length - 1)]], stones: 20 * (sp.g + 1) }),
  infuse: (sp, el) => ({ mats: [['mt_jp_' + el, 1 + sp.g]], stones: 60 * (sp.g + 1) }),
  ascend: sp => ASCEND[sp.g + 1] || null,
  spirit: () => ({ mats: [['mt_spirit', 1]], stones: 0, exp: Math.round(((C && C.expToNext) ? C.expToNext(PL.lv) : 200) * .25) })
};
function canPay(c) {
  if (!c) return '無法進行';
  for (const [id, n] of c.mats) if (has(id) < n) return '缺少' + iname(id) + '（' + has(id) + '/' + n + '）';
  if (stones() < (c.stones | 0)) return '靈石不足（需 ' + c.stones + '）';
  if (c.exp && (PL.exp | 0) < c.exp) return '修為不足（需 ' + c.exp + '，現有 ' + Math.floor(PL.exp) + '）';
  return '';
}
function pay(c) { for (const [id, n] of c.mats) TL.take(id, n); if (c.stones) addStones(-c.stones); if (c.exp) PL.exp = Math.max(0, PL.exp - c.exp); }

const specOf = uid => (ITEMS[uid] && ITEMS[uid].gen ? TL.gearSpec(uid) : null);
const affKey = i => GG.AFFIXES[i][1] + ':' + Object.keys(GG.AFFIXES[i][2])[0];
function guard(uid) {
  const sp = specOf(uid);
  if (!sp || !has(uid)) { toast('行囊中沒有這件裝備。'); return null; }
  return sp;
}

// ---- operations (each returns { ok, ... } and toasts) ----------------------------------------------------------
// 重鑄：重抽第 idx 條詞綴，其餘鎖定不變；傳世器不可
function recast(uid, idx) {
  const sp = guard(uid); if (!sp) return { ok: false, reason: 'missing' };
  if (ITEMS[uid].heir) { toast('傳世器的詞綴天生而成，不可重鑄。'); return { ok: false, reason: 'heir' }; }
  idx = idx | 0;
  if (!sp.af.length || idx < 0 || idx >= sp.af.length) { toast('這件裝備沒有可重鑄的詞綴。'); return { ok: false, reason: 'none' }; }
  const c = cost.recast(sp), why = canPay(c); if (why) { toast(why); return { ok: false, reason: why }; }
  const keep = sp.af.filter((a, i) => i !== idx);
  const pool = GG.AFFIXES.map((a, i) => i).filter(i => i !== sp.af[idx] && !keep.includes(i) && (GG.AFFIXES[i][1] !== 'leg' || sp.g >= 3) && !keep.some(j => affKey(j) === affKey(i)));
  if (!pool.length) { toast('沒有其他詞綴可抽。'); return { ok: false, reason: 'pool' }; }
  pay(c);
  const old = sp.af[idx], nw = pool[Math.floor(Math.random() * pool.length)];
  sp.af[idx] = nw; TL.regenGear(uid); xpForge(12 + sp.g * 6); forgeFx(1 + Math.min(3, sp.g), true);
  toast('重鑄成功：「' + GG.AFFIXES[old][0] + '」→「' + GG.AFFIXES[nw][0] + '」');
  refresh(); return { ok: true, from: old, to: nw };
}
// 注靈：玄品以上；slot 0/1 替換或新增屬性 el
function infuse(uid, slot, el) {
  const sp = guard(uid); if (!sp) return { ok: false, reason: 'missing' };
  if (sp.g < 2) { toast('玄品以上的裝備才承受得住注靈。'); return { ok: false, reason: 'grade' }; }
  if (!GG.ELS[el]) return { ok: false, reason: 'el' };
  slot = Math.max(0, Math.min(1, slot | 0));
  if (slot > sp.els.length) slot = sp.els.length;
  const other = sp.els[slot === 0 ? 1 : 0];
  if (sp.els[slot] === el || other === el) { toast('已經是' + GG.ELS[el].n + '屬性。'); return { ok: false, reason: 'same' }; }
  const c = cost.infuse(sp, el), why = canPay(c); if (why) { toast(why); return { ok: false, reason: why }; }
  pay(c);
  const before = sp.els.map(e => GG.ELS[e].n).join('') || '無';
  sp.els[slot] = el; sp.els = sp.els.filter(Boolean).slice(0, 2);
  TL.regenGear(uid); xpForge(18 + sp.g * 8); forgeFx(2 + Math.min(2, sp.g - 1), true);
  toast('注靈成功：［' + before + '］→［' + sp.els.map(e => GG.ELS[e].n).join('') + '］');
  refresh(); return { ok: true, els: sp.els.slice() };
}
// 升階：品階 +1，詞綴與屬性保留，強化 −3
function ascend(uid) {
  const sp = guard(uid); if (!sp) return { ok: false, reason: 'missing' };
  if (sp.g >= NG - 1) { toast('已是天品，無可再升。'); return { ok: false, reason: 'max' }; }
  const c = cost.ascend(sp), why = canPay(c); if (why) { toast(why); return { ok: false, reason: why }; }
  pay(c);
  sp.g += 1; sp.up = Math.max(0, (sp.up | 0) - 3);
  TL.regenGear(uid); xpForge(40 + sp.g * 25); forgeFx(Math.min(4, sp.g + 1), true);
  try { if (sp.g >= 3 && XX.atmo && XX.atmo.flash) XX.atmo.flash(.35); } catch (e) { /* fx */ }
  toast('升階成功！' + ITEMS[uid].name);
  refresh(); return { ok: true, g: sp.g, up: sp.up };
}
// 開光：+10 以上喚醒器靈
function awaken(uid) {
  const sp = guard(uid); if (!sp) return { ok: false, reason: 'missing' };
  if (sp.sp) { toast('此器已有器靈「' + sp.sp.n + '」。'); return { ok: false, reason: 'has' }; }
  if ((sp.up | 0) < 10) { toast('淬鍊到 +10 才能開光。'); return { ok: false, reason: 'up' }; }
  const c = cost.spirit(sp), why = canPay(c); if (why) { toast(why); return { ok: false, reason: why }; }
  pay(c);
  const R = GG.rng((sp.seed ^ 0x5bd1e995) >>> 0);
  sp.sp = { n: GG.SPIRIT_NAMES[Math.floor(R() * GG.SPIRIT_NAMES.length)], k: Math.floor(R() * GG.SPIRITS.length), lv: 1, xp: 0 };
  TL.regenGear(uid); xpForge(80); forgeFx(4, true);
  try { if (XX.atmo && XX.atmo.flash) XX.atmo.flash(.4); } catch (e) { /* fx */ }
  const S = ITEMS[uid].spirit;
  toast('開光成功！器靈「' + S.n + '」甦醒（' + S.label + '）');
  refresh(); return { ok: true, spirit: S };
}
// 拆解：換回洗煉砂、精魄、器魂（地品以上另有器靈石）；穿著中與傳世器不可
function salvageGain(sp) {
  const out = [['mt_sand', 1 + sp.g + (sp.q >= 3 ? 1 : 0)], ['mt_soul', Math.round((sp.g + 1) * (2 + sp.q))]];
  for (const e of sp.els) out.push(['mt_jp_' + e, 1 + Math.floor(sp.g / 2)]);
  if (sp.g >= 2 && (sp.up | 0) >= 7) out.push(['it_25', 2]);
  if (sp.g >= 3) out.push(['mt_spirit', 1]);
  return out;
}
function salvage(uid) {
  const sp = guard(uid); if (!sp) return { ok: false, reason: 'missing' };
  if (TL.worn(uid)) { toast('先卸下再拆解。'); return { ok: false, reason: 'worn' }; }
  if (ITEMS[uid].heir) { toast('傳世器每份存檔只有一件，不可拆解。'); return { ok: false, reason: 'heir' }; }
  const gain = salvageGain(sp), name = ITEMS[uid].name;
  TL.take(uid, 1);
  for (const [id, n] of gain) TL.give(id, n);
  xpForge(6 + sp.g * 4); forgeFx(1, false);
  toast('拆解了 ' + name + '：' + gain.map(([id, n]) => iname(id) + '×' + n).join('、'));
  refresh(); return { ok: true, gain };
}
// 器魂兌換：120 器魂 → 一件傳世器（天劫來源；若傳世器已集齊則為地品以上神兵）
function exchange() {
  if (has('mt_soul') < SOUL_EXCHANGE) { toast('器魂不足（' + has('mt_soul') + '/' + SOUL_EXCHANGE + '）'); return { ok: false, reason: 'soul' }; }
  TL.take('mt_soul', SOUL_EXCHANGE);
  const uid = TL.giveGear({ source: 'tribulation', heir: true });
  if (!uid) { TL.give('mt_soul', SOUL_EXCHANGE); return { ok: false, reason: 'gen' }; }
  forgeFx(4, true); toast('器魂凝聚成形：' + ITEMS[uid].name);
  refresh(); return { ok: true, uid };
}

// [equip v6] 熔煉鍛造：器魂＋礦材＋靈石 → 一件「煉器」來源的裝備；品階受境界上限，品質加成隨煉器師等級
const FG = (XX.DB.gear && XX.DB.gear.forge) || { soul: 30, mats: [['tr_18', 1]], stones: 80, qboost_per_lv: .08 };
const forgeCost = () => ({ mats: [['mt_soul', FG.soul]].concat(FG.mats), stones: FG.stones });
const forgeLv = () => { try { return XX.craft.stats('forging').lv | 0; } catch (e) { return 1; } };
function smelt() {
  const c = forgeCost(), why = canPay(c); if (why) { toast(why); return { ok: false, reason: why }; }
  pay(c);
  const owned = (TL.state && TL.state.heir) || {};
  const uid = TL.giveGear(GG.roll({ source: 'forge', realm: PL.tier | 0, lv: PL.lv | 0, qboost: forgeLv() * FG.qboost_per_lv, owned }));
  if (!uid) return { ok: false, reason: 'gen' };
  xpForge(25); forgeFx(1 + Math.min(3, ITEMS[uid].grade), true);
  toast('熔煉鍛造：' + ITEMS[uid].name);
  refresh(); return { ok: true, uid };
}

// [equip v7] 指定鍛造：煉器頁依「類別 × 品階」列出可鍛造的基底（每格至少 5 件），選定後鍛出該件
const FBG = FG.by_grade || [];
const UI_CATS = GG.UI_CATS || [];
const fsel = { cat: 'sword', g: 0 };        // 煉器頁的篩選
let rcat = 'all';                            // 淬鍊／重鑄…各頁的類別篩選
const realmHi = () => GG.capsFor('forge', { realm: PL.tier | 0 })[1];
function forgeBases(cat, g) {
  const tab = GG.BASES[cat] || [];
  return tab.filter(b => !b.heir && g >= b.g0 && g <= b.g1);
}
function forgeGate(g) {
  const row = FBG[g]; if (!row) return '無法鍛造';
  if (forgeLv() < (row.lv | 0)) return '需煉器師 Lv.' + row.lv + '（目前 Lv.' + forgeLv() + '）';
  if (g > realmHi()) return '境界未至：目前最高只能鍛造' + GG.GRADES[realmHi()].n;
  return '';
}
const forgeBaseCost = g => (FBG[g] ? { mats: FBG[g].mats, stones: FBG[g].stones } : null);
function forgeBase(cat, bi, g) {
  const B = (GG.BASES[cat] || [])[bi]; if (!B || B.heir || g < B.g0 || g > B.g1) { toast('此品階無法鍛造這件。'); return { ok: false, reason: 'base' }; }
  const gate = forgeGate(g); if (gate) { toast(gate); return { ok: false, reason: 'gate' }; }
  const c = forgeBaseCost(g), why = canPay(c); if (why) { toast(why); return { ok: false, reason: why }; }
  pay(c);
  const uid = TL.giveGear(GG.roll({ source: 'forge', cat, base: bi, grade: g, qboost: forgeLv() * FG.qboost_per_lv }));
  if (!uid) return { ok: false, reason: 'gen' };
  xpForge(20 + g * 20); forgeFx(1 + Math.min(3, g), true);
  toast('鍛造成功：' + ITEMS[uid].name);
  refresh(); return { ok: true, uid };
}
// legacy 煉器 recipes (92) sorted into the same filter: category of the output, grade from the recipe tier (一階凡 二階黃 三階玄)
function recipeMatch(r) {
  const it = ITEMS[r.out]; if (!it) return false;
  const c = GG.catOf(it);
  if (!c) return fsel.cat === 'misc';            // 淬火石、穩火符、陣盤…：「器材」, every grade
  return c === fsel.cat && Math.max(0, (r.tier | 0) - 1) === fsel.g;
}
const gpic = (r, px) => (XX.itemPage && XX.itemPage.gearTag ? XX.itemPage.gearTag(r, px) : '');      // 清單小圖，捲到才畫
const big = (r, px) => (XX.gearIcons ? '<span class="gr-pic">' + XX.gearIcons.tag(r, px || 64, { plate: true }) + '</span>' : '');
/** 篩選鈕排成一列時，把選中的那顆捲進畫面 */
const showOn = n => { for (const b of n.querySelectorAll('.gr-flt .on')) { const r = b.parentElement; r.scrollLeft = b.offsetLeft - r.offsetLeft - (r.clientWidth - b.offsetWidth) / 2; } };
const chipRow = (attr, items, cur, cnt) => '<div class="gr-flt">' + items.map(([k, n]) => '<button type="button" class="cr-tab' + (k === cur ? ' on' : '') + (cnt && !cnt[k] && k !== cur && k !== 'all' ? ' z' : '') + '" data-gr="' + attr + '" data-v="' + k + '">' + n + (cnt && cnt[k] ? '<small> ' + cnt[k] + '</small>' : '') + '</button>').join('') + '</div>';
function forgeFilterHTML() {
  return chipRow('fcat', UI_CATS.concat([['misc', '器材']]), fsel.cat) + (fsel.cat === 'misc' ? '' : chipRow('fg', GG.GRADES.map((G, i) => [String(i), G.n]), String(fsel.g)));
}
function forgeListHTML(sel) {
  if (fsel.cat === 'misc') return '';
  const list = forgeBases(fsel.cat, fsel.g), gate = forgeGate(fsel.g);
  return '<div class="gr-sub">' + GG.GRADES[fsel.g].n + '・' + (UI_CATS.find(c => c[0] === fsel.cat) || ['', ''])[1] + '　可鍛 ' + list.length + ' 件' + (gate ? '<br><span class="cr-no">' + esc(gate) + '</span>' : '') + '</div>' +
    list.map(b => { const id = 'gb:' + fsel.cat + ':' + b.i; return '<div class="cr-item ge' + (id === sel ? ' on' : '') + '" data-sel="' + id + '">' + gpic({ cat: fsel.cat, b: b.i, g: fsel.g, q: 1 }, 40) + '<span class="gn" style="color:' + gcol(fsel.g) + '">' + esc(b.n) + '</span><span class="cr-tag">' + GG.GRADES[b.g0].n.slice(0, 1) + '～' + GG.GRADES[b.g1].n.slice(0, 1) + '</span></div>'; }).join('');
}
function forgeDetailHTML(sel) {
  const [, cat, bi] = sel.split(':'), B = (GG.BASES[cat] || [])[bi | 0], g = fsel.g; if (!B) return '';
  const prev = GG.make({ cat, b: B.i, g, q: 1, els: [], af: [] });
  const c = forgeBaseCost(g), gate = forgeGate(g), ok = g >= B.g0 && g <= B.g1;
  const sl = [];
  for (const [k, n, u] of [['atk', '外功', ''], ['spellAtkFlat', '法攻', ''], ['hp', '氣血', ''], ['pdef', '外防', ''], ['crit', '暴擊', '%'], ['cdr', '冷卻', '%'], ['critDmg', '暴傷', '%'], ['move', '移速', '%'], ['dodge', '閃避', '%']]) if (prev[k]) sl.push(n + ' ' + prev[k] + u);
  return big({ cat, b: B.i, g, q: 1 }) + '<h3 style="margin:0 0 4px;color:' + gcol(g) + '">［' + GG.GRADES[g].n + '］' + esc(B.n) + '</h3>' +
    '<div style="color:#bfc7c2">' + esc(GG.CATS[cat].n) + '・可鍛品階 ' + GG.GRADES[B.g0].n + '～' + GG.GRADES[B.g1].n + '</div>' +
    '<div style="margin-top:6px">基礎數值（尋常品質）：' + sl.join('　') + '</div>' +
    '<div style="color:#bfc7c2;font-size:12px;margin-top:4px">品質、五行屬性與詞綴在出爐時隨機決定；煉器師等級越高越易出傳說、神話。</div>' +
    costHTML(c) + btn('forgebase', '起火鍛造', !ok ? '此品階無法鍛造這件' : gate || canPay(c), ' data-v="' + esc(sel) + '"');
}
const refineFilterHTML = ids => { const cnt = {}; for (const id of ids) { const c = GG.catOf(ITEMS[id]); if (c) cnt[c] = (cnt[c] | 0) + 1; } return chipRow('rcat', [['all', '全部']].concat(UI_CATS), rcat, cnt); };
const rcatOk = id => rcat === 'all' || GG.catOf(ITEMS[id]) === rcat;
if (typeof document !== 'undefined' && document.head) {
  const st = document.createElement('style');
  st.textContent = '#xxCraft .gr-flt{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 6px}#xxCraft .gr-flt .cr-tab{padding:3px 8px;font-size:12px}#xxCraft .gr-flt .cr-tab.z{opacity:.4}' +
    '#xxCraft .gr-sub{font-size:12px;color:#bfc7c2;margin:2px 2px 6px}#xxCraft .gr-pic~div{overflow:hidden}#xxCraft .gr-pic{float:left;margin:0 12px 6px 0}#xxCraft :is(.cr-mats,.gr-turn){clear:left}#xxCraft .gr-turn{display:flex;align-items:center;gap:10px;margin-top:8px}';
  document.head.appendChild(st);
}

// ---- 器靈成長：穿戴中的器靈隨擊殺累積靈性（首領 10、精英 3、一般 1），每級需 25 × 等級 ----
XX.on('enemyKilled', e => {
  if (!e || e.dummy) return;
  const g = TL.gear ? TL.gear() : null; if (!g) return;
  const gain = e.boss ? 10 : e.elite ? 3 : 1;
  for (const sl in g) {
    const id = g[sl] && g[sl].id, sp = id && specOf(id);
    if (!sp || !sp.sp || sp.sp.lv >= GG.SPIRIT_MAX) continue;
    sp.sp.xp = (sp.sp.xp | 0) + gain;
    if (sp.sp.xp >= sp.sp.lv * 25) { sp.sp.xp -= sp.sp.lv * 25; sp.sp.lv++; TL.regenGear(id); toast('器靈「' + sp.sp.n + '」成長至 Lv' + sp.sp.lv); }
  }
  // 煉器材料掉落：精英 15% 洗煉砂、首領 洗煉砂×2 與 30% 器靈石、一般 1.5% 隨機精魄
  try {
    if (e.boss) { TL.give('mt_sand', 2); if (Math.random() < .3) { TL.give('mt_spirit', 1); toast('獲得器靈石'); } }
    else if (e.elite) { if (Math.random() < .15) TL.give('mt_sand', 1); }
    else if (Math.random() < .015) TL.give('mt_jp_' + GG.EL_IDS[Math.floor(Math.random() * GG.EL_IDS.length)], 1);
  } catch (er) { /* bag */ }
});

// ---- UI (inside #xxCraft) -------------------------------------------------------------------------------------
const TABS = { recast: '重鑄', infuse: '注靈', ascend: '升階', spirit: '開光', salvage: '拆解' };
const HINT = {
  recast: '選一條詞綴重抽，其他詞綴保持不變。傳世器不可重鑄。',
  infuse: '玄品以上可注靈：新增第二屬性，或更換其中一個屬性。需要對應的五行精魄。',
  ascend: '品階 +1（天品為上限），詞綴與屬性保留，淬鍊等級 −3。',
  spirit: '淬鍊到 +10 的裝備可開光，喚醒一個有名字的器靈。器靈隨穿戴擊殺成長（最高 Lv10），刀光多一道飄帶。',
  salvage: '拆解換回洗煉砂、精魄與器魂；玄品以上另得器靈石。穿著中與傳世器不可拆解。'
};
let pick = { aff: 0, slot: 0, el: 'fire' };
function listGen(tab) {
  const out = [];
  const bag = TL.state && TL.state.bag ? TL.state.bag : {};
  for (const id in bag) {
    const it = ITEMS[id]; if (!it || !it.gen || !has(id)) continue;
    if (tab === 'infuse' && it.grade < 2) continue;
    if (tab === 'ascend' && it.grade >= NG - 1) continue;
    if (tab === 'spirit' && it.spirit) continue;
    if (tab === 'salvage' && (it.heir || TL.worn(id))) continue;
    if (tab === 'recast' && (it.heir || !it.af.length)) continue;
    out.push(id);
  }
  out.sort((a, b) => ITEMS[b].grade - ITEMS[a].grade || (ITEMS[a].name < ITEMS[b].name ? -1 : 1));
  return out;
}
const gcol = g => (GG.GRADES[g] && GG.GRADES[g].col) || '#cfd6dc';
const costHTML = c => {
  if (!c) return '';
  const pic = id => { const h = XX.itemPage ? XX.itemPage.icon(id, 26) : ''; return h ? '<span class="xx-bi">' + h + '</span>' : ''; };
  const rows = c.mats.map(([id, n]) => '<div>' + (pic(id) || '・') + esc(iname(id)) + '：<span class="' + (has(id) >= n ? 'cr-ok' : 'cr-no') + '">' + has(id) + ' / ' + n + '</span></div>');
  if (c.stones) rows.push('<div>・靈石：<span class="' + (stones() >= c.stones ? 'cr-ok' : 'cr-no') + '">' + stones() + ' / ' + c.stones + '</span></div>');
  if (c.exp) rows.push('<div>・修為：<span class="' + ((PL.exp | 0) >= c.exp ? 'cr-ok' : 'cr-no') + '">' + Math.floor(PL.exp) + ' / ' + c.exp + '</span></div>');
  return '<div class="cr-mats"><div><b>消耗</b></div>' + rows.join('') + '</div>';
};
const btn = (act, label, why, extra) => '<button class="cr-btn" data-gr="' + act + '"' + (extra || '') + (why ? ' disabled title="' + esc(why) + '"' : '') + '>' + label + '</button>' + (why ? ' <span class="cr-no" style="font-size:12px">' + esc(why) + '</span>' : '');
const chip = (attr, v, on, label, col) => '<button class="cr-tab' + (on ? ' on' : '') + '" data-gr="' + attr + '" data-v="' + v + '"' + (col ? ' style="border-color:' + col + '"' : '') + '>' + label + '</button>';

/** 現在的樣子 → 之後的樣子 */
const turn = (a, b) => (XX.gearIcons ? '<div class="gr-turn">' + XX.gearIcons.tag(a, 56, { plate: true }) + '<svg width="34" height="16" viewBox="0 0 34 16" aria-hidden="true"><path d="M2 8h26M22 2.5l7 5.5-7 5.5" fill="none" stroke="#e2c683" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' + XX.gearIcons.tag(b, 56, { plate: true }) + '</div>' : '');
function render(tab, sel, listEl, detEl) {
  const all = listGen(tab), ids = all.filter(rcatOk);
  if (!sel || ids.indexOf(sel) < 0) { sel = ids[0] || null; pick.aff = 0; pick.slot = 0; }
  listEl.innerHTML = refineFilterHTML(all) + (ids.length ? ids.map(id => {
    const it = ITEMS[id];
    return '<div class="cr-item ge' + (id === sel ? ' on' : '') + '" data-sel="' + esc(id) + '">' + gpic(id, 40) + '<span class="gn" style="color:' + gcol(it.grade) + '">' + esc(it.name) + '</span>' +
      (TL.worn(id) ? '<span class="cr-tag">穿戴中</span>' : '') + '</div>';
  }).join('') : '<div style="padding:16px;color:#9aa3a0">沒有可' + TABS[tab] + '的裝備。' + (tab === 'infuse' ? '（需玄品以上）' : tab === 'spirit' ? '（需未開光的生成裝備）' : '') + '</div>');
  if (XX.itemPage && XX.itemPage.gearFill) XX.itemPage.gearFill(listEl);
  showOn(listEl);
  let h = '<div style="color:#bfc7c2;font-size:12px;margin-bottom:8px">' + HINT[tab] + '</div>';
  if (tab === 'salvage') {
    const fc = forgeCost(), cap = GG.capsFor('forge', { realm: PL.tier | 0, lv: PL.lv | 0 });
    h += '<div class="cr-mats"><b>熔煉鍛造</b>：以器魂與礦材鍛出一件隨機裝備（目前境界最高 <b style="color:' + gcol(cap[1]) + '">' + GG.GRADES[cap[1]].n + '</b>；煉器師等級越高越易出傳說、神話）' +
      costHTML(fc).replace('<div class="cr-mats"><div><b>消耗</b></div>', '<div>').replace(/<\/div>$/, '</div>') + btn('smelt', '熔煉鍛造', canPay(fc)) + '</div>';
    h += '<div class="cr-mats"><b>器魂兌換</b>：器魂 <span class="' + (has('mt_soul') >= SOUL_EXCHANGE ? 'cr-ok' : 'cr-no') + '">' + has('mt_soul') + ' / ' + SOUL_EXCHANGE + '</span>　→ 一件傳世器（已集齊時為地品以上神兵）<br>' +
      btn('exchange', '兌換', has('mt_soul') >= SOUL_EXCHANGE ? '' : '器魂不足') + '</div>';
  }
  if (!sel) { detEl.innerHTML = h; return sel; }
  const it = ITEMS[sel], sp = specOf(sel);
  h += big(sel) + '<h3 style="margin:0 0 4px;color:' + gcol(it.grade) + '">' + esc(it.name) + '</h3><div style="color:#bfc7c2">' + esc(it.desc) + '</div>';
  if (tab === 'recast') {
    if (pick.aff >= sp.af.length) pick.aff = 0;
    h += '<div style="margin-top:8px">選擇要重抽的詞綴（其餘鎖定）：</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">' +
      sp.af.map((a, i) => chip('aff', i, i === pick.aff, esc(GG.AFFIXES[a][0]) + (i === pick.aff ? '　↻' : '　🔒'))).join('') + '</div>';
    const c = cost.recast(sp); h += costHTML(c) + btn('recast', '重鑄', canPay(c));
  } else if (tab === 'infuse') {
    const n = sp.els.length;
    if (pick.slot > n || pick.slot > 1) pick.slot = Math.min(n, 1);
    h += '<div style="margin-top:8px">目前屬性：' + (n ? sp.els.map(e => '<b style="color:' + GG.ELS[e].col + '">' + GG.ELS[e].n + '</b>').join('・') : '無') + '</div>' +
      '<div style="margin-top:6px">位置：</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">' +
      (n >= 1 ? chip('slot', 0, pick.slot === 0, '更換 ' + GG.ELS[sp.els[0]].n) : '') +
      (n >= 2 ? chip('slot', 1, pick.slot === 1, '更換 ' + GG.ELS[sp.els[1]].n) : chip('slot', n, pick.slot === n, n ? '新增第二屬性' : '新增屬性')) + '</div>' +
      '<div style="margin-top:6px">注入：</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">' +
      GG.EL_IDS.map(e => chip('el', e, pick.el === e, GG.ELS[e].n + '<small> ' + has('mt_jp_' + e) + '</small>', GG.ELS[e].col)).join('') + '</div>';
    const c = cost.infuse(sp, pick.el), same = sp.els.includes(pick.el) ? '已有此屬性' : '';
    if (!same) { const els = sp.els.slice(); els[pick.slot] = pick.el; h += turn(sel, Object.assign({}, sp, { els })); }
    h += costHTML(c) + btn('infuse', '注靈', same || canPay(c));
  } else if (tab === 'ascend') {
    const c = cost.ascend(sp), g2 = GG.GRADES[sp.g + 1];
    h += '<div style="margin-top:8px">升階後：<b style="color:' + gcol(sp.g + 1) + '">' + g2.n + '</b>（數值倍率 ×' + GG.GRADES[sp.g].mult + ' → ×' + g2.mult + '）　淬鍊 +' + (sp.up | 0) + ' → +' + Math.max(0, (sp.up | 0) - 3) + '</div>';
    h += turn(sel, Object.assign({}, sp, { g: sp.g + 1 }));
    h += costHTML(c) + btn('ascend', '升階', canPay(c));
  } else if (tab === 'spirit') {
    const c = cost.spirit(sp), need = (sp.up | 0) < 10 ? '需淬鍊到 +10（目前 +' + (sp.up | 0) + '）' : '';
    h += '<div style="margin-top:8px">器靈的名字與被動在開光時由此器的命數決定。被動：' + GG.SPIRITS.map(s => s[0]).join('・') + ' 其一。</div>';
    h += costHTML(c) + btn('spirit', '開光', need || canPay(c));
  } else if (tab === 'salvage') {
    h += '<div class="cr-mats"><b>可得</b>' + salvageGain(sp).map(([id, n]) => '<div>・' + esc(iname(id)) + ' ×' + n + '</div>').join('') + '</div>' + btn('salvage', '拆解', '');
  }
  detEl.innerHTML = h;
  return sel;
}
let lastSel = null;
const selNow = () => { const o = document.querySelector('#xxCraft .cr-item.on[data-sel]'); return o ? o.dataset.sel : lastSel; };
if (typeof document !== 'undefined') document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#xxCraft [data-gr]'); if (!b || b.disabled) return;
  const a = b.dataset.gr, v = b.dataset.v, id = selNow(); lastSel = id;
  if (a === 'aff') pick.aff = +v | 0;
  else if (a === 'slot') pick.slot = +v | 0;
  else if (a === 'el') pick.el = v;
  else if (a === 'recast') recast(id, pick.aff);
  else if (a === 'infuse') infuse(id, pick.slot, pick.el);
  else if (a === 'ascend') ascend(id);
  else if (a === 'spirit') awaken(id);
  else if (a === 'salvage') salvage(id);
  else if (a === 'exchange') exchange();
  else if (a === 'smelt') smelt();
  else if (a === 'fcat') { fsel.cat = v; lastSel = null; }
  else if (a === 'fg') { fsel.g = +v | 0; lastSel = null; }
  else if (a === 'rcat') { rcat = v; }
  else if (a === 'forgebase') { const [, c, bi] = String(v).split(':'); forgeBase(c, bi | 0, fsel.g); }
  refresh();
});

XX.gearRefine = { tabs: TABS, render, recast, infuse, ascend, awaken, salvage, exchange, smelt, forgeCost, cost,
  forge: { filter: fsel, bases: forgeBases, gate: forgeGate, cost: forgeBaseCost, base: forgeBase, recipeMatch, filterHTML: forgeFilterHTML, listHTML: forgeListHTML, detailHTML: forgeDetailHTML },
  showOn, rcatOk, refineFilterHTML, salvageGain, SOUL_EXCHANGE };
