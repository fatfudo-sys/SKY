// 99-rz-mz-7-falls.js — 兩道血瀑的水：稠重的暗紅水簾、潭、水沫、水聲。
//   · 水簾、潭、水霧各一支小著色器（高低畫質同一支）；岩與石槽在 99-rz-mz-4-sky.js。水身不透光，凹處近黑、薄處與浪頭轉紅，濕亮的反光順著水塊的起伏走；不摻灰白，摻了就變粉紅的紗。
(() => {
  'use strict';
  const XX = window.XX, Z = XX && XX.mz, K = XX && XX.qzKit, WT = XX && XX.water; if (!Z || !Z.wall) return;
  const L = Z.L, hyp = Math.hypot;
  // 槽口 z = −back + 4，槽底高 H；岩坎高 H × .40
  const FL = L.falls.map((F, i) => {
    const H = F.top - F.h, lz = -F.back + 4.0, yL = H + .12, W = i ? 2.5 : 3.0;
    const w = (z, y) => { const p = Z.W(F.d - z, F.s); return [p[0], F.h + Z.OY + y, p[1]]; }, lip = w(lz + .1, yL), foot = w(lz + 2.6, 0), a = Z.W(F.d, F.s), e = Z.W(F.d - 1, F.s);
    Z.lamp(F.d, F.s, F.h, 0, 1.6, lz + 4.2, { R: 7, k: .035, h: 0, c: [1, .16, .08] });      // 要很弱：光池把水身當灰石來照，稍強瀑腳就像霓虹燈
    return { lip, foot, dir: [e[0] - a[0], e[1] - a[1]], W, H: yL, pool: [a[0], F.h + Z.OY + .02, a[1], F.r + 1.1], sd: i * 3.7 + 1.3, reach: 2.5 };
  });
  if (!WT || !WT.LIGHT) return;
  // ---- 水簾：三層（底是一整片水身，前兩層是撕開的水塊與浪頭）；兩段落差，中間在岩坎上撞碎散寬。
  //   紋理以「這一塊水離開槽口的時刻」定位，跟著水落下；落下的時間照自由落體算，水塊才不會被拉成直條 ----
  // 夕照與紅月很暖，直接照上去水會像熔岩：光越暖，綠色收得越多，白天並且壓暗
  const SU = 'vec3 bSun(){vec3 s=wSun();float w=clamp(1.-1.25*s.b/max(s.r,.001),0.,1.);return s*vec3(1.,1.-.62*w,1.-.4*w)*(1.-.5*w*(1.-uNt));}';
  const VS = `layout(location=0) in vec2 aUV;uniform vec4 uA;uniform vec4 uB;uniform float uSd;out vec3 vPos;out vec3 vU;out vec3 vN;flat out float vL;
void main(){float L=float(gl_InstanceID),v=aUV.y,x=aUV.x*2.-1.,k=.56,a=min(v/k,1.),c=max((v-k)/(1.-k),0.),ya=uB.x*.60*a*(.35+.65*a),yc=uB.x*.40*c*(.55+.45*c);
 float y=ya+yc,t=(sqrt(4.+19.6*ya)+sqrt(4.+19.6*yc)-4.)/9.8;
 float f=uB.y*(.02+.34*sqrt(a+.0001)+.18*smoothstep(.0,.16,c)+.46*sqrt(c+.0001)),w=uA.w*.5*(L<.5?1.10:L<1.5?.98:1.12)*(1.+.14*a+.40*smoothstep(0.,.25,c)+.30*c);
 float e=uTime-t,s=x*w+(sin(e*1.7+x*2.3+uSd)+.6*sin(e*3.1-x*3.7+L*2.))*.06*(a+c)*uA.w*.5;f+=(L-1.)*(.05+.24*(a+c))+.30*(1.-x*x)*(.3*a+c)+.10*sin(e*4.3+x*2.+L)*(.3*a+c);
 vec2 d=uB.zw,r=vec2(-d.y,d.x);vPos=vec3(uA.x+d.x*f+r.x*s,uA.y-y,uA.z+d.y*f+r.y*s);vU=vec3(s,t,x);vL=L;vN=normalize(vec3(d.x,.12,d.y)+vec3(r.x,0.,r.y)*x*.7);gl_Position=uVP*vec4(vPos,1.);}`;
  // nd：雜訊連同兩個方向的斜率（一次取樣），水面的起伏靠它
  const ND = `vec3 nd(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*(3.-2.*f),g=6.*f*(1.-f);vec4 X=fract(vec4(i.x,i.x+1.,i.x,i.x+1.)*.1031),Y=fract(vec4(i.yy,i.yy+1.)*.1031),Q=X*(Y+33.33)+Y*(X+33.33)+X*(X+33.33),W=X+Q,H=fract((W+(Y+Q))*W);float a=H.x,b=H.y,c=H.z,d=H.w,k=a-b-c+d;return vec3(g*(vec2(b-a,c-a)+k*u.yx),a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y);}`;
  const FS = `in vec3 vPos;in vec3 vU;in vec3 vN;flat in float vL;out vec4 o;uniform vec4 uA;uniform vec4 uB;uniform float uSd;uniform float uNt;
${WT ? WT.LIGHT : ''}
${ND}
${SU}
void main(){float t=vU.y,v=clamp((uA.y-vPos.y)/uB.x,0.,1.),x=vU.z,e=uTime-t,m=vU.x+uSd*3.7+vL*5.3,br=smoothstep(.01,.24,v),lg=smoothstep(.57,.61,v)*(1.-smoothstep(.61,.76,v)),ft=smoothstep(.84,1.,v),fd=fwidth(vU.x),kB=1.-smoothstep(.10,.30,fd),kD=1.-smoothstep(.03,.10,fd);
 vec3 A=nd(vec2(m*1.25+e*.6,e*4.2+vL*9.)),B,D;m+=(A.z-.5)*.60*br;B=nd(vec2(m*3.3-e*1.1,(e+t*.08)*10.-m*1.2+vL*4.));m+=(B.z-.5)*.16*br;D=nd(vec2(m*9.+e*1.3,(e+t*.12)*25.+m*2.))*kD+vec3(0.,0.,.5-.5*kD);B=B*kB+vec3(0.,0.,.5-.5*kB);
 float h=(A.z-.5)*.90+(B.z-.5)*.85*(.35+.65*br)+(D.z-.5)*.50*br;
 float ax=abs(x)+.10*br+((A.z-.5)*.40+(B.z-.5)*.34+(D.z-.5)*.20)*br,bk=vL<.5?.62+h*.55*br:vL<1.5?.16+h*1.35*br+(1.-br)*.34+.22*(1.-ax):-.34+h*1.8*br+lg*.40+ft*.26;
 float cv=min(bk,(.93-ax)*2.4),al=smoothstep(.0,vL<.5?.30:.18,cv)*(1.-smoothstep(.90,1.,abs(x)))*smoothstep(0.,.012,v+.004)*(1.-.75*smoothstep(.965,1.,v));if(al<.12)discard;
 float th=clamp(bk*.8+(1.-ax)*.45,0.,1.),fo=clamp(smoothstep(.18,.62,h+(D.z-.5)*.35+(B.z-.5)*.2+lg*.36+ft*.13+(vL>1.5?.10:0.))*br,0.,1.)*(vL<.5?.5:1.);
 vec3 r=vec3(-uB.w,0.,uB.z),V=normalize(uCam-vPos),N=normalize(vN);if(dot(N,V)<0.)N=-N;
 vec3 n=normalize(N-r*(A.x*1.0+B.x*2.8+D.x*5.2*br)*.17+vec3(0.,1.,0.)*(A.y*.5+B.y*.9+D.y*1.2*br)*.32);
 vec3 al0=mix(mix(vec3(.0205,.0008,.0010),vec3(.0075,.0004,.0006),th),vec3(.064,.0076,.0066),fo*fo*.9)*clamp(.66+h*1.15+(D.z-.5)*1.5*br+(B.z-.5)*.5*br,.16,1.5);
 float wr=clamp(dot(n,uL)*.62+.38,0.,1.),F=.03+.20*pow(1.-clamp(dot(n,V),0.,1.),4.);
 vec3 col=al0*(bSun()*wr+wAmb(n.y)*1.05)*(1.-.45*uNt);col+=al0*vec3(1.,.14,.09)*uNt*(.042+.008*ft+.014*lg);
 vec3 q=reflect(-V,n);float gl=pow(max(dot(normalize(V+uL),n),0.),90.);col+=(bSun()*gl*.30+mix(uHor*uHor,uZen*uZen,clamp(q.y,0.,1.))*F*.38)*vec3(1.,.34,.30)*(1.-fo*.7);o=vec4(fog(sqrt(col),vPos),al);}`;
  const PV = `uniform vec4 uA;uniform vec4 uB;out vec3 vPos;out vec2 vQ;void main(){int i=gl_VertexID/3,k=gl_VertexID%3;float a=(float(i)+(k==2?1.:0.))/28.*6.2831853,r=k==0?0.:uA.w*1.1;vQ=vec2(cos(a),sin(a))*r;vPos=vec3(uA.x+vQ.x,uA.y,uA.z+vQ.y);gl_Position=uVP*vec4(vPos,1.);}`;
  const PF = `in vec3 vPos;in vec2 vQ;out vec4 o;uniform vec4 uA;uniform vec4 uB;uniform float uNt;
${WT ? WT.LIGHT : ''}
${ND}
${SU}
void main(){vec2 p=vPos.xz-uB.yz;float r=length(p),R=length(vQ)/uA.w;vec3 a=nd(p*1.15+vec2(uTime*.21,-uTime*.17)),b=nd(p/max(r,.25)*2.7+vec2(r*2.1-uTime*1.25,r*1.5+a.z)),w=nd(p*2.7+vec2(-uTime*.55,uTime*.4)+a.z);
 vec2 g=p/max(r,.1)*cos(r*6.-uTime*6.5+3.*a.z)*exp(-r*.42)*.42+(a.xy*.15+w.xy*.17)*(.5+1.3*exp(-r*.5));R+=(a.z-.5)*.13+(w.z-.5)*.05;   // 岸線用平滑的地形高度收，不讓地面三角面切出鋸齒

 float ring=1.-smoothstep(.5,2.6,r+(a.z-.5)*1.5),lace=smoothstep(.84,.98,1.-abs(w.z*2.-1.))*smoothstep(.42,.70,b.z)*exp(-r*.28),edge=smoothstep(.84,.93,R)*smoothstep(.40,.7,w.z),fo=clamp(ring*smoothstep(.34,.72,b.z*.55+w.z*.45+ring*.22)+lace*.6+edge*.35,0.,1.);
 vec3 N=normalize(vec3(g.x,1.,g.y)),V=normalize(uCam-vPos);float F=.03+.62*pow(1.-max(dot(N,V),0.),4.);
 vec3 al=mix(mix(vec3(.0100,.0004,.0006),vec3(.022,.0009,.0010),ring),vec3(.066,.0078,.0068),fo*.85)*(.55+.9*w.z),c=al*(bSun()*(max(dot(N,uL),0.)*.75+.12)+wAmb(1.)*1.05)+al*vec3(1.,.16,.10)*uNt*.10;vec3 q=reflect(-V,N);c+=mix(uHor*uHor,uZen*uZen,clamp(q.y,0.,1.))*F*vec3(.60,.17,.15)*(1.-fo*.7);
 c+=bSun()*pow(max(dot(normalize(V+uL),N),0.),260.)*vec3(.42,.17,.14)*(1.-fo);o=vec4(fog(sqrt(c),vPos),(1.-smoothstep(.93,.99,R))*smoothstep(.05,.16,vPos.y-hgt(vPos.xz)+(w.z-.5)*.05));}`;
  const MV = `uniform vec4 uA;uniform vec4 uB;uniform vec4 uM;uniform float uDr;uniform float uDk;out vec3 vPos;out vec2 vQ;out vec3 vK;
void main(){const vec2 Q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));vQ=Q[gl_VertexID];float i=float(gl_InstanceID);vec2 h=hash22(vec2(i*1.7+uM.w,i*.37+3.)),h2=hash22(vec2(i*2.9,uM.w+7.));bool sp=i>=uB.x;float k=fract(uTime*(sp?.15:.085)*(.7+.6*h2.x)+h.x);
 vec2 d=uB.zw,r=vec2(-d.y,d.x);vec3 c;float sz;
 if(i>=uDr){float T=.62+.5*h2.x,q=uTime/T+h.x*7.,n=floor(q);k=(q-n)*T;h=hash22(vec2(i*1.3+n*.71,uM.w+n*.13));bool up=i>=uDr+uDk;vec3 o0=up?vec3(uA.x,uA.y+uB.y*.40,uA.z)-vec3(d.x,0.,d.y)*uB.y*.044:vec3(uA.x,uA.y,uA.z)-vec3(d.x,0.,d.y)*.2;float s=h.x*2.-1.;   // 濺起來的水珠：潭面與岩坎，各走一條拋物線
  c=o0+vec3(r.x,0.,r.y)*s*uA.w*1.25+(vec3(r.x,0.,r.y)*s*1.5+vec3(d.x,0.,d.y)*(.4+1.5*h.y))*k;c.y+=(2.2+2.6*h2.y)*k-4.9*k*k+.05;sz=.018+.050*h.y*h2.y;vec3 tc=normalize(uCam-c),rt=normalize(cross(vec3(0,1,0),tc));vPos=c+(rt*vQ.x*.75+cross(tc,rt)*vQ.y*1.5)*sz;vK=vec3(-1.,h);gl_Position=uVP*vec4(vPos,1.);return;}
 if(!sp){c=vec3(uA.x,uA.y,uA.z)+vec3(r.x,0.,r.y)*(h.y*2.-1.)*uA.w*1.6+vec3(d.x,0.,d.y)*((h2.y-.3)*uA.w+k*uM.y*.8);c.y+=.3*uM.x+k*k*uM.y*(.4+h2.x)*.6;sz=uM.x*(.6+1.1*k)*(.7+.6*h2.y);c.xz+=uWind.xy*uWind.z*k*uM.y*.6;}
 else{c=vec3(uA.x,uA.y+uB.y*(h.y<.5?.38+.06*h2.y:h2.y),uA.z)-vec3(d.x,0.,d.y)*1.0+vec3(r.x,0.,r.y)*(h2.x*2.-1.)*uA.w*.7+vec3(d.x,0.,d.y)*k*1.4;c.y-=k*1.2;sz=uM.x*(.5+.8*k);c.xz+=uWind.xy*uWind.z*k*1.2;}
 vec3 tc=normalize(uCam-c),rt=normalize(cross(vec3(0,1,0),tc)),up=cross(tc,rt);vPos=c+(rt*vQ.x*1.15+up*vQ.y)*sz;vK=vec3(sin(3.1416*k)*(1.-.4*k)*uM.z,h);gl_Position=uVP*vec4(vPos,1.);}`;
  const MF = `in vec3 vPos;in vec2 vQ;in vec3 vK;out vec4 o;uniform sampler2D uSceneD;uniform float uNt;
${WT ? WT.LIGHT : ''}
float lz(float d){float z=d*2.-1.;return 2.*.08*5000./(5000.08-z*4999.92);}
void main(){float r=dot(vQ,vQ);if(r>1.)discard;if(vK.x<0.){vec3 c=vec3(.050,.0024,.0022)*(wSun()*(.45+.4*vQ.y)+wAmb(.4)+vec3(uNt*.12))+wSun()*vec3(.05,.02,.018)*step(length(vQ-vec2(-.25,.35)),.28);o=vec4(fog(sqrt(c),vPos),1.-smoothstep(.55,1.,r));return;}float z=lz(gl_FragCoord.z),d=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)-z;if(d<=0.)discard;
 float n=vnoise(vQ*1.7+vK.yz*20.+vec2(0.,-uTime*.16))*.6+vnoise(vQ*4.1+vK.zy*20.-vec2(0.,uTime*.3))*.4,a=(1.-r)*(1.-r)*clamp((n-.3)*2.2+.3,0.,1.)*vK.x*clamp(d/1.6,0.,1.)*clamp((z-.6)/3.,0.,1.);if(a<.004)discard;
 vec3 c=vec3(.080,.0125,.0115)*(wSun()*.45+wAmb(.6)*1.0)+vec3(.012,.0012,.001)*uNt;o=vec4(fog(sqrt(c),vPos),a);}`;
  let pC = null, pP = null, pM = null, vao = null, nI = 0; const GX = 12, GY = 34;
  const near = f => hyp(S.cam.pos[0] - f.lip[0], S.cam.pos[2] - f.lip[2]), vis = f => XX.sphereVisible(f.pool[0], f.pool[1] + f.H / 2, f.pool[2], f.H * .62 + 4), night = p => { const a = XX.atmo && XX.atmo.lamp != null ? XX.atmo.lamp : 0; gl.uniform1f(p.u('uNt'), a * a * (3 - 2 * a)); };
  function drawFalls() {
    if (!pC || !WO.low) return; let on = false; for (const f of FL) { const D = near(f); if (D > 420 || !vis(f)) continue;
      if (!on) { on = true; gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
      if (D < 170) { gl.useProgram(pP); setCommon(pP); night(pP); gl.bindVertexArray(emptyVAO); gl.uniform4f(pP.u('uA'), ...f.pool); gl.uniform4f(pP.u('uB'), f.sd, f.foot[0], f.foot[2], 0); gl.drawArrays(gl.TRIANGLES, 0, 84); stats.draws++; }
      gl.depthMask(true);                                               // 水身要寫深度：背後是天空時，後面幾道霧與雲的後製才不會把它洗成看得穿的粉紅布
      gl.useProgram(pC); setCommon(pC); night(pC); gl.bindVertexArray(vao); gl.uniform4f(pC.u('uA'), f.lip[0], f.lip[1], f.lip[2], f.W); gl.uniform4f(pC.u('uB'), f.H, f.reach, f.dir[0], f.dir[1]); gl.uniform1f(pC.u('uSd'), f.sd); gl.drawElementsInstanced(gl.TRIANGLES, nI, gl.UNSIGNED_SHORT, 0, D > 200 ? 2 : 3); gl.depthMask(false); stats.draws++; }
    if (on) { gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); }
  }
  function mist() {
    if (!pM || !WO.low) return; let on = false; for (const f of FL) { const D = near(f); if (D > 210 || !vis(f)) continue; if (!on) { on = true; gl.useProgram(pM); setCommon(pM); night(pM); gl.bindVertexArray(emptyVAO); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); }
      const lo = GQ.l('water') >= 2 || GQ.q('water') === 'low', a = lo ? 5 : 9, e = lo ? 3 : 6; gl.uniform4f(pM.u('uA'), f.foot[0], f.foot[1], f.foot[2], f.W * .7); gl.uniform4f(pM.u('uB'), a, f.H, f.dir[0], f.dir[1]); gl.uniform4f(pM.u('uM'), 2.4, 5, .26, f.sd); const n = D > 70 ? 0 : lo ? 9 : 22; gl.uniform1f(pM.u('uDr'), a + e); gl.uniform1f(pM.u('uDk'), n); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, a + e + n * 2); stats.draws++; }
    if (on) { gl.disable(gl.BLEND); gl.bindVertexArray(null); }
  }
  drawFalls.label = 'demon:falls'; mist.label = 'demon:mist';
  // 水聲：低沉的轟聲，離最近的瀑 55 公尺內漸強
  let src = null, gn = null, nz = null; const quiet = () => { if (src) { const s = src, t = AC.currentTime; src = null; gn.gain.setTargetAtTime(0, t, .3); s.stop(t + 1.5); } };
  function roar() {
    const p = S.player; if (!p) return; let q = 1e9; for (const f of FL) q = Math.min(q, hyp(p.x - f.foot[0], p.z - f.foot[2], (p.y - f.foot[1]) * .7)); const v = S.sfx && XX.state === 'play' && q < 55 ? (1 - q / 55) ** 1.6 : 0; if (!v) { quiet(); return; }
    try { if (!src) { AC = AC || new AudioContext(); if (!nz) { nz = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate); const c = nz.getChannelData(0), m = c.length, e = 4000; let a = 0, b = 0; for (let i = 0; i < m; i++) { const w = Math.random() * 2 - 1; a += (w - a) * .045; b += (w - b) * .30; c[i] = a * 2.6 + b * .35; } for (let i = 0; i < e; i++) c[i] = c[i] * i / e + c[m - e + i] * (1 - i / e); } src = AC.createBufferSource(); src.buffer = nz; src.loop = true; src.loopEnd = 3 - 4000 / AC.sampleRate; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; gn = AC.createGain(); gn.gain.value = 0; src.connect(f); f.connect(gn); gn.connect(AC.destination); src.start(); } gn.gain.setTargetAtTime(v * .085, AC.currentTime, .4); } catch (e) { /* 沒有聲音裝置 */ }   // eslint-disable-line no-global-assign
  }
  roar.label = 'demon:roar';
  XX.onReady(() => { try { pC = program(VS, FS, 'mzFall'); pP = program(PV, PF, 'mzPool'); pM = program(MV, MF, 'mzMist'); const v = [], ix = []; for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) v.push(i / GX, j / GY); for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const a = j * (GX + 1) + i; ix.push(a, a + GX + 1, a + 1, a + 1, a + GX + 1, a + GX + 2); }
    vao = gl.createVertexArray(); gl.bindVertexArray(vao); attr(0, buf(new Float32Array(v)), 2); buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); nI = ix.length; XX.drawFx.push(drawFalls); XX.drawFxLate.unshift(mist); XX.tick.push(roar); } catch (e) { XX.logErr('demon:falls', e); pC = pP = pM = null; } }, 'demon:falls');
})();
