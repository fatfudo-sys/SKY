// 99-sw-wei-5-sky.js — 圍山的天：血幕（從天頂往下罩的一層，會動的紋路）、停在雲上的戰船（倒掛的燈）、紅下來的光；鐘、三聲釘子、遠處的鼓。
//   · 接在 XX_light 最後（魔道城寨那一層之後）：混入量＝XX.wei.skyK × 離山門的遠近（120 公尺內全到，300 公尺外沒有；坐船出去的那一段不看遠近）。共用時鐘不動。
//   · 血幕一次繪製、戰船一次繪製，畫在水與霧之後，自己比對深度。低畫質沒有血幕，只有天色與六片紅霧。東西第一次用到才做。
//   · 聲音全走 XX.snd 的同一個 context 與音效音量；音樂在鐘與釘子響時退 8 dB。XX.wei.snd('bell'|'nail'|'drum'|'low'|'crack'|'step'|'arrow')
(() => {
'use strict';
const XX = window.XX, W = XX && XX.wei; if (!W) return;
const G = XX.saga, IN = XX.interior, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;
const A = W.air = { k: 0, out: 0, d: 0, flash: 0, ships: [0, 6, 12, 18, 22] };
const DY = { zen: [.115, .034, .046], hor: [.40, .085, .075], hs: [.62, .15, .09], amb: [.36, .25, .29], mist: [.30, .10, .10], cl: [.46, .115, .10] }, NT = { zen: [.034, .012, .022], hor: [.17, .035, .042], hs: [.24, .05, .04], amb: [.225, .165, .215], mist: [.13, .05, .06], cl: [.24, .055, .055] };
const AM = [0, 0, 0], SU = [0, 0, 0], T = [0, 0, 0];
A.light = l => {
  A.k = 0; const e = S.cam && S.cam.pos; if (!e || !l.amb || !l.sun || !l.hor || IN && IN.active) return; const d = A.d = hyp(e[0], e[2]), f = W.phase === 'boat' ? 1 : (1 - sst(120, 300, d)) * sst(60, 110, e[1]); if (f <= 0) return;
  const k = A.k = W.skyK * f, o = A.out * .25 * f * (1 - k), n = Math.max(l.night == null ? 1 - sst(-10, -1, l.alt) : l.night, W.phase === 'boat' ? .72 : 0);      // 船上那一段總是暗的：燈才看得見
  const to = (v, q, w) => { for (let i = 0; i < 3; i++) v[i] += (lerp(DY[q][i], NT[q][i], n) - v[i]) * w; };
  if (o > .002) { to(l.hor, 'hor', o); to(l.horSun, 'hs', o); }
  if (k < .002) return; const pal = XX.atmo && XX.atmo.palette, tier = W.q();
  for (let i = 0; i < 3; i++) { AM[i] = l.amb[i]; T[i] = l.sun[i]; } to(AM, 'amb', k * .9); l.amb = AM; to(l.zen, 'zen', k); to(l.hor, 'hor', k); to(l.horSun, 'hs', k); if (l.mist) to(l.mist, 'mist', k); if (pal && pal.cl) { to(pal.cl, 'cl', k); pal.sat = lerp(pal.sat, .92, k); }
  const m = [.52, .36, .33], nm = [1.05, .72, .74]; for (let i = 0; i < 3; i++) SU[i] = T[i] * lerp(1, lerp(m[i], nm[i], n), k); l.sun = SU; for (let i = 0; i < 3; i++) l.disk[i] *= lerp(1, [.5, .10, .06][i], k); if (l.cs0) l.cs0[3] *= 1 - .7 * k;
  l.fogK = (l.fogK == null ? 1 : l.fogK) * lerp(1, tier ? 1.3 : 1.15, k); l.moonUp *= 1 - .8 * k; if (A.flash > 0) for (let i = 0; i < 3; i++) l.amb[i] *= 1 - .75 * A.flash;      // 燈滅的那一下
};

// ---- 血幕與船 ----
const C0 = [0, 112, 20], RX = 292, RY = 152;
const LZ = 'float lz(float d){return 800./(5000.08-(d*2.-1.)*4999.92);}';
const DV = `layout(location=0) in vec3 aP;uniform vec3 xC;uniform vec2 xR;out vec3 vN;out vec3 vW;void main(){vN=aP;vW=xC+aP*vec3(xR.x,xR.y,xR.x);gl_Position=uVP*vec4(vW,1.);}`;
const DF = `in vec3 vN;in vec3 vW;out vec4 o;uniform float xK;uniform float xN1;uniform highp sampler2D uSceneD;${LZ}
float rg(vec2 q){return 1.-abs(vnoise(q)*2.-1.);}
void main(){float sd=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r),z=lz(gl_FragCoord.z);if(z>sd)discard;vec3 n=normalize(vN);float h=clamp(vN.y,0.,1.),t=uTime;
 float fall=smoothstep(1.02-xK*1.35,1.30-xK*1.35,h);if(fall<.004)discard;
 vec2 dir=n.xz/max(length(n.xz),1e-3),p=dir*acos(clamp(n.y,-1.,1.))*4.9;   // 以天頂為中心攤平：沒有接縫，紋路也不會在頭頂擠成一點
 vec2 w=vec2(vnoise(p*.55+t*.035),vnoise(p*.55+7.3-t*.028))*2.2;
 float v=rg(p*.62+w+vec2(0.,t*.05)),v2=rg(p*1.55-w*.8+vec2(3.1,t*.09));
 float vein=pow(v,9.)*.95+pow(v2,14.)*.34*smoothstep(.35,.9,v);
 float body=vnoise(dir*6.8*smoothstep(1.,.8,h)+vec2(h*1.6+t*.03,t*.05)+w*.3);          // 往下淌的一條一條
 float base=exp(-h*5.5),beat=.86+.14*sin(t*1.9)*sin(t*.63);
 vec3 dk=mix(vec3(.22,.022,.026),vec3(.085,.010,.018),h),lt=vec3(.86,.115,.060);dk*=xN1;lt*=mix(.62,1.,xN1);
 float al=(.34+.30*body+.26*base)*(.55+.45*smoothstep(.0,.05,h)*1.)*fall;
 vec3 c=dk*(.75+.7*body)*al+lt*vein*(.34+.5*base)*beat*fall;al=clamp(al+vein*.22*fall,0.,.94);
 float soft=clamp((sd-z)/14.,0.,1.);c=c*soft+lt*.20*(1.-soft)*soft*4.*fall*beat;o=vec4(c,al*soft);}`;
const SV = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aI;layout(location=2) in vec4 aJ;out vec2 vQ;out vec3 vW;out float vK;flat out float vS;
void main(){float t=uTime,a=aI.x+t*aJ.y,s=aJ.x;vec3 c=vec3(cos(a)*aI.y,aI.z+sin(t*.23+aI.x*7.)*2.2,20.+sin(a)*aI.y);float y=aI.w,cy=cos(y),sy=sin(y);vec3 p=aP.xyz*s;vQ=vec2(0.);vK=aP.w;vS=aJ.z;
 if(aP.w>.5){vec3 q=vec3(0.,-3.4,9.)*s;q=vec3(q.x*cy+q.z*sy,q.y,-q.x*sy+q.z*cy);vec3 f=normalize(uCam-c-q),r=normalize(cross(vec3(0.,1.,0.),f)),u=cross(f,r);vQ=aP.xy;p=q+(r*aP.x+u*aP.y)*7.5*s;}
 else p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);
 vW=c+p;gl_Position=uVP*vec4(vW,1.);}`;
const SF_ = `in vec2 vQ;in vec3 vW;in float vK;flat in float vS;out vec4 o;uniform float xK;uniform float xN1;uniform highp sampler2D uSceneD;
void main(){float sd=texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r;if(gl_FragCoord.z>sd)discard;
 if(vK>.5){float r=length(vQ);if(r>1.)discard;float fl=.82+.18*sin(uTime*(2.+vS)+vS*30.);float g=(exp(-r*r*46.)*1.5+exp(-r*4.6)*.42)*(1.-r)*fl;o=vec4(vec3(1.,.20,.085)*g*xK,0.);return;}
 vec3 c=mix(vec3(.020,.010,.013),vec3(.085,.026,.028),clamp(.5-vK,0.,1.))*mix(.5,1.,xN1);o=vec4(mix(c,fog(c,vW),.55)*xK,xK);}`;
const CV = `layout(location=0) in vec2 aQ;layout(location=1) in vec4 aI;layout(location=2) in vec4 aJ;out vec2 vQ;out vec3 vW;out float vA;
void main(){vQ=aQ;vec3 c=aI.xyz;c.x+=sin(uTime*.03+aJ.x*9.)*aI.w*.2;vec3 f=normalize(uCam-c),r=normalize(cross(vec3(0.,1.,0.),f));vec3 p=c+r*aQ.x*aI.w+vec3(0.,1.,0.)*aQ.y*aI.w*aJ.y;vA=aJ.z*smoothstep(aI.w*.3,aI.w,distance(uCam,c));vW=p;gl_Position=uVP*vec4(p,1.);}`;
const CF = `in vec2 vQ;in vec3 vW;in float vA;out vec4 o;uniform float xK;uniform highp sampler2D uSceneD;void main(){if(gl_FragCoord.z>texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)discard;float r=dot(vQ,vQ);if(r>1.)discard;float n=vnoise(vQ*vec2(2.2,3.)+vW.xz*.02+uTime*.03),a=(1.-r)*(1.-r)*smoothstep(.1,.7,n)*vA*xK;o=vec4(vec3(.36,.05,.045)*a,a);}`;
let R = null;
function shipMesh() {      // 側面看得出來的黑影：翹頭的船身、三根斷桅、破帆、肋骨；第四個數 <.5 是明暗，1 是燈
  const v = [], tri = (a, b, c, k) => v.push(...a, k, ...b, k, ...c, k), q = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
  const N = 9, sec = i => { const u = i / (N - 1) * 2 - 1, z = u * 15, w = 3.3 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)), .6) + .12, y0 = -2.5 + 2.6 * Math.pow(Math.abs(u), 3), y1 = 1.1 + (u > 0 ? 3.6 : 2.6) * Math.pow(Math.abs(u), 2.8); return [[-w, y1, z], [w, y1, z], [w * .45, y0, z], [-w * .45, y0, z]]; };
  for (let i = 0; i < N - 1; i++) { const a = sec(i), b = sec(i + 1); q(a[0], b[0], b[3], a[3], .1); q(a[1], b[1], b[2], a[2], .3); q(a[3], b[3], b[2], a[2], 0); q(a[0], b[0], b[1], a[1], .4); }
  const pole = (a, b, w, k) => { q([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w * .5, b[1], b[2]], [b[0] - w * .5, b[1], b[2]], k); q([a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w], [b[0], b[1], b[2] + w * .5], [b[0], b[1], b[2] - w * .5], k); };
  for (const [z, h] of [[-8, 9], [-.5, 13], [7, 10]]) { pole([0, .5, z], [0, h, z - .8], .26, .1); for (const s of [0, 1]) { const y0 = h * (s ? .58 : .22), y1 = h * (s ? .92 : .55), w = 4.6 - s * 1.2; for (let i = 0; i < 6; i++) { const a = -1 + i / 3, b = a + 1 / 3, r = (j) => ((j * 37 + z * 11 + s * 5 | 0) % 7 + 7) % 7 / 7 * 1.5; q([a * w, y1, z - .7 + a * a], [b * w, y1, z - .7 + b * b], [b * w * 1.05, y0 + r(i + 1), z + .6 + b * b], [a * w * 1.05, y0 + r(i), z + .6 + a * a], .2); } } }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = -9 + i * 3.4; tri([s * 2.6, .9, z - .3], [s * 2.6, .9, z + .3], [s * 5.4, 4.6 - i * .2, z - 1.3], .25); }
  pole([0, 3.2, 13], [0, 7, 19], .3, .1); pole([0, 4.4, 14], [0, -2, 10], .10, .1); q([-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0], 1); return new Float32Array(v);
}
function make() {
  if (R) return R; const r = {}, geo = (d, n, st, inst) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, buf(d), n, st, 0); if (inst) { const b = buf(inst); attr(1, b, 4, 32, 0, 1); attr(2, b, 4, 32, 16, 1); } gl.bindVertexArray(null); return v; };
  try {
    if (W.q()) { r.pD = program(DV, DF, 'weiDome'); const L = [], U = 40, V = 12, pt = (i, j) => { const a = i / U * 2 * PI, b = -.06 + j / V * (PI / 2 + .06); return [sin(a) * cos(b), sin(b), cos(a) * cos(b)]; }; for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) L.push(...pt(i, j), ...pt(i + 1, j), ...pt(i + 1, j + 1), ...pt(i, j), ...pt(i + 1, j + 1), ...pt(i, j + 1)); r.vD = geo(new Float32Array(L), 3, 12); r.nD = L.length / 3;
      r.pS = program(SV, SF_, 'weiShip'); const m = shipMesh(), I = [], h = (i, k) => { const x = sin(i * 127.1 + k * 311.7) * 43758.5; return x - Math.floor(x); }; for (let i = 0; i < 22; i++) { const a = i * 2.39996 + 2.6, far = i % 3; I.push(a, 205 + far * 46 + h(i, 1) * 26, 243 + far * 13 + h(i, 2) * 10, -a + (i & 1 ? PI : 0) + (h(i, 3) - .5) * .7, 1.15 + far * .35 + h(i, 4) * .35, (i & 1 ? -1 : 1) * .0035, h(i, 5), 0); } r.vS = geo(m, 4, 16, new Float32Array(I)); r.nS = m.length / 4; }
    else { r.pC = program(CV, CF, 'weiMist'); const I = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .3; I.push(cos(a) * 150, 168 + (i % 2) * 20, 20 + sin(a) * 150, 95, i * .37, .42, .62, 0); } r.vC = geo(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), 2, 8, new Float32Array(I)); }
  } catch (e) { XX.logErr('wei.sky', e); }
  r.tier = W.q(); R = r; return r;
}
A.draw = () => {
  const k = A.k; if (k < .004 || IN && IN.active) return; const r = R && (R.tier > 0) === (W.q() > 0) ? R : (R = null, make()); const n1 = A.day == null ? 1 : A.day; gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
  const use = p => { gl.useProgram(p); setCommon(p); gl.uniform1f(p.u('xK'), k); gl.uniform1f(p.u('xN1'), n1); return p; };
  if (W.phase !== 'boat' && r.pS && r.vS) { const n = A.ships[W.q()], up = Math.round(n * sst(.25, 1, k)); if (up) { use(r.pS); gl.bindVertexArray(r.vS); gl.drawArraysInstanced(gl.TRIANGLES, 0, r.nS, up); stats.draws++; } }
  if (r.pD) { const p = use(r.pD), b = W.phase === 'boat', c = S.cam.pos; gl.uniform3fv(p.u('xC'), b ? [c[0], 100, c[2]] : C0); gl.uniform2f(p.u('xR'), b ? 420 : RX, b ? 170 : RY); gl.bindVertexArray(r.vD); gl.drawArrays(gl.TRIANGLES, 0, r.nD); stats.draws++; }
  if (r.pC) { use(r.pC); gl.bindVertexArray(r.vC); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, 6); stats.draws++; }
  gl.disable(gl.BLEND); gl.bindVertexArray(null);
};

// ---- 聲音 ----
const now = () => { const s = XX.snd; if (!s || !S.sfx || !s.ok()) return null; return s.get(); };
const tone = (c, f, t, d, g0, o) => { o = o || {}; const q = c.createOscillator(), g = c.createGain(); q.type = o.type || 'sine'; q.frequency.setValueAtTime(f, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + (o.dt || d)); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(g0, t + (o.a || .006)); g.gain.exponentialRampToValueAtTime(.0001, t + d); q.connect(g); let e = g; if (o.pan != null && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = o.pan; g.connect(p); e = p; } e.connect(c.destination); q.start(t); q.stop(t + d + .05); };
let duckT = 0; const duck = s => { duckT = Math.max(duckT, s); try { XX.bgm.duck('wei', -8); } catch (e) { /* 沒有音樂 */ } };
const SN = {
  bell: (c, t, o) => { duck(4); const f = o.f || 98; for (const [m, g, d] of [[1, .20, 6.5], [2.0, .11, 5], [2.41, .085, 4], [3.02, .06, 3.2], [4.15, .035, 2.2], [5.4, .02, 1.4]]) tone(c, f * m, t, d, g, { a: .004, pan: o.pan }); tone(c, f * .5, t, 7, .10, { a: .02 }); },
  nail: (c, t, o) => { duck(1.2); for (const [m, g, d] of [[1, .10, .9], [1.503, .07, .7], [2.76, .06, .45], [5.4, .04, .16]]) tone(c, 1180 * m, t, d, g, { a: .002, pan: o.pan || 0, type: m === 1 ? 'triangle' : 'sine' }); tone(c, 190, t, .12, .12, { to: 80, pan: o.pan || 0 }); },
  drum: (c, t, o) => { for (const [q, g] of [[0, 1], [.46, .5]]) tone(c, 82, t + q, .9, .10 * g * (o.k || 1), { to: 38, dt: .4, a: .01, pan: o.pan }); },
  low: (c, t) => { tone(c, 104, t, 1.3, .13, { to: 78, a: .05 }); tone(c, 110.5, t, 1.1, .07, { to: 82, a: .05, type: 'triangle' }); },
  crack: (c, t) => { for (let i = 0; i < 4; i++) tone(c, 2300 - i * 260, t + i * .045, .12, .06, { type: 'triangle', a: .002 }); tone(c, 640, t + .02, 1.6, .05, { to: 610 }); },
  arrow: (c, t, o) => { tone(c, 900, t, .5, .035, { to: 240, a: .08, pan: o.pan, type: 'sawtooth' }); }, hit: (c, t) => { tone(c, 150, t, .5, .22, { to: 46 }); tone(c, 420, t, .16, .07, { to: 160, type: 'square' }); }, step: (c, t, o) => tone(c, 120, t, .12, .05, { to: 60, pan: o.pan })
};
W.snd = (k, o) => { const c = now(); if (!c || !SN[k]) return false; try { SN[k](c, c.currentTime + .01 + (o && o.wait || 0), o || {}); return true; } catch (e) { return false; } };
/** 三聲釘子：左、右、後面。也用三圈光畫出來，關了聲音也看得見 */
W.three = () => { const P = S.player; [[-1, -9, 3], [1, 9, 2], [0, 0, 13]].forEach(([pan, dx, dz], i) => setTimeout(() => { if (!W.on) return; W.snd('nail', { pan: pan * .85 }); const a = S.cam.yaw, x = P.x + cos(a) * -dx - sin(a) * dz * .9, z = P.z + sin(a) * dx - cos(a) * dz * .9; try { XX.fx.ring({ x, y: P.y + 1.2, z, r: 2.6, element: 'fire', dur: .9 }); XX.fx.ring({ x: P.x, y: P.y + .1, z: P.z, r: 3 + i, element: 'fire', dur: .7, a: .6 }); } catch (e) { /* 沒有光效 */ } }, i * 620)); };
/** 正午：暗一下、鐘、三聲。用在「抬頭」那一步；回傳整段幾秒 */
W.blackout = () => { A.flash = 1; A.fl = 2.2; W.sky(1, 5); W.snd('bell'); setTimeout(() => { if (W.on) W.snd('bell', { f: 92 }); }, 1500); setTimeout(() => { if (W.on) W.three(); }, 3200); return 6; };

let chk = 0, dT = 7; const ids = () => { const m = G.main || [], a = m.findIndex(q => q.id === 'c4_5'), b = m.findIndex(q => q.id === 'c4_13'); return [a, b]; };
A.tick = dt => {
  if (A.fl > 0) A.fl -= dt; else if (A.flash > 0) A.flash = Math.max(0, A.flash - dt * .7); if (duckT > 0 && (duckT -= dt) <= 0) try { XX.bgm.duck('wei', 0); } catch (e) { /* 沒有音樂 */ }
  if ((chk -= dt) <= 0) { chk = 1; let v = 0; const [a, b] = ids(); if (a >= 0) { const z = G.state; v = z && z.m >= a && !(z.done && z.done.c4_13) && (b < 0 || z.m <= b) && !(z.on.c4_5 && (z.on.c4_5.s | 0) < 2) ? 1 : 0; }      // 正午那一下之前，外面還是平常的天
  A.out = v; A.day = 1 - (XX.atmo && XX.atmo.night != null ? XX.atmo.night : 0) * .55; }
  if (W.on && W.skyK > .6 && XX.state === 'play' && W.phase !== 'boat' && (dT -= dt) <= 0) { dT = 8.5; W.snd('drum', { k: IN && IN.active ? .4 : 1, pan: .3 }); }
};
{ const prev = window.XX_light; window.XX_light = function weiLight(l) { if (typeof prev === 'function') prev(l); if (W.skyK > 0 || A.out) A.light(l); else A.k = 0; }; }
{ const T0 = XX.atmo && XX.atmo.tintAt, ASH = { a: [.30, .10, .10], b: [.17, .06, .07], ma: [1, .30, .10], mb: [1, .18, .07], motes: .35, petals: .5 }; if (XX.atmo) XX.atmo.tintAt = () => (A.k > .45 ? ASH : T0 ? T0() : null); }
XX.reg('tick', Object.assign(dt => A.tick(dt), { label: 'wei:sky' })); XX.onReady(() => XX.drawFxLate.push(Object.assign(() => A.draw(), { label: 'wei:sky' })), 'wei:sky');
})();
