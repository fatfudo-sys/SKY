// 99-sx-fb-w2-0-kit.js — 萬骨洞規矩共用的小工具：聲音、一句話的字幕、按住做一件事（畫一圈進度）、貼在地上的圈與扇形、小孩的影子、可以重畫的一大片機關。
//   都掛在 XX.wangu（W）。規矩本身在 -1-foes（敵人）、-2-up（上洞）、-3-deep（深處）、-4-tale（字、指路、自動）。說明見 docs/modules/fuben.md「規矩」
const XX = window.XX, MD = XX && XX.modi, FI = MD && MD.fires, K = XX && XX.qzKit, R = XX && XX.rsite; if (!FI || !K || !R || !MD.duns.wangu) return;
const P = S.player, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const err = (w, e) => XX.logErr && XX.logErr('wangu.' + w, e);

const W = XX.wangu = {
  // look：擺設那一份想換模型，就在這裡放 (b, 資料) => … ；建造時才讀。flag、cage、bell、curtain、stone
  look: {}, tune: { cry: .055, cryEvery: [5, 9], say: 4.2 }, math: { clamp, lerp, sst, hyp }, stat: { fx: 0, kids: 0, said: [] }
};
const on = W.on = () => !!(MD.run && MD.run.F.dun.id === 'wangu');
// 字幕、按住做一件事、地上的圈與扇形，別座副本也能用：W.share.add('地城 id')。萬骨洞自己的規矩仍然只看 on()
W.share = new Set(['wangu']); const shared = W.shared = () => !!(MD.run && W.share.has(MD.run.F.dun.id));
/** 這一趟的小抄（兩層共用，會存檔）：flag 收下的旗、cage 開了的籠、out 捏熄的燈、a1 吹笛人怎麼了、read 看過的 */
W.bag = () => { const B = MD.run.bag; if (!B.wg || typeof B.wg !== 'object') B.wg = {}; const g = B.wg; for (const k of ['flag', 'cage', 'out', 'read']) if (!Array.isArray(g[k])) g[k] = []; return g; };
W.has = (k, v) => on() && W.bag()[k].includes(v);
W.put = (k, v) => { const L = W.bag()[k]; if (L.includes(v)) return false; L.push(v); MD.note(); return true; };
W.lampK = () => clamp(FI.count() / 20, 0, 1);      // 點了多少燈 0…1：哭聲、地上的冷絲都跟著它淡
W.L = (x, z) => MD.toWorld(x, z);

// ================= 聲音：全部現做，很短，沒有聲音裝置就安靜 =================
const SET = () => { const v = XX.save && XX.save.get && XX.save.get('wanguSet', null); return v && [0, 1, 2].includes(v.cry) ? v.cry : 2; };
W.cry = v => { if (v == null) return SET(); XX.save.set('wanguSet', { cry: v }); return v; };
W.plays = {};
let NB = null; const noise = () => { if (NB && NB.sampleRate === AC.sampleRate) return NB; const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = rnd() * 2 - 1; return NB = b; };
const play = (k, g0, f) => { W.plays[k] = (W.plays[k] || 0) + 1; if (!S.sfx || !(g0 > .003)) return; try { AC = AC || new AudioContext(); if (AC.state !== 'running') return; const o = AC.createGain(); o.gain.value = g0; o.connect(AC.destination); f(AC.currentTime + .01, o); setTimeout(() => { try { o.disconnect(); } catch (e) { /* 已經斷開 */ } }, 7000); } catch (e) { /* 沒有聲音裝置 */ } };      // eslint-disable-line no-global-assign
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const osc = (o, t, type, f0, f1, a, p, d) => { const s = AC.createOscillator(), g = AC.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(g); g.connect(o); s.start(t); s.stop(t + a + d + .05); return s; };
const air = (o, t, f0, f1, q, a, p, d) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise(); s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(b); b.connect(g); g.connect(o); s.start(t, rnd()); s.stop(t + a + d + .05); };
const far = (x, z, r) => { const d = hyp(x - P.x, z - P.z); return d > r ? 0 : (1 - d / r) ** 1.4; };
W.sfx = {
  flute: (x, z, len, f) => play('flute', .10 * far(x, z, 40), (t, o) => { const s = osc(o, t, 'triangle', f, f * .985, .06, .8, len), v = AC.createOscillator(), g = AC.createGain(); v.frequency.value = 5.2; g.gain.value = f * .012; v.connect(g); g.connect(s.frequency); v.start(t); v.stop(t + len + .2); osc(o, t, 'sine', f * 2.01, f * 1.98, .05, .16, len); air(o, t, f * 1.6, f * 1.5, 3, .03, .22, len); }),
  alarm: (x, z, len) => play('alarm', .13 * far(x, z, 60), (t, o) => { osc(o, t, 'triangle', 620, 1180, .1, .8, len); osc(o, t, 'sine', 628, 1204, .1, .5, len); air(o, t, 900, 1900, 4, .1, .3, len); }),
  bell: (x, z) => play('bell', .14 * far(x, z, 30), (t, o) => { for (const [k, f, a] of [[0, 1480, .5], [.13, 1390, .4], [.27, 1510, .32], [.42, 1420, .2]]) { osc(o, t + k, 'sine', f, f * .995, .004, a, .9); osc(o, t + k, 'sine', f * 2.76, f * 2.75, .003, a * .4, .35); } }),
  hush: () => play('hush', .06, (t, o) => { osc(o, t, 'sine', 1430, 1400, .004, .25, .10); air(o, t, 700, 400, 1.5, .01, .3, .12); }),
  lock: () => play('lock', .11, (t, o) => { air(o, t, 2600, 1500, 6, .003, .7, .05); air(o, t + .12, 1900, 900, 5, .003, .8, .07); osc(o, t + .24, 'triangle', 210, 90, .005, .7, .20); }),
  pull: () => play('pull', .12, (t, o) => { air(o, t, 420, 1300, 1.2, .12, .6, .35); osc(o, t + .34, 'triangle', 120, 60, .004, .7, .18); }),
  bones: () => play('bones', .10, (t, o) => { for (let i = 0; i < 9; i++) { const q = t + i * .055 + rnd() * .03; osc(o, q, 'triangle', 420 + rnd() * 700, 260, .002, .35, .05); } }),
  wisp: (x, z) => play('wisp', .045 * far(x, z, 18), (t, o) => { air(o, t, 500, 900, 2, .25, .6, .7); osc(o, t, 'sine', 300, 380, .3, .2, .7); }),
  puff: () => play('puff', .10, (t, o) => { air(o, t, 900, 250, .8, .02, .7, .25); }),
  steps: () => play('steps', .05, (t, o) => { for (let i = 0; i < 6; i++) air(o, t + i * .19, 700, 380, 1.4, .006, .5, .06); }),
  sob: g => play('sob', g, (t, o) => { const lp = AC.createBiquadFilter(), dl = AC.createDelay(1), fb = AC.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1150; dl.delayTime.value = .31; fb.gain.value = .42; lp.connect(o); lp.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(o); setTimeout(() => { try { fb.disconnect(); } catch (e) { /* 已經斷開 */ } }, 5000);      // 很遠、隔著石頭、帶一點回音
    const n = 2 + (rnd() * 3 | 0), f0 = 400 + rnd() * 90; let q = t; for (let i = 0; i < n; i++) { const d = i === n - 1 ? .62 : .20, m = AC.createGain(); env(m, q, .05, .9, d); for (const [f, w, a] of [[520, 5, 1], [1050, 7, .4]]) { const b = AC.createBiquadFilter(), g2 = AC.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = w; g2.gain.value = a; m.connect(b); b.connect(g2); g2.connect(lp); } const s = AC.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f0 * (1.06 - i * .03), q); s.frequency.exponentialRampToValueAtTime(f0 * (.86 - i * .03), q + d); s.connect(m); s.start(q); s.stop(q + d + .15); q += d + .10 + rnd() * .08; } })
};

// ================= 一句話 =================
let floor_ = null, sayE = null, sayQ = [], sayT = 0, now_ = null;
function sayUi() { if (sayE) return sayE; document.head.insertAdjacentHTML('beforeend', '<style>#wgSay{padding:.3em 2.2em;background:radial-gradient(closest-side,rgba(8,10,18,.62),rgba(8,10,18,.38) 55%,rgba(8,10,18,0));position:fixed;left:50%;top:max(138px,21.5%);transform:translateX(-50%);max-width:min(560px,58vw);text-align:center;font:500 clamp(15px,2.35vh,20px)/1.65 "Noto Serif TC","Songti TC",serif;color:#f4ead2;letter-spacing:.06em;text-shadow:0 0 2px #0b0d14,0 1px 3px #0b0d14,0 0 12px #0b0d14;opacity:0;transition:opacity .45s;pointer-events:none;z-index:12;white-space:pre-line}@media(max-height:450px){#wgSay{top:92px;max-width:52vw;line-height:1.5}}body.wg-say #xhQk{opacity:0!important}#wgSay.on{opacity:1}#wgSay b{display:block;font-weight:500;font-size:.8em;color:#e9b878;letter-spacing:.2em}#wgRing{position:fixed;left:0;top:0;width:58px;height:58px;margin:-29px 0 0 -29px;pointer-events:none;z-index:13;display:none}#wgRing circle{fill:none;stroke-width:4.5}#wgRing .b{stroke:rgba(12,14,22,.62)}#wgRing .f{stroke:#ffca78;stroke-linecap:round;transform:rotate(-90deg);transform-origin:50% 50%}@media (max-height:520px){#wgSay{top:166px}}</style>'); document.body.insertAdjacentHTML('beforeend', '<div id="wgSay" aria-live="polite"></div><svg id="wgRing" viewBox="0 0 58 58"><circle class="b" cx="29" cy="29" r="23"/><circle class="f" cx="29" cy="29" r="23" stroke-dasharray="144.5" stroke-dashoffset="144.5"/></svg>'); return sayE = document.getElementById('wgSay'); }
/** 一句話：name 可以是空的。一次一句，排隊；同一句不重複。sec 停多久 */
W.say = (name, text, sec) => { if (!text || now_ && now_.text === text || sayQ.some(q => q.text === text)) return false; if (sayQ.length > 3) sayQ.shift(); sayQ.push({ F: MD.run && MD.run.F, name: name || '', text, sec: sec || Math.max(W.tune.say, text.length * .19) }); W.stat.said.push(text); if (W.stat.said.length > 40) W.stat.said.shift(); return true; };
let banE = null, banT = 0; const banOn = () => { banE = banE || document.getElementById('xhBanner'); return !!banE && banE.classList.contains('on') && !banE.classList.contains('out'); };      // 大字還在：等它走了再說
function sayTick(dt) { if (now_) { if ((sayT -= dt) > 0) return; if (!now_.off) { now_.off = 1; sayT = .5; sayE.classList.remove('on'); document.body.classList.remove('wg-say'); W.saying = false; return; } now_ = null; } if (sayQ.length && banOn()) { if ((banT += dt) < 7) return; } banT = 0; const q = sayQ.shift(); if (!q || q.F && MD.run && q.F !== MD.run.F) return; sayUi(); document.body.classList.add('wg-say'); W.saying = true; W.text = q.text; sayE.textContent = ''; if (q.name) { const b = document.createElement('b'); b.textContent = q.name; sayE.appendChild(b); } sayE.appendChild(document.createTextNode(q.text)); sayE.classList.add('on'); now_ = q; sayT = q.sec; }
W.hush = () => { sayQ = []; if (now_) sayT = 0; };      // 還沒說的話作廢，正在說的收掉（首領倒下時用）
/** 這一趟只說一次 */
W.once = (key, name, text, sec) => { if (!on() || W.has('read', key)) return false; W.put('read', key); return W.say(name, text, sec); };
W.toast = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } };

// ================= 站著做一件事：按一下就開始，走開或挨打就斷；畫一圈進度，看得見還要多久 =================
let H = null, ringT = null, ringP = null; W.stat.brk = 0;
W.busy = () => !!H || !!(ringT && ringT.fire);
/** o { grace 開頭這幾秒還在滑步不算走開, x, z（世界）, y, sec, done(), cancel(), keep 斷了還留著多少（0…1） } */
W.hold = o => { if (H || P.air || XX.player.dead) return false; H = Object.assign({ t: 0, px: P.x, pz: P.z, hp: XX.player.hp }, o); P.yaw = Math.atan2(o.x - P.x, o.z - P.z); try { XX.playClip && XX.playClip('interact', 1, { force: true }); } catch (e) { /* pose */ } ring(H, o.sec); return true; };
W.drop = () => { if (!H) return; const h = H; H = null; ringT = null; W.stat.brk++; if (h.cancel) try { h.cancel(); } catch (e) { err('cancel', e); } };
function holdTick(dt) {
  if (H) { if (H.t < (H.grace || 0)) { H.px = P.x; H.pz = P.z; } if (hyp(P.x - H.px, P.z - H.pz) > .9 || XX.player.dead || XX.player.hp < H.hp - XX.player.hpMax * .04) { W.drop(); return; } H.t += dt; if (ringT) ringT.k = H.t / H.sec; if (H.t >= H.sec) { const h = H; H = null; ringT = null; try { h.done(); } catch (e) { err('hold', e); } } }
  else if (ringT && ringT.fire) { const r = ringT; r.t += dt; r.k = r.t / FI.hold; if (hyp(P.x - r.px, P.z - r.pz) > .9 || XX.player.dead || XX.player.hp < r.hp - XX.player.hpMax * .04 || r.t > FI.hold + .1) ringT = null; }
}
const ring = (o, sec) => { ringT = { x: o.x, z: o.z, y: o.y != null ? o.y : MD.ground(o.x, o.z) + 1.5, k: 0, sec, t: 0, px: P.x, pz: P.z, hp: XX.player.hp }; };
{ const f0 = FI.kindle; FI.kindle = function (id) { const r = f0.apply(this, arguments); if (r && shared()) { const f = FI.get(id); ring({ x: f.x, z: f.z, y: f.y + .35 }, FI.hold); ringT.fire = 1; } return r; }; }      // 點燈也看得見那一圈
function ringDraw() { if (!ringP) { if (!ringT) return; sayUi(); ringP = document.getElementById('wgRing'); } if (!ringT || !(typeof VP !== 'undefined' && VP)) { if (ringP.style.display !== 'none') ringP.style.display = 'none'; return; } const M = VP, { x, y, z, k } = ringT, w = M[3] * x + M[7] * y + M[11] * z + M[15], r = XX.canvasRect(); if (w < .1) { ringP.style.display = 'none'; return; } const sx = r.left + ((M[0] * x + M[4] * y + M[8] * z + M[12]) / w * .5 + .5) * r.width, sy = r.top + (.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / w * .5) * r.height; ringP.style.display = 'block'; ringP.style.transform = 'translate(' + clamp(sx, 60, innerWidth - 60).toFixed(1) + 'px,' + clamp(sy, 70, innerHeight - 90).toFixed(1) + 'px)'; ringP.lastElementChild.style.strokeDashoffset = (144.5 * (1 - clamp(k, 0, 1))).toFixed(1); }
// 燈與這座洞的機關，打鬥裡也能動手（站著的那一下會被打斷，所以是取捨）
if (XX.fight && XX.fight.allows) { const a0 = XX.fight.allows; XX.fight.allows = o => o && shared() && (on() ? /^(md_fire_|wg_)/ : /^(md_fire_|sz_)/).test(o.id || '') ? o.fight !== false : a0(o); }

// ================= 路：從一點往目標走，沿流場取幾個點 =================
W.path = function (x0, z0, x1, z1, len, step) {
  const N = MD.path, g = MD.live && MD.live.grid, D = N.field(x1, z1); if (!g || !D) return []; const n = g.n; let k = Math.floor(z0 - g.z0) * n + Math.floor(x0 - g.x0), out = [], l = 0, lx = x0, lz = z0; if (!(k >= 0 && k < n * n)) return []; if (D[k] === 65535) { const q = N.spot(x0, z0, 1); k = Math.floor(q[1] - g.z0) * n + Math.floor(q[0] - g.x0); }
  for (let s = 0; s < 220 && l < (len || 999); s++) { const i = k % n, j = k / n | 0; let b = -1, bd = D[k]; for (let v = -1; v <= 1; v++) for (let w = -1; w <= 1; w++) { const a = i + v, c = j + w; if (a < 0 || c < 0 || a >= n || c >= n) continue; const m = c * n + a; if (D[m] < bd) { bd = D[m]; b = m; } } if (b < 0) break; k = b; const x = g.x0 + b % n + .5, z = g.z0 + (b / n | 0) + .5; l += hyp(x - lx, z - lz); lx = x; lz = z; if (!(s % (step || 2))) out.push([x, z]); }
  return out.map((q, i) => { let x = 0, z = 0, m = 0; for (let j = Math.max(0, i - Math.min(5, i, out.length - 1 - i)); j <= i + Math.min(5, i, out.length - 1 - i); j++) { x += out[j][0]; z += out[j][1]; m++; } return i && i < out.length - 1 ? [x / m, z / m] : q; });      // 格子路有折角，抹圓一點
};

// ================= 貼在地上的光：一次畫完 =================
// ring 圈、fan 扇（被牆擋住的地方不亮）、thread 一條會流的冷絲。每幀叫一次，座標用世界座標；col [r, g, b]、a 濃度
const F9 = 9, CAPV = 9000; let D = new Float32Array(CAPV * F9), nv = 0, va = null, vb = null, pr = null, bad = false;
const vert = (x, y, z, u, v, c, a, k) => { const o = nv++ * F9; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = u; D[o + 4] = v; D[o + 5] = c[0]; D[o + 6] = c[1]; D[o + 7] = c[2]; D[o + 8] = a + k * 2; };
const gy = (x, z) => MD.ground(x, z) + .07, room = n => nv + n <= CAPV;
const GF = W.fx = {
  ring(x, z, r, w, col, a) { if (!shared() || a <= .01 || r < .1) return; const n = r > 5 ? 56 : 36; if (!room(n * 6)) return; let p = null; for (let i = 0; i <= n; i++) { const t = i / n * TAU, s = sin(t), c = cos(t), ro = r + w * .5, ri = Math.max(.02, r - w * .5), q = MD.live.cv.at(x + s * r, z + c * r), k = q.d > .2 ? 0 : a, y = q.h + .07, e = [x + s * ri, z + c * ri, x + s * ro, z + c * ro, y, k]; if (p) { vert(p[0], p[4], p[1], 0, -1, col, p[5], 0); vert(p[2], p[4], p[3], 0, 1, col, p[5], 0); vert(e[2], y, e[3], 0, 1, col, k, 0); vert(p[0], p[4], p[1], 0, -1, col, p[5], 0); vert(e[2], y, e[3], 0, 1, col, k, 0); vert(e[0], y, e[1], 0, -1, col, k, 0); } p = e; } },
  fan(x, z, yaw, r, deg, col, a) { if (!shared() || a <= .01) return; const n = 14, m = 6; if (!room(n * m * 6)) return; const A = deg * PI / 180, G = []; for (let i = 0; i <= n; i++) { const t = yaw + (i / n - .5) * A; let v = 1; for (let j = 0; j <= m; j++) { const d = .5 + (r - .5) * j / m, X = x + sin(t) * d, Z = z + cos(t) * d, q = MD.live.cv.at(X, Z); if (q.d > -.1) v = 0; G.push([X, q.h + .08, Z, v]); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [G[i * (m + 1) + j], G[(i + 1) * (m + 1) + j], G[(i + 1) * (m + 1) + j + 1], G[i * (m + 1) + j + 1]], U = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; for (const h of [0, 1, 2, 0, 2, 3]) vert(q[h][0], q[h][1], q[h][2], U[h][0] / n * 2 - 1, U[h][1] / m, col, a * q[h][3], 1); } },
  // L 一串世界座標的點；h0…h1 亮的一段（0…1，沿著線走）
  thread(L, head, tail, w, col, a, lift) { if (!shared() || a <= .01 || L.length < 2 || !room((L.length - 1) * 6)) return; const n = L.length - 1; for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; if (u1 < head - tail || u0 > head) continue; const A = L[i], B = L[i + 1], q = L[Math.min(n, i + 2)], o = L[Math.max(0, i - 1)], e = (P0, P1, P2) => { const dx = P2[0] - P0[0], dz = P2[1] - P0[1], l = hyp(dx, dz) || 1; return [dz / l * w * .5, -dx / l * w * .5]; }, a0 = e(o, A, B), a1 = e(A, B, q), k = u => u > head ? 0 : a * clamp((u - head + tail) / tail, 0, 1), y0 = gy(A[0], A[1]) + (lift || 0), y1 = gy(B[0], B[1]) + (lift || 0), V = [[A[0] - a0[0], y0, A[1] - a0[1], u0, -1, k(u0)], [A[0] + a0[0], y0, A[1] + a0[1], u0, 1, k(u0)], [B[0] + a1[0], y1, B[1] + a1[1], u1, 1, k(u1)], [B[0] - a1[0], y1, B[1] - a1[1], u1, -1, k(u1)]]; for (const h of [0, 1, 2, 0, 2, 3]) vert(V[h][0], V[h][1], V[h][2], V[h][3], V[h][4], col, V[h][5], 2); } }
};
const FV = `layout(location=0) in vec3 aP;layout(location=1) in vec2 aU;layout(location=2) in vec4 aC;out vec2 vU;out vec3 vC,vW;out float vA;flat out int vK;
void main(){float k=floor(aC.w*.5+1e-4);vK=int(k);vA=aC.w-k*2.;vC=aC.rgb;vU=aU;vec3 p=aP;p+=normalize(uCam-p)*.10;vW=p;gl_Position=uVP*vec4(p,1.);}`;
const FF = `in vec2 vU;in vec3 vC,vW;in float vA;flat in int vK;out vec4 o;
void main(){float f=0.,b=0.;
 if(vK==0){float r=abs(vU.y);f=exp(-r*r*7.)*(.8+.35*vnoise(vW.xz*3.+uTime*.7));b=.16*(1.-r);}
 else if(vK==1){float e=1.-abs(vU.x),r=vU.y;f=(.20+.26*pow(1.-r,1.5)+.10*sin(r*26.-uTime*5.)*(1.-r)+.75*smoothstep(.10,.0,e)*(1.-.5*r)+.60*smoothstep(.12,.0,1.-r))*smoothstep(0.,.02,e)*(.85+.3*vnoise(vW.xz*2.1+uTime*.4));b=.12;}
 else{float n=vnoise(vec2(vU.x*34.-uTime*1.7,vU.y*1.3+3.)),r=abs(vU.y+(n-.5)*.9);f=exp(-r*r*11.)*(.45+.9*n);b=0.;}
 float g=exp(-distance(uCam,vW)*uFogD*.7);o=vec4(vC*f*vA*g,b*vA*g);}`;
function fxUp() { if (!pr && !bad) try { pr = program(FV, FF, 'wgFloor'); vb = buf(D, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); va = gl.createVertexArray(); gl.bindVertexArray(va); attr(0, vb, 3, F9 * 4, 0); attr(1, vb, 2, F9 * 4, 12); attr(2, vb, 4, F9 * 4, 20); gl.bindVertexArray(null); } catch (e) { bad = true; err('fx', e); } }
function fxDraw() {
  if (nv) fxUp(); if (!nv || bad) { nv = 0; return; }
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, nv * F9); gl.useProgram(pr); setCommon(pr); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(va); gl.drawArrays(gl.TRIANGLES, 0, nv); stats.draws++; gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND); W.stat.fx = nv; nv = 0;
}

// ================= 小孩的影子：只有輪廓，打不到、不受傷。全部一次畫 =================
// k { x, y, z, h 身高, pose 0 抱膝坐著…1 站, yaw 臉朝哪裡（不寫就朝著你）, mate 牽著手的那一個, walk 0…1 走路的幅度, ph 步子, a 濃度, lit 燈照到多少, look −1…1 頭偏向哪邊, hair 0…3, hold 抱著兔子 }
W.kids = []; const KF = 16, KM = 48, KD = new Float32Array(KM * KF); let kp = null, kv = null, kb = null;
const KV = `layout(location=0) in vec2 aQ;layout(location=1) in vec4 aI;layout(location=2) in vec4 aK;layout(location=3) in vec4 aM;layout(location=4) in vec4 aN;out vec2 vQ;out vec4 vK,vM,vN;out vec3 vW;
void main(){vec3 c=aI.xyz,d=uCam-c;vec2 r=normalize(vec2(d.z,-d.x)+1e-5);vec3 p=c+vec3(r.x,0.,r.y)*aQ.x*.62*aI.w+vec3(0.,aQ.y*1.16*aI.w,0.);vQ=vec2(aQ.x*.62,aQ.y*1.16);vK=aK;vM=aM;vN=aN;vW=p;gl_Position=uVP*vec4(p,1.);}`;
// 頭是身高的四分之一多一點，看得到脖子與肩膀；衣服破破的、蓋到膝蓋；腿細，走路會彎膝蓋。sd 走的方向（−1 往左…1 往右，0 朝著你），hx 牽著誰的手
const KS = `in vec2 vQ;in vec4 vK,vM,vN;in vec3 vW;out vec4 o;
float cap(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 d=b-a;float t=clamp(dot(p-a,d)/(dot(d,d)+1e-6),0.,1.);return length(p-a-d*t)-mix(r0,r1,t);}
float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float leg(vec2 p,float j,float w,float ph,float sd){float a=ph+j*1.5708,fw=sin(a)*w,li=max(0.,cos(a))*w,as=abs(sd);vec2 h=vec2(j*mix(.048,.014,as),.36),f=vec2(j*mix(.052,.012,as)+sd*.165*fw,.030+li*.085),k=mix(h,f,.5)+vec2(sd*(.020+.055*li)+j*.010*(1.-as),.010+.030*li);
 float d=min(cap(p,h,k,.038,.029),cap(p,k,f,.029,.021));return min(d,cap(p,f+vec2(0.,-.006),f+vec2(sd*.050+j*.012*(1.-as),-.012+.02*li),.021,.015));}
void main(){vec2 p=vQ;float s=vK.x,w=vK.y,ph=vK.z,a=vK.w,lit=vM.x,lk=vM.y,sd=vN.x,sed=vN.y,as=abs(sd);int hr=int(vM.z+.5);
 float br=sin(uTime*1.25+sed*31.)*.004,bob=abs(cos(ph))*.020*w;p.y-=bob+br*step(.03,p.y);if(s<.5&&sed>.5)p.x=-p.x;
 float ti=(s<.5?-.42:.10*sin(sed*40.)+.07*sin(ph)*w);vec2 hd=mix(vec2(.052,.452),vec2(.016*sd+lk*.018,.884),smoothstep(.2,.8,s)),q=p-hd;float ct=cos(ti),st=sin(ti);q=vec2(q.x*ct-q.y*st,q.x*st+q.y*ct);
 float ed=vnoise(vec2(atan(q.x,q.y)*7.,sed*20.));
 float H=length(q*vec2(1.08,.93))-.099+.006*ed;H=sm(H,length((q-vec2(.012*sd,-.052))*vec2(1.25,1.))-.056,.03);                    // 頭：上面圓，下巴收小
 if(hr==0){float t=clamp((.03-q.y)/.17,0.,1.);H=sm(H,max(abs(q.x+.030*sd)-mix(.103,.080,t)+.020*ed*t,max(q.y-.03,-.150-.05*ed-q.y)),.03);}          // 散著的頭髮，垂到肩上
 else if(hr==1){H=sm(H,length((q-vec2(-.030*sd+.012,.118))*vec2(1.,1.15))-.030,.014);H=min(H,cap(q,vec2(.02,.135),vec2(.062,.150),.010,.003));}       // 一個小小的髻
 else if(hr==2){for(float j=-1.;j<2.;j+=2.)H=sm(H,cap(q,vec2(j*.092-.02*sd,-.028),vec2(j*.122-.03*sd,-.108-.02*ed),.021,.006),.012);}                 // 低低的兩束
 else H=min(H,length((q-vec2(0.,.030))*vec2(1.,1.05))-.098-.020*vnoise(vec2(atan(q.x,q.y)*4.6,sed*9.)));                                            // 短而亂
 float sh=mix(.112,.074,as),t=clamp((p.y-.285)/.44,0.,1.),sway=.018*sin(ph)*w,rag=.020*vnoise(vec2(p.x*46.+sed*30.,2.))+.022*sin(p.x*21.+sed*20.);
 float half_=mix(mix(.158,.120,as),sh*.80,smoothstep(.0,.72,t))+.010*sin(p.y*17.+sed*9.)*(1.-t);float B=max(abs(p.x-sway*(1.-t)+.012*sd*(1.-t))-half_,max(.285+rag-p.y,p.y-.712));B=sm(B,cap(p,vec2(-sh+.026,.694),vec2(sh-.026,.694),.034,.034),.03);
 B=sm(B,cap(p,vec2(.004*sd,.71),vec2(.012*sd,.80),.030,.028),.018);
 float L=min(leg(p,-1.,w,ph,sd),leg(p,1.,w,ph,sd));
 float A=9.;for(float j=-1.;j<2.;j+=2.){float fw=-sin(ph+j*1.5708)*w;vec2 S=vec2(j*(sh-.006),.688),E=vec2(j*mix(.150,.040,as)+sd*.075*fw,.565),Q2=vec2(j*mix(.146,.020,as)+sd*(.17*fw+.03),.455+.03*abs(fw)*as);
  if(j>0.&&vM.w>.01){float u=smoothstep(0.,1.,vM.w);E=mix(E,vec2(.185,.700),u);Q2=mix(Q2,vec2(.205+.028*sin(uTime*7.),.862),u);}
  if(vN.z*j>.02){Q2=vec2(vN.z,vN.w);E=mix(S,Q2,.5)+vec2(j*.012,-.030);}
  A=min(A,min(cap(p,S,E,.034,.036),cap(p,E,Q2,.034,.019)));}                                                                                    // 袖子到手肘，手很細
 float up=min(sm(B,A,.016),L);
 float bk=cap(p,vec2(-.092,.115),vec2(-.030,.335),.104,.072),th=min(cap(p,vec2(-.060,.085),vec2(.128,.322),.056,.036),cap(p,vec2(.128,.322),vec2(.150,.035),.033,.021)),ar=min(cap(p,vec2(-.022,.330),vec2(.072,.215),.032,.027),cap(p,vec2(.072,.215),vec2(.168,.205),.026,.019));
 float si=min(min(sm(bk,cap(p,vec2(-.028,.34),vec2(.030,.405),.034,.030),.03),th),min(ar,cap(p,vec2(.150,.022),vec2(.212,.018),.020,.014)));si=max(si,-p.y);
 float k=smoothstep(.30,.70,s),body=mix(si,up,k),d=min(body,H),inn=mix(ar,A,k);
 float fr=.016*vnoise(p*15.+vec2(sed*30.,-uTime*.35))*smoothstep(.75,.0,p.y);d+=fr;
 float px=fwidth(vQ.x)*1.2,so=.011+px,f=1.-smoothstep(-so,so*.45,d);if(f<.01||a<.01)discard;
 // 影子：裡面幾乎是黑的，邊是軟的；只有朝光的那一側有細細一條光
 vec2 n=vec2(dFdx(d),dFdy(d));n/=length(n)+1e-5;float key=smoothstep(-.05,.95,dot(n,normalize(vec2(.62,.78)))),lw=.0085+px*.7,rim=exp(-pow((d+.012)/lw,2.))*key,fold=exp(-pow((inn+.004)/(.006+px*.6),2.))*step(d,-.016)*.30+exp(-pow((H+.004)/(.007+px*.6),2.))*step(body,-.01)*.35;
 vec3 cold=vec3(.16,.26,.46),wm=vec3(1.18,.66,.30),in0=mix(vec3(.014,.020,.034),vec3(.044,.027,.020),lit)*(1.+.9*smoothstep(.2,1.,p.y));
 vec3 c=in0+mix(cold,wm,lit)*(rim*.95+fold*.16*(.4+key))*(.65+.35*vnoise(p*9.+3.));f*=mix(.50,1.,smoothstep(-.02,.34,p.y+(1.-s)*.3))*(.90+.10*vnoise(p*5.+uTime*.2));
 float g=exp(-distance(uCam,vW)*uFogD*.55);c=mix(uHor*.6,c,g);o=vec4(c*f*a,f*a*.95);}`;
function kidUp() { if (!kp && !bad) try { kp = program(KV, KS, 'wgKid'); kb = buf(KD, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); kv = gl.createVertexArray(); gl.bindVertexArray(kv); attr(0, buf(new Float32Array([-1, 0, 1, 0, 1, 1, -1, 0, 1, 1, -1, 1])), 2, 8, 0); for (let i = 0; i < 4; i++) attr(i + 1, kb, 4, KF * 4, i * 16, 1); gl.bindVertexArray(null); } catch (e) { bad = true; err('kid', e); } }
W.warm = () => { fxUp(); kidUp(); };      // 兩支小程式在黑幕後面先編好
function kidDraw() {
  const L = W.kids; if (L.length && on()) kidUp(); if (!L.length || bad || !on()) { W.stat.kids = 0; return; }
  const e = S.cam.pos, V = []; for (const k of L) { if (k.a <= .01) continue; const d = hyp(k.x - e[0], k.y - e[1], k.z - e[2]); if (d > 60 || !XX.sphereVisible(k.x, k.y + .6, k.z, 1)) continue; k.d = d; V.push(k); } V.sort((a, b) => b.d - a.d); if (V.length > KM) V.splice(0, V.length - KM); const n = V.length; W.stat.kids = n; if (!n) return;
  for (let i = 0; i < n; i++) { const k = V[i], o = i * KF; KD[o] = k.x; KD[o + 1] = k.y; KD[o + 2] = k.z; KD[o + 3] = k.h || 1; KD[o + 4] = k.pose || 0; KD[o + 5] = k.walk || 0; KD[o + 6] = k.ph || 0; KD[o + 7] = k.a; KD[o + 8] = k.lit || 0; KD[o + 9] = k.look || 0; KD[o + 10] = k.hair | 0; KD[o + 11] = k.wave || 0;
    const cx = e[2] - k.z, cz = k.x - e[0], cl = hyp(cx, cz) || 1, kh = k.h || 1, g = k.mate; KD[o + 12] = k.yaw == null ? 0 : clamp((sin(k.yaw) * cx + cos(k.yaw) * cz) / cl * 1.25, -1, 1); KD[o + 13] = k.seed == null ? k.seed = rnd() : k.seed; let hx = 0, hy = 0; if (g && g.a > .05 && hyp(g.x - k.x, g.z - k.z) < .8) { hx = ((g.x - k.x) * cx + (g.z - k.z) * cz) / cl * .5 / kh; hy = (.46 * (kh + (g.h || 1)) * .5 + (g.y - k.y) * .5) / kh; if (Math.abs(hx) < .09) hx = hx < 0 ? -.09 : .09; } KD[o + 14] = hx; KD[o + 15] = hy; }
  gl.bindBuffer(gl.ARRAY_BUFFER, kb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, KD, 0, n * KF); gl.useProgram(kp); setCommon(kp); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(kv); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); stats.draws++; gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
}
for (const [f, l] of [[kidDraw, 'wangu:kids'], [fxDraw, 'wangu:floor']]) { f.label = l; f.modi = true; }
XX.onReady(() => { XX.drawFx.push(kidDraw, fxDraw); }, 'wangu:fx');

// ================= 一大片會動的機關畫成一件：build(b) 用樓層座標；redo() 重畫（位置、開合都在 build 裡讀狀態） =================
W.batch = function (o, q) {
  const m = o.mover({ x: q.x, y: q.y || 0, z: q.z, r: q.r || 8, far: q.far || 60, solid: false, build(b) { b.push(-q.x, -(q.y || 0), -q.z, 0); q.build(b); b.pop(); } }); let B = null;
  m.redo = () => { if (!m.mesh) return; B = B || new K.Bld(1 << 11); B.reset(); B.lod = 0; try { m.build(B); } catch (e) { err('batch', e); return; } const st = B.ab.byteLength / B.cap, u16 = m.mesh.sz === 2; if (u16 && B.nv > 65535) return; gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, m.mesh.vb); gl.bufferData(gl.ARRAY_BUFFER, B.u8.subarray(0, B.nv * st), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.mesh.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, u16 ? new Uint16Array(B.ix.subarray(0, B.ni)) : B.ix.subarray(0, B.ni), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); m.mesh.n = B.ni; };
  return m;
};

// ================= 每幀 =================
XX.reg('tick', function wanguKit(dt) { if (!shared()) { if (now_ || sayQ.length) { sayQ = []; if (sayE) sayE.classList.remove('on'); document.body.classList.remove('wg-say'); W.saying = false; now_ = null; } if (H) H = null; if (ringT) ringT = null; if (ringP) ringDraw(); if (W.kids.length) W.kids.length = 0; nv = 0; return; } if (!on() && W.kids.length) W.kids.length = 0; if (MD.run.F !== floor_) { floor_ = MD.run.F; if (now_ && !now_.off) sayT = 0; } sayTick(dt); holdTick(dt); });      // 換了一層：上一層的話不帶過來
XX.reg('lateTick', function wanguRing() { if (shared()) ringDraw(); });

// ================= 走路的小孩：站起來、走一段、在亮的地方回頭看一眼、再走，走到頭就淡掉 =================
const WK = []; W.walkers = WK;
/** kid 小孩、pts 世界座標的路、o { look 第幾點回頭（−1 不回）, wait 幾秒後動身, sp, wave 揮手, fade 最後幾公尺淡掉, hold() → true 先停下來等, mate 牽著手一起走的那一個, end() } */
W.walk = (kid, pts, o) => { const w = Object.assign({ kid, pts, i: 0, t: 0, look: -1, wait: 0, sp: 1.15, st: 'wait', fade: 2.6 }, o); if (!W.kids.includes(kid)) W.kids.push(kid); kid.home = false; kid.stay = false; if (w.mate) { const m = w.mate; kid.mate = m; m.mate = kid; m.home = false; if (!W.kids.includes(m)) W.kids.push(m); } WK.push(w); return w; };
const turnK = (k, yaw, dt, r) => { if (k.yaw == null) k.yaw = yaw; const d = Math.atan2(sin(yaw - k.yaw), cos(yaw - k.yaw)); k.yaw += clamp(d, -r * dt, r * dt); };
// 牽著手的那一個：跟在旁邊半步
const follow = (w, dt) => { const k = w.kid, m = w.mate; if (!m) return; const y = k.yaw || 0, tx = k.x + cos(y) * .34 - sin(y) * .10, tz = k.z - sin(y) * .34 - cos(y) * .10, q = 1 - Math.exp(-dt * 5); m.x += (tx - m.x) * q; m.z += (tz - m.z) * q; m.y += clamp(MD.ground(m.x, m.z) - m.y, -dt * 2.5, dt * 2.5); m.walk = k.walk; m.ph = (m.ph || 0) + dt * w.sp * 6.1 * (k.walk || 0); m.a = Math.min(m.a, k.a); m.look = k.look; turnK(m, y, dt, 4); };
W.litAt = (x, z) => clamp(FI.at(x, z) * 1.5 + Math.max(0, 1 - hyp(x - P.x, z - P.z) / 6) * .6 * FI.hand + FI.warm * .8, 0, 1);
W.off = k => { const i = W.kids.indexOf(k); if (i >= 0) W.kids.splice(i, 1); };
XX.reg('tick', function wanguKids(dt) {
  if (!on()) { WK.length = 0; return; }
  for (const k of W.kids) { const l = W.litAt(k.x, k.z); k.lit = k.lit == null ? l : k.lit + (l - k.lit) * Math.min(1, dt * 2.5); }
  for (let n = WK.length - 1; n >= 0; n--) { const w = WK[n], k = w.kid, L = w.pts; w.t += dt;
    if (w.st !== 'wait') follow(w, dt); if (w.hold && w.st !== 'look' && k.a > .5 && w.hold()) { k.walk = Math.max(0, (k.walk || 0) - dt * 5); w.t -= dt; continue; }
    if (w.st === 'wait') { if (w.t < w.wait) continue; k.pose = Math.min(1, (k.pose || 0) + dt * 1.5); if (w.mate) w.mate.pose = k.pose; if (k.pose >= 1) { w.st = 'go'; w.t = 0; } continue; }
    if (w.st === 'look') { k.walk = Math.max(0, k.walk - dt * 5); turnK(k, Math.atan2(P.x - k.x, P.z - k.z), dt, 4); if (w.seen) { w.seen(k); w.seen = null; } const c = S.cam.yaw, s = (P.x - k.x) * cos(c) - (P.z - k.z) * sin(c); k.look = lerp(k.look || 0, s > 0 ? -1 : 1, Math.min(1, dt * 4)); if (w.wave) k.wave = clamp((k.wave || 0) + (w.t < 1.7 ? dt * 3 : -dt * 3), 0, 1); if (w.t > 2.3) { w.st = 'go'; w.look = -1; w.t = 0; } continue; }
    if (w.i >= L.length) { k.a -= dt * 1.2; if (k.a <= 0) { W.off(k); if (w.mate) W.off(w.mate); WK.splice(n, 1); if (w.end) try { w.end(k); } catch (e) { err('end', e); } } continue; }
    const q = L[w.i], dx = q[0] - k.x, dz = q[1] - k.z, d = hyp(dx, dz), v = w.sp * dt; k.look = (k.look || 0) * (1 - Math.min(1, dt * 3)); k.wave = Math.max(0, (k.wave || 0) - dt * 3); if (d <= v) { w.i++; if (w.look >= 0 && w.i >= w.look) { w.st = 'look'; w.t = 0; } } else { k.x += dx / d * v; k.z += dz / d * v; turnK(k, Math.atan2(dx, dz), dt, 5); } k.walk = Math.min(1, (k.walk || 0) + dt * 4); k.ph = (k.ph || 0) + dt * w.sp * 5.6 * (1 + .16 * sin((k.ph || 0) * .5 + (k.seed || 0) * 9)); const gy_ = MD.ground(k.x, k.z); k.y += clamp(gy_ - k.y, -dt * 2.5, dt * 2.5);
    if (w.st !== 'look') { let rest = d; for (let i = w.i + 1; i < L.length && rest < w.fade; i++) rest += hyp(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (rest < w.fade) k.a = Math.min(k.a, .15 + .85 * rest / w.fade); }
  }
});
