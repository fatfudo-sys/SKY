// 〈獸群〉試驗場：接口的規矩（由 tools/herd-lab-shots.mjs 叫起來）
export async function rules(ev, ok) {
  const r = await ev(() => {
    const H = HL.H, A = H.A, o = {}, dt = 1 / 60, run = (s, f) => { for (let i = 0; i < s * 60; i++) { H.step(dt); if (f) f(i); } }, bad = () => { let b = 0; for (let i = 0; i < H.n; i++) if (!(Math.abs(A.x[i]) < 60 && A.z[i] < 200 && A.z[i] > -9 && A.y[i] > -9 && A.y[i] < 60 && A.fA[i] >= 0)) b++; return b; };
    HL.cam([0, 30, 170], [0, 30, 200]);
    H.start({ seed: 9 }); H.send({ kind: 'wolf', n: 40, x: 0, w: 14, to: 'gate' }); run(5); o.sent = H.count();
    // 腳有沒有滑：一幀走的路 ÷ 步距，要等於相位走的
    let worst = 0, m = 0; const K = Object.values(H.K); run(3, () => { }); for (let q = 0; q < 60; q++) { const p = [], n = H.n; for (let i = 0; i < n; i++) p.push([A.x[i], A.z[i], A.ph[i], A.clip[i], A.yaw[i]]); H.step(dt); for (let i = 0; i < n && n === H.n; i++) { if (A.clip[i] > 1 || A.clip[i] !== p[i][3] || A.v[i] < 3) continue; const L = (A.clip[i] ? K[A.kind[i]].trot : K[A.kind[i]].step) * A.size[i], y = A.yaw[i], d = (A.x[i] - p[i][0]) * Math.sin(y) + (A.z[i] - p[i][1]) * Math.cos(y); let e = A.ph[i] - p[i][2]; if (e < 0) e += 1; worst += Math.abs(e * L - d) / dt; m++; } } o.slip = +(worst / Math.max(1, m)).toFixed(3);
    const z0 = H.near(0, 40, 200).sort((a, b) => a.z - b.z)[0].z; o.line = H.hitLine(-16, 1, z0 + 6, 16, 1, z0 + 6, 5, 6, 1); let t = 0; for (let i = 0; i < H.n; i++) if (A.st[i] === 5) t++; o.tum = t; run(4); let f = 0; for (let i = 0; i < H.n; i++) if (A.st[i] === 6 && A.vz[i] > 2) f++; o.back = f; run(11); o.after = H.count().all; o.n = H.n; o.bad1 = bad();
    // 嚇退
    H.start({ seed: 9 }); H.send({ kind: 'deer', n: 30, x: 0, w: 8 }); run(7); const c = H.near(0, 60, 300)[0]; o.scare = H.scare(c.x, c.z, 14, 4); run(4); f = 0; for (let i = 0; i < H.n; i++) if (A.st[i] === 6 && A.vz[i] > 2) f++; o.scared = f;
    // 停住、抬頭、再跑
    H.start({ seed: 9 }); H.send({ kind: 'boar', n: 30, x: 0, w: 12 }); run(8); H.freeze(true); run(3.5); let v = 0; for (let i = 0; i < H.n; i++) v = Math.max(v, A.v[i]); o.still = v; o.frozen = H.frozen; H.freeze(false); run(2.5); v = 0; for (let i = 0; i < H.n; i++) v += A.v[i] / H.n; o.again = +v.toFixed(2);
    // 撞門、爬牆
    let g = 0, w = 0, wx = 0; H.on.gate = () => g++; H.on.wall = (k, x) => { w++; wx = Math.max(wx, Math.abs(x - 12)); }; H.start({ seed: 9 }); H.send({ kind: 'boar', n: 24, x: 0, w: 8 }); H.send({ kind: 'ape', n: 6, x: 12, w: 4, to: 'wall', z0: 60 }); run(35); o.gate = g; o.wall = w; o.wx = +wx.toFixed(2); o.cnt = H.count(); o.bad2 = bad(); o.disc = H.hitDisc(0, -5, 7, { power: 2, stun: { boar: 3 } }); run(2.5); let ly = 0; for (let i = 0; i < H.n; i++) if (A.st[i] === 5) ly++; o.lying = ly; run(4); H.on.gate = H.on.wall = null;
    // 上限、擠滿、一直打
    H.start({ seed: 2 }); for (const k of ['deer', 'wolf', 'boar', 'ape']) H.send({ kind: k, n: 160, x: 0, w: 20, to: k === 'ape' ? 'wall' : 'gate' }); let mx = 0, j = 0; run(40, i => { mx = Math.max(mx, H.n); if (i % 50 === 0) H.hitDisc(((i * 7) % 40) - 20, (i * 3) % 50, 5); if (i % 400 === 0) H.scare(5, 20, 6, 4); }); o.max = mx; o.cap = H.cap(); o.bad3 = bad(); H.leave(); run(14); o.left = H.count().all; H.send({ kind: 'deer', n: 6, x: -6, w: 3, to: 'pass' }); run(20); o.pass = H.n;
    H.stop(); HL.frame(3); o.stop = [H.n, H.count().all, H.gl.stat().draws]; H.gl.free(); o.free = [H.gl.ok, H.gl.kits.length]; H.start({ seed: 1 }); for (let i = 0; i < 6000 && !H.isReady(); i++) XX.debug.step(1, dt); H.send({ kind: 'deer', n: 8 }); run(3); HL.cam([0, 8, 80], [0, 1, 100]); HL.frame(3); o.again2 = [H.n, H.gl.stat().draws, gl.getError()]; H.stop(); return o;
  });
  console.log(JSON.stringify(r));
  ok(r.sent.all === 40, '送 40 就有 40'); ok(r.slip < .12, '腳滑每秒 ' + r.slip + ' 公尺'); ok(r.line > 0 && r.line <= 6 && r.tum === r.line, '一箭打退 ' + r.line); ok(r.back >= r.line - 1, '爬起來往回跑 ' + r.back); ok(r.after === 40 - r.line, '跑掉的淡掉了 ' + r.after); ok(r.scare > 0 && r.scared >= r.scare, '嚇退 ' + r.scare); ok(r.still < .05 && r.frozen, '停住'); ok(r.again > 3, '再跑起來 ' + r.again);
  ok(r.gate > 5, '撞門 ' + r.gate + ' 下'); ok(r.wall === 6 && r.wx < 3, '爬上牆 ' + r.wall + '，離缺口 ' + r.wx); ok(r.disc > 0 && r.lying > 0, '滾石打退 ' + r.disc + '，還暈著 ' + r.lying); ok(r.max <= r.cap && r.max > r.cap * .9, '上限 ' + r.max + '／' + r.cap); ok(!r.bad1 && !r.bad2 && !r.bad3, '沒有跑到外頭的 ' + [r.bad1, r.bad2, r.bad3]); ok(r.left === 0, '全部退走'); ok(r.pass === 0, '路過的走完了'); ok(!r.stop[0] && !r.stop[1], '停了就沒有了 ' + r.stop); ok(!r.stop[2] && !r.free[0] && !r.free[1] && r.again2[0] === 8 && r.again2[1] > 0 && !r.again2[2], '收掉資源之後還能再開 ' + r.again2);
}
