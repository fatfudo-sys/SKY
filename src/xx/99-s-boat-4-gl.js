// 99-s-boat-4-gl.js — 飛舟（四）：著色器、遠近三級、影子、會動的帆／翼／陣盤／燈、尾跡與光暈、面板裡的船。
//   顏色、船材、五行只是參數，換了不重建網格。完整與精簡兩套著色器（09-lite.js 的做法），沒有 flat 變數與常數陣列（perf.md）。
//   對外：XX.boatGL（make / portrait / view / peer / list）。說明：docs/modules/boat.md
(() => {
'use strict';
const XX = window.XX, K = XX && XX.qzKit, BK = XX && XX.boatKit; if (!BK || !BK.build) return;
const { M, S: SL, KD, BN, LY } = BK, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, clamp = BK.clamp, lerp = BK.lerp, STR = K.STR, cam = S.cam;
const G = XX.boatGL = { list: [], statics: [], stats: { draws: 0, tris: 0, shDraws: 0, mb: 0, buildMs: 0 }, off: false, hour: null };

// ---- 頂點 ----------------------------------------------------------------------------------------------------------------
const VSB = lite => `layout(location=0) in vec3 aP;layout(location=1) in vec4 aNT;layout(location=2) in vec2 aU;layout(location=3) in vec4 aC;layout(location=4) in vec4 aX;layout(location=5) in vec4 aE;
uniform int uLY[32];uniform mat4 uMd;uniform mat4 uB[14];uniform vec4 uMv;uniform vec4 uSt;   // uMv: 帆的鼓脹、旗、燈擺、組裝進度； uSt: 五行、船材材質層、畫影子（字與徽不投影）、相位
out vec4 vP;out vec4 vNs;out vec4 vTs;out vec4 vUa;out vec4 vCa;out vec4 vOl;
${lite ? XL.VS : ''}
vec3 od(vec2 e){vec3 v=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);if(v.y<0.)v.xz=(1.-abs(v.zx))*vec2(v.x>=0.?1.:-1.,v.z>=0.?1.:-1.);return normalize(v+1e-6);}
void main(){vec3 p=aP,n=od(aNT.xy),t=od(aNT.zw);int mt=int(aC.w*255.+.5)&31,bn=int(aE.x*255.+.5),f=int(aE.z*255.+.5),sl=f&7,kd=f>>3;float T=uTime+uSt.w,ax=aX.w;bool hide=uSt.z>.5&&(mt==20||mt==31&&aX.y>.2);
 if(kd==1){float w=sin(T*1.25+p.y*.5)*.10+sin(T*3.1+p.x*1.7+p.y*1.1)*.035+sin(T*7.3-p.y*2.3+p.x*3.1)*.012;p.z+=ax*(uMv.x*1.0+w*(1.2-.6*uMv.x));}
 else if(kd==2){float w=T*(4.6+2.5*uMv.y),q=ax*3.4;p.x+=sin(w-q*2.+p.y)*ax*(.16+.05*uMv.y);p.y+=(cos(w*.7-q*1.5)*.06-.34*(1.-uMv.y))*ax*ax;n=normalize(n+vec3(0.,0.,cos(w-q*2.+p.y)*.7*ax));}
 else if(kd==3){float h=aE.y*3.1875;p.x+=h*(sin(T*1.6+aP.z)*.055+uMv.z*.35);p.z+=h*(sin(T*1.27+aP.x*1.3)*.045-.30*uMv.y*uMv.y);}
 else if(kd==4){p.x+=sin(T*1.1+aP.z*.6)*ax*.35;p.y+=sin(T*1.35+aP.z*.5)*ax*.45;}
 mat4 A=uMd*uB[bn];p=(A*vec4(p,1.)).xyz;n=normalize(mat3(A)*n+1e-6);t=normalize(mat3(A)*t+1e-6);
 if(uMv.w<.999){float o=aE.w*.82,k=smoothstep(o,o+.16,uMv.w);vec3 d=vec3(sin(aE.w*61.),.35+.5*sin(aE.w*37.),cos(aE.w*53.));p+=d*(1.-k)*(1.-k)*7.;if(k<=.001)hide=true;}
 int ly=mt==10?int(uSt.y+.5):uLY[mt];vP=vec4(p,float(mt));vNs=vec4(n,float(sl));vTs=vec4(t,aX.z);vec2 u=aU*(32767./512.);
 if(mt==20){int w=int(ax*255.+.5);vec2 q=w==0?vec2(0.,.875):w==1?vec2(0.,.75):w==2?vec2(.5,.75):w==3?vec2(0.):vec2(.5,0.),z=w==0?vec2(1.,.125):w<3?vec2(.5,.125):vec2(.5);u=q+clamp(u,.004,.996)*z;}
 vUa=vec4(u,aX.x,aX.y);vCa=vec4(aC.rgb*(255./128.),ax);vOl=vec4(aP,float(ly));
 ${lite ? 'xlFar(p,n);' : ''}gl_Position=hide?vec4(2.,2.,2.,1.):uVP*vec4(p,1.);}`;

// ---- 像素。LT = 精簡版：不取材質貼圖，光用 XL 的三個常數 ----------------------------------------------------------------------
const FSB = lite => `${lite ? '#define LT 1\n' + XL.tab() + XL.FS + '\nstruct XMat{vec3 alb;vec3 n;float rough;float ao;float h;};' : XM_GLSL}
in vec4 vP;in vec4 vNs;in vec4 vTs;in vec4 vUa;in vec4 vCa;in vec4 vOl;out vec4 o;uniform sampler2D uTxt;uniform vec4 uPal[7];uniform vec4 uGl;uniform vec4 uHu;   // uGl: 燈、晶核、相生、時間；uHu: 船材種類、夜、帆階、受擊
float bar(float x,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x));}float lm(vec3 c){return dot(c,vec3(.30,.55,.15));}
float rune(vec2 q){vec2 c=floor(q),f=fract(q);float w=max(fwidth(q.x),fwidth(q.y)),b=f.y*3.,k=floor(b),v=smoothstep(.22-w*3.,.22+w*3.,.5-abs(fract(b)-.5)-.0),x=abs(f.x-.5),br=step(.5,hash12(vec2(c.x*7.3+k*3.1,c.y+2.)));return v*(1.-smoothstep(.40-w,.40+w,x))*(1.-br*(1.-smoothstep(.07-w,.07+w,x)));}   // 卦爻：三畫，或連或斷
void main(){if(vP.y<uClipY)discard;vec3 W=vP.xyz,O=vOl.xyz,E=uCam-W,N=normalize(vNs.xyz+1e-6);int MT=int(vP.w+.5),S=int(vNs.w+.5),L=int(vOl.w+.5);{vec3 q=cross(dFdx(W),dFdy(W));if(dot(N,q)*dot(q,E)<0.)N=-N;}
 float d=length(E);vec3 V=E/d,T=normalize(vTs.xyz-N*dot(vTs.xyz,N)+1e-6),B=cross(N,T),n=N,tr=vec3(0.),em=vec3(0.);vec2 U=vUa.xy,g1=dFdx(U),g2=dFdy(U);float px=max(length(g1),length(g2)),ao=vUa.z,sd=vTs.w,ax=vCa.w*255.,met=0.;vec4 pal=uPal[S];
 float n1=vnoise(O.xz*.9+O.y*.7+sd*9.),n2=vnoise(U*vec2(5.,1.1)+sd*37.);bool tex=MT!=16&&MT!=17&&MT!=20&&MT!=22&&MT!=30&&MT!=18&&MT!=23;
 XMat m;
#ifdef LT
 m=XMat(XM_MEAN[L].rgb,N,XM_MEAN[L].a,1.,.5);
#else
 vec2 k=vec2(1./XM_SD[L].x);if(MT>=3&&MT<=5)k*=vec2(.27,1.);xmEye=vec3(0.);vec2 uo=MT==10?vec2(U.x*.625+floor(hash12(vec2(floor(U.x/.20),sd))*8.)*.125,U.y*k.y+hash12(vec2(floor(U.x/.20),sd))*3.):U*k+sd*vec2(7.13,3.71);
 m=xmUVg(L,uo,g1*k,g2*k,N,T,B,d);
#endif
 vec3 alb=m.alb*vCa.rgb;float rough=m.rough,ref=lm(XM_MEAN[L].rgb*vCa.rgb);n=m.n;ao*=m.ao;
 if(!tex){alb=vCa.rgb;ref=lm(vCa.rgb);n=N;rough=.6;}
 if(MT==10){                                                   // 船殼：六種船材。板寬 20 公分，每 2.6 公尺一個對接
  float H=uHu.x,b=U.x/.20,id=floor(b),f=fract(b),e=min(f,1.-f)*.20,y=U.y/2.6+hash12(vec2(id,sd*5.)),iy=floor(y),fy=min(fract(y),1.-fract(y))*2.6,h=hash12(vec2(id,iy)+sd*3.),fd=1.-smoothstep(.02,.09,px),aa=px*.8+.0006;
  float j=max(1.-smoothstep(.004-aa,.006+aa,e),1.-smoothstep(.003-aa,.005+aa,fy))*fd;
  if(H<.5||H>1.5&&H<2.5){alb=mix(XM_MEAN[L].rgb*vCa.rgb,alb,.62);alb*=.84+.30*h;float w=smoothstep(.42,.9,n1);alb=mix(alb,vec3(lm(alb))*vec3(1.05,1.03,.98),.35*w);alb*=1.-.6*j;ao*=1.-.4*j;
   vec2 nq=vec2(e-.030,abs(fract(U.y/1.04)-.5)*1.04-.02);float nl=(1.-smoothstep(.007,.010+aa,length(nq)))*fd;alb=mix(alb,vec3(.13,.11,.10),nl*.85);
   if(H>1.5){float bz=abs(fract(U.y/1.04)-.5)*1.04,bb=1.-smoothstep(.085,.088+aa,bz);vec2 rq=vec2(fract(U.x/.10)-.5,(bz-.055)/.10)*.10;float rv=1.-smoothstep(.014,.017+aa,length(rq));vec3 ir=vec3(.27,.28,.31)*(.75+.5*n1);alb=mix(alb,ir*(1.+rv*.7),bb);met=bb*.75;rough=mix(rough,.46,bb);n=normalize(n+(B*sign(fract(U.y/1.04)-.5)*smoothstep(.07,.086,bz)*.5+T*rq.x*30.*rv)*bb*fd);ref=lm(vec3(.40,.35,.30));}}
  else if(H<1.5){float c=U.x/.075,ff=fract(c)-.5,ci=floor(c);n=normalize(n+T*ff*2.2*(1.-smoothstep(.01,.05,px)));ao*=1.-.55*smoothstep(.36,.5,abs(ff))*(1.-smoothstep(.01,.05,px));float nd=abs(fract(U.y/.42+hash12(vec2(ci,3.)))-.5);alb=mix(alb,vec3(.50,.44,.25),.62)*(.82+.34*hash12(vec2(ci,9.)));alb*=1.-.40*smoothstep(.475,.49,nd)*(1.-smoothstep(.02,.06,px));rough=.42;ref=.42;}
  else if(H<3.5){vec2 q=vec2(U.x/.60,U.y/1.3+.5*mod(floor(U.x/.60),2.)),c=floor(q),ff=min(fract(q),1.-fract(q))*vec2(.60,1.3);float g=min(ff.x,ff.y),v=vnoise(O.zy*vec2(1.6,2.6)+c*3.+vnoise(O.zy*4.)*1.6);alb=mix(vec3(.50,.66,.62),vec3(.78,.88,.84),smoothstep(.25,.8,v))*(.9+.16*hash12(c));alb=mix(alb,vec3(.34,.50,.48),smoothstep(.47,.5,v)*smoothstep(.55,.5,v)*.7);rough=.20;n=normalize(mix(n,N,.8));float gj=1.-smoothstep(.012,.015+aa,g);gj*=fd;alb=mix(alb,vec3(.80,.62,.28),gj);met=gj*.8;tr=alb*.22;ref=.74;em+=vec3(.02,.06,.06)*(1.-gj)*uGl.x;}
  else if(H<4.5){vec2 q=vec2(U.x/.50,U.y/.84+.5*mod(floor(U.x/.50),2.)),c=floor(q),f2=fract(q),ff=min(f2,1.-f2)*vec2(.50,.84);float g=min(ff.x,ff.y),pt=smoothstep(.55,.85,n1*.6+vnoise(O.zy*5.)*.5);alb=mix(vec3(.60,.34,.22),vec3(.74,.46,.30),hash12(c))*(.8+.35*m.h);alb=mix(alb,vec3(.30,.50,.43),pt*.55);met=.9*(1.-pt*.8);rough=mix(.34,.75,pt);n=normalize(n+(ff.x<ff.y?T*(f2.x<.5?-1.:1.):B*(f2.y<.5?-1.:1.))*(1.-smoothstep(.006,.022,g))*.55*fd);ao*=1.-.55*(1.-smoothstep(.003,.006+aa,g))*fd;vec2 r2=abs(ff-.045);float rv=(1.-smoothstep(.010,.013+aa,length(ff-.045)))*fd;alb*=1.+.5*rv;ref=.50;}
  else{float v=vnoise(O.zy*2.2+vnoise(O.zy*1.1)*2.),q=vnoise(O.zy*9.+O.x*5.);alb=mix(vec3(.17,.17,.22),vec3(.34,.32,.38),v*.6+q*.4);rough=.55;alb*=1.-.5*j;float sp=step(.972,hash12(floor(U*42.)));em+=vec3(1.,.78,.42)*sp*(.10+.5*uGl.x)*(1.-smoothstep(.01,.04,px))*(.6+.4*sin(uGl.w*2.+hash12(floor(U*42.))*40.));float vn=1.-smoothstep(.015,.05,abs(v-.52));em+=uPal[5].rgb*vn*.10*(.3+uGl.x);met=.25;ref=.29;}
  if(uGl.z>0.){float s=1.-smoothstep(.004,.022,abs(f-.5)*.20),pu=smoothstep(.72,1.,fract(U.y*.11-uGl.w*.16+hash12(vec2(id,1.7))))*step(.60,hash12(vec2(id,7.7)));em+=uPal[5].rgb*uPal[5].rgb*s*pu*uGl.z*(.7+1.6*uGl.x);}   // 相生：流光沿著板縫走
 }
 else if(MT==0||MT==1||MT==24){float w=smoothstep(.45,.95,ao)*smoothstep(.45,.85,n1);alb=mix(alb,vec3(lm(alb))*vec3(1.05,1.03,.98),.32*w)*(.90+.18*n2);
  if(MT==1){float b=U.x/.17,f=min(fract(b),1.-fract(b))*.17,aa=px*.8;float j=(1.-smoothstep(.004-aa,.006+aa,f))*(1.-smoothstep(.02,.08,px));alb*=(.84+.30*hash12(vec2(floor(b),sd*9.)))*(1.-.62*j);ao*=1.-.4*j;}
  if(MT==24){float a=px*.7,b=0.;vec2 q=U;if(ax>2.5&&ax<3.5){vec2 q3=q/vec2(.17,.19);b=max(bar(fract(q3.x)-.5,.10,a/.17),bar(fract(q3.y+.5*step(.5,fract(q3.x*.5)))-.5,.09,a/.19));if(b<.35&&px<.05)discard;b=px<.05?1.:.75;}else if(ax<.5)b=max(bar(fract(q.x/.115)-.5,.13,a/.115),bar(fract(q.y/.62)-.5,.035,a/.62));else if(ax<1.5)b=max(bar(fract(q.x/.15)-.5,.12,a/.15),bar(fract(q.y/.15)-.5,.12,a/.15));else{vec2 r=vec2(q.x+q.y,q.x-q.y)/.21;b=max(bar(fract(r.x)-.5,.09,a/.21),bar(fract(r.y)-.5,.09,a/.21));}
   if(ax<2.5)b=mix(b,ax<.5?.30:.40,smoothstep(.03,.09,px));alb=mix(vec3(.45,.41,.33),alb,b);em+=vec3(1.,.55,.20)*vUa.w*vUa.w*(1.-b)*uGl.x*uGl.x*.75;}}
 else if(MT==2){rough=min(rough,.42);alb=mix(XM_MEAN[L].rgb*vCa.rgb,alb,.45)*(.86+.24*n1);}
 else if(MT>=3&&MT<=5){float row=floor(U.x),fx=U.x-row-.5,a=abs(fx),on=MT==3?1.-smoothstep(.255,.285,a):MT==5?1.:0.,kk=1.-smoothstep(.16,.55,max(abs(g1.x),abs(g2.x))),kv=1.-smoothstep(.05,.17,max(abs(g1.y),abs(g2.y))),cv=U.y/.21+(on>.5?0.:.5),fc=fract(cv);
  if(MT==3){n=normalize(n+T*(on>.5?fx/.27:sign(fx)*(a-.5)/.23*.75)*1.1*kk);ao*=mix(1.,on>.5?1.-.30*smoothstep(.16,.27,a):.5+.3*smoothstep(.29,.5,a),kk);}else if(MT==4)ao*=mix(.86,.52+.42*smoothstep(.28,.5,a),kk);
  float lip=1.-smoothstep(0.,.16,fc);n=normalize(n-B*(lip*.5-.1)*kv);ao*=1.-.45*kv*smoothstep(.8,1.,fc);alb*=mix(1.,.80+.36*hash12(vec2(row*2.+on,floor(cv))+sd*17.),kv);rough=.30;met=.0;}
 else if(MT==6){                                                // 雕木：貼圖高低 → 受光，凸處貼金；aux 255 = 素雕（只有木紋與刀痕）
  if(ax<250.){vec2 q=vec2(U.x*.5,ax<.5?.625+clamp(U.y,.02,.98)*.125:.5+clamp(U.y,.02,.98)*.125),e=vec2(.0016,0.);vec2 gx=g1*vec2(.5,.125),gy=g2*vec2(.5,.125);float h0=textureGrad(uTxt,q,gx,gy).r;
#ifndef LT
   float hx=textureGrad(uTxt,q+e,gx,gy).r,hy=textureGrad(uTxt,q+e.yx,gx,gy).r;n=normalize(n+(T*(h0-hx)+B*(h0-hy))*1.7*(1.-smoothstep(.004,.03,px)));
#endif
   float g=smoothstep(.45,.75,h0);ao*=.62+.38*g;vec3 gd=vec3(.80,.60,.27)*(.85+.3*n1);alb=mix(alb*.72,gd,g*.9);met=g*.85;rough=mix(rough,.34,g);if(S>0){float l0=lm(XM_MEAN[L].rgb*vCa.rgb);alb=mix(mix(alb,pal.rgb*(lm(alb)/max(l0,.02)),pal.w*(1.-g)),alb,g);S=0;}}
  else{float cu=vnoise(O.zy*vec2(9.,17.)+O.x*7.);n=normalize(n+(T*(cu-.5)+B*(vnoise(O.yz*13.)-.5))*.28);alb*=.80+.34*cu;rough=.5;}}
 else if(MT==31&&vUa.w>.5){vec2 q=vec2(sd>.5?.5:0.,0.)+clamp(U,.004,.996)*.5;float t=smoothstep(.34,.62,textureGrad(uTxt,q,g1*.5,g2*.5).r);if(t<.3)discard;float lt=smoothstep(.62,.72,lm(uPal[2].rgb));alb=mix(vCa.rgb,vec3(.47,.17,.11),lt)*(.85+.25*n1);tr=alb*.4;rough=.5;met=.35*(1.-lt);if(uHu.z>2.5)em+=uPal[5].rgb*uPal[5].rgb*(.05+.8*uGl.x)*t;}
 else if(MT==13||MT==28||MT==29||MT==31){                       // 布、綢、旗、帆
  float wk=1.-smoothstep(.0005,.0018,px);if(MT!=28&&wk>0.){vec2 q=fract(U*330.)-.5;alb*=1.-.22*wk*abs(q.x+q.y);}
  if(MT==31){float s=U.x/.62,f=abs(fract(s)-.5),aa=px/.62;float se=1.-smoothstep(.010,.016+aa,.5-f);float st=(1.-smoothstep(.006,.010+aa,abs(.5-f-.030)))*step(.35,fract(U.y/.09));float k2=1.-smoothstep(.012,.05,px);alb*=1.-(.30*se+.22*st)*k2;ao*=1.-.2*se*k2;
   alb*=.88+.20*vnoise(U*vec2(.55,.35)+sd*31.)+.05*hash12(vec2(floor(s),2.));float cr=sin(U.x*2.1+3.*vnoise(U*.8+sd*3.));n=normalize(n+B*cr*.07+T*(vnoise(U*vec2(1.3,.7))-.5)*.35);
   if(uHu.z>1.5){float g=abs(fract(U.y/1.4+.10*sin(U.x*4.))-.5)*1.4,w=1.-smoothstep(.008,.022+px,g);alb=mix(alb,vec3(.86,.68,.34),w*.75);if(uHu.z>3.5)em+=uPal[5].rgb*uPal[5].rgb*w*(.10+.9*uGl.x)*(.5+.5*sin(uGl.w*1.6-U.x*1.3+U.y));}}
  else if(MT==29){vec2 e=min(U,1.4-U);alb*=.92+.12*vnoise(U*3.);}
  rough=MT==28?.40:.9;tr=alb*(MT==31?.50:MT==29?.48:MT==28?.35:.25);ao=mix(ao,1.,.25);}
 else if(MT==12){alb=vCa.rgb*vec3(.72,.66,.53);em+=vec3(1.,.55,.20)*vUa.w*vUa.w*uGl.x*uGl.x*.8;}
 else if(MT==14){met=.72;alb*=.85+.3*n1;}else if(MT==25){met=.80;{vec3 bc=vec3(.36,.285,.175)*vCa.rgb;alb=bc*(.72+.28*vnoise(O.xy*9.)+.28*vnoise(O.zy*9.+3.));ref=lm(bc);}n=normalize(mix(n,N,.75));float pt=smoothstep(.42,.80,vnoise(O.xy*2.3)*.4+vnoise(O.zy*2.9+7.)*.4+(1.-ao)*.8);alb=mix(alb,vec3(.26,.42,.36),pt*.55);met*=1.-pt*.7;rough=mix(rough,.7,pt);}else if(MT==27){met=.92;alb=mix(XM_MEAN[L].rgb*vCa.rgb,alb,.30);n=normalize(mix(n,N,.65));rough=min(rough,.30);alb*=vec3(1.10,1.0,.86);}
 else if(MT==15){float nd=abs(fract(U.y/.33+sd*5.)-.5);alb=mix(alb*vec3(1.15,1.02,.95),vec3(.50,.42,.27)*(.8+.4*m.h)*vCa.rgb,.68);alb*=1.-.4*smoothstep(.465,.49,nd)*(1.-smoothstep(.01,.05,px));rough=.42;ref=.36;}
 else if(MT==16){float q=vnoise(O.xy*5.+O.z*4.+uGl.w*.25)*.6+vnoise(O.zy*11.-uGl.w*.2)*.4,fr=pow(clamp(1.-dot(N,V),0.,1.),2.);vec3 c=S>0?pal.rgb:vCa.rgb;alb=c*.55;rough=.10;float b=(.28+.55*q+.75*fr)*(.35+.85*uGl.y);em+=c*c*b*1.5+vec3(1.)*pow(q,4.)*uGl.y*.45;S=0;}
 else if(MT==17){vec3 c=S>0?pal.rgb:vCa.rgb;float r=.72+.28*clamp(dot(N,V),0.,1.);alb=mix(c,vec3(.9,.86,.76),.45)*.80;tr=alb*.5;em+=c*c*(.03+1.9*uGl.x*uGl.x)*r*(.93+.07*sin(uGl.w*5.+O.x*9.+O.z*5.));S=0;}
 else if(MT==18){alb=vCa.rgb*.10;rough=1.;}
 else if(MT==19||MT==11){if(MT==19){vec2 q=U/.055,c=floor(q),f=fract(q)-.5;float od=mod(c.x+c.y,2.),kk=1.-smoothstep(.10,.45,px/.055),s=od>.5?f.y:f.x;n=normalize(N+(od>.5?B:T)*s*.9*kk);ao*=mix(.9,.62+.38*smoothstep(.5,.34,max(abs(f.x),abs(f.y))),kk);alb=vCa.rgb*vec3(.53,.475,.365)*(.80+.30*hash12(c+sd*9.)*kk+.15*(1.-kk));ref=lm(vCa.rgb*vec3(.5,.45,.35));}rough=.9;}
 else if(MT==20){float t=smoothstep(.34,.60,texture(uTxt,U).r);if(t<.30)discard;bool gd=sd>.5;met=gd?.7:0.;rough=gd?.35:.8;if(gd)em+=vCa.rgb*vCa.rgb*.10*uGl.x;tr=vec3(0.);}
 else if(MT==21){rough=.20;}
 else if(MT==22){                                              // 陣紋：暗銅底、亮線。0 線、1 圓盤、2 環帶、3 地陣
  float g=0.;vec3 c=S>0?pal.rgb:vCa.rgb;if(ax<.5)g=1.;else if(ax<1.5||ax>2.5){float r=length(U),a=atan(U.y,U.x)/6.2832+.5,w=ax>2.5?.010:.022,aa=px;float sp=uGl.w*.03;g=max(bar(r-.90,w,aa),max(bar(r-.62,w,aa),bar(r-.30,w,aa)));float s6=abs(fract((a+sp)*6.)-.5);g=max(g,bar(s6*r,w*.7,aa)*step(.30,r)*step(r,.62));vec2 rq=vec2((a-sp)*24.,(r-.665)/.19);if(rq.y>0.&&rq.y<1.)g=max(g,rune(rq)*(1.-smoothstep(.02,.10,px)));float y=length(U-vec2(0.,.14))-.13;g=max(g,bar(r-.24,w*.6,aa));}
  else{vec2 q=vec2(U.x*2.+uGl.w*.06,U.y);g=max(rune(vec2(q.x,(q.y-.22)/.56))*step(.22,q.y)*step(q.y,.78),max(bar(q.y-.10,.03,px),bar(q.y-.90,.03,px)));}
  alb=mix(ax>2.5?vec3(.42,.42,.40)*(.8+.4*n1):vec3(.24,.20,.17)*(.8+.4*n1),c*.7,g);met=ax>2.5?0.:.6*(1.-g);rough=.42;em+=c*c*g*(.18+1.15*uGl.y)*(.8+.2*sin(uGl.w*2.+U.x*2.));S=0;}
 else if(MT==23){float v=vnoise(O.zy*2.3+O.x*1.7+sd*5.+vnoise(O.xz*3.)*1.3);alb=vCa.rgb*mix(vec3(.72,.84,.80),vec3(1.06,1.06,1.03),v)*.80;rough=.17;tr=alb*.35;float fr=pow(clamp(1.-dot(N,V),0.,1.),3.);em+=alb*alb*(fr*.12+.05*uGl.x);}
 else if(MT==26||MT==8||MT==9){if(MT!=26){vec2 z=MT==8?vec2(.92,.34):ax<.5?vec2(1.1,.72):vec2(.5,.5),q=vec2(U.x/z.x+.5*mod(floor(U.y/z.y),2.),U.y/z.y),c=floor(q),f=fract(q),e=min(f,1.-f)*z;float g=min(e.x,e.y),aa=px*.8+.0004,fd=1.-smoothstep(.02,.10,px),j=(1.-smoothstep(.006-aa,.010+aa,g))*fd;alb*=.84+.30*hash12(c+3.1);alb=mix(alb,alb*.4,j*.85);ao*=1.-.55*j;n=normalize(n+(e.x<e.y?T*(f.x<.5?-1.:1.):B*(f.y<.5?-1.:1.))*(1.-smoothstep(.008,.026,g))*.5*fd);}
  float ms=smoothstep(.55,.85,vnoise(O.xz*.7+O.y*.4)*.6+vnoise(O.xz*4.+O.y*3.)*.4);alb=mix(alb,vec3(.27,.28,.17)*(.7+.6*m.h),ms*.35);}
 else if(MT==30){alb*=.8+.4*n1;tr=alb*vec3(1.05,1.15,.45);rough=.5;}
 if(S>0)alb=mix(alb,pal.rgb*clamp(lm(alb)/max(ref,.02),0.,1.9),pal.w);
 if(tr.r>0.&&S>0)tr=alb*(MT==31?.50:MT==28?.35:.45);
 vec3 c;
#ifdef LT
 c=xlLit(met>.3?alb*.92:alb,n,ao,xlSh(W,N,tr.r>0.),tr);if(met>.3||rough<.3){float f=pow(clamp(1.-dot(n,V),0.,1.),2.),y=reflect(-V,n).y;vec3 sk=mix(uHor*.55,uZen,clamp(y*1.4+.2,0.,1.));c=mix(c,sqrt(c*c+sk*sk*(met>.3?alb*alb*.8:vec3(.10))*(.4+.6*f)*ao),.8);}
#else
 float sh=treeSh(W,N);if(tr.r>0.)c=xmLightT(alb,n,V,W,rough,ao,sh,tr);else c=xmLight(alb,n,V,W,rough,met,ao,sh);if(met>.3){float y=reflect(-V,n).y,e=mix(.52,1.22,smoothstep(-.35,.40,y))+.55*exp(-(y-.22)*(y-.22)*42.);c*=mix(1.,e,met);}   // 金屬：地面暗、天際一道亮，才有拋光的樣子
#endif
 float w=MT==12||MT==24||MT==31?0.:vUa.w;c=sqrt(c*c+alb*alb*uPal[4].rgb*w*w*uGl.x*uGl.x*2.2+em);if(uHu.w>0.)c=mix(c,vec3(1.,.86,.72),uHu.w*.35);
#ifdef LT
 o=vec4(xlFog(c),1.);
#else
 o=vec4(fog(c,W),1.);
#endif
}`;
let LYU = null;
const prog = XL.duo('boat', () => [VSB(false), FSB(false)], () => [VSB(true), FSB(true)], p => { gl.useProgram(p); if (!LYU) LYU = new Int32Array(LY.map(n => XM_BAKE.L[n])); gl.uniform1iv(p.u('uLY'), LYU); const l = p.u('uTxt'); if (l) gl.uniform1i(l, 7); }, false);

// ---- 光暈、陣光、尾跡、護罩：每艘船一次繪製（混合） -------------------------------------------------------------------------------
const FXV = `layout(location=0) in vec4 aA;layout(location=1) in vec4 aB;uniform mat4 uMd;uniform mat4 uB[14];uniform vec4 uPal[7];uniform vec4 uGl;uniform vec4 uTr;uniform vec4 uFa;   // aA 位置、大小；aB 種類、槽、亂數、骨；uTr 航速、裝飾尾跡、五行、轉彎；uFa 畫面比、護罩、淡出、時間
out vec2 vQ;out vec4 vC;flat out vec4 vK;out float vD;float h1(float x){return fract(sin(x*91.7)*437.585);}
void main(){vec2 q=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID>=2&&gl_VertexID!=3?1.:-1.);int k=int(aB.x+.5);mat4 A=uMd*uB[int(aB.w+.5)];vec3 p=aA.xyz;float s=aA.w,r=aB.z,a=0.;vec4 col=uPal[int(aB.y+.5)];vK=vec4(aB.x,r,0.,0.);vQ=q;float T=uFa.w;
 if(k==2||k==6){vec3 w=(A*vec4(p+vec3(q.x,0.,q.y)*s,1.)).xyz;gl_Position=uVP*vec4(w,1.);vD=gl_Position.w;vC=vec4(col.rgb,(k==2?.30+.70*uGl.y:.55)*uFa.z);return;}
 if(k==3||k==5){float tk=k==3?uTr.y:uTr.z+10.;float sp=uTr.x;if(sp<.03||tk<.5||(k==5&&uTr.z<.5)){gl_Position=vec4(2.,2.,2.,1.);return;}
  float t=fract(T*(.22+.16*r)+h1(r+3.1)),L=(9.+16.*sp);vec3 f=vec3(h1(r)-.5,h1(r+7.)-.5,h1(r+2.)-.5);p+=vec3(f.x*(1.2+3.*t)*s,f.y*(.6+1.8*t)*s,-t*L);p.x+=sin(t*6.+r*20.+T)*.35*t+uTr.w*t*t*L*.45;
  if(tk>1.5&&tk<2.5||tk>11.5&&tk<12.5){p.y-=t*t*1.6;}if(tk>13.5&&tk<14.5)p.y+=t*t*1.2;
  a=smoothstep(0.,.08,t)*(1.-smoothstep(.45,1.,t))*min(1.,sp*2.);float z=k==3?(tk<1.5?1.5+2.6*t:tk<2.5?.15:tk<3.5?.16+.2*h1(r+9.):1.0+1.8*t):(tk<11.5?.15:tk<12.5?.34+.5*t:tk<13.5?.14:tk<14.5?.5*(1.-t*.6):.10);
  if(k==5&&tk<11.5)z=.15;s=z;vK.z=tk;vK.w=t;col=k==3?(tk<1.5?vec4(.95,.97,1.,1.):tk<2.5?vec4(1.,.66,.76,1.):tk<3.5?vec4(1.,.90,.62,1.):vec4(.05,.05,.07,1.)):uPal[5];}
 else if(k==4){a=uFa.y;}
 else a=(k==0?.62*uGl.x:(.30+.70*uGl.y)*.55)*uFa.z;
 vec3 w=(A*vec4(p,1.)).xyz,e=uCam-w;float d=length(e);if(k<2)w+=e/d*min(.35*s,d*.3);vec4 c=uVP*vec4(w,1.);
 if(k==3||k==5){float an=r*40.+T*(1.+2.*h1(r+5.));vec2 g=vK.z>1.5&&vK.z<2.5||vK.z>10.5&&vK.z<11.5?vec2(cos(an)*q.x-sin(an)*q.y,(sin(an)*q.x+cos(an)*q.y)*(.45+.4*sin(an*1.7))):q;if(vK.z>13.5)g=q*vec2(1.,1.);q=g;}
 c.xy+=q*s*vec2(uFa.x,1.)*1.804;vD=c.w;vC=vec4(col.rgb,a);gl_Position=c.w>.1?c:vec4(2.,2.,2.,1.);}`;
const FXF = `in vec2 vQ;in vec4 vC;flat in vec4 vK;in float vD;out vec4 o;uniform highp sampler2D uSceneD;uniform vec4 uFa;uniform vec4 uDp;
float bar(float x,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x));}
void main(){float vis=1.;if(uDp.x>.5){float z=texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r,n=.08,f=5000.,a=2.*n*f/(f+n-(z*2.-1.)*(f-n));vis=clamp((a-vD)/(vK.x<1.5?.4:.25)+(vK.x<1.5?1.:.4),0.,1.);}if(vis<=0.||vC.a<=.002)discard;
 float d=length(vQ),g=0.,op=0.;vec3 c=vC.rgb;int k=int(vK.x+.5);float tk=vK.z,t=vK.w;
 if(k<2){if(d>1.)discard;g=pow(1.-d,2.6)*.26+pow(1.-d,8.)*.5;}
 else if(k==2||k==6){if(d>1.)discard;float a=atan(vQ.y,vQ.x)/6.2832+.5,aa=fwidth(d)+.002,sp=uFa.w*.02;g=max(bar(d-.94,.010,aa),max(bar(d-.70,.007,aa),bar(d-.40,.008,aa)));float s8=abs(fract((a+sp)*8.)-.5);g=max(g,bar(s8*d*.8,.008,aa)*step(.40,d)*step(d,.70));vec2 q=vec2((a-sp)*32.,(d-.75)/.14);if(q.y>0.&&q.y<1.){vec2 f=fract(q);float k=floor(f.y*3.),v=step(.22,.5-abs(fract(f.y*3.)-.5)),x=abs(f.x-.5),br=step(.5,hash12(vec2(floor(q.x)*7.3+k*3.1,2.)));g=max(g,v*step(x,.40)*(1.-br*step(x,.07))*.8*(1.-smoothstep(.02,.08,aa*8.)));}g=g*.55+.07*(1.-d)+.05*smoothstep(.6,1.,d);}
 else if(k==4){if(d>1.)discard;vec2 q=vQ*9./(1.2-.3*d);vec2 r=vec2(1.,1.732),h=r*.5,a=mod(q,r)-h,b=mod(q-h,r)-h,z=dot(a,a)<dot(b,b)?a:b;z=abs(z);float e=max(dot(z,normalize(r)),z.x);g=(smoothstep(.42,.5,e)*.22+.03+pow(d,7.)*.55)*smoothstep(1.,.96,d);}
 else if(tk<1.5){float n=vnoise(vQ*2.+vK.y*30.)*.6+vnoise(vQ*5.+vK.y*50.)*.4;g=smoothstep(1.,.15,d+(n-.5)*.7)*.30;op=1.;}                    // 白雲
 else if(tk<2.5||tk>11.5&&tk<12.5&&false){float e=length(vQ*vec2(1.,1.7)+vec2(0.,.25*vQ.x*vQ.x));g=step(e,.95)*(.75+.25*vQ.x);op=1.;}                                       // 花瓣
 else if(tk<3.5){float s=max(0.,1.-abs(vQ.x)*9.)*(1.-abs(vQ.y))+max(0.,1.-abs(vQ.y)*9.)*(1.-abs(vQ.x));g=s*.9+pow(max(0.,1.-d),3.)*.8;g*=.6+.4*sin(uFa.w*7.+vK.y*50.);}      // 星點
 else if(tk<4.5){float n=vnoise(vQ*vec2(2.4,1.6)+vK.y*40.)*.6+vnoise(vQ*6.+vK.y*20.)*.4;g=smoothstep(.95,.1,d+(n-.5)*1.3)*.62;op=1.;}                                         // 墨痕
 else if(tk<11.5){float e=abs(vQ.y)/max(.02,.42*(1.-vQ.x*vQ.x));g=step(e,1.)*(.8+.2*step(abs(vQ.y),.05));op=.9;c=mix(c,vec3(.40,.62,.22),.5);}                              // 木：葉
 else if(tk<12.5){float n=vnoise(vQ*3.+vK.y*30.);g=smoothstep(1.,.2,d+(n-.5)*.8)*.34;}                                                                                      // 火
 else if(tk<13.5){g=step(d,1.)*pow(1.-d*.6,2.)*.8;c=mix(c,vec3(.95,.78,.45),.5);}                                                                                          // 土：沙金
 else if(tk<14.5){g=max(0.,1.-abs(vQ.y)*14.)*smoothstep(1.,.2,abs(vQ.x))*1.2;}                                                                                               // 金：劍光
 else{g=smoothstep(1.,.0,d)*.55;}                                                                                                                                             // 水：霧珠
 if(vK.x>4.5&&vK.x<5.5&&tk>11.5&&tk<12.5)c=mix(vec3(1.,.78,.36),vec3(.95,.25,.08),smoothstep(0.,.7,t));
 g*=vC.a*vis*exp(-vD*uFogD*1.2);if(op>0.)c*=.10+.90*clamp(dot(uSunC,vec3(.33))+dot(uAmb,vec3(.33)),.0,1.1);o=vec4(c*g,g*op);}`;
let fxP = null; const fxProg = () => fxP || (fxP = program(FXV, FXF, 'boatFx'));

// ---- 文字與紋樣圖（每艘有名字的船一張 1024²，單色）-----------------------------------------------------------------------------------
const FONT = '"Kaiti TC","STKaiti","KaiTi","BiauKai","Noto Serif TC","Noto Serif CJK TC","Songti TC",serif';
let cvA = null; function paint(name) {
  const c = cvA || (cvA = document.createElement('canvas')); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = g.lineJoin = 'round';
  const words = (s, x, y, w, fs) => { const n = s.length, st = Math.min(fs * 1.12, w / Math.max(n, 1)); g.font = `900 ${fs}px ${FONT}`; for (let i = 0; i < n; i++) g.fillText(s[i], x + (i - (n - 1) / 2) * st, y + 4); };
  words(name || '青萍', 512, 64, 980, 104); words('渡雲泊台', 256, 192, 480, 100); words('鑄舟爐', 768, 192, 470, 100);
  const curl = (x, y, r, a, s) => { g.beginPath(); for (let i = 0; i <= 26; i++) { const t = i / 26, R = r * (1 - t * .82), q = a + s * t * 4.4; g[i ? 'lineTo' : 'moveTo'](x + cos(q) * R, y + sin(q) * R); } g.stroke(); };
  g.lineWidth = 11; for (let i = -1; i < 9; i++) { const x = i * 128 + 64; g.save(); g.beginPath(); g.rect(0, 256, 1024, 128); g.clip(); curl(x, 330, 40, 2.6, 1); curl(x + 52, 306, 30, .4, -1); g.beginPath(); g.moveTo(x - 70, 372); g.quadraticCurveTo(x - 20, 392, x + 58, 352); g.stroke(); g.beginPath(); g.arc(x + 64, 350, 8, 0, 7); g.fill(); g.restore(); } g.fillRect(0, 258, 1024, 6); g.fillRect(0, 376, 1024, 6);
  for (let i = 0; i < 8; i++) { const x = i * 128 + 64; for (const k of [-2, -1, 0, 1, 2]) { g.beginPath(); g.ellipse(x + k * 19, 462 - Math.abs(k) * 5, 13, 34 - Math.abs(k) * 4, k * .42, 0, 7); g.fill(); } g.beginPath(); g.moveTo(x - 64, 494); g.quadraticCurveTo(x, 512, x + 64, 494); g.stroke(); } g.fillRect(0, 386, 1024, 6); g.fillRect(0, 504, 1024, 5);
  { const X = 256, Y = 768, ch = (name || '雲')[0]; g.lineWidth = 16; g.beginPath(); g.arc(X, Y, 226, 0, 7); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(X, Y, 203, 0, 7); g.stroke(); g.font = `900 290px ${FONT}`; g.fillText(ch, X, Y + 10); g.lineWidth = 7; g.strokeText(ch, X, Y + 10); }   // 船徽：船名的第一個字
  { const X = 768, Y = 768; g.lineWidth = 18; for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * .30, l = 210 - Math.abs(i - 4) * 14; g.save(); g.translate(X, Y + 110); g.rotate(a + PI / 2); g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(-26, -l * .7, 0, -l); g.quadraticCurveTo(26, -l * .7, 0, -30); g.stroke(); g.beginPath(); g.arc(0, -l * .72, 9, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.arc(X, Y + 118, 30, 0, 7); g.fill(); g.lineWidth = 12; g.beginPath(); g.arc(X, Y + 90, 200, .35, PI - .35); g.stroke(); }   // 羽徽
  return c;
}
function texOf(name) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, paint(name)); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE0); return t; }
const TX = new Map(), texGet = name => { name = name || ''; let e = TX.get(name); if (!e) { e = { t: texOf(name), use: 0 }; TX.set(name, e); if (TX.size > 7) for (const [k, v] of TX) if (k && v !== e && !v.keep && XX.frame - v.use > 600) { gl.deleteTexture(v.t); TX.delete(k); break; } } e.use = XX.frame; return e.t; };

// ---- 網格：外形相同就共用；近、中、遠三級 -------------------------------------------------------------------------------------------
const MC = new Map();
function upload(b, meta) {
  // 五行裝飾的索引移到最後，平時不畫
  let nC = b.ni; const er = [0, 0, 0, 0, 0, 0].map(() => [0, 0]); if (b.rg) { const src = b.ix.slice(0, b.ni), R = b.rg; let w = 0, p = 0; for (const [, a, c] of R) { b.ix.set(src.subarray(p, a), w); w += a - p; p = c; } b.ix.set(src.subarray(p), w); w += b.ni - p; nC = w; for (const [k, a, c] of R) { b.ix.set(src.subarray(a, c), w); er[k] = [w, c - a]; w += c - a; } }
  const vb = gl.createBuffer(), eb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, b.u8.subarray(0, b.nv * STR), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, eb); gl.bufferData(gl.ARRAY_BUFFER, b.e.subarray(0, b.nv * 4), gl.STATIC_DRAW);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); for (const [i, n, t, nm, o] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 2, gl.SHORT, true, 16], [3, 4, gl.UNSIGNED_BYTE, true, 20], [4, 4, gl.UNSIGNED_BYTE, true, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, nm, STR, o); } gl.bindBuffer(gl.ARRAY_BUFFER, eb); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, 4, 0);
  const u16 = b.nv < 65536; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, u16 ? new Uint16Array(b.ix.subarray(0, b.ni)) : b.ix.slice(0, b.ni), gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
  const m = { vao, vb, eb, ib, n: nC, er, ty: u16 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, bytes: b.nv * (STR + 4) + b.ni * (u16 ? 2 : 4), meta, nv: b.nv }; G.stats.mb += m.bytes / 1048576; return m;
}
G.upload = upload;
function drop(m) { gl.deleteVertexArray(m.vao); for (const q of [m.vb, m.eb, m.ib]) gl.deleteBuffer(q); G.stats.mb -= m.bytes / 1048576; }
// 一艘船：主體一次；有屬性時多一次小的
const dr = (b, m) => { gl.drawElements(gl.TRIANGLES, m.n, m.ty, 0); const e = b.el && m.er[b.el]; if (e && e[1]) { gl.drawElements(gl.TRIANGLES, e[1], m.ty, e[0] * (m.ty === gl.UNSIGNED_SHORT ? 2 : 4)); return m.n + e[1]; } return m.n; };
const BB = [null, null, null];
function* builder(E, lod) { const b = BB[lod] && !BB[lod].busy ? BB[lod] : new BK.B(lod ? 16384 : 65536); if (!BB[lod]) BB[lod] = b; b.busy = true; b.reset(); b.clr(); b.lod = lod; const L0 = BK.LAMPS; let ls = []; const own = () => { BK.LAMPS = ls; }; own(); const it = BK.build(b, E.spec, lod); let r = it.next(); while (!r.done) { BK.LAMPS = L0; yield; own(); r = it.next(); } BK.LAMPS = L0; r.value.lamps = ls; E.m[lod] = upload(b, r.value); b.busy = false; if (!lod || !E.meta) E.meta = r.value; if (!E.fx) E.fx = fxOf(r.value, E.spec); }
function entry(spec) { const k = BK.shapeKey(spec); let e = MC.get(k); if (!e) { e = { k, spec: BK.clean(spec), m: [null, null, null], meta: null, fx: null, ref: 0, use: 0, job: null }; MC.set(k, e); } return e; }
const finish = (e, lod) => { if (!e.m[lod]) { const t0 = performance.now(); if (e.job && e.job.lod === lod) { while (!e.job.it.next().done); e.job = null; } else for (const _ of builder(e, lod)) void _; G.stats.buildMs = Math.round(performance.now() - t0); } return e.m[lod]; };
const freeE = e => { for (const m of e.m) if (m) drop(m); if (e.fx) { gl.deleteVertexArray(e.fx.vao); gl.deleteBuffer(e.fx.vb); } MC.delete(e.k); };
// 光暈與尾跡的實例表
function fxOf(meta, spec) {
  const A = [], g = spec.grade, put = (p, s, k, sl, r, bn) => A.push(p[0], p[1], p[2], s, k, sl, r || 0, bn || 0); for (const l of meta.lamps) put([l.x, l.y, l.z], .62 * l.s, 0, SL.LAMP, A.length * .037 % 1, l.bone);
  for (const f of meta.fx || []) put(f.p, f.s, f.k, f.sl === undefined ? SL.CORE : f.sl, f.r || 0, f.b || 0); const nT = [0, 26, 34, 42, 54][g]; for (const e of meta.tail) for (let i = 0; i < nT / meta.tail.length; i++) { put(e, 1 + g * .16, 3, 0, (i * .61803 + e[0] * .37 + 9) % 1); put(e, .7 + g * .12, 5, SL.EL, (i * .7548 + e[0] * .13 + 5) % 1); }
  put([0, meta.h * .32, 0], Math.max(meta.L * .56, meta.h * .55), 4, SL.EL, 0); return inst(A);
}
function inst(A) { const n = A.length / 8, vb = gl.createBuffer(), vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(A), gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); return { vao, vb, n }; }
G.inst = inst;

// ---- 船 --------------------------------------------------------------------------------------------------------------------
const mulM = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
// yaw 船頭朝向（引擎慣例）、pitch > 0 抬頭、roll > 0 右舷（−x）下沉
function matOf(x, y, z, yaw, pitch, roll) { const c = cos(yaw), s = sin(yaw), a = cos(pitch), b = sin(pitch), e = cos(roll), f = sin(roll); const Y = [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1], X = [1, 0, 0, 0, 0, a, -b, 0, 0, b, a, 0, 0, 0, 0, 1], Z = [e, f, 0, 0, -f, e, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; return mulM(mulM(Y, X), Z); }
const ID16 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
// 繞 p 轉（rx ry rz 依序）並縮放
function pivot(o, i, p, rx, ry, rz, sx, sy, sz) { const cx = cos(rx), s1 = sin(rx), cy = cos(ry), s2 = sin(ry), cz = cos(rz), s3 = sin(rz), k = i * 16; const a = [cy * cz, cx * s3 + s1 * s2 * cz, s1 * s3 - cx * s2 * cz], b = [-cy * s3, cx * cz - s1 * s2 * s3, s1 * cz + cx * s2 * s3], c = [s2, -s1 * cy, cx * cy]; for (let j = 0; j < 3; j++) { o[k + j] = a[j] * sx; o[k + 4 + j] = b[j] * sy; o[k + 8 + j] = c[j] * sz; } o[k + 3] = o[k + 7] = o[k + 11] = 0; for (let j = 0; j < 3; j++) o[k + 12 + j] = p[j] - o[k + j] * p[0] - o[k + 4 + j] * p[1] - o[k + 8 + j] * p[2]; o[k + 15] = 1; }
const HEX = c => typeof c === 'string' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) : c;
let UID = 0;
class Boat {
  constructor(spec) { this.id = ++UID; this.vis = true; this.walk = false; this.far = 1400; this.sh = true; this.P = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sail: .8, boost: 0, wing: 0, lamp: null, hurt: 0, build: 1, speed: 0, turn: 0, shield: 0, bob: 1, core: null }; this.pal = new Float32Array(28); this.bones = new Float32Array(14 * 16); this.mv = [0, 0, 0, 1]; this.hist = 0; this.set(spec); this.mx = matOf(0, 0, 0, 0, 0, 0); }
  // 外形沒變就只換參數
  set(spec) {
    const s = BK.clean(spec), e = entry(s); if (e !== this.e) { if (this.e) { this.e.ref--; this.old = this.e; } this.e = e; e.ref++; finish(e, 2); } this.spec = s; const p = this.pal, put = (i, c, w) => { p[i * 4] = c[0]; p[i * 4 + 1] = c[1]; p[i * 4 + 2] = c[2]; p[i * 4 + 3] = w; }, C = s.col, look = k => { const q = BK.colour(k, C[k], s.grade); return q; };
    put(0, [1, 1, 1], 0); const h = look('hull'); put(1, h.c, h.w); put(2, look('sail').c, 1); put(3, look('trim').c, 1); put(4, look('lamp').c, 1); const el = BK.ELC[s.el] || [.55, .80, .86]; put(5, el, 1); put(6, BK.coreColour(s), 1);
    this.hm = BK.MATS[s.mat].i; this.hl = XM_BAKE.L[BK.MATS[s.mat].layer]; this.syn = BK.synergy(s) ? 1 : 0; this.el = BK.EL.indexOf(s.el) + 1; this.trail = BK.TRAILS.indexOf(s.deco.find(d => BK.TRAILS.includes(d))) ; this.sailT = BK.tier(s.lv.sail); this.name = s.name || ''; return this;
  }
  get anchors() { return this.e.meta.anchors; }
  get solid() { return this.e.meta.solid; }
  get meta() { return this.e.meta; }
  pose(o) { Object.assign(this.P, o); return this; }
  show(on) { this.vis = on !== false; return this; }
  free() { const i = G.list.indexOf(this); if (i >= 0) G.list.splice(i, 1); if (this.e) this.e.ref--; this.e.use = XX.frame || 0; this.dead = true; cols(this, false); }
  // 船身座標 → 世界
  world(p) { const m = this.mx; return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; }
  local(x, y, z) { const m = this.mx, a = x - m[12], b = y - m[13], c = z - m[14]; return [m[0] * a + m[1] * b + m[2] * c, m[4] * a + m[5] * b + m[6] * c, m[8] * a + m[9] * b + m[10] * c]; }
  // 甲板高度（世界）；站不到回傳 null
  ground(x, z, y) { const q = this.local(x, this.mx[13], z), m = this.mx, cy = y === undefined || y === null ? 1e9 : y + .55; let best = null; for (const d of this.e.meta.solid.decks) { if (d.poly ? !inside(d, q[0], q[2]) : q[0] < d.x0 || q[0] > d.x1 || q[2] < d.z0 || q[2] > d.z1) continue; const ly = d.y1 === undefined ? d.y : lerp(d.y, d.y1, (q[2] - d.z0) / (d.z1 - d.z0)), h = m[1] * q[0] + m[5] * ly + m[9] * q[2] + m[13]; if (h <= cy && (best === null || h > best)) best = h; } return best; }
  update(t, dt) {
    const P = this.P, ph = this.id * 1.7, bob = P.bob, r = this.e.meta.rig, B = this.bones; this.mx = matOf(P.x, P.y + sin(t * .7 + ph) * .035 * bob, P.z, P.yaw, P.pitch + sin(t * .53 + ph) * .004 * bob, P.roll + sin(t * .61 + ph * 2) * .006 * bob); for (let i = 0; i < 14; i++) for (let j = 0; j < 16; j++) B[i * 16 + j] = ID16[j];
    this.sm = this.sm === undefined || XX.frame - this.hist > 3 ? P.sail : this.sm + (P.sail - this.sm) * Math.min(1, dt * 1.8); this.wg = this.wg === undefined || XX.frame - this.hist > 3 ? P.wing : this.wg + (P.wing - this.wg) * Math.min(1, dt * 2); this.hist = XX.frame; const sm = clamp(this.sm, 0, 1), wg = clamp(this.wg, 0, 1), sp = clamp(P.speed, 0, 1.4), core = P.core === null ? this.spec.lv.core / 12 : P.core; this.cg = clamp(.32 + core * .62 + P.boost * .5, 0, 1.6);
    (r.sails || []).forEach((s, i) => { const k = lerp(.10, 1, sm), tw = P.turn * -.30 + (s.yaw || 0) * lerp(1, .5, Math.min(1, sp)); if (s.fan) pivot(B, 1 + i, s.p, 0, tw, 0, lerp(.16, 1, sm), lerp(.86, 1, sm), 1); else pivot(B, 1 + i, s.p, 0, tw, 0, 1, k, lerp(.35, 1, sm)); }); this.mv[0] = sm * lerp(.40, 1, Math.min(1, sp)); this.mv[1] = clamp(.35 + sp * .65, 0, 1); this.mv[2] = clamp(P.roll * .8 + P.turn * .25, -.6, .6); this.mv[3] = P.build;
    if (r.rudder) pivot(B, 4, r.rudder, 0, P.turn * .55, 0, 1, 1, 1); if (r.wing) { const f = 1 - wg, g4 = this.spec.grade > 3, fl = wg * (g4 ? .30 + sin(t * 1.25 + ph) * .075 * (1 + sp * .8) : .10 + sin(t * 1.7 + ph) * .035 * (1 + sp)), bk = P.turn * .16; const rx = f * (r.fold[2] || 0), sz = lerp(1, r.fold[3] || 1, f); pivot(B, 5, r.wing[0], rx, f * r.fold[1], f * r.fold[0] + fl + bk, 1, 1, sz); pivot(B, 6, r.wing[1], rx, -f * r.fold[1], -(f * r.fold[0] + fl) + bk, 1, 1, sz); }
    const w = t * (.35 + sp * 1.6 + P.boost * 2.5); this.sp = (this.sp || 0) + dt * (.35 + sp * 1.6 + P.boost * 2.5); void w; if (r.disc) { const a = this.sp, ax = r.discAxis || 'z'; for (const i of [0, 1]) if (r.disc[i]) pivot(B, 7 + i, r.disc[i], ax === 'x' ? a : 0, ax === 'y' ? a : 0, ax === 'z' ? (i ? -a : a) : 0, 1, 1, 1); }
    if (r.core) { const h = sin(t * 1.3 + ph) * .05; pivot(B, 9, r.core, 0, this.sp * .7, 0, 1, 1, 1); B[9 * 16 + 13] += h; (r.rings || []).forEach((q, i) => pivot(B, 10 + i, q.p, (q.tx || 0) * sin(t * .5 + i), this.sp * (i & 1 ? -.6 : .45), (q.tz || 0) * cos(t * .43 + i), 1, 1, 1)); } if (r.float) { pivot(B, 13, r.float, 0, this.sp * .25, 0, 1, 1, 1); B[13 * 16 + 13] += sin(t * 1.1 + ph) * .07; }
    const H = this.e.meta, c = this.world([0, H.h * .32, 0]); this.c = c; this.r = Math.max(H.L * .62, H.h * .72, H.wingR || 0) + 1.2;
  }
}
const inside = (d, x, z) => { const P = d.poly, n = P.length; let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
G.make = (spec, o) => { const b = new Boat(spec); if (o && o.now) { finish(b.e, 0); finish(b.e, 1); } G.list.push(b); return b; };

// ---- 停泊時可以站上去：甲板高度與欄杆 --------------------------------------------------------------------------------------------------
XX.groundFns.push(Object.assign((x, z, y) => { let best = null; for (const b of G.list) { if (!b.walk || !b.vis || hyp(x - b.P.x, z - b.P.z) > 14) continue; const h = b.ground(x, z, y); if (h !== null && (best === null || h > best)) best = h; } return best; }, { label: 'boat:deck' }));
function cols(b, on) { if (b.cs) { for (const c of b.cs) { const i = XX.colliders.indexOf(c); if (i >= 0) XX.colliders.splice(i, 1); } b.cs = null; } if (!on) return; b.cs = b.solid.boxes.map(q => { const p = b.world([q.x, 0, q.z]); return { x: p[0], z: p[2], hw: q.hw, hd: q.hd, yaw: b.P.yaw + (q.a || 0), bot: b.P.y + q.y0, top: b.P.y + q.y1, boat: 1 }; }); for (const c of b.cs) XX.colliders.push(c); }

// ---- 每幀 ------------------------------------------------------------------------------------------------------------------
let uT = 0, last = 0; const lampK = () => { try { return XX.atmo && XX.atmo.lamp != null ? XX.atmo.lamp : L.night; } catch (e) { return 0; } };
const NEAR = { low: [10, 60], med: [26, 85], high: [40, 110], ultra: [130, 330] };
function lodOf(b, d) { const n = NEAR[qName] || NEAR.high, k = XL.k() * (.8 + b.spec.grade * .12), h = b.lodN; let l = d < n[0] * k * (h === 0 ? 1.12 : 1) ? 0 : d < n[1] * k * (h !== undefined && h < 2 ? 1.1 : 1) ? 1 : 2; if (b.lite) l = Math.max(1, l); b.lodN = l; const e = b.e; b.want = l; if (e.m[l]) return e.m[l]; return e.m[l + 1] || e.m[l - 1] || e.m[2] || e.m[1] || e.m[0]; }
function work(ms) { const t0 = performance.now(); for (const b of G.list) { const e = b.e; if (!b.vis || !e || b.want === undefined || e.m[b.want]) continue; if (!e.job || e.job.lod !== b.want) { if (e.job) continue; e.job = { lod: b.want, it: builder(e, b.want) }; } while (performance.now() - t0 < ms) if (e.job.it.next().done) { e.job = null; break; } if (performance.now() - t0 >= ms) return; } for (const e of MC.values()) if (!e.ref && XX.frame - e.use > 900) { freeE(e); break; } }
G.flush = () => { for (const b of G.list) { finish(b.e, 0); finish(b.e, 1); } };
function step() { const t = time, dt = clamp(t - last, 0, .1); last = t; uT = t; for (const b of G.list) { if (!b.vis) continue; b.update(t, dt); if (b.walk) { const k = b.P.x + b.P.z * 7 + b.P.y * 3 + b.P.yaw * 11 + b.e.k.length; if (k !== b.ck || !b.cs) { b.ck = k; cols(b, true); } } else if (b.cs) cols(b, false); } }
function common(p) { gl.useProgram(p); setCommon(p); }
let lampO = null; function uni(p, b, lk, sh) { gl.uniformMatrix4fv(p.u('uMd'), false, b.mx); gl.uniformMatrix4fv(p.u('uB[0]') || p.u('uB'), false, b.bones); gl.uniform4f(p.u('uMv'), b.mv[0], b.mv[1], b.mv[2], b.mv[3]); gl.uniform4f(p.u('uSt'), b.el, b.hl, sh ? 1 : 0, b.id * 1.7 % 50); const l = p.u('uPal[0]') || p.u('uPal'); if (l) { gl.uniform4fv(l, b.pal); const k = b.P.lamp === null ? lk : b.P.lamp; gl.uniform4f(p.u('uGl'), k, b.cg, b.syn, uT); if (p.u('uHu')) gl.uniform4f(p.u('uHu'), b.hm, 0, b.sailT, b.P.hurt); } }
G.uni = uni; G.prog = prog; G.common = common;
function draw(refl) {
  if (G.off || !G.list.length && !G.statics.length) return; if (!refl) { step(); work(qName === 'low' ? 2.5 : 4); G.stats.draws = G.stats.tris = 0; } const e = cam.pos, V = []; for (const s of G.statics) { const m = s.pick(e, refl); if (m && XX.sphereVisible(s.c[0], s.c[1], s.c[2], s.r)) V.push([hyp(s.c[0] - e[0], s.c[1] - e[1], s.c[2] - e[2]) - s.r, s, m]); }
  for (const b of G.list) { if (!b.vis || !b.c) continue; const d = hyp(b.c[0] - e[0], b.c[1] - e[1], b.c[2] - e[2]); b.d = d; if (d > b.far || !XX.sphereVisible(b.c[0], b.c[1], b.c[2], b.r)) continue; const m = refl ? b.e.m[2] || b.e.m[1] : lodOf(b, d); if (m) V.push([d, b, m]); }
  if (!V.length) return; V.sort((a, b) => a[0] - b[0]); const p = prog(), lk = lampK(); common(p); gl.disable(gl.CULL_FACE); for (const [, b, m] of V) { uni(p, b, lk); XX.bindTex(texGet(b.name), 7); gl.bindVertexArray(m.vao); const nd = dr(b, m); if (!refl) { G.stats.draws++; G.stats.tris += nd / 3; } } gl.bindVertexArray(null); stats.draws += V.length;
}
draw.label = 'boat:draw';
let pD = null; function shadow(c) {
  if (G.off) return; const V = []; for (const s of G.statics) if (c.vis(s.c[0], s.c[1], s.c[2], s.r)) { const m = s.shadow(c); if (m) V.push([s, m]); } for (const b of G.list) { if (!b.vis || !b.sh || !b.c || b.d > 260 || !c.vis(b.c[0], b.c[1], b.c[2], b.r)) continue; const E = b.e, m = c.i === 0 && !c.low && b.d < 40 ? E.m[1] || E.m[2] : c.i < 2 ? E.m[1] || E.m[2] : E.m[2]; if (m) V.push([b, m]); }
  if (!V.length) return; const p = pD || (pD = XX.depthProg(VSB(false), 'boatSh')); if (!p._ly) { p._ly = 1; gl.useProgram(p); if (!LYU) LYU = new Int32Array(LY.map(n => XM_BAKE.L[n])); if (p.u('uLY')) gl.uniform1iv(p.u('uLY'), LYU); } common(p); for (const [b, m] of V) { uni(p, b, 0, 1); gl.bindVertexArray(m.vao); dr(b, m); } gl.bindVertexArray(null); stats.draws += V.length; G.stats.shDraws = V.length;
}
shadow.label = 'boat:shadow';
function fxDraw(b, p, fx, lk, fade) { const P = b.P; gl.uniformMatrix4fv(p.u('uMd'), false, b.mx); gl.uniformMatrix4fv(p.u('uB[0]') || p.u('uB'), false, b.bones); gl.uniform4fv(p.u('uPal[0]') || p.u('uPal'), b.pal); gl.uniform4f(p.u('uGl'), P.lamp === null ? lk : P.lamp, b.cg, b.syn, uT); gl.uniform4f(p.u('uTr'), P.speed + P.boost * .3, b.trail + 1, [0, 1, 2, 3, 4, 5][b.el], P.turn); gl.uniform4f(p.u('uFa'), rndH() / rndW(), Math.max(P.shield, P.hurt) * .8, fade * clamp(P.build * 2 - 1, 0, 1), uT); gl.bindVertexArray(fx.vao); flatFirst(true); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, fx.n); flatFirst(false); }
function glow() {
  if (G.off) return; const e = cam.pos, lk = lampK(), V = []; for (const s of G.statics) if (s.fx && XX.sphereVisible(s.c[0], s.c[1], s.c[2], s.r + 2)) V.push([s, s.fx, 1]); for (const b of G.list) if (b.vis && b.c && b.e.fx && b.d < 420 && !b.lite2 && XX.sphereVisible(b.c[0], b.c[1], b.c[2], b.r * 2.6)) V.push([b, b.e.fx, 1 - clamp((b.d - 260) / 160, 0, 1)]); if (!V.length) return;
  const p = fxProg(); common(p); gl.uniform4f(p.u('uDp'), 1, 0, 0, 0); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); for (const [b, f, k] of V) fxDraw(b, p, f, lk, k); gl.bindVertexArray(null); gl.disable(gl.BLEND); stats.draws += V.length;
}
glow.label = 'boat:glow';

// ---- 別人的船 -----------------------------------------------------------------------------------------------------------------
const PE = new Map(); G.peer = (id, spec, pose) => { let b = PE.get(id); if (!pose) { if (b) { b.free(); PE.delete(id); } return null; } const s = Object.assign({}, spec, { deco: [], name: '' }); if (!b) { b = G.make(s); b.lite = true; PE.set(id, b); } else if (spec && BK.specKey(s) !== b.pk) b.set(s); b.pk = BK.specKey(s); b.pose(pose); let n = 0; for (const q of [...PE.values()].sort((a, c) => (a.d || 1e9) - (c.d || 1e9))) { q.lite2 = n >= 4; q.far = n >= 4 ? 220 : 900; n++; } return b; };

// ---- 面板裡的船：獨立的小畫面。portrait 立刻回傳畫布（小圖）；view 每幀更新、非同步讀回，不讓畫面停頓 ---------------------------------------------
const STUDIO = { sun: [1.04, .97, .86], amb: [.50, .53, .58], hor: [.62, .66, .70], zen: [.40, .50, .64] };
function target(w, h) { const T = { w, h, f: gl.createFramebuffer(), r: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer(), t: gl.createTexture() }, n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); gl.bindRenderbuffer(gl.RENDERBUFFER, T.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, T.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, T.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.d); gl.bindFramebuffer(gl.FRAMEBUFFER, T.r); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.t, 0); return T; }
const kill = T => { gl.deleteFramebuffer(T.f); gl.deleteFramebuffer(T.r); gl.deleteRenderbuffer(T.c); gl.deleteRenderbuffer(T.d); gl.deleteTexture(T.t); };
function shoot(b, T, o, mesh) {
  const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING), vp = gl.getParameter(gl.VIEWPORT), kp = { VP, c: Array.from(cam.pos), sm: SM.on, cl: CLIPY, l: ['dir', 'sun', 'amb', 'hor', 'zen', 'fogK'].map(k => [k, L[k]]) }, m = b.e.meta, f = 24 * PI / 180, yaw = o.yaw || 0, pit = o.pitch === undefined ? .16 : o.pitch, mid = o.at || [0, m.h * .5 - m.keel * .5 - .2, 0], R = (o.size || Math.max(m.L * 1.02, (m.h + m.keel) * 1.12 * T.w / T.h * (T.w < T.h ? T.h / T.w : 1) * .8, m.L * .55 * T.w / T.h)) / (o.zoom || 1), D = R / 2 / Math.tan(f / 2) / Math.min(1.35, T.w / T.h);
  const w = [mid[0] + sin(yaw) * cos(pit) * D, mid[1] + sin(pit) * D, mid[2] + cos(yaw) * cos(pit) * D]; const ox = b.mx; b.mx = matOf(0, 0, 0, 0, 0, 0);
  try {
    VP = M4.mul(M4.persp(f, T.w / T.h, D * .05, D * 6), M4.lookAt(w.slice(), mid, [0, 1, 0])); for (let i = 0; i < 3; i++) cam.pos[i] = w[i]; SM.on = false; CLIPY = -1e9; const a = yaw + .75; L.dir = BK.nor([sin(a) * .75, .72, cos(a) * .75]); const n = o.night ? .52 : 1; for (const k of ['sun', 'amb', 'hor', 'zen']) L[k] = STUDIO[k].map((v, i) => v * (n < 1 ? n * [.7, .85, 1.25][i] : 1)); L.fogK = 0; XL.light(L);   // eslint-disable-line no-global-assign
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.viewport(0, 0, T.w, T.h); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const p = prog(); common(p); const lk = o.night ? 1 : .32; uni(p, b, lk); XX.bindTex(texGet(b.name), 7); gl.bindVertexArray(mesh.vao); dr(b, mesh); gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.r); gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  } finally { VP = kp.VP; for (let i = 0; i < 3; i++) cam.pos[i] = kp.c[i]; SM.on = kp.sm; CLIPY = kp.cl; for (const [k, v] of kp.l) L[k] = v; XL.light(L); b.mx = ox; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(vp[0], vp[1], vp[2], vp[3]); }   // eslint-disable-line no-global-assign
}
const flip = (cv, px, w, h) => { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = cv.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(im, 0, 0); };
/** 小圖：portrait(spec, {w, h} 或 <canvas>, yaw 或 {yaw, pitch, zoom, night, wing, sail}) → canvas（透明底） */
G.portrait = (spec, rect, o) => { o = typeof o === 'number' ? { yaw: o } : o || {}; const cv = rect && rect.getContext ? rect : document.createElement('canvas'), w = Math.round(o.w || rect && (rect.w || rect.width) || 256), h = Math.round(o.h || rect && (rect.h || rect.height) || 192), b = new Boat(spec); b.pose({ sail: o.sail === undefined ? 1 : o.sail, wing: o.wing === undefined ? 1 : o.wing, build: o.build === undefined ? 1 : o.build }); const m = finish(b.e, 0); b.update(3, 0); const T = target(w, h); shoot(b, T, Object.assign({ yaw: .8 }, o), m); const px = new Uint8Array(w * h * 4), fb = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.FRAMEBUFFER, T.r); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); kill(T); b.free(); flip(cv, px, w, h); return cv; };
/** 轉盤：const v = view(canvas, spec); v.set(spec); v.yaw += …; v.render() 每幀叫一次；v.free() */
G.view = (cv, spec, o) => { const b = new Boat(spec), v = Object.assign({ yaw: .8, pitch: .16, zoom: 1, night: false, wing: 1, sail: 1, build: 1, b }, o || {}); let T = null, pbo = null, sync = null, px = null; b.pose({ bob: 0 }); v.set = s => { b.set(s); finish(b.e, 1); return v; };
  v.render = () => { if (gl.isContextLost() || !cv.width) return false; const w = cv.width, h = cv.height; if (!T || T.w !== w || T.h !== h) { if (T) kill(T); if (sync) { gl.deleteSync(sync); sync = null; } if (pbo) gl.deleteBuffer(pbo); T = target(w, h); pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); px = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    if (sync) { const s = gl.clientWaitSync(sync, 0, 0); if (s === gl.TIMEOUT_EXPIRED) return false; gl.deleteSync(sync); sync = null; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); flip(cv, px, w, h); v.shown = true; }
    if (!b.e.m[0]) { if (!b.e.job) b.e.job = { lod: 0, it: builder(b.e, 0) }; if (b.e.job.lod !== 0) finish(b.e, b.e.job.lod); const t0 = performance.now(); while (b.e.job && performance.now() - t0 < 5) if (b.e.job.it.next().done) b.e.job = null; } b.pose({ wing: v.wing, sail: v.sail, build: v.build }); b.update(time, .03); uT = time; const m = b.e.m[0] || b.e.m[1] || b.e.m[2], fb = gl.getParameter(gl.FRAMEBUFFER_BINDING); shoot(b, T, v, m); gl.bindFramebuffer(gl.FRAMEBUFFER, T.r); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); return true; };
  v.free = () => { if (T) kill(T); if (pbo) gl.deleteBuffer(pbo); if (sync) gl.deleteSync(sync); T = pbo = sync = null; b.free(); }; return v; };
G.mats = matOf; G.BOX = Boat;

for (const l of ['draw', 'drawShadow', 'drawFxLate']) if (XX[l]) for (let i = XX[l].length - 1; i >= 0; i--) if (/^boat:/.test(XX[l][i].label || '')) XX[l].splice(i, 1);
const hook = () => { XX.draw.push(draw); if (XX.drawShadow) XX.drawShadow.push(shadow); XX.drawFxLate.push(glow); }; if (XX.isReady) hook(); else XX.onReady(hook, 'boat:gl');
})();
