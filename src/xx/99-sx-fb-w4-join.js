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
