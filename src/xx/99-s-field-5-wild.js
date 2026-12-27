// 99-s-field-5-wild.js — 田間野生靈草：東畈靈米田、雲夢靈藥園、青州稻田與梯田的埂邊隨機冒出來，按互動鍵採；採掉一株，過一陣在別處再長一株。
//   · 用的是 91-world-gather.js 的採集點（ecoNodes），編號 eco_wild_<區>_<座>：提示、手把、觸控、採集經驗、品質、自動修煉都照原來的規矩走。
//   · 每區固定幾個「座」（圖形與互動點重複使用），種類照區域、季節、日夜抽；位置用 XX.fields.free，離別的草 6 公尺（擠不下時 3.5）、離人 14 公尺以上才長。
//   API XX.wildHerbs { AREAS, seats, alive(區), where(物品) 出處文字, more(區, n) 馬上多長幾株, _tick }　說明見 docs/modules/fields.md
(() => {
'use strict';
const XX = window.XX, F = XX && XX.fields, TL = XX && XX.townLife; if (!F || !XX.worldGather) return;
const P = S.player, hyp = Math.hypot, rnd = Math.random, now = () => Date.now();
const low = () => typeof qName !== 'undefined' && qName === 'low';
// 區：n 同時有幾株（省電畫質 low）、wait 採掉以後幾秒、gx 採集經驗、xp 修為、w 種類的份量
const Q = { tr_01: 50, herb: 25, tr_05: 10, tr_06: 6, honeysuckle: 6, tr_10: 3 }, qz = (n, name) => ({ n, low: n, wait: [90, 150], gx: 12, xp: 10, w: Q, name });
const AREAS = {
  town: { n: 10, low: 7, wait: [60, 120], gx: 8, xp: 6, name: '東畈靈米田', w: { herb: 55, honeysuckle: 20, mint: 15, tr_01: 10 } },
  sect: { n: 8, low: 8, wait: [75, 120], gx: 12, xp: 10, name: '雲夢靈藥園', w: { tr_01: 60, herb: 20, honeysuckle: 12, tr_05: 6, tr_06: 2 } },
  qzP: qz(8, '青州稻田'), qzT: qz(8, '雲階梯田'), qzN: qz(2, '青州稻田')
};
const SPARE = 2, GROW = 1.5;      // SPARE：除蟲之後多長的那幾株的座
const KIND = {
  herb: { T: 'gherb', nm: '艾草', sc: 1.15 }, honeysuckle: { T: 'bush', col: [.80, .70, .36], sc: 1.55 }, mint: { T: 'leafy', v: [.62, .56, .74], sc: 1.6 },
  tr_01: { T: 'spiritherb', v: [.42, .95, .62], sc: 1 }, tr_05: { T: 'lingzhi', v: [.85, .34, .24], sc: 1 }, tr_06: { T: 'bloom', col: [.52, .34, .66], sc: 1.65 }, tr_10: { T: 'lingzhi', v: [.95, .72, .30], sc: 1.15 }
};
const season = () => { try { return XX.farm.season().i; } catch (e) { return 1; } }, night = () => !!(XX.day && XX.day.isNight && XX.day.isNight());
const wet = () => { const w = XX.atmo && XX.atmo.wx; return !!w && (w.mode === 'rain' || w.mode === 'storm'); };
const SEA = [{ herb: 1.3 }, { mint: 1.5, honeysuckle: 1.5 }, { tr_05: 1.3 }, { tr_06: 2 }];
function kind(w) { const s = SEA[season()] || {}, nt = night(); let t = 0; const L = []; for (const k in w) { const q = w[k] * (s[k] || 1) * (nt && k === 'tr_01' ? 1.5 : 1); t += q; L.push([k, t]); } const r = rnd() * t; return (L.find(e => r < e[1]) || L[0])[0]; }
const iname = id => (TL && TL.iname ? TL.iname(id) : id);

const seats = [], EXTRA = {}; let ready = false;
const live = q => q.st === 'on' || q.st === 'grow', alive = id => { let n = 0; for (const q of seats) if (q.a === id && live(q)) n++; return n; };
const want = id => { const A = AREAS[id]; return Math.min(A.n + SPARE, Math.round((low() ? A.low : A.n) * (season() === 3 ? .6 : 1)) + (EXTRA[id] | 0)); };
function init() {
  const ES = XX.enemySys, fx = XX.playerFx, ECO = XX.worldGather.ecoNodes(); if (ready || !ES || !ES.figure || !fx) return; ready = true;
  for (const a in AREAS) for (let i = 0; i < AREAS[a].n + SPARE; i++) {
    const id = 'eco_wild_' + a + '_' + i, n = { id, kind: 'flora', area: a, name: '', x: 0, y: -999, z: 0, drop: '', stones: 0, xp: AREAS[a].xp, gx: AREAS[a].gx, cd: 1000, until: 0, fig: null, it: null }, q = { a, i, n, st: 'wait', due: 0, t: 0 };
    n.fig = ES.figure({ T: { model: 'gherb', hover: 0, far: 60 }, x: 0, y: -999, z: 0, yaw: 0, sc: 1, r: .4, h: .5, hide: true }); ES.figures.push(n.fig);
    n.it = { id, x: 0, y: -999, z: 0, r: 2.2, off: true, label: () => '採集・' + n.name, onInteract: () => XX.worldGather.gatherEcoNode(n) }; fx.addInteractable(n.it);
    n.until = Infinity; ECO.push(n); seats.push(q);
  }
}
function sprout(q, close) {      // close：剛開場，人還沒進來，不管離人多遠
  const A = AREAS[q.a], av = []; for (const e of seats) if (e !== q && live(e)) av.push(e.n);
  if (XX.pest) for (const e of XX.pest.list) if (e.alive && Math.abs(e.x - F.areas[q.a].c[0]) < 90 && Math.abs(e.z - F.areas[q.a].c[1]) < 60) av.push(e);      // 不長在蟲獸腳邊
  const o = { gap: 6, avoid: av, from: P, min: close ? 0 : 14 }; let p = F.free(q.a, 'herb', o); if (!p) { o.gap = 3.5; p = F.free(q.a, 'herb', o); } if (!p) return false;      // 藥園小，人站中間時放寬一點
  const id = kind(A.w), K = KIND[id], n = q.n, f = n.fig;
  n.drop = id; n.name = iname(id); n.x = n.it.x = f.x = p.x; n.y = n.it.y = f.y = p.y; n.z = n.it.z = f.z = p.z; n.cd = (A.wait[0] + rnd() * (A.wait[1] - A.wait[0])) * 1000 * (wet() ? .8 : 1);
  f.T = { model: K.T, hover: 0, far: 60 }; f.nm = K.nm; f.col = K.col; f.cmf = K.v ? { vfxCol: K.v } : null; f.yaw = rnd() * 6.283; f._nd = null; q.sc = K.sc * (.92 + rnd() * .16);
  q.st = close ? 'on' : 'grow'; q.t = 0; f.sc = close ? q.sc : .03; f.hide = false; n.until = 0; n.it.off = !close; return true;
}
let filled = 0; const IDS = Object.keys(AREAS), GR = [], LATE = {};
function tick() {
  if (!ready) return; if (filled < IDS.length) { const a = IDS[filled++]; let w = want(a); for (const q of seats) if (q.a === a && w > 0 && sprout(q, true)) w--; return; }      // 開場：一次長滿一區
  const t = now(); for (const a of IDS) LATE[a] = 0; for (const q of seats) if (q.st === 'wait' && q.due > t) LATE[q.a]++;      // 還在等的也佔一份，空著的備用座才不會馬上補上
  for (const q of seats) {
    if (q.st === 'on' && q.n.it.off) { q.st = 'wait'; q.due = q.n.until > t && q.n.until < Infinity ? q.n.until : t + q.n.cd; q.n.until = Infinity; LATE[q.a]++; if (EXTRA[q.a] > 0) EXTRA[q.a]--; }      // 採掉了
    else if (q.st === 'wait' && t >= q.due && alive(q.a) + LATE[q.a] < want(q.a)) { if (sprout(q)) GR.push(q); else { q.due = t + 4000; LATE[q.a]++; } }
  }
}
let acc = 0; XX.reg('tick', function wildHerbs(dt) {
  for (let i = GR.length - 1; i >= 0; i--) { const q = GR[i], k = Math.min(1, (q.t += dt || 0) / GROW); q.n.fig.sc = q.sc * Math.max(.03, k * k * (3 - 2 * k)); if (k >= 1) { q.st = 'on'; q.n.it.off = false; GR.splice(i, 1); } }      // 慢慢長高
  if ((acc += dt || 0) < .25) return; acc = 0; tick();
});
XX.onReady(init, 'wildHerbs');
// 除蟲之後，田裡的草鬆一口氣：多長兩株（蟲害那邊發的 pestEnd：區、有沒有除乾淨）
const more = (a, n) => { if (!AREAS[a]) return 0; EXTRA[a] = Math.min(SPARE, (EXTRA[a] | 0) + (n || 1)); return EXTRA[a]; };
if (Array.isArray(XX.EVENTS) && XX.EVENTS.indexOf('pestEnd') < 0) XX.EVENTS.push('pestEnd');
XX.on('pestEnd', (a, done) => { if (done) more(a, 2); });
const where = id => { const L = new Set(); for (const a in AREAS) if (AREAS[a].w[id]) L.add(AREAS[a].name); return L.size ? '野生：' + [...L].join('、') : ''; };
XX.wildHerbs = { AREAS, KIND, seats, alive, want, where, more, _tick: tick };
})();
