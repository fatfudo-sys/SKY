#!/usr/bin/env node
// Contact sheets of the code-drawn equipment pictures (src/xx/86-g*.js; docs/modules/gearicons.md). No game, no build.
//   node tools/gear-icons.mjs [--cat sword,head] [--only 青鋒劍,巨闕|regex] [--grade 0,2,4] [--el fire+ice,wood] [--q 0,3,5] [--big 192] [--small 56] [--cols n]
//                             [--bg dark|paper|both] [--plain] [--fixed] [--all] [--plates] [--stress 120] [--file 86-g1-x.js] [--out sheet.png]
// Default: every base with its own painter. --all adds stand-ins, --grade / --el / --q give one row per base with those variants, --plain leaves the slot plate away,
// --fixed shows eq_* and woodSword, --plates only the slot frames, --stress fills a bag of n pieces through tag() and reports the slowest frame. Missing bases are always listed.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SRC = path.join(ROOT, 'src/xx'), A = {}, av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { const k = av[i].slice(2); A[k] = ['all', 'plain', 'fixed', 'plates', 'quiet'].includes(k) ? true : av[++i]; }
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch (e) { pw = createRequire('/home/user/SKY/')('playwright'); }
const files = fs.readdirSync(SRC).sort(), mods = files.filter(f => /^(21-gear-data|86-(a|a\d|b|c|e|f)-.*icons.*|86-g\w*-.*)\.js$/.test(f)).filter(f => !A.file || !/^86-g[1-9]/.test(f) || A.file.split(',').includes(f));
const items = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/icons-items.json'), 'utf8')), town = fs.readFileSync(path.join(SRC, '85-town-life.js'), 'utf8');
for (const m of town.matchAll(/^\s*(eq_\w+|woodSword):\s*\{(.*?)\}/gm)) { const v = k => (new RegExp('\\b' + k + ":\\s*'([^']*)'").exec(m[2]) || [])[1]; items[m[1]] = { name: v('name'), kind: v('kind'), slot: v('slot'), element: v('element'), desc: v('desc') }; }
const guard = setTimeout(() => { console.error('[gear-icons] timeout'); process.exit(2); }, 110000), br = await pw.chromium.launch(); let code = 0;
try {
  const page = await br.newPage({ viewport: { width: 1600, height: 900 } }); page.on('pageerror', e => { code = 1; console.error('[gear-icons] page error:', e.message); }); page.on('console', m => { if (m.type() === 'error') code = 1; if (['error', 'warning'].includes(m.type())) console.error('[gear-icons]', m.text()); });
  await page.setContent('<!DOCTYPE html><meta charset="utf-8"><body></body>');
  await page.evaluate(it => { window.XX = { townLife: { items: it }, logErr: (n, e) => console.error(n + ' ' + (e && e.stack || e)) }; }, items);
  for (const f of mods) await page.addScriptTag({ content: '(function(){"use strict";' + fs.readFileSync(path.join(SRC, f), 'utf8') + '\n})()\n//# sourceURL=xx/' + f });
  const info = await page.evaluate(async o => {
    const I = XX.gearIcons, B = XX.DB.gear.bases, split = s => s == null ? null : String(s).split(','), big = +o.big || 192, sm = +o.small || 56, grades = split(o.grade), els = split(o.el), quals = split(o.q), time = [];
    const list = []; if (o.fixed) for (const id in I.FIX) list.push({ id }); else for (const c in B) if (!o.cat || split(o.cat).includes(c)) B[c].forEach((b, i) => { const n = b.name, own = I.has({ cat: c, b: i, g: 1 }); if (o.only ? !(split(o.only).some(k => n === k || new RegExp(k).test(n))) : !own && !o.all) return; list.push({ c, i, b, own }); });
    if (o.stress) {
      const n = +o.stress, all = []; for (const c in B) B[c].forEach((b, i) => all.push({ cat: c, b: i, g: (i * 7) % 5, q: i % 6, els: i % 3 ? ['fire'] : [] })); const pick = Array.from({ length: n }, (_, i) => all[(i * 37) % all.length]);
      I.clear(); const t0 = performance.now(), h = document.createElement('div'); h.innerHTML = pick.map(s => I.tag(s, 56, { plate: true })).join(''); document.body.append(h); const html = performance.now() - t0; let last = performance.now(), worst = 0, f = 0;
      await new Promise(r => { const step = () => { const t = performance.now(); worst = Math.max(worst, t - last); last = t; f++; h.querySelector('canvas:not([data-ok])') ? requestAnimationFrame(step) : r(); }; requestAnimationFrame(step); }); const t1 = performance.now(), again = document.createElement('div'); again.innerHTML = pick.map(s => I.tag(s, 56, { plate: true })).join(''); document.body.append(again); I.fill(); await Promise.resolve(); await Promise.resolve();
      const second = performance.now() - t1; return { stress: { n, html, total: t1 - t0, frames: f, worst, second, stats: I.stats(), left: again.querySelectorAll('canvas:not([data-ok])').length } };
    }
    const paper = o.bg === 'paper', css = '<style>body{margin:0;background:#2b2320;color:#e8dcc0;font:11px "Noto Sans CJK TC",sans-serif}section{padding:10px;width:max-content;min-width:100%;box-sizing:border-box;display:grid;gap:8px 10px}section.p{background:#e9dcc0;color:#3a2c20}figure{margin:0}figcaption{white-space:nowrap;overflow:hidden}.r{display:flex;align-items:flex-end;gap:4px}h3{margin:0;grid-column:1/-1;font-size:14px}</style>'; document.body.innerHTML = css;
    if (o.plates) { const s = document.createElement('section'); s.style.gridTemplateColumns = 'max-content'; for (const px of [40, 48, 56, 64, 96]) { const r = document.createElement('div'); r.className = 'r'; for (const [g, q, h, e] of [[0, 0], [0, 1], [1, 2, 0, ['wood']], [1, 3], [2, 1, 0, ['ice']], [2, 4, 0, ['ice', 'fire']], [3, 2], [3, 5, 0, ['fire']], [4, 3, 1, ['metal']], [4, 5, 1, ['wind', 'lightning']]]) r.append(I.plate(px, { g, q, heir: h, els: e }).cloneNode()), r.lastChild.getContext('2d').drawImage(I.plate(px, { g, q, heir: h, els: e }), 0, 0); r.append(I.plate(px, { empty: true })); s.append(r); } document.body.append(s); return { n: 0, miss: I.missing(), time }; }
    const variants = grades || els || quals, V = []; for (const g of grades || [null]) for (const e of els || [null]) for (const q of quals || [null]) V.push({ g, e, q });
    const show = (sec, spec, sizes) => { const r = document.createElement('div'); r.className = 'r'; for (const s of sizes) { const t0 = performance.now(), fresh = !I.cached(spec, s), c = I.canvas(spec, s); if (fresh) time.push([performance.now() - t0, I.key(spec), c.width]); const k = document.createElement('canvas'), d = I.resolve(spec); k.width = k.height = s; const x = k.getContext('2d'), key = I.key(spec); if (o.plain) XX.itemIcons.engine.ext.g.draw(x, key, s); else XX.itemIcons.engine.ext.g.draw(x, key + '|' + d.q + (d.heir ? 1 : 0), s); r.append(k); } sec.append(r); };
    for (const bg of o.bg === 'both' ? ['dark', 'paper'] : [o.bg || 'dark']) { const s = document.createElement('section'); if (bg === 'paper') s.className = 'p'; const w = (big + sm + 14) * V.length; s.style.gridTemplateColumns = 'repeat(' + (+o.cols || Math.max(1, Math.floor(1580 / w))) + ',max-content)'; document.body.append(s); let cat = '';
      for (const L of list) { if (L.c && L.c !== cat && !o.only) { cat = L.c; const h = document.createElement('h3'); h.textContent = XX.DB.gear.categories[cat].name + ' ' + cat; s.append(h); } const f = document.createElement('figure'), row = document.createElement('div'); row.className = 'r'; f.append(row);
        for (const v of V) { const b = L.b || {}, base = L.id ? I.resolve(L.id) : { cat: L.c, b: L.i, g: b.heirloom ? 4 : (b.grades || [1])[0], els: b.element ? [b.element] : [] }; if (v.g != null) base.g = +v.g; if (v.e != null) base.els = v.e === '-' ? [] : v.e.split('+'); if (v.q != null) base.q = +v.q; show(row, base, [big, sm]); }
        const n = document.createElement('figcaption'); n.textContent = (o.only && L.c ? L.c + ' ' : '') + (L.id ? L.id + ' ' + I.resolve(L.id).name : L.i + ' ' + L.b.name + (L.own ? '' : '（通用）')); f.append(n); s.append(f); } }
    time.sort((a, b) => b[0] - a[0]); return { n: list.length, miss: I.missing(), time, stats: I.stats() };
  }, A);
  if (info.stress) { const s = info.stress; console.log(`[gear-icons] bag of ${s.n}: markup ${s.html.toFixed(1)} ms, all filled in ${s.total.toFixed(0)} ms over ${s.frames} frames, slowest frame ${s.worst.toFixed(1)} ms, reopened in ${s.second.toFixed(1)} ms (${s.left} left), cache ${s.stats.n} pictures ${(s.stats.bytes / 1e6).toFixed(1)} of ${s.stats.cap / 1e6} MB, cells ${(s.stats.cellBytes / 1e6).toFixed(1)} of ${s.stats.cellCap / 1e6} MB`); }
  else {
    const out = path.resolve(A.out || path.join(ROOT, '.shots/gear-icons.png')); fs.mkdirSync(path.dirname(out), { recursive: true }); await page.screenshot({ path: out, fullPage: true });
    const t = info.time, avg = t.reduce((a, b) => a + b[0], 0) / (t.length || 1); console.log(`[gear-icons] ${info.n} pieces → ${out}`); if (t.length) console.log(`[gear-icons] ${avg.toFixed(1)} ms average, slowest ${t.slice(0, 6).map(e => e[1] + ' ' + e[0].toFixed(1) + ' ms@' + e[2]).join(', ')}; ${(info.stats.bytes / 1e6).toFixed(1)} MB for ${info.stats.n} pictures`);
    if (!A.quiet) { const by = {}; for (const m of info.miss.bases) { const [c, n] = m.split(' '); if (!A.cat || A.cat.split(',').includes(c)) (by[c] = by[c] || []).push(n); } console.log('[gear-icons] no painter yet: ' + (Object.keys(by).length ? '' : 'none')); for (const c in by) console.log('  ' + c + ' (' + by[c].length + ') ' + by[c].join(' ')); if (info.miss.fixed.length) console.log('  fixed pieces borrowing a base: ' + info.miss.fixed.join(' ')); }
  }
} finally { clearTimeout(guard); await br.close(); }
process.exit(code);
