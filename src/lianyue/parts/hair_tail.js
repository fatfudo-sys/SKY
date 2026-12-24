// 束冠高馬尾（劍修）：全部頭髮由髮際往後上方梳攏 → 頂後束起，套鏤空雲焰小冠與橫簪，兩條長髮帶隨馬尾飄動。
// 作法：頭髮在「以束髮點為極點」的極座標 (φ 方位, s 測地角) 上排開 → 每束的髮流自然匯向束點；
// 馬尾是沿一條 S 形中心線、以橢圓截面排列的多層髮束。每束同 hair.js 為一片封閉透鏡曲面。
import { PAL as P0 } from '../core/palette.js';

export async function build(ctx) {
  const { rest } = ctx; // 讓出畫面：做滿幾毫秒就等下一幀（見 character.js）
  const { GX, rig, kit, anat, toon, canvasTex, chainW, mixW } = ctx, PAL = ctx.PAL || P0;
  const { lerp, clamp, smooth, ease, curve } = kit, V = (x, y, z) => new GX.Vector3(x, y, z), PI = Math.PI;
  const fn = (f) => (typeof f === 'function' ? f : () => f);

  // ───────────────────────── 頭形 ─────────────────────────
  const HC = [0, 1.585, -0.012], HR = [0.083, 0.100, 0.096], LOW = 0.160;
  const kBack = ease([[1.44, 0.30], [1.465, 0.42], [1.485, 0.56], [1.505, 0.73], [1.53, 0.88], [1.555, 0.965], [1.585, 1]]), kSide = ease([[1.44, 0.62], [1.48, 0.78], [1.51, 0.89], [1.54, 0.96], [1.585, 1]]);
  const kAt = (y, off) => (y > HC[1] ? Math.sqrt(Math.max(1e-4, 1 - ((y - HC[1]) / (HR[1] + off)) ** 2)) : 1);
  const F = (x, y, off) => { const k = kAt(y, off), rx = (HR[0] + off) * k, rz = (HR[2] + off) * k; return V(x, y, HC[2] + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2))); }; // 正面看 (x,y)
  const D = (z, y, off, s = 1) => { const k = kAt(y, off), rx = (HR[0] + off) * k, rz = (HR[2] + off) * k; return V(s * rx * Math.sqrt(Math.max(0, 1 - ((z - HC[2]) / rz) ** 2)), y, z); }; // 側面看 (z,y)
  const headN = (p) => V(p.x / HR[0] ** 2, Math.max(0, p.y - HC[1]) / HR[1] ** 2, (p.z - HC[2]) / HR[2] ** 2).normalize();
  /** 單位方向 → 髮面點與法線；下半部依實際後腦／頸窩收窄 */
  const skull = (d, off) => {
    const h = Math.hypot(d.x, d.z) || 1e-6, ax = d.x / h, az = d.z / h; if (d.y >= 0) { const p = V(d.x * (HR[0] + off), HC[1] + d.y * (HR[1] + off), HC[2] + d.z * (HR[2] + off)); return { p, n: V(d.x / HR[0], d.y / HR[1], d.z / HR[2]).normalize() }; }
    const y = HC[1] + d.y * LOW, b = az < 0 ? az * az : 0, kk = (q) => (az > 0 ? 1 : lerp(kSide(q), kBack(q), b)), k = kk(y), sl = (kk(y + 0.004) - kk(y - 0.004)) / 0.008; return { p: V(ax * (HR[0] * k + off), y, HC[2] + az * (HR[2] * k + off)), n: V(ax, -sl * 0.09 * 0.8, az).normalize() };
  };
  // 極點與極座標：φ=0 朝額頭、π/2 朝角色左側(+X)、π 朝後頸
  const P0d = V(0, 0.87, -0.49).normalize(), E1 = V(0, 0.49, 0.87).normalize(), E2 = V(1, 0, 0);
  const dirAt = (f, s) => P0d.clone().multiplyScalar(Math.cos(s)).addScaledVector(E1, Math.cos(f) * Math.sin(s)).addScaledVector(E2, Math.sin(f) * Math.sin(s));
  const edge = ease([[0, 1.6105], [0.06, 1.6135], [0.14, 1.610], [0.22, 1.600], [0.30, 1.583], [0.38, 1.560], [0.45, 1.538], [0.52, 1.525], [0.575, 1.521], [0.615, 1.492], [0.67, 1.474], [0.80, 1.467], [0.90, 1.473], [1, 1.478]]); // |方位角|/π → 髮際高度
  const HL = Array.from({ length: 91 }, (_, i) => { const f = i / 90 * PI; let s = 0.5; for (; s < 2.9; s += 0.01) { const p = skull(dirAt(f, s), 0).p; if (p.y < edge(Math.atan2(Math.abs(p.x), p.z - HC[2]) / PI)) break; } return s; });
  const sH = (f) => { f = Math.abs(((f + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI) / PI * 90; const i = Math.min(89, Math.floor(f)); return lerp(HL[i], HL[i + 1], f - i); };

  // ───────────────────────── 透鏡髮束（同 hair.js 的作法） ─────────────────────────
  const cHair = new GX.Color(PAL.hair), cTip = new GX.Color(PAL.hairTip), cIn = new GX.Color(PAL.hairShade), rTip = [cTip.r / cHair.r, cTip.g / cHair.g, cTip.b / cHair.b];
  const rIn = new GX.Vector3(cIn.r / cHair.r, cIn.g / cHair.g, cIn.b / cHair.b);
  const hairColor = (k) => [0, 1, 2].map((i) => lerp(1, rTip[i], k));
  // 換色以「離哪個來源色近」判斷 → 底色只能落在 髮色↔髮尾 之間；線稿與暗部一律在換色之後才乘上（uv.x 整數部分＝暗度 0..8）
  const level = (g, k) => { const U = g.attributes.uv, l = Math.round(clamp(k) * 8); if (l) for (let i = 0; i < U.count; i++) U.setX(i, U.getX(i) + l); return g; };
  /** surf(u,v)->{p,n,t?}；t 為沿骨鏈參數（存入 ct 供蒙皮） */
  function lens(surf, nu, nv, { puff = 0.006, under = 0.002, col = 0, ao = () => 1, tint = null, proxy = headN, nk = 0.45, dark = 0, round = 0.62, tipRes = 1, ends = 0, nb = 2, early = 0 } = {}) {
    const vAt = (j) => { const t = j / nv; return early ? lerp(t, t * t, early) : ends ? t - ends * Math.sin(2 * PI * t) / (2 * PI) : 1 - Math.pow(1 - t, tipRes); };
    const pf = fn(puff), ud = fn(under), m = nu + nb, W = m + 1, pos = [], low = [], base = [], uv = [], info = [], idx = [], ct = [];
    const mids = Array.from({ length: nv + 1 }, (_, j) => surf(0, vAt(j)).p.distanceTo(surf(1, vAt(j)).p)), wm = Math.max(...mids);
    for (let j = 0; j <= nv; j++) { const v = vAt(j), tw = Math.pow(clamp(mids[j] / wm), 0.75) * Math.sqrt(clamp(Math.min(v, 1 - v) / 0.05 + 1e-4)); for (let i = 0; i <= m; i++) {
      const top = i <= nu, x = top ? i / nu : (m - i) / nb, u = lerp(x, 0.5 - 0.5 * Math.cos(PI * x), 0.7), w = Math.pow(Math.max(0, 1 - (2 * u - 1) ** 2), round), s = surf(u, v), lo = s.p.clone().addScaledVector(s.n, -ud(v, u) * w * tw);
      pos.push(top ? s.p.clone().addScaledVector(s.n, pf(v, u) * w * tw) : lo); low.push(lo); base.push(s.n); uv.push((col + 0.02 + u * 0.96) / 4, v); info.push([u, v, top]); ct.push(s.t ?? v); } }
    const at = (i, j, P = pos) => P[clamp(j, 0, nv) * W + ((i % m) + m) % m], N = [], T = [], sh = [], cl = [], PP = [], n = V(), t = V(), a = V();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= m; i++) {
      const k = j * W + i, [u, v, top] = info[k], e = i % m; a.copy(at(i + 1, j, e === nu ? low : pos)); a.sub(at(i - 1, j, e === 0 ? low : pos)); if (e === 0) a.copy(at(1, j)).sub(at(1, j, low)); else if (e === nu) a.copy(at(nu - 1, j, low)).sub(at(nu - 1, j));
      t.copy(at(i, j + 1)).sub(at(i, j - 1)); n.crossVectors(a, t);
      if (n.lengthSq() < 1e-16) n.copy(base[k]).multiplyScalar(top ? 1 : -1); n.normalize(); if (n.dot(base[k]) * (top ? 1 : -1) < 0 && Math.abs(2 * u - 1) < 0.9) n.negate();
      if (top && nk) n.lerp(proxy(pos[k], u, v), nk).normalize();
      t.normalize(); N.push(n.x, n.y, n.z); T.push(t.x, t.y, t.z); PP.push(pos[k].x, pos[k].y, pos[k].z); sh.push(ao(u, v, top) * (top ? 1 : 0.62)); cl.push(...hairColor(tint ? tint(pos[k], ct[k]) : 0));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < m; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c); }
    const c = surf(0.5, 0.5), e = surf(0.55, 0.5).p.clone().sub(surf(0.45, 0.5).p).cross(surf(0.5, 0.52).p.clone().sub(surf(0.5, 0.48).p)); if (e.dot(c.n) < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
    const g = new GX.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new GX.Float32BufferAttribute(a, s)); A('position', PP, 3); A('normal', N, 3); A('uv', uv, 2); A('aTan', T, 3); A('color', cl, 3); A('sh', sh, 1); A('ct', ct, 1); g.setIndex(idx); return level(g, dark);
  }
  const row = (f) => { let v0 = -1, r; return (v) => (v === v0 ? r : ((v0 = v), (r = f(v)))); }; // 逐列取樣快取
  /** 中心線 + 半寬 + 朝外方向 */
  function lockSurf(path, width, out) { const c = curve(path), w = fn(width), o = fn(out), at = row((v) => { const T = c.tangent(v), p = c(v), q = o(v, p), n = q.isVector3 ? q.clone() : V(...q), s = n.clone().cross(T).normalize(); return { p, s, n: n.copy(T).cross(s).normalize(), w: w(v) }; }); return (u, v) => { const { p, s, n, w } = at(v); return { p: p.clone().addScaledVector(s, (2 * u - 1) * w), n }; }; }
  const taper = (w, root = 0.6, peak = 0.35, pw = 0.8) => (v) => w * (v < peak ? lerp(root, 1, smooth(0, peak, v)) : Math.pow(Math.max(0, 1 - ((v - peak) / (1 - peak)) ** 2), pw));
  const aoRoot = (a = 0.75, e = 0.25, ed = 0.12) => (u, v) => lerp(a, 1, smooth(0, e, v)) * (1 - ed * Math.pow(Math.abs(2 * u - 1), 4));

  // ───────────────────────── 貼圖：4 欄髮絲線稿（0 梳攏寬束 1 馬尾束 2 細束 3 密髮絲） ─────────────────────────
  const map = canvasTex(2048, 1024, (x, w, h) => {
    x.fillStyle = '#eef0f3'; x.fillRect(0, 0, w, h); const r = kit.rng(4107), cw = w / 4;
    const line = (c, u0, u1, v0, v1, lw, a, bow = 0) => { const n = 40, L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, u = lerp(u0, u1, t) + bow * Math.sin(PI * t), y = h * (1 - lerp(v0, v1, t)), q = lw * Math.sin(PI * Math.pow(t, 0.7)); L.push([c * cw + u * cw - q, y]); R.push([c * cw + u * cw + q, y]); } x.fillStyle = `rgba(104,112,134,${a})`; x.beginPath(); [...L, ...R.reverse()].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.fill(); };
    const soft = (c, u, uw, a) => { const g = x.createLinearGradient((c + u - uw) * cw, 0, (c + u + uw) * cw, 0); g.addColorStop(0, 'rgba(180,187,200,0)'); g.addColorStop(0.5, `rgba(180,187,200,${a})`); g.addColorStop(1, 'rgba(180,187,200,0)'); x.fillStyle = g; x.fillRect((c + u - uw) * cw, 0, 2 * uw * cw, h); };
    soft(0, 0.90, 0.13, .5); soft(0, 0.36, 0.07, .35); soft(1, 0.92, 0.12, .55); soft(2, 0.9, 0.16, .5);
    line(0, 0.16, 0.20, 0.02, 0.86, 3.0, .46, .01); line(0, 0.34, 0.35, 0.10, 1.0, 3.6, .52); line(0, 0.52, 0.50, 0.0, 0.62, 2.6, .42); line(0, 0.68, 0.64, 0.08, 0.98, 3.4, .50, -.01); line(0, 0.84, 0.80, 0.0, 0.70, 2.6, .40); line(0, 0.44, 0.44, 0.50, 1.0, 2, .30);
    line(1, 0.22, 0.30, 0.02, 0.74, 3.2, .42, .02); line(1, 0.42, 0.46, 0.12, 0.95, 4.2, .46, .03); line(1, 0.72, 0.62, 0.22, 0.98, 3.8, .42, -.02); line(1, 0.58, 0.55, 0.0, 0.40, 2.2, .32);
    line(2, 0.45, 0.50, 0.10, 0.80, 3.6, .34);
    for (let i = 0; i < 18; i++) { const u = (i + .5 + (r() - .5) * .6) / 18; line(3, u, u + (r() - .5) * .04, r() * .4, .6 + r() * .4, 2 + r() * 2, .35 + r() * .3); }
  });

  // 天使環：以束髮點為極點的一圈等距線（永遠橫切髮流）；馬尾弧頂與中段另有兩道。深色髮另加沿髮絲的細光，線稿才讀得到
  const ring = { uniforms: { uStrand: { value: map }, uIn: { value: rIn } }, fpars: /* glsl */`
    uniform sampler2D uStrand; uniform vec3 uIn;
    float saw(float x){ return abs(fract(x)-.5)*2.; }
    float teeth(float a){ return saw(a)*.46 + saw(a*2.37+.31)*.32 + saw(a*5.1+.7)*.22; }
    float strip(float d, float up, float dn){ float w = max(fwidth(d),1e-5); return smoothstep(-dn-w,-dn+w,d) * (1.-smoothstep(up-w,up+w,d)); }`, shade: /* glsl */`{
    float lv = floor(vUv.x); vec2 huv = vec2(vUv.x - lv, vUv.y); float lum = dot(base, vec3(.3,.59,.11));
    base *= texture2D(uStrand, huv).rgb * mix(vec3(1.), uIn, lv/8.);
    float nv = max(dot(N,V),0.), r1 = 0.; vec3 hd = (vO - vec3(0.,1.585,-.012))/vec3(.083,.100,.096); float hl0 = length(hd);
    if (vO.y > 1.545 && hl0 < 1.42) {
      hd /= hl0; float cs = dot(hd, vec3(0.,.8713,-.4907)), az = atan(hd.x, dot(hd, vec3(0.,.4907,.8713))), q = az*3.6, d = cs - .335 - V.y*.10;
      float k = 1.-smoothstep(1.55,2.3,abs(az)); r1 = strip(d, (.014 + .040*teeth(q+.4))*k, (.012 + .080*teeth(q))*k) * step(.02,k);
    } else if (vO.z < -.10) {
      float q = vO.x*26.; r1 = .9*strip(vO.y - 1.585 - abs(vO.x)*.25, .008+.020*teeth(q+.3), .010+.036*teeth(q)) + .55*strip(vO.y - 1.335 - vO.x*.3, .004+.010*teeth(q*1.1+.7), .004+.020*teeth(q*1.1));
    }
    float dk = 1.-smoothstep(.03,.30,lum), su = huv.x*4.*9. + .25*sin(vUv.y*9.), id = floor(su), rn = fract(sin(id*12.9898)*43758.5), fs = 1.-abs(fract(su)-.5)*2., wd = fwidth(su); // 深色髮：疏密不一的髮絲細光
    extra += vec3(.026,.029,.037)*dk*smoothstep(.35,.80,fs)*step(.45,rn)*rn*smoothstep(0.,.25,sin(vUv.y*(5.+6.*rn)+rn*30.)+.35)*(1.-smoothstep(.5,1.4,wd))*mix(.3,1.,lit);
    extra += vec3(.016,.018,.024)*dk*lit*smoothstep(.45,.95,nv); // 受光面略帶冷光，黑髮仍有體積
    extra += vec3(.150,.153,.155) * mix(1.,.70,dk) * r1 * smoothstep(.18,.45,nv) * mix(.40,1.,lit) * smoothstep(.60,.80,ao);
  }` };
  const TONE = { shade: '#d3d6dc', shade2: '#b3b9c5', band: '#f6f7fa' };
  const mat = toon({ name: 'htail_hair', kind: 'hair', spec: '#000000', hook: ring, color: PAL.hair, recv: 0, side: GX.DoubleSide, ...TONE });
  const matIn = toon({ name: 'htail_inner', kind: 'hair', hook: { uniforms: ring.uniforms, fpars: 'uniform sampler2D uStrand; uniform vec3 uIn;', shade: 'float lv = floor(vUv.x); base *= texture2D(uStrand, vec2(vUv.x-lv, vUv.y)).rgb * mix(vec3(1.), uIn, lv/8.);' }, color: PAL.hair, recv: 0, spec: '#000000', rim: 0, side: GX.DoubleSide, ...TONE });
  const top4 = (f) => (p, i, uv) => { const w = f(p, i, uv).sort((a, b) => b[1] - a[1]).slice(0, 4), t = w.reduce((a, b) => a + b[1], 0); return w.map(([b, k]) => [b, k / t]); };
  const put = (g, skin = 'head', o = {}) => rig.add(g, o.mat || mat, { skin: typeof skin === 'function' ? top4(skin) : skin, shade: (p, i) => g.attributes.sh.getX(i), ...o });
  const flatSh = (g, k) => { g.setAttribute('sh', new GX.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; };

  // ───────────────────────── 1. 內層髮殼 + 梳攏髮束 ─────────────────────────
  const sEnd = 0.17, sweep = (f, v) => -0.34 * Math.sign(f) * smooth(0.75, 1.55, Math.abs(f)) * (1 - smooth(1.75, 2.75, Math.abs(f))) * Math.pow(1 - v, 1.6); // 耳上：髮根往前倒，先向後掃再往上收
  {
    const g = flatSh(kit.grid((u, v) => { const f = (u - 0.5) * 2 * PI; return skull(dirAt(f, lerp(0.05, sH(f) + 0.022 - 0.034 * smooth(1.42, 1.62, Math.abs(f)) * (1 - smooth(2.45, 2.7, Math.abs(f))), v)), 0.0034).p.toArray(); }, 40, 9, { closedU: true, flip: false }), 0.72);
    const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, (3.04 + ((U.getX(i) * 8) % 1) * 0.92) / 4, U.getY(i)); put(level(g, 0.5), 'head', { mat: matIn, outline: false });
  }
  /** 一束由髮際 → 束點：fc 方位、w 半寬(弧度)、o 層高、pt 根部尖細程度、dS 根部超出髮際的弧度、bend 弧線 */
  function comb(fc, w, { o = 0.010, pt = 0.06, dS = 0.035, bend = 0.10, puff = 0.0055, nu = 6, nv = 15, col = 0, ro = 0.0048, v1 = 1, sway = 0, sink = 0, sw = 1, ao = null, ...x } = {}) {
    const at = row((v) => { const k = lerp(pt, 1, Math.pow(clamp(v / 0.34), 0.62)), b = bend * Math.sin(fc) * Math.sin(PI * Math.pow(v, 0.8)) + sway * Math.sin(PI * v) + sw * sweep(fc, v); return { k, b, off: lerp(ro, o, smooth(0, 0.38, v)) + (sink ? -sink * smooth(0.35, 0.95, v) : 0.006 * smooth(0.72, 1, v)) }; });
    const s0 = sH(fc + sw * sweep(fc, 0)) + dS;
    put(lens((u, v) => { const { k, b, off } = at(v), f = fc + b + (2 * u - 1) * w * k, s = lerp(lerp(sH(f) + dS, s0, 0.6 * (1 - smooth(0, 0.35, v))), sEnd, v * v1); return skull(dirAt(f, s), off); }, nu, nv, { puff: (v) => puff * lerp(0.35, 1, smooth(0, 0.35, v)), under: 0.003, nb: 1, col, nk: 0.55, ends: 0.35, ao: ao || ((u, v) => lerp(0.88, 1, smooth(0, 0.22, v)) * lerp(1, 0.62, smooth(0.80, 1, v)) * (1 - 0.16 * Math.abs(2 * u - 1) ** 3)), ...x }), 'head', x.o2 || {});
  }
  // 底層寬束：前 → 側 → 後，左右各半，層高略有交錯
  comb(0.03, 0.26, { o: 0.0105 });
  await rest();
  for (const k of [1, -1]) for (const [f, w, o, b] of [[0.44, 0.28, 0.0085, 0.10], [0.88, 0.28, 0.0110, 0.16], [1.30, 0.26, 0.0085, 0.24], [1.68, 0.26, 0.0105, 0.26], [2.06, 0.24, 0.0080, 0.22], [2.42, 0.22, 0.0100, 0.16], [2.78, 0.22, 0.0078, 0.08]]) comb((f + (k < 0 ? 0.03 : 0)) * k, w, { o, bend: b });
  comb(PI, 0.20, { o: 0.0098, bend: 0 });
  // 上層窄束：打破分塊、強調梳痕，根部尖
  await rest();
  for (const k of [1, -1]) for (const [f, w, o, b, dS] of [[0.24, 0.075, 0.0135, 0.10, -0.02], [0.66, 0.085, 0.0140, 0.14, -0.05], [1.10, 0.080, 0.0145, 0.22, 0.0], [1.50, 0.085, 0.0140, 0.28, 0.02], [1.90, 0.075, 0.0135, 0.26, 0.0], [2.26, 0.075, 0.0130, 0.20, 0.03], [2.62, 0.070, 0.0125, 0.12, 0.02], [2.96, 0.06, 0.0125, 0.05, 0.05]]) comb((f + (k < 0 ? -0.05 : 0)) * k, w, { o, bend: b, dS, pt: 0.05, nu: 3, nv: 14, col: 2, puff: 0.0042, outlineScale: 0.8 });

  // 髮際：一整圈細髮尖，把底殼與頭皮的邊界收成自然的髮根（後頸處較長，像碎髮）
  await rest();
  { const r = kit.rng(733), N = 92; for (let i = 0; i < N; i++) { const f = (i + 0.5 + (r() - 0.5) * 0.6) / N * 2 * PI - PI, a = Math.abs(f), nape = smooth(2.1, 2.6, a), ear = smooth(1.45, 1.6, a) * (1 - smooth(1.9, 2.1, a)), s0 = sH(f) + lerp(0.052, 0.100, nape * r()) * (0.7 + 0.6 * r()) - 0.02 * ear, l = lerp(0.24, 0.30, r()), w = lerp(0.040, 0.026, smooth(1.2, 2.2, a)) * (0.8 + 0.5 * r()), df = (r() - 0.5) * 0.06, bk = 0.05 * Math.sin(f); if (a > 1.40 && a < 2.02) continue; // 耳上由梳攏髮束的尖端自己收邊
    put(lens((u, v) => skull(dirAt(f - (sweep(f, 0) - sweep(f, v * 0.45)) + bk * v + df * (1 - v) + (2 * u - 1) * w * Math.pow(v, 0.7), s0 - l * v), lerp(0.0020, 0.0052, smooth(0, 0.6, v))), 2, 5, { nb: 1, puff: 0.0012, under: 0.0004, col: 2, ao: () => 0.88, dark: [0.125, 0.25, 0.19][i % 3] }), 'head', { mat: matIn, outlineScale: 0.25 }); } }

  await rest();
  for (const k of [1, -1]) for (const [f, w, o] of [[1.40, 0.10, 0.0070], [1.56, 0.11, 0.0064], [1.74, 0.11, 0.0070], [1.92, 0.10, 0.0062], [2.08, 0.10, 0.0068]]) comb(f * k, w, { o, bend: 0.20, dS: 0.055, pt: 0.02, nu: 3, nv: 9, col: 2, puff: 0.0035, v1: 0.42, sink: 0.012, outlineScale: 0.6 });
  for (const k of [1, -1]) for (const [f, w, o, dS] of [[1.13, 0.17, 0.0060, 0.235], [2.10, 0.10, 0.0062, 0.05], [2.24, 0.11, 0.0070, 0.10], [2.38, 0.11, 0.0062, 0.11], [2.52, 0.10, 0.0068, 0.08]]) comb(f * k, w, { o, sw: 0, bend: 0.10, dS, pt: 0.02, nu: 3, nv: 9, col: 2, puff: 0.0035, v1: 0.42, sink: 0.012, outlineScale: 0.6 }); // 太陽穴內襯、耳後
  // 後頸與耳後垂下的幾縷碎髮
  for (const [f, l, w, dx] of [[2.55, 0.040, 0.0030, 0.006], [2.86, 0.030, 0.0024, -0.004], [-2.98, 0.034, 0.0026, 0.005], [-2.62, 0.046, 0.0032, -0.006]]) { const a = skull(dirAt(f, sH(f) - 0.30), 0.0075), b = skull(dirAt(f, sH(f) - 0.04), 0.0072), e = b.p.clone().addScaledVector(b.n, 0.003), pts = [a.p, b.p, V(e.x + dx * 0.3, e.y - l * 0.5, e.z + 0.004), V(e.x * 0.92 + dx, e.y - l, e.z + 0.012)];
    put(lens(lockSurf(pts, taper(w, 0.3, 0.45, 1), () => b.n), 3, 14, { nb: 1, puff: 0.0020, under: 0.0008, col: 2, nk: 0.3, ao: () => 0.92 }), 'head', { outlineScale: 0.6 }); }

  // ───────────────────────── 2. 瀏海（空氣感分股）與鬢髮 ─────────────────────────
  const fr = (pts, w, o = {}) => { const { root = 0.35, peak = 0.40, pw = 0.95, ...x } = o; put(lens(lockSurf(pts.map((p) => (p.isVector3 ? p : F(...p))), taper(w, root, peak, pw), (v, p) => headN(p)), x.nu || 5, x.nv || 20, { nb: 1, ends: 0.4, puff: 0.0045, under: 0.0018, col: 1, ao: aoRoot(0.72, 0.28), nk: 0.35, ...x }), 'head', { outlineScale: 0.9 }); };
  // 全程用極座標：根部順著梳攏方向由頂髮浮出（彼此相疊成一片），過髮際後逐漸外撇、尖端分開 → 髮流從束點一路連到髮尖
  const bang = (q, w, o = {}) => { const c = curve(q.map((a) => V(...a))); fr(Array.from({ length: 12 }, (_, i) => { const p = c(i / 11); return skull(dirAt(p.x, p.y), p.z).p; }), w, { root: 0.62, peak: 0.48, pw: 0.9, ...o }); };
  // 角色左側（+X）
  bang([[0.66, 0.90, 0.0085], [0.78, 1.28, 0.0180], [0.96, 1.72, 0.0210], [1.10, 2.08, 0.0180], [1.16, 2.34, 0.0110]], 0.0150);
  bang([[0.34, 0.90, 0.0085], [0.42, 1.28, 0.0195], [0.60, 1.72, 0.0235], [0.80, 2.02, 0.0220], [0.93, 2.17, 0.0180]], 0.0148);
  bang([[0.10, 0.92, 0.0085], [0.14, 1.28, 0.0200], [0.26, 1.70, 0.0245], [0.42, 1.98, 0.0235], [0.52, 2.12, 0.0200]], 0.0112);
  // 角色右側（-X）
  bang([[-0.70, 0.90, 0.0085], [-0.84, 1.28, 0.0180], [-1.02, 1.72, 0.0215], [-1.14, 2.10, 0.0180], [-1.18, 2.40, 0.0105]], 0.0155);
  bang([[-0.42, 0.90, 0.0085], [-0.52, 1.28, 0.0195], [-0.72, 1.74, 0.0235], [-0.92, 2.05, 0.0215], [-1.02, 2.20, 0.0170]], 0.0150);
  bang([[-0.16, 0.90, 0.0085], [-0.22, 1.28, 0.0205], [-0.38, 1.72, 0.0250], [-0.56, 2.02, 0.0235], [-0.63, 2.18, 0.0190]], 0.0132);
  bang([[0.02, 0.92, 0.0090], [-0.01, 1.28, 0.0215], [-0.09, 1.70, 0.0275], [-0.12, 2.05, 0.0265], [-0.04, 2.34, 0.0205]], 0.0094);
  // 夾在其間的細縷
  for (const q of [[[0.24, 1.0, 0.012], [0.27, 1.35, 0.021], [0.40, 1.75, 0.026], [0.60, 2.08, 0.024]], [[-0.30, 1.0, 0.012], [-0.35, 1.35, 0.021], [-0.52, 1.75, 0.0265], [-0.78, 2.12, 0.024]], [[0.07, 1.0, 0.013], [0.08, 1.35, 0.021], [0.10, 1.72, 0.0265], [0.19, 2.03, 0.024]], [[0.54, 1.0, 0.012], [0.62, 1.35, 0.021], [0.84, 1.80, 0.0245], [1.04, 2.18, 0.020]]]) bang(q, 0.0044, { col: 2, nu: 3, nv: 18, puff: 0.003, root: 0.3 });

  // 鬢髮：由太陽穴垂到鎖骨下，前緣貼臉頰外側，不碰臉
  const bodyZ = (x, y, off) => { const h = anat.hitFront(x, y, off); return h ? h.p[2] : 0.05; }, side = {};
  const SP = [[1.12, 1.18, 0.008], [1.20, 1.45, 0.0150], [1.25, 1.72, 0.0165], [1.265, 1.98, 0.0135]].map(([a, b, o]) => skull(dirAt(a, b), o).p).concat([[0.0865, 1.490, 0.0390], [0.0820, 1.44, 0.0465], [0.0800, 1.395, 0.0580]].map((p) => V(...p))).concat([[0.0835, 1.352], [0.0815, 1.312], [0.0760, 1.280]].map(([x, y]) => V(x, y, bodyZ(x, y, 0.024))));
  { const c = curve(SP); let v0 = 0; while (c(v0).y > 1.530) v0 += 0.01; for (const [s, n] of [[1, 'L'], [-1, 'R']]) { const pts = Array.from({ length: 6 }, (_, i) => { const p = c(lerp(v0, 1, i / 5)); return [p.x * s, p.y, p.z]; }); side[n] = rig.chain(`htail_${n}_side`, 'head', pts, { like: `hair_${n}_side`, stiffness: 0.16, damping: 0.20, radius: 0.017, gravity: 1.5, wind: 0.3 }); }
    const y0 = c(v0).y, y1 = SP[SP.length - 1].y, body = (y, s) => { const k = 0.57 * smooth(1.27, 1.37, y); return [['chest', 1 - k], [s > 0 ? 'L_shoulder' : 'R_shoulder', k]]; };
    side.skin = (s) => (p) => mixW(mixW([['head', 1]], chainW(side[s > 0 ? 'L' : 'R'], (y0 - p[1]) / (y0 - y1)), smooth(1.527, 1.480, p[1])), body(p[1], s), 0.86 * smooth(1.48, 1.35, p[1])); }
  const outSide = (v) => [lerp(0.95, 0.35, smooth(0.35, 0.75, v)), lerp(0.55, 0.1, smooth(0, 0.35, v)), lerp(0.40, 1, smooth(0.35, 0.75, v))];
  const sub = (k, f) => { const c = curve(SP); return Array.from({ length: 9 }, (_, i) => { const t = i / 8, [dx, dz] = f(t); return c(t * k).add(V(dx, 0, dz)); }); };
  const tipSide = (p) => 0.60 * smooth(1.42, 1.28, p.y);
  await rest();
  for (const s of [1, -1]) {
    const m = (g) => (s > 0 ? g : kit.mirrorX(g)), px = () => V(0.55, 0.25, 0.8).normalize(), sk = side.skin(s), so = { nk: 0.3, proxy: px, tint: tipSide, tipRes: 1.3 };
    put(m(lens(lockSurf(sub(1, () => [0, 0]), taper(0.0125, 0.45, 0.42, 1.0), outSide), 6, 32, { ...so, puff: 0.0060, under: 0.0025, col: 1, ao: aoRoot(0.66, 0.16) })), sk);
    put(m(lens(lockSurf(sub(s > 0 ? 0.80 : 0.86, (t) => [0.005 * t + 0.008 * t * t, -0.012 * smooth(0.1, 0.5, t) + 0.004 * t]), taper(0.0074, 0.25, 0.45, 1.1), outSide), 4, 26, { ...so, puff: 0.0042, under: 0.002, col: 2, ao: aoRoot(0.6, 0.18, 0.2) })), sk);
    put(m(lens(lockSurf(sub(s > 0 ? 0.70 : 0.62, (t) => [-0.002 - 0.009 * t * t, 0.006 + 0.003 * t]), taper(0.0048, 0.25, 0.5, 1.1), outSide), 3, 22, { ...so, puff: 0.0028, under: 0.001, col: 2, ao: aoRoot(0.66, 0.2, 0.1) })), sk);
  }

  // ───────────────────────── 3. 馬尾 ─────────────────────────
  const O = skull(P0d, 0.0125).p, A = V(0, 0.90, -0.43).normalize(), FW = V(0, 0.43, 0.90).normalize(); // 束點、束軸、束軸正前
  const onAxis = (h) => O.clone().addScaledVector(A, h);
  const PC = curve([onAxis(-0.004), onAxis(0.032), V(-0.001, 1.748, -0.112), V(-0.003, 1.742, -0.156), V(-0.007, 1.690, -0.193), V(-0.014, 1.585, -0.207), V(-0.021, 1.45, -0.196), V(-0.016, 1.31, -0.180), V(0.004, 1.19, -0.190), V(0.032, 1.09, -0.222), V(0.056, 1.02, -0.262)]);
  const rx = ease([[0, 0.0160], [0.05, 0.0165], [0.13, 0.027], [0.24, 0.043], [0.42, 0.054], [0.60, 0.050], [0.80, 0.036], [1, 0.013]]), rz = ease([[0, 0.0160], [0.05, 0.0160], [0.13, 0.021], [0.26, 0.030], [0.55, 0.031], [0.80, 0.021], [1, 0.009]]);
  const X = V(1, 0, 0), FR = Array.from({ length: 101 }, (_, i) => { const t = i / 100, T = PC.tangent(t), n = X.clone().cross(T).normalize(); return { p: PC(t), n, x: T.clone().cross(n).normalize().negate(), T }; });
  for (const f of FR) if (f.x.x < 0) f.x.negate();
  const frame = row((t) => { const s = clamp(t) * 100, i = Math.min(99, Math.floor(s)), k = s - i, a = FR[i], b = FR[i + 1]; return { p: a.p.clone().lerp(b.p, k), n: a.n.clone().lerp(b.n, k).normalize(), x: a.x.clone().lerp(b.x, k).normalize() }; });
  /** 馬尾表面：α=0 為外側（弧背/身後），±π 為朝背的一面；k 半徑倍率 */
  const tailP = (al, t, k, lift = 0) => { const f = frame(t), a = rx(t) * k, b = rz(t) * k, n = f.x.clone().multiplyScalar(Math.sin(al) / a).addScaledVector(f.n, Math.cos(al) / b).normalize(); return { p: f.p.clone().addScaledVector(f.x, Math.sin(al) * a).addScaledVector(f.n, Math.cos(al) * b).addScaledVector(n, lift), n, t }; };
  // 骨鏈：左右馬尾 3 條 + 髮帶 2 條，同一 lattice → 髮帶不會穿進馬尾
  const T0 = 0.075, NS = 8, chT = (j) => lerp(T0, 1, j / NS), chainO = { like: 'hair_back0', lattice: 'htail_pony', pin: 1, radius: 0.012, gravity: 1 };
  const pony = [-1, 0, 1].map((q, i) => rig.chain(`htail_pony${i}`, 'head', Array.from({ length: NS + 1 }, (_, j) => { const f = frame(chT(j)); return f.p.clone().addScaledVector(f.x, q * 0.62 * rx(chT(j))).addScaledVector(f.n, -0.35 * rz(chT(j))); }), { ...chainO, order: i + 1, stiffness: 0.13, damping: 0.16, wind: 0.6 }));
  const ponySkin = (g) => (p, i) => { const t = g.attributes.ct.getX(i), f = frame(t), s = clamp((V(...p).sub(f.p).dot(f.x) / (0.62 * rx(t)) + 1) / 2) * 2, a = Math.min(1, Math.floor(s)), q = (t - T0) / (1 - T0); return mixW([['head', 1]], mixW(chainW(pony[a], q), chainW(pony[a + 1], q), s - a), smooth(T0 - 0.02, T0 + 0.05, t)); };
  const tipTail = (p, t) => 0.80 * smooth(0.62, 0.98, t);
  /** 馬尾一束：al 角度、w 半寬(弧度)、t0..t1、k 層、tw 扭轉、lift 尾端外翹 */
  function tail(al, w, t0, t1, { k = 1, tw = 0.25, lift = 0.01, puff = 0.009, nu = 6, nv = 34, col = 1, m = mat, dark = 0, root = 0.75, peak = 0.45, pw = 0.95, wave = 0.05, ao = null, o = {}, ...x } = {}) {
    const W = taper(w, root, peak, pw), at = row((v) => { const t = lerp(t0, t1, v), d = Math.max(0, t - 1); return { t, a: al + tw * smooth(0.1, 1, v) + wave * Math.sin(v * 7 + al * 3), w: W(v), l: lift * smooth(0.55, 1, v) ** 1.5 + (t0 > 0.02 ? -0.006 * (1 - smooth(0, 0.18, v)) : 0), d }; });
    const sf = (u, v) => { const q = at(v), r = tailP(q.a + (2 * u - 1) * q.w, Math.min(1, q.t), k, q.l); if (q.d) r.p.addScaledVector(FR[100].T, q.d * 0.95); r.t = Math.min(1, q.t); return r; };
    const g = lens(sf, nu, nv, { puff: (v) => puff * lerp(0.45, 1, smooth(0, 0.22, v)), under: puff * 0.4, nb: 1, col, dark, tint: tipTail, proxy: (p, u, v) => sf(u, v).n, nk: 0.42, early: t0 < 0.02 ? 0.5 : t0 < 0.12 ? 0.35 : 0, ao: ao || ((u, v) => lerp(0.62, 1, smooth(0.03, 0.17, lerp(t0, t1, v))) * (1 - 0.38 * Math.abs(2 * u - 1) ** 2.6)), ...x });
    put(g, ponySkin(g), { mat: m, ...o });
  }
  { // 髮芯（深）
    const g = kit.grid((u, v) => tailP(-u * 2 * PI, lerp(0, 0.80, v), lerp(0.86, 0.12, smooth(0.45, 1, v))).p.toArray(), 12, 20, { closedU: true }); flatSh(g, 0.70); g.setAttribute('ct', new GX.BufferAttribute(Float32Array.from({ length: g.attributes.position.count }, (_, i) => g.attributes.uv.getY(i) * 0.80), 1)); const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, (3.04 + ((U.getX(i) * 2) % 1) * 0.92) / 4, U.getY(i));
    put(level(g, 0.9), ponySkin(g), { mat: matIn, outline: false });
  }
  // 主束（繞一圈 9 束，寬窄、長短與扭轉不一；整體往同一方向微旋，背面看是斜走的髮流）
  await rest();
  [[0.10, 0.54, 1.03, 0.62, 0.012, 0.014], [0.86, 0.46, 0.93, 0.55, 0.020, 0.012], [1.52, 0.46, 1.00, 0.45, 0.012, 0.011], [2.22, 0.48, 0.90, 0.25, 0.006, 0.010], [3.00, 0.48, 0.97, 0.15, 0.002, 0.009], [-2.42, 0.48, 0.88, 0.30, 0.004, 0.010], [-1.70, 0.46, 0.99, 0.50, 0.010, 0.012], [-1.10, 0.44, 0.90, 0.62, 0.020, 0.012], [-0.52, 0.42, 0.97, 0.70, 0.022, 0.013]].forEach(([al, w, t1, tw, lift, puff], i) => tail(al, w, 0.0, t1, { tw, lift, puff, k: 0.93 + 0.14 * (i % 2), col: i % 2 ? 2 : 1, nu: 6, dark: [0, 0.16, 0.05, 0.2, 0.1, 0.2, 0.04, 0.14, 0.02][i] }));
  // 上層次束：由弧頂或中段冒出，做出層次剪
  await rest();
  [[0.42, 0.26, 0.06, 0.78, 0.70, 0.026], [-0.22, 0.17, 0.05, 0.68, 0.50, 0.028], [1.18, 0.24, 0.07, 0.72, 0.45, 0.026], [-0.86, 0.24, 0.06, 0.82, 0.70, 0.024], [-1.45, 0.20, 0.07, 0.64, 0.50, 0.026], [2.0, 0.20, 0.10, 0.74, 0.2, 0.014], [-2.1, 0.20, 0.10, 0.76, 0.3, 0.014]].forEach(([al, w, t0, t1, tw, lift]) => tail(al, w, t0, t1, { tw, lift, k: 1.10, puff: 0.0075, nu: 4, nv: 25, col: 2, root: 0.35, pw: 1.05, o: { outlineScale: 0.85 } }));
  // 飄開的細縷
  await rest();
  [[0.9, 0.08, 0.30, 1.08, 0.9, 0.046], [-0.8, 0.08, 0.26, 0.97, 0.4, 0.048], [1.6, 0.08, 0.34, 0.90, 0.2, 0.046], [-1.5, 0.08, 0.38, 1.06, 0.8, 0.036], [0.15, 0.07, 0.42, 0.88, 0.6, 0.046]].forEach(([al, w, t0, t1, tw, lift]) => tail(al, w, t0, t1, { tw, lift, k: 1.10, puff: 0.004, nu: 3, nv: 20, col: 2, root: 0.2, pw: 1.15, wave: 0.16, o: { outlineScale: 0.7 } }));

  // ───────────────────────── 4. 髮帶 ─────────────────────────
  const bandTex = canvasTex(512, 1024, (x, w, h) => {
    const gd = x.createLinearGradient(0, 0, 0, h); gd.addColorStop(0, '#3d4e86'); gd.addColorStop(.35, '#4c5f9a'); gd.addColorStop(1, '#6b7fbb'); x.fillStyle = gd; x.fillRect(0, 0, w, h); const hw = w / 2;
    for (const o of [0, hw]) { // 正反面同樣：兩側金線、尾端金邊與雲紋
      x.fillStyle = PAL.gold; for (const u of [0.10, 0.90]) x.fillRect(o + u * hw - 7, 0, 14, h); x.fillRect(o, 0, hw, 14); x.globalAlpha = 0.85; x.fillRect(o + hw * .1, 44, hw * .8, 7); x.globalAlpha = 1;
      x.strokeStyle = PAL.gold; x.lineWidth = 7; x.lineCap = 'round'; for (let i = 0; i < 2; i++) { const y = 90 + i * 62; x.beginPath(); for (let a = 0; a < 26; a++) { const q = a / 25 * 4.4, r = 8 + q * 5; const px = o + hw * .5 + Math.cos(q + i * PI) * r * 1.35, py = y + Math.sin(q + i * PI) * r * .8; a ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    }
  });
  const matBand = toon({ name: 'htail_band', kind: 'silk', shade: '#c3c7de', shade2: '#a4a9cb', tint: 'hairband', map: bandTex, color: '#ffffff', side: GX.DoubleSide, recv: 0.3 });
  const rv = (v) => lerp(v, v * v, 0.5), uvOfShell = (uv) => { const q = kit.shellUV(uv); return [q[0], rv(q[1])]; }; // 弧頂處加密
  for (const [s, nm, pts, w0] of [[1, 'L', [[0.013, -0.002, -0.016], [0.038, 1.722, -0.100], [0.059, 1.718, -0.152], [0.072, 1.640, -0.212], [0.068, 1.510, -0.242], [0.072, 1.375, -0.236], [0.104, 1.250, -0.232], [0.132, 1.130, -0.256], [0.122, 1.020, -0.310], [0.142, 0.940, -0.338]], 0.0110], [-1, 'R', [[0.013, -0.002, -0.016], [0.040, 1.722, -0.102], [0.063, 1.710, -0.158], [0.086, 1.615, -0.220], [0.098, 1.480, -0.236], [0.108, 1.350, -0.224], [0.092, 1.235, -0.238], [0.106, 1.130, -0.274], [0.126, 1.050, -0.290]], 0.0110]]) {
    const P = pts.map((p, i) => (i ? V(p[0] * s, p[1], p[2]) : onAxis(p[1]).add(V(p[0] * s, 0, 0)).addScaledVector(FW, p[2]))), c = curve(P), t0 = 0.12, N = 7;
    const ch = rig.chain(`htail_${nm}_band`, 'head', Array.from({ length: N + 1 }, (_, j) => c(lerp(t0, 1, j / N))), { ...chainO, order: s > 0 ? 4 : 0, stiffness: 0.10, damping: 0.13, wind: 1.0 });
    const sideV = (v) => { const a = lerp(0.5, 0.15, smooth(0, 0.3, v)) + 0.35 * Math.sin(v * 8 + (s > 0 ? 0 : 1.1)) * smooth(0.2, 0.5, v); return V(Math.cos(a), 0, -Math.sin(a) * s).multiplyScalar(1); };
    const g = kit.shell((u, v0) => { const v = rv(v0), p = c(v), sd = sideV(v), T = c.tangent(v); sd.addScaledVector(T, -sd.dot(T)).normalize(); const w = w0 * lerp(0.42, 1, smooth(0.02, 0.20, v)), q = 2 * u - 1; return p.addScaledVector(sd, q * w).addScaledVector(T, v > 0.999 ? 0 : 0).addScaledVector(T, smooth(0.9, 1, v) * -0.016 * (1 - Math.abs(q))); }, 4, 38, { thickness: 0.0011 });
    rig.add(g, matBand, { skin: (p, i, uv) => { const v = uvOfShell(uv)[1]; return mixW([['head', 1]], chainW(ch, (v - t0) / (1 - t0)), smooth(t0 - 0.03, t0 + 0.05, v)); }, shade: (p, i, uv) => lerp(0.7, 1, smooth(0, 0.12, uvOfShell(uv)[1])), outlineScale: 0.8 });
  }

  // ───────────────────────── 5. 雲焰小冠 + 橫簪 ─────────────────────────
  const matG = toon({ name: 'gold', kind: 'metal', color: PAL.gold }), matGem = toon({ name: 'htail_gem', kind: 'jade', tint: 'hairband', color: '#4c5f9a' });
  const gold = [], Rc = 0.0255, CS = 1.16, wrap = (x, y, z = 0) => { const a = x / Rc; return onAxis(0.0125 + (y - 0.0125) * CS).addScaledVector(X, Math.sin(a) * (Rc + z)).addScaledVector(FW, Math.cos(a) * (Rc + z)); };
  const wn = (x) => { const a = x / Rc; return X.clone().multiplyScalar(Math.sin(a)).addScaledVector(FW, Math.cos(a)); };
  const wire = (pts, r, segs = 20, m = [1, -1]) => { for (const s of m) { const c = curve(pts.map(([x, y, z = 0]) => wrap(x * s, y, z))); gold.push(kit.tube(c, (t) => { const q = fn(r)(t); return [q, q * 1.15]; }, { segs: Math.round(segs * 0.8), radial: 5, up: (t, p) => p.clone().sub(onAxis(0.02)).normalize() })); } };
  const TAU = 2 * PI, ringT = (y, r, R = Rc) => { const pts = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return onAxis(y).addScaledVector(X, Math.sin(a) * R).addScaledVector(FW, Math.cos(a) * R); }); gold.push(kit.tube(curve(pts, true), r, { segs: 24, radial: 5, closed: true, up: A.toArray() })); };
  ringT(0.002, 0.0022, Rc + 0.0010); ringT(0.0125, 0.0017);
  { const g = kit.grid((u, v) => { const a = -u * TAU, R = Rc - 0.0010; return onAxis(lerp(0.002, 0.0125, v)).addScaledVector(X, Math.sin(a) * R).addScaledVector(FW, Math.cos(a) * R); }, 32, 1, { closedU: true, flip: true }); gold.push(g); }
  const flame = (r) => (t) => r * Math.pow(Math.max(0.02, Math.sin(PI * Math.min(1, 0.12 + t * 0.86))), 0.6);
  // 中央火焰：外框 + 內焰
  wire([[0.0, 0.0125], [0.0085, 0.017], [0.0115, 0.026], [0.0075, 0.036], [0.0022, 0.045], [0, 0.056]], flame(0.0019));
  wire([[0.0, 0.0215, 0.001], [0.0045, 0.0245, 0.001], [0.0050, 0.031, 0.001], [0.0, 0.041, 0.001]], flame(0.0012), 14);
  // 兩側雲頭與次焰
  wire([[0.0105, 0.0125], [0.0190, 0.0155], [0.0225, 0.0225], [0.0180, 0.0275], [0.0140, 0.0240], [0.0165, 0.0205]], flame(0.0017), 22);
  wire([[0.0200, 0.0125], [0.0290, 0.0190], [0.0300, 0.0290], [0.0245, 0.0370], [0.0255, 0.0440]], flame(0.0017), 20);
  wire([[0.0300, 0.0125], [0.0390, 0.0155], [0.0425, 0.0225], [0.0380, 0.0265], [0.0350, 0.0225]], flame(0.0015), 18);
  // 橫簪
  { const c = curve([V(-0.064, 0, 0), V(0, 0, 0), V(0.064, 0, 0)]), g = kit.tube(c, (t) => lerp(0.0022, 0.0012, t), { segs: 10, radial: 8 }), parts = [g, kit.bead([0.0655, 0, 0], 0.0030, 8), kit.bead([-0.0645, 0, 0], 0.0036, 8)];
    parts.push(kit.tube(curve([V(-0.066, 0, 0), V(-0.076, 0.004, 0), V(-0.080, 0.013, 0), V(-0.073, 0.018, 0), V(-0.069, 0.012, 0), V(-0.074, 0.010, 0)]), flame(0.0021), { segs: 20, radial: 6, up: [0, 0, 1] })); const M = kit.merge(parts), z = FW.clone(), mm = new GX.Matrix4().makeBasis(X, A, z); mm.setPosition(onAxis(0.0215)); M.applyMatrix4(new GX.Matrix4().makeRotationZ(0.10)); M.applyMatrix4(mm); gold.push(M); }
  rig.add(kit.merge(gold), matG, { skin: 'head', outlineScale: 0.75 });
  { const g = kit.bead([0, 0, 0], 1, 14); g.scale(0.0040, 0.0058, 0.0026); rig.add(kit.place(g, wrap(0, 0.0285, 0.0012), wn(0), A.toArray()), matGem, { skin: 'head' }); }

  return { chains: rig.allChains.filter((c) => c.name.startsWith('htail_')).map((c) => c.name) };
}
