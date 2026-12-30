// 〈獸群〉試驗場的各段（由 tools/herd-lab.mjs 叫起來；用法見那裡）
import path from 'node:path';
let log = console.log; const bad = []; const ok = (c, m) => { log((c ? '過 ' : '不過 ') + m); if (!c) bad.push(m); };
export async function main({ A, D, Q, W, H, want, log: lg, errs, open, shot, ev, close, labSide }) {
 
 log = lg; await open(); await ev(labSide);
  const e = await ev(async q => { XX.setAuto && XX.setAuto('off'); XX.debug.setLevel && XX.debug.setLevel(40); XX.setQuality(q); if (!(XX.modi.live && XX.modi.live.fl.dun.id === 'herdlab')) { const r = await HL.enter(); if (r) return r; } HL.regrid(); const H = XX.shouchao.herd; HL.H = H; HL.step0 = H.step; H.start({ seed: 3 }); const t = performance.now(); while (!H.isReady() && performance.now() - t < 120000) { XX.debug.step(1, 1 / 60); await new Promise(r => setTimeout(r, 0)); } window.__buildMs = performance.now() - t; return H.isReady() ? '' : 'not ready ' + H.gl.kits.map(k => k && k.step) + JSON.stringify(XX.errors.slice(-3)); }, Q);
  if (e) { log('開不了：' + e + ' ' + errs.join('\n')); await close(); process.exit(1); } log('身體備好 ' + (await ev(() => [Math.round(window.__buildMs), HL.H.gl.kits.map(k => k.K.k + ' ' + k.M.info.tris.join('/') + ' v' + k.M.nv + ' ' + k.bake.W + 'x' + k.bake.H).join(' ; ')].join(' ms  '))));
  log('腳滑（公尺）' + JSON.stringify(await ev(() => HL.H.gl.kits.map(k => [k.K.k, XX.shouchao.herdBody.slip(k.K.k, 'run', k.bake), XX.shouchao.herdBody.slip(k.K.k, 'trot', k.bake)]))));
  // 一格一格擺姿勢：不跑模擬，直接寫進陣列
  await ev(() => { HL.pose = (list) => { const H = HL.H, A = H.A; H.stop(); H.start({ seed: 3 }); HL.H.step = () => { }; let n = 0; for (const p of list) { const i = n++; for (const a of Object.values(A)) a[i] = 0; const C = H.gl.clips(p.k)[p.c]; A.kind[i] = p.k; A.size[i] = p.s || 1; A.seed[i] = p.sd == null ? .37 : p.sd; A.vr[i] = p.v || 0; A.wild[i] = p.w || 0; A.x[i] = p.x; A.z[i] = p.z; A.y[i] = p.y == null ? H.ground(p.x, p.z) : p.y; A.yaw[i] = p.yaw || 0; A.fA[i] = C.f0 + Math.min(p.f, .9999) * C.n; A.fade[i] = 1; A.st[i] = p.st || 1; A.clip[i] = 0; A.ph[i] = p.f; } H.n = n; H.time = 1; }; });
  const K = ['deer', 'wolf', 'boar', 'ape'], kinds = A.kind ? A.kind.split(',').map(k => K.indexOf(k)) : [0, 1, 2, 3], strip = async (name, clip, ks, n, o) => { o = o || {}; for (const k of ks) { await ev(([k, clip, n, o]) => { HL.wall = false; const L = [], z0 = 40, gap = [2.35, 2.2, 2.2, 2.3][k] * (o.gap || 1), row = o.row || 4; for (let i = 0; i < n; i++) L.push({ k, c: clip, f: (i + (o.f0 || 0)) / n * (o.span || 1), x: ((i % row) - (row - 1) / 2) * gap, z: z0 - ((i / row) | 0) * 0, yaw: o.yaw == null ? Math.PI / 2 : o.yaw, v: o.vr ? i % 3 : 0, w: o.vr ? i & 1 : 0, y: ((i / row) | 0) ? -1.85 * (o.dy || 1) : 0 }); for (const p of L) p.y = 30 + p.y - (((L.indexOf(p) / row) | 0) > 1 ? 1.2 : 0); HL.pose(L); HL.H.flat = 1; const h = o.h || 30, d = o.d || 9; HL.cam([0, h - .3 + (o.up || 0), z0 + d], [0, h - .3, z0]); HL.frame(3); }, [k, clip, n, o]); await shot(name + '-' + K[k]); } };
  if (want('strip')) await strip('run', 'run', kinds, 8, { d: 4.9 });
  if (want('trot')) await strip('trot', 'trot', kinds, 8, { d: 4.9 });
  if (want('roll')) for (const c of A.clip ? A.clip.split(',') : ['rollL', 'flip']) await strip(c, c, kinds, 12, { d: 5.4, yaw: Math.PI * .5, row: 4, gap: 1.15 });
  if (want('idle')) { await strip('look', 'look', kinds, 4, { d: 4.4, h: 31, yaw: .9, vr: 1, gap: .82 }); }
  if (want('mill')) await strip('mill', 'mill', kinds, 8, { d: 4.9 });
  if (want('ram')) await strip('ram', 'ram', kinds, 8, { d: 4.9 });
  if (want('climb')) await strip('climb', 'climb', [3], 8, { d: 6.2, yaw: Math.PI / 2 + .5 });
  await ev(() => { HL.H.step = HL.step0; HL.wall = true; HL.H.stop(); });
  const scene = async (name, sends, sec, cams, pre) => { await ev(([s, sec]) => { const H = HL.H; H.start({ seed: 5 }); for (const o of s) { if (o.at) continue; H.send(o); } HL.step(Math.round(sec * 60)); }, [sends, sec]); if (pre) await ev(pre); for (const [n, e, a] of cams) { await ev(([e, a]) => { HL.cam(e, a); HL.frame(8); }, [e, a]); const s = await ev(() => ({ c: HL.H.count(), g: HL.H.gl.stat() })); log(name + '-' + n + ' ' + JSON.stringify(s)); await shot(name + '-' + n); } };
  const big = [{ kind: 'wolf', n: 90, x: -6, w: 16, to: 'gate' }, { kind: 'deer', n: 90, x: 8, w: 16, to: 'gate' }, { kind: 'boar', n: 80, x: 0, w: 14, to: 'gate' }, { kind: 'ape', n: 30, x: -15, w: 6, to: 'wall' }];
  if (want('wall')) await scene('wall', big, 11, [['far', [6, 13.7, -10], [0, 1, 40]], ['bow', [14.8, 13.4, -9.4], [6, 1, 22]], ['side', [-14, 2.2, 34], [6, 1, 30]]]);
  if (want('gate')) await scene('gate', big, 21, [['top', [5, 13.4, -9.2], [0, 0, 2]], ['low', [13, 2.6, 6], [0, 1, -6]]]);
  if (want('tumble')) await scene('tumble', big, 12, [['a', [2, 6, 4], [0, .6, 16]], ['b', [-9, 2, 9], [0, .7, 13]]], () => { const H = HL.H; let k = 0; for (let j = 0; j < 5; j++) { k += H.hitLine(-9 + j * 4.5, 12, -9, -9 + j * 4.5, 0, 26, 1.6, 6, 1); HL.step(9); } window.__k = k; });
  if (want('near')) await scene('near', big, 11.5, [['a', [3, 1.5, 12], [-1, .8, 20]], ['b', [-9, 1.7, 20], [0, .8, 22]], ['c', [1, 13.4, -9.4], [0, 0, 14]]]);
  if (want('freeze')) await scene('freeze', big, 11.5, [['a', [2, 13.4, -9.4], [0, 1, 26]], ['b', [2, 1.8, 9], [0, 1, 19]]], () => { HL.H.freeze(true); HL.step(200); });
  if (want('climbs')) await scene('climbs', [{ kind: 'ape', n: 8, x: 12, w: 4, to: 'wall', z0: 60 }], 11.2, [['a', [22, 5, 6], [12, 5, -8]]]);
  if (want('night')) { await ev(() => { const m = XX.modi.live.fl.mood; HL.day = Object.assign({}, m); Object.assign(m, { amb: [.40, .37, .50], sun: [.86, .36, .30], dir: [.35, .55, .76], hor: [.16, .08, .09], fog: .6 }); HL.H.tune.red = .8; }); await scene('night', big, 11.5, [['a', [2, 13.4, -9.4], [0, 1, 26]], ['b', [2, 1.8, 6], [0, 1, 19]]]); await ev(() => { Object.assign(XX.modi.live.fl.mood, HL.day); HL.H.tune.red = 0; }); }
  if (want('perf')) for (const q of ['low', 'med', 'high']) {
    const r = await ev(async ([q, big]) => { XX.setQuality(q); const H = HL.H; H.start({ seed: 5 }); __PERF.virtual = false; const m = H.cap() / 290; for (const o of big) H.send(Object.assign({}, o, { n: Math.round(o.n * m) })); let sim = 0, f = 0; for (let i = 0; i < 780; i++) { const t = performance.now(); XX.modi && H.step(1 / 60); sim += performance.now() - t; f++; } HL.cam([6, 13.7, -10], [0, 1, 40]); HL.frame(30); __PERF.virtual = true; return { q, n: H.count(), sim: +(sim / f).toFixed(3), draw: +H.prof.draw.toFixed(3), g: H.gl.stat() }; }, [q, big]); log(JSON.stringify(r)); ok(r.g.draws <= 10, q + ' 繪製 ' + r.g.draws); ok(r.g.tris <= (q === 'low' ? 60000 : 260000), q + ' 三角 ' + r.g.tris);
  }
  await ev(q => { XX.setQuality(q); }, Q);
  if (want('rules')) { const { rules } = await import('./herd-lab-rules.mjs').catch(() => ({})); if (rules) await rules(ev, ok); }
  await ev(() => HL.H.stop()); const x = await ev(() => XX.errors.slice(-5).map(e => JSON.stringify(e).slice(0, 700))); for (const s of [...x, ...errs]) { ok(false, '錯誤 ' + s); }
  await close(); log(bad.length ? '有 ' + bad.length + ' 項不過' : '全部過'); process.exit(bad.length ? 1 : 0);
}
