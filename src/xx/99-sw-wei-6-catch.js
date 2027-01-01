// 99-sw-wei-6-catch.js — 第四章的幾種步驟：catch（三個地方同時抓人）、carry（一趟一趟搬）、count（數一數樹下的人）、both（兩家先去哪一家都可以）。
//   都不會失敗、不扣東西：慢了一步，門由同門擋著；數錯了，他們自己報一遍。做到哪裡記在 a.x。介面見 docs/modules/wei.md
//   XX.wei.count(字, 剩幾秒, 一共幾秒)：畫面上方那張數息的紙條；給 null 就收起來。跑、別動、坐船也用它
(() => {
'use strict';
const XX = window.XX, W = XX && XX.wei; if (!W || !XX.saga || !XX.saga.kind) return;
const G = XX.saga, I = G._int, P = S.player, D = document, KIT = XX.qzKit, RV = XX.rsite, rng = KIT && KIT.parts.rng, hyp = Math.hypot, PI = Math.PI, arr = t => (Array.isArray(t) ? t : [t]), toast = m => { try { XX.ui.toast(G.t(m)); } catch (e) { /* hud */ } };
const go = (label, act) => ({ label, pri: true, act }), next = f => { setTimeout(f, 0); return null; }, say = d => { if (d) XX.ui.talk(d); return null; }, face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

// ---- 數息的紙條 ----
const CT = { e: null, k: '' };
W.count = (t, left, all) => {
  if (t == null) { if (CT.e) CT.e.classList.remove('on'); CT.k = ''; return; }
  if (!CT.e) { const s = D.createElement('style'); s.textContent = `#weiCt{position:fixed;left:50%;top:calc(74px + env(safe-area-inset-top));transform:translateX(-50%);z-index:22;min-width:150px;padding:7px 18px 9px;text-align:center;pointer-events:none;color:#fbeed2;font:400 17px/1.35 "Kaiti TC","STKaiti","DFKai-SB","BiauKai","KaiTi","Noto Serif TC",serif;letter-spacing:.08em;background:linear-gradient(90deg,rgba(30,10,10,0),rgba(30,10,10,.78) 18%,rgba(30,10,10,.78) 82%,rgba(30,10,10,0));text-shadow:0 1px 3px #000;opacity:0;transition:opacity .35s}#weiCt.on{opacity:1}#weiCt b{font-size:30px;font-weight:400;padding:0 .16em;font-variant-numeric:tabular-nums}#weiCt i{display:block;height:3px;margin:5px auto 0;width:132px;background:rgba(255,232,190,.20)}#weiCt u{display:block;height:3px;width:100%;transform-origin:left;background:#e8b064}#weiCt.low u{background:#f06a48}#weiCt.low b{color:#ffb091}body:is(.xh-modal,.bt-scene) #weiCt{opacity:0}@media (max-height:480px),(max-width:640px){#weiCt{top:calc(56px + env(safe-area-inset-top));font-size:15px}#weiCt b{font-size:24px}}@media (max-width:480px) and (orientation:portrait){#weiCt{left:auto;right:6px;transform:none;top:calc(184px + env(safe-area-inset-top));min-width:120px;padding:6px 14px 8px}#weiCt i{width:104px}body:not(.touch) #weiCt{left:50%;right:auto;transform:translateX(-50%);top:374px}}`; D.head.appendChild(s); CT.e = D.createElement('div'); CT.e.id = 'weiCt'; CT.e.innerHTML = '<span></span><i><u></u></i>'; D.body.appendChild(CT.e); }
  const n = left == null ? '' : Math.max(0, Math.ceil(left)), f = all ? Math.max(0, Math.min(1, left / all)) : -1, k = t + n; if (CT.k !== k) { CT.k = k; CT.e.firstChild.innerHTML = ''; CT.e.firstChild.append(G.t(t)); if (n !== '') { const b = D.createElement('b'); b.textContent = n; CT.e.firstChild.append(b, '息'); } CT.e.classList.toggle('low', n !== '' && n <= 10 && all > 0); }
  CT.e.lastChild.style.visibility = f < 0 ? 'hidden' : 'visible'; if (f >= 0) CT.e.lastChild.firstChild.style.transform = 'scaleX(' + f.toFixed(3) + ')'; CT.e.classList.add('on');
};
XX.on('state', s => { if (s === 'title') W.count(null); });
// 一件跟著人走、放下去也看得見的東西
const thing = W.thing = (o, build) => (RV && RV.mover && KIT ? RV.mover(Object.assign({ x: 0, y: -900, z: 0, yaw: 0, r: 1, far: 70, solid: false, noSh: false, build }, o)) : null), drop = W.unthing = m => { if (m && RV) RV.moverOff(m); return null; };

// =====================================================================================================
// 1. catch。a.x { pick:[先後], got:{id:1 自己抓到|2 慢了}, fin:{id:1} }
// =====================================================================================================
const CA = { t: 0, all: 0, on: false, figs: {}, note: {}, warn: 0 };
const cx = a => { const x = a.x || (a.x = {}); x.pick = x.pick || []; x.got = x.got || {}; x.fin = x.fin || {}; return x; }, cur = (st, a) => { const x = cx(a), id = x.pick[x.pick.length - 1]; return id && !x.fin[id] ? st.o.list.find(q => q.id === id) : null; };
const helper = (st, a, q) => { const x = cx(a), L = st.o.list, h = st.o.helpers || ['{T}', '林岫'], first = x.pick[0], rest = L.filter(k => k.id !== first), i = rest.indexOf(q); return G.t(h[i < 0 ? 0 : i % h.length]); };
const clearC = () => { for (const k in CA.figs) for (const f of CA.figs[k]) I.rmFig(f); CA.figs = {}; CA.on = false; CA.note = {}; W.count(null); W.grip(false); };
function begin(st, a, id) { const x = cx(a); if (x.pick[x.pick.length - 1] !== id) x.pick.push(id); CA.all = CA.t = (st.o.sec || 40) + ((G.state.fl[st.o.flag || 'spy'] | 0) === 1 ? st.o.bonus | 0 : 0); CA.on = !x.got[id]; CA.warn = 0; CA.note = {}; G.save(); I.rebuild(); }
function choose(id, st, a) {
  const x = cx(a), o = st.o, left = o.list.filter(q => !x.fin[q.id]), n = left.length === o.list.length, who = o.who || '林岫', L = left.map(q => go('去' + q.name, () => {
    if (!n) { begin(st, a, q.id); return null; } const rest = o.list.filter(k => k !== q), h = o.helpers || ['{T}', '林岫'];
    return G.pages(who, [rest.map((k, i) => G.t(h[i % h.length]) + '去' + k.name + '。').join('\n') + '\n\n' + (o.go || '「門我們先擋著。你抓到了，就過來。」')], [go('跑', () => { begin(st, a, q.id); return null; })]);
  }));
  return G.pages(n ? who : o.who2 || who, arr(n ? o.ask || '「三個地方，三個人。你先去哪一邊？剩下的，我們先去擋門。」' : o.ask2 || '「還有' + (left.length === 1 ? '一個' : '兩個') + '。」'), L);
}
const caught = (q, f) => { if (!f) return; f.pose = 'kneel'; f.yaw = face(f, P); try { XX.fx.burst(f.x, f.y + 1, f.z, 1.2, 'earth', .5); } catch (e) { /* fx */ } W.snd('hit'); };
function grab(id, st, a, q) {
  const x = cx(a), late = x.got[q.id] === 2, h = helper(st, a, q), f = (CA.figs[q.id] || [])[0], t = s => String(s).split('{helper}').join(h); if (!late) { x.got[q.id] = 1; caught(q, f); } CA.on = false; W.count(null); G.save();
  const r4 = W.r4(), end = () => { x.fin[q.id] = 1; if (r4.spy.indexOf(q.id) < 0) r4.spy.push(q.id); G.save(); if (st.o.list.every(k => x.fin[k.id])) return next(() => { say(null); G.finish(id, st); }); I.rebuild(); return choose(id, st, a); };
  const L = late ? arr(q.late || st.o.late || '你到的時候，門已經被撞開。{helper}壓著他的手。\n「慢了一點。」{helper}說，「沒有全壞。」').map(t) : [arr(q.meet).map(t).join('\n'), arr(q.first).concat(q.hit || []).map(t).join('\n')]; if (q.tail) L.push(arr(q.tail).map(t).join('\n')); return G.pages(q.who, L, [go(q.go || '帶回去', end)]);
}
G.kind('catch', {
  start(id, st, a) { clearC(); const q = cur(st, a); if (q) begin(st, a, q.id); },
  nodes(id, st, a) {
    const q = cur(st, a), o = st.o; if (!q) return [{ key: 'ask', npc: (o.who || '林岫') + '@=' + (o.askAt || 'w:5,-17'), label: o.who || '林岫', act: () => choose(id, st, a) }];
    const late = cx(a).got[q.id] === 2; return [{ key: 'c' + q.id, p: { x: q.p[0], z: q.p[1], y: G.place(q.at).y }, r: 3, label: late ? '過去看看' : o.label || '抓住他的手', act: () => grab(id, st, a, q) }];
  },
  tick(dt, id, st, a) {
    const o = st.o, x = cx(a), q = cur(st, a); for (const k of o.list) {
      const at = G.place(k.at), d = hyp(P.x - at.x, P.z - at.z), F = CA.figs[k.id], show = x.pick.length > 0 && d < 90;
      if (show && !F) { const y = at.y, f = I.mkFig(k.who, { x: k.p[0], z: k.p[1], y, yaw: k.yaw == null ? face({ x: k.p[0], z: k.p[1] }, at) + PI * .8 : k.yaw }, { pose: x.got[k.id] ? 'kneel' : k.pose === 'crouch' ? 'kneel' : k.pose || 'idle' }), L = CA.figs[k.id] = [f]; if (x.pick[0] !== k.id || x.got[k.id] === 2) L.push(I.mkFig(helper(st, a, k), { x: k.help[0], z: k.help[1], y, yaw: face({ x: k.help[0], z: k.help[1] }, f) }, { pose: 'guard' })); }
      else if (!show && F) { for (const f of F) I.rmFig(f); delete CA.figs[k.id]; }
    }
    if (!q) return; const at = G.place(q.at), d = hyp(P.x - at.x, P.z - at.z); if (q.note && d < (q.noteR || 25) && !CA.note[q.id]) { CA.note[q.id] = 1; if (!x.got[q.id]) toast(q.note); }
    if (!CA.on) return; CA.t -= dt; W.count(q.name + '　', CA.t, CA.all); if (CA.t < 10 && Math.ceil(CA.t) !== CA.warn) { CA.warn = Math.ceil(CA.t); W.snd('step'); }
    if (CA.t <= 0) { CA.on = false; W.count(null); x.got[q.id] = 2; const r = W.r4(); r.lamp = Math.min(4, (r.lamp | 0) + 1); G.save(); W.snd('crack'); if (W.air) W.air.flash = .8; toast(o.lateT || '慢了一步。燈裂了一道紋。'); const F = CA.figs[q.id]; if (F && F.length < 2) { const f = F[0]; f.pose = 'kneel'; F.push(I.mkFig(helper(st, a, q), { x: q.help[0], z: q.help[1], y: f.y, yaw: face({ x: q.help[0], z: q.help[1] }, f) }, { pose: 'guard' })); } else if (F) F[0].pose = 'kneel'; I.rebuild(); }
  },
  stop: clearC, busy: () => CA.on, fig: () => null,
  target(id, st, a) { const q = cur(st, a); return q ? { x: q.p[0], z: q.p[1], y: G.place(q.at).y, up: true } : undefined; },
  line(id, st, a) { const q = cur(st, a), x = cx(a); return !q ? '　先選一邊' : x.got[q.id] ? '　' + q.name + '，過去看看' : '　' + (q.near && hyp(P.x - q.p[0], P.z - q.p[1]) < (q.noteR || 25) ? q.near : q.name) + '（還有 ' + Math.max(0, Math.ceil(CA.t)) + ' 息）'; },
  win(id, st, a) { const x = cx(a), r = W.r4(); for (const q of st.o.list) { if (!x.got[q.id]) x.got[q.id] = 1; x.fin[q.id] = 1; if (r.spy.indexOf(q.id) < 0) r.spy.push(q.id); } clearC(); }, rt: CA
});

// =====================================================================================================
// 2. carry、count：先寫成「一段事」，單獨用是一步，放進 both 就是其中一家
//    一段事：{ start, nodes(c), tick(dt, c), stop, busy, line(c), at(c) }；c = { o, s 進度, done() }
// =====================================================================================================
const box = (b, x, y, z, a) => { const M = KIT.M; b.push(x, y, z, a || 0); b.mat(M.WOOD, [.50, .33, .19]); b.box(0, 0, 0, .46, .25, .32, { ch: .014 }); b.mat(M.WOOD, [.34, .20, .11]); b.box(0, .245, 0, .49, .035, .35, { ch: .01 }); for (const s of [-1, 1]) b.box(s * .15, -.004, 0, .035, .262, .335); b.mat(M.CLOTH, [.70, .16, .11]); b.box(0, .04, .163, .12, .15, .006); b.box(0, .04, -.163, .12, .15, .006); b.pop(); };
const CR = { hold: 0, m: null, pile: null, boat: null, k: -1, help: [], c: null };
const STACK = (n, w) => b => { for (let i = 0; i < n; i++) { const L = i / w | 0, j = i % w; box(b, (j - (w - 1) / 2) * .54 + (L & 1 ? .06 : 0), L * .285, (L & 1 ? .02 : -.02), (i * 37 % 7 - 3) * .02); } };
const carry = {
  init(c) { const o = c.o, n = o.n || 4, per = o.per || 2, k = c.s.k | 0, A = G.place(o.from), B = G.place(o.to); if (CR.k === k && CR.c === c.s) return; CR.k = k; CR.c = c.s; CR.pile = drop(CR.pile); CR.boat = drop(CR.boat); const l = (n - k) * per - (CR.hold ? per : 0); if (l > 0) CR.pile = thing({ x: A.x, y: A.y, z: A.z, yaw: o.yaw || 0, r: 1.6 }, STACK(l, 4)); if (k > 0) CR.boat = thing({ x: B.x, y: B.y, z: B.z, yaw: o.yaw2 || 0, r: 1.6 }, STACK(k * per, 4)); },
  put() { if (!CR.hold) return; CR.hold = 0; CR.m = drop(CR.m); XX.move.mods.weiCarry = 1; delete XX.move.mods.weiCarry; W.grip(false); },
  nodes(c) {
    const o = c.o, s = c.s, A = G.place(o.from), B = G.place(o.to), nm = o.label || '箱子', n = o.n || 4;
    if (o.open && !s.open) return [{ key: 'open', npc: o.who + '@=' + (o.whoAt || o.from), label: o.who, act: () => G.pages(o.who, arr(o.open), [go(o.go || '我來搬。', () => { s.open = 1; G.save(); I.rebuild(); return null; })]) }];
    if ((s.k | 0) >= n) return [{ key: 'close', npc: o.who + '@=' + (o.whoAt || o.from), label: o.who, act: () => G.pages(o.who, arr(o.close), [go(o.end || '「嗯。」', () => { c.done(); return null; })]) }];
    return CR.hold ? [{ key: 'put', p: { x: B.x, y: B.y, z: B.z }, r: 3, label: '放下' + nm, act: () => { carry.put(); s.k = (s.k | 0) + 1; G.save(); W.snd('step'); const t = (o.lines || [])[s.k - 1]; if (t) toast(t); carry.init(c); I.rebuild(); if (s.k >= n && !o.close) c.done(); return null; } }]
      : [{ key: 'get', p: { x: A.x, y: A.y, z: A.z }, r: 3, label: '搬起' + nm, act: () => { if (P.fly || S.horse) { toast('先下來，才搬得動。'); return null; } CR.hold = 1; W.grip('手上抱著' + nm + '，先放下再說'); CR.m = thing({ r: .8, far: 40 }, STACK(o.per || 2, 1)); CR.k = -1; carry.init(c); I.rebuild(); return null; } }];
  },
  tick(dt, c) {
    const o = c.o, A = G.place(o.from), B = G.place(o.to), d = Math.min(hyp(P.x - A.x, P.z - A.z), hyp(P.x - B.x, P.z - B.z)); if (d > 110) { if (CR.help.length) carry.away(); if (CR.hold) { carry.put(); CR.k = -1; toast((o.label || '箱子') + '留在路上了。回去再搬。'); I.rebuild(); } return; }
    if (d < 90) carry.init(c); if (CR.hold) { XX.move.mods.weiCarry = .8; if (CR.m) { const h = (HERO.height || 1.69), y = P.yaw, f = .40; CR.m.x = P.x + Math.sin(y) * f; CR.m.z = P.z + Math.cos(y) * f; CR.m.y = P.y + h * .50; CR.m.yaw = y; CR.m.hide = false; } if (d > 60) { carry.put(); CR.k = -1; toast((o.label || '箱子') + '留在路上了。回去再搬。'); I.rebuild(); } }
    const n = c.s.open === undefined && o.open ? 0 : W.q() ? 2 : 1; while (CR.help.length < n && (c.s.k | 0) < (o.n || 4)) { const i = CR.help.length, f = I.mkFig((o.hands || ['丹宗弟子'])[i % (o.hands || [1]).length], { x: A.x + 1 + i, z: A.z + 1.4 + i, y: A.y }, { look: 'man,young,' + (i ? 'green' : 'teal') + ',topknot' }); f.wei = 1; CR.help.push({ f, u: i * .5, m: thing({ r: .8, far: 40 }, STACK(1, 1)) }); }
    for (let i = 0; i < CR.help.length; i++) { const h = CR.help[i], f = h.f, L = hyp(A.x - B.x, A.z - B.z) || 1; h.u = (h.u + dt * 1.5 / L / 2) % 1; const w = h.u < .5 ? h.u * 2 : 2 - h.u * 2, s = (i ? 1 : -1) * 1.3, nx = -(B.z - A.z) / L * s, nz = (B.x - A.x) / L * s; f.x = A.x + (B.x - A.x) * w + nx; f.z = A.z + (B.z - A.z) * w + nz; f.y = XX.groundY(f.x, f.z, A.y + 3); f.yaw = h.u < .5 ? face(A, B) : face(B, A); f.mv = .5; if (h.m) { h.m.hide = h.u >= .5; h.m.x = f.x + Math.sin(f.yaw) * .4; h.m.z = f.z + Math.cos(f.yaw) * .4; h.m.y = f.y + .88; h.m.yaw = f.yaw; } }
  },
  away() { for (const h of CR.help) { I.rmFig(h.f); drop(h.m); } CR.help = []; },
  stop() { carry.put(); carry.away(); CR.pile = drop(CR.pile); CR.boat = drop(CR.boat); CR.k = -1; CR.c = null; }, busy: () => !!CR.hold,
  line: c => (c.o.open && !c.s.open || (c.s.k | 0) >= (c.o.n || 4) ? '' : '（' + (c.s.k | 0) + '/' + (c.o.n || 4) + '）'), at: c => (CR.hold ? G.place(c.o.to) : null), rt: CR
};

// ---- 數人：兩排靠著槍的人（十七個，加上石破天和秦芷是十九個），樹苗旁蹲著一個，後面石頭上坐著一個 ----
const CO = { figs: [], m: null, c: null, w: 0 };
const spots = o => { const L = [], x0 = o.x0 == null ? 890.9 : o.x0, dx = o.dx || 1.35; o.rows.forEach(([z, n], r) => { for (let i = 0; i < n; i++) L.push({ x: x0 + (o.sh || [0, 0])[r] + i * dx, z, r, i }); }); return L.map((p, k) => { const h = o.hide || {}; return h[k] ? Object.assign(p, h[k]) : p; }); };
const count = {
  show(c) {
    if (CO.figs.length) return; const o = c.o, L = spots(o), s0 = G.place(o.at), cl = ['man,young,green,topknot', 'man,young,teal,headband', 'woman,young,green,bun', 'man,old,grey,topknot', 'man,young,olive,headband'];      /* 五種樣子輪著用：每一種都要佔一格調色盤 */ CO.c = c.s;
    CO.figs = L.map((p, k) => { const y = p.y == null ? XX.groundY(p.x, p.z, s0.y + 3) + (p.up || 0) : p.y, f = I.mkFig(p.who || o.sect || '翠微弟子', { x: p.x, y, z: p.z, yaw: p.yaw == null ? face(p, s0) + ((k * 7) % 5 - 2) * .06 : p.yaw }, { look: cl[(k * 7 + (k / 5 | 0)) % 5], pose: p.pose || 'idle', far: 90 }); f.wei = 1; f.name = ''; f.title = ''; p.y = y; return f; });
    CO.m = thing({ x: s0.x, y: s0.y, z: s0.z, yaw: 0, r: 9, far: 120 }, b => {
      const M = KIT.M, rr = rng(.37); L.forEach((p, k) => { if (p.pose) return; const x = p.x - s0.x + .30, z = p.z - s0.z + .10, y = p.y - s0.y, l = ((k * 13) % 7 - 3) * .012; b.mat(M.WOOD, [.38, .26, .16]); b.pole([x, y, z], [x + l * 2.3, y + 2.15, z - .04], .019, .015, 6); b.mat(M.IRON || M.BRONZE, [.80, .82, .84]); b.pole([x + l * 2.3, y + 2.13, z - .04], [x + l * 2.6, y + 2.44, z - .045], .034, .002, 5); b.mat(M.CLOTH, [.72, .10, .07]).aux(1); b.lump(x + l * 2.3, y + 2.10, z - .04, .04, .035, .04, 7, 4, .1, rr); b.sheet((u, v) => [x + l * 2.3 + .02 + u * (.13 + .03 * Math.sin(k)), y + 2.10 - v * .30 - u * .05, z - .04 + .035 * Math.sin(u * 5 + k)], 3, 3, .2, .2); });
      for (const p of L) if (p.pose === 'kneel') { const x = p.x - s0.x - .55, z = p.z - s0.z - .5; b.mat(M.WOOD, [.36, .27, .17]); b.pole([x, 0, z], [x + .05, 1.15, z], .022, .010, 6); b.mat(M.LEAF || M.CLOTH, [.24, .46, .18]).aux(1); for (let i = 0; i < 9; i++) { const a = i * 2.4; b.lump(x + .04 + Math.sin(a) * .20, .62 + i * .07, z + Math.cos(a) * .20, .13, .06, .11, 6, 4, .3, rr); } b.mat(M.CLOTH, [.30, .22, .15]); b.lump(x, .02, z, .30, .07, .30, 9, 4, .3, rr); } else if (p.up) { b.mat(M.STONE, [.62, .63, .60]); b.lump(p.x - s0.x, p.up * .42, p.z - s0.z, .72, p.up * .60, .56, 12, 7, .22, rr); }
    });
  },
  hide() { for (const f of CO.figs) I.rmFig(f); CO.figs = []; CO.m = drop(CO.m); CO.c = null; },
  nodes(c) {
    const o = c.o, s = c.s, key = !s.open && o.open ? 'open' : 'num', who = o.who || '石破天', at = who + '@=' + o.at, fin = (h, L) => G.pages(who, L.concat(arr(o.close || [])), [go(o.end || '「我記住了。」', () => { if (h && o.bond !== 0) G.addBond(who, null, 'help'); c.done(); return null; })]);
    if (key === 'open') return [{ key, npc: at, label: who, act: () => G.pages(who, arr(o.open), [go(o.go || '我數數看。', () => { s.open = 1; G.save(); I.rebuild(); return null; })]) }];
    const q = o.num || { p: 'w:897,465' }, N = o.ans || 19; return [{ key: 'num', npc: at, p: undefined, label: q.label || '數一數', act: () => G.pages(who, arr(q.ask || '「幾個人？」'), [N - 2, N - 1, N, N + 1].map(n => ({ label: CNN(n), act: () => (n === N ? fin(true, arr(o.right || '「' + CNN(N) + '。」你說。他點頭。\n「一個都沒少。」')) : (count.call(), fin(false, arr(o.wrong || '他沒有說你錯。他轉過去，喊了一聲。\n一、二、三……\n最後一聲：「' + CNN(N) + '！」')))) })).concat([{ label: '再看一眼', leave: true, act: () => null }])) }];
  },
  call() { CO.figs.forEach((f, i) => setTimeout(() => { if (CO.figs.indexOf(f) < 0) return; if (f.pose === 'idle') { f.pose = 'cheer'; setTimeout(() => { if (f.pose === 'cheer') f.pose = 'idle'; }, 700); } W.snd('step', { pan: (i % 9 - 4) / 6 }); }, i * 160)); },
  tick(dt, c) { const p = G.place(c.o.at), d = hyp(P.x - p.x, P.z - p.z); if (d < 80 && Math.abs(P.y - p.y) < 60) count.show(c); else if (d > 100) count.hide(); }, stop: () => count.hide(), busy: () => false, line: c => (c.s.open && !c.s.done ? '　走近一點，慢慢數' : ''), at: () => null, rt: CO
};
const CNN = n => { const d = '零一二三四五六七八九'; return n < 10 ? d[n] : (n < 20 ? '' : d[n / 10 | 0]) + '十' + (n % 10 ? d[n % 10] : ''); };
const PART = { carry, count }; W.parts = PART;
for (const k of ['carry', 'count']) { const p = PART[k], C = (id, st, a) => ({ o: st.o, s: a.x || (a.x = {}), done: () => G.finish(id, st) }); G.kind(k, { nodes: (id, st, a) => p.nodes(C(id, st, a)), tick: (dt, id, st, a) => p.tick(dt, C(id, st, a)), stop: p.stop, busy: p.busy, line: (id, st, a) => p.line(C(id, st, a)), target: (id, st, a) => p.at(C(id, st, a)) || undefined, rt: p.rt }); }

// =====================================================================================================
// 3. both：幾家都要去，先後隨意。o.parts [{ id, kind, name, at, … }]；a.x { done:{id:1}, p:{id:進度} }
// =====================================================================================================
const bx = a => { const x = a.x || (a.x = {}); x.done = x.done || {}; x.p = x.p || {}; return x; }, sub = (id, st, a, q) => { const x = bx(a); return { o: q, s: x.p[q.id] || (x.p[q.id] = {}), done: () => { if (x.done[q.id]) return; x.done[q.id] = 1; delete x.p[q.id]; PART[q.kind].stop(); if (q.eff) G.apply(q.eff); if (q.aid) W.aid(q.aid, 1); G.save(); I.rebuild(); if (st.o.parts.every(k => x.done[k.id])) setTimeout(() => G.finish(id, st), 0); } }; }, todo = (st, a) => st.o.parts.filter(q => !bx(a).done[q.id]);
G.kind('both', {
  nodes: (id, st, a) => todo(st, a).reduce((L, q) => L.concat(PART[q.kind].nodes(sub(id, st, a, q)).map(n => Object.assign(n, { key: q.id + n.key }))), []),
  tick(dt, id, st, a) { for (const q of todo(st, a)) PART[q.kind].tick(dt, sub(id, st, a, q)); }, stop: () => { carry.stop(); count.stop(); }, busy: () => carry.busy(),
  line(id, st, a) { return '（' + st.o.parts.map(q => (bx(a).done[q.id] ? '✓' : '') + (q.name || q.id) + (bx(a).done[q.id] ? '' : PART[q.kind].line(sub(id, st, a, q)).replace(/^（|）$/g, ' '))).join('・') + '）'; },
  target(id, st, a) { for (const q of todo(st, a)) { const t = PART[q.kind].at(sub(id, st, a, q)); if (t) return t; } return undefined; },
  win(id, st, a) { for (const q of todo(st, a)) { if (q.eff) G.apply(q.eff); if (q.aid) W.aid(q.aid, 1); bx(a).done[q.id] = 1; } }
});
})();
