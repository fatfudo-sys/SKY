// 湖上景物：蓮葉、蓮花、飄浮花瓣與螢光。全為程式幾何。
import * as GX from '../gl/index.js';
import * as kit from '../core/kit.js';
import { toon, outlineMaterial, canvasTex } from '../core/toon.js';
/** 靜態網格補齊卡通材質所需屬性 */
export function staticMesh(geo, mat, { outline = true, shade = 1 } = {}) {
  const n = geo.attributes.position.count, A = (k, s, v) => { if (!geo.attributes[k]) geo.setAttribute(k, new GX.BufferAttribute(new Float32Array(n * s).fill(v), s)); };
  A('color', 3, 1); A('aShade', 1, shade); A('aTan', 3, 0.577); A('aOutline', 1, 1); if (!geo.attributes.aRest) geo.setAttribute('aRest', geo.attributes.position); if (!geo.attributes.aSmooth) geo.setAttribute('aSmooth', geo.attributes.normal.clone());
  const g = new GX.Group(), m = new GX.Mesh(geo, mat); g.add(m); if (outline) { const o = new GX.Mesh(geo, outlineMaterial(mat)); o.layers.set(1); g.add(o); } g.mesh = m; return g;
}
const paint = (g, f) => { const P = g.attributes.position, c = new Float32Array(P.count * 3), U = g.attributes.uv; for (let i = 0; i < P.count; i++) c.set(f([P.getX(i), P.getY(i), P.getZ(i)], [U.getX(i), U.getY(i)]), i * 3); g.setAttribute('color', new GX.BufferAttribute(c, 3)); return g; };
const C = (h) => { const c = new GX.Color(h); return [c.r, c.g, c.b]; };
const leaf = (R, rnd) => { const ph = rnd() * 6, w = 0.18; return kit.grid((u, v) => { const a = w + u * (Math.PI * 2 - 2 * w), r = R * v * (1 + 0.035 * Math.sin(a * 5 + ph)); return [Math.sin(a) * r, 0.012 + 0.05 * R * Math.pow(v, 6) * (1.2 + Math.sin(a * 3 + ph)) - 0.02 * R * Math.sin(Math.min(1, v * 1.2) * Math.PI) * 0.5, Math.cos(a) * r]; }, 26, 4); };
const FLIPF = false;
const flower = (S, open, rnd) => { const gs = []; for (const [n, tilt, len, wd, off] of [[8, 0.30 + open * 0.95, 1, 0.33, 0], [8, 0.18 + open * 0.68, 0.92, 0.31, 0.39], [6, 0.10 + open * 0.36, 0.78, 0.27, 0.1]]) for (let i = 0; i < n; i++) { const a = off + i / n * Math.PI * 2 + (rnd() - 0.5) * 0.1; const p = kit.grid((u, v) => { const x = (u - 0.5) * 2, W = wd * Math.pow(Math.sin(Math.PI * Math.pow(kit.lerp(0.06, 1, v), 0.72)), 0.8) + 0.004, y = v * len, cup = 0.55 * x * x * W + 0.22 * v * v * (1 - open * 0.4); return [x * W * S, (y - 0.04) * S, (-cup + 0.12 * Math.sin(v * Math.PI)) * S]; }, 3, 4, { flip: FLIPF }); const q = new GX.Quaternion().setFromAxisAngle(new GX.Vector3(0, 1, 0), a).multiply(new GX.Quaternion().setFromAxisAngle(new GX.Vector3(1, 0, 0), tilt)); gs.push(kit.xf(p, { q, p: [Math.sin(a) * 0.08 * S, 0.02 * S, Math.cos(a) * 0.08 * S] })); } return kit.merge(gs); };
export function makeLotusField(seed = 7) {
  const rnd = kit.rng(seed), leaves = [], flowers = [], cores = [], G = new GX.Group(); const base = C('#4e9a86'), rim = C('#a9d6b4'), dark = C('#2c6b6c');
  const spots = []; const clusters = [[-3.4, -2.6], [3.7, -3.4], [-5.2, 1.8], [5.0, 1.4], [-2.3, -6.8], [2.4, -7.6], [-8, -5], [8.4, -6], [6.6, 5.4], [-6.5, 6], [0.6, 9], [-11, 1], [11.5, 0.5], [-1.4, -12], [5.5, -13]];
  for (const [cx, cz] of clusters) for (let k = 0; k < 9; k++) { const a = rnd() * 6.283, d = Math.pow(rnd(), 0.6) * 1.55, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, R = 0.16 + rnd() * 0.24; if (spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < (s[2] + R) * 0.8)) continue; spots.push([x, z, R]); const y = rnd() < 0.22 ? 0.07 + rnd() * 0.12 : 0; leaves.push(kit.xf(paint(leaf(R, rnd), (p, uv) => { const q = 0.5 + 0.5 * Math.cos(uv[0] * Math.PI * 2 * 11), t = uv[1]; return base.map((b, i) => kit.lerp(kit.lerp(b, dark[i], q * 0.35 * t), rim[i], kit.smooth(0.88, 1, t) * 0.8)); }), { r: [0, rnd() * 6.283, 0], p: [x, y, z] })); if (rnd() < 0.34) { const S = 0.13 + rnd() * 0.09, open = 0.25 + rnd() * 0.75, h = 0.05 + rnd() * 0.20, fx = x + (rnd() - 0.5) * 0.2, fz = z + (rnd() - 0.5) * 0.2; const wt = C('#fdf6f2'), pk = C('#eba9b8'); flowers.push(paint(kit.xf(flower(S, open, rnd), { p: [fx, h, fz], r: [(rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 0.3] }), (p, uv) => wt.map((w, i) => kit.lerp(w, pk[i], kit.smooth(0.45, 1, uv[1]) * 0.85)))); cores.push(kit.lathe([[0.0001, 0], [0.030 * S / 0.15, 0.02], [0.042 * S / 0.15, 0.05], [0.0001, 0.052]], [fx, h, fz], 12)); cores.push(kit.tube([[fx, -0.1, fz], [fx, h + 0.01, fz]], 0.007, { segs: 2, radial: 6 })); } }
  G.add(staticMesh(kit.merge(leaves), toon({ tint: false, name: 'scene_leaf', kind: 'cloth', shade: '#9fc0cf', shade2: '#7aa3ba', side: GX.DoubleSide, line: '#1d4a55', lineW: 0.9, recv: 0, rim: 0.2 })), staticMesh(kit.merge(flowers), toon({ tint: false, name: 'scene_flower', kind: 'cloth', side: GX.DoubleSide, shade: '#e3d3e6', shade2: '#c6bddb', line: '#8c5668', lineW: 0.8, recv: 0 })), staticMesh(kit.merge(cores), toon({ tint: false, name: 'scene_core', kind: 'cloth', color: '#cfc06a', line: '#5c5a2c', recv: 0 })));
  return G;
}
/** 花瓣 + 螢光（GPU 粒子） */
export function makeMotes(time, n = 260, seed = 3) {
  const r = kit.rng(seed), g = new GX.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n * 4); for (let i = 0; i < n; i++) { p.set([(r() - 0.5) * 18, r() * 5, (r() - 0.5) * 18], i * 3); s.set([r(), r(), r(), i % 4 === 0 ? 1 : 0], i * 4); }
  g.setAttribute('position', new GX.BufferAttribute(p, 3)); g.setAttribute('aS', new GX.BufferAttribute(s, 4));
  const m = new GX.ShaderMaterial({ name: 'motes', transparent: true, depthWrite: false, uniforms: { uTime: time, uC: { value: new GX.Vector3() }, uPx: { value: 1000 } },
    vertexShader: `attribute vec4 aS; uniform float uTime,uPx; uniform vec3 uC; varying vec4 vS; varying float vA,vR; void main(){ vec3 p=position; float t=uTime; bool pet=aS.w>.5; p.x+=sin(t*.3+aS.x*30.)*.6+(pet?t*.28:0.); p.z+=cos(t*.24+aS.y*30.)*.6; p.y+=pet?-t*(.16+aS.z*.14):t*(.05+aS.z*.06); p.xz=mod(p.xz-uC.xz+9.,18.)-9.+uC.xz; p.y=mod(p.y,5.)+.04; vec4 mv=viewMatrix*vec4(p,1.); vA=smoothstep(0.,.5,p.y)*smoothstep(5.,4.,p.y)*smoothstep(9.,6.5,length(p.xz-uC.xz))*smoothstep(1.6,3.2,-mv.z); vR=t*(.6+aS.x)+aS.y*6.; vS=aS; gl_Position=projectionMatrix*mv; gl_PointSize=(pet?.075:.05)*(0.6+aS.z*.8)*uPx*projectionMatrix[1][1]*.5/-mv.z; }`,
    fragmentShader: `varying vec4 vS; varying float vA,vR; uniform float uTime; void main(){ vec2 q=gl_PointCoord-.5; if(vS.w>.5){ float c=cos(vR),s=sin(vR); q=mat2(c,-s,s,c)*q; q.x/=.35+.65*abs(cos(vR*.7)); float w=.24*sqrt(max(0.,1.-pow(abs(q.y*2.3),2.)))*(1.-q.y*.8); float a=smoothstep(w,w-.05,abs(q.x))*step(abs(q.y),.435); if(a*vA<.02) discard; gl_FragColor=vec4(mix(vec3(.93,.52,.60),vec3(1.,.90,.88),smoothstep(-.4,.3,q.y)),a*vA); } else { float d=length(q)*2.; float a=smoothstep(1.,0.,d); a=a*a*.55+smoothstep(.28,.12,d); gl_FragColor=vec4(vec3(.85,1.25,1.05)*(.7+.5*sin(uTime*2.+vS.x*40.)),a*vA*.8); }
    #use <color_out>
    }` });
  const o = new GX.Points(g, m); o.frustumCulled = false; o.renderOrder = 20; return o;
}
/** 打坐用蓮台：座面在 y=0，花瓣向外開展 */
export function makeLotusSeat() {
  const g = new GX.Group(), petals = [], wt = C('#fdf8f4'), pk = C('#eea7b8'), tl = C('#9fd4cf');
  for (const [n, tilt, len, wd, off, r0, y0] of [[14, 1.22, 0.28, 0.105, 0, 0.37, -0.095], [14, 1.46, 0.39, 0.13, 0.22, 0.34, -0.125], [14, 1.70, 0.43, 0.14, 0, 0.32, -0.15]]) for (let i = 0; i < n; i++) {
    const a = off + i / n * Math.PI * 2, p = kit.shell((u, v) => { const x = u * 2 - 1, W = wd * Math.pow(Math.sin(Math.PI * Math.pow(kit.lerp(0.10, 1, v), 0.8)), 0.72) + 0.003, up = 0.42 * len * v * v; return [x * W, v * len, up * -0.55 - 0.42 * x * x * W + 0.02 * Math.sin(v * 3.1)]; }, 6, 8, { thickness: 0.008, flip: false });
    petals.push(kit.xf(p, { q: new GX.Quaternion().setFromAxisAngle(new GX.Vector3(0, 1, 0), a).multiply(new GX.Quaternion().setFromAxisAngle(new GX.Vector3(1, 0, 0), tilt)), p: [Math.sin(a) * r0, y0, Math.cos(a) * r0] })); }
  const pg = paint(kit.merge(petals), (p, uv) => wt.map((w, i) => kit.lerp(kit.lerp(tl[i], w, kit.smooth(0, 0.35, uv[1])), pk[i], kit.smooth(0.55, 1, uv[1]) * 0.8)));
  g.add(staticMesh(pg, toon({ tint: false, name: 'scene_flower', kind: 'cloth', side: GX.DoubleSide, shade: '#e3d3e6', shade2: '#c6bddb', line: '#8c5668', lineW: 0.8, recv: 0 })));
  g.add(staticMesh(kit.lathe([[0.35, -0.05], [0.39, -0.02], [0.372, 0.0], [0.0001, 0.004]], [0, 0, 0], 48), toon({ tint: false, name: 'scene_seat', kind: 'cloth', color: '#d9cf8c', shade: '#c9d2cf', shade2: '#a5b8bd', line: '#5c5a2c', recv: 0 })));
  g.add(staticMesh(kit.lathe([[0.0001, -0.185], [0.15, -0.165], [0.26, -0.09], [0.355, -0.045]], [0, 0, 0], 48), toon({ tint: false, name: 'scene_calyx', kind: 'cloth', color: '#a9d8c4', shade: '#7fb9b0', shade2: '#669fa3', line: '#3f7d72', recv: 0 })));
  const st = []; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832, r = 0.378 + (i % 2) * 0.014; st.push(kit.bead([Math.sin(a) * r, 0.006, Math.cos(a) * r], 0.0085, 6)); } g.add(staticMesh(kit.merge(st), toon({ tint: false, name: 'gold', kind: 'metal' }), { outline: false })); g.visible = false; return g;
}
