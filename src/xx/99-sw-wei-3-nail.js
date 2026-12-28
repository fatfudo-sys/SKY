// 99-sw-wei-3-nail.js — 找一根看不見的釘，再親手拔出來。換掉 99-saga-1b-ext.js 的 nail（資料寫法照舊，見 docs/modules/wei.md）。
//   找：越近聲音越沉，腳邊的光圈越小越亮（關了聲音也找得到）。拔：畫面 #weiNail，三下都是「按住不放」：握緊、往左轉半圈、拔起。
//   滑鼠按、手指按、F／空白鍵、手把 A 都一樣；鬆手它就慢慢沉回去，不扣任何東西。做到第幾下記在 a.k，重新載入接著做。
(() => {
'use strict';
const XX = window.XX; if (!XX || !XX.saga || !XX.saga.kind) return;
const G = XX.saga, P = S.player, D = document, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, PI = Math.PI;
const toast = m => { try { XX.ui.toast(G.t(m)); } catch (e) { /* hud */ } };
const N = { ping: 0, d: 99 }, spot = st => { const o = st.o; if (typeof o.spot === 'string') return G.place(o.spot); const c = G.place(st.at), q = o.p || [3.4, -2.6], x = c.x + q[0], z = c.z + q[1]; return { x, z, y: XX.groundY(x, z, c.y + 3), up: c.up }; };

// ---- 聲音 ------------------------------------------------------------------------------------------------------------------------------
const ac = () => (S.sfx && typeof AC !== 'undefined' && AC && AC.state === 'running' ? AC : null);
function tone(f0, f1, v, d, type) { const A = ac(); if (!A) return; try { const t = A.currentTime, o = A.createOscillator(), g = A.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(A.destination); o.start(t); o.stop(t + d + .05); } catch (e) { /* audio */ } }
const ping = k => { tone(520 - 400 * k, 500 - 410 * k, .03 + .05 * k, .5); if (k > .6) tone(1900, 1860, .012 * k, .9); };
let hum = null; function drone(v, f) { const A = ac(); if (!A || v <= 0) { if (hum) { try { hum.g.gain.setTargetAtTime(.0001, hum.A.currentTime, .08); hum.o.stop(hum.A.currentTime + .5); hum.q.stop(hum.A.currentTime + .5); } catch (e) { /* audio */ } hum = null; } return; } try { if (!hum) { const o = A.createOscillator(), q = A.createOscillator(), g = A.createGain(); o.type = 'triangle'; q.type = 'sine'; g.gain.value = .0001; o.connect(g); q.connect(g); g.connect(A.destination); o.start(); q.start(); hum = { A, o, q, g }; } hum.o.frequency.setTargetAtTime(f, A.currentTime, .06); hum.q.frequency.setTargetAtTime(f * 7.02, A.currentTime, .06); hum.g.gain.setTargetAtTime(v, A.currentTime, .06); } catch (e) { /* audio */ } }

// =====================================================================================================
// 拔釘的畫面
// =====================================================================================================
const KAI = '"Kaiti TC","STKaiti","DFKai-SB","BiauKai","KaiTi","Noto Serif TC",serif', SERIF = '"Noto Serif TC","Songti TC","Source Han Serif TC","PMingLiU",serif';
const STEP = [{ n: '握緊', b: '按住', t: '兩手一起握，別讓它往下鑽', s: 1.5 }, { n: '往左轉半圈', b: '往左轉', t: '它在咬石頭。慢慢轉，別鬆手', s: 2.1 }, { n: '拔起', b: '拔起', t: '一口氣', s: 1.7 }];
const F = { on: false, i: 0, v: [0, 0, 0], key: false, ptr: false, pad: false, out: 0, t: 0, ph: 0, id: null, st: null, a: null, say: '', held: false, slip: 0 }; let R = null; const E = {};
const el = (t, c, x, p) => { const e = D.createElement(t); if (c) e.className = c; if (x != null) e.innerHTML = x; if (t === 'button') e.type = 'button'; if (p) p.appendChild(e); return e; };
function build() {
  el('style', null, `
#weiNail{position:fixed;inset:0;z-index:42;display:none;font-family:${SERIF};color:#e8f0f2;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;background:#0b1216}#weiNail.on{display:block}#weiNail canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#weiNail .tt{position:absolute;left:0;right:0;top:calc(22px + env(safe-area-inset-top));text-align:center;pointer-events:none;text-shadow:0 1px 4px #04090c,0 0 14px rgba(4,9,12,.9)}#weiNail .tt b{display:block;font:400 31px/1.25 ${KAI};letter-spacing:.16em}#weiNail .tt span{font-size:16px;color:#b8c8cc}
#weiNail .ln{position:absolute;left:24px;right:24px;bottom:calc(150px + env(safe-area-inset-bottom));text-align:center;font-size:19px;line-height:1.7;pointer-events:none;text-shadow:0 1px 4px #04090c,0 0 14px rgba(4,9,12,.95);min-height:1.7em}
#weiNail .hb{position:absolute;left:0;right:0;bottom:calc(30px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:11px}#weiNail .st{display:flex;gap:8px}#weiNail .st i{width:66px;height:6px;border-radius:3px;background:rgba(190,210,214,.22);overflow:hidden}#weiNail .st i u{display:block;height:100%;width:0;background:#e2b765}
#weiNail .hold{min-width:216px;height:62px;padding:0 28px;font:400 24px/1 ${KAI};letter-spacing:.2em;text-indent:.2em;color:#fff3da;background:linear-gradient(180deg,#3d5a62,#22363d);border:1px solid #9cc0c8;border-radius:32px;box-shadow:0 6px 20px rgba(0,6,10,.6),inset 0 0 0 2px rgba(190,226,232,.18);cursor:pointer;touch-action:none;transition:transform .08s,filter .12s}#weiNail .hold.dn{transform:scale(.95);filter:brightness(1.4)}#weiNail .hold:focus-visible{outline:3px solid #f0d790;outline-offset:2px}
#weiNail .hold small{display:inline-block;margin-left:10px;padding:3px 8px;font:600 13px/1.2 ${SERIF};letter-spacing:0;text-indent:0;color:#14242a;background:#d8e6e8;border-radius:4px;vertical-align:3px}#weiNail .hold small:empty,body.touch:not(.xp-pad) #weiNail .hold small{display:none}#weiNail .hold svg{height:22px;width:auto}
#weiNail .qt{position:absolute;right:calc(16px + env(safe-area-inset-right));top:calc(16px + env(safe-area-inset-top));min-width:64px;min-height:44px;color:#c8d8dc;font:600 15px/1 ${SERIF};background:rgba(14,26,32,.6);border:1px solid rgba(156,192,200,.5);border-radius:22px;cursor:pointer}
body.wei-nail :is(#xh,#xhMid,#vpad,#tgRet,#xpPrompt,#xhPrompt,#mjBar,#xhHint,#weiGo){opacity:0!important;pointer-events:none!important}
@media (max-height:480px){#weiNail .tt{top:8px}#weiNail .tt b{font-size:22px}#weiNail .tt span{font-size:14px}#weiNail .ln{bottom:92px;font-size:16px}#weiNail .hb{bottom:calc(10px + env(safe-area-inset-bottom));gap:6px}#weiNail .hold{height:52px;font-size:21px}}
`, D.head);
  R = el('div'); R.id = 'weiNail'; R.setAttribute('role', 'dialog'); R.setAttribute('aria-label', '拔釘'); E.c = el('canvas', null, null, R); E.tt = el('div', 'tt', '<b></b><span></span>', R); E.ln = el('div', 'ln', null, R); const hb = el('div', 'hb', null, R); E.st = el('div', 'st', '<i><u></u></i><i><u></u></i><i><u></u></i>', hb); E.h = el('button', 'hold', '<span></span><small></small>', hb); E.q = el('button', 'qt', '鬆手', R); D.body.appendChild(R);
  const dn = v => e => { if (!F.on) return; if (e.target.closest && e.target.closest('.qt')) return; if (F.out) { if (!v && F.out > .8) done(); return; } e.preventDefault(); F.ptr = v; };
  R.addEventListener('pointerdown', dn(true)); R.addEventListener('pointerup', dn(false)); for (const n of ['pointercancel', 'pointerleave']) R.addEventListener(n, () => { F.ptr = false; }); R.addEventListener('contextmenu', e => e.preventDefault()); E.q.addEventListener('click', e => { e.stopPropagation(); if (F.out) done(); else quit(); });
}
const KEY = /^(Space|KeyF|Enter|KeyE)$/, LEFT = /^(KeyA|ArrowLeft)$/, UP = /^(KeyW|ArrowUp)$/, isK = c => KEY.test(c) || F.i === 1 && LEFT.test(c) || F.i === 2 && UP.test(c);
addEventListener('keydown', e => { if (!F.on) return; if (/^F\d+$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'Escape') { if (F.out) done(); else quit(); return; } if (F.out) { if (!e.repeat && F.out > .8 && KEY.test(e.code)) done(); return; } if (isK(e.code)) F.key = true; }, true);
addEventListener('keyup', e => { if (!F.on) return; if (KEY.test(e.code) || LEFT.test(e.code) || UP.test(e.code)) F.key = false; e.stopImmediatePropagation(); }, true); addEventListener('blur', () => { F.key = F.ptr = false; });
function face() {
  const s = STEP[Math.min(F.i, 2)], p = D.body.classList.contains('xp-pad'); F.pd = p; E.tt.firstChild.textContent = F.out ? F.st.o.name2 || '絕音釘' : s.n; E.tt.lastChild.textContent = F.out ? '' : s.t; E.h.querySelector('span').textContent = F.out ? '收好' : s.b; E.h.querySelector('small').innerHTML = p && XX.pad && XX.pad.glyph ? XX.pad.glyph(XX.pad.settings.swap ? 1 : 0) : 'F'; E.ln.textContent = G.t(F.say || ''); E.st.style.visibility = F.out ? 'hidden' : ''; E.q.style.display = F.out ? 'none' : '';
}
function open(id, st, a) {
  if (F.on) return false; if (!R) build(); if (XX.state === 'play') XX.setState('menu'); if (XX.state !== 'menu') return false; const k = clamp(a.k | 0, 0, 2); Object.assign(F, { on: true, id, st, a, i: k, v: [k > 0 ? 1 : 0, k > 1 ? 1 : 0, 0], key: false, ptr: false, pad: false, out: 0, t: 0, ph: 0, say: k ? (st.o.say || [])[k - 1] : st.o.touch || '', held: false, slip: 0, wait: k ? 0 : .25 });
  R.classList.add('on'); D.body.classList.add('wei-nail'); face(); paint(); return true;
}
function end() { if (!F.on) return; F.on = false; R.classList.remove('on'); D.body.classList.remove('wei-nail'); drone(0); const x = D.activeElement; if (x && R.contains(x)) x.blur(); if (XX.state === 'menu') XX.setState('play'); }
const quit = () => { end(); toast('手一鬆，它又沉下去了。'); }, done = () => { const { id, st } = F; end(); G.finish(id, st); };
XX.on('state', s => { if (F.on && s !== 'menu') { F.on = false; R.classList.remove('on'); D.body.classList.remove('wei-nail'); drone(0); } }); XX.on('playerDead', () => { if (F.on) end(); });
function run(dt) {
  F.ph += dt; if (F.pd !== D.body.classList.contains('xp-pad')) face(); if (F.out) { F.out += dt; drone(0); paint(); return; }
  if (F.wait > 0) { F.wait -= dt; paint(); return; }
  const on = !!(F.key || F.ptr || F.pad), s = STEP[F.i], v0 = F.v[F.i]; E.h.classList.toggle('dn', on); F.held = on; if (on) F.v[F.i] = Math.min(1, v0 + dt / s.s); else F.v[F.i] = Math.max(0, v0 - dt / (s.s * 1.5));
  if (!on && v0 > .25 && !F.slip) { F.slip = 1; } if (on) F.slip = 0; drone(on ? .03 + .03 * F.v[F.i] : .012, on ? [74, 92, 118][F.i] + 30 * F.v[F.i] : 62); [...E.st.children].forEach((e, i) => { e.firstChild.style.width = Math.round((i < F.i ? 1 : i === F.i ? F.v[i] : 0) * 100) + '%'; });
  if (F.v[F.i] >= 1) { const t = (F.st.o.say || [])[F.i]; F.i++; F.a.k = Math.min(F.i, 2); G.save(); if (t) F.say = t; F.key = F.ptr = F.pad = false; F.wait = .5; tone([140, 190, 880][F.i - 1], [70, 90, 220][F.i - 1], .09, .5, 'triangle'); if (F.i > 2) { F.i = 2; F.out = .001; tone(2400, 2300, .03, 1.6); } face(); }
  paint();
}
// ---- 畫：石蓋板下的水口、釘、冷氣。釘頭正對著人，羽毛朝上 ----
const RN = (() => { let s = 91; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), SPK = Array.from({ length: 70 }, () => [RN(), RN(), RN(), RN()]);
function nailPath(g, L, tw, glow) {      // 原點在釘身中點；往下是尖，往上是尾。tw＝轉到哪裡
  const c = Math.cos(tw), w = L * .036; const q = g.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, '#4a3214'); q.addColorStop(.3, '#94702c'); q.addColorStop(.45, '#d2ad62'); q.addColorStop(.7, '#6c4b1a'); q.addColorStop(1, '#3a260e');
  for (const f of [-1, 1]) for (let i = 0; i < 6; i++) { const y = -L * (.10 + i * .064), s = f * c, l = L * (.115 - i * .008), front = Math.sin(tw) * f; g.save(); g.globalAlpha *= .75 + .25 * Math.abs(c); g.fillStyle = front > 0 ? '#94692a' : '#644416'; g.beginPath(); g.moveTo(s * w * .6, y); g.quadraticCurveTo(s * l * .8, y + L * .012, s * l, y + L * .075); g.quadraticCurveTo(s * l * .5, y + L * .045, s * w * .5, y + L * .030); g.closePath(); g.fill(); g.strokeStyle = '#2e1e0a'; g.lineWidth = 1; g.stroke(); g.restore(); }
  g.fillStyle = q; g.beginPath(); g.moveTo(-w * .8, -L * .5); g.lineTo(w * .8, -L * .5); g.lineTo(w, L * .22); g.lineTo(0, L * .5); g.lineTo(-w, L * .22); g.closePath(); g.fill(); g.strokeStyle = '#2e1e0a'; g.lineWidth = 1.2; g.stroke();
  g.strokeStyle = 'rgba(60,38,12,.75)'; g.lineWidth = 1; for (let i = 0; i < 9; i++) { const y = -L * .06 + i * L * .033, o = ((i * .7 + tw / PI * 2) % 2) - 1; g.beginPath(); g.moveTo(o * w * .7, y); g.lineTo(o * w * .7 + w * .3, y + L * .018); g.stroke(); }
  g.fillStyle = '#b48c40'; g.beginPath(); g.ellipse(0, -L * .5, w * 1.7, w * .7, 0, 0, 7); g.fill(); g.stroke(); if (glow) { g.globalCompositeOperation = 'lighter'; const r = g.createRadialGradient(0, 0, 0, 0, 0, L * .7); r.addColorStop(0, `rgba(255,214,130,${.28 * glow})`); r.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = r; g.fillRect(-L, -L, L * 2, L * 2); g.globalCompositeOperation = 'source-over'; }
}
function paint() {
  const c = E.c, r = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (!W) return; if (c.width !== Math.round(W * r) || c.height !== Math.round(H * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); } const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0);
  const m = Math.min(W, H * 1.15), cx = W / 2, cy = H * .47, L = m * .40, [a, b, u] = F.v, t = F.ph, sh = F.held ? (1.4 + a * 1.2) * Math.sin(t * 57) : 0; let q = g.createRadialGradient(cx, cy, m * .05, cx, cy, Math.max(W, H) * .75); q.addColorStop(0, '#24404a'); q.addColorStop(.45, '#13252d'); q.addColorStop(1, '#070d11'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  // 石板：兩塊，中間一道水口
  for (const s of [-1, 1]) { g.save(); g.translate(cx, cy + m * .10); g.beginPath(); g.moveTo(s * m * .105, -m * .05); g.lineTo(s * m * .95, -m * .13); g.lineTo(s * m * 1.2, m * .34); g.lineTo(s * m * .16, m * .30); g.closePath(); q = g.createLinearGradient(0, -m * .1, 0, m * .34); q.addColorStop(0, '#55646a'); q.addColorStop(1, '#263238'); g.fillStyle = q; g.fill(); g.strokeStyle = '#0c1418'; g.lineWidth = 3; g.stroke(); g.clip(); for (let i = 0; i < 26; i++) { const k = SPK[i]; g.fillStyle = `rgba(${k[2] > .5 ? '150,170,174' : '16,26,30'},.10)`; g.beginPath(); g.ellipse(s * m * (.14 + k[0] * .9), -m * .1 + k[1] * m * .42, m * .006 * (1 + k[2] * 3), m * .004 * (1 + k[3] * 2), k[3] * .4, 0, 7); g.fill(); } g.restore(); }
  // 水口裡的光
  g.save(); g.beginPath(); g.ellipse(cx, cy + m * .17, m * .125, m * .20, 0, 0, 7); g.clip(); g.fillStyle = '#061017'; g.fillRect(cx - m * .2, cy - m * .1, m * .4, m * .5); for (let i = 0; i < 7; i++) { const y = cy + m * (.0 + i * .055), s = Math.sin(t * 1.7 + i * 1.3) * m * .012; g.strokeStyle = `rgba(150,210,222,${.10 + .05 * Math.sin(t * 2 + i)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - m * .1 + s, y); g.quadraticCurveTo(cx + s, y + m * .012, cx + m * .1 + s, y); g.stroke(); } g.restore();
  // 一圈一圈的聲音：越靠近拔出來越少
  if (!F.out) for (let i = 0; i < 4; i++) { const k = (t * .55 + i / 4) % 1, al = (1 - k) * (.34 - .09 * F.i); g.strokeStyle = `rgba(150,200,214,${Math.max(0, al)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy + m * .08, m * (.10 + k * .42), m * (.05 + k * .21), 0, 0, 7); g.stroke(); }
  // 釘
  const lift = F.out ? 1 : u, y = cy + L * .16 - lift * L * .50 - (F.out ? Math.min(1, F.out * 1.4) * -m * .05 : 0), shown = F.out ? 1 : .52 + lift * .5; g.save(); if (!F.out) { g.beginPath(); g.rect(0, 0, W, cy + m * .13 + (1 - shown) * 0); g.clip(); } g.translate(cx + sh, y); g.rotate(F.out ? -.5 * Math.min(1, F.out * 1.4) : 0); nailPath(g, L, F.out ? .35 + Math.sin(t) * .15 : .25 + b * PI, F.out ? Math.min(1, F.out) : .25 + .4 * u); g.restore();
  if (!F.out) { g.fillStyle = 'rgba(8,18,24,.55)'; g.beginPath(); g.ellipse(cx, cy + m * .135, m * .075, m * .022, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(170,220,230,.4)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(cx, cy + m * .13, m * (.05 + .01 * Math.sin(t * 9)), m * .014, 0, 0, 7); g.stroke(); }
  if (F.i === 1 && !F.out) { const R0 = L * .34, y0 = y - L * .30; g.strokeStyle = 'rgba(226,183,101,.28)'; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, y0, R0, R0 * .34, 0, 0, PI); g.stroke(); g.strokeStyle = '#e8c070'; g.beginPath(); g.ellipse(cx, y0, R0, R0 * .34, 0, 0, PI * b); g.stroke(); const A = PI * Math.max(.02, b), ax = cx + Math.cos(A) * R0, ay = y0 + Math.sin(A) * R0 * .34; g.fillStyle = '#e8c070'; g.beginPath(); g.arc(ax, ay, 7, 0, 7); g.fill(); }
  if (F.i === 2 && !F.out) { g.strokeStyle = 'rgba(226,183,101,.5)'; g.lineWidth = 3; for (const s of [-1, 1]) { const x = cx + s * L * .30, yy = cy + Math.sin(t * 4) * 4; g.beginPath(); g.moveTo(x, yy + 22); g.lineTo(x, yy - 18); g.moveTo(x - 8, yy - 8); g.lineTo(x, yy - 18); g.lineTo(x + 8, yy - 8); g.stroke(); } }
  // 冷氣：握著的時候往手上爬
  const n = F.out ? 14 : F.held ? 46 : 26; for (let i = 0; i < n; i++) { const k = SPK[i], p = (k[0] + t * (.12 + k[1] * .16)) % 1, x = cx + (k[2] - .5) * m * (.16 + p * .3) + Math.sin(t + i) * 6, yy = cy + m * .14 - p * m * .34; g.fillStyle = `rgba(190,226,236,${(1 - p) * .20})`; g.beginPath(); g.arc(x, yy, m * (.008 + p * .022), 0, 7); g.fill(); }
}

// =====================================================================================================
// 登記
// =====================================================================================================
G.kind('nail', {
  nodes: (id, st, a) => (F.on ? [] : [{ key: 'n', p: spot(st), r: 2.2, glow: N.d < 6 ? 1 : 0, label: (a.k ? '再伸手進去' : '伸手進去') + (st.o.name ? '・' + st.o.name : ''), act: () => { setTimeout(() => open(id, st, a), 60); return null; } }]),
  start: (id, st) => { N.ping = 0; if (st.o.hear) toast(st.o.hear); }, stop: () => { N.d = 99; if (F.on) end(); },
  tick(dt, id, st) {
    const p = spot(st), d = N.d = hyp(P.x - p.x, P.z - p.z), k = clamp(1 - d / 18, 0, 1); if (F.on || XX.interior && XX.interior.active) return;
    if (k > 0 && (N.ping -= dt) <= 0) { N.ping = 1.3 - .7 * k; ping(k); try { XX.fx.ring({ x: P.x, y: P.y + .08, z: P.z, r: 3.4 - 2.4 * k, element: k > .8 ? 'fire' : 'holy_zen', dur: .7, a: .25 + .6 * k }); } catch (e) { /* fx */ } }
  },
  target: (id, st) => { const p = G.place(st.at); return hyp(P.x - p.x, P.z - p.z) > 13 ? p : null; },      // 到了附近就不指了，自己聽
  line: (id, st, a) => (N.d < 18 ? '　' + (N.d < 2.4 ? '就在這塊石板底下' : N.d < 6 ? '聲音很沉，很近了' : N.d < 11 ? '聲音變沉了' : '聽得見一點聲音') : a.k ? '（它還在那裡）' : ''), busy: () => F.on
});
XX.reg('lateTick', Object.assign(function weiNailTick(dt, raw) { if (F.on) run(Math.min(.1, raw || dt || .016)); }, { label: 'weiNailTick' }));
XX.weiNail = { open, end, back: () => { if (F.out) done(); else quit(); }, pad(q) { if (F.out) { if (F.out > .8 && (q.dn(q.ok()) || q.dn(q.no()))) done(); return; } F.pad = !!q.B[q.ok()]; if (q.dn(q.no()) || q.dn(9)) quit(); }, get state() { return F; }, run, near: () => N.d };
})();
