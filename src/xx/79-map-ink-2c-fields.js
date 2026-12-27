// 79-map-ink-2c-fields.js — 輿圖上的田地：東畈靈米田、雲夢靈藥園、青州平疇、雲階梯田、北岸稻田。位置取自 XX.fields（05-fields-early.js），不另抄數字。
//   fieldPlots(a, 'up'|'qz') 補上田塊（79-map-ink-2-land.js 量地時叫）；fieldNames(up) 給放大後才寫的小地名（79-map-ink-6-view.js 叫）。說明見 docs/modules/fields.md
const XX = window.XX, I = XX.mapInk, F = XX.fields; if (!I || !F) return;
const { OX, OZ, terr: T } = F, box = p => { let b = [1e9, -1e9, 1e9, -1e9]; for (const q of p) b = [Math.min(b[0], q[0]), Math.max(b[1], q[0]), Math.min(b[2], q[1]), Math.max(b[3], q[1])]; return b; };
I.fieldPlots = (a, w) => {
  const up = w === 'up', add = (P, q, qz) => { const b = box(P), hw = (b[1] - b[0]) / 2, hd = (b[3] - b[2]) / 2; a.plots.push([qz ? OX - (b[0] + b[1]) / 2 : (b[0] + b[1]) / 2, (qz ? OZ : 0) + (b[2] + b[3]) / 2, hw * .94, hd * .9, q]); }; a.plots = a.plots || [];
  for (const id in F.sites) { const s = F.sites[id]; if (!!s.qz === up) continue; for (const B of s.B) for (const c of B.C) add(c.p, up ? .9 : c.k === 'open' ? .9 : .5, s.qz); }
  if (!up) a.noField = () => true;      // 青州只畫真的田，不再隨手撒幾塊
  if (up) for (const e of F.garden.beds) a.plots.push([e.x, e.z, (e.r ? e.L : e.W) / 2, (e.r ? e.W : e.L) / 2, .2]);
  else for (let k = 0; k <= T.K; k++) for (const c of T.cells[k]) { const m = (c.a + c.b) / 2, s0 = T.S(k, m), s1 = k < T.K ? T.S(k + 1, m) : s0 + 6; a.plots.push([OX - m, OZ - (s0 + s1) / 2, (c.b - c.a) / 2 * .96, (s1 - s0) / 2 * .84, c.t === 'dry' ? .2 : .5]); }
};
I.fieldNames = up => Object.values(F.areas).filter(q => (q.world === 'up') === up && !((XX.world && XX.world.zones) || []).some(z => !z.field && z.name === q.name)).map(q => ({ k: '', x: q.c[0], z: q.c[1], name: q.name, s: 0, p: 2, note: '', col: '#4c5a1e', from: up ? 1.6 : 1.4 }));
