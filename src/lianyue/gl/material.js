// 常數、材質、貼圖與繪圖目標。這裡只有資料；GPU 資源由渲染器建立，dispose() 時通知它釋放。
import { Color } from './math.js';
import { PLAIN_VERTEX } from './glsl.js';

export const FrontSide = 0, BackSide = 1, DoubleSide = 2;
export const NormalBlending = 'normal', AdditiveBlending = 'add', CustomBlending = 'custom';
export const NoToneMapping = 'none', PCFSoftShadowMap = 'pcf-soft', NoColorSpace = '', SRGBColorSpace = 'srgb';
// 會直接交給 WebGL 的，值就是 WebGL 的列舉，不需要對照表
export const ZeroFactor = 0, OneFactor = 1, SrcAlphaFactor = 0x0302, OneMinusSrcAlphaFactor = 0x0303;
export const NearestFilter = 0x2600, LinearFilter = 0x2601, LinearMipmapLinearFilter = 0x2703, RepeatWrapping = 0x2901, ClampToEdgeWrapping = 0x812F;
export const RGBAFormat = 0x1908, UnsignedByteType = 0x1401, FloatType = 0x1406, HalfFloatType = 0x140B;

/** 可釋放的資源：渲染器以 'dispose' 事件得知要刪掉對應的 GPU 物件 */
export class Disposable {
  #on = new Set();
  addEventListener(type, f) { if (type === 'dispose') this.#on.add(f); }
  removeEventListener(type, f) { this.#on.delete(f); }
  dispose() { for (const f of [...this.#on]) f({ type: 'dispose', target: this }); }
}
let nextId = 1;
const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : 'm' + nextId + '-' + Math.random().toString(36).slice(2)); // 非 https 的區網預覽沒有 randomUUID

class Material extends Disposable {
  constructor() {
    super(); this.uuid = uid(); this.id = nextId++; this.version = 0; this.name = ''; this.userData = {}; this.isMaterial = true; this.type = 'Material'; this.visible = true;
    this.side = FrontSide; this.transparent = false; this.opacity = 1; this.blending = NormalBlending; this.blendSrc = SrcAlphaFactor; this.blendDst = OneMinusSrcAlphaFactor;
    this.depthTest = true; this.depthWrite = true; this.colorWrite = true; this.polygonOffset = false; this.polygonOffsetFactor = 0; this.polygonOffsetUnits = 0; this.wireframe = false;
    this.glow = false; // 自己發光的實體（靈晶、流光）；宿主的 hostLight 以 HOST_GLOW 得知
    this.isEffect = true; // 半透明時是光效還是實體（薄紗、靈晶）；宿主的 hostVisible 以 HOST_EFFECT 得知，實體不該做柔邊
    this.defines = {}; this.uniforms = {}; this.vertexShader = PLAIN_VERTEX; this.fragmentShader = 'void main(){ gl_FragColor = vec4(1.); }';
    /** 編譯前可改寫 { vertexShader, fragmentShader, uniforms } */
    this.onBeforeCompile = null;
  }
  set needsUpdate(v) { if (v) this.version++; }
  setValues(o = {}) { for (const [k, v] of Object.entries(o)) if (v !== undefined) this[k] = v; return this; }
  /** 內容由程式快取以最終原始碼判斷，這個鍵只為相容既有呼叫端 */
  customProgramCacheKey() { return ''; }
  clone() { const m = new this.constructor(); for (const k of ['name', 'side', 'transparent', 'opacity', 'blending', 'blendSrc', 'blendDst', 'depthTest', 'depthWrite', 'colorWrite', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'wireframe', 'isEffect', 'glow', 'vertexShader', 'fragmentShader', 'onBeforeCompile']) m[k] = this[k]; m.defines = { ...this.defines }; for (const [k, u] of Object.entries(this.uniforms)) m.uniforms[k] = { value: u.value?.clone && !u.value.isTexture ? u.value.clone() : u.value }; m.userData = { ...this.userData }; return m; }
}
export class ShaderMaterial extends Material { constructor(o) { super(); this.type = 'ShaderMaterial'; this.isShaderMaterial = true; this.setValues(o); } }
/** 不受光的純色 */
export class MeshBasicMaterial extends Material {
  constructor({ color = 0xffffff, ...o } = {}) {
    super(); this.type = 'MeshBasicMaterial'; this.color = new Color(color); this.uniforms = { gxTint: { value: this.color }, gxAlpha: { value: 1 } }; this.fragmentShader = 'uniform vec3 gxTint; uniform float gxAlpha; void main(){ gl_FragColor = vec4(gxTint, gxAlpha);\n#use <color_out>\n}'; this.setValues(o);
  }
  get opacity() { return this.uniforms?.gxAlpha?.value ?? 1; } set opacity(v) { if (this.uniforms?.gxAlpha) this.uniforms.gxAlpha.value = v; }
  clone() { const m = super.clone(); m.color = m.uniforms.gxTint.value; return m; }
}
/** 只求深度：薄紗預繪與陰影用 */
export class MeshDepthMaterial extends Material { constructor(o) { super(); this.type = 'MeshDepthMaterial'; this.fragmentShader = 'void main(){ gl_FragColor = vec4(gl_FragCoord.zzz, 1.); }'; this.setValues(o); } }

export class Texture extends Disposable {
  constructor(image = null) {
    super(); this.uuid = uid(); this.isTexture = true; this.image = image; this.version = 0; this.colorSpace = NoColorSpace; this.wrapS = this.wrapT = ClampToEdgeWrapping; this.magFilter = LinearFilter; this.minFilter = LinearMipmapLinearFilter;
    this.anisotropy = 1; this.generateMipmaps = true; this.flipY = true; this.format = RGBAFormat; this.type = UnsignedByteType;
  }
  set needsUpdate(v) { if (v) this.version++; }
}
export class CanvasTexture extends Texture { constructor(canvas) { super(canvas); this.needsUpdate = true; } }
/** 現用現畫的畫布貼圖：上傳那一刻才執行 draw(ctx, w, h) 並立刻放掉畫布，記憶體裡不留原稿；context 還原或另一個渲染器要用時再畫一次。
 *  w、h 是作畫座標的大小，tw、th 是實際像素 */
export class BakedTexture extends Texture {
  constructor(w, h, tw, th, draw) { super(null); this.w = w; this.h = h; this.tw = tw; this.th = th; this.draw = draw; this.needsUpdate = true; }
  /** 畫成 tw×th（可指定別的大小：貼圖陣列要每層一樣大） */
  bake(tw = this.tw, th = this.th) { const c = document.createElement('canvas'); c.width = tw; c.height = th; const x = c.getContext('2d'); if (tw !== this.w || th !== this.h) x.scale(tw / this.w, th / this.h); this.draw(x, this.w, this.h); return c; }
}
/** 貼圖陣列（sampler2DArray）：layers 為 BakedTexture，各層畫成同一個大小 */
export class ArrayTexture extends Texture {
  constructor(layers, size) { super(null); this.isArrayTexture = true; this.layers = layers; this.size = size; this.needsUpdate = true; for (const k of ['colorSpace', 'anisotropy']) this[k] = layers[0][k]; this.wrapS = this.wrapT = layers.some((t) => t.wrapS === RepeatWrapping) ? RepeatWrapping : ClampToEdgeWrapping; }
}
export class DataTexture extends Texture {
  constructor(data, width, height, format = RGBAFormat, type = UnsignedByteType) { super({ data, width, height }); this.format = format; this.type = type; this.magFilter = this.minFilter = NearestFilter; this.generateMipmaps = false; this.flipY = false; }
}
/** 包住宿主引擎既有的 WebGLTexture，只綁定、不上傳也不釋放。target 預設 TEXTURE_2D */
export class ExternalTexture extends Texture { constructor(handle, target = 0x0DE1, sampler = null) { super(); this.handle = handle; this.target = target; this.sampler = sampler; } }

/** 離屏繪圖目標。samples > 1 時先畫進多重取樣緩衝，畫完解析到 texture */
export class WebGLRenderTarget extends Disposable {
  constructor(width = 1, height = 1, { type = UnsignedByteType, samples = 0, depthBuffer = true, minFilter = LinearFilter, magFilter = LinearFilter } = {}) {
    super(); this.isRenderTarget = true; this.width = width; this.height = height; this.samples = samples; this.depthBuffer = depthBuffer; const t = this.texture = new Texture(); Object.assign(t, { type, minFilter, magFilter, generateMipmaps: false, flipY: false }); t.renderTarget = this;
  }
  setSize(w, h) { if (w === this.width && h === this.height) return; this.width = w; this.height = h; this.dispose(); }
  clone() { return new WebGLRenderTarget(this.width, this.height, { type: this.texture.type, samples: this.samples, depthBuffer: this.depthBuffer, minFilter: this.texture.minFilter, magFilter: this.texture.magFilter }); }
}
