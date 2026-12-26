#!/usr/bin/env node
// Checks of the code-drawn equipment pictures (src/xx/86-g*.js; docs/modules/gearicons.md): coverage, distinctness inside a category, clean edges, paint time. No game, no build, about 30 s.
//   node tools/test-gear-icons.mjs [--cat sword,head] [--top 5] [--max .8] [--ms 0]
// Distinctness: every base is painted at 玄 without an element and without its plate, and compared at 56 px by outline (overlap of the solid shapes) and by drawing (correlation of light and dark),
// so a recoloured copy counts as the same picture. Cut off = more than 14 % of a side touched by solid colour. --max is the highest score allowed; --top prints the closest pairs. --ms n fails when the average paint time at 128 px is above n (0 = report only: it depends on the machine).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SRC = path.join(ROOT, 'src/xx'), A = {}, av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) A[av[i].slice(2)] = av[++i];
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch (e) { pw = createRequire('/home/user/SKY/')('playwright'); }
const mods = fs.readdirSync(SRC).sort().filter(f => /^(21-gear-data|86-(a|a\d|b|c|e|f)-.*icons.*|86-g\w*-.*)\.js$/.test(f));
const items = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/icons-items.json'), 'utf8')), town = fs.readFileSync(path.join(SRC, '85-town-life.js'), 'utf8'), fixed = [];
for (const m of town.matchAll(/^\s*(eq_\w+|woodSword):\s*\{(.*?)\}/gm)) { const v = k => (new RegExp('\\b' + k + ":\\s*'([^']*)'").exec(m[2]) || [])[1]; items[m[1]] = { name: v('name'), kind: v('kind'), slot: v('slot'), element: v('element') }; fixed.push(m[1]); }
let ok = 0, bad = 0; const t = (n, c, d) => { c ? ok++ : bad++; console.log((c ? '  ok   ' : '  FAIL ') + n + (d ? '  ' + d : '')); }, errs = [];
const guard = setTimeout(() => { console.error('timeout'); process.exit(2); }, 120000), br = await pw.chromium.launch();
try {
  const page = await br.newPage(); page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
  await page.setContent('<!DOCTYPE html><meta charset="utf-8"><body></body>');
  await page.evaluate(it => { window.XX = { townLife: { items: it }, logErr: (n, e) => console.error(n + ' ' + (e && e.stack || e)) }; }, items);
  for (const f of mods) await page.addScriptTag({ content: '(function(){"use strict";' + fs.readFileSync(path.join(SRC, f), 'utf8') + '\n})()' });
  const R = await page.evaluate(async ({ cats, fixed }) => {
    const I = XX.gearIcons, B = XX.DB.gear.bases, S = 56, out = { n: 0, miss: I.missing(), pairs: [], cut: [], time: [], faint: [], fixed: [] };
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true });
    const read = spec => { x.clearRect(0, 0, S, S); x.drawImage(I.canvas(spec, 128), 0, 0, S, S); return x.getImageData(0, 0, S, S).data; };
    for (const id of fixed) if (!I.has(id) || !I.canvas(id, 128)) out.fixed.push(id);
    for (const k in B) { if (cats && !cats.includes(k)) continue;
      const L = B[k].map((b, i) => { const spec = { cat: k, b: i, g: 2, els: [] }; let best = 1e9; for (let n = 0; n < 3; n++) { I.clear(); const t0 = performance.now(); I.canvas(spec, 128); best = Math.min(best, performance.now() - t0); } out.time.push([best, b.name]); out.n++;
        const d = read(spec), m = new Uint8Array(S * S), l = new Float32Array(S * S); let x0 = S, x1 = 0, y0 = S, y1 = 0, area = 0; const edge = [0, 0, 0, 0];
        for (let p = 0; p < S * S; p++) if (d[p * 4 + 3] > 190) { const u = p % S, v = p / S | 0; m[p] = 1; l[p] = .3 * d[p * 4] + .59 * d[p * 4 + 1] + .11 * d[p * 4 + 2]; area++; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); if (k !== 'mount' || v < S * .6) { if (!u) edge[0]++; if (u === S - 1) edge[1]++; } if (!v) edge[2]++; if (v === S - 1 && k !== 'mount') edge[3]++; }
        edge.forEach((n, j) => { if (n > S * .14) out.cut.push(k + ' ' + b.name + ' ' + ['left', 'right', 'top', 'bottom'][j] + ' ' + n); }); if (area < S * S * .08) out.faint.push(k + ' ' + b.name); return { n: b.name, m, l, cx: (x0 + x1) >> 1, cy: (y0 + y1) >> 1 }; });
      for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const a = L[i], b = L[j], dx = b.cx - a.cx, dy = b.cy - a.cy; let and = 0, or = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
        for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const p = v * S + u, q = (v + dy) * S + u + dx, ma = a.m[p], mb = u + dx >= 0 && u + dx < S && v + dy >= 0 && v + dy < S ? b.m[q] : 0; if (ma | mb) or++; if (ma & mb) { and++; const f = a.l[p], g = b.l[q]; sa += f; sb += g; saa += f * f; sbb += g * g; sab += f * g; } }
        const r = and ? (sab - sa * sb / and) / Math.sqrt(Math.max(1, (saa - sa * sa / and) * (sbb - sb * sb / and))) : 0, iou = and / or; out.pairs.push([iou * .6 + Math.max(0, r) * .4, k + ' ' + a.n + '／' + b.n, iou, r]); }
      await new Promise(r => setTimeout(r)); }
    out.pairs.sort((a, b) => b[0] - a[0]); out.time.sort((a, b) => b[0] - a[0]); return out;
  }, { cats: A.cat && A.cat.split(','), fixed });
  const max = +A.max || .8, near = R.pairs.filter(p => p[0] > max), avg = R.time.reduce((a, b) => a + b[0], 0) / R.time.length;
  t(`every base has its own painter (${R.n})`, !R.miss.bases.length, R.miss.bases.join(' '));
  t(`every fixed piece has a picture (${fixed.length})`, !R.fixed.length, R.fixed.join(' '));
  t('no painter error or warning', !errs.length, errs.slice(0, 3).join(' | '));
  t(`no two bases of a category alike (limit ${max})`, !near.length, near.map(p => p[1] + ' ' + p[0].toFixed(2)).join(', '));
  t('nothing cut off at the cell edge (shoulders of mounts may leave below)', !R.cut.length, R.cut.join(', ')); t('no picture too thin to read', !R.faint.length, R.faint.join(', '));
  t(`paint time at 128 px: ${avg.toFixed(1)} ms average, slowest ${R.time.slice(0, 4).map(e => e[1] + ' ' + e[0].toFixed(1)).join(', ')}`, !+A.ms || avg <= +A.ms);
  for (const p of R.pairs.slice(0, +A.top || 5)) console.log(`       closest: ${p[1]}  ${p[0].toFixed(2)} (outline ${p[2].toFixed(2)}, drawing ${p[3].toFixed(2)})`);
} finally { clearTimeout(guard); await br.close(); }
console.log(`[gear-icons] ${ok} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
