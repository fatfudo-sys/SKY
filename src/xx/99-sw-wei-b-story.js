// 99-sw-wei-b-story.js — 4.5–4.13 的演出：旁邊站著的人、正午那一幕、三場打不完的仗的掛勾、船隊前走一圈、圍山期間山上五個人的一句話。
//   字句多半在 99-saga-4c-ch4.js；這裡只放程式。步驟上多認得幾個欄位：
//   folk [[名字, 'w:x,z', 面向, 姿勢]…] 旁邊站著的人（只在這一步）· bgm null 安靜｜false 照地方 · clear [[x, z, 半徑]…] 野獸讓開 · empty [[x, z, 半徑]…] 路人讓開（只在 run 跑起來以後）
(() => {
'use strict';
const XX = window.XX, W = XX && XX.wei, G = XX && XX.saga; if (!W || !G || !G.kind) return;
const I = G._int, P = S.player, KIT = XX.qzKit, hyp = Math.hypot, PI = Math.PI, tryq = (f, d) => { try { return f(); } catch (e) { return d; } }, toast = m => tryq(() => XX.ui.toast(G.t(m))), arr = t => (Array.isArray(t) ? t : [t]), gy = (x, z, y) => XX.groundY(x, z, (y == null ? P.y : y) + 3);
const ST = W.story = { figs: {} }; W.allies = G.weiAllies; W.settle = G.weiSettle;      // 十件小事（99-saga-5c-wei-side.js）

// ---- 畫面上慢慢出現的一句話。跟別的步驟共用同一張字條，只清掉自己寫的 ----
//      late：等橫幅收起來、安靜了半秒才出現（做完一回的那一句）
let capT = 0, lateQ = null; const cap = W.cap = (t, sec, late) => { if (late) { lateQ = { t, sec, w: 0, n: 0 }; return; } XX.weiSay(G.t(t)); capT = sec || 4; };
function lateTick(dt) { const q = lateQ; if (!q) return; q.n += dt; const b = document.querySelector('#xhBanner'), busy = q.n < .8 || b && b.className || XX.state !== 'play' || XX.ui.talkOpen && XX.ui.talkOpen(); q.w = busy ? 0 : q.w + dt; if (q.n > 30) lateQ = null; else if (q.w > .5) { lateQ = null; cap(q.t, q.sec); } }
// 傅雲深在封山這幾回：摘了首席的玉牌，穿執法峰的深青短袍，一把素鐵劍。同一張臉，另登記一身衣服
const FU = '傅雲深・執法峰'; tryq(() => XX.figKit.addSecond(FU, 'm', 1.85, 'M4 M1', 'topknot', 'J', '23403E 2A3436 CFCDC2 35504C 1E2A2C 5E6E68 1A2220 4A3C30', { iris: '5A4A70', bone: { jaw: .92, chin: 1.0, nose: 1.02, fat: -.35 }, w: 'jian', scab: 'd' })); W.wears = n => (n === '傅雲深' && XX.figKit.LOOKS[FU] ? FU : null);

// =====================================================================================================
// 1. 這一步旁邊站著的人、音樂、讓開的人與野獸
// =====================================================================================================
let on = null, mood = 0, slow = 0; const FG = ST.figs, off = () => { for (const k in FG) { I.rmFig(FG[k]); delete FG[k]; } on = null; };
const mates = n => G.mates.some(m => m.name === n);
function stage() {
  let id = null, st = null; for (const q of G.actives()) { const s = G.step(q); if (s && s.folk) { id = q; st = s; break; } } if (st !== on) { off(); on = st; } if (!st) return;
  st.folk.forEach(([n0, at, yaw, pose, look], i) => { const n = G.t(n0), k = i + n, p = G.place(at), near = hyp(P.x - p.x, P.z - p.z) < 95 && Math.abs(P.y - p.y) < 60 && !(XX.interior && XX.interior.active), dup = mates(n) || G.nodes.some(q => q.npc === n && q.fig); if (near && !dup && !FG[k]) { const f = FG[k] = I.mkFig(n, { x: p.x, y: p.y, z: p.z, yaw: yaw || 0 }, Object.assign({ pose: pose || 'idle' }, look ? { look } : null)); f.wei = 1; } else if ((!near || dup) && FG[k]) { I.rmFig(FG[k]); delete FG[k]; } });
}
const figOf = n => { for (const k in FG) if (FG[k].name === n) return FG[k]; return null; };
function music() { const st = W.on && W.id && G.raw(W.id), room = XX.interior && XX.interior.active, k = !W.on || !st || room || st.bgm === false ? 0 : st.bgm === null ? 1 : 2; if (k === mood) return; mood = k; if (!W.on) return; tryq(() => (k === 0 ? XX.bgm.release('wei') : XX.bgm.hold('wei', k === 1 ? null : 'demon'))); }
XX.on('weiEnter', () => { mood = 2; music(); }); XX.on('weiLeave', () => { mood = 0; });
// 跑過的那條街先沒有路人；數人的樹下先沒有野獸
let hidA = []; const back = () => { for (const a of hidA) delete a.fk; hidA = []; };
// 這一步要安靜的地方：正在跟主角打的不收走；同一區先不補新的，才不會一冒出來就不見
const hush = {}; const calmZone = z => { for (const id of G.actives()) { const s = G.step(id); if (s && s.clear && s.clear.some(c => hyp(c[0] - P.x, c[1] - P.z) < 140 && hyp(c[0] - z.x, c[1] - z.z) < z.r + c[2])) return true; } return false; };
function hushZones() { const ZP = XX.enemySys && XX.enemySys.zonePop; if (!ZP) return; for (const id of G.actives()) { const s = G.step(id); if (!s || !s.clear) continue; for (const z of XX.world.zones || []) { const p = ZP[z.id]; if (!p || hush[z.id] || z.r == null || !s.clear.some(c => hyp(c[0] - z.x, c[1] - z.z) < z.r + c[2])) continue; hush[z.id] = 1; const s0 = p.suppress; p.suppress = () => calmZone(z) || !!(s0 && s0()); } } }
function room() {
  hushZones();
  const r = G.run, st = r && r.k === 'ext' && r.st, L = st && st.empty, A = XX.qzLife && XX.qzLife.agents, O = XX.qingming && XX.qingming.O; if (!L && hidA.length) back();
  if (L && A && O && !hidA.length) for (const a of A) { const x = a.X, z = a.Z; if (a.fk == null && L.some(c => hyp(x - c[0], z - c[1]) < c[2])) { a.fk = 0; hidA.push(a); } }
  for (const id of G.actives()) { const s = G.step(id); if (s && s.clear) for (const c of s.clear) if (hyp(P.x - c[0], P.z - c[1]) < 90) for (const e of (XX.enemies || []).slice()) if (e.alive && !e.aggro && !e.saga && !e.boss && !e.wb && !e.rd && !e.dummy && hyp(e.x - c[0], e.z - c[1]) < c[2]) tryq(() => XX.enemySys.remove(e)); }
}

// =====================================================================================================
// 2. noon：天在中午黑下來。不換鏡頭、不鎖人；等不及可以往下
// =====================================================================================================
const N = { on: false, t: 0, i: 0 };
const noonEnd = () => { if (!N.on) return; N.on = false; XX.weiSay(''); capT = 0; };
G.kind('noon', {
  nodes: (id, st) => (N.on ? N.t > 1.5 ? [{ key: 'skip', p: { x: P.x, y: P.y, z: P.z }, r: 14, glow: 0, quiet: true, label: '往下', act: () => { W.sky(1, 1); noonEnd(); G.finish(id, st); return null; } }] : [] : [{ key: 'up', p: G.place(st.at), r: 6, label: '抬頭', act: () => { begin(st); return null; } }]),
  tick(dt, id, st) {
    const p = G.place(st.at); if (!N.on) { if (W.on && hyp(P.x - p.x, P.z - p.z) < 14 && Math.abs(P.y - p.y) < 6 && (N.w = (N.w || 0) + dt) > .8) begin(st); return; }
    const L = st.o.lines; N.t += dt; while (N.i < L.length && N.t >= L[N.i][0]) { XX.weiSay(G.t(L[N.i][1])); N.i++; } if (N.t > (st.o.sec || 8)) { noonEnd(); G.finish(id, st); }
  },
  stop: noonEnd, busy: () => N.on, rt: N
});
function begin(st) { N.on = true; N.t = 0; N.i = 0; N.w = 0; W.blackout(); I.rebuild(); }

// =====================================================================================================
// 3. say：一個地方，幾句話。o { name, label, say:[頁…]|fn, go }　　fleet：一圈人，先後隨意。o.list [{ who, at, say, eff }]，走過的記在 a.v
// =====================================================================================================
G.kind('say', { nodes: (id, st) => [{ key: 'say', p: G.place(st.at), r: st.o.r || 3.4, label: st.o.label || '看看', act: () => G.pages(st.o.name, arr(typeof st.o.say === 'function' ? st.o.say(G.state.fl, G.state) : st.o.say), [{ label: st.o.go || '……', pri: true, act: () => { G.finish(id, st); return null; } }]) }] });
G.kind('fleet', {
  nodes(id, st, a) {
    const v = a.v || (a.v = []); return st.o.list.map((q, i) => v.indexOf(i) >= 0 ? { key: 'f' + i, npc: q.who + '@=' + q.at, quiet: true, label: q.who, act: () => G.pages(q.who, [(typeof q.bye === 'function' ? q.bye() : q.bye) || '「天亮就走。」'], [{ label: '……', leave: true, act: () => null }]) }
      : { key: 'f' + i, npc: q.who + '@=' + q.at, label: q.who, act: () => G.pages(q.who, arr(typeof q.say === 'function' ? q.say(G.state.fl) : q.say), [{ label: q.go || '……', pri: true, act: () => { if (v.indexOf(i) < 0) { v.push(i); if (q.eff) G.apply(q.eff); G.save(); } if (v.length >= st.o.list.length) G.finish(id, st); else I.rebuild(); return null; } }]) });
  },
  line: (id, st, a) => '（' + (a.v || []).length + '/' + st.o.list.length + '）',
  win(id, st, a) { st.o.list.forEach((q, i) => { if ((a.v || []).indexOf(i) < 0 && q.eff) G.apply(q.eff); }); }
});

// =====================================================================================================
// 4. 三場仗
// =====================================================================================================
//    倒下兩次以後會好打一點：a.x.f 記這一步倒下幾次（W.falls）。撐時間的，用沒有被頓幀放慢的時間（real）
const falls = W.falls = F => { const a = G.state.on[F.q]; return (a && a.x && a.x.f) | 0; }, fell = F => { const a = G.state.on[F.q]; if (a && XX.player.dead) { a.x = a.x || {}; a.x.f = (a.x.f | 0) + 1; G.save(); } }, real = (F, dt) => { const d = (XX.rawDt || dt) - dt; if (d > 0) F.t += Math.min(d, .1); };
const ease = (F, L) => { const k = L[Math.min(L.length - 1, falls(F))]; if (k < 1) for (const e of F.foes) if (e.alive && !e.eased) { e.eased = 1; e.hp = e.hpMax * k; } };
const ring = (x, y, z, r, el, d, a) => tryq(() => XX.fx.ring({ x, y: y + .08, z, r, element: el, dur: d || .8, a: a || .8 }));
// ---- 4.6 山門第一階：第二、三、五波，雲嵐在地上點一滴墨。站進去就沒事；站在外面，箭會擦到，但不會因此倒下 ----
const SOFT = [1, 1, .75, .6], SMOKE = [25, 25, 12, 6]; W.smokeAt = n => SMOKE[Math.min(3, n | 0)];      // 倒下 0、1、2、3 次以後：敵人剩幾成氣血、幾息之後能放煙
const INK = { at: [[-5, -58.5], [0, -57], [5, -58.5]], R: 2.3, wave: { 2: 0, 3: 1, 5: 2 }, wait: 2.4, k: .12, min: .15, say: ['「第一滴墨。站進來。」', '「第二滴。」', '「最後一滴。」'] };
const inkB = b => { const M = KIT.M; b.mat(M.DARK, [.015, .016, .022]); b.lathe(0, 0, 0, [[INK.R, 0], [INK.R * .985, .014], [0, .018]], 40); b.mat(M.DARK, [.015, .016, .022]); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = INK.R + .12 + (i * 37 % 10) * .05, r = .05 + (i * 13 % 7) * .018; b.push(Math.cos(a) * d, 0, Math.sin(a) * d); b.lathe(0, 0, 0, [[r, 0], [r * .9, .010], [0, .012]], 9); b.pop(); } };
G.hooks.wei6 = {
  start(F) { F.ink = null; F.rain = []; },
  wave(F, n) { if (n === 2) toast('骨頭做的東西，脖子上有一圈縫。打那裡。'); if (n === 4) toast('「他遮著天，」傅雲深說，「我們守住他腳底下這條路。」'); const i = INK.wave[n]; if (i == null) return; this.wash(F); const [x, z] = INK.at[i], y = gy(x, z, 150); F.ink = { i, x, y, z, t: 0, hit: false, m: W.thing({ x, y: y + .012, z, r: 3, far: 60, noSh: true }, inkB) }; cap(INK.say[i], 2.6); const f = figOf('雲嵐真人'); if (f) { f.state = 'windup'; f.stT = 0; f.windDur = 1.2; f.cur = { anim: 'cast' }; } W.snd('low'); },
  tick(F, dt) {
    ease(F, SOFT); const k = F.ink; if (!k) return; k.t += dt; if (!k.hit) { if ((k.r = (k.r || 0) - dt) <= 0) { k.r = .6; ring(k.x, k.y, k.z, INK.R, 'water', .8, 1); } for (const m of G.mates) { const d = hyp(m.x - k.x, m.z - k.z); if (d > INK.R - .7) { const s = Math.min(d - INK.R + .7, 9 * dt); m.x += (k.x - m.x) / d * s; m.z += (k.z - m.z) / d * s; } } }
    if (!k.shot && k.t > INK.wait - .35) { k.shot = 1; W.snd('arrow'); const n = [7, 9, 12, 16, 20][W.q()]; for (let i = 0; i < n; i++) { const a = i * 2.4, d = 1 + 6.6 * Math.sqrt((i + .5) / n), x = Math.cos(a) * d, z = -56.5 + Math.sin(a) * d * .95; tryq(() => XX.fx.beam({ x0: x - 3, y0: 172, z0: z - 9, x1: x, y1: 150.1, z1: z, w: .16, element: 'fire', style: 0, sweep: .2, delay: i * .012, dur: .5, a: 1.1 })); } }
    if (!k.hit && k.t > INK.wait) {
      k.hit = true; const L = XX.player, safe = hyp(P.x - k.x, P.z - k.z) < INK.R + .25 && P.y - k.y < 4, inn = safe || hyp(P.x, P.z + 56.5) > 11 || L.dead; F.rain.push(inn ? 1 : 0); W.snd('hit'); if (safe) ring(k.x, k.y, k.z, INK.R + .3, 'holy_zen', .6, 1);
      if (!inn) { const lo = L.hpMax * INK.min; if (L.hp > lo) L.hp = Math.max(lo, L.hp - L.hpMax * INK.k * (falls(F) > 1 ? .5 : 1)); tryq(() => { HIT.shake = Math.max(HIT.shake || 0, .35); }); tryq(() => XX.fx.burst(P.x, P.y + 1.2, P.z, 1.4, 'fire', .7)); toast('箭從天上來，擦過你的肩膀。'); }
    }
    if (k.t > INK.wait + .8 && k.m) k.m = W.unthing(k.m); if (k.i === 2 && !k.told && k.t > INK.wait + 1.6) { k.told = 1; cap('雲嵐把袖子放下來，蓋住了手。', 4); } if (k.t > INK.wait + 2.4) F.ink = null;
  },
  wash(F) { if (F.ink && F.ink.m) F.ink.m = W.unthing(F.ink.m); F.ink = null; },
  end(F, st, ok) { this.wash(F); if (!ok) fell(F); }
};
// ---- 4.7 巡山隊長：不用打完。倒了一個，或撐過二十五息，就能放煙走 ----
let LMP = null; const bone = F => { if (!LMP && KIT.lamp) LMP = [KIT.lamp({ x: 0, y: 0, z: 0, R: 10, k: 0, h: .3, c: [1, .56, .30], ck: 0 }), KIT.lamp({ x: 0, y: 0, z: 0, R: 9, k: 0, h: .3, c: [1, .50, .26], ck: 0 })]; if (LMP) LMP.forEach((l, i) => { const e = F && F.cap && F.cap[i ? F.cap.length - 1 : 0]; l.k = e && e.alive ? 1.25 : 0; if (l.k) { l.x = e.x + Math.sin(e.yaw + .7) * .6; l.z = e.z + Math.cos(e.yaw + .7) * .6; l.y = e.y + 1.5; } }); };      // 巡山的人腰上的骨燈：天很黑，看得見他們從哪裡來
let SMK = null; const smokeOff = () => { if (SMK) { SMK(); SMK = null; } };
G.hooks.wei7 = {
  start(F) { F.smoke = 0; smokeOff(); },
  wave(F) { for (const e of F.foes) if (e.type === 'mz_blade') { e.name = '巡山隊長'; e.title = ''; } F.cap = F.foes.slice(); ease(F, SOFT); for (let i = 0; i < (W.r4().lit | 0); i++) { const e = I.mob('qz_blood_soldier', F, F.p - .4, { rank: 0, at: { x: -12 + (i ? 3 : -3), z: 216 } }); if (e) F.foes.push(e); } },
  tick(F, dt) {
    bone(F); real(F, dt); if (!F.smoke && (F.t > W.smokeAt(falls(F)) || F.cap && F.cap.some(e => !e.alive)) && F.foes.some(e => e.alive)) { F.smoke = 1; toast('煙還在懷裡。隨時可以走。'); F.it = { id: 'wei_smoke', x: P.x, y: null, z: P.z, r: 6, prio: 3, fight: true, label: '放煙，走', onInteract: () => { if (!G.fight || G.fight !== F) return; F.gone = 1; for (let i = 0; i < 7; i++) tryq(() => XX.fx.burst(P.x + Math.cos(i * .9) * 1.6, P.y + .6 + i * .16, P.z + Math.sin(i * .9) * 1.6, 2.6, 'poison_yin', 1)); W.snd('low'); I.winFight(); } }; SMK = XX.playerFx.addInteractable(F.it); }
    if (F.it) { F.it.x = P.x; F.it.z = P.z; }
  },
  end(F, st, ok) { smokeOff(); bone(null); F.it = null; if (!ok) { fell(F); return; } G.state.fl.shoulder = 1; toast(F.gone ? '左肩一熱。你沒有停下來看。' : '最後一個倒下的時候，他的爪子掃過你的左肩。'); }
};
// ---- 4.13 山口：打不完的。撐到有人來。倒下過兩次，路就短一點 ----
const OUT = 17.6, LONG = [75, 75, 45, 25]; W.longStand = a => LONG[Math.min(3, (a && a.x && a.x.f) | 0)];
const lowHp = e => { e.noKb = true; e.beforeDeath = () => { e.hp = Math.max(1, e.hpMax * .4); return true; }; };
G.hooks.wei13 = {
  start(F) { F.said = 0; F.pt = 0; },
  wave(F) { F.big = F.foes.find(e => e.type === 'mz_guard'); if (F.big) lowHp(F.big); },
  tick(F, dt) {
    const far = hyp(P.x - F.x, P.z - F.z) > OUT; if (far) { F.t = Math.max(0, F.t - dt); if ((F.out = (F.out || 0) - dt) <= 0) { F.out = 6; toast('紅圈外面不算。他們退回去，等你。'); } } else { F.out = Math.min(F.out || 0, .6); real(F, dt); } const b = F.big; if (b && b.alive && b.hp < b.hpMax * .4) b.hp = b.hpMax * .4; const k = F.t / F.stand; if (F.said < 1 && k > .4) { F.said = 1; cap('虎口裂了。你換了一隻手。', 4); } if (F.said < 2 && k > .74) { F.said = 2; cap('「還有多久？」你不知道在問誰。', 4); }
    if ((F.pt -= dt) <= 0) { F.pt = 1.6; const n = [6, 7, 9, 12, 14][W.q()]; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, x = F.x + Math.cos(a) * 17, z = F.z + Math.sin(a) * 17; tryq(() => XX.fx.pillar({ x, y: gy(x, z, F.y) - 1, z, r: 1.7, taper: .8, h: 34, style: 0, element: 'fire', dur: 2.1, a: .34 })); } }
  },
  end(F, st, ok) { if (ok) { W.snd('arrow'); tryq(() => XX.fx.beam({ x0: F.x - 26, y0: F.y + 46, z0: F.z - 20, x1: F.x + 20, y1: F.y + .3, z1: F.z + 12, w: 1.5, element: 'metal', style: 0, sweep: .25, dur: .9, a: 1.8, hdr: 2 })); W.snd('hit', { wait: .25 }); return; } fell(F); }
};

// =====================================================================================================
// 5. 圍山那幾天，山上五個人平常的那一句。每個人隔一次說一次；做完 4.13 就沒有了
// =====================================================================================================
const IDLE = { 雲嵐真人: ['c4_5', '「還撐著。」'], 玄霜仙子: ['c4_5', '「燈還亮著。你忙你的。」'], 林岫: ['c4_5', '「我這隻手沒事。」'], 傅雲深: ['c4_6', '「守得住。」'], 墨長老: ['c4_6', '「七天。夠了。」'] }, said = {};
W.idle = n => { const q = IDLE[n], z = G.state; return q && z && z.done && z.done[q[0]] && !z.done.c4_13 && z.m < G.main.length ? q[1] : null; };
{ const t0 = XX.ui.talk; XX.ui.talk = function (d) { try { const s = d && !W.on && !/^(saga|shifu|daolv)$/.test(d.id || '') && IDLE[d.name] && P.y > 120 && hyp(P.x, P.z) < 330 && !(XX.ui.talkOpen && XX.ui.talkOpen()) && XX.ch1.state.chapter > 30 && !/勝|敗|・/.test(String(d.text || '')) && W.idle(d.name); if (s && (said[d.name] = (said[d.name] | 0) + 1) % 2) d = Object.assign({}, d, { text: s }); } catch (e) { XX.logErr('wei.idle', e); } return t0.call(this, d); }; }

// 圍山裡、跑的時候：區域名字的橫幅不出來（教學卡由 body.wei-in／wei-run 藏起來）；有人一起玩的時候，把手上的區域交給別人
XX.onReady(() => { const s0 = XX.ui.sift; XX.ui.sift = (k, a, b) => (k === 'banner' && (W.on || document.body.classList.contains('wei-run')) && (XX.world.zones || []).some(z => z.name === a) ? true : s0 ? s0(k, a, b) : false); }, 'wei:sift');
XX.on('weiEnter', () => { const N0 = XX.netmob; if (N0 && N0.letGo) tryq(() => N0.letGo()); });
XX.reg('tick', Object.assign(function weiStory(dt) { lateTick(dt); if (capT > 0 && (capT -= dt) <= 0) XX.weiSay(''); if (!G.fight) { smokeOff(); if (LMP && LMP.some(l => l.k)) bone(null); } if ((slow -= dt) > 0) return; slow = .4; stage(); music(); room(); }, { label: 'weiStory' }));
XX.on('state', s => { if (s === 'title') { lateQ = null; off(); back(); noonEnd(); smokeOff(); } }); XX.on('saveModeChanged', () => { off(); back(); });
})();
