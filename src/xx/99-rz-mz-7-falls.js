// 99-rz-mz-7-falls.js — 兩道暗紅瀑的水：撕碎的水簾、潭、水霧、水聲。
//   · 水簾、潭、水霧各一支小著色器（高低畫質同一支）；岩與石槽在 99-rz-mz-4-sky.js。暗紅是礦水的顏色，水沫帶灰，不是一條紅布。
(() => {
  'use strict';
  const XX = window.XX, Z = XX && XX.mz, K = XX && XX.qzKit, WT = XX && XX.water; if (!Z || !Z.wall) return;
  const L = Z.L, hyp = Math.hypot;
  // 槽口 z = −back + 4，槽底高 H；岩坎高 H × .40
  const FL = L.falls.map((F, i) => {
    const H = F.top - F.h, lz = -F.back + 4.0, yL = H + .12, W = i ? 2.5 : 3.0;
    const w = (z, y) => { const p = Z.W(F.d - z, F.s); return [p[0], F.h + Z.OY + y, p[1]]; }, lip = w(lz + .1, yL), foot = w(lz + 2.6, 0), a = Z.W(F.d, F.s), e = Z.W(F.d - 1, F.s);
    Z.lamp(F.d, F.s, F.h, 0, 1.6, lz + 4.2, { R: 7, k: .16, h: 0, c: [1, .16, .08] });
    return { lip, foot, dir: [e[0] - a[0], e[1] - a[1]], W, H: yL, pool: [a[0], F.h + Z.OY + .02, a[1], F.r + .5], sd: i * 3.7 + 1.3, reach: 2.5 };
  });
  if (!WT || !WT.LIGHT) return;
  // ---- 水簾：三層；兩段落差，中間在岩坎上撞碎散寬；紋理隨水塊落下 ----
  const VS = `layout(location=0) in vec2 aUV;uniform vec4 uA;uniform vec4 uB;uniform float uSd;out vec3 vPos;out vec3 vU;out vec3 vN;flat out float vL;
void main(){float L=float(gl_InstanceID),v=aUV.y,x=aUV.x*2.-1.,k=.56,a=min(v/k,1.),c=max((v-k)/(1.-k),0.);
 float y=uB.x*(v<k?.60*a*(.35+.65*a):.60+.40*c*(.55+.45*c)),t=1.3*sqrt(a+.0001)+c*1.05;
 float f=uB.y*(.02+.34*sqrt(a+.0001)+.18*smoothstep(.0,.16,c)+.46*sqrt(c+.0001)),w=uA.w*.5*(L<.5?1.06:L<1.5?.82:1.02)*(1.+.14*a+.40*smoothstep(0.,.25,c)+.30*c);
 float e=uTime-t,s=x*w+(sin(e*1.7+x*2.3+uSd)+.6*sin(e*3.1-x*3.7+L*2.))*.05*(a+c)*uA.w*.5;f+=(L-1.)*(.05+.30*(a+c))+.25*(1.-x*x)*(.2*a+c);
 vec2 d=uB.zw,r=vec2(-d.y,d.x);vPos=vec3(uA.x+d.x*f+r.x*s,uA.y-y,uA.z+d.y*f+r.y*s);vU=vec3(s,t,x);vL=L;vN=normalize(vec3(d.x,.12,d.y)+vec3(r.x,0.,r.y)*x*.7);gl_Position=uVP*vec4(vPos,1.);}`;
  const FS = `in vec3 vPos;in vec3 vU;in vec3 vN;flat in float vL;out vec4 o;uniform vec4 uA;uniform vec4 uB;uniform float uSd;uniform float uNt;
${WT ? WT.LIGHT : ''}
void main(){float t=vU.y,v=clamp((uA.y-vPos.y)/uB.x,0.,1.),x=vU.z,e=uTime-t,m=vU.x*1.5+uSd*3.7+vL*5.3,br=smoothstep(.02,.30,v),lg=smoothstep(.57,.62,v)*(1.-smoothstep(.62,.84,v));
 float A=vnoise(vec2(m*.9,e*1.9+vL*9.))-.5,B=vnoise(vec2(m*3.1+.4,(e+t*.10)*5.2+vL*4.))-.5,D=vnoise(vec2(m*9.,(e+t*.2)*7.5))-.5,Q=vnoise(vec2(m*.25,e*2.6+vL*3.))-.5;
 float xx=x+(A*.55+Q*.5)*br,sg=.15+.26*sqrt(v)+.10*lg;vec3 cx=vec3(-.52,.04,.58)+.12*sin(vec3(1.,2.3,3.7)*uSd*2.1+1.),q=(xx-cx)/sg;q=exp(-q*q)*vec3(.82,1.,.7);float P=min(q.x+q.y+q.z,1.2);
 float ax=abs(x),n=A*.7+B*.75*br+D*.38*br,lim=(vL<1.5?mix(.80,1.,v):1.)-A*.35*br;
 float dn=vL<.5?.12+.18*br+.40*P+n*.8:vL<1.5?P*.86-.02+n*.8+Q*.4*br+.10*(1.-br)+lg*.25:-.22+.40*P+Q*1.8*br+n*.8+lg*.30;
 float al=smoothstep(.02,.72,dn)*(vL<.5?.70:vL<1.5?.96:.62)*(1.-smoothstep(lim-.30,lim,ax))*(1.-.45*smoothstep(.90,1.,v))*smoothstep(0.,.012,v+.003);if(al<.015)discard;
 float th=clamp(dn+.15,0.,1.),fo=clamp(.10+.85*smoothstep(.10,.55,n+.30*br)*br+lg*.40+.25*smoothstep(.78,1.,v),0.,1.);vec3 V=normalize(uCam-vPos),N=normalize(vN);if(dot(N,V)<0.)N=-N;
 vec3 al0=mix(vec3(.040,.0048,.0062)*(.55+.6*th),vec3(.125,.086,.088),fo*fo*.62);float wr=clamp(dot(N,uL)*.62+.38,0.,1.);
 vec3 col=al0*(wSun()*(wr*.9)+wAmb(N.y)*(.7+.5*fo)*1.15);col+=al0*vec3(1.,.30,.22)*uNt*(.03+.13*smoothstep(.55,1.,v)+.10*smoothstep(.12,.0,v));
 col+=wSun()*pow(max(dot(normalize(V+uL),normalize(N+vec3(B*.8,B*.6,0.))),0.),40.)*.16*(1.-fo);o=vec4(fog(sqrt(col),vPos),al);}`;
  const PV = `uniform vec4 uA;uniform vec4 uB;out vec3 vPos;out vec2 vQ;void main(){int i=gl_VertexID/3,k=gl_VertexID%3;float a=(float(i)+(k==2?1.:0.))/28.*6.2831853,r=k==0?0.:uA.w*(1.+.07*sin(a*3.+uB.x)+.05*sin(a*7.));vQ=vec2(cos(a),sin(a))*r;vPos=vec3(uA.x+vQ.x,uA.y,uA.z+vQ.y);gl_Position=uVP*vec4(vPos,1.);}`;
  const PF = `in vec3 vPos;in vec2 vQ;out vec4 o;uniform vec4 uA;uniform vec4 uB;uniform float uNt;
${WT ? WT.LIGHT : ''}
void main(){vec2 p=vPos.xz-uB.yz;float r=length(p),R=length(vQ)/uA.w;vec2 g=p/max(r,.1)*cos(r*7.-uTime*6.+2.*vnoise(p*1.3))*exp(-r*.55)*.35;g+=vec2(vnoise(vPos.xz*2.3+uTime*.5)-.5,vnoise(vPos.zx*2.3-uTime*.4)-.5)*.35;
 vec3 N=normalize(vec3(g.x,1.,g.y)),V=normalize(uCam-vPos);float F=.03+.75*pow(1.-max(dot(N,V),0.),4.),fo=smoothstep(1.7,.2,r+1.2*(vnoise(p*3.+uTime*1.3)-.5))+.30*smoothstep(.55,.9,vnoise(p/max(r,.2)*2.4+vec2(r*1.7-uTime*.8,r*1.1)))*exp(-r*.35);
 vec3 al=mix(vec3(.034,.0035,.005),vec3(.13,.088,.090),clamp(fo,0.,1.)*.75),c=al*(wSun()*max(uL.y,0.)*.8+wAmb(1.)*1.1)+al*vec3(1.,.3,.2)*uNt*.42;vec3 q=reflect(-V,N);c+=mix(uHor*uHor,uZen*uZen,clamp(q.y,0.,1.))*F*vec3(.62,.50,.52);
 c+=wSun()*pow(max(dot(normalize(V+uL),N),0.),160.)*.8;o=vec4(fog(sqrt(c),vPos),1.-smoothstep(.93,1.,R));}`;
  const MV = `uniform vec4 uA;uniform vec4 uB;uniform vec4 uM;out vec3 vPos;out vec2 vQ;out vec3 vK;
void main(){const vec2 Q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));vQ=Q[gl_VertexID];float i=float(gl_InstanceID);vec2 h=hash22(vec2(i*1.7+uM.w,i*.37+3.)),h2=hash22(vec2(i*2.9,uM.w+7.));bool sp=i>=uB.x;float k=fract(uTime*(sp?.15:.085)*(.7+.6*h2.x)+h.x);
 vec2 d=uB.zw,r=vec2(-d.y,d.x);vec3 c;float sz;if(!sp){c=vec3(uA.x,uA.y,uA.z)+vec3(r.x,0.,r.y)*(h.y*2.-1.)*uA.w*1.6+vec3(d.x,0.,d.y)*((h2.y-.3)*uA.w+k*uM.y*.8);c.y+=.3*uM.x+k*k*uM.y*(.4+h2.x)*.6;sz=uM.x*(.6+1.1*k)*(.7+.6*h2.y);c.xz+=uWind.xy*uWind.z*k*uM.y*.6;}
 else{c=vec3(uA.x,uA.y+uB.y*(h.y<.5?.38+.06*h2.y:h2.y),uA.z)-vec3(d.x,0.,d.y)*1.0+vec3(r.x,0.,r.y)*(h2.x*2.-1.)*uA.w*.7+vec3(d.x,0.,d.y)*k*1.4;c.y-=k*1.2;sz=uM.x*(.5+.8*k);c.xz+=uWind.xy*uWind.z*k*1.2;}
 vec3 tc=normalize(uCam-c),rt=normalize(cross(vec3(0,1,0),tc)),up=cross(tc,rt);vPos=c+(rt*vQ.x*1.15+up*vQ.y)*sz;vK=vec3(sin(3.1416*k)*(1.-.4*k)*uM.z,h);gl_Position=uVP*vec4(vPos,1.);}`;
  const MF = `in vec3 vPos;in vec2 vQ;in vec3 vK;out vec4 o;uniform sampler2D uSceneD;uniform float uNt;
${WT ? WT.LIGHT : ''}
float lz(float d){float z=d*2.-1.;return 2.*.08*5000./(5000.08-z*4999.92);}
void main(){float r=dot(vQ,vQ);if(r>1.)discard;float z=lz(gl_FragCoord.z),d=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)-z;if(d<=0.)discard;
 float n=vnoise(vQ*1.7+vK.yz*20.+vec2(0.,-uTime*.16))*.6+vnoise(vQ*4.1+vK.zy*20.-vec2(0.,uTime*.3))*.4,a=(1.-r)*(1.-r)*clamp((n-.3)*2.2+.3,0.,1.)*vK.x*clamp(d/1.6,0.,1.)*clamp((z-.6)/3.,0.,1.);if(a<.004)discard;
 vec3 c=vec3(.27,.20,.20)*(wSun()*.45+wAmb(.6)*1.0)+vec3(.075,.012,.008)*uNt;o=vec4(fog(sqrt(c),vPos),a);}`;
  let pC = null, pP = null, pM = null, vao = null, nI = 0; const GX = 12, GY = 34;
  const near = f => hyp(S.cam.pos[0] - f.lip[0], S.cam.pos[2] - f.lip[2]), vis = f => XX.sphereVisible(f.pool[0], f.pool[1] + f.H / 2, f.pool[2], f.H * .62 + 4), night = p => { const a = XX.atmo && XX.atmo.lamp != null ? XX.atmo.lamp : 0; gl.uniform1f(p.u('uNt'), a * a * (3 - 2 * a)); };
  function drawFalls() {
    if (!pC || !WO.low) return; let on = false; for (const f of FL) { const D = near(f); if (D > 420 || !vis(f)) continue;
      if (!on) { on = true; gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
      if (D < 170) { gl.useProgram(pP); setCommon(pP); night(pP); gl.bindVertexArray(emptyVAO); gl.uniform4f(pP.u('uA'), ...f.pool); gl.uniform4f(pP.u('uB'), f.sd, f.foot[0], f.foot[2], 0); gl.drawArrays(gl.TRIANGLES, 0, 84); stats.draws++; }
      gl.useProgram(pC); setCommon(pC); night(pC); gl.bindVertexArray(vao); gl.uniform4f(pC.u('uA'), f.lip[0], f.lip[1], f.lip[2], f.W); gl.uniform4f(pC.u('uB'), f.H, f.reach, f.dir[0], f.dir[1]); gl.uniform1f(pC.u('uSd'), f.sd); gl.drawElementsInstanced(gl.TRIANGLES, nI, gl.UNSIGNED_SHORT, 0, D > 200 ? 2 : 3); stats.draws++; }
    if (on) { gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); }
  }
  function mist() {
    if (!pM || !WO.low) return; let on = false; for (const f of FL) { const D = near(f); if (D > 210 || !vis(f)) continue; if (!on) { on = true; gl.useProgram(pM); setCommon(pM); night(pM); gl.bindVertexArray(emptyVAO); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); }
      const lo = AQ.lvl >= 2 || qName === 'low', a = lo ? 5 : 9, e = lo ? 3 : 6; gl.uniform4f(pM.u('uA'), f.foot[0], f.foot[1], f.foot[2], f.W * .7); gl.uniform4f(pM.u('uB'), a, f.H, f.dir[0], f.dir[1]); gl.uniform4f(pM.u('uM'), 2.6, 5.5, .34, f.sd); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, a + e); stats.draws++; }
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
