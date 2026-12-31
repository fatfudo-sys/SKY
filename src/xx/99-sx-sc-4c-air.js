// 99-sx-sc-4c-air.js — 〈獸潮〉的煙、火星、塵、灰：一條緩衝、一次繪製。會一直冒的由著色器自己循環（不必每幀算），一次性的（撞門落下來的灰、放箭的塵）寫進後半段的環。
//   撞門在牆頂上看不見，所以讓它感覺得到：城樓簷下落灰、女牆外翻起一股塵、火盆濺火星、床弩跟著一跳、腳下一沉。
//   SC.air：burst(種類, x, y, z, 幾顆, { r 散開, v 速度, up 往上, s 大小, g 長大, life, a })，座標是樓層座標。種類 0 煙 1 火星 2 塵 3 飄灰 4 熱氣。說明：docs/modules/fuben-shouchao.md 第 10 節
const XX = window.XX, MD = XX && XX.modi, SC = XX && XX.shouchao; if (!MD || !MD.floor || !SC) return;
const P = S.player, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, rnd = Math.random, min = Math.min, max = Math.max, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, WZ = SC.WZ, TOP = SC.TOP, err = (w, e) => XX.logErr && XX.logErr('shouchao:air.' + w, e);
const NF = 12, CAP = 760, RING = 220, D = new Float32Array(CAP * NF), A = SC.air = { on: true, n: 0, loop: 0, gate: 0, stat: { burst: 0 } }; let w0 = 0, dirty = 0, lo = 1e9, hi = -1, pr = null, va = null, vb = null, vq = null, bad = false, who = null;
const low = () => typeof qName === 'string' && qName === 'low';
/** 一顆：x y z 出生點、t0 出生時刻（循環的是錯開的量）、vx vy vz、life（負＝循環）、種類、大小、長到幾倍、濃度 */
const put = (i, x, y, z, t0, vx, vy, vz, life, k, s, g, a) => { const o = i * NF; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = t0; D[o + 4] = vx; D[o + 5] = vy; D[o + 6] = vz; D[o + 7] = life; D[o + 8] = k; D[o + 9] = s; D[o + 10] = g; D[o + 11] = a; if (i < lo) lo = i; if (i > hi) hi = i; dirty = 1; };
const loop = (...a) => { if (A.loop < CAP - RING) { put(A.loop++, ...a); } };
const clear = () => { A.loop = 0; w0 = 0; D.fill(0); lo = 0; hi = CAP - 1; dirty = 1; };
A.burst = (k, x, y, z, n, o) => { o = o || {}; const T = XX.time || 0, r = o.r == null ? .6 : o.r, v = o.v == null ? 1 : o.v; if (low()) n = Math.ceil(n * .5); A.stat.burst++; for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = Math.sqrt(rnd()), s = (o.s || .5) * (.6 + rnd() * .8); put(CAP - RING + w0, x + sin(a) * q * r * (o.rx || 1), y + (rnd() - .5) * (o.h || .2), z + cos(a) * q * r * (o.rz || 1), T + (o.late || 0) * rnd(), sin(a) * v * (.4 + rnd()) + (o.vx || 0), (o.up || 0) * (.5 + rnd() * .8), cos(a) * v * (.4 + rnd()) + (o.vz || 0), (o.life || 1.4) * (.7 + rnd() * .6), k, s, o.g || 2, o.a == null ? .5 : o.a); w0 = (w0 + 1) % RING; } };

// ================= 循環的：火盆的煙與火星、鍋上的熱氣、遠處的煙柱、飄灰、谷底的薄塵 =================
function fire(x, y, z, k) { const q = low() ? .55 : 1; for (let i = 0; i < Math.round(5 * q); i++) loop(x + (rnd() - .5) * .2, y + .7, z + (rnd() - .5) * .2, i / 5 * 5 + rnd(), .28 + rnd() * .2, .95 + rnd() * .3, -.10 + rnd() * .2, -(4.4 + rnd() * 1.4), 0, .30 * k, 5.2, .20); for (let i = 0; i < Math.round(8 * q); i++) loop(x + (rnd() - .5) * .5, y + .3, z + (rnd() - .5) * .5, rnd() * 4, .2 + (rnd() - .5) * .9, 1.5 + rnd() * 1.6, (rnd() - .5) * .8, -(1.3 + rnd() * 1.6), 1, .030 + rnd() * .022, .4, 1); }
function column(x, y, z, k) { const n = low() ? 7 : 12; for (let i = 0; i < n; i++) loop(x + (rnd() - .5) * 2, y, z + (rnd() - .5) * 2, i / n * 16 + rnd(), 1.0 + rnd() * .3, 2.2 + rnd() * .5, .15 * (rnd() - .5), -16, 0, 1.4 * k, 5.6, .26); }
const motes = (n, a) => { for (let i = 0; i < n; i++) loop(rnd() * 34, rnd() * 12, rnd() * 34, rnd() * 20, .5 + rnd() * .6, .12 + rnd() * .3, .1 - rnd() * .5, -(6 + rnd() * 6), 3, .018 + rnd() * .022, 1, a * (.4 + rnd() * .6)); };
function build(run) {
  clear(); const F = run.F, q = low(); for (const l of F.fires || []) fire(l.x, l.y == null ? 1.05 : l.y, l.z, 1);
  if (F.f === 1) { for (const s of [-1, 1]) fire(s * 9.2, 1.7, -4.4, 1.2); for (let i = 0; i < (q ? 3 : 6); i++) loop(-13.6 + (rnd() - .5) * .3, 1.0, -51.5 + (rnd() - .5) * .3, i * .6, .10, .55 + rnd() * .2, .05, -3.2, 4, .20, 3.4, .22);
    column(-24, 2, 74, 1); column(20, 2, 104, 1.3); if (!q) column(25, 3, 48, .8); motes(q ? 36 : 80, 1); }
  else { column(-30, 3, -4, 1); column(30, 3, 22, 1.1); motes(q ? 40 : 90, 1.2); const L = [[-17, -22, 12], [17, -2, 12], [-14, 18, 10], [7.5, 42, 14]]; for (const [x, z, r] of L) for (let i = 0; i < (q ? 3 : 6); i++) { const a = rnd() * TAU, d = r * (.6 + rnd() * .5); loop(x + sin(a) * d, .35 + rnd() * .3, z + cos(a) * d, rnd() * 14, .5 * (rnd() - .5) + .25, .04, .3 * (rnd() - .5), -14, 2, 2.6, 1.8, .085); } }
  A.n = A.loop; who = run; }

// ================= 撞門 =================
let gT = 0;
/** 門挨了一下（重的那一種）。k 0…1 離門多近 */
A.thud = k => {
  const T = XX.time || 0; if (T - gT < .34 && T >= gT) return; const m = T >= gT ? clamp((T - gT) / 1.3, .35, 1) : 1; gT = T; A.gate++; const U = SC.guard, up = U && U.onWall && U.onWall();
  for (let i = 0; i < 3; i++) A.burst(2, (rnd() - .5) * 11, TOP + .15 + rnd() * .5, WZ + 7.7, Math.ceil(6 * m), { r: .9, rx: 1.8, v: .7, up: 2.2, vz: -.5, s: .6, g: 3.0, life: 2.0, a: .8 });      // 女牆外翻上來
  if (up) for (let i = 0; i < 4; i++) A.burst(2, clamp(U.lx() + (i - 1.5) * 4.6 + (rnd() - .5) * 2, -36, 36), TOP + 1.2 + rnd() * .5, WZ + 6.9, Math.ceil(7 * m), { r: .5, rx: 3.4, v: .4, up: 1.3, vz: -.9, s: .42, g: 3.2, life: 1.8, a: .85 });      // 你身邊的垛口也震下灰來
  for (const z of [WZ - 5.9, WZ + 5.9]) for (let i = 0; i < 2; i++) A.burst(2, (rnd() - .5) * 17, TOP + 4.6, z, Math.ceil(5 * m), { r: .5, rx: 3, v: .15, up: -2.3, s: .2, g: 2.4, life: 1.3, a: .8 });      // 城樓簷下落灰
  A.burst(2, 0, 4.6, WZ - 7.0, 6, { r: .5, rx: 5, v: .3, up: -1.6, s: .3, g: 2.6, life: 1.6, a: .8 }); A.burst(2, 0, .2, WZ - 6.9, 5, { r: 1, rx: 2.6, v: .8, vz: -1.3, up: .5, s: .5, g: 2.8, life: 1.7, a: .7 });      // 門後的樑與門縫
  for (const l of MD.run.F.fires || []) if (Math.abs(l.x) < 20 && l.z > WZ - 13) A.burst(1, l.x, (l.y || 1) + .3, l.z, 5, { r: .3, v: .9, up: 3, s: .04, g: .5, life: 1.1, a: 1 });
  if (up && SC.bow) for (const q of SC.bow.list || []) if (Math.abs(q.x) < 30) q.kick = max(q.kick || 0, .30 * k * (1 - Math.abs(q.x) / 44)); if (U && U.shake) U.shake(up ? .10 + .16 * k : .12 * k); if (SC.snd && SC.snd.thud) SC.snd.thud(k); };
function hook() { const G = SC.gate; if (!G || G.airHook || !G.hit) return; G.airHook = 1; const h0 = G.hit; G.hit = function (kind, n) { const b = G.hits, r = h0.apply(this, arguments); if (G.hits > b && (kind === 'boar' || n)) { const U = SC.guard, d = U ? hyp(U.lx(), U.lz() + 14) : 10; A.thud(clamp(1.2 - d / 52, .3, 1)); } return r; }; }

// ================= 畫 =================
const VS = `layout(location=0) in vec2 aQ;layout(location=1) in vec4 iA;layout(location=2) in vec4 iB;layout(location=3) in vec4 iC;uniform vec3 gO;uniform float gT,gW;out vec2 vQ;out vec3 vW;out float vA,vU;flat out float vK,vS;
void main(){float L=abs(iB.w),k=iC.x,t;if(L<.01){gl_Position=vec4(2.,2.,2.,1.);return;}t=iB.w<0.?mod(gT+iA.w,L):gT-iA.w;if(t<0.||t>L){gl_Position=vec4(2.,2.,2.,1.);return;}
 float u=t/L,sd=fract(iA.x*7.31+iA.z*3.17+iA.w*1.7);vec3 p=iA.xyz+gO+iB.xyz*t;float s=iC.y*mix(1.,iC.z,k==0.||k==4.?sqrt(u):u),a=iC.w;
 if(k==0.||k==4.){p.x+=gW*t*t*.045+sin(t*.8+sd*6.3)*.10*t;p.z+=cos(t*.7+sd*9.)*.06*t;a*=smoothstep(0.,.10,u)*(1.-smoothstep(.35,1.,u));}
 else if(k==1.){p.x+=sin(t*5.+sd*20.)*.10*t+gW*t*.25;p.z+=cos(t*4.3+sd*31.)*.10*t;p.y-=t*t*.18;a*=(1.-u)*(.55+.45*sin(gT*19.+sd*40.));}
 else if(k==2.){p.y-=max(0.,iB.y)*t*t/max(L,.1)*.5;a*=smoothstep(0.,.08,u)*(1.-u)*(1.-u*.4);}
 else{vec3 c=uCam-vec3(17.,5.,17.);p=iA.xyz+iB.xyz*gT+vec3(sin(gT*.7+sd*9.)*.6,sin(gT*.9+sd*17.)*.4,0.);p=c+mod(p-c,vec3(34.,12.,34.));a*=smoothstep(1.5,4.,distance(p,uCam))*sin(u*3.1416)*(.6+.4*sin(gT*7.+sd*50.));}
 vec3 f=normalize(uCam-p),r=normalize(vec3(f.z,0.,-f.x)+1e-5),q=cross(f,r);float cs=cos(sd*6.28+t*(k<1.?.25:.6)),sn=sin(sd*6.28+t*(k<1.?.25:.6));vec2 Q=k==1.||k==3.?aQ:vec2(aQ.x*cs-aQ.y*sn,aQ.x*sn+aQ.y*cs);
 float d=distance(uCam,p);if(k==1.||k==3.)s=max(s,d*.0011);else a*=smoothstep(.6,2.6,d);p+=(r*Q.x+q*Q.y)*s;vQ=aQ;vW=p;vA=a;vU=u;vK=k;vS=sd;gl_Position=uVP*vec4(p,1.);}`;
const FS = `in vec2 vQ;in vec3 vW;in float vA,vU;flat in float vK,vS;uniform vec3 gH;out vec4 o;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
void main(){float r=length(vQ);if(r>1.)discard;float g=exp(-distance(uCam,vW)*uFogD*.40);
 if(vK==1.||vK==3.){float f=exp(-r*r*5.);vec3 c=vK==1.?mix(vec3(1.,.72,.30),vec3(1.,.22,.05),vU):gH;o=vec4(c*f*vA*g*(vK==1.?1.5:.8),0.);return;}
 float n=ns(vQ*1.7+vS*37.)*.62+ns(vQ*4.1+vS*91.)*.38,f=(1.-smoothstep(.15,1.,r))*smoothstep(.12,.72,n+.30*(1.-r)),a=clamp(f*vA*1.35,0.,.9)*mix(.6,1.,g);
 vec3 l=uAmb*uAmb*.62+uSunC*uSunC*(.10+.14*clamp(vQ.y*.5+.5,0.,1.)),b=vK==2.?vec3(.74,.62,.46):vK==4.?vec3(.86,.84,.80):vec3(.40,.37,.36);vec3 c=sqrt(max(b*b*l*1.6,0.));if(vK==0.)c+=vec3(.55,.22,.06)*pow(1.-vU,6.)*.8;
 o=vec4(fog(c,vW)*a,a);}`;
function up() { if (pr || bad) return !bad; try { pr = program(VS, FS, 'scAir'); va = gl.createVertexArray(); vq = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.ARRAY_BUFFER, gl.STATIC_DRAW); vb = buf(D, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); gl.bindVertexArray(va); attr(0, vq, 2, 8, 0); for (let i = 0; i < 3; i++) { attr(1 + i, vb, 4, NF * 4, i * 16); gl.vertexAttribDivisor(1 + i, 1); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); } catch (e) { bad = true; err('gl', e); } return !bad; }
const HOT = [[1, .62, .28], [.95, .60, .36], [1, .34, .16], [.74, .80, .92]];
function draw() {
  if (!A.on || bad || !MD.live || !who || MD.run !== who || MD.run.F.dun.id !== 'shouchao' || !up()) return; if (dirty) { gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, lo * NF * 4, D, lo * NF, (hi - lo + 1) * NF); gl.bindBuffer(gl.ARRAY_BUFFER, null); dirty = 0; lo = 1e9; hi = -1; }
  gl.useProgram(pr); setCommon(pr); gl.uniform3f(pr.u('gO'), MD.live.x, MD.live.y, MD.live.z); gl.uniform1f(pr.u('gT'), XX.time || 0); gl.uniform1f(pr.u('gW'), 1.4); const k = SC.mood ? SC.mood() : 1, i = min(2, Math.floor(k)), f = k - i, a = HOT[i], b = HOT[i + 1]; gl.uniform3f(pr.u('gH'), lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f));
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, CAP); stats.draws++; if (stats.tris != null) stats.tris += 2 * CAP; gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
}
draw.modi = true; draw.label = 'scAir'; (XX.drawFx = XX.drawFx || []).push(draw); XX.onReady(() => { up(); hook(); }, 'shouchao:air');
// 放箭：弩前一口塵（看後座力就知道哪一架射了）
const fired = new Float64Array(16); function shots() { const L = SC.bow && SC.bow.list; if (!L) return; for (let i = 0; i < L.length; i++) { const q = L[i]; if (q.at != null && q.at !== fired[i]) { const had = fired[i]; fired[i] = q.at; if (had && MD.live) A.burst(2, q.x + sin(q.yaw) * 1.6, TOP + 1.5, q.z + cos(q.yaw) * 1.6, 3, { r: .25, v: .5, vx: sin(q.yaw) * 1.8, vz: cos(q.yaw) * 1.8, up: .3, s: .22, g: 3, life: .9, a: .32 }); } } }
for (const f of [1, 2]) MD.floor('shouchao', f, { enter(run) { hook(); try { build(run); } catch (e) { err('build', e); } A.q = low(); gT = 0; }, tick(dt, run) { if (A.q !== low()) { A.q = low(); build(run); } if (f === 1) shots(); }, leave() { who = null; } });
