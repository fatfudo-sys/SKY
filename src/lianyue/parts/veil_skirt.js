// 素紗仙裙・下半身：白腰封＋淡紫繫帶（前方兩朵小結、後方長帶）、百褶內裙、兩層薄紗、襯褲與紗褲腳、素白平底布鞋。
// 裙身所有布層共用一個「布面座標」(θ, y)：θ=0 正前、90° 為 +X 側、180° 正後；一圈 12 條骨鏈驅動內裙、薄紗與飄帶，
// 因此腿推開內裙時外層會一起讓開，層與層不會互穿。摺線的深淺與紗的疏密在著色器裡以褶的相位計算，與幾何褶完全對齊。
/** 不產生暫存陣列的長度計算：裙擺每幀要算很多次 */
const hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);
const TAU = Math.PI * 2, RAD = Math.PI / 180;

export async function build(ctx) {
  const { rest } = ctx; // 讓出畫面：做滿幾毫秒就等下一幀（見 character.js）
  const { GX, rig, anat, kit, PAL, toon, chainW, mixW } = ctx, V3 = GX.Vector3, { lerp, clamp, smooth } = kit;

  /** 平滑查表：rows=[[key,a,b..]] key 遞增（非均勻 Catmull-Rom） */
  const table = (rows) => (k) => {
    const n = rows.length; if (k <= rows[0][0]) return rows[0].slice(1); if (k >= rows[n - 1][0]) return rows[n - 1].slice(1);
    let i = 0; while (rows[i + 1][0] < k) i++; const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(n - 1, i + 2)], h = c[0] - b[0], t = (k - b[0]) / h, t2 = t * t, t3 = t2 * t;
    return b.slice(1).map((v, j) => { j++; const m0 = (c[j] - a[j]) / (c[0] - a[0]) * h, m1 = (d[j] - b[j]) / (d[0] - b[0]) * h; return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * m1; });
  };
  const lin = (hex) => { const c = new GX.Color(hex); return [c.r, c.g, c.b]; }, mixC = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const top4 = (W) => { if (W.length <= 4) return W; const a = W.slice().sort((x, y) => y[1] - x[1]).slice(0, 4), t = a.reduce((q, e) => q + e[1], 0); return a.map(([b, w]) => [b, w / t]); };

  // ───────────────────────── 1. 裙身曲面 ─────────────────────────
  // [y, 半寬, 前緣 z, 後緣 z]
  const INNER = table([[0.14, 0.224, 0.146, -0.204], [0.20, 0.219, 0.143, -0.198], [0.40, 0.204, 0.134, -0.174], [0.60, 0.186, 0.126, -0.150], [0.80, 0.165, 0.117, -0.126], [0.92, 0.149, 0.111, -0.109], [1.00, 0.131, 0.104, -0.0890], [1.06, 0.1105, 0.0940, -0.0685], [1.09, 0.0986, 0.0871, -0.0566], [1.108, 0.0956, 0.0854, -0.0536], [1.13, 0.0952, 0.0850, -0.0530]]);
  const OUTER = table([[0.10, 0.326, 0.200, -0.316], [0.14, 0.316, 0.194, -0.304], [0.40, 0.266, 0.166, -0.236], [0.60, 0.230, 0.150, -0.193], [0.80, 0.192, 0.134, -0.154], [0.92, 0.167, 0.123, -0.127], [1.00, 0.143, 0.112, -0.1000], [1.06, 0.1165, 0.0990, -0.0745], [1.09, 0.1003, 0.0886, -0.0583], [1.108, 0.0968, 0.0866, -0.0548], [1.13, 0.0964, 0.0862, -0.0542]]);
  /** 布面：lay 0=內裙 1=外紗；off=沿法線外移 */
  const surf = (th, y, lay = 0, off = 0) => {
    const a = INNER(y), b = lay ? OUTER(y) : a, w = lerp(a[0], b[0], lay), zf = lerp(a[1], b[1], lay), zb = lerp(a[2], b[2], lay), zc = lerp(-0.004, 0.0155, smooth(0.85, 1.08, y));
    const s = Math.sin(th), c = Math.cos(th), d = c > 0 ? zf - zc : zc - zb; let nx = s / w, nz = c / d; const l = hyp(nx, nz); return [w * s + nx / l * off, y, zc + d * c + nz / l * off];
  };
  // 褶：相位帶一點不規則，腰間密而淺，往下併成較寬的摺浪
  const warp = (th, a) => 0.42 * Math.sin(3 * th + a) + 0.25 * Math.sin(5 * th + 2.1 * a) + 0.12 * Math.sin(11 * th + 3.3 * a);
  const L = [
    { N: 30, a: 0.7, lay: 0, amp: table([[0.14, 0.0125], [0.45, 0.0098], [0.80, 0.0058], [1.00, 0.0024], [1.08, 0.0011], [1.13, 0.0004]]) },
    { N: 24, a: 2.0, lay: 0.50, amp: table([[0.10, 0.0165], [0.45, 0.0110], [0.80, 0.0056], [1.00, 0.0022], [1.08, 0.0007], [1.13, 0]]) },
    { N: 26, a: 4.1, lay: 1, amp: table([[0.10, 0.0235], [0.45, 0.0150], [0.80, 0.0072], [1.00, 0.0026], [1.08, 0.0008], [1.13, 0]]) },
  ];
  const phase = (l, th) => l.N * th / TAU + warp(th, l.a);
  const pleat = (l, th, y) => { const f = phase(l, th), low = smooth(0.95, 0.35, y), c = Math.cos(TAU * f); return l.amp(y)[0] * ((c * 0.62 + 0.38 * (2 * Math.pow(0.5 + 0.5 * c, 0.6) - 1)) * lerp(1, 0.72, low) + low * 0.55 * Math.cos(Math.PI * f + 1.3 * Math.sin(2 * th + l.a))); };
  const layer = (l, th, y, off = 0) => surf(th, y, l.lay, pleat(l, th, y) + off);

  // 打坐時的布面（morph「sit」，與骨鏈同一個 lay 0.22）：三層收攏相疊，不再各自撐開；一起起伏的大褶越近下擺越深，坐面附近再加幾道斷續的堆褶。
  // 起伏只往外（坐下後＝往上），不會壓進腿裡。
  const LAPS = [0.004, 0.010, 0.017];
  const sitWave = (th, y) => {
    const low = smooth(0.80, 0.26, y), c = 0.5 + 0.5 * Math.cos(TAU * (15 * th / TAU + warp(th, 1.3) + 0.16 * Math.sin(y * 7 + 2 * th))), big = 0.5 + 0.5 * Math.sin(3 * th + 0.9 + 0.8 * Math.sin(2 * th));
    const pool = smooth(0.62, 0.48, y) * smooth(0.18, 0.34, y) * smooth(0.25, 0.85, 0.5 + 0.5 * Math.sin(4 * th + 1.1 + 1.3 * Math.sin(th))), r = 0.5 + 0.5 * Math.cos(TAU * (y * 8.5 + 0.30 * Math.sin(3 * th) + 0.18 * Math.sin(7 * th + 1)));
    return (0.003 + 0.030 * low * (0.55 + 0.45 * big)) * Math.pow(c, 1.3) + 0.012 * low * big + 0.017 * pool * Math.pow(r, 1.4) - 0.014 * smooth(0.36, 0.22, y); // 下擺微微下墜，貼住花瓣內側
  };
  const sitAt = (th, y, off = 0) => surf(th, y, 0.22, off + sitWave(th, y));
  const sitLayer = (n, th, y, p) => { const k = smooth(1.075, 0.93, y); if (k <= 0) return p; const q = sitAt(th, y, LAPS[n] + 0.34 * pleat(L[n], th, y)); return p.map((v, i) => lerp(v, q[i], k)); };

  // ───────────────────────── 2. 骨鏈：一圈 12 條 ─────────────────────────
  const M = 12, LV = [1.045, 0.885, 0.710, 0.530, 0.350, 0.165], TH = Array.from({ length: M }, (_, i) => i / M * TAU);
  const ring = TH.map((th, i) => rig.chain(`veilsk_ring${i}`, 'hips', LV.map((y) => surf(th, y, 0.22)), { like: 'L_skirt_outer0', lattice: 'veilsk_ring', order: i, closed: true, collide: false, stiffness: 0.17, damping: 0.15, gravity: 0.62, radius: 0.006, wind: 0.95 }));
  const levelT = (y) => { if (y >= LV[0]) return 0; for (let i = 1; i < LV.length; i++) if (y >= LV[i]) return (i - 1 + (LV[i - 1] - y) / (LV[i - 1] - LV[i])) / (LV.length - 1); return 1; };
  const wRing = (th, y, p) => {
    const t = levelT(y), x = ((th / TAU % 1) + 1) % 1 * M, i = Math.floor(x) % M, f = x - Math.floor(x), o = {}; for (const [b, w] of chainW(ring[i], t)) o[b] = w * (1 - f); for (const [b, w] of chainW(ring[(i + 1) % M], t)) o[b] = (o[b] || 0) + w * f;
    const k = smooth(1.090, 1.000, y); return top4(k < 1 ? mixW(anat.bodyWeights(p), Object.entries(o), k) : Object.entries(o));
  };

  // ───────────────────────── 3. 材質 ─────────────────────────
  // uv.x = 褶的相位（圈數；+100 = 外層紗；<0 = 褲腳蕾絲），uv.y = 高度 0 下擺 → 1 腰
  // 抬腿時從膝頭放射的懸垂摺：以膝蓋世界座標為圓心，朝下與兩側散開；uKnee.w = 抬腿程度，uDrape = 身體前方＋1/縮放
  const FOLD = { uKnee: { value: [new GX.Vector4(), new GX.Vector4()] }, uDrape: { value: new GX.Vector4(0, 0, 1, 1) }, uSit: { value: 0 } };
  const foldGL = /* glsl */`uniform vec4 uKnee[2]; uniform vec4 uDrape; uniform float uSit;
    float sitFold(){ if (uSit < .01) return 0.; float th = atan(vO.x, vO.z + .004), y = vO.y, low = smoothstep(.86,.34,y); // 打坐大褶的谷底，相位與 sitWave 一致
      float c = .5+.5*cos(15.*th + 6.2831853*(.42*sin(3.*th+1.3)+.25*sin(5.*th+2.73)+.12*sin(11.*th+4.29)+.16*sin(y*7.+2.*th)));
      float pool = smoothstep(.62,.48,y)*smoothstep(.18,.34,y)*smoothstep(.25,.85,.5+.5*sin(4.*th+1.1+1.3*sin(th))), r = .5+.5*cos(6.2831853*(y*8.5+.30*sin(3.*th)+.18*sin(7.*th+1.)));
      return uSit*max(smoothstep(.55,.02,c)*low, .30*pool*smoothstep(.45,.0,r)); }
    float kneeFold(vec3 p){ float s = 0.; vec3 F = normalize(vec3(uDrape.x, 0., uDrape.z)), R = vec3(F.z, 0., -F.x);
      for (int i = 0; i < 2; i++) { vec4 K = uKnee[i]; if (K.w < .01) continue; vec3 q = (p - K.xyz)*uDrape.w; vec2 a = vec2(dot(q, R), q.y); float r = length(a), t = atan(a.x, -a.y), z = dot(q, F);
        float w = 13.*t + 1.3*sin(t*3.1 + r*4. + float(i)*2.) , c = .5 + .5*cos(w); c = smoothstep(.62, .06, c)*(.72 + .28*sin(t*5.3 + 1.7));
        s = max(s, c*K.w*smoothstep(.045, .13, r)*smoothstep(.66, .20, r)*smoothstep(1.25, .55, abs(t))*smoothstep(-.10, .02, z)); }
      return s; }`;
  const cloth = toon({ name: 'veilsk_cloth', kind: 'silk', tint: 'B', side: GX.DoubleSide, shade: '#d3d3e6', shade2: '#bcbdd8', thr: 0.47, soft: 0.10, bandW: 0.05, recv: 0.55, spec: '#000000', rim: 0.10, line: '#6f6c96', lineW: 0.85, hook: { uniforms: FOLD, fpars: foldGL, shade: /* glsl */`
    if (vUv.x > .5) { float sf = sitFold(); base *= mix(vec3(1.), vec3(.74,.74,.88), sf); lit *= 1. - .35*sf; float kf = kneeFold(vW); base *= mix(vec3(1.), vec3(.76,.76,.89), kf); lit *= 1. - .35*kf; float f = vUv.x, v = vUv.y, c = .5+.5*cos(6.2831853*f), low = smoothstep(.95,.35,v);
      float valley = smoothstep(.55,0.,c), gather = (.5+.5*cos(6.2831853*(f*2.+.3)))*smoothstep(.72,1.,v);
      base *= mix(vec3(1.), vec3(.72,.72,.87), valley*(.70+.30*sin(f*1.93+1.5*sin(f*.71)))*mix(.65,1.,low)*smoothstep(1.04,.80,v+.12*sin(f*2.4)) );
      base *= mix(vec3(1.), vec3(.86,.86,.93), gather*.7);
      base *= mix(vec3(1.), vec3(.93,.93,.985), smoothstep(.55,0.,v));
      base *= 1.-.05*smoothstep(.004,.002,abs(v-.030)) ; }
    if (!gl_FrontFacing) base *= vec3(.80,.80,.90);` } });
  const tulle = toon({ name: 'veilsk_tulle', kind: 'silk', tint: 'Bveil', sheer: true, opacity: 0.50, veil: 0.80, side: GX.DoubleSide, shade: '#dcdcf2', shade2: '#cbcbe8', thr: 0.44, soft: 0.16, bandW: 0.02, spec: '#000000', recv: 0.35, rim: 0.12, line: '#a4a4cf', lineW: 0.55, hook: { uniforms: FOLD, fpars: foldGL, pre: '(uv.x > 50. ? .034 : uv.x >= 0. ? .014 : 0.)', vmain: `if (uv.x >= 0.) { vec4 q2 = projectionMatrix * (pView + vec4(0., 0., uv.x > 50. ? .034 : .014, 0.)); gl_Position.z = q2.z / q2.w * gl_Position.w; }`, /* 薄紗的深度略往前：與內裙的褶子交錯時，內裙不會穿出一道深色 */ shade: /* glsl */`
    float f = vUv.x, v = vUv.y; 
    if (f < 0.) { // 褲腳：細蕾絲邊
      float s = fract(-f), d = abs(s-.5)*2., e = v*7.; float edge = .16+.16*sqrt(max(0.,1.-d*d)); 
      float y0 = .34-edge; if (e < y0) discard;
      float hole = smoothstep(.13,.09,length(vec2((s-.5)*1.0,(e-.62)*.8))) + smoothstep(.10,.06,length(vec2(d-1.,(e-.95)*1.1)));
      float lace = smoothstep(1.28,1.20,e); alpha = mix(.30, .72*(1.-hole*.75), lace); alpha = mix(alpha, .80, smoothstep(.07,.03,abs(e-1.24))); base *= mix(vec3(1.), vec3(.95,.95,.99), lace);
    } else { bool outer = f > 50.; float c = .5+.5*cos(6.2831853*f), fine = .5+.5*sin(f*17.+2.*sin(f*3.1)), low = smoothstep(.9,.2,v);
      float d = mix(.72, 1.25, smoothstep(.35,0.,c)) * mix(.90,1.10,fine) * mix(1.35,.92,smoothstep(1.,.62,v));
      float hem = smoothstep(.013,.008,v);
      if (!outer) { float a = abs(atan(vO.x, vO.z)); d *= mix(.30, 1., max(smoothstep(.30,.62,a), smoothstep(.10,.02,v))); }
      alpha = clamp(alpha*d + hem*.28, 0., .92);
      base *= mix(vec3(1.), vec3(.865,.845,.975), low*.9); base *= mix(vec3(1.), vec3(.80,.80,.93), smoothstep(.45,0.,c)*.8); base = mix(base, base*1.08, hem); base *= mix(vec3(1.), vec3(.80,.80,.92), kneeFold(vW)*.8); float sf = sitFold(); base *= mix(vec3(1.), vec3(.80,.79,.93), sf); alpha = min(.92, alpha*(1.+.25*sf)); }` } });
  const band = toon({ name: 'veilsk_band', kind: 'silk', tint: 'B', side: GX.DoubleSide, shade: '#d3d3e6', shade2: '#bcbdd8', thr: 0.47, soft: 0.10, bandW: 0.05, recv: 0.55, spec: '#000000', rim: 0.10, line: '#6f6c96', lineW: 0.85, hook: { vmain: `{ vec4 q2 = projectionMatrix * (pView + vec4(0., 0., .038, 0.)); gl_Position.z = q2.z / q2.w * gl_Position.w; }`, shade: 'if (!gl_FrontFacing) base *= vec3(.80,.80,.90);' } }); // 腰封、結與飄帶：永遠在薄紗之上
  const skin = toon({ name: 'veil_skin', kind: 'skin', color: PAL.skin });
  const shoe = toon({ name: 'veilsk_shoe', kind: 'cloth', tint: 'Bshoe', shade: '#cfcddd', shade2: '#b9b7cd', soft: 0.07, recv: 0.6, spec: '#1b1b20', gloss: 20, line: '#6d6886', lineW: 0.85 });
  const cMain = lin('#f6f5fb'), cSash = lin('#a9a2de'), cSashL = lin('#c3bdec');

  // ───────────────────────── 4. 布片產生器 ─────────────────────────
  /** C(u,v)→[θ,y]，P(θ,y)→點，v=0 在下擺。每格點記住 (θ,y) 供蒙皮使用 */
  const sheet = (C, P, UV, nu, nv, closedU, mat, lay, opt = {}) => {
    const Q = [], g = kit.grid((u, v) => { const c = C(u, v); Q.push(c); return P(...c); }, nu, nv, { closedU }), U = g.attributes.uv; Q.forEach((c, i) => U.setXY(i, ...UV(...c)));
    const g2 = kit.grid((u, v) => { const c = C(u, v); return sitLayer(lay, ...c, P(...c)); }, nu, nv, { closedU }), sub = (k) => { const a = g.attributes[k].array, b = g2.attributes[k].array; return Float32Array.from(b, (x, i) => x - a[i]); }; // 打坐形狀：位移與法線差
    const e = rig.add(g, mat, { skin: (p, i) => wRing(Q[i][0], Q[i][1], p), morphs: { sit: sub('position') }, ...opt }); e.g.morphAttributes.normal = [new GX.BufferAttribute(sub('normal'), 3)]; return e;
  };
  const Y1 = 1.106, VR = [0, 0.055, 0.17, 0.31, 0.445, 0.56, 0.655, 0.735, 0.804, 0.870, 0.930, 0.980, 1], RV = VR.length - 1, vr = (v) => VR[Math.round(v * RV)]; // 腰臀弧線處列距較密
  { // 內裙：不透明，雙面；腳踝高度
    const l = L[0], hem = (th) => 0.206 + 0.004 * Math.sin(2 * th + 1) - 0.0028 * Math.cos(TAU * phase(l, th));
    sheet((u, v) => { const th = u * TAU; return [th, lerp(hem(th), Y1, vr(v))]; }, (th, y) => layer(l, th, y), (th, y) => [phase(l, th) + 40, clamp((y - 0.206) / 0.9)], 176, RV, true, cloth, 0, { name: 'veilsk_inner', outlineScale: (p) => lerp(0.75, 0.15, smooth(0.5, 1.0, p[1])), color: (p) => mixC(cMain, mixC(cMain, cSash, 0.20), smooth(0.6, 0.15, p[1])), shade: (p) => lerp(1, 0.80, smooth(1.055, 1.10, p[1])) });
  }
  await rest();
  { // 中層薄紗：整圈
    const l = L[1], hem = (th) => 0.158 + 0.007 * Math.sin(3 * th + 0.4) + 0.004 * Math.sin(8 * th) - 0.004 * Math.cos(TAU * phase(l, th));
    sheet((u, v) => { const th = u * TAU; return [th, lerp(hem(th), Y1, vr(v))]; }, (th, y) => layer(l, th, y), (th, y) => [phase(l, th) + 10, clamp((y - hem(th)) / (Y1 - hem(th)))], 144, RV, true, tulle, 1, { name: 'veilsk_tulle1', cast: false, outline: false, renderOrder: 1 });
  }
  // 外層薄紗：前方微開，露出內裙
  await rest();
  const thOpen = table([[0.10, 27 * RAD], [0.40, 24.5 * RAD], [0.70, 24 * RAD], [0.95, 25.5 * RAD], [1.12, 28 * RAD]]);
  {
    const l = L[2], hem = (th) => 0.140 + 0.009 * Math.sin(2 * th + 2.6) + 0.006 * Math.sin(7 * th + 1) - 0.005 * Math.cos(TAU * phase(l, th)) + 0.030 * smooth(0.95, 0.40, Math.min(th, TAU - th));
    const C = (u, v) => { const w = u * 2 - 1, y0 = 0.14, y = lerp(y0, Y1, vr(v)), o = thOpen(y)[0] + 0.030 * smooth(1.0, 0.4, y) * Math.sin(y * 13 + (w > 0 ? 0 : 1.7)), th = lerp(o, TAU - o, u), h = hem(th); return [th, lerp(h, Y1, vr(v))]; };
    sheet(C, (th, y) => { const e = Math.min(th, TAU - th) - thOpen(y)[0], k = 1 - smooth(0.0, 0.16, e); return surf(th, y, l.lay - 0.28 * k * smooth(1.05, 0.7, y), pleat(l, th, y)); }, (th, y) => [phase(l, th) + 110, clamp((y - hem(th)) / (Y1 - hem(th)))], 150, RV, false, tulle, 2, { name: 'veilsk_tulle2', cast: false, outline: false, renderOrder: 2 });
  }

  // ───────────────────────── 5. 腰封與繫帶 ─────────────────────────
  /** 腰身表面外 off 處（沿真正的法線量，前後左右等距；早先用等比放大，兩側會多離開四成） */
  await rest();
  const waist = (th, y, off) => { const [w, zf, zb] = anat.torsoAt(y), zc = (zf + zb) / 2, h = (zf - zb) / 2, s = Math.sin(th), c = Math.cos(th), l = hyp(s / w, c / h), nx = s / w / l, nz = c / h / l; let x = w * s, z = zc + h * c; if (y > 1.10 && c > 0) { const d = anat.bodySDF([x, y, z]); x -= nx * d; z -= nz * d; } return [x + nx * off, y, z + nz * off]; };
  const flat = (g) => { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, 0, 0.5); return g; };
  const beltG = (rows, n) => flat(kit.grid((u, v) => { const r = rows[Math.round(v * (rows.length - 1))], th = u * TAU; return waist(th, r[0] + (r[3] || 0) * Math.sin(th + 0.9), r[1]); }, n, rows.length - 1, { closedU: true }));
  const addBelt = (rows, n, col) => rig.add(beltG(rows, n), band, { name: 'veilsk_belt', skin: 'body', color: () => col, shade: (p, i) => rows[Math.floor(i / (n + 1))][2] });
  // [y, 離身, 明暗, 前後高低差]：腰封貼身 5~6 mm、中段微凹、上下緣捲圓收進布裡；繫帶 8~9 mm，兩道摺
  addBelt([[1.0950, 0.0005, 0.7], [1.0912, 0.0037, 0.85], [1.0920, 0.0054, 0.96], [1.0955, 0.0060, 1], [1.1110, 0.0047, 0.82], [1.1290, 0.0044, 0.75], [1.1430, 0.0046, 0.92], [1.1555, 0.0057, 1], [1.1597, 0.0052, 1], [1.1605, 0.0036, 0.9], [1.1575, 0.0002, 0.7]], 56, cMain);
  addBelt([[1.1175, 0.0040, 0.75], [1.1160, 0.0064, 0.88], [1.1174, 0.0080, 0.97], [1.1205, 0.0087, 1], [1.1245, 0.0084, 0.95], [1.1272, 0.0072, 0.70, 0.0012], [1.1297, 0.0085, 1, 0.0012], [1.1350, 0.0088, 1], [1.1392, 0.0081, 1], [1.1408, 0.0064, 0.92], [1.1395, 0.0040, 0.75]], 56, cSash);

  // 蝴蝶小結與長飄帶
  const strip = (pts, w, up, segs, th = 0.0011) => flat(kit.tube(kit.curve(pts), (t) => [Math.max(w(t), 2e-4), th], { segs, radial: 6, up, section: (a) => { const c = Math.cos(a * TAU), s = Math.sin(a * TAU); return [c, Math.sign(s) * Math.pow(Math.abs(s), 0.6)]; } }));
  const thX = (x, y, lay = 1) => Math.asin(clamp(x / surf(Math.PI / 2, y, lay)[0], -1, 1));
  const ribs = [], RO = 0.018;
  /** 長帶：knot 位置 → 沿外紗表面垂下。(x0→x1, 高度 y1)，ph 波動相位 */
  const longRibbon = (ch, x0, x1, y1, ph, hw, back = false) => {
    const n = 26, kx = back ? 0 : x0 < 0 ? -0.053 : 0.034, pth = [] /* kx：帶頭收進結底下 */, Th = []; for (let i = 0; i <= n; i++) {
      const t = i / n, y = lerp(1.126, y1, t), x = lerp(x0, x1, Math.pow(t, 1.15)) + 0.006 * Math.sin(t * 7 + ph) * t + (kx - x0) * smooth(0.075, 0.02, t), base = thX(x, y), th = back ? Math.PI - base : base; Th.push([th, y]);
      const a = surf(th, y, 1, 0.0105 + 0.0105 * smooth(1.06, 0.7, y) + 0.005 * t * (0.6 + Math.sin(t * 9 + ph))), b = waist(th, y, 0.0105); const k = smooth(1.112, 1.075, y); pth.push([lerp(b[0], a[0], k), y, lerp(b[2], a[2], k)]);
    }
    const c = kit.curve(pth), g = flat(kit.tube(c, (t) => [Math.max(3e-4, hw * lerp(0.40, 1, smooth(0.01, 0.12, t)) * (1 - 0.9 * smooth(0.965, 1, t))), 0.0010], { segs: 30, radial: 6, section: (a) => { const q = Math.cos(a * TAU), s = Math.sin(a * TAU); return [q, Math.sign(s) * Math.pow(Math.abs(s), 0.6)]; }, up: (t, p) => { const s = back ? -1 : 1, tw = 0.75 * Math.sin(t * 8 + ph) * smooth(0.05, 0.5, t); return new V3(p.x * 1.6, 0, p.z + 0.01).normalize().applyAxisAngle(new V3(0, 1, 0), tw * s); } }));
    rig.add(g, band, { name: 'veilsk_ribbon', cast: false, color: (p) => mixC(cSash, cSashL, smooth(1.0, y1, p[1])), outlineScale: 0.8, shade: 1,
      skin: (p) => { const y = p[1]; return top4(mixW(anat.bodyWeights(p), chainW(ch, clamp((1.09 - y) / (1.09 - y1))), smooth(1.095, 1.050, y))); } });
  };
  /** 每條長帶一條骨鏈，關節記住自己貼著的布面座標 (θ, y)，每幀由 follow 貼回裙面 */
  const ribChain = (name, x0, x1, y1, back = false) => {
    const J = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const t = i / 7, y = lerp(1.09, y1, t), b = thX(lerp(x0, x1, Math.pow(t, 1.15)), y); return [back ? Math.PI - b : b, y]; });
    const c = rig.chain(name, 'hips', J.map(([th, y]) => surf(th, y, 1, RO)), { like: 'L_skirt_ribbon', stiffness: 0.17, damping: 0.18, gravity: 0.6, radius: 0.010, wind: 0.8, collide: false }); ribs.push({ c, J }); return c;
  };
  const ribbon = (name, x0, x1, y1, ...o) => longRibbon(ribChain(name, x0, x1, y1, o[2]), x0, x1, y1, ...o);
  const bow = (x, S, m) => {
    const c = waist(Math.asin(x / 0.103), 1.1285, 0.0098), z = c[2], X = (dx) => x + dx * m, loop = (pts, w) => strip(pts.map(([a, y, dz]) => [X(a), y, z + dz + 0.005 * smooth(1.118, 1.085, y)]), (t) => w * (0.45 + 0.55 * Math.sin(Math.PI * clamp(t))), (t, p) => [(p.x - x) * 0.9, (p.y - 1.10) * 0.4, 0.028], 22);
    const wL = (p) => wRing(thX(p[0], Math.min(p[1], 1.09)), p[1], p); // 與結後方的裙面同權重：打坐裙面掀起時結環才不會陷進裙裡
    const o = { name: 'veilsk_bow', color: () => cSash, skin: wL, outlineScale: 0.8 };
    rig.add(loop([[0.001, 1.1275, 0.002], [-0.0075, 1.1130, 0.0075], [-0.0165, 1.0880, 0.0120], [-0.0170, 1.0690, 0.0130], [-0.0100, 1.0625, 0.0130], [-0.0040, 1.0740, 0.0115], [-0.0025, 1.1000, 0.0085], [0.000, 1.1260, 0.0030]], 0.0046), band, o);
    rig.add(loop([[0.000, 1.1285, 0.002], [0.0100, 1.1190, 0.0080], [0.0235, 1.1010, 0.0110], [0.0300, 1.0830, 0.0120], [0.0240, 1.0745, 0.0125], [0.0135, 1.0850, 0.0120], [0.0060, 1.1050, 0.0090], [0.001, 1.1260, 0.0030]], 0.0056), band, o);
    const k = kit.lathe([[0.0001, -0.0062], [0.0040, -0.0052], [0.0058, -0.0015], [0.0058, 0.0018], [0.0040, 0.0054], [0.0001, 0.0064]], [0, 0, 0], 10); rig.add(flat(kit.xf(k, { s: [1, 1, 0.72], r: [0, 0, 0.35 * m], p: [x, 1.1282, z + 0.0035] })), band, { ...o, skin: 'body' });
  };
  bow(-0.053, 'R', 1); bow(0.034, 'L', -1);
  { ribbon('R_veilsk_rib0', -0.0550, -0.084, 0.50, 0.3, 0.0062); ribbon('R_veilsk_rib1', -0.0590, -0.112, 0.565, 2.0, 0.0056);
    ribbon('L_veilsk_rib0', 0.0335, 0.082, 0.505, 1.1, 0.0056); ribbon('L_veilsk_rib1', 0.0400, 0.150, 0.535, 3.0, 0.0062);
    ribbon('veilsk_ribB0', 0.0050, 0.020, 0.300, 0.4, 0.0100, true); ribbon('veilsk_ribB1', -0.0050, -0.012, 0.365, 2.4, 0.0085, true);
    const k = kit.lathe([[0.0001, -0.0085], [0.0070, -0.0070], [0.0088, 0], [0.0070, 0.0072], [0.0001, 0.0088]], [0, 0, 0], 10); rig.add(flat(kit.xf(k, { s: [1, 1, 0.55], p: [0, 1.1285, waist(Math.PI, 1.1285, 0.0105)[2]] })), band, { name: 'veilsk_bow', color: () => cSash, skin: 'body' });
  }

  // ───────────────────────── 6. 腿、襯褲、紗褲腳、鞋（+X 側建模後鏡射）─────────────────────────
  const W0 = (p) => { const k = smooth(0.90, 0.80, p[1]), o = {}; for (const [b, w] of anat.bodyWeights(p)) { if (b.startsWith('R_')) { o[b] = (o[b] || 0) + w * (1 - k); const l = 'L_' + b.slice(2); o[l] = (o[l] || 0) + w * k; } else o[b] = (o[b] || 0) + w; } const f = (o.L_foot || 0) + (o.L_toe || 0); if (f > 0) { const t = smooth(0.026, 0.074, p[2]) * smooth(0.115, 0.050, p[1]); o.L_foot = f * (1 - t); o.L_toe = f * t; } return Object.entries(o).filter((e) => e[1] > 1e-4); };
  const pair = (g, mat, o = {}) => { rig.add(g, mat, { skin: W0, ...o }); rig.add(kit.mirrorX(g), mat, { skin: kit.mirrorSkin(W0), ...o, ...(typeof o.shade === 'function' ? { shade: (p, ...r) => o.shade([-p[0], p[1], p[2]], ...r) } : {}) }); };
  const legP = (th, y, off) => { const [cx, cz, rx, rz] = anat.legAt(y); return [cx + (rx + off) * Math.sin(th), y, cz + (rz + off) * Math.cos(th)]; };
  // 襯褲：從下方看不會空心
  await rest();
  pair(flat(kit.grid((u, v) => { const y = lerp(0.268, 0.965, v), th = u * TAU, p = legP(th, y, 0.0030 + 0.009 * smooth(0.66, 0.3, y) + 0.0016 * Math.sin(th * 5 + y * 9) * smooth(0.62, 0.35, y)); p[0] = Math.max(p[0], -0.004); return p; }, 18, 13, { closedU: true })), cloth, { name: 'veilsk_pants', color: () => cMain, shade: (p) => lerp(0.80, 0.55, smooth(0.5, 0.9, p[1])) });
  rig.add(flat(kit.grid((u, v) => { const y = lerp(0.80, 1.09, v); return waist(u * TAU, y, 0.003 - 0.0025 * smooth(1.02, 1.09, y)); }, 24, 5, { closedU: true })), cloth, { name: 'veilsk_pants', skin: 'body', color: () => cMain, shade: 0.55, outline: false });

  // 腳：腿 + 足跟 + 足背，平滑相接
  const ell = (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = hyp(x, y, z); return (k - 1) * Math.min(...r); }, smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const footSDF = (p) => { const y = clamp(p[1], 0.05, 1), [cx, cz, rx, rz] = anat.legAt(y); let d = (hyp((p[0] - cx) / rx, (p[2] - cz) / rz) - 1) * Math.min(rx, rz); if (p[1] < 0.05) d = hyp(Math.max(d, 0), 0.05 - p[1]); d = smin(d, ell(p, [0.0635, 0.042, -0.040], [0.0180, 0.028, 0.0205]), 0.016); d = smin(d, ell(p, [0.0640, 0.026, 0.014], [0.0230, 0.0215, 0.070]), 0.034); d = smin(d, ell(p, [0.0440, 0.106, -0.031], [0.0050, 0.0075, 0.0080]), 0.012); return smin(d, ell(p, [0.0825, 0.100, -0.037], [0.0050, 0.0075, 0.0080]), 0.012); };
  const FP = [[-0.032, 0.34], [-0.034, 0.24], [-0.034, 0.18], [-0.034, 0.145], [-0.033, 0.120], [-0.030, 0.100], [-0.022, 0.082], [-0.008, 0.066], [0.012, 0.054], [0.034, 0.046], [0.056, 0.041], [0.074, 0.038]], FA = [0, 0, 0, 0.05, 0.16, 0.36, 0.62, 0.90, 1.15, 1.30, 1.40, 1.45]; // 截面中心 (z,y) 與前傾角
  pair(kit.grid((u, v) => {
    const j = Math.round((1 - v) * (FP.length - 1)), [z, y] = FP[j], a = FA[j], th = u * TAU, d = [Math.sin(th), Math.cos(th) * Math.sin(a), Math.cos(th) * Math.cos(a)], o = [0.0635, y, z];
    let lo = 0.004, hi = 0.075; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; footSDF([o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m]) < 0 ? lo = m : hi = m; } { const pz = o[2] + d[2] * lo; return [o[0] + d[0] * lo, Math.max(o[1] + d[1] * lo, pz < 0 ? 0.030 : 0.0185), pz]; } // 不低於鞋墊
  }, 20, FP.length - 1, { closedU: true }), skin, { name: 'veilsk_skin', outlineScale: (p) => (p[1] < 0.088 || (p[1] < 0.118 && p[2] > -0.030) ? 0 : 1) });

  // 紗褲腳：uv.x<0 → 蕾絲
  { const g = kit.grid((u, v) => { const y = lerp(0.128, 0.292, v), th = u * TAU, a = smooth(0.30, 0.14, y); return legP(th, y, 0.0085 + 0.0045 * a + 0.0016 * a * Math.sin(th * 6 + 0.7) + 0.0010 * Math.sin(th * 9 + y * 40)); }, 30, 6, { closedU: true }), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, -1 - U.getX(i) * 18, U.getY(i)); pair(g, tulle, { name: 'veilsk_cuff', cast: false, renderOrder: 0.5, outlineScale: (p) => (p[1] < 0.14 ? 0 : 0.8) }); }

  // 平底布鞋：鞋底輪廓 → 鞋口 之間以貝茲弧拱起。t=0 鞋跟、1 鞋尖
  { const ZH = -0.0765, ZT = 0.1230, NS = 40, HW = table([[0, 0.0262], [0.18, 0.0268], [0.42, 0.0262], [0.68, 0.0338], [0.84, 0.0322], [1, 0.0300]]), CX = table([[0, 0.0635], [0.35, 0.0635], [0.7, 0.0655], [1, 0.0610]]);
    const soleT = table([[-0.080, 0.0265], [-0.030, 0.0235], [0.010, 0.0165], [0.045, 0.0125], [0.095, 0.0128], [0.125, 0.0155]]), soleB = table([[-0.080, 0], [-0.026, 0], [-0.016, 0.0040], [0.012, 0.0038], [0.030, 0], [0.080, 0], [0.105, 0.0022], [0.125, 0.0058]]);
    const plan = (s, o = 0) => { const a = s * TAU, sd = Math.sin(a), q = (1 - Math.cos(a)) / 2, z = lerp(ZH, ZT, q), R1 = 0.027, R2 = 0.036; let e = 1; if (z < ZH + R1) e = Math.sqrt(Math.max(0, 1 - ((ZH + R1 - z) / R1) ** 2)); if (z > ZT - R2) e = Math.min(e, Math.pow(Math.max(0, 1 - ((z - ZT + R2) / R2) ** 2), 0.5)); return [CX(q)[0] + Math.sign(sd) * (HW(q)[0] + o) * e, 0, z + o * Math.cos(Math.PI * (1 - q)) * (1 - e)]; }; // s 0→.5 沿 +X 側
    const mouth = (s) => { const a = s * TAU, sd = Math.sin(a), q = (1 - Math.cos(a)) / 2, z = lerp(-0.0705, 0.0600, q), y = table([[0, 0.0840], [0.10, 0.0790], [0.35, 0.0600], [0.7, 0.0520], [1, 0.0515]])(q)[0]; return [0.0638 + 0.0012 * q + sd * (0.0262 - 0.0012 * q), y, z]; };
    const E = Array.from({ length: NS + 1 }, (_, i) => { const p = plan(i / NS); p[1] = soleT(p[2])[0]; return p; }), O = Array.from({ length: NS + 1 }, (_, i) => mouth(i / NS));
    const up = kit.grid((u, v) => { const i = Math.round(u * NS), e = E[i], o = O[i], q = (1 - Math.cos(u * TAU)) / 2, h = smooth(0.55, 1, q), c = [lerp(e[0], o[0], 0.02) + clamp(Math.sin(u * TAU) * 4, -1, 1) * 0.0036 * (1 - h), lerp(lerp(e[1], o[1], 0.72), o[1] - 0.0125, h), lerp(e[2], o[2], 0.04 * (1 - h) - 0.02 * h)], k = v; return [0, 1, 2].map((n) => (1 - k) ** 2 * e[n] + 2 * k * (1 - k) * c[n] + k * k * o[n]); }, NS, 8, { closedU: true, flip: true });
    pair(up, shoe, { name: 'veilsk_shoe', color: () => lin('#eceaf0'), shade: (p) => lerp(0.86, 1, smooth(0.014, 0.034, p[1] - soleT(p[2])[0] + 0.014)) });
    const pip = kit.tube(kit.curve(O.slice(0, -1), true), 0.0017, { segs: 40, radial: 5, closed: true, up: [0, 1, 0] }); pair(pip, shoe, { name: 'veilsk_shoe', color: () => lin('#f6f4fa'), outlineScale: 0.5 });
    const ink = kit.grid((u, v) => { const o = O[Math.round(u * NS)], k = 1 - 0.10 * v; return [0.0640 + (o[0] - 0.0640) * k, o[1] - 0.030 * v, o[2] * k]; }, NS, 1, { closedU: true }); pair(ink, shoe, { name: 'veilsk_shoe', color: () => lin('#dcd8e4'), shade: 0.7, outline: false });
    const RW = [[-0.004, 0], [0.0004, 0.12], [0.0016, 0.45], [0.0016, 0.80], [0.0010, 0.97], [-0.0012, 1.06]], cS = lin('#d6d2de'), cS2 = lin('#e4e1ea');
    const wall = kit.grid((u, v) => { const [o, k] = RW[Math.round(v * 5)], p = plan(u, o), t = soleT(p[2])[0], b = soleB(p[2])[0]; return [p[0], lerp(b, t, k), p[2]]; }, NS, 5, { closedU: true, flip: true }); pair(kit.smoothCrease(wall, 0.9), shoe, { name: 'veilsk_shoe', color: (p) => (p[1] > soleT(p[2])[0] * 0.78 ? cS2 : cS) });
    pair(kit.grid((u, v) => { const s = v * 0.5, a = plan(s, -0.004), b = plan(1 - s, -0.004), x = lerp(a[0], b[0], u); return [x, soleB(a[2])[0], a[2]]; }, 1, 20, { flip: true }), shoe, { name: 'veilsk_shoe', color: () => cS, shade: 0.7, outline: false });
  }

  await rest();
  drape(ctx, ring, ribs, (th, y) => surf(th, y, 1, RO), (th, y) => { const a = surf(th, y, 1, RO), b = sitAt(th, y, 0.026), k = smooth(1.075, 0.93, y); return a.map((v, i) => lerp(v, b[i], k)); }, wRing, FOLD);
  return { chains: { ring: ring.map((c) => c.name) }, surf, wRing };
}

/** 每幀的布料後處理，依序：
 *  1. clearLegs：物理算完後讓裙片越過腿；膝以上搭在大腿，過膝後順著重力垂下。
 *  2. sit：打坐時裙子順著腰、大腿搭到膝頭，越過膝頭垂落座面，下擺收在花瓣內側。每條鏈在平面上直直走向座緣，布高由「腿臀上緣、蓮座側影」求得，再沿弧長放關節；
 *     裙長遠大於座面，坐下時等比收攏並逐段微調長度（視同堆褶），三層布同時換到 morph「sit」：層層相疊、帶大褶。
 *  3. follow：飄帶關節以「外層紗此刻的實際位置」為底，物理只能把它往外或沿著布面帶動，所以永遠在裙子外面。 */
function drape({ GX, rig, kit }, ring, ribs, skirtAt, sitAt, wRing, FOLD) {
  const { clamp, smooth, lerp } = kit, V3 = GX.Vector3, Q4 = GX.Quaternion, M = ring.length;
  const SEAT = [[0, -0.008], [0.35, -0.008], [0.37, 0.004], [0.405, 0.003], [0.45, -0.030], [0.48, -0.036], [0.51, -0.020], [0.54, 0.002], [0.60, 0.044], [0.64, 0.050], [0.70, 0.016], [0.76, -0.004], [0.90, -0.10]]; // 蓮座側影 (半徑, 高)：蓮蓬面 → 邊緣蓮蕊 → 花瓣內側 → 瓣尖
  const seatY = (r) => { for (let i = 1; i < SEAT.length; i++) if (r <= SEAT[i][0]) { const a = SEAT[i - 1], b = SEAT[i], t = (r - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return -0.1; };
  const SHRINK = 0.70, NR = 48, RIM = 0.66, SL = 3.2, LIFT = 0.007, MARG = 0.022, up = new V3(0, 1, 0);
  // 飄帶關節與其四鄰（用來求切線）的布面座標與蒙皮權重：形變前就固定
  const EPS = 0.05, EY = 0.025, probes = ribs.map(({ J }) => J.map(([th, y]) => [[0, 0], [EPS, 0], [-EPS, 0], [0, EY], [0, -EY]].map(([a, b]) => { const p = skirtAt(th + a, y + b); return { p, s: sitAt(th + a, y + b), w: wRing(th + a, y + b, p) }; })));
  rig.live((keep) => { // keep：調體型會重跑這段，用它接續前一次的動態，布才不會瞬間落下
    const _x = new V3(), _y = new V3(), _z = new V3(), _m = new GX.Matrix4(), side = new V3();
    /** 以 a→b 為 Y 軸、x 為側向的正交座標 */
    const frame = (a, b, x, out) => { const y = _y.copy(b).sub(a).normalize(); _x.copy(x).addScaledVector(y, -x.dot(y)).normalize(); return out.setFromRotationMatrix(_m.makeBasis(_x, y, _z.crossVectors(_x, y))); };
    const R = ring.map((c, i) => {
      const p = c.points, az = Math.atan2(p[0].x, p[0].z), l0 = p.slice(1).map((q, k) => q.distanceTo(p[k])), vs = (n) => Array.from({ length: n }, () => new V3()), qs = () => c.bones.map(() => new Q4());
      return { c, i, az, l0, len: l0.map((l) => l * SHRINK), P: p.map((q) => q.clone()), root: rig.rest[c.parent], parent: rig.map[c.parent], bones: c.bones.map((b) => rig.map[b]), q: qs(), inv: null, h: new Float64Array(NR), ob: new Float64Array(NR), X: new Float64Array(NR), Z: new Float64Array(NR), st: new Float64Array(p.length - 1).fill(1), sj: new Float64Array(p.length), nj: new Int32Array(p.length), off3: vs(p.length), sum: l0.reduce((a, b) => a + b, 0) * SHRINK, ds: 0, nc: 0, d: p.slice(1).map((q, k) => q.clone().sub(p[k])),
        dir: vs(p.length), J: vs(p.length), W: qs(), o: qs(), need: new Float64Array(p.length), al: new Float64Array(p.length), av: new Float64Array(p.length), off: p.map((q) => (q.x - p[0].x) * Math.sin(az) + (q.z - p[0].z) * Math.cos(az)), front: Math.cos(az) > 0.3, pad: 0.009 * (1 - Math.sin(az) ** 6), G: new Float64Array(p.length), U: new V3(), F: new V3(), T: new V3(), E: new V3(), E2: new V3(), Q: new V3(), w: [] };
    });
    const sideOf = (it, get, j, out) => { const a = get(R[(it.i + M - 1) % M]), b = get(R[(it.i + 1) % M]); return out.copy(b[j]).add(b[j + 1]).sub(a[j]).sub(a[j + 1]); };
    for (const it of R) it.inv = it.c.bones.map((_, j) => frame(it.c.points[j], it.c.points[j + 1], sideOf(it, (o) => o.c.points, j, side), new Q4()).invert());
    const legs = ['L_', 'R_'].flatMap((S) => { const m = S === 'L_' ? 1 : -1; return [[S + 'thigh', [0.068, 0.87, 0], [0.069, 0.56, -0.010], 0.071, 0.053, 0.012, 0.023], [S + 'calf', [0.069, 0.56, -0.012], [0.064, 0.13, -0.034], 0.053, 0.036, 0.023, 0.026], [S + 'foot', [0.063, 0.06, -0.045], [0.063, 0.03, 0.095], 0.040, 0.034, 0.014, 0.010]].map(([b, p, q, r0, r1, m0, m1]) => { const k = rig.rest0 ? rig.rest[S + 'thigh'].y / rig.rest0[S + 'thigh'].y : 1; return { b: rig.map[b], a: new V3(p[0] * m, p[1] * k, p[2]).sub(rig.rest[b]), c: new V3(q[0] * m, q[1] * k, q[2]).sub(rig.rest[b]), r0, r1, m0, m1, A: new V3(), D: new V3() }; }); });
    const qR = new Q4(), qI = new Q4(), qP = new Q4(), qW = new Q4(), qT = new Q4(), qS = new Q4(), hq = new Q4(), inv = new GX.Matrix4(), mP = new GX.Matrix4(), v = new V3(), Xa = new V3(1, 0, 0), o = new V3(), pu = new V3(), a0 = new V3(), tmp = new V3(), fall = new V3();
    let k = keep.k || 0, tm = 0, on = null, S = 1, sc = 1, floorY = 0, bell = keep.bell || 0, yaw0 = keep.yaw0 ?? null;

    // ── 1. 讓腿：由腰往下逐段檢查，若這一段（中點與末端）落在腿的內側，就把它朝「自己那一側的外方向」抬起到剛好越過腿面。
    //    每條鏈永遠待在腿的外側（前片在前、側片在側、後片在後）。上段被膝蓋頂起時，下段改以重力為準：布從膝頭垂落，而不是整片往前鼓成圓頂。
    const NJ = ring[0].bones.length, hipsB = rig.map.hips, cap = legs.map((g) => ({ g, A: new V3(), D: new V3(), ax: new V3(), len: 0, foot: /foot/.test(g.b.name) }));
    for (const it of R) for (const n of ['al', 'av', 'G']) it[n] = (keep[n] ||= [])[it.i] ||= it[n];
    for (const it of R) it.w = cap.map(() => ({ w: new V3(), s: new V3(), on: false }));
    /** 點 p 陷入腿外廓多少（>0 = 要再往外）。膠囊依「大腿、小腿、腳」成組：前側的點若已越過大腿上緣，就不必再管折在後面的小腿與腳，布才會貼著大腿走、從膝頭落下 */
    const inside = (it, p) => {
      let m = -1, over = false;
      for (let n = 0; n < cap.length; n++) {
        const part = n % 3; if (!part) over = false; const c = cap[n], W = it.w[n]; if (!W.on || (over && it.front)) continue;
        o.copy(p).sub(c.A); const t0 = o.dot(c.ax), t = clamp(t0, 0, c.len), out = Math.abs(t0 - t), f = t / c.len, r = (lerp(c.g.r0, c.g.r1, f) + lerp(c.g.m0 + it.pad, c.g.m1, f)) * S, la = Math.abs(o.dot(W.s)) / (0.112 * S), e = r * Math.exp(-la * la) * (1 - smooth(0.01 * S, 0.10 * S, out)) - o.dot(W.w);
        if (!part && out < 0.02 * S && t0 > 0.05 * S && e < 0.004 * S) over = true; if (out > 0.10 * S || la > 2) continue; m = Math.max(m, e * (1 - smooth(1.4, 2, la)));
      } return m; };
    const dirAt = (it, d0, a, out) => out.copy(d0).multiplyScalar(Math.cos(a)).addScaledVector(it.T, Math.sin(a));
    const bad = (it, j, a) => { const l = it.l0[j - 1] * S; dirAt(it, it.dir[j], a, it.E); a0.copy(it.Q).addScaledVector(it.E, l); let m = (it.off[j] * (0.98 + (0.055 + 0.36 * bell) * j) - 0.004) * S - tmp.copy(a0).sub(it.J[0]).dot(it.U); if (j === NJ) m = Math.max(m, floorY - a0.y); m = Math.max(m, inside(it, a0)); a0.copy(it.Q).addScaledVector(it.E, l * 0.5); return Math.max(m, inside(it, a0)); };
    const clearLegs = (dt) => {
      hipsB.getWorldQuaternion(hq);
      for (const c of cap) { c.A.copy(c.g.a).applyMatrix4(c.g.b.matrixWorld); c.D.copy(c.g.c).applyMatrix4(c.g.b.matrixWorld).sub(c.A); c.len = c.D.length(); c.ax.copy(c.D).divideScalar(c.len); }
      v.set(0, 0, 1).applyQuaternion(hq); FOLD.uDrape.value.set(v.x, v.y, v.z, 1 / S); // 膝頭放射摺的著色參數
      for (const n of [0, 3]) { const c = cap[n]; FOLD.uKnee.value[n / 3].copy(c.D).add(c.A); const u = FOLD.uDrape.value; FOLD.uKnee.value[n / 3].w = smooth(0.32, 0.80, c.ax.x * u.x + c.ax.z * u.z); }
      for (const it of R) {
        it.parent.getWorldQuaternion(qP); it.J[0].copy(it.c.points[0]).sub(it.root).applyMatrix4(it.parent.matrixWorld); it.Q.copy(it.J[0]);
        for (let j = 0; j < NJ; j++) { it.W[j].copy(qP).multiply(it.bones[j].quaternion); qP.copy(it.W[j]); it.dir[j + 1].copy(it.d[j]).applyQuaternion(it.W[j]).normalize(); } // 第 j+1 段的物理方向
        it.U.set(Math.sin(it.az), 0, Math.cos(it.az)).applyQuaternion(hq); it.U.y = 0; it.U.normalize(); it.F.set(Math.sin(it.az) * 0.38, 0, Math.cos(it.az)).applyQuaternion(hq); it.F.y = 0; it.F.normalize(); // F = 讓開的方向：前後片以前後為主，才不會往兩旁裂開
        cap.forEach((c, n) => { const W = it.w[n]; W.w.copy(it.U).addScaledVector(c.ax, -it.U.dot(c.ax)); pu.copy(up).addScaledVector(c.ax, -c.ax.y); W.w.addScaledVector(pu, c.foot ? 0 : 0.8); const l = W.w.length(); W.on = l > (c.foot ? 0.35 : 0.1); if (W.on) { W.w.divideScalar(l); W.s.crossVectors(c.ax, W.w); } });
        it.lift = 0;
      }
      floorY = rig.root.matrixWorld.elements[13] + S * lerp(-1, 0.115, smooth(0.30, 0.50, hipsB.position.y)); // 蹲低時裙腳不拖進水裡（坐下另由 sit 處理）
      { const y = Math.atan2(v.set(0, 0, 1).applyQuaternion(hq).x, v.z), w = dt > 0 && yaw0 !== null ? Math.abs(Math.atan2(Math.sin(y - yaw0), Math.cos(y - yaw0))) / dt : 0, t = smooth(1.2, 7.5, w); yaw0 = y; bell += (t - bell) * (1 - Math.exp(-dt * (t > bell ? 9 : 2.6))); } // 旋身的離心力：整圈裙襬張成鐘形，停下後慢慢落回
      for (let j = 1; j <= NJ; j++) {
        for (const it of R) {
          const d0 = it.dir[j]; // 掀裙角度的軟上限，再依上段被頂起的程度混向垂落方向
          const cy = clamp(-d0.y, -1, 1), th = Math.acos(cy), A = 0.92; if (th > A) { const t2 = A + (th - A) * 0.3, h = hyp(d0.x, d0.z) || 1e-6; d0.set(d0.x / h * Math.sin(t2), -Math.cos(t2), d0.z / h * Math.sin(t2)); }
          const g = it.G[j] += (smooth(0.15, 0.9, it.lift) * 0.85 * (1 - bell) - it.G[j]) * (1 - Math.exp(-dt * 14)); if (g > 0.001) d0.lerp(fall.copy(it.U).multiplyScalar(0.10).setY(-1).normalize(), g).normalize();
          it.T.copy(it.F).addScaledVector(up, 0.12); it.T.addScaledVector(d0, -it.T.dot(d0)); if (it.T.lengthSq() < 1e-4) it.T.copy(up).addScaledVector(d0, -d0.y); it.T.normalize();
          let a = 0; let m = bad(it, j, 0); if (m > 0) { let lo = 0, best = m, ba = 0; a = 0.16; while (a < 2.2 && (m = bad(it, j, a)) > 0) { if (m < best) { best = m; ba = a; } lo = a; a += 0.16; } if (a >= 2.2) a = ba; else for (let n = 0; n < 5; n++) { const c = (lo + a) / 2; bad(it, j, c) > 0 ? lo = c : a = c; } } it.need[j] = a; }
        for (let pass = 0; pass < 4; pass++) for (const A of R) { const B = R[(A.i + 1) % M]; let e = 0; const la = A.l0[j - 1] * S, lb = B.l0[j - 1] * S; dirAt(A, A.dir[j], A.need[j], A.E); dirAt(B, B.dir[j], B.need[j], B.E); // 兩鏈之間的布面也要越過腿
          for (const f of [0.5, 1]) { A.E2.copy(A.Q).addScaledVector(A.E, la * f); B.E2.copy(B.Q).addScaledVector(B.E, lb * f); for (const h of [0.3, 0.5, 0.7]) e = Math.max(e, inside(h < 0.5 ? A : B, a0.copy(A.E2).lerp(B.E2, h))); }
          if (e > 0) { const g = Math.min(0.2, 0.45 * e / la); A.need[j] = Math.min(2.2, A.need[j] + g); B.need[j] = Math.min(2.2, B.need[j] + g); } }
        for (const it of R) {
          let a = Math.max(it.need[j], 0.52 * (R[(it.i + M - 1) % M].need[j] + R[(it.i + 1) % M].need[j]) / 2); const x = a - it.al[j], sp = Math.min(Math.abs(x) * (x > 0 ? 60 : 22), x > 0 ? 17 : 11) * Math.sign(x), lim = 650 * dt; let av = it.av[j] + clamp(sp - it.av[j], -lim, lim), st = av * dt; if (x * st > 0 && Math.abs(st) > Math.abs(x)) { st = x; av = x / dt; } it.av[j] = av; a = it.al[j] = Math.max(0, it.al[j] + st); /* 速度與加速度有上限、不越過目標：不跳動，也不會把布甩過頭鼓成圓頂 */
          dirAt(it, it.dir[j], a, it.E); it.lift = Math.max(it.lift * 0.9, Math.acos(clamp(-it.E.y, -1, 1)) * smooth(0.1, 0.5, a)); it.Q.addScaledVector(it.E, it.l0[j - 1] * S); v.copy(it.d[j - 1]).applyQuaternion(it.W[j - 1]).normalize(); it.W[j - 1].premultiply(qW.setFromUnitVectors(v, it.E));
        }
      }
      for (const it of R) { it.parent.getWorldQuaternion(qP); for (let j = 0; j < NJ; j++) { it.bones[j].quaternion.copy(qP.invert()).multiply(it.W[j]); qP.copy(it.W[j]); } }
    };

    // ── 2. 打坐
    // 體型滑桿改變腿臀粗細時，遮擋也跟著變；另加臀部，坐下後背面的布才會先順著臀再落到座面
    const fat = (y) => { if (!rig.warp) return 1; const t = [0, 0, 0]; rig.warp.body(0.08, y, 0, t); return Math.max(0.9, 1 + (t[0] / 0.08 - 1) * 0.4); /* 餘裕已含一部分，太厚會淹到搭在膝上的手 */ }, F0 = fat(0.90), F1 = fat(0.35);
    const seatObs = [...legs.map((g, n) => ({ g, r0: g.r0 * (n % 3 ? F1 : F0), r1: g.r1 * F1, A: g.A, D: g.D })), { g: { b: rig.map.hips, a: new V3(-0.045, -0.012, -0.016), c: new V3(0.045, -0.012, -0.016) }, r0: 0.082 * F0, r1: 0.082 * F0, A: new V3(), D: new V3() }];
    /** 腿臀在水平位置 (x,z) 的上緣高度 */
    const legTop = (x, z) => { let y = -1; for (const g of seatObs) { const dx = x - g.A.x, dz = z - g.A.z, dd = g.D.x * g.D.x + g.D.z * g.D.z || 1e-9, t = clamp((dx * g.D.x + dz * g.D.z) / dd), r = g.r0 + (g.r1 - g.r0) * t + MARG, d2 = (dx - g.D.x * t) ** 2 + (dz - g.D.z * t) ** 2; if (d2 < r * r) y = Math.max(y, g.A.y + g.D.y * t + Math.sqrt(r * r - d2)); } return y; };
    let skins = null, calm = 0, sink = 0; const morph = (w) => { // 三層布的 morph 由主網格、深度預繪、描邊共用
      if (!skins) { skins = []; rig.root.traverse((m) => { if (/^veilsk_(inner|tulle[12])/.test(m.name) && m.morphTargetInfluences?.length) skins.push(m); }); } for (const m of skins) m.morphTargetInfluences[0] = w; FOLD.uSit.value = w; };
    const rest = () => { for (const it of R) { it.bones[0].scale.setScalar(1); it.st.fill(1); for (let j = 1; j < it.bones.length; j++) it.bones[j].position.copy(it.d[j - 1]); } morph(0); };
    const hipUp = () => { const m = rig.map.hips.matrixWorld.elements; return m[5] / (Math.hypot(m[4], m[5], m[6]) || 1); }; // 同 skirt.js：伏地不是打坐
    const sit = (dt) => {
      rig.root.getWorldQuaternion(qR); qI.copy(qR).invert(); let down = -1; for (const b of ['L_thigh', 'R_thigh']) { v.set(0, -1, 0).applyQuaternion(rig.map[b].getWorldQuaternion(qW)).applyQuaternion(qI); down = b[0] === 'L' ? v.y : Math.min(down, v.y); }
      const want = smooth(-0.62, -0.12, down) * smooth(0.60, 0.35, rig.map.hips.position.y) * smooth(0.45, 0.80, hipUp()); tm += dt; k += (want - k) * (1 - Math.exp(-dt * 6)); keep.k = k; if (k < 0.004) { sc = 1; if (on !== false) { on = false; rest(); } return 0; }
      const first = !on; on = true; const e = k * k * (3 - 2 * k) * 0.96; sc = 1 + (SHRINK - 1) * e; inv.copy(rig.root.matrixWorld).invert(); morph(e / 0.96);
      for (const o of seatObs) { mP.multiplyMatrices(inv, o.g.b.matrixWorld); o.A.copy(o.g.a).applyMatrix4(mP); o.D.copy(o.g.c).applyMatrix4(mP).sub(o.A); }
      sink = 0.40 * (1 - smooth(0.22, 0.72, want)); // 起身、坐下途中座面還不承重：布順著腿往下垂，不會懸在半空露出小腿
      // (a) 每條鏈在平面上由腰直直走向座緣；先記下沿線的障礙高度
      for (const it of R) {
        const P = it.P[0], n1 = NR - 1; mP.multiplyMatrices(inv, it.parent.matrixWorld); P.copy(it.c.points[0]).sub(it.root).applyMatrix4(mP); const ex = Math.sin(it.az) * RIM, ez = Math.cos(it.az) * RIM; it.ds = hyp(ex - P.x, ez - P.z) / n1;
        for (let n = 0; n < NR; n++) { const x = it.X[n] = lerp(P.x, ex, n / n1), z = it.Z[n] = lerp(P.z, ez, n / n1); it.ob[n] = Math.max(legTop(x, z), seatY(hyp(x, z)) + LIFT - sink); }
      }
      // (b) 兩鏈之間的布也要越過腿：不足的高度依遠近分給兩側
      for (let pass = 0; pass < 2; pass++) for (const A of R) { const B = R[(A.i + 1) % M]; for (let n = 2; n < NR; n++) for (const f of [0.5, 0.25, 0.75]) { const g = 1 - f, d = legTop(A.X[n] * g + B.X[n] * f, A.Z[n] * g + B.Z[n] * f) - A.ob[n] * g - B.ob[n] * f; if (d > 0) { const q = d / (g * g + f * f); A.ob[n] += q * g; B.ob[n] += q * f; } } }
      for (const it of R) {
        const P = it.P, H = it.h, O = it.ob, ds = it.ds; for (let n = 1; n < NR; n++) O[n] = Math.min(O[n], P[0].y - 0.40 * Math.min(n * ds, 0.12)); O[0] = H[0] = P[0].y; let nc = 1; for (let n = 1; n < NR; n++) if (O[n] > seatY(hyp(it.X[n], it.Z[n])) + LIFT + 0.03 - sink) nc = n; // 最外側的支撐（膝、小腿、臀）
        // (c) 腰到支撐點之間像搭著的布（上凸包＋一點下垂），越過支撐點就陡降到座面，再順著花瓣攤開
        for (let a = 0; a < nc;) { let b = a + 1, m = -1e9; for (let n = a + 1; n <= nc; n++) { const t = (O[n] - H[a]) / (n - a); if (t >= m) { m = t; b = n; } } const y0 = H[a], y1 = O[b]; for (let n = a + 1; n <= b; n++) { const t = (n - a) / (b - a); H[n] = Math.max(O[n], lerp(y0, y1, t) - 0.60 * (b - a) * ds * t * (1 - t)); } a = b; }
        for (let n = nc + 1; n < NR; n++) H[n] = Math.max(O[n], H[n - 1] - ds * SL);
        for (let z = 0; z < 5; z++) { let a = H[0]; for (let n = 1; n < NR - 1; n++) { const b = H[n]; H[n] = Math.max(O[n], (a + 2 * b + H[n + 1]) / 4); a = b; } }
        // (d) 沿布線量弧長放關節：第 2 關節靠向膝頭、第 3 關節靠向落地處，折線才會貼著轉角
        const rim = 0.530 + 0.018 * Math.cos(it.az) + 0.018 * Math.sin(it.i * 2.4 + 0.7); let sC = 0, sF = 0, sH = 0, s = 0; for (let n = 1; n < NR; n++) { s += hyp(ds, H[n] - H[n - 1]); if (!sH && hyp(it.X[n], it.Z[n]) >= rim) sH = s; if (n === nc) sC = s; if (!sF && n > nc && H[n] < O[n] + 0.012) sF = s; }
        const S0 = it.sj, len = it.len, trim = clamp((sH || s) / it.sum, 0.76, 1.30) /* 下擺收在花瓣上；多出的長度視同堆褶 */; let c = 0; for (let j = 1; j < P.length; j++) { c += len[j - 1] * trim; S0[j] = c; }
        const d2 = clamp(sC - S0[2], -0.05, 0.05), d3 = clamp(sF - S0[3], -0.05, 0.05); S0[1] += d2 * 0.5; S0[2] += d2; S0[3] += d3; S0[4] += d3 * 0.5; 
        { let j = 1, q = 0; for (let n = 1; n < NR && j < P.length; n++) { const l = hyp(ds, H[n] - H[n - 1]); while (j < P.length && (q + l >= S0[j] || n === NR - 1)) { const f = (S0[j] - q) / l; P[j].set(lerp(it.X[n - 1], it.X[n], f), lerp(H[n - 1], H[n], f), lerp(it.Z[n - 1], it.Z[n], f)); it.nj[j] = n; j++; } q += l; } }
        for (let z = 0; z < 3; z++) for (let j = 1; j < P.length - 1; j++) { let up = 0; const a = P[j], b = P[j + 1], n0 = it.nj[j], n1 = it.nj[j + 1]; for (let n = n0; n < n1; n++) up = Math.max(up, O[n] - lerp(a.y, b.y, (n - n0) / (n1 - n0))); if (up > 0) { a.y += up * 0.6; b.y += up * 0.6; } } // 關節之間的直線也不能切進腿或蓮座
      }
      // (e) 目標形狀以腰為原點做時間平滑：動作中跟得緊，坐定後放慢，呼吸時布面不會細抖
      calm = want > 0.75 ? calm + dt : 0; const ks = first ? 1 : 1 - Math.exp(-dt * 9), kp = first ? 1 : 1 - Math.exp(-dt * lerp(18, 3, smooth(0.9, 2.2, calm)));
      for (const it of R) { for (let j = 1; j < it.P.length; j++) { it.off3[j].lerp(tmp.copy(it.P[j]).sub(it.P[0]), kp); it.P[j].copy(it.P[0]).add(it.off3[j]); } }
      for (const it of R) for (let j = 0; j < it.q.length; j++) { frame(it.P[j], it.P[j + 1], sideOf(it, (o) => o.P, j, side), it.q[j]).multiply(it.inv[j]); it.st[j] += (lerp(1, clamp(it.P[j].distanceTo(it.P[j + 1]) / it.len[j], 0.5, 1.6), e) - it.st[j]) * ks; if (j) it.bones[j].position.copy(it.d[j - 1]).multiplyScalar(it.st[j - 1]); }
      for (const it of R) { it.bones[0].scale.setScalar(sc); it.parent.getWorldQuaternion(qP); for (let j = 0; j < it.bones.length; j++) { const b = it.bones[j]; qW.copy(qP).multiply(b.quaternion); qT.copy(qR).multiply(qS.setFromAxisAngle(Xa, 0.004 * j * Math.sin(tm * 0.9 - j * 0.6 + it.i))).multiply(it.q[j]); qW.slerp(qT, e); qT.copy(qI).multiply(qW); if (first) it.o[j].copy(qT); else it.o[j].rotateTowards(qT, 7 * dt); qW.copy(qR).multiply(it.o[j]); /* 坐下起身時限制轉速，布不會一幀翻過去 */ b.quaternion.copy(qP.invert()).multiply(qW); it.W[j].copy(qW); qP.copy(qW); } }
      return e;
    };

    // ── 3. 飄帶貼著裙面
    const where = new Map(); R.forEach((it) => it.c.bones.forEach((b, j) => where.set(b, [it, j]))); const warpP = (p) => { if (!rig.warp) return new V3(...p); const t = [0, 0, 0]; rig.warp.body(...p, t); return new V3(...t); };
    const B = ribs.map(({ c }, r) => ({ c, bones: c.bones.map((b) => rig.map[b]), parent: rig.map[c.parent], root: rig.rest[c.parent], N: c.bones.length,
      pr: probes[r].map((five) => five.map(({ p, s, w }) => { const q = warpP(p), q2 = warpP(s); return w.map(([b, k]) => { const at = where.get(b), o = at ? at[0].c.points[at[1]] : rig.rest[b]; return { it: at?.[0], j: at?.[1], m: at ? null : rig.map[b], k, v: q.clone().sub(o), dv: q2.clone().sub(q) }; }); })),
      rest: probes[r].map((five) => five.map(({ p }) => warpP(p))), d: c.points.slice(1).map((p, i) => p.clone().sub(c.points[i])), l: c.points.slice(1).map((p, i) => p.distanceTo(c.points[i])), K: c.points.map(() => new V3()), J: c.points.map(() => new V3()), Tu: c.points.map(() => new V3()), dl: c.points.map(() => new V3()), inv: null, sum: c.points.slice(1).reduce((s, p, i) => s + p.distanceTo(c.points[i]), 0), q: c.bones.map(() => new Q4()), f: c.points.map((_, j) => j / c.bones.length) }));
    for (const b of B) b.inv = b.c.bones.map((_, j) => frame(b.c.points[j], b.c.points[j + 1], side.copy(b.rest[j][1]).sub(b.rest[j][2]).add(b.rest[j + 1][1]).sub(b.rest[j + 1][2]), new Q4()).invert());
    let mw = 0; const skinAt = (W, out) => { out.set(0, 0, 0); for (const e of W) { tmp.copy(e.v).addScaledVector(e.dv, mw); if (e.it) tmp.multiplyScalar(S * sc).applyQuaternion(e.it.W[e.j]).add(e.it.J[e.j]); else tmp.applyMatrix4(e.m.matrixWorld); out.addScaledVector(tmp, e.k); } return out; };
    const X = [0, 1, 2, 3, 4].map(() => new V3()), Tv = new V3(), Nn = new V3(), ph = new V3(); let fresh = !keep.dl;
    keep.dl ||= []; keep.q ||= []; B.forEach((b, i) => { b.dl = keep.dl[i] ||= b.dl; b.q = keep.q[i] ||= b.q; });
    const follow = (dt, e) => { mw = e / 0.96;
      for (const it of R) for (let j = 0; j < NJ; j++) it.J[j + 1].copy(it.d[j]).multiplyScalar(S * sc * it.st[j]).applyQuaternion(it.W[j]).add(it.J[j]);
      rig.root.getWorldQuaternion(qR); qI.copy(qR).invert(); const lp = fresh ? 1 : 1 - Math.exp(-dt * 16), free = 1 - e; fresh = false;
      for (const b of B) {
        b.parent.getWorldQuaternion(qP); ph.copy(b.c.points[0]).sub(b.root).applyMatrix4(b.parent.matrixWorld);
        for (let j = 0; j <= b.N; j++) {
          b.pr[j].forEach((W, i) => skinAt(W, X[i])); const Tu = b.Tu[j].copy(X[1]).sub(X[2]).normalize(); Tv.copy(X[4]).sub(X[3]).normalize(); Nn.crossVectors(Tv, Tu).normalize(); Tv.crossVectors(Tu, Nn);
          // 物理位置相對布面的偏移 (側, 外, 下)：外向只准為正，側向與上下有界
          v.copy(ph).sub(X[0]); const f = b.f[j], lim = 0.022 * f * S, soft = (x, m) => m * Math.tanh(x / (m || 1)); v.set(soft(v.dot(Tu), lim) * free, 0.003 * f * S + Math.max(0, soft(v.dot(Nn), 0.020 * f * S)) * free, soft(v.dot(Tv), lim * 0.5) * free);
          b.dl[j].lerp(v, lp); b.K[j].copy(X[0]).addScaledVector(Tu, b.dl[j].x).addScaledVector(Nn, b.dl[j].y).addScaledVector(Tv, b.dl[j].z);
          if (j < b.N) { qP.multiply(b.bones[j].quaternion); ph.addScaledVector(tmp.copy(b.d[j]).applyQuaternion(qP), S); }
        }
        // 沿目標折線以固定長度走：帶子不伸縮，只在布面上滑動，關節處才不會起摺角
        let ln = 0; for (let j = 0; j < b.N; j++) ln += b.K[j].distanceTo(b.K[j + 1]); const fit = lerp(1, clamp(ln / (b.sum * S * sc), 0.6, 1.25), e / 0.96); // 坐下時裙長沿線收放，帶長也跟著，帶尾才不會伸出裙襬懸空
        b.J[0].copy(b.K[0]); for (let j = 0, i = 1; j < b.N; j++) { const l = b.l[j] * S * sc * fit, a = b.J[j]; while (i < b.N && a.distanceTo(b.K[i]) < l) i++; const p = b.K[i - 1], d = tmp.copy(b.K[i]).sub(p), w = o.copy(p).sub(a), A = d.lengthSq() || 1e-9, H = w.dot(d) / A, t = -H + Math.sqrt(Math.max(0, H * H - (w.lengthSq() - l * l) / A)); b.J[j + 1].copy(p).addScaledVector(d, t).sub(a).setLength(l).add(a); }
        b.parent.getWorldQuaternion(qP); b.bones[0].scale.setScalar(sc); b.bones[0].position.copy(b.J[0]).applyMatrix4(mP.copy(b.parent.matrixWorld).invert());
        for (let j = 0; j < b.N; j++) { if (j) b.bones[j].position.copy(b.J[j]).sub(b.J[j - 1]).applyQuaternion(qT.copy(qP).invert()).divideScalar(S * sc); frame(b.J[j], b.J[j + 1], side.copy(b.Tu[j]).add(b.Tu[j + 1]), qW).multiply(b.inv[j]).premultiply(qI); if (lp === 1) b.q[j].copy(qW); else b.q[j].rotateTowards(qW, 15 * dt); qW.copy(qR).multiply(b.q[j]); /* 布面急折時限制轉速 */ b.bones[j].quaternion.copy(qP.invert()).multiply(qW); qP.copy(qW); }
      }
    };
    return (dt) => { S = rig.root.matrixWorld.getMaxScaleOnAxis(); clearLegs(dt); follow(dt, sit(dt)); keep.bell = bell; keep.yaw0 = yaw0; };
  });
}
