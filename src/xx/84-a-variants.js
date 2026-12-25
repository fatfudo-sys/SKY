// 84-a-variants.js — 同一種東西的星等與丹紋：數量旁邊另記一份「成色表」（docs/modules/craft.md §2）
// 行囊裡 bag[id] 永遠是總數；vr[id] = { 成色: 數量 } 只記不是素品的部分，素品（0 星、0 紋）＝總數 − 各成色之和，所以舊存檔不必轉換。
// 成色：'1' '2' '3'（材料的星、丹藥的紋）、'p:加乘'（完美丹，三紋再加一種加乘功效）。'0' 是素品，不存。
// 全部是純函式；行囊（85-town-life）、洞府庫房（99-rn-home-1-core）與測試共用。
const XX = window.XX; if (!XX) return;
const RE = /^(?:[123]|p:[a-z]{2,10})$/;
const rank = k => (k === '0' ? 0 : k[0] === 'p' ? 4 : +k);
const num = v => (typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(1e9, Math.floor(v)) : 0);
const isO = o => !!o && typeof o === 'object' && !Array.isArray(o);
const keyOf = k => { const s = k == null ? '0' : String(k); return RE.test(s) ? s : '0'; };
const sum = m => { let n = 0; if (m) for (const k in m) n += m[k]; return n; };
const byRank = (a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0);
/** 修好一份成色表：去掉認不得的鍵與壞數字，總和不超過 total（多出來的從低成色扣起，和取用的順序一樣）。沒有東西就回傳 null。 */
function clean(m, total) {
  if (!isO(m)) return null; const o = {}; let s = 0;
  for (const k of Object.keys(m)) { const n = RE.test(k) ? num(m[k]) : 0; if (n) { o[k] = n; s += n; } }
  let over = s - num(total);
  if (over > 0) for (const k of Object.keys(o).sort(byRank)) { const d = Math.min(over, o[k]); o[k] -= d; over -= d; if (!o[k]) delete o[k]; if (over <= 0) break; }
  for (const k in o) return o; return null;
}
/** 全部成色與數量（含素品 '0'），由低到高。 */
function mix(total, m) { const o = {}, p = Math.max(0, num(total) - sum(m)); if (p) o['0'] = p; for (const k of Object.keys(m || {}).sort(byRank)) if (m[k] > 0) o[k] = m[k]; return o; }
/** 要取 n 份時拿哪些：how＝null／'low' 由低到高、'high' 由高到低、'0'…'3'／'p:x' 只拿這種、{成色: 數量} 照單。不夠回傳 null。 */
function pull(total, m, n, how) {
  n = num(n); if (!n) return null; const M = mix(total, m), o = {};
  if (isO(how)) { let s = 0; for (const k in how) { const c = num(how[k]), q = String(k); if (!c) continue; if (q !== '0' && !RE.test(q) || (M[q] | 0) < c) return null; o[q] = c; s += c; } return s === n ? o : null; }
  if (how != null && how !== 'low' && how !== 'high') { const q = String(how); return (M[q] | 0) >= n ? { [q]: n } : null; }
  const L = Object.keys(M).sort(byRank); if (how === 'high') L.reverse(); let left = n;
  for (const k of L) { const d = Math.min(left, M[k]); if (d) o[k] = d; left -= d; if (!left) return o; } return null;
}
/** 把 got（可含 '0'）加進／扣出 box[id]；box 是整個行囊的成色表。 */
function put(box, id, got) { if (!isO(got)) return; let m = box[id]; for (const k in got) if (k !== '0' && RE.test(k) && num(got[k])) { if (!m) m = box[id] = {}; m[k] = (m[k] | 0) + num(got[k]); } }
function cut(box, id, got) { const m = box[id]; if (!m) return; for (const k in got) if (m[k]) { m[k] -= got[k]; if (m[k] <= 0) delete m[k]; } for (const k in m) return; delete box[id]; }
XX.vr = { RE, rank, keyOf, sum, clean, mix, pull, put, cut, byRank, star: k => Math.min(3, rank(keyOf(k))) };
