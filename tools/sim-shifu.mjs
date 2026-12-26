// 三門絕學的份量：用真的戰鬥程式（60-combat、62-realm、64-skill-prof、99-zs-shifu-2-arts）在假的核心裡打，不開瀏覽器。
//   node tools/sim-shifu.mjs [--runs 6] [--sec 60] [--lv 12,21,30,44,50] [--quick] [--csv]      有一格超出範圍就 exit 1
//   單體：一個打不死的敵人；群怪：五個圍著她；趕路：三個一批，打完走 2.5 秒到下一批（有血量，會死）。
//   手動：招式好了就放、重招八成五會躲。自動：照 99-zz-auto-1-core.js 的樣子，招式慢 0.1–0.5 秒、普攻之間隔幾十毫秒、重招六成會躲。不閃：完全不躲。
//   表裡是絕學多出來的傷害，佔其餘傷害的百分比（同一場裡分開記帳，暴擊用期望值）。
import { lab, rng } from './craft-lab.mjs';
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].replace(/^--/, ''); if (k === 'quick' || k === 'csv' || k === 'v') A[k] = 1; else A[k] = v[++i]; } }
const RUNS = +(A.runs || (A.quick ? 2 : 6)), SEC = +(A.sec || 60), IDS = ['yunlan', 'xuanshuang', 'chiyang'], NAME = { yunlan: '留白', xuanshuang: '聽劍', chiyang: '不滅爐' };
// 每個功力配一套招：慢冷卻（大招）與快冷卻（小招）
const KITS = { 12: [['sw_m_01', 'sw_r_01', '快'], ['jw_m_04', 'jw_r_03', '慢']], 21: [['wf_m_01', 'wf_r_01', '快'], ['jn_m_05', 'jn_r_05', '慢']], 30: [['sw_m_03', 'wf_r_01', '快'], ['wg_m_03', 'wg_r_03', '慢']], 44: [['sw_m_01', 'nd_r_01', '快'], ['wg_m_05', 'nd_r_04', '慢'], ['nd_m_04', 'sw_r_04', '中']], 50: [['sw_m_04', 'ta_r_01', '快'], ['bd_m_05', 'nd_r_05', '慢']] };
const LV = (A.lv || (A.quick ? '21,44' : '12,21,30,44,50')).split(',').map(Number);
const PRE = `var hole=__hole,P=S.player,gl=hole,parts=[],rings=[],HIT={stop:0,shake:0},HERO={ready:false},AQ={lvl:0},qName='low',AC=null;S.cam={yaw:0,pos:[0,0,0]};S.sfx=false;S.act={};S.keys=new Set();
function buf(){return hole}function attr(){}document.head={appendChild(){}};document.createElement=()=>({style:{},appendChild(){}});function hAt(){return 0}function waterH(){return -9}function sfx(){}function spawnPart(){parts.length=1;parts[0]=parts[0]||{}}function program(){return hole}function setCommon(){}function rnd0(){return 0}`;
function world(seed) {
  const L = lab({ files: ['20-data.js'], seed }), { XX } = L, g = L.run('globalThis'); g.__hole = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : g.__hole), apply: () => g.__hole, construct: () => g.__hole, set: () => true });
  L.run(PRE); const P = g.S.player; Object.assign(P, { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, dodge: 0, dcd: 0, atk: 0, atkRate: 1 }); const hot = {}, LOG = [];
  Object.assign(XX, { combat: {}, fx: {}, move: { mods: {}, speedMul: 1, lockT: 0 }, keyMap: {}, bind() {}, targets: [], groundY: () => 0, canMove: () => true, lockMove() {}, castLock() {}, playClip() {}, stopClip() {}, setState(s) { XX.state = s; }, target: () => null, isDodging: () => P.dodge > 0, debug: {}, sphereVisible: () => false, game: true, flags: {}, collide() {}, respawn() {}, reg(n, f, l) { hot[l || f.name] = f; return f; } });
  Object.assign(XX.player, { buffs: [], statuses: [], stats: {}, alloc: {}, learned: {}, equipped: {} }); g.window.performance = performance;
  g.attack = () => { P.atkHit = false; XX.onSwing(); };
  // 師父系統的最小外殼（與 99-zs-shifu-1-core.js 的 arts 同樣的規矩）
  const later = [], REG = {}, C0 = () => XX.combat, arts = { on: null, busy: false, trialId: null, reg(k, d) { REG[k] = d; const h0 = d.hooks; d.hooks = a => { const h = h0(a), f = h.dmg; if (f) h.dmg = c => arts.last = f(c); return h; }; }, last: 1, active: () => arts.on ? { id: arts.on, form: 1, trial: false } : null, level: () => 1, foe: e => !!e && e.alive !== false && e.hp > 0, later: f => later.push(f),
    strike(list, mult, o) { const C = C0(), id = XX.player.equipped.melee, sk = XX.DB.skill(id); let sum = 0; arts.busy = true; try { for (const e of Array.isArray(list) ? list : [list]) if (arts.foe(e)) sum += C.damageEnemy(e, { skill: sk, rank: C.rankOf(id) || 1, mult, slot: 'melee' }, { slot: 'melee', element: sk.element, kb: 0, noFx: true, splash: true, silent: true }) || 0; } finally { arts.busy = false; } XX._art = (XX._art || 0) + sum; return sum; } };
  XX.shifu = { arts, seal: { set() {} }, scene() {}, who: {}, idOf: k => k, spots: {} }; XX.combat.hookSources = [() => arts.on && REG[arts.on] ? REG[arts.on].hooks({ id: arts.on, form: 1 }) : null];
  for (const f of ['51-hero-beat.js', '60-combat.js', '62-realm.js', '64-skill-prof.js', '99-zs-shifu-2-arts.js']) L.add(f);
  return { L, XX, P, hot, later, arts, REG, g, LOG };
}
/** 打一場；回傳總傷害（與絕學自己打的） */
function fight(lv, kit, art, mode, who, seed) {
  const W = world(seed), { XX, P, hot, later, arts, REG } = W, C = XX.combat, PL = XX.player, r = rng(seed * 7919 + 13); if (W.L.errs.length) { console.error(W.L.errs.slice(0, 4).join('\n')); process.exit(1); }
  XX.debug.setLevel(lv); const row = PL.statPts; for (const s of ['strength', 'spirit', 'agility', 'perception', 'vitality']) C.allocateStat(s, Math.floor(row / 5)); XX.debug.give(kit[0], 3); XX.debug.give(kit[1], 3); PL.equipped.buff = null; C.recalc(); PL.hp = PL.hpMax; PL.mp = PL.mpMax; PL.sp = PL.spMax || 0;
  if (art) { arts.on = art; REG[art].reset({ id: art }); C.recalc(); } let total = 0, extra = 0;
  // 暴擊用期望值算，不然一分鐘裡骰子的起伏比絕學還大：每一下先還原成沒暴擊的數字，再乘上平均。多出來的＝絕學自己打的，加上被它加成的那幾下比平常多的部分
  XX.on('enemyHit', (e, d, crit) => { const D = C.derived(), cd = D.critDmg / 100, E = 1 + Math.min(1, D.crit / 100) * (cd - 1), raw = crit ? d / cd : d; if (arts.busy) { total += raw * E; extra += raw * E; return; } const k = arts.last; arts.last = 1; const sure = art === 'xuanshuang' && (k > 1 || arts._.st.cutT === XX.time), v = sure ? raw * cd : raw * E; total += v; if (k > 1 || sure) extra += v - Math.min(v, (raw + Math.max(0, -e.hp) / (crit ? cd : 1)) * E / k); });
  const mk = (x, z, hp) => { const e = { x, y: 0, z, r: .5, h: 1.8, lv, hp, hpMax: hp, alive: true, aggro: true, statuses: [], yaw: Math.PI, elite: false, onHit() { if (this.im) this.hp = this.hpMax; }, next: 1 + r() * 3 }; XX.enemies.push(e); return e; };
  const one = who === 'one', kill = who === 'walk', ref = mk(0, 1.8, 1e12); ref.im = true; if (!one) for (const a of kill ? [-.7, .7] : [-1.3, -.65, .65, 1.3]) mk(Math.sin(a) * 2.1, Math.cos(a) * 2.1, 1e12).im = true;
  const dt = 1 / 60, N = Math.round(SEC * 60); let slotT = { melee: 0, ranged: 0 }, atkT = 0, rest = 0, dodgeAt = -1, unit = 0, done = 0;
  if (kill) { XX.time = 0; const id = PL.equipped.melee, q = C.preview(id, ref, { mult: 1, crit: false }); unit = q.dmg * arts_per(W, ref) * 9; const set = () => { for (const e of XX.enemies) { e.hpMax = e.hp = unit; e.im = false; e.alive = true; e.statuses.length = 0; } }; set(); W.set = set; }
  for (let i = 0; i < N; i++) {
    const h = W.g.HIT || {}; let d = dt; const HITS = W.L.run('HIT'); if (HITS.stop > 0) { HITS.stop -= dt; d *= .06; } XX.time += d; PL.hp = Math.max(PL.hp, PL.hpMax * .7); PL.invuln = 0; HITS.shake = 0;
    if (P.dodge > 0) P.dodge = Math.max(0, P.dodge - d); if (P.dcd > 0) P.dcd -= d;
    const L = XX.enemies.filter(e => e.alive && e.hp > 0); if (kill && !L.length) { if (rest <= 0) rest = 2.5; rest -= d; if (rest <= 0) W.set(); }
    // 敵人的出手：平均 3.4 秒一次，四成是重招（起手 .9 秒看得見）
    for (const e of L) { e.next -= e.cc ? 0 : d; if (e.next <= 0) { e.next = 2.4 + r() * 2; if (r() < .4) e.heavy = XX.time + .9; else C.damagePlayer(PL.hpMax * .01, { from: e }); } if (e.heavy && XX.time > e.heavy - .22 && !e.judged) { e.judged = 1; if (mode !== 'still' && r() < (mode === 'hand' ? .85 : .6) && P.dcd <= 0 && !C.isCasting() && !(P.dodge > 0)) { P.dodge = .45; P.dcd = .55; XX.emit('dodge'); } } if (e.heavy && XX.time >= e.heavy) { e.heavy = 0; e.judged = 0; C.damagePlayer(PL.hpMax * .02, { from: e, noDodge: true }); } }
    if (L.length && !(P.dodge > 0)) {
      for (const s of ['melee', 'ranged']) { const c = C.castState(s); if (!c.ready) { slotT[s] = XX.time + (mode === 'auto' ? .1 + r() * .4 : .03); continue; } if (XX.time >= slotT[s] && !(P.atk > 0) && !C.isCasting()) { P.yaw = Math.atan2(L[0].x, L[0].z) * .3; C.cast(s); } }
      if (!(P.atk > 0) && !C.isCasting() && XX.time >= atkT) { P.yaw = L.includes(ref) ? 0 : Math.atan2(L[0].x, L[0].z); C.basicAttack(); atkT = XX.time + (mode === 'auto' ? .02 + r() * .07 : 0); }
    }
    if (P.atk > 0) { P.atk -= d * P.atkRate; if (!P.atkHit && P.atkLen - P.atk >= P.atkAt) { P.atkHit = true; XX.onPlayerHit({ kind: 'melee' }); } if (P.atk <= 0) P.atk = 0; if (P.atk > 0 && P.atk < .001) P.atk = 0; }
    P.x = P.z = 0; for (const e of XX.enemies) e.kvx = e.kvz = 0; if (!P.atk) atkT = Math.max(atkT, XX.time + (mode === 'auto' && i % 7 === 0 ? .02 : 0));
    hot.combatTick(d, d); for (const f of later.splice(0)) f(); PL.mp = Math.max(PL.mp, PL.mpMax * .4); if (PL.spMax) PL.sp = Math.max(PL.sp, PL.spMax * .4);
  }
  return { total, extra, errs: W.L.errs };
}
const arts_per = (W, e) => W.XX.shifu.arts._.per(e);
const MODE = { hand: '手動', auto: '自動', still: '不閃' }, WHO = { one: '單體', group: '五隻', walk: '趕路' }, rows = [], all = { yunlan: [], xuanshuang: [], chiyang: [] }; let bad = 0; const t0 = Date.now();
for (const lv of LV) for (const kit of KITS[lv]) for (const who of ['one', 'group', 'walk']) for (const mode of ['hand', 'auto', 'still']) {
  if (mode === 'still' && who !== 'one') continue; const S = {}; for (const k of IDS) S[k] = [0, 0]; for (let n = 1; n <= RUNS; n++) { for (const k of IDS) { const q = fight(lv, kit, k, mode, who, n); S[k][0] += q.extra; S[k][1] += q.total - q.extra; if (q.errs.length) { console.error(q.errs.slice(0, 3)); process.exit(1); } } }
  const p = IDS.map(k => S[k][0] / S[k][1] * 100), o = { 功力: lv, 冷卻: kit[2], 對手: WHO[who], 打法: MODE[mode] }; IDS.forEach((k, i) => { o[NAME[k]] = +p[i].toFixed(1); all[k].push({ v: p[i], who, mode }); }); o.差距 = +(Math.max(...p) - Math.min(...p)).toFixed(1); rows.push(o); if (A.csv) console.log(Object.values(o).join(','));
}
if (!A.csv) console.table(rows);
const avg = a => a.reduce((x, y) => x + y.v, 0) / Math.max(1, a.length), sum = [];
for (const [t, f] of [['全部', () => true], ['單體', q => q.who === 'one' && q.mode !== 'still'], ['五隻', q => q.who === 'group'], ['趕路', q => q.who === 'walk'], ['手動', q => q.mode === 'hand'], ['自動', q => q.mode === 'auto'], ['不閃', q => q.mode === 'still']]) { const o = { 平均: t }, v = IDS.map(k => avg(all[k].filter(f))); IDS.forEach((k, i) => { o[NAME[k]] = +v[i].toFixed(1); }); o.差距 = +(Math.max(...v) - Math.min(...v)).toFixed(1); sum.push(o); if (o.差距 > 3) bad++; if (t === '全部') for (const q of v) if (q < 6.5 || q > 9.5) bad++; }
console.table(sum); console.log('每格 ' + RUNS + ' 場 × ' + SEC + ' 秒，' + ((Date.now() - t0) / 1000).toFixed(0) + ' 秒算完。' + (bad ? '有 ' + bad + ' 項超出範圍（總傷害 6.5–9.5%，每一類平均差距 3 個百分點內）' : '都在範圍內。')); process.exit(bad ? 1 : 0);
