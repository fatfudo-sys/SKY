// 99-sx-fb-w1c-air.js — 〈萬骨洞・歸燈〉的水、低霧、滴水、灰塵、螢火、洞頂漏下的光，與聲音（遠處的風、滴水）。
//   一共兩次 draw：一片水（這一層所有的池與渠）、一批發亮的東西（霧、光柱、灰塵、水滴、螢火用同一支程式，位置都在著色器裡算）。
//   水面記在 slot.wat（w1b-decor 的 water()）。洞暖起來（MD.fires.warm）霧淡、光柱變白、螢火飄起來，風聲停下。說明見 docs/modules/fuben-look.md
const XX = window.XX, MD = XX && XX.modi, FI = MD && MD.fires, FB = XX && XX.fuben, DG = FB && FB.dong; if (!DG || !FI) return;
const P = S.player, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, err = (w, e) => XX.logErr && XX.logErr('fb:air.' + w, e);
const AIR = DG.air = DG.air || { draws: 0, n: 0, tris: 0, drips: 0, wind: 0 };
if (AIR.fn) { const i = XX.drawFx.indexOf(AIR.fn); if (i >= 0) XX.drawFx.splice(i, 1); AIR.free && AIR.free(); AIR.hush && AIR.hush(); }
const live = () => MD.run && MD.live && MD.run.F.dun.id === 'wangu' ? MD.live : null, PER = 4.6, phase = w => (Math.abs(sin(w.x * 12.9 + w.z * 78.2)) * 43.7) % 1;

// ================= 水 =================
const WV = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aL;uniform vec3 uO;out vec3 vW;out vec4 vL;out float vE;
void main(){vW=aP.xyz+uO;vE=aP.w;vL=aL;gl_Position=uVP*vec4(vW,1.);}`;
const WF = `in vec3 vW;in vec4 vL;in float vE;uniform vec4 uWl[8];uniform vec3 uWk;out vec4 o;
void main(){vec3 V=uCam-vW;float d=length(V);V/=d;vec2 q=vW.xz;float fl=1.-vL.w,t=uTime;
 vec2 g=vec2(vnoise(q*2.1+vec2(t*(.18+fl*1.3),t*.11))-.5,vnoise(q*2.1+vec2(7.-t*(.10-fl*1.1),t*.16+3.))-.5)*(.10+.16*fl);
 #ifndef WG_LOW
 g+=vec2(vnoise(q*6.3+t*vec2(.5+fl*2.,.3))-.5,vnoise(q*6.3+9.-t*vec2(.3-fl*2.,.4))-.5)*(.05+.10*fl);
 #endif
 float ph=fract(t/${PER.toFixed(1)}+vL.z),r=length(vL.xy),w=ph*2.6;float rg=vL.w*(1.-smoothstep(.0,.55,ph))*smoothstep(.20,0.,abs(r-w));g+=normalize(vL.xy+1e-4)*rg*cos((r-w)*26.)*.42;
 vec3 N=normalize(vec3(-g.x,1.,-g.y));float f=.05+.95*pow(1.-max(dot(N,V),0.),4.);vec3 R=reflect(-V,N);
 float rp=vnoise(q*3.4+vec2(t*.22,-t*.17)),rl=smoothstep(.60,.78,rp)*(1.-smoothstep(.78,.92,rp));vec3 c=mix(vec3(.050,.086,.104),vec3(.092,.086,.072),uWk.x)*(.82+.36*rp)+f*mix(vec3(.20,.28,.37),vec3(.52,.42,.28),uWk.x)*(.6+.4*R.y)+mix(vec3(.050,.080,.105),vec3(.10,.075,.04),uWk.x)*rl*(.4+.9*f);
 for(int i=0;i<8;i++){if(uWl[i].w<=0.)continue;vec3 l=uWl[i].xyz-vW;float e=length(l);l/=e;vec3 h=normalize(vec3(R.x,max(R.y,.02)*.55,R.z)),k=normalize(vec3(l.x,l.y*.55,l.z));float s=max(dot(h,k),0.);c+=vec3(1.,.60,.25)*uWl[i].w*(pow(s,90.)*1.5+pow(s,14.)*.12)/(1.+e*e*.012)+vec3(.34,.20,.09)*uWl[i].w*.35/(1.+e*e*.25);}
 float ed=smoothstep(0.,.16,vE);c+=mix(vec3(.17,.21,.24),vec3(.16,.17,.16),uWk.x)*(1.-smoothstep(.02,.15,abs(vE-.07)))*(.62+.3*uWk.x)*(.6+.8*vnoise(q*5.+t*.3));
 float a=mix(.12,mix(.62,.86,f),ed);float fg=exp(-d*uFogD*.8);o=vec4(c*a*mix(.55,1.,fg),a);}`;
let wp = null, wm = null, wOf = null, bad = {};
const freeW = () => { if (wm) { gl.deleteBuffer(wm.vb); gl.deleteVertexArray(wm.va); wm = null; } wOf = null; };
function waterMesh(s) {      // 每一塊水：中心到邊的扇形；渠是兩條邊夾著的一條
  freeW(); wOf = s.wat; const V = []; AIR.tris = 0; const v = (w, x, z, e) => V.push(w.x + x, w.y, w.z + z, e, w.k.flow ? 9 : x, w.k.flow ? 9 : z, phase(w), w.k.still ? 1 : 0);
  for (const w of s.wat) { const L = w.poly; if (w.k.strip) { const n = w.k.strip; for (let i = 0; i < n - 1; i++) { const A = L[i], B = L[i + 1], C = L[2 * n - 2 - i], D = L[2 * n - 1 - i], m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], M0 = m(A, D), M1 = m(B, C); for (const [p, e] of [[A, 0], [B, 0], [M1, 1], [A, 0], [M1, 1], [M0, 1], [M0, 1], [M1, 1], [C, 0], [M0, 1], [C, 0], [D, 0]]) v(w, p[0], p[1], e); } } else for (let i = 0; i < L.length; i++) { const A = L[i], B = L[(i + 1) % L.length]; v(w, 0, 0, 1); v(w, A[0], A[1], 0); v(w, B[0], B[1], 0); } }
  const F = new Float32Array(V), va = gl.createVertexArray(); gl.bindVertexArray(va); const vb = buf(F, gl.ARRAY_BUFFER, gl.STATIC_DRAW); attr(0, vb, 4, 32, 0); attr(1, vb, 4, 32, 16); gl.bindVertexArray(null); wm = { va, vb, n: F.length / 8 }; AIR.tris = wm.n / 3;
}
const LA = new Float32Array(32);
function lamps() { LA.fill(0); const e = P, L = FI.list().filter(f => f.k > 0).map(f => [hyp(f.x - e.x, f.z - e.z), f]).sort((a, b) => a[0] - b[0]).slice(0, 7); L.forEach(([, f], i) => LA.set([f.x, f.y + .1, f.z, f.k], i * 4)); const h = window.XX_lamp && XX_lamp.h; if (h && h[3] > .02) LA.set([h[0], h[1], h[2], Math.min(1, h[3]) * .4], 28); return LA; }
function water(s) {
  if (bad.w || !s.wat || !s.wat.length) return; const low = qName === 'low'; if (!wp || wp.low !== low) try { wp = { low, p: program(WV, (low ? '#define WG_LOW 1\n' : '') + WF, 'fbWater' + (low ? 'L' : '')) }; } catch (e) { bad.w = 1; err('water', e); return; }
  if (wOf !== s.wat) waterMesh(s); const p = wp.p; gl.useProgram(p); setCommon(p); gl.uniform3f(p.u('uO'), s.x, s.y, s.z); gl.uniform4fv(p.u('uWl'), lamps()); gl.uniform3f(p.u('uWk'), FI.warm, 0, 0); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(wm.va); gl.drawArrays(gl.TRIANGLES, 0, wm.n); stats.draws++; AIR.draws++;
}

// ================= 霧、光柱、灰塵、水滴、螢火 =================
// aI 位置＋大小；aK 種類、種子、亮度、另一個數（光柱與水滴：高）。種類：0 霧 1 光柱 2 灰塵 3 水滴 4 螢火
const AV = `layout(location=0) in vec2 aQ;layout(location=1) in vec4 aI;layout(location=2) in vec4 aK;uniform vec3 uWk;out vec2 vQ;out vec4 vC;flat out int vT;
void main(){int k=int(aK.x+.5);float t=uTime,sd=aK.y;vec3 c=aI.xyz;float r=aI.w,a=aK.z;vec2 s=vec2(r);vec3 col=vec3(0.);vec3 d=uCam-c;vec3 X=normalize(vec3(d.z,0.,-d.x)+1e-5),Y=vec3(0.,1.,0.);
 if(k==0){c.xz+=vec2(sin(t*.06+sd*40.),cos(t*.05+sd*23.))*1.8;s=vec2(r,r*.26);col=mix(vec3(.16,.21,.29),vec3(.32,.25,.17),uWk.x)*a*(1.-.45*uWk.x);}
 else if(k==1){s=vec2(r,aK.w*.5);c.y+=aK.w*.5;col=mix(vec3(.13,.19,.30),vec3(1.05,.88,.62),uWk.x)*a*(.92+.08*sin(t*.4+sd*9.));}
 else if(k==2){vec3 q=fract(vec3(fract(sd*17.3),fract(sd*131.7),fract(sd*57.1))+vec3(sin(t*.05+sd*30.)*.05,-t*.006,t*.004*(sd-.5))-uCam/vec3(16.,9.,16.));c=uCam+(q-.5)*vec3(16.,9.,16.);Y=normalize(cross(normalize(uCam-c),X));col=mix(vec3(.20,.24,.30),vec3(.55,.42,.24),uWk.x)*a;}
 else if(k==3){float u=fract(t/${PER.toFixed(1)}+sd),f=max(u-.80,0.)/.20;c.y+=aK.w*(1.-f*f);s=vec2(r*.5,r*(1.+f*7.));col=vec3(.42,.50,.58)*a*step(.80,u);}
 else{float u=fract(t*(.028+.022*sd)+sd*7.),b=.55+.45*sin(t*(1.6+sd*2.)+sd*60.);c+=vec3(sin(t*.31+sd*50.),0.,cos(t*.27+sd*33.))*(.8+1.6*sd);c.y+=u*aK.w;Y=normalize(cross(normalize(uCam-c),X));col=vec3(1.,.82,.42)*a*b*b*uWk.y*smoothstep(0.,.12,u)*smoothstep(1.,.8,u);}
 vec3 w=c+X*aQ.x*s.x+Y*aQ.y*s.y;float D=distance(uCam,w);if(k<2)col*=smoothstep(1.5,7.,distance(uCam.xz,c.xz)-r*.35)*.85+.15*float(k);col*=exp(-D*uFogD*(k==1?.35:.7));vQ=aQ;vT=k;vC=vec4(col,sd);gl_Position=uVP*vec4(w,1.);}`;
const AF = `in vec2 vQ;in vec4 vC;flat in int vT;out vec4 o;void main(){float r=length(vQ),a;
 if(vT==0){a=max(1.-r,0.);a*=a*(.45+.9*vnoise(vQ*vec2(2.6,1.3)+vec2(uTime*.05+vC.w*30.,vC.w*9.)));}
 else if(vT==1){float y=vQ.y*.5+.5,w=mix(1.,.45,y);a=smoothstep(1.,0.,abs(vQ.x)/w);a*=a*(.7+.5*vnoise(vec2(vQ.x*5.+vC.w*20.,uTime*.06)))*smoothstep(0.,.25,y)*(.45+.55*y);}
 else if(vT==4){a=pow(max(1.-r,0.),2.6)+.9*smoothstep(.22,.05,r);}else a=smoothstep(1.,.1,r);
 o=vec4(vC.rgb*a,0.);}`;
const MAX = 320, IA = new Float32Array(MAX * 8); let ap = null, av = null, ab = null, aOf = null, aN = 0, aQ = '';
const H1 = i => { const v = sin(i * 91.7 + 1.3) * 43758.5453; return v - Math.floor(v); };
function fill(s) {      // 只在換層或換畫質時重填；每幀的動作全在著色器裡
  aOf = s; aQ = qName; aN = 0; const k = qName === 'low' ? .45 : qName === 'med' ? .75 : 1, F = s.fl, add = (x, y, z, r, t, sd, a, h) => { if (aN < MAX) IA.set([x, y, z, r, t, sd, a, h || 0], aN++ * 8); }, gy = (x, z) => MD.ground(s.x + x, s.z + z);
  F.halls.forEach((h, j) => { const n = Math.max(1, Math.round(h.r / 4.2 * k)); for (let i = 0; i < n; i++) { const a = (i + H1(i + j * 9)) / n * TAU, d = h.r * (.55 + .3 * H1(i * 3 + j)), x = h.x + sin(a) * d, z = h.z + cos(a) * d; add(s.x + x, gy(x, z) + .45, s.z + z, 4.4 + 2.2 * H1(i + 5), 0, H1(i * 7 + j * 3), .30); } });
  for (const [x, z, r, h, a] of F.f === 2 ? [[0, 40, 3.6, 15, .30], [-.9, 40.8, 1.6, 15, .26], [-13, -4, 1.4, 11, .16]] : [[-35, 11.4, 3.6, 8.5, .30], [-34.2, 12.6, 1.9, 8.5, .20], [-1.2, -52, 2.8, 7, .34], [5, -20, 1.5, 14, .20]]) add(s.x + x, gy(x, z), s.z + z, r, 1, H1(x * 3 + z), a, h);
  for (const w of s.wat || []) if (w.k.still && w.top != null) add(s.x + w.x, s.y + w.y, s.z + w.z, .035, 3, phase(w), 1, Math.max(1, w.top - w.y));
  for (let i = 0; i < 46 * k; i++) add(0, 0, 0, .012 + .012 * H1(i), 2, (i + .5) / 46, .8);
  F.halls.forEach((h, j) => { const heart = F.f === 2 && j === F.halls.length - 1, n = Math.round((heart ? 100 : h.r * .9) * k); for (let i = 0; i < n; i++) { const a = H1(i * 2 + j * 31) * TAU, d = h.r * .9 * Math.sqrt(H1(i * 5 + j)), x = h.x + sin(a) * d, z = h.z + cos(a) * d; add(s.x + x, gy(x, z) + .3, s.z + z, (heart ? .085 : .06) + .06 * H1(i + 77), 4, H1(i * 13 + j * 7), 1, h.H * (heart ? .75 : .45)); } });
  gl.bindBuffer(gl.ARRAY_BUFFER, ab); gl.bufferSubData(gl.ARRAY_BUFFER, 0, IA, 0, aN * 8); AIR.n = aN;
}
function air(s) {
  if (bad.a) return; if (!ap) try { ap = program(AV, AF, 'fbAir'); ab = buf(IA, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); av = gl.createVertexArray(); gl.bindVertexArray(av); attr(0, buf(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])), 2, 8, 0); attr(1, ab, 4, 32, 0, 1); attr(2, ab, 4, 32, 16, 1); gl.bindVertexArray(null); } catch (e) { bad.a = 1; err('air', e); return; }
  if (aOf !== s || aQ !== qName) fill(s); if (!aN) return; const w = FI.warm; gl.useProgram(ap); setCommon(ap); gl.uniform3f(ap.u('uWk'), w, clamp(w * 1.5 - .1, 0, 1.2) + .10 * clamp(FI.count() / 20, 0, 1), 0); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(av); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, aN); stats.draws++; AIR.draws++;
}
AIR.free = () => { freeW(); aOf = null; };
const draw = AIR.fn = () => { AIR.draws = 0; const s = live(); if (!s) { if (wm) AIR.free(); return; } try { water(s); air(s); } catch (e) { if (!bad.x) err('draw', e); bad.x = 1; bad.w = bad.a = 1; } gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND); };
draw.label = 'fb:air'; draw.modi = true; XX.onReady(() => { if (!XX.drawFx.includes(draw)) XX.drawFx.push(draw); }, 'fb:air');

// ================= 聲音：遠處的風、滴水。全部現做；沒有聲音裝置、關了音效就安靜 =================
let WN = null, NB = null, wT = 0, dT = 2;
AIR.hush = () => { const n = WN; WN = null; AIR.wind = 0; if (!n) return; try { n.g.gain.setTargetAtTime(0, AC.currentTime, .5); setTimeout(() => { try { n.s.stop(); n.l.stop(); n.g.disconnect(); } catch (e) { /* 已經停了 */ } }, 2500); } catch (e) { /* 沒有聲音裝置 */ } };
function wind(k) {
  if (!S.sfx || k <= 0) { if (WN) AIR.hush(); return; } try { AC = AC || new AudioContext(); if (AC.state !== 'running') return;      // eslint-disable-line no-global-assign
    if (!WN) { if (!NB || NB.sampleRate !== AC.sampleRate) { NB = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate); const c = NB.getChannelData(0); let v = 0; for (let i = 0; i < c.length; i++) { v = v * .985 + (Math.random() * 2 - 1) * .05; c[i] = v; } } const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), l = AC.createOscillator(), m = AC.createGain(); s.buffer = NB; s.loop = true; f.type = 'bandpass'; f.frequency.value = 230; f.Q.value = 1.1; l.frequency.value = .07; m.gain.value = 90; l.connect(m); m.connect(f.frequency); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(); l.start(); WN = { s, l, g }; }
    WN.g.gain.setTargetAtTime(AIR.wind = .16 * k, AC.currentTime, 1.2); } catch (e) { /* 沒有聲音裝置 */ }
}
function drip(d, big) { AIR.drips++; if (!S.sfx) return; try { if (!AC || AC.state !== 'running') return; const t = AC.currentTime + .01, g0 = .05 * Math.pow(1 - d / 20, 1.6); if (g0 < .002) return; const f = 900 + Math.random() * 700, o = AC.createGain(); o.gain.value = g0; o.connect(AC.destination); for (const [dt, a, q] of [[0, 1, 1], [.16, .34, .97], [.33, .14, .95]]) { const s = AC.createOscillator(), g = AC.createGain(); s.frequency.setValueAtTime(f * q * (big ? .6 : 1), t + dt); s.frequency.exponentialRampToValueAtTime(f * q * 1.7, t + dt + .05); g.gain.setValueAtTime(.0001, t + dt); g.gain.exponentialRampToValueAtTime(a, t + dt + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dt + .16); s.connect(g); g.connect(o); s.start(t + dt); s.stop(t + dt + .2); } setTimeout(() => { try { o.disconnect(); } catch (e) { /* 已經斷開 */ } }, 900); } catch (e) { /* 沒有聲音裝置 */ } }
const tick = (dt, run) => { if ((wT -= dt) <= 0) { wT = .5; wind(XX.state === 'play' ? 1 - .5 * FI.warm : 0); } if ((dT -= dt) <= 0) { dT = 1.1 + Math.random() * 2.6; let b = 99, w = null; for (const q of run.s.wat || []) if (q.k.still) { const d = hyp(run.s.x + q.x - P.x, run.s.z + q.z - P.z) * (1 + Math.random() * .5); if (d < b) { b = d; w = q; } } if (w && b < 20) drip(b, w.k.deep); } };
for (const f of [1, 2]) DG.reg('air', f, { tick, leave() { AIR.hush(); }, unload(s) { if (wOf === s.wat || aOf === s) AIR.free(); } });
