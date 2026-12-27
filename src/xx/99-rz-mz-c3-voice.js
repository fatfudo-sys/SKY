// 99-rz-mz-c3-voice.js — 魔宗城寨的聲音、短句，與第三章之後守在壇心的雲夢弟子。
//   · 句子浮在說話的人頭上（XX.ui.floatText），一次一句，不進對話框。平時的閒話要玩家走近、對方沒發現他才聽得到。
//   · 聲音全用 WebAudio 現做：操練的喝聲與踏步、上殿的低誦、血獒的嗥與吠、舉燈的銅鑼。跟著 V.beat() 走，嘴、腳、刀對得上。
//   · 雲夢弟子只是人影（qzLife），打不得、不動手；劇情開打或比武時退開。說明：docs/modules/demon.md「住在裡面的人」
const XX = window.XX, Z = XX && XX.mz, V = Z && Z.posts, F = Z && Z.folk, C = Z && Z.crowd, LIFE = XX && XX.qzLife, ES = XX && XX.enemySys; if (!V || !V.beat || !F || !ES || !ES.net) return;
const P = S.player, A = Z.air, rnd = Math.random, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, hyp = Math.hypot, PI = Math.PI, TAU = PI * 2, now = ES.net.now, clamp = (v, a, b) => v < a ? a : v > b ? b : v, calm = () => A.calm > .5;
const TU = { hear: 17, warn: 26, every: [7, 13], gap: 2.4 }, O = Z.voice = { tune: TU, said: 0, last: '', plays: {}, guards: [] };

// ===============================================================================================================
// 句子
// ===============================================================================================================
const SAY = O.lines = {
  // 平時（沒發現玩家）
  idle: {
    mz_novice: ['新來的，鞋脫了要擺齊。', '別處不收我，這裡收。', '今天的飯多了一勺。', '別問底下有什麼。', '站直。執事在看。', '你也聽見了？有人在敲。', '我娘以為我在學木工。'],
    mz_blade: ['刀要天天磨。', '手別抖。抖了就再來一百下。', '昨天那個新來的，跑了。', '別站在風口上。'],
    mz_lantern: ['燈別倒著提……不對，就是要倒著提。', '一更，無事。', '走慢點，油要灑了。', '誰的燈滅了？'],
    mz_banner: ['這面幡，我自己縫的。', '起風了，扶好。'],
    mz_seal: ['硃砂又不夠了。', '這一筆不能斷。'],
    mz_guard: ['……', '殿裡的椅子，今天又擦了一遍。', '沒有令牌，不得上前。'],
    mz_keeper: ['乖，再等等，還沒到時候。', '別把手伸進籠子。', '牠認得我的腳步。']
  },
  // 第三章之後（殘部）
  after: {
    mz_novice: ['壇主沒了，那我們聽誰的？', '山下還收人嗎？', '我不敢回家。', '飯是冷的。'],
    mz_blade: ['守著。總會有人來的。', '別點那麼多燈，底下看得見。'],
    mz_lantern: ['還是要點燈。底下的人要看路。', '壇心的燈，都換成他們的了。'],
    mz_banner: ['幡還在，人就還在。'], mz_seal: ['剩下的符，夠用三天。'],
    mz_guard: ['殿在，我在。', '椅子還是空的，還是要擦。'], mz_keeper: ['人跑了，獸沒跑。']
  },
  // 發現玩家
  spot: {
    mz_novice: ['有人闖山！', '站住！', '是雲夢的人！', '別讓他過去！'], mz_blade: ['拿下！', '一起上！', '正好試刀。'], mz_lantern: ['誰在那裡？', '有生人！'],
    mz_banner: ['結陣！', '都到幡下來！'], mz_seal: ['腳下留神。', '退後，讓我來。'], mz_guard: ['止步。', '再上一階，就別下去了。'], mz_keeper: ['去！', '餓了三天了，去吧！'], qz_blood_cultist: ['來者何人！', '拿下！']
  },
  // 操練的教頭；牆上看熱鬧的；弟子寮
  chief: ['再來！', '腰沉下去！', '齊一點！', '出刀要快，收刀要穩！', '歇一口氣！'],
  wall: ['下面打起來了！', '快去稟報執事！', '看，有人闖進來了！', '那是誰？'],
  dorm: ['水還熱嗎？', '你的鞋朝外擺了。', '輪到誰挑水？', '晚課別遲到。'],
  // 雲夢弟子
  watch: ['上頭那座殿還沒清乾淨，小心。', '夜裡下去巡一圈，回來粥就涼了。', '守夜的津貼，周執事說再算算。', '底下有聲音。敲三下，停一停，又敲三下。', '這裡交給我們。'],
  watchHot: ['有動靜！', '守住階口！', '結劍陣！']
};
const last = {}; let sayT = 0;
// 一句話：同一時間只讓一個人開口
function speak(o, key, list, col, size, loud) {
  const t = now(); if (!loud && t < sayT || !list || !list.length) return false; const f = XX.ui && XX.ui.floatText; if (!f) return false; let i = Math.floor(rnd() * list.length); if (list.length > 1 && last[key] === i) i = (i + 1) % list.length; last[key] = i; sayT = t + TU.gap;
  try { f(o.x, o.y + (o.h || 1.8) + .55, o.z, list[i], col || '#e9cdb4', size || .84); } catch (e) { return false; } O.said++; O.last = list[i]; return true;
}
O.speak = speak;

// ===============================================================================================================
// 聲音。都很短、都有遠近；沒有聲音裝置就安靜
// ===============================================================================================================
const NB = {}; const noise = sec => { const k = sec + '@' + AC.sampleRate; if (NB[k]) return NB[k]; const b = AC.createBuffer(1, AC.sampleRate * sec | 0, AC.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = rnd() * 2 - 1; return NB[k] = b; };
const vol = (x, z, r) => { const d = hyp(x - P.x, z - P.z); return d > r ? 0 : (1 - d / r) ** 1.6; };
const play = (k, g0, f) => { O.plays[k] = (O.plays[k] || 0) + 1; if (!S.sfx || !(g0 > .004)) return; try { AC = AC || new AudioContext(); if (AC.state !== 'running') return; const o = AC.createGain(); o.gain.value = g0; o.connect(AC.destination); f(AC.currentTime + .01, o); setTimeout(() => { try { o.disconnect(); } catch (e) { /* 已經斷開 */ } }, 6000); } catch (e) { /* 沒有聲音裝置 */ } };      // eslint-disable-line no-global-assign
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
// 人聲：幾個鋸齒波過兩個共振峰
function vox(t, o, f0, f1, dur, F1, F2, n, p) { const m = AC.createGain(); env(m, t, .035, p, dur); for (const [fq, q, a] of [[F1, 5, 1], [F2, 7, .55]]) { const b = AC.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fq; b.Q.value = q; const g = AC.createGain(); g.gain.value = a; m.connect(b); b.connect(g); g.connect(o); } for (let i = 0; i < n; i++) { const s = AC.createOscillator(), k = 1 + (i - (n - 1) / 2) * .035 + (rnd() - .5) * .02; s.type = 'sawtooth'; s.frequency.setValueAtTime(f0 * k, t); s.frequency.exponentialRampToValueAtTime(f1 * k, t + dur); s.connect(m); s.start(t + rnd() * .03); s.stop(t + dur + .2); } }
const puff = (t, o, fq, q, p, d, ty) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise(1); b.type = ty || 'bandpass'; b.frequency.value = fq; b.Q.value = q; env(g, t, .006, p, d); s.connect(b); b.connect(g); g.connect(o); s.start(t, rnd() * .3); s.stop(t + d + .1); };
O.shout = (x, z, n) => play('shout', vol(x, z, 70) * .5, (t, o) => { vox(t, o, 168, 104, .24, 760, 1250, min(6, n + 1), .34); puff(t + .02, o, 1500, 1.2, .10, .12); puff(t + .05, o, 95, 1.1, 1.1, .16, 'lowpass'); });
O.bark1 = (x, z) => play('bark', vol(x, z, 46) * .5, (t, o) => { for (const k of [0, .27]) { vox(t + k, o, 240, 118, .13, 620, 1050, 3, .5); puff(t + k, o, 900, 1, .22, .1); } });
O.howl = (x, z, far) => play('howl', far ? .10 : vol(x, z, 90) * .34, (t, o) => { const s = AC.createOscillator(), s2 = AC.createOscillator(), v = AC.createOscillator(), vg = AC.createGain(), g = AC.createGain(), b = AC.createBiquadFilter(), T = 2.3; s.type = 'triangle'; s2.type = 'sawtooth'; b.type = 'lowpass'; b.frequency.value = far ? 700 : 1300; for (const [q, k] of [[s, 1], [s2, 1.004]]) { q.frequency.setValueAtTime(210 * k, t); q.frequency.exponentialRampToValueAtTime(395 * k, t + .55); q.frequency.setValueAtTime(395 * k, t + 1.3); q.frequency.exponentialRampToValueAtTime(240 * k, t + T); } v.frequency.value = 5.2; vg.gain.value = 7; v.connect(vg); vg.connect(s.frequency); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .4); g.gain.setValueAtTime(.5, t + 1.4); g.gain.exponentialRampToValueAtTime(.0001, t + T); const g2 = AC.createGain(); g2.gain.value = .25; s.connect(g); s2.connect(g2); g2.connect(g); g.connect(b); b.connect(o); for (const q of [s, s2, v]) { q.start(t); q.stop(t + T + .1); } });
O.gong = (x, z) => play('gong', vol(x, z, 120) * .55, (t, o) => { for (const k of [0, .42, .84]) for (const [f, a, d] of [[196, .5, 1.6], [311, .28, 1.1], [523, .16, .7], [742, .10, .5]]) { const s = AC.createOscillator(), g = AC.createGain(); s.frequency.setValueAtTime(f * 1.03, t + k); s.frequency.exponentialRampToValueAtTime(f, t + k + .12); env(g, t + k, .006, a, d); s.connect(g); g.connect(o); s.start(t + k); s.stop(t + k + d + .1); } });
O.chain = (x, z) => play('chain', vol(x, z, 26) * .5, (t, o) => { for (let i = 0; i < 7; i++) puff(t + i * .045 + rnd() * .03, o, 2300 + rnd() * 2600, 9, .5, .07); });
// 低誦：夜裡從上殿傳下來，一呼一吸，沒有字
let CH = null; const KEEP = Z.W(Z.L.keep.d - 8, Z.L.keep.s);
function chant() { const d = hyp(P.x - KEEP[0], P.z - KEEP[1]), want = S.sfx && XX.state === 'play' && V.night() && !calm() && A.k > .4 ? clamp(1 - (d - 14) / 95, 0, 1) ** 1.5 * .05 : 0; O.chanting = want > 0; if (!CH && !(want > 0)) return; try { AC = AC || new AudioContext(); if (AC.state !== 'running') return; const t = AC.currentTime; if (!CH) { const g = AC.createGain(), b = AC.createBiquadFilter(), q = []; g.gain.value = 0; b.type = 'lowpass'; b.frequency.value = 420; b.Q.value = 3; for (const f of [82.4, 82.9, 110, 123.6, 164.8]) { const s = AC.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f; s.connect(b); s.start(); q.push(s); } b.connect(g); g.connect(AC.destination); CH = { g, b, q }; } const u = t % 7.6, k = clamp(u / 1.4, 0, 1) * clamp((6.2 - u) / 1.6, 0, 1); CH.g.gain.setTargetAtTime(want * k, t, .35); CH.b.frequency.setTargetAtTime(300 + 260 * (.5 + .5 * sin(t * 1.9)), t, .2); if (!(want > 0) && (CH.off = (CH.off || 0) + 1) > 8) { for (const s of CH.q) s.stop(t + 1); CH = null; } else if (want > 0) CH.off = 0; } catch (e) { CH = null; } }      // eslint-disable-line no-global-assign

// ===============================================================================================================
// 雲夢弟子：第三章之後守在壇心。兩人一組，一處小火，一個來回巡
// ===============================================================================================================
const FIG = LIFE && LIFE.fig, G = O.guards;
if (FIG && LIFE.person && FIG.ARCH.mzRobe) {
  const { rod, BN, SL, RIGS, CARRY, ARCH, lathe } = FIG, hx = LIFE.hx;
  CARRY.mzSword = (B, R, Q) => { const s = R.top / 1.7, b = BN.pelvis, x = .185 * s, y = R.spine - .02 * s, n = [7, 5, 4, 3][Q]; rod(B, [x, y + .06 * s, .16 * s], [x + .05 * s, y - .30 * s, -.52 * s], .017 * s, b, SL.WOOD, n, { c: [.55, .62, .72], r2: .013 * s }); rod(B, [x, y + .07 * s, .175 * s], [x - .015 * s, y + .155 * s, .335 * s], .0125 * s, b, SL.CC, n); if (Q < 2) { rod(B, [x - .045 * s, y + .067 * s, .172 * s], [x + .045 * s, y + .067 * s, .172 * s], .012 * s, b, SL.METAL, 5, { c: [1.2, 1.05, .7] }); rod(B, [x - .015 * s, y + .155 * s, .335 * s], [x - .012 * s, y + .02 * s, .36 * s], .007 * s, b, SL.CC, 4); } };
  void lathe; LIFE.DYE.mzWatch = { a: hx('8fa3ac 7f98a3 9aa9ab'), b: hx('b9beb8 adb8b8'), c: hx('2f5f74 3b6d7c 35566e') };
  ARCH.mzWatch = { up: 1, R: RIGS.M, wear: ['robe', { s: SL.SILK, seed: 3.3, wide: .09, up: .06, amp: .018 }], head: ['topknot', 'm4'], carry: ['mzSword'], walk: 'walk', stand: ['back', 'idle'], tint: 'mzWatch', sc: [.98, 1.03] };
  ARCH.mzWatchF = { up: 1, R: RIGS.F, wear: ['beizi', { s: SL.SILK, seed: 3.6 }], head: ['chignon', 'f2'], carry: ['mzSword'], walk: 'lady', stand: ['ladyidle'], tint: 'mzWatch', sc: [.98, 1.02] };
  // [種類, d, s, 看哪裡 d, s, 站姿]；最後一個沿圓場外圈慢慢走
  const PL = [['mzWatch', 22.4, 9.4, 0, 6, 'back'], ['mzWatchF', 22.0, 14.2, 2, 12, 'ladyidle'], ['mzWatch', -6.2, 20.2, -8.2, 18.6, 'talk'], ['mzWatchF', -9.9, 18.0, -8.2, 18.8, 'ladytalk'], ['mzWatch', -18.6, -12.6, -40, -26, 'idle'], ['mzWatch', 0, 0, 0, 0, null]];
  const live = (a, t, dt) => {
    const q = a.q; dt = min(dt, .2); let want = O.watchOn ? 1 : 0; const fx = V.busy || XX.duelRing && XX.duelRing.on; if (fx) want = 0;
    if (q.walk) { const th = q.th += (a.mv || 0) * .95 * dt / 20.6 * q.dir; if (th > 2.35) q.dir = -1; else if (th < .55) q.dir = 1; const w = Z.W(cos(th) * 20.6, sin(th) * 20.6), v = Z.W(cos(th + q.dir * .05) * 20.6, sin(th + q.dir * .05) * 20.6); a.X = w[0]; a.Z = w[1]; a.Y = hAt(w[0], w[1]); let g = (Math.atan2(v[0] - w[0], v[1] - w[1]) - a.W) % TAU; if (g > PI) g -= TAU; if (g < -PI) g += TAU; a.W += clamp(g, -2.4 * dt, 2.4 * dt); const near = hyp(P.x - a.X, P.z - a.Z) < 2.2; a.go = 1; a.mv += ((near ? 0 : 1) - a.mv) * min(1, dt * 4); a.ph = (a.ph + .95 * a.mv * dt / a.stride) % 1; }
    else { let y = q.W; const d = hyp(P.x - a.X, P.z - a.Z); if (O.hot) y = Math.atan2(O.hot.x - a.X, O.hot.z - a.Z); else if (d < 5) y = Math.atan2(P.x - a.X, P.z - a.Z); let g = (y - a.W) % TAU; if (g > PI) g -= TAU; if (g < -PI) g += TAU; a.W += clamp(g, -2 * dt, 2 * dt); }
    a.fk += clamp(want - a.fk, -dt * 1.5, dt * .8); if (dt >= .2) a.fk = want;
  };
  XX.onReady(() => { if (!LIFE.agents.length && LIFE.err) return; for (const p of PL) { const w = Z.W(p[1], p[2]), v = Z.W(p[3], p[4]), q = p[5] === null ? { walk: 1, th: 1.2, dir: 1 } : { W: Math.atan2(v[0] - w[0], v[1] - w[1]) }; G.push(LIFE.person(p[0], { fn: live, q, X: w[0], Z: w[1], Y: hAt(w[0], w[1]), W: q.W || 0, fk: 0 }, q.walk ? {} : { stand: p[5] })); } }, 'demon:watch');
}

// ===============================================================================================================
// 每幀
// ===============================================================================================================
let idleT = 6, slow = 0, beat = -1, hit = false, hall = 0, far = 20, spotT = -99, wallT = 0, watchT = 5; const ALT = Z.W(0, 0);
const seen = new WeakMap(), was = new WeakMap(), mate = e => hyp(e.x - P.x, e.z - P.z);
XX.reg('tick', function mzVoice(dt) {
  if (XX.state !== 'play' || !(dt > 0) || XX.interior && XX.interior.active) { if (CH) chant(); return; } if (hyp(P.x - KEEP[0], P.z - KEEP[1]) > 330) { if (CH) chant(); return; }
  const t = now(), c = calm();
  // 操練：喝聲與踏步落在刀到位的那一刻
  if (V.drilling()) { const b = V.beat(), y = V.list[0]; if (b.i !== beat) { beat = b.i; hit = false; } if (!hit && b.u > 1.04) { hit = true; if (!b.rest) { let n = 0; for (const q of V.list) if (q.role === 'drill' && q.e && q.e.mime) n++; if (n) O.shout(y.x, y.z, n); } if (b.i % 3 === 2 && y.e && mate(y.e) < TU.hear + 9 && rnd() < .75) speak(y.e, 'chief', b.rest ? SAY.chief.slice(4) : SAY.chief.slice(0, 4), '#ffc79a', .9); } }
  // 敵手這一刻做了什麼：發現人、舉滿燈、嗥、吠
  let hot = null; for (const e of ES.list) { if (!e.alive || !e.T.mz) continue; const s = seen.get(e) || 0; if (e.aggro) { if (!s) { seen.set(e, 1); const L = SAY.spot[e.type]; if (L && !e.summon && t - spotT > 5 && mate(e) < TU.warn && speak(e, 's' + e.type, L, '#ffb08a', .95, true)) spotT = t; else if (e.T.mzBeast && rnd() < .5) O.bark1(e.x, e.z); } if (hyp(e.x - ALT[0], e.z - ALT[1]) < 34) hot = e; } else if (s) seen.set(e, 0);
    const k = e.cur && (e.state === 'windup' || e.state === 'strike') ? e.cur.id + e.state : ''; if (was.get(e) !== k) { was.set(e, k); if (k === 'howlstrike' || k === 'rallystrike') O.howl(e.x, e.z); else if (k === 'barkstrike' || k === 'ripwindup') O.bark1(e.x, e.z); else if (k === 'signalstrike') O.gong(e.x, e.z); } }
  O.hot = hot; O.watchOn = c;
  if ((slow -= dt) > 0) return; slow = .25; chant();
  // 閒話：最近的那個沒發現玩家的人
  if ((idleT -= .25) <= 0) { idleT = TU.every[0] + rnd() * (TU.every[1] - TU.every[0]); let b = null, bd = TU.hear; for (const q of V.list) { const e = q.e; if (!e || e.aggro || e.mime && e.mime.pull) continue; const d = mate(e) * (.8 + rnd() * .5); if (d < bd) { bd = d; b = e; } } if (b) { const L = (c ? SAY.after : SAY.idle)[b.type]; if (L) speak(b, 'i' + b.type, L); } else if (C && C.list.length && !c) { for (const a of C.list) if (a.q.g === 'dorm' && a.vis && a.fk > .9 && hyp(a.X - P.x, a.Z - P.z) < 34) { speak({ x: a.X, y: a.Y, z: a.Z }, 'dorm', SAY.dorm); break; } } }
  // 牆上的人看見壇心打起來
  if (C && C.stir && !c && t > wallT) { wallT = t + 22 + rnd() * 20; let b = null, bd = 46; for (const a of C.list) if (a.q.g === 'wall' && a.vis && a.fk > .9) { const d = hyp(a.X - P.x, a.Y - P.y, a.Z - P.z); if (d < bd) { bd = d; b = a; } } if (b) speak({ x: b.X, y: b.Y, z: b.Z }, 'wall', SAY.wall, '#ffb08a', .9); }
  // 守在壇心的同門
  if (c && !V.busy && (watchT -= .25) <= 0) { watchT = 9 + rnd() * 9; let b = null, bd = hot ? 30 : 9; for (const a of G) if (a.fk > .9) { const d = hyp(a.X - P.x, a.Z - P.z); if (d < bd) { bd = d; b = a; } } if (b) speak({ x: b.X, y: b.Y, z: b.Z }, hot ? 'wh' : 'w', hot ? SAY.watchHot : SAY.watch, '#cfe6f2', .88); }
  // 遠處的嗥，夜裡偶爾一聲；籠子的鐵鏈
  if ((far -= .25) <= 0) { far = 24 + rnd() * 34; if (V.night() && A.k > .5) O.howl(0, 0, true); } if ((hall -= .25) <= 0) { hall = 3 + rnd() * 6; const B = F.beasts && F.beasts.pens; if (B && B.list) for (const p of B.list) if (p.st === 'in' && hyp(p.x - P.x, p.z - P.z) < 24) { O.chain(p.x, p.z); break; } }
}, 'mzVoice');
