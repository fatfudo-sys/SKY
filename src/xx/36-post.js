// 36-post.js — 雲夢仙途 image pipeline: ambient occlusion + bounce, contact shadows, light shafts, bloom, eye adaptation, depth of field,
// anti-aliasing / sharpening, filmic tone curve and grade. Knobs live in XX.atmo.cfg (35-atmo.js); public additions: XX.atmo.post.
// Contract: docs/modules/post.md. Scene encoding = display gamma (≈2.2), HDR; light is added in linear, the canvas gets sRGB.
const XX = window.XX;
if (!XX || !XX.atmo) return;
const A = XX.atmo, cfg = A.cfg;
const wx = A.wx || { cover: 0, haze: 0 };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ================================================================== GLSL
const VS = `layout(location=0) in vec2 aP;out vec2 vNdc;void main(){vNdc=aP;gl_Position=vec4(aP,1.,1.);}`;
const LIB = `
const vec3 LUM=vec3(.2126,.7152,.0722);
vec3 pSan(vec3 c){if(any(isnan(c))||any(isinf(c)))return vec3(0.);return clamp(c,vec3(0.),vec3(32.));}   // RGBA16F keeps NaN/Inf: one bad fragment must not spread
vec3 pLin(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
float pZ(float d){return .08/(1.-d*(1.-.08/5000.));}                       // depth buffer -> view depth (engine near/far)
float pZe(float z){return clamp(log2(z/.08)/15.94,0.,1.);}                 // log depth code: constant relative precision
float pZd(float e){return .08*exp2(e*15.94);}
vec2 pPk(float x){float v=floor(clamp(x,0.,1.)*65535.+.5);float h=floor(v/256.);return vec2(h,v-h*256.)/255.;}
float pUp(vec2 v){v=floor(v*255.+.5);return (v.x*256.+v.y)/65535.;}
`;
// ---- (a)+(b) half-resolution GTAO, one-bounce colour, screen-space contact shadows ----------------------------------------------
// out0: r = darkening of the ambient part, g = lost direct light, ba = log depth.  out1 (high+): mean colour of the occluders.
const P_AO = `in vec2 vNdc;layout(location=0) out vec4 o;layout(location=1) out vec4 oB;
uniform highp sampler2D xD;uniform sampler2D xC;
uniform vec4 xR,xU,xF;      // view basis; xR.w / xU.w = tan(half fov) x / y
uniform vec4 xA;            // radius (m), strength, largest radius (px), focal length (px)
uniform vec4 xN;            // slices, steps, contact steps, bounce on
${LIB}
ivec2 SZ;
float zAt(ivec2 p){return pZ(texelFetch(xD,clamp(p,ivec2(0),SZ-1),0).r);}
vec3 vp(vec2 px,float z){return vec3((px/vec2(SZ)*2.-1.)*vec2(xR.w,xU.w)*z,z);}
float acosF(float x){x=clamp(x,-1.,1.);float a=abs(x);float r=(-.156583*a+1.570796)*sqrt(1.-a);return x>=0.?r:3.141593-r;}
void main(){
 SZ=textureSize(xD,0);ivec2 ip=ivec2(gl_FragCoord.xy),p=ip*2;
 float dRaw=texelFetch(xD,min(p,SZ-1),0).r;float z=pZ(dRaw);
 o=vec4(0.,0.,pPk(pZe(z)));oB=vec4(0.);
 if(dRaw>=.999999||z>420.)return;
 vec2 pc=vec2(p)+.5;vec3 P=vp(pc,z);
 float zl=zAt(p+ivec2(-1,0)),zr=zAt(p+ivec2(1,0)),zb=zAt(p+ivec2(0,-1)),zt=zAt(p+ivec2(0,1));
 vec3 dx=abs(zl-z)<abs(zr-z)?P-vp(pc+vec2(-1,0),zl):vp(pc+vec2(1,0),zr)-P;
 vec3 dy=abs(zb-z)<abs(zt-z)?P-vp(pc+vec2(0,-1),zb):vp(pc+vec2(0,1),zt)-P;
 vec3 N=normalize(cross(dx,dy));if(dot(N,P)>0.)N=-N;
 vec3 V=normalize(-P);
 // Grass and leaves: the depth has no surface there. Two sided second differences that fail on BOTH axes mark it; the
 // normal then leans to the sky and the viewer, so a meadow reads as one soft volume instead of black noise.
 float px=z/xA.w;vec2 cv=abs(vec2(1./zl+1./zr,1./zb+1./zt)*z-2.)*z/px;
 float veg=smoothstep(2.,9.,min(cv.x,cv.y));
 vec3 upV=vec3(xR.y,xU.y,xF.y);
 N=normalize(mix(N,normalize(upV*.9+V*.6),veg*.85));
 vec3 Pw=uCam+xR.xyz*P.x+xU.xyz*P.y+xF.xyz*P.z,Nw=xR.xyz*N.x+xU.xyz*N.y+xF.xyz*N.z;
 float T=dot(fog(vec3(1.),Pw)-fog(vec3(0.),Pw),LUM);
 T=T*T*(1.-smoothstep(240.,400.,z));
 if(T<.02)return;
 // direct light share of this pixel: ambient occlusion must not dirty sunlit surfaces
 float ndl=dot(Nw,uL),lit=ndl>0.?treeSh1(Pw,Nw):0.;
 float A=dot(uAmb,LUM)*(.7+.3*Nw.y),D=dot(uSunC,LUM)*smoothstep(0.,.35,ndl)*(.35+.65*ndl)*lit;
 float f=D/max(A+D,1e-3);
 // horizon-based AO (GTAO), quadratic step spacing: the same loop resolves 5 cm creases and 2 m corners
 float rad=xA.x,rpx=min(rad*xA.w/z,xA.z);
 float ao=1.;vec3 bc=vec3(0.);float bw=0.;
 if(rpx>1.6){
  ivec2 q=ip&3;float nS=float((((q.x+q.y)&3)<<2)+q.x)/16.,nT=(float((q.y-q.x)&3)+.5)/4.;
  int S=int(xN.x),K=int(xN.y);float vis=0.;
  for(int s=0;s<3;s++){
   if(s>=S)break;
   float ph=(float(s)+nS)*3.141593/float(S);vec2 d=vec2(cos(ph),sin(ph));
   vec3 dv=vec3(d,0.),ot=dv-V*dot(dv,V),ax=normalize(cross(ot,V)),pN=N-ax*dot(N,ax);
   float ln=max(length(pN),1e-4),cn=clamp(dot(pN,V)/ln,0.,1.),n=sign(dot(ot,pN))*acosF(cn);
   float lo0=cos(n+1.570796),lo1=cos(n-1.570796),h0=lo0,h1=lo1;
   for(int k=0;k<6;k++){
    if(k>=K)break;
    float t=(float(k)+nT)/float(K);vec2 of=d*(1.4+t*t*(rpx-1.4));ivec2 io=ivec2(round(of));
    for(int j=0;j<2;j++){
     ivec2 sp=j==0?p+io:p-io;
     if(any(lessThan(sp,ivec2(0)))||any(greaterThanEqual(sp,SZ)))continue;
     float zs=zAt(sp);vec3 dl=vp(vec2(sp)+.5,zs)-P;float dd=length(dl);
     // the depth buffer has no thickness: things well in front of the pixel (hero, branches) stop occluding early
     float w=1.-smoothstep(.35,1.,length(vec3(dl.xy,dl.z*(dl.z<0.?1.7:1.)))/rad);
     float sc=dot(dl,V)/max(dd,1e-4);
     float h=j==0?h0:h1,hc=mix(j==0?lo0:lo1,sc,w);
     if(hc>h){if(xN.w>.5){float g=(hc-h)*max(dot(N,dl)/max(dd,1e-4),0.);bc+=min(texelFetch(xC,sp,0).rgb,vec3(1.2))*g;bw+=g;}
      if(j==0)h0=hc;else h1=hc;}
    }
   }
   float a0=-acosF(h1),a1=acosF(h0);
   a0=n+clamp(a0-n,-1.570796,1.570796);a1=n+clamp(a1-n,-1.570796,1.570796);
   float sn=sin(n);
   vis+=ln*((cn+2.*a0*sn-cos(2.*a0-n))+(cn+2.*a1*sn-cos(2.*a1-n)))*.25;
  }
  ao=clamp(vis/float(S),0.,1.);
  ao=mix(ao,1.,veg*.62);
  ao=mix(1.,ao,smoothstep(1.6,5.,rpx));
 }
 float dark=clamp((1.-pow(ao,1.6))*xA.y,0.,.92)*mix(1.,.45,f)*T;
 // contact shadows: a short march to the light for what the shadow maps are too coarse for (feet, pebbles, eaves, grass roots)
 float cs=0.;
 if(xN.z>.5&&f>.03&&z<70.){
  vec3 Lv=vec3(dot(uL,xR.xyz),dot(uL,xU.xyz),dot(uL,xF.xyz));
  float len=min(.10+z*.035,.65);float bias=px*2.2+.004*z*.5;
  float jt=(float(((ip.x&3)*5+(ip.y&3)*7)&15)+.5)/16.;vec3 Q=P+N*bias*1.5;
  for(int k=0;k<14;k++){
   if(k>=int(xN.z))break;
   float t=(float(k)+jt)/xN.z;t=t*(.35+.65*t);vec3 X=Q+Lv*(t*len+px);
   if(X.z<.1)break;
   vec2 u=(X.xy/(X.z*vec2(xR.w,xU.w))*.5+.5)*vec2(SZ);ivec2 sp=ivec2(floor(u));
   if(any(lessThan(sp,ivec2(0)))||any(greaterThanEqual(sp,SZ)))break;
   float dz=X.z-zAt(sp),th=.05+len*.45;
   if(dz>bias&&dz<th){cs=max(cs,(1.-t*t)*(1.-smoothstep(th*.6,th,dz)));}
  }
  cs*=f*T*(1.-smoothstep(45.,70.,z))*mix(1.,.55,veg);
 }
 o.xy=vec2(dark,cs*.86);if(bw>0.)oB=vec4(bc/bw,1.);
}`;
// 4x4 box over the 4x4 noise pattern, weighted by the distance from the pixel's own plane (planes are straight lines in 1/z)
const P_AOB = `in vec2 vNdc;layout(location=0) out vec4 o;layout(location=1) out vec4 oB;uniform sampler2D xT;uniform sampler2D xT2;uniform vec4 xP; // first offset, bounce on
${LIB}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),mx=textureSize(xT,0)-1;
 vec4 c=texelFetch(xT,p,0);float i0=1./pZd(pUp(c.ba));
 float l=1./pZd(pUp(texelFetch(xT,max(p-ivec2(1,0),ivec2(0)),0).ba))-i0,r=1./pZd(pUp(texelFetch(xT,min(p+ivec2(1,0),mx),0).ba))-i0;
 float b=1./pZd(pUp(texelFetch(xT,max(p-ivec2(0,1),ivec2(0)),0).ba))-i0,t=1./pZd(pUp(texelFetch(xT,min(p+ivec2(0,1),mx),0).ba))-i0;
 vec2 g=vec2(abs(l)<abs(r)?-l:r,abs(b)<abs(t)?-b:t);
 vec2 s=vec2(0.);vec4 sb=vec4(0.);float w=0.;int o0=int(xP.x);
 for(int j=0;j<4;j++)for(int i=0;i<4;i++){ivec2 d=ivec2(i,j)+o0,q=clamp(p+d,ivec2(0),mx);vec4 v=texelFetch(xT,q,0);
  float e=abs(1./pZd(pUp(v.ba))-i0-dot(g,vec2(d)))/i0;float k=max(1.-e*28.,0.)+1e-4;s+=v.xy*k;w+=k;
  if(xP.y>.5){vec4 bb=texelFetch(xT2,q,0);sb+=vec4(bb.rgb*bb.a,bb.a)*k*(v.x+.02);}}
 o=vec4(s/w,c.ba);oB=sb.a>1e-4?vec4(sb.rgb/sb.a,1.):vec4(0.);}`;
// ---- (f) sun shafts, quarter resolution: march through the shadow map + radial sky visibility for the far mountains -----------------
const P_SHAFT = `in vec2 vNdc;out vec4 o;uniform highp sampler2D xD;uniform vec4 xR,xU,xF;uniform vec4 xS;uniform vec4 xQ;uniform vec3 xSun; // xS: sun uv, aspect, radial strength  xQ: march strength, steps, length, density base height
${LIB}
void main(){vec2 uv=vNdc*.5+.5;float d=textureLod(xD,uv,0.).r,z=pZ(d);
 vec3 r=xF.xyz+xR.xyz*vNdc.x*xR.w+xU.xyz*vNdc.y*xU.w;float rl=length(r);vec3 dir=r/rl;
 ivec2 q=ivec2(gl_FragCoord.xy)&3;float j=(float(((q.x*5+q.y*7)&15))+.5)/16.;
 vec3 c=vec3(0.);
 if(xQ.x>0.){
  float L=min(z*rl,xQ.z);int n=int(xQ.y);float a=0.,wt=0.,mu=dot(dir,uL);
  for(int i=0;i<24;i++){if(i>=n)break;float t=(float(i)+j)/float(n);float s=L*t*(.45+.55*t);
   vec3 P=uCam+dir*s;float w=(.45+1.1*t)*exp(-s*.012)*exp(-max(P.y-xQ.w,0.)*.035);a+=treeSh1(P,uL)*w;wt+=w;}
  // fully lit air is what the fog already shows: only the difference between lit and shadowed air should read, not a veil
  a*=(1.-.6*a/max(wt,1e-3))*L/float(n);
  float g=.62,hg=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
  c+=uSunC*a*(hg*.9+.22)*xQ.x;
 }
 if(xS.w>0.){
  vec2 dv=xS.xy-uv;float acc=0.,ws=0.;
  for(int i=0;i<16;i++){float f=(float(i)+j)/16.;vec2 k=uv+dv*f*.94;float w=1.-f*.5;
   float inb=step(0.,k.x)*step(k.x,1.)*step(0.,k.y)*step(k.y,1.);
   acc+=step(.99999,textureLod(xD,clamp(k,vec2(.001),vec2(.999)),0.).r)*w*mix(.55,1.,inb);ws+=w;}
  acc/=ws;float rr=length(dv*vec2(xS.z,1.));
  c+=xSun*acc*acc*(exp(-rr*2.6)*.30+exp(-rr*9.)*.22)*xS.w*mix(.3,1.,smoothstep(30.,260.,z));
 }
 o=vec4(min(c,vec3(8.)),pZe(z));}`;
const P_SHB = `in vec2 vNdc;out vec4 o;uniform sampler2D xT;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),mx=textureSize(xT,0)-1;vec4 c=texelFetch(xT,p,0);vec3 s=vec3(0.);float w=0.;
 for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){vec4 v=texelFetch(xT,clamp(p+ivec2(i,j),ivec2(0),mx),0);float k=max(1.-abs(v.a-c.a)*40.,0.)+1e-4;s+=v.rgb*k;w+=k;}
 o=vec4(s/w,c.a);}`;
// ---- (e) bloom pyramid (13-tap down, tent up, normalised blends) with the scene's log luminance in alpha ------------------------------
const P_PRE = `in vec2 vNdc;flat in float vEx;out vec4 o;uniform sampler2D xT;uniform vec4 xP; // texel, threshold (linear), 13 taps
${LIB}
vec4 bx(vec2 u){vec3 c=pLin(pSan(texture(xT,u).rgb));float l=dot(c,LUM);vec3 e=c*vEx;float m=max(e.r,max(e.g,e.b));
 float k=clamp(m-xP.z*.72,0.,xP.z*.56);k=k*k/(xP.z*1.12+1e-4);                 // soft knee
 return vec4(min(e*max(k,m-xP.z)/max(m,1e-4),vec3(24.)),clamp((log2(l+1e-4)+14.)/18.,0.,1.));}
vec4 kr(vec4 a){a.rgb/=1.+dot(a.rgb,LUM)*.35;return a;}                         // Karis: a lone hot pixel must not flicker
void main(){vec2 u=vNdc*.5+.5,d=xP.xy;vec4 c;
 if(xP.w>.5){
  vec4 m=bx(u),a=bx(u+d*vec2(-1,-1)),b=bx(u+d*vec2(1,-1)),e=bx(u+d*vec2(-1,1)),f=bx(u+d*vec2(1,1));
  vec4 n=bx(u+d*vec2(0,-2)),s=bx(u+d*vec2(0,2)),w=bx(u+d*vec2(-2,0)),r=bx(u+d*vec2(2,0));
  vec4 q0=bx(u+d*vec2(-2,-2)),q1=bx(u+d*vec2(2,-2)),q2=bx(u+d*vec2(-2,2)),q3=bx(u+d*vec2(2,2));
  c=kr((a+b+e+f)*.25)*.5+(kr((q0+n+w+m)*.25)+kr((n+q1+m+r)*.25)+kr((w+m+q2+s)*.25)+kr((m+r+s+q3)*.25))*.125;
 }else c=(bx(u+d*vec2(-1,-1))+bx(u+d*vec2(1,-1))+bx(u+d*vec2(-1,1))+bx(u+d*vec2(1,1)))*.25;
#ifdef LDR
 c.rgb=sqrt(c.rgb*.25);
#endif
 o=c;}`;
const P_DN = `in vec2 vNdc;out vec4 o;uniform sampler2D xT;uniform vec4 xP;
void main(){vec2 u=vNdc*.5+.5,d=xP.xy;
 vec4 c=texture(xT,u)*.125+(texture(xT,u+d*vec2(-1,-1))+texture(xT,u+d*vec2(1,-1))+texture(xT,u+d*vec2(-1,1))+texture(xT,u+d*vec2(1,1)))*.125
  +(texture(xT,u+d*vec2(-2,0))+texture(xT,u+d*vec2(2,0))+texture(xT,u+d*vec2(0,-2))+texture(xT,u+d*vec2(0,2)))*.0625
  +(texture(xT,u+d*vec2(-2,-2))+texture(xT,u+d*vec2(2,-2))+texture(xT,u+d*vec2(-2,2))+texture(xT,u+d*vec2(2,2)))*.03125;o=c;}`;
const P_UP = `in vec2 vNdc;out vec4 o;uniform sampler2D xT;uniform vec4 xP; // texel, -, blend
void main(){vec2 u=vNdc*.5+.5,d=xP.xy;
 vec3 c=texture(xT,u).rgb*.25+(texture(xT,u+vec2(d.x,0.)).rgb+texture(xT,u-vec2(d.x,0.)).rgb+texture(xT,u+vec2(0.,d.y)).rgb+texture(xT,u-vec2(0.,d.y)).rgb)*.125
  +(texture(xT,u+d).rgb+texture(xT,u-d).rgb+texture(xT,u+vec2(d.x,-d.y)).rgb+texture(xT,u+vec2(-d.x,d.y)).rgb)*.0625;o=vec4(c,xP.w);}`;
// ---- (d) eye adaptation: 1x1 target, exposure in stops, 16 bit in RG8 (renderable everywhere, never read back) ------------------------
const EXD = `uniform sampler2D xE;float pEv(){vec2 v=floor(texelFetch(xE,ivec2(0),0).rg*255.+.5);return (v.x*256.+v.y)/65535.*8.-4.;}`;
const P_EXP = `in vec2 vNdc;out vec4 o;uniform sampler2D xT;uniform vec4 xP;uniform vec4 xQ; // xP: blend up, blend down, snap, amount  xQ: key (log2), min, max, -
${LIB}${EXD}
void main(){float s=0.,w=0.;
 for(int j=0;j<6;j++)for(int i=0;i<8;i++){vec2 u=(vec2(i,j)+.5)/vec2(8.,6.);vec2 q=u*2.-1.;q.y+=.15;float k=1.25-min(dot(q,q),1.)*.85;
  float e=texture(xT,u).a*18.-14.;s+=clamp(e,xQ.x-5.,xQ.x+3.)*k;w+=k;}
 float t=clamp((xQ.x-s/w)*xP.w,xQ.y,xQ.z),p=pEv();
 t=xP.z>.5?t:p+(t-p)*(t>p?xP.x:xP.y);
 float v=floor(clamp((t+4.)/8.,0.,1.)*65535.+.5),h=floor(v/256.);o=vec4(h/255.,(v-h*256.)/255.,0.,1.);}`;
const VSE = `layout(location=0) in vec2 aP;out vec2 vNdc;flat out float vEx;${EXD}uniform float xEb;
void main(){vNdc=aP;vEx=xEb*exp2(pEv());gl_Position=vec4(aP,1.,1.);}`;
// ---- (g) depth of field: half-resolution gather, only drawn while a lens is asked for -------------------------------------------------
const P_DOF = `in vec2 vNdc;out vec4 o;uniform sampler2D xT;uniform highp sampler2D xD;uniform vec4 xP; // focus, max radius (px, full res), aperture, taps
${LIB}
float coc(float z){float a=z-xP.x;float k=a>0.?smoothstep(.10,1.5,a/xP.x):smoothstep(.22,.75,-a/xP.x)*.8;return k*xP.y*xP.z;}
void main(){vec2 uv=vNdc*.5+.5,ts=1./vec2(textureSize(xT,0));float z=pZ(textureLod(xD,uv,0.).r),r0=coc(z);
 vec3 s=pLin(pSan(textureLod(xT,uv,0.).rgb));float w=1.,cov=r0,j=6.283*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));int n=int(xP.w);
 vec2 d=vec2(cos(j),sin(j));
 for(int i=0;i<36;i++){if(i>=n)break;float rr=sqrt((float(i)+.5)/float(n))*xP.y*xP.z;d=mat2(-.737369,.675490,-.675490,-.737369)*d;
  vec2 q=uv+d*rr*ts;float zs=pZ(textureLod(xD,q,0.).r),rs=coc(zs);
  if(zs>z+z*.03)rs=min(rs,r0*1.15);                                         // the blurred background never bleeds over a sharp subject
  float k=smoothstep(rr-1.5,rr+.5,rs);vec3 c=pLin(pSan(textureLod(xT,q,0.).rgb));
  k*=1.+1.5*smoothstep(.8,2.5,dot(c,LUM));s+=c*k;w+=k;cov+=rs*step(rr,rs)/float(n)*2.;}
 o=vec4(s/w,smoothstep(.7,2.4,max(r0,cov*.5)));}`;
// ---- (c)+(d) the one full-resolution pass: AA + sharpen → DoF → AO/bounce → shafts → bloom → exposure → tone curve → grade -----------
const P_GRADE = `in vec2 vNdc;flat in float vEx;out vec4 o;
uniform sampler2D xT;uniform sampler2D xBl;uniform sampler2D xAO;uniform sampler2D xBn;uniform sampler2D xSh;uniform sampler2D xDf;uniform highp sampler2D xD;uniform sampler2D xOp;
uniform vec4 xOn;     // AO, bounce, shafts, dof
uniform vec4 xG;      // grade, saturation, bloom, vignette
uniform vec4 xH;      // night, golden hour, aspect, film
uniform vec4 xI;      // AA, sharpen, frame seed, water/fx test available
uniform vec4 xWave[4];uniform vec4 xFlash;uniform vec4 xMood;uniform float xLn;   // xLn: 1 / lens magnification (a long lens far away shows what a wide one shows close by)
${LIB}
vec3 cmp(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 cmpI(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.03);}
vec3 S(vec2 u){return cmp(pSan(textureLod(xT,u,0.).rgb));}
float Y(vec3 c){return dot(c,vec3(.299,.587,.114));}
// range-compressed neighbourhood: FXAA along strong edges (alpha-tested leaves, thin highlights), RCAS elsewhere
vec3 aaTap(vec2 u){
 vec2 t=1./vec2(textureSize(xT,0));vec3 c=S(u);
#ifdef LITE
 return cmpI(c);
#else
 if(xI.x<.01&&xI.y<.01)return cmpI(c);
 vec3 n=S(u+vec2(0.,t.y)),s=S(u-vec2(0.,t.y)),e=S(u+vec2(t.x,0.)),w=S(u-vec2(t.x,0.));
 float lc=Y(c),ln=Y(n),ls=Y(s),le=Y(e),lw=Y(w),mx=max(max(ln,ls),max(le,lw)),mn=min(min(ln,ls),min(le,lw));
 // lone sparkles (sub-pixel specular) are pulled to their neighbourhood; stars have no depth and are left alone
 float zd=textureLod(xD,u,0.).r;bool sky=zd>=.99999;
 float fl=mx*1.18+.03;
 if(lc>fl&&sky)sky=max(textureLod(xD,u+vec2(t.x,0.),0.).r,textureLod(xD,u-vec2(t.x,0.),0.).r)>=.99999||max(textureLod(xD,u+vec2(0.,t.y),0.).r,textureLod(xD,u-vec2(0.,t.y),0.).r)>=.99999;   // one-pixel holes in far foliage
 if(lc>fl&&!sky){c*=mix(1.,fl/lc,.8*xI.x);lc=Y(c);}
 float hi=max(mx,lc),lo=min(mn,lc),rg=hi-lo;
 if(sky)return cmpI(mix(c,(n+s+e+w)*.17+c*.32,xI.x*(1.-smoothstep(.04,.10,rg))));                    // ray-marched clouds are dithered: smooth, never sharpen
 float ed=smoothstep(.10,.30,rg/max(hi,.08))*step(.022,rg)*xI.x;
 // sub-pixel content cannot hold still: an extremum on both axes (speckle in leaves, joints) and anything contrasty far away get a wider pixel filter
 float far=smoothstep(12.,70.,.08*xLn/max(1.-zd,1e-6)),kh=2.*lc-le-lw,kv=2.*lc-ln-ls;
 float sp=kh*kv>0.?min(abs(kh),abs(kv))/max(2.*rg,.02):0.,ct=smoothstep(.03,.16,rg);
 float sf=min(xI.x*ct*max(smoothstep(.08,.38,sp),far),.95),sw=xI.y*(1.-.85*far)*(1.-ct)*(1.-sf);           // …and only near, low-contrast texture is sharpened
 vec3 r=c;
 if(sw>.01){                                                               // RCAS, limited so it can neither clip nor ring
  vec3 m4=min(min(n,s),min(e,w)),x4=max(max(n,s),max(e,w));
  vec3 lm=max(-min(m4,c)/(4.*max(x4,vec3(1e-4))),(1.-max(x4,c))/min(4.*m4-4.,vec3(-1e-4)));
  float lb=max(-.1875,min(max(lm.r,max(lm.g,lm.b)),0.))*sw;
  r=(lb*(n+s+e+w)+c)/(4.*lb+1.);
 }
 if(sf>.01){vec2 k=t*.5;r=mix(r,.25*(S(u+k)+S(u-k)+S(u+vec2(k.x,-k.y))+S(u+vec2(-k.x,k.y))),sf);}       // 3×3 tent
 if(ed>.01){
  vec2 g=vec2(-(ln-ls),le-lw);ed*=smoothstep(.35,.85,max(abs(g.x),abs(g.y))/rg);                     // a one-pixel line (lattice, tile joint) is detail, not an edge
  float k=1./(min(abs(g.x),abs(g.y))+max((ln+ls+le+lw)*.03,1./160.));g=clamp(g*k,vec2(-6.),vec2(6.))*t;
  vec3 a=.5*(S(u-g*.1667)+S(u+g*.1667)),b=a*.5+.25*(S(u-g*.5)+S(u+g*.5));float lb=Y(b);
  vec3 f=lb<lo||lb>hi?a:b;r=mix(r,f,ed*.8*(1.-.5*sf));
 }
 return cmpI(max(r,vec3(0.)));
#endif
}
#ifndef LITE
vec4 jb(sampler2D T,vec2 px,float scl,float z,bool pk,out vec4 w){            // four low-res texels, weighted by position and by depth agreement
 ivec2 mx=textureSize(T,0)-1;vec2 h=px/scl-.5;if(pk)h=(px-.5)/scl;ivec2 b=ivec2(floor(h));vec2 f=h-vec2(b);w=vec4(0.);vec4 s=vec4(0.);
 for(int i=0;i<4;i++){ivec2 q=ivec2(i&1,i>>1);vec4 v=texelFetch(T,clamp(b+q,ivec2(0),mx),0);float zz=pZd(pk?pUp(v.ba):v.a);
  float k=(q.x==1?f.x:1.-f.x)*(q.y==1?f.y:1.-f.y)+.02;k/=.004+abs(zz-z)/z;w[i]=k;s+=v*k;}
 float t=1./(w.x+w.y+w.z+w.w);w*=t;return s*t;}
#endif
// Filmic curve: per-channel toe / linear / shoulder (GT curve) in a slightly narrowed gamut, so strong light runs to white the way film does
vec3 gt(vec3 x){const float P=1.,a=1.14,m=.20,l=.36,c=1.27;float l0=(P-m)*l/a,S0=m+l0,S1=m+a*l0,C2=a*P/(P-S1);
 vec3 w0=1.-smoothstep(vec3(0.),vec3(m),x),w2=step(m+l0,x),w1=1.-w0-w2;
 return m*pow(max(x/m,vec3(0.)),vec3(c))*w0+(m+a*(x-m))*w1+(P-(P-S1)*exp(-C2*(x-S0)/P))*w2;}
vec3 film(vec3 x){
 const float k=.085;x=mix(x,vec3(dot(x,vec3(.33,.45,.22))),k);
 x=gt(x);
 float l=dot(x,vec3(.33,.45,.22));return max(mix(vec3(l),x,1.+k*.95),0.);}
vec3 oetf(vec3 c){c=clamp(c,0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec2 uv=vNdc*.5+.5;
 vec2 wO=vec2(0.);float ca=0.;
 for(int i=0;i<4;i++){vec4 v=xWave[i];if(v.w<=.001)continue;vec2 d=(uv-v.xy)*vec2(xH.z,1.);float ds=length(d);
  float ring=exp(-pow(abs(ds-v.z)/max(.045,v.z*.32),2.));wO-=d/max(ds,1e-4)*ring*v.w*.035;ca+=ring*v.w*.012;}
 vec2 u=clamp(uv+wO,vec2(.001),vec2(.999));
 vec3 c;
 if(ca>.0005){vec2 k=wO*.14;c=vec3(pSan(texture(xT,clamp(u+k,vec2(.001),vec2(.999))).rgb).r,pSan(texture(xT,u).rgb).g,pSan(texture(xT,clamp(u-k,vec2(.001),vec2(.999))).rgb).b);}
 else c=aaTap(u);
#ifndef LITE
 vec3 raw=c;
#endif
 c=pLin(c);
#ifndef LITE
 float z=1.;vec2 fp=u*vec2(textureSize(xT,0));vec4 w4;
 if(xOn.x+xOn.z+xOn.w>0.)z=pZ(textureLod(xD,u,0.).r);
 if(xOn.w>.5){vec4 d=texture(xDf,u);c=mix(c,d.rgb,d.a);}
 if(xOn.x>.5&&z<420.){
  vec2 a=jb(xAO,fp,2.,z,true,w4).xy;
  // water, mist and spell light were drawn over the opaque scene the occlusion was measured in
  vec4 op=textureLod(xOp,u,0.);float ch=xI.w>.5?length(raw-pSan(op.rgb)):0.;a*=1.-smoothstep(.05,.30,ch);
  // alpha .97 = skin that carries its own occlusion (docs/modules/skinlook.md): half-resolution darkening shows as grey patches on a face, so it is weaker and warm, and there is no contact shadow
  bool skin=xI.w>.5&&op.a>.955&&op.a<.985;if(skin)a*=vec2(.45,0.);
  vec3 am=pLin(uAmb)*1.15+.004,bn=c/(dot(c,LUM)+.02)*.22;
  if(xOn.y>.5){ivec2 b=ivec2(floor((fp-.5)*.5)),mx=textureSize(xBn,0)-1;vec3 g=vec3(0.);for(int i=0;i<4;i++)g+=texelFetch(xBn,clamp(b+ivec2(i&1,i>>1),ivec2(0),mx),0).rgb*w4[i];
   bn=min(pLin(g)/am,vec3(1.7))*.62;}
  c*=max(1.-a.x*(1.-bn)*(skin?vec3(.68,1.04,1.10):vec3(1.))-a.y,0.);
 }
#endif
 c*=vEx;
#ifndef LITE
 if(xOn.z>.5)c+=jb(xSh,fp,4.,z,false,w4).rgb*vEx;
#endif
 if(xG.z>0.){vec3 b=texture(xBl,u).rgb;
#ifdef LDR
  b*=b*4.;
#endif
  c+=b*xG.z;}
 if(xH.w>.5)c=film(c);else c=min(c,vec3(1.));
 // ---- grade, in linear display light
 float l=dot(c,LUM);vec3 g=c;
 // foliage: yellow-green and green are held at the chroma of real leaves; skin (red-orange) and sky are not touched
 float gr=clamp((g.g-max(g.r*.90,g.b))/max(g.g,1e-3),0.,1.);
 g=mix(g,mix(vec3(l),g,.82),smoothstep(.25,.65,gr));g.r+=(g.g-g.r)*.03*smoothstep(.1,.5,gr);
 g=mix(vec3(l),g,xG.y);
 // open shade is cool, not blue paint: excess blue is taken out of the darks (a little stays at night)
 float bx=clamp((g.b-max(g.r,g.g))/max(g.b,1e-3),0.,1.)*(1.-smoothstep(.10,.45,l));g=mix(g,mix(vec3(l),g,mix(.66,.70,xH.x)),smoothstep(.15,.6,bx));
 float sh=1.-smoothstep(0.,.22,l),hl=smoothstep(.25,.9,l);
 g*=mix(vec3(1.),mix(vec3(1.03,1.003,.965),vec3(1.05,1.0,.93),xH.y),hl*(1.-xH.x));                 // warm lights: a hint by day, more in the golden hour
 g*=mix(vec3(1.),vec3(.90,.98,1.10),xH.x*(sh*.8+.2)*(1.-smoothstep(.05,.35,l)));                    // moonlight: rods see blue, lamps stay warm
 c=mix(c,max(g,vec3(0.)),xG.x);
 if(xMood.a>.001)c=mix(c,c*xMood.rgb*xMood.rgb,xMood.a);
 vec2 q=vNdc*vec2(mix(1.,xH.z,.4),1.);c*=1.-xG.w*smoothstep(.45,2.3,dot(q,q));
 c=oetf(c);
 if(xFlash.a>.001)c+=xFlash.rgb*xFlash.a*(1.-c*.5);
 c+=(hash12(gl_FragCoord.xy+xI.z)+hash12(gl_FragCoord.xy+xI.z+17.31)-1.)/255.;                       // triangular dither: no banding in dusk skies
 o=vec4(clamp(c,0.,1.),1.);}`;

// ---- 極 chosen by hand (XX.ultra()): the same passes with more samples and finer targets. Separate programs, made from the texts above when they are first
// wanted (the driver compiles them in the background, the old ones draw until then), so the shaders of the other levels stay as they are.
// Grass and leaves take less of it: at full size every blade would carry its own dark edge and flicker when the camera moves.
const alt = (src, L) => { for (const [a, b] of L) { if (src.split(a).length !== 2) throw new Error('post alt: ' + a); src = src.replace(a, () => b); } return src; };
const HI_SRC = () => ({
  ao: [VS, alt(P_AO, [['p=ip*2;', 'p=ip;'], ['for(int s=0;s<3;s++){', 'for(int s=0;s<4;s++){'], ['for(int k=0;k<6;k++){', 'for(int k=0;k<10;k++){'], ['for(int k=0;k<14;k++){', 'for(int k=0;k<24;k++){'],
    ['&&z<70.){', '&&z<130.){'], ['len=min(.10+z*.035,.65)', 'len=min(.10+z*.035,.85)'], ['smoothstep(45.,70.,z)', 'smoothstep(90.,130.,z)'],
    ['ao=mix(ao,1.,veg*.62);', 'ao=mix(ao,1.,veg*.74);'], ['mix(1.,.55,veg)', 'mix(1.,.3,veg)']])],
  sh: [VS, alt(P_SHAFT, [['for(int i=0;i<24;i++){if(i>=n)break;', 'for(int i=0;i<n;i++){'], ['for(int i=0;i<16;i++){float f=(float(i)+j)/16.;', 'for(int i=0;i<40;i++){float f=(float(i)+j)/40.;']])],
  dof: [VS, alt(P_DOF, [['for(int i=0;i<36;i++){if(i>=n)break;', 'for(int i=0;i<n;i++){']])],
  gHdr: [VSE, alt(P_GRADE, [['jb(xAO,fp,2.,z,true,w4)', 'jb(xAO,fp,1.,z,true,w4)'], ['floor((fp-.5)*.5)', 'floor(fp-.5)'], ['jb(xSh,fp,4.,z,false,w4)', 'jb(xSh,fp,2.,z,false,w4)'],
    ['vec3 b=texture(xBl,u).rgb;', 'vec2 bt=.75/vec2(textureSize(xBl,0));vec3 b=.25*(texture(xBl,u+bt).rgb+texture(xBl,u-bt).rgb+texture(xBl,u+vec2(bt.x,-bt.y)).rgb+texture(xBl,u+vec2(-bt.x,bt.y)).rgb);']])]   // glow without the squares of its quarter-size map
});
const HI = { late: null, bad: false, on: false };
function hiReady() {   // all four at once: their targets differ in size from the old ones
  if (!XX.ultra() || !SF.hdr || HI.bad) return HI.on = false; if (HI.ao) return HI.on = true;
  try {
    if (!HI.late) { HI.src = HI_SRC(); HI.late = Object.values(HI.src).map(([v, f]) => progLate(v, f)); }
    let ok = true; for (const f of HI.late) if (!f()) ok = false; if (!ok) return HI.on = false;
    const P = {}; for (const k in HI.src) { P[k] = program(...HI.src[k], 'pHi_' + k); sampler(P[k], U); } Object.assign(HI, P); gl.useProgram(null); return HI.on = true;
  } catch (e) { HI.bad = true; XX.logErr('post hi', e); return HI.on = false; }
}

// ================================================================== programs and targets
const PG = { ok: false, bad: false };
function mk(vs, fs, name) { try { return program(vs, fs, name); } catch (e) { XX.logErr('post ' + name, e); return null; } }
function sampler(p, o) { if (!p) return; gl.useProgram(p); for (const k in o) { const l = p.u(k); if (l) gl.uniform1i(l, o[k]); } }
// Texture units (WebGL2 guarantees 32 combined): 0-19 engine and material library, 20 / 21 / 24 sky noise (stay bound), 22 / 23 sky domes and
// 25 / 26 creature kit (both bind again before every draw), so this chain may use 22, 23 and 25-31 and has nothing to restore.
const U = { xT: 27, xD: 28, xE: 29, xC: 30, xT2: 30, xBl: 30, xAO: 31, xBn: 22, xSh: 23, xDf: 25, xOp: 26 };
function initPost() {
  const D = '#define LDR\n';
  PG.preH = mk(VSE, P_PRE, 'pPreH'); PG.preL = mk(VSE, D + P_PRE, 'pPreL');
  PG.dn = mk(VS, P_DN, 'pDown'); PG.up = mk(VS, P_UP, 'pUp'); PG.exp = mk(VS, P_EXP, 'pExp');
  PG.gLite = mk(VSE, '#define LITE\n' + D + P_GRADE, 'pGradeLite'); PG.gLdr = mk(VSE, D + P_GRADE, 'pGradeLdr'); PG.gHdr = mk(VSE, P_GRADE, 'pGradeHdr');
  PG.ao = mk(VS, P_AO, 'pAO'); PG.aob = mk(VS, P_AOB, 'pAOBlur'); PG.sh = mk(VS, P_SHAFT, 'pShaft'); PG.shb = mk(VS, P_SHB, 'pShaftBlur'); PG.dof = mk(VS, P_DOF, 'pDof');
  for (const k in PG) if (PG[k] && PG[k].u) sampler(PG[k], U);
  gl.useProgram(null);
  PG.ok = !!(PG.preH && PG.preL && PG.dn && PG.up && PG.exp && PG.gLite && PG.gLdr && PG.gHdr);
}

const RT = { w: 0, h: 0, hdr: null, ok: false, py: [], ex: null, exI: 0 };
function mkRT(w, h, hdr, n) {   // n colour attachments
  const F = hdr ? gl.RGBA16F : gl.RGBA8, T = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, r = { w, h, tex: null, tex2: null, fb: gl.createFramebuffer(), ok: false };
  r.tex = XX.makeTex(w, h, F, gl.RGBA, T, null, gl.LINEAR); if (n > 1) r.tex2 = XX.makeTex(w, h, F, gl.RGBA, T, null, gl.LINEAR);
  XX.bindTex(null, 7);
  gl.bindFramebuffer(gl.FRAMEBUFFER, r.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, r.tex, 0);
  if (n > 1) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, r.tex2, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); }
  r.ok = !!r.tex && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  return r;
}
function delRT(r) { if (r) { gl.deleteFramebuffer(r.fb); gl.deleteTexture(r.tex); if (r.tex2) gl.deleteTexture(r.tex2); } return null; }
const EB = 1.14;   // scene white (≈.9 display) lands just under paper white
const LEVELS = [3, 4, 5, 6];
function ensureRT(w, h, q) {
  const n = LEVELS[q];
  if (RT.w !== w || RT.h !== h || RT.hdr !== !!SF.hdr || RT.n !== n) {
    for (const r of RT.py) delRT(r); RT.py.length = 0; RT.ao = delRT(RT.ao); RT.ao2 = delRT(RT.ao2); RT.sh = delRT(RT.sh); RT.sh2 = delRT(RT.sh2); RT.df = delRT(RT.df);
    RT.w = w; RT.h = h; RT.hdr = !!SF.hdr; RT.n = n; RT.ok = true;
    for (let i = 0; i < n; i++) { const r = mkRT(Math.max(2, w >> (2 + i)), Math.max(2, h >> (2 + i)), RT.hdr, 1); RT.py.push(r); RT.ok = RT.ok && r.ok; }
    if (!RT.ok && SF.hdr) SF.failedHDR = true;
  }
  if (!RT.ex) { RT.ex = [mkRT(1, 1, false, 1), mkRT(1, 1, false, 1)]; EX.snap = true; }
  return RT.ok;
}
const lazy = (k, w, h, hdr, n) => { if (!RT[k]) RT[k] = mkRT(w, h, hdr, n); return RT[k]; };

// ================================================================== frame state
const EX = { snap: true, dt: 0, cx: 1e9, cy: 0, cz: 0, tod: -1, gain: 1, lens: 0 };
A.wantHDR = () => PG.ok && cfg.enabled && cfg.post && cfg.film && hdrTierOk();
A.isHDR = () => !!SF.hdr;
// [fix] the governor (AQ.lvl 2 drops a tier) must not delete/recreate the MSAA RGBA16F targets on every crossing:
// a quality-name change applies at once, a governor-driven flip only after it has held for a few seconds.
const HQ = { v: true, t: 0, q: '' };
function hdrTierOk() {
  const raw = A.quality() >= 2, now = performance.now(), q = typeof qName === 'string' ? qName : '';
  if (q !== HQ.q) { HQ.q = q; HQ.v = raw; HQ.t = now; return raw; }
  if (raw === HQ.v) { HQ.t = now; return raw; }
  if (now - HQ.t > (raw ? 3000 : 4000)) { HQ.v = raw; HQ.t = now; }
  return HQ.v;
}
const SUNUV = [0, 0, 0];
function sunScreen() {
  const c = S.cam.pos, d = L.sunDir, x = c[0] + d[0] * 1000, y = c[1] + d[1] * 1000, z = c[2] + d[2] * 1000;
  const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
  if (w <= 1e-3) { SUNUV[2] = 0; return SUNUV; }
  const nx = (VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w, ny = (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w;
  SUNUV[0] = nx * .5 + .5; SUNUV[1] = ny * .5 + .5;
  SUNUV[2] = (1 - sst(1.0, 1.7, Math.abs(nx))) * (1 - sst(1.0, 1.6, Math.abs(ny)));
  return SUNUV;
}
// ---- screen-space combat effects (shockwave refraction, flash, sky mood)
const WAVES = [], WAVE_ARR = new Float32Array(16);
let FLASH = { r: 1, g: 1, b: 1, str: 0, t0: 0, dur: 0 }, MOOD = { r: 1, g: 1, b: 1, str: 0, t0: 0, dur: 0 };
const nowFx = () => XX.time || time || 0;
function projUV(pos) {
  if (!pos || typeof VP === 'undefined') return [.5, .5, 1];
  const x = +pos.x || 0, y = +pos.y || 0, z = +pos.z || 0, w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
  if (w <= 1e-3) return [.5, .5, 0];
  return [clamp((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w * .5 + .5, -.2, 1.2), clamp((VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w * .5 + .5, -.2, 1.2), 1];
}
A.shockwave = function (pos, radius, strength, dur) {
  if (!cfg.shockwave) return false;
  const q = A.quality(); if (q <= 0) return false;
  const maxW = q === 1 ? 1 : q === 2 ? 2 : 4;
  while (WAVES.length >= maxW) WAVES.shift();
  const uv = projUV(pos);
  if (!uv[2]) return false;
  WAVES.push({ u: uv[0], v: uv[1], rMax: clamp(+radius || .25, .06, .95), str: clamp(+strength || .6, .05, 1.5), t0: nowFx(), dur: Math.max(.12, +dur || .45) });
  return true;
};
A.flash = function (rgb, strength, dur) {
  const c = rgb && rgb.length ? rgb : [1, .95, .85];
  FLASH = { r: c[0], g: c[1], b: c[2], str: clamp(+strength || .25, 0, .9), t0: nowFx(), dur: Math.max(.08, +dur || .32) };
};
A.skyMood = function (rgb, strength, dur) {
  const c = rgb || [.42, .44, .68];
  MOOD = { r: c[0], g: c[1], b: c[2], str: clamp(+strength || .45, 0, .75), t0: nowFx(), dur: Math.max(.3, +dur || 4) };
};
A.fxPostState = () => ({ waves: WAVES.length, flash: FLASH.str, mood: MOOD.str });
function fxUniforms(p, q) {
  const now = nowFx(); WAVE_ARR.fill(0);
  if (cfg.shockwave && q > 0) {
    let wi = 0;
    for (let i = WAVES.length - 1; i >= 0; i--) {
      const wv = WAVES[i], k = (now - wv.t0) / wv.dur;
      if (k >= 1 || k < 0) { WAVES.splice(i, 1); continue; }
      if (wi < 4) { WAVE_ARR[wi * 4] = wv.u; WAVE_ARR[wi * 4 + 1] = wv.v; WAVE_ARR[wi * 4 + 2] = Math.max(.02, wv.rMax * (1 - Math.pow(1 - k, 2.2))); WAVE_ARR[wi * 4 + 3] = wv.str * Math.pow(1 - k, 1.5); wi++; }
    }
  } else WAVES.length = 0;
  gl.uniform4fv(p.u('xWave[0]'), WAVE_ARR);
  let fa = 0; if (FLASH.str > 0) { const k = (now - FLASH.t0) / FLASH.dur; if (k >= 1 || k < 0) FLASH.str = 0; else fa = FLASH.str * (1 - k) * (1 - k); }
  gl.uniform4f(p.u('xFlash'), FLASH.r, FLASH.g, FLASH.b, fa);
  let ma = 0; if (MOOD.str > 0) { const k = (now - MOOD.t0) / MOOD.dur; if (k >= 1 || k < 0) MOOD.str = 0; else ma = MOOD.str * Math.min(1, k / .18) * Math.max(0, k > .75 ? (1 - k) / .25 : 1); }
  gl.uniform4f(p.u('xMood'), MOOD.r, MOOD.g, MOOD.b, ma);
}
XX.tick.push(function postTick(dt, raw) { EX.dt += raw || dt || 0; });

// ================================================================== the chain
let draws = 0, LAST = { ao: false, shafts: false, dof: false, bloom: false };
function to(rt) { gl.bindFramebuffer(gl.FRAMEBUFFER, rt.fb); gl.viewport(0, 0, rt.w, rt.h); }
function tri() { gl.drawArrays(gl.TRIANGLES, 0, 3); draws++; }
function use(p) { gl.useProgram(p); return p; }
function basis(p) {   // camera axes and tan(half fov) from the rows of the view-projection matrix
  const r = Math.hypot(VP[0], VP[4], VP[8]) || 1, u = Math.hypot(VP[1], VP[5], VP[9]) || 1, f = Math.hypot(VP[3], VP[7], VP[11]) || 1;
  gl.uniform4f(p.u('xR'), VP[0] / r, VP[4] / r, VP[8] / r, f / r); gl.uniform4f(p.u('xU'), VP[1] / u, VP[5] / u, VP[9] / u, f / u);
  gl.uniform4f(p.u('xF'), VP[3] / f, VP[7] / f, VP[11] / f, 0); return u / f;   // = 1 / tan(half fov y)
}
// slices, steps, contact-shadow steps, bounce   (med / high / ultra)
const AO_LO = [1, 5, 6, 1];      // governor rung ≥ 1 (AQ.ao)
const AO_T = [null, [1, 4, 0, 0], [2, 4, 8, 1], [2, 5, 10, 1]], AO_HI = [3, 8, 20, 1];   // AO_HI: at full resolution
function passAO(w, h, q) {
  if (q < 1 || !(cfg.contact > 0) || !PG.ao || !PG.aob || !SF.dt || !SF.ct) return null;
  const hi = HI.on, w2 = hi ? w : (w + 1) >> 1, h2 = hi ? h : (h + 1) >> 1, t = hi ? AO_HI : AQ.on && AQ.ao && q > 1 ? AO_LO : AO_T[q], gi = t[3] && cfg.bounce > 0, n = gi ? 2 : 1;
  if (RT.ao && (RT.ao.w !== w2 || !!RT.ao.tex2 !== (n > 1))) { RT.ao = delRT(RT.ao); RT.ao2 = delRT(RT.ao2); }
  const a = lazy('ao', w2, h2, false, n), b = lazy('ao2', w2, h2, false, n); if (!a.ok || !b.ok) return null;
  to(a); let p = use(hi ? HI.ao : PG.ao); setCommon(p); const foc = basis(p) * h * .5;
  XX.bindTex(SF.dt, U.xD); XX.bindTex(gi ? SF.ct : null, U.xC);
  gl.uniform4f(p.u('xA'), cfg.aoRadius, clamp(cfg.contact, 0, 1.5), h * .24, foc);
  gl.uniform4f(p.u('xN'), t[0], t[1], cfg.contactShadow > 0 ? t[2] : 0, gi ? 1 : 0); tri();
  p = use(PG.aob);
  to(b); XX.bindTex(a.tex, U.xT); XX.bindTex(gi ? a.tex2 : null, U.xT2); gl.uniform4f(p.u('xP'), -2, gi ? 1 : 0, 0, 0); tri();
  if (q < 2) return b;
  to(a); XX.bindTex(b.tex, U.xT); XX.bindTex(gi ? b.tex2 : null, U.xT2); gl.uniform4f(p.u('xP'), -1, gi ? 1 : 0, 0, 0); tri();
  return a;
}
function passShafts(w, h, q) {
  if (q < 2 || !(cfg.shafts > .01) || !PG.sh || !PG.shb || !SF.dt) return null;
  const n = A.night || 0, sy = L.sunDir[1], clear = 1 - clamp(wx.cover * 1.5 + wx.haze * .32, 0, .88);
  const low = 1 - sst(.12, .62, sy), up = sst(-.03, .10, sy), fo = A.forest || 0;
  // beams belong to low sun and to the gaps of a canopy; a trace remains for the moon
  let vol = cfg.shafts * clear * (up * (.05 + .95 * Math.max(low, fo * .38)) + .14 * n * (1 - sst(0, .06, up))) * .0080 * (1 + .6 * wx.haze + 1.1 * fo);
  if (XX.mz && XX.mz.air && XX.mz.air.k > 0) vol *= 1 - .85 * XX.mz.air.k;   // the demon citadel: a low sun through its walls laid an even brown veil over the whole court
  const s = sunScreen(); let rad = s[2] * clear * cfg.shafts * up * (1 - n);
  vol *= sst(.00055, .0013, vol); rad *= sst(.005, .04, rad);      // both fade in from nothing: a plain threshold made the haze of the whole valley appear in one frame after sunrise
  let on = false; try { on = !!SM.on; } catch (e) { /* no shadow map */ }
  if (!(rad > 0) && !(on && vol > 0)) return null;
  const hi = HI.on, sw = Math.max(8, w >> (hi ? 1 : 2)); if (RT.sh && RT.sh.w !== sw) { RT.sh = delRT(RT.sh); RT.sh2 = delRT(RT.sh2); }
  const a = lazy('sh', sw, Math.max(8, h >> (hi ? 1 : 2)), RT.hdr, 1), b = lazy('sh2', a.w, a.h, RT.hdr, 1); if (!a.ok || !b.ok) return null;
  to(a); let p = use(hi ? HI.sh : PG.sh); setCommon(p); basis(p); XX.bindTex(SF.dt, U.xD);
  gl.uniform4f(p.u('xS'), s[0], s[1], w / h, rad); gl.uniform4f(p.u('xQ'), on ? vol : 0, hi ? 40 : AQ.on && AQ.ao ? 10 : q > 2 ? 18 : 14, 85, S.cam.pos[1] + 2);
  gl.uniform3fv(p.u('xSun'), L.horSun); tri();
  to(b); p = use(PG.shb); XX.bindTex(a.tex, U.xT); tri();
  return b;
}
function lens() {   // 0 = everything sharp. 自然: only when the camera is close to a face or somebody is talking. 人像: always.
  let talk = false; try { talk = !!(XX.ui && XX.ui.talkOpen && XX.ui.talkOpen()) || !!A.portrait; } catch (e) { /* hud */ }
  const near = 1 - sst(2.2, 4.2, S.cam.dist), t = cfg.dof >= 1.5 ? 1 : cfg.dof > 0 ? Math.max(talk ? .8 : 0, near * .5) * Math.min(1, cfg.dof) : 0;
  EX.lens = EX.snap ? t : EX.lens + (t - EX.lens) * (1 - Math.exp(-EX.dt * 4)); return EX.lens;
}
function passDof(w, h, q, scr) {
  const k = q >= 2 && PG.dof && SF.dt ? lens() : 0; if (k < .04) return null;
  const a = lazy('df', w >> 1, h >> 1, RT.hdr, 1); if (!a.ok) return null;
  const P = S.player, c = S.cam.pos, f = Math.hypot(c[0] - P.x, c[1] - P.y - eyeH(), c[2] - P.z);
  to(a); const p = use(HI.on ? HI.dof : PG.dof); XX.bindTex(scr, U.xT); XX.bindTex(SF.dt, U.xD);
  gl.uniform4f(p.u('xP'), Math.max(.5, f), h / 1080 * 15, k, HI.on ? 90 : q > 2 ? 36 : 22); tri();
  return a;
}
function passBloom(scr, w, h, q) {   // always runs its down half: it carries the metering
  const py = RT.py, n = py.length, sm = n - 1;
  let p = use(RT.hdr ? PG.preH : PG.preL); to(py[0]); XX.bindTex(scr, U.xT); XX.bindTex(RT.ex[RT.exI].tex, U.xE);
  gl.uniform1f(p.u('xEb'), cfg.exposure * EB); gl.uniform4f(p.u('xP'), 1 / w, 1 / h, Math.pow(cfg.bloomThresh, 2.2) * (RT.hdr ? 1 : .62), q >= 1 ? 1 : 0); tri();
  p = use(PG.dn);
  for (let i = 1; i < n; i++) { to(py[i]); XX.bindTex(py[i - 1].tex, U.xT); gl.uniform4f(p.u('xP'), 1 / py[i - 1].w, 1 / py[i - 1].h, 0, 0); tri(); }
  // metering
  const d = EX.dt; p = use(PG.exp); const e = RT.ex[RT.exI ^ 1]; to(e); XX.bindTex(py[sm].tex, U.xT); XX.bindTex(RT.ex[RT.exI].tex, U.xE);
  gl.uniform4f(p.u('xP'), 1 - Math.exp(-d * .55), 1 - Math.exp(-d * 1.3), EX.snap ? 1 : 0, clamp(cfg.adapt, 0, 1) * .42);
  gl.uniform4f(p.u('xQ'), -1.95, -.40 * clamp(cfg.adapt, 0, 1), (.95 - .50 * (A.night || 0)) * clamp(cfg.adapt, 0, 1), 0); tri(); RT.exI ^= 1;
  if (!(cfg.bloom > .01)) return false;
  p = use(PG.up); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
  for (let i = sm - 1; i >= 0; i--) { to(py[i]); XX.bindTex(py[i + 1].tex, U.xT); gl.uniform4f(p.u('xP'), 1 / py[i + 1].w, 1 / py[i + 1].h, 0, [.55, .6, .6, .6, .6][i]); tri(); }
  gl.disable(gl.BLEND);
  return true;
}
XX.post.push(function atmoPost(w, h) {
  if (!PG.ok || !cfg.post || !cfg.enabled) return;
  const q = A.quality(), scr = SF.hdr ? SF.color : XX.grabScreen(); if (!scr) return;
  draws = 0; gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND); gl.bindVertexArray(fsVAO);
  if (!ensureRT(w, h, q)) { gl.bindVertexArray(null); return; }
  // a cut (teleport, preset, loading) meters at once; normal play glides
  const c = S.cam.pos, jump = Math.hypot(c[0] - EX.cx, c[1] - EX.cy, c[2] - EX.cz), dh = Math.abs(S.tod - EX.tod);
  if (jump > 25 || (dh > .2 && dh < 23.8)) EX.snap = true; EX.cx = c[0]; EX.cy = c[1]; EX.cz = c[2]; EX.tod = S.tod;
  hiReady(); const hdr = !!SF.hdr, ao = passAO(w, h, q), sh = hdr ? passShafts(w, h, q) : null, df = passDof(w, h, q, scr), bl = passBloom(scr, w, h, q);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
  const p = use(HI.on ? HI.gHdr : hdr ? PG.gHdr : q >= 1 ? PG.gLdr : PG.gLite); setCommon(p);
  XX.bindTex(scr, U.xT); XX.bindTex(RT.ex[RT.exI].tex, U.xE); XX.bindTex(bl ? RT.py[0].tex : null, U.xBl); XX.bindTex(ao ? ao.tex : null, U.xAO); XX.bindTex(ao && ao.tex2 ? ao.tex2 : null, U.xBn);
  XX.bindTex(sh ? sh.tex : null, U.xSh); XX.bindTex(df ? df.tex : null, U.xDf); XX.bindTex(SF.dt || null, U.xD); XX.bindTex(ao ? SF.ct : null, U.xOp);
  const night = A.night || 0, sy = L.sunDir[1], pal = A.palette || {}; let fsr = false; try { fsr = !!FSR.on; } catch (e) { /* */ }
  gl.uniform1f(p.u('xEb'), cfg.exposure * EB);
  gl.uniform4f(p.u('xOn'), ao ? 1 : 0, ao && ao.tex2 ? 1 : 0, sh ? 1 : 0, df ? 1 : 0);
  gl.uniform4f(p.u('xG'), clamp(cfg.grade, 0, 1), cfg.sat * (pal.sat || 1), bl ? cfg.bloom * .55 : 0, cfg.vignette);
  gl.uniform4f(p.u('xH'), night, (1 - sst(.10, .42, sy)) * sst(-.10, .02, sy), w / h, cfg.film ? 1 : 0);
  gl.uniform4f(p.u('xI'), q >= 1 ? clamp(cfg.aa, 0, 1) : 0, fsr ? 0 : clamp(cfg.sharpen, 0, 1), (XX.frame || 0) % 61 * 7.3, SF.ct ? 1 : 0);
  gl.uniform1f(p.u('xLn'), 1 / (XX.lensK || 1)); fxUniforms(p, q); tri();
  SF.presented = true; LAST.ao = !!ao; LAST.shafts = !!sh; LAST.dof = !!df; LAST.bloom = !!bl;
  for (const k in U) XX.bindTex(null, U[k]);
  if (typeof stats === 'object' && stats) stats.draws += draws;
  gl.bindVertexArray(null); EX.dt = 0; EX.snap = false;
});
A.post = { get ok() { return PG.ok; }, meter() { EX.snap = true; }, state: () => ({ tier: A.quality(), hi: HI.on, hdr: !!SF.hdr, levels: RT.py.length, ao: LAST.ao, shafts: LAST.shafts, dof: LAST.dof, bloom: LAST.bloom, lens: EX.lens, draws }) };
XX.onReady(function postInit() { try { initPost(); } catch (e) { XX.logErr('post init', e); } }, 'postInit');
