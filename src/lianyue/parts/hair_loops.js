// 飛仙雙鬟：敦煌飛天式高鬟。中分柔順前髮、兩側蓬起後攏、頭頂左右各一只寬圓扭股髮環（外傾約 28°、微後仰，內緣於頂心相接），外後側各附一小環，中央螺髻承蓮花銀冠，
// 環底以絲帶束起並飾銀花珍珠，絲帶垂於肩後；餘髮披散至腰。
// 髮束作法同 hair.js：每束是一片「透鏡」封閉曲面，層層交疊由外描邊形成分線；骨鏈、材質一律以 hloop_ 開頭。
import { PAL as P0 } from '../core/palette.js';

export async function build(ctx) {
  const { rest } = ctx; // 讓出畫面：做滿幾毫秒就等下一幀（見 character.js）
  const { GX, rig, kit, anat, toon, canvasTex, chainW, mixW } = ctx, PAL = ctx.PAL || P0;
  const { lerp, clamp, smooth, ease, curve } = kit, V = (x, y, z) => new GX.Vector3(x, y, z);
  const fn = (f) => (typeof f === 'function' ? f : () => f);

  // ───────────────────────── 頭形輔助：以橢球（下半為橢圓柱）當作髮面 ─────────────────────────
  const HC = [0, 1.585, -0.012], HR = [0.083, 0.100, 0.096];
  const kAt = (y, off) => (y > HC[1] ? Math.sqrt(Math.max(1e-4, 1 - ((y - HC[1]) / (HR[1] + off)) ** 2)) : 1);
  const F = (x, y, off) => { const k = kAt(y, off), rx = (HR[0] + off) * k, rz = (HR[2] + off) * k; return V(x, y, HC[2] + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2))); }; // 正面看 (x,y)
  const K = (x, y, off) => { const p = F(x, y, off); p.z = 2 * HC[2] - p.z; return p; };                                                                                 // 背面看 (x,y)
  const D = (z, y, off) => { const k = kAt(y, off), rx = (HR[0] + off) * k, rz = (HR[2] + off) * k; return V(rx * Math.sqrt(Math.max(0, 1 - ((z - HC[2]) / rz) ** 2)), y, z); }; // 左側看 (z,y)
  /** 把任意點沿放射方向推到髮面 */
  const onHead = (p, off) => { const cy = Math.min(p.y, HC[1]), d = V(p.x, p.y - cy, p.z - HC[2]), k = Math.hypot(d.x / (HR[0] + off), d.y / (HR[1] + off), d.z / (HR[2] + off)) || 1; return V(d.x / k, cy + d.y / k, HC[2] + d.z / k); };
  const headN = (p) => V((p.x) / HR[0] ** 2, Math.max(0, p.y - HC[1]) / HR[1] ** 2, (p.z - HC[2]) / HR[2] ** 2).normalize();

  // ───────────────────────── 透鏡髮束 ─────────────────────────
  /** surf(u,v)->{p,n}：髮束中層面與朝外方向；puff 外側隆起、under 內側厚度（可為負=內凹）。
   *  col 貼圖欄 0..3；ao(u,v,top) 明暗；tint(p)->0..1 髮尾藍；proxy(p)->平滑法線、nk 混合比例 */
  function lens(surf, nu, nv, { puff = 0.006, under = 0.002, col = 0, ao = () => 1, tint = null, proxy = headN, nk = 0.45, dark = 0, round = 0.62, tipRes = 1, ends = 0, nb = 1 } = {}) {
    const vAt = (j) => { const t = j / nv; return ends ? t - ends * Math.sin(2 * Math.PI * t) / (2 * Math.PI) : 1 - Math.pow(1 - t, tipRes); }; // tipRes：尾端加密；ends：兩端加密（分線轉折處才圓順）
    const pf = fn(puff), ud = fn(under), m = nu + nb, W = m + 1, pos = [], low = [], base = [], uv = [], info = [], idx = []; // 底面幾乎看不到 → 只切 nb 段
    const mids = Array.from({ length: nv + 1 }, (_, j) => surf(0, vAt(j)).p.distanceTo(surf(1, vAt(j)).p)), wm = Math.max(...mids);
    for (let j = 0; j <= nv; j++) { const v = vAt(j), tw = Math.pow(clamp(mids[j] / wm), 0.75) * Math.sqrt(clamp(Math.min(v, 1 - v) / 0.05 + 1e-4)); /* 兩端厚度歸零＝封口 */ for (let i = 0; i <= m; i++) {
      const top = i <= nu, x = top ? i / nu : (m - i) / nb, u = lerp(x, 0.5 - 0.5 * Math.cos(Math.PI * x), 0.7), w = Math.pow(Math.max(0, 1 - (2 * u - 1) ** 2), round), s = surf(u, v), lo = s.p.clone().addScaledVector(s.n, -ud(v, u) * w * tw);
      pos.push(top ? s.p.clone().addScaledVector(s.n, pf(v, u) * w * tw) : lo); low.push(lo); base.push(s.n); uv.push((col + 0.02 + u * 0.96) / 4, v); info.push([u, v, top]); } }
    const at = (i, j, P = pos) => P[clamp(j, 0, nv) * W + ((i % m) + m) % m], N = [], T = [], sh = [], cl = [], PP = [], n = V(), t = V(), a = V();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= m; i++) {
      const k = j * W + i, [u, v, top] = info[k], e = i % m; a.copy(at(i + 1, j, e === nu ? low : pos)); a.sub(at(i - 1, j, e === 0 ? low : pos)); if (e === 0) a.copy(at(1, j)).sub(at(1, j, low)); else if (e === nu) a.copy(at(nu - 1, j, low)).sub(at(nu - 1, j));
      t.copy(at(i, j + 1)).sub(at(i, j - 1)); n.crossVectors(a, t);
      if (n.lengthSq() < 1e-16) n.copy(base[k]).multiplyScalar(top ? 1 : -1); n.normalize(); if (n.dot(base[k]) * (top ? 1 : -1) < 0 && Math.abs(2 * u - 1) < 0.9) n.negate();
      if (top && nk) n.lerp(proxy(pos[k], u, v), nk).normalize();
      t.normalize(); N.push(n.x, n.y, n.z); T.push(t.x, t.y, t.z); PP.push(pos[k].x, pos[k].y, pos[k].z); sh.push(ao(u, v, top) * (top ? 1 : 0.62)); cl.push(...hairColor(pos[k], tint, dark));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < m; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c); }
    const c = surf(0.5, 0.5), e = surf(0.55, 0.5).p.clone().sub(surf(0.45, 0.5).p).cross(surf(0.5, 0.52).p.clone().sub(surf(0.5, 0.48).p)); if (e.dot(c.n) < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } // 朝向檢查：u×v 需朝外
    const g = new GX.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new GX.Float32BufferAttribute(a, s)); A('position', PP, 3); A('normal', N, 3); A('uv', uv, 2); A('aTan', T, 3); A('color', cl, 3); A('sh', sh, 1); g.setIndex(idx); return g;
  }
  const cHair = new GX.Color(PAL.hair), cTip = new GX.Color(PAL.hairTip), rTip = [cTip.r / cHair.r, cTip.g / cHair.g, cTip.b / cHair.b], rIn = [0.49, 0.49, 0.49];
  function hairColor(p, tint, dark) { const k = tint ? tint(p) : 0; return [0, 1, 2].map((i) => lerp(1, rTip[i], k) * lerp(1, rIn[i], dark)); }

  /** 兩條邊線之間的包覆面（以頭中心軸做球/柱面內插 → 寬髮束會貼合頭形） */
  const row = (f) => { let v0 = -1, r; return (v) => (v === v0 ? r : ((v0 = v), (r = f(v)))); }; // 逐列取樣的快取
  function sheet(L, R) { const a = row(curve(L)), b = row(curve(R)); return (u, v) => { const p = a(v), q = b(v), C = V(0, Math.min(HC[1], (p.y + q.y) / 2), HC[2]), d = p.clone().sub(C), e = q.clone().sub(C), l = lerp(d.length(), e.length(), u); d.normalize().lerp(e.normalize(), u).normalize(); return { p: C.addScaledVector(d, l), n: d }; }; }
  /** 中心線 + 半寬 + 朝外方向 */
  function lockSurf(path, width, out) { const c = curve(path), w = fn(width), o = fn(out), at = row((v) => { const T = c.tangent(v), n = V(...o(v)), s = n.clone().cross(T).normalize(); return { p: c(v), s, n: n.copy(T).cross(s).normalize(), w: w(v) }; }); return (u, v) => { const { p, s, n, w } = at(v); return { p: p.clone().addScaledVector(s, (2 * u - 1) * w), n }; }; }
  const taper = (w, root = 0.6, peak = 0.35, pw = 0.8) => (v) => w * (v < peak ? lerp(root, 1, smooth(0, peak, v)) : Math.pow(Math.max(0, 1 - ((v - peak) / (1 - peak)) ** 2), pw));

  // ───────────────────────── 貼圖：4 欄髮絲線稿 ─────────────────────────
  const map = canvasTex(2048, 1024, (x, w, h) => {
    x.fillStyle = '#eef0f3'; x.fillRect(0, 0, w, h); const r = kit.rng(77), cw = w / 4;
    const line = (c, u0, u1, v0, v1, lw, a, bow = 0) => { // 兩端收尖的髮絲線
      const n = 40, L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, u = lerp(u0, u1, t) + bow * Math.sin(Math.PI * t), y = h * (1 - lerp(v0, v1, t)), q = lw * Math.sin(Math.PI * Math.pow(t, 0.7)); L.push([c * cw + u * cw - q, y]); R.push([c * cw + u * cw + q, y]); }
      x.fillStyle = `rgba(104,112,134,${a})`; x.beginPath(); [...L, ...R.reverse()].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.fill(); };
    const soft = (c, u, uw, v0, v1, a) => { const g = x.createLinearGradient((c + u - uw) * cw, 0, (c + u + uw) * cw, 0); g.addColorStop(0, 'rgba(180,187,200,0)'); g.addColorStop(0.5, `rgba(180,187,200,${a})`); g.addColorStop(1, 'rgba(180,187,200,0)'); x.fillStyle = g; x.fillRect((c + u - uw) * cw, h * (1 - v1), 2 * uw * cw, h * (v1 - v0)); };
    // 0：寬髮束，1：中髮束，2：素面，3：密集髮絲（內層）
    soft(0, 0.93, 0.10, 0, 1, .5); soft(1, 0.92, 0.12, 0, 1, .55); soft(2, 0.9, 0.16, 0, 1, .5);
    line(0, 0.24, 0.30, 0.10, 0.92, 3.4, .5, .03); line(0, 0.63, 0.60, 0.02, 0.66, 3.2, .5, -.03); line(0, 0.80, 0.74, 0.42, 1.0, 2.6, .42, .02); line(0, 0.44, 0.45, 0.55, 0.98, 2, .28);
    line(1, 0.34, 0.42, 0.06, 0.80, 4.4, .45, .03); line(1, 0.70, 0.62, 0.38, 0.97, 4, .4, -.02);
    for (let i = 0; i < 16; i++) { const u = (i + .5 + (r() - .5) * .6) / 16; line(3, u, u + (r() - .5) * .04, r() * .4, .6 + r() * .4, 2 + r() * 2, .35 + r() * .3); }
  });

  // ───────────────────────── 髮環座標系（+X 側；另一側鏡射） ─────────────────────────
  const LB = onHead(V(0.024, 1.72, -0.036), 0.004), LA = V(0.53, 1, -0.27).normalize(); // 環底、環軸
  const LT = V(Math.cos(0.42), 0, -Math.sin(0.42)); LT.addScaledVector(LA, -LT.dot(LA)).normalize(); const LN = LT.clone().cross(LA).normalize(); // 環面橫向（外側偏後）、環面法線（朝前）
  const at3 = (a, b, c = 0) => LB.clone().addScaledVector(LT, a).addScaledVector(LA, b).addScaledVector(LN, c);
  const HL = 0.133, WL = 0.0580;

  // 天使環：頭頂前緣一圈、後長髮一道、髮環頂部一段；另加極淡的髮絲光，讓深髮色也讀得到髮流
  const f3 = (v) => `vec3(${[v.x, v.y, v.z].map((q) => q.toFixed(5)).join(',')})`;
  // 髮色→髮尾：直接在兩個目標色之間內插（通用換色對「半藍」的中間色會偏紅，深髮時尤其明顯）
  const mixTip = /* glsl */`{ float q = vC.r/max(vC.b,1e-3), tk = clamp((1.-q)/(${(1 - rTip[0]).toFixed(4)} - q*${(1 - rTip[2]).toFixed(4)}), 0., 1.); base = tex.rgb * mix(uKt[0], uKt[1], tk) * vC.b / (1. - tk*${(1 - rTip[2]).toFixed(4)}); }`;
  const ring = { fpars: /* glsl */`
    float saw(float x){ return abs(fract(x)-.5)*2.; }
    float teeth(float a){ return saw(a)*.46 + saw(a*2.37+.31)*.32 + saw(a*5.1+.7)*.22; }
    float h1(float x){ return fract(sin(x*127.1)*43758.55); } float n1(float x){ float i = floor(x), f = x-i; return mix(h1(i), h1(i+1.), f*f*(3.-2.*f)); }
    float strip(float d, float up, float dn){ float w = max(fwidth(d),1e-5); return smoothstep(-dn-w,-dn+w,d) * (1.-smoothstep(up-w,up+w,d)); }`, shade: mixTip + /* glsl */`{
    float nv = max(dot(N,V),0.), r1 = 0.; vec3 m = vec3(abs(vO.x), vO.yz), lp = m - ${f3(LB)}; float la = dot(lp, ${f3(LT)}), lb = dot(lp, ${f3(LA)});
    if (lb > .030 && m.x > .012) { float a = atan(la, lb - .082), q = vUv.x*4.; r1 = .95*strip(a-.62, .05+.20*teeth(q*2.3+.2), .06+.26*teeth(q*2.3)) + .75*strip(a+.95, .04+.12*teeth(q*2.1+.6), .05+.16*teeth(q*2.1)); r1 *= step(-.7, cos(a)); }
    else if (vO.y > 1.555) {
      vec3 hd = normalize((vO - vec3(0.,1.585,-.012))/vec3(.105,.122,.118)); float az = atan(hd.x, hd.z), aa = abs(az), d = dot(hd, vec3(0.,.950,.314)) - .475 - V.y*.10, k = smoothstep(.14,.60,aa) * (1.-smoothstep(1.45,2.15,aa)), q = az*5.2 + d*2.2*sign(az);
      r1 = strip(d, (.012 + .034*teeth(q+.4))*k, (.010 + .072*teeth(q))*k) * step(.02,k);
    } else if (vO.z < -.05) { float k = 1.-smoothstep(.060,.115,abs(vO.x)); float bx = vO.x*48.; r1 = .52*k*strip(vO.y - 1.452 + 2.2*vO.x*vO.x + .006*sin(bx*.31+.8), .0010+.0085*teeth(bx+.3)*teeth(bx*.23), .001+.024*teeth(bx)*(.35+.65*teeth(bx*.37+.2))); }
    float dk = 1.-smoothstep(.02,.30,dot(uKt[0],vec3(.333)));
    extra += mix(vec3(.150,.153,.155), vec3(.080,.086,.100) + uKt[0]*.9, dk) * r1 * smoothstep(.18,.45,nv) * mix(.40,1.,lit) * smoothstep(.60,.80,ao);
    float sx = vUv.x*4. + sin(vUv.y*7.)*.02, st = n1(sx*17.)*.55 + n1(sx*43.+7.)*.45; // 深髮色：沿髮絲的柔光
    vec3 T1 = normalize(vT + N*1e-4), H1 = normalize(V + vec3(0.,.6,0.) + L*.3); float an = dot(normalize(T1 + N*(st-.5)*.10), H1); an = pow(sqrt(max(0.,1.-an*an)), 14.);
    extra += (uKt[0]*1.3 + vec3(.016,.018,.024)) * dk * an * smoothstep(.38,.80,st) * smoothstep(.55,.85,ao) * mix(.35,1.,lit);
  }` };
  const TONE = { shade: '#d3d6dc', shade2: '#b3b9c5', band: '#f6f7fa' };
  const mat = toon({ name: 'hloop_hair', kind: 'hair', tint: 'hair', spec: '#000000', hook: ring, color: PAL.hair, map, recv: 0, side: GX.DoubleSide, ...TONE });
  const matIn = toon({ name: 'hloop_inner', kind: 'hair', tint: 'hair', color: PAL.hair, map, recv: 0, spec: '#000000', rim: 0, hook: { shade: mixTip }, side: GX.DoubleSide, ...TONE });
  const silver = toon({ name: 'hloop_silver', kind: 'metal', tint: 'silver', color: '#cfd6e2', line: '#4e5468', hook: { shade: 'N = normalize(N + vec3(0.,.42,0.) + V*.15); base *= vec3(.95,1.02,1.13);' } });
  const pearl = toon({ name: 'hloop_pearl', kind: 'cloth', tint: 'silver', color: '#eef1f7', shade: '#c3c6de', shade2: '#a9adca', spec: '#ffffff', gloss: 40, specThr: 0.5, rim: 0.5, line: '#6a6f88', lineW: 0.6 });
  const rbMap = canvasTex(256, 512, (x, w, h) => { x.fillStyle = '#4c5f9a'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(150,166,212,.42)'); g.addColorStop(0.55, 'rgba(120,138,190,.12)'); g.addColorStop(1, 'rgba(120,138,190,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#9fb0dc'; for (const o of [0, w / 2]) for (const e of [0.085, 0.885]) x.fillRect(o + e * w / 2, 0, w * 0.016, h); x.fillStyle = 'rgba(40,52,96,.35)'; for (const o of [0, w / 2]) for (const e of [0.36, 0.60]) x.fillRect(o + e * w / 2, 0, w * 0.008, h); });
  const silk = toon({ name: 'hloop_ribbon', kind: 'silk', tint: 'hairband', color: '#ffffff', map: rbMap, side: GX.DoubleSide, line: '#262f55', lineW: 0.8 });

  // ───────────────────────── 註冊 ─────────────────────────
  const top4 = (f) => (p, i, uv) => { const w = f(p, i, uv).sort((a, b) => b[1] - a[1]).slice(0, 4), t = w.reduce((a, b) => a + b[1], 0); return w.map(([b, k]) => [b, k / t]); };
  const put = (g, skin = 'head', o = {}) => rig.add(g, o.mat || mat, { skin: typeof skin === 'function' ? top4(skin) : skin, shade: g.attributes.sh ? (p, i) => g.attributes.sh.getX(i) : 1, ...o });
  /** 左右一對；skin(p,i,uv,side) 於 +X 側座標求值 */
  const pair = (g, skin = null, o = {}) => { for (const s of [1, -1]) put(s > 0 ? g.clone() : kit.mirrorX(g), skin ? (p, i, uv) => skin([p[0] * s, p[1], p[2]], i, uv, s) : 'head', o); };
  const aoRoot = (a = 0.75, e = 0.25, edge = 0.12) => (u, v) => lerp(a, 1, smooth(0, e, v)) * (1 - edge * Math.pow(Math.abs(2 * u - 1), 4));
  const S2 = { 1: 'L', [-1]: 'R' };

  // ───────────────────────── 0. 頭皮底殼 ─────────────────────────
  const flat = (g, k) => { const n = g.attributes.position.count; g.setAttribute('sh', new GX.BufferAttribute(new Float32Array(n).fill(k), 1)); return g; };
  {
    const edge = ease([[0, 1.652], [0.07, 1.648], [0.15, 1.622], [0.20, 1.6015], [0.30, 1.6015], [0.42, 1.585], [0.52, 1.545], [0.58, 1.53], [0.66, 1.518], [0.8, 1.50], [1, 1.49]]);
    const g = flat(kit.grid((u, v) => { const th = (u - 0.5) * 2 * Math.PI, y1 = edge(Math.abs(th) / Math.PI), off = 0.0035, top = HC[1] + HR[1] + off, y = lerp(top - 1e-4, y1, Math.pow(v, 1.6)), k = kAt(y, off), low = 1 - 0.12 * smooth(1.56, 1.46, y); return [Math.sin(th) * (HR[0] + off) * k * low, y, HC[2] + Math.cos(th) * (HR[2] + off) * k * low]; }, 28, 8, { closedU: true, flip: true }), 0.72);
    const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, (3.05 + ((U.getX(i) * 5) % 1) * 0.9) / 4, U.getY(i));
    put(g, 'head', { mat: matIn, color: '#c8c8c8', outline: false });
  }

  // ───────────────────────── 1. 頂髮：以左右環底為中心，四周往上攏 ─────────────────────────
  const E0 = curve([V(0.001, 1.70, -0.075), V(0.0005, 1.72, -0.03), V(0.0005, 1.71, 0.02), V(0.004, 1.68, 0.056), V(0.032, 1.668, 0.054), V(0.062, 1.636, 0.036), V(0.084, 1.605, 0.004), V(0.084, 1.594, -0.040), V(0.062, 1.592, -0.085), V(0.030, 1.598, -0.108), V(0.001, 1.612, -0.112), V(0.001, 1.66, -0.100), V(0.001, 1.70, -0.075)].map((p) => onHead(p, 0.006)));
  const fan = (q0, q1, off, o = {}) => lens((u, v) => { const a = E0(lerp(q0, q1, u)), d = a.clone().sub(LB); d.addScaledVector(LA, -d.dot(LA)).normalize(); const e = LB.clone().addScaledVector(d, 0.0125), k = Math.pow(v, 0.92), p = onHead(a.clone().lerp(e, k), lerp(off * 0.6, off, smooth(0, 0.35, v))); const n = headN(p); p.addScaledVector(LA, 0.010 * smooth(0.72, 1, v)); n.lerp(d, 0.7 * smooth(0.75, 1, v)).normalize(); return { p, n }; }, 5, 10, { puff: 0.0055, under: 0.003, nk: 0.35, ao: (u, v) => lerp(0.86, 1, smooth(0, 0.2, v)) * lerp(1, 0.62, smooth(0.70, 1, v)) * (1 - 0.14 * Math.pow(Math.abs(2 * u - 1), 3)), ...o });
  [[0.00, 0.115, 0.006, 1], [0.095, 0.21, 0.0075, 2], [0.185, 0.30, 0.006, 1], [0.28, 0.40, 0.0085, 0], [0.38, 0.49, 0.0065, 1], [0.47, 0.585, 0.0085, 2], [0.565, 0.685, 0.0065, 1], [0.665, 0.79, 0.0085, 0], [0.77, 0.90, 0.0068, 1], [0.88, 1.0, 0.0084, 2]].forEach(([a, b, o, c]) => pair(fan(a, b, o, { col: c })));

  // ───────────────────────── 2. 前髮：中分、柔圓地掠過鬢角，在腦後相會 ─────────────────────────
  pair(lens(sheet( // 上層
    [F(0.0005, 1.672, 0.009), F(0.022, 1.684, 0.012), F(0.047, 1.668, 0.016), D(0.022, 1.640, 0.0215), D(-0.014, 1.612, 0.0215), D(-0.050, 1.600, 0.0200), K(0.060, 1.604, 0.018), K(0.024, 1.616, 0.015), K(0.002, 1.622, 0.012)],
    [F(0.0005, 1.654, 0.012), F(0.022, 1.662, 0.018), F(0.047, 1.640, 0.022), D(0.040, 1.608, 0.0245), D(0.008, 1.578, 0.0235), D(-0.032, 1.566, 0.0225), K(0.070, 1.580, 0.020), K(0.026, 1.598, 0.017), K(0.002, 1.610, 0.013)]), 8, 28, { ends: 0.5, puff: 0.0075, under: 0.003, ao: (u, v) => lerp(0.72, 1, smooth(0, 0.14, v)) * lerp(1, 0.66, smooth(0.86, 1, v)) * (1 - 0.20 * smooth(0.6, 1, u) * smooth(0.3, 0.6, v)) }));
  pair(lens(sheet( // 主層：蓬起的弧面，下緣順著髮際往耳上
    [F(0.0005, 1.656, 0.011), F(0.022, 1.664, 0.016), F(0.046, 1.642, 0.022), D(0.044, 1.606, 0.026), D(0.012, 1.578, 0.0235), D(-0.028, 1.568, 0.0205), D(-0.066, 1.576, 0.0195), K(0.050, 1.592, 0.018), K(0.002, 1.612, 0.012)],
    [F(0.0005, 1.640, 0.013), F(0.017, 1.6415, 0.019), F(0.040, 1.622, 0.021), F(0.0655, 1.588, 0.018), D(0.028, 1.555, 0.0155), D(-0.010, 1.531, 0.0145), D(-0.055, 1.540, 0.0150), K(0.060, 1.566, 0.016), K(0.002, 1.598, 0.013)]), 10, 34, { ends: 0.5, puff: 0.0085, under: 0.003, ao: (u, v) => lerp(0.74, 1, smooth(0, 0.14, v)) * lerp(1, 0.62, smooth(0.86, 1, v)) * (1 - 0.26 * smooth(0.6, 1, u) * smooth(0.35, 0.6, v)) }));
  pair(lens(sheet( // 中層尖束：疊在主層上，尖端收在太陽穴後
    [F(0.0005, 1.650, 0.012), F(0.021, 1.657, 0.021), F(0.047, 1.634, 0.0305), F(0.071, 1.600, 0.0325), D(0.010, 1.568, 0.0285), D(-0.030, 1.545, 0.0235)],
    [F(0.0005, 1.644, 0.013), F(0.019, 1.650, 0.022), F(0.043, 1.625, 0.0305), F(0.068, 1.588, 0.0315), D(0.018, 1.560, 0.0275), D(-0.030, 1.545, 0.0235)]), 5, 22, { ends: 0.5, puff: 0.0055, under: 0.002, col: 2, ao: aoRoot(0.75, 0.2, 0.16) }));
  // 簾瀏海：薄而尖，尾端落在眼尾外側
  pair(lens(sheet(
    [F(0.0005, 1.646, 0.013), F(0.016, 1.648, 0.016), F(0.043, 1.624, 0.018), F(0.0635, 1.589, 0.021), F(0.0725, 1.562, 0.023), F(0.0770, 1.541, 0.017)],
    [F(0.0005, 1.640, 0.014), F(0.012, 1.635, 0.019), F(0.029, 1.608, 0.0225), F(0.051, 1.578, 0.0235), F(0.0672, 1.556, 0.023), F(0.0770, 1.541, 0.017)]), 6, 22, { ends: 0.45, puff: 0.0055, under: 0.002, col: 1, ao: aoRoot(0.72, 0.25) }));
  const wisp = (pts, w) => put(lens(lockSurf(pts.map((p) => F(...p)), taper(w, 0.35, 0.4, 0.85), () => [0, 0.1, 1]), 5, 20, { puff: 0.003, under: 0.0015, col: 2, ao: aoRoot(0.72, 0.3) }));
  wisp([[0.002, 1.646, 0.014], [0.012, 1.632, 0.022], [0.0215, 1.604, 0.0245], [0.0275, 1.577, 0.022], [0.0255, 1.553, 0.017]], 0.0050);
  wisp([[-0.002, 1.646, 0.014], [-0.011, 1.631, 0.022], [-0.0195, 1.605, 0.0245], [-0.0250, 1.581, 0.022], [-0.0240, 1.560, 0.017]], 0.0046);
  pair(lens(sheet([F(0.040, 1.640, 0.007), F(0.058, 1.600, 0.008), D(0.034, 1.572, 0.009), D(0.024, 1.553, 0.009)], [D(0.030, 1.640, 0.007), D(0.004, 1.600, 0.010), D(-0.006, 1.572, 0.010), D(-0.002, 1.548, 0.010)]), 5, 8, { puff: 0.003, under: 0.001, col: 1, dark: 0.3, ao: () => 0.7 }), null, { mat: matIn, outline: false }); // 太陽穴內襯

  // ───────────────────────── 3. 髮環：主環（三股）、次環（兩股）、中央螺髻 ─────────────────────────
  const mkLoop = (W, H, r0, r1, flat2, lean, back, [A, T] = [LA, LT]) => { // 單環：根部收束、上半圓開；t<0.5 為外側；[A,T]＝環軸與環面橫向
    const Nn = T.clone().cross(A).normalize(), at = (a, b, c = 0) => LB.clone().addScaledVector(T, a).addScaledVector(A, b).addScaledVector(Nn, c);
    const ring = Array.from({ length: 41 }, (_, i) => { const t = i / 40, a = t * 2 * Math.PI, q = Math.sin(Math.PI * t), k = t < 0.5 ? 1 : -1; return at(k * 0.0055 * (1 - q) + W * Math.sin(a) * Math.pow(q, 0.12) * (k > 0 ? 1.06 : 0.94) + lean * q * q, 0.022 + (H - 0.018) * Math.pow(q, 1.42), 0.005 * Math.cos(a / 2) - back * q); });
    const c = curve([at(0.0045, 0.004, 0.004), at(0.0050, 0.013, 0.0045), ...ring, at(-0.0050, 0.013, -0.0045), at(-0.0045, 0.004, -0.004)]);
    const f = row((v) => { const T = c.tangent(v), B = T.clone().cross(Nn).normalize(), N = B.clone().cross(T).normalize(); return { c: c(v), B, N, r: lerp(r0, r1, Math.pow(Math.sin(Math.PI * clamp(v)), 0.8)) * lerp(1.08, 0.90, v) }; });
    /** 一股：起始角 th0、半張角 w、總扭轉 tw、離芯比例 k */
    return (th0, w, tw, k, nu, nv, o) => lens((u, v) => { const { c, B, N, r } = f(v), a = th0 + tw * v + (2 * u - 1) * w, x = Math.cos(a), y = Math.sin(a); return { p: c.clone().addScaledVector(B, x * r * k).addScaledVector(N, y * r * flat2 * k), n: B.clone().multiplyScalar(x).addScaledVector(N, y / flat2).normalize() }; }, nu, nv, { nk: 0.34, proxy: (p) => V(p.x * 0.8, 0.10, p.z + 0.09).normalize(), ao: (u, v) => lerp(0.62, 1, smooth(0.03, 0.20, Math.min(v, 1 - v))) * (1 - 0.12 * Math.pow(Math.abs(2 * u - 1), 3)), ...o });
  };
  const loopChain = {}; for (const s of [1, -1]) loopChain[s] = rig.chain(`hloop_${S2[s]}_ring`, 'head', [0.012, 0.055, 0.100, 0.148].map((b) => { const p = at3(0.004, b); return [p.x * s, p.y, p.z]; }), { like: 'skirt_bow', stiffness: 2.8, damping: 0.42, radius: 0.004, gravity: 1, wind: 0.22, collide: false });
  const loopSkin = (p, i, uv, s) => { const h = V(...p).sub(LB).dot(LA); return mixW([['head', 1]], chainW(loopChain[s], (h - 0.012) / 0.136), smooth(0.016, 0.050, h)); };
  const big = mkLoop(WL, HL, 0.0074, 0.0132, 1.20, 0.024, 0), TW = 7.2;
  await rest();
  for (const [i, c] of [[0, 1], [1, 0], [2, 1]]) pair(big(0.4 + i * 2.094, 1.10, TW, 0.80, 5, 56, { ends: -0.45, col: c, puff: 0.0048, under: 0.0055 }), loopSkin);
  // 次環：較小，朝外側後方張開，正面填補主環下緣、側面自成一環
  const A2 = V(1.30, 1, -0.75).normalize(), T2 = V(Math.cos(0.75), 0, -Math.sin(0.75)); T2.addScaledVector(A2, -T2.dot(A2)).normalize();
  const small = mkLoop(0.034, 0.104, 0.0056, 0.0096, 1.2, 0.006, 0, [A2, T2]);
  for (const i of [0, 1]) pair(small(0.9 + i * Math.PI, 1.72, 5.0, 0.80 + 0.03 * i, 5, 39, { ends: -0.45, col: i, puff: 0.0036, under: 0.004 }), loopSkin);
  // 中央螺髻：五股斜旋上收，承接蓮花銀冠
  { const CB = V(0, 1.683, -0.020), CA = V(0, 1, -0.14).normalize(), CX = V(1, 0, 0), CZ = CX.clone().cross(CA), rC = ease([[0, 0.0205], [0.25, 0.0240], [0.5, 0.0215], [0.75, 0.0145], [0.92, 0.0070], [1, 0.0015]]);
    const cone = (a, v) => { const y = 0.082 * Math.pow(v, 0.94), r = rC(v), d = CX.clone().multiplyScalar(Math.sin(a)).addScaledVector(CZ, Math.cos(a)); return { p: CB.clone().addScaledVector(CA, y).addScaledVector(d, r), n: d.addScaledVector(CA, lerp(0.05, 0.9, v * v)).normalize() }; };
    for (let i = 0; i < 5; i++) put(lens((u, v) => cone(i * 1.2566 + 3.3 * v + (2 * u - 1) * 0.76, v), 5, 16, { puff: (v) => 0.0078 * (1 - 0.5 * v), under: 0.002, nk: 0.12, col: i % 2, ao: (u, v) => lerp(0.70, 1, smooth(0, 0.35, v)) * (1 - 0.36 * Math.pow(Math.abs(2 * u - 1), 3)) })); }

  // ───────────────────────── 4. 環底：髮辮盤繞＋絲帶＋銀花珍珠 ─────────────────────────
  const around = (r, h, tilt = 0, ph = 0) => (t) => { const a = t * 2 * Math.PI + ph; return LB.clone().addScaledVector(LT, Math.cos(a) * r).addScaledVector(LN, Math.sin(a) * r * 0.94).addScaledVector(LA, h + tilt * Math.cos(a)); };
  const coil = (r, w, h, tilt, ph, o = {}) => { const f = around(r, h, tilt, ph), c = curve(Array.from({ length: 15 }, (_, i) => f(i / 14 * 1.04))); return lens((u, v) => { const p = c(v), n = p.clone().sub(LB); n.addScaledVector(LA, -n.dot(LA)).normalize(); return { p: p.addScaledVector(LA, (2 * u - 1) * w), n }; }, 4, 20, { puff: 0.0055, under: 0.004, nk: 0, col: 1, ao: () => 0.9, ...o }); };
  pair(coil(0.0150, 0.0062, 0.0085, 0.0022, 2.6)); pair(coil(0.0135, 0.0056, 0.0170, -0.0020, 3.6));
  const S = shapes();
  function shapes() { // 絲帶束環、花、珠
    const band = kit.grid((u, v) => { const f = around(0.0148 + 0.0022 * Math.sin(Math.PI * v) + 0.0006 * Math.sin(v * 12), lerp(0.0200, 0.0285, v), 0.001); return f(1 - u); }, 18, 3, { closedU: true });
    return { band };
  }
  const rbCol = (k) => [k, k, k];
  pair(flat(S.band, 0.95), null, { mat: silk, color: () => rbCol(1) });
  const bead = (c, r, n = 6) => { const g = new GX.SphereGeometry(r, n, n > 8 ? 7 : 4); g.translate(...c); return g; };
  const petal = (len, w, cup, tilt) => kit.shell((u, v) => { const x = 2 * u - 1, W = w * Math.pow(Math.sin(Math.PI * Math.min(0.999, 0.10 + 0.90 * v) ** 0.9), 0.75), r = 0.12 * len + len * v * (1 - 0.10 * x * x * v); return [x * W, r, tilt * r + cup * (x * x * 0.7 - 0.3) * W + cup * 0.6 * len * v * v]; }, 2, 4, { thickness: 0.0009 });
  const flower = (R) => { const P = [], out = petal(R, R * 0.40, 0.55, 0.05), inn = petal(R * 0.62, R * 0.27, 0.7, 0.35); for (let i = 0; i < 5; i++) { P.push(kit.xf(out, { r: [0, 0, i * 1.2566] })); P.push(kit.xf(inn, { r: [0, 0, (i + 0.5) * 1.2566], p: [0, 0, R * 0.12] })); } return kit.merge(P); };
  const leaf = (pts, w) => { const c = curve(pts); return kit.strand(c, { width: (t) => w * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * t)) ** 0.8, thick: 0.0011, out: [0, 0, 1], segs: 6, radial: 5, ridge: 0.7 }); };
  const orn = (R) => ({ m: kit.merge([flower(R), leaf([[-R * 0.5, -R * 0.2, -0.001], [-R * 1.15, -R * 0.55, 0.0005], [-R * 1.75, -R * 0.35, -0.001]], R * 0.17), leaf([[R * 0.5, -R * 0.2, -0.001], [R * 1.15, -R * 0.55, 0.0005], [R * 1.75, -R * 0.35, -0.001]], R * 0.17)]), p: kit.merge([bead([0, 0, R * 0.34], R * 0.26, 11), ...[-1, 1].map((k) => bead([k * R * 1.05, -R * 0.06, R * 0.10], R * 0.13))]) });
  await rest();
  { const O = orn(0.0130), n = LN.clone().addScaledVector(LT, 0.62).addScaledVector(LA, 0.10).normalize(), p = at3(0.002, 0.0215).addScaledVector(n, 0.0200); for (const [g, m] of [[O.m, silver], [O.p, pearl]]) pair(flat(kit.place(g, p, n, LA), 1), null, { mat: m }); }
  { const f = around(0.0168, 0.0315, 0.001); pair(flat(kit.merge(Array.from({ length: 13 }, (_, i) => bead(f((i + 0.5) / 13).toArray(), 0.0027))), 1), null, { mat: pearl }); }
  // 分線頂端的小銀冠：五瓣直立花葉，珠串沿頂髮掛向兩側環底
  { const R = 0.027, up = kit.merge([[0, 1, 1], [-0.62, 0.86, 0.9], [0.62, 0.86, 0.9], [-1.18, 0.66, 0.8], [1.18, 0.66, 0.8]].map(([a, l, w], i) => kit.xf(petal(R * l, R * 0.27 * w, 0.5, 0.10), { r: [0, 0, -a], p: [0, 0, -0.0010 * i] }))), curl = [-1, 1].map((k) => leaf([[k * R * 0.1, -R * 0.02, 0.0012], [k * R * 0.65, -R * 0.20, 0.0016], [k * R * 1.20, -R * 0.02, 0.0004], [k * R * 1.35, R * 0.22, -0.002]], R * 0.085));
    const n = V(0, 0.34, 1).normalize(), p = V(0, 1.6965, 0.0142); put(flat(kit.place(kit.merge([up, ...curl]), p, n), 1), 'head', { mat: silver });
    put(flat(kit.place(kit.merge([bead([0, R * 0.02, 0.0042], 0.0042, 11), bead([0, R * 0.36, 0.0034], 0.0019)]), p, n), 1), 'head', { mat: pearl });
    const a = p.clone().add(V(0.012, 0.002, -0.004)), b = at3(0.002, 0.012, 0.0175), c = curve(Array.from({ length: 9 }, (_, i) => { const t = i / 8, q = a.clone().lerp(b, t); if (i && i < 8) { q.copy(onHead(q, lerp(0.0170, 0.0138, smooth(0, 0.55, t)))); const d = Math.hypot(q.x, q.z + 0.020), k = Math.max(1, 0.0335 / d); q.x *= k; q.z = (q.z + 0.020) * k - 0.020; } return q; })), n1 = Math.round(c.len() / 0.0039); pair(flat(kit.merge(Array.from({ length: n1 }, (_, i) => bead(c((i + 0.5) / n1).toArray(), i % 4 === 2 ? 0.0024 : 0.0016))), 1), null, { mat: pearl }); }
  // 腦後相會處的小銀花
  { const O = orn(0.0130), p = K(0, 1.607, 0.0165); for (const [g, m] of [[O.m, silver], [O.p, pearl]]) put(flat(kit.place(g, p, [0, 0.16, -1]), 1), 'head', { mat: m }); }

  // ───────────────────────── 5. 側髮：耳前垂到胸前，中等長度 ─────────────────────────
  const side = {}, tipSide = (p) => 0.72 * smooth(1.42, 1.27, p[1] ?? p.y);
  const bodyZ = (x, y, off) => { const h = anat.hitFront(x, y, off); return h ? h.p[2] : 0.05; };
  const SP = [[0.0850, 1.568, 0.014], [0.0850, 1.515, 0.018], [0.0820, 1.468, 0.024], [0.0790, 1.415, 0.038]].map((p) => V(...p)).concat([[0.0835, 1.370], [0.0855, 1.330], [0.0800, 1.292], [0.0740, 1.262]].map(([x, y]) => V(x, y, bodyZ(x, y, 0.017))));
  { const c = curve(SP); for (const s of [1, -1]) side[s] = rig.chain(`hloop_${S2[s]}_side`, 'head', Array.from({ length: 6 }, (_, i) => { const p = c(lerp(0.14, 1, i / 5)); return [p.x * s, p.y, p.z]; }), { like: `hair_${S2[s]}_side`, stiffness: 0.16, damping: 0.20, radius: 0.010, gravity: 1.5, wind: 0.25 });
    const y0 = c(0.14).y, y1 = SP[SP.length - 1].y, body = (y, s) => { const k = 0.57 * smooth(1.27, 1.37, y); return [['chest', 1 - k], [S2[s] + '_shoulder', k]]; };
    side.skin = (p, i, uv, s) => mixW(mixW([['head', 1]], chainW(side[s], (y0 - p[1]) / (y0 - y1)), smooth(1.530, 1.480, p[1])), body(p[1], s), 0.78 * smooth(1.50, 1.355, p[1])); }
  const outSide = (v) => [lerp(0.9, 0.35, smooth(0.1, 0.6, v)), 0.1, lerp(0.45, 1, smooth(0.1, 0.6, v))], px = (p) => V(p.x > 0 ? 0.55 : -0.55, 0.25, 0.8).normalize();
  const sub = (k, f) => { const c = curve(SP); return Array.from({ length: 9 }, (_, i) => { const t = i / 8, [dx, dz] = f(t); return c(t * k).add(V(dx, 0, dz)); }); };
  const sideO = { nk: 0.3, proxy: px, tint: tipSide, tipRes: 1.3 };
  pair(lens(lockSurf(sub(1, () => [-0.002, 0]), taper(0.0125, 0.72, 0.38, 1.0), outSide), 6, 22, { ...sideO, puff: 0.0065, under: 0.003, col: 1, ao: aoRoot(0.6, 0.14) }), side.skin);
  pair(lens(lockSurf(sub(0.88, (t) => [0.010 + 0.006 * t * t, -0.004 + 0.003 * t]), taper(0.0068, 0.7, 0.4, 1.2), outSide), 4, 18, { ...sideO, puff: 0.0045, under: 0.002, col: 2, ao: aoRoot(0.55, 0.16, 0.2) }), side.skin);
  pair(lens(lockSurf(sub(0.80, (t) => [-0.004 - 0.012 * t * t, 0.002 + 0.004 * t]), taper(0.0042, 0.5, 0.5, 1.1), outSide), 3, 15, { ...sideO, puff: 0.0030, under: 0.001, col: 2, ao: aoRoot(0.6, 0.2, 0.1) }), side.skin);

  // ───────────────────────── 6. 後長髮 ─────────────────────────
  const T = [[1.66, 0.045, -0.101, -0.070], [1.62, 0.070, -0.113, -0.070], [1.57, 0.088, -0.120, -0.044], [1.53, 0.096, -0.124, -0.030], [1.453, 0.108, -0.1354, -0.032], [1.376, 0.116, -0.163, -0.070], [1.328, 0.122, -0.186, -0.094], [1.216, 0.138, -0.244, -0.134], [1.116, 0.152, -0.272, -0.146], [1.04, 0.160, -0.268, -0.140], [0.98, 0.162, -0.246, -0.128], [0.92, 0.158, -0.216, -0.112]];
  const cT = [1, 2, 3].map((k) => { const c = T.map((r) => [r[0], r[k]]).reverse(); return (y) => { let i = 0; y = clamp(y, c[0][0], c[c.length - 1][0]); while (i < c.length - 2 && c[i + 1][0] < y) i++; const a = c[Math.max(0, i - 1)], b = c[i], d = c[i + 1], e = c[Math.min(c.length - 1, i + 2)], h = d[0] - b[0], t = (y - b[0]) / h, m0 = (d[1] - a[1]) / (d[0] - a[0]) * h, m1 = (e[1] - b[1]) / (e[0] - b[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * d[1] + (t3 - t2) * m1; }; });
  const ARC = 1.45, veil = (s, y, o = 0) => { const a = s * ARC, X = cT[0](y), zb = cT[1](y), zf = cT[2](y), n = V(Math.sin(a) * (zf - zb), 0, -Math.cos(a) * X).normalize(); return { p: V(X * Math.sin(a), y, zf + (zb - zf) * Math.cos(a)).addScaledVector(n, o), n }; };
  const NC = 7, Y0 = 1.50, Y1 = 0.985, back = Array.from({ length: NC }, (_, i) => { const s = -0.92 + 1.84 * i / (NC - 1); return rig.chain(`hloop_back${i}`, 'head', Array.from({ length: 7 }, (_, j) => veil(s, lerp(Y0, Y1 + 0.03 * Math.abs(s), j / 6)).p.toArray()), { like: `hair_back${i}`, lattice: 'hloop_back', order: i, stiffness: 0.10, damping: 0.14, radius: 0.012, gravity: 1, wind: 1 }); });
  const tipBack = (p) => 0.80 * smooth(1.32, 1.02, p.y), bN = (p) => V(p.x / 0.18, 0.25, -0.75).normalize();
  const backSkin = (p) => { const s = clamp((Math.atan2(p[0] / cT[0](p[1]), (cT[2](p[1]) - p[2]) / (cT[2](p[1]) - cT[1](p[1]))) / ARC / 0.92 + 1) / 2) * (NC - 1), a = Math.min(NC - 2, Math.floor(s)), t = (Y0 - p[1]) / (Y0 - Y1); return mixW([['head', 1]], mixW(chainW(back[a], t), chainW(back[a + 1], t), s - a), smooth(1.505, 1.43, p[1])); };
  function backLock({ s0, s1 = s0, w, y0 = 1.62, y1, o = 0, hook = 0, lift = 0, puff = 0.010, nv = 26, nu = 6, col = 1, wave = 0, dark = 0, ao = aoRoot(0.6, 0.22, 0.26), m = mat, nk = 0.36, root = 0.75, peak = 0.5, pw = 0.95, o0 = -0.004, ...x }) {
    const W = taper(w, root, peak, pw), at = row((v) => ({ s: lerp(s0, s1, smooth(0, 0.8, v)) + wave * Math.sin(v * 7.5 + s0 * 5) * smooth(0.12, 0.5, v) + hook * smooth(0.62, 1, v) ** 1.5, w: W(v), y: lerp(y0, y1, v), o: lerp(o0, o, smooth(0, 0.3, v)) + lift * smooth(0.45, 1, v) ** 1.6 }));
    put(lens((u, v) => { const q = at(v); return veil(q.s + (2 * u - 1) * q.w, q.y, q.o); }, nu, nv, { puff: (v) => puff * lerp(0.4, 1, smooth(0, 0.3, v)), under: puff * 0.35, col, tint: tipBack, proxy: bN, nk, ao, dark, tipRes: 1.4 }), backSkin, { mat: m, ...x });
  }
  backLock({ s0: 0, w: 1.0, y0: 1.60, y1: 1.33, o: -0.010, o0: -0.010, m: matIn, puff: 0.001, nu: 14, nv: 10, col: 2, dark: 0.24, ao: () => 0.74, root: 1, peak: 0.94, pw: 1, outline: false });
  for (const [s, y1, h] of [[-0.70, 1.15, -0.06], [-0.36, 1.08, -0.05], [0.02, 1.04, 0.03], [0.36, 1.09, 0.05], [0.70, 1.14, 0.06]]) backLock({ s0: s, w: 0.20, y0: 1.60, y1, o: -0.017, o0: -0.017, hook: h, lift: -0.012, m: matIn, puff: 0.004, nu: 4, nv: 16, dark: 0.18, ao: () => 0.75, root: 0.95, peak: 0.45 });
  const LK = [ // s0, s1, w, y0, y1, o, hook, lift, wave, puff, nu, nv, col, root
    [0.13, 0.12, 0.165, 1.61, 0.985, 0.004, 0.10, -0.018, 0.026, 0.012, 6, 24, 1, 0.9],
    [0.42, 0.42, 0.180, 1.61, 1.035, 0.006, 0.20, 0.016, 0.028, 0.011, 6, 24, 0, 0.8],
    [0.70, 0.71, 0.160, 1.61, 1.000, 0.002, 0.22, -0.014, 0.026, 0.011, 6, 24, 1, 0.8],
    [0.90, 0.92, 0.100, 1.60, 1.130, 0.003, 0.20, 0.018, 0.024, 0.008, 5, 20, 2, 0.9],
    [0.27, 0.27, 0.125, 1.56, 1.175, 0.012, 0.16, 0.018, 0.024, 0.009, 5, 19, 2, 0.5],
    [0.58, 0.60, 0.115, 1.54, 1.235, 0.012, 0.20, 0.014, 0.024, 0.009, 5, 19, 1, 0.5],
    [0.05, 0.03, 0.050, 1.50, 1.080, 0.010, -0.12, 0.028, 0.034, 0.006, 3, 18, 2, 0.3],
    [0.50, 0.54, 0.045, 1.48, 1.010, 0.009, 0.22, 0.034, 0.036, 0.006, 3, 18, 2, 0.3],
    [0.84, 0.85, 0.042, 1.48, 1.085, 0.008, 0.18, 0.028, 0.032, 0.005, 3, 18, 2, 0.3]];
  await rest();
  for (const k of [1, -1]) LK.forEach(([s0, s1, w, y0, y1, o, hook, lift, wave, puff, nu, nv, col, root], i) => { const j = k > 0 ? 0 : Math.sin(i * 2.7 + 0.6);
    backLock({ s0: s0 * k, s1: (s1 + 0.02 * j) * k, w: w * (1 - 0.06 * j), pw: i < 6 ? 0.95 : 1.1, y0, y1: y1 + 0.022 * j, o: o + (k < 0 ? 0.0006 : 0), hook: hook * k * (1 + 0.25 * j), lift: lift * (1 - 0.3 * j), wave: wave * k, puff, nu, nv, col, root, o0: i < 4 ? -0.004 : -0.012, outlineScale: i < 4 ? 0.9 : (p, _, uv) => 0.85 * smooth(0.12, 0.40, uv[1]) }); });

  // ───────────────────────── 7. 絲帶：環底後側打結，垂到肩後 ─────────────────────────
  await rest();
  const KP = at3(0.006, 0.0225, -0.0175), kn = LN.clone().multiplyScalar(-1);
  { const g = kit.bead([0, 0, 0], 1, 12); g.scale(0.0062, 0.0056, 0.0050); pair(flat(kit.place(g, KP, kn, LA), 0.95), null, { mat: silk, color: () => rbCol(0.95) }); }
  const ribN = (path, side, w, o) => { const c = typeof path === 'function' ? path : curve(path), { segs = 24, nu = 3, cut = 0 } = o || {}, at = row((v) => { const T = c.tangent(v), S = V(...side(v)).normalize(); return { S, n: S.clone().cross(T).normalize(), w: w(v) }; }); return kit.shell((u, v) => { const t = v * (1 - cut * u * v), { S, n, w: h } = at(t), x = 2 * u - 1; return c(t).addScaledVector(S, x * h).addScaledVector(n, 0.0010 * (1 - x * x)); }, nu, segs, { thickness: 0.0009 }); };
  const ribCol = () => rbCol(1);
  for (const k of [1, -1]) { // 小蝴蝶耳
    const c = curve([KP, KP.clone().add(V(0.012 * k + 0.004, 0.010, -0.006)), KP.clone().add(V(0.026 * k + 0.006, 0.006, -0.010)), KP.clone().add(V(0.027 * k + 0.006, -0.006, -0.012)), KP.clone().add(V(0.012 * k + 0.002, -0.006, -0.008)), KP.clone()]);
    pair(flat(ribN(c, (t) => [0.25 * k, 0.15, -1], (t) => 0.0062 * lerp(0.35, 1, Math.sin(Math.PI * t)), { segs: 14, nu: 2 }), 1), null, { mat: silk, color: ribCol });
  }
  const ribs = [];
  [['a', 0.95, 0.98, 0.0060, 0.020, [0.012, 0.030, 0.026]], ['b', 0.66, 1.17, 0.0054, 0.020, [-0.002, 0.030, 0.026]]].forEach(([id, s0, y1, w, off, [dx, o1, o2]], q) => {
    const top = [KP.clone(), onHead(V(0.060 + dx, 1.675, -0.075), o1), onHead(V(0.078 + dx, 1.625, -0.082), o2 + 0.004), onHead(V(0.080 + dx, 1.575, -0.080), o2)], S1 = (y) => s0 + 0.05 * Math.sin((1.5 - y) * 13 + q * 2) * smooth(1.5, 1.3, y);
    const pts = top.concat(Array.from({ length: 9 }, (_, i) => { const y = lerp(1.51, y1, i / 8); return veil(S1(y), y, off + 0.005 * Math.sin(i * 1.3 + q) + [0.014, 0.026][q] * smooth(0.5, 5, i)).p; })), c = curve(pts);
    const ch = {}; for (const s of [1, -1]) ch[s] = rig.chain(`hloop_${S2[s]}_rib${id}`, 'head', Array.from({ length: 7 }, (_, j) => { const y = lerp(Y0, y1, j / 6), p = veil(S1(y), y, off + [0.014, 0.026][q] * smooth(0.06, 0.6, j / 6)).p; return [p.x * s, p.y, p.z]; }), { like: 'hair_back0', stiffness: 0.10, damping: 0.14, radius: 0.012, gravity: 1, wind: 1.15 });
    const skin = (p, i, uv, s) => { const own = mixW([['head', 1]], chainW(ch[s], (Y0 - p[1]) / (Y0 - y1)), smooth(1.505, 1.43, p[1])); return mixW(own, backSkin([p[0] * s, p[1], p[2]]), 0.7 * smooth(1.50, 1.42, p[1]) * smooth(0.98, 1.16, p[1])); }; // 上段貼著後髮、尾端自己飄
    const sd = (t) => { const p = c(t), T = c.tangent(t), k = smooth(1.60, 1.46, p.y); return headN(p).lerp(veil(S1(p.y), p.y, 0).n, k).normalize().cross(T).applyAxisAngle(T, 0.35 * k * Math.sin(t * 9 + q)).toArray(); };
    pair(flat(ribN(c, sd, (t) => w * lerp(0.55, 1, smooth(0, 0.12, t)) * lerp(1, 1.15, t) * 1, { segs: 46, nu: 2, cut: 0.035 }), 1), skin, { mat: silk, color: ribCol }); ribs.push(`hloop_L_rib${id}`, `hloop_R_rib${id}`);
  });

  await rest();
  return { chains: ['hloop_L_ring', 'hloop_R_ring', 'hloop_L_side', 'hloop_R_side', ...ribs, ...back.map((c) => c.name)] };
}
