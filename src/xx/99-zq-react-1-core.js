// 99-zq-react-1-core.js — 附近有妖或敵人時，凡人驚慌走避、修仙者擺出守勢（只有行為；姿勢在 99-zq-react-2-pose.js，各類人物的接法在 99-zq-react-3-people.js）
//   純本機畫面：不改存檔、不送網路、不傷人、不改人物的擁有者資料。暫時接手一個人的方法是把 rx 掛在擁有者身上，放手時設回 null。
//   API XX.react { cfg, on, list, act, stats, classify(p), set(name, cls), nearest(x, y, z), of(owner), start(p, enemy), clear(p), clearAll() }
//   狀態：idle → notice（驚）→ flee 遠逃／duck 兩步之內 → hide（伏，靜下來後探頭）→ relax → return；修仙者與練武的人：notice → guard → return
//   p.rx ＝ { x, y, z, yaw, head, pose, senior, glow }：這裡決定位置與姿勢名稱，2-pose 決定怎麼動、怎麼畫。說明見 docs/modules/npcreact.md
const XX = window.XX; if (!XX || !XX.game || !XX.enemySys) return;
const { sin, cos, abs, min, max, hypot, atan2, PI, exp } = Math, TAU = PI * 2, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const P = S.player, W = XX.world;
const CFG = { on: true, r: 14, rCalm: 12, rBoss: 30, rBossCalm: 24, hz: 4, max: 40, maxLow: 32, all: 80, near: 52, drop: 72, dy: 5, guardHold: 4, back: [6, 10], budget: 60,
  speed: { man: 3.6, woman: 3.1, child: 2.8, elder: 1.7, load: 2.4 } };
const R = XX.react = { cfg: CFG, on: true, list: [], act: [], adapters: {}, stats: { near: 0, act: 0, threats: 0, js: 0, starts: 0, cries: 0 } };

// =====================================================================================================
// 1. 誰是凡人、誰有修為
// =====================================================================================================
const OVER = R.over = { 小饅頭: 'mortal', 蘇木: 'mortal', 木犀: 'martial', 陳老獵: 'mortal', 慕容管家: 'mortal', 甄有財: 'mortal', 趙小安: 'mortal', 老趙: 'martial', 秦師父: 'martial', 阿武: 'martial', 陳大壯: 'martial', 羅小武: 'martial', 清玄: 'mortal' };
R.set = (name, cls) => { OVER[name] = cls; for (const p of R.list) if (p.name === name) p.cls = cls; };
const ARMED = /sword|sabre|spear|staff|fan|dagger|flyingSword|hammer/, MANA = /煉氣|築基|金丹|元嬰|化神|看不透/, WUXIA = /後天|先天|宗師/;
R.weaponOf = look => { const m = /(sword|sabre|spear|staff|dagger|fan)/i.exec(look || ''); return m ? (m[1] === 'Sword' ? 'sword' : m[1]) : ''; };
R.realm = name => { try { return XX.people && XX.people.realmOf ? XX.people.realmOf(name) || '' : ''; } catch (e) { return ''; } };
R.classify = p => {
  const o = OVER[p.name]; if (o) return o;
  const r = R.realm(p.name), look = p.look0 || '', t = p.title || '';
  if (MANA.test(r)) return 'cultivator';
  if (WUXIA.test(r)) return ARMED.test(look) ? 'martial' : 'mortal';
  if (p.role === 'guard' || p.role === 'master' || p.role === 'escort' || /守將|捕頭|捕快|鏢師|鏢頭|民兵|護衛|衙役|官兵/.test(t)) return 'martial';
  if (p.role === 'sect' || /(^|,)sect(,|$)/.test(look) || /弟子$|長老|掌門|峰主|真人|散修|護法|執事|丹師|[宗門閣派]・/.test(t) && !/武館|廟祝|州府/.test(t)) return 'cultivator';
  return 'mortal';
};
R.seniorOf = p => /築基(後期|圓滿)|金丹|元嬰|看不透/.test(R.realm(p.name)) || /長老|峰主|掌門|真人/.test(p.title || '') && p.cls === 'cultivator';

// =====================================================================================================
// 2. 威脅：每 0.25 秒把活著的敵人抄進固定陣列
// =====================================================================================================
const TH = []; for (let i = 0; i < 64; i++) TH.push({ e: null, x: 0, y: 0, z: 0, r: 0, hot: false, boss: false }); let nTH = 0;
const foe = R.foe = e => !!e && e.alive && !e.dead && e.state !== 'dead' && e.hp > 0 && !e.dummy && e.kind !== 'dummy' && e.type !== 'dummy' && !e.passive && !e.mundane && !e.yielded && !e.rival && !e.tamed && !e.ally && !e.mate && !e.hide;
function threats() {
  nTH = 0; const L = XX.enemies || []; for (let i = 0; i < L.length && nTH < 64; i++) {
    const e = L[i]; if (!foe(e) || abs(e.x - P.x) > 110 || abs(e.z - P.z) > 110) continue; const t = TH[nTH++];
    t.e = e; t.boss = !!(e.boss || e.wb); t.hot = !!e.aggro || e.state === 'chase' || e.state === 'windup' || e.state === 'strike' || e.state === 'recover';
    t.r = (t.boss ? (t.hot ? CFG.rBoss : CFG.rBossCalm) : (t.hot ? CFG.r : CFG.rCalm)) + (e.r || .6) * .5; }
  for (let i = nTH; i < 64 && TH[i].e; i++) TH[i].e = null;
}
const live = t => t && t.e && t.e.alive && !t.e.dead;
// 最近的威脅；add＝額外範圍（已在反應中的人要離得更遠才算安全）。回傳 HIT（共用物件），沒有時回傳 null
const HIT = { e: null, d: 0, hot: false };
function nearest(x, y, z, add) {
  let b = 1e9, h = null; for (let i = 0; i < nTH; i++) { const t = TH[i], e = t.e; if (!e) continue; const dx = e.x - x, dz = e.z - z, rr = t.r + (add || 0); if (abs(dx) > rr || abs(dz) > rr || abs(e.y - (e.air || 0) - y) > (t.boss ? 14 : CFG.dy)) continue; const d = hypot(dx, dz); if (d < rr && d < b) { b = d; h = t; } }
  if (!h) return null; HIT.e = h.e; HIT.d = b; HIT.hot = h.hot; return HIT;
}
R.nearest = (x, y, z) => { threats(); const h = nearest(x, y == null ? P.y : y, z, 0); return h ? { e: h.e, d: h.d } : null; };
const threatDist = (x, z) => { let b = 99; for (let i = 0; i < nTH; i++) { const e = TH[i].e; if (!e) continue; const d = hypot(e.x - x, e.z - z) - (TH[i].boss ? 8 : 0); if (d < b) b = d; } return b; };

// =====================================================================================================
// 3. 地面：能不能站、看不看得見
// =====================================================================================================
const QM = () => XX.qingming;
const cyOf = () => { const q = QM(); return q && q.cloudY != null ? q.cloudY : -60; };
const inLow = (x, z, y) => { const q = QM(); return !!(q && q.inPlain(x, z) && y < cyOf()); };
// 附近的樹幹（12-solid 只記主角身邊六公尺的樹）：主角移動十公尺才重抄
const TR = []; let trX = 1e9, trZ = 1e9, trN = -1;
function treeCache() {
  colCache();
  if (typeof trees === 'undefined') return; if (hypot(P.x - trX, P.z - trZ) < 10 && trN === trees.length) return; trX = P.x; trZ = P.z; trN = trees.length; TR.length = 0;
  for (const t of trees) { const dx = t.x - P.x, dz = t.z - P.z; if (dx > 66 || dx < -66 || dz > 66 || dz < -66 || t.s < .55) continue; TR.push(t.x, t.z, (t.type === 0 ? .42 : t.type === 1 ? .2 : .3) * t.s); }
}
// XX.collide 每次走遍全部碰撞體（量到每次八十微秒）：這裡只看附近的一份，也不推人、不記碰撞時間
const CL = []; let clX = 1e9, clZ = 1e9, clN = -1, clT = 0;
function colCache() {
  const L = XX.colliders || []; if (hypot(P.x - clX, P.z - clZ) < 10 && clN === L.length && clock < clT) return; clX = P.x; clZ = P.z; clN = L.length; clT = clock + 3; CL.length = 0;
  for (const c of L) { if (!c) continue; const r = 74 + (c.hw == null ? c.r || 0 : c.hw + c.hd); if (abs(c.x - P.x) < r && abs(c.z - P.z) < r) CL.push(c); }
}
function inCol(x, z, y, r) {
  for (let i = 0; i < CL.length; i++) {
    const c = CL[i], dx = x - c.x, dz = z - c.z, box = c.hw != null, R0 = (box ? c.hw + c.hd : c.r || 0) + r; if (dx > R0 || dx < -R0 || dz > R0 || dz < -R0 || c.off) continue;
    const top = c.top != null ? c.top : c.h != null ? hAt(c.x, c.z) + c.h : 1e9; if (y > top - .25 || c.bot != null && y + 1.7 < c.bot) continue;
    if (!box) { if (dx * dx + dz * dz < R0 * R0) return true; continue; }
    const cs = cos(c.yaw || 0), sn = sin(c.yaw || 0), ex = max(0, abs(cs * dx - sn * dz) - c.hw), ez = max(0, abs(sn * dx + cs * dz) - c.hd); if (ex * ex + ez * ez < r * r) return true;
  }
  return false;
}
let nWalk = 0, rad = .3;      // rad：身體半徑；貼著攤子、牆根站的人用 .13 才邁得開步
// 從高度 y 的地方走到 (x, z)：回傳那裡的地面高度，不能站時回傳 NaN。len＝這一步的水平長度
function walk(x, z, y, len) {
  nWalk++; const g = XX.groundY(x, z, y + .55); if (!(g > -1e4) || abs(g - y) > .16 + .8 * len) return NaN;
  if (inLow(x, z, g)) { const q = QM(); if (q.waterAt(x, z) || q.blocked(x, z, g, rad)) return NaN; }
  else if (g < .35 && (typeof waterH === 'function' ? waterH(x, z) > g - .02 : g < -.25) || W.isWater && g < .1 && W.isWater(x, z)) return NaN;
  if (XX.solid && XX.solid.on && XX.solid.blocked(x, z, g, rad)) return NaN;
  if (inCol(x, z, g, rad)) return NaN;
  for (let i = 0; i < TR.length; i += 3) { const dx = TR[i] - x, dz = TR[i + 1] - z, r = TR[i + 2] + rad - .02; if (dx < r && dx > -r && dz < r && dz > -r && dx * dx + dz * dz < r * r) return NaN; }
  return g;
}
const can = q => { const g = walk(q.x, q.z, q.y, .3); return g === g; };
const nearHero = (x, z, y, r) => abs(P.y - y) < 2 && hypot(P.x - x, P.z - z) < r;
R.walk = walk; R.treeCache = treeCache;
function hidden(x, y, z, e) { const s = XX.solid; if (!s || !s.blocked) return false; const dx = e.x - x, dz = e.z - z; let n = 0; for (let k = 1; k < 5; k++) { const t = k / 5; if (s.blocked(x + dx * t, z + dz * t, y + (e.y - y) * t + .25, .22)) n++; } return n > 0; }
// 直走能走多遠（每 .8 公尺試一步）；終點放在 END
const END = { x: 0, y: 0, z: 0, l: 0 };
function march(x, y, z, a, far) {
  const s = sin(a), c = cos(a); let l = 0; END.x = x; END.y = y; END.z = z; END.l = 0;
  while (l < far) { const st = .8, nx = END.x + s * st, nz = END.z + c * st, g = walk(nx, nz, END.y, st); if (g !== g || nearHero(nx, nz, g, .9)) break; l += st; END.x = nx; END.y = g; END.z = nz; END.l = l; }
  return l;
}

// =====================================================================================================
// 4. 叫聲
// =====================================================================================================
const CRY = {
  man: ['妖、妖怪啊！', '快跑！', '娘啊！', '有妖物！快逃！', '讓開、讓開！', '別追我、別追我！', '救命！'],
  woman: ['呀——！', '妖怪！有妖怪！', '快走，別回頭！', '救命啊！', '天爺，是妖！', '快躲起來！'],
  child: ['哇——！', '娘——！', '有怪物！', '嗚……好可怕！', '等等我！'],
  elder: ['哎喲，我這把老骨頭……', '造孽喲，是妖！', '快、快扶我一把！', '別管老漢，快走！', '活到這歲數，還遇上這個！'],
  stay: ['別、別過來！', '我蹲下，我蹲下還不成！', '要命的東西又來了！', '客官小心！', '{大俠}，靠你了！'],
  load: ['我的貨！', '不要了不要了，保命要緊！', '這擔子……哎！'],
  martial: ['退後！我來擋！', '都躲到我後頭！', '妖物休得猖狂！', '鄉親們快走！'],
  cultivator: ['有妖氣。', '諸位小心，退到我身後。', '妖物，止步。', '結陣，莫慌。', '看好了，別眨眼。'],
  senior: ['慌什麼。', '不過是隻小妖。', '站到老夫身後來。', '沉住氣。'],
  bandit: ['來者不善！', '亮兵器了，小心！', '光天化日，也敢行凶？'], boss: ['好重的妖氣……退後！', '此獠非同小可，莫要逞強！', '守住心神，別看牠的眼睛！'],
  robber: ['有、有強盜！', '殺人啦！', '別殺我，東西都給你！', '歹人來了，快跑！', '快去報官！', '好漢饒命啊！'], calm: ['呼……走了？', '沒、沒事了吧？', '嚇死我了……', '還在不在？……不在了。']
};
const MEN = /thug|pirate|cultist|bandit/;
let cryT = 0, markT = 0, backT = 0, clock = 0; const lastLine = {};
function flt(p, dy, text, col, size) { const x = p.rx ? p.rx : p, f = XX.ui && XX.ui.floatText; if (!f) return; try { f(x.x, x.y + dy * (p.child ? .72 : 1), x.z, text, col, size); } catch (e) { /* hud */ } }
function cry(p, key, chance) {
  if (clock < cryT || clock < (p.cryT || 0) || rnd() > chance || hypot(p.rx.x - P.x, p.rx.z - P.z) > 28) return; const L = R.criesIn && R.criesIn(key) || CRY[key]; let i = (rnd() * L.length) | 0; if (lastLine[key] === i) i = (i + 1) % L.length; lastLine[key] = i;
  cryT = clock + 2.6 + rnd() * 1.6; p.cryT = clock + 14; R.stats.cries++; flt(p, 2.75, XX.hero && XX.hero.fmt ? XX.hero.fmt(L[i]) : L[i], '#fff1c8', .82);
}
R.cries = CRY;
const person = e => !!e && MEN.test(e.type || '');      // 對手是人：強盜、海寇、血魔殿的人

// =====================================================================================================
// 5. 姿勢名稱與轉頭
// =====================================================================================================
function setPose(p, dt) {
  const q = p.rx; let n = 'idle', hd = p.tx != null ? clamp(angd(atan2(p.tx - q.x, p.tz - q.z), q.yaw), -1, 1) : 0;
  switch (p.st) {
    case 'notice': if (p.cls === 'mortal') n = 'startle'; break;
    case 'duck': n = 'panic'; hd = 0; break;
    case 'flee': n = p.wait && p.t > .35 ? 'startle' : 'panic'; hd = 0; break;
    case 'hide': n = p.quiet > 2.2 ? 'peek' : 'huddle'; if (n === 'huddle') hd = 0; break;
    case 'relax': n = 'relax'; hd *= .5; break;
    case 'guard': n = p.move ? 'walk' : 'guard'; break;
    case 'return': n = p.move ? 'walk' : 'idle'; hd = 0; break;
  }
  q.pose = n; q.senior = p.senior; q.head += (hd - q.head) * min(1, dt * 6);
}

// =====================================================================================================
// 6. 一個人的狀態：idle → notice → flee／duck → hide → return；或 notice → guard → return
// =====================================================================================================
const angd = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const PT = { x: 0, y: 0, z: 0, yaw: 0 }, DIRS = [0, .45, -.45, .9, -.9, 1.35, -1.35, 1.9, -1.9, 2.6, -2.6];
const mkRx = () => ({ x: 0, y: 0, z: 0, yaw: 0, head: 0, pose: 'idle', senior: false, glow: null });
function place(p) { const q = p.rx; p.A.pos(p, PT); q.x = PT.x; q.y = PT.y; q.z = PT.z; q.yaw = PT.yaw; q.head = 0; p.hx = PT.x; p.hy = PT.y; p.hz = PT.z; p.hyaw = PT.yaw; }
const to = (p, st) => { p.st = st; p.t = 0; p.move = false; p.stuck = 0; };
function aim(p, h) { p.te = h.e; p.tx = h.e.x; p.ty = h.e.y; p.tz = h.e.z; p.td = h.d; p.quiet = 0; }
let load = 0;      // 正在走動或張望的人算一個，伏著不動的只算四分之一
const limit = () => typeof qName === 'string' && qName === 'low' ? CFG.maxLow : CFG.max;
function start(p, h, late) {
  if (p.st !== 'idle') return false; if (load >= limit() + 10 || R.act.length >= CFG.all) return false; load++;
  p.rx = p.rxo || (p.rxo = mkRx()); place(p); p.taken = false; aim(p, h); p.nt = p.nl = 0; p.dist = 0; p.legs = 0; p.goal = false; p.plan = -1; p.wait = false; p.cornered = false; p.again = false; p.lost = 0; p.near = false; p.pn = p.pi = p.tries = 0; p.hold = 0; p.back = false; p.tired = 0;
  p.t0 = late != null ? late : p.cls === 'mortal' ? .12 + rnd() * .38 : p.senior ? .5 + rnd() * .4 : .15 + rnd() * .35; p.look = rnd() < .45; R.act.push(p); to(p, 'notice'); R.stats.starts++;
  if (p.fol && p.fol.st === 'idle' && p.fol.A.ready(p.fol)) start(p.fol, h, .2 + rnd() * .3); if (p.ldr && p.ldr.st === 'idle' && p.ldr.A.ready(p.ldr)) start(p.ldr, h, .15 + rnd() * .3);
  return true;
}
function clear(p) { if (p.st === 'idle') return; p.st = 'idle'; const i = R.act.indexOf(p); if (i >= 0) R.act.splice(i, 1); try { if (p.taken) p.A.give(p); } catch (e) { XX.logErr('react.give', e); } if (p.it) p.it.rxAway = false; p.taken = false; p.rx = null; p.te = null; p.nextT = clock + 1; }
R.start = (p, e) => start(p, { e, d: hypot(e.x - p.x, e.z - p.z), hot: true }); R.clear = clear; R.clearAll = () => { while (R.act.length) clear(R.act[R.act.length - 1]); };

// 選方向：每幀試幾個，最好的留著；凡人往遠離威脅的方向，孩子往大人，也喜歡牆後、城內、守衛或修仙者身邊
let budget = 0;
function planBegin(p) { p.plan = 0; p.best = -1e9; p.helper = null; const q = p.rx; let bd = 24; for (const g of R.list) { if (g === p || g.st === 'flee' || (p.child ? g.child : g.cls === 'mortal')) continue; const x = g.rx ? g.rx.x : g.x, z = g.rx ? g.rx.z : g.z, dx = x - q.x, dz = z - q.z, d = hypot(dx, dz); if (d < 1 || d > bd || abs(g.y - q.y) > 3) continue; const ta = atan2(q.x - p.tx, q.z - p.tz); if (cos(atan2(dx, dz) - ta) < -.2 || hypot(x - p.tx, z - p.tz) < 5) continue; bd = d; p.helper = g; } }
function planStep(p) {      // 做完時回傳 true
  const q = p.rx, n = DIRS.length + 1; if (p.plan < 0) planBegin(p);
  while (p.plan < n) {
    if (budget <= 0) return false; const w0 = nWalk, k = p.plan++; let far = p.legs ? 13 : 20, a, bonus = 0;
    if (k === 0) { const g = p.helper; if (!g) continue; const x = g.rx ? g.rx.x : g.x, z = g.rx ? g.rx.z : g.z; a = atan2(x - q.x, z - q.z); far = max(1, hypot(x - q.x, z - q.z) - 1.3); bonus = p.child ? 14 : 5; }
    else a = atan2(q.x - p.tx, q.z - p.tz) + DIRS[k - 1] * (p.side || 1) + (p.seed - .5) * .3;
    const l = march(q.x, q.y, q.z, a, far); budget -= nWalk - w0; if (l < 1.2) continue;
    const te = p.te, dE = threatDist(END.x, END.z); let s = min(dE, 24) + min(l, 16) * .35 + bonus; if (dE < 10) s -= 8; if (dE < p.td - 1) s -= 12;
    if (W.isSafe && W.isSafe(END.x, END.z)) s += 3; if (te && l > 4 && hidden(END.x, END.y, END.z, te)) s += 4;
    for (const o of R.act) if (o !== p && o.goal && abs(o.gx - END.x) < 1.1 && abs(o.gz - END.z) < 1.1) { s -= 3; END.x -= sin(a) * .9; END.z -= cos(a) * .9; }
    if (s > p.best) { p.best = s; p.gx = END.x; p.gz = END.z; p.gy = END.y; }
  }
  p.plan = -1; p.goal = p.best > -1e8; if (!p.goal && rad > .13) { p.rad = rad = .13; return false; } return true;      // 擠在攤子之間：側著身再找一次
}
// 躲到兩步之內：能擋住視線的優先
function duckGoal(p) {
  const q = p.rx, a0 = atan2(q.x - p.tx, q.z - p.tz); let b = -1; p.goal = false; if (p.fixed || p.sit) return;
  for (let i = 0; i < 7; i++) { const l = march(q.x, q.y, q.z, a0 + DIRS[i], 1.7); if (l < .7) continue; const s = l + (p.te && hidden(END.x, END.y, END.z, p.te) ? 3 : 0) + cos(DIRS[i]) * .5; if (s > b) { b = s; p.goal = true; p.gx = END.x; p.gz = END.z; p.gy = END.y; } }
}
const TURN = [0, .6, 1.2, 1.9, 2.5];
// 朝目標走一步：前方半公尺不能走就偏一個角度，記住偏的那一側；回傳剩下的距離
function stepTo(p, gx, gz, sp, dt, ghost) {
  const q = p.rx, dx = gx - q.x, dz = gz - q.z, d = hypot(dx, dz), st = min(d, sp * dt); p.move = false; if (d < .06) return d; const a0 = atan2(dx, dz); let a = a0, g = NaN;
  if (ghost) { q.x += dx / d * st; q.z += dz / d * st; g = XX.groundY(q.x, q.z, q.y + 1.2); if (g > -1e4) q.y += (g - q.y) * min(1, dt * 10); q.yaw += clamp(angd(a0, q.yaw), -9 * dt, 9 * dt); p.dist += st; p.move = true; return d - st; }
  const ok = b => { const L = p.emb ? .8 : max(st, min(.55, d)), x = q.x + sin(b) * L, z = q.z + cos(b) * L; if (nearHero(x, z, q.y, .75) && hypot(P.x - x, P.z - z) < hypot(P.x - q.x, P.z - q.z)) return false; const y = walk(x, z, q.y, L); if (y !== y) return false; if (L > st + .02) { g = walk(q.x + sin(b) * st, q.z + cos(b) * st, q.y, max(st, .3)); if (g !== g && p.emb) g = q.y + (y - q.y) * st / L; else p.emb = false; return g === g; } g = y; return true; };
  let hit = false; if (!p.side) p.side = p.seed < .5 ? 1 : -1; for (let i = 0; i < 9 && !hit; i++) { const s = i & 1 ? p.side : -p.side, k = TURN[(i + 1) >> 1]; a = a0 + (i ? s * k : 0); if (ok(a)) { hit = true; if (i) p.side = s; } }
  if (!hit) { p.stuck += dt; return d; }
  q.x += sin(a) * st; q.z += cos(a) * st; q.y += clamp(g - q.y, -6 * dt, 6 * dt); if (abs(g - q.y) > .6) q.y = g; q.yaw += clamp(angd(a, q.yaw), -9 * dt, 9 * dt); p.dist += st; p.move = true;
  // 沒有接近目標就算卡住
  const nd = hypot(gx - q.x, gz - q.z); if (nd < (p.nd || 1e9) - .02) { p.nd = nd; p.stuck = max(0, p.stuck - dt); } else p.stuck += dt; return nd;
}
const leg = p => { p.nd = 1e9; p.stuck = 0; };
const speedOf = p => p.speed0 || (p.speed0 = p.life && R.poseSpeed ? R.poseSpeed(p.a) : CFG.speed[p.load ? 'load' : p.elder ? 'elder' : p.child ? 'child' : p.fem ? 'woman' : 'man'] * (.94 + p.seed * .12));
function pushTrail(p) { const T = p.trail || (p.trail = new Float64Array(24)), n = min(11, p.nl); T[n * 2] = p.rx.x; T[n * 2 + 1] = p.rx.z; p.nl = n + 1; }
function drive(p, dt) {
  const q = p.rx, A = p.A; p.t += dt; rad = p.rad || .3;
  if (p.nt <= clock) { p.nt = clock + 1 / CFG.hz * (.85 + rnd() * .3); const h = nearest(q.x, q.y, q.z, 3); if (h) aim(p, h); else { p.quiet += 1 / CFG.hz; if (p.te && !(p.te.alive && !p.te.dead)) p.te = null; else if (p.te) { p.tx = p.te.x; p.tz = p.te.z; p.td = hypot(p.tx - q.x, p.tz - q.z); } } }
  switch (p.st) {
    case 'notice': {
      if (p.t0 > 0) { p.t0 -= dt; if (p.t0 <= 0) { if (!p.taken) { if (!A.ready(p)) { clear(p); return; } place(p); p.taken = true; A.take(p); rad = .3; p.rad = can(q) ? .3 : .13; rad = p.rad; p.emb = p.emb0 = rad < .3 && !can(q); } p.t = 0; if (p.cls === 'mortal') { if (clock > markT) { markT = clock + .15; flt(p, 2.5, '！', '#ffd45e', 1.3); } p.t1 = .38 + rnd() * .22; } else p.t1 = 0; } break; }
      if (!p.fixed) q.yaw += clamp(angd(atan2(p.tx - q.x, p.tz - q.z), q.yaw), -3.2 * dt, 3.2 * dt);
      if (p.cls !== 'mortal') { cry(p, p.te && (p.te.boss || p.te.wb) ? 'boss' : person(p.te) ? 'bandit' : p.senior ? 'senior' : p.cls, .45); beginGuard(p); break; }
      const far = !p.stay && !p.fixed; if (far && !p.goal && planStep(p) && !p.goal) p.cornered = true;
      if (p.t < p.t1) break; if (far && !p.goal && !p.cornered) { if (p.t < 2) break; p.cornered = true; }
      cry(p, person(p.te) && !p.child && rnd() < .7 ? 'robber' : p.stay ? 'stay' : p.load ? 'load' : p.child ? 'child' : p.elder ? 'elder' : p.fem ? 'woman' : 'man', .8);
      if (!far) { duckGoal(p); if (p.goal) { leg(p); to(p, 'duck'); } else to(p, 'hide'); p.wantQ = CFG.back[0] + rnd() * (CFG.back[1] - CFG.back[0]); break; }
      p.wantQ = CFG.back[0] + rnd() * (CFG.back[1] - CFG.back[0]); if (p.cornered) { to(p, 'hide'); break; } pushTrail(p); leg(p); p.legs = 1; to(p, 'flee'); break; }
    case 'duck': { const r = stepTo(p, p.gx, p.gz, 2.6 * (p.elder ? .6 : 1), dt); p.speed = 2.6; if (r < .1 || p.stuck > .4 || p.t > 2.5) to(p, 'hide'); break; }
    case 'flee': {
      p.speed = speedOf(p);
      if (p.wait) { if (!planStep(p)) break; p.wait = false; p.t = 0; if (!p.goal) { p.cornered = true; to(p, 'hide'); break; } pushTrail(p); leg(p); p.legs++; }
      const r = stepTo(p, p.gx, p.gz, p.speed, dt), end = r < .15; if (!end && p.stuck < .7) break;
      const d = threatDist(q.x, q.z), ref = refuge(p); if (p.legs < 5 && (p.stuck >= .7 ? d < 15 : d < 13.5) && !(ref && d > 7)) { p.wait = true; p.plan = -1; p.goal = false; break; }
      p.cornered = d < 5; to(p, 'hide'); break; }
    case 'hide': {
      if (p.tx != null && p.quiet > 1.5 && !p.fixed) q.yaw += clamp(angd(atan2(p.tx - q.x, p.tz - q.z), q.yaw), -1.6 * dt, 1.6 * dt);      // 回過身來偷看
      if (p.quiet === 0 && !p.stay && !p.fixed && p.td < (p.cornered ? 3.5 : 7) && p.t > (p.cornered ? 3 : 1.2) && p.tired < 4) { p.tired++; p.goal = false; p.plan = -1; p.legs = min(p.legs, 2); p.cornered = false; p.wait = true; p.t = 0; p.st = 'flee'; break; }
      if (p.quiet < p.wantQ || p.t < 2.8 || clock < backT) break;
      // 直直走不到新的去處（隔著河、隔著牆），就循原路走回受驚的地方
      if (p.ldr && (p.ldr.st === 'hide' || p.ldr.st === 'flee')) break;
      if (!A.home(p, threatNear)) { p.quiet = p.wantQ - 1.5 - rnd(); break; }
      backT = clock + .5 + rnd() * .9; if (rnd() < .4) cry(p, 'calm', .7); p.ti = p.nl; if (straight(p)) p.ti = 0; else if (p.newHome && A.back && A.back(p) && threatNear(p.hx, p.hy, p.hz)) { p.quiet = p.wantQ - 1.5; break; } leg(p); to(p, p.child || p.seed < .25 ? 'return' : 'relax'); break; }
    case 'relax': if (p.quiet === 0 && p.td < 12) { again(p); break; } if (p.t > (R.poseRelaxT || 2) * .9) to(p, 'return'); break;
    case 'guard': {
      const face = atan2(p.tx - q.x, p.tz - q.z);
      if (p.goal) { const r = stepTo(p, p.gx, p.gz, 1.5, dt); if (r < .08 || p.stuck > .3 || p.t > 3) { p.goal = false; p.move = false; p.t = 0; } }
      else { p.move = false; if (!p.boat) q.yaw += clamp(angd(face, q.yaw), -5 * dt, 5 * dt); }
      if (p.quiet > CFG.guardHold) { leg(p); p.ti = 0; A.home(p, null); to(p, 'return'); } break; }
    case 'return': {
      if (p.quiet === 0 && p.te && p.td < (p.te.boss ? 26 : 12)) { again(p); break; }      // 又來了
      if (p.fol && p.fol.st !== 'idle' && p.back) { if (p.t > 9) { clear(p); return; } break; }
      const late = !p.fixed && (p.chase || p.ldr && p.ldr.st === 'idle'); if (late) A.home(p, null);      // 大人已經走了，追上去
      const sp = p.cls !== 'mortal' ? 1.5 : p.elder ? .85 : p.child ? 1.9 : p.load ? 1.15 : 1.55; p.speed = sp; let gx = p.hx, gz = p.hz; const T = p.trail; if (p.ti > 1 && !nearHome(p)) { gx = T[(p.ti - 1) * 2]; gz = T[(p.ti - 1) * 2 + 1]; }
      if (p.pn) { gx = p.path[p.pi * 2]; gz = p.path[p.pi * 2 + 1]; }
      if (p.kind === 'life' && !p.a.lead && p.a.P && !p.again && !p.pn && (p.t > 24 || p.stuck > 1.8)) { p.again = true; if (A.home(p, threatNear) && straight(p)) { gx = p.hx; gz = p.hz; p.ti = 0; p.t = 0; leg(p); } else if (A.back) { A.back(p); gx = p.hx; gz = p.hz; } }      // 走不回那一段路：改走離現在的位置最近的一段
      const ghost = p.gh = p.lost >= 25 && p.t > 45 ? 1 : p.emb0 && hypot(p.hx - q.x, p.hz - q.z) < 1.6 ? 2 : p.cls !== 'mortal' && p.stuck > 1 || p.near && hypot(p.hx - q.x, p.hz - q.z) < 1.7 ? 3 : 0, r = stepTo(p, gx, gz, late ? max(sp, 2.6) : sp, dt, ghost);
      if (p.pn) { if (r < .2) { leg(p); if (++p.pi >= p.pn) p.pn = 0; } else if (p.stuck > 1.2) { p.pn = 0; p.tries++; } break; }
      if (gx !== p.hx || gz !== p.hz) { if (r < .5) { p.ti--; leg(p); } else if (p.stuck > 1.2) p.ti = 0; break; }
      if (p.stuck > 1 && r < 1.5) p.near = true;      // 只差一步：家門口擠著攤子，側身過去
      if (p.stuck > 1.1) {      // 走不直：找一條路；真的沒有路，就站著等主角看向別處再歸位
        if (!XX.sphereVisible || !XX.sphereVisible(q.x, q.y + .9, q.z, 1.2)) { clear(p); return; } p.move = false; p.stuck = 1.11;
        if (p.tries < 3) { if (SR.p && SR.p !== p && (SR.p.st !== 'return' || clock - SR.t > .5)) SR.p = null; if (SR.p === p) findStep(p); else if (!SR.p) findBegin(p); break; }
        if (p.lost < 25) { p.lost += dt; break; } p.t = max(p.t, 46); p.stuck = 0; }
      if (r < .08) { p.move = false; const dy = angd(p.hyaw, q.yaw); q.yaw += clamp(dy, -4 * dt, 4 * dt); if (abs(dy) < .08) { if (p.fol && p.fol.st !== 'idle') { if (!p.back) { p.back = true; p.t = 0; } } else { clear(p); return; } } }
      break; }
  }
  if (p.it) p.it.rxAway = hypot(q.x - p.hx, q.z - p.hz) > (p.stay ? 2.4 : 1.6);
  if (p.taken) { setPose(p, dt); A.apply(p, dt); }
}
const again = p => { p.t0 = .05; p.goal = p.back = p.cornered = p.wait = false; p.plan = -1; p.legs = 0; to(p, 'notice'); };
// 從現在的位置能不能直直走到家
const straight = p => { const q = p.rx, dx = p.hx - q.x, dz = p.hz - q.z, d = hypot(dx, dz); return d < 1 || march(q.x, q.y, q.z, atan2(dx, dz), d) > d - 1; };
// 找路回家：被攤子、欄杆、屋角擋住的人才用。全體共用一份格子（每格 .6 公尺），一次替一個人找，每幀只走 80 步，不配置記憶體
const NG = 101, CS = .6, N2 = NG * NG, SR = { p: null, t: 0, ox: 0, oz: 0, k: 0, n: 0 }, gG = new Float32Array(N2), gY = new Float32Array(N2), gF = new Int32Array(N2), gO = new Int32Array(N2), gC = new Int32Array(N2), hI = new Int32Array(N2 * 4), hF = new Float32Array(N2 * 4);
function hPush(i, f) { let n = SR.n; if (n >= hI.length) return; SR.n++; while (n > 0) { const u = (n - 1) >> 1; if (hF[u] <= f) break; hF[n] = hF[u]; hI[n] = hI[u]; n = u; } hF[n] = f; hI[n] = i; }
function hPop() { const top = hI[0], n = --SR.n, f = hF[n], v = hI[n]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && hF[c + 1] < hF[c]) c++; if (hF[c] >= f) break; hF[i] = hF[c]; hI[i] = hI[c]; i = c; } hF[i] = f; hI[i] = v; return top; }
function findBegin(p) { const q = p.rx; SR.p = p; SR.t = clock; SR.k++; SR.n = 0; SR.ox = (q.x + p.hx) / 2 - NG * CS / 2; SR.oz = (q.z + p.hz) / 2 - NG * CS / 2; const x = Math.round((q.x - SR.ox) / CS), z = Math.round((q.z - SR.oz) / CS); if (x < 0 || z < 0 || x >= NG || z >= NG) return; const i = z * NG + x; gO[i] = SR.k; gG[i] = 0; gY[i] = q.y; gF[i] = -1; hPush(i, 0); }
const findEnd = (p, ok) => { SR.p = null; if (!ok) p.tries = 9; };
function findStep(p) {
  SR.t = clock; const k = SR.k; for (let b = nWalk + 80; nWalk < b;) {
    if (!SR.n) { findEnd(p, false); return; } const i = hPop(); if (gC[i] === k) continue; gC[i] = k; const cx = i % NG, cz = (i / NG) | 0, x = SR.ox + cx * CS, z = SR.oz + cz * CS;
    if (hypot(x - p.hx, z - p.hz) < 1.1) {      // 到了：從終點往回收成轉折點
      const T = p.path || (p.path = new Float64Array(128)); let n = 0, a = i, ld = 0; for (let m = i; m >= 0; m = gF[m]) n++; const all = n; let w = 0; n = 0; for (let m = i; m >= 0; m = gF[m]) { const d = gF[m] - m; if (d !== ld || gF[m] < 0) w++; ld = d; }
      const skip = max(0, w - 64); let at = min(w, 64); ld = 0; for (let m = i; m >= 0; m = gF[m]) { const d = gF[m] - m; if (d !== ld || gF[m] < 0) { n++; if (n > skip) { at--; T[at * 2] = SR.ox + (m % NG) * CS; T[at * 2 + 1] = SR.oz + ((m / NG) | 0) * CS; } } ld = d; }
      p.pn = min(w, 64); p.pi = p.pn > 1 ? 1 : 0; p.ti = 0; leg(p); findEnd(p, all > 0); return; }
    for (let e = 0; e < 8; e++) {
      const dx = e < 4 ? (e < 2 ? (e ? -1 : 1) : 0) : (e & 1 ? -1 : 1), dz = e < 4 ? (e < 2 ? 0 : e & 1 ? -1 : 1) : (e & 2 ? -1 : 1), u = cx + dx, v = cz + dz; if (u < 0 || v < 0 || u >= NG || v >= NG) continue; const j = v * NG + u; if (gC[j] === k) continue;
      const L = e < 4 ? CS : CS * 1.4142, g = gG[i] + L; if (gO[j] === k && gG[j] <= g + 1e-4) continue; if (e > 3) { const m = walk(x + dx * CS / 2, z + dz * CS / 2, gY[i], L / 2); if (m !== m) continue; } const y = walk(x + dx * CS, z + dz * CS, gY[i], L); if (y !== y) continue;
      gO[j] = k; gG[j] = g; gY[j] = y; gF[j] = i; hPush(j, g + hypot(x + dx * CS - p.hx, z + dz * CS - p.hz) * 1.15); }
  }
}
const nearHome = p => hypot(p.rx.x - p.hx, p.rx.z - p.hz) < 4;
const threatNear = (x, y, z) => nearest(x, y, z, 1) !== null;
R.threatNear = threatNear;
function refuge(p) {
  const q = p.rx; if (p.te && hidden(q.x, q.y, q.z, p.te)) return true; if (W.isSafe && W.isSafe(q.x, q.z)) return true; for (const g of R.list) if (g !== p && g.cls !== 'mortal' && abs(g.y - q.y) < 3 && hypot((g.rx ? g.rx.x : g.x) - q.x, (g.rx ? g.rx.z : g.z) - q.z) < 3.5) return true; return false;
}
R.refuge = refuge;
function beginGuard(p) {
  const q = p.rx; p.goal = false; to(p, 'guard'); if (p.fixed || p.kind === 'crowd' || p.boat) return; if (p.sit) { const g = XX.groundY(q.x, q.z, q.y + 1); if (g > -1e4) q.y = g; return; }
  if (p.senior || p.td < 3) return;      // 站到妖物與凡人之間
  for (const m of R.list) if (m.cls === 'mortal' && abs(m.x - q.x) < 6 && abs(m.z - q.z) < 6 && hypot(m.x - p.tx, m.z - p.tz) < p.td + 1) { const a = atan2((p.tx + m.x) / 2 - q.x, (p.tz + m.z) / 2 - q.z), l = march(q.x, q.y, q.z, a, 1.5); if (l > .7) { p.goal = true; p.gx = END.x; p.gz = END.z; leg(p); } return; }
}

// =====================================================================================================
// 7. 每幀：威脅表 4 Hz、附近的人 2 Hz、每人約 4 Hz 輪流查看；沒有敵人也沒有人在反應時什麼都不做
// =====================================================================================================
let thT = 0, liT = 0, cur = 0, acc = 0;
R.scan = () => { threats(); liT = 0; };
function tick(dt) {
  const t0 = performance.now(), ON = CFG.on && R.on && XX.state !== 'title' && !(XX.interior && XX.interior.active) && !(XX.boat && XX.boat.film);
  if (!ON) { if (R.act.length) R.clearAll(); nTH = 0; R.list.length = 0; thT = 0; return; } if (XX.state === 'paused' || XX.state === 'menu' || !(dt > 0)) return;
  dt = min(dt, .1); clock += dt; if ((thT -= dt) <= 0) { thT = .25; threats(); }
  if (!nTH && !R.act.length) { liT = 0; if (R.list.length) R.list.length = 0; stat(t0); return; }
  treeCache(); if ((liT -= dt) <= 0) { liT = .5; R.gather(R.list); }
  budget = CFG.budget; const L = R.list, n = L.length;
  if (n && nTH) { acc += n * CFG.hz * dt; let k = min(n, acc | 0); acc -= acc | 0; while (k-- > 0) { cur = (cur + 1) % n; look(L[cur]); } }
  load = 0; for (let i = R.act.length - 1; i >= 0; i--) { const p = R.act[i]; if (!p) continue; load += p.st === 'hide' || p.st === 'guard' && !p.goal ? .25 : 1; if (!p.A.alive(p) || hypot(p.rx.x - P.x, p.rx.z - P.z) > CFG.drop || abs(p.rx.y - P.y) > 90) { clear(p); continue; } drive(p, dt); }
  rad = .3; stat(t0);
}
function stat(t0) { const s = R.stats; s.near = R.list.length; s.act = R.act.length; s.threats = nTH; s.js += (performance.now() - t0 - s.js) * .05; s.walk = nWalk; }
function look(p) {
  if (p.st !== 'idle' || clock < p.nextT || !p.A.alive(p) || !p.A.ready(p)) return; p.A.pos(p, PT); p.x = PT.x; p.y = PT.y; p.z = PT.z; const h = nearest(p.x, p.y, p.z, 0); if (!h) return;
  { const k = load / limit(); if (k > .5 && h.d > (h.e.boss || h.e.wb ? 30 : 14) * max(.45, 1.5 - k)) return; }      // 人多時先顧最近的：站在妖物跟前的人不能沒反應
  if (!(h.hot && h.d < 7) && blind(p.x, p.y, p.z, h.e)) return; HIT.e = h.e; start(p, h);
}
// 隔著牆看不見：低矮的攤子擋不住視線，所以量在胸口高度
function blind(x, y, z, e) { const s = XX.solid; if (!s || !s.blocked) return false; const dx = e.x - x, dz = e.z - z; for (let k = 1; k < 5; k++) { const t = k / 5; if (s.blocked(x + dx * t, z + dz * t, y + (e.y - y) * t + 1.1, .1)) return true; } return false; }
R._ = { clear, start, march, END, nearest, threats, hidden, blind, angd };
R.tick = tick;
// 對話打開時，跟主角說話的那個人立刻恢復原狀（tick 在選單中不跑）
let wasTalk = false;
function talkWatch() { const t = !!(XX.ui && XX.ui.talkOpen && XX.ui.talkOpen()); if (t && !wasTalk) for (let i = R.act.length - 1; i >= 0; i--) { const p = R.act[i]; if (p && hypot(p.hx - P.x, p.hz - P.z) < 5) clear(p); } wasTalk = t; }
XX.onReady(() => { XX.reg('tick', tick, 'react:tick'); XX.reg('lateTick', talkWatch, 'react:talk'); }, 'react');
