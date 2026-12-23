#!/usr/bin/env node
// Contact sheet of the code-drawn item pictures (src/xx/86-a*.js, 86-b-icons-*.js, 86-c-icons-*.js; docs/modules/icons.md).
// No game, no build: only the icon modules run in an empty page.
//   node tools/icons.mjs [--out sheet.png] [--only id,id…|regex] [--kind pill,brk…] [--big 128] [--cols 12] [--all] [--bg dark|paper] [--time]
// Default: every item with its own painter, at 56 px and at --big, with id and name. --all adds the items that still use the generic picture.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SRC = path.join(ROOT, 'src/xx');
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { const k = av[i].slice(2); A[k] = ['all', 'time'].includes(k) ? true : av[++i]; }
let require = createRequire(import.meta.url); let pw;
try { pw = require('playwright'); } catch (e) { pw = createRequire('/home/user/SKY/')('playwright'); }

const files = fs.readdirSync(SRC).sort(), mods = files.filter(f => /^86-(a|a\d|b|c|e|f)-.*icons.*\.js$/.test(f));
// names: tools/icons-items.json (dump of XX.townLife.items without equipment), plus a static read of the tables for newer items
const items = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/icons-items.json'), 'utf8')), re = /['"]?([\w]+)['"]?\s*(?::|=|\]\s*=)\s*\{\s*name:\s*'([^']+)',\s*kind:\s*'(\w+)'([^}]*)/g;
for (const f of files) { const t = fs.readFileSync(path.join(SRC, f), 'utf8'); let m; while ((m = re.exec(t))) { const s = /sell:\s*(\d+)/.exec(m[4]), d = /desc:\s*'([^']*)'/.exec(m[4]); if (!items[m[1]] && /^(pill|brk|treasure|use|mat|quest)$/.test(m[3])) items[m[1]] = { name: m[2], kind: m[3], sell: s ? +s[1] : undefined, desc: d ? d[1] : '' }; } }

const br = await pw.chromium.launch(); let code = 0;
try {
  const page = await br.newPage({ viewport: { width: 1600, height: 900 } }); page.on('pageerror', e => { code = 1; console.error('[icons] page error:', e.message); }); page.on('console', m => { if (m.type() === 'error') { code = 1; console.error('[icons]', m.text()); } });
  await page.setContent('<!DOCTYPE html><meta charset="utf-8"><body></body>');
  await page.evaluate(it => { window.XX = { townLife: { items: it }, logErr: (n, e) => console.error(n + ' ' + (e && e.stack || e)) }; }, items);
  for (const f of mods) await page.addScriptTag({ content: '(function(){"use strict";' + fs.readFileSync(path.join(SRC, f), 'utf8') + '\n})()\n//# sourceURL=xx/' + f });
  const info = await page.evaluate(o => {
    const I = XX.itemIcons, T = XX.townLife.items; let ids = [...new Set([...(o.all ? Object.keys(T) : []), ...I.ids()])];
    if (o.only) { const r = /^[\w,]+$/.test(o.only) && o.only.includes(',') ? null : new RegExp(o.only); ids = r ? ids.filter(i => r.test(i)) : o.only.split(','); }
    if (o.kind) ids = ids.filter(i => T[i] && o.kind.split(',').includes(T[i].kind));
    const B = +o.big || 128, GC = ['#8f8a82', '#6fa08a', '#7a8cc8', '#a87ac8', '#d8a03c'], bg = o.bg === 'paper' ? '#e9dcc0' : '#2b2320', tx = o.bg === 'paper' ? '#3a2c20' : '#e8dcc0', time = [];
    ids.slice(0, 3).forEach(i => I.canvas(i, 48));   // warm up
    let h = '<style>body{margin:0;padding:10px;background:' + bg + ';color:' + tx + ';font:11px "Noto Sans CJK TC",sans-serif;display:grid;gap:6px;grid-template-columns:repeat(' + (+o.cols || Math.max(1, Math.floor(1580 / (B + 72)))) + ',max-content)}figure{margin:0;width:' + (B + 64) + 'px}figcaption{white-space:nowrap;overflow:hidden}.r{display:flex;align-items:flex-end;gap:4px}.t{border-radius:4px}</style>'; document.body.innerHTML = h;
    for (const id of ids) { const t0 = performance.now(), c = I.canvas(id, B); time.push([performance.now() - t0, id]); const f = document.createElement('figure'), r = document.createElement('div'); r.className = 'r'; for (const [q, s] of [[c, B], [I.canvas(id, 56), 56]]) { const k = document.createElement('canvas'); k.width = k.height = s; k.className = 't'; const x = k.getContext('2d'), g = x.createLinearGradient(0, 0, 0, s), gc = GC[I.grade(id) - 1]; g.addColorStop(0, '#3c322e'); g.addColorStop(1, gc); x.globalAlpha = o.bg === 'paper' ? .35 : .8; x.fillStyle = g; x.fillRect(0, 0, s, s); x.globalAlpha = 1; x.imageSmoothingQuality = 'high'; x.drawImage(q, 0, 0, s, s); r.append(k); } f.append(r); const n = document.createElement('figcaption'); n.textContent = ((T[id] || {}).name || '?') + ' ' + id + (I.has(id) ? '' : ' (通用)'); f.append(n); document.body.append(f); }
    time.sort((a, b) => b[0] - a[0]); const all = Object.keys(T); return { n: ids.length, defined: I.ids().length, items: all.length, todo: all.filter(i => !I.has(i)), unknown: I.ids().filter(i => !T[i]), avg: time.reduce((a, b) => a + b[0], 0) / time.length, top: time.slice(0, 8).map(t => t[1] + ' ' + t[0].toFixed(1)) };
  }, A);
  const out = path.resolve(A.out || path.join(ROOT, '.shots/icons.png')); fs.mkdirSync(path.dirname(out), { recursive: true }); await page.screenshot({ path: out, fullPage: true });
  console.log(`[icons] ${info.n} drawn, ${info.defined} painters, ${info.items} items known; ${info.avg.toFixed(1)} ms average → ${out}`);
  if (A.time) console.log('[icons] slowest:', info.top.join(', ')); if (info.unknown.length) console.log('[icons] painter without item:', info.unknown.join(' ')); if (A.all || A.time) console.log('[icons] no painter yet:', info.todo.join(' '));
} finally { await br.close(); }
process.exit(code);
