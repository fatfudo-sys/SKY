#!/usr/bin/env node
// 證明「誰的手」（4.4）只有一種答案，而且怎麼玩都走得到。不開瀏覽器，幾秒跑完：  node tools/sim-spy.mjs [--v]     exit 1 = 有問題
//   讀的是遊戲真的在用的兩份檔案：src/xx/99-saga-4b-ch4.js 的資料、src/xx/99-sw-wei-2-clue.js 最上面的規則（XX.weiRule）。
//   一 推理：只用證物上寫得出來的事實（fact）列舉每一種「三個人、每人兩件」，看有幾種說得通。
//   二 判定：同樣每一種都交給遊戲的規則判，要跟推理的結果一模一樣。
//   三 死路：每一種放法都拿得回空的，從空的照任何次序都放得成答案；再亂玩三千次（亂看、亂放、亂交、道歉）。
//   四 字：每一種錯都有一句話可以說，那句話不說出是誰；每一件證物、每一個人都有字。
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), V = process.argv.includes('--v'), read = f => fs.readFileSync(path.join(ROOT, 'src/xx', f), 'utf8');
let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + n + (c && !V || x === undefined ? '' : '  → ' + JSON.stringify(x))); };

// ---- 把資料與規則拿出來 ----
const rounds = [], step = (k, a) => ({ k, a }), dsl = { look: {}, chapter: (ch, vol, name, o) => { rounds.push(Object.assign({ name }, o)); return {}; }, Z: (ext, at, t, o) => ({ k: 'ext', ext, at, t, o: o || {} }) };
for (const k of 'TLPWBDFQREXHG') dsl[k] = (...a) => step(k, a);
const XX = { weiRuleOnly: true, saga: { dsl, kind() { } } }, ctx = vm.createContext({ window: { XX }, XX, console });
vm.runInContext('(()=>{' + read('99-saga-4b-ch4.js') + '\n})()', ctx); vm.runInContext(read('99-sw-wei-2-clue.js'), ctx);
const R = XX.weiRule, Q = rounds.find(r => r.name === '誰的手'), O = Q && Q.steps.map(s => s.o).find(o => o && o.clues); if (!R || !O) { console.log('  FAIL 讀不到規則或資料'); process.exit(1); }
const W = O.who, C = O.clues, ID = C.map(c => c.id), by = Object.fromEntries(C.map(c => [c.id, c.fact || {}]));
console.log(`誰的手：${W.length} 個人、${C.length} 件證物，指 ${R.max(O)} 個人、每人 ${R.need(O)} 件`);

// ---- 一 推理 ----
// 一個人站得住腳，要兩件湊成一個完整的道理：
//   (1) 有一張寫了假話的紙，是他經手的；(2) 有另一件東西拆穿那一張紙，而且那件東西不是別人的不在場。
//   有東西替他說話（clears）的人不能指；沒有經手過假話的人不能指。
const solid = (w, a, b) => { const lie = [a, b].find(k => by[k].lie && by[k].by === w), o = lie === a ? b : a; return !!lie && by[o].breaks === lie && !C.some(c => c.fact.clears === w); };
const pairs = []; for (let i = 0; i < ID.length; i++) for (let j = i + 1; j < ID.length; j++) pairs.push([ID[i], ID[j]]);
const mk = (seen, put) => ({ seen: seen || ID.slice(), put: put || {}, bad: 0, sorry: null, heard: [], cmp: [] });
let all = 0, wrongSay = 0, names = 0; const logic = [], game = []; const says = new Set();
for (let a = 0; a < W.length; a++) for (let b = a + 1; b < W.length; b++) for (let c = b + 1; c < W.length; c++) for (const x of pairs) for (const y of pairs) { if (y.some(k => x.includes(k))) continue; for (const z of pairs) {
  if (z.some(k => x.includes(k) || y.includes(k))) continue; all++; const put = { [W[a]]: x, [W[b]]: y, [W[c]]: z };
  if (solid(W[a], ...x) && solid(W[b], ...y) && solid(W[c], ...z)) logic.push(put);
  const s = mk(null, put), r = R.hand(O, s); if (r.ok) game.push(put); else { if (!r.say || !r.at || s.bad !== 1) wrongSay++; says.add(r.say); if (W.some(w => O.answer[w] && r.say.includes(w))) names++; if (!!r.who !== !!s.sorry) wrongSay++; }
} }
const J = o => JSON.stringify(o); ok(`列舉 ${all} 種放法，說得通的只有一種`, logic.length === 1, logic.slice(0, 5)); ok('遊戲判對的也只有一種，而且是同一種', game.length === 1 && J(game) === J(logic), game.slice(0, 5));
const norm = o => J(Object.keys(o).sort().map(k => [k, o[k].slice().sort()])); ok('就是資料裡寫的答案', logic[0] && norm(logic[0]) === norm(O.answer), O.answer);
ok('每一種錯都指得出一件、說得出一句', !wrongSay, wrongSay); ok('那一句不說出犯事的人是誰', !names, [...says].filter(s => W.some(w => O.answer[w] && s.includes(w)))); if (V) console.log([...says].join('\n'));
// 少看一件也猜得到嗎：拿掉任何一件關鍵的，就湊不出三個人
for (const k of Object.values(O.answer).flat()) { const L = Object.keys(O.answer).every(w => pairs.some(p => !p.includes(k) && solid(w, ...p))); if (L) ok('沒有看過 ' + k + ' 也推得出來', false); } ok('六件關鍵證物，少一件都湊不成', true);
ok('寫假話的紙，就是第三次會標出來的那三張', J(ID.filter(k => by[k].lie)) === J(O.lie), O.lie);
ok('拆穿的那一件，跟假話放在一起看，都有一句話', O.lie.every(l => C.some(c => c.fact.breaks === l && R.link(O, c.id, l))), O.link);
ok('不犯事的三個人，每個都有東西替他說話，或有自己的筆跡可以對', W.filter(w => !O.answer[w]).every(w => C.some(c => c.fact.clears === w || c.fact.by === w && !c.fact.lie)));

// ---- 二 死路。不管放成什麼樣子，都能一件一件拿下來回到空的（沒放滿的樣子都是放滿的一部分，所以查放滿的就夠了）；從空的，照任何次序都放得成答案 ----
{ let n = 0, stuck = 0, over = 0; const T = pairs, one = (put) => { const c = mk(null, put), L = Object.values(put).flat(); for (const k of L) { n++; if (!R.put(O, c, k, null)) stuck++; if (Object.values(c.put).some(v => !v.length)) over++; } if (Object.keys(c.put).length) stuck++; };
  for (let a = 0; a < W.length; a++) for (let b = a + 1; b < W.length; b++) for (let c = b + 1; c < W.length; c++) for (const x of T) for (const y of T) { if (y.some(k => x.includes(k))) continue; for (const z of T) if (!z.some(k => x.includes(k) || y.includes(k))) one({ [W[a]]: x.slice(), [W[b]]: y.slice(), [W[c]]: z.slice() }); }
  ok(`不管怎麼放都拿得回來（${n} 個動作）`, !stuck && !over, [stuck, over]);
  const want = Object.entries(O.answer).flatMap(([w, L]) => L.map(k => [k, w])), perm = L => (L.length < 2 ? [L] : L.flatMap((x, i) => perm([...L.slice(0, i), ...L.slice(i + 1)]).map(r => [x, ...r]))); let m = 0, f = 0; for (const o of perm(want)) { m++; const c = mk(null, {}); for (const [k, w] of o) if (!R.put(O, c, k, w)) f++; if (!R.right(O, c)) f++; } ok(`答案的六件，${m} 種次序都放得進去`, !f, f);
  { const c = mk(null, {}); for (const k of ['A', 'B', 'C']) R.put(O, c, k, W[0]); let e = R.put(O, c, 'C', W[0]); e = e || (R.put(O, c, 'C', W[1]), R.put(O, c, 'D', W[2]), R.put(O, c, 'E', W[3])); ok('一個人最多兩件，最多三個人；滿了會說原因', !e && !!R.why(O, c, 'E', W[3]) && !!R.why(O, c, 'E', W[0]), c.put); } }

// ---- 三 亂玩：亂看、亂放、亂交，錯了去道歉；最後照推理放一次一定過 ----
let s0 = 12345; const rnd = n => (s0 = (s0 * 1103515245 + 12345) & 0x7fffffff) % n; let stuck = 0, marks = {}, handed = 0;
for (let g = 0; g < 3000; g++) {
  const c = mk([]); for (let i = 0; i < 160; i++) { const a = rnd(5); if (a === 0) { const k = ID[rnd(ID.length)]; if (!c.seen.includes(k)) c.seen.push(k); } else if (a < 4) { const k = ID[rnd(ID.length)], w = rnd(6) ? W[rnd(W.length)] : null; R.put(O, c, k, w); } else if (c.sorry) c.sorry = null; else if (R.full(O, c)) { handed++; if (R.hand(O, c).ok) break; } }
  c.sorry = null; for (const k of ID) if (!c.seen.includes(k)) c.seen.push(k); for (const k of ID) R.put(O, c, k, null); for (const w in O.answer) for (const k of O.answer[w]) if (!R.put(O, c, k, w)) stuck++; const r = R.hand(O, c); if (!r.ok) stuck++; const m = R.mark(c); marks[m] = (marks[m] || 0) + 1;
}
ok(`亂玩三千次、亂交 ${handed} 次，最後都還解得開`, !stuck, [stuck, marks]); ok('旗標 1／2／3 都出現過，不會有別的', J(Object.keys(marks)) === J(['1', '2', '3']), marks); ok('兩次、三次之後有提示', O.hint.length >= 2);

// ---- 四 字 ----
ok('每件證物：名字、樣子、字、再看一眼', C.every(c => c.name && c.art && c.text && c.more), C.filter(c => !c.art || !c.more).map(c => c.id)); ok('每件證物都有地方可以看到', C.every(c => c.at || c.npc || c.tail)); ok('六個人都問得到話，都記得下來', W.every(w => { const t = O.talk[w]; return t && t.at && t.duty && t.ask && t.say.length && t.note; })); ok('冤枉了誰，那個人都有話說', W.filter(w => !O.answer[w]).every(w => O.sorry[w])); ok('查看的名字裡不說結論', !C.some(c => /假|說謊|奸/.test(c.name + arr(c.text).join('') + c.more)));
function arr(t) { return Array.isArray(t) ? t : [t]; }
console.log(bad ? `${bad} 項不對` : '只有一種答案，沒有死路'); process.exit(bad ? 1 : 0);
