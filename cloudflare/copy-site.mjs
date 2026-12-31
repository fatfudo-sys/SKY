// 部署前把倉庫根目錄的 index.html 複製到 cloudflare/public/（不進版本庫，避免同一個大檔存兩份）
import { copyFileSync, mkdirSync, statSync } from 'node:fs';
const src = new URL('../index.html', import.meta.url), dir = new URL('./public/', import.meta.url), size = statSync(src).size;
if (size < 1e6 || size > 25 * 1024 * 1024) throw new Error('index.html 大小不對：' + size + '（單檔上限 25 MiB）');
mkdirSync(dir, { recursive: true });
copyFileSync(src, new URL('index.html', dir));
console.log('site: index.html ' + (size / 1048576).toFixed(2) + ' MB');
