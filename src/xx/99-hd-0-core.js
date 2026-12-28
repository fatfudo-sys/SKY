// 99-hd-0-core.js — 鎮上限時小活動的共用骨架：倒數、分數條、結算卡、謝禮（每日有上限）、存檔、開始與中止
//   XX.hd { cur, start(def), stop(), abort(why), left(id), rec(id), add(id), low(), … }　說明見 docs/modules/hd.md
//   def = { id, name, seal, T, area(P) → 出界幾公尺（≤0 在裡面）, ready() → 模型好了沒, begin(), play(), tick(dt, t, 進度), clean(), finish() → 結算卡, hud(H) }
//   只有進行中才有事做；這裡的東西都只在自己這邊，不經連線
(() => {
'use strict';
const XX = window.XX; if (!XX || !XX.game || !XX.reg) return;
const P = S.player, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, KEY = 'hd_v1', CAP = 3;
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };

// ---- 存檔：{ v, day, n:{ 活動: 今日領過幾次 }, r:{ 活動: [最高分, 玩過幾次, 近來的手感] } }；缺了、壞了就當沒有 ----
const num = (v, a, b, d) => { v = +v; return isFinite(v) ? clamp(v, a, b) : d; };
const dayKey = () => { const d = new Date(); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
let SV = null;
function load() {
  let v = null; try { v = XX.save.get(KEY, null); } catch (e) { v = null; } if (!v || typeof v !== 'object' || Array.isArray(v)) v = {};
  SV = { v: 1, day: num(v.day, 0, 1e7, 0) | 0, n: {}, r: {} };
  for (const id of ['mole', 'hare']) {
    SV.n[id] = num(v.n && v.n[id], 0, 99, 0) | 0; const r = v.r && Array.isArray(v.r[id]) ? v.r[id] : [];
    SV.r[id] = [num(r[0], 0, 99999, 0) | 0, num(r[1], 0, 99999, 0) | 0, num(r[2], 0, 999, 0)];
  }
}
load();
const save = () => { try { XX.save.set(KEY, SV); } catch (e) { /* storage */ } };
function today() { const k = dayKey(); if (!(SV.day >= k && SV.day <= k + 1)) { SV.day = k; for (const i in SV.n) SV.n[i] = 0; } return SV.n; }

// ---- 介面：上方一條、起手的大字、結束的一張紙 ----
const css = document.createElement('style');
css.textContent = `#hdBar{position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);z-index:44;display:none;align-items:center;gap:14px;padding:6px 18px 6px 8px;pointer-events:none;color:#fff3da;font:600 14px/1.2 "Noto Serif TC","Songti TC",serif;background:linear-gradient(180deg,rgba(38,28,18,.86),rgba(20,14,9,.86));border:1px solid rgba(201,163,82,.7);border-radius:32px;box-shadow:0 4px 16px rgba(0,0,0,.35),inset 0 0 0 2px rgba(0,0,0,.35);white-space:nowrap}
#hdBar.on{display:flex}#hdBar .ck{position:relative;flex:none;width:50px;height:50px;border-radius:50%;background:conic-gradient(#e9c469 var(--k,360deg),rgba(255,240,205,.14) 0);display:grid;place-items:center}
#hdBar .ck::before{content:'';position:absolute;inset:4px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#3b2c1c,#17100a)}#hdBar .ck b{position:relative;font:800 21px/1 "Noto Serif TC",serif;font-variant-numeric:tabular-nums}
#hdBar.hot .ck{background:conic-gradient(#e8604a var(--k,360deg),rgba(255,240,205,.14) 0)}#hdBar.hot .ck b{color:#ffb3a0;animation:hdPulse .5s infinite alternate}@keyframes hdPulse{to{transform:scale(1.14)}}
#hdBar .nm{font-size:12px;letter-spacing:.18em;color:#e2d3ac}#hdBar .sc{display:flex;align-items:baseline;gap:8px;margin-top:1px}#hdBar .sc b{font:800 25px/1.05 "Noto Serif TC",serif;font-variant-numeric:tabular-nums;color:#ffe7a6;text-shadow:0 1px 3px #000}#hdBar .sc small{font-size:12px;color:#d9c9a4}
#hdBar .cb{width:0;margin-left:-14px;overflow:hidden;text-align:center;opacity:0;transform:scale(.8);transition:opacity .2s,transform .12s,width .2s,margin .2s}#hdBar .cb.on{width:56px;margin-left:0;opacity:1;transform:none}#hdBar .cb.hit{transform:scale(1.3)}#hdBar .cb b{display:block;font:900 22px/1 "Noto Serif TC",serif;color:#ff9d63;text-shadow:0 1px 2px #000}#hdBar .cb small{font-size:11px;letter-spacing:.2em;color:#ffd9b8}
#hdBar .vs{display:none;align-items:center;gap:12px}#hdBar.duel .sc,#hdBar.duel .cb{display:none}#hdBar.duel .vs{display:flex}#hdBar .vs span{display:flex;flex-direction:column;align-items:center;min-width:56px;font-size:12px;letter-spacing:.08em;color:#e2d3ac}#hdBar .vs b{font:800 25px/1.05 "Noto Serif TC",serif;color:#ffe7a6;transition:transform .15s}#hdBar .vs span+i+span b{color:#ffb7a6}#hdBar .vs b.hit{transform:scale(1.35)}#hdBar .vs i{font:900 15px/1 "Noto Serif TC",serif;color:#c9a352}
#hdBig{position:fixed;left:50%;top:33%;z-index:44;transform:translate(-50%,-50%);pointer-events:none;display:none;text-align:center;color:#fff3da;font:900 84px/1.1 "LXGW WenKai TC","BiauKai","DFKai-SB","KaiTi","Noto Serif TC",serif;text-shadow:0 0 3px #2a130a,0 0 14px rgba(40,16,6,.9),0 4px 10px rgba(0,0,0,.6)}#hdBig small{display:block;font:600 17px/1.6 "Noto Serif TC",serif;letter-spacing:.12em;text-shadow:0 0 3px #000,0 1px 6px #000}
#hdBig.pop{animation:hdPop .5s cubic-bezier(.2,1.6,.4,1)}@keyframes hdPop{from{transform:translate(-50%,-50%) scale(1.9);opacity:0}}
#hdCard{position:fixed;left:50%;top:44%;z-index:46;transform:translate(-50%,-50%) rotate(-1.2deg);pointer-events:none;display:none;width:min(390px,88vw);padding:20px 26px 22px;color:#2c2118;background:radial-gradient(120% 90% at 20% 0,#fcf5e2,#efe1c1 70%,#e0cb9d);border:1px solid #7d6233;border-radius:4px;box-shadow:0 18px 60px rgba(0,0,0,.5),inset 0 0 0 5px rgba(255,255,255,.18),inset 0 0 0 6px rgba(120,86,40,.35);font:500 15px/1.6 "Noto Serif TC","Songti TC",serif}
#hdCard.on{display:block;animation:hdIn .45s cubic-bezier(.2,1.3,.4,1)}@keyframes hdIn{from{opacity:0;transform:translate(-50%,-38%) rotate(3deg) scale(.86)}}#hdCard h3{margin:0;font-size:14px;letter-spacing:.3em;color:#7b5a2c}#hdCard .big{font:900 44px/1.15 "Noto Serif TC",serif;color:#5a2317}#hdCard .big small{font-size:16px;margin-left:6px;color:#7b5a2c}#hdCard ul{list-style:none;margin:8px 0 0;padding:8px 0 0;border-top:1px dashed rgba(90,60,30,.45)}#hdCard li{display:flex;justify-content:space-between}#hdCard li b{font-variant-numeric:tabular-nums}#hdCard .rw{margin-top:8px;color:#8a3a20;font-weight:700}
#hdCard .gr{position:absolute;right:20px;top:18px;width:74px;height:74px;border:4px solid #b23a2c;border-radius:12px;color:#b23a2c;display:grid;place-items:center;font:900 44px/1 "LXGW WenKai TC","KaiTi","Noto Serif TC",serif;transform:rotate(9deg);opacity:.9;animation:hdStamp .35s .35s both cubic-bezier(.3,1.4,.5,1)}@keyframes hdStamp{from{opacity:0;transform:rotate(24deg) scale(2.4)}}
body.hd-on #xhTg{visibility:hidden}body:is(.xh-modal,.bt-scene) :is(#hdBar,#hdBig),body:not([data-xs=play]) :is(#hdBig){visibility:hidden}
#xtStack #hdBar{position:static;transform:none;order:-1;padding:3px 13px 3px 4px;gap:10px;flex:none}#xtStack #hdBar .ck{width:40px;height:40px}#xtStack #hdBar .ck b{font-size:17px}#xtStack #hdBar :is(.sc b,.vs b){font-size:20px}#xtStack #hdBar .nm{display:none}
body.touch #hdBig{font-size:56px;top:36%}body.touch #hdBig small{font-size:14px}@media (max-height:460px){#hdCard{top:50%;padding:12px 22px 12px;font-size:13.5px;line-height:1.45}#hdCard .big{font-size:32px}#hdCard .gr{width:58px;height:58px;font-size:34px;top:12px}}`;
document.head.appendChild(css);
const H = { bar: null, big: null, card: null, stop: null, last: {} };
function dom() {
  if (H.bar) return; const mk = (id, h) => { const e = document.createElement('div'); e.id = id; e.innerHTML = h; document.body.appendChild(e); return e; };
  H.bar = mk('hdBar', '<div class="ck"><b></b></div><div><div class="nm"></div><div class="sc"><b>0</b><small></small></div><div class="vs"><span><b>0</b><em style="font-style:normal"></em></span><i>比</i><span><b>0</b><em style="font-style:normal"></em></span></div></div><div class="cb"><b></b><small>連中</small></div>');
  H.big = mk('hdBig', ''); H.card = mk('hdCard', ''); H.card.setAttribute('role', 'status'); const q = s => H.bar.querySelector(s); H.ck = q('.ck'); H.sec = q('.ck b'); H.nm = q('.nm'); H.sc = q('.sc b'); H.sub = q('.sc small'); H.cb = q('.cb'); H.cbn = q('.cb b'); [H.a, H.b] = H.bar.querySelectorAll('.vs b'); [H.an, H.bn] = H.bar.querySelectorAll('.vs em');
}
const put = (el, k, v) => { if (H.last[k] === v) return false; H.last[k] = v; el.textContent = v; return true; }, kick = el => { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 130); };
let bigT = 0; function big(t, sub, sec) { dom(); H.big.innerHTML = ''; H.big.append(t); if (sub) { const s = document.createElement('small'); s.textContent = sub; H.big.append(s); } H.big.style.display = 'block'; H.big.classList.remove('pop'); void H.big.offsetWidth; H.big.classList.add('pop'); bigT = sec || .9; }
// 停手鈕：沿用「結束練習」那顆鈕的編號，觸控的排位、手把的快捷選單就都認得；兩件事不會同時進行
function stopBtn(on) {
  if (on && !H.stop) { const b = H.stop = document.createElement('button'); b.type = 'button'; b.id = 'xxBondStop'; b.textContent = '收手'; b.style.cssText = 'position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:40;min-height:32px;padding:4px 18px;touch-action:manipulation;border-radius:16px;border:1px solid rgba(236,211,145,.6);background:rgba(40,28,16,.74);color:#fff0cf;font:700 13px/1.2 "Noto Serif TC",serif;letter-spacing:.16em;cursor:pointer';
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); HD.abort('quit'); }); b.addEventListener('pointerdown', e => e.stopPropagation()); document.body.appendChild(b); }
  else if (!on && H.stop) { H.stop.remove(); H.stop = null; }
}
function bar(on) { if (!on) { if (H.bar) H.bar.classList.remove('on'); return; } dom(); H.last = {}; const st = document.getElementById('xtStack'), par = document.body.classList.contains('touch') && st ? st : document.body; if (H.bar.parentNode !== par) par.appendChild(H.bar); H.bar.className = 'on' + (cur.def.duel ? ' duel' : ''); H.nm.textContent = cur.def.name; H.cb.className = 'cb'; }
function time() { const c = cur, s = Math.max(0, Math.ceil(c.T - c.t)); if (put(H.sec, 's', String(s)) && s <= 5 && s > 0 && c.ph === 'play') XX.hd.snd('tick'); const k = Math.round(360 * clamp(1 - c.t / c.T, 0, 1) / 3) * 3; if (H.last.k !== k) { H.last.k = k; H.ck.style.setProperty('--k', k + 'deg'); } const hot = s <= 10; if (H.last.hot !== hot) { H.last.hot = hot; H.bar.classList.toggle('hot', hot); } }

// ---- 聲音：幾個短音，跟著遊戲的音效開關 ----
let AC2 = null; const NOTE = { tick: [[880, 0, .07, .05]], go: [[523, 0, .12, .09], [784, .1, .22, .09]], end: [[392, 0, .5, .12], [196, 0, .9, .12]], good: [[660, 0, .07, .06], [990, .05, .1, .06]], gold: [[784, 0, .1, .07], [1175, .07, .12, .07], [1568, .14, .24, .06]], bad: [[220, 0, .16, .09], [165, .1, .22, .09]], pop: [[180, 0, .07, .05]], squeak: [[1900, 0, .06, .035], [2500, .05, .05, .03]], bell: [[2093, 0, .3, .012], [3140, .02, .22, .008]] };
function snd(k, v) { if (!S.sfx) return; try { AC2 = AC2 || (typeof AC !== 'undefined' && AC) || new AudioContext(); const t = AC2.currentTime; for (const [f, d, l, g] of NOTE[k] || []) { const o = AC2.createOscillator(), G = AC2.createGain(); o.type = k === 'bad' || k === 'pop' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f, t + d); if (k === 'squeak') o.frequency.exponentialRampToValueAtTime(f * .7, t + d + l); G.gain.setValueAtTime(g * (v || 1), t + d); G.gain.exponentialRampToValueAtTime(.0004, t + d + l); o.connect(G).connect(AC2.destination); o.start(t + d); o.stop(t + d + l + .02); } } catch (e) { /* no audio */ } }

// ---- 開始、進行、收場 ----
let cur = null, say = false, cardT = 0, after = null;
// 進行中：場上的野草不搶互動鍵（同一套互動點，只是先走開一下）
const HERB = []; function herbs(on) { for (const o of HERB.splice(0)) o.rxAway = false; if (on && XX.playerFx && XX.playerFx.interactables) for (const o of XX.playerFx.interactables) if (o && !o.rxAway && String(o.id || '').indexOf('eco_') === 0) { o.rxAway = true; HERB.push(o); } }
const WHY = { left: '離開了場地，這一場不算。', dead: '你倒下了，這一場不算。', story: '有正事要談，這一場先擱下。', travel: '人已經走遠，這一場不算。', duel: '另有比試，這一場先擱下。', quit: '收手了，這一場不算。', wait: '等得太久，這一場先擱下。', load: '', title: '' };
const elsewhere = () => !!(XX.interior && XX.interior.active) || !!(XX.qingming && XX.qingming.inPlain && XX.qingming.inPlain(P.x, P.z)) || P.y < -40;
const duel = () => { try { const L = XX.route && XX.route.life; return !!(L && L.duelNow && L.duelNow()) || !!(XX.spar && XX.spar.busy && XX.spar.busy()) || !!(XX.bond && XX.bond.practicing && XX.bond.practicing()); } catch (e) { return false; } };
function no() {      // 現在不能開始的理由；可以就回空字串
  if (cur) return '眼下正忙著另一件事。'; if (XX.player.dead || XX.state === 'title') return '現在不行。'; if (duel()) return '比試還沒完。'; if (elsewhere()) return '不在鎮上。'; if (XX.fight && XX.fight.on) return '附近還有妖物，先料理了再說。'; return held();
}
// 別的事佔著場子（山君在鎮外、小虎跟在身邊…）：由 99-hd-4-town.js 登記，回一句理由
const HOLD = [], held = () => { for (const f of HOLD) { try { const w = f(); if (w) return w; } catch (e) { /* 沒有那個模組 */ } } return ''; };
function start(def) {
  const w = no(); if (w) { toast(w); return false; } hideCard();
  cur = { def, id: def.id, ph: 'wait', t: 0, T: def.T, w: 0, n: 4, out: 0, idle: 0, tm: -1 };
  try { def.begin(cur); } catch (e) { XX.logErr('hd.begin', e); return kill('load'), false; }
  bar(true); time(); stopBtn(true); document.body.classList.add('hd-on'); herbs(true); XX.emit('hdStart', def.id); return true;
}
function kill(why) { const c = cur; if (!c) return; cur = null; herbs(false); try { c.def.clean(c, why); } catch (e) { XX.logErr('hd.clean', e); } bar(false); stopBtn(false); document.body.classList.remove('hd-on'); if (H.big) H.big.style.display = 'none'; bigT = 0; XX.emit('hdEnd', c.id, why, c); }
function abort(why) { if (!cur) return false; kill(why); if (WHY[why]) toast(WHY[why]); return true; }
function done() {      // 時辰到：先算好、先給，再把卡片拿出來
  const c = cur; let r = null; try { r = c.def.finish(c); } catch (e) { XX.logErr('hd.finish', e); } kill('done'); if (!r) return; showCard(r); after = r.talk ? () => c.def.area(P) < 6 && !elsewhere() && !duel() && !(XX.fight && XX.fight.on) ? r.talk() : null : null;      // 人已經走遠就不追著說話
  cardT = 3.6;
}
function hideCard() { cardT = 0; after = null; if (H.card) H.card.classList.remove('on'); }
function showCard(r) {
  dom(); const e = H.card; e.innerHTML = '<h3></h3><div class="big"></div><ul></ul><div class="rw"></div><div class="gr"></div>'; const [h, b, u, w, g] = e.children; h.textContent = r.name; b.append(String(r.big)); if (r.unit) { const s = document.createElement('small'); s.textContent = r.unit; b.append(s); }
  for (const [k, v] of r.rows || []) { const l = document.createElement('li'), a = document.createElement('span'), z = document.createElement('b'); a.textContent = k; z.textContent = v; l.append(a, z); u.append(l); } w.textContent = r.gift || ''; g.textContent = r.grade; e.classList.add('on');
}
XX.reg('tick', function hdTick(dt, raw) {
  if (bigT > 0 && (bigT -= raw || dt) <= 0 && H.big) H.big.style.display = 'none';
  if (cardT > 0) { if (XX.state === 'title') hideCard(); else if (XX.state === 'play' && (cardT -= raw || dt) <= 0) { const f = after; hideCard(); if (f && !XX.player.dead && !cur) talk(f()); } }
  const c = cur; if (!c) return;
  if (XX.player.dead || XX.state === 'dead') return abort('dead'); if (XX.state === 'title') return abort('title');
  if (XX.state !== 'play') { c.idle += raw || dt; if (c.idle > 120) abort('wait'); return; } c.idle = 0;      // 翻選單：倒數停著
  if (elsewhere()) return abort('travel'); if (duel()) return abort('duel');
  const o = c.def.area(P); if (o > 26) return abort('travel'); if (o > 0) { const a = c.out; c.out += dt; if (Math.floor(a / 2) !== Math.floor(c.out / 2) || !a) toast('快回場地裡來，再走就不算了。'); if (c.out > 6) return abort('left'); } else c.out = 0;
  if (c.ph === 'wait') { c.w += dt; let ok = true; try { ok = c.def.ready(c); } catch (e) { ok = true; } if (ok || c.w > 12) { c.ph = 'count'; c.w = 0; c.n = 4; } }
  else if (c.ph === 'count') { c.w += dt; const n = 3 - Math.floor(c.w / .85); if (n !== c.n) { c.n = n; if (n > 0) { big('三二一'[3 - n], n === 3 ? c.def.tip : '', .82); snd('tick', 1.6); } else { big('開始', '', .8); snd('go'); c.ph = 'play'; c.def.play && c.def.play(c); } } }
  else if (c.ph === 'play') { c.t += dt; if (c.t >= c.T) { c.ph = 'end'; c.w = 0; big('時辰到', '', 1.3); snd('end'); c.def.over && c.def.over(c); } }
  else if ((c.w += dt) > 1.5) return done();
  try { c.def.tick(dt, c); } catch (e) { XX.logErr('hd.tick', e); return abort('quit'); }
  if (cur === c) time();
}, 'hdTick');
XX.on('playerDead', () => abort('dead')); XX.on('state', s => { if (s === 'title') { abort('title'); hideCard(); } });
XX.on('saveModeChanged', () => { abort('load'); hideCard(); load(); }); XX.on('interiorEnter', () => abort('travel'));

// ---- 對話：自己的對話照開；別的對話（劇情、差事）一開，進行中的這一場就擱下 ----
function talk(d) { if (!d) return; say = true; try { XX.ui.talk(d); } catch (e) { XX.logErr('hd.talk', e); } say = false; }
XX.onReady(() => { const U = XX.ui, t0 = U && U.talk; if (!t0) return; U.talk = function (d) { if (cur && !say && d && typeof d === 'object') abort('story'); if (cardT > 0 && !say) hideCard(); return t0.apply(this, arguments); }; for (const k in t0) U.talk[k] = t0[k]; }, 'hd:talk');

// 場上的人不必再來打招呼
XX.onReady(() => { const G = XX.greet, w = G && G.why; if (w) G.why = function () { return cur || cardT > 0 ? 'hd' : w.apply(this, arguments); }; }, 'hd:greet');

// ---- 謝禮：一天前三場有，之後純玩 ----
function reward(id, L) {      // L = [[物品 或 'coins', 幾份]…] → 一句話
  const n = today(); if ((n[id] | 0) >= CAP) { save(); return '今日的謝禮已領滿，這一場是玩個痛快。'; } n[id] = (n[id] | 0) + 1; const TL = XX.townLife, out = [];
  for (const [k, c] of L) { if (!(c > 0)) continue; if (k === 'coins') { TL.addCoins(c, 'hd'); out.push(c + ' 文'); } else if (TL.give(k, c)) out.push((TL.items[k] ? TL.items[k].name : k) + '×' + c); }
  save(); return out.length ? '謝禮：' + out.join('、') : '';
}
// 地圖記號、頭上的「！」：各活動給 { id, x, y, z, h, name, on() }
const SPOTS = [], MK = [];
XX.onReady(() => { const TL = XX.townLife; if (!TL || !TL.markers) return; const m0 = TL.markers; TL.markers = function () { const b = m0.apply(this, arguments); let n = 0; for (const s of SPOTS) if (s.vis) n++; if (!n) return b; MK.length = 0; for (const q of b) MK.push(q); for (const s of SPOTS) if (s.vis) MK.push(s.mk); return MK; }; }, 'hd:map');
let sT = 0; const PRJ = {};
function spot(o) { o.mk = { kind: 'rumor', x: o.x, z: o.z, name: o.name }; o.vis = false; o.el = null; SPOTS.push(o); return o; }
XX.reg('tick', function hdSpots(dt) { if ((sT -= dt) > 0) return; sT = .5; const free = XX.state !== 'title' && !cur && !held(); for (const s of SPOTS) { let v = false; try { v = free && !!s.on(); } catch (e) { v = false; } s.vis = v; s.near = v && hyp(P.x - s.x, P.z - s.z) < 60 && Math.abs(P.y - s.y) < 20; if (!v && s.el) s.el.style.display = 'none'; } }, 'hdSpots');
XX.reg('drawUI', function hdMarks() {
  for (const s of SPOTS) { if (!s.near || !s.vis) { if (s.el) s.el.style.display = 'none'; continue; } XX.project(s.x, s.y + (s.h || 2.5), s.z, PRJ); const on = PRJ.on && XX.state === 'play'; if (!s.el) { const box = document.getElementById('sagaTags'); if (!box) continue; s.el = document.createElement('div'); s.el.innerHTML = '<b>！</b>'; s.el.dataset.hd = s.id; box.appendChild(s.el); }
    s.el.style.display = on ? '' : 'none'; if (on) s.el.style.transform = 'translate(' + PRJ.x.toFixed(1) + 'px,' + PRJ.y.toFixed(1) + 'px) translate(-50%,-100%)'; }
}, 'hdMarks');

const HD = XX.hd = {
  CAP, get cur() { return cur; }, start, abort, elsewhere, hold: HOLD, held, stop: () => abort('quit'), no, talk, spot, spots: SPOTS, reward, big, snd, put, kick, H, load, save,
  get carding() { return cardT > 0; }, left: id => Math.max(0, CAP - (today()[id] | 0)), rec: id => SV.r[id], get state() { return SV; },
  low: () => typeof qName === 'string' && qName === 'low', open: () => { try { return ((XX.townLife.state && XX.townLife.state.main) | 0) >= 1; } catch (e) { return false; } }
};
if (Array.isArray(XX.EVENTS)) XX.EVENTS.push('hdStart', 'hdEnd', 'hdHit');
})();
