// 印出煉器會生出的名字，供人眼挑錯。 node tools/names-craft.mjs [幾個=200] [種子]
import { lab } from './craft-lab.mjs';
const N = +process.argv[2] || 200, { XX } = lab({ seed: +process.argv[3] || 7 }), GG = XX.gearGen, out = [], cats = XX.craft.gear.cats.map(c => c.id);
for (let i = 0; i < N; i++) { const g = Math.min(4, Math.floor(i / N * 5)), sp = GG.roll({ source: 'forge', cat: cats[i % cats.length], grade: g }); if (i % 9 === 0) sp.px = Math.floor(i * 7 % 24); sp.f = 1; out.push(XX.gearName.make(sp, 0)); }
for (let i = 0; i < out.length; i += 8) console.log(out.slice(i, i + 8).join('  '));
const all = new Set(); let n = 0; for (let i = 0; i < 40000; i++) { const sp = GG.roll({ source: 'forge', cat: cats[i % cats.length], grade: i % 5 }); all.add(XX.gearName.make(sp, 0)); n++; } console.log(n + ' 次共 ' + all.size + ' 個不同的名字');
