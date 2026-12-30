// 合併材質：同一個 slot 裡不透明、無表情的部位共用一份頂點緩衝與一支程式，每種材質只是參數表裡的一格（aMat 指明用哪一格）。
// 各材質自己的 hook 照樣有效：併成「if (iM == 第幾格) { … }」。換色、發光等即時修改仍寫在原本的材質上，繪製時才抄進表裡。
import * as GX from '../gl/index.js';
import { lookLite } from './skinlook.js';
import { VERT, FRAG, G, LIGHT, outlineMaterial, OV_BATCH, OF_BATCH } from './toon.js';
import { DETAIL } from './detail.js';

const KINDS = ['skin', 'cloth', 'metal', 'jade'], ROW = 6, ROOM = 112; // ROOM：一支程式的材質表最多佔幾個 uniform 向量。手機片元下限 224，宿主的光影霧與共用參數約佔 90
/** 參數表的一格：六列 vec4（emissive 只有整批裡有人用到才多一列） */
const PACK = [['uColor', 'uThr'], ['uShade', 'uSoft'], ['uShade2', 'uThr2'], ['uBand', 'uBandW'], ['uSpec', 'uGloss']];
/** 可以併進批次的材質：不透明、寫深度、沒有自訂混合 */
export const batchable = (m) => !!m.userData.kind && !m.transparent && m.depthWrite && !m.polygonOffset && !m.userData.alphaMap && !m.userData.solo;
/** 毛髮自成一類（各向異性高光、自己的貼圖）；其餘四種質感共用一支 */
const family = (m) => (m.userData.kind === 'hair' ? 'hair' : 'solid');

const split = (src) => { // 宣告 → 名稱與型別；其餘函式整段保留
  const uni = new Map(), rest = src.replace(/\buniform\s+(?:(?:high|medium|low)p\s+)?(\w+)\s+([^;]+);/g, (_, t, l) => { for (const n of l.split(',')) { const [, k, a] = /(\w+)\s*(\[[^\]]*\])?/.exec(n.trim()); uni.set(k, t + ' ' + k + (a || '')); } return ''; }).trim(); return { uni, rest };
};
const defs = (src) => new Set([...src.matchAll(/(?:^|[\n;}])\s*(?:const\s+)?(?:float|vec[234]|mat[234]|int|bool|void)\s+(\w+)\s*[(=]/g)].map((m) => m[1]).concat([...src.matchAll(/#define\s+(\w+)/g)].map((m) => m[1])));

/** 一組材質能不能放進同一支程式：hook 用到的同名 uniform 必須是同一個物件，函式同名必須同文 */
class Pool {
  constructor(fam) { this.fam = fam; this.mats = []; this.uni = new Map(); this.decl = new Map(); this.funcs = new Map(); this.names = new Set(); this.v = new Map(); this.map = undefined; this.tints = new Set(); this.keys = 0; }
  take(m) {
    if (this.mats.includes(m)) return true; const h = m.userData.hook, f = split(h.fpars || ''), n = defs(f.rest), map = m.uniforms.uMap.value;
    const tn = m.userData.tint, keys = this.keys + (tn && !this.tints.has(tn) ? tn.n * 2 : 0); if (this.mats.length && (this.mats.length + 1) * (ROW + 1) + keys > ROOM || (h.vpars && h.vpars.includes('varying'))) return false;
    for (const [k, u] of Object.entries(h.uniforms || {})) if (this.uni.has(k) && this.uni.get(k) !== u) return false;
    for (const [k, d] of f.uni) if (this.decl.has(k) && this.decl.get(k) !== d) return false; if (f.rest && !this.funcs.has(f.rest)) for (const k of n) if (this.names.has(k)) return false;
    if (this.fam === 'hair') { if (this.map !== undefined && this.map !== map) return false; this.map = map; }
    for (const [k, u] of Object.entries(h.uniforms || {})) this.uni.set(k, u); for (const [k, d] of f.uni) this.decl.set(k, d); if (f.rest && !this.funcs.has(f.rest)) { this.funcs.set(f.rest, 1); n.forEach((k) => this.names.add(k)); } if (tn) this.tints.add(tn); this.keys = keys; this.mats.push(m); return true;
  }
}
const must = (s, a, b) => { if (!s.includes(a)) throw new Error('batch：找不到 ' + a.slice(0, 40)); return s.replace(a, () => b); };
const block = (s, kind, f) => { const a = `  #ifdef KIND_${kind.toUpperCase()}\n`, i = s.indexOf(a), j = s.indexOf('#endif', i); if (i < 0) throw new Error('batch：找不到 ' + kind); return s.slice(0, i) + f(s.slice(i + a.length, j)) + s.slice(j + 6); };

function build(pool) {
  const M = pool.mats, hair = pool.fam === 'hair', maps = [], masks = [], tints = []; let keys = 0;
  const layer = (l, t) => (t ? (l.includes(t) ? l.indexOf(t) : l.push(t) - 1) + 1 : 0);
  const info = M.map((m) => { const u = m.uniforms, tn = m.userData.tint; let t = tn && tints.find((q) => q.tn === tn); if (tn && !t) { tints.push(t = { tn, at: keys }); keys += tn.n; } return { m, map: hair ? (u.uMap.value ? 1 : 0) : layer(maps, u.uMap.value), mask: hair ? 0 : layer(masks, u.uMask.value), kind: hair ? 0 : KINDS.indexOf(m.userData.kind), tint: t ? [t.at, tn.n, tn.name === 'skin' || tn.name === 'line' ? 1 : 0] : [0, 0, 0] }; });
  const glow = M.some((m) => { const e = m.uniforms.uEmissive.value; return m.userData.live || e.r + e.g + e.b > 0; }), rows = ROW + (glow ? 1 : 0), N = M.length;
  const table = new Float32Array(N * rows * 4), key = new Float32Array(Math.max(1, keys) * 8);
  const fill = () => { M.forEach((m, i) => { const u = m.uniforms; let o = i * rows * 4; for (const [c, s] of PACK) { const v = u[c].value; table[o] = v.r; table[o + 1] = v.g; table[o + 2] = v.b; table[o + 3] = u[s].value; o += 4; } table[o] = u.uSpecThr.value; table[o + 1] = u.uRimK.value; table[o + 2] = u.uRecv.value; if (glow) { const e = u.uEmissive.value; table[o + 4] = e.r; table[o + 5] = e.g; table[o + 6] = e.b; } }); return table; };
  const fillKeys = () => { for (const { tn, at } of tints) for (let i = 0; i < tn.n; i++) { const a = tn.uniforms.uKs.value[i], b = tn.uniforms.uKt.value[i], o = (at + i) * 8; key[o] = a.r; key[o + 1] = a.g; key[o + 2] = a.b; key[o + 4] = b.r; key[o + 5] = b.g; key[o + 6] = b.b; } return key; };
  const uniforms = { ...G, ...M[0].userData.head }; for (const [k, u] of pool.uni) uniforms[k] = u; Object.assign(uniforms, { uM: { get value() { return fill(); } }, uKey: { get value() { return fillKeys(); } } });
  const D = DETAIL, tex = []; if (hair) { if (pool.map) uniforms.uMap = { value: pool.map }; } else { if (maps.length) tex.push(uniforms.uMapA = { value: new GX.ArrayTexture(maps, D.layer) }); if (masks.length) tex.push(uniforms.uMaskA = { value: new GX.ArrayTexture(masks, D.mask) }); }
  // 頂點：把格號、貼圖層、色鍵範圍原樣帶到片元
  const at = (i, s) => `  if (iM == ${i}) {\n${s}\n  }`, vm = M.map((m, i) => (m.userData.hook.vmain ? at(i, m.userData.hook.vmain) : '')).filter(Boolean).join('\n'), vp = [...new Set(M.map((m) => m.userData.hook.vpars || ''))].join('\n');
  const vs = must(must(VERT, '//VPARS', `attribute vec4 aMat, aKey; flat varying vec4 vM; flat varying vec4 vKey;\n${vp}`), '//VMAIN', `vM = aMat; vKey = aKey;${vm ? '\n  int iM = int(aMat.x + .5);\n' + vm : ''}`);
  // 片元：把逐材質的 uniform 換成查表
  const macro = PACK.map(([c, s], i) => `#define ${c} (uM[iR+${i}].rgb)\n#define ${s} (uM[iR+${i}].a)`).join('\n') + `\n#define uSpecThr (uM[iR+5].x)\n#define uRimK (uM[iR+5].y)\n#define uRecv (uM[iR+5].z)\n#define uEmissive ${glow ? '(uM[iR+6].rgb)' : 'vec3(0.)'}\n#define uOpacity 1.\n#define uAlphaTest .01`;
  let s = FRAG; s = must(s, 'uniform vec3 uColor, uShade, uShade2, uBand, uSpec, uEmissive; uniform float uThr, uSoft, uThr2, uBandW, uGloss, uSpecThr, uRimK, uRecv, uOpacity, uAlphaTest, uVeil;\nuniform sampler2D uMap, uMask;', `uniform vec4 uM[${N * rows}], uKey[${Math.max(1, keys) * 2}]; ${maps.length ? 'uniform sampler2DArray uMapA; ' : ''}${masks.length ? 'uniform sampler2DArray uMaskA; ' : ''}${hair && pool.map ? 'uniform sampler2D uMap; ' : ''}\nflat varying vec4 vM; flat varying vec4 vKey;\n${macro}`);
  const cap = Math.max(1, ...tints.map((t) => t.tn.n)), skin = info.some((q) => q.tint[2]), other = info.some((q) => q.tint[1] && !q.tint[2]);
  s = must(s, '//TINT', `vec3 tint(vec3 c){
  int st = int(vKey.x + .5), n = int(vKey.y + .5); if (n == 0) return c; vec3 g = sqrt(max(c, 0.)), a = vec3(0.), b = vec3(0.); float s = 0.;
  for (int i = 0; i < ${cap}; i++) { float on = i < n ? 1. : 0.; int k = (st + min(i, n - 1)) * 2; vec3 q = uKey[k].rgb, d = g - sqrt(q); float w = 1./(dot(d,d) + .0012); w *= w * on; a += w*uKey[k+1].rgb; b += w*q; s += w; }
  ${skin ? `if (vKey.z > .5) return c * a / max(b, vec3(1e-4));` : ''}
  ${other ? `a /= s; b /= s; const vec3 Y = vec3(.2126,.7152,.0722); float k = dot(c,Y)/max(dot(b,Y),1e-4); vec3 q = sqrt(a) - sqrt(b);
  return max(a*k + (c - b*k)*exp(-dot(q,q)*22.), 0.);` : 'return c;'}
}`);
  s = must(s, '//LITE', lookLite());
  s = must(s, '//FPARS', [...[...pool.decl].map(([k, d]) => (k in G || M[0].userData.head[k] ? '' : `uniform ${d};`)), ...pool.funcs.keys()].join('\n'));
  s = must(s, 'void main(){\n  vec4 tex = vec4(1.);', `void main(){\n  int iM = int(vM.x + .5), iR = iM * ${rows}; vec4 tex = vec4(1.);`);
  const uvA = (T, l) => `texture(${T}, vec3(vUv, max(${l} - 1., 0.)))`;
  s = must(s, '  #ifdef USE_TMAP\n    tex = texture2D(uMap, vUv);\n  #endif', hair ? (pool.map ? '  tex = texture2D(uMap, vUv);' : '') : maps.length ? `  { vec4 t = ${uvA('uMapA', 'vM.y')}; if (vM.y > .5) tex = t; }` : '');
  s = must(s, '  #ifdef USE_TMASK\n    mask = texture2D(uMask, vUv);\n  #endif', masks.length ? `  { vec4 t = ${uvA('uMaskA', 'vM.z')}; if (vM.z > .5) mask = t; }` : '');
  s = must(s, '  #ifdef USE_TINT\n    base = tint(base);\n  #endif', '  base = tint(base);');
  s = must(s, '//SHADE_HOOK', M.map((m, i) => { const h = m.userData.hook.shade, t = tints.find((q) => q.tn === m.userData.tint); return h ? (t ? '\n#define USE_TINT\n' : '\n') + at(i, h.replace(/\buK([st])\[(\d+)\]/g, (_, w, n) => `uKey[${(t.at + +n) * 2 + (w === 't' ? 1 : 0)}].rgb`)) + (t ? '\n#undef USE_TINT' : '') : ''; }).filter(Boolean).join('\n'));
  const have = new Set(info.map((q) => q.kind)); s = block(s, 'hair', (b) => (hair ? b : '')); KINDS.forEach((k, i) => { s = block(s, k, (b) => (hair || !have.has(i) ? '' : `  if (vM.w > ${i - .5} && vM.w < ${i + .5}) {\n${b}  }`)); });
  s = must(s, '//LIGHT', hair ? LIGHT.hair : have.has(0) ? `if (vM.w < .5) { ${LIGHT.skin} }` : '');
  const i = s.indexOf('  #ifdef USE_TMASK'), j = s.indexOf('#endif', i), body = s.slice(i, j).split('\n').slice(1).join('\n'); s = s.slice(0, i) + (masks.length ? `  if (vM.z > .5) {\n${body}  }` : '') + s.slice(j + 6);
  s = must(s, '  #ifdef SHEER', '  #ifdef NEVER');
  const mk = (side) => { const m = new GX.ShaderMaterial({ name: `batch_${pool.fam}${side ? '_2' : ''}`, uniforms, isEffect: false, side, vertexShader: vs, fragmentShader: s }); m.userData = { batch: M, kind: pool.fam }; return m; };
  return { info, mats: new Map(), mk, tex };
}

/** 整個 slot 的描邊共用一支程式：顏色與粗細查表 */
function lineMat(mats) {
  const src = mats.map((m) => outlineMaterial(m).uniforms), a = new Float32Array(mats.length * 4), u0 = src[0];
  const uL = { get value() { src.forEach((u, i) => { const c = u.uC.value; a[i * 4] = c.r; a[i * 4 + 1] = c.g; a[i * 4 + 2] = c.b; a[i * 4 + 3] = u.uW.value * (u.uMk.value < .99 ? -1 : 1); }); return a; } };
  // 個別材質改過描邊著色器的（arms.js 的 noFlipLine）：同樣的處理只套在那幾格
  const own = mats.map((m, i) => (outlineMaterial(m).vertexShader.includes('determinant') ? i : -1)).filter((i) => i >= 0), pick = own.map((i) => `lk == ${i}`).join(' || '); let vs = OV_BATCH.replace(/LINE_N/g, 32);
  if (own.length) { vs = must(vs, '* lineK.a * aOutline;', '* lineK.a * aOutline; int lk = int(aLine + .5); bool own = ' + pick + ';\n#ifdef GX_SKIN\n if (own) w *= smoothstep(.12, .45, determinant(mat3(mBone)));\n#endif\n'); vs = must(vs, 'mv.z -= ', 'mv.z -= (own && abs(aOutline - .9) < .02 ? .020 : 0.) + '); }
  return new GX.ShaderMaterial({ name: 'batch__outline', isEffect: false, side: GX.BackSide, vertexShader: vs, fragmentShader: OF_BATCH, uniforms: { uL, uRes: u0.uRes, uLinePx: u0.uLinePx, uMode: u0.uMode, uSun: u0.uSun, uLkMark: G.uLkMark } });
}

const cat = (list, n, T, scale = 1) => { const out = new T(list.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of list) { if (scale === 1) out.set(a, o); else for (let i = 0; i < a.length; i++) { const v = a[i] * scale; out[o + i] = v < -32767 ? -32767 : v > 32767 ? 32767 : Math.round(v); } o += a.length; } return new GX.BufferAttribute(out, n, scale !== 1); };
/** 蒙皮權重壓成位元組，總和補足 255 */
const bytes = (list) => { const out = new Uint8Array(list.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of list) for (let i = 0; i < a.length; i += 4) { let s = 0; for (let k = 0; k < 4; k++) s += out[o + k] = Math.round(a[i + k] * 255); out[o] += 255 - s; o += 4; } return new GX.BufferAttribute(out, 4, true); };

/** entries（同一個 slot、皆 batchable、已簡化）→（分段的 generator）{ groups:[{ mat, geo, low }], line:{ mat, geo }, low, tex }，全部共用同一份頂點 */
export function* makeBatches(es) {
  const pools = []; for (const e of es) { const f = family(e.mat); let p = pools.find((q) => q.fam === f && q.take(e.mat)); if (!p) { p = new Pool(f); if (!p.take(e.mat)) return null; pools.push(p); } e.pool = p; }
  const built = new Map(pools.map((p) => [p, build(p)])), lines = [...new Set(es.filter((e) => e.outline).map((e) => e.mat))]; if (lines.length > 32) return null;
  const n = es.reduce((s, e) => s + e.g.attributes.position.count, 0), mat = new Uint8Array(n * 4), key = new Uint8Array(n * 4), lid = new Uint8Array(n); let base = 0;
  for (const e of es) { const c = e.g.attributes.position.count, B = built.get(e.pool), k = e.pool.mats.indexOf(e.mat), q = B.info[k], l = Math.max(0, lines.indexOf(e.mat)); for (let i = base; i < base + c; i++) { mat[i * 4] = k; mat[i * 4 + 1] = q.map; mat[i * 4 + 2] = q.mask; mat[i * 4 + 3] = q.kind; key[i * 4] = q.tint[0]; key[i * 4 + 1] = q.tint[1]; key[i * 4 + 2] = q.tint[2]; lid[i] = l; } e.base = base; base += c; }
  yield; const get = (k) => es.map((e) => e.g.attributes[k].array), S = 32767, A = { position: cat(get('position'), 3, Float32Array), normal: cat(get('normal'), 3, Int16Array, S), uv: cat(get('uv'), 2, Float32Array), color: cat(get('color'), 3, Float32Array), skinIndex: cat(get('skinIndex'), 4, Uint16Array), skinWeight: bytes(get('skinWeight')), aShade: cat(get('aShade'), 1, Float32Array), aOutline: cat(get('aOutline'), 1, Float32Array), aSmooth: cat(get('aSmooth'), 3, Int16Array, S), aRest: cat(get('aRest'), 3, Float32Array), aMat: new GX.BufferAttribute(mat, 4), aKey: new GX.BufferAttribute(key, 4), aLine: new GX.BufferAttribute(lid, 1) };
  if (pools.some((p) => p.fam === 'hair')) A.aTan = cat(get('aTan'), 3, Int16Array, S);
  yield; const shared = { attrs: A }, geo = (list, pick, more = null) => { const g = new GX.BufferGeometry(), ranges = []; for (const k in A) g.attributes[k] = A[k]; const n0 = list.reduce((s, e) => s + pick(e).length, 0), len = n0 + (more ? list.reduce((s, e) => s + more(e).length, 0) : 0), I = n < 65535 ? new Uint16Array(len) : new Uint32Array(len); let o = 0; for (const e of list) { const a = pick(e), b = e.base; ranges.push({ part: e.part, name: e.name, start: o, end: o + a.length }); for (let i = 0; i < a.length; i++) I[o++] = a[i] + b; } if (more) { for (const e of list) { const a = more(e), b = e.base; for (let i = 0; i < a.length; i++) I[o++] = a[i] + b; } g.userData.lod = [n0, len - n0]; g.setDrawRange(0, n0); } g.setIndex(new GX.BufferAttribute(I, 1)); g.userData.ranges = ranges; g.userData.shared = shared; return g; };
  const near = (e) => e.lists[0], far = (e) => e.lists[1], low = (e) => e.lists[2], main = (l) => { const g = geo(l, near, far); return g; }, groups = new Map(); for (const e of es) { const k = `${pools.indexOf(e.pool)}|${e.mat.side}|${e.renderOrder}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
  const out = []; for (const l of groups.values()) { const B = built.get(l[0].pool), side = l[0].mat.side; if (!B.mats.has(side)) B.mats.set(side, B.mk(side)); out.push({ mat: B.mats.get(side), geo: main(l), low: geo(l, low), order: l[0].renderOrder, names: l.map((e) => e.name), parts: [...new Set(l.map((e) => e.part))] }); yield; }
  const ol = es.filter((e) => e.outline), cast = es.filter((e) => e.cast);
  return { groups: out, line: ol.length ? { mat: lineMat(lines), geo: main(ol) } : null, cast: cast.length ? geo(cast, low) : null, tex: [...built.values()].flatMap((b) => b.tex.map((u) => u.value)) };
}
