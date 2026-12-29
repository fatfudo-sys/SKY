// 99-sx-fb-b1-4-sound.js — 〈汴河水寨・冬衣〉的聲音：水拍樁、蛙、遠處划拳、鐵鍊、夜裡水底的一聲牛吼（黑蛟起來之前越近越響）。全部現做；關了音效、沒有聲音裝置就安靜。
//   只有一聲一聲的短音，沒有一直響著的聲源，離開就自然停。XX.fuben.shui.snd 有各種響過幾次（測試看）。
const XX = window.XX, MD = XX && XX.modi, FB = XX && XX.fuben, NS = FB && FB.shui; if (!MD || !MD.floor || !NS) return;
const P = S.player, hyp = Math.hypot, rand = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const SND = NS.snd = { lap: 0, frog: 0, shout: 0, chain: 0, ox: 0 };
let NB = null, T = { lap: 1, frog: 3, shout: 8, chain: 6, ox: 12 };
const ready = () => { if (!S.sfx || XX.state !== 'play') return false; try { AC = AC || new AudioContext(); return AC.state === 'running'; } catch (e) { return false; } };      // eslint-disable-line no-global-assign
const env = (t, a, d, v) => { const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(v, .0002), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(AC.destination); return g; };
const filt = (type, f, q, to) => { const n = AC.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
const osc = (type, f, t, len, to) => { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(t + len); return o; };
function noise(t, len, to) { if (!NB || NB.sampleRate !== AC.sampleRate) { NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const c = NB.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = rand() * 2 - 1; } const s = AC.createBufferSource(); s.buffer = NB; s.connect(to); s.start(t, rand() * .5); s.stop(t + len); }
const PLAY = {
  lap(t) { for (let i = 0; i < 2; i++) { const s = t + i * (.18 + rand() * .2), g = env(s, .09, .35, .020 - i * .006); noise(s, .5, filt('lowpass', 380 + rand() * 420, 1.4, g)); } },
  frog(t) { const f = 190 + rand() * 120, n = 2 + (rand() * 4 | 0); for (let i = 0; i < n; i++) { const s = t + i * .16, g = env(s, .012, .09, .012), o = osc('square', f, s, .12, filt('bandpass', f * 4.2, 6, g)); o.frequency.linearRampToValueAtTime(f * 1.25, s + .1); } },
  shout(t, v) { const call = [1, 1.35, .9, 1.5]; for (let i = 0; i < 3 + (rand() * 2 | 0); i++) { const s = t + i * .42, f = (i % 2 ? 150 : 118) * call[rand() * 4 | 0], g = env(s, .03, .2, .016 * v), lp = filt('lowpass', 1100, .5, g), a = filt('bandpass', 620 + rand() * 180, 4, lp), o = osc('sawtooth', f, s, .26, a); o.frequency.linearRampToValueAtTime(f * (rand() < .5 ? 1.18 : .82), s + .22); } },
  chain(t, v) { for (let i = 0; i < 4; i++) { const s = t + i * .09 + rand() * .05; for (const k of [1, 2.76, 5.4]) osc('sine', (520 + rand() * 90) * k, s, .22, env(s, .003, .16, .006 * v / k)); noise(s, .05, filt('highpass', 3200, .7, env(s, .002, .04, .008 * v))); } },
  ox(t, v) { const g = env(t, .7, 2.0, .10 * v), lp = filt('lowpass', 210, 2.5, g); for (const [f, k] of [[62, 1], [93.5, .5]]) { const m = AC.createGain(); m.gain.value = k; m.connect(lp); const o = osc('sawtooth', f, t, 2.8, m); o.frequency.linearRampToValueAtTime(f * 1.18, t + .9); o.frequency.linearRampToValueAtTime(f * .72, t + 2.6); const l = AC.createOscillator(), d = AC.createGain(); l.frequency.value = 5.5; d.gain.value = f * .03; l.connect(d); d.connect(o.frequency); l.start(t); l.stop(t + 2.8); } }
};
const play = (k, v) => { try { PLAY[k](AC.currentTime + .02, v == null ? 1 : v); SND[k]++; } catch (e) { /* 沒有聲音裝置 */ } };
function tick(dt, run) {
  for (const k in T) T[k] -= dt; const go = ready(), f = run.F.f, s = run.s, jiao = MD.group('jiao'), boss = jiao && jiao.st === 'up', over = run.won || (jiao && jiao.st === 'done');
  if (T.lap <= 0) { T.lap = 1.3 + rand() * 2.2; if (go) play('lap'); }
  if (T.frog <= 0) { T.frog = (f === 1 ? 2.5 : 7) + rand() * 5; if (go && !boss) play('frog'); }
  if (T.shout <= 0) { T.shout = (f === 1 ? 14 : 9) + rand() * 12; if (go && !over && !boss && !run.done.has('tou')) play('shout', f === 1 ? .5 : clamp(1 - hyp(P.x - s.x, P.z - s.z - 14) / 70, .3, 1)); }
  if (T.chain <= 0) { T.chain = 5 + rand() * 9; if (go && !over) { const gz = f === 1 ? 42 : run.done.has('tou') ? 44 : -8, d = hyp(P.x - s.x, P.z - s.z - gz); if (d < 45) play('chain', clamp(1 - d / 45, .15, 1)); } }
  if (T.ox <= 0) { const near = clamp(1 - hyp(P.x - s.x, P.z - s.z - 46) / 100, 0, 1); T.ox = f === 2 ? 30 - near * 18 + rand() * 8 : 40 + rand() * 30; if (go && !over && !boss) play('ox', f === 2 ? .25 + near * .75 : .15); }
}
XX.onReady(function szSound() { if (!MD.duns.shuizhai) return; for (const f of [1, 2]) MD.floor('shuizhai', f, { tick, enter() { T = { lap: 1, frog: 3, shout: 8, chain: 6, ox: 12 }; } }); }, 'shuizhai:sound');
