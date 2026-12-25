// 頭髮工具：給有體格（form）的人用。頭形取自 ctx.anat.headSDF，髮際取自臉型規格，所以同一款髮型可給青年、成年與之後的體格。
// 作法與漣月的 hair_tail／hair_moon 同一套：每束頭髮是一片封閉的透鏡曲面；髮絲線稿放在資料貼圖（深髮畫亮絲、淺髮畫暗絲），天使環在著色器裡畫。
// 座標：全部在「頭部座標」（眼高 1.5250，臉朝 +Z，+X＝角色左）；put()／chain() 送進骨架前才加上 form.headDy。
// 注意：換髮時新舊兩款會短暫同時存在，骨鏈名稱必須帶款名（makeHair 的 id），手感用 like 指定。
export async function makeHair(ctx, { id, pole = [0, 0.87, -0.49], ring = 0.335, backRing = [1.44, 1.22], tip = 0.8, shine = null, swirl = 1 } = {}) {
  const { GX, rig, kit, anat, toon, canvasTex, chainW, mixW, PAL, form, rest } = ctx, { lerp, clamp, smooth, ease, curve } = kit, PI = Math.PI, DY = form.headDy, V = (x = 0, y = 0, z = 0) => new GX.Vector3(x, y, z), fn = (f) => (typeof f === 'function' ? f : () => f);
  const row = (f) => { let v0 = -1, r; return (v) => (v === v0 ? r : ((v0 = v), (r = f(v)))); };

  /* ───────── 頭形：先把距離場取樣成兩張表（上半球依方向、下半依高度），之後查表 ───────── */
  const H = form.anat.HEAD, HC = [0, H.c[1] - DY, H.c[2]], HR = H.r, LOW = 0.160, f = (p) => anat.headSDF([p[0], p[1] + DY, p[2]]), neck = (p) => anat.neckSDF([p[0], p[1] + DY, p[2]]), smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const march = (o, d, g) => { let t = 0; for (let i = 0; i < 60 && t < 0.29; i++) { const s = g([o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]); if (s < 1e-4) break; t += Math.max(s * 0.8, 4e-4); } return 0.30 - t; };
  const NA = 32, NE = 14, NY = 22, up = [], low = [], sweepZ = (p) => smin(f(p), neck(p), 0.045);
  for (let e = 0; e <= NE; e++) { const r = up[e] = new Float64Array(NA + 1), c = Math.cos(e / NE * PI / 2), s = Math.sin(e / NE * PI / 2); for (let a = 0; a <= NA; a++) { const d = [Math.sin(a / NA * PI) * c, s, Math.cos(a / NA * PI) * c]; r[a] = march(HC.map((v, i) => v + d[i] * 0.30), d.map((v) => -v), f); } }
  await rest();
  for (let j = 0; j <= NY; j++) { const y = HC[1] - LOW * j / NY, r = low[j] = new Float64Array(NA + 1); for (let a = 0; a <= NA; a++) { const d = [Math.sin(a / NA * PI), 0, Math.cos(a / NA * PI)]; r[a] = march([d[0] * 0.30, y, HC[2] + d[2] * 0.30], [-d[0], 0, -d[2]], sweepZ); } }
  const bil = (T, i, j, ni, nj) => { i = clamp(i, 0, ni); j = clamp(j, 0, nj); const a = Math.min(ni - 1, i | 0), b = Math.min(nj - 1, j | 0), s = i - a, t = j - b; return (T[a][b] * (1 - s) + T[a + 1][b] * s) * (1 - t) + (T[a][b + 1] * (1 - s) + T[a + 1][b + 1] * s) * t; };
  const headN = (p) => V(p.x / HR[0] ** 2, Math.max(0, p.y - HC[1]) / HR[1] ** 2, (p.z - HC[2]) / HR[2] ** 2).normalize();
  /** 單位方向 d → 髮面點與法線，off 離頭皮。下半部改為「同高度水平量」，順著後腦與頸窩收窄 */
  const skull = (d, off) => {
    const h = Math.hypot(d.x, d.z) || 1e-6, az = Math.atan2(Math.abs(d.x), d.z) / PI * NA;
    if (d.y >= 0) { const r = bil(up, Math.atan2(d.y, h) / (PI / 2) * NE, az, NE, NA), n = V(d.x / HR[0], d.y / HR[1], d.z / HR[2]).normalize(); return { p: V(HC[0] + d.x * r, HC[1] + d.y * r, HC[2] + d.z * r).addScaledVector(n, off), n }; }
    const j = -d.y * NY, r = bil(low, j, az, NY, NA), sl = (bil(low, j + 0.6, az, NY, NA) - bil(low, j - 0.6, az, NY, NA)) / (1.2 * LOW / NY), n = V(d.x / h, clamp(-sl, -0.9, 0.9) * -0.6, d.z / h).normalize(); n.y = sl > 0 ? Math.abs(n.y) : -Math.abs(n.y); return { p: V(d.x / h * (r + off), HC[1] + d.y * LOW, HC[2] + d.z / h * (r + off)), n };
  };
  /** 正面 (x,y)→ 頭面上離開 o 的點；K 為背面，S 貼真正的額頭 */
  const F = (x, y, o) => { const s = [x, y]; let d = V(s[0], y - HC[1], 0.09); if (d.y < 0) { const j = -(y - HC[1]) / LOW, k = Math.min(0.9999, j); let a = Math.asin(clamp(x / 0.08, -0.98, 0.98)); for (let i = 0; i < 5; i++) { const r = bil(low, k * NY, Math.abs(a) / PI * NA, NY, NA) + o; a = Math.asin(clamp(x / r, -0.985, 0.985)); } const r = bil(low, k * NY, Math.abs(a) / PI * NA, NY, NA) + o; return V(x, y, HC[2] + Math.cos(a) * r); } let z = 0.06; for (let i = 0; i < 14; i++) { d.set(x, y - HC[1], z).normalize(); const p = skull(d, o).p, m = Math.hypot(x, y - HC[1], z), R = p.distanceTo(V(...HC)); const w = R * R - x * x - (y - HC[1]) ** 2; z = lerp(z, Math.sqrt(Math.max(1e-6, w)), 0.8); void m; } return V(x, y, HC[2] + z); };
  const FC = form.face.F, faceN = (x, y) => { const e = 0.001; return V(FC.faceZ(x - e, y) - FC.faceZ(x + e, y), FC.faceZ(x, y - e) - FC.faceZ(x, y + e), 2 * e).normalize(); }, S = (x, y, o) => V(x, y, FC.faceZ(x, y)).addScaledVector(faceN(x, y), o);

  /* ───────── 以束髮點為極點的座標：φ=0 朝額頭、±π/2 朝左右、π 朝後頸；s 測地角 ───────── */
  const P0 = V(...pole).normalize(), E1 = V(0, -P0.z, P0.y).normalize(), E2 = V(1, 0, 0);
  const dirAt = (a, s) => P0.clone().multiplyScalar(Math.cos(s)).addScaledVector(E1, Math.cos(a) * Math.sin(s)).addScaledVector(E2, Math.sin(a) * Math.sin(s)), at = (a, s, o) => skull(dirAt(a, s), o).p;
  const HL = form.face.spec.hairline, K0 = HL.up, T0 = HL.temple * 0.5, edge = ease([[0, 1.6125 + K0], [0.07, 1.6145 + K0], [0.16, 1.6070 + K0 + T0], [0.23, 1.5970 + T0], [0.29, 1.5830], [0.36, 1.5640], [0.42, 1.5440], [0.475, 1.5230], [0.52, 1.5230], [0.575, 1.5230], [0.615, 1.4960], [0.67, 1.4760], [0.80, 1.4660], [1, 1.4700]]); // |水平方位|/π → 髮際高度
  const tab = Array.from({ length: 91 }, (_, i) => { const a = i / 90 * PI; let s = 0.35; for (; s < 2.95; s += 0.01) { const p = skull(dirAt(a, s), 0).p; if (p.y < edge(Math.atan2(Math.abs(p.x), p.z - HC[2]) / PI)) break; } return s; });
  const sH = (a) => { a = Math.abs(((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI) / PI * 90; const i = Math.min(89, Math.floor(a)); return lerp(tab[i], tab[i + 1], a - i); };
  await rest();

  /* ───────── 透鏡髮束 ───────── */
  const cH = new GX.Color(PAL.hair), cT = new GX.Color(PAL.hairTip), rT = [cT.r / cH.r, cT.g / cH.g, cT.b / cH.b];
  /** surf(u,v)→{p,n,t?}。col：髮絲線稿第幾欄（0 寬束 1 中束 2 細束 3 密絲） */
  let lockN = 0; // 每束一個編號，放在 uv.x 的整數部分（貼圖橫向重複，所以不影響取樣）：著色器據此讓每束的亮帶、光澤錯開
  function lens(surf, nu, nv, { puff = 0.006, under = 0.002, col = 0, ao = () => 1, tint = null, proxy = headN, nk = 0.45, round = 0.62, tipRes = 1, ends = 0, nb = 1, early = 0 } = {}) {
    const vAt = (j) => { const t = j / nv; return early ? lerp(t, t * t, early) : ends ? t - ends * Math.sin(2 * PI * t) / (2 * PI) : 1 - Math.pow(1 - t, tipRes); };
    const id0 = ++lockN, pf = fn(puff), ud = fn(under), m = nu + nb, W = m + 1, pos = [], lo = [], base = [], uv = [], info = [], idx = [], ct = [];
    const mids = Array.from({ length: nv + 1 }, (_, j) => surf(0, vAt(j)).p.distanceTo(surf(1, vAt(j)).p)), wm = Math.max(...mids);
    for (let j = 0; j <= nv; j++) { const v = vAt(j), tw = Math.pow(clamp(mids[j] / wm), 0.75) * Math.sqrt(clamp(Math.min(v, 1 - v) / 0.05 + 1e-4)); for (let i = 0; i <= m; i++) {
      const top = i <= nu, x = top ? i / nu : (m - i) / nb, u = lerp(x, 0.5 - 0.5 * Math.cos(PI * x), 0.7), w = Math.pow(Math.max(0, 1 - (2 * u - 1) ** 2), round), s = surf(u, v), l = s.p.clone().addScaledVector(s.n, -ud(v, u) * w * tw);
      pos.push(top ? s.p.clone().addScaledVector(s.n, pf(v, u) * w * tw) : l); lo.push(l); base.push(s.n); uv.push(id0 + (col + 0.02 + u * 0.96) / 4, v); info.push([u, v, top]); ct.push(s.t ?? v); } }
    const q = (i, j, P = pos) => P[clamp(j, 0, nv) * W + ((i % m) + m) % m], N = [], T = [], sh = [], cl = [], PP = [], n = V(), t = V(), a = V();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= m; i++) {
      const k = j * W + i, [u, v, top] = info[k], e = i % m; a.copy(q(i + 1, j, e === nu ? lo : pos)); a.sub(q(i - 1, j, e === 0 ? lo : pos)); if (e === 0) a.copy(q(1, j)).sub(q(1, j, lo)); else if (e === nu) a.copy(q(nu - 1, j, lo)).sub(q(nu - 1, j));
      t.copy(q(i, j + 1)).sub(q(i, j - 1)); n.crossVectors(a, t);
      if (n.lengthSq() < 1e-16) n.copy(base[k]).multiplyScalar(top ? 1 : -1); n.normalize(); if (n.dot(base[k]) * (top ? 1 : -1) < 0 && Math.abs(2 * u - 1) < 0.9) n.negate();
      if (top && nk) n.lerp(proxy(pos[k], u, v), lerp(nk, Math.max(nk, 0.8), Math.abs(2 * u - 1) ** 5)).normalize();
      t.normalize(); N.push(n.x, n.y, n.z); T.push(t.x, t.y, t.z); PP.push(pos[k].x, pos[k].y, pos[k].z); sh.push(ao(u, v, top) * (top ? 1 : 0.62)); const g = tint ? tint(pos[k], ct[k]) : 0; cl.push(lerp(1, rT[0], g), lerp(1, rT[1], g), lerp(1, rT[2], g)); /* 深淺只能在換色之後乘（著色器裡）：頂點色一變暗變亮，換色會誤認成髮尾的灰白 */
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < m; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c); }
    const c = surf(0.5, 0.5), e = surf(0.55, 0.5).p.clone().sub(surf(0.45, 0.5).p).cross(surf(0.5, 0.52).p.clone().sub(surf(0.5, 0.48).p)); if (e.dot(c.n) < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
    const g = new GX.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new GX.Float32BufferAttribute(a, s)); A('position', PP, 3); A('normal', N, 3); A('uv', uv, 2); A('aTan', T, 3); A('color', cl, 3); A('sh', sh, 1); A('ct', ct, 1); g.setIndex(idx); return g;
  }
  /** 中心線＋半寬＋朝外方向 → 髮面 */
  function lockSurf(path, width, out) { const c = curve(path), w = fn(width), o = fn(out), r = row((v) => { const T = c.tangent(v), p = c(v), q = o(v, p), n = q.isVector3 ? q.clone() : V(...q), s = n.clone().cross(T).normalize(); return { p, s, n: n.copy(T).cross(s).normalize(), w: w(v) }; }); return (u, v) => { const { p, s, n, w } = r(v); return { p: p.clone().addScaledVector(s, (2 * u - 1) * w), n }; }; }
  const taper = (w, root = 0.6, peak = 0.35, pw = 0.8) => (v) => w * (v < peak ? lerp(root, 1, smooth(0, peak, v)) : Math.pow(Math.max(0, 1 - ((v - peak) / (1 - peak)) ** 2), pw));
  const aoRoot = (a = 0.75, e = 0.25, ed = 0.12) => (u, v) => lerp(a, 1, smooth(0, e, v)) * (1 - ed * Math.pow(Math.abs(2 * u - 1), 4));

  /* ───────── 髮絲資料貼圖：R 暗線、G 亮絲、B 束緣亮邊 ───────── */
  const str = canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; const r = kit.rng(5209), cw = w / 4;
    const line = (c, u0, u1, v0, v1, lw, rgb, bow = 0) => { const n = 30, L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, u = lerp(u0, u1, t) + bow * Math.sin(PI * t), y = h * (1 - lerp(v0, v1, t)), q = lw * Math.sin(PI * Math.pow(t, 0.7)); L.push([(c + u) * cw - q, y]); R.push([(c + u) * cw + q, y]); } x.fillStyle = rgb; x.beginPath(); [...L, ...R.reverse()].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.fill(); };
    const D = (a) => `rgba(255,0,0,${a})`, G = (a) => `rgba(0,255,0,${a})`;
    for (const [c, u0, u1, v0, v1, lw, a, b] of [[0, .18, .24, .04, .92, 1.6, .8, .02], [0, .37, .39, .30, 1, 1.2, .55, 0], [0, .58, .54, .02, .74, 1.5, .8, -.03], [0, .80, .74, .30, 1, 1.4, .7, .02], [0, .68, .66, .5, .95, .9, .4, 0], [1, .30, .39, .05, .86, 1.9, .75, .03], [1, .70, .61, .30, .98, 1.8, .7, -.02], [2, .46, .5, .12, .85, 1.6, .5, .02]]) line(c, u0, u1, v0, v1, lw, D(a), b);
    for (let i = 0; i < 15; i++) { const u = (i + .5 + (r() - .5) * .6) / 15; line(3, u, u + (r() - .5) * .04, r() * .4, .6 + r() * .4, 1 + r(), D(.4 + r() * .4)); }
    for (let c = 0; c < 4; c++) { const n = [16, 11, 6, 12][c]; for (let i = 0; i < n; i++) { const u = clamp((i + .5 + (r() - .5) * .9) / n, .06, .94), a = r() * .55; line(c, u, u + (r() - .5) * .03, a, a + .35 + r() * .5, .6 + r() * [1.6, 1.9, 2.2, 1.2][c], G(.25 + r() * .75), (r() - .5) * .03); } }
    for (let c = 0; c < 4; c++) { const u = .90, g = x.createLinearGradient((c + u - .09) * cw, 0, (c + u + .08) * cw, 0); g.addColorStop(0, 'rgba(0,0,255,0)'); g.addColorStop(.55, 'rgba(0,0,255,1)'); g.addColorStop(1, 'rgba(0,0,255,0)'); x.fillStyle = g; x.fillRect((c + u - .09) * cw, 0, .17 * cw, h); }
  }, { srgb: false, repeat: true });

  /* ───────── 材質：天使環是以束髮點為極點的一圈鋸齒光帶，永遠橫切髮流；背後長髮另有兩道 ───────── */
  const PS = V(...(shine || pole)).normalize(), u3 = (v) => ({ value: V(...v) }), uni = { uStr: { value: str }, uHc: u3([HC[0], HC[1] + DY, HC[2]]), uHr: u3([HR[0] + 0.022, HR[1] + 0.020, HR[2] + 0.018]), uPole: { value: PS }, uFwd: { value: V(0, -PS.z, PS.y) }, uRing: { value: new GX.Vector4(ring, backRing[0] + DY, backRing[1] + DY, 0) } };
  const hook = { uniforms: uni, fpars: /* glsl */`
    uniform sampler2D uStr; uniform vec3 uHc, uHr, uPole, uFwd; uniform vec4 uRing;
    float saw(float x){ return abs(fract(x)-.5)*2.; }
    float teeth(float a){ return saw(a)*.46 + saw(a*2.37+.31)*.32 + saw(a*5.1+.7)*.22; }
    float strip(float d, float up, float dn){ float w = max(fwidth(d),1e-5)+.0035; return smoothstep(-dn-w,-dn+w,d) * (1.-smoothstep(up-w,up+w,d)); }`, shade: /* glsl */`{
    vec3 st = texture2D(uStr, vUv).rgb; float mx = max(base.r, max(base.g, base.b)), lum = dot(base, vec3(.3,.59,.11)), dk = 1.-smoothstep(.10,.55,lum); vec3 hue = mix(vec3(1.), base/max(mx,.02), .55);
    float rn = fract(sin(floor(vUv.x)*12.9898)*43758.5453), lu = fract(vUv.x*4.), ed = abs(lu*2.-1.), isL = step(1., vUv.x); // rn：這一束的亂數；lu：束內橫向 0..1；isL：真的髮束（不是底殼與繩髻）
    base *= mix(vec3(.840,.862,.900),vec3(1.),dk) * (1. - st.r*mix(.50,.55,dk));
    base *= mix(vec3(1.), mix(vec3(.62,.63,.68), vec3(1.10,1.10,1.12), smoothstep(1.,.35,ed)), isL*mix(.35,.85,dk)); // 束緣壓暗、束心提亮：每束都像一條圓的髮流
    base *= mix(1., mix(mix(.92,.80,dk), mix(1.06,1.26,dk), fract(rn*7.31)) * mix(.84,1.10,vUv.y), isL); // 每束深淺不同，髮根沉、髮尾亮
    float nv = max(dot(N,V),0.), r1 = 0., r2 = 0.; vec3 h0 = (vO - uHc)/uHr; float hl0 = length(h0), ph = (rn-.5)*isL;
    if (hl0 < 1.16 && vO.y > uHc.y - .045) {
      vec3 hd = h0/hl0; float cs = dot(hd, uPole), az = atan(hd.x, dot(hd, uFwd)), q = az*4.4, d = cs - uRing.x - V.y*.10 - ph*.045, aa = abs(az), k = (1.-.45*smoothstep(1.7,2.5,aa))*smoothstep(-.045,-.010,vO.y-uHc.y);
      r2 = k * exp(-pow((d+.030+.030*sin(az*23.)*(1.-smoothstep(.6,1.6,fwidth(az*23.))))/.115, 2.)); r1 = mix(1., .60*mix(1.,smoothstep(1.,.35,ed)*(.55+.9*fract(rn*3.7)),isL), dk) * k * strip(d, (.008 + .022*teeth(q+.4))*k, (.010 + .048*teeth(q))*k);
    } else if (vO.z < -.05) { float t1 = teeth(vO.x*52.), t2 = teeth(vO.x*47.+.6), y1 = vO.y - 7.*vO.x*vO.x - ph*.075, k = (1.-smoothstep(.090,.150,abs(vO.x)))*(1.-smoothstep(-.080,-.045,vO.y-uHc.y))*smoothstep(-.055,-.095,vO.z)*smoothstep(1.,.45,ed);
      r2 = .9*k*exp(-pow((y1-uRing.y+.02)/.055,2.)) + .6*k*exp(-pow((y1-uRing.z+.02)/.07,2.));
      r1 = mix(.75,.42,dk)*k*strip(y1 - uRing.y, .003+.012*teeth(vO.x*52.+.3), .003+.030*t1*t1) + mix(.34,.22,dk)*k*strip(y1 - uRing.z, .030*t2 - .010, .052*t2*t2 - .006); }
    float a1 = smoothstep(.60,.80,ao);
    extra += hue * r1 * mix(vec3(.150,.153,.155), vec3(.165), dk) * smoothstep(.18,.45,nv) * mix(.40,1.,lit) * a1;
    extra += hue * dk * a1 * smoothstep(.10,.5,nv) * (st.g*.056*(.55+.45*lit) + st.b*.030*(.5+.5*lit));
    // 背光面也有天光：依視線方向給一層圓度，後腦與披髮不會黏成一片黑
    float wf = dot(N, normalize(V+vec3(0.,.55,0.))); extra += dk*(1.-.85*lit)*base*uHairShade*(.16 + 1.35*smoothstep(.35,.98,wf))*smoothstep(.35,.9,ao);
    // 深色髮：順著髮束的一層寬而柔的光；每束中央再一道細長的亮絲，起訖各束不同
    float bh = pow(max(dot(N, normalize(L+V)), 0.), 7.), ln = isL*exp(-pow((lu-.36-.24*rn)/.13,2.))*smoothstep(.10,.34,vUv.y)*(1.-smoothstep(.50+.30*rn,.98,vUv.y)); vec3 hc = mix(vec3(1.), hue, .62);
    extra += dk * hc * a1 * (vec3(.062,.074,.104)*r2*mix(.45,1.,lit) + vec3(.030,.037,.054)*bh*mix(.4,1.,lit) + vec3(.040,.047,.064)*ln*mix(.42,1.,lit)*smoothstep(.15,.6,nv));
    // 輪廓光用髮色本身，不用灰白：深髮邊緣才不會浮出一塊塊灰斑
    extra += uRim * (mix(vec3(.10), vec3(0.), dk) + dk*(hue*.030 + base*.55)) * smoothstep(.62,.92,1.-nv) * smoothstep(-.35,.45, dot(N, normalize(L*vec3(1.,.5,-.4)+vec3(0.,.3,0.))));
  }` };
  const TONE = { shade: '#d3d6dc', shade2: '#b3b9c5', band: '#f6f7fa' };
  const mat = toon({ name: `${id}_hair`, kind: 'hair', tint: 'hair', spec: '#000000', hook, color: PAL.hair, recv: 0, rim: 0, side: GX.DoubleSide, ...TONE });
  const matIn = toon({ name: `${id}_inner`, kind: 'hair', tint: 'hair', spec: '#000000', rim: 0, hook: { uniforms: { uStr: uni.uStr }, fpars: 'uniform sampler2D uStr;', shade: '{ float s = texture2D(uStr, vUv).r; base *= vec3(.86,.88,.91)*(1.-.35*s)*mix(.70,.96,smoothstep(.45,.85,vShade)); }' }, color: PAL.hair, recv: 0, side: GX.DoubleSide, ...TONE });
  const silver = () => toon({ name: `${id}_silver`, kind: 'metal', tint: 'silver', color: '#cfd6e2', line: '#4a5068', lineW: 0.6, spec: '#ffffff', hook: { fpars: `vec3 silverCap(vec3 n, vec3 base){ float h = n.y*.62 + n.x*-.28 + n.z*.12, a = smoothstep(-.42,-.30,h), b = smoothstep(.0,.10,h), c = smoothstep(.40,.48,h), d = smoothstep(-.80,-.70,h); vec3 r = mix(mix(base*.75, base*vec3(.46,.49,.58), d), base*vec3(.84,.86,.92), a); r = mix(r, base*1.18+.05, b); return mix(r, min(base*1.2+.30, vec3(1.15)), c); }`, shade: '\n#define goldCap silverCap\n' } });
  const gold = () => toon({ name: 'gold', kind: 'metal', color: PAL.gold }), gem = () => toon({ name: `${id}_gem`, kind: 'jade', color: PAL.jade });
  /** 髮帶：正反兩面各有兩道金線，尾端一帶水平線與半圓（曉光紋） */
  const bandMat = () => toon({ name: `${id}_band`, kind: 'silk', shade: '#c3c7de', shade2: '#a4a9cb', tint: 'hairband', side: GX.DoubleSide, recv: 0.3, color: '#ffffff', map: canvasTex(256, 1024, (x, w, h) => {
    x.fillStyle = '#4c5f9a'; x.fillRect(0, 0, w, h); const hw = w / 2; for (const o of [0, hw]) { x.fillStyle = PAL.gold; for (const u of [0.10, 0.90]) x.fillRect(o + u * hw - 4, 0, 8, h); x.fillRect(o, 0, hw, 10); for (const [y, k] of [[34, .7], [48, .5], [62, .3]]) x.fillRect(o + hw * (.5 - k / 2), y, hw * k, 5); x.strokeStyle = PAL.gold; x.lineWidth = 6; x.beginPath(); x.arc(o + hw / 2, 82, hw * .17, 0, PI * 2); x.stroke(); } }) });

  /* ───────── 註冊 ───────── */
  const top4 = (f) => (p, i, uv) => { const w = f([p[0], p[1] - DY, p[2]], i, uv).sort((a, b) => b[1] - a[1]).slice(0, 4), t = w.reduce((a, b) => a + b[1], 0); return w.map(([b, k]) => [b, k / t]); };
  /** 加入一塊幾何（頭部座標）。skin 收到的 p 也是頭部座標 */
  const put = (g, skin = 'head', { mat: m = mat, ...o } = {}) => { g.translate(0, DY, 0); return rig.add(g, m, { name: 'hair_' + id, skin: typeof skin === 'function' ? top4(skin) : skin, ...(g.attributes.sh ? { shade: (p, i) => g.attributes.sh.getX(i) } : {}), ...o }); };
  const pair = (g, skin = null, o = {}) => { for (const s of [1, -1]) put(s > 0 ? g.clone() : kit.mirrorX(g), skin ? (p, i, uv) => skin([Math.abs(p[0]), p[1], p[2]], i, uv, s) : 'head', { ...o }); };
  const flat = (g, k, col = 3, rep = 1) => { const n = g.attributes.position.count, U = g.attributes.uv; g.setAttribute('sh', new GX.BufferAttribute(new Float32Array(n).fill(k), 1)); for (let i = 0; i < n; i++) U.setXY(i, (col + 0.04 + ((U.getX(i) * rep) % 1) * 0.92) / 4, U.getY(i)); return g; };
  const chain = (name, pts, o) => rig.chain(`${id}_${name}`, 'head', pts.map((p) => (p.isVector3 ? [p.x, p.y + DY, p.z] : [p[0], p[1] + DY, p[2]])), o);

  /* ───────── 梳攏：髮際 → 束髮點 ───────── */
  const sEnd = 0.17, sweep = (a, v) => -0.34 * swirl * Math.sign(a) * smooth(0.75, 1.55, Math.abs(a)) * (1 - smooth(1.75, 2.75, Math.abs(a))) * Math.pow(1 - v, 1.6);
  /** 內層底殼：任何縫隙看到的都是深色髮。grow：下緣往下多包幾弧度 */
  function shell({ off = 0.0032, grow = 0.022, s0 = 0.05 } = {}) { const g = flat(kit.grid((u, v) => { const a = (u - 0.5) * 2 * PI; return skull(dirAt(a, lerp(s0, sH(a) + grow - 0.034 * smooth(1.42, 1.62, Math.abs(a)) * (1 - smooth(2.45, 2.7, Math.abs(a))), v)), off).p.toArray(); }, 40, 12, { closedU: true }), 0.72, 3, 8); put(g, 'head', { mat: matIn, outline: false, lod: 0.5 }); }
  /** 一束由髮際梳往束點：fc 方位、w 半寬（弧度）、o 層高 */
  function comb(fc, w, { o = 0.010, pt = 0.06, dS = 0.035, bend = 0.10, puff = 0.0055, nu = 6, nv = 15, col = 0, ro = 0.0048, v1 = 1, sway = 0, sink = 0, sw = 1, ao = null, end = sEnd, outline, ...x } = {}) {
    const r = row((v) => { const k = lerp(pt, 1, Math.pow(clamp(v / 0.34), 0.62)), b = bend * Math.sin(fc) * Math.sin(PI * Math.pow(v, 0.8)) + sway * Math.sin(PI * v) + sw * sweep(fc, v); return { k, b, off: lerp(ro, o, smooth(0, 0.38, v)) + (sink ? -sink * smooth(0.35, 0.95, v) : 0.006 * smooth(0.72, 1, v)) }; }), s0 = sH(fc + sw * sweep(fc, 0)) + dS;
    put(lens((u, v) => { const { k, b, off } = r(v), a = fc + b + (2 * u - 1) * w * k, s = lerp(lerp(sH(a) + dS, s0, 0.6 * (1 - smooth(0, 0.35, v))), end, v * v1); return skull(dirAt(a, s), off); }, nu, nv, { puff: (v) => puff * lerp(0.35, 1, smooth(0, 0.35, v)), under: 0.003, col, nk: 0.55, ends: 0.35, ao: ao || ((u, v) => lerp(0.88, 1, smooth(0, 0.22, v)) * lerp(1, 0.62, smooth(0.80, 1, v)) * (1 - 0.16 * Math.abs(2 * u - 1) ** 3)), ...x }), 'head', { outlineScale: outline ?? 1 });
  }
  /** 整頭梳攏：底束 → 細束 → 髮際碎尖。from 起點方位（0＝連額前；半束時只要上半部可用 range 篩） */
  async function combAll({ range = () => true, o = 0 } = {}) {
    if (range(0)) comb(0.03, 0.26, { o: 0.0105 + o }); await rest();
    for (const k of [1, -1]) for (const [a, w, h, b] of [[0.44, 0.28, 0.0085, 0.10], [0.88, 0.28, 0.0110, 0.16], [1.30, 0.26, 0.0085, 0.24], [1.68, 0.26, 0.0105, 0.26], [2.06, 0.24, 0.0080, 0.22], [2.42, 0.22, 0.0100, 0.16], [2.78, 0.22, 0.0078, 0.08]]) if (range(a)) comb((a + (k < 0 ? 0.03 : 0)) * k, w, { o: h + o, bend: b }); if (range(PI)) comb(PI, 0.20, { o: 0.0098 + o, bend: 0 }); await rest();
    for (const k of [1, -1]) for (const [a, w, h, b, dS] of [[0.24, 0.075, 0.0135, 0.10, -0.02], [0.66, 0.085, 0.0140, 0.14, -0.05], [1.10, 0.080, 0.0145, 0.22, 0.0], [1.50, 0.085, 0.0140, 0.28, 0.02], [1.90, 0.075, 0.0135, 0.26, 0.0], [2.26, 0.075, 0.0130, 0.20, 0.03], [2.62, 0.070, 0.0125, 0.12, 0.02], [2.96, 0.06, 0.0125, 0.05, 0.05]]) if (range(a)) comb((a + (k < 0 ? -0.05 : 0)) * k, w, { o: h + o, bend: b, dS, pt: 0.05, nu: 3, nv: 14, col: 2, puff: 0.0042, outline: 0.8 }); await rest();
  }
  /** 水平方位 az（弧度，0＝正前）、高度 y → 髮面方向；ringAt 直接給離頭 off 的點 */
  const dirY = (az, y) => { if (y <= HC[1]) { const j = (y - HC[1]) / LOW, c = Math.sqrt(Math.max(0.01, 1 - j * j)); return V(Math.sin(az) * c, j, Math.cos(az) * c); } let a = 0, b = 1.55; for (let i = 0; i < 22; i++) { const e = (a + b) / 2, c = Math.cos(e), p = skull(V(Math.sin(az) * c, Math.sin(e), Math.cos(az) * c), 0).p; if (p.y < y) a = e; else b = e; } const c = Math.cos(a); return V(Math.sin(az) * c, Math.sin(a), Math.cos(az) * c); }, ringAt = (az, y, o) => skull(dirY(az, y), o);
  /** 髮際上某個水平方位（π 的倍數）對應的極座標方位 φ */
  const phiAt = (k) => { const d = dirY(Math.abs(k) * PI, edge(Math.abs(k))), f = Math.atan2(d.dot(E2), d.dot(E1)); return k < 0 ? -f : f; };
  /** 鬢角：耳前兩小束往下收尖的短髮，蓋在畫上去的鬢角上 */
  function burns() { for (const k of [1, -1]) for (const [y0, y1, z0, z1, w, o] of [[1.572, 1.4860, 0.020, 0.0085, 0.0070, 0.0045], [1.566, 1.5060, 0.012, 0.0015, 0.0066, 0.0035], [1.572, 1.5080, 0.028, 0.0170, 0.0046, 0.0055]]) { const X = (y, z, e) => { const d = V(0.09, 0, z - HC[2]).normalize(), j = clamp((HC[1] - y) / LOW * NY, 0, NY), r = bil(low, j, Math.atan2(d.x, d.z) / PI * NA, NY, NA) + e; return V(d.x * r * k, y, HC[2] + d.z * r); };
    put(lens(lockSurf([0, 0.35, 0.7, 1].map((t) => X(lerp(y0, y1, t), lerp(z0, z1, t), lerp(o, 0.0008, t * t))), taper(w, 0.7, 0.25, 0.8), () => [k, 0.1, 0.25]), 3, 9, { puff: 0.0022, under: 0.0006, col: 2, nk: 0.5, ao: () => 0.9 }), 'head', { outlineScale: 0.4 }); } }
  /** 髮際一整圈細髮尖，把底殼的邊界收成自然的髮根；後頸處較長 */
  async function roots({ range = () => true, locks = true, temple = true } = {}) {
    burns();
    const r = kit.rng(733), N = 92; for (let i = 0; i < N; i++) { const a0 = (i + 0.5 + (r() - 0.5) * 0.6) / N * 2 * PI - PI, a = Math.abs(a0), nape = smooth(2.1, 2.6, a), ear = smooth(1.45, 1.6, a) * (1 - smooth(1.9, 2.1, a)), s0 = sH(a0) + lerp(0.052, 0.100, nape * r()) * (0.7 + 0.6 * r()) - 0.02 * ear, l = lerp(0.24, 0.30, r()), w = lerp(0.040, 0.026, smooth(1.2, 2.2, a)) * (0.8 + 0.5 * r()), df = (r() - 0.5) * 0.06, bk = 0.05 * Math.sin(a0); if ((a > 1.40 && a < 2.02) || !range(a)) continue;
      put(lens((u, v) => skull(dirAt(a0 - (sweep(a0, 0) - sweep(a0, v * 0.45)) + bk * v + df * (1 - v) + (2 * u - 1) * w * Math.pow(v, 0.7), s0 - l * v), lerp(0.0020, 0.0052, smooth(0, 0.6, v))), 2, 5, { puff: 0.0012, under: 0.0004, col: 2, ao: () => 0.84 - 0.06 * (i % 3) }), 'head', { mat: matIn, outlineScale: 0.25 }); }
    await rest(); if (!locks) return;
    for (const k of [1, -1]) for (const [a, w, o, dS, v1] of [[1.40, 0.10, 0.0070, .055, .42], [1.56, 0.11, 0.0064, .055, .42], [1.74, 0.11, 0.0070, .055, .42], [1.92, 0.10, 0.0062, .055, .42], [2.08, 0.10, 0.0068, .055, .42]]) if (range(a)) comb(a * k, w, { o, bend: 0.20, dS, pt: 0.02, nu: 3, nv: 9, col: 2, puff: 0.0035, v1, sink: 0.012, outline: 0.6 });
    for (const k of [1, -1]) for (const [a, w, o, dS] of [...(temple ? [[1.13, 0.17, 0.0060, 0.235]] : []), [2.10, 0.10, 0.0062, 0.05], [2.24, 0.11, 0.0070, 0.10], [2.38, 0.11, 0.0062, 0.11], [2.52, 0.10, 0.0068, 0.08]]) if (range(a)) comb(a * k, w, { o, sw: 0, bend: 0.10, dS, pt: 0.02, nu: 3, nv: 9, col: 2, puff: 0.0035, v1: 0.42, sink: a < 1.2 ? 0.017 : 0.012, outline: 0.6 });
  }
  /** 漸層髮根：貼著額頭、沿真正的髮際走一圈半透明細絲，髮與膚之間沒有硬邊。Y(x)：髮際高 */
  function fade({ x1 = 0.066, h = 0.0085 } = {}) {
    const tex = canvasTex(1024, 128, (x, w, H) => { const r = kit.rng(41); x.clearRect(0, 0, w, H); const g = x.createLinearGradient(0, 0, 0, H); [[0, .80], [.30, .60], [.48, .28], [.72, .08], [1, 0]].forEach(([k, a]) => g.addColorStop(k, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, w, H); for (let i = 0; i < 230; i++) { const u = (i + r()) / 230 * w, L = H * (.42 + .52 * r() ** 1.5), d = 20 + 44 * r(), b = 1.6 + 1.6 * r(); x.fillStyle = `rgba(255,255,255,${.35 + .45 * r()})`; x.beginPath(); x.moveTo(u - b, 0); x.quadraticCurveTo(u + d * .25, L * .6, u + d, L); x.quadraticCurveTo(u + d * .25 + b, L * .55, u + b, 0); x.fill(); } });
    const m = toon({ name: `${id}_fade`, kind: 'hair', tint: 'hair', spec: '#000000', rim: 0, lineW: 0, map: tex, transparent: true, depthWrite: false, polygonOffset: -2, color: PAL.hair, recv: 0, ...TONE, hook: { shade: '{ base *= vec3(.80,.81,.84); lit = 1.; }' } });
    const g = (x) => Math.exp(-x * x / 2), Y = (x) => { const a = x * 1000; return 1.6100 + K0 + HL.temple * g((a - 46) / 15) + .0050 * g((a - 13) / 8) - .0040 * HL.peak * Math.exp(-a * .30) - 0.030 * smooth(0.050, 0.072, x); };
    const pt = row((u) => { const x = x1 * u, y = Y(x), d = V(0.001, Y(x + 0.001) - y, 0).normalize(); return [x, y, d.y, -d.x]; }), q = kit.grid((u, v) => { const [x, y, dx, dy] = pt(u), k = lerp(-0.005, h * lerp(1, 0.8, u), v); return S(Math.max(0, x + dx * k), y + dy * k, 0.0006).toArray(); }, 26, 3, { flip: true }), U = q.attributes.uv;
    for (let i = 0; i < U.count; i++) U.setXY(i, 0.02 + 0.80 * U.getX(i), 1 - U.getY(i)); for (const s of [1, -1]) { const e = s > 0 ? q.clone() : kit.mirrorX(q); if (s < 0) { const W = e.attributes.uv; for (let i = 0; i < W.count; i++) W.setX(i, W.getX(i) + 0.17); } put(e, 'head', { mat: m, outline: false, cast: false }); }
  }

  /* ───────── 自由髮束：極座標控制點 [φ, s, 離頭] ───────── */
  const lockP = (q, w, { root = 0.62, peak = 0.48, pw = 0.9, skin = 'head', outline = 0.9, tail = [], nu = 5, nv = 20, ...o } = {}) => { const c = curve(q.map((a) => V(...a))), pts = Array.from({ length: 12 }, (_, i) => { const p = c(i / 11); return skull(dirAt(p.x, p.y), p.z).p; }).concat(tail.map((p) => (p.isVector3 ? p : V(...p)))); return put(lens(lockSurf(pts, taper(w, root, peak, pw), (v, p) => headN(p)), nu, nv, { ends: 0.4, puff: 0.0045, under: 0.0018, col: 1, ao: aoRoot(0.72, 0.28), nk: 0.35, ...o }), skin, { outlineScale: outline, lod: 0.5 }); };
  /** 正面座標的髮束：控制點 [x, y, 離頭] 或 Vector3 */
  const lockF = (q, w, { root = 0.35, peak = 0.40, pw = 0.95, skin = 'head', outline = 0.9, out = null, nu = 5, nv = 20, ...o } = {}) => put(lens(lockSurf(q.map((p) => (p.isVector3 ? p : F(...p))), taper(w, root, peak, pw), out || ((v, p) => headN(p))), nu, nv, { ends: 0.4, puff: 0.0045, under: 0.0018, col: 1, ao: aoRoot(0.72, 0.28), nk: 0.35, ...o }), skin, { outlineScale: outline, lod: 0.5 });

  /* ───────── 鬢髮：由太陽穴垂下，前緣貼臉頰外側；yEnd 髮尾高度 ───────── */
  const bodyZ = (x, y, off) => { const h = anat.hitFront(x, y + DY, off, anat.torsoSDF); return h ? h.p[2] : 0.05; };
  const torsoZ = (y) => anat.torsoAt(clamp(y + DY, form.joints.hips[1], form.joints.neck[1]))[2];
  function side({ s, path, w = 0.0105, name = 'side', from = 1.530, segs = 5, chest = 0.80, subs = [[0.82, 0.0068, 0.005, -0.010], [0.66, 0.0045, -0.007, 0.006]], tint: tk = tip * 0.75, like = 'hair_L_side', stiff = 0.18, share = null }) { // share：跟著另一縷的骨鏈走，不另開鏈
    const c = curve(path.map((p) => (p.isVector3 ? p.clone() : V(...p))).map((p) => V(p.x * s, p.y, p.z))), yA = path[0].isVector3 ? path[0].y : path[0][1]; let v0 = 0; while (c(v0).y > from && v0 < 0.9) v0 += 0.01; void yA; const n = s > 0 ? 'L' : 'R', y0 = c(v0).y, y1 = c(1).y;
    const ch = share || chain(`${n}_${name}`, Array.from({ length: segs + 1 }, (_, i) => c(lerp(v0, 1, i / segs))), { like, stiffness: stiff, damping: 0.20, radius: 0.014, gravity: 1.4, wind: 0.4 });
    const q = (J) => J[1] - DY, sy = q(form.joints.L_upperArm), body = (y) => { const k = 0.57 * smooth(sy - 0.07, sy + 0.03, y); return [['chest', 1 - k], [n + '_shoulder', k]]; };
    const skin = (p) => mixW(mixW([['head', 1]], chainW(ch, (y0 - p[1]) / (y0 - y1 || 1)), smooth(from, from - 0.045, p[1])), body(p[1]), chest * smooth(sy + 0.13, sy + 0.01, p[1]));
    const outD = (v) => [s * lerp(0.95, 0.35, smooth(0.35, 0.75, v)), lerp(0.55, 0.1, smooth(0, 0.35, v)), lerp(0.40, 1, smooth(0.35, 0.75, v))], px = () => V(0.55 * s, 0.25, 0.8).normalize(), tn = typeof tk === 'function' ? tk : (p) => tk * smooth(lerp(y0, y1, 0.45), y1, p.y), o = { nk: 0.3, proxy: px, tint: tn, tipRes: 1.3 };
    const sub = (k, dx, dz) => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return c(t * k).add(V(s * dx * t * (1 + t), 0, dz * smooth(0.1, 0.6, t))); });
    put(lens(lockSurf(sub(1, 0, 0), taper(w, 0.45, 0.42, w > 0.012 ? 1.5 : 1.0), outD), 6, 30, { ...o, puff: 0.0058, under: 0.0025, col: 1, ao: aoRoot(0.66, 0.16) }), skin, { lod: 0.5 });
    for (const [k, w2, dx, dz] of subs) put(lens(lockSurf(sub(k, dx, dz), taper(w2, 0.25, 0.45, 1.1), outD), 4, 22, { ...o, puff: w2 * 0.6, under: w2 * 0.28, col: 2, ao: aoRoot(0.62, 0.18, 0.16) }), skin); return ch;
  }

  /* ───────── 馬尾：沿中心線的橢圓截面多層髮束 ───────── */
  /** path 中心線（頭部座標）；rx、rz 截面半徑表；lines 束的清單由呼叫端給，沒給就用內建的 */
  async function ponytail({ name = 'pony', path, rx, rz, segs = 7, t0: T0 = 0.075, chains = 3, stiff = 0.13, wind = 0.6, tint: tk = tip, tintFrom = 0.66, bulk = 1, main = null, over = null, wisps = null }) {
    const PC = curve(path), X = V(1, 0, 0), Rx = ease(rx), Rz = ease(rz), FR = Array.from({ length: 101 }, (_, i) => { const t = i / 100, T = PC.tangent(t), n = X.clone().cross(T).normalize(), x = T.clone().cross(n).normalize().negate(); if (x.x < 0) x.negate(); return { p: PC(t), n, x, T }; });
    const frame = row((t) => { const s = clamp(t) * 100, i = Math.min(99, Math.floor(s)), k = s - i, a = FR[i], b = FR[i + 1]; return { p: a.p.clone().lerp(b.p, k), n: a.n.clone().lerp(b.n, k).normalize(), x: a.x.clone().lerp(b.x, k).normalize() }; });
    const tailP = (al, t, k, lift = 0) => { const q = frame(t), a = Rx(t) * k, b = Rz(t) * k, n = q.x.clone().multiplyScalar(Math.sin(al) / a).addScaledVector(q.n, Math.cos(al) / b).normalize(); return { p: q.p.clone().addScaledVector(q.x, Math.sin(al) * a).addScaledVector(q.n, Math.cos(al) * b).addScaledVector(n, lift), n, t }; };
    const chT = (j) => lerp(T0, 1, j / segs), lat = `${id}_${name}`, CH = Array.from({ length: chains }, (_, i) => { const q = chains < 2 ? 0 : i / (chains - 1) * 2 - 1; return chain(`${name}${i}`, Array.from({ length: segs + 1 }, (_, j) => { const F = frame(chT(j)); return F.p.clone().addScaledVector(F.x, q * 0.62 * Rx(chT(j))).addScaledVector(F.n, -0.35 * Rz(chT(j))); }), { like: 'hair_back0', lattice: lat, pin: 1, radius: 0.012, gravity: 1, order: i + 1, stiffness: stiff, damping: 0.16, wind }); });
    const skin = (g) => (p, i) => { const t = g.attributes.ct.getX(i), F = frame(t), s = chains < 2 ? 0 : clamp((V(...p).sub(F.p).dot(F.x) / (0.62 * Rx(t)) + 1) / 2) * (chains - 1), a = Math.min(Math.max(0, chains - 2), Math.floor(s)), q = (t - T0) / (1 - T0), b = Math.min(chains - 1, a + 1); return mixW([['head', 1]], mixW(chainW(CH[a], q), chainW(CH[b], q), s - a), smooth(T0 - 0.02, T0 + 0.05, t)); };
    const tint = (p, t) => tk * smooth(tintFrom, 0.98, t);
    function lk(al, w, t0, t1, { k = 1, tw = 0.25, lift = 0.01, puff = 0.009, nu = 6, nv = 34, col = 1, m = mat, root = 0.75, peak = 0.45, pw = 0.95, wave = 0.05, dark = 0, outline = 1 } = {}) {
      const W = taper(w, root, peak, pw), r = row((v) => { const t = lerp(t0, t1, v), d = Math.max(0, t - 1); return { t, a: al + tw * smooth(0.1, 1, v) + wave * Math.sin(v * 7 + al * 3), w: W(v), l: (lift * smooth(0.55, 1, v) ** 1.5 + (t0 > 0.02 ? -0.006 * (1 - smooth(0, 0.18, v)) : 0)) * bulk, d }; });
      const sf = (u, v) => { const q = r(v), e = tailP(q.a + (2 * u - 1) * q.w, Math.min(1, q.t), k, q.l); if (q.d) e.p.addScaledVector(FR[100].T, q.d * 0.95 * PC.len()); e.t = Math.min(1, q.t); return e; };
      const g = lens(sf, nu, nv, { puff: (v) => puff * bulk * lerp(0.45, 1, smooth(0, 0.22, v)), under: puff * 0.4 * bulk, col, tint, proxy: (p, u, v) => sf(u, v).n, nk: 0.42, early: t0 < 0.02 ? 0.5 : t0 < 0.12 ? 0.35 : 0, ao: (u, v) => (1 - dark) * lerp(0.62, 1, smooth(0.03, 0.17, lerp(t0, t1, v))) * (1 - 0.30 * Math.abs(2 * u - 1) ** 2.6) }); put(g, skin(g), { mat: m, outlineScale: outline });
    }
    { const g = flat(kit.grid((u, v) => tailP(-u * 2 * PI, lerp(0, 0.80, v), lerp(0.86, 0.12, smooth(0.45, 1, v))).p.toArray(), 12, 20, { closedU: true }), 0.6, 3, 2); g.setAttribute('ct', new GX.BufferAttribute(Float32Array.from({ length: g.attributes.position.count }, (_, i) => g.attributes.uv.getY(i) * 0.80), 1)); put(g, skin(g), { mat: matIn, outline: false }); }
    await rest();
    (main || [[0.10, 0.54, 1.03, 0.62, 0.012, 0.014], [0.86, 0.46, 0.93, 0.55, 0.020, 0.012], [1.52, 0.46, 1.00, 0.45, 0.012, 0.011], [2.22, 0.48, 0.90, 0.25, 0.006, 0.010], [3.00, 0.48, 0.97, 0.15, 0.002, 0.009], [-2.42, 0.48, 0.88, 0.30, 0.004, 0.010], [-1.70, 0.46, 0.99, 0.50, 0.010, 0.012], [-1.10, 0.44, 0.90, 0.62, 0.020, 0.012], [-0.52, 0.42, 0.97, 0.70, 0.022, 0.013]]).forEach(([al, w, t1, tw, lift, puff], i) => lk(al, w, 0, Math.min(1.02, t1), { tw, lift, puff, k: 0.93 + 0.14 * (i % 2), col: i % 2 ? 2 : 1, dark: [0, .06, .02, .08, .04, .08, .02, .06, 0][i % 9] })); await rest();
    (over || [[0.42, 0.26, 0.06, 0.78, 0.70, 0.026], [-0.22, 0.17, 0.05, 0.68, 0.50, 0.028], [1.18, 0.24, 0.07, 0.72, 0.45, 0.026], [-0.86, 0.24, 0.06, 0.82, 0.70, 0.024], [-1.45, 0.20, 0.07, 0.64, 0.50, 0.026], [2.0, 0.20, 0.10, 0.74, 0.2, 0.014], [-2.1, 0.20, 0.10, 0.76, 0.3, 0.014]]).forEach(([al, w, t0, t1, tw, lift]) => lk(al, w, t0, t1, { tw, lift, k: 1.10, puff: 0.0075, nu: 4, nv: 25, col: 2, root: 0.35, pw: 1.05, outline: 0.85 })); await rest();
    (wisps || [[0.9, 0.08, 0.30, 1.0, 0.9, 0.046], [-0.8, 0.08, 0.26, 0.97, 0.4, 0.048], [1.6, 0.08, 0.34, 0.90, 0.2, 0.046], [-1.5, 0.08, 0.38, 1.0, 0.8, 0.036], [0.15, 0.07, 0.42, 0.88, 0.6, 0.046]]).forEach(([al, w, t0, t1, tw, lift]) => lk(al, w, t0, t1, { tw, lift, k: 1.10, puff: 0.004, nu: 3, nv: 20, col: 2, root: 0.2, pw: 1.15, wave: 0.16, outline: 0.7 })); return { frame, PC, tailP, chT, CH, lat };
  }

  /* ───────── 披背長髮：橫向弧 s∈[-1,1] × 高度 y 的一張曲面，貼著後腦落到背上 ───────── */
  function backSheet({ y1 = 1.10, n = 6, segs = 6, stiff = 0.12, arc = 1.45, wide = 1, name = 'back', Y0 = 1.50, flow = 1, flare = 0, tuck = 0.17, bow = null }) { // bow(y)：整片在側面的弧度（公尺，負＝往後）
    const zb = (y) => { const [, , b] = anat.torsoAt(clamp(y + DY, form.joints.hips[1], form.joints.neck[1])); return b; }, half = lerp(0.092, 0.092 * form.H / 1.69, 1) * wide;
    const TB = ease([[1.66, 0], [1.62, 1], [1.57, 2], [1.53, 3], [1.49, 4], [1.45, 5], [1.38, 6], [1.30, 7], [1.10, 8], [0.80, 9]].map(([y, i]) => [-y, i])); void TB;
    const rows = [[1.676, 0.030, -0.0885, -0.060], [1.655, 0.045, -0.1030, -0.060], [1.62, 0.068, -0.1130, -0.058], [1.57, 0.087, -0.1225, -0.045], [1.53, 0.092, -0.1275, -0.036], [1.49, 0.092, -0.1315, -0.038], [1.453, 0.093 * wide, -0.1355, -0.048], [1.39, half, Math.min(-0.142, zb(1.39) - 0.040), -0.074], ...[1.33, 1.25, 1.16, 1.06, 0.95, 0.84, 0.70].map((y, i) => [y, half * (1 + 0.02 * i + flare * smooth(1.40, 0.92, y)), Math.min(-0.150, zb(y) - 0.050) - 0.008 * Math.min(i, 4) - 0.004 * i * i * flow, zb(y) + 0.008 - 0.006 * i - 0.004 * i * i * flow])]; if (bow) for (const r of rows) { r[2] += bow(r[0]); r[3] += bow(r[0]); }
    const cols = rows[0].slice(1).map((_, q) => { const c = rows.map((r) => [r[0], r[q + 1]]).reverse(); return (y) => { let i = 0; y = clamp(y, c[0][0], c[c.length - 1][0]); while (i < c.length - 2 && c[i + 1][0] < y) i++; const a = c[Math.max(0, i - 1)], b = c[i], d = c[i + 1], e = c[Math.min(c.length - 1, i + 2)], h = d[0] - b[0], t = (y - b[0]) / h, m0 = (d[1] - a[1]) / (d[0] - a[0]) * h, m1 = (e[1] - b[1]) / (e[0] - b[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * d[1] + (t3 - t2) * m1; }; });
    const yRow = row((y) => cols.map((f) => f(y))), veil = (s, y, o = 0) => { const a = s * arc * (1 - tuck * smooth(1.455, 1.495, y) * smooth(1.590, 1.555, y)), [X, b, z] = yRow(y), n = V(Math.sin(a) * (z - b), 0, -Math.cos(a) * X).normalize(); return { p: V(X * Math.sin(a), y, z + (b - z) * Math.cos(a)).addScaledVector(n, o), n }; };
    const CH = Array.from({ length: n }, (_, i) => { const s = -0.92 + 1.84 * i / (n - 1); return chain(`${name}${i}`, Array.from({ length: segs + 1 }, (_, j) => veil(s, lerp(Y0, y1 + 0.05 * Math.abs(s), j / segs)).p), { like: 'hair_back0', lattice: `${id}_${name}`, order: i, stiffness: stiff, damping: 0.14, radius: 0.012, gravity: 1, wind: 0.9 }); });
    const skin = (p) => { const [X, b, z] = yRow(p[1]), s = clamp((Math.atan2(p[0] / X, (z - p[2]) / (z - b)) / arc / 0.92 + 1) / 2) * (n - 1), a = Math.min(n - 2, Math.floor(s)), t = (Y0 - p[1]) / (Y0 - y1); return mixW([['head', 1]], mixW(chainW(CH[a], t), chainW(CH[a + 1], t), s - a), smooth(Y0 + 0.005, Y0 - 0.07, p[1])); };
    const L = 1.5 - y1, tint = (p) => tip * smooth(y1 + 0.42 * L, y1 - 0.02, p.y), bN = (p) => V(p.x / 0.13, 0.22, -0.75).normalize();
    function lk({ s0, s1 = s0, w, y0 = 1.655, y: ye = y1, o = 0, hook: hk = 0, lift = 0, puff = 0.0095, nv = 22, nu = 6, col = 1, wave = 0, ao = aoRoot(0.6, 0.18, 0.22), m = mat, root = 0.75, peak = 0.62, pw = 0.8, o0 = -0.003, outline = 0.9, line = true, ph = s0 * 5 }) { // ph：波的相位；相鄰的束給同一個值就一起起伏
      const W = taper(w, root, peak, pw), r = row((v) => ({ s: lerp(s0, s1, smooth(0, 0.8, v)) + wave * Math.sin(v * 6.5 + ph) * smooth(0.15, 0.6, v) + hk * smooth(0.66, 1, v) ** 1.5, w: W(v), y: lerp(y0, ye, v), o: lerp(o0, o, smooth(0, 0.3, v)) + lift * smooth(0.45, 1, v) ** 1.6 }));
      put(lens((u, v) => { const q = r(v); return veil(q.s + (2 * u - 1) * q.w, q.y, q.o); }, nu, nv, { puff: (v) => puff * lerp(0.4, 1, smooth(0, 0.3, v)), under: puff * 0.35, col, tint, proxy: bN, nk: 0.36, ao, tipRes: 1.3 }), skin, { mat: m, outlineScale: outline, outline: line, lod: 0.85 });
    }
    /** 一整面長髮，下緣收成幾束尖尾（同一張曲面，不分片，所以不會像一排刀片）。tips：[面上的位置 0..1, 尾高, 尾勾]…，由 s0 到 s1；notch：兩尾之間的缺口在尾高上方多少 */
    function mane({ s0, s1, y0 = 1.64, tips, notch = 0.13, edge = 0.10, o = 0.005, lift = 0.008, wave = 0.02, ph = 1.4, puff = 0.0125, nu = 24, nv = 26, col = 2, groove = 0.6, outline = 0.9, ...x }) {
      const U = tips.map((t) => t[0]), M = U.slice(1).map((u, i) => (u + U[i]) / 2), C = (u) => { let i = 0; while (i < M.length && u > M[i]) i++; const a = i ? M[i - 1] : 0, b = i < M.length ? M[i] : 1, c = U[i], q = clamp(u < c ? (c - u) / (c - a || 1) : (u - c) / (b - c || 1)), j = u < c ? i - 1 : i + 1, T = tips[i], end = j < 0 || j >= tips.length, yn = end ? T[1] + edge : (T[1] + tips[j][1]) / 2 + notch; return { q, y: lerp(T[1], yn, q ** 1.55), h: end ? T[2] : lerp(T[2], (T[2] + tips[j][2]) / 2, q * q), end }; };
      const memo = new Map(), at = (u) => { const k = Math.round(u * 1e4); let r = memo.get(k); if (!r) memo.set(k, (r = C(u))); return r; };
      put(lens((u, v) => { const c = at(u), y = lerp(y0, c.y, v), g = (y0 - y) / (y0 - y1); return veil(lerp(s0, s1, u) + wave * Math.sin(g * 6.5 + ph) * smooth(0.15, 0.6, g) + c.h * smooth(0.62, 1.05, g) ** 1.5, y, lerp(-0.003, o, smooth(0, 0.3, v)) + lift * smooth(0.5, 1, g) ** 1.6); }, nu, nv, { puff: (v, u) => { const c = at(u); return puff * lerp(0.4, 1, smooth(0, 0.3, v)) * (1 - groove * (c.end ? 0 : c.q ** 3) * smooth(0.25, 0.85, v)); }, under: puff * 0.35, col, tint, proxy: bN, nk: 0.30, ao: (u, v) => { const c = at(u); return aoRoot(0.6, 0.18, 0.10)(u, v) * (1 - 0.30 * (c.end ? 0 : c.q ** 4) * smooth(0.3, 0.8, v)); }, tipRes: 1.2, round: 0.42, ...x }), skin, { outlineScale: outline, lod: 0.6 });
    }
    return { veil, lk, mane, skin, CH, L, y1, tint };
  }
  /** 披髮：內層、主束、壓在上面的長短層次、離群的細縷。top 起始高；wave 波浪、splay 髮尾外散 */
  async function backHair({ top = 1.655, wave: wv = 1, splay = 1, lean = false, ...o } = {}) {
    const B = backSheet(o), y = B.y1, d = B.L, soft = (k) => (p, _, uv) => k * smooth(0.04, 0.28, uv[1]); B.lk({ s0: 0, w: 1, y0: top - 0.012, y: y + 0.42 * d, o: -0.010, o0: -0.010, puff: 0.001, nu: 10, nv: 12, col: 3, m: matIn, ao: () => 0.62, root: 1, peak: 0.55, pw: 0.7, line: false });
    for (const [s, e, h] of [[-0.55, .16, -0.10], [-0.18, .10, -0.06], [0.20, .08, 0.06], [0.56, .18, 0.10]]) B.lk({ s0: s, w: 0.25, y0: 1.50, y: y + e * d, o: -0.013, o0: -0.013, hook: h * splay, lift: -0.008, m: matIn, puff: 0.004, nu: 4, nv: 14, col: 3, ao: () => 0.70, root: 0.95, peak: 0.45, pw: 1.0 }); await rest();
    // [起 s, 迄 s, 半寬, 起點下移, 尾端高（佔長度）, 離面, 尾勾, 尾翹, 波, 厚, nu, nv, 欄, 根, 峰, 尖]
    const M = [[0.03, 0.00, 0.170, 0, .03, 0.0060, 0.05, 0.004, 0.012, 0.0110, 6, 22, 0, 0.88, 0.66, 0.78], [0.30, 0.25, 0.185, .002, .13, 0.0030, -0.09, 0.010, 0.014, 0.0105, 6, 22, 1, 0.85, 0.64, 0.82], [0.57, 0.55, 0.185, .006, .06, 0.0050, 0.12, 0.004, 0.016, 0.0105, 6, 22, 0, 0.85, 0.64, 0.82], [0.84, 0.80, 0.170, .015, .20, 0.0015, 0.16, 0.012, 0.012, 0.0095, 6, 22, 1, 0.85, 0.58, 0.85]],
      T = [[0.15, 0.20, 0.090, .045, .24, 0.0150, 0.14, 0.012, 0.016, 0.0078, 4, 19, 1, 0.35, 0.50, 1.1], [0.44, 0.38, 0.095, .070, .32, 0.0130, -0.13, 0.014, 0.016, 0.0075, 4, 19, 2, 0.35, 0.50, 1.1], [0.71, 0.70, 0.085, .085, .40, 0.0115, 0.18, 0.016, 0.014, 0.0070, 4, 18, 1, 0.35, 0.48, 1.1]],
      W = [[0.09, 0.05, 0.036, .200, -.05, 0.0125, 0.12, 0.010, 0.024, 0.0045, 3, 16, 2, 0.25, 0.5, 1.2], [0.36, 0.42, 0.036, .215, .04, 0.0110, 0.16, 0.014, 0.026, 0.0045, 3, 16, 2, 0.25, 0.5, 1.2], [0.64, 0.70, 0.036, .200, .14, 0.0100, 0.22, 0.018, 0.024, 0.0042, 3, 16, 2, 0.25, 0.5, 1.2], [0.93, 1.00, 0.040, .120, .34, 0.0060, 0.20, 0.018, 0.020, 0.0045, 3, 16, 2, 0.25, 0.45, 1.2]];
    for (const [L, z] of [[M, 0], [T, 1], [W, 2]]) { for (const k of [1, -1]) L.forEach(([s0, s1, w, dy, e, of, hk, lift, wave, puff, nu, nv, col, root, peak, pw], i) => { if ((!z && !i && k < 0) || (lean && z === 2 && k < 0 && i !== 1)) return; const j = k > 0 ? 0 : Math.sin(i * 2.7 + z * 1.9 + 0.6), g = k > 0 ? 1 : 0.85 + 0.5 * j; // 左右不對稱
      B.lk({ s0: (s0 + (z ? 0.05 * j : 0)) * k, s1: (s1 + 0.05 * j) * k, w: w * (1 - 0.08 * j), pw, y0: top - dy, y: y + (e + 0.09 * j) * d, o: of + (k < 0 ? 0.0006 : 0), hook: hk * k * g * splay, lift: lift * (1 - 0.3 * j), wave: wave * k * wv * (1 + 0.3 * j), puff, nu, nv, col, root, peak, o0: z ? -0.009 : -0.003, outline: z ? soft(0.9) : 0.9 }); }); await rest(); } return B;
  }

  /* ───────── 髻與飾物：以束髮點為原點，軸 A 朝外、FW 朝前 ───────── */
  const O = skull(P0, 0.0125).p, A = P0.clone(), FW = E1.clone(), onAxis = (h, x = 0, z = 0) => O.clone().addScaledVector(A, h).addScaledVector(E2, x).addScaledVector(FW, z);
  /** 三股扭繩盤成的髻。R 盤圈半徑、r 繩粗、h 高 */
  function bun({ R = 0.0195, r = 0.0135, h = 0.026, turns = 1.55, lift = 0.012 } = {}) {
    const c = curve(Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = -PI * 0.6 + t * turns * 2 * PI, k = smooth(0.45, 0.95, t), q = lerp(R, R * 0.30, k); return onAxis(lift + h * smooth(0.30, 0.9, t), Math.cos(a) * q, Math.sin(a) * q); })), rr = (t) => r * lerp(0.75, 1, smooth(0, 0.1, t)) * lerp(0.4, 1, smooth(1, 0.86, t)), BC = onAxis(lift + h * 0.4);
    const fr = row((t) => { const p = c(t), T = c.tangent(t), o = p.clone().sub(BC); const u = A.clone().addScaledVector(T, -A.dot(T)).normalize(); void o; return { p, u, s: T.clone().cross(u).normalize() }; });
    for (let s = 0; s < 3; s++) { const dir = (t) => { const { u, s: sd } = fr(t), a = s * 2.0944 + t * 2 * PI * 2.0 + 0.5; return u.clone().multiplyScalar(Math.sin(a)).addScaledVector(sd, Math.cos(a)); }, pts = Array.from({ length: 48 }, (_, i) => { const t = i / 47; return fr(t).p.clone().addScaledVector(dir(t), rr(t) * 0.50); }), g = kit.tube(curve(pts), (t) => [rr(t) * 0.72, rr(t) * 0.60], { segs: 40, radial: 7, up: (t) => dir(t).toArray(), cap: false });
      const U = g.attributes.uv, P = g.attributes.position, N = g.attributes.normal, sh = new Float32Array(P.count), q = V(), m = V(); for (let i = 0; i < P.count; i++) { const a = U.getX(i), si = Math.sin(a * 2 * PI); sh[i] = lerp(0.25, 1, smooth(0.05, 0.80, si)); q.fromBufferAttribute(P, i).sub(BC).normalize(); m.fromBufferAttribute(N, i).lerp(q, 0.30 * smooth(0, 0.5, si)).normalize(); N.setXYZ(i, m.x, m.y, m.z); U.setXY(i, (1 + 0.03 + 0.94 * (a < 0.5 ? 2 * a : 2 - 2 * a)) / 4, (U.getY(i) * 3) % 1); } g.setAttribute('sh', new GX.BufferAttribute(sh, 1)); put(g); }
    const g = kit.lathe([[R + r * 0.5, -0.016], [R + r * 0.6, 0.0], [R, 0.014], [0.0001, h]], [0, 0, 0], 16); g.applyMatrix4(new GX.Matrix4().makeBasis(E2, A, FW)).translate(...onAxis(lift).toArray()); g.computeVertexNormals(); put(flat(g, 0.5), 'head', { mat: matIn, outline: false });
  }
  /** 曉光小冠：貼著髻根的一圈底環，前面一片「日出水面」的冠板（鏤空三道橫線＋半圓），橫簪一枝。R 半徑、k 大小 */
  function crown({ R = 0.0375, k = 1, y0 = 0.0045, h = 0.0155, front = 0.034, pin = 0.066, metal = silver() } = {}) {
    const G = [], TAU = 2 * PI, wrap = (x, y, z = 0) => { const a = x / R; return onAxis(y, Math.sin(a) * (R + z), Math.cos(a) * (R + z)); }, up = (t, p) => p.clone().sub(onAxis(0.012)).normalize();
    const ringT = (y, r, e = 0) => { const pts = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU; return onAxis(y, Math.sin(a) * (R + e), Math.cos(a) * (R + e)); }); G.push(kit.tube(curve(pts, true), r, { segs: 36, radial: 6, closed: true, up: A.toArray() })); };
    const top = (x) => h + (front - h) * k * Math.exp(-((x / 0.017) ** 2)) + 0.007 * Math.exp(-(((Math.abs(x) - 0.031) / 0.007) ** 2)), wall = (off, flip) => kit.grid((u, v) => { const x = (0.5 - u) * TAU * R; return wrap(x, lerp(y0, top(x), v), off - 0.004 * v * v * (1 - Math.exp(-((x / 0.03) ** 2)) * 0.6)).toArray(); }, 56, 4, { closedU: true, flip }); G.push(wall(0, true), wall(-0.0016, false));
    ringT(y0, 0.0021, 0.0008); { const pts = Array.from({ length: 64 }, (_, i) => { const x = (i / 64 - 0.5) * TAU * R; return wrap(x, top(x), -0.0025); }); G.push(kit.tube(curve(pts, true), 0.0015, { segs: 90, radial: 5, closed: true, up })); }
    const wire = (pts, r) => G.push(kit.tube(curve(pts.map(([x, y]) => wrap(x, y, 0.0006))), (t) => r * Math.pow(Math.max(0.05, Math.sin(PI * t)), 0.5), { segs: 18, radial: 5, up })); for (const [w, y] of [[0.013, 0.0065], [0.019, 0.0102]]) wire([[-w, y], [0, y], [w, y]], 0.0011); wire([[-0.0085, 0.0140], [-0.0062, 0.0205], [0, 0.0235], [0.0062, 0.0205], [0.0085, 0.0140]], 0.0013);
    for (const s of [1, -1]) wire([[0.022 * s, 0.0060], [0.031 * s, 0.0085], [0.037 * s, 0.0135], [0.033 * s, 0.0165], [0.029 * s, 0.0135]], 0.0012);
    if (pin) { const y = 0.0165, P = [-1, -0.5, 0, 0.5, 1].map((t) => onAxis(y, t * pin, -0.004)); G.push(kit.tube(curve(P), (t) => lerp(0.0026, 0.0016, t), { segs: 12, radial: 8 })); for (const [x, r] of [[pin, 0.0030], [-pin, 0.0042]]) { const p = onAxis(y, x, -0.004); G.push(kit.bead(p.toArray(), r, 10)); } }
    put(kit.merge(G), 'head', { mat: metal, outlineScale: 0.75 }); const b = kit.bead([0, 0, 0], 1, 12); b.scale(0.0042, 0.0042, 0.0024); put(kit.place(b, wrap(0, 0.0178, 0.0012), FW.toArray(), A.toArray()), 'head', { mat: gem() });
  }
  /** 如意雲頭簪：斜插過髻的一枝細簪，一端雲頭嵌玉、垂三粒小珠。len 半長、tilt 斜度 */
  function hairpin({ y = 0.024, len = 0.062, tilt = 0.012, z = 0.002, side: sd = 1, metal = gold() } = {}) {
    const X = (t, u = 0, w = 0) => onAxis(y + tilt * t + u, sd * (t * len + 0), z + w), T = (P, rr, seg = 16) => kit.tube(curve(P), rr, { segs: seg, radial: 6, up: FW.toArray() }), Gs = [T([-1, -0.4, 0.3, 1].map((t) => X(t)), (t) => lerp(0.0010, 0.0024, smooth(0, 0.25, t)), 14)];
    const c = (x, u) => onAxis(y + tilt + u, sd * (len + x), z), curl = (m) => [[0, 0], [0.004, 0.0065 * m], [0.011, 0.0100 * m], [0.0170, 0.0070 * m], [0.0160, 0.0020 * m], [0.0115, 0.0025 * m], [0.0110, 0.0055 * m]].map(([x, u]) => c(x, u)); for (const m of [1, -1]) Gs.push(T(curl(m), (t) => lerp(0.0021, 0.0011, t), 22)); Gs.push(T([c(0.0145, 0.0035), c(0.0215, 0.0050), c(0.0250, 0), c(0.0215, -0.0050), c(0.0145, -0.0035)], 0.0015, 14));
    for (const [d, q] of [[0.011, 0.0021], [0.016, 0.0016], [0.0205, 0.0025]]) { const e = c(0.0125, -0.006); Gs.push(kit.bead([e.x, e.y - d, e.z], q, 8)); } put(kit.merge(Gs), 'head', { mat: metal, outlineScale: 0.7 });
    const j = kit.bead([0, 0, 0], 1, 10); j.scale(0.0042, 0.0042, 0.0032); put(kit.place(j, c(0.0195, 0), FW.toArray(), A.toArray()), 'head', { mat: gem() });
  }
  /** 三股長辮：沿中心線（頭部座標）垂下，尾端散開一小束。R 粗細、n 節數 */
  async function braid({ name = 'braid', path, R = 0.017, n = 6.5, segs = 7, like = 'hair_L_side', stiff = 0.16, tint: tk = tip, loose = 1 }) {
    const K = curve(path), y0 = 0.05, T0 = 0.86, ch = chain(name, Array.from({ length: segs + 1 }, (_, i) => K(lerp(y0, 1, i / segs))), { like, stiffness: stiff, damping: 0.20, radius: 0.016, gravity: 1.3, wind: 0.35 }), q = (J) => J[1] - DY, sy = q(form.joints.L_upperArm), rr = ease([[0, 0.70], [0.12, 1], [0.55, 0.92], [0.86, 0.60], [1, 0.45]]);
    const sk = (t) => mixW([['head', 1]], chainW(ch, clamp((t - y0) / (1 - y0))), smooth(y0 - 0.02, y0 + 0.08, t)), fr = row((t) => { const p = K(t), T = K.tangent(t), Z = V(0.45 * Math.sign(p.x || 1), 0.1, 1).addScaledVector(T, -V(0.45 * Math.sign(p.x || 1), 0.1, 1).dot(T)).normalize(); return { p, T, Z, X: T.clone().cross(Z).normalize() }; }); void sy;
    for (let k = 0; k < 3; k++) { const ph = k / 3 * 2 * PI, L = Array.from({ length: 60 }, (_, i) => { const t = i / 59 * T0, f = fr(t), w = t * n * 2 * PI + ph, a = R * rr(t); return f.p.clone().addScaledVector(f.X, Math.sin(w) * a * 0.66).addScaledVector(f.Z, Math.sin(2 * w) * a * 0.36); }), g = kit.tube(curve(L), (t) => { const a = R * rr(t * T0) * smooth(-0.04, 0.03, t); return [a * 0.66, a * 0.50]; }, { segs: 84, radial: 9, up: (t) => fr(t * T0).Z.toArray(), cap: false });
      const U = g.attributes.uv, m = U.count, sh = new Float32Array(m), cl = new Float32Array(m * 3), ct = new Float32Array(m); for (let i = 0; i < m; i++) { const a = U.getX(i), t = U.getY(i) * T0, e = Math.abs(Math.sin(a * PI)), h = tk * smooth(0.55, 1, t); ct[i] = t; sh[i] = lerp(0.42, 1, smooth(0.05, 0.75, e)); for (let j = 0; j < 3; j++) cl[i * 3 + j] = lerp(1, rT[j], h); U.setXY(i, 900 + k + (1.03 + 0.94 * (a < 0.5 ? 2 * a : 2 - 2 * a)) / 4, (t * n * 1.5 + k / 3) % 1); } g.setAttribute('sh', new GX.BufferAttribute(sh, 1)); g.setAttribute('ct', new GX.BufferAttribute(ct, 1)); g.setAttribute('color', new GX.BufferAttribute(cl, 3)); put(g, (p, i) => sk(ct[i])); await rest(); }
    const end = K(T0 - 0.01), tail = (dx, dz, l, w) => { const f = fr(T0), P = [0, 0.35, 0.7, 1].map((v) => K(Math.min(1, T0 - 0.02 + 0.16 * v)).addScaledVector(f.X, dx * Math.sin(v * 2.4)).addScaledVector(f.Z, dz * v).add(V(0, -l * v * v, 0))), g = lens(lockSurf(P, taper(w, 0.45, 0.35, 1.05), () => f.Z), 4, 12, { puff: w * 0.5, under: w * 0.4, col: 1, tint: () => tk, nk: 0.3 }), c = g.attributes.uv; put(g, (p, i) => sk(lerp(T0, 1, c.getY(i))), { outlineScale: 0.8 }); }; for (const a of [[0, 0.004, 0.030, 0.0105], [0.008, 0, 0.016, 0.0085], [-0.009, 0.002, 0.022, 0.0085], [0.004, -0.006, 0.006, 0.0070]]) tail(...a);
    const cuff = [], F0 = fr(T0 - 0.012); for (const d of [-0.0055, 0, 0.0055]) { const o = F0.p.clone().addScaledVector(F0.T, d); cuff.push(kit.tube(curve(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * PI; return o.clone().addScaledVector(F0.X, Math.cos(a) * R * 0.62).addScaledVector(F0.Z, Math.sin(a) * R * 0.50); }), true), d ? 0.0015 : 0.0026, { segs: 24, radial: 6, closed: true, up: (t, p) => p.clone().sub(o).normalize() })); } put(kit.merge(cuff), () => sk(T0 - 0.012), { mat: gold(), outlineScale: 0.7 }); void end;
    if (loose) for (const [t0, dx, dz, l] of [[0.10, 0.016, 0.010, 0.050], [0.24, -0.018, 0.012, 0.046], [0.40, 0.017, 0.010, 0.050], [0.55, -0.015, 0.010, 0.044]]) { const f = fr(t0), P = [0, 0.4, 0.75, 1].map((v) => K(t0 + 0.12 * v).addScaledVector(f.X, dx * (0.5 + 0.9 * Math.sin(v * 2.2))).addScaledVector(f.Z, dz * (0.6 + 0.4 * v)).add(V(0, -l * v * 0.3, 0))), g = lens(lockSurf(P, taper(0.0042, 0.3, 0.4, 1.1), () => f.Z), 3, 12, { puff: 0.002, under: 0.001, col: 2, nk: 0.3 }), c = g.attributes.uv; put(g, (p, i) => sk(t0 + 0.12 * c.getY(i)), { outlineScale: 0.7 }); }
    return ch;
  }
  /** 布帶纏髮根：幾圈疊繞的窄帶 */
  function wrapBand({ r = 0.0175, y = [0.004, 0.026], n = 4, m = bandMat() } = {}) { for (let i = 0; i < n; i++) { const q = lerp(y[0], y[1], i / Math.max(1, n - 1)), t = 0.10 * Math.sin(i * 2.1); const g = kit.tube(curve(Array.from({ length: 20 }, (_, j) => { const a = j / 20 * 2 * PI; return onAxis(q + Math.sin(a) * r * t, Math.sin(a) * r, Math.cos(a) * r); }), true), [0.0026, 0.0044], { segs: 28, radial: 8, closed: true, up: (t, p) => p.clone().sub(onAxis(q)).normalize() }); const U = g.attributes.uv; for (let j = 0; j < U.count; j++) U.setXY(j, 0.25, 0.5); put(g, 'head', { mat: m, outlineScale: 0.8 }); } }
  /** 飄帶：由束髮處垂下。pts 頭部座標 */
  function ribbon(name, pts, w0, { segs = 6, stiff = 0.10, sway = 0.35, lat = null, order = 0, m = bandMat(), t0 = 0.10, on = null } = {}) { // on：給了就不開骨鏈，直接用那個蒙皮（髮帶貼在披髮上走，不會被頭髮吃進去）
    const c = curve(pts.map((p) => (p.isVector3 ? p : V(...p)))), s = c(0.6).x >= 0 ? 1 : -1, ch = on ? null : chain(name, Array.from({ length: segs + 1 }, (_, j) => c(lerp(t0, 1, j / segs))), { like: 'hair_back0', ...(lat ? { lattice: lat, order } : {}), pin: 1, radius: 0.012, gravity: 1, stiffness: stiff, damping: 0.13, wind: 1 }), rv = (v) => lerp(v, v * v, 0.5);
    const sd = (v) => { const a = lerp(0.5, 0.15, smooth(0, 0.3, v)) + sway * Math.sin(v * 8 + (s > 0 ? 0 : 1.1)) * smooth(0.2, 0.5, v); return V(Math.cos(a), 0, -Math.sin(a) * s); };
    const g = kit.shell((u, v0) => { const v = rv(v0), p = c(v), S = sd(v), T = c.tangent(v); S.addScaledVector(T, -S.dot(T)).normalize(); const w = w0 * lerp(0.42, 1, smooth(0.02, 0.20, v)), q = 2 * u - 1; return p.addScaledVector(S, q * w).addScaledVector(T, smooth(0.9, 1, v) * -0.016 * (1 - Math.abs(q))); }, 4, 34, { thickness: 0.0011 }); // 貼圖上端＝帶尾
    const tv = (uv) => rv(uv[1]); put(g, on || ((p, i, uv) => { const v = tv(uv); return mixW([['head', 1]], chainW(ch, (v - t0) / (1 - t0)), smooth(t0 - 0.03, t0 + 0.05, v)); }), { mat: m, shade: (p, i, uv) => lerp(0.7, 1, smooth(0, 0.12, tv(uv))), outlineScale: 0.8 }); return ch;
  }
  return { GX, V, DY, HC, HR, P0, E1, E2, O, A, FW, onAxis, skull, dirAt, at, F, S, sH, headN, lens, lockSurf, taper, aoRoot, row, mat, matIn, silver, gold, gem, bandMat, put, pair, flat, chain, shell, comb, dirY, ringAt, phiAt, edge, combAll, roots, fade, lockP, lockF, side, bodyZ, torsoZ, ponytail, backSheet, backHair, bun, crown, hairpin, braid, wrapBand, ribbon, tip };
}
