// 燈井的難度表：功力 26／34／44.5／50／65、三檔難度，一下占多少氣血、重招占多少、小兵／精英／首領要打幾秒。
//   node tools/modi-numbers.mjs [--floor 1] [--json]     公式與數字直接從原始檔取出來算（70-enemies、99-rz-n4-modi-run、99-rz-mz-e9-3-fight），改了那邊這裡就跟著變。
//   r = 主角的耐打程度 ÷ 同功力的標準；dps 照「同樣倍率」估（標準的人三秒打倒一個血刀手）。目標：一下約 2%（耐打的人；標準的人 7%，封頂 7／9／12%），重招 12／18／25%，首領 80／115／150 秒。
import fs from 'node:fs'; import { lab } from './craft-lab.mjs';
const src = f => fs.readFileSync(new URL('../src/xx/' + f, import.meta.url), 'utf8'), E = src('70-enemies.js'), N = src('99-rz-n4-modi-run.js'), B = src('99-rz-mz-e9-3-fight.js'), F3 = src('99-rz-mz-a3-foes.js');
// 從一段原始碼取出 head 開頭、括號配平的一塊
const cut = (s, head) => { const i = s.indexOf(head); if (i < 0) throw new Error('找不到 ' + head); let d = 0, j = i, q = ''; for (; j < s.length; j++) { const c = s[j]; if (q) { if (c === '\\') j++; else if (c === q) q = ''; continue; } if (c === "'" || c === '`' || c === '"') { q = c; continue; } if (c === '/' && s[j + 1] === '/') { j = s.indexOf('\n', j); if (j < 0) break; continue; } if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { d--; if (!d && (s[j + 1] === ';' || s[j + 1] === '\n' || s[j + 1] === ',')) { j++; break; } } else if (c === ';' && !d) break; } return s.slice(i, j); };
const num = (s, id, k, d) => { const i = s.indexOf(id), m = i < 0 ? null : new RegExp('[{ ,]' + k + ': *(-?[\\d.]+)').exec(s.slice(i, i + 400)); return m ? +m[1] : d; };
const XX = lab({ files: ['20-data.js'] }).XX, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const T = { hpA: num(E, 'const T = {', 'hpA'), hpB: num(E, 'const T = {', 'hpB'), hpC: num(E, 'const T = {', 'hpC'), hitPct: num(E, 'const T = {', 'hitPct'), eliteHp: num(E, 'const T = {', 'eliteHp'), eliteAtk: num(E, 'const T = {', 'eliteAtk') };
for (const k in T) if (!isFinite(T[k])) { const m = new RegExp('\\b' + k + ': *([\\d.]+)').exec(E); T[k] = m ? +m[1] : NaN; }
const core = new Function('XX', 'clamp', 'T', 'min', 'max', `const REF=[];${cut(E, 'REFX = p =>').replace(/^/, 'const ')};${cut(E, 'function refPlayer(lv)')};${cut(E, 'const hpBase')};${cut(E, 'const atkBase')};${cut(E, 'const lerpI')};return {refPlayer,hpBase,atkBase,lerpI};`)(XX, clamp, T, Math.min, Math.max);
const { DIF, TU } = new Function(`${cut(N, 'const DIF')};${cut(N, 'const TU').replace('MD.tune =', '')};return {DIF,TU};`.replace('MD.DIF =', ''))();
const R3 = /name: '精英'[^}]*?hp: ([\d.]+), atk: ([\d.]+)/.exec(E), rank = { hp: +R3[1], atk: +R3[2] };
const ref = p => core.lerpI(v => { const q = core.refPlayer(v); return q.hp * (1 + q.def / 100); }, p), hp = (p, k) => core.hpBase(p) * k, atk = (p, k) => core.lerpI(core.atkBase, p) * k;
const A = process.argv.slice(2), f = A.includes('--floor') ? +A[A.indexOf('--floor') + 1] : 1, FL = { 1: { base: 28, off: -.5, boss: 'mz_warden' }, 8: { base: 45, off: 1.2, boss: 'mz_shade' } }[f], bs = B.indexOf('ES.types.' + FL.boss), bh = num(B.slice(bs), 'name:', 'hp'), ba = num(B.slice(bs), 'name:', 'atk'), blade = { hp: num(F3, 'mz_blade: {', 'hp'), atk: num(F3, 'mz_blade: {', 'atk') };
export const rows = [];
for (const [p, r] of [[26, 1], [34, 1.4], [44.5, 12], [50, 4], [65, 4]]) for (let d = 0; d < 3; d++) for (const dr of [0, .5]) {
  const D = DIF[d], ep = Math.max(FL.base, p + FL.off), me = ref(p) * r / (1 - dr), ak = a => Math.min(clamp(r ** D.e / Math.sqrt(1 - dr), 1, TU.atkCap) * D.a, D.hit * me / a), dps = hp(p, blade.hp) / 3 * r, hk = (k, b) => k === 2 ? clamp(dps * D.boss / b, 1, TU.bossCap) : clamp((dps * D.T[k] / b) ** D.e, D.lo, TU.cap);
  const h0 = hp(ep, blade.hp), h1 = hp(ep, blade.hp) * T.eliteHp * rank.hp, a0 = atk(ep, blade.atk), a2 = atk(ep, ba) * T.eliteAtk * rank.atk, h2 = hp(ep, bh) * T.eliteHp * rank.hp, pc = v => +(v * 100).toFixed(1);
  rows.push({ 功力: p, 底子: '×' + r, 減傷: dr, 難度: D.name, 小兵一下: pc(a0 * ak(a0) / me), 首領一下: pc(a2 * ak(a2) / me), 重招: D.big.map(b => pc(b * Math.sqrt(1 - dr))).join('/'), 預警: D.warn, 小兵秒: +(h0 * hk(0, h0) / dps).toFixed(1), 精英秒: +(h1 * hk(1, h1) / dps).toFixed(0), 首領秒: Math.round(h2 * hk(2, h2) / dps) });
}
if (A.includes('--json')) console.log(JSON.stringify(rows)); else { console.log('第 ' + f + ' 層（數字是最大氣血的百分比；減傷 0 與 .5 各一列）'); console.table(rows); }
