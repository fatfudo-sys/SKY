// src/xx/53-ren.js — 人情的底：一個人只有一個「親密度」（0–120）。說明：docs/modules/ren.md
//   以前分在三本帳（人物交情、道侶情誼、青梅竹馬），現在都從這裡讀、從這裡加。舊帳只讀不寫，原樣留在存檔裡。
//   1–100 是交情；滿 100 停住，定下關係（道侶、師父……）才到 101；101 以後靠「同心事」，三件一級，到 120。
//   XX.ren { get, act, story, set, stage, gate, pass, tie, bump, left, key, name, rec, state … }   存檔鍵 ren
const XX = window.XX; if (!XX || !XX.save) return;
const tryq = (f, d) => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } }, isO = o => !!o && typeof o === 'object' && !Array.isArray(o), clamp = (v, a, b) => v < a ? a : v > b ? b : v, r1 = v => Math.round(v * 10) / 10;
const MAX = 120, FULL = 100, GATES = [40, 60, 80], STORY = 35, DAY = 15, DAYG = 5, DAYBAD = 5, GIFTERS = 3, BACKUP = '.pre-ren';
for (const e of ['renChange', 'renStage', 'renGate', 'renTie']) if (Array.isArray(XX.EVENTS) && !XX.EVENTS.includes(e)) XX.EVENTS.push(e);

// =====================================================================================================
// 1. 名字。對外一律用名字；道侶人選的代號（lin…）與青梅竹馬的姓名都認得。青梅竹馬存成 bond；主角是孩子時另存 bond.k
// =====================================================================================================
const WHO = () => tryq(() => XX.romance.who, {}), kid = () => !!XX.romance && !XX.romance.heroOk();
const MASTER = { branch_yunlan: '雲嵐真人', branch_xuanshuang: '玄霜仙子', branch_chiyang: '赤陽長老' };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const ALIAS = { 迎客阿貴: '阿貴' };      // 對話上的稱呼和喜好表不同的人
function key(n) { if (!n) return ''; if (own(ALIAS, n)) return ALIAS[n]; if (n === 'bond' || n === 'bondf' || n === 'bond.k' || n === tryq(() => XX.bond.name(), '')) return kid() ? 'bond.k' : 'bond'; const w = WHO(); return own(w, n) && w[n].name ? w[n].name : String(n); }
const idOf = k => { if (k === 'bond' || k === 'bond.k') return 'bond'; const w = WHO(); for (const i in w) if (w[i].name === k && w[i].love) return i; return null; };
const name = k => k === 'bond' || k === 'bond.k' ? tryq(() => XX.bond.name(), '青梅竹馬') : k;

// =====================================================================================================
// 2. 存檔與舊檔轉換。p：見過的人 { a 親密度, g 過了幾道心事門, k 這一道門以來做過的事, ty 關係, t 同心事零頭, l 上次送的, kn 知道的喜好, w 送錯過, q 照舊條件可結, od 轉換時已到的心事, st 共鳴與道侶照舊相加, sp 等門開的劇情分 }
// =====================================================================================================
let st = null, from = null;
const num = v => clamp(Math.floor(+v || 0), 0, 100), lvOf = x => clamp(1 + Math.floor((x | 0) / 3), 1, 10);
const old = () => { const S = k => { const v = XX.save.get(k, null); return isO(v) ? v : {}; }, f = S('ch2').flags, sg = isO(f) && isO(f.saga) && isO(f.saga.bond) ? f.saga.bond : {}, dv = S('daolv'), b = S('bond'), c1 = S('ch1'), sf = S('shifu'); return { sg, dv, c: isO(dv.c) ? dv.c : {}, b, kid: isO(b.kid) ? b.kid : null, master: MASTER[c1.master] || null, tea: !!sf.tea }; };
/** 舊帳一筆一列：[哪一本的哪一筆, 記在誰身上, 數字]。主角是孩子時不讀的那兩本不在裡面 */
function entries(O) {
  const o = [], up = (s, k, v) => o.push([s, k, v]), bn = O.b.sur && O.b.giv ? O.b.sur + O.b.giv : '';
  for (const n in O.sg) up(n === bn ? kid() ? 'Sk' : 'S' : 's' + n, n === bn ? (kid() ? 'bond.k' : 'bond') : n, num(O.sg[n])); const w = WHO();
  if (!kid()) { for (const i in O.c) if (isO(O.c[i]) && w[i]) up('c' + i, i === 'bond' ? 'bond' : w[i].name, num(O.c[i].aff)); up('b', 'bond', num(O.b.aff)); }      // 主角是孩子：情緣那兩本停用，不讀也不刪
  if (O.kid) up('k', 'bond.k', num(O.kid.aff)); return o;
}
const ledgers = O => { const m = {}; for (const [, k, v] of entries(O)) if (v > 0) m[k] = Math.max(m[k] || 0, v); return m; };
/** 舊帳比上次看到的多＝舊版玩過。只有多出來的那一筆才取較大值；沒動過的不碰（和離、送錯禮扣掉的不會被舊帳補回來） */
function reread(O) {
  const L = isO(st.L) ? st.L : {}; for (const [s, k, v] of entries(O)) { if (v > (L[s] || 0)) { const r = st.p[k] || (st.p[k] = { a: 0, g: 0 }); if (v > r.a) { r.a = v; r.g = Math.max(r.g, passed(v)); } } if (v) L[s] = v; else delete L[s]; } st.L = L;
}
const blank = () => ({ v: 1, p: {}, L: {}, d: {}, sch: [] });
const passed = a => GATES.filter(g => a > g).length;
function convert() {
  const O = old(), s = blank(), m = ledgers(O), w = WHO(); for (const k in m) s.p[k] = { a: m[k], g: passed(m[k]) };
  const P = k => s.p[k] || (s.p[k] = { a: 0, g: 0 });
  for (const i in O.c) { const c = O.c[i]; if (kid() || !isO(c) || !w[i] || !w[i].love || i === 'bond') continue; const r = P(w[i].name), aff = num(c.aff); r.od = Math.min(3, Math.floor(aff / 20)); if (aff >= 80) r.q = 1; if (!r.a && !r.od) delete s.p[w[i].name]; }
  const pt = O.dv.partner, PK = { lin: 1, su: 1, bai: 1, fang: 1 };
  if (!kid() && pt && w[pt] && w[pt].love) { const k = pt === 'bond' ? 'bond' : w[pt].name, r = P(k); if (PK[pt] && num(O.sg[k]) >= 45) r.st = 1; }
  for (const f of tryq(() => Object.keys(XX.save.get('player', {}).learned || {}), [])) { const t = f.slice(0, 2); if (!s.sch.includes(t)) s.sch.push(t); }
  for (const [n, , v] of entries(O)) if (v) s.L[n] = v; return s;
}
/** 關係跟著別的模組走：道侶（daolv）、師父（shifu）、青梅竹馬的回答（bond）。只補不扣 */
function follow() {
  const O = old(), p = st.p, P = k => p[k] || (p[k] = { a: 0, g: 0 }), pt = O.dv.partner, w = WHO(), pk = !kid() && pt && w[pt] && w[pt].love ? pt === 'bond' ? 'bond' : w[pt].name : null;
  for (const k in p) if (p[k].ty === '侶' && k !== pk) { if (kid()) { st.kept = st.kept || {}; if (!st.kept[k]) st.kept[k] = Object.assign({}, p[k]); } delete p[k].ty; p[k].a = Math.min(p[k].a, kid() ? FULL : 70); }
  if (kid() && p.bond) { st.kept = st.kept || {}; if (!st.kept.bond) st.kept.bond = Object.assign({}, p.bond); delete p.bond; if (st.L) delete st.L.S; }
  if (pk) {      // bx：上次看到的舊羈絆。沒變就不再照它補，扣掉的才算數；變多了（舊版玩過）才取較大值
    const r = P(pk), x = O.dv.bxp | 0, b = st.bx, up = !b || b.k !== pk || x > b.x; if (r.ty !== '侶' || up && r.a < FULL + lvOf(x)) { r.a = Math.max(r.a, FULL + lvOf(x)); r.t = x % 3; } r.ty = '侶'; r.g = 3; delete r.dv; st.bx = { k: pk, x };
  }
  if (!kid() && O.b.choice === 'yes' && !pk) { const r = P('bond'); if (!r.dv && r.a < 101) { r.a = 101; r.g = 3; } }
  for (const k of Object.values(MASTER)) if (p[k] && p[k].ty === '師' && (k !== O.master || !O.tea)) { delete p[k].ty; p[k].a = Math.min(p[k].a, FULL); }
  if (O.master) { const r = P(O.master); r.g = 3; r.a = Math.max(r.a, O.tea ? 101 : FULL); if (O.tea) r.ty = '師'; }
}
/** 只在轉換的那一次寫：後來又匯入一份舊檔，留的就是那一份 */
function backup() { try { const k = XX.save.key + BACKUP; localStorage.setItem(k, JSON.stringify(XX.save.data)); } catch (e) { /* 空間不夠就算了：舊帳本來就還在存檔裡 */ } }
function load() {
  const raw = XX.save.get('ren', null), O = old(), busy = Object.keys(O.sg).length || Object.keys(O.c).length || O.b.aff || O.kid || O.master;
  if (isO(raw) && raw.v && isO(raw.p)) { st = raw; for (const k in st.p) { const r = st.p[k]; if (!isO(r)) { delete st.p[k]; continue; } r.a = clamp(r1(+r.a || 0), 0, MAX); r.g = clamp(r.g | 0, 0, 3); } if (!isO(st.d)) st.d = {}; if (!Array.isArray(st.sch)) st.sch = []; }
  else { if (busy) backup(); st = convert(); }
  reread(O); follow(); const m = ledgers(O); for (const k in m) if (!isO(raw) && !(st.p[k] && st.p[k].a >= m[k])) XX.logErr && XX.logErr('ren.convert', new Error(k)); save(); return st;
}
const save = () => { try { XX.save.set('ren', st); from = XX.save.data; } catch (e) { /* storage */ } };
const Z = () => (st && from === XX.save.data ? st : load());
const rec = (n, make) => { const p = Z().p, k = key(n); return p[k] || (make ? p[k] = { a: 0, g: 0 } : null); };
const get = n => { const r = rec(n); return r ? Math.floor(r.a + 1e-6) : 0; };
function sync() { Z(); const a = JSON.stringify([st.p, st.bx]); follow(); if (JSON.stringify([st.p, st.bx]) !== a) { save(); fresh(); } }
/** 新版自己替舊羈絆加了一（99-daolv.js）：記下來，別當成舊版玩過 */
const sawBxp = x => { if (Z().bx) { st.bx.x = x | 0; save(); } };
const fresh = () => tryq(() => XX.combat.recalc());
function reset() { st = blank(); save(); }

// =====================================================================================================
// 3. 階段、心事門
// =====================================================================================================
const STAGE = [[120, '不負'], [111, '同心'], [106, '相知'], [101, '初定'], [100, '圓滿'], [80, '莫逆'], [60, '知己'], [40, '熟稔'], [20, '相識'], [1, '點頭之交'], [0, '初識']];
const stage = v => STAGE.find(s => v >= s[0])[1];
let HEART = () => true, WAYS = () => 1;      // 由道侶與人緣冊接上：這一段心事聽過沒有、和這個人有幾種事可做
/** 停在門前時回傳 { i 第幾道, heart 還沒聽心事, ways 還差幾種不同的事 }；沒有停住就是 null */
function gate(n) {
  const r = rec(n), k = key(n); if (!r || r.g > 2 || r.a < GATES[r.g] || r.ty || /^bond/.test(k)) return null; const i = r.g, heart = !tryq(() => HEART(k, i), true), ways = i ? Math.max(0, Math.min(2, 1 + tryq(() => WAYS(k), 0)) - (r.k || []).length) : 0;
  return heart || ways ? { i, heart, ways } : null;
}
function pass(n) { const r = rec(n); let b = false; while (r && r.g < 3 && r.a >= GATES[r.g] && !gate(n)) { r.g++; delete r.k; b = true; if (r.sp) { const v = r.sp; delete r.sp; grow(key(n), r, v); } } if (b) save(); return b; }
/** 真的把分數放上去：停在心事門、停在 100 */
function grow(k, r, v) {
  const a = r.a, s0 = stage(Math.floor(a)); if (v > 0 && a >= 101) return 0;
  while (r.g < 3 && r.a >= GATES[r.g] && !gate(k)) { r.g++; delete r.k; }
  const top = r.g < 3 && !/^bond/.test(k) ? Math.max(a, GATES[r.g]) : Math.max(a, FULL);
  r.a = r1(clamp(a + v, v < 0 && a >= 101 ? 101 : 0, top)); const d = r1(r.a - a), s1 = stage(Math.floor(r.a));
  while (r.g < 3 && r.a >= GATES[r.g] && !gate(k)) { r.g++; delete r.k; }
  if (d) { XX.emit && XX.emit('renChange', name(k), get(k), d); if (d > 0 && s0 !== s1 && s0 !== '初識') { tryq(() => XX.ui.toast('與' + name(k) + '的情誼更進一步：' + s1)); XX.emit && XX.emit('renStage', name(k), s1); XX.emit && XX.emit('sagaBond', name(k), get(k)); } if ((a < 45) !== (r.a < 45) || (a < 75) !== (r.a < 75)) fresh(); }
  if (gate(k) && r.gs !== r.g) { r.gs = r.g; tryq(() => XX.ui.toast(name(k) + '似乎有話想對你說')); XX.emit && XX.emit('renGate', name(k), r.g); }
  return d;
}

// =====================================================================================================
// 4. 加分。一天照真實日算（XX.today），每人 15 分全額、之後四分之一；送禮聊天買賣合計最多 5
// =====================================================================================================
//   v 基本分、n 一天幾次全額、more 超過之後的比例、s 算在送禮聊天的 5 分裡、k 算一種「一起做過的事」、h 算一件同心事、grp 共用次數
const KIND = {
  chat: { v: 1, n: 2, s: 1 }, trade: { v: 1, n: 1, s: 1 }, gift: { v: 1, n: 2, s: 1 },
  errand: { v: 5, n: 1, more: .25, k: 1 }, help: { v: 1, n: 2, k: 1 }, meal: { v: 4, n: 1, more: .25, k: 1, h: 1, grp: 'meal' }, tea: { v: 4, n: 1, more: .25, k: 1, h: 1, grp: 'meal' }, feast: { v: 4, n: 1, more: .25, k: 1, h: 1, grp: 'meal' },
  duel: { v: 1, n: 1, k: 1, grp: 'play' }, contest: { v: 1, n: 1, k: 1, grp: 'play' }, game: { v: 1, n: 1, k: 1, grp: 'play' }, pal: { v: 2, n: 1, k: 1 }, teach: { v: 2, n: 1, k: 1 }, war: { v: 4, n: 1, k: 1, h: 1 }, with: { v: 2, n: 1, k: 1 }, dual: { v: 0, n: 2, k: 1, h: 1 }
};
const dayNo = () => tryq(() => XX.today.day(), 0) || (d => d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate())(new Date());
function D() { const s = Z(), k = dayNo(); if (s.d.n !== k) s.d = { n: k, p: {}, g: [] }; return s.d; }
const dp = n => { const d = D(), k = key(n); return d.p[k] || (d.p[k] = {}); }, seen = n => tryq(() => Z().d.n === dayNo() && Z().d.p[key(n)], null) || {};
const SLOW = [1, .8, .6, .5, .5], slow = a => SLOW[GATES.filter(g => a >= g).length];
/** 一起做了一件事。v 省略就用表上的基本分。回傳真的加了多少 */
function act(n, kind, v, o) {
  const K = KIND[kind]; if (!n || !K) return 0; const k = key(n), r = rec(n, 1), t = dp(n), c = K.grp || kind, used = t[c] | 0; t[c] = used + 1;
  if (K.k && !(r.k || []).includes(kind) && r.g > 0 && r.g < 3) (r.k = r.k || []).push(kind); if (K.h) bump(n);
  let x = v == null ? K.v : v; if (used >= K.n) x *= K.more || 0; if (o && o.half) x *= .5;
  if (kind === 'gift' && x > 0) { const g = D().g; if (!g.includes(k)) g.push(k); if (g.indexOf(k) >= GIFTERS) x *= .25; }
  if (K.s) x = Math.min(x, Math.max(0, DAYG - (t.s || 0))); if (x > 0) { const room = Math.max(0, DAY - (t.v || 0)), f = Math.min(x, room); x = f + (x - f) * .25; if (K.s) t.s = r1((t.s || 0) + x); t.v = r1((t.v || 0) + x); }
  const g = x > 0 ? grow(k, r, r1(x * slow(r.a))) : (pass(n), 0); save(); return g;
}
/** 給人看的那一句：不寫小數。數字照算，滿一分才寫幾分 */
const say = v => !v ? '' : Math.abs(v) < 1 ? '親密度略' + (v > 0 ? '增' : '減') : '親密度 ' + (v > 0 ? '+' : '−') + Math.round(Math.abs(v));
/** 送錯、說錯。不打折；一天最多扣 5；101 以後最低到 101 */
function bad(n, v) { const r = rec(n, 1), t = dp(n), x = Math.min(Math.abs(v), Math.max(0, DAYBAD - (t.b || 0))); t.b = (t.b || 0) + x; const d = x ? grow(key(n), r, -x) : 0; save(); return d; }
// 劇情給的分：每人所有劇情加起來最多 35，照比例縮。走到心事門時先存著，門開了再給
const TOT = {}; let WALK = () => ({}), W = null, Wn = -1;
function total(k) { if (TOT[k]) return TOT[k]; const q = tryq(WALK, {}); if (q.n !== Wn) { Wn = q.n; W = q.t || {}; } return (W && W[k]) || 0; }
const scale = (n, v) => { const t = total(key(n)); return v > 0 && t > STORY ? Math.max(.1, r1(v * STORY / t)) : v; };
function story(n, v) { if (!n || !v) return 0; if (v < 0) return bad(n, v); const k = key(n), r = rec(n, 1), x = scale(n, v), d = grow(k, r, x), rest = r1(x - d); if (rest > 0 && r.a < FULL && gate(k)) r.sp = r1((r.sp || 0) + rest); save(); return x; }
/** 同心事：三件一級，每人每天最多算兩件 */
function bump(n) { const r = rec(n); if (!r || r.a < 101) return false; const t = dp(n); if ((t.h | 0) >= 2) return false; t.h = (t.h | 0) + 1; r.t = (r.t | 0) + 1; if (r.t >= 3) { r.t = 0; if (r.a < MAX) { r.a = Math.floor(r.a) + 1; XX.emit && XX.emit('renChange', name(key(n)), r.a, 1); fresh(); } } save(); return true; }
/** 定下關係（ty：侶、師、同、友、宗、長），或解除（tie(n, null, 70)） */
function tie(n, ty, a) { const r = rec(n, 1); if (ty) { r.ty = ty; r.a = Math.max(r.a, 101); r.g = 3; r.t = 0; } else { delete r.ty; delete r.q; if (a != null) r.a = a; } save(); fresh(); XX.emit && XX.emit('renTie', name(key(n)), ty || ''); return r; }
/** 今天還能好好相處多少：給人卡上的那一句用 */
const left = n => Math.max(0, r1(DAY - (seen(n).v || 0))), spare = (n, kind) => { const K = KIND[kind]; return Math.max(0, K.n - (seen(n)[K.grp || kind] | 0)); };

XX.on && XX.on('saveModeChanged', () => { st = null; }); XX.on && XX.on('heroCommit', () => { if (st) sync(); });
XX.ren = {
  MAX, FULL, GATES, STAGE, KIND, GIFTERS, key, name, idOf, get, rec, act, bad, story, scale, total, gate, pass, bump, tie, stage, say, left, spare, seen, sync, sawBxp, save, reset, dayNo, kid,
  cap: n => Math.min(FULL, get(n)), ty: n => (rec(n) || {}).ty || '', tot: (k, v) => { TOT[k] = v; }, walk: f => { WALK = f; Wn = -1; }, hooks: o => { if (o.heart) HEART = o.heart; if (o.ways) WAYS = o.ways; }, reload: () => load(), get state() { return Z(); }
};
