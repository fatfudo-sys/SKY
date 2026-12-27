// 飄動物理：每條 rig.chains 是一串粒子，固定子步積分；衣料以「設計姿勢」為平衡點，
// 所以靜止時等於設定圖，動起來才像薄紗。最後把粒子位置換算成骨骼旋轉。
import * as GX from '../gl/index.js';
import { DETAIL } from '../core/detail.js';
/** 不產生暫存陣列的長度計算：物理每幀要算上萬次，Math.hypot 會一直配置記憶體 */
const hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);

const MAX_SUB = 8;
const FOLLOW = 45, ACC = 600; // 輸出追隨：速率 1/s、角加速度上限 rad/s²
const V3 = GX.Vector3, Q4 = GX.Quaternion;

/** 各類鏈的手感微調（依名稱比對，後者覆蓋前者；其餘用 rig.chain 的 opts 推導）。
 *  hang  0 = 完全跟著母骨轉（貼身）、1 = 永遠朝世界正下方垂掛
 *  bend  彎曲連續性（越大越像一整片，不會折角）  inert 0..1 跟隨掛點位移／加減速的比例（越大越不甩）
 *  soft/damp 剛度與阻尼倍率
 *  breeze 環境風的倍率（重的布小）
 *  flow  迎面風（移動速度）吹動的倍率
 *  airy  受動作 flair（舞袖時布料變輕、甩得更開）影響的程度
 *  limit 每段最多偏離設計方向幾弧度
 *  back 前片專用：末端最多退到設計位置後方幾公尺
 *  rBody 與身體碰撞時的半徑（布有厚度） */
const TUNE = [
  [/sleeve\d/, { hang: 0.97, bend: 0.30, rBody: 0.036, inert: 0.66, limit: 1.25, damp: 2.4, flow: 1.7, breeze: 0.5, airy: 1 }],
  [/sleeveTassel/, { hang: 0.98, inert: 0.6, damp: 2, flow: 1.2, breeze: 0.6, airy: 0.6 }],
  [/^hair_back/, { hang: 0.62, bend: 0.36, rBody: 0.020, inert: 0.80, limit: 1.2, damp: 2.2, flow: 0.95, breeze: 0.6 }],
  [/^hair_[LR]_side/, { hang: 0.70, bend: 0.30, inert: 0.82, soft: 1.25, limit: 0.75, damp: 2.0, flow: 0.7, breeze: 0.6 }],
  [/^hair_[LR]_cheek/, { hang: 0.2, inert: 0.7, limit: 0.6 }],
  [/skirt_outer/, { hang: 0.42, bend: 0.32, inert: 0.60, rBody: 0.034, limit: 1.25, damp: 2.0, breeze: 0.8 }],
  [/skirt_front/, { hang: 0.34, bend: 0.30, inert: 0.80, rBody: 0.085, soft: 1.8, damp: 1.7, limit: 2.0, back: 0.03, flow: 0.35 }],
  [/^skirt_flap/, { hang: 0.20, bend: 0.40, inert: 0.62, soft: 1.5, damp: 2.0, limit: 0.80, flow: 0.42, breeze: 0.7 }], // 單側長擺（男裝）：整片同一種手感，才不會自己對折
  [/skirt_ribbon/, { hang: 0.55, bend: 0.34, inert: 0.5, soft: 0.8, damp: 1.6, airy: 0.6 }],
  [/skirt_bow/, { hang: 0, inert: 0.7, limit: 0.5 }],
  [/skirt_knotrib/, { hang: 0.4, inert: 0.78, limit: 2.0, back: 0.02, flow: 0.4 }],
  [/^acc_jade/, { rBody: 0.03, damp: 1.8, soft: 1.3, limit: 0.9, drape: true }],
  [/^acc_/, { hang: 0.85, inert: 0.78, limit: 1.1, damp: 1.8 }], [/^acc_whisk/, { hang: 0, limit: 1.9 }], // 拂塵的毛：跟著柄轉，再往下垂
];
/** 部位只跟碰得到的骨骼做碰撞，省時間也避免誤判 */
const HITS = [
  [/sleeve/, /^(apron|hips|spine|chest|[LR]_(thigh|calf)|skirtcone|bust|hipprop)/],
  [/^hair_back/, /^(neck|spine|chest|hips|skirtcone|backprop)/], [/^hair_[LR]_cheek/, /^head/], [/^hair/, /^(head|neck|chest|bust|[LR]_upperArm)/],
  [/skirt_(outer|front|flap)/, /^(hips|[LR]_(thigh|calf))/],
  [/skirt_(ribbon|bow|knotrib)/, /^(hips|[LR]_(thigh|calf)|skirtcone)/],
  [/^acc_jade/, /^(hips|[LR]_thigh)/],
  [/^acc_/, /^(head|chest)/],
];
const match = (table, name) => table.filter(([re]) => re.test(name));

export class SpringSystem {
  constructor(rig) {
    this.rig = rig; this.hz = DETAIL.hz; this.iter = DETAIL.iter; this.time = 0; this.ground = 0; this.groundOffset = 0; this.windScale = 1; this.slim = 1; this.flair = 0; this.lay = 0; this.dirty = true;
    this.anchors = []; this.anchorOf = new Map();
    this._buildParticles(); this._buildLattices(); this._buildColliders();
    this.rootP = new V3(); this.rootQ = new Q4(); this.scale = 1;
  }

  // ───────────────────────── 建立 ─────────────────────────
  _anchor(name) { // 需要追蹤世界姿態的骨骼
    if (this.anchorOf.has(name)) return this.anchorOf.get(name);
    const a = { name, bone: this.rig.map[name], rest: this.rig.rest[name], p: new V3(), q: new Q4(), p0: new V3(), q0: new Q4(), pi: new V3(), qi: new Q4() };
    this.anchors.push(a); this.anchorOf.set(name, a); return a;
  }
  _buildParticles() {
    const { rig } = this, owner = new Map(); let n = 0;
    this.chains = rig.chains.map((c) => {
      const t = Object.assign({ hang: 0.5, bend: 0.25, inert: 0.5, flow: 1, breeze: 1, airy: 0, soft: 1, limit: 1.5, damp: 1, back: -1 }, ...match(TUNE, c.like || c.name).map((m) => m[1]));
      const len = c.points.slice(1).reduce((s, p, i) => s + p.distanceTo(c.points[i]), 0);
      const o = { src: c, name: c.name, n: c.bones.length, o: n, parent: c.parent, level: 0, pin: c.pin || 0, wind: c.wind ?? 1, radius: c.radius, rBody: t.rBody ?? c.radius, hang: t.hang, bend: t.bend, inert: t.inert, flow: t.flow, back: t.back, drape: t.drape || t.back >= 0, cosL: Math.cos(t.limit), sinL: Math.sin(t.limit),
        K: (24 * c.stiffness + 1.9 * c.gravity) / (len / c.bones.length + 0.02) * t.soft, drag: 26 * c.damping, damp: t.damp, breeze: t.breeze, airy: t.airy, bones: c.bones.map((b) => rig.map[b]), up: null, down: null, phase: (n * 2.399) % 6.283, Q: c.bones.map(() => new Q4()), F: c.bones.map(() => new Q4()), W: c.bones.map(() => new V3()), Rb: new Q4(), Pq: new Q4(), aP: new V3(), aQ: new Q4(), bP: new V3(), bQ: new Q4(), fq: new Q4() };
      c.bones.forEach((b, i) => owner.set(b, [o, i])); n += o.n + 1; return o;
    });
    this.N = n; const F = () => new Float64Array(n * 3);
    this.rest = F(); this.p = F(); this.q = F(); this.v = F(); this.d = F(); this.r = F(); this.len = new Float64Array(n);
    for (const c of this.chains) {
      c.src.points.forEach((p, i) => { p.toArray(this.rest, (c.o + i) * 3); if (i) { const k = c.o + i - 1, a = c.src.points[i - 1]; this.d[k * 3] = p.x - a.x; this.d[k * 3 + 1] = p.y - a.y; this.d[k * 3 + 2] = p.z - a.z; this.len[k] = p.distanceTo(a); } });
      const own = owner.get(c.parent); // 掛在別條鏈上（例如袖角流蘇）
      c.rear = c.parent === 'hips' && !c.drape && c.src.points.at(-1).z < 0.03; c.lap = c.src.lap ? sm(-0.02, 0.06, c.src.points.at(-1).z) : 0; // 整圈裙的前半：坐下、跪下時搭在抬起的大腿上（見 _lap）
      if (own) { c.host = own[0]; c.hostI = own[1]; } else c.anchor = this._anchor(c.parent);
      const base = this.rig.rest[c.parent]; c.rel = c.src.points[0].clone().sub(base);
    }
    const limb = (c) => (c.host ? limb(c.host) : /Arm|arm|hand/.test(c.parent)); for (const c of this.chains) c.limb = limb(c); // 手臂上的鏈以胸腔為濾波基準
    const lv = (c) => (c.host ? lv(c.host) + 1 : 0); for (const c of this.chains) c.level = lv(c);
    this.levels = []; for (const c of this.chains) (this.levels[c.level] ||= { chains: [], pairs: [] }).chains.push(c);
  }
  _buildLattices() { // 同一塊布的相鄰鏈：保持間距（不塌、不散）並由鄰居決定布面朝向
    const groups = {}; for (const c of this.chains) if (c.src.lattice) (groups[c.src.lattice] ||= []).push(c);
    for (const g of Object.values(groups)) {
      g.sort((a, b) => a.src.order - b.src.order); const m = g.length, closed = g.some((c) => c.src.closed);
      for (let i = 0; i < m; i++) { if (i || closed) g[i].up = g[(i - 1 + m) % m]; if (i < m - 1 || closed) g[i].down = g[(i + 1) % m]; if (g[i].up === g[i]) g[i].up = g[i].down = null; }
      for (const c of g) if (c.down) for (let i = 1; i <= Math.min(c.n, c.down.n); i++) {
        const a = c.o + i, b = c.down.o + i; if (c.pin >= i && c.down.pin >= i) continue; this.levels[c.level].pairs.push([a, b, perp(this.rest, a * 3, b * 3)]);
      }
    }
    for (const c of this.chains) if (c.up || c.down) { // 靜止時的橫向量
      c.T0 = []; for (let i = 0; i < c.n; i++) c.T0.push(this._tangent(this.rest, c, i, new V3()));
    }
  }
  _seg(P, k, out) { k *= 3; return out.set(P[k + 3] - P[k], P[k + 4] - P[k + 1], P[k + 5] - P[k + 2]); }
  _tangent(P, c, i, out) { // 段中點處，由上一鏈指向下一鏈
    const A = c.up && c.up.n > i ? c.up : c, B = c.down && c.down.n > i ? c.down : c, a = (A.o + i) * 3, b = (B.o + i) * 3;
    return out.set(P[b] + P[b + 3] - P[a] - P[a + 3], P[b + 1] + P[b + 4] - P[a + 1] - P[a + 4], P[b + 2] + P[b + 5] - P[a + 2] - P[a + 5]);
  }
  _buildColliders() {
    const J = this.rig.rest, L = (bone, tag, a, b, ra, rb = ra) => ({ tag, leg: /thigh|calf/.test(tag), arm: /upperArm/.test(tag) ? (tag[0] === 'L' ? 1 : -1) : 0, an: this._anchor(bone), a: a.clone().sub(J[bone]), b: b.clone().sub(J[bone]), ra, rb, A: new V3(), B: new V3() });
    this.cols = this.rig.colliders.map((c) => L(c.bone, c.bone, c.a, c.b, c.r, c.r2 ?? c.r));
    const v = (...a) => { if (this.rig.warp) { const t = [0, 0, 0]; this.rig.warp.body(...a, t); a = t; } return new V3(...a); }; const form = this.rig.form; if (form) this.cols.push(...form.springExtra(L, v, this.chains)); else { for (const s of [1, -1]) this.cols.push(L('chest', 'bust', v(0.030 * s, 1.250, 0.052), v(0.058 * s, 1.250, 0.052), 0.050));
    if (this.chains.some((c) => /skirt_outer/.test(c.src.like || c.name))) this.cols.push(L('hips', 'skirtcone', v(0, 1.02, 0), v(0, 0.66, -0.095), 0.118, 0.175)); // 裙擺外形：袖子、飄帶、長髮不會陷進裙子
    this.cols.push(L('hips', 'apron', v(0, 1.06, 0.062), v(0, 0.80, 0.075), 0.058)); } // 前片與佩飾的外廓：只擋袖子
    this.props = { back: Object.assign(L('chest', 'backprop', new V3(), new V3(), -1), { prop: new V3(0, 0, -1), wide: 0 }), hip: Object.assign(L('hips', 'hipprop', new V3(), new V3(), -1), { prop: new V3(form?.lefty ? -1 : 1, 0, 0), wide: 0 }) }; this.cols.push(this.props.back, this.props.hip); // 揹著、佩著的兵器：平時關閉，由 setProp 開啟
    this.chestA = this._anchor('chest'); this.hits = []; const P = new V3(), r = this.rest;
    for (const c of this.chains) {
      c.hits = []; const free = c.loose = c.src.collide === false; if (free && !(c.parent === 'hips' && /sk_ring/.test(c.name))) continue; // 紗罩平時不碰身體，只有伏在地上時才搭在身上
      const allow = free ? /^(hips|[LR]_(thigh|calf))/ : match(HITS, c.src.like || c.name)[0]?.[1], ign = c.src.ignore || [];
      this.cols.forEach((k, j) => {
        if ((allow && !allow.test(k.tag)) || (!allow && k.tag === 'apron') || ign.includes(k.tag)) return; const R = []; if (k.prop) { if (!allow) return; c.hits.push([j, Array(c.n + 1).fill(c.radius), 0.1]); return; }
        for (let i = 0; i <= c.n; i++) { // 靜止距離若已較近（貼身設計），就以靜止距離為準，絕不在靜止時推擠
          P.fromArray(r, (c.o + i) * 3).sub(k.an.rest); const d = capDist(P, k.a, k.b, k.ra, k.rb); R.push(Math.min(/thigh|calf|hips|spine|chest|bust|skirtcone/.test(k.tag) ? c.rBody : c.radius, d - 0.0005)); }
        c.hits.push([j, R, Math.max(k.ra, k.rb) + Math.max(0, ...R)]);
      });
    }
  }

  // ───────────────────────── 每幀 ─────────────────────────
  /** 身上的長形物件（兵器）。where：'back'（胸腔座標，長髮披在它外面）、'hip'（骨盆座標，袖子蓋在它外面）；兩端、半厚 r、半寬 wide。不給參數就全部關閉 */
  setProp(where, a, b, r, wide = 0) { for (const k in this.props) { const C = this.props[k], on = k === where; if (on) { C.a.copy(a); C.b.copy(b); C.wide = wide; } C.ra = C.rb = on ? r : -1; } }
  /** 下一幀重置成靜止垂掛（傳送、切換場景時呼叫） */
  reset() { this.dirty = true; this.old = null; }
  /** 換裝或調體型後重建時，同名的鏈沿用原本的飄動狀態，不會瞬間垂下 */
  inherit(prev) { if (!prev.dirty) this.old = prev; }
  _adopt() {
    const o = this.old; this.old = null; this.rootV = o.rootV?.clone(); this.rootW = o.rootW; const M = new Map(o.chains.map((c) => [c.name, c]));
    for (const L of this.levels) for (const c of L.chains) { const b = M.get(c.name); if (!b || b.n !== c.n) continue;
      if (c.host) { this._hostPose(c, _a, _q); this._base(_q, c.hang, c.Rb); c.Pq.copy(_q); c.aP.copy(_a); c.bP.copy(_a); c.aQ.copy(_q); c.bQ.copy(_q); _b.copy(c.rel).multiplyScalar(this.scale).applyQuaternion(_q).add(_a).toArray(this.p, c.o * 3); } // 袖角流蘇掛在袖子上：先跟到袖子的現況
      const j = c.o * 3, k = b.o * 3, m = (c.n + 1) * 3, dx = this.p[j] - o.p[k], dy = this.p[j + 1] - o.p[k + 1], dz = this.p[j + 2] - o.p[k + 2]; for (let i = 0; i < m; i += 3) { this.p[j + i] = this.q[j + i] = o.p[k + i] + dx; this.p[j + i + 1] = this.q[j + i + 1] = o.p[k + i + 1] + dy; this.p[j + i + 2] = this.q[j + i + 2] = o.p[k + i + 2] + dz; this.v[j + i] = o.v[k + i]; this.v[j + i + 1] = o.v[k + i + 1]; this.v[j + i + 2] = o.v[k + i + 2]; } for (const f of ['Q', 'F', 'W']) c[f].forEach((q, i) => q.copy(b[f][i])); }
  }

  _readAnchors() { for (const a of this.anchors) { a.p0.copy(a.p); a.q0.copy(a.q); const e = a.bone.matrixWorld.elements; a.p.set(e[12], e[13], e[14]); quatFromMat(e, a.q); if (a.q.dot(a.q0) < 0) a.q.set(-a.q.x, -a.q.y, -a.q.z, -a.q.w); } }
  _snap() { // 粒子放到設計形狀
    for (const L of this.levels) for (const c of L.chains) {
      const P = _a, Q = _q; if (c.host) this._hostPose(c, P, Q); else { P.copy(c.anchor.p); Q.copy(c.anchor.q); } this._base(Q, c.hang, c.Rb); c.Pq.copy(Q); c.aP.copy(P); c.aQ.copy(Q); c.bP.copy(P); c.bQ.copy(Q);
      _b.copy(c.rel).multiplyScalar(this.scale).applyQuaternion(Q).add(P); _b.toArray(this.p, c.o * 3);
      for (let i = 0; i < c.n; i++) { _c.fromArray(this.d, (c.o + i) * 3).multiplyScalar(this.scale).applyQuaternion(i < c.pin ? Q : c.Rb); _b.add(_c); _b.toArray(this.p, (c.o + i + 1) * 3); }
      for (const b of c.Q) b.copy(c.Rb);
    }
    this.v.fill(0); this.q.set(this.p); for (const a of this.anchors) { a.p0.copy(a.p); a.q0.copy(a.q); }
  }
  _hostPose(c, P, Q) { const h = c.host, k = (h.o + c.hostI) * 3, p = this.p; P.set(p[k], p[k + 1], p[k + 2]); Q.copy(h.Q[c.hostI]); }
  /** 垂掛基準：保留母骨水平朝向（yaw），依 hang 去掉傾斜。lay 0..1：伏在地上時衣裙順著身體鋪開，不往地底下垂 */
  _base(Q, hang, out) {
    hang *= 1 - this.lay;
    let y = Q.y, w = Q.w; const l = hyp(y, w); if (l < 1e-4) { y = 0; w = 1; } else { y /= l; w /= l; }
    out.copy(Q); if (hang > 0) out.slerp(_qh.set(0, y, 0, w), hang * Math.min(1, l * 3)); return out;
  }

  update(dt, env = {}) {
    const root = this.rig.root, e = root.matrixWorld.elements, S = hyp(e[0], e[1], e[2]) || 1; if (!(dt > 0)) dt = 0;
    dt = Math.min(dt, 0.1); this._readAnchors(); _rp.set(e[12], e[13], e[14]); quatFromMat(e, _rq); this.ground = _rp.y + this.groundOffset * S;
    if (this.dirty || Math.abs(S - this.scale) > 1e-4 * S) { this.dirty = false; this.scale = S; this.rootP.copy(_rp); this.rootQ.copy(_rq); this._snap(); this.fresh = true; if (this.old) this._adopt(); }
    if (dt > 0) { this._carry(dt); this._windField(dt, env); const n = Math.max(1, Math.min(MAX_SUB, Math.round(dt * this.hz))); for (const L of this.levels) { this._attach(L); for (let s = 1; s <= n; s++) this._step(L, dt / n, s / n); this._write(L, dt); } } else for (const L of this.levels) this._write(L);
    this.fresh = false; this.rootP.copy(_rp); this.rootQ.copy(_rq);
  }
  /* whirl：這一幀動作本身讓全身多轉的角度（旋身的招式），衣襬當成角色在轉身來處理，才會跟著甩開而不是纏在腿上 */
  /** 角色整體的移動與轉身：粒子、掛點、碰撞體的起點全部一起帶走（等速時布料與身體沒有相對誤差），
   *  只把「加減速、起轉停轉」依 (1-inert) 換成慣性速度，所以急轉彎也不會被自己的腿彈飛 */
  _carry(dt) {
    const p = this.p, v = this.v, S = this.scale, o = this.rootP, n = _rp, V = this.rootV ||= new V3(), dV = _dp.copy(n).sub(o).divideScalar(dt); _dq.copy(this.rootQ).invert(); if (this.whirl) _dq.premultiply(_qh.setFromAxisAngle(_y.set(0, 1, 0), this.whirl)); _dq.premultiply(_rq); if (_dq.w < 0) _dq.set(-_dq.x, -_dq.y, -_dq.z, -_dq.w);
    const w = 2 * Math.asin(Math.max(-1, Math.min(1, _dq.y))) / dt, tele = dV.length() > 18 * S, k = 1 - Math.exp(-dt * 16), W0 = this.rootW || 0, move = (P, Q) => { P.sub(o).applyQuaternion(_dq).add(n); if (Q) Q.premultiply(_dq); };
    if (tele) dV.copy(V); dV.sub(V).multiplyScalar(k); V.add(dV); const l = dV.length(), dw = tele || this.fresh ? 0 : (Math.max(-9, Math.min(9, w)) - W0) * k; this.rootW = W0 + dw; if (this.fresh) dV.set(0, 0, 0); else if (l > 0.8 * S) dV.multiplyScalar(0.8 * S / l);
    for (const a of this.anchors) move(a.p0, a.q0);
    for (const L of this.levels) for (const c of L.chains) {
      move(c.bP, c.bQ); const f = 0.8 * (1 - c.inert); for (let i = 0; i <= c.n; i++) { const j = (c.o + i) * 3; _c.set(p[j], p[j + 1], p[j + 2]); move(_c); p[j] = _c.x; p[j + 1] = _c.y; p[j + 2] = _c.z; const rx = _c.x - n.x, rz = _c.z - n.z; _c.set(v[j], v[j + 1], v[j + 2]).applyQuaternion(_dq); v[j] = _c.x - (dV.x + dw * rz) * f; v[j + 1] = _c.y - dV.y * f; v[j + 2] = _c.z - (dV.z - dw * rx) * f; }
    }
  }
  /** 每條鏈：以掛點位移 × 比例 平移、以掛點水平轉動 × 比例 旋轉 */
  _follow(c) {
    const f = c.inert * (1 - 0.6 * c.airy * this.flair), p = this.p, v = this.v, R = yaw(_q.copy(c.aQ).invert().premultiply(c.bQ), c.fq); R.slerp(_q.identity(), (1 - f) * 0.9 + 0.1);
    const A = _a.copy(c.rel).multiplyScalar(this.scale), B = _b.copy(A).applyQuaternion(c.bQ).add(c.bP); A.applyQuaternion(c.aQ).add(c.aP); const sx = (B.x - A.x) * f, sy = (B.y - A.y) * f, sz = (B.z - A.z) * f;
    for (let i = 0; i <= c.n; i++) { const k = (c.o + i) * 3; _c.set(p[k] - A.x, p[k + 1] - A.y, p[k + 2] - A.z).applyQuaternion(R); p[k] = _c.x + A.x + sx; p[k + 1] = _c.y + A.y + sy; p[k + 2] = _c.z + A.z + sz; if (R.w < 0.99999) { _c.set(v[k], v[k + 1], v[k + 2]).applyQuaternion(R); v[k] = _c.x; v[k + 1] = _c.y; v[k + 2] = _c.z; } }
    c.aP.sub(A).applyQuaternion(R).add(A); c.aP.x += sx; c.aP.y += sy; c.aP.z += sz; c.aQ.premultiply(R);
  }
  _windField(dt, env) {
    this.time += dt; const w = env.wind || ZERO, u = env.velocity; const g = (a, i, k) => (a ? (Array.isArray(a) ? a[i] : a[k]) || 0 : 0), W = this.W || (this.W = new V3());
    W.set(g(w, 0, 'x'), g(w, 1, 'y'), g(w, 2, 'z')).multiplyScalar(2.2);
    if (this.clipWind) W.addScaledVector(_a.copy(this.clipWind).applyQuaternion(_rq), 2.2); W.multiplyScalar(this.windScale);
    // 迎面風：宣告的速度（原地跑步機也適用）或實際移動速度；各鏈再乘上自己的 flow
    const U = this.U ||= new V3(); if (u) U.set(g(u, 0, 'x'), g(u, 1, 'y'), g(u, 2, 'z')); else U.copy(this.rootV); U.multiplyScalar(-0.72 / (1 + U.length() / 14)); this.air ||= new V3(); this.air.lerp(U, 1 - Math.exp(-dt * 7));
  }
  /** 本幀掛點起迄：起點先做與粒子相同的慣性位移，兩者座標才一致 */
  _attach(L) {
    for (const c of L.chains) { c.aP.copy(c.bP); c.aQ.copy(c.bQ); if (c.host) this._hostPose(c, c.bP, c.bQ); else { c.bP.copy(c.anchor.p); c.bQ.copy(c.anchor.q); } if (c.aQ.dot(c.bQ) < 0) c.bQ.set(-c.bQ.x, -c.bQ.y, -c.bQ.z, -c.bQ.w); this._follow(c); }
  }
  _step(L, h, a) {
    const { p, q, v, d, len, W, air: U, scale: S, time: T } = this, inv = 1 / h;
    for (const an of this.anchors) an.done = 0;
    for (const c of L.chains) {
      const P = _a, Q = _q; P.lerpVectors(c.aP, c.bP, a); Q.copy(c.aQ).slerp(c.bQ, a); // 掛點內插
      c.Pq.copy(Q); const R = this._base(Q, c.hang, c.Rb), o = c.o * 3; _b.copy(c.rel).multiplyScalar(S).applyQuaternion(Q).add(P);
      q[o] = p[o]; q[o + 1] = p[o + 1]; q[o + 2] = p[o + 2]; p[o] = _b.x; p[o + 1] = _b.y; p[o + 2] = _b.z; v[o] = (p[o] - q[o]) * inv; v[o + 1] = (p[o + 1] - q[o + 1]) * inv; v[o + 2] = (p[o + 2] - q[o + 2]) * inv;
      const fz = c.airy * this.flair, K = c.K * (1 - 0.55 * fz), ca = c.drag * 0.20 * c.wind, ci = (c.drag * (1 - 0.20 * c.wind) + 0.4) * c.damp * (1 - 0.6 * fz), bz = c.breeze; let ex = 0, ey = 0, ez = 0; // e = 前一段偏離設計方向的量（彎曲連續）
      const g1 = 0.72 + 0.34 * Math.sin(T * 0.83 + c.phase * 0.15) + 0.20 * Math.sin(T * 1.97 + c.phase * 0.35), tb = 0.28 * c.wind, fl = c.flow * (0.85 + 0.15 * g1);
      for (let i = 0; i < c.n; i++) {
        const k = (c.o + i) * 3, j = k + 3, l = len[c.o + i] * S; q[j] = p[j]; q[j + 1] = p[j + 1]; q[j + 2] = p[j + 2];
        _c.set(d[k], d[k + 1], d[k + 2]).multiplyScalar(S).applyQuaternion(i < c.pin ? Q : R); this.r[k] = _c.x; this.r[k + 1] = _c.y; this.r[k + 2] = _c.z;
        if (i < c.pin) { p[j] = p[k] + _c.x; p[j + 1] = p[k + 1] + _c.y; p[j + 2] = p[k + 2] + _c.z; v[j] = (p[j] - q[j]) * inv; v[j + 1] = (p[j + 1] - q[j + 1]) * inv; v[j + 2] = (p[j + 2] - q[j + 2]) * inv; continue; }
        let tx = _c.x + ex * l * c.bend, ty = _c.y + ey * l * c.bend, tz = _c.z + ez * l * c.bend; const tl = l / (hyp(tx, ty, tz) || 1); tx = p[k] + tx * tl; ty = p[k + 1] + ty * tl; tz = p[k + 2] + tz * tl;
        const f = T * 1.35 - i * 0.75, wx = W.x * g1 * bz + U.x * fl + tb * Math.sin(f + c.phase * 0.5), wy = W.y * g1 * bz + U.y * fl + tb * 0.35 * Math.sin(f * 1.3 + c.phase), wz = W.z * g1 * bz + U.z * fl + tb * Math.sin(f * 0.81 + c.phase * 0.7 + 2.1);
        const m = 1 / (1 + h * (ca + ci) + h * h * K);
        v[j] = (v[j] + h * (K * (tx - p[j]) + ca * wx + ci * v[k])) * m; v[j + 1] = (v[j + 1] + h * (K * (ty - p[j + 1]) + ca * wy + ci * v[k + 1])) * m; v[j + 2] = (v[j + 2] + h * (K * (tz - p[j + 2]) + ca * wz + ci * v[k + 2])) * m;
        p[j] += v[j] * h; p[j + 1] += v[j + 1] * h; p[j + 2] += v[j + 2] * h;
        ex = (p[j] - p[k] - _c.x) / l; ey = (p[j + 1] - p[k + 1] - _c.y) / l; ez = (p[j + 2] - p[k + 2] - _c.z) / l;
      }
    }
    for (const k of this.cols) { const A = k.an; if (!A.done) { A.done = 1; A.pi.lerpVectors(A.p0, A.p, a); A.qi.copy(A.q0).slerp(A.q, a); } k.A.copy(k.a).multiplyScalar(S).applyQuaternion(A.qi).add(A.pi); k.B.copy(k.b).multiplyScalar(S).applyQuaternion(A.qi).add(A.pi); }
    this.lapK = L.chains.some((c) => c.lap) ? this._lap() : 0; for (const c of L.chains) this._length(c, S, true); // 圓錐限制放在碰撞之前，讓碰撞有最後決定權（兩者互搶會抖）
    for (let it = 0; it < this.iter; it++) { this._lateral(L.pairs, S); for (const c of L.chains) { this._collide(c, S); this._length(c, S, false); } }
    const lim = 14 * S;
    for (const c of L.chains) for (let i = c.pin + 1; i <= c.n; i++) {
      const j = (c.o + i) * 3; let x = (p[j] - q[j]) * inv, y = (p[j + 1] - q[j + 1]) * inv, z = (p[j + 2] - q[j + 2]) * inv; const s = hyp(x, y, z);
      if (!(s < 1e4)) { this.dirty = true; x = y = z = 0; } else if (s > lim) { const u = lim / s; x *= u; y *= u; z *= u; } v[j] = x; v[j + 1] = y; v[j + 2] = z;
    }
  }
  /** 相鄰鏈間距：只管「垂直於垂墜方向」的分量，允許布料上下錯動(抗剪很弱才像絲綢)；不可拉開、可收攏但不可塌成一線 */
  _lateral(pairs, S) {
    const p = this.p; for (let n = 0; n < pairs.length; n++) {
      const pr = pairs[n], i = pr[0] * 3, j = pr[1] * 3, r = pr[2] * S, l = perp(p, i, j); let e = l > r ? l - r : l < r * 0.6 ? (l - r * 0.6) * 0.35 : 0; if (!e) continue;
      const k = 0.4 * e / (l || 1e-6), x = _pp[0] * k, y = _pp[1] * k, z = _pp[2] * k; p[i] += x; p[i + 1] += y; p[i + 2] += z; p[j] -= x; p[j + 1] -= y; p[j + 2] -= z;
    }
  }
  /** 大腿抬起多少（0 站著、1 平放）：整圈裙平時照舊，只有坐、跪、盤腿時才放寬角度並搭到腿上 */
  _lap() { let k = 0; for (const C of this.cols) if (/thigh/.test(C.tag)) { const x = C.B.x - C.A.x, y = C.B.y - C.A.y, z = C.B.z - C.A.z; k = Math.max(k, sm(-0.55, -0.22, y / (hyp(x, y, z) || 1))); } return k; }
  /** 由根到尾還原段長；cone=true 時把每段限制在設計方向的圓錐內 */
  _length(c, S, cone) {
    const p = this.p, R = this.r; for (let i = c.pin; i < c.n; i++) {
      const k = (c.o + i) * 3, j = k + 3, l = this.len[c.o + i] * S, L = 1 / l; let x = p[j] - p[k], y = p[j + 1] - p[k + 1], z = p[j + 2] - p[k + 2], m = 1 / (hyp(x, y, z) || 1e-6); x *= m; y *= m; z *= m;
      const lap = c.lap * (this.lapK || 0), cosL = lap ? Math.cos(Math.acos(c.cosL) + 1.1 * lap) : c.cosL, sinL = lap ? Math.sqrt(1 - cosL * cosL) : c.sinL, rx = R[k] * L, ry = R[k + 1] * L, rz = R[k + 2] * L, co = x * rx + y * ry + z * rz;
      if (cone && co < cosL) { let u = x - rx * co, v = y - ry * co, w = z - rz * co; const g = sinL / (hyp(u, v, w) || 1e-6); x = rx * cosL + u * g; y = ry * cosL + v * g; z = rz * cosL + w * g; }
      p[j] = p[k] + x * l; p[j + 1] = p[k + 1] + y * l; p[j + 2] = p[k + 2] + z * l;
    }
  }
  _collide(c, S) {
    const { p, q, cols } = this, gy = this.ground + (0.006 + 0.035 * this.lay) * S, fr = 0.06, slim = this.slim; if (c.drape) _sd.set(1, 0, 0).applyQuaternion(c.Pq);
    // 臉朝下伏著時：身後與體側的裙幅一律往「身體背面」托，搭在腿背上；只用徑向推擠會被擠到腿下面去，看起來像沒穿裙子
    let over = 0; if (this.lay > 0.02 && c.rear) { _dn.set(0, 0, -1).applyQuaternion(c.Pq); over = this.lay * sm(0.15, 0.55, _dn.y); }
    if (!c.loose || over > 0.05) for (let h = 0; h < c.hits.length; h++) {
      const [ci, R, rm] = c.hits[h], C = cols[ci], ax = C.A.x, ay = C.A.y, az = C.A.z, bx = C.B.x - ax, by = C.B.y - ay, bz = C.B.z - az, bb = bx * bx + by * by + bz * bz || 1e-9;
      if (c.drape && C.leg) { const w = _u.set(bx, by, bz).cross(_sd).length() / Math.sqrt(bb); if (w < 0.25) continue; _u.normalize(); _s.set(bx, by, bz).cross(_u).normalize(); this._drape(c, C, R, S, ax, ay, az, bx, by, bz, bb, sm(-0.55, -0.10, _u.y) * sm(0.25, 0.7, w)); continue; } // 腿軸 × 身體橫軸 = 腿的正面；小腿後勾或橫放（盤坐）時漸漸放掉
      if (over > 0.05 && /thigh|calf|hips/.test(C.tag)) { const l = Math.sqrt(bb); _c.set(bx / l, by / l, bz / l); _u.copy(_dn).addScaledVector(_c, -_dn.dot(_c)); const w = _u.length(); if (w > 0.3) { _u.multiplyScalar(1 / w); _s.crossVectors(_c, _u); this._drape(c, C, R, S, ax, ay, az, bx, by, bz, bb, over); if (over > 0.5 || c.loose) continue; } }
      if (c.loose) continue;
      if (c.lap && this.lapK > 0.05 && C.leg) { const l = Math.sqrt(bb), t = /thigh/.test(C.tag); _c.set(bx / l, by / l, bz / l); _u.set(0, 0, t ? 0.25 : 1).applyQuaternion(c.Pq); _u.y += t ? 1 : 1.6 * (1 - Math.abs(_c.y)); _u.addScaledVector(_c, -_u.dot(_c)); const w = _u.length(); if (w > 0.2) { _u.multiplyScalar(1 / w); _s.crossVectors(_c, _u); this._drape(c, C, R, S, ax, ay, az, bx, by, bz, bb, this.lapK * c.lap); if (this.lapK * c.lap > 0.5) continue; } }
      if (C.prop) { if (C.ra <= 0) continue; const l = Math.sqrt(bb); _u.copy(C.prop).applyQuaternion(C.an.q); _c.set(bx / l, by / l, bz / l); _u.addScaledVector(_c, -_u.dot(_c)).normalize(); _s.crossVectors(_c, _u); this._drape(c, C, R, S, ax, ay, az, bx, by, bz, bb, 1); continue; } // 長髮披在兵器外面：只往背後的方向讓
      if (C.arm) { // 胸前髮束遇到上臂：一律往「胸前內側」讓開，不從手臂後面穿出
        const l = Math.sqrt(bb), g = C.arm; _u.set(-0.8 * g, 0, 0.6).applyQuaternion(this.chestA.q); _c.set(bx / l, by / l, bz / l); _u.addScaledVector(_c, -_u.dot(_c)); const w = _u.length(); if (w < 0.2) continue; _u.multiplyScalar(1 / w); _s.crossVectors(_c, _u); this._drape(c, C, R, S, ax, ay, az, bx, by, bz, bb, sm(0.2, 0.7, w)); continue;
      }
      for (let i = c.pin + 1; i <= c.n; i++) {
        const j = (c.o + i) * 3, x = p[j] - ax, y = p[j + 1] - ay, z = p[j + 2] - az; let t = (x * bx + y * by + z * bz) / bb; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = x - bx * t, dy = y - by * t, dz = z - bz * t, d2 = dx * dx + dy * dy + dz * dz; if (d2 > rm * rm * S * S) continue;
        const r = (C.ra + (C.rb - C.ra) * t + (R[i] > 0 ? R[i] * slim : R[i])) * S; if (r <= 0 || d2 >= r * r) continue;
        const l = Math.sqrt(d2) || 1e-6, m = (r - l) / l, mx = dx * m, my = dy * m, mz = dz * m;
        p[j] += mx; p[j + 1] += my; p[j + 2] += mz; q[j] += mx + (p[j] - q[j] - mx) * fr; q[j + 1] += my + (p[j + 1] - q[j + 1] - my) * fr; q[j + 2] += mz + (p[j + 2] - q[j + 2] - mz) * fr; // 推擠不轉成速度（不會被大腿彈飛），並帶少許摩擦
      }
    }
    if (c.back >= 0) { // 前片只能在身前：不得盪到腿後，否則大腿會把它從背面彈出來
      const o = c.o * 3, z0 = this.rest[o + 2]; _c.set(0, 0, 1).applyQuaternion(c.Pq);
      for (let i = 1; i <= c.n; i++) { // 橫向最多離開設計線幾公分，免得左右腿輪流把它撥來撥去
        const j = o + i * 3, w = 0.045 * i / c.n * S, e = (p[j] - p[o]) * _sd.x + (p[j + 1] - p[o + 1]) * _sd.y + (p[j + 2] - p[o + 2]) * _sd.z - (this.rest[j] - this.rest[o]) * S, x = e > w ? w - e : e < -w ? -w - e : 0;
        if (x) { p[j] += _sd.x * x; p[j + 1] += _sd.y * x; p[j + 2] += _sd.z * x; q[j] += _sd.x * x * 0.5; q[j + 1] += _sd.y * x * 0.5; q[j + 2] += _sd.z * x * 0.5; }
      }
      for (let i = 1; i <= c.n; i++) { const j = o + i * 3, e = (this.rest[j + 2] - z0 - c.back * i / c.n) * S - ((p[j] - p[o]) * _c.x + (p[j + 1] - p[o + 1]) * _c.y + (p[j + 2] - p[o + 2]) * _c.z); if (e > 0) { const f = e * 0.5; p[j] += _c.x * f; p[j + 1] += _c.y * f; p[j + 2] += _c.z * f; q[j] += _c.x * f; q[j + 1] += _c.y * f; q[j + 2] += _c.z * f; } }
    }
    const bowl = c.limb ? (this.seat || 0) : 0, rx = this.rootP.x, rz = this.rootP.z; // 蓮座花瓣內緣：袖子收在座內
    for (let i = c.pin + 1; i <= c.n; i++) { const j = (c.o + i) * 3; if (bowl) { const x = p[j] - rx, z = p[j + 2] - rz, r = hyp(x, z); if (p[j + 1] < gy + bowl * 0.16 && r > 0.30 * S) { const m = 1 + (0.30 * S / r - 1) * bowl * 0.5; p[j] = rx + x * m; p[j + 2] = rz + z * m; } } if (p[j + 1] < gy) { p[j + 1] = gy; q[j] += (p[j] - q[j]) * 0.25; q[j + 2] += (p[j + 2] - q[j + 2]) * 0.25; } }
  }
  /** 前片搭腿：每條腿在「正面方向」形成一個平滑隆起（橫向用高斯過渡，兩腿之間像繃著的布），布只會被往正面托起 → 不會在兩腿間來回跳 */
  _drape(c, C, R, S, ax, ay, az, bx, by, bz, bb, w0) { // _u = 推的方向、_s = 橫向
    if (w0 <= 0) return; const p = this.p, q = this.q, len = Math.sqrt(bb);
    for (let i = c.pin + 1; i <= c.n; i++) {
      const j = (c.o + i) * 3, x = p[j] - ax, y = p[j + 1] - ay, z = p[j + 2] - az, t0 = (x * bx + y * by + z * bz) / bb, t = t0 < 0 ? 0 : t0 > 1 ? 1 : t0, r = (C.ra + (C.rb - C.ra) * t + R[i] * this.slim) * S; if (r <= 0) continue;
      const out = Math.abs(t0 - t) * len / r, co = x * _u.x + y * _u.y + z * _u.z, la = (x * _s.x + y * _s.y + z * _s.z) - (bx * t * _s.x + by * t * _s.y + bz * t * _s.z), k = la / (1.15 * r + (C.wide || 0) + (c.lap ? 0.055 * S : 0)), e = r * Math.exp(-k * k) * (1 - 0.6 * Math.min(1, out)) - co; if (e <= 0 || out >= 1.6 || C.tag === 'hipprop' && co < -1.5 * r) continue; // 腰間的兵器只托住貼近它的布；身體另一側的袖子不受牽動
      const m = Math.min(0.03 * S, e) * w0 * (1 - sm(0.2, 1.6, out)) * (C.arm ? sm(0.05, 0.35, t0) : 1); p[j] += _u.x * m; p[j + 1] += _u.y * m; p[j + 2] += _u.z * m; q[j] += _u.x * m; q[j + 1] += _u.y * m; q[j + 2] += _u.z * m;
    }
  }
  /** 粒子 → 骨骼：先求「最小旋轉」，布面再依橫向鄰居補上扭轉；扭轉有上限並隨布面塌縮而減弱，絕不翻面。
   *  最後經一層有加速度上限的追隨（相對母體水平朝向），濾掉單幀跳動 → 布料有重量感 */
  _write(L, dt = 0) {
    const p = this.p, S = this.scale;
    for (const c of L.chains) {
      const m = Math.max(1, Math.ceil(dt * 90)), h = dt / m, ref = c.limb ? this._base(this.chestA.q, 1, _qr) : c.Rb; _qi.copy(ref).invert();
      for (let i = 0; i < c.n; i++) {
        const Q = c.Q[i], s = this._seg(p, c.o + i, _a).normalize(), k = (c.o + i) * 3;
        _b.set(this.d[k], this.d[k + 1], this.d[k + 2]).applyQuaternion(c.Rb).normalize(); Q.setFromUnitVectors(_b, s).multiply(c.Rb);
        if (c.T0) { // 布面：量出橫向與預期方向的夾角（繞段軸）
          _x.copy(c.T0[i]).applyQuaternion(Q); this._tangent(p, c, i, _b); const l0 = c.T0[i].length() * S; _b.addScaledVector(s, -_b.dot(s)); _x.addScaledVector(s, -_x.dot(s)); const lx = _x.length() || 1e-6, lb = _b.length();
          const co = _x.dot(_b) / (lx * lb + 1e-9), si = _y.crossVectors(_x, _b).dot(s) / (lx * lb + 1e-9), w = sm(0.10, 0.55, lb / l0) * 0.5 * (1 + co), a = Math.atan2(si, co) * w; Q.premultiply(_q.setFromAxisAngle(s, a));
        }
        const F = c.F[i], W = c.W[i]; _q.copy(_qi).multiply(Q); if (!(dt > 0) || this.fresh) { F.copy(_q); W.set(0, 0, 0); continue; }
        for (let j = 0; j < m; j++) { rotVec(_qh.copy(F).invert().premultiply(_q), _x); const e = _x.length(), sp = Math.min(FOLLOW * e, 0.85 * Math.sqrt(2 * ACC * e)); _x.multiplyScalar(e > 1e-7 ? sp / e : 0).sub(W); const l = _x.length(), lim = ACC * h; if (l > lim) _x.multiplyScalar(lim / l); W.add(_x); const wl = W.length(); if (wl > 1e-7) F.premultiply(_qh.setFromAxisAngle(_y.copy(W).multiplyScalar(1 / wl), wl * h)); }
        F.normalize(); Q.copy(ref).multiply(F);
      }
    }
    for (const c of L.chains) { _q.copy(c.Pq).invert(); for (let i = 0; i < c.n; i++) { c.bones[i].quaternion.copy(_q.multiply(c.Q[i])); _q.copy(c.Q[i]).invert(); } }
  }
}

// ───────────────────────── 小工具 ─────────────────────────
const ZERO = [0, 0, 0], _a = new V3(), _b = new V3(), _c = new V3(), _dp = new V3(), _rp = new V3(), _x = new V3(), _y = new V3(), _s = new V3(), _sd = new V3(), _u = new V3(), _dn = new V3();
const _q = new Q4(), _qh = new Q4(), _qi = new Q4(), _qr = new Q4(), _dq = new Q4(), _rq = new Q4(), _m = new GX.Matrix4();
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** 取四元數的水平轉動分量 */
function yaw(q, out) { const l = hyp(q.y, q.w); return l < 1e-4 ? out.identity() : out.set(0, q.y / l * Math.sign(q.w || 1), 0, Math.abs(q.w) / l); }
const _pp = [0, 0, 0];
/** 兩粒子(陣列位移 i,j)差向量去掉沿鏈分量後的長度；分量存入 _pp */
function perp(p, i, j) {
  let tx = p[i] - p[i - 3] + p[j] - p[j - 3], ty = p[i + 1] - p[i - 2] + p[j + 1] - p[j - 2], tz = p[i + 2] - p[i - 1] + p[j + 2] - p[j - 1]; const q = tx * tx + ty * ty + tz * tz || 1e-9;
  const x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2], d = (x * tx + y * ty + z * tz) / q; _pp[0] = x - tx * d; _pp[1] = y - ty * d; _pp[2] = z - tz * d; return hyp(_pp[0], _pp[1], _pp[2]);
}
/** 四元數 → 旋轉向量（最短路徑） */
function rotVec(q, out) { const g = q.w < 0 ? -1 : 1, l = hyp(q.x, q.y, q.z); return l < 1e-8 ? out.set(0, 0, 0) : out.set(q.x, q.y, q.z).multiplyScalar(g * 2 * Math.atan2(l, q.w * g) / l); }
function capDist(P, a, b, ra, rb) { const d = b.clone().sub(a), t = Math.min(1, Math.max(0, P.clone().sub(a).dot(d) / (d.lengthSq() || 1e-9))); return P.distanceTo(d.multiplyScalar(t).add(a)) - (ra + (rb - ra) * t); }
function quatFromMat(e, out) { const s = 1 / (hyp(e[0], e[1], e[2]) || 1), t = _m.elements; t[0] = e[0] * s; t[1] = e[1] * s; t[2] = e[2] * s; t[4] = e[4] * s; t[5] = e[5] * s; t[6] = e[6] * s; t[8] = e[8] * s; t[9] = e[9] * s; t[10] = e[10] * s; return out.setFromRotationMatrix(_m); }
