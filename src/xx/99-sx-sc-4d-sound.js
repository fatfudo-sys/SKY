// 99-sx-sc-4d-sound.js — 〈獸潮〉的底聲與遠近：獸群的悶雷（越近越沉、越多越密）、關上的風、撞門時木頭與瓦、守軍齊喊、谷裡的長嚎與低吼、遠處的鼓、獸王的心跳。
//   一聲一聲的那些（放弦、號角、滾石、撞門、骨鼓、骨笛、吼）在 -2a-kit 與 -3d-kit；這裡只補一直在的與遠處的。全部現做；關了音效、沒有聲音裝置就安靜。
//   一直響的三條（悶雷、風、心跳）每幀只預約到 0.9 秒後就自己收掉，暫停、切走分頁、離開都不會卡著響。SC.snd.plays 記各種響過幾次，SC.snd.bed 是現在的音量目標（測試看）。
const XX = window.XX, MD = XX && XX.modi, SC = XX && XX.shouchao; if (!MD || !MD.floor || !SC) return;
const P = S.player, hyp = Math.hypot, rnd = Math.random, min = Math.min, max = Math.max, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const WZ_ = SC.WZ, N = SC.snd = { plays: {}, bed: { herd: 0, wind: 0, beat: 0 } }, err = (w, e) => XX.logErr && XX.logErr('shouchao:sound.' + w, e);
const ready = () => { if (!S.sfx || XX.state !== 'play') return false; try { AC = AC || new AudioContext(); return AC.state === 'running'; } catch (e) { return false; } };      // eslint-disable-line no-global-assign
let NB = null; const noise = () => { if (NB && NB.sampleRate === AC.sampleRate) return NB; const n = AC.sampleRate * 3, b = AC.createBuffer(1, n, AC.sampleRate), c = b.getChannelData(0); let q = 0; for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1; q = q * .55 + w * .45; c[i] = q * 1.5; } return NB = b; };
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(max(p, .0002), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const osc = (o, t, type, f0, f1, a, p, d) => { const s = AC.createOscillator(), g = AC.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(g); g.connect(o); s.start(t); s.stop(t + a + d + .05); return s; };
const air = (o, t, type, f0, f1, q, a, p, d) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise(); s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(b); b.connect(g); g.connect(o); s.start(t, rnd() * 2); s.stop(t + a + d + .05); };
const last = {}; function play(k, v, f, gap) { N.plays[k] = (N.plays[k] || 0) + 1; if (gap) { const t = performance.now(); if (t - (last[k] || -1e9) < gap * 1000) return; last[k] = t; } if (!(v > .003) || !ready()) return; try { const o = AC.createGain(); o.gain.value = v; o.connect(AC.destination); if (SC.guard && SC.guard.body) SC.guard.body(k, o); f(o, AC.currentTime + .01); setTimeout(() => { try { o.disconnect(); } catch (e) { /* 已經斷開 */ } }, 6500); } catch (e) { /* 沒有聲音裝置 */ } }
const vol = (x, z, r) => { const L = MD.live; if (!L) return 0; const d = hyp(L.x + x - P.x, L.z + z - P.z); return d > r ? 0 : (1 - d / r) ** 1.3; };
/** 人聲：兩道共鳴，幾個人就疊幾條，音高各差一點 */
function vox(o, t, f0, f1, d, F1, F2, n, p) { const m = AC.createGain(); env(m, t, .04, p, d); for (const [f, q, a] of [[F1, 5, 1], [F2, 7, .5]]) { const b = AC.createBiquadFilter(), g = AC.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = a; m.connect(b); b.connect(g); g.connect(o); } for (let i = 0; i < n; i++) { const s = AC.createOscillator(), k = 1 + (i - (n - 1) / 2) * .05 + (rnd() - .5) * .03; s.type = 'sawtooth'; const u = t + rnd() * .07; s.frequency.setValueAtTime(f0 * k * .92, u); s.frequency.linearRampToValueAtTime(f0 * k, u + .06); s.frequency.exponentialRampToValueAtTime(f1 * k, u + d); s.connect(m); s.start(u); s.stop(u + d + .15); } }

Object.assign(N, {
  /** 撞門：整座城樓跟著一沉，樑上的木頭「嘎」一聲、簷瓦碎碎地響 */
  thud: k => play('thud', .34 * k, (o, t) => { osc(o, t, 'sine', 54, 24, .006, 1, .75); osc(o, t, 'triangle', 88, 40, .004, .45, .24); air(o, t, 'lowpass', 240, 90, .8, .006, .8, .40); const c = osc(o, t + .10, 'sawtooth', 96 + rnd() * 30, 62, .05, .07, .30); void c; for (let i = 0; i < 6; i++) air(o, t + .12 + rnd() * .45, 'bandpass', 3000 + rnd() * 2200, 2400, 9, .002, .12, .04); }, .30),
  shout: (x, z, n) => play('shout', .17 * vol(x, z, 60), (o, t) => { vox(o, t, 176, 128, .30, 690, 1180, n || 5, .9); air(o, t + .02, 'bandpass', 1500, 1100, 1.2, .01, .16, .16); }, .5),
  cheer: (x, z) => play('cheer', .12 * max(.35, vol(x, z, 80)), (o, t) => { for (const [k, f] of [[0, 178], [.52, 190], [1.04, 214]]) { vox(o, t + k, f, f * .80, k > 1 ? .62 : .26, 730, 1220, 8, .85); air(o, t + k, 'bandpass', 1300, 900, 1, .02, .20, .30); } }, 2),
  hup: () => play('hup', .12 * vol(0, WZ_ - 5, 34), (o, t) => { vox(o, t, 132, 98, .16, 560, 980, 3, .9); }, .8),
  howl: v => play('howl', .12 * v, (o, t) => { for (let i = 0; i < 3; i++) { const s = AC.createOscillator(), g = AC.createGain(), b = AC.createBiquadFilter(), u = t + i * .55 + rnd() * .3, f = 250 + rnd() * 90, T = 1.9 + rnd() * .8; s.type = 'triangle'; b.type = 'lowpass'; b.frequency.value = 760; s.frequency.setValueAtTime(f * .6, u); s.frequency.exponentialRampToValueAtTime(f * 1.25, u + .5); s.frequency.setValueAtTime(f * 1.25, u + T * .55); s.frequency.exponentialRampToValueAtTime(f * .7, u + T); env(g, u, .3, .5, T - .3); s.connect(b); b.connect(g); g.connect(o); s.start(u); s.stop(u + T + .1); } }, 3),
  bellow: v => play('bellow', .11 * v, (o, t) => { const n = 1.3 + rnd() * .6; vox(o, t, 74, 46, n, 250, 620, 3, .8); air(o, t, 'bandpass', 320, 140, 1.1, .12, .5, n); osc(o, t, 'sine', 52, 34, .1, .6, n); }, 1.6),
  farDrum: v => play('farDrum', .085 * v, (o, t) => { for (const k of [0, .62]) { osc(o, t + k, 'sine', 66, 38, .012, k ? .7 : 1, 1.3); air(o, t + k, 'lowpass', 190, 80, .8, .01, .3, .5); } }, 2),
  crackle: v => play('crackle', .30 * v, (o, t) => { for (let i = 0; i < 5; i++) air(o, t + rnd() * .5, 'bandpass', 1500 + rnd() * 2600, 1200, 5, .001, .5 * rnd() + .15, .03); }, .1)
});


// ================= 一直在的三條 =================
let BD = null; function bed() {
  if (BD && BD.ac === AC) return BD; const g = () => { const q = AC.createGain(); q.gain.value = 0; q.connect(AC.destination); return q; }, src = (type, f, q, to) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(); s.buffer = noise(); s.loop = true; s.loopStart = 0; s.loopEnd = 2.9; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(to); s.start(0, rnd() * 2); return { s, b }; };
  BD = { ac: AC, herd: g(), trot: g(), wind: g(), on: [] }; const a = src('lowpass', 105, .9, BD.herd), sb = AC.createOscillator(), sg = AC.createGain(); sb.type = 'sine'; sb.frequency.value = 41; sg.gain.value = .22; sb.connect(sg); sg.connect(BD.herd); sb.start(); const m = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(); m.gain.value = .55; l.type = 'triangle'; l.frequency.value = 9.4; lg.gain.value = .45; l.connect(lg); lg.connect(m.gain); l.start(); m.connect(BD.trot); const b = src('bandpass', 230, .9, m), c = src('bandpass', 420, .7, BD.wind), wl = AC.createOscillator(), wg = AC.createGain(); wl.frequency.value = .11; wg.gain.value = 170; wl.connect(wg); wg.connect(c.b.frequency); wl.start(); BD.a = a; BD.b = b; BD.nodes = [a.s, b.s, c.s, sb, l, wl]; return BD; }
const hold = (g, v) => { const t = AC.currentTime, p = g.gain; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, .22); p.setTargetAtTime(0, t + .9, .25); };      // 沒有下一次來續，自己就收
const kill = () => { if (!BD) return; const B = BD; BD = null; try { for (const g of [B.herd, B.trot, B.wind]) { g.gain.cancelScheduledValues(B.ac.currentTime); g.gain.setTargetAtTime(0, B.ac.currentTime, .15); } setTimeout(() => { for (const n of B.nodes) try { n.stop(); } catch (e) { /* 停過了 */ } for (const g of [B.herd, B.trot, B.wind]) try { g.disconnect(); } catch (e) { /* 斷過了 */ } }, 900); } catch (e) { err('kill', e); } };
/** 獸群有多近、多密：0…1 */
function herd() { const H = SC.herd; if (!H || !H.live || H.frozen || !H.n) return 0; let k = 0; const A = H.A, st = H.n > 160 ? 3 : 2; for (let i = 0; i < H.n; i += st) if (A.v[i] > 1.4) k += st * clamp(1.15 - A.z[i] / 118, 0, 1) ** 1.6; return 1 - Math.exp(-k / 46); }

let bt = 0, sT = {}, heart = 0, G0 = 0; const due = (k, dt, a, b) => { if (sT[k] == null) sT[k] = a * rnd() + 1; if ((sT[k] -= dt) > 0) return false; sT[k] = a + rnd() * (b - a); return true; };
function tick(f, dt, run) {
  const V = SC.waves || {}, X = SC.foe, wall = f === 1 && SC.guard && SC.guard.onWall(), w = V.w || 0;
  if ((bt -= dt) <= 0) { bt = .2; const h = f === 1 ? herd() : 0, B = N.bed; B.herd = h * (wall ? 1 : .72); B.wind = (f === 1 ? wall ? 1 : .35 : .5); if (ready()) try { const b = bed(); hold(b.herd, .20 * B.herd); hold(b.trot, .085 * B.herd ** 1.5); hold(b.wind, .020 * B.wind); b.a.b.frequency.setTargetAtTime(78 + 70 * h, AC.currentTime, .3); } catch (e) { err('bed', e); } }
  let near = 0; for (const l of run.F.fires || []) near = max(near, vol(l.x, l.z, 11)); if (near > .1 && due('fire', dt, .25, .9)) N.crackle(near);
  if (f === 1) {
    if (V.ph === 'on') { if (w > 0 && due('howl', dt, 9, 17)) N.howl(.6 + .4 * N.bed.herd); if (w > 1 && due('bellow', dt, 8, 15)) N.bellow(.5 + .5 * N.bed.herd); if (V.w === 3 && SC.gate.hits > G0 + 3) { G0 = SC.gate.hits; N.hup(); } if (SC.gate.hits < G0) G0 = 0; }
    if ((V.ph === 'ready' && w > 0 || V.ph === 'done') && due('far', dt, 7, 11)) N.farDrum(.35 + .16 * w);
  } else { const K = X && X.king && X.king(), B = K && K.scB; if (K && K.alive && B && B.live) { const r = B.kneel ? 1.5 : .86; if ((heart -= dt) <= 0) { heart = r; N.bed.beat = 1; play('heart', .13 * vol(K.x - MD.live.x, K.z - MD.live.z, 70), (o, t) => { osc(o, t, 'sine', 58, 32, .008, 1, .20); osc(o, t + .19, 'sine', 50, 30, .008, .65, .22); }); } if (!B.kneel && due('kb', dt, 7, 12)) N.bellow(.5); } else { N.bed.beat = 0; if (!run.won && due('far', dt, 9, 14)) N.farDrum(.4); } }
}
XX.on('scWave', (w, s) => { if (!MD.run || MD.run.F.dun.id !== 'shouchao' || MD.run.F.f !== 1) return; const L = [[-20, WZ_ + 2], [20, WZ_ + 2]]; if (s === 'on' && w > 0) for (const [x, z] of L.slice(0, 1)) N.shout(x, z, 7); if (s === 'off' && w > 0) N.cheer(P.x - MD.live.x + 8, WZ_); });
XX.on('scNail', () => N.bellow(.8));
for (const f of [1, 2]) MD.floor('shouchao', f, { enter() { sT = {}; bt = 0; heart = 0; G0 = 0; }, tick(dt, run) { try { tick(f, dt, run); } catch (e) { err('tick', e); } }, leave: kill });
XX.on('modiLeave', kill);
