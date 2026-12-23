// 劍鞘：依刃的實際外形長出來。斷面是扁橢圓，任何一處都比刃寬約 6 公釐，彎刀的鞘跟著彎。
// 座標與兵器相同（原點在握把上緣，+Y 朝尖端），所以鞘與收好的兵器用同一個姿態就會對齊。
import * as GX from '../gl/index.js';
import * as kit from '../core/kit.js';

const GAP = 0.006, THIN = 0.0045, EXTRA = 0.018, N = 72, SEG = 28, TAU = Math.PI * 2;
/** 刃太寬或分成數截、套不進鞘的：直接揹著 */
const OPEN = new Set(['liyue', 'wandao']);
export const hasSheath = (kind, id) => (kind === 'sword' || kind === 'saber' || kind === 'long') && !OPEN.has(id);

const rgb = (h) => { const c = new GX.Color(h); return [c.r, c.g, c.b]; }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** 先取鄰近最大值再抹平：鞘的邊緣順，而且一定包得住 */
function hull(a, w) { const m = a.map((_, i) => { let v = a[i]; for (let k = -w; k <= w; k++) v = Math.max(v, a[Math.min(N, Math.max(0, i + k))]); return v; }); return m.map((_, i) => { let s = 0; for (let k = -w; k <= w; k++) s += m[Math.min(N, Math.max(0, i + k))]; return s / (2 * w + 1); }); }

/** d：兵器設計（parts、half、len、pal）。回傳頂點帶色的幾何，附 mouth 鞘口、end 鞘尾、t 最大半厚 */
export function sheathGeometry(d, tier, fxScale = 1) {
  const half = (y) => d.half(y * fxScale).map((v) => v / fxScale), len = d.len, still = d.parts.filter((p) => !p.anim && !p.bone), pos = (p) => p.geo.attributes.position.array;
  let flat = 0.004, mouth = 0.03; for (const p of still) if (p.mat === 'blade') { const a = pos(p); for (let i = 0; i < a.length; i += 3) if (a[i + 1] > 0.2) flat = Math.max(flat, Math.abs(a[i + 2])); }
  for (const p of still) if (p.mat !== 'blade') { const a = pos(p); for (let i = 0; i < a.length; i += 3) { const y = a[i + 1]; if (y > mouth && y < 0.16 && Math.abs(a[i + 2]) > flat + 0.005 && Math.abs(a[i]) < 0.05) mouth = y; } } // 鞘口貼著護手與吞口
  const end = len + 0.022, y = (i) => mouth + (end - mouth) * i / N, L = [], R = [], Z = [];
  for (let i = 0; i <= N; i++) { const [l, r] = half(Math.min(len * 0.97, y(i))); L.push(-l); R.push(r); Z.push(flat); }
  const L0 = [...L], R0 = [...R]; for (const p of still) { const a = pos(p); for (let k = 0; k < a.length; k += 3) { const i = Math.round((a[k + 1] - mouth) / (end - mouth) * N); if (i < 0 || i > N || a[k + 1] < mouth + 0.06) continue; L[i] = Math.max(L[i], Math.min(-a[k], L0[i] + EXTRA)); R[i] = Math.max(R[i], Math.min(a[k], R0[i] + EXTRA)); Z[i] = Math.max(Z[i], Math.min(0.014, Math.abs(a[k + 2]))); } } // 刃背上的翎、脊飾也收進去；伸得太遠的（符紙、翅片）露在鞘外
  const l = hull(L, 4), r = hull(R, 4), z = hull(Z, 5);
  const at = (u) => { const f = Math.min(N - 1e-6, Math.max(0, u * N)), i = Math.floor(f), t = f - i, g = (a) => a[i] + (a[i + 1] - a[i]) * t, q = kit.smooth(0.955, 1, u), k = Math.sqrt(Math.max(0, 1 - q * q * 0.86)); return { y: mouth + (end - mouth) * u, c: (g(r) - g(l)) / 2, w: ((g(r) + g(l)) / 2 + GAP) * k, z: (g(z) + THIN) * (0.35 + 0.65 * k) }; };
  /** 鞘面上的點：a 為繞行角度，lift 高出表面多少 */
  const skin = (u, a, lift = 0) => { const s = at(u), c = Math.cos(a), n = Math.sin(a), e = 0.78; return [s.c + (s.w + lift) * Math.sign(c) * Math.abs(c) ** e, s.y, (s.z + lift) * Math.sign(n) * Math.abs(n) ** e]; };
  const out = [], paint = (g, c) => { const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const q = typeof c === 'function' ? c(g.attributes.uv.getX(i), g.attributes.uv.getY(i)) : c; col.set(q, i * 3); } g.setAttribute('color', new GX.BufferAttribute(col, 3)); out.push(g); };
  const gold = rgb(d.pal.metal[0]), cloth = rgb(d.pal.dark[0]), lum = (c) => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1, deep = [d.pal.grip[0], d.pal.grip[1], d.pal.dark[1]].map(rgb).sort((a, b) => lum(a) - lum(b))[0], lacquer = tier ? mix(rgb('#181c30'), deep, 0.45) : rgb('#5a4636'), S = end - mouth;
  const band = (y0, h, lift, c = gold) => { const u0 = y0 / S, u1 = (y0 + h) / S; paint(kit.grid((a, v) => skin(u0 + (u1 - u0) * v, a * TAU, v < 0.001 || v > 0.999 ? -0.001 : lift * (0.55 + 0.45 * Math.sin(Math.PI * v) ** 0.35)), SEG, 6, { closedU: true, flip: true }), c); };
  paint(kit.grid((a, v) => skin(v, a * TAU), SEG, 44, { closedU: true, flip: true }), lacquer);
  paint(kit.grid((a, v) => { const p = skin(0, a * TAU, -0.001), c = at(0).c; return [c + (p[0] - c) * (1 - v), p[1] - 0.004 * v, p[2] * (1 - v)]; }, SEG, 2, { closedU: true, flip: false }), [0.03, 0.03, 0.05]); // 鞘口內側：暗色
  paint(kit.grid((a, v) => { const p = skin(1, a * TAU), c = at(1).c; return [c + (p[0] - c) * (1 - v), p[1] + 0.003 * v, p[2] * (1 - v)]; }, SEG, 2, { closedU: true, flip: true }), gold);
  band(0, 0.034, 0.0030); band(S * 0.17, 0.016, 0.0034); band(S * 0.17 + 0.020, 0.030, 0.0022, cloth); band(S * 0.17 + 0.054, 0.016, 0.0034); band(S * 0.46, 0.014, 0.0030);
  { const u0 = 1 - 0.085 / S; paint(kit.grid((a, v) => skin(u0 + (1 - u0) * v, a * TAU, v < 0.001 ? -0.001 : 0.0026), SEG, 12, { closedU: true, flip: true }), gold); } // 鞘尾護套
  const ridge = (f, w, c, n = 40) => { for (const s of [1, -1]) paint(kit.tube(Array.from({ length: n }, (_, i) => { const [u, x] = f(i / (n - 1)); return skin(u, s * (Math.PI / 2 - x), w * 0.35); }), w, { segs: n, radial: 5 }), c); };
  if (tier > 0) { const a = (S * 0.17 + 0.080) / S, b = S * 0.46 / S - 0.02; ridge((t) => [a + (b - a) * t, 0.62 * Math.sin(t * TAU * 1.5)], 0.0013 + tier * 0.0002, gold); } // 上段纏枝
  if (tier > 1) { const a = 0.46 + 0.03, b = 1 - 0.10 / S; for (const k of [1, -1]) ridge((t) => [a + (b - a) * t, k * 0.85 * Math.sin(Math.PI * t) * (0.55 + 0.45 * Math.cos(t * TAU * 3))], 0.0014, gold, 56); }
  if (tier > 2) for (const [u, k] of [[0.017 / S, 0.0075], [0.46 + 0.007 / S, 0.006]]) for (const s of [1, -1]) { const p = skin(u, s * Math.PI / 2, 0.002), g = new GX.SphereGeometry(k, 14, 10); g.scale(1, 1.25, 0.6); g.translate(...p); paint(g, mix(cloth, [1, 1, 1], 0.25)); }
  const g = kit.merge(out.map((q) => { for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); return q; })); g.setAttribute('aB', new GX.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return { geo: g, mouth, end, t: Math.max(...z) + THIN };
}
