// 腳下功夫：片段只管「在平地上怎麼走、怎麼站」，這裡管「身體在世界裡移動時，腳怎麼跟地面相處」。
//   鎖腳：該踩著的腳釘在地上不動，身體從它上面過去；差太多才提起來補一小步（站著轉身、停下來、急轉彎）
//   地形：腳掌的高低與斜度跟著地面，骨盆只在腿搆不到時才往下讓；上下石階時身體平滑升降（只改畫面，不改角色位置）
//   身勢：起步前傾、煞車後仰、轉彎內傾、頭胸先轉，上下坡略傾
// 只作用在帶 loco 的片段（空手的站、走、跑）與煞車；其他動作權重為 0，姿勢一個位元都不變。手臂一律不碰。
// 身體走了多少一律由速度推算，不看角色原點的位移：創角頁、對照圖的人停在原地走，用位移會把腳拖住。
import * as GX from '../gl/index.js';
import { SLOTS, SIZE, footPivot } from './ik.js';
import { evaluate, sm } from './clips.js';

const { sin, cos, abs, min, max, hypot, atan2, atan, sqrt, PI } = Math, TAU = PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = (a) => a - TAU * Math.round(a / TAU), damp = (dt, k) => 1 - Math.exp(-dt * k);
const V3 = GX.Vector3, LIST = { walk: 'walk', run: 'run', idle: 'idle', idle_lord: 'idle', idle_lady: 'idle', idle_f: 'idle', walk_f: 'walk' }, KIND = new Map();
/** 'idle'｜'walk'｜'run'｜'stop'｜null。片段沒寫 loco 時看名字（空手的那幾個） */
export function locoOf(c) { let k = KIND.get(c); if (k === undefined) { const n = c.name || ''; k = c.loco || ((c.as || n) === 'brake' ? 'stop' : LIST[n.replace(/^[mwce]_/, '')]) || null; KIND.set(c, k); } return k; }

const S = SLOTS, FT = [S['L.foot'][0], S['R.foot'][0]], FR = [S['L.fr'][0], S['R.fr'][0]], KN = [S['L.knee'][0], S['R.knee'][0]], HIP = S.hip[0], HR = S.hipR[0], SP = S.spine[0], CH = S.chest[0], NK = S.neck[0], HD = S.head[0];
/** 腳踝在靜止時到鞋跟、前掌的前後距離（公尺） */
const HEEL = -0.055, BALL = 0.095, EDGE = 0.085, LA = 0.26, REACH_UP = 0.36, REACH_DN = -0.42;
const _E = new GX.Euler(), _q = new GX.Quaternion(), _h = new V3(), _f = new V3(), Z2 = [0, 0];
/** 臨界阻尼彈簧：s = [值, 速度]，往 t 靠 */
const spring = (s, t, w, dt) => { const x = s[0] - t, e = Math.exp(-w * dt), c = s[1] + w * x; s[0] = t + (x + c * dt) * e; s[1] = (s[1] - w * c * dt) * e; return s[0]; };

export class Footing {
  constructor(anim) { this.an = anim; const o = anim.rig.form?.foot; this.hl = o ? o.heelZ - o.ankleZ + 0.007 : HEEL; this.bl = o ? o.ballZ - o.ankleZ + 0.010 : BALL; this.w = 0; this.f = [0, 1].map((i) => ({ i, sg: i ? -1 : 1, on: false, X: 0, Z: 0, yaw: 0, x0: 0, z0: 0, y0: 0, e: 1, T: 0.16, arc: 0, bx: 0, bz: 0, by: 0, raw: NaN, bias: 0, pitch: 0, roll: 0, tp: 0, tr: 0, cx: NaN, cz: NaN, yl: 0, gnd: NaN, ts: 0, dy: 0, up: 0, join: false, rel: false })); this.pel = [0, 0]; this.rb = this.rv = this.climb = this.gt = this.n = 0; this.yb = [0, 0]; this.lean = [0, 0]; this.bank = [0, 0]; this.lead = [0, 0]; this.acc = 0; this.spin = 0; this.v0 = 0; this.yaw = NaN; this.oy = NaN; this.T = new Float64Array(SIZE); this.calls = 0; }
  /** 傳送、重擺：忘掉所有踩過的點 */
  reset() { this.w = 0; this.yaw = this.oy = NaN; for (const f of this.f) { f.on = false; f.e = 1; f.raw = f.cx = NaN; f.bias = f.pitch = f.roll = f.dy = f.up = f.yl = 0; f.join = false; } for (const s of [this.pel, this.yb, this.lean, this.bank, this.lead]) s[0] = s[1] = 0; this.acc = this.spin = this.rb = this.rv = this.climb = 0; }
  /** 踝的平地基準點（扣掉腳跟、前掌的轉動），角色座標；不含整體轉向 */
  _base(P, i) { const F = this.an.rig.form, k = F ? F.legK : 1, r = this.an.rig.rest.L_foot, o = FT[i], h = footPivot(P[FR[i]]); return [(i ? -1 : 1) * (r.x + k * P[o]), k * (P[o + 1] - h[0]), r.z + k * (P[o + 2] - h[1])]; }

  /** 起步：從現在的站姿接進步態的哪一刻。承重的腳留在地上、另一隻先跨，腳的位置差最少的那個相位 */
  phase(c, env) {
    const an = this.an, x = an.ctx, g = c.gait, F = an.rig.form, v = env?.velocity, sv = v ? hypot(v[0] ?? v.x ?? 0, v[2] ?? v.z ?? 0) : 0, s = max(env?.wish || 0, sv, 0.4) / ((this.S || 1) * (F ? F.legK : 1)), r = clamp(s / g.speed, 0.3, 2.6), keep = [x.phase, x.stride, x.r, x.k], N = 24;
    const now = this.f.map((f) => (this.w > 0 ? [f.X, 0, f.Z] : this._base(an.cur, f.i))), hx = an.cur[HIP] * (F ? F.legK : 1), mid = (now[0][0] + now[1][0]) / 2, half = max(0.03, (now[0][0] - now[1][0]) / 2), load = clamp((hx - mid) / half, -1, 1) + clamp((now[1][2] - now[0][2]) * -1.5, -0.4, 0.4) - clamp((sv > 0.1 ? wrap(atan2(v[0] ?? v.x, v[2] ?? v.z) - this.yaw) : 0) * 0.6, -0.8, 0.8); // >0：左腳承重；要往左轉就先開左腳
    x.stride = 2 * g.step * Math.pow(r, g.pow ?? 0.55); x.r = r; x.k = clamp(0.45 + 0.55 * r, 0.4, 1.15); const stand = load >= 0 ? 0 : 1; let best = 1e9, at = an.phase;
    for (let j = 0; j < N; j++) { x.phase = j / N; this._clear(); evaluate(c, 0, x, this.T); const B = [0, 1].map((i) => this._base(this.T, an.lefty ? 1 - i : i)); if (an.lefty) for (const b of B) b[0] = -b[0]; const pl = [0, 1].map((i) => this._plant(an.lefty ? 1 - i : i, B[i][1])), a = B[stand], b = B[1 - stand], za = a[2] - now[stand][2], zb = b[2] - now[1 - stand][2];
      const q = za * za * 3 + zb * zb + b[1] * b[1] + (pl[stand] < 0.5 ? 0.6 : 0) + (pl[1 - stand] > 0.5 ? 0.06 : 0) + (zb > 0 ? 0.01 : 0); if (q < best) { best = q; at = x.phase; } }
    [x.phase, x.stride, x.r, x.k] = keep; this._clear(); return at;
  }
  _clear() { const p = this.an.ctx.plant; p[0] = p[1] = -1; } // −1＝片段沒寫，改看鞋底高度
  _plant(i, y) { const p = this.an.ctx.plant[i]; return p >= 0 ? p : 1 - sm(0.004, 0.018, y); }
  /** 動作切換：在空中的腳從現在的位置接過去 */
  switched(kind, fade) { for (const f of this.f) if (!f.on) this._go(f, clamp(fade * 0.8, 0.1, 0.26), kind === 'idle' || kind === 'stop' ? 0.035 : 0); }
  _go(f, T, arc) { f.x0 = f.X; f.z0 = f.Z; f.y0 = f.yaw; f.on = f.rel = false; f.e = 0; f.T = T; f.arc = arc; f.join = true; }

  _look(env, x, z) { this.calls++; const g = env.groundAt(this.ox + this.S * (x * this.c + z * this.s), this.oz + this.S * (z * this.c - x * this.s)), h = (g - this.oyw) / this.S; const k = 0.4 * min(0.6, abs(this.climb)); return h > REACH_DN - k && h < REACH_UP + k ? h * this.S + this.oyw : NaN; }
  /** 腳下的地面：世界高度 f.raw＋過渡 f.bias，前後、左右斜度。踩著不動時不重查 */
  _terrain(f, env, dt, vz, vx) {
    const X = f.X, Z = f.Z, wx = this.ox + this.S * (X * this.c + Z * this.s), wz = this.oz + this.S * (Z * this.c - X * this.s), still = f.on && hypot(wx - f.cx, wz - f.cz) < 0.012, first = !(f.raw === f.raw), old = f.raw, S = this.S;
    const ps = sin(f.yaw), pc = cos(f.yaw), go = first || !(f.cx === f.cx) ? 0 : Math.tan(f.tp) * ((wx - f.cx) * (this.s * pc + this.c * ps) + (wz - f.cz) * (this.c * pc - this.s * ps));
    if (!still && !f.on && !first && f.cx === f.cx && dt < 0.024 && abs(this.climb) < 0.05 && ((this.n ^ f.i) & 1)) { f.raw += go; f.gnd += f.ts * ((wx - f.cx) * (this.s * pc + this.c * ps) + (wz - f.cz) * (this.c * pc - this.s * ps)); f.cx = wx; f.cz = wz; } // 擺動中的腳兩隻輪流查，沒輪到的順著坡推算
    else if (!still) { let h, p = 0, r = 0;
      if (f.on) { const A = this.hl, B = this.bl, a = this._look(env, X + ps * A, Z + pc * A), b = this._look(env, X + ps * B, Z + pc * B), d = b - a;
        if (abs(d) < EDGE * S) { h = a - d * A / (B - A); p = atan(d / ((B - A) * S)); const e = this._look(env, X + pc * 0.07, Z - ps * 0.07), q = e - h; if (abs(q) < 0.045 * S) r = atan(q / (0.07 * S)); } else h = a !== a ? b : b !== b ? a : max(a, b); } // 一半踩在階外：平放在高的那一邊
      else { const a = this._look(env, X, Z), n = this._look(env, X + ps * 0.12, Z + pc * 0.12), d = n - a, v = hypot(vx, vz); h = a !== a ? n : a; f.gnd = d >= 0.075 * S && d < 0.4 * S ? n : h; f.ts = abs(d) < 0.16 * S ? d / (0.12 * S) : 0; if (abs(d) < 0.075 * S) p = atan(d / (0.12 * S)); r = f.tr; if (v > 0.5) { const l = min(v * 0.09, LA), b = this._look(env, X + vx / v * l, Z + vz / v * l); if (b - h > max(0.10 * S, 0.6 * l * S) || b - h - Math.tan(p) * l * S > 0.08 * S) h = b; } } // 前面有階：先抬到那麼高
      if (h !== h) h = this.oyw; f.tp = clamp(p, -0.44, 0.44); f.tr = clamp(r, -0.21, 0.21); f.raw = h;
      if (first) { f.bias = 0; f.pitch = f.tp; f.roll = f.tr; } else { const j = h - old - go; if (abs(j) > 0.012) f.bias = clamp(f.bias - j, -0.3, 0.3); }
      f.cx = wx; f.cz = wz;
    }
    const q = damp(dt, 20); f.bias *= Math.exp(-dt * (f.bias < 0 ? 40 : 17)); f.pitch += (f.tp - f.pitch) * q; f.roll += (f.tr - f.roll) * q;
  }

  /** P：過場後的姿勢（就地改寫）；A：片段這一刻的原樣 */
  update(P, A, dt, env) {
    const an = this.an, kind = an.over ? null : locoOf(an.clip), snap = an.snap; if (!kind && this.w <= 0) { if (this.yaw === this.yaw) this.reset(); return; }
    const root = an.rig.root, F = an.rig.form, K = F ? F.legK : 1, R = an.rig.rest, piv = F ? F.pivot : footPivot; root.updateWorldMatrix(true, false); const m = root.matrixWorld.elements, SC = this.S = hypot(m[4], m[5], m[6]) || 1, yaw = atan2(m[8], m[10]), fresh = !(this.yaw === this.yaw);
    this.ox = m[12]; this.oyw = m[13]; this.oz = m[14]; const c = this.c = cos(yaw), s = this.s = sin(yaw), V = env.velocity; let dpsi = fresh ? 0 : wrap(yaw - this.yaw); this.yaw = yaw;
    const vx = V ? V[0] ?? V.x ?? 0 : 0, vz = V ? V[2] ?? V.z ?? 0 : 0; let lx = (vx * c - vz * s) / SC, lz = (vx * s + vz * c) / SC; if (!V && an.clip.gait) lz = an.clip.gait.speed * K; const sp = hypot(lx, lz) * SC, gait = kind === 'walk' || kind === 'run', stand = sp < 0.3;
    if (snap || fresh) { this.w = kind ? (snap ? 1 : 0) : 0; this.v0 = lz; } this.w = clamp(this.w + (kind ? dt / 0.12 : -dt / 0.14), 0, 1); const W = this.w * this.w * (3 - 2 * this.w); if (dt > 0) { this.acc += (clamp((lz - this.v0) / dt, -40, 40) - this.acc) * damp(dt, 12); this.v0 = lz; this.spin += (clamp(dpsi / dt, -14, 14) - this.spin) * damp(dt, 14); }
    // 站著被一下子轉向（面向說話的人、採集物）：角色已經轉好，畫面上用三分之一秒轉過去
    if (!fresh && !snap && stand && kind === 'idle' && abs(dpsi) > 0.3) this.yb[0] = clamp(wrap(this.yb[0] - dpsi), -2.8, 2.8); spring(this.yb, 0, kind === 'idle' ? 10 : 22, dt); if (abs(this.yb[0]) < 1e-4 && abs(this.yb[1]) < 1e-3) this.yb[0] = this.yb[1] = 0;
    const tau = P[0] + this.yb[0], ct = cos(tau), st = sin(tau), cd = cos(dpsi), sd = sin(dpsi), mx = lx * dt, mz = lz * dt, turning = abs(this.spin) > 0.5 || abs(this.yb[1]) > 0.5; an.ctx.acc = this.acc; an.ctx.turn = this.spin;

    // ── 鎖腳與跨步 ──
    this.gt = gait ? this.gt + dt : 0; const L = this.f; let busy = L.some((f) => !f.on && f.arc > 0 && f.e < 0.8);
    for (const f of L) { // 上一幀的世界位置 → 這一幀的角色座標
      const carry = (x, z) => { Z2[0] = x * cd - z * sd - mx; Z2[1] = x * sd + z * cd - mz; }; if (f.rel && env.wish === 0) { if (f.e < 1) this._go(f, 0.16, 0); f.rel = false; } // 剛離地就放開按鍵：改從現在的位置收腳
      if (f.on) { carry(f.X, f.Z); f.X = Z2[0]; f.Z = Z2[1]; f.yaw -= dpsi; } else if (f.e < 1 && f.rel) f.y0 -= dpsi; else if (f.e < 1) { carry(f.x0, f.z0); f.x0 = Z2[0]; f.z0 = Z2[1]; f.y0 -= dpsi; }
      const b = this._base(A, f.i), pl = this._plant(f.i, b[1]), wx = f.tx, wz = f.tz; f.tx = b[0] * ct + b[2] * st; f.tz = b[2] * ct - b[0] * st; f.ty = tau + f.sg * A[FR[f.i] + 1]; f.vr = dt > 0 ? hypot((f.tx - wx) / dt + lx, (f.tz - wz) / dt + lz) : 0; f.pl = pl; f.y = this._base(P, f.i)[1]; f.cy = b[1]; f.err = hypot(f.tx - f.X, f.tz - f.Z); f.ey = wrap(f.ty - f.yaw);
      if (snap || fresh) { f.X = f.tx; f.Z = f.tz; f.yaw = f.ty; f.on = pl > 0.5 && f.y < 0.02; f.e = 1; f.arc = 0; f.err = f.ey = 0; f.join = false; f.dy = f.up = 0; }
    }
    const hot = L[0].err / 0.09 + abs(L[0].ey) / 0.5 >= L[1].err / 0.09 + abs(L[1].ey) / 0.5 ? 0 : 1, first = turning && L[0].on && L[1].on && abs(this.spin) > 0.8 && min(abs(L[0].ey), abs(L[1].ey)) > 0.3 ? (this.spin > 0 ? 0 : 1) : hot;
    for (const i of [first, 1 - first]) { const f = L[i];
      if (f.on) {
        if (f.pl < 0.5) { const free = gait && this.gt > 0.5 && env.wish !== 0; this._go(f, free ? 0.12 : 0.16, 0); if (free) { f.rel = true; f.x0 -= f.tx; f.z0 -= f.tz; } } // 正常離地：跟著片段走，只把鎖腳時差的那一點慢慢還回去
        else if (gait) { const o = L[1 - i].on ? 1 : 1.6; if (f.err > (kind === 'run' ? 0.20 : 0.14) * o * K || abs(f.ey) > 0.65 * o || f.far) this._go(f, 0.15, clamp(0.03 + f.err * 0.2, 0, 0.07) * K); }
        else if (kind) { const slow = sp < 0.45, lim = !slow ? 0.17 : turning ? 0.09 : 0.03, ly = turning || !slow ? 0.44 : 0.14, n = max(f.err / (lim * K), abs(f.ey) / ly), far = f.err > 0.30 * K; if (n > 1 && (!busy || far)) { this._go(f, clamp(0.30 - 0.05 * (n - 1), n > 2 ? 0.17 : 0.2, 0.30), clamp(0.022 + f.err * 0.22 + abs(f.ey) * 0.03, 0, 0.075) * K); busy = true; } }
      } else { f.e = min(1, f.e + dt / f.T); if (f.pl > 0.5 && f.y < 0.014 && (!gait || an.ctx.plant[i] >= 0 || env.wish === 0 || this.acc < -3 || abs(this.spin) > 1 || f.vr < 0.12 + 0.3 * sp / SC) && (f.e >= 1 || f.e > 0.6 && !f.arc && f.up < 0.004 && f.err < 0.05 * K)) { if (f.e >= 1) { f.X = f.tx; f.Z = f.tz; f.yaw = f.ty; } f.on = f.join = true; f.arc = 0; f.cx = NaN; } }
      if (f.on) f.up *= Math.exp(-dt * 24); else { const q = f.e * f.e * (3 - 2 * f.e), ox = f.X, oz = f.Z; const r0 = f.rel; f.X = r0 ? f.tx + f.x0 * (1 - q) : f.x0 + (f.tx - f.x0) * q; f.Z = r0 ? f.tz + f.z0 * (1 - q) : f.z0 + (f.tz - f.z0) * q; f.yaw = f.y0 + wrap(f.ty - f.y0) * q; if (f.e >= 1) { f.X = f.tx; f.Z = f.tz; f.yaw = f.ty; }
        const v = dt > 0 ? hypot(f.X - (ox * cd - oz * sd - mx), f.Z - (ox * sd + oz * cd - mz)) / dt : 0; f.up += (clamp((v - 0.3) * 0.05, 0, 0.045) * K * (1 - sm(0.01, 0.06, f.y)) * (f.arc ? 0 : f.rel && f.e < 1 ? sm(0.03, 0.09, hypot(f.x0, f.z0)) * (1 - sm(0.6, 1, f.e)) : f.pl > 0.5 || f.e < 1 ? 1 - sm(0.6, 1, f.e) : 0) - f.up) * damp(dt, 28); } // 貼著地平移就略抬
    }

    // ── 地形 ──
    const G = env.groundAt; let grade = 0;
    this.n = this.n + 1 & 1023; if (G) {
      if (!fresh && this.oy === this.oy) { const pred = Math.tan((L[0].pitch + L[1].pitch) / 2) * lz * SC * dt, j = this.oyw - this.oy - pred; const ds = sp * dt; this.climb *= Math.exp(-ds / 0.3); if (abs(j) > 0.022 * SC && abs(j) < 0.6) { this.rb = clamp(this.rb - j / SC, -0.34, 0.34); this.climb = clamp(this.climb + j / 0.3, -0.7, 0.7); } const vf = 0.7 * this.climb * sp / SC, h = dt / 2; for (let n = 0; n < 2; n++) { this.rv = (this.rv + h * (24 * vf - 144 * this.rb)) / (1 + h * 24); this.rb += this.rv * h; } if (abs(this.rb) < 1e-4 && abs(this.rv) < 1e-3) this.rb = this.rv = 0; } this.oy = this.oyw; // 石階是一格一格跳的：把跳的那一下攤到走過的路上（climb＝每公尺平均升多少）
      for (const f of L) this._terrain(f, env, dt, f.on ? 0 : lz * 1.9, f.on ? 0 : lx * 1.9); grade = (L[0].pitch + L[1].pitch) / 2;
    } else this.rb = this.rv = 0;

    // ── 身勢 ──
    const fw = gait || kind === 'stop' ? 1 : 0.5, up = G ? (gait ? clamp(grade * (grade > 0 ? 0.32 : 0.22), -0.08, 0.13) : clamp(grade * 0.12, -0.04, 0.05)) : 0;
    spring(this.lean, clamp(this.acc * 0.0065, -0.075, 0.095) * fw + up, 10, dt); spring(this.bank, clamp(this.spin * sp * 0.0035, -0.08, 0.08), 11, dt); spring(this.lead, clamp(this.spin * 0.045, -0.3, 0.3), 15, dt);
    const ln = this.lean[0] * W, bk = this.bank[0] * W, ld = this.lead[0] * W; P[0] += this.yb[0] * W;
    P[HR] += ln * 0.45; P[SP] += ln * 0.35; P[CH] += ln * 0.20; P[NK] -= ln * 0.3; P[HD] -= ln * 0.4; P[HIP + 2] += ln * 0.22; P[HR + 2] -= bk * 0.5; P[SP + 2] -= bk * 0.3; P[CH + 2] -= bk * 0.2; P[HD + 2] += bk * 0.55; P[HIP] += bk * 0.25;
    P[HR + 1] -= ld * 0.25; P[SP + 1] += ld * 0.2; P[CH + 1] += ld * 0.35; P[NK + 1] += ld * 0.3; P[HD + 1] += ld * 0.55;

    // ── 骨盆：腿搆不到才往下讓；兩腳都墊高時跟著上來 ──
    const l = an.solver.l, Lm = (l.t + l.c) * 0.9992; let need = 0, low = 1; _q.setFromEuler(_E.set(P[HR], P[HR + 1], P[HR + 2], 'YXZ')); const tt = P[0], ctt = cos(tt), stt = sin(tt);
    for (const f of L) { const i = f.i, o = FT[i], a = P[FR[i]], pv = piv(a), g = f.sg; let h = G ? (f.raw + f.bias - this.oyw) / SC : 0; const ya = R.L_foot.y, y1 = f.on ? f.y * (1 - W * sm(0, 1, (f.set = min(1, (f.set || 0) + dt / 0.1)))) : (f.set = 0, max(f.y, f.cy * sm(0, 0.45, f.e))), y2 = y1 + (f.on ? 0 : f.arc * sin(PI * f.e)) + f.up; if (f.join) { f.join = false; f.dy = f.yl - y2; } else f.dy *= Math.exp(-dt * 17); f.yl = y2 + f.dy; if (G && !f.on && f.gnd === f.gnd) h = max(h, (f.gnd - this.oyw) / SC - max(0, f.yl) + clamp(f.yl, 0, 0.018 * K)); const H = f.yl + pv[0] + ya;
      const sy = sin(f.yaw), cy = cos(f.yaw), tp = sin(f.pitch), tr = sin(f.roll), back = pv[1] - H * tp, side = -H * tr, wx = f.X + sy * back + cy * side, wz = f.Z + cy * back - sy * side; f.ax = wx * ctt - wz * stt; f.az = wx * stt + wz * ctt; f.ay = H * sqrt(max(0.2, 1 - tp * tp - tr * tr)) + h; f.h = h; f.a = a; low = min(low, h);
      const hj = _h.set(g * R.L_thigh.x - R.hips.x, R.L_thigh.y - R.hips.y, R.L_thigh.z - R.hips.z).applyQuaternion(_q); f.hx = hj.x + R.hips.x + K * P[HIP]; f.hy = hj.y + R.hips.y + K * P[HIP + 1]; f.hz = hj.z + R.hips.z + K * P[HIP + 2];
      if (f.on || f.pl > 0.5) { const ox = g * (R.L_foot.x + K * P[o]), ob = this._base(P, i), l0 = hypot(ox - f.hx, ob[1] + ya + pv[0] - f.hy, ob[2] + pv[1] - f.hz), mL = clamp(l0, Lm * 0.982, Lm), r2 = (f.ax - f.hx) ** 2 + (f.az - f.hz) ** 2; f.far = r2 > mL * mL * 0.96; if (!f.far) need = max(need, f.hy + this.rb - f.ay - sqrt(mL * mL - r2)); } else f.far = false; }
    spring(this.pel, need > 0 ? -min(need, 0.24 * K) : !gait && low > 0 ? low : 0, 17, dt); P[HIP + 1] += (this.pel[0] + this.rb) / K * W;

    // ── 寫回姿勢參數 ──
    for (const f of L) { const i = f.i, o = FT[i], r = FR[i], g = f.sg, a1 = f.a - f.pitch, dy = wrap(f.yaw - tt), fx = F ? F.footFix(a1, _f.set(0, 0, 0)) : _f.set(0, 0, 0), X = (g * f.ax - R.L_foot.x) / K, Y = (f.ay - R.L_foot.y - fx.y) / K, Zz = (f.az - R.L_foot.z - fx.z) / K, y = g * dy, tw = y - P[r + 1];
      P[o] += (X - P[o]) * W; P[o + 1] += (Y - P[o + 1]) * W; P[o + 2] += (Zz - P[o + 2]) * W; P[r] += (a1 - P[r]) * W; P[r + 1] += tw * W; P[r + 2] += g * f.roll * W; P[KN[i]] += clamp(tw, -0.7, 0.7) * 0.55 * W; } // 腳掌轉開時膝蓋跟著朝外
    if (!kind && this.w <= 0) this.reset();
  }
}
