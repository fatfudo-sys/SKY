// 99-zr-intrude.js — 妖物闖入：煙雨鎮與宗門偶爾有一到三隻妖物闖進來，百姓走避、修仙者戒備；玩家可以出手，不理也會有人把牠們趕走
//   純本機的小事件（e.solo：不分享給其他玩家，也只追本機玩家）。不擋操作、沒有視窗、玩家沒有任何損失；鎮民不會受傷。
//   人的反應全部交給 XX.react；這裡只管：什麼時候來、從哪裡進來、怎麼走、什麼時候走、謝禮。說明見 docs/modules/intrude.md
//   安全區的規則只對這幾隻放寬：e.T 是原種類的衍生物件，多一個 guest { foot, stand, drive }，70-enemies.js 遇到 guest 才改問這裡。
//   API XX.intrude { cfg, on, start('town'|'sect', {n, type, now}), stop(), why(), at(), ev, state(), mark(), _ }
const XX = window.XX; if (!XX || !XX.game || !XX.enemySys || !XX.enemySys.net || !XX.react || !XX.world) return;
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math, TAU = PI * 2, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, among = (a, b) => a + rnd() * (b - a), pick = L => L[(rnd() * L.length) | 0];
const P = S.player, PL = XX.player, W = XX.world, WT = W.town, ES = XX.enemySys, N = ES.net, R = XX.react, TL = XX.townLife || null, C = XX.combat;
const tryq = f => { try { return f(); } catch (e) { return undefined; } }, ui = (f, ...a) => { try { XX.ui[f](...a); } catch (e) { /* hud */ } };
const CFG = {
  first: { town: [240, 420], sect: [360, 600] },        // 第一次：在該地待滿幾秒
  gap: { town: [720, 1200], sect: [1200, 2100] },       // 之後每隔幾秒（只算待在該地的時間）
  other: 300,                                            // 一地剛發生過，另一地至少再等這麼久
  stay: [54, 72], mortal: [40, 52], long: 200,           // 妖物待多久才被趕走；凡人玩家較短；一直在打時的上限
  calm: 4, retry: 20, cap: 3,                            // 時候到了要先安靜幾秒；找不到入口時幾秒後再試；每天幾次有謝禮
  lowHp: .5, mercy: .3, near: 6.5, idle: 2.6, hp: .62, atk: .5, budget: 44, away: 78
};

// =====================================================================================================
// 1. 兩個地方：入口、不准踏入的地方、可能出現的妖物
// =====================================================================================================
// 入口只寫大概位置，實際的點由格子找路確認走得到。w：水邊，f：藥圃花圃、林邊
const PLACE = {
  town: {
    name: '鎮裡', folk: '鎮民', r: 0,
    gates: [[-43, -236, '鎮西街口'], [0, -209, '下山道口'], [44, -233, '後街北口'], [-11.3, -262, '鎮前街尾'], [35, -274, '後街'], [28, -326, '後街南口'], [-28, -300, '中洲街西'], [26, -300, '廊橋巷口'], [30, -262, '玉帶巷口'], [-32, -330, '西園草邊', 'f'], [-52, -276, '西園草邊', 'f'], [44, -262, '東郊草坡', 'f'],
      [13.6, -230, '玉帶河岸', 'w'], [2, -262, '玉帶河岸', 'w'], [9, -262, '玉帶河岸', 'w'], [-4, -290, '玉帶河岸', 'w'], [5, -290, '玉帶河岸', 'w'], [-6, -322, '玉帶河岸', 'w'], [-28, -290, '西河岸邊', 'w'], [-34, -318, '西河岸邊', 'w'], [10, -345, '南湖岸邊', 'w'], [-22, -340, '南湖岸邊', 'w']],
    mobs: [['huilang', 3, '', 3], ['yezhu', 3, '', 2], ['qinghu', 2, '', 2], ['shichan', 5, 'w', 2], ['qz_frost_spirit', 2, 'w', 1, 14], ['mozhu', 1, 'f', 2]],
    off: (x, z) => !!(WT && WT.lotAt(x, z, .1)),
    in: (x, z) => !!(WT && WT.isTown(x, z))
  },
  sect: {
    name: '宗門', folk: '同門', r: 46,
    gates: [[0, -62, '山門前'], [-5, -60, '山門前'], [5, -60, '山門前'], [44, 6, '渡雲橋頭'], [-30, 38, '後山徑口'], [-41, -2, '觀瀑台邊', 'f'], [-34, 22, '花圃後頭', 'f'], [-36, -20, '丹房後頭', 'f'], [34, -26, '煉器坊後頭'], [33, 24, '膳堂後頭'], [-14, -42, '神道旁'], [16, -42, '神道旁']],
    mobs: [['qinghu', 3, '', 2], ['huilang', 2, '', 3], ['zhuling', 3, 'f', 2], ['mozhu', 2, 'f', 2], ['yezhu', 2, '', 1], ['jiankui', 1, '', 1, 14], ['bingpo', 1, '', 1, 14]],
    off: (x, z) => { const q = W.route && W.route.plaza && W.route.plaza.ring || { x: 17, z: -18, r: 8 }; if (hypot(x - q.x, z - q.z) < q.r + 2.5) return true; for (const b of (XX.arch && XX.arch.buildings) || []) if (b.id !== 'gate' && b.kind !== 'gate' && b.r < 30 && hypot(x - b.x, z - b.z) < b.r * .62) return hypot(b.x, b.z + 51) > 2; return false; },
    in: (x, z) => hypot(x, z) < 52 || abs(x) < 9 && z > -70 && z < -48
  }
};
const NOTE = {      // 一行提示：{w} 入口、{m} 妖物、{n} 數量
  town: ['「{w}有妖！」——{n}{m}闖進鎮裡來了。', '{w}傳來驚叫聲：{n}{m}鑽進鎮裡了。', '有人邊跑邊喊：「{n}{m}從{w}進來了！」'],
  water: ['水聲一響，{n}{m}從{w}爬了上來。', '{w}有人驚叫：水裡鑽出了{n}{m}！'],
  sect: ['{w}示警：{n}{m}闖進宗門了。', '不知哪裡逃出來的{n}{m}，從{w}竄了進來。', '{w}有妖氣——{n}{m}溜進宗門了。']
};
const SAY = {
  thankTown: ['多謝大俠！', '虧得有你在，不然可怎麼辦！', '好身手！改日來家裡喝碗茶。', '嚇死人了……多謝，多謝！', '恩人哪！'], thankSect: ['多謝師兄師姐相救！', '有勞道友出手。', '好俊的身手。', '剛才真嚇壞我了，多謝！'], thankPeer: ['好身手！', '有勞道友出手。', '乾淨俐落，佩服。', '這一手漂亮，多謝了。'],
  drive: ['妖物，滾出去！', '還敢往裡闖？退！', '鎮上不是你該來的地方！'], driveSect: ['宗門重地，豈容妖物放肆！', '退下！', '念你修行不易，速速離去。'], gong: ['噹！噹！噹！——守鎮的來了！', '拿鋤頭來！大夥兒一起趕！', '敲鑼！快敲鑼！']
};
const NUM = ['', '一隻', '兩隻', '三隻'];

// =====================================================================================================
// 2. 進度（存檔鍵 intrude：各地還差幾秒、今天領過幾次謝禮）。進行中的事件不存
// =====================================================================================================
const today = () => { const d = new Date(); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
function SV() { let v = XX.save.get('intrude', null); if (!v || typeof v !== 'object' || !v.left) { v = { left: {}, day: 0, n: 0 }; XX.save.set('intrude', v); } if (v.day !== today()) { v.day = today(); v.n = 0; } return v; }
const keep = () => { try { XX.save.set('intrude', SV()); } catch (e) { /* storage */ } };
const mortal = () => !!tryq(() => XX.realm.ready && XX.realm.isMortal()), power = () => max(1, +tryq(() => XX.realm.ready ? XX.realm.P() : PL.lv) || PL.lv || 1);
const taught = () => !TL || !!tryq(() => TL.joined()) || (tryq(() => TL.state.main) | 0) >= 8;      // 開頭那段教學做完了（鎮上主線走到「登仙之路」，或已入宗）

const I = XX.intrude = { cfg: CFG, on: true, ev: null, places: PLACE };
I.state = SV;
I.enabled = () => I.on && !(XX.hud && XX.hud.settings && XX.hud.settings.intrude === false);
I.at = () => { if (XX.interior && XX.interior.active || abs(P.y - XX.groundY(P.x, P.z, P.y + 1)) > 12) return ''; if (PLACE.town.in(P.x, P.z)) return 'town'; if (PLACE.sect.in(P.x, P.z) && P.y > 100 && tryq(() => !TL || TL.joined())) return 'sect'; return ''; };

/** 現在為什麼不能發生；'' ＝可以。soft：事件進行中用，只看會打斷它的大事 */
I.why = function (soft) {
  const IN = XX.interior, G = XX.saga, L = XX.route && XX.route.life; if (XX.state === 'title') return '標題'; if (PL.dead || XX.state === 'dead') return '倒下了'; if (IN && (IN.active || IN.busy)) return '在室內'; if (XX.wei && XX.wei.on) return '圍山';
  if (G && (G.fight || G.run)) return '劇情戰鬥'; if (tryq(() => L.duel()) || tryq(() => XX.spar.busy())) return '比試'; if (tryq(() => XX.tower.busy()) || tryq(() => XX.mijing.run || XX.mijing.busy()) || tryq(() => XX.modi.busy())) return '試煉'; if (tryq(() => XX.realm.busy())) return '衝關';
  if (XX.boat && (XX.boat.film || XX.boat.fly && XX.boat.fly.on)) return '飛舟'; if (XX.cam && XX.cam.staged) return '過場'; if (tryq(() => XX.home.dawn.state.on)) return '過場'; { const w = XX.worldBoss, b = tryq(() => w.boss()); if (tryq(() => typeof w.engaged === 'function' ? w.engaged() : w.engaged) || b && hypot(b.x - P.x, b.z - P.z) < 150) return '世界首領'; }
  if (tryq(() => XX.creator.isOpen())) return '捏臉'; if (soft) return '';
  if (XX.state !== 'play' || tryq(() => XX.ui.isOpen && XX.ui.isOpen())) return '選單'; if (tryq(() => XX.ui.talkOpen()) || document.querySelector('#xhCards.on')) return '對話'; if (XX.move && Object.keys(XX.move.locks).length) return '不能動';
  if (ES.inCombat > 0 || XX.fight && XX.fight.on) return '戰鬥中'; if (PL.hp < PL.hpMax * CFG.lowHp) return '氣血不足'; if (P.fly || P.air || P.swim || P.onRaft) return '不在地上'; if (PL.meditating) return '打坐'; if (tryq(() => XX.home.going())) return '回府';
  if (TL && (tryq(() => TL.gathering()) || tryq(() => TL.drill().on) || tryq(() => TL.lesson().on >= 0) || tryq(() => TL.crateMobs().length))) return '忙著'; if (still < 6) return '剛到'; return '';
};

// =====================================================================================================
// 3. 地面與找路：從人多的地方往外淹一張格子，入口、逛的地方、退路全部用同一張
// =====================================================================================================
const NG = 121, CS = .8, N2 = NG * NG, G_ = { x0: 0, z0: 0, h: 0, t: 0, done: false, c: 0 }; let gY = null, gP = null, gD = null, gQ = null;
const NB = [1, -1, NG, -NG, NG + 1, NG - 1, -NG + 1, -NG - 1];
let PLC = null;      // 目前的地方
// 身體不貼牆：R.walk 查地面、水、牆、樹、碰撞體，再多留一點寬度
function ok(x, z, y, len, r) { if (!PLC || PLC.off(x, z) || !PLC.in(x, z)) return NaN; const g = R.walk(x, z, y, len); return g === g && XX.solid.blocked(x, z, g, r || .5) ? NaN : g; }
function floodBegin(x, z, y) { if (!gY) { gY = new Float32Array(N2); gP = new Int32Array(N2); gD = new Float32Array(N2); gQ = new Int32Array(N2); } gD.fill(-1); G_.x0 = x - (NG >> 1) * CS; G_.z0 = z - (NG >> 1) * CS; const c = (NG >> 1) * NG + (NG >> 1); G_.c = c; gY[c] = y; gP[c] = -1; gD[c] = 0; gQ[0] = c; G_.h = 0; G_.t = 1; G_.done = false; }
function flood(n) {      // n：這一格最多試幾個落腳點
  while (n > 0) {
    if (G_.h >= G_.t) { G_.done = true; return true; } const i = gQ[G_.h++], cx = i % NG, cz = (i / NG) | 0; if (cx < 1 || cz < 1 || cx > NG - 2 || cz > NG - 2) continue; const x = G_.x0 + cx * CS, z = G_.z0 + cz * CS;
    for (let k = 0; k < 8; k++) { const j = i + NB[k]; if (gD[j] >= 0) continue; if (k > 3) { const dx = NB[k] > 0 ? NB[k] - NG : NB[k] + NG; if (gD[i + dx] < 0 || gD[i + NB[k] - dx] < 0) continue; } n--; const L = k < 4 ? CS : CS * 1.4142, y = ok(G_.x0 + (j % NG) * CS, G_.z0 + ((j / NG) | 0) * CS, gY[i], L); if (y !== y) continue; gY[j] = y; gP[j] = i; gD[j] = gD[i] + L; gQ[G_.t++] = j; }
  }
  return false;
}
const cX = i => G_.x0 + (i % NG) * CS, cZ = i => G_.z0 + ((i / NG) | 0) * CS;
function cell(x, z, r) { const a = Math.round((x - G_.x0) / CS), b = Math.round((z - G_.z0) / CS), m = Math.ceil((r || 1.6) / CS); let q = -1, bd = 1e9; for (let v = b - m; v <= b + m; v++) for (let u = a - m; u <= a + m; u++) { if (u < 0 || v < 0 || u >= NG || v >= NG) continue; const i = v * NG + u; if (gD[i] < 0) continue; const d = hypot(cX(i) - x, cZ(i) - z); if (d < bd) { bd = d; q = i; } } return bd <= (r || 1.6) + .6 ? q : -1; }
// 兩格之間的路：各自往中心走，在會合處接起來
const MARK = new Map();
function route(a, b) { if (a < 0 || b < 0) return null; const A = []; MARK.clear(); for (let i = a; i >= 0; i = gP[i]) { MARK.set(i, A.length); A.push(i); } const B = []; let i = b; while (i >= 0 && !MARK.has(i)) { B.push(i); i = gP[i]; } if (i < 0) return null; A.length = MARK.get(i) + 1; return A.concat(B.reverse()); }
// 鏡頭看得到嗎：在畫面外、或被牆擋住都算看不到
function seen(x, y, z, h) {
  const c = S.cam, fx = sin(c.yaw), fz = cos(c.yaw), D = (c.dist || 6) + 1, ex = P.x - fx * D, ez = P.z - fz * D, dx = x - ex, dz = z - ez, d = hypot(dx, dz); if (d > 95) return false;
  if ((dx * fx + dz * fz) / (d || 1) < .32 && !(XX.sphereVisible && XX.sphereVisible(x, y + .7, z, 2.2))) return false;
  const y0 = P.y + 2.2, y1 = y + (h || 1); let n = 0; for (let k = 1; k < 24; k++) { const t = k / 24; if (d * (1 - t) < .9) break; if (XX.solid.blocked(ex + dx * t, ez + dz * t, y0 + (y1 - y0) * t, .12)) { if (++n > 1) return false; } } return true;
}
I._seen = seen;

// =====================================================================================================
// 4. 每一隻：從入口走進來、在人附近亂逛、玩家靠近才動手、被趕就跑
// =====================================================================================================
// 不從人身上走過去：離人太近而且還更靠近，就算站不得（會自己繞開；窄處被人堵住一會兒之後，側身擠過去）
function bump(e, x, z) { const g = e.T.guest; if (g && g.thru > 0) return false; const L = R.list, m = .75 + min(.6, (e.r || .5)); for (let i = 0; i < L.length; i++) { const p = L[i], q = p.rx || p, dx = q.x - x, dz = q.z - z; if (dx < m && dx > -m && dz < m && dz > -m && abs(q.y - e.y) < 2.2) { const d = hypot(dx, dz); if (d < m && d < hypot(q.x - e.gx, q.z - e.gz) - 1e-4) return true; } } return false; }
function guest(e, T) {
  const g = {
    e, y: e.y, r: clamp(e.r || .5, .35, .6), mode: 'in', path: null, pi: 0, wait: 0, stuck: 0, fade: 0, goal: -1,
    foot(x, z) { const h = XX.groundY(x, z, g.y + .6); if (h > -1e4 && abs(h - g.y) < 1.6) g.y = h; return g.y + (T.hover || 0); },
    stand(x, z, len) { if (bump(e, x, z)) return false; const y = ok(x, z, g.y, max(len || .3, hypot(x - e.x, z - e.z)), g.r); if (y === y) return true; const c = ok(e.x, e.z, g.y, .3, g.r); return c !== c && !PLC.off(x, z) && abs(XX.groundY(x, z, g.y + .6) - g.y) < .5 && !XX.solid.blocked(x, z, g.y, .3); },      // 已經擠在牆邊時放寬，讓牠走得出來
    drive(_, dt, kb) { think(g, e, dt, kb); }
  };
  return g;
}
function follow(g, e, sp, dt) {      // 沿著 g.path 走；走完回傳 true
  const L = g.path; if (!L || g.pi >= L.length) return true; let k = min(L.length - 1, g.pi + 2); const x = cX(L[k]), z = cZ(L[k]);
  while (!(g.direct > 0) && g.pi < L.length - 1 && hypot(cX(L[g.pi]) - e.x, cZ(L[g.pi]) - e.z) < 1.3) g.pi++; if (g.pi >= L.length - 1 && hypot(x - e.x, z - e.z) < .9) return true;
  // 走不動的時候（大塊頭在牆角被推來推去）：直接踩著格子走，格子每一格都量過是站得住的
  if ((g.pt = (g.pt || 0) + dt) > .7) { const m = hypot(e.x - g.px, e.z - g.pz); g.px = e.x; g.pz = e.z; g.pt = 0; if (m < sp * .2) { g.direct = 1.4; g.stuck += .7; } else g.stuck = max(0, g.stuck - .5); if (g.stuck > 1.3 && !(g.thru > 0)) g.thru = 1.8; }
  if (g.thru > 0) g.thru -= dt;
  if (g.direct > 0) { g.direct -= dt; let j = g.pi, u = cX(L[j]) - e.x, v = cZ(L[j]) - e.z, d = hypot(u, v); if (d < .25 && j < L.length - 1) { j = ++g.pi; u = cX(L[j]) - e.x; v = cZ(L[j]) - e.z; d = hypot(u, v); } if (d > .02 && !bump(e, e.x + u / d * .3, e.z + v / d * .3)) { const s = min(d, sp * dt); e.x += u / d * s; e.z += v / d * s; e.ph += s * e.T.stride; e.mvT = clamp(sp / max(1, e.T.speed), .35, 1.2); face(e, cX(L[j]), cZ(L[j]), dt * 1.6); } if (g.stuck < 3) return false; }
  else if (N.move(e, x, z, sp, dt)) return false; else if ((g.block = (g.block || 0) + dt) > .3) { g.block = 0; g.direct = 1.4; }
  if (g.stuck > 1) { const c = cell(e.x, e.z, 3), t = L[L.length - 1], q = c >= 0 && route(c, t); if (q) { g.path = q; g.pi = 0; } if (g.stuck > 2.2 && c >= 0) { const s = 2.5 * dt, u = cX(c) - e.x, v = cZ(c) - e.z, d = hypot(u, v); if (d > .05) { e.x += u / d * min(d, s); e.z += v / d * min(d, s); e.gx = e.x; e.gz = e.z; } if (d < .1) g.stuck = 0; } }
  return false;
}
const go = (g, i) => { const c = cell(g.e.x, g.e.z, 3); g.path = route(c, i); g.pi = 0; g.stuck = 0; return !!g.path; };
function think(g, e, dt, kb) {
  const V = I.ev, T = e.T; e.state = 'idle'; e.stT = 0; e.hx = e.x; e.hz = e.z; if (!V) return; g.t = (g.t || 0) + dt;
  if (g.mode !== 'flee' && e.hp < e.hpMax && XX.time - e.hitT > 5) e.hp = min(e.hpMax, e.hp + e.hpMax * .08 * dt);
  if (g.shy > 0) g.shy -= dt; if (kb || e.rooted) return; const wander = T.speed * .34, trot = clamp(T.speed * .55, 2.3, 3.6);
  if (g.mode !== 'flee' && !V.mortal && !V.mercy && !(g.shy > 0) && !(PL.stealth) && e.noAggroT <= 0 && e.dist < (V.idle > 6 ? CFG.idle : CFG.near) && abs(P.y - g.y) < 2.5 && !PL.dead && !(XX.ui.talkOpen && XX.ui.talkOpen())) { ES.aggro(e); return; }
  switch (g.mode) {
    case 'in': if (follow(g, e, trot, dt) || people(e, 5.5) || g.stuck > 5) { g.mode = 'prowl'; g.wait = .6 + rnd(); g.path = null; } break;
    case 'prowl': {
      if (g.wait > 0) { g.wait -= dt; if (g.wait > .1 && hugging(e)) { g.wait = .1; g.thru = 1.2; } return; } if (g.path) { if (follow(g, e, g.fast ? trot : max(1.1, wander), dt) || g.stuck > 4) { g.path = null; g.wait = 1.2 + rnd() * 2.4; } return; }
      const H = V.hub; if (H && hypot(H.x - e.x, H.z - e.z) > 12 && go(g, H.i)) { g.path.length = max(2, g.path.length - 6 - ((rnd() * 4) | 0)); g.fast = true; break; }      // 後半段逛到有守衛的地方去
      let b = -1, bs = -1e9; for (let k = 0; k < 7; k++) { const i = near(e, 4, 13); if (i < 0) continue; const x = cX(i), z = cZ(i); let s = (H ? -abs(hypot(H.x - x, H.z - z) - 5) * .3 : -abs(gD[i] - 6) * .12) + rnd() * 2; for (const p of R.list) if (p.cls === 'mortal' && abs(p.y - gY[i]) < 2) { const d = hypot(p.x - x, p.z - z); if (d < 6) s += (6 - d) * .5; if (d < 1.9) s -= d < 1.3 ? 40 : 5; } for (const o of V.mobs) if (o !== e && o.alive && hypot(o.x - x, o.z - z) < 2.5) s -= 3; if (hypot(P.x - x, P.z - z) < 8.5) s -= 6; if (s > bs) { bs = s; b = i; } }
      g.fast = b >= 0 && gD[b] > 20 || rnd() < .3; if (b < 0 || !go(g, b)) g.wait = 1; break; }
    case 'guard': if (follow(g, e, trot, dt)) { const p = V.guard; if (p) face(e, (p.rx || p).x, (p.rx || p).z, dt); } break;      // 走到守衛面前，等他出聲
    case 'flee': flee(g, e, dt); break;
  }
}
const face = (e, x, z, dt) => { let d = (atan2(x - e.x, z - e.z) - e.yaw) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; e.yaw += clamp(d, -5 * dt, 5 * dt); };
const people = (e, r) => { for (const p of R.list) if (p.cls === 'mortal' && abs(p.y - e.y) < 2.5 && hypot(p.x - e.x, p.z - e.z) < r) return true; return false; };
const hugging = e => { for (const p of R.list) { const q = p.rx || p, dx = q.x - e.x, dz = q.z - e.z; if (dx * dx + dz * dz < .5 && abs(q.y - e.y) < 2) return true; } return false; };      // 停下來時挨著人：馬上走開
function near(e, r0, r1) { const c = cell(e.x, e.z, 3), far = I.ev && I.ev.hub ? 1e9 : max(26, c >= 0 ? gD[c] + 3 : 0); for (let k = 0; k < 6; k++) { const a = rnd() * TAU, r = among(r0, r1), i = cell(e.x + sin(a) * r, e.z + cos(a) * r, .8); if (i >= 0 && gD[i] < far) return i; } return -1; }
// 逃：挑離玩家遠、鏡頭看不到的入口；一離開視線就淡掉
function exitFor(e, bad) { const V = I.ev; let b = null, bs = -1e9; for (const q of V.exits) { if (q === bad) continue; const d = hypot(q.x - e.x, q.z - e.z), p = hypot(q.x - P.x, q.z - P.z); const s = min(p, 45) - abs(d - 22) * .5 - (seen(q.x, q.y, q.z) ? 18 : 0) + (cos(atan2(q.x - e.x, q.z - e.z) - atan2(P.x - e.x, P.z - e.z)) > .7 ? -14 : 0) + rnd() * 3; if (s > bs) { bs = s; b = q; } } return b; }
function scare(e) { const g = e.T.guest; if (!e.alive || g.mode === 'flee') return; if (e.strike || e.cur) N.cancel(e); e.aggro = false; e.state = 'idle'; g.mode = 'flee'; g.t = 0; g.hid = 0; g.tries = 0; g.exit = exitFor(e); g.path = null; if (g.exit) go(g, g.exit.i); }
function flee(g, e, dt) {
  if (g.fade > 0) { g.fade += dt; e.bornT = XX.time - ES.tune.spawnT * max(.02, 1 - g.fade / .9); if (g.fade > .9) gone(e); return; }
  const end = !g.path || follow(g, e, clamp(e.T.speed * 1.05, 4.4, 7), dt), s = seen(e.x, e.y, e.z), d = hypot(e.x - P.x, e.z - P.z); g.hid = s ? 0 : (g.hid || 0) + dt;
  if (g.t > 2.5 && g.hid > .5 && d > 11) { gone(e); return; }
  if (end || g.stuck > 5) { if (g.tries++ < 2 && s && d < 24 && g.t < 12) { g.exit = exitFor(e, g.exit); if (g.exit && go(g, g.exit.i)) return; } g.fade = .01; }      // 一路都在畫面裡：化作一陣煙散去
  else if (g.t > 16 || g.t > 7 && s && d > 34) g.fade = .01;      // 不在廣場上來回跑給人看
  if (g.fade) tryq(() => XX.fx.burst(e.x, e.y + .5, e.z, 1.3, 'lilac', .6));
}
function gone(e) { e.left = true; try { ES.remove(e); } catch (er) { e.alive = false; } }

// =====================================================================================================
// 5. 事件：plan（找地方、淹格子）→ run（進來、逛、打）→ drive（有人出面）→ flee → 收尾
// =====================================================================================================
const say = (p, t) => { const q = p.rx || p; ui('floatText', q.x, q.y + 2.75 * (p.child ? .72 : 1), q.z, t, '#fff1c8', .86); };
function crowdSpot(skip) {      // 人最多、離玩家十來公尺到四十公尺的地方
  R.treeCache(); R.gather(R.list); let b = null, bs = -1e9; const L = R.list;
  for (const p of L) { if (p.cls !== 'mortal' || p.boat) continue; const d = hypot(p.x - P.x, p.z - P.z); if (d < 5 || d > 42 || abs(p.y - P.y) > 6 || !PLC.in(p.x, p.z)) continue; let s = -abs(d - 17) * .18 + rnd() * 3; for (const o of L) if (o !== p && abs(o.x - p.x) < 10 && abs(o.z - p.z) < 10) s += o.cls === 'mortal' ? .8 : .5; if (L.some(o => o.cls !== 'mortal' && !o.sit && abs(o.y - p.y) < 3 && hypot(o.x - p.x, o.z - p.z) < 20)) s += 2.4; if (s > bs) { const q = spotBy(p); if (q && !(skip && skip.some(k => hypot(k.x - q.x, k.z - q.z) < 2.5))) { bs = s; b = q; } } }
  return b;
}
function spotBy(p) { for (const r of [1.8, 2.6, 3.6]) for (let k = 0; k < 8; k++) { const a = k * PI / 4 + p.seed * 6, x = p.x + sin(a) * r, z = p.z + cos(a) * r, y = ok(x, z, p.y, r); if (y === y) return { x, z, y }; } return null; }
/** 立刻開始（測試、GM）：place 'town'|'sect'；o { n, type, force:true 不管擋下的條件 } → '' 成功，否則原因 */
I.start = function (place, o) {
  o = o || {}; if (I.ev) return '已有一場'; place = place || I.at(); if (!PLACE[place]) return '沒有這個地方'; if (I.at() !== place) return '不在' + PLACE[place].name; const w = o.force === false ? I.why() : I.why(true); if (w) return w;
  PLC = PLACE[place]; const c = crowdSpot(); if (!c) { PLC = null; return '附近沒有人'; } floodBegin(c.x, c.z, c.y);
  I.ev = { place, st: 'plan', t: 0, o, c, mobs: [], n: 0, dead: 0, exits: [], mortal: mortal(), p: power(), guard: null, lead: null, px: P.x, pz: P.z, idle: min(still, 10), stay: 0, note: '', paid: false, cap: SV().n >= CFG.cap, won: false }; return '';
};
let lastGate = '';
function choose(V) {      // 格子淹好了：入口與種類
  for (const q of PLC.gates) { const i = cell(q[0], q[1], 2.4); if (i >= 0 && gD[i] >= 14) V.exits.push({ i, x: cX(i), y: gY[i], z: cZ(i), n: q[2], k: q[3] || '', d: gD[i] }); }
  if (V.exits.length < 3) for (let k = 0; k < 160 && V.exits.length < 8; k++) { const i = gQ[(rnd() * G_.t) | 0]; if (gD[i] < 24 || V.exits.some(q => hypot(q.x - cX(i), q.z - cZ(i)) < 8)) continue; V.exits.push({ i, x: cX(i), y: gY[i], z: cZ(i), n: V.place === 'town' ? '巷口' : '林邊', k: '', d: gD[i] }); }
  const T = V.o.type, pool = PLC.mobs.filter(m => ES.types[m[0]] && (T ? m[0] === T : V.p >= (m[4] || 0))); let b = null, bs = -1e9;
  for (const q of V.exits) { const d = hypot(q.x - P.x, q.z - P.z); if (d < 18 || q.d < 16 || seen(q.x, q.y, q.z)) continue; if (!T && !pool.some(m => m[2] === q.k || !m[2] && q.k !== 'w')) continue; const s = -abs(q.d - 40) * .07 + rnd() * 6 - (q.k === 'w' ? 1.8 : 0) - (q.n === lastGate ? 4 : 0); if (s > bs) { bs = s; b = q; } }
  for (let k = 0; !b && k < 60; k++) { const i = gQ[(rnd() * G_.t) | 0], x = cX(i), z = cZ(i); if (gD[i] < 22 || gD[i] > 60 || PLC.r && hypot(x, z) < PLC.r * .7 || hypot(x - P.x, z - P.z) < 20 || seen(x, gY[i], z)) continue; b = { i, x, y: gY[i], z, n: V.place === 'town' ? '巷子裡' : '外牆邊', k: '', d: gD[i] }; }      // 平常的入口都在眼前：從看不見的邊角進來
  if (!b) return false; V.gate = b; lastGate = b.n; let L = T ? (pool.length ? pool : [[T, 1, '', 3]]) : pool.filter(m => m[2] === b.k && b.k || !m[2] && b.k !== 'w'), tot = 0; for (const m of L) tot += m[1]; let r = rnd() * tot; for (const m of L) if ((r -= m[1]) <= 0) { V.kind = m; break; } V.kind = V.kind || L[0];
  V.n = V.o.n || (V.mortal ? 1 : min(V.kind[3], rnd() < .45 ? 1 : rnd() < .7 ? 2 : 3)); return true;
}
function enter(V) {
  const type = V.kind[0], T0 = ES.types[type], near = []; for (let k = 0; k < G_.t && near.length < 40; k++) { const i = gQ[k]; if (gD[i] > V.gate.d - 5 && hypot(cX(i) - V.gate.x, cZ(i) - V.gate.z) < 4.2) near.push(i); } near.sort((a, b) => hypot(cX(a) - V.gate.x, cZ(a) - V.gate.z) - hypot(cX(b) - V.gate.x, cZ(b) - V.gate.z));
  const used = []; for (const i of near) { if (used.length >= V.n) break; if (used.some(u => hypot(cX(u) - cX(i), cZ(u) - cZ(i)) < 1.5) || seen(cX(i), gY[i], cZ(i)) || hypot(cX(i) - P.x, cZ(i) - P.z) < 16) continue; used.push(i); } if (!used.length) return false;
  const share = [1, 1, .72, .56][used.length], p = max(1, V.p - (V.p > 4 ? .4 : 0)), st = ES.stats(T0, p, false);
  for (const i of used) {
    const e = ES.spawn(type, cX(i), cZ(i), { p, rank: 1, prefix: false, scale: .98 }); if (!e) continue; const T = Object.create(T0); e.T = T; e.y = gY[i] + (T0.hover || 0); const g = T.guest = guest(e, T0); g.y = gY[i]; g.path = route(i, G_.c); g.wait = used.indexOf(i) * .5;
    e.solo = true; e.intrude = 1; e.noDrop = V.cap; e.name = T0.name; e.rankName = ''; e.leash = 60; e.giveUp = 22; e.top = e.y + e.h; e.gx = e.x; e.gz = e.z; e.yaw = atan2(V.c.x - e.x, V.c.z - e.z); e.bornT = XX.time - 9;
    e.hp = e.hpMax = max(1, Math.round(st.hp * CFG.hp * 1.35 * (1 + clamp((p - 22) / 16, 0, 1.6)) * share)); e.atk = +(st.atk * CFG.atk * (used.length > 1 ? .85 : 1)).toFixed(1); e.def = st.def; e.mdef = st.mdef; e.exp = V.cap ? 0 : Math.round(st.exp * share); e.stones = V.cap ? 0 : Math.round(st.stones * share);
    const hit = e.onHit; e.onHit = function (d, i) { if (g.mode === 'flee' || V.mortal || V.mercy || i && i.immune) { e.fl = min(1, e.fl + .7); return; } hit.call(e, d, i); }; V.mobs.push(e);
  }
  if (!V.mobs.length) return false; V.n = V.mobs.length; V.lead = V.mobs[0]; V.st = 'run'; V.t = 0; const s = V.mortal ? CFG.mortal : CFG.stay; V.stay = among(s[0], s[1]);
  const L = V.kind[2] === 'w' && V.gate.k === 'w' ? NOTE.water : NOTE[V.place]; V.note = pick(L).replace('{w}', V.gate.n).replace('{m}', T0.name).replace('{n}', NUM[V.n]) + (V.mortal ? '先避一避。' : ''); ui('toast', V.note); XX.emit('intrudeStart', V.place, type, V.n); return true;
}
const calmDown = e => { if (e.strike || e.cur) N.cancel(e); e.aggro = false; e.state = 'idle'; e.T.guest.mode = 'prowl'; e.T.guest.path = null; e.T.guest.wait = 0; };
const left = V => { let n = 0; for (const e of V.mobs) if (e.alive) n++; return n; };
function finish(kind) {      // kind：win 打退、driven 被趕走、其餘是中途收掉
  const V = I.ev; if (!V) return; for (const e of V.mobs) if (e.alive) gone(e); I.ev = null; I.last = { place: V.place, kind, n: V.n, dead: V.dead, t: V.t, note: V.note, type: V.kind && V.kind[0] };
  if (V.st === 'plan') { const s = SV(); s.left[V.place] = max(s.left[V.place] || 0, CFG.retry); } else { const s = SV(), o = V.place === 'town' ? 'sect' : 'town', c = CFG.gap[V.place]; s.left[V.place] = among(c[0], c[1]); if (s.left[o] != null) s.left[o] = max(s.left[o], CFG.other); keep(); XX.emit('intrudeEnd', V.place, kind, V.n); }
}
I.stop = () => { TH = null; finish('stopped'); };

// 有人出面：最近的守衛或修仙者；妖物先被引到他面前。附近沒有這樣的人，就是百姓敲鑼
const steady = (p, e) => !(p.cls === 'mortal' || p.sit && !p.senior || p.boat || abs(p.y - e.y) > 4);
function hubFor(V) {      // 鎮上的守衛不多：逛到一半，往最近的那一位那邊走，讓他有機會出面；身邊已經有人就不用
  const e = V.mobs.find(e => e.alive); if (!e) return null; const c0 = cell(e.x, e.z, 3); let b = null, bd = 95;
  for (const p of R.list) { if (!steady(p, e)) continue; const q = p.rx || p, d = hypot(q.x - e.x, q.z - e.z); if (d < 13) return null; if (d > 70) continue; const i = cell(q.x, q.z, 3.2), L = i >= 0 && route(c0, i); if (!L) continue; const s = L.length * CS + hypot(q.x - P.x, q.z - P.z) * .5; if (s < bd) { bd = s; b = { i, x: cX(i), z: cZ(i) }; } }
  return b;
}
function callGuard(V) {
  const e = V.mobs.find(e => e.alive); V.st = 'drive'; V.dt = 0; V.said = 0; let b = null, bd = 36; const c0 = cell(e.x, e.z, 3); for (const p of R.list) { if (!steady(p, e)) continue; const q = p.rx || p, d0 = hypot(q.x - e.x, q.z - e.z); if (d0 > bd) continue; const L = route(c0, cell(q.x, q.z, 3.2)); if (!L) continue; const d = max(d0, L.length * CS) - (p.st === 'guard' ? 6 : 0); if (d < bd) { bd = d; b = p; } }      // 照走得到的路算遠近
  V.guard = b; if (!b) return; const q = b.rx || b;
  for (const m of V.mobs) if (m.alive && !m.aggro) { const g = m.T.guest, c = cell(q.x, q.z, 3.2), L = route(cell(m.x, m.z, 3), c); if (!L) continue; let k = L.length - 1; while (k > 0 && hypot(cX(L[k]) - q.x, cZ(L[k]) - q.z) < 4.7) k--; L.length = k + 1; g.path = L; g.pi = 0; g.mode = 'guard'; g.stuck = 0; }
}
function drive(V, dt) {
  V.dt += dt; const p = V.guard, q = p && (p.rx || p); let e = null, d = 99; for (const m of V.mobs) if (m.alive) { const k = q ? hypot(q.x - m.x, q.z - m.z) : 98; if (k < d) { d = k; e = m; } } if (!e) return;
  if (!V.said && (!p && V.dt > .8 || p && (d < 8.5 && p.st === 'guard' && V.dt > 1 || V.dt > 13))) {
    V.said = V.dt; if (p && d < 20) { V.by = p.name || ''; say(p, pick(V.place === 'town' ? SAY.drive : SAY.driveSect)); if (p.st === 'guard' && !p.sit && !p.fixed && p.kind !== 'crowd' && !p.boat) { const a = atan2(e.x - q.x, e.z - q.z); R._.march(q.x, q.y, q.z, a, clamp(d - 3.6, 0, 3.6)); if (R._.END.l > .7) { p.goal = true; p.gx = R._.END.x; p.gz = R._.END.z; p.gy = R._.END.y; p.nd = 1e9; p.stuck = 0; p.t = 0; } } }
    else { let m = null, md = 26; for (const o of R.list) if (o.cls === 'mortal' && !o.child) { const u = o.rx || o, k = hypot(u.x - e.x, u.z - e.z); if (k < md && k > 5) { md = k; m = o; } } if (m) say(m, pick(V.place === 'town' ? SAY.gong : SAY.driveSect)); V.guard = null; }
  }
  if (V.said && V.dt - V.said > (V.guard ? 1.5 : .8)) { if (V.guard) { const u = p.rx || p; tryq(() => XX.fx.ring({ x: u.x, y: u.y + .1, z: u.z, r: 5.5, element: 'holy_zen', dur: .8, a: .7 })); } V.st = 'flee'; V.dt = 0; for (const m of V.mobs) scare(m); }
}
// 打退之後：人慢慢回來，一兩個人道謝，第一個人把謝禮塞給你
let TH = null;
function reward(place, n) {
  const s = SV(); if (s.n >= CFG.cap) return ''; s.n++; keep(); const out = [], pw = power(), st = Math.round((2 + pw * .7) * (2 + n * .5)); tryq(() => { C.addStones(st); out.push('靈石 +' + st); });
  if (TL) { if (place === 'town') { const c = 8 + n * 4; tryq(() => { TL.addCoins(c, 'intrude'); out.push(c + ' 文'); }); } const it = place === 'town' ? pick(['herb', 'ration']) : pick(['herb', 'mt_sand']); if (tryq(() => TL.items[it] && TL.give(it, 1))) out.push(TL.iname(it)); } return out.join('、');
}
function thanks(dt) {
  if ((TH.t += dt) > 32) { if (!TH.paid) pay(); TH = null; return; } if (TH.t < 5 || (TH.w -= dt) > 0) return; TH.w = .5; if (I.at() !== TH.place || I.why(true)) { if (!TH.paid) pay(); TH = null; return; } R.gather(R.list);
  let b = null, bd = 17; for (const p of R.list) { if (p.st !== 'idle' && p.st !== 'relax' && p.st !== 'return' && p.st !== 'guard' || TH.who.includes(p) || p.st === 'idle' && TH.t < 9) continue; const q = p.rx || p, d = hypot(q.x - P.x, q.z - P.z) + (p.cls === 'mortal' ? 0 : 5); if (d < bd && abs(q.y - P.y) < 3) { bd = d; b = p; } }
  if (!b) return; say(b, pick(b.cls !== 'mortal' ? SAY.thankPeer : TH.place === 'town' ? SAY.thankTown : SAY.thankSect)); TH.who.push(b); TH.w = 2.4 + rnd() * 2; if (!TH.paid) pay(); if (TH.who.length >= 2) TH = null;
}
function pay() { TH.paid = true; const g = reward(TH.place, TH.n); if (g) ui('toast', PLACE[TH.place].folk + '湊了謝禮：' + g); }
XX.on('enemyKilled', e => {
  const V = I.ev; if (!V || !e || !e.intrude || V.mobs.indexOf(e) < 0) return; V.dead++; if (V.cap) return;
  const d = TL && TL.drops && TL.drops[e.type]; if (d && rnd() < .35 && tryq(() => TL.give(d, 1))) ui('floatText', e.x, e.y + (e.h || 1.5) + 1, e.z, TL.iname(d), '#cfe8c0', .8);
});

function run(dt) {
  const V = I.ev; V.t += dt;
  if (V.st === 'plan') {
    if (I.why(true) || V.t > 40 || I.at() !== V.place) { finish('blocked'); return; } R.treeCache(); if (!G_.done && !flood(CFG.budget)) return;
    if (G_.t < 900) { (V.skip = V.skip || []).push(V.c); const c = V.skip.length < 8 && crowdSpot(V.skip); if (!c) { finish('blocked'); return; } V.c = c; floodBegin(c.x, c.z, c.y); return; }      // 站在櫃檯後、船上：那一小塊出不去，換個人
    if ((V.far = V.far || 0) < 2) { const k = cell(P.x, P.z, 3); if (k < 0 || gD[k] > 34 || abs(gY[k] - P.y) > 3) { V.far++; (V.skip = V.skip || []).push(V.c); const c = crowdSpot(V.skip); if (c) { V.c = c; floodBegin(c.x, c.z, c.y); return; } } else V.far = 9; }      // 隔著河的地方要繞很遠：先挑玩家走得到的
    if ((V.w = (V.w || 0) - dt) > 0) return; V.w = .6;      // 入口都在眼前時，等玩家轉開再說
    V.exits.length = 0; if (!choose(V)) return; enter(V); return;
  }
  if ((V.chk = (V.chk || 0) - dt) <= 0) {
    V.chk = .4; if (hypot(P.x - V.px, P.z - V.pz) > .6) { V.px = P.x; V.pz = P.z; V.idle = 0; } else V.idle += .4; const w = I.why(true); if (w || !I.enabled()) { finish('blocked'); return; } const d = hypot(P.x - V.c.x, P.z - V.c.z); if (d > CFG.away || I.at() !== V.place && (V.out = (V.out || 0) + .4) > 4 || abs(P.y - V.c.y) > 60) { finish('left'); return; } if (I.at() === V.place) V.out = 0;
    V.lead = V.mobs.find(e => e.alive) || null;
    for (const e of V.mobs) if (e.alive && e.aggro) { const h = XX.time - max(e.hitT || 0, e.aggroT || 0); if (V.idle > 6 ? XX.time - e.hitT > 6 && XX.time - (e.aggroT || 0) > 4 : h > 11) { calmDown(e); e.T.guest.shy = 18; } }      // 玩家站著不理，或一直走開不還手：追幾步覺得沒趣，走開
  }
  const n = left(V); if (!n) { if (V.dead >= V.n) { ui('toast', (V.place === 'town' ? '闖進鎮裡的' : '闖入宗門的') + V.mobs[0].name + '已除，' + PLACE[V.place].folk + '鬆了一口氣。'); TH = { place: V.place, n: V.n, t: 0, w: 0, who: [], paid: false }; finish('win'); } else if (V.mobs.some(e => e.left)) { ui('toast', V.by ? (V.place === 'town' ? V.by + '出面喝退，' : V.by + '出手，') + V.mobs[0].name + '逃走了。' : V.place === 'town' ? '鑼聲大作，' + V.mobs[0].name + '嚇得逃出鎮去。' : '同門趕來，' + V.mobs[0].name + '逃走了。'); if (V.dead) TH = { place: V.place, n: V.dead, t: 0, w: 0, who: [], paid: false }; finish('driven'); } else finish('cleared'); return; }
  const fighting = V.mobs.some(e => e.alive && (e.aggro || XX.time - e.hitT < 7));
  if (!V.mercy && fighting && PL.hp < PL.hpMax * CFG.mercy) {      // 玩家撐不住了：有人出面，妖物立刻收手，不會真的把人打倒
    V.mercy = true; for (const e of V.mobs) if (e.alive) calmDown(e); callGuard(V); return;
  }
  if (V.st === 'run' && V.hub === undefined && V.t > V.stay * .42) V.hub = hubFor(V);
  if (V.st === 'run') { if (V.t > V.stay && !fighting || V.t > CFG.long) callGuard(V); }
  else if (V.st === 'drive') { if (fighting && !V.mercy && V.dt < 20 && !V.said) { V.dt += dt; if (V.dt > 16) V.said = V.dt; } else drive(V, dt); }
  else for (const e of V.mobs) if (e.alive && e.T.guest.mode !== 'flee') scare(e);
}

// =====================================================================================================
// 6. 計時：每秒看一次；沒有事件時每格只有一個加法
// =====================================================================================================
let acc = 0, quiet = 0, still = 0, lx = 1e9, lz = 1e9, savT = 0;
function second(s) {      // s：過了幾秒
  const jump = hypot(P.x - lx, P.z - lz) > 30 * max(1, s); lx = P.x; lz = P.z; still = jump ? 0 : still + s; if (I.ev || TH || XX.state !== 'play' || !I.enabled() || !taught()) { quiet = 0; return; }
  const a = I.at(); if (!a) { quiet = 0; return; } const v = SV(), L = v.left; if (!(L[a] >= 0)) { const c = CFG.first[a]; L[a] = among(c[0], c[1]); } if (L[a] > 0) { L[a] = max(0, L[a] - s); if ((savT += s) > 45) { savT = 0; keep(); } return; }
  if (I.why()) { quiet = 0; return; } if ((quiet += s) < CFG.calm) return; quiet = 0; if (I.start(a, { force: false })) L[a] = CFG.retry;
}
function tick(dt) {
  if (I.ev || TH) { if (XX.state === 'play' && dt > 0) { try { if (I.ev) run(min(dt, .1)); else thanks(dt); } catch (e) { XX.logErr('intrude', e); TH = null; try { finish('error'); } catch (e2) { I.ev = null; } } } }
  if ((acc += dt) >= 1) { const s = acc; acc = 0; second(s); }
}
XX.reg('tick', tick, 'intrude');
XX.on('playerDead', () => { TH = null; finish('dead'); }); XX.on('state', s => { if (s === 'title') { TH = null; finish('title'); } else if (s === 'dead') { TH = null; finish('dead'); } });
XX.on('saveModeChanged', () => { TH = null; finish('load'); }); XX.on('interiorEnter', () => finish('blocked'));

// 地圖上的小記號：帶頭那一隻（小地圖範圍外是邊緣的箭頭）
const MK = [], M1 = { kind: 'yao', x: 0, z: 0, name: '妖物' };
I.mark = () => { const V = I.ev, e = V && V.st !== 'plan' && V.lead; if (!e || !e.alive) return null; M1.x = e.x; M1.z = e.z; M1.name = e.name; return M1; };
if (TL && TL.markers) { const m0 = TL.markers; TL.markers = function () { const b = m0.apply(this, arguments), m = I.ev && I.mark(); if (!m) return b; MK.length = 0; for (const q of b) MK.push(q); MK.push(m); return MK; }; }
if (Array.isArray(XX.EVENTS)) XX.EVENTS.push('intrudeStart', 'intrudeEnd');
I._ = { tick, second, run, thanks: () => TH, grid: G_, dist: () => gD, flood, floodBegin, cell, cX, cZ, ok: (p, x, z, y, l) => { const o = PLC; PLC = PLACE[p]; const r = ok(x, z, y, l); PLC = o; return r; }, setPlace: p => { PLC = PLACE[p]; }, scare, callGuard, reset() { TH = null; quiet = 0; still = 99; } };
