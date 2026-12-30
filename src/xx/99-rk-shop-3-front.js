// 99-rk-shop-3-front.js — 青州城的店鋪（三）：門口的互動、站在門廊的掌櫃、夜裡的門板、輿圖上的字號
//   · 互動點與掌櫃都只有附近的才存在（四十公尺、八十公尺；同時最多六十人，低畫質二十四人），掌櫃用城裡行人那一套畫，看見你走近會轉過來。
//   · 夜裡打烊的店上門板：全部收成一組物件（qzKit.buildGroup），天黑時分幀建，天亮放掉；每家多不到一筆繪製。
(() => {
'use strict';
const XX = window.XX, CS = XX && XX.cityShop, PF = XX && XX.playerFx; if (!CS || !PF) return;
const P = S.player, hyp = Math.hypot, toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } }, h01 = (s, k) => { let h = 2166136261 ^ k * 7919; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const plain = () => !!(XX.qzKit && XX.qzKit.on && XX.qingming && XX.qingming.O && XX.qingming.inPlain(P.x, P.z)) && !(XX.interior && XX.interior.active) && !(XX.modi && XX.modi.live);
const SHUT = ['門板上著，裡頭有人含糊地說：「明早請早。」', '門縫裡透出一點燈，算盤聲還在響，沒有人來應門。', '敲了兩下，樓上推開半扇窗：「打烊囉——」', '門板上貼著紅紙：天亮開張。', '裡頭只有打鼾聲。明天早上再來吧。', '一隻貓蹲在門檻上看著你。店主人早就睡了。'], SHUT2 = ['攤子收了，油布蓋得嚴嚴實實。明早再來。', '攤主回家了，案上只剩一塊擦得發亮的木板。'];

// ---- 掌櫃 -------------------------------------------------------------------------------------------------------------------------------------------
const DYE = { mi: ['8a7a5c', 'd8ccae', '5c4a34'], mian: ['7a5a40', 'e2d8c0', 'a8442e'], guo: ['a8563a', 'f0e2c4', '6a7a4a'], yin: ['5f7f7a', 'e6e0cc', '8a5a3a'], xyin: ['7a5a78', 'ece2d0', 'b8863e'], bu: ['3f5f86', 'e8dcc4', 'a8402e'], bus: ['4a6a7a', 'e8dcc4', 'a8402e'], tie: ['4a4038', '8a7458', '2e2822'], yao: ['4f6a54', 'e6e2d0', '7a5a34'], xiang: ['6a4a42', 'e2d2b4', '8a6a3a'], ci: ['5a7a8a', 'eee8da', '34506a'], shu: ['34465f', 'e8e2d2', '6a5a48'], dang: ['4a2c38', 'd8c49a', 'b8863e'], cha: ['5c7048', 'ece4ce', '8a6a44'], jiao: ['6a6a5a', 'dcd2b8', '9a5a34'], ke: ['5a3f5a', 'e6dcc6', 'b8863e'], jiu: ['8a3a2c', 'ecdcba', '3a2c24'], za: ['8a6a3a', 'ded2b4', '4a6a6a'], cai: ['5f7a44', 'dcd4b8', '7a5a3a'] };
const LIVE = new Map();      // 店 → { off 互動, a 掌櫃 }
const cap = () => (typeof qName === 'string' && qName === 'low' ? 24 : 60), far = () => (typeof qName === 'string' && qName === 'low' ? 46 : 82);
/** 掌櫃站的地方：店在門廊一側（鋪面擺了東西的那側讓開），攤子站在案後 */
function spot(s) {
  const F = XX.qzLife; if (s.R) { const R = s.R, sd = XX.qzKit.parts.hash(R.x, R.z), m = (sd * 271) % 1 < .5 ? 1 : -1, x = m * Math.min(R.w / 2 - 1.15, 1.7), p = CS.at(R, x, R.d / 2 - .52); return [p[0], s.y + .35, p[1]]; }
  if (s.stall) { const d = (s.sd || .9) / 2 + .52; return [s.x - Math.sin(s.yaw) * d + Math.cos(s.yaw) * .1, s.y, s.z - Math.cos(s.yaw) * d]; }
  const u = 1200 - s.x, v = s.z - 300, k = .55; return [s.x - Math.sin(s.yaw) * k + Math.cos(s.yaw) * .9, F.hL(u, v) + XX.qingming.O.y, s.z - Math.cos(s.yaw) * k - Math.sin(s.yaw) * .9];
}
function keeper(s) {
  const F = XX.qzLife; if (!F || !F.person || !F.fig || !F.fig.ARCH[s.arch]) return null; if (s.ag) return s.ag; const q = spot(s), c = DYE[s.k] || DYE.za, r = k => h01(s.id, k), tone = (h, k) => F.hx(h).map(v => v.map ? v.map(w => w * (.82 + r(k) * .36)) : v * (.82 + r(k) * .36)), one = (h, k) => { const v = tone(h, k); return v[0] && v[0].length ? v[0] : v; };
  const D = F.fig.ARCH[s.arch], a = F.person(s.arch, { x: 1200 - q[0], z: q[2] - 300, y: 0, yaw: -s.yaw }, { stand: D.stand[r(1) * D.stand.length | 0], a: one(c[0], 2), b: one(c[1], 3), c: one(c[2], 4) }); a.shop = s; a.set = 1; a.X = q[0]; a.Y = q[1]; a.Z = q[2]; a.W = s.yaw; a.sc = .95 + r(5) * .09; a.girth = (D.girth || 1) * (.95 + r(6) * .16); a.seed = r(7);
  a.fn = (o, now, dt, close) => { if (!close || !(dt > 0)) return; const dx = P.x - o.X, dz = P.z - o.Z, d = hyp(dx, dz); let t = s.yaw; if (d < 5.5 && d > .3) { t = Math.atan2(dx, dz); let e = (t - s.yaw) % 6.2832; if (e > 3.1416) e -= 6.2832; if (e < -3.1416) e += 6.2832; t = s.yaw + Math.max(-1.25, Math.min(1.25, e)); } let e = (t - o.W) % 6.2832; if (e > 3.1416) e -= 6.2832; if (e < -3.1416) e += 6.2832; o.W += e * Math.min(1, dt * 3.4); };
  const i = F.A.indexOf(a); if (i >= 0) F.A.splice(i, 1); return s.ag = a;
}
const word = s => s.k === 'zheng' ? '孫羊正店' : CS.isOpen(s) ? (s.t.rest ? '進' : '光顧・') + s.n : '打烊・' + s.n;
function use(s) {
  if (s.k === 'zheng') { if (XX.inn && XX.inn.enter) return XX.inn.enter(); return toast('門口的夥計滿頭是汗：「裡頭正在布置，客官改日賞光！」'); }
  if (!CS.isOpen(s)) return toast(s.stall ? SHUT2[h01(s.id, XX.day.n) * SHUT2.length | 0] : '「' + s.n + '」' + SHUT[h01(s.id, XX.day.n) * SHUT.length | 0]);
  if (s.ag && XX.react && XX.react.look) try { XX.react.look(s.ag); } catch (e) { /* 只是轉頭 */ } CS.open(s.id);
}
const drop = (s, v) => { if (v.off) v.off(); if (v.a) { const A = XX.qzLife.A, i = A.indexOf(v.a); if (i >= 0) A.splice(i, 1); } LIVE.delete(s); };
let T = 0; const near = [];
function sweep() {
  if (!plain()) { if (LIVE.size) for (const [s, v] of [...LIVE]) drop(s, v); return; }
  const L = CS.list, F = XX.qzLife, R = far(); near.length = 0; for (const s of L) { const d = hyp(s.x - P.x, s.z - P.z); if (d < R + 6) near.push([d, s]); else if (LIVE.has(s)) drop(s, LIVE.get(s)); } near.sort((a, b) => a[0] - b[0]);
  let n = 0; for (const [d, s] of near) {
    let v = LIVE.get(s); if (!v) LIVE.set(s, v = { off: null, a: null });
    if (d < 40 && !v.off) v.off = PF.addInteractable({ id: 'shop:' + s.id, x: s.x, y: null, z: s.z, r: s.r, prio: s.k === 'zheng' ? .2 : -.15, off: () => !!(s.k === 'zheng' && XX.inn && XX.inn.enter) || !plain() || Math.abs(P.y - (s.y == null ? P.y : s.y)) > 3.4, label: () => word(s), onInteract: () => use(s) }); else if (d > 46 && v.off) { v.off(); v.off = null; }
    const want = s.arch && CS.isOpen(s) && n < cap() && d < R; if (want) { n++; const a = v.a || keeper(s); if (a) { if (!F.A.includes(a)) { a.lt = 0; F.A.push(a); } v.a = a; } } else if (v.a) { const i = F.A.indexOf(v.a); if (i >= 0) F.A.splice(i, 1); v.a = null; }
  }
  CS.front.people = n;
}
// ---- 夜裡的門板 --------------------------------------------------------------------------------------------------------------------------------------
let job = null, built = false;
function boards() {
  const K = XX.qzKit; if (!K || !K.buildGroup || !XX.qzBuild.shutter) return; const night = !!XX.day && XX.day.isNight(), want = night && plain();
  if (want && !built && !job && CS.list.length) { const L = K.collect('csShut', () => { for (const s of CS.list) if (s.gate && s.R && !CS.isOpen(s)) K.add({ x: s.R.x, z: s.R.z, k: 'shutter', fn: (b, l) => XX.qzBuild.shutter(b, l, s.R), solid: false, ck: 0 }); }); CS.front.gates = L.length; if (L.length) job = K.buildGroup('csShut', L); built = true; }
  if (!night && built) { job = null; built = false; K.freeGroup('csShut'); }
  if (job) { const t = performance.now(); let r; do r = job.next(); while (!r.done && performance.now() - t < 2.5); if (r.done) job = null; }
}
XX.reg('tick', function cityShopFront(dt) { if ((T -= dt) <= 0) { T = .45; try { sweep(); } catch (e) { XX.logErr('cityShop.sweep', e); } } if (job || T > .4) try { boards(); } catch (e) { job = null; XX.logErr('cityShop.boards', e); } }, 'cityShopFront');
XX.on('nightChange', () => { T = 0; });

// ---- 輿圖：放大才出現；同一種店同一個字，擠在一起時只畫一家 ----------------------------------------------------------------------------------------------
const COL = { 食: '#8a5a1e', 衣: '#34507a', 器: '#4a4038', 藥: '#2f6a4a', 雅: '#5a3f6a', 宿: '#8a3226' }, GRP = { mi: '食', mian: '食', guo: '食', yin: '食', xyin: '食', cai: '食', bu: '衣', bus: '衣', tie: '器', za: '器', dang: '器', yao: '藥', xiang: '藥', ci: '雅', shu: '雅', cha: '宿', jiao: '宿', ke: '宿', jiu: '宿', zheng: '宿' };
CS.marks = () => { const L = [], tip = new Set(CS.tips()); for (const s of CS.list) { const t = tip.has(s.id), big = s.k === 'zheng'; L.push({ k: t ? 'rumor' : 'seal', ch: s.t.s, x: s.x, z: s.z, name: s.n, s: big ? 6.6 : 5, p: t ? 2.6 : big ? 5.5 : 9, col: COL[GRP[s.k]], note: s.t.n + '・' + s.who + (CS.isOpen(s) ? '' : '・打烊') + (t ? '・聽說有好貨' : ''), from: t || big ? 1.1 : 3.3, show: t || big ? .3 : 1.5 }); } return L; };
XX.onReady(() => { const I = XX.mapInk; if (!I || !I.over) return; I.over.push((g, o) => { if (!o.mini || !plain()) return; let n = 0; const put = []; for (const [d, s] of near) { if (n >= 9 || d > 80) break; const x = o.X(s.x), y = o.Y(s.z), r = 5.2 * o.d; if (put.some(q => Math.abs(q[0] - x) < r * 2.4 && Math.abs(q[1] - y) < r * 2.4)) continue; put.push([x, y]); n++; g.globalAlpha = CS.isOpen(s) ? 1 : .5; g.fillStyle = COL[GRP[s.k]]; g.fillRect(x - r, y - r, r * 2, r * 2); g.lineWidth = o.d * .8; g.strokeStyle = '#f7ecd2'; g.strokeRect(x - r, y - r, r * 2, r * 2); g.fillStyle = '#fbf0d6'; g.font = '700 ' + (8.2 * o.d).toFixed(1) + 'px "Kaiti TC","STKaiti","KaiTi",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.t.s, x, y + .4 * o.d); } g.globalAlpha = 1; }); }, 'cityshop:map');
CS.front = { people: 0, gates: 0, LIVE, sweep, spot, use, word, get built() { return built && !job; } };
})();
