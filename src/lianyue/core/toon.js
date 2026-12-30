// 動畫風卡通渲染：雙階陰影 + 明暗交界暖色帶、風格化高光、髮絲各向異性天使環、金屬 matcap、玉石透光、輪廓光、外描邊。
import * as GX from '../gl/index.js';
import { PAL } from './palette.js';
import { DETAIL } from './detail.js';
import { LOOK_GLSL, lookLite } from './skinlook.js';
import { tintGroup, TINT_GLSL, lineTint, onTint, scope } from '../custom/tint.js';

/** 全域光照（世界座標）。場景端可改；所有材質共用同一份 uniform。 */
export const G = {
  uLightDir: { value: new GX.Vector3(0.45, 0.75, 0.85).normalize() }, // 指向光源
  uSun: { value: new GX.Color(1, 1, 1) }, uShadeTint: { value: new GX.Color(1, 1, 1) },
  uSkinSun: { value: new GX.Color(1, 1, 1) }, uSkinShade: { value: new GX.Color(1, 1, 1) }, uHairShade: { value: new GX.Color(1, 1, 1) }, // 肌膚與頭髮自己的一份：場景的天光偏藍偏暗，直接乘上去臉會變成褐色
  uRim: { value: new GX.Color(0.95, 0.98, 1) }, uRimPower: { value: 0.55 },
  uShadowOn: { value: 1 }, uMode: { value: 0 }, // 0 卡通 1 素模
  uRes: { value: new GX.Vector2(1000, 1000) }, uLinePx: { value: 1.35 }, uView: { value: new GX.Vector2(1000, 1000) }, /* uRes、uLinePx：描邊粗細，以千行高的畫面計（線寬隨畫面等比）；uView：這一趟真正的畫布大小，點精靈用 */ uTime: { value: 0 },
  uHeadF: { value: new GX.Vector3(0, 0, 1) }, uHeadR: { value: new GX.Vector3(1, 0, 0) }, uHeadC: { value: new GX.Vector3(0, 1.58, 0) }, // 頭部朝前 / 角色左(+X) / 頭中心，每幀更新
  uLook: { value: 1 }, uLkKey: { value: new GX.Color(0.4, 0.4, 0.4) }, uLkSky: { value: new GX.Color(0.4, 0.4, 0.4) }, uLkGnd: { value: new GX.Color(0.3, 0.3, 0.3) }, // 肌膚的光（skinlight.js）；uLook 0＝以前的著色，只供對照
  uLkMark: { value: 1 }, // 寫進畫面 alpha 的記號（.97）：後製的螢幕空間遮蔽與接觸影看到它就放輕，臉上才不會有灰斑；去背的快照用 1
  uLkLine: { value: [.35, .55, .75] }, // 肌膚、頭髮描邊的粗細倍率；膚線往皮膚的顏色靠多少
  uFlash: { value: new GX.Vector4(0.5, 1, 0.9, 0) }, // rgb + 強度（施法泛光）
};
const col = (c) => (c && c.isColor ? c : new GX.Color(c));

export const VERT = /* glsl */`
#use <constants>
#use <morph_decl>
#use <bone_decl>
attribute float aShade; attribute vec3 aTan; attribute vec3 color; attribute vec3 aRest; // aRest：未經體型形變的靜止座標
varying vec3 vW, vN, vT, vC, vO; varying vec2 vUv; varying float vShade;
//VPARS
void main(){
  vUv = uv; vC = color; vShade = aShade; vO = aRest;
  #use <normal_rest>
  #use <bone_matrix>
  #use <normal_bone>
  vec3 tan0 = aTan;
  #ifdef GX_SKIN
    tan0 = vec4( mBone * vec4( tan0, 0.0 ) ).xyz;
  #endif
  #use <pos_rest>
  #use <pos_morph>
  #use <pos_bone>
  #use <pos_clip>
  vec4 wp = modelMatrix * vec4(pLocal,1.0);
  vW = wp.xyz; vN = normalize(mat3(modelMatrix) * nLocal); vT = mat3(modelMatrix) * tan0;
  //VMAIN
}`;
export const FRAG = /* glsl */`
#use <constants>
uniform vec3 uLightDir, uSun, uShadeTint, uSkinSun, uSkinShade, uHairShade, uRim, uHeadF, uHeadR, uHeadC; uniform float uRimPower, uShadowOn, uMode, uTime; uniform vec4 uFlash;
uniform vec3 uColor, uShade, uShade2, uBand, uSpec, uEmissive; uniform float uThr, uSoft, uThr2, uBandW, uGloss, uSpecThr, uRimK, uRecv, uOpacity, uAlphaTest, uVeil;
uniform sampler2D uMap, uMask;
varying vec3 vW, vN, vT, vC, vO; varying vec2 vUv; varying float vShade;
${LOOK_GLSL}
//TINT
//FPARS
vec3 goldCap(vec3 n, vec3 base){ // n: 視空間法線 → 三階金屬反射
  float h = n.y*.62 + n.x*-.28 + n.z*.12;
  float a = smoothstep(-.42,-.30,h), b = smoothstep(.10,.20,h), c = smoothstep(.52,.60,h), d = smoothstep(-.80,-.70,h);
  vec3 dk = base*vec3(.40,.31,.30), md = base*vec3(.74,.65,.58);
  vec3 r = mix(mix(base*vec3(.62,.50,.46), dk, d), md, a); r = mix(r, base, b); r = mix(r, min(base*1.25+vec3(.22,.20,.13), vec3(1.15)), c*.85); return r;
}
void main(){
  vec4 tex = vec4(1.);
  #ifdef USE_TMAP
    tex = texture2D(uMap, vUv);
  #endif
  float alpha = tex.a * uOpacity;
  if (alpha < uAlphaTest) discard;
  vec4 mask = vec4(0.,1.,0.,1.); // R=金屬(金線) G=AO B=自發光
  #ifdef USE_TMASK
    mask = texture2D(uMask, vUv);
  #endif
  vec3 base = tex.rgb * uColor * vC;
  #ifdef USE_TINT
    base = tint(base);
  #endif
  vec3 vn0 = dot(vN,vN) > 1e-12 ? vN : vec3(0.,0.,1.); vec3 N = normalize(vn0) * (gl_FrontFacing ? 1. : -1.), V = normalize(cameraPosition - vW);
  if (isOrthographic) V = normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));
  vec3 L = uLightDir, H = normalize(L + V);
  float hl = dot(N, L)*.5+.5, ao = vShade * mask.g;
  float shRaw = smoothstep(.25,.75, hostShadow(vW, vN)), shadow = mix(1., shRaw, uRecv*uShadowOn); // 用未翻面的 vN 偏移，雙面布料才不會自我遮蔽
  float x = hl + (ao-1.)*.75;
  float lit = smoothstep(uThr-uSoft, uThr+uSoft, x) * shadow;
  float deep = smoothstep(uThr2-.07, uThr2+.07, x);
  vec3 extra = vec3(0.);
  //SHADE_HOOK
  vec3 kSun = uSun, kShade = uShadeTint;
  //LIGHT
  vec3 sh = mix(uShade2, uShade, deep) * kShade;
  vec3 ramp = mix(sh, kSun, lit);
  float band = smoothstep(uThr-uSoft-uBandW, uThr-uSoft*.2, x) * (1.-smoothstep(uThr+uSoft*.2, uThr+uSoft+uBandW, x)) * shadow;
  ramp = mix(ramp, ramp*uBand, band);
  vec3 c = base * ramp; if (lkOver.a > .5) c = base * lkOver.rgb;
  vec3 nV = normalize((viewMatrix*vec4(N,0.)).xyz);
  float ndh = max(dot(N,H),0.), ndv = clamp(dot(N,V),0.,1.);
  #ifdef KIND_HAIR
    vec3 T = normalize(vT + N*1e-4);
    float jit = (fract(sin(floor(vUv.x*7.)*12.9898)*43758.5)-.5)*.10 + sin(vUv.x*40.)*.018;
    vec3 Hh = normalize(V + vec3(0.,.55,0.) + L*.25); float th = dot(normalize(T + N*(jit-.02)), Hh);
    float an = sqrt(max(0.,1.-th*th)); float ring = smoothstep(uSpecThr, uSpecThr+.012, pow(an, uGloss));
    c += uSpec * ring * smoothstep(.15,.55,ndv) * (.22+.78*lit) * smoothstep(.55,.8,ao);
    if (uLook > .5) { lkRim = .45; lkSun = lkBody(vW, shRaw)*mix(.5, 1., shRaw); c = lkHairC(base, N, V, L, T, ao, ndv, extra); }
  #endif
  #ifdef KIND_CLOTH
    c += uSpec * smoothstep(uSpecThr-.04, uSpecThr+.04, pow(ndh, uGloss)) * lit;
  #endif
  #ifdef KIND_SKIN
    c += uSpec * smoothstep(uSpecThr-.1, uSpecThr+.1, pow(ndh, uGloss)) * lit * .5;
    if (uLook > .5 && lkOver.a < .5) { lkRim = .35; if (lkA < 0.) lkSun = lkBody(vW, 1.); c = lkSkin(base, N, V, L, mix(1., shRaw, uShadowOn)); }
  #endif
  #ifdef KIND_METAL
    c = goldCap(nV, base) * mix(vec3(.72,.70,.80), vec3(1.), max(lit,.25)); c += uSpec * smoothstep(.62,.70,pow(ndh, uGloss)) * max(lit,.3);
  #endif
  #ifdef KIND_JADE
    float fr = pow(1.-ndv, 2.2); vec3 deepC = base*vec3(.42,.72,.66);
    c = mix(mix(base, deepC, fr*.75), base*1.12+vec3(.08,.10,.08), smoothstep(.35,.95,dot(nV,normalize(vec3(-.35,-.6,.6)))) * .55);
    c *= mix(.86,1.,lit); c += vec3(1.) * smoothstep(.60,.66,pow(ndh, uGloss)); c += uRim * smoothstep(.62,.78,1.-ndv)*.35;
  #endif
  #ifdef USE_TMASK
    vec3 gm = goldCap(normalize(nV+vec3(0.,.18,0.)), base*1.08) * mix(vec3(.74,.72,.84), vec3(1.), lit); gm += vec3(1.,.92,.70)*smoothstep(.55,.75,pow(ndh,18.))*.55*lit; c = mix(c, gm, mask.r);
    c += base * mask.b * 1.2;
  #endif
  float rimL = lkRim * smoothstep(uRimPower, uRimPower+.10, 1.-ndv) * smoothstep(-.35,.45, dot(N, normalize(L*vec3(1.,.5,-.4)+vec3(0.,.3,0.))));
  c += uRim * rimL * uRimK * (.35+.65*base);
  #ifdef SHEER
    float fz = 1.-abs(dot(N, V)); alpha = mix(alpha, 1., uVeil * fz*fz*fz); // 薄紗：斜看時纖維重疊 → 較實
  #endif
  c += uEmissive + extra;
  c = mix(c, uFlash.rgb, uFlash.a * (.25+.75*pow(1.-ndv,1.5)));
  if (uMode > .5) { float k = .5+.5*dot(nV, normalize(vec3(-.35,.55,.75))); c = vec3(mix(.10,.62,k*k)) + pow(max(dot(nV,normalize(vec3(-.3,.5,.9))),0.),24.)*.12; alpha = alpha < .3 ? alpha : 1.; }
  #ifdef KIND_SKIN
    if (uLook > .5 && alpha > .99) alpha = uLkMark;
  #endif
  gl_FragColor = vec4(c, alpha);
  #use <color_out>
}`;

const KIND = {
  cloth: { shade: '#d0d1e2', shade2: '#b7b9d3', band: '#fff3ec', thr: 0.50, soft: 0.035, thr2: 0.30, bandW: 0.03, spec: '#000000', gloss: 30, specThr: 0.6, rim: 0.28, line: PAL.line, lineW: 1 },
  silk: { base: 'cloth', shade: '#cfd2e4', shade2: '#b6bad4', band: '#fdf3f2', thr: 0.50, soft: 0.05, thr2: 0.30, bandW: 0.04, spec: '#26262b', gloss: 26, specThr: 0.62, rim: 0.34, line: PAL.line, lineW: 1 },
  skin: { shade: '#f6d3cb', shade2: '#ecbdba', band: '#ffece4', thr: 0.47, soft: 0.05, thr2: 0.22, bandW: 0.05, spec: '#1c1410', gloss: 24, specThr: 0.7, rim: 0.30, line: PAL.lineSkin, lineW: 0.85 },
  hair: { shade: '#cfd3e0', shade2: '#b2b7cb', band: '#f4f0fb', thr: 0.49, soft: 0.04, thr2: 0.29, bandW: 0.03, spec: '#4a4a50', gloss: 90, specThr: 0.80, rim: 0.32, line: '#55526e', lineW: 0.95 },
  metal: { shade: '#ffffff', shade2: '#ffffff', band: '#ffffff', thr: 0.45, soft: 0.05, thr2: 0.25, bandW: 0.02, spec: '#fff2cc', gloss: 40, specThr: 0.6, rim: 0.25, line: PAL.lineGold, lineW: 0.75 },
  jade: { shade: '#ffffff', shade2: '#ffffff', band: '#ffffff', thr: 0.42, soft: 0.08, thr2: 0.2, bandW: 0.02, spec: '#ffffff', gloss: 60, specThr: 0.6, rim: 0.2, line: '#1f6a5a', lineW: 0.7 },
};
/** 各質感用哪一份光（batch.js 也用） */
export const LIGHT = { skin: 'kSun = uSkinSun; kShade = uSkinShade;', hair: 'kShade = uHairShade;' };
/** 建立/取得卡通材質。
 *  {name(唯一), kind:'cloth|silk|skin|hair|metal|jade', color, map, mask, shade, shade2, band, thr, soft, spec, gloss, specThr, rim, recv(接收陰影 0..1), emissive, side, transparent, opacity, alphaTest, depthWrite,
 *   tint(換色群組，見 custom/tint.js；預設依 kind：cloth/silk→'A', skin, hair, metal→'gold', jade；false=不可換色), sheer(薄紗：半透明＋深度預繪，只混合最外一層), veil(斜看時變實的程度 0..1),
 *   line(描邊色), lineW(描邊倍率，0=不描邊), hook:{vpars, vmain, fpars, shade, uniforms}}  hook.shade 可改寫 lit(0..1)、deep、base、extra、N */
export function toon(o) {
  const sc = scope(), cache = sc.materials; if (cache.has(o.name)) return cache.get(o.name);
  const d = { ...(KIND[o.kind || 'cloth']), ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) }, k = o.kind === 'silk' ? 'cloth' : o.kind || 'cloth', h = o.hook || {};
  const u = {
    ...G, ...sc.head,
    uColor: { value: col(d.color || '#ffffff').clone() }, uShade: { value: col(d.shade).clone() }, uShade2: { value: col(d.shade2).clone() }, uBand: { value: col(d.band).clone() }, uSpec: { value: col(d.spec).clone() }, uEmissive: { value: col(d.emissive || '#000000').clone() },
    uThr: { value: d.thr }, uSoft: { value: d.soft }, uThr2: { value: d.thr2 }, uBandW: { value: d.bandW }, uGloss: { value: d.gloss }, uSpecThr: { value: d.specThr }, uRimK: { value: d.rim }, uRecv: { value: d.recv ?? 0.85 }, uOpacity: { value: d.opacity ?? 1 }, uAlphaTest: { value: d.alphaTest ?? 0.01 }, uVeil: { value: d.veil ?? 0.75 },
    uMap: { value: d.map || null }, uMask: { value: d.mask || null }, ...(h.uniforms || {}),
  };
  const tn = d.tint === false ? null : tintGroup(d.tint || { skin: 'skin', hair: 'hair', metal: 'gold', jade: 'jade', cloth: 'A' }[k]); if (tn) Object.assign(u, tn.uniforms);
  const def = { ['KIND_' + k.toUpperCase()]: 1 }; if (d.map) def.USE_TMAP = 1; if (d.mask) def.USE_TMASK = 1; if (tn) def.USE_TINT = 1; if (d.sheer) { def.SHEER = 1; d.transparent = true; }
  const m = new GX.ShaderMaterial({ name: o.name, uniforms: u, defines: def, isEffect: false, side: d.side ?? GX.FrontSide, transparent: !!d.transparent, depthWrite: d.depthWrite ?? true,
    vertexShader: VERT.replace('//VPARS', h.vpars || '').replace('//VMAIN', h.vmain || ''), fragmentShader: FRAG.replace('//LITE', lookLite()).replace('//TINT', tn ? TINT_GLSL(tn.n, tn.name) : '').replace('//FPARS', h.fpars || '').replace('//SHADE_HOOK', h.shade || '').replace('//LIGHT', LIGHT[k] || '') });
  if (d.polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = d.polygonOffset; m.polygonOffsetUnits = d.polygonOffset; }
  m.userData = { kind: k, tint: tn, hook: h, head: sc.head, sheer: !!d.sheer, preShift: h.pre || '', outlineColor: d.line, outlineWidth: d.lineW, alphaMap: d.alphaTest > 0.05 ? d.map : null, alphaTest: d.alphaTest ?? 0 };
  if (tn?.name === 'skin') { const s0 = [u.uShade.value.clone(), u.uShade2.value.clone()]; onTint((slot, c) => { if (slot !== 'skin') return; const t = GX.MathUtils.smoothstep(Math.max(c.g, c.b) - c.r, 0, 0.12), mx = Math.max(c.r, c.g, c.b, 1e-3); [u.uShade, u.uShade2].forEach((x, i) => { const y = s0[i].r * .21 + s0[i].g * .72 + s0[i].b * .07; x.value.copy(s0[i]); if (t > 0) x.value.lerp(new GX.Color(Math.pow(c.r / mx, .7), Math.pow(c.g / mx, .7), Math.pow(c.b / mx, .7)).multiplyScalar(y * 1.08), t); }); }, m); } // 冷膚色（玉青等）的陰影改用同色相，不用暖粉
  cache.set(o.name, m); return m;
}
const OV = /* glsl */`
#use <constants>
#use <morph_decl>
#use <bone_decl>
attribute vec3 aSmooth; attribute float aOutline; uniform float uW, uLinePx; uniform vec2 uRes; varying vec2 vUv;
void main(){ vUv = uv;
  vec3 nLocal = aSmooth;
  #use <bone_matrix>
  #use <normal_bone>
  #use <pos_rest>
  #use <pos_morph>
  #use <pos_bone>
  vec4 mv = modelViewMatrix * vec4(pLocal,1.); vec3 n = normalize(normalMatrix * nLocal);
  bool ortho = projectionMatrix[2][3] == 0.; float wpp = 2./(abs(projectionMatrix[1][1])*uRes.y) * (ortho ? 1. : -mv.z);
  float px = uLinePx * uRes.y/1000.; float w = clamp(px*wpp, .00035, max(.0021, 1.1*wpp)) * uW * aOutline;
  mv.xyz += n*w; mv.z -= w*.6 + (w < 1e-5 ? .0004 : 0.); gl_Position = projectionMatrix * mv;
}`;
const OF = /* glsl */`uniform vec3 uC, uSun; uniform float uMode, uAT, uMk; uniform sampler2D uMap; varying vec2 vUv;
void main(){ 
 #ifdef USE_AT
  if (texture2D(uMap, vUv).a < uAT) discard;
 #endif
 gl_FragColor = vec4(uMode>.5 ? vec3(.02) : uC*mix(vec3(1.),uSun,.5), uMk);
 #use <color_out>
}`;
/** 合併版（core/batch.js）：整個 slot 一次畫完，顏色與粗細查表 */
export const OV_BATCH = OV.replace('uniform float uW, uLinePx;', 'attribute float aLine; uniform vec4 uL[LINE_N]; uniform float uLinePx; uniform float uLkMark; flat varying vec4 vL;').replace('void main(){ vUv = uv;', 'void main(){ vUv = uv; vec4 lineK = uL[int(aLine + .5)]; vL = vec4(lineK.rgb, lineK.a < 0. ? uLkMark : 1.); lineK.a = abs(lineK.a);').replace('* uW * aOutline', '* lineK.a * aOutline');
export const OF_BATCH = OF.replace('uniform vec3 uC, uSun;', 'uniform vec3 uSun; flat varying vec4 vL;').replace('uC*mix', 'vL.rgb*mix').replace(', uMk;', ';').replace('uMk)', 'vL.a)').replace('uniform sampler2D uMap; ', '');
export function outlineMaterial(mat) {
  const oc = scope().outlines; if (oc.has(mat)) return oc.get(mat); const d = mat.userData;
  const c0 = col(d.outlineColor || PAL.line).clone(), w0 = d.outlineWidth ?? 1, k = d.kind === 'skin' ? 0 : d.kind === 'hair' ? 1 : -1, warm = new GX.Color('#b5705f'), skin = k === 0 && d.tint?.uniforms.uKt?.value[0], out = new GX.Color(); // 肌膚的畫法會收細描邊、把膚線換成那個人膚色的深一階（深膚色才不會有亮邊）
  const m = new GX.ShaderMaterial({ name: mat.name + '__outline', isEffect: false, side: GX.BackSide, vertexShader: OV, fragmentShader: OF, defines: d.alphaMap ? { USE_AT: 1 } : {}, uniforms: { uC: { get value() { const K = G.uLkLine.value; if (skin) warm.setRGB(skin.r * .52, skin.g * .28, skin.b * .22); return k || !K[2] ? c0 : out.copy(c0).lerp(warm, K[2]); } }, uW: { get value() { return k < 0 ? w0 : w0 * G.uLkLine.value[k]; } }, uMap: { value: d.alphaMap || null }, uAT: { value: d.alphaTest || 0 }, uRes: G.uRes, uLinePx: G.uLinePx, uMode: G.uMode, uSun: G.uSun, uMk: { get value() { return k || G.uLook.value < .5 ? 1 : G.uLkMark.value; } } } }); // uMk：膚線也寫肌膚的記號，後製才不會把它壓成黑點
  if (d.tint) { const c1 = c0.clone(); onTint((slot) => { if (d.tint.slots[0] === slot) lineTint(d.tint, c1, c0); }, mat); }
  oc.set(mat, m); return m;
}
/** 程式繪製貼圖：draw(ctx2d, w, h)。srgb=false 用於 mask。注意 canvas y=0 在上 → uv v=1 在上（flipY 預設開）。 */
/** 貼圖解析度倍率（core/detail.js）：畫的內容與座標不變，只是像素變少。真正作畫延到上傳的那一刻，所以建立角色時不花時間、記憶體裡也不留原稿 */
export function canvasTex(w, h, draw, { srgb = true, repeat = false } = {}) {
  const k = Math.max(DETAIL.on ? DETAIL.tex : 1, Math.min(1, 64 / Math.min(w, h))), t = new GX.BakedTexture(w, h, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), draw);
  t.colorSpace = srgb ? GX.SRGBColorSpace : GX.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = GX.LinearMipmapLinearFilter; if (repeat) t.wrapS = t.wrapT = GX.RepeatWrapping; return t;
}
