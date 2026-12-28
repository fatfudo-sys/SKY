// 99-rz-mz-e8-6-rules.js — 血池的規矩：每 45 秒一次的潮、三場血祭（26＋30＋34＝90 人，同時最多 24）、狀態列、聲音、過關之後的平靜。
//   潮：平 33 秒 → 鐘響 4 秒（水先漲到池邊）→ 漲滿 8 秒 → 退。上臺、斜階上半、島上四座高石不淹。只傷人、不致命：潮水最多把氣血壓到剩一成。
//   對外：XX.modi.pool.tide = { level 水位, phase 'calm'|'bell'|'high', left 這一段還剩幾秒, n 第幾次, hold 設 true 就停在平潮, call(秒) 幾秒後響鐘, safe(x, z) 局部座標在漲滿時淹不淹得到 }；事件 'e8Tide'（phase, tide）
//   首領由別的檔案接手：只要覆寫 id 為 'boss' 的組（這裡只給了 after 與 near）。
const XX = window.XX, Z = XX && XX.mz, E = Z && Z.e8; if (!E || !E.water) return;
const W = E.water, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const TI = E.tideTune = { every: 45, bell: 4, high: 8, top: .72, hit: 0, tick: .035, gap: 1.2, keep: .10 }, LOW = -1.6;
const T = E.tide = E.tide || { level: LOW, phase: 'calm', left: 33, n: 0, hold: false, t: 0 };
T.call = s => { T.t = Math.max(0, TI.every - TI.high - TI.bell - Math.max(0, s || 0)); };
T.safe = (x, z) => (XX.modi.pool.top || XX.modi.pool.h)(x, z) > TI.top + .1;
const say = t => XX.ui && XX.ui.toast && XX.ui.toast(t), P = () => S.player;
// 站得住的高度，含島上四座高石
const top = (x, z) => { const G = XX.modi.pool; for (const a of E.diag) { const c = Math.cos(a), s = Math.sin(a), v = x * s + z * c - 11.1, u = x * c - z * s; if (Math.abs(u) < 1.45 && v > -.85 && v < 1.6) return E.isleH + 1.55; } return G.h(x, z); };

// ---- 聲音：遠處一口大鐘、水在石頭下面滾、極低的一聲嗡 ----
const AU = E.audio = E.audio || {}; const ac = () => { try { AC = AC || new AudioContext(); return AC.state === 'running' ? AC : null; } catch (e) { return null; } };      // eslint-disable-line no-global-assign
E.ring = v => { if (!S.sfx) return; const C = ac(); if (!C) return; try { const o = C.createGain(); o.gain.value = v; o.connect(C.destination); for (const t0 of [0, 1.5, 3.0]) for (const [f, a, d] of [[82, .55, 3.6], [164.6, .34, 3.0], [197, .22, 2.4], [261, .13, 1.7], [392, .08, 1.0], [631, .05, .5]]) { const q = C.createOscillator(), g = C.createGain(), t = C.currentTime + t0 + .02; q.frequency.setValueAtTime(f * 1.012, t); q.frequency.exponentialRampToValueAtTime(f, t + .3); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(a, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); q.connect(g); g.connect(o); q.start(t); q.stop(t + d + .05); } setTimeout(() => { try { o.disconnect(); } catch (e) { /* 已斷開 */ } }, 8000); } catch (e) { /* 沒有聲音裝置 */ } };
function hum(on, k) {
  if (!on || !S.sfx) { if (AU.src) { const a = AU.src; AU.src = null; try { AU.g.gain.setTargetAtTime(0, AC.currentTime, .3); for (const s of a) s.stop(AC.currentTime + 1.6); } catch (e) { /* 沒有聲音裝置 */ } } return; }
  const C = ac(); if (!C) return; try {
    if (!AU.src) { if (!AU.nz) { const b = AU.nz = C.createBuffer(1, C.sampleRate * 4, C.sampleRate), c = b.getChannelData(0), m = c.length, e = 6000; let p = 0, q = 0; for (let i = 0; i < m; i++) { const w = Math.random() * 2 - 1; p += (w - p) * .018; q += (w - q) * .12; c[i] = p * 4.2 + q * .35 * (.6 + .4 * Math.sin(i / m * 6.283 * 3)); } for (let i = 0; i < e; i++) c[i] = c[i] * i / e + c[m - e + i] * (1 - i / e); }
      const n = C.createBufferSource(), f = AU.f = C.createBiquadFilter(), g = AU.g = C.createGain(), o = C.createOscillator(), og = C.createGain(); n.buffer = AU.nz; n.loop = true; n.loopEnd = 4 - 6000 / C.sampleRate; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; o.frequency.value = 54; og.gain.value = .22; n.connect(f); f.connect(g); o.connect(og); og.connect(g); g.connect(C.destination); n.start(); o.start(); AU.src = [n, o]; }
    AU.g.gain.setTargetAtTime(.045 + .13 * k, C.currentTime, .5); AU.f.frequency.setTargetAtTime(420 + 900 * k, C.currentTime, .4); } catch (e) { /* 沒有聲音裝置 */ }
}

// ---- 潮 ----
function phase(p) { if (T.phase === p) return; T.phase = p; if (p === 'bell') { T.n++; T.dry = false; E.ring(.16); say(T.n === 1 ? '鐘響了。池水要漲上來，往高處走。' : '鐘響了。往高處走。'); } XX.emit('e8Tide', p, T); }
function tide(dt, run) {
  const s = run.s, O = XX.mzBoss, B = run.bossOn && O && O.tide; T.guide = !!(B && B.on && B.kind === 'low' && B.mode !== 'out');
  if (B && (B.on || T.phase === 'calm')) { phase('calm'); T.t = 0; const to = LOW + (O.tune.low - LOW) * B.lo; T.level = B.on || T.level < to ? to : T.level + (to - T.level) * Math.min(1, dt * 3); T.k = clamp((T.level - LOW) / (TI.top - LOW), 0, 1); return; }      // 首領起身之後，鐘由她敲：水面跟著她的潮走，傷害也由她那邊算
  const off = T.hold || run.won; if (off && T.phase === 'calm') { T.t = 0; T.level += (LOW - T.level) * Math.min(1, dt * 1.5); } else T.t += dt;
  const a = TI.every - TI.high - TI.bell, b = TI.every - TI.high; if (T.t >= TI.every) { T.t = 0; } const t = T.t; phase(t < a ? 'calm' : t < b ? 'bell' : 'high'); T.left = (t < a ? a : t < b ? b : TI.every) - t;
  if (T.phase === 'bell') T.level = LOW + (-.22 - LOW) * ss(a + .2, b, t); else if (T.phase === 'high') T.level = t < TI.every - 2.2 ? -.22 + (TI.top + .22) * ss(b, b + 1.3, t) : TI.top + (-.9 - TI.top) * ss(TI.every - 2.2, TI.every, t); else if (!off) T.level += (LOW - T.level) * (1 - Math.exp(-dt * 1.3));
  T.k = clamp((T.level - LOW) / (TI.top - LOW), 0, 1); const wy = s.y + T.level, me = P(), pl = XX.player; T.ht = (T.ht || 0) - dt;
  if (T.level > .05 && !me.dead) { const x = me.x - s.x, z = me.z - s.z; if (Math.hypot(x, z) < E.wall && me.y < wy - .12 && T.ht <= 0) { const mx = pl.hpMax || 1, room = pl.hp - mx * TI.keep; T.ht = TI.gap; if (room > 0) { const first = !T.dry, d = Math.min(room, first ? mx * XX.modi.DIF[run.dif].big[0] : mx * TI.tick); T.dry = true; T.last = XX.combat.damagePlayer(d, { element: 'fire', raw: true, dot: !first, noDodge: true }); } } }
  // 泡在水裡的敵人走得慢
  T.st = (T.st || 0) - dt; if (T.level > .1 && T.st <= 0) { T.st = 1; for (const e of XX.enemies) if (e.md && e.alive && !e.mdBoss && e.y < wy - .2) try { XX.combat.applyStatus(e, 'slow', 1, { dur: 1.5 }); } catch (q) { /* 沒有這個狀態就算了 */ } }
}
E.tick = (dt, run) => {
  tide(dt, run); const f = 1 - Math.exp(-dt * 1.4), n = [1, 2, 3].filter(i => run.done.has('rite' + i)).length; W.level = T.level; W.tide = T.k; W.calm += ((run.won ? 1 : 0) - W.calm) * f * .5; for (let i = 0; i < 3; i++) W.rite[i] += ((run.done.has('rite' + (i + 1)) ? 0 : 1) - W.rite[i]) * f;
  const want = run.won ? .42 : [1, .90, .80, .72][n] + .25 * T.k; W.lamp += (want - W.lamp) * f; const fl = .95 + .05 * Math.sin(run.t * 5.1) * Math.sin(run.t * 3.3); if (E.fire) E.fire.bk = (.42 + .58 * W.lamp) * fl; if (E.slit) E.slit.bk = (.25 + .75 * W.lamp) * fl; if (E.bigLamp) { E.bigLamp.k = 1.1 * W.lamp * fl; E.bigLamp.h = 2.4 * (.5 + .5 * W.lamp); }
  const g = T.phase === 'bell' || T.phase === 'high' || T.guide ? 1 : 0, C = E.crowd; if (C) { C.glow += (g - C.glow) * f * 1.6; C.bow += (g - C.bow) * f; C.gone += ((run.won ? .7 : 0) - C.gone) * f * .3; const q = C.glow; for (const l of E.beacons || []) { l.k = l.isle ? .55 * q : .9; l.c = [1, .43 + .35 * q, .19 + .27 * q]; } }
  for (let i = 0; i < 3; i++) { const l = (E.altarL || [])[i]; if (l) l.k = .5 * (.25 + .75 * W.rite[i]); }
  T.hT = (T.hT || 0) - dt; if (T.hT <= 0) { T.hT = .5; hum(XX.state === 'play', T.k); }
};
E.status = run => { if (run.won || run.bossOn) return ''; const n = [1, 2, 3].filter(i => run.done.has('rite' + i)).length, G = XX.modi.group('rite' + (n + 1)), t = T.phase === 'calm' ? '潮 ' + Math.ceil(T.left) + ' 秒' : T.phase === 'bell' ? '潮要來了' : '漲潮'; if (n === 3) return '三鼎都熄了・往石島走・' + t; const live = G && G.st === 'live', m = live ? XX.modi.alive('rite' + (n + 1)) + ((G.def.waves || [])[G.wave] || []).reduce((a, q) => a + (q[1] || 1), 0) : 0; return '血祭 ' + (n + 1) + '／3・' + (live ? '還有 ' + m + ' 個' : ['往前面的鼎走', '往東南的鼎走', '往西南的鼎走'][n]) + '・' + t; };

const at = i => { const [x, z] = E.p(E.altars[i], E.altR - 3); return { x: +x.toFixed(2), z: +z.toFixed(2), r: 6.4 }; }, q = { hpK: .62, atkK: .85 }, g = (k, n, o) => [k, n, Object.assign({}, q, o)], el = { rank: 3, hpK: .6, atkK: .85 };
XX.onReady(() => {
  const MD = XX.modi; if (!MD || !MD.has('well', 8)) return; const F = MD.floor('well', 8); MD.pool.tide = T; MD.pool.top = top; if (XX.mzBoss) XX.mzBoss.drawLow = false; F.groups = F.groups.filter(G => G.id === 'boss');
  MD.floor('well', 8, { status: E.status, warm: ['mz_blade', 'mz_seal', 'mz_refiner', 'mz_guard', 'mz_novice', 'mz_lantern', 'mz_banner', 'mz_shadow', 'mz_keeper', 'mz_hound'], groups: [
    { id: 'rite1', ...at(0), near: 14, live: 14, gap: .5, from: [[-26, -26], [26, -26]], list: [g('mz_blade', 5), g('mz_novice', 5), g('mz_seal', 2), g('mz_lantern', 2)], waves: [[g('mz_novice', 4), g('mz_blade', 4), g('mz_seal', 2), g('mz_refiner', 1), g('mz_banner', 1)]] },
    { id: 'rite2', ...at(1), near: 17, live: 18, gap: .45, after: 'rite1', from: [[26, 26], [26, -26]], list: [g('mz_blade', 6), g('mz_seal', 3), g('mz_refiner', 2), g('mz_keeper', 1), g('mz_hound', 4), g('mz_guard', 1, el), g('mz_novice', 1)], waves: [[g('mz_shadow', 4), g('mz_blade', 4), g('mz_seal', 2), g('mz_guard', 1, el), g('mz_banner', 1)]] },
    { id: 'rite3', ...at(2), near: 17, live: 24, gap: .4, after: 'rite2', from: [[-26, 26], [-26, -26]], list: [g('mz_blade', 8), g('mz_novice', 4), g('mz_seal', 4), g('mz_refiner', 3), g('mz_banner', 1), g('mz_guard', 2, el), g('mz_shadow', 2)], waves: [[g('mz_guard', 2, el), g('mz_blade', 4), g('mz_seal', 2), g('mz_refiner', 2)]] },
    { id: 'boss', after: 'rite3', near: 16 }
  ] }); F.groups.sort((a, b) => (a.id === 'boss') - (b.id === 'boss'));
}, 'e8:rules');
E.reg('rules', {
  enter(run) { T.t = 0; T.n = 0; T.phase = 'calm'; T.level = LOW; T.hold = false; T.dry = false; W.calm = run.won ? 1 : 0; for (let i = 0; i < 3; i++) W.rite[i] = run.done.has('rite' + (i + 1)) ? 0 : 1; E.altarL = [0, 1, 2].map(i => (run.s.lamps || []).find(l => l.id === 'altar' + i)); },
  leave() { hum(false, 0); T.level = LOW; W.level = LOW; W.tide = 0; }, tick(dt, run) { E.tick(dt, run); },
  fall(run, why) { if (why === 'dead') { T.t = 0; T.phase = 'calm'; T.level = LOW; } },
  wake(G) { const n = +G.id.slice(4); if (/^rite/.test(G.id)) { say(['鼎裡的水往上流。圍著鼎的人轉過身來。', '第二座鼎也醒了。', '剩下的人都在這裡了。'][n - 1]); } },
  wave(G) { if (/^rite/.test(G.id)) say('樓上又下來一批。'); },
  clear(G) { if (/^rite/.test(G.id)) { XX.ui && XX.ui.banner && XX.ui.banner(['第一座鼎熄了', '第二座鼎熄了', '第三座鼎熄了'][+G.id.slice(4) - 1], G.id === 'rite3' ? '石島那邊，水面動了一下。' : '大燈暗了一點。'); } },
  bossDown() { say('水滴落回池裡。'); }
});
