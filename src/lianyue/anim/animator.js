// 動畫控制器：動作取樣 → 慣性化過場 → 疊加層(呼吸/視線/眨眼) → IK 解算寫入骨骼。
import * as GX from '../gl/index.js';
import { PoseSolver, SLOTS, SIZE, ANGLE } from './ik.js';
import { CLIPS, evaluate, sample, sm } from './clips.js';
import { Footing, locoOf } from './footing.js';
const V3 = GX.Vector3, Q4 = GX.Quaternion, clamp = GX.MathUtils.clamp, TAU = Math.PI * 2, wrapA = (a) => a - TAU * Math.round(a / TAU);

/**
 * const anim = new Animator(rig, api, springs);
 * anim.play('walk', {fade:.28, speed:1, onDone}); anim.setExpression('smile', .8); anim.lookAt(worldPos|null);
 * anim.events.push((name, time) => {...})  事件：step / cast:charge / cast:release / attack:hit / jump:up / jump:land / spin
 */
export class Animator {
  constructor(rig, api = {}, springs = null) {
    this.rig = rig; this.api = api; this.springs = springs; this.solver = new PoseSolver(rig); this.names = Object.keys(CLIPS); this.events = [];
    this.P = new Float64Array(SIZE); this.cur = new Float64Array(SIZE); this.prev = new Float64Array(SIZE); this.vel = new Float64Array(SIZE); // 取樣值 / 輸出值 / 上幀輸出 / 速度
    this.x0 = new Float64Array(SIZE); this.v0 = new Float64Array(SIZE); this.fadeT = 0; this.fade = 0;
    this.time = 0; this.clock = 0; this.phase = 0; this.rate = 1; this.stride = 1; this.clip = this.loop = this.pick('idle'); this.speed = 1; this.onDone = null; this.started = false;
    this.expr = {}; this.user = {}; this.sent = {}; this.blinkT = 1.6; this.blinkP = -1; this.seed = 7; this.look = null; this.gaze = { yaw: 0, pitch: 0, w: 0, ex: 0, ey: 0 }; this.ground = 0; this.slim = 1; this.flair = 0; this.wind = new V3();
    this.arms = ['L', 'R'].flatMap((S) => ['shoulder', 'upperArm', 'forearm', 'hand'].map((n) => ({ b: rig.map[`${S}_${n}`], q: new Q4(), q1: new Q4(), r: new V3(), w: new V3() })));
    this.isArm = new Uint8Array(SIZE); for (const S of ['L', 'R']) for (const k of ['clav', 'u', 'f', 'hq', 'h', 'ik', 't', 'e']) { const [o, d] = SLOTS[`${S}.${k}`]; this.isArm.fill(1, o, o + d); }
    this.ctx = { phase: 0, stride: 1, k: 1, solver: this.solver, form: rig.form, rig, speed: 0, sprint: 0, seed: 0, gaze: 0, acc: 0, turn: 0, plant: new Float64Array(2) }; this.lefty = !!rig.form?.lefty; this.foot = new Footing(this); this.env = null; this.idles = 0; this.gaitT = 9; this.idHash = [...(rig.form?.id || 'lianyue')].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 0x811c9dc5) % 9973;
  }
  /** 動作名 → 片段：體格可以有自己的版本（form.clips），對外仍用原來的名字（片段的 as） */
  pick(name) { const m = this.own?.[name] || this.rig.form?.clips[name]; return (m && CLIPS[m]) || CLIPS[name]; }
  get current() { return this.clip.as || this.clip.name; }
  get state() { return { name: this.clip.as || this.clip.name, time: this.time, loop: !!this.clip.loop, base: this.loop.as || this.loop.name, phase: this.phase, progress: this.clip.loop ? 0 : Math.min(1, this.time / this.clip.dur) }; }

  /** 播放動作。循環動作重複呼叫不會重來；單次動作結束後自動回到上一個循環動作 */
  play(name, { fade = 0.28, speed = 1, onDone = null, lift = 1 } = {}) {
    const c = Object.hasOwn(CLIPS, name) && this.pick(name); if (!c) return false; if (!(speed > 0 && speed < 1e3)) speed = 1; if (!(fade >= 0 && fade < 60)) fade = 0.28; if (!Number.isFinite(lift)) lift = 1; this.air = lift; this.speed = speed; this.onDone = onDone;
    if (c.loop && c === this.clip && fade > 0) { this.loop = c; return true; }
    this._switch(c, fade); return true;
  }
  _switch(c, fade) {
    const from = this.clip, kind = locoOf(c); if (kind === 'idle') this.ctx.seed = this.idHash + 37 * this.idles++; // 每次停下來，站的節奏都不同（可重現）
    if (c.gait && (!from.gait || kind && this.gaitT < 0.2 && this.started)) { if (!from.gait) this.gaitT = 0; this.phase = kind && this.started && fade > 0 ? this.foot.phase(c, this.env) : 0.10; } // 起步：承重的腳留著，另一隻先跨（剛起步就換成跑，再對一次）；其他動作由左腳承重開始
    if (kind && fade > 0 && this.started) this.foot.switched(kind, fade);
    this.clip = c; this.time = 0; this.fired = -1; if (c.loop) this.loop = c; if (!c.loop || !c.gait) this.time = 0;
    if (fade <= 0 || !this.started) { this.fade = 0; this.snap = true; return; } this.fade = Math.max(fade, c.minFade || 0, from.minFade || 0); this.fadeT = 0; this.capture = true;
  }
  /** 疊加層：只蓋過動作片段有寫到的欄位（例如走路時上半身拔劍，腳步照走）。同時只有一層，結束後自動淡出 */
  layer(name, { onDone = null, onEvent = null, at = 0, speed = 1, upper = false } = {}) { const c = this.pick(name); if (!c) return false; if (this.over) this.unlayer(); this.over = { c, t: at, t0: at, w: 0, onDone, onEvent, speed, upper }; return true; }
  /** 只取上半身（腰以上）疊到正在進行的循環上：邊跑、邊飛、騰空時出招。軀幹在世界中的朝向照招式的設計，不受底下的骨盆影響 */
  _upper(P, dt) {
    const o = this.over, c = o.c, t0 = o.t, k = Math.max(o.speed, 1e-3); /* 停住的那一幀 speed 是 0：下限避免 0/0 */ o.t += dt * o.speed; const w = o.w = sm(0, 0.07 * k, o.t - o.t0) * (1 - sm(c.dur - 0.24 * k, c.dur, o.t)), T = this.T ||= new Float64Array(SIZE); evaluate(c, o.t, this.ctx, T);
    const E = (A, k, out) => { const i = SLOTS[k][0]; return out.setFromEuler(_e.set(A[i], A[i + 1], A[i + 2], 'YXZ')); }, S = SLOTS;
    { const D = E(T, 'hipR', _q).multiply(E(T, 'spine', _q2)).multiply(E(T, 'chest', _q2)), B = _q3.setFromAxisAngle(_v.set(0, 1, 0), P[0]).multiply(E(P, 'hipR', _q2)); D.premultiply(B.invert()); if (D.w < 0) D.set(-D.x, -D.y, -D.z, -D.w); const a = 2 * Math.acos(clamp(D.w, -1, 1)), h = 0.5 * Math.min(1, 1.5 / Math.max(a, 1e-6)); _q2.identity().slerp(D, h); _e.setFromQuaternion(_q2, 'YXZ'); for (const k of ['spine', 'chest']) { const i = S[k][0]; T[i] = _e.x; T[i + 1] = _e.y; T[i + 2] = _e.z; } }
    const lerpTo = (k) => { const [i, d] = S[k]; for (let j = i; j < i + d; j++) P[j] += (T[j] - P[j]) * w; }; for (const k of ['spine', 'chest', 'neck', 'head', 'hold', 'tilt']) lerpTo(k);
    for (const s of ['L', 'R']) { for (const k of ['clav', 'u', 'f', 'h', 'ik', 't', 'e', 'fin']) lerpTo(`${s}.${k}`); const i = S[`${s}.hq`][0]; let g = 0; for (let j = 0; j < 4; j++) g += P[i + j] * T[i + j]; g = g < 0 ? -1 : 1; for (let j = 0; j < 4; j++) P[i + j] += (T[i + j] * g - P[i + j]) * w; }
    for (const [t, n] of c.events || []) if (t0 <= t && o.t > t) { o.onEvent?.(n); this._emit(n, t); } if (this.over === o && o.t >= c.dur) { this.over = null; o.onDone?.(true); }
  }
  /** 立刻收掉疊加層（被別的動作打斷） */
  unlayer() { const o = this.over; this.over = null; if (!o) return; this.capture = true; this.fade = Math.max(this.fade, 0.25); this.fadeT = 0; o.onDone?.(false); }
  _layer(P, dt) {
    if (this.over.upper) return this._upper(P, dt);
    const o = this.over, c = o.c, t0 = o.t; o.t += dt; const w = o.w = sm(0, c.fin ?? 0.16, o.t) * (1 - sm(c.dur - (c.fout ?? 0.3), c.dur, o.t)), T = this.T ||= new Float64Array(SIZE); T.set(P); for (const tr of c.tracks) sample(tr, o.t, T);
    for (const { o: i, d } of c.tracks) { if (!HQ.has(i)) { for (let j = 0; j < d; j++) P[i + j] += (T[i + j] - P[i + j]) * w; continue; }
      let s = 0; for (let j = 0; j < 4; j++) s += P[i + j] * T[i + j]; const S = o.sign ||= {}; if (S[i] === undefined || w > 0.999) S[i] = s < 0 ? -1 : 1; // 繞哪一邊轉只在權重為 0 或 1 時決定，淡入淡出途中不改，才不會突然翻手
      const a = Math.acos(clamp(s * S[i] / (Math.hypot(P[i], P[i + 1], P[i + 2], P[i + 3]) * Math.hypot(T[i], T[i + 1], T[i + 2], T[i + 3]) || 1), -1, 1)), n = Math.sin(a), u = n < 1e-3 ? 1 - w : Math.sin(a * (1 - w)) / n, v = (n < 1e-3 ? w : Math.sin(a * w) / n) * S[i]; for (let j = 0; j < 4; j++) P[i + j] = P[i + j] * u + T[i + j] * v; }
    for (const [t, n] of c.events || []) if (t0 <= t && o.t > t) o.onEvent?.(n); if (this.over === o && o.t >= c.dur) { this.over = null; o.onDone?.(true); }
  }
  /** 姿勢壞掉（NaN）時：丟掉疊加層與過場，下一幀直接擺成動作本身的姿勢 */
  heal() { this.over = null; this.snap = true; this.capture = this.capArms = false; this.late = this.fade = this.fadeT = 0; if (!Number.isFinite(this.time)) this.time = 0; if (!(this.speed >= 0)) this.speed = 1; if (!Number.isFinite(this.phase)) this.phase = 0; Object.assign(this.gaze, { yaw: 0, pitch: 0, w: 0, ex: 0, ey: 0 }); this.look = null; this.lift = null; this.ground = this.flair = this.lay = 0; this.slim = 1; this.lastTurn = undefined; this.br = undefined; this.wind.set(0, 0, 0); this.solver.soft = 0.003; this.foot.reset(); this.ctx.sprint = 0; }
  setExpression(name, w = 1) { if (w > 0) this.user[name] = w; else delete this.user[name]; }
  /** 看向世界座標（頭、頸、眼一起分擔），null 取消 */
  lookAt(p) { const q = Array.isArray(p) ? p : p && [p.x, p.y, p.z]; this.look = q && [0, 1, 2].every((i) => Number.isFinite(q[i])) ? (this.look || new V3()).fromArray(q) : null; }

  update(dt, env = {}) {
    dt = clamp(+dt || 0, 0, 0.1); this.env = env; this.gaitT += dt; const h = dt * this.speed; this.clock += dt; const t0 = this.time; this.time += h;
    this._gait(dt, env); this._pace(dt, env); let c = this.clip;
    if (c.events) for (const [t, n] of c.events) if (t0 <= t && this.time > t) this._emit(n, t);
    if (!c.loop && this.time >= c.dur) { const cb = this.onDone; this.onDone = null; this._switch(this.loop, c.out ?? 0.45); this.speed = 1; cb?.(c.as || c.name); c = this.clip; }
    this.rig.carry = (this.over || { c }).c.carry || 0; this.rig.fan = (this.over || { c }).c.fan; this.rig.palms = !!(this.over || { c }).c.palms; /* 兩掌要空出來（對掌）：手上的東西先收起 */ /* 手上的隨身物（阿蓮的壺與傘）：片段寫 carry 才拿著（2：只拿壺，傘留在背後）；fan：白芷的扇子開合（不寫就看手的高低） */ this.ctx.solver = this.solver; this.foot._clear(); const P = evaluate(c, this.time, this.ctx, this.P); if (c.air) this._ballistic(c, P); if (this.late) { this.fade = this.late; this.fadeT = 0; this.capture = true; this.late = 0; }
    if (this.over) { const cap = this.capture; this._layer(P, dt); if (this.capture && !cap && !this.snap) { this.late = this.fade; this.capture = false; this.fade = 0; } } // 疊加層的事件（換手）換了底下的動作：這一幀的姿勢仍是舊的，過場留到下一幀才記差距，否則手臂會跳一下
    if (this.lefty) { mirror(P); const p = this.ctx.plant, q = p[0]; p[0] = p[1]; p[1] = q; } this._blend(P, dt); this.prev.set(this.cur); this.out ||= new Float64Array(SIZE); this.out.set(this.cur); this._unskate(this.out, dt); this.foot.update(this.out, P, dt, env); this._additive(this.out, dt); this.solver.apply(this.out); this._blendArms(dt); this.hands?.(this.out, dt); this._face(dt);
    if (this.springs) { // 與物理系統的橋接：地面高度、動作自帶氣流
      const y = this.out[0]; this.springs.whirl = c.whirl && !this.snap ? clamp(wrapA(y - (this.lastTurn ?? y)), -1.5, 1.5) : 0; this.lastTurn = y;
      const k = 1 - Math.exp(-dt * 5); this.ground += ((c.ground || 0) - this.ground) * (this.snap ? 1 : k); this.springs.groundOffset = this.ground; this.slim += ((c.slim ?? 1) - this.slim) * (this.snap ? 1 : k); this.springs.slim = this.slim; this.lay = (this.lay || 0) + ((c.lay && this.time > (c.lay[0] || 0) && this.time < c.lay[1] ? 1 : 0) - (this.lay || 0)) * (this.snap ? 1 : 1 - Math.exp(-dt * 7)); this.springs.lay = this.lay < 0.002 ? 0 : this.lay; this.springs.seat = clamp((1 - this.slim) / 0.75, 0, 1); this.flair += ((c.flair || 0) - this.flair) * (this.snap ? 1 : 1 - Math.exp(-dt * (c.flair && !(c.events?.[0]?.[1] === 'attack:hit' && this.time > c.events[0][0] + 0.12) ? 12 : 6))); this.springs.flair = this.flair; this.solver.soft += ((c.gait ? 0.045 : 0.003) - this.solver.soft) * (this.snap ? 1 : k);
      let [wx, wy, wz] = c.wind || [0, 0, 0]; if (c.updraft) { const u = sm(c.updraft[0], c.updraft[0] + 0.5, this.time) * (1 - sm(c.updraft[1], c.updraft[1] + 0.4, this.time)); wy += c.updraft[2] * u; } _v.set(wx, wy, wz); this.wind.lerp(_v, this.snap ? 1 : k); this.springs.clipWind = this.wind;
    }
    this.snap = false; this.started = true;
  }
  /** 非步行動作中，腳若貼著地面快速平移就略微抬起 → 看起來是跨步而不是滑行 */
  _unskate(P, dt) {
    const k = this.lift ||= { L: [0, 0, 0], R: [0, 0, 0] }; for (const S of ['L', 'R']) { const o = SLOTS[S + '.foot'][0], a = k[S], v = dt > 0 && !this.snap ? Math.hypot(P[o] - a[1], P[o + 2] - a[2]) / dt : 0; a[1] = P[o]; a[2] = P[o + 2]; const want = locoOf(this.clip) || this.clip.gait || this.clip.air || this.clip.ground ? 0 : clamp((v - 0.25) * 0.05, 0, 0.055) * (1 - sm(0.0, 0.06, P[o + 1])); a[0] += (want - a[0]) * (1 - Math.exp(-dt * 22)); P[o + 1] += a[0]; }
  }
  /** 給片段看的情況：真實速度、疾跑的程度、正在看人的程度 */
  _pace(dt, env) { const x = this.ctx, v = env.velocity; x.speed = v ? Math.hypot(v[0] ?? v.x ?? 0, v[2] ?? v.z ?? 0) : this.clip.gait?.speed || 0; const t = sm(5.2, 7.6, x.speed); x.sprint += (t - x.sprint) * (this.snap ? 1 : 1 - Math.exp(-dt * 9)); if (t === 0 && x.sprint < 0.004) x.sprint = 0; x.gaze = this.look ? this.gaze.w : this.gaze.w > 0.01 ? this.gaze.w : 0; }
  _emit(n, t, side) { if (side && this.lefty) side = side === 'L' ? 'R' : 'L'; for (const f of this.events) if (typeof f === 'function') f(n, t, side); }
  /** 步態相位：由實際速度決定步頻與步幅，腳掌與地面同速 */
  _gait(dt, env) {
    const g = this.clip.gait; if (!g) return; const v = env.velocity; let s = v ? (Array.isArray(v) ? Math.hypot(v[0] || 0, v[2] || 0) : Math.hypot(v.x || 0, v.z || 0)) : g.speed; if (v) s /= (this.rig.root.getWorldScale(_w).y || 1) * (this.rig.form ? this.rig.form.legK : 1); /* 步幅以角色自身比例計，放大縮小時腳才不打滑 */ if (!(s > 0.05)) s = g.speed * (v ? 0.35 : 1);
    const r = clamp(s / g.speed, 0.3, 2.6), step = g.step * Math.pow(r, g.pow ?? 0.55), rate = s / (2 * step) * this.speed, p = this.phase; this.phase = (p + rate * dt) % 1; this.ctx.phase = this.phase; this.ctx.stride = 2 * step; this.ctx.r = r; this.ctx.k = clamp(0.45 + 0.55 * r, 0.4, 1.15);
    const cross = (x) => (p < x && p + rate * dt >= x) || p + rate * dt >= x + 1; if (cross(0.03)) this._emit('step', this.time, 'L'); if (cross(0.53)) this._emit('step', this.time, 'R');
  }
  /** 騰空段：整體沿拋物線上升（腳、骨盆一起） */
  _ballistic(c, P) { const [a, b, H] = c.air, x = (this.time - a) / (b - a); if (x <= 0 || x >= 1) return; const y = H * (this.air ?? 1) * (1 - Math.pow(Math.abs(2 * x - 1), 2.15)); P[SLOTS.hip[0] + 1] += y; P[SLOTS['L.foot'][0] + 1] += y; P[SLOTS['R.foot'][0] + 1] += y; }

  /** 慣性化過場：切換瞬間記下「姿勢差＋速度差」，以臨界阻尼衰減到 0。動作無縫、可隨時打斷 */
  _blend(P, dt) {
    const { cur, vel, x0, v0 } = this;
    if (this.snap) { cur.set(P); vel.fill(0); x0.fill(0); v0.fill(0); return; }
    if (this.capture) { this.capture = false; this.capArms = true; for (let i = 0; i < SIZE; i++) { const k = this.isArm[i] ? 0 : 1; x0[i] = (cur[i] - P[i]) * k; v0[i] = vel[i] * k; } for (const i of ANGLE) { x0[i] = wrapA(x0[i]); this.cur[i] = P[i] + x0[i]; } this.fadeT = 0; }
    this.ka = this.kb = 0; let a = 0, b = 0; if (this.fade > 0) { this.fadeT += dt; const w = 5.2 / this.fade, t = this.fadeT, e = Math.exp(-w * t); a = (1 + w * t) * e; b = t * e; if (e * (1 + w * t) < 1e-4) this.fade = 0; this.ka = a; this.kb = b; }
    for (let i = 0; i < SIZE; i++) { const o = cur[i], n = P[i] + a * x0[i] + b * v0[i]; if (dt > 0) vel[i] = clamp((n - o) / dt, -12, 12); cur[i] = n; }
  }
  /** 手臂在骨骼旋轉空間做慣性化：大角度過場（胸前 ↔ 身後）不會因方向向量對消而翻轉 */
  _blendArms(dt) {
    for (const A of this.arms) {
      const Q = A.b.quaternion;
      if (this.snap) { A.r.set(0, 0, 0); A.w.set(0, 0, 0); A.q1.copy(Q); } else if (this.capArms) { rotVec(_q.copy(Q).invert().premultiply(A.q), A.r); rotVec(_q.copy(A.q1).invert().premultiply(A.q), A.w).multiplyScalar(1 / Math.max(this.dt0, 1e-3)); if (A.w.length() > 14) A.w.setLength(14); }
      if (this.ka > 0) { _v.copy(A.r).multiplyScalar(this.ka).addScaledVector(A.w, this.kb); const l = _v.length(); if (l > 1e-6) Q.premultiply(_q.setFromAxisAngle(_v.multiplyScalar(1 / l), l)); }
      if (dt > 0) { A.q1.copy(A.q); } A.q.copy(Q); if (this.snap) A.q1.copy(Q);
    }
    this.capArms = false; if (dt > 0) this.dt0 = dt;
  }
  _additive(P, dt) {
    const c = this.clip, t = this.clock, S = SLOTS; this.br = (this.br ?? c.breathe ?? 1) + ((c.breathe ?? 1) - (this.br ?? 1)) * (1 - Math.exp(-dt * 3));
    // 呼吸：吸短呼長；胸、鎖骨、手依序帶動
    const f = (x) => { x = ((x % TAU) + TAU) % TAU; return Math.sin(x + 0.45 * Math.sin(x)); }, w = t * TAU / 4.4, b = f(w) * this.br, b2 = f(w - 0.5) * this.br;
    P[S.chest[0]] -= 0.014 * b; P[S.spine[0]] += 0.005 * b; P[S.neck[0]] += 0.008 * b2; for (const s of ['L', 'R']) { P[S[`${s}.clav`][0]] += 0.018 * b; P[S[`${s}.u`][0] + 1] += 0.012 * b2; P[S[`${s}.t`][0] + 1] += 0.003 * b2; }
    this._lookLayer(P, dt);
  }
  _lookLayer(P, dt) {
    const g = this.gaze, S = SLOTS, lim = this.clip.look ?? 0.5; let ty = 0, tp = 0, on = 0;
    if (this.look && lim > 0) { // 以胸腔座標估算目標角度
      const r = this.rig.root; _v.copy(this.look); r.worldToLocal(_v); const c = this.rig.rest.head; _v.sub(_w.set(P[S.hip[0]], P[S.hip[0] + 1] + 0.05, P[S.hip[0] + 2]).add(c)); const body = P[S.turn[0]] + P[S.hipR[0] + 1] + P[S.spine[0] + 1] + P[S.chest[0] + 1];
      ty = wrapA(Math.atan2(_v.x, _v.z) - body) - P[S.neck[0] + 1] - P[S.head[0] + 1]; ty = wrapA(ty); tp = -Math.atan2(_v.y, Math.hypot(_v.x, _v.z)) - P[S.neck[0]] - P[S.head[0]] - P[S.chest[0]] - P[S.spine[0]] - P[S.hipR[0]]; on = Math.abs(ty) < 1.9 ? lim : 0;
    }
    const k = 1 - Math.exp(-dt * 4.2), ke = 1 - Math.exp(-dt * 13); g.w += (on - g.w) * k; const Y = clamp(ty, -1.05, 1.05) * on, T = clamp(tp, -0.45, 0.45) * on; g.yaw += (Y * 0.72 - g.yaw) * k; g.pitch += (T * 0.7 - g.pitch) * k;
    P[S.neck[0] + 1] += g.yaw * 0.38; P[S.head[0] + 1] += g.yaw * 0.62; P[S.neck[0]] += g.pitch * 0.35; P[S.head[0]] += g.pitch * 0.65; P[S.head[0] + 2] -= g.yaw * 0.06;
    // 眼睛先到、頭後到；沒有目標時偶爾微微飄移視線
    this.saccT = (this.saccT ?? 0) - dt; if (this.saccT <= 0) { this.saccT = 0.9 + this._rnd() * 2.6; this.sx = (this._rnd() - 0.5) * 0.22; this.sy = (this._rnd() - 0.6) * 0.12; }
    const ex = clamp((Y - g.yaw) * 1.9, -1, 1) + this.sx * (1 - 0.6 * g.w), ey = clamp(-(T - g.pitch) * 2.4, -1, 1) + this.sy * (1 - 0.6 * g.w); g.ex += (ex - g.ex) * ke; g.ey += (ey - g.ey) * ke; this.api.head?.setGaze?.(g.ex, g.ey);
  }
  _rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  /** 表情：動作建議值 + 使用者指定（優先）＋ 自動眨眼 */
  _face(dt) {
    const H = this.api.head; if (!H?.setExpression) return; const want = { ...(this.clip.expr || {}), ...this.user }, k = this.snap ? 1 : 1 - Math.exp(-dt * 7);
    for (const n of new Set([...Object.keys(this.expr), ...Object.keys(want)])) { const a = this.expr[n] || 0, b = want[n] || 0; this.expr[n] = Math.abs(b - a) < 1e-3 ? b : a + (b - a) * k; }
    if (this.clip.still || this.rig.form?.noBlink) this.blinkT = 1.2; this.blinkT -= dt; if (this.blinkT <= 0 && this.blinkP < 0) { this.blinkP = 0; this.blinkT = this._rnd() < 0.16 ? 0.28 : 2.0 + this._rnd() * 3.4; } let bl = 0;
    if (this.blinkP >= 0) { this.blinkP += dt; const x = this.blinkP; bl = x < 0.065 ? x / 0.065 : x < 0.095 ? 1 : x < 0.21 ? 1 - sm(0.095, 0.21, x) : 0; if (x >= 0.21) this.blinkP = -1; }
    for (const n in this.expr) if (n !== 'blink') this._send(H, n, this.expr[n]); this._send(H, 'blink', Math.max(bl, this.expr.blink || 0));
  }
  _send(H, n, w) { if (Math.abs((this.sent[n] ?? -1) - w) > 5e-4) { this.sent[n] = w; H.setExpression(n, w); } }
}
const HQ = new Set(['L', 'R'].map((S) => SLOTS[`${S}.hq`][0]));
/** 左撇子：整個姿勢左右對調（肢體的欄位本來就以「該側向外」撰寫，直接互換；軀幹的左右位移、轉與側傾反號） */
const FLIP = ['spine', 'chest', 'neck', 'head', 'hipR'].flatMap((k) => [SLOTS[k][0] + 1, SLOTS[k][0] + 2]).concat(SLOTS.turn[0], SLOTS.hip[0]), PAIR = Object.keys(SLOTS).filter((k) => k.startsWith('L.')).map((k) => [SLOTS[k][0], SLOTS['R' + k.slice(1)][0], SLOTS[k][1]]);
function mirror(P) { for (const i of FLIP) P[i] = -P[i]; for (const [a, b, d] of PAIR) for (let j = 0; j < d; j++) { const t = P[a + j]; P[a + j] = P[b + j]; P[b + j] = t; } }
const _v = new V3(), _w = new V3(), _q = new Q4(), _q2 = new Q4(), _q3 = new Q4(), _e = new GX.Euler();
/** 四元數 → 旋轉向量（最短路徑） */
function rotVec(q, out) { const s = q.w < 0 ? -1 : 1, l = Math.hypot(q.x, q.y, q.z), a = 2 * Math.atan2(l, q.w * s); return l < 1e-8 ? out.set(0, 0, 0) : out.set(q.x, q.y, q.z).multiplyScalar(s * a / l); }
