// 頭髮：中分簾瀏海、後梳頂髮、兩側垂墜髮圈、花瓣髻、鬢髮、胸前長側髮、後長髮。
// 作法：每一束髮都是一片「透鏡」封閉曲面（lens），由左右兩條邊線決定形狀，貼著頭形包覆，
// 層層交疊 → 外描邊自然形成髮束分線；明暗由 aShade（根部/底面 AO）與混入頭形的法線控制。
import { PAL as P0 } from '../core/palette.js';

export async function build(ctx) {
  const { rest } = ctx; // 讓出畫面：做滿幾毫秒就等下一幀（見 character.js）
  const { GX, rig, kit, anat, toon, canvasTex, chainW, mixW, shared } = ctx, PAL = ctx.PAL || P0;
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
  function lens(surf, nu, nv, { puff = 0.006, under = 0.002, col = 0, ao = () => 1, tint = null, proxy = headN, nk = 0.45, dark = 0, round = 0.62, tipRes = 1, ends = 0, nb = 2, id = 0 } = {}) { // id 0..1：每束的編號，藏在切線長度裡，讓後髮高光逐束錯開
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
      t.normalize().multiplyScalar(1 + id); N.push(n.x, n.y, n.z); T.push(t.x, t.y, t.z); PP.push(pos[k].x, pos[k].y, pos[k].z); sh.push(ao(u, v, top) * (top ? 1 : 0.62)); cl.push(...hairColor(pos[k], tint, dark));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < m; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c); }
    const c = surf(0.5, 0.5), e = surf(0.55, 0.5).p.clone().sub(surf(0.45, 0.5).p).cross(surf(0.5, 0.52).p.clone().sub(surf(0.5, 0.48).p)); if (e.dot(c.n) < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } // 朝向檢查：u×v 需朝外
    const g = new GX.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new GX.Float32BufferAttribute(a, s)); A('position', PP, 3); A('normal', N, 3); A('uv', uv, 2); A('aTan', T, 3); A('color', cl, 3); A('sh', sh, 1); g.setIndex(idx); return g;
  }
  const cHair = new GX.Color(PAL.hair), cTip = new GX.Color(PAL.hairTip), cIn = new GX.Color(PAL.hairShade), rTip = [cTip.r / cHair.r, cTip.g / cHair.g, cTip.b / cHair.b], rIn = [cIn.r / cHair.r, cIn.g / cHair.g, cIn.b / cHair.b];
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

  // 天使環：畫在「靜止座標」的一圈前傾緯線上（不受髮束法線影響，所以是乾淨的一條），沿方位角做細鋸齒；髻與後長髮各有自己較淡的一道
  // 換色修正：髮絲線與暗部只是「較暗的髮色」，不該被當成髮尾色（否則黑髮帶紅、紅髮帶橘）→ 髮尾比例只由頂點色的偏藍程度決定；深色髮再把髮絲線提亮，才看得出一絲一絲
  const recolor = /* glsl */`
    #ifdef USE_TINT
    { float tk = step(vO.y,1.43) * clamp((1.-vC.r/max(vC.b,1e-3) - .07)/.50, 0., 1.);
      base = tex.rgb*uColor*vC * mix(uKt[0],uKt[1],tk) / mix(uKs[0],uKs[1],tk);
      float dk = 1.-smoothstep(.015,.22,dot(uKt[0],vec3(.3,.59,.11))); extra += dk*smoothstep(.04,.35,1.-tex.g)*(uKt[0]*.8+vec3(.030,.031,.036))*mix(.6,1.,lit)*smoothstep(.5,.8,ao); }
    #endif`;
  const ring = { fpars: /* glsl */`
    float saw(float x){ return abs(fract(x)-.5)*2.; }
    float fang(float a){ float s = saw(a); return s*s*(1.35-.35*s); }                 // 尖端細、根部圓：像髮絲而不是鋸齒
    float teeth(float a){ return fang(a)*.60 + fang(a*2.37+.31)*.40; }
    float strip(float d, float up, float dn){ float w = max(fwidth(d),1e-5); return smoothstep(-dn-w,-dn+w,d) * (1.-smoothstep(up-w,up+w,d)); }`, shade: /* glsl */`{
    float hdk = 0., ddk = 0., gv = 1.; vec3 hue = vec3(1.);
    #ifdef USE_TINT
    { vec3 hr = uKt[0]/uKs[0]; hue = mix(hue, hr/max(max(hr.r,hr.g),max(hr.b,1e-3)), .35); float hy = dot(uKt[0],vec3(.3,.59,.11)); hdk = 1.-smoothstep(.015,.40,hy); ddk = 1.-smoothstep(.015,.08,hy); } // 高光帶一點髮色（預設銀髮時恰為 1）
    #endif
    float nv = max(dot(N,V),0.), r1 = 0.; vec3 hd = (vO - vec3(0.,1.585,-.012))/vec3(.105,.122,.118), bd = (vO - vec3(0.,1.688,-.108))/vec3(.062,.050,.050);
    if (vO.y > 1.555 && dot(bd,bd) > 1.75) {
      hd = normalize(hd); float az = atan(hd.x - .06*step(0.,hd.z), hd.z), aa = abs(az), d = dot(hd, vec3(0.,.950,.314)) - .475 - V.y*.10, k = smoothstep(.10,.55,aa) * (1.-smoothstep(1.35,2.05,aa)), q = az*5.2 + d*2.2*sign(az);
      r1 = strip(d, (.018 + .024*teeth(q+.4))*k, (.020 + .074*teeth(q))*k) * step(.02,k);
    } else if (vO.y > 1.655) { bd = normalize(bd); float d = dot(bd, vec3(0.,.907,-.42)) - .50; r1 = .8*strip(d, .02+.05*teeth(atan(bd.x,-bd.z)*4.), .03+.09*teeth(atan(bd.x,-bd.z)*4.+.5)); }
    else if (vO.z < -.05 && vO.y < 1.555) { // 後長髮：一條橫過整片的波浪高光帶。每束是帶子的一節（中央低、兩側微翹、下緣細齒），高度只錯開約 16mm，所以連成一條；束縫由 AO 與描邊切開
      float id = clamp(length(vT)-1.,0.,1.), fu = fract(vUv.x*4.)*2.-1., e = fu*fu, th = atan(vO.x, -.032-vO.z), k = (1.-smoothstep(.85,1.42,abs(th))) * (1.-.45*e*e), q = th*5.5+id*3.;
      float d = vO.y - 1.436 + .016*(id-.5) - .010*e - .010*th*th; r1 = .85*step(.03,k)*strip(d, (.0050+.0035*sin(q*1.7))*k, (.0075+.0200*teeth(q))*k);
      r1 += .30*(1.-hdk)*(1.-hdk)*step(.03,k)*strip(d + .235, .004*k*(1.-e), (.003+.012*teeth(q*1.1+.6))*k*(1.-e)); // 腰際第二道：只留給淺色髮，深色髮上會像污漬
      float up = 1.-smoothstep(1.47,1.55,vO.y); r1 *= smoothstep(.70,.80,ao); gv = mix(1., mix(1.10,.62,e*sqrt(e)) * (1. + .22*(id-.5)), hdk*up); extra += up*lit*vec3(.010,.010,.013)*ddk*(1.-e)*(1.-e)*(.35+1.1*id); } // 深色髮的階調差太小：每束中央略亮、兩側壓暗，束與束才分得開
    extra += vec3(.150,.153,.155) * hue * r1 * smoothstep(.18,.45,nv) * mix(.40,1.,lit) * smoothstep(.60,.80,ao);
    ${recolor}
    base *= gv;
  }` };
  const TONE = { shade: '#d3d6dc', shade2: '#b3b9c5', band: '#f6f7fa' }; // 中性冷銀，只帶一點藍（場景的陰影色還會再偏藍）
  const mat = toon({ name: 'hair', kind: 'hair', spec: '#000000', hook: ring, color: PAL.hair, map, recv: 0, side: GX.DoubleSide, ...TONE }); // 雙面：甩動時髮束若局部翻折，不會露出深色描邊殼
  const matIn = toon({ name: 'hair_inner', kind: 'hair', color: PAL.hair, map, recv: 0, spec: '#000000', rim: 0, side: GX.DoubleSide, hook: { shade: `{${recolor}
}` }, ...TONE });

  // ───────────────────────── 註冊 ─────────────────────────
  const partX = (x, y, z) => x + 0.0105 * Math.exp(-((x / 0.045) ** 2)) * smooth(0.0, 0.05, z) * smooth(1.56, 1.61, y); // 分髮線略偏角色左側（同設定圖）
  const partShift = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, partX(p.getX(i), p.getY(i), p.getZ(i))); return g; };
  const top4 = (f) => (p, i, uv) => { const w = f(p, i, uv).sort((a, b) => b[1] - a[1]).slice(0, 4), t = w.reduce((a, b) => a + b[1], 0); return w.map(([b, k]) => [b, k / t]); }; // rig.add 截成 4 骨後不會重新歸一，這裡先處理
  const put = (g, skin = 'head', o = {}) => rig.add(g, o.mat || mat, { skin: typeof skin === 'function' ? top4(skin) : skin, shade: (p, i) => g.attributes.sh.getX(i), ...o });
  /** 左右一對；skin(p,i,side) 於 +X 側座標求值 */
  const pair = (g, skin = null, o = {}) => { for (const s of [1, -1]) { const q = partShift(s > 0 ? g.clone() : kit.mirrorX(g)); put(q, skin ? (p, i, uv) => skin([Math.abs(p[0]), p[1], p[2]], i, uv, s) : 'head', o); } };
  const aoRoot = (a = 0.75, e = 0.25, edge = 0.12) => (u, v) => lerp(a, 1, smooth(0, e, v)) * (1 - edge * Math.pow(Math.abs(2 * u - 1), 4));

  // ───────────────────────── 0. 頭皮底殼（深色，防止露縫）與分線下的內層髮際 ─────────────────────────
  {
    const flat = (g, k) => { const n = g.attributes.position.count; g.setAttribute('sh', new GX.BufferAttribute(new Float32Array(n).fill(k), 1)); return g; };
    const edge = ease([[0, 1.628], [0.13, 1.625], [0.20, 1.6015], [0.30, 1.6015], [0.42, 1.585], [0.52, 1.545], [0.58, 1.537], [0.66, 1.533], [0.8, 1.528], [1, 1.525]]); // |方位角|/π → 髮際高度
    const g = flat(kit.grid((u, v) => { const th = (u - 0.5) * 2 * Math.PI, y1 = edge(Math.abs(th) / Math.PI), off = 0.0035, top = HC[1] + HR[1] + off, y = lerp(top - 1e-4, y1, Math.pow(v, 1.6)), k = kAt(y, off), low = 1 - 0.12 * smooth(1.56, 1.46, y); return [Math.sin(th) * (HR[0] + off) * k * low, y, HC[2] + Math.cos(th) * (HR[2] + off) * k * low]; }, 32, 9, { closedU: true, flip: true }), 0.72);
    const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, (3.05 + ((U.getX(i) * 5) % 1) * 0.9) / 4, U.getY(i));
    put(g, 'head', { mat: matIn, color: '#c3c8d2', outline: false });
    // 髮際：左右各一道圓滑的小拱（內收的薄髮片），髮絲由分線往外扇開；深處暗、貼近額頭處漸亮，邊緣薄而圓不切齒
    const XC = 0.0105;
    for (const k of [1, -1]) {
      const x = (d) => XC + k * d, up = [F(x(-0.0055), 1.6440, 0.0050), F(x(0.014), 1.6430, 0.0055), F(x(0.030), 1.6340, 0.0060), F(x(0.047), 1.6130, 0.0055)], lo = [F(x(-0.0055), 1.6050, 0.0040), F(x(0.0025), 1.6040, 0.0042), F(x(0.0125), 1.6072, 0.0042), F(x(0.0215), 1.6042, 0.0042), F(x(0.0310), 1.5995, 0.0042), F(x(0.0400), 1.5995, 0.0040), F(x(0.0475), 1.6060, 0.0036)];
      const q = sheet(k > 0 ? up : lo, k > 0 ? lo : up), g = lens(q, 6, 14, { puff: 0.0022, under: 0.0016, nb: 1, nk: 0.55, ao: (u) => { const d = k > 0 ? u : 1 - u; return lerp(0.60, 0.80, smooth(0.45, 0.95, d)); } });
      const U = g.attributes.uv; for (let i = 0; i < U.count; i++) { const u = U.getX(i) * 4, v = U.getY(i); U.setXY(i, (3.03 + (k > 0 ? v : 1 - v) * 0.94) / 4, k > 0 ? 1 - u : u); } // 髮絲方向改為由上往下
      put(g, 'head', { mat: matIn, color: '#cfd4e0', outlineScale: 0.45 });
    }
  }

  // ───────────────────────── 1. 頂髮：由額前扇形向後梳到髻底 ─────────────────────────
  const E0 = curve([V(-0.012, 1.69, 0.058), V(0.012, 1.69, 0.058), V(0.034, 1.675, 0.052), V(0.056, 1.652, 0.044), V(0.074, 1.622, 0.034), V(0.086, 1.592, 0.022), V(0.09, 1.565, 0.012)]);
  const E1 = curve([V(-0.010, 1.695, -0.052), V(0.010, 1.695, -0.052), V(0.028, 1.688, -0.06), V(0.040, 1.672, -0.075), V(0.042, 1.655, -0.088), V(0.036, 1.640, -0.098), V(0.024, 1.628, -0.106)]);
  const crown = (q0, q1, off, sag = 0.01, o = {}) => lens((u, v) => { const q = lerp(q0, q1, u), p = E0(q).lerp(E1(q), v); p.y -= sag * Math.sin(Math.PI * v) * smooth(0, 0.5, q); const f = onHead(p, off); return { p: f, n: headN(f) }; }, 6, 12, { puff: 0.0062, under: 0.003, ao: (u, v) => lerp(1, 0.66, smooth(0.72, 1, v)) * (1 - 0.16 * smooth(0.6, 1, u)), nk: 0.35, ...o });
  put(partShift(lens((u, v) => { const x = (2 * u - 1) * lerp(0.021, 0.017, v), f = onHead(V(x, lerp(1.672, 1.70, smooth(0, 0.4, v)), lerp(0.066, -0.074, v)), 0.0045); return { p: f, n: headN(f) }; }, 6, 12, { puff: 0.0045, under: 0.003, nk: 0.4, ao: (u, v) => lerp(1, 0.66, smooth(0.8, 1, v)) }))); // 正中一束
  pair(crown(0.15, 0.42, 0.0055, 0.002, { puff: 0.005 })); pair(crown(0.38, 0.66, 0.0080, 0.006)); pair(crown(0.62, 0.90, 0.0125, 0.012)); pair(crown(0.84, 1.0, 0.0110, 0.018));

  // ───────────────────────── 2. 垂墜髮圈（太陽穴 → 髻底） ─────────────────────────
  pair(lens(sheet( // 上圈
    [D(0.012, 1.590, 0.014), D(-0.02, 1.583, 0.0215), D(-0.055, 1.588, 0.0225), K(0.062, 1.612, 0.019), K(0.024, 1.648, 0.014)],
    [D(0.012, 1.556, 0.014), D(-0.02, 1.548, 0.0195), D(-0.055, 1.553, 0.0205), K(0.060, 1.580, 0.020), K(0.020, 1.630, 0.015)]), 8, 22, { puff: 0.0060, under: 0.003, ao: (u, v) => lerp(1, 0.62, smooth(0.8, 1, v)) * (1 - 0.28 * smooth(0.55, 1, u)) }));

  // ───────────────────────── 3. 瀏海 ─────────────────────────
  put(partShift(lens(sheet([F(-0.007, 1.650, 0.013), F(-0.013, 1.640, 0.018), F(-0.0085, 1.620, 0.021), F(0, 1.6005, 0.019)], [F(0.007, 1.650, 0.013), F(0.013, 1.640, 0.018), F(0.0085, 1.620, 0.021), F(0, 1.6005, 0.019)]), 6, 12, { puff: 0.004, under: 0.002, col: 2, ao: aoRoot(0.62, 0.45) }))); // 中央小尖
  pair(lens(sheet( // 後片：最外層，尖端壓在髮圈上
    [F(-0.0025, 1.661, 0.009), F(0.020, 1.6785, 0.0105), F(0.045, 1.668, 0.0125), D(0.026, 1.638, 0.0185), D(-0.004, 1.600, 0.0215), D(-0.038, 1.579, 0.0270), D(-0.078, 1.577, 0.0245)],
    [F(-0.0025, 1.656, 0.010), F(0.021, 1.660, 0.016), F(0.045, 1.632, 0.020), D(0.044, 1.590, 0.022), D(0.014, 1.563, 0.022), D(-0.030, 1.5625, 0.0270), D(-0.078, 1.577, 0.0245)]), 8, 32, { ends: 0.55, puff: (v) => lerp(0.006, 0.0085, smooth(0.4, 0.7, v)) * lerp(1, 0.45, smooth(0.72, 1, v)), under: 0.003, ao: (u, v) => lerp(0.7, 1, smooth(0, 0.16, v)) * (1 - 0.24 * smooth(0.6, 1, u) * smooth(0.45, 0.7, v)) }));
  pair(lens(sheet( // 主片：從分線掃過太陽穴 → 繞成下圈 → 收到髻底。下緣前高後低：側面看得到額頭與眉
    [F(-0.0025, 1.658, 0.010), F(0.022, 1.668, 0.014), F(0.046, 1.645, 0.020), D(0.042, 1.605, 0.023), D(0.014, 1.572, 0.022), D(-0.024, 1.562, 0.0195), D(-0.062, 1.566, 0.019), K(0.056, 1.592, 0.022), K(0.022, 1.632, 0.016), K(0.010, 1.652, 0.010)],
    [F(-0.0025, 1.651, 0.011), F(0.020, 1.651, 0.017), F(0.043, 1.618, 0.018), D(0.066, 1.584, 0.0165), D(0.046, 1.553, 0.0170), D(0.019, 1.5325, 0.0215), D(-0.018, 1.5230, 0.0240), D(-0.060, 1.535, 0.0215), K(0.060, 1.566, 0.023), K(0.020, 1.612, 0.017), K(0.006, 1.642, 0.010)]), 10, 42, { ends: 0.5, puff: 0.0075, under: 0.003, ao: (u, v) => lerp(0.75, 1, smooth(0, 0.14, v)) * lerp(1, 0.62, smooth(0.84, 1, v)) * (1 - 0.26 * smooth(0.6, 1, u) * smooth(0.35, 0.6, v)) }));
  pair(lens(sheet( // 前束：緊鄰分線，尖端越過眉尾、停在眼尾上方
    [F(-0.0025, 1.649, 0.012), F(0.018, 1.6575, 0.020), F(0.046, 1.630, 0.024), D(0.066, 1.597, 0.0245), D(0.050, 1.564, 0.0290), D(0.034, 1.5385, 0.0245)],
    [F(-0.0025, 1.642, 0.014), F(0.0125, 1.638, 0.021), F(0.023, 1.612, 0.026), F(0.038, 1.590, 0.023), F(0.0560, 1.566, 0.018), D(0.034, 1.5385, 0.0245)]), 8, 28, { ends: 0.55, puff: 0.0060, under: 0.002, col: 1, ao: aoRoot(0.7, 0.25) }));
  pair(lens(sheet( // 中束：疊在主片下緣，尖端落在耳前
    [F(-0.002, 1.653, 0.011), F(0.021, 1.6640, 0.018), F(0.049, 1.641, 0.026), D(0.046, 1.604, 0.0290), D(0.012, 1.566, 0.0290), D(-0.030, 1.5430, 0.0312)],
    [F(-0.002, 1.648, 0.012), F(0.019, 1.6560, 0.020), F(0.045, 1.629, 0.027), D(0.058, 1.588, 0.0275), D(0.026, 1.5530, 0.0275), D(-0.030, 1.5430, 0.0312)]), 6, 24, { ends: 0.55, puff: 0.0055, under: 0.002, col: 2, ao: (u, v) => lerp(0.75, 1, smooth(0, 0.2, v)) * (1 - 0.18 * smooth(0.6, 1, u)) }));
  const wisp = (pts, w) => put(lens(lockSurf(pts.map((p) => F(...p)), taper(w, 0.35, 0.4, 0.85), (v) => [0, 0.1, 1]), 5, 22, { puff: 0.003, under: 0.0015, col: 2, ao: aoRoot(0.7, 0.3) }));
  wisp([[0.002, 1.650, 0.014], [-0.010, 1.638, 0.025], [-0.0215, 1.610, 0.033], [-0.0265, 1.580, 0.033], [-0.0215, 1.553, 0.026], [-0.0110, 1.533, 0.020]], 0.0064); // 角色右側：較長、尾端回勾
  wisp([[0.016, 1.650, 0.014], [0.027, 1.636, 0.026], [0.038, 1.608, 0.033], [0.0445, 1.576, 0.031], [0.0480, 1.546, 0.025]], 0.0058); // 角色左側
  pair(lens(sheet([F(0.034, 1.640, 0.007), F(0.053, 1.600, 0.008), D(0.046, 1.564, 0.0085), D(0.024, 1.534, 0.012)], [D(0.030, 1.640, 0.007), D(0.004, 1.600, 0.010), D(-0.006, 1.560, 0.012), D(0.000, 1.528, 0.013)]), 5, 8, { puff: 0.003, under: 0.001, col: 1, dark: 0.3, ao: () => 0.7 }), null, { mat: matIn, outline: false }); // 太陽穴內襯
  // ───────────────────────── 4. 鬢角短束 + 胸前長側髮 ─────────────────────────
  const side = {}, tipSide = (p) => 0.72 * smooth(1.40, 1.235, p[1] ?? p.y);
  const bodyZ = (x, y, off) => { const h = anat.hitFront(x, y, off); return h ? h.p[2] : 0.05; };
  // 靜止形：貼著鎖骨與胸前垂下的緩 S（肩前微外、胸側微內、尾端再輕輕外翹）
  const SP = [[0.0785, 1.545, 0.006], [0.0805, 1.50, 0.008], [0.0795, 1.45, 0.020], [0.0800, 1.405, 0.038]].map((p) => V(...p)).concat([[0.0845, 1.358], [0.0835, 1.315], [0.0775, 1.275], [0.0745, 1.248], [0.0790, 1.224]].map(([x, y]) => V(x, y, bodyZ(x, y, 0.017))));
  { const c = curve(SP); for (const [s, n] of [[1, 'L'], [-1, 'R']]) { const pts = Array.from({ length: 6 }, (_, i) => { const p = c(lerp(0.12, 1, i / 5)); return [p.x * s, p.y, p.z]; }); side[n] = rig.chain(`hair_${n}_side`, 'head', pts, { stiffness: 0.16, damping: 0.20, radius: 0.010, gravity: 1.5, wind: 0.25 }); }
    const y0 = c(0.12).y, y1 = SP[SP.length - 1].y; // 下半段部分跟著胸口：轉頭時髮尾留在胸前，不會整束甩向手臂
    const body = (y, s) => { const k = 0.57 * smooth(1.27, 1.37, y); return [['chest', 1 - k], [s > 0 ? 'L_shoulder' : 'R_shoulder', k]]; }; // 近似該處衣服的蒙皮；頭骨在第二節鏈骨出現前就淡出，任一點不超過 4 骨
    side.skin = (p, i, uv, s) => mixW(mixW([['head', 1]], chainW(side[s > 0 ? 'L' : 'R'], (y0 - p[1]) / (y0 - y1)), smooth(1.527, 1.480, p[1])), body(p[1], s), 0.78 * smooth(1.50, 1.355, p[1])); }
  const outSide = (v) => [lerp(0.9, 0.35, smooth(0.1, 0.6, v)), 0.1, lerp(0.45, 1, smooth(0.1, 0.6, v))], px = (p) => V(p.x > 0 ? 0.55 : -0.55, 0.25, 0.8).normalize();
  /** 沿主線取前 k 段，再加上橫向/前後偏移 → 分岔的細縷 */
  const sub = (k, f) => { const c = curve(SP); return Array.from({ length: 9 }, (_, i) => { const t = i / 8, [dx, dz] = f(t); return c(t * k).add(V(dx, 0, dz)); }); };
  const sideO = { nk: 0.3, proxy: px, tint: tipSide, tipRes: 1.3 };
  pair(lens(lockSurf(sub(1, (t) => [-0.002, 0]), taper(0.0150, 0.72, 0.42, 1.0), outSide), 7, 28, { ...sideO, puff: 0.0070, under: 0.003, col: 1, ao: aoRoot(0.6, 0.14) }), side.skin);
  await rest();
  pair(lens(lockSurf(sub(0.90, (t) => [0.011 + 0.005 * t * t, -0.004 + 0.003 * t]), taper(0.0080, 0.7, 0.4, 1.2), outSide), 5, 24, { ...sideO, puff: 0.0045, under: 0.002, col: 2, ao: aoRoot(0.55, 0.16, 0.2) }), side.skin);
  pair(lens(lockSurf(sub(0.84, (t) => [-0.004 - 0.013 * t * t, 0.002 + 0.004 * t]), taper(0.0048, 0.5, 0.5, 1.1), outSide), 3, 20, { ...sideO, puff: 0.0030, under: 0.001, col: 2, ao: aoRoot(0.6, 0.2, 0.1) }), side.skin);
  // 鬢角短束（兩個尖）
  const cheek = {}; for (const [s, n] of [[1, 'L'], [-1, 'R']]) cheek[n] = rig.chain(`hair_${n}_cheek`, 'head', [[0.078 * s, 1.530, 0.044], [0.0755 * s, 1.508, 0.048], [0.066 * s, 1.484, 0.050]], { stiffness: 0.3, damping: 0.2, radius: 0.004, gravity: 0.6, wind: 0.6 });
  const chSkin = (p, i, uv, s) => mixW([['head', 1]], chainW(cheek[s > 0 ? 'L' : 'R'], (1.530 - p[1]) / 0.046), smooth(1.532, 1.512, p[1]));
  const chOut = () => [0.8, 0, 0.6];
  pair(lens(lockSurf([V(0.080, 1.552, 0.034), V(0.082, 1.528, 0.038), V(0.077, 1.506, 0.045), V(0.0615, 1.479, 0.0555)], taper(0.0108, 0.8, 0.30, 1.25), chOut), 5, 16, { puff: 0.004, under: 0.0015, col: 1, nk: 0.2, ao: aoRoot(0.55, 0.45) }), chSkin);
  pair(lens(lockSurf([V(0.083, 1.550, 0.022), V(0.085, 1.526, 0.026), V(0.081, 1.506, 0.033), V(0.0705, 1.486, 0.042)], taper(0.0078, 0.8, 0.30, 1.25), chOut), 4, 14, { puff: 0.0035, under: 0.0015, col: 2, nk: 0.2, ao: aoRoot(0.5, 0.45) }), chSkin);

  // 頸後短髮：耳後到頸側，收成兩個細尖，蓋住頭皮底色的直角下緣
  { const nape = (y, z) => { const a = anat.project([0.075, y, z], 0.0022, anat.headSDF), p = a.p || a; return Array.isArray(p) ? V(...p) : V(p.x, p.y, p.z); };
    for (const [L, R] of [[[[1.552, -0.020], [1.522, -0.026], [1.492, -0.031], [1.462, -0.043]], [[1.552, -0.052], [1.522, -0.055], [1.492, -0.054], [1.462, -0.043]]], [[[1.552, -0.046], [1.520, -0.048], [1.492, -0.050], [1.468, -0.064]], [[1.552, -0.078], [1.520, -0.080], [1.494, -0.078], [1.468, -0.064]]]])
      pair(lens(sheet(R.map((q) => nape(...q)), L.map((q) => nape(...q))), 4, 8, { puff: 0.0022, under: 0.001, nb: 1, col: 1, nk: 0.3, ao: () => 0.74 }), null, { outlineScale: 0.6 }); }

  // ───────────────────────── 5. 後長髮：落在一張以 (s,y) 參數化的髮幕上 ─────────────────────────
  const T = [[1.66, 0.045, -0.101, -0.070], [1.62, 0.070, -0.113, -0.070], [1.57, 0.088, -0.120, -0.044], [1.53, 0.096, -0.124, -0.030], [1.453, 0.108, -0.1354, -0.032], [1.376, 0.116, -0.163, -0.070], [1.328, 0.122, -0.186, -0.094], [1.216, 0.138, -0.244, -0.134], [1.116, 0.152, -0.272, -0.146], [1.04, 0.160, -0.268, -0.140], [0.98, 0.162, -0.246, -0.128], [0.92, 0.158, -0.216, -0.112]];
  const cT = [1, 2, 3].map((k) => { const c = T.map((r) => [r[0], r[k]]).reverse(); return (y) => { let i = 0; y = clamp(y, c[0][0], c[c.length - 1][0]); while (i < c.length - 2 && c[i + 1][0] < y) i++; const a = c[Math.max(0, i - 1)], b = c[i], d = c[i + 1], e = c[Math.min(c.length - 1, i + 2)], h = d[0] - b[0], t = (y - b[0]) / h, m0 = (d[1] - a[1]) / (d[0] - a[0]) * h, m1 = (e[1] - b[1]) / (e[0] - b[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * d[1] + (t3 - t2) * m1; }; });
  const curlAt = (r) => 0.75 * Math.sin(Math.PI * Math.min(1, r * 1.25)) ** 1.5 - 1.7 * r ** 2.4; // 先微微鼓出、尾端向內勾
  const ARC = 1.45, veil = (s, y, o = 0) => { const a = s * ARC, X = cT[0](y), zb = cT[1](y), zf = cT[2](y), n = V(Math.sin(a) * (zf - zb), 0, -Math.cos(a) * X).normalize(); return { p: V(X * Math.sin(a), y, zf + (zb - zf) * Math.cos(a)).addScaledVector(n, o), n }; };
  const NC = 7, Y0 = 1.50, Y1 = 0.955, back = Array.from({ length: NC }, (_, i) => { const s = -0.92 + 1.84 * i / (NC - 1); return rig.chain(`hair_back${i}`, 'head', Array.from({ length: 7 }, (_, j) => veil(s, lerp(Y0, Y1 + 0.03 * Math.abs(s), j / 6)).p.toArray()), { lattice: 'hair_back', order: i, stiffness: 0.10, damping: 0.14, radius: 0.012, gravity: 1, wind: 1 }); });
  const tipBack = (p) => 0.80 * smooth(1.30, 1.00, p.y), bN = (p) => V(p.x / 0.18, 0.25, -0.75).normalize();
  /** s0→s1：根到尾的橫向位置；w 半寬(s 單位)；y0..y1；o 層高；hook 尾端往外側掃的量(s)；lift 尾端離身(+)/內收(-)；gap 上段中分內緣 */
  function backLock({ s0, s1 = s0, w, y0 = 1.65, y1, o = 0, hook = 0, lift = 0, puff = 0.010, nv = 26, nu = 6, col = 1, wave = 0, dark = 0, ao = aoRoot(0.6, 0.22, 0.26), m = mat, nk = 0.36, root = 0.75, peak = 0.5, pw = 0.95, gap = 0, o0 = -0.004, sb = 0, curl = 0, nb = 2, id = 0, ...x }) {
    const W = taper(w, root, peak, pw), at = row((v) => ({ s: lerp(s0, s1, smooth(0, 0.8, v)) + wave * Math.sin(v * 6.5 + s0 * 5) * smooth(0.15, 0.6, v) + hook * smooth(0.62, 1, v) ** 1.5 + gap * Math.exp(-(((v - 0.31) / 0.13) ** 2)) + sb * Math.sin(2 * Math.PI * clamp((v - 0.42) / 0.58)) * smooth(0.40, 0.66, v), w: W(v), y: lerp(y0, y1, v), o: lerp(o0, o, smooth(0, 0.3, v)) + lift * smooth(0.45, 1, v) ** 1.6 + curl * curlAt(clamp((v - 0.52) / 0.48)) }));
    const g = lens((u, v) => { const q = at(v); return veil(q.s + (2 * u - 1) * q.w, q.y, q.o); }, nu, nv, { puff: (v) => puff * lerp(0.4, 1, smooth(0, 0.3, v)), under: puff * 0.35, col, tint: tipBack, proxy: bN, nk, ao, dark, tipRes: 1.25, nb, id });
    const skin = (p) => { const s = clamp((Math.atan2(p[0] / cT[0](p[1]), (cT[2](p[1]) - p[2]) / (cT[2](p[1]) - cT[1](p[1]))) / ARC / 0.92 + 1) / 2) * (NC - 1), a = Math.min(NC - 2, Math.floor(s)), t = (Y0 - p[1]) / (Y0 - Y1); return mixW([['head', 1]], mixW(chainW(back[a], t), chainW(back[a + 1], t), s - a), smooth(1.505, 1.43, p[1])); };
    put(g, skin, { mat: m, ...x });
  }
  // 內層襯底（深）：只到腰上，下半段讓髮束之間透出衣裳
  backLock({ m: matIn, s0: 0, w: 1.0, y0: 1.62, y1: 1.33, o: -0.010, o0: -0.010, puff: 0.001, nu: 14, nv: 10, col: 2, dark: 0.24, ao: () => 0.74, root: 1, peak: 0.94, pw: 1, outline: false });
  for (const [s, y1, h] of [[-0.70, 1.13, -0.06], [-0.36, 1.05, -0.05], [0.02, 1.02, 0.03], [0.36, 1.06, 0.05], [0.70, 1.12, 0.06]]) backLock({ s0: s, w: 0.20, y0: 1.60, y1, o: -0.017, o0: -0.017, hook: h, lift: -0.012, m: matIn, puff: 0.004, nu: 4, nv: 16, dark: 0.18, ao: () => 0.75, root: 0.95, peak: 0.45 });
  // 主束：一條寬的主體 + 兩側較細的稜束，上半段併攏成一束、下三分之一各自 S 彎內勾並分岔成細尖
  const R0 = kit.rng(4127), J = (a) => (R0() * 2 - 1) * a;
  const cluster = (k, { s, w, y1, o, n, hook, curl, sb, gap = 0, dy = 0.05 }) => { for (let i = 0; i < n; i++) {
    const t = [0, -1, 1][i], mid = !i;
    backLock({ s0: (s + t * w * 0.68) * k, s1: (s + t * w * 0.66 + J(0.010)) * k, w: w * (mid ? 0.74 : 0.36) * (1 + J(0.10)), y0: s > 0.8 ? 1.60 : 1.65, o0: s > 0.8 ? -0.016 : s > 0.6 ? -0.013 : -0.005, y1: y1 + (mid ? 0 : dy * (0.4 + R0() * 0.9)) + J(0.012), o: o + (mid ? 0.003 : -0.001) + J(0.001), hook: (hook + t * 0.07 + J(0.03)) * k, curl: curl * (1 + J(0.3)) * (mid ? 1 : 1.25), sb: (sb * (mid ? 1 : 1.2) + J(0.010)) * k, puff: mid ? 0.0105 : 0.0075, nv: 24, nu: mid ? 6 : 3, nb: 1, col: mid ? (s > 0.4 && s < 0.6 ? 0 : 1) : 2, root: 0.95, peak: 0.50, pw: mid ? 1.0 : 1.15, gap: gap * k, id: R0(), outlineScale: 0.9, ao: (u, v) => lerp(0.6, 1, smooth(0, 0.22, v)) * (1 - 0.32 * Math.pow(Math.abs(2 * u - 1), 3)) * (mid ? 1 : 0.94) }); } };
  await rest();
  for (const k of [1, -1]) { const q = k > 0 ? 0 : 1; // 兩側長短略有不同，避免死板對稱
    cluster(k, { s: 0.150, w: 0.150, y1: 0.955 + 0.030 * q, o: 0.004, n: 3, hook: 0.07, curl: 0.020, sb: 0.045, gap: 0.085, dy: 0.075 });
    cluster(k, { s: 0.430, w: 0.165, y1: 1.015 - 0.025 * q, o: 0.007, n: 3, hook: 0.14, curl: -0.012, sb: -0.040, gap: 0.045, dy: 0.080 });
    cluster(k, { s: 0.700, w: 0.150, y1: 0.975 + 0.030 * q, o: 0.003, n: 3, hook: 0.10, curl: 0.022, sb: 0.045, dy: 0.090 });
    cluster(k, { s: 0.905, w: 0.095, y1: 1.095 - 0.030 * q, o: 0.003, n: 2, hook: 0.08, curl: 0.016, sb: -0.035, dy: 0.080 });
    // 上層短束（層次剪）與飄開的細縷
    for (const [s0, s1, w, y0, y1, o, hook, curl, sb, puff, nu, nv, col, root] of [
      [0.29, 0.30, 0.105, 1.57, 1.170, 0.012, 0.13, 0.018, 0.045, 0.0085, 5, 20, 1, 0.5],
      [0.585, 0.60, 0.090, 1.55, 1.225, 0.011, -0.06, 0.020, -0.040, 0.008, 5, 20, 1, 0.5],
      [0.08, 0.09, 0.040, 1.47, 1.085, 0.012, -0.05, 0.016, 0.050, 0.0055, 3, 20, 2, 0.3],
      [0.52, 0.55, 0.038, 1.48, 0.985, 0.010, 0.15, -0.022, -0.050, 0.0055, 3, 20, 2, 0.3],
      [0.84, 0.86, 0.036, 1.48, 1.045, 0.008, 0.12, -0.018, 0.045, 0.005, 3, 20, 2, 0.3]])
      backLock({ s0: s0 * k, s1: (s1 + J(0.02)) * k, w: w * (1 + J(0.08)), pw: 1.1, y0, y1: y1 + J(0.022), o, hook: hook * k, curl, sb: sb * k, puff, nu, nv, nb: 1, col, root, o0: -0.012, id: R0(), outlineScale: (p, _, uv) => 0.85 * smooth(0.12, 0.40, uv[1]) });
  }

  // ───────────────────────── 6. 髮髻：8 瓣月牙 + 盤繞髻底 ─────────────────────────
  await rest();
  const bun = { c: [0, 1.688, -0.108], r: [0.073, 0.047, 0.047] }; shared.hair = { bun: { c: bun.c, r: [0.061, 0.049, 0.049] } }; // 對外提供含隆起的實際外廓
  const bc = V(...bun.c), ax = V(0, 0.42, 0.907).normalize(), upB = V(0, 0.907, -0.42).normalize(), bunN = (p) => { const d = p.clone().sub(bc); d.x *= 0.6; return d.normalize(); };
  // 髮髻 = 一束頭髮對折成環：每瓣繞 X 軸走一圈（側面看是同心弧），兩端在髻底收攏（背面看像花瓣）
  const bunP = (phi, v, k) => { const th = lerp(-2.45, 2.45, v), pin = lerp(1, 0.34, smooth(0.8, 2.45, Math.abs(th))), R = bun.r[1] * Math.pow(Math.max(0.02, Math.cos(phi)), 0.62) * k, x = Math.sin(phi) * bun.r[0] * pin * k; return bc.clone().add(V(x, 0, 0)).addScaledVector(upB, Math.cos(th) * R * lerp(1, 1.18, smooth(1.3, 2.45, Math.abs(th))) - 0.010 * (1 - Math.cos(phi)) - 0.022 * (1 - Math.cos(phi)) * smooth(1.2, 2.45, Math.abs(th))).addScaledVector(ax, -Math.sin(th) * R); };
  const lobe = (phi, w, k, puff) => lens((u, v) => { const p = bunP(phi + (2 * u - 1) * w, v, k), e = bunP(phi, v, k).sub(bc).normalize(); return { p, n: e }; }, 9, 32, { puff, under: 0.004, proxy: bunN, nk: 0.35, col: phi ? 2 : 1, ao: (u, v) => lerp(0.6, 1, smooth(0, 0.28, v)) * lerp(1, 0.66, smooth(0.72, 1, v)) * (1 - 0.15 * Math.abs(2 * u - 1) ** 3) * lerp(1, 0.75, smooth(0.9, 1.4, phi)) });
  put(lobe(0, 0.42, 0.89, 0.0070)); for (const [a, w, k] of [[0.68, 0.33, 0.86], [1.08, 0.20, 0.83]]) pair(lobe(a, w, k, 0.0062));
  // 側面環心：內凹暗面 + 一圈內捲
  pair(lens((u, v) => { const a = -v * Math.PI * 2, q = 0.029 * lerp(1, 0.52, smooth(0.15, -0.75, Math.cos(a))) * u + 1e-4, p = bc.clone().add(V(0.037 + 0.006 * u, 0, 0)).addScaledVector(upB, Math.cos(a) * q - 0.008).addScaledVector(ax, Math.sin(a) * q); return { p, n: V(1, 0, 0) }; }, 3, 20, { nb: 1, puff: 0.0004, under: 0.007, col: 2, dark: 0.25, ao: (u) => lerp(0.42, 0.6, u), proxy: () => V(1, 0, 0), nk: 1 }), null, { mat: matIn, outline: false });
  pair(lens(lockSurf(Array.from({ length: 12 }, (_, i) => { const t = i / 11, a = lerp(-2.6, 2.3, t), q = lerp(0.0185, 0.0100, t); return bc.clone().add(V(0.0435 - 0.016 * Math.abs(2 * t - 1) ** 3, 0, 0)).addScaledVector(upB, Math.cos(a) * q - 0.006).addScaledVector(ax, -Math.sin(a) * q); }), (v) => 0.0056 * Math.max(0, Math.sin(Math.PI * v)) ** 0.55, () => [1, 0, 0]), 4, 22, { puff: 0.0045, under: 0.002, col: 2, nk: 0, ao: () => 0.82 }));
  const coil = (dy, tilt, r, phase) => { const pts = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * Math.PI + phase, e = V(Math.cos(a) * 0.040, 0, 0).addScaledVector(ax, Math.sin(a) * 0.036).addScaledVector(upB, dy + tilt * Math.cos(a)); return bc.clone().addScaledVector(upB, -0.038).add(e); }); const c = curve(pts); return lens((u, v) => { const p = c(v), t = c.tangent(v), n = p.clone().sub(bc.clone().addScaledVector(upB, -0.038 + dy)).normalize(), s = n.clone().cross(t).normalize(); return { p: p.addScaledVector(s, (2 * u - 1) * r * (0.75 + 0.25 * Math.sin(Math.PI * v))), n }; }, 5, 28, { puff: 0.009, under: 0.004, proxy: (p) => p.clone().sub(bc).normalize(), nk: 0.3, col: 1, ao: () => 0.86 }); };
  put(coil(-0.007, 0.005, 0.0135, Math.PI / 2)); put(coil(0.003, -0.006, 0.012, Math.PI / 2 + 0.6));
  { const g = kit.bead([0, 0, 0], 1, 12); g.scale(0.033, 0.040, 0.034); const c = bc.clone().addScaledVector(upB, -0.018); g.translate(c.x, c.y, c.z); g.setAttribute('sh', new GX.BufferAttribute(new Float32Array(g.attributes.position.count).fill(0.6), 1)); put(g, 'head', { mat: matIn, color: '#b9bfcc', outline: false }); } // 髻芯，防露縫

  return { bun: shared.hair.bun, chains: ['hair_L_side', 'hair_R_side', 'hair_L_cheek', 'hair_R_cheek', ...back.map((c) => c.name)] };
}
