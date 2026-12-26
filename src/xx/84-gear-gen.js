// 84-gear-gen.js — 裝備實例生成器 XX.gearGen（docs/EQUIP_EXPANSION.md 第一、二期）
// Tables live in data/json/gear_bases.json → tools/gen-data.mjs → src/xx/21-gear-data.js (XX.DB.gear).
// A gear instance is a small spec { cat, b, g, q, els, af, seed, up, src, ar?, fz? } — everything else (name, stats, mods) is derived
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
/** 六種品質各自的機會（和 roll 同一套權重），給煉器的試算用 */
function qualOdds(g, qb) { const w = QUALS.map(x => x.weight * (x.id >= 4 ? 1 + g * .5 : 1) * (x.id >= 2 ? 1 + qb : 1) * (x.id === 0 ? 1 / (1 + qb) : 1)), s = w.reduce((a, b) => a + b, 0); return w.map(v => v / s); }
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

// ---- [equip v6] 套裝：same 品階 + same first element (or none) ------------------------------------------------------
// lines active for n pieces: 2 → 1, 3 → 2, 4 → 5, then +1 per piece (SET_LINES); values × SET_K[grade]
const SET_LINES = n => n < 2 ? 0 : n === 2 ? 1 : n === 3 ? 2 : n + 1;
const SET_K = [1, 1.6, 2.5, 3.6, 5];
const SET_NAME = { metal: '庚金', wood: '青木', water: '玄水', fire: '離火', earth: '厚土', ice: '寒冰', lightning: '紫雷', wind: '御風', poison_yin: '幽冥', holy_zen: '梵聖', none: '無相' };
const SET_THEME = {
  metal: [['crit', 3], ['critDmg', 15], ['pen', 8]], wood: [['hpRegen', 10], ['heal', 6], ['hp', 6]], water: [['mpRegen', 12], ['mp', 8], ['cdr', 3]],
  fire: [['atk', 4], ['dmgDot', 10], ['dmg', 4]], earth: [['def', 6], ['shield', 6], ['dr', 2]], ice: [['statusChance', 4], ['statusMul', 8], ['dr', 2]],
  lightning: [['atkSpd', 4], ['dmgSpell', 6], ['move', 3]], wind: [['move', 4], ['dodge', 3], ['atkSpd', 3]], poison_yin: [['lifesteal', 1.5], ['dmgDot', 10], ['statusChance', 3]],
  holy_zen: [['heal', 6], ['statusRes', 10], ['hpRegen', 8]], none: [['allStat', 2], ['dmg', 3], ['def', 4]]
};
const SET_GEN = [['hp', 6], ['dmg', 4], ['def', 5], ['crit', 2], ['exp', 4], ['cdr', 3], ['allStat', 2], ['critDmg', 10], ['lifesteal', 1], ['dr', 2], ['mp', 6]];
function setPool(el) { const t = SET_THEME[el] || SET_THEME.none, has = new Set(t.map(x => x[0])), g = SET_GEN.filter(x => !has.has(x[0])); return [t[0], g[0], t[1], g[1], t[2]].concat(g.slice(2)); }
// sets(items) → [{ key, name, g, el, n, lines: [{ m, v, on, need }] }] (all lines up to the next threshold; on = active)
function sets(items) {
  const G = {};
  for (const it of items || []) { if (!it || !it.gen) continue; const el = (it.els && it.els[0]) || 'none', k = it.grade + ':' + el; (G[k] = G[k] || { key: k, g: it.grade, el, n: 0 }).n++; }
  const out = [];
  for (const k in G) {
    const s = G[k]; if (s.n < 2) continue;
    const pool = setPool(s.el), act = SET_LINES(s.n), nxt = SET_LINES(s.n + 1), kk = SET_K[s.g] || 1;
    s.name = SET_NAME[s.el] + '・' + GRADES[s.g].n; s.col = GRADES[s.g].col;
    s.lines = pool.slice(0, Math.min(pool.length, Math.max(act, nxt))).map((x, i) => ({ m: x[0], v: fmt(x[1] * kk), on: i < act, need: needFor(i + 1) }));
    out.push(s);
  }
  return out.sort((a, b) => b.n - a.n || b.g - a.g);
}
function needFor(lines) { for (let n = 2; n < 40; n++) if (SET_LINES(n) >= lines) return n; return 99; }
function setMods(items) { const m = {}; for (const s of sets(items)) for (const l of s.lines) if (l.on) m[l.m] = fmt((m[l.m] || 0) + l.v); return m; }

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
// [equip v6] the affix count is fixed by grade (凡 0 · 黃 1 · 玄 2 · 地 3 · 天 4): older instances are trimmed / topped up
// deterministically from their seed, so a refined-up grade gains its new lines too
function fitAf(spec) {
  const g = Math.max(0, Math.min(NG - 1, spec.g | 0)), want = DBG.affix_count[g][0];
  const af = (spec.af || []).filter(i => AFFIXES[i]).slice(0, want); if (af.length >= want || spec.raw) return af;      // raw：合煉挑到一半的預覽，不替玩家補滿（不會存進存檔）
  const R = rng(((spec.seed >>> 0) ^ 0xAF1A5EED) >>> 0), key = i => AFFIXES[i][1] + ':' + Object.keys(AFFIXES[i][2])[0];
  const ok = AFFIXES.map((a, i) => i).filter(i => AFFIXES[i][1] !== 'leg' || g >= 3);
  while (af.length < want) { const free = ok.filter(i => !af.includes(i) && !af.some(j => key(j) === key(i))); if (!free.length) break; af.push(free[Math.floor(R() * free.length) % free.length]); }
  return af;
}
// per-affix roll fraction 0…1 from the item seed (stable: old saves keep their rolls)
function socketsOf(spec) {
  if (spec.so != null) return Math.max(0, Math.min(3, spec.so | 0));
  const R = rng(((spec.seed >>> 0) ^ 0x50C4E7) >>> 0), g = spec.g | 0;
  if (R() >= .06 + .02 * g) return 0;
  return R() < .3 ? (R() < .25 ? 3 : 2) : 1;
}
function rollF(seed, i, m) { let h = ((seed >>> 0) ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0; for (let k = 0; k < m.length; k++) h = Math.imul(h ^ m.charCodeAt(k), 0x01000193) >>> 0; return rng(h)(); }
// [三合] 合煉所成的裝備把每條詞綴擲出的數值自己帶著：spec.ar = { 詞綴編號: [各效果的 0…1000000] }（93-d-gear-fuse.js）。
// 沒有這一格的照 seed 推算，所以舊裝備一個數字都不變；重鑄換掉的詞綴也自然回到照 seed 推算。
const AR_K = 1e6;
function rollOf(spec, i, m, k) { const r = spec.ar && spec.ar[i], v = Array.isArray(r) ? r[k] : null; return typeof v === 'number' && v >= 0 && v <= AR_K ? v / AR_K : rollF(spec.seed, i, m); }
/** 一條詞綴擲出的數值，存成整數：[效果一, 效果二…] */
const rollsOf = (spec, i) => Object.keys(AFFIXES[i][2]).map((m, k) => Math.round(rollOf(spec, i, m, k) * AR_K));
const affKey = i => AFFIXES[i][1] + ':' + Object.keys(AFFIXES[i][2])[0];
const LINE_K = .05;
function fmt(n) { return Math.abs(n) >= 10 ? Math.round(n) : Math.round(n * 10) / 10; }
// ---- make: derive the ITEMS entry for a spec (pure) -------------------------------------------------------------
function make(spec) {
  const C = CATS[spec.cat], B = BASE_TAB[spec.cat] && BASE_TAB[spec.cat][spec.b]; if (!C || !B) return null;
  const G = GRADES[spec.g] || GRADES[0], Q = QUALS[spec.q] || QUALS[1], els = (spec.els || []).filter(e => ELS[e]);
  const ln = Math.max(0, Math.min(3, spec.ln | 0)), lk = 1 + LINE_K * ln;          // [煉器] 器紋 0–3：每道基礎數值與詞綴 +5 %
  const k = G.mult * Q.mult * (1 + .08 * (spec.up | 0)) * lk;
  const it = { kind: 'gear', slot: C.slot, gen: true, cat: spec.cat, grade: spec.g, qual: spec.q, els: els.slice(), heir: !!B.heir, fam: B.fam, base: B.n, short: B.n, af: fitAf(spec) };
  if (spec.f) { it.forged = true; it.ln = ln; it.perfect = spec.px != null && !!AFFIXES[spec.px]; }
  for (const s in C.base) {
    const pct = s === 'move' || s === 'dodge' || s === 'crit' || s === 'cdr' || s === 'critDmg';
    const v = C.base[s] * (pct ? 1 + (k - 1) * .3 : k);
    it[s] = pct ? fmt(v) : Math.round(v);
  }
  it.element = els[0] || 'physical';
  const mods = {}, add = (m, v) => { mods[m] = fmt((mods[m] || 0) + v); };
  const pk = els.length === 2 ? pairKind(els[0], els[1]) : '';
  for (const e of els) { const [m, v] = ELS[e].mod; add(m, v * (1 + G.w) * (pk === 'sheng' ? 1.1 : 1)); }
  // [equip v6] Diablo-style rolls: every affix rolls its own value in 60–140 % of its grade / quality base (deterministic per seed)
  it.lines = [];
  for (let j = 0; j < it.af.length; j++) {
    const i = it.af[j], a = AFFIXES[i]; if (!a) continue;
    let mk = 0;
    for (const m in a[2]) {
      const base = a[2][m] * (1 + G.w * .5) * (Q.w > 0 ? 1 + Q.w * .2 : 1) * lk, f = rollOf(spec, i, m, mk++), v = fmt(base * (.6 + .8 * f));
      add(m, v); it.lines.push({ n: a[0].replace(/的$/, ''), m, v, lo: fmt(base * .6), hi: fmt(base * 1.4), f, leg: a[1] === 'leg' });
    }
  }
  // [煉器] 完美：器紋三道之外，多一條不佔詞綴格的能力（重鑄動不到它）
  if (it.perfect) { const a = AFFIXES[spec.px]; for (const m in a[2]) { const v = fmt(a[2][m] * (1 + G.w * .5) * lk); add(m, v); it.lines.push({ n: '完美・' + a[0].replace(/的$/, ''), m, v, lo: v, hi: v, f: 1, leg: a[1] === 'leg', px: true }); } }
  // [妖核] sockets: 1–3 at a small chance (6 % 凡 … 14 % 天), fixed by the seed (old gear gets its holes too); spec.cores = [core | null]
  it.sockets = socketsOf(spec); it.cores = [];
  for (let j = 0; j < it.sockets; j++) {
    const c = spec.cores && spec.cores[j]; it.cores.push(c || null); if (!c || !c.lines) continue;
    for (const l of c.lines) { add(l.m, l.v); it.lines.push({ n: '妖核・' + c.name, m: l.m, v: l.v, lo: l.v, hi: l.v, f: 0, core: true, tier: c.tier | 0 }); }
  }
  // [equip v4] 開光：器靈 — a named spirit whose passive grows with its level (spec.sp = { n, k, lv, xp })
  if (spec.sp && SPIRITS[spec.sp.k]) { const S = SPIRITS[spec.sp.k], lv = Math.max(1, Math.min(SPIRIT_MAX, spec.sp.lv | 0)); add(S[1], S[2] * lv); it.spirit = { n: spec.sp.n, label: S[0], lv, mod: S[1], val: fmt(S[2] * lv) }; }
  it.mods = mods;
  const elTag = els.length ? '［' + els.map(e => ELS[e].n).join('') + '］' : '';
  const prefix = B.heir ? '' : (it.af.length ? AFFIXES[it.af[0]][0] : '');
  const qw = B.heir ? '' : Q.word;
  it.name = '［' + G.n + '］' + elTag + prefix + qw + B.n + ((spec.up | 0) > 0 ? ' +' + spec.up : '');
  it.plain = prefix + qw + B.n;
  if (spec.f && XX.gearName) {      // 煉器成品自有其名，不露基底（鍛成時存在 spec.nm；認不得就照 spec 重取，結果不變）
    const GN = XX.gearName; it.plain = it.short = GN.ok(spec.nm) ? spec.nm : GN.make(spec, 0); it.name = '［' + G.n + '］' + elTag + it.plain + ((spec.up | 0) > 0 ? ' +' + spec.up : '');
  }
  const pn = els.length === 2 ? pairName(els[0], els[1]) : '';
  const affTx = it.af.map(i => AFFIXES[i] && AFFIXES[i][0].replace(/的$/, '')).filter(Boolean).join('・');
  const srcN = spec.src && SOURCES[spec.src] ? SOURCES[spec.src].name : '';
  it.desc = (it.spirit ? '器靈「' + it.spirit.n + '」' + it.spirit.label + ' Lv' + it.spirit.lv + '・' : '') + G.n + Q.n + C.n + (B.heir ? '・傳世器' : '') + (els.length ? '・[' + els.map(e => ELS[e].n).join('/') + ']' + pn + (pk === 'sheng' ? '（相生）' : pk === 'ke' ? '（相剋）' : '') : '') + (affTx ? '・詞綴：' + affTx : '') + (it.forged ? (it.perfect ? '・完美' : it.ln ? '・器紋' + '零一二三'[it.ln] + '道' : '') : '') + (srcN ? '・得自' + srcN : '') + ((spec.fz | 0) > 0 ? '・合煉 ' + (spec.fz | 0) + ' 次' : '');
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
function vfxScore(spec) { return (GRADES[spec.g] || GRADES[0]).w + (QUALS[spec.q] || QUALS[1]).w + (spec.up | 0) * .15 + (spec.ln | 0) * .12; }
function vfxTier(spec) { const I = vfxScore(spec); return I >= 4.5 ? 5 : I >= 3.5 ? 4 : I >= 2.5 ? 3 : I >= 1.5 ? 2 : I >= .5 ? 1 : 0; }
// roll-and-drop decision for a source: returns null when the source's drop chance fails
function dropFor(source, opts) {
  const S = SOURCES[source]; if (!S) return null;
  if (!(opts && opts.force) && Math.random() >= (S.drop == null ? 1 : S.drop)) return null;
  return roll(Object.assign({ source }, opts || {}));
}

const API = function gearGen(seed, opts) { return roll(Object.assign({}, opts || {}, { seed })); };
Object.assign(API, {
  roll, make, dropFor, socketsOf, sets, setMods, SET_LINES, SET_NAME, capsFor, zoneCap, realmCap, UI_CATS, catOf, vfxScore, vfxTier, pairKind, pairName, gradeCapFor, rng,
  GRADES, QUALS, ELS, EL_IDS, AFFIXES, CATS, BASES: BASE_TAB, SOURCES,
  SPIRITS, SPIRIT_NAMES, SPIRIT_MAX, LINE_K, fitAf, rollF, rollOf, rollsOf, affKey, AR_K, qualOdds, NONE_EL: DBG.no_element_chance, DUAL: DBG.dual_chance, AFFIX_N: DBG.affix_count.map(a => a[0]),
  counts: () => { const o = {}; for (const c in BASE_TAB) o[c] = BASE_TAB[c].length; return o; }
});
XX.gearGen = API;
