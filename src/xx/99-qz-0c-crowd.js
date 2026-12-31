// 99-qz-0c-crowd.js — 青州的人群與牲口：貼圖、著色器、實例化繪製、行走與避讓（人物造型 0a、動作 0b、牲口 0d）
//   每人一筆 5 個 texel 的資料（位置、動作列、衣色……），同一造型同一精度一次畫完；骨架矩陣取自動作表，JS 不算骨架。
//   API XX.qzLife { ok, ready, stats, cfg, flush(), gallery(list), agents }
const XX=window.XX;if(!XX||!XX.qzLife||!XX.qzLife.motion)return;
const LIFE=XX.qzLife,FIG=LIFE.fig,MO=LIFE.motion,{SL}=FIG,{clamp,mix,sst,h1,sin,cos,abs,min,max,hypot,PI,TAU}=LIFE.U,{floor,exp,pow,sqrt,atan2}=Math,sq=x=>x*x;
const UB=27,UI=30,UF=31; // texture units: motion table, instances, faces + creases (bound before every draw; 28, 29 are the trees)

// =====================================================================================================
// 1. 臉與布紋貼圖（256²×7：六張臉的五官、一張可拼接的衣褶法線）
// =====================================================================================================
const TS=256;
let SKN=null; // blotches and pores: the same three noises for every face, worked out once
function skinNoise(vv){if(SKN)return SKN;SKN=new Float32Array(TS*TS*2);for(let j=0,k=0;j<TS;j++)for(let i=0;i<TS;i++,k+=2){const x=(i+.5)/TS*.168-.084,y=(j+.5)/TS*.168-.106;SKN[k]=vv(x*70+9,y*70+4);SKN[k+1]=.05*vv(x*190,y*190+7)+.045*vv(x*900,y*900);}return SKN;}
function*facePix(id,F,D){
  const old=F.age>.5,fem=id[0]==='f'||id==='of',kid=id==='k',g=(a,s)=>exp(-sq(a/s)),ln=(d,w)=>sst(w,w*.25,abs(d)),vv=LIFE.U.vn,SN=skinNoise(vv);
  const eh=(kid?.0066:fem?.0056:.0047)*(old?.82:1),ew=(kid?.0142:.0146)*(F.ew||1),ir=kid?.0064:.0057,bw=(kid?.0019:fem?.0019:.0031)*(F.bw||1),by=(fem?.0195:.0185)+(F.by||0),MW=F.mw||1;
  for(let j=0;j<TS;j++)for(let i=0;i<TS;i++){if(!i&&!(j&15))yield;
  const x=(i+.5)/TS*.168-.084,y=(j+.5)/TS*.168-.106,X=abs(x),o=(j*TS+i)*4;let dk=0,rd=0,sc=0,ri=0;
  const ex=(X-.0312)/ew,tl=(X-.0312)*.10*(F.sl==null?1:F.sl),ey=y-.0012-tl;
  if(abs(ex)<1.35){
  const u=pow(max(0,1-sq(ex)),.62)*eh*(ex>0?1:.96),d=-pow(max(0,1-sq(ex)),.8)*eh*.62;
  if(abs(ex)<1){sc=sst(d-.0004,d+.0004,ey)*sst(u+.0003,u-.0005,ey);const r=hypot(X-.0312,ey-.0002);ri=sc*(sst(ir+.0005,ir-.0004,r)*.62+sst(ir*.52,ir*.38,r)*.38);}
  const k=sst(1.25,.85,abs(ex));dk=max(dk,ln(ey-u-.0003,(fem?.0017:.0012)*(ex>.2?1.25:.9))*.92*k);dk=max(dk,ln(ey-d,.0007)*.35*k);dk=max(dk,ln(ey-u-(kid?.0030:.0032),.0011)*.36*sst(1.2,.8,abs(ex)));sc*=1-.55*sst(u-.0026,u-.0002,ey)-.30*sst(.6,1,abs(ex));
  }
  dk=max(dk,(.19*g(X-.0290,.017)*g(y-.0075,.009)+.13*g(X-.029,.013)*g(y+.0085,.0045)+.10*g(X-.0135,.005)*g(y-.004,.010))*(sc>.01?0:1)); // the socket: under the brow, below the lower lid, beside the root of the nose
  {const t=(X-.0125)/.0345,c=by+(fem?.0048:.0036)*sin(clamp(t,0,1)*2.3)-.0030*t*t;if(t>-.05&&t<1.05){const w=bw*sst(-.05,.22,t)*(1-.72*sst(.35,1.05,t)),n=.78+.4*LIFE.U.vn(x*2600+y*900,y*1500-x*700);dk=max(dk,sst(w*1.25,w*.4,abs(y-c))*(old&&!fem?.12:fem?.62:.78)*n);}}
  {const X=abs(x)/MW,my=-.0632+.0016*sq(X/.022)*(kid?.7:fem?.15:-.35)+.0007*g(X-.006,.006);dk=max(dk,ln(y-my,.0011)*.66*sst(.0245,.0200,X));dk=max(dk,.24*g(X-.0230,.0024)*g(y-my,.0024));
  const lu=my+.0066*F.lip*pow(max(0,1-sq(X/.0215)),.75)*(1-.16*g(X,.0035)),ll=my-.0078*F.lip*pow(max(0,1-sq(X/.0195)),.7);rd=max(rd,sst(ll-.0009,ll+.0009,y)*sst(lu+.0008,lu-.0008,y)*(fem?.78:kid?.55:.42));dk=max(dk,.20*g(y-ll+.0028,.0022)*g(X,.012));}
  dk=max(dk,.60*g(X-.0062*F.nose,.0026)*g(y+.0408+.003*F.nose,.0016));dk=max(dk,.16*g(X-.0135*F.nose,.0022)*g(y+.034,.006));
  rd=max(rd,(kid?.34:fem?.26:.15)*g(X-.042,.017)*g(y+.026,.015));rd=max(rd,(fem?.17:.24)*g(X,.011)*g(y+.030,.014));{const n=SN[(j*TS+i)*2];rd+=(kid?.07:.13)*n*(1-sc)+(fem||kid?0:.10*g(X-.03,.03)*g(y+.012,.022));dk+=SN[(j*TS+i)*2+1]*(sc>.01?0:1);} // blood under the skin is never even; pores
  if(!fem&&!kid)dk=max(dk,(id==='m2'?.20:.09)*sst(-.040,-.054,y)*(1-.6*g(X,.02)*g(y+.064,.008))*(.6+.5*LIFE.U.vn(x*5000,y*5000))); // shaven chin
  if(old){for(let k=0;k<3;k++)dk=max(dk,.24*ln(y-.040-k*.008-.002*sin(x*90+k),.0011)*sst(.045,.03,X));dk=max(dk,.28*ln(X-.0225-(-.030-y)*.52,.0016)*sst(-.026,-.034,y)*sst(-.066,-.054,y));for(const a of[-.35,0,.4])dk=max(dk,.22*ln(y-.001-(X-.046)*a,.0008)*sst(.046,.049,X)*sst(.062,.055,X));dk=max(dk,.20*ln(y+.0085-sq((X-.031)/.016)*.004,.0012)*sst(.018,.012,abs(X-.031)));}
  if(y>-.022){const zq=.0094*max(0,1-sq(x/.0765)-sq((y-.032)/.086)),z=max(.02,sqrt(zq)),a=atan2(x,z),el=atan2(y+.012,hypot(x,z)),hl=FIG.hairLine(a,{side:fem?.8:1,high:kid?.03:0}),st=el<hl-.23?0:vv(a*150+3,el*5)*.6+vv(a*60,el*3)*.4;if(st)dk=max(dk,(old?.09:.80)*sst(-.022,.006,y)*sst(hl-.15-.07*st,hl-.02-.05*st,el)*(.55+.65*st));} // roots of the hair in the skin, up to the line where the shell of hair begins
  D[o]=255*clamp(dk,0,1);D[o+1]=255*clamp(rd,0,1);D[o+2]=255*sc;D[o+3]=255*ri;
  }
}
function*creasePix(D){
  const H=new Float32Array(TS*TS),hh=(i,j,s)=>h1(i*7.13+j*157.7+s*31.3),pn=(x,y,nx,ny,s)=>{const i=floor(x),j=floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),w=(a,b)=>hh(((a%nx)+nx)%nx,((b%ny)+ny)%ny,s);return mix(mix(w(i,j),w(i+1,j),u),mix(w(i,j+1),w(i+1,j+1),u),v);};
  for(let j=0;j<TS;j++)for(let i=0;i<TS;i++){if(!i&&!(j&15))yield;const u=i/TS,v=j/TS,a=pn(u*4,v*4,4,4,9)-.5,b=pn(u*3,v*3,3,3,4)-.5;let h=0;h+=pow(1-abs(pn(u*5+a*1.0,v*2+b*.7,5,2,1)*2-1),2.2)*.55;h+=pow(1-abs(pn(u*8+b*1.6,v*5+a*1.4,8,5,2)*2-1),2.6)*.30;h+=pn(u*14+a,v*9+b,14,9,3)*.15;H[j*TS+i]=h;}
  for(let j=0;j<TS;j++)for(let i=0;i<TS;i++){if(!i&&!(j&63))yield;const A=(a,b)=>H[((j+b+TS)%TS)*TS+(i+a+TS)%TS],dx=(A(1,0)-A(-1,0))*7,dy=(A(0,1)-A(0,-1))*7,l=1/hypot(dx,dy,1),o=(j*TS+i)*4;D[o]=127.5-127.5*dx*l;D[o+1]=127.5-127.5*dy*l;D[o+2]=255*clamp(H[j*TS+i],0,1);D[o+3]=255;}
}
const FACE_ID=['m','m2','o','f','of','k','-','m3','m4','f2','f3']; // layer 6: the creases

// =====================================================================================================
// 2. 著色器
// =====================================================================================================
const VS=`layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in uvec4 aB;layout(location=3) in vec4 aW;layout(location=4) in vec2 aU;layout(location=5) in vec4 aC;
uniform highp sampler2D qzB;uniform highp sampler2D qzI;uniform int uBase;uniform vec2 uBS;uniform int uFat;
out vec3 vW;out vec3 vN;out vec3 vO;out vec3 vQ;out vec2 vU;out vec4 vC;flat out vec3 vT;flat out ivec3 vS;flat out vec4 vI;flat out vec2 vY;
mat4 qzM(float row){mat4 m=mat4(0.);float y=(row+.5)*uBS.y;for(int k=0;k<4;k++){float w=aW[k];if(w<.002)continue;float x=(float(aB[k])*3.+.5)*uBS.x;
 m+=w*mat4(textureLod(qzB,vec2(x,y),0.),textureLod(qzB,vec2(x+uBS.x,y),0.),textureLod(qzB,vec2(x+2.*uBS.x,y),0.),vec4(0.));}return m;}
vec3 up(float c){float r=floor(c/65536.),g=floor((c-r*65536.)/256.);return vec3(r,g,c-r*65536.-g*256.)/255.;}
void main(){int id=uBase+gl_InstanceID;ivec2 t=ivec2((id%100)*5,id/100);vec4 a=texelFetch(qzI,t,0),b=texelFetch(qzI,t+ivec2(1,0),0),c=texelFetch(qzI,t+ivec2(2,0),0),d=texelFetch(qzI,t+ivec2(3,0),0),e=texelFetch(qzI,t+ivec2(4,0),0);
 mat4 M=qzM(b.x);if(b.z>.001)M=M*(1.-b.z)+qzM(b.y)*b.z;
 vec4 P=vec4(aP,1.);vec3 nn=aN.xyz;if(abs(e.w)>.004){float hw=0.;for(int k=0;k<4;k++)hw+=aW[k]*(aB[k]==4u?1.:aB[k]==3u?.4:0.);if(hw>0.){float A=e.w*hw,sA=sin(A),cA=cos(A);P.z+=.012;P.xz=vec2(P.x*cA+P.z*sA,P.z*cA-P.x*sA);P.z-=.012;nn.xz=vec2(nn.x*cA+nn.z*sA,nn.z*cA-nn.x*sA);}} // the head turns about the neck
 if(int(aN.w*127.+.5)==19){vec2 f=vec2(aU.x*32.-.5,aU.y*32.-.5)*.168-vec2(0.,.022);vec4 r=fract(d.y*vec4(3.7,7.1,13.3,17.9)+.31)-.5; // nobody has quite the same face: jaw, chin, nose, cheeks
  float g=exp(-pow(abs(f.x)/.014,2.)-pow(abs(f.y+.028)/.018,2.)),k=exp(-pow(abs(abs(f.x)-.045)/.020,2.)-pow(abs(f.y+.035)/.022,2.));P.x*=1.+r.x*.15*smoothstep(-.015,-.07,f.y);P.y+=r.y*.011*smoothstep(-.055,-.10,f.y);P.z+=r.z*.008*g+r.w*.006*k;P.x+=f.x*r.z*.3*g+sign(f.x)*r.w*.007*k;}
 vec3 p=vec3(dot(M[0],P),dot(M[1],P),dot(M[2],P)),n=vec3(dot(M[0].xyz,nn),dot(M[1].xyz,nn),dot(M[2].xyz,nn));
 p*=b.w;p.xz*=d.z;p.y+=d.x*clamp(p.z,-3.5,3.5)*mix(1.-smoothstep(.05*b.w,.95*b.w,p.y)*.96,1.,e.z);
 float s=sin(a.w),k=cos(a.w);p=vec3(p.x*k+p.z*s,p.y,-p.x*s+p.z*k)+a.xyz;n=vec3(n.x*k+n.z*s,n.y,-n.x*s+n.z*k);
 int S=int(aN.w*127.+.5);vW=p;vN=n;vO=aP;vQ=aN.xyz;vU=aU*32.;vC=vec4(aC.rgb*1.6,aC.a);vS=ivec3(S,id,int(e.y+.5));vI=vec4(d.y,e.x,d.w,b.w);vY=vec2(s,k);
 vT=S==${SL.CA}||S==${SL.SILK}?up(c.x):S==${SL.CB}?up(c.y):S==${SL.CC}||S==${SL.PAPER}?up(c.z):S==${SL.HAIR}?up(c.w):S==${SL.SKIN}||S==${SL.FACE}?up(d.w):S==${SL.FUR}||S==${SL.FEATHER}?up(c.x):vec3(1.);
 gl_Position=uVP*vec4(p,1.);}`;
const FS=`${window.XM_GLSL || ''}
precision highp int;in vec3 vW;in vec3 vN;in vec3 vO;in vec3 vQ;in vec2 vU;in vec4 vC;flat in vec3 vT;flat in ivec3 vS;flat in vec4 vI;flat in vec2 vY;out vec4 o;
uniform sampler2DArray qzF;uniform int uCheap;uniform vec2 uUp; // uUp: 1 in the upper world, level of the street lamps
vec3 roty(vec3 v){return vec3(v.x*vY.y+v.z*vY.x,v.y,-v.x*vY.x+v.z*vY.y);}
float ln1(float x,float w,float px){return 1.-smoothstep(w,w+max(px,w*.6),abs(x));}
void main(){if(vW.y<uClipY)discard;if(vI.y<.999&&hash12(gl_FragCoord.xy)>vI.y)discard;
 int S=vS.x;vec3 N=normalize(vN),V=normalize(uCam-vW);bool back=!gl_FrontFacing;if(back)N=-N;float d=distance(uCam,vW),ao=vC.a*(back?.5:1.),rough=.86,metal=0.;vec3 alb=vC.rgb*vT,tr=vec3(0.);
 vec3 dpx=dFdx(vW),dpy=dFdy(vW);vec2 dux=dFdx(vU),duy=dFdy(vU);float px=max(length(dpx),length(dpy)),sd=vI.x;
 bool cloth=S==${SL.CA}||S==${SL.CB}||S==${SL.CC}||S==${SL.SILK}||S==${SL.LINEN}||S==${SL.SHOE}||S==${SL.GAUZE};
 float near=uCheap>0?0.:1.-smoothstep(11.,17.,d),mid=uCheap>0?0.:1.-smoothstep(26.,40.,d);
 vec3 Ng=N,T=vec3(1.,0.,0.),B=vec3(0.,1.,0.);
 if(mid>0.){vec3 q1=cross(dpy,N),q2=cross(N,dpx);T=q1*dux.x+q2*duy.x;B=q1*dux.y+q2*duy.y;float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-16));T*=iv;B*=iv;}
 if(cloth){
  if(back&&(S==${SL.CA}||S==${SL.SILK}))alb=mix(alb,vec3(.70,.67,.60)*vC.rgb,.5); // sleeves and coats are lined
  if(S==${SL.LINEN})alb=vC.rgb*vec3(.70,.67,.60);else if(S==${SL.SHOE})alb=vC.rgb*mix(vec3(.13,.12,.125),vec3(.20,.15,.11),step(.5,sd));else if(S==${SL.GAUZE}){alb=vC.rgb*vec3(.075,.072,.078);rough=.62;}
  alb*=.93+.14*vnoise(vO.xy*3.1+sd*37.);
  if(mid>0.){vec4 w=textureGrad(qzF,vec3(vU*vec2(1.9,.72)+sd*7.3,6.),dux*1.8,duy*.9),w2=textureGrad(qzF,vec3(vU.yx*3.3+sd*3.1,6.),dux.yx*3.3,duy.yx*3.3);float am=S==${SL.GAUZE}?.35:S==${SL.SHOE}?.5:S==${SL.SILK}?.75:1.;
   vec2 g=((w.xy*2.-1.)*.62+(w2.xy*2.-1.)*.20)*am*mid;N=normalize(N+T*g.x+B*g.y);ao*=mix(1.,.62+.48*w.z,.75*mid*am);alb*=mix(1.,.90+.16*w.z,mid);}
  if(uCheap<1&&d<30.){float f=1.-smoothstep(18.,30.,d),pt=fract(sd*13.7);
   if(S==${SL.SILK}){vec2 q=vU*vec2(15.,15.);q.x+=.5*mod(floor(q.y),2.);vec2 c=fract(q)-.5;float r=length(c),a=atan(c.y,c.x),m=smoothstep(.36,.31,r)*(.55+.45*cos(a*5.))*smoothstep(.05,.10,r);alb*=1.+(.15*m-.03)*f*(1.-smoothstep(.25,.7,px*15.));rough=.60-.08*m;}
   else if(S==${SL.CA}&&pt>.74){float l=pt>.87?ln1(fract(vU.x*26.)-.5,.10,px*26.):max(ln1(fract(vU.x*15.)-.5,.07,px*15.),ln1(fract(vU.y*15.)-.5,.07,px*15.));alb*=1.-.22*l*f;}
   else if(uUp.x>.5&&S==${SL.CC}&&vT.b>vT.r*1.28){vec2 q=vU*11.;q.x+=.5*mod(floor(q.y),2.);vec2 c=fract(q)-.5;float r=length(c),a=atan(c.y,c.x),e=px*11.,m=max(smoothstep(.20+e,.20,r)*smoothstep(.0,.35,cos(a*5.)*.5+.5),smoothstep(.07+e,.07,r));m=max(m,smoothstep(.05+e,.05,length(abs(c)-.38)));alb=mix(alb,vec3(.66,.68,.66),m*.72*f*(1.-smoothstep(.10,.4,e)));} // 藍印花布
   else if(S==${SL.CB}&&pt<.22){float b=max(ln1(vO.y-.20,.010,px),ln1(vO.y-.228,.003,px));alb*=1.-.26*b*f;}} // a woven border
  if(near>0.){float z=1./XM_SD[CLOTH].x;XMat m=xmUVg(S==${SL.SILK}?SILK:CLOTH,vU*z,dux*z,duy*z,N,T,B,d);alb*=mix(vec3(1.),clamp(m.alb/XM_MEAN[S==${SL.SILK}?SILK:CLOTH].rgb,.6,1.5),near*.85);N=normalize(mix(N,m.n,near*.8));rough=mix(rough,min(rough,m.rough+.12),near*.4);}
  if(S==${SL.SILK})rough=min(rough,.62);tr=alb*vec3(.30,.26,.22);
 }else if(S==${SL.SKIN}||S==${SL.FACE}){
  rough=.58;float gl0=0.;alb=mix(alb,vec3(dot(alb,vec3(.34,.5,.16))),.10)*(1.-.10*vnoise(vO.xy*vec2(90.,70.)+sd*9.)*near);
  if(S==${SL.FACE}&&d<(uCheap>0?22.:70.)){vec4 f=textureGrad(qzF,vec3(vU.x,min(.996,vU.y+(fract(sd*5.3)-.5)*.11*(abs(vU.x-.5)-.186)-(fract(sd*9.7)-.45)*.8*(1.-smoothstep(.02,.08,abs(vU.y-.256)))*sq(vU.x-.5)),float(vS.z)),dux,duy);float fr=smoothstep(.15,.45,vQ.z);f*=fr;alb*=mix(vec3(1.),vec3(1.02,.66,.61),f.g*.8);alb*=1.-f.r*.90;
   if(f.b>.01){vec3 e=mix(vec3(.58,.54,.49),mix(vec3(.13,.075,.045),vec3(.02),smoothstep(.7,.95,f.a)),smoothstep(.1,.5,f.a));alb=mix(alb,e*(.30+.70*smoothstep(.2,1.,f.b)),smoothstep(.08,.36,f.b));rough=mix(rough,.12,f.b);gl0=f.b;N=normalize(mix(N,normalize(Ng+vec3(0.,.05,0.)),f.b));}}
  tr=alb*vec3(.50,.19,.13)*(1.-gl0);
 }else if(S==${SL.HAIR}){rough=.52;if(near>0.){ // single hairs: at the hairline (v rises from it) and at the ends of beards (u > 6)
   float hr=vnoise(vec2(vU.x*(vU.x>6.?620.:400.),vU.y*9.)),kp=vU.x>6.?1.18+vU.y*3.1:vU.y>0.?vU.y*40.+.20:1.;if(hr>kp+smoothstep(5.,11.,d))discard;}
  if(mid>0.){float lk=vnoise(vec2(vU.x*120.,vU.y*5.)),st=vnoise(vec2(vU.x*430.,vU.y*7.)),fi=vnoise(vec2(vU.x*1300.,vU.y*9.)),f1=1.-smoothstep(.10,.5,px*120.),f2=1.-smoothstep(.10,.5,px*430.),f3=1.-smoothstep(.10,.5,px*1300.);float h=(lk-.5)*f1*.8+(st-.5)*f2*.7+(fi-.5)*f3*.5;h*=1.-.55*smoothstep(.25,.6,alb.g);alb*=clamp(1.+1.1*h*mid,.3,2.);N=normalize(N+T*h*1.1*mid);rough=.56-.22*h;ao*=clamp(1.+h*.6,.5,1.);}
 }else if(S==${SL.HAT}||S==${SL.STRAW}){
  vec3 c0=S==${SL.HAT}?vec3(.60,.50,.33):vec3(.50,.39,.24);alb=vC.rgb*c0*mix(vec3(1.),vec3(.74,.70,.68),sd*sd);vec2 q=S==${SL.HAT}?vec2(vU.x/max(vU.y,.004)*7.64,vU.y*105.):vU*vec2(58.,105.);float f=(1.-smoothstep(.20,.60,px*(S==${SL.HAT}?105.:90.)))*(uCheap>0?0.:1.);
  if(S==${SL.HAT})q.x*=vU.y>.12?2.:1.;vec2 i=floor(q),c=fract(q)-.5;float od=mod(i.x+i.y,2.);float h=od>.5?1.-sq(c.y*2.)*.8:1.-sq(c.x*2.)*.9,rn=hash12(i*vec2(1.,.37)+floor(sd*50.));
  alb*=mix(1.,(.52+.52*h)*(.84+.32*rn),f);ao*=mix(1.,.6+.4*h,f*.6);if(f>0.)N=normalize(N+(od>.5?B*c.y:T*c.x)*.9*f);rough=.66;tr=S==${SL.HAT}?alb*.35:vec3(0.);alb*=.92+.16*vnoise(vO.xz*14.+sd*20.);
 }else if(S==${SL.WOOD}){alb=vC.rgb*vec3(.34,.25,.17);rough=.74;if(near>0.){float z=1./XM_SD[WOOD_BEAM].x;XMat m=xmUVg(WOOD_BEAM,vU*z,dux*z,duy*z,N,T,B,d);alb*=mix(vec3(1.),clamp(m.alb/XM_MEAN[WOOD_BEAM].rgb,.4,1.7),near);N=normalize(mix(N,m.n,near));rough=mix(rough,m.rough,near);ao*=mix(1.,m.ao,near);}
 }else if(S==${SL.PAPER}){float r=vU.y,a=vU.x/max(r,.004),f=1.-smoothstep(.002,.012,px);alb*=.93+.10*vnoise(vO.xz*22.);float rb=abs(fract(a*18./6.28318)-.5)*6.28318/18.*r;alb*=1.-.40*(1.-smoothstep(.0015,.0045+px,rb))*f*(uCheap>0?0.:1.);alb*=1.-.34*smoothstep(.020,.012,abs(r-.40*vI.w))-.25*smoothstep(.52,.545,r)*step(.3,sd);rough=.42;tr=alb*vec3(.95,.85,.70);
 }else if(S==${SL.ROPE}){alb=vC.rgb*vec3(.42,.34,.24);rough=.92;}
 else if(S==${SL.METAL}){alb=vC.rgb*vec3(.36,.36,.37);rough=.42;metal=.85;if(near>0.){float n=vnoise(vO.xy*60.)*.5+vnoise(vO.zy*140.)*.5;rough+=.30*n*near;alb*=1.-.35*smoothstep(.55,.8,n)*near;}}
 else if(S==${SL.HORN}){alb=vC.rgb*vec3(.62,.58,.52);rough=.44;if(vS.z>5){alb=vC.rgb;}else{vec2 q=vec2(vU.x*30.,vU.y*26.);float f=(1.-smoothstep(.25,.7,px*30.))*mid;vec2 c=fract(vec2(q.x+.5*mod(floor(q.y),2.),q.y))-.5;float e=smoothstep(.5,.36,abs(c.x))*smoothstep(.5,.30,c.y);alb*=mix(1.,.55+.6*e,f);N=normalize(N+B*(c.y)*.5*f);}}
 else if(S==${SL.EYE}){alb=vC.rgb;rough=.10;}
 else if(S==${SL.GLOW}){alb=vC.rgb*.7;rough=.6;tr=alb*.6;float rb=abs(fract(vU.y*36.)-.5)*2.;alb*=.82+.18*smoothstep(.0,.25,rb);}
else if(S==${SL.PLAIN}){alb=vC.rgb;rough=.62;tr=alb*.25;}
 else if(S==${SL.FUR}||S==${SL.FEATHER}){alb=vC.rgb*vT;rough=.78;if(near>0.&&uXmQ>.5){vec3 bn=normalize(vQ);int L=S==${SL.FUR}?FUR_SHORT:FEATHER;XMat m=xmTri(L,vO,bn,S==${SL.FUR}?2.6:4.5,d);alb*=mix(vec3(1.),clamp(m.alb/XM_MEAN[L].rgb,.6,1.45),near*.5);N=normalize(N+roty(m.n-bn)*near*.55);}alb*=.90+.2*vnoise(vO.zy*5.+sd*11.);tr=alb*.18;}
 float sh=uCheap>0||d>45.?treeSh1(vW,Ng):treeSh(vW,Ng);
 vec3 c=tr.r>.001?xmLightT(alb,N,V,vW,rough,ao,sh,tr*(back?.6:1.)):xmLight(alb,N,V,vW,rough,metal,ao,sh);
 if(uUp.y>0.)c+=alb*vec3(1.,.58,.28)*uUp.y*(.45+.55*ao)*(vW.z<-199.?.20:.05);if(S==${SL.GLOW})c+=vC.rgb*vec3(1.05,.72,.38)*(.10+1.05*uUp.y)*(.75+.35*abs(dot(N,V)))*(.94+.06*sin(uTime*7.+sd*40.));
 o=vec4(fog(c,vW),1.);}`;
LIFE.gl={VS,FS,UB,UI,UF,TS,facePix,creasePix,FACE_ID};

// =====================================================================================================
// 3. GL：每個造型 × 精度一個 VAO；動作表 RGBA16F（列間線性內插）；人員資料貼圖
// =====================================================================================================
const G=LIFE.G={ok:false,p:null,pd:null,mesh:new Map(),frames:0},IW=100,IH=24,IN=new Float32Array(IW*5*IH*4),CAP=IW*IH;
const bind=(u,t,tex)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(t,tex);};
const f16=(()=>{const f=new Float32Array(1),u=new Uint32Array(f.buffer);return v=>{f[0]=v;const x=u[0],s=(x>>>16)&0x8000,e=((x>>>23)&255)-112,m=(x>>>13)&1023;return e<=0?s:e>30?s|0x7bff:(s|(e<<10))+m+((x>>>12)&1);};})();
const prog=XL.duo('qzLife',()=>[VS,FS],()=>[XL.lifeVS(VS,SL),XL.lifeFS()]);   // the full program, or the short one of 09-lite.js at 低 and the governor's last rungs
function*setup(){
  G.p=prog();yield;G.pd=XX.depthProg(VS,'qzLifeShadow');yield;
  const T=yield*MO.bake(),H=MO.rows(),h=new Uint16Array(T.length);for(let i=0;i<T.length;i++)h[i]=f16(T[i]);yield;
  G.tb=gl.createTexture();bind(UB,gl.TEXTURE_2D,G.tb);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,MO.W,H);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,MO.W,H,gl.RGBA,gl.HALF_FLOAT,h);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);G.bs=[1/MO.W,1/H];
  G.ti=gl.createTexture();bind(UI,gl.TEXTURE_2D,G.ti);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,IW*5,IH);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
  G.tf=gl.createTexture();bind(UF,gl.TEXTURE_2D_ARRAY,G.tf);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,9,gl.RGBA8,TS,TS,FACE_ID.length);gl.activeTexture(gl.TEXTURE0);
  for(let i=0;i<FACE_ID.length;i++){const D=new Uint8Array(TS*TS*4);if(i!==6)yield*facePix(FACE_ID[i],FIG.FACES[FACE_ID[i]],D);else yield*creasePix(D);bind(UF,gl.TEXTURE_2D_ARRAY,G.tf);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,TS,TS,1,gl.RGBA,gl.UNSIGNED_BYTE,D);gl.activeTexture(gl.TEXTURE0);yield;}
  bind(UF,gl.TEXTURE_2D_ARRAY,G.tf);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,XX.aniso(4));gl.activeTexture(gl.TEXTURE0);
}
function upload(key,L,m){ // m = {buf, n, idx}
  // [perf] Direct3D reads flat values from the first vertex: the same triangles, started one corner earlier, keep the colours of GL's last-vertex rule and need no geometry shader
  if(pvExt)for(let i=0,I=m.idx;i<I.length;i+=3){const c=I[i+2];I[i+2]=I[i+1];I[i+1]=I[i];I[i]=c;}
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,m.buf,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.idx),gl.STATIC_DRAW);
  for(let i=0;i<6;i++)gl.enableVertexAttribArray(i);gl.vertexAttribPointer(0,3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,32,12);gl.vertexAttribIPointer(2,4,gl.UNSIGNED_BYTE,32,16);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,32,20);gl.vertexAttribPointer(4,2,gl.SHORT,true,32,24);gl.vertexAttribPointer(5,4,gl.UNSIGNED_BYTE,true,32,28);gl.bindVertexArray(null);
  let e=G.mesh.get(key);if(!e)G.mesh.set(key,e=[]);e[L]={vao,cnt:m.idx.length,nv:m.n};
}
LIFE.models=LIFE.models||{}; // LIFE.models[key] = { gen(L) → generator of an MB or packed mesh, lods } : animals and carts of 99-qz-0d
function*work(){
  yield*setup();G.tfOk=true;const all=Object.keys(FIG.ARCH).concat(Object.keys(LIFE.models)),up=LIFE.upKeys||new Set(),low=k=>!(FIG.ARCH[k]&&FIG.ARCH[k].up),Q=[];
  const one=function*(k,L){const m=LIFE.models[k];const r=yield*(m?m.gen(L):FIG.buildG(k,L));if(r)upload(k,L,r.pack?r.pack():r);};
  // the world the camera is in comes first; a world is shown as soon as everybody in it has the second level (put() takes the nearest one there is)
  for(const L of[3,2,1,0])for(const k of all)Q.push([k,L]);
  while(Q.length){const lw=QMG.inLower();let b=0,bs=99;for(let i=0;i<Q.length;i++){const s=3-Q[i][1]+((lw?low(Q[i][0]):up.has(Q[i][0]))?0:4);if(s<bs){bs=s;b=i;}}const[k,L]=Q.splice(b,1)[0];yield*one(k,L);
  if(!G.okUp&&!Q.some(q=>q[1]>1&&up.has(q[0])))G.okUp=true;if(!G.ok&&!Q.some(q=>q[1]>1&&low(q[0])))G.ok=LIFE.ready=true;yield;}
  G.done=true;
}
const job={g:null,ms:0,t:0};
function slice(ms){if(G.done||LIFE.err)return;const t0=performance.now();try{if(!job.g)job.g=work();for(;;){const r=job.g.next();if(r.done||performance.now()-t0>ms)break;}}catch(e){LIFE.err=e;XX.logErr('qzLife.build',e);}gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);job.ms+=performance.now()-t0;LIFE.stats.buildMs=Math.round(job.ms);}
LIFE.flush=()=>{while(!G.done&&!LIFE.err)slice(1e9);return LIFE.stats;};

// =====================================================================================================
// 4. 人物登場：沿用原來的路線與站位（QM.AG），依序號決定是誰、穿什麼顏色
// =====================================================================================================
const hx=s=>s.split(' ').map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
// display-space cloth colours: plant dyes, faded
const DYE=LIFE.DYE={
  work:{a:hx('968a6e 5b6a7c 6e5943 7f7a70 86704f 656a53 a0937b 4c5866 74604f'),b:hx('5a5248 4b515c 857a64 3f3a38 6a6152'),c:hx('38424f 4b3a2c 6d4334 8b8068 2f3136')},
  town:{a:hx('5f6f86 8d8572 5b6457 7c6050 9d9582 50545f 716c80 66757a 8a7350'),b:hx('57534c 8d8672 3e4148'),c:hx('2c3440 50392b 2f2e30 6b5a3c')},
  scholar:{a:hx('c2bdae 93a2aa 98a290 b3a98f 8b93a4 a9a49a'),b:hx('8d8778'),c:hx('2f3a4b 3c3934 4a3a34')},
  rich:{a:hx('6d2d2a 2e5456 74502f 5b3a50 3f4a6b 5d5a34'),b:hx('4b4640'),c:hx('a5884e 2f2a2a 7b3a2c')},
  official:{a:hx('46654e 7a2c26 38507a 4f3c62'),b:hx('4b4640'),c:hx('2b2928 8f7440')},
  elder:{a:hx('6c675e 5a5f66 7d725f 504a48 6f6a74'),b:hx('4e4a45 6a6257'),c:hx('37363a 4d4036')},
  monk:{a:hx('80786a 8f7147 6d6a66'),b:hx('6a6358'),c:hx('4f3b2a')},
  guard:{a:hx('6b2c24 6b2c24 5f3027'),b:hx('37332f'),c:hx('8e2f22')},
  lady:{a:hx('c3ae95 a4605a 7d9688 bb9766 8a7694 d0c4b0 6f86a0 b98380'),b:hx('8a3f3c 4c677a a89d86 647a5d a8705f 5b4f74 b49a5a'),c:hx('b4473c 3e5a55 d0b98a 6a3d5a c9c0ac')},
  maid:{a:hx('9fae9a b58d7f 93a3b4 c0ad83'),b:hx('6d8290 9a6660 7f8a68 b0a48a'),c:hx('b0584a 4e6a62 c6a76a')},
  wife:{a:hx('77706a 5d6c7c 86705a 6c7a66 94705f a1957f'),b:hx('4c5560 6b5a4a 57604f 7a6f62'),c:hx('9a9280 44566b 6b4038 7d7a6c')},
  kid:{a:hx('a84a3c b98a45 5f7f6a 58739a c0a88a'),b:hx('5d6470 8a5a48 6f7a5a 7a6c58'),c:hx('b8382c 3c5a6a d0b05a')}
};
const SKIN={fair:hx('c79f81 c09678 cba68a'),tan:hx('9c7256 a67c5e 8f664c ad8566'),old:hx('b89173 a98364')},HAIRC=hx('17140f 1b1613 120f0e 211a15'),GREY=hx('8e8a84 b3afa8 6e6a66 c8c4bc');
const pk=(c,j=1)=>{const f=v=>clamp(Math.round(v*j),0,255);const g=(c[0]+c[1]*1.6+c[2]*.4)/3*.14;c=c.map(v=>v*.86+g);return f(c[0])*65536+f(c[1])*256+f(c[2]);};
const A=LIFE.agents=[],UPA=LIFE.upAgents=[];let seq=0,upNow=false; // UPA: the people of the upper world (99-qz-0e)
const FACEI={};FACE_ID.forEach((f,i)=>FACEI[f]=i);
// one figure: base = {P, s, dir, spd, lat} | {x, y, z, yaw} | {boat, ox, oy, oz, oyaw} (all in the plain's local coordinates)
function person(key,base,o={}){
  const D=FIG.ARCH[key]||LIFE.models[key].D,n=++seq*7.31+3,r=k=>h1(n+k*17.17),T=DYE[D.tint],pick=(a,k)=>a[floor(r(k)*a.length)%a.length],wear=.86+.24*r(9),sc=D.sc||(D.R.id==='F'?[.95,1.04]:[.955,1.045]);
  const a=Object.assign({key,r:1.1,h:1,vis:0,lod:3,X:0,Y:0,Z:0,W:0,sl:0,dl:0,vl:0,mv:base.P?1:0,d0:base.dir,ph:r(1),seed:r(2),hsh:0,k:0,lt:0,big:1.25,rad:D.carry&&/pole|barrow/.test(D.carry[0])?.75:D.carry&&D.carry[0]==='umbrella'?.55:.36},base);
  a.sc=mix(sc[0],sc[1],r(3));a.girth=(D.girth||1)*(.95+.12*r(4));const walk=MO.CL[D.walk],st=o.stand||pick(D.stand,5);a.cw=walk;a.cs=MO.CL[st];a.stride=(walk.stride||1.2)*a.sc;a.shear=D.solo?1:0;a.spd=base.spd?min(base.spd*(o.vk||1),D.old?.72:D.R.id==='K'?1.35:D.R.id==='F'?1.12:D.carry&&/pole|faggot|hod|barrow/.test(D.carry[0])?1.05:1.5):0;
  a.c1=pk(o.a||pick(T.a,6),wear);a.c2=pk(o.b||pick(T.b,7),wear);a.c3=pk(o.c||(D.carry&&D.carry[0]==='umbrella'?pick(hx('b8863e 9c4a34 c2b48c 54707a 7d8a5c'),8):pick(T.c,8)),.9+.2*r(10));
  const face=D.head?D.head[1]:'-',old=face[0]==='o',tan=/work|wife|guard/.test(D.tint)&&D.tint!=='lady';a.c4=pk(old?pick(GREY,11):pick(HAIRC,11));a.skin=pk(pick(old?SKIN.old:tan?SKIN.tan:SKIN.fair,12),.94+.12*r(13));a.face=D.head?FACEI[face]:6;if(D.set)Object.assign(a,D.set);(o.list||A).push(a);return a;
}
const BOATS={big:1,bigM:1,small:1};LIFE.boats=BOATS;
const W_P0=['clerk','youth','clerk','scholar','youth','merchant','lady','lady2','wife2','clerk','traveller','lady','girl','umbman','wife','elder','monk','lady2','youth','umblady','granny','traveller','maid','official','clerk','labour'],
  W_P1=['farmer','labour','hodman','farmer','wife','hodwife','woodman','farmer','labour','wife2'],W_P2=['porterV','porterW','porterF','porterV','barrow','porterF','barrow2','porterW'];
function populate(AG){
  const N=AG.length;let bp=0,wn=0;const st=[];
  for(let i=0;i<N;i++){
  const a=AG[i],u=h1(i*3.77+1.3),v=h1(i*5.13+8.1);if(BOATS[a.m]){crew(a,i);continue;}if(!/^p\d$/.test(a.m)){if(LIFE.beast)LIFE.beast(a,i,person);continue;}
  if(a.y===8&&!a.P||(!a.P&&a.col&&a.col[0]===.48&&a.col[1]===.3)){person('guard',{x:a.x,y:a.y,z:a.z,yaw:a.yaw});continue;}
  if(a.wk){const n=wn++;if(floor((n+1)*CFG.walk)===floor(n*CFG.walk))continue;} // the streets keep this share of their walkers, evenly along the list
  const L=a.m==='p0'?W_P0:a.m==='p1'?W_P1:W_P2,bridge=a.P&&a.P.len<160&&a.P.pts.length===6;let key=L[floor(u*L.length)];if(bridge&&/barrow/.test(key))key='porterV';
  if(a.P){
  const b={P:a.P,s:a.s,dir:a.dir,spd:a.spd,lat:a.lat},me=person(key,b);
  if(v<.22&&!/porter|barrow|umb/.test(key)&&abs(a.lat)<2){ // company: a couple, a mother with a child, two friends
  const kid=v<.085,two=kid?(u<.5?'boy':'lass'):/lady|girl|maid/.test(key)?(v<.15?'maid':'scholar'):/wife|granny/.test(key)?'wife2':v<.15?'clerk':'youth';const f=person(two,{P:a.P,s:a.s,dir:a.dir,spd:me.spd,lat:a.lat});f.lead=me;me.co=(a.lat>0?-1:1)*(kid?.52:.68);f.ds=(v*40%1-.5)*.5;f.lat=a.lat+(a.lat>0?-1:1)*(kid?.52:.68);f.spd=me.spd=min(me.spd,kid?.95:f.spd||1);
  }
  }else st.push([{x:a.x,y:a.y,z:a.z,yaw:a.yaw},key,i]);
  }
  // nobody stands inside somebody else: pairs nearer than an arm's length step apart (the picture only, the agents keep their place)
  for(let n=0;n<4;n++)for(let i=0;i<st.length;i++)for(let j=i+1;j<st.length;j++){const p=st[i][0],q=st[j][0],dx=q.x-p.x,dz=q.z-p.z;if(abs(dx)>.8||abs(dz)>.8||abs(p.y-q.y)>1)continue;const d=hypot(dx,dz);if(d>=.78)continue;const k=(.79-d)/2/(d||1),ux=d>.02?dx*k:.39,uz=d>.02?dz*k:0;p.x-=ux;p.z-=uz;q.x+=ux;q.z+=uz;}
  // people who stand: those close to each other turn and talk
  for(const s of st){let bd=9,bo=null;for(const t of st){if(t===s)continue;const d=hypot(t[0].x-s[0].x,t[0].z-s[0].z);if(d<bd&&abs(t[0].y-s[0].y)<1.2){bd=d;bo=t;}}s[3]=bd<2.9?bo:null;}
  for(const[a,key0,i,o]of st){let key=key0,u=h1(i*9.1+4);if(/barrow/.test(key))key='porterF';if(/umb/.test(key)&&u<.6)key='clerk';let yaw=a.yaw,stand;if(o){yaw=atan2(o[0].x-a.x,o[0].z-a.z)+(u-.5)*.3;const A2=FIG.ARCH[key];stand=A2.stand.find(c=>/talk/.test(c));}else if(u<.16&&a.y<1)key=u<.10?'sitter':'sitwife';person(key,{x:a.x,y:a.y,z:a.z,yaw},{stand});}
}
function crew(b,i){
  if(!b.ch)return;const mv=!!b.P,big=b.m!=='small';
  b.ch.forEach((q,j)=>{const u=h1(i*2.9+j*7.7),aft=q[2]<0;let key=u<.5?'boatman':'capeman',oy=q[1],ox=q[0],oz=q[2],yw=j%2?2.2:0;if(oy>3){key='labour';oy=3.42;yw=u*6;}else if(mv){if(aft){yw=0;if(big){oz=-6.6;ox=.55;}}else{key='punter';yw=0;if(!big){key='capeman';}}}else{key=big?(u<.35?'farmer':u<.6?'labour':u<.8?'sitter':'punter'):'farmer';yw=u*6;}
  if(key==='punter'){ox=(u<.5?-1:1)*(big?1.45:.3);}person(key,{boat:b,ox,oy:oy-(big?.02:-.06),oz,oyaw:yw});});
  if(!mv&&big&&h1(i*1.7)<.45)person(h1(i)<.5?'sitter':'sitwife',{boat:b,ox:.3,oy:.98,oz:5.2,oyaw:1});
}

// =====================================================================================================
// 5. 每幀：移動、避讓、挑選精度、寫入資料
// =====================================================================================================
const CFG=LIFE.cfg={on:true,walk:.4,far:{low:120,med:190,high:280,ultra:480},farU:{low:60,med:90,high:110,ultra:170},L:{low:[0,8,24],med:[6,18,48],high:[7,20,56],ultra:[42,100,210]},U:{low:[0,7,22],med:[5,16,42],high:[6,18,46],ultra:[26,60,110]}};
LIFE.stats={agents:0,drawn:0,tris:0,draws:0,js:0,buildMs:0};
const QMG=XX.qingming,QM=QMG.QM,OX=QMG.O.x,OY=QMG.O.y,OZ=QMG.O.z,QG=3.0,hL=(x,z)=>QMG.h(x,z);
const tmp=[0,0,0,0];
function pathAt(P,s,a){ // position + tangent; a.k remembers the segment
  s=((s%P.len)+P.len)%P.len;const c=P.cum,p=P.pts;let k=a.k;if(!(c[k]<=s&&s<=c[k+1])){if(c[k+1]<=s&&c[k+2]>=s)k++;else{let lo=0,hi=c.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=s)lo=m;else hi=m;}k=lo;}a.k=k;}
  const l=c[k+1]-c[k]||1,t=(s-c[k])/l,ax=p[k][0],az=p[k][1],dx=(p[k+1][0]-ax)/l,dz=(p[k+1][1]-az)/l;let tx=dx,tz=dz;const e=1.4;const n=t*l<e&&k>0?k-1:(1-t)*l<e&&k<p.length-2?k+1:-1;
  if(n>=0){const m=c[n+1]-c[n]||1,w=n<k?.5-.5*t*l/e:.5-.5*(1-t)*l/e;tx=mix(dx,(p[n+1][0]-p[n][0])/m,w);tz=mix(dz,(p[n+1][1]-p[n][1])/m,w);const q=hypot(tx,tz)||1;tx/=q;tz/=q;}
  tmp[0]=ax+dx*t*l;tmp[1]=az+dz*t*l;tmp[2]=tx;tmp[3]=tz;return tmp;
}
// 大街西端就是鎮西關的門洞：兩頭都走到底就回頭，不從一端憑空跳到另一端（其餘的路首尾相接）
const endsOf=P=>{if(P.ends===undefined)P.ends=P.len>700&&pathAt(P,P.len-.5,{k:0})[0]<-450;return P.ends;};
// stretches of a road that lie under water: people turn back at the bank
const wetOf=P=>{if(!P.wet){P.wet=[];let o=-1;for(let s=0;s<=P.len;s+=.5){const q=pathAt(P,s,{k:0}),w=hL(q[0],q[1])<-.3;if(w&&o<0)o=s;if(!w&&o>=0){P.wet.push([o-1.2,s+1.2]);o=-1;}}}return P.wet;};
// [perf] governor steps shorten the detail distances (XL.k); in the light picture nobody smaller than about six pixels is drawn
const LK=[0,0,0],LITE_L=[0,8,24];
function lods(base){const k=XL.k(),b=XL.on()?LITE_L:base;for(let i=0;i<3;i++)LK[i]=Math.min(base[i],b[i])*k;return LK;}
const farOf=far=>XL.on()?Math.min(far,120,Math.max(45,1.7*rndH()/(1.11*6))):far*Math.max(.6,XL.k());
const NEAR=[];let nNear=0,tick=0,lastT=-1,lastCam='';
// somebody who stands in the middle of a stall or a post takes a step out of it
function stepOut(a){const s=XX.solid;if(!s||!s.blocked||/^sit/.test(a.key)||!s.blocked(a.X,a.Z,a.Y,.12))return;for(const r of[.35,.6,.9])for(let i=0;i<8;i++){const x=a.X+sin(i*PI/4)*r,z=a.Z+cos(i*PI/4)*r,y=hL(OX-x,z-OZ)+OY;if(abs(y-a.Y)<.3&&!s.blocked(x,z,y,.24)){a.X=x;a.Z=z;a.Y=y;a.x=OX-x;a.z=z-OZ;return;}}}
function move(a,now,close){
  const dt=clamp(now-a.lt,0,3600);a.lt=now;
  if(a.rx||a.rec&&a.rec.rx){XX.react.poseLife(a,a.rx||a.rec.rx,now,dt);return;}if(a.xq)a.xq.out=1; // startled, fleeing: 99-zq-react-2-pose.js
  if(a.P){
  if(a.lead){const l=a.lead;if(l.lt!==now)move(l,now,close);a.s=l.s+a.ds*a.d0;a.dir=l.dir;a.mv=l.mv;}else{let n=a.s+a.dir*a.spd*a.mv*dt;const L=a.P.len;for(const[u,v]of wetOf(a.P)){const m=((n%L)+L)%L;if(m>u&&m<v){if(dt<1){a.dir=-a.dir;n=a.s;}else n=m<(u+v)/2?u-1-a.seed*30:v+1+a.seed*30;}}
    if(endsOf(a.P)){const m=((n%L)+L)%L,o=((a.s%L)+L)%L,lo=m<4||m-o>L/2&&o<L/2,hi=m>L-4||o-m>L/2&&o>L/2;if(o<L/2?lo:hi){a.dir=o<L/2?1:-1;n=o<L/2?max(o,4.1):min(o,L-4.1);}}a.s=n;}
  const q=pathAt(a.P,a.s,a),lat=(a.lat+a.dl)*(a.P.nar?a.P.nar(a.s):1);let x=q[0]+q[3]*lat,z=q[1]-q[2]*lat,yaw=atan2(q[2]*a.dir,q[3]*a.dir);
  if(close){a.ph=(a.ph+a.spd*a.mv*dt/a.stride)%1;if(dt<.2)yaw+=clamp(a.vl*a.dir/max(a.spd*a.mv,.35),-.55,.55);}else a.ph=(a.s*a.dir/a.stride+a.seed*9)%1;if(a.ph<0)a.ph+=1;
  const y=a.wet?a.wet:hL(x,z);if(close){const sx=sin(yaw)*.4,sz=cos(yaw)*.4;a.sl=clamp((hL(x+sx,z+sz)-hL(x-sx,z-sz))/.8,-.8,.8);}else a.sl=0;
  a.x=x;a.z=z;a.y0=y-QG;a.X=OX-x;a.Y=y+OY;a.Z=z+OZ;if(close&&dt<.2&&a.vis){let e=(-yaw-a.W)%TAU;if(e>PI)e-=TAU;if(e<-PI)e+=TAU;a.W+=clamp(e,-3.2*dt,3.2*dt);}else a.W=-yaw;
  }else if(a.boat){const b=a.boat;if(b.wx==null){a.X=1e6;return;}const c=cos(b.wyaw),s=sin(b.wyaw),ox=-a.ox;a.X=b.wx+ox*c+a.oz*s;a.Z=b.wz-ox*s+a.oz*c;a.Y=b.wy+a.oy;a.W=b.wyaw-a.oyaw;}
  else if(a.fn)a.fn(a,now,dt,close);
  else if(!a.set){a.X=OX-a.x;a.Y=a.y+QG+OY;a.Z=a.z+OZ;a.W=-a.yaw;a.set=1;if(a.y<1){a.Y=hL(a.x,a.z)+OY;stepOut(a);}}
}
// stalls, posts and umbrellas: the free lane nearest to a walker's own (av = its offset), looked for a few steps ahead
function lane(a){
  const sol=XX.solid;if(!sol||!sol.blocked||!sol.on)return;const pt=[];for(const e of[-.3,.5,1.3,2.1]){const q=pathAt(a.P,a.s+a.dir*e,{k:a.k});pt.push([q[0],q[1],q[2],q[3]]);}
  const lim=a.wide||3.1,rr=min(a.rad,.45)*.75,one=L=>{for(const q of pt){const x=q[0]+q[3]*L,z=q[1]-q[2]*L;if(sol.blocked(OX-x,z+OZ,hL(x,z)+OY,rr))return false;}return true;},ok=o=>abs(a.lat+o)<=lim&&one(a.lat+o)&&(!a.co||one(a.lat+o+a.co));
  if(ok(0)){a.av=0;return;}if(a.av&&ok(a.av))return;for(const o of[.45,.9,1.4,2])for(const k of a.dl<0?[-1,1]:[1,-1])if(ok(a.dl+k*o)){a.av=a.dl+k*o;return;}a.av=0;
}
// people make way for each other and for the player: a sideways step, and a stop when somebody stands right in front
function avoid(dt){
  const P=S.player,px=OX-P.x,pz=P.z-OZ,low=QMG.inLower();const K=1-exp(-dt*3.2);
  for(let i=0;i<nNear;i++){const a=NEAR[i];if(!a.P||a.lead||a.rx)continue;if((i+tick)%16===0&&sq(a.x-px)+sq(a.z-pz)<900)lane(a);let push=0,stop=0;const q2=a.W,fx=-sin(q2),fz=cos(q2),co=(a.co||0)*.5*a.dir,mx=a.x+fz*co,mz=a.z-fx*co,rad=a.rad+abs(co)*.9; // two who walk together make way as one
  const see=(x,z,r,hard,vx)=>{const dx=x-mx,dz=z-mz,f=dx*fx+dz*fz,R=r+rad;if(f<-.5||f>2.6||abs(dx)+abs(dz)>6)return;const s=dx*fz-dz*fx;let w=R-abs(s);if(w>0){let sg=s>=0?1:-1;const near=1-clamp((f-.3)/2.3,0,1),at=a.lat+a.dl,lm=a.wide||3.1;if(abs(at-sg*w*a.dir)>lm&&abs(at+sg*(R+abs(s))*a.dir)<=lm){sg=-sg;w=R+abs(s);}push-=sg*w*near*(hard?1.25:f<.7?1.1:.8);if(f>.1&&f<R+.25&&w>R*.45)stop=max(stop,hard?1:vx);}};
  if(low&&abs(P.y-a.Y)<2)see(px,pz,.45,1,1);for(let j=0;j<nNear;j++){const b=NEAR[j];if(b!==a&&b!==a.lead&&b.lead!==a&&abs(b.x-a.x)<3.2&&abs(b.z-a.z)<3.2&&!b.boat)see(b.x,b.z,b.rad,0,b.P?0:.4);}
  const lim=a.wide||3.1,t=clamp(push*a.dir,-1.3,1.3),tl=clamp(a.lat+a.dl+t,-lim,lim)-a.lat,vl=clamp((mix(a.av||0,tl,abs(t)>.01?1:0)-a.dl)*1.7,-.75,.75);a.vl+=(vl-a.vl)*K;a.dl+=a.vl*dt;a.mv+=((stop>.6?0:1-stop*.3)-a.mv)*min(1,dt*4);if(a.mv<.02)a.mv=0;}
  for(let i=0;i<nNear;i++){const a=NEAR[i];if(a.lead){a.dl+=(a.lead.dl-a.dl)*K;a.vl=a.lead.vl;}}
}
// sets: 0 what the camera sees, 1/2 near and mid shadow cascade, 3 reflection
const SETS=[0,1,2,3].map(()=>({b:new Map(),n:0})),BATCH=[];let used=0;
function put(set,a,L,now){const m=G.mesh.get(a.key);if(!m)return;while(L<3&&!m[L])L++;while(L>0&&!m[L])L--;if(!m[L])return;let l=set.b.get(m[L]);if(!l)set.b.set(m[L],l={m:m[L],a:[],n:0,base:0,d:1e9});l.a[l.n++]=a;if(a.d<l.d)l.d=a.d;}
function record(a,o,now){
  const w=a.cw,s=a.cs;let ra,rb=0,bl=0;const sr=s?s.row+((now/s.dur+a.seed*7)%1)*s.n:0;if(a.cs2){ra=sr;rb=a.cs2.row+((now/a.cs2.dur+a.seed*7)%1)*a.cs2.n;bl=a.xf*a.xf*(3-2*a.xf);}else if(a.P||a.go){ra=w.row+a.ph*w.n;if(a.mv<.98){rb=sr;bl=1-a.mv;bl=bl*bl*(3-2*bl);}}else ra=sr;
  if(a.xq){const r=XX.react.poseRow(a,ra,rb,bl,now);ra=r[0];rb=r[1];bl=r[2];}
  IN[o]=a.X;IN[o+1]=a.Y;IN[o+2]=a.Z;IN[o+3]=a.W;IN[o+4]=ra;IN[o+5]=rb;IN[o+6]=bl;IN[o+7]=a.sc;IN[o+8]=a.c1;IN[o+9]=a.c2;IN[o+10]=a.c3;IN[o+11]=a.c4;IN[o+12]=a.sl;IN[o+13]=a.seed;IN[o+14]=a.girth;IN[o+15]=a.skin;IN[o+16]=a.fade;IN[o+17]=a.face;IN[o+18]=a.shear||0;IN[o+19]=a.hd||0;
}
// somebody between the camera and the player's back steps out of the picture
const hides=(a,x,y,z)=>{const c=S.cam.pos,P=S.player;if(!P)return false;const vx=P.x-c[0],vy=P.y+1.2-c[1],vz=P.z-c[2],l=hypot(vx,vy,vz);if(l<1.2||l>9)return false;const t=(x*vx+z*vz)/(vx*vx+vz*vz+.01);if(t<.02||t*l>l-.7)return false;const h=vy*t-y;return h>-.3&&h<2.1*a.sc&&hypot(x-vx*t,z-vz*t)<.30+a.rad*.5;};
function frame(){
  const now=XX.time||0,cam=S.cam.pos,ck=cam[0].toFixed(3)+cam[1].toFixed(3)+cam[2].toFixed(3)+S.cam.yaw.toFixed(4)+(S.cam.pitch||0).toFixed(4);if(now===lastT&&ck===lastCam)return;const t0=performance.now(),dt=lastT<0?0:clamp(now-lastT,0,.1),moved=now!==lastT;lastT=now;lastCam=ck;tick++;
  const DR=XX.duelRing,A=LIFE.deep||(upNow?UPA:LIFE.agents);if(moved&&!upNow&&QM.step)QM.step();const q=typeof qName==='string'?qName:'high',far=farOf((upNow?CFG.farU:CFG.far)[q]||110),LD=lods((upNow?CFG.U:CFG.L)[q]||CFG.L.high),low=q==='low',cz=cam[2],cx=cam[0];nNear=0;for(const s of SETS)for(const l of s.b.values()){l.n=0;l.d=1e9;}
  const N=A.length,F2=(far*1.25+6)**2;for(let i=0;i<N;i++){
  const a=A[i],ex=a.X-cx,ez=a.Z-cz,d2=ex*ex+ez*ez;if(!(d2<F2)&&a.lt>0){if(((i+tick)&31)===0)move(a,now,false);continue;}
  const close=d2<2116;if(moved||a.lt===0){if(close||a.vis||((i+tick)&3)===0||a.lt===0)move(a,now,close);}if(DR&&DR._k>0&&close)DR.shove(a);const gx=a.X-cx,gy=a.Y-cam[1],gz=a.Z-cz,d=Math.sqrt(gx*gx+gy*gy+gz*gz);a.vis=0;a.d=d;if(d>far*(a.r>2?1.25:1)||a.fk<.02)continue;
  if(close)NEAR[nNear++]=a;const y=a.Y+a.h*.85,R=a.r*a.sc+.25,fl=far*(a.r>2?1.25:1);a.fade=(a.fk==null?1:a.fk)*min(clamp((fl-d)/(fl*.12),0,1),d<3?clamp((hypot(gx,gz,gy>0?gy:max(0,-gy-1.7*(a.sc||1)))-.55)/.4,0,1):1);const dv=close&&DR&&DR._k>0&&DR.veils(a.X,a.Z);if(close&&(d<4.5||a.oc||dv)){a.oc=clamp((a.oc||0)+(dv||hides(a,gx,gy,gz)?dt:-dt)*4,0,1);a.fade*=1-a.oc;}const e=d/(a.big||1.2)*1.2,hy=a.lod;let L=e<LD[0]?0:e<LD[1]?1:e<LD[2]?2:3;if(L!==hy&&abs(e-LD[min(L,hy)])<LD[min(L,hy)]*.05)L=hy;a.lod=L;
  const see=XX.sphereVisible?XX.sphereVisible(a.X,y,a.Z,R):true;if(see){a.vis=1;put(SETS[0],a,L,now);}
  if(d<62&&(see||XX.shadowSees(a.X,y,a.Z,R))){if(d<26)put(SETS[1],a,min(3,max(2,L+1)),now);put(SETS[2],a,min(3,L+2),now);}
  if(see&&!low&&(a.boat||a.wet)&&d<(upNow?50:90))put(SETS[3],a,min(3,max(2,L+1)),now);
  }
  for(const l of SETS[0].b.values())if(l.n>1){l.a.length=l.n;l.a.sort((a,b)=>a.d-b.d);}   // near people first: they hide the ones behind
  let id=0;for(const s of SETS)for(const l of s.b.values()){l.base=id;for(let i=0;i<l.n&&id<CAP;i++,id++)record(l.a[i],id*20,now);if(id-l.base<l.n)l.n=id-l.base;}
  used=id;if(id){bind(UI,gl.TEXTURE_2D,G.ti);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,IW*5,Math.ceil(id/IW),gl.RGBA,gl.FLOAT,IN,0);gl.activeTexture(gl.TEXTURE0);}
  if(moved&&dt>0)avoid(dt);LIFE.stats.js=+(LIFE.stats.js*.9+(performance.now()-t0)*.1).toFixed(3);LIFE.stats.agents=N;
}
function drawSet(k,p){
  gl.useProgram(p);setCommon(p);bind(UB,gl.TEXTURE_2D,G.tb);bind(UI,gl.TEXTURE_2D,G.ti);bind(UF,gl.TEXTURE_2D_ARRAY,G.tf);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(p.u('qzB'),UB);gl.uniform1i(p.u('qzI'),UI);if(p.u('qzF'))gl.uniform1i(p.u('qzF'),UF);gl.uniform2f(p.u('uBS'),G.bs[0],G.bs[1]);if(p.u('uCheap'))gl.uniform1i(p.u('uCheap'),(typeof qName==='string'&&qName==='low')||k===3?1:0);
  if(p.u('uUp'))gl.uniform2f(p.u('uUp'),upNow?1:0,upNow&&LIFE.lampUp?LIFE.lampUp():0);
  gl.disable(gl.CULL_FACE);let t=0,d=0,n=0;const ub=p.u('uBase'),G3=[...SETS[k].b.values()];if(k===0)G3.sort((a,b)=>a.d-b.d);flatFirst(true);for(const l of G3){if(!l.n)continue;gl.uniform1i(ub,l.base);gl.bindVertexArray(l.m.vao);gl.drawElementsInstanced(gl.TRIANGLES,l.m.cnt,gl.UNSIGNED_SHORT,0,l.n);t+=l.m.cnt/3*l.n;d++;n+=l.n;}flatFirst(false);gl.bindVertexArray(null);
  if(typeof stats==='object'&&stats){stats.draws+=d;}return[n,d,t];
}
const here=()=>{if(!CFG.on||!S.cam)return false;if(LIFE.deep){upNow=true;return !!G.okUp;}const lw=QMG.stats&&S.cam.pos[1]<QMG.cloudY&&QMG.inPlain(S.cam.pos[0],S.cam.pos[2]);if(lw){upNow=false;return G.ok;}upNow=true;return !!(G.okUp&&UPA.length&&LIFE.upHere&&LIFE.upHere());};
const drawLife=LIFE.draw=refl=>{if(!here())return;frame();const r=drawSet(refl?3:0,G.p=prog());if(!refl){LIFE.stats.drawn=r[0];LIFE.stats.draws=r[1];LIFE.stats.tris=r[2];}};drawLife.label='qzLife:draw';
const shadowLife=LIFE.shadow=c=>{if(c.i>1||!here())return;frame();drawSet(c.i+1,G.pd);};shadowLife.label='qzLife:shadow';
Object.assign(LIFE,{person,avoidUp:NEAR});LIFE.near=()=>nNear;LIFE.pk=pk;LIFE.hx=hx;LIFE.hL=hL;LIFE.pathAt=pathAt;LIFE.A=A;
// line-up for the look tool: LIFE.show(['farmer', …], x, z, {yaw, walk, gap}) in world coordinates
LIFE.show=(keys,x,z,o={})=>{LIFE.flush();LIFE.hide();const gap=o.gap||1.1,y=o.y;keys.forEach((k,i)=>{const D=FIG.ARCH[k],X=x+(i-(keys.length-1)/2)*gap,b={x:OX-X,z:z-OZ,y:0,yaw:0,show:1};const a=D?person(k,b,o.stand?{stand:o.stand}:{}):LIFE.animal(k,b);a.set=1;a.X=X;a.Z=z;a.Y=y!=null?y:hL(OX-X,z-OZ)+OY;a.W=o.yaw||0;if(o.walk!=null){a.go=1;a.mv=1;a.ph=o.walk;}});return A.length;};
LIFE.hide=()=>{for(let i=A.length-1;i>=0;i--)if(A[i].show)A.splice(i,1);};

XX.onReady(()=>{
  try{populate(QM.AG());if(LIFE.extras)LIFE.extras(person);}catch(e){LIFE.err=e;XX.logErr('qzLife.populate',e);return;}
  XX.draw.push(drawLife);if(XX.drawShadow)XX.drawShadow.push(shadowLife);
  XX.lateTick.push(Object.assign(()=>{if(!G.done&&!LIFE.err)slice(XX.state!=='play'?8:QMG.inLower()?(G.ok?4:12):3.5);},{label:'qzLife:build'}));
},'qzLife');
