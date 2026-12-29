// 99-rz-n4-modi-run.js — 在地底走一趟：進出、載入時的黑幕、存點、休息燈與吊籠、跌落、一組一組的敵人、門、難度、獎勵、存檔。
//   MD.enter(地城, 層, { dif, door, lamp, resume, deep })  MD.leave(話)  MD.why(地城, 層, 門) 進不去的理由  MD.wake(組)  MD.openDoor(門)  MD.big(…) 大招
//   存檔鍵 modi（地城的 save 欄位可換）：{ v, best 首通到第幾層, lamp 點過的休息燈, c 各層通過次數, d 每日首次, h 各層通過的最高難度, dif, deep, dps, dp5, t, fl, at 走到一半的那一趟 }；缺哪個鍵就當沒有
const XX = window.XX, MD = XX && XX.modi, K = XX && XX.qzKit, R = XX && XX.rsite; if (!MD || !MD.path) return;
const P = S.player, ES = XX.enemySys, C = XX.combat, SOL = XX.solid, N = MD.path, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, PL = () => XX.player;
const ui = (f, ...a) => { try { return XX.ui && XX.ui[f] && XX.ui[f](...a); } catch (e) { return null; } }, err = (w, e) => XX.logErr && XX.logErr('modi:' + w, e), pow = () => XX.realm && XX.realm.ready ? XX.realm.P() : PL().lv || 1;
for (const e of ['modiEnter', 'modiLeave', 'modiHall', 'modiClear', 'modiRest', 'modiFall', 'modiWake', 'modiSaid']) if (XX.EVENTS && !XX.EVENTS.includes(e)) XX.EVENTS.push(e);

// ================= 難度 =================
// e 攻擊與血量的指數、T 一般／精英／首領要打幾秒、big 三級大招占最大氣血、warn 大招預警、turn 同時出手的人數、st 靈石倍率、boss 首領要打幾秒、a 攻擊底數、hit 普通一下的上限（占最大氣血）、lo 血量倍率的下限
const DIF = MD.DIF = [
  { id: 'nor', name: '尋常', note: '看得清，躲得開。', e: .55, T: [3, 12, 150], big: [.12, .18, .25], warn: 1.2, turn: 5, st: 1, boss: 80, a: .60, hit: .07, lo: .5 },
  { id: 'hard', name: '凶險', note: '打得更重，也更耐打。', e: .75, T: [3, 12, 150], big: [.12, .18, .25], warn: 1, turn: 7, st: 1.3, boss: 115, a: .65, hit: .09, lo: 1 },
  { id: 'top', name: '絕境', note: '不留情面。先備好丹藥。', e: .90, T: [3, 12, 150], big: [.12, .18, .25], warn: .9, turn: 8, st: 1.6, boss: 150, a: .70, hit: .12, lo: 1 }];
const TU = MD.tune = { minP: 26, warn: .9, near: 42, live: 24, liveMid: 18, cap: 30, bossCap: 400, bodyMax: 7, atkCap: 40, dpsDrop: .92, room: 1, gap: 1.6 };

// 主角有多耐打、打得多快。ref 同功力的標準耐打程度（enemySys 的參考玩家）；r = 實際 ÷ 標準
const refT = p => { const f = v => { const q = ES.refPlayer(v); return q.hp * (1 + q.def / 100); }, a = Math.floor(p), k = p - a; return f(a) + (k > 0 ? (f(a + 1) - f(a)) * k : 0); };
MD.gauge = () => { const D = C.derived ? C.derived() : {}, hp = PL().hpMax || D.hpMax || 1, def = ((+D.pdef || 0) + (+D.mdef || 0)) / 2, dr = Math.min(85, +D.dr || 0) / 100, p = pow(); return { p, hp, def, dr, tough: hp * (1 + def / 100), ref: refT(p), r: Math.max(1, hp * (1 + def / 100) / refT(p)), dps: MD.dps() }; };
MD.atkK = (dif, g, atk) => { g = g || MD.gauge(); const D = DIF[dif], k = clamp(Math.pow(g.r, D.e) / Math.sqrt(1 - g.dr), 1, TU.atkCap) * D.a; return atk > 0 && g.tough > 0 ? Math.min(k, D.hit * g.tough / (1 - g.dr) / atk) : k; };      // 給了 atk：普通一下最多打掉 hit 這麼多，功力差得遠也不會兩下就倒
//                 // 減傷補一半：高減傷仍然有用，但不會讓整層變成不痛不癢
MD.hpK = (dif, kind, base, dps) => { dps = dps == null ? MD.dps() : dps; if (kind === 2) return dps > 0 ? clamp(dps * DIF[dif].boss / Math.max(1, base), 1, TU.bossCap) : 1;      // 首領照秒數算，不套指數：指數會把強的人的那一場壓到二三十秒
  return dps > 0 ? clamp(Math.pow(dps * DIF[dif].T[kind] / Math.max(1, base), DIF[dif].e), DIF[dif].lo, TU.cap) : 1; };
MD.power = (F, deep) => Math.max(F.base || 26, pow() + (F.off || 0)) + 1.5 * (deep || 0);
// 大招（k 0…2 → 12／18／25%）經過防禦與減傷之後，實際落在身上的量 = 占比 × √(1 − 減傷)。回傳給 damagePlayer / enemyStrike 用的原始傷害
MD.bigDmg = (k, el) => { const D = C.derived ? C.derived() : {}, dr = Math.min(85, +D.dr || 0) / 100, def = Math.max(0, el && el !== 'physical' ? D.mdef : D.pdef) || 0, s = DIF[RUN ? RUN.dif : 0].big[k | 0] || k; return (PL().hpMax || 1) * s * (1 + def / 100) / Math.sqrt(1 - dr); };
// 大招：{ k 級, shape circle|cone|line, x, z, r, yaw, angle, len, w, wind 預警秒數, element, kb, from 敵人, onStrike(打中嗎) }。預警不會短於難度規定
MD.big = o => C.enemyStrike(Object.assign({ shape: 'circle', element: 'fire' }, o, { delay: Math.max(o.wind || 0, DIF[RUN ? RUN.dif : 0].warn), dmg: MD.bigDmg(o.k, o.element || 'fire'), from: o.from ? { x: o.from.x, z: o.from.z, element: o.from.element } : null }));

// 秒傷：每一秒內打在同一個敵人身上的最多那份（範圍招不重複算）；一廳打完取一次樣，近五廳取中位數
const M = { sec: -1, by: new Map(), sum: 0, n: 0 };
const flushSec = () => { let m = 0; for (const v of M.by.values()) if (v > m) m = v; M.by.clear(); if (m > 0) { M.sum += m; M.n++; } };
XX.on('enemyHit', (e, dealt) => { if (!e || !(dealt > 0) || e.dummy || e.hitSlot === 'ally') return; const s = Math.floor(XX.time || 0); if (s !== M.sec) { flushSec(); M.sec = s; } const raw = dealt + Math.max(0, -e.hp || 0); M.by.set(e, (M.by.get(e) || 0) + raw); if (RUN && e === RUN.bossOn) { const B = RUN.bm = RUN.bm || { t: 0, d: 0, n: 0 }; B.d += raw; } });      // 一下打死的也要算足：溢出的那一段加回來，不然強的人會被估得太弱
let five = [];
MD.sample = min => { flushSec(); if (M.n < (min || 4)) return false; const v = M.sum / M.n; M.sum = M.n = 0; five.push(v); if (five.length > 5) five.shift(); const s = five.slice().sort((a, b) => a - b), m = s[s.length >> 1], sv = SV(BOOK); sv.dps = Math.round(sv.dps > 0 ? Math.max(m, sv.dps * TU.dpsDrop) : m); put(sv, BOOK); return true; };      // 存下來的只會慢慢往下掉
const BOOK = { save: 'modi' };      // 打得多快只有一本帳，所有地城共用（存在 modi 這個鍵裡）
MD.dps = () => { const s = SV(BOOK).dps; return s > 0 ? s : M.n >= 5 ? M.sum / M.n : 0; };
MD._meter = M;

// ================= 存檔 =================
let RUN = null; Object.defineProperty(MD, 'run', { get: () => RUN });
const key = D => D && D.save || 'modi', SV = MD.save = D => { D = D || RUN && RUN.F.dun || MD.duns.well; const k = key(D); let v = XX.save.get(k, null); if (!v || typeof v !== 'object') { v = { v: 1 }; } for (const q of ['c', 'd', 'h', 't', 'fl']) if (!v[q] || typeof v[q] !== 'object') v[q] = {}; if (!Array.isArray(v.lamp)) v.lamp = []; v.best = v.best | 0; if (!(v.dps > 0)) v.dps = 0; return v; };
const put = (v, D) => XX.save.set(key(D || RUN && RUN.F.dun || MD.duns.well), v);
const note = MD.note = o => { const v = SV(); if (o) Object.assign(v, o); if (RUN) { const T = RUN; v.at = { d: T.F.dun.id, f: T.F.f, dif: T.dif, deep: T.deep || 0, cp: T.cp.id, door: T.door, cl: [...T.done], op: [...T.opened], k: T.keep, w: T.won ? 1 : 0, t: Date.now() }; if (T.F.dun.whole) v.at.b = T.bag; } put(v); };
// 走到一半的那一趟（沒有、過期、壞掉都回 null）。地城的 keepDays：存到第幾個隔天為止（1 = 明天結束前）
const dayNo = t => { const d = new Date(t); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
// 存點先洗一遍再用：難度不認得就當尋常，名單不是名單就當空的。洗不好的（層不存在）回 null
const isO = v => !!v && typeof v === 'object' && !Array.isArray(v), listOf = v => Array.isArray(v) ? v.filter(q => typeof q === 'string') : [];
MD.sane = a => { if (!isO(a) || typeof a.d !== 'string' || !MD.duns[a.d] || !MD.has(a.d, a.f)) return null; const D = MD.duns[a.d], n = v => typeof v === 'number' && isFinite(v) ? v : 0; a.f = +a.f; a.dif = DIF[a.dif] ? +a.dif : 0; a.deep = clamp(n(a.deep) | 0, 0, 99); a.cl = listOf(a.cl); a.op = listOf(a.op); if (!isO(a.k)) a.k = {}; if (a.b != null && !isO(a.b)) a.b = {}; if (typeof a.cp !== 'string') a.cp = 'in'; if (!(D.doors && D.doors[a.door])) a.door = Object.keys(D.doors || {})[0]; a.t = n(a.t); return a; };
MD.resumable = D => { try { const a = MD.sane(SV(D).at); if (!a || a.d !== D.id || a.w) return null; return D.keepDays != null && !(dayNo(Date.now()) - dayNo(a.t || 0) <= D.keepDays) ? null : a; } catch (e) { return null; } };
MD.word = (k, d, D) => { D = D || RUN && RUN.F.dun; const w = D && D.words; return w && w[k] !== undefined ? w[k] : d; };      // 各地城自己的說法（燈井用預設的字）
const day = () => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };

// ================= 黑幕：載入都在它後面 =================
let veil = null, vk = 0, vGoal = 0, job = null;
const mkVeil = () => { if (veil) return; veil = document.createElement('div'); veil.id = 'mdVeil'; veil.innerHTML = '<div><b></b><span></span></div>'; document.body.appendChild(veil); };
const css = document.createElement('style'); css.textContent = '#mdVeil{position:fixed;inset:0;z-index:58;background:#060405;opacity:0;pointer-events:none;display:none;align-items:center;justify-content:center;text-align:center;color:#d9c9ae;font-family:"Noto Serif TC","Songti TC",serif}#mdVeil.on{display:flex}#mdVeil b{display:block;font-size:26px;letter-spacing:.3em;margin-right:-.3em;font-weight:500}#mdVeil span{display:block;margin-top:12px;font-size:14px;color:#a08c74}'; document.head.appendChild(css);
const veilText = (a, b) => { mkVeil(); veil.querySelector('b').textContent = a || ''; veil.querySelector('span').textContent = b || ''; };
MD.busy = () => !!RUN || !!job;
const lock = on => { XX.lockMove('modi', on); if (on) { PL().invuln = Math.max(PL().invuln || 0, .6); } };
// go({ title, sub, ready() → 好了沒, act() 黑幕最暗時做, after() 亮起後, max 最多等幾秒, fail(原因) })
function go(o) { if (job) return false; job = Object.assign({ t: 0, ph: 0 }, o); vGoal = 1; veilText(o.title, o.sub); veil.classList.add('on'); lock(true); return true; }
function jobTick(dt) {
  const real = Math.min(.1, dt || .016); if (veil && (job || vk > 0)) { vk = clamp(vk + (vGoal > vk ? real / .35 : -real / .55), 0, 1); veil.style.opacity = vk; if (!job && vk <= 0) veil.classList.remove('on'); }
  if (!job) return; const J = job; J.t += real; lock(true);
  if (J.ph === 0) { if (vk < 1) return; J.ph = 1; J.t = 0; J.r0 = performance.now(); }
  if (J.ph === 1) { let ok = false; try { ok = J.ready ? J.ready() : true; } catch (e) { err('ready', e); ok = 'x'; } if (ok === true) { try { J.act(); } catch (e) { err('act', e); } J.ph = 2; J.t = 0; return; } if (typeof ok === 'string' || performance.now() - J.r0 > (J.max || 60) * 1000) { job = null; vGoal = 0; lock(false); if (J.fail) J.fail(ok || '太久'); } return; }
  if (J.t < .12) return; job = null; vGoal = 0; lock(false); if (J.after) try { J.after(); } catch (e) { err('after', e); }
}

// ================= 進出 =================
// 功力在畫面上的說法（和敵人頭上的一樣：築基 89 級）
MD.rank = p => { try { return XX.realm.label(p).text || Math.floor(p) + ' 級'; } catch (e) { return Math.floor(p) + ' 級'; } };
MD.why = (dun, f, door) => { const F = MD.has(dun, f) ? MD.floor(dun, f) : null; if (!F) return '下面還沒有路'; const need = F.minP || TU.minP; if (pow() < need) return '修為還不夠：要到' + MD.rank(need) + '，你現在是' + MD.rank(pow()); if (PL().dead) return '此刻動不了'; if (!K.on) return '四周還沒看清楚，稍等一下'; if (XX.enemySys.inCombat > 0 && !RUN) return '先把眼前的敵人打退'; if (S.horse && !RUN) return '先下馬'; return ''; };
// 身子也在黑幕後面烘：每一種先烘一副、再第二副，進去時不會看到一團光。最多等 bodyMax 秒，其餘照舊在背後做
const wantBodies = F => { const KT = XX.mobKit, C = XX.mz && XX.mz.folk && XX.mz.folk.cast || {}, L = []; if (!KT || KT.off) return L; for (let i = 0; i < 2; i++) for (const k of F.warm || []) { const t = ES.types[k], n = C[k] ? C[k][i] : i ? null : KT.defs[k] ? k : t && t.model; if (n && KT.defs[n] && !KT.models[n] && !KT.errors[n] && !L.includes(n)) L.push(n); } return L; };
function bodies(F, o) { const KT = XX.mobKit, n = performance.now(); if (!KT || !KT.want) return true; o.b0 = o.b0 || n; const L = wantBodies(F); if (!L.length || n - o.b0 > TU.bodyMax * 1000) return true; const r = KT.rush; KT.want(L[0]); KT.rush = r; KT.work(o.ms || 45); return false; }
MD.enter = function (dun, f, o) {
  o = o || {}; if (job || MD.busy() && !RUN) return false; const w = o.force ? '' : MD.why(dun, f, o.door); if (w) { ui('toast', w); return false; }
  const F = MD.floor(dun, f), v = SV(F.dun), D = clamp((o.dif == null ? v.dif : o.dif) | 0, 0, DIF.length - 1); v.dif = D; put(v, F.dun); let s = null;
  if (XX.interior && XX.interior.active) try { XX.interior.drop(true); } catch (e) { /* room */ }
  return go({ title: F.name, sub: o.sub || F.dun.name, max: 90, ready() { if (!K.on) return false; s = s && s.fl === F ? s : MD.load(dun, f); if (!s) return '沒有空位'; if (s.job) { MD.pump(o.ms || 45); return false; } if (!s.ready) return s.why || '沒蓋好'; return bodies(F, o); },
    act() { if (RUN) { if (F.dun.whole && RUN.F.dun === F.dun) o.carry = stash(); shut(false); } try { start(F, s, D, o); } catch (e) { err('start', e); bail(F.dun, o.door); if (o.failed) o.failed('壞掉的存點'); } },      // 地名的橫幅由 80-hud.js 照 MD.zone 顯示
    fail(r) { err('enter', r); ui('toast', MD.word('fail', '井裡的霧太重，今天下不去。', F.dun)); if (o.failed) o.failed(r); } });
};
// whole：整座地城是一趟。換層時把這一層的樣子收進 bag.fl，走回來還是原樣；bag 裡也放整趟都要記的東西（點亮的燈）
// 進到一半出錯：收乾淨，人站回門口。這一趟記成「出來了」，門前還能重新開始
function bail(D, door) { try { if (RUN) shut(true); } catch (e) { err('bail', e); RUN = null; MD.use(null); } for (const s of MD.slots) if (s.fl) MD.free(s); const v = SV(D); if (v.at) { v.at.out = 1; put(v, D); } const q = D.doors && (D.doors[door] || D.doors[Object.keys(D.doors)[0]]); let g = null; try { g = typeof q === 'function' ? q() : q; } catch (e) { err('door', e); } g = g || XX.world.spawn; if (g) { inner = true; try { XX.teleport(g.x, g.z, g.yaw || 0, g.y); } finally { inner = false; } } ui('toast', MD.word('fail', '井裡的霧太重，今天下不去。', D)); }
function stash() { const T = RUN, B = T.bag; B.fl[T.F.f] = { cl: [...T.done], op: [...T.opened], k: T.keep, w: T.won ? 1 : 0 }; return B; }
const bagOf = b => { b = isO(b) ? b : {}; if (!isO(b.fl)) b.fl = {}; if (!isO(b.fires)) b.fires = {}; for (const f in b.fl) { const q = b.fl[f]; if (!isO(q)) { delete b.fl[f]; continue; } q.cl = listOf(q.cl); q.op = listOf(q.op); if (!isO(q.k)) q.k = {}; } for (const f in b.fires) b.fires[f] = listOf(b.fires[f]); if (b.warm != null && !(b.warm >= 0 && b.warm <= 1)) delete b.warm; return b; };
function start(F, s, dif, o) {
  const v = SV(F.dun), at0 = o.resume && v.at && v.at.d === F.dun.id && v.at.f === F.f ? v.at : null, bag = bagOf(at0 ? at0.b : o.carry), old = !at0 && F.dun.whole && bag.fl[F.f], at = at0 || (old ? { cp: o.lamp || 'in', door: RUN && RUN.door || o.door, cl: old.cl, op: old.op, k: old.k, w: old.w } : null); endTrance(); S.horse = false; try { P.fly = false; P.swim = false; } catch (e) { /* movement */ }
  MD.use(s); RUN = { F, s, dif, deep: o.deep | 0, door: at ? at.door : o.door || (RUN && RUN.door) || Object.keys(F.dun.doors || {})[0], G: [], done: new Set(at && at.cl || []), opened: new Set(at && at.op || []), keep: at && at.k || {}, bag, won: !!(at && at.w), t: 0, falls: 0, off: [], hall: -1, seen: new Set(), kills: 0, safe: null };
  RUN.cp = spotOf(at ? at.cp : o.lamp || 'in'); F.G = {}; hush = XX.mz && XX.mz.folk && XX.mz.folk.tune ? [XX.mz.folk.tune, XX.mz.folk.tune.turn] : null; if (hush) hush[0].turn = 99;       // 出手的人數由 MD.turn 管
  for (const g of F.groups) { const G = { def: g, id: g.id, st: RUN.done.has(g.id) ? 'done' : 'wait', foes: [], left: [], wave: 0, t: 0, lost: 0 }; RUN.G.push(G); F.G[g.id] = G; }
  for (const d of F.doors) doorUp(d, RUN.opened.has(d.id)); for (const l of F.lamps) if (l.rest) restUp(l); exitsUp(); if (MD.fires) MD.fires.begin(RUN); place(RUN.cp); if (F.warm && XX.mz && XX.mz.folk) try { XX.mz.folk.warm(F.warm); } catch (e) { err('warm', e); }
  MD.run_(F, 'enter', RUN); if (RUN.won) MD.run_(F, 'bossDown', null, RUN); XX.emit('modiEnter', F.dun.id, F.f, RUN); note();
}
let hush = null;
const endTrance = () => { try { if (XX.playerFx && XX.playerFx.isMeditating()) XX.playerFx.meditate(false); } catch (e) { /* meditation */ } };
const spotOf = id => { const F = RUN.F, l = id && id !== 'in' && F.lamps.find(q => q.id === id), a = l && l.rest ? l.stand || { x: l.x, z: l.z + 2.2 } : F.start; return { id: l && l.rest ? l.id : 'in', x: a.x, z: a.z, y: a.y, yaw: a.yaw != null ? a.yaw : F.start.yaw || 0 }; };
function place(c) { const s = RUN.s, x = c.x + s.x, z = c.z + s.z, y = c.y != null ? c.y + s.y : MD.ground(x, z); inner = true; try { XX.teleport(x, z, c.yaw, y + .4); } finally { inner = false; } if (SOL.resetHero) SOL.resetHero(); S.cam.yaw = c.yaw; S.cam.pitch = -.16; if (XX.cam && XX.cam.snap) XX.cam.snap(); RUN.safe = [x, z, P.y]; RUN.fallT = 0; }
// 收掉這一趟（不搬人）。free：連那一層的東西一起放掉
function shut(free) {
  const T = RUN; if (!T) return; for (const G of T.G) for (const e of G.foes) if (e.alive) ES.remove(e); for (const e of XX.enemies.slice()) if (e.md) ES.remove(e); for (const f of T.off) try { f(); } catch (e) { err('off', e); } if (T.bossOn) { XX.emit('bossEnd', T.bossOn, false); T.bossOn = null; }
  if (MD.fires) MD.fires.end(T); if (hush) { hush[0].turn = hush[1]; hush = null; } const s = T.s; MD.use(null); RUN = null; T.F.G = {}; if (free) MD.free(s); XX.emit('modiLeave', T.F.dun.id, T.F.f, T);
}
const gate = () => { const D = RUN ? RUN.F.dun : MD.duns.well, id = RUN ? RUN.door : null, d = D && D.doors, q = d && (d[id] || d[Object.keys(d)[0]]); try { return typeof q === 'function' ? q() : q; } catch (e) { err('door', e); return null; } };
MD.outside = () => gate() || XX.world.spawn;
MD.space = id => 'solo:' + id;
MD.leave = function (say, o) {
  if (!RUN || job || PL().dead) return false; o = o || {}; const g = gate(); return go({ title: MD.word('up', '上去'), sub: '', act() { note(); const v = SV(); if (v.at) { v.at.out = 1; if (RUN.won) delete v.at; put(v); } shut(true); for (const s of MD.slots) if (s.fl) MD.free(s); if (g) { XX.teleport(g.x, g.z, g.yaw || 0, g.y); S.cam.yaw = g.yaw || 0; if (XX.cam && XX.cam.snap) XX.cam.snap(); } }, after() { if (say) ui('toast', say); if (o.then) o.then(); } });
};
// 別的地方已經把人搬走（GM 傳送、劇情）：只收攤
MD.drop = () => { if (job) { job = null; vGoal = 0; lock(false); } if (RUN) { const v = SV(); note(); if (v.at) { v.at.out = 1; put(v); } shut(true); } for (const s of MD.slots) if (s.fl) MD.free(s); };
// 回標題：這一趟留在存檔裡，下次「繼續修行」接著走
MD.rest = () => { if (job) { job = null; vGoal = 0; vk = 0; lock(false); if (veil) veil.classList.remove('on'); } if (!RUN) return; const g = gate(); note(); shut(true); for (const s of MD.slots) if (s.fl) MD.free(s); if (g) XX.teleport(g.x, g.z, g.yaw || 0, g.y); };

let inner = false;
{ const t0 = XX.teleport; XX.teleport = function (x, z) { if (!inner && MD.live && !MD.owns(x, z)) MD.drop(); const r = t0.apply(this, arguments); if (inner || MD.live && MD.owns(x, z)) P.y = Math.max(P.y, MD.ground(P.x, P.z)); return r; }; }
{ const r0 = XX.respawn; XX.respawn = function () { if (!RUN) return r0.apply(this, arguments); again(); XX.emit('respawn'); }; }
{ const T = XX.townLife; if (T) { const f = T.respawnLabel; T.respawnLabel = function () { return RUN ? { sb: MD.word('again', '回到最近的燈旁。\n身上的東西一樣不少。'), btn: '再站起來' } : f ? f.apply(this, arguments) : null; }; } }
{ const s0 = XX.save.set; XX.save.set = function (k, v) { if (k === 'pos' && v && MD.live) { const g = gate(); if (g) v = { x: +g.x.toFixed(2), z: +g.z.toFixed(2), y: +g.y.toFixed(2), yaw: g.yaw || 0, cy: g.yaw || 0 }; } return s0.call(this, k, v); }; }      // 位置記在門口：讀不回來也不會卡在半空
{ let v = XX.flags.flight; const d = Object.getOwnPropertyDescriptor(XX.flags, 'flight'), g0 = d && d.get, s0 = d && d.set; Object.defineProperty(XX.flags, 'flight', { enumerable: true, configurable: true, get: () => MD.live ? false : g0 ? g0() : v, set: x => { if (MD.live) return; if (s0) s0(x); else v = x; } }); }
// 倒下：回最近的存點。還在打的組收回去重來，打完的不再來
function again() { const T = RUN; for (const G of T.G) if (G.st !== 'done') { for (const e of G.foes) if (e.alive) ES.remove(e); G.st = 'wait'; G.foes = []; G.left = []; G.wave = 0; G.t = 0; } if (T.bossOn) { XX.emit('bossEnd', T.bossOn, false); T.bossOn = null; } for (const d of T.F.doors) if (d.lock && !T.opened.has(d.id)) setDoor(d, true); MD.run_(T.F, 'fall', T, 'dead'); place(T.cp); note(); }

// ================= 敵人 =================
// 組：{ id, hall 第幾廳（或 x, z）, r, list: [[種類, 數量, 選項]], at: [[x, z, yaw], …] 站位, near 走到多近才出現, when: 'near' | 'call' 等人叫 | 'start', after: 組 清完才算數,
//       pack 剩的人少了 pack 個才一起補（不是一個一個冒出來）, up 秒：叫出來的先跪在地上這麼久才站起來, away 離主角至少幾公尺才冒出來,
//       asleep 睡著（被打、被叫才醒）, live 同時最多幾個（其餘補位）, from: [[x, z]…] 補位的入口, waves: [[…list], …] 後續幾波, boss: true, name }
// 選項：{ rank 1 一般（預設）/ 3 精英, dp 功力加減, scale, hpK, atkK, yaw, still 不巡走 }
const unitsOf = L => { const a = []; for (const [t, n, q] of L || []) for (let i = 0; i < (n || 1); i++) a.push([t, q || {}]); return a; };
// 中畫質（手機預設）人少一點：有影子又有細節，二十四個會超過繪製次數的預算。總數不變，後面的晚一點補上
// live 可以寫成 [低, 手機, 中, 高以上]；大型副本用這個
const PHONE = (() => { try { return matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900; } catch (e) { return false; } })();
const liveMax = () => Array.isArray(RUN.F.live) ? RUN.F.live[[0, PHONE ? 1 : 2, 3, 3][XX.qzKit.tier()]] : Math.min(RUN.F.live || TU.live, XX.qzKit.tier() === 1 ? TU.liveMid : 99);
const roomFor = () => liveMax() - XX.enemies.reduce((n, e) => n + (e.alive && e.md ? 1 : 0), 0);
const centre = g => { const F = RUN.F, h = g.hall != null ? F.halls[g.hall] : null; return { x: (g.x != null ? g.x : h ? h.x : 0) + RUN.s.x, z: (g.z != null ? g.z : h ? h.z : 0) + RUN.s.z, r: g.r || (h ? h.r * .72 : 6) }; };
MD.spawn = function (type, x, z, q, G) {      // 世界座標；回傳敵人
  q = q || {}; const T = RUN, F = T.F; if (!ES.types[type]) { err('spawn', '沒有這種敵人 ' + type); return null; } const boss = !!q.boss, el = boss || (q.rank | 0) >= 3 || q.elite, p = MD.power(F, T.deep) + (q.dp || 0);
  const e = ES.spawn(type, x, z, { p, rank: boss ? 3 : q.rank || (ES.types[type].elite ? 3 : 1), elite: el, prefix: false, scale: q.scale || 1, yaw: q.yaw != null ? q.yaw : Math.atan2(P.x - x, P.z - z) }); if (!e) return null;
  e.md = 1; e.mdG0 = G ? G.id : ''; e.leash = e.giveUp = 999; e.passive = false; const kind = boss ? 2 : el ? 1 : 0, hk = MD.hpK(T.dif, kind, e.hpMax) * (q.hpK || 1) * (boss && G && G.def.sec ? G.def.sec / DIF[0].boss : 1); e.hpMax = e.hp = Math.round(e.hpMax * hk); e.atkMul = MD.atkK(T.dif, null, e.atk) * (q.atkK || 1) * (e.atkMul || 1); e.mdH = hk;
  { const KT = XX.mobKit, FK = XX.mz && XX.mz.folk, L = FK && FK.cast && FK.cast[type]; if (L && KT && KT.models && !KT.models[e.T.model]) { const i = L.findIndex((n, j) => KT.models[L[(j + (e.body | 0)) % L.length]]); if (i >= 0) FK.dress(e, i + (e.body | 0)); } }      // 這一副還沒烘好就先穿同一種裡已經好的
  if (q.name) e.name = q.name; if (boss) { e.mdBoss = true; e.name = q.name || e.name; } if (q.asleep) e.wake = false; if (q.still) e.still = true; if (G) G.foes.push(e); MD.run_(F, 'spawn', e, G, T); return e;
};
function fill(G, first) {
  const g = G.def, c = centre(g), cap = Math.min(g.live || 99, liveMax()); let live = 0; for (const e of G.foes) if (e.alive) live++; let n = 0;
  if (g.pack && !G.fresh) { if (live <= cap - g.pack) G.pk = 1; if (!G.pk) return; }
  const near = (a, b) => g.away && hyp(a - P.x, b - P.z) < g.away;
  while (G.left.length && live < cap && roomFor() > 0 && n < (first ? 3 : 1)) { const [t, q] = G.left.shift(), i = G.k = (G.k | 0) + 1, a = g.at && g.at[i - 1]; let x, z, yaw;
    if (a) { x = a[0] + RUN.s.x; z = a[1] + RUN.s.z; yaw = a[2]; } else if (g.from && !G.fresh) { let f = g.from[i % g.from.length]; for (let j = 1; j < g.from.length && near(f[0] + RUN.s.x, f[1] + RUN.s.z); j++) f = g.from[(i + j) % g.from.length]; [x, z] = N.spot(f[0] + RUN.s.x, f[1] + RUN.s.z, 1.6); } else for (let j = 0; j < 12; j++) { [x, z] = N.spot(c.x, c.z, c.r); if (!near(x, z)) break; }
    const e = MD.spawn(t, x, z, Object.assign({ yaw, asleep: g.up || g.asleep && G.st !== 'live' }, g.boss ? { boss: true, name: g.name } : null, q), G); live++; n++; if (e && g.up) e.upT = g.up; else if (e && G.st === 'live' && !g.boss) ES.aggro(e); }
  if (!G.left.length || live >= cap) { G.fresh = false; G.pk = 0; }
}
function rise(G) { if (G.st !== 'wait') return; G.st = 'up'; G.fresh = true; G.k = 0; G.left = unitsOf(G.def.list); G.wave = 0; }                                                                 // 站出來，還沒發現人
// 醒：看見人、被打、或別人叫
MD.wake = id => { const G = typeof id === 'object' ? id : RUN && RUN.F.G[id]; if (!G || G.st === 'done' || G.st === 'live') return false; rise(G); G.st = 'live'; G.t0 = RUN.t; for (const e of G.foes) if (e.alive) { e.wake = true; if (!e.aggro) ES.aggro(e); } for (const d of RUN.F.doors) if (d.lock === G.id) setDoor(d, false);
  if (G.def.boss) { const e = G.foes[0]; if (e && !RUN.bossOn) bossUp(G, e); } MD.run_(RUN.F, 'wake', G, RUN); XX.emit('modiWake', G.id, RUN); return true; };
function bossUp(G, e) { RUN.bossOn = e; RUN.bm = null; e.engaged = true; ui('banner', e.name, G.def.title || RUN.F.name); XX.emit('bossStart', e); MD.run_(RUN.F, 'bossUp', e, G, RUN); }
MD.group = id => RUN && RUN.F.G[id]; MD.alive = id => { const G = MD.group(id); return G ? G.foes.filter(e => e.alive).length + G.left.length : 0; };
// 首領的血照實打的秒數再校一次：開打 3 到 45 秒之間看七次，離目標太遠就把血量與上限一起縮放（血條的長度不變）；第一次太早掉太多就馬上看，照真正打掉的扣
// 之後每十五秒看一次會不會拖太久：照平均秒傷估，超過目標一倍半才縮
function bossFit(dt) {
  const T = RUN, e = T.bossOn, B = T.bm; if (!e || !e.alive || !B || !(e.invuln <= 0 || !e.invuln)) return; B.t += dt; const D0 = DIF[T.dif], gs = MD.group(e.mdG0), sk = gs && gs.def.sec ? gs.def.sec / DIF[0].boss : 1, D = sk === 1 ? D0 : { boss: D0.boss * sk, lo: D0.lo }, dps = B.d / Math.max(B.t, 1.5); let k = 1, first = false;
  if (B.n > 6) { if (B.t < (B.x || 60)) return; B.x = B.t + 15; const rem = e.hp / dps; if (B.t + rem < D.boss * 1.5) return; k = clamp((D.boss * 1.25 - B.t) / rem, .5, 1); }
  else { if (B.t < [3, 6, 10, 15, 22, 32, 45][B.n] && !(B.n < 1 && e.hp < e.hpMax * .88)) return; first = !B.n++ && !e.mdPart; k = clamp(D.boss * dps / e.hpMax, B.n > 5 ? .45 : .7, 60); }
  if (k > .78 && k < 1.3) return; const m = Math.max(D.lo * e.hpMax / (e.mdH || 1), e.hpMax * k), q = m / e.hpMax; e.hpMax = Math.round(m); e.hp = Math.max(1, Math.round(e.hp * q), first ? Math.round(m - B.d) : 0); e.mdH *= q;
}
function clearOf(G) {
  G.st = 'done'; RUN.done.add(G.id); MD.sample(4); for (const d of RUN.F.doors) if (d.open === G.id || Array.isArray(d.open) && d.open.every(q => RUN.done.has(q)) || d.lock === G.id) MD.openDoor(d.id); MD.run_(RUN.F, 'clear', G, RUN); XX.emit('modiHall', G.id, RUN);
  if (G.def.boss) { const e = G.foes[0]; if (RUN.bossOn) { XX.emit('bossEnd', RUN.bossOn, true); RUN.bossOn = null; } if (!G.def.mid) win(e); } note();
}
// 走過去就算過了：收掉那一組還站著的人，照清完記（開門、存起來；不掉東西、不算打倒）。首領組不行
MD.pass = id => { const G = RUN && RUN.F.G[id]; if (!G || G.st === 'done' || G.def.boss) return false; for (const e of G.foes) if (e.alive) ES.remove(e); G.left = []; clearOf(G); return true; };
// 組可以寫 hold(run) → true：還不到時候，先別站出來（前一組還沒清、人還沒進這一廳）
const holdOff = (g, T) => { if (!g.hold) return false; try { return !!g.hold(T); } catch (e) { err('hold', e); return false; } };
function groupTick(dt) {
  const T = RUN; for (const G of T.G) { if (G.st === 'done') continue; const g = G.def; G.t -= dt;
    if (G.st === 'wait') { if (g.when === 'call' || g.after && !T.done.has(g.after) || holdOff(g, T)) continue; const c = centre(g); if (g.when === 'start' || hyp(P.x - c.x, P.z - c.z) < (g.near || TU.near)) rise(G); else continue; }
    if (G.left.length && G.t <= 0) { fill(G, G.fresh); G.t = G.fresh ? .05 : g.gap || TU.gap; }
    if (g.up) for (const e of G.foes) if (e.upT > 0 && ((e.upT -= dt) <= 0 || e.hp < e.hpMax || e.aggro)) { e.upT = 0; e.wake = true; if (e.alive && !e.aggro && G.st === 'live') ES.aggro(e); }
    if (G.st === 'up' && G.foes.some(e => e.alive && e.aggro || !e.alive)) MD.wake(G);
    if (G.st === 'up' && g.asleep && G.foes.some(e => e.hp < e.hpMax)) MD.wake(G);
    if (G.st === 'live' && g.boss && !T.bossOn && G.foes[0] && G.foes[0].alive) bossUp(G, G.foes[0]);
    if (!G.left.length && G.foes.length && !G.foes.some(e => e.alive)) { const w = g.waves && g.waves[G.wave]; if (w) { G.wave++; G.left = unitsOf(w); G.foes = []; G.t = g.gap || 1.2; G.k = g.waveFar && g.at ? g.at.length : 0;      /* waveFar：後面幾波不站回原來的位子（那裡可能就是主角腳邊） */ if (G.st !== 'live') G.st = 'live'; MD.run_(T.F, 'wave', G, G.wave, T); } else clearOf(G); } }
}
XX.on('enemyKilled', e => {      // 修為圓滿的那一脈不再長，照〈餘燼〉的規矩折成靈石
  if (!RUN || !e || !e.md) return; RUN.kills++; try { const r = XX.realm; if (!r || !r.full) return; const lost = (r.full('i') ? .5 : 0) + (r.full('m') ? .5 : 0), E = r.E(e.p) || 1; if (lost && e.exp > 0) { RUN.owe = (RUN.owe || 0) + e.exp / E / .3 * 3 * lost; const n = Math.floor(RUN.owe); if (n > 0) { RUN.owe -= n; C.addStones(n); } } } catch (er) { err('owe', er); }
});
MD.turn = e => { if (e.mdBoss) return true; const own = RUN && RUN.F.turn; if (!own && e.rank >= 3) return true; let n = 0; const f = e.tg || P, m = own ? own[RUN.dif] : DIF[RUN ? RUN.dif : 0].turn;      /* floor.turn = [尋常, 凶險, 絕境]：這一層同時出手的人數（精英也算） */ for (const o of XX.enemies) if (o !== e && o.alive && o.md && (o.state === 'windup' || o.state === 'strike') && (o.tg || P) === f && ++n >= m) return false; return true; };
MD.warn = (e, a) => { const big = e.mdBoss || e.rank >= 3 || (a.mult || 1) >= 1.6; return Math.max(TU.warn, big && RUN && RUN.dif === 0 ? DIF[0].warn : 0); };

// ================= 門 =================
// 門：{ id, x, z, yaw, w 寬, h 高, open: 組（或好幾組）清完就開 | 'call', lock: 組 醒來就關上、清完再開, build(b) 自己畫門片, up: true 往上收（預設沉進地裡）, frame: false 不要門框 }
const DOORS = new Map();
function doorUp(d, opened) {
  const s = RUN.s, y = s.o.h(d.x, d.z), shutNow = !opened && !d.lock, w = d.w || 5, h = d.h || 5; const m = { d, k: shutNow ? 0 : 1, goal: shutNow ? 0 : 1, y0: y + s.y, h };
  m.m = s.o.mover({ x: d.x, y, z: d.z, yaw: d.yaw || 0, r: Math.max(w, h), far: 90, build: b => d.build ? d.build(b, d) : MD.shell.leaf(b, 0, w, h) }); m.m.y = m.y0 + (d.up ? 1 : -1) * m.k * (h + .2); m.m.open = m.k > .55; m.m.hide = m.k >= 1; DOORS.set(d.id, m); N.shut(s, d.x + s.x, d.z + s.z, d.yaw || 0, w, shutNow); RUN.off.push(() => { DOORS.delete(d.id); const i = s.movers.indexOf(m.m); if (i >= 0) s.movers.splice(i, 1); R.moverOff(m.m); });
}
function setDoor(d, open) { const m = DOORS.get(d.id), s = RUN.s; if (!m || m.goal === (open ? 1 : 0)) return false; m.goal = open ? 1 : 0; N.shut(s, d.x + s.x, d.z + s.z, d.yaw || 0, d.w || 5, !open); try { sfx('hit', .35); } catch (e) { /* sound */ } return true; }
MD.openDoor = id => { const m = DOORS.get(id); if (!m) return false; RUN.opened.add(id); return setDoor(m.d, true); };
MD.doorOpen = id => { const m = DOORS.get(id); return !!(m && m.goal); };
function doorTick(dt) { for (const m of DOORS.values()) { if (m.k === m.goal) continue; const v = dt / 1.6; m.k = m.goal > m.k ? Math.min(1, m.k + v) : Math.max(0, m.k - v * 1.6); m.m.y = m.y0 + (m.d.up ? 1 : -1) * m.k * (m.h + .2); m.m.open = m.k > .55; m.m.hide = m.k >= 1; } }

// ================= 休息燈、出口 =================
const act = o => { const F = XX.playerFx, s = RUN.s; if (!F || !F.addInteractable) return; const q = Object.assign({ r: 2.6, prio: .6 }, o, { x: o.x + s.x, z: o.z + s.z, y: o.y == null ? s.o.h(o.x, o.z) + s.y : o.y + s.y }); if (o.when) Object.defineProperty(q, 'off', { get: () => !o.when() }); RUN.off.push(F.addInteractable(q)); };
MD.act = act;      // 樓層自己的可互動物也走這裡：離開時自動收掉。{ id, x, z, r, label, onInteract, when() 傳回 false 就先收起來 }
function restUp(l) { act({ id: 'md_rest_' + l.id, x: l.x, z: l.z, r: l.r || 2.8, label: l.label || '歇一歇', onInteract: () => MD.ui ? MD.ui.rest(l) : MD.restAt(l) }); }
function exitsUp() { const F = RUN.F, a = F.exit || F.start, d = F.down; act({ id: 'md_up', x: a.x, z: a.z, r: 2.4, prio: .3, label: a.label || '上去', onInteract: () => MD.ui ? MD.ui.exit() : MD.leave() }); if (d) act({ id: 'md_down', x: d.x, z: d.z, r: d.r || 2.8, label: d.label || '往下走', onInteract: () => MD.ui ? MD.ui.down() : null }); }
MD.restAt = function (l) { if (!RUN) return false; if (ES.inCombat > 0 && XX.enemies.some(e => e.md && e.alive && e.aggro)) { ui('toast', '敵人還在，歇不下來。'); return false; } const p = PL(); p.hp = p.hpMax; p.mp = p.mpMax; if (p.spMax) p.sp = p.spMax; RUN.cp = spotOf(l.id); const v = SV(); if (l.lift !== false && RUN.F.dun.lift !== false && !RUN.F.trial && !v.lamp.includes(RUN.F.f)) v.lamp.push(RUN.F.f); put(v); note(); MD.run_(RUN.F, 'rest', l, RUN); XX.emit('modiRest', l.id, RUN); try { if (C.save) C.save(); } catch (e) { /* storage */ } return true; };
// 吊籠：從一盞休息燈到另一層的休息燈
MD.lift = f => { if (!RUN) return false; const F = MD.floor(RUN.F.dun.id, f), l = F.lamps.find(q => q.rest); note(); return MD.enter(RUN.F.dun.id, f, { dif: RUN.dif, deep: RUN.deep, door: RUN.door, lamp: l && l.id, force: true, sub: '吊籠慢慢往' + (f > RUN.F.f ? '下' : '上') }); };

// ================= 打完這一層 =================
// 首領組寫 mid: true = 打完還沒走完（同一層有好幾位首領）；沒有首領可殺的結局自己叫 MD.finish()
// o.quiet：先記帳、先給，不報喜（有自己結局的樓層：一開始演就先記，演到一半關掉也不會白走）；演完再叫 MD.announce()
MD.finish = (e, o) => win(e || null, o);
MD.announce = () => { const T = RUN, F = T && T.F; if (!T || !T.won) return; const g = T.got || [], say = F.dun.clearText ? F.dun.clearText(T, T.first, g) : [F.name + '・過', (T.first ? '第一次走完這一層。' : '') + g.join('、')]; if (say) ui('banner', say[0], say[1]); XX.emit('modiSaid', F.dun.id, F.f, T); };
// 樓層或地城的 reward(run, { first, today, dif, f, e }) → 給了什麼的字串陣列；有寫就不再付固定的那一份
function win(e, o) {
  const T = RUN, F = T.F, v = SV(), first = !v.c[F.f], today = v.d[F.f] !== day(), f = F.pay || F.f; if (T.won) return; T.won = true; let st = Math.round((first ? 500 : 120) * f * DIF[T.dif].st) * (today ? 2 : 1); const got = [];
  v.c[F.f] = (v.c[F.f] | 0) + 1; v.d[F.f] = day(); v.h[F.f] = Math.max(v.h[F.f] == null ? -1 : v.h[F.f], T.dif); if (!F.trial) v.best = Math.max(v.best, F.f); const s = Math.round(T.t); if (!v.t[F.f] || s < v.t[F.f]) v.t[F.f] = s; put(v); const RW = F.reward || F.dun.reward; if (RW) try { got.push(...(RW(T, { first, today, dif: T.dif, f: F.f, e }) || [])); } catch (er) { err('reward', er); } else { C.addStones(st); got.push('靈石 ' + st); }
  if (F.gear && !RW) try { const G = XX.gearGen, TL = XX.townLife, q = G && G.dropFor && G.dropFor('boss', { lv: PL().lv | 0, zone: null, realm: PL().tier | 0, owned: TL && TL.state && TL.state.heir, force: true }); if (q && TL.giveGear) { TL.giveGear(q); got.push(q.name || '一件裝備'); } } catch (er) { err('gear', er); }
  T.got = got; T.first = first; note(); MD.run_(F, 'bossDown', e, T); if (!(o && o.quiet)) MD.announce(); XX.emit('modiClear', F.dun.id, F.f, { first, dif: T.dif, run: T }); note(); try { if (C.save) C.save(); } catch (er) { /* storage */ }
}

// 往下的路開了沒：預設是這一層走完；沒有首領的樓層寫 down: { when(run) }
MD.canDown = () => { const T = RUN, d = T && T.F.down; return !!d && !!(d.when ? d.when(T) : T.won); };

// ================= 每幀 =================
const D8 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
MD.rescue = function (why) { const T = RUN; if (!T || T.back > 0) return; T.back = .5; T.falls++; const c = T.safe, k = T.F.fallHurt || 0; mkVeil(); veilText('', ''); veil.classList.add('on'); vk = 1; vGoal = 0; inner = true; try { XX.teleport(c[0], c[1], P.yaw, c[2] + .3); } finally { inner = false; } if (SOL.resetHero) SOL.resetHero(); if (XX.cam && XX.cam.snap) XX.cam.snap(); const p = PL(); if (k && p.hp > 1) p.hp = Math.max(1, p.hp - p.hpMax * k); p.invuln = Math.max(p.invuln || 0, 1.2); MD.run_(T.F, 'fall', T, why); XX.emit('modiFall', why, T); };
function safeTick(dt) {
  const T = RUN, s = T.s, q = s.cv.at(P.x, P.z), x = P.x - s.x, z = P.z - s.z, hz = T.F.hazard; T.back = Math.max(0, (T.back || 0) - dt);
  if (P.y < s.y - 30 || q.d > 3.5 || P.y < q.h - 3) { MD.rescue('out'); return; }
  if (hz && hz(x, z) && P.y < q.h + (T.F.hazardH || .9)) { T.fallT += dt; if (T.fallT > .22) { T.fallT = 0; MD.rescue('pool'); } return; } T.fallT = 0;
  if ((T.sT = (T.sT || 0) - dt) > 0 || P.air || P.y - q.h > 6) return; T.sT = .3; if (N.free(P.x, P.z) && D8.every(d => N.free(P.x + d[0] * 1.3, P.z + d[1] * 1.3)) && !(hz && D8.some(d => hz(x + d[0] * 1.6, z + d[1] * 1.6)))) T.safe = [P.x, P.z, P.y];
}
const hallOf = () => { const F = RUN.F, x = P.x - RUN.s.x, z = P.z - RUN.s.z; let b = -1, bd = 1e9; F.halls.forEach((h, i) => { const d = hyp(x - h.x, z - h.z) - h.r; if (d < bd) { bd = d; b = i; } }); return bd < 1 ? b : -1; };
function runTick(dt) {
  const T = RUN; if (!T || job && job.ph < 2) return; T.t += dt; if (S.horse) S.horse = false; if (T.dead = !!PL().dead) return; safeTick(dt); if (!RUN) return; const h = hallOf(); if (h >= 0) { if (h !== T.hall) T.hall = h; T.seen.add(h); }
  groupTick(dt); bossFit(dt); doorTick(dt); const mA = T.F.moodAt; T.F.moodNow = mA ? mA(S.cam.pos, T) : null; if (MD.fires) { MD.fires.tick(dt); MD.fires.mood(T); } MD.run_(T.F, 'tick', dt, T);
  // 下一層先在背後慢慢蓋：站在休息燈旁或首領倒下後
  if ((T.pT = (T.pT || 0) - dt) < 0) { T.pT = 1; const n = T.F.f + 1; if (MD.canDown() && MD.has(T.F.dun.id, n) && !MD.slotFor(T.F.dun.id, n)) MD.load(T.F.dun.id, n); }
}
{ const f = dt => { jobTick(XX.rawDt || dt); runTick(dt); if (!job && MD.slots.some(s => s.job)) MD.pump(5); }; f.label = 'modi:tick'; XX.onReady(() => XX.tick.push(f), 'modi:run'); }

// 重新整理時人在地底：先站在門口，等城寨與材質好了再接下去
// 每一座地城都看，接最近的那一趟；其餘的當作已經出來了
let want = 0; XX.on('state', s => { if (s !== 'play' || RUN || job || want) return; const L = []; for (const id in MD.duns) { const D = MD.duns[id]; if (L.some(q => key(q.D) === key(D))) continue; const w0 = MD.sane(SV(D).at), a = MD.resumable(D) || (w0 && w0.w ? w0 : null); if (a && !a.out) L.push({ D: MD.duns[a.d] || D, a }); }
  if (!L.length) return; L.sort((p, q) => (q.a.t || 0) - (p.a.t || 0)); const { D, a } = L[0], out = D => { const w = SV(D); if (w.at) { w.at.out = 1; put(w, D); } }; for (const q of L.slice(1)) out(q.D);
  want = 1; veil = null; mkVeil(); const stay = () => out(D); setTimeout(() => { want = 0; if (RUN || job || XX.state !== 'play') return; if (!MD.enter(a.d, a.f, { dif: a.dif, deep: a.deep, door: a.door, resume: true, force: true, sub: MD.word('back', '回到剛才的地方', D), failed: stay })) stay(); }, 60); });
