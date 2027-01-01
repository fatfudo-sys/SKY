// 98-u-dao-1-core.js — 道韻：做每一件事都會積下來，只用在「破限」（62-realm.js 的 canX／attemptX）。規則與數字：docs/modules/daoyun.md
//   XX.dao.have() 現在多少　add(n) 另給　spend(n)　cost(境界, 已破次數) 下一次破限的花費　view() 面板要的數字
//   XX.dao.mark(k, 秒) 「正在做 k」：別的模組加新的活動只要在做的時候叫它（k 在 RATE 裡）；first(k) 第一次做
//   事件 daoHint(字)：畫面上一行小字（98-u-dao-2-ui.js）。存檔鍵 dao：{ v, q 道韻, k 那一天, s 今天已得, a 今天有人玩的分鐘, w 今天沒人操作的分鐘, f { 第一次做過的 } }
(() => {
'use strict';
const XX = window.XX; if (!XX || !XX.save || !XX.today || !XX.realm) return;
const P = S.player, PL = XX.player, isO = v => !!v && typeof v === 'object' && !Array.isArray(v), num = v => (Number.isFinite(v) && v > 0 ? v : 0), tryq = f => { try { return f(); } catch (e) { return null; } };

// 有人在玩：一分鐘得多少（剛開始做的時候）、叫什麼
const RATE = {
  walk: [2, '走路'], fly: [3, '御劍'], sail: [3, '行舟'],
  run: [4, '跑步'], chat: [4, '聊天'], fish: [4, '釣魚'], play: [4, '遊戲'], eat: [4, '用飯'], beast: [4, '陪靈獸'], build: [4, '佈置'],
  swim: [5, '游泳'], pick: [5, '採集'], craft: [5, '煉製'], cook: [5, '做飯'], drill: [5, '練招'], sweep: [5, '打掃'],
  fight: [6, '打鬥'], climb: [6, '登山'], mine: [6, '打石'], chop: [6, '砍樹'], farm: [6, '種田']
};
const AWAY = { auto: [1.5, '自動'], med: [1, '打坐'], sit: [.1, '靜坐'] };      // 沒人操作；前兩樣每天共用 POOL 分鐘，之後照 LOW
const TU = { pool: 60, low: .1, grow: .2, max: 3, top: 10, swap: .5, grace: 20, fade: 300, twice: 20, limit: 1500, over: .05, held: 60, again: 600, fall: 5, fallN: 2, fallT: 15, errand: 45, start: 1000, back: 3, more: 20 };
const TASK = { side: 40, hunt: 20, dun: 100 };
const SMALL = 'walk run jump swim climb fall fly sit med chat gift errand contest fight drill rabbit mine chop pick plant water reap pill forge refine cook eat drink poem game pet feed sweep job side sail feast rest fuse'.split(' ');
const BIG = 'boss wboss mijing fuben modi tower intrude fort spar tame limit pest'.split(' ');
const FN = { jump: '凌空', fall: '跌落', sit: '靜坐', med: '打坐', gift: '送禮', errand: '跑腿', contest: '比手藝', rabbit: '獵兔', plant: '播種', water: '澆田', reap: '收成', pill: '煉丹', forge: '煉器', refine: '淬鍊', drink: '對飲', poem: '對句', game: '遊戲', pet: '摸靈獸', feed: '餵靈獸', job: '差事', side: '幫人', feast: '請客', rest: '投宿', fuse: '熔煉',
  boss: '勝過首領', wboss: '鎮住世界首領', mijing: '走完祕境', fuben: '走完副本', modi: '闖過魔城', tower: '登塔', intrude: '守住家園', fort: '守住水寨', spar: '比武得勝', tame: '結識靈獸', limit: '破限', pest: '除盡蟲害' };
const BASE = [20, 40, 80, 150, 150, 600, 1300, 2500];
// 從小就會的事：不說「第一次」
const OLD = new Set('walk run jump swim climb fall sit chat gift errand chop pick plant water reap cook eat drink sweep job side'.split(' '));
const cost = (r, n) => Math.round((BASE[r] || BASE[7]) * (1 + .15 * Math.max(0, n | 0)) / 10) * 10;

// ---- 存檔 ----------------------------------------------------------------------------------------------------------
let V = null, dirty = false, saveT = 0, tell = 0;
const blank = q => ({ v: 1, q, k: XX.today.day(), s: 0, a: 0, w: 0, f: {} });
// 下一次破限的花費，武道、仙道取高的那個：舊存檔補發用
function nextCost() { const R = XX.realm, s = R.state(); let c = cost(s.m.r, R.xN(s.m.r)); if (s.i) c = Math.max(c, cost(s.i.r, R.xN(s.i.r))); return c; }
function open() {
  if (V) return V; const o = XX.save.get('dao', null);
  if (isO(o) && Number.isFinite(o.q)) { V = o; for (const k of ['q', 's', 'a', 'w', 'k']) V[k] = num(V[k]); if (!isO(V.f)) V.f = {}; }
  else { const old = XX.save.isSave(XX.save.data); V = blank(TU.start + (old ? TU.back * nextCost() : 0)); if (old) tell = 1; put(); }
  day(); return V;
}
function put() { dirty = false; saveT = 0; if (V) XX.save.set('dao', V); }
function day() { const k = XX.today.day(); if (k !== V.k) { if (k > V.k) V.s = V.a = V.w = 0; V.k = k; dirty = true; } }      // 對時往回調：次數照算
XX.on('saveModeChanged', () => { V = null; rest(); });
{ const nc = XX.debug && XX.debug.newChar; if (typeof nc === 'function') XX.debug.newChar = function () { const r = nc.apply(this, arguments); V = blank(TU.start); tell = 0; rest(); put(); return r; }; }

// ---- 入帳 ----------------------------------------------------------------------------------------------------------
function gain(n) {      // 一天 limit 以內全給，之後只給一點
  if (!(n > 0)) return 0; const v = open(), full = Math.min(n, Math.max(0, TU.limit - v.s)), g = full + (n - full) * TU.over; v.s += n > full ? full + (n - full) * TU.over : n; v.q += g; dirty = true; return g;
}
function first(k) { const v = open(), b = BIG.indexOf(k) >= 0; if (v.f[k] || !b && SMALL.indexOf(k) < 0) return false; v.f[k] = 1; v.q += b ? 60 : 20; hint((OLD.has(k) ? '' : '第一次') + (FN[k] || (RATE[k] || [0, ''])[1]) + '・心有所悟', 1); put(); return true; }
function task(k, n) { first(k); gain(n); put(); }

// ---- 正在做什麼 ---------------------------------------------------------------------------------------------------
const Q = { k: '', L: 0, off: 0, nk: '', nt: 0, away: '', why: '', rate: 0, mul: 1, sec: 0 };      // L：連續了幾分鐘（最多 top）；nk、nt：剛換的事做了多久；off：停手多久
let clock = 0, acc = 0, opT = -1e9, mk = '', mkT = -1, slow = 0, last = null, lvl = 0, fallAt = -1e9, biz = -1e9, sitS = 0, medOk = false;
const op = () => { opT = clock + acc; };
const rest = () => { Q.k = Q.nk = Q.away = Q.why = ''; biz = -1e9; Q.L = Q.off = Q.nt = Q.rate = 0; Q.mul = 1; mk = ''; mkT = -1; last = null; lvl = 0; sitS = 0; };
const auto = () => !!(XX.auto && XX.auto.on && !(XX.auto.mode && XX.auto.mode().paused));
function mark(k, sec) { if (!RATE[k] || auto()) return; mk = k; mkT = clock + acc + (sec || 10); biz = clock; }

// 真的有人在操作：按下、點下、滑動；一直壓著不算
let px = 0, py = 0;
addEventListener('keydown', e => { if (!e.repeat) op(); }, true);
for (const n of ['pointerdown', 'wheel', 'touchstart']) addEventListener(n, op, { capture: true, passive: true });
addEventListener('pointermove', e => { if (Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0) > 4 || Math.abs(e.clientX - px) + Math.abs(e.clientY - py) > 24) { px = e.clientX; py = e.clientY; op(); } }, { capture: true, passive: true });
const PAD = new Float32Array(32);
function padOps() {      // 手把：按鈕有變、搖桿換了方向才算
  const g = XX.pad && XX.pad.on && navigator.getGamepads ? navigator.getGamepads() : null; if (!g) return;
  for (let j = 0; j < g.length; j++) { const p = g[j]; if (!p || !p.connected) continue; let i = 0; for (; i < 4; i++) { const a = p.axes[i] || 0; if (Math.abs(a - PAD[i]) > .25) { PAD[i] = a; op(); } } for (let b = 0; b < p.buttons.length && i < 32; b++, i++) { const x = p.buttons[b].pressed ? 1 : 0; if (x !== PAD[i]) { PAD[i] = x; op(); } } return; }
}

// 走過的地方：一格 10 公尺（上下 12），記最後在那裡的時刻。固定大小的表，不長記憶體
const CN = 8192, CK = new Int32Array(CN), CT = new Float64Array(CN).fill(-1e9); let cell = -1, freshT = -1e9;
function visit(x, y, z) {
  const ix = Math.floor(x / 10), iy = Math.floor(y / 12), iz = Math.floor(z / 10); let h = Math.imul(ix, 73856093) ^ Math.imul(iy, 19349663) ^ Math.imul(iz, 83492791); h ^= h >>> 15; if (!h) h = 1;
  let s = (h >>> 0) % CN, b = s; for (let i = 0; i < 6; i++) { const q = (s + i) % CN; if (CK[q] === h) { b = q; break; } if (CT[q] < CT[b]) b = q; }
  if (CK[b] !== h) { CK[b] = h; CT[b] = -1e9; }
  if (b !== cell) { if (clock - CT[b] > TU.again) freshT = clock; cell = b; } CT[b] = clock;
}
// 落過的地方：同一處（25 公尺內）十分鐘只算一次
const FALL = new Float64Array(72).fill(-1e9); let fallI = 0;
function newFall(x, z) { for (let i = 0; i < 72; i += 3) if (clock - FALL[i + 2] < TU.again && Math.hypot(FALL[i] - x, FALL[i + 1] - z) < 25) return false; FALL[fallI] = x; FALL[fallI + 1] = z; FALL[fallI + 2] = clock; fallI = (fallI + 3) % 72; return true; }
let up = 0, flat = 0;
function moving(dt) {      // → '' 沒動；'sit' 走老路；其餘是活動名
  const x = P.x, y = P.y, z = P.z; if (!last) { last = { x, y, z }; visit(x, y, z); return ''; }
  const dx = x - last.x, dy = y - last.y, dz = z - last.z, h = Math.hypot(dx, dz), v = Math.hypot(h, P.fly || P.swim ? dy : 0) / dt; last.x = x; last.y = y; last.z = z;
  if (v > 60) { up = flat = 0; visit(x, y, z); return ''; }      // 傳送
  const e = 1 - Math.exp(-dt / 2.5); up += (dy / dt - up) * e; flat += (h / dt - flat) * e; visit(x, y, z);
  if (v < .5) return '';
  if (clock - freshT > Math.min(9, 3 + 16 / v) && clock - biz > TU.errand) { Q.why = 'old'; return 'sit'; }      // 剛跟人說過話、做過事：是要去下一處，不算繞圈
  if (P.onRaft || XX.boat && XX.boat.aboard) return 'sail'; if (P.fly) return 'fly'; if (P.swim) return 'swim';
  if (up > .6 && up > .26 * flat) return 'climb';
  return v > MOVE.walk * (window.XX_speedMul ? window.XX_speedMul() : 1) * 1.12 ? 'run' : 'walk';
}
const seated = () => typeof HERO !== 'undefined' && !!HERO.pin;      // 坐在椅子、草地上的場面（51-hero-body.js）
function doing(dt) {
  Q.why = ''; const mv = moving(dt), held = clock - opT > TU.held;
  if (auto()) return 'auto';
  if (PL.meditating) return medOk ? 'med' : 'sit';
  let k = clock < mkT ? mk : '';
  if (!k && XX.ui && XX.ui.talkOpen && XX.ui.talkOpen()) { k = 'chat'; if (!held) biz = clock; }
  if (!k && XX.home && XX.home.place && XX.home.place.on) k = 'build';
  if (!k) k = mv;
  if (!k) return seated() ? 'sit' : '';
  if (held && mv) Q.why = 'held'; return held ? (mv || seated() ? 'sit' : '') : k;      // 一分鐘沒有新的操作
}
function step(dt) {
  clock += dt; const v = open();
  if ((slow -= dt) <= 0) { slow = 1; day(); medOk = !!PL.meditating && !!tryq(() => XX.realm.canTrain()); if (dirty && (saveT += 1) >= 12) put(); }
  padOps();
  const talk = XX.ui && XX.ui.talkOpen && XX.ui.talkOpen(); if (XX.state === 'paused' && !talk && !(clock < mkT)) return;      // 看選單：時間停著，連續也不退
  const k = PL.dead ? '' : doing(dt), A = AWAY[k];
  Q.away = ''; Q.rate = 0;
  if (A) {      // 沒人操作：不加倍，也不算停手之外的連續
    let r = A[0]; if (k !== 'sit') { if (v.w >= TU.pool) r = TU.low; else v.w += dt / 60; } Q.away = k; Q.rate = r; gain(r / 60 * dt);
    if (k === 'med' || k === 'sit' && (PL.meditating || seated())) { if ((sitS += dt) > 5) first(k); }
  } else sitS = 0;
  if (!k || A) { if (!Q.k) return; Q.off += dt; if (Q.off > TU.grace) { Q.L = Math.max(0, Q.L - TU.top * dt / TU.fade); Q.mul = 1 + TU.grow * Q.L; lvl = Math.min(lvl, level()); if (!Q.L) { Q.k = Q.nk = ''; Q.sec = 0; } } return; }
  Q.off = 0;
  if (k !== Q.k) {      // 換了一件事：做滿二十秒才算真的換，只退一點；中間回去做原來的就不算
    if (!Q.k || Q.sec < 3) { Q.k = k; Q.nk = ''; Q.sec = 0; } else { if (k !== Q.nk) { Q.nk = k; Q.nt = 0; } Q.nt += dt; if (Q.nt > TU.grace) { Q.k = k; Q.nk = ''; Q.sec = Q.nt; Q.L = Math.max(0, Q.L - TU.swap); lvl = level(); } }
  } else Q.nk = '';
  Q.sec += dt; if (Q.sec > 3 && k === Q.k || Q.nt > 3 && k === Q.nk) first(k);
  Q.mul = Math.min(TU.max, 1 + TU.grow * Q.L); const two = v.a < TU.twice ? 2 : 1, r = RATE[k][0] * Q.mul * two; Q.rate = r; v.a += dt / 60; gain(r / 60 * dt); Q.L = Math.min(TU.top, Q.L + dt / 60);
  const l = level(); if (l > lvl && k === Q.k) { lvl = l; hint(RATE[k][1] + '・道韻' + ['', '漸生', '漸濃', '正濃'][l]); }
}
const level = () => (Q.L >= 9.99 ? 3 : Q.L >= 5 ? 2 : Q.L >= 1 ? 1 : 0);
let hintT = -1e9; function hint(t, big) { if (!big && clock - hintT < 60) return; hintT = clock; XX.emit('daoHint', t, !!big); }
if (XX.EVENTS) for (const e of ['daoHint', 'daoSpend']) if (!XX.EVENTS.includes(e)) XX.EVENTS.push(e);
XX.reg('tick', function daoTick(dt, raw) {
  if (XX.state === 'title' || !XX.realm.ready) return; if ((acc += raw || 0) < .25) return; const d = Math.min(acc, 1); acc = 0; step(d);
  if (tell && XX.state === 'play' && clock > 6) { tell = 0; XX.ui.toast('這些年做過的大小事，都成了你身上的道韻。'); }
}, 'dao');
XX.on('state', s => { if (s === 'title') { if (V) put(); rest(); } });
XX.on('spawn', () => { last = null; });

// ---- 各種事：遊戲原有的事件 -----------------------------------------------------------------------------------------
const on = (e, f) => XX.on(e, (a, b, c) => { if (XX.state !== 'title') f(a, b, c); }), me = o => !(o && (o.auto || o.puppet || o.mate));
on('enemyHit', (e, n) => { if (!e || !e.hitSk || e.hitDot || !(n > 0 || e.dummy)) return; mark(e.dummy ? 'drill' : 'fight', 8); });
on('basicHit', () => { if (clock + acc > mkT) mark('drill', 6); });      // 木人樁
on('rabbitHit', (r, dead) => { mark('fight', 8); if (dead) first('rabbit'); });
on('rockProspect', () => mark('mine', 12)); on('treeTrain', () => mark('chop', 12)); on('gather', () => mark('pick', 12));
on('gatherXp', o => { const s = o && o.src, m = o && o.meta || {}, q = m.node || m; if (Math.abs(q.x - P.x) + Math.abs(q.z - P.z) > 9 || mk === 'farm' && clock < mkT) return; if (s === 'node' || s === 'qz') mark('pick', 12); else if (s === 'rock') mark('mine', 12); });      // 傀儡在遠處收的不算
on('farmPlant', o => { if (me(o)) { mark('farm', 12); first('plant'); } }); on('farmWater', o => { if (me(o)) { mark('farm', 12); first('water'); } }); on('farmFert', () => mark('farm', 12)); on('farmHarvest', o => { if (me(o)) { mark('farm', 12); first('reap'); } });
on('craftDone', r => { mark('craft', 25); first(r && (r.type === 'forging' || r.gear) ? 'forge' : 'pill'); }); on('craftRefine', () => mark('craft', 25)); on('gearEnhanced', () => { mark('craft', 20); first('refine'); }); on('fuseDone', () => { mark('craft', 25); first('fuse'); }); on('gearFuseDone', () => { mark('craft', 25); first('fuse'); });
on('dishCooked', () => mark('cook', 40)); for (const e of ['innDish', 'homeFeast', 'mateMeal']) on(e, () => mark('eat', 30)); on('homeFeast', () => first('feast'));
on('townTalk', () => mark('chat', 8)); on('peopleTalk', () => mark('chat', 8)); on('peopleGift', () => { mark('chat', 10); first('gift'); }); on('peopleContest', () => first('contest'));
on('hdHit', () => { mark('play', 10); first('game'); }); on('innPoem', () => { mark('play', 20); first('poem'); }); on('innDrink', () => { mark('play', 20); first('drink'); }); on('innRest', () => first('rest'));
on('beastPet', () => { mark('beast', 10); first('pet'); }); on('beastFed', () => { mark('beast', 10); first('feed'); }); on('doubleJump', () => first('jump')); on('boatLand', () => first('sail')); on('boatTrip', () => first('sail'));
on('land', v => { if (!(v > 0) || clock - fallAt < TU.fallT || auto() || v * v / (2 * GRAV) < TU.fall || clock - opT > TU.held) return; fallAt = clock; first('fall'); if (newFall(P.x, P.z)) gain(TU.fallN); });      // 重力 GRAV：落地的速度換回高度
// 做完一件事
let jobs = -1; const jobN = () => (tryq(() => XX.townLife.state.jobsDone) | 0);
on('townJob', () => { const n = jobN(); if (jobs >= 0 && n > jobs) task('job', TASK.hunt); jobs = n; }); on('townTask', (id, w) => { if (w === 'done') task('job', TASK.hunt); jobs = jobN(); }); XX.on('state', () => { jobs = jobN(); });
on('sagaDone', id => (/^er_/.test(id) ? 0 : /^bh_/.test(id) ? task('job', TASK.hunt) : task('side', TASK.side))); on('qzDone', (id, bounty) => (bounty ? task('job', TASK.hunt) : task('side', TASK.side)));      // er_：街坊跑腿，走 peopleErrand
for (const e of ['questStage', 'ch1Chapter']) on(e, (n, was) => { if (n > was) task('side', TASK.side); });      // 主線一回
on('peopleErrand', () => task('errand', TASK.hunt)); on('guestOrder', () => task('job', TASK.hunt));
on('pestEnd', (id, won) => { if (won) task('pest', TASK.hunt); }); on('intrudeEnd', (id, k, n) => { if (k === 'win') task('intrude', TASK.hunt); });
on('fortRaid', w => { if (w === 'win') task('fort', TASK.side); }); on('mijingClear', () => task('mijing', TASK.dun)); on('worldBossDown', () => task('wboss', TASK.dun)); on('towerClear', (f, one) => { first('tower'); if (one) task('tower', TASK.hunt); });
on('modiClear', id => task(tryq(() => XX.fuben.list().some(D => D.id === id)) ? 'fuben' : 'modi', TASK.dun));
on('bossEnd', (e, won) => { if (won) first('boss'); }); on('sparWin', () => first('spar')); on('beastGain', () => first('tame')); on('bottleneck', (t, r, ok) => { if (ok) first('limit'); });

// ---- 給別人用 -----------------------------------------------------------------------------------------------------
XX.dao = {
  help: '你從小在煙雨鎮挑水、掃地、跑腿，做過的雜事都成了道韻。往後也一樣：跑步、游水、砍樹、種田、聊天、打鬥、煮飯，做什麼都會積一點，一件事做得越久越濃；站著不動就沒有；剛走過的路再走、壓著鍵不放、讓人帶路久了，也會淡下來。道韻只用在「破限」（角色面板・境界）：一境練到圓滿後，用它再往上十級。沒成只散去一半，修為不動。',
  RATE, AWAY, TU, SMALL, BIG, cost, mark, first, have: () => Math.floor(open().q + 1e-6), add: n => gain(n),
  /** 破限用掉：不夠就不扣，回 false */
  spend(n) { const v = open(); if (!(n >= 0) || v.q + 1e-6 < n) return false; v.q = Math.max(0, v.q - n); put(); XX.emit('daoSpend', n); return true; },
  save: () => { open(); put(); },
  view() { const v = open(); day(); return { have: Math.floor(v.q + 1e-6), today: Math.floor(v.s), limit: TU.limit, twice: Math.max(0, TU.twice - v.a), pool: Math.max(0, TU.pool - v.w), firsts: Object.keys(v.f).length, old: Q.away === 'sit' && Q.why ? { old: '老路', held: '久未動手' }[Q.why] : '', act: Q.away ? AWAY[Q.away][1] : Q.k && !Q.off ? RATE[Q.k][1] : '', level: level() }; },
  _: { Q, get V() { return open(); }, op, rest, get clock() { return clock; }, set(q) { open().q = q; put(); } }
};
})();
