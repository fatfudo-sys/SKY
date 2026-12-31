// 96-bgm-1-voices.js — 音樂的樂器：全部用算的，沒有任何音檔。      docs/modules/bgm.md
//   · 大多數樂器先在背景算成一條「音條」（一個 AudioBuffer，裡面排著幾個音），演奏時一個音 = 一個 AudioBufferSourceNode + 一個音量。
//   · 簫、笛、二胡、管子、塤要在音與音之間滑，才用即時的振盪器：一句話一個聲部，最多兩個聲部同時。
//   · 全部以參數接收 context，不碰遊戲的 AC；亂數有種子。遊戲與離線試聽用的是同一份程式，算出來一樣。
//   API XX.bgmKit { store(opt), voices(ctx, store), STRIPS, hz, rng }
(() => {
'use strict';
const XX = window.XX; if (!XX) return;
const hz = m => 440 * Math.pow(2, (m - 69) / 12), rng = s => { let a = (s * 7919 + 12345) % 2147483647 || 1; return () => (a = a * 16807 % 2147483647) / 2147483647; };
const seq = (a, b, s) => { const o = []; for (let i = a; i <= b; i += s) o.push(i); return o; };

// ================= 弦：撥一下，在迴路裡自己衰減 =================
function pluck(f, dur, bright, pick, sus, SR, rn, nail) {
  const n = Math.ceil(SR * dur), out = new Float32Array(n), N = SR / f, sm = Math.max(.14, Math.min(.5, .5 * Math.sqrt(420 / f))), len = Math.floor(N - sm - .1), fr = N - sm - len, L = len + 2, h = new Float32Array(L), ex = new Float32Array(len); let l = 0, mean = 0, pk = 0;
  for (let i = 0; i < len; i++) { l += bright * ((rn() * 2 - 1) - l); ex[i] = l; } const d = Math.max(1, Math.floor(len * pick));
  for (let i = 0; i < len; i++) { h[i] = ex[i] - .9 * ex[(i + d) % len]; mean += h[i]; } mean /= len; for (let i = 0; i < len; i++) { h[i] -= mean; pk = Math.max(pk, Math.abs(h[i])); } for (let i = 0; i < len; i++) h[i] /= pk || 1;
  const rho = Math.pow(.001, 1 / (f * sus)), C = (1 - fr) / (1 + fr); let w = len % L, ap = 0, pa = 0, px = 0;
  for (let i = 0; i < n; i++) { const x = h[(w - len + L) % L], a = x * (1 - sm) + px * sm; px = x; const y = C * a + pa - C * ap; pa = a; ap = y; h[w] = y * rho; out[i] = y; w = (w + 1) % L; }
  if (nail) for (let i = 0, k = Math.floor(SR * .012), p = 0; i < k; i++) { const v = rn() * 2 - 1; out[i] += nail * (v - p) * Math.exp(-6 * i / k); p = v; }      // 指甲碰弦的一下
  { let e = 0; const k = Math.min(n, Math.floor(SR * .12)); for (let i = 0; i < k; i++) e += out[i] * out[i]; const g = Math.pow(.2 / (Math.sqrt(e / k) + 1e-6), .8); for (let i = 0; i < n; i++) out[i] *= g; }      // 高低音一樣有份量
  const a = Math.floor(SR * .0015), z = Math.floor(SR * .06); for (let i = 0; i < a; i++) out[i] *= i / a; for (let i = 0; i < z; i++) out[n - 1 - i] *= i / z;
  return out;
}
// lowpass / highpass 的 Q 在規格裡是分貝，這裡一律寫一般的 Q
const bq = (c, type, f, q, g) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = /pass$/.test(type) && type[0] !== 'b' ? 20 * Math.log10(q || .7) : q || .7; if (g != null) n.gain.value = g; return n; };
const chain = (to, ...l) => { for (let i = l.length - 1; i >= 0; i--) { l[i].connect(to); to = l[i]; } return to; };
const sat = (c, a, os) => { const s = c.createWaveShaper(), k = new Float32Array(2049), n = Math.tanh(a); for (let i = 0; i < 2049; i++) k[i] = Math.tanh((i / 1024 - 1) * a) / n; s.curve = k; if (os) s.oversample = '2x'; return s; };
const strings = (o, bright, pick, sus, nail) => (c, to, m, t, q) => { const d = pluck(hz(m), q.dur, bright, pick, sus, q.sr, q.rn, nail), b = c.createBuffer(1, d.length, q.sr); b.copyToChannel(d, 0); const s = c.createBufferSource(); s.buffer = b; s.connect(to); s.start(t); };
// 振盪器：循環的音條把頻率湊成整數圈，頭尾才接得上
const osc = (c, type, f, t, len, to, loop) => { const o = c.createOscillator(); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.value = loop ? Math.max(1, Math.round(f * loop)) / loop : f; o.connect(to); o.start(t); o.stop(t + len); return o; };
const cent = (f, c) => f * Math.pow(2, c / 1200);
const noise = (c, q, t, len, v, a, type, f, Q, to, f2) => { const n = Math.ceil(q.sr * len), b = c.createBuffer(1, n, q.sr), d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = q.rn() * 2 - 1; b.copyToChannel(d, 0); const s = c.createBufferSource(), g = c.createGain(), F = bq(c, type, f, Q); s.buffer = b; if (f2) { F.frequency.setValueAtTime(f, t); F.frequency.exponentialRampToValueAtTime(f2, t + len); } g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len - .003); g.gain.linearRampToValueAtTime(0, t + len); s.connect(F); F.connect(g); g.connect(to); s.start(t); };
const tone = (c, t, f, f2, len, v, a, type, to, gl) => { const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + (gl || len)); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len - .003); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + len + .01); };

// ================= 音條 =================
// it: 音（MIDI）或名字　dur: 每格秒數　loop: 循環段的秒數（格子前面多 pre 秒讓濾波器站穩）　post: 整條共用的琴身　mk(c, 往哪接, 音, 時刻, q)
const PRE = .15, D = {
  qin: { sr: 24000, it: seq(38, 74, 6), dur: 3.3, g: .9, post: (c, o) => chain(o, bq(c, 'peaking', 110, 1.2, 4), bq(c, 'peaking', 240, 1.4, 3), bq(c, 'peaking', 900, 1, -2), bq(c, 'lowpass', 3400, .6)), mk: strings(0, .30, .12, 5.5, .05) },
  fan: { sr: 24000, it: [74, 81], dur: 2.8, g: 1.45, post: (c, o) => chain(o, bq(c, 'lowpass', 3600, .6)), mk: strings(0, .8, .5, 3.5) },      // 泛音
  zheng: { sr: 24000, it: seq(45, 87, 6), dur: 2.5, g: .85, post: (c, o) => chain(o, bq(c, 'peaking', 220, 1.3, 3), bq(c, 'peaking', 520, 1.5, 2), bq(c, 'peaking', 2600, 1, 3), bq(c, 'lowpass', 7000, .6)), mk: strings(0, .62, .13, 3, .10) },
  pipa: { sr: 32000, it: seq(50, 90, 5), dur: 1, g: .85, post: (c, o) => chain(o, bq(c, 'peaking', 320, 1.4, 3), bq(c, 'peaking', 1100, 1, 2), bq(c, 'peaking', 3200, 1.2, 5), bq(c, 'lowpass', 8200, .6)), mk: strings(0, .85, .09, 1.1, .16) },
  ruan: { sr: 24000, it: seq(41, 76, 7), dur: 1.8, g: .95, post: (c, o) => chain(o, bq(c, 'peaking', 180, 1.2, 4), bq(c, 'peaking', 420, 1.2, 3), bq(c, 'lowpass', 4200, .6)), mk: strings(0, .42, .2, 1.9, .07) },
  yang: { sr: 32000, it: seq(55, 85, 6), dur: 1.6, g: .85, post: (c, o) => chain(o, bq(c, 'peaking', 2400, 1, 3), bq(c, 'highpass', 160)), mk(c, to, m, t, q) { for (const k of [-4, 3]) { const d = pluck(cent(hz(m), k), q.dur, .7, .11, 2.2, q.sr, q.rn, .12), b = c.createBuffer(1, d.length, q.sr); b.copyToChannel(d, 0); const s = c.createBufferSource(); s.buffer = b; s.connect(to); s.start(t); } } },
  bell: { sr: 24000, it: [62, 69, 76, 83], dur: 3.5, g: .6, mk(c, to, m, t) { const f = hz(m); for (const [r, a, d] of [[1, 1, 3.4], [2.003, .42, 2.6], [2.76, .30, 1.7], [4.07, .16, 1.1], [5.4, .10, .7], [.5, .16, 3.2]]) if (f * r < 11000) tone(c, t, f * r, 0, d, a, .003, 'sine', to); } },      // 磬
  str: { sr: 24000, it: seq(40, 82, 7), dur: 2.4, loop: 2.4, g: .27, post: (c, o) => chain(o, bq(c, 'highpass', 90), bq(c, 'peaking', 480, 1, 2), bq(c, 'peaking', 1500, 1, 1.5), bq(c, 'lowpass', 3200, .5)), mk(c, to, m, t, q) { for (const [k, v, r] of [[-9, 5, 5.0], [-2, 6, 4.6], [5, 5, 5.4], [11, 4, 5.8]]) { const o = osc(c, 'sawtooth', cent(hz(m), k), t, q.slot, to, q.loop), l = c.createGain(); l.gain.value = v; l.connect(o.detune); osc(c, 'sine', r, t, q.slot, l, q.loop); } } },
  choir: { sr: 24000, it: seq(45, 73, 7), dur: 3.2, loop: 3.2, g: .6, lv: [1.3, 1.15, .75, 1.05, 2.1], mk(c, to, m, t, q) { const inp = c.createGain(); inp.gain.value = .5; const top = m > 62 ? 1.12 : 1; for (const [f, Q, a] of [[740 * top, 7, 1], [1120 * top, 8, .62], [2700, 10, .22], [300, 2, .3]]) { const b = bq(c, 'bandpass', f, Q), g = c.createGain(); g.gain.value = a; inp.connect(b); b.connect(g); g.connect(to); } for (const [k, v, r] of [[-15, 15, 4.7], [-5, 18, 5.3], [4, 14, 5.0], [14, 17, 5.6]]) { const o = osc(c, 'sawtooth', cent(hz(m), k), t, q.slot, inp, q.loop), l = c.createGain(); l.gain.value = v; l.connect(o.detune); osc(c, 'sine', r, t, q.slot, l, q.loop); } } },
  brass: { sr: 24000, it: seq(40, 76, 6), dur: 1.9, g: .34, mk(c, to, m, t, q) { const e = c.createGain(), sh = sat(c, 1.8), F = bq(c, 'lowpass', 300, 1.1), p = c.createGain(), top = Math.min(3600, 1500 + hz(m) * 3.4); F.frequency.setValueAtTime(280, t); F.frequency.exponentialRampToValueAtTime(top, t + .08); F.frequency.exponentialRampToValueAtTime(top * .6, t + .5); F.frequency.exponentialRampToValueAtTime(top * .5, t + q.dur); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(1, t + .04); e.gain.exponentialRampToValueAtTime(.72, t + .35); e.gain.setValueAtTime(.72, t + q.dur - .12); e.gain.linearRampToValueAtTime(0, t + q.dur - .01); p.gain.value = .32; p.connect(F); F.connect(sh); sh.connect(e); e.connect(to); for (const k of [-11, -3, 4, 12]) { const o = osc(c, 'sawtooth', cent(hz(m), k), t, q.dur, p); o.detune.setValueAtTime(-55, t); o.detune.linearRampToValueAtTime(0, t + .07); } } },
  gtm: { sr: 32000, it: [36, 38, 40, 43, 45], dur: .3, g: .5, mk: guitar(true) },
  gto: { sr: 32000, it: [36, 38, 40, 45], dur: 2.7, g: .5, mk: guitar(false) },
  bass: { sr: 24000, it: [26, 30, 34, 38, 42], dur: .75, g: .62, mk(c, to, m, t, q) { const F = bq(c, 'lowpass', 1400, 1.1), g = c.createGain(), s = sat(c, 2.6), hp = bq(c, 'highpass', 62, .7); F.frequency.setValueAtTime(2600, t); F.frequency.exponentialRampToValueAtTime(800, t + .16); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.8, t + .006); g.gain.exponentialRampToValueAtTime(.4, t + .3); g.gain.exponentialRampToValueAtTime(.0001, t + q.dur - .01); F.connect(g); g.connect(s); s.connect(hp); hp.connect(to); osc(c, 'sawtooth', hz(m), t, q.dur, F); const o = c.createGain(); o.gain.value = .22; o.connect(F); osc(c, 'sine', hz(m), t, q.dur, o); } },
  // 輕的打擊與景物
  soft: { sr: 24000, g: 1.3, it: { lo: .8, hi: .35, muyu: .14, muyu2: .14, bang: .22, heart: .9, wave: 1.1, wave2: 1.1, drip: .4, drip2: .4, bug: .26, bug2: .26, shake: .1 }, mk(c, to, k, t, q) {
    const N = (d, v, a, y, f, Q, f2) => noise(c, q, t, d, v, a, y, f, Q, to, f2), T = (f, f2, d, v, a, y, gl, dt) => tone(c, t + (dt || 0), f, f2, d, v, a, y, to, gl);
    if (k === 'lo') { T(125, 72, .7, .8, .004, 'sine', .12); N(.12, .25, .002, 'lowpass', 700); } else if (k === 'hi') { T(265, 190, .28, .45, .002, 'sine', .06); N(.1, .3, .001, 'bandpass', 1700, .8); }
    else if (k === 'muyu') { T(820, 760, .12, .55, .001, 'sine'); T(1640, 1500, .05, .15, .001); } else if (k === 'muyu2') { T(610, 570, .13, .55, .001, 'sine'); T(1230, 1150, .05, .13, .001); } else if (k === 'bang') { T(720, 680, .2, .5, .003, 'triangle'); N(.05, .25, .002, 'bandpass', 1400, 4); }
    else if (k === 'heart') { T(70, 41, .85, .95, .012, 'sine', .2); N(.14, .10, .006, 'lowpass', 300); } else if (k === 'wave') N(1.05, .30, .28, 'lowpass', 620, 1.1, 330); else if (k === 'wave2') N(1.05, .24, .36, 'lowpass', 420, 1.2, 760);
    else if (k === 'drip') { T(1180, 1900, .16, .4, .002, 'sine', .05); T(1500, 2300, .12, .12, .002, 'sine', .04, .11); } else if (k === 'drip2') { T(840, 1320, .2, .4, .002, 'sine', .06); }
    else if (k === 'bug' || k === 'bug2') { const f = k === 'bug' ? 4350 : 3900; for (let i = 0; i < 4; i++) T(f, f * 1.01, .034, .4, .006, 'sine', 0, i * .055); } else N(.09, .3, .012, 'highpass', 6000); } },
  // 戰鼓
  war: { sr: 32000, g: .8, it: { big: .9, tom: .4, tom2: .36, rim: .09, gong: 3.2, cym: 1.8 }, mk(c, to, k, t, q) {
    const N = (d, v, a, y, f, Q, f2) => noise(c, q, t, d, v, a, y, f, Q, to, f2), T = (f, f2, d, v, a, y, gl) => tone(c, t, f, f2, d, v, a, y, to, gl);
    if (k === 'big') { T(150, 46, .85, .95, .003, 'sine', .15); T(230, 92, .22, .35, .002, 'triangle', .08); N(.13, .5, .001, 'lowpass', 1300); N(.02, .3, .001, 'bandpass', 2800, 1); } else if (k === 'tom') { T(215, 132, .36, .65, .002, 'sine', .06); N(.09, .4, .001, 'bandpass', 950, 1); } else if (k === 'tom2') { T(275, 168, .32, .6, .002, 'sine', .05); N(.08, .4, .001, 'bandpass', 1250, 1); }
    else if (k === 'rim') { N(.075, .7, .001, 'bandpass', 2600, 2.2); T(1150, 900, .04, .22, .001, 'triangle'); } else if (k === 'gong') { for (const [r, a, d] of [[1, .42, 3.1], [1.48, .22, 2.4], [2.09, .17, 1.9], [2.71, .10, 1.3], [3.9, .06, .9]]) T(100 * r, 96 * r, d, a, .012); N(1.2, .10, .02, 'bandpass', 1500, .6); } else { N(1.75, .34, .003, 'highpass', 4200); for (const f of [783, 1109, 1567, 2217]) T(f, f * .985, 1.1, .035, .003); } } },
  // 爵士鼓與太鼓
  kit: { sr: 44100, g: .8, it: { kick: .34, snare: .3, ghost: .16, hat: .07, hato: .32, crash: 2.2, tai: .7, tai2: .5, boom: 2.3, tomf: .4 }, mk(c, to, k, t, q) {
    const N = (d, v, a, y, f, Q, f2) => noise(c, q, t, d, v, a, y, f, Q, to, f2), T = (f, f2, d, v, a, y, gl) => tone(c, t, f, f2, d, v, a, y, to, gl);
    if (k === 'kick') { T(170, 46, .33, 1, .0015, 'sine', .06); N(.022, .55, .0008, 'bandpass', 3200, .9); N(.05, .3, .001, 'lowpass', 500); } else if (k === 'snare') { T(235, 172, .15, .5, .001, 'triangle', .05); N(.28, .62, .001, 'highpass', 1500, .6); N(.12, .4, .001, 'bandpass', 4200, 1); N(.06, .3, .001, 'bandpass', 900, 1); } else if (k === 'ghost') { T(220, 175, .08, .2, .001, 'triangle', .04); N(.14, .35, .001, 'highpass', 1700); }
    else if (k === 'hat') N(.06, .5, .001, 'highpass', 8000, .8); else if (k === 'hato') N(.31, .42, .001, 'highpass', 7600, .8); else if (k === 'crash') { N(2.15, .5, .002, 'highpass', 3600, .6); N(1.2, .3, .002, 'bandpass', 7200, 1); }
    else if (k === 'tai') { T(158, 47, .66, .95, .003, 'sine', .11); T(255, 120, .16, .3, .002, 'triangle', .06); N(.18, .5, .001, 'lowpass', 900); N(.03, .22, .001, 'bandpass', 2600, 1.2); } else if (k === 'tai2') { T(205, 62, .48, .9, .003, 'sine', .10); T(330, 160, .13, .28, .002, 'triangle', .05); N(.15, .45, .001, 'lowpass', 1200); N(.03, .22, .001, 'bandpass', 2900, 1.2); }
    else if (k === 'boom') { T(92, 40, 1.5, .8, .006, 'sine', .7); N(1.5, .3, .005, 'lowpass', 900, .5, 90); } else { T(190, 96, .38, .75, .002, 'sine', .08); N(.1, .35, .001, 'bandpass', 1100, 1); } } }
};
// 破音吉他：根音加五度加八度一起進破音，前後各一段音箱
function guitar(mute) {
  return (c, to, m, t, q) => {
    const g = c.createGain(), F = bq(c, 'lowpass', mute ? 1100 : 5200, .8), sh = sat(c, 13, true), out = chain(to, sh, bq(c, 'highpass', 85), bq(c, 'peaking', 700, 1, -4), bq(c, 'peaking', 2100, 1.1, 4), bq(c, 'lowpass', 4300, .7)), e = c.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .005); if (mute) { F.frequency.setValueAtTime(2600, t); F.frequency.exponentialRampToValueAtTime(700, t + .09); g.gain.exponentialRampToValueAtTime(.002, t + .2); } else { g.gain.setTargetAtTime(.11, t + .03, .7); }
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + .002); e.gain.setValueAtTime(1, t + q.dur - .05); e.gain.linearRampToValueAtTime(0, t + q.dur - .005);
    F.connect(g); g.connect(e); e.connect(out); for (const [s, k] of [[0, -3], [7, 2], [12, 4], [0, 6]]) osc(c, 'sawtooth', cent(hz(m + s), k), t, q.dur, F);
  };
}
for (const k in D) { const d = D[k]; d.list = Array.isArray(d.it); d.keys = d.list ? d.it : Object.keys(d.it); d.slot = d.loop ? d.loop + PRE : 0; }

// ================= 音條的庫房：一格一格排隊算，記憶體有上限 =================
// opt { cap: MB, OAC }　need(名單, 急不急) 排隊；step() 做一小步（一個音），回傳還有沒有事；load(名單) 給離線用：一次做完
function store(opt) {
  const o = Object.assign({ cap: 18 }, opt), S = { bufs: {}, q: [], mb: 0, busy: null, steps: 0, worst: 0, made: 0, keep: new Set(), use: {}, fail: 0 }; let tick = 0;
  const OAC = o.OAC || window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const layout = d => { let p = 0; return d.keys.map(k => { const len = d.list ? (d.slot || d.dur) : d.it[k], a = { at: p, len }; p += len + .02; return a; }); };
  function begin(k) {
    const d = D[k], L = layout(d), end = L[L.length - 1], tot = end.at + end.len + .02; let sr = d.sr, c;
    if (d.loop) for (const a of L) a.at = Math.round(a.at * sr) / sr;
    try { c = new OAC(1, Math.ceil(tot * sr), sr); } catch (e) { sr = 44100; c = new OAC(1, Math.ceil(tot * sr), sr); }      // 老 Safari 不收 24000
    const g = c.createGain(); g.gain.value = d.g; g.connect(c.destination); const to = d.post ? d.post(c, g) : g;
    return { k, d, L, c, to, i: 0, sr, rn: rng(k.length * 131 + k.charCodeAt(0)) };
  }
  function done(j, b) {
    S.bufs[j.k] = { b, L: j.L, d: j.d, sr: j.sr, mb: b.length * 4 / 1048576 }; S.mb += S.bufs[j.k].mb; S.use[j.k] = ++tick; S.made++;
    for (const k of Object.keys(S.bufs).sort((a, b2) => S.use[a] - S.use[b2])) { if (S.mb <= o.cap) break; if (k !== j.k && !S.keep.has(k)) { S.mb -= S.bufs[k].mb; delete S.bufs[k]; } }
  }
  S.need = (l, front) => { const w = l.filter(k => D[k] && !S.bufs[k] && !(S.busy && S.busy.k === k)); if (front) S.q = w.concat(S.q.filter(k => !w.includes(k))); else for (const k of w) if (!S.q.includes(k)) S.q.push(k); };
  S.has = l => l.every(k => !D[k] || S.bufs[k]);
  S.touch = l => { for (const k of l) S.use[k] = ++tick; };
  S.cap = v => { o.cap = v; };
  S.step = function () {
    if (S.busy && S.busy.wait) return false; if (!S.busy) { let k; while ((k = S.q.shift()) && S.bufs[k]); if (!k) return false; try { S.busy = begin(k); } catch (e) { S.fail++; S.busy = null; return S.q.length > 0; } S.steps++; return true; }
    const j = S.busy, a = j.L[j.i], t0 = performance.now(); let to = j.to; if (j.d.lv) { to = j.c.createGain(); to.gain.value = j.d.lv[j.i]; to.connect(j.to); } j.d.mk(j.c, to, j.d.keys[j.i], a.at, { sr: j.sr, dur: a.len, slot: a.len, loop: j.d.loop, rn: j.rn }); j.i++; S.steps++; S.worst = Math.max(S.worst, performance.now() - t0);
    if (j.i >= j.d.keys.length) { j.wait = true; const fin = b => { if (S.busy === j) { S.busy = null; if (b) done(j, b); else S.fail++; } j.res && j.res(); }; const p = j.c.startRendering(); if (p && p.then) p.then(fin, () => fin(null)); else j.c.oncomplete = e => fin(e.renderedBuffer); }
    return true;
  };
  S.load = async function (l) { S.need(l || Object.keys(D)); for (;;) { while (S.step()); const j = S.busy; if (!j) break; await new Promise(r => { j.res = r; }); } return S; };
  S.drop = () => { S.bufs = {}; S.q = []; S.mb = 0; S.busy = null; };
  return S;
}

// ================= 即時的吹管與拉弦 =================
// w: 泛音　n: 氣聲（量、濾波倍頻、Q）　vib: [頻率, 音分, 幾秒後起]　gl: 滑音秒數　sc: 起音差幾音分　eq: 固定共鳴　lp: 最亮到哪
const SING = {
  xiao: { w: [1, .17, .10, .03, .012], n: [.13, 3, 3.5], vib: [4.8, 14, .4], gl: .07, sc: -26, at: .06, g: 1 },
  dizi: { w: [1, .62, .42, .30, .16, .10, .07, .04], n: [.07, 2, 2.5], vib: [5.3, 13, .3], gl: .045, sc: -30, at: .028, g: .62, eq: [[2600, 1.2, 4]], lp: 9000 },
  erhu: { w: [1, .78, .62, .40, .46, .30, .24, .16, .13, .09, .07, .05], n: [.035, 4, 1.2], vib: [5.6, 24, .16], gl: .085, sc: -45, at: .07, g: .55, eq: [[520, 1.4, 3], [1150, 1.6, 5], [2700, 1.4, 3]], lp: 5200 },
  guan: { w: [1, .55, .82, .34, .52, .20, .26, .10, .12, .05], n: [.05, 2, 1.5], vib: [4.6, 22, .35], gl: .09, sc: -70, at: .05, g: .52, eq: [[950, 1.5, 5]], lp: 3800 },
  xun: { w: [1, .07, .09, .02], n: [.22, 1.5, 1.8], vib: [4.2, 11, .5], gl: .10, sc: -35, at: .09, g: 1.15 }
};

// ================= 演奏 =================
function voices(c, st, opt) {
  const V = { c, st, alive: 0, peak: 0, born: 0, cap: 56, lite: false, dropped: 0, missed: 0, live: new Set(), log: null }, waves = {}, o = opt || {}, SR = c.sampleRate;
  let nb = null; const noiseBuf = () => { if (nb) return nb; const r = rng(77), n = 24000 * 2, d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1; nb = c.createBuffer(1, n, 24000); nb.copyToChannel(d, 0); return nb; };
  const wave = k => { if (waves[k]) return waves[k]; const w = SING[k].w, re = new Float32Array(w.length + 1), im = new Float32Array(w.length + 1); for (let i = 0; i < w.length; i++) im[i + 1] = w[i]; return waves[k] = c.createPeriodicWave(re, im); };
  const reg = (h, nodes, srcs) => { h.nodes = nodes; h.srcs = srcs; V.alive += nodes.length; V.born++; V.live.add(h); V.peak = Math.max(V.peak, V.live.size); let left = srcs.length; for (const s of srcs) s.onended = () => { if (--left > 0) return; free(h); }; return h; };
  function free(h) { if (!V.live.delete(h)) return; V.alive -= h.nodes.length; for (const n of h.nodes) try { n.disconnect(); } catch (e) { /* 已經斷了 */ } }
  V.kill = part => { for (const h of [...V.live]) if (h.part === part) { for (const s of h.srcs) { s.onended = null; try { s.stop(); } catch (e) { /* 還沒開始 */ } } free(h); } };
  // 一個音條裡的音。p: 0 可以先省掉 … 2 不能省；from: 從哪個音滑上來；len: 秒；a: 起音；r: 放掉；at: 從音的第幾秒開始
  V.hit = function (to, part, k, m, t, v, x) {
    x = x || {}; const q = st.bufs[k]; if (!q) { V.missed++; return null; } const pr = x.p == null ? 1 : x.p; if (V.live.size >= V.cap - (2 - pr) * (V.lite ? 3 : 4) || V.lite && pr < 1) { V.dropped++; return null; }
    const d = q.d; let i = 0; if (d.list) { let b = 99; for (let j = 0; j < d.it.length; j++) { const e = Math.abs(d.it[j] - m); if (e < b) { b = e; i = j; } } } else { i = d.keys.indexOf(m); if (i < 0) return null; }
    const s = c.createBufferSource(), g = c.createGain(), a = q.L[i], r0 = d.list ? Math.pow(2, (m - d.it[i]) / 12) : 1, rate = r0 * (x.rate || 1), R = s.playbackRate; s.buffer = q.b; R.value = rate;
    if (x.from != null) { const f = Math.pow(2, (x.from - m) / 12), h = x.hold == null ? .06 : x.hold; R.setValueAtTime(rate * f, t); R.setValueAtTime(rate * f, t + h); R.exponentialRampToValueAtTime(rate, t + h + (x.gl || .13)); }
    if (x.vib) { const n = 40, k2 = new Float32Array(n), T = Math.min(2.2, a.len - .7); for (let j = 0; j < n; j++) k2[j] = rate * (1 + x.vib * Math.min(1, j / 9) * Math.sin(j / (n - 1) * T * 5 * 6.283) * (1 - j / n * .6)); try { R.setValueCurveAtTime(k2, t + (x.from != null ? .36 : .28), T); } catch (e) { /* 老瀏覽器：不抖也好聽 */ } }
    const G = g.gain; let end; if (d.loop || x.a) G.value = 0;      // 起點落在兩個樣本之間時，第一個樣本會用到音量的初值：是 1 就爆一下
    if (d.loop) { const A = x.a || .12, r = x.r || .25, L = Math.max(x.len || 1, A + .02); s.loop = true; s.loopStart = a.at + PRE; s.loopEnd = a.at + PRE + d.loop; G.setValueAtTime(0, t); G.linearRampToValueAtTime(v, t + A); G.setValueAtTime(v, t + L); G.linearRampToValueAtTime(0, t + L + r); s.start(t, a.at + PRE + ((x.ph || 0) % 1) * d.loop); end = t + L + r + .02; s.stop(end); }
    else { const full = a.len / rate, L = Math.min(x.len || 99, full); if (x.a) { G.setValueAtTime(0, t); G.linearRampToValueAtTime(v, t + x.a); } else G.setValueAtTime(v, t); if (L < full - .02) { const r = x.r || .05; G.setValueAtTime(v, t + L); G.setTargetAtTime(0, t + L, r / 3); s.start(t, a.at); end = Math.min(t + full, t + L + r * 2); s.stop(end); } else { s.start(t, a.at, a.len); end = t + full; } }
    s.connect(g); g.connect(to); st.use[k] = (st.use[k] || 0) + .001; if (V.log) V.log.push({ t: +t.toFixed(4), k, m, v: +v.toFixed(3), d: +(end - t).toFixed(3), part: part && part.key, r: x.role || '' });
    return reg({ part, end }, [s, g], [s]);
  };
  // 一句吹管或拉弦。N: [[音|null, 拍, 花樣]]　花樣：g 倚音、s 從下面滑、t 顫、b 換氣
  V.sing = function (to, part, kind, t0, N, beat, v) {
    const K = SING[kind]; if (!K) return null; const o2 = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), ns = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(), nodes = [o2, g, l, lg, ns, nf, ng], F = o2.frequency, A = g.gain;
    o2.setPeriodicWave(wave(kind)); l.frequency.value = K.vib[0]; lg.gain.value = 0; l.connect(lg); lg.connect(o2.detune); ns.buffer = noiseBuf(); ns.loop = true; nf.type = 'bandpass'; nf.Q.value = K.n[2]; ng.gain.value = K.n[0]; ns.connect(nf); nf.connect(ng);
    let x = g; if (K.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = K.lp; f.Q.value = -3; f.connect(x); x = f; nodes.push(f); } if (!V.lite) for (const [f, q, d] of K.eq || []) { const e = c.createBiquadFilter(); e.type = 'peaking'; e.frequency.value = f; e.Q.value = q; e.gain.value = d; e.connect(x); x = e; nodes.push(e); }
    o2.connect(x); ng.connect(x); g.connect(to); v *= K.g; A.value = 0; A.setValueAtTime(0, t0); let t = t0, prev = null;
    const GL = K.gl;
    for (let i = 0; i < N.length; i++) {
      const [m, bt, fx] = N[i], d = bt * beat; if (m == null) { A.setTargetAtTime(0, t, .06); prev = null; t += d; continue; }
      const f = hz(m), e = fx && fx.v || 1, nx = N[i + 1], last = !nx || nx[0] == null; let s = t;
      if (fx && fx.g) { const gf = hz(fx.g); F.setValueAtTime(gf, t); s = t + Math.min(.085, d * .3); F.setValueAtTime(gf, s); F.exponentialRampToValueAtTime(f, s + .03); }
      else if (prev == null || fx && fx.s) { const f0 = fx && fx.s ? hz(fx.s) : cent(f, K.sc); F.setValueAtTime(f0, t); F.exponentialRampToValueAtTime(f, t + (fx && fx.s ? Math.min(.2, d * .4) : .09)); }
      else if (prev !== m) { F.setValueAtTime(hz(prev), t); F.exponentialRampToValueAtTime(f, t + Math.min(GL, d * .4)); } else F.setValueAtTime(f, t);
      if (fx && fx.t) { const up = hz(fx.t), n = Math.max(2, Math.floor(d * .55 / .075)); for (let j = 0; j < n; j++) F.setValueAtTime(j % 2 ? f : up, s + .16 + j * .075); F.setValueAtTime(f, s + .16 + n * .075); }
      nf.frequency.setValueAtTime(Math.min(f * K.n[1], 7000), t);
      if (prev == null) { A.setTargetAtTime(v * e * 1.1, t, K.at); A.setTargetAtTime(v * e, t + .24, .14); } else { if (prev === m) A.setTargetAtTime(v * e * .35, t - .035, .012); A.setTargetAtTime(v * e, t + .002, .05); }
      if (d > .7) { A.setTargetAtTime(v * e * 1.12, t + d * .35, d * .2); A.setTargetAtTime(v * e * .78, t + d * .72, d * .2); }
      lg.gain.setValueAtTime(0, t); if (d > .55) { lg.gain.setValueAtTime(0, t + K.vib[2]); lg.gain.linearRampToValueAtTime(K.vib[1], t + Math.max(K.vib[2] + .1, Math.min(d, K.vib[2] + .8))); }
      if (V.log) V.log.push({ t: +t.toFixed(4), k: kind, m, v: +(v * e).toFixed(3), d: +d.toFixed(3), part: part && part.key, r: 'lead', o: fx ? Object.keys(fx).join('') : '' });
      t += d; if (last) A.setTargetAtTime(0, t - .03, .09); prev = m;
    }
    A.setTargetAtTime(0, t, .1); const end = t + .8; for (const q of [o2, l, ns]) { q.start(t0); q.stop(end); } return reg({ part, end, sing: true }, nodes, [o2, l, ns]);
  };
  return V;
}

// ================= 共用的殘響：八條延遲線，前面兩段小擴散 =================
function reverb(c, out) {
  const inp = c.createGain(), R = { inp, n: 0 }, G = v => { const g = c.createGain(); g.gain.value = v; R.n++; return g; }, Dl = t => { const d = c.createDelay(.2); d.delayTime.value = t; R.n++; return d; }; let x = inp;
  const hp = bq(c, 'highpass', 170), lp0 = bq(c, 'lowpass', 6500); x.connect(hp); hp.connect(lp0); x = lp0; const p0 = Dl(.018); x.connect(p0); x = p0;
  // 擴散只往前走，不繞圈：瀏覽器處理迴圈時，哪一條線晚一格每次不一定，繞圈的擴散器會讓同一首曲子這次比下次響 6 分貝（實測）
  for (const L of [[[0, .62], [.0047, -.55], [.0113, .45], [.0173, .33]], [[0, .62], [.0071, .55], [.0157, -.45], [.0263, .33]]]) { const o = G(1); for (const [t, g] of L) { const k = G(g); if (t) { const d = Dl(t); x.connect(d); d.connect(k); } else x.connect(k); k.connect(o); } x = o; }
  // 八條各自回授的延遲線。不能互相交叉：同樣的原因，交叉的矩陣不守恆，尾音會越來越大（實測）
  const T = [.0437, .0483, .0531, .0571, .0637, .0683, .0739, .0797], fl = [], fb = [], mg = c.createChannelMerger(2), w = G(.42); w.connect(out); mg.connect(w);
  T.forEach((t, i) => { const d = Dl(t), f = bq(c, 'lowpass', 3800, .6), g = G(0), a = G(i & 1 ? -.87 : .87), b = G(i & 2 ? -.87 : .87); x.connect(d); d.connect(f); f.connect(g); g.connect(d); fl.push(f); fb.push(g); d.connect(a); a.connect(mg, 0, 0); d.connect(b); b.connect(mg, 0, 1); });
  // rt: 尾音掉 60 dB 要幾秒
  R.room = (rt, bright, t) => { fb.forEach((f, i) => f.gain.setTargetAtTime(Math.pow(10, -3 * T[i] / rt), t || 0, .4)); for (const f of fl) f.frequency.setTargetAtTime(bright || 3800, t || 0, .4); };
  R.off = () => { try { inp.disconnect(); w.disconnect(); for (const f of fb) f.disconnect(); } catch (e) { /* 已經斷了 */ } };
  return R;
}
XX.bgmKit = { STRIPS: D, SING, store, voices, reverb, hz, rng, bq };
})();
