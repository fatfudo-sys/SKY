// 92-b-craft-core.js — 煉丹與煉器的核心（XX.craft）：等級、爐、靈火、丹方與器譜的星、試算、開爐、廢丹廢器、火候、淬鍊、存檔。沒有畫面。
//   公式與 API 見 docs/modules/craft.md。畫面只要用：state / list / rec / preview / make / waste / refine / recycle / fire / feedFire / raise / stats / 事件。
//   煉丹與器材的配方在 92-0-craft-data.js；「選類別、出爐才知道是什麼」的裝備由 92-d-forge.js 接上（FORGE）。
const XX = window.XX; if (!XX || !XX.craftData) return;
const D = XX.craftData, TL = XX.townLife, C = XX.combat, VR = XX.vr, SR = XX.stars, { RECIPES, RECIPE_MAP, FURNACES, FIRES, FIRE_NEED, FIRE_GATE, FIRE_FUEL, UPGRADE_CURVE, QUALITY_META, PILL_GRADE, PILL_NAMES, STAR_UP } = D;
const MAX_LV = 20, KEY = 'craft', TYPES = ['alchemy', 'forging'], WASTE_MAX = 60;
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
const has = id => (TL ? TL.has(id) : 0), iname = id => (TL ? TL.iname(id) : id), stones = () => (XX.player ? XX.player.stones | 0 : 0);
const addStones = n => { try { C.addStones(n); } catch (e) { XX.logErr('craft.stones', e); } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), T0 = t => (t === 'forging' ? 'forging' : 'alchemy'), isO = o => !!o && typeof o === 'object' && !Array.isArray(o);
const int = (v, a, b, d) => { v = +v; return isFinite(v) ? clamp(Math.floor(v), a, b) : d; };
if (Array.isArray(XX.EVENTS)) for (const ev of ['craftDone', 'craftLevelUp', 'gearEnhanced', 'craftState', 'craftFire', 'craftFurnace', 'craftRecipeStar', 'craftRefine']) if (!XX.EVENTS.includes(ev)) XX.EVENTS.push(ev);

const PLACE = { alchemy: null, forging: null };      // 場地掛勾：gate(rec) → { ok, reason, fee }，bonus(rec) → { place, badge }，title(lv)，barHTML()。煉丹由 99-zdan.js、煉器由 92-d 接上
let FORGE = null;                                    // 92-d：{ rec(id), prepare(rec, choice), roll(rec, ctx, lines, perfect), blocked(rec) }

// =====================================================================================================
// 1. 存檔
// =====================================================================================================
const PITY_N = [40, 20, 20, 40, 40, 40], PITY_OLD = [1, 1, 2, 3, 4, 6];        // 火候：各品階各積各的（[品階] = 爐數），同一品積滿（凡、黃 20 爐，玄以上 40 爐）沒出完美，下一爐必成且完美
const defProf = () => ({ lv: 1, xp: 0, totalXp: 0, furnaceLv: 1, crafted: 0, failed: 0, fire: { lv: 1, xp: 0 }, pity: [0, 0, 0, 0, 0, 0] });
const defState = () => ({ v: 2, alchemy: defProf(), forging: defProf(), gearMeta: {}, ins: {}, rec: {}, waste: [], use: 'low' });
let SC = defState();
function fixProf(raw, old) {
  const p = defProf(); if (!isO(raw)) return p;
  p.lv = int(raw.lv, 1, MAX_LV, 1); p.xp = int(raw.xp, 0, 1e6, 0); p.totalXp = int(raw.totalXp, 0, 1e9, 0); p.furnaceLv = int(raw.furnaceLv, 1, 5, 1); p.crafted = int(raw.crafted, 0, 1e9, 0); p.failed = int(raw.failed, 0, 1e9, 0);
  if (p.lv < MAX_LV) p.xp = Math.min(p.xp, xpNeed(p.lv) - 1); else p.xp = 0;
  if (old) p.fire.lv = p.lv > 1 || p.furnaceLv > 1 ? clamp(Math.ceil(p.lv / 3), 2, 7) : 1;       // 舊存檔：老師傅的火不從頭養，原本開得了的爐一樣開得了
  else { const f = isO(raw.fire) ? raw.fire : {}; p.fire.lv = int(f.lv, 1, 10, 1); p.fire.xp = p.fire.lv >= 10 ? 0 : clamp(+f.xp || 0, 0, FIRE_NEED[p.fire.lv] - .1); }
  // 舊存檔是一個共用的點數：照舊規則換成每一品「已積幾爐」，畫面上還差的爐數不變
  if (Array.isArray(raw.pity)) for (let g = 1; g <= 5; g++) p.pity[g] = int(raw.pity[g], 0, PITY_N[g], 0);
  else { const v = int(raw.pity, 0, 9999, 0); for (let g = 1; g <= 5; g++) p.pity[g] = Math.min(PITY_N[g], Math.floor(v / PITY_OLD[g])); }
  return p;
}
const KEYRE = /^(?:(?:alc|frg)_\d{2}|g_[a-z]{3,9})$/, RIDRE = /^(?:(?:alc|frg)_\d{2}|frg_g_[a-z]{3,9}_[0-4])$/, IDRE = /^[A-Za-z][A-Za-z0-9_]{1,30}$/;
function fixWaste(w) {
  if (!isO(w) || !RIDRE.test(w.r)) return null; const m = {}; let n = 0;
  if (isO(w.m)) for (const id of Object.keys(w.m).slice(0, 9)) if (IDRE.test(id) && isO(w.m[id])) { const o = {}; for (const k in w.m[id]) if (k === '0' || VR.RE.test(k)) { const q = int(w.m[id][k], 0, 99, 0); if (q) { o[k] = q; n++; } } for (const k in o) { m[id] = o; break; } }
  const el = {}; if (isO(w.el)) for (const e in w.el) if (/^[a-z_]{3,12}$/.test(e)) el[e] = clamp(+w.el[e] || 0, 0, .9);
  return { i: 0, r: w.r, t: int(w.t, 0, 2, 0), s: clamp(+w.s || 0, 0, 3), m, el };
}
/** 純函式：把任何來路的存檔（舊版、雲端、匯入、壞掉的）整理成現在的格式；讀不懂的欄位歸零，讀得懂的不丟 */
function sanitize(raw) {
  const s = defState(); if (!isO(raw)) return s; const old = !(raw.v >= 2);
  for (const t of TYPES) s[t] = fixProf(raw[t], old);
  if (isO(raw.gearMeta)) for (const id in raw.gearMeta) { const g = raw.gearMeta[id]; if (/^eq_[a-z0-9_]{1,24}$/.test(id) && isO(g)) s.gearMeta[id] = { qualTier: int(g.qualTier, 0, 3, 0), up: int(g.up, 0, 15, 0) }; }
  if (isO(raw.ins)) for (const id in raw.ins) if (KEYRE.test(id)) { const n = int(raw.ins[id], 0, 9, 0); if (n) s.ins[id] = n; }
  if (isO(raw.rec)) for (const id in raw.rec) { const r = raw.rec[id]; if (KEYRE.test(id) && isO(r)) s.rec[id] = { s: int(r.s, 0, 3, 0), p: int(r.p, 0, 1e6, 0) }; }
  if (Array.isArray(raw.waste)) for (const w of raw.waste.slice(-WASTE_MAX)) { const f = fixWaste(w); if (f) { f.i = s.waste.length + 1; s.waste.push(f); } }
  s.use = raw.use === 'high' ? 'high' : 'low'; return s;
}
function load() { let raw = null; try { raw = XX.save.get(KEY, null); } catch (e) { raw = null; } SC = sanitize(raw); return SC; }
const save = () => { try { XX.save.set(KEY, SC); } catch (e) { /* storage */ } };
const changed = t => { save(); XX.emit('craftState', t); };

// =====================================================================================================
// 2. 等級、稱號、爐、靈火
// =====================================================================================================
function xpNeed(lv) { const l = Math.max(1, lv || 1); return l >= MAX_LV ? 0 : Math.round(60 * Math.pow(l, 1.4)); }
const RANK = { alchemy: ['仙丹宗師', '五品丹聖', '四品丹宗', '三品丹師', '二品丹師', '一品丹徒'], forging: ['仙器大宗師', '五品器聖', '四品器宗', '三品器師', '二品器師', '一品鐵徒'] };
function rankTitle(type, lv) { const l = Math.max(1, lv || 1), P = PLACE[T0(type)]; if (P && P.title) return P.title(l); return RANK[T0(type)][[18, 15, 11, 7, 4, 1].findIndex(n => l >= n)]; }
const furnace = (t, lv) => FURNACES[t][clamp((lv || SC[t].furnaceLv) - 1, 0, FURNACES[t].length - 1)];
const BATCH = [1, 2, 4, 6, 10], EXTRA = [0, .03, .06, .09, .12];             // 爐級：一次連開幾爐；多得一份的機會
function stats(type) {
  const t = T0(type), p = SC[t], f = furnace(t), fi = fire(t);
  return { type: t, lv: p.lv, rank: rankTitle(t, p.lv), xp: p.xp, need: xpNeed(p.lv), totalXp: p.totalXp, crafted: p.crafted, failed: p.failed, furnace: f, furnaceLv: p.furnaceLv, nextFurnace: FURNACES[t][p.furnaceLv] || null,
    batch: BATCH[p.furnaceLv - 1], extra: +extraChance(t).toFixed(3), dblChance: +extraChance(t).toFixed(3), enhBonus: t === 'forging' ? +(p.lv * 1.5).toFixed(1) : 0, fire: fi, pity: p.pity.slice(), pityNeed: PITY_N.slice() };
}
const extraChance = t => Math.min(.4, Math.max(0, (SC[t].lv - 3) * .012) + EXTRA[SC[t].furnaceLv - 1]);
function addXp(type, amount, quiet) {
  const t = T0(type), p = SC[t], gain = Math.max(1, Math.round(amount || 0)), prev = p.lv; p.totalXp += gain;
  if (p.lv < MAX_LV) { p.xp += gain; while (p.lv < MAX_LV && p.xp >= xpNeed(p.lv)) { p.xp -= xpNeed(p.lv); p.lv++; } if (p.lv >= MAX_LV) p.xp = 0; }
  save(); if (p.lv > prev) { const rank = rankTitle(t, p.lv); if (!quiet) toast((t === 'alchemy' ? '煉丹師' : '煉器師') + ' ' + prev + ' → ' + p.lv + ' 級（' + rank + '）'); XX.emit('craftLevelUp', { type: t, prevLv: prev, lv: p.lv, rank }); }
  return { gain, lv: p.lv, leveled: p.lv > prev };
}
function furnaceInfo(type) { const t = T0(type), next = FURNACES[t][SC[t].furnaceLv]; if (!next) return { ok: false, reason: '爐鼎已是最高階', next: null }; let reason = stones() < next.stones ? '靈石不足（需 ' + next.stones + '）' : ''; for (const [id, q] of next.mats) if (!reason && has(id) < q) reason = '缺少' + iname(id) + '（' + has(id) + '/' + q + '）'; return { ok: !reason, reason, next, batch: BATCH[next.lv - 1], extra: EXTRA[next.lv - 1] }; }
function upgradeFurnace(type) {
  const t = T0(type), i = furnaceInfo(t); if (!i.ok) return i; addStones(-i.next.stones); for (const [id, q] of i.next.mats) TL.take(id, q);
  SC[t].furnaceLv = i.next.lv; changed(t); XX.emit('craftFurnace', t, i.next.lv); return { ok: true, furnace: i.next };
}
function fire(type) {
  const t = T0(type), p = SC[t].fire, lv = p.lv, F = FIRES[t][lv - 1], nx = FIRES[t][lv];
  let opens = 1, nextOpen = null; for (let g = 1; g < FIRE_GATE.length; g++) { if (FIRE_GATE[g] <= lv) opens = g; else if (!nextOpen) nextOpen = { grade: g, lv: FIRE_GATE[g] }; }
  return { type: t, lv, name: F.name, color: F.color, color2: F.color2, xp: +p.xp.toFixed(1), need: nx ? FIRE_NEED[lv] : 0, next: nx ? nx.name : '', bonus: (lv - 1) * 2, opens, nextOpen, max: !nx };
}
const fuelPts = (id, k) => (id === 'stone' ? 1 : (FIRE_FUEL[id] || 0) * (1 + .5 * VR.star(k == null ? '0' : k)));
/** 能餵火的東西：[{ id, key, have, pts, stones }]（每份的火力與要花的靈石），另有 id 'stone'＝純用靈石溫養 */
function fuels() { const o = [{ id: 'stone', key: '0', have: Math.floor(stones() / D.FIRE_STONE), pts: 1, stones: D.FIRE_STONE }]; for (const id in FIRE_FUEL) { const m = TL.mix(id); for (const k in m) o.push({ id, key: k, have: m[k], pts: fuelPts(id, k), stones: Math.ceil(fuelPts(id, k)) }); } return o; }
function feedFire(type, id, n, key) {
  const t = T0(type), p = SC[t].fire, k = VR.keyOf(key), pt = fuelPts(id, k); if (!pt) return { ok: false, reason: '這個燒不起靈火' }; if (p.lv >= 10) return { ok: false, reason: '靈火已至極境' };
  let room = FIRE_NEED[p.lv] - p.xp; for (let l = p.lv + 1; l < 10; l++) room += FIRE_NEED[l];
  n = Math.min(Math.max(1, n | 0), Math.ceil(room / pt)); const c = (id === 'stone' ? D.FIRE_STONE : Math.ceil(pt)) * n;
  if (stones() < c) return { ok: false, reason: '靈石不足（需 ' + c + '）' }; if (id !== 'stone' && !TL.take(id, n, k)) return { ok: false, reason: '沒有這麼多' + iname(id) };
  addStones(-c); const from = p.lv; p.xp += pt * n; while (p.lv < 10 && p.xp >= FIRE_NEED[p.lv]) { p.xp -= FIRE_NEED[p.lv]; p.lv++; } if (p.lv >= 10) p.xp = 0;
  changed(t); if (p.lv > from) XX.emit('craftFire', t, p.lv); return { ok: true, n, gain: pt * n, stones: c, lv: p.lv, leveled: p.lv > from, fire: fire(t) };
}

// =====================================================================================================
// 3. 配方與升星
// =====================================================================================================
const rec = id => (id && typeof id === 'object' ? id : RECIPE_MAP[id] || (FORGE ? FORGE.rec(id) : null));
const gradeOf = r => { r = rec(r); return r ? (r.gear ? r.g + 1 : r.type === 'alchemy' ? PILL_GRADE[r.tier] || 1 : Math.min(5, r.tier)) : 0; };
const recKey = r => (r.gear ? 'g_' + r.cat : r.id);
const PUBLIC = RECIPES.filter(r => !r.old);
const list = type => PUBLIC.filter(r => r.type === T0(type));               // 煉丹：全部丹方；煉器：器材方（裝備用 XX.craft.gear.rec(類別, 品)）
const pageOf = r => (r.type === 'alchemy' ? 'dan_page' : 'qi_page');
function recState(id) {
  const r = rec(id); if (!r) return null; const key = recKey(r), v = SC.rec[key] || { s: 0, p: 0 }, g = r.gear ? 3 : gradeOf(r), out = { key, s: v.s, p: v.p, next: null };
  if (v.s < 3) { const pages = Math.round(STAR_UP.pages[v.s] * STAR_UP.gPages[g]), prof = Math.max(1, Math.round(STAR_UP.prof[v.s] * STAR_UP.gProf[g])), item = pageOf(r), have = has(item); out.next = { s: v.s + 1, pages, prof, item, have, ok: have >= pages && v.p >= prof, reason: v.p < prof ? '熟練未到（成 ' + v.p + '/' + prof + ' 爐）' : have < pages ? '缺少' + iname(item) + '（' + have + '/' + pages + '）' : '' }; }
  return out;
}
function raise(id) { const r = rec(id), q = recState(id); if (!q) return { ok: false, reason: '沒有這張方子' }; if (!q.next) return { ok: false, reason: '已是三星' }; if (!q.next.ok) return { ok: false, reason: q.next.reason }; if (!TL.take(q.next.item, q.next.pages)) return { ok: false, reason: '殘頁不足' };
  SC.rec[q.key] = { s: q.s + 1, p: q.p }; changed(r.type); XX.emit('craftRecipeStar', q.key, q.s + 1); return { ok: true, key: q.key, s: q.s + 1 }; }

// =====================================================================================================
// 4. 試算：成功率、丹紋／器紋、完美，每一項都列出從哪裡來
// =====================================================================================================
function aura() { let a = 1; try { if (XX.aura && XX.aura.at) a = Math.max(a, +XX.aura.at(XX.player.x, XX.player.z).aura || 1); } catch (e) { /* aura */ } try { if (XX.ch2 && XX.ch2.effectiveAura) a = Math.max(a, +XX.ch2.effectiveAura() || 1); } catch (e) { /* ch2 */ } return a; }
/** 這一爐要用哪些料、各用幾星。choice.use[id]＝'low'｜'high'｜'0'…'3'｜{ 星: 份 }；沒寫就照 choice.auto（預設 'low'） */
function plan(r, ch) {
  const need = {}, L = []; for (const [id, n] of r.mats) need[id] = (need[id] | 0) + n; const els = r.gear && FORGE ? FORGE.elMats(r, ch) : []; for (const id of els) need[id] = (need[id] | 0) + 1;
  for (const id in need) { const n = need[id], have = has(id), u = ch.use && ch.use[id] != null ? ch.use[id] : ch.auto === 'high' ? 'high' : 'low', mix = VR.pull(have, TL.state.vr[id], n, u); L.push({ id, name: iname(id), need: n, have, starable: SR.able(id), use: u, mix, ok: !!mix, el: els.filter(e => e === id).length, reason: mix ? '' : have < n ? '缺少' + iname(id) + '（' + have + '/' + n + '）' : iname(id) + '：選定的星等不夠 ' + n + ' 份' }); }
  return L;
}
/** 丹紋的機會（成丹之後）：T＝品質分 0–100 → [無紋, 一, 二, 三, 完美]，合計 1 */
function lineOdds(T) { const t = clamp(T, 0, 100) / 100, a = .24 + .74 * t, b = .06 + .82 * Math.pow(t, 1.3), c = .01 + .59 * Math.pow(t, 1.7), p = c * (.08 + .17 * t); return [1 - a, a - b, b - c, c - p, p]; }
function preview(id, choice) {
  const r = rec(id); if (!r) return null; const ch = choice || {}, t = r.type, p = SC[t], g = gradeOf(r), f = furnace(t), F = p.fire.lv, L = plan(r, ch), PH = PLACE[t], rs = (SC.rec[recKey(r)] || { s: 0 }).s;
  const avg = SR.avg(L.map(m => [m.id, m.mix || { 0: m.need }])), diff = p.lv - r.reqLv, lvMod = diff >= 0 ? diff * 4 : diff * 6, au = clamp(Math.round(((ch.aura != null ? +ch.aura : aura()) - 1) * 3), 0, 10);
  const assist = ch.assist === 'charm' || ch.assist === 'stones' ? ch.assist : 'none', as = assist === 'charm' ? 12 : assist === 'stones' ? 8 : 0, ins = r.brk ? Math.min(30, 6 * (SC.ins[r.id] | 0)) : 0, db = PH && PH.bonus ? PH.bonus(r) : { place: 0, badge: 0 };
  const starB = Math.round(avg * 5), recB = rs * 3, parts = [['基礎', r.base], [diff >= 0 ? '師階' : '越階', lvMod], ['材料星等', starB], [t === 'alchemy' ? '丹方星等' : '器譜星等', recB], ['爐鼎', f.rate], ['地火', db.place], ['銘牌', db.badge], ['靈氣', au], ['輔材', as], ['火候心得', ins]].filter(x => x[1]);
  const tool = !!(r.tool || r.old), pity = pityOf(r), sure = pity.sure, rate = sure ? 100 : clamp(Math.round(parts.reduce((s, x) => s + x[1], 0)), 5, 98);
  const qp = [['材料星等', avg * 14], [t === 'alchemy' ? '丹方星等' : '器譜星等', rs * 6], ['靈火', (F - 1) * 2], [diff >= 0 ? '師階' : '越階', clamp(diff, -8, 10)], ['爐鼎', (f.lv - 1) * 2], ['地火', db.place * .5]].filter(x => x[1]).map(x => [x[0], +x[1].toFixed(1)]), T = clamp(qp.reduce((s, x) => s + x[1], 0), 0, 100);
  // 能不能開爐
  const gate = PH && PH.gate ? PH.gate(r) : { ok: true, fee: 0 }, fee = gate.ok ? gate.fee | 0 : 0, extraStones = assist === 'stones' ? r.tier * 20 : 0, total = r.stones + extraStones + fee, needF = FIRE_GATE[g] || 1; let reason = '', place = false;
  if (r.gear && FORGE) reason = FORGE.blocked(r, ch); if (!reason && F < needF) reason = '靈火須達 ' + needF + ' 級（現為 ' + F + ' 級）'; if (!reason && !gate.ok) { reason = gate.reason; place = true; }
  if (!reason && stones() < total) reason = '靈石不足（需 ' + total + '）'; if (!reason && assist === 'charm' && has('it_27') < 1) reason = '缺少護爐穩火符'; if (!reason) for (const m of L) if (!m.ok) { reason = m.reason; break; }
  const extra = r.gear || r.old ? 0 : clamp(extraChance(t) + (tool ? T * .003 : 0), 0, .75), out = { ok: !reason, reason, place, id: r.id, rec: r, type: t, grade: g, mats: L, avgStar: +avg.toFixed(2), recStar: rs, assist,
    stones: { total, base: r.stones, assist: extraStones, fee }, time: Math.max(.5, +(r.time * f.timeMult * (1 - .02 * (F - 1))).toFixed(2)), fireNeed: needF, success: { rate, parts, sure }, quality: { score: Math.round(T), parts: qp },
    lines: tool ? null : sure ? [0, 0, 0, 0, 1] : lineOdds(T), out: { id: r.gear ? null : r.out, qty: r.qty, extra: +extra.toFixed(3) }, pity: tool ? null : pity, max: 0 };
  out.max = maxBatch(r, ch, out); if (r.gear && FORGE) out.gear = FORGE.odds(r, out);
  return out;
}
function pityOf(r) { const g = gradeOf(r), v = SC[r.type].pity[g] | 0, no = !!(r.tool || r.old); const need = PITY_N[g] || 40; return { v, need, w: no ? 0 : 1, g, left: no ? 0 : need - v, sure: !no && v >= need }; }
function maxBatch(r, ch, pv) {
  let n = BATCH[SC[r.type].furnaceLv - 1]; if (pv.stones.total) n = Math.min(n, Math.floor(stones() / pv.stones.total)); if (pv.assist === 'charm') n = Math.min(n, has('it_27'));
  for (const m of pv.mats) { const u = m.use, M = TL.mix(m.id); if (isO(u)) { for (const k in u) if (u[k] > 0) n = Math.min(n, Math.floor((M[k] | 0) / u[k])); } else n = Math.min(n, Math.floor((u === 'low' || u === 'high' ? m.have : M[u] | 0) / m.need)); }
  return Math.max(0, n);
}
/** 舊介面：丹師公會、秘境、考核等只看成功率 */
function calcRate(id, o) {
  const v = preview(id, o); if (!v) return null; const q = n => (v.success.parts.find(x => x[0] === n) || [0, 0])[1];
  return { recipeId: v.id, base: v.rec.base, lvMod: q('師階') + q('越階'), furnaceBonus: q('爐鼎'), auraBonus: q('靈氣'), assistBonus: q('輔材'), insight: q('火候心得'), placeBonus: q('地火'), badgeBonus: q('銘牌'), starBonus: q('材料星等'), recipeBonus: q('丹方星等') + q('器譜星等'), extraStones: v.stones.assist, rate: v.success.rate, timeSec: v.time };
}

// =====================================================================================================
// 5. 開爐：先結算、後演出。make 一次回傳每一爐的結果，畫面再慢慢播
// =====================================================================================================
const roll5 = P => { let x = Math.random(); for (let i = 0; i < 4; i++) { if (x < P[i]) return i; x -= P[i]; } return P[4] > 0 ? 4 : 3; };
const LN = ['無紋', '一紋', '二紋', '三紋', '完美'];
function one(r, ch) {
  const v = preview(r, ch); if (!v.ok) return { ok: false, reason: v.reason, place: v.place }; const t = r.type, p = SC[t], tool = !v.lines;
  addStones(-v.stones.total); if (v.assist === 'charm') TL.take('it_27', 1); const used = {}; for (const m of v.mats) used[m.id] = TL.takeV(m.id, m.need, m.mix);
  const ok = v.success.sure || (ch.forceRoll != null ? ch.forceRoll : Math.random() * 100) < v.success.rate; if (r.brk) SC.ins[r.id] = ok ? 0 : Math.min(9, (SC.ins[r.id] | 0) + 1); if (!tool) p.pity[v.grade] = Math.min(PITY_N[v.grade], p.pity[v.grade] + 1);
  const res = { ok: true, success: ok, recipeId: r.id, type: t, name: r.name, rate: v.success.rate, used, stones: v.stones.total, sure: v.success.sure };
  if (!ok) {
    p.failed++; res.refundStones = Math.floor(r.stones * .25); if (res.refundStones) addStones(res.refundStones); const left = {}, back = [], el = v.gear ? v.gear.add : {};
    for (const id in used) { left[id] = Object.assign({}, used[id]); if (v.assist !== 'charm') continue; const n = Math.ceil(VR.sum(used[id]) / 2), b = VR.pull(VR.sum(used[id]), pure(used[id]), n, 'high'); TL.give(id, n, b); back.push([id, n, b]); for (const k in b) { left[id][k] -= b[k]; if (!left[id][k]) delete left[id][k]; } if (!VR.sum(left[id])) delete left[id]; }
    res.saved = back; res.savedMats = back.map(b => iname(b[0]) + '×' + b[1]); if (!tool) { const w = putWaste({ r: r.id, m: left, t: 0, s: v.avgStar, el }); res.waste = w.id; if (w.auto.length) res.autoRecycled = w.auto; }
    Object.assign(res, xpOf(addXp(t, Math.max(5, r.xp * .35)))); save(); return res;
  }
  p.crafted++; const k = tool ? 0 : ch.forceLines != null ? ch.forceLines : roll5(v.lines), lines = Math.min(3, k), perfect = k === 4, key = recKey(r); if (perfect && !tool) p.pity[v.grade] = 0;
  { const q = SC.rec[key] || (SC.rec[key] = { s: 0, p: 0 }); q.p++; } const Q = QUALITY_META[lines];
  Object.assign(res, { lines, perfect, quality: Q.id, qualTier: lines, qualLabel: tool ? '' : LN[k], outId: r.out, qty: r.qty, key: '0', doubled: false });
  if (r.gear) Object.assign(res, FORGE.roll(r, v, lines, perfect));
  else {
    if (Math.random() < v.out.extra) { res.qty++; res.doubled = true; } if (perfect) res.qty++;
    if (!tool) { res.key = perfect ? XX.pills.rollBonus(r.out) : String(lines); if (perfect) res.bonus = XX.pills.bonuses(r.out).find(b => b.key === res.key); }
    TL.give(r.out, res.qty, res.key); if (r.old && TL.gearSlotOf(TL.items[r.out])) { const m = SC.gearMeta[r.out] || { qualTier: 0, up: 0 }; SC.gearMeta[r.out] = m; }
    if (t === 'alchemy' && !tool && Q.pillXp) { const R = XX.realm && XX.realm.ready ? XX.realm : null; if (R && R.gain) try { R.gain(Q.pillXp, R.hasImmortal && R.hasImmortal() && R.state && R.state().focus === 'i' ? 'i' : 'm'); res.pillXp = Q.pillXp; } catch (e) { XX.logErr('craft.pillXp', e); } }
  }
  Object.assign(res, xpOf(addXp(t, r.xp * (1 + (tool ? 0 : k) * .2)))); save(); return res;
}
const xpOf = x => ({ xp: x.gain, lv: x.lv, leveled: x.leveled }), pure = m => { const o = {}; for (const k in m) if (k !== '0') o[k] = m[k]; return o; };
/** 連開 n 爐。回傳 { ok, results: […], stopped }；第一爐就開不成時 ok＝false、reason */
function make(id, choice, n) {
  const r = rec(id); if (!r) return { ok: false, reason: '沒有這張方子', results: [] }; const ch = choice || {}, out = []; let stop = ''; n = clamp(n | 0 || 1, 1, BATCH[SC[r.type].furnaceLv - 1]);
  for (let i = 0; i < n; i++) { const x = one(r, ch); if (!x.ok) { stop = x.reason; if (!i) return { ok: false, reason: x.reason, place: x.place, results: [] }; break; } out.push(x); XX.emit('craftDone', x); }
  changed(r.type); return { ok: true, results: out, stopped: stop };
}
/** 舊介面：開一爐並跳提示 */
function craft(id, o) {
  const m = make(id, o, 1); if (!m.ok) { toast(m.reason); return m; } const x = m.results[0], a = x.type === 'alchemy';
  toast(x.success ? (a ? '成丹！' : '成器！') + (x.gear ? iname(x.outId) : SR.label(x.outId, x.key) + ' ×' + x.qty) + '・熟練度 +' + x.xp : (a ? '這一爐廢了。' : '這一件廢了。') + '熟練度 +' + x.xp + (x.refundStones ? '・返還靈石 ' + x.refundStones : '') + (x.savedMats.length ? '・穩火符保住 ' + x.savedMats.join('、') : '') + (x.waste ? '・' + (a ? '廢丹' : '廢器') + '已收起，可再煉或回收' : ''));
  fx(x.type, x.success ? x.lines + 1 : 1, x.success); return x;
}
const fx = (t, lv, ok) => { try { if (t === 'alchemy') XX.xvfx.alchemyFx(XX.body || null, lv, ok, lv > 2); else XX.xvfx.forgeFx(XX.body || null, lv, ok); } catch (e) { /* fx */ } };

// =====================================================================================================
// 6. 廢丹與廢器：再次精煉（花靈石，機會有限）或回收一部分材料
// =====================================================================================================
const BACK = [.4, .3, .2], TRIES = 2;
function putWaste(w) { let id = 1; for (const x of SC.waste) id = Math.max(id, x.i + 1); w.i = id; SC.waste.push(w); const auto = []; while (SC.waste.length > WASTE_MAX) auto.push(...recycle(SC.waste[0].i, true).got); return { id, auto }; }      // 架子滿了：最舊的自動回收，材料不憑空消失
function wasteInfo(i) {
  const w = SC.waste.find(x => x.i === i), r = w && rec(w.r); if (!r) return null; const p = SC[r.type], st = Math.max(4, Math.round(r.stones * .8)), rate = Math.round(clamp(18 + r.base * .25 + w.s * 4 + (p.fire.lv - 1), 20, 60)), tries = TRIES - w.t;
  const back = []; for (const id in w.m) back.push({ id, name: iname(id), n: VR.sum(w.m[id]), mix: w.m[id], avg: +(VR.sum(w.m[id]) * BACK[w.t]).toFixed(1) });
  return { i, id: r.id, rec: r, type: r.type, name: (r.type === 'alchemy' ? '廢丹・' : '廢器・') + r.name, tries, rate, stones: st, odds: [.75, .25], backRate: BACK[w.t], back, ok: tries > 0 && stones() >= st, reason: tries < 1 ? '煉不動了，只能回收' : stones() < st ? '靈石不足（需 ' + st + '）' : '' };
}
const waste = type => SC.waste.map(w => wasteInfo(w.i)).filter(w => w && (!type || w.type === T0(type)));
function refine(i, o) {
  const q = wasteInfo(i); if (!q || !q.ok) return { ok: false, reason: q ? q.reason : '沒有這份廢料' }; const w = SC.waste.find(x => x.i === i), r = q.rec; addStones(-q.stones);
  const hit = (o && o.forceRoll != null ? o.forceRoll : Math.random() * 100) < q.rate, res = { ok: true, success: hit, refine: true, recipeId: r.id, type: r.type, name: r.name, rate: q.rate, stones: q.stones };
  if (!hit) { w.t++; res.left = TRIES - w.t; } else { SC.waste.splice(SC.waste.indexOf(w), 1); const ln = Math.random() < q.odds[1] ? 1 : 0; Object.assign(res, { lines: ln, perfect: false, qualTier: ln, qualLabel: LN[ln], outId: r.out, qty: r.qty, key: String(ln) }); if (r.gear) Object.assign(res, FORGE.roll(r, null, ln, false, w.el)); else TL.give(r.out, r.qty, ln); }
  Object.assign(res, xpOf(addXp(r.type, Math.max(3, r.xp * .15)))); changed(r.type); XX.emit('craftRefine', res); return res;
}
function recycle(i, quiet) {
  const k = SC.waste.findIndex(x => x.i === i); if (k < 0) return { ok: false, reason: '沒有這份廢料' }; const w = SC.waste[k], b = BACK[w.t], got = []; SC.waste.splice(k, 1);
  for (const id in w.m) { const g = {}; let n = 0; for (const s in w.m[id]) for (let j = 0; j < w.m[id][s]; j++) if (Math.random() < b) { g[s] = (g[s] | 0) + 1; n++; } if (n && TL.give(id, n, g)) got.push([id, n, g]); }
  if (quiet) save(); else changed(/^alc/.test(w.r) ? 'alchemy' : 'forging'); return { ok: true, got };
}
const recycleAll = type => { const got = {}; for (const w of waste(type)) for (const [id, n] of recycle(w.i, true).got) got[id] = (got[id] | 0) + n; changed(T0(type)); return { ok: true, got: Object.entries(got) }; };

// =====================================================================================================
// 7. 淬鍊 +1～+15（精修的其他幾項在 93-gear-refine.js）
// =====================================================================================================
const genSpec = id => (TL.items[id] && TL.items[id].gen && TL.gearSpec ? TL.gearSpec(id) : null);         // 生成裝備的 +N 與品質記在自己的 spec（town.gx）
function gearMeta(id) {
  const s = genSpec(id); if (s) { const Q = (XX.gearGen && XX.gearGen.QUALS[s.q]) || { n: '', mult: 1 }; return { qualTier: 0, qualLabel: Q.n, qualColor: ['#9aa3a0', '#cfd6dc', '#7de3a2', '#70c4ff', '#ffd86b', '#ff8aa3'][s.q] || '#cfd6dc', qualMult: Q.mult || 1, up: s.up | 0, gen: true }; }
  const m = SC.gearMeta[id], q = QUALITY_META[clamp(m ? m.qualTier | 0 : 0, 0, 3)]; return { qualTier: q.tier, qualLabel: q.label, qualColor: q.color, qualMult: q.gearMult, up: m ? m.up | 0 : 0 };
}
function calcEnhance(id, o) { const up = gearMeta(id).up, next = up + 1; if (next > 15) return null; const row = UPGRADE_CURVE[next], protect = !!(o && o.protect); return { gearId: id, curUp: up, nextUp: next, row, protect, rate: clamp(Math.round(row.rate + SC.forging.lv * 1.5 + furnace('forging').rate * .5 + (protect ? 6 : 0)), 10, 100) }; }
function enhanceGear(id, o) {
  const no = (reason, t) => { toast(t); return { ok: false, reason }; }; if (!has(id)) return no('missing', '行囊中沒有這件裝備。'); const c = calcEnhance(id, o); if (!c) return no('max', '此裝備已淬鍊至最高 +15！'); const row = c.row;
  if (stones() < row.stones) return no('stones', '靈石不足（需 ' + row.stones + '）'); if (has(row.mat) < row.qty) return no('mats', '缺少淬鍊材料：' + iname(row.mat) + '（' + has(row.mat) + '/' + row.qty + '）'); if (c.protect && has('it_27') < 1) return no('charm', '缺少護爐穩火符。');
  addStones(-row.stones); TL.take(row.mat, row.qty); if (c.protect) TL.take('it_27', 1);
  const ok = (o && o.forceRoll != null ? o.forceRoll : Math.random() * 100) < c.rate, s = genSpec(id), m = s || SC.gearMeta[id] || { qualTier: 0, up: 0 }; let dropped = false; if (ok) m.up = c.nextUp; else if (row.down && !c.protect && (m.up | 0) > 0) { m.up--; dropped = true; }
  if (s) TL.regenGear(id); else SC.gearMeta[id] = m; const x = addXp('forging', ok ? 20 + c.nextUp * 12 : 10 + c.nextUp * 4); if (TL.recalc) TL.recalc();
  toast(ok ? '淬鍊成功！' + iname(id).replace(/ \+\d+$/, '') + ' +' + m.up + '（全屬性再 +8%，煉器經驗 +' + x.gain + '）' : '淬鍊失敗！' + (dropped ? iname(id).replace(/ \+\d+$/, '') + ' 降至 +' + m.up : c.protect ? '護爐穩火符保住了強化等級' : '等級未變') + '（煉器經驗 +' + x.gain + '）');
  fx('forging', ok ? Math.min(4, Math.ceil(m.up / 3)) : 1, ok); const out = { ok: true, success: ok, gearId: id, up: m.up, dropped, rate: c.rate, xp: x.gain }; XX.emit('gearEnhanced', out); changed('forging'); return out;
}

// =====================================================================================================
// 8. 殘頁：升星用。來源在此統一派發
// =====================================================================================================
if (TL) Object.assign(TL.items, {
  dan_page: { name: '丹方殘頁', kind: 'mat', desc: '前人丹方的散頁，邊角有火燒的痕。湊足頁數、煉得夠熟，可替一張丹方升星' },
  qi_page: { name: '器譜殘頁', kind: 'mat', desc: '煉器師手抄的散頁，墨裡摻著鐵粉。湊足頁數、鍛得夠熟，可替一類器譜升星' }
});
const page = (id, n) => { if (TL.give(id, n)) toast('獲得 ' + iname(id) + ' ×' + n); };
XX.on('enemyKilled', e => { if (!e || e.dummy || e.mundane) return; const p = e.boss ? .6 : e.elite ? .1 : .006; if (Math.random() < p) page(Math.random() < .55 ? 'dan_page' : 'qi_page', e.boss ? 2 : 1); });
XX.on('danExam', g => page('dan_page', 2 + (g | 0))); XX.on('danOrder', () => { if (Math.random() < .3) page('dan_page', 1); });
XX.on('mijingClear', (id, tier) => { page('dan_page', 1 + (tier | 0)); page('qi_page', tier | 0 || 1); });

load();
XX.on('state', n => { let raw = null; try { raw = XX.save.get(KEY, null); } catch (e) { raw = null; } if (!raw || n === 'title') load(); });       // 換角色、重入仙途時重讀，不把上一個人的爐帶過去

const cp = o => JSON.parse(JSON.stringify(o));
XX.craft = {
  // 給畫面
  state: () => cp(SC), stats, list, rec, recState, raise, raiseRecipe: raise, preview, make, waste, wasteInfo, refine, recycle, recycleAll, fire, fires: FIRES, fuels, feedFire, furnaceInfo, upgradeFurnace, combineStars: (id, s, n) => SR.combine(id, s, n), autoPick: SR.pick, lineOdds, lineNames: LN, pity: id => pityOf(rec(id)),
  useMode: () => SC.use, setUseMode: m => { SC.use = m === 'high' ? 'high' : 'low'; changed('alchemy'); return SC.use; },
  // 場地與裝備鍛造的掛勾
  setPlace: (t, h) => { PLACE[T0(t)] = h; }, setDan: h => { PLACE.alchemy = h; }, place: t => PLACE[T0(t)], _setForge: f => { FORGE = f; },
  // 舊介面（其他模組在用）
  gradeOf, pillNames: PILL_NAMES, recipes: PUBLIC, allRecipes: RECIPES, furnaces: FURNACES, upgradeCurve: UPGRADE_CURVE, xpNeed, rankTitle, calcRate, craft, addXp, gearMeta, calcEnhance, enhanceGear, MAX_LV,
  canAfford: (id, o) => { const v = preview(id, o); return v ? { ok: v.ok, reason: v.reason, place: v.place, totalStones: v.stones.total, fee: v.stones.fee } : { ok: false, reason: '沒有這張方子' }; },
  load, save, sanitize, resetForTest: () => { SC = defState(); changed('alchemy'); if (TL && TL.recalc) TL.recalc(); return SC; }, _set: o => { SC = sanitize(Object.assign({ v: 2 }, cp(SC), o)); save(); return SC; }
};
