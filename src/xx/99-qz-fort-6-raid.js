// 99-qz-fort-6-raid.js — 妖潮犯寨：鎮河水寨的攻防。說明見 docs/modules/fort.md 第 3、4 節
//   三波：水裡的從出山口游來、鑽過水閘、爬上碼頭；岸上的從山腳撲寨牆、抓牆、躍進來；第三波有一頭大妖（三種輪流）。
//   守寨的人各用自己的本事打，傷害是真的；玩家不出手也守得住，出手快得多、獎勵也多。純本機（e.solo）。寨裡的人不會死。
//   API XX.fort { raid: { start(o), stop(), state }, drum(), why(), merit(), tier(), info(), sluice, alarm }，內部 XX.fort._r
const XX = window.XX, F = XX && XX.fortFolk; if (!F || !XX.enemySys || !XX.enemySys.net || !XX.combat || !XX.world) return;
const { sin, cos, abs, min, max, hypot, atan2, PI, round } = Math, TAU = PI * 2, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, pick = L => L[(rnd() * L.length) | 0], among = (a, b) => a + rnd() * (b - a);
const P = S.player, PL = XX.player, W = XX.world, ES = XX.enemySys, N = ES.net, C = XX.combat, TL = XX.townLife || null, X = XX.fx;
const GY = F.GY, tryq = f => { try { return f(); } catch (e) { return undefined; } }, ui = (f, ...a) => { try { XX.ui[f](...a); } catch (e) { /* hud */ } };
const wrapA = d => { d %= TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; }, QN = () => typeof qName === 'string' ? qName : 'med', WY = (x, z) => typeof waterH === 'function' ? waterH(x, z) : -175;
const CFG = {
  first: [190, 290], gap: [840, 1320], near: 90, away: 150, calm: 4,      // 待在附近幾秒後第一次來；之後隔多久（只算待在附近的時間）
  alarm: 15, max: { low: 8, med: 12, high: 16, ultra: 16 }, n: { low: [6, 7, 4], med: [8, 11, 6], high: [10, 14, 8], ultra: [10, 14, 8] },
  hp: 2, atk: .62, bossHp: 14, bossAtk: .85, full: 3, small: .25,      // 每天三次整份獎勵，之後只有兩成半
  aggro: [2, 3, 5], mercy: .36, mercyT: 20, cheer: 1.5, long: [46, 58, 80]            // 同時追玩家的上限（低中高境界不分，按波）；一波拖太久時守軍越打越順；玩家正在出手時大家士氣高，守軍下手重五成
};

// =====================================================================================================
// 1. 三種大妖：借現有的身體放大、換色，外加自己的石冠、鐵鍊，招式都是自己的
// =====================================================================================================
const st = (id, chance, stacks, dur) => ({ id, chance, stacks: stacks || 1, dur });
const DEFS = XX.mobKit && XX.mobKit.defs || {}, body = (m, alt) => DEFS[m] ? m : alt;
// 自己的一身皮毛（各身體的 variants 用種類代號當鍵）
const skinOf = (m, k, v) => { const D = DEFS[m]; if (D && D.variants && !D.variants[k]) D.variants[k] = v; };
skinOf('ape', 'fort_zhuyan', { fur: [.34, .085, .050], dark: [.19, .048, .038], grey: [.50, .20, .10], rust: [.52, .19, .06], mane: [.93, .90, .85], pale: [.40, .26, .22], skin: [.115, .080, .078], beard: [.93, .90, .85], eye: { iris: [1, .46, .10], glow: .9 } });
skinOf('turtle', 'fort_yuan', { bare: 1, horn: [.150, .205, .225], horn2: [.095, .135, .160], areo: [.215, .295, .320], lichen: [.42, .50, .50], moss: [.130, .230, .110], moss2: [.22, .36, .17], seam: [.30, .80, .98], skin: [.150, .215, .230], skin2: [.095, .140, .160], pale: [.36, .44, .44], eye: { iris: [.40, .95, 1], glow: .8 } });
// 號角一響就先把大妖的身體和這身皮毛做好，免得牠上岸時還是原來的顏色
const warmBig = (k, n = 0) => { const K = XX.mobKit, m = BIG[k] && BIG[k].model, D = K && DEFS[m]; if (!D || !K.has(m)) return; const M = K.models[m];
  if (!M || !M.ready) { K.want(m); if (n < 60) later(1, () => R && R.btype === k && warmBig(k, n + 1)); return; }
  if (!D.variants || !D.variants[k] || M.paints.has(k) || (M.pend || (M.pend = {}))[k]) return; M.pend[k] = true; K.later(K.paint(M, D.variants[k]), b => M.paints.set(k, b)); };
const ring = (e, base, S_, n, R0, r, el, d) => { const o = rnd() * TAU; for (let i = 0; i < n; i++) { const a = o + i / n * TAU; S_.push(C.enemyStrike(Object.assign({}, base, { shape: 'circle', x: e.x + sin(a) * R0, z: e.z + cos(a) * R0, y: e.y, r, element: el || base.element, delay: base.delay + (d || 0) }))); } };
const BIG = {
  fort_yuan: {
    name: '負山玄黿', title: '汴河上游的老東西', element: 'water', hp: 1, atk: 1.2, def: 1.35, mdef: 1.2, speed: 2.7, r: 1.5, h: 2.2, aggro: 0, reach: 3, stride: 1, model: body('turtle', 'toad'), scale: 2.15, swim: true, phases: [.6, .28], phaseEl: 'water',
    cmf: { tint: [1, 1, 1, 0], sat: 1, em: .02, rim: -.5, vfxCol: [.4, .85, 1] }, banner: ['負山玄黿', '河水倒灌'], bannerEnd: ['負山玄黿', '沉回江底'], phaseBanner: [['玄黿怒了', '背上的石頭開始發燙'], ['負山玄黿', '最後一口氣，小心水柱']], say: ['「背上那塊山是真的！別站牠前面！」', 'du'],
    attacks: [
      { id: 'stomp', anim: 'slam', shape: 'circle', at: 'self', min: 0, max: 2.6, cd: 5, wind: 1.05, act: .25, rec: .8, mult: 1.1, r: 2.9, kb: 6, shake: .45, w8: 1.2 },
      { id: 'jet', anim: 'cast', shape: 'line', min: 1.5, max: 8, cd: 6.5, wind: 1.25, act: .35, rec: .9, mult: 1.2, len: 9, w: 1.5, kb: 4, w8: 1.6, lay(e, b, foe, L) { if (e.phase < 2) return; for (const s of e.phase > 2 ? [-.5, .5, -1, 1] : [-.5, .5]) L.push(C.enemyStrike(Object.assign({}, b, { shape: 'line', x: e.x, z: e.z, yaw: e.ayaw + s, len: 9 * e.sc, w: 1.3 * e.sc, delay: b.delay }))); } },
      { id: 'shunt', anim: 'dash', shape: 'dash', min: 2.4, max: 7, cd: 8, wind: 1.15, act: .55, rec: 1, mult: 1.25, len: 6.5, w: 2.4, kb: 7, shake: .3 },
      { id: 'tide', anim: 'cast', shape: 'circle', at: 'self', min: 0, max: 7, cd: 15, wind: 1.7, act: .3, rec: 1, mult: .8, r: 5.2, status: st('slow', 1, 1, 3), kb: 5, ph: 2, w8: 1.8, lay(e, b, foe, L) { ring(e, b, L, 6, 6.6 * e.sc, 1.35 * e.sc, 'water', .7); } }
    ]
  },
  fort_zhuyan: {
    name: '白首朱厭', title: '見則大兵', element: 'fire', hp: .92, atk: 1.25, def: 1.05, mdef: 1, speed: 5.2, r: .85, h: 1.9, aggro: 0, reach: 2.2, stride: 1.8, model: body('ape', 'tiger'), scale: 2.55, phases: [.62, .3], phaseEl: 'fire',
    cmf: { tint: [1, 1, 1, 0], sat: 1, em: .03, rim: 1, vfxCol: [1, .5, .2] }, banner: ['白首朱厭', '牠一來，就要打仗'], bannerEnd: ['白首朱厭', '倒下了'], phaseBanner: [['朱厭扯斷了鐵鍊', '拳頭更重了'], ['白首朱厭', '牠在找東西丟，抬頭']], say: ['「又是牠！上回的鐵鍊還掛在牠手上！」', 'pei'],
    attacks: [
      { id: 'backhand', anim: 'sweep', shape: 'cone', min: 0, max: 2.6, cd: 2.8, wind: .7, act: .22, rec: .6, mult: 1, r: 3, angle: 130, kb: 5, lunge: .8, w8: 1.4 },
      { id: 'groundSlam', anim: 'slam', shape: 'circle', at: 'self', min: 0, max: 2.8, cd: 7, wind: 1.1, act: .25, rec: .95, mult: 1.35, r: 3.2, kb: 7, shake: .5, lay(e, b, foe, L) { if (e.phase > 1) ring(e, b, L, 5, 4.6 * e.sc, 1.1 * e.sc, 'fire', .45); } },
      { id: 'leap', anim: 'leap', shape: 'leap', min: 2.6, max: 7.5, cd: 7.5, wind: 1.2, act: .2, rec: .9, mult: 1.3, r: 2.2, kb: 6, shake: .5, w8: 1.6 },
      { id: 'rockThrow', anim: 'cast', shape: 'circle', at: 'player', min: 2.8, max: 10, cd: 5.5, wind: 1.2, act: .3, fly: .7, rec: .8, mult: 1.1, r: 1.5, kb: 4, w8: 1.4, lay(e, b, foe, L) { if (e.phase < 2) return; for (let i = 0; i < e.phase; i++) { const a = rnd() * TAU, d = 3 + rnd() * 3.5; L.push(C.enemyStrike(Object.assign({}, b, { shape: 'circle', x: foe.x + sin(a) * d, z: foe.z + cos(a) * d, y: foe.y, r: 1.2 * e.sc, delay: b.delay + .25 + i * .22 }))); } } },
      { id: 'roar', anim: 'roar', shape: 'circle', at: 'self', min: 0, max: 6, cd: 17, wind: 1.3, act: .4, rec: .7, mult: .4, r: 4.4, kb: 8, status: st('slow', 1, 1, 2.5), shake: .55, ph: 2 }
    ]
  },
  fort_wugong: {
    name: '穿江鐵蜈', title: '老魏的舊識', element: 'poison_yin', hp: .85, atk: 1.15, def: 1.2, mdef: .95, speed: 5.6, r: .7, h: .9, aggro: 0, reach: 2.2, stride: 2.4, model: body('centipede', 'spider'), scale: 2.7, swim: true, phases: [.6, .3], phaseEl: 'poison_yin',
    cmf: { tint: [.50, .60, .92, .58], sat: .9, em: .04, rim: -.8, vfxCol: [.6, .95, .45] }, banner: ['穿江鐵蜈', '甲片刮過石頭的聲音'], bannerEnd: ['穿江鐵蜈', '蜷成一團，不動了'], phaseBanner: [['鐵蜈鑽進土裡', '看著腳下'], ['穿江鐵蜈', '毒霧越來越濃']], say: ['「這腳步聲我認得。牠還欠我一對眼睛。」', 'wei'],
    attacks: [
      { id: 'bite', anim: 'bite', shape: 'cone', min: 0, max: 2.4, cd: 2.4, wind: .6, act: .18, rec: .5, mult: .9, r: 2.8, angle: 95, status: st('poison', .8, 1), lunge: 1, w8: 1.4 },
      { id: 'lash', anim: 'sweep', shape: 'circle', at: 'self', min: 0, max: 2.6, cd: 6.5, wind: .95, act: .25, rec: .7, mult: 1.1, r: 2.7, kb: 6, shake: .25 },
      { id: 'miasma', anim: 'cast', shape: 'circle', at: 'player', min: 1.2, max: 8, cd: 7.5, wind: 1.15, act: .3, rec: .7, mult: .85, r: 1.35, status: st('poison', 1, 2), w8: 1.4, lay(e, b, foe, L) { for (let i = 0; i < 2 + e.phase; i++) { const a = i / (2 + e.phase) * TAU + e.seed * 6, d = 4.2; L.push(C.enemyStrike(Object.assign({}, b, { shape: 'circle', x: foe.x + sin(a) * d, z: foe.z + cos(a) * d, y: foe.y, r: 1.05 * e.sc, delay: b.delay + .3 + i * .16 }))); } } },
      { id: 'under', anim: 'dash', shape: 'dash', min: 2, max: 7, cd: 9, wind: 1.35, act: .6, rec: 1, mult: 1.25, len: 6.5, w: 1.9, kb: 6, dig: 1, ph: 2, w8: 1.8 },
      { id: 'coil', anim: 'dash', shape: 'dash', min: 2, max: 6.5, cd: 8, wind: .95, act: .42, rec: .8, mult: 1.15, len: 6, w: 1.6, kb: 4 }
    ]
  }
};
// 身上多出來的東西（世界座標的小零件）：黿背一座裂開的石山與垂下的鎖鍊；朱厭的石肩、斷鍊、白鬃
const STONE = [.40, .42, .42], STON2 = [.30, .33, .34], MOSS = [.24, .34, .20], HOT = [1, .55, .2], MANE = [.93, .92, .88];
BIG.fort_yuan.extra = (e, A, K) => {
  const s = e.sc, gd = clamp(e.guard || 0, 0, 1); K.T(e.x, e.y + (e.air || 0) - gd * .3 * s, e.z); K.RY(e.yaw); const hot = e.phase > 1 ? .5 + .35 * sin(XX.time * 3) : 0;
  for (const [x, y, z, h, w, r] of [[0, 1.42, -.05, .95, .30, .1], [.36, 1.3, .22, .62, .22, .9], [-.4, 1.28, .1, .7, .24, 2.1], [.24, 1.3, -.5, .56, .22, 3.2], [-.26, 1.28, -.46, .48, .2, 4.4], [.62, 1.08, -.12, .38, .17, 5.2], [-.66, 1.06, -.2, .34, .16, 1.4], [.06, 1.34, .55, .4, .18, 2.7]]) { K.atR(K.CRY, x * s, (y + h * .42) * s, z * s, .13 * sin(r * 3), r, .16 * cos(r * 2), w * 1.15 * s, h * .72 * s, w * s, (r * 10 | 0) & 1 ? STONE : STON2); K.at(K.SPH, x * s, (y + .02) * s, z * s, w * .95 * s, .09 * s, w * .9 * s, MOSS); if (hot > 0) K.gat(K.BOX, x * s, (y + h * .28) * s, z * s, w * .52 * s, .035 * s, w * .52 * s, HOT, hot, .8); }
};
BIG.fort_zhuyan.extra = (e, A, K) => {
  if (XX.qzBeasts && XX.qzBeasts.rock) { try { XX.qzBeasts.rock.draw(e, A, K); } catch (er) { /* prop */ } }
};
const BTYPES = Object.keys(BIG); for (const id of BTYPES) { const t = BIG[id]; t.id = id; t.elite = false; t.sa = 3; t.qz = true; t.own = true; for (const a of t.attacks) { a.act = a.act || .2; if (a.w8 == null) a.w8 = 1; } ES.types[id] = t; }
// 小妖：[種類, 名字, 大小, 走水路, 染色]
const MOBS = {
  she: ['qz_lake_serpent', '出峽水蛟', .92, 1, { tint: [.55, .95, 1.0, .35], sat: 1, em: .02, rim: 0 }],
  jiao: ['qz_reef_jiao', '歸墟蛟卒', 1.05, 1, { tint: [.60, .66, .95, .4], sat: .9, em: .03, rim: .5 }],
  chan: ['shichan', '礁背妖蟾', 1.25, 1, { tint: [.48, .72, .74, .6], sat: .9, em: .02, rim: 0 }],
  lang: ['huilang', '山口黑狼', 1.12, 0, { tint: [.42, .42, .50, .6], sat: .6, em: 0, rim: 0 }],
  yuan: ['qz_ore_ape', '攀岩山猿', .95, 0, { tint: [.86, .74, .60, .4], sat: .9, em: 0, rim: 0 }],
  zhu: ['yezhu', '裂牙野彘', 1.18, 0, { tint: [.62, .50, .44, .5], sat: .85, em: 0, rim: 0 }]
};
const WAVE = [['she', 'lang', 'chan', 'lang', 'chan', 'she', 'lang', 'chan', 'lang', 'she'], ['zhu', 'jiao', 'yuan', 'she', 'lang', 'chan', 'zhu', 'yuan', 'she', 'lang', 'chan', 'jiao', 'lang', 'yuan'], ['chan', 'lang', 'she', 'zhu', 'lang', 'chan', 'yuan', 'she']];
for (const k in MOBS) if (!ES.types[MOBS[k][0]]) MOBS[k][0] = MOBS[k][3] ? 'hanjiao' : 'huilang';

// =====================================================================================================
// 2. 存檔、寨功、獎勵
// =====================================================================================================
const today = () => { const d = new Date(); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
function SV() { let v = XX.save.get('fort', null); if (!v || typeof v !== 'object') { v = { m: 0, day: 0, n: 0, left: -1, k: 0, win: 0 }; XX.save.set('fort', v); } if (v.day !== today()) { v.day = today(); v.n = 0; } return v; }
const keep = () => tryq(() => XX.save.set('fort', SV()));
const TIER = [[0, '生面孔'], [30, '寨上客'], [100, '鎮河義士'], [240, '水寨同袍'], [500, '汴河柱石']];
const merit = () => +SV().m || 0, tier = () => { const m = merit(); let i = 0; for (let k = 0; k < TIER.length; k++) if (m >= TIER[k][0]) i = k; return i; };
const power = () => max(1, +tryq(() => XX.realm.ready ? XX.realm.P() : PL.lv) || PL.lv || 1), mortal = () => !!tryq(() => XX.realm.ready && XX.realm.isMortal());
function info() { const s = SV(), t = tier(), n = TIER[t + 1]; return '「打退一次記一筆，出力多記得多。」你現在有 ' + merit() + ' 點寨功，寨裡的人叫你「' + TIER[t][1] + '」。' + (n ? '到 ' + n[0] + ' 點就是「' + n[1] + '」。' : '再往上沒有了，再上去要管伙食。') + (s.n >= CFG.full ? '「今天的份已經領完了，明天再來。想打還是可以打，賞錢少一點。」' : '「今天還有 ' + (CFG.full - s.n) + ' 份整的賞錢。」'); }
const MATS = [['oldIron', 2], ['tr_18', 1], ['spiritFish', 1], ['it_25', 1]], BMAT = { fort_yuan: 'turtlePlate', fort_zhuyan: 'tr_18', fort_wugong: 'tr_34' };
function reward(R) {
  const s = SV(), full = s.n < CFG.full, k = full ? 1 : CFG.small, sh = R.share, g = sh > .3 ? 3 : sh > .1 ? 2 : sh > .015 ? 1 : 0, pw = power(), out = [];
  const stn = round((14 + pw * 2.4) * [.35, .8, 1.15, 1.6][g] * k), m = max(1, round([3, 6, 9, 12][g] * (full ? 1 : .4))); tryq(() => { C.addStones(stn); out.push('靈石 +' + stn); });
  if (TL && TL.give) { const give = (id, n) => { if (TL.items && TL.items[id] && tryq(() => TL.give(id, n))) out.push(TL.iname(id) + (n > 1 ? ' ×' + n : '')); }; if (full && g > 0) { const it = pick(MATS); give(it[0], it[1] + (g > 2 ? 1 : 0)); } if (full && g > 1 || !full && g > 1 && rnd() < .2) give(BMAT[R.btype] || 'oldIron', 1); }
  const t0 = tier(); s.m = merit() + m; s.n++; s.win = (s.win | 0) + 1; keep(); out.push('寨功 +' + m); const t1 = tier();
  ui('toast', ['妖潮退了。你在旁邊看，也有一碗熱湯：', '妖潮退了。你幫上了忙：', '妖潮退了。這一仗你出力不少：', '妖潮退了。這一仗你居首功：'][g] + out.join('、')); if (t1 > t0) { later(2.6, () => ui('banner', TIER[t1][1], '鎮河水寨的人這樣叫你')); XX.emit('fortTier', t1); } return { g, stones: stn, merit: m, items: out, full };
}

// =====================================================================================================
// 3. 聲音：號角、戰鼓、弩、水、劍，全部現做
// =====================================================================================================
let NB = null; const SND = { horn: 0, drum: 0, bow: 0, splash: 0, boom: 0, ring: 0, flute: 0, roar: 0 };
const ready = () => { if (!S.sfx || XX.state !== 'play') return false; try { AC = AC || new AudioContext(); return AC.state === 'running'; } catch (e) { return false; } };      // eslint-disable-line no-global-assign
const env = (t, a, d, v) => { const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(max(v, .0002), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(AC.destination); return g; };
const filt = (type, f, q, to) => { const n = AC.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
const osc = (type, f, t, len, to) => { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(t + len); return o; };
function noise(t, len, to) { if (!NB || NB.sampleRate !== AC.sampleRate) { NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const c = NB.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = rnd() * 2 - 1; } const s = AC.createBufferSource(); s.buffer = NB; s.loop = true; s.connect(to); s.start(t, rnd() * .5); s.stop(t + len); }
const PLAY = {
  horn(t, v, up) { for (const [i, f0, len] of up ? [[0, 110, .8], [.85, 146.8, .7], [1.6, 164.8, 1.6]] : [[0, 87.3, 1.9], [2.1, 116.5, 2.4]]) { const s = t + i, g = env(s, .22, len, .085 * v), lp = filt('lowpass', 620, 1.2, g); for (const [k, w] of [[1, 1], [1.503, .4], [2.006, .28]]) { const m = AC.createGain(); m.gain.value = w; m.connect(lp); const o = osc('sawtooth', f0 * k * .94, s, len + .4, m); o.frequency.linearRampToValueAtTime(f0 * k, s + .22); } lp.frequency.linearRampToValueAtTime(980, s + len * .5); noise(s, len, filt('bandpass', 420, .8, env(s, .15, len, .008 * v))); } },
  drum(t, v) { const g = env(t, .004, .62, .26 * v), o = osc('sine', 128, t, .7, g); o.frequency.exponentialRampToValueAtTime(48, t + .2); noise(t, .09, filt('lowpass', 900, .7, env(t, .002, .07, .11 * v))); const h = env(t, .003, .2, .05 * v), q = osc('triangle', 236, t, .24, h); q.frequency.exponentialRampToValueAtTime(120, t + .16); },
  bow(t, v) { const g = env(t, .002, .13, .05 * v), o = osc('triangle', 310, t, .18, g); o.frequency.exponentialRampToValueAtTime(92, t + .12); noise(t, .06, filt('bandpass', 1700, 1.4, env(t, .002, .05, .06 * v))); noise(t + .03, .3, filt('highpass', 2600, .6, env(t + .03, .02, .22, .014 * v))); },
  splash(t, v) { noise(t, .9, filt('bandpass', 760, .7, env(t, .03, .7, .06 * v))); noise(t + .05, .6, filt('highpass', 2400, .6, env(t + .05, .04, .45, .02 * v))); },
  boom(t, v) { const o = osc('sine', 92, t, .9, env(t, .005, .8, .24 * v)); o.frequency.exponentialRampToValueAtTime(30, t + .5); noise(t, .5, filt('lowpass', 520, .8, env(t, .004, .42, .13 * v))); },
  ring(t, v) { for (const [f, w] of [[1320, 1], [2114, .5], [3310, .3]]) osc('sine', f * (.96 + rnd() * .08), t, .9, env(t, .003, .7 / w * .5, .016 * v * w)); noise(t, .05, filt('highpass', 4200, .7, env(t, .002, .05, .02 * v))); },
  flute(t, v) { const N_ = [587, 659, 784, 880, 784, 988]; for (let i = 0; i < 6; i++) { const s = t + i * .13, o = osc('sine', N_[i], s, .3, env(s, .03, .2, .026 * v)); o.frequency.linearRampToValueAtTime(N_[i] * 1.01, s + .2); noise(s, .2, filt('bandpass', N_[i] * 2, 6, env(s, .02, .15, .006 * v))); } },
  roar(t, v) { const g = env(t, .16, 1.5, .13 * v), lp = filt('lowpass', 420, 2, g); for (const f of [58, 87, 71]) { const o = osc('sawtooth', f, t, 1.9, lp); o.frequency.linearRampToValueAtTime(f * 1.5, t + .35); o.frequency.linearRampToValueAtTime(f * .6, t + 1.6); } noise(t, 1.5, filt('bandpass', 300, 1.6, env(t, .12, 1.2, .07 * v))); }
};
const sndT = {}; const snd = (k, v, at, up) => { SND[k] = (SND[k] || 0) + 1; if (!ready() || XX.time - (sndT[k] || -9) < (k === 'bow' ? .07 : .12)) return; sndT[k] = XX.time; if (at) v = (v || 1) * clamp(1 - hypot(at.x - P.x, at.z - P.z) / 95, 0, 1); if (!(v > .03)) return; tryq(() => PLAY[k](AC.currentTime + .02, v == null ? 1 : v, up)); };

// =====================================================================================================
// 4. 小工具：延遲、碎屑、鏡頭安全的特效（離鏡頭太近的大光就縮小變淡）
// =====================================================================================================
const Q_ = []; function later(t, fn) { Q_.push({ t, fn }); } function runQ(dt) { for (let i = Q_.length - 1; i >= 0; i--) { const q = Q_[i]; if ((q.t -= dt) <= 0) { Q_.splice(i, 1); try { q.fn(); } catch (e) { XX.logErr('fort.later', e); } } } }
const camK = (x, y, z, r) => { const c = S.cam.pos, d = hypot(x - c[0], y - c[1], z - c[2]); return clamp((d - r * .5) / (r * 1.4 + 2), .12, 1); };
const seenFx = (x, z) => hypot(x - S.cam.pos[0], z - S.cam.pos[2]) < 105, shake = (x, z, v) => { const d = hypot(x - P.x, z - P.z); if (d < 26 && typeof HIT !== 'undefined') HIT.shake = max(HIT.shake || 0, v * (1 - d / 30)); };
const busy = () => typeof parts !== 'undefined' && parts.length > 2000;
function drops(x, y, z, n, v, r, c, s) { if (typeof spawnPart !== 'function' || busy() || !seenFx(x, z)) return; if (QN() === 'low') n = n >> 1; for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = v * (.4 + rnd() * .6); spawnPart(x + sin(a) * r * rnd(), y + .1, z + cos(a) * r * rnd(), sin(a) * q * .5, q * (.7 + rnd() * .7), cos(a) * q * .5, c || [.78, .9, .96], (s || .07) * (.6 + rnd()), 1, .7 + rnd() * .6, 4); } }
const fx = (k, o) => { if (!X || !seenFx(o.x != null ? o.x : o.x0, o.z != null ? o.z : o.z0)) return null; const r = o.r || 1, c = o.follow ? 1 : camK(o.x != null ? o.x : (o.x0 + o.x1) / 2, (o.y != null ? o.y : o.y0) || P.y, o.z != null ? o.z : (o.z0 + o.z1) / 2, r); if (c < 1) o.a = (o.a || 1) * c; return tryq(() => X[k](o)); };
const burst = (x, y, z, r, el, k) => { if (seenFx(x, z)) tryq(() => X.burst(x, y, z, r * (.5 + .5 * camK(x, y, z, r)), el, k * camK(x, y, z, r))); };
function splash(x, z, k) { const y = WY(x, z); drops(x, y, z, 12 * k | 0, 5 * k, 1.1 * k, [.80, .92, .97], .09 * k); fx('ring', { x, z, y: y + .05, r: 2.6 * k, element: 'water', dur: .8, a: .7 }); snd('splash', min(1.2, .6 * k), { x, z }); }
const L = () => F.L(), S_ = z => z > 131 ? 's' : 'n';

// =====================================================================================================
// 5. 妖：guest 自己走路。path 一段一段走完，進到寨裡就 fight
// =====================================================================================================
let R = null;      // 進行中的一場
const RAD = e => clamp(e.r || .5, .35, 1.1);
function ground(x, z, y) { const g = GY(x, z, y + 1.15); return g > -900 ? max(g, hAt(x, z)) : NaN;      /* 地圖外是 −1000；比地形低就是鑽進石階裡了：當成站不得，已經在裡面的浮上階面 */ }
function mkGuest(e, T, river) {
  const g = {
    e, y: e.y, river, fy: null, mode: 'path', path: [], pi: 0, t: 0, cd: .5 + rnd(), stuck: 0, tgt: null, rt: 0, hitDone: false, calmT: 0, tauntT: 0,
    foot(x, z) { if (g.fy != null) return g.fy; let h = ground(x, z, g.y); if (h !== h) h = g.y; if (river) { const w = WY(x, z) - .3 * e.sc; if (h < w) h = w; } g.y += clamp(h - g.y, -.6, .6); if (abs(h - g.y) > 2.5) g.y = h; return g.y; },
    stand(x, z) { if (g.fy != null) return true; const h = ground(x, z, g.y); if (h !== h) return false; const w = WY(x, z); if (h < w - .5) return !!river; if (h - g.y > 1.0) return false; if (g.y - h > 3.2 && !river) return false; return !(XX.solid && XX.solid.blocked && XX.solid.blocked(x, z, h + .35, RAD(e))); },
    drive(_, dt, kb) { brain(g, e, dt, kb); }
  };
  return g;
}
function step(e, g, x, z, sp, dt) {
  const dx = x - e.x, dz = z - e.z, d = hypot(dx, dz); if (d < .1) return true; const s = min(d, sp * dt * (e.slowMul != null ? e.slowMul : 1)), b = atan2(dx, dz), pr = max(s, .45); let ok = false;
  for (let k = 0; k < 7; k++) { const a = b + (k ? (k & 1 ? 1 : -1) * e.side * ((k + 1) >> 1) * .55 : 0), nx = e.x + sin(a) * pr, nz = e.z + cos(a) * pr; if (!g.stand(nx, nz)) continue; e.x += sin(a) * s; e.z += cos(a) * s; e.yaw += clamp(wrapA(a - e.yaw), -7 * dt, 7 * dt); if (k > 3) e.side = -e.side; ok = true; break; }
  if (!ok) { g.stuck += dt; return false; } g.stuck = max(0, g.stuck - dt * .5); e.ph += s * e.T.stride; e.mvT = clamp(sp / max(1, e.T.speed), .35, 1.2); return true;
}
/** 躍過去：牆、階、欄杆都跳得過 */
function vault(e, g, x, z, y, h) {
  let y1 = y; if (y1 == null) { const r = min(1.4, RAD(e) + .15), x0 = x, z0 = z; for (let k = 0; k < 14; k++) { const a = k * 2.4 + e.seed * 6, d = k * .42; x = x0 + sin(a) * d; z = z0 + cos(a) * d; const q = GY(x, z, max(hAt(x, z), WY(x, z) - 3) + 1.3); y1 = q > -1e4 ? q : g.y; if (y1 > WY(x, z) - .4 && !(XX.solid && XX.solid.blocked(x, z, y1 + .35, r))) break; } }      // 落點避開柱子、棚架、貨堆
  y1 = max(y1, hAt(x, z));      // 旁邊的台地可能比守軍腳下高
  const d = hypot(x - e.x, z - e.z); g.v = { x0: e.x, z0: e.z, y0: g.y, x1: x, z1: z, y1, t: 0, T: clamp(.42 + d * .055, .6, 1.5), h: h != null ? h : max(2.4, wallUp(e.x, e.z, x, z, g.y, y1), d * .2) }; g.fy = g.y; if (e.sc > 1.6) shake(e.x, e.z, .25); if (g.y < WY(e.x, e.z) + .2) splash(e.x, e.z, .8 + e.sc * .3); else drops(e.x, g.y, e.z, 6, 3, 1, [.55, .5, .42]);
}
/** 起跳快、落地快：牆就在面前也翻得過去 */
const arcV = k => Math.pow(max(0, sin(k * PI)), .55);
/** 中間最高的牆：弧頂要比它高一點 */
function wallUp(x0, z0, x1, z1, y0, y1) { let m = 0; for (let k = 1; k < 16; k++) { const t = k / 16, q = GY(lerp(x0, x1, t), lerp(z0, z1, t), max(y0, y1) + 9); if (q > -1e4) m = max(m, (q + 1.1 - lerp(y0, y1, t)) / max(.4, arcV(t))); } return min(m, 11); }
function flyV(e, g, dt) { const v = g.v; v.t += dt; const k = min(1, v.t / v.T); e.x = lerp(v.x0, v.x1, k); e.z = lerp(v.z0, v.z1, k); g.fy = g.y = lerp(v.y0, v.y1, k) + arcV(k) * v.h; e.gx = e.x; e.gz = e.z; e.yaw += clamp(wrapA(atan2(v.x1 - v.x0, v.z1 - v.z0) - e.yaw), -9 * dt, 9 * dt); e.mvT = 1; if (k >= 1) { g.v = null; g.y = v.y1; g.fy = null; land(e, g); } }
function land(e, g) { const big = e.fortBig; drops(e.x, g.y, e.z, big ? 20 : 6, big ? 6 : 3, e.r, [.55, .5, .42], .09); if (big) { fx('ring', { x: e.x, z: e.z, y: g.y + .1, r: 7, element: 'earth', dur: .6, a: 1 }); snd('boom', 1, e); shake(e.x, e.z, .5); } }
const face = (e, x, z, dt, k) => { e.yaw += clamp(wrapA(atan2(x - e.x, z - e.z) - e.yaw), -(k || 6) * dt, (k || 6) * dt); };
// ---- 路線 ----
const Y0 = () => { const Q = L().src; return Q && Q.solid ? Q : null; };
/** 兩者之間隔著牆或屋 */
function between(a, b) { const Q = Y0(), d = hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 1.2); for (let i = 1; i < n; i++) if (Q.solid(lerp(a.x, b.x, i / n), lerp(a.z, b.z, i / n))) return true; return false; }
/** 前面幾公尺內有沒有牆 */
function wallAhead(e, n, r) { const Q = Y0(); if (!Q) return false; const a = atan2(n.x - e.x, n.z - e.z); for (let d = .3; d <= r; d += .4) if (Q.solid(e.x + sin(a) * d, e.z + cos(a) * d)) return true; return false; }
/** 屋裡不落腳：離殿堂太近就往空地中央挪 */
function openAt(c, x, z, big) { const H = L().src && L().src.halls || [], m = big ? 5 : 2.2; for (let k = 0; k < 8; k++) { if (!H.some(h => { const a = abs(cos(h.yaw)) > .7, w = (a ? h.w : h.d) / 2 + m, d = (a ? h.d : h.w) / 2 + m; return abs(x - h.x) < w && abs(z - h.z) < d; })) break; x = lerp(x, c.x, .3); z = lerp(z, c.z, .3); } return { x, z }; }
function outIn(g) { const a = g.yaw || 0; return [{ x: g.x + sin(a) * 3.4, z: g.z + cos(a) * 3.4 }, { x: g.x - sin(a) * 4.6, z: g.z - cos(a) * 4.6 }]; }
function river(big, bank) {
  const Y = L(), sl = Y.sluice, mz = (sl.z0 + sl.z1) / 2, hw = abs(sl.z1 - sl.z0) / 2 - (big ? 4 : 2), z0 = mz + (rnd() * 2 - 1) * hw, A0 = Y.landing.filter(q => S_(q.z) === bank), A1 = big ? A0.filter(q => q.big) : A0, A = A1.length ? A1 : A0, ld = pick(A.length ? A : Y.landing), b = S_(ld.z), o = b === 's' ? 1 : -1, zr = z => { const c = tryq(() => Y.src.zc(ld.x)); return c != null ? c : 134; };
  const p = [{ x: sl.x + 9 + rnd() * 3, z: z0 }, { x: sl.x + (big ? 5.4 : 3.2), z: z0, k: 'gate', s: big ? 3.4 : among(1, 2.6) }, { x: sl.x - 5, z: z0, k: big || !Y0() ? 'dive' : 'hop' }, { x: lerp(sl.x - 10, ld.x, .5), z: lerp(z0, zr(), .6) }, { x: ld.x + among(-1.5, 1.5), z: lerp(zr(), ld.z, .55) }, { x: ld.x, z: ld.z, k: 'climb' }];
  const wall = !!Y0() && wallAhead(ld, { x: ld.x, z: ld.z + o }, 12), ga = Y.gates.filter(q => S_(q.z) === b && hypot(q.x - ld.x, q.z - ld.z) < 26 && (!Y0() || cos(q.yaw || 0) * o < -.5));
  if (!wall) p.push({ x: ld.x + among(-2, 2), z: ld.z + o * 6 }); else if (ga.length && rnd() < .5 && !big) { const g = ga.sort((u, v) => hypot(u.x - ld.x, u.z - ld.z) - hypot(v.x - ld.x, v.z - ld.z))[0], q = outIn(g); p.push(q[0], q[1]); } else p.push({ x: ld.x, z: ld.z, k: 'claw', s: big ? 2.2 : among(1, 2.8) }, Object.assign(openAt(b === 's' ? Y.yard : Y.drill, lerp(ld.x, (b === 's' ? Y.yard : Y.drill).x, big ? .75 : b === 's' && ld.x > 1668 ? .55 : .25) + among(-2.5, 2.5), ld.z + o * (big ? 14 : 9.5), big), { k: 'over' }));
  return p;
}
function foot(big, bank) {
  const Y = L(), A = Y.foot.filter(q => S_(q.z) === bank), f = pick(A.length ? A : Y.foot), b = S_(f.z), c = b === 's' ? Y.yard : Y.drill, dx = f.x - c.x, dz = f.z - c.z, d = hypot(dx, dz) || 1, west = abs(dx) > abs(dz) * 1.1 ? 1 : 0, ux = west ? (dx < 0 ? -1 : 1) : dx / d * .25, uz = west ? dz / d * .25 : dz < 0 ? -1 : 1, k = among(20, 26);
  const x = f.x + among(-1.4, 1.4), z = f.z + among(-1.4, 1.4), p = [{ x: x + ux * k, z: z + uz * k }, { x, z }];
  const ga = Y.gates.filter(q => S_(q.z) === b && hypot(q.x - f.x, q.z - f.z) < 15); if (ga.length && rnd() < .4 && !big) { const q = outIn(ga[0]); p.push(q[0], q[1]); return p; }
  let cx = x, cz = z; if (f.via) { cx = f.via[0]; cz = f.via[1]; p.push({ x: cx, z: cz }); }      // 腳下正對著望樓：先沿牆腳走到旁邊
  const we = abs(cx - c.x) > abs(cz - c.z) * 1.1, m = big ? .62 : .52, sx = we ? m : .12, sz = we ? .12 : m; p.push({ x: cx, z: cz, k: 'claw', s: big ? 2 : among(1.2, 3) }, Object.assign(openAt(c, lerp(cx, c.x, sx) + among(-1.5, 1.5), lerp(cz, c.z, sz) + among(-1.5, 1.5), big), { k: 'over' }));
  return p;
}
// ---- 腦：沒有盯上玩家的時候（盯上了就走 70 原本的追與打） ----
const alive = f => !!f && !f.dead && !(f.down > 0) && !f.hide;
function brain(g, e, dt, kb) {
  if (e.state === 'phase') { e.invuln = 1; if ((e.stT += dt) < 1.6) return; e.invuln = 0; }      // 大妖換階段的那一聲吼
  e.state = 'idle'; e.stT = 0; e.hx = e.x; e.hz = e.z; if (!R) return; g.t += dt; if (g.v) { flyV(e, g, dt); return; } if (g.out) { leave(g, e, dt); return; } if (kb || e.rooted) return; if (e.boss && !e.engaged) { e.engaged = true; XX.emit('bossStart', e); }
  if (g.mode === 'path') {
    const q = g.path[g.pi]; if (!q) { g.mode = 'fight'; return; } const d = hypot(q.x - e.x, q.z - e.z), swim = g.river && g.y < WY(e.x, e.z) + .3, sp = q.k === 'dive' ? 7.5 : swim ? max(5.2, e.T.speed * 1.05) : max(3.6, e.T.speed * .9);
    if (q.k === 'claw' || q.k === 'gate') { if (g.pi && g.hold == null && d < 1.6) { const nx = g.path[g.pi + 1]; if (q.k === 'claw' && nx && Y0() && (g.mt = (g.mt || 0) + dt) < 3 && wallAhead(e, nx, 7)) { const a = atan2(nx.x - e.x, nx.z - e.z), u = e.x + sin(a) * .5, v = e.z + cos(a) * .5; if (g.stand(u, v) && !wallAhead(e, nx, RAD(e) + .5)) { const s = min(sp, 4.5) * dt; e.x += sin(a) * s; e.z += cos(a) * s; q.x = e.x; q.z = e.z; e.ph += s * e.T.stride; e.mvT = .8; face(e, nx.x, nx.z, dt); return; } } g.hold = XX.time + q.s; } if (g.hold != null) { const nx = g.path[g.pi + 1]; if (nx) face(e, nx.x, nx.z, dt); g.cw = (g.cw || 0) - dt; if (g.cw <= 0) { g.cw = .75; poke(e, 0, null); if (q.k === 'gate') { splash(e.x - 1.2, e.z, .7); } else { drops(e.x + sin(e.yaw) * e.r, g.y + e.h * .6, e.z + cos(e.yaw) * e.r, 7, 2.4, .6, [.5, .46, .4]); if (e.fortBig) { shake(e.x, e.z, .3); snd('boom', .5, e); } } } if (XX.time > g.hold) { g.hold = null; g.pi++; if (q.k === 'gate' && e.fortBig && nx && nx.k === 'dive' && Y0()) { g.lift = 1; tryq(() => FT().sluice(.6, .9)); snd('boom', 1.3, e); shake(e.x, e.z, .5); drops(e.x - 2, e.y + 1, e.z, 20, 7, 4, [.80, .92, .97], .1); const f = F.get('du'); if (f && !(f.down > 0)) F.say(f, '閘門被牠頂起來了！', '#ffd070'); } } return; } }
    if (q.k === 'hop') {      // 小隻的：抓著閘條翻過閘頂，再落回水裡
      if (g.hp !== g.pi) { g.hp = g.pi; const w = WY(q.x, q.z), top = tryq(() => FT().gate.y + L().sluice.hgt) || 5; vault(e, g, q.x, q.z, w - .3 * e.sc, clamp(top + 2.2, 4.5, 8)); g.v.y1 = w - .3 * e.sc; g.v.T = 1.25; return; } g.pi++; splash(e.x, e.z, 1); return;
    }
    if (q.k === 'over') { g.pi++; vault(e, g, q.x, q.z, null, null); return; }
    if (g.river) { const inW = g.y <= WY(e.x, e.z) - .2 && (ground(e.x, e.z, g.y) < WY(e.x, e.z) - .5); if (inW !== g.inW) { if (g.inW != null) splash(e.x, e.z, .6 + e.sc * .3); g.inW = inW; } e.burrowW = q.k === 'dive' ? 1 : 0; if (inW && (g.wk = (g.wk || 0) - dt) <= 0) { g.wk = .28; drops(e.x + sin(e.yaw) * e.r, WY(e.x, e.z), e.z + cos(e.yaw) * e.r, 3, 1.8, e.r * .7, [.84, .94, .98], .06); if (rnd() < .3) fx('ring', { x: e.x, z: e.z, y: WY(e.x, e.z) + .04, r: 1.8 * e.sc, element: 'water', dur: .9, a: .35 }); } }
    if (q.k === 'dive') {      // 大妖：把閘門頂起來，從底下擠過去；沒有版面檔時大家都這樣過
      const k = clamp(1 - d / 9, 0, 1); g.fy = g.y = WY(e.x, e.z) - (.3 + sin(k * PI) * 1.9) * e.sc; e.gx = e.x; e.gz = e.z; const s = min(d, sp * dt); e.x += (q.x - e.x) / (d || 1) * s; e.z += (q.z - e.z) / (d || 1) * s; e.gx = e.x; e.gz = e.z; e.mvT = 1; e.ph += s * e.T.stride; face(e, q.x, q.z, dt); if (d < .5) { g.fy = null; g.pi++; splash(e.x, e.z, 1); if (g.lift) { g.lift = 0; tryq(() => FT().sluice(1, .9)); snd('boom', .9, e); } } return;
    }
    if (q.k === 'climb' && d < 6.5) { face(e, q.x, q.z, dt); if (g.cl == null) g.cl = XX.time + among(.5, 1.3); if (XX.time > g.cl) { g.cl = null; g.pi++; vault(e, g, q.x, q.z, null, null); } else e.mvT = .3; return; }      // 游到駁岸底下，蓄一下，連水帶身竄上來
    if (d < .9) { g.pi++; g.stuck = 0; g.bd = null; } else { step(e, g, q.x, q.z, sp, dt); if (g.bp !== g.pi || g.bd == null || d < g.bd - .35) { g.bp = g.pi; g.bd = d; g.bt = 0; } else if ((g.bt += dt) > 1.8) { g.bt = 0; g.bd = null; g.stuck = 9; } }
    if (g.stuck > 1.4) { g.stuck = 0; vault(e, g, q.x, q.z, null, null); g.pi++; }
    if (!e.boss && !swim && g.pi > 1) notice(g, e); return;
  }
  g.inW = g.river && g.y <= WY(e.x, e.z) - .2;      // 上了岸就不算在水裡（自動模式看這個挑對手）
  // 混戰：挑一個離得近的守軍；玩家靠近、或打過牠，就轉過去
  if (notice(g, e)) return;
  if ((g.rt -= dt) <= 0 || !alive(g.tgt) && g.tgt !== P) { g.rt = 1.6 + rnd(); g.tgt = target(e); } const f = g.tgt; if (!f) { const Y = L(), c = S_(e.z) === 's' ? Y.yard : Y.drill; if (hypot(c.x - e.x, c.z - e.z) > 5) { if (!step(e, g, c.x, c.z, e.T.speed * .6, dt) && g.stuck > 1.2) { g.stuck = 0; vault(e, g, c.x, c.z); } } return; }
  const d = hypot(f.x - e.x, f.z - e.z), rc = (e.T.reach || 1.8) * e.sc * .9, up = abs((f.y || 0) - g.y) > 3; g.cd -= dt;
  if (g.cd <= 0 && !up) { const a = choose(e, d); if (a >= 0) { g.cd = (e.boss ? 1.9 : 2.1) + rnd() * 1.4; g.hitDone = false; const near = hypot(P.x - e.x, P.z - e.z) < (e.boss ? 26 : 5) && !PL.dead && (PL.hp > PL.hpMax * .5 || XX.time - (R.lastP || -99) < 14);      // 沒出手又受了傷的人：不再被掃到
      if (near) N.attack(e, a, false, f); else poke(e, a, f); return; } }
  if (up && d < 12) { if ((g.jt = (g.jt || 0) - dt) <= 0) { g.jt = 5 + rnd() * 3; if (rnd() < .5 && !e.boss) vault(e, g, f.x + among(-1.6, 1.6), f.z + among(-1.6, 1.6), f.y); else g.tgt = null; } return; }
  if (d > rc) { const go = step(e, g, f.x, f.z, e.T.speed * .85, dt); if (g.bf !== f || d < g.fd - .3) { g.bf = f; g.fd = d; g.ft = 0; } else g.ft += dt; if (!go && g.stuck > .9 || g.ft > 2.6) { g.ft = 0; g.fd = 1e9; g.stuck = 0; const k = max(0, 1 - (rc + .5) / d); vault(e, g, lerp(e.x, f.x, k), lerp(e.z, f.z, k), null); } } else face(e, f.x, f.z, dt);
}
const nAgg = () => { let n = 0; for (const o of R.mobs) if (o.alive && o.aggro) n++; return n; };
/** 玩家靠近才盯上。沒出手的人（路過、掛著的）牠們多半不理，去打守軍 */
function notice(g, e) {
  if (PL.dead || PL.stealth || e.noAggroT > 0 || g.tauntT > XX.time || XX.time < R.spare) return false; const d = hypot(P.x - e.x, P.z - e.z), dy = abs(P.y - g.y), hit = XX.time - (e.pHit || -99) < 3; if (dy > 4 || P.fly) return false;
  const mix = XX.time - (R.lastP || -99) < 14; if (hit && d < 40 || (mix ? d < (e.boss ? 9 : 6.5) : d < 2.4 && PL.hp > PL.hpMax * .5) && nAgg() < CFG.aggro[R.wave - 1 | 0]) { g.calmT = 0; ES.aggro(e); return e.aggro; } return false;
}
function target(e) { let b = null, bs = 1e9; for (const f of F.list) { if (!alive(f) || f.jp) continue; let s = hypot(f.x - e.x, f.z - e.z) + abs(f.y - e.y) * 3 + (f.eng | 0) * 2.2 + rnd() * 3 - (f.rank === 2 && !f.m.rng ? 5 : 0); if (s > 34) continue; if (Y0() && between(e, f)) s += 14; if (s < bs) { bs = s; b = f; } } if (b) b.eng = (b.eng | 0) + 1; return b; }
function choose(e, d) { const A = e.T.attacks, tm = XX.time; let b = -1, tot = 0; for (let i = 0; i < A.length; i++) { const a = A[i]; if (a.shape === 'shot' || a.shape === 'self' || a.shape === 'summon' || a.shape === 'vines' || tm < e.cds[i] || a.ph && e.phase < a.ph || d < a.min || d > a.max * e.sc + .4 || !(a.w8 > 0)) continue; tot += a.w8; if (rnd() * tot < a.w8) b = i; } return b; }
/** 對守軍出手、玩家又不在旁邊：只做動作，不畫地上的預警 */
function poke(e, i, f) { const a = e.T.attacks[i]; e.cds[i] = XX.time + a.cd * .8; e.cur = a; e.state = 'windup'; e.stT = 0; e.windDur = a.wind; e.actDur = a.act || .2; e.recDur = a.rec || .5; const yaw = f ? atan2(f.x - e.x, f.z - e.z) : e.yaw; e.ayaw = yaw; e.sx = e.ax = e.x; e.sz = e.az = e.z; if (f && (a.shape === 'leap' || a.shape === 'dash' || a.at === 'player')) { const d = hypot(f.x - e.x, f.z - e.z), k = a.at === 'player' ? 1 : max(0, 1 - (e.r + .6) / max(d, .1)); e.ax = lerp(e.x, f.x, k); e.az = lerp(e.z, f.z, k); if (a.shape === 'leap' && !e.T.guest.stand(e.ax, e.az)) { e.ax = e.x; e.az = e.z; } } }
/** 妖打中守軍的那一下 */
function mobTick(e, dt) {
  const g = e.T.guest, a = e.cur; if (e.state !== 'strike') { g.hitDone = false; } else if (!g.hitDone && a) { g.hitDone = true; bigFx(e, a); const s = e.sc, rr = a.shape === 'cone' || a.at === 'self' ? (a.r || 2.5) * s : a.at === 'player' || a.shape === 'leap' ? (a.r || 2) * s : e.r + 1.6, cx = a.shape === 'cone' || a.at === 'self' ? e.x : e.ax, cz = a.shape === 'cone' || a.at === 'self' ? e.z : e.az; let n = 0; if (!e.aggro || e.boss) for (const f of F.list) { if (!alive(f) || f.jp || abs(f.y - e.y) > 3.5 || n > (e.boss ? 4 : 0)) continue; if (hypot(f.x - cx, f.z - cz) < rr + .4 || f === g.tgt && hypot(f.x - e.x, f.z - e.z) < (e.T.reach || 2) * s + 1.2) { n++; hurtMan(f, e, e.boss ? .34 : .2); } } }
  if (a && a.dig) { const to = e.state === 'windup' ? clamp(e.stT / (e.windDur || 1) * 1.6 - .3, 0, 1) : e.state === 'strike' ? 1 - clamp(e.stT / (e.actDur || .5) * 1.8 - .8, 0, 1) : 0; e.burrow = to; if (to > .15) drops(e.x, e.y, e.z, 3, 3.4, 1.4, [.42, .36, .28], .1); } else if (e.fortBig) e.burrow = max(0, (e.burrow || 0) - dt * 4);
  if (e.gx != null && (e.x !== e.gx || e.z !== e.gz) && !g.v && g.fy == null && e.state !== 'strike' && e.state !== 'windup' && !g.stand(e.x, e.z)) { e.x = e.gx; e.z = e.gz; }      // 被同伴擠、被打退到石階側面裡：退回剛才站得住的地方
  if (e.fortBig) { if (e.invuln && e.state !== 'phase') e.invuln = 0; /* 吼到一半被引開：不可以一直打不動 */ if (e.phase < g.ph) e.phase = g.ph; g.ph = e.phase; e.cx = e.x; e.cz = e.z; }      // 首領的「場地」跟著牠走：不然中心還在上游出現的地方，一盯上玩家就算離場、階段重來、又無敵吼一次
  if (e.fortBig && e.type === 'fort_zhuyan' && XX.qzBeasts && XX.qzBeasts.rock) tryq(() => XX.qzBeasts.rock.tick(e, dt));
  // 盯著玩家的：玩家走遠、上了牆、或高手接手，就放開
  { if (g.atk0 == null) g.atk0 = e.atk; e.atk = PL.hp < PL.hpMax * .62 && XX.time - (R.lastP || -99) > 14 ? g.atk0 * .3 : g.atk0; }      // 沒出手又受了傷的人：收不回來的那一下、滾過來的石頭也打輕
  if (e.aggro) { const d = hypot(P.x - e.x, P.z - e.z), bad = PL.dead || P.fly || d > (e.boss ? 34 : 24) || abs(P.y - e.y) > 5; if (PL.hp < PL.hpMax * .5 && XX.time - (R.lastP || -99) > 14) { calm(e, 6); return; }      /* 只看不打的人受了傷：放過他 */ g.calmT = bad ? g.calmT + dt : 0; g.agT = (g.agT || 0) + dt; if (g.calmT > 1.6 || (e.boss && g.agT > 11 && rnd() < dt * .25 || !e.boss && g.agT > 9 && XX.time - (e.pHit || -99) > 5)) calm(e, e.boss ? 5 : 3.5); } else g.agT = 0;
}
function calm(e, sec) { if (!e.aggro) return; if (e.state === 'windup' || e.state === 'strike') { if (e.state === 'strike') return; N.cancel(e); } e.aggro = false; e.state = 'idle'; e.stT = 0; const g = e.T.guest; g.tauntT = XX.time + (sec || 3); if (g.pi > 3 || !g.river) { g.mode = 'fight'; g.pi = 1e3; } g.y = e.y; g.agT = 0; g.calmT = 0; }
function bigFx(e, a) {
  if (!e.fortBig) return; const s = e.sc, id = a.id, y = e.y, f = sin(e.ayaw), c = cos(e.ayaw);
  if (id === 'jet') { const A = e.phase > 2 ? [0, -.5, .5, -1, 1] : e.phase > 1 ? [0, -.5, .5] : [0]; for (const o of A) { const u = sin(e.ayaw + o), v = cos(e.ayaw + o); fx('beam', { x0: e.x + u * 2.6, y0: y + 1.6, z0: e.z + v * 2.6, x1: e.x + u * 9 * s, y1: y + .8, z1: e.z + v * 9 * s, w: 2.2, style: 4, element: 'water', dur: .6, a: 1.2 }); for (let i = 1; i < 6; i++) drops(e.x + u * i * 3, y, e.z + v * i * 3, 6, 5, 1, [.8, .93, 1], .1); } snd('splash', 1.4, e); }
  else if (id === 'tide') { for (let i = 0; i < 3; i++) later(i * .22, () => fx('ring', { x: e.x, z: e.z, y: y + .1, r: 5.2 * s * (.5 + i * .3), element: 'water', dur: .7, a: .9 })); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; drops(e.x + sin(t) * 6, y, e.z + cos(t) * 6, 5, 7, 1, [.8, .93, 1], .11); } snd('splash', 1.5, e); }
  else if (id === 'stomp' || id === 'groundSlam' || id === 'leap') { burst(e.x, y + .4, e.z, 4.5, id === 'stomp' ? 'earth' : 'fire', 1); fx('ring', { x: e.x, z: e.z, y: y + .1, r: (a.r || 3) * s, element: id === 'stomp' ? 'earth' : 'fire', dur: .6, a: 1.1 }); drops(e.x, y, e.z, 22, 7, 3, [.5, .45, .38], .12); snd('boom', 1.1, e); }
  else if (id === 'roar') { snd('roar', 1.2, e); for (let i = 0; i < 3; i++) later(i * .16, () => fx('ring', { x: e.x, z: e.z, y: y + 1.4, r: 9 + i * 2, element: 'fire', dur: .6, a: .6 })); }
  else if (id === 'miasma') { snd('splash', .6, e); fx('pillar', { x: e.ax, z: e.az, y, r: 1.8, h: 5, style: 3, element: 'poison_yin', dur: 1.2, a: .7 }); }
  else if (id === 'under') { drops(e.x, y, e.z, 26, 8, 2, [.42, .36, .28], .14); snd('boom', 1, e); }
  else if (id === 'shunt' || id === 'coil') { for (let i = 1; i < 6; i++) drops(e.x + f * i * 2.4, y, e.z + c * i * 2.4, 5, 4, 1, [.5, .45, .38], .1); snd('boom', .6, e); }
}
function leave(g, e, dt) { g.out += dt; e.bornT = XX.time - ES.tune.spawnT * max(.02, 1 - g.out / 1.2); if (g.out > 1.2) { try { ES.remove(e); } catch (er) { e.alive = false; } } }

// =====================================================================================================
// 6. 放怪
// =====================================================================================================
function spawn(key, big) {
  const m = big ? null : MOBS[key], type = big ? key : m[0], T0 = ES.types[type], riv = big ? !!T0.swim : !!m[3], bank = R.nb = R.nb === 's' ? 'n' : 's', side = big ? S_(P.z) : rnd() < .25 ? S_(P.z) : bank, path = riv ? river(big, side) : foot(big, side), p0 = path[0], p = max(1, R.p + (big ? .6 : among(-.6, .3)));
  const e = ES.spawn(type, p0.x, p0.z, { p, rank: 1, prefix: false, scale: (big ? T0.scale : m[2] * among(.93, 1.08)) / .94, yaw: atan2(path[1].x - p0.x, path[1].z - p0.z) }); if (!e) return null; const T = Object.create(T0), g = mkGuest(e, T, riv); T.guest = g; if (riv) T.swim = true; T.aggro = 0; e.T = T;
  g.y = riv ? max(WY(p0.x, p0.z) - .3 * e.sc, -1e3) : (q => q > -1e4 ? q : e.y)(GY(p0.x, p0.z, 1e4)); e.y = g.y; g.path = path; g.pi = 1; e.gx = e.x; e.gz = e.z;
  const s = ES.stats(T0, p, false); e.hpMax = e.hp = max(1, round(s.hp * (big ? CFG.bossHp : CFG.hp) * (big ? T0.hp : 1))); e.ref = max(1, s.hp / (T0.hp || 1)); e.atk = +(s.atk * (big ? CFG.bossAtk : CFG.atk)).toFixed(1); e.def = round(s.def); e.mdef = round(s.mdef); e.exp = round((s.exp || 0) * (big ? 5 : .5)); e.stones = round((s.stones || 0) * (big ? 3 : .3));
  Object.assign(e, { solo: true, fort: 1, intrude: 1, noDrop: true, noJoin: true, leash: 1e4, giveUp: 60, cmf: big ? T0.cmf : m[4], name: big ? T0.name : m[1], title: big ? T0.title : '', rankName: '', prefix: null, pd: 0, elite: false, side: rnd() < .5 ? 1 : -1 });
  if (big) { Object.assign(e, { fortBig: 1, boss: true, noKb: true, ccImmune: true, elite: true, sa: 3, engaged: true, phase: 1, arenaR: 0 }); R.boss = e; XX.emit('bossStart', e); }
  R.mobs.push(e); R.tot += e.hpMax / e.ref; if (riv) splash(p0.x, p0.z, big ? 2 : .8); else drops(p0.x, g.y, p0.z, 8, 3, 1, [.5, .46, .38]); return e;
}

// =====================================================================================================
// 7. 守軍：傷害、受傷、招式
// =====================================================================================================
/** 守軍打妖。不走玩家的 damageEnemy（那會牽動吸血、內力、任務與手把震動），只扣血、跳字、閃一下；k＝基準血量的幾倍 */
function hurt(e, k, o) {
  if (!R || !e || !e.alive || e.hp <= 0 || e.invuln > 0) return false; o = o || {}; const g = e.T.guest; if (g.river && g.mode === 'path' && g.pi < 6 && !e.boss) k *= .5; const n = max(1, round(e.ref * k * R.pow * among(.85, 1.15)))      /* 泡在水裡的不好打 */, y = e.y + e.h * .55; e.hp -= n; if (XX.time - (e.flT || 0) > (e.boss ? 1.5 : o.big ? .3 : .6)) { e.flT = e.hitT = XX.time; e.hitEl = o.el || 'physical'; }      // 圍著打的人多，別讓牠一直閃白
  R.dd += n / e.ref;
  if (hypot(e.x - P.x, e.z - P.z) < 34 && (k > .15 || rnd() < .22)) ui('floatText', e.x + among(-.5, .5), e.y + e.h + .3, e.z, String(n), '#d8cfae', o.big ? 1.05 : .72); if (seenFx(e.x, e.z)) tryq(() => X.hitFlash(e.x + among(-.3, .3), y, e.z + among(-.3, .3), o.el || 'physical', o.big ? 1.1 : .6));
  if (o.kb && !e.noKb && o.f) { const dx = e.x - o.f.x, dz = e.z - o.f.z, l = hypot(dx, dz) || 1; e.kvx = (e.kvx || 0) + dx / l * o.kb; e.kvz = (e.kvz || 0) + dz / l * o.kb; }
  const ps = e.passive; e.passive = true; try { e.onHit(n, { element: o.el || 'physical', dot: false, kb: 0 }); } catch (er) { XX.logErr('fort.onHit', er); } e.passive = ps;
  if (e.hp <= 0) { const mine = e.pd >= e.hpMax * (e.boss ? .12 : .2); tryq(() => C.killEnemy(e, { noCredit: !mine })); } return true;
}
function hurtMan(f, e, k) {
  f.hitT = XX.time; f.hpF -= k * (f.rank === 2 ? .55 : f.beast ? .7 : 1) * (R.long ? .5 : 1); if (seenFx(f.x, f.z)) { drops(f.x, f.y + 1, f.z, 4, 2.4, .3, [1, .85, .6], .04); if (rnd() < .4) snd('ring', .5, f); } if (f.hpF > 0) { if (f.state === 'idle' || f.state === 'guard') { f.blockT = .35; } if (e.boss && !f.jp && rnd() < .7) back(f, e, 4.5); return; }
  f.down = f.rank === 2 ? 6 : 8; f.hpF = 0; f.act = null; f.state = 'idle'; f.cur = null; if (f.m && hypot(f.x - P.x, f.z - P.z) < 30) F.say(f, pick(['咳……不礙事。', '等我喘口氣。', '還站得起來。']));
}
function back(f, e, r) { const a = atan2(f.x - e.x, f.z - e.z) + among(-.5, .5), x = f.x + sin(a) * r, z = f.z + cos(a) * r, y = GY(x, z, f.y + 1.5); if (y > -1e4 && abs(y - f.y) < 2 && y > WY(x, z) + 1 && !(XX.solid && XX.solid.blocked(x, z, y + .3, .35))) F.jump(f, x, z, y, .4); }
const foes = (x, z, r, y) => { const o = []; for (const e of R.mobs) if (e.alive && hypot(e.x - x, e.z - z) < r + e.r * .7 && (y == null || abs(e.y - y) < 5)) o.push(e); return o; };
function aoe(x, z, r, k, o, y) { const A = foes(x, z, r, y); for (const e of A) hurt(e, k, o); return A.length; }
let shAll = -9; const shout = f => { if (f.m && f.shT < XX.time && (XX.time > shAll || shAll > XX.time + 5) && hypot(f.x - P.x, f.z - P.z) < 38) { shAll = XX.time + 2.4; /* 一次一位喊，字才不會疊在一起 */ f.shT = XX.time + 16 + rnd() * 12; F.say(f, pick(f.m.shout), '#ffe08a'); } };
const act = (f, anim, w, a, r, hit) => { f.act = { hit, done: false }; f.cur = { anim }; f.state = 'windup'; f.stT = 0; f.windDur = w; f.actDur = a; f.recDur = r; };
const mid = e => e.y + e.h * .5 + (e.air || 0);
/** 飛劍、弩矢：從 a 飛到妖身上，到的那一刻才算傷害 */
function shoot(a, e, o) {
  const d = hypot(e.x - a.x, e.z - a.z), T = clamp(d / (o.v || 42), .12, 1.1), arc = (o.arc || 0) * d, n = { x: 0, y: 0, z: 0 }, at = k => { n.x = lerp(a.x, e.x, k); n.z = lerp(a.z, e.z, k); n.y = lerp(a.y, mid(e), k) + sin(k * PI) * arc; return n; };
  if (o.wait) return later(o.wait, () => { o.wait = 0; if (e.alive) shoot(typeof o.from === 'function' ? o.from() : a, e, o); });
  if (seenFx(a.x, a.z) || seenFx(e.x, e.z)) tryq(() => X.blade({ x: a.x, y: a.y, z: a.z, dx: e.x - a.x, dy: mid(e) - a.y, dz: e.z - a.z, r: o.r || 1, element: o.el || 'metal', dur: T, a: o.a || 1.1, hdr: o.hdr || 1.7, upd(p, t) { const k = min(1, t / T); at(k); p.x = n.x; p.y = n.y; p.z = n.z; const x = n.x, y = n.y, z = n.z; at(min(1, k + .04)); p.dx = n.x - x || .001; p.dy = n.y - y; p.dz = n.z - z || .001; } }));
  if (o.trail !== 0) fx('beam', { x0: a.x, y0: a.y, z0: a.z, x1: e.x, y1: mid(e), z1: e.z, w: o.w || .22, element: o.el || 'metal', dur: T + .16, sweep: .8, a: .55 });
  later(T, () => { if (o.hit) o.hit(e); else hurt(e, o.k, { el: o.el, f: a, kb: o.kb || 0, big: o.big }); });
}
const SIG = {      // 每位高手：普通一下 a、絕招 s（cd 秒）
  pei: { reach: 3.2, cd: 10, a(f, e) { act(f, rnd() < .5 ? 'thrust' : 'spin', .3, .18, .35, () => { fx('arc', { x: f.x, y: f.y + 1.1, z: f.z, yaw: f.yaw, r: 3.4, angle: 120, element: 'fire', dur: .3, a: .8 }); hurt(e, .1, { el: 'physical', f, kb: 2 }); }); },
    s(f, e) { shout(f); act(f, 'thrust', .55, .3, .5, () => { const a = atan2(e.x - f.x, e.z - f.z), u = sin(a), v = cos(a), D = 13, x0 = f.x, z0 = f.z; fx('beam', { x0, y0: f.y + 1.2, z0, x1: x0 + u * D, y1: f.y + 1.2, z1: z0 + v * D, w: 2.1, style: 4, element: 'fire', dur: .5, a: 1.25 }); for (let i = 0; i < 4; i++) fx('arc', { x: x0 + u * i * 3, y: f.y + 1.1, z: z0 + v * i * 3, yaw: a, r: 2.6 + i * .3, angle: 150, element: 'fire', dur: .35, delay: i * .05, a: .7 }); for (const o of R.mobs) { if (!o.alive || abs(o.y - f.y) > 5) continue; const dx = o.x - x0, dz = o.z - z0, t = dx * u + dz * v; if (t > -1 && t < D + o.r && abs(dx * v - dz * u) < 1.5 + o.r) hurt(o, .52, { el: 'fire', f, kb: 6, big: 1 }); } const k = min(max(0, hypot(e.x - x0, e.z - z0) - e.r - 1.2), 9), x = x0 + u * k, z = z0 + v * k, y = GY(x, z, f.y + 1.5); if (y > WY(x, z) + 1 && abs(y - f.y) < 1.5) F.jump(f, x, z, y, .22); snd('boom', .6, f); shake(f.x, f.z, .2); }); } },
  du: { reach: 2.8, cd: 11, a(f, e) { act(f, 'slash', .26, .16, .3, () => { fx('arc', { x: f.x, y: f.y + 1.2, z: f.z, yaw: f.yaw, r: 2.6, angle: 100, element: 'earth', dur: .26, a: .8 }); hurt(e, .105, { el: 'earth', f, kb: 3 }); snd('ring', .6, f); }); },
    s(f, e) { shout(f); act(f, 'slash', .2, .1, .2, () => { const jx = e.x - sin(f.yaw) * (e.r + 1), jz = e.z - cos(f.yaw) * (e.r + 1), jy = GY(jx, jz, e.y + 1.5), go = jy > WY(jx, jz) + 1 && abs(jy - e.y) < 2 && !(XX.solid && XX.solid.blocked(jx, jz, jy + .3, .35)); F.jump(f, go ? jx : f.x, go ? jz : f.z, go ? jy : f.y, .75); f.jp && (f.jp.h = 5.5); later(.75, () => { const x = f.x, z = f.z; burst(x, f.y + .5, z, 4.4, 'earth', 1); fx('ring', { x, z, y: f.y + .1, r: 5.6, element: 'earth', dur: .6, a: 1.2 }); fx('ring', { x, z, y: f.y + .1, r: 3.4, element: 'fire', dur: .45, a: .8 }); drops(x, f.y, z, 18, 7, 2, [.52, .46, .38], .12); if (R) aoe(x, z, 5.4, .55, { el: 'earth', f, kb: 7, big: 1 }, f.y); snd('boom', 1, f); shake(x, z, .4); }); }); } },
  wen: { reach: 16, cd: 13, a(f, e) { act(f, 'cast', .3, .15, .4, () => { for (let i = 0; i < 2; i++) shoot({ x: f.x, y: f.y + 1.5, z: f.z }, e, { el: 'wood', k: .05, v: 30, r: .8, arc: .06 * (i ? 1 : -1), wait: i * .12, from: () => ({ x: f.x, y: f.y + 1.5, z: f.z }) }); }); },
    s(f) { shout(f); act(f, 'cast', .5, .3, .5, () => { fx('lotus', { x: f.x, y: f.y + .08, z: f.z, r: 2.4, element: 'wood', dur: 2, a: 1 }); fx('ring', { x: f.x, z: f.z, y: f.y + .1, r: 13, element: 'wood', dur: 1.1, a: .9 }); let n = 0; for (const o of F.list) if (hypot(o.x - f.x, o.z - f.z) < 26 && (o.down > 0 || o.hpF < .7) && n < 5) { n++; o.hpF = min(1, o.hpF + .5); if (o.down > 0) o.down = min(o.down, .6); fx('pillar', { x: o.x, y: o.y, z: o.z, r: .8, h: 3, style: 1, element: 'wood', dur: 1.1, a: .8 }); F.spark(o, [.6, 1, .7], 5, .6, .9); } if (hypot(P.x - f.x, P.z - f.z) < 22 && PL.hp < PL.hpMax && !PL.dead) { tryq(() => C.healPlayer(PL.hpMax * .12)); fx('pillar', { follow: P, x: P.x, y: P.y, z: P.z, r: .8, h: 2.6, style: 1, element: 'wood', dur: 1, a: .8 }); } }); } },
  liu: { reach: 20, cd: 9, a(f, e) { act(f, 'cast', .26, .15, .3, () => shoot({ x: f.x, y: f.y + 1.8, z: f.z }, e, { el: 'water', k: .1, v: 46, r: 1, arc: .05 })); },
    s(f) { shout(f); act(f, 'cast', .7, .35, .5, () => { const A = foes(f.x, f.z, 26); if (!A.length) return; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, o = { x: f.x + sin(a) * 1.7, y: f.y + 2.4 + .5 * sin(a * 2), z: f.z + cos(a) * 1.7 }; shoot(o, A[i % A.length], { el: 'water', k: .2, v: 50, r: 1.25, arc: .13 * (i % 2 ? 1 : .4), wait: i * .11, from: () => o, big: i > 4 }); } snd('ring', 1, f); }); F.orbit(f, 1.5, 7); } },
  lu: { reach: 3.6, cd: 10, a(f, e) { act(f, 'spin', .4, .22, .45, () => { fx('arc', { x: f.x, y: f.y + 1, z: f.z, yaw: f.yaw, r: 3.8, angle: 200, element: 'earth', dur: .36, a: .9 }); for (const o of foes(f.x, f.z, 3.6, f.y)) hurt(o, .085, { el: 'physical', f, kb: 4 }); snd('ring', .5, f); }); },
    s(f, e) { shout(f); act(f, 'throw', .6, .3, .6, () => { const a = { x: f.x, y: f.y + 1.6, z: f.z }; for (let i = 0; i < 3; i++) fx('beam', { x0: a.x, y0: a.y + i * .05, z0: a.z, x1: e.x, y1: mid(e), z1: e.z, w: .2, style: 2, element: 'metal', dur: .8, sweep: .4, a: .9 }); shoot(a, e, { el: 'earth', v: 26, r: 2.4, arc: .16, a: 1.3, trail: 0, hit: o => { hurt(o, .62, { el: 'earth', f, big: 1 }); burst(o.x, mid(o), o.z, 3, 'earth', .9); aoe(o.x, o.z, 3.4, .2, { el: 'earth', f }, o.y); snd('boom', .9, o); shake(o.x, o.z, .3); if (!o.noKb && o.alive) { const d = hypot(f.x - o.x, f.z - o.z) || 1, q = min(9, d); o.kvx = (o.kvx || 0) + (f.x - o.x) / d * q; o.kvz = (o.kvz || 0) + (f.z - o.z) / d * q; } } }); }); } },
  gu: { reach: 30, cd: 13, a(f, e) { act(f, 'cast', .4, .2, .5, () => { for (let i = 0; i < 2; i++) shoot({ x: f.x + (i ? 1 : -1), y: f.y + 2.6, z: f.z }, e, { el: 'ice', k: .07, v: 40, r: 1.5, arc: .08, wait: i * .1, from: () => ({ x: f.x + (i ? 1 : -1), y: f.y + 2.6, z: f.z }) }); }); },
    s(f, e) { shout(f); act(f, 'cast', 1, .5, .7, () => { const x = e.x, z = e.z, y = e.y, T = .5, H = 26; fx('circle', { x, z, y, r: 6.5, element: 'ice', dur: 1.3, a: .8, sides: 8 }); fx('pillar', { x, z, y, r: 2, h: 30, style: 0, element: 'ice', dur: 1.2, a: .5 }); tryq(() => X.blade({ x, y: y + H, z, dx: .001, dy: -1, dz: .001, r: 11, element: 'ice', dur: 1.7, a: .72, hdr: .95, upd(p, t) { const k = min(1, t / T); p.y = y + 7.4 + (H - 7.4) * (1 - k * k); } })); later(T, () => { burst(x, y + .6, z, 6.5, 'ice', 1.2); fx('ring', { x, z, y: y + .1, r: 9.5, element: 'ice', dur: .8, a: 1.2 }); drops(x, y, z, 26, 8, 3, [.75, .86, 1], .1); if (R) aoe(x, z, 6.6, .72, { el: 'ice', f: { x, z }, kb: 6, big: 1 }); snd('boom', 1.2, e); snd('ring', 1.2, e); shake(x, z, .5); }); }); } },
  he: { reach: 22, cd: 11, a(f, e) { act(f, 'cast', .35, .2, .5, () => { shoot({ x: f.x, y: f.y + 1.5, z: f.z }, e, { el: 'wood', k: .07, v: 26, r: .7, arc: .1 }); }); },
    s(f, e) { shout(f); snd('flute', 1, f); act(f, 'cast', .7, .4, .5, () => { fx('ring', { x: f.x, z: f.z, y: f.y + 1.2, r: 8, element: 'wood', dur: .9, a: .7 }); for (const o of foes(e.x, e.z, 7).slice(0, 5)) { fx('circle', { x: o.x, z: o.z, y: o.y, r: 1.4 + o.r, element: 'wood', dur: 2.2, a: .8, petals: 5 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; fx('beam', { x0: o.x + sin(a) * (o.r + .8), y0: o.y, z0: o.z + cos(a) * (o.r + .8), x1: o.x, y1: o.y + o.h * .8, z1: o.z, w: .4, element: 'wood', dur: 1.1, sweep: .5, a: .9 }); } tryq(() => C.applyStatus(o, 'root', 1)); hurt(o, .28, { el: 'wood', f, big: 1 }); } for (const b of F.list) if (b.beast && alive(b) && !b.jp) { b.tgtF = e; b.cd = 0; } }); } },
  xie: { reach: 26, cd: 10, a(f, e) { act(f, 'cast', .35, .18, .45, () => { fx('beam', { x0: f.x, y0: f.y + 1.6, z0: f.z, x1: e.x, y1: mid(e), z1: e.z, w: .9, style: 1, element: 'lightning', dur: .25, a: 1 }); hurt(e, .1, { el: 'lightning', f }); }); },
    s(f, e) { shout(f); act(f, 'cast', .8, .5, .6, () => { const x = e.x, z = e.z, y = e.y; fx('circle', { x, z, y, r: 6, element: 'lightning', dur: 2.3, a: 1, sides: 5, petals: 5 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, u = x + sin(a) * 5.4, v = z + cos(a) * 5.4; fx('pillar', { x: u, z: v, y, r: .22, h: 3.2, element: 'lilac', dur: 2.2, a: .9 }); } for (let i = 0; i < 6; i++) later(.35 + i * .24, () => { const A = foes(x, z, 6.4), o = A.length ? pick(A) : null, u = o ? o.x : x + among(-4, 4), v = o ? o.z : z + among(-4, 4), h = o ? o.y : y; if (seenFx(u, v)) { fx('beam', { x0: u + among(-2, 2), y0: h + 24, z0: v + among(-2, 2), x1: u, y1: h, z1: v, w: 2.6, style: 1, element: 'lightning', dur: .32, a: 1.25 }); fx('glow', { x: u, y: h + .6, z: v, r: 2.4, style: 1, element: 'lightning', dur: .25, a: .8 }); } if (o) hurt(o, .3, { el: 'lightning', f, big: 1 }); snd('boom', .55, { x: u, z: v }); }); }); } },
  wei: { reach: 2.6, cd: 9, a(f, e) { act(f, 'slash', .16, .12, .4, () => { fx('arc', { x: f.x, y: f.y + 1.1, z: f.z, yaw: f.yaw, r: 2.7, angle: 70, element: 'metal', dur: .22, a: .9 }); hurt(e, .13, { el: 'metal', f }); }); },
    s(f) { shout(f); act(f, 'slash', .5, .2, .3, () => { const A = foes(f.x, f.z, 20).sort((a, b) => hypot(a.x - f.x, a.z - f.z) - hypot(b.x - f.x, b.z - f.z)).slice(0, 5); if (!A.length) return; const seq = []; for (let i = 0; i < 5; i++) seq.push(A[i % A.length]); let px = f.x, pz = f.z, py = f.y; f.busy = XX.time + 5 * .13 + .3; seq.forEach((o, i) => later(i * .13, () => { if (!R || !o.alive) return; const a = i * 2.4 + f.seed * 6, x = o.x + sin(a) * (o.r + 1.1), z = o.z + cos(a) * (o.r + 1.1); fx('beam', { x0: px, y0: py + 1.1, z0: pz, x1: x, y1: o.y + 1.1, z1: z, w: .5, element: 'metal', dur: .4, a: 1.2 }); fx('arc', { x: o.x, y: mid(o), z: o.z, yaw: a, r: 2.2 + o.r, angle: 200, tilt: among(-.6, .6), element: 'metal', dur: .3, a: 1.1 }); const y = GY(x, z, o.y + 1.5); if (y > -1e4 && y > WY(x, z) + 1 && abs(y - o.y) < 2.5 && !(XX.solid && XX.solid.blocked(x, z, y + .3, .3))) { f.x = x; f.z = z; f.y = y; } f.yaw = atan2(o.x - f.x, o.z - f.z); px = x; pz = z; py = o.y; hurt(o, .34, { el: 'metal', f, big: 1 }); snd('ring', .8, o); })); }); } }
};
// ---- 位置：妖潮時各守一處 ----
const STA = { pei: [1648, 159, 0], du: [1631, 160, 0], wen: [1651, 171, 0], liu: [1640, 150.4, 1], lu: [1659, 147.6, 0], gu: [1632, 88.4, 2], he: [1657, 105, 0], xie: [1660, 88.4, 2], wei: [1613, 104, 0] };
const staY = (q, Y) => q[2] === 1 ? Y.Y(Y.WS) : q[2] === 2 ? Y.Y(Y.T2) : Y.Y(Y.G);
/** 站位避開兵器架、貨堆：擋住就往外一圈一圈找空地 */
const openSta = q => { for (let k = 0; k < 24; k++) { const a = k * 2.4, d = k * .3, x = q.x + sin(a) * d, z = q.z + cos(a) * d, y = GY(x, z, q.y + .6); if (abs(y - q.y) < .5 && !(XX.solid && XX.solid.blocked(x, z, y + .3, .45))) return { x, z, y }; } return q; };
const station = (f, i) => { const q = station0(f, i); return f.gun || !L().src ? q : openSta(q); };
function station0(f, i) {
  const Y = L(), Q = Y.src; if (f.m) { const s = Q && Q.Y && STA[f.fk]; return s ? { x: s[0], z: s[1], y: staY(s, Q) } : { x: f.hx, z: f.hz, y: f.hy }; } if (f.beast) { const h = F.get('he'), s = station(h); return { x: s.x + f.beast.off[0], z: s.z + f.beast.off[1], y: s.y }; }
  if (f.gun && Q) return gunAt(f.gun); if (f.job === 'bow' || f.job === 'wall') return { x: f.x, z: f.z, y: f.y }; const c = f.bank === 's' ? Y.yard : Y.drill, k = f.bank === 's' ? 1 : -1, w = i % 5 - 2; return { x: c.x + (f.bank === 's' ? 6 : 0) + w * 4.2, z: c.z - k * (f.bank === 's' ? 7.5 : -5) + (i % 2) * 1.8 * k, y: c.y };
}
function manFoe(f) {
  let b = null, bs = 1e9, own = 0; const far = f.rank === 2 ? 60 : f.bowman ? 60 : 17; for (const e of R.mobs) if (e.alive && !e.T.guest.out && S_(e.z) === f.bank) own++;
  for (const e of R.mobs) { if (!e.alive || e.T.guest.out) continue; const g = e.T.guest, wet = g.river && g.mode === 'path' && g.pi < 6, rng = f.bowman || f.m && f.m.rng; if (wet && !rng || S_(e.z) !== f.bank && !(own === 0 && f.rank === 2 && R.wave > 2) && !rng) continue; if (f.m && hypot(e.x - f.sta.x, e.z - f.sta.z) > (f.fk === 'wen' ? 22 : rng ? 46 : 32)) continue; const d = hypot(e.x - f.x, e.z - f.z); if (d > far + (e.boss ? 9 : 0)) continue; let s = d + (e.tk | 0) * (e.boss ? 1 : 3) - (e.boss ? 7 : 0) - (e.aggro && f.rank === 2 ? 2 : 0) + abs(e.y - f.y) * (rng ? .4 : 1.5) + (!rng && Y0() && between(e, f) ? 12 : 0); if (s < bs) { bs = s; b = e; } } return b;
}
/** 每格：一位守軍（99-qz-fort-5-folk.js 的 F.war） */
function war(f, dt) {
  if (!f.wr) { f.wr = R.id; f.cd = 1 + rnd() * 1.5; f.sg = (f.m ? 3 + rnd() * 6 : 0); f.shT = 0; f.busy = 0; f.down = 0; f.hpF = 1; f.act = null; f.rt = 0; f.jcd = 0; f.sip = 0; f.head = 0; f.bowman = !!f.gun || f.job === 'bow' || f.who === 'fort:nu0' || f.who === 'fort:nu1'; f.sta = station(f, F.list.indexOf(f)); f.goT = rnd() * (f.m ? 1.2 : 3); f.path0 = f.path; }
  f.jcd -= dt; f.blockT = max(0, (f.blockT || 0) - dt); if (f.down > 0) { f.pose = 'kneel'; f.mv = 0; if ((f.down -= dt) <= 0) { f.hpF = .75; f.pose = 'guard'; } return; } if (f.busy > XX.time) { f.mv = 0; return; }
  if (R.st === 'end') { f.state = 'idle'; f.cur = null; f.act = null; f.mv = 0; f.pose = R.t < 5 && (f.idx = f.idx == null ? rnd() : f.idx) < .7 ? 'cheer' : 'guard'; return; }
  if (f.act) { const a = f.act; if (f.gun) f.mv = 0; if (f.state === 'windup' && f.stT >= f.windDur) { f.state = 'strike'; f.stT = 0; a.hit && a.hit(); } else if (f.state === 'strike' && f.stT >= f.actDur) { f.state = 'recover'; f.stT = 0; } else if (f.state === 'recover' && f.stT >= f.recDur) { f.state = 'idle'; f.cur = null; f.act = null; } if (f.tg && f.tg.alive && f.state === 'windup') F.face(f, f.tg.x, f.tg.z, dt, 9); return; }
  f.pose = f.bowman ? 'guard' : 'guard'; if ((f.goT -= dt) > 0 && R.st === 'alarm') { f.mv = 0; return; }
  if (f.beast) { petWar(f, dt); return; }
  if (f.gun && L().src) { const g = f.gun, s = f.sta = gunAt(g), d = hypot(s.x - f.x, s.z - f.z), up = abs(s.y - f.y); if (d > 7 || up > 1.4) { if (f.jcd <= 0) { f.jcd = 1.6; F.jump(f, s.x, s.z, s.y); } } else if (d > .18) F.walk(f, s.x, s.z, 2.4, dt); else f.mv = max(0, f.mv - dt * 8); const a = g.cy == null ? g.yaw : g.cy; F.face(f, f.x + sin(a), f.z + cos(a), dt, 7); return; }
  if ((f.rt -= dt) <= 0 || f.tg && !f.tg.alive) { f.rt = .7 + rnd() * .5; if (f.tg) f.tg.tk = max(0, (f.tg.tk | 0) - 1); f.tg = R.st === 'wave' ? manFoe(f) : null; if (f.tg) f.tg.tk = (f.tg.tk | 0) + 1; }
  const e = f.tg, s = f.sta; if (!e) { const d = hypot(s.x - f.x, s.z - f.z); if (d > 1 || abs(s.y - f.y) > 1.5) { if ((d > 7 || abs(s.y - f.y) > 1.2 || f.stk > .5) && f.jcd <= 0) { f.stk = 0; f.jcd = 1.6; F.jump(f, s.x, s.z, s.y); } else if (!F.walk(f, s.x, s.z, 4.6, dt)) f.stk = (f.stk || 0) + dt; } else { f.mv = max(0, f.mv - dt * 6); const q = f.bank === 's' ? 128 : 136; F.face(f, f.x + (f.job === 'gate' ? 0 : 6), q, dt, 3); } return; }
  const d = hypot(e.x - f.x, e.z - f.z), K = f.m && SIG[f.fk]; f.cd -= dt; if (f.m) f.sg -= dt; F.face(f, e.x, e.z, dt, 8);
  if (f.bowman) { f.mv = 0; if (f.cd <= 0) { f.cd = 2.6 + rnd() * 1.4; act(f, 'cast', .3, .12, .5, () => { if (!e.alive) return; snd('bow', .8, f); shoot({ x: f.x + sin(f.yaw) * .5, y: f.y + 1.35, z: f.z + cos(f.yaw) * .5 }, e, { el: 'metal', k: .05, v: 58, r: .55, arc: .03, w: .1 }); }); } return; }
  const reach = (K ? K.reach : 2.4) + e.r; if (d > reach || !(f.m && f.m.rng) && abs(e.y - f.y) > 2.4) {
    if (f.jcd <= 0 && (d > reach + 5 || abs(e.y - f.y) > 1.6 || f.stk > .35) && f.rank === 2) { const k = max(0, 1 - (f.m && f.m.rng ? reach * .75 : e.r + 1.7) / d), x = lerp(f.x, e.x, k), z = lerp(f.z, e.z, k), y = GY(x, z, max(hAt(x, z), e.y) + 1.2); f.stk = 0; f.jcd = 2; if (y > -1e4 && y > WY(x, z) + 1 && !(XX.solid && XX.solid.blocked(x, z, y + .3, .35))) { F.jump(f, x, z, y); return; } }
    if (!F.walk(f, e.x, e.z, f.rank === 2 ? 6.4 : 4.4, dt)) f.stk = (f.stk || 0) + dt; return;
  }
  f.mv = max(0, f.mv - dt * 8); if (K && f.sg <= 0 && (e.boss || R.wave > 1 || rnd() < dt * 1.5)) { f.sg = K.cd * among(.85, 1.25); f.cd = .5; K.s(f, e); return; } if (f.cd <= 0) { f.cd = K ? .75 + rnd() * .6 : 1.5 + rnd(); if (K) K.a(f, e); else act(f, f.who && /san1|zhen/.test(f.who) ? 'thrust' : 'slash', .3, .16, .4, () => { fx('arc', { x: f.x, y: f.y + 1.1, z: f.z, yaw: f.yaw, r: 2.2, angle: 90, element: 'metal', dur: .24, a: .55 }); hurt(e, .045, { f, kb: 1 }); }); }
}
function petWar(f, dt) {
  if (f.jcd <= 0 && !f.jp && (f.ck = (f.ck || 0) - dt) <= 0) { f.ck = .6; if (XX.solid && XX.solid.blocked(f.x, f.z, f.y + .4, .15)) { const q = openSta(f); f.jcd = 1; F.jump(f, q.x, q.z, q.y, .35); return; } }      // 被夾在石階邊、柱子裡：跳出來
  const e = f.tgtF && f.tgtF.alive && !(f.tgtF.T.guest.v || f.tgtF.y < WY(f.tgtF.x, f.tgtF.z) + .1) ? f.tgtF : (f.tgtF = null); f.cd -= dt; if (f.lk != null) { f.lk -= dt; if (f.lk <= 0) { f.lk = null; if (f.tgtF && f.tgtF.alive && R) { hurt(f.tgtF, .12, { el: 'physical', f, kb: 3 }); fx('arc', { x: f.x, y: f.y + .8, z: f.z, yaw: f.yaw, r: 2.4, angle: 90, element: f.fk === 'ji' ? 'ice' : 'physical', dur: .25, a: .8 }); } } return; }
  if (!e) { f.tgtF = R.st === 'wave' ? manFoe(f) : null; const s = f.sta; if (!f.tgtF && hypot(s.x - f.x, s.z - f.z) > 2) { if (!F.walk(f, s.x, s.z, 5, dt) && f.jcd <= 0) { f.jcd = 2; F.jump(f, s.x, s.z, s.y); } f.ph = (f.ph || 0) + dt * 14; } else f.mv = max(0, f.mv - dt * 5); return; }
  const d = hypot(e.x - f.x, e.z - f.z); F.face(f, e.x, e.z, dt, 9); if (d > e.r + 1.9) { if (d > 6 && f.jcd <= 0) { f.jcd = 2.6; const k = 1 - (e.r + 1.3) / d, x = lerp(f.x, e.x, k), z = lerp(f.z, e.z, k), y = GY(x, z, e.y + 1.2); if (abs(y - e.y) < 1.6 && y > WY(x, z) + 1 && !(XX.solid && XX.solid.blocked(x, z, y + .3, .35))) F.jump(f, x, z, y); f.lk = null; } else { F.walk(f, e.x, e.z, 6.5, dt); f.ph = (f.ph || 0) + dt * 18; } } else { f.mv = max(0, f.mv - dt * 6); if (f.cd <= 0) { f.cd = 1.3 + rnd() * .8; f.lk = .2; const x = f.x + sin(f.yaw) * .3, z = f.z + cos(f.yaw) * .3, y = GY(x, z, f.y + .5), o = abs(y - f.y) < .4 && !(XX.solid && XX.solid.blocked(x, z, y + .3, .4)); F.jump(f, o ? x : f.x, o ? z : f.z, o ? y : f.y, .3); } }
}
// ---- 床弩：望樓的大弩一根一根射，齊射時全部一起 ----
function bows(dt) {
  const Y = L(); if (!R.bw) R.bw = Y.bows.map(b => ({ b, t: 1 + rnd() * 5 })); R.vol = (R.vol == null ? 9 : R.vol) - dt; let vol = false; if (R.vol <= 0) { R.vol = 13 + rnd() * 5; const T = R.boss && R.boss.alive ? R.boss : null; if (T || R.wave > 1) { vol = true; const f = F.get('pei'); if (f && !(f.down > 0)) F.say(f, '放箭！', '#ffd070'); snd('drum', .7); } }
  // 先挑目標、弩身轉過去，準了才放；旁邊沒有弩手的弩，玩家看得清楚時不自己射
  const see = (b, k) => { let e = null, bs = 1e9; for (const o of R.mobs) { if (!o.alive || o.T.guest.out) continue; const d = hypot(o.x - b.x, o.z - b.z), a = abs(wrapA(atan2(o.x - b.x, o.z - b.z) - (b.yaw || 0))); if (d < 5 || d > 95 || a > (k === 'fire' ? 1.1 : 1.75)) continue; const s = d * .5 + a * 12 - (o.boss ? 40 : 0) + rnd() * 9; if (s < bs) { bs = s; e = o; } } return e; };
  for (const q of R.bw) {
    const b = q.b, k = b.k || 'big', y = b.y != null ? b.y + (Y.src ? 0 : 1.2) : -165; q.t -= dt; if (vol) { q.t = .75 + rnd() * .35; q.e = null; } if (q.t < 1.5 && !(q.e && q.e.alive && !q.e.T.guest.out)) q.e = see(b, k);
    const e = q.e; if (e) { b.aim = atan2(e.x - b.x, e.z - b.z); b.dip = clamp(atan2(y - mid(e), hypot(e.x - b.x, e.z - b.z)), -.1, .5); b.aimT = XX.time; } if (q.t > 0) continue; if (!e) { q.t = 1.5; continue; }
    const cy = b.cy == null ? b.aim : b.cy; if (abs(wrapA(cy - b.aim)) > .22 && q.t > -1.5) continue; q.e = null; q.t = k === 'fire' ? 3.2 + rnd() * 2 : 4.6 + rnd() * 3; const man = b.crew; if (Y.src && !(man && alive(man) && !man.jp && hypot(man.x - b.x, man.z - b.z) < 4.2) && hypot(b.x - S.cam.pos[0], b.y - S.cam.pos[1], b.z - S.cam.pos[2]) < 26) continue;
    if (man && !man.act && !man.jp) act(man, 'cast', .02, .2, .5, null);
    const n = k === 'fire' ? 3 : 1, tip = k === 'big' ? 3 : k === 'bow' ? 2.2 : 1.4; for (let j = 0; j < n; j++) { const go = () => { if (!R) return; b.shot = XX.time; if (!e.alive) return; const a = { x: b.x + sin(cy) * tip, y: y - tip * sin(b.dip || 0) + .2, z: b.z + cos(cy) * tip }; snd('bow', 1.1, a); fx('glow', { x: a.x, y: a.y, z: a.z, r: .8, style: 1, element: k === 'fire' ? 'lightning' : 'physical', dur: .15, a: .7 }); shoot(a, e, { el: k === 'fire' ? 'fire' : 'metal', v: 64, r: k === 'fire' ? 1.2 : 2.1, arc: .035, w: .3, hit: o => { hurt(o, k === 'fire' ? .06 : .13, { el: k === 'fire' ? 'fire' : 'metal', f: a, kb: 3, big: k !== 'fire' }); if (k === 'fire') burst(o.x, mid(o), o.z, 1.5, 'fire', .6); } }); }; if (j) later(j * .16, go); else go(); }
  }
}
// ---- 三台的拋石機：先打大妖，不然打擠在一起的；火彈越過寨牆落下，砸一圈（給寨子氣勢，傷害只算一架弩的份） ----
function trebs(dt) {
  const T = XX.qzFortL && XX.qzFortL.trebs; if (!T || R.st !== 'wave') return; if (!R.tb) R.tb = T.map((t, i) => ({ t, c: 4 + i * 5 }));
  for (const q of R.tb) { if ((q.c -= dt) > 0) continue; const t = q.t; let b = null, bs = -1e9; for (const e of R.mobs) { if (!e.alive || e.T.guest.out) continue; const d = hypot(e.x - t.x, e.z - t.z); if (d < 26 || d > 130) continue; const s = (e.boss ? 9 : 0) + foes(e.x, e.z, 5).length * 2 - d * .02 + rnd() * 2; if (s > bs) { bs = s; b = e; } } if (!b) { q.c = 2; continue; }
    q.c = 8.5 + rnd() * 3; t.shot = XX.time; snd('ring', .7, t); later(.42, () => { if (!R || !b.alive) return; const a = { x: t.x, y: -175 + 11 + 11.2, z: t.z + .8 }; snd('bow', 1.3, a); fx('glow', { x: a.x, y: a.y, z: a.z, r: 1.6, style: 1, element: 'fire', dur: .3, a: .8 }); const d = hypot(b.x - a.x, b.z - a.z), T = clamp(d / 30, .9, 2.6), hit = o => { t.fly = null; if (!R || !o.alive) return; burst(o.x, o.y + .6, o.z, 4, 'fire', .9); fx('ring', { x: o.x, z: o.z, y: o.y + .15, r: 5, element: 'fire', dur: .6, a: .9 }); drops(o.x, o.y, o.z, 14, 7, 1.6, [.5, .45, .4], .12); if (WY(o.x, o.z) > o.y - .6) splash(o.x, o.z, 1.6); snd('boom', .9, o); shake(o.x, o.z, .3); hurt(o, .1, { el: 'fire', f: a, big: 1 }); aoe(o.x, o.z, 4.4, .08, { el: 'fire' }, o.y); }; t.fly = { a, e: b, t0: XX.time, T, arc: d * .22 }; later(T, () => hit(b)); }); }
}
/** 號角一響，沒人守的弩由同一岸的兵卒補上 */
function crews() {
  const B = L().bows; for (const b of B) b.crew = null; const free = b => !b.crew, near = f => B.filter(free).sort((p, q) => hypot(p.x - f.x, p.z - f.z) - hypot(q.x - f.x, q.z - f.z))[0], set = (f, b) => { if (b) { b.crew = f; f.gun = b; } };
  for (const f of F.list) f.gun = null; for (const f of F.list) if (f.job === 'bow') set(f, near(f)); for (const j of ['wall', 'carry', 'mend']) for (const f of F.list) if (f.job === j) { const b = near(f); if (b) set(f, b); }
}
/** 弩手站在弩後面；弩轉，人跟著轉 */
const gunAt = b => { const a = b.cy != null && b.aim != null && XX.time - (b.aimT || -99) < 5 ? b.cy : b.yaw || 0, d = b.k === 'big' || !b.k ? 2.9 : b.k === 'bow' ? 2.3 : 1.6; return { x: b.x - sin(a) * d, z: b.z - cos(a) * d, y: b.y - (b.k === 'big' ? 1.6 : 1.3) }; };
/** 玩家快撐不住：離得最近的高手過來擋 */
function rescue() {
  if (PL.dead || PL.hp > PL.hpMax * CFG.mercy || XX.time < (R.resT || 0) || R.st !== 'wave') return; let b = null, bd = 60; for (const f of F.list) { if (f.rank !== 2 || !alive(f) || f.jp || f.busy > XX.time) continue; const d = hypot(f.x - P.x, f.z - P.z) + (f.m.rng ? 12 : 0); if (d < bd) { bd = d; b = f; } } if (!b) return; R.resT = XX.time + CFG.mercyT; R.spare = XX.time + 4; R.saves++;
  let near = null, nd = 12; for (const e of R.mobs) if (e.alive && e.aggro) { const d = hypot(e.x - P.x, e.z - P.z); if (d < nd) { nd = d; near = e; } } const a = near ? atan2(near.x - P.x, near.z - P.z) : P.yaw; b.act = null; b.state = 'idle'; b.cur = null; F.jump(b, P.x + sin(a) * 1.5, P.z + cos(a) * 1.5, GY(P.x + sin(a) * 1.5, P.z + cos(a) * 1.5, P.y + 1.2), .5); tryq(() => C.addShield(PL.hpMax * .28)); fx('bubble', { follow: P, x: P.x, y: P.y, z: P.z, r: 1.5, element: 'holy_zen', dur: 1.8, a: 1 });
  later(.5, () => { F.say(b, pick(['退後，這頭我來。', '你歇會兒。', '到我後面去！']), '#ffe08a'); fx('ring', { x: b.x, z: b.z, y: b.y + .1, r: 6, element: 'holy_zen', dur: .7, a: .9 }); if (R) for (const e of R.mobs) if (e.alive && hypot(e.x - P.x, e.z - P.z) < 9) { calm(e, 5); e.T.guest.tgt = b; e.T.guest.rt = 4; if (!e.noKb) { const l = hypot(e.x - P.x, e.z - P.z) || 1; e.kvx = (e.kvx || 0) + (e.x - P.x) / l * 6; e.kvz = (e.kvz || 0) + (e.z - P.z) / l * 6; } } });
}

// =====================================================================================================
// 8. 一場的經過
// =====================================================================================================
const RAID = { get state() { return R ? { st: R.st, wave: R.wave, t: R.t, T: R.T, left: R.mobs.filter(e => e.alive).length + R.q.length, boss: R.boss && R.boss.alive ? R.boss.name : '', share: R.share, ago: 0, helped: R.share > .015, saves: R.saves, last: R.st === 'end' ? LAST : null } : { st: '', wave: 0, ago: XX.time - lastEnd, helped: lastHelp, last: LAST }; } };
let lastEnd = -1e9, lastHelp = false, LAST = null, RID = 0;
const near = r => { const c = L().c; return hypot(P.x - c.x, P.z - c.z) < r && P.y < -60; };
/** 現在為什麼不能打；'' ＝可以 */
function why() {
  if (R) return '妖潮正在犯寨'; if (!near(CFG.near)) return '離水寨太遠'; if (!F._.up) return '寨裡的人還沒到齊'; const w = tryq(() => XX.intrude.why()); if (w) return w; if (XX.intrude && XX.intrude.ev) return '別處有妖物'; if (mortal()) return '凡人之軀，先別逞強'; if (XX.time - lastEnd < 25) return '剛打完一場，讓大家喘口氣'; if (storyHere()) return '這裡正有別的事要辦'; return '';
}
/** 劇情這一步就在寨裡開打（黑蛟水寨那幾回）：不來攪局 */
function storyHere() { return !!tryq(() => { for (const id of XX.saga.actives()) { const s = XX.saga.step(id); if (s && /^(wave|boss|duel|hold|escort|chase|fly)$/.test(s.k) && JSON.stringify(s.at || s.path || '').includes('qz_east_sea')) return true; } return false; }); }
const FT = () => { const f = XX.fort || {}; return f; };
RAID.start = function (o) {
  o = o || {}; if (R) return '妖潮正在犯寨'; const w = o.force ? (F._.up ? '' : '寨裡的人還沒到齊') : why(); if (w) return w; const s = SV(), T = BTYPES[(s.k | 0) % BTYPES.length]; s.k = (s.k | 0) + 1; keep();
  R = { id: ++RID, st: 'alarm', wave: 0, t: 0, T: 0, wt: 0, mobs: [], q: [], qt: 0, tot: 0, dd: 0, pp: 0, share: 0, pow: o.pow || 1, p: max(3, power()), btype: o.boss && BIG[o.boss] ? o.boss : T, boss: null, nb: 's', spare: 0, saves: 0, long: false, chk: 0, drum: !!o.drum, fast: !!o.fast };
  crews(); F.war = war; for (const f of F.list) f.wr = 0; tryq(() => FT().alarm && FT().alarm(true)); snd('horn', 1); later(4.6, () => R && snd('horn', .8)); ui('banner', '妖潮犯寨', '號角響了，水閘正在落下'); const a = F.list.filter(f => f.rank < 2 && !f.beast); for (let i = 0; i < 3 && a.length; i++) { const f = pick(a); later(.6 + i * 1.1, () => F.say(f, pick(F.chat.alarm), '#ffd0a0')); } for (const [k, t] of [['pei', 2.2], ['du', 5], [pick(['gu', 'liu', 'wei', 'xie', 'he', 'lu', 'wen']), 7.6]]) later(t, () => { const f = F.get(k); if (f && R) F.say(f, pick(f.m.alarm).replace(/[「」]/g, ''), '#ffe9b8'); });
  tryq(() => warmBig(R.btype)); sl = { k: 0, to: 1 }; XX.emit('fortRaid', 'start', R.btype); hud(); return '';
};
let sl = { k: 0, to: 0 };
RAID.stop = function (w) { if (!R) return; const r = R; if (w !== 'win') for (const e of r.mobs) if (e.alive) { if (e.strike || e.cur) tryq(() => N.cancel(e)); e.aggro = false; e.passive = true; e.state = 'idle'; if (w === 'title' || w === 'far') tryq(() => ES.remove(e)); else { const g = e.T.guest; g.v = null; g.fy = null; g.out = .01; } } if (r.boss && w !== 'win') XX.emit('bossEnd', r.boss, false); if (w !== 'win') OUT.push(...r.mobs.filter(e => e.alive)); Q_.length = 0; R = null; F.war = null; for (const f of F.list) { f.wr = 0; f.act = null; f.state = 'idle'; f.cur = null; f.down = 0; f.busy = 0; f.hpF = 1; f.tg = f.tgtF = null; f.pose = f.pose0; f.blockT = 0; if (f.gun) f.gun.crew = null; f.gun = null; } sl.to = 0; tryq(() => FT().alarm && FT().alarm(false)); lastEnd = XX.time; if (w !== 'title') { const v = SV(); if (v.left >= 0 && v.left < 300) { v.left = among(300, 420); keep(); } }      /* 剛敲鼓打完一場，不要馬上又自己來 */ hud(); XX.emit('fortRaid', 'end', w || 'stop'); };
const OUT = [];      // 半路收場：剩下的妖退走淡掉
const WN = ['', '第一波', '第二波', '第三波'];
function wave(n) {
  R.st = 'wave'; R.wave = n; R.wt = 0; R.qt = 0; R.long = false; const k = CFG.n[QN()] || CFG.n.med; R.q = WAVE[n - 1].slice(0, k[n - 1]); if (n === 3) R.q.splice(2, 0, R.btype); snd('drum', 1); later(.35, () => snd('drum', .8)); later(.7, () => snd('drum', 1)); ui('banner', WN[n], ['水裡有動靜，山腳也有', '這回來的更大隻', '大的來了'][n - 1]);
}
function raidTick(dt) {
  R.t += dt; R.T += dt; if ((R.chk -= dt) <= 0) { R.chk = .4; if (R.st !== 'end') { const w = tryq(() => XX.intrude.why(true)); if (w) { RAID.stop('blocked'); ui('toast', '守軍把這一波妖物引開了。'); return; } if (!near(CFG.away)) { RAID.stop('far'); return; } } hud(); }
  if (R.st === 'alarm') { if (R.t >= (R.fast ? 2 : CFG.alarm)) wave(1); return; }
  if (R.st === 'end') { if (R.t > 9) RAID.stop('win'); return; }
  R.wt += dt; const L_ = CFG.long[R.wave - 1]; if (!R.long && R.wt > L_) R.long = true; R.pow = (1 + max(0, R.wt - L_) * .05) * (XX.time - (R.lastP || -99) < 8 ? CFG.cheer : 1); let n = 0; for (let i = R.mobs.length - 1; i >= 0; i--) { const e = R.mobs[i]; if (!e.alive) { R.mobs.splice(i, 1); continue; } n++; mobTick(e, dt); }
  if (R.q.length && (R.qt -= dt) <= 0 && n < (CFG.max[QN()] || 12)) { const k = R.q.shift(); R.qt = BIG[k] ? 2.4 : .55 + rnd() * .8; const e = spawn(k, !!BIG[k]); if (BIG[k] && e) { const T = BIG[k]; ui('banner', T.banner[0], T.banner[1]); snd('roar', 1.4); snd('horn', .8); later(2.4, () => { const f = F.get(T.say[1]); if (f && R) F.say(f, T.say[0].replace(/[「」]/g, ''), '#ffe9b8'); }); } }
  for (const f of F.list) f.eng = max(0, (f.eng || 0) - dt * .7); bows(dt); trebs(dt); rescue();
  if (!R.q.length && !n) { if (R.wave < 3) { if ((R.rest = (R.rest || 0) + dt) > 2.6) { R.rest = 0; wave(R.wave + 1); } } else win(); }
}
function win() {
  R.st = 'end'; R.t = 0; R.boss = null; sl.to = 0; lastHelp = R.share > .015; snd('horn', 1, null, true); LAST = Object.assign(reward(R), { T: R.T, share: R.share, btype: R.btype, saves: R.saves }); ui('banner', '妖潮已退', '號角長鳴，水閘升起'); const a = F.list.filter(f => f.rank < 2 && !f.beast); for (let i = 0; i < 4 && a.length; i++) { const f = pick(a); later(.7 + i * .8, () => F.say(f, pick(F.chat.win), '#fff1c8')); } const ks = Object.keys(F.M), k1 = pick(ks); later(3, () => { const f = F.get(k1); if (f) F.say(f, pick(lastHelp ? f.m.thank : f.m.after).replace(/[「」]/g, ''), '#ffe9b8'); }); later(5.6, () => { const f = F.get(pick(ks.filter(k => k !== k1))); if (f) F.say(f, pick(f.m.after).replace(/[「」]/g, ''), '#ffe9b8'); }); XX.emit('fortRaid', 'win', LAST);
}
XX.on('enemyHit', (e, dealt) => { if (!R || !e || !e.fort || !(dealt > 0) || e.hitSlot === 'ally') return; e.pd += dealt; e.pHit = R.lastP = XX.time; R.pp += dealt / e.ref; R.share = R.pp / max(1e-6, R.pp + R.dd); });

// ---- 鼓 ----
function drum() { const w = why(); if (w) { ui('toast', w + '。'); return w; } const D = L().drum; for (let i = 0; i < 5; i++) later([0, .5, .9, 1.15, 1.4][i], () => { snd('drum', 1.2, D); fx('ring', { x: D.x, z: D.z, y: P.y + .1, r: 3 + i, element: 'fire', dur: .6, a: .7 }); shake(D.x, D.z, .15); }); later(1.9, () => { const r = RAID.start({ drum: 1 }); if (r) ui('toast', r + '。'); }); return ''; }
function drumTalk() { const w = why(), s = SV(); ui('talk', { id: 'fort_drum', seal: '鼓', name: '鎮河戰鼓', title: '鎮河水寨', text: '牛皮鼓面，敲痕一層疊一層。旁邊的木牌寫著：「敲鼓請戰。敲了，就要打完。」' + (s.n >= CFG.full ? '（今天的整份賞錢已領完，再打只有一點零頭。）' : '（今天還有 ' + (CFG.full - s.n) + ' 份整的賞錢。）'), choices: [{ label: '敲鼓，請妖潮來戰', pri: true, disabled: !!w, reason: w, leave: true, act: () => { setTimeout(() => tryq(drum), 300); return null; } }, { label: '先不敲', leave: true, act: () => null }] }); }
let dOff = null, dIt = null; function drumPlace() { const D = L().drum, FXI = XX.playerFx; if (!FXI || !FXI.addInteractable || !D) return; if (dIt) { dIt.x = D.x; dIt.z = D.z; return; } dIt = { id: 'fort_drum', x: D.x, y: null, z: D.z, r: 4.6, prio: 1.1, label: () => '鎮河戰鼓', onInteract: () => { if (R) ui('toast', '鼓聲蓋不過妖吼，先打完再說。'); else drumTalk(); } }; dOff = FXI.addInteractable(dIt); }

// ---- 上方一行字：第幾波、還剩幾隻（有大妖時讓給首領血條） ----
let el = null, elT = ''; function hud() {
  if (!R || R.st === 'end') { if (el) el.style.display = 'none'; elT = ''; return; } if (!el) { el = document.createElement('div'); el.id = 'xhFort'; el.setAttribute('aria-live', 'polite'); const s = document.createElement('style'); s.textContent = '#xhFort{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 58px);transform:translateX(-50%);z-index:21;pointer-events:none;padding:4px 16px 5px;border-radius:3px;background:linear-gradient(90deg,rgba(60,14,10,0),rgba(60,14,10,.72) 18%,rgba(60,14,10,.72) 82%,rgba(60,14,10,0));color:#ffe6bc;font:600 14px/1.35 "Noto Serif TC","Songti TC",serif;letter-spacing:.12em;white-space:nowrap;text-shadow:0 1px 3px #000}#xhFort b{color:#ffb46a;font-weight:700}@media (max-width:720px){#xhFort{font-size:12px;top:calc(env(safe-area-inset-top,0px) + 48px)}}'; document.head.appendChild(s); document.body.appendChild(el); }
  const boss = R.boss && R.boss.alive, n = R.mobs.filter(e => e.alive && !e.boss).length + R.q.length, t = R.st === 'alarm' ? '妖潮將至　<b>' + max(0, Math.ceil(CFG.alarm - R.t)) + '</b>' : '妖潮・' + WN[R.wave] + '　餘 <b>' + n + '</b>'; if (t !== elT) { elT = t; el.innerHTML = t; } el.style.display = boss || XX.state !== 'play' && XX.state !== 'menu' ? 'none' : 'block';
}

// =====================================================================================================
// 9. 計時、每格
// =====================================================================================================
let acc = 0, quiet = 0, savT = 0;
const enabled = () => !(XX.hud && XX.hud.settings && XX.hud.settings.intrude === false);
function second(s) { if (R || XX.state !== 'play') { quiet = 0; return; } drumPlace(); if (!near(CFG.near) || !enabled() || mortal()) { quiet = 0; return; } const v = SV(); if (!(v.left >= 0)) v.left = among(CFG.first[0], CFG.first[1]); if (v.left > 0) { v.left = max(0, v.left - s); if ((savT += s) > 40) { savT = 0; keep(); } return; } if (why()) { quiet = 0; return; } if ((quiet += s) < CFG.calm) return; quiet = 0; if (!RAID.start({})) { v.left = among(CFG.gap[0], CFG.gap[1]); keep(); } }
function tick(dt) {
  if ((acc += dt) >= 1) { const s = acc; acc = 0; second(s); } if (!(dt > 0)) return; const live = XX.state === 'play' || XX.state === 'dead';
  if (sl.k !== sl.to) { sl.k = sl.to; const f = FT(); if (typeof f.sluice === 'function') tryq(() => f.sluice(sl.k)); }
  if (OUT.length) for (let i = OUT.length - 1; i >= 0; i--) if (!OUT[i].alive) OUT.splice(i, 1); else if (live) leave(OUT[i].T.guest, OUT[i], dt);
  if (dIt) dIt.r = R ? 0 : 4.6; if (!live) return; runQ(min(dt, .1)); if (R) { try { raidTick(min(dt, .1)); } catch (e) { XX.logErr('fort.raid', e); try { RAID.stop('error'); } catch (e2) { R = null; F.war = null; } } }
}
XX.reg('tick', tick, 'fort:raid');
XX.on('playerDead', () => { if (R) { RAID.stop('dead'); ui('toast', '守軍把你搶了下來，妖潮也被擋了回去。'); } }); XX.on('state', s => { if (s === 'title') { RAID.stop('title'); hud(); } }); XX.on('saveModeChanged', () => { RAID.stop('title'); }); XX.on('interiorEnter', () => RAID.stop('far'));
if (Array.isArray(XX.EVENTS)) for (const k of ['fortRaid', 'fortTier']) if (!XX.EVENTS.includes(k)) XX.EVENTS.push(k);
const MK = [], M1 = { kind: 'yao', x: 0, z: 0, name: '' }; if (TL && TL.markers) { const m0 = TL.markers; TL.markers = function () { const b = m0.apply(this, arguments), e = R && (R.boss && R.boss.alive ? R.boss : R.mobs.find(o => o.alive)); if (!e) return b; MK.length = 0; for (const q of b) MK.push(q); M1.x = e.x; M1.z = e.z; M1.name = e.name; MK.push(M1); return MK; }; }

// =====================================================================================================
// 10. 寨裡是安全區；原有的野怪改在寨牆外（任務、懸賞的數目照算：都還在 qz_east_sea 的範圍裡）
// =====================================================================================================
const IN_ = [[1607, 146.5, 1690, 188], [1592, 58, 1690, 115.5]], OUTB = [[1574, 146, 1604, 182, 5], [1580, 184, 1616, 216, 4], [1618, 190, 1634, 200, 1]];      // 西牆外的灘地、西南的林邊、南門外；都離渡口的中心夠近，任務才算數
const inside = (x, z, m) => { m = m || 0; for (const b of IN_) if (x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m) return true; return false; };
const story = () => !!(XX.saga && (XX.saga.fight || XX.saga.run)) || !!tryq(() => XX.qzCity.duel && XX.qzCity.duel()) || !!tryq(() => XX.route.life.duel());
XX.onReady(function fortZones() {
  const Z = W.zones; if (!Z || Z.some(z => z.id === 'qz_fort_s')) return; IN_.forEach((b, i) => Z.push({ id: 'qz_fort_' + (i ? 'n' : 's'), name: '鎮河水寨', note: i ? '北寨・四派同守' : '南寨・水師與各派同守', kind: 'scenic', x0: b[0], z0: b[1], x1: b[2], z1: b[3], x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2, lv: [1, 1], safe: true, prio: 4, qz: true }));
  tryq(() => { XX.ch2World.NODES.qz_east_sea.banner = false; });      // 走進來時由上面的寨名報地名，不再另外跳舊的地區名
  if (W.unsafe) W.unsafe.push({ x: 1645, z: 132, r: 78, on: () => !!R || story() });      // 妖潮、寨裡的劇情戰：這時不算安全區
  const z = Z.find(q => q.id === 'qz_east_sea'); if (z && !z.pick) z.pick = (rn, tries) => { const r = rn || rnd, QM = XX.qingming; let tot = 0; for (const b of OUTB) tot += b[4]; for (let k = 0; k < (tries || 30); k++) { let w = r() * tot, b = OUTB[0]; for (const q of OUTB) { w -= q[4]; if (w <= 0) { b = q; break; } } const x = b[0] + (b[2] - b[0]) * r(), zz = b[1] + (b[3] - b[1]) * r(); if (inside(x, zz, 3) || W.isSafe(x, zz)) continue; const g = tryq(() => XX.qingzhou.at(x, zz, 8)); if (!g || g.id !== 'qz_east_sea' || QM && QM.occupied && tryq(() => QM.occupied(x, zz)) || !N.canStand(ES.types.huilang, x, zz, null)) continue; const y = hAt(x, zz), e = .8; if (y < WY(x, zz) - .2 || hypot(hAt(x + e, zz) - hAt(x - e, zz), hAt(x, zz + e) - hAt(x, zz - e)) / 1.6 > .7) continue; return { x, y, z: zz }; } return null; };
}, 'fort:zones');

// ---- 對外 ----
const API = { raid: RAID, drum, why, merit, tier: () => tier(), tierName: () => TIER[tier()][1], info: () => { const f = F.get('pei'); void f; return '裴照川：' + info(); }, inside };
function expose() { const f = XX.fort = XX.fort || {}; for (const k in API) f[k] = API[k]; } expose(); XX.onReady(expose, 'fort:api');
XX.fort._r = { CFG, BIG, MOBS, SIG, SV, SND, OUTB, IN_, get R() { return R; }, wave, spawn, win, hurt, calm, later, tick, second, storyHere, setLeft(v) { SV().left = v; } };
