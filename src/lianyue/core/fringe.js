// 額頭上的髮影：陰影貼圖的一格和髮與膚的間隙差不多大，照不出瀏海，所以每款髮型自己烘一張小圖。
// 圖以頭的豎軸攤開（橫＝方位角、直＝高度，靜止座標），記著那裡有沒有頭髮、離皮膚多遠；著色器沿著光往外推那段間隙再查。說明見 docs/modules/skinlook.md。
import * as GX from '../gl/index.js';
const W = 96, H = 72, A = 1.45, Y0 = 1.51, Y1 = 1.67, ZC = 0.02, GAP = 0.03;
export const fringeTex = () => { const t = new GX.DataTexture(new Uint8Array(W * H * 4), W, H); t.minFilter = t.magFilter = GX.LinearFilter; t.needsUpdate = true; return t; };
/** 臉的 hook 用：p 頭部座標，lh 光在頭部座標的方向（左、上、前）→ x 受光 0..1，y 髮下的凹處 0..1 */
export const FRINGE_GLSL = /* glsl */`
uniform sampler2D uLkFringe; // R 有髮、G 間隙、B 有髮（寬）
vec2 lkFringe(vec3 p, vec3 lh){
  float z = p.z+${ZC}, r = length(vec2(p.x,z)), dn = max((lh.x*p.x+lh.z*z)/r, .30); vec2 q = vec2(atan(p.x,z), p.y), d = vec2((lh.x*z-lh.z*p.x)/(r*r), lh.y)/dn;
  #define FRQ(a) texture2D(uLkFringe, vec2((a).x/${(2 * A).toFixed(2)}+.5, ((a).y-${Y0})/${(Y1 - Y0).toFixed(2)}))
  vec4 a = FRQ(q); float g = min(a.g*${GAP}, .022*dn); vec4 b = FRQ(q+d*g); g = min(mix(a.g,b.g,.65)*${GAP}, .022*dn); b = FRQ(q+d*g);
  return vec2(1.-mix(b.r, b.b, smoothstep(.004,.026,g/dn)), a.b);
}`;
/** 換髮時重烘一次：把臉與現用髮型的三角形畫進圖裡（只算臉前那一片，幾毫秒） */
export function bakeFringe(rig, slot, tex) {
  const N = W * H, skin = new Float32Array(N).fill(-1), near = new Float32Array(N).fill(9), far = new Float32Array(N).fill(-1), DY = rig.form ? rig.form.headDy : 0;
  const raster = (g, lo, hi) => {
    const P = g.attributes.aRest?.array, I = g.index?.array; if (!P || !I) return; const n = P.length / 3, X = new Float32Array(n), Y = new Float32Array(n), R = new Float32Array(n), end = g.userData.lod?.[0] ?? I.length;
    for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2] + ZC; X[i] = (Math.atan2(x, z) / (2 * A) + .5) * W - .5; Y[i] = (P[i * 3 + 1] - DY - Y0) / (Y1 - Y0) * H - .5; R[i] = Math.hypot(x, z); }
    for (let k = 0; k < end; k += 3) {
      const a = I[k], b = I[k + 1], c = I[k + 2], x0 = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[c]))), x1 = Math.min(W - 1, Math.floor(Math.max(X[a], X[b], X[c]))), y0 = Math.max(0, Math.ceil(Math.min(Y[a], Y[b], Y[c]))), y1 = Math.min(H - 1, Math.floor(Math.max(Y[a], Y[b], Y[c]))); if (x0 > x1 || y0 > y1 || x1 - x0 > W * .6) continue;   // 橫跨腦後接縫的不算
      const d = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]); if (Math.abs(d) < 1e-6) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((x - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (y - Y[a])) / d, v = ((X[b] - X[a]) * (y - Y[a]) - (x - X[a]) * (Y[b] - Y[a])) / d; if (u < 0 || v < 0 || u + v > 1) continue; const r = R[a] + (R[b] - R[a]) * u + (R[c] - R[a]) * v, i = y * W + x; if (r < lo[i]) lo[i] = r; if (r > hi[i]) hi[i] = r; }
    }
  };
  const seen = new Set(), dump = new Float32Array(N); rig.root.traverse((o) => { const g = o.geometry, u = o.userData; if (!g || !o.isSkinnedMesh || u.isOutline || u.isPre || u.isProxy || seen.has(g)) return; if (o.name === 'head_face') { seen.add(g); raster(g, dump, skin); } else if (u.slot === slot) { seen.add(g); raster(g, near, far); } });
  const cov = new Float32Array(N), gap = new Float32Array(N);
  for (let i = 0; i < N; i++) if (far[i] > skin[i] + .0008 && skin[i] > 0) { cov[i] = 1; gap[i] = Math.min(GAP, Math.max(.0015, near[i] - skin[i]) * 1.35 + .002); }      // 藏在皮膚底下的不算；間隙放大一點，貼著額頭的瀏海也看得到影子
  const blur = (s, r) => { const k = []; let t = 0; for (let i = -r * 2; i <= r * 2; i++) t += k[i + r * 2] = Math.exp(-i * i / (r * r)); const o = new Float32Array(N), m = new Float32Array(N), c = (v, n) => v < 0 ? 0 : v >= n ? n - 1 : v; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = 0; i < k.length; i++) v += k[i] * s[y * W + c(x + i - r * 2, W)]; m[y * W + x] = v / t; } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = 0; i < k.length; i++) v += k[i] * m[c(y + i - r * 2, H) * W + x]; o[y * W + x] = v / t; } return o; };
  const s0 = blur(cov, 1), s1 = blur(s0, 1), s2 = blur(cov, 4), gw = gap.map((v, i) => v * cov[i]), g1 = blur(gw, 7), c1 = blur(cov, 7), g2 = blur(g1, 9), c2 = blur(c1, 9), D = tex.image.data;
  for (let i = 0; i < N; i++) { const g = (g1[i] + g2[i] * .02 + 1e-7) / (c1[i] + c2[i] * .02 + 1e-5); D[i * 4] = s1[i] * 255; D[i * 4 + 1] = Math.min(1, g / GAP) * 255; D[i * 4 + 2] = s2[i] * 255; D[i * 4 + 3] = cov[i] * 255; }
  tex.needsUpdate = true;
}
