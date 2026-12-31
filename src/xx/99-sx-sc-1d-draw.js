// 99-sx-sc-1d-draw.js — 獸群的繪製：一種獸一級細度一次（實例化），接觸影、蹄塵、塵牆、眼光合成一次，近處的獸再投真的影子。
//   · 頂點著色器自己查骨架貼圖（連續兩格之間由貼圖混），花色也在貼圖裡：同一次繪製裡三副花色都有。
//   · 塵是「生一次、不再管」：生下來寫一格，之後怎麼飄由著色器照時間算，JS 不花力氣。
//   · 用到的貼圖單元：25 mobKit 的毛髮立體雜訊、26 骨架、27 花色（這三個單元每一次用之前主人都會重綁）
const XX = window.XX, KIT = XX && XX.mobKit, SC = XX && XX.shouchao, BO = SC && SC.herdBody, H = SC && SC.herd; if (!H) return;
const { sst, clamp } = KIT.math, max = Math.max, min = Math.min, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, KN = BO.kinds, KK = KN.map(k => BO.K[k]), A = H.A, DU = 25, BU = 26, PU = 27, T = H.tune, MD = () => XX.modi && XX.modi.live;
// 畫質：各級細度最多幾隻、多遠以內；影子到多遠；塵幾格
const Q = { low: { n: [0, 1, 7], d: [0, 13, 34], sh: 0, dust: 170, gap: 2.6 }, med: { n: [1, 6, 40], d: [5, 18, 46], sh: 26, dust: 340, gap: 1.7 }, high: { n: [1, 9, 54], d: [6, 24, 62], sh: 40, dust: 600, gap: 1.15 }, ultra: { n: [4, 28, 130], d: [11, 32, 80], sh: 52, dust: 760, gap: .9 } };
const qn = () => typeof qName === 'string' && Q[qName] ? qName : 'high', NI = 16, NF = 12;
T.q = Q; T.loom = .6;      // 從牆上看：遠處的獸畫大一點（只有畫，判定不變），跑近了縮回原來的大小；遠遠一片才壓得過來

const SKIN = `layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aJ;layout(location=3) in vec4 aW;layout(location=4) in vec2 aU;layout(location=5) in vec4 aT;layout(location=8) in vec4 aM;layout(location=9) in vec4 aX;
layout(location=10) in vec4 iA;layout(location=11) in vec4 iB;layout(location=12) in vec4 iC;layout(location=13) in vec4 iD;
uniform highp sampler2D hdB;uniform vec4 hdU;uniform vec2 hdH;   // hdU: 1/W 1/H 每點花色數 骨頭數 | hdH: 角的骨頭、頂點數
void hdRow(float j,float w,float f,inout vec4 a,inout vec4 b,inout vec4 c){if(w<.004)return;float x=(f+.5)*hdU.x,y=(j*3.+.5)*hdU.y;a+=w*textureLod(hdB,vec2(x,y),0.);b+=w*textureLod(hdB,vec2(x,y+hdU.y),0.);c+=w*textureLod(hdB,vec2(x,y+2.*hdU.y),0.);}
void hdPose(float f,float w,inout vec4 a,inout vec4 b,inout vec4 c){hdRow(aJ.x,aW.x*w,f,a,b,c);hdRow(aJ.y,aW.y*w,f,a,b,c);
#ifndef FAR
hdRow(aJ.z,aW.z*w,f,a,b,c);hdRow(aJ.w,aW.w*w,f,a,b,c);
#endif
}
// 身體的座標：f 前、u 上（照坡斜）、r 左
void hdSkin(out vec3 w,out mat3 R){vec4 a=vec4(0.),b=a,c=a;float k=iC.z;hdPose(iC.x,1.-k,a,b,c);if(k>.004)hdPose(iC.y,k,a,b,c);
#ifdef FAR
 float s=1./max(aW.x+aW.y,.2);a*=s;b*=s;c*=s;
#endif
 vec4 p=vec4(aP,1.);vec3 q=vec3(dot(a,p),dot(b,p),dot(c,p));if(aJ.x==hdH.x&&iD.w>.5)q=vec3(dot(a,vec4(0.,1.30,.55,1.)),dot(b,vec4(0.,1.30,.55,1.)),dot(c,vec4(0.,1.30,.55,1.)));   // 母鹿沒有角
 vec3 u=normalize(vec3(iB.x,1.,iB.y)),f=normalize(vec3(sin(iA.w),0.,cos(iA.w))-u*(sin(iA.w)*u.x+cos(iA.w)*u.z)),l=cross(u,f);mat3 E=mat3(l,u,f);
 w=iA.xyz+E*q*iB.z;R=E*transpose(mat3(a.xyz,b.xyz,c.xyz));}
`;
const VS = SKIN + `uniform highp sampler2D hdC;out vec3 vW;out vec3 vN;out vec3 vT;out vec3 vP;out vec3 vC;out vec4 vA;out vec4 vB;out vec4 vM;out vec4 vX;out vec2 vU;out vec3 vUp;flat out vec4 fA;flat out vec4 fB;
void main(){vec3 w;mat3 R;hdSkin(w,R);vW=w;vN=normalize(R*aN.xyz+1e-6);vT=normalize(R*aT.xyz+vec3(1e-5));vUp=R*vec3(0.,1.,0.);vP=aP;vC=aT.xyz;vU=aU;vM=aM;vX=vec4(aT.w,aX.x,aX.z,0.);
 int i=(gl_VertexID+int(iC.w+.5)*int(hdH.y+.5))*2,W=int(hdU.z+.5);vA=texelFetch(hdC,ivec2(i%W,i/W),0);i++;vB=texelFetch(hdC,ivec2(i%W,i/W),0);
 fA=vec4(floor(aM.y*255.+.5),iB.w,iD.x,iD.y);fB=vec4(iD.z,iB.z,0.,0.);gl_Position=uVP*vec4(w,1.);}`;
const FSH = () => `precision highp sampler3D;
in vec3 vW;in vec3 vN;in vec3 vT;in vec3 vP;in vec3 vC;in vec4 vA;in vec4 vB;in vec4 vM;in vec4 vX;in vec2 vU;in vec3 vUp;flat in vec4 fA;flat in vec4 fB;out vec4 o;   // fA: 材質 種子 淡入 藥粉 | fB: 眼光 個頭
uniform highp sampler3D mkD;uniform vec4 hdM;uniform vec4 hdT;uniform vec4 hdE;      // hdM: 毛紋密度 光澤 2＝花鹿的白斑 最長的毛 | hdT: 毛尖的顏色與量 | hdE: 眼光的顏色、紅
#define XM_LAMP 1
${window.XM_GLSL}
vec4 dt(vec3 p){return texture(mkD,p);}float gPx;float fd(float c){return 1.-smoothstep(.3,.95,gPx/c);}
vec3 dec(vec3 c){return c*c;} vec3 enc(vec3 c){return sqrt(max(c,0.));}
vec3 bmp(vec3 N,float h){vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(max(abs(det),1e-9)*N-g);}
void main(){if(vW.y<uClipY)discard;int m=int(fA.x+.5);float sd=fA.y;
 if(fA.z<.995){float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(n>fA.z)discard;}
 gPx=length(fwidth(vP))*.7;vec3 V=normalize(uCam-vW),N=normalize(vN);float sh=treeSh1(vW,N),al=1.,ao=vA.a;vec3 S=uSunC*(uSunC+2.*uAmb),lin,sk=mix(uHor,uZen,.4);sk*=sk;float nv0=abs(dot(N,V));
 if(m==13){                                                          // 眼：虹膜、瞳孔、濕亮的一點
  vec2 u=vU;float r=length(u)/vM.x,pd=length(u/vM.x/vec2(.62,.50)),pu=1.-smoothstep(.8,1.1,pd);vec3 a=mix(vA.rgb*(1.25-.7*smoothstep(.5,1.,r)),vec3(.012),pu);a=mix(a,vB.rgb*.7,smoothstep(.9,1.1,r));lin=dec(xmLight(a,N,V,vW,.5,0.,ao,sh));lin+=dec(xmLight(vec3(0.),N,V,vW,.05,0.,1.,max(sh,.3)))*1.5;
  vec3 rf=reflect(-V,N);lin+=(sk+uAmb*uAmb)*1.6*smoothstep(.90,.97,dot(rf,normalize(vec3(.35,.86,.3)+uL*.35)));lin+=dec(hdE.rgb)*fB.x*(.35+.9*pow(max(dot(N,V),0.),2.))*(1.-.5*pu);}
 else if(m==0){                                                      // 毛：順著毛流的細紋、一束一束的明暗、背光的毛邊
  vec3 q=vP*hdM.x+sd*3.;float fl=vM.x*hdM.w,bare=1.-smoothstep(.0008,.0035,fl),s=.5,cl=.55,g=.5;
#ifndef FAR
  vec4 d=dt(q);vec3 st=vC*(.30/16.);s=d.r+dt(q+st).r+dt(q-st).r+dt(q+2.*st).r+dt(q-2.*st).r;s=clamp((s*.2-.42)*2.6+.5,0.,1.);g=d.g;
#endif
  {vec3 c=vC*.042,p=vP*hdM.x*.21+.31+sd;float a=dt(p).r+dt(p+c).r+dt(p-c).r+dt(p+2.*c).r+dt(p-2.*c).r;cl=clamp((a*.2-.43)*2.7+.5,0.,1.);}
  float f=fd(.006),f2=fd(.03)*(1.-bare)*smoothstep(.003,.02,fl),w=max(fwidth(vB.a),.02),pt=smoothstep(.5-w,.5+w,vB.a+((s-.5)*.34*f+(.5-cl)*.22)*(1.-bare));
  if(hdM.z>1.5){vec2 k=vec2(vP.z*10.5+(vP.x>0.?.37:0.),(vP.y-abs(vP.x)*.85)*11.5+vP.z*1.5);k.x+=.5*mod(floor(k.y),2.);vec2 c=floor(k),h=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)))+floor(sd*31.)*7.7)*43758.5);float rr=.16+.10*fract(h.x*7.3+h.y),w2=clamp(gPx*11.,.03,.9),d2=length((k-c-.32-.36*h)*vec2(.85,1.))+(s-.5)*.12*f;   // 一格一點，隔行錯開；太遠就化成淡淡一層
   pt=max(pt,mix(1.-smoothstep(rr-w2,rr+w2,d2),.15,smoothstep(.22,.6,w2))*smoothstep(.04,.17,vB.a));}
  vec3 a=mix(vA.rgb,vB.rgb,pt*step(.004,vB.a));
  a*=mix(1.,mix(.66,1.24,s),f*(1.-bare))*mix(1.,mix(.58,1.20,cl),f2);a*=1.+(dt(vP*1.3+sd*5.).b-.5)*.34;a*=.84+.32*fract(sd*7.13);a=mix(a,a*vec3(1.09,1.,.90),fract(sd*3.77)*.8);
  a=mix(a,hdT.rgb,hdT.a*vX.y*(1.-bare)*smoothstep(.45,.85,mix(.62,cl*.6+s*.5,f2)));a=mix(a,a*vec3(.80,.74,.66)+vec3(.05,.042,.03),smoothstep(.55,.05,vP.y)*.55);      // 腳與肚子沾了土
  vec3 nn=N;
#ifndef FAR
  nn=normalize(mix(N,bmp(N,(s*.0016*f+cl*.010*f2)*fB.y),.75));if(bare>.02){float e=smoothstep(0.,.35,dt(vP*hdM.x*1.6).a);a*=mix(1.,.74+.30*e,bare*fd(.004));}
#endif
  ao*=mix(1.,mix(.72,1.,s*.5+cl*.5),(1.-bare)*f2);vec3 Tg=normalize(vT+N*.25);lin=dec(xmLight(a,normalize(nn+Tg*.16),V,vW,.86,0.,ao,sh));
  float nl=dot(N,uL),nv=clamp(dot(N,V),0.,1.),tl=dot(Tg,uL),tv=dot(Tg,V),cs=sqrt(max(0.,1.-tl*tl))*sqrt(max(0.,1.-tv*tv))-tl*tv,mm=smoothstep(-.15,.45,nl)*sh*ao*(1.-bare);
  lin+=S*mm*hdM.y*(.022*pow(max(cs,0.),40.)*(.4+1.2*s)+a*.15*pow(max(cs-.02,0.),10.));
  float rm=pow(1.-nv,2.2)*mix(.30,1.,smoothstep(.003,.014,fl)),bl=pow(clamp(dot(-V,uL)*.5+.5,0.,1.),3.);lin+=S*mix(.35,1.,sh)*(a+.04)*bl*rm*.85*(1.-bare*.6);lin+=sk*(a*.9+.05)*rm*.62*ao;                       // 天光的一圈毛邊：暗處也看得出輪廓
  if(bare>.02)lin+=dec(xmLight(vec3(0.),nn,V,vW,.34,0.,ao,sh))*bare*.30;if(vX.x>.01)lin+=dec(a*vec3(1.2,.62,.45))*S*sh*vX.x*max(-nl*.8+.15,0.)*.8;}
 else if(m==15){float x=vU.x,y=vU.y,st=vnoise(vec2(x*9.+vC.x*7.+sd*9.,y*1.1)),fi=vnoise(vec2(x*37.,y*1.6+vC.z*9.));{float q=st*.62+fi*.38-((y-.25)*1.05+abs(x)*.30-.22),w=max(fwidth(q),.02);al=y>.25?smoothstep(-w,w,q):1.;}if(al<.05)discard;if(!gl_FrontFacing)N=-N;vec3 a=vA.rgb*(.42+1.05*mix(st,fi,.6))*(.84+.32*fract(sd*7.13));lin=dec(xmLightT(a,N,V,vW,.6,ao*mix(.55,1.,smoothstep(0.,.35,y)),sh,a*.5));lin+=sk*a*.5*pow(1.-nv0,2.);}
 else{                                                               // 角、蹄、獠牙、鐵色硬皮、石片
  vec4 b=dt(vP*9.),e=dt(vP*3.1);vec3 a=vA.rgb;float r=vM.w,me=vX.z,ct=0.;vec3 nn=N;
  if(m==9){float t=vB.a;a*=(.80+.36*b.b)*(1.+.06*sin(vU.x*70.+b.b*5.)*fd(.004));ao*=mix(.62,1.,smoothstep(0.,.35,t));r=clamp(r+.18*(b.b-.5),.2,1.);nn=bmp(N,(b.b-.5)*.0012*fd(.006));ct=.3;}
  else if(m==12){float pit=smoothstep(.50,.78,e.b*.6+b.b*.4);a=mix(a*(.75+.5*b.b),vec3(.23,.145,.09),pit*.75);me*=1.-pit*.8;r=clamp(r+.3*(e.b-.4)+pit*.3,.22,.95);nn=bmp(N,(b.b-.5)*.003*fd(.01));}
  else if(m==6){float cr=1.-smoothstep(.0,.05+.05*e.b+gPx*.9,dt(vP*1.4).a);a*=.62+.46*e.b+.34*b.b;a*=1.-.6*cr;nn=bmp(N,(e.b-.5)*.016+(b.b-.5)*.004*fd(.02));r=.92;a=mix(a,vec3(.20,.22,.12),smoothstep(.45,.7,N.y*.5+e.b*.5)*.45);}
  else a*=.85+.3*b.b;
  a*=.88+.24*fract(sd*7.13);lin=dec(xmLight(a,nn,V,vW,r,me,ao,sh));if(ct>0.)lin+=dec(xmLight(vec3(0.),N,V,vW,.24,0.,ao,sh))*ct*(1.-r);lin+=sk*(a*.7+.04)*pow(1.-nv0,2.5)*.6*ao;}
 lin*=mix(1.,.50,smoothstep(12.,40.,length(uCam-vW)));      // 遠的壓暗：淺色的谷底上，一片深色的背脊才看得出是一大群
 if(fA.w>.01){float k=fA.w*smoothstep(.42,.60,dt(vP*1.1+sd).b+fA.w*.10)*smoothstep(-.2,.6,N.y);lin=mix(lin,dec(xmLight(vec3(.60,.86,.88),N,V,vW,.9,0.,1.,sh))+vec3(.02,.06,.07),k*.7);}      // 弩箭上的青粉
 o=vec4(fog(enc(lin),vW),al);}`;
const DVS = SKIN.replace(/#ifndef FAR[\s\S]*?#endif\n/, '') + 'void main(){vec3 w;mat3 R;hdSkin(w,R);gl_Position=uVP*vec4(w,1.);if(iD.x<.5)gl_Position=vec4(2.,2.,2.,1.);}';
// ---- 影、塵、眼光：一格三個 vec4 ----
const XVS = `layout(location=0) in vec2 aQ;layout(location=1) in vec4 iA;layout(location=2) in vec4 iB;layout(location=3) in vec4 iC;uniform vec3 hdO;uniform float hdS;out vec2 vQ;out vec3 vW;flat out vec4 fA;flat out vec4 fB;
void main(){vQ=aQ;fB=iC;vec3 w;
 if(iA.w<.5){vec3 u=normalize(vec3(iB.y,1.,iB.z)),f=vec3(sin(iB.x),0.,cos(iB.x));f=normalize(f-u*dot(f,u));vec3 r=cross(u,f);w=iA.xyz+f*aQ.y*iB.w+r*aQ.x*iC.x+u*.05;fA=vec4(0.,iC.y,0.,0.);}
 else if(iA.w<1.5){float a=hdS-iB.x,k=a/iB.y;if(k<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);fA=vec4(0.);vW=vec3(0.);return;}float dr=1.-exp(-a*1.7);vec3 c=hdO+iA.xyz+vec3(iC.x,0.,iC.y)*dr*.6+vec3(uWind.x,0.,uWind.y)*uWind.z*a*.10;float cl=mod(iC.w,2.);vec2 vv=vec2(floor(iC.w*.5)/50.-10.,0.);c.y+=vv.x*dr*.6-(cl>.5?.15*a*a:0.);float s=mix(iB.z,iB.w,pow(k,.55));c.y+=s*.30;
  vec3 R=normalize(cross(uCam-c,vec3(0.,1.,0.))),U=normalize(cross(R,c-uCam));if(U.y<0.)U=-U;w=c+(R*aQ.x+U*aQ.y*.72)*s;fA=vec4(1.+cl,fract(iC.z)*sin(3.1416*pow(k,.42))*(1.-k*.5),floor(iC.z),k);fB=vec4(s,a,0.,0.);}
 else{vec3 V=normalize(uCam-iA.xyz),R=normalize(cross(V,vec3(0.,1.,0.))),U=cross(R,V);w=iA.xyz+V*.20+(R*aQ.x+U*aQ.y)*iB.w;fA=vec4(3.,iC.x,0.,0.);fB=vec4(iB.xyz,0.);}
 vW=w;gl_Position=uVP*vec4(w,1.);}`;
const XFS = `precision highp sampler3D;in vec2 vQ;in vec3 vW;flat in vec4 fA;flat in vec4 fB;out vec4 o;uniform highp sampler3D mkD;uniform highp sampler2D uSceneD;uniform vec3 hdG;
float lz(float d){return 2.*.08*5000./(5000.08-(d*2.-1.)*4999.92);}
void main(){if(vW.y<uClipY)discard;float r=dot(vQ,vQ);
 if(fA.x<.5){float a=smoothstep(1.,.05,r);a*=a*.6+.4;o=vec4(uAmb*.03,a*fA.y);return;}
 if(fA.x>2.5){float h=exp(-r*9.),a=exp(-r*4.)*.6+h*1.4;o=vec4(mix(fB.rgb,min(fB.rgb*1.5+vec3(.35,.45,.30),vec3(1.)),h),clamp(a*fA.y*1.3*(1.-smoothstep(.5,1.,r)),0.,1.));return;}
 if(r>1.)discard;vec3 p=vec3(vQ*.23,fB.y*.035)+fA.z*vec3(.137,.219,.071);float n=texture(mkD,p*1.6).b*.62+texture(mkD,p*4.1+.3).b*.38,e=smoothstep(0.,.55,(n-.20)*1.5+.36-r*.95);float df=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)-lz(gl_FragCoord.z);
 float a=e*fA.y*smoothstep(0.,.55*max(fB.x,.5),df+.10)*smoothstep(.5,2.6,length(uCam-vW));if(a<.004)discard;vec3 V=normalize(uCam-vW),N=normalize(vec3(vQ.x,vQ.y*.9+.15,.2)+(n-.5)*1.2);vec3 S=uSunC*(uSunC+2.*uAmb),R=normalize(cross(V,vec3(0.,1.,0.)));float bk=pow(clamp(dot(-V,uL)*.5+.5,0.,1.),4.),sd=clamp(dot(R*vQ.x+vec3(0.,1.,0.)*(vQ.y*.8+.3),uL)*.6+.5,0.,1.);
 vec3 al=hdG,c=al*(S*(.16+.42*sd+.75*bk*(1.-e*.5))+uAmb*uAmb*(.75+.35*vQ.y))*(.80+.4*n);if(fA.x>1.5)c=vec3(.36,.54,.53)*(S*.30+uAmb*uAmb*.8+.04)*(.7+.6*n);o=vec4(fog(sqrt(max(c,0.)),vW),a);}`;

// ================= 資源 =================
const G = H.gl = { ok: false, kits: [], use: 0, dustGap: 1.2, tris: 0, draws: 0, vis: 0, lodN: [0, 0, 0, 0] }; let pB, pF, pX, pD, iBuf, sBuf, xBuf, xVao, qBuf;
const IN = new Float32Array(505 * NI), SN = new Float32Array(130 * NI); let XN = null, xCap = 0, dN = 0, dI = 0, dW = 0, dLo = 1e9, dHi = -1, shN = 0; const NSH = 505 + 340;
const kit = k => G.kits[k] || (G.kits[k] = { k, K: KK[k], step: 0, paints: [], bake: null, M: null, gl: null, mask: 0 });
// 一種一種備好：身體 → 三副花色 → 動作 → 上傳。都切成小片做
const prepOne = q => {
  const n = q.K.m; if (q.step === 0) { const M = KIT.models[n]; if (M && M.ready) { q.M = M; q.step = 1; } else if (!KIT.errors[n]) KIT.want(n); return; }
  if (q.step === 1) { q.step = 2; q.wait = 3; const V = KIT.defs[n].variants; q.paints[0] = q.M.paints.get(''); KIT.later(KIT.paint(q.M, V.b), b => { q.paints[1] = b; q.wait--; }); KIT.later(KIT.paint(q.M, V.c), b => { q.paints[2] = b; q.wait--; }); KIT.later(BO.bake(KN[q.k], q.M), b => { q.bake = b; q.wait--; }); return; }
  if (q.step === 2 && !q.wait && G.ok) { upload(q); q.step = 3; }
};
const up = kits => kits.every(k => kit(k).step === 3);
G.ready = k => kit(k).step === 3; G.all = () => up([0, 1, 2, 3]); G.clips = k => { const q = G.kits[k]; return q && q.bake && q.bake.clips; };
function upload(q) {
  const M = q.M, B = q.bake, g = q.gl = {}, nv = M.nv, PS = KIT.PST, GS = KIT.GST; g.nv = nv;
  g.geo = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, g.geo); gl.bufferData(gl.ARRAY_BUFFER, M.geo, gl.STATIC_DRAW); g.pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.pb); gl.bufferData(gl.ARRAY_BUFFER, q.paints[0], gl.STATIC_DRAW); g.ib = gl.createBuffer(); g.it = M.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; g.is = M.idx.BYTES_PER_ELEMENT;
  const mk = b => { const v = gl.createVertexArray(); gl.bindVertexArray(v); const at = (l, n, t, nm, st, of) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, st, of); }; gl.bindBuffer(gl.ARRAY_BUFFER, g.geo); at(0, 3, gl.FLOAT, false, GS, 0); at(1, 4, gl.BYTE, true, GS, 12); at(2, 4, gl.UNSIGNED_BYTE, false, GS, 16); at(3, 4, gl.UNSIGNED_BYTE, true, GS, 20); at(4, 2, gl.FLOAT, false, GS, 24); gl.bindBuffer(gl.ARRAY_BUFFER, g.pb); at(5, 4, gl.BYTE, true, PS, 0); at(8, 4, gl.UNSIGNED_BYTE, true, PS, 12); at(9, 4, gl.UNSIGNED_BYTE, true, PS, 16); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let k = 0; k < 4; k++) { at(10 + k, 4, gl.FLOAT, false, NI * 4, k * 16); gl.vertexAttribDivisor(10 + k, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); return v; };
  g.vao = mk(iBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.idx, gl.STATIC_DRAW); g.sva = mk(sBuf); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  const tx = (u, i, w, h, f, t, d, fl) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; };
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.bone = tx(BU, gl.RGBA16F, B.W, B.H, gl.RGBA, gl.FLOAT, B.D, gl.LINEAR); g.W = B.W; g.H = B.H;
  const cw = 1024, ch = Math.ceil(nv * 6 / cw), C = new Uint8Array(cw * ch * 4); for (let v = 0; v < 3; v++) { const P = new Uint8Array(q.paints[v]); for (let i = 0; i < nv; i++) C.set(P.subarray(i * PS + 4, i * PS + 12), (v * nv + i) * 8); } g.col = tx(PU, gl.RGBA8, cw, ch, gl.RGBA, gl.UNSIGNED_BYTE, C, gl.NEAREST); g.cw = cw; gl.activeTexture(gl.TEXTURE0);
  // 眼睛在哪裡（眼光用）：頭的骨頭與左右眼的位置
  const b = M.b, ey = b.eyes; q.eye = ey.length > 1 ? ey : null; q.head = b.bi.head; q.horn = b.bi.horn == null ? -1 : b.bi.horn; const D = M.def; q.uM = [D.furFreq || 21, D.sheen == null ? 1 : D.sheen, q.k === 0 ? 2 : 1, M.furMax || .05]; q.uT = [...(D.tipCol || [.5, .5, .5]), D.tipAmt || 0]; q.paints = [];
}
function init() {
  if (G.ok) return; pB = pB || program(VS, FSH(), 'herdBody'); pF = pF || program('#define FAR\n' + VS, '#define FAR\n' + FSH(), 'herdFar'); pX = pX || program(XVS, XFS, 'herdFx'); G.pr = { pB, pF, pX };
  for (const p of [pB, pF]) { gl.useProgram(p); gl.uniform1i(p.u('hdB'), BU); gl.uniform1i(p.u('hdC'), PU); gl.uniform1i(p.u('mkD'), DU); } gl.useProgram(pX); gl.uniform1i(pX.u('mkD'), DU);
  iBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, iBuf); gl.bufferData(gl.ARRAY_BUFFER, IN.byteLength, gl.DYNAMIC_DRAW); sBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sBuf); gl.bufferData(gl.ARRAY_BUFFER, SN.byteLength, gl.DYNAMIC_DRAW); qBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); xBuf = gl.createBuffer(); xVao = gl.createVertexArray(); xCap = 0; gl.bindBuffer(gl.ARRAY_BUFFER, null); G.ok = true;
}
function sizeX(n) { if (xCap === n) return; xCap = n; XN = new Float32Array((NSH + n) * NF); for (let i = NSH; i < NSH + n; i++) { XN[i * NF + 3] = 1; XN[i * NF + 4] = -99; XN[i * NF + 5] = 1; } gl.bindVertexArray(xVao); gl.bindBuffer(gl.ARRAY_BUFFER, xBuf); gl.bufferData(gl.ARRAY_BUFFER, XN, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, qBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, xBuf); for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, NF * 4, k * 16); gl.vertexAttribDivisor(1 + k, 1); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); dI = dW = 0; dN = n; dLo = 1e9; dHi = -1; }
G.start = () => { G.use = 1; G.prep(); if (G.ok) sizeX(Q[qn()].dust); }; G.stop = () => { G.use = 0; G.idle = 0; G.draws = G.tris = G.vis = 0; if (XN) for (let i = NSH; i < NSH + dN; i++) XN[i * NF + 4] = -99; dLo = 0; dHi = dN - 1; };
G.prep = () => { G.want = 1; }; G.free = () => { for (const q of G.kits) if (q && q.gl) { const g = q.gl; gl.deleteTexture(g.bone); gl.deleteTexture(g.col); gl.deleteVertexArray(g.vao); gl.deleteVertexArray(g.sva); gl.deleteBuffer(g.geo); gl.deleteBuffer(g.pb); gl.deleteBuffer(g.ib); q.gl = null; } if (G.ok) { for (const b of [iBuf, sBuf, xBuf, qBuf]) gl.deleteBuffer(b); gl.deleteVertexArray(xVao); } G.ok = false; xCap = 0; XN = null; for (const q of G.kits) if (q) { KIT.register(q.K.m, KIT.defs[q.K.m]); } G.kits.length = 0; G.want = 0; };
XX.reg('tick', function shouchaoHerdPrep(dt) { if (H.dead) return; if (!H.live && G.ok) { G.idle = (G.idle || 0) + dt; const L = MD(); if (G.idle > 20 && !(L && L.fl && L.fl.dun && L.fl.dun.id === 'shouchao')) G.free(); } if (!G.want) return; if (!G.ok) { init(); sizeX(Q[qn()].dust); } let all = 1; for (let k = 0; k < 4; k++) { const q = kit(k); if (q.step < 3) { prepOne(q); all = 0; break; } } if (all) G.want = 0; }, 'shouchaoHerdPrep');

// ================= 塵 =================
// 生一團：位置、速度、開頭多大、最後多大、幾秒、多濃、c 1＝青粉
G.seen = i => LD[i] !== 9 && (DS[i] < 42 || Math.random() < .12);
G.puff = (x, y, z, vx, vy, vz, s0, s1, life, a, c, big) => { if (!XN || !dN) return; const N1 = (dN * .62) | 0, I = big ? N1 + dW : dI, j = NSH + I, o = j * NF; XN[o] = x; XN[o + 1] = y; XN[o + 2] = z; XN[o + 3] = 1; XN[o + 4] = H.time; XN[o + 5] = life; XN[o + 6] = s0; XN[o + 7] = s1; XN[o + 8] = vx; XN[o + 9] = vz; XN[o + 10] = Math.floor(Math.random() * 97) + min(.98, a * T.dust); XN[o + 11] = Math.round((clamp(vy, -8, 8) + 10) * 50) * 2 + (c ? 1 : 0); if (I < dLo) dLo = I; if (I > dHi) dHi = I; if (big) dW = (dW + 1) % (dN - N1); else dI = (dI + 1) % N1; };
let wallT = 0; G.tick = dt => {      // 塵牆：獸最密的地方後頭，貼著地一大團一大團
  const q = Q[qn()]; G.dustGap = q.gap; if (!G.ok) return; const n = H.n; if (!n) return; wallT += dt * min(n * .17, (dN * .36) / 4.6) * T.dust; let g = 0; while (wallT > 1 && g++ < 4) { wallT -= 1; const i = (Math.random() * n) | 0, v = A.v[i]; if (v < 3.2 || A.life[i] > 0 || A.kind[i] === 0 && Math.random() < .4) continue; const f = min(1, v / 9), nr = sst(6, 60, A.z[i]), hi = q === Q.low ? 1 : 1 + .75 * sst(45, 95, A.z[i]), s = (3.2 + Math.random() * 3.4) * (.52 + .48 * nr) * hi; G.puff(A.x[i] + (Math.random() - .5) * 3, A.y[i] + .05, A.z[i] - Math.cos(A.yaw[i]) * (5 + Math.random() * 4.5), A.vx[i] * .20, .35 + .5 * (hi - 1), A.vz[i] * .20, s * .45, s * (1.1 + .6 * Math.random()), 3.4 + Math.random() * 2.6, (.22 + .18 * f) * (.34 + .66 * nr), 0, 1); }
};

// ================= 每一幀：挑細度、寫實例 =================
const LD = new Uint8Array(505), DS = new Float32Array(505), BIN = new Uint16Array(640), cut = [0, 0, 0], cnt = new Int16Array(16), fst = new Int16Array(16); let fr0 = -1, okF = false, glN = 0;
const live = () => H.live && H.n > 0 && MD();
function prepare(refl) {
  const L = live(); okF = false; if (!L || !G.ok) return false; const c = S.cam.pos, q = Q[qn()], X = L.x, Y = L.y, Z = L.z, n = H.n; BIN.fill(0); cnt.fill(0); let vis = 0;
  for (let i = 0; i < n; i++) { const s = A.size[i], x = A.x[i] + X, y = A.y[i] + Y, z = A.z[i] + Z; if (!G.kits[A.kind[i]] || !G.kits[A.kind[i]].gl || A.fade[i] <= .01 || !XX.sphereVisible(x, y + .7 * s, z, 1.7 * s)) { LD[i] = 9; continue; } const d = hyp(x - c[0], y - c[1], z - c[2]); DS[i] = d; LD[i] = 0; BIN[min(639, (d * 4) | 0)]++; vis++; }
  G.vis = vis; for (let l = 0; l < 3; l++) { let a = 0, d = 0; const lim = q.n[0] * (l > -1) + (l > 0 ? q.n[1] : 0) + (l > 1 ? q.n[2] : 0); const m = q.d[l] * 4; for (; d < m; d++) { a += BIN[d]; if (a > lim) break; } d *= .25; cut[l] = d < cut[l] ? d : cut[l] + (d - cut[l]) * .35; }
  for (let i = 0; i < n; i++) { if (LD[i] === 9) continue; const d = DS[i], l = refl ? 3 : d < cut[0] ? 0 : d < cut[1] ? 1 : d < cut[2] ? 2 : 3; LD[i] = l; cnt[A.kind[i] * 4 + l]++; }
  let a = 0; for (let j = 0; j < 16; j++) { fst[j] = a; a += cnt[j]; } const put = Array.from(fst);
  for (let i = 0; i < n; i++) { if (LD[i] === 9) continue; let o = put[A.kind[i] * 4 + LD[i]]++ * NI; write(IN, o, i, X, Y, Z); if (!H.flat) IN[o + 6] *= 1 + T.loom * sst(38, 92, DS[i]); }
  gl.bindBuffer(gl.ARRAY_BUFFER, iBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, IN, 0, a * NI); gl.bindBuffer(gl.ARRAY_BUFFER, null); G.nI = a; return okF = a > 0;
}
const write = (D, o, i, X, Y, Z) => { D[o] = A.x[i] + X; D[o + 1] = A.y[i] + Y; D[o + 2] = A.z[i] + Z; D[o + 3] = A.yaw[i]; D[o + 4] = A.nx[i]; D[o + 5] = A.nz[i]; D[o + 6] = A.size[i]; D[o + 7] = A.seed[i]; D[o + 8] = A.fA[i]; D[o + 9] = A.fB[i]; const b = A.xb[i]; D[o + 10] = b > 0 ? b * b * (3 - 2 * b) : 0; D[o + 11] = A.vr[i]; D[o + 12] = A.fade[i]; D[o + 13] = A.powder[i]; D[o + 14] = glow(i); D[o + 15] = A.wild[i]; };
const glow = i => T.red + (H.frozen ? .5 : .12);
const EC = [[1.0, .86, .50], [.96, .90, .45], [1.0, .62, .30], [1.0, .72, .36]];
function bind(q, p) { const g = q.gl; gl.activeTexture(gl.TEXTURE0 + BU); gl.bindTexture(gl.TEXTURE_2D, g.bone); gl.activeTexture(gl.TEXTURE0 + PU); gl.bindTexture(gl.TEXTURE_2D, g.col); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(p.u('hdU'), 1 / g.W, 1 / g.H, g.cw, 0); gl.uniform2f(p.u('hdH'), q.horn, g.nv); }
const go = (q, l, n) => { const g = q.gl, r = q.M.lods[l].solid; gl.drawElementsInstanced(gl.TRIANGLES, r[1], g.it, r[0] * g.is, n); G.draws++; G.tris += r[1] / 3 * n; stats.draws++; if (stats.tris != null) stats.tris += r[1] / 3 * n; };
const inst = (b, f) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let k = 0; k < 4; k++) gl.vertexAttribPointer(10 + k, 4, gl.FLOAT, false, NI * 4, f * NI * 4 + k * 16); };
function draw(refl) {
  if (!live() || !G.ok) return; if (refl) return;      // 谷裡沒有水面
  const t0 = performance.now(); G.draws = G.tris = 0; if (!prepare(false)) return; const ms = SF.samples > 1; gl.activeTexture(gl.TEXTURE0 + DU); gl.bindTexture(gl.TEXTURE_3D, KIT.gl.det); gl.activeTexture(gl.TEXTURE0); gl.disable(gl.CULL_FACE); if (ms) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, false);
  G.lodN.fill(0); for (const far of [0, 1]) { const p = far ? pF : pB; let on = 0; for (let k = 0; k < 4; k++) for (let l = far ? 2 : 0; l < (far ? 4 : 2); l++) { const n = cnt[k * 4 + l]; if (!n) continue; if (!on) { gl.useProgram(p); setCommon(p); on = 1; } const q = G.kits[k]; G.lodN[l] += n; bind(q, p); gl.uniform4fv(p.u('hdM'), q.uM); gl.uniform4fv(p.u('hdT'), q.uT); const e = EC[k], r = T.red; gl.uniform4f(p.u('hdE'), e[0], e[1] + (.12 - e[1]) * r, e[2] + (.05 - e[2]) * r, r); gl.bindVertexArray(q.gl.vao); inst(iBuf, fst[k * 4 + l]); go(q, l, n); } }
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); if (ms) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, true); H.prof.draw += (performance.now() - t0 - H.prof.draw) * .06;
}
function drawFx() {
  if (!H.live || !G.ok) return; const L = MD(), q = Q[qn()]; if (!L) return; sizeX(q.dust); const X = L.x, Y = L.y, Z = L.z, c = S.cam.pos; let n = 0;
  if (okF) for (let i = 0; i < H.n && n < 505; i++) { if (LD[i] > 3) continue; const st = A.st[i]; if (st === 4) continue; const K = KK[A.kind[i]], s = A.size[i], o = (NSH - 1 - n++) * NF, run = A.clip[i] === 0 ? .5 + .5 * cos((A.ph[i] - .15) * 6.283) : 0; XN[o] = A.x[i] + X; XN[o + 1] = A.y[i] + Y; XN[o + 2] = A.z[i] + Z; XN[o + 3] = 0; XN[o + 4] = A.yaw[i] + (st === 5 ? A.side[i] * 1.05 * min(1, A.t[i] * 2) : 0); XN[o + 5] = A.nx[i]; XN[o + 6] = A.nz[i]; XN[o + 7] = K.sh[1] * s * (1.02 + .06 * run); XN[o + 8] = K.sh[0] * s * 1.18; XN[o + 9] = (.66 - .12 * run) * A.fade[i]; }
  // 眼光：臉朝著鏡頭的，眼底回一點光
  if (okF && q !== Q.low || okF && T.red > 0) { const kE = .30 + .45 * (H.frozen ? 1 : 0) + .8 * T.red; for (let i = 0; i < H.n && n < NSH - 1; i++) { const l = LD[i]; if (l > 3 || DS[i] < 3 || DS[i] > 85) continue; const kd = G.kits[A.kind[i]], B = kd.bake; if (!kd.eye) continue; const sy = sin(A.yaw[i]), cy = cos(A.yaw[i]), dx = (c[0] - X - A.x[i]) / DS[i], dz = (c[2] - Z - A.z[i]) / DS[i]; const f = dx * sy + dz * cy; if (f < .15) continue; const st = A.st[i]; if (st === 5) continue;
    const x0 = (A.fA[i] + .5) | 0, D = B.D, W = B.W, r = kd.head * 3, s = A.size[i]; for (let e = 0; e < 2 && n < NSH; e++) { const P = kd.eye[e]; let v = [0, 0, 0]; for (let j = 0; j < 3; j++) { const o = ((r + j) * W + x0) * 4; v[j] = D[o] * P[0] + D[o + 1] * P[1] + D[o + 2] * P[2] + D[o + 3]; } const a = (cy * v[0] + sy * v[2]) * s, b = (-sy * v[0] + cy * v[2]) * s, y = v[1] * s, pit = -A.nx[i] * a - A.nz[i] * b, side = (P[0] < 0 ? -1 : 1) * (dx * cy - dz * sy); const vs = clamp(.25 + f * .9 + side * .9 - .35, 0, 1); if (vs < .05) continue; const o = (NSH - 1 - n++) * NF, E = EC[A.kind[i]], R = T.red; XN[o] = A.x[i] + X + a; XN[o + 1] = A.y[i] + Y + y + pit; XN[o + 2] = A.z[i] + Z + b; XN[o + 3] = 2; XN[o + 4] = E[0]; XN[o + 5] = E[1] + (.10 - E[1]) * R; XN[o + 6] = E[2] + (.05 - E[2]) * R; XN[o + 7] = (.034 + DS[i] * .0017) * (1 + R * .7); XN[o + 8] = vs * kE * A.fade[i] * (.6 + .4 * sin(H.time * 1.3 + A.seed[i] * 50)); } } }
  shN = G.nX = n; gl.bindVertexArray(xVao); gl.bindBuffer(gl.ARRAY_BUFFER, xBuf); if (n) gl.bufferSubData(gl.ARRAY_BUFFER, (NSH - n) * NF * 4, XN, (NSH - n) * NF, n * NF); if (dHi >= dLo) { gl.bufferSubData(gl.ARRAY_BUFFER, (NSH + dLo) * NF * 4, XN, (NSH + dLo) * NF, (dHi - dLo + 1) * NF); dLo = 1e9; dHi = -1; }
  gl.useProgram(pX); setCommon(pX); gl.activeTexture(gl.TEXTURE0 + DU); gl.bindTexture(gl.TEXTURE_3D, KIT.gl.det); gl.activeTexture(gl.TEXTURE0); gl.uniform3f(pX.u('hdO'), X, Y, Z); gl.uniform1f(pX.u('hdS'), H.time || 0); const g = SC.look && SC.look.dust || [.34, .265, .19]; gl.uniform3f(pX.u('hdG'), g[0], g[1], g[2]);
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); const at = f => { for (let k = 0; k < 3; k++) gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, NF * 4, f * NF * 4 + k * 16); }, dr = m => { gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m); stats.draws++; if (stats.tris != null) stats.tris += 2 * m; G.draws++; G.tris += 2 * m; };
  at(NSH - n); dr(n + dN); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
}
function shadow(c) {      // 近處的獸投真的影子（最粗的那一級）
  const L = live(), q = Q[qn()]; if (!L || !G.ok || !q.sh || c.low || c.i > 1) return; const cm = S.cam.pos, X = L.x, Y = L.y, Z = L.z, R = q.sh, num = [0, 0, 0, 0], ls = []; let a = 0;
  for (let k = 0; k < 4; k++) { const kd = G.kits[k]; if (!kd || !kd.gl) continue; const f = a; for (let i = 0; i < H.n && a < 128; i++) { if (A.kind[i] !== k || A.fade[i] < .5) continue; const x = A.x[i] + X, y = A.y[i] + Y, z = A.z[i] + Z; if (hyp(x - cm[0], y - cm[1], z - cm[2]) > R || c.vis && !c.vis(x, y + .7, z, 1.5)) continue; write(SN, a++ * NI, i, X, Y, Z); } if (a > f) ls.push([kd, f, a - f]); }
  if (!a) return; if (!pD) { pD = XX.depthProg(DVS, 'herdDepth'); } gl.useProgram(pD); gl.uniform1i(pD.u('hdB'), BU); setCommon(pD); gl.bindBuffer(gl.ARRAY_BUFFER, sBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, SN, 0, a * NI);
  for (const [kd, f, n] of ls) { bind(kd, pD); gl.bindVertexArray(kd.gl.sva); inst(sBuf, f); const r = kd.M.lods[c.i ? 3 : 2].solid; gl.drawElementsInstanced(gl.TRIANGLES, r[1], kd.gl.it, r[0] * kd.gl.is, n); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
}
for (const [l, f, n] of [['draw', draw, 'shouchaoHerd'], ['drawFx', drawFx, 'shouchaoHerdFx'], ['drawShadow', shadow, 'shouchaoHerdSh']]) { const g = function (a) { if (!H.live || H.dead) return; return f(a); }; g.modi = true; g.label = n; (XX[l] = XX[l] || []).push(g); }
G.init = init; G.stat = () => ({ tris: Math.round(G.tris), draws: G.draws, x: G.nX, vis: G.vis, lod: Array.from(G.lodN) });
