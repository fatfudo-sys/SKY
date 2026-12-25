#!/usr/bin/env node
// 髮型模板檢查：custom/hair_table.js 列出的每一種「後髮.前髮」都真的建一次（用 setLook 接連換），查錯誤、頂點、繪製次數、三角面、骨數。
//   node tools/test-hair.mjs [--level low|med|high] [--who mYouth,fYouth,mChild,mAdult] [--list]     全部約 2～4 分鐘，請放背景
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { bundle } from './bundle-esm.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), A = { level: 'med', who: 'mYouth,fYouth,mChild,mAdult' }; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].slice(2); A[k] = k === 'list' ? true : v[++i]; } }
const { chromium } = createRequire(import.meta.url)('playwright'), html = path.join(os.tmpdir(), `xx-hair-${process.pid}.html`);
fs.writeFileSync(html, `<!doctype html><meta charset=utf-8><canvas id=c></canvas><script>window.LY_=(${bundle(path.join(ROOT, 'src/lianyue/index.js'), { strip: (s) => s }).code.replace(/<\/script/g, '<\\/script')});</script>`);
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] }), errs = [], kill = setTimeout(() => { console.log('逾時'); br.close(); process.exit(1); }, 1500e3);
const p = await br.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); else if (A.list && m.type() === 'log') console.log(m.text()); }); await p.goto('file://' + html);
const R = await p.evaluate(async (A) => {
  const LY = window.LY_(), bad = [], top = { d: 0, t: 0, b: 0 }, MAX = { low: 62e3, med: 100e3, high: 260e3 }[A.level]; let n = 0; LY.setDetail(A.level);
  for (const [b, B] of Object.entries(LY.HAIR_BACKS)) for (const f of B.fronts) if (!LY.HAIR_FRONTS[f]) bad.push(`${b} 列了不存在的前髮 ${f}`);
  for (const id of A.who.split(',')) { const F = LY.FORMS[id], list = LY.hairChoices(F).flatMap((b) => b.fronts.map((f) => f.hair)), old = Object.keys(F.hairs)[0]; let a = null;
    if (Object.keys(F.hairs).some((h) => h.includes('.'))) bad.push(id + '：搭配代號不該出現在 Object.keys(hairs)');
    for (const hair of list) { try { if (!a) a = await LY.createAvatar({ look: { form: id, hair } }); else await a.fairy.setLook({ hair }); let d = 0, t = 0, nan = 0;
        a.object.traverse((o) => { if (!o.geometry || !o.visible || o.userData.isProxy) return; d++; t += (o.geometry.userData.lod?.[0] ?? o.geometry.index?.count ?? 0) / 3; if ((o.userData.slot || '').startsWith('hair:')) for (const v of o.geometry.attributes.position.array) if (!Number.isFinite(v)) nan++; });
        for (let i = 0; i < 5; i++) a.update(1 / 60, { velocity: [0, 0, 0], wind: [0, 0, 0] }); const b = a.fairy.rig.bones.length; n++; top.d = Math.max(top.d, d); top.t = Math.max(top.t, t); top.b = Math.max(top.b, b); console.log(`${id} ${hair} 繪製 ${d} 三角面 ${Math.round(t)} 骨 ${b}`);
        if (a.fairy.look.hair !== hair) bad.push(`${id} ${hair}：沒有換上`); if (nan) bad.push(`${id} ${hair}：頂點有 NaN`); if (d > 18 || t > MAX || b > 243) bad.push(`${id} ${hair}：超出預算 ${d}/${Math.round(t)}/${b}`);
      } catch (e) { bad.push(`${id} ${hair}：${e.message}`); a = null; } }
    if (a) { await a.fairy.setLook({ hair: old }); if (a.fairy.look.hair !== old) bad.push(id + '：換不回整款髮型'); } }
  return { bad, top, n };
}, A);
clearTimeout(kill); await br.close(); fs.unlinkSync(html); R.bad.push(...errs); console.log(`${A.level}：${R.n} 種搭配，最多繪製 ${R.top.d}、三角面 ${Math.round(R.top.t)}、骨 ${R.top.b}`); for (const b of R.bad) console.log('✗ ' + b); console.log(R.bad.length ? '有錯誤' : '沒有錯誤'); process.exit(R.bad.length ? 1 : 0);
