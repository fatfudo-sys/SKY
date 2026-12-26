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
