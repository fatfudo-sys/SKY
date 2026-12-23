// 72-mobkit-anim.js — XX.mobKit rig and animation helpers: pose stack, 2-bone IK legs, quadruped / biped / many-legged gaits, chains,
// springs, look-at, terrain feet. One Rig per model (scratch), one small state object per creature (e._mk). No allocation per frame.
const XX = window.XX, KIT = XX.mobKit; if (!KIT) return;
const { eul, norm3, cross3, sst, clamp } = KIT.math, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt;
const lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x);
const E9 = new Float64Array(9), T9 = new Float64Array(9), F9 = new Float64Array(9);

// ---------------------------------------------------------------------------------------------------------------
// STANDARD QUADRUPED SKELETON — every joint is given by the author (left side); names are what KIT.anim.quad expects
// ---------------------------------------------------------------------------------------------------------------
KIT.quadBones = function (b, L) {
  b.bone('body', null, L.body, { flow: [0, -.3, -1] }); b.bone('hips', 'body', L.hips, { flow: [0, -.35, -1] }); b.bone('chest', 'body', L.chest, { flow: [0, -.4, -1] });
  b.bone('neck', 'chest', L.neck, { flow: [0, -.55, -1] }); b.bone('neck1', 'neck', L.neck1, { flow: [0, -.5, -1] }); b.bone('head', 'neck1', L.head, { flow: [0, .05, -1] }); b.bone('jaw', 'head', L.jaw, { flow: [0, -.3, -1] });
  if (L.tail) { const n = L.tails || 5, m = L.tail.length - 1; for (let i = 0; i < n; i++) { const p = KIT.math.spl(L.tail, i / n * m), q = KIT.math.spl(L.tail, (i + 1) / n * m); b.bone('tail' + i, i ? 'tail' + (i - 1) : 'hips', p, { flow: [q[0] - p[0], q[1] - p[1], q[2] - p[2]] }); } }
  b.mirror(() => {
    if (L.ear) b.bone('ear', 'head', L.ear, { flow: [0, 1, -.1] });
    b.bone('scap', 'chest', L.scap, { flow: [0, -.7, -.75] }); b.bone('hum', 'scap', L.hum, { flow: [0, -.8, -.6] }); b.bone('rad', 'hum', L.rad, { flow: [0, -1, -.4] }); b.bone('mc', 'rad', L.mc, { flow: [0, -1, .1] }); b.bone('pawF', 'mc', L.pawF, { flow: [0, -.4, 1] });
    b.bone('fem', 'hips', L.fem, { flow: [0, -.75, -.66] }); b.bone('tib', 'fem', L.tib, { flow: [0, -.8, -.6] }); b.bone('mt', 'tib', L.mt, { flow: [0, -1, .1] }); b.bone('pawH', 'mt', L.pawH, { flow: [0, -.4, 1] });
  });
};

// ---------------------------------------------------------------------------------------------------------------
// RIG
// ---------------------------------------------------------------------------------------------------------------
class Rig {
  constructor(M) {
    const bs = M.b.bones, n = this.n = bs.length; this.M = M; this.B = M.b.bi; this.par = new Int16Array(n); const F = k => new Float32Array(n * k);
    this.rest = F(3); this.off = F(3); this.e = F(3); this.m = F(3); this.sc = F(3); this.R = F(9); this.P = F(3); this.done = new Uint8Array(n); this.ikOf = new Int16Array(n).fill(-1); this.fr = new Array(n).fill(null); this.legs = []; this.st = null; this.spi = 0; this.dt = 0; this.gk = 1;
    bs.forEach((b, i) => { this.par[i] = b.par; for (let k = 0; k < 3; k++) { this.rest[i * 3 + k] = b.p[k]; this.off[i * 3 + k] = b.par < 0 ? b.p[k] : b.p[k] - bs[b.par].p[k]; } this.fr[i] = b.frame; });
  }
  idx(n) { const i = this.B[n]; if (i == null) throw new Error('mobKit rig: no bone ' + n); return i; }
  begin(st, dt) { this.lying = false; this.e.fill(0); this.m.fill(0); this.sc.fill(1); this.done.fill(0); this.st = st; this.spi = 0; this.dt = dt; for (let i = 0; i < this.legs.length; i++) { const L = this.legs[i]; L.on = false; L.lp = L.fp = L.follow = L.fy = L.roll = 0; } }
  // pose stack: angles add up. rx > 0 pitches the nose / the hanging limb's tip down-forward… (right-hand rule about +X = left): +rx tips +Z down, −rx lifts it; +ry turns left, +rz rolls the left side up
  rot(i, x, y, z) { const e = this.e; i *= 3; e[i] += x; e[i + 1] += y || 0; e[i + 2] += z || 0; }
  mov(i, x, y, z) { const m = this.m; i *= 3; m[i] += x; m[i + 1] += y; m[i + 2] += z; }                 // in the parent's axes, metres
  scl(i, x, y, z) { const s = this.sc; i *= 3; s[i] *= x; s[i + 1] *= y == null ? x : y; s[i + 2] *= z == null ? x : z; }   // scales only this bone's own skin (breathing, swelling)
  // damped spring towards `target`: f = frequency (Hz), z = damping (0..1). Slots are handed out in call order, so call them unconditionally
  spring(target, f, z) {
    const st = this.st, i = this.spi++ * 2, s = st.sp; if (i + 1 >= s.length) return target; if (st.fresh) { s[i] = target; s[i + 1] = 0; return target; }
    let h = min(this.dt, .1); const w = f * TAU, n = max(1, Math.ceil(h * w / .5)); h /= n; for (let k = 0; k < n; k++) { s[i + 1] += (w * w * (target - s[i]) - 2 * z * w * s[i + 1]) * h; s[i] += s[i + 1] * h; } return s[i];
  }
  // ---- 2-bone IK limbs ----
  // leg(up, mid, low, foot, o): low may be null (biped shin → foot). Rest bend decides the hinge side
  addLeg(up, mid, low, foot, o) {
    const L = Object.assign({ a: this.idx(up), b: this.idx(mid), c: low ? this.idx(low) : -1, f: this.idx(foot), on: false, tx: 0, ty: 0, tz: 0, lp: 0, fp: 0, fy: 0, roll: 0, follow: 0, ph: 0, side: 1, front: false, down: 1 }, o), r = this.rest, h = L.c >= 0 ? L.c : L.f, V = i => [r[i * 3], r[i * 3 + 1], r[i * 3 + 2]], sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], ln = v => Math.hypot(v[0], v[1], v[2]);
    const A = V(L.a), B = V(L.b), H = V(h), F = V(L.f), ab = sub(B, A), bh = sub(H, B), ah = sub(H, A); L.l1 = ln(ab); L.l2 = ln(bh); L.l3 = ln(sub(F, H)); L.reach = L.l1 + L.l2; const d = norm3(ah), k = ab[0] * d[0] + ab[1] * d[1] + ab[2] * d[2]; let pole = [ab[0] - d[0] * k, ab[1] - d[1] * k, ab[2] - d[2] * k]; if (ln(pole) < .004) pole = [0, 0, L.front ? -1 : 1]; pole = L.pole ? norm3(L.pole) : norm3(pole);
    L.pole = Float32Array.from(pole); L.low = Float32Array.from(sub(F, H)); L.rx = F[0]; L.ry = F[1]; L.rz = F[2]; L.len = ln(sub(F, A)); L.side = F[0] < 0 ? -1 : 1;
    const pn = cross3(d, pole), basis = u => { u = norm3(u); const v = norm3(cross3(pn, u)), w = cross3(u, v); return Float32Array.from([...u, ...v, ...w]); }; L.b1 = basis(ab); L.b2 = basis(bh); this.ikOf[L.a] = this.legs.length; this.legs.push(L); return L;
  }
  _aim(i, bs, dx, dy, dz, px, py, pz) {        // rotation that takes the rest basis (dir, pole, side) to the current direction with the pole as close as possible
    const q = px * dx + py * dy + pz * dz; px -= dx * q; py -= dy * q; pz -= dz * q; let l = sqrt(px * px + py * py + pz * pz) || 1; px /= l; py /= l; pz /= l; const wx = dy * pz - dz * py, wy = dz * px - dx * pz, wz = dx * py - dy * px, R = this.R, o = i * 9;
    for (let c = 0; c < 3; c++) { R[o + c] = dx * bs[c] + px * bs[3 + c] + wx * bs[6 + c]; R[o + 3 + c] = dy * bs[c] + py * bs[3 + c] + wy * bs[6 + c]; R[o + 6 + c] = dz * bs[c] + pz * bs[3 + c] + wz * bs[6 + c]; } this.done[i] = 1;
  }
  _ik(L) {
    const R = this.R, P = this.P, a = L.a * 3, par = this.par[L.a], pr = par * 9, sx = P[a], sy = P[a + 1], sz = P[a + 2]; let tx = L.tx, ty = L.ty, tz = L.tz;
    // rigid follow (death, leaps): the rest foot carried by the parent bone
    if (L.follow > 0) { const r = this.rest, p3 = par * 3, ox = L.rx - r[p3], oy = L.ry - r[p3 + 1], oz = L.rz - r[p3 + 2], k = L.follow, fx = P[p3] + R[pr] * ox + R[pr + 1] * oy + R[pr + 2] * oz, fy = P[p3 + 1] + R[pr + 3] * ox + R[pr + 4] * oy + R[pr + 5] * oz, fz = P[p3 + 2] + R[pr + 6] * ox + R[pr + 7] * oy + R[pr + 8] * oz; tx = lerp(tx, fx, k); ty = lerp(ty, fy, k); tz = lerp(tz, fz, k); }
    let c = cos(L.lp), s = sin(L.lp); const lw = L.low, cy = cos(L.fy), syy = sin(L.fy); let lx = lw[0], ly = lw[1] * c - lw[2] * s, lz = lw[1] * s + lw[2] * c; { const X = lx * cy + lz * syy; lz = -lx * syy + lz * cy; lx = X; }
    if (L.follow > 0) { const k = L.follow, X = R[pr] * lx + R[pr + 1] * ly + R[pr + 2] * lz, Y = R[pr + 3] * lx + R[pr + 4] * ly + R[pr + 5] * lz, Z = R[pr + 6] * lx + R[pr + 7] * ly + R[pr + 8] * lz; lx = lerp(lx, X, k); ly = lerp(ly, Y, k); lz = lerp(lz, Z, k); }
    if (L.c < 0) lx = ly = lz = 0;
    if (this.lying && L.follow > 0) { const g = this.floor(tx, tz) + L.ry * .55; if (ty < g) ty = g; if (ty - ly < g) ly = ty - g; }      // the lower legs of a fallen body lie on the ground, not in it
    let hx = tx - lx, hy = ty - ly, hz = tz - lz, dx = hx - sx, dy = hy - sy, dz = hz - sz, d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; const mx = L.reach * .998, mn = abs(L.l1 - L.l2) * 1.05 + .002; if (d > mx || d < mn) { const k = (d > mx ? mx : mn) / d; dx *= k; dy *= k; dz *= k; const e = 1 - k; hx = sx + dx; hy = sy + dy; hz = sz + dz; tx = hx + lx; ty = hy + ly; tz = hz + lz; d *= k; if (e > 0 && L.c >= 0) { /* over-reach lifts the heel: handled by the moved target */ } }
    const ux = dx / d, uy = dy / d, uz = dz / d, pl = L.pole, k0 = par < 0 ? 0 : 1; let px = pl[0], py = pl[1], pz = pl[2]; if (k0) { const X = R[pr] * px + R[pr + 1] * py + R[pr + 2] * pz, Y = R[pr + 3] * px + R[pr + 4] * py + R[pr + 5] * pz, Z = R[pr + 6] * px + R[pr + 7] * py + R[pr + 8] * pz; px = X; py = Y; pz = Z; }
    const q = px * ux + py * uy + pz * uz; let vx = px - ux * q, vy = py - uy * q, vz = pz - uz * q; const l = sqrt(vx * vx + vy * vy + vz * vz) || 1; vx /= l; vy /= l; vz /= l;
    const x1 = clamp((L.l1 * L.l1 - L.l2 * L.l2 + d * d) / (2 * d), -L.l1, L.l1), y1 = sqrt(max(0, L.l1 * L.l1 - x1 * x1)), kx = sx + ux * x1 + vx * y1, ky = sy + uy * x1 + vy * y1, kz = sz + uz * x1 + vz * y1;
    // the pole handed on is turned with the bone inside the plane of the limb (n × direction): it cannot flip when a deep crouch folds the thigh back past the line hip → hock
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, aim = (i, bs, x, y, z) => this._aim(i, bs, x, y, z, ny * z - nz * y, nz * x - nx * z, nx * y - ny * x);
    aim(L.a, L.b1, (kx - sx) / L.l1, (ky - sy) / L.l1, (kz - sz) / L.l1); aim(L.b, L.b2, (hx - kx) / L.l2, (hy - ky) / L.l2, (hz - kz) / L.l2);
    const b = L.b * 3; P[b] = kx; P[b + 1] = ky; P[b + 2] = kz;
    const set = (i, ang) => { eul(ang, L.fy, 0, E9); const o = i * 9; if (L.follow > 0) { for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) R[o + r * 3 + q] = lerp(E9[r * 3 + q], R[pr + r * 3] * E9[q] + R[pr + r * 3 + 1] * E9[3 + q] + R[pr + r * 3 + 2] * E9[6 + q], L.follow); } else for (let q = 0; q < 9; q++) R[o + q] = E9[q]; this.done[i] = 1; };
    if (L.c >= 0) { const o = L.c * 3; P[o] = hx; P[o + 1] = hy; P[o + 2] = hz; set(L.c, L.lp); } const f = L.f * 3; P[f] = tx; P[f + 1] = ty; P[f + 2] = tz; set(L.f, L.fp);
  }
  // place one bone directly in the creature's space (position + Euler angles); its children follow
  place(i, x, y, z, rx, ry, rz) { const o = i * 3; this.P[o] = x; this.P[o + 1] = y; this.P[o + 2] = z; eul(rx, ry, rz, E9); for (let c = 0; c < 9; c++) this.R[i * 9 + c] = E9[c]; this.done[i] = 1; }
  // place a whole chain of bones on given joint positions (n+1 points, xyz) keeping `up` — snakes, tentacles, long tails
  chain(first, n, pts, ux, uy, uz) {
    const R = this.R, P = this.P, r = this.rest; if (!this.cb) this.cb = Object.create(null); let C = this.cb[first];
    if (!C) { C = this.cb[first] = []; for (let i = 0; i < n; i++) { const a = (first + i) * 3, b = (first + min(i + 1, n - 1)) * 3; let u = i < n - 1 ? norm3([r[b] - r[a], r[b + 1] - r[a + 1], r[b + 2] - r[a + 2]]) : C[i - 1]; const q = u[1], v = norm3([-u[0] * q, 1 - u[1] * q, -u[2] * q]), w = cross3(u, v); C.push([u[0], u[1], u[2], ...v, ...w]); } }
    let vx = ux, vy = uy, vz = uz;
    for (let i = 0; i < n; i++) { const j = first + i, o = i * 3; let dx = pts[o + 3] - pts[o], dy = pts[o + 4] - pts[o + 1], dz = pts[o + 5] - pts[o + 2]; const l = sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l; dy /= l; dz /= l; P[j * 3] = pts[o]; P[j * 3 + 1] = pts[o + 1]; P[j * 3 + 2] = pts[o + 2]; this._aim(j, C[i], dx, dy, dz, vx, vy, vz); const q = j * 9, B = C[i]; vx = R[q] * B[3] + R[q + 1] * B[4] + R[q + 2] * B[5]; vy = R[q + 3] * B[3] + R[q + 4] * B[4] + R[q + 5] * B[5]; vz = R[q + 6] * B[3] + R[q + 7] * B[4] + R[q + 8] * B[5]; vx = lerp(vx, ux, .5); vy = lerp(vy, uy, .5); vz = lerp(vz, uz, .5); }
  }
  // ground height under a point of the creature's space (e = r.ent, set by KIT.add)
  floor(x, z) { const e = this.ent, s = this.st.fs || 1, c = cos(e.yaw), q = sin(e.yaw); return groundRel(e, e.x + (x * c + z * q) * s, e.z + (-x * q + z * c) * s) / s; }
  // forward kinematics for every bone not placed yet
  solve() {
    const n = this.n, R = this.R, P = this.P, e = this.e, m = this.m, off = this.off, par = this.par, done = this.done;
    for (let i = 0; i < n; i++) {
      if (done[i]) continue; const p = par[i], o = i * 9, i3 = i * 3, x = off[i3] + m[i3], y = off[i3 + 1] + m[i3 + 1], z = off[i3 + 2] + m[i3 + 2]; let q = p * 9;
      if (p < 0) { P[i3] = x; P[i3 + 1] = y; P[i3 + 2] = z; } else { P[i3] = P[p * 3] + R[q] * x + R[q + 1] * y + R[q + 2] * z; P[i3 + 1] = P[p * 3 + 1] + R[q + 3] * x + R[q + 4] * y + R[q + 5] * z; P[i3 + 2] = P[p * 3 + 2] + R[q + 6] * x + R[q + 7] * y + R[q + 8] * z; }
      if (this.lying && this.soft && this.soft[i]) { const g = this.floor(P[i3], P[i3 + 2]) + this.soft[i]; if (P[i3 + 1] < g) P[i3 + 1] = g; }      // tails settle on the ground
      const k = this.ikOf[i]; if (k >= 0 && this.legs[k].on) { this._ik(this.legs[k]); continue; }
      const ex = e[i3], ey = e[i3 + 1], ez = e[i3 + 2];
      if (ex === 0 && ey === 0 && ez === 0) { if (p < 0) { R.fill(0, o, o + 9); R[o] = R[o + 4] = R[o + 8] = 1; } else for (let c = 0; c < 9; c++) R[o + c] = R[q + c]; continue; }
      let E = eul(ex, ey, ez, E9); const F = this.fr[i]; if (F) { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) T9[r * 3 + c] = E[r * 3] * F[c * 3] + E[r * 3 + 1] * F[c * 3 + 1] + E[r * 3 + 2] * F[c * 3 + 2]; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) F9[r * 3 + c] = F[r * 3] * T9[c] + F[r * 3 + 1] * T9[3 + c] + F[r * 3 + 2] * T9[6 + c]; E = F9; }
      if (p < 0) for (let c = 0; c < 9; c++) R[o + c] = E[c]; else for (let r = 0; r < 9; r += 3) { const a = R[q + r], b = R[q + r + 1], c = R[q + r + 2]; R[o + r] = a * E[0] + b * E[3] + c * E[6]; R[o + r + 1] = a * E[1] + b * E[4] + c * E[7]; R[o + r + 2] = a * E[2] + b * E[5] + c * E[8]; }
    }
  }
  // skin matrices (3 rows of vec4 per bone) for the renderer: world = T(x,y,z)·Rent·s · (R|P) · T(−rest)
  write(out, o, x, y, z, E, s) {
    const n = this.n, R = this.R, P = this.P, r = this.rest, c = this.sc;
    for (let i = 0; i < n; i++, o += 12) {
      const q = i * 9, k = i * 3, hx = r[k], hy = r[k + 1], hz = r[k + 2], sx = c[k], sy = c[k + 1], sz = c[k + 2];
      for (let row = 0; row < 3; row++) {
        const a = E[row * 3] * s, b = E[row * 3 + 1] * s, d = E[row * 3 + 2] * s, m0 = (a * R[q] + b * R[q + 3] + d * R[q + 6]) * sx, m1 = (a * R[q + 1] + b * R[q + 4] + d * R[q + 7]) * sy, m2 = (a * R[q + 2] + b * R[q + 5] + d * R[q + 8]) * sz, w = o + row * 4;
        out[w] = m0; out[w + 1] = m1; out[w + 2] = m2; out[w + 3] = a * P[k] + b * P[k + 1] + d * P[k + 2] - m0 * hx - m1 * hy - m2 * hz + (row === 0 ? x : row === 1 ? y : z);
      }
    }
  }
}
KIT.Rig = Rig;
KIT.setupRig = M => { const r = M.rig = new Rig(M), B = r.B; if (B.humL != null && B.pawFL != null) for (const [s, k] of [['L', 1], ['R', -1]]) { r.addLeg('fem' + s, 'tib' + s, 'mt' + s, 'pawH' + s, { side: k, front: false }); r.addLeg('hum' + s, 'rad' + s, 'mc' + s, 'pawF' + s, { side: k, front: true }); } if (M.def.rig) M.def.rig(r); r.tails = []; for (let i = 0; B['tail' + i] != null; i++) r.tails.push(B['tail' + i]); r.soft = new Float32Array(r.n); for (const l of [r.tails, ...(r.tl || [])]) for (const i of l) r.soft[i] = (M.def.tailR || .05) * (M.def.furMax ? 1 : .6); };

// ---------------------------------------------------------------------------------------------------------------
// PER-CREATURE STATE: smoothed local velocity, distance-driven gait phase, turn rate, springs
// ---------------------------------------------------------------------------------------------------------------
KIT.state = function (e, M) {
  let s = e._mk; if (s && s.M === M) return s;
  s = { M, x: e.x, z: e.z, yaw: e.yaw, vx: 0, vz: 0, v: 0, ph: e.seed || 0, turn: 0, fresh: true, t: -1, sp: new Float32Array(48), R: new Float32Array(M.nb * 9), P: new Float32Array(M.nb * 3), S: new Float32Array(M.nb * 3), slot: -1, gy: new Float32Array(8), pit: 0, posed: false, aw: 0, die: 0 };
  Object.defineProperty(e, '_mk', { value: s, enumerable: false, configurable: true, writable: true }); return s;
};
KIT.track = function (s, e, dt) {
  const k = 1 / max(.05, s.fs || e.sc || 1), dx = e.x - s.x, dz = e.z - s.z, jump = dx * dx + dz * dz > 9; s.x = e.x; s.z = e.z; let dy = (e.yaw - s.yaw) % TAU; if (dy > PI) dy -= TAU; else if (dy < -PI) dy += TAU; s.yaw = e.yaw;
  if (!(dt > 0) || jump) return; const c = cos(e.yaw), q = sin(e.yaw); let lx = (dx * c - dz * q) / dt * k, lz = (dx * q + dz * c) / dt * k; const l = Math.hypot(lx, lz), top = (e.T && e.T.speed || 6) * 1.5 * k; if (l > top) { lx *= top / l; lz *= top / l; }      // a pounce covers metres in a few frames: the gait after it starts from a sprint, not from that
  const a = 1 - Math.exp(-dt * (l < s.v * .5 ? 16 : 9)); s.vx += (lx - s.vx) * a; s.vz += (lz - s.vz) * a; s.v = Math.hypot(s.vx, s.vz); s.turn += (clamp(dy / dt, -6, 6) - s.turn) * (1 - Math.exp(-dt * 6));
};

// strength 0..1 of the three glow channels (v.ch in the coat, ch: 1..3 on hard parts): their emissive value is multiplied by it in the vertex shader.
// Call it in the pose; the values are kept until the next call. 5 bits each, carried behind the bone row number of the instance (72-mobkit-gl.js)
const q31 = x => Math.round(clamp(x || 0, 0, 1) * 31);
KIT.glow = (s, a, b, c) => { s.gk3 = (q31(a) + q31(b) * 32 + q31(c) * 1024) / 65536; };

// ---------------------------------------------------------------------------------------------------------------
// GAITS
// ---------------------------------------------------------------------------------------------------------------
const AN = KIT.anim = {};
const groundRel = (e, wx, wz) => { if (typeof hAt !== 'function') return 0; const h0 = hAt(e.x, e.z); if (abs(h0 - (e.y || 0)) > .35 || (e.air || 0) > .05 || (e.T && e.T.swim && h0 < 0)) return 0; return clamp(hAt(wx, wz) - h0, -.6, .6); };
AN.groundRel = groundRel;
// slope of the ground along the creature's nose, smoothed: > 0 uphill (animals that place their own feet)
AN.slope = (r, A, e, span) => { const s = r.st; let g = 0; if (A.near) { const q = (s.fs || 1) * span * .5, x = sin(e.yaw) * q, z = cos(e.yaw) * q; g = clamp((groundRel(e, e.x + x, e.z + z) - groundRel(e, e.x - x, e.z - z)) / (q * 2), -.7, .7); } return s.pit += (g - s.pit) * (s.fresh ? 1 : min(1, r.dt * 10)); };
// feet that were placed for a flat floor are set on the real one, soles along the slope; the trunk pitches with it. Call after the feet
AN.settle = (r, A, e, bone, k) => { const s = r.st, g = Math.atan(s.pit) * k; r.rot(bone, -g, 0, 0); if (A.near) for (const L of r.legs) { L.ty += r.floor(L.tx, L.tz) * k; L.fp -= g; } };

// one foot of a stride cycle: phase p (0..1), duty b → foot travel along the motion (−.5..+.5), lift 0..1, pitch
const FT = { x: 0, y: 0, a: 0 };
function foot(p, b) { if (p < b) { FT.x = .5 - p / b; FT.y = 0; const q = p / b; FT.a = q > .7 ? (q - .7) / .3 * .5 : 0; } else { const q = (p - b) / (1 - b), s = q * q * (3 - 2 * q); FT.x = -.5 + s; FT.y = sin(PI * Math.pow(q, .8)); FT.a = q < .45 ? .5 + q * 1.3 : 1.08 * (1 - (q - .45) / .55); } return FT; }

// KIT.anim.quad(r, A, e, g): walk → trot → gallop from the measured ground speed, feet planted by IK on the terrain, spine flex, breathing,
// head look-at, tail / ear follow-through. g (all optional): {walk, trot: speed limits in m/s at scale 1, stride, lift, bounce, flex, look (0..1), tail, sway, neck}
AN.quad = function (r, A, e, g) {
  const B = r.B, s = r.st, dt = r.dt, H = r.legs[0].len, vw = (g.walk || 1.5), vt = (g.trot || 3.6); s.rk = s.rk == null || s.fresh ? 1 : s.rk + ((e.state === 'recover' && A.hit > .3 ? .15 : 1) - s.rk) * min(1, dt * 14);      // rk: after a pounce the animal has landed and stands, the gallop does not run on on the spot
  const v = s.v * s.rk, kt = sst(vw, vw * 1.5, v), kg = sst(vt, vt * 1.35, v), run = sst(.04, .4, v);
  const lam = (lerp(lerp(.95 + .32 * v, 1.05 + .25 * v, kt), 1.5 + .24 * v, kg)) * (H / .66) * (g.stride || 1) / sqrt(H / .66), duty = min(lerp(lerp(.66, .47, kt), .29, kg), min(H, r.legs[1].len) * (g.reach || 1.02) / lam); s.ph = fr(s.ph + v * dt / max(.3, lam));
  const ph = s.ph * TAU, dirx = v > .05 ? s.vx / v : 0, dirz = v > .05 ? s.vz / v : 1, lift = (g.lift || .1) * lerp(1, 1.5, kg), bn = (g.bounce || 1) * run, crouch = r.crouch || 0;
  // trunk
  let by = 0, bp = 0; by += (1 - kg) * kt * cos(ph * 2) * .016 * bn + kg * sin(ph + .6) * .045 * bn - (1 - kt) * .004 * cos(ph * 2) * bn; bp += kg * cos(ph + .5) * .085 * bn;
  const fl = (g.flex || 1) * kg * bn, hf = fl * (.24 * sin(ph + 2.4) + .05); r.rot(B.hips, hf, 0, 0); r.rot(B.chest, -fl * .16 * sin(ph + 2.4), 0, 0); r.rot(B.neck, fl * .12 * sin(ph + 2.1) - bp * .5, 0, 0);
  const sw = (g.sway || 1) * run * (1 - kg); r.rot(B.hips, 0, sin(ph) * .055 * sw, sin(ph) * .05 * sw); r.rot(B.chest, 0, -sin(ph) * .04 * sw, -sin(ph) * .04 * sw); r.rot(B.neck, sin(ph * 2) * .025 * sw, sin(ph) * .03 * sw, 0);
  const tn = clamp(s.turn, -3, 3) * run; r.rot(B.body, 0, 0, -tn * .045 * (1 + kg)); r.rot(B.chest, 0, tn * .05, 0); r.rot(B.neck, 0, tn * .07, 0); r.rot(B.hips, 0, -tn * .05, 0);
  const br = A.br; r.scl(B.chest, 1 + br * .013, 1 + br * .008, 1); r.scl(B.body, 1 + br * .016, 1 + br * .01, 1); by += br * .0025;
  // terrain
  const sc = s.fs || e.sc || 1, cy = cos(e.yaw), sy = sin(e.yaw), near = A.near, inc = -Math.atan(s.pit) * .9; let yf = 0, yh = 0;
  for (let i = 0; i < 4; i++) {
    const L = r.legs[i], hind = !L.front, left = L.side > 0; const wk = hind ? (left ? 0 : .5) : (left ? .25 : .75), tr = hind ? (left ? 0 : .5) : (left ? .5 : 1), ga = hind ? (left ? 0 : .13) : (left ? .44 : .56), p = fr(s.ph + lerp(lerp(wk, tr, kt), ga, kg)), f = foot(p, duty), sweep = duty * lam * run;      // the stance covers exactly the ground the body does: feet do not slide (a longer stride gets a shorter contact)
    L.on = true; L.st = p < duty; let tx = L.rx * (1 - .25 * kg) + dirx * f.x * sweep, tz = L.rz + dirz * f.x * sweep + (hind ? .03 : -.02) * kg, ty = L.ry + f.y * lift * run * (hind ? .85 : 1); if (kg > 0 && p > duty) { const q = (p - duty) / (1 - duty), x = -sin(q * TAU) * .32 * H * kg * run; tx += dirx * x; tz += dirz * x; }      // in the air a galloping leg follows through behind, reaches out in front and comes back to meet the ground
    const a = f.a * run * (hind ? .9 : 1.15);
    if (near) { const wx = e.x + (tx * cy + tz * sy) * sc, wz = e.z + (-tx * sy + tz * cy) * sc, gy = groundRel(e, wx, wz) / sc; s.gy[i] += (gy - s.gy[i]) * (s.fresh ? 1 : min(1, dt * 14)); } else s.gy[i] = 0;
    ty += s.gy[i] + max(0, sin(a)) * L.ry * (hind ? .5 : .9); if (hind) yh += s.gy[i] * .5; else yf += s.gy[i] * .5; L.tx = tx; L.ty = ty; L.tz = tz; L.lp = hind ? a * .55 : a * .95; L.fp = (hind ? a * .8 : a * 1.25) + inc; L.fz = f.x; L.lift = f.y * run;
    if (!hind) { const S = left ? B.scapL : B.scapR; r.rot(S, -f.x * .28 * run * (1 + kg * .4), 0, 0); r.mov(S, 0, L.st ? .012 * run * (1 - abs(f.x) * 2) : -.004, f.x * .03 * run); }
  }
  const span = max(.2, r.legs[1].rz - r.legs[0].rz), sl = clamp((yf - yh) / span, -.7, .7); s.pit = sl; r.rot(B.body, -Math.atan(sl) * .85 + bp, 0, 0); r.mov(B.body, 0, by + (yf + yh) * .5 - crouch, 0);
  r.rot(B.neck, Math.atan(sl) * .35, 0, 0);
  // head look-at (the player when awake), idle glances otherwise
  const lk = g.look == null ? 1 : g.look; let ty = 0, tp = 0; if (A.look > 0) { ty = clamp(A.lookYaw, -1.15, 1.15) * A.look; tp = clamp(A.lookPitch, -.5, .6) * A.look; } const gl = (1 - A.look) * (1 - run), n1 = sin(A.t * .37 + 1.3) * sin(A.t * .23), n2 = sin(A.t * .53 + 4); ty += gl * n1 * .55; tp += gl * n2 * .1;
  ty = r.spring(ty * lk, 1.6, .9); tp = r.spring(tp * lk, 1.6, .9); r.rot(B.neck, tp * .25, ty * .28, 0); r.rot(B.neck1, tp * .25, ty * .3, 0); r.rot(B.head, tp * .5, ty * .42, ty * .08);
  // ears and tail follow through
  if (B.earL != null) { const tw = sin(A.t * 1.7) > .93 ? sin(A.t * 38) * .16 : 0, ep = r.spring(-A.pull * .55 - A.hit * .35 - kg * .5, 4, .5); r.rot(B.earL, ep, .1 * n1 + tw, ep * .3); r.rot(B.earR, ep, .1 * n1 - (sin(A.t * 1.3 + 2) > .95 ? sin(A.t * 41) * .16 : 0), -ep * .3); }
  const T = r.tails, nt = T.length; if (nt) { const tl = g.tail == null ? 1 : g.tail, sway = r.spring(-tn * .35 + sin(A.t * 1.25) * .16 * (1 - run) * tl + sin(ph) * .16 * sw, 1.3, .32), up = r.spring((g.tailUp || 0) - run * .35 - kg * .45 + A.pull * -.25, 1.6, .5), bz = r.spring(-by * 6, 2.2, .35); for (let i = 0; i < nt; i++) { const k = i / nt; r.rot(T[i], (i ? .12 : 1) * -up - (i ? 0 : hf * .9) + bz * .5 + sin(A.t * 1.1 - i * .7) * .03, sway * (.5 + k), 0); } }
  s.run = run; s.gallop = kg;
};

// biped with standard bones hips, spine, chest, neck, head, thigh/shin/foot and upper arms left to the author; g: {stride, lift, sway}
AN.biped = function (r, A, e, g) {
  const s = r.st, v = s.v, run = sst(.04, .5, v), kg = sst(2.6, 4, v), H = r.legs[0].len, lam = (1.1 + .42 * v) * sqrt(H / .9) * (g.stride || 1), duty = min(lerp(.62, .36, kg), H * 1.05 / lam); s.ph = fr(s.ph + v * r.dt / max(.3, lam)); const ph = s.ph * TAU, dx = v > .05 ? s.vx / v : 0, dz = v > .05 ? s.vz / v : 1, sc = s.fs || e.sc || 1, cy = cos(e.yaw), sy = sin(e.yaw), inc = -Math.atan(AN.slope(r, A, e, .7 * H)) * .9; let gm = 0;
  for (let i = 0; i < r.legs.length; i++) { const L = r.legs[i], p = fr(s.ph + (L.side > 0 ? 0 : .5)), f = foot(p, duty), sw = duty * lam * run; L.on = true; L.st = p < duty; L.tx = L.rx + dx * f.x * sw; L.tz = L.rz + dz * f.x * sw; L.ty = L.ry + f.y * (g.lift || .12) * run; const a = f.a * run; L.fp = a * .9 + inc; if (A.near) { const gy = groundRel(e, e.x + (L.tx * cy + L.tz * sy) * sc, e.z + (-L.tx * sy + L.tz * cy) * sc) / sc; s.gy[i] += (gy - s.gy[i]) * (s.fresh ? 1 : min(1, r.dt * 14)); } L.ty += s.gy[i]; gm = min(gm, s.gy[i]); }
  s.run = run; s.arm = sin(ph) * run; s.bob = -abs(cos(ph)) * .03 * run + gm; return s;
};

// any number of legs (spider 8, beetle 6, crab): alternating groups, each leg a 2-bone IK chain; g: {stride, lift, groups (2), duty}
AN.multi = function (r, A, e, g) {
  const s = r.st, v = s.v, run = max(sst(.03, .3, v), min(1, abs(s.turn) * .4)), lam = (g.stride || .5) * (1 + v * .12), duty = g.duty || .58, sc = s.fs || e.sc || 1, cy = cos(e.yaw), sy = sin(e.yaw); s.ph = fr(s.ph + (v + abs(s.turn) * .25) * r.dt / lam); let gm = 0;
  for (let i = 0; i < r.legs.length; i++) { const L = r.legs[i], p = fr(s.ph + L.ph), f = foot(p, duty), sw = min(duty * lam, L.len * .7); L.on = true; L.st = p < duty; const tn = s.turn * .12, fx = s.vx / max(v, .3) - L.rz * tn, fz = s.vz / max(v, .3) + L.rx * tn; L.tx = L.rx + fx * f.x * sw * run; L.tz = L.rz + fz * f.x * sw * run; L.ty = L.ry + f.y * (g.lift || .12) * run; if (A.near && i < 8) { const gy = groundRel(e, e.x + (L.tx * cy + L.tz * sy) * sc, e.z + (-L.tx * sy + L.tz * cy) * sc) / sc; s.gy[i] += (gy - s.gy[i]) * (s.fresh ? 1 : min(1, r.dt * 16)); L.ty += s.gy[i]; gm += s.gy[i] / min(8, r.legs.length); } }
  s.run = run; s.gm = gm; return s;
};

// death: buckle, then roll onto the side with the legs carried by the trunk. Call after the gait with the trunk bone; side = ±1, h = trunk height at rest, rr = half width of the trunk
AN.fall = function (r, A, bone, h, rr, side) {
  const d = A.die; if (!(d > 0)) return 0; const k = sst(0, .34, d), q = k * k; r.lying = k > .2; for (let i = 0; i < r.legs.length; i++) { const L = r.legs[i]; L.follow = max(L.follow, sst(.05, .5, k)); L.lp *= 1 - k; } r.rot(bone, 0, 0, side * 1.42 * q); r.mov(bone, side * -h * .35 * q, -(h - rr) * q * .97, 0); return k;
};

// attack / hit / death poses shared by four-legged hunters, laid over KIT.anim.quad. The amounts come from the state machine (A.pull = wind-up 0..1,
// A.hit = strike 0..1 and back during recovery), so the telegraph timing is unchanged. g: {crouch, h = trunk height, rr = trunk half width, jaw = opening angle, lunge}
AN.hunter = function (r, A, e, g) {
  const B = r.B, k = A.ak, pl = A.pull, ht = A.hit, s = r.st, H = r.legs[0].len, lu = (g.lunge || 1) * H, jm = g.jaw || .62, cr = (g.crouch || .16) * H; let jaw = .06 * (s.run || 0) * (1 + .4 * A.br);
  r.leap = 0; const roar = k === 'roar' || k === 'breath' || k === 'summon' || k === 'cast' || k === 'rain', leap = k === 'leap' || k === 'dash', sweep = k === 'sweep' || k === 'slam';
  // alert stance: head comes down to shoulder height, hackles forward
  const al = r.spring(e.aggro && !roar ? 1 : 0, 1.2, 1); r.rot(B.neck, al * .22, 0, 0); r.rot(B.neck1, al * .08, 0, 0); r.rot(B.head, -al * .26, 0, 0);
  if (roar) { r.rot(B.neck, -pl * .1 + ht * .12, 0, 0); r.rot(B.neck1, -pl * .28 - ht * .12, 0, 0); r.rot(B.head, -pl * .32 - ht * .18, 0, 0); r.rot(B.chest, -pl * .07, 0, 0); r.crouch += cr * .25 * pl; jaw += jm * max(pl * .55, ht) + sin(A.t * 40) * .02 * ht; }
  else if (leap) { const c = pl; if (e.state === 'strike') r.leap = sin(PI * clamp(e.stT / (e.actDur || .2), 0, 1)); r.crouch += c * cr * 1.5; r.rot(B.body, c * .06 - ht * .14, 0, 0); r.rot(B.hips, -c * .10 + ht * .12, 0, 0); r.rot(B.neck, c * .30 - ht * .15, 0, 0); r.rot(B.head, -c * .32 - ht * .05, 0, 0); jaw += jm * (c * .25 + ht * 1.15); r.rot(B.head, -ht * .12, 0, 0); r.mov(B.body, 0, 0, -c * .13 * lu + ht * .12 * lu); }
  else if (sweep) { const sd = (e.seed || 0) < .5 ? 1 : -1; r.crouch += pl * cr * .5; r.rot(B.body, -pl * .16 + ht * .07, 0, 0); r.rot(B.chest, 0, sd * (pl * .28 - ht * .38), sd * (pl * .14 - ht * .16)); r.rot(B.neck, pl * .1, -sd * (pl * .2 - ht * .25), 0); jaw += jm * (pl * .5 + ht * .5); r.paw = sd; }
  else {      // bite: the mouth opens at the end of the wind-up, is wide open while the head shoots forward, and snaps shut on the target
    const ws = e.state === 'windup', p = e.state === 'strike' ? clamp(e.stT / (e.actDur || .2), 0, 1) : 1, o = ws ? sst(.62, 1, A.wp) : e.state === 'strike' ? 1 - sst(.62, .92, p) : 0;
    r.crouch += pl * cr; r.rot(B.body, pl * .05, 0, 0); r.rot(B.neck, pl * .28 - ht * .30, 0, 0); r.rot(B.neck1, -pl * .22 + ht * .22, 0, 0); r.rot(B.head, -pl * .22 + ht * .12 - o * .30, 0, 0); r.mov(B.body, 0, 0, -pl * .15 * lu + ht * .24 * lu); r.mov(B.neck1, 0, -ht * .01, ht * .06 * lu); jaw += jm * (pl * .22 * (1 - o) + o * 1.25);
  }
  const fl = A.fl || 0; if (fl > 0) { r.rot(B.body, 0, 0, fl * .10); r.rot(B.neck, -fl * .25, fl * .3, 0); r.rot(B.head, -fl * .2, fl * .15, 0); jaw += fl * .3; r.crouch += fl * cr * .6; }
  r.jawA = jaw;
};
// second half: called after KIT.anim.quad because it edits the feet
AN.hunterFeet = function (r, A, e, g) {
  const B = r.B, k = A.ak, H = r.legs[0].len, d = A.die, sc = r.st.fs || e.sc || 1, air = max(r.leap, clamp((e.air || 0) / sc * 3.2, 0, 1)) * (1 - sst(0, .2, d)); r.mov(B.body, 0, r.leap * .30 * H, 0);
  if ((k === 'sweep' || k === 'slam') && (A.pull > 0 || A.hit > 0)) { const L = r.legs[r.paw > 0 ? 1 : 3], u = max(A.pull, A.hit), q = A.hit; L.tx = lerp(L.tx, L.rx * (1 + .9 * (1 - q)) - L.side * q * .26 * H, u); L.ty = lerp(L.ty, L.ry + H * (.62 * A.pull + .12 * sin(PI * q)), u); L.tz = lerp(L.tz, L.rz + H * (.22 * A.pull + .55 * q), u); L.lp = lerp(L.lp, .9 * A.pull - .3 * q, u); L.fp = lerp(L.fp, 1.2 * A.pull - .5 * q, u); }
  if (air > 0) for (let i = 0; i < 4; i++) { const L = r.legs[i], f = L.front ? 1 : -1; L.tz = lerp(L.tz, L.rz + f * H * (L.front ? .52 : .58), air); L.ty = lerp(L.ty, L.ry + H * ((L.front ? .42 : .22) + r.leap * .3), air); L.lp = lerp(L.lp, L.front ? .15 : 1.1, air); L.fp = lerp(L.fp, L.front ? .35 : 1.5, air); }
  if (A.near && !(air > 0) && r.st.pit) for (let i = 0; i < 4; i++) { const L = r.legs[i], y = r.floor(L.tx, L.tz) + L.ry; if (L.ty < y) L.ty = y; }
  if (d > 0) { const sd = r.st.side || 1, q = AN.fall(r, A, B.body, g.h, g.rr, sd); r.rot(B.neck, q * .35, 0, -sd * .15 * q); r.rot(B.head, q * .25, 0, -sd * .1 * q); r.jawA = lerp(r.jawA, .3, q); for (let i = 0; i < r.tails.length; i++) r.rot(r.tails[i], q * .1, 0, 0); for (let i = 0; i < 4; i++) { const L = r.legs[i]; L.lp += q * .35; L.fp += q * .5; } }
  r.rot(B.jaw, r.jawA, 0, 0); r.mov(B.jaw, 0, -r.jawA * .004, 0);
};

// ---------------------------------------------------------------------------------------------------------------
// SERPENTS — a chain of n bones laid along a curve given by elevation θ(s) and heading ψ(s); constant segment length, belly on the ground
// ---------------------------------------------------------------------------------------------------------------
// g: {first: first bone index, n, seg: segment length, neck: number of raised segments, z0: where the neck meets the ground, rad(i): body radius,
//     th(i, u): elevation of raised segment i (u 0 at the ground … 1 at the head), wave: amplitude, waves: number of waves along the body, sweep}
// returns r.hd = {x, y, z, th, ps}: end of the neck for placing the head. Bone 0 is at the head end.
AN.serpent = function (r, A, e, g) {
  const n = g.n, s = r.st, L = g.seg, P = r.pts || (r.pts = new Float32Array(3 * 64)), k0 = g.neck, v = s.v, sc = s.fs || e.sc || 1, cy = cos(e.yaw), sy = sin(e.yaw); s.ph = fr(s.ph + (v * r.dt + r.dt * .07) / (L * n / g.waves)); const ph = s.ph * TAU, mvk = sst(.1, 1.5, v), hd = r.hd || (r.hd = { x: 0, y: 0, z: 0, th: 0, ps: 0 });
  const near = A.near, G = (x, z) => near ? groundRel(e, e.x + (x * cy + z * sy) * sc, e.z + (-x * sy + z * cy) * sc) / sc : 0, w = g.wave, psi0 = (i, q) => w * sst(0, .18, q) * (.75 + .5 * q) * sin(q * g.waves * TAU + ph) + g.sweep * q * 1.4;
  // resting part, towards the tail
  let x = g.x || 0, z = g.z0, i = k0; P[i * 3] = x; P[i * 3 + 2] = z; P[i * 3 + 1] = G(x, z) + g.rad(i);
  for (; i < n; i++) { const q = (i - k0) / (n - k0), a = psi0(i, q), y0 = P[i * 3 + 1]; x -= sin(a) * L; z -= cos(a) * L; let y = G(x, z) + g.rad(i + 1); y = clamp(y, y0 - L * .6, y0 + L * .6); if (g.tailUp) y += g.tailUp * sst(.6, 1, q) * L; P[i * 3 + 3] = x; P[i * 3 + 4] = y; P[i * 3 + 5] = z; }
  // raised neck, towards the head
  x = g.x || 0; z = g.z0; let y = P[k0 * 3 + 1], a = 0, t = 0; for (i = k0 - 1; i >= 0; i--) { const u = (k0 - i - .5) / k0; t = g.th(i, u); a = g.psi ? g.psi(u) : 0; x += sin(a) * cos(t) * L; y += sin(t) * L; z += cos(a) * cos(t) * L; y = max(y, G(x, z) + g.rad(i)); P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; }
  hd.x = x; hd.y = y; hd.z = z; hd.th = t; hd.ps = a; r.chain(g.first, n, P, g.ux || 0, 1, g.uz || 0); s.run = mvk; return hd;
};
