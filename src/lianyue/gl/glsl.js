// 著色器前導與片段表。材質仍用 GLSL 1 的寫法（attribute／varying／texture2D／gl_FragColor）與 #use <名稱> 佔位，由這裡換成 GLSL ES 3.00。
// 片段名稱是與材質端的約定；gx 開頭的識別字保留給底層。

/** 宿主引擎掛勾：未提供的函式用預設（自家陰影貼圖、原色、不遮擋） */
const host = { glsl: '', uniforms: {}, blocks: {}, has: {}, version: 0 };
const HOOKS = ['hostShadow', 'hostLight', 'hostVisible'];
/** 建立材質前呼叫。glsl 可宣告自己的 uniform，並定義：
 *  float hostShadow(vec3 wp, vec3 n)、vec3 hostLight(vec3 c, vec3 wp)、float hostVisible(vec3 wp, vec4 fragCoord)。
 *  HOST_GLOW 為 1 的是自己發光的表面（光效、靈晶、流光），hostLight 可據此不讓夜色把它壓暗。
 *  hostVisible 只對不寫深度的半透明材質呼叫。其中 HOST_EFFECT 為 1 的是光效，可做柔邊淡出；為 0 的是薄紗、靈晶等實體，請只做硬遮擋，否則貼著身體的紗會被淡掉。
 *  uniforms 為 { 名稱: { value } }，每次繪製讀取目前值；貼圖可給 ExternalTexture 包住宿主的 WebGLTexture */
export function setHost({ glsl = '', uniforms = {}, blocks = {} } = {}) {
  host.glsl = glsl; host.uniforms = uniforms; host.blocks = blocks; host.version++; // 版本進程式快取鍵：晚呼叫也會重編，不會混用
  for (const k of HOOKS) host.has[k] = new RegExp(`\\b${k}\\s*\\(`).test(glsl);
}
export const getHost = () => host;

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow; precision highp sampler2DArray; precision highp sampler2DArrayShadow; precision highp samplerCube;
#define texture2D texture
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;
`;
const HEAD_V = `#define attribute in
#define varying out
uniform mat4 modelMatrix, modelViewMatrix; uniform mat3 normalMatrix;
in vec3 position, normal; in vec2 uv;
`;
const HEAD_F = `#define varying in
layout(location=0) out highp vec4 gxFragColor;
`;

/* ── 頂點片段 ── */
const V = {
  // 形變目標：位移攤平在一張浮點貼圖，以頂點編號取用；頂點屬性的數量有限，放不下幾十個表情
  morph_decl: `#ifdef GX_MORPHS
uniform sampler2D gxMorphMap; uniform float gxMorphK[GX_MORPHS]; uniform int gxMorphLen;
vec3 gxMorph(){ int w = textureSize(gxMorphMap, 0).x; vec3 d = vec3(0.);
  for (int m = 0; m < GX_MORPHS; m++) { if (gxMorphK[m] == 0.) continue; int t = m * gxMorphLen + gl_VertexID; d += gxMorphK[m] * texelFetch(gxMorphMap, ivec2(t % w, t / w), 0).xyz; } return d; }
#endif`,
  // 骨骼貼圖：每列一根骨、四格是矩陣的四個行向量
  bone_decl: `#ifdef GX_SKIN
in vec4 skinIndex, skinWeight; uniform sampler2D gxBones; uniform mat4 gxBind, gxBindInv;
mat4 gxBone(float i){ int r = int(i + .5); return mat4(texelFetch(gxBones, ivec2(0, r), 0), texelFetch(gxBones, ivec2(1, r), 0), texelFetch(gxBones, ivec2(2, r), 0), texelFetch(gxBones, ivec2(3, r), 0)); }
#endif`,
  normal_rest: 'vec3 nLocal = normal;',
  bone_matrix: `#ifdef GX_SKIN
mat4 mBone = gxBindInv * (gxBone(skinIndex.x) * skinWeight.x + gxBone(skinIndex.y) * skinWeight.y + gxBone(skinIndex.z) * skinWeight.z + gxBone(skinIndex.w) * skinWeight.w) * gxBind;
#endif`,
  normal_bone: `#ifdef GX_SKIN
nLocal = mat3(mBone) * nLocal;
#endif`,
  pos_rest: 'vec3 pLocal = position;',
  pos_morph: `#ifdef GX_MORPHS
pLocal += gxMorph();
#endif`,
  pos_bone: `#ifdef GX_SKIN
pLocal = (mBone * vec4(pLocal, 1.)).xyz;
#endif`,
  pos_clip: 'vec4 pView = modelViewMatrix * vec4(pLocal, 1.); gl_Position = projectionMatrix * pView;',
};

/* ── 片元片段 ── */
/** 自家陰影：影像比較取樣器本身會做 2×2 線性混合，四次取樣就等於 4×4 紋素、權重 (1-f,1,1,f) 的柔邊 */
const OWN_SHADOW = `uniform sampler2DShadow gxShadowMap; uniform mat4 gxShadowMatrix; uniform vec4 gxShadow; // 貼圖邊長、深度偏移、法線偏移、是否啟用
float hostShadow(vec3 wp, vec3 n){
  if (gxShadow.w < .5) return 1.;
  vec3 q = (gxShadowMatrix * vec4(wp + n * gxShadow.z, 1.)).xyz; if (q.z > 1. || any(lessThan(q.xy, vec2(0.))) || any(greaterThan(q.xy, vec2(1.)))) return 1.;
  vec2 t = q.xy * gxShadow.x - .5, f = fract(t), wa = 2. - f, wb = 1. + f, a = (floor(t) - .5 + 1. / wa) / gxShadow.x, b = (floor(t) + 1.5 + f / wb) / gxShadow.x; float z = q.z + gxShadow.y;
  return (texture(gxShadowMap, vec3(a, z)) * wa.x * wa.y + texture(gxShadowMap, vec3(b.x, a.y, z)) * wb.x * wa.y + texture(gxShadowMap, vec3(a.x, b.y, z)) * wa.x * wb.y + texture(gxShadowMap, vec3(b, z)) * wb.x * wb.y) / 9.;
}`;
/** 由片元座標還原世界座標：每種材質不必各自多傳一條 varying */
const WORLD = `uniform mat4 gxClipToWorld; uniform vec4 gxViewport;
vec3 gxWorldPos(){ vec4 p = gxClipToWorld * vec4((gl_FragCoord.xy - gxViewport.xy) / gxViewport.zw * 2. - 1., gl_FragCoord.z * 2. - 1., 1.); return p.xyz / p.w; }`;
const ENCODE = `uniform bool gxSRGB;
vec3 gxEncode(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), c)); }`;

/** 輸出前的收尾。coverage：混合方式決定霧要怎麼加——加色層背後的霧已由底圖畫過，不能再加一次 */
function finish(o) {
  let s = '';
  if (host.has.hostLight || (host.has.hostVisible && o.fx)) s += '{ vec3 gxP = gxWorldPos();\n';
  if (host.has.hostLight) s += o.blend === 'normal' ? 'gxFragColor.rgb = hostLight(gxFragColor.rgb, gxP);\n' : `gxFragColor.rgb = max(hostLight(gxFragColor.rgb, gxP) - hostLight(vec3(0.), gxP) * ${o.blend === 'add' ? '1.' : '(1. - gxFragColor.a)'}, vec3(0.));\n`;
  if (host.has.hostVisible && o.fx) s += `{ float gxK = hostVisible(gxP, gl_FragCoord); ${o.blend === 'premultiplied' ? 'gxFragColor *= gxK;' : 'gxFragColor.a *= gxK;'} }\n`;
  if (s) s += '}\n';
  return s + 'if (gxSRGB) gxFragColor.rgb = gxEncode(gxFragColor.rgb);';
}

const INCLUDE = /^[ \t]*#use <(\w+)>/gm;
const COMMON = '#define PI 3.141592653589793', expand = (src, table) => src.replace(INCLUDE, (_, k) => { if (k in table) return table[k]; if (k === 'constants') return COMMON; throw new Error('未知的著色器片段：' + k); });

/** 組出完整原始碼。o: { defines, skin, morphs, fx（半透明且不寫深度）, effect（光效而非薄紗等實體）, blend:'normal'|'add'|'premultiplied' } */
export function buildSource(vertex, fragment, o) {
  let d = ''; for (const [k, v] of Object.entries(o.defines || {})) if (v !== false) d += `#define ${k} ${v === true ? 1 : v}\n`; if (o.skin) d += '#define GX_SKIN\n'; if (o.morphs) d += `#define GX_MORPHS ${o.morphs}\n`; for (const k of HOOKS) if (host.has[k]) d += `#define HOST_${k.slice(4).toUpperCase()}\n`; if (host.glsl) d += `#define HOST_EFFECT ${o.fx && o.effect ? 1 : 0}\n#define HOST_GLOW ${o.blend === 'add' || o.glow ? 1 : 0}\n`; // 材質可用 #ifdef 決定宿主提供時才加的效果
  const body = expand(fragment, { color_out: finish(o) }).replace(/\bgl_FragColor\b/g, 'gxFragColor'), out = body.includes('gxEncode('), own = !host.has.hostShadow && /\bhostShadow\s*\(/.test(body), ext = HOOKS.some((k) => host.has[k] && body.includes(k));
  return [HEAD + d + HEAD_V + expand(vertex, V), HEAD + d + HEAD_F + (out ? ENCODE + '\n' : '') + (body.includes('gxWorldPos(') ? WORLD + '\n' : '') + (own ? OWN_SHADOW + '\n' : '') + (ext ? host.glsl + '\n' : '') + body];
}

/** 通用的頂點程式：表情、蒙皮、投影都照規矩來。純色與深度材質共用 */
export const PLAIN_VERTEX = `#use <morph_decl>
#use <bone_decl>
void main(){
  #use <bone_matrix>
  #use <pos_rest>
  #use <pos_morph>
  #use <pos_bone>
  #use <pos_clip>
}`;
