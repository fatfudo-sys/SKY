// 幾何：頂點緩衝、基本體、曲線、2D 形狀擠出、合併與焊接。
// 兵器與服裝的造型、UV、描邊權重都依賴頂點順序，所以各基本體的格點順序是約定的一部分，改動前請跑 tools/glparity-geo.mjs。
import { Vector2, Vector3, Matrix4, Box3, Sphere } from './math.js';
const PI = Math.PI, TAU = PI * 2;

/* ══ 頂點緩衝 ══ */
let nextId = 1;
export class BufferAttribute {
  constructor(array, itemSize, normalized = false) {
    if (Array.isArray(array)) throw new TypeError('BufferAttribute 需要 TypedArray');
    this.isBufferAttribute = true; this.name = ''; this.array = array; this.itemSize = itemSize; this.normalized = normalized; this.version = 0;
  }
  get count() { return this.array.length / this.itemSize; }
  /** 內容改過就設成 true；渲染器比對 version 決定要不要重新上傳 */
  set needsUpdate(on) { if (on) this.version++; }
  getX(i) { return this.array[i * this.itemSize]; } getY(i) { return this.array[i * this.itemSize + 1]; }
  getZ(i) { return this.array[i * this.itemSize + 2]; } getW(i) { return this.array[i * this.itemSize + 3]; }
  setX(i, x) { this.array[i * this.itemSize] = x; return this; } setY(i, y) { this.array[i * this.itemSize + 1] = y; return this; }
  setZ(i, z) { this.array[i * this.itemSize + 2] = z; return this; }
  setXY(i, x, y) { i *= this.itemSize; this.array[i] = x; this.array[i + 1] = y; return this; }
  setXYZ(i, x, y, z) { i *= this.itemSize; const a = this.array; a[i] = x; a[i + 1] = y; a[i + 2] = z; return this; }
  /** 仿射變換（只用到 3×4 部分；專案的幾何變換沒有透視） */
  applyMatrix4(m) { affine(this.array, this.itemSize, m.elements); return this; }
  clone() { const a = new BufferAttribute(this.array.slice(), this.itemSize, this.normalized); a.name = this.name; return a; }
}
export class Float32BufferAttribute extends BufferAttribute { constructor(array, itemSize, normalized) { super(new Float32Array(array), itemSize, normalized); } }

function affine(a, n, e) { for (let i = 0; i < a.length; i += n) { const x = a[i], y = a[i + 1], z = a[i + 2]; a[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; a[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; a[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } }
/** 法線用餘因子矩陣（＝行列式×反轉置）變換：非等比縮放仍垂直於面；鏡射時補回行列式的正負號 */
function turnNormals(a, n, e) {
  const c = [e[5] * e[10] - e[6] * e[9], e[2] * e[9] - e[1] * e[10], e[1] * e[6] - e[2] * e[5], e[6] * e[8] - e[4] * e[10], e[0] * e[10] - e[2] * e[8], e[2] * e[4] - e[0] * e[6], e[4] * e[9] - e[5] * e[8], e[1] * e[8] - e[0] * e[9], e[0] * e[5] - e[1] * e[4]];
  const s = e[0] * c[0] + e[4] * c[1] + e[8] * c[2] < 0 ? -1 : 1;
  for (let i = 0; i < a.length; i += n) { const x = a[i], y = a[i + 1], z = a[i + 2], p = c[0] * x + c[1] * y + c[2] * z, q = c[3] * x + c[4] * y + c[5] * z, r = c[6] * x + c[7] * y + c[8] * z, l = s * Math.sqrt(p * p + q * q + r * r) || 1; a[i] = p / l; a[i + 1] = q / l; a[i + 2] = r / l; }
}
/** 逐頂點把長度化為 1；零向量保持零 */
function unitize(a) { for (let i = 0; i < a.length; i += 3) { const l = Math.sqrt(a[i] * a[i] + a[i + 1] * a[i + 1] + a[i + 2] * a[i + 2]) || 1; a[i] /= l; a[i + 1] /= l; a[i + 2] /= l; } }
/** 依編號清單取出頂點，組成新的緩衝 */
function gather(attr, ids) { const n = attr.itemSize, src = attr.array, out = new src.constructor(ids.length * n); for (let i = 0, o = 0; i < ids.length; i++) for (let k = 0, s = ids[i] * n; k < n; k++) out[o++] = src[s + k]; const r = new BufferAttribute(out, n, attr.normalized); r.name = attr.name; return r; }
const mapAll = (dict, f) => Object.fromEntries(Object.entries(dict).map(([k, v]) => [k, f(v, k)]));

export class BufferGeometry {
  constructor() {
    this.isBufferGeometry = true; this.id = nextId++; this.name = ''; this.index = null; this.attributes = {}; this.morphAttributes = {}; this.morphTargetsRelative = false;
    this.boundingBox = null; this.boundingSphere = null; this.drawRange = { start: 0, count: Infinity }; this.userData = {}; this._listeners = new Map();
  }
  /** 陣列會自動選位元寬度；65535 保留給圖元重啟，所以到 65534 為止才用 16 位元 */
  setIndex(ix) { this.index = Array.isArray(ix) ? new BufferAttribute(ix.some((v) => v >= 65535) ? new Uint32Array(ix) : new Uint16Array(ix), 1) : ix; return this; }
  setAttribute(k, a) { this.attributes[k] = a; return this; }
  deleteAttribute(k) { delete this.attributes[k]; return this; }
  setDrawRange(start, count) { this.drawRange.start = start; this.drawRange.count = count; }

  /* ── 變換：直接改頂點，回傳自己以便串接 ── */
  applyMatrix4(m) { return this._transform(m.elements); }
  _transform(e) {
    const { position: P, normal: N } = this.attributes; if (P) { affine(P.array, P.itemSize, e); P.needsUpdate = true; } if (N) { turnNormals(N.array, N.itemSize, e); N.needsUpdate = true; }
    if (this.boundingBox) this.computeBoundingBox(); if (this.boundingSphere) this.computeBoundingSphere(); return this;
  }
  translate(x, y, z) { return this._transform([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
  scale(x, y, z) { return this._transform([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]); }
  rotateX(a) { const c = Math.cos(a), s = Math.sin(a); return this._transform([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  applyQuaternion(q) { return this._transform(new Matrix4().makeRotationFromQuaternion(q).elements); }

  /** 有索引：以面積加權平均成平滑法線；無索引：每個三角形各自的面法線 */
  computeVertexNormals() {
    const P = this.attributes.position.array, ix = this.index?.array, n = ix ? ix.length : P.length / 3, N = new Float32Array(P.length);
    for (let i = 0; i + 2 < n; i += 3) {
      const a = (ix ? ix[i] : i) * 3, b = (ix ? ix[i + 1] : i + 1) * 3, c = (ix ? ix[i + 2] : i + 2) * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; // 外積長度＝兩倍面積，直接相加就是面積加權
      for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; }
    }
    unitize(N); const old = this.attributes.normal; if (old && old.array.length === N.length) { old.array.set(N); old.needsUpdate = true; } else this.setAttribute('normal', new BufferAttribute(N, 3)); return this;
  }
  /** 拆開共用頂點，每個三角形各有三個頂點 */
  toNonIndexed() {
    if (!this.index) return this; const ids = this.index.array, g = new BufferGeometry(); g.attributes = mapAll(this.attributes, (a) => gather(a, ids));
    g.morphAttributes = mapAll(this.morphAttributes, (l) => l.map((a) => gather(a, ids))); g.morphTargetsRelative = this.morphTargetsRelative; return g;
  }

  /** 範圍含形變目標，避免表情或擺動時被誤裁 */
  computeBoundingBox() {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], span = (a, L, H) => { const v = a.array, n = a.itemSize; for (let i = 0; i < v.length; i += n) for (let k = 0; k < 3; k++) { const x = v[i + k]; if (x < L[k]) L[k] = x; if (x > H[k]) H[k] = x; } };
    span(this.attributes.position, lo, hi); const L0 = lo.slice(), H0 = hi.slice();
    for (const m of this.morphAttributes.position || []) { const L = [Infinity, Infinity, Infinity], H = [-Infinity, -Infinity, -Infinity]; span(m, L, H); for (let k = 0; k < 3; k++) { const r = this.morphTargetsRelative; lo[k] = Math.min(lo[k], r ? L0[k] + L[k] : L[k]); hi[k] = Math.max(hi[k], r ? H0[k] + H[k] : H[k]); } }
    this.boundingBox = new Box3(new Vector3(...lo), new Vector3(...hi));
  }
  /** 球心取包圍盒中心，半徑取最遠頂點 */
  computeBoundingSphere() {
    const box = this.boundingBox; this.computeBoundingBox(); const { min, max } = this.boundingBox; this.boundingBox = box; const c = new Vector3((min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2), P = this.attributes.position; let r = 0;
    for (const m of [null, ...(this.morphAttributes.position || [])]) { const rel = m && this.morphTargetsRelative; for (let i = 0; i < P.count; i++) { const q = m || P, ex = rel ? P : null, x = q.getX(i) + (ex ? ex.getX(i) : 0) - c.x, y = q.getY(i) + (ex ? ex.getY(i) : 0) - c.y, z = q.getZ(i) + (ex ? ex.getZ(i) : 0) - c.z; r = Math.max(r, x * x + y * y + z * z); } }
    this.boundingSphere = new Sphere(c, Math.sqrt(r));
  }

  /** 緩衝各自複製，可放心修改；userData 仍共用同一個物件 */
  clone() {
    const g = new BufferGeometry(); g.name = this.name; g.index = this.index && this.index.clone(); g.attributes = mapAll(this.attributes, (a) => a.clone()); g.morphAttributes = mapAll(this.morphAttributes, (l) => l.map((a) => a.clone())); g.morphTargetsRelative = this.morphTargetsRelative;
    g.boundingBox = this.boundingBox && this.boundingBox.clone(); g.boundingSphere = this.boundingSphere && this.boundingSphere.clone(); Object.assign(g.drawRange, this.drawRange); g.userData = this.userData; return g;
  }

  /* ── 事件：渲染器藉 'dispose' 釋放 GPU 緩衝 ── */
  addEventListener(type, fn) { if (!this._listeners.has(type)) this._listeners.set(type, new Set()); this._listeners.get(type).add(fn); }
  hasEventListener(type, fn) { return !!this._listeners.get(type)?.has(fn); }
  removeEventListener(type, fn) { this._listeners.get(type)?.delete(fn); }
  dispatchEvent(e) { for (const fn of [...(this._listeners.get(e.type) || [])]) fn.call(this, { ...e, target: this }); }
  dispose() { this.dispatchEvent({ type: 'dispose' }); }
}

/* ══ 基本體 ══ */
/** 參數曲面的收集器。quad(a,b,c,d) 逆時針：b、c 在同一側，對角線固定為 b–d */
class Sheet {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  get size() { return this.p.length / 3; }
  vert(x, y, z, nx, ny, nz, u, v) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.t.push(u, v); }
  quad(a, b, c, d, first = true, second = true) { if (first) this.i.push(a, b, d); if (second) this.i.push(b, c, d); }
  into(g, order = ['position', 'normal', 'uv']) { const src = { position: [this.p, 3], normal: [this.n, 3], uv: [this.t, 2] }; for (const k of order) g.setAttribute(k, new Float32BufferAttribute(...src[k])); if (this.i.length) g.setIndex(this.i); return g; }
}

export class PlaneGeometry extends BufferGeometry {
  constructor(w = 1, h = 1) { super(); const s = new Sheet(); for (const y of [1, 0]) for (const x of [0, 1]) s.vert((x - .5) * w, (y - .5) * h, 0, 0, 0, 1, x, y); s.quad(0, 2, 3, 1); s.into(this); }
}

/** 圓盤（朝 +Z）：0 號是圓心，外圈首尾重複一點 */
export class CircleGeometry extends BufferGeometry {
  constructor(r = 1, seg = 32) {
    super(); const s = new Sheet(); s.vert(0, 0, 0, 0, 0, 1, .5, .5);
    for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, c = Math.cos(a), d = Math.sin(a); s.vert(r * c, r * d, 0, 0, 0, 1, c / 2 + .5, d / 2 + .5); if (i) s.i.push(i, i + 1, 0); }
    s.into(this);
  }
}

/** 經緯球，極軸 +Y。極點每個經度各一份，UV 取該格中央，貼圖才不會在極區扭成一邊 */
export class SphereGeometry extends BufferGeometry {
  constructor(r = 1, nu = 32, nv = 16, phi0 = 0, phiL = TAU, th0 = 0, thL = PI) {
    super(); nu = Math.max(3, Math.floor(nu)); nv = Math.max(2, Math.floor(nv)); const s = new Sheet(), W = nu + 1, end = Math.min(th0 + thL, PI), north = th0 === 0, south = end === PI;
    for (let j = 0; j <= nv; j++) {
      const v = j / nv, th = th0 + v * thL, y = Math.cos(th), q = Math.sin(th), off = j === 0 && north ? .5 / nu : j === nv && south ? -.5 / nu : 0;
      for (let i = 0; i <= nu; i++) { const u = i / nu, f = phi0 + u * phiL, x = -Math.cos(f) * q, z = Math.sin(f) * q, l = Math.sqrt(x * x + y * y + z * z) || 1; s.vert(r * x, r * y, r * z, x / l, y / l, z / l, u + off, 1 - v); }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = j * W + i; s.quad(o + 1, o, o + W, o + W + 1, j > 0 || !north, j < nv - 1 || !south); }
    s.into(this);
  }
}

/** 圓柱／圓台，軸為 Y、起點在 +Z。半徑為 0 的一端不產生退化三角形，也不加蓋 */
export class CylinderGeometry extends BufferGeometry {
  constructor(r1 = 1, r0 = 1, h = 1, seg = 32, rows = 1, open = false) {
    super(); const s = new Sheet(), W = seg + 1, slope = (r0 - r1) / h, nl = Math.hypot(1, slope), at = (i) => { const a = i / seg * TAU; return [Math.sin(a), Math.cos(a)]; };
    for (let j = 0; j <= rows; j++) { const v = j / rows, r = r1 + (r0 - r1) * v; for (let i = 0; i <= seg; i++) { const [x, z] = at(i); s.vert(r * x, h * (.5 - v), r * z, x / nl, slope / nl, z / nl, i / seg, 1 - v); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < rows; j++) { const o = j * W + i; s.quad(o, o + W, o + W + 1, o + 1, r1 > 0 || j > 0, r0 > 0 || j < rows - 1); }
    if (!open) for (const [r, d] of [[r1, 1], [r0, -1]]) if (r > 0) { // 圓心每一片各一份
      const c = s.size, e = c + seg; for (let i = 0; i < seg; i++) s.vert(0, d * h / 2, 0, 0, d, 0, .5, .5);
      for (let i = 0; i <= seg; i++) { const [x, z] = at(i); s.vert(r * x, d * h / 2, r * z, 0, d, 0, z / 2 + .5, d * x / 2 + .5); }
      for (let i = 0; i < seg; i++) d > 0 ? s.i.push(e + i, e + i + 1, c + i) : s.i.push(e + i + 1, e + i, c + i);
    }
    s.into(this);
  }
}
export class ConeGeometry extends CylinderGeometry { constructor(r = 1, h = 1, seg = 32) { super(0, r, h, seg); } }

/** 圓環，躺在 XY 平面。外層走截面（rad 段），內層走環向（tub 段） */
export class TorusGeometry extends BufferGeometry {
  constructor(R = 1, r = .4, rad = 12, tub = 48) {
    super(); const s = new Sheet(), W = tub + 1; rad = Math.floor(rad); tub = Math.floor(tub);
    for (let j = 0; j <= rad; j++) { const b = j / rad * TAU, cb = Math.cos(b), sb = Math.sin(b); for (let i = 0; i <= tub; i++) { const a = i / tub * TAU, ca = Math.cos(a), sa = Math.sin(a); s.vert((R + r * cb) * ca, (R + r * cb) * sa, r * sb, cb * ca, cb * sa, sb, i / tub, j / rad); } }
    for (let j = 1; j <= rad; j++) for (let i = 1; i <= tub; i++) { const o = j * W + i; s.quad(o - 1, o - W - 1, o - W, o); }
    s.into(this);
  }
}

/** 旋轉體：pts 為 [半徑, 高度] 的 Vector2 */
export class LatheGeometry extends BufferGeometry {
  constructor(pts, seg = 12, phi0 = 0, phiL = TAU) {
    super(); seg = Math.floor(seg); phiL = Math.min(Math.max(phiL, 0), TAU); const s = new Sheet(), W = pts.length, last = W - 1;
    // 剖面法線＝前後兩點連線轉 90°（端點只有一側）
    const nrm = pts.map((_, i) => { const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, last)], x = b.y - a.y, y = a.x - b.x, l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    for (let i = 0; i <= seg; i++) { const a = phi0 + i / seg * phiL, S = Math.sin(a), C = Math.cos(a); pts.forEach((p, j) => { const [x, y] = nrm[j]; s.vert(p.x * S, p.y, p.x * C, x * S, y, x * C, i / seg, j / last); }); }
    for (let i = 0; i < seg; i++) for (let j = 0; j < last; j++) { const o = i * W + j; s.i.push(o, o + W, o + 1, o + W + 1, o + 1, o + W); }
    s.into(this, ['position', 'uv', 'normal']);
  }
}

/* ── 正多面體 ── */
/** 每個面細分 detail 次後投到球面；不細分時為平面法線，細分時為球面法線 */
function solid(geo, faces, r, detail) {
  const n = detail + 1, s = new Sheet();
  for (const [A, B, C] of faces) {
    const at = (a, b) => { const c = n - a - b, q = [0, 1, 2].map((k) => (A[k] * a + B[k] * b + C[k] * c) / n), l = Math.hypot(...q); return q.map((x) => x / l); };
    const tri = (...q) => { const long = spread(q); q.forEach((p, i) => s.vert(p[0] * r, p[1] * r, p[2] * r, ...p, long[i], Math.atan2(p[1], Math.hypot(p[0], p[2])) / PI + .5)); };
    for (let b = 0; b < n; b++) for (let a = 1; a <= n - b; a++) { tri(at(a, b), at(a - 1, b + 1), at(a - 1, b)); if (a < n - b) tri(at(a, b), at(a, b + 1), at(a - 1, b + 1)); }
  }
  s.into(geo); if (!detail) geo.computeVertexNormals();
}
/** 一個三角形三個頂點的經度 u。以面心的經度為基準，各頂點取離它最近的那一圈，跨過接縫的面就不會把整張貼圖擠在一格；最後整面平移到 u ≥ 0。極點沒有經度，直接用面心的 */
function spread(q) {
  const lon = (x, z) => Math.atan2(z, -x) / TAU + .5, mid = lon(q[0][0] + q[1][0] + q[2][0], q[0][2] + q[1][2] + q[2][2]);
  const u = q.map(([x, , z]) => { if (Math.hypot(x, z) < 1e-9) return mid; const d = lon(x, z) - mid; return mid + d - Math.round(d); }), low = Math.min(...u); return low < -1e-9 ? u.map((x) => x + 1) : u;
}
/** 逆時針（由外往內看）排好一個面 */
const outward = (a, b, c) => { const [u, v] = [b, c].map((q) => q.map((x, k) => x - a[k])); return a[0] * (u[1] * v[2] - u[2] * v[1]) + a[1] * (u[2] * v[0] - u[0] * v[2]) + a[2] * (u[0] * v[1] - u[1] * v[0]) > 0 ? [a, b, c] : [a, c, b]; };
const SIGNS = [1, -1], cyc = (x, y, z) => [[x, y, z], [z, x, y], [y, z, x]];
/** 八個卦限各一面 */
const OCTA = SIGNS.flatMap((x) => SIGNS.flatMap((y) => SIGNS.map((z) => outward([x, 0, 0], [0, y, 0], [0, 0, z]))));
/** 正二十面體：頂點是三片互相垂直的黃金矩形 (0, ±1, ±φ) 與其輪換，稜長 2；兩兩相距 2 的三點就是一個面 */
const ICOSA = (() => {
  const phi = (1 + Math.sqrt(5)) / 2, V = SIGNS.flatMap((a) => SIGNS.flatMap((b) => cyc(0, a, b * phi))), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 2.1, F = [];
  V.forEach((a, i) => V.forEach((b, j) => { if (j > i && near(a, b)) V.forEach((c, k) => { if (k > j && near(a, c) && near(b, c)) F.push(outward(a, b, c)); }); })); return F;
})();
export class OctahedronGeometry extends BufferGeometry { constructor(r = 1, detail = 0) { super(); solid(this, OCTA, r, detail); } }
export class IcosahedronGeometry extends BufferGeometry { constructor(r = 1, detail = 0) { super(); solid(this, ICOSA, r, detail); } }

/* ══ 曲線 ══ */
const _ga = new Vector3(), _gd = new Vector3(), _tan = new Vector3();
/** 向心 Catmull-Rom：節點間距取弦長的平方根，尖角與疏密不均時不會打結。closed 時首尾相接 */
export class CatmullRomCurve3 {
  constructor(points = [], closed = false, type = 'centripetal') { if (type !== 'centripetal') throw new Error('只支援 centripetal：' + type); this.points = points; this.closed = closed; this.arcLengthDivisions = 200; this._arc = null; }
  /** 以 Barry–Goldman 金字塔（六次線性內插）求值：a、b、c、d 為連續四個控制點，曲線走 b→c，節點 b 在 0、c 在 h。
   *  六次內插先在純量上合成四點的權重，三軸共用。tangent 給向量時一併寫入導數 */
  _eval(t, out, tangent) {
    const P = this.points, n = P.length, loop = this.closed, spans = loop ? n : n - 1, f = t * spans, i = loop ? Math.floor(f) : Math.max(0, Math.min(Math.floor(f), spans - 1)), at = (k) => P[((k % n) + n) % n], knot = (p, q) => Math.sqrt(p.distanceTo(q));
    const b = at(i), c = at(i + 1), h = knot(b, c); let a = loop || i > 0 ? at(i - 1) : null, d = loop || i + 2 < n ? at(i + 2) : null;
    if (h === 0) { out?.copy(b); tangent?.subVectors(d || c, a || b); return; } // b、c 重合：這一段沒有長度
    let g0 = a ? knot(a, b) : 0, g3 = d ? knot(c, d) : 0; const tiny = h * 1e-3; // 曲線盡頭、或鄰點與端點重合：以端點為中心把這一段鏡射出去當鄰點
    if (g0 < tiny) { a = _ga.copy(b).multiplyScalar(2).sub(c); g0 = h; } if (g3 < tiny) { d = _gd.copy(c).multiplyScalar(2).sub(b); g3 = h; }
    const s = f - i, u = s * h, ab = 1 + u / g0, cd = (u - h) / g3, ac = (u + g0) / (h + g0), bd = u / (h + g3); // 各次內插的比例；b–c 之間的比例就是 s
    const l = (1 - s) * (1 - ac), r = s * bd, m = 1 - l - r; // 第一層三條弦 ab、bc、cd 各佔多少
    if (out) { const wa = l * (1 - ab), wb = l * ab + m * (1 - s), wc = m * s + r * (1 - cd), wd = r * cd; out.set(a.x * wa + b.x * wb + c.x * wc + d.x * wd, a.y * wa + b.y * wb + c.y * wc + d.y * wd, a.z * wa + b.z * wb + c.z * wc + d.z * wd); }
    if (tangent) { // 同一個金字塔對 u 微分
      const dl = -(1 - ac) / h - (1 - s) / (h + g0), dr = bd / h + s / (h + g3), dm = -dl - dr, wa = dl * (1 - ab) - l / g0, wb = dl * ab + l / g0 + dm * (1 - s) - m / h, wc = dm * s + m / h + dr * (1 - cd) - r / g3, wd = dr * cd + r / g3;
      tangent.set(a.x * wa + b.x * wb + c.x * wc + d.x * wd, a.y * wa + b.y * wb + c.y * wc + d.y * wd, a.z * wa + b.z * wb + c.z * wc + d.z * wd);
    }
  }
  getPoint(t, out = new Vector3()) { this._eval(t, out, null); return out; }
  /** 累積弧長表；段數改變時重建 */
  _lengths() {
    const n = this.arcLengthDivisions; if (this._arc?.length === n + 1) return this._arc; const L = new Float64Array(n + 1); let a = this.getPoint(0), b = new Vector3();
    for (let i = 1; i <= n; i++) { this._eval(i / n, b, null); L[i] = L[i - 1] + b.distanceTo(a); [a, b] = [b, a]; } return (this._arc = L);
  }
  getLength() { return this._lengths().at(-1); }
  /** 弧長比例 u → 曲線參數 t */
  _toT(u) { const L = this._lengths(), n = L.length - 1, d = u * L[n]; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= d) lo = m; else hi = m; } const w = L[hi] - L[lo]; return (lo + (w > 0 ? (d - L[lo]) / w : 0)) / n; }
  getPointAt(u, out) { return this.getPoint(this._toT(u), out); }
  /** 單位切線 */
  getTangent(t, out = new Vector3()) { this._eval(t, null, _tan); return out.copy(_tan).normalize(); }
  getTangentAt(u, out) { return this.getTangent(this._toT(u), out); }
  getPoints(n = 5) { return Array.from({ length: n + 1 }, (_, i) => this.getPoint(i / n)); }
  getSpacedPoints(n = 5) { return Array.from({ length: n + 1 }, (_, i) => this.getPointAt(i / n)); }
}

/* ══ 2D 路徑與形狀 ══ */
/** 路徑存成線段清單：{ n(精細度)→段數, at(t)→[x,y] } */
export class Path {
  constructor(points) { this.segs = []; this.pen = [0, 0]; this.home = null; if (points?.length) { this.moveTo(points[0].x, points[0].y); for (const p of points.slice(1)) this.lineTo(p.x, p.y); } }
  _add(at, n) { this.segs.push({ at, n }); this.home ||= at(0); this.pen = at(1); return this; }
  moveTo(x, y) { this.pen = [x, y]; return this; }
  lineTo(x, y) { const [a, b] = this.pen; return this._add((t) => (t === 1 ? [x, y] : [a + (x - a) * t, b + (y - b) * t]), () => 1); }
  quadraticCurveTo(cx, cy, x, y) { const [a, b] = this.pen; return this._add((t) => { const k = 1 - t, p = k * k, q = 2 * k * t, r = t * t; return [p * a + q * cx + r * x, p * b + q * cy + r * y]; }, (d) => d); }
  /** 圓弧。已有線段時先直線接到弧的起點 */
  absarc(cx, cy, r, a0, a1, clockwise = false) {
    let sweep = a1 === a0 ? 0 : ((a1 - a0) % TAU + TAU) % TAU || TAU; if (clockwise && sweep) sweep = sweep === TAU ? -TAU : sweep - TAU; // 起訖差整圈＝畫一整圈
    const at = (t) => { const a = a0 + sweep * t; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }, [x, y] = at(0); if (this.segs.length && (x !== this.pen[0] || y !== this.pen[1])) this.lineTo(x, y); return this._add(at, (d) => d * 2);
  }
  closePath() { if (this.home && (this.home[0] !== this.pen[0] || this.home[1] !== this.pen[1])) this.lineTo(...this.home); return this; }
  /** 取樣成折線，去掉相鄰重複點 */
  getPoints(div = 12) { const out = []; for (const s of this.segs) { const n = s.n(div); for (let i = 0; i <= n; i++) { const [x, y] = s.at(i / n), e = out.at(-1); if (!e || e.x !== x || e.y !== y) out.push(new Vector2(x, y)); } } return out; }
}
export class Shape extends Path { constructor(points) { super(points); this.holes = []; } }

/* ── 三角化 ── */
const area2 = (p) => p.reduce((s, b, i) => { const a = p.at(i - 1); return s + a.x * b.y - b.x * a.y; }, 0);
/** 取樣後的封閉輪廓：併掉幾乎重合的相鄰點（整圈圓弧的首尾只差捨入誤差，留著會在接縫多出一道長度為零的牆），並統一方向（ccw：實心在左邊） */
function outline(points, ccw) {
  const far = Math.max(...points.map((q) => Math.max(Math.abs(q.x), Math.abs(q.y)))) * 1e-7, apart = (a, b) => Math.abs(a.x - b.x) > far || Math.abs(a.y - b.y) > far, p = [];
  for (const q of points) if (!p.length || apart(p.at(-1), q)) p.push(q); while (p.length > 1 && !apart(p[0], p.at(-1))) p.pop(); return area2(p) > 0 === ccw ? p : p.reverse();
}

/** 約束 Delaunay 三角化（推進前緣法）。loops[0] 為逆時針外框，其餘為順時針孔洞；回傳三角形的點編號（依 loops 串接的順序），逆時針。
 *  「前緣」是尚未填滿區域的邊界，每條邊左側待填，一開始就是所有輪廓。每次取一條邊 ab，在它左側、從 a 與 b 都看得到的前緣點裡挑張角最大的 p——
 *  張角最大代表三角形 abp 內不會再有別的點——填上之後用 ap、pb 取代 ab。前緣始終圍住剩下的區域，所以每一處恰好被填一次；孔洞與外框同等對待，不必搭橋。
 *  共線點也會成為三角形的頂點，封蓋與側壁之間因此沒有 T 型接縫 */
function triangulate(loops) {
  const N = loops.reduce((s, l) => s + l.length, 0), most = N + 2 * loops.length, X = new Float64Array(N), Y = new Float64Array(N), id = [], seen = new Map(), out = []; let base = 0, span = 0; // most：三角形總數的上限；自交的輪廓沒有正確答案，至少保證結束
  const from = new Int32Array(N + 2 * most), to = new Int32Array(N + 2 * most), where = new Map(), P = new Int32Array(from.length), cot = new Float64Array(from.length), near = new Float64Array(from.length); let head = 0, tail = 0;
  /** 加入前緣 a→b；若 b→a 已在前緣，兩側都已填滿，互相抵銷（from 記為 -1） */
  const push = (a, b) => { if (a === b) return; const e = where.get(b * N + a); if (e !== undefined) { from[e] = -1; where.delete(b * N + a); return; } where.set(a * N + b, tail); from[tail] = a; to[tail++] = b; };
  for (const l of loops) { // 座標相同的點視為同一點：孔洞貼著外框、輪廓自觸時，兩邊才接得起來
    const v = l.map(({ x, y }, i) => { let col = seen.get(x); if (!col) seen.set(x, col = new Map()); let e = col.get(y); if (e === undefined) { col.set(y, e = id.length); X[e] = x; Y[e] = y; id.push(base + i); span = Math.max(span, Math.abs(x), Math.abs(y)); } return e; });
    v.forEach((a, i) => push(a, v[(i + 1) % v.length])); base += l.length;
  }
  const flat = span * span * 1e-13, side = (a, b, p) => (X[b] - X[a]) * (Y[p] - Y[a]) - (Y[b] - Y[a]) * (X[p] - X[a]); // >0：p 在 a→b 左側；絕對值小於 flat 視為共線
  /** 線段 ap 是否不穿過任何前緣、也不壓過別的點 */
  const clear = (a, p) => {
    const ax = X[a], ay = Y[a], dx = X[p] - ax, dy = Y[p] - ay, ll = dx * dx + dy * dy;
    for (let e = head; e < tail; e++) {
      const u = from[e], v = to[e]; if (u < 0 || u === a || u === p) continue; const ux = X[u] - ax, uy = Y[u] - ay, su = dx * uy - dy * ux;
      if (su <= flat && su >= -flat) { const k = dx * ux + dy * uy; if (k > 0 && k < ll) return false; continue; }
      if (v === a || v === p) continue; const sv = dx * (Y[v] - ay) - dy * (X[v] - ax); if (su > 0 !== sv > 0 && side(u, v, a) > 0 !== side(u, v, p) > 0) return false;
    } return true;
  };
  for (; head < tail && out.length < most * 3; head++) {
    const a = from[head], b = to[head]; if (a < 0) continue; where.delete(a * N + b); const ax = X[a], ay = Y[a], bx = X[b], by = Y[b]; let n = 0;
    for (let e = head + 1; e < tail; e++) { // 每個點記下張角的餘切（越小張角越大）與到這條邊的距離
      const p = from[e]; if (p < 0) continue; const ux = ax - X[p], uy = ay - Y[p], vx = bx - X[p], vy = by - Y[p], s = ux * vy - uy * vx; if (s <= flat) continue;
      P[n] = p; cot[n] = (ux * vx + uy * vy) / s; near[n++] = Math.min(ux * ux + uy * uy, vx * vx + vy * vy);
    }
    for (; n > 0; n--) {
      let k = 0; for (let i = 1; i < n; i++) { const d = cot[i] - cot[k], tie = 1e-9 * (1 + Math.abs(cot[k])); if (d < -tie || (d <= tie && near[i] < near[k])) k = i; } // 共圓（圓、正多邊形）時張角相同，取最靠近的，三角形才不會細長
      const p = P[k]; if (clear(a, p) && clear(b, p)) { out.push(id[a], id[b], id[p]); push(a, p); push(p, b); break; }
      P[k] = P[n - 1]; cot[k] = cot[n - 1]; near[k] = near[n - 1]; // 被擋住：剔除後再挑
    } // 沒有人選就略過：剩下的只是零面積的細縫
  }
  return out;
}

/** 斜接長度上限（相對於外推距離）：直角剛好完整，更尖的角截短，尖端才不會刺出去 */
const MITER = Math.SQRT2;
/** 頂點往外推的方向（實心在左側的環）。兩邊的外法線夾角之半為 h 時，沿角平分線走 1/cos h，兩邊就各平移 1 */
function miters(p) {
  const nrm = p.map((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b.x - a.x, b.y - a.y); return [(b.y - a.y) / l, (a.x - b.x) / l]; });
  return nrm.map((n, i) => {
    const m = nrm.at(i - 1), x = m[0] + n[0], y = m[1] + n[1], l = Math.hypot(x, y); if (l < 1e-6) return [-m[1] * MITER, m[0] * MITER]; // 原路折返的尖刺沒有平分線：沿來向推出
    const k = Math.min(2 / l, MITER) / l; return [x * k, y * k]; // 兩個單位向量的和，長度是 2cos h
  });
}
/** 2D 形狀沿 +Z 擠出，邊緣可倒角。無索引、平面法線；順序為底蓋、頂蓋、各環側壁（由下往上） */
export class ExtrudeGeometry extends BufferGeometry {
  /** bevelSize：倒角往外推的量；bevelThickness：倒角往上下長出的高度；bevelOffset：整個輪廓先外推（負值內縮） */
  constructor(shape, { depth = .01, steps = 1, curveSegments = 12, bevelEnabled = false, bevelThickness = .001, bevelSize = bevelThickness, bevelOffset = 0, bevelSegments = 2 } = {}) {
    super(); const loops = [outline(shape.getPoints(curveSegments), true), ...shape.holes.map((h) => outline(h.getPoints(curveSegments), false))], s = new Sheet(), nb = bevelEnabled ? bevelSegments : 0;
    const round = Array.from({ length: nb }, (_, i) => { const a = i / nb * PI / 2; return [bevelSize * Math.sin(a) + bevelOffset, bevelThickness * Math.cos(a)]; }), rim = bevelEnabled ? bevelSize + bevelOffset : 0; // 四分之一橢圓
    const layers = [...round.map(([o, z]) => [o, -z]), ...Array.from({ length: steps + 1 }, (_, i) => [rim, depth * i / steps]), ...round.map(([o, z]) => [o, depth + z]).reverse()]; // [外推量, 高度]
    const rings = loops.map((l) => { const m = miters(l); return layers.map(([o, z]) => l.map((p, i) => [p.x + m[i][0] * o, p.y + m[i][1] * o, z])); });
    const put = ([x, y, z], u, v) => { s.p.push(x, y, z); s.t.push(u, v); };
    const tris = triangulate(loops), cap = (k) => rings.flatMap((r) => r.at(k)), lo = cap(0), hi = cap(-1);
    for (let i = 0; i < tris.length; i += 3) for (const q of [2, 1, 0]) { const p = lo[tris[i + q]]; put(p, p[0], p[1]); }
    for (let i = 0; i < tris.length; i++) { const p = hi[tris[i]]; put(p, p[0], p[1]); }
    for (const r of rings) for (let i = 0, n = r[0].length, u = 0; i < n; i++) { // 側壁 UV：u 沿輪廓累計長度、v 為高度，貼圖繞著邊走不會拉伸
      const j = (i + 1) % n, w = u + Math.hypot(r[0][j][0] - r[0][i][0], r[0][j][1] - r[0][i][1]);
      for (let k = 0; k < layers.length - 1; k++) { const a = r[k][i], b = r[k][j], c = r[k + 1][j], d = r[k + 1][i]; put(a, u, a[2]); put(b, w, b[2]); put(d, u, d[2]); put(b, w, b[2]); put(c, w, c[2]); put(d, u, d[2]); } u = w;
    }
    s.into(this, ['position', 'uv']); this.computeVertexNormals();
  }
}

/* ══ 合併與焊接 ══ */
/** 串接多個幾何；屬性必須一致，且同為有索引或無索引 */
export function mergeGeometries(gs) {
  const head = gs[0], keys = Object.keys(head.attributes), mkeys = Object.keys(head.morphAttributes), g = new BufferGeometry(), sig = (d, f) => Object.keys(d).sort().map((k) => k + f(d[k])).join(), want = sig(head.attributes, (a) => a.itemSize) + '|' + sig(head.morphAttributes, (l) => l.length);
  gs.forEach((q, i) => { const got = sig(q.attributes, (a) => a.itemSize) + '|' + sig(q.morphAttributes, (l) => l.length); if (!q.index !== !head.index || got !== want || q.morphTargetsRelative !== head.morphTargetsRelative) throw new Error(`mergeGeometries：第 ${i} 個幾何與第 0 個不相容（${got} ≠ ${want}，索引 ${!!q.index}/${!!head.index}）`); });
  const cat = (list) => { const T = list[0].array.constructor, out = new T(list.reduce((s, a) => s + a.array.length, 0)); let o = 0; for (const a of list) { if (a.array.constructor !== T) throw new Error('mergeGeometries：緩衝型別不一致'); out.set(a.array, o); o += a.array.length; } const r = new BufferAttribute(out, list[0].itemSize, list[0].normalized); r.name = list[0].name; return r; };
  if (head.index) { const ix = []; let base = 0; for (const q of gs) { for (const v of q.index.array) ix.push(v + base); base += q.attributes.position.count; } g.setIndex(ix); }
  for (const k of keys) g.setAttribute(k, cat(gs.map((q) => q.attributes[k]))); for (const k of mkeys) g.morphAttributes[k] = head.morphAttributes[k].map((_, i) => cat(gs.map((q) => q.morphAttributes[k][i]))); g.morphTargetsRelative = head.morphTargetsRelative; return g;
}

/** 焊接：所有屬性量化到 tol 後都相同的頂點併為一個，保留先出現者，回傳有索引的新幾何 */
export function mergeVertices(geo, tol = 1e-4) {
  const attrs = Object.values(geo.attributes), n = geo.attributes.position.count, W = attrs.reduce((s, a) => s + a.itemSize, 0), src = geo.index?.array, count = src ? src.length : n, scale = 1 / tol, rows = new Float64Array(n * W); let c = 0;
  for (const a of attrs) { const v = a.array, m = a.itemSize; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) rows[i * W + c + k] = Math.round(v[i * m + k] * scale) || 0; c += m; } // || 0：-0 與 NaN 都視為 0
  let size = 16; while (size < count * 2) size *= 2; const table = new Int32Array(size).fill(-1), keep = [], ix = new Array(count);
  for (let q = 0; q < count; q++) {
    const o = (src ? src[q] : q) * W; let h = 0; for (let k = 0; k < W; k++) h = Math.imul(h ^ rows[o + k], 0x9e3779b1) ^ (h >>> 13);
    let s = (h ^ (h >>> 15)) & (size - 1); // 開放定址雜湊；碰撞時逐欄比對
    for (;; s = (s + 1) & (size - 1)) { const e = table[s]; if (e < 0) { table[s] = keep.length; ix[q] = keep.length; keep.push(o / W); break; } const p = keep[e] * W; let k = 0; while (k < W && rows[p + k] === rows[o + k]) k++; if (k === W) { ix[q] = e; break; } }
  }
  const g = new BufferGeometry(); g.name = geo.name; g.userData = geo.userData; g.attributes = mapAll(geo.attributes, (a) => gather(a, keep)); g.morphAttributes = mapAll(geo.morphAttributes, (l) => l.map((a) => gather(a, keep))); g.morphTargetsRelative = geo.morphTargetsRelative; return g.setIndex(ix);
}
