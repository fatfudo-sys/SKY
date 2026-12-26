// 從新人物的第一顆丹，到第一件地品裝備：用真的模組一爐一爐開，數出每一級要幾爐、多少靈石、多少料，看卡在哪裡。 node tools/sim-path.mjs [次數=12]
//   只算煉製本身。境界（地品要築基）、走路、打怪與劇情的時間不在裡面；材料當作「需要時就有」，用掉多少另外列出來，再按來處估計。
import { lab } from './craft-lab.mjs';
const N = +process.argv[2] || 12, FILES = ['20-data.js', '21-gear-data.js', '84-a-variants.js', '84-gear-gen.js', '84-gear-name.js', '85-town-life.js', '92-0-craft-data.js', '92-a-stars.js', '92-b-craft-core.js', '92-c-pills.js', '92-d-forge.js', '93-gear-refine.js', '99-zdan.js'];
const L = lab({ files: FILES, seed: 7 }), { XX } = L, CR = XX.craft, TL = XX.townLife, D = XX.craftData; if (L.errs.length) { console.log(L.errs); process.exit(1); }
XX.player.tier = 9; CR.setPlace('alchemy', { gate: () => ({ ok: true, fee: 0 }), bonus: () => ({ place: 0, badge: 0 }) }); CR.setPlace('forging', { bonus: () => ({ place: 0, badge: 0 }) });
const S = {}, add = (k, v) => { (S[k] = S[k] || []).push(v); }, avg = a => (a && a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), M = {};
/** 一路練到目標等級。pick(lv) 選這一級開哪一張方子；料以零星為主，兩成是一星 */
function climb(type, goal, pick, tag) {
  let n = 0, st = 0; CR._set({ [type]: { lv: 1, furnaceLv: 1, fire: { lv: 1, xp: 0 }, pity: 0 }, rec: {}, waste: [] }); let first = 0, lv = 1, inLv = 0, spent = 0, marks = {};
  while (CR.stats(type).lv < goal && n < 3000) {
    const s = CR.stats(type), id = pick(s.lv), r = CR.rec(id), need = D.FIRE_GATE[CR.gradeOf(r)]; XX.player.stones = 1e7; const s0 = XX.player.stones;
    while (CR.fire(type).lv < need) CR.feedFire(type, 'stone', 20); const f = CR.furnaceInfo(type); if (f.next && s.lv >= [0, 0, 4, 8, 13][f.next.lv - 1]) { for (const [m, q] of f.next.mats) { TL.give(m, q); if (tag) M['爐 ' + TL.iname(m)] = (M['爐 ' + TL.iname(m)] || 0) + q / N; } CR.upgradeFurnace(type); }
    for (const [m, q] of r.mats) { TL.give(m, q, Math.random() < .2 ? 1 : 0); if (tag) M[TL.iname(m)] = (M[TL.iname(m)] || 0) + q / N; }
    const x = CR.make(id, { auto: 'high' }, 1).results[0]; if (x.gear) TL.take(x.outId, 1); n++; inLv++; spent = s0 - XX.player.stones; st += spent; if (x.perfect && !first) first = n; const l = CR.stats(type).lv; marks[lv] = marks[lv] || { n: 0, st: 0 }; marks[lv].n++; marks[lv].st += spent; if (l > lv) { lv = l; inLv = 0; }
  }
  for (const k in marks) { add(type + k + 'n', marks[k].n); add(type + k + 's', marks[k].st); } add(type + 'N', n); add(type + 'S', st); add(type + 'P', first); return n;
}
const best = type => lv => CR.recipes.filter(r => r.type === type && !r.tool && !r.brk && r.reqLv <= lv).sort((a, b) => b.xp - a.xp)[0].id;
const gearPick = lv => 'frg_g_' + ['sword', 'head', 'jewel', 'body'][Math.floor(Math.random() * 4)] + '_' + [10, 6, 3, 1].reduce((a, q, i) => (a < 0 && lv >= q ? 3 - i : a), -1);
for (let i = 0; i < N; i++) { climb('alchemy', 10, best('alchemy')); climb('forging', 10, gearPick, 1); }
for (const t of ['alchemy', 'forging']) {
  console.log((t === 'alchemy' ? '煉丹' : '煉器') + ' 1 → 10 級：平均 ' + avg(S[t + 'N']).toFixed(0) + ' 爐、' + avg(S[t + 'S']).toFixed(0) + ' 靈石；第一件完美在第 ' + avg(S[t + 'P'].filter(x => x)).toFixed(0) + ' 爐（' + S[t + 'P'].filter(x => x).length + '/' + N + ' 次在十級前出現）');
  console.table(Array.from({ length: 9 }, (_, i) => ({ 級: i + 1, 爐: +avg(S[t + (i + 1) + 'n']).toFixed(1), 靈石: Math.round(avg(S[t + (i + 1) + 's'])) })));
}
console.log('煉器到十級用掉的料（平均）：' + Object.entries(M).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v.toFixed(0)).join('、'));
{ const r = CR.rec('frg_g_sword_3'); console.log('地品劍一爐：' + r.mats.map(([m, q]) => TL.iname(m) + '×' + q).join('、') + '，' + r.stones + ' 靈石，靈火 ' + D.FIRE_GATE[4] + ' 級'); }
