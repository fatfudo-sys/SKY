// 96-bgm-4-state.js — 什麼時候放什麼音樂。      docs/modules/bgm.md
//   由上往下第一個成立的算數：關掉 → 倒下 → 劇情指定（hold）→ 首領 → 比試 → 守寨守關 → 遭遇（疊在當地的曲子上）→ 地底、秘境、塔 → 屋裡 → 地方 → 標題。
//   只讀別的模組，不改它們；全部是這台裝置自己的事，連線的別人不影響。計時用聲音的時鐘，切到背景就跟著停。
//   API XX.bgm { on, piece, want, layer, phase, play(key), sting(k), duck(why, dB), hold(why, key|null), release(why), set(), log, stats(), where() }
(() => {
'use strict';
const XX = window.XX, K = XX && XX.bgmKit, SN = XX && XX.snd; if (!XX || !K || !SN || !XX.on) return;
const { P, SETS } = XX.bgmScore, hyp = Math.hypot, tryq = (f, d) => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } };
const B = XX.bgm = { on: true, log: [], tune: { hold: 4, holdFast: 12, minPlay: 45, fightIn: 1, fightMin: 8, fightOut: 6, bossFar: 90, bossFarT: 10, gap: 12, ph2: .6, ph3: .25 } }, T = B.tune, holds = new Map(), ducks = new Map();
let st = null, pl = null, pc = null, timer = 0, idle = 0, offAt = 0, lastState = 0, padT = 0, padSaid = false;
const S_ = () => (XX.hud && XX.hud.settings) || {};
const s = { place: null, cand: null, candT: 0, since: -99, jump: 0, noZone: 0, night: null, boss: null, bossT: 0, far: 0, fOn: 0, fOff: 0, lay: 0, layT: 0, duel: false, duelLost: false, duelT: -99, stingT: -99, dead: false, tower: false, lateN: 0, lateT: 0, lite: false, moved: 0, lx: 0, lz: 0, title: false };

// ================= 地方 =================
const ZONES = [['sect', 'sect'], ['camp', 'sect'], ['pagodaE', 'sect'], ['f_sect', 'sect'], ['qz_ziyun_foot', 'wildQing'], ['qz_ziyun', 'sect'], ['qz_qinglan', 'sect'], ['qz_talisman_peak', 'sect'], ['qz_danxia_in', 'sect'], ['town', 'town'], ['field_town', 'town'], ['meadow', 'town'],
  ['qz_city', 'city'], ['qz_market', 'city'], ['qz_arena_island', 'city'], ['qz_fort_', 'city'], ['qz_blood_altar', 'demon'], ['mz_', 'demon'], ['qz_bone_cave', 'demon'], ['swordTomb', 'demon'], ['qz_mine_cave', 'dungeon'], ['qz_', 'wildQing'], ['f_qz', 'wildQing'], ['field_qz', 'wildQing']];
const placeOf = B.placeOf = z => { if (!z || !z.id) return null; let b = null; for (const q of ZONES) if (z.id.startsWith(q[0]) && (!b || q[0].length > b[0].length)) b = q; return b ? b[1] : 'wildYun'; };
const DAYS = { sect: ['sectDay', 'sectNight'], town: ['townDay', 'townNight'], city: ['city', 'cityNight'], wildYun: ['wildYun', 'wildYunNight'] };
const night = () => tryq(() => XX.day.isNight(), false), dn = p => (DAYS[p] ? DAYS[p][night() ? 1 : 0] : p);
function place(now) {      // 站得夠久才算換了地方；傳送、進出門、讀檔不用等
  const P0 = S.player, z = XX.interior && XX.interior.active ? null : XX.zone; if (XX.interior && XX.interior.active) return s.place;
  const d = hyp(P0.x - s.lx, P0.z - s.lz); s.lx = P0.x; s.lz = P0.z; if (d > 60) s.jump = now + 2;
  let p = placeOf(z); if (!p) { if (!s.noZone) s.noZone = now; if (now - s.noZone < T.gap && s.place && now > s.jump) return s.place; p = P0.x > 600 ? 'wildQing' : 'wildYun'; } else s.noZone = 0;
  if (p === s.place) { s.cand = null; return p; } if (!s.place || now < s.jump) { s.place = p; s.since = now; s.cand = null; return p; }
  if (s.cand !== p) { s.cand = p; s.candT = now; } const fast = P0.fly || S.horse || tryq(() => XX.boat.aboard, false); if (now - s.candT >= (fast ? T.holdFast : T.hold) && now - s.since >= T.minPlay) { s.place = p; s.since = now; s.cand = null; }
  return s.place;
}
function dungeon() {
  const M = XX.modi && XX.modi.live; if (M) { const id = tryq(() => M.fl.dun.id, ''); return id === 'shuizhai' || id === 'bianhe' ? 'dungeonWater' : id === 'shouchao' ? 'dungeonWar' : 'dungeon'; }
  const R = XX.interior && XX.interior.active && XX.interior.room; if (R && /^wei-/.test(R.id)) return 'dungeonHush'; if (s.tower || tryq(() => XX.mijing.run, null)) return 'dungeon'; return null;
}
const inside = () => { const R = XX.interior && XX.interior.active && XX.interior.room; return R ? R.id : ''; };
B.where = () => ({ place: s.place, zone: XX.zone && XX.zone.id || null, dungeon: dungeon(), room: inside(), night: night() });

// ================= 戰鬥 =================
const near = e => hyp(e.x - S.player.x, e.z - S.player.z);
const okBoss = e => !!e && e.alive !== false && e.hp > 0 && !e.yielded && (XX.enemies || []).includes(e);
const bossUp = e => { if (!e || e.rival || near(e) > T.bossFar) return; s.boss = e; s.far = 0; };
XX.on('bossStart', e => { if (e && e.rival) { s.duel = true; return; } bossUp(e); });
XX.on('bossEnd', (e, won) => { if (e && e === s.boss || !e && s.boss) bossGone(won ? 'win' : 'left'); });
XX.on('bossPhase', (e, n) => { if (e && e === s.boss) s.ph = Math.max(s.ph | 0, n >= 2 ? 2 : 1); });
function bossGone(why) { if (!s.boss) return; const o = (XX.enemies || []).filter(e => e !== s.boss && e.boss && e.engaged && !e.rival && okBoss(e) && near(e) < T.bossFar)[0]; if (o && why === 'win') { s.boss = o; return; } s.boss = null; s.ph = 0; if (pl && pl.bossP) { pl.boss(0, { why }); if (why === 'win') s.stingT = pl.now; } }
function boss(now) {
  const W = XX.worldBoss, w = W && W.engaged && tryq(() => W.boss(), null); if (!s.boss && w && near(w) < T.bossFar && okBoss(w)) bossUp(w);
  const e = s.boss; if (!e) return 0; if (e.hp <= 0 || e.alive === false) { bossGone('win'); return s.boss ? 1 : 0; } if (!okBoss(e) || w && e !== w && e === (W.boss && W.boss()) && !W.engaged) { bossGone('left'); return 0; }
  if (near(e) > T.bossFar) { if (!s.far) s.far = now; if (now - s.far > T.bossFarT) { bossGone('left'); return 0; } } else s.far = 0;
  const k = e.hp / (e.hpMax || e.hp), cur = pl.bossP ? pl.bossP.want : 0; let n = k <= T.ph3 ? 3 : k <= T.ph2 || s.ph >= 2 ? 2 : 1; if (n < cur) { if (k > (cur === 3 ? T.ph3 : T.ph2) + .3 && !(cur === 2 && s.ph >= 2)) s.ph = n < 2 ? 0 : s.ph; else n = cur; } return n;      // 段落只往前；血補回去很多（脫戰重來）才退
}
function duelLive() { return !!tryq(() => XX.route.life.duelNow(), null) || !!tryq(() => XX.duelRing.on, false) || s.peer; }
for (const k of ['duelStart', 'sparStart']) XX.on(k, id => { s.duel = true; s.lost = false; s.yield = false; s.chain = k === 'duelStart' && /^L\d/.test(id); });
XX.on('rivalYield', () => { s.yield = true; }); for (const k of ['rivalWin', 'sparLose']) XX.on(k, () => { s.lost = true; s.lostT = 1; }); for (const k of ['sparWin', 'landingCleared', 'peerSparWin']) XX.on(k, () => { s.yield = true; });
XX.on('socialDuel', d => { if (!d) return; s.peer = d.op === 'start'; if (s.peer) { s.duel = true; s.lost = s.yield = false; } });
XX.on('fortRaid', w => { s.raid = w === 'start'; }); XX.on('scWave', (w, on) => { s.wave = on === 'on'; });
for (const k of ['modiLeave', 'modiFall']) XX.on(k, () => { s.wave = false; s.jump = 1e9; }); XX.on('modiEnter', () => { s.jump = 1e9; });
XX.on('modiClear', () => sting('win')); XX.on('towerFloor', () => { s.tower = true; }); XX.on('towerClear', () => sting('win')); XX.on('breakthrough', (id, ok) => { if (ok) sting('break'); });
XX.on('playerDead', () => { s.dead = true; s.deadNew = true; }); XX.on('respawn', () => { s.dead = false; s.jump = 1e9; }); XX.on('spawn', () => { s.jump = 1e9; }); for (const k of ['interiorEnter', 'interiorLeave']) XX.on(k, () => { s.door = true; if (k === 'interiorLeave') s.jump = 1e9; });
XX.on('saveModeChanged', () => reset()); XX.on('state', (n, p) => { if (n === 'title' || p === 'title') reset(); });
function reset() { Object.assign(s, { place: null, cand: null, boss: null, ph: 0, duel: false, peer: false, raid: false, wave: false, tower: false, dead: false, lay: 0, fOn: 0, fOff: 0, jump: 1e9, noZone: 0 }); holds.clear(); if (pl && pl.bossP) pl.boss(0, { why: 'left', fade: 1.5 }); if (pl) pl.mem = {}; }
function sting(k) { if (!pl || !B.on || pl.bossP || pl.stingAt) return; if (k !== 'lose' && pl.now - s.stingT < 20) return; s.stingT = pl.now; pl.sting(k); }
B.sting = k => { if (pl) pl.sting(k); };

// 遭遇有多重：1 鼓，2 加琵琶，3 加大鼓與號角
function fightLv() {
  if (s.raid || s.wave || tryq(() => XX.intrude.ev && XX.fight.on, false)) return 3; const F = XX.fight; if (!F || !F.on) return 0; if (F.why === 'worldBoss') return 1; let n = 0, el = false; for (const e of XX.enemies || []) if (e.alive && e.hp > 0 && e.aggro && !e.dummy && near(e) < 40) { n++; if (e.elite || e.boss || e.T && e.T.elite) el = true; }
  const Q = XX.player || {}; return n >= 3 || el || Q.hpMax && Q.hp / Q.hpMax < .35 ? 2 : 1;
}
function layer(now) {
  const lv = fightLv(); if (lv) { s.fOff = 0; if (!s.fOn) s.fOn = now; if (s.lay || now - s.fOn >= T.fightIn) { if (!s.lay) s.layT = now; s.lay = Math.max(lv, now - s.layT < T.fightMin ? s.lay : lv); } }
  else { s.fOn = 0; if (s.lay) { if (!s.fOff) s.fOff = now; if (now - s.fOff >= T.fightOut && now - s.layT >= T.fightMin) { s.lay = 0; s.fOff = 0; s.moved = now; } } } return s.lay;
}

// ================= 每 0.25 秒決定一次 =================
B.hold = (why, key) => { holds.set(why, key || null); }; B.release = why => holds.delete(why); B.duck = (why, d) => { if (d) ducks.set(why, d); else ducks.delete(why); };
const TALK = document.getElementsByClassName('on');
function duckNow() {
  let d = 0; for (const v of ducks.values()) d = Math.min(d, v); if (XX.state === 'title') return d; const U = XX.ui || {}, o = tryq(() => U.isOpen && U.isOpen(), null); if (tryq(() => U.talkOpen(), false) || tryq(() => document.getElementById('xhCards').classList.contains('on'), false)) d = Math.min(d, -6);
  else if (o === 'map') d = Math.min(d, -3); else if (o || XX.state === 'paused' || tryq(() => XX.craft.isOpen(), false) || tryq(() => XX.home.panel.on, false)) d = Math.min(d, -6); if (tryq(() => XX.boat.film, null) || XX.state === 'menu') d = Math.min(d, -4); return d;
}
function decide(now) {
  const title = XX.state === 'title', me = XX.player || {}; if (s.jump > 1e8) s.jump = now + 3;
  if (s.deadNew) { s.deadNew = false; s.boss = null; s.ph = 0; s.duel = false; pl.fall(.8); s.loseAt = now + 1; s.stingT = now; B.piece = null; }
  if (s.loseAt && now >= s.loseAt) { s.loseAt = 0; pl.sting('lose'); }
  if (s.dead) { if (me.dead || XX.state === 'dead') return; s.dead = false; s.jump = now + 3; }
  pl.duck(duckNow()); const door = s.door; s.door = false;
  if (title) { s.title = true; pl.muffle(false); pl.layer(0); pl.want('title', { fade: 1.5 }); return; }
  let fade = 3; if (s.title) { s.title = false; fade = 1.2; s.jump = now + 3; }
  if (holds.size) { const k = [...holds.values()].pop(); if (pl.bossP) pl.boss(0, { why: 'left' }); pl.layer(0); pl.want(k, { fade: 2 }); return; }
  const b = boss(now); if (b) { s.lay = 0; if (!pl.bossP) { const e = s.boss, short = e.hp / (e.hpMax || e.hp) < .5; pl.boss(b, { short }); } else pl.phase(b); return; } if (pl.bossP) pl.boss(0, { why: 'left' });
  // 比試：連著幾關之間不斷；停手 15 秒才收
  if (s.duel) { if (duelLive()) { s.duelT = now; s.going = true; } else if (s.going) { s.going = false; if (s.lost) { s.duel = false; sting('lose'); } else if (s.yield) sting('duelWin'); } if (now - s.duelT > (s.chain && s.yield ? 15 : s.yield ? 6 : 4)) { if (!s.duelT || s.duelT < 0) s.duelT = now; else { s.duel = false; s.duelT = -99; } } }
  const room = inside(), dg = dungeon(); if (s.tower && !tryq(() => XX.tower.state.run, null)) s.tower = false;
  let key, muf = false; const pn = place(now);
  if (s.duel) key = 'duel'; else if (dg) key = dg; else if (/^(home|shen)/.test(room)) key = 'home'; else if (/^inn-/.test(room)) key = 'inn'; else { key = dn(pn); muf = !!room; }
  if (door || dg !== s.dg) fade = 1.2; else if (now < s.jump) fade = .8; if (key === 'duel') fade = .6; s.dg = dg;
  const old = pl.key; if (key !== old) { const o2 = old && P[old] && P[old].of || old, k2 = P[key] && P[key].of || key, dayOnly = o2 && DAYS[pn] && DAYS[pn].includes(old) && DAYS[pn].includes(key) || o2 === k2 && !dg; if (dayOnly && pl.cur && pl.cur.nextT - now > 1.2) key = old; }      // 日夜交替等這一句唱完
  pl.muffle(muf); pl.want(key, { fade }); pl.layer(s.duel ? (layer(now), 0) : layer(now)); B.piece = key;
}

// ================= 準備樂器：閒下來才算，一次最多幾毫秒 =================
const phone = () => document.body.classList.contains('touch'), weak = () => (phone() && (navigator.deviceMemory || 8) <= 4) || tryq(() => AQ.on && AQ.rung >= 7, false) || s.lite;
const want = () => { const l = [], add = a => { for (const k of a) if (!l.includes(k)) l.push(k); }, k = pl.key; if (k) add(K.sets(k)); if (XX.state === 'title') return l; const dg = dungeon(), b = SETS.boss; if (dg || s.boss || pl.bossP || tryq(() => XX.zone.kind === 'boss', false)) add(b); add(SETS.fight); add(SETS.fight2); add(SETS.fight3); add(b); return l; };      // 首領隨時會遇到，記憶體少的機器也先備好
function prep() {
  idle = 0; if (!st || !B.on) return; const L = document.getElementById('loading'), up = XX.isReady && !(L && getComputedStyle(L).display !== 'none'); if (up && SN.ctx) { const l = want(); st.keep = new Set(l); st.cap(weak() ? 15 : 18); if (!st.q.length && !st.busy) st.need(l); const t0 = performance.now(), ms = pl && pl.waiting() ? 6 : 2.5; while (st.step() && performance.now() - t0 < ms); } plan();
}
const plan = () => { if (idle || !B.on) return; const more = st && (st.q.length || st.busy && !st.busy.wait), urgent = pl && pl.waiting(); const w = more ? (urgent ? 12 : 45) : 700; idle = setTimeout(() => { if (more && window.requestIdleCallback) requestIdleCallback(prep, { timeout: urgent ? 60 : 400 }); else prep(); }, w); };

// ================= 開、關 =================
const fresh = () => { lastState = 0; Object.assign(s, { stingT: -99, duelT: -99, since: -99, fOn: 0, fOff: 0, lay: 0, layT: 0, noZone: 0, far: 0, jump: 1e9, lastTick: 0, lateN: 0, lateT: 0 }); };      // 換了一個時鐘
function start() {
  if (!st) st = K.store({ cap: 18 }); const c = SN.ctx; if (pc !== c) { if (pl) pl.dispose(); pl = null; } if (!pl) { pc = c; pl = K.player(c, SN.mus, st); B.pl = pl; B.log = pl.log; fresh(); }
  if (!timer) timer = setInterval(tick, 100); plan();
}
function stop() {
  if (!pl) return; if (!offAt) { offAt = performance.now(); pl.stopAll(.4); setTimeout(() => { if (B.on) return; if (timer) { clearInterval(timer); timer = 0; } if (pl) { pl.dispose(); pl = B.pl = null; pc = null; } setTimeout(() => { if (!B.on && st) st.drop(); }, 60000); }, 600); }
}
let tickN = 0;
function tick() {
  const c = SN.ctx; if (!c || c.state !== 'running' || !pl) return; if (B.on && c !== pc) { start(); return; } /* 舊的 context 被關掉、換了新的 */ const now = c.currentTime; if (!B.on) { pl.tick(now); return; }
  if (now - s.lastTick > 1.2) pl.catchUp(now); s.lastTick = now;
  pl.now = now; if (now - lastState >= .25 || now < lastState) { lastState = now; if (XX.isReady) { try { decide(now); } catch (e) { if (!s.err) { s.err = 1; XX.logErr('bgm', e); } } } const L = pl.late; if (L - s.lateN > 6) { if (now - s.lateT < 30) { if (++s.lateK >= 3) s.lite = true; } else { s.lateT = now; s.lateK = 1; } } s.lateN = L; if (pl.V.lite !== !!weak()) pl.lite(weak()); }
  try { pl.tick(now); } catch (e) { if (!s.err2) { s.err2 = 1; XX.logErr('bgm.play', e); } } tickN++;
}
// 設定：music、musicV 1..5、sfxV 1..5；舊存檔沒有就用預設，亂的值當沒有
const vol = (v, d) => (Number.isFinite(+v) && v != null && +v >= 1 && +v <= 5 ? Math.round(+v) : d);
B.vol = () => ({ music: vol(S_().musicV, 3), sfx: vol(S_().sfxV, 5) });
B.set = function () { const q = S_(), on = q.music !== false; SN.use(q.sfx !== false, on); const v = B.vol(); SN.vol(v.sfx, v.music); if (on !== B.on || on && !timer) { B.on = on; if (on) { offAt = 0; if (SN.ctx) start(); } else stop(); } };
const wake = () => { if (B.on && SN.ctx && !timer) start(); };
for (const k of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(k, wake, { capture: true, passive: true });
XX.onReady(function bgmReady() { B.set(); wake(); }, 'bgm');
// 只用手把：按了幾下還是沒聲音，就說一次
XX.reg('tick', function bgmPad() { if (padSaid || !B.on && S_().sfx === false) return; const g = XX.gamepad || XX.pad; if (!g || !g.on || !g.focus && XX.state === 'title') return; if (SN.ok()) { padT = 0; return; } const t = performance.now(); if (!padT) { padT = t; SN.unlock(); wake(); return; } if (t - padT > 1500 && XX.state === 'play') { padSaid = true; tryq(() => XX.ui.toast('按一下鍵盤或點一下畫面，就有聲音')); } }, 'bgmPad');
Object.defineProperties(B, { want: { get: () => pl && pl.key || null }, layer: { get: () => pl && pl.lay ? pl.lay.lv : 0 }, phase: { get: () => pl && pl.bossP ? pl.bossP.phase : 0 }, s: { value: s } });
B.play = k => { if (pl) pl.want(k, { fade: .8 }); };
B.stats = () => Object.assign({ on: B.on, timer: !!timer, ctx: SN.ctx ? SN.ctx.state : 'none', ticks: tickN, store: st ? { mb: +st.mb.toFixed(2), worst: +st.worst.toFixed(1), q: st.q.length, made: st.made, fail: st.fail, steps: st.steps } : null }, pl ? pl.stats() : {});
B._ = { tick, decide: n => decide(n), use(c, w, o) { if (pl) pl.dispose(); if (timer) clearInterval(timer); timer = 0; pc = c; pl = B.pl = K.player(c, w, st || (st = K.store({ cap: 99 })), o); fresh(); return pl; }, live() { if (pl) pl.dispose(); if (timer) clearInterval(timer); timer = 0; pl = B.pl = pc = null; start(); }, store: () => st, step(now) { pl.now = now; decide(now); pl.tick(now); }, reset };
})();
