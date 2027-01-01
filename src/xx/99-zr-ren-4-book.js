// 99-zr-ren-4-book.js — 人情（四）：人緣冊。所有認識的人在同一頁：誰有話想說、今天還能不能相處、喜歡什麼、不喜歡什麼。說明：docs/modules/ren.md
//   XX.renBook { open(分頁?), close(), tab({ id, n, rows() → [列], empty }), SAME, on, act, back }   快捷選單「緣」與任務錄「人緣冊」都到這裡
//   之後幾批：路上的人、有怨的人用 tab() 接一頁進來；約他、同乘放進卡片的 extra(名字) → [{ label, act }]
const XX = window.XX, R = XX && XX.ren, L = XX && XX.renLikes, RP = XX && XX.renPeople; if (!R || !L || !RP || !XX.cityShop || !XX.cityShop.ui) return;
const D = document, tryq = (f, d) => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } }, esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** 同一位師父門下（小說有寫的與提案，見計畫第 2 節）。小說後來寫明時只改這裡 */
const SAME = { 玄霜仙子: ['林岫', 'bond', '傅雲深', '阮星河', '冷千秋', '燕歸', '寧不語'], 赤陽長老: ['蘇清荷', '連翹', '柏青', '白芷', '盧雁', '司徒炭'], 雲嵐真人: ['慕容凌霄', '方遠', '趙小安', '星闌'] };
const MASTERS = Object.keys(SAME), PE = n => XX.people && XX.people.of(n), met = n => { const p = PE(n); return p ? !!tryq(() => XX.people.state.met[n], 0) : !!R.rec(n); };
const lid = n => R.kid() ? null : R.idOf(R.key(n)), mine = () => tryq(() => XX.shifu.name(), '') || '', partner = () => tryq(() => XX.daolv.partner(), null);
const knownLover = n => { const id = lid(n); return !!id && !!tryq(() => XX.daolv.unlocked(id), false); };
const show = n => R.name(R.key(n)), titleOf = n => /^(bond|青梅竹馬)/.test(n) || n === R.name('bond') ? R.kid() ? '從小一起長大的玩伴' : '青梅竹馬' : RP.titleOf(n) || tryq(() => XX.daolv.cands.find(c => c.name === n).title, '') || '';
function all() { const o = [], seen = new Set(), put = n => { const k = R.key(n); if (!seen.has(k)) { seen.add(k); o.push(show(k)); } }; for (const n of L.people()) { const q = n === '青梅竹馬' ? 'bond' : n; if (q === 'bond' ? tryq(() => XX.bond.name(), '') && (R.rec('bond') || knownLover('bond')) : met(q) || knownLover(q) || R.get(q) > 0) put(q); } for (const k in R.state.p) if (R.get(k) > 0 && (L.of(k) || PE(k))) put(k); return o; }
/** 排前面的：有話想說、道侶、師父、親密度高 */
const score = n => (R.gate(n) ? 1000 : 0) + (R.ty(n) === '侶' ? 500 : R.ty(n) === '師' ? 400 : 0) + R.get(n), sorted = a => a.sort((x, y) => score(y) - score(x));
const tie = n => { const t = R.ty(n), k = R.key(n); return t === '侶' ? '道侶' : t === '師' ? '師父' : mine() && MASTERS.includes(n) && n !== mine() ? '長輩' : mine() && (SAME[mine()] || []).includes(k) ? '同門' : ''; };
const unmet = () => (XX.people ? XX.people.list : []).filter(p => (!p.where || tryq(() => p.where(), 0)) && !met(p.name) && !knownLover(p.name)).map(p => p.name);
const comp = n => { const c = tryq(() => XX.saga.comp[n], 0) || tryq(() => XX.sagaCompanions()[n], 0); return !!c; };
const W2 = () => XX.ch2World, sects = () => { const w = W2(); return w ? Object.values(w.SECTS).filter(s => s.id !== 'sect_yunmeng' && (s.id in w.state.reps || w.getRep(s.id))) : []; };
const TABS = [
  { id: 'all', n: '常見', rows: () => sorted(all()), empty: '還沒有認識的人。看到名字帶「識」字的人，走近聊兩句，就記在這裡。' },
  { id: 'love', n: '道侶', ok: () => !R.kid() && !!XX.daolv, rows: () => sorted(all().filter(n => lid(n))), empty: '還沒有遇到那個人。不急。' },
  { id: 'shi', n: '師門', rows: () => { const m = mine(), a = MASTERS.filter(n => n === m || R.get(n) > 0), b = m ? (SAME[m] || []).map(show).filter(n => R.rec(n) || met(n) || knownLover(n)) : []; return sorted(a).sort((x, y) => (y === m) - (x === m)).concat(sorted(b)); }, empty: '還沒有拜師。照主線走下去，會遇到那一天。' },
  { id: 'sect', n: '宗門', sect: 1, rows: () => ['雲夢宗'].concat(sects().sort((a, b) => W2().getRep(b.id) - W2().getRep(a.id)).map(s => s.id)), empty: '' },
  { id: 'un', n: '未識', un: 1, rows: unmet, empty: '能認識的人，都認識了。' }
];
const tabs = () => TABS.filter(t => !t.ok || t.ok()), T = () => TABS.find(t => t.id === tab) || TABS[0];

const CSS = `
#xxRen .cats{justify-content:flex-start;gap:2px}#xxRen .cats button{flex:0 0 auto;min-width:64px;min-height:44px;padding:0 14px;justify-content:center;font:700 18px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.14em;text-indent:.14em}
#xxRen .gr{grid-template-columns:repeat(auto-fill,minmax(238px,1fr));gap:10px}
#xxRen .pe{display:grid!important;grid-template-columns:58px minmax(0,1fr);gap:0 12px;align-items:center;text-align:left!important;min-height:76px;padding:8px 12px 8px 8px!important;border-radius:3px;background:linear-gradient(100deg,rgba(92,72,48,.42),rgba(38,28,20,.5))!important;box-shadow:inset 0 0 0 1px rgba(201,165,92,.24)}
#xxRen .pe:hover{box-shadow:inset 0 0 0 1px var(--g)}#xxRen .pe.on{background:linear-gradient(100deg,rgba(150,112,62,.5),rgba(58,42,28,.6))!important;box-shadow:inset 0 0 0 1.5px var(--gl)}
#xxRen .fa{position:relative;display:block;width:58px;height:58px;border-radius:3px;overflow:hidden;background:radial-gradient(circle at 50% 40%,#6b5638,#241a12);font:700 30px/58px "Kaiti TC","STKaiti","KaiTi",serif;text-align:center;color:#e2c892}
#xxRen .fa canvas{position:absolute!important;inset:0;left:0!important;top:0!important;right:auto!important;margin:0!important;width:100%!important;height:100%!important;object-fit:cover;object-position:50% 24%}
#xxRen .pe b{display:flex;align-items:baseline;gap:8px;font:700 18px/1.3 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.06em;color:#f2e2bc;white-space:nowrap}
#xxRen .pe b em{font:600 12px/1.5 "Noto Serif TC",serif;font-style:normal;letter-spacing:0;padding:0 5px;border-radius:2px;color:#fdeed3;background:#9a3324}#xxRen .pe b em.j{background:#5d6b3c}#xxRen .pe b em.w{background:none;box-shadow:inset 0 0 0 1px #d9b566;color:#f0d79a}
#xxRen .pe u{display:flex;justify-content:space-between;gap:8px;text-decoration:none;font-size:12.5px;line-height:1.5;color:#c0ac84;white-space:nowrap}#xxRen .pe u span{overflow:hidden;text-overflow:ellipsis}#xxRen .pe u i{font:600 13px/1.5 Georgia,serif;color:#e8d3a0}
#xxRen .ba{position:relative;display:block;height:5px;margin:4px 0 1px;border-radius:3px;background:rgba(255,236,196,.14)}#xxRen .ba>i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:linear-gradient(90deg,#9a7436,#e9c982)}#xxRen .ba.r>i{background:linear-gradient(90deg,#8e3426,#e08a62)}#xxRen .ba.neg>i{background:#7e4038}
#xxRen .ba s{position:absolute;top:50%;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;transform:rotate(45deg);background:#2a1e15;border:1.5px solid #b08c4c}#xxRen .ba s.ok{background:#e9c982}#xxRen .ba q{position:absolute;top:0;bottom:0;width:1px;quotes:none;background:rgba(20,12,6,.75)}
#xxRen .td{grid-column:1/-1;padding:9px 14px 10px;border-left:3px solid #b04a32;background:linear-gradient(90deg,rgba(150,62,40,.26),transparent);font-size:14px;line-height:1.75;color:#ead9b4}#xxRen .td b{font:700 16px/1.5 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.16em;color:var(--gl);margin-right:8px}#xxRen .td button{display:block;min-height:30px;text-align:left}#xxRen .td button:hover{color:#fff2d0}body.touch #xxRen .td button{min-height:44px}
#xxRen .ct .fa{position:absolute;right:16px;top:16px;width:124px;height:144px;font-size:64px;line-height:144px;box-shadow:0 0 0 1px rgba(239,217,162,.5)}#xxRen .ct .fa canvas{transform:none}#xxRen .ct .k{line-height:1.6}#xxRen .ct .h{bottom:14px;font-size:15px;color:#f0dcae}
#xxRen .big{margin:2px 0 4px}#xxRen .big .ba{height:8px;background:rgba(90,66,36,.22)}#xxRen .big .ba s{width:12px;height:12px;margin:-6px 0 0 -6px;background:#efe4ca}#xxRen .big .ba s.ok{background:#b9812f}#xxRen .big .ba>i{background:linear-gradient(90deg,#b98c46,#8f5a1e)}#xxRen .big .ba.r>i{background:linear-gradient(90deg,#b98c46,#a8362a)}#xxRen .big p{display:flex;justify-content:space-between;margin:5px 0 8px;font-size:12.5px;color:#7a6546}
#xxRen .cb .r b{min-width:4.2em}#xxRen .cb .ef{margin-bottom:10px}#xxRen .cb .bd{color:#8d2c20}#xxRen .ca{flex-wrap:wrap}#xxRen .ca .go{flex:1 1 120px}
@media (max-height:540px){#xxRen .gr{grid-template-columns:repeat(auto-fill,minmax(186px,1fr));gap:7px}#xxRen .pe{grid-template-columns:44px minmax(0,1fr);min-height:60px;padding:5px 9px 5px 6px!important;gap:0 9px}#xxRen .pe.un{min-height:72px}#xxRen .pe .fa{width:44px;height:44px;font-size:23px;line-height:44px}#xxRen .pe b{font-size:16px}#xxRen .cats button{min-width:52px;padding:0 9px;font-size:16px}#xxRen .ct .fa{top:8px;width:64px;height:74px;font-size:34px;line-height:74px}#xxRen .td{display:flex;flex-wrap:wrap;align-items:center;gap:0 16px;padding:2px 10px;font-size:13px}#xxRen .td b{margin:0}#xxRen .ct{height:104px}#xxRen .ct .rt{display:none}#xxRen .ct .h{bottom:8px}#xxRen .ca{padding:6px 12px 8px}}
@media (max-width:700px) and (min-height:541px){#xxRen .bn{flex:1 1 auto}#xxRen .cats{order:3;flex:1 0 100%;justify-content:space-between}#xxRen .cats button{flex:1 1 0;min-width:0;padding:0 2px;letter-spacing:.06em;text-indent:.06em}#xxRen .kp{display:none}#xxRen .gr{grid-template-columns:minmax(0,1fr)}#xxRen .pe{min-height:72px}#xxRen .ct .fa{top:10px;width:78px;height:92px;font-size:40px;line-height:92px}}`;
let el = null, $ = null, on = false, tab = 'all', sel = '', LS = [];
const extras = [];
function ensure() {
  if (el) return; const st = D.createElement('style'); st.textContent = XX.cityShop.ui.sheet('#xxRen') + CSS; D.head.appendChild(st); el = D.createElement('div'); el.id = 'xxRen'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '人緣冊');
  el.innerHTML = '<div class="wr"><div class="hd"><div class="bn"><i>人緣冊</i></div><div class="cats" role="tablist"></div><button class="x" type="button" data-a="close" aria-label="關上">✕</button></div><div class="lf" data-w="緣"><div class="br"></div><div class="gr" tabindex="-1"></div></div><div class="ft"></div><div class="dw" data-a="down"></div><div class="cd g1"><div class="ct"></div><div class="cb"></div><div class="ca"></div></div></div>';
  D.body.appendChild(el); $ = {}; for (const k of ['br', 'gr', 'ft', 'cd', 'ct', 'cb', 'ca', 'cats']) $[k] = el.querySelector('.' + k);
  for (const t of ['pointerdown', 'pointerup', 'mousedown', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart', 'touchmove']) el.addEventListener(t, e => { e.stopPropagation(); if (t === 'contextmenu') e.preventDefault(); }, { passive: t !== 'contextmenu' });
  el.addEventListener('click', e => { const t = e.target.closest ? e.target.closest('[data-a]') : null; if (!t || t.disabled) return; act(t.dataset.a, t.dataset.v); if (t.blur) t.blur(); }); $.gr.addEventListener('scroll', faces, { passive: true });
}
// ---- 臉：有細緻人物的才畫，看得到才畫；沒有的留著名字第一個字 ----
let FID = null; const fid = n => { if (/^bond/.test(R.key(n))) return R.kid() ? null : 'bond'; if (!FID) { FID = {}; const g = tryq(() => XX.fine.reg, {}); for (const i in g) for (const m of g[i].names || [g[i].name]) if (m && !(m in FID)) FID[m] = i; } return FID[n] || null; };
const face = n => '<span class="fa" data-n="' + esc(n) + '">' + esc(n[0]) + '</span>';
function faces() { if (!on || !XX.lovers) return; const b = $.gr.getBoundingClientRect(); for (const f of el.querySelectorAll('.fa[data-n]:not([data-ok])')) { const r = f.getBoundingClientRect(), big = f.parentNode === $.ct; if (!big && (r.bottom < b.top - 40 || r.top > b.bottom + 40)) continue; f.dataset.ok = 1; const i = fid(f.dataset.n); if (!i) continue; f.textContent = ''; const c = D.createElement('canvas'); c.width = big ? 248 : 132; c.height = big ? 288 : 132; f.appendChild(c); tryq(() => XX.lovers.face(i, c)); } }
const bar = (v, love) => '<span class="ba' + (love ? ' r' : '') + '"><i style="width:' + Math.min(100, v / R.MAX * 100) + '%"></i>' + R.GATES.map(g => '<q style="left:' + g / R.MAX * 100 + '%"></q>').join('') + '<s class="' + (v > R.FULL ? 'ok' : '') + '" style="left:' + R.FULL / R.MAX * 100 + '%"></s></span>';
const repBar = v => '<span class="ba' + (v < 0 ? ' neg' : '') + '"><i style="width:' + Math.min(100, Math.abs(v) / (v > 100 ? 1.2 : 1)) + '%"></i></span>';
const sectOf = id => id === '雲夢宗' ? { id, name: '雲夢宗', v: 101, rel: '自己人' } : (s => ({ id, name: s.name, v: W2().getRep(id), rel: W2().getRep(id) <= -30 ? '對立' : W2().getRep(id) >= 30 ? '友好' : '往來' }))(W2().SECTS[id]);

function item(n) {
  const t = T(), c = 'pe' + (t.un ? ' un' : '') + (n === sel ? ' on' : ''), h = '<button type="button" class="' + c + '" data-a="item" data-v="' + esc(n) + '">';
  if (t.sect) { const s = sectOf(n); return h + '<span class="fa">' + esc(s.name[0]) + '</span><span><b>' + esc(s.name) + '</b><u><span>' + s.rel + '</span><i>' + s.v + '</i></u>' + repBar(s.v) + '</span></button>'; }
  if (t.un) return h + '<span class="fa">？</span><span><b>？？？</b><u><span>' + esc(titleOf(n)) + '</span></u><u><span>' + esc(tryq(() => XX.people.where(PE(n)), '')) + '</span></u></span></button>';
  const v = R.get(n), e = tie(n), g = R.gate(n); return h + face(n) + '<span><b>' + esc(n) + (e ? '<em' + (e === '道侶' || e === '師父' ? '' : ' class="j"') + '>' + e + '</em>' : '') + (g ? '<em class="w">有話</em>' : '') + '</b><u><span>' + esc(titleOf(n)) + '</span><i>' + v + '</i></u>' + bar(v, R.ty(n) === '侶') + '</span></button>';
}
function today() {      // 首頁「今天」，最多三句
  const o = [], A = all(); for (const n of sorted(A.filter(n => R.gate(n)))) o.push([n, n + '：' + RP.lineOf(n)]); for (const n of A) { const p = PE(n); if (p && tryq(() => XX.people.reply(p).length, 0)) o.push([n, n + '有東西要給你']); }
  const pt = partner(); if (pt && XX.daolv && XX.daolv.dualWait() <= 0 && (R.seen(pt).h | 0) < 2) o.push([show(pt), '還沒有和' + show(pt) + '一起打坐']); return o.filter((q, i) => o.findIndex(z => z[0] === q[0]) === i).slice(0, 3);
}
function render(keep) {
  const t = T(); LS = tryq(t.rows, []); if (!LS.includes(sel)) sel = LS[0] || ''; $.cats.innerHTML = tabs().map(q => '<button type="button" role="tab" data-a="tab" data-v="' + q.id + '" class="' + (q.id === tab ? 'on' : '') + '" aria-selected="' + (q.id === tab) + '">' + q.n + '</button>').join('');
  const n = LS.length; $.br.innerHTML = '<b>' + ({ all: '認識的人', love: '情緣', shi: '師父與同門', sect: '各宗', un: '還沒說過話' }[tab] || t.n) + '</b><span>' + n + (t.sect ? ' 家' : ' 人') + '</span>'; const top = keep ? $.gr.scrollTop : 0, td = tab === 'all' ? today() : [];
  $.gr.innerHTML = (td.length ? '<div class="td"><b>今天</b>' + td.map(q => '<button type="button" data-a="item" data-v="' + esc(q[0]) + '">' + esc(q[1]) + '</button>').join('') + '</div>' : '') + (n ? LS.map(item).join('') : '<div class="no">' + esc(t.empty || '') + '</div>'); $.gr.scrollTop = top; card();
  $.ft.innerHTML = '<span>親密度滿 <b>100</b> 是圓滿；定下關係，還能再往前走</span><small>方向鍵選人・Q／E 換頁・Enter 前往・Esc 關上</small>'; faces();
}
function card() {
  const n = sel, t = T(); if (!n) { $.ct.innerHTML = '<h3>人緣冊</h3><div class="k">認識一個人，就多一頁</div>'; $.cb.innerHTML = '<p class="lo">聊天、送他喜歡的東西、一起做一件事，都會更親近。同一件事做久了，情分就少些；換一件事試試。</p>'; $.ca.innerHTML = ''; return; }
  const B = (a, l, c) => '<button type="button" class="go' + (c || '') + '" data-a="' + a + '">' + l + '</button>', row = (b, s, c) => '<div class="r"><b>' + b + '</b><span' + (c ? ' class="' + c + '"' : '') + '>' + esc(s) + '</span></div>';
  if (t.sect) {
    const s = sectOf(n), own = n === '雲夢宗', P = all().filter(m => own ? tryq(() => PE(m).area === 'sect', 0) : (titleOf(m) || '').includes(s.name.slice(0, 2))); $.ct.innerHTML = '<h3>' + esc(s.name) + '</h3><div class="k">' + (own ? '你的宗門' : s.rel) + '</div><div class="h">門誼 <b>' + s.v + '</b></div><span class="fa">' + esc(s.name[0]) + '</span>';
    $.cb.innerHTML = '<div class="big">' + repBar(s.v) + '<p><span>' + (own ? '入了宗，就是自己人' : '和聲望是同一個數字，任務會改變它') + '</span><span></span></p></div>' + (P.length ? '<h4>認識的人</h4>' + P.slice(0, 12).map(m => row(esc(m), titleOf(m) + '・' + R.stage(R.get(m)) + ' ' + R.get(m))).join('') : '<p class="lo">這一門裡，還沒有認識的人。</p>') + (s.v <= -30 && !own ? '<p class="ef">對方不歡迎你。替他們辦幾件事，慢慢就好了。</p>' : ''); $.ca.innerHTML = ''; return;
  }
  const p = PE(n), wh = p ? tryq(() => XX.people.where(p), '') : lid(n) ? tryq(() => XX.daolv.where(lid(n)), '') : '';
  if (t.un) { $.ct.innerHTML = '<h3>？？？</h3><div class="k">' + esc(titleOf(n)) + '</div><span class="fa">？</span>'; $.cb.innerHTML = '<p>還沒有說過話。走近聊兩句，名字就記下來了。</p>' + row('常在', wh); $.ca.innerHTML = B('go', '指引'); return; }
  const v = R.get(n), k = RP.known(n), q = L.of(n), id = lid(n), e = tie(n), r = R.rec(n) || {}, bond = /^bond/.test(R.key(n)), nm = o => Object.keys(o).map(RP.iname).join('、'), pt = R.ty(n) === '侶', hd = bond ? 0 : id ? tryq(() => XX.daolv.seen(id), 0) : Math.min(3, r.h | 0);
  const rt = tryq(() => XX.people.realmText(n), ''), next = v >= 120 || R.ty(n) === '師' && !(r.t | 0) ? '' : v > 100 ? '再 ' + (3 - (r.t | 0)) + ' 件同心事，進一步' : v < 100 ? '離「' + R.STAGE.slice().reverse().find(s => s[0] > v)[1] + '」還差 ' + (R.STAGE.slice().reverse().find(s => s[0] > v)[0] - v) : '';
  $.ct.innerHTML = '<h3>' + esc(n) + '</h3><div class="k">' + esc(titleOf(n)) + (e ? '・' + e : '') + (rt ? '<span class="rt"><br>' + esc(rt) + '</span>' : '') + '</div><div class="h">' + R.stage(v) + ' <b>' + v + '</b></div>' + face(n);
  $.cb.innerHTML = '<div class="big">' + bar(v, pt) + '<p><span>' + esc(next) + '</span><span>' + (v > 100 ? '已定下關係' : '滿 100 定下關係') + '</span></p></div><p class="ef">' + esc(RP.lineOf(n)) + '</p>' + '<h4>喜好</h4>' + row('喜歡', nm(k.like) ? nm(k.like) + (k.all ? '' : '……') : q ? '還不知道，多聊幾次' : '沒有特別說過') + row('不喜歡', nm(k.bad) ? nm(k.bad) + (k.allBad ? '' : '……') : '還不知道', nm(k.bad) ? 'bd' : '') + (q && q.do.length ? row('愛做', v >= 20 ? q.do.join('、') : '還不知道') : '') + (q && q.dont.length && v >= 40 ? row('忌諱', q.dont.join('、'), 'bd') : '')
    + '<h4>來往</h4>' + (bond && !wh && !pt ? '<p class="lo">從小就認得，不必客氣。</p>' : '') + (wh ? row('常在', wh) : '') + (p && tryq(() => XX.people.svcText(p), '') ? row('可以', XX.people.svcText(p)) : '') + (bond ? '' : row('心事', hd ? '聽過 ' + hd + ' 段' : '還沒有說過')) + (pt ? row('道侶', tryq(() => XX.daolv.perkText(id), '')) + row('羈絆', tryq(() => XX.daolv.bondLv(), 1) + ' 級') : id && v >= 80 && !bond ? row('情緣', tryq(() => (XX.daolv.canWed(id).ok ? '可以結為道侶了，當面說' : XX.daolv.canWed(id).why), '')) : '');
  $.cb.scrollTop = 0; const ex = []; for (const f of extras) for (const x of tryq(() => f(n), []) || []) ex.push(x); EX = ex; const w = pt ? tryq(() => XX.daolv.dualWait(), 0) : 0;
  $.ca.innerHTML = ex.map((x, i) => '<button type="button" class="go" data-a="ex" data-v="' + i + '">' + esc(x.label) + '</button>').join('') + (pt ? '<button type="button" class="go" data-a="dual"' + (w > 0 ? ' disabled' : '') + '>' + (w > 0 ? '雙修・' + Math.ceil(w / 60000) + ' 分後' : '雙修') + '</button>' : '') + (p ? B('go', '指引', pt ? ' b2' : '') : '') + (comp(n) ? B('bye', '請回', ' b2') : '');
}
let EX = [];
function act(a, v) {
  if (a === 'close') return close(); if (a === 'down') { el.classList.remove('up'); return; }
  if (a === 'tab') { if (v === tab || !tabs().some(t => t.id === v)) return; tab = v; sel = ''; el.classList.remove('up'); render(); }
  else if (a === 'item') { if (!LS.includes(v)) return; sel = v; for (const b of $.gr.querySelectorAll('.pe')) b.classList.toggle('on', b.dataset.v === sel); card(); faces(); if (innerWidth <= 700 && innerHeight > 540) el.classList.add('up'); }
  else if (a === 'go') { if (PE(sel)) { XX.people.click('ppl-go', sel); close(); } } else if (a === 'bye') { XX.people.click('ppl-bye', sel); render(true); }
  else if (a === 'dual') { const id = partner(); if (id) { close(); XX.daolv.dual(id); } } else if (a === 'ex') { const x = EX[+v]; if (x) { close(); x.act(); } }
}
function open(t) {
  if (on || XX.state !== 'play') return false; ensure(); R.sync(); tab = tabs().some(q => q.id === t) ? t : 'all'; sel = ''; on = true; XX.setState('menu'); el.classList.add('on'); el.classList.remove('up'); D.body.classList.add('xh-modal'); tryq(() => D.pointerLockElement && D.exitPointerLock()); render(); $.gr.scrollTop = 0; return true;
}
function close() { if (!on) return true; on = false; el.classList.remove('on', 'up'); if (XX.state === 'menu') XX.setState('play'); if (!D.querySelector('.xh-panel.on,#xhBook.on,#xhSheet.on')) D.body.classList.remove('xh-modal'); return true; }
const back = () => { if (el && el.classList.contains('up')) el.classList.remove('up'); else close(); };
function step(dx, dy) { const c = [...$.gr.querySelectorAll('.pe')]; if (!c.length) return; const i = Math.max(0, LS.indexOf(sel)); let n = 1; while (n < c.length && c[n].offsetTop === c[0].offsetTop) n++; const j = Math.max(0, Math.min(c.length - 1, i + dx + dy * n)); if (j === i) return; sel = LS[j]; for (const b of c) b.classList.toggle('on', b.dataset.v === sel); c[j].scrollIntoView({ block: 'nearest' }); card(); faces(); }
const turn = d => { const A = tabs(), i = A.findIndex(t => t.id === tab); act('tab', A[(i + d + A.length) % A.length].id); };
addEventListener('keydown', e => { if (!on || e.altKey || e.ctrlKey || e.metaKey) return; const c = e.code; let hit = true; if (c === 'Escape') { if (!e.repeat) back(); } else if (c === 'ArrowLeft') step(-1, 0); else if (c === 'ArrowRight') step(1, 0); else if (c === 'ArrowUp') step(0, -1); else if (c === 'ArrowDown') step(0, 1); else if (c === 'KeyQ' || c === 'KeyE') turn(c === 'KeyQ' ? -1 : 1); else if (c === 'Enter' || c === 'NumpadEnter') { const b = $.ca.querySelector('.go:not([disabled])'); if (b && !e.repeat) b.click(); } else if (c !== 'Space') hit = false; if (hit) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
// 手指左右滑：換頁
let sx = 0, sy = 0; addEventListener('touchstart', e => { if (on) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true, capture: true }); addEventListener('touchend', e => { if (!on || el.classList.contains('up')) return; const t = e.changedTouches[0], dx = t.clientX - sx; if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(t.clientY - sy)) turn(dx < 0 ? 1 : -1); }, { passive: true, capture: true });
XX.on('state', v => { if (on && v !== 'play' && v !== 'paused' && v !== 'menu') close(); });
XX.renBook = { open, close, act, back, turn, step, render, tab: t => { TABS.splice(TABS.length - 1, 0, t); }, extra: f => extras.push(f), SAME, tie, all, today, get on() { return on; }, get sel() { return sel; }, get at() { return tab; } };
