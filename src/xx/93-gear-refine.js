// 93-gear-refine.js — [equip v4] 煉器：重鑄詞綴／注靈／升階／開光（器靈）／拆解＋器魂兌換（docs/EQUIP_EXPANSION.md §8）
// Works on generated gear (84-gear-gen, spec in town.gx). 淬鍊 +1～+15 is in 92-b-craft-core.js (it also handles gen gear); 選類別與品階的鍛造在 92-d-forge.js.
// Rules only: the pictures and buttons of 「精修」 are in 93-c-forge-refine.js.
const XX = window.XX; if (!XX) return;
const TL = XX.townLife, GG = XX.gearGen, C = XX.combat;
if (!TL || !GG || !TL.gearSpec) return;
const ITEMS = TL.items, PL = XX.player;
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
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
  sp.af[idx] = nw; if (sp.ar) delete sp.ar[old]; TL.regenGear(uid); xpForge(12 + sp.g * 6); forgeFx(1 + Math.min(3, sp.g), true);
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
  if (sp.lk) { toast('這件上了鎖，先解鎖再拆解。'); return { ok: false, reason: 'lock' }; }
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
  const sp = GG.roll({ source: 'forge', realm: PL.tier | 0, lv: PL.lv | 0, qboost: forgeLv() * FG.qboost_per_lv, owned }), uid = TL.giveGear(GG.BASES[sp.cat][sp.b].heir ? sp : XX.craft.gear.sign(sp));      // 熔煉出來的也自有其名；傳世器仍用本名
  if (!uid) return { ok: false, reason: 'gen' };
  xpForge(25); forgeFx(1 + Math.min(3, ITEMS[uid].grade), true);
  toast('熔煉鍛造：' + ITEMS[uid].name);
  refresh(); return { ok: true, uid };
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

/** 這一項精修能動哪些裝備（行囊裡的生成裝備，品階高的在前） */
function listFor(tab) {
  const out = [], bag = TL.state && TL.state.bag ? TL.state.bag : {};
  for (const id in bag) {
    const it = ITEMS[id]; if (!it || !it.gen || !has(id)) continue;
    if (tab === 'infuse' && it.grade < 2) continue;
    if (tab === 'ascend' && it.grade >= NG - 1) continue;
    if (tab === 'spirit' && it.spirit) continue;
    if (tab === 'salvage' && (it.heir || TL.worn(id) || (specOf(id) || {}).lk)) continue;
    if (tab === 'recast' && (it.heir || !it.af.length)) continue;
    out.push(id);
  }
  return out.sort((a, b) => ITEMS[b].grade - ITEMS[a].grade || (ITEMS[a].name < ITEMS[b].name ? -1 : 1));
}

XX.gearRefine = { listFor, canPay, specOf, recast, infuse, ascend, awaken, salvage, exchange, smelt, forgeCost, cost, salvageGain, SOUL_EXCHANGE };
