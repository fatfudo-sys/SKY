// 92-s2-stage-gl.js — 舞台的畫法：自己的 WebGL2 畫布（世界停畫、關掉時整個釋放）。
//   一趟陰影 → 實體（金玉木石共用一支程式）→ 火、煙、火星、丹（不寫深度）→ 泛光、景深、調色。開場時烘一次環境光遮蔽與反射用的室內立方圖。
//   著色器守則見 docs/modules/perf.md：像素著色器裡沒有常數陣列、沒有 flat、沒有 discard，取樣都在分支外。
const XX = window.XX, CS = XX && XX._cs; if (!CS) return;
const { TAU, clamp, lerp } = CS.u, hyp = Math.hypot;
const H = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;\n';
const NB = 24; CS.NB = NB;

const VS = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aB;layout(location=3) in vec2 aT;layout(location=4) in vec4 aC;layout(location=5) in vec4 aM;layout(location=6) in vec4 aK;
uniform mat4 uVP;uniform mat4 uB[${NB}];uniform sampler2D uAO;uniform int uV0;out vec3 vW,vN,vO;out vec2 vT;out vec4 vC,vM,vK,vA;
void main(){mat4 b=uB[int(aB+.5)];vec4 w=b*vec4(aP,1.);vW=w.xyz;vO=aP;vN=mat3(b)*aN;vT=aT;vC=aC;vM=aM;vK=aK;int i=gl_VertexID+uV0;vA=uV0<0?vec4(0.,1.,0.,1.):texelFetch(uAO,ivec2(i&1023,i>>10),0);gl_Position=uVP*w;}`;
const VSZ = `layout(location=0) in vec3 aP;layout(location=2) in float aB;uniform mat4 uVP;uniform mat4 uB[${NB}];void main(){gl_Position=uVP*uB[int(aB+.5)]*vec4(aP,1.);}`;
const FSZ = 'out vec4 o;void main(){o=vec4(1.);}';
// uLP：xyz 位置、w 光源大小（0＝平行光，xyz 是方向）。0 主光（有影）1 月光（穿窗）2 爐火 3 4 燈
const FS = `in vec3 vW,vN,vO;in vec2 vT;in vec4 vC,vM,vK,vA;out vec4 o;
uniform vec3 uCam;uniform float uT;uniform sampler2DArray uPat;uniform sampler2D uNz;uniform samplerCube uEnv;uniform sampler2DShadow uSM;uniform mat4 uSV;uniform vec4 uSX;
uniform vec4 uLP[6];uniform vec3 uLC[6];uniform vec3 uAmb,uAmb2;uniform vec3 uF1,uF2;uniform vec4 uHeat;uniform vec4 uRune;uniform vec4 uWin;uniform vec4 uQ;uniform vec4 uLeg[4];uniform vec4 uFog;uniform vec4 uHot;
float rampN(vec2 p){return texture(uNz,p).r;}
vec3 bb(float t){return vec3(1.,.13,.015)*smoothstep(0.,.55,t)*1.1+vec3(.55,.42,.05)*smoothstep(.35,.95,t)*1.6+vec3(.2,.4,.55)*smoothstep(.8,1.3,t)*1.6;}
void main(){
 vec3 P=vW,V=normalize(uCam-P),G=normalize(vN+1e-6);int K=int(vK.x*255.+.5);float lay=floor(vM.x*255.+.5);
 // 刻紋
 vec4 pt=texture(uPat,vec3(vT,lay));vec3 dx=dFdx(P),dy=dFdy(P);vec2 tx=dFdx(vT),ty=dFdy(vT);
 vec3 px=cross(dy,G),py=cross(G,dx),T=px*tx.x+py*ty.x,B=px*tx.y+py*ty.y;float im=inversesqrt(max(dot(T,T),dot(B,B))+1e-14);
 vec2 g=(pt.xy*2.-1.)*vM.y*3.2;vec3 N=G-(T*g.x+B*g.y)*im;
 // 物體自己的雜訊（三面）
 vec3 aw=abs(G);aw=pow(aw,vec3(4.));aw/=aw.x+aw.y+aw.z;vec3 q=vO*.83;vec4 nz=texture(uNz,q.zy)*aw.x+texture(uNz,q.xz)*aw.y+texture(uNz,q.xy)*aw.z;
 vec4 nf=texture(uNz,vO.xy*4.1+vO.z*2.7);
 vec3 alb=vC.rgb*vC.rgb;float ro=vM.z,me=vM.w,cav=pt.a*2.-1.,hi=pt.z,pat=vK.y,ao=vA.a,sss=0.;vec3 em=vec3(0.);float str=vM.y;
 float edge=clamp(cav*str*1.6,0.,1.),pit=clamp(-cav*str*1.8,0.,1.);
 if(K==1){ // 銅：凹處生綠，凸處磨亮
  float w=smoothstep(.30,.80,nz.r*.75+nz.g*.35+pit*.55-edge*.55+(1.-ao)*.35)*pat;vec3 vg=mix(vec3(.050,.135,.105),vec3(.15,.30,.235),nf.g);
  alb*=.72+.5*nz.g;alb=mix(alb,alb*1.5,edge*.55);alb=mix(alb,vg,w*.88);me*=1.-w*.85;ro=mix(ro+(nz.b-.5)*.22+(nz.g-.5)*.2,.82,w);ro-=edge*.13;alb*=1.-pit*.62;}
 else if(K==2){ // 玉：通透，裡頭有雲絮
  float v=smoothstep(.35,.75,nz.r+.35*(nz.g-.5));alb=mix(alb,alb*.42+vec3(.02,.035,.03),v*pat);alb=mix(alb,min(alb*1.5+.05,vec3(1.)),smoothstep(.62,.8,nz.g)*.45);ro+=(nz.b-.5)*.06;sss=1.;alb*=1.-pit*.35;}
 else if(K==3){alb*=.42+1.05*hi*.9;alb*=.75+.5*nz.r;ro+=(.5-hi)*.2;alb*=1.-pit*.3;} // 木
 else if(K==4){alb*=mix(.86+.2*nz.g,.62+.62*nz.g,step(.01,pat));alb*=.72+.42*hi;alb=mix(alb,alb*vec3(.80,.86,.80),smoothstep(.45,.7,nz.r)*.6*step(.01,pat));alb*=1.-pit*.55;ro+=(nz.b-.5)*.1;} // 石、陶
 else if(K==5){ // 爐口裡的火
  vec2 u=vT*vec2(1.,.9)+vec2(0.,-uT*.32);float n=texture(uNz,u*.42).g*.62+texture(uNz,u*1.05+vec2(.3,-uT*.2)).r*.5;float f=smoothstep(.22,.78,n+.16-vC.a*.1);em=(uF1*.42+mix(uF1*1.9,uF2*2.7,f)*f*f*1.7)*uQ.x*(.35+vC.a);alb=vec3(.02);me=0.;ro=.9;}
 else if(K==6){alb*=.8+.4*nz.g;ro+=(nz.b-.5)*.18-edge*.1;alb*=1.-pit*.6;em=bb(uHot.x*(vK.y))*(uHot.x*vK.y)*(.65+.6*nz.g)*(1.-.45*smoothstep(.5,.72,nz.r)*step(uHot.x,1.05))*2.4;} // 鐵；vK.y＝燒紅
 else if(K==7){em=alb*vC.a*7.*(.62+.38*hi)*uQ.y;alb*=.4;} // 燈紙
 else if(K==8){vec2 u=P.xz*1.9;vec2 w=texture(uNz,u+uT*vec2(.021,.013)).rg+texture(uNz,u*1.7-uT*vec2(.017,.024)).gr-1.;N=normalize(N+vec3(w.x,0.,w.y)*(.10+uHot.y*.5));ro=.05;} // 水
 else if(K==9){alb*=.72+.5*nz.g;float f=max(dot(G,V),0.);em=alb*pow(1.-min(f,1.),3.)*.35;} // 布
 else if(K==10){float c=smoothstep(.42,.62,nz.g+.22*nf.r);em=mix(uF1*1.5,uF2*1.1,c)*smoothstep(.40,.74,nf.g*.55+nz.r*.55+.07*sin(uT*2.3+vO.x*31.+vO.z*17.))*uQ.x*1.5;alb=mix(vec3(.018),vec3(.09),smoothstep(.55,.8,nf.r));ro=.95;} // 炭
 else if(K==11){ // 窗外夜色：月、遠山、竹影
  vec2 u=vT;vec3 sk=mix(vec3(.055,.105,.17),vec3(.012,.026,.06),smoothstep(.0,1.,u.y));float md=length((u-vec2(.63,.66))*vec2(1.,1.));sk+=vec3(.95,1.,1.02)*smoothstep(.092,.085,md)*(1.2-.5*nf.r)*1.5+vec3(.20,.29,.38)*exp(-md*4.6);
  float m1=.36+.16*texture(uNz,vec2(u.x*.55,.13)).r+.10*sin(u.x*7.+1.),m2=.20+.22*texture(uNz,vec2(u.x*.8,.57)).r;sk=mix(vec3(.028,.055,.085),sk,smoothstep(m1-.006,m1+.012,u.y));sk=mix(vec3(.012,.026,.040),sk,smoothstep(m2-.005,m2+.008,u.y));sk+=vec3(.05,.08,.10)*exp(-pow((u.y-.24)*7.,2.))*.55;
  float by=u.x+.035*sin(u.y*2.+1.)+.012*sin(uT*.7+u.y*3.);float bs=0.;for(int i=0;i<3;i++){float f=float(i),x=by-(.10+.085*f+.02*sin(f*9.));bs=max(bs,smoothstep(.013-.002*f,.010-.002*f,abs(x))*(.8+.2*step(.03,abs(fract(u.y*4.+f*.37)-.5))));}
  vec2 lf=vec2(u.x*3.1+.3*sin(uT*.6),u.y*3.1);float le=texture(uNz,lf*vec2(.52,.20)+vec2(lf.y*.20,-lf.x*.13)).b;bs=max(bs,smoothstep(.60,.66,le)*smoothstep(.55,.10,u.x+.25*(1.-u.y)));sk=mix(sk,vec3(.006,.013,.017),bs);em=sk*alb*2.1;alb=vec3(0.);ro=1.;}
 else {alb*=.86+.28*nz.g;ro+=(nz.b-.5)*.14-edge*.08;alb*=1.-pit*.45;}
 // 錯金：紋樣凸起處貼金；符光：紋樣發亮
 float gi=vK.w*smoothstep(.42,.60,hi);alb=mix(alb,vec3(.95,.62,.22)*(.8+.3*nz.g),gi);me=mix(me,1.,gi);ro=mix(ro,.30,gi);sss*=1.-gi;
 em+=uRune.rgb*uRune.a*vK.z*smoothstep(.35,.62,hi)*(.75+.25*sin(uT*2.+vO.y*9.+vO.x*3.));
 // 爐腹燒熱
 float ht=(1.-smoothstep(uHeat.x,uHeat.y,vO.y))*uHeat.z*step(.5,vM.w+sss);em+=(bb(ht*.9)*.55+uF1*.25*ht)*ht*(.35+.65*nz.g)*(1.-.5*edge);
 N=normalize(N);float nv=clamp(dot(N,V),.02,1.);ro=clamp(ro,.06,1.);vec3 F0=mix(vec3(.042),alb,me),df=alb*(1.-me);
 float a=ro*ro;vec3 R=reflect(-V,N);R=normalize(mix(R,N,a*.6));
 // 影
 vec3 sp=(uSV*vec4(P+G*uSX.y,1.)).xyz;float sh=0.;for(int i=0;i<9;i++){vec2 d=(vec2(float(i%3),float(i/3))-1.)*uSX.x*1.35;sh+=textureLod(uSM,vec3(sp.xy+d,sp.z-uSX.z),0.);}sh*=.11111;
 vec2 sb=abs(sp.xy-.5);sh=mix(sh,1.,step(.495,max(sb.x,sb.y)));
 // 月光穿過圓窗與窗櫺
 vec3 M=uLP[1].xyz;float wt=(uWin.z-P.z)/min(M.z,-1e-3);vec2 wp=P.xy+M.xy*wt-uWin.xy;float wr=length(wp),so=.010+.018*wt;float gob=smoothstep(uWin.w,uWin.w-so*4.,wr)*step(0.,wt);
 vec2 lt=abs(fract(wp/.42+.5)-.5)*.42;gob*=smoothstep(.012,.012+so*2.,min(lt.x,lt.y));
 // 爐腳在地上拉出的長影
 float lg=1.;for(int i=0;i<4;i++){vec4 L4=uLeg[i];vec2 d=P.xz;float r=length(d),rl=length(L4.xy);float s=abs(d.x*L4.y-d.y*L4.x)/max(rl,.01);float w=L4.z*r/max(rl,.01);lg*=1.-L4.w*smoothstep(w*1.25,w*.55,s)*smoothstep(rl*.9,rl*1.15,r)*step(0.,dot(d,L4.xy))*(1.-smoothstep(0.,.55,P.y));}
 vec3 D=vec3(0.),S=vec3(0.);
 for(int i=0;i<6;i++){vec4 lp=uLP[i];vec3 L=lp.xyz-P*step(1e-4,lp.w);float d2=dot(L,L);L*=inversesqrt(d2+1e-8);float at=lp.w>0.?1./(d2+lp.w*lp.w+.05):1.,m=i==0?sh:i==1?gob:i==2?lg:1.;
  float nl=dot(N,L),wrp=clamp((nl+sss*.45)/(1.+sss*.45),0.,1.);nl=clamp(nl,0.,1.);float al=clamp(a+(lp.w>0.?lp.w*.45*inversesqrt(d2+.01):.02),0.,1.);vec3 h=normalize(L+V);float nh=clamp(dot(N,h),0.,1.),vh=clamp(dot(V,h),0.,1.),a2=al*al,dd=nh*nh*(a2-1.)+1.,k=al*.5;
  float spc=a2/(12.566*dd*dd+1e-5)/((nl*(1.-k)+k)*(nv*(1.-k)+k)+1e-4)*(a*a+.001)/(a2+.001);vec3 F=F0+(1.-F0)*pow(1.-vh,5.);vec3 c=uLC[i]*at*m;D+=c*wrp;S+=c*nl*spc*F;}
 // 環境
 vec3 bn=normalize(vA.rgb+N*.25+1e-4);vec3 ir=textureLod(uEnv,bn,5.).rgb*1.25+mix(uAmb2,uAmb,bn.y*.5+.5);vec3 ev=textureLod(uEnv,R,sqrt(ro)*5.).rgb;
 vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04);vec4 rr=ro*c0+c1;float a4=min(rr.x*rr.x,exp2(-9.28*nv))*rr.x+rr.y;vec2 ab=vec2(-1.04,1.04)*a4+rr.zw;
 float so2=clamp(pow(nv+ao,1.+3.*(1.-ro))-1.+ao,0.,1.);float hor=clamp(1.+dot(R,G),0.,1.);
 vec3 c=df*(D*.3183*mix(.55,1.,ao)+ir*ao)+S*mix(.6,1.,ao)+(ev+uAmb*.35)*(F0*ab.x+ab.y)*so2*hor*hor;
 // 玉透火光
 {vec3 L=uLP[2].xyz-P;float d2=dot(L,L);float th=pow(clamp(dot(V,-normalize(L+N*.5)),0.,1.),3.)*.6+.22;c+=sss*alb*uLC[2]*th/(d2+.35)*.24;}
 c+=em;float fg=1.-exp(-max(distance(uCam,P)-uFog.w,0.)*.055);c=mix(c,uFog.rgb,fg);o=vec4(c,1.);}`;

const VSF = 'out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
// 逐頂點的環境光遮蔽：四十幾個方向各畫一張深度，頂點以點畫進貼圖累加（rgb 平均方向、a 能見）
const VSA = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aB;uniform mat4 uB[${NB}];uniform mat4 uD;uniform vec3 uDir;uniform sampler2D uZ;uniform int uV0;uniform float uH;out vec4 vC;
void main(){mat4 b=uB[int(aB+.5)];vec3 n=normalize(mat3(b)*aN+1e-6),p=(b*vec4(aP,1.)).xyz+n*.022+uDir*.018;vec3 s=(uD*vec4(p,1.)).xyz*.5+.5;float z=textureLod(uZ,s.xy,0.).r,v=step(s.z-.0004,z),w=max(dot(n,uDir),0.);vC=vec4(uDir*v*w,v*w);int i=gl_VertexID+uV0;gl_Position=vec4((float(i&1023)+.5)/512.-1.,(float(i>>10)+.5)/uH*2.-1.,0.,1.);gl_PointSize=1.;}`;
const FSA = 'in vec4 vC;out vec4 o;void main(){o=vC;}';
// ---- 貼片：火舌、火星、煙、光、環、花瓣、符、丹、圖像 ----
const VSS = `layout(location=0) in vec4 iP;layout(location=1) in vec4 iX;layout(location=2) in vec4 iY;layout(location=3) in vec4 iC;uniform mat4 uVP;out vec2 vU;out vec4 vC;out vec3 vW;out vec4 vS;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vU=q;vec2 c=q*2.-1.;vW=iP.xyz+iX.xyz*c.x+iY.xyz*c.y;vC=iC;vS=vec4(iP.w,iX.w,iY.w,0.);gl_Position=uVP*vec4(vW,1.);}`;
const FSS = `in vec2 vU;in vec4 vC;in vec3 vW;in vec4 vS;out vec4 o;uniform sampler2D uNz,uZ;uniform vec2 uZP;uniform vec3 uF1,uF2;uniform float uT;
void main(){float ty=floor(vS.x+.5),sd=vS.y,t=vS.z;vec2 c=vU*2.-1.;float y=vU.y,r=length(c),an=atan(c.y,c.x);
 vec2 u1=vU*.5,u2=vU;                                                      // 先算好取樣處，分支只挑結果
 if(ty==3.||ty==11.){u1=vec2(c.x*.16+sd,y*.30-uT*(.55+.25*fract(sd*7.)));u2=vec2(c.x*.42+sd*3.,y*.62-uT*1.05);}else if(ty==2.){u1=c*.16+vec2(sd,sd*1.7-t*.10);u2=c*.38+vec2(sd*2.,-t*.25);}else if(ty==4.){u1=vec2(an*.31831+sd,r*.4-uT*.1);}else if(ty==8.){u1=vec2(c.x*.3+sd,y*.12-uT*.05);u2=vec2(c.x*.9+sd,y*.05+uT*.03);}
 vec4 a=textureLod(uNz,u1,1.),b=textureLod(uNz,u2,1.);
 float z=textureLod(uZ,gl_FragCoord.xy/vec2(textureSize(uZ,0)),0.).r,zs=uZP.x/(z*2.-1.+uZP.y),zf=uZP.x/(gl_FragCoord.z*2.-1.+uZP.y),sf=ty==3.||ty==2.||ty==0.||ty==11.?clamp((zs-zf)*(ty==3.?9.:4.),0.,1.):smoothstep(-.004,.004,zs-zf);
 vec3 C=vC.rgb;float A=0.,al=vC.a;vec3 e=vec3(0.);
 if(ty==0.){float g=exp(-r*r*4.5)-.0111;e=C*max(g,0.)*al;}                                              // 光暈
 else if(ty==1.){float g=exp(-c.x*c.x*7.)*exp(-pow(abs(c.y-.35)*1.35,2.)*2.)*smoothstep(1.,.75,abs(c.y))*smoothstep(1.,.6,abs(c.x));e=C*g*al*(1.+3.*exp(-c.x*c.x*40.));} // 火星
 else if(ty==2.){float n=a.r*.7+b.g*.45;float d=smoothstep(1.,.15,r+(n-.55)*.9)*smoothstep(1.,.7,r);A=d*al*(.55+.6*n);o=vec4(C*A*sf,A*sf);return;}                    // 煙
 else if(ty==3.){float w=(a.r-.5)*1.15*y+(b.g-.5)*.5*y;float x=c.x+w;float sh=pow(max(1.-y,0.),.72)*(.40+.6*smoothstep(0.,.22,y))*.62+.012;float d=1.-abs(x)/sh;float n=b.r*.55+a.g*.5;
  float f=smoothstep(.0,.65,d-(n-.42)*1.5*y-y*.12)*smoothstep(1.,.62,y)*smoothstep(0.,.12,y);float co=smoothstep(.45,1.1,d*(1.15-y*.95)+(b.r-.5)*.5);
  vec3 cl=mix(uF1*vec3(.75,.55,.6),uF1*1.25,smoothstep(0.,.5,f));cl=mix(cl,uF2*1.7,co*f);e=cl*f*al*(1.35-.6*y);e+=uF1*vec3(.35,.45,1.)*.16*al*smoothstep(.22,.02,y)*smoothstep(.55,.1,abs(c.x));}   // 火舌
 else if(ty==4.){float n=a.r;float w=vC.a;float g=exp(-pow((r-.80-(n-.5)*.09)*(9.+20.*t),2.));e=C*g*w*(.6+.9*n);}      // 光環
 else if(ty==5.){float k=exp(-abs(c.x)*22.)*exp(-abs(c.y)*2.6)+exp(-abs(c.y)*22.)*exp(-abs(c.x)*2.6);k*=smoothstep(1.,.3,r);e=C*(k+exp(-r*r*50.))*al;} // 星芒
 else if(ty==6.){vec2 p=c*vec2(1.15,1.);float w=.52*pow(max(1.-p.y*p.y,0.),.6)*(1.-.28*p.y);float d=smoothstep(0.,.10,w-abs(p.x))*smoothstep(1.,.95,abs(p.y));A=d*al;vec3 k=mix(C,vec3(1.),.35*y)*(.65+.35*smoothstep(.0,.3,abs(p.x-.08)))*1.1;o=vec4(k*A*sf,A*sf);return;} // 花瓣
 else if(ty==7.){float q=abs(fract(an*1.90986+sd)-.5)*2.;float g=smoothstep(1.,.1,r)*smoothstep(.04,.18,r);e=C*g*g*(.35+.65*smoothstep(.35,.95,q*(.7+.6*a.g)))*al;}                 // 放射光
 else if(ty==8.){float g=exp(-c.x*c.x*3.)*smoothstep(1.,.55,abs(c.x))*smoothstep(0.,.12,y)*smoothstep(1.,.25,y);e=C*g*(.55+.9*a.r*b.g)*al;}                       // 光柱、月光
 else if(ty==9.){float n=a.g+b.r-.9;float x=c.x+(b.g-.5)*1.3*smoothstep(0.,.3,y)*smoothstep(1.,.7,y)+n*.25;e=C*(exp(-abs(x)*26.)*2.2+exp(-abs(x)*6.)*.35)*al*smoothstep(1.,.9,abs(c.x))*smoothstep(0.,.03,y)*smoothstep(1.,.97,y);} // 電弧
 else if(ty==10.){float g=exp(-pow((r-.72)*26.,2.))+.55*exp(-pow((r-.90)*40.,2.));float tk=smoothstep(.40,.5,abs(fract(an*3.8197+uT*.08*sign(sd-.5))-.5));g+=smoothstep(.76,.78,r)*smoothstep(.86,.84,r)*tk*.8;e=C*g*al;} // 法陣
 else if(ty==11.){float n=a.r*.6+b.g*.6;float d=smoothstep(1.,.1,abs(c.x)*(1.25-.35*y)+(n-.6)*1.1)*smoothstep(0.,.15,y)*smoothstep(1.,.35,y);A=d*al;o=vec4(C*A*sf,A*.35*sf);return;} // 蒸汽
 o=vec4(e*sf,A);}`;
// ---- 丹：貼片上算球面。uK：紋數、完美、廢、亮；uC 色 ----
const VSP = `uniform mat4 uVP;uniform vec4 uP;uniform vec3 uR,uU;out vec2 vU;out vec3 vW;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vU=c*1.6;vW=uP.xyz+(uR*c.x+uU*c.y)*uP.w*1.6;gl_Position=uVP*vec4(vW,1.);}`;
const FSP = `in vec2 vU;in vec3 vW;out vec4 o;uniform vec3 uR,uU,uCam,uC,uF1;uniform vec4 uK;uniform mat3 uM;uniform float uT,uA;uniform samplerCube uEnv;uniform sampler2D uNz,uZ;
float ln(vec3 q,float y,float s){float a=atan(q.z,q.x);float w=y+.085*sin(a*3.+s)+.035*sin(a*7.+s*2.7);float d=abs(q.y-w)/max(sqrt(1.-min(q.y*q.y,.98)),.2);float cu=abs(length(vec2(fract(a*1.4324+s*.3)-.5,(q.y-w-.10)*3.2))-.20);return smoothstep(.055,.022,d)+smoothstep(.052,.02,cu)*smoothstep(.34,.2,abs(q.y-w-.1));}
void main(){float r2=dot(vU,vU);float z=textureLod(uZ,gl_FragCoord.xy/vec2(textureSize(uZ,0)),0.).r;float vis=step(gl_FragCoord.z,z+.0002);vec3 V=normalize(uCam-vW);
 float bump=uK.z*.10*(texture(uNz,vU*.35+.2).g-.5);float R2=r2*(1.+bump*2.);float a=smoothstep(1.015,.975,sqrt(R2));vec3 F=normalize(cross(uR,uU));vec3 n=normalize(uR*vU.x+uU*vU.y+F*sqrt(max(1.-R2,0.)));vec3 q=uM*n;
 vec4 t=texture(uNz,q.xy*.42+.5),t2=texture(uNz,q.zy*.42+.13);vec4 nz=mix(t,t2,smoothstep(.4,.7,abs(q.x)));vec4 cr=texture(uNz,(q.xy+q.z)*.23);
 float li=0.;if(uK.x>.5)li+=ln(q,uK.x>1.5?(uK.x>2.5?-.46:-.28):0.,1.)*step(.5,uK.x);if(uK.x>1.5)li+=ln(q,uK.x>2.5?.0:.28,2.6);if(uK.x>2.5)li+=ln(q,.46,4.4);li=clamp(li,0.,1.);
 vec3 al=uC*(.80+.35*nz.g);al=mix(al,min(al*1.35+.06,vec3(1.)),smoothstep(.55,.75,nz.r));float ro=.24+.12*nz.b;vec3 gold=vec3(1.,.72,.28);
 vec3 wa=vec3(.030,.026,.024)*(.5+1.3*nz.g);float ck=smoothstep(.055,.0,abs(cr.r-.5))*uK.z;al=mix(al,wa,uK.z);ro=mix(ro,.92,uK.z);al=mix(al,gold,li*.85);
 float nv=clamp(dot(n,V),0.,1.);vec3 L=normalize(vec3(-.45,.75,.62)),h=normalize(L+V);float nl=clamp(dot(n,L)*.75+.25,0.,1.),sp=pow(clamp(dot(n,h),0.,1.),mix(140.,8.,ro))*(1.-ro)*3.;
 vec3 e=textureLod(uEnv,reflect(-V,n),ro*5.).rgb,am=textureLod(uEnv,n,5.).rgb+vec3(.10,.095,.09);float fr=pow(1.-nv,4.);
 vec3 c=al*(nl*2.0+am*1.6)+sp*(1.-uK.z*.9)+e*(.05+.75*fr)*(1.-uK.z*.8)*1.3;c+=al*fr*.9*(1.-uK.z);                 // 蠟亮的丹衣
 c+=gold*li*(1.1+.5*sin(uT*3.+q.y*6.)+uK.w*1.1);c+=uF1*ck*(.5+.4*sin(uT*4.+q.x*9.))*1.3;c+=uC*uK.y*fr*2.;
 float gl=max(1.-sqrt(r2)/1.6,0.);vec3 ha=mix(uC,gold,uK.y*.7)*gl*gl*uK.w*1.25*(1.-uK.z);
 o=vec4((c*a+ha*(1.-a))*uA*vis,a*uA*vis);}`;
// ---- 圖像：材料、成品 ----
const FSI = `in vec2 vU;in vec3 vW;out vec4 o;uniform sampler2D uI,uZ,uNz;uniform vec4 uK;uniform vec3 uC;uniform float uT,uA;
void main(){vec2 u=vU/1.6*.8+.5;u.y=1.-u.y;float z=textureLod(uZ,gl_FragCoord.xy/vec2(textureSize(uZ,0)),0.).r;float vis=step(gl_FragCoord.z,z+.0002);
 // 廢器：沿一道折線斷成兩截，各自挪開，斷口還有餘燼
 vec2 df=vec2(.036,-.020)*uK.z,ua=u-df,ub=u+df;float za=.055*(abs(fract((ua.x+ua.y)*4.3)-.5)*4.-1.)+.03*sin((ua.x+ua.y)*23.),zb=.055*(abs(fract((ub.x+ub.y)*4.3)-.5)*4.-1.)+.03*sin((ub.x+ub.y)*23.);float sa=ua.x-ua.y-za,sb=zb-ub.x+ub.y;
 vec4 ta=texture(uI,ua),tb=texture(uI,ub);float ka=smoothstep(-.004,.004,sa),kb=smoothstep(-.004,.004,sb)*(1.-ka*ta.a);vec4 t=mix(ta,ta*ka+tb*kb,uK.z);float em=uK.z*(exp(-max(sa,0.)*26.)*ka+exp(-max(sb,0.)*26.)*kb)*t.a;
 vec2 e=smoothstep(vec2(0.),vec2(.02),u)*smoothstep(vec2(1.),vec2(.98),u);t*=e.x*e.y;
 float h=textureLod(uI,u,4.).a+.8*textureLod(uI,u,5.5).a;vec2 e2=smoothstep(vec2(-.1),vec2(.16),u)*smoothstep(vec2(1.1),vec2(.84),u);h*=e2.x*e2.y;vec3 c=t.rgb/max(t.a,.004);c=c*c*(1.25+uK.x*.5);float sw=exp(-pow((u.x+u.y-1.-(fract(uT*.22)*4.-2.))*7.,2.));c+=sw*.55*uK.y*vec3(1.,.93,.78);c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.42,.37,.34),uK.z);c+=vec3(1.5,.42,.06)*em*(.6+.4*sin(uT*4.));
 vec3 ho=uK.w*(uC*2.4+vec3(.6,.3,.05));c=mix(c,ho*(.6+.7*c),clamp(uK.w,0.,1.)*.92);o=vec4((c*t.a+uC*h*uK.x*(1.-t.a)*.62)*uA*vis,t.a*uA*vis);}`;
// ---- 靈龍：完美時繞著光柱盤旋而上。骨 0＝身（aP.x 沿身、yz 斷面）、骨 1＝頭 ----
const VSG = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aB;layout(location=3) in vec2 aT;uniform mat4 uVP;uniform vec4 uS,uY;out vec3 vN,vW;out vec2 vT;out float vS;
vec3 pt(float s){float q=s*uY.z,a=uS.x+q*uS.y,r=mix(uS.z,uS.w,smoothstep(0.,1.,q))+.06*sin(q*17.);return vec3(sin(a)*r,mix(uY.x,uY.y,q)+.05*sin(q*23.+uS.x),cos(a)*r*.92+.05);}
void main(){float s=aB<.5?aP.x:1.;vec3 p=pt(s),T=normalize(pt(s+.004)-pt(s-.004)),O=normalize(vec3(p.x,.55,p.z)),B=normalize(cross(O,T)),U=cross(T,B);float w=.088*pow(max(sin(3.1416*clamp(.03+s*.80,0.,1.)),0.),.6);
 if(aB<.5){vW=p+(U*aP.y+B*aP.z)*w;vN=U*aP.y+B*aP.z;}else{vW=p+(T*aP.z+U*aP.y+B*aP.x)*.46;vN=T*aN.z+U*aN.y+B*aN.x;}vT=aT;vS=s;gl_Position=uVP*vec4(vW,1.);}`;
const FSG = `in vec3 vN,vW;in vec2 vT;in float vS;out vec4 o;uniform sampler2DArray uPat;uniform vec3 uCam,uC;uniform vec4 uY;uniform float uT;
void main(){vec4 p=texture(uPat,vec3(vT,6.));vec3 N=normalize(vN+1e-5),V=normalize(uCam-vW),L=normalize(vec3(-.35,.75,.55));N*=dot(N,V)<0.?-1.:1.;float f=pow(1.-clamp(dot(N,V),0.,1.),2.);
 float d=.10+.62*clamp(dot(N,L),0.,1.);float sc=mix(.25,1.2,p.z);float fl=.85+.30*sin(vS*34.-uT*4.);float sp=pow(max(dot(N,normalize(L+V)),0.),30.)*p.z;
 vec3 c=uC*(d*sc*fl*1.05+f*.7)+vec3(1.,.90,.62)*(sp*1.3+f*f*.35);o=vec4(c*uY.w,1.);}`;
const FSB = 'in vec2 vU;out vec4 o;uniform sampler2D uI;uniform vec2 uX;uniform float uM;void main(){vec4 a=textureLod(uI,vU+uX*vec2(-1,-1),0.)+textureLod(uI,vU+uX*vec2(1,-1),0.)+textureLod(uI,vU+uX*vec2(-1,1),0.)+textureLod(uI,vU+uX*vec2(1,1),0.)+textureLod(uI,vU,0.)*4.;a*=.125;if(uM>.5){a.rgb=min(a.rgb,vec3(24.));float l=max(max(a.r,a.g),a.b);a.rgb*=smoothstep(.75,2.4,l)*.9+.05;}o=a;}';
const FSD = 'in vec2 vU;out vec4 o;uniform sampler2D uI,uZ;uniform vec2 uX,uZP;uniform float uFD;void main(){vec4 s=vec4(0.);for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 u=vU+uX*(vec2(float(i),float(j))-1.5)*1.7;float z=uZP.x/(textureLod(uZ,u,0.).r*2.-1.+uZP.y);float k=clamp((z-uFD)*.42,0.,1.)+.004;s+=vec4(min(textureLod(uI,u,0.).rgb,vec3(9.)),1.)*k;}o=vec4(s.rgb/s.a,s.a/16.);}';
// 先把遠處糊掉，再畫火與煙：不然煙會被背景的模糊蓋掉
const FSX = 'in vec2 vU;out vec4 o;uniform sampler2D uD,uZ;uniform vec2 uZP;uniform float uFD;void main(){float z=uZP.x/(textureLod(uZ,vU,0.).r*2.-1.+uZP.y);float k=clamp((z-uFD)*.34,0.,.88);o=vec4(textureLod(uD,vU,0.).rgb*k,k);}';
const FSC = `in vec2 vU;out vec4 o;uniform sampler2D uI,uL;uniform vec4 uG;uniform vec2 uS;uniform vec4 uFl;
float hs(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 tm(vec3 x){x*=.72;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=textureLod(uI,vU,0.).rgb; c+=textureLod(uL,vU,0.).rgb*uG.x;c+=uFl.rgb*uFl.a;vec2 q=(vU-uS)*vec2(1.,.9);c*=1.-uG.y*smoothstep(.35,.95,length(q));c=tm(c*uG.z);float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.06);c=mix(c,c*vec3(1.03,1.,.95)+vec3(.0,.004,.012)*(1.-l),.8);
 c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41667))-.055,step(.0031308,c));o=vec4(c+(hs(gl_FragCoord.xy)-.5)/255.,1.);}`;

const mul4 = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const nrm = v => { const l = hyp(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const look = (e, t, u) => { const z = nrm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = nrm(crs(u || [0, 1, 0], z)), y = crs(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
const frus = (l, r, b, t, n, f) => new Float32Array([2 * n / (r - l), 0, 0, 0, 0, 2 * n / (t - b), 0, 0, (r + l) / (r - l), (t + b) / (t - b), -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
const orth = (s, n, f) => new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
const ident = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
CS.m = { mul4, nrm, crs, dot, look, ident };
/** 給檢查用：所有程式的原始碼 */
CS.programs = () => ({ solid: [H + VS, H + FS], depth: [H + VSZ, H + FSZ], ao: [H + VSA, H + FSA], sprite: [H + VSS, H + FSS], pill: [H + VSP, H + FSP], icon: [H + VSP, H + FSI], spirit: [H + VSG, H + FSG], bloom: [H + VSF, H + FSB], dof: [H + VSF, H + FSD], mix: [H + VSF, H + FSX], comp: [H + VSF, H + FSC] });

const MAXS = 640;
CS.Renderer = function (canvas, q) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!CS.keep }); if (!gl) return null;
  const R = this, hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear'); gl.getExtension('EXT_float_blend');
  const par = gl.getExtension('KHR_parallel_shader_compile'), CF = hdr ? gl.RGBA16F : gl.RGBA8, CT = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  Object.assign(R, { gl, q, hdr, lost: false, stats: { draws: 0, tris: 0, ms: 0 }, meshes: [], bones: Array.from({ length: NB }, ident), F: { a: [1, .3, .06], b: [1, .8, .4] }, lights: { p: new Float32Array(24), c: new Float32Array(18) } });
  // ---- 程式：先全部送出，之後才問結果 ----
  const src = CS.programs(), P = {}, wait = {};
  for (const k in src) { const p = gl.createProgram(); for (let i = 0; i < 2; i++) { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, src[k][i]); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); wait[k] = p; }
  R.compiled = () => !par || Object.values(wait).every(p => gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR));
  const use = k => { let p = P[k]; if (!p) { const h = wait[k]; if (!gl.getProgramParameter(h, gl.LINK_STATUS) && !gl.isContextLost()) { const lg = gl.getAttachedShaders(h).map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(h); throw new Error('craftStage ' + k + ': ' + lg.slice(0, 600)); } p = P[k] = { h, l: {} }; } gl.useProgram(p.h); return n => (n in p.l ? p.l[n] : (p.l[n] = gl.getUniformLocation(p.h, n))); };
  const tex = (tg, o) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(tg, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, o.min || gl.LINEAR], [gl.TEXTURE_MAG_FILTER, o.mag || gl.LINEAR], [gl.TEXTURE_WRAP_S, o.wrap || gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, o.wrap || gl.CLAMP_TO_EDGE]]) gl.texParameteri(tg, k, v); return t; };
  const bind = (u, n, i, t, tg) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(tg || gl.TEXTURE_2D, t); gl.uniform1i(u(n), i); };
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const vao0 = gl.createVertexArray(), fbo = (c, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (c) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); return f; };
  let pat = null, nzt = null, env = null, aoT = null, aoF = null, aoH = 1, nVert = 0;
  R.setTextures = (P0, N, nz, NN) => { pat = tex(gl.TEXTURE_2D_ARRAY, { min: gl.LINEAR_MIPMAP_LINEAR, wrap: gl.REPEAT }); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, N, N, CS.LAYERS, 0, gl.RGBA, gl.UNSIGNED_BYTE, P0); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); if (aniso) gl.texParameteri(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, q > 1 ? 6 : 3); nzt = tex(gl.TEXTURE_2D, { min: gl.LINEAR_MIPMAP_LINEAR, wrap: gl.REPEAT }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, NN, NN, 0, gl.RGBA, gl.UNSIGNED_BYTE, nz); gl.generateMipmap(gl.TEXTURE_2D); };
  // ---- 模型。shell 的網格不擋環境光（四壁） ----
  R.mesh = (d, o) => {
    const m = Object.assign({ nv: d.nv, ni: d.ni, v0: nVert, on: true, vao: gl.createVertexArray(), vb: gl.createBuffer(), ib: gl.createBuffer() }, o); nVert += d.nv; gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, d.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d.i, gl.STATIC_DRAW);
    const A = (i, n, t, z, of) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, z, CS.STRIDE, of); }; A(0, 3, gl.FLOAT, false, 0); A(1, 3, gl.SHORT, true, 12); A(2, 1, gl.SHORT, false, 18); A(3, 2, gl.FLOAT, false, 20); A(4, 4, gl.UNSIGNED_BYTE, true, 28); A(5, 4, gl.UNSIGNED_BYTE, true, 32); A(6, 4, gl.UNSIGNED_BYTE, true, 36); gl.bindVertexArray(null); R.meshes.push(m); return m;
  };
  R.drop = m => { const i = R.meshes.indexOf(m); if (i < 0) return; R.meshes.splice(i, 1); gl.deleteBuffer(m.vb); gl.deleteBuffer(m.ib); gl.deleteVertexArray(m.vao); if (!R.meshes.length) nVert = 0; else nVert = Math.max(...R.meshes.map(x => x.v0 + x.nv)); }; R.setBase = n => { nVert = n; };
  const B16 = new Float32Array(NB * 16), bones = u => { for (let i = 0; i < NB; i++) B16.set(R.bones[i], i * 16); gl.uniformMatrix4fv(u('uB'), false, B16); };
  const elems = (m, count) => { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.ni, gl.UNSIGNED_INT, 0); if (count !== false) { R.stats.draws++; R.stats.tris += m.ni / 3; } };
  // ---- 遮蔽 ----
  R.bakeAO = function* (rad, cy, dirs) {
    const h = Math.max(1, Math.ceil(nVert / 1024)); if (aoT) gl.deleteTexture(aoT); if (aoF) gl.deleteFramebuffer(aoF); aoH = h; aoT = tex(gl.TEXTURE_2D, { min: gl.NEAREST, mag: gl.NEAREST }); gl.texImage2D(gl.TEXTURE_2D, 0, CF, 1024, h, 0, gl.RGBA, CT, null); aoF = fbo(aoT); gl.viewport(0, 0, 1024, h); gl.clearColor(0, 0, 0, hdr ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT); if (!hdr) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); return; }
    const N = q > 1 ? 1024 : 768, z = tex(gl.TEXTURE_2D, { min: gl.NEAREST, mag: gl.NEAREST }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, N, N, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); const zf = fbo(null, z); gl.drawBuffers([gl.NONE]);
    for (let k = 0; k < dirs; k++) {
      const t = (k + .5) / dirs, y = 1 - 2 * t, r = Math.sqrt(1 - y * y), a = k * 2.399963, d = [Math.cos(a) * r, y, Math.sin(a) * r], e = [d[0] * 12, cy + d[1] * 12, d[2] * 12], D = mul4(orth(rad, 1, 24), look(e, [0, cy, 0], Math.abs(y) > .95 ? [1, 0, 0] : [0, 1, 0]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, zf); gl.viewport(0, 0, N, N); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); let u = use('depth'); bones(u); gl.uniformMatrix4fv(u('uVP'), false, D); for (const m of R.meshes) if (!m.shell && !m.spirit && m.on) elems(m, false);
      gl.bindFramebuffer(gl.FRAMEBUFFER, aoF); gl.viewport(0, 0, 1024, h); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); u = use('ao'); bones(u); gl.uniformMatrix4fv(u('uD'), false, D); const w = 4 / dirs; void w; gl.uniform3fv(u('uDir'), d); gl.uniform1f(u('uH'), h); bind(u, 'uZ', 0, z); for (const m of R.meshes) if (!m.spirit) { gl.uniform1i(u('uV0'), m.v0); gl.bindVertexArray(m.vao); gl.drawArrays(gl.POINTS, 0, m.nv); }
      if (k % 6 === 5) yield k / dirs;
    }
    R.aoK = 4 / dirs; gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.deleteTexture(z); gl.deleteFramebuffer(zf);
    // 正規化：累加值乘 4/方向數
    const t2 = tex(gl.TEXTURE_2D, { min: gl.NEAREST, mag: gl.NEAREST }); gl.texImage2D(gl.TEXTURE_2D, 0, CF, 1024, h, 0, gl.RGBA, CT, null); const f2 = fbo(t2), u = use('bloom'); gl.viewport(0, 0, 1024, h); gl.bindVertexArray(vao0); bind(u, 'uI', 0, aoT); gl.uniform2f(u('uX'), 0, 0); gl.uniform1f(u('uM'), 0); gl.enable(gl.BLEND); gl.blendColor(4 / dirs, 4 / dirs, 4 / dirs, 4 / dirs); gl.blendFunc(gl.CONSTANT_COLOR, gl.ZERO); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.deleteTexture(aoT); gl.deleteFramebuffer(aoF); aoT = t2; aoF = f2; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  // ---- 陰影 ----
  const SN = [1024, 1536, 2048][q], smT = tex(gl.TEXTURE_2D, {}); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SN, SN, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); const smF = fbo(null, smT); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  let SV = ident(); R.shadowDirty = true; R.shadowR = 3.1; R.shadowY = 1.1;
  const shadow = () => { if (!R.shadowDirty) return; R.shadowDirty = false; const d = nrm(Array.from(R.lights.p.subarray(0, 3))), c = [0, R.shadowY, 0], L = mul4(orth(R.shadowR, 1, 16), look([d[0] * 8, c[1] + d[1] * 8, d[2] * 8], c)); SV = mul4(new Float32Array([.5, 0, 0, 0, 0, .5, 0, 0, 0, 0, .5, 0, .5, .5, .5, 1]), L); gl.bindFramebuffer(gl.FRAMEBUFFER, smF); gl.viewport(0, 0, SN, SN); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); const u = use('depth'); bones(u); gl.uniformMatrix4fv(u('uVP'), false, L); for (const m of R.meshes) if (m.on && !m.shell && !m.spirit) elems(m); gl.disable(gl.POLYGON_OFFSET_FILL); };
  // ---- 實體 ----
  const solid = (VP, cam, env1, skip) => {
    const u = use('solid'), U = R.U; bones(u); gl.uniformMatrix4fv(u('uVP'), false, VP); gl.uniform3fv(u('uCam'), cam); gl.uniform1f(u('uT'), R.t); bind(u, 'uPat', 0, pat, gl.TEXTURE_2D_ARRAY); bind(u, 'uNz', 1, nzt); bind(u, 'uEnv', 2, env1, gl.TEXTURE_CUBE_MAP); bind(u, 'uSM', 3, smT); bind(u, 'uAO', 4, aoT);
    gl.uniformMatrix4fv(u('uSV'), false, SV); gl.uniform4f(u('uSX'), 1 / SN, 2 * R.shadowR / SN * 1.6 + .004, .0009, 0); gl.uniform4fv(u('uLP'), R.lights.p); gl.uniform3fv(u('uLC'), R.lights.c); gl.uniform3fv(u('uF1'), R.F.a); gl.uniform3fv(u('uF2'), R.F.b);
    for (const k of ['uAmb', 'uAmb2']) gl.uniform3fv(u(k), U[k]); for (const k of ['uRune', 'uWin', 'uQ', 'uFog', 'uHot']) gl.uniform4fv(u(k), U[k]); gl.uniform4fv(u('uLeg'), U.uLeg);
    for (const m of R.meshes) if (m.on && !m.spirit && m !== skip && !(skip && m.hero)) { gl.uniform4fv(u('uHeat'), m.heat || [0, 1, 0, 0]); gl.uniform1i(u('uV0'), m.noAO ? -1 : m.v0); elems(m); }
  };
  // 從爐心看出去的室內，做成立方圖當反射
  R.bakeEnv = pos => {
    const N = 128, dk = tex(gl.TEXTURE_CUBE_MAP, {}); for (let i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, CF, 1, 1, 0, gl.RGBA, hdr ? gl.FLOAT : gl.UNSIGNED_BYTE, hdr ? new Float32Array([.03, .03, .035, 1]) : new Uint8Array([24, 24, 26, 255]));
    if (!env) { env = tex(gl.TEXTURE_CUBE_MAP, { min: gl.LINEAR_MIPMAP_LINEAR }); for (let l = 0; l < 8; l++) for (let i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, l, CF, N >> l, N >> l, 0, gl.RGBA, CT, null); }
    shadow(); const f = gl.createFramebuffer(), rb = gl.createRenderbuffer(), n = .05, p = frus(-n, n, -n, n, n, 30); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.viewport(0, 0, N, N); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(...R.U.uFog.slice(0, 3), 1);
    [[1, 0, 0, 0, -1, 0], [-1, 0, 0, 0, -1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, -1], [0, 0, 1, 0, -1, 0], [0, 0, -1, 0, -1, 0]].forEach((d, i) => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, env, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); solid(mul4(p, look(pos, [pos[0] + d[0], pos[1] + d[1], pos[2] + d[2]], [d[3], d[4], d[5]])), pos, dk, true); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(rb); gl.deleteTexture(dk); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_CUBE_MAP, env); gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
  };
  // ---- 目標 ----
  let W = 0, Hh = 0, tg = null; const free = o => { if (!o) return; o.t.forEach(t => gl.deleteTexture(t)); o.f.forEach(f => gl.deleteFramebuffer(f)); o.r.forEach(r => gl.deleteRenderbuffer(r)); };
  R.size = (w, h) => {
    if (w === W && h === Hh) return; W = w; Hh = h; free(tg); const o = tg = { t: [], f: [], r: [] }, T = (a, b) => { const t = tex(gl.TEXTURE_2D, {}); gl.texImage2D(gl.TEXTURE_2D, 0, CF, a, b, 0, gl.RGBA, CT, null); o.t.push(t); return t; }, F = (c, d) => { const f = fbo(c, d); o.f.push(f); return f; };
    const s = q ? Math.min(4, gl.getParameter(gl.MAX_SAMPLES)) : Math.min(2, gl.getParameter(gl.MAX_SAMPLES)), rb = f => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, f, w, h); o.r.push(r); return r; }; o.ms = F(); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb(CF)); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb(gl.DEPTH_COMPONENT24));
    o.c = T(w, h); o.z = tex(gl.TEXTURE_2D, { min: gl.NEAREST, mag: gl.NEAREST }); o.t.push(o.z); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); o.res = F(o.c, o.z); o.cf = F(o.c);
    o.b = []; for (let i = 0, a = w >> 1, b = h >> 1; i < 6 && Math.min(a, b) > 6; i++, a >>= 1, b >>= 1) { const t = T(a, b); o.b.push({ t, f: F(t), w: a, h: b }); } o.dw = Math.max(1, w >> 2); o.dh = Math.max(1, h >> 2); o.d = T(o.dw, o.dh); o.df = F(o.d); o.d2 = T(o.dw, o.dh); o.d2f = F(o.d2); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  // ---- 貼片 ----
  const SD = new Float32Array(MAXS * 16), sv = gl.createVertexArray(), sb = gl.createBuffer(); gl.bindVertexArray(sv); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, SD.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  let ns = 0; R.cam = [0, 1, 6]; R.right = [1, 0, 0]; R.up = [0, 1, 0];
  /** 面向鏡頭的貼片；ax：[x, y, z] 時沿那個方向拉長（火舌、火星），hx 半寬、hy 半高 */
  R.clear = () => { ns = 0; R.balls.length = R.icons.length = R.spirits.length = 0; };
  R.sprite = (ty, x, y, z, hx, hy, c, a, seed, t, ax, rot) => {
    if (ns >= MAXS) return; const o = ns++ * 16; let X = R.right, Y = R.up; if (ax) { Y = nrm(ax); const v = [R.cam[0] - x, R.cam[1] - y, R.cam[2] - z]; X = nrm(crs(Y, v)); } else if (rot) { const k = Math.cos(rot), s = Math.sin(rot), A = X, B = Y; X = [A[0] * k + B[0] * s, A[1] * k + B[1] * s, A[2] * k + B[2] * s]; Y = [B[0] * k - A[0] * s, B[1] * k - A[1] * s, B[2] * k - A[2] * s]; }
    SD.set([x, y, z, ty, X[0] * hx, X[1] * hx, X[2] * hx, seed || 0, Y[0] * hy, Y[1] * hy, Y[2] * hy, t || 0, c[0], c[1], c[2], a], o);
  };
  /** 平放或任意平面的貼片 */
  R.plane = (ty, p, X, Y, c, a, seed, t) => { if (ns >= MAXS) return; SD.set([p[0], p[1], p[2], ty, X[0], X[1], X[2], seed || 0, Y[0], Y[1], Y[2], t || 0, c[0], c[1], c[2], a], ns++ * 16); };
  R.balls = []; R.icons = []; R.imgs = [];
  R.image = cv => { const t = tex(gl.TEXTURE_2D, { min: gl.LINEAR_MIPMAP_LINEAR }); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); R.imgs.push(t); return t; };
  R.dropImages = () => { R.imgs.forEach(t => gl.deleteTexture(t)); R.imgs.length = 0; };
  const quads = zp => {
    if (ns) { const u = use('sprite'); gl.uniformMatrix4fv(u('uVP'), false, R.VP); bind(u, 'uNz', 0, nzt); bind(u, 'uZ', 1, tg.z); gl.uniform2fv(u('uZP'), zp); gl.uniform3fv(u('uF1'), R.F.a); gl.uniform3fv(u('uF2'), R.F.b); gl.uniform1f(u('uT'), R.t); gl.bindVertexArray(sv); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, SD, 0, ns * 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ns); R.stats.draws++; R.stats.tris += ns * 2; ns = 0; }
  };
  const solo = () => {
    gl.bindVertexArray(vao0); const setup = (u, b, X, Y) => { gl.uniformMatrix4fv(u('uVP'), false, R.VP); gl.uniform4f(u('uP'), b.p[0], b.p[1], b.p[2], b.r); gl.uniform3fv(u('uR'), X); gl.uniform3fv(u('uU'), Y); gl.uniform4fv(u('uK'), b.k); gl.uniform3fv(u('uC'), b.c); gl.uniform1f(u('uT'), R.t); gl.uniform1f(u('uA'), b.a === undefined ? 1 : b.a); };
    if (R.icons.length) { const u = use('icon'); bind(u, 'uZ', 1, tg.z); bind(u, 'uNz', 2, nzt); for (const b of R.icons) { const k = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0), A = R.right, B = R.up; bind(u, 'uI', 0, b.t); setup(u, b, A.map((x, i) => x * k + B[i] * s), A.map((x, i) => B[i] * k - x * s)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); R.stats.draws++; } }
    if (R.balls.length) { const u = use('pill'); bind(u, 'uZ', 1, tg.z); bind(u, 'uNz', 2, nzt); bind(u, 'uEnv', 3, env, gl.TEXTURE_CUBE_MAP); gl.uniform3fv(u('uCam'), R.cam); gl.uniform3fv(u('uF1'), R.F.a); for (const b of R.balls) { setup(u, b, R.right, R.up); const a = b.spin || 0, c = Math.cos(a), s = Math.sin(a), d = Math.cos(b.tilt || .3), e = Math.sin(b.tilt || .3); gl.uniformMatrix3fv(u('uM'), false, [c, s * e, s * d, 0, d, -e, -s, c * e, c * d]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); R.stats.draws++; } }
    R.balls.length = 0; R.icons.length = 0;
  };
  /** 靈龍：{ m 網格, a 起角, turns, r0, r1, y0, y1, grow, k 亮, c 色 } */
  R.spirits = []; const spirit = () => { if (!R.spirits.length) return; const u = use('spirit'); gl.uniformMatrix4fv(u('uVP'), false, R.VP); bind(u, 'uPat', 0, pat, gl.TEXTURE_2D_ARRAY); gl.uniform3fv(u('uCam'), R.cam); gl.uniform1f(u('uT'), R.t); for (const q of R.spirits) { gl.uniform4f(u('uS'), q.a, q.turns * TAU, q.r0, q.r1); gl.uniform4f(u('uY'), q.y0, q.y1, q.grow, q.k); gl.uniform3fv(u('uC'), q.c); elems(q.m); } R.spirits.length = 0; };
  /** 一幀。v：{ eye, at, rect:[x0,y0,x1,y1] 0..1（y 向下）, half 直向半張角的正切, bloom, vig, exp, dof, focus, flash:[r,g,b,a] } */
  R.frame = v => {
    const st = R.stats; st.draws = st.tris = 0; const n = .3, f = 40, r = v.rect, s = v.half / Math.max(.02, (r[3] - r[1]) / 2) * n, as = W / Hh, cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, sx = s * as, PR = frus(-cx * sx, (1 - cx) * sx, -(1 - cy) * s, cy * s, n, f), VW = look(v.eye, v.at);
    R.VP = mul4(PR, VW); R.cam = v.eye; const px = R.right, py = R.up; void px; void py; R.right = [VW[0], VW[4], VW[8]]; R.up = [VW[1], VW[5], VW[9]]; const zp = [PR[14], PR[10]];
    gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); shadow(); gl.bindFramebuffer(gl.FRAMEBUFFER, tg.ms); gl.viewport(0, 0, W, Hh); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearColor(...R.U.uFog.slice(0, 3), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); solid(R.VP, v.eye, env); spirit(); gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, tg.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, tg.res); gl.blitFramebuffer(0, 0, W, Hh, 0, 0, W, Hh, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindVertexArray(vao0);
    if (v.dof) { const u = use('dof'); gl.bindFramebuffer(gl.FRAMEBUFFER, tg.df); gl.viewport(0, 0, tg.dw, tg.dh); bind(u, 'uI', 0, tg.c); bind(u, 'uZ', 1, tg.z); gl.uniform2f(u('uX'), 1 / W, 1 / Hh); gl.uniform2fv(u('uZP'), zp); gl.uniform1f(u('uFD'), v.focus); gl.drawArrays(gl.TRIANGLES, 0, 3); const b = use('bloom'); gl.uniform1f(b('uM'), 0); for (const [i, o, k] of [[tg.d, tg.d2f, 1], [tg.d2, tg.df, 1.6]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, o); bind(b, 'uI', 0, i); gl.uniform2f(b('uX'), k / tg.dw, k / tg.dh); gl.drawArrays(gl.TRIANGLES, 0, 3); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, tg.cf); gl.viewport(0, 0, W, Hh); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (v.dof) { const u = use('mix'); bind(u, 'uD', 0, tg.d); bind(u, 'uZ', 1, tg.z); gl.uniform2fv(u('uZP'), zp); gl.uniform1f(u('uFD'), v.focus); gl.drawArrays(gl.TRIANGLES, 0, 3); } v.back && v.back(); quads(zp); solo(); v.front && v.front(); quads(zp); gl.disable(gl.BLEND); gl.bindVertexArray(vao0);
    { const u = use('bloom'), B = tg.b; gl.uniform1f(u('uM'), 1); let src = tg.c, w = W, h = Hh; for (let i = 0; i < B.length; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, B[i].f); gl.viewport(0, 0, B[i].w, B[i].h); bind(u, 'uI', 0, src); gl.uniform2f(u('uX'), 1 / w, 1 / h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.uniform1f(u('uM'), 0); src = B[i].t; w = B[i].w; h = B[i].h; }
      gl.enable(gl.BLEND); gl.blendColor(.82, .82, .82, 1); gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE); for (let i = B.length - 1; i > 0; i--) { gl.bindFramebuffer(gl.FRAMEBUFFER, B[i - 1].f); gl.viewport(0, 0, B[i - 1].w, B[i - 1].h); bind(u, 'uI', 0, B[i].t); gl.uniform2f(u('uX'), 1 / B[i].w, 1 / B[i].h); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.BLEND); }
    { const u = use('comp'); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); bind(u, 'uI', 0, tg.c); bind(u, 'uL', 1, tg.b[0].t); gl.uniform4f(u('uG'), v.bloom, v.vig, v.exp, 0); gl.uniform2f(u('uS'), cx, 1 - cy); gl.uniform4fv(u('uFl'), v.flash || [0, 0, 0, 0]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    st.draws += 4 + tg.b.length * 2;
  };
  R.project = p => { const m = R.VP; if (!m) return null; const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5, .5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5]; };
  R.bytes = () => Math.round((R.meshes.reduce((a, m) => a + m.nv * CS.STRIDE + m.ni * 4, 0) + SN * SN * 4 + W * Hh * (8 + 4 + (8 + 4) * (q ? 4 : 2)) * 1.0 + W * Hh * 8 / 3 + nVert * 8) / 1048576);
  R.free = () => { const x = gl.getExtension('WEBGL_lose_context'); try { if (x && !gl.isContextLost()) x.loseContext(); } catch (e) { /* 已經沒了 */ } canvas.width = canvas.height = 1; };
};
