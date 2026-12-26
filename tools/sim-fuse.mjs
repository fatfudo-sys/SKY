// 升品升階（材料、丹藥）的收益試算：真模組、真行情，不開瀏覽器。 node tools/sim-fuse.mjs
//   表一 買料來合再賣：假定每味都買得到（實際貨架少得多），每一味每一星最便宜的本錢（買或合）對上最好的賣價。 表二 自己採的、自己煉的三星拿去賣，與合過再賣相比。
//   表三 只靠採集，從凡品合到各階，每小時得多少、花多少靈石，和同等級平常走法相比。 表四 丹藥：煉幾爐抵一顆天品。
import { lab, rng } from './craft-lab.mjs';
const FILES = ['20-data.js', '21-gear-data.js', '84-a-variants.js', '84-gear-gen.js', '84-gear-name.js', '85-town-life.js', '92-0-craft-data.js', '92-a-stars.js', '92-b-craft-core.js', '92-c-pills.js', '92-d-forge.js', '92-e-0-fuse-data.js', '92-e-fuse.js', '93-gear-refine.js', '91-world-gather.js', '99-zdan.js'];
const L = lab({ files: FILES, seed: 7 }), { XX } = L, TL = XX.townLife, FU = XX.fuse, F = XX.fuseData, DAN = XX.dan, CR = XX.craft, V = DAN.value; if (L.errs.length) { console.log(L.errs); process.exit(1); }
const SELL = { mothDust: 26, craneFeather: 32, bloodSigil: 34, thunderAntler: 45, turtlePlate: 60, qilinScale: 160 }; for (const id in F.GRADE) if (!TL.items[id]) TL.items[id] = { name: id, kind: 'mat', sell: 30 }; for (const k in SELL) TL.items[k].sell = SELL[k];
const nm = id => TL.items[id].name, all = Object.keys(F.GRADE), COIN = new Set(['pill_01', 'tr_02', 'pill_11', 'pill_12', 'pill_13', 'pill_41']), r1 = v => Math.round(v * 10) / 10; let bad = 0;

// 表一：本錢＝買（價值 ×1.3，最深的折扣 ×.85、行情最低 ×.85；丹 ×1.25）或合；賣＝×.45（丹 ×.5）、五品銘牌 ×1.2、行情最高 ×1.2。只算得賣給丹房公會的
const buy = id => V(id) * (SR(id) ? 1.25 : 1.3) * .85 * .85, sell = id => (COIN.has(id) || F.GRADE[id] < 2 ? 0 : V(id) * (SR(id) ? .5 : .45) * 1.2 * 1.2); function SR(id) { return XX.stars.isPill(id); }
const dp = free => { const C = {}, how = {}; for (const id of all) { const g = !F.GATE[id] && !F.BREAK[id] && !F.QUEST[id] && !F.ONCE[id] && !F.NOOUT[id]; C[id] = [free && F.GRADE[id] === 1 ? 0 : !free && (g || id === 'tr_03') ? buy(id) : 1e9, 1e9, 1e9, 1e9]; how[id] = '買'; }
  for (let it = 0; it < 12; it++) { for (const id of all) if (!F.QUEST[id] && !F.BREAK[id]) for (let s = 1; s < 4; s++) C[id][s] = Math.min(C[id][s], 3 * C[id][s - 1] + FU.qCost(id, s));
    const T = (ids, out, k, w) => { const c = ids.reduce((s, i) => s + C[i][3], 0) + FU.gCost(FU.kindOf(out), F.GRADE[ids[0]]); if (c < C[out][k] - 1e-6) { C[out][k] = c; if (!k) how[out] = w; } };
    for (const r of F.RECIPES) { T(r.in, r.out, r.star, r.name); if (r.star) C[r.out][0] = Math.min(C[r.out][0], C[r.out][1]); } for (const id of all) if (!FU.barred(id, 'g') && !F.BYKEY[[id, id, id].join('+')]) T([id, id, id], FU.plainOf(FU.kindOf(id), F.GRADE[id], [id, id, id]), 0, nm(id) + '×3'); } return { C, how }; };
{ const A = dp(false), B = dp(true), row = []; for (const id of all) { if (!sell(id)) continue; const viaFuse = B.C[id][0] < 1e8 ? B.C[id][0] : null, p = sell(id) - Math.min(...[0, 1, 2, 3].map(s => A.C[id][s])), q = viaFuse == null ? null : sell(id) - viaFuse; row.push({ 品: F.NAMES[F.GRADE[id]], 東西: nm(id), 最高賣價: r1(sell(id)), 買或合的本錢: r1(A.C[id][0]), 淨: r1(p), '凡品當作不要錢時的靈石本錢': viaFuse && r1(viaFuse), '那時的淨': q == null ? null : r1(q) }); if (p > 0 || q > 0) bad++; }
  console.log('表一　買料來合再賣（靈石）；最賺的十二味。凡品大多用銅錢買，第二組把凡品當作不要錢'); console.table(row.sort((a, b) => Math.max(b.淨, b.那時的淨 ?? -1e9) - Math.max(a.淨, a.那時的淨 ?? -1e9)).slice(0, 12)); console.log(bad ? '　！有 ' + bad + ' 味可以套利' : '　沒有一味能套利'); }

// 表二：手上已有三份三星時，直接賣和合了再賣（平常行情 ×1.05、三品銘牌 ×1.12）
{ const s1 = id => sell(id) / 1.44 * 1.18, T = []; for (const r of F.RECIPES) { const a = r.in.reduce((s, i) => s + s1(i), 0), b = s1(r.out), c = FU.gCost(r.kind, r.from); if (b) T.push({ 方: r.name, 階: r.from + '→' + r.to, 三份直接賣: r1(a), 合出來賣: r1(b), 合成費: c, '合比不合多': r1(b - c - a) }); }
  console.log('表二　三份三星在手：直接賣和合了再賣（靈石；丹房公會不收的算 0，它們只賣銅錢）'); console.table(T.sort((a, b) => b['合比不合多'] - a['合比不合多']).slice(0, 14)); }

// 表三：採集一小時（每次連走路 12 秒：花草竹、敲石、練樹各三分之一），全部合上去。掉落表照 85／91 兩檔
{ const T = [], HOURS = 40, N = 300; for (const lv of [1, 10, 20]) for (const lift of [false, true]) { const R = rng(lv + 5), pick = a => a[Math.floor(R() * a.length)], st = XX.worldGather.stats(lv), q = st.quality, rar = st.rarityMult; for (const k in TL.state.bag) { delete TL.state.bag[k]; delete TL.state.vr[k]; }
    XX.player.stones = 1e7; const direct = {}; for (let i = 0; i < N * HOURS; i++) { const u = R(), s = u < q.perf ? 3 : u < q.perf + q.sup ? 2 : u < q.perf + q.sup + q.fine ? 1 : 0; let id = null; const v = R(), m = i % 3; if (m === 0) id = i % 2 ? 'bamboo' : v < Math.min(.25, .05 * rar) ? 'tr_01' : pick(['herb', 'honeysuckle', 'mint']);
      else if (m === 1) { const a = Math.min(.16, .06 * rar), b = Math.min(.24, .1 * rar), c = Math.min(.26, .16 * (1 + (rar - 1) * .5)); id = v < a ? null : v < a + b ? pick(['tr_19', 'tr_22']) : v < a + b + c ? pick(['tr_18', 'tr_20']) : null; } else { const a = Math.min(.09, .03 * rar), b = Math.min(.14, .05 * rar), c = Math.min(.18, .07 * rar); id = v < a ? 'tr_21' : v < a + b ? 'tr_06' : v < a + b + c ? 'tr_01' : v < a + b + c + .12 ? 'herb' : null; }
      if (id) { const n = 1 + (R() < st.extraQtyChance ? 1 : 0) + (s === 3 ? 1 : 0); TL.give(id, n, s); const g = F.GRADE[id]; direct[g] = (direct[g] || 0) + n; } }
    const s0 = XX.player.stones, up = {}; for (let g = 1; g < 5; g++) { for (const r of F.RECIPES) if (r.from === g && r.start && r.kind === 'mat') { const a = FU.runRecipe(r.id, 'max', { raise: lift, reserve: 0 }); if (a.ok) up[g + 1] = (up[g + 1] || 0) + a.n; } for (let k = 0; k < 9; k++) { const a = FU.runPlain('mat', g, all, 'max', { raise: lift, reserve: 0 }); if (!a.ok) break; up[g + 1] = (up[g + 1] || 0) + a.n; } }
    const h = v => (v ? +(v / HOURS).toPrecision(2) : 0); T.push({ 採集等級: lv, 低星也往上合: lift ? '是' : '否', '直接採到 凡／靈／玄 每時': [1, 2, 3].map(g => Math.round(h(direct[g]))).join('／'), 合出靈: h(up[2]), 合出玄: h(up[3]), 合出地: h(up[4]), 合出天: h(up[5]), 每時花靈石: Math.round((s0 - XX.player.stones) / HOURS), '幾小時一份天品': up[5] ? r1(HOURS / up[5]) : '（' + HOURS + ' 小時沒有）' }); }
  console.log('表三　只靠採集往上合（每小時 300 次）'); console.table(T); console.log('　平常走法：十級可在丹宗買到天品鳳尾草（約 ' + Math.round(V('tr_12') * 1.3 * 2.4) + ' 靈石，每輪一份）；二十級走一趟祕境第二、三重必得一份天品，四品田一塊約五十分鐘收一到兩份，青州靈脈另有採點。'); }

// 表四：丹藥
{ const T = []; for (const [lv, f, fire, rs] of [[5, 2, 2, 0], [10, 3, 4, 1], [15, 4, 6, 2], [20, 5, 9, 3]]) for (const st of [0, 3]) { const rec = {}; for (const r of CR.recipes) rec[r.id] = { s: rs, p: 0 }; CR._set({ alchemy: { lv, furnaceLv: f, fire: { lv: fire, xp: 0 }, pity: 0 }, rec }); CR.setPlace('alchemy', { gate: () => ({ ok: true, fee: 0 }), bonus: () => ({ place: 5, badge: 0 }), title: () => '' }); XX.player.stones = 1e8;
    const R = { 5: ['alc_08'], 10: ['alc_11'], 15: ['alc_14'], 20: ['alc_14'] }[lv][0], r = CR.rec(R); for (const [m] of r.mats) { TL.take(m, TL.has(m)); TL.give(m, 900, st); } const v = CR.preview(R), three = v.success.rate / 100 * v.lines[3] * (r.qty + v.out.extra), g = F.GRADE[r.out];
    T.push({ 煉丹等級: lv, 材料: st + '★', 丹: r.name, 每爐三紋顆數: +three.toFixed(2), 幾爐升一顆下一階: r1(3 / three), 升成: F.NAMES[g + 1], 三顆直接賣: Math.round(3 * sell(r.out) / 1.44 * 1.18), 升出來最好的賣價: Math.round(Math.max(...F.RECIPES.filter(q => q.in.every(i => i === r.out)).map(q => sell(q.out)), sell(F.PLAIN.pill[g + 1])) / 1.44 * 1.18), 升階費: FU.gCost('pill', g) }); }
  console.log('表四　丹藥：煉多少爐才湊得出三顆三紋（完美丹不計）'); console.table(T); }
process.exit(bad ? 1 : 0);
