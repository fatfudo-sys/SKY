// 場景圖：節點變換、骨架、相機、燈光。只有資料與矩陣運算，不碰 WebGL。
import { Vector2, Vector3, Quaternion, Matrix4, liveEuler } from './math.js';
import { Disposable } from './material.js';

const _v = new Vector3(), _w = new Vector3(), _u = new Vector3(), _s = new Vector3(), _q = new Quaternion(), _m = new Matrix4();
let nextId = 1;

/** 分層：32 個位元。相機與物件有任一共同層才會畫；節點不在層內不影響子節點 */
export class Layers {
  constructor(mask = 1) { this.mask = mask; }
  set(n) { this.mask = 1 << n; }
  enable(n) { this.mask |= 1 << n; }
  disable(n) { this.mask &= ~(1 << n); }
  test(l) { return (this.mask & l.mask) !== 0; }
}

export class Object3D {
  constructor() {
    this.id = nextId++; this.isObject3D = true; this.name = ''; this.parent = null; this.children = []; this.userData = {};
    this.position = new Vector3(); this.quaternion = new Quaternion(); this.rotation = liveEuler(this.quaternion); this.scale = new Vector3(1, 1, 1); this.up = new Vector3(0, 1, 0);
    this.matrix = new Matrix4(); this.matrixWorld = new Matrix4(); this.matrixAutoUpdate = true; this.matrixWorldNeedsUpdate = false;
    this.layers = new Layers(); this.visible = true; this.renderOrder = 0; this.frustumCulled = true; this.castShadow = false; this.receiveShadow = false;
  }
  /** 每次繪製前、綁定目標之前呼叫（倒影在這裡先畫好自己的貼圖）。(renderer, scene, camera) */
  onBeforeRender() {}

  add(...list) { for (const o of list) { if (o === this) throw new Error('不能把節點加到自己底下'); o.parent?.remove(o); o.parent = this; this.children.push(o); } return this; }
  remove(...list) { for (const o of list) { const i = this.children.indexOf(o); if (i >= 0) { this.children.splice(i, 1); o.parent = null; } } return this; }
  removeFromParent() { this.parent?.remove(this); return this; }
  traverse(f) { f(this); for (const c of this.children) c.traverse(f); }

  updateMatrix() { this.matrix.compose(this.position, this.quaternion, this.scale); this.matrixWorldNeedsUpdate = true; }
  /** 自己的世界矩陣（父節點須已是最新） */
  _toWorld() { this.parent ? this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix) : this.matrixWorld.copy(this.matrix); }
  /** 往下更新整棵樹。只有「自己動過」或「上層動過」的節點才重算世界矩陣；關掉 matrixAutoUpdate 的節點改過 matrix 後要自己把 matrixWorldNeedsUpdate 設為 true */
  updateMatrixWorld(parentMoved = false) {
    if (this.matrixAutoUpdate) this.updateMatrix(); const moved = parentMoved || this.matrixWorldNeedsUpdate;
    if (moved) { this.matrixWorldNeedsUpdate = false; this._toWorld(); } for (const c of this.children) c.updateMatrixWorld(moved);
  }
  /** 只更新這個節點：parents 先更新所有祖先，children 連同子孫 */
  updateWorldMatrix(parents, children) {
    if (parents) this.parent?.updateWorldMatrix(true, false); if (this.matrixAutoUpdate) this.updateMatrix(); this._toWorld();
    if (children) for (const c of this.children) c.updateWorldMatrix(false, true);
  }
  localToWorld(v) { this.updateWorldMatrix(true, false); return v.applyMatrix4(this.matrixWorld); }
  worldToLocal(v) { this.updateWorldMatrix(true, false); return v.applyMatrix4(_m.copy(this.matrixWorld).invert()); }
  getWorldPosition(out) { this.updateWorldMatrix(true, false); return out.setFromMatrixPosition(this.matrixWorld); }
  getWorldQuaternion(out) { this.updateWorldMatrix(true, false); this.matrixWorld.decompose(_v, out, _s); return out; }
  getWorldScale(out) { this.updateWorldMatrix(true, false); this.matrixWorld.decompose(_v, _q, out); return out; }
  /** 物件的 +Z 方向（相機覆寫為 -Z） */
  getWorldDirection(out) { this.updateWorldMatrix(true, false); const e = this.matrixWorld.elements; return out.set(e[8], e[9], e[10]).normalize(); }
  /** 物件以 +Z 朝向目標；相機與燈光以 -Z 朝向目標。(Vector3) 或 (x, y, z)，皆為世界座標。
   *  把「往目標的方向」與 up 都換到父節點的座標系，在那裡求出的旋轉就直接是自己的 quaternion */
  lookAt(x, y, z) {
    x.isVector3 ? _w.copy(x) : _w.set(x, y, z); this.updateWorldMatrix(true, false); _w.sub(_v.setFromMatrixPosition(this.matrixWorld)); if (this.isCamera || this.isLight) _w.negate(); _u.copy(this.up);
    if (this.parent) { this.parent.matrixWorld.decompose(_v, _q, _s); _q.invert(); _w.applyQuaternion(_q); _u.applyQuaternion(_q); } this.quaternion.setFromRotationMatrix(_m.lookAt(_w, _v.set(0, 0, 0), _u));
  }
}
export class Group extends Object3D { constructor() { super(); this.isGroup = true; } }
/** background：Color 或 null */
export class Scene extends Object3D { constructor() { super(); this.isScene = true; this.background = null; } }
export class Bone extends Object3D { constructor() { super(); this.isBone = true; } }

/** 骨架。bones 可以是任何節點；boneInverses 為各骨靜止姿勢世界矩陣的逆 */
export class Skeleton extends Disposable {
  constructor(bones, boneInverses) { super(); if (bones.length !== boneInverses.length) throw new Error('骨骼與靜止矩陣數量不符'); this.bones = bones; this.boneInverses = boneInverses; this.boneMatrices = new Float32Array(bones.length * 16); }
  update() { for (let i = 0; i < this.bones.length; i++) _m.multiplyMatrices(this.bones[i].matrixWorld, this.boneInverses[i]).toArray(this.boneMatrices, i * 16); }
}

export class Mesh extends Object3D {
  constructor(geometry, material) { super(); this.isMesh = true; this.geometry = geometry; this.material = material; this.updateMorphTargets(); }
  /** 依幾何的形變目標重設權重與名稱表 */
  updateMorphTargets() { const M = this.geometry?.morphAttributes?.position; if (!M?.length) return; this.morphTargetInfluences = M.map(() => 0); this.morphTargetDictionary = Object.fromEntries(M.map((a, i) => [a.name || String(i), i])); }
}
export class SkinnedMesh extends Mesh {
  constructor(geometry, material) { super(geometry, material); this.isSkinnedMesh = true; this.bindMode = 'attached'; this.bindMatrix = new Matrix4(); this.bindMatrixInverse = new Matrix4(); this.skeleton = null; }
  /** attached：頂點由骨骼直接帶到世界座標，網格自己的變換不會重複作用；detached：網格可另外擺放 */
  bind(skeleton, bindMatrix = this.matrixWorld) { this.skeleton = skeleton; this.bindMatrix.copy(bindMatrix); this.bindMatrixInverse.copy(bindMatrix).invert(); }
  updateMatrixWorld(force) { super.updateMatrixWorld(force); this.bindMatrixInverse.copy(this.bindMode === 'attached' ? this.matrixWorld : this.bindMatrix).invert(); }
}
export class Points extends Object3D { constructor(geometry, material) { super(); this.isPoints = true; this.geometry = geometry; this.material = material; } }

/* ---------- 相機 ---------- */
class Camera extends Object3D {
  constructor() { super(); this.isCamera = true; this.matrixWorldInverse = new Matrix4(); this.projectionMatrix = new Matrix4(); this.projectionMatrixInverse = new Matrix4(); this.view = null; }
  _toWorld() { super._toWorld(); this.matrixWorldInverse.copy(this.matrixWorld).invert(); }
  getWorldDirection(out) { return super.getWorldDirection(out).negate(); }
  /** 只畫整個畫面（fullW×fullH）中 (x, y) 起的 w×h 一塊；用來把主體讓到面板旁 */
  setViewOffset(fullWidth, fullHeight, offsetX, offsetY, width, height) { this.view = { enabled: true, fullWidth, fullHeight, offsetX, offsetY, width, height }; this.updateProjectionMatrix(); }
  clearViewOffset() { if (this.view) this.view.enabled = false; this.updateProjectionMatrix(); }
  /** 近平面邊界套上 view 的裁切 */
  _window(l, r, t, b) { const v = this.view; if (!v?.enabled) return [l, r, t, b]; const w = (r - l) / v.fullWidth, h = (t - b) / v.fullHeight; l += v.offsetX * w; t -= v.offsetY * h; return [l, l + v.width * w, t, t - v.height * h]; }
}
export class PerspectiveCamera extends Camera {
  /** fov 為垂直視角（度） */
  constructor(fov = 40, aspect = 1, near = 0.05, far = 100) { super(); this.isPerspectiveCamera = true; this.fov = fov; this.aspect = aspect; this.near = near; this.far = far; this.updateProjectionMatrix(); }
  updateProjectionMatrix() { const h = this.near * Math.tan(this.fov * Math.PI / 360), w = h * this.aspect; this.projectionMatrix.makePerspective(...this._window(-w, w, h, -h), this.near, this.far); this.projectionMatrixInverse.copy(this.projectionMatrix).invert(); }
}
export class OrthographicCamera extends Camera {
  constructor(left = -1, right = 1, top = 1, bottom = -1, near = 0, far = 10) { super(); this.isOrthographicCamera = true; Object.assign(this, { left, right, top, bottom, near, far }); this.updateProjectionMatrix(); }
  updateProjectionMatrix() { this.projectionMatrix.makeOrthographic(...this._window(this.left, this.right, this.top, this.bottom), this.near, this.far); this.projectionMatrixInverse.copy(this.projectionMatrix).invert(); }
}
/** 直接給矩陣的相機：宿主引擎的視角、倒影的鏡射視角都用它。view 必須是剛體變換 */
export class MatrixCamera extends Camera {
  constructor() { super(); this.matrixAutoUpdate = false; }
  /** view、projection：Matrix4 或 16 個元素的陣列（欄優先） */
  setMatrices(view, projection) {
    this.matrixWorldInverse.fromArray(view.elements || view); this.projectionMatrix.fromArray(projection.elements || projection); this.projectionMatrixInverse.copy(this.projectionMatrix).invert(); this.matrixWorld.copy(this.matrixWorldInverse).invert(); this.matrix.copy(this.matrixWorld);
    this.isOrthographicCamera = this.projectionMatrix.elements[15] === 1; this.isPerspectiveCamera = !this.isOrthographicCamera; return this;
  }
  updateMatrixWorld() {} updateWorldMatrix() {} // 矩陣已由外部給定
}

/* ---------- 燈光 ---------- */
/** 平行光。光照方向由材質的 uniform 決定，這裡只負責投影：由 position 朝 target 拍深度圖，預設範圍剛好罩住一個角色 */
export class DirectionalLight extends Object3D {
  constructor(color, intensity = 1) { super(); this.isLight = this.isDirectionalLight = true; this.color = color; this.intensity = intensity; this.position.set(0, 1, 0); this.target = new Object3D(); this.shadow = { camera: new OrthographicCamera(-1.25, 1.25, 1.25, -1.25, 0.1, 10), mapSize: new Vector2(1024, 1024), bias: 0, normalBias: 0, matrix: new Matrix4() }; }
  /** 對準目標並更新「世界 → 陰影貼圖 0..1」矩陣 */
  updateShadow() {
    const { camera: c, matrix } = this.shadow; c.position.setFromMatrixPosition(this.matrixWorld); c.lookAt(_s.setFromMatrixPosition(this.target.matrixWorld)); c.updateMatrixWorld(); c.updateProjectionMatrix();
    matrix.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); return c;
  }
}
