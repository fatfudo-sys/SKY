// 後處理與倒影：合成鏈、全螢幕著色、泛光、輸出、平面反射。
import { Vector2, Vector3, Matrix4 } from './math.js';
import { ShaderMaterial, WebGLRenderTarget, HalfFloatType, CustomBlending, OneFactor } from './material.js';
import { Mesh, MatrixCamera } from './scene.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/** 後處理鏈。目標 1 負責畫場景（可多重取樣），目標 2 供全螢幕步驟輪替，不必多重取樣也不必深度 */
export class Composer {
  constructor(renderer, target) {
    this.renderer = renderer; this.renderTarget1 = target; this.renderTarget2 = target.clone(); Object.assign(this.renderTarget2, { samples: 0, depthBuffer: false }); this.passes = []; this.#w = target.width; this.#h = target.height; this.#dpr = 1;
  }
  #w; #h; #dpr;
  addPass(p) { this.passes.push(p); p.setSize(this.renderTarget1.width, this.renderTarget1.height); }
  setPixelRatio(r) { this.#dpr = r; this.setSize(this.#w, this.#h); }
  setSize(w, h) { this.#w = w; this.#h = h; const x = Math.floor(w * this.#dpr), y = Math.floor(h * this.#dpr); this.renderTarget1.setSize(x, y); this.renderTarget2.setSize(x, y); for (const p of this.passes) p.setSize(x, y); }
  /** 每步讀 src；會產生新畫面的（swap）寫到 dst 後兩者對調，最後一步直接寫到畫布 */
  render() {
    const on = this.passes.filter((p) => p.enabled); let src = this.renderTarget1, dst = this.renderTarget2;
    on.forEach((p, i) => { p.render(this.renderer, src, i === on.length - 1 ? null : dst); if (p.swap) [src, dst] = [dst, src]; });
  }
  dispose() { this.renderTarget1.dispose(); this.renderTarget2.dispose(); for (const p of this.passes) p.dispose(); }
}
class Pass { enabled = true; swap = true; setSize() {} render() {} dispose() {} }

export class RenderPass extends Pass {
  constructor(scene, camera) { super(); this.scene = scene; this.camera = camera; this.swap = false; }
  render(R, src) { R.setRenderTarget(src); R.render(this.scene, this.camera); R.setRenderTarget(null); }
}
/** shader: { name, uniforms, vertexShader, fragmentShader }；上一步的畫面放在 tDiffuse */
export class ShaderPass extends Pass {
  constructor({ name = 'pass', uniforms, vertexShader = VS, fragmentShader }) { super(); this.material = new ShaderMaterial({ name, uniforms, vertexShader, fragmentShader }); this.uniforms = uniforms; }
  render(R, src, dst) { if (this.uniforms.tDiffuse) this.uniforms.tDiffuse.value = src.texture; R.quad(this.material, dst); }
  dispose() { this.material.dispose(); }
}
/** 線性 → sRGB，輸出到畫布。直接轉換而不用 colorspace_fragment：那裡會再套一次宿主的霧 */
export class EncodePass extends ShaderPass {
  constructor() { super({ name: 'output', uniforms: { tDiffuse: { value: null } }, fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(gxEncode(c.rgb), c.a); }' }); }
}

/** 泛光：光暈由一串逐級放大一倍的柔光疊成，每個倍頻程（octave）分到差不多的光量，所以近處銳利、遠處綿長。
 *  亮部縮到半解析度後一路減半（縮小），再由最粗的一層往回放大、沿途加進上一層。縮小與放大都只取四個對角點：
 *  縮小時點在 ±¾ 像素，藉硬體線性過濾等於 1-3-3-1 的二項式權重；放大時點在 ±½ 像素，把線性放大的菱形稜線抹平。
 *  strength 強度；radius 0..1（愈大，光愈往外圈移，總量不變）；threshold 亮度門檻（線性） */
const OCTAVES = 7, SPREAD = 3.8; // SPREAD：strength 為 1 時，暈開的總光量是亮部的幾倍（調校值）
const tap4 = (o) => new ShaderMaterial({ name: 'bloom_tap', uniforms: { tSrc: { value: null }, uStep: { value: new Vector2() }, uGain: { value: 1 } }, vertexShader: VS, ...o,
  fragmentShader: 'uniform sampler2D tSrc; uniform vec2 uStep; uniform float uGain; varying vec2 vUv; void main(){ vec2 d = vec2(uStep.x, -uStep.y); gl_FragColor = vec4((texture2D(tSrc, vUv + uStep).rgb + texture2D(tSrc, vUv - uStep).rgb + texture2D(tSrc, vUv + d).rgb + texture2D(tSrc, vUv - d).rgb) * (.25 * uGain), 0.); }' });
export class BloomPass extends Pass {
  constructor(size, strength = .4, radius = .5, threshold = 1) {
    super(); this.swap = false; Object.assign(this, { strength, radius, threshold });
    /** [0] 半解析度（亮部，最後兼作放大的中繼），之後每層減半 */
    this.levels = Array.from({ length: OCTAVES + 1 }, () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }));
    this.pick = new ShaderMaterial({ name: 'bloom_pick', uniforms: { tSrc: { value: null }, uT: { value: threshold } }, vertexShader: VS, fragmentShader: 'uniform sampler2D tSrc; uniform float uT; varying vec2 vUv; void main(){ vec3 c = texture2D(tSrc, vUv).rgb; gl_FragColor = vec4(c * clamp((dot(c, vec3(.2126, .7152, .0722)) - uT) * 100., 0., 1.), 1.); }' }); // 門檻之上 0.01 內漸入，邊緣才不閃爍
    this.copy = tap4(); this.add = tap4({ transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor }); this.setSize(size.x, size.y);
  }
  setSize(w, h) { for (const l of this.levels) l.setSize(w = Math.max(1, Math.round(w / 2)), h = Math.max(1, Math.round(h / 2))); }
  render(R, src) {
    const L = this.levels, tap = (m, from, to, d, gain = 1) => { const u = m.uniforms; u.tSrc.value = from.texture; u.uStep.value.set(d / from.width, d / from.height); u.uGain.value = gain; R.quad(m, to); };
    this.pick.uniforms.tSrc.value = src.texture; this.pick.uniforms.uT.value = this.threshold; R.quad(this.pick, L[0]);
    for (let i = 1; i < L.length; i++) tap(this.copy, L[i - 1], L[i], .75);
    const tilt = .7 + .6 * this.radius; let total = 0; for (let i = 0; i < OCTAVES; i++) total = total * tilt + 1; // 相鄰兩層的光量比；total 為各層總和，用來讓 radius 不影響總亮度
    for (let i = L.length - 1; i > 1; i--) tap(this.add, L[i], L[i - 1], .5, tilt);
    tap(this.copy, L[1], L[0], .5); tap(this.add, L[0], src, .5, SPREAD * this.strength / total);
  }
  dispose() { for (const x of [...this.levels, this.pick, this.copy, this.add]) x.dispose(); }
}

/** 平面鏡（幾何本身的 +Z 面）。shader 會拿到 tDiffuse（倒影）與 textureMatrix（本地座標 → 倒影貼圖） */
export class Reflector extends Mesh {
  constructor(geometry, { textureWidth = 512, textureHeight = 512, clipBias = 0, multisample = 4, shader }) {
    super(geometry, null); const rt = this.target = new WebGLRenderTarget(textureWidth, textureHeight, { type: HalfFloatType, samples: multisample }), cam = new MatrixCamera(), toTex = new Matrix4();
    this.material = new ShaderMaterial({ name: shader.name, uniforms: { ...shader.uniforms, tDiffuse: { value: rt.texture }, textureMatrix: { value: toTex } }, vertexShader: shader.vertexShader, fragmentShader: shader.fragmentShader });
    const n = new Vector3(), p = new Vector3(), eye = new Vector3(), V = new Matrix4(), P = new Matrix4(), M = new Matrix4();
    this.onBeforeRender = (R, scene, camera) => {
      const e = this.matrixWorld.elements; n.set(e[8], e[9], e[10]).normalize(); p.setFromMatrixPosition(this.matrixWorld); const d = -n.dot(p); if (n.dot(eye.setFromMatrixPosition(camera.matrixWorld)) + d <= 0) return; // 從背面看不到倒影
      // 鏡射世界再看：V·M。左右再翻一次，讓視圖矩陣仍是純旋轉，面向與視空間法線的正負才和一般相機一致；貼圖座標用同一組矩陣，翻轉自然抵銷
      M.set(1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, -2 * d * n.x, -2 * n.y * n.x, 1 - 2 * n.y * n.y, -2 * n.y * n.z, -2 * d * n.y, -2 * n.z * n.x, -2 * n.z * n.y, 1 - 2 * n.z * n.z, -2 * d * n.z, 0, 0, 0, 1);
      V.makeScale(-1, 1, 1).multiply(camera.matrixWorldInverse).multiply(M); const q = P.copy(camera.projectionMatrix).elements; q[8] = -q[8]; q[12] = -q[12]; // 偏心視錐（畫面讓位給面板時）也要跟著左右翻
      // 水面以下的東西不能入鏡：把近平面換成水面（Lengyel 斜近平面）。c 為視空間平面、w 為視錐對角的遠端點
      const v = V.elements, c = [0, 1, 2].map((k) => v[k] * n.x + v[k + 4] * n.y + v[k + 8] * n.z), cw = d - (c[0] * v[12] + c[1] * v[13] + c[2] * v[14]) + clipBias;
      toTex.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(P).multiply(V).multiply(this.matrixWorld);
      if (q[15] === 0) { const x = (Math.sign(c[0]) + q[8]) / q[0], y = (Math.sign(c[1]) + q[9]) / q[5], w = (1 + q[10]) / q[14], k = 2 / (c[0] * x + c[1] * y - c[2] + cw * w); q[2] = c[0] * k; q[6] = c[1] * k; q[10] = c[2] * k + 1; q[14] = cw * k; }
      cam.setMatrices(V, P); const old = R.getRenderTarget(), was = this.visible; this.visible = false; R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(old); this.visible = was;
    };
  }
  dispose() { this.target.dispose(); this.material.dispose(); }
}
