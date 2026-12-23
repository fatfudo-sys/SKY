// 自製數學庫：右手系、y 向上，角度為弧度；四元數一律視為單位長；矩陣以「欄優先」存放（可直接餵給 uniformMatrix*fv）。
// 約定：會改值的方法就地修改並回傳 this；參數可以是自己（先讀完再寫）；每幀會跑的方法都不配置記憶體。
// Quaternion 是純欄位、沒有通知機制（彈簧物理每幀寫數萬次，通知太貴）；物件的 rotation 改用 liveEuler(quaternion)，
// 讀寫時才與四元數對帳，兩邊因此永遠一致。

const { sin, cos, sqrt, abs, acos, asin, atan2, hypot, PI } = Math;
const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
/** sin(x)/x。弧長比值用它來寫，角度趨近 0 時自然趨近線性，不必設門檻切換公式 */
const sinc = (x) => (x === 0 ? 1 : sin(x) / x);

export const MathUtils = {
  clamp, lerp: (a, b, t) => a + (b - a) * t,
  smoothstep(x, lo, hi) { const t = lo === hi ? (x < lo ? 0 : 1) : clamp((x - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t); },
  degToRad: (d) => d * PI / 180, radToDeg: (r) => r * 180 / PI,
};

export class Vector2 {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  set(x, y) { this.x = x; this.y = y; return this; }
  copy(v) { this.x = v.x; this.y = v.y; return this; }
  clone() { return new this.constructor(this.x, this.y); }
  add(v) { this.x += v.x; this.y += v.y; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; return this; }
  subVectors(a, b) { this.x = a.x - b.x; this.y = a.y - b.y; return this; }
  addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; return this; }
  multiplyScalar(s) { this.x *= s; this.y *= s; return this; }
  divideScalar(s) { return this.multiplyScalar(1 / s); }
  negate() { this.x = -this.x; this.y = -this.y; return this; }
  dot(v) { return this.x * v.x + this.y * v.y; }
  cross(v) { return this.x * v.y - this.y * v.x; }
  lengthSq() { return this.x * this.x + this.y * this.y; }
  length() { return sqrt(this.x * this.x + this.y * this.y); }
  normalize() { return this.divideScalar(this.length() || 1); }
  distanceTo(v) { const x = this.x - v.x, y = this.y - v.y; return sqrt(x * x + y * y); }
  lerp(v, t) { this.x += (v.x - this.x) * t; this.y += (v.y - this.y) * t; return this; }
  equals(v) { return v.x === this.x && v.y === this.y; }
  fromArray(a, o = 0) { this.x = a[o]; this.y = a[o + 1]; return this; }
  toArray(a = [], o = 0) { a[o] = this.x; a[o + 1] = this.y; return a; }
  fromBufferAttribute(b, i) { this.x = b.getX(i); this.y = b.getY(i); return this; }
}
Vector2.prototype.isVector2 = true;

export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z = this.z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(s) { this.x = this.y = this.z = s; return this; }
  setX(x) { this.x = x; return this; }
  setY(y) { this.y = y; return this; }
  setZ(z) { this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new this.constructor(this.x, this.y, this.z); }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  addVectors(a, b) { this.x = a.x + b.x; this.y = a.y + b.y; this.z = a.z + b.z; return this; }
  addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  subVectors(a, b) { this.x = a.x - b.x; this.y = a.y - b.y; this.z = a.z - b.z; return this; }
  multiply(v) { this.x *= v.x; this.y *= v.y; this.z *= v.z; return this; }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  divideScalar(s) { return this.multiplyScalar(1 / s); }
  negate() { this.x = -this.x; this.y = -this.y; this.z = -this.z; return this; }
  min(v) { this.x = Math.min(this.x, v.x); this.y = Math.min(this.y, v.y); this.z = Math.min(this.z, v.z); return this; }
  max(v) { this.x = Math.max(this.x, v.x); this.y = Math.max(this.y, v.y); this.z = Math.max(this.z, v.z); return this; }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  cross(v) { return this.crossVectors(this, v); }
  crossVectors(a, b) {
    const ax = a.x, ay = a.y, az = a.z, bx = b.x, by = b.y, bz = b.z;
    this.x = ay * bz - az * by; this.y = az * bx - ax * bz; this.z = ax * by - ay * bx; return this;
  }
  lengthSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
  length() { return sqrt(this.x * this.x + this.y * this.y + this.z * this.z); }
  normalize() { return this.divideScalar(this.length() || 1); } // 零向量維持零，不產生 NaN
  setLength(l) { return this.normalize().multiplyScalar(l); }
  clampLength(lo, hi) { const l = this.length(); return l === 0 || (l >= lo && l <= hi) ? this : this.multiplyScalar((l < lo ? lo : hi) / l); }
  distanceToSquared(v) { const x = this.x - v.x, y = this.y - v.y, z = this.z - v.z; return x * x + y * y + z * z; }
  distanceTo(v) { return sqrt(this.distanceToSquared(v)); }
  /** 由外積（sin）與內積（cos）一起求角：接近平行時仍精確。零向量沒有方向，回傳 0 */
  angleTo(v) { const x = this.y * v.z - this.z * v.y, y = this.z * v.x - this.x * v.z, z = this.x * v.y - this.y * v.x; return atan2(sqrt(x * x + y * y + z * z), this.dot(v)); }
  lerp(v, t) { this.x += (v.x - this.x) * t; this.y += (v.y - this.y) * t; this.z += (v.z - this.z) * t; return this; }
  lerpVectors(a, b, t) { this.x = a.x + (b.x - a.x) * t; this.y = a.y + (b.y - a.y) * t; this.z = a.z + (b.z - a.z) * t; return this; }
  /** 對過原點、單位法線為 n 的平面鏡射（倒影相機用） */
  reflect(n) { return this.addScaledVector(n, -2 * this.dot(n)); }
  /** 半角形式的 Rodrigues 公式：u = 軸·sin(θ/2)、w = cos(θ/2) 時，v' = cosθ·v + 2(u·v)u + 2w(u×v)，cosθ = 2w²-1。Matrix4.compose 用的是同一式 */
  applyQuaternion(q) {
    const { x, y, z } = this, a = q.x, b = q.y, c = q.z, w = 2 * q.w, co = w * q.w - 1, k = 2 * (a * x + b * y + c * z);
    this.x = co * x + k * a + w * (b * z - c * y); this.y = co * y + k * b + w * (c * x - a * z); this.z = co * z + k * c + w * (a * y - b * x); return this;
  }
  /** Rodrigues 旋轉；axis 需為單位向量 */
  applyAxisAngle(axis, r) {
    const { x, y, z } = this, a = axis.x, b = axis.y, c = axis.z, co = cos(r), si = sin(r), k = (a * x + b * y + c * z) * (1 - co);
    this.x = x * co + (b * z - c * y) * si + a * k; this.y = y * co + (c * x - a * z) * si + b * k; this.z = z * co + (a * y - b * x) * si + c * k; return this;
  }
  applyMatrix3(m) {
    const { x, y, z } = this, e = m.elements;
    this.x = e[0] * x + e[3] * y + e[6] * z; this.y = e[1] * x + e[4] * y + e[7] * z; this.z = e[2] * x + e[5] * y + e[8] * z; return this;
  }
  applyNormalMatrix(m) { return this.applyMatrix3(m).normalize(); }
  /** 當作點（w=1）變換並做透視除法 */
  applyMatrix4(m) {
    const { x, y, z } = this, e = m.elements, w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
    this.x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; this.y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; this.z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w; return this;
  }
  /** 當作方向：只套 3×3 部分，結果為單位長 */
  transformDirection(m) {
    const { x, y, z } = this, e = m.elements;
    this.x = e[0] * x + e[4] * y + e[8] * z; this.y = e[1] * x + e[5] * y + e[9] * z; this.z = e[2] * x + e[6] * y + e[10] * z; return this.normalize();
  }
  /** 世界座標 → NDC（-1..1） */
  project(cam) { return this.applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); }
  unproject(cam) { return this.applyMatrix4(cam.projectionMatrixInverse).applyMatrix4(cam.matrixWorld); }
  setFromMatrixColumn(m, i) { return this.fromArray(m.elements, i * 4); }
  setFromMatrixPosition(m) { return this.fromArray(m.elements, 12); }
  setFromMatrixScale(m) { const e = m.elements; return this.set(hypot(e[0], e[1], e[2]), hypot(e[4], e[5], e[6]), hypot(e[8], e[9], e[10])); }
  equals(v) { return v.x === this.x && v.y === this.y && v.z === this.z; }
  fromArray(a, o = 0) { this.x = a[o]; this.y = a[o + 1]; this.z = a[o + 2]; return this; }
  toArray(a = [], o = 0) { a[o] = this.x; a[o + 1] = this.y; a[o + 2] = this.z; return a; }
  fromBufferAttribute(b, i) { this.x = b.getX(i); this.y = b.getY(i); this.z = b.getZ(i); return this; }
}
Vector3.prototype.isVector3 = true;

export class Vector4 {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
  set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; this.w = v.w === undefined ? 1 : v.w; return this; } // 三維來源視為點
  clone() { return new this.constructor(this.x, this.y, this.z, this.w); }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; this.w += v.w; return this; }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; this.w *= s; return this; }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z + this.w * v.w; }
  applyMatrix4(m) {
    const { x, y, z, w } = this, e = m.elements;
    this.x = e[0] * x + e[4] * y + e[8] * z + e[12] * w; this.y = e[1] * x + e[5] * y + e[9] * z + e[13] * w;
    this.z = e[2] * x + e[6] * y + e[10] * z + e[14] * w; this.w = e[3] * x + e[7] * y + e[11] * z + e[15] * w; return this;
  }
  equals(v) { return v.x === this.x && v.y === this.y && v.z === this.z && v.w === this.w; }
  fromArray(a, o = 0) { this.x = a[o]; this.y = a[o + 1]; this.z = a[o + 2]; this.w = a[o + 3]; return this; }
  toArray(a = [], o = 0) { a[o] = this.x; a[o + 1] = this.y; a[o + 2] = this.z; a[o + 3] = this.w; return a; }
  fromBufferAttribute(b, i) { this.x = b.getX(i); this.y = b.getY(i); this.z = b.getZ(i); this.w = b.getW(i); return this; }
}
Vector4.prototype.isVector4 = true;

/** 旋轉順序表。順序 'ABC' 代表 R = Ra·Rb·Rc；軸的排列為偶（XYZ 循環）時 odd=+1，否則 -1，所有正負號都由它決定 */
const ORDERS = {};
for (const o of ['XYZ', 'YZX', 'ZXY', 'XZY', 'YXZ', 'ZYX']) { const [a, b, c] = [...o].map((k) => 'XYZ'.indexOf(k)); ORDERS[o] = { a, b, c, odd: (b - a + 3) % 3 === 1 ? 1 : -1 }; }
const orderOf = (o) => { const k = ORDERS[o]; if (!k) throw new Error('未知的旋轉順序 ' + o); return k; };

export class Quaternion {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
  set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; }
  identity() { return this.set(0, 0, 0, 1); }
  copy(q) { this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w; return this; }
  clone() { return new this.constructor(this.x, this.y, this.z, this.w); }
  /** 三個單軸四元數相乘展開：每個分量是「自己 sin、其餘 cos」加上「自己 cos、其餘 sin」，後者的正負由兩軸相乘的先後決定 */
  setFromEuler(e) {
    const { b, odd } = orderOf(e.order), hx = e.x / 2, hy = e.y / 2, hz = e.z / 2;
    const cx = cos(hx), cy = cos(hy), cz = cos(hz), sx = sin(hx), sy = sin(hy), sz = sin(hz);
    // 中間軸的另外兩軸在順序中一前一後，與頭尾兩軸的正負相反
    this.x = sx * cy * cz + (b === 0 ? -odd : odd) * cx * sy * sz;
    this.y = cx * sy * cz + (b === 1 ? -odd : odd) * sx * cy * sz;
    this.z = cx * cy * sz + (b === 2 ? -odd : odd) * sx * sy * cz;
    this.w = cx * cy * cz - odd * sx * sy * sz; return this;
  }
  setFromAxisAngle(axis, r) { const s = sin(r / 2); return this.set(axis.x * s, axis.y * s, axis.z * s, cos(r / 2)); }
  setFromRotationMatrix(m) { const e = m.elements; return this._fromAxes(e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]); }
  /** 由正交基（三個欄向量）取四元數。對稱矩陣 4·q·qᵀ 的十個元素全都能由基底加減得到，而它的每一列都是 q 的倍數：
   *  取對角線最大的那列正規化即可，不會除以接近 0 的數。結果固定 w ≥ 0，同一姿態只有一種寫法 */
  _fromAxes(xx, xy, xz, yx, yy, yz, zx, zy, zz) {
    const X = 1 + xx - yy - zz, Y = 1 - xx + yy - zz, Z = 1 - xx - yy + zz, W = 1 + xx + yy + zz, big = Math.max(X, Y, Z, W), a = yz - zy, b = zx - xz, c = xy - yx; // a、b、c = 4wx、4wy、4wz
    if (big === W) this.set(a, b, c, W); else if (big === X) this.set(X, xy + yx, zx + xz, a); else if (big === Y) this.set(xy + yx, Y, yz + zy, b); else this.set(zx + xz, yz + zy, Z, c);
    return this._scale((this.w < 0 ? -.5 : .5) / sqrt(big));
  }
  _scale(k) { this.x *= k; this.y *= k; this.z *= k; this.w *= k; return this; }
  /** a 轉到 b 的最短旋轉（皆為單位向量）。令 h 為 a、b 的角平分方向，則 a→h 正好是半角：q = (a×h, a·h)。
   *  正好反向時平分方向不存在，任何垂直於 a 的軸轉 180° 都對：取 a×X，a 幾乎就在 X 上時改取 a×Z */
  setFromUnitVectors(a, b) {
    let x = a.x + b.x, y = a.y + b.y, z = a.z + b.z; const l = sqrt(x * x + y * y + z * z);
    if (l < 1e-8) return (abs(a.x) < .9 ? this.set(0, a.z, -a.y, 0) : this.set(a.y, -a.x, 0, 0)).normalize();
    x /= l; y /= l; z /= l; return this.set(a.y * z - a.z * y, a.z * x - a.x * z, a.x * y - a.y * x, a.x * x + a.y * y + a.z * z);
  }
  dot(q) { return this.x * q.x + this.y * q.y + this.z * q.z + this.w * q.w; }
  lengthSq() { return this.dot(this); }
  length() { return sqrt(this.dot(this)); }
  normalize() { const l = this.length(); return l === 0 ? this.identity() : this._scale(1 / l); }
  invert() { this.x = -this.x; this.y = -this.y; this.z = -this.z; return this; } // 單位四元數的逆＝共軛
  multiply(q) { return this.multiplyQuaternions(this, q); }
  premultiply(q) { return this.multiplyQuaternions(q, this); }
  multiplyQuaternions(p, q) {
    const a = p.x, b = p.y, c = p.z, d = p.w, x = q.x, y = q.y, z = q.z, w = q.w;
    this.x = d * x + a * w + b * z - c * y; this.y = d * y + b * w + c * x - a * z; this.z = d * z + c * w + a * y - b * x; this.w = d * w - a * x - b * y - c * z; return this;
  }
  /** 在四維單位球上到 ±q（取較近者）的弧長，0..π/2，為實際轉角的一半。用弦長求角：|p-q| = 2·sin(弧/2)，姿態很接近時也不失準（acos 在 1 附近會掉一半位數） */
  _arc(q, side) { const x = this.x - side * q.x, y = this.y - side * q.y, z = this.z - side * q.z, w = this.w - side * q.w; return 2 * asin(Math.min(1, sqrt(x * x + y * y + z * z + w * w) / 2)); }
  /** 兩姿態間的最小轉角 */
  angleTo(q) { return 2 * this._arc(q, this.dot(q) < 0 ? -1 : 1); }
  /** 朝 q 轉動至多 step 弧度 */
  rotateTowards(q, step) { const a = this.angleTo(q); return a > step ? this.slerp(q, step / a) : this.copy(q); }
  /** 沿短弧等速內插。權重 sin(sθ)/sinθ 寫成 s·sinc(sθ)/sinc(θ)：θ→0 時就是線性內插。q 在另一半球時改走 -q（同一姿態），數值才連續 */
  slerp(q, t) {
    const side = this.dot(q) < 0 ? -1 : 1, th = this._arc(q, side), k = 1 / sinc(th), a = (1 - t) * sinc((1 - t) * th) * k, b = side * t * sinc(t * th) * k;
    return this.set(a * this.x + b * q.x, a * this.y + b * q.y, a * this.z + b * q.z, a * this.w + b * q.w);
  }
  equals(q) { return q.x === this.x && q.y === this.y && q.z === this.z && q.w === this.w; }
  fromArray(a, o = 0) { return this.set(a[o], a[o + 1], a[o + 2], a[o + 3]); }
  toArray(a = [], o = 0) { a[o] = this.x; a[o + 1] = this.y; a[o + 2] = this.z; a[o + 3] = this.w; return a; }
}
Quaternion.prototype.isQuaternion = true;

const LOCKED = 1e-7; // 中間軸的 cos 小於此值時，頭尾兩軸重合、個別角度已淹沒在捨入誤差裡（萬向鎖）：全部記在第一軸
const _ang = [0, 0, 0];
export class Euler {
  constructor(x = 0, y = 0, z = 0, order = 'XYZ') { this.set(x, y, z, order); }
  set(x, y, z, order = this.order) { this.x = x; this.y = y; this.z = z; this.order = order; return this; }
  copy(e) { return this.set(e.x, e.y, e.z, e.order); }
  clone() { return new Euler(this.x, this.y, this.z, this.order); }
  /** m 的 3×3 需為純旋轉 */
  setFromRotationMatrix(m, order = this.order) {
    const { a, b, c, odd } = orderOf(order), e = m.elements, A = a * 4, B = b * 4, C = c * 4, co = hypot(e[A + a], e[B + a]); // e[欄*4+列]；第 a 列＝(cos b·cos c, ∓cos b·sin c, ±sin b)，前兩個的長度就是 cos b
    _ang[b] = atan2(odd * e[C + a], co); const free = co > LOCKED;
    _ang[a] = free ? atan2(-odd * e[C + b], e[C + c]) : atan2(odd * e[B + c], e[B + b]); _ang[c] = free ? atan2(-odd * e[B + a], e[A + a]) : 0;
    return this.set(_ang[0], _ang[1], _ang[2], order);
  }
  setFromQuaternion(q, order = this.order) { return this.setFromRotationMatrix(_m.makeRotationFromQuaternion(q), order); }
  equals(e) { return e.x === this.x && e.y === this.y && e.z === this.z && e.order === this.order; }
  toArray(a = [], o = 0) { a[o] = this.x; a[o + 1] = this.y; a[o + 2] = this.z; a[o + 3] = this.order; return a; }
}
Euler.prototype.isEuler = true;

/** 綁定四元數的歐拉角：寫入立即換算進四元數；讀取時若四元數已被別處改過才重新推角度 */
class LiveEuler extends Euler {
  constructor(q) { super(); this._q = q; this._seen = new Quaternion(); }
  /** 只更新自己、不回寫：否則光是讀 rotation 就會讓四元數變號或損失精度 */
  _pull() {
    if (this._q && !this._seen.equals(this._q)) { this._seen.copy(this._q); _e.setFromQuaternion(this._q, this._o); this._x = _e.x; this._y = _e.y; this._z = _e.z; }
    return this;
  }
  _push() { if (this._q) this._seen.copy(this._q.setFromEuler(this._raw())); return this; }
  _raw() { _e.x = this._x; _e.y = this._y; _e.z = this._z; _e.order = this._o; return _e; } // 不經 getter，避免 _pull 把剛寫入的角度蓋掉
  set(x, y, z, order = this._o) { this._x = x; this._y = y; this._z = z; this._o = order; return this._push(); }
  get x() { return this._pull()._x; } set x(v) { this._pull()._x = v; this._push(); }
  get y() { return this._pull()._y; } set y(v) { this._pull()._y = v; this._push(); }
  get z() { return this._pull()._z; } set z(v) { this._pull()._z = v; this._push(); }
  get order() { return this._o; } set order(v) { this._pull()._o = v; this._push(); }
}
/** 物件的 rotation 用這個建立：`this.rotation = liveEuler(this.quaternion)` */
export const liveEuler = (quaternion) => new LiveEuler(quaternion);

/** 3×3 矩陣（法線、貼圖座標） */
export class Matrix3 {
  constructor() { this.elements = [1, 0, 0, 0, 1, 0, 0, 0, 1]; }
  /** 參數照書寫順序（列優先），存成欄優先 */
  set(a, b, c, d, e, f, g, h, i) { const m = this.elements; m[0] = a; m[3] = b; m[6] = c; m[1] = d; m[4] = e; m[7] = f; m[2] = g; m[5] = h; m[8] = i; return this; }
  identity() { return this.set(1, 0, 0, 0, 1, 0, 0, 0, 1); }
  copy(m) { return this.fromArray(m.elements); }
  clone() { return new Matrix3().copy(this); }
  setFromMatrix4(m) { const e = m.elements; return this.set(e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]); }
  transpose() { const m = this.elements; return this.set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8]); }
  determinant() { const m = this.elements; return m[0] * (m[4] * m[8] - m[7] * m[5]) - m[3] * (m[1] * m[8] - m[7] * m[2]) + m[6] * (m[1] * m[5] - m[4] * m[2]); }
  invert() { const m = this.elements; return this._cofactor(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8]).transpose(); }
  /** 逆轉置＝餘因子矩陣÷行列式，直接算即可，不必真的求逆再轉置。壓扁到 0 體積時沒有逆，回傳零矩陣 */
  getNormalMatrix(m) { const e = m.elements; return this._cofactor(e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]); }
  _cofactor(ax, ay, az, bx, by, bz, cx, cy, cz) { // a、b、c 為三個欄向量；餘因子的欄依序是 b×c、c×a、a×b
    const px = by * cz - bz * cy, py = bz * cx - bx * cz, pz = bx * cy - by * cx, det = ax * px + ay * py + az * pz, k = det === 0 ? 0 : 1 / det, m = this.elements;
    m[0] = px * k; m[1] = py * k; m[2] = pz * k;
    m[3] = (cy * az - cz * ay) * k; m[4] = (cz * ax - cx * az) * k; m[5] = (cx * ay - cy * ax) * k;
    m[6] = (ay * bz - az * by) * k; m[7] = (az * bx - ax * bz) * k; m[8] = (ax * by - ay * bx) * k; return this;
  }
  equals(m) { const a = this.elements, b = m.elements; for (let i = 0; i < 9; i++) if (a[i] !== b[i]) return false; return true; }
  fromArray(a, o = 0) { const m = this.elements; for (let i = 0; i < 9; i++) m[i] = a[o + i]; return this; }
  toArray(a = [], o = 0) { const m = this.elements; for (let i = 0; i < 9; i++) a[o + i] = m[i]; return a; }
}
Matrix3.prototype.isMatrix3 = true;

/** 4×4 矩陣。elements 用 Float64Array：骨骼與物理會連乘很多層，單精度會累積抖動；而一般陣列在引擎內會退化成裝箱的物件陣列，連乘慢四倍 */
export class Matrix4 {
  constructor() { const t = this.elements = new Float64Array(16); t[0] = t[5] = t[10] = t[15] = 1; }
  /** 參數照書寫順序（列優先），存成欄優先 */
  set(a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p) {
    const t = this.elements; t[0] = a; t[4] = b; t[8] = c; t[12] = d; t[1] = e; t[5] = f; t[9] = g; t[13] = h; t[2] = i; t[6] = j; t[10] = k; t[14] = l; t[3] = m; t[7] = n; t[11] = o; t[15] = p; return this;
  }
  identity() { return this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); }
  copy(m) { const a = m.elements, t = this.elements; t[0] = a[0]; t[1] = a[1]; t[2] = a[2]; t[3] = a[3]; t[4] = a[4]; t[5] = a[5]; t[6] = a[6]; t[7] = a[7]; t[8] = a[8]; t[9] = a[9]; t[10] = a[10]; t[11] = a[11]; t[12] = a[12]; t[13] = a[13]; t[14] = a[14]; t[15] = a[15]; return this; }
  clone() { return new Matrix4().copy(this); }
  multiply(m) { return this.multiplyMatrices(this, m); }
  premultiply(m) { return this.multiplyMatrices(m, this); }
  multiplyMatrices(p, q) {
    const a = p.elements, b = q.elements, t = this.elements;
    const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7], a8 = a[8], a9 = a[9], aA = a[10], aB = a[11], aC = a[12], aD = a[13], aE = a[14], aF = a[15];
    const b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3], b4 = b[4], b5 = b[5], b6 = b[6], b7 = b[7], b8 = b[8], b9 = b[9], bA = b[10], bB = b[11], bC = b[12], bD = b[13], bE = b[14], bF = b[15]; // 全部先讀進區域變數，輸出覆蓋 p 或 q 都安全；每幀上萬次，攤開比迴圈快
    t[0] = a0 * b0 + a4 * b1 + a8 * b2 + aC * b3; t[1] = a1 * b0 + a5 * b1 + a9 * b2 + aD * b3; t[2] = a2 * b0 + a6 * b1 + aA * b2 + aE * b3; t[3] = a3 * b0 + a7 * b1 + aB * b2 + aF * b3;
    t[4] = a0 * b4 + a4 * b5 + a8 * b6 + aC * b7; t[5] = a1 * b4 + a5 * b5 + a9 * b6 + aD * b7; t[6] = a2 * b4 + a6 * b5 + aA * b6 + aE * b7; t[7] = a3 * b4 + a7 * b5 + aB * b6 + aF * b7;
    t[8] = a0 * b8 + a4 * b9 + a8 * bA + aC * bB; t[9] = a1 * b8 + a5 * b9 + a9 * bA + aD * bB; t[10] = a2 * b8 + a6 * b9 + aA * bA + aE * bB; t[11] = a3 * b8 + a7 * b9 + aB * bA + aF * bB;
    t[12] = a0 * bC + a4 * bD + a8 * bE + aC * bF; t[13] = a1 * bC + a5 * bD + a9 * bE + aD * bF; t[14] = a2 * bC + a6 * bD + aA * bE + aE * bF; t[15] = a3 * bC + a7 * bD + aB * bE + aF * bF;
    return this;
  }
  multiplyScalar(s) { const t = this.elements; for (let i = 0; i < 16; i++) t[i] *= s; return this; }
  transpose() { const t = this.elements; return this.set(t[0], t[1], t[2], t[3], t[4], t[5], t[6], t[7], t[8], t[9], t[10], t[11], t[12], t[13], t[14], t[15]); }
  /** 上兩列與下兩列各取六個 2×2 子式展開（Laplace） */
  determinant() {
    const e = this.elements;
    return (e[0] * e[5] - e[1] * e[4]) * (e[10] * e[15] - e[11] * e[14]) - (e[0] * e[9] - e[1] * e[8]) * (e[6] * e[15] - e[7] * e[14])
      + (e[0] * e[13] - e[1] * e[12]) * (e[6] * e[11] - e[7] * e[10]) + (e[4] * e[9] - e[5] * e[8]) * (e[2] * e[15] - e[3] * e[14])
      - (e[4] * e[13] - e[5] * e[12]) * (e[2] * e[11] - e[3] * e[10]) + (e[8] * e[13] - e[9] * e[12]) * (e[2] * e[7] - e[3] * e[6]);
  }
  /** 不可逆時回傳零矩陣（而不是滿版 NaN） */
  invert() {
    const t = this.elements, a = t[0], b = t[1], c = t[2], d = t[3], e = t[4], f = t[5], g = t[6], h = t[7], i = t[8], j = t[9], k = t[10], l = t[11], m = t[12], n = t[13], o = t[14], p = t[15];
    if (d === 0 && h === 0 && l === 0 && p === 1) { // 仿射（骨骼、物件）：反 3×3，再把位移反推回去
      const x0 = f * k - g * j, x1 = g * i - e * k, x2 = e * j - f * i, det = a * x0 + b * x1 + c * x2; if (det === 0) return this.multiplyScalar(0);
      const s = 1 / det, r0 = x0 * s, r1 = (c * j - b * k) * s, r2 = (b * g - c * f) * s, r4 = x1 * s, r5 = (a * k - c * i) * s, r6 = (c * e - a * g) * s, r8 = x2 * s, r9 = (b * i - a * j) * s, rA = (a * f - b * e) * s;
      t[0] = r0; t[1] = r1; t[2] = r2; t[4] = r4; t[5] = r5; t[6] = r6; t[8] = r8; t[9] = r9; t[10] = rA;
      t[12] = -(r0 * m + r4 * n + r8 * o); t[13] = -(r1 * m + r5 * n + r9 * o); t[14] = -(r2 * m + r6 * n + rA * o); return this;
    }
    const s0 = a * f - b * e, s1 = a * j - b * i, s2 = a * n - b * m, s3 = e * j - f * i, s4 = e * n - f * m, s5 = i * n - j * m;
    const c0 = c * h - d * g, c1 = c * l - d * k, c2 = c * p - d * o, c3 = g * l - h * k, c4 = g * p - h * o, c5 = k * p - l * o;
    const det = s0 * c5 - s1 * c4 + s2 * c3 + s3 * c2 - s4 * c1 + s5 * c0; if (det === 0) return this.multiplyScalar(0);
    const q = 1 / det;
    t[0] = (f * c5 - j * c4 + n * c3) * q; t[1] = (j * c2 - b * c5 - n * c1) * q; t[2] = (b * c4 - f * c2 + n * c0) * q; t[3] = (f * c1 - b * c3 - j * c0) * q;
    t[4] = (i * c4 - e * c5 - m * c3) * q; t[5] = (a * c5 - i * c2 + m * c1) * q; t[6] = (e * c2 - a * c4 - m * c0) * q; t[7] = (a * c3 - e * c1 + i * c0) * q;
    t[8] = (h * s5 - l * s4 + p * s3) * q; t[9] = (l * s2 - d * s5 - p * s1) * q; t[10] = (d * s4 - h * s2 + p * s0) * q; t[11] = (h * s1 - d * s3 - l * s0) * q;
    t[12] = (k * s4 - g * s5 - o * s3) * q; t[13] = (c * s5 - k * s2 + o * s1) * q; t[14] = (g * s2 - c * s4 - o * s0) * q; t[15] = (c * s3 - g * s1 + k * s0) * q; return this;
  }
  /** 在物件自身軸向上縮放（右乘縮放矩陣） */
  scale(v) { const t = this.elements, { x, y, z } = v; for (let i = 0; i < 4; i++) { t[i] *= x; t[i + 4] *= y; t[i + 8] *= z; } return this; }
  /** (向量) 或 (x, y, z) */
  setPosition(x, y, z) { const t = this.elements; if (x.isVector3) ({ x, y, z } = x); t[12] = x; t[13] = y; t[14] = z; return this; }
  makeTranslation(x, y, z) { return this.identity().setPosition(x, y, z); }
  makeScale(x, y, z) { return this.set(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1); }
  makeBasis(x, y, z) { return this.set(x.x, y.x, z.x, 0, x.y, y.y, z.y, 0, x.z, y.z, z.z, 0, 0, 0, 0, 1); }
  makeRotationX(r) { const c = cos(r), s = sin(r); return this.set(1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1); }
  makeRotationY(r) { const c = cos(r), s = sin(r); return this.set(c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1); }
  makeRotationZ(r) { const c = cos(r), s = sin(r); return this.set(c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); }
  makeRotationFromEuler(e) { return this.makeRotationFromQuaternion(_q.setFromEuler(e)); }
  makeRotationFromQuaternion(q) { return this.compose(ZERO, q, ONE); }
  /** 位移·旋轉·縮放。第 i 欄是把軸 eᵢ 旋轉後乘上該軸縮放：sᵢ·(cosθ·eᵢ + 2uᵢ·u + 2w·u×eᵢ)，見 Vector3.applyQuaternion */
  compose(p, q, s) {
    const t = this.elements, { x, y, z, w } = q, co = 2 * w * w - 1; let k = 2 * s.x, m = k * x, n = k * w;
    t[0] = m * x + co * s.x; t[1] = m * y + n * z; t[2] = m * z - n * y; t[3] = 0; k = 2 * s.y; m = k * y; n = k * w;
    t[4] = m * x - n * z; t[5] = m * y + co * s.y; t[6] = m * z + n * x; t[7] = 0; k = 2 * s.z; m = k * z; n = k * w;
    t[8] = m * x + n * y; t[9] = m * y - n * x; t[10] = m * z + co * s.z; t[11] = 0;
    t[12] = p.x; t[13] = p.y; t[14] = p.z; t[15] = 1; return this;
  }
  /** 拆回位移／旋轉／縮放。鏡射無法得知原本翻哪一軸，一律記在 x；縮到 0 的軸方向不明，當成零向量避免 NaN 擴散 */
  decompose(p, q, s) {
    const e = this.elements, a = e[0], b = e[1], c = e[2], d = e[4], f = e[5], g = e[6], h = e[8], i = e[9], j = e[10];
    let X = sqrt(a * a + b * b + c * c); const Y = sqrt(d * d + f * f + g * g), Z = sqrt(h * h + i * i + j * j);
    if (a * (f * j - g * i) - d * (b * j - c * i) + h * (b * g - c * f) < 0) X = -X;
    const u = X === 0 ? 0 : 1 / X, v = Y === 0 ? 0 : 1 / Y, w = Z === 0 ? 0 : 1 / Z;
    p.set(e[12], e[13], e[14]); s.set(X, Y, Z); q._fromAxes(a * u, b * u, c * u, d * v, f * v, g * v, h * w, i * w, j * w); return this;
  }
  /** 只設旋轉：+z 指向 eye－target（相機看 -z）。y 軸取 up 扣掉視線方向的分量（Gram–Schmidt），x = y×z。
   *  視線與 up 平行時「上」沒有意義，改讓畫面的右邊對齊世界 +X（視線就在 X 上則取 +Z）；兩點重合則不旋轉 */
  lookAt(eye, target, up) {
    const t = this.elements, d = _z.subVectors(eye, target).length(); if (d === 0) { t[0] = t[5] = t[10] = 1; t[1] = t[2] = t[4] = t[6] = t[8] = t[9] = 0; return this; }
    _z.multiplyScalar(1 / d); _y.copy(up).addScaledVector(_z, -up.dot(_z)); const h = _y.length();
    if (h > 1e-6 * up.length()) _x.crossVectors(_y.multiplyScalar(1 / h), _z);
    else { const k = abs(_z.x) < .9; _x.set(k ? 1 : 0, 0, k ? 0 : 1); _x.addScaledVector(_z, -_x.dot(_z)).normalize(); _y.crossVectors(_z, _x); }
    _x.toArray(t, 0); _y.toArray(t, 4); _z.toArray(t, 8); return this;
  }
  getMaxScaleOnAxis() { const e = this.elements; return sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])); }
  /** 投影到 WebGL 裁切空間（z 為 -1..1）；邊界以近平面上的座標給 */
  makePerspective(l, r, t, b, n, f) { const w = r - l, h = t - b, d = f - n; return this.set(2 * n / w, 0, (r + l) / w, 0, 0, 2 * n / h, (t + b) / h, 0, 0, 0, -(f + n) / d, -2 * f * n / d, 0, 0, -1, 0); }
  makeOrthographic(l, r, t, b, n, f) { const w = r - l, h = t - b, d = f - n; return this.set(2 / w, 0, 0, -(r + l) / w, 0, 2 / h, 0, -(t + b) / h, 0, 0, -2 / d, -(f + n) / d, 0, 0, 0, 1); }
  equals(m) { const a = this.elements, b = m.elements; for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false; return true; }
  fromArray(a, o = 0) { const t = this.elements; for (let i = 0; i < 16; i++) t[i] = a[o + i]; return this; }
  toArray(a = [], o = 0) { const t = this.elements; for (let i = 0; i < 16; i++) a[o + i] = t[i]; return a; }
}
Matrix4.prototype.isMatrix4 = true;

const ZERO = new Vector3(), ONE = new Vector3(1, 1, 1), _x = new Vector3(), _y = new Vector3(), _z = new Vector3(), _q = new Quaternion(), _m = new Matrix4(), _e = new Euler();

/** sRGB 傳遞函數（IEC 61966-2-1）：暗部為直線，其餘為 2.4 次方 */
export const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const linearToSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const isSRGB = (space) => space === 'srgb';
const HEX = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;
/** 色輪分 12 格的梯形波；紅綠藍各錯開 4 格（CSS Color 的寫法） */
const hslChannel = (k, a, l) => { k %= 12; return l - a * clamp(Math.min(k - 3, 9 - k), -1, 1); };

/** 顏色：r/g/b 存線性值（光照與混合要在線性空間做）；十六進位一律指 sRGB。預設白 */
export class Color {
  constructor(r, g, b) { this.r = this.g = this.b = 1; if (r !== undefined) this.set(r, g, b); }
  /** (Color)、('#rgb' | '#rrggbb')、(0xrrggbb) 或 (r, g, b) 線性值 */
  set(r, g, b) {
    if (g !== undefined) return this.setRGB(r, g, b);
    if (r.isColor) return this.copy(r);
    if (typeof r === 'number') return this.setHex(r);
    if (!HEX.test(r)) { console.warn('無法辨識的顏色，維持原值：', r); return this; } // 介面與存檔可能帶進壞字串，不該讓整個角色停擺
    return this.setHex(parseInt(r.length === 4 ? r[1] + r[1] + r[2] + r[2] + r[3] + r[3] : r.slice(1), 16));
  }
  setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; }
  setScalar(s) { return this.setRGB(s, s, s); }
  setHex(h) { return this.setRGB(srgbToLinear((h >> 16 & 255) / 255), srgbToLinear((h >> 8 & 255) / 255), srgbToLinear((h & 255) / 255)); }
  /** 超出色域的部分夾到 0..255 */
  getHex() { const q = (c) => Math.round(clamp(linearToSrgb(c) * 255, 0, 255)); return q(this.r) << 16 | q(this.g) << 8 | q(this.b); }
  getHexString() { return this.getHex().toString(16).padStart(6, '0'); }
  /** 色相會循環、飽和與明度夾在 0..1。space='srgb' 時 HSL 以 sRGB 值解讀，省略則為線性值 */
  setHSL(h, s, l, space) {
    h = (h - Math.floor(h)) * 12; l = clamp(l, 0, 1); const a = clamp(s, 0, 1) * Math.min(l, 1 - l);
    this.setRGB(hslChannel(h, a, l), hslChannel(h + 8, a, l), hslChannel(h + 4, a, l)); return isSRGB(space) ? this.convertSRGBToLinear() : this;
  }
  getHSL(out, space) {
    let { r, g, b } = this; if (isSRGB(space)) { r = linearToSrgb(r); g = linearToSrgb(g); b = linearToSrgb(b); }
    const hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2; let h = 0, s = 0;
    if (d !== 0) { s = d / (l <= 0.5 ? hi + lo : 2 - hi - lo); h = hi === r ? (g - b) / d + (g < b ? 6 : 0) : hi === g ? (b - r) / d + 2 : (r - g) / d + 4; }
    out.h = h / 6; out.s = s; out.l = l; return out;
  }
  convertSRGBToLinear() { return this.setRGB(srgbToLinear(this.r), srgbToLinear(this.g), srgbToLinear(this.b)); }
  convertLinearToSRGB() { return this.setRGB(linearToSrgb(this.r), linearToSrgb(this.g), linearToSrgb(this.b)); }
  copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; }
  clone() { return new this.constructor(this.r, this.g, this.b); }
  add(c) { this.r += c.r; this.g += c.g; this.b += c.b; return this; }
  sub(c) { this.r = Math.max(0, this.r - c.r); this.g = Math.max(0, this.g - c.g); this.b = Math.max(0, this.b - c.b); return this; }
  multiply(c) { this.r *= c.r; this.g *= c.g; this.b *= c.b; return this; }
  multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; }
  lerp(c, t) { this.r += (c.r - this.r) * t; this.g += (c.g - this.g) * t; this.b += (c.b - this.b) * t; return this; }
  equals(c) { return c.r === this.r && c.g === this.g && c.b === this.b; }
  fromArray(a, o = 0) { this.r = a[o]; this.g = a[o + 1]; this.b = a[o + 2]; return this; }
  toArray(a = [], o = 0) { a[o] = this.r; a[o + 1] = this.g; a[o + 2] = this.b; return a; }
}
Color.prototype.isColor = true;

/** 軸對齊包圍盒；空盒為 min=+∞、max=-∞，合併時自然被取代 */
export class Box3 {
  constructor(min = new Vector3(Infinity, Infinity, Infinity), max = new Vector3(-Infinity, -Infinity, -Infinity)) { this.min = min; this.max = max; }
  makeEmpty() { this.min.setScalar(Infinity); this.max.setScalar(-Infinity); return this; }
  isEmpty() { return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z; }
  expandByPoint(p) { this.min.min(p); this.max.max(p); return this; }
  union(b) { this.min.min(b.min); this.max.max(b.max); return this; }
  setFromBufferAttribute(a) { this.makeEmpty(); for (let i = 0; i < a.count; i++) this.expandByPoint(_x.fromBufferAttribute(a, i)); return this; }
  getCenter(out) { return this.isEmpty() ? out.set(0, 0, 0) : out.addVectors(this.min, this.max).multiplyScalar(0.5); }
  getSize(out) { return this.isEmpty() ? out.set(0, 0, 0) : out.subVectors(this.max, this.min); }
  copy(b) { this.min.copy(b.min); this.max.copy(b.max); return this; }
  clone() { return new Box3().copy(this); }
}
Box3.prototype.isBox3 = true;

/** 包圍球；radius < 0 表示空 */
export class Sphere {
  constructor(center = new Vector3(), radius = -1) { this.center = center; this.radius = radius; }
  copy(s) { this.center.copy(s.center); this.radius = s.radius; return this; }
  clone() { return new Sphere().copy(this); }
  /** 以包圍盒中心為球心，涵蓋所有頂點 */
  setFromBufferAttribute(a) {
    _box.setFromBufferAttribute(a).getCenter(this.center); let r = 0;
    for (let i = 0; i < a.count; i++) r = Math.max(r, this.center.distanceToSquared(_x.fromBufferAttribute(a, i))); this.radius = sqrt(r); return this;
  }
  applyMatrix4(m) { this.center.applyMatrix4(m); this.radius *= m.getMaxScaleOnAxis(); return this; }
}
const _box = new Box3();

/** 視錐：六個向內的平面 (nx, ny, nz, d) 連續存放。由「投影×視圖」矩陣的第四列加減前三列得到 */
export class Frustum {
  constructor() { this.planes = new Float64Array(24); }
  setFromProjectionMatrix(m) {
    const e = m.elements, p = this.planes;
    for (let i = 0; i < 6; i++) {
      const r = i >> 1, s = i & 1 ? -1 : 1, x = e[3] + s * e[r], y = e[7] + s * e[4 + r], z = e[11] + s * e[8 + r], k = 1 / (sqrt(x * x + y * y + z * z) || 1);
      p[i * 4] = x * k; p[i * 4 + 1] = y * k; p[i * 4 + 2] = z * k; p[i * 4 + 3] = (e[15] + s * e[12 + r]) * k;
    }
    return this;
  }
  intersectsSphere({ center: c, radius }) { const p = this.planes; for (let i = 0; i < 24; i += 4) if (p[i] * c.x + p[i + 1] * c.y + p[i + 2] * c.z + p[i + 3] < -radius) return false; return true; }
}
