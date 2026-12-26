// 93-d-gear-fuse.js — 三合一：三件同類別、同品階、同品質的裝備合成一件（docs/modules/gearfuse.md）。只有規則，不畫東西。
//   mode 'q' 升品（殘破→…→神話）、'g' 升階（凡→…→天，品質不變）。成不成都還是一件，品質與品階絕不倒退。
//   主件決定造型、名字、淬鍊、器紋、孔與器靈；三件的詞綴混在一起抽一半，再由玩家挑滿格數；五行不同時一樣抽、一樣挑。
//   成敗與抽到什麼，按下去的那一刻就定了，和扣掉的東西一起寫進 town（TL.state.fuse）；重新整理只會回到同一個選擇。
//   XX.gearFuse { MODES, pieces, groups, fill, preview, confirm, pending, choose, chance, pity, stones, setLock, locked, place }
const XX = window.XX, TL = XX && XX.townLife, GG = XX && XX.gearGen; if (!TL || !GG || !TL.gearSpec) return;
const ITEMS = TL.items, PL = XX.player, NG = GG.GRADES.length, NQ = GG.QUALS.length, AF = GG.AFFIXES, has = id => TL.has(id), cp = o => JSON.parse(JSON.stringify(o)), isO = o => !!o && typeof o === 'object' && !Array.isArray(o);
if (Array.isArray(XX.EVENTS)) for (const e of ['gearFused', 'gearFuseDone', 'gearLock']) if (!XX.EVENTS.includes(e)) XX.EVENTS.push(e);
const MODES = { q: '升品', g: '升階' }, catName = c => (GG.UI_CATS.find(x => x[0] === c) || [c, c])[1], CN = ['零', '一', '二', '三', '四'];

// ---- 機會、保底、靈石 ----
const BASE_Q = [.7, .55, .38, .22, .1, .07], BY_G = [1, .9, .78, .64, .5], UP_G = .6;      // BASE_Q 最後一格只給升階用（神話沒有更高的品質）
/** 這一次會成的機會（不含保底），取整數百分點，畫面寫多少就是多少 */
const chance = (mode, g, q) => (mode === 'q' ? q >= NQ - 1 : g >= NG - 1) ? 0 : Math.round(BASE_Q[q] * BY_G[g] * (mode === 'g' ? UP_G : 1) * 100) / 100;
/** 第幾次必成 */
const need = (mode, g, q) => { const p = chance(mode, g, q); return p ? Math.max(2, Math.min(mode === 'q' ? 12 : 14, Math.ceil(1.3 / p))) : 0; };
const ST_Q = [15, 35, 80, 170, 320], stones = (mode, g, q) => Math.round(ST_Q[g] * (mode === 'g' ? 1.2 : 1 + q * .3));

// ---- 存檔 ----
const key = (mode, g, q) => mode + g + q, KEY = /^[qg][0-4][0-5]$/; let seen = null;
function st() {
  const T = TL.state; if (!T) return { pt: {}, n: 0, p: null, back: [] }; if (T === seen && isO(T.fuse)) return T.fuse;
  seen = T; const F = isO(T.fuse) ? T.fuse : (T.fuse = {}), pt = {}; if (isO(F.pt)) for (const k in F.pt) if (KEY.test(k) && F.pt[k] > 0) pt[k] = Math.min(99, F.pt[k] | 0);
  F.pt = pt; F.n = Math.max(0, F.n | 0); F.back = Array.isArray(F.back) ? F.back.filter(isO) : []; F.p = fixP(F.p); return F;
}
/** 等著挑的那一份：壞掉的列去掉；主件認得出來就一定留得住 */
function fixP(p) {
  if (!isO(p) || !isO(p.sp) || !GG.make(p.sp)) return null; const g = p.sp.g | 0;
  p.id = p.id | 0; p.mode = p.mode === 'g' ? 'g' : 'q'; p.ok = !!p.ok; if (!isO(p.was)) p.was = { g, q: p.sp.q | 0 };
  p.dr = (Array.isArray(p.dr) ? p.dr : []).filter(r => Array.isArray(r) && AF[r[0]] && Array.isArray(r[1])); p.sl = Math.min(GG.AFFIX_N[g] || 0, new Set(p.dr.map(r => GG.affKey(r[0]))).size);
  p.er = Array.isArray(p.er) ? p.er.filter((e, i, a) => GG.ELS[e] && a.indexOf(e) === i) : null; p.es = p.er ? Math.min(2, p.es | 0, p.er.length) : 0; if (!p.es) p.er = null; return p;
}
// 靈石由戰鬥模組排進微任務存檔；這裡排在它後面一起落盤，不留「東西扣了、靈石沒扣」的縫
const flush = () => { TL.save(); Promise.resolve().then(() => { try { XX.save.flush(); } catch (e) { XX.logErr('gearFuse.flush', e); } }); };
const say = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } }, no = (reason, code) => ({ ok: false, reason, code: code || '' });
/** 副件拆下來的妖核；妖核模組還沒載入就先寄放著 */
function giveBack() { const F = st(), Y = XX.yaohe; if (!F.back.length || !Y || !Y.give) return 0; const L = F.back.splice(0); for (const c of L) Y.give(c, true); return L.length; }

// ---- 哪些裝備能放 ----
const specOf = id => (ITEMS[id] && ITEMS[id].gen && has(id) > 0 ? TL.gearSpec(id) : null), locked = id => { const s = specOf(id); return !!(s && s.lk); };
function setLock(id, on) { const s = specOf(id); if (!s) return false; if (on === undefined) on = !s.lk; if (on) s.lk = 1; else delete s.lk; TL.save(); XX.emit('gearLock', id, !!on); return !!on; }
const cores = s => (Array.isArray(s.cores) ? s.cores.filter(c => isO(c)) : []);
function why(id) { if (!specOf(id)) return ITEMS[id] && has(id) ? '這件器物沒有品質之分，不能合煉' : '行囊中沒有這件裝備'; return TL.worn(id) ? '穿著' : locked(id) ? '已上鎖' : ''; }
const card = id => { const s = specOf(id), it = ITEMS[id]; return { id, cat: s.cat, g: s.g | 0, q: s.q | 0, up: s.up | 0, name: it.name, plain: it.plain, af: it.af.length, cores: cores(s).length, spirit: !!s.sp, forged: !!s.f, perfect: !!it.perfect, heir: !!it.heir, why: why(id) }; };
/** 行囊裡的裝備；f＝{ cat, g, q, all（連穿著、上鎖的也列，附 why） } */
function pieces(f) { f = f || {}; const o = [], bag = TL.state ? TL.state.bag : {}; for (const id in bag) { const s = specOf(id); if (!s || f.cat && s.cat !== f.cat || f.g != null && s.g !== f.g || f.q != null && s.q !== f.q) continue; const c = card(id); if (f.all || !c.why) o.push(c); } return o; }
const catI = c => GG.UI_CATS.findIndex(x => x[0] === c);
/** 依類別、品階、品質分堆；湊得滿三件的在前 */
function groups(mode) {
  const G = {}; for (const c of pieces()) { const k = c.cat + c.g + c.q; (G[k] = G[k] || { key: k, cat: c.cat, catName: catName(c.cat), g: c.g, q: c.q, ids: [] }).ids.push(c.id); }
  return Object.values(G).map(x => { const t = top(mode, x.g, x.q); return Object.assign(x, { n: x.ids.length, chance: chance(mode, x.g, x.q), pity: pity(mode, x.g, x.q), stones: stones(mode, x.g, x.q), reason: t || (x.ids.length < 3 ? '還差 ' + (3 - x.ids.length) + ' 件' : ''), ok: !t && x.ids.length >= 3 }); }).sort((a, b) => b.ok - a.ok || b.g - a.g || b.q - a.q || catI(a.cat) - catI(b.cat));
}
const realmHi = () => GG.realmCap(PL.tier | 0);
/** 到頂、境界未至；可以就回傳空字串 */
function top(mode, g, q) {
  if (mode === 'q') return q >= NQ - 1 ? '已是神話，品質到頂了' : ''; if (g >= NG - 1) return '已是天品，品階到頂了'; if (g + 1 <= realmHi()) return '';
  let nm = ''; for (let t = 1; t < 12; t++) if (GG.realmCap(t) > g) { const R = XX.realm && XX.realm.realms && XX.realm.realms[t - 1]; nm = R ? R.name : ''; break; } return '境界未至：' + (nm ? '到' + nm + '才升得到' : '還升不到') + GG.GRADES[g + 1].n;
}
const harm = id => { const s = specOf(id), it = ITEMS[id]; return (it.heir ? 1e4 : 0) + (s.sp ? 3e3 : 0) + (it.perfect ? 2e3 : 0) + (s.up | 0) * 100 + cores(s).length * 90 + (s.ln | 0) * 60; };
/** 替主件補上兩件最不可惜的；有強化、妖核、器靈、完美或傳世的不自動放 */
function fill(main) { const s = specOf(main); if (!s) return []; return pieces({ cat: s.cat, g: s.g, q: s.q }).filter(c => c.id !== main && !harm(c.id)).slice(0, 2).map(c => c.id); }

// ---- 保底 ----
const pity = (mode, g, q) => { const n = need(mode, g, q), v = Math.min(Math.max(0, n - 1), st().pt[key(mode, g, q)] | 0); return { v, need: n, left: n ? n - v : 0, sure: n > 0 && v >= n - 1 }; };

// ---- 詞綴與五行的池 ----
/** 三件的詞綴，一條算一份：[編號, [擲出的數值], 第幾件]。副件「完美」多出來的那一條也算；主件的完美留在主件身上，同一種就不再抽 */
function poolOf(sps, g) {
  const o = [], px = AF[sps[0].px] ? GG.affKey(sps[0].px) : ''; sps.forEach((s, j) => { for (const i of GG.fitAf(s)) o.push([i, GG.rollsOf(s, i), j]); if (j && AF[s.px]) o.push([+s.px, Object.keys(AF[s.px][2]).map(() => GG.AR_K / 2), j]); });
  return o.filter(r => GG.affKey(r[0]) !== px && (AF[r[0]][1] !== 'leg' || g >= 3));
}
const drawN = (n, slots) => (slots ? Math.min(n, Math.max(Math.ceil(n / 2), slots + 1)) : 0), mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** 隨機抽一半（進位，至少格數加一）。抽到的種類不夠挑，就拿重複的換一條沒抽到的；池子本身不夠，空的格子另外生一條新的 */
function draw(pool, slots, taken) {
  const n = drawN(pool.length, slots), L = mix(pool.slice()), D = L.splice(0, n), K = r => GG.affKey(r[0]), kinds = () => new Set(D.map(K)).size; if (!slots) return [];
  for (let c = L.findIndex(r => !D.some(d => K(d) === K(r))); c >= 0 && kinds() < slots + 1; c = L.findIndex(r => !D.some(d => K(d) === K(r)))) { let i = D.length - 1; while (i >= 0 && !D.some((d, j) => j !== i && K(d) === K(D[i]))) i--; if (i < 0) break; const t = D[i]; D[i] = L[c]; L[c] = t; }
  for (let k = kinds(); k < slots; k++) { const hv = D.map(K).concat(taken || []), F = AF.map((a, i) => i).filter(i => (AF[i][1] !== 'leg' || slots >= 3) && !hv.includes(GG.affKey(i))); if (!F.length) break; const i = F[Math.floor(Math.random() * F.length)]; D.push([i, Object.keys(AF[i][2]).map(() => Math.floor(Math.random() * GG.AR_K)), -1]); }
  return D.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
}
const elsOf = s => (s.els || []).filter(e => GG.ELS[e]).slice(0, 2);
/** 五行：{ slots 格數, pool 有哪些, n 抽幾種, same 三件一模一樣 } */
function elInfo(sps, g) { const E = sps.map(elsOf), all = [].concat(...E), kind = [...new Set(all)], sl = Math.max(...E.map(e => e.length), GG.NONE_EL[g] === 0 ? 1 : 0, GG.DUAL[g] >= 1 ? 2 : 0), same = E.every(e => e.join() === E[0].join()); return { slots: sl, all, pool: kind, same, n: same ? kind.length : Math.min(kind.length, Math.max(Math.ceil(all.length / 2), sl + 1)) }; }
function drawEls(I) {
  const fresh = L => { const F = GG.EL_IDS.filter(e => !L.includes(e)); L.push(F[Math.floor(Math.random() * F.length)]); return L; };
  if (I.same) { const L = I.pool.slice(); while (L.length < I.slots) fresh(L); return { set: L }; }
  const L = [...new Set(mix(I.all.slice()))].slice(0, I.n); while (L.length < I.slots) fresh(L); return I.slots === 1 && L.length === 1 ? { set: L } : { er: L, es: I.slots };
}

// ---- 給畫面看的詞綴 ----
/** 這條詞綴放在 sp 上是多少：借 make 算，和裝備頁同一套數字 */
function lines(sp, r) { const t = GG.make({ cat: sp.cat, b: sp.b, g: sp.g, q: sp.q, ln: sp.ln, f: sp.f, els: [], af: [r[0]], ar: { [r[0]]: r[1] }, seed: 1, so: 0 }), n = AF[r[0]][0].replace(/的$/, ''); return t.lines.filter(l => l.n === n).map(l => ({ m: l.m, v: l.v, lo: l.lo, hi: l.hi })); }
/** 同一種的排在一起並標出最好的一條（top）；group 相同的只能挑一條 */
function rows(sp, L) { const o = L.map((r, i) => ({ i, af: r[0], name: AF[r[0]][0].replace(/的$/, ''), group: GG.affKey(r[0]), leg: AF[r[0]][1] === 'leg', from: r[2], fresh: r[2] < 0, f: r[1].reduce((a, b) => a + b, 0) / r[1].length / GG.AR_K, lines: lines(sp, r) })); for (const x of o) { const S = o.filter(y => y.af === x.af); x.same = S.length; x.top = S.every(y => y.f < x.f || y.f === x.f && y.i >= x.i); } return o; }

// ---- 試算 ----
function warns(ids) {
  const W = [], add = (id, k, t) => W.push({ id, k, main: id === ids[0], text: t });
  ids.forEach((id, j) => { const s = specOf(id), it = ITEMS[id]; if (!s) return; const n = it.plain;
    if (!j) { if (it.heir) add(id, 'heir', '主件「' + n + '」是傳世器：天生的詞綴會和另外兩件的混在一起重抽。'); return; }
    if (it.heir) add(id, 'heir', '「' + n + '」是傳世器，會被用掉（之後才可能再遇到）。'); if ((s.up | 0) > 0) add(id, 'up', '「' + n + '」淬鍊到 +' + s.up + '，會被用掉。');
    if (s.sp) add(id, 'spirit', '「' + n + '」的器靈「' + s.sp.n + '」會散去。'); if (it.perfect) add(id, 'perfect', '「' + n + '」是完美之作，會被用掉。'); else if (s.ln) add(id, 'lines', '「' + n + '」有器紋' + CN[Math.min(3, s.ln | 0)] + '道，會被用掉。');
    if (cores(s).length) add(id, 'cores', '「' + n + '」上的 ' + cores(s).length + ' 顆妖核會退還給你。'); });
  return W;
}
/** sel＝{ mode, main, others: [id, id] }。什麼都不改；少放幾件也能叫，reason 說差什麼 */
function preview(sel) {
  sel = sel || {}; const mode = sel.mode === 'g' ? 'g' : 'q', ids = [sel.main].concat(sel.others || []).filter(Boolean), s = specOf(sel.main), P = st().p; if (!s) return no(sel.main ? why(sel.main) || '行囊中沒有這件裝備' : '先選主件', 'main');
  const g = s.g | 0, q = s.q | 0, sps = ids.map(specOf), c = chance(mode, g, q), pt = pity(mode, g, q), fee = stones(mode, g, q), to = { g: g + (mode === 'g' ? 1 : 0), q: q + (mode === 'q' ? 1 : 0) }, t = top(mode, g, q); let r = '', code = '';
  const bad = (c2, tx) => { if (!r) { r = tx; code = c2; } }; if (P) bad('pending', '上一件還沒選完詞綴'); if (t) bad('top', t); if (new Set(ids).size !== ids.length) bad('dup', '同一件不能放兩次');
  for (const id of ids) { const w = why(id); if (w) bad('piece', (ITEMS[id] ? '「' + (ITEMS[id].plain || ITEMS[id].name) + '」' : '') + w); }
  sps.forEach(x => { if (!x) return; if (x.cat !== s.cat) bad('cat', '三件要同一類：都要是' + catName(s.cat)); else if ((x.g | 0) !== g) bad('grade', '三件的品階要一樣：都要是' + GG.GRADES[g].n); else if ((x.q | 0) !== q) bad('qual', '三件的品質要一樣：都要是' + GG.QUALS[q].n); });
  if (ids.length !== 3) bad('count', ids.length > 3 ? '一次只能放三件' : '還差 ' + (3 - ids.length) + ' 件'); if ((PL.stones | 0) < fee) bad('stones', '靈石不足（需 ' + fee + '，現有 ' + (PL.stones | 0) + '）');
  const good = sps.filter(x => x && x.cat === s.cat && (x.g | 0) === g && (x.q | 0) === q), side = k => { const sp = Object.assign(cp(s), k ? to : {}), sl = GG.AFFIX_N[sp.g], pool = poolOf(good, sp.g), E = elInfo(good, sp.g), kinds = new Set(pool.map(x => GG.affKey(x[0]))).size; return { g: sp.g, q: sp.q, slots: sl, pool: rows(sp, pool), draw: drawN(pool.length, sl), fresh: Math.max(0, sl - kinds), els: { slots: E.slots, pool: E.pool, draw: E.n, same: E.same } }; };
  const it = ITEMS[sel.main], one = XX.gearRefine && XX.gearRefine.cost ? XX.gearRefine.cost.ascend(s) : null;
  return { ok: !r, reason: r, code, mode, modeName: MODES[mode], main: sel.main, others: ids.slice(1), cat: s.cat, catName: catName(s.cat), g, q, to: t ? null : to, toName: t ? '' : mode === 'q' ? GG.QUALS[to.q].n : GG.GRADES[to.g].n, chance: c, rate: pt.sure ? 1 : c, pity: pt, stones: fee, warns: warns(ids),
    keep: { name: it.plain, up: s.up | 0, lines: s.ln | 0, sockets: it.sockets | 0, cores: cores(s).length, spirit: s.sp ? s.sp.n : '', perfect: !!it.perfect }, win: t ? null : side(true), lose: side(false), single: mode === 'g' && one ? { stones: one.stones, mats: one.mats } : null };
}

// ---- 合 ----
/** 只擲一次。扣料、結果、抽到的詞綴同一刻存好；沒有可挑的就直接完成（done＋uid），否則等 choose() */
function confirm(sel) {
  const v = preview(sel); if (!v.ok) { say(v.reason); return v; } const F = st(), T = TL.state, { mode, g, q } = v, ids = [v.main].concat(v.others), sps = ids.map(id => cp(TL.gearSpec(id))), k = key(mode, g, q), ok = v.pity.sure || Math.random() < v.chance;
  const sp = cp(sps[0]); if (ok) { sp.g = v.to.g; sp.q = v.to.q; } if (ok) delete F.pt[k]; else F.pt[k] = v.pity.v + 1;
  const sl = GG.AFFIX_N[sp.g], dr = draw(poolOf(sps, sp.g), sl, AF[sp.px] ? [GG.affKey(sp.px)] : []), E = drawEls(elInfo(sps, sp.g)); if (E.set) sp.els = E.set;
  XX.combat.addStones(-v.stones);
  for (let j = 0; j < 3; j++) { const id = ids[j], s = sps[j]; if (j) { for (const c of cores(s)) F.back.push(c); if (GG.BASES[s.cat][s.b].heir) delete T.heir[s.cat + '.' + s.b]; } delete T.bag[id]; delete T.vr[id]; delete T.gx[id]; delete ITEMS[id]; }
  F.p = fixP({ id: ++F.n, mode, ok, was: { g, q }, sp, dr, sl, er: E.er || null, es: E.es || 0 }); const back = giveBack(); flush();
  for (const id of ids) XX.emit('bagChanged', id, 0); try { XX.craft.addXp('forging', 10 + g * 6 + q * 3, true); } catch (e) { /* craft */ }
  const out = { ok: true, success: ok, mode, g: sp.g, q: sp.q, was: { g, q }, cores: back, stones: v.stones, pity: pity(mode, g, q), done: false }; XX.emit('gearFused', out);
  if (F.p.dr.length <= 1 && !F.p.er) { const r = choose({ af: F.p.dr.map((x, i) => i) }); out.done = r.ok; out.uid = r.uid; } return out;
}
/** 等著挑的那一份；沒有就是 null */
function pending() { const p = st().p; if (!p) return null; const B = GG.BASES[p.sp.cat][p.sp.b]; return { id: p.id, mode: p.mode, modeName: MODES[p.mode], success: p.ok, was: Object.assign({}, p.was), g: p.sp.g, q: p.sp.q, cat: p.sp.cat, catName: catName(p.sp.cat), base: B.n, spec: cp(p.sp), pick: p.sl, rows: rows(p.sp, p.dr), els: p.er ? { pick: p.es, list: p.er.slice() } : null }; }
/** 選了這些會是什麼樣（ITEMS 那種物件），給畫面即時比較；沒選齊也能看 */
function build(p, c) { const sp = cp(p.sp), L = (c.af || []).map(i => p.dr[i]).filter(Boolean); sp.af = L.map(r => r[0]); sp.ar = {}; for (const r of L) sp.ar[r[0]] = r[1].slice(); if (p.er) sp.els = (c.els || []).filter(e => p.er.includes(e)).slice(0, 2); if (!L.length) delete sp.ar; sp.fz = (sp.fz | 0) + 1; delete sp.lk; return sp; }
/** c＝{ af: [列的 i…], els: [先後有別，第一個決定套裝], id（選填，對不上就不收） } */
function choose(c) {
  const F = st(), p = F.p; c = c || {}; if (!p) return no('沒有等著挑的裝備', 'none'); if (c.id != null && c.id !== p.id) return no('這一件已經選過了', 'old');
  const A = Array.isArray(c.af) ? c.af : [], E = Array.isArray(c.els) ? c.els : []; if (A.some(i => !Number.isInteger(i) || !p.dr[i]) || new Set(A).size !== A.length) return no('沒有這條詞綴', 'af');
  if (A.length !== p.sl) return no('要選 ' + p.sl + ' 條詞綴（已選 ' + A.length + '）', 'af'); if (new Set(A.map(i => GG.affKey(p.dr[i][0]))).size !== A.length) return no('同一類的詞綴只能留一條', 'group');
  if (p.er && (E.length !== p.es || new Set(E).size !== E.length || E.some(e => !p.er.includes(e)))) return no('要選 ' + p.es + ' 種五行', 'els');
  const sp = build(p, c); F.p = null; const uid = TL.giveGear(sp); if (!uid) { F.p = p; return no('沒有成形，再試一次', 'gen'); } flush();
  const out = { ok: true, uid, success: p.ok, mode: p.mode, was: p.was, g: sp.g, q: sp.q, name: ITEMS[uid].name }; XX.emit('gearFuseDone', out); return out;
}
/** 替還沒主意的人先勾好：每一類最好的一條，由上往下補滿；玩家可以改 */
function suggest() { const p = st().p; if (!p) return null; const R = rows(p.sp, p.dr).sort((a, b) => b.leg - a.leg || b.f - a.f), o = [], g = new Set(); for (const r of R) if (o.length < p.sl && !g.has(r.group)) { g.add(r.group); o.push(r.i); } const own = elsOf(p.sp); return { af: o, els: p.er ? own.filter(e => p.er.includes(e)).concat(p.er.filter(e => !own.includes(e))).slice(0, p.es) : [] }; }
const look = c => { const p = st().p; return p ? GG.make(Object.assign(build(p, c || {}), { raw: 1 })) : null; };
XX.onReady(() => { if (st().back.length && giveBack()) flush(); }, 'gearFuse.back');

XX.gearFuse = { MODES, pieces, groups, fill, preview, confirm, pending, choose, suggest, look, chance, pity, stones, need, setLock, locked, top, drawN, place: () => (XX.craft && XX.craft.gear ? XX.craft.gear.here() : null), _pool: poolOf, _draw: draw };
