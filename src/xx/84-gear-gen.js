// 84-gear-gen.js — 裝備實例生成器 XX.gearGen（docs/EQUIP_EXPANSION.md 第一、二期）
// Tables live in data/json/gear_bases.json → tools/gen-data.mjs → src/xx/21-gear-data.js (XX.DB.gear).
// A gear instance is a small spec { cat, b, g, q, els, af, seed, up, src } — everything else (name, stats, mods) is derived
// by make(spec), so saves stay tiny and balance changes apply to old instances. 85-town-life registers each instance as
// ITEMS[uid] (kind 'gear'), so the bag, equip, gearMods and the equipment panel treat it like any other gear item.
// Naming: ［品階］［屬性］前綴詞＋品質詞＋基底名 — e.g. ［凡品］［冰火］嚐血的傳說青鋒劍
//   XX.gearGen(seed, opts)      → spec            (opts.source: 'normal' | 'elite' | 'boss' | 'shop' | 'chest' | 'forge' | 'quest' | 'tribulation')
//   XX.gearGen.make(spec)       → ITEMS entry
const XX = window.XX; if (!XX) return;
const DBG = XX.DB && XX.DB.gear;
if (!DBG) { XX.logErr('gearGen', new Error('XX.DB.gear missing — run node tools/gen-data.mjs')); return; }

// ---- tables (from data) ----------------------------------------------------------------------------------------
const GRADES = DBG.grades.map((g, i) => ({ id: i, n: g.name, mult: g.mult, w: g.vfx_weight, col: g.color }));
const QUALS = DBG.qualities.map((q, i) => ({ id: i, n: q.name, word: q.word, mult: q.mult, w: q.vfx_weight, weight: q.weight }));
const NG = GRADES.length;
const ELS = {}; for (const k in DBG.elements) { const e = DBG.elements[k]; ELS[k] = { n: e.name, col: e.color, spark: e.spark, mod: e.mod }; }
const EL_IDS = Object.keys(ELS);
const AFFIXES = DBG.affixes.map(a => [a.name, a.group, a.mods]);
const CATS = {}; for (const k in DBG.categories) { const c = DBG.categories[k]; CATS[k] = { n: c.name, slot: c.slot, fam: c.family || null, base: c.base, dw: c.drop_weight == null ? 1 : c.drop_weight }; }
const BASE_TAB = {};
for (const c in DBG.bases) BASE_TAB[c] = DBG.bases[c].map((b, i) => ({
  i, n: b.name, el: b.element || null, fam: b.family || (CATS[c] && CATS[c].fam) || null, heir: !!b.heirloom,
  g0: b.heirloom ? 3 : b.grades ? b.grades[0] : 0, g1: b.heirloom ? NG - 1 : b.grades ? b.grades[1] : NG - 1
}));
const SOURCES = DBG.sources;
function pairKind(a, b) {
  if (!a || !b) return '';
  if (DBG.sheng[a] === b || DBG.sheng[b] === a) return 'sheng';
  if (DBG.ke[a] === b || DBG.ke[b] === a) return 'ke';
  return '';
}
const pairName = (a, b) => DBG.pair_names[a + '+' + b] || DBG.pair_names[b + '+' + a] || '';
// highest grade a level may roll (level_caps: [[maxLv, grade], …])
const zoneCap = id => { const Z = DBG.zone_caps || {}; return Z[id] == null || String(id)[0] === '_' ? NG - 1 : Z[id] | 0; };
const realmCap = tier => { const C = (DBG.realm_caps && DBG.realm_caps.caps) || []; return C.length ? C[Math.max(0, Math.min(C.length - 1, tier | 0))] : NG - 1; };
// the grade range a drop may land in for these opts (for UI, docs and the balance check)
function capsFor(source, o) {
  const S = SOURCES[source] || SOURCES.normal; o = o || {};
  let hi = NG - 1; if (o.lv != null) hi = Math.min(hi, gradeCapFor(o.lv)); if (o.zone != null) hi = Math.min(hi, zoneCap(o.zone)); if (o.realm != null) hi = Math.min(hi, realmCap(o.realm));
  const lo = S.min_grade | 0; return [lo, Math.max(lo, hi)];
}
function gradeCapFor(lv) { for (const [m, g] of DBG.level_caps) if ((lv | 0) < m) return g; return NG - 1; }

// ---- random ----------------------------------------------------------------------------------------------------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pickW = (R, arr, wf) => { let tot = 0; for (const x of arr) tot += Math.max(0, wf(x)); if (tot <= 0) return arr[Math.floor(R() * arr.length)]; let r = R() * tot; for (const x of arr) { r -= Math.max(0, wf(x)); if (r <= 0) return x; } return arr[arr.length - 1]; };
const pick = (R, arr) => arr[Math.floor(R() * arr.length) % arr.length];

// ---- roll ------------------------------------------------------------------------------------------------------
// opts: { seed, source, cat, base (index | name), grade, qual, els, af, minGrade, maxGrade, lv (enemy / player level → cap),
//         heir (true: force a 傳世器 if one is free), owned: { 'cat.i': 1 } (傳世器 already in this save) }
function roll(opts) {
  const o = opts || {};
  const seed = (o.seed != null ? o.seed : Math.floor(Math.random() * 4294967296)) >>> 0, R = rng(seed);
  const src = SOURCES[o.source] ? o.source : 'normal', S = SOURCES[src], owned = o.owned || {};
  const cat = o.cat && CATS[o.cat] ? o.cat : pickW(R, Object.keys(CATS), c => CATS[c].dw).toString();
  const tab = BASE_TAB[cat];
  // explicit base
  let b = null;
  if (o.base != null) b = typeof o.base === 'number' ? tab[o.base] : tab.find(x => x.n === o.base);
  // grade: explicit > source weights within [minGrade, maxGrade ∧ level cap]
  // [equip v6] caps: enemy level, zone (zone_caps), the player's realm (realm_caps); the source's floor (首領保底玄品) wins over caps
  let lo = Math.max(0, o.minGrade | 0, S.min_grade | 0), hi = Math.min(NG - 1, o.maxGrade == null ? NG - 1 : o.maxGrade | 0);
  if (o.lv != null) hi = Math.min(hi, gradeCapFor(o.lv));
  if (o.zone != null) hi = Math.min(hi, zoneCap(o.zone));
  if (o.realm != null) hi = Math.min(hi, realmCap(o.realm));
  if (lo > hi) hi = lo;
  let g;
  if (o.grade != null) g = Math.max(0, Math.min(NG - 1, o.grade | 0));
  else { const ids = []; for (let i = lo; i <= hi; i++) ids.push(i); g = pickW(R, ids, i => S.grade_weights[i] || (ids.length === 1 ? 1 : 0)); }
  if (!b) {
    const heirOk = g >= 3 && (o.heir || R() < (S.heirloom || 0));
    const free = tab.filter(x => x.heir && !owned[cat + '.' + x.i]);
    if (heirOk && free.length) b = pick(R, free);
    else {
      const pool = tab.filter(x => !x.heir && g >= x.g0 && g <= x.g1);
      b = pick(R, pool.length ? pool : tab.filter(x => !x.heir));
    }
  }
  if (b.heir && g < 3) g = 3;
  // quality: 傳世器 fixed 傳說／神話; otherwise base weights, high qualities favoured by grade and the source's boost
  const qb = (S.quality_boost || 0) + (+o.qboost || 0);
  const q = o.qual != null ? Math.max(0, Math.min(QUALS.length - 1, o.qual | 0))
    : b.heir ? (R() < .25 ? 5 : 4)
      : pickW(R, QUALS, x => x.weight * (x.id >= 4 ? 1 + g * .5 : 1) * (x.id >= 2 ? 1 + qb : 1) * (x.id === 0 ? 1 / (1 + qb) : 1)).id;
  // elements
  let els = [];
  if (o.els) els = o.els.filter(e => ELS[e]).slice(0, 2);
  else if (!(R() < DBG.no_element_chance[g] && !b.el)) {
    const e1 = b.el && R() < .7 ? b.el : pick(R, EL_IDS); els.push(e1);
    if (R() < DBG.dual_chance[g]) els.push(pick(R, EL_IDS.filter(e => e !== e1)));
  }
  // affixes: count by grade; 傳奇 group only 地品+; no two of a group on the same first mod
  let af = [];
  if (o.af) af = o.af.filter(i => AFFIXES[i]);
  else {
    const [mn, mx, pm] = DBG.affix_count[g], n = mn + (mx > mn && R() < pm ? mx - mn : 0);
    const ok = AFFIXES.map((a, i) => i).filter(i => AFFIXES[i][1] !== 'leg' || g >= 3);
    const key = i => AFFIXES[i][1] + ':' + Object.keys(AFFIXES[i][2])[0];
    for (let k = 0; k < n; k++) { const free = ok.filter(i => !af.includes(i) && !af.some(j => key(j) === key(i))); if (!free.length) break; af.push(pick(R, free)); }
  }
  return { cat, b: b.i, g, q, els, af, seed, up: 0, src };
}
function fmt(n) { return Math.abs(n) >= 10 ? Math.round(n) : Math.round(n * 10) / 10; }
// ---- make: derive the ITEMS entry for a spec (pure) -------------------------------------------------------------
function make(spec) {
  const C = CATS[spec.cat], B = BASE_TAB[spec.cat] && BASE_TAB[spec.cat][spec.b]; if (!C || !B) return null;
  const G = GRADES[spec.g] || GRADES[0], Q = QUALS[spec.q] || QUALS[1], els = (spec.els || []).filter(e => ELS[e]);
  const k = G.mult * Q.mult * (1 + .08 * (spec.up | 0));
  const it = { kind: 'gear', slot: C.slot, gen: true, cat: spec.cat, grade: spec.g, qual: spec.q, els: els.slice(), heir: !!B.heir, fam: B.fam, base: B.n, short: B.n, af: (spec.af || []).slice() };
  for (const s in C.base) {
    const pct = s === 'move' || s === 'dodge' || s === 'crit' || s === 'cdr' || s === 'critDmg';
    const v = C.base[s] * (pct ? 1 + (k - 1) * .35 : k);
    it[s] = pct ? fmt(v) : Math.round(v);
  }
  it.element = els[0] || 'physical';
  const mods = {}, add = (m, v) => { mods[m] = fmt((mods[m] || 0) + v); };
  const pk = els.length === 2 ? pairKind(els[0], els[1]) : '';
  for (const e of els) { const [m, v] = ELS[e].mod; add(m, v * (1 + G.w * .5) * (pk === 'sheng' ? 1.1 : 1)); }
  for (const i of it.af) { const a = AFFIXES[i]; if (!a) continue; for (const m in a[2]) add(m, a[2][m] * (1 + G.w * .15) * (Q.w > 0 ? 1 + Q.w * .2 : 1)); }
  // [equip v4] 開光：器靈 — a named spirit whose passive grows with its level (spec.sp = { n, k, lv, xp })
  if (spec.sp && SPIRITS[spec.sp.k]) { const S = SPIRITS[spec.sp.k], lv = Math.max(1, Math.min(SPIRIT_MAX, spec.sp.lv | 0)); add(S[1], S[2] * lv); it.spirit = { n: spec.sp.n, label: S[0], lv, mod: S[1], val: fmt(S[2] * lv) }; }
  it.mods = mods;
  const elTag = els.length ? '［' + els.map(e => ELS[e].n).join('') + '］' : '';
  const prefix = B.heir ? '' : (it.af.length ? AFFIXES[it.af[0]][0] : '');
  const qw = B.heir ? '' : Q.word;
  it.name = '［' + G.n + '］' + elTag + prefix + qw + B.n + ((spec.up | 0) > 0 ? ' +' + spec.up : '');
  it.plain = prefix + qw + B.n;
  const pn = els.length === 2 ? pairName(els[0], els[1]) : '';
  const affTx = it.af.map(i => AFFIXES[i] && AFFIXES[i][0].replace(/的$/, '')).filter(Boolean).join('・');
  const srcN = spec.src && SOURCES[spec.src] ? SOURCES[spec.src].name : '';
  it.desc = (it.spirit ? '器靈「' + it.spirit.n + '」' + it.spirit.label + ' Lv' + it.spirit.lv + '・' : '') + G.n + Q.n + C.n + (B.heir ? '・傳世器' : '') + (els.length ? '・[' + els.map(e => ELS[e].n).join('/') + ']' + pn + (pk === 'sheng' ? '（相生）' : pk === 'ke' ? '（相剋）' : '') : '') + (affTx ? '・詞綴：' + affTx : '') + (srcN ? '・得自' + srcN : '');
  it.sell = Math.round((12 + spec.g * spec.g * 40) * Q.mult);
  it.vfx = vfxTier(spec);
  it.color = els.length ? ELS[els[0]].col : '';
  it.color2 = els.length === 2 ? ELS[els[1]].col : '';
  return it;
}
// [equip v7] UI categories (行囊・武防 and 煉器 filters), in display order: [cat, label]
const UI_CATS = [['head', '頭'], ['body', '上物'], ['legs', '下身'], ['feet', '鞋'], ['artifact', '法器'], ['jewel', '介子'],
  ['sword', '劍'], ['sabre', '刀'], ['fist', '拳套'], ['pole', '棍'], ['exotic', '奇門'], ['mount', '騎'], ['token', '令']];
const SLOT_CAT = { robe: 'body', offhand: 'artifact', head: 'head', legs: 'legs', feet: 'feet', jewel: 'jewel', mount: 'mount', token: 'token' };
// the UI category of any gear item: generated gear carries its own; fixed gear goes by slot, weapons by name
function catOf(it) {
  if (!it) return null;
  if (it.gen && it.cat) return it.cat;
  const slot = it.kind === 'robe' ? 'robe' : it.kind === 'gear' ? (it.slot || 'blade') : it.kind === 'blade' ? 'blade' : null;
  if (!slot) return null;
  if (SLOT_CAT[slot]) return SLOT_CAT[slot];
  const n = it.name || '';
  return /刀/.test(n) ? 'sabre' : /拳|掌|爪|指虎|手套/.test(n) ? 'fist' : /棍|槍|杖|戟|鏜|棒/.test(n) ? 'pole' : /筆|扇|鞭|琴|簫|傘/.test(n) ? 'exotic' : 'sword';
}
// 器靈：[被動名, mod, 每級數值]；名字池
const SPIRITS = [['劍魄', 'dmg', 1.2], ['護主', 'dr', .8], ['疾影', 'atkSpd', 1.2], ['吞靈', 'lifesteal', .5], ['破軍', 'pen', 1.2], ['凝神', 'cdr', .8], ['天眼', 'crit', .6], ['斷嶽', 'critDmg', 2.5], ['御風', 'move', 1], ['不壞', 'def', 1.5]];
const SPIRIT_NAMES = ['青冥', '赤霄', '玄霜', '紫電', '白虹', '流光', '照影', '鎮岳', '驚鴻', '含章', '承影', '滄浪', '孤鴻', '龍淵', '太阿', '霜華', '星垂', '燭龍', '雲中君', '小白'];
const SPIRIT_MAX = 10;
// VFX 強度分數 I ＝ 品階權重 ＋ 品質權重 ＋ 強化 × 0.15 → L0–L5
function vfxScore(spec) { return (GRADES[spec.g] || GRADES[0]).w + (QUALS[spec.q] || QUALS[1]).w + (spec.up | 0) * .15; }
function vfxTier(spec) { const I = vfxScore(spec); return I >= 4.5 ? 5 : I >= 3.5 ? 4 : I >= 2.5 ? 3 : I >= 1.5 ? 2 : I >= .5 ? 1 : 0; }
// roll-and-drop decision for a source: returns null when the source's drop chance fails
function dropFor(source, opts) {
  const S = SOURCES[source]; if (!S) return null;
  if (!(opts && opts.force) && Math.random() >= (S.drop == null ? 1 : S.drop)) return null;
  return roll(Object.assign({ source }, opts || {}));
}

const API = function gearGen(seed, opts) { return roll(Object.assign({}, opts || {}, { seed })); };
Object.assign(API, {
  roll, make, dropFor, capsFor, zoneCap, realmCap, UI_CATS, catOf, vfxScore, vfxTier, pairKind, pairName, gradeCapFor, rng,
  GRADES, QUALS, ELS, EL_IDS, AFFIXES, CATS, BASES: BASE_TAB, SOURCES,
  SPIRITS, SPIRIT_NAMES, SPIRIT_MAX,
  counts: () => { const o = {}; for (const c in BASE_TAB) o[c] = BASE_TAB[c].length; return o; }
});
XX.gearGen = API;
