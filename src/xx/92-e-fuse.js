// 92-e-fuse.js — 材料與丹藥的升品、升階（XX.fuse）：試算、合成、配方簿、照方自動合、存檔。沒有畫面；裝備在另一個檔。規則與 API 見 docs/modules/fuse.md
//   升品：同一味三份同星（同紋）→ 一份高一星（紋）。升階：同品階三份三星（三紋），不限種類 → 下一階一份；對上配方出配方的東西，否則是那一階最尋常的。都不會失敗。
//   兩件事永遠由玩家自己選；這裡沒有任何會自己動手的東西。
const XX = window.XX, TL = XX && XX.townLife, VR = XX && XX.vr, SR = XX && XX.stars, F = XX && XX.fuseData; if (!TL || !VR || !SR || !F) return;
const ITEMS = TL.items, { NAMES, GRADE, FAM, FAMS, PLAIN, GATE, ONCE, QUEST, BREAK, RECIPES, RMAP, BYKEY, COST } = F, KEY = 'fuse', TOP = 5, NMAX = 999, KS = ['0', '1', '2', '3'];
if (Array.isArray(XX.EVENTS)) for (const e of ['fuseDone', 'fuseRecipe', 'fuseState']) if (!XX.EVENTS.includes(e)) XX.EVENTS.push(e);
const isO = o => !!o && typeof o === 'object' && !Array.isArray(o), int = (v, a, b, d) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : d; };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), IDRE = /^[A-Za-z][A-Za-z0-9_]{1,30}$/, stones = () => (XX.player ? XX.player.stones | 0 : 0);
const no = (reason, o) => Object.assign({ ok: false, reason }, o);

// ---- 1. 存檔：book＝合過的配方與次數；reserve＝每味至少留幾份；keep＝玩家標記不動的；tick＝自動合尋常東西時勾選的；x＝別的模組（裝備升品）寄放的 ----
const def = () => ({ v: 1, book: {}, reserve: 0, keep: {}, tick: {}, raise: false, made: 0, x: {} });
const flags = (o, ok) => { const r = {}; if (isO(o)) for (const k of Object.keys(o).slice(0, 400)) if (IDRE.test(k) && (!ok || ok(k)) && o[k]) r[k] = 1; return r; };
/** 純函式：任何來路的存檔整理成現在的格式 */
function sanitize(raw) {
  const s = def(); if (!isO(raw)) return s;
  if (isO(raw.book)) for (const k in raw.book) if (own(raw.book, k) && RMAP[k]) { const n = int(raw.book[k], 0, 1e9, 1); if (n) s.book[k] = n; }
  s.reserve = int(raw.reserve, 0, 999, 0); s.keep = flags(raw.keep); s.tick = flags(raw.tick, k => !!GRADE[k]); s.raise = raw.raise === true; s.made = int(raw.made, 0, 1e9, 0);
  if (isO(raw.x)) for (const k of Object.keys(raw.x).slice(0, 12)) if (/^[a-z]{2,12}$/.test(k) && isO(raw.x[k])) s.x[k] = raw.x[k];
  return s;
}
const FIX = {}; let SV = def(), rev = 1;
function load() { let raw = null; try { raw = XX.save.get(KEY, null); } catch (e) { raw = null; } SV = sanitize(raw); for (const k in FIX) SV.x[k] = FIX[k](SV.x[k]); rev++; return SV; }
const save = () => { try { XX.save.set(KEY, SV); } catch (e) { XX.logErr('fuse.save', e); } };
const changed = () => { rev++; save(); XX.emit('fuseState'); };
/** 給裝備升品寄放自己的狀態：const s = XX.fuse.slot('gear', 整理函式)；s.get()、s.save() */
function slot(name, fix) { FIX[name] = fix || (o => (isO(o) ? o : {})); SV.x[name] = FIX[name](SV.x[name]); return { get: () => SV.x[name], set: v => { SV.x[name] = FIX[name](v); save(); }, save }; }
load(); XX.on('saveModeChanged', load);
XX.on('state', n => { let raw = null; try { raw = XX.save.get(KEY, null); } catch (e) { raw = null; } if (!raw || n === 'title') load(); });      // 換角色時重讀

// ---- 2. 是什麼、能不能 ----
const kindOf = id => (!ITEMS[id] ? '' : SR.isPill(id) ? 'pill' : SR.able(id) ? 'mat' : '');
const gradeOf = id => GRADE[id] || (kindOf(id) && XX.itemIcons ? XX.itemIcons.grade(id) : 0), famOf = id => FAM[id] || 'spirit';
const nm = id => (ITEMS[id] ? ITEMS[id].name : id), isTop = k => VR.star(k) >= 3, unit = id => (SR.isPill(id) ? '紋' : '星');
/** 為什麼不能放進去；空字串＝可以。act＝'q' 升品、'g' 升階 */
function barred(id, act) {
  if (!kindOf(id)) return '這樣東西不能升'; if (BREAK[id]) return '築基、金丹、元嬰的丹，火候已定，不能再升'; if (QUEST[id]) return nm(id) + '另有用處，不能拿來合';
  if (SV.keep[id]) return nm(id) + '已標記留存'; if (act === 'g') { if (GATE[id]) return nm(id) + '是破境的主藥，只能升品，不能升階'; if (ONCE[id]) return nm(id) + '世間難尋，不拿來升階'; if (gradeOf(id) >= TOP) return '天品已是最高'; } return '';
}
/** 升品的靈石：把 id 合成 to 星（紋），每份 */
const qCost = (id, to) => (SR.isPill(id) ? COST.pillQ[to] * COST.pillG[gradeOf(id) || 1] : SR.combineInfo(id, to - 1).stones);
const gCost = (kind, g) => COST[kind][g] || 0;
function plainOf(kind, g, ids) {                    // 最尋常的那一味；族類看多數，三樣各不同就當草木
  if (kind === 'pill') return PLAIN.pill[g + 1]; const c = {}; let f = 'plant'; for (const id of ids) { const q = famOf(id); c[q] = (c[q] | 0) + 1; if (c[q] > 1) f = q; } return PLAIN[f][g + 1];
}
const recipeOf = ids => BYKEY[ids.slice().sort().join('+')] || null, known = id => !!(RMAP[id] && (RMAP[id].start || SV.book[id]));

// ---- 3. 動手：先驗、再拿、付、給；中間拿不到就原樣放回。全部在同一個瞬間完成 ----
let busy = false;
function commit(takes, cost, gives) {
  if (busy) return '上一爐還沒收好'; for (const id in takes) { const M = TL.mix(id); for (const k in takes[id]) if ((M[k] | 0) < takes[id][k]) return nm(id) + '不夠了'; }
  if (stones() < cost) return '靈石不足（需 ' + cost + '）'; for (const g of gives) if (!ITEMS[g.id]) return '合不出來';
  busy = true; const got = [];
  try {
    for (const id in takes) { let n = 0; for (const k in takes[id]) n += takes[id][k]; const t = TL.takeV(id, n, takes[id]); if (!t) { for (const [i, m] of got) TL.give(i, VR.sum(m), m); return nm(id) + '不夠了'; } got.push([id, t]); }
    if (cost) XX.combat.addStones(-cost); for (const g of gives) TL.give(g.id, g.n, g.k);
  } finally { busy = false; } return '';
}
const add = (T, id, k, n) => { if (n > 0) { const m = T[id] = T[id] || {}; m[k] = (m[k] | 0) + n; } };
const flat = T => { const o = []; for (const id in T) for (const k of Object.keys(T[id]).sort(VR.byRank)) o.push({ id, k, n: T[id][k] }); return o; };
const stale = o => !!(o && o.stamp != null && o.stamp !== rev);
function finish(res, rid, n) {
  SV.made += n; if (rid) { res.fresh = !known(rid); SV.book[rid] = (SV.book[rid] | 0) + n; }
  changed(); XX.emit('fuseDone', res); if (rid && res.fresh) XX.emit('fuseRecipe', rid); return res;
}

// ---- 4. 要湊 x 份 to 星，該拿哪些：先用現成的，不夠才（raise）從低的往上合。keep＝這一味至少留幾份（不分星）；完美丹從不自動動用 ----
function cover(id, to, x, raise, reserve) {
  const M = TL.mix(id), take = {}, ops = []; let need = x, cost = 0, used = 0, all = 0; for (const k of KS) all += M[k] | 0; if (x <= 0) return { take, ops, cost };
  for (let s = to; s >= 0; s--) { const d = Math.min(M[s] | 0, need); if (d) { take[s] = d; used += d; } need -= d; if (!need) break; if (!raise || !s) return null; ops.push({ id, to: s, n: need }); cost += need * qCost(id, s); need *= 3; }
  return used > all - (reserve | 0) ? null : { take, ops, cost };
}
function maxCover(id, to, raise, reserve) { let lo = 0, hi = TL.has(id); while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cover(id, to, m, raise, reserve)) lo = m; else hi = m - 1; } return lo; }
const optOf = o => { o = o || {}; return { raise: o.raise == null ? SV.raise : !!o.raise, reserve: o.reserve == null ? SV.reserve : int(o.reserve, 0, 999, 0) }; };
/** 找最大的 n（單調）使 f(n) 成立 */
const most = f => { let lo = 0, hi = NMAX; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (f(m)) lo = m; else hi = m - 1; } return lo; };
const sigOf = p => JSON.stringify([p.uses, p.outs, p.stones]);

// ---- 5. 升品 ----
/** 升品試算：id 合成 to 星（紋）n 份。o.raise 開了才會連更低的也一路合上來；預設只用低一級的 */
function planQuality(id, to, n, o) {
  const q = { raise: !!(o && o.raise), reserve: o && o.reserve != null ? int(o.reserve, 0, 999, 0) : 0 }, kind = kindOf(id), base = { act: 'quality', kind, id, to: to | 0, stamp: rev, uses: [], ups: [], outs: [], stones: 0, n: 0, max: 0 }; to = to | 0;
  const b = barred(id, 'q'); if (b) return no(b, base); if (to < 1 || to > 3) return no('已是三' + unit(id), base);
  const one = qCost(id, to), c = m => { const v = cover(id, to - 1, 3 * m, q.raise, q.reserve); return v && v.cost + m * one <= 2e9 ? v : null; };
  base.unit = one; const can = most(m => !!c(m)); base.max = most(m => { const v = c(m); return !!v && v.cost + m * one <= stones(); });
  const w = n === 'max' ? Math.max(1, base.max) : int(n, 1, NMAX, 1), v = c(w); base.n = w; base.outs = [{ id, k: String(to), n: w }];
  if (!v) return no('要三份' + (to > 1 || kind === 'pill' ? SR.short(id, String(to - 1)) : ' 0 星') + '的' + nm(id) + (w > 1 ? '，這樣要 ' + 3 * w + ' 份' : '') + '（現有 ' + ((TL.mix(id)[to - 1]) | 0) + '）' + (can ? '，至多合 ' + can + ' 份' : ''), base);
  base.uses = flat({ [id]: v.take }); base.ups = v.ops; base.stones = v.cost + w * one; if (base.stones > stones()) return no('靈石不足（需 ' + base.stones + '）', base);
  base.ok = true; base.reason = ''; base.sig = sigOf(base); return base;
}
function makeQuality(id, to, n, o) {
  if (stale(o)) return no('已經合過了，請再看一次'); const p = planQuality(id, to, n, o); if (!p.ok) return p; if (o && o.sig && o.sig !== p.sig) return no('行囊有變動，請再看一次');
  const T = {}; for (const u of p.uses) add(T, u.id, u.k, u.n); const e = commit(T, p.stones, p.outs); if (e) return no(e);
  if (p.kind === 'mat') XX.emit('starsCombined', id, to, p.n);
  return finish({ ok: true, act: 'quality', kind: p.kind, id, k: String(to), n: p.n, outs: p.outs, uses: p.uses, stones: p.stones, recipe: null }, '', p.n);
}

// ---- 6. 升階：自己放三份 ----
/** pieces＝[{ id, k }×3]，k 省略是 '3'；完美丹要指名 'p:x' 才用 */
function preview(pieces, n) {
  n = int(n, 1, NMAX, 1); const P = (Array.isArray(pieces) ? pieces : []).filter(isO).map(p => ({ id: String(p.id), k: p.k == null ? '3' : VR.keyOf(p.k) })), r = { act: 'grade', stamp: rev, pieces: P, n, uses: [], outs: [], stones: 0, max: 0, warn: [], recipe: null, known: false, special: false };
  if (!P.length) return no('放三份三星的材料，或三份三紋的丹藥', r); const k0 = kindOf(P[0].id), g = gradeOf(P[0].id); r.kind = k0; r.grade = g; r.to = g + 1; r.gradeName = NAMES[g + 1] || '';
  for (const p of P) { const b = barred(p.id, 'g'); if (b) return no(b, r); if (kindOf(p.id) !== k0) return no('材料與丹藥不能混在一起', r); if (gradeOf(p.id) !== g) return no('三份要同一品階（' + NAMES[g] + '）', r); if (!isTop(p.k)) return no(nm(p.id) + '要先升到三' + unit(p.id), r); }
  if (P.length !== 3) return no(P.length > 3 ? '只要三份' : '還差 ' + (3 - P.length) + ' 份', r);
  const T = {}; for (const p of P) { add(T, p.id, p.k, n); if (p.k[0] === 'p' && !r.warn.length) r.warn.push('放進了完美丹。完美只當三紋用，附帶的好處會消失'); }
  let mx = NMAX; for (const id in T) { const M = TL.mix(id); for (const k in T[id]) mx = Math.min(mx, Math.floor((M[k] | 0) / (T[id][k] / n))); }
  r.unit = gCost(k0, g); r.stones = r.unit * n; r.uses = flat(T); const ids = P.map(p => p.id), R = recipeOf(ids); r.max = Math.min(mx, r.unit ? Math.floor(stones() / r.unit) : NMAX);
  if (R && !known(R.id)) { r.special = true; r.msg = '似乎會有特別的變化'; } else { r.outs = [R ? { id: R.out, k: String(R.star), n } : { id: plainOf(k0, g, ids), k: '0', n }]; r.recipe = R ? R.id : null; r.known = !!R; }
  if (mx < n) return no(mx ? '至多只能合 ' + mx + ' 份' : '行囊裡不夠三份', r); if (r.stones > stones()) return no('靈石不足（需 ' + r.stones + '）', r); r.ok = true; r.reason = ''; return r;
}
function make(pieces, n, o) {
  if (stale(o)) return no('已經合過了，請再看一次'); const p = preview(pieces, n); if (!p.ok) return p; const ids = p.pieces.map(q => q.id), R = recipeOf(ids), out = R ? { id: R.out, k: String(R.star), n: p.n } : { id: plainOf(p.kind, p.grade, ids), k: '0', n: p.n }, T = {};
  for (const u of p.uses) add(T, u.id, u.k, u.n); const e = commit(T, p.stones, [out]); if (e) return no(e);
  return finish({ ok: true, act: 'grade', kind: p.kind, id: out.id, k: out.k, n: p.n, outs: [out], uses: p.uses, stones: p.stones, recipe: R ? R.id : null, name: R ? R.name : '' }, R ? R.id : '', p.n);
}

// ---- 7. 照方自動合：只有合過（或起手就會）的配方。n＝幾份或 'max'；o＝{ raise 三星不夠時從低星合上來, reserve 每味至少留幾份 } ----
function planRecipe(rid, n, o) {
  const R = RMAP[rid], q = optOf(o), b = { act: 'auto', recipe: rid, stamp: rev, raise: q.raise, reserve: q.reserve, uses: [], ups: [], outs: [], stones: 0, n: 0, max: 0, short: [] }; if (!R || !known(rid)) return no('這個配方還沒合過，要先親手合成一次', b);
  b.kind = R.kind; b.name = R.name; for (const id of R.in) { const w = barred(id, 'g'); if (w) return no(w, b); } const C = {}; for (const id of R.in) C[id] = (C[id] | 0) + 1; const u = gCost(R.kind, R.from);
  const calc = m => { const T = {}, ops = []; let c = u * m; for (const id in C) { const v = cover(id, 3, C[id] * m, q.raise, q.reserve); if (!v) return null; T[id] = v.take; ops.push(...v.ops); c += v.cost; } return { T, ops, c, up: c - u * m }; };
  const can = most(m => !!calc(m)); b.max = most(m => { const v = calc(m); return !!v && v.c <= stones(); }); b.n = n === 'max' ? Math.max(1, b.max) : int(n, 1, NMAX, 1); b.outs = [{ id: R.out, k: String(R.star), n: b.n }];
  const v = calc(b.n); if (!v) { for (const id in C) { const have = maxCover(id, 3, q.raise, q.reserve); if (have < C[id] * b.n) b.short.push({ id, need: C[id] * b.n, have }); } return no('材料不夠：' + b.short.map(s => nm(s.id) + ' ' + s.have + '/' + s.need).join('、') + (can ? '，至多合 ' + can + ' 份' : ''), b); }
  b.uses = flat(v.T); b.ups = v.ops; b.stones = v.c; b.upStones = v.up; if (v.c > stones()) return no('靈石不足（需 ' + v.c + '）' + (b.max ? '，至多合 ' + b.max + ' 份' : ''), b); b.ok = true; b.reason = ''; b.sig = sigOf(b); return b;
}
/** 自動合尋常的東西：ids＝玩家勾選的種類（省略用存著的）。會避開任何一方配方的組合，那些要自己動手 */
function planPlain(kind, g, ids, n, o) {
  const q = optOf(o), b = { act: 'plain', kind, grade: g, to: g + 1, stamp: rev, raise: q.raise, reserve: q.reserve, uses: [], ups: [], outs: [], stones: 0, n: 0, max: 0, odd: false }; if (kind !== 'mat' && kind !== 'pill' || !(g >= 1 && g < TOP)) return no('天品已是最高', b);
  const L = [...new Set(ids || Object.keys(SV.tick))].filter(id => kindOf(id) === kind && gradeOf(id) === g && !barred(id, 'g')), left = {}, tri = []; if (!L.length) return no('先勾選要拿來合的' + NAMES[g] + (kind === 'pill' ? '丹藥' : '材料'), b);
  for (const id of L) left[id] = maxCover(id, 3, q.raise, q.reserve); const want = n === 'max' ? NMAX : int(n, 1, NMAX, 1);
  const next = S => { S = S.filter(id => left[id] > 0).sort((x, y) => left[y] - left[x] || (x < y ? -1 : 1)); for (let i = 0; i < S.length; i++) for (let j = i; j < S.length; j++) for (let k = j; k < S.length; k++) { const t = [S[i], S[j], S[k]], c = {}; for (const x of t) c[x] = (c[x] | 0) + 1; let ok = true; for (const x in c) if (left[x] < c[x]) ok = false; if (!ok) continue; if (recipeOf(t)) { b.odd = true; continue; } return t; } return null; };
  const groups = kind === 'pill' ? [L] : Object.keys(FAMS).map(f => L.filter(id => famOf(id) === f)).concat([L]); for (const S of groups) for (let t; tri.length < want && (t = next(S));) { for (const x of t) left[x]--; tri.push(t); }
  const u = gCost(kind, g), calc = m => { const C = {}, O = {}, T = {}, ops = []; let c = u * m; for (const t of tri.slice(0, m)) { for (const x of t) C[x] = (C[x] | 0) + 1; const p = plainOf(kind, g, t); O[p] = (O[p] | 0) + 1; } for (const id in C) { const v = cover(id, 3, C[id], q.raise, q.reserve); T[id] = v.take; ops.push(...v.ops); c += v.cost; } return { T, O, ops, c }; };
  { let lo = 0, hi = tri.length; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (calc(m).c <= stones()) lo = m; else hi = m - 1; } b.max = lo; } b.n = n === 'max' ? Math.max(1, b.max) : want;
  if (b.n > tri.length) return no(tri.length ? '至多合 ' + tri.length + ' 份' : b.odd ? '這幾份湊在一起另有變化，要自己動手合' : '三' + (kind === 'pill' ? '紋' : '星') + '的不夠三份', b);
  const v = calc(b.n); b.uses = flat(v.T); b.ups = v.ops; b.stones = v.c; for (const id in v.O) b.outs.push({ id, k: '0', n: v.O[id] }); if (v.c > stones()) return no('靈石不足（需 ' + v.c + '）', b); b.ok = true; b.reason = ''; b.sig = sigOf(b); return b;
}
function runPlan(p, o, rid) {
  if (!p.ok) return p; if (o && o.sig && o.sig !== p.sig) return no('行囊有變動，請再看一次'); const T = {}; for (const u of p.uses) add(T, u.id, u.k, u.n); const e = commit(T, p.stones, p.outs); if (e) return no(e);
  return finish({ ok: true, act: p.act, kind: p.kind, id: p.outs[0].id, k: p.outs[0].k, n: p.n, outs: p.outs, uses: p.uses, ups: p.ups, stones: p.stones, recipe: rid || null, name: rid ? RMAP[rid].name : '' }, rid, p.n);
}
const runRecipe = (rid, n, o) => (stale(o) ? no('已經合過了，請再看一次') : runPlan(planRecipe(rid, n, o), o, rid));
const runPlain = (kind, g, ids, n, o) => (stale(o) ? no('已經合過了，請再看一次') : runPlan(planPlain(kind, g, ids, n, o), o, ''));

// ---- 8. 給畫面：配方簿、自動挑三份、現在能升什麼 ----
/** 全部配方。state：'known' 會了、'hint' 只有謎語、'blank' 只有一格空白。沒會的不給材料與成品 */
function book(f) {
  return RECIPES.filter(r => !f || (!f.kind || r.kind === f.kind) && (!f.from || r.from === f.from)).map(r => { const k = known(r.id), o = { id: r.id, kind: r.kind, from: r.from, to: r.to, state: k ? 'known' : r.hint ? 'hint' : 'blank', hint: r.hint, made: SV.book[r.id] | 0 }; if (k) Object.assign(o, { name: r.name, in: r.in.slice(), out: r.out, star: r.star }); return o; });
}
const progress = () => ({ known: RECIPES.filter(r => known(r.id)).length, total: RECIPES.length });
/** 能放進升階的東西：三星（三紋）的一格一格；完美丹另列，auto＝false */
function offers(kind, g) { const o = []; for (const id in TL.state.bag) { if (kindOf(id) !== kind || g && gradeOf(id) !== g || barred(id, 'g')) continue; const M = TL.mix(id); for (const k in M) if (isTop(k)) o.push({ id, k, n: M[k], grade: gradeOf(id), fam: famOf(id), auto: k === '3' }); } return o.sort((a, b) => a.grade - b.grade || (b.auto - a.auto) || b.n - a.n || (a.id < b.id ? -1 : 1)); }
/** 自動挑三份：給了配方就照配方，否則挑最多的那幾種；不動標記與完美。湊不出回傳 null */
function pick(kind, g, rid) {
  if (rid) { if (!known(rid)) return null; const c = {}; for (const id of RMAP[rid].in) { c[id] = (c[id] | 0) + 1; if (barred(id, 'g') || (TL.mix(id)[3] | 0) < c[id]) return null; } return RMAP[rid].in.map(id => ({ id, k: '3' })); }
  const L = offers(kind, g).filter(p => p.auto), o = []; const f = [...L].sort((a, b) => b.n - a.n)[0]; if (!f) return null; L.sort((a, b) => (b.fam === f.fam) - (a.fam === f.fam) || b.n - a.n); for (const p of L) for (let i = 0; i < p.n && o.length < 3; i++) o.push({ id: p.id, k: '3' }); return o.length === 3 ? o : null;
}
/** 現在能升的：quality＝[{ id, kind, to, max, stones }]，grade＝[{ kind, from, to, pieces 三星共幾份, max, recipes 湊得齊的已知配方 }]；靈石不夠的也列，ok 是 false */
function ready() {
  const Q = [], G = []; for (const id in TL.state.bag) { const kind = kindOf(id); if (!kind || barred(id, 'q')) continue; const M = TL.mix(id); for (let s = 0; s < 3; s++) if ((M[s] | 0) >= 3) { const c = qCost(id, s + 1), mx = Math.floor(M[s] / 3); Q.push({ id, kind, to: s + 1, grade: gradeOf(id), can: mx, max: Math.min(mx, Math.floor(stones() / c)), stones: c, ok: stones() >= c }); } }
  for (const kind of ['mat', 'pill']) for (let g = 1; g < TOP; g++) { const n = offers(kind, g).reduce((s, p) => s + (p.auto ? p.n : 0), 0); if (n < 3) continue; const c = gCost(kind, g); G.push({ kind, from: g, to: g + 1, pieces: n, max: Math.min(Math.floor(n / 3), Math.floor(stones() / c)), stones: c, ok: stones() >= c, recipes: RECIPES.filter(r => r.kind === kind && r.from === g && known(r.id) && pick(kind, g, r.id)).map(r => r.id) }); }
  return { quality: Q, grade: G };
}
/** 已知的配方裡，哪些出這個、哪些要這個 */
const usesOf = id => RECIPES.filter(r => known(r.id) && r.in.includes(id)).map(r => r.id), sourcesOf = id => RECIPES.filter(r => known(r.id) && r.out === id).map(r => r.id);
const setKeep = (id, on) => { if (!ITEMS[id] || !kindOf(id)) return false; if (on) SV.keep[id] = 1; else delete SV.keep[id]; changed(); return true; };
const setTick = (id, on) => { if (!GRADE[id]) return false; if (on) SV.tick[id] = 1; else delete SV.tick[id]; changed(); return true; };
const setReserve = n => { SV.reserve = int(n, 0, 999, 0); changed(); return SV.reserve; }, setRaise = on => { SV.raise = !!on; changed(); return SV.raise; };

XX.fuse = { NAMES, FAMS, recipes: RECIPES, rec: id => RMAP[id] || null, kindOf, gradeOf, famOf, barred, qCost, gCost, plainOf, known,
  planQuality, makeQuality, preview, make, planRecipe, runRecipe, planPlain, runPlain, book, progress, offers, pick, ready, usesOf, sourcesOf,
  state: () => SV, stamp: () => rev, isKept: id => !!SV.keep[id], setKeep, isTicked: id => !!SV.tick[id], setTick, setReserve, setRaise, slot, sanitize, load };
