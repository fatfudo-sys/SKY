// 99-zdan.js — 丹道：丹藥五品（凡、黃、玄、地、天）、四處爐火、丹師銘牌考核、託煉、丹單、丹藥與藥材買賣。
//   爐火：鎮上回春堂＝凡品；宗門丹峰＝黃、玄品；青州城丹師公會＝地品；丹宗（丹霞谷碧竹丹宗）＝天階，天下只此一處。
//         隨身小爐（按 L）處處可用，只煉得動凡品。低品可在高品的爐上煉。
//   市價：每 20 分鐘遊玩時間換一次行情與貨架；賣得多價就跌。任何一處的收購價都低於任何一處的售價。
//   API XX.dan { venues, open(venue, tab), close(), here(), grade, badge, buy, sell, commission, order, exam…, price }；掛勾 XX.craft.setDan
const XX = window.XX; if (!XX || !XX.craft || !XX.townLife) return;
{
  const TL = XX.townLife, CR = XX.craft, C = XX.combat, P = S.player, PL = XX.player, QZ = XX.qingzhou, QM = XX.qingming, ES = XX.enemySys;
  const KEY = 'dan', PERIOD = 1200, TAU = Math.PI * 2;
  const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), rnd = Math.random;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const banner = (a, b) => { try { XX.ui.banner(a, b, 'gold'); } catch (e) { /* hud */ } };
  const iname = id => (TL.items[id] ? TL.items[id].name : id), has = id => TL.has(id) | 0;
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
  for (const ev of ['danExam', 'danOrder', 'danTrade']) if (XX.EVENTS.indexOf(ev) < 0) XX.EVENTS.push(ev);

  // ---------------------------------------------------------------------------------------------
  // 1. 品階、銘牌、爐火
  // ---------------------------------------------------------------------------------------------
  const GN = ['', '凡品', '黃品', '玄品', '地品', '天階'], GC = ['#9aa3a0', '#cfd6dc', '#e9cf7c', '#5cc4ff', '#b594ff', '#ffb35c'];
  const BADGE = [
    { n: '丹徒' }, { n: '凡品丹師', lv: 2, v: 'town', rep: 0, st: 40 }, { n: '黃品丹師', lv: 5, v: 'peak', rep: 0, st: 120 },
    { n: '玄品丹師', lv: 8, v: 'peak', rep: 4, st: 300 }, { n: '地品丹師', lv: 11, v: 'guild', rep: 12, st: 800 }, { n: '天階丹師', lv: 15, v: 'zong', rep: 30, st: 2000 }
  ];
  const FEE = [0, 0, 4, 12, 40, 120];                   // 爐火錢：銘牌未到該品時，每爐另收
  const V = {
    town: { n: '回春堂', full: '煙雨鎮・回春堂', npc: '葉郎中', max: 1, fire: 0, cur: '文', x: 14.7, z: -251.5, r: 13, rate: [0, 90], say: '「凡品的丹，我這小爐子還行。再往上，得上仙山。」',
      mats: [['herb', 10, 8], ['tr_01', 10, 15], ['honeysuckle', 8, 8], ['mint', 8, 6], ['toadVenom', 3, 26], ['it_27', 2, 70]], pills: [['pill_11', 6, 24], ['pill_12', 5, 56], ['pill_13', 5, 60], ['pill_41', 3, 95]] },
    peak: { n: '丹峰丹房', full: '雲夢宗・丹峰丹房', npc: '青藜長老', max: 3, fire: 3, cur: '靈石', x: -34, z: 3, r: 13, yaw: Math.PI / 2, rate: [0, 96, 74, 52], say: '「黃品養氣，玄品養神。丹峰的爐子，只給守得住火的弟子。」',
      mats: [['tr_01', 12], ['tr_02', 3], ['toadVenom', 4], ['tr_33', 3], ['tr_03', 1], ['tr_04', 1], ['tr_05', 2], ['it_27', 3], ['dan_page', 2]], pills: [['pill_14', 3], ['pill_16', 3], ['pill_b1', 3], ['pill_02', 1], ['pill_03', 1], ['pill_47', 2], ['pill_b2', 2]] },
    guild: { n: '丹師公會', full: '青州城・南市丹師公會', npc: '沈百味', max: 4, fire: 5, cur: '靈石', u: -262, v: 72, r: 13, yaw: Math.PI / 2, rate: [0, 98, 82, 60, 33], say: '「公會只認銘牌，不認門第。地品的爐，全青州除了丹宗，只有這一口。」',
      mats: [['tr_05', 4], ['tr_33', 4], ['tr_37', 2], ['tr_10', 2], ['tr_06', 1, 0, 1], ['mj_jade', 1, 0, 1], ['tr_50', 1, 0, 1], ['tr_45', 1, 0, 1], ['it_27', 4], ['dan_page', 2]], pills: [['pill_16', 4], ['pill_47', 3], ['pill_b2', 3], ['pill_45', 2], ['pill_06', 1], ['pill_b3', 2]] },
    zong: { n: '丹宗天爐', full: '丹宗・碧竹天爐', npc: '竹九齡', max: 5, fire: 8, cur: '靈石', reg: 'qz_danxia', at: [8, 3], r: 34, rate: [0, 98, 88, 68, 40, 20], say: '「天階丹要的不是火，是地脈。青州的地脈，只在我丹宗腳下開了一個口。」（丹霞谷）',
      mats: [['tr_10', 3], ['tr_05', 4], ['tr_46', 2], ['tr_12', 1, 0, 1], ['tr_47', 1, 0, 1], ['tr_50', 2, 0, 1], ['tr_45', 2, 0, 1], ['it_27', 4], ['dan_page', 3]], pills: [['pill_45', 3], ['pill_b3', 3], ['pill_08', 1], ['pill_b4', 1], ['pill_18', 1]] }
  };
  const VID = Object.keys(V), RARE = 2.4;
  for (const id of VID) V[id].id = id;
  { const g = V.guild; g.x = QM ? QM.O.x - g.u : 1e6; g.z = QM ? QM.O.z + g.v : 1e6; const r = QZ && QZ.region && QZ.region('qz_danxia'), z = V.zong; z.x = r ? r.x : 1e6; z.z = r ? r.z : 1e6; }
  const RX = CR.recipes.filter(r => r.type === 'alchemy'), RM = {}, OUT = {};
  for (const r of RX) { RM[r.id] = r; if (!OUT[r.out]) OUT[r.out] = r; }
  const gr = rec => CR.gradeOf(rec.id);

  // 增益丹
  Object.assign(TL.buffs, {
    dan_b1: { name: '疾風輕身', ch: '疾', dur: 600, mods: { move: 12 }, desc: '移動 +12%' },
    dan_b2: { name: '赤焰破軍', ch: '焰', dur: 600, mods: { physAtk: 10, spellAtk: 10 }, desc: '外功與法攻 +10%' },
    dan_b3: { name: '玄龜鎮岳', ch: '龜', dur: 600, mods: { hp: 12, dr: 5 }, desc: '氣血上限 +12%、減傷 +5%' },
    dan_b4: { name: '太清悟道', ch: '悟', dur: 900, mods: { allStat: 6, mpRegen: 40 }, desc: '全屬性 +6%、內力回復 +40%' }
  });
  { const N = { pill_b1: ['疾風輕身丹', 'dan_b1'], pill_b2: ['赤焰破軍丹', 'dan_b2'], pill_b3: ['玄龜鎮岳丹', 'dan_b3'], pill_b4: ['太清悟道丹', 'dan_b4'] };
    for (const k in N) if (!TL.items[k]) TL.items[k] = { name: N[k][0], kind: 'use', buff: N[k][1], desc: TL.buffs[N[k][1]].desc + '，持續 ' + TL.buffs[N[k][1]].dur / 60 + ' 分鐘' }; }

  // ---------------------------------------------------------------------------------------------
  // 2. 存檔
  // ---------------------------------------------------------------------------------------------
  let SV = null;
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d), obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  function load() {
    let v = null; try { v = XX.save.get(KEY, null); } catch (e) { v = null; } v = obj(v);
    SV = { b: clamp(num(v.b, 0) | 0, 0, 5), rep: Math.max(0, num(v.rep, 0) | 0), pt: Math.max(0, num(v.pt, 0)), cyc: num(v.cyc, -1) | 0, seed: num(v.seed, 0) || 1 + Math.floor(rnd() * 1e6), buy: obj(v.buy), sold: obj(v.sold), ord: obj(v.ord), ex: v.ex && BADGE[v.ex.g] ? { g: v.ex.g | 0 } : null, n: Math.max(0, num(v.n, 0) | 0) };
  }
  const save = () => { try { XX.save.set(KEY, SV); } catch (e) { /* storage */ } };
  load(); XX.on('saveModeChanged', load);
  let was = '';
  XX.on('state', n => { let raw = null; try { raw = XX.save.get(KEY, null); } catch (e) { raw = null; } if (!raw || n === 'title' || (was !== 'play' && was !== 'paused')) load(); was = n; });   // 換角色、重入仙途時重讀
  const lv = () => CR.stats('alchemy').lv;
  const title = l => (SV.b >= 5 && l >= 20 ? '丹聖' : BADGE[SV.b].n);

  // ---------------------------------------------------------------------------------------------
  // 3. 爐火與開爐條件（92-b-craft-core.js 的掛勾）
  // ---------------------------------------------------------------------------------------------
  const yOk = v => v.id === 'peak' ? P.y > 130 : v.id === 'town' ? P.y < 60 : P.y < 130;
  function here() { const IR = XX.interior; if (IR && IR.active) return V[IR.room.dan] || XX.home && XX.home.danVenue && XX.home.danVenue() || null;      // 在屋裡：看房間資料的 dan
    for (const id of VID) { const v = V[id]; if (hyp(P.x - v.x, P.z - v.z) < v.r && yOk(v)) return v; } return null; }
  const joined = () => { try { return !!TL.joined(); } catch (e) { return true; } };
  const usable = v => !!v && (v.id !== 'peak' || joined());
  const venuesFor = g => VID.filter(id => V[id].max >= g).map(id => V[id]);
  const whereText = recId => { const r = RM[recId], g = r ? gr(r) : 1; return g <= 1 ? '隨處可煉，按 L' : '須到' + venuesFor(g).map(v => ({ peak: '宗門丹峰', guild: '青州城丹師公會', zong: '丹宗（丹霞谷）' }[v.id])).join('、') + '開爐'; };
  function gate(rec) {
    const g = gr(rec), v = here(), top = usable(v) ? v.max : 1;
    if (g > Math.max(1, top)) return { ok: false, fee: 0, reason: GN[g] + '丹' + (v ? '這裡的爐火煉不動，' : '隨身小爐煉不動，') + whereText(rec.id) };
    return { ok: true, fee: g > 1 && SV.b < g ? FEE[g] : 0 };
  }
  const bonus = rec => { const v = here(); return { place: usable(v) ? v.fire : 0, badge: SV.b >= gr(rec) ? 2 * SV.b : 0 }; };
  CR.setDan({ gate, bonus, title });

  // ---------------------------------------------------------------------------------------------
  // 4. 行情
  // ---------------------------------------------------------------------------------------------
  const MATV = { herb: .4, tr_01: .8, honeysuckle: .4, mint: .3, toadVenom: 1.3, tr_02: 12, tr_03: 50, tr_04: 60, tr_07: 120, ration: .2, dan_page: 55 };   // 靈石計；其餘依 items.sell
  const val = {};
  function value(id) {
    if (val[id]) return val[id];
    const r = OUT[id];
    if (!r) return (val[id] = MATV[id] || Math.max(.2, (TL.items[id] && TL.items[id].sell) || 4));
    let c = r.stones; for (const [m, n] of r.mats) c += value(m) * n;
    return (val[id] = c / r.qty / (r.base / 100) * 1.6);
  }
  const COIN = { pill_01: 1, tr_02: 1, pill_11: 1, pill_12: 1, pill_13: 1, pill_41: 1 };       // 凡人鎮上用銅錢買得到的，不收靈石價，免得兩種錢互相套利
  const mats = {}; for (const r of RX) for (const [m] of r.mats) mats[m] = Math.max(mats[m] || 0, gr(r));
  const cyc = () => Math.floor(SV.pt / PERIOD);
  function roll() {                                      // 新一輪行情：貨架補滿、跌掉的價回一半、丹單換新
    const c = cyc(); if (c === SV.cyc) return false;
    const gap = Math.max(1, c - SV.cyc); SV.cyc = c; SV.buy = {};
    for (const k in SV.sold) { SV.sold[k] = Math.floor(SV.sold[k] / Math.pow(2, Math.min(gap, 6))); if (!SV.sold[k]) delete SV.sold[k]; }
    SV.ord = {}; for (const id of VID) SV.ord[id] = makeOrders(V[id]);
    save(); return true;
  }
  const flux = (v, id) => .85 + .35 * hash(SV.seed + '|' + SV.cyc + '|' + v.id + '|' + id);
  const disc = () => 1 - .03 * SV.b;                     // 銘牌折扣：至多 -15%
  const row = (v, id) => v.mats.concat(v.pills).find(w => w[0] === id);
  // 藥材的星等：每一輪約三成的貨是一星；公會與丹宗偶爾有二星。整輪同一味都是同一星，價錢跟著貴
  const STARK = [1, 1.45, 2.1], starOf = (v, id) => { if (!XX.stars || !XX.stars.able(id)) return 0; const h = hash(SV.seed + '*' + SV.cyc + v.id + id); return v.max >= 4 && h < .1 ? 2 : h < .34 ? 1 : 0; };
  function buyPrice(v, id) {
    const w = row(v, id); if (!w) return 0; const f = flux(v, id) * disc() * STARK[starOf(v, id)];
    if (v.cur === '文') return Math.max(1, Math.round(w[2] * f));
    return Math.max(1, Math.ceil(value(id) * (OUT[id] ? 1.25 : 1.3) * (w[3] ? RARE : 1) * f));
  }
  /** 任何一輪、任何銘牌裡最低的買價 */
  function lowPrice(v, id) { const w = row(v, id), f = .85 * (1 - .03 * (BADGE.length - 1)); if (!w) return 0; return Math.max(1, v.cur === '文' ? Math.round(w[2] * f) : Math.ceil(value(id) * (OUT[id] ? 1.25 : 1.3) * (w[3] ? RARE : 1) * f)); }
  const left = (v, id) => { const w = row(v, id), b = obj(SV.buy[v.id])[id] | 0; return w ? Math.max(0, w[1] - b) : 0; };
  const sellable = (v, id) => { const r = OUT[id], g = r ? gr(r) : mats[id]; if (!g || id === 'it_40' || !TL.items[id]) return false; if (v.cur === '文') return r ? g === 1 : !!v.mats.find(w => w[0] === id); return g >= 2 && g <= v.max && !COIN[id] && value(id) >= 5; };
  const SOLDMAX = 12;
  function sellPrice(v, id) {      // 每賣一個跌 5%；田裡種得出來的藥材跌 6%（tools/home-econ.mjs：讓洞府賣藥一天約 1,100 靈石）
    const sat = Math.max(.4, 1 - (OUT[id] || v.cur === '文' || !XX.farm || !XX.farm.crops[id] ? .05 : .06) * (SV.sold[id] | 0)), f = flux(v, id) * (1 + .04 * SV.b) * sat;
    if (v.cur === '文') { const w = row(v, id); return w ? Math.max(1, Math.floor(w[2] * .42 * f)) : 0; }
    return Math.max(1, Math.floor(value(id) * (OUT[id] ? .5 : .45) * f));
  }
  const purse = v => (v.cur === '文' ? TL.coins() : PL.stones | 0);
  const pay = (v, n) => { if (purse(v) < n) { toast(v.cur === '文' ? '銅錢不足（需 ' + n + ' 文）。' : '靈石不足（需 ' + n + '）。'); return false; } earn(v, -n); return true; };
  const earn = (v, n) => { if (v.cur === '文') TL.addCoins(n, 'dan'); else C.addStones(n); };
  function buy(vid, id) {
    const v = V[vid]; if (!v || !at(v)) return false; roll();
    if (left(v, id) < 1) { toast('這一輪的貨賣完了。'); return false; }
    const c = buyPrice(v, id); if (!pay(v, c)) return false;
    (SV.buy[vid] = obj(SV.buy[vid]))[id] = (SV.buy[vid][id] | 0) + 1; { const st = starOf(v, id); TL.give(id, 1, st); save(); XX.emit('danTrade', 'buy', id, c); toast('購得 ' + iname(id) + (st ? ' ' + '★'.repeat(st) : '') + '（−' + c + ' ' + v.cur + '）'); } return c;
  }
  const nextKey = id => Object.keys(TL.mix(id))[0] || '0', tagOf = (id, k) => (XX.stars ? XX.stars.tag(id, k) : '');      // 賣出與交付都先拿最尋常的那一份
  function sell(vid, id) {
    const v = V[vid]; if (!v || !at(v) || !sellable(v, id)) return false; roll();
    if ((SV.sold[id] | 0) >= SOLDMAX) { toast('市面上這味貨太多了，過一陣子再來。'); return false; }
    const c = sellPrice(v, id), k = nextKey(id); if (!TL.take(id, 1)) return false;
    SV.sold[id] = (SV.sold[id] | 0) + 1; earn(v, c); save(); XX.emit('danTrade', 'sell', id, c); toast('賣出 ' + iname(id) + tagOf(id, k) + '（+' + c + ' ' + v.cur + '）'); return c;
  }
  const at = v => usable(v) && here() === v;

  // ---------------------------------------------------------------------------------------------
  // 5. 丹單：各處求丹的人
  // ---------------------------------------------------------------------------------------------
  const WHO = { town: ['林大娘', '打漁的老周', '武館的小徒弟', '過路的鏢師', '客棧許掌櫃'], peak: ['外門弟子', '執法堂', '靈獸園師妹', '閉關的師叔', '庶務堂'], guild: ['州府捕快', '城東富商', '散修劉三', '鎮遠鏢局', '赤砂幫商隊'], zong: ['青嵐劍閣', '玄水宗', '翠微門', '御靈門', '一位不肯留名的前輩'] };
  function makeOrders(v) {
    const l = lv(); let pool = RX.filter(r => gr(r) <= v.max && gr(r) >= Math.max(1, v.max - 1) && !r.brk && r.out !== 'it_40' && !/^pill_0[1-4]$/.test(r.out) && (v.cur === '文' ? gr(r) === 1 : gr(r) > 1)).sort((a, b) => a.reqLv - b.reqLv);
    const can = pool.filter(r => r.reqLv <= l + 2); pool = can.length >= 2 ? can : pool.slice(0, 3);
    const out = [], used = {};
    for (let i = 0; i < 3; i++) {
      const h = k => hash(SV.seed + '#' + SV.cyc + v.id + i + k), rest = pool.filter(q => !used[q.id]), r = rest[Math.floor(h('r') * rest.length)]; if (!r) break; used[r.id] = 1;
      const n = 1 + Math.floor(h('n') * (gr(r) >= 4 ? 2 : 3)), w = row(v, r.out), lo = XX.prices && XX.prices.low(r.out), unit = v.cur === '文' ? Math.min((w ? w[2] : 30) * .8, lo ? lo.v - 1 : 1e9) : value(r.out) * .84;
      out.push({ p: r.out, n, pay: Math.max(1, Math.floor(unit * n)), who: WHO[v.id][Math.floor(h('w') * 5)], d: 0 });
    }
    return out;
  }
  function order(vid, i) {
    const v = V[vid]; if (!v || !at(v)) return false; roll(); const o = SV.ord[vid] && SV.ord[vid][i]; if (!o || o.d) return false;
    if (has(o.p) < o.n) { toast('還缺 ' + iname(o.p) + '（' + has(o.p) + '/' + o.n + '）'); return false; }
    TL.take(o.p, o.n); o.d = 1; const g = OUT[o.p] ? gr(OUT[o.p]) : 1; earn(v, o.pay); SV.rep += g; SV.n++; save();
    const x = CR.addXp('alchemy', 15 * g * o.n); XX.emit('danOrder', vid, o.p, o.n); toast('丹單交付：+' + o.pay + ' ' + v.cur + '・丹譽 +' + g + '・熟練度 +' + x.gain); return true;
  }

  // ---------------------------------------------------------------------------------------------
  // 6. 託煉：丹師開爐，成敗看天
  // ---------------------------------------------------------------------------------------------
  const comm = (v, r) => { const g = gr(r), mj = XX.mijing && XX.mijing.dan[r.out]; let rate = v.rate[g] || 0; if (rate && mj) rate = v.id === 'zong' ? mj.rate : Math.min(rate, mj.rate); return { rate, fee: v.cur === '文' ? 10 + r.stones * 2 : Math.round(r.stones * 1.2 + [0, 5, 20, 50, 60, 100][g]) }; };
  const lack = r => r.mats.filter(([m, n]) => has(m) < n);
  function commission(vid, rid, force) {
    const v = V[vid], r = RM[rid]; if (!v || !r || !at(v) || gr(r) > v.max) return null; const c = comm(v, r), miss = lack(r);
    if (miss.length) { toast('還缺：' + miss.map(m => iname(m[0])).join('、')); return null; }
    if (!pay(v, c.fee)) return null;
    for (const [m, n] of r.mats) TL.take(m, n);
    const ok = (force != null ? force : rnd() * 100) < c.rate; if (ok) TL.give(r.out, r.qty);
    try { XX.xvfx && XX.xvfx.alchemyFx && XX.xvfx.alchemyFx(XX.body || null, Math.min(3, gr(r)), ok, ok); } catch (e) { /* fx */ }
    const x = CR.addXp('alchemy', r.xp * .2);
    toast(ok ? v.npc + '開爐成丹：' + iname(r.out) + ' ×' + r.qty + '（旁觀火候，熟練度 +' + x.gain + '）' : '炸爐，藥材盡毀。（旁觀火候，熟練度 +' + x.gain + '）'); return { ok, rate: c.rate };
  }

  // ---------------------------------------------------------------------------------------------
  // 7. 考核：三問丹理，再開一爐
  // ---------------------------------------------------------------------------------------------
  const FIRE = [['爐火由紅轉青，該怎麼做？', '減柴壓火', ['添柴助火', '開蓋看丹', '念一遍口訣']], ['藥性相沖的兩味主藥，如何下爐？', '分先後，中間隔一味溫藥', ['一起下，速戰速決', '各煉一爐再捏在一起', '只下一味']], ['成丹前爐身輕鳴，代表什麼？', '丹氣將凝，不可驚動', ['爐子要裂了', '火太小', '有人在敲爐']], ['炸爐之後，第一件事是什麼？', '記下火候，再清爐', ['立刻再開一爐', '怪藥材不好', '把爐子賣掉']], ['藥材年份不足時，該如何補救？', '減少火力，拉長溫養', ['加倍火力', '多放水', '照常煉製']]];
  const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let QZQ = null;                                        // 進行中的筆試 { g, i, ok, list }
  function examWhy(g) { const b = BADGE[g]; if (!b || !b.n || g < 1) return '無此品'; if (SV.b >= g) return '已通過'; if (lv() < b.lv) return '煉丹須達 ' + b.lv + ' 級（現為 ' + lv() + ' 級）'; if (SV.rep < b.rep) return '丹譽須達 ' + b.rep + '（現為 ' + SV.rep + '；完成丹單可得）'; return ''; }
  function startExam(g) {
    if (examWhy(g) || !at(V[BADGE[g].v])) return false;
    const pool = shuf(RX.filter(r => gr(r) === g && r.out !== 'it_40')), all = Object.keys(mats), list = [];
    for (const r of pool.slice(0, 2)) { const good = r.mats[Math.floor(rnd() * r.mats.length)][0], bad = shuf(all.filter(m => !r.mats.some(k => k[0] === m))).slice(0, 3); list.push({ q: '煉「' + r.name + '」，下列哪一味是必需的？', a: iname(good), o: shuf([good].concat(bad)).map(iname) }); }
    const f = FIRE[Math.floor(rnd() * FIRE.length)]; list.push({ q: f[0], a: f[1], o: shuf([f[1]].concat(f[2])) });
    QZQ = { g, i: 0, ok: 0, list }; render(); return true;
  }
  function answer(k) {
    if (!QZQ) return false; const q = QZQ.list[QZQ.i], good = q.o[k] === q.a; if (good) QZQ.ok++; toast(good ? '答對了。' : '不對，應是「' + q.a + '」。'); QZQ.i++;
    if (QZQ.i >= QZQ.list.length) { const g = QZQ.g, ok = QZQ.ok >= 2; QZQ = null; if (ok) { SV.ex = { g }; save(); toast('筆試通過！請在此處親手煉成一爐' + GN[g] + '丹。'); } else toast('筆試未過，回去把丹方再看一遍吧。'); }
    render(); return good;
  }
  XX.on('craftDone', r => { try {
    if (!r || !r.success || !SV.ex) return; const rec = RM[r.recipeId], g = SV.ex.g; if (!rec || gr(rec) !== g || here() !== V[BADGE[g].v]) return;
    SV.ex = null; if (SV.b >= g) { save(); return; } SV.b = g; save(); C.addStones(BADGE[g].st); TL.give('it_27', 2);
    banner(BADGE[g].n, '丹師銘牌・' + V[BADGE[g].v].full); toast('獲頒「' + BADGE[g].n + '」銘牌：靈石 +' + BADGE[g].st + '、護爐穩火符 ×2'); XX.emit('danExam', g); render();
  } catch (e) { XX.logErr('dan.exam', e); } });

  // ---------------------------------------------------------------------------------------------
  // 8. 面板
  // ---------------------------------------------------------------------------------------------
  let el = null, on = false, VN = null, TAB = 'map';
  const TABS = [['map', '丹道'], ['ord', '丹單'], ['ref', '託煉'], ['buy', '買'], ['sell', '賣'], ['exam', '考核']];
  function ensure() {
    if (el) return el;
    const st = document.createElement('style');
    st.textContent = '#xxDan{position:fixed;inset:0;z-index:121;display:none;align-items:center;justify-content:center;background:rgba(6,10,9,.5);font-family:"Noto Serif TC","Songti TC",serif;color:#ece5d4}#xxDan.on{display:flex}' +
      '#xxDan .d-box{width:min(780px,95vw);max-height:88vh;display:flex;flex-direction:column;background:rgba(20,25,23,.97);border:1px solid rgba(226,198,131,.5);border-radius:12px;box-shadow:0 16px 50px rgba(0,0,0,.6)}' +
      '#xxDan .d-h{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.1)}#xxDan .d-h b{color:#f3dfb0;font-size:16px;letter-spacing:.08em}#xxDan .d-h .sp{flex:1}' +
      '#xxDan button{font-family:inherit;font-size:13px;color:#fff6dc;background:rgba(196,170,118,.2);border:1px solid rgba(226,198,131,.5);border-radius:6px;padding:5px 12px;cursor:pointer;white-space:nowrap}#xxDan button:hover{background:rgba(196,170,118,.36)}#xxDan button:disabled{opacity:.42;cursor:not-allowed}#xxDan button.on{background:#c4aa76;color:#1c1a14}' +
      '#xxDan .d-t{display:flex;gap:6px;flex-wrap:wrap;padding:10px 16px 0}#xxDan .d-b{padding:12px 16px 16px;overflow-y:auto;font-size:13px;line-height:1.6}#xxDan .d-r{display:flex;align-items:center;gap:10px;padding:8px 10px;margin-bottom:5px;border-radius:7px;background:rgba(255,255,255,.04)}#xxDan .d-r>div{flex:1;min-width:0}' +
      '#xxDan small{color:#b7b9ae;font-size:12px}#xxDan .g{font-size:12px;margin-right:6px}#xxDan .p{color:#9ad6ff;white-space:nowrap}#xxDan h4{margin:10px 0 6px;color:#f3dfb0;font-size:14px}#xxDan .no{color:#f0a08a}';
    document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'xxDan'; document.body.appendChild(el);
    el.addEventListener('click', e => {
      if (e.target === el) { close(); return; }
      const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
      if (d.x) close(); else if (d.tab) { TAB = d.tab; QZQ = null; } else if (d.buy) buy(VN, d.buy); else if (d.sell) sell(VN, d.sell); else if (d.ord) order(VN, +d.ord); else if (d.ref) commission(VN, d.ref);
      else if (d.exam) startExam(+d.exam); else if (d.ans) answer(+d.ans); else if (d.brew) { close(); CR.open('alchemy', d.brew === '1' ? null : d.brew); }
      if (on) render();
    });
    addEventListener('keydown', e => { if (on && e.code === 'Escape') { close(); e.stopPropagation(); } }, true);
    return el;
  }
  const tag = g => '<span class="g" style="color:' + GC[g] + '">[' + GN[g] + ']</span>';
  const pic = (id, k) => { const h = XX.itemPage ? XX.itemPage.icon(id, 40, k == null ? undefined : String(k)) : ''; return h ? '<span class="xx-bi" style="margin:0">' + h + '</span>' : ''; };
  const matLine = r => r.mats.map(([m, n]) => '<span class="' + (has(m) < n ? 'no' : '') + '">' + esc(iname(m)) + ' ' + has(m) + '/' + n + '</span>').join('、');
  const BODY = {
    map() {
      const st = CR.stats('alchemy'), nx = BADGE[SV.b + 1];
      return '<div class="d-r"><div><b>' + title(st.lv) + '</b>　煉丹 ' + st.lv + ' 級（' + (st.need ? st.xp + '/' + st.need : '滿級') + '）　丹譽 ' + SV.rep + '<br><small>' + (nx ? '下一面銘牌：' + nx.n + '——煉丹 ' + nx.lv + ' 級、丹譽 ' + nx.rep + '，到' + V[nx.v].full + '應考' : '五品銘牌俱全。') + '<br>銘牌：同品以下成功率 +' + 2 * SV.b + '%、免爐火錢、購物 −' + 3 * SV.b + '%、賣價 +' + 4 * SV.b + '%</small></div></div><h4>何處可煉何丹</h4>' +
        '<div class="d-r"><div>' + tag(1) + '隨身小爐<br><small>按 L，處處可用</small></div></div>' +
        VID.map(id => { const v = V[id], lo = id === 'town' ? 1 : id === 'peak' ? 2 : v.max; return '<div class="d-r"><div>' + (lo < v.max ? tag(lo) : '') + tag(v.max) + '<b>' + v.full + '</b>　' + v.npc + '<br><small>' + v.say + (id === 'peak' && !joined() ? '（入宗後開放）' : '') + '</small></div></div>'; }).join('') +
        '<h4>丹方</h4>' + RX.slice().sort((a, b) => gr(a) - gr(b) || a.reqLv - b.reqLv).map(r => '<div class="d-r"><div>' + tag(gr(r)) + esc(r.name) + ' <small>建議 ' + r.reqLv + ' 級　' + matLine(r) + '</small></div></div>').join('');
    },
    ord(v) { return '<small>有人等丹。交付得賞金、丹譽與熟練度；每輪行情換一批。</small>' + (SV.ord[v.id] || []).map((o, i) => { const r = OUT[o.p]; return '<div class="d-r">' + pic(o.p) + '<div>' + tag(r ? gr(r) : 1) + '<b>' + esc(iname(o.p)) + ' ×' + o.n + '</b><br><small>' + o.who + '所求　持有 ' + has(o.p) + '</small></div><span class="p">' + o.pay + ' ' + v.cur + '</span><button data-ord="' + i + '"' + (o.d || has(o.p) < o.n ? ' disabled' : '') + '>' + (o.d ? '已交付' : '交付') + '</button></div>'; }).join(''); },
    ref(v) { return '<small>由' + v.npc + '代煉，藥材自備，失敗則藥材盡毀。</small>' + RX.filter(r => gr(r) <= v.max).sort((a, b) => gr(b) - gr(a) || a.reqLv - b.reqLv).map(r => { const c = comm(v, r), me = CR.calcRate(r.id, { assist: 'none' }).rate; return '<div class="d-r">' + pic(r.out) + '<div>' + tag(gr(r)) + '<b>' + esc(r.name) + ' ×' + r.qty + '</b><br><small>' + matLine(r) + '<br>代煉 ' + c.rate + '%　自己煉 ' + me + '%</small></div><span class="p">' + c.fee + ' ' + v.cur + '</span><button data-ref="' + r.id + '"' + (lack(r).length || purse(v) < c.fee ? ' disabled' : '') + '>託煉</button><button data-brew="' + r.id + '">自煉</button></div>'; }).join(''); },
    buy(v) { const f = (h, L) => '<h4>' + h + '</h4>' + L.map(w => { const n = left(v, w[0]), c = buyPrice(v, w[0]), st = starOf(v, w[0]); return '<div class="d-r">' + pic(w[0], st) + '<div><b>' + esc(iname(w[0])) + '</b>' + (st ? ' <span style="color:#ffd05a">' + '★'.repeat(st) + '</span>' : '') + (w[3] ? ' <span class="no">稀</span>' : '') + ' <small>餘 ' + n + '　持有 ' + has(w[0]) + '<br>' + esc((TL.items[w[0]] || {}).desc || '') + '</small></div><span class="p">' + c + ' ' + v.cur + '</span><button data-buy="' + w[0] + '"' + (n < 1 || purse(v) < c ? ' disabled' : '') + '>' + (n < 1 ? '售罄' : '買') + '</button></div>'; }).join(''); return f('藥材', v.mats) + f('丹藥', v.pills); },
    sell(v) { const L = Object.keys(TL.state.bag).filter(id => has(id) > 0 && sellable(v, id)); return '<small>先賣最尋常的那一份；收購不看星與紋。賣得越多價越低，每輪行情回升一半。' + (v.cur === '文' ? '這裡只收凡品丹與尋常草藥。' : '這裡收黃品以上、' + GN[v.max] + '以下的丹藥與藥材。') + '</small>' + (L.length ? L.map(id => { const s = SV.sold[id] | 0, k = nextKey(id); return '<div class="d-r">' + pic(id, k) + '<div>' + (OUT[id] ? tag(gr(OUT[id])) : '') + '<b>' + esc(iname(id)) + '</b> <small>持有 ' + has(id) + (k !== '0' ? '　<span class="no">只剩有' + (OUT[id] ? '紋' : '星') + '的了，價錢一樣</span>' : '') + (s ? '　本輪已售 ' + s + '/' + SOLDMAX : '') + '</small></div><span class="p">' + sellPrice(v, id) + ' ' + v.cur + '</span><button data-sell="' + id + '"' + (s >= SOLDMAX ? ' disabled' : '') + '>賣一份</button></div>'; }).join('') : '<div class="d-r"><div>行囊裡沒有這裡收的東西。</div></div>'); },
    exam(v) {
      if (QZQ) { const q = QZQ.list[QZQ.i]; return '<h4>筆試・' + BADGE[QZQ.g].n + '（' + (QZQ.i + 1) + '/3，答對兩題通過）</h4><p>' + esc(q.q) + '</p>' + q.o.map((o, i) => '<div class="d-r"><div>' + esc(o) + '</div><button data-ans="' + i + '">選這個</button></div>').join(''); }
      return '<small>先答三問，再在此處親手煉成一爐同品的丹（藥材自備，失敗可再煉，不必重考筆試）。' + (v.id === 'zong' ? '開爐前先在圓樓租一間同品以上的丹房。' : '') + '</small>' + BADGE.map((b, g) => { if (!g || b.v !== v.id) return ''; const w = examWhy(g), p = SV.ex && SV.ex.g === g; return '<div class="d-r"><div>' + tag(g) + '<b>' + b.n + '</b><br><small>煉丹 ' + b.lv + ' 級、丹譽 ' + b.rep + '　賞 ' + b.st + ' 靈石' + (w ? '<br><span class="' + (SV.b >= g ? '' : 'no') + '">' + w + '</span>' : p ? '<br>筆試已過：請在此煉成任一' + GN[g] + '丹' : '') + '</small></div>' + (p ? '<button data-brew="1">開爐</button>' : '<button data-exam="' + g + '"' + (w ? ' disabled' : '') + '>應考</button>') + '</div>'; }).join('');
    }
  };
  function render() {
    if (!on) return; roll(); const v = VN ? V[VN] : null; if (!v) TAB = 'map';
    const old = el.querySelector('.d-b'), top = old && el.dataset.t === TAB ? old.scrollTop : 0; el.dataset.t = TAB;
    const m = Math.ceil((PERIOD - SV.pt % PERIOD) / 60);
    el.innerHTML = '<div class="d-box"><div class="d-h"><b>' + (v ? v.full : '丹道總覽') + '</b><small>' + (v ? v.npc + '　' : '') + '行情 ' + m + ' 分後更新</small><span class="sp"></span><span class="p">' + (v ? '持有 ' + purse(v) + ' ' + v.cur : '') + '</span>' + (v ? '<button data-brew="1">開爐煉丹</button>' : '') + '<button data-x="1">關閉</button></div>' +
      (v ? '<div class="d-t">' + TABS.map(t => '<button data-tab="' + t[0] + '" class="' + (t[0] === TAB ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div>' : '') + '<div class="d-b">' + BODY[TAB](v) + '</div></div>';
    if (top) el.querySelector('.d-b').scrollTop = top;
  }
  function open(vid, tab) {
    const v = vid ? V[vid] : null; if (v && !usable(v)) { toast('丹峰只為宗門弟子開爐，先拜入雲夢宗吧。'); return false; }
    if (v && here() !== v) { toast('離得太遠了。'); return false; }
    ensure(); VN = v ? vid : null; TAB = v ? tab || 'ord' : 'map'; QZQ = null; on = true; render(); el.classList.add('on'); return true;
  }
  function close() { on = false; QZQ = null; if (el) el.classList.remove('on'); }

  // ---------------------------------------------------------------------------------------------
  // 9. 人物、建築、地圖
  // ---------------------------------------------------------------------------------------------
  const MEN = {
    peak: { n: '青藜長老', title: '雲夢宗・丹峰長老', look: 'man,old,teal,topknot,staff', idle: ['「火是藥的影子。你盯著火，藥就跑不了。」', '「清荷那丫頭，炸了我七口爐子。第八口，她煉成了。」'] },
    guild: { n: '沈百味', title: '青州城・丹師公會分會長', look: 'man,stocky,ochre,bun,fan', idle: ['「凡、黃、玄、地、天，五品五塊牌。青州城裡掛得起地品的，一隻手數得完。」', '「行情一刻三變，手裡有丹，心裡不慌。」'] },
    zong: { n: '竹九齡', title: '碧竹丹宗宗主', look: 'man,old,white,topknot,staff', idle: ['「赤爐師弟開爐靠緣分，我開爐靠地脈。都不太可靠。」', '「天階丹成，山會響一聲。我守爐四十年，聽過九次。」'] }
  };
  const spot = id => {
    const v = V[id], m = MEN[id]; if (m.p) return m.p;
    if (id === 'zong') { const q = XX.saga && XX.saga.place ? XX.saga.place('qz_danxia:8,3') : { x: v.x + 8, z: v.z + 3 }; m.p = { x: q.x, z: q.z, yaw: Math.atan2(v.x - q.x, v.z - q.z) }; }
    else { const s = Math.sin(v.yaw), c = Math.cos(v.yaw); m.p = { x: v.x + 4.9 * s + 1.6 * c, z: v.z + 4.9 * c - 1.6 * s, yaw: v.yaw }; }
    m.p.y = XX.groundY(m.p.x, m.p.z, id === 'peak' ? 400 : id === 'zong' ? 400 : hAt(m.p.x, m.p.z) + 2); return m.p;
  };
  let sayN = 0;
  const service = id => [{ label: '丹藥・丹單・考核', pri: true, act: () => { setTimeout(() => { try { open(id); } catch (e) { XX.logErr('dan.open', e); } }, 60); return null; } }, { label: '開爐煉丹', act: () => { setTimeout(() => CR.open('alchemy'), 60); return null; } }];
  const talkTo = id => { const m = MEN[id]; return XX.ui.talk({ id: 'dan_' + id, seal: m.n[0], name: m.n, title: m.title, text: m.idle[sayN++ % m.idle.length] + '\n\n' + V[id].say, choices: service(id).concat([{ label: '離開', leave: true, act: () => null }]) }); };
  if (XX.ui && XX.ui.talk) { const t0 = XX.ui.talk; XX.ui.talk = function (d) { try { if (d && d.name === '葉郎中' && Array.isArray(d.choices) && here() === V.town && !d.choices.some(c => c && c.dan)) d.choices.unshift({ label: '丹藥・丹單・考核', dan: 1, act: service('town')[0].act }); } catch (e) { XX.logErr('dan.talk', e); } return t0.apply(this, arguments); }; }
  function rmFig(m) { const f = m.fig; m.fig = null; if (!f) return; f.dead = true; f.hide = true; const i = ES.figures.indexOf(f); if (i >= 0) ES.figures.splice(i, 1); }
  XX.onReady(function danInit() {
    const F = XX.playerFx; if (F && F.addInteractable) for (const id in MEN) { const p = spot(id); F.addInteractable({ id: 'dan_' + id, x: p.x, y: null, z: p.z, r: 3, prio: .9, label: '交談・' + MEN[id].n, onInteract: () => talkTo(id) }); }
  }, 'danInit');
  let slow = 0, st5 = 0;
  XX.tick.push(function danTick(dt) {
    if (XX.state === 'play') SV.pt += dt;
    if ((slow += dt) < .5) return; slow = 0;
    for (const id in MEN) { const m = MEN[id], p = spot(id), near = hyp(p.x - P.x, p.z - P.z) < 90 && Math.abs(p.y - P.y) < 90; if (near && !m.fig) { m.fig = ES.figure({ T: { model: 'human', hover: 0, far: 110 }, x: p.x, y: p.y, z: p.z, yaw: p.yaw, r: .42, h: 1.75, look: m.look, glow: 0, pose: 'idle', sc: 1 }); Object.assign(m.fig, { name: m.n, title: m.title, sagaFig: 1 }); ES.figures.push(m.fig); } else if (!near && m.fig) rmFig(m); }
    if (++st5 >= 60) { st5 = 0; save(); }
    if (on && VN && here() !== V[VN]) close();
  });

  if (XX.saga && XX.saga.blockers) XX.saga.blockers.push((x, z) => hyp(x - V.guild.x, z - V.guild.z) < 6.5);
  XX.arch && XX.arch.addBuilder && XX.arch.addBuilder('danfang', function danBuild(K) {
    const M = K.M, CC = K.C;
    for (const [id, name, tile, wall] of [['peak', '丹峰丹房', [.20, .36, .33], [.34, .22, .16]], ['guild', '丹師公會', [.24, .26, .30], [.40, .24, .16]]]) {
      const v = V[id]; if (Math.abs(v.x) > 1e5) continue; const y = id === 'peak' ? XX.groundY(v.x, v.z, 400) : hAt(v.x, v.z);
      K.beginChunk('dan:' + id, { far: 260, farLow: 200 });
      K.sub(v.x, y, v.z, v.yaw, () => {
        K.platform(-4.4, 4.4, -3.4, 3, .3, { sink: 2 });
        for (const sx of [-1, 1]) for (const sz of [-2.8, 2.4]) K.column(sx * 3.7, .3, sz, 3.7, .17, { col: wall });
        K.style(wall, M.WOOD, .04); K.detail(() => K.box(0, 3.75, -.2, 8.2, .3, 6, { bot: 1 }), D => D.ceil(3.75, -.2, 8.2, 6, .3, wall)); K.detail(() => K.box(0, .3, -2.9, 7.4, 3.4, .14), D => D.planks(0, .3, -2.9, 7.4, 3.4, .14, wall)); K.colBox(0, -2.9, 3.7, .15, 0, 0, 4);
        K.hipRoof(0, -.2, 5.3, 4.3, 4.05, 2.1, { tile });
        if (K.plaqueTry(name) >= 0) K.plaque(0, 3.45, 2.86, 2.3, .62, name, 0, 0);
        K.sub(0, .3, -.5, 0, () => {                      // 丹爐
          K.detail(() => { K.style([.44, .32, .17], M.GOLD, .04); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; K.cyl(Math.sin(a) * .62, 0, Math.cos(a) * .62, .09, .14, .6, 6); }
          K.lathe(0, .5, 0, [[.4, 0], [.92, .3], [1, .75], [.78, 1.15], [.86, 1.28], [.5, 1.6], [.16, 1.82], [.2, 1.98], [0, 2.14]], 12); }, D => D.stove(.5, .96));
          K.hearth(0, .46, .46); K.colCircle(0, 0, 1.05, -.3, 2.6); K.light(0, .7, 0, 7, [1, .55, .2], .9, 'lantern');
        });
        for (const s of [-1, 1]) K.sub(s * 2.75, .3, -2.35, 0, () => {     // 藥櫃
          K.detail(() => { K.style([.34, .22, .14], M.WOOD, .04); K.box(0, 0, 0, 1.6, 2.2, .7); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { K.style([.46 + (i + j) % 3 * .03, .31, .19], M.WOOD, .04); K.box(-.57 + i * .38, .16 + j * .4, .36, .32, .32, .05); K.style(CC.gold, M.GOLD); K.box(-.57 + i * .38, .29 + j * .4, .4, .06, .06, .04); } }, D => D.cabinet(1.6, 2.2, .7, 4, 5, [.34, .22, .14])); K.colBox(0, 0, .8, .35, 0, -.3, 2.2);
        });
      });
      K.endChunk();
    }
  });
  if (QZ && QZ.paintMap) { const p0 = QZ.paintMap; QZ.paintMap = function (g, sx, sy) { const r = p0.apply(this, arguments);
    try { for (const id of ['guild', 'zong']) { const v = V[id], m = QZ.mapXY(v.x, v.z), K = XX.mapInk; if (K && K.note) K.note('丹・' + v.n, m.x * sx, m.y * sy, '#8a3f0c', { p: 6, up: true }); } } catch (e) { XX.logErr('dan.map', e); }
    return r; }; }

  XX.dan = {
    venues: V, badges: BADGE, grades: GN, recipes: RX, open, close, isOpen: () => on, here: () => { const v = here(); return v ? v.id : null; }, venue: here, gate: id => gate(RM[id]), whereText, value, spot, talkTo,
    buy, sell, buyPrice: (v, id) => (roll(), buyPrice(V[v], id)), lowPrice: (v, id) => lowPrice(V[v], id), sellPrice: (v, id) => (roll(), sellPrice(V[v], id)), sellable: (v, id) => sellable(V[v], id), left: (v, id) => left(V[v], id), order, orders: v => (roll(), SV.ord[v]), commission, commInfo: (v, id) => comm(V[v], RM[id]), examWhy, startExam, answer,
    get quiz() { return QZQ; }, get state() { return SV; }, get badge() { return SV.b; }, load, save,
    debugSet(o) { Object.assign(SV, o); roll(); save(); render(); }
  };
}
