import * as GX from '../gl/index.js';
import { mergeGeometries } from '../gl/index.js';
import { JOINTS, bodyWeights } from './anatomy.js';
import { outlineMaterial } from './toon.js';

const V = (a) => (a.isVector3 ? a.clone() : new GX.Vector3(...a));
const mir = (a) => [-a[0], a[1], a[2]];

/** 薄紗深度預繪：只寫深度，讓同一塊紗只混合最靠近鏡頭的一層 */
const PRE = new GX.MeshDepthMaterial({ colorWrite: false, side: GX.DoubleSide, transparent: true }); PRE.name = 'sheer_prepass';
/** 薄紗若在頂點階段前移深度（hook.pre），深度預繪也要同樣前移，否則內層會被重複混合 */
const PRES = new Map(), preOf = (mat) => { const k = mat.userData.preShift; if (!k) return PRE; if (!PRES.has(k)) { const m = PRE.clone(); m.name = 'sheer_prepass_shift'; m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace(/\}\s*$/, `{ vec4 q2 = projectionMatrix * (pView + vec4(0., 0., ${k}, 0.)); gl_Position.z = q2.z / q2.w * gl_Position.w; }\n}`); }; m.customProgramCacheKey = () => 'pre' + k; PRES.set(k, m); } return PRES.get(k); };
/** 骨架：靜止姿勢所有骨骼「旋轉皆為零」（世界軸對齊），動畫直接寫 bone.rotation / quaternion 即可。 */
export class Rig {
  constructor() {
    this.root = new GX.Group(); this.root.name = 'Fairy';
    this.bones = []; this.map = {}; this.rest = {}; this.chains = []; this.colliders = []; this.entries = []; this.meshes = {}; this.updaters = [];
    this.slot = 'body'; this.active = new Set(['body']); this.allChains = []; this.warp = null; const self = this; // slot：'body' | 'hair:<id>' | 'outfit:<id>'
    this.updaters.push = function (f) { f.slot = self.slot; return Array.prototype.push.call(this, f); }; this.lives = [];
    const J = JOINTS, b = (n, p, q) => this.bone(n, p, q);
    b('hips', null, J.hips); b('spine', 'hips', J.spine); b('chest', 'spine', J.chest); b('neck', 'chest', J.neck); b('head', 'neck', J.head);
    for (const [s, m] of [['L_', (a) => a], ['R_', mir]]) {
      b(s + 'shoulder', 'chest', m(J.L_shoulder)); b(s + 'upperArm', s + 'shoulder', m(J.L_upperArm)); b(s + 'forearm', s + 'upperArm', m(J.L_forearm)); b(s + 'hand', s + 'forearm', m(J.L_hand));
      b(s + 'thigh', 'hips', m(J.L_thigh)); b(s + 'calf', s + 'thigh', m(J.L_calf)); b(s + 'foot', s + 'calf', m(J.L_foot)); b(s + 'toe', s + 'foot', m(J.L_toe));
    }
    // 物理碰撞膠囊：a,b 為靜止世界座標，跟著 bone 走
    const cap = (bone, a, c, r) => this.colliders.push({ bone, a: V(a), b: V(c), r });
    cap('head', [0, 1.60, -0.012], [0, 1.54, 0.0], 0.088); cap('neck', [0, 1.38, -0.02], [0, 1.46, -0.01], 0.036);
    cap('chest', [-0.05, 1.30, -0.004], [0.05, 1.30, -0.004], 0.074); cap('chest', [-0.035, 1.23, 0.012], [0.035, 1.23, 0.012], 0.076); cap('spine', [-0.035, 1.12, 0.014], [0.035, 1.12, 0.014], 0.070);
    cap('hips', [-0.05, 0.94, 0], [0.05, 0.94, 0], 0.092);
    for (const [s, m] of [['L_', (a) => a], ['R_', mir]]) {
      cap(s + 'thigh', m([0.068, 0.87, 0.001]), m([0.070, 0.60, -0.008]), 0.064); cap(s + 'calf', m([0.069, 0.56, -0.012]), m([0.064, 0.14, -0.034]), 0.048);
      cap(s + 'upperArm', m([0.13, 1.338, -0.02]), m([0.335, 1.329, -0.02]), 0.034); cap(s + 'forearm', m([0.335, 1.329, -0.02]), m([0.50, 1.321, -0.018]), 0.030);
    }
  }
  bone(name, parent, world) {
    if (this.map[name]) throw new Error('duplicate bone ' + name);
    const o = new GX.Bone(); o.name = name; const w = V(world); this.rest[name] = w.clone();
    if (parent) { const p = this.map[parent]; if (!p) throw new Error('no parent ' + parent); o.position.copy(w).sub(this.rest[parent]); p.add(o); } else { o.position.copy(w); this.root.add(o); }
    this.bones.push(o); this.map[name] = o; o.userData.index = this.bones.length - 1; o.userData.grp = /^[LR]_upperArm$/.test(name) ? 'arm' : name === 'head' ? 'head' : (parent && this.map[parent].userData.grp) || 'body'; return o;
  }
  /** 建立一條飄動骨鏈。points = [p0..pn] 世界座標（n 段 → n 根骨，pn 是末端）。
   *  opts: {stiffness 0..1(回到靜止姿勢的傾向), damping 0..1, gravity(倍率), radius(碰撞半徑), lattice:'群組名', order:n(群組內左右次序), closed:bool, pin:n(前 n 根骨不動), wind(倍率)} */
  chain(name, parent, points, opts = {}) {
    const pts = points.map(V), bones = []; let p = parent;
    for (let i = 0; i < pts.length - 1; i++) { const n = `${name}_${i}`; this.bone(n, p, pts[i]); bones.push(n); p = n; }
    const c = { name, parent, bones, points: pts, stiffness: 0.12, damping: 0.12, gravity: 1, radius: 0.008, pin: 0, wind: 1, collide: true, slot: this.slot, ...opts }; this.chains.push(c); this.allChains.push(c); return c;
  }
  /** 需要讀取靜止尺寸的每幀後處理：make() 在建置時與每次體型改變後重新執行，回傳 (dt, env) => void */
  live(make) { const keep = {}, L = { make: () => make(keep), slot: this.slot, fn: make(keep) }; this.lives.push(L); const f = (dt, env) => L.fn?.(dt, env); this.updaters.push(f); }
  /** 加入幾何。opts.skin: '骨名' | 'body' | (p:[x,y,z], i, uv:[u,v]) => [[bone,w],...]
   *  opts: name, group(同材質合併；給不同字串可避免合併), outline(預設 true), cast, morphs:{名稱:Float32Array 位移(同頂點序)}, outlineScale(0..1 或 fn(p,i,uv)) , shade(AO, 數字或 fn(p,i,uv,n)) , color(hex 或 fn→[r,g,b] 線性) */
  add(geo, mat, opts = {}) {
    const n = geo.attributes.position.count, P = geo.attributes.position, U = geo.attributes.uv;
    if (!geo.index) geo.setIndex([...Array(n).keys()]);
    if (!geo.attributes.normal) geo.computeVertexNormals(); if (!U) geo.setAttribute('uv', new GX.BufferAttribute(new Float32Array(n * 2), 2));
    const uv = geo.attributes.uv, N = geo.attributes.normal, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    const f = opts.skin === 'body' ? bodyWeights : typeof opts.skin === 'function' ? opts.skin : null, rigid = f ? null : opts.skin || 'hips';
    const col = new Float32Array(n * 3), sh = new Float32Array(n), ol = new Float32Array(n); const cc = typeof opts.color === 'string' ? new GX.Color(opts.color) : null;
    for (let i = 0; i < n; i++) {
      const p = [P.getX(i), P.getY(i), P.getZ(i)], t = [uv.getX(i), uv.getY(i)]; const w = f ? f(p, i, t) : [[rigid, 1]];
      const top = w.slice().sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((a, b) => a + b[1], 0) || 1;
      top.forEach(([b, k], j) => { const B = this.map[b]; if (!B) throw new Error('unknown bone ' + b); si[i * 4 + j] = B.userData.index; sw[i * 4 + j] = k / s; });
      const c = typeof opts.color === 'function' ? opts.color(p, i, t) : cc ? [cc.r, cc.g, cc.b] : geo.attributes.color ? [geo.attributes.color.getX(i), geo.attributes.color.getY(i), geo.attributes.color.getZ(i)] : [1, 1, 1]; col.set(c, i * 3);
      sh[i] = typeof opts.shade === 'function' ? opts.shade(p, i, t, [N.getX(i), N.getY(i), N.getZ(i)]) : opts.shade ?? 1; ol[i] = typeof opts.outlineScale === 'function' ? opts.outlineScale(p, i, t) : opts.outlineScale ?? 1;
    }
    const g = new GX.BufferGeometry(); g.setIndex(geo.index.clone());
    g.setAttribute('position', P.clone()); g.setAttribute('normal', N.clone()); g.setAttribute('uv', uv.clone());
    g.setAttribute('color', new GX.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new GX.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new GX.BufferAttribute(sw, 4));
    g.setAttribute('aShade', new GX.BufferAttribute(sh, 1)); g.setAttribute('aOutline', new GX.BufferAttribute(ol, 1));
    g.setAttribute('aTan', geo.attributes.aTan ? geo.attributes.aTan.clone() : new GX.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('aSmooth', smoothNormals(g)); if (opts.attrs) for (const k in opts.attrs) g.setAttribute(k, opts.attrs[k]);
    if (opts.morphs) { g.morphAttributes.position = Object.entries(opts.morphs).map(([k, a]) => { const q = new GX.BufferAttribute(a, 3); q.name = k; return q; }); g.morphTargetsRelative = true; }
    g.setAttribute('aRest', P.clone());
    const e = { g, mat, slot: this.slot, sheer: !!mat.userData.sheer, name: opts.name || mat.name, group: opts.group || '', outline: opts.outline !== false && mat.userData.outlineWidth !== 0, cast: opts.cast !== false, solo: !!(opts.morphs || opts.attrs), part: this.currentPart || '', morphs: opts.morphs && Object.keys(opts.morphs), renderOrder: opts.renderOrder || 0 };
    this.entries.push(e); return e;
  }
  /** 把尚未成形的幾何做成網格；可多次呼叫（換裝時才建新部位）。新骨骼只會附加在後面，舊網格的骨索引不變 */
  finalize() {
    const inv = this.bones.map((b) => new GX.Matrix4().makeTranslation(...this.rest[b.name].clone().negate().toArray()));
    const old = this.skeleton; if (!old || old.bones.length !== this.bones.length) { this.skeleton = new GX.Skeleton(this.bones.slice(), inv); if (old) { this.root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton = this.skeleton; }); old.dispose(); } }
    const groups = new Map(), I = new GX.Matrix4();
    for (const e of this.entries) { if (e.done) continue; e.done = true; const k = e.solo ? Symbol() : [e.slot, e.mat.uuid, e.group, e.outline, e.cast, e.renderOrder].join('|'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
    for (const es of groups.values()) {
      const e = es[0], g = es.length > 1 ? mergeGeometries(es.map((q) => q.g)) : e.g; if (!g) throw new Error('merge failed ' + e.name); const name = this.meshes[e.name] ? `${e.name}@${e.slot}` : e.name, vis = this.active.has(e.slot);
      const mk = (mat, nm) => { const m = new GX.SkinnedMesh(g, mat); m.name = nm; m.frustumCulled = false; m.bind(this.skeleton, I); m.userData.slot = e.slot; m.visible = vis; this.root.add(m); return m; };
      const m = mk(e.mat, name); m.castShadow = e.cast; m.receiveShadow = true; m.renderOrder = e.renderOrder; if (e.morphs) { m.updateMorphTargets(); m.morphTargetDictionary = Object.fromEntries(e.morphs.map((k, i) => [k, i])); }
      this.meshes[name] = m; m.userData.part = [...new Set(es.map((q) => q.part))].join(',');
      if (e.sheer) { const p = mk(preOf(e.mat), name + '__pre'); p.renderOrder = e.renderOrder - 0.2; p.userData.isPre = true; m.userData.pre = p; }
      if (e.outline) { const o = mk(outlineMaterial(e.mat), name + '__outline'); o.renderOrder = e.sheer ? e.renderOrder - 0.1 : 0; if (e.sheer) o.material.transparent = true; o.userData.isOutline = true; if (e.morphs) { o.morphTargetInfluences = m.morphTargetInfluences; o.morphTargetDictionary = m.morphTargetDictionary; } m.userData.outline = o; }
      if (es.length > 1) for (const q of es) q.g = null; // 已併入，釋放暫存
      if (this.warp && !this.warp.identity) this._warpGeo(g);
    }
    return this.root;
  }
  /** 顯示哪些 slot；chains 只留下現用的（物理系統需在之後重建） */
  setActive(slots) {
    this.active = new Set(['body', ...slots]); this.root.traverse((o) => { if (o.userData.slot) o.visible = this.active.has(o.userData.slot); }); this.chains.length = 0; this.chains.push(...this.allChains.filter((c) => this.active.has(c.slot)));
  }
  runUpdaters(dt, env) { for (const f of this.updaters) if (this.active.has(f.slot)) f(dt, env); }

  /* ── 體型形變 ── */
  _grpWeights(g) { // 每頂點屬於 頭/臂/身 的權重
    if (g.userData.gw) return g.userData.gw; const si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, n = g.attributes.position.count, w = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const k = sw[i * 4 + j]; if (!k) continue; const q = this.bones[si[i * 4 + j]].userData.grp; if (q === 'head') w[i * 2] += k; else if (q === 'arm') w[i * 2 + 1] += k; } return (g.userData.gw = w);
  }
  _warpGeo(g, morphs = true) {
    const W = this.warp, R = g.attributes.aRest.array, P = g.attributes.position, A = P.array, gw = this._grpWeights(g), n = P.count, a = [0, 0, 0], b = [0, 0, 0];
    const at = (x, y, z, i) => { const h = gw[i * 2], m = gw[i * 2 + 1], r = 1 - h - m; b[0] = b[1] = b[2] = 0; for (const [f, w] of [[W.head, h], [W.arm, m], [W.body, r]]) { if (w < 1e-4) continue; f(x, y, z, a); b[0] += a[0] * w; b[1] += a[1] * w; b[2] += a[2] * w; } };
    for (let i = 0, j = 0; i < n; i++, j += 3) { at(R[j], R[j + 1], R[j + 2], i); A[j] = b[0]; A[j + 1] = b[1]; A[j + 2] = b[2]; } P.needsUpdate = true;
    const M = g.morphAttributes.position; if (M && morphs) { // 表情位移重新映射：W(p+d)-W(p)
      const M0 = (g.userData.morph0 ||= M.map((q) => q.array.slice())); M.forEach((q, k) => { const D = M0[k], O = q.array; for (let i = 0, j = 0; i < n; i++, j += 3) { if (!D[j] && !D[j + 1] && !D[j + 2]) continue; at(R[j] + D[j], R[j + 1] + D[j + 1], R[j + 2] + D[j + 2], i); O[j] = b[0] - A[j]; O[j + 1] = b[1] - A[j + 1]; O[j + 2] = b[2] - A[j + 2]; } }); g.dispose(); // morph 貼圖要重建
    }
    g.userData.onWarp?.(g, W);
  }
  /** 套用形變場（custom/shape.js 的 makeWarp）。faceOnly：只動頭部網格（拉五官時用，最快） */
  applyWarp(W, { faceOnly = false, morphs = true } = {}) {
    this.warp = W; const t = [0, 0, 0], v = (grp, p, out) => { W[grp](p.x, p.y, p.z, t); return out.set(...t); };
    if (!faceOnly) {
      this.rest0 ||= {}; for (const b of this.bones) { const n = b.name; this.rest0[n] ||= this.rest[n].clone(); v(b.userData.grp, this.rest0[n], this.rest[n]); }
      for (const b of this.bones) { const p = b.parent?.isBone ? this.rest[b.parent.name] : null; b.position.copy(this.rest[b.name]); if (p) b.position.sub(p); }
      for (const c of this.allChains) { c.points0 ||= c.points.map((p) => p.clone()); const G = this.map[c.bones[0]].userData.grp; c.points.forEach((p, i) => v(G, c.points0[i], p)); }
      for (const c of this.colliders) { c.a0 ||= c.a.clone(); c.b0 ||= c.b.clone(); c.r0 ??= c.r; const G = this.map[c.bone].userData.grp; v(G, c.a0, c.a); v(G, c.b0, c.b); const e = c.a0.clone(); e.z += c.r0; const f = v(G, e, new GX.Vector3()); c.r = f.distanceTo(c.a); }
      this.skeleton.boneInverses.forEach((m, i) => m.makeTranslation(...this.rest[this.bones[i].name].clone().negate().toArray()));
    }
    const seen = new Set(); this.root.traverse((o) => { const g = o.geometry; if (!o.isSkinnedMesh || o.userData.isOutline || o.userData.isPre || seen.has(g) || !g.attributes.aRest) return; seen.add(g); if (faceOnly && !g.userData.face) return; this._warpGeo(g, morphs); });
    if (!faceOnly) for (const L of this.lives) L.fn = L.make();
  }
  stats() { let v = 0, t = 0, d = 0; this.root.traverse((o) => { if (o.isMesh && o.visible && !o.userData.isWire) { d++; if (!o.userData.isOutline && !o.userData.isPre) { v += o.geometry.attributes.position.count; t += o.geometry.index.count / 3; } } }); return { verts: v, tris: t, draws: d, bones: this.bones.length }; }
}
function smoothNormals(g) {
  const P = g.attributes.position, I = g.index, n = P.count, acc = new Map(), key = (i) => `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`, K = Array.from({ length: n }, (_, i) => key(i));
  const a = new GX.Vector3(), b = new GX.Vector3(), c = new GX.Vector3(), e1 = new GX.Vector3(), e2 = new GX.Vector3();
  for (let i = 0; i < I.count; i += 3) {
    const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; a.fromBufferAttribute(P, t[0]); b.fromBufferAttribute(P, t[1]); c.fromBufferAttribute(P, t[2]); const q = [a, b, c]; const fn = e1.subVectors(b, a).cross(e2.subVectors(c, a)).clone().normalize(); if (!(fn.lengthSq() > 0)) continue;
    for (let j = 0; j < 3; j++) { e1.subVectors(q[(j + 1) % 3], q[j]).normalize(); e2.subVectors(q[(j + 2) % 3], q[j]).normalize(); const an = Math.acos(Math.max(-1, Math.min(1, e1.dot(e2)))); const k = K[t[j]]; if (!acc.has(k)) acc.set(k, new GX.Vector3()); acc.get(k).addScaledVector(fn, an || 0); }
  }
  const out = new Float32Array(n * 3), N = g.attributes.normal; for (let i = 0; i < n; i++) { const v = acc.get(K[i]); if (v && v.lengthSq() > 1e-8) { a.copy(v).normalize(); } else a.fromBufferAttribute(N, i); out.set([a.x, a.y, a.z], i * 3); }
  return new GX.BufferAttribute(out, 3);
}
/** 以 uv.y（或 fn）沿單鏈蒙皮：v=0 在根、v=1 在末端 */
export const skinChain = (chain, tOf = (p, i, uv) => uv[1]) => (p, i, uv) => chainW(chain, tOf(p, i, uv)).map(([b, w]) => [b, w]);
export function chainW(chain, t) { const n = chain.bones.length, s = Math.min(Math.max(t, 0), 1) * n - 0.5, i = Math.floor(s), f = s - i, w = f * f * (3 - 2 * f); const a = chain.bones[Math.min(n - 1, Math.max(0, i))], b = chain.bones[Math.min(n - 1, Math.max(0, i + 1))]; return a === b ? [[a, 1]] : [[a, 1 - w], [b, w]]; }
/** 多鏈布料蒙皮：uOf→0..1 對應 chains[0..m-1]（closed 時環繞），tOf→0..1 沿鏈；anchor(t)→把根部混回 'body' 骨的比例可自行包裝 */
export const skinLattice = (chains, uOf = (p, i, uv) => uv[0], tOf = (p, i, uv) => uv[1], closed = false) => (p, i, uv) => {
  const m = chains.length, x = closed ? (((uOf(p, i, uv) % 1) + 1) % 1) * m : Math.min(Math.max(uOf(p, i, uv), 0), 1) * (m - 1), a = Math.floor(x), f = x - a, A = chains[a % m], B = chains[closed ? (a + 1) % m : Math.min(m - 1, a + 1)], t = tOf(p, i, uv), o = {};
  for (const [b, w] of chainW(A, t)) o[b] = (o[b] || 0) + w * (1 - f); for (const [b, w] of chainW(B, t)) o[b] = (o[b] || 0) + w * f; return Object.entries(o);
};
/** 混合兩組權重：k=0 全 A、k=1 全 B */
export const mixW = (A, B, k) => { const o = {}; for (const [b, w] of A) o[b] = (o[b] || 0) + w * (1 - k); for (const [b, w] of B) o[b] = (o[b] || 0) + w * k; return Object.entries(o).filter((e) => e[1] > 1e-4); };
