// 99-sx-sc-3d-kit.js — 〈獸潮〉獸與頭目共用的小工具，掛在 SC.foe（X）：聲音（全部現算）、地上的圈與路、跟著招式取消的計時、
//   飛的石塊、會碎的石柱與鼓的殘骸（機關 mover）、拔釘那種「斷了進度還在」的站定、打鬥裡也能動手的許可。
//   獸在 -3e，猿王 -3f，驅獸使 -3g，獸王 -3h，收尾與指路 -3i。說明：docs/modules/fuben-shouchao.md「獸與頭目」
const XX = window.XX, MD = XX && XX.modi, SC = XX && XX.shouchao, W = XX && XX.wangu, B = XX && XX.szBoss, K = XX && XX.qzKit; if (!MD || !MD.floor || !SC || !SC.drums || !W || !B || !K) return;
const ES = XX.enemySys, C = XX.combat, FX = XX.fx, P = S.player, M = K.M, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, rnd = Math.random, min = Math.min, max = Math.max, clamp = B.clamp, lerp = B.lerp, sst = B.sst;
const X = SC.foe = { v: 1, plays: {}, stat: {}, tune: {}, film: B.film, shake: B.shake, float: B.float, dust: B.dust, part: B.part, ring: B.ring, line: B.line, toast: B.toast };
const err = X.err = (w, e) => XX.logErr && XX.logErr('shouchao.foe.' + w, e), now = () => XX.time || 0;
X.count = k => { X.stat[k] = (X.stat[k] | 0) + 1; };
X.here = f => !!(MD.run && MD.live && MD.run.F.dun.id === 'shouchao' && (!f || MD.run.F.f === f));
X.lx = () => P.x - MD.live.x; X.lz = () => P.z - MD.live.z;
X.say = (n, t, s) => { B.said.push(t); if (B.said.length > 30) B.said.shift(); return (SC.say || W.say)(n, t, s); };
X.once = (k, n, t, s) => { const b = SC.bag(); if (!b || b.said.includes(k)) return false; b.said.push(k); MD.note(); X.say(n, t, s); return true; };
const told = new Set(); X.hint = (k, t) => { if (told.has(k)) return; told.add(k); B.tell(t); };
X.angd = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; else if (d < -PI) d += TAU; return d; };
X.turn = (e, yaw, dt, r) => { const d = X.angd(e.yaw, yaw); e.yaw += clamp(d, -r * dt, r * dt); };
X.place = (e, x, z, yaw) => { e.x = e.gx = x; e.z = e.gz = z; e.kvx = e.kvz = 0; if (yaw != null) e.yaw = yaw; };
X.stop = e => { try { ES.net && ES.net.cancel && ES.net.cancel(e); } catch (er) { err('cancel', er); } if (e.strike) try { e.strike.cancel(); } catch (er) { /* 已經打完 */ } if (e.strikes) for (const s of e.strikes) try { s.cancel(); } catch (er) { /* 已經打完 */ } e.strike = e.strikes = e.cur = null; e.air = 0; if (e.alive) { e.state = 'chase'; e.stT = 0; } };
X.rest = (e, s) => { e.cdG = max(e.cdG || 0, now() + s); };
/** 往一點走；走不過去回 false。招式之外自己帶著走用 */
X.step = (e, x, z, v, dt, solid) => { const dx = x - e.x, dz = z - e.z, d = hyp(dx, dz); if (d < .05) return true; const s = min(d, v * dt), nx = e.x + dx / d * s, nz = e.z + dz / d * s; if (solid !== false && !MD.path.free(nx, nz)) return false; X.place(e, nx, nz); e.mvT = 1; return true; };

// ================= 聲音 =================
let NB = null; const noise = () => { if (NB && NB.sampleRate === AC.sampleRate) return NB; const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = rnd() * 2 - 1; return NB = b; };
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const osc = (o, t, type, f0, f1, a, p, d) => { const s = AC.createOscillator(), g = AC.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(g); g.connect(o); s.start(t); s.stop(t + a + d + .05); return s; };
const air = (o, t, f0, f1, q, a, p, d) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise(); s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(b); b.connect(g); g.connect(o); s.start(t, rnd()); s.stop(t + a + d + .05); };
const wob = (s, t, f, k, d) => { const l = AC.createOscillator(), g = AC.createGain(); l.frequency.value = f; g.gain.value = k; l.connect(g); g.connect(s.frequency); l.start(t); l.stop(t + d); };
const SND = {      // [音量, 傳多遠, 做法]
  beat: [.30, 70, (o, t) => { for (const [k, v] of [[0, 1], [.24, .62]]) { osc(o, t + k, 'sine', 86, 36, .004, v, 1.1); osc(o, t + k, 'triangle', 132, 58, .003, .45 * v, .32); air(o, t + k, 240, 90, .8, .005, .5 * v, .42); } }],
  tear: [.24, 60, (o, t) => { air(o, t, 2600, 380, 1.1, .004, 1, .55); osc(o, t, 'sine', 120, 28, .005, 1, .9); for (let i = 0; i < 8; i++) osc(o, t + .04 + i * .05 + rnd() * .03, 'triangle', 700 + rnd() * 500, 210, .002, .3, .07); }],
  free: [.12, 60, (o, t) => { for (const [i, f] of [[0, 392], [1, 523], [2, 784]]) { osc(o, t + i * .11, 'sine', f, f * .998, .015, .7, 1.7); osc(o, t + i * .11, 'triangle', f * 2, f * 2, .01, .12, .8); } air(o, t, 700, 2400, .7, .3, .25, 1.2); }],
  flute: [.10, 60, (o, t) => { let q = t; for (const [f, d] of [[622, .34], [587, .22], [698, .5]]) { const s = osc(o, q, 'triangle', f * .97, f, .05, .7, d); wob(s, q + .1, 6.2, 9, d + .1); air(o, q, f * 2, f * 2.1, 9, .04, .3, d); q += d; } }],
  shrill: [.10, 60, (o, t) => { const s = osc(o, t, 'sawtooth', 520, 1180, .12, .28, .9); wob(s, t, 9, 30, 1); osc(o, t, 'triangle', 523, 1184, .10, .7, .9); air(o, t, 1300, 2500, 6, .1, .4, .9); }],
  snap: [.18, 40, (o, t) => { osc(o, t, 'square', 900, 240, .001, .35, .06); air(o, t, 3600, 1200, 2, .002, .8, .10); osc(o, t + .05, 'triangle', 480, 300, .002, .3, .22); }],
  mist: [.13, 40, (o, t) => { air(o, t, 260, 1500, .7, .25, .9, .8); osc(o, t, 'sine', 210, 70, .05, .4, .7); }],
  king: [.27, 90, (o, t) => { for (const [f, p, y] of [[58, 1, 'sawtooth'], [87, .55, 'sawtooth'], [43, .9, 'triangle'], [131, .25, 'square']]) { const s = osc(o, t, y, f * 1.25, f * .62, .22, p * .55, 1.7); wob(s, t, 23, f * .10, 1.9); } air(o, t, 340, 130, .8, .2, .8, 1.6); }],
  snort: [.15, 40, (o, t) => { for (const k of [0, .2]) { air(o, t + k, 520, 200, .9, .02, .9, .22); osc(o, t + k, 'sawtooth', 84, 58, .02, .35, .2); } }],
  ape: [.24, 80, (o, t) => { for (let i = 0; i < 3; i++) for (const [f, p] of [[96, .8], [146, .45], [196, .2]]) { const s = osc(o, t + i * .30, 'sawtooth', f * (1 + i * .16), f * .74, .05, p * .5, .34 + (i > 1 ? .6 : 0)); wob(s, t + i * .3, 17, f * .08, 1); } air(o, t, 700, 300, .9, .08, .6, 1.4); }],
  chest: [.20, 60, (o, t) => { for (let i = 0; i < 7; i++) { const q = t + i * .13; osc(o, q, 'sine', 104 + (i & 1) * 16, 50, .003, .9, .15); air(o, q, 420, 180, 1, .003, .4, .06); } }],
  yelp: [.09, 34, (o, t) => { osc(o, t, 'triangle', 620, 330, .02, .8, .16); osc(o, t + .2, 'triangle', 540, 280, .02, .5, .15); }],
  squeal: [.10, 36, (o, t) => { const s = osc(o, t, 'sawtooth', 380, 210, .03, .5, .42); wob(s, t, 31, 40, .5); air(o, t, 900, 500, 2, .03, .4, .35); }],
  hoot: [.10, 36, (o, t) => { for (let i = 0; i < 3; i++) osc(o, t + i * .14, 'triangle', 300 + i * 60, 210, .02, .7, .10); }],
  kee: [.09, 50, (o, t) => { osc(o, t, 'sawtooth', 1900, 1250, .02, .35, .5); osc(o, t, 'triangle', 1920, 1270, .02, .6, .5); }],
  stone: [.22, 50, (o, t) => { osc(o, t, 'sine', 96, 34, .004, 1, .5); air(o, t, 520, 130, .8, .004, .9, .5); for (let i = 0; i < 6; i++) air(o, t + .08 + rnd() * .4, 1300 + rnd() * 1500, 600, 3, .002, .25, .05); }],
  crash: [.32, 80, (o, t) => { osc(o, t, 'sine', 70, 22, .004, 1, 1.1); air(o, t, 380, 80, .6, .005, 1, 1.0); for (let i = 0; i < 16; i++) { air(o, t + .06 + rnd() * .9, 900 + rnd() * 1700, 420, 2.6, .002, .34, .07); if (i < 6) osc(o, t + .1 + rnd() * .8, 'sine', 130 + rnd() * 60, 50, .003, .4, .12); } }],
  whoosh: [.14, 36, (o, t) => air(o, t, 380, 1500, .8, .14, .9, .22)],
  hooves: [.17, 60, (o, t) => { for (let i = 0; i < 9; i++) { osc(o, t + i * .10 + rnd() * .02, 'sine', 80 + rnd() * 24, 34, .003, .9, .12); air(o, t + i * .10, 260, 110, .9, .003, .5, .09); } }],
  nail: [.17, 50, (o, t) => { const s = osc(o, t, 'sawtooth', 240, 640, .05, .22, .5); wob(s, t, 37, 60, .6); air(o, t, 1900, 3600, 5, .05, .6, .5); osc(o, t + .5, 'triangle', 1320, 1310, .002, .7, 1.4); osc(o, t + .5, 'sine', 2790, 2780, .002, .35, .9); osc(o, t + .5, 'sine', 90, 34, .005, .9, .6); }],
  grind: [.07, 26, (o, t) => { air(o, t, 1500, 2300, 7, .03, .8, .12); osc(o, t, 'sawtooth', 190, 230, .02, .15, .1); }],
  twang: [.17, 90, (o, t) => { for (let i = 0; i < 3; i++) { osc(o, t + i * .09, 'triangle', 176, 56, .002, .9, .24); air(o, t + i * .09, 2300, 480, 1.1, .01, .5, .4); } }],
  bolt: [.15, 50, (o, t) => { osc(o, t, 'sine', 150, 54, .002, .9, .18); air(o, t, 800, 240, .9, .003, .8, .2); }],
  breath: [.10, 30, (o, t) => { air(o, t, 420, 170, .7, .5, .9, .9); osc(o, t + .1, 'sawtooth', 62, 44, .4, .16, .9); }]
};
X.sfx = (k, x, z, v) => { const s = SND[k]; if (!s) return; X.plays[k] = (X.plays[k] || 0) + 1; if (!S.sfx) return; const d = x == null ? 0 : hyp(x - P.x, z - P.z), g = s[0] * (v == null ? 1 : v) * (d > s[1] ? 0 : (1 - d / s[1]) ** 1.2); if (!(g > .003)) return; try { AC = AC || new AudioContext(); if (AC.state !== 'running') return; const o = AC.createGain(); o.gain.value = g; o.connect(AC.destination); s[2](o, AC.currentTime + .01); setTimeout(() => { try { o.disconnect(); } catch (e) { /* 已經斷開 */ } }, 4500); } catch (e) { /* 沒有聲音裝置 */ } };      // eslint-disable-line no-global-assign

// ================= 招式：地上先畫好的樣子就是打到的樣子 =================
const TEAL = X.teal = [.42, 1, .86], RED = X.red = [1, .20, .10], GOLD = X.gold = [1, .72, .30], HOT = [1, .88, .66];      // HOT：血月底下地是紅的，紅圈紅路的邊再描一道淺的才看得清楚
X.fx = (k, o) => { try { return FX && FX[k] ? FX[k](o) : null; } catch (e) { return null; } };
X.burst = (x, y, z, r, el, k) => { try { FX.burst(x, y, z, r, el || 'earth', k || 1); } catch (e) { /* fx */ } };
/** 圓、扇、直線：MD.big 加上「跟著招式取消」 */
X.big = (e, S0, o) => { const h = MD.big(Object.assign({ element: e.element || 'earth', from: e, y: e.y }, o)); if (h && S0) S0.push(h); return h; };
const LATER = []; X.later = (e, S0, sec, fn) => { const q = { t: now() + sec, fn, dead: false, cancel() { this.dead = true; } }; LATER.push(q); if (S0) S0.push(q); return q; };
const inRun = () => !(MD.run && MD.run.dead) && !XX.player.dead;
/** 真的打在主角身上的那一下（自己判斷過打不打得到） */
X.hit = (k, from, kb, el) => { if (!inRun()) return; C.enemyStrike({ shape: 'circle', x: P.x, z: P.z, y: P.y, r: 1.2, delay: .01, quiet: true, element: el || 'earth', dmg: k < 0 ? 0 : MD.bigDmg(k, el || 'earth'), kb: kb || 4, from: { x: from.x, z: from.z } }); };
/** 一圈環：r0 到 r1 打得到，裡面與外面都站得住。delay 之後才開始畫 */
const BANDS = X.bands = []; X.band = (e, S0, k, x, z, r0, r1, wind, o) => { o = o || {}; const q = { x, z, r0, r1, t0: now() + (o.delay || 0), t1: now() + (o.delay || 0) + wind, k, e, o, y: e.y, dead: false, hit: false, cancel() { if (!this.hit) this.dead = true; } }; BANDS.push(q); if (S0) S0.push(q); return q; };
function bandTick() { const t = now(); for (let i = BANDS.length - 1; i >= 0; i--) { const q = BANDS[i]; if (q.dead || !MD.live) { BANDS.splice(i, 1); continue; } if (t < q.t0) continue; const u = clamp((t - q.t0) / (q.t1 - q.t0), 0, 1), c = q.o.col || RED, rm = (q.r0 + q.r1) / 2, w = q.r1 - q.r0; if (t < q.t1) { B.ring(q.x, q.z, rm, w * 1.5, c, .20 + .16 * u); B.ring(q.x, q.z, q.r0, .14, c, .55 + .4 * u); B.ring(q.x, q.z, q.r1, .16, c, .7 + .3 * u); B.ring(q.x, q.z, lerp(q.r0, q.r1, u), .3, HOT, .30 + .35 * u); for (const r of [q.r0, q.r1]) if (r > .1) B.ring(q.x, q.z, r, .055, HOT, .75); continue; }
    if (!q.hit) { q.hit = true; const d = hyp(P.x - q.x, P.z - q.z); X.stat.band = { d, r0: q.r0, r1: q.r1, hit: d > q.r0 - .1 && d < q.r1 + .2 }; if (X.stat.band.hit && Math.abs(P.y - q.y) < 1.4) X.hit(q.k, q, q.o.kb || 5, q.o.el); if (q.o.done) try { q.o.done(q); } catch (e) { err('band', e); } } const v = (t - q.t1) / .4; if (v >= 1) { BANDS.splice(i, 1); continue; } B.ring(q.x, q.z, rm, w * (1 + v), q.o.col2 || c, .9 * (1 - v)); } }
/** 一條路：畫到 len 為止；牠跑過去的時候才打人 */
X.lane = (x, z, yaw, len, w, u, col, a) => { const sx = sin(yaw), sz = cos(yaw), rx = sz * w / 2, rz = -sx * w / 2, L = (o, k0, k1) => { const q = []; for (let i = 0; i <= 10; i++) { const d = lerp(k0, k1, i / 10) * len; q.push([x + sx * d + rx * o, z + sz * d + rz * o]); } return q; }; B.line(L(0, 0, 1), w * 1.15, col, .26 * a, .06); if (u > .01) B.line(L(0, 0, u), w * .9, col, .34 * a, .07); for (const s of [-1, 1]) { B.line(L(s, 0, 1), .20, col, .9 * a, .08); B.line(L(s, 0, 1), .06, HOT, .7 * a, .09); } };
X.inLane = (x, z, yaw, len, w, px, pz, m) => { const dx = px - x, dz = pz - z, f = dx * sin(yaw) + dz * cos(yaw), s = Math.abs(dx * cos(yaw) - dz * sin(yaw)); return f > -(m || 0) && f < len + (m || 0) && s < w / 2 + (m || 0); };

// 飛的石塊、磚、弩箭：每幀由畫的人自己拿去畫（世界座標）
const FLY = X.fly = []; X.throw_ = o => { FLY.push(Object.assign({ t: 0, T: .4, h: 2, s: .5, spin: 6, k: 'rock', seed: rnd() * 9 }, o)); };
const flyTick = dt => { for (let i = FLY.length - 1; i >= 0; i--) { const q = FLY[i]; q.t += dt; if (q.t >= q.T) { FLY.splice(i, 1); if (q.done) try { q.done(q); } catch (e) { err('fly', e); } } } };
X.flyAt = q => { const u = clamp(q.t / q.T, 0, 1); return [lerp(q.a[0], q.b[0], u), lerp(q.a[1], q.b[1], u) + q.h * 4 * u * (1 - u), lerp(q.a[2], q.b[2], u)]; };
const ROCK = [.40, .355, .30], ROCK2 = [.55, .48, .39], BRICK = [.46, .42, .37], SHAFT = [.52, .38, .24], CLOTH = [.86, .80, .66];
/** 任何一個自己的敵人的 extra 裡叫一次就好（一幀只畫一次） */
let drawnAt = -1; X.drawFly = g => { const t = XX.frame != null ? XX.frame : performance.now(); if (drawnAt === t) return; drawnAt = t; for (const q of FLY) { if (q.t < 0) continue; const p = X.flyAt(q), a = q.t * q.spin + q.seed; if (q.k === 'bolt') { const n = X.flyAt({ ...q, t: q.t + .03 }), dx = n[0] - p[0], dy = n[1] - p[1], dz = n[2] - p[2], l = hyp(dx, dz) || 1; g.push(); g.T(p[0], p[1], p[2]); g.RY(Math.atan2(dx, dz)); g.RX(-Math.atan2(dy, l)); g.at(g.BOX, 0, 0, -1.3, .045, .045, 1.4, SHAFT, 0); g.at(g.SPH, 0, 0, .15, .14, .14, .22, CLOTH, 0); g.at(g.BOX, 0, 0, -2.5, .16, .02, .26, [.6, .14, .1], 0); g.at(g.BOX, 0, 0, -2.5, .02, .16, .26, [.6, .14, .1], 0); g.pop(); continue; }
    if (q.k === 'nail') { g.push(); g.T(p[0], p[1], p[2]); g.RY(a * .6); g.RX(a); g.at(g.BOX, 0, 0, 0, .085, .085, 1.0, [.20, .07, .07], .1); g.at(g.BOX, 0, 0, 0, .10, .03, .95, [1, .12, .06], 1.4); g.at(g.BOX, 0, 0, -.95, .24, .24, .10, [.24, .20, .20], 0); g.pop(); continue; }
    if (q.k === 'brick') { for (let i = 0; i < 3; i++) { const o = (i - 1) * q.s * .62; g.atR(g.BOX, p[0] + cos(a) * o, p[1] + (i & 1 ? q.s * .34 : -q.s * .1), p[2] - sin(a) * o, a * .7, a, a * .3, q.s * .42, q.s * .40, q.s * .5, i & 1 ? BRICK : ROCK, 0); } continue; }
    g.atR(g.CRY || g.SPH, p[0], p[1], p[2], a, a * .7, 0, q.s, q.s * .86, q.s, ROCK, 0); g.atR(g.BOX, p[0], p[1], p[2], a * .8, a, .5, q.s * .62, q.s * .58, q.s * .66, ROCK2, 0); } };

// ================= 機關：石柱（整根的、碎掉剩下的一截）、鼓的殘骸、半截骨笛、箱子 =================
const nothing = b => { b.mat(0); b.box(0, -3, 0, .01, .01, .01); };
SC.look.drum = nothing; SC.look.pillar = nothing;      // 整件由這裡用機關畫：會變的東西不能烤進地裡
const KP = K.parts, WHITE = [.90, .84, .72];
const stump = (b, lod, q) => { const p = SC.props.pillar, H = q[3] * .24; p(b, lod ? 1 : 0, [q[0], q[1], q[2] * 1.02, H]); const R = KP.rng(q[0] * .017 + .3), c = SC.kit.LAYER, n = 8; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + R() * .5, d = q[2] * (1.15 + R() * 1.05), s = .30 + R() * .46, x = sin(a) * d, z = cos(a) * d, L = c[(k * 2 + 1) % 6], v = .95 + R() * .2; b.mat(M.ROCK, [(L[0] * .5 + .33) * v, (L[1] * .5 + .29) * v, (L[2] * .5 + .25) * v], 1).aux(4); b.seed(40 + k); b.push(x, s * .32, z, R() * 6, R() * .7 - .35, R() * .7 - .35); const top = [], bot = []; for (let i = 0; i < 6; i++) { const t = i / 6 * TAU, r = s * (.8 + R() * .4); top.push([sin(t) * r * .8, s * (.40 + R() * .2), cos(t) * r * .8]); bot.push([sin(t) * r, -s * .5, cos(t) * r]); } for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; b.face(bot[i], bot[j], top[j], top[i]); } for (let i = 1; i < 5; i++) b.tri(top[0], top[i], top[i + 1], .5, 1, .5); b.pop(); } void n; };
const wreck = (b, lod) => {      // 骨架還立著幾根，鼓身裂成兩半躺在地上，鼓皮垂下來
  b.mat(M.PLASTER, WHITE).aux(0); for (const [s, z, h] of [[-1, -.62, 1], [1, -.62, .55], [-1, .62, .42], [1, .62, .92]]) { let p = [s * 1.0, 0, z * 1.6]; const n = Math.ceil(5 * h); for (let i = 0; i < n; i++) { const t = (i + 1) / 5, q = [s * (1.0 + sin(t * PI) * .78), t * 3.9, z * (1.6 - t * .9)]; b.pole(p, q, .15 - i * .022, i === n - 1 && h < 1 ? .03 : .13 - i * .022, lod ? 5 : 7, 0); p = q; } } b.pole([-1.3, .42, -.6], [1.3, .42, -.6], .13, .13, 7, 0); b.pole([-1.5, .15, .9], [.6, .62, .5], .13, .10, 7, 0);
  const n = lod ? 12 : 18; for (const [x, y, z, yaw, a0] of [[-.62, .28, .25, .5, .2], [.72, .24, -.1, -.8, 3.3]]) { b.push(x, y, z, yaw, -1.35, 0); for (let i = 0; i < n * .55; i++) { const a = a0 + i / n * TAU, c = a0 + (i + 1) / n * TAU, A = r => [sin(a) * r, cos(a) * r], D = r => [sin(c) * r, cos(c) * r], z0 = -.75 + .16 * sin(i * 2.7), z1 = .75 - .2 * Math.abs(sin(i * 1.9)); b.mat(M.LACQ, i % 3 ? [.30, .07, .06] : [.24, .06, .05]); const p = A(1.22), q = D(1.22), u = A(1.40), v = D(1.40); b.face([p[0], p[1], z0], [q[0], q[1], z0], [v[0], v[1], 0], [u[0], u[1], 0]); b.face([u[0], u[1], 0], [v[0], v[1], 0], [q[0], q[1], z1], [p[0], p[1], z1]); b.mat(M.WOOD, [.36, .24, .17]); b.face([q[0] * .95, q[1] * .95, z0], [p[0] * .95, p[1] * .95, z0], [u[0] * .95, u[1] * .95, 0], [v[0] * .95, v[1] * .95, 0]); b.face([v[0] * .95, v[1] * .95, 0], [u[0] * .95, u[1] * .95, 0], [p[0] * .95, p[1] * .95, z1], [q[0] * .95, q[1] * .95, z1]); } b.pop(); }
  b.mat(M.CLOTH, [.66, .46, .37]); for (let i = 0; i < 5; i++) { const x = -.9 + i * .42, w = .22 + .1 * sin(i * 2), l = 1.2 + .4 * sin(i * 1.7); const y = .95 - Math.abs(i - 2) * .10; for (const s of [0, 1]) { const A = [x - w, y, .25], Bq = [x + w, y + .04, .25], Cq = [x + w * .4, .06, .25 + l], Dq = [x - w * .5, .05, .25 + l * .92]; if (s) b.face(Dq, Cq, Bq, A); else b.face(A, Bq, Cq, Dq); } }
  b.mat(M.PLASTER, WHITE); b.push(1.25, .16, 1.15, .7, .3, .5); b.lathe(0, 0, 0, [[0, 0], [.2, .05], [.26, .22], [.2, .42], [0, .48]], 9); for (const s of [-1, 1]) { b.pole([s * .2, .33, 0], [s * .62, .68, .05], .08, .05, 6, 0); b.pole([s * .62, .68, .05], [s * .72, 1.2, .1], .05, .01, 6, 0); } b.mat(M.DARK, [.2, .1, .08]); for (const s of [-1, 1]) b.box(s * .1, .16, .22, .09, .10, .06, {}); b.pop(); };
const half = b => { b.mat(M.PLASTER, [.94, .88, .74]).aux(0); b.push(0, .05, 0, .6, 0, 0); b.pole([0, 0, -.17], [0, .012, .10], .030, .020, 9, 3); b.pole([0, .012, .10], [.015, .02, .15], .020, .006, 7, 0); b.mat(M.DARK, [.06, .03, .03]); for (let i = 0; i < 3; i++) b.box(0, .022, -.06 + i * .055, .013, .004, .013, {}); b.mat(M.CLOTH, [.62, .08, .06]); b.pole([0, 0, -.12], [0, .003, -.07], .033, .031, 8, 0); b.beam([.03, .0, -.10], [.17, -.04, -.03], .016, .006); b.pop(); };
const chest = b => { b.mat(M.WOOD, [.40, .23, .13]).aux(0); b.box(0, 0, 0, 1.15, .50, .70, { ch: .03 }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI, c = (i + 1) / 6 * PI; b.face([-.575, .50 + sin(a) * .24, cos(a) * .35], [.575, .50 + sin(a) * .24, cos(a) * .35], [.575, .50 + sin(c) * .24, cos(c) * .35], [-.575, .50 + sin(c) * .24, cos(c) * .35]); } b.mat(M.IRON, [.62, .58, .54]); for (const x of [-.42, .42]) { b.box(x, 0, 0, .09, .54, .74, {}); b.box(x, .50, 0, .09, .26, .56, {}); } b.box(0, .36, .36, .17, .20, .03, { ch: .01 }); b.mat(M.BRONZE, [.86, .64, .28]); b.box(0, .41, .378, .06, .09, .02, {}); };
const cloth = b => {      // 麻布：披在肩上的樣子（正面 +z 開口，原點在肩膀）
  b.mat(M.CLOTH, [.80, .70, .50]).aux(0); const N = 18, R = [[.10, .075, .10], [.245, .015, .15], [.285, -.12, .19], [.33, -.32, .25], [.40, -.56, .33]], at = (i, j) => { const a = PI + (i / N - .5) * 5.0, q = R[j], f = 1 + .07 * sin(i * 2.1 + j * .6) * (j / 4); return [sin(a) * q[0] * f, q[1] + .012 * sin(i * 1.3) * j, cos(a) * q[2] * f - .01]; }; for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) { const p = at(i, j), q = at(i + 1, j), r = at(i + 1, j + 1), t = at(i, j + 1); b.face(p, q, r, t); b.face(t, r, q, p); }
};
const mk = (o, x, y, z, r, fn, up) => { const m = o.mover({ x, y, z, up: up !== false, r, far: 95, solid: false, build: fn }); m.hide = true; return m; };
MD.floor('shouchao', 2, { build(o) { const s = o.slot || MD.slotAt(o.x, o.z), Q = { s, drum: [], pil: [], chip: [] }; X.P = Q; for (const d of SC.drums) { const m = mk(o, d.x, 0, d.z, 4.4, wreck); m.yaw = d.yaw; Q.drum.push(m); }
  for (const q of SC.pillars) { const a = mk(o, q[0], 0, q[1], q[3] + 1, (b, lod) => SC.props.pillar(b, lod === 2 ? 2 : lod ? 1 : 0, q)), c = mk(o, q[0], 0, q[1], q[3], (b, lod) => stump(b, lod, q)); a.hide = false; Q.pil.push({ a, c, q, dead: false }); }
  Q.flute = mk(o, -14, .02, 20, 1, half); Q.chest = mk(o, 16.5, 0, 43, 1.6, chest); Q.chest.yaw = -2.2; Q.cloth = mk(o, 0, -3, 0, 1, cloth);
  for (let i = 0; i < 6; i++) { const m = mk(o, 0, -4, 0, 1.4, b => { b.push(0, 0, 0, i, i * .7, 0); b.mat(M.ROCK, [.92, .82, .70], 1).aux(4); b.seed(41 + i); b.box(0, -.4, 0, .72 + .2 * (i % 3), .7, .62 + .16 * (i % 2), { ch: .16 }); b.pop(); }, false); Q.chip.push({ m, t: 9 }); }
} });
X.live = () => X.P && MD.live && X.P.s === MD.live ? X.P : null;
X.put = (m, x, y, z, yaw) => { const s = MD.live; if (!m || !s) return; m.x = s.x + x; m.y = s.y + y; m.z = s.z + z; if (yaw != null) m.yaw = yaw; };
/** 還立著的石柱 → [{ x, z 世界, r, i }] */
X.pillars = () => { const Q = X.live(); return Q ? Q.pil.map((p, i) => ({ x: Q.s.x + p.q[0], z: Q.s.z + p.q[1], r: p.q[2], i, dead: p.dead })).filter(p => !p.dead) : []; };
const walls = () => { const Q = X.live(); if (!Q) return; const s = Q.s, L = s.o && s.o.walls; if (L && MD.shell.barrier) MD.shell.barrier(s, L.map(l => ({ p: l.p })), Q.pil.filter(p => !p.dead).map(p => p.q)); const g = s.grid; if (!g) return; for (const p of Q.pil) { const x = s.x + p.q[0], z = s.z + p.q[1], r = p.q[2] + .6; for (let j = Math.floor(z - r - g.z0); j <= z + r - g.z0; j++) for (let i = Math.floor(x - r - g.x0); i <= x + r - g.x0; i++) if (hyp(i + .5 + g.x0 - x, j + .5 + g.z0 - z) < r) g.W[j * g.n + i] = p.dead ? 1 : 0; } g.ver++; g.F.clear(); };      // 碎了的走得過去，立著的擋回來
/** 撞碎第 i 根；dx、dz 是衝過來的方向 */
X.shatter = (i, dx, dz) => { const Q = X.live(), p = Q && Q.pil[i]; if (!p || p.dead) return false; p.dead = true; p.a.hide = true; p.c.hide = false; walls(); const x = Q.s.x + p.q[0], z = Q.s.z + p.q[1], y = MD.ground(x, z), H = p.q[3]; X.sfx('crash', x, z); X.shake(1, x, z); X.burst(x, y + 1.5, z, 3, 'earth', 1.4); for (let k = 0; k < 5; k++) B.dust(x, y + k * H * .2, z, 1.6, 9, [.60, .50, .38]);
  Q.chip.forEach((c, k) => { c.t = 0; c.p = [x + (rnd() - .5), y + .8 + k / 6 * H * .9, z + (rnd() - .5)]; const a = rnd() * TAU, v = 2.5 + rnd() * 3.5; c.v = [(dx || 0) * 5 + sin(a) * v, 2.5 + rnd() * 4, (dz || 0) * 5 + cos(a) * v]; c.m.yaw = rnd() * 6; }); X.count('shatter'); return true; };
X.mend = () => { const Q = X.live(); if (!Q) return; let any = false; for (const p of Q.pil) { if (p.dead) any = true; p.dead = false; p.a.hide = false; p.c.hide = true; } if (any) walls(); };
function chips(dt) { const Q = X.live(); if (!Q) return; for (const c of Q.chip) { if (c.t > 5) { c.m.hide = true; continue; } c.t += dt; const g = MD.ground(c.p[0], c.p[2]) + .22; c.v[1] -= 16 * dt; for (let i = 0; i < 3; i++) c.p[i] += c.v[i] * dt; if (c.p[1] < g) { c.p[1] = g; if (c.v[1] < -3) B.dust(c.p[0], g, c.p[2], .5, 4, [.60, .50, .38]); c.v[1] *= -.32; c.v[0] *= .6; c.v[2] *= .6; if (Math.abs(c.v[1]) < .9) c.v[0] = c.v[2] = c.v[1] = 0; } c.m.hide = false; c.m.x = c.p[0]; c.m.y = c.p[1] - sst(3.6, 5, c.t) * .9; c.m.z = c.p[2]; c.m.yaw += hyp(c.v[0], c.v[2]) * dt * 1.4; } }

X.it = id => { const L = XX.playerFx && XX.playerFx.interactables; return L ? (L.find ? L.find(q => q.id === id) : null) : null; };
// ================= 站定做一件事：斷了，進度還在 =================
/** o { x, z, sec, get(), set(秒), done(), tick? } */
X.hold = o => { if (W.busy && W.busy()) return false; const ok = W.hold({ x: o.x, z: o.z, y: o.y, sec: o.sec, t: o.get(), grace: o.get() + .12, done: () => { X.held = null; o.set(o.sec); o.done(); }, cancel() { o.set(min(o.sec - .05, this.t)); X.held = null; X.count('broke'); } }); if (ok) X.held = o; return ok; };
// 打鬥裡也能動手：第 2 層的 sc_ 開頭（弩與滾石那一份自己開第 1 層的）
XX.onReady(() => { const F = XX.fight; if (!F || !F.allows) return; const f = F.allows; F.allows = o => o && X.here(2) && /^sc_/.test(o.id || '') ? o.fight !== false : f(o); }, 'shouchao:foeAllows');

const MK = XX.mobKit, fur = v => { if (MK && MK.furK !== v) MK.furK = v; };      // 五六隻貼在鏡頭前時，一幀的毛少畫幾層（高畫質原本會超過八十萬面）
XX.reg('tick', function scFoeKit(dt) { if (!X.here()) { fur(1); if (LATER.length || BANDS.length || FLY.length) { LATER.length = BANDS.length = FLY.length = 0; } return; } fur(.55); bandTick(); flyTick(dt); chips(dt); const t = now(); for (let i = LATER.length - 1; i >= 0; i--) { const q = LATER[i]; if (q.dead) LATER.splice(i, 1); else if (t >= q.t) { LATER.splice(i, 1); try { q.fn(); } catch (e) { err('later', e); } } } });
XX.on('modiLeave', () => { LATER.length = BANDS.length = FLY.length = 0; X.held = null; if (XX.cam) XX.cam.least = 0; });
