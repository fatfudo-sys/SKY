// 64-skill-prof.js — 技能熟練度（無上限）
//   技能熟練：each skill levels on its own by casting and landing hits → 倍率 / 冷卻 / 消耗 / 異狀機率 / 增益時長 / 距離
//   體系熟練：every gain also feeds the skill's school (faction) pool, shared by all of that school's skills
//   總熟練：  sum of every gain → global 雙攻 % (mod 'atk')
//   兵器熟練：62-realm's 劍/刀/拳/槍 meters (now unlimited) → 普攻與兵器百解倍率
// Save key 'skprof' { s: { id: [L, x] }, b: { faction: [L, x] }, t: [L, x] }; levels never cap.
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const DB = XX.DB, C = XX.combat;
  if (!DB || !C) return;

  // ---- curves: xp needed for L → L+1 ----
  const NEED = { s: L => 8 + 6 * Math.pow(L, 1.25), b: L => 25 + 15 * Math.pow(L, 1.3), t: L => 60 + 30 * Math.pow(L, 1.3) };
  const asym = (L, k) => 1 - Math.exp(-L / k);
  const pw = L => L > 0 ? Math.pow(L, .8) : 0;

  // [chain] a skill and its 上位／下位 (prereqs in the same slot & school) share ONE 熟練度, stored under the chain's root
  const ROOT = new Map();
  function key(id) {
    if (ROOT.has(id)) return ROOT.get(id);
    let cur = id, seen = 0;
    for (;;) {
      const sk = DB.skill(cur); if (!sk || ++seen > 30) break;
      const pr = (sk.prereq || []).map(x => DB.skill(x)).find(p => p && p.slot === sk.slot && p.faction === sk.faction);
      if (!pr) break; cur = pr.id;
    }
    ROOT.set(id, cur); return cur;
  }
  const blank = () => ({ s: {}, b: {}, t: [0, 0], v: 2 });
  let SP = blank();
  function load() {
    const o = XX.save.get('skprof', null); SP = blank();
    if (!o || typeof o !== 'object') return;
    const cp = v => Array.isArray(v) ? [Math.max(0, v[0] | 0), Math.max(0, +v[1] || 0)] : [0, 0];
    if ((o.v | 0) >= 2) { for (const k in (o.s || {})) if (DB.skill(k)) SP.s[k] = cp(o.s[k]); }
    else {   // v1 saves: per-skill cells → one cell per chain, total practice summed
      const tot = {};
      for (const k in (o.s || {})) { if (!DB.skill(k)) continue; const c = cp(o.s[k]); let x = c[1]; for (let L = 0; L < c[0]; L++) x += NEED.s(L); const r = key(k); tot[r] = (tot[r] || 0) + x; }
      for (const r in tot) { const c = [0, 0]; addTo(c, tot[r], NEED.s); SP.s[r] = c; }
      try { XX.save.set('skprof', SP); } catch (e) { /* storage */ }
    }
    for (const k in (o.b || {})) SP.b[k] = cp(o.b[k]);
    SP.t = cp(o.t);
  }
  const save = () => { try { XX.save.set('skprof', SP); } catch (e) { /* storage */ } };

  // add xp to a [L, x] cell; returns levels gained
  function addTo(cell, n, need) {
    cell[1] += n; let up = 0;
    while (cell[1] >= need(cell[0])) { cell[1] -= need(cell[0]); cell[0]++; up++; if (up > 500) break; }
    return up;
  }
  const lv = c => c ? c[0] : 0;
  load();
  const prog = (c, need) => c ? { lv: c[0], x: c[1], need: need(c[0]), k: c[1] / need(c[0]) } : { lv: 0, x: 0, need: need(0), k: 0 };

  // ---- bonuses ----
  function skillBonus(L) {
    return { mult: .01 * pw(L), cd: .20 * asym(L, 30), cost: .25 * asym(L, 30), chance: .10 * asym(L, 40), dur: .25 * asym(L, 40), range: .15 * asym(L, 40) };
  }
  function branchBonus(L) {
    return { mult: .006 * pw(L), cd: .08 * asym(L, 40), cost: .08 * asym(L, 40), chance: .04 * asym(L, 50), dur: .10 * asym(L, 50), range: .05 * asym(L, 50) };
  }
  const totalAtk = L => .3 * pw(L);                  // 雙攻 %
  const RL = () => XX.realm && XX.realm.ready ? XX.realm : null;
  const wLv = v => Math.floor((v || 0) / 50);           // 兵器熟練等級：每 50 點一級，無上限
  const weaponBonus = L => .006 * pw(L);                 // 普攻 / 兵器百解 倍率
  const isWeaponArt = sk => !!sk && (sk.id === 'basic' || /^jw/.test(sk.id) || (sk.slot === 'melee' && sk.tags && (sk.tags.indexOf('weapon') >= 0 || sk.tags.indexOf('sword_intent') >= 0)));

  // ---- combat hook (called in skillCd / skillCost / skillRange / buffDur / computeHit / status chance) ----
  const OUT = { mult: 0, cd: 0, cost: 0, range: 0, chance: 0, dur: 0 };
  const CACHE = new Map(); let cacheV = 0, ver = 1;
  C.profHook = sk => {
    if (cacheV !== ver) { CACHE.clear(); cacheV = ver; }
    let o = CACHE.get(sk.id); if (o) return o;
    o = Object.assign({}, OUT);
    const s = skillBonus(lv(SP.s[key(sk.id)])), b = sk.faction ? branchBonus(lv(SP.b[sk.faction])) : null;
    for (const k in o) o[k] = s[k] + (b ? b[k] : 0);
    if (isWeaponArt(sk)) { const r = RL(); if (r) o.mult += weaponBonus(wLv(r.prof())); }
    o.cd = Math.min(.5, o.cd); o.cost = Math.min(.6, o.cost);
    CACHE.set(sk.id, o); return o;
  };
  // weapon type changes (gear) → bonuses change
  XX.on('equipChanged', () => { ver++; });

  // total → 雙攻 % through recalc
  const MODS = {};
  function profMods() { for (const k in MODS) delete MODS[k]; const a = totalAtk(lv(SP.t)); if (a > 0) MODS.atk = Math.round(a * 10) / 10; return MODS; }
  if (Array.isArray(C.modSources)) C.modSources.push(profMods);

  // ---- gains ----
  const toast = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } };
  const facName = id => { const f = (DB.factions || []).find(x => x.id === id); return f ? f.name.split('・')[0] : '體系'; };
  function gain(id, n) {
    const sk = DB.skill(id); if (!sk || !(n > 0)) return;
    const kid = key(id), s = SP.s[kid] || (SP.s[kid] = [0, 0]);
    const us = addTo(s, n, NEED.s);
    let ub = 0; if (sk.faction) { const b = SP.b[sk.faction] || (SP.b[sk.faction] = [0, 0]); ub = addTo(b, n, NEED.b); }
    const ut = addTo(SP.t, n, NEED.t);
    if (us || ub) ver++;   // CACHE is per skill id: every skill of the chain re-reads the shared cell
    if (us) toast('「' + sk.name + '」熟練 Lv.' + s[0]);
    if (ub) toast(facName(sk.faction) + '・體系熟練 Lv.' + SP.b[sk.faction][0]);
    if (ut) { toast('總熟練 Lv.' + SP.t[0] + '・雙攻 +' + totalAtk(SP.t[0]).toFixed(1) + '%'); try { C.recalc(); } catch (e) { XX.logErr('skprof.recalc', e); } }
    save();
    if (us || ub || ut) XX.emit('skillProf', id);
  }
  XX.on('skillCast', sk => { if (sk && sk.id && sk.slot !== 'passive') gain(sk.id, 2); });
  const lastHit = {};
  XX.on('enemyHit', (e, dealt) => {
    if (!e || !(dealt > 0)) return;
    const id = e.hitSk; if (!id || id === 'basic') return;
    const t = XX.time || 0; if (t - (lastHit[id] || -9) < .25) return; lastHit[id] = t;
    gain(id, (e.dummy || e.mundane) ? .25 : 1);
  });

  // new game: wipe
  const nc = XX.debug && XX.debug.newChar;
  if (typeof nc === 'function') XX.debug.newChar = function () { SP = blank(); ver++; save(); return nc.apply(this, arguments); };

  // ---- public ----
  const pct = v => (Math.round(v * 1000) / 10) + '%';
  XX.skillProf = {
    get state() { return SP; },
    load() { load(); ver++; },
    gain,
    skill: id => prog(SP.s[key(id)], NEED.s), chainKey: key,
    branch: fac => prog(SP.b[fac], NEED.b),
    total: () => prog(SP.t, NEED.t),
    skillBonus, branchBonus, totalAtk, weaponLv: wLv, weaponBonus, isWeaponArt,
    // detail lines for the skill book
    lines(id) {
      const sk = DB.skill(id); if (!sk) return [];
      const s = skillBonus(lv(SP.s[key(id)])), atk = sk.slot === 'melee' || sk.slot === 'ranged', L = [];
      L.push(['倍率', '+' + pct(s.mult)]);
      if (sk.slot !== 'passive') { L.push(['冷卻', '−' + pct(s.cd)]); if (sk.resType !== 'none') L.push(['消耗', '−' + pct(s.cost)]); }
      if (atk && sk.status) L.push(['異狀機率', '+' + pct(s.chance)]);
      if (sk.slot === 'buff') L.push(['增益時長', '+' + pct(s.dur)]);
      if (atk) L.push(['距離', '+' + pct(s.range)]);
      return L;
    },
    fmt: pct
  };
})();
