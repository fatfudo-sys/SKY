// 99-sx-fb-b3-1-kit.js — 首領與河上共用的小東西：聲音（全部現算）、水花、演出的鏡頭、會動的幾件東西（鐵鍊、木板縫、浮著的冬衣包、箱子）、說話。
//   掛在 XX.szBoss（B）。打法在 -2（二當家、頭目）、-3（黑蛟與收尾）、-4（河上趕水賊）。說明：docs/modules/fuben-shuizhai.md「首領與河上」
const XX = window.XX, MD = XX && XX.modi, K = XX && XX.qzKit; if (!MD || !MD.floor || !K || !XX.fuben) return;
const P = S.player, M = K.M, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, rnd = Math.random, min = Math.min, max = Math.max;
const B = XX.szBoss = { v: 1, plays: {}, said: [], stat: {}, tune: {} };
B.clamp = (v, a, b) => v < a ? a : v > b ? b : v; B.lerp = (a, b, t) => a + (b - a) * t; B.sst = (a, b, x) => { x = B.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
B.W = () => XX.wangu || null;
B.say = (name, text, sec) => { const W = B.W(); B.said.push(text); if (B.said.length > 30) B.said.shift(); return W ? W.say(name, text, sec) : false; };
B.saying = () => !!(B.W() && B.W().saying);
B.toast = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } };
B.tell = t => XX.fuben && XX.fuben.tell ? XX.fuben.tell(t) : B.toast(t);
const told = new Set(); B.hint = (k, t) => { if (told.has(k)) return; told.add(k); B.tell(t); };
B.float = (e, t, c, s) => { try { XX.ui.floatText(e.x, e.y + (e.h || 1.8) + .5, e.z, t, c || '#ffe2a4', s || 1.2); } catch (er) { /* hud */ } };
B.shake = (v, x, z) => { try { const d = hyp(P.x - x, P.z - z); if (d < 30) HIT.shake = max(HIT.shake || 0, v * (1 - d / 34)); } catch (e) { /* hit */ } };
const part = (x, y, z, vx, vy, vz, c, s, life, k) => { if (typeof spawnPart === 'function' && !(typeof parts !== 'undefined' && parts.length > 1200)) spawnPart(x, y, z, vx, vy, vz, c, s, 1, life || 1, k || 3); };
B.part = part;
/** 水花：往上濺一圈，落回去 */
B.splash = (x, y, z, k) => { const SZ = XX.shuizhai; if (SZ && SZ.water && SZ.water.splash) try { SZ.water.splash(x, z, k); } catch (e) { /* look */ } const n = Math.round(14 * (k || 1)); for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = .2 + rnd() * .7 * (k || 1); part(x + cos(a) * r, y + .05, z + sin(a) * r, cos(a) * 1.1, 1.6 + rnd() * 2.2 * (k || 1), sin(a) * 1.1, [.55, .68, .78], .05 + rnd() * .05, .8, 2); } };
B.bubble = (x, y, z, r) => { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r; part(x + cos(a) * d, y, z + sin(a) * d, 0, .5 + rnd() * .7, 0, [.62, .76, .84], .05 + rnd() * .06, .6, 5); };
B.dust = (x, y, z, r, n, c) => { for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r; part(x + cos(a) * d, y + .1, z + sin(a) * d, cos(a) * 1.2, .7 + rnd() * 1.6, sin(a) * 1.2, c || [.42, .34, .24], .06 + rnd() * .07, .9, 3); } };
/** 貼地的圈與線（共用的那一支；只在自己的地城裡畫得出來） */
B.ring = (x, z, r, w, col, a) => { const W = B.W(); if (W) W.fx.ring(x, z, r, w, col, a); };
B.line = (pts, w, col, a, lift) => { const W = B.W(); if (W) W.fx.thread(pts, 1, 1.01, w, col, a, lift); };

// ================= 聲音 =================
let NB = null; const noise = () => { if (NB && NB.sampleRate === AC.sampleRate) return NB; const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = rnd() * 2 - 1; return NB = b; };
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const osc = (o, t, type, f0, f1, a, p, d) => { const s = AC.createOscillator(), g = AC.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(g); g.connect(o); s.start(t); s.stop(t + a + d + .05); };
const air = (o, t, f0, f1, q, a, p, d, type) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise(); s.loop = true; b.type = type || 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(b); b.connect(g); g.connect(o); s.start(t, rnd()); s.stop(t + a + d + .05); };
const SND = {      // [音量, 傳多遠, 做法]
  splash: [.16, 34, (o, t) => { air(o, t, 1500, 300, .8, .02, .9, .5); air(o, t + .09, 2600, 900, 1.4, .02, .4, .35); osc(o, t, 'sine', 140, 60, .01, .5, .2); }],
  bubble: [.12, 26, (o, t) => { for (let i = 0; i < 12; i++) { const q = t + i * .11 + rnd() * .05, f = 240 + rnd() * 380; osc(o, q, 'sine', f, f * 1.9, .006, .55, .05); } }],
  blade: [.12, 24, (o, t) => { air(o, t, 3800, 1400, 3, .004, .8, .14); osc(o, t, 'triangle', 880, 520, .004, .25, .1); }],
  heavy: [.17, 30, (o, t) => { air(o, t, 700, 180, .9, .03, .9, .32); osc(o, t + .05, 'sine', 110, 45, .01, .8, .3); }],
  chop: [.2, 34, (o, t) => { osc(o, t, 'square', 150, 50, .004, .5, .18); air(o, t, 2400, 500, 1.2, .003, .9, .22); osc(o, t + .06, 'triangle', 520, 505, .004, .2, .7); }],
  jar: [.15, 30, (o, t) => { for (let i = 0; i < 7; i++) osc(o, t + i * .025, 'triangle', 1100 + rnd() * 1700, 500, .002, .45, .08); air(o, t, 1800, 700, 1, .004, .8, .25); }],
  roar: [.2, 60, (o, t) => { for (const [f, p] of [[92, .7], [137, .4], [61, .6]]) osc(o, t, 'sawtooth', f * 1.15, f * .72, .18, p, 1.1); air(o, t, 420, 180, 1.1, .2, .6, 1.0); }],
  low: [.14, 70, (o, t) => { osc(o, t, 'sine', 74, 52, .5, .9, 1.6); osc(o, t, 'triangle', 111, 80, .6, .25, 1.4); }],      // 水底那一聲牛吼
  creak: [.1, 24, (o, t) => { osc(o, t, 'sawtooth', 170, 240, .1, .2, .4); air(o, t, 800, 1200, 8, .1, .5, .35); }],
  chain: [.15, 30, (o, t) => { for (let i = 0; i < 9; i++) { const q = t + i * .055 + rnd() * .03, f = 900 + rnd() * 900; osc(o, q, 'square', f, f * .97, .002, .16, .09); osc(o, q, 'sine', f * 2.4, f * 2.3, .002, .14, .2); } }],
  cut: [.13, 24, (o, t) => { air(o, t, 3000, 900, 4, .003, .9, .09); osc(o, t + .08, 'triangle', 190, 70, .004, .8, .2); }],
  thud: [.18, 34, (o, t) => { osc(o, t, 'sine', 120, 42, .006, .9, .35); air(o, t, 500, 150, .8, .004, .7, .2); }],
  oar: [.09, 46, (o, t) => { for (let i = 0; i < 2; i++) { air(o, t + i * .7, 420, 900, 1.3, .18, .6, .3); osc(o, t + i * .7, 'triangle', 130, 95, .02, .2, .2); } }],
  horn: [.13, 70, (o, t) => { for (const [f, p] of [[196, .7], [294, .3]]) { osc(o, t, 'triangle', f * .94, f, .25, p, 1.0); } }],
  win: [.11, 90, (o, t) => { for (const [i, f] of [[0, 392], [1, 523], [2, 659]]) osc(o, t + i * .16, 'triangle', f, f * .995, .01, .5, .7); }]
};
B.sfx = (k, x, z, v) => { const s = SND[k]; if (!s) return; B.plays[k] = (B.plays[k] || 0) + 1; if (!S.sfx) return; const d = x == null ? 0 : hyp(x - P.x, z - P.z); const g = s[0] * (v == null ? 1 : v) * (d > s[1] ? 0 : (1 - d / s[1]) ** 1.2); if (!(g > .003)) return; try { AC = AC || new AudioContext(); if (AC.state !== 'running') return; const o = AC.createGain(); o.gain.value = g; o.connect(AC.destination); s[2](o, AC.currentTime + .01); setTimeout(() => { try { o.disconnect(); } catch (e) { /* 已經斷開 */ } }, 4000); } catch (e) { /* 沒有聲音裝置 */ } };      // eslint-disable-line no-global-assign

// ================= 演出的鏡頭 =================
// film.start({ from: [x,y,z], to: [x,y,z], look: [x,y,z] 或 () => […], sec })：慢慢移過去。正在演的時候再 start 就是直接換鏡頭。
// 走路、出手、點畫面都不會打斷（敵人這時不出手）；只有新按下的 Esc、空白鍵，或右下角的「略過」才回到自己手上
let FM = null, skipB = null, style = false;
const css = () => { if (style) return; style = true; document.head.insertAdjacentHTML('beforeend', '<style>body.sz-on.wg-say #xhHint,body.wg-film #xhHint{visibility:hidden}#szSkip{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));z-index:40;min-width:64px;min-height:40px;border-radius:4px;border:1px solid rgba(232,210,160,.55);background:rgba(18,16,15,.62);color:#f3e6c8;font:500 14px "Noto Serif TC",serif;letter-spacing:.2em;cursor:pointer;display:none}body.wg-film #szSkip{display:block}.szArrow{position:fixed;left:0;top:0;z-index:13;pointer-events:none;display:none;margin:-22px 0 0 -40px;width:80px;text-align:center;font:700 13px "Noto Serif TC",serif;color:#ffe2a4;text-shadow:0 0 3px #000,0 1px 3px #000}.szArrow i{display:block;width:0;height:0;margin:0 auto 2px;border-left:11px solid transparent;border-right:11px solid transparent;border-bottom:18px solid #ffcf72;filter:drop-shadow(0 0 3px #000)}body.wg-film .szArrow{display:none!important}</style>'); };
const film = B.film = { get on() { return !!FM; }, skipped: false, skip() { if (FM) { FM.out = 1; film.skipped = true; } }, end() { if (!FM) return; FM = null; if (XX.cam) XX.cam.film = null; document.body.classList.remove('wg-film'); },
  start(o) { if (!XX.cam || XX.cam.film === undefined) return false; css(); if (!skipB) { skipB = document.createElement('button'); skipB.id = 'szSkip'; skipB.type = 'button'; skipB.textContent = '略過'; document.body.appendChild(skipB); skipB.addEventListener('pointerdown', e => e.stopPropagation()); skipB.addEventListener('click', e => { e.stopPropagation(); skipB.blur(); film.skip(); }); }
    const was = FM ? FM.k : 0; if (!FM) film.skipped = false; FM = { t: 0, k: was, o }; const L = typeof o.look === 'function' ? o.look() : o.look; XX.cam.film = { pos: o.from.slice(), look: L.slice(), k: was * was * (3 - 2 * was) }; document.body.classList.add('wg-film'); B.plays.film = (B.plays.film || 0) + 1; return true; } };
XX.reg('tick', function szFilm(dt) { const f = FM; if (!f) return; const q = XX.cam.film; if (!q || !MD.run || XX.player.dead) { film.end(); return; } f.t += dt; if (f.t > f.o.sec) f.out = 1; f.k = B.clamp(f.k + (f.out ? -dt / .9 : dt / 1.1), 0, 1); const u = B.sst(0, f.o.sec + 1, f.t), L = typeof f.o.look === 'function' ? f.o.look() : f.o.look; for (let i = 0; i < 3; i++) { q.pos[i] = B.lerp(f.o.from[i], f.o.to[i], u); q.look[i] = L[i]; } q.k = f.k * f.k * (3 - 2 * f.k); if (f.out && f.k <= 0) film.end(); });
addEventListener('keydown', e => { if (FM && FM.t > .8 && !e.repeat && (e.code === 'Escape' || e.code === 'Space')) film.skip(); }, { capture: true, passive: true });
XX.on('modiLeave', () => film.end());

XX.reg('tick', function szOn() { const s = MD.live, on = !!(MD.run && s && s.fl && (s.fl.dun.id === 'shuizhai' || s.fl.dun.id === 'bianhe')); if (on) css(); if (on !== document.body.classList.contains('sz-on')) document.body.classList.toggle('sz-on', on); });
XX.on('modiLeave', () => document.body.classList.remove('sz-on'));

// ================= 畫面外的東西：邊上一個箭頭。每一幀叫一次；不叫就收起來 =================
const arrows = new Map();
B.arrow = (key, x, y, z, text) => {
  if (typeof VP === 'undefined' || !VP) return false; css(); let a = arrows.get(key); if (!a) { const el = document.createElement('div'); el.className = 'szArrow'; el.innerHTML = '<i></i><span></span>'; document.body.appendChild(el); arrows.set(key, a = { el, t: 0 }); }
  const m = VP, w = m[3] * x + m[7] * y + m[11] * z + m[15], nx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / (Math.abs(w) || 1), ny = (m[1] * x + m[5] * y + m[9] * z + m[13]) / (Math.abs(w) || 1);
  if (w > .1 && Math.abs(nx) < .85 && Math.abs(ny) < .8) { a.el.style.display = 'none'; return false; }      // 看得見就不用箭頭
  const r = XX.canvasRect(); let dx = nx, dy = ny; if (w <= .1) { dy = -Math.abs(dy) - .6; } const l = hyp(dx, dy) || 1; dx /= l; dy /= l;
  const k = 1 / Math.max(Math.abs(dx) / .80, Math.abs(dy) / .62), px = r.left + (dx * k * .5 + .5) * r.width, py = r.top + (.5 - dy * k * .5) * r.height;
  a.el.style.display = 'block'; a.el.style.transform = 'translate(' + px.toFixed(0) + 'px,' + py.toFixed(0) + 'px)'; a.el.firstChild.style.transform = 'rotate(' + Math.atan2(dx, dy).toFixed(2) + 'rad)'; if (a.el.lastChild.textContent !== text) a.el.lastChild.textContent = text; a.t = XX.time; return true;
};
XX.reg('lateTick', function szArrows() { for (const a of arrows.values()) if (a.el.style.display !== 'none' && XX.time - a.t > .12) a.el.style.display = 'none'; });
XX.on('modiLeave', () => { for (const a of arrows.values()) a.el.style.display = 'none'; });

// ================= 會動的幾件東西（各是一件機關：看得見才畫） =================
const WOOD = [.30, .24, .18], DK = [.17, .13, .10], ROPE = [.44, .35, .22], IRON = [.34, .33, .34];
// 一包冬衣：靛青粗布、麻繩十字綁、露一角麻包（外觀那一份的 SZ.look.bale 有就用它的）
function bale(b, lod) { const L = XX.shuizhai && XX.shuizhai.look.bale; if (L) return L(b, lod, null); b.mat(M.CLOTH, [.17, .24, .42], 1).aux(0); b.box(0, 0, 0, .92, .56, .72, { ch: .17 }); b.mat(M.CLOTH, [.52, .46, .32], 1); b.box(.36, .38, .2, .26, .24, .34, { ch: .07 }); b.mat(M.CLOTH, ROPE, 1); b.box(-.18, -.01, 0, .06, .60, .76, {}); b.box(.2, -.01, 0, .06, .60, .76, {}); b.box(0, -.01, 0, .96, .60, .06, {}); b.lathe(0, .58, 0, [[.05, 0], [.075, .03], [.03, .07]], 6); }
function chainRing(b, lod) { b.mat(M.IRON, IRON, 1).aux(0); const n = lod ? 14 : 22; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = i / n * TAU + k * .14, a2 = a + TAU / n * .82, y = 1.25 + k * .2 + (i & 1) * .05, r = .52; b.beam([cos(a) * r, y, sin(a) * r], [cos(a2) * r, y + ((i & 1) ? -.04 : .04), sin(a2) * r], (i & 1) ? .13 : .06, (i & 1) ? .05 : .13); }
  for (let i = 0; i < 9; i++) { const u = i / 9, y = 1.25 * (1 - u) + .12, z = .55 + u * 1.2; b.beam([.08 * (i & 1), y, z], [.08 * (i & 1), y - .12, z + .12], (i & 1) ? .13 : .06, (i & 1) ? .05 : .13); }
  b.mat(M.IRON, [.45, .36, .2], 1); b.lathe(.0, .06, 1.95, [[.14, 0], [.17, .07], [.07, .13]], 10); }
function gapMesh(b, lod) { b.mat(M.DARK, [.008, .018, .026]).aux(0); b.box(0, .012, 0, 1.05, .012, 4.0, {}); b.mat(M.GLOW, [.07, .14, .2]); for (let i = 0; i < 4; i++) b.box((i & 1 ? .16 : -.2), .028, -1.4 + i * .92, .46 - .05 * i, .004, .035, {});
  b.mat(M.PLANK, [.42, .34, .25], 1).aux(0); for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { const z = -1.86 + i * .37 + (s > 0 ? .1 : 0), l = .16 + .2 * Math.abs(sin(i * 7.1 + s)); b.beam([s * .60, .05, z], [s * (.56 - l), .10 + .16 * Math.abs(sin(i * 3.3 + s * 2)), z + .06 * sin(i)], .20, .05); } }
function chestMesh(b, lod) { b.mat(M.WOOD, [.34, .18, .10], 1).aux(0); b.box(0, 0, 0, 1.0, .46, .62, { ch: .03 }); for (let i = 0; i < 5; i++) { const a = i / 5 * PI, c = (i + 1) / 5 * PI; b.face([-.5, .46 + sin(a) * .2, cos(a) * .31], [.5, .46 + sin(a) * .2, cos(a) * .31], [.5, .46 + sin(c) * .2, cos(c) * .31], [-.5, .46 + sin(c) * .2, cos(c) * .31]); } b.mat(M.BRONZE, [.78, .60, .26], 1); for (const x of [-.36, .36]) b.box(x, 0, 0, .07, .50, .65, {}); b.box(0, .34, .32, .13, .16, .03, { ch: .01 }); }
const mk = (o, q, build) => o.mover({ x: q[0], y: q[1], z: q[2], r: q[3] || 4, far: q[4] || 70, solid: false, build });
/** 這一層的幾件東西：每層蓋好時叫一次。回傳的物件用樓層座標移動：B.put(m, x, y, z, yaw)；m.hide 收起來 */
B.props = o => {
  const s = o.slot, P0 = s.szProps = { s, chain: [], bales: [], gap: null, chest: null };
  const posts = XX.shuizhai && XX.shuizhai.posts[o.F.f] || [];
  if (o.F.dun.id === 'shuizhai' && o.F.f === 2) { for (const p of posts) { const yaw = Math.atan2(-p.x, 40 - p.z); const m = mk(o, [p.x, 0, p.z, 3], chainRing); m.yaw = yaw; m.hide = true; P0.chain.push(m); } P0.gap = mk(o, [0, .02, 0, 3], gapMesh); P0.gap.hide = true; P0.punt = mk(o, [17, -1.17, 52.9, 3], (b, lod) => { if (B.smallBoat) B.smallBoat(b, lod); }); P0.punt.hide = true; P0.chest = mk(o, [4.5, 0, 47, 1.5], chestMesh); P0.chest.yaw = PI; P0.chest.hide = true; }
  for (let i = 0; i < 4; i++) { const m = mk(o, [0, -9, 0, 1.2], bale); m.hide = true; P0.bales.push(m); }
  return P0;
};
B.live = () => MD.live && MD.live.szProps || null;
B.put = (m, x, y, z, yaw) => { const s = MD.live; if (!m || !s) return; m.x = s.x + x; m.y = s.y + y; m.z = s.z + z; if (yaw != null) m.yaw = yaw; };
