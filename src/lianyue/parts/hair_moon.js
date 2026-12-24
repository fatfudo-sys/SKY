// 月簪半挽：中分後梳的光滑側髮（自分線掃過太陽穴與耳上，收進髻底）、腦後高盤髻（三股扭繩盤兩圈）、
// 銀月簪（鏤空弦月＋細長簪身）、及腰直長髮、胸前兩縷細長側髮、鬢邊碎髮。
// 作法：側髮全部落在同一張「梳理曲面」sweep(q,t)（q=0 髮際下緣 → 1 髻前，t 沿髮流），每一束是其中一條透鏡髮片，
// 所以任何角度都貼合、不互穿。髮絲線稿放在自己的 uStr 貼圖（不進 uMap），換成黑髮時改畫亮絲，不會消失。
export async function build(ctx) {
  const { rest } = ctx; // 讓出畫面：做滿幾毫秒就等下一幀（見 character.js）
  const { GX, rig, kit, anat, toon, canvasTex, chainW, mixW, PAL } = ctx;
  const { lerp, clamp, smooth, curve } = kit, V = (x, y, z) => new GX.Vector3(x, y, z), fn = (f) => (typeof f === 'function' ? f : () => f);

  // ───────────────────────── 頭形輔助 ─────────────────────────
  const HC = [0, 1.585, -0.012], HR = [0.083, 0.100, 0.096], kAt = (y) => (y > HC[1] ? Math.sqrt(Math.max(1e-4, 1 - ((y - HC[1]) / HR[1]) ** 2)) : 1);
  const F = (x, y, o) => { const k = kAt(y); return [x, y, HC[2] + HR[2] * k * Math.sqrt(Math.max(0, 1 - (x / HR[0] / k) ** 2)), o]; }; // 正面 (x,y)
  const K = (x, y, o) => { const p = F(x, y, o); p[2] = 2 * HC[2] - p[2]; return p; };                                                   // 背面 (x,y)
  const D = (z, y, o) => { const k = kAt(y); return [HR[0] * k * Math.sqrt(Math.max(0, 1 - ((z - HC[2]) / HR[2] / k) ** 2)), y, z, o]; };  // 左側 (z,y)
  const T = (x, z, o) => [x, HC[1] + HR[1] * Math.sqrt(Math.max(0, 1 - (x / HR[0]) ** 2 - ((z - HC[2]) / HR[2]) ** 2)), z, o];          // 俯視 (x,z)
  const onHead = (p, off) => { const cy = Math.min(p.y, HC[1]), dx = p.x, dy = p.y - cy, dz = p.z - HC[2], k = Math.hypot(dx / (HR[0] + off), dy / (HR[1] + off), dz / (HR[2] + off)) || 1; return V(dx / k, cy + dy / k, HC[2] + dz / k); };
  const headN = (p) => V(p.x / HR[0] ** 2, Math.max(0, p.y - HC[1]) / HR[1] ** 2, (p.z - HC[2]) / HR[2] ** 2).normalize();
  /** 依 y 由高到低排列的 [y, a, b, …] 表 → 每欄一個平滑內插函式 */
  const herm = (tab) => tab[0].slice(1).map((_, q) => { const c = tab.map((r) => [r[0], r[q + 1]]).reverse(); return (y) => { let i = 0; y = clamp(y, c[0][0], c[c.length - 1][0]); while (i < c.length - 2 && c[i + 1][0] < y) i++; const a = c[Math.max(0, i - 1)], b = c[i], d = c[i + 1], e = c[Math.min(c.length - 1, i + 2)], h = d[0] - b[0], t = (y - b[0]) / h, m0 = (d[1] - a[1]) / (d[0] - a[0]) * h, m1 = (e[1] - b[1]) / (e[0] - b[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * d[1] + (t3 - t2) * m1; }; });
  // 臉部前表面（與 head.js 的橫斷面相同：半寬、前緣 z、最寬處 z、超橢圓指數）：髮際要貼著真正的額頭，不能貼橢球
  const FS = herm([[1.6539, 0.0590, 0.0568, -0.012, 2.1], [1.6222, 0.0760, 0.0766, -0.012, 2.1], [1.60, 0.0813, 0.0823, -0.0117, 2.1], [1.585, 0.0820, 0.0836, -0.0110, 2.17], [1.572, 0.0807, 0.0829, -0.0080, 2.25], [1.55, 0.0776, 0.0812, -0.0030, 2.68], [1.524, 0.0732, 0.0790, 0.0080, 3.0], [1.50, 0.0660, 0.0794, 0.0105, 2.75]]);
  const faceZ = (x, y) => { const [w, zf, zc, n] = FS.map((f) => f(y)); return zc + (zf - zc) * Math.pow(Math.max(0, 1 - Math.min(1, Math.abs(x) / w) ** n), 1 / n); };
  const faceN = (x, y) => { const e = 0.0008; return V(faceZ(x - e, y) - faceZ(x + e, y), faceZ(x, y - e) - faceZ(x, y + e), 2 * e).normalize(); };
  const S = (x, y, o) => V(x, y, faceZ(x, y)).addScaledVector(faceN(x, y), o); // 貼額頭 (x,y)、離面 o

  // ───────────────────────── 透鏡髮束（技法同 hair.js） ─────────────────────────
  const cH = new GX.Color(PAL.hair), cT0 = new GX.Color(PAL.hairTip), rTip = [cT0.r / cH.r, cT0.g / cH.g, cT0.b / cH.b];
  function lens(surf, nu, nv, { puff = 0.006, under = 0.002, col = 0, ao = () => 1, tint = null, proxy = headN, nk = 0.45, round = 0.62, tipRes = 1, ends = 0, nb = 2 } = {}) {
    const vAt = (j) => { const t = j / nv; return ends ? t - ends * Math.sin(2 * Math.PI * t) / (2 * Math.PI) : 1 - Math.pow(1 - t, tipRes); };
    const pf = fn(puff), ud = fn(under), m = nu + nb, W = m + 1, pos = [], low = [], base = [], uv = [], info = [], idx = [];
    const mids = Array.from({ length: nv + 1 }, (_, j) => surf(0, vAt(j)).p.distanceTo(surf(1, vAt(j)).p)), wm = Math.max(...mids);
    for (let j = 0; j <= nv; j++) { const v = vAt(j), tw = Math.pow(clamp(mids[j] / wm), 0.75) * Math.sqrt(clamp(Math.min(v, 1 - v) / 0.05 + 1e-4)); for (let i = 0; i <= m; i++) {
      const top = i <= nu, x = top ? i / nu : (m - i) / nb, u = lerp(x, 0.5 - 0.5 * Math.cos(Math.PI * x), 0.7), w = Math.pow(Math.max(0, 1 - (2 * u - 1) ** 2), round), s = surf(u, v), lo = s.p.clone().addScaledVector(s.n, -ud(v, u) * w * tw);
      pos.push(top ? s.p.addScaledVector(s.n, pf(v, u) * w * tw) : lo); low.push(lo); base.push(s.n); uv.push((col + 0.02 + u * 0.96) / 4, v); info.push([u, v, top]); } }
    const at = (i, j, P = pos) => P[clamp(j, 0, nv) * W + ((i % m) + m) % m], N = [], Tn = [], sh = [], cl = [], PP = [], n = V(), t = V(), a = V();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= m; i++) {
      const k = j * W + i, [u, v, top] = info[k], e = i % m; a.copy(at(i + 1, j, e === nu ? low : pos)); a.sub(at(i - 1, j, e === 0 ? low : pos)); if (e === 0) a.copy(at(1, j)).sub(at(1, j, low)); else if (e === nu) a.copy(at(nu - 1, j, low)).sub(at(nu - 1, j));
      t.copy(at(i, j + 1)).sub(at(i, j - 1)); n.crossVectors(a, t);
      if (n.lengthSq() < 1e-16) n.copy(base[k]).multiplyScalar(top ? 1 : -1); n.normalize(); if (n.dot(base[k]) * (top ? 1 : -1) < 0 && Math.abs(2 * u - 1) < 0.9) n.negate();
      if (top && nk) n.lerp(proxy(pos[k], u, v), lerp(nk, Math.max(nk, 0.8), Math.abs(2 * u - 1) ** 5)).normalize();
      t.normalize(); N.push(n.x, n.y, n.z); Tn.push(t.x, t.y, t.z); PP.push(pos[k].x, pos[k].y, pos[k].z); sh.push(ao(u, v, top) * (top ? 1 : 0.62)); const q = tint ? tint(pos[k]) : 0; cl.push(lerp(1, rTip[0], q), lerp(1, rTip[1], q), lerp(1, rTip[2], q));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < m; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c); }
    const c = surf(0.5, 0.5), e = surf(0.55, 0.5).p.sub(surf(0.45, 0.5).p).cross(surf(0.5, 0.52).p.sub(surf(0.5, 0.48).p)); if (e.dot(c.n) < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
    const g = new GX.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new GX.Float32BufferAttribute(a, s)); A('position', PP, 3); A('normal', N, 3); A('uv', uv, 2); A('aTan', Tn, 3); A('color', cl, 3); A('sh', sh, 1); g.setIndex(idx); return g;
  }
  const row = (f) => { let v0 = -1, r; return (v) => (v === v0 ? r : ((v0 = v), (r = f(v)))); };
  function lockSurf(path, width, out) { const c = curve(path), w = fn(width), o = fn(out), at = row((v) => { const T = c.tangent(v), n = V(...o(v)), s = n.clone().cross(T).normalize(); return { p: c(v), s, n: n.copy(T).cross(s).normalize(), w: w(v) }; }); return (u, v) => { const { p, s, n, w } = at(v); return { p: p.clone().addScaledVector(s, (2 * u - 1) * w), n: n.clone() }; }; }
  const taper = (w, root = 0.6, peak = 0.35, pw = 0.8) => (v) => w * (v < peak ? lerp(root, 1, smooth(0, peak, v)) : Math.pow(Math.max(0, 1 - ((v - peak) / (1 - peak)) ** 2), pw));
  const aoRoot = (a = 0.75, e = 0.25, edge = 0.12) => (u, v) => lerp(a, 1, smooth(0, e, v)) * (1 - edge * Math.pow(Math.abs(2 * u - 1), 4));

  // ───────────────────────── 髻的座標系 ─────────────────────────
  const AX = V(0, 0.885, -0.466).normalize(), E2 = V(0, -AX.z, AX.y), HCv = V(...HC), BC = HCv.clone().addScaledVector(AX, 0.133), BB = HCv.clone().addScaledVector(AX, 0.098);
  const bunAt = (r, a, h) => V(Math.cos(a) * r, 0, 0).addScaledVector(E2, Math.sin(a) * r).addScaledVector(AX, h).add(BC);
  const baseP = (deg, o) => { const a = deg * Math.PI / 180, p = V(Math.cos(a) * 0.034, 0, 0).addScaledVector(E2, Math.sin(a) * 0.034).add(BB); return [p.x, p.y, p.z, o]; };

  // ───────────────────────── 貼圖：R 暗絲線、G 亮絲（深色髮用）、B 束緣亮邊 ─────────────────────────
  const str = canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; const r = kit.rng(131), cw = w / 4;
    const line = (c, u0, u1, v0, v1, lw, rgb, bow = 0) => { const n = 30, L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, u = lerp(u0, u1, t) + bow * Math.sin(Math.PI * t), y = h * (1 - lerp(v0, v1, t)), q = lw * Math.sin(Math.PI * Math.pow(t, 0.7)); L.push([(c + u) * cw - q, y]); R.push([(c + u) * cw + q, y]); } x.fillStyle = rgb; x.beginPath(); [...L, ...R.reverse()].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.fill(); };
    const D = (a) => `rgba(255,0,0,${a})`, G = (a) => `rgba(0,255,0,${a})`;
    // 0 寬束、1 中束、2 細束、3 密絲
    line(0, .22, .27, .06, .95, 1.5, D(.8), .02); line(0, .60, .56, .02, .70, 1.5, D(.8), -.03); line(0, .79, .74, .36, 1, 1.3, D(.7), .02); line(0, .42, .44, .50, .98, 1, D(.5)); line(0, .69, .66, .55, .95, .9, D(.4));
    line(1, .32, .40, .05, .84, 1.9, D(.75), .03); line(1, .70, .62, .34, .98, 1.8, D(.7), -.02);
    for (let i = 0; i < 15; i++) { const u = (i + .5 + (r() - .5) * .6) / 15; line(3, u, u + (r() - .5) * .04, r() * .4, .6 + r() * .4, 1 + r(), D(.4 + r() * .4)); }
    for (let c = 0; c < 4; c++) { const n = [15, 10, 6, 12][c]; for (let i = 0; i < n; i++) { const u = clamp((i + .5 + (r() - .5) * .9) / n, .06, .94), a = r() * .55; line(c, u, u + (r() - .5) * .03, a, a + .35 + r() * .5, .6 + r() * [1.6, 1.9, 2.2, 1.2][c], G(.25 + r() * .75), (r() - .5) * .03); } }
    for (let c = 0; c < 4; c++) for (const [u, k] of [[.90, 1]]) { const g = x.createLinearGradient((c + u - .09) * cw, 0, (c + u + .08) * cw, 0); g.addColorStop(0, 'rgba(0,0,255,0)'); g.addColorStop(.55, `rgba(0,0,255,${k})`); g.addColorStop(1, 'rgba(0,0,255,0)'); x.fillStyle = g; x.fillRect((c + u - .09) * cw, 0, .17 * cw, h); }
  }, { srgb: false });

  // ───────────────────────── 材質 ─────────────────────────
  const f3 = (v) => `vec3(${[v.x, v.y, v.z].map((q) => q.toFixed(5)).join(',')})`;
  const hook = { uniforms: { uStr: { value: str } }, fpars: /* glsl */`
    uniform sampler2D uStr;
    float saw(float x){ return abs(fract(x)-.5)*2.; }
    float teeth(float a){ return saw(a)*.46 + saw(a*2.37+.31)*.32 + saw(a*5.1+.7)*.22; }
    float strip(float d, float up, float dn){ float w = max(fwidth(d),1e-5); return smoothstep(-dn-w,-dn+w,d) * (1.-smoothstep(up-w,up+w,d)); }`, shade: /* glsl */`{
    vec3 st = texture2D(uStr, vUv).rgb; float mx = max(base.r, max(base.g, base.b)), lum = dot(base, vec3(.3,.59,.11)), dk = 1.-smoothstep(.10,.55,lum); vec3 hue = mix(vec3(1.), base/max(mx,.02), .55);
    base *= mix(vec3(.840,.862,.900),vec3(1.),dk) * (1. - st.r*mix(.50,.55,dk));
    float nv = max(dot(N,V),0.), r1 = 0.; vec3 q = vO - ${f3(BC)}; float qa = dot(q,${f3(AX)}), qe = dot(q,${f3(E2)}), bunIn = length(vec3(q.x, qe, qa*1.5));
    if (bunIn < .0745) { float az = atan(q.x, qe); r1 = .75*strip(qa - .0035, .0012+.0030*teeth(az*3.1), .0010+.0052*teeth(az*3.1+.4)) + .7*strip(qa - .0265, .001+.002*teeth(az*2.2), .001+.003*teeth(az*2.2+.5)); r1 *= smoothstep(.030,.036,length(vec2(q.x,qe)) + step(.018,qa)); }
    else if (vO.y > 1.545) { vec3 hd = normalize((vO - vec3(0.,1.585,-.012))/vec3(.105,.118,.114)); float az = atan(hd.x, hd.z), aa = abs(az), d = dot(hd, vec3(0.,.950,.314)) - .52 - V.y*.10, k = smoothstep(.06,.50,aa) * (1.-smoothstep(1.55,2.35,aa)), p = az*5.2 + d*2.2*sign(az);
      r1 = strip(d, (.014 + .040*teeth(p+.4))*k, (.012 + .085*teeth(p))*k) * step(.02,k); }
    else if (vO.z < -.05) { float k = 1.-smoothstep(.060,.098,abs(vO.x)); float y1 = vO.y - 9.*vO.x*vO.x, t1 = teeth(vO.x*52.), t2 = teeth(vO.x*47.+.6); r1 = .70*k*strip(y1 - 1.440, .003+.012*teeth(vO.x*52.+.3), .003+.030*t1*t1) + .30*k*strip(y1 - 1.20, .030*t2 - .012, .055*t2*t2 - .006); }
    float a1 = smoothstep(.60,.80,ao);
    extra += hue * r1 * mix(vec3(.150,.153,.155), vec3(.17), dk) * smoothstep(.18,.45,nv) * mix(.40,1.,lit) * a1;
    extra += hue * dk * a1 * smoothstep(.10,.5,nv) * (st.g*.034*(.35+.65*lit) + st.b*.030*(.4+.6*lit));
  }` };
  const RIM = 0.24, TONE = { shade: '#d3d6dc', shade2: '#b3b9c5', band: '#f6f7fa' };
  const mat = toon({ name: 'hmoon_hair', kind: 'hair', tint: 'hair', spec: '#000000', hook, color: PAL.hair, recv: 0, rim: RIM, side: GX.DoubleSide, ...TONE });
  const matIn = toon({ name: 'hmoon_inner', kind: 'hair', tint: 'hair', spec: '#000000', rim: 0, hook: { uniforms: hook.uniforms, fpars: 'uniform sampler2D uStr;', shade: '{ float s = texture2D(uStr, vUv).r; base *= vec3(.86,.88,.91)*(1.-.35*s)*mix(.70,.96,smoothstep(.45,.85,vShade)); }' }, color: PAL.hair, recv: 0, side: GX.DoubleSide, ...TONE });
  const silver = toon({ name: 'hmoon_silver', kind: 'metal', tint: 'silver', color: '#cfd6e2', line: '#4a5068', lineW: 0.6, spec: '#ffffff', hook: { // 冷調銀：不用金屬的暖色反射
    fpars: `vec3 silverCap(vec3 n, vec3 base){ float h = n.y*.62 + n.x*-.28 + n.z*.12, a = smoothstep(-.42,-.30,h), b = smoothstep(.0,.10,h), c = smoothstep(.40,.48,h), d = smoothstep(-.80,-.70,h); vec3 r = mix(mix(base*.75, base*vec3(.46,.49,.58), d), base*vec3(.84,.86,.92), a); r = mix(r, base*1.18+.05, b); return mix(r, min(base*1.2+.30, vec3(1.15)), c); }`, shade: '\n#define goldCap silverCap\n' } });

  // ───────────────────────── 註冊 ─────────────────────────
  const top4 = (f) => (p, i, uv) => { const w = f(p, i, uv).sort((a, b) => b[1] - a[1]).slice(0, 4), t = w.reduce((a, b) => a + b[1], 0); return w.map(([b, k]) => [b, k / t]); };
  const put = (g, skin = 'head', o = {}) => rig.add(g, o.mat || mat, { skin: typeof skin === 'function' ? top4(skin) : skin, shade: (p, i) => g.attributes.sh.getX(i), ...o });
  const pair = (g, skin = null, o = {}) => { for (const s of [1, -1]) put(s > 0 ? g.clone() : kit.mirrorX(g), skin ? (p, i, uv) => skin([Math.abs(p[0]), p[1], p[2]], i, uv, s) : 'head', o); };
  const flat = (g, k, col = 3) => { const n = g.attributes.position.count, U = g.attributes.uv; g.setAttribute('sh', new GX.BufferAttribute(new Float32Array(n).fill(k), 1)); for (let i = 0; i < n; i++) U.setXY(i, (col + 0.04 + U.getX(i) * 0.92) / 4, U.getY(i)); return g; };

  // ───────────────────────── 1. 梳理曲面 ─────────────────────────
  const ROWS = [
    [S(.0004, 1.5972, .0016), S(.0095, 1.6018, .0018), S(.0240, 1.6030, .0020), S(.0415, 1.5955, .0024), S(.0535, 1.5775, .0030), S(.0625, 1.5570, .0042), D(.034, 1.538, .0105), D(.004, 1.5270, .0150), D(-.028, 1.5235, .0160), D(-.062, 1.541, .0165), K(.052, 1.583, .0160), K(.026, 1.622, .0120), baseP(-80, .008)],
    [F(.0004, 1.640, .0125), F(.022, 1.6455, .0175), F(.046, 1.634, .0220), F(.066, 1.606, .0240), D(.034, 1.580, .0240), D(.004, 1.566, .0240), D(-.030, 1.563, .0240), D(-.064, 1.579, .0225), K(.047, 1.611, .0190), K(.026, 1.638, .0130), baseP(-60, .008)],
    [T(.0004, .053, .0180), T(.027, .049, .0220), D(.032, 1.643, .0255), D(.012, 1.618, .0275), D(-.014, 1.603, .0275), D(-.044, 1.604, .0260), K(.058, 1.622, .0215), K(.036, 1.643, .0145), baseP(-36, .008)],
    [T(.0004, .027, .0200), T(.028, .023, .0230), T(.053, .009, .0255), D(-.012, 1.637, .0265), D(-.037, 1.637, .0240), D(-.058, 1.646, .0180), baseP(-10, .009)],
    [T(.0004, .003, .0205), T(.024, .000, .0220), T(.044, -.010, .0225), T(.051, -.028, .0205), T(.044, -.046, .0150), baseP(20, .009)],
    [T(.0004, -.016, .0195), T(.013, -.019, .0195), T(.023, -.026, .0175), T(.028, -.036, .0135), baseP(48, .009)]];
  const NT = 40, TAB = ROWS.map((r) => { const c = curve(r.map((q) => (q.isVector3 ? q : onHead(V(q[0], q[1], q[2]), q[3])))); return Array.from({ length: NT + 1 }, (_, i) => c(i / NT)); });
  const cat = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return [-.5 * t3 + t2 - .5 * t, 1.5 * t3 - 2.5 * t2 + 1, -1.5 * t3 + 2 * t2 + .5 * t, .5 * t3 - .5 * t2].reduce((o, w, i) => o.addScaledVector([a, b, c, d][i], w), V(0, 0, 0)); };
  const colT = (k, t) => { const x = clamp(t) * NT, i = Math.min(NT - 1, Math.floor(x)), R = TAB[k]; return cat(R[Math.max(0, i - 1)], R[i], R[i + 1], R[Math.min(NT, i + 2)], x - i); };
  const colsAt = row((t) => TAB.map((_, k) => colT(k, t))), NQ = ROWS.length - 1;
  /** q 0..1 橫過髮流，t 0..1 沿髮流；o 額外層高 */
  const sweep = (q, t, o = 0) => { const C = colsAt(t), x = Math.min(1, q) * NQ, i = Math.max(0, Math.min(NQ - 1, Math.floor(x))), p = q < 0 ? C[0].clone().lerp(C[1], x) : cat(i ? C[i - 1] : C[0].clone().multiplyScalar(2).sub(C[1]), C[i], C[i + 1], i + 2 > NQ ? C[NQ].clone().multiplyScalar(2).sub(C[NQ - 1]) : C[i + 2], x - i), n = headN(p); return { p: p.addScaledVector(n, o), n }; };
  const swLock = (qa, qb, o, { t0 = 0, t1 = 1, nu = 7, nv = 32, ledge = 0, ...r } = {}) => { const a = fn(qa), b = fn(qb), O = fn(o); return lens((u, v) => { const t = lerp(t0, t1, v); return sweep(lerp(a(v), b(v), u), t, O(v) + ledge * (1 - smooth(0, 0.62, u)) * smooth(0.03, 0.36, v)); }, nu, nv, { ends: 0.5, nk: 0.36, ...r }); };
  const aoS = (lo = 0.12) => (u, v) => lerp(0.70, 1, smooth(0, 0.10, v)) * lerp(1, 0.60, smooth(0.84, 1, v)) * (1 - lo * smooth(0.35, 0, u));

  const olPart = (p) => 0.95 * smooth(0.003, 0.014, Math.abs(p[0]));
  // 底殼：整張曲面往內縮，保證任何縫隙看到的都是深色髮；下緣再向頭皮收口
  pair(flat(kit.grid((u, v) => sweep(u, v, -0.0045).p.toArray(), 8, 20, {}), 0.66), null, { mat: matIn, outline: false, lod: .2 });
  pair(flat(kit.grid((u, v) => { const a = sweep(0, v, -0.002).p, b = onHead(a, 0.0005); b.y += 0.012 * smooth(0.25, 0.5, v); return a.lerp(b, u).toArray(); }, 1, 24, {}), 0.52), null, { mat: matIn, outline: false });
  { const g = flat(kit.grid((u, v) => { const th = (u - 0.5) * 2 * Math.PI, y1 = lerp(1.6045, 1.50, smooth(0.10, 0.62, Math.abs(th) / Math.PI)), off = 0.0021, y = lerp(HC[1] + HR[1] + off - 1e-4, y1, Math.pow(v, 1.6)), k = y > HC[1] ? Math.sqrt(Math.max(1e-4, 1 - ((y - HC[1]) / (HR[1] + off)) ** 2)) : 1; return [Math.sin(th) * (HR[0] + off) * k, y, HC[2] + Math.cos(th) * (HR[2] + off) * k]; }, 24, 7, { closedU: true, flip: true }), 0.6); put(g, 'head', { mat: matIn, outline: false }); }

  // 主束：由下而上疊，上一束壓住下一束
  [[0.00, 0.195, 0.0008, 0.0046, 0, 42], [0.150, 0.350, 0.0010, 0.0042, 1, 38], [0.300, 0.500, 0.0012, 0.0042, 0, 34], [0.450, 0.660, 0.0013, 0.0040, 1, 30], [0.615, 0.840, 0.0014, 0.0038, 0, 28], [0.795, 1.000, 0.0015, 0.0036, 1, 24]].forEach(([a, b, o, puff, col, nv], i) => pair(swLock(a, b, o, { nu: 7, nv, nb: 1, ledge: i ? 0.0042 : 0, puff: (v) => puff * lerp(0.35, 1, smooth(0.02, 0.28, v)), under: 0.003, col, ao: (u, v) => aoS(i ? 0.05 : 0.16)(u, v) * (1 - (i < 5 ? 0.60 : 0) * smooth(0.56, 0.78, u) * smooth(0.10, 0.35, v)) }), null, { outlineScale: olPart, lod: .12 }));
  // 疊在上面的細束：走向略與主束交叉，尾端早收 → 梳理的層次
  await rest();
  const acc = (q0, q1, w, t0, t1, o = 0.0054, puff = 0.0036, col = 2) => pair(swLock((v) => lerp(q0, q1, v) - taper(w, 0.15, 0.45, 0.9)(v), (v) => lerp(q0, q1, v) + taper(w, 0.15, 0.45, 0.9)(v), (v) => o * smooth(0, 0.2, v) * (1 - 0.5 * smooth(0.7, 1, v)), { t0, t1, nu: 4, nv: 17, nb: 1, puff, under: 0.002, col, ends: 0.3, ao: aoRoot(0.8, 0.2, 0.1) }), null, { outlineScale: olPart, lod: .12 });
  acc(0.055, 0.080, 0.024, 0.02, 0.60, 0.0050); acc(0.225, 0.205, 0.024, 0.06, 0.80); acc(0.385, 0.365, 0.022, 0.04, 0.76); acc(0.545, 0.525, 0.024, 0.05, 0.84); acc(0.725, 0.700, 0.024, 0.10, 0.80);

  // ───────────────────────── 2. 後長髮 ─────────────────────────
  const TB = [[1.66, 0.040, -0.094, -0.060], [1.62, 0.066, -0.1085, -0.060], [1.57, 0.085, -0.1165, -0.042], [1.53, 0.090, -0.1200, -0.022], [1.49, 0.090, -0.1235, -0.023], [1.453, 0.092, -0.1290, -0.038], [1.376, 0.096, -0.1500, -0.078], [1.328, 0.098, -0.1650, -0.092], [1.216, 0.103, -0.1980, -0.112], [1.116, 0.107, -0.2160, -0.120], [1.04, 0.108, -0.2200, -0.122], [0.98, 0.106, -0.2180, -0.122], [0.90, 0.100, -0.2120, -0.120]];
  const cT = herm(TB);
  const ARC = 1.45, yRow = row((y) => cT.map((f) => f(y))), veil = (s, y, o = 0) => { const a = s * ARC, [X, zb, zf] = yRow(y), n = V(Math.sin(a) * (zf - zb), 0, -Math.cos(a) * X).normalize(); return { p: V(X * Math.sin(a), y, zf + (zb - zf) * Math.cos(a)).addScaledVector(n, o), n }; };
  const NC = 6, Y0 = 1.50, Y1 = 0.93, back = Array.from({ length: NC }, (_, i) => { const s = -0.92 + 1.84 * i / (NC - 1); return rig.chain(`hmoon_back${i}`, 'head', Array.from({ length: 7 }, (_, j) => veil(s, lerp(Y0, Y1 + 0.05 * Math.abs(s), j / 6)).p.toArray()), { like: 'hair_back0', lattice: 'hmoon_back', order: i, stiffness: 0.10, damping: 0.14, radius: 0.012, gravity: 1, wind: 1 }); });
  const tipBack = (p) => 0.80 * smooth(1.22, 0.95, p.y), bN = (p) => V(p.x / 0.13, 0.22, -0.75).normalize();
  const backSkin = (p) => { const [X, zb, zf] = yRow(p[1]), s = clamp((Math.atan2(p[0] / X, (zf - p[2]) / (zf - zb)) / ARC / 0.92 + 1) / 2) * (NC - 1), a = Math.min(NC - 2, Math.floor(s)), t = (Y0 - p[1]) / (Y0 - Y1); return mixW([['head', 1]], mixW(chainW(back[a], t), chainW(back[a + 1], t), s - a), smooth(1.505, 1.43, p[1])); };
  function backLock({ s0, s1 = s0, w, y0 = 1.655, y1, o = 0, hook = 0, lift = 0, puff = 0.010, nv = 26, nu = 6, col = 1, wave = 0, ao = aoRoot(0.6, 0.18, 0.26), m = mat, nk = 0.36, root = 0.75, peak = 0.62, pw = 0.8, o0 = -0.003, ...x }) {
    const W = taper(w, root, peak, pw), at = row((v) => ({ s: lerp(s0, s1, smooth(0, 0.8, v)) + wave * Math.sin(v * 6.5 + s0 * 5) * smooth(0.15, 0.6, v) + hook * smooth(0.66, 1, v) ** 1.5, w: W(v), y: lerp(y0, y1, v), o: lerp(o0, o, smooth(0, 0.3, v)) + lift * smooth(0.45, 1, v) ** 1.6 }));
    const g = lens((u, v) => { const q = at(v); return veil(q.s + (2 * u - 1) * q.w, q.y, q.o); }, nu, nv, { nb: 1, puff: (v) => puff * lerp(0.4, 1, smooth(0, 0.3, v)), under: puff * 0.35, col, tint: tipBack, proxy: bN, nk, ao, tipRes: 1.3 });
    put(g, backSkin, { mat: m, ...x });
  }
  // 耳後過渡束：自側髮下緣順勢落到耳後，併入長髮（側髮不會像帽緣一樣切齊）
  for (const [q, t0, w, o, y1, x1, z1] of [[0.055, 0.40, 0.0105, 0.0050, 1.16, 0.1030, -0.128], [0.120, 0.46, 0.0085, 0.0062, 1.24, 0.1015, -0.140], [0.020, 0.47, 0.0060, 0.0030, 1.33, 0.0985, -0.100]]) {
    const a = [0, 0.07, 0.14].map((d, i) => sweep(q, t0 + d, lerp(-0.004, o, i / 2)).p), l = a[2], P = [...a, V(lerp(l.x, 0.095, 0.4), 1.500, lerp(l.z, z1, 0.42)), V(0.0965, 1.430, lerp(l.z, z1, 0.62)), V(lerp(0.0965, x1, 0.6), lerp(1.43, y1, 0.5), lerp(l.z, z1, 0.86)), V(x1, y1, z1)];
    pair(lens(lockSurf(P, taper(w, 0.10, 0.42, 0.9), (v) => [1, 0.15 * (1 - v), lerp(0.05, -0.35, v)]), 4, 24, { puff: 0.0048, under: 0.002, col: 1, nk: 0.3, proxy: (p) => V(p.x / 0.09, 0.15, (p.z + 0.03) / 0.14).normalize(), ao: aoRoot(0.8, 0.15, 0.2) }), (p, i, uv, s) => backSkin([p[0] * s, p[1], p[2]])); }
  // 內層襯底
  backLock({ s0: 0, w: 1.00, y0: 1.64, y1: 1.13, o: -0.010, o0: -0.010, puff: 0.001, nu: 10, nv: 12, col: 3, m: matIn, ao: () => 0.62, root: 1, peak: 0.55, pw: 0.7, outline: false });
  for (const [s, y1, h] of [[-0.55, 1.03, -0.05], [-0.18, 0.99, -0.03], [0.20, 0.985, 0.03], [0.56, 1.04, 0.05]]) backLock({ s0: s, w: 0.26, y0: 1.50, y1, o: -0.013, o0: -0.013, hook: h, lift: -0.008, m: matIn, puff: 0.004, nu: 4, nv: 14, col: 3, ao: () => 0.70, root: 0.95, peak: 0.55 });
  // 直長髮：主束 → 表層細束 → 尾端細縷
  const LK = [ // s0, s1, w, y0, y1, o, hook, lift, wave, puff, nu, nv, col, root, peak
    [0.02, 0.02, 0.175, 1.655, 0.930, 0.006, 0.02, 0.000, 0.004, 0.0095, 7, 21, 0, 0.90, 0.80],
    [0.29, 0.27, 0.190, 1.655, 0.945, 0.004, -0.04, 0.003, 0.005, 0.0095, 7, 21, 1, 0.85, 0.78],
    [0.56, 0.54, 0.190, 1.650, 0.965, 0.0025, -0.07, -0.003, 0.006, 0.0095, 7, 21, 0, 0.85, 0.74],
    [0.82, 0.80, 0.175, 1.640, 1.000, 0.001, -0.10, 0.003, 0.006, 0.0085, 7, 21, 1, 0.85, 0.66],
    [0.15, 0.15, 0.100, 1.600, 0.955, 0.0125, 0.01, 0.002, 0.005, 0.0060, 4, 18, 1, 0.4, 0.66],
    [0.43, 0.41, 0.105, 1.580, 0.985, 0.0110, -0.02, 0.004, 0.005, 0.0060, 4, 18, 2, 0.4, 0.62],
    [0.70, 0.68, 0.090, 1.560, 1.040, 0.0090, -0.04, 0.005, 0.006, 0.0055, 4, 18, 1, 0.4, 0.6],
    [0.09, 0.08, 0.040, 1.400, 0.915, 0.0100, 0.02, 0.006, 0.008, 0.0045, 3, 16, 2, 0.3, 0.6],
    [0.36, 0.35, 0.042, 1.400, 0.930, 0.0085, 0.01, 0.007, 0.008, 0.0045, 3, 16, 2, 0.3, 0.6],
    [0.66, 0.64, 0.040, 1.400, 0.960, 0.0060, 0.00, 0.008, 0.008, 0.0040, 3, 16, 2, 0.3, 0.6]];
  await rest();
  for (const k of [1, -1]) LK.forEach(([s0, s1, w, y0, y1, o, hook, lift, wave, puff, nu, nv, col, root, peak], i) => { if (!i && k < 0) return; const j = k > 0 ? 0 : Math.sin(i * 2.7 + 0.6);
    backLock({ s0: s0 * k, s1: (s1 + 0.015 * j) * k, w: w * (1 - 0.06 * j), pw: i < 4 ? 0.75 : 1.0, y0, y1: y1 + 0.018 * j, o: o + (k < 0 ? 0.0006 : 0), hook: hook * k * (1 + 0.25 * j), lift: lift * (1 - 0.3 * j), wave: wave * k, puff, nu, nv, col, root, peak, o0: i < 4 ? -0.003 : i < 7 ? -0.009 : -0.006, outlineScale: i < 4 ? 0.9 : (p, _, uv) => 0.85 * smooth(0.06, 0.30, uv[1]) }); });

  // ───────────────────────── 3. 胸前長側髮 ─────────────────────────
  const side = {}, tipSide = (p) => 0.75 * smooth(1.36, 1.17, p[1] ?? p.y), bodyZ = (x, y, off) => { const h = anat.hitFront(x, y, off); return h ? h.p[2] : 0.05; };
  const SP = [[0.0800, 1.556, 0.028], [0.0835, 1.512, 0.022], [0.0815, 1.460, 0.027], [0.0775, 1.410, 0.040]].map((p) => V(...p)).concat([[0.0780, 1.362], [0.0795, 1.315], [0.0795, 1.268], [0.0780, 1.222], [0.0800, 1.172]].map(([x, y]) => V(x, y, bodyZ(x, y, 0.017))));
  { const c = curve(SP); for (const [s, n] of [[1, 'L'], [-1, 'R']]) side[n] = rig.chain(`hmoon_${n}_side`, 'head', Array.from({ length: 7 }, (_, i) => { const p = c(lerp(0.12, 1, i / 6)); return [p.x * s, p.y, p.z]; }), { like: 'hair_L_side', stiffness: 0.16, damping: 0.20, radius: 0.010, gravity: 1.5, wind: 0.25 });
    const y0 = c(0.12).y, y1 = SP[SP.length - 1].y, body = (y, s) => { const k = 0.57 * smooth(1.27, 1.37, y); return [['chest', 1 - k], [s > 0 ? 'L_shoulder' : 'R_shoulder', k]]; };
    side.skin = (p, i, uv, s) => mixW(mixW([['head', 1]], chainW(side[s > 0 ? 'L' : 'R'], (y0 - p[1]) / (y0 - y1)), smooth(1.527, 1.480, p[1])), body(p[1], s), 0.74 * smooth(1.50, 1.355, p[1])); }
  const outSide = (v) => [lerp(0.9, 0.35, smooth(0.1, 0.6, v)), 0.1, lerp(0.45, 1, smooth(0.1, 0.6, v))], px = (p) => V(p.x > 0 ? 0.55 : -0.55, 0.25, 0.8).normalize();
  const cS = curve(SP), sub = (k, f) => Array.from({ length: 10 }, (_, i) => { const t = i / 9, [dx, dz] = f(t); return cS(t * k).add(V(dx, 0, dz)); }), sideO = { nk: 0.3, proxy: px, tint: tipSide, tipRes: 1.3 };
  await rest();
  pair(lens(lockSurf(sub(1, () => [0, 0]), taper(0.0098, 0.7, 0.42, 1.0), outSide), 5, 26, { ...sideO, puff: 0.0056, under: 0.0025, col: 1, ao: aoRoot(0.6, 0.14) }), side.skin);
  pair(lens(lockSurf(sub(0.90, (t) => [0.0075 + 0.004 * t * t, -0.004 + 0.002 * t]), taper(0.0050, 0.7, 0.4, 1.2), outSide), 4, 22, { ...sideO, puff: 0.0036, under: 0.0015, col: 2, ao: aoRoot(0.55, 0.16, 0.2) }), side.skin);
  pair(lens(lockSurf(sub(0.84, (t) => [-0.003 - 0.010 * t * t, 0.002 + 0.003 * t]), taper(0.0032, 0.5, 0.5, 1.1), outSide), 3, 20, { ...sideO, puff: 0.0024, under: 0.001, col: 2, ao: aoRoot(0.6, 0.2, 0.1) }), side.skin);

  // ───────────────────────── 4. 鬢邊碎髮 ─────────────────────────
  const wisp = {}; for (const [s, n] of [[1, 'L'], [-1, 'R']]) wisp[n] = rig.chain(`hmoon_${n}_wisp`, 'head', [[0.069 * s, 1.560, 0.058], [0.0735 * s, 1.530, 0.053], [0.0715 * s, 1.500, 0.053]], { like: 'hair_L_cheek', stiffness: 0.3, damping: 0.2, radius: 0.004, gravity: 0.6, wind: 0.6 });
  const wSkin = (p, i, uv, s) => mixW([['head', 1]], chainW(wisp[s > 0 ? 'L' : 'R'], (1.560 - p[1]) / 0.060), smooth(1.565, 1.540, p[1]));
  const olRoot = { outlineScale: (p, _, uv) => smooth(0.08, 0.32, uv[1]) }; // 根部不描邊，才像從髮中長出來
  const wl = (pts, w, puff = 0.0022, nv = 20) => lens(lockSurf(pts.map(([x, y, o]) => onHead(V(...F(x, y, 0).slice(0, 3)), o)), taper(w, 0.04, 0.45, 0.85), (v) => [0.55, 0.1, 0.8]), 3, nv, { puff, under: 0.001, col: 2, ao: aoRoot(0.75, 0.25) });
  pair(wl([[0.036, 1.622, 0.012], [0.0465, 1.606, 0.016], [0.0575, 1.578, 0.018], [0.0655, 1.545, 0.015], [0.0685, 1.512, 0.011], [0.0665, 1.486, 0.008]], 0.0042, 0.0028), wSkin, olRoot);
  pair(wl([[0.050, 1.606, 0.012], [0.0600, 1.588, 0.016], [0.0690, 1.560, 0.017], [0.0745, 1.530, 0.014], [0.0755, 1.503, 0.011]], 0.0050, 0.0030), wSkin, olRoot);
  put(wl([[-0.026, 1.624, 0.012], [-0.036, 1.612, 0.017], [-0.0475, 1.588, 0.018], [-0.0560, 1.560, 0.015], [-0.0590, 1.536, 0.011]], 0.0026, 0.0018, 18), (p, i, uv) => wSkin([-p[0], p[1], p[2]], i, uv, -1), olRoot);

  // ───────────────────────── 4b. 髮際：漸層髮根＋細碎胎髮 ─────────────────────────
  const tAtX = (x) => { let a = 0, b = 0.42; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; sweep(0, m).p.x < x ? (a = m) : (b = m); } return a; };
  // 胎髮：先順著髮流滑出髮際，再一筆弧線垂下。[髮際上的 x, 順髮流滑行 mm, 尖端 x, y, 半寬 mm]；左右各自微調，不對稱
  const BABY = [[0.0025, 9, 0.0175, 1.5930, 0.40], [0.0060, 19, 0.0345, 1.5810, 0.65], [0.0150, 13, 0.0325, 1.5925, 0.40], [0.0185, 22, 0.0490, 1.5630, 0.85], [0.0290, 13, 0.0425, 1.5790, 0.50], [0.0330, 19, 0.0575, 1.5425, 0.90], [0.0430, 9, 0.0490, 1.5660, 0.50], [0.0490, 15, 0.0620, 1.5270, 0.80]];
  { const r = kit.rng(977); for (const s of [1, -1]) for (const [x, a, X, Y, w] of BABY) { const j = (k) => (r() - 0.5) * k, t = tAtX(Math.max(0.001, x + j(0.004))), e = sweep(0, t).p, d = sweep(0, t + 0.02).p.sub(e).normalize().multiplyScalar(a * 0.001 * (1 + j(0.5))), tx = X + j(0.006), ty = Y + j(0.008);
    const pts = [sweep(lerp(0.012, 0.045, smooth(0.006, 0.024, x)), Math.max(0.004, t - 0.05), 0.0014).p, sweep(0.012, t, 0.0020).p, ...[0.34, 0.67, 1].map((k) => { const q = 2 * k * (1 - k), o = (1 - k) ** 2; return S(o * e.x + q * (e.x + d.x) + k * k * tx, o * e.y + q * (e.y + d.y) + k * k * ty, lerp(0.0024, 0.0009, k)); })];
    const g = lens(lockSurf(pts, taper(w * 0.001 * (1 + j(0.3)), 0.35, 0.40, 0.9), (v) => faceN(lerp(e.x, tx, v), 1.58).toArray()), 2, 9, { puff: 0.0008, under: 0.0004, nb: 1, nk: 0.8, col: 2, ao: () => 0.92 });
    put(s > 0 ? g : kit.mirrorX(g), (p, i, uv) => wSkin([Math.abs(p[0]), p[1], p[2]], i, uv, s), { outlineScale: (p, _, uv) => 0.40 * smooth(0.22, 0.45, uv[1]) }); } }
  put(flat(kit.grid((u, v) => S(lerp(-0.0025, 0.0025, u), lerp(1.5990, 1.6080, v), 0.0012).toArray(), 2, 2, {}), 0.6), 'head', { mat: matIn, outline: false }); // 分線起點：補住左右兩半之間露出的額頭
  // 漸層髮根：貼著額頭的一條半透明窄帶，上濃下淡、由一根根斜向細絲組成 → 髮與膚之間沒有硬邊
  const fade = canvasTex(1024, 128, (x, w, h) => { const r = kit.rng(41); x.clearRect(0, 0, w, h);
    const g = x.createLinearGradient(0, 0, 0, h); [[0, .80], [.30, .62], [.48, .30], [.72, .10], [1, 0]].forEach(([k, a]) => g.addColorStop(k, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 230; i++) { const u = (i + r()) / 230 * w, L = h * (.42 + .52 * r() ** 1.5), d = 26 + 60 * r(), b = 1.6 + 1.6 * r(); x.fillStyle = `rgba(255,255,255,${.35 + .45 * r()})`; x.beginPath(); x.moveTo(u - b, 0); x.quadraticCurveTo(u + d * .25, L * .6, u + d, L); x.quadraticCurveTo(u + d * .25 + b, L * .55, u + b, 0); x.fill(); } });
  const matF = toon({ name: 'hmoon_fade', kind: 'hair', tint: 'hair', spec: '#000000', rim: 0, lineW: 0, map: fade, transparent: true, depthWrite: false, polygonOffset: -2, color: PAL.hair, recv: 0, ...TONE, hook: { shade: '{ base *= vec3(.80,.81,.84); lit = 1.; }' } });
  { const H = 0.0125, TE = 0.40, at = row((u) => { const a = sweep(0, TE * u).p, b = sweep(0, TE * u + 0.01).p, d = b.clone().sub(a); d.z = 0; d.normalize(); return [a, V(d.y, -d.x, 0).lerp(V(0, -1, 0), smooth(0.014, 0.002, a.x)).normalize()]; });
    const g = kit.grid((u, v) => { const [a, d] = at(u), k = lerp(-0.004, H * lerp(1, 0.75, u), v), x = u < 1e-6 ? 0 : Math.max(0, a.x + d.x * k); return S(x, a.y + d.y * k, 0.0006).toArray(); }, 26, 3, { flip: true });
    { const U = g.attributes.uv, n = U.count; for (let i = 0; i < n; i++) U.setXY(i, 0.02 + 0.80 * U.getX(i), 1 - U.getY(i)); }
    for (const s of [1, -1]) { const m = s > 0 ? g.clone() : kit.mirrorX(g); if (s < 0) { const U = m.attributes.uv; for (let i = 0; i < U.count; i++) U.setX(i, U.getX(i) + 0.17); } rig.add(m, matF, { skin: 'head', outline: false, cast: false }); } }

  // ───────────────────────── 5. 盤髻：三股扭繩繞兩圈 ─────────────────────────
  const TURN = 2.12, bunN = (p) => p.clone().sub(BC).normalize(), spiral = curve(Array.from({ length: 34 }, (_, i) => { const t = i / 33, a = -Math.PI * 0.62 + t * TURN * 2 * Math.PI, k = smooth(0.42, 0.70, t); return bunAt(lerp(0.0395, 0.0165, k) * (1 - 0.35 * smooth(0.90, 1, t)), a, lerp(-0.012, 0.0195, smooth(0.40, 0.66, t)) - 0.008 * smooth(0.92, 1, t)); }));
  const RR = (t) => lerp(0.0215, 0.0165, smooth(0.42, 0.7, t)) * lerp(0.7, 1, smooth(0, 0.08, t)) * lerp(0.35, 1, smooth(1, 0.88, t));
  await rest();
  { const fr = row((t) => { const p = spiral(t), Tt = spiral.tangent(t), o = p.clone().sub(BC); o.addScaledVector(Tt, -o.dot(Tt)); const up = AX.clone().addScaledVector(Tt, -AX.dot(Tt)).normalize(), sd = Tt.clone().cross(up).normalize(); return { p, up, sd }; });
    for (let s = 0; s < 3; s++) { const ang = (t) => s * 2.0944 + t * 2 * Math.PI * 2.7 + 0.5, dir = (t) => { const { up, sd } = fr(t), a = ang(t); return up.clone().multiplyScalar(Math.sin(a)).addScaledVector(sd, Math.cos(a)); };
      const pts = Array.from({ length: 64 }, (_, i) => { const t = i / 63; return fr(t).p.clone().addScaledVector(dir(t), RR(t) * 0.50); }), g = kit.tube(curve(pts), (t) => [RR(t) * 0.70, RR(t) * 0.58], { segs: 100, radial: 9, up: (t) => dir(t).toArray(), cap: false });
      const U = g.attributes.uv, P = g.attributes.position, N = g.attributes.normal, n = P.count, sh = new Float32Array(n), q = V(), m = V(); for (let i = 0; i < n; i++) { const a = U.getX(i), si = Math.sin(a * 2 * Math.PI); sh[i] = lerp(0.22, 1, smooth(0.05, 0.80, si)); q.fromBufferAttribute(P, i); const low = q.clone().sub(BC).dot(AX); sh[i] *= lerp(0.72, 1, smooth(-0.034, -0.012, low)); m.fromBufferAttribute(N, i).lerp(bunN(q), 0.30 * smooth(0, 0.5, si)).normalize(); N.setXYZ(i, m.x, m.y, m.z); U.setXY(i, (1 + 0.03 + 0.94 * (a < 0.5 ? 2 * a : 2 - 2 * a)) / 4, (U.getY(i) * 3) % 1); }
      g.setAttribute('sh', new GX.BufferAttribute(sh, 1)); put(g); } }
  { const g = kit.lathe([[0.030, -0.036], [0.042, -0.030], [0.043, -0.018], [0.030, 0.004], [0.016, 0.013], [0.0001, 0.015]], [0, 0, 0], 20); g.applyMatrix4(new GX.Matrix4().makeBasis(V(1, 0, 0), AX, E2)).translate(BC.x, BC.y, BC.z); g.computeVertexNormals(); put(flat(g, 0.5), 'head', { mat: matIn, outline: false }); } // 髻芯

  // ───────────────────────── 6. 銀月簪 ─────────────────────────
  await rest();
  { const S = [], add = (g) => S.push(g), PX0 = -0.080, PX1 = 0.124, pinAt = (x) => { const g = 0.019 + 0.0455 * Math.exp(-((x / 0.036) ** 2)); return V(x, 0, 0).add(BC).addScaledVector(E2, g).addScaledVector(AX, -0.0125); };
    add(kit.tube(Array.from({ length: 21 }, (_, i) => pinAt(lerp(PX0, PX1, i / 20))), (t) => lerp(0.0021, 0.00125, smooth(0.6, 1, t)), { segs: 32, radial: 6 }));
    { const e = pinAt(PX1); add(kit.bead([e.x, e.y, e.z], 0.0024, 10)); }
    // 弦月：外圓 R、內圓 r2 偏心；local XY 朝 +Z
    const R = 0.0265, r2 = 0.0205, d = 0.0105, be = 0.42, dc = [Math.cos(be) * d, Math.sin(be) * d], gam = Math.acos((R * R + d * d - r2 * r2) / (2 * R * d)), rho = (a) => { const c = Math.cos(a - be) * d; return c + Math.sqrt(Math.max(0, c * c - d * d + r2 * r2)); }, a0 = be + gam, a1 = be - gam + 2 * Math.PI, pol = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
    const n = 32, out = Array.from({ length: n + 1 }, (_, i) => pol(lerp(a0, a1, i / n), R)), inn = Array.from({ length: n - 1 }, (_, i) => pol(lerp(a1, a0, (i + 1) / n), rho(lerp(a1, a0, (i + 1) / n))));
    const sh = new GX.Shape([...out, ...inn].map((p) => new GX.Vector2(...p))), H = 7, m = 0.0016, G = [];
    for (let i = 0; i < H; i++) { const ca = lerp(a0, a1, 0.5) + (i - (H - 1) / 2) * 0.385, w = 0.150, pts = []; for (let j = 0; j < 14; j++) { const f = j / 14 * 2 * Math.PI, a = ca + Math.cos(f) * w + 0.10 * Math.sin(f), lo = rho(a) + m, hi = R - m, mid = (lo + hi) / 2, hh = Math.max(0.0002, (hi - lo) / 2); pts.push(pol(a, mid + Math.sin(f) * hh * 0.96)); } G.push(pts); const h = new GX.Path(pts.reverse().map((p) => new GX.Vector2(...p))); if (R - rho(ca) > 0.0045) sh.holes.push(h); }
    const moon = [kit.plate(sh, 0.0026, 0.0006, { bevelSegments: 1, curveSegments: 1 }), kit.tube(out.map((p) => [...p, 0]), (t) => 0.0017 * Math.pow(Math.max(0.03, Math.sin(Math.PI * t)), 0.4), { segs: 36, radial: 6, up: [0, 0, 1] }), kit.tube(inn.map((p) => [...p, 0]), (t) => 0.0013 * Math.pow(Math.max(0.03, Math.sin(Math.PI * t)), 0.4), { segs: 32, radial: 6, up: [0, 0, 1] })];
    const st = pinAt(PX0), tail = pol(a1, R), yaw = -0.38, c = Math.cos(yaw), s = Math.sin(yaw), tp = V(tail[0] * c, tail[1], -tail[0] * s), o = st.clone().add(V(-0.004, 0.001, 0)).sub(tp);
    for (const g of moon) add(kit.xf(g, { r: [0, yaw, 0], p: o.toArray() }));
    { const dT = V(-Math.sin(a1), Math.cos(a1), 0).applyAxisAngle(V(0, 1, 0), yaw), a = o.clone().add(tp); add(kit.tube([a.clone().addScaledVector(dT, -0.006).add(V(-0.0005, 0, 0)), a, st, pinAt(PX0 + 0.012)], (t) => lerp(0.0012, 0.0021, smooth(0, 0.6, t)), { segs: 14, radial: 6 })); }
    { const b = pinAt(PX0 + 0.010), g = kit.bead([0, 0, 0], 0.0036, 12); g.scale(0.7, 1, 1); g.translate(b.x, b.y, b.z); add(g); }
    for (const g of S) rig.add(g, silver, { skin: 'head', outlineScale: 0.8 }); }

  return { bun: { c: BC.toArray(), r: [0.061, 0.049, 0.049] }, chains: ['hmoon_L_side', 'hmoon_R_side', ...back.map((c) => c.name)] };
}
