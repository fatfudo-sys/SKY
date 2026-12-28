// 99-sx-fb-w4-join.js — 萬骨洞・歸燈：把規矩（w2）、首領（w3）、擺設（w1a–c）接成一趟。首領與祭壇的任務列與指路、走完之後的箱子與出口、門口等人的小影子。
//   沒有新的規則。說明見 docs/modules/fuben.md「接起來」。
const XX = window.XX, W = XX && XX.wangu, O = XX && XX.wbBoss, MD = XX && XX.modi, FB = XX && XX.fuben; if (!W || !W.goals || !O || !O.spirit) return;
const P = S.player, FI = MD.fires, { hyp } = W.math, IDS = [...'abcdefgh'].map(c => 'b5' + c), STOP = '祭壇的燈要自己點。自動已停';

// ================= 任務列與指路：先問這裡，再問 w2-4-tale =================
const spot = (run, f, text) => ({ text, x: f.x - run.s.x, z: f.z - run.s.z, h: 2.3, bare: true, stop: STOP, now: true });
W.goals.unshift(run => {
  if (run.F.f !== 2) return null; const c = run.F.chest;
  if (run.won) return c && FB.pending() ? { text: '祭壇後面有一只箱子', x: c.x, z: c.z - 1.4, h: 1.6, stop: '箱子在這裡，自己挑一件。自動已停' } : null;
  const e = run.bossOn; if (e) return { text: e.type === 'wb_titan' ? e.knT > 0 ? '他跪下了。打胸口' : '打碎兩邊的膝盤，左邊先碎，他倒得快' : '把兩個人拉開來打', bare: true };
  if (!run.done.has('b5')) return null; const Q = O.spirit(); if (!Q) return { text: '回到祭壇去', x: 0, z: 34, h: 2.4, bare: true, stop: STOP };
  if (Q.st === 'gather') return { text: '等一等，看牠們要做什麼', bare: true, x: 0, z: 40, dim: true, stop: STOP, now: true }; if (Q.st !== 'cry') return { text: '天亮了', bare: true };
  const n = O.lampsOn(); if (Q.cry && (n >= 8 || hyp(Q.cry.f.x - P.x, Q.cry.f.z - P.z) < 9)) return spot(run, Q.cry.f, '風來了，去護那盞燈'); if (n >= 8) return { text: '守住八盞燈', bare: true, x: 0, z: 40, dim: true, stop: STOP, now: true };
  let b = null, bd = 1e9; for (const id of IDS) if (!FI.is(id)) { const f = FI.get(id), d = f ? hyp(f.x - P.x, f.z - P.z) : 1e9; if (d < bd) { bd = d; b = f; } } return b ? spot(run, b, '點起八盞燈（' + n + '／8）') : null;
});

// ================= 天亮以後：有幾個小小的影子沒有先走，站在骨門邊等 =================
const KIDS = [[-2.7, 25.0], [-1.7, 26.2], [-.9, 25.3], [.9, 25.5], [1.8, 26.4], [2.8, 25.2], [.1, 24.3]]; let L = null, t = 0;
function wait(run) { L = KIDS.map(([x, z], i) => { const w = W.L(x, z), k = { x: w[0], z: w[1], y: MD.ground(w[0], w[1]), h: .84 + .05 * (i * 3 % 5), pose: 1, a: 0, hair: i % 4, ph: i * 1.7 }; W.kids.push(k); return k; }); t = 0; W.say('', '骨門邊站著幾個小小的影子。\n他們沒有先走，在等你。'); }
function go() { const b = W.L(-7.2, -44.2), a = L; L = null; a.forEach((k, i) => { const p = W.path(k.x, k.z, b[0], b[1], 99, 1); if (p.length < 4) { k.a = 0; W.off(k); return; } W.walk(k, p.concat([b]), { look: 2, wait: .3 + i * .45, wave: true, sp: 1.75 + .06 * i }); }); W.sfx.steps(); }
function tick(dt, run) {
  const Q = O.spirit(); if (!run.wgWait && Q && Q.st === 'gone' && run.won && Q.t > 3.5 && Q.t < 30 && W.sawDawn === run) { run.wgWait = 1; wait(run); } if (Q && Q.st === 'dawn') W.sawDawn = run;
  if (!L) return; t += dt; for (const k of L) k.a = Math.min(.96, k.a + dt * .6); if (t > 3 && L.some(k => hyp(k.x - P.x, k.z - P.z) < 9) || t > 90) go();
}
XX.onReady(() => MD.floor('wangu', 2, { tick, leave() { L = null; } }), 'wangu:join');
W.join = { get waiting() { return L ? L.length : 0; } };

// ================= 落在後面的人 =================
// 追你的人卡在別的廳、五秒走不動、你又看不見他：沿著他要走的路往前帶，停在離你約十四公尺、你看不見的地方。不然那一廳永遠清不完
{ const ST = new WeakMap(); let t = 0; W.join = Object.assign(W.join || {}, { brought: 0 });
  const bring = e => { const g = MD.live.grid, D = MD.path.field(P.x, P.z, P); if (!g || !D) return false; const n = g.n; let i = Math.floor(e.x - g.x0), j = Math.floor(e.z - g.z0), k = j * n + i;
    if (!(D[k] < 65535)) { let b = -1, bd = 1e9; for (let a = -8; a <= 8; a++) for (let c = -8; c <= 8; c++) { const x = i + a, z = j + c, m = z * n + x; if (x < 0 || z < 0 || x >= n || z >= n || D[m] === 65535) continue; const d = a * a + c * c; if (d < bd) { bd = d; b = m; } } if (b < 0) return false; k = b; }
    let last = k; for (let s = 0; s < 400 && D[k] > 140; s++) { i = k % n; j = k / n | 0; let b = -1, bd = D[k]; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const m = (j + c) * n + i + a; if (D[m] < bd) { bd = D[m]; b = m; } } if (b < 0) break; k = b; const x = g.x0 + k % n + .5, z = g.z0 + (k / n | 0) + .5, y = MD.ground(x, z); if (g.C[k] > 1 && !MD.clear(P.x, P.y + 1.6, P.z, x, y + 1.2, z)) last = k; }
    const x = g.x0 + last % n + .5, z = g.z0 + (last / n | 0) + .5; if (Math.hypot(x - e.x, z - e.z) < 1.5) return false; e.x = e.gx = x; e.z = e.gz = z; e.y = MD.ground(x, z); e.mdT = 0; e.mdG = null; W.join.brought++; return true; };
  const late = dt => { if (!MD.live || (t -= dt) > 0) return; t = 1; for (const e of XX.enemies) { if (!e.alive || !e.md || !e.aggro || e.state !== 'chase') continue; const q = ST.get(e) || { x: e.x, z: e.z, n: 0 }; ST.set(e, q); if (Math.hypot(e.x - q.x, e.z - q.z) > 1.5 || Math.hypot(e.x - P.x, e.z - P.z) < 12 || MD.clear(P.x, P.y + 1.6, P.z, e.x, e.y + 1.4, e.z)) { q.x = e.x; q.z = e.z; q.n = 0; } else if (++q.n >= 5) { q.n = 0; bring(e); } } };
  XX.onReady(() => { for (const f of [1, 2]) MD.floor('wangu', f, { tick: late }); }, 'wangu:late');
}
