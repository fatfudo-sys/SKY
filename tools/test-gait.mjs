#!/usr/bin/env node
// 站、走、慢跑、疾跑的動作量測。不開瀏覽器：直接用 src/lianyue 的骨架與動畫控制器，量「最後寫進骨頭」的姿勢。約十幾秒。
//
//   node tools/test-gait.mjs                      全部主角體格（漣月、男女青年與成年、孩童）的報告，並核對下面 LIMIT 的上下限；超出＝結束碼 1
//   node tools/test-gait.mjs --who lianyue,mYouth  只看這幾位（可寫 forms/ 的任何 id，含 mElder、p_zhou）
//   node tools/test-gait.mjs --only cycle,idle     cycle 走跑一個週期｜idle 站立 90 秒｜trans 起步、換速、停、轉彎｜slope 斜坡與石階｜guard 不該變的動作｜feet 腳下功夫
//   node tools/test-gait.mjs --curve               另外印出膝、髖、踝、臂在一個週期裡的曲線（每 5% 一個值）
//   node tools/test-gait.mjs --json OUT.json       全部數字存檔；--base OLD.json 與舊檔比較，只印有變的
//   node tools/test-gait.mjs --only guard          持械、招式、騎乘、游泳、起居等片段逐一算姿勢，與 tools/gait-guard.json 比；有差＝結束碼 1
//   node tools/test-gait.mjs --write-guard         重寫那份基準（只有刻意改了那些動作時才做）
//
// 數字的意思：角度是度、距離是公分。週期 0% ＝ 左腳跟著地。正常範圍取自一般成人平地步態的常見數值，標 * 的是超出；孩子與輕功疾跑本來就會超出一些。
// 腳底：鞋跟、前掌兩點跟著 foot 骨，腳尖跟著 toe 骨（骨架上的假想鞋底，不是衣服網格）。離地 1.2 公分以內算踩著，踩著時水平移動＝打滑；走跑週期裡移動得比身體一半還快的，另算貼地刮行（腳還在擺、鞋底卻擦著地）。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (f) => import(pathToFileURL(path.join(ROOT, 'src/lianyue', f))), A = {}; { const v = process.argv.slice(2), flag = new Set(['curve', 'write-guard']); for (let i = 0; i < v.length; i++) if (v[i].startsWith('--')) { const k = v[i].slice(2); A[k] = flag.has(k) ? true : v[++i]; } }
const { Rig } = await at('core/rig.js'), { Animator } = await at('anim/animator.js'), { FORMS } = await at('forms/index.js'), { CLIPS, addClips } = await at('anim/clips.js'), { MOVES } = await at('anim/moves.js'); await at('avatar.js');
for (const [k, l] of Object.entries(MOVES)) for (const [i, c] of l.entries()) { const n = c.name || `${k}_attack${i + 1}`; if (!CLIPS[n]) addClips({ [n]: c }); }
const TUNE = (() => { const s = fs.readFileSync(path.join(ROOT, 'src/xx/51-hero-acts.js'), 'utf8'), g = (k, d) => +(new RegExp('heroTune = \\{[^}]*?\\b' + k + ': ([\\d.]+)').exec(s)?.[1] ?? d); return { walkMax: g('walkMax', 1.9), moveMin: g('moveMin', 0.35) }; })();
const DEG = 180 / Math.PI, G0 = 9.81, { sin, cos, abs, max, min, hypot, atan2, sqrt } = Math, wrap = (a) => atan2(sin(a), cos(a)), R1 = (x) => (Number.isFinite(x) ? Math.round(x * 10) / 10 : null), mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1), rom = (a) => max(...a) - min(...a);
const MAIN = ['hips', 'spine', 'chest', 'neck', 'head', ...['L', 'R'].flatMap((S) => ['shoulder', 'upperArm', 'forearm', 'hand', 'thigh', 'calf', 'foot'].map((n) => `${S}_${n}`))];

// ───────────────────────── 一具身體：照遊戲的規則移動 ─────────────────────────
class Body {
  constructor(id, ground = null) {
    this.id = id; const F = id === 'lianyue' ? null : FORMS[id]; if (id !== 'lianyue' && !F) throw new Error('沒有這個體格：' + id);
    this.rig = new Rig(F); this.F = F; this.an = new Animator(this.rig); this.x = this.z = this.y = this.yaw = 0; this.vx = this.vz = 0; this.groundAt = ground; this.t = 0; this.loopK = ''; this.runT = -9; this.pre = new Map(); this.w = new Map(); this.steps = [];
    const f = F ? F.foot : { ankleY: 0.105, ankleZ: -0.034, ballZ: 0.052, heelZ: -0.096 }, J = this.rig.rest; this.legK = F ? F.legK : 1; this.leg = J.L_thigh.y; this.sole = { heel: [0, -f.ankleY, f.heelZ - f.ankleZ], ball: [0, -f.ankleY, f.ballZ - f.ankleZ], tip: [0, -J.L_toe.y, 0.065 * this.legK] };
    this.an.events.push((n, t, s) => { if (n === 'step') this.steps.push([this.t, s]); }); this.an.play('idle', { fade: 0 }); this.loopK = 'idle';
  }
  place() { const r = this.rig.root; r.position.set(this.x, this.y, this.z); r.rotation.set(0, this.yaw, 0); r.updateMatrixWorld(true); }
  /** 只更新動畫，速度由外面指定（量週期用：身體等速直走） */
  run(dt, speed) { this.vx = sin(this.yaw) * speed; this.vz = cos(this.yaw) * speed; this.x += this.vx * dt; this.z += this.vz * dt; return this.anim(dt, speed); }
  /** 遊戲裡的走法：wish＝[想去的方向（弧度）, 速度]，加減速、轉身與動作切換照 50-player.js、engine.html、51-hero-body.js */
  drive(dt, dir, want) {
    const inp = want > 0, a = 1 - Math.exp(-dt * (inp ? 18 : 16)); this.vx += ((inp ? sin(dir) * want : 0) - this.vx) * a; this.vz += ((inp ? cos(dir) * want : 0) - this.vz) * a; this.x += this.vx * dt; this.z += this.vz * dt; const sp = hypot(this.vx, this.vz);
    if (sp > 0.2) this.yaw += wrap(atan2(this.vx, this.vz) - this.yaw) * min(1, dt * 10); if (inp) this.yaw += wrap(dir - this.yaw) * (1 - Math.exp(-dt * 9));
    if (this.loopK === 'run' && sp > 2.5) this.runT = this.t; const brk = this.t - this.runT < 0.3 && sp < TUNE.walkMax && !inp, an = this.an;
    if (this.one && (inp || an.clip.loop)) { this.one = false; this.loopK = ''; } if (!this.one && brk && (this.loopK === 'run' || this.loopK === 'walk')) { this.runT = -9; this.one = true; an.play('brake', { fade: 0.1 }); an.loop = an.pick('idle'); }
    if (!this.one) { const k = sp > TUNE.moveMin ? (sp < TUNE.walkMax * (this.loopK === 'walk' ? 1.1 : 0.9) ? 'walk' : 'run') : 'idle'; if (k !== this.loopK) { this.loopK = k; an.play(k, { fade: k === 'idle' ? 0.3 : 0.2 }); } }
    return this.anim(dt, inp ? want : 0);
  }
  anim(dt, wish) {
    this.t += dt; if (this.groundAt) this.y = this.groundAt(this.x, this.z); this.place(); const env = { velocity: [this.vx, 0, this.vz], wind: [0, 0, 0], wish }; if (this.groundAt) env.groundAt = this.groundAt; this.an.update(dt, env); this.rig.root.updateMatrixWorld(true); return this.probe(dt);
  }
  pt(bone, p) { const e = this.rig.map[bone].matrixWorld.elements, [x, y, z] = p || [0, 0, 0]; return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; }
  /** 世界點 → 身體座標（原點在腳下、+Z 朝前、+X 左） */
  loc(p) { const x = p[0] - this.x, z = p[2] - this.z, c = cos(this.yaw), s = sin(this.yaw); return [x * c - z * s, p[1] - this.y, x * s + z * c]; }
  probe(dt) {
    const o = { t: this.t, phase: this.an.phase, L: {}, R: {} }, g = this.groundAt || (() => 0), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], ang = (a, b) => Math.acos(max(-1, min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (hypot(...a) * hypot(...b))))) * DEG;
    const hp = this.loc(this.pt('hips')), H = this.rig.map.hips.matrixWorld.elements, inv = (v) => [v[0] * H[0] + v[1] * H[1] + v[2] * H[2], v[0] * H[4] + v[1] * H[5] + v[2] * H[6], v[0] * H[8] + v[1] * H[9] + v[2] * H[10]]; o.hip = hp;
    const ax = (b, v) => { const q = this.rig.map[b].matrixWorld.elements, w = [q[0] * v[0] + q[4] * v[1] + q[8] * v[2], q[1] * v[0] + q[5] * v[1] + q[9] * v[2], q[2] * v[0] + q[6] * v[1] + q[10] * v[2]], c = cos(this.yaw), s = sin(this.yaw); return [w[0] * c - w[2] * s, w[1], w[0] * s + w[2] * c]; };
    { const f = ax('hips', [0, 0, 1]), x = ax('hips', [1, 0, 0]), c = ax('chest', [0, 0, 1]), h = ax('head', [0, 0, 1]); o.pelYaw = atan2(f[0], f[2]) * DEG; o.pelRoll = Math.asin(x[1]) * DEG; o.chestYaw = atan2(c[0], c[2]) * DEG; o.headYaw = atan2(h[0], h[2]) * DEG; o.headPitch = -Math.asin(h[1]) * DEG; const T = sub(this.loc(this.pt('neck')), hp); o.lean = atan2(T[2], T[1]) * DEG; o.side = atan2(T[0], T[1]) * DEG; }
    o.head = this.loc(this.pt('head'));
    for (const S of ['L', 'R']) {
      const q = o[S], sg = S === 'L' ? 1 : -1, hipJ = this.pt(`${S}_thigh`), kn = this.pt(`${S}_calf`), an = this.pt(`${S}_foot`), th = sub(kn, hipJ), sh = sub(an, kn), J = this.rig.rest, rest = this.restKnee ||= ang([J.L_calf.x - J.L_thigh.x, J.L_calf.y - J.L_thigh.y, J.L_calf.z - J.L_thigh.z], [J.L_foot.x - J.L_calf.x, J.L_foot.y - J.L_calf.y, J.L_foot.z - J.L_calf.z]);
      q.knee = ang(th, sh) - rest; const tl = inv(th); q.hip = atan2(tl[2], -tl[1]) * DEG; const f = ax(`${S}_foot`, [0, 0, 1]); q.pitch = -Math.asin(max(-1, min(1, f[1]))) * DEG; q.out = sg * atan2(f[0], f[2]) * DEG; { const k = this.rig.map[`${S}_foot`].quaternion; q.ankle = -2 * atan2(k.x, k.w) * DEG; if (q.ankle > 180) q.ankle -= 360; if (q.ankle < -180) q.ankle += 360; }
      const sho = this.pt(`${S}_upperArm`), el = this.pt(`${S}_forearm`), wr = this.pt(`${S}_hand`), u = sub(this.loc(el), this.loc(sho)), fo = sub(this.loc(wr), this.loc(el)); q.arm = atan2(u[2], -u[1]) * DEG; q.abd = sg * atan2(u[0], hypot(u[1], u[2])) * DEG; q.elbow = ang(u, fo); q.wrist = this.loc(wr); q.ank = this.loc(an);
      q.pts = {}; for (const k of ['heel', 'ball', 'tip']) { const p = this.pt(k === 'tip' ? `${S}_toe` : `${S}_foot`, this.sole[k]); q.pts[k] = p; } const h = (k) => q.pts[k][1] - g(q.pts[k][0], q.pts[k][2]); q.hh = h('heel'); q.hb = h('ball'); q.ht = h('tip'); q.low = min(q.hh, q.hb);
      const P = this.foot?.[S]; q.slip = 0; if (P && dt > 0) { const k = q.hh < q.hb ? 'heel' : 'ball', other = k === 'heel' ? 'ball' : 'heel', d = (n) => hypot(q.pts[n][0] - P[n][0], q.pts[n][2] - P[n][2]), was = min(P.hh, P.hb) < 0.012; if (q.low < 0.012 && was) q.slip = abs(q.hh - q.hb) < 0.004 ? min(d(k), d(other)) : d(k); } (this.foot ||= {})[S] = { ...q.pts, hh: q.hh, hb: q.hb };
    }
    // 關節角速度與它一格之間的跳動（弧度／秒）
    o.pop = 0; o.top = 0; for (const n of MAIN) { const b = this.rig.map[n], c = b.quaternion, p = this.pre.get(n); if (p && dt > 0) { let w = p[3] * c.w + p[0] * c.x + p[1] * c.y + p[2] * c.z, x = p[3] * c.x - p[0] * c.w - p[1] * c.z + p[2] * c.y, y = p[3] * c.y + p[0] * c.z - p[1] * c.w - p[2] * c.x, z = p[3] * c.z - p[0] * c.y + p[1] * c.x - p[2] * c.w; const l = hypot(x, y, z), a = 2 * atan2(l, abs(w)) / dt * (w < 0 ? -1 : 1), v = l < 1e-9 ? [0, 0, 0] : [x / l * a, y / l * a, z / l * a], lv = this.w.get(n); if (l && abs(a) > o.top) { o.top = abs(a); } if (lv) { const j = hypot(v[0] - lv[0], v[1] - lv[1], v[2] - lv[2]); if (j > o.pop) { o.pop = j; o.popAt = n; } } this.w.set(n, v); } this.pre.set(n, [c.x, c.y, c.z, c.w]); }
    return o;
  }
}

// ───────────────────────── 走跑一個週期 ─────────────────────────
/** 平地一般成人：走的步頻約 0.78·(v/√gl)^0.42·√(g/l)，跑約 2.8 步起、越快略增（粗估，只當參考） */
const cadence = (v, l, run) => (run ? (2.55 + 0.13 * v) * sqrt(0.92 / l) : 0.78 * Math.pow(v / sqrt(G0 * l), 0.42) * sqrt(G0 / l));
const REF = { // [下限, 上限]：走｜慢跑｜疾跑
  walk: { slip: [0, 1], skim: [0, 3], tip: [-1, 0.5], over: [-0.6, 9], hs: [0, 10], load: [10, 22], mid: [0, 10], swing: [50, 68], pitchHS: [-28, -10], pitchTO: [35, 65], hipMax: [20, 38], hipMin: [-22, -3], dorsi: [5, 16], plantar: [-25, -8], bob: [2, 5.5], sway: [2, 6], pelYaw: [4, 14], pelRoll: [2, 10], lean: [-2, 6], arm: [18, 45], elbow: [5, 40], armLag: [42, 58], headBob: [1.5, 5.5], cad: [0.88, 1.12], sym: [0, 3] },
  jog: { slip: [0, 1.5], skim: [0, 3], tip: [-1, 0.5], over: [-0.6, 12], hs: [8, 25], load: [30, 50], mid: [0, 50], swing: [75, 115], pitchHS: [-20, 8], pitchTO: [40, 75], hipMax: [25, 50], hipMin: [-20, 0], dorsi: [12, 30], plantar: [-35, -10], bob: [5, 11], sway: [0.5, 4], pelYaw: [6, 22], pelRoll: [3, 14], lean: [3, 12], arm: [35, 80], elbow: [65, 110], armLag: [45, 66], headBob: [4, 11], cad: [0.88, 1.12], sym: [0, 4] },
};
REF.run = { ...REF.jog, swing: [90, 130], hipMax: [40, 70], lean: [6, 20], arm: [0, 100], elbow: [0, 120] };
function cycle(id, name, v) {
  const b = new Body(id), dt = 1 / 120, kind = name === 'walk' ? 'walk' : v > 6 ? 'run' : 'jog'; b.an.play(name, { fade: 0.2 }); for (let i = 0; i < 360; i++) b.run(dt, v);
  const rec = []; let p = b.an.phase, wraps = 0, slip = 0, skim = 0, n = 0; b.steps.length = 0; while (wraps < 3 && n++ < 1200) { const o = b.run(dt, v); if (b.an.phase < p) { wraps++; } p = b.an.phase; if (wraps >= 1 && wraps < 3) { rec.push(o); for (const q of [o.L, o.R]) q.slip > 0.5 * v * dt ? skim += q.slip : slip += q.slip; } }
  const one = rec.slice(0, rec.findIndex((o, i) => i && o.phase < rec[i - 1].phase)), N = 100, bin = (f) => Array.from({ length: N }, (_, i) => { const q = i / N; let k = one.findIndex((o) => o.phase >= q); if (k < 0) k = one.length - 1; const a = one[max(0, k - 1)], c = one[k], w = c.phase > a.phase ? max(0, min(1, (q - a.phase) / (c.phase - a.phase))) : 0; return f(a) + (f(c) - f(a)) * w; });
  const C = { knee: bin((o) => o.L.knee), hip: bin((o) => o.L.hip), ankle: bin((o) => o.L.ankle), pitch: bin((o) => o.L.pitch), arm: bin((o) => o.L.arm), elbow: bin((o) => o.L.elbow), low: bin((o) => o.L.low * 100), pelvis: bin((o) => o.hip[1] * 100) }, Cr = { knee: bin((o) => o.R.knee), arm: bin((o) => o.R.arm), elbow: bin((o) => o.R.elbow) };
  let to = 100; const down = bin((o) => (o.L.low < 0.012 ? 1 : 0)); for (let i = 5; i < N; i++) if (down[i] < 0.5) { to = i; break; } const air = bin((o) => (o.L.low > 0.012 && o.R.low > 0.012 ? 1 : 0)).filter((x) => x > 0.5).length;
  const seg = (a, f, t) => a.slice(Math.round(f), Math.max(Math.round(f) + 1, Math.round(t))), lagOf = (a, c) => { const ma = mean(a), mc = mean(c); let best = -9, k = 0; for (let s = 0; s < N; s++) { let q = 0; for (let i = 0; i < N; i++) q += (a[(i + s) % N] - ma) * (c[i] - mc); if (q > best) { best = q; k = s; } } return k; }, rms = (a, c) => sqrt(mean(a.map((x, i) => (x - c[(i + 50) % N]) ** 2)));
  const per = one.length * dt, st = 2 / per, h = bin((o) => o.hip[1] * 100), wL = one.map((o) => o.L.wrist), path3 = (w) => w.reduce((s, q, i) => s + (i ? hypot(q[0] - w[i - 1][0], q[1] - w[i - 1][1], q[2] - w[i - 1][2]) : 0), 0) * 100, sw = seg(C.low, to + 6, 94), swt = seg(bin((o) => min(o.L.hh, o.L.hb, o.L.ht) * 100), to + 6, 94);
  const M = { stance: to, flight: air, cadence: Math.round(st * 100) / 100, cad: Math.round(st / cadence(v, b.leg, kind !== 'walk') * 100) / 100, step: R1(v / st * 100), slip: R1(slip / 4 * 100), skim: R1(skim / 4 * 100), under: R1(min(...rec.flatMap((o) => [o.L.low, o.R.low])) * 100), tip: R1(min(...rec.flatMap((o) => [o.L.ht, o.R.ht])) * 100), clear: R1(min(...swt)), hs: R1(C.knee[0]), load: R1(max(...seg(C.knee, 4, to * 0.42))), mid: R1(min(...seg(C.knee, to * 0.35, to * 0.85))), toKnee: R1(C.knee[min(99, to)]), swing: R1(max(...seg(C.knee, to, 100))), swingAt: C.knee.indexOf(max(...seg(C.knee, to, 100))), hipMax: R1(max(...C.hip)), hipMin: R1(min(...C.hip)), dorsi: R1(max(...seg(C.ankle, 5, to))), plantar: R1(min(...seg(C.ankle, to - 12, min(100, to + 12)))), pitchHS: R1(C.pitch[0]), pitchTO: R1(max(...seg(C.pitch, to - 8, min(100, to + 3)))),
    bob: R1(rom(h)), bobLow: h.indexOf(min(...h)), sway: R1(rom(one.map((o) => o.hip[0])) * 100), pelYaw: R1(rom(one.map((o) => o.pelYaw))), pelRoll: R1(rom(one.map((o) => o.pelRoll))), chestYaw: R1(rom(one.map((o) => o.chestYaw))), headYaw: R1(rom(one.map((o) => o.headYaw))), headBob: R1(rom(one.map((o) => o.head[1])) * 100), lean: R1(mean(one.map((o) => o.lean))), side: R1(rom(one.map((o) => o.side))),
    arm: R1(rom(C.arm)), armR: R1(rom(Cr.arm)), armMid: R1(mean(C.arm)), armFwd: R1(max(...C.arm)), armBack: R1(min(...C.arm)), elbow: R1(mean(C.elbow)), elbowR: R1(mean(Cr.elbow)), elbowRom: R1(rom(C.elbow)), abd: R1(mean(one.map((o) => o.L.abd))), armLag: lagOf(C.arm, C.hip), wristZ: R1(mean(wL.map((w) => w[2])) * 100), wristPath: R1(path3(wL)), wristR: R1(path3(one.map((o) => o.R.wrist))), feetX: R1((mean(one.filter((o) => o.L.low < 0.012).map((o) => o.L.ank[0])) - mean(one.filter((o) => o.R.low < 0.012).map((o) => o.R.ank[0]))) * 100), out: R1(mean(one.map((o) => o.L.out))), sym: R1(rms(C.knee, Cr.knee)), symArm: R1(rms(C.arm, Cr.arm)), top: Math.round(max(...rec.map((o) => o.top)) * DEG / 10) * 10, pop: R1(max(...rec.map((o) => o.pop))), popAt: rec.reduce((a, o) => (o.pop > a.pop ? o : a)).popAt };
  M.over = M.clear; return { kind, M, C };
}
const NAMES = { stance: '著地期 %', flight: '騰空 %', cadence: '步頻 步/秒', cad: '步頻÷腿長應有', step: '步長', slip: '每步打滑（踩實時）', skim: '每步貼地刮行', under: '鞋底最低', tip: '腳尖最低', over: '擺動期離地最小', hs: '膝・著地', load: '膝・承重', mid: '膝・單腳中', toKnee: '膝・離地', swing: '膝・擺動最大', swingAt: '　在週期 %', hipMax: '髖・最前屈', hipMin: '髖・最後伸', dorsi: '踝・背屈', plantar: '踝・蹬地', pitchHS: '腳掌・著地（負＝腳跟先）', pitchTO: '腳掌・離地', bob: '骨盆起伏', bobLow: '　最低在 %', sway: '骨盆左右', pelYaw: '骨盆轉幅', pelRoll: '骨盆傾幅', chestYaw: '胸轉幅', headYaw: '頭轉幅', headBob: '頭起伏', lean: '軀幹前傾', arm: '左上臂擺幅', armR: '右上臂擺幅', armMid: '上臂平均（正＝前）', elbow: '左肘平均', elbowR: '右肘平均', elbowRom: '左肘變化', abd: '上臂外張', armLag: '臂與同側腿相差 %', wristZ: '左腕前後平均', wristPath: '左腕一週期路程', wristR: '右腕一週期路程', feetX: '兩腳印橫距', out: '腳尖外開', sym: '膝左右差', symArm: '臂左右差', top: '最快關節 度/秒', pop: '最大跳動 弧度/秒', popAt: '　哪個關節' };

// ───────────────────────── 站立 ─────────────────────────
function idle(id, T = 90) {
  const b = new Body(id), dt = 1 / 60, r = []; for (let i = 0; i < 120; i++) b.drive(dt, 0, 0); let slip = 0, last = null; for (let i = 0; i < T * 60; i++) { const o = b.drive(dt, 0, 0); slip += o.L.slip + o.R.slip; const pts = [o.hip, o.head, o.L.wrist, o.R.wrist]; o.move = last ? max(...pts.map((p, j) => hypot(p[0] - last[j][0], p[1] - last[j][1], p[2] - last[j][2]))) / dt * 1000 : 0; last = pts; r.push(o); }
  const x = r.map((o) => o.hip[0] * 1000), share = r.map((o) => { const a = o.L.ank, c = o.R.ank; return (o.hip[0] - c[0]) / ((a[0] - c[0]) || 1); });
  // 重心：骨盆左右位置的轉折，走超過 th 公釐才算一次
  const turns = (a, th) => { const out = []; let lo = a[0], hi = a[0], li = 0, hiI = 0, d = 0; for (let i = 1; i < a.length; i++) { if (a[i] > hi) { hi = a[i]; hiI = i; } if (a[i] < lo) { lo = a[i]; li = i; } if (d >= 0 && hi - a[i] > th) { if (d) out.push([hiI, hi]); d = -1; lo = a[i]; li = i; } else if (d <= 0 && a[i] - lo > th) { if (d) out.push([li, lo]); d = 1; hi = a[i]; hiI = i; } } return out; };
  const gaps = (q) => q.slice(1).map((e, i) => (e[0] - q[i][0]) * dt), W = turns(x, 8), Gz = []; { const hy = r.map((o) => o.headYaw), base = [...hy].sort((p, q) => p - q)[hy.length >> 1]; let on = false; hy.forEach((v, i) => { if (!on && abs(v - base) > 8) { on = true; Gz.push([i, v]); } else if (on && abs(v - base) < 4) on = false; }); }
  let still = 0, run = 0; for (const o of r) { run = o.move < 6 ? run + dt : 0; still = max(still, run); }
  const rep = (a) => { const m = mean(a), q = a.filter((_, i) => i % 6 === 0).map((v) => v - m), n = q.length, e = mean(q.map((v) => v * v)) || 1e-9; let best = 0, at = 0; for (let L = 40; L < 450; L++) { let s = 0; for (let i = 0; i + L < n; i++) s += q[i] * q[i + L]; s /= (n - L) * e; if (s > best) { best = s; at = L / 10; } } return [Math.round(best * 100) / 100, at]; }, g = gaps(W), gg = gaps(Gz), sd = (a) => sqrt(mean(a.map((v) => (v - mean(a)) ** 2)));
  const [rx, rxAt] = rep(x), [ry, ryAt] = rep(r.map((o) => o.headYaw));
  return { shifts: W.length, shiftGap: R1(mean(g)), shiftSd: R1(sd(g)), shiftMm: R1(rom(x)), share: [Math.round(min(...share) * 100), Math.round(max(...share) * 100)], roll: R1(rom(r.map((o) => o.pelRoll))), kneeL: R1(mean(r.map((o) => o.L.knee))), kneeR: R1(mean(r.map((o) => o.R.knee))), kneeRom: R1(max(rom(r.map((o) => o.L.knee)), rom(r.map((o) => o.R.knee)))), heelL: R1(mean(r.map((o) => o.L.hh)) * 100), looks: Gz.length, lookGap: R1(mean(gg)), lookSd: R1(sd(gg)), look: R1(rom(r.map((o) => o.headYaw))), still: R1(still), busy: Math.round(r.filter((o) => o.move > 6).length / r.length * 100), move: R1(mean(r.map((o) => o.move))), handMm: R1(max(...['L', 'R'].map((S) => hypot(...[0, 1, 2].map((j) => rom(r.map((o) => o[S].wrist[j] * 1000))))))), repeatX: rx, repeatXAt: rxAt, repeatY: ry, repeatYAt: ryAt, slip: R1(slip * 100), pop: R1(max(...r.map((o) => o.pop))), series: r.filter((_, i) => i % 30 === 0).map((o) => [R1(o.t), R1(o.hip[0] * 1000), R1(o.headYaw)]) };
}
const IN = { shifts: '換重心次數／90 秒', shiftGap: '　平均相隔秒', shiftSd: '　相隔的離散', shiftMm: '骨盆左右總幅 公釐', share: '重心在兩腳間 %（0 右腳 100 左腳）', roll: '骨盆傾幅', kneeL: '左膝平均', kneeR: '右膝平均', kneeRom: '膝變化', heelL: '左腳跟離地', looks: '轉頭看的次數', lookGap: '　平均相隔秒', lookSd: '　相隔的離散', look: '頭轉總幅', still: '最長一動不動 秒', busy: '看得出在動 %', move: '平均動速 公釐/秒', handMm: '手的活動範圍 公釐', repeatX: '重心重複度（1＝一模一樣）', repeatXAt: '　每幾秒', repeatY: '轉頭重複度', repeatYAt: '　每幾秒', slip: '腳滑總計', pop: '最大跳動' };

// ───────────────────────── 起步、換速、停、轉彎 ─────────────────────────
const PLAN = [['站→走', 1.5, 0, 1.35], ['走→慢跑', 1.5, 0, 4.4], ['慢跑→疾跑', 1.2, 0, 8.2], ['疾跑→慢跑', 1.2, 0, 4.4], ['慢跑→停', 1.6, 0, 0], ['站→慢跑', 1.2, 0, 4.4], ['慢跑轉 90°', 1.0, 90, 4.4], ['慢跑轉 180°', 1.2, 270, 4.4], ['慢跑→走', 1.2, 270, 1.35], ['走轉 90°', 1.2, 0, 1.35], ['走→停', 1.6, 0, 0], ['原地轉 90° 起步', 1.0, 90, 1.35]];
function trans(id) {
  const b = new Body(id), dt = 1 / 60, out = {}; for (let i = 0; i < 90; i++) b.drive(dt, 0, 0);
  for (const [n, T, d, v] of PLAN) { let slip = 0, sMax = 0, pop = 0, at = '', pt = 0, low = 9, lone = { L: 0, R: 0 }; const t0 = b.t, a = T * 60, w = min(a, 42); for (let i = 0; i < a; i++) { const o = b.drive(dt, d / DEG, v); if (i < w) { for (const S of ['L', 'R']) { const s = o[S].slip; slip += s; lone[S] = s > 0.0004 ? lone[S] + s : 0; sMax = max(sMax, lone[S]); low = min(low, o[S].low); } } if (o.pop > pop && i < w) { pop = o.pop; at = o.popAt; pt = b.t - t0; } } out[n] = { slip: R1(slip * 100), once: R1(sMax * 100), pop: R1(pop), at, t: Math.round(pt * 100) / 100, low: R1(low * 100) }; }
  { // 站著被轉向（面向採集物、鎖定的人）：角度一格內改掉或很快轉過去
    const c = new Body(id); for (let i = 0; i < 90; i++) c.drive(dt, 0, 0); let s = 0; for (let i = 0; i < 40; i++) { c.yaw += wrap(Math.PI / 2 - c.yaw) * (1 - Math.exp(-dt * 12)); const o = c.drive(dt, 0, 0); s += o.L.slip + o.R.slip; } out['站著轉身 90°'] = { slip: R1(s * 100) }; }
  return out;
}

// ───────────────────────── 斜坡、石階 ─────────────────────────
function slope(id) {
  const out = {}, tan = (a) => Math.tan(a / DEG), dt = 1 / 60;
  const cases = { '站・面朝上坡 15°': [(x, z) => z * tan(15), 0], '站・側對坡 15°': [(x, z) => x * tan(15), 0], '站・左腳高一階 16': [(x) => (x > 0 ? 0.16 : 0), 0], '走上坡 15°': [(x, z) => z * tan(15), 1.35], '走下坡 15°': [(x, z) => -z * tan(15), 1.35], '慢跑上坡 15°': [(x, z) => z * tan(15), 4.4], '走上石階 16/32': [(x, z) => Math.floor(z / 0.32) * 0.16, 1.35], '慢跑下石階 16/32': [(x, z) => -Math.floor(z / 0.32) * 0.16, 4.4] };
  for (const n in cases) { const [g, v] = cases[n], b = new Body(id, g); let dig = 0, gap = 0, slip = 0, k = 0, hop = 0, ly = 0, m = 0; for (let i = 0; i < 300; i++) { const o = b.drive(dt, 0, v), hy = o.hip[1] + b.y; if (i > 120) { m++; dig = min(dig, o.L.hh, o.L.hb, o.R.hh, o.R.hb); const c = v > 0 ? min(o.L.low, o.R.low) : max(o.L.low, o.R.low); if (v > 2 ? false : c > 0.012) gap = max(gap, c); slip += o.L.slip + o.R.slip; hop = max(hop, abs(hy - ly)); if (min(o.L.hh, o.L.hb, o.R.hh, o.R.hb) < -0.02) k++; } ly = hy; } out[n] = { dig: R1(dig * 100), digT: Math.round(k / m * 100), gap: v > 2 ? null : R1(gap * 100), hop: R1(hop * 100) }; }
  return out;
}

// ───────────────────────── 不該變的動作 ─────────────────────────
/** 這次可以改的：空手的站、走、跑（含長者）。以它們為底的人物片段（p_…）只列出，不判失敗 */
const FREE = /^(idle|walk|run|brake|[mwce]_(idle|walk|run|brake)|m_idle_lord|w_idle_lady|e_idle_f|e_walk_f)$/, SOFT = /^p_/, GF = path.join(ROOT, 'tools/gait-guard.json');
function guard() {
  const rigs = new Map(), out = {}, get = (n) => { const m = /^p_([a-z]+)_/.exec(n), id = m && FORMS['p_' + m[1]] ? 'p_' + m[1] : { m: 'mYouth', w: 'fYouth', c: 'mChild', e: 'mElder' }[/^([mwce])_/.exec(n)?.[1]] || ''; if (!rigs.has(id)) rigs.set(id, new Rig(id ? FORMS[id] : null)); return rigs.get(id); };
  for (const n of Object.keys(CLIPS).sort()) { if (FREE.test(n)) continue; const rig = get(n), a = new Animator(rig); a._switch(CLIPS[n], 0); rig.root.position.set(0, 0, 0); let h = 0x811c9dc5; for (let i = 0; i < 72; i++) { rig.root.position.z += 2 / 60; rig.root.updateMatrixWorld(true); a.update(1 / 60, { velocity: [0, 0, 2], wind: [0, 0, 0], wish: 2, groundAt: () => 0 }); if (i % 10 === 5 && a.clip === CLIPS[n] /* 單次動作播完會回到站姿，那段不算它的 */) for (const m of [...MAIN, 'L_toe', 'R_toe']) { const q = rig.map[m].quaternion, s = q.w < 0 ? -1 : 1; for (const v of [q.x * s, q.y * s, q.z * s]) h = Math.imul(h ^ (Math.round(v * 2000) & 0xffff), 16777619) >>> 0; } } out[n] = h.toString(36); }
  return out;
}

// ───────────────────────── 腳下功夫（footing.js） ─────────────────────────
// 釘住的腳不動、站著時不抖、轉身有踏步、急停不滑；沒有 loco 的片段在播完前與關掉腳下功夫逐位元相同；每幀多花的時間
const FEET = { drift: 0.3, still: 0.05, turn: 3, start: 6, stop: 10, sink: 2.5, cpu: 0.1 }; // stop：慢跑時身體一幀走 7.3 公分，落地那一幀免不了
function feet(id) {
  const dt = 1 / 60, b = new Body(id), out = {}, lock = b.an.foot.f; let drift = 0, slip = 0, tap = [0, 0]; const stand = (n) => { go(n, 0, 0); };
  const where = () => lock.map((q) => [q.on, b.x + q.X * cos(b.yaw) + q.Z * sin(b.yaw), b.z + q.Z * cos(b.yaw) - q.X * sin(b.yaw)]); let was = null; // 上一幀結束時的位置：腳的座標是用那一刻的朝向記的
  const go = (n, d, v) => { for (let i = 0; i < n; i++) { const o = b.drive(dt, d, v), now = where(); slip += o.L.slip + o.R.slip; if (was) now.forEach((q, j) => { if (was[j][0] && q[0]) drift = max(drift, hypot(q[1] - was[j][1], q[2] - was[j][2])); if (was[j][0] && !q[0]) tap[j]++; }); was = now; } };
  stand(90); slip = 0; go(120, 0, 0); out.still = +(slip * 100).toFixed(2); slip = 0; go(45, 0, 4.4); out.start = +(slip * 100).toFixed(1); go(60, 0, 4.4); go(12, Math.PI / 2, 4.4); go(40, 0, 4.4); let worst = 0, sum = 0; for (let k = 0; k < 10; k++) { slip = 0; go(60, 0, 0); worst = max(worst, slip); sum += slip; go(70 + k * 4, 0, 4.4); } out.stop = +(worst * 100).toFixed(1); out.stopAvg = +(sum * 10).toFixed(1); stand(120);
  tap = [0, 0]; slip = 0; for (let i = 0; i < 60; i++) { b.yaw += wrap(Math.PI / 2 - b.yaw) * (1 - Math.exp(-dt * 12)); go(1, 0, 0); } out.turn = +(slip * 100).toFixed(1); out.tap = tap.join('＋'); out.drift = +(drift * 100).toFixed(2);
  const c = new Body(id, (x, z) => x * 0.27); let sink = 0; for (let i = 0; i < 150; i++) { const o = c.drive(dt, 0, 0); if (i > 60) sink = min(sink, o.L.low, o.R.low); } out.sink = +(sink * 100).toFixed(1);
  const h = new Body(id, (x, z) => z * 0.1), F = h.an.foot, u = F.update, T = []; F.update = function (...a) { const t = performance.now(); u.apply(F, a); T.push(performance.now() - t); }; for (let i = 0; i < 1500; i++) h.drive(dt, 0, i % 500 < 250 ? 1.35 : 4.4); T.splice(0, 500); T.sort((x, y) => x - y); out.cpu = +T[T.length >> 1].toFixed(4);
  out.bad = Object.entries({ drift: out.drift > FEET.drift, still: out.still > FEET.still, turn: out.turn > FEET.turn || tap[0] < 1 || tap[1] < 1, start: out.start > FEET.start, stop: out.stop > FEET.stop, sink: out.sink < -FEET.sink, cpu: out.cpu > FEET.cpu }).filter((q) => q[1]).map((q) => q[0]); return out;
}
/** 沒有 loco 的片段：腳下功夫開著、關著，播完之前每根骨頭都要一樣 */
async function apart() {
  const { locoOf } = await at('anim/footing.js'), bad = []; let n = 0; for (const k of Object.keys(CLIPS)) { if (locoOf(CLIPS[k])) continue; n++; const m = /^p_([a-z]+)_/.exec(k), id = m && FORMS['p_' + m[1]] ? 'p_' + m[1] : { m: 'mYouth', w: 'fYouth', c: 'mChild', e: 'mElder' }[/^([mwce])_/.exec(k)?.[1]];
    const [a, b] = [0, 1].map((off) => { const r = new Rig(id ? FORMS[id] : null), an = new Animator(r); if (off) an.foot.update = () => {}; an._switch(CLIPS[k], 0); return an; }); let d = false;
    for (let i = 0; i < 90 && !d; i++) { for (const x of [a, b]) { x.rig.root.position.z = i / 30; x.rig.root.rotation.y = i * 0.01; x.rig.root.updateMatrixWorld(true); x.update(1 / 60, { velocity: [0, 0, 2], wish: 2, groundAt: (x, z) => z * 0.2 }); } if (a.clip.name !== k && a.clip !== CLIPS[k]) break; for (const q in a.rig.map) { const u = a.rig.map[q].quaternion, v = b.rig.map[q].quaternion; if (u.x !== v.x || u.y !== v.y || u.z !== v.z || u.w !== v.w) { d = true; break; } } } if (d) bad.push(k); } return { n, bad };
}

// ───────────────────────── 輸出 ─────────────────────────
const WHO = (A.who || 'lianyue,fYouth,fAdult,mYouth,mAdult,mChild').split(','), ONLY = new Set((A.only || 'cycle,idle,trans,slope,guard,feet').split(',')), RES = {}, t0 = Date.now(); let bad = 0;
// ───────────────────────── 上下限 ─────────────────────────
// 目標範圍是改動作前就定好的（舊版在這些項目多半不合格）；括號是舊版的數字。還沒達到目標的另外標「守」：限在現在的數字稍外面，只防再退步，不代表已經夠好。
const LIMIT = {
  cycle: {
    'walk@0.8': { flight: [0, 0], cad: [0.92, 1.2], slip: [0, 2], skim: [0, 2], under: [-1, 1], swing: [54, 66], sym: [0, 3], symArm: [0, 4] },
    'walk@1.35': { flight: [0, 0], cad: [0.92, 1.2], slip: [0, 2], skim: [0, 2], under: [-1, 1], hs: [2, 16], load: [12, 26], toKnee: [24, 42], swing: [54, 66], bob: [2.5, 4.5], arm: [24, 50], armR: [24, 50], pelYaw: [4, 11], pelRoll: [2, 6], sym: [0, 3], symArm: [0, 4] }, // 舊：步頻 1.38～1.53 倍、刮地 5～11、漣月右臂擺幅 6
    'walk@1.8': { flight: [0, 0], cad: [0.92, 1.2], slip: [0, 2], skim: [0, 2], under: [-1, 1], load: [12, 38], swing: [54, 66], sym: [0, 3] },
    'run@3': { flight: [10, 36], slip: [0, 2], under: [-1, 1], toKnee: [8, 28], swing: [80, 105], sym: [0, 3] },
    'run@4.4': { flight: [24, 43], slip: [0, 2], under: [-1, 1], hs: [12, 28], load: [35, 57], toKnee: [8, 28], swing: [80, 105], arm: [38, 66], armR: [38, 66], armMid: [-25, -5], elbow: [70, 95], abd: [0, 22], sym: [0, 3], symArm: [0, 4] }, // 舊：騰空 54、離地前後膝鎖在 3 度。守：騰空（目標 36，孩子 41）、承重（目標 45）
    'run@8.2': { flight: [40, 78], slip: [0, 2], under: [-1, 1], swing: [90, 120], sym: [0, 4] },
  },
  trans: { '站→走': 4, '走→慢跑': 4, '慢跑→疾跑': 4, '疾跑→慢跑': 4, '慢跑→停': 10, '站→慢跑': 5, '慢跑轉 90°': 10, '慢跑轉 180°': 6, '慢跑→走': 5, '走轉 90°': 5, '走→停': 4, '原地轉 90° 起步': 9, '站著轉身 90°': 3 }, // 0.7 秒內腳滑，公分。舊：22～82
  pop: 62, // 關節最大跳動，守：孩子由慢跑進疾跑約 55
  slope: { '站・面朝上坡 15°': [1.2, 3.5, 1], '站・側對坡 15°': [1.2, 3.5, 1], '站・左腳高一階 16': [1.2, 3.5, 1], '走上坡 15°': [1.5, 5, 2.5], '走下坡 15°': [1.5, 5, 2.5], '慢跑上坡 15°': [2, 99, 4], '走上石階 16/32': [13, 20, 4.5], '慢跑下石階 16/32': [15, 99, 7] }, // [陷入, 懸空, 骨盆一格升降]。守：石階兩項（只在 2～3% 的時間陷入）；舊：陷 16～24、升降 16～17
  digT: 5, // 陷入超過 1 公分的時間 %（舊：49～61）
  idle: { shifts: [4, 15], shiftMm: [60, 170], repeatX: [-1, 0.8], pop: [0, 12], still: [0, 9] }, // 舊：90 秒內骨盆只動 13～25 公釐
};
const JUDGED = new Set(['lianyue', 'fYouth', 'fAdult', 'mYouth', 'mAdult', 'mChild', 'fChild']); // 長者與人物沿用舊片段，只報數字
function judge(id, r) {
  const out = [], ck = (n, v, a, b) => { if (typeof v === 'number' && !(v >= a && v <= b)) out.push(`${n} ${v}（${a}～${b}）`); };
  for (const [k, m] of Object.entries(r.cycle || {})) for (const [n, [a, b]] of Object.entries(LIMIT.cycle[k] || {})) ck(`${k} ${NAMES[n] || n}`, m[n], a, b);
  for (const [k, q] of Object.entries(r.trans || {})) { ck(`${k} 滑`, q.slip, 0, LIMIT.trans[k] ?? 0); ck(`${k} 跳`, q.pop, 0, LIMIT.pop); }
  for (const [k, q] of Object.entries(r.slope || {})) { const l = LIMIT.slope[k] || [0, 0, 0]; ck(`${k} 陷`, q.dig, -l[0], 99); ck(`${k} 陷的時間`, q.digT, 0, LIMIT.digT); ck(`${k} 懸`, q.gap, -99, l[1]); ck(`${k} 升降`, q.hop, 0, l[2]); }
  for (const [n, [a, b]] of Object.entries(LIMIT.idle)) if (r.idle) ck(`站立 ${n}`, r.idle[n], a, b);
  return out;
}
const pad = (s, n) => { s = String(s); let w = 0; for (const c of s) w += /[^\x00-\xff]/.test(c) && !/[°・…]/.test(c) ? 2 : 1; return s + ' '.repeat(max(0, n - w)); };
if (A['write-guard']) { fs.writeFileSync(GF, JSON.stringify(guard(), null, 0).replace(/,/g, ',\n') + '\n'); console.log('已寫', GF); process.exit(0); }
const CASES = [['walk', 0.8], ['walk', 1.35], ['walk', 1.8], ['run', 3], ['run', 4.4], ['run', 8.2]];
for (const id of WHO) {
  const r = RES[id] = {}; console.log(`\n━━━━ ${id} ${id === 'lianyue' ? '漣月' : FORMS[id].name || ''} ━━━━`);
  if (ONLY.has('cycle')) {
    r.cycle = {}; const c = CASES.map(([n, v]) => { const q = cycle(id, n, v); r.cycle[`${n}@${v}`] = q.M; if (A.curve) (r.curve ||= {})[`${n}@${v}`] = q.C; return q; }); console.log(pad('走跑（* 超出一般範圍）', 30) + CASES.map(([n, v]) => pad(`${n} ${v}`, 11)).join(''));
    for (const k in NAMES) console.log(pad(NAMES[k], 30) + c.map((q) => { const v = q.M[k], f = REF[q.kind][k]; return pad(v + (f && (v < f[0] || v > f[1]) ? ' *' : ''), 11); }).join(''));
    if (A.curve) for (const [i, q] of c.entries()) for (const k in q.C) console.log(pad(`${CASES[i].join(' ')} ${k}`, 22) + q.C[k].filter((_, j) => j % 5 === 0).map((v) => String(Math.round(v)).padStart(5)).join(''));
  }
  if (ONLY.has('idle')) { const q = r.idle = idle(id); console.log('— 站立'); console.log(Object.keys(IN).map((k) => `${IN[k]} ${q[k]}`).join('｜')); }
  if (ONLY.has('trans')) { r.trans = trans(id); console.log('— 切換後 0.7 秒：腳滑總計／單次最長，關節最大跳動（弧度/秒）與位置、秒'); for (const n in r.trans) { const q = r.trans[n]; console.log('  ' + pad(n, 18) + (q.pop === undefined ? `滑 ${q.slip}` : `滑 ${q.slip} / ${q.once}　跳 ${q.pop} ${q.at} ${q.t}s　鞋底最低 ${q.low}`)); } }
  if (ONLY.has('slope')) { r.slope = slope(id); console.log('— 斜坡石階：鞋底陷入最深（與時間 %），支撐腳懸空最多，骨盆一格最大升降'); for (const n in r.slope) { const q = r.slope[n]; console.log('  ' + pad(n, 20) + `陷 ${q.dig}（${q.digT}%）　懸 ${q.gap ?? '—'}　升降 ${q.hop}`); } }
}
for (const id of WHO) if (JUDGED.has(id)) { const q = judge(id, RES[id]); if (q.length) { bad = 1; console.log(`\n✗ ${id} 超出上下限：\n  ` + q.join('\n  ')); } }
if (ONLY.has('guard')) { const now = guard(), old = fs.existsSync(GF) ? JSON.parse(fs.readFileSync(GF, 'utf8')) : {}, diff = Object.keys({ ...now, ...old }).filter((n) => now[n] !== old[n]), soft = diff.filter((n) => SOFT.test(n)), hard = diff.filter((n) => !SOFT.test(n)); console.log(`\n不該變的動作：${Object.keys(now).length} 個片段，變了 ${hard.length} 個${hard.length ? '：' + hard.slice(0, 40).join(' ') : ''}${soft.length ? `\n跟著改的人物片段（要看圖）：${soft.join(' ')}` : ''}`); if (hard.length) bad = 1; }
if (A.base) { const B = JSON.parse(fs.readFileSync(A.base, 'utf8')); console.log('\n與舊檔比較（舊 → 新）'); for (const id of WHO) for (const s of ['cycle', 'idle', 'trans', 'slope']) { const flat = (o, p = '') => Object.entries(o || {}).flatMap(([k, v]) => (k === 'series' ? [] : v && typeof v === 'object' && !Array.isArray(v) ? flat(v, p + k + ' ') : [[p + k, JSON.stringify(v)]])), o = Object.fromEntries(flat(B[id]?.[s])); for (const [k, v] of flat(RES[id]?.[s])) if (o[k] !== v) console.log(`  ${id} ${k}: ${o[k]} → ${v}`); } }
if (ONLY.has('feet')) { console.log('\n腳下功夫（公分；cpu 毫秒／幀，取中位數）'); for (const id of WHO) { const q = (RES[id] ||= {}).feet = feet(id); console.log('  ' + pad(id, 10) + `釘住漂移 ${q.drift}　站著滑 ${q.still}　起步滑 ${q.start}　煞停滑 ${q.stop}（十個時刻最差，平均 ${q.stopAvg}）　轉身滑 ${q.turn}（左右踏步 ${q.tap}）　側坡陷 ${q.sink}　cpu ${q.cpu}${q.bad.length ? '　✗ ' + q.bad.join(' ') : ''}`); if (q.bad.length) bad = 1; } const q = await apart(); console.log(`  不走不站的片段 ${q.n} 個，播完前受影響 ${q.bad.length} 個${q.bad.length ? '：' + q.bad.slice(0, 20).join(' ') : ''}`); if (q.bad.length) bad = 1; }
if (A.json) fs.writeFileSync(path.resolve(A.json), JSON.stringify(RES));
console.log(`\n用時 ${((Date.now() - t0) / 1000).toFixed(1)} 秒`); process.exit(bad);
