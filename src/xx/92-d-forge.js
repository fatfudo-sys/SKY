// 92-d-forge.js — 煉器：只選類別與品階，出爐才知道是哪一種造型、什麼五行、什麼能力，名字也由它自己長出來（docs/modules/craft.md §5–6）
//   XX.craft.gear { cats, grades, rec(cat, g), elMats(), elInfo(id), here() }；開爐同樣走 XX.craft.preview / make，配方 id 是 'frg_g_類別_品'，choice.els＝至多三份五行材料。
const XX = window.XX, CR = XX && XX.craft, GG = XX && XX.gearGen, TL = XX && XX.townLife, D = XX && XX.craftData; if (!CR || !GG || !TL || !D) return;
const { GEAR_GRADE, GEAR_MATS, CAT_CLASS, EL_MAT } = D, VR = XX.vr, SR = XX.stars, PL = XX.player, P = S.player, EL = GG.EL_IDS, NONE = GG.NONE_EL, DUAL = GG.DUAL;
const GL = ['無器紋', '器紋一道', '器紋二道', '器紋三道', '完美'], EL_MAX = 3, CAP = .9, RE = /^frg_g_([a-z]+)_([0-4])$/, cache = {};
const catName = c => (GG.UI_CATS.find(x => x[0] === c) || [c, (GG.CATS[c] || {}).n || c])[1];
function rec(id) {
  if (cache[id]) return cache[id]; const m = RE.exec(id); if (!m || !GG.CATS[m[1]] || !CAT_CLASS[m[1]]) return null; const cat = m[1], g = +m[2], q = GEAR_GRADE[g];
  return (cache[id] = { id, type: 'forging', gear: true, cat, g, tier: g + 1, reqLv: q.lv, name: GG.GRADES[g].n + '・' + catName(cat), out: null, qty: 1, base: q.base, stones: q.stones, time: q.time, xp: q.xp, mats: GEAR_MATS[CAT_CLASS[cat]][g], desc: '造型、五行、能力與名字，出爐才知道。' });
}
const realmHi = () => GG.capsFor('forge', { realm: PL.tier | 0 })[1];
function blocked(r) { const lv = CR.stats('forging').lv; if (lv < r.reqLv) return '須煉器師 ' + r.reqLv + ' 級（現為 ' + lv + ' 級）'; const h = realmHi(); if (r.g <= h) return ''; let nm = ''; for (let t = 1; t < 12; t++) if (GG.realmCap(t) >= r.g) { const R = XX.realm && XX.realm.realms && XX.realm.realms[t - 1]; nm = R ? R.name : ''; break; } return '境界未至：' + (nm ? '到' + nm + '才鍛得成' : '目前最高只能鍛造') + GG.GRADES[nm ? r.g : h].n; }

// ---- 五行：每份材料按種類與星等加幾個百分點，合計至多九成；剩下的照天然的機會 ----
const elMats = (r, ch) => (Array.isArray(ch && ch.els) ? ch.els.filter(id => EL_MAT[id] && TL.items[id]).slice(0, EL_MAX) : []);
const power = (id, star) => EL_MAT[id][1] * (1 + .25 * star) / 100;
function shares(pv) { const o = {}; let s = 0; for (const m of pv.mats) if (m.el) { const v = power(m.id, SR.avg([[m.id, m.mix || {}]])) * m.el, e = EL_MAT[m.id][0]; o[e] = (o[e] || 0) + v; s += v; } if (s > CAP) for (const e in o) o[e] *= CAP / s; return o; }
/** add＝材料給的份量 → { first:{el:p}, none, dual, has:{el:p} }：第一屬性的機會、無屬性、雙屬性、「帶有這個屬性」的機會 */
function elOdds(g, add) {
  let A = 0; for (const e in add) A += add[e]; const ne = (1 - A) * NONE[g], dual = Math.min(1, DUAL[g] + (Object.keys(add).length > 1 ? Math.min(.4, A * .5) : 0)), first = {}, w = {}, hasP = {}; let W = 0;
  for (const e of EL) { first[e] = (add[e] || 0) + (1 - A) * (1 - NONE[g]) / EL.length; w[e] = (add[e] || 0) + (1 - A) / EL.length; W += w[e]; }
  for (const e of EL) { hasP[e] = first[e]; for (const f of EL) if (f !== e) hasP[e] += first[f] * dual * w[e] / (W - w[f]); } return { first, w, none: ne, dual: dual * (1 - ne), dualK: dual, has: hasP };
}
const pickP = (o, sum) => { let x = Math.random() * sum, last = null; for (const k in o) { if (o[k] <= 0) continue; last = k; if ((x -= o[k]) < 0) return k; } return last; };
function rollEls(g, add) { const O = elOdds(g, add); if (Math.random() < O.none) return []; const a = pickP(O.first, 1 - O.none), o = [a]; if (Math.random() < O.dualK) { const w = Object.assign({}, O.w); delete w[a]; o.push(pickP(w, Object.values(w).reduce((s, v) => s + v, 0))); } return o; }
const FQB = (GG.SOURCES.forge || {}).quality_boost || 0, qboost = T => .3 + CR.stats('forging').lv * .06 + T * .02;
/** 造型：同類別、這個品階做得出來的都有機會；和五行相合的多三倍，不合的只剩四分之一 */
function rollBase(cat, g, els) { const L = GG.BASES[cat].filter(b => !b.heir && g >= b.g0 && g <= b.g1), w = {}; let s = 0; for (const b of L) s += (w[b.i] = !b.el ? 1 : els.includes(b.el) ? 3 : els.length ? .25 : 1); return +pickP(w, s); }
const keyA = i => GG.AFFIXES[i][1] + ':' + Object.keys(GG.AFFIXES[i][2])[0];
const nameUsed = nm => { const X = TL.state.gx || {}; for (const k in X) if (X[k] && X[k].nm === nm && TL.has(k)) return true; return false; };
/** 給一件裝備取名並記在 spec.nm；避開行囊裡已有的名字 */
function sign(sp) { sp.f = 1; sp.ln = sp.ln | 0; for (let s = 0; s < 40; s++) { sp.nm = XX.gearName.make(sp, s); if (XX.gearName.ok(sp.nm) && sp.nm.length <= 11 && !nameUsed(sp.nm)) break; } return sp; }
function roll(r, pv, lines, perfect, el) {
  const add = el || (pv && pv.gear ? pv.gear.add : {}), els = rollEls(r.g, add), T = pv ? pv.quality.score : 0, sp = GG.roll({ source: 'forge', cat: r.cat, base: rollBase(r.cat, r.g, els), grade: r.g, els, qboost: pv ? qboost(T) : 0 });
  if (!pv) sp.q = Math.min(2, sp.q); sp.ln = lines;
  if (perfect) { const have = sp.af.map(keyA), L = GG.AFFIXES.map((a, i) => i).filter(i => (GG.AFFIXES[i][1] !== 'leg' || r.g >= 3) && !have.includes(keyA(i))); sp.px = L[Math.floor(Math.random() * L.length)]; }
  const uid = TL.giveGear(sign(sp)), it = TL.items[uid]; return { gear: true, qualLabel: GL[perfect ? 4 : lines], outId: uid, qty: 1, itemName: it && it.name, gearName: sp.nm, quality: GG.QUALS[sp.q].n, els: sp.els.slice(), gearQual: sp.q, bonus: perfect ? { name: '完美', desc: GG.AFFIXES[sp.px][0] } : undefined };
}
function odds(r, pv) {
  const add = shares(pv), O = elOdds(r.g, add), qb = qboost(pv.quality.score), q = GG.qualOdds(r.g, qb + FQB); return { add, first: O.first, has: O.has, none: O.none, dual: O.dual, quals: GG.QUALS.map((Q, i) => ({ name: Q.n, p: q[i] })), lineBonus: GG.LINE_K, affixes: GG.AFFIX_N[r.g], pool: GG.BASES[r.cat].filter(b => !b.heir && r.g >= b.g0 && r.g <= b.g1).length };
}
CR._setForge({ rec, elMats, blocked, odds, roll });

// ---- 場地：雲夢宗煉器坊（鐵無鋒的大爐）開爐，成功率 +5，品質也跟著好一點 ----
const homeForge = () => { const H = XX.home; if (!H || !H.level || !H.isHome || !H.isHome()) return null; const l = H.level('bench'); return l >= 3 ? { id: 'home', name: '自家工房', fire: l - 2 } : null; };      // 工房三、四、五級：+1／2／3
const here = () => (P.y > 130 && Math.hypot(P.x - 43.9, P.z + 13) < 11 && !(XX.interior && XX.interior.active) ? { id: 'sect', name: '雲夢宗・煉器坊', fire: 5 } : homeForge());
if (!CR.place('forging')) CR.setPlace('forging', { bonus: () => ({ place: (here() || { fire: 0 }).fire, badge: 0 }) });

CR.gear = {
  cats: GG.UI_CATS.filter(c => CAT_CLASS[c[0]]).map(c => ({ id: c[0], name: c[1], cls: CAT_CLASS[c[0]] })), lineNames: GL, grades: GG.GRADES.map((q, i) => ({ g: i, name: q.n, color: q.col, lv: GEAR_GRADE[i].lv })),
  rec: (cat, g) => rec('frg_g_' + cat + '_' + (g | 0)), blocked: r => blocked(CR.rec(r)), realmHi, here, elOdds, EL_MAX, sign,
  elInfo: (id, k) => (EL_MAT[id] ? { el: EL_MAT[id][0], name: GG.ELS[EL_MAT[id][0]].n, color: GG.ELS[EL_MAT[id][0]].col, add: +(power(id, VR.star(k == null ? '0' : k)) * 100).toFixed(1) } : null),
  /** 行囊裡能定五行的材料，依五行排好 */
  elMats: () => Object.keys(EL_MAT).filter(id => TL.items[id] && TL.has(id)).map(id => Object.assign({ id, itemName: TL.iname(id), have: TL.has(id), mix: TL.mix(id) }, CR.gear.elInfo(id))).sort((a, b) => EL.indexOf(a.el) - EL.indexOf(b.el) || b.add - a.add)
};
