// 99-zr-ren-3-gift.js — 人情（三）：送禮、一起做他喜歡的事（心事門）、記得的喜好，以及替所有人的對話加上「送禮」。說明：docs/modules/ren.md
//   XX.renPeople { rows(名字, 返回), gift(名字, 返回), together(名字, 返回), heard(key, i), known(名字), lineOf(名字) }
//   加減分都在 53-ren.js；喜好在 99-zr-ren-1-data.js／99-zr-ren-2-folk.js。約會（下一批）從 together 接手
const XX = window.XX, L = XX && XX.renLikes, R = XX && XX.ren, TL = XX && XX.townLife; if (!L || !R || !TL) return;
const tryq = (f, d) => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } }, pick = a => a[Math.random() * a.length | 0], ITEMS = TL.items, iname = i => (ITEMS[i] || {}).name || i;
const PAGE = 7, WORTH = 400;      // 一頁幾樣；值這麼多文以上的先問一次
const LAB = { love: '愛', like: '喜', bad: '不喜', worst: '很討厭' }, ORDER = { love: 0, like: 1, q: 2, '': 3, bad: 4, worst: 5 }, GIVE = { love: 4, like: 3, '': 1 }, TAKE = { bad: 3, worst: 5 };
const PE = n => XX.people && XX.people.of(n), look = n => tryq(() => PE(n).look, '') || tryq(() => XX.saga.dsl.look[n][1], '') || tryq(() => XX.world.town.npcs.find(r => r.name === n).look, '') || '';
const she = n => R.idOf(R.key(n)) === 'bond' ? !!tryq(() => XX.bond.female(), false) : /woman|girl|crone/.test(String(look(n))) || /[娘嬸嫂婆妞]|姑娘|仙子/.test(n) || !!(L.SHE && L.SHE.has(n));
const voice = n => { const q = L.of(n); return L.voice[(q && q.v) || 'w'] || L.voice.w; }, sayOf = (n, k, i) => { const q = L.of(n), m = q && q.say, o = m || L.OWN[shown(n)]; if (o && o[k] && (m || k !== 'like' || o.quiet || q.own.includes(i))) return o[k];      // 名冊併進來的喜好不在表上，自己的話不一定配得上，改用口吻
  const v = voice(n)[k]; return Array.isArray(v) ? pick(v) : v || '「……」'; };
const fill = (n, t) => { const p = she(n) ? '她' : '他'; let s = String(t).split('{彼}').join(p).split('{T}').join(p); return XX.hero && XX.hero.fmt ? XX.hero.fmt(s) : s; };
const shown = k => R.name(R.key(k)), sect = n => tryq(() => XX.people.titleOf(n), '') || tryq(() => XX.saga.dsl.look[n][0], '') || '';
const titleOf = n => { const k = R.key(n); return (/^bond/.test(k) ? R.kid() ? '玩伴' : '青梅竹馬' : sect(shown(n))) + '・' + R.stage(R.get(n)) + ' ' + R.get(n); };
const D = (n, text, choices, why) => ({ id: 'ren', seal: shown(n)[0], name: shown(n), title: titleOf(n), text: fill(shown(n), text), choices, why });
const bye = { label: '告辭', leave: true, act: () => null }, go = (label, act, o) => Object.assign({ label, act }, o);

// =====================================================================================================
// 1. 知道多少。20 以後看得到全部喜歡，40 以後看得到不喜歡；之前靠聊天（五次）與送過的東西
// =====================================================================================================
function known(n) {
  const q = L.of(n), r = R.rec(n) || {}, a = R.get(n); if (!q) return { like: {}, bad: {}, all: false }; const like = {}, bad = {}, kn = r.kn || [], w = r.w || [];
  q.love.forEach((i, j) => { if (a >= 20 || kn.includes(i) || !j && (r.c | 0) >= 5) like[i] = 'love'; }); q.like.forEach((i, j) => { if (a >= 20 || kn.includes(i) || !j && !q.love.length && (r.c | 0) >= 5) like[i] = 'like'; });
  for (const i of q.bad) if (a >= 40 || w.includes(i)) bad[i] = q.worst.includes(i) ? 'worst' : 'bad'; return { like, bad, all: a >= 20, allBad: a >= 40 };
}
const mark = (n, i) => { const k = known(n), t = L.taste(n, i); return k.bad[i] || k.like[i] || (t === 'love' || t === 'like' || t === 'bad' || t === 'worst' || !((R.rec(n) || {}).kn || []).includes(i) && !(k.all && k.allBad) ? 'q' : ''); };
function learn(n, i, bad) { const r = R.rec(n, 1), k = bad ? 'w' : 'kn', a = r[k] || (r[k] = []); if (!a.includes(i)) { a.push(i); if (a.length > 12) a.shift(); } }

// =====================================================================================================
// 2. 送禮頁
// =====================================================================================================
const left = n => R.spare(n, 'gift');
const value = i => { const l = tryq(() => XX.prices.low(i).v, 0), s = (ITEMS[i] || {}).sell | 0; return l || s * 2; };
function bag(n) { const b = tryq(() => TL.state.bag, {}), o = []; for (const i in b) if (b[i] > 0 && L.sendable(i)) o.push({ i, n: b[i], m: L.taste(n, i) === 'no' ? 'no' : mark(n, i) }); return o.sort((a, b) => (a.m === 'no') - (b.m === 'no') || (ORDER[a.m] || 0) - (ORDER[b.m] || 0) || value(a.i) - value(b.i)); }
const names = o => Object.keys(o).map(iname);
function gift(n, back, at) {
  const B = bag(n), can = B.filter(x => x.m !== 'no'), no = left(n) < 1, from = Math.min(at | 0, Math.max(0, can.length - 1)) || 0, k = known(n), lk = names(k.like), bd = names(k.bad), q = L.of(n), rows = [];
  const rep = PE(n) && XX.people.reply ? tryq(() => XX.people.reply(PE(n)), []) : []; rows.push(...rep);
  for (const x of can.slice(from, from + PAGE)) rows.push(go(iname(x.i) + ' ×' + x.n, () => ask(n, x.i, back, from), { note: x.m === 'q' ? '？' : LAB[x.m] || '', disabled: no, reason: '今天送過兩次了，明天再來' }));
  if (from > 0) rows.push(go('上一頁', () => gift(n, back, Math.max(0, from - PAGE)))); if (from + PAGE < can.length) rows.push(go('下一頁', () => gift(n, back, from + PAGE), { note: (from + PAGE) + '／' + can.length }));
  rows.push(go('說別的', back), bye);
  return D(n, (can.length ? '要送什麼給' + shown(n) + '？' : '行囊裡沒有能送的東西。') + '\n喜歡：' + (lk.length ? lk.join('、') : q ? '還不知道。多聊幾次，或送送看' : '沒有特別說過') + (k.all || !lk.length ? '' : '……') + '\n不喜歡：' + (bd.length ? bd.join('、') : '還不知道') + (k.allBad || !bd.length ? '' : '……') + (q && !q.adult ? '\n孩子只收吃的和玩的，不收酒。' : ''), rows, no ? '今天送過兩次了' : '今天還能送 ' + left(n) + ' 次・同一樣連著送，情分減半');
}
function ask(n, i, back, at) {
  const m = mark(n, i), again = () => gift(n, back, at);
  if (m === 'bad' || m === 'worst') return D(n, '你知道' + shown(n) + '不喜歡' + iname(i) + '。還是要送嗎？', [go('換一樣', again, { pri: true }), go('還是送', () => give(n, i, back), { note: '親密度 −' + TAKE[m] }), bye]);
  if (value(i) >= WORTH || ITEMS[i].kind === 'treasure' && value(i) >= WORTH / 2) return D(n, iname(i) + '不便宜。真的要送給' + shown(n) + '嗎？', [go('送', () => give(n, i, back), { pri: true }), go('再想想', again), bye]);
  return give(n, i, back);
}
function give(n, i, back) {
  const t = L.taste(n, i), r = R.rec(n, 1); if (t === 'no' || left(n) < 1 || !TL.take(i, 1)) return gift(n, back); let d = 0, say;
  if (t === 'bad' || t === 'worst') {      // 第一次是無心：只扣 1，他說出口，以後都記得。白芷的千足囊第一次不扣
    const knew = known(n).bad[i], hun = !knew && i === 'tr_34' && sayOf0(n, 'hun'); learn(n, i, true); R.act(n, 'gift', 0); d = hun ? 0 : R.bad(n, knew ? TAKE[t] : 1); say = hun || sayOf(n, knew ? t === 'worst' && sayOf0(n, 'worst') ? 'worst' : 'bad' : 'oops');
  } else { const same = r.l === i; if (!known(n).like[i]) learn(n, i); d = R.act(n, 'gift', GIVE[t], { half: same }); say = sayOf(n, t || 'ok', i); if (same && t) say += '\n（同樣的東西連著送，情分淡了些。）'; if (t) tryq(() => XX.fine.gesture(R.idOf(R.key(n)) === 'bond' && XX.bond.female() ? 'bondf' : R.idOf(R.key(n)))); }
  r.l = i; R.save(); XX.emit('renGift', shown(n), i, t, d); XX.emit('peopleGift', shown(n), i);
  const rep = PE(n) && XX.people.reply ? tryq(() => XX.people.reply(PE(n)), []) : [];
  return D(n, String(say).split('{物}').join(iname(i)) + '\n\n' + (d ? R.say(d) : t === 'bad' || t === 'worst' ? '' : full(n)), rep.concat([go('再送一樣', () => gift(n, back), { disabled: left(n) < 1, reason: '今天送過兩次了' }), go('說別的', back, { pri: !rep.length }), bye]));
}
const sayOf0 = (n, k) => { const q = L.of(n); return q && q.say && q.say[k] || ''; };
/** 沒有加分時說明白是為什麼 */
function full(n) { const g = R.gate(n), a = R.get(n); return g ? g.heart ? '（' + shown(n) + '有話想說，聽完才能更親近）' : '（還要再一起做一件不同的事）' : a > 100 ? '（你們之間，不差這一份禮了）' : a >= 100 ? '（親密度已經圓滿）' : '（今天送禮聊天的情分夠了，一起做點別的吧）'; }

// =====================================================================================================
// 3. 心事門：主要的道侶人選有寫好的心事（99-daolv.js）；其餘的人是「一起做他喜歡的事」。也算一種一起做過的事，所以沒有人會卡住
// =====================================================================================================
const cand = k => { const id = R.idOf(k); return !!id && !R.kid() && !!XX.daolv; };
const heard = (k, i) => ((R.rec(k) || {}).h | 0) > i || /^bond/.test(k);
function acts(n) {      // 主要人物有寫好的三段；其餘的人先用自己的那一段，後面的門用口吻（同一個人固定是同一段，不同的人錯開）
  const q = L.of(n); if (q && q.say && q.say.with) return q.say.with; const m = shown(n), own = (L.OWN[m] || {}).with || [], dO = q && q.do.length ? q.do : ['坐一會兒']; let h = 0; for (const c of m) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return voice(n).with.map((t, i) => own[i] || ['一起' + dO[i % dO.length], t[(h >>> (i * 3)) % t.length]]);
}
const label = t => t.replace(/^(一起|陪|同)?/, m => (m === '一起' ? '〔一起〕' : '〔一起〕' + m));
/** 現在該不該出現這一項：{ i, t, text } 或 null */
function due(n) { const k = R.key(n), g = R.gate(n); if (!g) return null; const c = cand(k), A = acts(n), did = ((R.rec(n) || {}).k || []).includes('with'); if (c ? !(g.ways && !did) : !(g.heart || g.ways && !did)) return null; const a = A[Math.min(g.i, A.length - 1)]; return { i: g.i, t: a[0], text: a[1] }; }
function together(n, back) {
  const q = due(n); if (!q) return back(); const r = R.rec(n, 1); if (!cand(R.key(n))) r.h = Math.max(r.h | 0, q.i + 1); const a0 = R.get(n); R.act(n, 'with'); R.pass(n); const g = R.gate(n); XX.emit('renWith', shown(n), q.i); R.save();
  return D(n, q.text + '\n\n〔' + q.t + '〕' + (R.get(n) > a0 ? '親密度到了 ' + R.get(n) : g ? '\n再一起做一件不同的事，就更親近了。' : ''), [go('……', back, { pri: true }), bye]);
}
/** 和這個人有幾種事可做（不含「同行」）：門上「兩種不同的事」照這個放寬 */
function ways(k) { const n = R.name(k), p = PE(n); let c = 0; if (p) for (const x of ['er', 'duel', 'game', 'pal', 'teach']) if (p[x]) c++; if (p && (p.dan || p.forge)) c++; if (!p && tryq(() => XX.spar.town.concat(XX.spar.sect).some(q => q.name === n), false)) c++; return c; }
R.hooks({ ways }); if (!XX.daolv) R.hooks({ heart: heard });
/** 對話裡要加的列：該一起做的事、送禮 */
function rows(n, back) {
  const o = [], q = due(n), rep = PE(n) && XX.people.reply ? tryq(() => XX.people.reply(PE(n)), []) : []; if (q) o.push(go(label(q.t), () => together(n, back), { pri: true, rn: 1, note: '有話想說' }));
  o.push(go('送禮', () => gift(n, back), { rn: 1, note: rep.length ? '有東西要給你' : R.stage(R.get(n)) + ' ' + R.get(n) })); return o;
}

// =====================================================================================================
// 4. 沒有這一項的對話（宗門師長、煙雨鎮有差事的人、城裡掌櫃……）由這裡補上；順便記「聊過幾次」
// =====================================================================================================
const DENY = /^(ren|saga|shifu|bagui|ppl|daolv|cards|noticeboard|incense|northPier|bag|mk_board|mk_temple|mk_ferry|qzc_look|qzc_board)/, TALK = {};
for (const e of ['renGift', 'renWith']) if (XX.EVENTS && !XX.EVENTS.includes(e)) XX.EVENTS.push(e);
function chatted(n) { const r = R.rec(n, 1); if ((r.c | 0) < 5) { r.c = (r.c | 0) + 1; R.save(); } }
const inv = TL.items && XX.world.town && new Set((XX.world.town.npcs || []).map(r => r.id));
/** 一張要打開的對話：該有送禮的補上，回傳同一張 */
function dress(d) {
  const n = d && d.name, lover = d && (d.id === 'daolv' || (d.choices || []).some(c => c && (c.dl || c.rn)));
  if (n && L.of(n) && XX.state !== 'title' && Array.isArray(d.choices)) {
    if (d.id === 'ppl') chatted(n);
    else if ((d.res || !DENY.test(d.id || '')) && !lover && (d.choices.some(c => c && (c.leave || /^(告辭|離開|告退|明白|改日)/.test(c.label || ''))) || inv && inv.has(d.id)) && !d.choices.some(c => c && /^(……|記下)$/.test(c.label || ''))) {
      chatted(n); const t = R.dayNo(); if (TALK[n] !== t) { TALK[n] = t; if (R.spare(n, 'chat') > 0) R.act(n, 'chat'); } const at = d.choices.findIndex(c => c && (c.leave || /^(告辭|離開|告退)/.test(c.label || ''))), add = rows(n, () => d); d.choices.splice(at < 0 ? d.choices.length : at, 0, ...add);
    } else if (lover) chatted(n);
  }
  return d;
}
if (XX.ui && typeof XX.ui.talk === 'function') { const t0 = XX.ui.talk; XX.ui.talk = function (d) { try { dress(d); } catch (e) { XX.logErr('ren.talk', e); } return t0.apply(this, arguments); }; }
// 比試：不在人物名冊上的（師長、同門、鎮上武館）也算一起做過的事
XX.on('sparWin', id => spar(id)); XX.on('sparLose', id => spar(id));
function spar(id) { const q = tryq(() => XX.spar.nameOf(id), ''); if (q && L.of(q) && !PE(q) && !R.idOf(q)) R.act(q, 'duel'); }
for (const e of ['shifuTea', 'shifuChange', 'ch1Master']) XX.on(e, () => Promise.resolve().then(() => R.sync()));
XX.on('bondBeat', () => Promise.resolve().then(() => R.sync()));
XX.on('skillLearned', id => { const s = R.state.sch, f = String(id && id.id || id).slice(0, 2); if (!s.includes(f)) { s.push(f); R.save(); } });      // 學過哪一門：之後「學武要人教」那一批用

/** 卡片上的那一句 */
function lineOf(n) { const g = R.gate(n), a = R.get(n); if (g) return g.heart ? '有話想對你說。去找' + (she(shown(n)) ? '她' : '他') + '吧' : '再一起做一件不同的事，就更親近了'; if (a === 100 && !R.ty(n)) return '親密度圓滿'; if (R.ty(n) === '師' && !((R.rec(n) || {}).t | 0)) return '師徒名分已定'; if (a > 100) return R.seen(n).h >= 2 ? '今天的同心事做夠了' : '同心事 ' + ((R.rec(n) || {}).t | 0) + '／3，滿三件更進一步'; return R.left(n) > 0 ? '今天還能好好相處' : '今天相處夠了，再做也有，只是少一些'; }
XX.renPeople = { rows, dress, gift, give, ask, together, due, heard, known, lineOf, she, titleOf: n => sect(shown(n)), acts, mark, bag, ways, fill, iname, LAB };
