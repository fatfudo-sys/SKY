// 44-townshade.js — shader and draw of the town / route mesh (44-townkit.js). docs/modules/town.md §2.9
// Two programs from one source: the full one on the material library, and a LITE one (quality low, water reflections): flat
// library colours, the old three-term light, no texture reads.
const XX = window.XX, TK = XX && XX.townKit;
if (!TK || !window.XM_GLSL) return;
const A = XX.arch, hyp = Math.hypot;

const VS = `layout(location=0) in vec3 aPos;layout(location=1) in vec2 aUV;layout(location=2) in vec4 aNor;layout(location=3) in vec4 aCol;layout(location=4) in vec4 aMat;layout(location=5) in vec2 aExt;
uniform vec4 tkM;uniform float tkMo;
out vec3 vW;out vec3 vN;out vec2 vUV;out vec4 vC;out float vAO;flat out vec4 vM;flat out vec2 vE;
void main(){
 vec3 p=aPos,n=aNor.xyz;vec4 m=aMat*255.;vec2 uv=aUV;
 if(m.x>7.5&&m.x<8.5){float w=aMat.y,ph=uTime*1.7+p.x*.6+p.z*.6+p.y*1.1;p+=normalize(n+1e-4)*(sin(ph)*.13+sin(ph*2.3+1.)*.05)*w;}
 else if(m.x>12.5&&m.x<13.5){float w=clamp(uv.y*1.2,0.,1.),ph=uTime*7.+p.x*3.+p.z*2.;p.x+=sin(ph+p.y*4.)*.07*w;p.z+=cos(ph*1.3+p.y*5.)*.07*w;p.y+=sin(ph*1.7)*.06*w;}
 else if(m.x>14.5&&m.x<15.5){float w=uv.y,ph=uTime*1.05+m.y*.0246+p.x*.11+p.z*.07;p.x+=(sin(ph)*.034+sin(ph*2.3+1.7)*.012)*w*w;p.z+=(cos(ph*.8+.6)*.026+sin(ph*1.9)*.01)*w*w;}
 if(tkMo>.5){float ph=uTime+fract(sin(dot(floor(tkM.xz*2.),vec2(12.9898,78.233)))*43758.5)*6.28,c=cos(tkM.w),s=sin(tkM.w);                 // a floating or moving body in its own frame
  p.y+=sin(ph*1.3)*.03+sin(ph*.71+1.)*.015+(sin(ph*1.1)*p.x+cos(ph*.9)*p.z)*.022;p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s)+tkM.xyz;n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);}
 vW=p;vN=n;vAO=aNor.w;vUV=uv;vC=aCol;vM=m;vE=aExt*.001;gl_Position=uVP*vec4(p,1.);}`;

const FS = lite => `${lite ? '#define LITE 1\n' : ''}${lite ? window.XM_GLSL.replace('uniform float uXmQ;', 'const float uXmQ=0.;') : window.XM_GLSL}
#ifdef LITE
#define xmTriG(L,p,gx,gy,N,t,d) xmFlat(L,N,(p).xz+(p).y*vec2(.73,.41))
#define xmUVg(L,uv,g1,g2,N,T,B,d) xmFlat(L,N,(uv)*XM_SD[L].x)
#endif
in vec3 vW;in vec3 vN;in vec2 vUV;in vec4 vC;in float vAO;flat in vec4 vM;flat in vec2 vE;out vec4 o;
uniform vec4 tkL;uniform vec4 tkP;uniform vec4 tkCT;uniform vec4 tkCV;uniform highp sampler2D tkTex;
float gAA,gPx;vec2 gA,gB2;float gT;
#define sat(x) clamp(x,0.,1.)
// lattice: distance to the nearest bar centre line (three patterns), then coverage incl. the frame round the leaf
float lat(vec2 p){
 if(gT<.5){vec2 c=vec2(.105,.135),q=c*.5-abs(fract(p/c)-.5)*c;return min(q.x,q.y);}
 if(gT<1.5){vec2 q=abs(fract(p/.27)-.5)*.27;float r=max(q.x,q.y),d=abs(r-.072);if(r>.072)d=min(d,min(q.x,q.y));return min(d,.135-r);}
 vec2 q=vec2(p.x+p.y,p.x-p.y)*.7071;q=.062-abs(fract(q/.124)-.5)*.124;return min(q.x,q.y);}
float bars(vec2 q){vec2 e=min(q-gA,gB2-q);float f=1.-smoothstep(-gAA,gAA,min(e.x,e.y)),b=1.-smoothstep(.0085-gAA,.0085+gAA,lat(q-gA));return max(f,mix(b,.27,smoothstep(.014,.05,gPx)));}
vec3 light_(vec3 c,vec3 N,vec3 V,float ro,float me,float ao,float sh,vec3 tr){
#ifdef LITE
 float nd=dot(N,uL),t=smoothstep(-.12,.32,nd);vec3 am=mix(uAmb,vec3(dot(uAmb,vec3(.3333)))*vec3(1.04,1.,.95),.5);
 vec3 l=am*(.92+.24*N.y)*(.45+.55*ao)+uSunC*t*sh*mix(uSMOn>1.5?.85:.35,1.,ao)*.9+uSunC*.13*(1.-t)*ao+am*.1*max(-N.y,0.);vec3 H=normalize(uL+V);
 return c*l*shTint(min(sh,1.))+tr*uSunC*sh*max(-nd,0.)*.4+uSunC*(1.-ro)*pow(max(dot(N,H),0.),30.)*t*sh*.35;
#else
 return xmLightT(c,N,V,vW,ro,ao,sh,tr);
#endif
}
void main(){
 if(vW.y<uClipY)discard;
 float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 if(tkP.w>0.&&vW.z<-195.){                                                                        // see-through: dither out what stands between the camera and the player
  vec3 sg=tkP.xyz-uCam;float L2=max(dot(sg,sg),.01),t=dot(vW-uCam,sg)/L2,Ls=sqrt(L2),tm=1.-.55/Ls;
  if(t>0.&&t<tm){float dd=length(vW-uCam-sg*t),rr=mix(tkP.w*1.25,tkP.w,t),k=(1.-smoothstep(rr*.7,rr,dd))*(1.-smoothstep(tm-.12,tm,t));if(ign<k*.82)discard;}
  float cn=1.-smoothstep(.5,1.6,length(vW-uCam));if(ign<cn*.9)discard;}
 vec3 N=normalize(vN),V=normalize(uCam-vW);bool back=dot(N,V)<0.;if(back)N=-N;
 int m=int(vM.x+.5);float p1=vM.y,p2=vM.z,sd=vM.w/255.,d=distance(uCam,vW);
 // surface frame from the uv, in metres
 vec3 dx=dFdx(vW),dy=dFdy(vW);vec2 ux=dFdx(vUV),uy=dFdy(vUV);float det=ux.x*uy.y-uy.x*ux.y;bool okT=abs(det)>1e-12;
 vec3 T=(dx*uy.y-dy*ux.y)/(okT?det:1.),B=(dy*ux.x-dx*uy.x)/(okT?det:1.);float mu=length(T),mv=length(B);
 if(!okT||mu<1e-5||mv<1e-5||mu>1e4||mv>1e4){okT=false;vec3 a=abs(N);T=a.y>.8?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),N));B=cross(N,T);mu=mv=1.;}else{T/=mu;B/=mv;}
 float px=max(length(dx),length(dy));gPx=px;gAA=px*.7+.0004;
 vec3 c=vC.rgb,glow=vec3(0.),tr=vec3(0.);float ao=vAO,ro=.8,me=0.,em=vC.a;XMat k;xmEye=V;
 if(vW.z>-195.){float lm=max(.18,dot(c,vec3(.299,.587,.114)));if((m==1||m==17)&&tkCT.w>0.)c=mix(c,tkCT.rgb*lm*2.4,tkCT.w);else if(m==4&&tkCV.w>0.&&c.r>c.g*1.7)c=mix(c,tkCV.rgb*lm*2.5,tkCV.w);}
 // real edges of a body: rounded, chipped (stone) or worn (wood)
 vec3 Ng=N;float edge=0.;
 if((vE.x>0.||vE.y>0.)&&px<.02){vec2 e=vec2(1.);if(vE.x>0.)e.x=min(vUV.x,vE.x-vUV.x);if(vE.y>0.)e.y=min(vUV.y,vE.y-vUV.y);
  bool st=m==2||m==21||m==19||m==18;float mn=min(vE.x>0.?vE.x:9.,vE.y>0.?vE.y:9.),r=min(st?.022:.009,mn*.22);if(st)r*=.45+1.3*vnoise(vUV*13.+sd*50.);
  vec2 q=1.-clamp(e/max(r,1e-4),0.,1.);q*=q;float f=1.-smoothstep(r*.5,r*2.,px);vec2 s=vec2(vUV.x<vE.x*.5?-1.:1.,vUV.y<vE.y*.5?-1.:1.);
  N=normalize(N+(T*s.x*q.x+B*s.y*q.y)*f*.85);edge=max(q.x,q.y)*f;}
 vec2 w2=vec2(vW.x+vW.z*.37,vW.y);float n1=vnoise(vW.xz*.45+vW.y*.3),n2=vnoise(vW.xz*1.9+vW.y*1.3+5.);

 // Every material first names what it wants; the read itself stands at ONE place below. The Windows shader compiler copies every call out in full: with a call in
 // each branch (23 of them) this program took it minutes, and the game hung on the loading screen. Keep it that way: no xmTri / xmUVg in the branches.
 int kL=-1,kL2=-1;vec3 kp=vW;float kt=0.,cap=0.;bool kU=false;vec4 kq=vec4(0.),rt=vec4(0.);vec2 sz=vec2(1.);
 if(m==1){if(back)kL=WOOD_PLANK;else{                                                              // small grey tiles: pan and cover columns, lapped courses
   vec2 g=vec2(vUV.x/.24,vUV.y/.115),f;float col=floor(g.x);f.x=g.x-col;float x=(f.x-.5)*2.,ax=abs(x);cap=smoothstep(.62,.56,ax);g.y+=cap>.5?.5:0.;g.y+=(hash12(vec2(col,3.))-.5)*.22;float row=floor(g.y);f.y=g.y-row;
   float fd=1.-smoothstep(.02,.06,px),fy=1.-smoothstep(.012,.035,px);vec2 id=vec2(hash12(vec2(col,row)+cap*17.),hash12(vec2(row,col)*1.7+3.));
   if(p1<.5){float sl=cap>.5?x*1.45:-(1.-ax)*sign(x)*1.3;N=xmBump(N,T*sl*fd);ao*=mix(.72,cap>.5?1.:.42+.35*smoothstep(1.,.6,ax),fd);}
   N=xmBump(N,(B*(-.16+.9*smoothstep(.90,1.,f.y))+T*(id.x-.5)*.16)*fy);
   rt=vec4(id,fy,f.y);kL=TILE_CLAY;kp+=vec3(id*3.,0.);}
 }else if(m==2){sz=p2>.5&&p2<1.5?vec2(.86,.40):p1<.5?vec2(.9,.45):p1<1.5?vec2(1.4,.6):p1<2.5?vec2(1.6,3.):p1<3.5?vec2(1.25):p1<4.5?vec2(.5,2.):vec2(3.,1.6);
  if(!okT||(vE.x>0.&&(vE.x<sz.x*1.45||vE.y<=0.)&&vE.y<sz.y*1.45)){kL=ASHLAR;kp+=sd*7.;}
 }else if(m==21){kL=FLAGSTONE;kp+=sd*9.;}else if(m==3){kL=WOOD_BEAM;kp+=sd*3.;}
 else if(m==4||m==16){kL=p1>1.5&&p1<2.5?LACQUER:p1>.5?WOOD_PLANK:WOOD_BEAM;kU=okT;kq=vec4(1./XM_SD[kL].x,sd*7.3,floor(sd*13.)*.37,p2>.5?1.:0.);}
 else if(m==7)kL=p1>.5?METAL_BRONZE:METAL_GOLD;else if(m==25)kL=IRON;
 else if(m==8){                                                                                   // cloth, dyed or painted; the wind bends its light before the weave is read
  vec2 uv=vUV*vec2(mu,mv);if(!okT)uv=w2;float at=1.;
  if(p2>9.5){float ix=p2-10.;vec2 q=vec2(vUV.y,back?vUV.x:1.-vUV.x),t=vec2((mod(ix,4.)+q.x)/4.,(floor(ix/4.)+1.-q.y)/12.);c=texture(tkTex,t).rgb;}
  else if(p2<2.5){float bd=max(max(step(vUV.x,.09),step(.91,vUV.x)),max(step(vUV.y,.03),step(.955,vUV.y)));vec2 e=vec2(vUV.x-.5,(vUV.y-.3)*3.8);float r=length(e),rg=smoothstep(.36,.33,r)*smoothstep(.24,.27,r)+smoothstep(.13,.10,r);c=mix(c,vec3(.80,.62,.28),max(bd,rg));}
  else if(c.b>c.r*1.3){float cx=floor(uv.x*9.);vec2 q=fract(vec2(uv.x*9.,uv.y*9.+.5*mod(cx,2.)))-.5;float fw=smoothstep(.02,.05,px);c=mix(c,vec3(.74,.76,.74),mix(smoothstep(.22,.17,length(q)),.12,fw)*.85);}
  c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.20)*.92;
  if(okT){float ph=uTime*1.7+vW.x*.6+vW.z*.6+vW.y*1.1,sw=(cos(ph)*.13+cos(ph*2.3+1.)*.115)*p1/255.;vec3 g=vec3(.6,1.1,.6)*sw;N=normalize(N-(g-N*dot(g,N)));                                  // the wind bends the light too; pleats; weave
   float pf=uv.x*15.+sin(uv.y*1.3+sd*30.)*1.1,am=.10+.12*p1/255.;N=xmBump(N,T*(cos(pf)+.45*cos(pf*2.3+1.7))*am);ao*=.92+.08*sin(pf);float wf=1.-smoothstep(.0012,.0035,px);c*=1.+.16*wf*sin(uv.x*620.)*sin(uv.y*620.);}
  kL=CLOTH;
 }else if(m==14)kL=PLASTER;else if(m==17){kL=TILE_CLAY;kp+=sd;}else if(m==18){kL=BRICK_GREY;kt=2.;kU=okT;kq=vec4(2.,vec2(floor(sd*5.)*.5),0.);}
 else if(m==19){kL=ROCK_KARST;kp+=sd*5.;kt=.45;kL2=ROCK_MOSS;}else if(m==20){if(p1>.5&&p1<1.5){kL=THATCH;kU=okT;kq=vec4(1./XM_SD[THATCH].x,sd,sd,0.);}}
 else if(m==23)kL=TILE_CLAY;else if(m==24)kL=PAPER;else if(m==26){kL=BAMBOO;kU=okT;kq=vec4(1./XM_SD[BAMBOO].x,0.,sd,0.);}else if(m==27){kL=BARK_BROAD;kU=okT;kq=vec4(1./XM_SD[BARK_BROAD].x,0.,0.,0.);}
 else if(m==29){float r=length(vUV),R=5.75,w=r<R?R/7.:r<7.05?1.30:r<7.80?.75:.40,rb=r<R?0.:r<7.05?R:r<7.80?7.05:7.80,ri=floor((r-rb)/w),rm=rb+(ri+.5)*w,nn=max(6.,floor(6.2832*rm/(r<R?1.05:1.35)+.5)),ai=mod(floor((atan(vUV.x,vUV.y)/6.2832+.5)*nn+.5*mod(ri,2.)),nn);
  kp+=vec3(hash12(vec2(ai,ri+rb*3.))*5.,0.,hash12(vec2(ri*7.+rb,ai+3.))*7.);kL=r>R?FLAGSTONE:MARBLE;kL2=METAL_BRONZE;}
 else if(m==28)kL=SOIL;else if(m!=5&&m!=9&&m!=11&&m!=13&&m!=15&&m!=22){kL=PLASTER;kp+=sd;kt=1.4;}
 XMat k2nd;if(kL>=0){
  if(kU){bool sw=kq.w>.5;k=xmUVg(kL,(sw?vUV.yx:vUV)*kq.x+kq.yz,(sw?ux.yx:ux)*kq.x,(sw?uy.yx:uy)*kq.x,N,sw?B:T,sw?T:B,d);}
  else{int kn=(kL2>=0?2:1)+XM_0;for(int s=0;s<kn;s++){XMat t=xmTriG(s==0?kL:kL2,s==0?kp:vW,dx,dy,N,s==0?kt:0.,d);if(s==0)k=t;else k2nd=t;}}}

 if(m==1){                                                                                        // ---- small grey tiles: pan and cover columns, lapped courses
  if(back){c=xmTint(k,WOOD_PLANK,vec3(.26,.19,.14));N=k.n;ro=.8;ao*=.6*k.ao;}
  else{float fy=rt.z,fv=rt.w;vec2 id=rt.xy;float tv=mix(.95,.74+.5*id.x,.4+.6*fy);c=xmTint(k,TILE_CLAY,c)*tv*mix(vec3(1.),vec3(.92,.98,1.10),step(.86,id.y)*fy);N=k.n;ro=mix(.62,.9,k.rough);
   ao*=k.ao*mix(1.,mix(.40,1.,smoothstep(.0,.30,fv)),fy);
   float li=smoothstep(.60,.80,vnoise(vW.xz*7.)*.55+n1*.5);c=mix(c,vec3(.50,.52,.46),li*.45*(.4+.6*cap));                    // lichen
   float mo=smoothstep(.56,.80,n1*.7+n2*.35)*(1.-cap*.75);c=mix(c,vec3(.20,.25,.11)*(.7+.6*k.h),mo*.75);ro=mix(ro,.95,mo);}
 }else if(m==2){                                                                                  // ---- masonry / dressed stone
  if(kL>=0){k.alb*=.86+.28*sd;}else k=xmBlocks(ASHLAR,vUV+vec2(sd*3.,0.),sz,.5,.011,N,T,B,d);
  c=mix(xmTint(k,ASHLAR,c),k.alb*(dot(c,vec3(.33))/.52),.35);N=k.n;ro=k.rough;ao*=k.ao;c*=1.+.18*edge;
  if(okT&&vE.x>0.&&vE.y<=0.){float js=p1>3.5&&p1<4.5?.46:1.35,jf=vUV.y/js+sd*3.,ji=floor(jf),jd=min(fract(jf),1.-fract(jf))*js,jn=1.-smoothstep(.004,.010+px,jd);c*=(.90+.20*hash12(vec2(ji,sd*91.)))*(1.-.42*jn);ao*=1.-.35*jn;}   // long copings: butt joints
  c*=mix(1.,.80,smoothstep(.45,.85,n1)*.6);float up=sat(Ng.y);
  c=mix(c,vec3(.52,.54,.44),smoothstep(.64,.80,vnoise(vW.xz*5.+vW.y*4.)*.6+n2*.4)*.40);                                       // lichen blotches
  float mo=smoothstep(.55,.85,n2*.55+n1*.5+.15*up)*(p1>4.5?.75:.30);c=mix(c,vec3(.20,.26,.12)*(.6+.7*k.h),mo);
  if(p2>.5&&p2<1.5){float wl=.28+.08*vnoise(vW.xz*1.3),wt=1.-smoothstep(wl-.05,wl+.10,vW.y);                                  // canal wall: wet foot, weed line, streaks
   float al=(1.-smoothstep(wl+.05,wl+.55+.5*vnoise(vW.xz*2.1),vW.y))*step(wl-.1,vW.y);c=mix(c,vec3(.17,.22,.10)*(.6+.8*k.h),al*.75);c*=mix(1.,.42,wt);ro=mix(ro,.22,wt);
   c*=1.-.35*smoothstep(.55,.9,vnoise(vec2(vUV.x*2.3,vW.y*.45)));}
 }else if(m==21){                                                                                 // ---- street slab: one stone; p1 moss (wall foot), p2 wear (middle of the street)
  float we=p2/255.,mo=p1/255.;c=mix(xmTint(k,FLAGSTONE,c),k.alb,.5)*(.80+.40*sd)*mix(1.,1.14,we);N=normalize(mix(k.n,Ng,.35*we));ro=mix(k.rough,.55,we*.6);ao*=k.ao;
  vec2 e=min(vUV,vE-vUV);float rim=1.-smoothstep(.0,.05+.07*n2,min(e.x,e.y));c*=1.-.35*rim*(1.-we*.5);
  float gm=sat(mo*1.25+rim*.45-.35+.5*(n2-.5))*smoothstep(.25,.6,n1+mo*.5);c=mix(c,mix(vec3(.24,.21,.15),vec3(.19,.25,.10),smoothstep(.3,.7,n2+mo*.2))*(.6+.8*k.h),gm);ro=mix(ro,.95,gm);
  float pd=vnoise(vW.xz*.55+3.)*.62+vnoise(vW.xz*1.9)*.26+.12*(1.-k.h),wet=smoothstep(.52,.68,pd),pl=smoothstep(.655,.672,pd)*(1.-gm);c*=mix(1.,.66,wet);ro=mix(ro,.45,wet*.8);c=mix(c,c*.62,pl);ro=mix(ro,.05,pl);N=normalize(mix(N,vec3(0.,1.,0.),pl));ao=mix(ao,1.,pl*.6);
 }else if(m==3){                                                                                  // ---- lattice leaf: moulded frame, bars with depth, oiled paper behind
  float Hm=max(p2/20.,.2);bool pn=p1<1.5||p1>2.5;float y0=pn&&Hm>1.?.36*Hm:0.;vec2 q=vec2(fract(vUV.x)*mu,vUV.y*Hm);gA=vec2(.045,y0>0.?y0+.03:.045);gB2=vec2(mu-.045,Hm-.05);gT=floor(fract(sd*7.31)*2.99);
  vec3 wd=xmTint(k,WOOD_BEAM,c);vec3 W=mix(k.n,N,.3);float D=.030;vec2 vt=vec2(dot(V,T),dot(V,B)*(vUV.y>=0.?1.:1.))/max(dot(V,Ng),.28)*D;vec3 al=wd;ro=.62;float f0=1.;
  if(q.y<y0){vec2 a=min(q-vec2(.055,.055),vec2(mu-.055,y0-.02)-q);float e=min(a.x,a.y),bv=smoothstep(0.,.004,e)*(1.-smoothstep(.016,.022,e)),in2=smoothstep(.04,.044,e)*(1.-smoothstep(.055,.06,e));vec2 s=a.x<a.y?vec2(q.x<mu*.5?1.:-1.,0.):vec2(0.,q.y<y0*.5?1.:-1.);
   W=xmBump(W,(T*s.x+B*s.y)*(in2-bv)*-.9*(1.-smoothstep(.006,.02,px)));al*=mix(1.,.80,smoothstep(.0,.02,e));ao*=1.-.35*bv;}
  else{f0=bars(q);float s1=max(bars(q-vt*.5),bars(q-vt)),pa=(1.-f0)*(1.-s1);vec3 pc=vec3(.66,.60,.47)*(.82+.25*vnoise(vUV*vec2(3.,5.)+sd*9.));vec2 Lt=vec2(dot(uL,T),dot(uL,B))/max(dot(uL,Ng),.3)*D;float sp=dot(uL,Ng)>.05?bars(q-vt+Lt):0.;
   al=mix(wd*.50,pc*(1.-.55*sp),(1.-s1)*step(f0,.999));al=mix(al,wd,f0);W=mix(Ng,W,f0);ao*=mix(.62,1.,f0);ro=mix(.9,.62,f0);
   vec2 e=min(q-gA,gB2-q);float bv=(1.-smoothstep(0.,.008,abs(min(e.x,e.y))))*f0;ao*=1.-.35*bv;
   float on=step(.30,hash12(floor(vec2(vUV.x*.5+sd*31.,vW.y*.31)+floor(vW.xz*.11)))),gl=.55+.55*exp(-3.*length((fract(vUV*vec2(.5,1.))-vec2(.5,.45))*vec2(1.,1.4)));glow=vec3(1.,.60,.26)*tkL.x*1.25*on*gl*(pa+.10*(1.-f0));}
  float gp=1.-smoothstep(.002,.002+gAA*1.5,min(fract(vUV.x)*mu,mu-fract(vUV.x)*mu));al*=1.-.65*gp;c=al;N=normalize(W);
 }else if(m==4||m==16){                                                                           // ---- timber: beam, plank, lacquer; grain along the piece
  bool lq=p1>1.5&&p1<2.5;int L=kL;
  float lm=dot(c,vec3(.33));vec3 wc=xmTint(k,L,c);if(lq){vec3 rt=k.alb/max(XM_MEAN[L].rgb,vec3(.01));float chip=smoothstep(1.5,3.,rt.g/max(rt.r,.05));wc=mix(mix(c,vec3(dot(c,vec3(.3,.6,.1))),.12)*clamp(dot(rt,vec3(.5,.3,.2)),.55,1.5),vec3(.30,.22,.15),chip*.7);}else wc=mix(wc,k.alb*lm/dot(XM_MEAN[L].rgb,vec3(.33)),.30);
  float we=lq?.0:smoothstep(.45,.9,n1*.6+.4*n2)*.45;wc=mix(wc,vec3(dot(wc,vec3(.34)))*vec3(1.05,1.02,.96)*1.25,we);c=wc*(.90+.20*sd)*(1.+.35*edge);N=k.n;ro=lq?clamp(k.rough*.85,.22,.7):k.rough;ao*=k.ao;
  if(m==16){float wt=1.-smoothstep(.05,.16,vW.y);c*=mix(1.,.5,wt);ro=mix(ro,.2,wt);}
 }else if(m==5){                                                                                  // ---- things that shine
  float al=p1/255.,kk=max(tkL.x,al),fl=.88+.12*sin(uTime*6.+hash12(floor(vW.xz*2.))*40.);
  if(p2>.5){float a=fract(vUV.x/.123),rb=1.-smoothstep(.0,.16,min(a,1.-a));c*=1.-.35*rb*(1.-smoothstep(.01,.04,px));float ce=.55+.75*pow(sat(dot(N,V)),1.5);glow=c*em*(.05+2.1*kk)*fl*ce;c*=.80;tr=c*.6;ro=.7;N=xmBump(N,T*(a-.5)*.5);}
  else{glow=c*em*(.16+2.3*kk)*fl;c*=.75;}
 }else if(m==7){                                                                                  // ---- metal
  int L=p1>.5?METAL_BRONZE:METAL_GOLD;c=p1>.5?xmTint(k,L,c):mix(k.alb,xmTint(k,L,c),.5);me=xmMetal(L,k);N=k.n;ro=k.rough;ao*=k.ao;
 }else if(m==25){c=xmTint(k,IRON,c);me=xmMetal(IRON,k);N=k.n;ro=k.rough;ao*=k.ao;
 }else if(m==8){                                                                                  // ---- cloth, dyed or painted
  c=xmTint(k,CLOTH,c)*(.90+.2*n2);N=k.n;ro=.92;tr=c*.36;ao*=.9;
 }else if(m==9){                                                                                  // ---- lettered board / cloth sign
  vec2 uv=p2>.5&&p2<2.5?vec2(1.-vUV.y,vUV.x):vUV,t=vec2((mod(p1,4.)+uv.x)/4.,(floor(p1/4.)+1.-uv.y)/12.);c*=texture(tkTex,t).rgb;float gd=p2>1.5?0.:smoothstep(.12,.35,c.r-c.b);ro=p2>1.5?.9:ro;if(p2<1.5)ro=mix(.55,.35,gd);me=gd*.6;glow=c*vec3(1.,.8,.5)*.10*tkL.x;c*=.88+.2*n2;
 }else if(m==11){                                                                                 // ---- far eave line: discs and drips
  float u=vUV.x/.24,fu=fract(u),fd=1.-smoothstep(.02,.07,px),dd=length(vec2((fu-.5)*.24,(vUV.y-.72)*.15)/.062),fv=fract(u+.5),dr=step(abs(fv-.5)*1.6,vUV.y*.9);float on=max(smoothstep(1.05,.9,dd),dr);if(on<.5&&fd>.5)discard;c*=mix(.8,mix(.62,1.05,smoothstep(1.,.85,dd)),fd);ro=.7;ao*=.8;
 }else if(m==13){                                                                                 // ---- flame
  float t=sat(vUV.y/(p1>.5&&p1<200.?p1/128.:1.2)),fn=vnoise(vec2((vW.x+vW.z)*3.2,vW.y*2.4-uTime*3.6))*.7+vnoise(vec2((vW.x-vW.z)*7.,vW.y*5.-uTime*6.))*.3;if(fn<t*1.25-.22)discard;
  c=mix(vec3(1.,.84,.40),vec3(1.,.30,.06),sat(t*1.2+(.5-fn)*.5));o=vec4(fog(c*(1.6-.8*t)*(.85+.15*sin(uTime*11.+vW.x*5.)),vW),1.);return;
 }else if(m==14){                                                                                 // ---- lime wash: streaks under the coping, damp foot, repairs, cracks, bare brick
  float hy=vUV.y,top=max(p2/20.,.5);vec2 q=vec2(vUV.x+p1*1.73,hy);float wh=hash12(vec2(floor(p1),3.7)),a1=vnoise(q*vec2(.37,.52)),a2=vnoise(q*vec2(1.15,.95)+3.7),a3=vnoise(q*vec2(4.3,3.1)+p1),a4=vnoise(q*vec2(13.,11.));float fd=1.-smoothstep(.01,.05,px);
  float mk=a1*.50+a2*.33+a3*.13+a4*.04+.10*sat(1.-hy/1.4)-.05*smoothstep(top-.8,top,hy);
  vec2 mg=okT?vec2(dFdx(mk)*uy.y-dFdy(mk)*ux.y,dFdy(mk)*ux.x-dFdx(mk)*uy.x)/det:vec2(0.);mg=clamp(mg/vec2(mu,mv),-3.,3.);
  c*=k.alb/XM_MEAN[PLASTER].rgb;N=k.n;ro=k.rough;ao*=k.ao;
  c*=mix(vec3(.85,.86,.85),vec3(.98,1.02,1.06),smoothstep(.32,.66,a1*.6+a2*.4));                                                       // coats of different age
  float rn=vnoise(vec2(q.x*5.7,hy*.30+p1))*.55+vnoise(vec2(q.x*15.,hy*.7))*.30+vnoise(vec2(q.x*37.,hy*1.1))*.15*fd,tp=smoothstep(top-3.*(.25+a1),top+.1,hy);
  if(back){c*=mix(vec3(.90,.87,.80),vec3(1.),a1);c=mix(c,c*vec3(.72,.68,.58),(1.-smoothstep(.1,.7,hy))*.4);}else{
  c*=mix(vec3(1.),vec3(.52,.53,.51),smoothstep(.40,.82,rn+tp*.22)*tp*(.55+.35*wh));c*=mix(1.,.62,smoothstep(top-.30,top,hy)*.6);         // rain streaks below the coping
  float dm=1.-smoothstep(.10,.55+1.15*a1,hy+(a3-.5)*.35);c=mix(c,c*vec3(.60,.60,.52),dm*.8);c=mix(c,vec3(.20,.24,.14)*(.7+.6*k.h),(1.-smoothstep(.02,.18+.45*a2,hy+(a4-.5)*.12))*.75);ro=mix(ro,.7,dm*.4);
  c=mix(c,c*vec3(.70,.75,.64),smoothstep(.56,.80,a2*.6+a1*.45)*.55);
  float cr=abs(vnoise(q*1.25+vec2(a3,a2)*.55+9.)-.5),ck=(1.-smoothstep(.0,.006+px*.6,cr))*smoothstep(.50,.72,a3*.5+a1*.5)*fd;c*=1.-.32*ck;ao*=1.-.3*ck;
  float th=.69+.13*step(.42,wh)*(.6+.4*wh),br=smoothstep(th-.004,th+.004+px*.4,mk);
  if(br>0.){vec2 bu=vUV*vec2(okT?mu:1.,okT?mv:1.);XMat b=xmUVg(BRICK_GREY,bu*2.,ux*mu*2.,uy*mv*2.,Ng,T,B,d);float ed=1.-smoothstep(th,th+.05,mk);vec3 bc=mix(b.alb,vec3(.43,.38,.34)*b.alb/XM_MEAN[BRICK_GREY].rgb,.35)*1.65*(1.-.25*ed);c=mix(c,bc,br);N=normalize(mix(N,b.n,br));ro=mix(ro,b.rough,br);ao*=mix(1.,b.ao*(1.-.25*ed),br);}
  float lip=smoothstep(th-.030,th-.002,mk)*(1.-br)*fd;N=xmBump(N,-(T*mg.x+B*mg.y)*lip*.55);c=mix(c,vec3(.74,.70,.62),lip*.35);}c=min(c,vec3(.86));
 }else if(m==15){                                                                                 // ---- willow strands
  if(ign<1.-smoothstep(1.2,3.6,d))discard;float v=vUV.y,Lf=.085,sg=floor(v/Lf),q=fract(v/Lf),s=mod(sg,2.)*2.-1.,cx=.5+s*(.1+.26*q),lw=.125*pow(sin(pow(q,.8)*3.1416),.75)*(1.-.35*q),lf=max(step(abs(vUV.x-cx),lw),step(abs(vUV.x-.5),.035)),fw=fwidth(v/Lf);
  lf=mix(lf,step(ign,.78),smoothstep(.35,.8,fw));if(lf<.5)discard;c*=vec3(.80,.80,.62)*(.76+.30*hash12(vec2(sg,p1))+.1*smoothstep(1.,3.,v));ao=mix(ao,1.,.4);ro=.6;tr=c*vec3(1.05,1.15,.55);
 }else if(m==17){                                                                                 // ---- fired clay of ridges and copings; p1 1: tiles stood on edge
  c=xmTint(k,TILE_CLAY,c);N=k.n;ro=.85;ao*=k.ao;if(p1>.5&&okT){float f=fract(vUV.y/.034),j=1.-smoothstep(.0,.35,min(f,1.-f)),fd=1.-smoothstep(.006,.02,px);N=xmBump(N,B*(f-.5)*1.1*fd);ao*=1.-.6*j*fd;c*=1.-.15*(1.-fd)+.25*(hash12(vec2(floor(vUV.y/.034),sd))-.5)*fd;}
  c=mix(c,vec3(.48,.50,.44),smoothstep(.60,.80,vnoise(vW.xz*6.+vW.y*5.)*.6+n1*.4)*.5);c=mix(c,vec3(.19,.24,.11),smoothstep(.6,.85,n2*.6+n1*.4)*.6*sat(Ng.y+.4));
 }else if(m==18){c=mix(k.alb,xmTint(k,BRICK_GREY,c),.6);N=k.n;ro=k.rough;ao*=k.ao;c*=mix(1.,.72,smoothstep(.5,.9,n1));
 }else if(m==19){                                                                                 // ---- living rock with moss on its shoulders; p1 moss
  c=mix(xmTint(k,ROCK_KARST,c),k.alb,.5);float mo=smoothstep(.62,.95,Ng.y*.62+n2*.35+n1*.3+k.h*.15)*p1/255.;k=xmMix(k,k2nd,mo,4.);c=mix(c,k2nd.alb*vec3(.85,.95,.7),smoothstep(.3,.7,mo));N=k.n;ro=k.rough;ao*=k.ao;
  if(vW.y<.35&&vW.z<-200.){float wt=1.-smoothstep(.15,.32,vW.y);c*=mix(1.,.45,wt);ro=mix(ro,.2,wt);}
 }else if(m==20){                                                                                 // ---- plaited bamboo / straw; p1 0 basket, 1 straw, 2 black boat mat
  vec2 q=vUV*(okT?1.:0.)+(okT?vec2(0.):w2);
  if(p1>.5&&p1<1.5){c=mix(k.alb,xmTint(k,THATCH,c),.6);N=k.n;ro=.95;ao*=k.ao;}
  else{float s=p1>1.5?.038:.024;vec2 g=q/s,i=floor(g),f=g-i;float ov=mod(i.x+i.y,2.),fd=1.-smoothstep(.006,.016,px),a=ov>.5?f.x:f.y,b=ov>.5?f.y:f.x,h=sin(a*3.1416),j=smoothstep(.0,.14,min(b,1.-b));N=xmBump(N,((ov>.5?T:B)*(a-.5)*1.1+(ov>.5?B:T)*(b-.5)*.35)*fd);c*=mix(.86,(.62+.42*h)*j*(.85+.3*hash12(i)),fd)*(.85+.3*n2);ao*=mix(.9,.55+.45*h*j,fd);ro=p1>1.5?.6:.75;}
 }else if(m==22){k=xmFlat(GRASS_GROUND,N,vW.xz);c*=.82+.34*hash12(floor(vW.xz*17.));tr=c*vec3(1.1,1.2,.55);ro=.65;c*=k.alb/XM_MEAN[GRASS_GROUND].rgb;                          // leaves, petals, reeds
 }else if(m==23){                                                                                 // ---- glazed ware: thin glaze over the shoulder, bare foot
  float gz=smoothstep(.42,.60,n2*.4+sat(vUV.y*1.2)*.6);vec3 cl=xmTint(k,TILE_CLAY,mix(c,vec3(.42,.28,.19),.6));c=mix(cl,c*(.85+.35*n2),gz);N=normalize(mix(k.n,Ng,gz*.8));ro=mix(.85,.24,gz);ao*=mix(k.ao,1.,gz);
 }else if(m==24){c=xmTint(k,PAPER,c);N=k.n;ro=.9;tr=c*.5;
 }else if(m==26){c=mix(k.alb,xmTint(k,BAMBOO,c),.65);N=k.n;ro=k.rough;ao*=k.ao;
 }else if(m==27){c=mix(k.alb,xmTint(k,BARK_BROAD,c),.5);N=k.n;ro=k.rough;ao*=k.ao;c=mix(c,vec3(.20,.26,.12),smoothstep(.55,.85,n2*.6+n1*.4)*.5);
 }else if(m==29){                                                                                 // ---- 太極 of the sword arena: uv = metres from the centre, +v = head of the light half
  vec2 q=vUV;float r=length(q),R=5.75,h=R*.5,a=atan(q.x,q.y),lt,ds,bz=0.,js=1.;
  #define TJC(e) sat((e)/px+.5)
  float l1=length(q-vec2(0.,h)),l2=length(q+vec2(0.,h));                                                                   // two half circles make the curve
  lt=q.y>0.?max(TJC(h-l1),TJC(q.x)):min(TJC(l2-h),TJC(q.x));
  ds=min(q.x<0.&&q.y>0.?abs(l1-h):min(r,length(q-vec2(0.,R))),q.x>0.&&q.y<0.?abs(l2-h):min(r,length(q+vec2(0.,R))));
  float e1=l1-R*.125,e2=l2-R*.125;lt=mix(lt,0.,TJC(-e1));lt=mix(lt,1.,TJC(-e2));
  #define TJL(e,w) (sat(((w)-(e))/px+.5)*min(1.,2.*(w)/px))
  float ins=TJC(R-r);bz=max(TJL(ds,.022)*ins,max(TJL(abs(e1),.02),TJL(abs(e2),.02)));bz=max(bz,max(TJL(abs(r-R),.045),max(TJL(abs(r-7.05),.035),TJL(abs(r-7.78),.02))));
  // courses: rings of about 0.8 m, stones of about 1.1 m, staggered from ring to ring
  float w=r<R?R/7.:r<7.05?1.30:r<7.80?.75:.40,rb=r<R?0.:r<7.05?R:r<7.80?7.05:7.80,ri=floor((r-rb)/w),rm=rb+(ri+.5)*w,nn=max(6.,floor(6.2832*rm/(r<R?1.05:1.35)+.5)),af=(a/6.2832+.5)*nn+.5*mod(ri,2.),ai=mod(floor(af),nn),rf=(r-rb)-ri*w;
  float jd=min(min(rf,w-rf),min(fract(af),1.-fract(af))*6.2832*r/nn);vec2 id=vec2(hash12(vec2(ai,ri+rb*3.)),hash12(vec2(ri*7.+rb,ai+3.)));
  if(r<R*.125*0.+.42)jd=9.;js=1.-TJL(jd,.0045);
  // trigrams (先天八卦) laid in bronze: bit 0 = inner line
  if(r>R&&r<7.05){float s8=a/.785398+8.5,si=mod(floor(s8),8.),u=(fract(s8)-.5)*.785398*r,v=(r-R-.30)/.27,vi=floor(v),bits=si<.5?7.:si<1.5?3.:si<2.5?5.:si<3.5?1.:si<4.5?0.:si<5.5?4.:si<6.5?2.:6.;
   if(vi>=0.&&vi<3.){float yang=mod(floor(bits/exp2(vi)),2.),dv=abs(fract(v)-.5)*.27-.075,du=abs(u)-.62;if(yang<.5)du=max(du,.085-abs(u));bz=max(bz,TJC(-max(dv,du)));}}
  float wr=smoothstep(.30,.75,vnoise(vW.xz*.7+3.)*.6+n1*.45)*(1.-smoothstep(3.2,7.6,r)*.7),pol=1.-smoothstep(1.6,5.6,r+n2*1.2);                 // feet polish the middle
  int L=kL;
  vec3 cl=vec3(.50,.488,.452),cd=vec3(.108,.112,.116),co=r<7.05?vec3(.34,.345,.335):r<7.80?vec3(.27,.275,.27):vec3(.44,.44,.415);float tn=.86+.28*id.x;
  c=xmTint(k,L,r>R?co:mix(cd,cl,lt))*tn;if(r<R)c*=mix(1.,.93+.14*id.y,lt);c+=(1.-lt)*ins*.018*wr;c=mix(c,vec3(dot(c,vec3(.34))),.15);
  N=normalize(mix(k.n,Ng,.35+.45*pol*ins));ro=mix(k.rough,r>R?.72:.50,.6)-.20*pol*ins-.06*wr;ao*=k.ao;
  float bev=(1.-smoothstep(.0045,.016,jd))*(1.-smoothstep(.006,.02,px));c*=1.+.10*bev;c=mix(mix(vec3(.10,.095,.08),vec3(.13,.16,.07),smoothstep(5.,8.,r)*smoothstep(.35,.65,n2)),c,js);ao*=mix(.6,1.,js);ro=mix(.95,ro,js);
  c*=mix(1.,.80,smoothstep(.45,.85,n1)*.5)*(1.-.22*smoothstep(5.2,8.1,r)*n2);                                                // dust and weather towards the rim
  if(bz>.003){XMat g=k2nd;vec3 bc=mix(xmTint(g,METAL_BRONZE,vec3(.36,.27,.15)),vec3(.20,.25,.20),smoothstep(.5,.8,n2)*.35);c=mix(c,bc,bz);ro=mix(ro,mix(.42,.62,n2),bz);N=normalize(mix(N,g.n,bz*.5));me=xmMetal(METAL_BRONZE,g)*.75*bz;ao=mix(ao,1.,bz*.5);}
 }else if(m==28){c=xmTint(k,SOIL,c);N=k.n;ro=k.rough;ao*=k.ao;
 }else{c=xmTint(k,PLASTER,c)*(.94+.12*n2);N=normalize(mix(k.n,Ng,.5));ro=.85;ao*=k.ao;}
 // street dirt climbing the first hand of everything that stands on the ground
 if(vW.z<-205.&&m!=21&&m!=14&&m!=15&&m!=5&&vW.y>1.55&&Ng.y<.7){float g=(1.-smoothstep(.02,.30+.25*n1,vW.y-1.63))*.55;c=mix(c,vec3(.25,.23,.17),g);ro=mix(ro,.95,g);}
 float sh=treeSh(vW,Ng);if(m==5)sh=mix(sh,.8,.75);ao=sat(ao);
 vec3 r=light_(c,N,V,clamp(ro,.05,1.),me,ao,sh,tr);
 if(me>.02){
#ifndef LITE
  r=mix(r,xmLight(c,N,V,vW,clamp(ro,.05,1.),1.,ao,sh),me);
#endif
 }
 r+=glow*tkL.y;
 if(tkL.z>.5&&vW.z<-199.){float tn=tkL.x*(1.-smoothstep(.5,5.5,vW.y-1.6))*smoothstep(-199.,-203.,vW.z);r+=c*vec3(1.,.58,.28)*.26*tn*(.45+.55*ao)*(.7+.3*n1)*tkL.y;}   // lamp light lying in the streets
 o=vec4(fog(r,vW),1.);}`;

const SFS = `in vec2 vUV;flat in vec4 vM;out vec4 o;void main(){int m=int(vM.x+.5);if(m==13)discard;
 if(m==15){float v=vUV.y/.085,q=fract(v),s=mod(floor(v),2.)*2.-1.;if(abs(vUV.x-.5-s*(.1+.26*q))>.15*sin(q*3.1416)*(1.-.3*q)&&abs(vUV.x-.5)>.035)discard;}o=vec4(1.);}`;

let vao = null, pFull = null, pLite = null, pSh = null, bad = false;
const tier = () => { try { const t = qName === 'low' ? 0 : qName === 'med' ? 1 : 2; return AQ.on && AQ.lvl >= 3 ? 0 : t; } catch (e) { return 1; } }, lite = () => GQ.t('mat') < 1;      // which program: 物件材質 (04-gq.js); the distances stay with 畫質
const nearT = t => lite() ? 0 : t;      // the relief near the camera (streets stone by stone, …) is made for the full program: 物件材質 低 has the plain street, as 畫質 低
(XX.warm = XX.warm || []).push(low => GQ.bootLow('mat', low) ? [[VS, FS(true)]] : [[VS, FS(true)], [VS, FS(false), true]]);   // [boot] late: the light version stands in until the full one is ready
let ready = null;
function prog(lite) { if (lite) return pLite || (pLite = program(VS, FS(true), 'tkLite')); if (!pFull && !bad) { if (!(ready || (ready = progLate(VS, FS(false))))()) return prog(true); try { pFull = program(VS, FS(false), 'tkTown'); } catch (e) { bad = true; XX.logErr('townkit:shader', e); } } return pFull || prog(true); }
const _c = { id: null, t: [0, 0, 0, 0], v: [0, 0, 0, 0] }, hex = h => { const v = parseInt(String(h || '#888888').slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255, .85]; };
function cmf() { const q = XX.ch2Cmf, id = q && q.id && q.id !== 'sect_yunmeng' ? q.id : ''; if (_c.id !== id) { _c.id = id; _c.t = id ? hex(q.tile) : [0, 0, 0, 0]; _c.v = id ? hex(q.verm) : [0, 0, 0, 0]; } return _c; }
const nearR = () => XX.ultra() ? TK.cfg.near * 2.6 : TK.cfg.near;
// is a chunk in range (its own range only)
function inR(c, cam, t, k) { if (c.par) c = c.par; if (c.near) { t = nearT(t); if (t < 1) return false; return hyp(c.x - cam[0], c.z - cam[2]) - c.r <= (t < 2 ? TK.cfg.nearMed : nearR()) * k; } return hyp(c.x - cam[0], c.z - cam[2]) - c.r <= (c.farLow && t < 1 ? c.farLow : c.far) * k; }
function pick(c, cam, t, k) { return !c.hidden && inR(c, cam, t, k) && !(c.farOf && c.farOf.ready && inR(c.farOf, cam, t, A.cfg.drawDist)) && !(c.near && !c.ready); }
const M4 = [0, 0, 0, 0];
// neighbours in the index buffer go out as one call
let rA = 0, rN = 0, rP = null; const put = () => { if (rN) { gl.drawElements(gl.TRIANGLES, rN, gl.UNSIGNED_INT, rA * 4); rN = 0; TK.stats.calls++; } }, add = (g, own) => { if (rN && (g.i0 === rA + rN || own && own === rP && g.i0 > rA)) rN = g.i0 + g.n - rA; else { put(); rA = g.i0; rN = g.n; } rP = own; };   // own: hidden bins between two visible ones of the same owner go along
const lod = (c, cam, low) => c.lo && (low || hyp(c.x - cam[0], c.z - cam[2]) > (XX.ultra() ? 130 : 45)) ? c.lo : c;
function place(p, c) { const u = p.u('tkMo'); if (!c.xf) { gl.uniform1f(u, 0); return true; } const q = c.xf(M4); gl.uniform1f(u, 1); gl.uniform4f(p.u('tkM'), q[0], q[1], q[2], q[3]); return true; }
const follow = () => { for (const c of TK.chunks) if (c.xf) { const q = c.xf(M4); c.x = q[0]; c.z = q[2]; } };
const LAY = [[3, 5126, false, 0], [2, 5126, false, 12], [4, 5120, true, 20], [4, 5121, true, 24], [4, 5121, true, 28], [2, 5123, false, 32]];
function upload(o, f, nv, ix) {   // -> o.vao, o.vb, o.ib
  o.vao = gl.createVertexArray(); gl.bindVertexArray(o.vao); o.vb = gl.createBuffer(); o.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o.vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(f.buffer, 0, nv * TK.VSZ), gl.STATIC_DRAW);
  LAY.forEach((a, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[0], a[1], a[2], TK.VSZ, a[3]); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null);
}
let tl = 0;
function stream(cam, t, k) {   // relief bins come and go with the camera; a quarter of the frame time at most
  const n0 = performance.now(), dt = n0 - tl; tl = n0; t = nearT(t); if (t < 1) return; const R = (t < 2 ? TK.cfg.nearMed : nearR()) * k, end = n0 + Math.min(Math.max(dt * .25, 5), 500);
  for (let g = 0; g < 40; g++) { const left = end - performance.now(); if (left <= 0) break; const c = TK._step(cam[0], cam[2], R + 8, left); if (!c) break; const b = TK._buf(); upload(c, b.F, b.nv, b.IX.subarray(0, b.ni)); c.ready = true; TK.stats.near = (TK.stats.near || 0) + c.n / 3; }
  for (const c of TK.chunks) if (c.near && c.ready && hyp(c.x - cam[0], c.z - cam[2]) - c.r > R + 70) { gl.deleteVertexArray(c.vao); gl.deleteBuffer(c.vb); gl.deleteBuffer(c.ib); c.ready = false; TK.stats.near -= c.n / 3; }
}
function draw(refl) {
  if (!TK.ready || !TK.cfg.enabled || !A.cfg.enabled) return; const cam = S.cam.pos, t = refl ? 0 : tier(), k = A.cfg.drawDist * (refl ? .5 : 1); let p = null, n = 0, tr = 0, moved = false, va = vao; if (!refl) { TK.stats.calls = 0; follow(); try { stream(cam, t, k); } catch (e) { XX.logErr('townkit:near', e); } }
  for (const c of TK.chunks) {
    if (refl && !c.refl || !pick(c, cam, t, k) || !XX.sphereVisible(c.x, c.y, c.z, c.r)) continue;
    if (!p) {
      p = prog(refl || lite()); gl.useProgram(p); setCommon(p); gl.uniform4f(p.u('tkL'), A.lamp(), A.cfg.lampGain, XX.game && XX.world.town ? 1 : 0, 0); const q = cmf(); gl.uniform4f(p.u('tkCT'), ...q.t); gl.uniform4f(p.u('tkCV'), ...q.v);
      let on = 0, a = 0, b = 0, e = 0; try { const W = XX.world.town, P = S.player; if (!refl && XX.game && W && P && A.cfg.seeThrough !== false && W.isTown(P.x, P.z)) { on = .95; a = P.x; b = P.y + 1.15; e = P.z; } } catch (err) { on = 0; } gl.uniform4f(p.u('tkP'), a, b, e, on);
      XX.bindTex(TK.tex(), 7); gl.uniform1i(p.u('tkTex'), 7); gl.bindVertexArray(vao); gl.uniform1f(p.u('tkMo'), 0);
    }
    if (c.xf || moved) { put(); moved = !!c.xf; place(p, c); } if ((c.vao || vao) !== va) { put(); gl.bindVertexArray(va = c.vao || vao); } const g = lod(c, cam, t < 1); add(g, nearT(t) < 1 && !c.near && !c.xf && c.par); n++; tr += g.n / 3;
  }
  put();
  if (!refl) { TK.stats.drawn = n; TK.stats.drawnTris = tr; }
}
function shadow(s) {
  if (!TK.ready || !TK.cfg.enabled) return; if (!pSh) pSh = program(VS, SFS, 'tkShadow'); const cam = S.cam.pos, t = tier(), k = A.cfg.drawDist, mr = s.i === 2 ? 2.5 : s.low ? 2 : 0; let on = false, moved = false;
  for (const c of TK.chunks) {   // the plain stand-ins cast the shadows: the near relief lies within a hand of them
    const v = c.par || c; if (v.hidden || c.noShadow || v.r < mr || !s.vis(c.x, c.y, c.z, c.r) || !inR(c, cam, t, k) || (c.farOf && !c.farOf.near && inR(c.farOf, cam, t, k))) continue;
    if (!on) { on = true; gl.useProgram(pSh); setCommon(pSh); gl.bindVertexArray(vao); gl.uniform1f(pSh.u('tkMo'), 0); }
    if (c.xf || moved) { put(); moved = !!c.xf; place(pSh, c); } add(lod(c, cam, true), !c.xf && c.par);
  }
  put();
}
XX.onReady(function townKitInit() {
  const t0 = performance.now(); try { TK.kit.flush(); } catch (e) { XX.logErr('townkit:flush', e); }
  const { F, B8, I8, IX, SI, nv, ni, ns } = TK._buf(), Z = TK.VSZ; if (!ni) return;
  try {
    const o = {}; upload(o, F, nv, IX.subarray(0, ni)); vao = o.vao; TK.atlas(); prog(lite());
  } catch (e) { XX.logErr('townkit:gl', e); return; }
  if (XX.solid) try { const N = [0, 0, 0]; XX.solid.addMesh({ label: 'town', two: true, F, fs: Z / 4, IX: SI, ni: ns, soft: v => TK.SOFT[B8[v * Z + 28]], nrm: v => { const b = v * Z + 20; N[0] = I8[b]; N[1] = I8[b + 1]; N[2] = I8[b + 2]; return N; } }); } catch (e) { XX.logErr('townkit:solid', e); }
  TK._free(); Object.assign(TK.stats, { tris: ni / 3, verts: nv, solid: ns / 3, chunks: TK.chunks.length });
  const occ = refl => { if (refl || !A.cfg.occFirst) return; TK.occ = true; draw(false); }, main = refl => { if (refl) return draw(true); if (!TK.occ) draw(false); TK.occ = false; }; occ.label = main.label = 'townkit:draw'; shadow.label = 'townkit:shadow';
  XX.drawOcc.push(occ); XX.draw.push(main); if (XX.drawShadow) XX.drawShadow.push(shadow); TK.ready = true; TK.stats.buildMs = Math.round(performance.now() - t0);
}, 'townkit:init');
