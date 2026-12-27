// 97-a-duelring-2-gl.js — 比試卷幕（二）：網格與著色器。一個網格：絹畫、六根軸、六個捲、地上的影；畫兩次（實體一次、影子一次），中畫質以上再進近處的影子圖。
// 沒有比試時什麼都不做。說明：docs/modules/duelring.md
if (!window.XX || !XX.game || !XX.duelRing) return;
const DR = XX.duelRing, N = 6, SEG = 30, ROW = 9, SM = 96, { sin, cos, PI } = Math;
const G = DR._g = { N, SM, n: N, prog: 0, rise: 0, dis: 0, ink: 0, win: 0, wind: 1, ang: 0, H: 5, uU: 1, fade: 1, gy: new Float32Array(SM * 2), sl: new Float32Array(SM), tc: new Float32Array(16), draws: 0, tris: 0 };

const VS = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aQ;layout(location=2) in vec4 aN;
uniform vec4 uO;uniform vec4 uK;uniform vec4 uG[48];uniform vec4 uS[24];uniform vec4 uTc[4];uniform vec4 uM;   // uO: 圓心 x、z、半徑、起始角 · uK: 段數、展開、升起、看到畫的幾分之幾 · uG: 每 1/96 圈的下緣與上緣 · uTc: 碰到的地方（圈、高、過了幾秒、幅）· uM: 風、時間、弧長 m、–
vec2 gAt(float t){t=fract(t)*96.;int i=int(t);float f=t-float(i);vec4 a=uG[i>>1];vec4 b=uG[((i+1)%96)>>1];vec2 p=(i&1)==0?a.xy:a.zw,q=((i+1)&1)==0?b.xy:b.zw;return mix(p,q,f);}
float slp(float t){t=fract(t)*96.;int i=int(t);vec4 a=uS[i>>2];return a[i&3];}
float dsp(float t,float s,float v){float e=pow(max(sin(3.14159*s),0.),.7),w=t*uM.z,T=uM.y;
 float d=e*uM.x*(.085*sin(w*1.05+T*1.15+v*1.3)+.050*sin(w*2.3-T*1.9+v*2.0)+.022*sin(w*4.7+T*2.9-v*1.6));
 for(int i=0;i<4;i++){vec4 c=uTc[i];if(c.w==0.)continue;float dx=(fract(t-c.x+.5)-.5)*uM.z,dy=v*uM.w-c.y,r=sqrt(dx*dx+dy*dy);d+=c.w*exp(-r*.5-c.z*1.7)*cos(r*2.8-c.z*9.)*min(1.,c.z*9.)*(.35+.65*e);}
 return d;}
`;
const VMAIN = `out vec4 vW;out vec4 vT;out vec4 vX;out vec3 vN;
void main(){float N=uK.x,pr=uK.y;int kd=int(aQ.y+.5);vec3 p,n;float t,ay=0.;vT=vec4(0.);
 if(kd==0){float s=min(aP.x,pr),v=aP.y;t=(aQ.x+s)/N;float d=dsp(t,s,v),e=.012,dt=dsp(t+e/N,s+e,v)-d,dv=dsp(t,s,v+.03)-d;vec2 g=gAt(t);float hh=g.y-g.x;
  float a=uO.w+t*6.2831853,R=uO.z+d;vec3 o=vec3(sin(a),0.,cos(a)),tg=vec3(cos(a),0.,-sin(a));p=vec3(uO.x,0.,uO.y)+o*R;p.y=mix(g.x,g.y-.10*sin(3.14159*s)*pr,v);
  n=normalize(o-tg*(dt/(e/N*uM.z))-vec3(0.,1.,0.)*(dv/(.03*hh)));vT=vec4(t,v*hh,hh,s);ay=p.y-g.x;p.y-=(1.-uK.z)*(hh+1.);}
 else if(kd==3){t=aP.x;float a=uO.w+t*6.2831853,q=aP.y;vec2 g=gAt(t);p=vec3(uO.x,0.,uO.y)+vec3(sin(a),0.,cos(a))*(uO.z+q);p.y=g.x+.12+slp(t)*q;n=vec3(0.,1.,0.);float s=fract(t*N);vT=vec4(t,q,s,0.);ay=1.-smoothstep(pr-.02,pr+.04,s)*.85;}
 else{float r=1.;t=aQ.x/N;if(kd==2){t=(aQ.x+max(pr,.018)-.020*pr)/N;r=mix(1.,.40,pr);}vec2 g=gAt(t);float a=uO.w+t*6.2831853,sp=kd==2?pr*uM.z/N/.2:0.;vec3 o=vec3(sin(a),0.,cos(a)),tg=vec3(cos(a),0.,-sin(a));
  vec2 c=vec2(cos(sp),sin(sp));vec2 l=mat2(c.x,c.y,-c.y,c.x)*aP.xz*r,m=mat2(c.x,c.y,-c.y,c.x)*aN.xz;p=vec3(uO.x,0.,uO.y)+o*(uO.z+l.y)+tg*l.x;p.y=mix(g.x-.05,g.y,aP.y)+aP.w;n=normalize(o*m.y+tg*m.x+vec3(0.,aN.y,0.));ay=p.y-g.x;vT=vec4(aQ.w,ay,t,0.);p.y-=(1.-uK.z)*(g.y-g.x+1.);}
 vW=vec4(p,ay);vN=n;vX=vec4(float(kd),aQ.z,uO.w+t*6.2831853,g_(p));xlFar(p,n);gl_Position=uVP*vec4(p,1.);}`.replace('g_(p)', '0.');

// 絹畫。看得到的是哪一面就用哪一面的方向讀畫：裡外都不會左右顛倒。鏡頭與主角之間的那一片（從外面看進來的）用墨暈化開，只留貼地一線。
const FS = () => `${XL.FS}
in vec4 vW;in vec4 vT;in vec4 vX;in vec3 vN;out vec4 o;
uniform vec4 uO;uniform vec4 uK;uniform sampler2D uInk;uniform sampler2D uCol;uniform vec4 uSl[2];uniform vec3 uPap;uniform vec3 uInkC;uniform vec3 uBro;uniform vec3 uGold;uniform vec4 uGlow;uniform vec4 uF;uniform vec4 uM;uniform float uWin;   // uWin: 勝：一道金光由正中往兩邊跑 · uF: 化開、消散、墨、軸頭 · uGlow: 燈色、強
float bz(vec2 p,out float g){float w=max(fwidth(p.x),fwidth(p.y)),k=1.-smoothstep(.10,.42,w);vec2 q=p;q.x+=.5*mod(floor(q.y),2.);vec2 c=fract(q)-.5;float r=length(c),a=atan(c.y,c.x);
 float pt=smoothstep(w+.03,0.,r-(.20+.09*cos(4.*a)))*smoothstep(-.02,.03,abs(r-.10)-.018+.02),dm=1.-smoothstep(.02,.05+w,abs(abs(c.x)+abs(c.y)-.46)),sc=1.-smoothstep(.015,.04+w,abs(abs(fract(q.x*2.)-.5)+abs(fract(q.y*2.)-.5)-.5));
 g=mix(.26,clamp(pt+dm*.75,0.,1.),k);return mix(.9,.80+.24*sc,k);}
void main(){vec3 W=vW.xyz;int kd=int(vX.x+.5);float a=vX.z;vec2 od=vec2(sin(a),cos(a)),tc=uCam.xz-W.xz;float dh=length(tc),ex=dot(od,tc)/max(dh,.01),d3=distance(W,uCam);
 float nz=vnoise(vec2(a*uO.z*1.15,W.y*1.05))*.62+vnoise(vec2(a*uO.z*4.3+9.,W.y*3.9))*.27+vnoise(vec2(a*uO.z*15.,W.y*14.))*.11,k=0.;
 k=smoothstep(.0,.26,ex)*uF.x;k=max(k,(1.-smoothstep(.9,1.9,d3))*step(.001,uF.x));k*=smoothstep(.05,.42,vW.w-nz*.22);k=max(k,uF.y);
 float th=nz*.72+.14,ed=k<.001?1.:th-k;if(ed<0.)discard;float rim=k<.001?0.:(1.-smoothstep(0.,.055,ed))*(1.-uF.y*.5);
 vec3 n=normalize(vN),E=uCam-W;float fc=dot(n,E)<0.?-1.:1.,ao=1.,glow=0.,ink=0.;vec3 al,tr=vec3(0.),spc=vec3(0.);
 if(kd==0){n*=fc;float hh=vT.z,y=vT.y,ty=hh-y,sd=ex>0.?1.:-1.,arc=vT.x*uM.z;
  float b0=.40,b1=.34,pv=(y-b0-.05)/(hh-b0-b1-.10);
  if(y<b0||ty<b1){float g,w=bz(vec2(arc,y)/.21,g);al=uBro*w*(.93+.14*nz);float edg=min(y<b0?min(y,b0-y):min(ty,b1-ty),1.);g=max(g*.9,1.-smoothstep(.012,.020+fwidth(y),abs(edg-.032)));al=mix(al,uGold*(.82+.3*vnoise(vec2(arc*90.,y*30.))),g*.58);tr=al*.16;ao=.92;spc=uGold*g*.10;}
  else{float u=.42+sd*(fract(vT.x)-.5)*uK.w,v=1.-clamp(pv,0.,1.);vec2 uv=vec2(u,v);
   float gr=vnoise(vec2(arc*46.,y*5.))*.5+vnoise(vec2(arc*6.,y*52.))*.5,cl=vnoise(vec2(arc*.55,y*.7));al=uPap*(.87+.035*gr+.075*cl)*mix(vec3(.94,.90,.82),vec3(1.),smoothstep(0.,.13,min(vT.w,1.-vT.w))*smoothstep(0.,.10,min(pv,1.-pv)));
   float fb=smoothstep(.80,.93,vnoise(vec2(arc*9.+y*7.,y*24.-arc*15.)));al*=1.-fb*.05;
   float ik=texture(uInk,uv,-.6).r;vec3 cw=texture(uCol,uv).rgb;float dark=step(dot(uPap,vec3(.33)),.4);
   ik=clamp(ik*(1.14+(gr-.5)*.5*(1.-ik)),0.,1.)*uF.z;ink=ik;cw=mix(vec3(1.),cw,uF.z);
   float sl=0.;for(int i=0;i<2;i++){vec4 q=uSl[i];sl+=step(q.x,u)*step(u,q.z)*step(q.y,v)*step(v,q.w);}
   al=dark>.5?mix(al,vec3(.93,.90,.78),1.-cw.b):al*cw;
   al=mix(al,sl>.5?vec3(.66,.15,.10):uInkC,sl>.5?ik*.92:ik*.96);
   float ln=min(y-b0,ty-b1);al=mix(al,uGold*.86,(1.-smoothstep(.014,.022+fwidth(y),abs(ln-.03)))*.75);
   tr=al*al*(.62-.30*ik)*vec3(1.02,.97,.86);glow=(1.-ik*.6)*mix(1.,.38,smoothstep(.0,.95,y/hh))*(.72+.28*cl);}
  ao*=mix(.62,1.,smoothstep(0.,.75,vW.w));ao*=.80+.20*smoothstep(0.,.05,vT.w)*smoothstep(1.,.95,vT.w);}
 else{int m=int(vX.y+.5);float y=vT.y;vec3 V=normalize(E);if(dot(n,V)<0.)n=-n;vec3 h=normalize(uL+V),r=reflect(-V,n);vec3 env=mix(uHor*.55,uZen,smoothstep(-.1,.7,r.y));float s2=pow(max(dot(n,h),0.),42.);
  if(m==0){float w=vnoise(vec2(vT.x*7.,y*1.4+vT.z*37.))*.6+vnoise(vec2(vT.x*26.,y*5.))*.4;al=vec3(.30,.175,.125)*(.70+.55*w);spc=(env*.10+uSunC*s2*.22);}
  else if(m==1){vec3 b=uF.w<.5?vec3(.84,.66,.34):vec3(.70,.62,.42);al=b*(.60+.2*nz);spc=b*(env*.62+uSunC*s2*.9);}
  else if(m==2){al=uF.w<.5?vec3(.66,.24,.16):vec3(.52,.70,.60);tr=al*.35;spc=env*.18+uSunC*pow(max(dot(n,h),0.),90.)*.6;}
  else{float g,w=bz(vec2(vT.x*1.1,y)/.21,g);al=uBro*w;al=mix(al,uGold*.9,g*.5);}
  ao=mix(.55,1.,smoothstep(0.,.5,vW.w));}
 if(uWin>0.&&kd==0){float q=abs(fract(vT.x+.5)-.5)*2.,wv=q-uWin*1.25,b=exp(-wv*wv*90.)+.35*smoothstep(.02,-.04,wv)*(1.-uWin);al=mix(al,uGold*1.15,b*.5*(1.-ink*.7));spc+=uGold*b*(.55+.5*nz)*(1.-ink*.8);}
 float sh=xlSh(W,n,true);vec3 c=xlLit(al,n,ao,sh,tr)+spc*mix(.35,1.,sh)*ao;c+=al*uGlow.rgb*(uGlow.w*(kd==0?mix(.16,1.,glow):.18));
 c=mix(c,uInkC*(.4+.6*dot(c,vec3(.33))),rim*.9);o=vec4(xlFog(c),1.);}`;
const SVS = VS + 'out vec3 vC;' + VMAIN.replace('out vec4 vW;out vec4 vT;out vec4 vX;out vec3 vN;', 'vec4 vW,vT,vX;vec3 vN;').replace('xlFar(p,n);gl_Position=uVP*vec4(p,1.);', 'vC=vec3(vT.y,ay*uK.y,vT.x);gl_Position=uVP*vec4(p,1.);');
const SFS = `in vec3 vC;out vec4 o;uniform vec4 uF;void main(){float q=vC.x,a=exp(-abs(q)*(q<0.?3.4:5.))*.62*vC.y*(1.-uF.y);a*=.86+.28*vnoise(vec2(vC.z*180.,q*4.));o=vec4(vec3(.045,.05,.06),clamp(a*uF.z,0.,.7));}`;
const MVS = VS + VMAIN.replace('out vec4 vW;out vec4 vT;out vec4 vX;out vec3 vN;', 'out vec2 vD;vec4 vW,vT,vX;vec3 vN;').replace('xlFar(p,n);', 'vD=vec2(vX.x,vW.w);'), MFS = `in vec2 vD;out vec4 o;void main(){ivec2 q=ivec2(gl_FragCoord.xy);if(vD.x<.5&&(((q.x+q.y)&1)==1||(q.y&3)==0))discard;o=vec4(1.);}`;
const VSF = VS + XL.VS + VMAIN;
(XX.warm = XX.warm || []).push(low => low ? [[VSF, FS(), true], [SVS, SFS, true]] : [[VSF, FS(), true], [SVS, SFS, true], [MVS, MFS, true]]);   // [boot] 晚一點才要

// ---- 網格 ----
let vao = null, nBody = 0, nShade = 0, P1 = null, P2 = null, P3 = null;
function mesh() {
  const V = [], I = [], push = (...a) => { V.push(...a); return V.length / 12 - 1; };
  for (let i = 0; i < N; i++) { const b = V.length / 12; for (let x = 0; x <= SEG; x++) for (let y = 0; y <= ROW; y++) push(x / SEG, y / ROW, 0, 0, i, 0, 0, 0, 0, 0, 1, 0); for (let x = 0; x < SEG; x++) for (let y = 0; y < ROW; y++) { const a = b + x * (ROW + 1) + y; I.push(a, a + 1, a + ROW + 1, a + 1, a + ROW + 2, a + ROW + 1); } }
  // 旋成：[半徑, 0 下 1 上, 再加的高, 材料]；材料 0 木 1 金 2 玉（或漆） 3 捲著的錦
  const lathe = (A, kind, i, S) => { for (let j = 0; j < A.length - 1; j++) { const p = A[j], q = A[j + 1], b = V.length / 12, h = (q[1] - p[1]) * 4.5 + q[2] - p[2], dr = q[0] - p[0], l = Math.hypot(h, dr) || 1, ny = -dr / l, nr = h / l; for (let s = 0; s <= S; s++) { const a = s / S * PI * 2; for (const e of [p, q]) push(sin(a) * e[0], e[1], cos(a) * e[0], e[2], i, kind, p[3], s / S, sin(a) * nr, ny, cos(a) * nr, 0); } for (let s = 0; s < S; s++) { const c = b + s * 2; I.push(c, c + 1, c + 2, c + 1, c + 3, c + 2); } } };
  const post = [[.17, 0, -.3, 1], [.185, 0, .05, 1], [.165, 0, .10, 1], [.12, 0, .15, 1], [.135, 0, .19, 1], [.085, 0, .24, 0], [.080, 1, .10, 1], [.12, 1, .13, 1], [.135, 1, .18, 1], [.09, 1, .23, 1], [.075, 1, .27, 2], [.112, 1, .33, 2], [.118, 1, .39, 2], [.09, 1, .46, 2], [.045, 1, .51, 1], [.03, 1, .56, 1], [0, 1, .62, 1]];
  const roll = [[.05, 0, .0, 1], [.062, 0, .09, 2], [.062, 0, .12, 3], [.185, 0, .121, 3], [.185, 1, -.06, 3], [.062, 1, -.059, 2], [.075, 1, .02, 2], [.05, 1, .06, 1], [0, 1, .07, 1]];
  for (let i = 0; i < N; i++) { lathe(post, 1, i, 10); lathe(roll, 2, i, 12); } nBody = I.length;
  const Q = [-1.5, -.6, -.2, 0, .2, .55, 1.1], b = V.length / 12; for (let x = 0; x <= SM; x++) for (const q of Q) push(x / SM, q, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0); for (let x = 0; x < SM; x++) for (let y = 0; y < Q.length - 1; y++) { const a = b + x * Q.length + y; I.push(a, a + 1, a + Q.length, a + 1, a + Q.length + 1, a + Q.length); } nShade = I.length - nBody;
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); } const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null); G.tris = I.length / 3;
}
let warm = null; const lateProg = (vs, fs, nm) => { try { return program(vs, fs, nm); } catch (e) { XX.logErr('duelRing:' + nm, e); return false; } };
DR._boot = () => { if (!vao) mesh(); if (P1 === null) P1 = lateProg(VSF, FS(), 'duelScroll'); if (P2 === null) P2 = lateProg(SVS, SFS, 'duelShade'); };
function common(p) {
  gl.useProgram(p); setCommon(p); const C = DR.center, R = DR.r; gl.uniform4f(p.u('uO'), C.x, C.z, R, G.ang); gl.uniform4f(p.u('uK'), N, G.prog, G.rise, G.uU); gl.uniform4fv(p.u('uG'), G.gy); if (p.u('uS')) gl.uniform4fv(p.u('uS'), G.sl); gl.uniform4fv(p.u('uTc'), G.tc); gl.uniform4f(p.u('uM'), G.wind, (XX.time || 0) % 6283, R * PI * 2, DR.h); if (p.u('uWin')) gl.uniform1f(p.u('uWin'), G.win); if (p.u('uF')) gl.uniform4f(p.u('uF'), G.fade, G.dis, G.ink, G.cap | 0);
}
const live = () => DR._vis && P1 && G.rise > 0 && XX.state !== 'title' && !(XX.interior && XX.interior.active);
const seen = () => !XX.sphereVisible || XX.sphereVisible(DR.center.x, DR.center.y + 2, DR.center.z, DR.r + 5);
XX.reg('drawOcc', function duelScroll(refl) {
  G.draws = 0; if (refl || !live() || !seen()) return; const p = P1, M = DR.moods[DR.mood] || DR.moods.yun, T = DR._tex, lamp = XX.atmo && XX.atmo.palette ? XX.atmo.palette.lamp || 0 : 0; common(p);
  XX.bindTex(T.ink || G.no || (G.no = XX.makeTex(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]))), 7); gl.uniform1i(p.u('uInk'), 7); XX.bindTex(T.col || G.no, 23); gl.uniform1i(p.u('uCol'), 23);
  gl.uniform4fv(p.u('uSl'), T.seals); gl.uniform3fv(p.u('uPap'), M.pap); gl.uniform3fv(p.u('uInkC'), M.ink); gl.uniform3fv(p.u('uBro'), M.bro); gl.uniform3fv(p.u('uGold'), M.gold); gl.uniform4f(p.u('uGlow'), M.glow[0], M.glow[1], M.glow[2], lamp * DR.cfg.glow);
  gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, nBody, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); G.draws++; if (typeof stats === 'object' && stats) { stats.draws++; stats.tris += nBody / 3; }
}, 'duelScroll');
XX.reg('drawFx', function duelShade() {
  if (!live() || !P2 || !seen()) return; const p = P2; common(p); gl.uniform4f(p.u('uF'), 0, G.dis, Math.min(1, G.rise * 1.5), 0); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4);
  gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, nShade, gl.UNSIGNED_SHORT, nBody * 2); gl.bindVertexArray(null); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); gl.depthMask(true); G.draws++; if (typeof stats === 'object' && stats) stats.draws++;
}, 'duelShade');
XX.reg('drawShadow', function duelScrollShadow(c) {
  if (c.low || c.i > 1 || qName === 'low' || !live() || G.dis > .5 || c.vis && !c.vis(DR.center.x, DR.center.y + 2, DR.center.z, DR.r + 4)) return; if (P3 === null) P3 = lateProg(MVS, MFS, 'duelScrollSh'); if (!P3) return;
  common(P3); gl.disable(gl.CULL_FACE); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, nBody, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); G.draws++;
}, 'duelScrollShadow');
