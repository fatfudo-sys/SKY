#!/usr/bin/env node
// 角色模組打包器：把 ES 模組（含動態 import）併成一支傳統 script，另可產生單檔展示頁。沒有任何相依套件。
//
//   node character/build.mjs [--out 資料夾] [--src 角色原始碼] [--no-minify] [--quiet]
//     character-bridge.js  橋接層：全域 SkyCharacter，插在 SKY 引擎之後即可（傳統 script，file:// 可用）
//     showcase.html        角色展示頁：CSS、JS 全部內嵌，雙擊即可開啟
//
//   import { bundle, bundleBridge, bundleShowcase, scriptTag } from './build.mjs'   供 try-in-sky.mjs 與測試使用
//
// 角色原始碼：--src > 環境變數 CHARACTER_SRC > character/src。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const HERE = path.dirname(fileURLToPath(import.meta.url));

/** 角色原始碼位置，預設 character/src；可另外指定，方便比對不同版本 */
export function sourceDir(given) {
  const list = [given, process.env.CHARACTER_SRC, path.join(HERE, 'src')].filter(Boolean);
  const hit = list.find((d) => fs.existsSync(path.join(d, 'avatar.js')));
  if (!hit) throw new Error('找不到角色原始碼（avatar.js），找過：\n  ' + list.join('\n  '));
  return path.resolve(hit);
}

/* ---------- 詞法掃描 ---------- */
const WORD = /[\w$\u0080-\uffff]/, BEFORE_REGEX = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'instanceof', 'yield', 'await']);
/** 回傳與原始碼等長的 code（字串、樣板、正規式、註解的內容換成空白，引號保留）、註解區間、樣板文字區間。之後用一般正規式找 import／export 就不會誤認 */
export function scan(src) {
  const n = src.length, code = src.split(''), comments = [], texts = []; let i = 0, last = '', word = '', parens = [], closed = '';
  const blank = (a, b) => { for (let k = a; k < b; k++) if (code[k] !== '\n') code[k] = ' '; };
  const text = (a, b) => { blank(a, b); texts.push([a, b]); };
  const quoted = (q) => { const a = i++; while (i < n && src[i] !== q) { if (src[i] === '\\') i++; else if (src[i] === '\n') throw new Error('字串沒有結尾'); i++; } blank(a + 1, i); i++; last = q; word = ''; };
  const regex = () => { const a = i++; let set = false; while (i < n && (set || src[i] !== '/')) { const c = src[i]; if (c === '\\') i++; else if (c === '[') set = true; else if (c === ']') set = false; else if (c === '\n') throw new Error('正規式沒有結尾'); i++; } blank(a + 1, i); i++; while (WORD.test(src[i] || '')) code[i++] = ' '; last = '/'; word = 'x'; };
  const template = () => { let a = ++i; while (i < n && src[i] !== '`') { if (src[i] === '\\') { i += 2; continue; } if (src[i] === '$' && src[i + 1] === '{') { text(a, i); i += 2; last = '{'; word = ''; run('}'); a = i; continue; } i++; } text(a, i); i++; last = '`'; word = ''; };
  /** 斜線是除號還是正規式：看前一個記號 */
  const divides = () => (word ? !BEFORE_REGEX.has(word) : last === ')' ? !/^(if|while|for|with)$/.test(closed) : /[\]}'"`i]/.test(last));
  function run(end) {
    let depth = 0;
    while (i < n) {
      const c = src[i], d = src[i + 1];
      if (c === '/' && d === '/') { const a = i; while (i < n && src[i] !== '\n') i++; blank(a, i); comments.push([a, i]); continue; }
      if (c === '/' && d === '*') { const a = i; i = src.indexOf('*/', i + 2); if (i < 0) throw new Error('註解沒有結尾'); i += 2; blank(a, i); comments.push([a, i]); continue; }
      if (c === "'" || c === '"') { quoted(c); continue; }
      if (c === '`') { template(); continue; }
      if (c === '/' && !divides()) { regex(); continue; }
      if (WORD.test(c)) { const a = i; while (i < n && WORD.test(src[i])) i++; word = src.slice(a, i); if (last === '.') word = 'x'; last = 'w'; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '(') parens.push(word); else if (c === ')') closed = parens.pop() || '';
      if (c === '{') depth++; else if (c === '}') { if (end === '}' && depth === 0) { i++; last = '`'; word = ''; return; } depth--; }
      last = (c === '+' || c === '-') && d === c ? 'i' : c; word = ''; i += last === 'i' ? 2 : 1; // i++ / n 的斜線是除號
    }
    if (end) throw new Error('樣板字串沒有結尾');
  }
  run(''); return { code: code.join(''), comments, texts };
}

/* ---------- 單一模組：改寫 import／export ---------- */
const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean).map((x) => { const [a, b = a] = x.split(/\s+as\s+/); return [a.trim(), b.trim()]; });
function transform(file, resolve) {
  const src = fs.readFileSync(file, 'utf8'); let S; try { S = scan(src); } catch (e) { throw new Error(`${file}：${e.message}`); }
  const { code, comments } = S, edits = [], deps = [], lazy = [], names = new Set(), stars = [], uses = [], out = [];
  const depth = new Int32Array(code.length + 1); for (let i = 0, d = 0; i < code.length; i++) { if (code[i] === '}' || code[i] === ')' || code[i] === ']') d--; depth[i] = d; if (code[i] === '{' || code[i] === '(' || code[i] === '[') d++; }
  const fail = (at, why) => { throw new Error(`${file}:${src.slice(0, at).split('\n').length} ${why}`); };
  const spec = (m, at) => { const q = src.slice(at).match(/^(['"])(.*?)\1/); if (!q) fail(at, '匯入路徑必須是字串常數'); return q[2]; };
  /** 模組編號要等全部掃完才知道，先放記號，輸出時換掉 */
  const ref = (f, fn = '__R') => `${fn}(\u0001${f}\u0001)`;
  const dep = (s, at, l = deps) => { if (!/^\.{1,2}\//.test(s)) fail(at, `不接受外部套件「${s}」：成品只含自家程式碼`); const f = resolve(file, s); if (!f) fail(at, `找不到 ${s}`); if (!l.includes(f)) l.push(f); return f; };
  const expose = (local, as) => { if (names.has(as)) throw new Error(`${file}：重複匯出 ${as}`); names.add(as); out.push(`${JSON.stringify(as)}:()=>${local}`); };
  const cut = (a, b, text) => edits.push([a, b, text]);
  let m; const RE = /(?<![\w$.])(import|export)(?![\w$])/g;
  while ((m = RE.exec(code))) {
    const at = m.index, rest = code.slice(at); let q;
    if (m[1] === 'import') {
      if ((q = /^import\s*\(\s*/.exec(rest))) { const p = at + q[0].length, s = spec(m, p), f = dep(s, p, lazy), e = /^\s*,?\s*\)/.exec(code.slice(p + s.length + 2)); if (!e) fail(at, '動態 import 只支援單一字串常數'); cut(at, p + s.length + 2 + e[0].length, ref(f, '__L')); continue; }
      if (/^import\s*\.\s*meta/.test(rest)) fail(at, '傳統 script 沒有 import.meta'); if (depth[at] !== 0) fail(at, 'import 必須在最外層');
      if ((q = /^import\s*(?=['"])/.exec(rest))) { const p = at + q[0].length, s = spec(m, p), f = dep(s, p); const e = p + s.length + 2; cut(at, e, ref(f)); continue; }
      q = /^import\s+([\w$]+)?\s*,?\s*(?:\*\s*as\s+([\w$]+)|\{([^}]*)\})?\s*from\s*(?=['"])/.exec(rest); if (!q) fail(at, '不認得的 import 寫法');
      const p = at + q[0].length, s = spec(m, p), f = dep(s, p), L = q[3] === undefined ? [] : list(q[3]); if (q[1]) L.push(['default', q[1]]); L.forEach(([a]) => uses.push([f, a, at]));
      { const nl = '\n'.repeat(src.slice(at, p).split('\n').length - 1); cut(at, p + s.length + 2, `const ${q[2] ? `${q[2]}=${ref(f)}${L.length ? ',' : ''}` : ''}${L.length || !q[2] ? `{${L.map(([a, b]) => (a === b ? a : `${a}:${b}`)).join(',')}}=${ref(f)}` : ''}${nl}`); } continue;
    }
    if (depth[at] !== 0) fail(at, 'export 必須在最外層');
    if ((q = /^export\s*\*\s*(?:as\s+([\w$]+)\s*)?from\s*(?=['"])/.exec(rest))) { const p = at + q[0].length, s = spec(m, p), f = dep(s, p); if (q[1]) { expose(ref(f), q[1]); cut(at, p + s.length + 2, ''); } else { stars.push(f); cut(at, p + s.length + 2, `__A(__e,${ref(f)})`); } continue; }
    if ((q = /^export\s*\{([^}]*)\}\s*(from\s*(?=['"]))?/.exec(rest))) { const L = list(q[1]); if (q[2]) { const p = at + q[0].length, s = spec(m, p), f = dep(s, p); for (const [a, b] of L) { uses.push([f, a, at]); expose(`${ref(f)}${/^[\w$]+$/.test(a) ? '.' + a : ''}`, b); } cut(at, p + s.length + 2, ''); } else { for (const [a, b] of L) expose(a, b); cut(at, at + q[0].length, ''); } continue; }
    if ((q = /^export\s+default\s+/.exec(rest))) { const n = /^(?:async\s+)?(?:function\s*\*?|class)\s+([\w$]+)/.exec(code.slice(at + q[0].length)); if (n) { expose(n[1], 'default'); cut(at, at + q[0].length, ''); } else { expose('__d', 'default'); cut(at, at + q[0].length, 'const __d='); } continue; }
    if ((q = /^export\s+(?=(?:async\s+)?(?:function|class)\b)/.exec(rest))) { const n = /^(?:async\s+)?(?:function\s*\*?|class)\s*([\w$]+)/.exec(code.slice(at + q[0].length)); expose(n[1], n[1]); cut(at, at + q[0].length, ''); continue; }
    if ((q = /^export\s+(?=(?:const|let|var)\s)/.exec(rest))) { for (const n of declared(code, at + q[0].length, depth, (p) => fail(p, '匯出宣告不支援解構'))) expose(n, n); cut(at, at + q[0].length, ''); continue; }
    fail(at, '不認得的 export 寫法');
  }
  /** 套用改寫；註解在精簡時一併拿掉 */
  const emit = (num, minify) => {
    const kill = minify ? comments.filter(([a]) => !edits.some(([x, y]) => a >= x && a < y)).map(([a, b]) => [a, b, src.slice(a, b).includes('\n') ? '\n' : ' ']) : []; let r = '', at = 0;
    for (const [a, b, t] of [...edits, ...kill].sort((x, y) => x[0] - y[0])) { r += src.slice(at, a) + t; at = b; } r += src.slice(at);
    const fill = (x) => x.replace(/\u0001([^\u0001]*)\u0001/g, (_, f) => num(f)); return { body: fill(minify ? squeeze(r) : r), head: out.length ? fill(`__X(__e,{${out.join(',')}});`) : '' };
  };
  return { file, deps, lazy, names, stars, uses, emit };
}
/** const a = …, b = …：取出每個宣告的名稱 */
function declared(code, at, depth, bad) {
  const r = [], base = depth[at]; let i = at + /^\w+\s+/.exec(code.slice(at))[0].length, want = true;
  for (; i < code.length; i++) { const c = code[i]; if (want) { if (/\s/.test(c)) continue; const n = /^[\w$]+/.exec(code.slice(i, i + 200)); if (!n) bad(i); r.push(n[0]); i += n[0].length - 1; want = false; continue; } if (depth[i] !== base) continue; if (c === ',') want = true; else if (c === ';') break; }
  return r;
}
/** 去掉行首縮排、行尾空白與空行；樣板字串的文字原樣保留 */
function squeeze(src) {
  const { texts } = scan(src); let r = '', at = 0; const tidy = (x) => x.replace(/[ \t]*\n\s*/g, '\n'); texts.sort((a, b) => a[0] - b[0]);
  for (const [a, b] of texts) { r += tidy(src.slice(at, a)) + src.slice(a, b); at = b; } return r + tidy(src.slice(at));
}

/* ---------- 併檔 ---------- */
/** 從 entry 起把所有模組併成一支 IIFE。alias(絕對路徑) 可換掉某個檔案；global 為對外的全域名稱（省略則不匯出） */
export function bundle(entry, { global = null, minify = true, resolve, banner = '' } = {}) {
  const find = resolve || ((from, s) => { const f = path.resolve(path.dirname(from), s); return fs.existsSync(f) && fs.statSync(f).isFile() ? f : null; });
  const mods = new Map(), order = [], stack = [];
  const visit = (f) => {
    if (stack.includes(f)) throw new Error('模組互相匯入，無法決定執行順序：' + [...stack.slice(stack.indexOf(f)), f].map((x) => path.basename(x)).join(' → '));
    if (mods.has(f)) return; const m = transform(f, find); mods.set(f, m); stack.push(f); m.deps.forEach(visit); stack.pop(); order.push(f);
  };
  visit(path.resolve(entry)); for (let k = 0; k < order.length; k++) for (const f of mods.get(order[k]).lazy) visit(f); // 動態載入的模組與它們的相依也併進來
  for (const f of [...mods.keys()]) if (!order.includes(f)) order.push(f);
  const has = (f, n) => mods.get(f).names.has(n) || mods.get(f).stars.some((s) => n !== 'default' && has(s, n));
  for (const m of mods.values()) for (const [f, n] of m.uses) if (!has(f, n)) throw new Error(`${path.basename(m.file)} 匯入了 ${path.basename(f)} 沒有的 ${n}`);
  const root = path.dirname(path.resolve(entry)), ids = new Map(order.map((f, i) => [f, i]));
  const parts = order.map((f) => { const { body, head } = mods.get(f).emit((x) => ids.get(x), minify); return `/* ${path.relative(root, f).replace(/^(\.\.\/)+/, '')} */function(__e,__R,__L,__X,__A){'use strict';${head}\n${body}\n}`; });
  // 外層只用雙底線開頭的名稱：模組裡的自由變數（宿主引擎的 S、L、M …）要能直接看到真正的全域
  const js = `${banner ? `/* ${banner} */\n` : ''}${global ? `var ${global}=` : ''}(function(){'use strict';
var __m=[],__f=[
${parts.join(',\n')}
];
function __expose(e,g){for(var k in g)Object.defineProperty(e,k,{enumerable:true,configurable:true,get:g[k]})}
function __all(e,m){Object.keys(m).forEach(function(k){if(k!=='default'&&!(k in e))Object.defineProperty(e,k,{enumerable:true,get:function(){return m[k]}})})}
function __load(i){if(__m[i])return __m[i];var e=__m[i]={};__f[i](e,__load,__later,__expose,__all);return e}
function __later(i){return new Promise(function(ok){ok(__load(i))})}
return __load(${ids.get(path.resolve(entry))})})();
`;
  new vm.Script(js, { filename: path.basename(entry) + '（打包後）' }); // 語法檢查：壞檔在這裡就停下
  return { js, files: order };
}

/** 內嵌到 HTML：避免內容提早結束 script 標籤 */
export const scriptTag = (js, attrs = '') => `<script${attrs}>\n${js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '\\x3c!--')}</script>\n`;

/** 橋接層。bridge.js 裡的 ./src/… 一律指向 sourceDir() 找到的那一份 */
export function bundleBridge({ src, minify = true, global = 'SkyCharacter' } = {}) {
  const root = sourceDir(src), virtual = path.join(HERE, 'src');
  const resolve = (from, s) => {
    let f = path.resolve(path.dirname(from), s); if (f.startsWith(virtual + path.sep)) f = path.join(root, path.relative(virtual, f));
    return fs.existsSync(f) && fs.statSync(f).isFile() ? f : null;
  };
  return { root, ...bundle(path.join(HERE, 'bridge.js'), { global, minify, resolve, banner: '仙子角色橋接層（character/build.mjs 產生，請勿手改）' }) };
}

/** 展示頁：把 index.html 引用的 CSS、JS 全部內嵌，去掉外部字型連結 */
export function bundleShowcase({ src, minify = true } = {}) {
  const root = path.dirname(sourceDir(src)); let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); const local = (u) => { const f = path.join(root, u); if (/^(\w+:|\/\/)/.test(u) || !fs.existsSync(f)) throw new Error('展示頁引用了無法內嵌的 ' + u); return f; };
  html = inline(html, /[ \t]*<link\b[^>]*>/g, (t) => {
    const h = /href="([^"]*)"/.exec(t)?.[1] || ''; if (/^https?:/.test(h)) return ''; if (!/rel="stylesheet"/.test(t)) return t;
    const css = fs.readFileSync(local(h), 'utf8'), out = /@import|url\(\s*['"]?(?!data:|#)[^'")\s]/.exec(css); if (out) throw new Error('style.css 引用了無法內嵌的資源：' + css.slice(out.index, out.index + 60)); return `<style>\n${css}</style>`;
  });
  html = inline(html, /<script\b[^>]*\bsrc="([^"]*)"[^>]*><\/script>\n?/g, (t, u) => (/type="module"/.test(t) ? scriptTag(bundle(local(u), { minify }).js) : scriptTag(fs.readFileSync(local(u), 'utf8'))));
  return html;
}
function inline(html, re, f) { return html.replace(re, (...a) => f(a[0], a[1])); }

/* ---------- 指令列 ---------- */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf(k); return i < 0 ? undefined : a[i + 1]; }, out = path.resolve(opt('--out') || path.join(HERE, 'dist')), minify = !a.includes('--no-minify'), log = a.includes('--quiet') ? () => {} : console.log, t0 = Date.now();
  fs.mkdirSync(out, { recursive: true }); const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(0) + ' KB';
  const b = bundleBridge({ src: opt('--src'), minify }); fs.writeFileSync(path.join(out, 'character-bridge.js'), b.js); log(`[character] character-bridge.js  ${kb(b.js)}，${b.files.length} 個模組，原始碼 ${b.root}`);
  if (!fs.existsSync(path.join(path.dirname(b.root), 'index.html'))) { log('[character] 角色原始碼旁邊沒有 index.html，略過展示頁'); process.exit(0); }
  const h = bundleShowcase({ src: opt('--src'), minify }); fs.writeFileSync(path.join(out, 'showcase.html'), h); log(`[character] showcase.html  ${kb(h)}\n[character] 完成，${Date.now() - t0} ms → ${out}`);
}
