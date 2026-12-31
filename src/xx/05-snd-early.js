// 05-snd-early.js — 聲音的總開關：整個遊戲只有一個 AudioContext，所有音效與音樂都從這裡出去。      docs/modules/bgm.md
//   · new AudioContext() 不論由誰呼叫，拿到的都是同一個；它的 destination 換成「音效」總線，所以各模組照舊寫 .connect(AC.destination)。
//   · 音效 ─► fx（音效音量）─┐
//     音樂 ─► mus（音樂音量）─┴► gate（切到背景時淡出）─► 軟天花板（-1 dB 以下是一條直線，完全不動）─► 喇叭
//   · 手勢（點、按、碰）當下建立或叫醒；切到背景 120 毫秒淡出後停住，回來再淡入。
//   API XX.snd { ctx, get(), ok(), use(sfx, music), vol(sfx, music), unlock(), blocked(), stats }
(() => {
'use strict';
const XX = window.XX = window.XX || {}, N = window.AudioContext || window.webkitAudioContext;
const S0 = XX.snd = { ctx: null, fx: null, mus: null, gate: null, made: 0, sfx: true, music: true, gotKey: false, get: () => null, ok: () => false, use() {}, vol() {}, unlock() {}, blocked: () => true };
if (!N) return;
const LV = { s: [-20, -13, -8, -4, 0], m: [-14, -7, 0, 4, 8] }, db = d => Math.pow(10, d / 20), at = (a, v, d) => a[Math.min(4, Math.max(0, (Math.round(+v) || d) - 1))];
let vs = 5, vm = 3, hid = false, susT = 0, wokeT = 0;
// 直線到 .89，再上去才彎；輸入先除以 4，超過 ±4 才會真的削平
const ceilCurve = () => { const n = 8193, k = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 4, a = Math.abs(x); k[i] = a <= .89 ? x : Math.sign(x) * (.89 + .11 * Math.tanh((a - .89) / .11)); } return k; };
// 任何一個 context（遊戲的、試算用的離線）都接成同一條路
S0.wire = function (c) {
  const out = c.destination, w = { fx: c.createGain(), mus: c.createGain(), gate: c.createGain() }, pre = c.createGain(), sh = c.createWaveShaper();
  pre.gain.value = .25; sh.curve = ceilCurve(); w.fx.connect(w.gate); w.mus.connect(w.gate); w.gate.connect(pre); pre.connect(sh); sh.connect(out);
  w.fx.gain.value = db(at(LV.s, vs, 5)); w.mus.gain.value = db(at(LV.m, vm, 3));
  try { Object.defineProperty(c, 'destination', { value: w.fx, configurable: true }); } catch (e) { /* 換不了就讓音效直接出去 */ }
  w.out = out; return w;
};
function make(o) {
  let c = null; try { c = new N(o); } catch (e) { c = new N(); }
  Object.assign(S0, S0.wire(c)); S0.ctx = c; S0.made++;
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* 只有 iOS 有：跟著靜音鍵，不打斷玩家自己的音樂 */ }
  try { c.addEventListener('statechange', () => { if (!hid && live() && (c.state === 'suspended' || c.state === 'interrupted') && performance.now() - wokeT > 1500) wake(); }); } catch (e) { /* 老瀏覽器 */ }
  try { AC = c; } catch (e) { /* 引擎還沒載入 */ }
  return c;
}
const live = () => S0.sfx || S0.music;
S0.get = o => (S0.ctx && S0.ctx.state !== 'closed' ? S0.ctx : make(o));
function One(o) { return S0.get(o); }
One.prototype = N.prototype; window.AudioContext = One; if (window.webkitAudioContext) window.webkitAudioContext = One;
S0.ok = () => !!S0.ctx && S0.ctx.state === 'running';
S0.blocked = () => !S0.ok();
const ramp = (p, v, s) => { const t = S0.ctx.currentTime; try { p.cancelScheduledValues(t); } catch (e) { /* 空的 */ } p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + s); };
function wake() {
  const c = S0.ctx; if (!c || hid || !live()) return; clearTimeout(susT); susT = 0; wokeT = performance.now(); let r = null; try { r = c.resume(); } catch (e) { /* 等下一次手勢 */ } if (r && r.catch) r.catch(() => {});
  ramp(S0.gate.gain, 1, .6);      // 一定要重拉：剛排的淡出還沒走到時，讀到的值仍是 1
}
function sleep() { const c = S0.ctx; if (!c || c.state !== 'running') return; ramp(S0.gate.gain, 0, .12); clearTimeout(susT); susT = setTimeout(() => { susT = 0; if (hid || !live()) { try { c.suspend().catch(() => {}); } catch (e) { /* 已經關了 */ } } }, 160); }
// 設定：兩樣都關就不建 context，已經有的也停住
S0.use = function (sfx, music) { S0.sfx = !!sfx; S0.music = !!music; if (!live()) sleep(); else if (S0.ctx) wake(); else if (navigator.userActivation && navigator.userActivation.isActive) S0.unlock(); };      // 兩樣都關著開機、現在才打開：這一下按鈕就是手勢，不用再多點一次
S0.vol = function (s, m) { vs = s == null ? vs : s; vm = m == null ? vm : m; if (S0.ctx) { ramp(S0.fx.gain, db(at(LV.s, vs, 5)), .05); ramp(S0.mus.gain, db(at(LV.m, vm, 3)), .3); } };
// 手勢當下叫醒。iOS 被電話、鬧鐘打斷後會卡在 interrupted：先停再醒
S0.unlock = function () {
  if (!live() || XX.game !== false && !XX.hud) return; const c = S0.get(); if (hid || c.state === 'running') return;
  if (c.state === 'interrupted') { try { c.suspend().then(wake, wake); } catch (e) { wake(); } } wake();
};
const onKey = () => { S0.gotKey = true; S0.unlock(); };
for (const k of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(k, onKey, { capture: true, passive: true });
const onVis = h => { hid = h; if (h) sleep(); else wake(); };
document.addEventListener('visibilitychange', () => onVis(document.hidden)); window.addEventListener('pagehide', () => onVis(true)); window.addEventListener('pageshow', () => onVis(document.hidden));
})();
