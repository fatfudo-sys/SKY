// 從 SKY 引擎的 COMMON（著色器共用片段）取出角色需要的部分：霧、陰影階層、雲影。
// 直接用引擎當下的原始碼，不另抄一份：引擎改了霧或陰影，角色跟著改，兩邊永遠同一套算法。

/** 把 GLSL 切成最外層的宣告。回傳 [{ names, text }]，依原順序 */
export function slice(src) {
  src = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ''); const out = [], n = src.length; let i = 0;
  const push = (text, names) => { if (names.length) out.push({ text: text.trim(), names }); };
  while (i < n) {
    if (/\s/.test(src[i])) { i++; continue; }
    if (src[i] === '#') { // 前置指令：#if 區塊整段當一塊，其餘一行一塊
      let end = i, depth = 0; do { let e = src.indexOf('\n', end); if (e < 0) e = n; const line = src.slice(end, e); if (/^\s*#\s*if/.test(line)) depth++; else if (/^\s*#\s*endif/.test(line)) depth--; end = e + 1; } while (depth > 0 && end < n);
      const text = src.slice(i, end); push(text, [...text.matchAll(/#\s*define\s+(\w+)/g)].map((m) => m[1])); i = end; continue;
    }
    let j = i, d = 0, body = false; for (; j < n; j++) { const c = src[j]; if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--; else if (c === '{') { d++; body = true; } else if (c === '}') { d--; if (body && d === 0) { j++; break; } } else if (c === ';' && d === 0) { j++; break; } }
    const text = src.slice(i, j); i = j; if (/^\s*(precision|layout|struct)\b/.test(text)) continue;
    if (body) { const m = /(\w+)\s*\(/.exec(text); push(text, m ? [m[1]] : []); continue; }
    const m = /^\s*(?:uniform|const)\s+(?:(?:highp|mediump|lowp)\s+)?\w+\s+([\s\S]*);$/.exec(text); if (!m) continue; // 一行可宣告多個名稱
    const names = []; let k = 0, from = 0; const list = m[1] + ','; for (let p = 0; p < list.length; p++) { if ('([{'.includes(list[p])) k++; else if (')]}'.includes(list[p])) k--; else if (list[p] === ',' && k === 0) { names.push(/^\s*(\w+)/.exec(list.slice(from, p))?.[1]); from = p + 1; } } push(text, names.filter(Boolean));
  }
  return out;
}

/** 取出 roots 與它們用到的一切，所有名稱加上前綴，避免和角色材質自己的 uTime 等撞名。回傳 { glsl, uniforms: 原名[] } */
export function extract(src, roots, prefix = 'sky_') {
  const chunks = slice(src), by = new Map(); chunks.forEach((c) => c.names.forEach((k) => by.set(k, [...(by.get(k) || []), c]))); const use = new Set(), todo = [...roots];
  for (const r of roots) if (!by.has(r)) throw new Error('引擎的 COMMON 裡找不到 ' + r);
  const seen = new Set(); while (todo.length) { const k = todo.pop(); if (seen.has(k) || !by.has(k)) continue; seen.add(k); for (const c of by.get(k)) { use.add(c); for (const w of c.text.match(/[A-Za-z_]\w*/g) || []) if (!seen.has(w)) todo.push(w); } }
  const picked = chunks.filter((c) => use.has(c)), names = new Set(picked.flatMap((c) => c.names)), uniforms = picked.filter((c) => /^uniform\b/.test(c.text)).flatMap((c) => c.names);
  return { glsl: picked.map((c) => c.text.replace(/(\.?)\b([A-Za-z_]\w*)/g, (t, dot, w) => (!dot && names.has(w) ? prefix + w : t))).join('\n'), uniforms };
}

/** 角色端的三個掛勾。SKY 的著色器直接寫顯示色，所以在顯示空間套亮度與霧，再轉回線性交給角色的收尾 */
export const HOOKS_GLSL = /* glsl */`
uniform vec3 uSkyLit; uniform float uSkyLate, uSkyFade; uniform highp sampler2D uSkyDepth;
vec3 skyEnc(vec3 c){ c = max(c, vec3(0.)); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(vec3(.0031308), c)); }
vec3 skyDec(vec3 c){ c = max(c, vec3(0.)); return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(vec3(.04045), c)); }
float hostShadow(vec3 wp, vec3 n){ return sky_treeSh(wp, normalize(n)); }
vec3 hostLight(vec3 c, vec3 wp){
  if (wp.y < sky_uClipY) discard; // 倒影：水面以下不入鏡
#if HOST_EFFECT
  return c * skyDec(clamp(sky_fog(vec3(1.), wp) - sky_fog(vec3(0.), wp), 0., 1.)); // 光效只被霧吃掉，不疊霧色、不受日照
#else
  vec3 d = skyEnc(c);
#if HOST_GLOW
  float glow = 1.; // 靈晶、流光自己發光，夜裡不跟著變暗
#else
  float glow = smoothstep(1.02, 1.5, max(d.r, max(d.g, d.b))); // 其餘材質裡超過 1 的部分（發亮的紋樣）也算
#endif
  vec3 e = d * uSkyLit; float m = max(e.r, max(e.g, e.b)); if (m > .68) e *= (.68 + (m - .68) / (1. + (m - .68) / .30)) / m; // 收肩：引擎的後製會再提亮，白衣、白髮與臉才留得住層次
  d = mix(e, d, glow);
  return skyDec(sky_fog(d, wp));
#endif
}
float skyMetres(float z){ return 2. * .08 * 5000. / (5000.08 - (z * 2. - 1.) * 4999.92); }
float hostVisible(vec3 wp, vec4 fc){
  if (uSkyLate < .5) return 1.; // 場景緩衝裡有深度，硬體自己會擋
  float s = texelFetch(uSkyDepth, ivec2(fc.xy), 0).r;
#if HOST_EFFECT
  return smoothstep(0., 1., clamp((skyMetres(s) - skyMetres(fc.z)) / uSkyFade + .5, 0., 1.));
#else
  return fc.z <= s + 2e-7 ? 1. : 0.;
#endif
}
`;
