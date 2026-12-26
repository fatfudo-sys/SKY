// 洞府田地的收益檢查：照 docs/design/HOME_PLAN.md 第 11 節，用 95-farming.js 的真數字算各階一小時與一個遊戲日的收入。
//   node tools/home-econ.mjs            假設：每 visit 分鐘回家一趟，收完種滿、澆水；一半的田施肥；每塊田挑「每趟銅錢最多」的作物，同一種每日超過收購量就換下一種。
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../src/xx/95-farming.js', import.meta.url), 'utf8'), tl = fs.readFileSync(new URL('../src/xx/85-town-life.js', import.meta.url), 'utf8');
const CROPS = eval('({' + src.split('const CROPS = {')[1].split('\n};')[0] + '})'), POW = eval(src.match(/const POW = (\[.*?\])/)[1]), SOIL = eval(src.match(/SOIL = (\[.*?\])/)[1]);
const sell = id => { const m = new RegExp("\\b" + id + ":\\s*\\{[^\\n]*?sell: (\\d+)").exec(tl + src); return m ? +m[1] : 0; };
const VISIT = +process.argv[2] || 20, DAY = 60, HOUR = 60;
// 名稱, 田（品級:塊數）, 收購量（庫房）
const T = [['今天（舊版）：鎮西 4 塊', { 1: 4 }, 30], ['今天（舊版）：鎮西 8＋藥圃 6', { 1: 8, 2: 6 }, 30], ['木屋', { 1: 4 }, 30], ['黃階 剛搬入', { 1: 6 }, 30], ['黃階 滿', { 1: 4, 2: 4 }, 36], ['玄階 剛搬入', { 1: 6, 2: 6 }, 40], ['玄階 滿', { 2: 14, 3: 6 }, 45]];
const rows = []; for (const [name, F, lim] of T) {
  const old = name.startsWith('今天'), vis = DAY / VISIT; let coin = 0, seed = 0, fert = 0, xp = 0, h = 0, n = 0; const sold = {}; for (const g in F) n += F[g];
  for (let v = 0; v < vis; v++) for (const g of Object.keys(F).sort().reverse()) for (let i = 0; i < F[g]; i++) {
    let B = null; for (const c of Object.values(CROPS)) { if (c.tier > g || !sell(c.id)) continue; const rate = Math.min(4, SOIL[g] * 1.18 * 1.2 * (i % 2 ? 1.35 : 1) * 1.05), t = c.growSec / rate / 60; if (t > VISIT) continue; const q = (c.qty[0] + c.qty[1]) / 2, s = sold[c.id] || 0, k = s < lim ? 1 : s < lim * 2 ? .6 : .3, m = q * sell(c.id) * k - c.seedCost * .65; if (!B || m > B.m) B = { m, c, q, k }; }
    if (!B) continue; sold[B.c.id] = (sold[B.c.id] || 0) + B.q; coin += B.q * sell(B.c.id) * B.k; seed += B.c.seedCost * .65; if (i % 2) fert += 15; h++; xp += B.c.xp * POW[g] * (h <= 40 ? 1 : .3);
  }
  rows.push({ 階段: name, 田: n, 每日收成塊: h, 賣得銅錢: Math.round(coin), 種子: Math.round(seed), 花肥: fert, 每日淨銅錢: Math.round(coin - seed - fert), '每塊田・日': Math.round((coin - seed - fert) / n), 每日修為: Math.round(xp), 換了幾種: Object.keys(sold).length }); void old;
}
console.log('一個遊戲日＝現實一小時（田在離線時照長）；每 ' + VISIT + ' 分鐘回家一趟'); console.table(rows);

// ---- 地階：傀儡、靈渠、藥材賣靈石、訂單（第 11 節的上限：訂單 120、藥材約 1,100 靈石／遊戲日）----------------------------------------------------------------
//   藥材賣給丹師公會、丹宗：收購價＝物價 ×.45，賣一個跌 6%（最低四成；種得出來的藥材），市面上每種最多壓 12 個，每 20 分鐘遊玩消掉一半（穩定下來一輪收 6 個）。收購不看星等，所以有星的材料不會多賣。
{
  const SD = +/\.05 : (\.\d+)\) \* \(SV\.sold/.exec(fs.readFileSync(new URL('../src/xx/99-zdan.js', import.meta.url), 'utf8'))[1], HERB = ['tr_06', 'tr_05', 'tr_11', 'tr_10', 'tr_12'], CAP = 4, WALK = .42, PUP = { n: 2, per: 8 }, V11 = sell('tr_11') || 55, val = id => sell(id) || V11, KINDS = Object.values(CROPS);
  const day = (F, o) => {      // 一分鐘一步走一個遊戲日；o：{ canal, pup, visit 幾分鐘看一次, herb, away }
    const L = []; for (const g of Object.keys(F).sort().reverse()) for (let i = 0; i < F[g]; i++) L.push({ g: +g, i, pup: o.pup && L.length < PUP.n * PUP.per, t: 0, c: null }); const R = { h: 0, ph: 0, xp: 0, coin: 0, seed: 0, st: 0, herb: {}, made: {}, cost: 0 }, sold = {}, lim = o.lim || 50, SV = {}, bag = {}; let rot = 0;
    const rate = (c, p) => Math.min(CAP, SOIL[p.g] * (p.i % 5 < 3 ? 1.35 : 1.18) * 1.2 * (p.i % 2 && !p.pup ? 1.35 : 1) * 1.05 * (1 + (o.canal || 0)) * (o.beast || 1)), qty = (c, p) => (c.qty[0] + c.qty[1]) / 2 + (p.g >= 3 ? 1 : p.g === 2 ? .45 : 0) + .1, back = p => Math.min(.5, .25 + .05 * p.g + .05);
    const choose = p => { let B = null; for (const c of KINDS) { if (c.tier > p.g) continue; const min = c.growSec / rate(c, p) / 60 + (p.pup ? WALK : 0), cyc = p.pup ? min : Math.ceil(min / o.visit) * o.visit, hb = HERB.includes(c.id); if (hb && !o.herb) continue; const pend = (bag[c.id] || 0) + L.filter(q => q.c && q.c.id === c.id).length * 2; const v = hb ? pend > 14 ? 0 : val(c.id) * .45 * .62 * 12 : sell(c.id) * ((sold[c.id] || 0) + pend < lim ? 1 : (sold[c.id] || 0) + pend < lim * 2 ? .6 : .3), m = (qty(c, p) * v - c.seedCost * (1 - back(p))) / cyc; if (!B || m > B.m) B = { m, c, min }; } return B; };
    for (let t = 0; t < DAY; t += .5) {
      if (t % 20 === 0) for (const id of HERB) SV[id] = { s: Math.floor((SV[id] ? SV[id].s : o.once ? 2 : 12) / 2), n: 0 };
      for (const p of L) { const come = p.pup || t % o.visit === 0; if (!come || o.away && !p.pup) continue; if (p.c && t >= p.t) { const c = p.c, q = qty(c, p), k = p.pup ? 'ph' : 'h'; R[k]++; R.xp += Math.max(6, c.xp * (.8 + POW[p.g] * .25)) * (R[k] <= 40 ? 1 : .3) * (p.pup ? .5 : 1); R.made[c.id] = (R.made[c.id] || 0) + q; if (HERB.includes(c.id)) bag[c.id] = (bag[c.id] || 0) + q; else { const s = sold[c.id] || 0; R.coin += q * sell(c.id) * (s < lim ? 1 : s < lim * 2 ? .6 : .3); sold[c.id] = s + q; } p.c = null; p.n = (p.n || 0) + 1; }
        if (!p.c && !(o.away && p.n >= 4)) { const B = choose(p); p.c = B.c; p.t = t + B.min; R.seed += B.c.seedCost * (1 - back(p)); if (p.i % 2 && !p.pup) R.seed += 15; } }
      if (t % 20 === 19.5 && (!o.once || t > 59)) for (const id of HERB) while ((bag[id] || 0) >= 1 && SV[id].s < 12) { R.st += Math.floor(val(id) * .45 * Math.max(.4, 1 - SD * SV[id].s)); SV[id].s++; SV[id].n++; bag[id]--; R.herb[id] = (R.herb[id] || 0) + 1; }
    } void rot; return R;
  };
  const A = { 2: 16, 3: 6 }, B = { 2: 8, 3: 16, 4: 4 }, out = []; for (const [n, F, o] of [['玄階 滿（對照）', { 2: 14, 3: 6 }, { lim: 45, visit: 20, herb: 1 }], ['地階 剛搬入 22 塊', A, { visit: 20, herb: 1 }], ['　＋靈渠', A, { visit: 20, herb: 1, canal: .24 }], ['　＋靈渠＋傀儡', A, { visit: 20, herb: 1, canal: .24, pup: 1 }], ['地階 滿 28 塊', B, { visit: 20, herb: 1 }], ['　＋靈渠', B, { visit: 20, herb: 1, canal: .24 }], ['　＋靈渠＋傀儡', B, { visit: 20, herb: 1, canal: .24, pup: 1 }], ['　＋靈渠＋傀儡，一天只跑一趟丹師公會', B, { visit: 20, herb: 1, canal: .24, pup: 1, once: 1 }], ['　＋靈渠（潮蛟）＋傀儡', B, { visit: 20, herb: 1, canal: .24, pup: 1, beast: 1.04 }], ['　只種賣銅錢的', B, { visit: 20, canal: .24, pup: 1 }], ['　人不在（四輪就停）', B, { visit: 20, herb: 1, canal: .24, pup: 1, away: 1 }]]) { const r = day(F, o); out.push({ 階段: n, 自己收: r.h, 傀儡收: r.ph, 淨銅錢: Math.round(r.coin - r.seed), 種子花肥: Math.round(r.seed), 藥材靈石: r.st, 訂單上限: n.startsWith('玄') ? 60 : 120, 靈石合計: r.st + (n.startsWith('玄') ? 60 : 120), 修為: Math.round(r.xp) }); }
  console.log('地階：每 ' + 20 + ' 分鐘看一次田；藥材每輪都送去丹師公會賣（實際上人不會每輪都跑一趟）'); console.table(out); const one = out.find(r => r.階段.includes('一趟')).藥材靈石, hi = Math.max(...out.map(r => r.藥材靈石)); console.log('藥材靈石：一天賣一趟 ' + one + (one <= 1160 ? '（計畫估「約 1,100」）' : '（超過計畫的 1,100）') + '；每輪都跑一趟的天花板 ' + hi + '，由市價決定，田再多也不會更高');
}

// ---- 六個階段 × 三種玩法：整條路（木屋到天階）------------------------------------------------------------------------------------------------------------
//   輕鬆：一天回家一趟、賣一趟藥、訂單做一半；平常：20 分鐘一趟、一天賣兩趟；勤快：每輪都看、每輪都去賣，天階在外頭每 5 分鐘遠端收種。
//   傀儡（地、天）種藥材；天階傀儡二級四具各 10 塊；靈渠 +24%。星等照採集品質的機率（採集十級）粗估；三合升品：三份同星合成一份高一星，換算成三星材料。
//   藥材市價：99-zdan.js 的收購（每賣一個跌 DROP、最低四成、每種每輪最多壓 12 個、每輪回一半）；數字直接從程式讀，改了那邊這裡跟著變。
{
  const zd = fs.readFileSync(new URL('../src/xx/99-zdan.js', import.meta.url), 'utf8'), m = /const sat = Math\.max\((\.\d+), 1 - \(.*?\.05 : (\.\d+)\) \*/.exec(zd), FLOOR = +m[1], DROP = +m[2], HERB = ['tr_06', 'tr_05', 'tr_11', 'tr_10', 'tr_12'], KINDS = Object.values(CROPS), STAR = [.62, .25, .10, .03], CAPQ = [0, 0, 60, 120, 180];
  const P = { 輕鬆: { visit: 60, sell: 1, ord: .5 }, 平常: { visit: 20, sell: 2, ord: 1 }, 勤快: { visit: 20, sell: 3, ord: 1, far: 5 } };
  const S_ = [['木屋', 0, { 1: 4 }, 30], ['黃階', 1, { 1: 4, 2: 4 }, 36], ['玄階', 2, { 2: 14, 3: 6 }, 45], ['地階', 3, { 2: 8, 3: 16, 4: 4 }, 50, 16], ['天階 剛搬入', 4, { 3: 20, 4: 12 }, 60, 32], ['天階 滿', 4, { 3: 12, 4: 28 }, 60, 40]], out = [], days = 6;
  for (const [n, no, F, lim, pn = 0] of S_) for (const who in P) {
    const o = P[who], L = [], R = { h: 0, ph: 0, xp: 0, coin: 0, seed: 0, st: 0, star: 0, trips: 0 }, SV = {}, bag = {}; for (const g of Object.keys(F).sort().reverse()) for (let i = 0; i < F[g]; i++) L.push({ g: +g, i, pup: L.length < pn, t: 0, c: null }); for (const h of HERB) SV[h] = 0;
    for (let d = 0; d < days; d++) { const sold = {}, D = { h: 0, ph: 0 }; let stars = 0;
      for (let t = 0; t < DAY; t += .5) {
        if (t % 20 === 0) for (const h of HERB) SV[h] = Math.floor(SV[h] / 2); const visit = no >= 4 && o.far || o.visit, own = t % visit === 0; if (own) R.trips++;
        for (const p of L) { if (!(p.pup || own)) continue; const rate = c => Math.min(4, SOIL[p.g] * (p.i % 5 < 3 ? 1.35 : 1.18) * 1.2 * (p.i % 2 && !p.pup ? 1.35 : 1) * 1.05 * (no >= 3 ? 1.24 : 1)), qty = c => (c.qty[0] + c.qty[1]) / 2 + (p.g >= 3 ? 1 : p.g === 2 ? .45 : 0) + .1, back = Math.min(.5, .30 + .05 * p.g);
          if (p.c && d * DAY + t >= p.t) { const c = p.c, k = p.pup ? 'ph' : 'h', q = qty(c); D[k]++; R[k]++; const x = Math.max(6, c.xp * (.8 + POW[p.g] * .25)) * (D[k] <= 40 ? 1 : .3) * (p.pup ? .5 : 1); R.xp += x; if (HERB.includes(c.id)) { bag[c.id] = (bag[c.id] || 0) + q; stars += q; } else { const s = sold[c.id] || 0; R.coin += q * sell(c.id) * (s < lim ? 1 : s < lim * 2 ? .6 : .3); sold[c.id] = s + q; } p.c = null; }
          if (!p.c) { let B = null; for (const c of KINDS) { if (c.tier > p.g) continue; const min = c.growSec / rate(c) / 60 + (p.pup ? .42 : 0), cyc = p.pup ? min : Math.ceil(min / visit) * visit, hb = HERB.includes(c.id), pend = (bag[c.id] || 0) + L.filter(q => q.c && q.c.id === c.id).length * 2, lot = o.sell * 7, v = hb ? pend > lot ? 0 : (sell(c.id) || 55) * .45 * .62 * 12 : sell(c.id) * ((sold[c.id] || 0) + pend < lim ? 1 : (sold[c.id] || 0) + pend < lim * 2 ? .6 : .3), m = (qty(c) * v - c.seedCost * (1 - back)) / cyc; if (!B || m > B.m) B = { m, c, min }; } p.c = B.c; p.t = d * DAY + t + B.min; R.seed += B.c.seedCost * (1 - back) + (p.i % 2 && !p.pup ? 15 : 0); } }
        const slot = o.sell === 3 ? t % 20 === 19.5 : o.sell === 2 ? t === 19.5 || t === 59.5 : t === 59.5; if (slot) for (const h of HERB) while ((bag[h] || 0) >= 1 && SV[h] < 12) { R.st += Math.floor((sell(h) || 55) * .45 * 1.025 * Math.max(FLOOR, 1 - DROP * SV[h])); SV[h]++; bag[h]--; }
      }
      R.star += stars * (STAR[1] / 9 + STAR[2] / 3 + STAR[3]);      // 一星九份、二星三份合一份三星
    }
    const v = k => Math.round(R[k] / days); out.push({ 階段: n, 玩法: who, 自己收: v('h'), 傀儡收: v('ph'), 看田次數: v('trips'), 淨銅錢: v('coin') - v('seed'), 藥材靈石: v('st'), 訂單靈石: Math.round(CAPQ[no] * o.ord), 靈石合計: v('st') + Math.round(CAPQ[no] * o.ord), 修為: v('xp'), 三星藥材: +(R.star / days).toFixed(1), 剩下的藥: Math.round(Object.values(bag).reduce((a, b) => a + b, 0) / days) });
  }
  console.log('\n全程試算：六個遊戲日的平均；收購每賣一個跌 ' + (DROP * 100) + '%、最低 ' + FLOOR * 100 + '%'); console.table(out); const ms = [['黃階', 430], ['玄階', 1930], ['地階', 6300], ['天階', 18900]]; console.log('蓋滿要幾個遊戲日（只靠洞府收入；打怪、採礦、主線另計）'); console.table(ms.map(([a, c]) => Object.assign({ 階段: a, 費用: c }, Object.fromEntries(Object.keys(P).map(w => { const r = out.filter(q => q.階段.startsWith(a) && q.玩法 === w).pop(); return [w, r.靈石合計 ? +(c / r.靈石合計).toFixed(1) : '—']; })))));
}
