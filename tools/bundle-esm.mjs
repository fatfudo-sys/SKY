// 極小的 ES 模組打包器（無相依套件），只給 build.mjs 打包 src/lianyue/ 用。
//   bundle(entry, {strip}) → { code, modules, bytes }
// code 是一個運算式：()=>{…}，呼叫時才執行所有模組，回傳進入點的匯出物件。整包在自己的函式作用域裡，不會碰到全域名稱。
//
// 支援的語法（漣月原始碼實際用到的）：
//   import {a, b as c} from './x.js' ・ import * as N from './x.js' ・ import './x.js' ・ 靜態路徑的 import('./x.js')
//   export const／class／function／async function ・ export {a, b as c} ・ export {a} from './x.js' ・ export * [as N] from './x.js'
// 不支援、會直接讓建置失敗：export let／var／default、匯出解構、循環引用、套件名稱（非相對路徑）的引用。
import fs from 'node:fs';
import path from 'node:path';

const ID = '[A-Za-z_$][\\w$]*';
const bad = (f, m) => { throw new Error(`[bundle] ${f}: ${m}`); };

/** 從 i 起掃到這個宣告結束，回傳各個最外層宣告的名稱（const a = …, b = …;） */
function declared(src, i, file) {
  const names = []; let depth = 0, want = true;
  for (const re = new RegExp(`\\s+|${ID}|.`, 'gys'); ;) {
    re.lastIndex = i; const m = re.exec(src); if (!m) break;
    const t = m[0], c = t[0];
    if (c === "'" || c === '"') { i = skipString(src, i); continue; }
    if (c === '`') { i = skipTemplate(src, i); continue; }
    if (c === '/' && regexAt(src, i)) { i = skipRegex(src, i); continue; }
    i += t.length;
    if (/^\s/.test(t)) continue;
    if (want) { if (!new RegExp(`^${ID}$`).test(t)) bad(file, `無法判讀的匯出宣告：${src.slice(i - 20, i + 40)}`); names.push(t); want = false; continue; }
    if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--;
    else if (depth === 0 && c === ',') want = true;
    else if (depth === 0 && c === ';') return names;
    if (depth < 0) break;
  }
  return bad(file, `匯出宣告沒有以分號結束：${names}`);
}
function skipString(s, i) { const q = s[i++]; while (s[i] !== q) i += s[i] === '\\' ? 2 : 1; return i + 1; }
function skipTemplate(s, i) {
  for (i++; s[i] !== '`';) {
    if (s[i] === '\\') i += 2;
    else if (s[i] === '$' && s[i + 1] === '{') { let d = 1; i += 2; while (d) { const c = s[i]; if (c === "'" || c === '"') i = skipString(s, i); else if (c === '`') i = skipTemplate(s, i); else { if (c === '{') d++; else if (c === '}') d--; i++; } } }
    else i++;
  }
  return i + 1;
}
const regexAt = (s, i) => { const p = s.slice(Math.max(0, i - 12), i).trimEnd(); return /(^|[=([{,;:?!&|+\-*%~<>])$|\b(return|typeof|case|in|of)$/.test(p); };
function skipRegex(s, i) { let cls = false; for (i++; cls || s[i] !== '/'; i++) { if (s[i] === '\\') i++; else if (s[i] === '[') cls = true; else if (s[i] === ']') cls = false; } return i + 1; }

/** 'a, b as c' → [['a','a'],['b','c']] */
const pairs = l => l.split(',').map(x => x.trim()).filter(Boolean).map(x => { const [a, b] = x.split(/\s+as\s+/); return [a, b || a]; });

export function bundle(entry, { strip = s => s } = {}) {
  const root = path.dirname(entry), mods = new Map(), order = []; let bytes = 0;
  const key = f => path.relative(root, f).replace(/\\/g, '/').replace(/\.js$/, '');
  function load(file, trail) {
    const id = key(file);
    if (trail.includes(id)) bad(id, '循環引用：' + [...trail, id].join(' → '));
    if (mods.has(id)) return id;
    if (!fs.existsSync(file)) bad(trail.at(-1) || id, `找不到 ${file}`);
    const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); bytes += Buffer.byteLength(raw);
    let src = strip(raw), deps = [], late = [], out = [], stars = [];
    const from = p => { if (!/^\.\.?\//.test(p)) bad(id, `只能引用相對路徑：${p}`); const f = path.resolve(path.dirname(file), p); return f; };
    const R = f => `$R('${key(f)}')`;
    const dep = p => { const f = from(p); deps.push(f); return f; };
    const S = `(^|[;}\\n])[ \\t]*`, Q = `\\s*(['"])([^'"\\n]+)\\QQ\\s*;?`;
    const sub = (re, q, fn) => { src = src.replace(new RegExp(S + re + Q.replace('QQ', String(q)), 'g'), fn); };
    sub(`import\\s*\\{([^}]*)\\}\\s*from`, 3, (_, h, l, q, p) => `${h}const {${pairs(l).map(([a, b]) => a === b ? a : a + ':' + b)}}=${R(dep(p))};`);
    sub(`import\\s*\\*\\s*as\\s+(${ID})\\s+from`, 3, (_, h, n, q, p) => `${h}const ${n}=${R(dep(p))};`);
    sub(`import`, 2, (_, h, q, p) => `${h}${R(dep(p))};`);
    sub(`export\\s*\\*\\s*as\\s+(${ID})\\s+from`, 3, (_, h, n, q, p) => { out.push(`${n}:${R(dep(p))}`); return h; });
    sub(`export\\s*\\*\\s*from`, 2, (_, h, q, p) => { stars.push(R(dep(p))); return h; });
    sub(`export\\s*\\{([^}]*)\\}\\s*from`, 3, (_, h, l, q, p) => { const r = R(dep(p)); for (const [a, b] of pairs(l)) out.push(`${b}:${r}.${a}`); return h; });
    src = src.replace(new RegExp(`${S}export\\s*\\{([^}]*)\\}\\s*;?`, 'g'), (_, h, l) => { for (const [a, b] of pairs(l)) out.push(a === b ? a : `${b}:${a}`); return h; });
    for (const m of src.matchAll(new RegExp(`${S}export\\s+const\\s+`, 'g'))) out.push(...declared(src, m.index + m[0].length, id));
    for (const m of src.matchAll(new RegExp(`${S}export\\s+(?:class|(?:async\\s+)?function\\s*\\*?)\\s*(${ID})`, 'g'))) out.push(m[2]);
    src = src.replace(new RegExp(`${S}export\\s+(?=const\\b|class\\b|function\\b|async\\b)`, 'g'), '$1');
    src = src.replace(/\bimport\(\s*(['"])([^'"\n]+)\1\s*\)/g, (_, q, p) => { const f = from(p); late.push(f); return `$L('${key(f)}')`; });
    const left = new RegExp(`${S}(import|export)\\b[^\\n]{0,60}`).exec(src); if (left) bad(id, `不支援的模組語法：${left[0].trim()}`);
    if (new Set(out).size !== out.length) bad(id, '匯出名稱重複');
    mods.set(id, null);
    for (const f of deps) load(f, [...trail, id]);
    mods.set(id, `D('${id}',()=>{'use strict';\n${src.trim()}\nreturn {${[...stars.map(s => '...' + s), ...out]}}});`); order.push(id);
    for (const f of late) load(f, []);
    return id;
  }
  const top = load(path.resolve(entry), []);
  // $R：取得模組（第一次才執行）；$L：動態引用，保留「之後才完成」的語意
  return { code: `()=>{const F={},C={},D=(n,f)=>{F[n]=f},$R=n=>C[n]||(C[n]=F[n]()),$L=n=>Promise.resolve().then(()=>$R(n));\n${order.map(k => mods.get(k)).join('\n')}\nreturn $R('${top}')}`, modules: order.length, bytes };
}
