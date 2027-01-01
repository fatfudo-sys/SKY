// 99-sw-wei-9-voyage.js — 第四章的三種坐船：chase（自己掌舵，後面四艘黑骨舟在追）、ferry（一條水路，一條墨船）、film（船隊起航的短片）。
//   · 船只是借來的樣子：自己有船就照自己的船畫，沒有就是一條小船「雲夢小舟」。XX.boat.s 一個字都不改，船不會壞、不用修。
//   · chase 不會死：箭射中只是船一震、燈暗一格。最後一箭一定中左翼，接著滅燈、掉下去。十五秒以後可以略過，結果一樣。
//   · o { mode, sec, foes, path:[[x,z]…], y, lines:[[秒,'…']…], shots:[{ k:'rise'|'bow'|'far', d, line }], end:{ to:'w:x,z', yaw, fade }, label, noBoat:'沒有船時的話', shore:[名字,x,z,yaw], at, yaw, fleet }
(() => {
'use strict';
const XX = window.XX, W = XX && XX.wei, G = XX && XX.saga; if (!W || !G.kind || !XX.boat || !XX.boatGL) return;
const I = G._int, B = XX.boat, GLB = XX.boatGL, P = S.player, cam = S.cam, D = document, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, rnd = Math.random, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, toast = m => { try { XX.ui.toast(G.t(m)); } catch (e) { /* hud */ } };
const calm = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
const V = { on: false, mode: '', t: 0 }, FIN = 6; let sayT = 0; const say = (t, s) => { XX.weiSay(t ? G.t(t) : ''); sayT = t ? s || 4.2 : 0; };
const mine = () => B.have, spec = () => (B.have ? B.spec() : B.spec(Object.assign(B.fresh(), { have: true, name: '雲夢小舟' })));

// =====================================================================================================
// 1. 兩種船的網格：黑骨舟（黑木殼、外露的肋骨、船頭一個獸頭骨、破帆、倒掛的燈）、墨船（一筆墨畫出來的小舟）
// =====================================================================================================
function meshes() {
  const v = [], N3 = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hyp(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
  const put = (p, n, c, e) => v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], e || 0), tri = (a, b, c, k, e) => { const n = N3(a, b, c); put(a, n, k, e); put(b, n, k, e); put(c, n, k, e); };
  // 一圈一圈接起來，法線平滑
  const loft = (R, col, o) => { o = o || {}; const M = R[0].length, wrap = o.open ? M - 1 : M, nn = R.map((r, i) => r.map((p, j) => { const a = R[Math.max(0, i - 1)][j], b = R[Math.min(R.length - 1, i + 1)][j], c = r[o.open ? Math.max(0, j - 1) : (j + M - 1) % M], d = r[o.open ? Math.min(M - 1, j + 1) : (j + 1) % M]; const n = N3([0, 0, 0], [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]]); return o.flip ? n.map(x => -x) : n; })); const C = (i, j) => (typeof col === 'function' ? col(i, j) : col);
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < wrap; j++) { const k = (j + 1) % M, q = (a, b) => put(R[a][b], nn[a][b], C(a, b), o.e); q(i, j); q(i + 1, j); q(i + 1, k); q(i, j); q(i + 1, k); q(i, k); } };
  const tube = (L, r0, r1, m, col, e) => { const R = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], d = N3([0, 0, 0], [b[0] - a[0], b[1] - a[1], b[2] - a[2]], Math.abs(b[1] - a[1]) > .8 * hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]) ? [1, 0, 0] : [0, 1, 0]), t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hyp(...t) || 1, f = N3([0, 0, 0], d, t.map(x => x / l)), r = lerp(r0, r1, i / (L.length - 1)); return Array.from({ length: m }, (_, j) => { const w = j / m * TAU; return [0, 1, 2].map(k => p[k] + (d[k] * cos(w) + f[k] * sin(w)) * r); }); }); loft(R, col, { e }); };
  const ball = (c, r, col, e, m) => { const R = []; m = m || 8; for (let i = 0; i <= 5; i++) { const a = -PI / 2 + i / 5 * PI; R.push(Array.from({ length: m }, (_, j) => { const w = j / m * TAU; return [c[0] + cos(w) * cos(a) * r[0], c[1] + sin(a) * r[1], c[2] + sin(w) * cos(a) * r[2]]; })); } loft(R, col, { e, flip: true }); };
  const hull = (L, W_, dp, rise, col, inn, N) => { const sec = (u, s) => { const z = u * L, w = W_ * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.5)), .62) * s + .03, y1 = .62 + rise * Math.pow(Math.abs(u), 2.6), y0 = -dp * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.2)), .7) + rise * .75 * Math.pow(Math.abs(u), 2.6); return Array.from({ length: 9 }, (_, j) => { const a = (j / 8 - .5) * PI; return [sin(a) * w, lerp(y1, y0, Math.pow(cos(a), .8)), z]; }); }; const O = [], Q = []; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1; O.push(sec(u, 1)); Q.push(sec(u * .97, .90).map(p => [p[0], p[1] * .84 + .11, p[2]])); } loft(O, col, { open: true }); loft(Q, inn, { open: true, flip: true }); for (const s of [0, 8]) for (let i = 0; i < N; i++) { tri(O[i][s], Q[i][s], Q[i + 1][s], inn); tri(O[i][s], Q[i + 1][s], O[i + 1][s], inn); } return O; };
  const BK_ = [.050, .042, .046], IN = [.085, .066, .062], BONE = [.72, .66, .54], RED = [.20, .035, .035];
  hull(4.9, 1.15, .95, 1.5, (i, j) => BK_.map(x => x * (.8 + .5 * ((i * 7 + j * 3) % 5) / 5)), IN, 14);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = -3.1 + i * 1.12, h = 1.75 - Math.abs(i - 2.3) * .14; tube([[s * .95, .30, z], [s * 1.52, .95, z - .05], [s * 1.58, 1.5, z - .22], [s * 1.18, h + .32, z - .50]], .085, .022, 5, BONE); }
  tube([[0, .2, -.3], [0, 2.6, -.42], [0, 5.2, -.7]], .10, .05, 6, IN); tube([[-1.9, 4.7, -.4], [0, 4.9, -.62], [1.9, 4.6, -.4]], .05, .05, 5, IN);
  { const R = []; for (let i = 0; i <= 5; i++) { const y = i / 5; R.push(Array.from({ length: 9 }, (_, j) => { const u = j / 8 * 2 - 1, w = lerp(1.8, 1.5, y), cut = i === 5 ? ((j * 5 + 2) % 4) * .24 : 0; return [u * w, 4.72 - y * 3.1 + cut, -.44 + .75 * sin(y * PI) * (1 - u * u * .6) - .05 * u * u]; })); } loft(R, (i, j) => RED.map(x => x * (.75 + ((i * 3 + j * 5) % 4) * .16)), { open: true }); loft(R.map(r => r.map(p => [p[0], p[1], p[2] - .02])), RED.map(x => x * .7), { open: true, flip: true }); }
  // 獸頭骨：額、吻、兩隻彎角、眼窩
  ball([0, 1.95, 4.75], [.42, .40, .52], BONE); ball([0, 1.72, 5.35], [.24, .20, .50], BONE); for (const s of [-1, 1]) { ball([s * .24, 2.02, 5.05], [.12, .12, .13], [.02, .01, .01]); ball([s * .24, 2.02, 5.14], [.05, .05, .05], [1, .14, .06], 1, 6); tube([[s * .30, 2.22, 4.62], [s * .78, 2.62, 4.45], [s * .98, 3.10, 4.75], [s * .80, 3.45, 5.15]], .12, .015, 6, BONE); for (let i = 0; i < 3; i++) tube([[s * (.17 - i * .02), 1.60, 5.35 + i * .16], [s * (.17 - i * .02), 1.38, 5.37 + i * .16]], .035, .006, 4, BONE); }
  // 倒掛的燈：座在上，尖朝下，光往上漏
  tube([[0, 1.5, 4.5], [0, 1.1, 5.7], [0, .62, 6.2]], .05, .035, 5, IN); { const L = [[.05, .62], [.20, .56], [.24, .34], [.15, .06], [.03, -.10]]; loft(L.map(([r, y]) => Array.from({ length: 8 }, (_, j) => [cos(j / 8 * TAU) * r, y, 6.2 + sin(j / 8 * TAU) * r])), [1, .16, .07], { e: 1 }); }
  const nB = v.length / 10;
  // 墨船
  const K = [.022, .028, .038], K2 = [.055, .066, .084]; hull(3.9, .92, .42, .95, (i, j) => (j < 1 || j > 7 ? [.10, .13, .17] : K.map(x => x * (.8 + .6 * ((i + j * 2) % 3) / 3))), K2, 16);
  { const R = [], M = 10; for (let i = 0; i <= 6; i++) { const z = -1.35 + i * .42; R.push(Array.from({ length: M + 1 }, (_, j) => { const a = j / M * PI; return [cos(a) * .90, .52 + sin(a) * 1.18, z]; })); } loft(R, (i, j) => K2.map(x => x * ((i & 1) ? 1.5 : .9)), { open: true, flip: true }); loft(R.map(r => r.map(p => [p[0] * .96, p[1] * .985, p[2]])), K, { open: true }); }
  for (const z of [-2.3, 1.9]) { const y = .42; tri([-.72, y, z - .2], [.72, y, z - .2], [.72, y, z + .2], K2); tri([-.72, y, z - .2], [.72, y, z + .2], [-.72, y, z + .2], K2); }
  tube([[0, 1.5, 3.62], [0, 2.35, 3.70], [0, 2.5, 4.05]], .035, .022, 5, K); { const L = [[.03, 2.42], [.13, 2.34], [.16, 2.18], [.13, 2.02], [.04, 1.96]]; loft(L.map(([r, y]) => Array.from({ length: 8 }, (_, j) => [cos(j / 8 * TAU) * r, y, 4.05 + sin(j / 8 * TAU) * r])), [.62, .86, 1], { e: 1 }); }
  return { d: new Float32Array(v), nB, nI: v.length / 10 - nB };
}
const MV = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;uniform mat4 xM[4];out vec3 vN,vW,vO;out vec4 vC;void main(){vO=aP;mat4 m=xM[gl_InstanceID];vec4 w=m*vec4(aP,1.);vW=w.xyz;vN=mat3(m)*aN;vC=aC;gl_Position=uVP*w;}`;
const MF = `in vec3 vN,vW,vO;in vec4 vC;out vec4 o;uniform vec4 xL;void main(){if(vW.y<uClipY)discard;vec3 n=normalize(vN),V=normalize(uCam-vW);if(dot(n,V)<0.)n=-n;float gr=.70+.42*vnoise(vec2(vO.z*1.3,vO.y*11.+vO.x*7.))+.22*vnoise(vec2(vO.z*9.,vO.x*9.+vO.y*3.));float w=max(dot(n,uL)*.65+.35,0.),r=pow(1.-max(dot(n,V),0.),3.);vec3 c=vC.rgb*gr*(uSunC*w*.62+uAmb*(1.05+.35*n.y))+xL.rgb*r*xL.a;c=mix(c,vC.rgb*2.2,vC.a);vec3 f=fog(c,vW);o=vec4(mix(f,vC.rgb*1.8,vC.a*.7),1.);}`;
// ---- 光、雲、線、水：一次畫完 ----
const XV = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aQ;layout(location=2) in vec4 aC;out vec4 vQ;out vec4 vC;out vec3 vW;void main(){vQ=vec4(aQ.xyz,aP.w);vC=aC;vW=aP.xyz;gl_Position=uVP*vec4(aP.xyz,1.);}`;
const XF = `in vec4 vQ;in vec4 vC;in vec3 vW;out vec4 o;uniform highp sampler2D uSceneD;float lz(float d){return 800./(5000.08-(d*2.-1.)*4999.92);}
void main(){float zs=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r),z=lz(gl_FragCoord.z),soft=clamp((zs-z)/(vQ.w>1.5&&vQ.w<2.5?6.:.6)+.25,0.,1.);if(z>zs+.4)discard;vec2 q=vQ.xy;float k=vQ.w;
 if(k<.5){float r=length(q);if(r>1.)discard;o=vec4(vC.rgb*(exp(-r*r*30.)*1.6+exp(-r*4.5)*.45)*(1.-r)*vC.a*soft,0.);}
 else if(k<1.5){float e=1.-abs(q.x);o=vec4(vC.rgb*(pow(e,3.)+.35*pow(e,14.)*3.)*vC.a*soft,0.);}
 else if(k<2.5){float r=dot(q,q);if(r>1.)discard;float n=vnoise(q*2.1+vQ.z*17.)*.6+vnoise(q*4.7+vQ.z*31.+uTime*.05)*.4,a=(1.-r)*(1.-r)*smoothstep(.22,.72,n)*vC.a*soft*smoothstep(4.,16.,z);o=vec4(vC.rgb*(.72+.5*n)*a,a);}
 else if(k<3.5){float e=abs(q.x),u=q.y;float n=vnoise(vec2(q.x*vQ.z*.35,u*.5)+vec2(0.,uTime*.12)),rip=vnoise(vec2(q.x*vQ.z*1.6,u*1.7-uTime*.8));float w=.095+.03*vnoise(vec2(u*.12,3.));float mid=1.-smoothstep(w*.45,w,e+.02*(n-.5)),edge=exp(-abs(e-w)*vQ.z*1.7);float dk=(1.-smoothstep(.62,1.,e))*vC.a;vec3 lit=vec3(.42,.66,.78)*(.30+.55*rip*rip)+vec3(.8,.95,1.)*pow(rip,9.)*1.5;float a=dk*mix(.90,.46,mid);float fr=pow(1.-clamp(normalize(uCam-vW).y,0.,1.),4.);vec3 bl=fog(vec3(.006,.010,.016)*(1.+.8*n)+uAmb*fr*(.22+.16*rip),vW);o=vec4(bl*dk+(lit*mid*.62+vec3(.55,.85,1.)*edge*.24)*vC.a,a);}
 else{float h=q.y,x=q.x*3.,yy=(h-.62)/.36,r=q.x*q.x*1.05+yy*yy;float n=vnoise(vec2(x*1.5+uTime*.02,h*5.-uTime*.012))*.55+vnoise(vec2(x*3.7-uTime*.03,h*11.))*.30+vnoise(vec2(x*8.3,h*23.))*.15;float d=smoothstep(.10,.62,n*1.15+.32-r*.95)*(1.-smoothstep(.75,1.,r));
  vec3 cc=mix(vec3(.20,.105,.125),vec3(.50,.155,.125),smoothstep(.80,.34,h)*(.45+.75*n));float a=d*.80;float rx=q.x*1.5,rain=exp(-rx*rx*3.)*smoothstep(.04,.40,h)*(1.-smoothstep(.40,.62,h))*(.35+.65*vnoise(vec2(x*5.,h*1.4+uTime*.05)));a=max(a,rain*.34);vec3 c=mix(vec3(.46,.12,.10),cc,clamp(d*1.6,0.,1.))*a;
  for(int k=0;k<5;k++){float f=float(k);vec2 l=vec2(x-(f-2.)*.17-.05*sin(f*5.),(h-.27-.035*sin(f*2.3+1.))*1.55);float e=length(l);c+=vec3(1.,.70,.34)*(exp(-e*e*9000.)*2.4+exp(-e*46.)*.42)*(.88+.12*sin(uTime*(2.3+f*.4)+f*4.));}o=vec4(c,a)*vC.a;}
}`;
const R = { ok: 0 }, MAXV = 6 * 220; let xn = 0;
function init() {
  if (R.ok) return R.ok > 0; try {
    const m = meshes(); R.nB = m.nB; R.nI = m.nI; R.pM = program(MV, MF, 'weiBoat'); R.vM = gl.createVertexArray(); gl.bindVertexArray(R.vM); const b = buf(m.d); attr(0, b, 3, 40, 0); attr(1, b, 3, 40, 12); attr(2, b, 4, 40, 24); gl.bindVertexArray(null); R.mx = new Float32Array(64);
    R.pX = program(XV, XF, 'weiVoy'); R.d = new Float32Array(MAXV * 12); R.vX = gl.createVertexArray(); gl.bindVertexArray(R.vX); R.bX = buf(R.d, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); attr(0, R.bX, 4, 48, 0); attr(1, R.bX, 4, 48, 16); attr(2, R.bX, 4, 48, 32); gl.bindVertexArray(null); R.ok = 1;
  } catch (e) { R.ok = -1; XX.logErr('wei.voyage', e); } return R.ok > 0;
}
function drawM(refl) {
  if (!V.on || !init()) return; const ink = V.ink, L = ink ? [ink] : V.foes || []; if (!L.length || refl && !ink) return; let n = 0; for (const f of L) { if (f.vis === false || n > 3) continue; R.mx.set(GLB.mats(f.x, f.y, f.z, f.yaw, f.pitch || 0, f.roll || 0), n++ * 16); } if (!n) return;
  gl.useProgram(R.pM); setCommon(R.pM); gl.uniformMatrix4fv(R.pM.u('xM[0]'), false, R.mx); gl.uniform4f(R.pM.u('xL'), ...(ink ? [.12, .24, .31, .55] : [.75, .10, .05, .55])); gl.disable(gl.CULL_FACE); gl.bindVertexArray(R.vM); gl.drawArraysInstanced(gl.TRIANGLES, ink ? R.nB : 0, ink ? R.nI : R.nB, n); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); stats.draws++;
}
const vtx = (x, y, z, k, u, v, s, c, a) => { if (xn >= MAXV) return; R.d.set([x, y, z, k, u, v, s, 0, c[0], c[1], c[2], a], xn++ * 12); };
const QD = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
function card(x, y, z, rx, ry, k, c, a, s) { const e = cam.pos, f = [e[0] - x, e[1] - y, e[2] - z], l = hyp(f[0], f[2]) || 1, r = [f[2] / l, 0, -f[0] / l], L = hyp(l, f[1]) || 1, up = [-f[0] * f[1] / l / L, l / L, -f[2] * f[1] / l / L]; for (const [u, v] of QD) vtx(x + r[0] * u * rx + up[0] * v * ry, y + up[1] * v * ry, z + r[2] * u * rx + up[2] * v * ry, k, u, v, s || 0, c, a); }
function strip(a, b, w0, w1, c, a0, a1) { const e = cam.pos, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = p => { const q = [e[0] - p[0], e[1] - p[1], e[2] - p[2]], m = [d[1] * q[2] - d[2] * q[1], d[2] * q[0] - d[0] * q[2], d[0] * q[1] - d[1] * q[0]], l = hyp(...m) || 1; return m.map(x => x / l); }, na = n(a), nb = n(b); for (const [u, v] of QD) { const q = v < 0 ? a : b, m = v < 0 ? na : nb, w = v < 0 ? w0 : w1; vtx(q[0] + m[0] * u * w, q[1] + m[1] * u * w, q[2] + m[2] * u * w, 1, u, v, 0, c, v < 0 ? a0 : a1); } }
function drawX() {
  if (!V.on || !init()) return; xn = 0; (V.mode === 'chase' ? fxChase : V.mode === 'ferry' ? fxFerry : fxFilm)(); if (!xn) return;
  gl.useProgram(R.pX); setCommon(R.pX); gl.bindBuffer(gl.ARRAY_BUFFER, R.bX); gl.bufferSubData(gl.ARRAY_BUFFER, 0, R.d, 0, xn * 12); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.disable(gl.CULL_FACE); gl.bindVertexArray(R.vX); gl.drawArrays(gl.TRIANGLES, 0, xn); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); stats.draws++;
}
XX.onReady(() => { XX.draw.push(Object.assign(drawM, { label: 'wei:boats' })); XX.drawFxLate.push(Object.assign(drawX, { label: 'wei:voyage' })); }, 'wei:voyage');

// =====================================================================================================
// 2. 主角站在船上：借引擎的「木筏」狀態（不走路、不碰撞、不挨打），位置每幀跟著舵位
// =====================================================================================================
{ const r0 = raftDeck; raftDeck = function (dt, mx, mz) { if (!V.on) return r0.apply(this, arguments); P.vx = P.vz = 0; V.mx = mx; V.mz = mz; }; }   // eslint-disable-line no-global-assign
{ const e0 = envUpdate; envUpdate = function (dt) { if (!V.on) return e0(dt); P.onRaft = false; const x = P.x, y = P.y, z = P.z; try { e0(dt); } finally { P.onRaft = V.on; P.x = x; P.y = y; P.z = z; if (V.on) sit(); } }; }   // eslint-disable-line no-global-assign
function sit() {
  let q, h; if (V.ink) { q = V.ink; h = V.seat || [0, .06, -2.75]; } else { if (!V.b) return; q = V.b.P; h = V.helm || V.b.anchors.helm; } const m = GLB.mats(q.x, q.y, q.z, q.yaw, q.pitch || 0, q.roll || 0);
  P.x = m[0] * h[0] + m[4] * h[1] + m[8] * h[2] + m[12]; P.y = m[1] * h[0] + m[5] * h[1] + m[9] * h[2] + m[13] + .02; P.z = m[2] * h[0] + m[6] * h[1] + m[10] * h[2] + m[14]; P.yaw = q.yaw + (V.turn || 0); P.air = P.fly = P.swim = false; P.vy = P.vx = P.vz = 0;
}
const aboard = () => { if (P.fly && XX.playerFx.land) XX.playerFx.land(); P.fly = P.air = P.swim = false; S.horse = false; S.legs = []; P.dodge = P.atk = 0; try { if (XX.playerFx.isMeditating()) XX.playerFx.meditate(false); } catch (e) { /* 沒在打坐 */ } P.onRaft = true; };

// ---- 略過鈕（短片用）----
let SK = null; function skipUi(on) {
  if (on && !SK) { const s = D.createElement('style'); s.textContent = '#wvS{position:fixed;inset:0;z-index:44;display:none;touch-action:none}#wvS.on{display:block}#wvS i{position:absolute;left:0;right:0;height:8.5%;background:#0b0a0b;transform:translateY(-101%);transition:transform .6s}#wvS i.d{bottom:0;transform:translateY(101%)}#wvS.in i{transform:none}#wvS button{position:absolute;right:calc(18px + env(safe-area-inset-right));top:calc(1.6vh + env(safe-area-inset-top));min-height:44px;min-width:76px;border:0;background:none;font:400 16px/1 "Kaiti TC","STKaiti","DFKai-SB","BiauKai","KaiTi","Noto Serif TC",serif;letter-spacing:.14em;color:#f4e6c4;text-shadow:0 1px 4px #000;cursor:pointer;opacity:.85}body.bt-scene #weiSay{z-index:45;top:auto;bottom:12%}'; D.head.appendChild(s); SK = D.createElement('div'); SK.id = 'wvS'; SK.innerHTML = '<i></i><i class="d"></i><button type="button">略過</button>'; D.body.appendChild(SK); for (const n of ['pointerdown', 'mousedown', 'click', 'touchstart', 'touchend']) SK.addEventListener(n, e => { if (e.cancelable && n !== 'click') e.preventDefault(); e.stopPropagation(); if (n === 'pointerdown' && e.target.tagName === 'BUTTON') skip(); }, { passive: false }); }
  if (!SK) return; SK.classList.toggle('on', on); SK.classList.remove('in'); if (on) requestAnimationFrame(() => SK.classList.add('in'));
}
function skip() { if (!V.on || V.out) return false; if (V.mode === 'chase') { finish(); return true; } V.out = 1; return true; }
addEventListener('keydown', e => { if (!V.on || V.mode === 'chase' || /^F\d+$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && /^(Escape|Space|Enter)$/.test(e.code)) skip(); }, true);
{ const d = Object.getOwnPropertyDescriptor(B, 'film'), f0 = B.filmSkip; Object.defineProperty(B, 'film', { configurable: true, get: () => (d && d.get ? d.get.call(B) : null) || (V.on && V.mode !== 'chase' ? V : null) }); B.filmSkip = function () { return V.on && V.mode !== 'chase' ? skip() : f0 ? f0.apply(this, arguments) : false; }; }

// =====================================================================================================
// 3. 開始、結束。結束的次序：這一步先做完（引擎認得的是這一步），再離開圍山，最後才移到地上
// =====================================================================================================
function begin(id, st) {
  if (V.on || XX.player.dead) return; const o = st.o; Object.assign(V, { on: true, id, st, o, mode: o.mode || 'chase', t: 0, i: 0, out: 0, k: 0, turn: 0, ink: null, b: null, helm: null, seat: null, foes: [], arr: [], figs: [], boats: [], puffs: null, hits: 0, ask: false, dark: 0, dim: 0, back: { x: P.x, y: P.y, z: P.z, yaw: P.yaw }, cd: cam.dist, cp: cam.pitch, still: calm(), mx: 0, mz: 0, skipOk: false, last: false, askT: 0, autoT: 0, idle: 0, ly: 0, shk: 0, rb: 0, pend: 0, sh: -1 });
  aboard(); const T = XX.playerFx.tune; V.z0 = [T.zoomMax, T.zoomMaxFly]; if (XX.boat.fly && XX.boat.fly.b && mine() && V.mode === 'chase') V.hid = true; V.wait = .35; XX.ui.fade(700, () => { if (!V.on || V.id !== id) return; (V.mode === 'chase' ? chase0 : V.mode === 'ferry' ? ferry0 : film0)(); V.go = true; I.rebuild(); }); V.go = false;
}
function stop() {
  if (!V.on) return; const film = V.mode !== 'chase', was = V.go; V.on = V.go = false; V.pend = 0; P.onRaft = false; const T = XX.playerFx.tune; [T.zoomMax, T.zoomMaxFly] = V.z0; if (V.b) V.b.free(); for (const b of V.boats) b.free(); for (const f of V.figs) I.rmFig(f); V.b = null; V.boats = []; V.figs = []; V.foes = []; V.arr = []; V.ink = null; say(''); if (W.air) W.air.flash = 0; W.count(null);
  if (V.hid) { V.hid = false; const F = XX.boat.fly; if (F.b) F.b.vis = F.mode !== 'gone'; } if (film && was) { XX.cam.stage(null); D.body.classList.remove('bt-scene'); skipUi(false); if (XX.state === 'menu') XX.setState('play'); } cam.dist = clamp(V.cd || 6, 3, 14); cam.pitch = V.cp || -.15; P.vx = P.vy = P.vz = 0; const b = V.back; if (b) { P.x = b.x; P.y = b.y; P.z = b.z; P.yaw = b.yaw; } if (XX.cam.snap) XX.cam.snap();
}
/** 到了（或略過）：漆黑裡換地方 */
function finish() {
  if (V.pend) return; V.pend = 1; const { id, st, o } = V, e = o.end || {}; XX.ui.fade(e.fade || 1200, () => { if (!V.on || V.id !== id || G.raw(id) !== st) return; stop(); G.finish(id, st); land(st); });      // 先做完再離開：一離開圍山，引擎看到的這一步就變成「入局」了
}
function land(st) { const e = st.o.end || {}; if (!e.to) return; const p = G.place(e.to); if (W.on && !(hyp(p.x, p.z) < 330 && p.y > 100)) W.leave('over', { put: false }); W.own(() => XX.teleport(p.x, p.z, e.yaw || 0, p.y + .2)); cam.yaw = e.yaw || 0; if (XX.cam.snap) XX.cam.snap(); }

// ---- chase ----
const SLOT = [[-14, 3, 7], [13.5, 5, 2], [-21, 8.5, 18], [20, -2, 14]], X0 = -8, Z0 = 262, VZ = 7.5;
function chase0() {
  const s = spec(), b = V.b = GLB.make(s, { now: true }); Object.assign(V, { x: X0, y: 160, z: Z0, vx: 0, vy: 0, roll: 0, pitch: 0, next: 21, big: B.T.SPAN[s.grade] || 12, warn: null }); b.pose({ x: V.x, y: V.y, z: V.z, yaw: 0, sail: 1, wing: .9, speed: .9, bob: .4 }); const T = XX.playerFx.tune; T.zoomMax = T.zoomMaxFly = 46; cam.dist = (V.big * 1.25 + 7) * wide(); cam.yaw = 0; cam.pitch = -.20; W.phase = W.on ? 'boat' : W.phase; sit(); XX.cam.snap(); clouds(); toast(D.body.classList.contains('touch') ? '搖桿：左右、高低' : 'A D 左右　W S 高低'); W.snd('drum');
}
function clouds() { const n = [9, 14, 20, 26, 32][W.q()]; V.puffs = Array.from({ length: n }, (_, i) => ({ x: (rnd() * 2 - 1) * 70, y: (rnd() * 2 - 1) * 26 - 6, z: rnd() * 260 - 60, s: 9 + rnd() * 15, r: rnd(), v: 24 + rnd() * 14, i })); V.lines = Array.from({ length: n >> 1 }, () => ({ x: (rnd() * 2 - 1) * 24, y: (rnd() * 2 - 1) * 12, z: rnd() * 90 - 30 })); }
const code = (a, c) => { const m = XX.keyMap && XX.keyMap[a]; return !!(Array.isArray(m) ? m.some(k => XX.keys.has(k)) : m && XX.keys.has(m)) || XX.keys.has(c); };
function hit(big) { V.hits++; V.dim = Math.min(.75, V.hits * .22); V.shk = 1; if (!V.still) HIT.shake = Math.max(HIT.shake || 0, big ? .5 : .28); W.snd('hit'); if (big) return; if (V.hits === 1) toast('船身一震，燈暗了一格。'); }
function chaseTick(dt) {
  const o = V.o, sec = o.sec || 75, b = V.b, play = XX.state === 'play' && !P.lock; let mx = play ? V.mx || 0 : 0, my = play ? V.mz || 0 : 0; if (play) { if (code('jump', 'Space')) my += 1; if (code('descend', 'KeyX')) my -= 1; } const m = hyp(mx, my); if (m > 1) { mx /= m; my /= m; } if (V.t > sec - FIN) { mx *= .3; my *= .3; }
  V.vx += (-mx * 13 - V.vx) * Math.min(1, dt * 3); V.vy += (my * 9 - V.vy) * Math.min(1, dt * 3); V.x = clamp(V.x + V.vx * dt, X0 - 40, X0 + 40); if (Math.abs(V.x - X0) >= 40) V.vx *= .5; V.y = clamp(V.y + V.vy * dt, 150, 190); V.z += VZ * dt; const K = V.still ? .25 : 1;
  V.shk = Math.max(0, (V.shk || 0) - dt * .7); const fin = V.t > sec - FIN + 1.1 && V.last; V.roll += (-(V.vx / 13) * -.34 * K + (fin ? -.42 : 0) + V.shk * sin(V.t * 21) * .10 * K - V.roll) * Math.min(1, dt * 2.6); V.pitch += (clamp(V.vy / 22, -.3, .3) * K - (V.dark > 0 ? .22 : 0) - V.pitch) * Math.min(1, dt * 2.4); if (V.dark > 0) { V.vy = -9; V.y -= dt * V.dark * 16; }
  b.pose({ x: V.x, y: V.y, z: V.z, yaw: clamp(V.vx / 40, -.32, .32), roll: V.roll, pitch: V.pitch, sail: fin ? .55 : 1, wing: .9, speed: fin ? .4 : .95, turn: clamp(-V.vx / 13, -1, 1), boost: V.t < 3 ? .6 : .15, bob: .4, lamp: V.dark > 0 ? 0 : Math.max(.1, 1.15 - V.dim), hurt: fin ? .7 : V.hits * .1, core: null });
  if (cam.yaw || cam.pitch) { if (Math.abs(cam.yaw - (V.ly || 0)) > 1e-4) V.idle = 0; else V.idle = (V.idle || 0) + dt; if (V.idle > .8) { let d = (0 - cam.yaw) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; cam.yaw += d * (1 - Math.exp(-dt * 1.6)); cam.pitch += (-.20 - cam.pitch) * (1 - Math.exp(-dt * .7)); } V.ly = cam.yaw; }
  // 追兵：各有各的位置，跟得有快有慢；夾在兩舷稍前，鏡頭裡看得見（直的手機收窄、放遠）
  const n = Math.min(4, o.foes == null ? 4 : o.foes); if (V.t > 12.5 && V.foes.length < n) for (let i = V.foes.length; i < n; i++) V.foes.push({ i, in: 12.5 + i * .8, x: V.x + SLOT[i][0] * 2.4, y: V.y + SLOT[i][1] + 6, z: V.z - 80 - i * 9, yaw: 0, vis: true });
  for (const f of V.foes) { const s = SLOT[f.i], g = V.big / 12, w = V.t * .5 + f.i * 2.1, np = 1 - clamp(innerWidth / Math.max(1, innerHeight) / 1.5, .3, 1), tx = V.x + s[0] * g * (1 - np * .85) + sin(w) * 2.4 * (1 - np), ty = V.y + s[1] * (1 + np * 1.6) + cos(w * 1.3) * 1.4 + (V.dark > 0 ? V.dark * 9 : 0), tz = V.z + s[2] * g + np * 24 + sin(w * .7) * 3 + (V.dark > 0 ? V.dark * 22 : 0), k = 1 - Math.exp(-dt * (V.t < 20 ? .75 : 1.5)), px = f.x, py = f.y; f.x += (tx - f.x) * k; f.y += (ty - f.y) * k; f.z += VZ * dt + (tz - f.z - VZ * dt) * k; const v = (f.x - px) / Math.max(dt, .001); f.yaw += (clamp(v / 26, -.4, .4) + (V.x - f.x > 0 ? .10 : -.10) - f.yaw) * Math.min(1, dt * 3); f.roll = lerp(f.roll || 0, clamp(v / 20, -.5, .5) * .7, Math.min(1, dt * 3)); f.pitch = clamp((f.y - py) / Math.max(dt, .001) / 30, -.3, .3); }
  // 箭：先一條紅線，1.2 秒後放；放出來以後只會轉一點，讓得開
  if (!V.warn && !V.last && V.foes.length && V.t > V.next && V.t < sec - FIN - 3) { V.warn = { f: V.foes[rnd() * V.foes.length | 0], t: 1.2 }; V.next = V.t + 4 + rnd() * 1.2; W.snd('arrow', { pan: V.warn.f.i & 1 ? .5 : -.5 }); }
  if (!V.last && V.t > sec - FIN) { V.last = true; V.warn = { f: V.foes[0] || { x: V.x - 14, y: V.y + 4, z: V.z - 10 }, t: .8, sure: true }; W.snd('arrow', { pan: -.6 }); }
  if (V.warn && (V.warn.t -= dt) <= 0) { const f = V.warn.f, q = [f.x, f.y + 1.6, f.z + 4], d = [V.x - q[0], V.y + .8 - q[1], V.z - q[2]], l = hyp(...d) || 1; V.arr.push({ p: q, d: d.map(x => x / l), v: Math.max(22, l / .85), t: 0, sure: V.warn.sure }); V.warn = null; }
  for (const a of V.arr) { a.t += dt; const e = [V.x - a.p[0], V.y + .6 - a.p[1], V.z - a.p[2]], l = hyp(...e) || 1; if (!a.gone) { const h = a.sure ? 9 : .55; for (let i = 0; i < 3; i++) a.d[i] += (e[i] / l - a.d[i]) * Math.min(1, dt * h); const n2 = hyp(...a.d) || 1; a.d = a.d.map(x => x / n2); } if (a.d[0] * e[0] + a.d[1] * e[1] + a.d[2] * e[2] < 0) a.gone = true; for (let i = 0; i < 3; i++) a.p[i] += a.d[i] * a.v * dt; a.p[2] += VZ * dt; if (!a.done && (l < 2.6 || a.sure && l < 4)) { a.done = true; a.t = 9; hit(a.sure); if (a.sure) { say('左翼一沉。', 2.6); V.askT = V.t + 1.6; } } } V.arr = V.arr.filter(a => a.t < 3.2);
  // 滅燈
  if (V.last && !V.askT && V.t > sec - 2) V.askT = V.t; if (V.askT && V.t > V.askT && !V.ask && !V.dark) { V.ask = true; I.rebuild(); say('「滅燈！」你對自己說。', 3); V.autoT = V.t + 3; } if (V.ask && V.t > V.autoT) lampOff(); if (V.dark > 0) { V.dark += dt; if (V.dark > 2.6 && !V.pend) { say('船和你，一起掉進黑的地方。', 3); finish(); } }
  if (!V.skipOk && V.t > 15 && !V.last) { V.skipOk = true; I.rebuild(); } if (V.last && V.skipOk && !V.ask) { V.skipOk = false; I.rebuild(); } if (V.skipOk && (V.rb = (V.rb || 0) + dt) > 4) { V.rb = 0; I.rebuild(); }      // 船一直在走，那個點跟著挪
}
function lampOff() { if (V.dark) return; V.ask = false; V.dark = .001; if (W.air) { W.air.flash = 1; W.air.fl = 6; } W.snd('low'); I.rebuild(); }
function fxChase() {
  if (!V.b || !V.puffs) return; const dk = [.34, .055, .05], dim = V.dark > 0 ? .35 : 1;
  for (const p of V.puffs) { const z = ((p.z - V.t * p.v) % 260 + 260) % 260 - 60; const y = V.y * .4 + 66 * 1 + p.y + 24; card(V.x * .35 + X0 * .65 + p.x + (p.x > 0 ? 10 : -10), y, V.z + z, p.s, p.s * .55, 2, p.i % 3 ? dk : [.16, .035, .045], .55 * ss(200, 130, z) * dim, p.r); }
  for (const p of V.lines) { const z = ((p.z - V.t * 64) % 120 + 120) % 120 - 40, x = V.x + p.x, y = V.y + p.y; strip([x, y, V.z + z], [x, y, V.z + z + 5], .02, .035, [1, .55, .45], 0, .30 * dim); }
  for (const f of V.foes) { const m = GLB.mats(f.x, f.y, f.z, f.yaw, f.pitch || 0, f.roll || 0), L = [m[4] * .3 + m[8] * 6.2 + m[12], m[5] * .3 + m[9] * 6.2 + m[13], m[6] * .3 + m[10] * 6.2 + m[14]]; card(L[0], L[1], L[2], 2.6, 2.6, 0, [1, .20, .08], .95); strip([f.x, f.y - .2, f.z - 13], [f.x, f.y + .1, f.z - 4], .1, .8, [.8, .10, .06], 0, .30); }
  if (V.warn) { const f = V.warn.f, u = 1 - V.warn.t / 1.2; strip([f.x, f.y + 1.6, f.z + 4], [V.x, V.y + .8, V.z], .05 + u * .05, .10 + u * .10, [1, .12, .06], .9, .35 + .65 * u); card(V.x, V.y + .8, V.z, 1.6 - u * .7, 1.6 - u * .7, 0, [1, .14, .06], .5 + .4 * u); }
  for (const a of V.arr) if (a.t < 3) { const q = a.p, L = 4.2; strip([q[0] - a.d[0] * L, q[1] - a.d[1] * L, q[2] - a.d[2] * L], q, .03, .17, [1, .24, .10], 0, 1.6); card(q[0], q[1], q[2], .9, .9, 0, [1, .42, .22], 1); }
}

// ---- ferry ----
function ferry0() {
  const o = V.o, L = o.path.map(([x, z]) => [x, z]), len = [0]; for (let i = 1; i < L.length; i++) len.push(len[i - 1] + hyp(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); V.L = L; V.len = len; const y = o.y == null ? waterH(L[1][0], L[1][1]) : o.y; V.wy = y; V.ink = { x: L[0][0], y: y + .12, z: L[0][1], yaw: 0, pitch: 0, roll: 0 }; V.seat = [0, .10, -2.6]; { const all = len[len.length - 1], wet = q => { const c = onPath(q); return waterH(c[0], c[1]) - hAt(c[0], c[1]) > .35; }; let a = 0, b = all; while (a < all * .45 && !(wet(a) && wet(Math.max(0, a - 3)))) a += .5; while (b > all * .55 && !(wet(b) && wet(Math.min(all, b + 3)))) b -= .5; V.s0 = a; V.s1 = b; }      // 兩頭是岸：船只走有水的那一段
  if (o.shore) { const [n, x, z, w] = o.shore, f = I.mkFig(n, { x, z, y: XX.groundY(x, z, y + 3) }, {}); f.wei = 1; f.yaw = w || Math.atan2(L[1][0] - x, L[1][1] - z); V.figs.push(f); } filmOn();
}
function onPath(s) { const L = V.L, n = V.len; let i = 1; while (i < L.length - 1 && s > n[i]) i++; const f = clamp((s - n[i - 1]) / (n[i] - n[i - 1] || 1), 0, 1), p = (k) => L[clamp(k, 0, L.length - 1)], a = p(i - 2), b = p(i - 1), c = p(i), d = p(i + 1), cr = k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f); return [cr(0), cr(1)]; }
function filmOn() { XX.setState('menu'); D.body.classList.add('bt-scene'); skipUi(true); sit(); }
function ferryTick(dt) {
  const o = V.o, sec = o.sec || 32, all = V.len[V.len.length - 1], u = clamp(V.t / sec, 0, 1), e = u < .12 ? u * u / .24 : u > .88 ? 1 - .06 - (1 - u) * (1 - u) / .24 + .06 : u - .06, s = lerp(V.s0, V.s1, clamp(e / .94, 0, 1)), a = onPath(s), b = onPath(Math.min(all, s + 2)), k = V.ink; if (hyp(b[0] - a[0], b[1] - a[1]) > .05) { const w = Math.atan2(b[0] - a[0], b[1] - a[1]); let d = w - k.yaw; while (d > PI) d -= TAU; while (d < -PI) d += TAU; k.yaw += V.t < .1 ? d : d * Math.min(1, dt * 1.5); } k.x = a[0]; k.z = a[1]; k.y = V.wy + .10 + sin(V.t * 1.1) * .03; k.roll = sin(V.t * .8) * .018; k.pitch = sin(V.t * .63) * .012; V.s = s; sit();
  // 三個鏡頭：船側近看、船尾看出去、高一點看整條水路
  const f = [k.x, k.y + 1.2, k.z], n = V.t < sec * .34 ? 0 : V.t < sec * .70 ? 1 : 2, w = wide(); XX.cam.stage(n === 0 ? { focus: [f[0] + sin(k.yaw) * 1.2, f[1], f[2] + cos(k.yaw) * 1.2], yaw: k.yaw + 2.15 - V.t * .020, pitch: -.13, dist: 13.5 * w, fov: 42, snap: V.sh !== n } : n === 1 ? { focus: [f[0] + sin(k.yaw) * 2, f[1] + .3, f[2] + cos(k.yaw) * 2], yaw: k.yaw + .20 + (V.t - sec * .34) * .012, pitch: -.20, dist: 11.5 * w, fov: 46, snap: V.sh !== n } : { focus: f, yaw: k.yaw - .22 + (V.t - sec * .7) * .015, pitch: -.30, dist: 17 * w, fov: 44, snap: V.sh !== n }); V.sh = n; if (V.t >= sec) finish();
}
const wide = () => (innerWidth / Math.max(1, innerHeight) < 1 ? 1.3 : 1);
function fxFerry() {
  if (!V.ink || !V.L) return; const all = V.len[V.len.length - 1], y = V.wy + .055, N = 26, HW = 26, P0 = onPath(0), pt = i => { const s = clamp(-14 + i / N * (all + 28), -14, all + 14); if (s < 0) { const q = onPath(1), l = hyp(q[0] - P0[0], q[1] - P0[1]) || 1; return [P0[0] + (q[0] - P0[0]) / l * s, P0[1] + (q[1] - P0[1]) / l * s, s]; } if (s > all) { const a = onPath(all - 1), b = onPath(all), l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [b[0] + (b[0] - a[0]) / l * (s - all), b[1] + (b[1] - a[1]) / l * (s - all), s]; } return [...onPath(s), s]; };
  const Q = []; for (let i = 0; i <= N; i++) { const a = pt(Math.max(0, i - 1)), b = pt(Math.min(N, i + 1)), c = pt(i), l = hyp(b[0] - a[0], b[1] - a[1]) || 1; Q.push([c[0], c[1], (b[1] - a[1]) / l, -(b[0] - a[0]) / l, c[2]]); } const fa = i => Math.min(1, i / 3, (N - i) / 3) * ss(0, 2.5, V.t);
  for (let i = 0; i < N; i++) for (const [u, v] of QD) { const q = v < 0 ? Q[i] : Q[i + 1]; vtx(q[0] + q[2] * u * HW, y, q[1] + q[3] * u * HW, 3, u, q[4], HW, [1, 1, 1], fa(v < 0 ? i : i + 1)); }
  const k = V.ink, m = GLB.mats(k.x, k.y, k.z, k.yaw, k.pitch, k.roll), T = (a, b, c) => [m[0] * a + m[4] * b + m[8] * c + m[12], m[1] * a + m[5] * b + m[9] * c + m[13], m[2] * a + m[6] * b + m[10] * c + m[14]], l = T(0, 2.18, 4.05); card(l[0], l[1], l[2], 1.7, 1.7, 0, [.50, .80, 1], .8); for (let i = 0; i < 9; i++) { const u = (V.t * .22 + i / 9) % 1, q = T((i & 1 ? 1 : -1) * (.5 + u * 1.3), .02 + u * .22, -3.4 - u * 6.5); card(q[0], q[1], q[2], .5 + u * 1.5, .22 + u * .35, 2, [.010, .014, .020], .8 * (1 - u) * Math.min(1, u * 5), i * .11); }
}

// ---- film：船隊起航 ----
function film0() {
  const o = V.o, p = G.place(o.at || 'qz_ziyun'); V.o0 = p; V.dir = o.yaw == null ? -PI / 2 : o.yaw; V.yy = Math.max(p.y, XX.groundY(p.x, p.z, p.y + 40)) + (o.lift || 26); const s = spec(); V.b = GLB.make(s, { now: true }); V.big = B.T.SPAN[s.grade] || 12; const n = Math.min(8, o.fleet || 8), sp = (g, i) => { const f = B.fresh(); f.have = true; f.grade = g; f.lv = { core: g * 2, hull: g * 2, sail: g * 2 }; f.name = ''; f.mat = i % 2 ? 'pine' : f.mat; return B.spec(f); };
  for (let i = 0; i < n - 1; i++) { const near = i < (W.q() ? 2 : 1), b = GLB.make(sp(i === 0 ? 3 : i < 4 ? 2 : 1, i), near ? { now: true } : null); b.i = i; V.boats.push(b); } V.shots = o.shots && o.shots.length ? o.shots : [{ k: 'rise', d: 5 }, { k: 'bow', d: 4.5 }, { k: 'far', d: 4.5 }]; V.n = -1; V.nt = 0; filmOn(); filmTick(0);
}
const FL = [[-17, -3, -9], [18, 2, -15], [-31, 3, -30], [33, -2, -34], [-12, 8, -42], [14, -5, -50], [-44, 1, -58], [47, 6, -62]];
// 最後一個鏡頭往前看：四條在前面、兩邊，其餘跟在後頭（換鏡頭的那一刻才換位置，看不見跳）
const FA = [[-19, 1, 30], [20, 6, 44], [-42, 9, 66], [7, -5, 84]];
function filmTick(dt) {
  let s = V.shots[V.n]; if (!s || (V.nt += dt) >= s.d) { V.n++; V.nt = 0; s = V.shots[V.n]; if (!s) { V.n--; finish(); return; } V.sh = -1; say(s.line || '', s.d - .4); } if (V.pend) s = V.shots[V.shots.length - 1];
  const d = V.dir, dx = sin(d), dz = cos(d), rx = cos(d), rz = -sin(d), fly = V.t * 9, up = -22 * (1 - ss(0, V.shots[0].d * .95, V.t)) + (s.k === 'far' ? 15 : 0), at = (a, y, c) => [V.o0.x + rx * a + dx * (c + fly), V.yy + y + up, V.o0.z + rz * a + dz * (c + fly)], g = V.big / 12; const q = at(0, sin(V.t * .5) * .3, 0); V.b.pose({ x: q[0], y: q[1], z: q[2], yaw: d, pitch: up < -.5 ? .08 : .01, roll: sin(V.t * .4) * .02, sail: 1, wing: .8, speed: .7, bob: .4, lamp: null });
  for (const b of V.boats) { const f = s.k === 'far' && FA[b.i] || FL[b.i], p = at(f[0] * g, f[1] + sin(V.t * .45 + b.i) * .5 - (up < 0 ? b.i * .7 * -up / 22 : 0), f[2] * g); b.pose({ x: p[0], y: p[1], z: p[2], yaw: d + sin(b.i * 3 + V.t * .1) * .04, pitch: up < -.5 ? .07 : 0, sail: 1, wing: .7, speed: .6, bob: .6, lamp: null }); }
  const A = V.b.anchors, bow = A.bow || [0, .9, 4]; V.helm = s.k === 'rise' ? null : [0, .02, Math.max(1.2, bow[2] * .52)]; sit(); { const w = V.b.ground(P.x, P.z, P.y + 1.2); if (w != null && s.k !== 'rise') P.y = w + .02; } const w = wide(), sn = V.sh !== V.n; V.sh = V.n;
  if (s.k === 'rise') XX.cam.stage({ focus: [q[0] - dx * 14 * g, q[1] + 2, q[2] - dz * 14 * g], yaw: d + 2.35 - V.nt * .03, pitch: -.02 - V.nt * .008, dist: 30, fov: 58 * w, snap: sn }); else if (s.k === 'bow') XX.cam.stage({ focus: [P.x, P.y + 1.15, P.z], yaw: d + 2.5 + V.nt * .02, pitch: -.05, dist: 3.4 * w, fov: 38, snap: sn }); else XX.cam.stage({ focus: [q[0] - rx * (w > 1 ? 2.4 : 7) * g + dx * 9 * g, q[1] + 5, q[2] - rz * (w > 1 ? 2.4 : 7) * g + dz * 9 * g], yaw: d + .05 - V.nt * .010, pitch: -.03, dist: 27 * g * w, fov: 50, snap: sn });      // 從船的斜後方往前看：船在一邊，山在中間
}
function fxFilm() {
  if (!V.o0) return; const s = V.shots[V.n]; if (!s) return; if (s.k === 'far') { const d = V.dir, q = V.b.P, F = 620, x = q.x + sin(d) * F, z = q.z + cos(d) * F, y = q.y + 6, r = [-cos(d), sin(d)], H = 190, WI = 300; for (const [u, v] of QD) vtx(x + r[0] * u * WI, y + (v + 1) * .5 * H, z + r[1] * u * WI, 4, u, (v + 1) * .5, 0, [1, 1, 1], ss(0, .8, V.nt + .3)); }
  if (!V.puffs) clouds(); const d = V.dir, q = V.b.P, day = [.62, .60, .60]; for (const p of V.puffs) { if (p.i > 12) break; const c = ((p.z - V.t * 9) % 260 + 260) % 260 - 90, a = p.x + (p.x > 0 ? 16 : -16); card(q.x + cos(d) * a + sin(d) * c, q.y - 14 + p.y * .4, q.z - sin(d) * a + cos(d) * c, p.s * 1.3, p.s * .6, 2, day, .34, p.r); }
}

// =====================================================================================================
// 4. 登記
// =====================================================================================================
G.kind('voyage', {
  nodes(id, st) {
    const o = st.o; if (V.on) { if (V.mode !== 'chase' || !V.go) return []; const p = { x: P.x, y: P.y, z: P.z }; if (V.ask) return [{ key: 'lamp', p, r: 60, glow: 0, label: '滅燈', act: () => { lampOff(); return null; } }]; return V.skipOk && !V.last ? [{ key: 'skip', p, r: 60, glow: 0, quiet: true, label: '略過這一段', act: () => { skip(); return null; } }] : []; }
    const p = G.place(st.at || (o.path ? 'w:' + o.path[0].join(',') : 'edge')), go = () => { setTimeout(() => { if (G.raw(id) === st) begin(id, st); }, 0); return null; }, lb = o.label || (o.mode === 'chase' ? '叫船' : o.mode === 'ferry' ? '上船' : '起航');
    return [{ key: 'go', p, r: 3.4, label: lb, act: () => { const t = !mine() && o.noBoat; return t ? G.pages(o.name || '崖口', Array.isArray(t) ? t : [t], [{ label: '上船', pri: true, act: go }]) : go(); } }];
  },
  stop, busy: () => V.on, line: () => (V.on && V.mode === 'chase' ? '（衝出血幕）' : ''), target: () => (V.on ? null : undefined), rt: V, win(id, st) { stop(); setTimeout(() => land(st), 0); }
});
// 船一直在動：「滅燈」「略過」要跟著人走，不然升高三公尺就按不到
XX.reg('tick', Object.assign(function weiVoyage(dt, raw) {
  if (!V.on) return; P.onRaft = true; const r = V.mode === 'chase' ? dt : Math.min(raw || dt, .1); if (V.hid && XX.boat.fly.b) XX.boat.fly.b.vis = false; if (!V.go) { return; } if (XX.state === 'title' || XX.player.dead) { stop(); return; } if (V.mode === 'chase' && XX.state !== 'play') { sit(); return; } V.t += r; if (sayT > 0 && (sayT -= r) <= 0) XX.weiSay('');
  const L = V.o.lines || []; while (V.i < L.length && V.t >= L[V.i][0]) { const q = L[V.i++]; if (!(V.mode === 'chase' && V.last)) say(q[1], q[2]); } if (V.out && !V.pend) finish(); if (V.mode === 'chase') { chaseTick(r); if (V.on) { sit(); for (const n of G.nodes) if (/:(skip|lamp)$/.test(n.key)) { n.o.x = P.x; n.o.y = P.y; n.o.z = P.z; } } } else if (V.mode === 'ferry') ferryTick(r); else filmTick(r);
}, { label: 'weiVoyage' }));
XX.on('state', s => { if (V.on && V.go && V.mode !== 'chase' && s !== 'menu') { if (s === 'title' || s === 'dead') stop(); else XX.setState('menu'); } else if (V.on && s === 'title') stop(); });
W.voyage = V;
})();
