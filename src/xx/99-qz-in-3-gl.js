// 99-qz-in-3-gl.js — 室內空間引擎（三）：繪製。同樣的物件一次畫完（instancing）、看不到的不畫、近牆切到牆腳、進屋屋頂散去、擋住主角的東西以網點淡開；
//   窗光、燈光、接觸陰影（一張 0.25 公尺格的光圖，擺東西時重算）；院子邊緣化進雲海或竹林。材質、陰影、天光都用遊戲原有的。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, K = XX && XX.qzKit; if (!IN || !K) return;
const hyp = Math.hypot, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const P = S.player, M = K.M, STR = K.STR, cam = S.cam, CUT = IN.CUT = .46;
const GL = IN.gl = { stats: { draws: 0, tris: 0, inst: 0, shTris: 0, meshes: 0, mb: 0 }, on: false };

// ---- 著色器 --------------------------------------------------------------------------------------------------------------
const VS = lite => K.VS.replace('flat out float vK;', 'layout(location=5) in vec4 aI;layout(location=6) in vec4 aJ;layout(location=7) in vec4 aS;flat out float vK;out vec4 vJ;out float vH;\n' + (lite ? XL.VS : ''))
  .replace('vec3 p=aP,n=od(aNT.xy)', 'vec3 p=aP*vec3(aS.x,aS.y,aS.x),n=od(aNT.xy)')
  .replace(/if\(uAt\.w!=0\.\|\|uAt\.x!=0\.\)\{.*?\}\n/s, '{float c=cos(aI.w),s=sin(aI.w);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vH=p.y;p=R*p+aI.xyz;n=R*n;t=R*t;}\n')
  .replace('vX=aX;', 'vX=aX;vX.z=fract(aX.z+aS.w);vJ=aJ;vC*=aS.z;' + (lite ? 'xlFar(p,n);' : ''));
// 雲海、竹林、白紙：由鏡頭穿過這一點看到的遠處；背景與院子邊緣用同一個函式，所以接得起來
const BK = `uniform vec4 uBd;uniform vec4 uBt;uniform vec3 uBa;   // uBa: 外面的天光（uAmb 在夜裡加了燈）； uBd: 地面高、種類、時間、夜；uBt: 房間原點、燈
float bf(vec2 p){float a=.5,s=0.;for(int i=0;i<4+min(int(uBd.w),0);i++){s+=a*vnoise(p);p=mat2(1.62,-1.18,1.18,1.62)*p+3.7;a*=.5;}return s;}
vec3 bk(vec3 p){vec3 r=normalize(p-uCam);vec2 g=uCam.xz-uBt.xy,h=r.xz/min(r.y,-.05);float K1=uBd.x-14.-uCam.y,K2=uBd.x-46.-uCam.y;vec2 a=g+h*K1,b=g+h*K2,sd=normalize(uL.xz+1e-3);
 vec3 lt=min(uSunC*.58+uBa*.56,vec3(1.10)),sk=mix(uHor,uZen,.4);float l0=dot(uBa,vec3(.34));vec3 sh=mix(uBa*1.02,sk*l0/max(dot(sk,vec3(.34)),.02)*.92,.55)+uSunC*.10;
 if(uBd.y>1.5&&uBd.y<2.5)return mix(vec3(.80,.77,.70),vec3(.90,.875,.81),bf(a*.05))*(uBa+uSunC*.35)*(.94+.12*vnoise(a*3.1));   // 白紙
 if(uBd.y>.5&&uBd.y<1.5){float c=bf(a*.16),d=vnoise(a*.82+c*1.4),d2=vnoise(a*.82+c*1.4-sd*.3),e=vnoise(a*4.6);vec3 gr=mix(vec3(.11,.19,.12),vec3(.36,.47,.25),smoothstep(.25,.95,c*.55+d*.5))*(.86+.22*e+clamp((d-d2)*1.1,-.22,.3));gr*=uBa*1.2+uSunC*.42;
  float m=smoothstep(.32,.74,bf(b*.035+vec2(uBd.z*.010,uBd.z*.004))+.10);return mix(gr,mix(sh,lt,.55)*vec3(.95,1.,.96),.56+.38*m);}                                      // 竹海與山嵐
 if(uBd.y>3.5)return vec3(.010,.009,.012)+vec3(.020,.017,.018)*bf(a*.11)*bf(a*.03+4.);   // 地底：土和石頭，沒有天
 if(uBd.y>2.5){                                                     // 水鄉：霧裡的鄰家屋頂、菜地、小河、樹影
  float K0=uBd.x-3.-uCam.y;vec2 p0=g+h*K0,c0=p0-8.,q=mat2(.94,-.342,.342,.94)*p0,sz=vec2(15.5,13.5);float e=length(max(abs(c0)-9.,0.)),n0=vnoise(p0*.13+2.),n3=vnoise(p0*1.7)*.6+vnoise(p0*4.1)*.4;
  vec3 li=uBa*1.15+uSunC*.44,gd=mix(vec3(.23,.27,.13),vec3(.40,.36,.22),smoothstep(.35,.7,n0))*(.72+.5*n3);{vec2 f=q/vec2(5.2,3.4),u=fract(f)-.5;if(hash12(floor(f)+9.)>.45)gd=mix(gd,mix(vec3(.30,.36,.13),vec3(.42,.32,.21),hash12(floor(f)))*(.86+.10*sin(q.y*9.)),smoothstep(.5,.42,max(abs(u.x),abs(u.y)))*.5);}
  float rv=abs(q.x+26.+3.*sin(q.y*.11)+1.2*sin(q.y*.31));vec3 c=gd*li;c=mix(c,mix(uHor,uZen,.4)*.62+uSunC*.05,smoothstep(3.1,2.5,rv));
  float tr=smoothstep(.54,.66,vnoise(p0*.38+30.)*.72+n3*.26);c=mix(c,vec3(.13,.19,.10)*(.6+.9*n3)*li,tr*.85);
  vec2 id=floor(q/sz);float r=hash12(id+17.);if(r>.16){vec2 f=q-(id+.5)*sz+(vec2(hash12(id+3.),hash12(id+5.))-.5)*vec2(3.,2.4),hs=vec2(3.6+1.3*r,2.5);if(hash12(id+8.)>.6){f=f.yx;hs.x*=.8;}
   vec2 a2=abs(f)-hs,s2=abs(f-vec2(.7,.9))-hs;a2+=(vnoise(f*1.9+id)-.5)*.5;c*=1.-.40*smoothstep(1.,-.8,max(s2.x,s2.y));float m=smoothstep(.55,-.45,max(a2.x,a2.y)),ln=dot(vec2(0.,sign(f.y)),sd)*.5+.5;
   vec3 rf=mix(vec3(.20,.205,.205),vec3(.33,.27,.18),step(.62,hash12(id+41.)))*(.70+.70*ln)*(.93+.09*sin(f.x*15.))*(.66+.72*n3);rf*=1.-.35*smoothstep(.45,.05,abs(f.y+.25));c=mix(c,rf*li*1.05,m);
   c+=vec3(1.,.52,.18)*uBt.z*.55*exp(-dot(f-vec2(0.,hs.y+.5),f-vec2(0.,hs.y+.5))*.55)*step(.45,hash12(id+31.));}
  float ms=bf(p0*.045+vec2(uBd.z*.012,uBd.z*.005)),mm=clamp(.44+e*.019+(ms-.45)*1.5,.30,1.);return mix(c,mix(sh,lt,.42+.35*ms),mm*mm*(3.-2.*mm)*.96);}
 vec2 q=a*.085+vec2(uBd.z*.0085,uBd.z*.0036);float w=vnoise(q*1.3+7.),w2=vnoise(q*3.1-w*2.);q+=vec2(w,-w)*.60+vec2(w2,w)*.16;float c=bf(q),c2=bf(q+sd*.13);
 c+=(vnoise(q*13.+w*4.)-.5)*.055+(vnoise(q*29.-w2*3.)-.5)*.030;float li=clamp((c-c2)*3.4+.54+(c-.5)*1.5,0.,1.);li=mix(li,smoothstep(.30,.62,li),.45);vec3 col=mix(sh,lt,li*li*(3.-2.*li));
 vec2 u=b*.021+4.3;float rd=1.-abs(vnoise(u)*2.-1.),r2=1.-abs(vnoise(u*2.3+9.)*2.-1.),pk=rd*.62+r2*.30+.10*vnoise(u*9.),pm=smoothstep(.60,.86,pk)*smoothstep(.56,.36,c);   // 雲洞裡露出的青山
 vec3 mt=mix(vec3(.20,.30,.31),vec3(.36,.43,.34),smoothstep(.6,1.,pk))*(uBa*1.1+uSunC*.30)*(.80+.35*vnoise(b*.32));col=mix(col,mix(mt,sh,.36),pm*.80);
 return col*mix(1.,.93,smoothstep(.45,.75,vnoise(q*.6+20.)));}
`;
const CORE = `uniform vec4 uLo;uniform vec4 uRm;uniform sampler2D uLmp;uniform vec4 uHr;uniform float uLk;uniform vec4 uLp[12];uniform vec4 uLc[12];uniform vec4 uLr[12];uniform int uLn;uniform int uLg;uniform float uOn;
float ign(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
float bar(float x,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x));}
// 燈光：漆木紙布都吃得到；牆外的燈不透進來
vec3 lamps(vec3 p,vec3 n,vec3 V,float gl){vec3 s=vec3(0.);for(int i=0;i<12;i++){if(i>=uLn)break;vec3 d=uLp[i].xyz-p;float r=uLp[i].w,q=dot(d,d);if(q>r*r)continue;float l=sqrt(q);d/=max(l,.05);vec4 k=uLr[i];vec2 e=max(k.xy-p.xz,p.xz-k.zw);float in1=1.-smoothstep(-.05,.18,max(e.x,e.y));
  float w=1.-q/(r*r);float nl=max(dot(n,d)*.78+.22,0.);vec3 H=normalize(d+V);float sp=gl>0.?pow(max(dot(n,H),0.),mix(8.,60.,gl))*gl*1.4:0.;s+=uLc[i].rgb*(w*w/(1.+q*.42)*in1*(nl+sp));}return s;}
`;
const FS = lite => `${lite ? '#define LITE 1\n' : ''}${window.XM_GLSL}${lite ? XL.FS : ''}
in vec3 vW;in vec3 vN;in vec3 vT;in vec2 vU;in vec3 vC;in vec4 vX;in vec4 vJ;in float vH;flat in ivec2 vML;out vec4 o;flat in float vK;uniform sampler2D uTxt;
#define vM vML.x
${BK}${CORE}
#ifdef LITE
#define SB .91
XMat tex(int L,vec2 uv,vec2 g1,vec2 g2,vec3 N,vec3 T,vec3 B,float d){XMat m;vec4 a=XM_MEAN[L];bool w=vM<3||vM==15;float v=w?vnoise(uv*vec2(23.,3.7))*.55+vnoise(uv*vec2(5.,2.1))*.45:vnoise(uv*11.)*.45+vnoise(uv.yx*31.)*.55;float q=max(length(g1),length(g2));v=mix(v,.5,smoothstep(w?.012:.02,w?.05:.07,q));m.alb=a.rgb*(w?.82+.36*v:.90+.20*v);m.n=N;m.rough=.8;m.ao=1.;m.h=v;return m;}
XMat blk(int L,vec2 uv,vec2 z,float bo,float J,vec3 N,vec3 T,vec3 B,float d){XMat m;vec4 a=XM_MEAN[L];float r=floor(uv.y/z.y),x=uv.x/z.x+bo*mod(r,2.),c=floor(x);vec2 f=vec2(x-c,uv.y/z.y-r),e=min(f,1.-f)*z;float px=max(length(dFdx(uv)),length(dFdy(uv))),j=(1.-smoothstep(J*.5,J*.5+px*1.5,min(e.x,e.y)))*clamp(J*2.2/(J+px*1.5),.2,1.);m.alb=a.rgb*(.86+.28*hash12(vec2(c,r)+3.1))*(1.-.5*j);m.n=N;m.rough=.8;m.ao=1.-.5*j;m.h=.5;return m;}
#else
#define SB .82
#define tex xmUVg
#define blk xmBlocks
#endif
float h01(vec2 p){return vnoise(p*1.3+vec2(uTime*.10,uTime*.07));}
void main(){float hq=vJ.y;if(vJ.x>0.){vec2 e=(gl_FragCoord.xy-uHr.xy)/uHr.z;e.y*=.82;hq=max(hq,vJ.x*(1.-smoothstep(.45,1.,length(e)))*.94);}if(hq>.004&&ign(gl_FragCoord.xy)<hq)discard;if(vW.y>vJ.z)discard;
 vec3 N=normalize(vN),T=normalize(vT-N*dot(vT,N)+1e-6),B=cross(N,T),Q=cross(dFdx(vW),dFdy(vW));if(dot(N,Q)*dot(Q,uCam-vW)<0.)N=-N;vec3 G=N,V=normalize(uCam-vW);
 float d=distance(uCam,vW)/uLk;int L=vML.y;float sz=XM_SD[L].x,met=0.,ao=vX.x,sd=vX.z,ax=floor(vX.w*255.+.5),glow=0.,gls=0.;vec3 tr=vec3(0.);
 vec2 tu=vU,g1=dFdx(vU),g2=dFdy(vU);if(vM==16){vec3 a=abs(N),wx=dFdx(vW),wy=dFdy(vW);if(a.y>.68){tu=vW.xz;g1=wx.xz;g2=wy.xz;T=vec3(1.,0.,0.);B=vec3(0.,0.,1.);}else if(a.x>a.z){tu=vW.zy;g1=wx.zy;g2=wy.zy;T=vec3(0.,0.,1.);B=vec3(0.,1.,0.);}else{tu=vW.xy;g1=wx.xy;g2=wy.xy;T=vec3(1.,0.,0.);B=vec3(0.,1.,0.);}tu*=.8;g1*=.8;g2*=.8;T=normalize(T-N*dot(N,T));B=normalize(B-N*dot(N,B));}   // 山石：照著面的方向貼，斜坡上不拉長
float px=max(length(g1),length(g2));
 vec4 lm=texture(uLmp,(vW.xz+G.xz*.22-uLo.xy)/uLo.zw);float ind=lm.b,fh=vW.y-uRm.w-lm.a*2.;   // 天光、接觸、室內、離地高
 float edge=0.;{vec2 q=vW.xz-uRm.xy,z=uLo.zw-8.;float bd=abs(uRm.z),fd=uRm.z<0.?bd:0.;q=max(vec2(-q.x-fd,-q.y-bd),vec2(q.x-z.x-bd,q.y-z.y-fd));float e=length(max(q,0.));   // uRm.z 是負的：四面都是雲海，幾座峰立在雲裡，遠的、低的化進雲
 if(uRm.z<0.){float dn=uRm.w-vW.y;edge=smoothstep(4.2,9.5,dn+(vnoise(vW.xz*.33+uTime*.03)-.5)*2.6+(vnoise(vW.xz*1.3+vW.y*.6)-.5)*1.1);}   // uRm.z：後面兩邊（山壁）多留幾公尺才化開
 if(e>0.)edge=smoothstep(.15,3.3,e+(vnoise(vW.xz*.8+3.)-.5)*1.7*smoothstep(0.,.8,e)+(vnoise(vW.xz*3.7)-.5)*.5*smoothstep(0.,.6,e));edge=max(edge,smoothstep(2.7,3.7,e));}
 if(edge>.45+.54*ign(gl_FragCoord.xy))discard;   // 化進遠景的地不留深度，後製才不會在地的邊上切出一條線
 XMat m;bool gr=vM==22&&ax>.5;float gm=0.;   // 山壁頂上：岩與草的邊界每一點自己決定，不照三角形的邊
 if(vM==16&&ax>8.){gm=vX.w+(vnoise(vW.xz*1.9+vW.y)*.45+vnoise(vW.xz*7.3-vW.y*2.)*.55-.5)*.5;if(gm>.5){gr=true;ax=1.;tu=vW.xz;g1=dFdx(vW).xz;g2=dFdy(vW).xz;T=normalize(vec3(1.,0.,0.)-N*N.x);B=cross(N,T);}}
 int LT=gr&&ax<1.5?uLg:L;
 if(vM==7||vM==16||vM==28||vM==11||gr){
#ifndef LITE
 xmEye=V;
#endif
 }
 if(vM==8||vM==9){bool as=vM==8;   // 砌石與鋪地共用一次 blk：在 Windows 上每多寫一次，編譯多十秒
  m=blk(L,vU+sd*(as?vec2(7.,0.):vec2(3.,5.)),ax<.5?(as?vec2(.92,.34):vec2(.84,.52)):ax<1.5?(as?vec2(1.5,.62):vec2(.40,.40)):(as?vec2(.62,.24):vec2(.60,.60)),!as&&ax>1.5?0.:.5,as?.010:.012,N,T,B,d);}
 else{sz=XM_SD[LT].x;vec2 k=vec2(1./sz);if(vM>=3&&vM<=5)k*=vec2(.27,1.);if(vM==13)k*=.8;m=tex(LT,tu*k+(vM==7||gr?vec2(0.):vM==1?floor(sd*64.)*vec2(.125,.37):sd*vec2(7.13,3.71)),g1*k,g2*k,N,T,B,d);}
 vec3 alb=m.alb*vC;float rough=m.rough;vec3 n=m.n;ao*=m.ao;
 float n1=vnoise(vW.xz*.7+vW.y*.5+sd*9.),n2=vnoise(vU*vec2(5.,1.1)+sd*37.);
 if(vM==0||vM==1){                                               // 屋裡的木頭上過油、常擦：不泛灰，稍有光；屋外的才風化
  alb*=.88+.24*hash12(vec2(floor(sd*255.),3.))+.10*(n1-.5);alb=mix(alb,vec3(dot(alb,vec3(.3,.55,.15)))*vec3(1.16,1.0,.80),.35);float w=(1.-ind)*smoothstep(.35,.95,ao)*smoothstep(.35,.8,n1);alb=mix(alb,vec3(dot(alb,vec3(.33)))*vec3(1.05,1.03,.98),.32*w);
  if(vM==1&&G.y>.9&&ax>.5){float wr=smoothstep(.3,.8,n1*.6+vnoise(vW.xz*2.1)*.4);rough=mix(.40,.58,wr);alb*=mix(vec3(.90,.86,.82),vec3(1.04,1.02,1.),wr);gls=.55*(1.-wr*.5)*ind;}else{rough=min(rough,.66);gls=.12;}}
 else if(vM==2){float wr=smoothstep(.70,.94,n1*.55+m.h*.2+n2*.35)*(1.-.6*ind);alb=mix(alb*(.86+.24*n1),vec3(.36,.29,.22)*(.7+.6*m.h),wr*.5);rough=mix(min(rough,.36),.85,wr);gls=.8*(1.-wr);}
 else if(vM>=3&&vM<=5){                                          // 瓦
  float row=floor(vU.x),fx=vU.x-row-.5,rib=vM==5?1.:0.,cs=.21,s2=hash12(vec2(row,sd*31.+3.)),k=1.-smoothstep(.16,.55,max(abs(g1.x),abs(g2.x))),kv=1.-smoothstep(.05,.17,max(abs(g1.y),abs(g2.y))),a=abs(fx),on=vM==3?1.-smoothstep(.255,.285,a):rib,cv=vU.y/cs+(on>.5?0.:.5)+(s2-.5)*.22,cid=floor(cv),fc=cv-cid,h=hash12(vec2(row*2.+on,cid)+sd*17.);
  if(vM==3){float cu=on>.5?fx/.27:sign(fx)*(a-.5)/.23*.75;n=normalize(n+T*cu*1.15*k);ao*=mix(1.,on>.5?1.-.30*smoothstep(.16,.27,a):.50+.30*smoothstep(.29,.5,a),k)*mix(.82,1.,k);}
  else if(vM==4){float q=fx<0.?fx+.5:fx-.5;n=normalize(n+T*q/.23*.75*k);ao*=mix(.86,.52+.42*smoothstep(.28,.5,a),k);}
  float lip=1.-smoothstep(.0,.16,fc);n=normalize(n-B*(lip*.55-.10)*kv);ao*=1.-.50*kv*smoothstep(.80,1.,fc);alb*=mix(1.,.74+.44*h,.35+.4*k*kv)*(1.+.12*lip*kv);
  float ms=smoothstep(.55,.85,vnoise(vW.xz*.55+sd*20.)*.62+vnoise(vW.xz*2.3)*.30+(on>.5?0.:.10));alb=mix(alb,vec3(.235,.255,.125)*(.75+.6*m.h),ms*.5);rough=mix(rough,.97,ms);}
 else if(vM==6){                                                // 粉牆：屋裡乾淨、下緣略舊；屋外有雨痕
  float st=vnoise(vec2(vU.x*3.7+sd*50.,vU.y*.16))*.6+n1*.4,H=max(vU.y,0.),dt=(1.-ind)*smoothstep(.45,.9,st)*.45+exp(-H*2.4)*(.22+.35*n2);alb*=mix(vec3(1.),vec3(.66,.61,.53),clamp(dt,0.,1.)*.8)*(.90+.14*n1);alb=mix(alb,XM_MEAN[L].rgb*vC*.97,.55*ind);}
 else if(vM==7){float eff=smoothstep(.55,.8,n1*.6+vnoise(vU*vec2(1.3,3.)+sd*9.)*.4);alb=mix(alb,vec3(.62,.60,.55)*(.8+.4*m.h),eff*.22);alb=mix(alb,vec3(.22,.24,.14),exp(-max(vU.y,0.)*2.)*smoothstep(.4,.8,n1)*.45*(1.-ind));}
 else if(vM==16&&!gr){vec3 me=XM_MEAN[L].rgb*vC;float w2=vnoise(vW.xz*2.3+vW.y*.7),ly=vW.y*1.15+vnoise(vW.xz*.42)*1.1,st=vnoise(vec2(ly*2.3,3.))*.55+vnoise(vec2(ly*6.1+w2*.9,9.))*.45,al=dot(vW.xz,abs(N.x)>abs(N.z)?vec2(.2,1.):vec2(1.,.2)),wl=1.-smoothstep(.02,.07,px);
  float jt=abs(vnoise(vec2(al*.85+w2*.5,vW.y*.30+3.))*2.-1.),bg=smoothstep(.34,.66,vnoise(vec2(al*.55,vW.y*.42)+5.));   // 稀疏的直裂縫、大塊的明暗
  alb=mix(max(alb,me*.44),me,.24)*mix(SB,2.-SB-.02,smoothstep(.25,.75,st))*mix(vec3(.90,.95,1.03),vec3(1.07,1.,.89),smoothstep(.3,.7,vnoise(vW.xz*.5+vW.y*.35)))*mix(.84,1.12,bg)*mix(1.,.80+.40*vnoise(vec2(al*11.,vW.y*15.)),wl);
  float ck=(1.-smoothstep(.0,.055,jt))*.38*(1.-ind)*smoothstep(.35,.6,vnoise(vW.xz*.9+vW.y));alb*=1.-ck;ao=mix(ao,vX.x,.45)*(1.-.35*ck);float lp=smoothstep(.33,.5,gm);alb=mix(alb,vec3(.20,.19,.11)*(.55+.9*m.h),lp*.8);ao*=1.-.3*lp;}   // 岩：一層一層的石理，裂縫不死黑；快到草皮的邊上轉成泥與苔，不留一圈白邊
 else if(vM==8||vM==9||vM==26||vM==28){if(vM==26){float jd=smoothstep(1.02,1.16,vC.b);alb=mix(alb,XM_MEAN[L].rgb*vC*(.95+.10*n1),.68*jd);n=normalize(mix(n,N,.55*jd));rough=mix(rough,.52,jd*.7);}float ms=smoothstep(.50,.80,n1*.6+vnoise(vW.xz*4.+vW.y*3.)*.4)*(1.-ind);alb=mix(alb,vec3(.27,.29,.16)*(.7+.6*m.h),ms*.42);rough=mix(rough,.96,ms);if(vM==9&&ind>.5){rough=.5;gls=.3;}}
 else if(vM==10){alb=vC*vec3(.46,.385,.285)*(.80+.4*m.h)*(.88+.24*n1);float lf=vU.y/.125+.35*n2,fl=fract(lf);ao*=mix(1.,.76+.24*smoothstep(0.,.12,fl)*(1.-smoothstep(.88,1.,fl)),1.-smoothstep(.02,.07,px));}
 else if(vM==11||vM==27){float fl=fract(vU.y/.34+.3*vnoise(vU*vec2(2.1,.6)+sd*7.)),k=1.-smoothstep(.05,.2,px);if(vM==11){ao*=mix(.92,.62+.38*smoothstep(1.,.72,fl),k);alb*=.86+.24*(1.-fl)*k+.1*(1.-k);}alb*=mix(vec3(1.10,1.05,.92),vec3(.84),smoothstep(.30,.75,n1)*.7*(1.-.6*ind));}
 else if(vM==12){float pn=.94+.10*vnoise(vU*9.+sd*50.);alb=vC*vec3(.80,.74,.60)*pn*(.85+.2*m.h);rough=.9;glow=1.;tr=alb*.9;}
 else if(vM==13||vM==29){                                         // 布：褶、織紋、鑲邊
  float cr=floor(vU.x*380.)+floor(vU.y*380.),wk=1.-smoothstep(.0005,.0016,px);if(wk>0.){vec2 q=fract(vU*380.)-.5;alb*=1.-.3*wk*abs(mod(cr,2.)>.5?q.x:q.y)*2.;}float fo=vU.x*6.5+sd*40.+1.1*sin(vU.y*1.3+sd*9.);if(ax<.5||vM==29){n=normalize(n+T*cos(fo)*.16);ao*=1.-.12*(.5-.5*sin(fo));}
  alb=vC*mix(vec3(.62),m.alb/max(dot(m.alb,vec3(.33)),.05)*.62,.5)*(.78+.34*m.h)*(.92+.16*n1);rough=.88;if(ax>.5&&vM==13){alb=vC*(.80+.12*n1);}tr=alb*.35;}
 else if(vM==30){alb=vC*(.80+.35*n1)*mix(1.,.55+.9*vnoise(vec2(vW.x*6.1+vW.y*4.3,vW.z*6.7-vW.y*5.1)),1.-smoothstep(.04,.16,px));rough=.6;n=normalize(N+.25*(vnoise(vW.xz*31.+vW.y*17.)-.5));if(ax>.5){n=normalize(mix(n,vec3(0.,1.,0.),.62));alb*=mix(.52,1.18,clamp(vH*4.5,0.,1.))*mix(vec3(.84,.88,.90),vec3(1.06,1.0,.88),vnoise(vW.xz*.45+4.));}ao=mix(ao,1.,.25);tr=alb*vec3(1.05,1.15,.45);}
 else if(vM==31){vec2 q=vW.xz,e=vec2(.10,0.);float t=uTime*.35;
#define WV(p) (vnoise(p*2.7+vec2(t,t*.6))*.6+vnoise(p*7.9-vec2(t*1.3,-t))*.28)
  if(ax>3.5){float a=vU.y,w=vU.x*7.+.5*sin(a*1.9+uTime*.4),f=vnoise(vec2(w*.9,a*1.3-uTime*.95))*.58+vnoise(vec2(w*2.1,a*3.1-uTime*1.75))*.42,sk=smoothstep(.56,.80,f),sd2=smoothstep(.105,.16,abs(vU.x));vec2 g=vec2(w*1.15,a*2.4-uTime*1.05),gi=floor(g);float gh=hash12(gi),gt=step(.72,gh)*exp(-dot(fract(g)-.5,fract(g)-.5)*mix(26.,60.,fract(gh*7.)));   // aux 4：靈渠，水往 v 的方向流；vX.y 靈光多亮
   alb=mix(vC*mix(.26,.66,f),mix(vC,vec3(.86,.92,.90),.40)*.86,clamp(sk*.40+sd2*f*.42,0.,1.));glow=vX.y*(.52+.62*sk+4.4*gt)*mix(1.9,.26,clamp(dot(uAmb,vec3(.5))+dot(uSunC,vec3(.33))*max(uL.y,0.),0.,1.));rough=.12;gls=1.;float f1=vnoise(vec2(w*2.1+.35,a*3.1-uTime*1.75));n=normalize(N+T*(f-.5)*.55+B*(f1-f)*.35);}
  else if(ax>2.5){float r=length(vU),k0=fract(uTime*.55),k1=fract(k0+.5);vec2 u0=vU*(1.3-.5*k0),u1=vU*(1.3-.5*k1);float f=mix(vnoise(u0*6.+3.)*.55+vnoise(u0*15.)*.45,vnoise(u1*6.+9.)*.55+vnoise(u1*15.+4.)*.45,abs(k0*2.-1.));if(f<.20+r*.52)discard;alb=mix(vec3(.50,.64,.65),vec3(.80,.86,.87),smoothstep(.0,.20,f-.20-r*.52));rough=.6;n=normalize(vec3(f-.5,2.,.5-f));tr=alb*.3;}   // aux 3：瀑布腳下的白沫
  else if(ax>1.5){float w=vU.x*9.+.8*sin(vU.y*1.7),f=vnoise(vec2(w,vU.y*.50+uTime*1.5))*.46+vnoise(vec2(w*2.7,vU.y*1.2+uTime*3.1))*.34+vnoise(vec2(w*.4+3.,vU.y*2.6+uTime*3.8))*.20,eg=vX.y;   // aux 2：瀑布，一縷一縷往下落，縷與縷之間看得見岩
   if(f<.24+.34*smoothstep(.35,1.,eg))discard;alb=mix(vC*vec3(.42,.50,.52),vec3(.74,.80,.81),smoothstep(.36,.74,f+.16*smoothstep(1.1,0.,vH)))*mix(.82,1.,smoothstep(.3,.6,vnoise(vec2(w*5.,vU.y*2.+uTime*4.))));rough=.32;n=normalize(N+T*(f-.5)*1.5);tr=alb*.45;}
  else{float h0=WV(q);n=normalize(vec3((h0-WV(q+e))*.62,1.,(h0-WV(q+e.yx))*.62));float dp=vnoise(q*.55+3.)*.6+vnoise(q*1.7)*.4,cb=smoothstep(.45,.62,vnoise(q*4.6+7.));alb=vC*mix(.62,1.75,smoothstep(.28,.75,dp))*(1.+.35*cb*smoothstep(.45,.75,dp));   // 深淺、水底的卵石
   float c1=1.-abs(vnoise(q*3.1+vec2(t*1.1,-t*.7)+h0*.9)*2.-1.),c2=1.-abs(vnoise(q*3.9-vec2(t*.8,t*.9)+h0*.7)*2.-1.);alb+=vC*vec3(1.6,1.5,1.1)*pow(min(c1,c2),7.)*smoothstep(.30,.6,dp);rough=.10;gls=1.;}}
 else if(vM==14||vM==25){
#ifndef LITE
  met=xmMetal(L,m);
#else
  met=.0;
#endif
  gls=.8;}
 else if(vM==15){float nd=vU.y/.33+sd*5.,fn=abs(fract(nd)-.5),k=1.-smoothstep(.01,.05,px);alb=mix(alb*vec3(1.15,1.02,.95),vec3(.44,.385,.285)*(.8+.4*m.h),ax>.5?.12:.62);alb*=1.-.35*smoothstep(.46,.49,fn)*k;gls=.35;}
 else if(vM==17){glow=1.;alb=vC*.8;if(ax>.5){float f=vX.w,q=vnoise(vec2(vU.x*7.+sd*9.,vU.y*5.-uTime*3.6))*.65+vnoise(vec2(vU.x*17.,vU.y*11.-uTime*7.))*.35;if(q<f*1.05-.06)discard;glow=.75+.9*(q-f);}}
 else if(vM==18){alb=vC*.10;rough=1.;n=N;}
 else if(vM==19){vec2 q=vU/.055,c=floor(q),f=fract(q)-.5;float od=mod(c.x+c.y,2.),k=1.-smoothstep(.10,.45,px/.055),s=od>.5?f.y:f.x;n=normalize(N+(od>.5?B:T)*s*.9*k);ao*=mix(.9,.66+.34*smoothstep(.5,.34,max(abs(f.x),abs(f.y))),k);alb=vC*vec3(.56,.50,.375)*(.84+.24*hash12(c+sd*9.)*k+.12*(1.-k))*(.88+.2*n1);rough=.8;}
 else if(vM==20){int w=int(ax+.5);vec2 c=vec2(float(w&7),9.-float(w>>3)),q=clamp(vU,.02,.98);float t=textureGrad(uTxt,(c+q)/vec2(8.,10.),g1/vec2(8.,10.),g2/vec2(8.,10.)).r;t=smoothstep(.35,.62,t);bool gd=sd>.5;if(t<.25)discard;alb=mix(alb,gd?vec3(.80,.60,.24):vec3(.07,.06,.055),t);rough=gd?.42:.75;met=gd?t*.6:0.;}
 else if(vM==21){alb=vC*.92*(.95+.1*n1);rough=.20+.12*n1;n=N;gls=.9;}
 else if(vM==22||gr){
  if(ax>.5&&ax<1.5){float g=vnoise(vW.xz*.42+5.)*.6+vnoise(vW.xz*1.9)*.4,bare=smoothstep(.66,.86,vnoise(vW.xz*.33+11.)*.6+vnoise(vW.xz*2.3+3.)*.4)*.8;vec3 gc=mix(vec3(.185,.225,.105),vec3(.375,.385,.185),smoothstep(.2,.85,g))*(.74+.50*m.h);alb=mix(gc,vec3(.42,.345,.245)*(.7+.5*m.h),bare);rough=.95;if(vM==16)ao*=.62+.38*smoothstep(.5,.72,gm);}
  else if(ax>1.5)alb=vC*(ax<2.5?vec3(.47,.40,.30):ax<3.5?vec3(.66,.60,.49):vec3(.88,.91,.95))*(.78+.4*m.h)*(.92+.16*n1);
  else alb=vC*mix(m.alb/XM_MEAN[L].rgb,vec3(1.),.35)*.6;}
 if(vM==24){float a=px*.7,b;vec2 q=vU;if(ax<.5)b=max(bar(fract(q.x/.115)-.5,.13,a/.115),bar(fract(q.y/.62)-.5,.035,a/.62));else if(ax<1.5)b=max(bar(fract(q.x/.15)-.5,.12,a/.15),bar(fract(q.y/.15)-.5,.12,a/.15));else{vec2 r=vec2(q.x+q.y,q.x-q.y)/.21;b=max(bar(fract(r.x)-.5,.09,a/.21),bar(fract(r.y)-.5,.09,a/.21));}b=mix(b,ax<.5?.30:.40,smoothstep(.03,.09,px));glow=1.-b;alb=mix(vec3(.80,.74,.60)*.8,alb,b);rough=mix(.9,rough,b);}   // 遠看的窗格：畫在一個面上
 if(vJ.w>1.)alb=mix(alb*1.12,vec3(.96,.74,.36),.34*(vJ.w-1.));else if(vJ.w>0.)alb=mix(alb,vec3(.30,.62,.42),.45*vJ.w);else if(vJ.w<0.)alb=mix(alb,vec3(.78,.24,.18),-.55*vJ.w);
 // 貼地：靠近地面與牆角的地方暗一分
 float low=1.-smoothstep(0.,.42,max(fh,0.)),ct=mix(1.,lm.g,G.y>.6?1.-smoothstep(.02,.30,fh):low*.55);ao*=ct;if(G.y<.6)ao*=1.-.30*low*low;
 float sky=mix(1.,lm.r,ind);ao*=sky;
#ifdef LITE
 float sh=xlSh(vW,G,tr.r>0.);vec3 c=xlLit(alb,n,ao,sh,tr);
#else
 float sh=treeSh(vW,G);vec3 c=xmCore(alb,n,V,vW,rough,tr.r>0.?0.:met,ao,sh,max(tr,vec3(0.)));
#endif
 c*=mix(vec3(1.),vec3(1.06,1.005,.92),ind*.8);                    // 木屋裡彈回來的光偏暖
 float fr=pow(1.-max(dot(n,V),0.),3.);if(gls>0.)c+=(uAmb*.5+uHor*.25)*gls*(.035+.30*fr)*sky*ct;
 vec3 lp=lamps(vW,n,V,gls);vec3 a2=alb*alb+.0015;c=sqrt(c*c+a2*lp*mix(1.,ct*min(1.,vX.x+.25),.8));
 if(vM==12){float day=dot(uAmb,vec3(.34))+.6*dot(uSunC,vec3(.33))*max(uL.y,0.);bool inside=ind>.5;c=inside?mix(c,alb*vec3(1.16,1.10,.97)*(uAmb*.75+uSunC*.52),.72):sqrt(c*c+vec3(1.,.55,.20)*uOn*uOn*.55);}
 else if(vM==24){bool inside=ind>.5;c=inside?mix(c,vec3(.80,.74,.60)*.9*(uAmb*.75+uSunC*.52),.72*glow):sqrt(c*c+vec3(1.,.55,.20)*uOn*uOn*.55*glow*glow);}
 else if(vM==17)c=ax>.5?mix(vec3(1.05,.36,.07),vec3(1.15,.86,.42),clamp(glow*1.1-.45,0.,1.))*(.35+.8*vK):sqrt(c*c+vC*vC*vec3(1.,.66,.30)*(.10+1.75*vK*vK)*(.72+.28*clamp(dot(N,V),0.,1.)));
 if(vM==31&&ax>3.5){vec3 R=reflect(-V,n);R.y=abs(R.y);c=mix(c,mix(uZen,uHor,.45)+uSunC*.06,.10+.45*pow(1.-max(dot(n,V),0.),3.));c=sqrt(c*c+vC*vC*glow*glow*1.4+vC*glow*.05);}
 if(vM==31&&ax<1.5){vec3 R=reflect(-V,n);R.y=abs(R.y);vec2 cq=R.xz/max(R.y,.25);float cl=smoothstep(.42,.74,vnoise(cq*1.9+vW.xz*.16+uTime*.012)*.65+vnoise(cq*4.7+vW.xz*.4)*.35);vec3 sk=mix(mix(uZen,uHor,.30),uHor*1.06+uSunC*.10,cl);   // 水面映著天與雲，日光碎成金鱗
  c=mix(c,sk*vec3(.80,.86,.80),.20+.62*pow(1.-max(dot(n,V),0.),3.));vec2 gq=vW.xz*24.,gi=floor(gq);float gh=hash12(gi),tw=pow(max(sin(uTime*(1.3+2.*gh)+gh*40.),0.),6.);c+=(uSunC*.9+uAmb*.25)*tw*step(.86,gh)*exp(-dot(fract(gq)-.5,fract(gq)-.5)*26.)*smoothstep(.42,.66,h01(vW.xz))*(1.-smoothstep(.03,.09,px));}
 if(edge>0.)c=mix(c,bk(vW),edge);
 o=vec4(c,1.);}`;
const BGV = `layout(location=0) in vec2 aP;out vec2 vS;void main(){vS=aP;gl_Position=vec4(aP,1.,1.);}`, BGF = () => `in vec2 vS;out vec4 o;uniform mat4 uInv;${BK}void main(){vec4 a=uInv*vec4(vS,.5,1.);o=vec4(bk(a.xyz/a.w),1.);}`;
// 窗裡進來的光：地上一片帶格影的亮（乘在地板上），空中幾片淡淡的光幕
const WV = `layout(location=0) in vec3 aP;layout(location=1) in vec4 aQ;layout(location=2) in vec4 aR;out vec4 vQ;out vec3 vP;flat out vec4 vR;void main(){vQ=aQ;vP=aP;vR=aR;gl_Position=uVP*vec4(aP,1.);}`;
const WF = `in vec4 vQ;in vec3 vP;flat in vec4 vR;out vec4 o;uniform vec3 uCol;void main(){vec2 e=max(vR.xy-vP.xz,vP.xz-vR.zw);if(max(e.x,e.y)>-.12)discard;float k=vQ.w;if(vQ.z<1.5){vec2 a=min(vQ.xy,1.-vQ.xy),s=vec2(.05+.05*vQ.y,.10);k*=smoothstep(0.,s.x,a.x)*smoothstep(0.,s.y,a.y);vec2 g=abs(fract(vQ.xy*vec2(6.,5.))-.5);float b=smoothstep(.30,.48,max(g.x,g.y));k*=1.-.62*b*(1.-.55*vQ.y);k*=.55+.45*vnoise(vP.xz*1.3+uTime*.05);}else{k*=pow(1.-vQ.x,1.4)*smoothstep(0.,.08,vQ.x)*(.6+.8*vnoise(vP.xz*2.1+vec2(vP.y*2.-uTime*.10,uTime*.06)));}o=vec4(uCol*k,1.);}`;
const HV = `layout(location=0) in vec2 aP;uniform vec4 uLp[12];uniform vec4 uLc[12];uniform float uAs;out vec2 vQ;out vec3 vL;void main(){int i=gl_InstanceID;vec3 c=uLp[i].xyz;c+=normalize(uCam-c)*.35;vec4 p=uVP*vec4(c,1.);vec2 q=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);vQ=q;vL=uLc[i].rgb;p.xy+=q*vec2(uAs,1.)*uLc[i].w;gl_Position=p;}`, HF = `in vec2 vQ;in vec3 vL;out vec4 o;void main(){float d=length(vQ);if(d>1.)discard;o=vec4(vL*(pow(1.-d,2.6)*.10+pow(1.-d,8.)*.20),1.);}`;

// 程式：要用的才編譯；還沒好就用已經有的那支頂著
const src = { f: () => [VS(false), FS(false)], l: () => [VS(true), FS(true)] }, PR = {}, WT = {}, SC = {};
const code = k => SC[k] || (SC[k] = k.length > 1 ? [code(k[0])[0], XL.solid(code(k[0])[1])] : src[k]());
const want = () => XL.on('mat') ? 'l' : 'f';
function init(p) { gl.useProgram(p); gl.uniform1iv(p.u('uLY'), K.LY.map(n => XM_BAKE.L[n])); gl.uniform1i(p.u('uTxt'), 7); gl.uniform1i(p.u('uLmp'), 18); gl.uniform1i(p.u('uLg'), XM_BAKE.L.GRASS_GROUND); return p; }
const got = k => { if (PR[k]) return PR[k]; const w = WT[k] || (WT[k] = progLate(...code(k))); if (!w()) return null; try { PR[k] = init(program(...code(k), 'interior' + k)); } catch (e) { XX.logErr('interior:gl', e); if (k !== 'f') PR[k] = PR.f || null; } return PR[k]; };
function prog(solid) { const b = want(), k = b + (solid ? 's' : ''); return got(k) || PR[b] || got(b) || PR[b === 'l' ? 'f' : 'l'] || (PR[b] = init(program(...code(b), 'interior' + b))); }
let bg = null, halo = null, beam = null, dep = null; const W1 = {};
const late = (k, a, n) => { const w = W1[k] || (W1[k] = progLate(...a)); return w() ? program(...a, n) : null; };
IN._on.push({ near() { prewarm(); }, ready() { prewarm(); return !!(got(want()) && bg && dep); } });
function prewarm() { K.early(); got(want()); if (PR[want()]) got(want() + 's'); if (!bg) bg = late('bg', [BGV, BGF()], 'interiorBg'); if (!dep) dep = XX.depthProg(VS(false), 'interiorSh'); if (!halo) halo = late('halo', [HV, HF], 'interiorHalo'); if (!beam) beam = late('beam', [WV, WF], 'interiorBeam'); }

// ---- 網格：依用途把三角形排成 [紙] [實心] [葉] [字、火]；不透光的＝實心＋葉 ----------------------------------------------------------
let B = null; const SCR = [];
function mesh(fn, lod, keep, tile) {      // tile：大件（場景、地面）照這麼大的方格把三角形排在一起，出了畫面的那幾格不畫
  const b = B && !B.busy ? B : new K.Bld(1 << 14); B = B || b; b.busy = true; b.reset(); b.lod = lod || 0; b.ca = 255; b.cl = 0; b.cw = 0; b.ck = 0; try { fn(b, b.lod); } catch (e) { XX.logErr('interior:mesh', e); } while (b.st.length) b.pop(); b.busy = false; if (!b.ni) return null;
  const n = b.ni, ix = b.ix, T = [[], [], [], []]; let r2 = 0, y1 = -1e9, y0 = 1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i += 3) { const m = b.u8[ix[i] * STR + 23] & 31; T[m === M.PAPER || m === M.LATT ? 0 : m === M.LEAF || m === M.FLAG9 ? 2 : m === M.TEXT || m === M.GLOW || m === M.POND && b.u8[ix[i] * STR + 27] > 1 ? 3 : 1].push(ix[i], ix[i + 1], ix[i + 2]); }
  const TL = tile ? tiles(b, T, tile) : null, A = T[0].concat(T[1], T[2], T[3]); for (let i = 0; i < n; i++) ix[i] = A[i]; for (let i = 0; i < b.nv; i++) { const x = b.f[i * 7], y = b.f[i * 7 + 1], z = b.f[i * 7 + 2]; if (!(x + y + z < 1e9)) { b.f[i * 7] = b.f[i * 7 + 1] = b.f[i * 7 + 2] = 0; continue; } r2 = Math.max(r2, x * x + z * z); y1 = Math.max(y1, y); y0 = Math.min(y0, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const m = K.upload(b); m.p = T[0].length; m.s = T[1].length; m.l = T[2].length; m.h = T[3].length; m.r = Math.sqrt(r2); m.top = y1; m.y0 = y0; m.box = [x0, z0, x1, z1]; m.T = TL; m.vi = inst(m); if (keep) { m.cv = b.u8.slice(0, b.nv * STR); m.ci = b.ix.slice(0, n); m.nv = b.nv; } GL.stats.mb += m.bytes / 1048576; return m;
}
// 每段（紙、實心、葉、有洞）裡照方格排：回傳 [{ n: [四段各幾個索引], x, y, z, r }]，各段都照這個次序
function tiles(b, T, z) {
  const f = b.f, G = new Map(); for (let g = 0; g < 4; g++) { const I = T[g]; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 7, c = I[i + 1] * 7, e = I[i + 2] * 7, k = (Math.floor((f[a] + f[c] + f[e]) / 3 / z) + 64) + (Math.floor((f[a + 2] + f[c + 2] + f[e + 2]) / 3 / z) + 64) * 128; let q = G.get(k); if (!q) G.set(k, q = { k, I: [[], [], [], []], b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }); q.I[g].push(I[i], I[i + 1], I[i + 2]); for (const v of [a, c, e]) for (let j = 0; j < 3; j++) { if (f[v + j] < q.b[j]) q.b[j] = f[v + j]; if (f[v + j] > q.b[j + 3]) q.b[j + 3] = f[v + j]; } } }
  const R = [...G.values()].sort((a, c) => a.k - c.k); for (let g = 0; g < 4; g++) { T[g] = []; for (const q of R) for (const v of q.I[g]) T[g].push(v); }
  return R.map(q => ({ n: q.I.map(a => a.length), x: (q.b[0] + q.b[3]) / 2, y: (q.b[1] + q.b[4]) / 2, z: (q.b[2] + q.b[5]) / 2, r: hyp(q.b[3] - q.b[0], q.b[4] - q.b[1], q.b[5] - q.b[2]) / 2 }));
}
let IB = null, D = new Float32Array(12 * 512);
function inst(m) { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); const at = (i, n, t, nm, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, nm, STR, o); }; at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.BYTE, true, 12); at(2, 2, gl.SHORT, true, 16); at(3, 4, gl.UNSIGNED_BYTE, true, 20); at(4, 4, gl.UNSIGNED_BYTE, true, 24); for (let i = 5; i < 8; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.bindVertexArray(null); return v; }
const free = m => { if (!m) return; gl.deleteBuffer(m.vb); gl.deleteBuffer(m.ib); gl.deleteVertexArray(m.vao); gl.deleteVertexArray(m.vi); GL.stats.mb -= m.bytes / 1048576; };
const KM = new Map(); const lodK = () => qName === 'low' ? 1 : 0;
// 一種物件（含樣式）一個網格。kind.lod 1：低畫質用省面的樣子；2：中畫質在 IN.crowd（田很多）時也用，IN.crowd 是 2（多到十七塊）時高畫質用 1、中低畫質用更省的 2，kind.lodx 的在 IN.crowd 是 3（二十三塊以上）時中畫質 3、低畫質 4；3：中畫質給 .5，自己拿捏
// 大院子拉遠看（IN.far）：標了 far 的種類（數字：遠看時用哪一級 lod；再標 farm 的只有中畫質換）、牆、中畫質的屋頂改用省面的那份。一幀最多新做一個，做好以前先用原來的
let FARB = -1; const farBuilt = () => FARB === FRAME_N, farMark = () => { FARB = FRAME_N; };
function farTick() { const R = IN.room, h = IN.view ? IN.view.h : 0, on = !!(R && !XX.ultra() && R.size[0] > 36 && h > (IN.far ? 19 : 21)); IN.far = on; let n = 0; for (const p of [1, 0]) for (const s of SH) { if (!s.mk || (s.kind === 'roof' ? 1 : 0) !== p) continue; if (on && !s.mF && !farBuilt()) { s.mF = s.mk() || s.mN; if (p || ++n > 3) farMark(); } s.m = on && s.mF || s.mN; } }
const freeS = s => { if (s.mF && s.mF !== s.mN) free(s.mF); free(s.mN || s.m); };
// 遠看時一件最多幾個三角形（kind.cap(級)）：又密又多的藥材四十塊田一起熟，光作物就是別的作物三倍。由細到粗收，收到合用就停
function capTo(m, n) { if (!m || !m.cv || m.n / 3 <= n) return m; let s = null; for (const g of [.018, .026, .036, .048, .062, .08, .1, .125]) { s = slim(m, g); if (s.n / 3 <= n) break; } if (!s || !s.n || s.n > m.n * .92) return m; const u = recast(m, s); u.cv = s.cv; u.ci = s.ci; u.nv = s.nv; GL.stats.mb += (u.bytes || 0) / 1048576; free(m); return u; }
function meshOf(o) { const k = o.kind, FL = k.farl && IN.far && IN.crowd > 2 && !o.held ? qName === 'low' ? k.farl : qName === 'med' ? k.farl2 : 0 : 0, L = k.far && IN.far && qName !== 'low' && !o.held && !(k.farm && qName !== 'med' && IN.room.size[0] < 50) ? k.far : FL ? FL : k.lod ? k.lod === 2 && IN.crowd && !XX.ultra() ? IN.crowd > 1 && qName !== 'high' ? IN.crowd > 2 && k.lodx ? qName === 'low' ? 4 : 3 : 2 : qName !== 'high' || IN.crowd > 1 ? 1 : 0 : k.lod === 3 && qName === 'med' ? .5 : lodK() : 0; if (o.m && o.mL === L) return o.m; if (!k.build) return null; const key = o.k + '|' + (k.key ? k.key(o.opt) : (o.opt.v || 0) + (o.opt.size ? '|' + o.opt.size : '')) + '|' + L; let m = KM.get(key); if (m === undefined) { if (IN.far && o.m && (L === k.far || L === FL)) { if (farBuilt()) return o.m; farMark(); } m = k.build ? mesh(b => k.build(b, o.opt, L, IN.kit), L, true, k.tile) : null; if (m && k.cap && L === FL) m = capTo(m, k.cap[qName]); KM.set(key, m); GL.stats.meshes = KM.size; } o.m = m; o.mL = L; return m; }
GL.parts = () => { const g = {}, add = (k, n) => { if (n) g[k] = Math.round((g[k] || 0) + n); }; for (const e of SH) add('殼 ' + e.kind + (e.house == null ? '' : e.house), e.m.T ? e.m.T.reduce((a, t) => a + (t.f === frame ? (t.n[0] + t.n[1] + t.n[2] + t.n[3]) / 3 : 0), 0) : seen(e) && e.fade < 1 ? e.m.n / 3 : 0); for (let i = 0; i < GN; i++) { const q = GR[i], t = TM.indexOf(q.m); let k = t >= 0 ? '草叢' : ''; if (!k) for (const [a, m] of KM) if (m === q.m) { k = a.split('|')[0]; break; } add(k, (q.n + q.hn) * q.m.n / 3); } for (const b of BT) for (const e of b.E) if (e.f === frame && e.on & 1) add('批 ' + e.o.k, (e.n[0] + e.n[1] + e.n[2] + e.n[3]) / 3); return g; };      // 量一量：現在這個畫面各部分的三角形
GL.settle = () => { for (let i = 0; i < 90; i++) { FARB = -1; farTick(); } for (const o of IN.objs) { FARB = -1; meshOf(o); } if (bDirty || bQ !== qName) { bDirty = 1; bWait = 0; } };      // 量的時候用：遠看的那份一次做完
GL.dbg = () => SH.map(s => [s.kind, s.house, +s.hole.toFixed(2), +s.fade.toFixed(2), s.clip > 1e8 ? 0 : s.clip]);
IN.meshOf = meshOf; IN.freshKind = id => { for (const [k, m] of KM) if (k.startsWith(id + '|')) { free(m); KM.delete(k); } for (const o of IN.objs) if (o.k === id) o.m = null; };

// ---- 房間的殼：地、牆、頂 ---------------------------------------------------------------------------------------------------
const TZ = 8; let SH = [], HS = [], TF = [];      // 殼的網格、每棟房子的開合、草叢
function shell(d) {
  const Kt = IN.kit, W = d.size[0], Z = d.size[1], O = IN.O, put = (m, o) => { if (m) SH.push(Object.assign({ m, x: O[0], y: O[1], z: O[2], yaw: 0, hole: 0, fade: 0, clip: 1e9, cast: true, kind: 'fix' }, o)); };
  HS = d.houses.map(h => ({ h, k: 0, open: false }));
  if (d.ground !== null) put(mesh(b => Kt.ground(b, d), 0, 0, TZ), { rim: true, cast: false, cx: W / 2, cz: Z / 2 });
  put(mesh(b => { for (const f of IN.floors()) Kt.floor(b, f, d); }, lodK(), 0, TZ), { kind: 'floor', rim: d.floors.some(f => f.x < -.5 || f.z < -.5 || f.x + f.w > W + .5 || f.z + f.d > Z + .5) });      // rim：伸進遠景的，要用會丟點的那支著色器，邊上才不留深度
  wallShell();
  d.houses.forEach((h, i) => { if (h.roof === null) return; const m = mesh(b => Kt.roof(b, h, lodK()), lodK()); put(m, { mN: m, mk: qName !== 'med' ? null : () => mesh(b => Kt.roof(b, h, 1), 1), kind: 'roof', house: i, x: O[0] + h.x + h.w / 2, z: O[2] + h.z + h.d / 2, y: O[1] + (h.y == null ? .15 : h.y), yaw: (h.ridge || (h.w >= h.d ? 'x' : 'z')) === 'z' ? PI / 2 : 0 }); });
  tufts(d);
}
function wallShell() {
  const O = IN.O, Kt = IN.kit, d = IN.room; for (const w of IN.walls()) { const c = IN.toWorld(w.x0, w.z0), L = lodK(); { const h = w.house != null && d.houses[w.house]; w.unseen = !!h && h.roof !== null && h.d > 2.4 && h.w > 2.4 && (w.inner || w.side === 'n' || w.side === 'e'); } w.sh = { m: mesh(b => Kt.wall(b, w, L), L), x: c[0], y: O[1] + w.y, z: c[1], yaw: w.yaw, hole: 0, fade: 0, clip: 1e9, cast: true, kind: 'wall', w, k: 0 }; w.sh.mN = w.sh.m; if (L === 0 && w.house != null) w.sh.mk = () => mesh(b => Kt.wall(b, w, 1), 1); if (w.sh.m) SH.push(w.sh); if (w.inner || w.cut) { const m = mesh(b => Kt.cap(b, w, CUT)); if (m) SH.push({ m, x: c[0], y: O[1] + w.y, z: c[1], yaw: w.yaw, hole: 0, fade: 1, clip: 1e9, cast: false, kind: 'cap', of: w.sh }); } }
}
// 玩家鋪了地、砌了牆、換了牆面：只重做地板與牆（地面、屋頂照舊）
IN.reshell = function () {
  if (!GL.on) return; const d = IN.room, ck = new Map(); for (const s of SH) if (s.kind === 'wall') ck.set(s.w.x0 + ',' + s.w.z0 + ',' + s.w.x1 + ',' + s.w.z1, s.w.ck); const old = SH; SH = old.filter(s => { if (s.kind === 'floor' || s.kind === 'wall' || s.kind === 'cap') { freeS(s); return false; } return true; }); const rest = SH; SH = []; const L = lodK();
  const W = d.size[0], Z = d.size[1]; { const m = mesh(b => { for (const f of IN.floors()) IN.kit.floor(b, f, d); }, L, 0, TZ); if (m) SH.push({ m, x: IN.O[0], y: IN.O[1], z: IN.O[2], yaw: 0, hole: 0, fade: 0, clip: 1e9, cast: true, kind: 'floor', rim: d.floors.some(f => f.x < -.5 || f.z < -.5 || f.x + f.w > W + .5 || f.z + f.d > Z + .5) }); }
  wallShell(); for (const w of IN.walls()) { const k = ck.get(w.x0 + ',' + w.z0 + ',' + w.x1 + ',' + w.z1); if (k != null) w.ck = k; else if (IN.cutaway === 'all') w.ck = 1; } SH = rest.slice(0, 1).concat(SH, rest.slice(1));
};
function tufts(d) {      // 草地上的草叢：避開鋪面、物件；靠牆腳與邊緣密一些
  TF = []; tfQ = GQ.q('grass'); if (d.ground === null || (d.ground && d.ground.mat && d.ground.mat !== 'grass') || d.ground && d.ground.tufts === 0) return; const W = d.size[0], Z = d.size[1], r = K.parts.rng(.37), n = Math.round((W + 5) * (Z + 5) * (tfQ === 'low' ? 1.6 : tfQ === 'med' ? 3.4 : GQ.u('grass') ? 9 : 5) * (d.ground && d.ground.tufts || 1));
  for (let i = 0; i < n; i++) { const x = r() * (W + 5) - 2.5, z = r() * (Z + 5) - 2.5, q = r(), t = r(), hy = IN.heightAt(x, z); if (d.ground && d.ground.edge && (x < .3 || z < .3 || x > W - .3 || z > Z - .3) || hy > 0 && !(d.ground && d.ground.tiers) || !(IN.floorMat(x, z) === 'grass')) continue; let c = q < .30 + .75 * sst(.35, .65, Math.sin(x * .9 + 1.3 * Math.sin(z * .55)) * .25 + .5 + .25 * Math.sin(z * 1.1 + x * .3)); const o = IN.objectAt(x, z); if (!c || o && o.layer < 2) continue; TF.push([x, hy - .024 * Math.pow(Math.max(0, -x, x - W, -z, z - Z), 1.4), z, r() * 6.28, W > 34 && r() < .62 * sst(.60, .82, Math.sin(x * .62 + 2 * Math.sin(z * .31)) * .28 + .5 + .3 * Math.sin(z * .57 - x * .23)) ? 3 + (Math.sin(x * .21 + z * .17) > .1 ? 0 : 1) : t < .55 ? 0 : t < .86 ? 1 : 2, .65 + r() * .7, r()]); }
}
const TM = []; let shQ = '', tfQ = '';
IN._on.push({
  kind(id) { if (KM.size) IN.freshKind(id); },
  open(d) { bDirty = 1; bWait = 0; K.early(); shQ = qName; IN.far = false; shell(d); lightMap(); GL.on = true; frame = -1; for (const o of IN.objs) meshOf(o); },
  close() { GL.on = false; freeBT(); for (const s of SH) freeS(s); SH = []; HS = []; TF = []; LP.length = 0; GR.length = 0; VS_.length = 0; GN = NI = VN = 0; IQ.length = 0; TS = TA = TK = null; },
  tick(dt) { if (GL.on && shQ !== qName) { shQ = qName; const H0 = HS.map(q => q.k); for (const e of SH) freeS(e); SH = []; shell(IN.room); HS.forEach((q, i) => { q.k = H0[i] || 0; }); } if (GL.on && tfQ !== GQ.q('grass')) tufts(IN.room); fades(dt); }      // 在屋裡換了畫質：地、牆、頂、草也跟著換
});
let lmT = 0; IN.dirty = () => { lmT = 1; };

// ---- 光圖 -------------------------------------------------------------------------------------------------------------------
let LM = null; const LG = { w: 0, h: 0, a: null };
function lightMap() {
  const d = IN.room, W = Math.round((d.size[0] + 8) * 4), H = Math.round((d.size[1] + 8) * 4), n = W * H, sky = new Float32Array(n).fill(1), con = new Float32Array(n).fill(1), ins = new Float32Array(n), fl = new Float32Array(n), Hs = d.houses, walls = IN.walls();
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i + .5) / 4 - 4, z = (j + .5) / 4 - 4, c = j * W + i; fl[c] = clamp(IN.heightAt(x, z), 0, 2); const h = IN.houseAt(x, z); if (h < 0 || Hs[h].roof === null && !Hs[h].dim) { let a = 1; for (const q of Hs) { const e = Math.max(q.x - x, x - q.x - q.w, q.z - z, z - q.z - q.d); if (e < 1.6) a *= .74 + .26 * clamp(e / 1.6, 0, 1); } sky[c] = a; continue; }
    ins[c] = 1; let s = Hs[h].fill == null ? .40 : Hs[h].fill; for (const w of walls) { if (w.house !== h || w.inner) continue; for (const o of w.open) { const m = (o.a + o.b) / 2, ox = w.x0 + w.ux * m, oz = w.z0 + w.uz * m, dx = x - ox, dz = z - oz, l = Math.max(.15, -(dx * w.nx + dz * w.nz)), q = dx * dx + dz * dz; let see = 1; for (const v of walls) if (v.inner && v.house === h && cross(ox, oz, x, z, v)) see = .25; s += see * (o.b - o.a) * (o.y1 - o.y0) * .34 * (l / Math.sqrt(q + .1)) / (1 + q * .28); } } sky[c] = clamp(s, 0, 1);
  }
  const stamp = (x0, z0, x1, z1, v) => { for (let j = Math.max(0, Math.round((z0 + 4) * 4)); j < Math.min(H, Math.round((z1 + 4) * 4)); j++) for (let i = Math.max(0, Math.round((x0 + 4) * 4)); i < Math.min(W, Math.round((x1 + 4) * 4)); i++) con[j * W + i] = Math.min(con[j * W + i], v); };
  for (const o of IN.objs) { if (o.layer !== 1 || o.kind.contact === 0 || o.held) continue; const k = o.kind.contact == null ? .38 : o.kind.contact, e = o.kind.round ? .12 : .02; stamp(o.x - o.w / 2 + e, o.z - o.d / 2 + e, o.x + o.w / 2 - e, o.z + o.d / 2 - e, k); }
  for (const w of walls) for (let t = .1; t < w.L; t += .2) { let s = true; for (const o of w.open) if (o.kind === 'door' && t > o.a && t < o.b) s = false; if (s) { const x = w.x0 + w.ux * t, z = w.z0 + w.uz * t; stamp(x - .13, z - .13, x + .13, z + .13, .30); } }
  const tmp = new Float32Array(n), blur = (a, r) => { for (const v of [1, W]) { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0, m = 0; const c = j * W + i, p = v === 1 ? i : j, q = v === 1 ? W : H; for (let k = -r; k <= r; k++) if (p + k >= 0 && p + k < q) { const g = r + 1 - Math.abs(k); s += a[c + k * v] * g; m += g; } tmp[c] = s / m; } a.set(tmp); } }; const c1 = con.slice(); blur(c1, 1); blur(con, 4); for (let i = 0; i < n; i++) con[i] = c1[i] * .55 + con[i] * .45;
  const A = LG.a && LG.a.length === n * 4 ? LG.a : new Uint8Array(n * 4); for (let i = 0; i < n; i++) { A[i * 4] = sky[i] * 255; A[i * 4 + 1] = clamp(con[i], 0, 1) * 255; A[i * 4 + 2] = ins[i] * 255; A[i * 4 + 3] = fl[i] * 127.5; }
  LG.w = W; LG.h = H; LG.a = A; if (!LM) LM = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 18); gl.bindTexture(gl.TEXTURE_2D, LM); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, A); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); gl.activeTexture(gl.TEXTURE0); lmT = 0;
}
const cross = (ax, az, bx, bz, w) => { const d0 = (ax - w.x0) * w.nx + (az - w.z0) * w.nz, d1 = (bx - w.x0) * w.nx + (bz - w.z0) * w.nz; if (d0 * d1 >= 0) return false; const t = d0 / (d0 - d1), x = ax + (bx - ax) * t, z = az + (bz - az) * t, s = (x - w.x0) * w.ux + (z - w.z0) * w.uz; if (s < 0 || s > w.L) return false; for (const o of w.open) if (o.kind === 'door' && s > o.a && s < o.b) return false; return true; };

// ---- 燈 ---------------------------------------------------------------------------------------------------------------------
const LP = [], uP = new Float32Array(48), uC = new Float32Array(48), uR = new Float32Array(48); let nL = 0;
// 每幀重算，但筆記重複使用：不產生新物件
const LQ = [], WHITE = [1, .62, .30]; let LON = 0;
function lamp() { let l = LQ[LP.length]; if (!l) l = LQ[LP.length] = { x: 0, y: 0, z: 0, r: 6, c: [0, 0, 0], k: 1, H: null, h: -1, src: null, halo: .5, win: 0, d: 0 }; LP.push(l); return l; }
function addLamp(l, x, y, z, src) {
  const w = l.always ? 1 : l.off ? 0 : l.lit != null ? l.lit * LON : LON, k = l.k || 1; if (w * k < .02) return; const h = IN.houseAt(x, z), c = l.col || WHITE, q = lamp(); q.x = IN.O[0] + x; q.y = IN.O[1] + y; q.z = IN.O[2] + z; q.r = l.r || 6; q.c[0] = c[0]; q.c[1] = c[1]; q.c[2] = c[2]; q.k = k * w * (.96 + .04 * Math.sin(time * 7 + x * 5) * Math.sin(time * 4.3 + z)); q.H = h >= 0 ? IN.room.houses[h] : null; q.h = h; q.src = src; q.halo = l.halo == null ? .5 : l.halo; q.win = 0;
}
function lampList() {
  LP.length = 0; const d = IN.room, day = 1 - (LON = clamp((XX.atmo && XX.atmo.lamp || 0) * 1.3, 0, 1)), W = IN.walls(), s = L.sun, a = IN.ambBase;
  if (day > .02) for (let i = 0; i < HS.length; i++) { const H = HS[i]; if (!H.open) continue; for (let j = 0; j < W.length; j++) { const w = W[j]; if (w.house !== i || w.inner) continue; const f = Math.max(0, L.dir[0] * w.nx + L.dir[2] * w.nz); for (let e = 0; e < w.open.length; e++) { const o = w.open[e], m = (o.a + o.b) / 2, q = lamp(); q.x = IN.O[0] + w.x0 + w.ux * m - w.nx * .35; q.y = IN.O[1] + w.y + Math.max(1.2, (o.y0 + o.y1) / 2); q.z = IN.O[2] + w.z0 + w.uz * m - w.nz * .35; q.r = 5.2; q.c[0] = a[0] * .55 + s[0] * f * .95; q.c[1] = a[1] * .56 + s[1] * f * .86; q.c[2] = a[2] * .60 + s[2] * f * .70; q.k = day * Math.min(1.3, (o.b - o.a) * (o.y1 - o.y0) * .5) * .62; q.H = H.h; q.h = i; q.src = null; q.halo = 0; q.win = 1; } } }      // 白天：每扇窗也是一盞燈
  for (let i = 0; i < d.lights.length; i++) { const l = d.lights[i]; addLamp(l, l.x, l.y == null ? 2 : l.y, l.z, null); }
  const O = IN.objs; for (let i = 0; i < O.length; i++) { const o = O[i], l = typeof o.kind.lamp === 'function' ? o.kind.lamp(o) : o.kind.lamp; if (!l || o.hide) continue; const t = o.r * PI / 2 + (o.spin || 0), c = Math.cos(t), n = Math.sin(t), x = l.x || 0, z = l.z || 0; addLamp(l, o.x + c * x + n * z, o.y + (l.y == null ? 1 : l.y), o.z - n * x + c * z, o); }
}
IN.lamps = () => LP; const LA = [0, 0, 0]; IN.lampAt = (x, y, z) => { const s = LA; s[0] = s[1] = s[2] = 0; for (let e = 0; e < LP.length; e++) { const l = LP[e]; const q = (l.x - x) ** 2 + (l.y - y) ** 2 + (l.z - z) ** 2; if (q > l.r * l.r) continue; if (l.win || l.H && l.h !== IN.houseAt(x - IN.O[0], z - IN.O[2])) continue; const w = 1 - q / (l.r * l.r), k = w * w / (1 + q * .42) * l.k * 1.4; for (let i = 0; i < 3; i++) s[i] += l.c[i] * k; } return s; };
function lampUni() {
  const f = IN.focus, mx = qName === 'low' ? 5 : 12; for (let i = 0; i < LP.length; i++) { const l = LP[i]; l.d = (l.x - f[0]) ** 2 + (l.z - f[1]) ** 2; } if (LP.length > mx) { for (let i = 0; i < mx; i++) { let b = i; for (let j = i + 1; j < LP.length; j++) if (LP[j].d < LP[b].d) b = j; if (b !== i) { const t = LP[i]; LP[i] = LP[b]; LP[b] = t; } } } nL = Math.min(mx, LP.length);
  for (let i = 0; i < nL; i++) { const l = LP[i], H = l.H, fd = LP.length > mx && i === nL - 1 ? .6 : 1, q = i * 4, kk = l.k * 2.3 * fd; uP[q] = l.x; uP[q + 1] = l.y; uP[q + 2] = l.z; uP[q + 3] = l.r; uC[q] = l.c[0] * kk; uC[q + 1] = l.c[1] * kk; uC[q + 2] = l.c[2] * kk; uC[q + 3] = l.halo * 2 / Math.max(4, IN.view ? IN.view.h : 11); uR[q] = H ? IN.O[0] + H.x : -1e5; uR[q + 1] = H ? IN.O[2] + H.z : -1e5; uR[q + 2] = H ? IN.O[0] + H.x + H.w : 1e5; uR[q + 3] = H ? IN.O[2] + H.z + H.d : 1e5; }
}

// ---- 每幀：誰要切、誰要散 -----------------------------------------------------------------------------------------------------
// 會擋住人的高東西、掛在牆上的東西：擺設沒變就不必每幀重挑
let fdV = -1, fdN = -1, fdT = 0; const FO = [], FW = [], FC = [];
function fadeList() { fdV = IN.grid.ver; fdN = IN.objs.length; fdT = 0; FO.length = FW.length = FC.length = 0; for (const o of IN.objs) { if (o.layer === 3) { o.wl = wallOf(o); FW.push(o); } if ((o.layer === 1 || o.layer === 3) && !o.kind.noFade && (o.m ? o.m.top : o.kind.h) > 1.15) FO.push(o); else if (o.f) o.f = 0; if (o.k === 'c_chimney') { o.stk = 1 + IN.houseAt(o.x, o.z); if (o.stk) FC.push(o); } } }
const inH = (h, x, z) => !!h && x > h.x - .1 && x < h.x + h.w + .1 && z > h.z - .1 && z < h.z + h.d + .1;      // link：相通的屋子一起掀頂
function fades(dt) {
  if (!GL.on) return; if (lmT) { if (IN.room.edit) tufts(IN.room); lightMap(); } const x = IN.viewAt ? -99 : P.x - IN.O[0], z = IN.viewAt ? -99 : P.z - IN.O[2], v = IN.view, k = 1 - Math.exp(-dt * 9), mode = IN.cutaway;
  HS.forEach((q, i) => { const h = q.h; q.open = mode === 'all' ? true : mode === null ? false : inH(h, x, z) || !!h.link && h.link.some(j => inH(IN.room.houses[j], x, z)); const t = q.open ? 1 : 0; q.k += (t - q.k) * k; if (Math.abs(q.k - t) < .004) q.k = t; });
  const ux = Math.sin(IN.YAW), uz = Math.cos(IN.YAW), rx = -uz, rz = ux;      // 畫面往上、往右
  const tl = v ? v.cos / v.sin : 1.2;
  for (const s of SH) {
    if (s.kind === 'roof') { s.fade = HS[s.house].k; s.hole = s.fade > .99 ? 0 : behind(x, z, s.m, s.x - IN.O[0], s.z - IN.O[2], s.yaw, 4.5) ? 1 : 0; }
    else if (s.kind === 'wall') {
      const w = s.w, q = w.house != null ? HS[w.house] : null; let c = 0; if (w.cut) c = q ? q.k : 0;
      else if (w.inner) { const e = (x - w.x0) * w.nx + (z - w.z0) * w.nz, f = ux * w.nx + uz * w.nz, along = (x - w.x0) * w.ux + (z - w.z0) * w.uz; const t = q && q.open && (mode === 'all' ? 1 : e * f > -.05 && Math.abs(e) < 7 && along > -4 && along < w.L + 4 ? 1 : 0); w.ck = (w.ck || 0) + ((t ? 1 : 0) - (w.ck || 0)) * k; if (Math.abs(w.ck - (t ? 1 : 0)) < .004) w.ck = t ? 1 : 0; c = w.ck; }
      s.k = c; s.clip = c > 0 ? s.y + lerp(w.h + .3, CUT, c) : 1e9; s.hole = 0;
      if (c < .5) { const e = (x - w.x0) * w.nx + (z - w.z0) * w.nz, f = ux * w.nx + uz * w.nz, along = (x - w.x0) * w.ux + (z - w.z0) * w.uz; if (e * f > .1 && Math.abs(e / (f || 1e-3)) < w.h * tl + .6 && along > -2.5 && along < w.L + 2.5) s.hole = 1; }
    } else if (s.kind === 'cap') { s.fade = s.of.k > .92 ? 0 : 1; }
  }
  if (fdV !== IN.grid.ver || fdN !== IN.objs.length || ++fdT > 40) fadeList();
  for (let i = 0; i < FW.length; i++) { const o = FW[i], w = o.wl; o.clip = w && w.sh ? w.sh.clip : 1e9; }      // 掛在牆上的跟著牆一起切
  for (let i = 0; i < FC.length; i++) { const o = FC[i], q = HS[o.stk - 1]; o.f = q ? q.k : 0; }      // 煙囪跟著屋頂一起掀開
  for (let i = 0; i < FO.length; i++) { const o = FO[i], h = o.m ? o.m.top : o.kind.h, dx = x - o.x, dz = z - o.z, a = dx * ux + dz * uz; let t = 0; if (a > .1 && a < h * tl + .5 && Math.abs(dx * rx + dz * rz) < (o.w + o.d) * .36 + .55) t = 1; const f = o.f || 0; if (f === t) continue; o.f = Math.abs(f - t) < .012 ? t : f + (t - f) * k; }
}
function wallOf(o) { const a = o.r * PI / 2, q = (o.r & 1 ? o.w : o.d) / 2, x = o.x - Math.sin(a) * q, z = o.z - Math.cos(a) * q; let best = null, bd = .3; for (const w of IN.walls()) { const e = Math.abs((x - w.x0) * w.nx + (z - w.z0) * w.nz), l = (x - w.x0) * w.ux + (z - w.z0) * w.uz; if (e < bd && l > -.1 && l < w.L + .1) { bd = e; best = w; } } return best; }
function behind(x, z, m, cx, cz, yaw, h) { const ux = Math.sin(IN.YAW), uz = Math.cos(IN.YAW), b = m.box, sw = Math.abs(Math.sin(yaw)) > .5, hx = sw ? b[3] : b[2], hz = sw ? b[2] : b[3]; for (let t = .3; t < h * 1.25; t += .5) { const px = x - ux * t - cx, pz = z - uz * t - cz; if (Math.abs(px) < hx && Math.abs(pz) < hz) return true; } return false; }

// ---- 一幀的清單 ---------------------------------------------------------------------------------------------------------------
// 數字全放在型別陣列裡（一件 12 個），函式之間只傳整數：每幀不產生新物件，也不產生裝箱的小數
let frame = -1, GN = 0, NI = 0, IS = new Float32Array(12 * 512), IW = new Uint8Array(512), IQ = []; const GR = [], RD = new Float64Array(5);      // 群：{ m, a: 實心起點, n, ha: 散開的起點, hn, ca, cn: 影子 }；RD：中心與半徑
const hid = o => o.house >= 0 && HS[o.house] && HS[o.house].k <= 0 && HS[o.house].h.roof !== null;      // 屋頂蓋著：屋裡的不畫
function row() { if ((NI + 1) * 12 > IS.length) { const a = new Float32Array(IS.length * 2); a.set(IS); IS = a; const w = new Uint8Array(IW.length * 2); w.set(IW); IW = w; } return NI * 12; }
function push(m, w, cast) { let g = m.g; if (!g) { g = m.g = { m, f: -1, a: 0, n: 0, ha: 0, hn: 0, ca: 0, cn: 0, i: 0, j: 0, k: 0 }; } if (g.f !== frame) { g.f = frame; g.n = g.hn = g.cn = 0; GR[GN++] = g; } IQ[NI] = g; IW[NI] = w | (cast ? 4 : 0); NI++; if (w === 1) g.n++; else if (w === 2) g.hn++; if (cast) g.cn++; }
function inView() { const p = planes, x = RD[0], y = RD[1], z = RD[2], r = RD[3]; for (let i = 0; i < 24; i += 4) if (p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3] < -r * PN[i >> 2]) return false; return true; }
const PN = new Float64Array(6), planeLen = () => { for (let i = 0; i < 6; i++) { const a = planes[i * 4], b = planes[i * 4 + 1], c = planes[i * 4 + 2]; PN[i] = Math.sqrt(a * a + b * b + c * c); } };
function put12(i, n) { let a = i * 12, b = n * 12; const e = a + 12; while (a < e) D[b++] = IS[a++]; }
// 草叢不會動：建房間時就排好一列一列，每幀只看誰在畫面裡
let TA = null, TK = null, TS = null; function tuftRows() { const O = IN.O, n = TF.length; TS = TF; TA = new Float32Array(n * 12); TK = new Uint8Array(n); for (let i = 0; i < n; i++) { const t = TF[i]; TK[i] = t[4]; TA.set([O[0] + t[0], O[1] + t[1], O[2] + t[2], t[3], 0, 0, 1e9, 0, t[5], t[5], 1, t[6]], i * 12); } }
function objRow(o, m, nc) {
  const i = row(), S = IS, y = IN.O[1] + o.y, q = o.sq || 1, k = o.opt.s || 1, f = o.f || 0, gh = o.ghost || 0, cl = o.held ? 1e9 : o.clip || 1e9; S[i] = IN.O[0] + o.x; S[i + 1] = y; S[i + 2] = IN.O[2] + o.z; S[i + 3] = o.r * PI / 2 + (o.opt.yaw || 0) + (o.spin || 0); S[i + 4] = f; S[i + 5] = gh; S[i + 6] = cl; S[i + 7] = o.hl || 0; S[i + 8] = k * (2 - q); S[i + 9] = k * q; S[i + 10] = o.opt.tint || 1; S[i + 11] = (o.id * .618) % 1;      // sq：放下時壓一下
  RD[0] = S[i]; RD[1] = y + m.top / 2; RD[2] = S[i + 2]; RD[3] = Math.max(m.r, m.top / 2) + .1; push(m, inView() ? f > 0 || gh > 0 || cl < 1e8 ? 2 : 1 : 0, !nc && o.kind.shadow !== false && m.top > .1);
}
// ---- 合批 ---------------------------------------------------------------------------------------------------------------------
// 靜靜擺著的東西照所在的房子併成一個網格（位置、方向、深淺、紋理種子都烤進頂點），一整屋只畫兩次。
// 正在拿、被看穿、會動、剛搬過的那幾件照舊單獨畫；擺設停下來一會兒才重併。索引分四段：紙、實心、葉、有洞的，每段照件數排
let BT = [], bDirty = 1, bWait = 0, bQ = '', loose = 0; IN.batch = true;
const calm = o => !o.kind.tick && !o.kind.tree && !o.held && !o.nb && !o.hide && !(o.sq && o.sq !== 1) && !o.spin && o.kind.shadow !== false && !o.kind.nobatch;
const freeBT = () => { for (const b of BT) { gl.deleteBuffer(b.vb); gl.deleteBuffer(b.ib); gl.deleteVertexArray(b.vao); for (const e of b.E) if (e.o.bt) e.o.bt = null; } BT = []; };
const same = (e, o, m) => e.m === m && e.x === o.x && e.y === o.y && e.z === o.z && e.r === o.r && e.yaw === (o.opt.yaw || 0) && e.s === (o.opt.s || 1) && e.t === (o.opt.tint || 1) && e.h === o.house;
const od = new Float64Array(3), unoct = (a, k) => { let x = a[k] / 127, z = a[k + 1] / 127; const y = 1 - Math.abs(x) - Math.abs(z); if (y < 0) { const t = x; x = (1 - Math.abs(z)) * (t >= 0 ? 1 : -1); z = (1 - Math.abs(t)) * (z >= 0 ? 1 : -1); } od[0] = x; od[1] = y; od[2] = z; };
const enoct = (a, k, x, y, z) => { const s = 127 / (Math.abs(x) + Math.abs(y) + Math.abs(z) || 1); let p = x * s, q = z * s; if (y < 0) { const t = p; p = (127 - Math.abs(q)) * (t >= 0 ? 1 : -1); q = (127 - Math.abs(t)) * (q >= 0 ? 1 : -1); } a[k] = Math.round(p); a[k + 1] = Math.round(q); };
// 東西真的很多時，把看不出來的小面併掉：比 g 小的細節收到同一點，大的面一個都不動。g 約是那個畫質在螢幕上的一個像素
function slim(m, g) {
  const key = g * 1000 | 0; if (m.sl && m.sl.key === key) return m.sl; const f = new Float32Array(m.cv.buffer, m.cv.byteOffset, m.nv * 7), rep = new Int32Array(m.nv), C = new Map(), P = 4096; for (let i = 0; i < m.nv; i++) { const a = i * 7, k = (Math.round(f[a] / g) + 2048) + (Math.round(f[a + 1] / g) + 2048) * P + (Math.round(f[a + 2] / g) + 2048) * P * P; let q = C.get(k); if (q === undefined) C.set(k, q = i); rep[i] = q; }
  const mapB = new Int32Array(m.nv).fill(-1), mapS = new Int32Array(m.nv).fill(-1), V = [], I = [], n = [0, 0, 0, 0], N = [m.p, m.s, m.l, m.h], lim = 9 * g * g; let at = 0; const TT = m.T ? m.T.map(t => Object.assign({}, t, { n: [0, 0, 0, 0] })) : null; const d2 = (i, j) => { const a = i * 7, b = j * 7; return (f[a] - f[b]) ** 2 + (f[a + 1] - f[b + 1]) ** 2 + (f[a + 2] - f[b + 2]) ** 2; };
  for (let q = 0; q < 4; q++) for (let e = at + N[q], ti = 0, te = TT ? at + m.T[0].n[q] : 1e9; at < e; at += 3) { while (at >= te) te += m.T[++ti].n[q]; const a = m.ci[at], b = m.ci[at + 1], c = m.ci[at + 2], big = q === 3 || Math.max(d2(a, b), d2(b, c), d2(c, a)) > lim; if (!big && (rep[a] === rep[b] || rep[b] === rep[c] || rep[a] === rep[c])) continue; const M = big ? mapB : mapS; for (const v of [a, b, c]) { if (M[v] < 0) { M[v] = V.length; V.push(big ? v : -1 - v); } I.push(M[v]); } n[q] += 3; if (TT) TT[ti].n[q] += 3; }
  const cv = new Uint8Array(V.length * STR), F = new Float32Array(cv.buffer); V.forEach((v, i) => { const sm = v < 0, o = sm ? -1 - v : v; cv.set(m.cv.subarray(o * STR, o * STR + STR), i * STR); if (sm) { const p = rep[o] * 7; F[i * 7] = f[p]; F[i * 7 + 1] = f[p + 1]; F[i * 7 + 2] = f[p + 2]; } });
  return m.sl = { key, cv, ci: new Uint32Array(I), nv: V.length, n: I.length, p: n[0], s: n[1], l: n[2], h: n[3], T: TT };
}
const LIM = { low: [[90e3, .025], [125e3, .045], [165e3, .075], [182e3, .092], [198e3, .115], [215e3, .13]], med: [[150e3, .018], [165e3, .030], [180e3, .038], [215e3, .048], [270e3, .056]], high: [[200e3, .014], [240e3, .024], [280e3, .036]] }; GL.LIM = LIM; GL.roof = i => HS[i] ? HS[i].k : -1;      // 物件的三角形總數、收到多細
// 單獨畫的那些（會動的、有門簾的）東西多的時候也用收過的那份；一幀最多做一個
// 兩個人坐下來的近鏡頭：IN.nearAt = [x, z, 半徑]，桌邊那幾件不省面。屋裡的東西遠看時本來就不畫，收面也收得少
const nearC = o => { const c = IN.nearAt; return !!c && (o.x - c[0]) ** 2 + (o.z - c[1]) ** 2 < c[2] * c[2]; };
let thF = -1; function thinOf(m, o) {
  const g = ST.slim * (o.kind.lod === 2 ? .6 : 1); if (!g || bQ !== qName || !m.cv || m.n < 1800 || o.held || o.kind.noslim) return m; const key = g * 1000 | 0; if (m.th && m.th.key === key) return m.th.m; if (thF === frame) return m; thF = frame;
  if (m.th && m.th.m !== m) { const q = m.th.m; gl.deleteVertexArray(q.vi); gl.deleteVertexArray(q.vao); if (q.vb) gl.deleteBuffer(q.vb); if (q.ib) gl.deleteBuffer(q.ib); } const s = slim(m, g); if (s.n > m.n * .9 || !s.n) { m.th = { key, m }; return m; }
  const u = recast(m, s); m.th = { key, m: u }; return u;
}
function recast(m, s) { const u = K.upload({ u8: s.cv, f: new Float32Array(s.cv.buffer), nv: s.nv, ix: s.ci, ni: s.n }); u.p = s.p; u.s = s.s; u.l = s.l; u.h = s.h; u.r = m.r; u.top = m.top; u.y0 = m.y0; u.box = m.box; u.vi = inst(u); return u; }
const tcOf = (t, o, k, c, s) => [o.x + (t.x * c + t.z * s) * k, o.y + t.y * k, o.z + (t.z * c - t.x * s) * k, t.r * k + .1];
function bake() {
  // 作物常常另外畫（搖曳、熟了發光），排在最後，免得把一整批切成幾十段
  freeBT(); bDirty = 0; bQ = qName; const G = new Map(); for (const o of IN.objs) { const m = calm(o) && meshOf(o); if (!m || !m.cv) continue; if (!G.has(o.house)) G.set(o.house, []); G.get(o.house).push(o); }
  let tot = 0; for (const L of G.values()) for (const o of L) if (!o.kind.noslim) tot += o.m.n / 3; const lq = LIM[qName], g0 = lq ? lq.reduce((a, q) => tot >= q[0] ? q[1] : a, 0) : 0, gi = Math.min(g0, qName === 'low' ? .032 : .018), src = (m, o) => { const g = o.house >= 0 ? gi : g0; return g && !o.kind.noslim ? slim(m, g) : m; }; ST.slim = g0; ST.objTris = tot;
  for (const [h, L] of G) { if (L.length < 3) continue; L.sort((a, b) => (a.k === 'f_crop') - (b.k === 'f_crop') || (a.layer === 3) - (b.layer === 3) || a.x + a.z - b.x - b.z); let nv = 0, ni = 0; for (const o of L) { const m = src(o.m, o); nv += m.nv; ni += m.n; }
    const u8 = new Uint8Array(nv * STR), f = new Float32Array(u8.buffer), i8 = new Int8Array(u8.buffer), ix = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni), E = [], seg = [0, 0, 0, 0]; let v0 = 0; for (const o of L) { const m = src(o.m, o); seg[0] += m.p; seg[1] += m.s; seg[2] += m.l; seg[3] += m.h; } const at = [0, seg[0], seg[0] + seg[1], seg[0] + seg[1] + seg[2]], S0 = at.slice();
    for (const o of L) { const m = src(o.m, o), yaw = o.r * PI / 2 + (o.opt.yaw || 0), c = Math.cos(yaw), s = Math.sin(yaw), k = o.opt.s || 1, t = o.opt.tint || 1, sd = (o.id * .618) % 1 * 255; u8.set(m.cv, v0 * STR);
      for (let i = v0; i < v0 + m.nv; i++) { const a = i * 7, b = i * STR, x = f[a] * k, z = f[a + 2] * k; f[a] = x * c + z * s + o.x; f[a + 1] = f[a + 1] * k + o.y; f[a + 2] = z * c - x * s + o.z; if (yaw) for (const q of [b + 12, b + 14]) { unoct(i8, q); const nx = od[0], nz = od[2]; enoct(i8, q, nx * c + nz * s, od[1], nz * c - nx * s); } if (t !== 1) for (let q = b + 20; q < b + 23; q++) u8[q] = Math.min(255, u8[q] * t); u8[b + 26] = (u8[b + 26] + sd) & 255; }
      const e = { o, m: o.m, x: o.x, y: o.y, z: o.z, r: o.r, yaw: o.opt.yaw || 0, s: k, t, h: o.house, a: at.slice(), n: [m.p, m.s, m.l, m.h], on: 0, f: 0, sub: null, tc: null }; let j = 0; if (m.T) { const S = m.T.map(t => ({ o, a: [0, 0, 0, 0], n: t.n, on: 0, f: 0, sub: null, tc: tcOf(t, o, k, c, s) })); for (let g = 0; g < 4; g++) { let q = at[g]; for (const t of S) { t.a[g] = q; q += t.n[g]; } } e.sub = S; }
      const nn = [m.p, m.s, m.l, m.h]; for (let g = 0; g < 4; g++) for (let i = 0; i < nn[g]; i++) ix[at[g]++] = m.ci[j++] + v0; v0 += m.nv; if (e.sub) for (const t of e.sub) E.push(t); else E.push(e); o.bt = e; }
    const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, u8, gl.STATIC_DRAW); const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const A = (i, n, t, nm, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, nm, STR, o); }; A(0, 3, gl.FLOAT, false, 0); A(1, 4, gl.BYTE, true, 12); A(2, 2, gl.SHORT, true, 16); A(3, 4, gl.UNSIGNED_BYTE, true, 20); A(4, 4, gl.UNSIGNED_BYTE, true, 24); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null);
    BT.push({ vb, ib, vao, E, S0, seg, ty: ix.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, sz: ix.BYTES_PER_ELEMENT, bytes: u8.length + ix.byteLength, vis: false }); }
  ST.batchMb = BT.reduce((a, b) => a + b.bytes, 0) / 1048576;
}
// 一批裡畫第 g0 到 g1 段；bit 1：畫面，2：影子。沒被挑掉的連著畫
function dBatch(b, g0, g1, bit) {
  let bound = false; const gapB = qName === 'low' ? 4800 : 2400, go = (a, n) => { if (!n) return; if (!bound) { bound = true; gl.vertexAttrib4f(5, IN.O[0], IN.O[1], IN.O[2], 0); gl.vertexAttrib4f(6, 0, 0, 1e9, 0); gl.vertexAttrib4f(7, 1, 1, 1, 0); gl.bindVertexArray(b.vao); } gl.drawElements(gl.TRIANGLES, n, b.ty, a * b.sz); ST.draws++; ST.tris += n / 3; stats.draws++; };
  let a = -1, n = 0, gap = 0; const E = b.E; for (let g = g0; g <= g1; g++) for (let i = 0; i < E.length; i++) { const e = E[i], c = e.n[g]; if (!c) continue; if (e.f !== frame || !(e.on & bit)) { if (e.f === frame && e.on & 4 && bit === 1) gap += c; continue; }      // 出了畫面的小件夾在中間就一起畫過去：少一次呼叫比少幾百個三角形划算
    if (a >= 0 && a + n === e.a[g]) n += c; else if (a >= 0 && gap <= gapB && a + n + gap === e.a[g]) n += gap + c; else { if (a >= 0) go(a, n); a = e.a[g]; n = c; } gap = 0; } if (a >= 0) go(a, n);
}
// 低畫質遠看大院子：蝴蝶、錦鯉、茶杯不到一個像素，不畫；零碎的小件實心與鏤空併成一次畫；草叢只用兩種
const TINY = { c_fly: 1, h_koi: 1, fc_cup: 1 }; let LF = false, F1 = false; const one = g => F1 && (g.m.p + g.m.s) / 3 * g.n < 6000 && g.m.l + g.m.h > 0, oneS = e => F1 && !e.m.T && e.m.n < 9000 && e.m.l + e.m.h > 0;      // oneS：屋頂、牆也一樣（中畫質遠看也用）
function prep() {
  if (frame === FRAME_N) return; frame = FRAME_N; if (IN.cutaway !== undefined && XX.state === 'paused') fades(1);      // 對話把時間停住，屋頂照樣要掀開或蓋上（從院子走進屋裡坐下吃飯）
  farTick(); LF = !!IN.far && qName === 'low'; F1 = LF || !!IN.far && qName === 'med'; lampList(); lampUni(); GN = NI = 0; planeLen(); const objs = IN.objs; let nw = 0; if (IN.batch && bDirty && --bWait <= 0 && !(XX.home && XX.home.place && XX.home.place.on && (loose < 11 || objs.some(o => o.held)))) bake(); loose = 0;      // 佈置時零星搬動不重併；整屋換擺法、一口氣放了很多，手上空著就併
  for (let i = 0; i < objs.length; i++) { const o = objs[i], m = meshOf(o); if (!m || o.hide || LF && TINY[o.k] || hid(o) || o.stk && o.f > .97) continue; const e = o.bt; if (e) { if (!same(e, o, m) || o.held) { o.bt = null; e.f = -1; if (e.sub) for (const t of e.sub) t.f = -1; bDirty = Math.max(bDirty, 1); o.nb = (o.nbt = (o.nbt || 0) + 1) > 3 && !(o.opt.it) ? 1 : 0; bWait = 45; } else { e.f = frame; if (e.sub) { for (let j = 0; j < e.sub.length; j++) { const t = e.sub[j], q = t.tc; t.f = frame; RD[0] = IN.O[0] + q[0]; RD[1] = IN.O[1] + q[1]; RD[2] = IN.O[2] + q[2]; RD[3] = q[3]; t.on = inView() ? 3 : 6; } continue; } if (nearC(o)) { e.on = 2; objRow(o, m, 1); } else if ((o.f || 0) > 0 || (o.ghost || 0) > 0 || o.hl || (o.clip || 1e9) < 1e8 || o.spin || o.sq && o.sq !== 1) { e.on = 2; objRow(o, thinOf(m, o), 1); } else { RD[0] = IN.O[0] + o.x; RD[1] = IN.O[1] + o.y + m.top / 2; RD[2] = IN.O[2] + o.z; RD[3] = Math.max(m.r, m.top / 2) + .1; e.on = inView() ? 3 : 6; } continue; } } else if (m.cv && calm(o)) nw++, loose++; objRow(o, nearC(o) ? m : thinOf(m, o)); }
  if ((nw > 2 || BT.length && bQ !== qName) && !bDirty) { bDirty = 1; bWait = 45; } if (nw > 30 && bWait > 12) bWait = 12;      // 一口氣很多件散著：早點併
  if (!TM.length) { for (const q of [0, 1]) for (let i = 0; i < 5; i++) TM.push(mesh(b => i < 3 ? IN.kit.tuft(b, i, q) : IN.kit.bloom(b, i - 3, q))); } if (TS !== TF) tuftRows();
  const tq = GQ.q('grass'), thin = XL.k('grass') < 1, far = tq !== 'high' && tq !== 'ultra' && IN.view && IN.view.h > 18, big = far && IN.room.size[0] > 40, some = tq === 'high' && IN.view && IN.view.h > 18 && IN.room.size[0] > 30;      // 拉到最遠時草叢只有幾個像素：隔一叢畫一叢；院子擴到最大時三叢畫一叢；高畫質的大院子三叢少畫一叢
  const ft = IN.view && IN.view.h > 18 ? 5 : 0;      // 遠看的草叢：葉子少一半、寬一些
  RD[1] = IN.O[1]; RD[3] = .5; for (let i = 0, n = TK.length; i < n; i++) { if ((thin || some) && i % 3 === 0 || far && (big ? i % 3 : i & 1)) continue; const a = i * 12; RD[0] = TA[a]; RD[2] = TA[a + 2]; if (!inView()) continue; const b = row(); for (let k = 0; k < 12; k++) IS[b + k] = TA[a + k]; push(TM[(LF ? TK[i] < 3 ? 1 : 3 : TK[i]) + ft], 1, false); }
  let n = 0; for (let i = 0; i < GN; i++) { const g = GR[i]; g.a = g.i = n; n += g.n; g.ha = g.j = n; n += g.hn; g.ca = g.k = n; n += g.cn; }
  if (D.length < n * 12) D = new Float32Array(n * 24); for (let i = 0; i < NI; i++) { const w = IW[i], g = IQ[i]; if ((w & 3) === 1) put12(i, g.i++); else if ((w & 3) === 2) put12(i, g.j++); if (w & 4) put12(i, g.k++); }
  if (!IB) IB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, IB); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n * 12); GL.stats.inst = n;
}
const ST = GL.stats;
function dInst(g, a, n, i0, cnt) { if (!n || !cnt) return 0; const m = g.m; gl.bindVertexArray(m.vi); gl.bindBuffer(gl.ARRAY_BUFFER, IB); for (let i = 0; i < 3; i++) gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, 48, a * 48 + i * 16); gl.drawElementsInstanced(gl.TRIANGLES, cnt, m.ty, i0 * m.sz, n); ST.draws++; ST.tris += cnt / 3 * n; stats.draws++; return cnt / 3 * n; }
function dShell(s, i0, cnt) { if (!cnt) return; gl.vertexAttrib4f(5, s.x, s.y, s.z, s.yaw); gl.vertexAttrib4f(6, s.hole, s.fade, s.clip, 0); gl.vertexAttrib4f(7, 1, 1, 1, 0); gl.bindVertexArray(s.m.vao); gl.drawElements(gl.TRIANGLES, cnt, s.m.ty, i0 * s.m.sz); ST.draws++; ST.tris += cnt / 3; stats.draws++; }
// 分了格的殼：第 g0 到 g1 段裡看得見的那幾格；中間只隔一點點的一起畫過去
function dTiles(s, g0, g1) {
  const T = s.m.T, gapM = qName === 'low' ? 5400 : 1500; gl.vertexAttrib4f(5, s.x, s.y, s.z, s.yaw); gl.vertexAttrib4f(6, s.hole, s.fade, s.clip, 0); gl.vertexAttrib4f(7, 1, 1, 1, 0); gl.bindVertexArray(s.m.vao); let at = 0, a = -1, e = 0; const S = [s.m.p, s.m.s, s.m.l, s.m.h], out = () => { if (a < 0) return; gl.drawElements(gl.TRIANGLES, e - a, s.m.ty, a * s.m.sz); ST.draws++; ST.tris += (e - a) / 3; stats.draws++; a = -1; };
  for (let g = 0; g < 4; g++) { if (g < g0 || g > g1) { at += S[g]; continue; } for (let i = 0; i < T.length; i++) { const n = T[i].n[g]; if (!n) continue; if (T[i].f === frame) { if (a >= 0 && at - e > gapM) out(); if (a < 0) a = at; e = at + n; } at += n; } } out();
}
const tileVis = s => { const T = s.m.T; for (let i = 0; i < T.length; i++) { const t = T[i]; RD[0] = s.x + t.x; RD[1] = s.y + t.y; RD[2] = s.z + t.z; RD[3] = t.r + .1; if (inView()) t.f = frame; } };
// 房間的天光用沒有加燈的那份（L.amb 夜裡為主角與人物加過燈）
const AM = [0, 0, 0]; let xlF = -1; const xlU = new Float32Array(12);
const MO = [0, 0, 0];      // 自家院子的夜裡月色亮一些：看得見每一塊田
function base(p) { let a = IN.ambBase; const b0 = a; if (IN.room && IN.room.edit && LON > 0) { MO[0] = a[0] * (1 + .58 * LON); MO[1] = a[1] * (1 + .66 * LON); MO[2] = a[2] * (1 + .74 * LON); a = MO; } else if (IN.room && IN.room.inn && LON > 0) { MO[0] = a[0] * (1 + .78 * LON); MO[1] = a[1] * (1 + .44 * LON); MO[2] = a[2] * (1 + .08 * LON); a = MO; /* 酒樓夜裡滿堂燈火：遠處的角落也是暖的 */ } if (p.u('uAmb') !== null) gl.uniform3f(p.u('uAmb'), a[0], a[1], a[2]); if (p.u('uBa') !== null) gl.uniform3f(p.u('uBa'), b0[0], b0[1], b0[2]); if (p.u('uXL') !== null) { if (xlF !== FRAME_N) { xlF = FRAME_N; const s = L.amb; AM[0] = a[0]; AM[1] = a[1]; AM[2] = a[2]; L.amb = AM; xlU.set(XL.light(L)); L.amb = s; XL.light(L); } gl.uniform3fv(p.u('uXL'), xlU); } }
const KIND = { cloud: 0, bamboo: 1, paper: 2, town: 3, dark: 4 }, lampNow = () => clamp((XX.atmo && XX.atmo.lamp || 0) * 1.3, 0, 1);
function uni(p) {
  gl.useProgram(p); setCommon(p); base(p); const d = IN.room, O = IN.O, u = n => p.u(n); gl.uniform4f(u('uLo'), O[0] - 4, O[2] - 4, d.size[0] + 8, d.size[1] + 8); gl.uniform4f(u('uRm'), O[0], O[2], d.back || 0, O[1]); gl.uniform4f(u('uBd'), O[1], KIND[d.surround.kind] || 0, time % 7200, 0); gl.uniform4f(u('uBt'), O[0], O[2], lampNow(), 0);
  const lp = clamp((XX.atmo && XX.atmo.lamp || 0) * 1.3, 0, 1); if (u('uLn') !== null) { gl.uniform1i(u('uLn'), nL); gl.uniform4fv(u('uLp'), uP); gl.uniform4fv(u('uLc'), uC); gl.uniform4fv(u('uLr'), uR); gl.uniform1f(u('uLk'), XX.lensK || 1); gl.uniform1f(u('uOn'), lp); gl.uniform1f(u('uBk'), 1); CK.fill(lp); CK[7] = 1; gl.uniform1fv(u('uCk'), CK);
    const v = VP, x = P.x, y = P.y + .95, z = P.z, w = v[3] * x + v[7] * y + v[11] * z + v[15], vw = FSR.on ? FSR.w : canvas.width, vh = FSR.on ? FSR.h : canvas.height; gl.uniform4f(u('uHr'), ((v[0] * x + v[4] * y + v[8] * z + v[12]) / w * .5 + .5) * vw, ((v[1] * x + v[5] * y + v[9] * z + v[13]) / w * .5 + .5) * vh, 1.45 / (IN.view ? IN.view.h : 11) * vh, 0); }
  XX.bindTex(K.txt, 7); if (LM) XX.bindTex(LM, 18);
}
const CK = new Float32Array(8);
const VS_ = []; let VN = 0; const part = s => s.rim || s.hole > 0 || s.fade > 0 || s.clip < 1e8;
function seen(s) { const m = s.m, r = m.r; if (s.kind === 'roof') return sphereVis(s.x, s.y + m.top / 2, s.z, r + 1); if (s.kind === 'wall' || s.kind === 'cap') { const w = s.w || s.of.w; if (w.house != null && !w.cut && w.unseen && HS[w.house] && HS[w.house].k <= 0 && IN.cutaway !== 'all') return false;      // 屋頂蓋著：後面兩面牆外側背著鏡頭、裡側在屋裡，隔牆也看不見
    return sphereVis(s.x + w.ux * r / 2, s.y + m.top / 2, s.z + w.uz * r / 2, r / 2 + m.top / 2 + .6); } return true; }
function draw(refl) {
  if (refl || !GL.on) return; prep(); ST.draws = ST.tris = 0; const ps = prog(true), ph = prog(false); gl.disable(gl.CULL_FACE); flatFirst(true); uni(ps); const O = IN.O;
  void O; VN = 0; for (let i = 0; i < SH.length; i++) { const e = SH[i]; if (e.fade < 1 && seen(e)) { VS_[VN++] = e; if (e.m.T) tileVis(e); } }
  for (const b of BT) dBatch(b, 0, 1, 1); for (let i = 0; i < GN; i++) { const g = GR[i]; if (!one(g)) dInst(g, g.a, g.n, 0, g.m.p + g.m.s); } for (let i = 0; i < VN; i++) { const e = VS_[i]; if (!part(e) && !oneS(e)) e.m.T ? dTiles(e, 0, 1) : dShell(e, 0, e.m.p + e.m.s); }
  if (ph !== ps) uni(ph); for (let i = 0; i < VN; i++) { const e = VS_[i]; if (e.m.T) dTiles(e, part(e) ? 0 : 2, 3); else if (part(e) || oneS(e)) dShell(e, 0, e.m.n); else dShell(e, e.m.p + e.m.s, e.m.l + e.m.h); } for (const b of BT) dBatch(b, 2, 3, 1); for (let i = 0; i < GN; i++) { const g = GR[i]; if (one(g)) dInst(g, g.a, g.n, 0, g.m.p + g.m.s + g.m.l + g.m.h); else dInst(g, g.a, g.n, g.m.p + g.m.s, g.m.l + g.m.h); dInst(g, g.ha, g.hn, 0, g.m.n); }
  gl.bindVertexArray(null); flatFirst(false);
}
// ---- 小圖：把真正的物件拍成圖（佈置的卡片用）。parts: [{ k, opt, x, y, z, r }]，回傳 canvas；著色器還沒好就回 null ----------------------------
GL.mesh = fn => mesh(fn, 0);
let TH = null, T1 = null;
GL.snap = function (parts, px, o) {
  if (!GL.on || !got(want())) return null; o = o || {}; const N = px * 2; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const L1 = [];
  const TT = [];
  for (const q of parts) { const kd = IN.kinds[q.k]; if (kd && kd.tree && XX.trees && XX.trees.st.ready) { const E = XX.trees.extra, n0 = E.length, s = kd.tree.s * (q.opt && q.opt.s || 1); if (XX.trees.add({ kind: kd.tree.kind, x: 0, y: 0, z: 0, s, rot: 1.1, seed: .37 })) { const t = E.pop(), M = XX.trees.st.M[t._k], a = M.rad * s * .82; void n0; TT.push(t); x0 = Math.min(x0, -a); x1 = Math.max(x1, a); z0 = Math.min(z0, -a); z1 = Math.max(z1, a); y0 = Math.min(y0, 0); y1 = Math.max(y1, M.top * s); } continue; }
    const m = kd && (q.m || meshOf(q.o || (q.o = { k: q.k, kind: kd, opt: q.opt || {} }))); if (!m) continue; const a = (q.r || 0) * PI / 2, c = Math.cos(a), s = Math.sin(a), X = q.x || 0, Y = q.y || 0, Z = q.z || 0; for (const i of [0, 2]) for (const j of [1, 3]) { const bx = m.box[i], bz = m.box[j], wx = X + c * bx + s * bz, wz = Z - s * bx + c * bz; x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); z0 = Math.min(z0, wz); z1 = Math.max(z1, wz); } y0 = Math.min(y0, Y + m.y0); y1 = Math.max(y1, Y + m.top); L1.push([m, X, Y, Z, a]); }
  if (!L1.length && !TT.length) return null; if (!TH || TH.n !== N) { if (TH) { gl.deleteFramebuffer(TH.f); gl.deleteTexture(TH.t); gl.deleteRenderbuffer(TH.d); } TH = { n: N, f: gl.createFramebuffer(), t: gl.createTexture(), d: gl.createRenderbuffer(), a: new Uint8Array(N * N * 4) }; gl.activeTexture(gl.TEXTURE0 + 18); gl.bindTexture(gl.TEXTURE_2D, TH.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); if (LM) gl.bindTexture(gl.TEXTURE_2D, LM); gl.activeTexture(gl.TEXTURE0); gl.bindRenderbuffer(gl.RENDERBUFFER, TH.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, N, N); gl.bindRenderbuffer(gl.RENDERBUFFER, null); }
  if (!T1) { T1 = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 18); gl.bindTexture(gl.TEXTURE_2D, T1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 0])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); if (LM) gl.bindTexture(gl.TEXTURE_2D, LM); gl.activeTexture(gl.TEXTURE0); }
  const O = IN.O, d = IN.room, cx = O[0] + d.size[0] / 2, cz = O[2] + d.size[1] / 2, cy = O[1] + 60, pit = (o.pitch == null ? 34 : o.pitch) * PI / 180, sp = Math.sin(pit), cp = Math.cos(pit), yw = IN.YAW + (o.yaw || 0), r = [-Math.cos(yw), 0, Math.sin(yw)], f = [Math.sin(yw) * cp, -sp, Math.cos(yw) * cp], u = [Math.sin(yw) * sp, cp, Math.cos(yw) * sp];
  let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const X of [x0, x1]) for (const Y of [y0, y1]) for (const Z of [z0, z1]) { const a = X * r[0] + Z * r[2], b = X * u[0] + Y * u[1] + Z * u[2]; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
  const h = Math.max(a1 - a0, b1 - b0, o.min || .5) / 2 * 1.08, am = (a0 + a1) / 2, bm = (b0 + b1) / 2, M4 = new Float32Array(16), D0 = 14, W = [cx, cy, cz], row = (i, v, k, c) => { M4[i] = v[0] * k; M4[i + 4] = v[1] * k; M4[i + 8] = v[2] * k; M4[i + 12] = c - (v[0] * W[0] + v[1] * W[1] + v[2] * W[2]) * k; }; row(0, r, 1 / h, -am / h); row(1, u, 1 / h, -bm / h); row(2, f, 1 / D0, 0); M4[15] = 1;
  const keep = { VP, cp: Array.from(cam.pos), l: ['dir', 'sun', 'amb', 'hor', 'zen'].map(k => [k, L[k]]), ab: IN.ambBase }, vp = gl.getParameter(gl.VIEWPORT), fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
  try {
    VP = M4; const e = [cx + am * r[0] + bm * u[0] - f[0] * 30, cy + bm * u[1] - f[1] * 30, cz + am * r[2] + bm * u[2] - f[2] * 30]; for (let i = 0; i < 3; i++) cam.pos[i] = e[i];   // eslint-disable-line no-global-assign
    L.dir = [.05, .80, .60]; L.sun = [1.02, .94, .80]; L.amb = [.50, .51, .55]; IN.ambBase = L.amb; L.hor = [.62, .64, .66]; L.zen = [.42, .50, .62]; xlF = -1;
    gl.bindFramebuffer(gl.FRAMEBUFFER, TH.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, TH.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, TH.d); gl.viewport(0, 0, N, N); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); flatFirst(true);
    const p = prog(false); uni(p); gl.uniform1i(p.u('uLn'), 0); gl.uniform4f(p.u('uRm'), O[0], O[2], 0, cy + Math.min(0, y0)); CK.fill(.75); CK[7] = 1; gl.uniform1fv(p.u('uCk'), CK); gl.uniform1f(p.u('uOn'), .6); XX.bindTex(T1, 18);
    for (const q of L1) { const m = q[0]; gl.vertexAttrib4f(5, cx + q[1], cy + q[2], cz + q[3], q[4]); gl.vertexAttrib4f(6, 0, 0, 1e9, 0); gl.vertexAttrib4f(7, 1, 1, 1, .3); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n || m.p + m.s + m.l + m.h, m.ty, 0); }
    gl.bindVertexArray(null); flatFirst(false); if (TT.length) { const E = XX.trees.extra, sv = E.splice(0, E.length); for (const t of TT) { t.x = cx; t.y = cy; t.z = cz; E.push(t); } try { extractPlanes(VP); drawTrees(false); } finally { E.length = 0; for (const t of sv) E.push(t); extractPlanes(keep.VP); } } gl.pixelStorei(gl.PACK_ALIGNMENT, 4); gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, TH.a);
  } finally { VP = keep.VP; for (let i = 0; i < 3; i++) cam.pos[i] = keep.cp[i]; for (const [k, v] of keep.l) L[k] = v; IN.ambBase = keep.ab; xlF = -1; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(vp[0], vp[1], vp[2], vp[3]); if (LM) XX.bindTex(LM, 18); }   // eslint-disable-line no-global-assign
  const c0 = document.createElement('canvas'); c0.width = c0.height = N; const g0 = c0.getContext('2d'), im = g0.createImageData(N, N), A = TH.a; for (let y = 0; y < N; y++) im.data.set(A.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); g0.putImageData(im, 0, 0);
  const c1 = document.createElement('canvas'); c1.width = c1.height = px; const g = c1.getContext('2d'); g.imageSmoothingQuality = 'high'; g.shadowColor = 'rgba(48,30,14,.55)'; g.shadowBlur = px * .035; g.shadowOffsetY = px * .018; g.drawImage(c0, 0, 0, px, px); g.shadowColor = 'transparent'; g.drawImage(c0, 0, 0, px, px); return c1;
};
draw.label = 'interior:draw'; draw.interior = true;
function shadow(c) {
  if (!GL.on || !dep) return; prep(); const t0 = ST.tris, d0 = ST.draws; gl.useProgram(dep); setCommon(dep); gl.uniform1f(dep.u('uBk'), 1); if (c.i < 2 || c.low) { for (const b of BT) dBatch(b, 1, 2, 2); for (let i = 0; i < GN; i++) { const g = GR[i]; dInst(g, g.ca, g.cn, g.m.p, g.m.s + g.m.l); } }
  for (const s of SH) if (s.cast) { const h = s.hole, f = s.fade, k = s.clip; s.hole = 0; s.fade = 0; s.clip = 1e9; dShell(s, s.m.p, s.m.s + s.m.l); s.hole = h; s.fade = f; s.clip = k; } gl.bindVertexArray(null); if (c.i === 0) ST.shTris = ST.tris - t0; ST.tris = t0; ST.draws = d0;
}
shadow.label = 'interior:shadow'; shadow.interior = true;
function halos() { if (!GL.on || !halo || !nL) return; gl.useProgram(halo); setCommon(halo); gl.uniform4fv(halo.u('uLp'), uP); gl.uniform4fv(halo.u('uLc'), uC); gl.uniform1f(halo.u('uAs'), rndH() / rndW()); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.depthMask(false); gl.bindVertexArray(fsVAO); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, nL); gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true); stats.draws++; }
let WB = null, WA = null, WN = 0, WK = '', WN0 = 0, WV_ = null, WQ = null, WX = 0, WZ_ = 0, WF_ = 0; const WD = new Float32Array(11 * 6 * 7 * 16);
function beams() {
  if (!GL.on || !beam || XL.on() && qName === 'low' && AQ.lvl > 2) return; const s = L.sun, D = L.dir, nt = lampNow(), lum = s[0] * .3 + s[1] * .5 + s[2] * .2; if (lum < .05) return; let n = WN, n0 = WN0; const O = IN.O; let kq = 0; for (let i = 0; i < HS.length; i++) kq += HS[i].k * (i + 1);
  if (WV_ !== IN.walls() || WQ !== kq || Math.abs(WX - D[0]) + Math.abs(WZ_ - D[2]) + Math.abs(WF_ - D[1]) > .004) { WV_ = IN.walls(); WQ = kq; WX = D[0]; WZ_ = D[2]; WF_ = D[1]; n = n0 = 0; WK = ''; const dy = Math.max(.58, Math.min(.9, D[1])), hl = hyp(D[0], D[2]) || 1, hk = Math.sqrt(1 - dy * dy), dx = D[0] / hl * hk, dz = D[2] / hl * hk, vt = (x, y, z, u, v, t, a, R) => { if (n >= WD.length / 11) return; WD.set([x, y, z, u, v, t, a, R[0], R[1], R[2], R[3]], n++ * 11); };
  for (const pass of [0, 1]) { if (pass) n0 = n; HS.forEach((q, i) => { if (q.k < .05) return; const h = q.h, R = [O[0] + h.x, O[2] + h.z, O[0] + h.x + h.w, O[2] + h.z + h.d]; for (const w of IN.walls()) { if (w.house !== i || w.inner) continue; const f = (D[0] * w.nx + D[2] * w.nz) / hl; if (f < .16) continue; const A = q.k * sst(.16, .5, f), Y = O[1] + w.y; for (const o of w.open) { if (o.kind !== 'win' && o.style === 'closed') continue; const P0 = t => [O[0] + w.x0 + w.ux * t - w.nx * .1, O[2] + w.z0 + w.uz * t - w.nz * .1], go = (p, y, yy) => { const l = (y - yy) / dy; return [p[0] - dx * l, Y + yy, p[1] - dz * l]; }, y0 = Math.max(o.y0, .02), y1 = o.y1;
    if (!pass) { const a = P0(o.a + .06), b = P0(o.b - .06), yy = .05, c = [go(a, y0, yy), go(b, y0, yy), go(b, y1, yy), go(a, y1, yy)], U = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const k of [0, 1, 2, 0, 2, 3]) vt(...c[k], U[k][0], U[k][1], 1, A, R); }
    else for (let k = 0; k < 6; k++) { const p = P0(lerp(o.a + .1, o.b - .1, k / 5)), a = [p[0], Y + y0, p[1]], b = [p[0], Y + y1, p[1]], c = go(p, y1, .06), e = go(p, y0, .06), V4 = [a, b, c, e], U = [[0, 0], [0, 1], [1, 1], [1, 0]]; for (const j of [0, 1, 2, 0, 2, 3]) vt(...V4[j], U[j][0], U[j][1], 2, A, R); } } } }); }
  WN = n; WN0 = n0; WK = 'new'; } if (!n) return; if (!WB) { WB = gl.createBuffer(); WA = gl.createVertexArray(); gl.bindVertexArray(WA); gl.bindBuffer(gl.ARRAY_BUFFER, WB); for (const [i, c, o] of [[0, 3, 0], [1, 4, 12], [2, 4, 28]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, 44, o); } }
  gl.bindVertexArray(WA); gl.bindBuffer(gl.ARRAY_BUFFER, WB); if (WK === 'new') { WK = ''; gl.bufferData(gl.ARRAY_BUFFER, WD.subarray(0, n * 11), gl.DYNAMIC_DRAW); } gl.useProgram(beam); setCommon(beam); gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE); flatFirst(false);
  if (n0) { gl.blendFuncSeparate(gl.DST_COLOR, gl.ONE, gl.ZERO, gl.ONE); gl.uniform3f(beam.u('uCol'), s[0] * lerp(2.3, .42, nt), s[1] * lerp(2.0, .62, nt), s[2] * lerp(1.55, 1.05, nt)); gl.drawArrays(gl.TRIANGLES, 0, n0); } if (n > n0) { gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.uniform3f(beam.u('uCol'), s[0] * lerp(.085, .030, nt), s[1] * lerp(.075, .042, nt), s[2] * lerp(.055, .070, nt)); gl.drawArrays(gl.TRIANGLES, n0, n - n0); } gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true); stats.draws += 2;
}
beams.label = 'interior:beams'; beams.interior = true;
halos.label = 'interior:halos'; halos.interior = true;
XX.onReady(() => {
  { const f = drawTrees; drawTrees = refl => { if (!IN.active || refl) return f(refl); const s = L.amb; L.amb = IN.ambBase; XL.light(L); try { f(refl); } finally { L.amb = s; XL.light(L); } }; }      // 院裡的樹照外面的天光，不吃屋裡的燈
  XX.draw.push(draw); XX.drawShadow.push(shadow); (XX.drawFx = XX.drawFx || []).push(beams, halos);
  const sk = window.XX_sky; window.XX_sky = function (w, h) { if (!IN.active || !bg) return sk ? sk(w, h) : false; gl.useProgram(bg); setCommon(bg); base(bg); gl.uniformMatrix4fv(bg.u('uInv'), false, invVP); const d = IN.room, O = IN.O; gl.uniform4f(bg.u('uBd'), O[1], KIND[d.surround.kind] || 0, time % 7200, 0); gl.uniform4f(bg.u('uBt'), O[0], O[2], lampNow(), 0); gl.bindVertexArray(fsVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); stats.draws++; return true; };
}, 'interior:gl');
})();
