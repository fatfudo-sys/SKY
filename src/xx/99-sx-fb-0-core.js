// 99-sx-fb-0-core.js — 大型副本共用的部分：登記、入口面板、每日與每週、賞、待領的箱、故事的今夜與舊影、任務錄裡的一行。
//   XX.fuben.def('id', {…}) 登記一座（底下的廳、燈、敵人用 XX.modi.floor）；XX.fuben.open('id') 開門前的面板。介面見 docs/modules/fuben.md
//   存檔 fuben = { v:1, c:{id:走完幾次}, d:{id:哪天}, w:{k:週, done:[], got}, seen:{}, o:{一天一次的小事}, pick:[還沒挑的裝備] }；每座自己的存點在 fb_<id>（底座 n4 的格式）
const XX = window.XX, MD = XX && XX.modi; if (!MD || !MD.ui || !MD.dungeon) return;
const FB = XX.fuben = { V: 1, defs: {} }, C = XX.combat, DIF = MD.DIF, isO = v => !!v && typeof v === 'object' && !Array.isArray(v), PL = () => XX.player;
const LEAVE = t => ({ label: t || '離開', leave: true, act: () => null }), err = (w, e) => XX.logErr('fuben.' + w, e), talk = d => { try { return XX.ui.talk(Object.assign({ id: 'fuben', instant: true }, d)); } catch (e) { err('talk', e); return false; } };

// ================= 存檔 =================
const now = () => new Date(FB.now ? FB.now() : Date.now()), day = () => { const d = now(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
const week = () => { const d = now(), m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); return m.getFullYear() * 1e4 + (m.getMonth() + 1) * 100 + m.getDate(); };      // 這一週的星期一
const SV = FB.save = () => { let v = XX.save.get('fuben', null); if (!isO(v)) v = { v: 1 }; for (const k of ['c', 'd', 'seen', 'o']) if (!isO(v[k])) v[k] = {}; if (!isO(v.w)) v.w = { k: 0, done: [], got: 0 }; if (!Array.isArray(v.w.done)) v.w.done = []; v.pick = Array.isArray(v.pick) ? v.pick.filter(q => q && Array.isArray(q.L) && q.L.length) : []; if (v.w.k !== week()) v.w = { k: week(), done: [], got: 0 }; return v; };
const put = FB.put = v => { v.v = 1; XX.save.set('fuben', v); };
FB.day = day; FB.week = week; FB.count = id => SV().c[id] | 0;
// 一天一次的小事（採藥、小箱）：第一次傳回 true 並記下；只想知道做過沒有用 peek
FB.once = (key, peek) => { const v = SV(), ok = v.o[key] !== day(); if (ok && !peek) { v.o[key] = day(); put(v); } return ok; };
// 看過的字條、聽過的話：只會有一次 true
FB.first = key => { const v = SV(); if (v.seen[key]) return false; v.seen[key] = 1; put(v); return true; };

// ================= 登記 =================
// def：name 名, seal 印, floor 從哪一層進去（1）, door 門的鍵, words 門裡的說法, lore { now 今夜的字, past 舊影的字 }, tag { now, past }, past(state) → true 用舊影,
//      rw { first 首通靈石, daily, E 修為倍數, E2, mats:[[物品, 件數]], furn 家飾 }, clear { now, past }：走完時的兩行 [題, 字], page 任務錄裡的一行；其餘欄位照 MD.dungeon
const RW = { first: 3000, daily: 1200, perP: 60, E: 16, E2: 6, gear: 2, gear2: 1, mats: [], furn: null, week: 2000, weekN: 3 };
FB.def = function (id, d) {
  const D = MD.dungeon(id, Object.assign({ save: 'fb_' + id, doors: {}, whole: true, keepDays: 1, lift: false }, d)); D.fb = true; D.rw = Object.assign({}, RW, d.rw); FB.defs[id] = D;
  D.reward = D.reward || (T => pay(D, T)); D.clearText = D.clearText || ((T, first, got) => { const q = D.clear && (T.past ? D.clear.past : D.clear.now) || [D.name + '・歸', '']; return [q[0], q[1] || '']; }); return D;      // 結尾那句話只說故事；帶回來的東西另外一張小單子（FB.spoils）
};
FB.list = () => Object.values(FB.defs);
// 今夜，還是舊影：主線走過那一夜、或自己走完過一次，之後都是陣靈照出來的影子。走完的當下還算今夜，離開後才變
const saga = () => { try { return XX.saga && XX.saga.state || {}; } catch (e) { return {}; } };
FB.past = id => { const D = FB.defs[id]; if (!D) return false; const T = MD.run; if (T && T.F.dun === D && T.past != null) return T.past; return FB.count(id) > 0 || !!(D.past && D.past(saga())); };
XX.on('modiEnter', a => { const T = MD.run; if (T && T.F.dun.fb) T.past = FB.count(T.F.dun.id) > 0 || !!(T.F.dun.past && T.F.dun.past(saga())); });

// ================= 賞 =================
const rollGear = () => { const G = XX.gearGen, TL = XX.townLife; return G && G.dropFor ? G.dropFor('boss', { lv: PL().lv | 0, zone: null, realm: PL().tier | 0, owned: TL && TL.state && TL.state.heir, force: true }) : null; };
const gearName = q => { try { return XX.gearGen.make(q).name || '裝備'; } catch (e) { return '裝備'; } }, itemName = id => { const I = XX.townLife && XX.townLife.items; return I && I[id] && I[id].name || id; };
const pick3 = (v, why) => { const L = []; for (let i = 0; i < 12 && L.length < 3; i++) { const q = rollGear(); if (q && !L.some(p => gearName(p) === gearName(q))) L.push(q); } if (L.length) v.pick.push({ why, L }); return L.length > 0; };
const flush = () => { try { if (C.save) C.save(); } catch (e) { err('save', e); } };
FB.quote = (D, dif) => { const v = SV(), p = MD.power(MD.floor(D.id, D.floor || 1), 0), q = D.rw, fresh = v.d[D.id] !== day(), k = (DIF[dif | 0] || DIF[0]).st || 1; return { fresh, first: !v.c[D.id], p, stones: Math.round((q.daily + q.perP * p) * k * (fresh ? 1 : .5)), xp: Math.round((XX.realm && XX.realm.E ? XX.realm.E(p) : 0) * (fresh ? q.E : q.E2)), gear: fresh ? q.gear : q.gear2, mats: fresh ? q.mats : [] }; };
function pay(D, T) {
  const v = SV(), q = FB.quote(D, T.dif), got = [], TL = XX.townLife; v.c[D.id] = (v.c[D.id] | 0) + 1; v.d[D.id] = day(); let st = q.stones;
  if (q.first) { st += D.rw.first; if (pick3(v, D.name + '・第一次走完')) got.push('一件自己挑的裝備'); }
  if (!v.w.done.includes(D.id)) v.w.done.push(D.id); if (v.w.done.length >= D.rw.weekN && !v.w.got) { v.w.got = 1; st += D.rw.week; if (TL) TL.give('dt_03', 1); pick3(v, '這一週走過三座'); got.push('週箱（' + itemName('dt_03') + '、再挑一件裝備）'); }
  put(v);      // 先記帳再給：中途出錯也不會重覆領
  C.addStones(st); got.unshift('靈石 ' + st); try { const x = q.xp && XX.realm.gain(q.xp, 'boss'); if (x) got.push('修為 ' + x); } catch (e) { err('xp', e); }
  if (TL) { for (let i = 0; i < q.gear; i++) try { const g = rollGear(); if (g && TL.giveGear(g)) got.push(gearName(g)); } catch (e) { err('gear', e); } for (const [id, n] of q.mats) try { TL.give(id, n); got.push(itemName(id) + ' ×' + n); } catch (e) { err('mat', e); } }
  if (q.first && D.rw.furn && XX.home && XX.home.items && XX.home.items[D.rw.furn]) try { XX.home.store.add(D.rw.furn, 1); got.push('家飾「' + XX.home.items[D.rw.furn].name + '」'); } catch (e) { err('furn', e); }
  flush(); return got;
}
// 待領的箱：三件裡挑一件。沒挑就走也不會不見，門前的面板會一直留著
FB.pending = () => SV().pick.length;
FB.claim = function () {
  const q = SV().pick[0]; if (!q) return null; const TL = XX.townLife;
  const d = { id: 'fuben', instant: true, seal: '箱', name: '挑一件', title: q.why || '', text: '箱子裡放著三件東西。你只能帶走一件。\n不急的話，先放著也行。', choices: q.L.map(g => { let it = {}; try { it = XX.gearGen.make(g) || {}; } catch (e) { err('pick', e); } return { label: it.name || '裝備', small: String(it.desc || it.text || '').slice(0, 60), act: () => { const w = SV(), k = w.pick.findIndex(o => o.why === q.why && o.L && o.L.some(p => p.seed === g.seed)); if (k < 0 || !TL || !TL.giveGear(g)) return null; w.pick.splice(k, 1); put(w); flush(); XX.ui.toast('帶走了「' + (it.name || '裝備') + '」'); return FB.pending() ? FB.claim() : null; } }; }).concat([LEAVE('先放著')]) }; talk(d); try { for (const b of document.querySelectorAll('#xhTalk .tk-ch .xh-btn:not(.leave)')) b.style.flexBasis = '100%'; } catch (e) { err('pick', e); } return d;      // 一件一行，名字才讀得完
 
};
// 裡面的箱子：樓層寫 chest: { x, z }，走完之後才打得開
// 重新整理之後再進來，箱子也還在。chest.when(run)：還不到時候就先不給開
FB.chestOn = run => { const c = run && run.F.chest; if (!run || !run.won || !c || !FB.pending()) return false; try { return !c.when || !!c.when(run); } catch (e) { err('chest', e); return true; } };
const chest = () => { const T = MD.run, q = T && T.F.dun.fb && T.F.chest; if (!q || !MD.act || T.fbChest) return; T.fbChest = 1; MD.act({ id: 'fb_chest', x: q.x, z: q.z, r: 2.6, prio: .6, label: '打開箱子', when: () => FB.chestOn(T), onInteract: () => FB.claim() }); };
XX.on('modiClear', chest); XX.on('modiEnter', () => { if (MD.run && MD.run.won) chest(); });

// ================= 帶回來的東西：一張小單子，慢六秒才出來，不壓在結尾那句話上 =================
let spE = null, spT = null; const spOff = () => { clearTimeout(spT); if (spE) spE.classList.remove('on'); };
FB.spoils = got => { if (!got || !got.length) return false; if (!spE) { document.head.insertAdjacentHTML('beforeend', '<style>#fbGot{position:fixed;left:50%;bottom:max(19%,128px);transform:translate(-50%,8px);max-width:min(520px,64vw);padding:10px 22px 12px;border-radius:4px;background:rgba(18,15,13,.72);border-top:1px solid rgba(214,170,98,.5);color:#eadfc6;font:500 clamp(12px,1.9vh,15px)/1.75 "Noto Serif TC","Songti TC",serif;text-align:center;opacity:0;transition:opacity .6s,transform .6s;pointer-events:none;z-index:11}#fbGot.on{opacity:1;transform:translate(-50%,0)}#fbGot b{display:block;font-weight:500;font-size:.86em;color:#d6aa62;letter-spacing:.22em}#fbGot span{display:inline-block;margin:0 .55em;white-space:nowrap}</style>'); spE = document.createElement('div'); spE.id = 'fbGot'; document.body.appendChild(spE); }
  spE.textContent = ''; const b = document.createElement('b'); b.textContent = '帶回來的'; spE.appendChild(b); for (const g of got) { const s = document.createElement('span'); s.textContent = g; spE.appendChild(s); } FB.lastSpoils = got.slice(); requestAnimationFrame(() => spE.classList.add('on')); clearTimeout(spT); spT = setTimeout(spOff, 9000); return true; };
let spW = null; XX.on('modiSaid', () => { const T = MD.run; if (T && T.F.dun.fb && T.got && T.got.length) spW = { T, t: FB.spoilWait }; }); FB.spoilWait = 6; XX.on('modiLeave', () => { spW = null; spOff(); });
XX.reg('tick', function fbSpoils(dt) { if (spW && (spW.t -= dt) <= 0) { const T = spW.T; spW = null; if (MD.run === T) FB.spoils(T.got); } });

// ================= 在地底的時候，外面的消息先不說 =================
// 靈脈潮汐、世界首領、招式熟練：進了地底就收著，出來以後最多說一句。樓層的 quiet(run) 傳回 true 時，其餘的小字也先收著，過了再說（最多三句）
const HOLD = FB.hold = { news: 0, skill: 0, q: [], pass: false }; const NEWS = /靈脈潮汐|天象異變|世界首領|現世！|宗門將派|馳援/, SKILL = /熟練 Lv\.|總熟練/;
const still = () => { const T = MD.run; if (!T || !T.F.quiet) return false; try { return !!T.F.quiet(T); } catch (e) { err('quiet', e); return false; } };
XX.ui.sift = (kind, a, b) => { if (HOLD.pass || !MD.run) return false; const s = a + ' ' + (b || ''); if (NEWS.test(s)) { HOLD.news++; return true; } if (SKILL.test(s)) { HOLD.skill++; return true; } if (kind === 'toast' && still()) { if (HOLD.q.length < 12 && !HOLD.q.includes(a)) HOLD.q.push(a); return true; } return false; };
/** 規則的提示：安靜的時候也照說 */
FB.tell = t => { HOLD.pass = true; try { XX.ui.toast(t); } catch (e) { /* hud */ } HOLD.pass = false; };
let hT = 0, outT = -1; XX.on('modiLeave', () => { outT = 2.5; HOLD.q.length = 0; });
XX.reg('tick', function fbHold(dt) {
  if (MD.run) { outT = -1; if (HOLD.q.length && (hT -= dt) <= 0) { hT = 1.6; if (!still()) { if (HOLD.q.length > 3) HOLD.q.splice(0, HOLD.q.length - 3); FB.tell(HOLD.q.shift()); } } return; }
  if (outT > 0 && !(MD.busy && MD.busy()) && (outT -= dt) <= 0) { const n = HOLD.news, k = HOLD.skill; HOLD.news = HOLD.skill = 0; const s = (k ? '這一趟，你的招式又熟了一些。' : '') + (n ? '你在裡面的時候，外面的靈氣換過了。' : ''); if (s) FB.tell(s); }
});

// ================= 門前的面板 =================
FB.hint = F => { const g = MD.gauge(), p = MD.power(F, 0), d = p - g.p; return '你是' + MD.rank(g.p) + '，裡面約' + MD.rank(p) + '。' + (g.r > 2.5 ? '你的底子很厚，他們也會跟著變硬、變重。' : d > 3 ? '他們比你強一截，先備好丹藥。' : '實力相當。看清地上的圈再動。'); };
FB.open = function (id) {
  const D = FB.defs[id]; if (!D) return false; const f0 = D.floor || 1, door = D.door || Object.keys(D.doors)[0], F = MD.floor(id, f0), v = SV(), sv = MD.save(D), at = MD.resumable(D), w = MD.why(id, at ? at.f : f0, door), past = FB.past(id), Q = FB.quote(D, 0), ch = [];
  if (FB.pending()) ch.push({ label: '打開還沒挑的箱子', pri: true, act: () => FB.claim() });
  if (at) { const G = MD.floor(id, at.f); ch.push({ label: '接著走（' + G.name + '・' + DIF[at.dif].name + '）', small: '燈和走過的路都記著，留到明天結束', pri: true, disabled: !!w, reason: w, act: () => { MD.enter(id, at.f, { dif: at.dif, deep: at.deep, door, resume: true }); return null; } }); }
  DIF.forEach((q, i) => ch.push({ label: (at ? '重新開始・' : '') + q.name + (sv.h[D.last || 2] >= i ? '（走完過）' : ''), pri: !w && !at && i === Math.min(sv.dif | 0, DIF.length - 1), disabled: !!w, reason: w || q.note, act: () => { if (at && !FB.sure) { FB.sure = 1; return again(D, i, door); } FB.sure = 0; MD.enter(id, f0, { dif: i, door }); return null; } }));
  const L = D.lore || {}, tag = D.tag || {}, mats = Q.mats.map(m => itemName(m[0]) + ' ×' + m[1]).join('、');
  const rw = (Q.first ? '第一次走完，還能自己挑一件裝備' + (D.rw.furn ? '，帶回一件家飾' : '') + '。\n' : '') + (Q.fresh ? '今天走完：' : '今天走過了，再走是一半：') + '靈石 ' + (Q.stones + (Q.first ? D.rw.first : 0)) + '、裝備 ' + Q.gear + ' 件' + (mats && Q.fresh ? '、' + mats : '');
  const wk = FB.list().length < D.rw.weekN ? '' : '\n這一週走過 ' + Math.min(v.w.done.length, D.rw.weekN) + '／' + D.rw.weekN + ' 座' + (v.w.got ? '（週箱已領）' : '，走滿有週箱'); FB.sure = 0;
  return talk({ seal: D.seal || '洞', name: D.name, title: past ? tag.past || '舊影' : tag.now || '', text: ((past ? L.past : L.now) || '') + '\n倒下只會回到最近的燈旁，東西一樣不少。\n\n' + FB.hint(F) + '\n' + rw + wk + (w ? '\n\n※ ' + w : ''), choices: ch.concat(D.extra ? D.extra() : [], [LEAVE()]) });      // extra()：這座自己的設定
};
const again = (D, i, door) => ({ id: 'fuben', instant: true, seal: D.seal || '洞', name: D.name, title: '重新開始', text: '上次走到一半的路會從頭來過，點過的燈也會暗下來。\n已經拿到的東西不會少。', choices: [{ label: '從頭走・' + DIF[i].name, pri: true, act: () => { MD.enter(D.id, D.floor || 1, { dif: i, door }); return null; } }, { label: '回去看看', act: () => { FB.open(D.id); return null; } }, LEAVE()] });

// ================= 任務錄「已成」裡的一行 =================
FB.journal = (sect, esc) => { const v = SV(), L = FB.list().filter(D => v.c[D.id] && D.page); return L.length ? '<h3>走過的洞</h3>' + L.map(D => sect({ name: D.name }, esc(D.page) + '\n<em>走完 ' + v.c[D.id] + ' 次</em>')).join('') : ''; };
