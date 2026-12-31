// 99-sx-sc-2d-wave.js — 守關的流程 SC.waves：試弩、三波、猿王；波間、號角、存點；誰從哪裡來；翻上牆的猿與俯衝的鷂；重來。
//   階段 ph：idle 還沒上牆 → ready 倒數（號角可以提早）→ on 這一波 → …… → king 猿王 → done 守住了。
//   小抄 bag.wave 是「接下來要守（或正在守）的那一波」：0 試弩、1、2、3、4 猿王、5 守完；bag.gate 是這一波開頭的氣數。中途離開、倒下、閘破，都回到這一波的開頭。
const XX = window.XX, MD = XX && XX.modi, SC = XX && XX.shouchao, U = SC && SC.guard, H = SC && SC.herd, W = XX && XX.wangu, K = XX && XX.qzKit; if (!U || !H || !SC.gate || !SC.bow || !K) return;
const { clamp } = U.math, rnd = Math.random, PI = Math.PI, sin = Math.sin, cos = Math.cos, on = U.on, P = S.player, ES = XX.enemySys, WZ = SC.WZ, TOP = SC.TOP, G = SC.gate, B = SC.bow, M = K.M;
const T = {
  name: ['試弩', '第一波', '第二波', '第三波', '裂岩猿王'], sec: [20, 75, 95, 110], n: [15, 240, 310, 185], dif: [1, 1.25, 1.4], ape: [0, 0, 12, 6], hawk: [0, 0, 0, 9], more: [0, 0, 3],
  first: 15, gap: 20, again: 8, warn: 1.6, live: 6, liveLow: 5, hpK: { sc_ape: .45, sc_hawk: .5 }, trial: 5, bias: .64, away: 4,
  mass: { low: 1.25, med: 2.1, high: 3, ultra: 3, phone: 1.2 }      // 看起來多少：獸數乘上這個，撞門的力道與彈藥的退敵數跟著除、乘，輸贏不變，谷裡才像潮水
};
const V = SC.waves = { tune: T, ph: '', w: 0, t: 0, sent: 0, k: 0, ev: [], apes: 0, hawks: 0, q: [], away: 0, stat: { up: 0, hawk: 0, redo: 0 } }; const dif = () => clamp(MD.run.dif | 0, 0, 2), low = () => typeof qName === 'string' && qName === 'low';
const foes = V.foes = () => XX.enemies.filter(e => e.alive && e.md && e.scW), cap = () => low() ? T.liveLow : T.live;

V.mass = 1; V.crowd = () => H.count().gate / V.mass;      // 門前有多擠：照原來的獸數算
const massOf = () => typeof IS_TOUCH !== 'undefined' && IS_TOUCH ? T.mass.phone : T.mass[typeof qName === 'string' ? qName : 'high'] || T.mass.high;
// ================= 這一波有誰、什麼時候來 =================
V.plan = (w, d) => {
  const L = [], put = (t, kind, n, o) => L.push(Object.assign({ t, kind, n }, o)); if (w === 0) { put(.2, 'deer', 5, { x: 0, w: 5, z0: 78, sp: 6.2 }); put(5, 'deer', 5, { x: -12, w: 5, z0: 88, sp: 6.4 }); put(10, 'deer', 5, { x: 12, w: 5, z0: 88, sp: 6.4 }); return L; }
  // 一陣一陣來：每一陣前頭一大群、後頭隔幾秒跟著一小群，中間留一口氣
  const N = Math.round(T.n[w] * T.dif[d]), sec = T.sec[w], m = w === 1 ? 6 : 7, end = sec - 22; let left = N;
  for (let i = 0; i < m; i++) { const u = i / (m - 1), n = i === m - 1 ? left : Math.min(left, Math.round(N / m * (.78 + .44 * u))), a = Math.round(n * .62), t = .4 + end * Math.pow(u, .95), S3 = w === 1 ? [['deer', 'deer'], ['wolf', 'deer'], ['deer', 'wolf'], ['wolf', 'wolf'], ['deer', 'wolf'], ['wolf', 'wolf']][i] : w === 2 ? [['wolf', 'deer'], ['boar', 'wolf'], ['wolf', 'wolf'], ['boar', 'wolf'], ['wolf', 'boar'], ['wolf', 'wolf'], ['boar', 'wolf']][i] : [['boar', 'wolf'], ['wolf', 'boar'], ['boar', 'deer'], ['boar', 'wolf'], ['wolf', 'boar'], ['boar', 'wolf'], ['boar', 'boar']][i]; left -= n; put(t, S3[0], a, w === 3 && S3[0] === 'boar' ? { w: 8, dense: 1.3 } : {}); put(t + 3.6, S3[1], n - a, {}); }
  if (T.ape[w]) { const A = T.ape[w] + (w === 2 ? T.more[d] : 0), g = w === 2 ? 4 : 2, c = Math.max(1, Math.round(A / 3.4)); let a = A; for (let i = 0; i < Math.max(g, c); i++) { const n = i === Math.max(g, c) - 1 ? a : Math.min(a, Math.ceil(A / Math.max(g, c))); if (n <= 0) break; a -= n; const k = Math.max(1, Math.round(n / 3)); put(w === 2 ? 6 + i * (sec - 40) / Math.max(1, Math.max(g, c) - 1) : 24 + i * 38, 'ape', n - k, { side: i & 1 }); put((w === 2 ? 6 + i * (sec - 40) / Math.max(1, Math.max(g, c) - 1) : 24 + i * 38) + 13, 'leap', k, { side: i & 1 }); } }
  if (T.hawk[w]) for (let i = 0; i < T.hawk[w] / 3; i++) put(14 + i * 29, 'hawk', 3, {});
  return L.sort((a, b) => a.t - b.t); };
// 沒有人顧的那一邊，獸來得多
const lane = () => { const c = B.cur >= 0 && !B.auto0 ? Math.sign(SC.bows[B.cur].x) : 0, S3 = [-1, 0, 1], o = c && rnd() < T.bias ? S3.filter(s => s !== c) : S3; return o[(rnd() * o.length) | 0] * 12 + (rnd() - .5) * 5; };
function send(e) {
  if (e.kind === 'hawk') { hawk(e.n); return; } if (e.kind === 'leap') { leap(e.n, e.side); return; } if (e.kind === 'ape') { const c = SC.climb[e.side ? 1 : 0]; H.send({ kind: 'ape', n: e.n, x: c.x, w: 3, to: 'wall', z0: 92, sp: 8.6 }); V.apes += e.n; SC.shout('石破天', e.side ? '「左手邊的缺口，有猿！」' : '「右手邊的缺口，有猿！」'); return; }
  V.sent += e.n; const m = V.w > 0 ? V.mass : 1, tail = m > 1.5; H.send(Object.assign({ kind: e.kind, n: Math.round(e.n * m * (tail ? .68 : 1)), x: lane(), w: 8, to: 'gate', z0: 112, sp: { deer: 7.8, wolf: 8.2, boar: 7.4 }[e.kind] }, e.x == null ? null : { x: e.x }, { w: (e.w || 8) * (1 + .22 * (m - 1)), dense: (e.dense || 1) * (1 + .75 * (m - 1)) }, e.z0 ? { z0: e.z0 } : null, e.sp ? { sp: e.sp } : null)); if (tail) H.send({ kind: e.kind, n: Math.round(e.n * m * .32), x: 0, w: 20, to: 'gate', z0: 124, sp: 7.2, dense: .16 });      // 跟在後頭、散滿整個谷底的一長串
}

// ================= 翻上牆的：先聽見爪子，看見石屑與圈，1.6 秒後才上來 =================
H.on = H.on || {}; const up = (kind, x) => { if (!on() || kind !== 'ape' || V.ph !== 'on') return; V.q.push({ type: 'sc_ape', x: SC.climb[x > 0 ? 1 : 0].x + clamp(x - SC.climb[x > 0 ? 1 : 0].x, -2, 2), z: -11.2, t: 0, how: 'climb' }); };
const WARM = [1, .55, .22], breach = [0, 0];
function edge(dt) {      // 爬到離牆頭還有 1.6 秒
  const A = H.A, y0 = TOP - .8 - T.warn * H.tune.climb; let s0 = 0, s1 = 0; for (let i = 0; i < H.n; i++) if (A.st[i] === 4 && A.kind[i] === 3 && A.y[i] > y0) { if (A.x[i] < 0) s0 = 1; else s1 = 1; }
  for (const q of V.q) if (q.side && q.t > 0) { if (q.side === 1) s0 = 1; else s1 = 1; }
  for (const s of [0, 1]) { const f = s ? s1 : s0; if (f && breach[s] <= 0) { U.sfx.claw(SC.climb[s].x, SC.climb[s].z); XX.emit('scClimb', s); if (SC.once) SC.once('ape', '韓鎮', '「有爬牆的聲音！\n先下弩，顧身後！」'); } breach[s] = f ? 1.0 : Math.max(0, breach[s] - dt); if (breach[s] <= 0) continue; const c = SC.climb[s], L = MD.live, a = f ? 1 : breach[s]; W.fx.ring(L.x + c.x, L.z - 11.4, 1.9, .22, WARM, (.65 + .3 * sin(XX.time * 14)) * a); W.fx.ring(L.x + c.x, L.z - 11.4, 1.9 * (XX.time * 1.1 % 1), .14, WARM, .5 * a); if (rnd() < dt * 26) U.puff(c.x + (rnd() - .5) * 2.6, TOP + .2 + rnd() * .6, c.z + .5, (rnd() - .5) * 1.4, 1 + rnd() * 1.6, -1 - rnd() * 1.2, .16, .9, .9, .7, 0); }
}
// 一群裡總有幾隻是貼著崖邊繞過來的，弩看不見：一樣先有爪聲、石屑、圈
function leap(n, s) { V.apes += n; for (let i = 0; i < n; i++) V.q.push({ type: 'sc_ape', x: SC.climb[s].x + (i ? (i & 1 ? 1.4 : -1.4) : 0), z: -11.2, t: T.warn + .05 + i * .7, how: 'climb', side: s + 1 }); }
function hawk(n) { V.hawks += n; const x0 = clamp(U.onWall() ? U.lx() : 20, -36, 36), s = x0 < 0 ? -1 : 1; for (let i = 0; i < n; i++) { const x = s * clamp(Math.abs(x0) + (i - 1) * 6 + (rnd() - .5) * 2, 15, 37.5); V.q.push({ type: 'sc_hawk', x, z: -14.5 + (i % 2 ? 2.4 : -2.2), t: T.warn, how: 'sky' }); } U.sfx.claw(x0, -14); SC.shout('韓鎮', '「天上！三隻！」'); if (SC.once) SC.once('hawk', '', '地上亮起來的圈，就是牠們要落下來的地方。'); }
function rise(dt) {      // 排隊：牆上同時最多六隻（低畫質五隻）
  let n = foes().length; for (let i = 0; i < V.q.length; i++) { const q = V.q[i], L = MD.live; q.t -= dt; if (q.how === 'sky') W.fx.ring(L.x + q.x, L.z + q.z, 1.7, .2, WARM, .9 * clamp(1 - q.t / T.warn, .2, 1)); if (q.t > 0 || n >= cap()) continue; V.q.splice(i--, 1); n++; const gr = MD.group(q.x < 0 ? 'wallW' : 'wallE'); if (gr && gr.st !== 'live') { gr.st = 'live'; gr.t0 = MD.run.t; } const e = MD.spawn(q.type, L.x + q.x, L.z + q.z, { yaw: PI + (rnd() - .5), hpK: T.hpK[q.type] || .5 }, gr); if (!e) continue; e.scW = V.w || 1; e.scIn = q.how; e.wake = true; ES.aggro(e); V.stat[q.how === 'sky' ? 'hawk' : 'up']++; for (let k = 0; k < 8; k++) U.puff(q.x + (rnd() - .5) * 1.4, TOP + .2, q.z + (rnd() - .5) * 1.4, (rnd() - .5) * 3, .6 + rnd(), (rnd() - .5) * 3, .4, 1.8, 1.1, .6, 0); }
}
V.send = send; V.hawk = hawk;

// ================= 流程 =================
const obs = () => { H.obs.length = 0; for (const s of [-1, 1]) H.obs.push({ x: s * 9.2, z: WZ + 9.6 + 2.4, r: .8 }); for (const c of SC.climb) for (const s of [-1, 1]) H.obs.push({ x: c.x + s * 3.4, z: -4.6, r: 1.1 }); for (const q of SC.stones || []) if (q[2] >= .9 && q[1] > -6 && q[1] < 124) H.obs.push({ x: q[0], z: q[1], r: q[2] * .92 }); };      // 門外的火盆、牆根的石堆（中間留給猿爬）、谷裡的大石
const herdUp = () => { if (H.live) return; H.start({ seed: (rnd() * 9999) | 0 }); obs(); };
const wipe = () => { U.kill(XX.enemies.filter(e => e.md && e.scW), 'wipe'); V.q.length = 0; breach[0] = breach[1] = 0; for (const id of ['wallW', 'wallE']) { const g = MD.group(id); if (g) { g.foes = []; g.left = []; g.st = 'wait'; } } };
const save = () => { const b = SC.bag(); b.wave = V.w; b.gate = Math.round(G.hp * 10) / 10; MD.note(); };
function ready(sec) { V.ph = 'ready'; V.t = V.t0 = sec; V.away = 0; U.away = false; G.on = false; herdUp(); }
function begin() {
  V.ph = 'on'; V.t = 0; V.k = 0; V.sent = V.apes = V.hawks = 0; V.hit0 = B.hits; V.away = 0; G.on = V.w > 0; herdUp(); if (V.w >= 4) return king(); V.ev = V.plan(V.w, dif()); V.mass = massOf(); H.tune.ram = Math.round(5 * Math.sqrt(V.mass)); SC.mood(SC.dusk(V.w), V.w > 1 ? 18 : 6); U.sfx.horn(); XX.emit('scWave', V.w, 'on');
  XX.ui.banner && V.w > 0 && XX.ui.banner(T.name[V.w], ['', '鹿與狼', '狼與山豕　牆上有爪聲', '山豕群撞門'][V.w]);
  if (V.w === 1) SC.say('韓鎮', '「射在牠們前頭，牠們自己會撞上來。\n箭頭是布，傷不著。」'); if (V.w === 2) SC.say('石破天', '「猿從兩邊的缺口上來。\n聽見爪聲就放下弩！」'); if (V.w === 3) SC.say('韓鎮', '「這一批直直撞門！\n城樓外頭的滾石，等牠們擠滿了再推。」');
}
// 上過牆，就從牆頭的燈旁站起來：不必每次再爬一次石階
const lampOn = () => { const q = MD.run.F.lamps.find(l => l.id === 'cp1'), a = q && (q.stand || q); if (a) { MD.run.cp = { id: 'cp1', x: a.x, z: a.z, y: a.y, yaw: a.yaw || 0 }; MD.note(); } };
function passed() {
  const w = V.w; H.leave(2.2); G.on = false; if (w > 0) G.heal(G.tune.back); V.w = w + 1; G.brace = 0; SC.rock.stock(); save(); XX.emit('scWave', w, 'off');
  if (w === 0 || w === 2) lampOn(); if (w === 0) SC.say('韓鎮', '「會用了。真的要來了。」'); if (w === 1) { SC.say('石破天', '「退了！都退了！」'); SC.say('虎嘯天', '「……跑第一個的那隻，不是兇。\n牠在怕。」'); } if (w === 2) { SC.say('韓鎮', '「喘口氣。牆頭的燈添過油了。」'); } if (w === 3) SC.say('守軍', '「牠們……停下來了？」');
  ready(w === 0 ? T.first : T.gap); if (V.w < 4) SC.mood(SC.dusk(V.w), 20);
}
function king() {
  V.ph = 'king'; V.t = 0; G.on = false; B.off('king'); wipe(); if (!H.n) for (let i = 0; i < 5; i++) H.send({ kind: ['wolf', 'boar', 'deer', 'wolf', 'boar'][i], n: low() ? 9 : 14, x: (i - 2) * 8, w: 8, to: 'gate', z0: 56 + i * 9, sp: 7 }); SC.mood(SC.dusk(4), 14); V.frz = 0; XX.emit('scWave', 4, 'on'); const g = MD.group('apeking'), s = (U.onWall() ? U.lx() : 20) < 0 ? -1 : 1; if (g) g.def.at = [[s * 26, WZ - .6, s < 0 ? PI / 2 : -PI / 2]];
}
function finish() { V.ph = 'done'; V.w = 5; V.end = 0; V.bt = 0; H.freeze(false); H.leave(3); wipe(); save(); XX.emit('scWave', 4, 'off'); }
/** 回到這一波的開頭：'gate' 閘被撞開、'dead' 倒下 */
V.redo = why => { if (!on() || V.ph === 'done') return; V.stat.redo++; B.off('redo'); wipe(); H.stop(); U.shots.length = 0; SC.rock.stock(); const b = SC.bag(); if (why === 'gate') { b.gate = G.tune.keep; G.brace++; const L = MD.live; XX.teleport(L.x + 16.6, L.z - 18.6, 0); S.cam.yaw = 0; S.cam.pitch = -.12; if (XX.cam && XX.cam.snap) XX.cam.snap(); } b.wave = V.w; G.set(b.gate); MD.note(); ready(T.again); if (why === 'gate') SC.say('韓鎮', '「頂住了！又加了一根木頭。\n再來一次，別讓牠們擠到門前。」'); };
V.go = () => { if (V.ph !== 'ready' || V.t < 1) return false; V.t = 1.1; U.sfx.horn(); return true; };      // 「準備好了」
V.bar = () => { const n = T.name[V.w] || ''; if (V.ph === 'ready') return V.w >= 4 ? '谷裡忽然安靜了' : n + '　' + Math.ceil(V.t) + ' 秒後'; if (V.ph === 'on') return V.w === 0 ? '試弩　打中 ' + Math.min(T.trial, B.hits - V.hit0) + '／' + T.trial : V.over ? n + '　牆上還有 ' + (foes().length + V.q.length) : n + '　還有 ' + Math.max(0, Math.ceil(T.sec[V.w] - V.t)) + ' 秒' + (foes().length ? '　牆上 ' + foes().length : ''); return ''; };
V.noBow = () => V.ph === 'king' || V.ph === 'done'; V.rocksOn = () => V.ph === 'on' && V.w > 0;
V.start = w => { wipe(); G.brace = 0; H.stop(); V.w = w; B.off('skip'); SC.rock.stock(); save(); ready(.5); };      // 測試與示範用：直接到第幾波

let hoofT = 0;
function sound(dt) { if ((hoofT -= dt) > 0 || !H.n || H.frozen) return; hoofT = .52; let k = 0; for (let i = 0; i < H.n; i += 2) if (H.A.v[i] > 2) k += clamp(1.2 - H.A.z[i] / 100, 0, 1); k = clamp(k / 26, 0, 1); if (k > .06) { U.sfx.hoof(k); if (k > .75 && U.onWall()) U.shake(.035); } }
function tick(dt, run) {
  if (!on() || !V.ph) return; const wall = U.onWall(); if (U.veiled() || XX.player.dead) return;
  if (V.ph === 'idle') { if (wall) { SC.once('up', '韓鎮', '「上弩。箭頭都包了布。\n打退就好，別傷了牠們。」'); ready(V.w === 0 ? 12 : V.w === 1 ? T.first : T.gap); } return; }
  if (V.ph === 'ready') { if (V.w === 0 && B.cur >= 0 && V.t > 1.2) V.t = 1.2; if (wall || V.t < 1) V.t -= dt; if (V.t <= 0) begin(); return; }
  if (V.ph === 'on') {
    V.t += dt; const C = H.count(), full = C.all + C.wait > H.cap() * .94; while (V.k < V.ev.length && V.ev[V.k].t <= V.t) { if (full && !/hawk|ape|leap/.test(V.ev[V.k].kind) && V.t < T.sec[V.w] - 8) { for (let i = V.k; i < V.ev.length; i++) if (V.ev[i].t <= V.t) V.ev[i].t = V.t + 1.5; break; } send(V.ev[V.k++]); }
    edge(dt); rise(dt); sound(dt);
    // 人不在牆上：猿不會追下石階，由門付代價（撞得更重、更快）
    V.away = wall ? Math.max(0, V.away - dt * 3) : V.away + dt; const a = V.w > 0 && V.away > T.away; if (a && !U.away) { SC.shout('韓鎮', '「牆上缺人！\n上來！門撐不了多久！」'); V.nag = 14; } else if (a && (V.nag -= dt) <= 0) { V.nag = 16; SC.shout('石破天', '「人呢？上牆！」'); } U.away = a;
    const hits = B.hits - V.hit0, all = V.k >= V.ev.length, clean = all && !C.all && !C.wait && !V.q.length; V.over = V.w > 0 && (V.t >= T.sec[V.w] || clean && V.t > 12);
    if (V.w === 0) { if (hits >= T.trial || V.t >= T.sec[0] + 4) passed(); return; }
    if (V.over) { if (!V.told) { V.told = 1; H.leave(2.5); G.on = false; if (foes().length + V.q.length) SC.shout('韓鎮', '「谷裡的退了！\n先把牆上的趕下去！」'); } if (!foes().length && !V.q.length) { V.told = 0; passed(); } } else V.told = 0; return;
  }
  if (V.ph === 'king') { V.t += dt; if (!V.frz && V.t > 2.6) { V.frz = 1; H.freeze(true); SC.say('虎嘯天', '「別放箭。\n……牠們在看牆上。」'); } return; }
  if (V.ph === 'done' && V.end != null) { V.end += dt; const at = [2.2, 4.4, 6.6]; while (V.bt < 3 && V.end > at[V.bt]) { U.sfx.drum(.7 + V.bt * .15); U.shake(.12 + V.bt * .04); V.bt++; for (let i = 0; i < 10; i++) U.puff((rnd() - .5) * 40, .3, 60 + rnd() * 40, 0, .8, 0, 1.5, 6, 2.5, .4, 0, 1); } if (V.end > 7.4 && V.bt === 3) { V.bt = 4; SC.once('drum', '虎嘯天', '「聽見沒有？不是牠們要來，\n是有東西在後頭趕。」', 5); SC.once('open', '韓鎮', '「開閘！」'); V.end = null; } }
}

// ================= 號角：兩支，牆頭左右各一 =================
SC.horns = [{ id: 'sc_horn', x: -14.9, z: -21.4, yaw: .5 }, { id: 'sc_horn2', x: 19.4, z: -21.6, yaw: -.5 }];
const horn = (b, lod) => { if (lod === 3) { b.mat(0); b.box(0, 0, 0, .7, 1.5, .7); return; } const n = lod === 0 ? 14 : lod === 1 ? 9 : 6; b.mat(M.WOOD, K.parts.TC.dark); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; b.beam([sin(a) * .46, 0, cos(a) * .46], [sin(a) * -.10, 1.34, cos(a) * -.10], .07, .07); } b.mat(M.CLOTH, [.66, .14, .10]); b.pole([0, .90, 0], [0, 1.02, 0], .13, .13, 8, 0); let p = [0, 1.30, -.78]; for (let i = 0; i < 9; i++) { const t = (i + 1) / 9, q = [0, 1.30 + Math.pow(t, 2.2) * .62 - .05 * sin(t * PI), -.78 + t * 1.55]; b.mat(i % 3 === 2 ? M.IRON : M.PLASTER, i % 3 === 2 ? [1.7, 1.25, .62] : [.86, .76, .58]); b.pole(p, q, .035 + Math.pow(i / 9, 1.6) * .19, .035 + Math.pow(t, 1.6) * .19, n, 0); p = q; } b.mat(M.DARK, [.1, .07, .05]); b.pole([0, p[1] - .05, p[2] - .08], p, .19, .21, n, 2); };
const mine = { when: 'call', after: null };
MD.floor('shouchao', 1, {
  groups: [Object.assign({ id: 'wallW', hall: 1, list: [] }, mine), Object.assign({ id: 'wallE', hall: 2, list: [] }, mine), { id: 'apeking', after: null, hold: () => !(V.ph === 'king' && V.t > 3.2 && U.onWall()), near: 90, away: 0 }],
  build(o) { for (const q of SC.horns) { o.at(q.x, q.z, q.yaw, (b, lod) => (SC.look.horn || horn)(b, lod, q), { r: 1.6 }); o.block(q.x, q.z, .5); } },
  enter(run) { const b = SC.bag(); H.prep(); H.on.wall = up; V.w = Math.min(5, b.wave); V.stat = { up: 0, hawk: 0, redo: 0 }; V.q.length = 0; V.told = 0; V.over = false; U.away = false; V.away = 0; V.ph = run.done.has('apeking') ? 'done' : 'idle'; V.end = null; if (V.ph === 'done') V.w = 5; else if (V.w > 4) V.w = 4; for (const q of SC.horns) MD.act({ id: q.id, x: q.x, z: q.z, r: 2.6, prio: 1.1, label: '吹號角・準備好了', when: () => V.ph === 'ready' && V.t > 1.5 && B.cur < 0, onInteract: () => V.go() }); },
  leave() { V.ph = ''; H.stop(); H.on.wall = null; V.q.length = 0; U.away = false; },
  tick, fall(run, why) { if (why === 'dead') V.redo('dead'); },
  clear(Q) { if (Q.id === 'apeking') finish(); }
});
