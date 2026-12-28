// 99-saga-1b-ext.js — 第四章第一批要用的三種外掛步驟：tail 跟蹤、nail 聽聲找釘、clue 案卷與指認。介面見 docs/modules/wei.md。
//   這裡是能走完的簡單版。之後的檔（99-sw-wei-2-clue.js、99-sw-wei-3-nail.js）用同一個名字再登記一次就會換掉它；資料的寫法照舊。
//   三種都不扣任何東西、都能重來；做到哪裡記在 a（這條任務的記錄）與 wei.clue，重新載入接著做。
const XX = window.XX; if (!XX || !XX.saga || !XX.saga.kind) return;
const G = XX.saga, P = S.player, I = G._int, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const toast = m => { try { XX.ui.toast(G.t(m)); } catch (e) { /* hud */ } };
const arr = t => (Array.isArray(t) ? t : [t]);
const bye = (label) => ({ label: label || '記下', leave: true, act: () => null });

// =====================================================================================================
// 1. tail：跟在一個人後面走，不要太近，也不要跟丟。也可以被別的步驟借用：XX.saga.tail.start(spec, done)
//    spec { npc, path:[地點…], near 5, far 24, speed 2.6, t 開始時說的, seen 被發現時說的, lost 跟丟時說的 }
// =====================================================================================================
const TA = { on: null };
TA.start = function (spec, done) {
  TA.stop(); const c = G.place(spec.path[0]), L = spec.path.map(p => G.place(p)); let n = 0; for (let i = 1; i < L.length; i++) n += hyp(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z);
  TA.on = { spec, done, L, i: 1, len: n, walked: 0, sus: 0, away: 0, wait: 1.2, grace: 3, fig: I.mkFig(G.t(spec.npc).split('@')[0], c) };
  toast(spec.t || '跟在後面。離遠一點，別讓人回頭。'); return true;
};
TA.stop = function () { const r = TA.on; TA.on = null; if (r && r.fig) I.rmFig(r.fig); };
TA.fail = function (m) { TA.stop(); toast(m); };
TA.tick = function (dt) {
  const r = TA.on; if (!r) return; const f = r.fig, s = r.spec, d = hyp(P.x - f.x, P.z - f.z), near = s.near || 5, far = s.far || 24, b = r.L[r.i];
  if (r.grace > 0) r.grace -= dt; else if (d < near) { r.sus += dt; f.mv = 0; f.yaw = Math.atan2(P.x - f.x, P.z - f.z); if (r.sus > 1.6) TA.fail(s.seen || '人回過頭來，看見你了。等一會兒再跟。'); return; }
  r.sus = Math.max(0, r.sus - dt * .5); r.away = d > far ? r.away + dt : 0; if (r.away > 5) { TA.fail(s.lost || '人影不見了。回去再等一次。'); return; }
  if ((r.wait -= dt) > 0) { f.mv = 0; return; }
  const dx = b.x - f.x, dz = b.z - f.z, q = hyp(dx, dz), v = Math.min(q, (s.speed || 2.6) * dt);
  if (q < .8) { r.i++; r.wait = 1.1; if (r.i >= r.L.length) { const g = r.done; TA.stop(); if (g) g(); } return; }
  f.x += dx / q * v; f.z += dz / q * v; f.y = XX.groundY(f.x, f.z, f.y + 1.5); f.yaw = Math.atan2(dx, dz); f.mv = .7; r.walked += v;
};
TA.pct = () => (TA.on ? Math.round(TA.on.walked / Math.max(1, TA.on.len) * 100) : 0);
G.tail = TA;
G.kind('tail', {
  nodes: (id, st) => (TA.on ? [] : [{ key: 'go', npc: G.t(st.o.npc) + '@' + st.o.path[0], r: 14, label: '跟上去', act: () => { TA.start(st.o, () => G.finish(id, st)); } }]),
  tick: dt => TA.tick(dt), stop: () => TA.stop(), busy: () => !!TA.on, fig: () => TA.on && TA.on.fig,
  target: () => (TA.on ? TA.on.fig : undefined), line: () => (TA.on ? '（' + TA.pct() + '%）' : ''), win: () => TA.stop()
});

// =====================================================================================================
// 2. nail：一根看不見的釘。越近聲音越沉、地上的光圈越亮；三下：按住、往左轉、拔起。a.k = 做到第幾下（會存檔）
//    st.at = 大概在哪裡；o { p:[dx, dz] 離那裡多遠, name 釘的名字, say:[三下各說一句], hear 開始時說的 }
// =====================================================================================================
const HOLD = 1.2, STEP = ['按住釘尾', '往左轉半圈', '拔起'], N = { hold: 0, id: null, ping: 0, d: 99 };
const spot = st => { const c = G.place(st.at), o = st.o.p || [3.4, -2.6], x = c.x + o[0], z = c.z + o[1]; return { x, z, y: XX.groundY(x, z, c.y + 3), up: c.up }; };
function ping(k) {                               // k 0 遠 … 1 就在腳下
  try { if (!S.sfx || typeof AC === 'undefined' || !AC || AC.state !== 'running') return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = 520 - 400 * k; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.03 + .05 * k, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + .55); } catch (e) { /* audio */ }
}
function NEXT(id, st, a) { const i = a.k | 0, t = (st.o.say || [])[i]; a.k = i + 1; if (t) toast(t); if (a.k >= 3) G.finish(id, st); else G.save(); }
G.kind('nail', {
  nodes: (id, st, a) => (N.hold > 0 ? [] : [{ key: 'n', p: spot(st), r: 2.2, glow: N.d < 6 ? 1 : 0, label: STEP[clamp(a.k | 0, 0, 2)] + (st.o.name ? '・' + st.o.name : ''), act: () => { if ((a.k | 0) === 0) { N.hold = .001; N.id = id; toast('別動。手要穩。'); } else NEXT(id, st, a); } }]),
  start: (id, st) => { N.hold = 0; N.ping = 0; if (st.o.hear) toast(st.o.hear); },
  stop: () => { N.hold = 0; N.d = 99; },
  tick(dt, id, st, a) {
    const p = spot(st), d = N.d = hyp(P.x - p.x, P.z - p.z), k = clamp(1 - d / 16, 0, 1);
    if (N.hold > 0) { if (d > 2.8) { N.hold = 0; toast('手一鬆，它又沉下去了。'); return; } N.hold += dt; if (N.hold > HOLD) { N.hold = 0; NEXT(id, st, a); } return; }
    if (k > 0 && (N.ping -= dt) <= 0) { N.ping = 1.3 - .7 * k; ping(k); try { XX.fx.ring({ x: P.x, y: P.y + .08, z: P.z, r: 3.4 - 2.4 * k, element: k > .8 ? 'fire' : 'holy_zen', dur: .7, a: .25 + .6 * k }); } catch (e) { /* fx */ } }
  },
  target: (id, st) => { const p = G.place(st.at); return hyp(P.x - p.x, P.z - p.z) > 12 ? p : null; },      // 到了附近就不指了，自己聽
  line: (id, st, a) => (a.k ? '（' + a.k + '/3）' : N.d < 16 ? '　' + (N.d < 2.6 ? '就在腳下' : N.d < 6 ? '聲音很沉，很近了' : '聽得見一點聲音') : ''), busy: () => N.hold > 0
});

// =====================================================================================================
// 3. clue：案卷。o.mode 'book'：只翻開一次；'solve'：看證據、放到人身上、交出去
//    o { id, who:[人名…], n 3 要指幾個人, need 2 每人幾件, clues:[{ id, at, name, text, npc?, tail? }…], answer:{ 人:[撐得住的證據 id…] }, lie:[說謊的紙…],
//        judge '名字@地點', ask, right, once, wrong:{ 證據或人:一句 }, hint:[第二次, 第三次], sorry:{ 人:[…] }, sorryAt, desk 放案卷的地方, flag 'spy' }
//    進度在 wei.clue { id, seen:[], put:{ 人:[證據] }, bad, sorry }
// =====================================================================================================
const book = o => { const c = G.wei().clue, k = o.id || 'spy'; if (c.id !== k) { c.id = k; c.seen = []; c.put = {}; c.bad = 0; c.sorry = null; } return c; };
const D = (name, text, choices, why) => G.dlg(name, text, choices, why);
const nm = (o, k) => { const c = o.clues.find(q => q.id === k); return c ? c.name : k; };
const need = o => o.need || 2, full = (o, c) => { const L = Object.keys(c.put).filter(w => c.put[w].length); return L.length === (o.n || 3) && L.every(w => c.put[w].length === need(o)); };
/** 對不對：指的正好是那幾個人，每個人身上的證據都撐得住 */
const right = (o, c) => { const L = Object.keys(c.put).filter(w => c.put[w].length); return full(o, c) && L.every(w => o.answer[w] && c.put[w].every(k => o.answer[w].indexOf(k) >= 0)); };
function see(id, st, q) { const c = book(st.o); if (c.seen.indexOf(q.id) < 0) { c.seen.push(q.id); G.save(); if (c.seen.length === st.o.clues.length) setTimeout(() => toast('都看過了。把它們放到人身上，再去交案卷。'), 600); } }
function read(id, st, q) { see(id, st, q); const L = arr(typeof q.text === 'function' ? q.text(book(st.o)) : q.text); return G.pages(q.name, L, [bye()], '案卷'); }
/** 案卷：先選證據，再選人 */
function openBook(st) {
  const o = st.o, c = book(o), of = k => Object.keys(c.put).find(w => c.put[w].indexOf(k) >= 0), L = c.seen;
  const list = o.who.filter(w => (c.put[w] || []).length).map(w => w + '：' + c.put[w].map(k => nm(o, k)).join('、')).join('\n');
  const mark = k => (c.bad >= 3 && (o.lie || []).indexOf(k) >= 0 ? '（這張紙在說謊）' : '');
  const put = (k, w) => { const old = of(k); if (old) { c.put[old] = c.put[old].filter(x => x !== k); if (!c.put[old].length) delete c.put[old]; } if (w) (c.put[w] || (c.put[w] = [])).push(k); G.save(); return openBook(st); };
  const pickWho = k => D('案卷', '「' + nm(o, k) + '」\n\n放到誰身上？', o.who.map(w => { const n = (c.put[w] || []).length, mine = of(k) === w, over = !mine && (n >= need(o) || !n && Object.keys(c.put).length >= (o.n || 3)); return { label: w + (n ? '　' + n + '/' + need(o) : '') + (mine ? '・已在這裡' : ''), disabled: over, reason: n >= need(o) ? '已經有兩件' : '已經指了三個人', act: () => put(k, w) }; }).concat(of(k) ? [{ label: '先拿下來', act: () => put(k, null) }] : [], [{ label: '換一件', act: () => openBook(st) }]));
  return D('案卷', (list || '還沒有把任何一件放到人身上。') + '\n\n要指 ' + (o.n || 3) + ' 個人，每個人兩件撐得住的證據。' + (L.length < o.clues.length ? '\n還有 ' + (o.clues.length - L.length) + ' 處沒看。' : ''), L.map(k => ({ label: nm(o, k) + (of(k) ? ' → ' + of(k) : '') + mark(k), act: () => pickWho(k) })).concat([bye('收起案卷')]));
}
function hand(id, st) {
  const o = st.o, c = book(o), w = G.who(o.judge).name, back = [{ label: '再翻一次案卷', act: () => openBook(st) }, bye('我再想想')];
  if (c.sorry) return D(w, o.owe || '「先去跟人家說一聲。」', [bye('好')]);
  if (!full(o, c)) return D(w, o.ask || '「想好了，再拿來。」', back);
  return D(w, o.ask2 || '「就是這幾個人？」', [{ label: '「是。」', pri: true, act: () => {
    const z = G.state, fl = o.flag || 'spy';
    if (right(o, c)) { z.fl[fl] = Math.max(z.fl[fl] | 0, c.bad >= 2 ? 3 : c.bad ? 2 : 1); G.save(); return G.pages(w, arr(c.bad ? o.right : o.once || o.right), [{ label: '……', pri: true, act: () => { G.finish(id, st); return null; } }]); }
    c.bad++; const bad = Object.keys(c.put).find(n => !o.answer[n]) || null, k = bad ? c.put[bad][0] : Object.keys(c.put).map(n => c.put[n].find(x => o.answer[n].indexOf(x) < 0)).find(Boolean);
    if (bad && (o.sorry || {})[bad]) { c.sorry = bad; } G.save();
    const L = ['「這一件，你看清楚了嗎？」\n\n' + (o.wrong && (o.wrong[k] || o.wrong[bad]) || nm(o, k))]; if (c.bad >= 2 && o.hint) L.push(o.hint[Math.min(c.bad - 2, o.hint.length - 1)]);
    return G.pages(w, L, [bye('我再看一次')]);
  } }].concat(back));
}
G.kind('clue', {
  start: (id, st) => { if (st.o.mode !== 'book') book(st.o); },
  nodes(id, st) {
    const o = st.o; if (o.mode === 'book') return [{ key: 'b', p: o.at || st.at, label: o.label || '翻開案卷', act: () => G.pages('案卷', arr(o.text), [{ label: '收好', pri: true, act: () => { G.finish(id, st); return null; } }]) }];
    if (TA.on) return []; const c = book(o), L = [];
    for (const q of o.clues) if (c.seen.indexOf(q.id) < 0) {
      if (q.tail) L.push({ key: 'c' + q.id, npc: q.tail.npc + '@' + q.tail.path[0], r: 14, label: '跟上去', act: () => { TA.start(q.tail, () => { XX.ui.talk(read(id, st, q)); }); } });
      else L.push({ key: 'c' + q.id, npc: q.npc, p: q.npc ? null : q.at, label: q.npc ? (q.label || '打聽') + '・' + q.name : '查看・' + q.name, act: () => read(id, st, q) });
    }
    if (c.sorry) L.push({ key: 'sorry', npc: c.sorry + '@' + (o.sorryAt || st.at), label: '道歉', act: () => G.pages(c.sorry, o.sorry[c.sorry], [{ label: '「對不起。」', pri: true, act: () => { G.state.fl['wrong_' + c.sorry] = 1; c.sorry = null; G.save(); return null; } }]) });
    L.push({ key: 'desk', p: o.desk || st.at, glow: 0, quiet: c.seen.length < o.clues.length, label: '翻開案卷', act: () => openBook(st) });
    L.push({ key: 'judge', npc: o.judge, quiet: !full(o, c) || !!c.sorry, label: '呈上案卷', act: () => hand(id, st) });
    return L;
  },
  tick: dt => TA.tick(dt), stop: () => TA.stop(), busy: () => !!TA.on, fig: () => TA.on && TA.on.fig,
  target: () => (TA.on ? TA.on.fig : undefined),
  line(id, st) { const o = st.o; if (o.mode === 'book') return ''; if (TA.on) return '（跟著，別太近）'; const c = book(o), n = o.clues.length - c.seen.length; return c.sorry ? '　' + c.sorry + '在等你一句話' : n ? '（還有 ' + n + ' 處沒看）' : full(o, c) ? '　把案卷交給' + G.who(o.judge).name : '　把證據放到人身上'; },
  win(id, st) { const o = st.o; TA.stop(); if (o.mode === 'book') return; const c = book(o); c.seen = o.clues.map(q => q.id); c.put = {}; for (const w in o.answer) c.put[w] = o.answer[w].slice(0, need(o)); c.sorry = null; const k = o.flag || 'spy'; G.state.fl[k] = Math.max(G.state.fl[k] | 0, c.bad >= 2 ? 3 : c.bad ? 2 : 1); G.save(); },
  open: st => XX.ui.talk(openBook(st)), right, full
});
