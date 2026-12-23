#!/usr/bin/env node
// 試裝：把橋接層塞進遊戲的「暫存版本」，用仙子取代主角。只供測試，絕不寫進遊戲的輸出。
//
//   node character/try-in-sky.mjs [--out 檔案.html] [--off] [--no-claris] [--look JSON] [--weapon JSON] [--src 角色原始碼] [--no-minify]
//     --off        橋接層照樣放進去，但不掛上（用來比對遊戲畫面是否一點都沒變）
//     --no-claris  不含原本的 GLB 主角
//   預設輸出到系統暫存資料夾，印出路徑後可直接用瀏覽器開啟。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { HERE, bundleBridge, scriptTag } from './build.mjs';

const ROOT = path.resolve(HERE, '..');
/** 遊戲自己的建置輸出：dist/、根目錄的 index.html 與原始碼、素材都不准寫 */
export function guard(out) { const r = path.relative(ROOT, path.resolve(out)); if (!r.startsWith('..') && !path.isAbsolute(r)) throw new Error('試裝檔不可以寫進遊戲專案：' + out); return path.resolve(out); }

/** 回傳試裝版 HTML 路徑 */
export function tryInSky({ out, off = false, claris = true, options = {}, src, minify = true } = {}) {
  const dir = out ? path.dirname(guard(out)) : fs.mkdtempSync(path.join(os.tmpdir(), 'sky-character-')), file = out ? guard(out) : path.join(dir, 'index.html'), base = path.join(dir, `.base-${process.pid}-${Date.now().toString(36)}.html`); guard(file); fs.mkdirSync(dir, { recursive: true });
  try {
    execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), base, '--quiet', ...(claris ? [] : ['--no-glb'])], { stdio: ['ignore', 'inherit', 'inherit'] });
    const html = fs.readFileSync(base, 'utf8'), at = html.lastIndexOf('</body>'); if (at < 0) throw new Error('遊戲的 HTML 沒有 </body>');
    const boot = off ? '' : scriptTag(`window.__character=SkyCharacter.attach(${JSON.stringify(options)}).then(function(c){return window.character=c},function(e){window.__characterError=String(e&&e.stack||e);console.error('[character]',e)});`);
    fs.writeFileSync(file, html.slice(0, at) + scriptTag(bundleBridge({ src, minify }).js) + boot + html.slice(at));
  } finally { fs.rmSync(base, { force: true }); }
  return file;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf(k); return i < 0 ? undefined : a[i + 1]; }, json = (k) => { const v = opt(k); return v === undefined ? undefined : JSON.parse(v); }, options = {}; for (const k of ['look', 'weapon']) { const v = json('--' + k); if (v !== undefined) options[k] = v; }
  const f = tryInSky({ out: opt('--out'), off: a.includes('--off'), claris: !a.includes('--no-claris'), src: opt('--src'), minify: !a.includes('--no-minify'), options: { ...json('--options'), ...options } }); console.log('[character] 試裝版（只供測試）：' + f);
}
