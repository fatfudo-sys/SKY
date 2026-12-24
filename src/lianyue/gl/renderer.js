// WebGL2 渲染器：把場景圖畫到畫布、離屏目標，或宿主引擎的 framebuffer。
// 一次 render：更新矩陣 → 收集可見物件 → 陰影 → onBeforeRender（倒影）→ 綁目標 → 不透明 → 半透明 → 解析多重取樣。
// 會畫到別處的工作全部排在綁定主目標之前：行動裝置的圖塊式顯卡中途切換目標要整張存回再載入，既慢又曾造成黑屏。
import { Matrix4, Frustum, Sphere, Vector3, linearToSrgb } from './math.js';
import { FrontSide, BackSide, DoubleSide, AdditiveBlending, NormalBlending, OneFactor, PCFSoftShadowMap, NoToneMapping, SRGBColorSpace, LinearMipmapLinearFilter, FloatType, MeshDepthMaterial } from './material.js';
import { BufferGeometry, Float32BufferAttribute } from './geometry.js';
import { MatrixCamera, Layers, Mesh, Object3D } from './scene.js';
import { buildSource, getHost } from './glsl.js';

const G = { // 用到的 WebGL 列舉；常數化後在熱迴圈裡不必查 context 的屬性
  TEX2D: 0x0DE1, TEX0: 0x84C0, FBO: 0x8D40, READ: 0x8CA8, DRAW: 0x8CA9, RBO: 0x8D41, ARRAY: 0x8892, ELEMENT: 0x8893, CULL: 0x0B44, BLEND: 0x0BE2, DEPTH: 0x0B71, OFFSET: 0x8037, SCISSOR: 0x0C11, STENCIL: 0x0B90,
};
const mul = (a, b, o) => { for (let c = 0; c < 16; c += 4) { const x = b[c], y = b[c + 1], z = b[c + 2], w = b[c + 3]; for (let r = 0; r < 4; r++) o[c + r] = a[r] * x + a[r + 4] * y + a[r + 8] * z + a[r + 12] * w; } return o; };
const det3 = (e) => e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]);
/** 法線矩陣＝左上 3×3 的反轉置，即各欄兩兩外積除以行列式 */
function normalMatrix(e, o) { const k = 1 / (det3(e) || 1), X = (i, a, b) => { o[i] = (e[a + 1] * e[b + 2] - e[a + 2] * e[b + 1]) * k; o[i + 1] = (e[a + 2] * e[b] - e[a] * e[b + 2]) * k; o[i + 2] = (e[a] * e[b + 1] - e[a + 1] * e[b]) * k; }; X(0, 4, 8); X(3, 8, 0); X(6, 0, 4); return o; }

/* ---------- uniform 型別：[每元素分量數, 上傳方法, 暫存陣列, 是否矩陣] ---------- */
const F = Float32Array, I = Int32Array, TYPES = { 0x1406: [1, 'uniform1fv', F], 0x8B50: [2, 'uniform2fv', F], 0x8B51: [3, 'uniform3fv', F], 0x8B52: [4, 'uniform4fv', F], 0x1404: [1, 'uniform1iv', I], 0x8B56: [1, 'uniform1iv', I], 0x1405: [1, 'uniform1uiv', Uint32Array], 0x8B53: [2, 'uniform2iv', I], 0x8B54: [3, 'uniform3iv', I], 0x8B55: [4, 'uniform4iv', I], 0x8B5A: [4, 'uniformMatrix2fv', F, true], 0x8B5B: [9, 'uniformMatrix3fv', F, true], 0x8B5C: [16, 'uniformMatrix4fv', F, true] };
/** 取樣器型別 → 綁定點；綁定點 → 查詢用的列舉 */
const SAMPLERS = { 0x8B5E: 0x0DE1, 0x8B62: 0x0DE1, 0x8B60: 0x8513, 0x8DC1: 0x8C1A, 0x8DC4: 0x8C1A, 0x8B5F: 0x806F, 0x8DCA: 0x0DE1, 0x8DD2: 0x0DE1 }, BINDING = { 0x0DE1: 0x8069, 0x8513: 0x8514, 0x8C1A: 0x8C1D, 0x806F: 0x806A };
/** 把 JS 值攤平寫進 out[i..]，回傳下一個位置。接受數字、布林、向量、顏色、矩陣、陣列（可巢狀） */
function flat(v, out, i, n) {
  if (typeof v === 'number') { out[i] = v; return i + 1; } if (typeof v === 'boolean') { out[i] = v ? 1 : 0; return i + 1; } if (v == null) return i + n;
  if (v.elements) v = v.elements; if (typeof v.length === 'number') { for (let k = 0; k < v.length && i < out.length; k++) i = flat(v[k], out, i, n); return i; }
  if (v.isColor) { out[i] = v.r; out[i + 1] = v.g; out[i + 2] = v.b; return i + n; }
  out[i] = v.x; if (n > 1) out[i + 1] = v.y; if (n > 2) out[i + 2] = v.z; if (n > 3) out[i + 3] = v.w; return i + n;
}

/* ---------- 程式 ---------- */
class Program {
  constructor(gl, name, key, vs, fs) {
    this.gl = gl; this.name = name; this.key = key; this.refs = 0; this.geos = new Set(); this.src = [vs, fs]; this.ready = false; this.ok = true; this.id = Program.next++;
    this.sh = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((t, i) => { const s = gl.createShader(t); gl.shaderSource(s, this.src[i]); gl.compileShader(s); return s; });
    const p = this.handle = gl.createProgram(); this.sh.forEach((s) => gl.attachShader(p, s)); gl.bindAttribLocation(p, 0, 'position'); gl.linkProgram(p); // 這裡不查結果：讓驅動並行編譯，第一次使用才等
  }
  static next = 1;
  /** 第一次使用時取得連結結果與參數表 */
  init() {
    if (this.ready) return this.ok; const { gl, handle: p } = this; this.ready = true;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { this.ok = false; if (!gl.isContextLost()) { this.log = (gl.getProgramInfoLog(p) || '') + ' ' + this.sh.map((s) => gl.getShaderInfoLog(s) || '').join(' '); console.error('[gl] 著色器編譯失敗', this.name, gl.getProgramInfoLog(p), ...this.sh.map((s, i) => { const log = gl.getShaderInfoLog(s); if (!log) return ''; const L = this.src[i].split('\n'), n = +(/\d+:(\d+)/.exec(log)?.[1] || 1); return `${i ? 'fragment' : 'vertex'}: ${log}\n${L.slice(Math.max(0, n - 4), n + 3).map((x, k) => `${Math.max(0, n - 4) + k + 1}: ${x}`).join('\n')}`; })); } return false; }
    this.uniforms = []; this.attributes = []; this.samplers = 0; for (const [n, b] of Object.entries(getHost().blocks)) { const i = gl.getUniformBlockIndex(p, n); if (i !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, i, b); }
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const u = gl.getActiveUniform(p, i), loc = gl.getUniformLocation(p, u.name); if (!loc) continue; const name = u.name.replace(/\[0\]$/, ''), target = SAMPLERS[u.type], e = { name, loc, size: u.size, sys: SYSTEM.has(name) };
      if (target) { e.target = target; e.unit = this.samplers; this.samplers += u.size; e.compare = u.type === 0x8B62; e.base = -1; } else { if (!TYPES[u.type]) throw new Error(`不支援的 uniform 型別：${name}`); const [n, fn, Arr, mat] = TYPES[u.type]; Object.assign(e, { n, fn, mat, value: new Arr(n * u.size), last: null }); }
      this.uniforms.push(e);
    }
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i < n; i++) { const { name } = gl.getActiveAttrib(p, i), loc = gl.getAttribLocation(p, name); if (loc >= 0) this.attributes.push({ name, loc }); } // gl_VertexID 也會列出，但沒有位置
    this.sys = this.uniforms.filter((e) => e.sys); this.user = this.uniforms.filter((e) => !e.sys); this.sh.forEach((s) => gl.deleteShader(s)); return true;
  }
  /** 值沒變就不上傳 */
  put(e, v) {
    flat(v, e.value, 0, e.n); const a = e.value, b = e.last; if (b) { let i = 0; while (i < a.length && a[i] === b[i]) i++; if (i === a.length) return; b.set(a); } else e.last = a.slice();
    e.mat ? this.gl[e.fn](e.loc, false, a) : this.gl[e.fn](e.loc, a);
  }
}
/** 由渲染器逐物件提供的 uniform；其餘向材質與宿主要 */
const SYSTEM = new Set(['modelMatrix', 'modelViewMatrix', 'normalMatrix', 'viewMatrix', 'projectionMatrix', 'cameraPosition', 'isOrthographic', 'gxBones', 'gxBind', 'gxBindInv', 'gxMorphMap', 'gxMorphK', 'gxMorphLen', 'gxShadowMap', 'gxShadowMatrix', 'gxShadow', 'gxSRGB', 'gxClipToWorld', 'gxViewport']);

export class WebGLRenderer {
  #lost = false; #dpr = 1; #w = 0; #h = 0; #anim = 0; #target = null; #depth = 0; #frame = 0; #screen = null; #dead = false; #owned = new Set();
  /** { canvas, antialias, powerPreference, preserveDrawingBuffer } 自建 context；{ gl } 借用宿主的 WebGL2 context：不改畫布尺寸、不清畫面，請用 renderInto() */
  constructor({ canvas, gl, antialias = false, powerPreference = 'default', preserveDrawingBuffer = false } = {}) {
    this.borrowed = !!gl; canvas = gl ? gl.canvas : canvas || document.createElement('canvas');
    gl ||= canvas.getContext('webgl2', { alpha: false, depth: true, stencil: false, antialias, powerPreference, preserveDrawingBuffer }); if (!gl) throw new Error('無法建立 WebGL 2'); // 畫布不透明：著色器輸出的 alpha 不該讓網頁背景透出來
    this.gl = gl; this.domElement = canvas; this.#w = canvas.width; this.#h = canvas.height; const ext = new Map(), get = (n) => { if (!ext.has(n)) ext.set(n, gl.getExtension(n)); return ext.get(n); }; this.extensions = { get, has: (n) => get(n) !== null, _clear: () => ext.clear() };
    this.shadowMap = { enabled: false, type: PCFSoftShadowMap }; this.toneMapping = NoToneMapping;
    /** 從第幾個貼圖單元開始用；宿主可保留前面幾個給自己 */
    this.textureUnitBase = 0; this.restoreState = true;
    /** 宿主保證的固定狀態 { depthMask, cullFace, frontFace, polygonOffset, blendFunc }（沒寫的用 HOST0）；null＝逐項讀回來再還原（慢，但不必知道宿主在做什麼）。
     *  另外宿主須一直維持：depthFunc LEQUAL、depthRange 0..1、blendEquation ADD、UNPACK_ROW_LENGTH／SKIP_* 為 0 */
    this.hostState = null;
    this.info = { autoReset: true, render: { calls: 0, triangles: 0 }, memory: { geometries: 0, textures: 0 }, programs: [], reset() { this.render.calls = this.render.triangles = 0; } };
    this.#lost = gl.isContextLost(); this.#setup();
    canvas.addEventListener?.('webglcontextlost', this.#onLost); canvas.addEventListener?.('webglcontextrestored', this.#onRestored);
  }
  #onLost = (e) => { if (!this.borrowed) e.preventDefault(); this.#lost = true; }; // 不 preventDefault 瀏覽器就不會還原
  #onRestored = () => { this.extensions._clear(); this.#setup(); this.#lost = false; };
  /** 釋放這個渲染器建立的所有 GPU 物件（貼圖、緩衝、VAO、程式、繪圖目標、陰影圖），停掉動畫迴圈並移除畫布上的監聽；之後的繪製呼叫一律無作用。
   *  場景、幾何、材質本身不受影響，可以交給另一個渲染器繼續用；context 也留著，因為它屬於畫布（或宿主） */
  dispose() {
    if (this.#dead) return; this.setAnimationLoop(null); const c = this.domElement, { gl } = this; c.removeEventListener?.('webglcontextlost', this.#onLost); c.removeEventListener?.('webglcontextrestored', this.#onRestored);
    this.#scoped(() => {
      if (!this.borrowed) { gl.bindVertexArray(null); gl.useProgram(null); gl.bindFramebuffer(G.FBO, null); } // 還綁著的物件不會真的刪掉
      for (const free of [...this.#owned]) free(); if (this.shadow) { gl.deleteTexture(this.shadow.tex); gl.deleteFramebuffer(this.shadow.fbo); this.shadow = null; } gl.deleteTexture(this.blank); gl.deleteTexture(this.blankDepth); gl.deleteVertexArray(this.scratch);
    });
    for (const free of this.#owned) free.forget(); this.#owned.clear(); this.#target = null; this.#lost = this.#dead = true;
  }
  /** 建立（或 context 還原後重建）所有快取。資料都還在 JS 端，之後用到會自動重傳 */
  #setup() {
    const { gl } = this; for (const free of this.#owned) free.forget(); this.#owned.clear(); // 舊 context 的物件已隨它消失，不必再等 dispose 通知
    for (const n of ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'KHR_parallel_shader_compile']) this.extensions.get(n);
    this.maxAniso = this.extensions.has('EXT_texture_filter_anisotropic') ? gl.getParameter(0x84FF) : 1; this.maxSamples = gl.getParameter(gl.MAX_SAMPLES);
    this.programs = new Map(); this.mats = new WeakMap(); this.geos = new WeakMap(); this.bufs = new WeakMap(); this.texs = new WeakMap(); this.rts = new WeakMap(); this.skels = new WeakMap(); this.shadow = null; this.scratch = gl.createVertexArray(); this.info.programs.length = 0; this.info.memory.geometries = this.info.memory.textures = 0;
    const solid = (px) => { const t = gl.createTexture(); this.#onUnit0(t); gl.texImage2D(G.TEX2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px)); gl.texParameteri(G.TEX2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); return t; };
    if (!this.borrowed) this.#pixelStore(); this.#scoped(() => { this.blank = solid([0, 0, 0, 255]); this.blankDepth = this.#depthTexture(1, 1); });
  }
  getContext() { return this.gl; }

  /* ---------- 畫布 ---------- */
  setPixelRatio(r) { this.#dpr = r; this.setSize(this.#w, this.#h, false); }
  getPixelRatio() { return this.#dpr; }
  /** 畫布像素尺寸＝CSS 尺寸×像素比；updateStyle 會一併設定 CSS */
  setSize(w, h, updateStyle = true) { if (this.borrowed) return; this.#w = w; this.#h = h; const c = this.domElement; c.width = Math.floor(w * this.#dpr); c.height = Math.floor(h * this.#dpr); if (updateStyle && c.style) { c.style.width = w + 'px'; c.style.height = h + 'px'; } }
  setAnimationLoop(f) { cancelAnimationFrame(this.#anim); if (!f) return; const tick = (t) => { this.#anim = requestAnimationFrame(tick); f(t); }; this.#anim = requestAnimationFrame(tick); }

  /* ---------- 狀態：記住上次的設定，不重複呼叫驅動 ---------- */
  #S = { tex: [] };
  /** 進入點先清掉記憶：兩次繪製之間，宿主或呼叫端可能直接動過 GL */
  #fresh() {
    const { gl } = this; this.#S = { tex: [] }; this.#mat = null; for (const c of [G.SCISSOR, G.STENCIL, gl.RASTERIZER_DISCARD, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.SAMPLE_COVERAGE]) gl.disable(c); gl.blendEquation(gl.FUNC_ADD); gl.depthFunc(gl.LEQUAL);
  }
  #flag(cap, on) { const S = this.#S; if (S[cap] === on) return; S[cap] = on; on ? this.gl.enable(cap) : this.gl.disable(cap); }
  #mask(color, depth) { const S = this.#S, { gl } = this; if (S.color !== color) { S.color = color; gl.colorMask(color, color, color, color); } if (S.depth !== depth) { S.depth = depth; gl.depthMask(depth); } }
  #blend(m) {
    const S = this.#S, { gl } = this, on = m.transparent || m.blending !== NormalBlending; this.#flag(G.BLEND, on); if (!on) return; let s, d, sa, da; if (m.blending === NormalBlending) [s, d, sa, da] = [gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA]; else if (m.blending === AdditiveBlending) [s, d, sa, da] = [gl.SRC_ALPHA, gl.ONE, gl.SRC_ALPHA, gl.ONE]; else [s, d, sa, da] = [m.blendSrc, m.blendDst, m.blendSrc, m.blendDst];
    const k = `${s},${d},${sa},${da}`; if (S.func !== k) { S.func = k; gl.blendFuncSeparate(s, d, sa, da); }
  }
  /** mirrored：世界矩陣含鏡射時三角形繞向相反 */
  #raster(m, mirrored) {
    const S = this.#S, { gl } = this, { side } = m; this.#flag(G.CULL, side !== DoubleSide); if (side !== DoubleSide) { const f = side === BackSide ? gl.FRONT : gl.BACK; if (S.face !== f) { S.face = f; gl.cullFace(f); } } if (S.mirrored !== mirrored) { S.mirrored = mirrored; gl.frontFace(mirrored ? gl.CW : gl.CCW); }
    this.#flag(G.DEPTH, m.depthTest); // 注意 WebGL 規定：關掉深度測試也就不寫深度
    this.#flag(G.OFFSET, m.polygonOffset); if (m.polygonOffset) S.po = 1, gl.polygonOffset(m.polygonOffsetFactor, m.polygonOffsetUnits);
  }
  #use(p) { if (this.#S.program !== p) { this.#S.program = p; this.gl.useProgram(p.handle); } }
  /** 綁到第 i 個（相對於 textureUnitBase）單元。借用 context 時，第一次動到的單元先記下宿主原本綁的東西 */
  #bind(i, target, tex, samp = null) {
    const S = this.#S, { gl } = this, u = this.textureUnitBase + i, k = S.tex[i]; if (k && k.t === target && k.x === tex && k.s === samp) return; if (S.unit !== u) { S.unit = u; gl.activeTexture(G.TEX0 + u); }
    if (this.#saved) { const s = this.#saved.units[u] ||= { sampler: gl.getParameter(gl.SAMPLER_BINDING), b: {} }; if (!(target in s.b)) s.b[target] = gl.getParameter(BINDING[target]); }
    if (!k || k.s !== samp) gl.bindSampler(u, samp); S.tex[i] = { t: target, x: tex, s: samp }; gl.bindTexture(target, tex);
  }
  /** 上傳貼圖用單元 0，並讓下一次繪製重綁材質的貼圖 */
  #onUnit0(tex) { this.#mat = null; this.#bind(0, G.TEX2D, tex); }

  /* ---------- 借用 context：逐項保存、還原 ---------- */
  #saved = null;
  /** 執行 f，前後還原宿主可能依賴的狀態；自建 context 時不必付這個代價 */
  #scoped(f) {
    if (this.gl.isContextLost()) return; if (!this.borrowed || this.#saved) return f();
    if (!this.restoreState) { const { gl } = this; this.#saved = null; gl.bindVertexArray(null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.depthRange(0, 1); this.#pixelStore(); this.#S = { tex: [] }; try { return f(); } finally { this.#mask(true, true); this.#flag(G.OFFSET, false); } }
    if (this.hostState) return this.#light1(f);
    const { gl } = this, P = (k) => gl.getParameter(k), caps = [G.CULL, G.BLEND, G.DEPTH, G.OFFSET, G.SCISSOR, G.STENCIL, gl.RASTERIZER_DISCARD, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.SAMPLE_COVERAGE].map((c) => [c, gl.isEnabled(c)]), store = STORE.map((k) => [gl[k], P(gl[k])]);
    const s = { draw: P(gl.DRAW_FRAMEBUFFER_BINDING), read: P(gl.READ_FRAMEBUFFER_BINDING), rbo: P(gl.RENDERBUFFER_BINDING), vp: P(gl.VIEWPORT), sc: P(gl.SCISSOR_BOX), prog: P(gl.CURRENT_PROGRAM), vao: P(gl.VERTEX_ARRAY_BINDING), arr: P(gl.ARRAY_BUFFER_BINDING), pub: P(gl.PIXEL_UNPACK_BUFFER_BINDING), ubo: P(gl.UNIFORM_BUFFER_BINDING), unit: P(gl.ACTIVE_TEXTURE), cm: P(gl.COLOR_WRITEMASK), dm: P(gl.DEPTH_WRITEMASK), df: P(gl.DEPTH_FUNC), dr: P(gl.DEPTH_RANGE), cf: P(gl.CULL_FACE_MODE), ff: P(gl.FRONT_FACE), pf: P(gl.POLYGON_OFFSET_FACTOR), pu: P(gl.POLYGON_OFFSET_UNITS), cc: P(gl.COLOR_CLEAR_VALUE), cd: P(gl.DEPTH_CLEAR_VALUE),
      be: [P(gl.BLEND_EQUATION_RGB), P(gl.BLEND_EQUATION_ALPHA)], bf: [P(gl.BLEND_SRC_RGB), P(gl.BLEND_DST_RGB), P(gl.BLEND_SRC_ALPHA), P(gl.BLEND_DST_ALPHA)] };
    this.#saved = { units: [], attrs: {}, draw: s.draw }; gl.bindVertexArray(null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.depthRange(0, 1); this.#pixelStore(); this.#S = { tex: [] };
    try { return f(); } finally {
      const { units, attrs } = this.#saved; this.#saved = null; for (const l in attrs) { const a = attrs[l]; gl[a instanceof Int32Array ? 'vertexAttribI4iv' : a instanceof Uint32Array ? 'vertexAttribI4uiv' : 'vertexAttrib4fv'](+l, a); } units.forEach((q, u) => { gl.activeTexture(G.TEX0 + u); gl.bindSampler(u, q.sampler); for (const t in q.b) gl.bindTexture(+t, q.b[t]); }); gl.activeTexture(s.unit);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.draw); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.read); gl.bindRenderbuffer(G.RBO, s.rbo); gl.viewport(...s.vp); gl.scissor(...s.sc); gl.useProgram(s.prog); gl.bindVertexArray(s.vao); gl.bindBuffer(G.ARRAY, s.arr); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, s.pub); gl.bindBuffer(gl.UNIFORM_BUFFER, s.ubo);
      gl.colorMask(...s.cm); gl.depthMask(s.dm); gl.depthFunc(s.df); gl.depthRange(...s.dr); gl.cullFace(s.cf); gl.frontFace(s.ff); gl.polygonOffset(s.pf, s.pu); gl.clearColor(...s.cc); gl.clearDepth(s.cd); gl.blendEquationSeparate(...s.be); gl.blendFuncSeparate(...s.bf); for (const [c, on] of caps) on ? gl.enable(c) : gl.disable(c); for (const [k, v] of store) gl.pixelStorei(k, v);
    }
  }
  /** 宿主講明了它的固定狀態（hostState）時走這條：只讀瀏覽器自己記著、不必等顯示卡程序的值（綁定、開關、程式、VAO）；
   *  其餘依 hostState 直接設回去，而且只設這一趟真的動過的。讀 COLOR_WRITEMASK、BLEND_SRC_RGB 這類沒有快取的值，一次就要等 0.1～0.2 毫秒 */
  #light1(f) {
    const { gl } = this, P = (k) => gl.getParameter(k), H = { ...HOST0, ...this.hostState }, caps = [G.CULL, G.BLEND, G.DEPTH, G.OFFSET, G.SCISSOR, G.STENCIL, gl.RASTERIZER_DISCARD, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.SAMPLE_COVERAGE].map((c) => [c, gl.isEnabled(c)]), store = STORE.slice(0, 4).map((k) => [gl[k], P(gl[k])]);
    const s = { draw: P(gl.DRAW_FRAMEBUFFER_BINDING), read: P(gl.READ_FRAMEBUFFER_BINDING), rbo: P(gl.RENDERBUFFER_BINDING), vp: P(gl.VIEWPORT), prog: P(gl.CURRENT_PROGRAM), vao: P(gl.VERTEX_ARRAY_BINDING), arr: P(gl.ARRAY_BUFFER_BINDING), pub: P(gl.PIXEL_UNPACK_BUFFER_BINDING), unit: P(gl.ACTIVE_TEXTURE) };
    this.#saved = { units: [], attrs: {}, draw: s.draw }; gl.bindVertexArray(null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); for (const [k] of store) gl.pixelStorei(k, k === gl.UNPACK_ALIGNMENT ? 4 : k === gl.UNPACK_COLORSPACE_CONVERSION_WEBGL ? gl.NONE : 0); this.#S = { tex: [] };
    try { return f(); } finally {
      const { units, attrs } = this.#saved, S = this.#S; this.#saved = null; for (const l in attrs) { const a = attrs[l]; gl[a instanceof Int32Array ? 'vertexAttribI4iv' : a instanceof Uint32Array ? 'vertexAttribI4uiv' : 'vertexAttrib4fv'](+l, a); } units.forEach((q, u) => { gl.activeTexture(G.TEX0 + u); gl.bindSampler(u, q.sampler); for (const t in q.b) gl.bindTexture(+t, q.b[t]); }); gl.activeTexture(s.unit);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.draw); if (s.read !== s.draw) gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.read); gl.bindRenderbuffer(G.RBO, s.rbo); gl.viewport(...s.vp); gl.useProgram(s.prog); gl.bindVertexArray(s.vao); gl.bindBuffer(G.ARRAY, s.arr); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, s.pub);
      if (S.color !== undefined) gl.colorMask(true, true, true, true); if (S.depth !== undefined) gl.depthMask(H.depthMask); if (S.face !== undefined) gl.cullFace(H.cullFace); if (S.mirrored !== undefined) gl.frontFace(H.frontFace); if (S.po) gl.polygonOffset(...H.polygonOffset); if (S.func) gl.blendFuncSeparate(...H.blendFunc);
      for (const [c, on] of caps) on ? gl.enable(c) : gl.disable(c); for (const [k, v] of store) gl.pixelStorei(k, v); this.#S = { tex: [] }; this.#mat = null;
    }
  }
  /** 上傳設定歸零，避免沿用別人留下的裁切或翻轉 */
  #pixelStore() { const { gl } = this; for (const k of STORE) gl.pixelStorei(gl[k], k === 'UNPACK_ALIGNMENT' ? 4 : k === 'UNPACK_COLORSPACE_CONVERSION_WEBGL' ? gl.NONE : 0); }

  /* ---------- 貼圖與目標 ---------- */
  #depthTexture(w, h) { const { gl } = this, t = gl.createTexture(); this.#onUnit0(t); gl.texStorage2D(G.TEX2D, 1, gl.DEPTH_COMPONENT24, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(G.TEX2D, k, v); return t; }
  /** 取得可綁定的貼圖，需要時上傳 */
  #texture(t) {
    if (!t) return this.blank; if (t.handle !== undefined) return t.handle; if (t.renderTarget) return this.#rt(t.renderTarget).tex; if (t.isArrayTexture) { for (const _ of this.#array(t)); return this.texs.get(t).tex; } if (!t.image && !t.bake) return this.blank;
    let e = this.texs.get(t); if (e && e.version === t.version) return e.tex; const { gl } = this, im = t.bake ? t.bake() : t.image;
    if (!e) { e = { tex: gl.createTexture() }; this.texs.set(t, e); this.info.memory.textures++; this.#onDispose(t, () => { gl.deleteTexture(e.tex); this.texs.delete(t); this.info.memory.textures--; }); }
    e.version = t.version; this.#onUnit0(e.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, t.flipY); const float = t.type === FloatType, inner = float ? gl.RGBA32F : t.colorSpace === SRGBColorSpace ? gl.SRGB8_ALPHA8 : gl.RGBA8; // sRGB 格式讓硬體在過濾前先轉成線性
    im.data ? gl.texImage2D(G.TEX2D, 0, inner, im.width, im.height, 0, t.format, t.type, im.data) : gl.texImage2D(G.TEX2D, 0, inner, t.format, t.type, im); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (t.bake) im.width = im.height = 0; const mip = t.generateMipmaps && t.minFilter === LinearMipmapLinearFilter; if (mip) gl.generateMipmap(G.TEX2D); this.#params(t, mip); return e.tex;
  }
  /** 貼圖陣列：一層畫好就傳一層，每層之間讓呼叫端決定要不要先休息 */
  *#array(t) {
    let e = this.texs.get(t); if (e && e.version === t.version) return; const { gl } = this, n = t.layers.length, A = gl.TEXTURE_2D_ARRAY; if (e) { gl.deleteTexture(e.tex); e.tex = null; }
    else { e = { tex: null, version: -1 }; this.texs.set(t, e); this.info.memory.textures++; this.#onDispose(t, () => { e.dead = true; gl.deleteTexture(e.tex); gl.deleteTexture(e.wip); this.texs.delete(t); this.info.memory.textures--; }); }
    const tex = e.wip = gl.createTexture(), up = (f) => this.#scoped(() => { this.#mat = null; this.#bind(0, A, tex); f(); }); up(() => { gl.texStorage3D(A, Math.floor(Math.log2(t.size)) + 1, t.colorSpace === SRGBColorSpace ? gl.SRGB8_ALPHA8 : gl.RGBA8, t.size, t.size, n); this.#params(t, true, A); });
    for (let i = 0; i < n; i++) { if (e.dead) return; const c = t.layers[i].bake(t.size, t.size); yield 'draw'; up(() => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texSubImage3D(A, 0, 0, 0, i, t.size, t.size, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }); c.width = c.height = 0; yield 'texture'; }
    up(() => gl.generateMipmap(A)); if (e.dead) return; e.tex = tex; e.wip = null; e.version = t.version; yield 'texture';
  }
  #params(t, mip, T = G.TEX2D) { const { gl } = this; gl.texParameteri(T, gl.TEXTURE_WRAP_S, t.wrapS); gl.texParameteri(T, gl.TEXTURE_WRAP_T, t.wrapT); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, t.magFilter); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, t.minFilter === LinearMipmapLinearFilter && !mip ? gl.LINEAR : t.minFilter); if (mip && this.maxAniso > 1 && t.anisotropy > 1) gl.texParameterf(T, 0x84FE, Math.min(t.anisotropy, this.maxAniso)); }
  /** 登記釋放：o 被 dispose()、或渲染器自己 dispose() 時執行一次。forget 只撤銷監聽、不碰 GPU */
  #onDispose(o, free) { const run = () => { run.forget(); this.#owned.delete(run); if (!this.gl.isContextLost()) free(); }; run.forget = () => o.removeEventListener('dispose', run); this.#owned.add(run); o.addEventListener('dispose', run); }
  #fmts = new Map();
  #fmt(f) { let r = this.#fmts.get(f); if (!r) { const { gl } = this, ok = f === gl.RGBA8 || this.extensions.has('EXT_color_buffer_float') || (f === gl.RGBA16F && this.extensions.has('EXT_color_buffer_half_float')); this.#fmts.set(f, r = { ok, samples: ok ? gl.getInternalformatParameter(G.RBO, f, gl.SAMPLES)?.[0] || 0 : 0 }); } return r; }
  /** 繪圖目標的 GPU 物件：tex 給取樣，fbo 給繪製；多重取樣時 fbo 是 renderbuffer、resolve 才接 tex */
  #rt(rt) {
    const { gl } = this, t = rt.texture, inner = t.type === gl.UNSIGNED_BYTE || !this.#fmt(gl.RGBA16F).ok ? gl.RGBA8 : t.type === FloatType ? gl.RGBA32F : gl.RGBA16F, w = Math.max(1, rt.width), h = Math.max(1, rt.height), n = Math.min(rt.samples, this.#fmt(inner).samples), key = `${w}x${h}x${n}`; let e = this.rts.get(rt); if (e?.key === key) return e; if (e) e.free(); const bound = this.#S.fbo, rb = [];
    e = { key, w, h, n, tex: gl.createTexture(), fbo: gl.createFramebuffer(), resolve: null }; this.#onUnit0(e.tex); gl.texStorage2D(G.TEX2D, 1, inner, w, h); this.#params(t, false); const buffer = (fmt, at) => { const b = gl.createRenderbuffer(); rb.push(b); gl.bindRenderbuffer(G.RBO, b); n ? gl.renderbufferStorageMultisample(G.RBO, n, fmt, w, h) : gl.renderbufferStorage(G.RBO, fmt, w, h); gl.framebufferRenderbuffer(G.FBO, at, G.RBO, b); };
    if (n) { e.resolve = gl.createFramebuffer(); gl.bindFramebuffer(G.FBO, e.resolve); gl.framebufferTexture2D(G.FBO, gl.COLOR_ATTACHMENT0, G.TEX2D, e.tex, 0); } gl.bindFramebuffer(G.FBO, e.fbo); n ? buffer(inner, gl.COLOR_ATTACHMENT0) : gl.framebufferTexture2D(G.FBO, gl.COLOR_ATTACHMENT0, G.TEX2D, e.tex, 0); if (rt.depthBuffer) buffer(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT);
    if (bound !== undefined) gl.bindFramebuffer(G.FBO, bound); this.#S.fbo = bound; this.info.memory.textures++; e.free = () => { if (this.#S.fbo === e.fbo) this.#S.fbo = undefined; gl.deleteTexture(e.tex); gl.deleteFramebuffer(e.fbo); if (e.resolve) gl.deleteFramebuffer(e.resolve); rb.forEach((b) => gl.deleteRenderbuffer(b)); this.rts.delete(rt); this.info.memory.textures--; }; this.rts.set(rt, e); this.#onDispose(rt, () => { if (this.rts.get(rt) === e) e.free(); }); return e;
  }
  /** 之後的 render() 畫到哪裡；null 為畫布 */
  setRenderTarget(rt) { this.#target = rt; if (!this.#lost) this.#scoped(() => { this.#S.fbo = undefined; this.#bindTarget(rt); }); } // 立即綁定：呼叫端可能接著 readPixels
  getRenderTarget() { return this.#target; }
  #bindTarget(rt) {
    const { gl } = this, o = this.#screen, e = rt ? this.#rt(rt) : null, f = e ? e.fbo : o ? o.framebuffer : null, vp = e ? [0, 0, e.w, e.h] : o ? o.viewport : [0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight];
    if (this.#S.fbo !== f) { this.#S.fbo = f; gl.bindFramebuffer(G.FBO, f); } gl.viewport(...vp); this.vp = vp; return e;
  }
  /** 多重取樣 → 貼圖。深度之後用不到，明說可丟棄，圖塊式顯卡就不必寫回記憶體 */
  #resolve(e) { if (!e?.resolve) return; const { gl } = this; gl.bindFramebuffer(G.READ, e.fbo); gl.bindFramebuffer(G.DRAW, e.resolve); gl.blitFramebuffer(0, 0, e.w, e.h, 0, 0, e.w, e.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(G.READ, [gl.DEPTH_ATTACHMENT]); this.#S.fbo = undefined; }

  /* ---------- 幾何 ---------- */
  #buffer(attr, target) {
    const { gl } = this; let b = this.bufs.get(attr); if (b && b.version === attr.version) return b; if (!b) { b = { buf: gl.createBuffer(), refs: 0, version: -1, size: 0, type: TYPED.get(attr.array.constructor) }; this.bufs.set(attr, b); }
    gl.bindBuffer(target, b.buf); if (b.size === attr.array.byteLength) gl.bufferSubData(target, 0, attr.array); else gl.bufferData(target, attr.array, b.version < 0 ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); b.size = attr.array.byteLength; b.version = attr.version; return b;
  }
  #geometry(g) {
    let e = this.geos.get(g); if (e) return e; const { gl } = this; e = { vaos: new Map(), used: new Set(), morph: null, wire: null }; this.geos.set(g, e); this.info.memory.geometries++;
    this.#onDispose(g, () => { for (const v of e.vaos.values()) { gl.deleteVertexArray(v.vao); v.p.geos.delete(e); } for (const a of e.used) { const b = this.bufs.get(a); if (b && --b.refs === 0) { gl.deleteBuffer(b.buf); this.bufs.delete(a); } } if (e.morph) gl.deleteTexture(e.morph.tex); if (e.wire) gl.deleteBuffer(e.wire.buf); this.geos.delete(g); this.info.memory.geometries--; }); return e; // 屬性可能由多個幾何共用，最後一個使用者才刪
  }
  #hold(e, attr) { if (!e.used.has(attr)) { e.used.add(attr); this.bufs.get(attr).refs++; } }
  /** 線框索引：每個三角形三條邊 */
  #wire(g, e) { const n = g.index?.version ?? -1; if (e.wire?.version === n) return e.wire; const { gl } = this, I = g.index?.array, c = I ? I.length : g.attributes.position.count, a = new Uint32Array(c * 2); for (let i = 0, o = 0; i < c; i += 3) for (let k = 0; k < 3; k++) { const p = i + k, q = i + (k + 1) % 3; a[o++] = I ? I[p] : p; a[o++] = I ? I[q] : q; } const buf = e.wire?.buf || gl.createBuffer(); gl.bindBuffer(G.ELEMENT, buf); gl.bufferData(G.ELEMENT, a, gl.STATIC_DRAW); return e.wire = { buf, version: n, count: a.length }; }
  /** 綁好 VAO；幾何少了程式要的屬性時用固定值，不報錯 */
  #vertices(g, p, wire) {
    const { gl } = this, e = this.#geometry(g); gl.bindVertexArray(this.scratch); // 索引緩衝的綁定屬於 VAO，上傳時不能動到別人的
    const ib = wire ? this.#wire(g, e) : g.index ? this.#buffer(g.index, G.ELEMENT) : null; if (ib && !wire) this.#hold(e, g.index); const L = p.attributes; for (const { name } of L) { const a = g.attributes[name]; if (a) { this.#buffer(a, G.ARRAY); this.#hold(e, a); } }
    const key = p.id * 2 + (wire ? 1 : 0); let v = e.vaos.get(key); const same = v && v.index === ib?.buf && L.every(({ name }, i) => v.attrs[i] === g.attributes[name]); if (!v) { e.vaos.set(key, v = { vao: gl.createVertexArray(), p }); p.geos.add(e); } gl.bindVertexArray(v.vao);
    if (!same) { v.index = ib?.buf; v.attrs = L.map(({ name }) => g.attributes[name]); L.forEach(({ loc }, i) => { const a = v.attrs[i]; if (!a) return gl.disableVertexAttribArray(loc); const b = this.bufs.get(a); gl.bindBuffer(G.ARRAY, b.buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, a.itemSize, b.type, a.normalized, 0, 0); }); gl.bindBuffer(G.ELEMENT, ib ? ib.buf : null); }
    v.attrs.forEach((a, i) => { if (a) return; const { loc } = L[i], q = this.#saved?.attrs; if (q && !(loc in q)) q[loc] = gl.getVertexAttrib(loc, gl.CURRENT_VERTEX_ATTRIB); gl.vertexAttrib4f(loc, 0, 0, 0, 1); });
    return ib;
  }
  #morphTexture(g) {
    const e = this.#geometry(g), M = g.morphAttributes.position, sig = M.reduce((s, a) => s + a.version, 0); if (e.morph?.sig === sig) return e.morph; const { gl } = this, len = M[0].count, w = Math.min(4096, len * M.length), h = Math.ceil(len * M.length / w), d = new Float32Array(w * h * 4); M.forEach((a, m) => { for (let i = 0; i < len; i++) { const o = (m * len + i) * 4; d[o] = a.array[i * 3]; d[o + 1] = a.array[i * 3 + 1]; d[o + 2] = a.array[i * 3 + 2]; } });
    const tex = e.morph?.tex || gl.createTexture(); this.#onUnit0(tex); gl.texImage2D(G.TEX2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, d); gl.texParameteri(G.TEX2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(G.TEX2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return e.morph = { tex, sig, len };
  }
  /** 骨骼貼圖：每幀每副骨架只算一次 */
  #bones(s) {
    let e = this.skels.get(s); const { gl } = this, n = s.bones.length; if (e && (e.frame === this.#frame || (this.frameToken !== null && e.token === this.frameToken))) return e.tex;
    if (!e) { e = { tex: gl.createTexture() }; this.skels.set(s, e); this.info.memory.textures++; this.#onUnit0(e.tex); gl.texStorage2D(G.TEX2D, 1, gl.RGBA32F, 4, n); gl.texParameteri(G.TEX2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(G.TEX2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); this.#onDispose(s, () => { gl.deleteTexture(e.tex); this.skels.delete(s); this.info.memory.textures--; }); }
    e.frame = this.#frame; e.token = this.frameToken; s.update(); this.#onUnit0(e.tex); gl.texSubImage2D(G.TEX2D, 0, 0, 0, 4, n, gl.RGBA, gl.FLOAT, s.boneMatrices); return e.tex;
  }

  /* ---------- 程式選擇 ---------- */
  /** 同一材質依物件（有沒有蒙皮、幾個表情）分出變體；最終原始碼相同的程式全域共用 */
  #program(m, skin, morphs) {
    const host = getHost(); let c = this.mats.get(m); if (!c || c.version !== m.version || c.host !== host.version) {
      const old = c; c = { version: m.version, host: host.version, variants: new Map() }; this.mats.set(m, c); if (old) this.#drop(old); else this.#onDispose(m, () => { const now = this.mats.get(m); this.mats.delete(m); this.#drop(now); });
    }
    const k = (skin ? 1 : 0) + morphs * 2; let p = c.variants.get(k); if (p) return p;
    const s = { vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: m.uniforms }; m.onBeforeCompile?.(s); const blend = m.blending === AdditiveBlending ? 'add' : m.blending !== NormalBlending && m.blendSrc === OneFactor ? 'premultiplied' : 'normal';
    const [vs, fs] = buildSource(s.vertexShader, s.fragmentShader, { defines: m.defines, skin, morphs, blend, fx: m.transparent, effect: m.isEffect, glow: m.glow }), key = vs + fs + JSON.stringify(host.blocks); p = this.programs.get(key);
    if (!p) { p = new Program(this.gl, m.name, key, vs, fs); this.programs.set(key, p); this.info.programs.push(p); } p.refs++; c.variants.set(k, p); return p;
  }
  /** 沒有材質再用的程式才刪 */
  #drop(c) { for (const p of c.variants.values()) if (--p.refs === 0) { for (const e of p.geos) for (const k of [p.id * 2, p.id * 2 + 1]) { const v = e.vaos.get(k); if (v) { this.gl.deleteVertexArray(v.vao); e.vaos.delete(k); } } if (!p.ready || !p.ok) p.sh.forEach((s) => this.gl.deleteShader(s)); this.gl.deleteProgram(p.handle); this.programs.delete(p.key); const i = this.info.programs.indexOf(p); if (i >= 0) this.info.programs.splice(i, 1); } }
  #variant(o, m) { return this.#program(m, !!o.isSkinnedMesh, o.morphTargetInfluences?.length || 0); }
  /** 預先編譯整個場景（含目前隱藏的物件），避免第一次出現時卡頓 */
  compile(scene) { if (this.#lost) return; scene.traverse((o) => { if (!o.material) return; this.#variant(o, o.material); if (o.castShadow) this.#variant(o, this.#caster(o.material)); }); }

  /** 分段暖機：把 root 底下會用到的東西一小步一小步備好，第一次畫就不會卡住主執行緒。
   *  回傳值（done 時的 value）是驅動不接受的程式：[{ name, log, objects }]，空陣列＝全部能用；context 遺失時一律空陣列。
   *  for (const step of r.warm(root)) … 每次 next() 只做一件事，由宿主決定一幀做幾步。產出 'compile'（剛交出一個程式）、'wait'（驅動還在編譯，這一幀不必再問）、'program'、'texture'、'geometry' */
  *warm(root) {
    const L = [], seen = new Set(), P = new Map(), gl = this.gl, par = this.extensions.get('KHR_parallel_shader_compile'), n = () => this.info.programs.length;
    root.traverse((o) => { if (o.material && o.geometry?.attributes.position) L.push(o); });
    for (const o of L) for (const m of o.castShadow ? [o.material, this.#caster(o.material)] : [o.material]) { const c = n(), p = this.#variant(o, m); if (P.has(p)) P.get(p).push(o); else P.set(p, [o]); if (n() > c) yield 'compile'; }
    for (const p of P.keys()) { while (par && !p.ready && !gl.isContextLost() && !gl.getProgramParameter(p.handle, par.COMPLETION_STATUS_KHR)) yield 'wait'; if (!p.ready) { p.init(); yield 'program'; } } // 驅動說好了才問結果，這一問就不會等
    const get = (t) => { if (!t || seen.has(t)) return false; seen.add(t); if (t.handle !== undefined || t.renderTarget || (!t.image && !t.bake && !t.isArrayTexture) || this.texs.get(t)?.version === t.version) return false; return true; };
    for (const o of L) {
      for (const k in o.material.uniforms) for (const t of [o.material.uniforms[k]?.value].flat()) if (t?.isTexture && get(t)) { if (t.isArrayTexture) yield* this.#array(t); else { this.#scoped(() => this.#texture(t)); yield 'texture'; } }
      const g = o.geometry, fresh = !this.geos.has(g); this.#scoped(() => { for (const m of o.castShadow ? [o.material, this.#caster(o.material)] : [o.material]) { const p = this.#variant(o, m); if (p.init()) this.#vertices(g, p, false); } if (o.morphTargetInfluences?.length) this.#morphTexture(g); gl.bindVertexArray(null); }); if (fresh) yield 'geometry';
    }
    return gl.isContextLost() ? [] : [...P].filter(([p]) => p.ready && !p.ok).map(([p, objects]) => ({ name: p.name, log: p.log || '', objects }));
  }

  /* ---------- 繪製 ---------- */
  #mat = null; #mv = new Float64Array(16); #nm = new Float32Array(9); #vp = new Matrix4(); #inv = new Matrix4(); #fr = new Frustum(); #sph = new Sphere(); #eye = new Vector3(); #mats = Object.fromEntries([[FrontSide, BackSide], [BackSide, FrontSide], [DoubleSide, DoubleSide]].map(([from, side]) => [from, new MeshDepthMaterial({ name: 'shadow', side, colorWrite: false })]));
  /** 投影用的深度材質。單面布料改畫背面：自己的正面就不會跟自己的深度打架 */
  #caster(m) { return this.#mats[m.side]; }
  #pick(e, t) { return t ? this.#texture(t) : e.target !== G.TEX2D ? null : e.compare ? this.blankDepth : this.blank; }
  #sampler(p, e, v) { const { gl } = this; for (let i = 0; i < e.size; i++) { const x = Array.isArray(v) ? v[i] : v; this.#bind(e.unit + i, e.target, e.sys ? v : this.#pick(e, x), e.sys ? null : x?.sampler ?? null); } if (e.base !== this.textureUnitBase) { e.base = this.textureUnitBase; gl.uniform1iv(e.loc, Array.from({ length: e.size }, (_, i) => e.base + e.unit + i)); } }
  /** C：這一趟共用的 { camera, viewProjection, encode, shadow } */
  #draw(o, m, C) {
    const g = o.geometry; if (!g.attributes.position) return; const { gl, info } = this, p = this.#variant(o, m); if (!p.init()) return;
    const n = Math.min(m.wireframe ? Infinity : (g.index ? g.index.count : g.attributes.position.count) - g.drawRange.start, g.drawRange.count); if (n <= 0) return;
    // 會用到上傳單元的準備工作先做完，才開始綁這次繪製的貼圖
    const M = o.matrixWorld.elements, V = C.camera.matrixWorldInverse.elements, bones = o.isSkinnedMesh ? this.#bones(o.skeleton) : null, morph = o.morphTargetInfluences?.length ? this.#morphTexture(g) : null, user = m.uniforms, host = getHost().uniforms, newMat = this.#mat !== m || this.#S.program !== p; if (newMat) for (const e of p.user) if (e.target) { const v = (user[e.name] || host[e.name])?.value; for (const t of Array.isArray(v) ? v : [v]) if (t) this.#texture(t); }
    this.#use(p); let nm = false; mul(V, M, this.#mv);
    for (const e of p.sys) switch (e.name) {
      case 'modelMatrix': p.put(e, M); break; case 'modelViewMatrix': p.put(e, this.#mv); break; case 'normalMatrix': if (!nm) normalMatrix(this.#mv, this.#nm); nm = true; p.put(e, this.#nm); break;
      case 'viewMatrix': p.put(e, V); break; case 'projectionMatrix': p.put(e, C.camera.projectionMatrix); break; case 'cameraPosition': p.put(e, C.eye); break; case 'isOrthographic': p.put(e, !!C.camera.isOrthographicCamera); break;
      case 'gxBones': this.#sampler(p, e, bones); break; case 'gxBind': p.put(e, o.bindMatrix); break; case 'gxBindInv': p.put(e, o.bindMatrixInverse); break;
      case 'gxMorphMap': this.#sampler(p, e, morph.tex); break; case 'gxMorphK': p.put(e, o.morphTargetInfluences); break; case 'gxMorphLen': p.put(e, morph.len); break;
      case 'gxShadowMap': this.#sampler(p, e, C.shadow ? C.shadow.tex : this.blankDepth); break; case 'gxShadowMatrix': if (C.shadow) p.put(e, C.shadow.matrix); break; case 'gxShadow': p.put(e, C.shadow && o.receiveShadow ? C.shadow.param : NO_SHADOW); break;
      case 'gxSRGB': p.put(e, C.encode); break; case 'gxClipToWorld': p.put(e, C.inverse); break; case 'gxViewport': p.put(e, this.vp); break;
    }
    if (newMat) { this.#mat = m; for (const e of p.user) { const u = user[e.name] || host[e.name]; if (e.target) this.#sampler(p, e, u?.value); else if (u) p.put(e, u.value); } }
    this.#mask(m.colorWrite, m.depthWrite); this.#blend(m); this.#raster(m, det3(M) < 0 !== C.mirrored); const ib = this.#vertices(g, p, m.wireframe), start = g.drawRange.start, mode = o.isPoints ? gl.POINTS : m.wireframe ? gl.LINES : gl.TRIANGLES, count = m.wireframe ? ib.count : n;
    ib ? gl.drawElements(mode, count, m.wireframe ? gl.UNSIGNED_INT : ib.type, start * (ib.type === gl.UNSIGNED_SHORT ? 2 : ib.type === gl.UNSIGNED_BYTE ? 1 : 4)) : gl.drawArrays(mode, start, count); info.render.calls++; if (mode === gl.TRIANGLES) info.render.triangles += count / 3;
  }
  #inView(o) { if (!o.frustumCulled || o.isSkinnedMesh) return true; const g = o.geometry; if (!g.attributes.position) return false; if (!g.boundingSphere) g.computeBoundingSphere(); this.#sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); return this.#fr.intersectsSphere(this.#sph); }
  /** 走訪可見節點；父節點隱藏就整枝略過 */
  #collect(root, layers, f) { const go = (o) => { if (!o.visible) return; if (o.material ? o.layers.test(layers) && o.material.visible : o.isLight) f(o); for (const c of o.children) go(c); }; go(root); }
  #context(camera, encode, shadow) { this.#vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.#fr.setFromProjectionMatrix(this.#vp); this.#eye.setFromMatrixPosition(camera.matrixWorld); const P = camera.projectionMatrix.elements; return { camera, encode, shadow, mirrored: det3(camera.matrixWorldInverse.elements) * P[0] * P[5] < 0, eye: this.#eye.clone(), inverse: this.#inv.copy(this.#vp).invert().clone() }; }

  /** 由光源拍深度圖。目標固定，尺寸變了才重建 */
  #shadowPass(light, casters) {
    const { gl } = this, { shadow: s } = light, w = s.mapSize.x, h = s.mapSize.y; let e = this.shadow; if (e && (e.w !== w || e.h !== h)) { gl.deleteTexture(e.tex); gl.deleteFramebuffer(e.fbo); e = null; }
    if (!e) { e = this.shadow = { w, h, tex: this.#depthTexture(w, h), fbo: gl.createFramebuffer(), matrix: new Matrix4(), param: [] }; gl.bindFramebuffer(G.FBO, e.fbo); gl.framebufferTexture2D(G.FBO, gl.DEPTH_ATTACHMENT, G.TEX2D, e.tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
    this.#S.fbo = e.fbo; gl.bindFramebuffer(G.FBO, e.fbo); this.vp = [0, 0, w, h]; gl.viewport(0, 0, w, h); this.#casters(light.updateShadow(), casters, true); e.matrix.copy(s.matrix); e.param = [w, s.bias, s.normalBias, 1]; return e;
  }
  #casters(camera, list, clear) { const { gl } = this; if (clear) { this.#mask(true, true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); } const C = this.#context(camera, false, null); for (const o of list) if (o.castShadow && this.#inView(o)) this.#draw(o, this.#caster(o.material), C); }

  /** pass：'all' | 'opaque' | 'transparent' | 'shadow'（只畫投影物的深度） */
  #run(scene, camera, pass, layers, clear) {
    const { gl } = this, nested = this.#depth++ > 0, target = this.#target; // 巢狀（倒影）不重拍陰影、不重算骨架
    try {
      if (!nested) { this.#frame++; if (this.info.autoReset) this.info.reset(); scene.updateMatrixWorld(); if (!camera.parent) camera.updateMatrixWorld(); this.#fresh(); this.#light = null; }
      const items = []; let light = null; this.#collect(scene, layers, (o) => { if (o.isLight) { if (o.castShadow && !light) light = o; } else items.push(o); });
      if (pass === 'shadow' && this.#screen) { this.#bindTarget(null); this.#casters(camera, items, false); return; }
      if (light && this.shadowMap.enabled && !nested && !getHost().has.hostShadow && (pass === 'all' || pass === 'shadow')) this.#light = this.#shadowPass(light, items); else if (!nested && light && this.shadowMap.enabled && pass !== 'all') this.#light = this.shadow; if (pass === 'shadow') return;
      const C = this.#context(camera, this.#screen && !target ? this.#screen.srgb : !target, this.#light), e = this.#vp.elements, opaque = [], blend = [];
      for (const o of items) { if (!this.#inView(o)) continue; const w = o.matrixWorld.elements, m = o.material, q = 1 / (e[3] * w[12] + e[7] * w[13] + e[11] * w[14] + e[15]), z = (e[2] * w[12] + e[6] * w[13] + e[10] * w[14] + e[14]) * q; (m.transparent ? blend : opaque).push({ o, m, z, r: o.renderOrder, i: o.id }); }
      opaque.sort((a, b) => a.r - b.r || a.z - b.z || a.m.id - b.m.id || a.i - b.i); blend.sort((a, b) => a.r - b.r || b.z - a.z || a.i - b.i); // 不透明由前到後讓深度測試先擋掉；同深度的依材質排在一起，少切換程式
      const lists = pass === 'opaque' ? [opaque] : pass === 'transparent' ? [blend] : [opaque, blend]; if (pass !== 'transparent') for (const L of lists) for (const { o } of L) if (o.onBeforeRender !== Object3D.prototype.onBeforeRender) o.onBeforeRender(this, scene, camera);
      this.#mat = null; const t = this.#bindTarget(target); if (clear) { const b = scene.background, enc = C.encode ? linearToSrgb : (x) => x; this.#mask(true, true); gl.clearColor(b ? enc(b.r) : 0, b ? enc(b.g) : 0, b ? enc(b.b) : 0, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
      for (const L of lists) for (const { o, m } of L) this.#draw(o, m, C); this.#resolve(t);
    } finally { this.#depth--; if (!nested) gl.bindVertexArray(null); }
  }
  #light = null;
  /** 畫到目前的 render target（預設畫布），會先清除 */
  render(scene, camera) { if (this.#lost) return; this.#scoped(() => this.#run(scene, camera, 'all', camera.layers, !this.borrowed || !!this.#target)); }
  /** 畫進宿主的 framebuffer：不清除、不改尺寸，結束後 GL 狀態如同沒呼叫過。
   *  { framebuffer（null 為畫布）, viewport:[x,y,w,h], camera（相機，或 { view, projection } 矩陣）, scene, layersMask, pass, srgb（輸出是否轉 sRGB，預設只有畫布才轉） }
   *  pass：'opaque'｜'transparent' 可拆開插進宿主的流程；'shadow' 把投影物的深度畫進宿主的陰影圖（camera 給光源視角），不給 framebuffer 則更新自家陰影圖；'all' 為自家陰影＋兩者 */
  renderInto({ framebuffer, viewport, camera, scene, layersMask, pass = 'all', srgb = !framebuffer, state }) {
    if (this.#lost) return; if (state) this.hostState = state; const cam = camera?.isCamera ? camera : camera ? this.#hostCam.setMatrices(camera.view, camera.projection) : null, layers = layersMask === undefined ? (camera?.isCamera ? camera.layers : new Layers(-1)) : new Layers(layersMask), own = pass === 'shadow' && framebuffer === undefined;
    this.#scoped(() => { const keep = this.#target; this.#target = null; this.#screen = own ? null : { framebuffer: framebuffer ?? null, viewport: viewport || [0, 0, this.gl.drawingBufferWidth, this.gl.drawingBufferHeight], srgb }; try { this.#run(scene, cam || this.#hostCam, pass, layers, false); } finally { this.#screen = null; this.#target = keep; } });
  }
  /** 宿主每個畫面換一個值（例如遞增的數字）：同一個值之內多次 renderInto（陰影、鏡面、主畫面）骨骼只算一次。null 為每次都重算 */
  frameToken = null;
  #hostCam = new MatrixCamera();
  /** 用材質鋪滿整個目標（後處理）。target 為 null 時畫到畫布 */
  quad(material, target = null, { clear = false } = {}) {
    if (this.#lost) return; const { gl } = this; material.depthTest = material.depthWrite = false;
    this.#scoped(() => { this.#fresh(); const t = this.#bindTarget(target); if (clear) { this.#mask(true, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } this.#draw(FULL, material, { camera: FULL_CAM, encode: !target, shadow: null, mirrored: false, eye: FULL.position, inverse: FULL_CAM.projectionMatrix }); this.#resolve(t); gl.bindVertexArray(null); });
  }
}
const HOST0 = { depthMask: true, cullFace: 0x0405, frontFace: 0x0901, polygonOffset: [0, 0], blendFunc: [0x0302, 0x0303, 0, 1] }; // BACK、CCW
const STORE = ['UNPACK_FLIP_Y_WEBGL', 'UNPACK_PREMULTIPLY_ALPHA_WEBGL', 'UNPACK_COLORSPACE_CONVERSION_WEBGL', 'UNPACK_ALIGNMENT', 'UNPACK_ROW_LENGTH', 'UNPACK_IMAGE_HEIGHT', 'UNPACK_SKIP_PIXELS', 'UNPACK_SKIP_ROWS', 'UNPACK_SKIP_IMAGES'];
const TYPED = new Map([[Float32Array, 0x1406], [Uint32Array, 0x1405], [Uint16Array, 0x1403], [Uint8Array, 0x1401], [Int32Array, 0x1404], [Int16Array, 0x1402], [Int8Array, 0x1400]]), NO_SHADOW = [1, 0, 0, 0];
/** 一個蓋滿畫面的大三角形：比兩個三角形少一條對角線上的重複著色 */
const FULL = new Mesh(new BufferGeometry(), null), FULL_CAM = new MatrixCamera().setMatrices(new Matrix4(), new Matrix4());
FULL.geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); FULL.geometry.setAttribute('uv', new Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
