// 99-sx-fb-b1-2-water.js — 〈汴河水寨・冬衣〉的水、蘆葦、貼水的薄霧與螢火、站進高蘆葦時畫面邊上的葦葉。
//   一共四支程式、最多四次 draw：水（燈籠的長條倒影、月光、白沫與水花）、蘆葦（實例化，隨風、人走過向兩邊分開）、霧與螢火（一批）、葦葉（只在蘆葦裡）。
//   打底的素色水在這裡關掉（shell.water: false），天與遠岸照舊。蘆葦叢的位置是規矩那一份也在用的 SZ.reeds，畫得又高又密；別處的蘆葦矮而稀。
//   API（世界座標）：XX.shuizhai.water.splash(x, z, k) 水花、.wake(x, z, k) 尾波（高畫質）、.foam(x, z, r, 秒) 一片白沫
const XX = window.XX, MD = XX && XX.modi, FB = XX && XX.fuben, NS = FB && FB.shui; if (!MD || !MD.floor || !NS) return;
const FI = MD.fires, P = S.player, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, min = Math.min, max = Math.max, err = (w, e) => XX.logErr && XX.logErr('shui:' + w, e);
const WY = -1.2, DUN = { shuizhai: 1, bianhe: 1 };
const live = () => MD.run && MD.live && DUN[MD.run.F.dun.id] ? MD.live : null;
const waterQ = () => { const w = XX.gq && XX.gq.q ? XX.gq.q('water') : typeof GQ !== 'undefined' ? GQ.q('water') : 'high'; return w === 'low' || w === 'off' ? 0 : w === 'med' ? 1 : 2; };
const tierQ = () => qName === 'low' ? 0 : qName === 'med' ? 1 : 2;
const AIR = NS.air = { draws: 0, reeds: 0, mist: 0, lamps: 0, edge: 0 };

// ================= 共用：天色（和打底的天是同一條式子）、燈 =================
const SKY = `vec3 rvSky(vec3 d,vec3 mo){float e=max(d.y,0.);vec3 c=mix(vec3(.070,.108,.160),vec3(.012,.020,.048),pow(e,.45));float m=max(dot(d,mo),0.);c+=vec3(.20,.26,.36)*(pow(m,120.)*.30+pow(m,12.)*.05);return c;}`;
const MOON = (() => { const m = [-.45, .40, .80], l = hyp(m[0], m[1], m[2]); return m.map(v => v / l); })();
const LA = new Float32Array(64); let laT = -1, laN = 0, laS = null;
function lamps(s) {
  const now = XX.time || 0, n = [6, 10, 16][waterQ()]; if (laS === s && now - laT < .25 && now >= laT) return laN; laT = now; laS = s; const e = S.cam.pos, L = [];
  for (const f of FI.list()) if (f.k > 0) L.push([hyp(f.x - e[0], f.z - e[2]), f.x, f.y + .1, f.z, f.k * (f.d.kind === 'bowl' ? 1.15 : .9)]);
  for (const [x, y, z, k] of NS.lamps && NS.lamps[s.fl.f] || []) L.push([hyp(x + s.x - e[0], z + s.z - e[2]) + 2, x + s.x, y + s.y, z + s.z, k]);
  L.sort((a, b) => a[0] - b[0]); LA.fill(0); laN = min(n, L.length); for (let i = 0; i < laN; i++) LA.set(L[i].slice(1), i * 4); return AIR.lamps = laN;
}

// ================= 水 =================
const WVS = `layout(location=0) in vec2 aQ;uniform vec3 uAt;out vec3 vW;void main(){vW=vec3(uAt.x+aQ.x*600.,uAt.y,uAt.z+aQ.y*600.);gl_Position=uVP*vec4(vW,1.);}`;
const WFS = `in vec3 vW;uniform vec3 uMoon;uniform vec4 uSh[8];uniform vec4 uSg[6];uniform int uN;uniform vec4 uWl[16];uniform int uNl;uniform vec4 uFx[10];uniform vec3 uRed;out vec4 o;
${SKY}
float rvH(vec2 p){float h=vnoise(p*.55+vec2(uTime*.11,uTime*.23));if(uN>0)h+=vnoise(p*1.5+vec2(-uTime*.31,uTime*.17))*.45;if(uN>1)h+=vnoise(p*4.1+vec2(uTime*.5,-uTime*.4))*.16;return h;}
void main(){vec3 v=uCam-vW;float D=length(v);v/=D;vec2 p=vW.xz;float e=.18,h=rvH(p),fade=1./(1.+D*.05);
 vec2 gr=vec2(rvH(p+vec2(e,0.))-h,rvH(p+vec2(0.,e))-h);
 vec3 n=normalize(vec3(-gr.x,e*3.2/(.15+fade),-gr.y));
 float F=.04+.96*pow(1.-clamp(dot(n,v),0.,1.),5.);vec3 R=reflect(-v,n);R.y=abs(R.y);vec3 c=mix(vec3(.004,.017,.016),rvSky(R,uMoon),clamp(F*1.6,0.,1.));
 float m=max(dot(R,uMoon),0.);c+=vec3(.55,.65,.82)*pow(m,260.)*fade*2.2;
 if(uN>1)c+=vec3(.34,.42,.56)*pow(m,24.)*smoothstep(.62,.86,vnoise(p*3.2+vec2(uTime*.7,-uTime*.5)))*.34;
 // 燈籠在水上的倒影：朝燈的方向細、上下拖得長，被波紋切成一段一段
 vec2 rh=normalize(R.xz+1e-5);
 for(int i=0;i<16;i++){if(i>=uNl)break;vec3 l=uWl[i].xyz-vW;float dh=max(length(l.xz),.3),le=length(l);vec2 lh=l.xz/dh;
  float side=(rh.x*lh.y-rh.y*lh.x)*dh,front=step(0.,dot(rh,lh));float el=R.y-l.y/le;
  float s=front*exp(-side*side*(3.2/(1.+dh*.04)))*exp(-el*el*(el>0.?30.:12.));float broke=.45+.55*smoothstep(.30,.62,vnoise(vec2(p.x*2.1+uTime*.35,p.y*2.1-uTime*.6)+gr*3.));
  c+=vec3(1.0,.52,.17)*uWl[i].w*(s*broke*.95*min(.35+3.9*F,1.)/(1.+dh*.02)+.055/(1.+dh*dh*.22));}
 // 白沫、水花、尾波
 float fo=0.;for(int i=0;i<10;i++){vec4 f=uFx[i];if(f.z==0.)continue;float d=distance(p,f.xy);
  if(f.z>0.){float q=vnoise(p*3.3+vec2(uTime*.4,-uTime*.3));fo+=smoothstep(f.z,f.z*.35,d)*smoothstep(.45,.80,q)*f.w;}
  else{float age=-f.z,r=.25+age*1.9;fo+=smoothstep(.22,.0,abs(d-r))*f.w*max(1.-age*.7,0.)*(.6+.4*vnoise(p*5.));}}
 c+=vec3(.20,.25,.30)*fo;
 // 靠寨那邊偏暗紅的浮沫
 if(uRed.z>0.){float d=distance(p,uRed.xy),q=vnoise(p*.7+uTime*.05)*.65+vnoise(p*2.6-uTime*.12)*.35;float k=smoothstep(uRed.z,uRed.z*.4,d)*smoothstep(.56,.74,q);c=mix(c,vec3(.090,.022,.020)+vec3(.05,.02,.02)*smoothstep(.72,.9,vnoise(p*7.)),k*.8);}
 // 淺灘：水薄、透得出沙石底，帶青；邊上一道碎白沫，外面就是深水
 float sh=0.;for(int i=0;i<8;i++){vec4 s=uSh[i];if(s.z>0.)sh=max(sh,1.-smoothstep(s.z-.3,s.z+1.5,distance(p,s.xy)));}
 for(int i=0;i<6;i++){vec4 g=uSg[i];if(g.x==0.&&g.z==0.)continue;vec2 ab=g.zw-g.xy,ap=p-g.xy;float t=clamp(dot(ap,ab)/max(dot(ab,ab),.01),0.,1.);sh=max(sh,1.-smoothstep(1.6,3.3,length(ap-ab*t)));}
 float a=mix(.95,.30,sh);c=mix(c,c*.7+vec3(.040,.105,.098),sh*.85);
 if(sh>.02&&sh<.75){float q=vnoise(p*2.4+vec2(sin(uTime*.7),uTime*.4));float k=smoothstep(.04,.22,sh)*smoothstep(.62,.30,sh)*smoothstep(.34,.70,q);c=mix(c,vec3(.36,.47,.52),k*.85);a=max(a,k*.8);}
 a=max(a,clamp(fo*1.5,0.,.95));
 float fg=1.-exp(-D*D*.000045);c=mix(c,vec3(.060,.090,.124),fg);o=vec4(c*a,a);}`;
let wp = null, wva = null, bad = {}; const SH = new Float32Array(32), SG = new Float32Array(24); let shOf = null;
const FX = [], FXU = new Float32Array(40);      // { x, z, t0, r, k, dur, kind }
const push = q => { if (FX.length > 24) FX.shift(); FX.push(Object.assign({ t0: XX.time || 0 }, q)); };
function fxFill(s) {
  const now = XX.time || 0; for (let i = FX.length - 1; i >= 0; i--) if (now - FX[i].t0 > FX[i].dur || now < FX[i].t0 - .5) FX.splice(i, 1); FXU.fill(0); let n = 0;
  for (const q of FX.slice(-6)) { const age = now - q.t0; if (q.kind === 'ring') FXU.set([q.x, q.z, -age - .001, q.k], n++ * 4); else FXU.set([q.x, q.z, q.r, q.k * min(1, (q.dur - age) * 2)], n++ * 4); }
  // 固定的：貨船與東灣的大樁邊
  if (s.fl.f === 2) for (const [x, z, r, k] of [[-6, 56.3, 2.6, .5], [6, 56.3, 2.6, .5], [0, 55.6, 2.2, .35], [44, -4, 4, .25]]) if (n < 10) FXU.set([x + s.x, z + s.z, r, k], n++ * 4);
  return FXU;
}
function water(s) {
  if (bad.w) return; if (!wp) try { wp = program(WVS, WFS, 'shuiWater'); wva = gl.createVertexArray(); gl.bindVertexArray(wva); attr(0, buf(new Float32Array([-1, -1, 1, 1, 1, -1, -1, -1, -1, 1, 1, 1])), 2, 8, 0); gl.bindVertexArray(null); } catch (e) { bad.w = 1; err('water', e); return; }
  if (shOf !== s.fl) { shOf = s.fl; SH.fill(0); SG.fill(0); s.fl.halls.filter(h => h.h < WY).slice(0, 8).forEach((h, i) => SH.set([h.x + s.x, h.z + s.z, h.r, 0], i * 4));
    let n = 0; for (const w of s.fl.ways || []) for (let i = 0; i + 1 < w.p.length && n < 6; i++) { const A_ = w.p[i], B_ = w.p[i + 1]; if (Math.min(A_[2] || 0, B_[2] || 0) >= WY) continue; SG.set([A_[0] + s.x, A_[1] + s.z, B_[0] + s.x, B_[1] + s.z], n++ * 4); } }
  const n = lamps(s); gl.useProgram(wp); setCommon(wp); gl.uniform3f(wp.u('uAt'), s.x, s.y + WY, s.z); gl.uniform3fv(wp.u('uMoon'), MOON); gl.uniform4fv(wp.u('uSh'), SH); gl.uniform4fv(wp.u('uSg'), SG); gl.uniform1i(wp.u('uN'), waterQ()); gl.uniform4fv(wp.u('uWl'), LA); gl.uniform1i(wp.u('uNl'), n); gl.uniform4fv(wp.u('uFx'), fxFill(s));
  if (s.fl.f === 2) gl.uniform3f(wp.u('uRed'), s.x, s.z + 45, 27); else gl.uniform3f(wp.u('uRed'), 0, 0, 0);
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(wva); gl.drawArrays(gl.TRIANGLES, 0, 6); stats.draws++; AIR.draws++; gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
}

// ================= 蘆葦 =================
// 一叢：九片葉子（彎的）與兩支蒲棒。頂點：x, y（0…1 高度比例）, z, 種類（0 葉、1 蒲棒、2 稈）, 葉面的橫向
function tuft() {
  const V = [], R = NS.art.rnd(77); const v = (x, y, z, k, nx, nz) => V.push(x, y, z, k, nx, nz);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R() * .7, d = .06 + R() * .26, bx = cos(a) * d, bz = sin(a) * d, lean = .10 + R() * .34, H = .62 + R() * .38, w = .016 + R() * .012, cx = -sin(a), cz = cos(a), droop = i % 3 === 0 ? .16 : 0;
    const at = t => [bx + cos(a) * lean * t * t, H * t - droop * t * t * t, bz + sin(a) * lean * t * t]; for (let s = 0; s < 3; s++) { const t0 = s / 3, t1 = (s + 1) / 3, A = at(t0), B = at(t1), w0 = w * (1 - t0 * t0 * .75), w1 = s === 2 ? .001 : w * (1 - t1 * t1 * .75);
      v(A[0] - cx * w0, A[1], A[2] - cz * w0, 0, cx, cz); v(A[0] + cx * w0, A[1], A[2] + cz * w0, 0, cx, cz); v(B[0] + cx * w1, B[1], B[2] + cz * w1, 0, cx, cz); v(A[0] - cx * w0, A[1], A[2] - cz * w0, 0, cx, cz); v(B[0] + cx * w1, B[1], B[2] + cz * w1, 0, cx, cz); v(B[0] - cx * w1, B[1], B[2] - cz * w1, 0, cx, cz); } }
  for (const [x, z, H] of [[.07, -.05, 1.06], [-.1, .08, .9]]) { const quad = (y0, y1, w, k) => { for (const [cx, cz] of [[1, 0], [0, 1]]) { v(x - cx * w, y0, z - cz * w, k, cx, cz); v(x + cx * w, y0, z + cz * w, k, cx, cz); v(x + cx * w, y1, z + cz * w, k, cx, cz); v(x - cx * w, y0, z - cz * w, k, cx, cz); v(x + cx * w, y1, z + cz * w, k, cx, cz); v(x - cx * w, y1, z - cz * w, k, cx, cz); } }; quad(0, H - .12, .008, 2); quad(H - .12, H + .03, .028, 1); quad(H + .03, H + .09, .005, 2); }
  return new Float32Array(V);
}
const RVS = `layout(location=0) in vec4 aP;layout(location=1) in vec2 aC;layout(location=2) in vec4 aI;layout(location=3) in vec4 aJ;uniform vec3 uHero;uniform float uPart;out vec3 vW;out vec3 vN;out vec3 vK;
void main(){float t=aP.y,h=aI.w,c=cos(aJ.x),s=sin(aJ.x);vec3 p=vec3((aP.x*c+aP.z*s)*aJ.y,t*h,(-aP.x*s+aP.z*c)*aJ.y);p+=aI.xyz;
 float w=sin(uTime*1.55+aJ.z+p.x*.31+p.z*.17)*.6+sin(uTime*3.3+aJ.z*2.)*.25+.55;float bend=t*t*h*(.045+uWind.z*.09)*w;p.x+=uWind.x*bend;p.z+=uWind.y*bend;
 if(uPart>0.){vec2 d=p.xz-uHero.xz;float l=length(d),k=max(1.-l/1.5,0.)*step(p.y-uHero.y,3.2);p.xz+=d/max(l,.05)*k*k*1.2*min(t*1.8,1.);p.y-=k*k*t*.45;}
 vW=p;vN=vec3(aC.x*c+aC.y*s,.0,-aC.x*s+aC.y*c);vK=vec3(t,aP.w,aJ.w);gl_Position=uVP*vec4(p,1.);}`;
const RFS = `in vec3 vW;in vec3 vN;in vec3 vK;uniform vec3 uMoon;uniform vec4 uWl[16];uniform int uNl;out vec4 o;
void main(){vec3 v=uCam-vW;float D=length(v);v/=D;if(D<2.2)discard;
 vec3 N=normalize(cross(vN,vec3(0.,1.,0.)));if(dot(N,v)<0.)N=-N;float t=vK.x,k=vK.z;
 vec3 alb=vK.y>.5&&vK.y<1.5?vec3(.20,.11,.055):vK.y>1.5?vec3(.30,.27,.13):mix(vec3(.050,.085,.045),mix(vec3(.22,.34,.17),vec3(.42,.37,.19),step(.72,k)),t*t*.6+t*.4);
 alb*=.75+.5*k;float ndl=dot(N,uMoon)*.5+.5;vec3 c=alb*(vec3(.40,.52,.80)*(.55+.55*ndl)*(.45+.75*t));
 c+=alb*vec3(.55,.70,1.0)*pow(max(dot(-v,uMoon),0.),3.)*t*.9;
 for(int i=0;i<16;i++){if(i>=uNl)break;vec3 l=uWl[i].xyz-vW;float e2=dot(l,l);c+=alb*vec3(1.,.55,.20)*uWl[i].w*(2.2/(1.+e2*.09))*(.55+.45*abs(dot(N,l*inversesqrt(e2+.01))));}
 float fg=1.-exp(-D*D*.00009);c=mix(c,vec3(.060,.090,.124),fg);o=vec4(c,1.);}`;
let rp = null, rva = null, rib = null, rN = 0, rVerts = 0, rOf = null, rQ = -1;
function reedFill(s) {
  rOf = s.fl; rQ = tierQ(); const SZ = XX.shuizhai, D = [], R = NS.art.rnd(s.fl.f * 131 + 5), k = [.40, .7, 1][rQ], cv = s.cv;
  const add = (x, z, y, h, wid, tone) => D.push(x + s.x, y + s.y, z + s.z, h, R() * TAU, wid, R() * TAU, tone);
  // 高蘆葦：規矩那一份認的就是這幾叢
  for (const [x, z, r] of SZ && SZ.reeds && SZ.reeds[s.fl.f] || []) { const n = Math.round(r * r * 3.4 * k); for (let i = 0; i < n; i++) { const a = i * 2.39996 + R() * .5, d = Math.sqrt((i + .5) / n) * r * .96; add(x + cos(a) * d, z + sin(a) * d, WY - .25, 2.55 + R() * .9 - d / r * .35, (rQ ? 1 : 1.45), R()); } }
  // 別處的：矮而稀，長在走得到的地方外面
  for (const [j, h] of s.fl.halls.entries()) { const shoal = h.h < WY, clumps = Math.round((shoal ? h.r * 1.5 : h.r * .5) * (s.fl.f === 1 ? 1 : .6));
    for (let c = 0; c < clumps; c++) { const a = R() * TAU, d = h.r + 1.2 + R() * R() * 9, x = h.x + sin(a) * d, z = h.z + cos(a) * d; if (cv.at(x + s.x, z + s.z).d < 1.4) continue; const n = Math.round((3 + R() * 7) * (.45 + .55 * k)); for (let i = 0; i < n; i++) { const X = x + (R() - .5) * 2.4, Z = z + (R() - .5) * 2.4; if (cv.at(X + s.x, Z + s.z).d < .7 || Math.abs(X) < 9 && s.fl.f === 2 && Z > 52) continue; add(X, Z, WY - .2, .75 + R() * .75 + (d - h.r > 6 ? .5 : 0), 1.15, R()); } } }
  rN = D.length / 8; AIR.reeds = rN; gl.bindBuffer(gl.ARRAY_BUFFER, rib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(D), gl.STATIC_DRAW);
}
function reeds(s) {
  if (bad.r) return; if (!rp) try { rp = program(RVS, RFS, 'shuiReed'); const T = tuft(); rVerts = T.length / 6; rva = gl.createVertexArray(); gl.bindVertexArray(rva); const vb = buf(T); attr(0, vb, 4, 24, 0); attr(1, vb, 2, 24, 16); rib = gl.createBuffer(); attr(2, rib, 4, 32, 0, 1); attr(3, rib, 4, 32, 16, 1); gl.bindVertexArray(null); } catch (e) { bad.r = 1; err('reed', e); return; }
  if (rOf !== s.fl || rQ !== tierQ()) reedFill(s); if (!rN) return; const n = lamps(s);
  gl.useProgram(rp); setCommon(rp); gl.uniform3f(rp.u('uHero'), P.x, P.y, P.z); gl.uniform1f(rp.u('uPart'), tierQ() === 2 ? 1 : 0); gl.uniform3fv(rp.u('uMoon'), MOON); gl.uniform4fv(rp.u('uWl'), LA); gl.uniform1i(rp.u('uNl'), tierQ() === 0 ? min(n, 4) : min(n, 8));
  gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.bindVertexArray(rva); gl.drawArraysInstanced(gl.TRIANGLES, 0, rVerts, rN); stats.draws++; AIR.draws++; if (typeof stats.tris === 'number') stats.tris += rVerts / 3 * rN; gl.bindVertexArray(null);
}

// ================= 貼水的薄霧與螢火 =================
const MVS = `layout(location=0) in vec2 aQ;layout(location=1) in vec4 aI;layout(location=2) in vec2 aK;out vec2 vQ;out vec4 vC;flat out int vT;
void main(){int k=int(aK.x+.5);float sd=aK.y,t=uTime;vec3 c=aI.xyz,d=uCam-c;vec3 X=normalize(vec3(d.z,0.,-d.x)+1e-5),Y=vec3(0.,1.,0.);vec2 s;vec3 col;
 if(k==0){c.xz+=vec2(sin(t*.05+sd*40.),cos(t*.043+sd*23.))*2.4;s=vec2(aI.w,aI.w*.17);col=vec3(.072,.110,.158)*smoothstep(4.,13.,length(d.xz)-aI.w*.5);}
 else{float u=fract(t*.03*(1.+sd)+sd*9.),b=.5+.5*sin(t*(1.7+sd*2.)+sd*70.);c+=vec3(sin(t*.37+sd*50.)*1.2,u*.9,cos(t*.29+sd*33.)*1.2);s=vec2(aI.w);Y=normalize(cross(normalize(d),X));col=vec3(.55,.85,.30)*b*b*b*smoothstep(0.,.15,u)*smoothstep(1.,.75,u);}
 vec3 w=c+X*aQ.x*s.x+Y*aQ.y*s.y;col*=exp(-length(uCam-w)*.012);vQ=aQ;vT=k;vC=vec4(col,sd);gl_Position=uVP*vec4(w,1.);}`;
const MFS = `in vec2 vQ;in vec4 vC;flat in int vT;out vec4 o;void main(){float r=length(vQ),a;
 if(vT==0){a=max(1.-r,0.);a*=a*(.35+1.1*vnoise(vQ*vec2(3.1,1.2)+vec2(uTime*.045+vC.w*30.,vC.w*9.)));}else a=pow(max(1.-r,0.),2.4)+smoothstep(.24,.06,r);
 o=vec4(vC.rgb*a,0.);}`;
let mp = null, mva = null, mib = null, mN = 0, mOf = null, mQ = -1;
function mistFill(s) {
  mOf = s.fl; mQ = tierQ(); const D = [], R = NS.art.rnd(s.fl.f * 17 + 3), cv = s.cv, F = s.fl;
  const want = [4, 8, 14][mQ]; let got = 0;
  for (let i = 0; i < 200 && got < want; i++) { const h = F.halls[i % F.halls.length], a = R() * TAU, d = h.r + 3 + R() * 9, x = h.x + sin(a) * d, z = h.z + cos(a) * d; if (cv.at(x + s.x, z + s.z).d < 2) continue; D.push(x + s.x, WY + .55 + R() * .5 + s.y, z + s.z, 5 + R() * 5, 0, R()); got++; }
  const fly = [8, 26, 48][mQ] * (F.f === 1 ? 1 : .35); const Z = XX.shuizhai && XX.shuizhai.reeds && XX.shuizhai.reeds[1] || [];
  for (let i = 0; i < fly; i++) { let x, z; if (F.f === 1 && Z.length) { const q = Z[i % Z.length]; x = q[0] + (R() - .5) * q[2] * 2.6; z = q[1] + (R() - .5) * q[2] * 2.6; } else { const h = F.halls[i % F.halls.length], a = R() * TAU; x = h.x + sin(a) * (h.r + 2); z = h.z + cos(a) * (h.r + 2); } D.push(x + s.x, WY + .7 + R() * 1.4 + s.y, z + s.z, .045 + R() * .03, 1, R()); }
  mN = D.length / 6; AIR.mist = mN; gl.bindBuffer(gl.ARRAY_BUFFER, mib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(D), gl.STATIC_DRAW);
}
function mist(s) {
  if (bad.m) return; if (!mp) try { mp = program(MVS, MFS, 'shuiMist'); mva = gl.createVertexArray(); gl.bindVertexArray(mva); attr(0, buf(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])), 2, 8, 0); mib = gl.createBuffer(); attr(1, mib, 4, 24, 0, 1); attr(2, mib, 2, 24, 16, 1); gl.bindVertexArray(null); } catch (e) { bad.m = 1; err('mist', e); return; }
  if (mOf !== s.fl || mQ !== tierQ()) mistFill(s); if (!mN) return; gl.useProgram(mp); setCommon(mp); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(mva); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, mN); stats.draws++; AIR.draws++; gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
}

// ================= 站在高蘆葦裡：畫面邊上幾片葦葉 =================
const EVS = `layout(location=0) in vec4 aP;uniform float uK;uniform float uAsp;out float vT;void main(){float side=aP.z,t=aP.w;vec2 p=aP.xy;p.x+=sin(uTime*1.3+p.y*3.+side*2.)*.012*t;p.x+=side*(1.-uK)*.45;vT=t;gl_Position=vec4(p,0.,1.);}`;
const EFS = `in float vT;uniform float uK;out vec4 o;void main(){float a=uK*.52*(1.-.45*vT);o=vec4(mix(vec3(.008,.018,.012),vec3(.055,.100,.055),vT)*a,a);}`;
let ep = null, eva = null, eN = 0, eK = 0, eT = 0;
function leaves() {
  const V = [], R = NS.art.rnd(404);
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++) { const x0 = side * (1.05 - R() * .12), y0 = -1.2 + R() * .35, x1 = side * (.68 + R() * .30), y1 = -.78 + i * .085 + R() * .2, w = .005 + R() * .008, mx = (x0 + x1) / 2 + side * .08, my = (y0 + y1) / 2 + .12;
    const at = t => [(1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * my + t * t * y1];
    for (let s = 0; s < 6; s++) { const t0 = s / 6, t1 = (s + 1) / 6, A = at(t0), B = at(t1), w0 = w * (1 - t0 * .85), w1 = w * (1 - t1); const v = (p, o, t) => V.push(p[0] + o, p[1], side, t); v(A, -w0, t0); v(A, w0, t0); v(B, w1, t1); v(A, -w0, t0); v(B, w1, t1); v(B, -w1, t1); } }
  return new Float32Array(V);
}
function inReeds() { const s = live(), SZ = XX.shuizhai; if (!s || !SZ || !SZ.reeds) return false; return (SZ.reeds[s.fl.f] || []).some(([x, z, r]) => hyp(P.x - s.x - x, P.z - s.z - z) < r * .92); }
function edge() {
  const now = XX.time || 0, dt = max(0, min(.1, now - eT)); eT = now; eK = max(0, min(1, eK + (inReeds() ? dt * 2.6 : -dt * 3))); AIR.edge = +eK.toFixed(2); if (eK <= 0 || bad.e) return;
  if (!ep) try { ep = program(EVS, EFS, 'shuiLeaf'); const L = leaves(); eN = L.length / 4; eva = gl.createVertexArray(); gl.bindVertexArray(eva); attr(0, buf(L), 4, 16, 0); gl.bindVertexArray(null); } catch (e) { bad.e = 1; err('leaf', e); return; }
  gl.useProgram(ep); setCommon(ep); gl.uniform1f(ep.u('uK'), eK); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(eva); gl.drawArrays(gl.TRIANGLES, 0, eN); stats.draws++; AIR.draws++; gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
}

// 在淺灘走動：腳邊一圈一圈的水紋
let rip = 0;
XX.reg('tick', function szRipple(dt) { const s = live(); if (!s || !s.fl || (rip -= dt) > 0) return; rip = .42; const wet = y => y < s.y + WY + .05;
  if (!P.air && wet(P.y) && hyp(P.vx || 0, P.vz || 0) > .8) push({ kind: 'ring', x: P.x, z: P.z, k: .75, dur: 1.3 });
  else if (wet(P.y)) push({ x: P.x, z: P.z, r: .65, k: .5, dur: .6 });
  let n = 0; for (const e of XX.enemies) if (e.alive && wet(e.y) && hyp(e.x - P.x, e.z - P.z) < 18) { push({ x: e.x, z: e.z, r: .7, k: .55, dur: .55 }); if (++n >= 3) break; } });

// ================= 掛上去 =================
const guard = (k, fn) => { const s = live(); if (!s) return; try { fn(s); } catch (e) { if (!bad[k]) err(k, e); bad[k] = 1; gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND); } };
const drawReeds = () => { AIR.draws = 0; guard('r', reeds); }, drawWater = () => guard('w', water), drawAir = () => { guard('m', mist); guard('e', edge); };
drawReeds.label = 'shui:reeds'; drawWater.label = 'shui:water'; drawAir.label = 'shui:air'; drawReeds.modi = drawWater.modi = drawAir.modi = true;
const WTR = { splash(x, z, k) { push({ kind: 'ring', x, z, k: k == null ? 1 : k, dur: 1.4 }); push({ x, z, r: .9 * (k || 1), k: .8, dur: .9 }); }, wake(x, z, k) { if (waterQ() < 2) return; push({ x, z, r: .8, k: k == null ? .5 : k, dur: 1.6 }); }, foam(x, z, r, sec) { push({ x, z, r: r || 1.2, k: .8, dur: sec || .5 }); }, get fx() { return FX.length; } };
XX.onReady(function szWater() {
  const SZ = XX.shuizhai; if (!SZ || !MD.duns.shuizhai) return; SZ.water = WTR;
  for (const f of [1, 2]) MD.floor('shuizhai', f, { shell: { water: false } });
  XX.draw.push(drawReeds); XX.drawFx.unshift(drawWater); XX.drawFx.push(drawAir);
}, 'shuizhai:water');
