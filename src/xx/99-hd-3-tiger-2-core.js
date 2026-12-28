// 99-hd-3-tiger-2-core.js — 山君尋子（一）：存檔、時機、現身的地方、六場交手、林中獸類助陣、敗退與謝禮
//   純本機的事件（e.solo：不分享給其他玩家，也只追本機玩家）。身體在鎮上走動用 70-enemies.js 的 guest 規則，平常的野怪照舊進不了安全區。
//   山君不會死也打不死（noKill＋takeHit 限量）；打到剩兩成便長嘯而去。玩家倒不下去：最後一擊改成山君收爪離開，下回仍是同一場。
//   說明與數字見 docs/modules/hd-tiger.md。API XX.hdTiger { cfg, on, ev, D(), why(), able(), start(o), stop(), state(), … }
window.XX.onReady(function hdTigerCore() {
const XX = window.XX, HT = XX.hdTiger, ES = XX.enemySys; if (!HT || !HT.voice || !ES || !ES.net || !XX.world || !XX.world.town) return;
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math, TAU = PI * 2, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, among = (a, b) => a + rnd() * (b - a), lerp = (a, b, t) => a + (b - a) * t, pick = L => L[(rnd() * L.length) | 0];
const P = S.player, PL = XX.player, W = XX.world, WT = W.town, N = ES.net, TL = XX.townLife || null, C = XX.combat, BE = XX.beasts, R = () => XX.react;
const tryq = (f, d) => { try { return f(); } catch (e) { return d; } }, ui = (f, ...a) => { try { XX.ui[f](...a); } catch (e) { /* hud */ } };
const CFG = HT.cfg = {
  first: [80, 140], gap: [170, 280], lost: [75, 120], away: 80, retry: 15,      // 在鎮上附近待滿幾秒才來：頭一回、打退之後、敗給牠之後、錯過之後
  need: 2.6, full: 6, short: 3, stay: 420, far: 130,                             // 修為門檻（青冥林可走動的時候）；一輪幾場；沒人理時待多久；玩家離多遠算走開
  hp: [2.4, 2.7, 3.1, 3.5, 4.0, 4.5], atk: [.66, .74, .82, .91, 1.00, 1.10], out: .20,      // 每一場的氣血、攻擊；剩幾成時退走
  burst: .11, rate: [.034, .030, .026, .023, .020, .018], tire: 130, tired: 1.35,                                // 一口氣最多打掉幾成、每秒幾成；打太久後牠漸漸力竭；喘息時多受的傷害
  help: [2, 2, 2, 3, 3, 3], every: [14, 9],          // 助陣的同時幾隻、隔多久來一隻；一場從頭到尾一直有
  ease: .09, easeN: 3,                                                           // 同一場敗過幾次，牠的氣血、攻擊各少幾成（累了），最多幾次；打贏就歸零
  rest: 5, week: 2, share: .25                                                   // 一輪之後隔幾天再來；每七天幾輪有整份謝禮；之後給幾成
};
HT.on = HT.on !== false; HT.ev = null; HT.film = null;
if (XX.EVENTS && !XX.EVENTS.includes('hdTiger')) XX.EVENTS.push('hdTiger');
const NAME = HT.name = '霜脊山君', NUM = ['', '一', '二', '三', '四', '五', '六'];

// =====================================================================================================
// 1. 進度（存檔鍵 hdtiger_v1）。壞掉或缺的欄位一律當成還沒發生
//   ph：wait 還沒來過／hunt 交手中／seek 找小虎／bring 帶小虎回去／rest 平安。n 這一輪打退幾次；run 完成過幾輪
// =====================================================================================================
const PH = ['wait', 'hunt', 'seek', 'bring', 'rest'], KEY = 'hdtiger_v1'; let DD = null, dirtyT = 0, src = null;
const int = (v, a, b, d) => { v = Math.floor(+v); return v >= a && v <= b ? v : d; };
function clean(v) {
  v = v && typeof v === 'object' && !Array.isArray(v) ? v : {}; const ph = PH.includes(v.ph) ? v.ph : 'wait', run = int(v.run, 0, 9999, 0), N1 = run ? CFG.short : CFG.full;
  return { v: 1, ph, run, n: int(v.n, 0, N1, 0), left: +v.left >= 0 && +v.left < 3600 ? +v.left : among(...CFG.first), last: Array.isArray(v.last) ? v.last.filter(s => typeof s === 'string').slice(-3) : [], clue: int(v.clue, 0, 255, 0), cub: int(v.cub, 0, 9, 0), days: int(v.days, 0, 99, 0), keep: v.keep ? 1 : 0, wk: int(v.wk, 0, 1e6, 0), wn: int(v.wn, 0, 99, 0), lose: int(v.lose, 0, 999, 0), seen: int(v.seen, 0, 9999, 0), told: int(v.told, 0, 255, 0), ht: +v.ht >= 0 && +v.ht < 1e5 ? +v.ht : 0 };
}
const D = HT.D = () => { let v = null; try { v = XX.save.get(KEY, null); } catch (e) { v = null; } if (!DD || v !== src) { DD = clean(v); src = DD; try { XX.save.set(KEY, DD); src = XX.save.get(KEY, null); } catch (e) { /* storage */ } } return DD; };      // 換了存檔：重讀
const keep = HT.keep = () => { const d = D(); try { XX.save.set(KEY, d); src = XX.save.get(KEY, null); DD = d; } catch (e) { /* storage */ } };
const goal = HT.goal = () => D().run ? CFG.short : CFG.full;
const week = () => Math.floor((Date.now() / 864e5 + 3) / 7);
HT.fullPay = () => { const d = D(); if (d.wk !== week()) { d.wk = week(); d.wn = 0; } return !d.run || d.wn < CFG.week; };

// =====================================================================================================
// 2. 時機
// =====================================================================================================
const power = HT.power = () => max(1, +tryq(() => XX.realm.ready ? XX.realm.P() : PL.lv) || PL.lv || 1);
const taught = () => !TL || !!tryq(() => TL.joined()) || (tryq(() => TL.state.main) | 0) >= 8;
HT.able = () => HT.on && taught() && !tryq(() => XX.realm.ready && XX.realm.isMortal()) && power() >= CFG.need && !(XX.hud && XX.hud.settings && XX.hud.settings.hdTiger === false);
const near = HT.near = (x, z, m) => hypot((x + 6) / (92 + (m || 0)), (z + 286) / (112 + (m || 0))) < 1;      // 鎮上與四周
/** 現在為什麼不能發生；'' ＝可以。soft：已經在場時，只看會打斷牠的大事 */
HT.why = function (soft) {
  const IN = XX.interior, G = XX.saga, L = XX.route && XX.route.life; if (XX.state === 'title') return '標題'; if (PL.dead || XX.state === 'dead') return '倒下了'; if (IN && (IN.active || IN.busy)) return '在室內';
  if (G && (G.fight || G.run)) return '劇情戰鬥'; if (tryq(() => L.duel()) || tryq(() => XX.spar.busy()) || tryq(() => XX.duelRing.on)) return '比試'; if (tryq(() => XX.tower.busy()) || tryq(() => XX.mijing.run || XX.mijing.busy())) return '試煉'; if (tryq(() => XX.realm.busy())) return '衝關';
  if (XX.boat && (XX.boat.film || XX.boat.fly && XX.boat.fly.on)) return '飛舟'; if (XX.cam && XX.cam.staged && !HT.film) return '過場'; if (tryq(() => XX.home.dawn.state.on)) return '過場'; if (tryq(() => XX.lovers.scene)) return '過場';
  { const w = XX.worldBoss, b = tryq(() => w.boss()); if (tryq(() => typeof w.engaged === 'function' ? w.engaged() : w.engaged) || b && hypot(b.x - P.x, b.z - P.z) < 150) return '世界首領'; } if (tryq(() => XX.creator.isOpen())) return '捏臉'; if (soft) return '';
  if (XX.state !== 'play' || tryq(() => XX.ui.isOpen && XX.ui.isOpen())) return '選單'; if (tryq(() => XX.ui.talkOpen()) || document.querySelector('#xhCards.on')) return '對話'; if (XX.move && Object.keys(XX.move.locks).length) return '不能動'; if (HT.film) return '過場';
  if (ES.inCombat > 0 || XX.fight && XX.fight.on) return '戰鬥中'; if (PL.hp < PL.hpMax * .5) return '氣血不足'; if (P.fly || P.air || P.swim || P.onRaft) return '不在地上'; if (PL.meditating) return '打坐'; if (tryq(() => XX.home.going())) return '回府'; if (XX.intrude && XX.intrude.ev) return '別的妖物';
  if (HT.blocked && HT.blocked()) return '忙著'; if (TL && (tryq(() => TL.gathering()) || tryq(() => TL.drill().on) || tryq(() => TL.lesson().on >= 0) || tryq(() => TL.crateMobs().length))) return '忙著'; return '';
};
// 牠在場時，小妖物不另外闖進來
XX.onReady(() => { const I = XX.intrude; if (I && I.why && !I._hd) { I._hd = 1; const w0 = I.why; I.why = function (soft) { return HT.ev && !soft ? '山君' : w0.apply(this, arguments); }; } });

// =====================================================================================================
// 3. 牠會去的地方：都在鎮的邊上與空地，離鋪子門口遠一點。look：牠在那裡聞的東西
// =====================================================================================================
const PLACES = HT.places = [
  { id: 'west', n: '鎮西街口', x: -46, z: -238 }, { id: 'garden', n: '西園草邊', x: -53, z: -276 }, { id: 'south', n: '西園南坡', x: -28, z: -333 }, { id: 'east', n: '東郊草坡', x: 46, z: -262 }, { id: 'road', n: '鎮西道上', x: -53, z: -214 },
  { id: 'back', n: '後街南口', x: 31, z: -329 }, { id: 'quay', n: '南湖岸邊', x: 13, z: -338 }, { id: 'field', n: '東郊菜畦', x: 45, z: -298 }, { id: 'north', n: '後街北口', x: 45, z: -234 }
];
// 一個點站不站得下：地面、水、屋、碰撞體。回傳高度或 NaN
function clear(x, z, y, r) { const g = XX.groundY(x, z, (y == null ? hAt(x, z) : y) + 2.5); if (!(g > -.05) || W.isWater && W.isWater(x, z) && g < .4 || WT.lotAt(x, z, .5) || XX.solid.blocked(x, z, g, r || .6) || XX.solid.blocked(x, z, g + .9, r || .6)) return NaN; return g; }
HT.clear = clear;
// 大略位置附近最開闊的一點，算一次
function spot(q) {
  if (q.ok != null) return q.ok ? q : null; let b = null, bs = -1; for (let k = 0; k < 90; k++) { const a = k * 2.4, r = k ? .9 * Math.sqrt(k) : 0, x = q.x + sin(a) * r, z = q.z + cos(a) * r, y = clear(x, z); if (y !== y) continue; let s = 0; for (let i = 0; i < 24; i++) { const u = i * TAU / 12, d = i < 12 ? 3.5 : 7, g = clear(x + sin(u) * d, z + cos(u) * d, y); if (g === g && abs(g - y) < 1.4) s += i < 12 ? 1.4 : 1; } s -= r * .25; if (s > bs) { bs = s; b = [x, y, z, s]; } }
  q.ok = !!b && bs > 12; if (q.ok) { q.x0 = q.x; q.z0 = q.z; q.x = b[0]; q.y = b[1]; q.z = b[2]; q.s = b[3]; } return q.ok ? q : null;
}
HT.spot = spot;
const seen = (x, y, z, r) => !XX.sphereVisible || XX.sphereVisible(x, y + 1, z, r || 1.8);
function choose(d) { let b = null, bs = -1e9; for (const q of PLACES) { if (d.last.slice(-2).includes(q.id) || !spot(q)) continue; const l = hypot(q.x - P.x, q.z - P.z); if (l < 20) continue; const s = -abs(l - 48) * .06 + rnd() * 5 - (d.last.includes(q.id) ? 2 : 0) - (seen(q.x, q.y, q.z, 3) && l < 40 ? 3 : 0); if (s > bs) { bs = s; b = q; } } return b; }

// =====================================================================================================
// 4. 招式：一場多一招（或一個脾氣）。k＝第幾場起會；base.delay 之後才落地，每一招都先有地上的記號
// =====================================================================================================
const lv = k => e => (e.hdK || 1) >= k, push = (L, o) => { L.push(C.enemyStrike(o)); }, big = { long: 1 };
const T0 = ES.types.hd_shuangji = {
  id: 'hd_shuangji', name: NAME, title: '尋子的山君', element: 'wood', hp: 5.5, atk: 1.12, def: 1.05, mdef: 1.1, speed: 6, r: .95, h: 2, aggro: 0, reach: 2.6, stride: 1.9, model: 'hd_frost_tiger', sa: 2, hd: 1,
  attacks: [
    { id: 'claw', anim: 'bite', shape: 'cone', min: 0, max: 3.4, cd: 2.5, wind: .66, act: .2, rec: .6, mult: .95, r: 4, angle: 115, lunge: 1.3, w8: 2 },
    { id: 'pounce', anim: 'dash', shape: 'dash', min: 4.5, max: 14, cd: 7, wind: .95, act: .3, rec: .95, mult: 1.2, len: 12, w: 2.4, kb: 3.5, w8: 1.5 },
    // 二：旋身甩尾。貼得太近會被掃開
    { id: 'tail', anim: 'sweep', shape: 'circle', at: 'self', min: 0, max: 3.6, cd: 7, wind: .85, rec: .7, mult: 1, r: 4.4, kb: 5, when: lv(2), w8: 1.2 },
    // 三：回身連撲。撲過去，轉身再撲一次（見 again），之後喘得久
    { id: 'twin', anim: 'dash', shape: 'dash', min: 4.5, max: 14, cd: 13, wind: 1, act: .3, rec: .3, mult: 1.05, len: 12, w: 2.4, kb: 3, when: lv(3), again: 1, w8: 1.4 },
    // 四：裂地爪。三道爪痕扇開，中間有空隙
    { id: 'rend', anim: 'slam', shape: 'self', min: 2.5, max: 13, cd: 12, wind: 1.15, rec: 1.5, mult: 1.15, shake: .3, when: lv(4), long: 1, w8: 1.3,
      lay(e, b, t, L) { const y0 = atan2(t.x - e.x, t.z - e.z); for (const a of [-.52, 0, .52]) push(L, Object.assign({}, b, { shape: 'line', x: e.x, z: e.z, yaw: y0 + a, len: 13, w: 1.9, kb: 3 })); } },
    // 五：騰躍重踏。落地一圈，外頭再翻一圈浪：先出圈，再往裡踏一步
    { id: 'vault', anim: 'leap', shape: 'leap', min: 3.5, max: 15, cd: 14, wind: 1.35, rec: 1.7, mult: 1.25, r: 3.8, kb: 4, shake: .45, when: lv(5), long: 1, w8: 1.4,
      lay(e, b, t, L) { const x = e.ax, z = e.az; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2; push(L, Object.assign({}, b, { dmg: b.dmg * .7, shape: 'circle', x: x + sin(a) * 6.6, z: z + cos(a) * 6.6, r: 2.1, delay: b.delay + .62, kb: 2 })); } } },
    // 六：喚子長嘯。三重聲浪由內往外，一重一重走；站在兩重之間就躲得過
    { id: 'wail', anim: 'cast', shape: 'self', min: 0, max: 16, cd: 24, wind: 1.6, rec: 2, mult: .85, shake: .5, when: lv(6), long: 1, w8: 1.6,
      lay(e, b, t, L) { const o = rnd() * TAU; push(L, Object.assign({}, b, { shape: 'circle', x: e.x, z: e.z, r: 4.2, kb: 5 })); for (let w = 0; w < 2; w++) for (let i = 0; i < 6; i++) { const a = o + i * PI / 3 + w * PI / 6, d = w ? 11 : 7; push(L, Object.assign({}, b, { shape: 'circle', x: e.x + sin(a) * d, z: e.z + cos(a) * d, r: w ? 2.7 : 2.3, delay: b.delay + .7 + w * .7, kb: 2, status: { id: 'slow', chance: .6, stacks: 1, dur: 1.5 } })); } } }
  ]
};
for (const a of T0.attacks) { a.act = a.act || .2; a.w8 = a.w8 || 1; } void big;
HT.newMove = ['', '霜脊山君逼近時會先伏低身子，再撲出去', '牠學會了旋身甩尾：別一直貼著', '回身連撲：撲過去之後，還會再撲一次', '裂地爪：三道爪痕之間有空隙', '騰躍重踏：先出圈，等落地再往裡站', '喚子長嘯：聲浪一重一重往外走'];
// 每一場牠做的事：讓人慢慢看出來，牠在找什麼
HT.sign = ['', '牠把鼻子埋進一只空竹簍，聞了很久。裡頭什麼也沒有。', '地上有一雙孩子的小草鞋。牠低頭嗅了嗅，沒有碰，繞了過去。', '牠朝著巷子裡低低喚了一聲，豎著耳朵等，像在等誰應牠。', '牠守著一件被風吹落的小衣裳，聞了又聞。牠身上添了新傷，走得有些跛。', '一截枯藤，藤上纏著幾根淺黃的細毛。牠聞著那幾根毛，半天沒有動。', '牠的步子又慢又跛，喚聲已經啞了，聽起來不像是怒。'];
const SIG = ['', 'hd_sig_basket', 'hd_sig_shoes', '', 'hd_sig_cloth', 'hd_sig_vine', ''];      // 牠聞的東西真的擺在那裡；沒有的那兩回只是喚

// =====================================================================================================
// 5. 山君的身體：不打的時候自己走動（e.be 平和的姿勢），打起來才交給 70-enemies.js
// =====================================================================================================
const GX = [];      // 逃散中的助陣獸
function calm(e, on) { if (on && !e.be) { e.be = e._be; e._be.x = e._be.px = e.x; e._be.z = e._be.pz = e.z; e._be.yaw = e.yaw; } else if (!on) e.be = null; }
function body(e) { const b = BE.create('hd_frost_tiger', 'grown', { x: e.x, y: e.y, z: e.z, yaw: e.yaw }); b.dispose(); b.hide = true; e._be = b; b.mood = .2; calm(e, true); return b; }
const face = (e, x, z, dt, k) => { let d = (atan2(x - e.x, z - e.z) - e.yaw) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; const m = (k || 4) * dt; e.yaw += clamp(d, -m, m); return abs(d); };
function guest(e, drive) {
  const g = { e, y: e.y, r: clamp(e.r * .7, .35, .62), arc: null, foot(x, z) { if (g.arc) return g.y; const h = XX.groundY(x, z, g.y + .7); if (h > -1e4 && abs(h - g.y) < 1.8) g.y = h; return g.y; },
    stand(x, z, len) { const rw = R(); if (WT.lotAt(x, z, .25)) return false; const y = rw && rw.walk ? rw.walk(x, z, g.y, max(len || .3, hypot(x - e.x, z - e.z))) : clear(x, z, g.y, g.r); if (y === y && !XX.solid.blocked(x, z, y, g.r)) return true; return XX.solid.blocked(e.x, e.z, g.y, g.r) && y === y; },      // 已經卡在牆邊：只要腳下是實的就讓牠出來
    drive(_, dt, kb) { drive(g, e, dt, kb); } }; return g;
}
// 一段騰躍：(x0,z0) → (x1,z1)，最高 h
function arcTo(g, x, z, y, h, sp) { const e = g.e, l = hypot(x - e.x, z - e.z); g.arc = { x0: e.x, z0: e.z, y0: g.y, x1: x, z1: z, y1: y, h, t: 0, d: max(.45, l / (sp || 14)) }; if (e._be) e._be.set('bound'); HT.voiceAt('chuff', e.x, e.z, .3); }
function arcStep(g, e, dt) { const a = g.arc; a.t += dt; const p = min(1, a.t / a.d); e.x = lerp(a.x0, a.x1, p); e.z = lerp(a.z0, a.z1, p); g.y = lerp(a.y0, a.y1, p); e.air = a.h * 4 * p * (1 - p); face(e, a.x1, a.z1, dt, 9); if (p >= 1) { g.arc = null; e.air = 0; e.gx = e.x; e.gz = e.z; if (e._be) e._be.set('idle'); HIT.shake = max(HIT.shake || 0, .22 * clamp(1 - e.dist / 30, 0, 1)); dust(e, 9); return true; } return false; }
function dust(e, n) { if (typeof spawnPart !== 'function') return; for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = 1 + rnd() * 1.6; spawnPart(e.x + sin(a) * .7, e.y + .1, e.z + cos(a) * .7, sin(a) * s, .5 + rnd() * .6, cos(a) * s, [.72, .66, .55], .10 + rnd() * .08, .5, .8 + rnd() * .5, 5); } }
BE.defs.hd_frost_tiger.act.bound = { fn(b, g) { g.hop = .55; g.hp = -.12; g.ear = -.7; g.tu = .5; } };

function drive(g, e, dt, kb) {
  const V = HT.ev; if (!V || V.e !== e) return; e.state = 'idle'; e.stT = 0; const b = e.be || (calm(e, true), e.be), T = e.T; g.t = (g.t || 0) + dt;
  if (g.arc) { arcStep(g, e, dt); return tickBe(e, dt); } if (g.mode === 'leave') { leave(g, e, dt, V); return tickBe(e, dt); } if (kb) return tickBe(e, dt);
  if (!V.hurt && e.hp < e.hpMax && XX.time - (e.hitT || -9) > 9) e.hp = min(e.hpMax, e.hp + e.hpMax * .04 * dt);      // 沒人打的時候慢慢緩過來
  const d = e.dist, up = abs(P.y - e.y) < 3, calmP = PL.dead || XX.ui.talkOpen && XX.ui.talkOpen();
  // 靠得近：先低吼、盯著看；還不走才動手。跑開的人牠不追
  if (up && d < 9 && !calmP) { if (!V.warn) { V.warn = XX.time; HT.voiceAt('growl', e.x, e.z, .8); say(e, '（低吼）', '#e8dcc0'); } b.look({ x: P.x, y: P.y + 1.4, z: P.z }); if (g.act !== 'stare') { g.act = 'stare'; b.set('idle'); } face(e, P.x, P.z, dt, 3); g.hold = (g.hold || 0) + (d < 5.4 ? dt : d < 7 ? dt * .4 : 0); if (g.hold > 1.5) { g.hold = 0; ES.aggro(e); } return tickBe(e, dt); }
  if (V.warn && d > 14) { V.warn = 0; g.hold = 0; } b.look(null);
  // 閒走：聞一聞、喚一聲、坐著張望
  if (g.path) { g.pt += dt; if (!N.move(e, g.path[0], g.path[1], g.fast ? 3 : 1.45, dt) || hypot(g.path[0] - e.x, g.path[1] - e.z) < .5 || g.pt > 9) { g.path = null; g.act = ''; } return tickBe(e, dt); }
  if (g.actT > 0) { g.actT -= dt; if (g.actT <= 0) b.set('idle'); return tickBe(e, dt); }
  // 頭一件事：走到那樣東西跟前，低頭聞（喚的那兩回就喚）
  if (!V.signed && g.t > 1.2 && d < 40) { const q = V.sig; if (!q) { V.signed = 1; g.act = 'call'; g.actT = 3.6; b.set('call'); HT.voiceAt('call', e.x, e.z, .9, 110); ui('toast', HT.sign[V.n] || HT.sign[3]); return tickBe(e, dt); } const l = hypot(q.x - e.x, q.z - e.z); if (l > 1.75 && (g.st = (g.st || 0) + dt) < 7) { N.move(e, q.x, q.z, 1.7, dt); return tickBe(e, dt); } if (face(e, q.x, q.z, dt, 2.4) < .12 || g.st > 8) { V.signed = 1; g.act = 'sniff'; g.actT = 4.6; b.set('sniff'); if (d < 34) ui('toast', HT.sign[V.n] || HT.sign[1]); } else g.st = (g.st || 0) + dt; return tickBe(e, dt); }
  const r = rnd(); if (r < .5) { for (let k = 0; k < 8; k++) { const a = rnd() * TAU, l = among(3, 8), x = V.pl.x + sin(a) * l, z = V.pl.z + cos(a) * l; if (hypot(x - P.x, z - P.z) > 5 && g.stand(x, z, .6)) { g.path = [x, z]; g.pt = 0; g.fast = rnd() < .2; g.act = 'walk'; b.set('idle'); break; } } }
  else if (r < .76) { g.act = 'sniff'; g.actT = 3.4; b.set('sniff'); } else if (r < .9) { g.act = 'call'; g.actT = 3.6; b.set('call'); HT.voiceAt('call', e.x, e.z, .9, 110); } else { g.act = 'watch'; g.actT = 4.5; b.set('watch'); }
  tickBe(e, dt);
}
function tickBe(e, dt) { const b = e.be; if (!b) return; b.x = e.x; b.y = e.y; b.z = e.z; b.yaw = e.yaw; b.tick(dt); e.be = b; }
const say = HT.say = (o, t, c) => ui('floatText', o.x, o.y + (o.h || 1.8) + .5, o.z, t, c || '#fff1c8', .9);

// 退走：先長嘯一聲，再一縱一縱躍過巷弄屋脊，往鎮外去
function leave(g, e, dt, V) {
  if (g.fade > 0) { g.fade += dt; e.bornT = XX.time - ES.tune.spawnT * max(.02, 1 - g.fade / .8); if (g.fade > .8) finish(V); return; }
  if (g.t < 1.5) return; const far = hypot(e.x - P.x, e.z - P.z); if (g.n >= 5 || g.n >= 2 && (far > 58 || !seen(e.x, e.y, e.z) && far > 26)) { g.fade = .01; return; }
  let b = null, bs = -1e9; for (let k = 0; k < 40; k++) { const l = among(9, 17), a = rnd() * TAU, x = e.x + sin(a) * l, z = e.z + cos(a) * l, y = clear(x, z, g.y, .6); if (y !== y || abs(y - g.y) > 7) continue; let hs = 0; for (let i = 1; i < 8; i++) if (WT.lotAt(e.x + (x - e.x) * i / 8, e.z + (z - e.z) * i / 8, .3)) hs++; const s = (hypot(x - P.x, z - P.z) - far) * 1 + (hypot(x + 6, z + 286) - hypot(e.x + 6, e.z + 286)) * .7 - hs * .8 + rnd() * 3; if (s > bs) { bs = s; b = [x, z, y, hs]; } }
  g.n++; if (!b) { g.fade = .01; return; } arcTo(g, b[0], b[1], b[2], b[3] ? 8.5 : 3.2, b[3] ? 13 : 15);
}

// =====================================================================================================
// 6. 助陣的獸：青冥林的狼、山豬、青狐、墨蛛。受傷少、打人輕，山君一走就散
// =====================================================================================================
const KINDS = [['huilang', 4, 1], ['yezhu', 3, 2], ['qinghu', 2, 3], ['mozhu', 2, 4]];
const low = () => typeof IS_TOUCH !== 'undefined' && IS_TOUCH || typeof qName === 'string' && qName === 'low' || typeof AQ !== 'undefined' && AQ.on && AQ.lvl >= 3;
function helperDrive(g, e, dt, kb) {
  e.state = 'idle'; e.stT = 0; e.hx = e.x; e.hz = e.z; if (kb) return; g.t = (g.t || 0) + dt; const V = HT.ev;
  if (g.mode === 'flee' || !V) { if (g.fade > 0) { g.fade += dt; e.bornT = XX.time - ES.tune.spawnT * max(.02, 1 - g.fade / .8); if (g.fade > .8) drop(e); return; } const a = atan2(e.x - P.x, e.z - P.z) + g.w; if (!N.move(e, e.x + sin(a) * 5, e.z + cos(a) * 5, e.T.speed * .95, dt)) g.w += .7; if (g.t > 4 || g.t > 1.5 && (!seen(e.x, e.y, e.z) || e.dist > 26)) g.fade = .01; return; }
  if (V.st === 'fight' && e.dist < 17 && !PL.dead) { ES.aggro(e); return; } const t = V.st === 'fight' ? P : V.e; if (hypot(t.x - e.x, t.z - e.z) > 4.5) N.move(e, t.x, t.z, V.st === 'fight' ? e.T.speed * .8 : 2.4, dt); else face(e, P.x, P.z, dt);
}
const drop = e => { try { ES.remove(e); } catch (er) { e.alive = false; } const i = GX.indexOf(e); if (i >= 0) GX.splice(i, 1); };
function scatter(e) { if (!e.alive) return; if (e.strike || e.cur) N.cancel(e); e.aggro = false; e.passive = true; e.state = 'idle'; const g = e.T.guest; g.mode = 'flee'; g.t = 0; g.w = (rnd() - .5) * 1.2; if (!GX.includes(e)) GX.push(e); }
function help(V) {
  const o = V.e, L = KINDS.filter(k => V.k >= k[2] && ES.types[k[0]]); let tot = 0; for (const k of L) tot += k[1]; let r = rnd() * tot, K = L[0]; for (const k of L) if ((r -= k[1]) <= 0) { K = k; break; }
  let b = null, bs = -1e9; for (let i = 0; i < 26; i++) { const a = rnd() * TAU, l = among(11, 21), x = o.x + sin(a) * l, z = o.z + cos(a) * l, y = clear(x, z, o.y, .5); if (y !== y || abs(y - o.y) > 2.5) continue; const d = hypot(x - P.x, z - P.z); if (d < 9) continue; let w = 0; for (let j = 1; j < 6; j++) if (XX.solid.blocked(o.x + (x - o.x) * j / 6, o.z + (z - o.z) * j / 6, o.y + .6, .3)) w++; const s = -w * 3 - (seen(x, y, z) ? 4 : 0) + rnd() * 2; if (s > bs) { bs = s; b = [x, z, y]; } }
  if (!b) return null; const Tt = ES.types[K[0]], p = max(1, V.p - .3), st = ES.stats(Tt, p, false), e = ES.spawn(K[0], b[0], b[1], { p, rank: 1, prefix: false, scale: .98 }); if (!e) return null; e.T = Object.create(Tt); const g = e.T.guest = guest(e, helperDrive); g.y = e.y = b[2]; e.solo = true; e.intrude = 1; e.noDrop = true; e.hd = 1; e.owner = o; e.name = Tt.name; e.rankName = ''; e.leash = 60; e.giveUp = 34; e.gx = e.x; e.gz = e.z; e.top = e.y + e.h; e.yaw = atan2(P.x - e.x, P.z - e.z);
  e.hp = e.hpMax = max(1, Math.round(st.hp * .5)); e.atk = +(st.atk * .5).toFixed(1); e.def = st.def; e.mdef = st.mdef; e.exp = Math.round(st.exp * .3 * V.pay); e.stones = 0; V.mobs.push(e); V.sent++; return e;
}

// =====================================================================================================
// 7. 一場：on（現身，走動）→ fight → leave（退走）
// =====================================================================================================
/** 立刻開始（測試、GM）。o { place: id, n: 第幾場, now } → '' 成功，否則原因 */
HT.start = function (o) {
  o = o || {}; if (HT.ev) return '已經在場'; const w = o.force ? HT.why(true) : HT.why(); if (w) return w; const d = D(); if (d.ph !== 'wait' && d.ph !== 'hunt' && !o.n) return '不是時候'; const q = o.place ? spot(PLACES.find(q => q.id === o.place) || {}) : choose(d); if (!q) return '沒有合適的地方';
  const n = o.n || min(d.n + 1, goal()), run = d.run, k = o.k || (run ? min(6, 2 + n + (run + n) % 2) : n), tired = min(CFG.easeN, d.lose | 0), ez = 1 - CFG.ease * tired, p = power() + (run ? .2 : 0), st = ES.stats(T0, p, false);
  const e = ES.spawn('hd_shuangji', q.x, q.z, { p, rank: 1, prefix: false, scale: 1, yaw: rnd() * TAU }); if (!e) return '沒能現身'; e.T = Object.create(T0); const g = e.T.guest = guest(e, drive); g.y = e.y = q.y; g.mode = 'prowl'; g.n = 0; const i = k - 1, s0 = ES.stats(Object.assign(Object.create(T0), { hp: 1 }), p, false); void st;
  e.T.speed = T0.speed * (1 + i * .03) * (1 - .04 * tired); e.hdHurt = !run && k >= 4; e.hdLimp = run ? 0 : [0, 0, 0, 0, .55, .8, 1][k]; e.hdK = k; e.solo = true; e.intrude = 1; e.noDrop = true; e.noKill = true; e.hd = 1; e.noKb = true; e.ccImmune = true; e.sa = 2; e.name = NAME; e.title = run ? '又來尋子的山君' : '第' + NUM[n] + '回・' + q.n; e.rankName = ''; e.leash = 46; e.giveUp = 32; e.gx = e.x; e.gz = e.z; e.cx = q.x; e.cz = q.z; e.top = e.y + e.h; e.bornT = XX.time - 9; e.phase = 1;
  e.hp = e.hpMax = max(10, Math.round(s0.hp * CFG.hp[i] * (1 + 1.2 * clamp((8 - p) / 5, 0, 1)) * ez)); e.atk = +(s0.atk * CFG.atk[i] * ez).toFixed(1); e.exp = 0; e.stones = 0; e.speedMul = 1;
  const V = HT.ev = { st: 'on', n, k, run, p, pl: q, e, t: 0, ft: 0, mobs: [], sent: 0, nextH: 3, bk: 0, pay: HT.fullPay() ? 1 : CFG.share, warn: 0, hits: 0, farT: 0, base: s0 }; V.bk = e.hpMax * CFG.burst; body(e); e._be.fig.hdHurt = e.hdHurt; e._be.fig.hdLimp = e.hdLimp;
  if (SIG[n] && HT.prop) for (let j = 0; j < 14; j++) { const a = atan2(P.x - q.x, P.z - q.z) + (j & 1 ? 1 : -1) * (.7 + j * .25), l = 2.6 + (j % 3) * .4, x = q.x + sin(a) * l, z = q.z + cos(a) * l, y = clear(x, z, q.y, .4); if (y === y && abs(y - q.y) < .7) { V.sig = { x, z, b: HT.prop(SIG[n], x, y, z, rnd() * TAU), cut: HT.bare(x, z, .95) }; break; } }
  e.takeHit = function (dmg) { const m = this.hpMax, tire = 1 + clamp((V.ft - CFG.tire) / 60, 0, 1.6), gasp = this.state === 'recover' && this.cur && this.cur.long || V.pant > 0; dmg *= tire * (gasp ? CFG.tired : 1); dmg = min(dmg, V.bk, max(1, this.hp - m * (CFG.out - .01))); V.bk = max(0, V.bk - dmg); V.hits++; return max(1, dmg); };
  e.beforeDeath = () => { e.hp = max(1, e.hp); return true; };
  // 從鎮外一躍而入
  { const a = atan2(q.x + 6, q.z + 286); let x = q.x + sin(a) * 13, z = q.z + cos(a) * 13, y = clear(x, z, q.y, .4); if (y !== y) y = q.y; if (hypot(x - P.x, z - P.z) > 9) { e.x = x; e.z = z; g.y = y; e.yaw = a + PI; arcTo(g, q.x, q.z, q.y, 4.5, 11); } }
  d.ph = 'hunt'; if (!o.n) { d.last.push(q.id); while (d.last.length > 3) d.last.shift(); } keep(); XX.on && tryq(() => R().treeCache());
  HT.voiceAt('roar', e.x, e.z, 1, 190); HIT.shake = max(HIT.shake || 0, .18); ui('banner', NAME, (run ? '又下了山' : '第' + NUM[n] + '回') + '・現身' + q.n); setTimeout(() => { if (HT.ev === V) ui('toast', run ? '長嘯從' + q.n + '傳來。這聲音你認得：又是牠在找孩子。' : n === 1 ? '一聲虎嘯震得瓦片作響。鎮上的人都往屋裡跑：「山君下山了！」' : '虎嘯又起，這回在' + q.n + '。' + (tired ? '牠也累了，腳步慢了些。' : n > 3 ? '仔細聽，那聲音拖得很長。' : '')); }, 1500);
  XX.emit('hdTiger', 'come', n); return '';
};
function engage(V) { const e = V.e; V.st = 'fight'; V.bk = e.hpMax * CFG.burst; calm(e, false); e.hx = V.pl.x; e.hz = V.pl.z; e.cdG = max(e.cdG || 0, N.now() + .9); HT.voiceAt('roar', e.x, e.z, .9); HIT.shake = max(HIT.shake || 0, .3); tryq(() => rings.push({ x: e.x, z: e.z, R: 0, str: 1, speed: 18, max: 12 })); XX.emit('bossStart', e); if (!V.tip) { V.tip = 1; if (HT.newMove[V.k]) setTimeout(() => { if (HT.ev === V) ui('toast', HT.newMove[V.k] + '。'); }, 1200); } }
function breakOff(V, t) { const e = V.e; V.st = 'on'; e.aggro = false; e.state = 'idle'; V.warn = 0; V.farT = 0; e.T.guest.path = null; e.T.guest.hold = 0; e.T.guest.act = ''; calm(e, true); XX.emit('bossEnd', e, false); if (t) ui('toast', t); }
// 打退了：不死，長嘯一聲就走
function beaten(V) {
  const e = V.e, d = D(), g = e.T.guest; V.won = true; quit(V); XX.emit('bossEnd', e, true); calm(e, true); const last = V.n >= goal(); e._be.set(last ? 'nuzzle' : 'call'); HT.voiceAt(last ? 'call' : 'roar', e.x, e.z, .9, 120); if (last) g.t = -1.6;
  d.n = max(d.n, min(V.n, goal())); d.lose = 0; d.left = among(...CFG.gap); pay(V); if (last) { d.ph = 'seek'; d.clue = 0; d.ht = 0; } keep();
  ui('banner', last ? '山君不再吼了' : '山君退走', last ? '牠低頭聞了聞地上的什麼，轉身離開' : V.pl.n + '・' + (V.run ? '還沒找到' : '第' + NUM[V.n] + '回')); XX.emit('hdTiger', last ? 'last' : 'beaten', V.n);
}
// 敗給牠：最後一爪沒有落下
function lost(V) {
  const e = V.e, d = D(); quit(V); XX.emit('bossEnd', e, false); PL.hp = max(PL.hp, Math.round(PL.hpMax * .35)); PL.invuln = max(PL.invuln || 0, 3); calm(e, true); e._be.set('sniff'); e._be.look({ x: P.x, y: P.y + .8, z: P.z }); HT.voiceAt('chuff', e.x, e.z, .8);
  d.lose++; d.left = among(...CFG.lost); keep(); ui('banner', '爪停在半空', '牠沒有再撲上來'); setTimeout(() => ui('toast', '山君低頭在你身上聞了聞，不是牠要找的氣味。牠轉身走了。歇一歇，牠還會再來。'), 1400); XX.emit('hdTiger', 'lost', V.n);
}
function quit(V) { const e = V.e, g = e.T.guest; V.st = 'leave';
  // 牠要走了：不再鎖著牠、打不到牠，名條與血條一起收
  e.noLock = true; if (XX.target && XX.target() === e || XX.lockTarget === e) tryq(() => XX.lockOff()); e.dead = true;
  if (e.strike || e.cur || e.strikes) N.cancel(e); e.aggro = false; e.passive = true; e.yielded = true; e.invuln = 30; e.state = 'idle'; g.mode = 'leave'; g.t = 0; g.n = 0; g.path = null; g.arc = null; e.air = 0; for (const m of V.mobs) scatter(m); }
function finish(V) { if (V.sig) { V.sig.cut(); V.sig.b.dispose(); V.sig = null; } if (V.e.alive) try { ES.remove(V.e); } catch (er) { V.e.alive = false; } if (HT.ev === V) HT.ev = null; if (V.won && V.n >= (V.run ? CFG.short : CFG.full)) XX.emit('hdTiger', 'seek', V.pl); }
/** 收掉（換場景、劇情、測試）。left：多久之後再來 */
const stop = HT.stop = function (left) { const V = HT.ev; for (const e of GX.slice()) drop(e); if (!V) return; for (const m of V.mobs) if (m.alive) drop(m); if (V.st === 'fight') XX.emit('bossEnd', V.e, false); if (V.e.strike || V.e.cur || V.e.strikes) tryq(() => N.cancel(V.e)); const w = V.won; finish(V); if (!w && left != null) { D().left = max(D().left || 0, left); keep(); } };

// 謝禮：一場一份。林中獸類的毛皮、靈石、修為；第三、第六場多一點
function pay(V) {
  const s = V.base, k = V.pay, i = V.k, got = [], ex = Math.round(s.exp * (3 + i * .7) * k), sn = Math.round(s.stones * (4 + i) * k), it = [['wolfFang', 1 + (i >> 1)]]; if (i % 2 === 0) it.push(['boarHide', 1]); if (V.n === 3) it.push(['pill_12', 2]); if (V.n >= goal()) it.push(['tr_01', 3]);
  tryq(() => { const RL = XX.realm, g = RL && RL.ready ? RL.gain(ex, 'boss') : (C.gainExp(ex), ex); if (g > 0) got.push('修為 +' + g); }); tryq(() => { if (sn > 0) { C.addStones(sn); got.push('靈石 ×' + sn); } }); tryq(() => { const c = Math.round((12 + i * 6) * k); if (TL && c > 0) { TL.addCoins(c, '鎮民湊的謝禮'); got.push('銅錢 ×' + c); } });
  if (k === 1 && TL && TL.give) for (const [id, c] of it) tryq(() => { if (TL.items[id] && TL.give(id, c, 0) !== false) got.push(TL.iname(id) + ' ×' + c); }); V.got = got; if (got.length) setTimeout(() => ui('toast', '所得：' + got.join('、')), 2600);
}

// 最後一擊攔下來（只攔山君與助陣的獸）
if (C) { const dg = C.deathGuard; C.deathGuard = function (o) { const V = HT.ev; if (V && o && (o.from && o.from.hd || V.st === 'fight' && !o.from && e_near(V)) && !PL.dead) { if (V.st === 'fight') lost(V); else { PL.hp = max(PL.hp, Math.round(PL.hpMax * .2)); PL.invuln = max(PL.invuln || 0, 2); } return true; } return typeof dg === 'function' ? dg.apply(this, arguments) : false; }; }
const e_near = V => V.e.alive && V.e.dist < 24;
// 地圖上的記號
if (TL && TL.markers) { const m0 = TL.markers, MK = []; TL.markers = function () { const b = m0.apply(this, arguments), V = HT.ev, X = HT.marks && HT.marks(); if (!(V && V.st !== 'leave') && !(X && X.length)) return b; MK.length = 0; for (const q of b) MK.push(q); if (V && V.st !== 'leave') { const m = V.mk || (V.mk = { kind: 'yao', note: '山君', x: 0, z: 0, name: NAME + '・' + V.pl.n }); m.x = V.e.x; m.z = V.e.z; MK.push(m); } if (X) for (const q of X) MK.push(q); return MK; }; }

let tT = 0;
XX.reg('tick', function hdTigerTick(dt) {
  if (!(dt > 0) || XX.state !== 'play') return; const V = HT.ev;
  if (V) {
    const e = V.e; V.t += dt; if (!e.alive) { finish(V); for (const m of V.mobs) scatter(m); return; }
    V.bk = min(e.hpMax * CFG.burst, V.bk + e.hpMax * CFG.rate[V.k - 1] * dt);
    if (V.st === 'on' && e.aggro) engage(V);
    else if (V.st === 'fight') {
      V.ft += dt; if (e.hp <= e.hpMax * CFG.out + .5) { beaten(V); return; } if (V.pant > 0) V.pant -= dt;
      if (!e.aggro) breakOff(V, '山君停在原地望著你，沒有追上來。'); else {
        // 回身連撲：第一撲落地後轉身再來一次
        if (e.state === 'recover' && e.cur && e.cur.again && !V.twin) { V.twin = 1; const i = T0.attacks.indexOf(e.cur); e.cur = null; e.strike = null; N.attack(e, i, true); } else if (V.twin && e.state === 'recover') { if (V.twin === 1) { V.twin = 2; e.recDur = 1.6; V.pant = 1.6; } } else if (V.twin === 2 && e.state === 'chase') V.twin = 0;
        const gasp = e.state === 'recover' && e.cur && e.cur.long || V.pant > 0; if (gasp && !V.gasp) say(e, '喘息', '#ffe9a0'); V.gasp = gasp; if (e.state === 'windup' && e.cur && V.wu !== e.cur) { V.wu = e.cur; if (e.cur.id === 'wail') HT.voiceAt('call', e.x, e.z, 1); else if (e.cur.id !== 'claw') HT.voiceAt('growl', e.x, e.z, .6); } else if (e.state === 'chase') V.wu = null;
        V.farT = e.dist > 30 ? V.farT + dt : 0; let live = 0; for (const m of V.mobs) if (m.alive) live++;
        if ((V.nextH -= dt) < 0) { V.nextH = lerp(CFG.every[0], CFG.every[1], (V.k - 1) / 5) * (live ? 1 : .6); if (live < CFG.help[V.k - 1] - (low() ? 1 : 0) && V.sent < 40) { const h = help(V); if (h && V.sent === 1) ui('toast', V.n === 1 ? '林中的獸類聞聲而來，替山君助陣！' : h.name + '從林子那頭趕來了。'); } }
      }
    }
    if (tT <= 0) { tT = .5; if (V.st !== 'leave' && HT.why(true)) { stop(CFG.retry * 2); return; } if (V.st === 'on') { V.away = e.dist > CFG.far ? (V.away || 0) + .5 : 0; if (V.away > 20 || V.t > CFG.stay) { V.gone = 1; quit(V); D().left = among(CFG.away, CFG.away * 1.5); keep(); if (e.dist < 90) ui('toast', '山君在' + V.pl.n + '轉了許久，什麼也沒有找到，走了。'); } } } else tT -= dt; return;
  }
  if ((tT -= dt) > 0) return; tT = .5; const d = D(); if (d.ph !== 'wait' && d.ph !== 'hunt') return; if (!HT.able() || !near(P.x, P.z)) return; if (d.n >= goal()) { d.ph = 'seek'; keep(); return; }
  if (d.left > 0) { d.left = max(0, d.left - .5); if ((dirtyT += .5) >= 12) { dirtyT = 0; keep(); } return; } if (HT.why()) return; const r = HT.start(); if (r) d.left = CFG.retry;
}, 'hdTigerTick');
XX.on('playerDead', () => { if (HT.ev) stop(CFG.lost[0]); }); XX.on('state', s => { if (s === 'title') { stop(); } });
HT.state = () => { const d = D(), V = HT.ev; return { ...d, ev: V && { st: V.st, n: V.n, k: V.k, place: V.pl.id, hp: V.e.hp / V.e.hpMax, mobs: V.mobs.filter(m => m.alive).length } }; };
HT._ = { beaten, lost, quit, help, clean, choose, GX, scatter, arcTo };
});
