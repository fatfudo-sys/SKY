// 99-zz-auto-1-core.js — 自動模式：在開啟的地方附近找怪打、採東西。說明：docs/modules/auto.md
//   · 只是替玩家按同樣的鍵：走路交給 78-nav.js，出手用 C.basicAttack／C.cast／C.quickPill，採集按 interact。傷害、消耗、冷卻、收穫都和自己玩一樣。
//   · 自己推方向、出手、閃避就讓開，停手 2.5 秒後接著做。畫面（按鈕、狀態、設定）在 99-zz-auto-2-hud.js。
//   XX.auto：toggle()、start()、stop(why)、on、cfg、set(k, v)、mode() → { st, text, e, node, home, paused }；事件 'auto'(on, why)
(() => {
'use strict';
const XX = window.XX, NAV = XX && XX.nav, C = XX && XX.combat, A0 = XX && XX.auto; if (!NAV || !NAV.Walker || !C || !A0 || !A0.walkTo) return;
const P = S.player, PL = XX.player, hyp = Math.hypot, rnd = Math.random, angD = (a, b) => { const d = a - b; return Math.atan2(Math.sin(d), Math.cos(d)); };
const say = t => { if (t && XX.ui && XX.ui.toast) XX.ui.toast(t); };
const TU = {
  R: [28, 42, 65],                  // 近／中／遠：離開啟處多遠（公尺）
  pill: [.3, .5, 0], rest: [.5, .65, .5], restTo: .9, flee: .24, fleeMore: .07,
  hold: 2.5,                        // 玩家停手多久後接著做
  up: 3, upElite: .5, upChief: -4, upLord: -8,  // 只找不比自己高三級以上的；精英、勇將不比自己高；領袖要低四級；領主、王、首領不碰（低她八級以上又追著她的就還手）
  dodge: .6, react: [.16, .34],     // 看見重招有六成會躲，反應時間（秒）
  mp: .08, mpBuff: .25, skip: 50, near: 13,
  more: 60, moreT: [2.5, 8]          // 範圍裡什麼都沒有：等幾秒後往外多看幾公尺（本來就沒有／等東西長回來）；選「近」的不往外走
};
const CFG0 = { k: 2, r: 1, p: 0 }, cfg = { ...CFG0 };   // k：0 打怪、1 採集、2 兩者；r：近中遠；p：三成、五成、不吃
const load = () => { const v = XX.save && XX.save.get ? XX.save.get('auto', null) : null; for (const k in cfg) cfg[k] = v && typeof v === 'object' && (v[k] === 0 || v[k] === 1 || v[k] === 2) ? v[k] : CFG0[k]; };
load(); XX.on('saveModeChanged', () => { stop(''); load(); XX.emit('autoCfg', '', 0); });      // 單機、連線是兩份存檔

// ---- 狀態 -----------------------------------------------------------------------------------------------------------------
const W = new NAV.Walker(), GO = { x: 0, z: 0, y: 0, dy: 2.4 }, HOME = { x: 0, z: 0, y: 0, dy: 3 };
const B = { on: false, st: 'look', e: null, n: null, job: null, map: '', hold: 0, moved: false, t: 0, th: 0, sl: 0, idle: 0, atkT: 0, seeT: 0, clear: false, best: 0, bestT: 0, pillT: 0, pillL: 0, dT: -1, dE: null, dS: -1, dx: 0, dz: 0, act: 0, node: 0, wait: 0, fled: 0, why: '', calm: 0, bad: 0, px: 0, pz: 0, resume: null, camT: 0, foes: 0, lost: 0, mapT: 0, rn: 0, loss: 0, hp0: 0, none: '', noneT: 0, medOwn: false, awX: 0, awZ: 0, awT: -999, locT: 0, away: false, runs: 0, runT: -999, hard: false, row: 0,      /* 連採幾株（負＝連打幾隻）：久了換另一樣 */
  dps: [0, 0],
  wide: 0, dryT: 0, told: false, far: 0, ox: 0, oz: 0,      // wide：這一趟往外多走幾公尺；ox、oz：最初開啟的地方，走遠也不離開它太遠
  weak: 0, lossL: 0, bay: 0, fa: 0, fdT: 0, mv: 0, slip: 0, lx: 0, lz: 0 };      // weak：撐不住而退了幾次，中間一次也沒養好；bay：甩不掉，這之前不再退，回頭打
const RDY = { melee: -1, ranged: -1, buff: -1 }, SKIP = new Map(), CAND = [], GOALS = [], TOK = [];      // SKIP：走不到的先放著
for (let i = 0; i < 12; i++) TOK.push({ x: 0, z: 0, y: 0, r: 2, dy: 2.4 });
const ST = { kills: 0, picks: 0, dodges: 0, pills: 0, fails: 0, stuck: 0 };
const skipped = o => { const t = SKIP.get(o); if (t == null) return false; if (XX.time < t) return true; SKIP.delete(o); return false; };
const skip = (o, s) => { SKIP.set(o, XX.time + (o && o.fort ? 3 : s || TU.skip));      /* 妖潮裡的妖一直在動，過一下就再試 */ if (SKIP.size > 80) for (const [k, t] of SKIP) if (XX.time >= t) SKIP.delete(k); };
let mine = false; const act = f => { mine = true; try { return f(); } finally { mine = false; } };

// ---- 交給角色的方向：走遠路用 Walker，近身自己推 -----------------------------------------------------------------------------
const D = {
  state: 'idle', m: 0, dx: 0, dz: 0, far: false, dodge: false,
  tick(dt) {
    if (S.act.jump) { pause(); return; }      // 玩家自己跳（觸控的跳鈕不經過按鍵事件）
    if (this.dodge) { this.dodge = false; S.act.dodge = true; this.dx = B.dx; this.dz = B.dz; this.m = 1; this.state = 'walk'; return; }
    if (this.far) { W.tick(dt); this.dx = W.dx; this.dz = W.dz; this.m = W.m; this.state = W.state === 'walk' && W.m > 0 ? 'walk' : 'idle'; return; }
    this.state = this.m > 0 ? 'walk' : 'idle';
  }
};
const halt = () => { D.m = 0; if (D.far) { W.stop(); D.far = false; } };
function walk(t, r, rMax) { W.go(t, { r, rMax }); D.far = true; }
function push(x, z, m) { if (D.far) { W.stop(); D.far = false; } const l = hyp(x, z) || 1; D.dx = x / l; D.dz = z / l; D.m = m; }

// ---- 什麼可以打 -----------------------------------------------------------------------------------------------------------
const realm = () => XX.realm && XX.realm.ready ? XX.realm : null, mortal = () => { const R = realm(); return !!(R && R.isMortal()); }, myP = () => { const R = realm(); return R ? R.P() : PL.lv || 1; };
const after = e => e.aggro && (e.rep ? !!e.onMe : !(e.tg && e.tg.id && e.tg !== P));      // 正在追她
let MOR = false, MYP = 1, QT = '', QS = null, QR = null, HARE = false;      // 半秒看一次的事
const WHY = { boss: 'boss', high: 'high' };
function weigh(e) {      // '' 可以打；'no' 不該碰；'boss'、'high' 打不過
  if (!e || !e.alive || !(e.hp > 0) || e.kind !== 'enemy' || !e.T || e.rival || e.yielded || e.dummy || e.immune) return 'no';
  if (XX.duelRing && XX.duelRing.on && XX.duelRing.bars(e)) return 'no';
  if (e.mundane) return MOR || HARE ? '' : 'no';
  if (e.passive || MOR) return MOR && !e.passive ? WHY.high : 'no';
  if (e.saga) return e.aggro ? '' : 'no';      // 劇情裡的對手：開打了才算
  if (e.fort) return '';      // 水寨的妖潮：旁邊有一整寨高手，大妖也一起打
  if (e.wb || e.boss || e.owner && e.owner.wb || e.rank >= 6) return WHY.boss;
  const d = (e.p || e.lv || 1) - MYP; return d > (e.rank >= 5 ? TU.upChief : e.rank >= 3 || e.elite ? TU.upElite : TU.up) ? WHY.high : '';
}
const meek = e => !MOR && (e.rank >= 6 || e.boss) && !e.wb && !(e.owner && e.owner.wb) && (e.p || e.lv || 1) - MYP <= TU.upLord && (B.dps[1] < 5 || !tough(e));      // 低她一大截的領主、首領：不去招惹，追上來也不必逃
const stand = e => { const w = weigh(e); if (w === 'boss' && meek(e)) return ''; return w === 'high' && !MOR && (e.p || 1) - MYP <= TU.up && !tough(e) ? '' : w; };      // 被它追上了：略強而已，打得過就還手
function tough(e) {      // 打得贏但太費力的：依她實際出手有多重來估，估計要賠上八成血就不主動找
  if (e.mundane || e.fort) return false; const el = e.elite || e.rank >= 3; if (B.dps[1] < 5) return el && !B.hard; const sec = e.hp / Math.max(1, B.dps[0] / B.dps[1]); return sec > 45 || sec * (e.atk || 0) / (PL.hpMax || 1) * .3 > (el ? .7 : 1);
}
const raid = () => { const F = XX.fort, r = F && F.raid && F.raid.state; return !!r && r.st !== 'end' && !!F.inside && F.inside(P.x, P.z, 6); };      // 水寨正在擋妖潮：先打進了寨的，不去採東西、不往外跑
const inFort = e => { const g = e.T.guest; return !!(g && g.mode === 'fight' && g.fy == null && !g.inW); };
function wanted(e) {      // 追蹤中的任務要的
  if (e.saga) return false; if (QS) { if (QS.at === '*') return !QS.types || QS.types.indexOf(e.type) >= 0; const r = QR; return !!r && hyp(r.x - e.x, r.z - e.z) <= r.rb; }
  return e.mundane ? HARE : QT.length > 0 && QT.indexOf(e.T.name) >= 0;
}
function facts() {
  MOR = mortal(); MYP = myP(); QT = ''; QS = QR = null; const TL = XX.townLife, SG = XX.saga; HARE = false; if (!TL) return;
  try {
    const q = TL.quest(); if (q && q.text) { QT = q.text; const id = trackId(q); if (id) { const s = SG.step(id); if (s && s.k === 'kill') { QS = s; if (s.at !== '*') QR = REG(s.at); } } }
    const a = TL.state && TL.state.tasks && TL.state.tasks.r_hare; HARE = !!a && (a.have | 0) < 5;
  } catch (e) { XX.logErr('auto.facts', e); }
}
const REG = id => XX.qingzhou && XX.qingzhou.region ? XX.qingzhou.region(id) : null;
function trackId(q) { const s = String(q.stage || ''), SG = XX.saga; if (!s.startsWith('saga_') || !SG || !SG.actives) return ''; let b = ''; for (const id of SG.actives()) if (s.startsWith('saga_' + id) && id.length > b.length) b = id; return b; }
const rad = () => TU.R[cfg.r] + B.wide, eY = e => e.y == null ? P.y : e.y, dist = e => hyp(e.x - P.x, e.z - P.z), home = o => hyp(o.x - HOME.x, o.z - HOME.z);

// ---- 什麼可以採：一般的採集點；田、箱子、機緣、別人的東西不碰；劇情要採的，只在正追蹤那件事時採 ------------------------------------------------
const NODE = /^(eco_|koi_|mine_)/; let TOWN = null;
function node(o) {
  if (!o || o.off || typeof o.id !== 'string') return false; if (NODE.test(o.id)) return true;
  if (!TOWN) { TOWN = new Set(); try { for (const n of XX.townLife.gatherNodes()) TOWN.add(n.id); } catch (e) { /* 沒有鎮上採集 */ } }
  if (TOWN.has(o.id)) return true; if (!o.id.startsWith('saga_g:')) return false;
  const q = XX.townLife.quest(), id = q && q.text ? trackId(q) : ''; if (!id) return false; const s = XX.saga.step(id), k = o.id.slice(7 + id.length); return !!s && s.k === 'gather' && o.id.startsWith('saga_g:' + id) && +k < s.n;
}
const nodeName = o => { let l = ''; try { l = typeof o.label === 'function' ? o.label(o) : o.label; } catch (e) { l = ''; } l = String(l || ''); const i = l.indexOf('・'); return (i >= 0 ? l.slice(i + 1) : l).replace(/（.*$/, ''); };
const foeName = e => e.name || e.T.name;

// ---- 找下一個 -------------------------------------------------------------------------------------------------------------
const L_ = () => XX.enemies || [], IN = () => XX.playerFx.interactables;
function attacker() {      // 追著她的：近的先。打不過的回 -1
  let b = null, bd = 1e9, bad = null; const L = L_(); B.foes = 0;
  for (let i = 0; i < L.length; i++) { const e = L[i]; if (!e.aggro || !e.alive || e.kind !== 'enemy' || !after(e)) continue; const d = dist(e); if (d > 34 || Math.abs(eY(e) - P.y) > 14) continue; B.foes++; const w = stand(e); if (w) { if (w !== 'no' && d < 26) bad = e; continue; } if (skipped(e) && d > 6) continue; const s = d - (e === B.e ? 3 : 0) - (e.hp < e.hpMax * .4 ? 1.5 : 0); if (s < bd) { bd = s; b = e; } }
  B.badFoe = bad; return b;
}
function guarded(x, z, y) { const L = L_(); for (let i = 0; i < L.length; i++) { const e = L[i]; if (!e.alive || e.kind !== 'enemy' || e.mundane || e.passive) continue; const w = weigh(e); if ((w === 'boss' && !meek(e) || w === 'high' || !w && e.rank >= 4 && tough(e)) && Math.abs(eY(e) - y) < 9 && hyp(e.x - x, e.z - z) < (e.wb ? 40 : (e.T.aggro || 9) + 2)) return true; } return false; }      // 旁邊有惹不起的
const shun = o => XX.time < B.awT && hyp(o.x - B.awX, o.z - B.awZ) < 26 + (B.away ? Math.min(4, B.runs) * 5 : 0);      // 剛從這附近的強敵手裡逃開：四十五秒內換另一邊
function crowd(e) { let n = 0; const L = L_(); for (let i = 0; i < L.length; i++) { const o = L[i]; if (o !== e && o.alive && o.kind === 'enemy' && !o.mundane && !o.passive && hyp(o.x - e.x, o.z - e.z) < 8) n++; } return n; }      // 落單的先打
const CS = []; let cn = 0;
function put(o, s, g) { let c = CS[cn]; if (!c) c = CS[cn] = { o: null, s: 0, g: false }; cn++; c.o = o; c.s = s; c.g = g; }
function look() { if (B.row > 3) B.hard = true;      // 附近能打的、能採的，交給找路挑走起來最近的一個
  cn = 0; const R = rad(), RD_ = raid(); let want = RD_, strong = false, later = ST.kills + ST.picks > 0;      // strong：有，但打不過；later：等一等會有
  if (cfg.k !== 1) { const L = L_(); for (let i = 0; i < L.length; i++) { const e = L[i]; if (e.fort) { if (RD_ && e.alive && e.kind === 'enemy' && !skipped(e) && !(e.invuln > 0) && inFort(e) && Math.abs(eY(e) - P.y) < 6 && home(e) < R + 20) put(e, dist(e) - (e.hp < e.hpMax * .5 ? 6 : 0), false); continue; } const w = weigh(e); if (w) { if (w !== 'no' && e.alive && home(e) < R + 8) strong = true; continue; } if (home(e) > R || tooFar(e)) continue; if (skipped(e) || e.noLock || e.invuln > 0 || e.state === 'return') { later = true; continue; } if (tough(e) || shun(e)) { strong = true; continue; } if (Math.abs(eY(e) - P.y) > 30 || e.aggro && !after(e) || e.rep && e.aggro && !e.onMe) continue; const q = wanted(e); if (q && !want) { want = true; cn = 0; } if (want && (!q || RD_)) continue; if (guarded(e.x, e.z, eY(e))) { strong = true; continue; } put(e, dist(e) - (e.hp < e.hpMax * .95 ? 14 : 0) + (e.elite || e.rank >= 3 ? 12 + e.rank * 3 : 0) + crowd(e) * 6 - Math.min(36, B.row * 7), false); } }
  if (cfg.k !== 0 && !want) { const L = IN(); for (let i = 0; i < L.length; i++) { const o = L[i]; if (!o || home(o) > R || tooFar(o)) continue; if (o.off) { if (typeof o.id === 'string' && NODE.test(o.id)) later = true; continue; } if (!node(o)) continue; if (skipped(o)) { later = true; continue; } const s = o.id.startsWith('saga_g:'); if (shun(o) || guarded(o.x, o.z, o.y == null ? P.y : o.y)) { strong = true; continue; } put(o, dist(o) - (s ? 40 : 0) + crowd(o) * 8 + Math.min(0, B.row) * 7, true); } }
  if (!cn) { if (RD_) later = true; B.none = later ? '' : strong ? 'strong' : 'empty'; return false; } B.none = ''; B.noneT = 0; CS.length = Math.max(CS.length, cn); const n = cn; for (let i = n; i < CS.length; i++) { CS[i].s = 1e9; CS[i].o = null; } CS.sort((a, b) => a.s - b.s);
  GOALS.length = 0; CAND.length = 0; for (let i = 0; i < n && i < 12; i++) { const c = CS[i], o = c.o, g = TOK[i]; if (i && c.s > CS[0].s + 9) break; g.x = o.x; g.z = o.z; g.y = o.y != null && isFinite(o.y) ? o.y : undefined; g.r = c.g ? Math.max(1.1, (o.r || 2.2) * .72) : (o.r || .5) + 2; GOALS.push(g); CAND.push(o); }
  B.job = NAV.find(GOALS, { max: B.wide ? 45000 : 9000 }); return true;
}
const isMob = o => !!o && o.kind === 'enemy';
function take(o) { B.lost = 0; if (isMob(o)) { B.e = o; B.n = null; B.st = 'fight'; B.act = 0; B.best = o.hp; B.bestT = XX.time; B.seeT = 0; } else { B.n = o; B.e = null; B.st = 'pick'; B.act = 0; B.node = 0; B.wait = 0; } halt(); }
function drop() { B.e = null; B.n = null; B.act = 0; if (B.job) { NAV.cancel(B.job); B.job = null; } halt(); B.st = 'look'; B.sl = .15 + rnd() * .3; }

// ---- 打 --------------------------------------------------------------------------------------------------------------------
function aim(e) { const T = TGT.cur; if (!T || T.ref !== e) { if (TGT.hard) return; TGT.cur = tgMake('xx', e); TGT.go = null; } TGT.manualT = time + 1; TGT.auto = true; }
const reachSk = sk => { const p = sk.params || {}, r = sk.range || 0; switch (sk.shape) { case 'arc_cone': return (p.radius || r) * .9; case 'circle_aoe': return p.targetPoint ? r * .92 : (p.radius || r) * .82; case 'line_pierce': return (p.length || r) * .88; case 'dash_strike': return (p.dash || r) * .9; case 'ground_zone': return sk.slot === 'melee' ? (p.radius || r) * .8 : r * .92; default: return r * .92; } };
function castTry(slot, gap, reserve) {      // 冷卻好了、內力夠、距離對，過一下才按
  const s = C.castState(slot); if (!s.ready) { RDY[slot] = -1; return false; } const sk = s.skill;
  if (slot !== 'buff') { if (gap > reachSk(sk)) return false; if (sk.slot === 'melee' && gap > 4 && sk.shape !== 'dash_strike') return false; } else if (s.active) return false;
  const sp = sk.resType === 'spirit_mana' || sk.resType === 'hp_and_mana'; if (sk.resType === 'hp_and_mana' && PL.hp < PL.hpMax * .4) return false; if (!sp && s.cost > 0 && PL.mp - s.cost < PL.mpMax * reserve) return false;
  if (RDY[slot] < 0) { RDY[slot] = XX.time + .12 + rnd() * .4; return false; } if (XX.time < RDY[slot]) return false;
  if (P.atk > 0 && (P.atkRate ? P.atk / P.atkRate : P.atk) > .12) return false;      // 讓手上這一招打完
  RDY[slot] = -1; return act(() => C.cast(slot));
}
function threat(e) {      // 這一招打得到她嗎；回傳還有幾秒（沒有就 -1）
  const a = e.cur; if (!a || e.state !== 'windup') return -1; const s = e.sc || 1, left = (e.windDur || 0) - (e.stT || 0), ex = P.x - e.x, ez = P.z - e.z, d = hyp(ex, ez);
  switch (a.shape) {
    case 'cone': if (d > (a.r || 3) * s + .5 || d > 1 && Math.abs(angD(Math.atan2(ex, ez), e.ayaw)) > (a.angle || 90) * .00873 + .15) return -1; break;
    case 'line': case 'dash': { const c = Math.sin(e.ayaw), k = Math.cos(e.ayaw), al = ex * c + ez * k, sd = Math.abs(ex * k - ez * c), len = a.shape === 'dash' ? hyp(e.ax - e.x, e.az - e.z) + e.r + 1 : (a.len || 5) * s; if (al < -.5 || al > len + .5 || sd > (a.w || 1.4) * s * .5 + .5) return -1; break; }
    case 'circle': case 'leap': if (hyp(P.x - e.ax, P.z - e.az) > (a.r || 2.5) * s + .4) return -1; break;
    default: return -1;
  } return left;
}
function heavy(e) { const a = e.cur; return !!a && (a.mult >= 1.15 || e.elite || e.boss || !!a.status || e.atk * a.mult > PL.hpMax * .09); }
function dodgeLook() {      // 看見重招：每一招只想一次，六成會躲，反應慢半拍
  if (B.dE) { const e = B.dE, l = e.alive ? threat(e) : -1; if (l < 0 || e.cur !== B.dA) { B.dE = null; return; } if (XX.time < B.dT || l > .34 || P.dodge > 0 || P.dcd > 0 || P.air || !XX.canMove() || C.isCasting()) return; B.dE = null; roll(e); return; }
  const L = L_(); for (let i = 0; i < L.length; i++) { const e = L[i]; if (e.state !== 'windup' || !e.alive || e.kind !== 'enemy' || e.auS === e.windDur + e.x || dist(e) > 16) continue; const l = threat(e); if (l < 0) continue; e.auS = e.windDur + e.x; if (l < .15 || !heavy(e) || rnd() > TU.dodge) continue; B.dE = e; B.dA = e.cur; B.dT = XX.time + TU.react[0] + rnd() * (TU.react[1] - TU.react[0]); return; }
}
const TO = { x: 0, y: 0, z: 0 };
function roll(e) {      // 往旁邊或後面閃，落腳處要走得過去
  const c = e.cur, fx = P.x - e.x, fz = P.z - e.z, l = hyp(fx, fz) || 1, ux = fx / l, uz = fz / l, side = c && (c.shape === 'line' || c.shape === 'dash'), s0 = rnd() < .5 ? 1 : -1;
  for (let k = 0; k < 4; k++) { const s = k & 1 ? -s0 : s0, a = k < 2 ? (side ? 1.45 : .75) * s : k === 2 ? 0 : 2.4 * s0, x = ux * Math.cos(a) + uz * Math.sin(a), z = uz * Math.cos(a) - ux * Math.sin(a); TO.x = P.x + x * 3.6; TO.z = P.z + z * 3.6; TO.y = P.y; if (home(TO) < rad() + 25 && NAV.clearLine(P, TO)) { B.dx = x; B.dz = z; D.dodge = true; ST.dodges++; return; } }
}
function fight(dt) {
  if (P.atk > 0 || C.isCasting()) { B.dps[1] += dt; if (B.dps[1] > 60) { B.dps[0] /= 2; B.dps[1] /= 2; } }
  const e = B.e, w = e && after(e) ? stand(e) : weigh(e); if (w || skipped(e) && !(after(e) && dist(e) < 6)) { drop(); return; }      // 走不到但已經咬上來的：照打
  if (!e.aggro && (home(e) > rad() + (TGT.hard && TGT.cur && TGT.cur.ref === e ? 40 : 12) || e.state === 'return' && e.hp > e.hpMax * .3)) { drop(); return; }
  const d = dist(e), er = e.r || .5, gap = d - er, dy = Math.abs(eY(e) - P.y), hid = e.noLock || e.invuln > 0;
  if (e.hp < B.best - .5) { B.best = e.hp; B.bestT = XX.time; } if (gap > 14 || C.isCasting()) B.bestT = Math.max(B.bestT, XX.time - 12); else if (XX.time - B.bestT > 16) { skip(e, 40); ST.fails++; drop(); return; }
  // 走近
  const stop = Math.max(er + .55, Math.min(e.reach || er + 1.5, er + 2.35) - .3), busy = P.atk > 0 || C.isCasting() || P.dodge > 0;
  if ((B.seeT -= dt) <= 0) { B.seeT = .2; B.clear = d < 15 && dy < 3 && NAV.clearLine(P, e, true); }
  if (B.clear) { if (d > stop + (D.m > 0 ? 0 : .25) && !busy) { push(e.x - P.x, e.z - P.z, d > stop + 1.5 ? 1 : .6); if (hyp(P.x - B.px, P.z - B.pz) > .5) { B.px = P.x; B.pz = P.z; B.bad = 0; } else if (XX.canMove() && (B.bad += dt) > 1.2) { B.bad = 0; B.clear = false; B.seeT = 1.5; ST.stuck++; } } else halt(); }
  else if (d <= stop + .25 && dy < 2.6 || busy && gap < 3) halt();      // 隔著石頭、樹根，但已經打得到：站定出手，不往石頭上擠
  else if (!D.far || W.goal !== e) walk(e, Math.max(1.4, er + 1.6), Math.max(3, er + 3));
  else if (W.state === 'fail') { ST.fails++; skip(e); drop(); perch(); return; } else if (W.state === 'arrived') { D.far = false; if (dy > 3) { skip(e); drop(); return; } push(e.x - P.x, e.z - P.z, .6); }
  if (hid) return; if (gap < TU.near) aim(e);
  // 出手
  if (!busy && XX.canMove() && P.air === false && dy < 2.6 && d <= (e.reach || er + 1.5) + .1 && (B.atkT -= dt) <= 0) { aim(e); B.atkT = .02 + rnd() * .07; act(() => C.basicAttack()); }
}
function skills() {      // 十分之一秒想一次
  const e = B.e; if (!e || e.noLock || e.invuln > 0 || P.dodge > 0 || P.air || P.swim || !XX.canMove() || C.isCasting() || Math.abs(eY(e) - P.y) > 4) return;
  const gap = dist(e) - (e.r || .5); if (gap > 24) return; const last = B.foes < 2 && e.hp < e.hpMax * .1 && gap < 2.5;
  if (gap < 10 && !last && !e.mundane && castTry('buff', gap, TU.mpBuff)) return; if (last || !B.clear && gap > 3) return;
  aim(e); if (gap > 3.2) { if (castTry('ranged', gap, TU.mp)) return; } else if (castTry('melee', gap, TU.mp)) return; if (gap <= 3.2) castTry('ranged', gap, TU.mp + .1); else castTry('melee', gap, TU.mp);
}
function pill() {      // 只吃行囊裡帶著的
  const th = TU.pill[cfg.p], k = PL.hp / (PL.hpMax || 1); if (!(th > 0) || k >= th) { B.pillL = 0; return; } if (!B.pillL) { B.pillL = XX.time + .25 + rnd() * .4; return; }
  if (XX.time < B.pillL || XX.time < B.pillT) return; B.pillT = XX.time + .8; const q = C.quickPillInfo(); if (q && q.carried > 0 && q.cdLeft <= 0 && act(() => C.quickPill())) { ST.pills++; B.pillL = 0; }
}
const pillK = () => { if (cfg.p === 2) return 0; const q = C.quickPillInfo(); return q && q.carried > 0 && q.cdLeft < 3 ? (q.heal || 0) / (PL.hpMax || 1) : 0; };      // 馬上能吃的那一顆補幾成；境界高了，低階的丹補不了多少，不能指望

// ---- 撤退 ------------------------------------------------------------------------------------------------------------------
const RUN = { x: 0, z: 0, y: undefined, dy: 6 };
function flee(why, dodgeIt) {
  B.away = !!dodgeIt; if (dodgeIt) { if (B.badFoe) { B.awX = B.badFoe.x; B.awZ = B.badFoe.z; B.awT = XX.time + 45; } if (XX.time - B.runT > 180) B.runs = 0; B.runs++; B.runT = XX.time; }
  else { B.weak += PL.hp < PL.hpMax * .4 ? 1 : .5; B.fx = P.x; B.fz = P.z; }
  drop(); B.st = 'flee'; B.why = why; B.fled = 0; B.calm = 0; B.far = 0; B.fa = rnd() * .39; NOGO.fill(-1); away();
}
// 往哪裡逃：一口氣跑出去（怪追出三十幾公尺就算了），不在怪堆裡兜圈子。四面八方遠近各看一點：沿路和那一頭離怪越遠越好，安全的地方更好；挑幾個交給找路，走得到的裡頭最近的一個
const WAY = []; for (let i = 0; i < 48; i++) WAY.push({ s: 0, x: 0, z: 0, k: 0 }); const NOGO = new Float32Array(48).fill(-1), RD = [62, 46, 30];
function away() {
  if (B.job) { NAV.cancel(B.job); B.job = null; } halt(); const L = L_(), w = XX.world, sh = shun(P); let n = 0;
  for (let d = 0; d < 3; d++) for (let k = 0; k < 16; k++) {
    const q = WAY[n++], a = k * Math.PI / 8 + B.fa, r = RD[d], ux = Math.sin(a), uz = Math.cos(a); q.x = P.x + ux * r; q.z = P.z + uz * r; q.k = d * 16 + k; q.s = (62 - r) * .6 + rnd() * 5 + (XX.time < NOGO[d * 16 + k] ? 300 : 0) - (w && w.isSafe && w.isSafe(q.x, q.z) ? 25 : 0);
    for (let i = 0; i < L.length; i++) { const e = L[i]; if (!e.alive || e.kind !== 'enemy' || e.mundane || e.passive) continue; const X = e.x - P.x, Z = e.z - P.z; if (X * X + Z * Z > 8100) continue; const t = clamp01((X * ux + Z * uz) / r), g = hyp(X - ux * r * t, Z - uz * r * t), f = hyp(X - ux * r, Z - uz * r), v = e.rank >= 5 ? 2 : 1; if (g < 10 && t > .06) q.s += (10 - g) * 3 * v; if (f < 24) q.s += (24 - f) * 1.4 * v; }
    if (sh) { const f = hyp(q.x - B.awX, q.z - B.awZ); if (f < 34) q.s += (34 - f) * 2; }
  }
  WAY.sort((a, b) => a.s - b.s); GOALS.length = 0; for (let i = 0; i < 8; i++) { const c = WAY[i], g = TOK[i]; if (i && c.s > WAY[0].s + 14) break; g.x = c.x; g.z = c.z; g.y = undefined; g.r = 3; GOALS.push(g); }
  B.job = NAV.find(GOALS, { max: 24000 }); B.fdT = 0;
}
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
// 打著打著被擠上了陡坡、石壁：四面都走不通，找路也沒有起點。往低處溜下來。回傳是不是這樣
function perch() {
  if (P.air || B.slip > 0) return B.slip > 0; let b = P.y - .8, f = false; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, c = Math.sin(a), d = Math.cos(a); TO.x = P.x + c * 2.6; TO.z = P.z + d * 2.6; TO.y = P.y; if (NAV.clearLine(P, TO, true)) return false; const y = XX.groundY(TO.x, TO.z, P.y); if (y < b) { b = y; B.lx = c; B.lz = d; f = true; } }
  if (f) B.slip = .5; return f;
}
function dash(dt) {      // 路還在算：先往走得通的方向跑，不站著挨打
  if ((B.fdT -= dt) > 0) return; B.fdT = .25; const c = WAY[0], a0 = Math.atan2(c.x - P.x, c.z - P.z);
  for (let k = 0; k < 13; k++) { const q = a0 + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * .5; TO.x = P.x + Math.sin(q) * 5; TO.z = P.z + Math.cos(q) * 5; TO.y = P.y; if (NAV.clearLine(P, TO)) { push(Math.sin(q), Math.cos(q), 1); return; } } halt();
}
function fleeing(dt) {
  const fit = B.away && !MOR && PL.hp > PL.hpMax * .5 && B.runs < (PL.hp > PL.hpMax * .75 ? 9 : 3);      // 躲開強敵就能接著做；不然（傷重、退太多次）要等身邊都沒有人追了才坐下
  B.fled += dt; if (fit ? B.badFoe : B.foes) B.calm = 0;      // 躲強敵：強敵甩掉了就好，跟來的小怪回頭打
  else B.calm += dt; const s = W.state;
  if (P.dcd <= 0 && !(P.dodge > 0) && XX.time > B.rn) { let c = 0; const L = L_(); for (let i = 0; i < L.length; i++) if (L[i].alive && L[i].aggro && dist(L[i]) < 5) c++; if (c && D.m > 0) { B.dx = D.dx; B.dz = D.dz; D.dodge = true; B.rn = XX.time + .9 + rnd() * .5; } }      // 被咬著：邊跑邊閃
  if (B.calm > 1 && fit) { drop(); return; }      // 甩掉了、傷得不重：換另一邊接著做；一直這樣又越傷越重就停
  if (B.calm > 1 && !MOR && !B.away && B.weak < 3) { drop(); B.st = 'rest'; B.wait = .4; B.idle = 0; B.awX = B.fx; B.awZ = B.fz; B.awT = XX.time + 45; return; }      // 撐不住而退：脫了身就打坐，養好了換另一邊；一直養不好，第三次才停
  if (B.calm > 1 && !MOR && B.away && !B.foes && B.runs < 9 && B.weak < 3) { B.weak += .5; drop(); B.st = 'rest'; B.wait = .4; B.idle = 0; return; }      // 躲開了但傷重：先養好；一直養不好才停
  if (B.fled > 28 && B.foes && !B.away) { drop(); B.bay = XX.time + 20; return; }      // 甩不掉：與其站著挨打，不如回頭打完。這一陣子不再退，不然下一刻又轉身跑
  if (B.calm > 1 || B.fled > (B.foes ? 45 : 28)) { stop(B.why); return; } const j = B.job;
  if (j) { if (j.state === 'run') { dash(dt); return; } B.job = null; const g = j.state === 'ok' && GOALS[j.hit]; if (g) { RUN.x = g.x; RUN.z = g.z; RUN.y = undefined; walk(RUN, 3, 7); return; } if (perch()) return; B.far++; B.fled += .2; for (let i = 0; i < GOALS.length; i++) NOGO[WAY[i].k] = XX.time + 6; if (B.far % 6 === 0) { B.fled += 1; NOGO.fill(-1); B.fa = rnd() * .39; } away(); dash(dt); return; }
  if (s === 'arrived' || s === 'fail' || s === 'idle') { if (B.foes) { if (s === 'fail') B.fled += 1; away(); } else halt(); }
}

// ---- 採 --------------------------------------------------------------------------------------------------------------------
function pick(dt) {
  const o = B.n, d = dist(o), r = o.r || 2.4, busy = !!(XX.townLife && XX.townLife.gathering && XX.townLife.gathering());
  if (B.act === 2) { halt(); if (busy) return; if ((B.wait -= dt) > 0) return; if (o.off || !IN().includes(o)) { ST.picks++; if (B.wide) setHome(true); B.row = Math.max(0, B.row) + 1; } else skip(o, 20); drop(); B.sl = .1; return; }      // 採完了
  if (o.off || !IN().includes(o)) { drop(); return; }
  if (d > r * .8 || Math.abs((o.y == null ? P.y : o.y) - P.y) > 2.8) {
    if (!D.far || W.goal !== o) walk(o, Math.max(1, Math.min(r * .62, 1.9)), r - .25); else if (W.state === 'fail') { ST.fails++; skip(o); drop(); } else if (W.state === 'arrived') { D.far = false; if (B.act !== 1) { B.act = 1; B.wait = .3 + rnd() * .3; } if (d > r - .1) { ST.fails++; skip(o); drop(); return; } press(dt, o); } B.act === 1 && W.state !== 'walk' && press(dt, o); return;
  }
  if (D.far && W.state === 'walk' && d > 1.3 && d > r * .62) return; halt(); if (B.act !== 1) { B.act = 1; B.wait = .3 + rnd() * .3; } press(dt, o);
}
function press(dt, o) {      // 站定，看見的提示真的是這一株才按
  P.yaw += angD(Math.atan2(o.x - P.x, o.z - P.z), P.yaw) * Math.min(1, dt * 9); if ((B.wait -= dt) > 0 || P.atk > 0 || P.air || !XX.canMove()) return; if (hyp(P.vx, P.vz) > .4) return;
  const c = XX.playerFx.currentInteractable(); if (c === o) { B.act = 2; B.wait = .55 + rnd() * .25; act(() => XX.press('interact')); B.node = 0; return; }
  B.node += dt; if (B.node > 1.2 && B.node - dt <= 1.2 && dist(o) > .9) { TO.x = o.x; TO.z = o.z; walk(o, .7, (o.r || 2.4) - .2); } if (B.node > 3.5) { ST.fails++; skip(o, 90); drop(); }      // 旁邊的人比較近：再靠近一點，不行就算了
}

// ---- 每幀 ------------------------------------------------------------------------------------------------------------------
const wantRest = () => PL.hp < PL.hpMax * TU.rest[cfg.p] || cfg.k !== 1 && PL.mpMax > 0 && PL.mp < PL.mpMax * .12;
const med = on => { const F = XX.playerFx; if (F && F.meditate && !!F.isMeditating() !== on) act(() => F.meditate(on)); };
function foeNear(r) { const L = L_(); for (let i = 0; i < L.length; i++) { const e = L[i]; if (e.alive && e.kind === 'enemy' && !e.mundane && !e.passive && dist(e) < r) return true; } return false; }
function rest(dt) {
  if (PL.meditating) { halt(); if (PL.hp >= PL.hpMax * TU.restTo && PL.mp >= PL.mpMax * .6) { med(false); drop(); } return; }
  if (D.far && W.state !== 'arrived' && W.state !== 'fail' && W.state !== 'idle') return; halt(); if ((B.wait -= dt) > 0) return; B.wait = 1;
  if (foeNear(13) && B.mv < 4) { B.mv++; B.st = 'flee'; B.away = false; B.fled = 0; B.calm = 0; away(); return; } if (!wantRest() && PL.hp >= PL.hpMax * TU.restTo) { drop(); return; } med(true); if (!PL.meditating) { B.idle += 1; if (B.idle > 4) { B.idle = 0; B.st = 'wait'; } }
}
function locked() {      // 玩家自己鎖定了一隻：打得過就打那一隻；不該打的（或走不到的）放開鎖定，免得招招揮空
  if (!TGT.hard || !TGT.cur) return; const e = TGT.cur.ref; if (e === B.e && B.st === 'fight') return; const w = !e || !e.alive ? 'no' : after(e) ? stand(e) : weigh(e);
  if (e && !w && !skipped(e) && dist(e) < 34) { if (PL.meditating) med(false); if (B.job) { NAV.cancel(B.job); B.job = null; } take(e); } else if (B.st === 'fight') XX.lockOff();
}
function losing() {      // 照這樣打下去會輸：剩下的敵人還要打多久，比她還撐得了多久長得多
  if (!B.foes || B.dps[1] < 2 || !(B.lossL > .012) || PL.hp > PL.hpMax * (B.foes > 3 ? .75 : .6)) return false; let hp = 0; const L = L_(), d = Math.max(1, B.dps[0] / B.dps[1]);
  for (let i = 0; i < L.length; i++) { const e = L[i]; if (e.aggro && e.alive && e.kind === 'enemy' && after(e) && dist(e) < 20) hp += e.hp; } return hp / d > (PL.hp / PL.hpMax - .1 + pillK()) / B.lossL * 1.4 && hp / d > 5;
}
function think() {      // 十分之一秒：危險、丹藥、該做什麼
  { const l = B.hp0 > PL.hp ? (B.hp0 - PL.hp) / (PL.hpMax || 1) : 0; B.loss += (l * 10 - B.loss) * .05; B.lossL += (l * 10 - B.lossL) * .012; B.hp0 = PL.hp; if (PL.hp > PL.hpMax * .8) B.weak = B.mv = 0; } pill(); const a = attacker();      // loss：這兩秒掉血有多快
  if (B.st === 'flee') return; locked();
  if (B.badFoe && !(a && a.saga)) { const wb = XX.worldBoss && XX.worldBoss.boss && XX.worldBoss.boss(); flee(MOR ? '凡人之軀傷不得妖物，先退開了。自動已停' : wb && dist(wb) < 80 ? '世界首領就在附近，先退開了。自動已停' : '遇上打不過的妖物，先退開了。自動已停', true); return; }
  if (B.bay && (!B.foes || XX.time > B.bay)) B.bay = 0;
  if (!B.bay && B.foes && PL.hp < PL.hpMax * Math.min(.5, Math.max(TU.flee + TU.fleeMore * (B.foes - 1), .1 + B.loss * 2.6)) && pillK() < .15 && !(B.foes === 1 && B.e && B.e.hp < B.e.hpMax * .08)) { flee('撐不住了，先退回來。自動已停'); return; }
  if (!B.bay && losing()) { flee('撐不住了，先退回來。自動已停'); return; }
  if (a && a !== B.e && !(TGT.hard && B.e && TGT.cur && TGT.cur.ref === B.e) && (B.st !== 'fight' || !B.e || !after(B.e) || dist(B.e) > dist(a) + 4)) { if (PL.meditating) med(false); if (B.job) { NAV.cancel(B.job); B.job = null; } take(a); }
  if (B.st === 'fight') { dodgeLook(); skills(); return; }
  if (B.st !== 'rest' && !B.foes && B.act !== 2 && wantRest()) { drop(); B.st = 'rest'; B.wait = .4; B.idle = 0; return; }
}
function brain(dt) {
  B.t += dt; if ((B.th -= dt) <= 0) { B.th = .1; think(); if (!B.on) return; }
  if (B.slip > 0) { B.slip -= dt; push(B.lx, B.lz, 1); if (B.slip <= 0 && B.st === 'flee') away(); return; }
  switch (B.st) {
    case 'fight': fight(dt); break;
    case 'pick': pick(dt); break;
    case 'flee': fleeing(dt); break;
    case 'rest': rest(dt); break;
    case 'wait': B.dryT += dt; if (B.none && (B.noneT += dt) > 60) { stop(noneText() + '。自動已停'); return; } if (D.far) { if (W.state === 'arrived' || W.state === 'fail') halt(); } else if (home(P) > 5 && !B.homeT && !shun(HOME)) { B.homeT = 1; walk(HOME, 1.6, 5); } if ((B.sl -= dt) <= 0) { B.sl = raid() ? .4 : 1.2; if (look() || further()) B.st = 'seek'; } break;
    case 'seek': { const j = B.job; if (!j) { drop(); break; } if (j.state === 'run') break; B.job = null; if (j.state === 'ok' && CAND[j.hit]) { if (PL.meditating) med(false); B.homeT = 0; B.calm = 0; if (B.wide && home(CAND[j.hit]) <= TU.R[cfg.r]) B.wide = 0; take(CAND[j.hit]); B.dryT = 0; } else { ST.fails++; if (!perch()) for (const o of CAND) skip(o); B.wide = 0; B.st = 'wait'; B.sl = .3; } break; }
    default: if ((B.sl -= dt) > 0 || B.resume) break; if (look()) B.st = 'seek'; else { B.st = 'wait'; B.sl = 1.2; B.homeT = 0; B.hard = true; }      // 只剩精英：還沒量過出手輕重，也去試一隻
  }
}
// 範圍裡空空的：往外多看一段，有就走過去、以那裡為中心。最遠離最初開啟處一段路；鎮上、城裡不往外走，四處祕境的安全院落（圓樓）例外
function further() {
  if (raid()) return false; if (B.wide || cfg.r === 0 || B.dryT < TU.moreT[B.none ? 0 : 1]) return false; const w = XX.world; if (w && w.isSafe && w.isSafe(P.x, P.z)) { const r = XX.qingzhou && XX.qingzhou.at ? XX.qingzhou.at(P.x, P.z) : null, ZP = XX.enemySys && XX.enemySys.zonePop; if (!r || !ZP || !ZP[r.id]) return false; }
  B.wide = TU.more; B.dryT = 0; const n0 = B.none; if (look()) { if (!B.told) { B.told = true; say('近處沒有，往外走走'); } return true; } B.wide = 0; B.none = B.none || n0; return false;
}
const tooFar = o => hyp(o.x - B.ox, o.z - B.oz) > TU.R[cfg.r] + TU.more * 2;      // 一處一處往外走，也有個盡頭
const noneText = () => B.none === 'strong' ? '附近的妖物太強，換個地方吧' : '這一帶沒有' + (cfg.k === 0 ? '可打的妖物' : cfg.k === 1 ? '可採的東西' : '可打可採的');
const setHome = near => { HOME.x = P.x; HOME.z = P.z; HOME.y = P.y; B.map = NAV.mapOf(P.x, P.z); B.wide = 0; B.dryT = 0; if (!near) { B.ox = P.x; B.oz = P.z; } };
const release = () => { halt(); if (NAV.driving() === D) NAV.drive(null); };
function pause(s) { if (!B.on) return; if (!(B.hold > 0)) { if (B.st === 'flee') B.st = 'look'; if (B.job) { NAV.cancel(B.job); B.job = null; } release(); if (!B.medOwn) med(false); TGT.manualT = 0; } B.hold = Math.max(B.hold, s || TU.hold); }

const bar = () => {      // 為什麼現在不能開（空字串 = 可以）
  if (XX.state !== 'play' || PL.dead) return ' '; if (XX.duelRing && XX.duelRing.on) return '比試中不能自動'; if (XX.boat && XX.boat.aboard || P.onRaft) return '下了船才能自動'; if (XX.interior && (XX.interior.active || XX.interior.busy)) return '屋裡沒有怪，也沒有可採的東西';
  if (P.fly) return '先收劍落地，才能自動'; const m = NAV.mapOf(P.x, P.z); return m === 'up' || m === 'qz' || m === 'md' ? '' : '這個地方得自己來';
};
function start() {
  if (B.on) return true; const w = bar(); if (w) { say(w === ' ' ? '' : w); return false; }
  B.on = true; B.act = 0; B.none = ''; B.noneT = 0; B.medOwn = false; B.awT = -999; B.runs = 0; B.hard = false; B.row = 0; B.dps[0] = B.dps[1] = 0; B.loss = B.lossL = 0; B.weak = B.bay = B.mv = B.slip = 0; B.told = false; B.hp0 = PL.hp; B.hold = 0; B.resume = null; B.moved = false; setHome(); facts(); SKIP.clear(); B.st = 'look'; B.sl = .2; B.e = B.n = B.job = null; B.dE = null; B.mapT = .5; B.homeT = 0; for (const k in ST) ST[k] = 0; if (PL.meditating && !wantRest()) med(false);
  XX.emit('auto', true, ''); return true;
}
function stop(why) {
  if (!B.on) return; drop(); B.on = false; B.st = 'look'; B.resume = null; release(); TGT.manualT = 0; if (why) A0.lastStop = why + (B.badFoe ? '（' + foeName(B.badFoe) + '）' : ''); say(why); XX.emit('auto', false, why || '');
}
const toggle = () => B.on ? (stop(''), false) : start();
function set(k, v) { if (!(k in cfg) || !(v === 0 || v === 1 || v === 2)) return; cfg[k] = v; if (XX.save && XX.save.set) XX.save.set('auto', { k: cfg.k, r: cfg.r, p: cfg.p }); if (B.on && B.st !== 'fight' && B.st !== 'flee') drop(); XX.emit('autoCfg', k, v); }

const talking = () => !!(XX.ui && XX.ui.talkOpen && XX.ui.talkOpen());
XX.reg('tick', function autoTick(dt) {
  if (!B.on) return; if (XX.state !== 'play') { if (XX.state !== 'paused' && XX.state !== 'menu' || talking()) stop(''); return; } if (!(dt > 0)) return;      // 開行囊、丹爐、裝備頁：站著等，關了接著做
  if (PL.dead) { stop(''); return; } const walking = A0.walking;
  if ((B.mapT -= dt) <= 0) {      // 半秒一次：換了地方、上了船、進了屋、說起話來，就停
    B.mapT = .5; facts(); const I = XX.interior;
    if (XX.boat && XX.boat.aboard || P.onRaft) { stop('上船了，自動已停'); return; } if (I && (I.active || I.busy)) { stop(walking ? '' : '進屋了，自動已停'); return; } if (NAV.mapOf(P.x, P.z) !== B.map) { stop('換了地方，自動已停'); return; }
    if (talking()) { stop(''); return; }
  }
  if (XX.duelRing && XX.duelRing.on) { stop(''); return; }
  if (NAV.userMoves()) { if (!walking) { B.moved = true; pause(); } } if (P.fly) pause();
  if (walking) { if (B.st !== 'walk') { drop(); B.st = 'walk'; B.hold = 0; } return; }      // 78-walk.js 正在帶路
  if (B.st === 'walk') { setHome(); B.st = 'look'; B.sl = .2; }
  if (B.medOwn) { if (PL.meditating) B.hold = TU.hold; else B.medOwn = false; }      // 她自己要打坐：坐多久都等
  if (B.hold > 0) { B.hold -= dt; if (B.hold > 0) return; if (B.moved) { B.moved = false; if (home(P) > TU.R[cfg.r] * .5) setHome(); } B.px = P.x; B.pz = P.z; if (!(B.e && B.st === 'fight')) drop(); }      // 自己走遠了：就在新地方接著做
  if (B.resume && !B.foes && B.st !== 'fight' && B.st !== 'flee' && (B.calm += dt) > .8) { const r = B.resume; B.resume = null; if (r.quest) A0.questWalk(); else A0.walkTo(r.t, r.o); if (A0.walking) return; }
  if (NAV.driving() !== D) NAV.drive(D); brain(dt);
}, 'autoTick');
XX.reg('lateTick', function autoCam(dt) {      // 鏡頭慢慢跟上；玩家一動鏡頭就讓開
  if (!B.on || B.hold > 0 || A0.walking || !(dt > 0)) return; const c = S.cam, F = XX.playerFx.settings, Q = XX.cam && XX.cam.state; if (F && F.autoRotate === false || document.pointerLockElement || TGT.hard) return;
  if (c.yaw !== B.camY || c.pitch !== B.camP) { if (Q && Q.idleT < .05 && c.yaw !== B.camY) B.camT = 2; if (c.pitch !== B.camP) B.camT = 2; } B.camY = c.yaw; B.camP = c.pitch; if ((B.camT -= dt) > 0) return;
  const e = B.st === 'fight' && B.e, sp = hyp(P.vx, P.vz); let y; if (e && dist(e) < 14) { if (dist(e) < 1) return; y = Math.atan2(e.x - P.x, e.z - P.z); } else if (sp > 2.2) y = Math.atan2(P.vx, P.vz); else return;
  const d = angD(y, c.yaw), a = Math.abs(d); if (!B.turn) { if (a > (e ? 1.15 : 1.5)) B.turn = true; else return; } if (a < .4) { B.turn = false; return; } c.yaw += Math.sign(d) * Math.min(a, 1.4) * dt * .95; B.camY = c.yaw;
}, 'autoCam');

// ---- 玩家自己動手 ----------------------------------------------------------------------------------------------------------
{ const f = XX.onAttack; XX.onAttack = function (e) { if (!mine) pause(); return f ? f.apply(this, arguments) : undefined; }; }
const OWN = new Set(['attack', 'melee', 'ranged', 'buff', 'dodge', 'jump', 'interact', 'meditate']);
XX.on('keydown', code => { if (!B.on || mine) return; for (const a of XX.actionsOf(code)) if (OWN.has(a)) { if (a === 'meditate') B.medOwn = !!PL.meditating && B.st !== 'rest'; pause(); return; } });
XX.on('dodge', () => { if (B.on && !mine && XX.time - (B.rollT || -9) > .3) pause(); });
{ const t = D.tick; D.tick = function (dt) { if (this.dodge) B.rollT = XX.time; t.call(this, dt); }; }
for (const e of ['playerDead', 'duelStart', 'sparStart', 'respawn']) XX.on(e, () => stop(''));
XX.on('enemyHit', (e, v) => { if (B.on && e && e === B.e && v > 0) B.dps[0] += v; });
XX.on('enemyKilled', e => { if (B.on && e && e === B.e) { ST.kills++; if (B.wide && home(P) > 8) setHome(true); B.row = Math.min(0, B.row) - 1; } });
XX.on('autoWalk', (on, why, hit) => {      // 帶路途中遇襲：打完再接著走
  if (!B.on) return; const w = NAV._.A; if (!on && hit === 'hit' && w) { B.resume = { t: w.want, o: w.opt, quest: !!(w.opt && w.opt.quest) }; B.calm = 0; setHome(); B.st = 'look'; B.sl = 0; B.th = 0; } else if (on) B.resume = null; else if (NAV.userMoves()) pause();
});
if (Array.isArray(XX.EVENTS)) XX.EVENTS.push('auto', 'autoCfg');

const KIND = ['打怪', '採集', '兩者'];
function text() {      // 一行：現在在做什麼
  if (!B.on) return ''; if (A0.walking) return '前往中'; if (B.hold > 0) return B.medOwn ? '打坐中・起身後接著' : '暫停・放手後接著'; if (B.resume && B.st !== 'fight') return '打完了，接著走';
  switch (B.st) { case 'fight': return B.e ? '打怪　' + foeName(B.e) : '打怪'; case 'pick': return B.n ? '採集　' + (B.name === B.n ? B.nm : (B.name = B.n, B.nm = nodeName(B.n))) : '採集'; case 'flee': return '撤退中'; case 'rest': return '打坐調息'; case 'wait': return B.none ? noneText() : '附近暫時沒有，等一等'; default: return '四下找找'; }
}
Object.assign(A0, { toggle, start, stop, set, cfg, tune: TU, kinds: KIND, stats: ST, text, bar: () => bar(), mode: () => ({ st: B.st, e: B.e, node: B.n, home: { x: HOME.x, z: HOME.z }, paused: B.hold > 0, foes: B.foes }), weigh: e => { facts(); return weigh(e); }, isNode: node, _: { B, D, W, SKIP, HOME } });
Object.defineProperty(A0, 'on', { configurable: true, enumerable: true, get: () => B.on });
XX.keyMap.auto = XX.keyMap.auto || ['Digit2']; XX.bind('auto', e => { if (!(e && e.repeat)) toggle(); });
})();
