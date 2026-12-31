// 99-sx-fb-1-shell.js — 露天樓層的殼 MD.shell.river：由廳與通道長出木棧台與淺灘、水邊走不下去的擋、打進河床的樁、一片水、夜空與遠岸。以後的露天副本也用。
//   floor.shell = { kind: 'river', wy 水面高（預設 -1.2）, ground / edge / sky / water: false 就不畫（讓外觀那一份自己做；擋永遠在）, moon [x, y, z] 月亮方向,
//                   shoals [[x, z, 半徑]] 水要畫淡、看得到河底的地方（樓層座標，最多 8 個；不寫就照低於水面的廳） }
//   樓層座標，y = 0 是木台面。比水面高 .15 以上是木板，低的是泥灘。說明見 docs/modules/fuben-shuizhai.md「打底的接口」
const XX = window.XX, MD = XX && XX.modi, K = XX && XX.qzKit, SOL = XX && XX.solid; if (!MD || !MD.shell || !K || !SOL || !SOL.addSoupG) return;
const M = K.M, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, err = (w, e) => XX.logErr && XX.logErr('modi:river.' + w, e);
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };

// ================= 蓋 =================
MD.shell.river = function (o, spec) {
  const q = Object.assign({ wy: -1.2 }, spec), cv = o.cv, s = o.slot, WY = q.wy, loops = o.walls = MD.shell.trace(cv, 1.2);
  const at = (x, z) => { const k = cv.at(x + s.x, z + s.z); return { d: k.d, h: k.h - s.y }; }, halls = o.F.halls || [];
  // 邊上的格子：超出去的角拉回牆腳線，邊緣才是順的
  const snap = (x, z) => { let k = at(x, z); if (k.d > 0) for (let i = 0; i < 2; i++) { const e = .25, gx = (at(x + e, z).d - at(x - e, z).d), gz = (at(x, z + e).d - at(x, z - e).d), l = hyp(gx, gz) || 1; x -= gx / l * k.d; z -= gz / l * k.d; k = at(x, z); if (k.d <= .01) break; } return [x, k.h, z]; };
  if (q.ground !== false) { const T = 16;
    for (let tj = Math.floor((cv.z0 - s.z - 1) / T); tj * T < cv.z1 - s.z + 1; tj++) for (let ti = Math.floor((cv.x0 - s.x - 1) / T); ti * T < cv.x1 - s.x + 1; ti++) {
      let hit = false; for (let a = 0; a <= 8 && !hit; a++) for (let c = 0; c <= 8 && !hit; c++) hit = at((ti + a / 8) * T, (tj + c / 8) * T).d < 1.2; if (!hit) continue; const x0 = ti * T, z0 = tj * T;
      o.add({ x: x0 + T / 2, z: z0 + T / 2, r: 12, noSh: true, fn(b, lod) {
        if (lod === 3) return; const g = lod === 2 ? 2 : 1;
        const quad = (A, B, C, D, y) => { b.face([A[0], A[1] + y, A[2]], [B[0], B[1] + y, B[2]], [C[0], C[1] + y, C[2]], [D[0], D[1] + y, D[2]], A[0], A[2], 0, 1, 1); };
        for (let i = 0; i < T; i += g) for (let j = 0; j < T; j += g) { const x = x0 + i, z = z0 + j, c = at(x + g / 2, z + g / 2); if (c.d > g * .55) continue;
          if (c.h > WY + .15) {      // 木板：一格兩塊，中間一道縫看得到水；長短與深淺都不一。廳心轉九十度鋪，靠水的一圈是濕的
            const mx = x + g / 2, mz = z + g / 2, turn = halls.some(h => hyp(mx - h.x, mz - h.z) < h.r * .48), wet = c.d > -1.3 ? .62 : c.d > -2.4 ? .84 : 1;
            const n = lod === 2 ? 1 : 2; for (let p = 0; p < n; p++) { const a0 = g * p / n, a1 = g * (p + 1) / n - (n > 1 ? .04 : 0), u = turn ? x + a0 : z + a0, k = hash(Math.floor(((turn ? z : x) + hash(u, 1) * 2) / 2), Math.floor(u * 2) + (turn ? 57 : 0)), t = (.70 + .52 * k) * wet * (turn ? 1.12 : 1), warm = hash(u * 3.1, 7) < .12 ? 1.25 : 1;
              b.mat(M.PLANK, [.34 * t * warm, .285 * t, .23 * t], 1).aux(0); b.seed(Math.floor(k * 251)); const y = (k - .5) * .02;
              if (turn) quad(snap(x + a0, z + g), snap(x + a0, z), snap(x + a1, z), snap(x + a1, z + g), y); else quad(snap(x, z + a1), snap(x, z + a0), snap(x + g, z + a0), snap(x + g, z + a1), y); }
          } else { const k = hash(x * .37, z * .41), e = c.d > -1.2 ? 1.22 : 1; b.mat(M.SOIL, [(.34 + .10 * k) * e, (.30 + .085 * k) * e, (.19 + .05 * k) * e], 1).aux(0); b.seed(31); quad(snap(x, z + g), snap(x, z), snap(x + g, z), snap(x + g, z + g), 0);
            if (lod === 0 && hash(x * 7.3, z * 3.1) > .8 && c.d < -.4) for (let j = 0; j < 3; j++) { const px = x + hash(x + j, z) * 1.1, pz = z + hash(z + j, x) * 1.1, r = .025 + .06 * hash(x + 9, z + j); b.mat(M.ROCK, [.95, .88, .70], .8 + hash(j, x) * .5); b.lathe(px, c.h - .012, pz, [[0, 0], [r, .006], [r * .7, r * .45], [0, r * .6]], 6, 1, .7 + hash(pz, j) * .7); } } }
      } });
    } }
  if (q.ground !== false) for (const [i, h] of halls.entries()) { if (h.h < -.2 || h.r < 7) continue; o.add({ x: h.x, z: h.z, r: h.r + 1, noSh: true, solid: false, fn(b, lod) {
    if (lod >= 2) return; const R_ = h.r, y = h.h + .006;
    for (const dz of [-R_ * .52, R_ * .52]) { const w = Math.sqrt(R_ * R_ - dz * dz) - .5; b.mat(M.WOOD, [.17, .135, .10], 1).aux(0); b.seed(i * 9 + 3); b.box(h.x, y - .03, h.z + dz, w * 2, .045, .24, {}); if (lod === 0) { b.mat(M.IRON, [.34, .33, .34], 1.2); for (let x = -w + .3; x < w; x += 1.1) b.box(h.x + x, y + .012, h.z + dz, .06, .014, .06, {}); } }
    const n = Math.round(R_ * 6.2832 / 1.4); b.mat(M.WOOD, [.19, .15, .11], 1); for (let k = 0; k < n; k++) { const a = k / n * 6.2832, c = (k + .93) / n * 6.2832, r = R_ * .5; b.beam([h.x + Math.sin(a) * r, y - .02, h.z + Math.cos(a) * r], [h.x + Math.sin(c) * r, y - .02, h.z + Math.cos(c) * r], .17, .045); }
  } }); }
  if (q.edge !== false) for (const lp of loops) { const P = lp.p, N = P.length - 1, per = 10; for (let a = 0; a < N; a += per) { const b1 = Math.min(N, a + per), mid = P[(a + b1) >> 1];
    o.add({ x: mid.x - s.x, z: mid.z - s.z, r: 8, noSh: false, fn(b, lod) {
      if (lod === 3) return; const st = lod === 2 ? 2 : 1;
      for (let i = a; i < b1; i += st) { const A = P[i], B = P[Math.min(i + st, b1)], ax = A.x - s.x, az = A.z - s.z, bx = B.x - s.x, bz = B.z - s.z, ha = A.h - s.y, hb = B.h - s.y;
        if (ha > WY + .15) {      // 棧台：一道濕的邊梁，下面一根一根打進河床的圓樁
          b.mat(M.WOOD, [.20, .17, .135], 1).aux(0); b.seed(i * 13 % 251); b.beam([ax, ha - .14, az], [bx, hb - .14, bz], .16, .26);
          if (lod < 2 || i % 4 === 0) if (i % 2 === 0) { const k = hash(ax, az), top = ha + (i % 6 === 0 ? .34 + .3 * k : -.02); b.mat(M.BARK, [.17 + .06 * k, .145 + .05 * k, .11 + .03 * k], 1).aux(0); b.pole([ax - A.nx * .12, WY - 1.3, az - A.nz * .12], [ax - A.nx * .12 + (k - .5) * .08, top, az - A.nz * .12], .15 + .05 * k, .12 + .03 * k, lod === 2 ? 4 : 7, 2); }
        } else {      // 泥灘：往外慢慢沒進水裡
          b.mat(M.SOIL, [.17, .155, .11], 1).aux(0); b.seed(47); const out = 1.8, A0 = [ax, ha, az], B0 = [bx, hb, bz], A1 = [ax - A.nx * out, Math.min(ha, WY) - .9, az - A.nz * out], B1 = [bx - B.nx * out, Math.min(hb, WY) - .9, bz - B.nz * out]; b.face(A1, B1, B0, A0, 0, 0, 0, .7, 1); b.face(B1, A1, A0, B0, 0, 0, 0, .7, 1); } }
    } }); } }
  barrier(s, loops, o.F.pillars);
};
// 擋：沿著牆腳線一圈看不見的牆。只擋主角（nocam：鏡頭穿得過），也不算進這一層的碰撞，所以不擋敵人的視線與飛的東西
function barrier(s, loops, pillars) {
  if (s.river) SOL.removeSet(s.river); const D = [];
  const v = (x, y, z, nx, nz) => D.push(x, y, z, nx, 0, nz);
  for (const lp of loops) { const P = lp.p; for (let i = 0; i < P.length - 1; i++) { const A = P[i], B = P[i + 1], dx = B.x - A.x, dz = B.z - A.z, l = hyp(dx, dz), n = Math.max(1, Math.ceil(l / .6)); if (l < .02) continue;
    for (let k = 0; k < n; k++) { const t0 = k / n + .005 / l, t1 = (k + 1) / n - .005 / l, x0 = A.x + dx * t0, z0 = A.z + dz * t0, x1 = A.x + dx * t1, z1 = A.z + dz * t1, h = A.h + (B.h - A.h) * (k + .5) / n, y0 = h - 2, y1 = h + 8, nx = A.nx, nz = A.nz;
      v(x0, y0, z0, nx, nz); v(x1, y0, z1, nx, nz); v(x1, y1, z1, nx, nz); v(x0, y0, z0, nx, nz); v(x1, y1, z1, nx, nz); v(x0, y1, z0, nx, nz); } } }
  // 台上的大樁：擋得住人，不擋鏡頭（floor.pillars = [[x, z, 半徑, 高]]，樓層座標）
  for (const [px, pz, r, H] of pillars || []) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, c = (i + 1) / 10 * 6.2832, x0 = s.x + px + Math.cos(a) * r, z0 = s.z + pz + Math.sin(a) * r, x1 = s.x + px + Math.cos(c) * r, z1 = s.z + pz + Math.sin(c) * r, y0 = s.y - 1, y1 = s.y + H, nx = Math.cos((a + c) / 2), nz = Math.sin((a + c) / 2); v(x0, y0, z0, nx, nz); v(x1, y0, z1, nx, nz); v(x1, y1, z1, nx, nz); v(x0, y0, z0, nx, nz); v(x1, y1, z1, nx, nz); v(x0, y1, z0, nx, nz); }
  const g = SOL.addSoupG(new Float32Array(D), 6, null, 'river:' + s.i, true); let r; while (!(r = g.next()).done); s.river = r.value || null; if (s.river) s.river.nocam = true;
}
// 別的露天殼也用同一道擋與同一種柵：barrier(格位, [{ p: [{ x, z 世界座標, h 世界地高, nx, nz }] }], pillars)；殼的名字放進 openAir
const OPEN = MD.shell.openAir = new Set(['river']); MD.shell.barrier = barrier;
// 關著的水柵：樁子只有三公尺多，二段跳加衝刺翻得過去（翻過去回不來）。關著的時候多立一道看不見的高牆，一開就拿掉
function gateWalls() { const s = MD.live, F = MD.run && MD.run.F; if (!F || !s || !s.fl || !s.fl.shell || !OPEN.has(s.fl.shell.kind)) return; const W = s.gateWalls || (s.gateWalls = new Map());
  for (const d of F.doors || []) { const shut = !MD.doorOpen(d.id), have = W.get(d.id); if (shut === !!have) continue; if (!shut) { SOL.removeSet(have); W.delete(d.id); continue; }
    const yaw = d.yaw || 0, hw = (d.w || 5) / 2 + .8, ux = Math.cos(yaw) * hw, uz = -Math.sin(yaw) * hw, x = s.x + d.x, z = s.z + d.z, y0 = s.y + s.o.h(d.x, d.z) - 2, y1 = y0 + 11, nx = Math.sin(yaw), nz = Math.cos(yaw), D = [];
    const v = (a, y, b) => D.push(a, y, b, nx, 0, nz); v(x - ux, y0, z - uz); v(x + ux, y0, z + uz); v(x + ux, y1, z + uz); v(x - ux, y0, z - uz); v(x + ux, y1, z + uz); v(x - ux, y1, z - uz);
    const g = SOL.addSoupG(new Float32Array(D), 6, null, 'gate:' + s.i, true); let r; while (!(r = g.next()).done); if (r.value) { r.value.nocam = true; W.set(d.id, r.value); } } }
XX.reg('tick', gateWalls);
{ const f0 = MD.free; MD.free = function (s) { if (s && s.river) { SOL.removeSet(s.river); s.river = null; } if (s && s.gateWalls) { for (const q of s.gateWalls.values()) SOL.removeSet(q); s.gateWalls = null; } return f0.apply(this, arguments); }; }

let off_ = 0;
XX.reg('tick', function szWade(dt) { const T = MD.run, s = MD.live; if (!T || !s || !s.river || !s.fl || !s.fl.shell || s.fl.shell.kind !== 'river' || XX.player.dead || S.player.air) { off_ = 0; return; } const P = S.player, q = s.cv.at(P.x, P.z); if (q.d > .45 && P.y > q.h - .3) { if ((off_ += dt) > .3) { off_ = 0; MD.rescue('pool'); } } else off_ = 0; });

// ================= 天與水 =================
const on = key => { const s = MD.live, q = s && s.fl && s.fl.shell; return q && q.kind === 'river' && q[key] !== false ? q : null; };
const MOON = [-.45, .40, .80], moonOf = q => { const m = q.moon || MOON, l = hyp(m[0], m[1], m[2]) || 1; return [m[0] / l, m[1] / l, m[2] / l]; };
// 天色的式子兩支程式共用（水照的就是它）
const SKY = `vec3 rvSky(vec3 d,vec3 mo){float e=max(d.y,0.);vec3 c=mix(vec3(.070,.108,.160),vec3(.012,.020,.048),pow(e,.45));float m=max(dot(d,mo),0.);c+=vec3(.20,.26,.36)*(pow(m,120.)*.30+pow(m,12.)*.05);return c;}`;
const SVS = `uniform mat4 uInvVP;out vec3 vD;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;vec4 w=uInvVP*vec4(p,1.,1.);vD=w.xyz/w.w-uCam;gl_Position=vec4(p,.999999,1.);}`;
// 三層遠岸：山、樹線、近一點的葦洲。下游（-z）貼著水有一小片暖光，是青州城
const SFS = `in vec3 vD;uniform vec3 uMoon;out vec4 o;
${SKY}
void main(){vec3 d=normalize(vD);vec3 c=rvSky(d,uMoon);vec2 a=d.xz/max(length(d.xz),1e-4);float e=d.y;
 if(e>0.){vec2 g=floor(d.xz/(e+.35)*230.);float st=step(.9965,fract(sin(dot(g,vec2(12.99,78.23)))*43758.55));c+=vec3(.45,.52,.66)*st*smoothstep(.08,.35,e);}
 float m=dot(d,uMoon);c=mix(c,vec3(.78,.84,.92)*(.85+.15*vnoise(d.xy*190.)),smoothstep(.99962,.99978,m));
 float city=pow(max(-a.y,0.),6.);c+=vec3(.20,.105,.040)*city*exp(-max(e,0.)*13.);
 float h1=.050+.085*vnoise(a*2.3+7.)+.020*vnoise(a*9.);if(e<h1)c=mix(vec3(.050,.078,.122),vec3(.105,.150,.205),smoothstep(h1,0.,e));
 float h2=.022+.040*vnoise(a*5.1+31.)+.012*vnoise(a*47.);if(e<h2)c=mix(vec3(.022,.038,.062),vec3(.078,.112,.152),smoothstep(h2*.8,0.,e));
 float h3=.006+.014*vnoise(a*13.+5.)+.010*vnoise(a*170.);if(e<h3)c=vec3(.011,.018,.027);
 if(city>.02&&e<.016&&e>.002){vec2 g=vec2(floor(atan(a.x,a.y)*260.),floor(e*380.));float l=step(.90,fract(sin(dot(g,vec2(41.3,17.7)))*9631.7));c+=vec3(1.0,.62,.26)*l*city*.8;}
 c=mix(c,vec3(.135,.180,.235),exp(-abs(e-.004)*52.)*(.55+.35*vnoise(a*7.+vec2(uTime*.02,0.))));
 {vec2 g=vec2(floor(atan(a.x,a.y)*190.),floor(e*300.));float r=fract(sin(dot(g,vec2(27.7,63.1)))*5417.3);if(e>.006&&e<h2*.8&&r>.988)c+=vec3(1.,.60,.24)*(.35+.4*fract(r*91.));}
 if(e<0.)c=mix(c,vec3(.008,.018,.022),smoothstep(0.,-.06,e));
 o=vec4(c,1.);}`;
const WVS = `layout(location=0) in vec2 aQ;uniform vec3 uAt;out vec3 vW;void main(){vW=vec3(uAt.x+aQ.x*600.,uAt.y,uAt.z+aQ.y*600.);gl_Position=uVP*vec4(vW,1.);}`;
const WFS = `in vec3 vW;uniform vec3 uMoon;uniform vec4 uSh[8];uniform int uN;out vec4 o;
${SKY}
float rvH(vec2 p){float h=vnoise(p*.55+vec2(uTime*.11,uTime*.23));if(uN>1)h+=vnoise(p*1.5+vec2(-uTime*.31,uTime*.17))*.45;if(uN>2)h+=vnoise(p*4.1+vec2(uTime*.5,-uTime*.4))*.16;return h;}
void main(){vec3 v=uCam-vW;float D=length(v);v/=D;vec2 p=vW.xz;float e=.18,h=rvH(p),fade=1./(1.+D*.05);
 vec3 n=normalize(vec3(-(rvH(p+vec2(e,0.))-h),e*3.2/(.15+fade),-(rvH(p+vec2(0.,e))-h)));
 float F=.04+.96*pow(1.-clamp(dot(n,v),0.,1.),5.);vec3 R=reflect(-v,n);R.y=abs(R.y);vec3 c=mix(vec3(.004,.014,.015),rvSky(R,uMoon),clamp(F*1.5,0.,1.));
 float g=pow(max(dot(R,uMoon),0.),260.)*1.1;c+=vec3(.55,.65,.82)*g*fade*2.;
 float a=.95;for(int i=0;i<8;i++){vec4 s=uSh[i];if(s.z>0.)a=min(a,mix(.46,.95,smoothstep(s.z*.7,s.z+2.5,distance(p,s.xy))));}
 float fg=1.-exp(-D*D*.000045);c=mix(c,vec3(.060,.090,.124),fg);o=vec4(c*a,a);}`;
let ps = null, pw = null, va = null, wva = null, bad = false; const SH = new Float32Array(32); let shOf = null;
function skyDraw() {
  const q = on('sky'); if (!q || bad) return;
  if (!ps) try { ps = program(SVS, SFS, 'riverSky'); va = gl.createVertexArray(); } catch (e) { bad = true; err('sky', e); return; }
  gl.useProgram(ps); setCommon(ps); gl.uniformMatrix4fv(ps.u('uInvVP'), false, invVP); gl.uniform3fv(ps.u('uMoon'), moonOf(q)); gl.disable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(va); gl.drawArrays(gl.TRIANGLES, 0, 3); stats.draws++; gl.bindVertexArray(null); gl.depthMask(true);
}
const layers = () => { const w = XX.gq && XX.gq.q ? XX.gq.q('water') : typeof GQ !== 'undefined' ? GQ.q('water') : 'high'; return w === 'low' || w === 'off' ? 1 : w === 'med' ? 2 : 3; };
function shoals(s, q) {
  if (shOf === s.fl) return SH; shOf = s.fl; SH.fill(0); const wy = q.wy == null ? -1.2 : q.wy, L = q.shoals || s.fl.halls.filter(h => h.h < wy).map(h => [h.x, h.z, h.r]);
  L.slice(0, 8).forEach((h, i) => SH.set([h[0] + s.x, h[1] + s.z, h[2], 0], i * 4)); return SH;
}
function waterDraw() {
  const q = on('water'); if (!q || bad) return; const s = MD.live;
  if (!pw) try { pw = program(WVS, WFS, 'riverWater'); wva = gl.createVertexArray(); gl.bindVertexArray(wva); attr(0, buf(new Float32Array([-1, -1, 1, 1, 1, -1, -1, -1, -1, 1, 1, 1])), 2, 8, 0); gl.bindVertexArray(null); } catch (e) { bad = true; err('water', e); return; }
  gl.useProgram(pw); setCommon(pw); gl.uniform3f(pw.u('uAt'), s.x, s.y + (q.wy == null ? -1.2 : q.wy), s.z); gl.uniform3fv(pw.u('uMoon'), moonOf(q)); gl.uniform4fv(pw.u('uSh'), shoals(s, q)); gl.uniform1i(pw.u('uN'), layers());
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(wva); gl.drawArrays(gl.TRIANGLES, 0, 6); stats.draws++; gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
}
skyDraw.label = 'modi:riverSky'; skyDraw.modi = true; waterDraw.label = 'modi:riverWater'; waterDraw.modi = true;
// 水要畫在其他半透明的東西前面（地上的預警圈才不會被水蓋掉）
XX.onReady(() => { XX.draw.push(skyDraw); XX.drawFx.unshift(waterDraw); }, 'modi:river');
MD.shell.river.warm = () => { try { if (!ps) { ps = program(SVS, SFS, 'riverSky'); va = gl.createVertexArray(); } } catch (e) { err('warm', e); } };
