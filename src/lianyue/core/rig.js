import * as GX from '../gl/index.js';
import { JOINTS, bodyWeights } from './anatomy.js';
import { outlineMaterial } from './toon.js';
import { DETAIL, FINE } from './detail.js';
import { reduce, smoothNormals } from './simplify.js';
import { batchable, makeBatches } from './batch.js';

const V = (a) => (a.isVector3 ? a.clone() : new GX.Vector3(...a));
const mir = (a) => [-a[0], a[1], a[2]];

/** 薄紗深度預繪：只寫深度，讓同一塊紗只混合最靠近鏡頭的一層 */
const PRE = new GX.MeshDepthMaterial({ colorWrite: false, side: GX.DoubleSide, transparent: true }); PRE.name = 'sheer_prepass';
/** 薄紗若在頂點階段前移深度（hook.pre），深度預繪也要同樣前移，否則內層會被重複混合 */
const PRES = new Map(), preOf = (mat) => { const k = mat.userData.preShift; if (!k) return PRE; if (!PRES.has(k)) { const m = PRE.clone(); m.name = 'sheer_prepass_shift'; m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace(/\}\s*$/, `{ vec4 q2 = projectionMatrix * (pView + vec4(0., 0., ${k}, 0.)); gl_Position.z = q2.z / q2.w * gl_Position.w; }\n}`); }; m.customProgramCacheKey = () => 'pre' + k; PRES.set(k, m); } return PRES.get(k); };
/** 骨架：靜止姿勢所有骨骼「旋轉皆為零」（世界軸對齊），動畫直接寫 bone.rotation / quaternion 即可。 */
export class Rig {
  /** form：體格（core/form.js）；不給就是漣月 */
  constructor(form = null) {
    this.form = form;
    this.root = new GX.Group(); this.root.name = 'Fairy';
    this.bones = []; this.map = {}; this.rest = {}; this.chains = []; this.colliders = []; this.entries = []; this.meshes = {}; this.updaters = [];
    this.owned = {}; this.slot = 'body'; this.active = new Set(['body']); this.allChains = []; this.warp = null; const self = this; // slot：'body' | 'hair:<id>' | 'outfit:<id>'
    this.updaters.push = function (f) { f.slot = self.slot; return Array.prototype.push.call(this, f); }; this.lives = [];
    const J = form ? form.joints : JOINTS, b = (n, p, q) => this.bone(n, p, q);
    b('hips', null, J.hips); b('spine', 'hips', J.spine); b('chest', 'spine', J.chest); b('neck', 'chest', J.neck); b('head', 'neck', J.head);
    for (const [s, m] of [['L_', (a) => a], ['R_', mir]]) {
      b(s + 'shoulder', 'chest', m(J.L_shoulder)); b(s + 'upperArm', s + 'shoulder', m(J.L_upperArm)); b(s + 'forearm', s + 'upperArm', m(J.L_forearm)); b(s + 'hand', s + 'forearm', m(J.L_hand));
      b(s + 'thigh', 'hips', m(J.L_thigh)); b(s + 'calf', s + 'thigh', m(J.L_calf)); b(s + 'foot', s + 'calf', m(J.L_foot)); b(s + 'toe', s + 'foot', m(J.L_toe));
    }
    // 物理碰撞膠囊：a,b 為靜止世界座標，跟著 bone 走
    const cap = (bone, a, c, r) => this.colliders.push({ bone, a: V(a), b: V(c), r }); if (form) { form.colliders(cap); return; }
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
    this.bones.push(o); this.map[name] = o; o.userData.index = this.bones.length - 1; o.userData.slot = this.slot || 'body'; o.userData.grp = /^[LR]_upperArm$/.test(name) ? 'arm' : name === 'head' ? 'head' : (parent && this.map[parent].userData.grp) || 'body'; return o;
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
   *  opts: name, group(同材質合併；給不同字串可避免合併), outline(預設 true), cast, morphs:{名稱:Float32Array 位移(同頂點序)}, outlineScale(0..1 或 fn(p,i,uv)), solo(不併入批次), lod(精細度倍率：<1 較嚴、保留較多三角形；預設依部位與質感) , shade(AO, 數字或 fn(p,i,uv,n)) , color(hex 或 fn→[r,g,b] 線性) */
  add(geo, mat, opts = {}) {
    const n = geo.attributes.position.count, P = geo.attributes.position, U = geo.attributes.uv;
    if (!geo.index) geo.setIndex([...Array(n).keys()]);
    if (!geo.attributes.normal) geo.computeVertexNormals(); if (!U) geo.setAttribute('uv', new GX.BufferAttribute(new Float32Array(n * 2), 2));
    const uv = geo.attributes.uv, N = geo.attributes.normal, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    const f = opts.skin === 'body' ? (this.form ? this.form.anat.bodyWeights : bodyWeights) : typeof opts.skin === 'function' ? opts.skin : null, rigid = f ? null : opts.skin || 'hips';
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
    if (opts.attrs) for (const k in opts.attrs) g.setAttribute(k, opts.attrs[k]);
    if (opts.morphs) { g.morphAttributes.position = Object.entries(opts.morphs).map(([k, a]) => { const q = new GX.BufferAttribute(a, 3); q.name = k; return q; }); g.morphTargetsRelative = true; }
    g.setAttribute('aRest', P.clone());
    const e = { g, mat, slot: this.slot, sheer: !!mat.userData.sheer, name: opts.name || mat.name, group: opts.group || '', outline: opts.outline !== false && mat.userData.outlineWidth !== 0 && !(DETAIL.on && !DETAIL.trimLine && (/metal|jade/.test(mat.userData.kind) || /_inner$/.test(mat.name))), cast: opts.cast !== false, solo: !!(opts.solo || opts.morphs || opts.attrs), lod: opts.lod, part: this.currentPart || '', morphs: opts.morphs && Object.keys(opts.morphs), renderOrder: opts.renderOrder || 0 };
    this.entries.push(e); return e;
  }
  /** 依目前畫質簡化尚未成形的部位（背景執行緒）：每件得到近看、遠看（描邊共用）與投影三份索引，共用同一份頂點。之後才呼叫 finalize() */
  async reduce(pause = null) {
    if (!DETAIL.on) return; const at = this.bones.map((b) => this.rest[b.name]), jobs = []; let t = performance.now();
    for (const e of this.entries.filter((e) => !e.done && !e.lists && (!e.mat.transparent || e.sheer))) { const job = jobOf(e, at); if (this.form && e.part === 'head') job.face = job.N; /* 臉不可有翻面的碎三角 */ jobs.push(reduce(job).then((r) => { e.lists = r.lists; e.S = r.S; e.keep = r.keep; })); if (pause && performance.now() - t > 7) { await pause(); t = performance.now(); } }
    await Promise.all(jobs);
  }
  /** 把尚未成形的幾何做成網格；可多次呼叫（換裝時才建新部位）。新骨骼只會附加在後面，舊網格的骨索引不變。
   *  同一個 slot 的不透明部位合併繪製（core/batch.js）；投影（第 2 層）與倒影（第 3 層）用另一組輕的索引，描邊在第 1 層 */
  finalize() { for (const _ of this.steps()); return this.root; }
  /** finalize 的分段版：每次 next() 做一小步 */
  *steps() {
    this._skeleton(); yield; const slots = new Map(); for (const e of this.entries) if (!e.done) { e.done = true; trim(e); yield; if (!slots.has(e.slot)) slots.set(e.slot, []); slots.get(e.slot).push(e); }
    for (const [slot, es] of slots) {
      const merge = DETAIL.on ? es.filter((e) => !e.solo && !e.sheer && batchable(e.mat)) : [], B = merge.length > 1 ? yield* makeBatches(merge) : null, rest = join(B ? es.filter((e) => !merge.includes(e)) : es), res = (this.owned[slot] ||= { mats: new Set(), tex: new Set() });
      if (B) {
        B.tex.forEach((t) => res.tex.add(t)); for (const { mat, geo, low, order, names, parts } of B.groups) { res.mats.add(mat); const m = this._mesh(geo, mat, `${mat.name}@${slot}`, slot); m.renderOrder = order; m.receiveShadow = true; m.userData.part = parts.join(','); m.userData.names = names; const r = this._mesh(low, mat, m.name + '__mirror', slot); r.layers.set(3); r.userData.isProxy = true; this.meshes[m.name] = m; }
        if (B.line) { res.mats.add(B.line.mat); const o = this._mesh(B.line.geo, B.line.mat, `batch@${slot}__outline`, slot); o.layers.set(1); o.userData.isOutline = true; }
        this._lod = -1; if (B.cast) this._caster(B.cast, slot); if (this.warp && !this.warp.identity) this._warpGeo(B.groups[0].geo); for (const e of merge) e.g = e.lists = null; // 已併入，釋放暫存
      }
      yield; for (const e of rest) {
        yield; this._lod = -1; if (e.lists && !e.far) { e.far = 1; const [a, b] = e.lists; e.g.setIndex(index(join2(a, b), e.g.attributes.position.count)); e.g.userData.lod = [a.length, b.length]; }
        const g = e.g, name = this.meshes[e.name] ? `${e.name}@${e.slot}` : e.name, m = this._mesh(g, e.mat, name, slot), sub = (k) => { const L = e.lists?.[k]; if (!L) return g; const q = new GX.BufferGeometry(); Object.assign(q.attributes, g.attributes); q.morphAttributes = g.morphAttributes; q.morphTargetsRelative = true; q.setIndex(index(L, g.attributes.position.count)); q.userData = g.userData; return q; };
        m.receiveShadow = true; m.renderOrder = e.renderOrder; m.layers.enable(3); if (e.morphs) { m.updateMorphTargets(); m.morphTargetDictionary = Object.fromEntries(e.morphs.map((k, i) => [k, i])); } this.meshes[name] = m; m.userData.part = e.part;
        if (e.sheer) { const p = this._mesh(g, preOf(e.mat), name + '__pre', slot); p.renderOrder = e.renderOrder - 0.2; p.userData.isPre = true; m.userData.pre = p; }
        if (e.outline && !(e.sheer && DETAIL.on && !DETAIL.sheerLine)) { const o = this._mesh(g, outlineMaterial(e.mat), name + '__outline', slot); o.renderOrder = e.sheer ? e.renderOrder - 0.1 : 0; if (e.sheer) o.material.transparent = true; o.userData.isOutline = true; o.layers.set(1); if (e.morphs) { o.morphTargetInfluences = m.morphTargetInfluences; o.morphTargetDictionary = m.morphTargetDictionary; } m.userData.outline = o; }
        if (e.cast) this._caster(sub(2), slot, e.mat.side); if (this.warp && !this.warp.identity) this._warpGeo(g); e.lists = null;
      }
    }
  }
  _mesh(g, mat, name, slot) { const m = new GX.SkinnedMesh(g, mat); m.name = name; m.frustumCulled = false; m.bind(this.skeleton, EYE); m.userData.slot = slot; m.visible = this.active.has(slot); this.root.add(m); return m; }
  /** 只給投影用的網格：不帶表情、不畫進主畫面 */
  _caster(g, slot, side = GX.DoubleSide) { const m = this._mesh(g, CAST[side], `cast@${slot}`, slot); m.castShadow = true; m.layers.set(2); m.userData.isProxy = true; return m; }
  _skeleton() {
    const old = this.skeleton; if (old && old.bones.length === this.bones.length && old.bones.every((b, i) => b === this.bones[i])) return;
    this.skeleton = new GX.Skeleton(this.bones.slice(), this.bones.map((b) => new GX.Matrix4().makeTranslation(...this.rest[b.name].clone().negate().toArray()))); if (old) { this.root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton = this.skeleton; }); old.dispose(); }
  }
  /** 拆掉一個 slot：網格、材質、貼圖、骨骼、骨鏈、每幀後處理全部放掉。之後要再穿就重建 */
  release(slot, sc) {
    if (slot === 'body') return; const gone = this.root.children.filter((o) => o.userData.slot === slot), dead = new Set(this.entries.filter((e) => e.slot === slot).map((e) => e.mat)); this.entries = this.entries.filter((e) => e.slot !== slot); for (const e of this.entries) dead.delete(e.mat);
    for (const o of gone) { this.root.remove(o); o.geometry.dispose(); } for (const k in this.meshes) if (gone.includes(this.meshes[k])) delete this.meshes[k];
    const texOf = (m) => Object.values(m.uniforms || {}).flatMap((u) => u?.value).filter((t) => t?.isTexture), R = this.owned[slot]; if (R) { for (const m of R.mats) m.dispose(); for (const t of R.tex) t.dispose(); delete this.owned[slot]; }
    if (sc) { const keep = new Set([...sc.materials.values()].filter((m) => !dead.has(m)).flatMap(texOf)); for (const m of dead) { for (const t of texOf(m)) if (!keep.has(t)) t.dispose(); m.dispose(); sc.outlines.get(m)?.dispose(); sc.outlines.delete(m); if (sc.materials.get(m.name) === m) sc.materials.delete(m.name); } sc.listeners = sc.listeners.filter((f) => !(f.owner ? dead.has(f.owner) : f.slot === slot)); }
    const out = new Set(this.allChains.filter((c) => c.slot === slot).flatMap((c) => c.bones)); for (const b of this.bones) if (b.userData.slot === slot) out.add(b.name); this.allChains = this.allChains.filter((c) => c.slot !== slot); this.chains.splice(0, 1e9, ...this.chains.filter((c) => c.slot !== slot));
    for (let i = this.updaters.length - 1; i >= 0; i--) if (this.updaters[i].slot === slot) this.updaters.splice(i, 1); this.lives = this.lives.filter((l) => l.slot !== slot);
    if (!out.size) return; const map = new Uint16Array(this.bones.length); let n = 0; this.bones.forEach((b, i) => { map[i] = out.has(b.name) ? 0 : n++; }); // 留下的骨骼往前遞補，各網格的骨索引跟著改
    this.bones = this.bones.filter((b) => { if (!out.has(b.name)) return true; b.removeFromParent(); delete this.map[b.name]; delete this.rest[b.name]; if (this.rest0) delete this.rest0[b.name]; return false; }); this.bones.forEach((b, i) => { b.userData.index = i; });
    const seen = new Set(); this.root.traverse((o) => { const a = o.isSkinnedMesh && o.geometry.attributes.skinIndex; if (!a || seen.has(a)) return; seen.add(a); for (let i = 0; i < a.array.length; i++) a.array[i] = map[a.array[i]]; a.needsUpdate = true; }); for (const e of this.entries) if (!e.done) { const a = e.g.attributes.skinIndex.array; for (let i = 0; i < a.length; i++) a[i] = map[a[i]]; }
    this._skeleton();
  }
  /** 遠近兩種精細度：k = 0 近看、1 遠看。兩份索引排在同一個緩衝裡，只換畫哪一段 */
  lod(k) { if (this._lod === k) return; this._lod = k; this.root.traverse((o) => { if (o.geometry) pickLod(o.geometry, k); }); }
  /** 顯示哪些 slot；chains 只留下現用的（物理系統需在之後重建） */
  setActive(slots) {
    this.active = new Set(['body', ...slots]); this.root.traverse((o) => { if (o.userData.slot) o.visible = this.active.has(o.userData.slot); }); this.chains.length = 0; this.chains.push(...this.allChains.filter((c) => this.active.has(c.slot)));
  }
  runUpdaters(dt, env) { for (const f of this.updaters) if (this.active.has(f.slot)) f(dt, env); }

  /* ── 體型形變 ── */
  _grpWeights(g) { // 每頂點屬於 頭/臂/身 的權重
    if (g.userData.gw) return g.userData.gw; const si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, n = g.attributes.position.count, z = g.attributes.skinWeight.normalized ? 1 / 255 : 1, w = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const k = sw[i * 4 + j] * z; if (!k) continue; const q = this.bones[si[i * 4 + j]].userData.grp; if (q === 'head') w[i * 2] += k; else if (q === 'arm') w[i * 2 + 1] += k; } return (g.userData.gw = w);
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
    const seen = new Set(); this.root.traverse((o) => { const g = o.geometry; if (!o.isSkinnedMesh || !g.attributes.aRest || o.userData.isOutline || o.userData.isPre || o.userData.isProxy || seen.has(g.attributes.position)) return; seen.add(g.attributes.position); if (faceOnly && !g.userData.face) return; this._warpGeo(g, morphs); });
    if (!faceOnly) for (const L of this.lives) L.fn = L.make();
  }
  stats() { let v = 0, t = 0, d = 0; this.root.traverse((o) => { if (o.isMesh && o.visible && !o.userData.isProxy) { d++; if (!o.userData.isOutline && !o.userData.isPre) { v += o.geometry.attributes.position.count; t += (o.geometry.userData.lod?.[0] ?? o.geometry.index.count) / 3; } } }); return { verts: v, tris: t, draws: d, bones: this.bones.length }; }
}
const EYE = new GX.Matrix4(), CAST = [GX.FrontSide, GX.BackSide, GX.DoubleSide].map((side) => new GX.MeshDepthMaterial({ name: 'cast', side, colorWrite: false }));
const join2 = (a, b) => { const o = new Uint32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
/** 依 userData.lod = [近看索引數, 遠看索引數] 選要畫的那一段 */
export function pickLod(g, k) { const L = g.userData.lod; if (L) g.setDrawRange(k ? L[0] : 0, L[k]); }
const index = (L, n) => new GX.BufferAttribute(n < 65535 ? Uint16Array.from(L) : L, 1);
/** 不進批次但同材質、同設定的部位（左右袖的薄紗、兩眼）仍併成一個網格 */
function join(es) {
  const groups = new Map(), out = []; for (const e of es) { const k = e.morphs || e.g.attributes.aFace ? Symbol() : [e.mat.uuid, e.group, e.outline, e.cast, e.renderOrder].join('|'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
  for (const l of groups.values()) { if (l.length < 2) { out.push(l[0]); continue; } let b = 0; const lists = l[0].lists.map(() => []); for (const e of l) { e.lists.forEach((L, k) => { for (const v of L) lists[k].push(v + b); }); b += e.g.attributes.position.count; } const g = GX.mergeGeometries(l.map((e) => e.g)); out.push({ ...l[0], g, lists: lists.map((L) => Uint32Array.from(L)), part: [...new Set(l.map((e) => e.part))].join(',') }); for (const e of l) e.g = e.lists = null; } return out;
}
/** 套用簡化結果：只留用到的頂點，補上描邊法線 */
function trim(e) {
  const g = e.g, A = g.attributes, n = A.position.count, S = e.S || smoothNormals(A.position.array, g.index.array, A.normal.array); g.setAttribute('aSmooth', new GX.BufferAttribute(S, 3)); if (!e.lists) { const I = g.index.array; e.lists = [I, I, I]; return; }
  const K = e.keep, pick = (a) => { const z = a.itemSize, s = a.array, o = new s.constructor(K.length * z); for (let i = 0; i < K.length; i++) for (let k = 0; k < z; k++) o[i * z + k] = s[K[i] * z + k]; const r = new GX.BufferAttribute(o, z, a.normalized); r.name = a.name; return r; };
  for (const k in A) A[k] = pick(A[k]); if (g.morphAttributes.position) g.morphAttributes.position = g.morphAttributes.position.map(pick); g.setIndex(index(e.lists[0], K.length)); e.S = e.keep = null;
}
/** 一個部位的簡化工作：各種屬性的偏差都折合成公尺，與形狀誤差一起比 */
function jobOf(e, rest) {
  const g = e.g, A = g.attributes, P = A.position.array, I = g.index.array, n = P.length / 3, D = DETAIL, kind = e.mat.userData.kind, h = e.mat.userData.hook || {}, face = e.part === 'head', k = e.lod ?? FINE[e.name] ?? (face ? D.face : kind === 'skin' && e.part === 'arms' ? D.hand : kind === 'metal' || kind === 'jade' ? .6 : 1);
  const J = A.skinIndex.array, W = A.skinWeight.array, Q = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const w = W[i * 4 + j]; if (!w) continue; const p = rest[J[i * 4 + j]]; Q[i * 3] += p.x * w; Q[i * 3 + 1] += p.y * w; Q[i * 3 + 2] += p.z * w; }
  const flex = (() => { let c = 0; for (let i = 0; i < n; i++) if (W[i * 4] < .97) c++; return c > n * .1; })(), attrs = [{ a: A.normal.array, n: 3, s: 'n:' + D.nrm * (kind === 'metal' ? 1.5 : 1), to: 1 }, { a: Q, n: 3, s: D.skin }, { a: A.aShade.array, n: 1, s: 'n:' + D.sh, to: 1 }, { a: A.color.array, n: 3, s: 'n:' + D.col, to: 1 }, { a: A.aOutline.array, n: 1, s: 'n:.3', to: 1 }];
  if (e.mat.uniforms?.uMap.value || /vUv|uv\b/.test((h.shade || '') + (h.vmain || ''))) { const U = A.uv.array; let a3 = 0, a2 = 0; for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2], x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2], u = P[c * 3] - P[a * 3], v = P[c * 3 + 1] - P[a * 3 + 1], w = P[c * 3 + 2] - P[a * 3 + 2]; a3 += Math.sqrt((y * w - z * v) ** 2 + (z * u - x * w) ** 2 + (x * v - y * u) ** 2); a2 += Math.abs((U[b * 2] - U[a * 2]) * (U[c * 2 + 1] - U[a * 2 + 1]) - (U[c * 2] - U[a * 2]) * (U[b * 2 + 1] - U[a * 2 + 1])); } if (a2 > 1e-9) attrs.push({ a: U, n: 2, s: Math.sqrt(a3 / a2) * D.uv, to: 1 }); }
  if (kind === 'hair') attrs.push({ a: A.aTan.array, n: 3, s: 'n:.4', to: 1 }); if (A.aFace) attrs.push({ a: A.aFace.array, n: 1, s: 'n:.05', to: 1 });
  const M = g.morphAttributes.position; if (M) for (let q = 0; q < 3; q++) { const a = new Float32Array(n * 3); M.forEach((m, i) => { const s = (i * 7 + q * 3) % 5 < 2 ? -1 : 1, k = 1 + ((i + q) % 3) * .5; for (let v = 0; v < a.length; v++) a[v] += m.array[v] * s * k; }); attrs.push({ a, n: 3, s: .8 }); } // 表情位移：三種線性組合就足以代表全部
  const S = A.aShade.array, code = /vShade|uv\.x/.test(h.vmain || '') ? Int32Array.from(S, (v) => (v > .9966 ? Math.round(v * 1500) : 0)) : null, len = flex ? D.len * (kind === 'hair' ? 1.4 : 1) : 9;
  return { P, I: Uint32Array.from(I), N: A.normal.array, attrs, code, own: D.own, smooth: true, levels: [{ tol: D.tol * k, len, turn: D.turn }, { tol: D.far * Math.max(k, e.lod ? .15 : .4), k: D.farK, len: len * 1.7, turn: 0 }, { tol: D.low, len: len * 2.5, turn: 0 }] };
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
