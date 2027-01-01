// 99-rn-home-7-return.js — 洞府（七）：「回府」（選單，靜候三秒到家，出門站在院子口），與新遊戲第一幕「晨鐘裡在自己床上醒來」。
//   XX.home.goHome()、goWhy()、dawn.begin()（80-hud.js 開新局時叫）。房間沒備妥就照原來的樣子從院子開始。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, HOME = XX && XX.home; if (!HOME || !HOME.panel) return;
const D = document, body = D.body, P = S.player, cam = S.cam, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } };
const el = (t, c, x, p) => { const e = D.createElement(t); if (c) e.className = c; if (x != null) e.innerHTML = x; if (p) p.appendChild(e); return e; }, KAI = '"Kaiti TC","STKaiti","DFKai-SB","BiauKai","KaiTi","Noto Serif TC","Songti TC","PMingLiU",serif';
el('style', null, `
#hmR{position:fixed;left:50%;bottom:13%;padding:12px 44px 14px;background:radial-gradient(closest-side,rgba(24,15,8,.78),rgba(24,15,8,.55) 55%,rgba(24,15,8,0));z-index:30;display:none;flex-direction:column;align-items:center;gap:8px;transform:translateX(-50%);pointer-events:none;font-family:${KAI};color:#fff3da;text-shadow:0 1px 3px #1a0e04,0 0 12px rgba(26,14,4,.8)}#hmR.on{display:flex;animation:hmRi .2s}@keyframes hmRi{from{opacity:0}}
#hmR svg{width:76px;height:76px;filter:drop-shadow(0 2px 6px rgba(20,10,0,.6))}#hmR circle{fill:rgba(34,24,14,.72);stroke:rgba(232,196,128,.35);stroke-width:4}#hmR .p{fill:none;stroke:#f0c66c;stroke-linecap:round;transform:rotate(-90deg);transform-origin:50% 50%}#hmR path{fill:none;stroke:#ffeec8;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}#hmR b{font-weight:400;font-size:23px;letter-spacing:.2em;text-indent:.2em}#hmR span{font-size:14px;letter-spacing:.06em;opacity:.92}
@media (max-height:480px){#hmR{display:none;grid-template-columns:auto auto;column-gap:12px;row-gap:0;bottom:4%;left:38%;justify-items:start}#hmR.on{display:grid}#hmR svg{width:52px;height:52px;grid-row:1/3}#hmR b{align-self:end;font-size:20px}#hmR span{font-size:13px;white-space:nowrap}}
#hmW{position:fixed;inset:0;z-index:45;display:none;overflow:hidden;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none}#hmW.on{display:block}#hmW i{position:absolute;left:-30%;right:-30%;height:72%;background:#0b0705;will-change:transform}#hmW .u{top:0;border-radius:0 0 50% 50%/0 0 34% 34%;box-shadow:0 0 60px 34px #0b0705}#hmW .d{bottom:0;border-radius:50% 50% 0 0/34% 34% 0 0;box-shadow:0 0 60px 34px #0b0705}
#hmW .t{position:absolute;left:0;right:0;top:44%;text-align:center;font-family:${KAI};color:#e9d9b4;font-size:clamp(22px,3.6vh,32px);letter-spacing:.3em;text-indent:.3em;transition:opacity .5s;animation:hmRi .5s}#hmW .t small{display:block;margin-top:14px;font-size:.55em;letter-spacing:.14em;text-indent:.14em;opacity:.7}#hmW .s{position:absolute;right:calc(20px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));font-family:${KAI};font-size:15px;letter-spacing:.1em;color:#f4e6c4;text-shadow:0 1px 4px #000;opacity:0;transition:opacity .5s}#hmW.go .t{opacity:0}#hmW.go .s{opacity:.8}
body:is(.hm-fire,.hm-kit) #xhQk{opacity:0!important}
body.hm-wake :is(#xh,#xhMid,#vpad,#tgRet,#xpPrompt,#xhPrompt,#mjBar,#xhHint,#hmGo,#xhToasts,#xhQk){opacity:0!important;pointer-events:none!important}
`, D.head);

// ---- 回府 -----------------------------------------------------------------------------------------------------------------------------------------
const HOLD = 3, settled = () => { const T = XX.townLife; return !!(T && (T.joined() || T.quest && T.state && (T.state.main | 0) >= 1)); }, tryq = f => { try { return f(); } catch (e) { return false; } };
HOME.canGoHome = () => !!HOME.roomId() && settled() && !HOME.isHome();      // 選單上要不要出現
HOME.goWhy = function () {
  const L = XX.route && XX.route.life; if (!HOME.roomId() || !settled()) return '現在還回不去'; if (HOME.isHome()) return '已經在家了'; if (XX.player.dead) return '此刻回不去'; if (IN.busy) return '稍等一下'; if (XX.wei && XX.wei.busy()) return XX.wei.busy(); if (IN.active) return '先走出' + IN.room.name;
  if (tryq(() => XX.enemySys.inCombat > 0)) return '戰鬥中回不了府'; if (tryq(() => XX.tower.busy())) return '塔裡回不了府，先離開修練塔'; if (tryq(() => XX.mijing.run || XX.mijing.busy())) return '秘境裡回不了府'; if (tryq(() => XX.modi.busy())) return '先上去，再回府'; if (tryq(() => L.duel() || XX.spar.busy())) return '比試之中回不了府'; if (tryq(() => XX.realm.busy())) return '衝關之中，靜心'; if (P.fly || P.air || P.swim || P.onRaft) return '先站穩在地上'; if (XX.player.meditating) return '先起身再走'; return '';
};
// 出門時站的地方：這一階的房間自己寫 out()，木屋用沈家院子的那道門
HOME.outside = function () { const R = HOME.rooms[HOME.state().tier]; if (R && R.out) return R.out(); const q = (IN.doorsOut || []).find(d => d.room === HOME.roomId()); return q ? { x: q.outX == null ? q.x : q.outX, z: q.outZ == null ? q.z : q.outZ, y: q.y == null ? undefined : q.y, yaw: q.yaw || 0, cy: q.cy } : null; };
const G = { on: false, t: 0 }; let R = null, arc = null; const LEN = 2 * PI * 33;
function ring() { if (R) return; R = el('div', null, '<svg viewBox="0 0 76 76"><circle cx="38" cy="38" r="33"/><circle class="p" cx="38" cy="38" r="33" stroke-dasharray="' + LEN.toFixed(1) + '" stroke-dashoffset="' + LEN.toFixed(1) + '"/><path d="M20 38 38 23l18 15M26 35v18h24V35M34 53V42h8v11"/></svg><b>回府</b><span>站著別動，馬上到家</span>', body); R.id = 'hmR'; arc = R.querySelector('.p'); }
HOME.goHome = function () { const w = HOME.goWhy(); if (w) { say(w); return false; } if (G.on) return true; ring(); IN.near(HOME.roomId()); G.on = true; G.t = 0; G.x = P.x; G.z = P.z; P.vx = P.vz = 0; R.classList.add('on'); try { HERO.play('buff', { hold: .5 }); } catch (e) { /* body */ } return true; };
function off(t) { if (!G.on) return; G.on = false; R.classList.remove('on'); if (t) say(t); }
HOME.going = () => G.on; XX.on('playerHit', () => off('被打斷了，沒走成'));
XX.reg('tick', Object.assign(function homeGo(dt) {
  if (!G.on) return; const w = Math.hypot(P.x - G.x, P.z - G.z) > .6 || P.air || P.dodge > 0 ? '走動了，先不回去' : XX.state !== 'play' ? '-' : HOME.goWhy(); if (w) { off(w === '-' ? '' : w); return; } G.t += dt; arc.style.strokeDashoffset = (LEN * (1 - clamp(G.t / HOLD, 0, 1))).toFixed(1);
  if (G.t < HOLD) return; off(); const o = HOME.outside(); if (!o) return; IN.enter(HOME.roomId(), { at: 'gate', from: o });
}, { label: 'homeGo' }));

// ---- 晨鐘：第一幕 --------------------------------------------------------------------------------------------------------------------------------------
const Kt = IN.kit;
if (Kt && Kt.farm) IN.kind('c_quilt', { layer: 'top', solid: false, size: [1.5, 1.5], h: .3, build(b, o, lod) { const heap = !!o.v || !!(o.opt && o.opt.v);      // 蓋在身上的被（v 0）、掀開堆在床尾（v 1）；跟床上的拼布同一套布
  const cs = [[.24, .33, .47], [.80, .75, .62], [.62, .28, .22], [.42, .50, .40], [.72, .56, .36], [.33, .42, .56], [.56, .66, .72]], N = 7, R = heap ? 3 : 7, sin = Math.sin, z0 = 1.05, z1 = heap ? .58 : -.40, g = x => Math.exp(-x * x * 13);
  const Y = (x, t) => heap ? .64 + .10 * sin(t * PI) + .035 * sin(x * 9 + t * 7) + .02 * sin(x * 21) - Math.pow(Math.abs(x) * 1.4, 6) * .2 : .555 + g(x) * lerp(.12, .275, ss(0, .5, t)) + .012 * sin(x * 14 + t * 9) + .03 * g(x) * sin(t * 6) - Math.pow(Math.abs(x) * 1.42, 7) * .20;
  for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { Kt.farm.paint(b, cs[(i * 3 + j * 5 + (i * j) % 3) % 7], .95 + ((i * 7 + j * 3) % 5) * .02); b.sheet((s, t) => { const x = ((i + s) / N - .5) * 1.40, u = (j + t) / R; return [x, Y(x, u), lerp(z0, z1, u)]; }, lod ? 2 : 4, lod ? 2 : 4, .2, .2); }
  Kt.farm.paint(b, [.92, .87, .75]); b.sheet((s, t) => { const x = (s - .5) * 1.41; return [x, Y(x, 1) + .016 + sin(t * PI) * .018, z1 + .10 - t * .20]; }, lod ? 8 : 18, 3, 1.4, .2); } });
let AC0 = null;
function bell(at, k) {      // 遠遠的晨鐘：幾個不成整數倍的泛音，長長的尾巴
  if (!S.sfx) return; try { AC0 = AC = AC || new AudioContext(); const t = AC.currentTime + at, o = AC.createGain(), f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; o.gain.value = k; o.connect(f); f.connect(AC.destination); for (const [m, a, d] of [[1, .5, 6.5], [2.01, .30, 4.6], [2.42, .20, 3.6], [3.02, .16, 2.6], [4.18, .09, 1.5], [5.6, .05, .8]]) for (const s of [-.6, .6]) { const q = AC.createOscillator(), g = AC.createGain(); q.frequency.value = 98 * m + s; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(a * .13, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d); q.connect(g); g.connect(o); q.start(t); q.stop(t + d + .1); } } catch (e) { /* no audio */ }      // eslint-disable-line no-global-assign
}
const W = { on: false }, DAWN = HOME.dawn = { state: W, wait: 2500, get last() { return W.log; } }; let WE = null;
const readyIn = () => !IN._on.some(m => m.ready && !m.ready());
// 開場的等待畫面還在時就先把房間的著色器備好：標題、選序章、捏臉時
let pw = 0, pg = 0; const pre = setInterval(() => { if (XX.state === 'play' && ++pw > 3 || readyIn() && pg) { clearInterval(pre); return; } const L = D.getElementById('loading'), N = D.getElementById('xhNewG'); if (L && !L.classList.contains('out') && L.offsetParent !== null || L && getComputedStyle(L).position === 'fixed' && getComputedStyle(L).display !== 'none' && !L.classList.contains('out')) return; if (XX.state !== 'title') return; if (XX.save.bootEmpty || N && N.classList.contains('on')) pg = 1; try { if (pg) IN.near('shen-home'); } catch (e) { clearInterval(pre); } }, 500);
DAWN.begin = function (done) {      // done()：這一幕結束（或沒演成）時叫；回傳 true 表示這邊接手開場的橫幅
  if (W.on || HOME.roomId() !== 'shen-home' || !IN.defs['shen-home'] || DAWN.off) return false; const n = performance.now(); if (!WE) { WE = el('div', null, '<i class="u"></i><i class="d"></i><div class="t">晨鐘三響<small>天色將明</small></div><div class="s">按任意鍵起身</div>', body); WE.id = 'hmW'; WE.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); skip(); }); }
  Object.assign(W, { on: true, ph: 0, t0: n, t: 0, done, skip: false, log: { wait: 0 }, kd: cam.dist }); lids(0); WE.className = 'on'; body.classList.add('hm-wake'); bell(.05, 1); bell(3.4, .8); XX.setState('menu'); IN.near('shen-home'); wait(); return true;
};
function lids(k) { const u = WE.children[0], d = WE.children[1]; u.style.transform = 'translateY(' + (-k * 118).toFixed(2) + '%)'; d.style.transform = 'translateY(' + (k * 118).toFixed(2) + '%)'; }
const bed = () => IN.objs.find(o => o.k === 'c_bed' && !o.held) || null;
function wait() {
  if (!W.on || W.ph) return; const n = performance.now(); if (XX.state !== 'menu') { cancel(); return; } if (!readyIn()) { if (n - W.t0 > DAWN.wait) { fail(); return; } setTimeout(wait, 40); return; } W.log.wait = Math.round(n - W.t0);
  const o = HOME.outside(); if (!o || !IN.enter('shen-home', { instant: true, at: { x: 10.5, z: 6.2, yaw: 0 }, from: o })) { fail(); return; } W.ph = 1; W.n = 0; if (XX.state !== 'menu') XX.setState('menu'); const b = W.b = bed(); if (!b) { finish(); return; }
  W.q = IN.add('c_quilt', b.x, b.z, b.r, { free: true, fixed: true, y: 0, v: 0 }, true); if (W.q) { W.q.y = b.y; W.q.host = 0; } if (b.col) { W.c = [b.col, b.col.bot, b.col.top]; b.col.bot = b.col.top = -1e4; } W.mn = IN.tune.min; IN.tune.min = 4;
  W.a = b.r * PI / 2; W.side = [Math.round(Math.cos(W.a)), -Math.round(Math.sin(W.a))]; W.act = tryq(() => HERO.play('abed', { hold: 1e6 })); IN.cutaway = 'all'; IN.viewAt = { x: b.x + W.side[0] * .45, z: b.z + W.side[1] * .45, sx: 0, sy: .02 }; cam.dist = innerHeight > innerWidth ? 5.6 : 4.2; pose(0);
  for (const p of IN.people) if (p.q.id === 'shenShen') { p.x = 10.75; p.z = 9.1; p.yaw = PI; p.busyT = 1e6; W.p = p; if (p.fig) { const w = IN.toWorld(p.x, p.z); p.fig.x = w[0]; p.fig.z = w[1]; p.fig.yaw = PI; } }
}
// 睡在床心，頭朝床頭；坐起後往床邊挪、轉向床邊、站起來走開一步
function pose(t) {
  const b = W.b, k = ss(3.0, 3.75, t), e = ss(4.35, 5.05, t), d = .34 * k + .70 * e, x = b.x + W.side[0] * d, z = b.z + W.side[1] * d, w = IN.toWorld(x, z); P.x = w[0]; P.z = w[1]; P.y = IN.O[1] + IN.heightAt(b.x + W.side[0] * 1.04, b.z + W.side[1] * 1.04); P.vx = P.vz = P.vy = 0; P.air = false; const y1 = Math.atan2(W.side[0], W.side[1]); P.yaw = W.a + XX.angDiff(y1, W.a) * k;
}
function skip() { if (W.on && W.ph && W.t > .5) W.skip = true; }
function step(dt) {
  if (!W.b || W.b.gone) { finish(); return; } if (W.n < 4) { W.n++; pose(0); if (W.n === 4) { W.log.shown = Math.round(performance.now() - W.t0); WE.classList.add('go'); } return; }
  const t = W.t += dt; lids(t < .9 ? ss(0, .9, t) * .16 : t < 1.25 ? lerp(.16, .02, ss(.9, 1.25, t)) : lerp(.02, 1, ss(1.25, 2.3, t))); if (t < 2.0) { pose(0); return; } if (!W.w) { W.w = 1; if (W.act) W.act = tryq(() => HERO.play('wake', { hold: 5.4 })); if (!W.act) W.skip = true; }
  const m = /^wake@([\d.]+)/.exec(tryq(() => HERO.debug()) || ''); if (m) W.u = +m[1]; else if (W.u > 1) W.u += dt; else if (t > 4) W.skip = true; const u = W.u || 0; pose(u);      // 跟著動作的時間走，掉幀也對得上
  if (W.q && u > 2.75 && !W.q.opt.v) { W.q.opt.v = 1; W.q.m = null; if (IN.dirty) IN.dirty(W.q); PMsnd('store'); } if (u > 5.5 || t > 16 || W.skip) finish();
}
const PMsnd = k => { try { HOME.place.snd(k); } catch (e) { /* no audio */ } };
function clean() { W.on = false; if (W.c) { W.c[0].bot = W.c[1]; W.c[0].top = W.c[2]; W.c = null; } if (W.mn != null) { IN.tune.min = W.mn; W.mn = null; } W.w = W.u = 0; if (WE) WE.className = ''; body.classList.remove('hm-wake'); IN.viewAt = null; IN.cutaway = undefined; }
function finish() { const b = W.b; if (b && !b.gone) { pose(9); if (W.q && !W.q.gone && !W.q.opt.v) { W.q.opt.v = 1; W.q.m = null; if (IN.dirty) IN.dirty(W.q); } } if (W.skip) tryq(() => HERO.stop()); clean(); cam.dist = clamp(IN.room && IN.room.cam && IN.room.cam.h || IN.tune.h, 3, 60) * (body.classList.contains('touch') ? .8 : 1); W.log.total = Math.round(performance.now() - W.t0); if (XX.state === 'menu') XX.setState('play'); if (W.p) W.p.busyT = 1e6; const f = W.done; W.done = null; if (f) f(true); setTimeout(() => { if (IN.active && XX.state === 'play') say('沈嬸在門外喚著：「醒了沒有？粥都要涼了。」'); }, 1600); }
function fail() { W.log.fail = 1; clean(); if (XX.state === 'menu') XX.setState('play'); const f = W.done; W.done = null; if (f) f(false); }
function cancel() { clean(); W.done = null; }
IN._on.push({ tick(dt, raw) { if (W.on && W.ph) { if (XX.state !== 'menu') { cancel(); return; } step(Math.min(raw || dt, .1)); } else if (W.p) { const T = XX.townLife; if ((T.state.main | 0) > 0) { W.p.busyT = 4; W.p = null; } } }, close() { if (W.on) cancel(); W.p = null; W.q = null; } });
addEventListener('keydown', e => { if (!W.on || /^F\d+$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) skip(); }, true);
DAWN.skip = skip;
})();
