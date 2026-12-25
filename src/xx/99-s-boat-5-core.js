// 99-s-boat-5-core.js — 飛舟（五）：數值表、存檔與舊檔轉換、能力、評定、造價與付款、升階。畫面在 6（駕駛）7（面板）8（航程）9（人物）。
//   XX.boat = { have, grade, spec(), stats(), score(), missing(), canPay(), pay(), upLevel(), forge(), equip(), … }　設計：docs/design/BOAT_PLAN.md　說明：docs/modules/boat.md
(() => {
'use strict';
const XX = window.XX, BK = XX && XX.boatKit, HOME = XX && XX.home, W2 = XX && XX.ch2World; if (!BK || !BK.clean || !HOME || !W2) return;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, int = (v, a, b, d) => { v = Math.round(+v); return isFinite(v) ? clamp(v, a, b) : d; };
const T = {};
// ---- 表 --------------------------------------------------------------------------------------------------------------------
T.GN = ['', '黃', '玄', '地', '天']; T.LINES = [['core', '動力晶核', '加力更久、回充更快'], ['hull', '船身', '船體耐久更高'], ['sail', '船帆', '航速更快']];
T.PTS = { core: 10, hull: 8, sail: 8 }; T.STONE = [40, 70, 110, 150, 200, 250, 350, 450, 550, 800, 1000, 1200];
const three = (id, a) => a.map(n => ({ [id]: n })), join = (a, b) => a.map((q, i) => { const o = Object.assign({}, q), e = b[i]; for (const k in e) if (e[k]) o[k] = e[k]; return o; });
T.MAT = {
  core: [...three('tr_20', [1, 1, 2]), ...join(three('tr_20', [2, 3, 3]), three('mt_spirit', [0, 0, 1])), ...three('tr_35', [1, 1, 2]), ...three('tr_47', [1, 1, 2])],
  hull: [...join(three('wood', [8, 12, 16]), three('tr_18', [1, 1, 2])), ...three('tr_19', [1, 2, 2]), ...three('tr_24', [1, 1, 2]), ...three('tr_25', [1, 1, 2])],
  sail: [...join(three('bamboo', [6, 8, 10]), three('spiderSilk', [1, 2, 3])), ...three('tr_21', [1, 1, 2]), ...three('tr_38', [1, 1, 2]), ...three('tr_39', [1, 1, 2])]
};
T.EQ = {      // min 最低品；q 從 1 起
  ward: { name: '護舟陣', min: 1, use: ['', '船體受到的傷害 −10%', '船體受到的傷害 −20%', '船體受到的傷害 −30%', '船體受到的傷害 −40%'], say: '船身外一層薄光，風雷先打在它身上' },
  hold: { name: '儲物艙', min: 1, use: ['', '採集時 6% 多得一份', '採集時 10% 多得一份', '採集時 14% 多得一份', '採集時 18% 多得一份'], say: '採回來的材料能直接送回洞府庫房' },
  bow: { name: '連弩', min: 2, use: ['', '', '連發，每秒傷害 20', '連發，每秒傷害 32', '連發，每秒傷害 48'], say: '出手快，專打一隻', arm: 1 },
  cannon: { name: '靈炮', min: 2, use: ['', '', '一炮打一片，每秒傷害 20', '一炮打一片，每秒傷害 32', '一炮打一片，每秒傷害 48'], say: '出手慢，波及四周', arm: 1 },
  wing: { name: '飛翼', min: 3, use: ['', '', '', '轉向 +15%，更小的空地也停得下', '轉向 +25%，更小的空地也停得下'], say: '船側展開的靈木翼' },
  array: { name: '聚靈陣盤', min: 4, use: ['', '', '', '', '船上內力回復加倍，加力回充快兩成'], say: '船心一座陣盤，雲氣自己會來' }
};
T.EQCOST = [null, { 靈石: 80, tr_18: 2 }, { 靈石: 250, tr_19: 2, mt_spirit: 1 }, { 靈石: 600, tr_24: 1, tr_22: 2 }, { 靈石: 1500, tr_25: 1, tr_47: 1 }]; T.EQPTS = 12;
T.DECO = { lamp_round: [20, { wood: 2 }], lamp_palace: [120, { wood: 4, spiderSilk: 1 }], lamp_lotus: [180, { spiderSilk: 3 }], flag_swallow: [40, { spiderSilk: 1 }], flag_long: [100, { spiderSilk: 3 }], head_fish: [40, { wood: 6 }], head_bird: [120, { wood: 8 }], head_qilin: [300, { wood: 12 }], head_bell: [60, { bamboo: 3 }], planter: [40, { wood: 4 }], tea: [80, { bamboo: 5 }], cushion: [30, { bamboo: 3 }], shelf: [100, { wood: 8 }], bed: [80, { spiderSilk: 2 }], trail_cloud: [60, {}], trail_petal: [160, {}], trail_star: [260, {}], trail_ink: [220, {}] };
T.DSAY = { tea: '停泊時可以坐下打坐', cushion: '停泊時可以坐下打坐', bed: '甲板一角鋪好的軟榻，等一隻肯上船的靈獸', trail_cloud: '飛行時船尾拖出白雲', trail_petal: '飛行時船尾落下花瓣', trail_star: '飛行時船尾灑下星光', trail_ink: '飛行時船尾暈開墨痕' };
T.MATC = { pine: { g: 1, cost: null, use: '輕而韌的山松，沒有特別的長處' }, bamboo: { g: 1, cost: { 靈石: 60, bamboo: 20 }, use: '航速 +3%，船體 −5%' }, iron: { g: 2, cost: { 靈石: 200, tr_18: 6 }, use: '船體 +8%，轉向 −5%' }, jade: { g: 2, cost: { 靈石: 200, tr_19: 4 }, use: '轉向 +8%' }, copper: { g: 3, cost: { 靈石: 500, tr_22: 5 }, use: '加力航速 +5%' }, star: { g: 4, cost: { 靈石: 1000, tr_25: 1 }, use: '船體 +10%，航速 −3%' } };
T.ELS = { 金: '武裝傷害 +20%；沒裝武裝時護舟陣多擋 5%', 木: '飛行中船體每秒自行修補 1.5%', 水: '轉向 +20%；貼近雲面或水面時航速 +10%', 火: '加力時快五成（原本快三成半）', 土: '船體 +20%' }; T.ELCOST = { 靈石: 60 };
T.NEED = [0, 90, 200, 330]; T.TITLES = [[480, '凌霄'], [670, '雲中第一舟']];
T.UP = [null, { 靈石: 500, q2_boat_core: 1, tr_20: 3, wood: 30 }, { 靈石: 1200, q2_boat_core: 2, tr_24: 2, tr_21: 3 }, { 靈石: 3000, q2_boat_core: 3, tr_25: 2, tr_23: 1 }]; T.CORECOST = { 靈石: 150, tr_20: 3, mt_spirit: 1 };
T.NAMES = ['青萍', '逐雲', '小滿']; T.SPAN = [0, 12, 16, 21, 27];

// ---- 存檔 ------------------------------------------------------------------------------------------------------------------
const fresh = () => ({ v: 1, have: false, grade: 1, name: '', lv: { core: 0, hull: 0, sail: 0 }, eq: { ward: 0, hold: 0, arm: '', wing: 0, array: 0 }, own: { eq: {}, mat: ['pine'], deco: [], el: 0 }, deco: [], col: { hull: 0, sail: null, trim: null, lamp: null }, mat: 'pine', el: '', hp: 1, spot: null, enc: { last: 0, pend: null }, day: { d: 0, motes: 0, trip: {} }, seen: {}, log: [] });
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f<>&"']/g, '').slice(0, n) : '';
function clean(q) {      // 每一欄都驗：壞的換回預設，超出上限的壓回去
  const o = fresh(); q = obj(q); o.have = q.have === true; o.grade = int(q.grade, 1, 4, 1); o.name = str(q.name, 6); const cap = o.grade * 3; for (const k in o.lv) o.lv[k] = int(obj(q.lv)[k], 0, cap, 0);
  const own = obj(q.own), oe = obj(own.eq); for (const k in T.EQ) { const v = int(oe[k], 0, o.grade, 0); if (v >= T.EQ[k].min) o.own.eq[k] = v; } for (const m of Array.isArray(own.mat) ? own.mat : []) if (T.MATC[m] && !o.own.mat.includes(m)) o.own.mat.push(m); for (const d of Array.isArray(own.deco) ? own.deco : []) if (T.DECO[d] && !o.own.deco.includes(d)) o.own.deco.push(d); o.own.el = own.el ? 1 : 0;
  const e = obj(q.eq); for (const k of ['ward', 'hold', 'wing', 'array']) o.eq[k] = e[k] ? o.own.eq[k] || 0 : 0; o.eq.arm = (e.arm === 'bow' || e.arm === 'cannon') && o.own.eq[e.arm] ? e.arm : '';
  o.mat = o.own.mat.includes(q.mat) && T.MATC[q.mat].g <= o.grade ? q.mat : 'pine'; o.el = BK.EL.includes(q.el) ? q.el : ''; o.deco = BK.clean({ grade: o.grade, deco: (Array.isArray(q.deco) ? q.deco : []).filter(d => o.own.deco.includes(d)) }).deco;
  const c = obj(q.col); for (const k in o.col) { const v = c[k]; o.col[k] = typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : v === null || v === undefined ? null : int(v, 0, 11, null); }
  o.hp = isFinite(+q.hp) && q.hp !== null ? clamp(+q.hp, 0, 1) : 1; const s = obj(q.spot); if (isFinite(s.x) && isFinite(s.y) && isFinite(s.z) && Math.abs(s.x) < 4000 && Math.abs(s.z) < 4000) o.spot = { x: +s.x, y: +s.y, z: +s.z, yaw: +s.yaw || 0 };
  o.enc.last = +obj(q.enc).last || 0; const d = obj(q.day); o.day.d = d.d | 0; o.day.motes = int(d.motes, 0, 99, 0); for (const k of Object.keys(obj(d.trip)).slice(0, 40)) o.day.trip[k] = 1; for (const k of Object.keys(obj(q.seen)).slice(0, 40)) o.seen[k] = q.seen[k] ? 1 : 0;
  for (const l of (Array.isArray(q.log) ? q.log : []).slice(-60)) if (l && typeof l.t === 'string') o.log.push({ d: +l.d || 0, t: str(l.t, 60) }); return o;
}
let raw = null; try { raw = XX.save.get('boat'); } catch (e) { raw = null; } let S_ = clean(raw);
const save = now => { try { XX.save.set('boat', S_); if (now) XX.save.flush(); } catch (e) { XX.logErr('boat.save', e); } sync(); };
const sync = () => { const s = W2.state, t = S_.have ? Math.min(3, S_.grade) : 1; if (s && s.boatTier !== t) { s.boatTier = t; try { W2.save(); } catch (e) { /* storage */ } } };      // 舊欄位照樣寫，別的模組還在讀
const today = () => { const d = new Date(), k = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); if (S_.day.d !== k) S_.day = { d: k, motes: 0, trip: {} }; return S_.day; };
const note = t => { S_.log.push({ d: Date.now(), t }); if (S_.log.length > 60) S_.log.splice(0, S_.log.length - 60); };

// ---- 舊存檔：劇情已過領舟那一步就有船；只轉一次（之後 have 為真）---------------------------------------------------------------------------
function past() { const f = W2.state && W2.state.flags, z = f && f.saga; if (!z || typeof z.m !== 'number') return false; if (z.m > 0) return true; const a = z.on && z.on.c2_1; return !!(z.m === 0 && (a ? a.s > 5 : z.done && z.done.c2_1)); }
function give(o) { if (S_.have) return false; S_.have = true; S_.hp = 1; if (o) Object.assign(S_, o); save(true); XX.emit('boatGet', S_.grade); return true; }
function migrate() {
  if (S_.have || !W2.state) return false; const t = clamp(W2.state.boatTier | 0, 1, 3); if (t < 2 && !past()) return false; const s = S_; s.seen = Object.assign(s.seen, { migrated: 1, lesson: t > 1 ? 1 : 0, named: t > 1 ? 1 : 0 });
  if (t === 2) { s.grade = 2; s.name = '鎏金穿雲舟'; s.lv = { core: 3, hull: 3, sail: 3 }; s.own.eq = { ward: 1, hold: 1 }; s.eq = { ward: 1, hold: 1, arm: '', wing: 0, array: 0 }; s.col = { hull: 1, sail: 6, trim: 6, lamp: 1 }; }
  else if (t === 3) { s.grade = 3; s.name = '紫霄破陣戰舟'; s.lv = { core: 6, hull: 6, sail: 6 }; s.own.eq = { ward: 2, hold: 2, bow: 2 }; s.eq = { ward: 2, hold: 2, arm: 'bow', wing: 0, array: 0 }; s.col = { hull: 10, sail: 7, trim: 6, lamp: 5 }; }
  note(t > 1 ? '原來的「' + s.name + '」換上新船身，停進渡雲泊台' : '宗門備好的小木舟停在渡雲泊台，等你去取名字'); give(); return true;
}

// ---- 能力 ------------------------------------------------------------------------------------------------------------------
const q4 = (s, k) => k === 'arm' ? (s.eq.arm ? s.own.eq[s.eq.arm] || 0 : 0) : s.eq[k] ? s.own.eq[k] || 0 : 0;
const spec = s => { s = s || S_; return { grade: s.grade, name: s.name, lv: Object.assign({}, s.lv), eq: { ward: q4(s, 'ward'), hold: q4(s, 'hold'), arm: s.eq.arm ? { kind: s.eq.arm, q: q4(s, 'arm') } : 0, wing: q4(s, 'wing'), array: q4(s, 'array') }, deco: s.deco.slice(), col: { hull: s.col.hull === null ? undefined : s.col.hull, sail: s.col.sail === null ? undefined : s.col.sail, trim: s.col.trim === null ? undefined : s.col.trim, lamp: s.col.lamp === null ? undefined : s.col.lamp }, mat: s.mat, el: s.el }; };
function stats(s) {
  s = s || S_; const g = s.grade, m = s.mat, el = s.el, w = q4(s, 'wing'), a = q4(s, 'arm'), wd = q4(s, 'ward'), hd = q4(s, 'hold'), arr = q4(s, 'array');
  const speed = ([0, 22, 24, 27, 31][g] + 1.1 * s.lv.sail) * (m === 'bamboo' ? 1.03 : m === 'star' ? .97 : 1), hull = Math.round((150 + [0, 0, 60, 140, 260][g] + 25 * s.lv.hull) * (m === 'bamboo' ? .95 : m === 'iron' ? 1.08 : m === 'star' ? 1.10 : 1) * (el === '土' ? 1.2 : 1));
  const bk = (el === '火' ? 1.5 : 1.35) * (m === 'copper' ? 1.05 : 1), turn = [0, 78, 66, 56, 50][g] * (1 + (w === 3 ? .15 : w === 4 ? .25 : 0)) * (m === 'iron' ? .95 : m === 'jade' ? 1.08 : 1) * (el === '水' ? 1.2 : 1);
  return { speed, boost: speed * bk, boostK: bk, boostT: 3 + .4 * s.lv.core, refill: (8 - .3 * s.lv.core) * (arr ? .8 : 1), hull, turn, acc: g > 3 ? 1.8 : 1.2, guard: [0, .1, .2, .3, .4][wd] + (el === '金' && !a ? .05 : 0), extra: [0, .06, .10, .14, .18][hd], kind: s.eq.arm, dps: [0, 12, 20, 32, 48][a] * (el === '金' ? 1.2 : 1), mend: el === '木' ? .015 : 0, near: el === '水' ? 1.1 : 1, wing: w, array: arr, arm: a, hold: hd, room: [0, 4, 6, 8, 10.5][g] * (w ? .8 : 1) };
}
const synergy = s => BK.synergy({ mat: s.mat, el: s.el });
function score(s) { s = s || S_; const o = { core: s.lv.core * 10, hull: s.lv.hull * 8, sail: s.lv.sail * 8, eq: 0, deco: Math.min(s.deco.length, BK.GRADES[s.grade].deco) * 4, el: s.el ? 10 : 0, syn: synergy(s) ? 10 : 0 }; for (const k of ['ward', 'hold', 'arm', 'wing', 'array']) o.eq += q4(s, k) * T.EQPTS; o.total = o.core + o.hull + o.sail + o.eq + o.deco + o.el + o.syn; o.need = T.NEED[s.grade] || 0; o.next = s.grade < 4 ? T.NEED[s.grade] : (T.TITLES.find(t => t[0] > o.total) || T.TITLES[1])[0]; o.max = maxScore(s.grade); o.title = s.grade > 3 ? (T.TITLES.filter(t => t[0] <= o.total).pop() || [0, ''])[1] : ''; return o; }
const maxScore = g => g * 3 * 26 + 12 * g * (g > 3 ? 5 : g > 2 ? 4 : g > 1 ? 3 : 2) + BK.GRADES[g].deco * 4 + 20; T.TITLES[1][0] = maxScore(4);

// ---- 造價與付款（身上的先用，再用庫房的）------------------------------------------------------------------------------------------------------
const nameOf = k => { const I = XX.townLife && XX.townLife.items; return I && I[k] ? I[k].name : k; };
const lines = c => Object.keys(c || {}).map(k => ({ id: k, name: nameOf(k), need: c[k], have: HOME.have(k) })).map(r => (r.ok = r.have >= r.need, r)), can = c => !lines(c).some(r => !r.ok), short = c => lines(c).filter(r => !r.ok).map(r => r.name + '×' + (r.need - r.have)).join('、');
const pay = c => HOME.pay(c || {});
const cost = { level: (k, s) => { s = s || S_; const n = s.lv[k]; return n >= 12 ? null : Object.assign({ 靈石: T.STONE[n] }, T.MAT[k][n]); }, eq: (k, q) => T.EQCOST[q], deco: d => Object.assign({ 靈石: T.DECO[d][0] }, T.DECO[d][1]), mat: m => T.MATC[m].cost, el: () => S_.own.el ? T.ELCOST : {}, grade: () => T.UP[S_.grade] || null };
const nextQ = (k, s) => { s = s || S_; const h = s.own.eq[k] || 0, n = Math.max(T.EQ[k].min, h + 1); return n > s.grade ? 0 : n; };
// 差哪裡：每一項「再做一步」的得分與花費，便宜的在前
const worth = c => { let v = 0; for (const k in c || {}) { const I = XX.townLife && XX.townLife.items[k]; v += k === '靈石' ? c[k] : c[k] * Math.max(3, (I && I.sell || 10) * .9); } return v; };
function missing(s) {
  s = s || S_; const cap = s.grade * 3, L = [], add = (tab, t, pts, c, extra) => L.push(Object.assign({ tab, t, pts, cost: c, w: worth(c) / pts, ok: can(c) }, extra));
  for (const [k, n] of T.LINES) if (s.lv[k] < cap) add('up', n + ' ' + s.lv[k] + ' → ' + (s.lv[k] + 1) + ' 級', T.PTS[k], cost.level(k, s), { k });
  for (const k in T.EQ) { const E = T.EQ[k], h = s.own.eq[k] || 0; if (E.arm && s.eq.arm && s.eq.arm !== k) continue; if (h && !(E.arm ? s.eq.arm === k : s.eq[k])) { add('up', '把' + E.name + '裝回船上', h * 12, {}, { k }); continue; } const n = nextQ(k, s); if (n) add('up', (h ? E.name + '進到' : '裝上') + T.GN[n] + '品' + (h ? '' : E.name), (n - h) * 12, T.EQCOST[n], { k }); }
  if (s.deco.length < BK.GRADES[s.grade].deco) { const o = s.own.deco.find(d => canPut(d, s)); if (o) add('look', '擺上' + BK.DECOS[o], 4, {}, { k: 'deco' }); else { let b = null, bw = 1e9; for (const d in T.DECO) if (!s.own.deco.includes(d) && canPut(d, s)) { const c = cost.deco(d), w = worth(c); if (w < bw) { bw = w; b = d; } } if (b) add('look', '添一件裝潢（' + BK.DECOS[b] + '）', 4, cost.deco(b), { k: 'deco' }); } }
  if (!s.el) add('up', '選一種五行', 10, cost.el(), { k: 'el' }); else if (!synergy(s)) { let b = null, bw = 1e9; for (const m in T.MATC) if (T.MATC[m].g <= s.grade && BK.synergy({ mat: m, el: s.el })) { const c = s.own.mat.includes(m) ? {} : T.MATC[m].cost || {}, w = worth(c); if (w < bw) { bw = w; b = m; } } if (b) add('up', '船材換成' + BK.MATS[b].name + '（生' + s.el + '）', 10, s.own.mat.includes(b) ? {} : T.MATC[b].cost || {}, { k: 'mat' }); }
  return L.sort((a, b) => a.w - b.w);
}
const groupOf = d => { const m = /^(lamp|head|trail)_/.exec(d); return m ? m[1] : d; }, canPut = (d, s) => !s.deco.some(e => groupOf(e) === groupOf(d));

// ---- 動手。每一樣都是：驗 → 付 → 改 → 存（同一瞬間做完，連點兩下只會成一次）------------------------------------------------------------------------
const no = why => ({ ok: false, why }), done = (ev, a, b) => { save(true); if (ev) XX.emit(ev, a, b); XX.emit('boatChange'); return { ok: true }; };
const A = {
  level(k) { if (!S_.have) return no('還沒有飛舟'); if (!(k in S_.lv)) return no('沒有這一項'); const cap = S_.grade * 3; if (S_.lv[k] >= cap) return no(S_.grade > 3 ? '已經是最高級' : '升到' + T.GN[S_.grade + 1] + '階才能再強化'); const p = pay(cost.level(k)); if (!p.ok) return p; const n = ++S_.lv[k]; if (n % 3 === 0) note((T.LINES.find(l => l[0] === k) || [])[1] + '強化到 ' + n + ' 級'); return done('boatUp', k, n); },
  forge(k) { const E = T.EQ[k]; if (!S_.have || !E) return no('沒有這項裝備'); const n = nextQ(k); if (!n) return no(E.min > S_.grade ? T.GN[E.min] + '階的船才裝得下' : S_.grade > 3 ? '已經是天品' : '升到' + T.GN[S_.grade + 1] + '階才能再進一品'); const p = pay(T.EQCOST[n]); if (!p.ok) return p; const nu = !S_.own.eq[k]; S_.own.eq[k] = n; if (E.arm) { if (nu || !S_.eq.arm) S_.eq.arm = k; } else S_.eq[k] = 1; note((nu ? '裝上' : '') + T.GN[n] + '品' + E.name + (nu ? '' : '，煥然一新')); return done('boatUp', k, n); },
  wear(k, on) { const E = T.EQ[k]; if (!E || !S_.own.eq[k]) return no('還沒有這項裝備'); if (E.arm) S_.eq.arm = on ? k : S_.eq.arm === k ? '' : S_.eq.arm; else S_.eq[k] = on ? 1 : 0; return done(); },
  deco(d) { if (!T.DECO[d]) return no('沒有這件裝潢'); const i = S_.deco.indexOf(d); if (i >= 0) { S_.deco.splice(i, 1); return done(); } const g = groupOf(d), j = S_.deco.findIndex(e => groupOf(e) === g); if (j < 0 && S_.deco.length >= BK.GRADES[S_.grade].deco) return no('位子滿了，先收起一件'); if (!S_.own.deco.includes(d)) { const p = pay(cost.deco(d)); if (!p.ok) return p; S_.own.deco.push(d); } if (j >= 0) S_.deco[j] = d; else S_.deco.push(d); return done('boatUp', 'deco', S_.deco.length); },
  mat(m) { const M = T.MATC[m]; if (!M) return no('沒有這種船材'); if (M.g > S_.grade) return no(T.GN[M.g] + '階的船才能用'); if (S_.mat === m) return no('已經是這種船材'); if (!S_.own.mat.includes(m)) { const p = pay(M.cost || {}); if (!p.ok) return p; S_.own.mat.push(m); } S_.mat = m; note('船身換成' + BK.MATS[m].name); return done('boatUp', 'mat', 1); },
  el(e) { if (!BK.EL.includes(e)) return no('沒有這種五行'); if (S_.el === e) return no('已經是' + e + '屬'); const p = pay(cost.el()); if (!p.ok) return p; S_.own.el = 1; S_.el = e; note('船心定為' + e + '屬'); return done('boatUp', 'el', 1); },
  colour(c) { for (const k in S_.col) if (k in c) { const v = c[k]; S_.col[k] = typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : v === null ? null : int(v, 0, 11, S_.col[k]); } return done(); },
  rename(n) { n = str(String(n || '').trim(), 6); if (!n) return no('給它一個名字吧'); if (n === S_.name) return { ok: true }; const first = !S_.seen.named; S_.name = n; S_.seen.named = 1; note(first ? '取名「' + n + '」' : '改名「' + n + '」'); return done(); },
  // 升階：評定夠、材料夠；付款與升階同一瞬間完成並存檔，之後才播那一幕
  grade() { if (!S_.have) return no('還沒有飛舟'); if (S_.grade > 3) return no('已經是天階'); const q = score(); if (q.total < q.need) return no('評定還差 ' + (q.need - q.total) + ' 分'); const from = clean(S_), p = pay(cost.grade()); if (!p.ok) return p; S_.grade++; S_.hp = 1; note('升為' + T.GN[S_.grade] + '階「' + BK.GRADES[S_.grade].hull + '」'); done('boatGrade', S_.grade); return { ok: true, from: spec(from), to: spec() }; },
  coreCraft() { const p = pay(T.CORECOST); if (!p.ok) return p; XX.townLife.give('q2_boat_core', 1); return { ok: true }; }
};
Object.defineProperty(XX, 'boat', { configurable: true, value: { T, A, give, migrate, past, spec, stats, score, maxScore, missing, cost, nextQ, lines, canPay: can, short, pay, nameOf, note, save, today, clean, fresh, canPut, q4,
  get s() { return S_; }, get have() { return S_.have; }, get grade() { return S_.grade; }, get name() { return S_.name || '無名小舟'; }, reload(q) { S_ = clean(q === undefined ? XX.save.get('boat') : q); XX.emit('boatChange'); return S_; } } });
let t = 0; XX.reg('tick', Object.assign(function boatCore(dt, rw) { if ((t -= rw || dt) > 0) return; t = 1.5; if (XX.state !== 'play') return; if (!S_.have) migrate(); else sync(); }, { label: 'boatCore' }));
})();
