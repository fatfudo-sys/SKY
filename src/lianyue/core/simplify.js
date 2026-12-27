// 誤差有上限的簡化：半邊收合（頂點只會併到既有頂點，貼圖座標、蒙皮、陰影值都是原本的值，不會產生新頂點）。
// 代價＝形狀偏離（公尺）＋法線、貼圖座標、明暗、蒙皮位置的偏離，全部換算成公尺後一起比；超過 tol 的邊不動，所以看得出來的地方自然留得密。
// 可接續放寬 tol 產生多層索引，各層共用同一份頂點。
/** 整組演算法包在一個不引用外部名稱的函式裡，才能原封不動送進 Worker */
function kernel() {
const hyp = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

/** 位置相同的頂點編成同一組。回傳 rep（代表頂點）與 ring（同組的下一個頂點，環狀） */
function weld(P, n = P.length / 3, q = 1e5) {
  let size = 64; while (size < n * 2) size *= 2; const T = new Int32Array(size).fill(-1), rep = new Int32Array(n), ring = new Int32Array(n), K = new Int32Array(n * 3);
  for (let i = 0; i < n * 3; i++) K[i] = Math.round(P[i] * q);
  for (let i = 0; i < n; i++) { const x = K[i * 3], y = K[i * 3 + 1], z = K[i * 3 + 2]; let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ (h >>> 13)) & (size - 1); let e; while ((e = T[h]) >= 0 && (K[e * 3] !== x || K[e * 3 + 1] !== y || K[e * 3 + 2] !== z)) h = (h + 1) & (size - 1); if (e < 0) { T[h] = rep[i] = ring[i] = i; } else { rep[i] = e; ring[i] = ring[e]; ring[e] = i; } }
  return { rep, ring };
}
/** 描邊用：同位置各面法線依夾角平均，硬稜處不裂開 */
function smoothNormals(P, I, N, W = weld(P)) {
  const { rep } = W, n = P.length / 3, S = new Float32Array(n * 3), e = new Float64Array(9);
  for (let t = 0; t < I.length; t += 3) {
    for (let k = 0; k < 3; k++) { const a = I[t + k] * 3, b = I[t + (k + 1) % 3] * 3; let x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2]; const l = hyp(x, y, z) || 1; e[k * 3] = x / l; e[k * 3 + 1] = y / l; e[k * 3 + 2] = z / l; }
    let x = e[1] * e[5] - e[2] * e[4], y = e[2] * e[3] - e[0] * e[5], z = e[0] * e[4] - e[1] * e[3]; const l = hyp(x, y, z); if (!(l > 1e-9)) continue; x /= l; y /= l; z /= l;
    for (let k = 0; k < 3; k++) { const j = (k + 2) % 3, d = -(e[k * 3] * e[j * 3] + e[k * 3 + 1] * e[j * 3 + 1] + e[k * 3 + 2] * e[j * 3 + 2]), a = Math.acos(d < -1 ? -1 : d > 1 ? 1 : d), r = rep[I[t + k]] * 3; S[r] += x * a; S[r + 1] += y * a; S[r + 2] += z * a; }
  }
  for (let i = 0; i < n; i++) if (rep[i] === i) { const j = i * 3, l = hyp(S[j], S[j + 1], S[j + 2]); if (l > 1e-4) { S[j] /= l; S[j + 1] /= l; S[j + 2] /= l; } else { S[j] = N[j]; S[j + 1] = N[j + 1]; S[j + 2] = N[j + 2]; } }
  for (let i = 0; i < n; i++) if (rep[i] !== i) { const j = i * 3, r = rep[i] * 3; S[j] = S[r]; S[j + 1] = S[r + 1]; S[j + 2] = S[r + 2]; } return S;
}

/** P 位置；I 索引；attrs：[{ a:陣列, n:分量數, s:一單位折合幾公尺 ｜ 'n:0.3'（以這一層的 tol 對應容許偏差 0.3）, to:只管到第幾層（預設全部） }]
 *  levels：[{ tol 公尺, k 屬性容許偏差的倍率, len 邊長上限, turn 三角形最多轉多少（餘弦）, bare:true 只看形狀 }]，由細到粗，後一層接著前一層做。
 *  code：值不同的頂點不可合併；lock：不動的頂點；face：原本的頂點法線，給了就不准三角形逐步轉到背面。回傳各層的索引 */
function simplify(P, I0, attrs, levels, { code = null, lock = null, face = null, own = false } = {}) {
  const n = P.length / 3, { rep, ring } = weld(P, n), all = []; let use = all, I = new Uint32Array(I0.length), o0 = 0;
  for (const { a, n: k, s, to: until = 9 } of attrs) for (let c = 0; c < k; c++) { let lo = Infinity, hi = -Infinity; for (let i = c; i < a.length; i += k) { const v = a[i]; if (v < lo) lo = v; if (v > hi) hi = v; } if (hi - lo > 1e-6) all.push([a, k, c, s, until]); }
  for (let t = 0; t < I0.length; t += 3) { const a = rep[I0[t]], b = rep[I0[t + 1]], c = rep[I0[t + 2]]; if (a !== b && b !== c && a !== c) { I[o0++] = I0[t]; I[o0++] = I0[t + 1]; I[o0++] = I0[t + 2]; } } I = I.slice(0, o0);
  const out = [], first = new Int32Array(n + 1), touched = new Uint8Array(n), Q = new Float64Array(n * 11), area = new Float64Array(n), to = new Int32Array(n), sort = new Float32Array(1), bits = new Uint32Array(sort.buffer); let T = null, K = 0, G = null, V = null, len2 = 0, turn = .25;
  const plane = (v, x, y, z, d, w, mass) => { const o = v * 11; Q[o] += w * x * x; Q[o + 1] += w * y * y; Q[o + 2] += w * z * z; Q[o + 3] += w * x * y; Q[o + 4] += w * x * z; Q[o + 5] += w * y * z; Q[o + 6] += w * x * d; Q[o + 7] += w * y * d; Q[o + 8] += w * z * d; Q[o + 9] += w * d * d; if (mass) Q[o + 10] += w; };
  /** 接縫：位置 q 上與頂點 w 同一片的那個頂點；沒有相連時取屬性最接近的 */
  function partner(w, q) {
    if (ring[q] === q) return q; const p = rep[w]; for (let e = first[p]; e < first[p + 1]; e++) { const t = T[e]; if (I[t] !== w) continue; const b = t - t % 3; for (let k = 0; k < 3; k++) if (rep[I[b + k]] === q) return I[b + k]; }
    let best = q, m = Infinity, v = q; do { let d = 0; for (let k = 0; k < K; k++) { const x = V[v * K + k] - V[w * K + k]; d += x * x; } if (d < m) { m = d; best = v; } v = ring[v]; } while (v !== q); return best;
  }
  function attr(w, v, x, y, z) { let e = 0; for (let k = 0, o = w * K * 4; k < K; k++, o += 4) { const a = V[v * K + k]; e += a * (a * area[w] - 2 * (G[o] * x + G[o + 1] * y + G[o + 2] * z + G[o + 3])); } return e; }
  /** 位置 p 併到 q 的代價（公尺平方） */
  function price(p, q) {
    if (lock && lock[p]) return Infinity; const o = p * 11, x = P[q * 3], y = P[q * 3 + 1], z = P[q * 3 + 2]; let e = Q[o] * x * x + Q[o + 1] * y * y + Q[o + 2] * z * z + 2 * (Q[o + 3] * x * y + Q[o + 4] * x * z + Q[o + 5] * y * z + Q[o + 6] * x + Q[o + 7] * y + Q[o + 8] * z) + Q[o + 9];
    let w = p; do { const v = K || code ? partner(w, q) : q; if (code && code[w] !== code[v]) return Infinity; if (K) e += attr(w, v, x, y, z); w = ring[w]; } while (w !== p); return Math.max(e, 0) / (Q[o + 10] || 1e-30);
  }
  /** 併過去之後，周圍的三角形不可翻面、不可過長 */
  function fits(p, q) {
    const X = P[p * 3], Y = P[p * 3 + 1], Z = P[p * 3 + 2], x = P[q * 3], y = P[q * 3 + 1], z = P[q * 3 + 2];
    for (let e = first[p]; e < first[p + 1]; e++) { const t = T[e], b = t - t % 3, k = t % 3, u = rep[I[b + (k + 1) % 3]], v = rep[I[b + (k + 2) % 3]]; if (u === q || v === q) continue;
      const ax = P[u * 3], ay = P[u * 3 + 1], az = P[u * 3 + 2], bx = P[v * 3] - ax, by = P[v * 3 + 1] - ay, bz = P[v * 3 + 2] - az, cx = X - ax, cy = Y - ay, cz = Z - az, dx = x - ax, dy = y - ay, dz = z - az, l = dx * dx + dy * dy + dz * dz; if (l > len2 && l > cx * cx + cy * cy + cz * cz) return false;
      const m = by * cz - bz * cy, n0 = bz * cx - bx * cz, r = bx * cy - by * cx, M = by * dz - bz * dy, N = bz * dx - bx * dz, R = bx * dy - by * dx; if (m * M + n0 * N + r * R <= turn * Math.sqrt((m * m + n0 * n0 + r * r) * (M * M + N * N + R * R))) return false;
      if (face) { const Q3 = q * 3, U = u * 3, W = v * 3, f = (i) => face[Q3 + i] + face[U + i] + face[W + i], n1 = f(0), n2 = f(1), n3 = f(2), nl = hyp(n1, n2, n3), s = (M * n1 + N * n2 + R * n3) / (hyp(M, N, R) * nl || 1); if (s < .3 && s < (m * n1 + n0 * n2 + r * n3) / (hyp(m, n0, r) * nl || 1)) return false; } }
    return true;
  }
  for (const [li, L] of levels.entries()) { use = all.filter((q) => q[4] >= li);
    const tol2 = L.tol * L.tol; len2 = (L.len || 9) ** 2; turn = L.turn ?? .25; K = L.bare ? 0 : use.length; Q.fill(0); area.fill(0); G = K ? new Float64Array(n * K * 4) : null; V = K ? new Float32Array(n * K) : null; // 每層以目前的網格重建誤差
    for (let k = 0; k < K; k++) { const [a, st, c, s] = use[k], z = typeof s === 'string' ? L.tol / (+s.slice(2) * (L.k || 1)) : s; for (let i = 0; i < n; i++) V[i * K + k] = a[i * st + c] * z; }
    const open = new Map();
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2], A = a * 3, B = b * 3, C = c * 3, ax = P[A], ay = P[A + 1], az = P[A + 2], ux = P[B] - ax, uy = P[B + 1] - ay, uz = P[B + 2] - az, vx = P[C] - ax, vy = P[C + 1] - ay, vz = P[C + 2] - az;
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const w = hyp(x, y, z); if (!(w > 1e-14)) continue; x /= w; y /= w; z /= w; const d = -(x * ax + y * ay + z * az); plane(rep[a], x, y, z, d, w, true); plane(rep[b], x, y, z, d, w, true); plane(rep[c], x, y, z, d, w, true); area[a] += w; area[b] += w; area[c] += w;
      if (K) { const uu = ux * ux + uy * uy + uz * uz, vv = vx * vx + vy * vy + vz * vz, uv = ux * vx + uy * vy + uz * vz, D = 1 / Math.max(uu * vv - uv * uv, 1e-30);
        for (let k = 0; k < K; k++) { const v0 = V[a * K + k], e1 = V[b * K + k] - v0, e2 = V[c * K + k] - v0, p = (e1 * vv - e2 * uv) * D, q = (e2 * uu - e1 * uv) * D, gx = ux * p + vx * q, gy = uy * p + vy * q, gz = uz * p + vz * q, gd = v0 - (gx * ax + gy * ay + gz * az);
          for (let j = 0; j < 3; j++) { const v = I[t + j], o = (v * K + k) * 4; plane(rep[v], gx, gy, gz, gd, w, false); G[o] += w * gx; G[o + 1] += w * gy; G[o + 2] += w * gz; G[o + 3] += w * gd; } } }
      for (let k = 0; k < 3; k++) { const p = rep[I[t + k]], q = rep[I[t + (k + 1) % 3]], h = p < q ? p * n + q : q * n + p; open.set(h, open.has(h) ? -1 : t + k); }
    }
    for (const r of open.values()) if (r >= 0) { // 邊界：加一個與面垂直的平面，輪廓才不會內縮
      const t = r - r % 3, k = r % 3, i = I[r], j = I[t + (k + 1) % 3], a = i * 3, b = j * 3, c = I[t + (k + 2) % 3] * 3, ex = P[b] - P[a], ey = P[b + 1] - P[a + 1], ez = P[b + 2] - P[a + 2], l = ex * ex + ey * ey + ez * ez || 1, fx = P[c] - P[a], fy = P[c + 1] - P[a + 1], fz = P[c + 2] - P[a + 2], q = (fx * ex + fy * ey + fz * ez) / l;
      let x = fx - ex * q, y = fy - ey * q, z = fz - ez * q; const h = hyp(x, y, z); if (!(h > 1e-9)) continue; x /= h; y /= h; z /= h; const d = -(x * P[a] + y * P[a + 1] + z * P[a + 2]); plane(rep[i], x, y, z, d, l * 4, false); plane(rep[j], x, y, z, d, l * 4, false); }
    for (let pass = 0; pass < 16; pass++) {
      const nt = I.length; first.fill(0); for (let t = 0; t < nt; t++) first[rep[I[t]] + 1]++; for (let i = 0; i < n; i++) first[i + 1] += first[i]; T = new Int32Array(nt); { const at = first.slice(); for (let t = 0; t < nt; t++) T[at[rep[I[t]]]++] = t; }
      const E = [], cost = []; // 每條邊挑便宜的方向
      for (let t = 0; t < nt; t++) { const p = rep[I[t]], q = rep[I[t - t % 3 + (t + 1) % 3]]; if (p > q) { let twin = false; for (let e = first[q]; e < first[q + 1] && !twin; e++) { const s = T[e]; twin = rep[I[s - s % 3 + (s + 1) % 3]] === p; } if (twin) continue; } const c1 = price(p, q), c2 = price(q, p), c = c1 < c2 ? c1 : c2; if (c <= tol2) { cost.push(c); E.push(c1 < c2 ? p : q, c1 < c2 ? q : p); } }
      if (!cost.length) break; const ord = new Float64Array(cost.length); for (let i = 0; i < ord.length; i++) { sort[0] = cost[i]; ord[i] = bits[0] * 1048576 + i; } ord.sort();
      touched.fill(0); for (let i = 0; i < n; i++) to[i] = i; let hit = 0; const stop = ord.length > 80 ? Math.ceil(ord.length * .75) : ord.length;
      for (let i = 0; i < stop; i++) {
        const j = ord[i] % 1048576, p = E[j * 2], q = E[j * 2 + 1]; if (touched[p] || touched[q] || !fits(p, q)) continue;
        let w = p; do { const v = partner(w, q); to[w] = v; area[v] += area[w]; for (let k = 0, a = w * K * 4, b = v * K * 4; k < K * 4; k++) G[b + k] += G[a + k]; w = ring[w]; } while (w !== p); for (let k = 0; k < 11; k++) Q[q * 11 + k] += Q[p * 11 + k];
        for (let s = p, r = 0; r < 2; r++, s = q) for (let e = first[s]; e < first[s + 1]; e++) { const b = T[e] - T[e] % 3; touched[rep[I[b]]] = touched[rep[I[b + 1]]] = touched[rep[I[b + 2]]] = 1; } hit++; // 周圍一圈這一輪不再動，鄰接資料才維持正確
      }
      if (!hit) break; let o = 0; const J = new Uint32Array(nt); for (let t = 0; t < nt; t += 3) { const a = to[I[t]], b = to[I[t + 1]], c = to[I[t + 2]]; if (rep[a] !== rep[b] && rep[b] !== rep[c] && rep[a] !== rep[c]) { J[o++] = a; J[o++] = b; J[o++] = c; } } I = J.slice(0, o); if (hit < 4 && pass > 3) break;
    }
    out.push(own && out.includes(I) ? I.slice() : I); // own：這一層一個頂點都沒併掉時 I 還是上一層那個陣列，給一份新的，不然 run() 重新編號會改到它兩次，三角形接錯
  }
  return out;
}

  /** 一件工作：{ P, I, N, attrs, levels, code, lock, smooth, raw:true 頂點編號照舊 } → { S 描邊法線, lists 各層索引, keep 用到的頂點 } */
  function run(j) {
    const S = j.smooth ? smoothNormals(j.P, j.I, j.N) : null, lists = simplify(j.P, j.I, j.attrs, j.levels, j), n = j.P.length / 3; if (j.raw) return { S, lists, keep: new Uint32Array(0) }; const map = new Int32Array(n).fill(-1); let k = 0; // 以索引出現的次序重排頂點，順便讓顯卡的頂點快取好用
    for (const L of lists) for (let i = 0; i < L.length; i++) { const v = L[i]; if (map[v] < 0) map[v] = k++; L[i] = map[v]; } const keep = new Uint32Array(k); for (let v = 0; v < n; v++) if (map[v] >= 0) keep[map[v]] = v;
    return { S, lists, keep };
  }
  return { weld, smoothNormals, simplify, run };
}
const K = kernel();
export const weld = K.weld, smoothNormals = K.smoothNormals, simplify = K.simplify;

/* ── 丟到背景執行緒做；開不了 Worker（例如被內容政策擋下）就在主執行緒一件一件做，件與件之間讓出畫面 ── */
let pool = null, off = false, nextJob = 1, idle = 0; const wait = new Map();
function workers() {
  if (pool || off) return pool;
  try {
    const url = URL.createObjectURL(new Blob([`const K=(${kernel})();onmessage=e=>{const{id,job}=e.data;try{const r=K.run(job),t=[r.keep.buffer];if(r.S)t.push(r.S.buffer);for(const l of r.lists)t.push(l.buffer);postMessage({id,r},t)}catch(x){postMessage({id,e:String(x&&x.stack||x)})}}`], { type: 'text/javascript' }));
    const n = Math.max(1, Math.min(3, (globalThis.navigator?.hardwareConcurrency || 4) - 2)); pool = Array.from({ length: n }, () => { const w = new Worker(url), q = { w, busy: 0 }; w.onmessage = (e) => { q.busy--; const { id, r, e: err } = e.data, f = wait.get(id); wait.delete(id); rest(); if (f) err ? f.local() : f.ok(r); }; w.onerror = () => { stop(); }; return q; });
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch { off = true; pool = null; } return pool;
}
/** Worker 起不來：手上的工作改在主執行緒做完 */
function stop() { off = true; for (const q of pool || []) q.w.terminate(); pool = null; const l = [...wait.values()]; wait.clear(); l.forEach((f) => f.local()); }
/** 閒置一陣子就收掉，不佔手機記憶體 */
function rest() { clearTimeout(idle); if (wait.size) return; idle = setTimeout(() => { if (wait.size || !pool) return; for (const q of pool) q.w.terminate(); pool = null; }, 8000); }
let line = Promise.resolve();
/** 送一件工作，回傳 Promise<{ S, lists, keep }> */
export function reduce(job) {
  const local = () => (line = line.then(() => new Promise((r) => setTimeout(r))).then(() => K.run(job))), P = workers(); if (!P) return local();
  return new Promise((ok, no) => { const id = nextJob++, q = P.reduce((a, b) => (b.busy < a.busy ? b : a)); q.busy++; wait.set(id, { ok, local: () => local().then(ok, no) }); q.w.postMessage({ id, job }); });
}
