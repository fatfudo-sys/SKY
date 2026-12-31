// 73-mob-materials.js — second surface set of the creature kit for bodies that are not flesh and fur: bark, timber, bamboo, stone, metal, cloth, leaves, ice,
// drawn with the shared material library (docs/modules/matlib.md) in the rest pose of the bones, plus raymarched spirit volumes (flame, frost, mist).
// A model opts in with `mats: true` (docs/modules/mobkit.md, 「Bodies of wood, stone, metal …」). Also here: authoring helpers (rock, surf, leaves, maple, blade, sculpt).
const XX = window.XX, KIT = XX.mobKit; if (!KIT || !KIT.io) return;
const { norm3, cross3, mix3, noise3, fbm3, sst, clamp, spl, eul } = KIT.math, IO = KIT.io, G = KIT.gl, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt, PI = Math.PI, TAU = PI * 2;
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len3 = a => Math.hypot(a[0], a[1], a[2]);
const rng = seed => { let s = (seed * 7919 + 13) >>> 0; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6D2B79F5 | 0; let t = Math.imul(s ^ (s >>> 14), s | 61); return ((t ^ (t >>> 13)) >>> 0) / 4294967296; }; };
KIT.vec = { add3, dot3, sub3, len3, rng };

// surface modes ≥ 32 (the paint buffer keeps one byte per vertex)
const MM = { bark: 32, timber: 33, cane: 34, rock: 35, iron: 36, bronze: 37, gold: 38, weave: 39, silk: 40, blatt: 41, maple: 42, ice: 43, oldbone: 44, straw: 45, talisman: 46, lamellar: 47, ember: 48, rope: 49, lacquer: 50, sword: 51, charred: 52, pine: 53, flesh: 54, poolcloth: 55, volume: 60, energy: 61 };
Object.assign(KIT.MODE, MM);

// ===============================================================================================================
// SHADERS
// ===============================================================================================================
const VS = `uniform vec4 mkU;uniform vec3 mkGr[64];
out vec3 vW;out vec3 vN;out vec3 vT;out vec3 vP;out vec3 vR;out vec3 vC;out vec4 vA;out vec4 vB;out vec4 vM;out vec4 vX;
flat out vec4 fA;flat out vec4 fB;flat out vec4 fC;flat out vec4 fD;flat out vec4 fG;
void main(){
 vec4 a,b,c;mkSkin(a,b,c);vec4 p=vec4(aP,1.);vec3 w=vec3(dot(a,p),dot(b,p),dot(c,p));mat3 R=transpose(mat3(a.xyz,b.xyz,c.xyz));
 vW=w;vN=normalize(R*aN.xyz+1e-6);vT=normalize(R*aT.xyz+vec3(1e-5));vP=aP;vR=aN.xyz;vC=aT.xyz;vA=aA;vB=aB;vM=aM;vX=vec4(aT.w,aU,aX.z>0.?aX.z:aX.y);
 fA=iA;fB=iB;fC=iC;fD=iD;fG=vec4(mkGr[int(aJ.x+.5)],floor(aM.y*255.+.5)+(aX.x>.6?.5:0.));gl_Position=uVP*vec4(w,1.);}`;
const FS = () => `precision highp sampler3D;
in vec3 vW;in vec3 vN;in vec3 vT;in vec3 vP;in vec3 vR;in vec3 vC;in vec4 vA;in vec4 vB;in vec4 vM;in vec4 vX;
flat in vec4 fA;flat in vec4 fB;flat in vec4 fC;flat in vec4 fD;flat in vec4 fG;out vec4 o;
uniform highp sampler3D mkD;uniform vec4 mkU;uniform vec4 mkGl;   // mkGl: colour of the inner light, strength
#define XM_LAMP 1
${window.XM_GLSL}
vec4 dt(vec3 p){return texture(mkD,p);}
vec3 dec(vec3 c){return c*c;} vec3 enc(vec3 c){return sqrt(max(c,0.));}
vec3 N0,R0,Tr,Br,Tw,Bw,V;float gPx;                                // geometric normals (world, rest) and the two tangent frames
float fdt(float cell){return 1.-smoothstep(.3,.95,gPx/cell);}
vec3 toW(vec3 v){return Tw*dot(v,Tr)+Bw*dot(v,Br)+N0*dot(v,R0);}
vec3 toR(vec3 v){return Tr*dot(v,Tw)+Br*dot(v,Bw)+R0*dot(v,N0);}
vec3 bmp(vec3 N,vec3 s){return normalize(N+s-N*dot(N,s)+1e-5);}
// height noise → slope in world space, from the detail volume (three taps along the rest axes of the surface)
vec3 nz(vec3 p,float f,float amp){float e=.35/f/8.,h=dt(p*f).b;return -(Tw*(dt((p+Tr*e)*f).b-h)+Bw*(dt((p+Br*e)*f).b-h))*(amp/e);}
struct Mt{vec3 k;vec3 s;float rough;float ao;float h;};            // k: albedo / layer mean, s: slope in world space
// one library layer in the rest pose: projected along the grain of the bone (v = grain), or on the uv of the part (metres) when it has them
Mt mt(int L,float tpm,float turn){
 Mt r;float s=tpm>0.?tpm:1./XM_SD[L].x;vec4 M=XM_MEAN[L];
 if(uXmQ<.5){vec3 q=vP*2.1;q-=fG.xyz*dot(q,fG.xyz)*.8;vec4 d=dt(q+.13);float x=d.b*.7+dt(q*2.7).b*.3;r.k=vec3(.55+.9*x);r.s=vec3(0.);r.rough=M.a;r.ao=.75+.4*x;r.h=x;return r;}
 vec4 a=vec4(0.),n=vec4(0.),t;vec3 S=vec3(0.);
 if(fract(fG.w)>.2){vec2 u=vX.yz*s+vec2(turn*3.7,turn*1.3),gx=dFdx(vX.yz)*s,gy=dFdy(vX.yz)*s;a=textureGrad(uXmA,vec3(u,float(L)),gx,gy);n=textureGrad(uXmN,vec3(u,float(L)),gx,gy);vec2 k=(n.rg*2.-1.)*1.25;S=Bw*k.x+Tw*k.y;}
 else{vec3 gr=fG.xyz,A=normalize(cross(gr,abs(gr.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),B=cross(A,gr);vec3 q=vec3(dot(vP,A),dot(vP,gr),dot(vP,B))*s,gx=dFdx(q),gy=dFdy(q);q+=turn*vec3(3.7,1.3,2.9)+fA.y*vec3(0.,5.,0.);
  vec3 w=abs(vec3(dot(R0,A),dot(R0,gr),dot(R0,B)));w*=w;w*=w;w/=w.x+w.y+w.z;w=max(w-.08,0.);w/=w.x+w.y+w.z;float l=float(L);
  if(w.x>0.){a+=w.x*textureGrad(uXmA,vec3(q.zy,l),gx.zy,gy.zy);t=textureGrad(uXmN,vec3(q.zy,l),gx.zy,gy.zy);n+=w.x*t;S+=w.x*(B*(t.r*2.-1.)+gr*(t.g*2.-1.));}
  if(w.y>0.){a+=w.y*textureGrad(uXmA,vec3(q.xz+.37,l),gx.xz,gy.xz);t=textureGrad(uXmN,vec3(q.xz+.37,l),gx.xz,gy.xz);n+=w.y*t;S+=w.y*(A*(t.r*2.-1.)+B*(t.g*2.-1.));}
  if(w.z>0.){a+=w.z*textureGrad(uXmA,vec3(q.xy+.71,l),gx.xy,gy.xy);t=textureGrad(uXmN,vec3(q.xy+.71,l),gx.xy,gy.xy);n+=w.z*t;S+=w.z*(A*(t.r*2.-1.)+gr*(t.g*2.-1.));}
  S=toW(S)*1.25;}
 r.k=clamp(a.rgb/M.rgb,0.,2.4);r.s=S;r.rough=n.b;r.ao=n.a;r.h=a.a;return r;}
vec3 inner(){return mix(mkGl.rgb,fD.rgb,step(.001,abs(fB.w))*(fB.w<0.?1.:.6));}
float gkOf(){return floor(fC.w)*.01;} float frOf(){return fract(fC.w);}
float pulse(){return .80+.20*sin(uTime*1.9+fA.y*20.);}
struct Sf{float al;vec3 alb;vec3 N;float rough;float metal;float ao;vec3 trans;float coat;float coatR;vec3 em;};
// moss: grows where the pattern value is high, first in hollows and on what faces the sky
void moss(inout Sf s,float h,vec3 col){if(vB.a<.02)return;vec4 b=dt(vP*3.1+.2),e=dt(vP*11.);float m=smoothstep(.42,.60,vB.a+(b.b-.5)*.75-(h-.55)*.35+N0.y*.10);if(m<=0.)return;
 vec3 c=col*(.50+.75*e.b+.35*b.b)*mix(vec3(1.),vec3(1.25,1.08,.72),smoothstep(.45,.7,dt(vP*1.3).b));s.alb=mix(s.alb,c,m);s.N=normalize(mix(s.N,bmp(N0,nz(vP,7.,.012)*fdt(.02)),m*.8));s.rough=mix(s.rough,.97,m);s.ao*=mix(1.,.72+.4*e.b,m);s.metal*=1.-m;s.coat*=1.-m;s.trans+=c*m*.16;}
Sf surf(float sh){
 Sf s;int m=int(fG.w);s.al=1.;s.alb=vA.rgb;s.N=N0;s.rough=vM.w;s.metal=0.;s.ao=vA.a;s.trans=vec3(0.);s.coat=0.;s.coatR=.12;s.em=vec3(0.);float big=dt(vP*.9+3.1+fA.y).b-.5;
 float gw=vM.z*mkGl.a*pulse()*(1.+gkOf());                          // authored inner light
 if(m==32||m==53){                                                 // ---- living bark
  Mt a=mt(m==32?BARK_BROAD:BARK_PINE,m==32?1.55:1.4,0.);s.alb=vA.rgb*a.k*(1.+big*.5)*mix(.50,1.,smoothstep(.08,.55,a.h));s.N=bmp(N0,a.s*1.2+nz(vP,2.2,.010)*step(1.5,uXmQ));s.rough=clamp(a.rough,.7,1.);s.ao*=a.ao*mix(.6,1.,smoothstep(.0,.45,a.h));
  float li=smoothstep(.60,.72,dt(vP*4.3+.7).b+big*.3)*(1.-smoothstep(.1,.5,vB.a));s.alb=mix(s.alb,vec3(.50,.53,.46)*(.7+.5*a.h),li*.42);      // crustose lichen
  moss(s,a.h,vB.rgb);s.em+=dec(inner())*gw*2.6*smoothstep(.62,.05,a.h)*(.5+dt(vP*2.3-vec3(0.,uTime*.05,0.)).b);}
 else if(m==33||m==52){                                            // ---- sawn or carved old timber; 52 the same, charred / lacquer worn through
  Mt a=mt(WOOD_BEAM,2.1,0.);vec4 d=dt(vP*3.3+.4);s.alb=vA.rgb*a.k*(1.+big*.45);float wr=smoothstep(.40,.62,vB.a+(d.b-.5)*.7+(a.h-.5)*.25);s.alb=mix(s.alb,vB.rgb*(.55+.45*a.k),wr);s.N=bmp(N0,a.s*1.1);s.rough=mix(a.rough,.62,.35*(1.-wr));s.ao*=a.ao;
  if(m==52){s.alb=mix(vA.rgb*(.8+.3*d.b),vB.rgb*a.k,wr);s.rough=mix(.34+.25*d.b,.85,wr);s.coat=.25*(1.-wr);s.coatR=.22;}s.em+=dec(inner())*gw*2.2*smoothstep(.5,.1,a.h);}
 else if(m==34){                                                   // ---- bamboo: waxy skin, pale bloom under the nodes, dry straw patches
  Mt a=mt(BAMBOO,1.7,0.);vec4 d=dt(vP*2.7);s.alb=vA.rgb*mix(vec3(1.),a.k,.75)*(1.+big*.45);float y=smoothstep(.36,.78,vB.a+(d.b-.5)*.8+(dt(vP*vec3(9.,1.2,9.)).b-.5)*.5);s.alb=mix(s.alb,vB.rgb*(.75+.3*a.k),y);s.alb*=1.-.45*smoothstep(.63,.80,dt(vP*7.1).b)*smoothstep(.40,.60,d.b);
  s.N=bmp(N0,a.s*.8);s.rough=mix(.30,.62,y)+.25*(d.b-.5);s.ao*=a.ao;s.coat=.35*(1.-y);s.coatR=.24;s.trans=s.alb*.05;s.em+=dec(inner())*gw*2.*smoothstep(.45,.7,d.b+.12);}
 else if(m==35){                                                   // ---- quarried and fallen rock, moss on top, light in the joints
  Mt a=mt(ROCK_KARST,.62,0.),b=mt(ROCK_STRATA,.95,.31);vec4 d=dt(vP*1.7+.2);float st=smoothstep(.35,.65,d.b);vec3 k=mix(a.k,b.k,st*.55);s.alb=vA.rgb*k*(1.+big*.55);float h=mix(a.h,b.h,.4);
  s.N=bmp(N0,mix(a.s,b.s,.45)*1.25+nz(vP,3.1,.018)*step(1.5,uXmQ));s.rough=mix(a.rough,b.rough,.4);s.ao*=mix(1.,a.ao*b.ao,.85);float cr=(1.-smoothstep(.01,.034+gPx*2.,dt(vP*.61+(d.b-.5)*.10).a))*smoothstep(.42,.56,dt(vP*.8+5.).b);s.alb*=1.-.45*cr;s.ao*=1.-.5*cr;
  s.alb=mix(s.alb,s.alb*vec3(1.18,.98,.74),smoothstep(.55,.7,dt(vP*1.1+7.).b)*.5);                                                      // iron stains
  moss(s,h,vB.rgb);float li=smoothstep(.62,.72,dt(vP*3.7+.7).b+big*.4);s.alb=mix(s.alb,vec3(.58,.60,.53)*(.7+.4*h),li*.35);
  float fl=.55+.75*dt(vP*1.6-vec3(0.,uTime*.06,0.)).b;s.em+=dec(inner())*gw*gw*fl*(1.15+1.2*cr)+dec(inner())*cr*min(gkOf(),1.5)*.8*step(.001,mkGl.a);}
 else if(m==36||m==37||m==38||m==51){                              // ---- iron, bronze, gold leaf, sword steel: rust and patina are not metal
  int L=m==37?METAL_BRONZE:m==38?METAL_GOLD:IRON;Mt a=mt(L,m==51?2.6:1.9,0.);vec4 d=dt(vP*3.3+.3),e=dt(vP*12.);float ed=vB.a;
  s.alb=vA.rgb*a.k*(1.+big*.3);s.rough=clamp(vM.w+(a.rough-XM_MEAN[L].a)*1.1,.12,.95);float cor=smoothstep(.50,.68,d.b*.65+e.b*.35+(1.-vX.w)*.42-.10);
  vec3 co=m==37?mix(vec3(.24,.42,.36),vec3(.14,.27,.25),e.b):m==38?vec3(.30,.17,.11):mix(vec3(.33,.18,.11),vec3(.17,.10,.075),e.b);s.alb=mix(s.alb,co*(.75+.5*a.h),cor*.92);s.metal=.92*(1.-cor);s.rough=mix(s.rough,.9,cor);
  s.N=bmp(N0,a.s*.9+nz(vP,5.,.006)*cor);s.ao*=a.ao;if(m==51){float x=vX.y;s.alb=mix(s.alb,vec3(.80,.82,.84),smoothstep(.72,.95,abs(x))*(1.-cor*.7));s.rough=mix(s.rough,.22,smoothstep(.7,.95,abs(x))*(1.-cor));
   float g=1.-smoothstep(.05,.13+fwidth(x),abs(x));vec2 u=vec2(x*7.,vX.z*15.);float ru=step(.42,vnoise(floor(u*2.3)+3.))*g;s.em+=dec(inner())*gw*(ru*2.8+.25*g);}
  else s.em+=dec(inner())*gw*2.4;}
 else if(m==39||m==40){                                            // ---- cloth: weave, stains, darned holes and a torn hem (t = pattern value, 1 at the hem)
  float t=vB.a;vec2 u=vX.yz;Mt a;if(uXmQ>.5&&fract(fG.w)>.2)a=mt(m==39?CLOTH:SILK,m==39?6.5:4.,0.);else{a.k=vec3(1.);a.s=vec3(0.);a.rough=.9;a.ao=1.;a.h=.5;}
  vec4 d=dt(vP*1.5),e=dt(vP*6.);float w1=vnoise(vec2(u.x*34.+fA.y*9.,u.y*2.6)),w2=vnoise(vec2(u.x*150.,u.y*7.));s.alb=vA.rgb*mix(vec3(1.),a.k,.8)*(.72+.55*d.b)*(1.-.35*smoothstep(.5,.75,e.b)*smoothstep(.35,.9,t));
  float q=(1.-t)*2.2+(w1-.5)*1.25+(w2-.5)*.35-.10,aa=max(fwidth(q),.03);s.al=t<.35?1.:smoothstep(-aa,aa,q);s.al*=1.-smoothstep(.735,.735+aa,d.b*.6+e.b*.4)*smoothstep(.2,.5,t);
  s.N=bmp(N0,a.s*.8+nz(vP,1.6,.03));s.rough=m==39?.92:.5+.2*d.b;s.ao*=mix(.75,1.,a.ao);s.trans=s.alb*vX.x*(m==39?.5:.7);if(m==40){s.coat=.12;s.coatR=.35;}s.em+=dec(inner())*gw*smoothstep(.55,1.,t);}
 else if(m==41){                                                   // ---- small leaves: x across −1..1 (+ 4·id), y along
  float id=floor(vX.y*.25+.5),x=vX.y-4.*id,y=vX.z,rn=hash12(vec2(id,fA.y*31.)),f=1.-smoothstep(.25,.8,fwidth(y*9.));float ve=abs(fract(y*9.-abs(x)*1.7)-.5);s.alb=vA.rgb*(.72+.5*rn)*mix(vec3(1.),vec3(1.22,1.05,.62),smoothstep(.80,1.,hash12(vec2(id,7.))));
  s.alb*=1.-.20*f*smoothstep(.16,.02,ve);s.alb=mix(s.alb,s.alb*1.45+.02,1.-smoothstep(.03,.09+fwidth(x),abs(x)));s.alb*=.86+.3*dt(vP*9.).b;s.alb=mix(s.alb,vec3(.40,.30,.13),smoothstep(.80,1.,y+abs(x)*.25)*step(.6,rn)*.7);
  s.N=bmp(N0,(Bw*sign(x)*.16+Tw*(ve-.25)*.25*f));s.rough=.48+.2*rn;s.trans=s.alb*vX.x*vec3(1.15,1.25,.55);s.coat=.10;s.coatR=.30;s.em+=dec(inner())*gw*.8;}
 else if(m==42){                                                   // ---- maple leaves: plane coordinates of the leaf, stalk at the origin
  float id=floor(vX.y*.25+.5);vec2 u=vec2(vX.y-4.*id,vX.z);float rn=hash12(vec2(id,fA.y*31.)),r=length(u),an=atan(u.x,u.y),k=an/.74,c=floor(k+.5),d=abs(k-c)*r*.74,w=fwidth(r)+.006;s.alb=mix(vA.rgb,vB.rgb,rn*.9)*(.78+.5*dt(vP*7.).b);
  float se=abs(fract(r*7.-abs(k-c)*2.6)-.5);s.alb*=1.-.22*smoothstep(.14,.02,se)*(1.-smoothstep(.2,.7,fwidth(r*7.)));s.alb=mix(s.alb,s.alb*1.5+vec3(.05,.03,.0),(1.-smoothstep(.012,.012+w*1.4,d))*.8);
  s.alb=mix(s.alb,vec3(.16,.07,.03),smoothstep(.70,1.0,r+.35*(rn-.5))*.6*smoothstep(.4,.6,dt(vP*15.).b+.1));s.N=bmp(N0,Bw*(k-c)*.5);s.rough=.5+.2*rn;s.trans=s.alb*vX.x*vec3(.80,.62,.40);s.coat=.08;s.coatR=.3;
  float hot=smoothstep(.35,1.05,r)*vM.z;s.em+=dec(inner())*mkGl.a*pulse()*(1.+gkOf())*(hot*(.25+rn)*.08+vM.z*(1.-smoothstep(.01,.012+w*1.3,d))*.40);}
 else if(m==43){                                                   // ---- ice: refraction looks into the body, fracture sheets, trapped air, blue absorption
  vec3 rw=refract(-V,N0,.77),rd=toR(rw);float nv=min(abs(dot(N0,V)),1.),Q=mkU.x;vec3 c=vec3(0.),ab=vec3(1.);float D=0.,cl=0.;int n=Q<.5?1:Q<1.5?2:4;float lb=log2(max(gPx*64.,1e-3));      // explicit level: an implicit one in this loop makes D3D run every branch above for every pixel
  for(int i=0;i<n;i++){D+=.028+.03*float(i);vec3 p=vP+rd*D;vec4 a=textureLod(mkD,p*1.45+.3,lb+.54),b=textureLod(mkD,p*5.3,lb+2.41);float fr=(1.-smoothstep(.0,.055+gPx,a.a))*smoothstep(.38,.6,b.b+.08);float bub=smoothstep(.80,.93,textureLod(mkD,p*3.7,lb+1.89).r)*smoothstep(.5,.7,a.b);
   float ml=smoothstep(.52,.80,a.b);c+=ab*(vec3(.80,.92,.98)*(fr*1.5+bub*.6)+vec3(.45,.68,.82)*ml*.22);ab*=mix(vec3(1.),exp(-vec3(4.2,1.30,.62)*(.22+.5*ml)),.75);cl+=fr+ml*.5;}
  c/=.55*float(n)+.45;vec3 bg=xmSkyRefl(rw,.25)*vec3(.55,.80,.92);vec3 A=xmSkyAmb(N0)+dec(uSunC)*sh*(.25+.5*max(dot(-N0,uL)*.5+.5,0.));
  s.em+=(bg*ab*ab*.50+A*dec(mix(vA.rgb,vec3(1.),.10))*c*.30+A*dec(vA.rgb)*.05)*s.ao+dec(inner())*(gw*(1.4+cl*.8)+pow(1.-nv,3.)*.10*mkGl.a);
  float fz=.75*smoothstep(.62,.80,dt(vP*2.1).b*.8+dt(vP*13.).b*.2+vB.a*.5+N0.y*.14-.05);s.alb=vec3(.70,.79,.85)*fz*.62;vec3 mb=nz(vP,3.1,.006)+nz(vP,9.,.002);s.N=bmp(N0,mb);s.rough=mix(.12,.8,fz);s.em*=1.-.6*fz;s.coat=1.;s.coatR=.07;}
 else if(m==44){Mt a=mt(BONE,2.3,0.);vec4 d=dt(vP*4.);s.alb=vA.rgb*a.k*(1.+big*.4);float g=smoothstep(.40,.62,vB.a+(d.b-.5)*.8-(a.h-.5)*.3);s.alb=mix(s.alb,vB.rgb*(.7+.5*a.h),g);s.N=bmp(N0,a.s*1.1);s.rough=mix(a.rough,.85,g);s.ao*=a.ao;s.trans=s.alb*.05;s.coat=.12*(1.-g);s.coatR=.3;s.em+=dec(inner())*gw*2.;}
 else if(m==45||m==49){                                            // ---- plaited straw / hemp rope (uv in metres)
  vec2 u=vX.yz;if(m==45){float a=u.x*62.,b=u.y*62.,ck=step(.5,fract((floor(a)+floor(b))*.5)),x=ck>.5?fract(a):fract(b),f=fdt(.012);float r=1.-pow(abs(x*2.-1.),2.);float rn=hash12(floor(vec2(a,b)));s.alb=vA.rgb*mix(1.,(.55+.6*r)*(.78+.4*rn),f)*(.75+.5*dt(vP*2.).b);s.N=bmp(N0,(ck>.5?Bw:Tw)*(x-.5)*.9*f);s.rough=.8;s.ao*=mix(.9,.55+.45*r,f);float t=vB.a,q=(1.-t)*3.+vnoise(u*vec2(90.,9.))-.35;s.al=t>.7?smoothstep(-.1,.1,q):1.;}
  else{float a=fract(u.y*9.+u.x*18.),r=1.-pow(abs(a*2.-1.),2.),f=fdt(.02);s.alb=vA.rgb*(.6+.55*r*f+.2*(1.-f))*(.75+.5*dt(vP*5.).b);s.N=bmp(N0,Tw*(a-.5)*1.5*f);s.ao*=mix(.85,.45+.55*r,f);s.rough=.92;}s.trans=s.alb*.12;}
 else if(m==46){                                                   // ---- paper talisman: x −1..1, y 0..1 down the strip; seal script in cinnabar
  float id=floor(vX.y*.25+.5);vec2 u=vec2(vX.y-4.*id,vX.z);vec4 d=dt(vP*4.);s.alb=vA.rgb*(.72+.5*d.b)*mix(1.,.62,smoothstep(.55,1.,length(vec2(u.x*.8,u.y*2.-1.))+d.b*.4-.2));
  float aa=fwidth(u.x)*.9+.03,k=1.;k=min(k,max(abs(u.x)-.035,abs(u.y-.52)-.36));for(int i=0;i<5;i++){float y=.16+.15*float(i),w=.30+.28*hash12(vec2(float(i),id+2.));k=min(k,max(abs(u.x)-w,abs(u.y-y-.05*u.x*u.x+.02*sin(u.x*9.+float(i)*2.))-.012));}
  k=min(k,abs(length(vec2(u.x,(u.y-.86)*2.2))-.20)-.03);float ink=1.-smoothstep(-.01,aa*.5+.015,k);s.alb=mix(s.alb,vB.rgb*(.8+.4*d.b),ink*.88);s.em+=dec(inner())*ink*gw*2.5;s.rough=.88;s.trans=s.alb*.45*(1.-ink*.7);s.N=bmp(N0,nz(vP,3.,.02));float q=1.-u.y+(vnoise(vec2(u.x*6.,id))-.7)*.16;s.al=u.y>.8?smoothstep(-.02,.02,q):1.;}
 else if(m==47){                                                   // ---- lamellar: rows of small plates laced with cord; u = plates, v = rows
  vec2 u=vX.yz;float rw=floor(u.y),f=u.y-rw,col=floor(u.x+.5*mod(rw,2.)),x=fract(u.x+.5*mod(rw,2.))-.5;float w=max(fwidth(u.x),fwidth(u.y)),fd=1.-smoothstep(.25,.7,w),rn=hash12(vec2(col,rw+7.));
  vec2 b=vec2(abs(x)-.40,abs(f-.5)-.40);float e=length(max(b,0.))+min(max(b.x,b.y),0.)-.06;float pl=1.-smoothstep(-.02,.03+w,e),rim=smoothstep(-.16,-.02,e)*pl;
  Mt a=mt(IRON,1.9,rn);float rust=smoothstep(.45,.7,dt(vP*2.7).b*.6+rn*.35+(1.-f)*.18);vec3 c=mix(vA.rgb*a.k*(.75+.5*rn),vec3(.30,.17,.11)*(.7+.6*a.h),rust*.34);
  float cd=max(1.-smoothstep(.05,.075+w,abs(abs(x)-.16)),0.)*smoothstep(.60,.64,f)*(1.-smoothstep(.93,.97,f));s.alb=mix(vA.rgb*.12,c,pl);s.alb=mix(s.alb,vB.rgb*(.7+.5*dt(vP*20.).b),cd);s.alb=mix(vA.rgb*.72,s.alb,fd);
  vec3 sl=(Bw*sign(x)*step(b.y,b.x)+Tw*sign(f-.5)*step(b.x,b.y))*rim*1.1+Tw*(-.30)+Bw*(rn-.5)*.12;s.N=bmp(N0,sl*fd+a.s*.7);s.metal=.85*pl*(1.-rust)*(1.-cd);s.rough=mix(.95,mix(.36+.3*rn,.88,rust),pl*(1.-cd));s.ao*=mix(.8,mix(.35,mix(.62,1.,smoothstep(1.,.55,f)),pl),fd);s.em+=dec(inner())*gw*(1.-pl)*2.;}
 else if(m==54){vec4 d=dt(vP*9.),e=dt(vP*2.3);s.alb=mix(vA.rgb,vB.rgb,vB.a)*(.93+.14*e.b);s.alb*=mix(vec3(1.),vec3(1.015,.985,.98),smoothstep(.45,.7,d.b));s.N=bmp(N0,nz(vP,26.,.0003)*fdt(.006));s.rough=clamp(vM.w+(d.b-.5)*.05,.08,.9);s.trans=s.alb*vX.x*vec3(.26,.14,.10);s.coat=vM.w<.3?.9:.10;s.coatR=vM.w<.3?.06:.38;s.em+=dec(vA.rgb)*vM.z*(1.3+.5*gkOf())*(.8+.4*d.b);}      // ---- skin, eyes, lips: colour from the paint, ramp t = second colour
 else if(m==55){                                                   // ---- [modi] pool water that has taken the shape of cloth (血相): u, v in metres (u around, v down the fall), t = 1 at the hem. Long smooth folds only, no blotches: light runs UP them; the hem breaks into drops
  float T=uTime,t=vB.a;vec2 u=vX.yz;float sd=fA.y*9.,w1=(vnoise(vec2(u.x*1.1+sd,u.y*.5-T*.10))-.5)*.5;vec2 k1=vec2(3.4,.20),k2=vec2(8.5,.34),o1=vec2(sd,T*.12),o2=vec2(sd+4.,T*.24);float ux=u.x+w1*.35,e=.03;
  float f0=vnoise(vec2(ux,u.y)*k1+o1)*.7+vnoise(vec2(ux,u.y)*k2+o2)*.3,f1=vnoise(vec2(ux+e,u.y)*k1+o1)*.7+vnoise(vec2(ux+e,u.y)*k2+o2)*.3;
  s.N=bmp(N0,-normalize(cross(N0,vec3(0.,1.,0.))+1e-4)*(f1-f0)/e*.24*fdt(.12));float nv=min(abs(dot(s.N,V)),1.),fr=pow(1.-nv,3.);
  float dp=smoothstep(.30,.68,f0);s.alb=mix(vA.rgb,vB.rgb,clamp(t*t*.75+dp*.16,0.,1.))*mix(.42,1.12,dp);s.rough=.20;s.trans=s.alb*vX.x*.8*vec3(1.,.55,.58);s.coat=.9;s.coatR=.07;s.ao*=mix(.62,1.,dp);
  vec3 li=dec(inner()),rv=reflect(-V,s.N);float wet=pow(max(rv.y,0.),9.)*.16+pow(max(1.-abs(rv.y-.28)*5.,0.),3.)*.07,g2=vnoise(vec2(u.x*2.1+sd,u.y*.42+T*.45)),
   ln=pow(max(1.-abs(fract(ux*2.6+g2*.5)-.5)*9.,0.),2.)*smoothstep(.52,.86,g2)*fdt(.06);      // wet: lamps seen in the folds; ln: a few threads of light that climb
  s.em+=li*(wet+fr*(.10+.16*t)+ln*(.16+.5*gw))*(.7+.4*gkOf())+li*gw*(fr*.75+.10*dp);
  float q=(1.-t)*2.7+(vnoise(vec2(u.x*5.+sd,u.y*1.1+T*.35))-.5)*1.5-.05,aa=max(fwidth(q),.04);s.al=t<.45?1.:smoothstep(-aa,aa,q);float ho=smoothstep(.34,.0,q)*step(.45,t);s.em+=li*ho*.16*(.7+.4*gkOf());}
 else if(m==48){float n=dt(vP*3.-vec3(0.,uTime*.12,0.)).b;s.alb=vec3(.02);s.em+=dec(mix(vA.rgb,vec3(1.),.18+.35*pow(abs(dot(N0,V)),2.)))*(.5+gw)*(.7+.7*n)*1.7;s.rough=.4;}
 else if(m==50){Mt a=mt(LACQUER,2.,0.);vec4 d=dt(vP*3.3+.4);float wr=smoothstep(.45,.62,vB.a+(d.b-.5)*.8);s.alb=mix(vA.rgb*(.7+.3*a.k),vB.rgb*(.6+.6*d.b),wr);s.N=bmp(N0,a.s*.8);s.rough=mix(.36,.8,wr);s.ao*=a.ao;s.coat=.35*(1.-wr);s.coatR=.18;}
 return s;}
#ifndef GHOST
${XX.npcFace.GLSL}
void main(){
 if(vW.y<uClipY)discard;float ed=0.;if(fA.w>0.){float n=dt(vP*2.1/max(1.,mkU.y)+fA.y).b*.7+dt(vP*6.3/max(1.,mkU.y)).r*.3,t=fA.w*1.12-.06;if(n<t)discard;ed=1.-smoothstep(t,t+.045,n);}
 V=normalize(uCam-vW);N0=normalize(vN);R0=normalize(vR+1e-6);int m=int(fG.w);bool thinM=(m>=39&&m<=42)||m==45||m==46||m==55;if(thinM&&dot(N0,V)<0.){N0=-N0;R0=-R0;}
 Tr=vC-R0*dot(vC,R0)+vec3(1e-4,2e-4,0.);Tr=normalize(Tr-R0*dot(Tr,R0));Br=cross(R0,Tr);Tw=vT-N0*dot(vT,N0)+vec3(1e-4,2e-4,0.);Tw=normalize(Tw-N0*dot(Tw,N0));Bw=cross(N0,Tw);gPx=length(fwidth(vP))*.7;
 bool skin=m==54&&mkU.w>.5&&vM.z<.002;float sh=treeSh1(skin?nfAt(vW):vW,thinM&&dot(N0,uL)<0.?-N0:N0);Sf s=surf(sh);if(s.al<(mkU.w>.5?.5:.04))discard;
 vec3 alb=s.alb*(.93+.14*fract(fA.y*7.13));vec3 tc=fB.rgb/max(dot(fB.rgb,vec3(.33)),.2);float lum=dot(alb,vec3(.3,.55,.15));alb=lum+(alb-lum)*fC.x;alb*=mix(vec3(1.),tc,max(fB.w,0.)*.34);float fz=frOf();if(fz>0.)alb=mix(alb,vec3(.62,.78,.88),fz*.75);
 vec3 lin=skin?dec(nfLamp(nfSkin(alb,s.N,V,vR.z,sh,s.ao),vW,s.N)):s.trans.r+s.trans.g+s.trans.b>.001?dec(xmLightT(alb,s.N,V,vW,s.rough,s.ao,sh,s.trans)):dec(xmLight(alb,s.N,V,vW,s.rough,s.metal,s.ao,sh));
 if(s.coat>0.&&!skin)lin+=dec(xmLight(vec3(0.),normalize(mix(s.N,N0,m==43?.35:.5)),V,vW,s.coatR,0.,s.ao,sh))*s.coat;lin+=s.em;
 float fre=pow(1.-clamp(dot(N0,V),0.,1.),3.),pu=.72+.28*sin(uTime*2.6+fA.y*20.);vec3 aur=dec(fD.rgb);
 if(fC.y>.03){vec4 w4=dt(vP*1.9+fA.y),vn=dt(vP*.42+(w4.b-.5)*.10+fA.y);float vw=.05+gPx*2.2,vv=smoothstep(vw,vw*.25,vn.a)+.22*smoothstep(vw*4.,0.,vn.a);vv*=min(1.,.06/vw)*smoothstep(.44,.60,dt(vP*.55+.4+fA.y).b);lin+=aur*vv*min(fC.y,.5)*4.5*pu;}
 if(fC.z!=0.)lin+=(fC.z>0.?vec3(1.,.62,.18):vec3(.55,.28,1.))*fre*abs(fC.z)*.16*pu;
 if(fz>0.){vec4 ic=dt(vP*2.7);lin=mix(lin,dec(xmLight(vec3(.72,.86,.95),normalize(N0+(vec3(ic.b,ic.r,ic.g)-.5)*.5),V,vW,.12,0.,s.ao,sh))*1.15,fz*(.35+.4*ic.b));lin+=vec3(.25,.42,.55)*fre*fz;}
 lin=mix(lin,vec3(1.35,1.12,.92),fA.z*(.30+.55*fre));lin+=mix(vec3(.75,.5,1.),aur,fD.r>1.3?1.:.5)*ed*2.2;
 o=vec4(fog(enc(lin),vW),mkU.w>.5?(skin?uLkMark:1.):s.al);}
#endif`;

// ---- spirit volumes: a hull (unit sphere stretched to mkVr around mkVc) whose inside is raymarched through the 64³ detail volume ----
const VVS = `uniform vec4 mkU;uniform vec3 mkVc;uniform vec3 mkVr;out vec3 vW;out vec3 vP;out vec3 vN;out vec4 vA;out vec4 vX;flat out vec3 vCr;flat out vec3 vUp;flat out vec4 fA;flat out vec4 fB;flat out vec4 fC;flat out vec4 fD;flat out vec4 fG;
void main(){vec4 a,b,c;mkSkin(a,b,c);vec4 p=vec4(aP,1.);vec3 w=vec3(dot(a,p),dot(b,p),dot(c,p));mat3 R=transpose(mat3(a.xyz,b.xyz,c.xyz));float k=1./max(dot(R[1],R[1]),1e-8);
 vW=w;vP=aP;vN=normalize(R*aN.xyz+1e-6);vA=vec4(aA.rgb,aM.z);vX=vec4(aT.w,aU,aX.z);vCr=(transpose(R)*(uCam-vec3(a.w,b.w,c.w)))*k;vUp=vec3(R[1].y,0.,0.);fA=iA;fB=iB;fC=iC;fD=iD;fG=vec4(0.,0.,0.,floor(aM.y*255.+.5));gl_Position=uVP*vec4(w,1.);}`;
const VFS = `precision highp sampler3D;
in vec3 vW;in vec3 vP;in vec3 vN;in vec4 vA;in vec4 vX;flat in vec3 vCr;flat in vec3 vUp;flat in vec4 fA;flat in vec4 fB;flat in vec4 fC;flat in vec4 fD;flat in vec4 fG;out vec4 o;
uniform highp sampler3D mkD;uniform highp sampler2D uSceneD;uniform vec4 mkU;uniform vec3 mkVc;uniform vec3 mkVr;uniform vec4 mkVk;uniform vec3 mkC0;uniform vec3 mkC1;uniform vec3 mkC2;
float lz(float z){float n=.08,f=5000.;return 2.*n*f/(f+n-(z*2.-1.)*(f-n));}
float gL;                                                           // level of mkD at scale 1, set in main: an implicit one inside the march is undefined after continue / break
float dens(vec3 p,float t,float k,out float heat){                  // p in the unit sphere, y up; heat 0 rim .. 1 core
 int kd=int(mkVk.x);float y=p.y*.5+.5;vec3 q=p*mkVr;float n,r,R;
 if(kd==1){                                                        // flame: wide low belly, tongues torn upwards
  vec3 f=q*mkVk.z-vec3(0.,t*mkVk.w,0.);n=textureLod(mkD,f*vec3(1.,.55,1.),gL).b*.62+textureLod(mkD,f*vec3(2.3,1.2,2.3)+.3,gL+1.2).b*.38;p.xz+=(vec2(textureLod(mkD,f*.5+.1,gL-1.).b,textureLod(mkD,f*.5+.6,gL-1.).b)-.5)*.55*y;
  R=.62*pow(max(1.-y,0.),.62)*smoothstep(-.04,.22,y)+.02;r=length(p.xz);float d=(R-r)/max(R,.12);d+=(n-.5)*(1.2+2.2*y);heat=clamp(d*1.1+.12-y*.35,0.,1.);return smoothstep(.02,.55,d);}
 if(kd==2){                                                        // frost: a slow veil that sinks and trails
  float a=t*.22+p.y*1.4;p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;vec3 f=vec3(p.x*mkVr.x,q.y+t*mkVk.w,p.z*mkVr.z)*mkVk.z;n=textureLod(mkD,f*vec3(1.,.6,1.),gL).b*.6+textureLod(mkD,f*2.3+.3,gL+1.2).b*.4;
  R=mix(.16,.86,smoothstep(0.,.62,y))*sqrt(max(1.-pow(max(y-.55,0.)/.45,2.),0.));r=length(p.xz);float d=1.-r/max(R,.05);heat=clamp(d,0.,1.);return smoothstep(.40,.86,n+d*.42-.18)*smoothstep(0.,.25,d)*smoothstep(0.,.12,y);}
 float a=t*.35-y*2.6;vec2 z=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;vec3 f=vec3(z.x*mkVr.x,q.y-t*mkVk.w,z.y*mkVr.z)*mkVk.z;n=textureLod(mkD,f*vec3(1.,.38,1.),gL).b*.62+textureLod(mkD,f*vec3(2.1,.8,2.1)+.3,gL+1.07).b*.38;   // 3: spirit smoke rising out of the ground into a garment
 R=mix(.95,.40,smoothstep(.0,.75,y));r=length(p.xz);float d=1.-r/R;heat=clamp(1.-abs(d-.25)*2.2,0.,1.);return smoothstep(.44,.82,n+d*.30-.06)*smoothstep(0.,.3,d)*smoothstep(1.,.62,y)*smoothstep(0.,.10,y);}
void main(){
 float pw=length(fwidth(vP));vec3 V=normalize(uCam-vW);float sd=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r),zf=lz(gl_FragCoord.z);vec3 tint=mix(vec3(1.),fD.rgb/max(max(fD.r,max(fD.g,fD.b)),.2),step(.001,abs(fB.w))*(fB.w<0.?0.:.55));vec3 rep=fD.rgb*fD.rgb;float gk=1.+floor(fC.w)*.01,dis=1.-fA.w;
 if(fG.w>60.5){if(zf>sd)discard;float nv=min(abs(dot(normalize(vN),V)),1.),e=pow(1.-nv,1.6)*.6+.4*(1.-smoothstep(.1,.95,abs(vX.y)));vec3 c=vA.rgb*vA.rgb*tint;if(fB.w<0.)c=mix(c,rep,.8);float n=texture(mkD,vP*1.7-vec3(0.,uTime*.25,0.)).b;c*=e*vA.a*gk*(.4+1.1*n)*dis;o=vec4(sqrt(c)*.9,0.);o.rgb=fog(o.rgb,vW)-fog(vec3(0.),vW);o.rgb=max(o.rgb,vec3(0.));return;}
 vec3 ro=(vCr-mkVc)/mkVr,rd=(vP-vCr)/mkVr;float a=dot(rd,rd),b=dot(ro,rd),D=b*b-a*(dot(ro,ro)-1.);if(D<=0.)discard;D=sqrt(D);float t0=max((-b-D)/a,0.),t1=min((-b+D)/a,sd/zf);if(t1<=t0)discard;
 gL=log2(max(pw*45.*mkVk.z,1e-3));
 int N=mkU.x<.5?5:mkU.x<1.5?9:mkU.x<2.5?14:18;float ds=(t1-t0)/float(N),L=ds*length(vP-vCr),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.4+.3;float T=1.;vec3 c=vec3(0.);float tm=uTime+fA.y*17.;
 vec3 amb=uAmb*uAmb+uSunC*uSunC*.35;
 for(int i=0;i<N;i++){vec3 p=ro+rd*(t0+(float(i)+j)*ds);float h,d=dens(p,tm,0.,h);if(d<.003)continue;d*=mkVk.y*(mkVk.x>2.5?smoothstep(1.,.45,length(p)):1.);float x=exp(-d*L);vec3 e=h<.5?mix(mkC2,mkC1,h*2.):mix(mkC1,mkC0,h*2.-1.);e=e*e*tint;if(fB.w<0.)e=mix(e,rep*dot(e,vec3(.4)),.75);
  e=int(mkVk.x)==1?e*(.95+1.15*h*h):e*amb*1.5+e*.35*gk;c+=T*(1.-x)*e*(int(mkVk.x)==1?gk:1.);T*=x;if(T<.03)break;}
 float al=(1.-T)*(int(mkVk.x)==1?.78:.92)*dis;c*=dis;vec3 col=sqrt(max(c,0.));if(al>.002){vec3 u=col/max(1.-T,.02);col=fog(min(u,vec3(1.6)),vW)*(1.-T)*dis;}else col=vec3(0.);o=vec4(col,al);}`;

const DGR = new Float32Array(64 * 3);
let pS = null, pV = null;
(XX.warm = XX.warm || []).push(() => [[IO.SKIN + VS, FS()], [IO.SKIN + VVS, VFS]]);   // [boot]
function build() {
  pS = program(IO.SKIN + VS, FS(), 'mkMats'); pV = program(IO.SKIN + VVS, VFS, 'mkVolume');
  for (const p of [pS, pV]) { gl.useProgram(p); gl.uniform1i(p.u('mkD'), IO.DU); gl.uniform1i(p.u('mkB'), IO.BU); }
}
function use(p) { gl.useProgram(p); setCommon(p); IO.bindTex(); }
function uni(p, b) {
  const M = b.M, D = M.def, V = D.variants && D.variants[b.key]; gl.uniform4f(p.u('mkU'), G.q, D.fade || 1, 1, D.folk ? 1 : 0);      // w：活人的皮膚，和鎮上的人同一種膚光（nfSkin）
  let l = p.u('mkGr[0]') || p.u('mkGr'); if (l) { let a = M.grain; if (!a) { a = M.grain = new Float32Array(64 * 3); M.b.bones.forEach((x, i) => { const f = norm3(x.grain || x.flow || [0, 1, 0]); a[i * 3] = f[0]; a[i * 3 + 1] = f[1]; a[i * 3 + 2] = f[2]; }); } gl.uniform3fv(l, a); }
  if (l = p.u('mkGl')) { const g = V && V.glow || D.glow || [0, 0, 0, 0]; gl.uniform4f(l, g[0], g[1], g[2], g[3] == null ? 1 : g[3]); }
  if (l = p.u('mkVc')) { const v = Object.assign({}, D.vol, V && V.vol); gl.uniform3fv(l, v.c || [0, 0, 0]); gl.uniform3fv(p.u('mkVr'), v.r || [1, 1, 1]); gl.uniform4f(p.u('mkVk'), v.kind || 1, v.dens || 3, v.freq || 1, v.speed || .5); gl.uniform3fv(p.u('mkC0'), v.c0 || [1, 1, 1]); gl.uniform3fv(p.u('mkC1'), v.c1 || [1, 1, 1]); gl.uniform3fv(p.u('mkC2'), v.c2 || [1, 1, 1]); }
}
KIT.matDraw = function (refl) {
  // people (folk) write the picture's alpha: it carries the skin mark (36-post keeps its grey shade off faces). A mark of .97 must not thin out the samples, so alpha to coverage is off for them
  const ms = !refl && gl.isEnabled(gl.SAMPLE_ALPHA_TO_COVERAGE); let on = false, fk = false; for (let i = 0; i < IO.n; i++) { const b = IO.BA[i]; if (!b.main || !b.M.def.mats) continue; if (!on) { on = true; use(pS); }
    const f = !refl && !!b.M.def.folk; if (f !== fk) { fk = f; gl.colorMask(true, true, true, f); if (ms) f ? gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE) : gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); } IO.ready(b); IO.inst(b, 1); uni(pS, b); IO.go(b, b.M.lods[refl ? max(1, b.lod) : b.lod].solid, b.n); }
  if (fk) { gl.colorMask(true, true, true, false); if (ms) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
};
KIT.matGhosts = function () {
  let on = false; for (let i = 0; i < IO.n; i++) {
    const b = IO.BA[i]; if (!b.main || !b.M.def.mats) continue; const r = b.M.lods[b.lod].ghost; if (!r[1]) continue;
    if (!on) { on = true; use(pV); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); } IO.ready(b); IO.inst(b, 1); uni(pV, b); IO.go(b, r, b.n);
  }
  if (on) { gl.disable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); }
};
// per-creature extras of this shader: st.gk = brighter inner light (0..5), st.gc = its colour (phases of a boss)
KIT.matInst = function (I, st) { I[11] = (I[11] > 0 ? .85 : 0) + Math.floor(clamp(st.gk || 0, 0, 5) * 100); if (st.gc) { I[12] = st.gc[0]; I[13] = st.gc[1]; I[14] = st.gc[2]; I[7] = -1; } };
if (XX.onReady) XX.onReady(function mobMats() { if (KIT.off || G.fail || !G.ok) return; try { build(); } catch (e) { for (const k in KIT.defs) if (KIT.defs[k].mats) KIT.errors[k] = e; KIT.matDraw = KIT.matGhosts = null; if (XX.logErr) XX.logErr('mobMats.gl', e); } }, 'mobMats');
// lazy bodies are built when a creature of that kind appears anywhere (spawns are at least 20 m away)
if (XX.on) XX.on('enemySpawn', e => { if (e && e.T && KIT.defs[e.T.model] && !KIT.models[e.T.model]) KIT.want(e.T.model); });

// … and, when nothing else is waiting, one after another in the background of a running game (not on the lowest quality)
// (a body somebody is waiting to see gets 6 ms per frame instead of 3.5)
let nx = 0, bg = '', b0 = 0; if (XX.reg) XX.reg('tick', function mobPrewarm() { b0 = b0 || KIT.budget; KIT.budget = (KIT.job || KIT.queue.length) && (!KIT.has(bg) || KIT.models[bg] || KIT.queue.length) && XX.time > 5 ? 6 : b0; if (KIT.job || KIT.queue.length || KIT.tasks.length || (XX.frame & 15) || XX.time < nx || !G.ok || (typeof qName === 'string' && qName === 'low')) return; for (const n in KIT.defs) if (KIT.defs[n].lazy && !KIT.defs[n].onCall && !KIT.models[n] && !KIT.errors[n]) { nx = XX.time + 6; KIT.want(bg = n); return; } nx = 1e12; }, 'mobPrewarm');

// ===============================================================================================================
// AUTHORING HELPERS (added to Body)
// ===============================================================================================================
const BP = KIT.Body.prototype;
// boulder: a convex block cut by n random planes, edges rounded by `bev`; r = half sizes. Same seed = same stone
BP.rock = function (bone, c, r, seed, o) {
  o = o || {}; const rd = rng(seed), n = o.n || 13, N = [], D = [], m = new Float64Array(9), q = o.rot || [0, 0, 0], bev = o.bev || min(r[0], r[1], r[2]) * .10; eul(q[0], q[1], q[2], m);
  for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, a = i * 2.39996 + rd() * .9, s = sqrt(1 - y * y); let v = norm3([cos(a) * s + (rd() - .5) * .35, y + (rd() - .5) * .35, sin(a) * s + (rd() - .5) * .35]); if (o.boxy) v = norm3(v.map(x => Math.sign(x) * Math.pow(abs(x), 1 + o.boxy))); const k = [v[0] / r[0], v[1] / r[1], v[2] / r[2]], l = len3(k), w = [k[0] / l, k[1] / l, k[2] / l]; N.push(m[0] * w[0] + m[1] * w[1] + m[2] * w[2], m[3] * w[0] + m[4] * w[1] + m[5] * w[2], m[6] * w[0] + m[7] * w[1] + m[8] * w[2]); D.push((.76 + .22 * rd()) / l); }
  const cx = c[0], cy = c[1], cz = c[2];
  if (o.cast) { const mr = min(r[0], r[1], r[2]), q4 = o.cast; return this.sdf(bone, c, max(r[0], r[1], r[2]) * 1.4, (x, y, z) => { x -= cx; y -= cy; z -= cz; const u = (m[0] * x + m[3] * y + m[6] * z) / r[0], v = (m[1] * x + m[4] * y + m[7] * z) / r[1], w = (m[2] * x + m[5] * y + m[8] * z) / r[2], a = u * u, e = v * v, g = w * w, k = sqrt(sqrt(a * a + e * e + g * g)); return (k - 1) * mr - q4 * (max(0, 1 - abs(abs(v) - .60) / .10) + .6 * max(0, 1 - abs(abs(v) - .36) / .05)) * sst(.3, .8, k); }, o); }      // cast metal: a swelling block with two raised bands
  const f = (x, y, z) => { x -= cx; y -= cy; z -= cz; let d = -1e9; for (let i = 0; i < n; i++) { const e = N[i * 3] * x + N[i * 3 + 1] * y + N[i * 3 + 2] * z - D[i]; let h = bev - abs(d - e); if (h <= 0) d = d > e ? d : e; else { h /= bev; d = (d > e ? d : e) + h * h * h * bev / 6; } } return d; };
  return this.sdf(bone, c, max(r[0], r[1], r[2]) * 1.05, f, o);
};
const lb = (b, n, s) => { const i = b.bi[n + (s < 0 ? 'R' : 'L')]; return i == null ? bi(b, n) : i; }, lf = (q, v) => q.s < 0 ? [-v[0], v[1], v[2]] : v;      // q.s: leaf lists collected inside mirror() keep their side
const bi = (b, n) => typeof n === 'number' ? n : b._b(n)[0];
// parametric sheet or tube: fn(u, v) → point; o.bw(u, v) → [boneA, boneB, w]; o.uv(u, v) → metres; o.t(u, v) 0..1 (colour ramp, hem); thin sheets are lit on both sides
BP.surf = function (nu, nv, fn, o) {
  const h = this._h(o, { mode: 'weave', trans: .5, rough: .9, ao: false, tip: 1 }), b = this, e = .004, bw = o.bw || (() => [o.bone, o.bone, 0]), uv = o.uv || ((u, v) => [u, v]), tt = o.t || ((u, v) => v);
  const mk = (nu, nv, I) => {
    const base = h.P.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, p = b._p(fn(u, v)), a = b._p(fn(u + e, v)), a0 = b._p(fn(u - e, v)), c = b._p(fn(u, v + e)), c0 = b._p(fn(u, v - e)), dv = sub3(c, c0); let N = cross3(dv, sub3(a, a0)); if (b.s < 0) N = [-N[0], -N[1], -N[2]]; N = norm3(N); if (o.flip) N = [-N[0], -N[1], -N[2]];
      h.P.push(p[0], p[1], p[2]); h.N.push(N[0], N[1], N[2]); h.T.push(...norm3(dv)); h.C.push(clamp(tt(u, v), 0, 1)); h.U.push(...uv(u, v)); const w = bw(u, v); h.B.push(bi(b, w[0]), bi(b, w[1]), clamp(w[2] || 0, 0, 1));
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, c = a + nv + 1; I.push(a, a + 1, c + 1, a, c + 1, c); }
  }; mk(nu, nv, h.I); h.I1 = []; mk(max(2, nu >> 1), max(1, nv >> 1), h.I1); if (this.far2 && h.o.lod > 1 && nu * nv > 20) { h.I2 = []; mk(nu > 7 ? max(4, Math.round(nu * .34)) : max(1, nu >> 2), max(2, Math.round(nv * .3)), h.I2); } return this;      // [demon-folk] b.far2：遠景再粗一級
};
// tube with uv in metres and any cross-section: pts, radii (number or [rx, rz] along the spline), bones along the length — staffs, twigs, ropes, vines, horns
BP.pole = function (bones, pts, radii, o) {
  o = o || {}; const P = pts, m = pts.length - 1, bn = (Array.isArray(bones) ? bones : [bones]).map(x => bi(this, x)), nb = bn.length; let L = 0; for (let i = 0; i < m; i++) L += len3(sub3(P[i + 1], P[i])); let up = o.up || null;
  const F = []; const S = 24; for (let i = 0; i <= S; i++) { const d = norm3(sub3(spl(P, min(1, i / S + .01) * m), spl(P, max(0, i / S - .01) * m))); if (!up) up = abs(d[1]) < .9 ? [0, 1, 0] : [0, 0, 1]; const x = norm3(cross3(up, d)), y = norm3(cross3(d, x)); up = y; F.push([x, y]); }
  const vm = o.vmap || (v => v), at = (u, v) => { v = vm(v); const t = clamp(v, 0, 1), c = spl(P, t * m), k = min(S, max(0, t * S)), i = min(S - 1, Math.floor(k)), f = k - i, X = norm3(mix3(F[i][0], F[i + 1][0], f)), Y = norm3(mix3(F[i][1], F[i + 1][1], f)), r = spl(radii, t * (radii.length - 1)), a = u * TAU, w = o.knob ? 1 + o.knob * (noise3(cos(a) * 1.3 + 5, t * L * (o.kf || 9), sin(a) * 1.3 + (o.seed || 0)) - .5) : 1, ex = v < 0 || v > 1 ? v - t : 0, d = ex ? norm3(cross3(X, Y)) : null, p = [c[0] + (X[0] * cos(a) + Y[0] * sin(a)) * r * w, c[1] + (X[1] * cos(a) + Y[1] * sin(a)) * r * w, c[2] + (X[2] * cos(a) + Y[2] * sin(a)) * r * w]; return ex ? add3(p, d, ex * L) : p; };
  const R0 = typeof radii[0] === 'number' ? max(...radii) : .02;
  return this.surf(o.sides || 7, o.seg || max(3, m * 3), at, Object.assign({ mode: 'bark', trans: 0, flip: true, tip: o.mode === 'rope' ? 1 : 0, uv: o.mode === 'rope' ? (u, v) => [u * max(1, Math.round(TAU * R0 * 18)) / 18, v * L] : (u, v) => [u * TAU * R0, v * L], t: (u, v) => v, bw: (u, v) => { const x = clamp(vm(v), 0, 1) * (nb - 1), i = min(max(0, nb - 2), Math.floor(x)); return nb < 2 ? [bn[0], bn[0], 0] : [bn[i], bn[i + 1], x - i]; } }, o));
};
// jointed bamboo: n internodes with raised nodes between them (vertices sit on the ridges)
const NV = [[0, 1.17], [.025, 1.13], [.045, .96], [.10, 1], [.5, .985], [.90, 1], [.965, .97], [.985, 1.12]];
BP.cane = function (bones, pts, r0, r1, n, o) {
  const m = NV.length, q = 48, V = [], K = []; for (let i = 0; i < n; i++) for (const [t, k] of NV) { V.push((i + t) / n); K.push(k * (r0 + (r1 - r0) * (i + t) / n)); } V.push(1); K.push(1.12 * r1); const N = n * m, R = []; for (let i = 0; i <= n * q; i++) { const v = i / (n * q); let j = 0; while (j < N - 1 && V[j + 1] < v) j++; const f = clamp((v - V[j]) / (V[j + 1] - V[j]), 0, 1); R.push(K[j] + (K[j + 1] - K[j]) * f); }
  return this.pole(bones, pts, R, Object.assign({ mode: 'cane', rough: .35, seg: N, sides: 10, vmap: v => { if (v < 0 || v > 1) return v; const x = v * N, i = min(N - 1, Math.floor(x)); return V[i] + (V[i + 1] - V[i]) * (x - i); } }, o));
};
// hanging cloth, straw or lamellar skirt round an upright axis: q = {bones, c: [x, y, z] top centre, a: [from, to] angle (0 = front, + = left), r0: [rx, rz] top, r1 bottom, len, folds, deep, hem}
BP.drape = function (q, o) {
  const [a0, a1] = q.a, w = (q.r0[0] + q.r1[0] + q.r0[1] + q.r1[1]) / 4 * abs(a1 - a0), N = q.bones.length, sd = q.seed || 0, fl = q.folds || 3, dp = q.deep == null ? .10 : q.deep;
  return this.surf(q.nu || 8, q.nv || 7, (u, v) => { const a = a0 + (a1 - a0) * u, f = 1 + dp * v * (sin(u * fl * TAU + sd * 3 + v * .8) * .7 + sin(u * fl * TAU * 1.7 + sd) * .3), e = Math.pow(v, q.pow || .8), rx = (q.r0[0] + (q.r1[0] - q.r0[0]) * e) * f, rz = (q.r0[1] + (q.r1[1] - q.r0[1]) * e) * f, l = q.len * (1 + (q.hem == null ? .12 : q.hem) * (noise3(u * 5 + sd * 7, sd, .5) - .5) * 2); return [q.c[0] + sin(a) * rx, q.c[1] - v * l, q.c[2] + cos(a) * rz]; },
    Object.assign({ mode: 'weave', col: [.3, .26, .22], uv: q.uv || ((u, v) => [u * w, v * q.len]), bw: (u, v) => { const x = clamp(v * (q.bk || 1), 0, 1) * (N - 1), i = min(max(0, N - 2), Math.floor(x)); return N < 2 ? [q.bones[0], q.bones[0], 0] : [q.bones[i], q.bones[i + 1], x - i]; } }, o));
};
// many small leaves in one part: L = [{b: bone (or [a, b, w]), p, d: direction, n: upper side, l: length, w: half width, t: 0 dark … 1 light, f: fold, c: droop}]
BP.leaves = function (L, o) {
  const h = this._h(o, { mode: 'blatt', trans: .8, rough: .5, ao: false, lod: 2 }); let id = 0; h.I1 = [];
  for (const q of L) {
    const p = this._p(lf(q, q.p)), d = norm3(this._d(lf(q, q.d))), n0 = this._d(lf(q, q.n || [0, 1, 0])), s = norm3(cross3(d, n0)), n = cross3(s, d), l = q.l * this.q, w = q.w * this.q, f = q.f == null ? .35 : q.f, c = q.c == null ? .25 : q.c, B = Array.isArray(q.b) ? [lb(this, q.b[0], q.s), lb(this, q.b[1], q.s), q.b[2]] : [lb(this, q.b, q.s), lb(this, q.b, q.s), 0], base = h.P.length / 3; id++;
    const pt = (x, y, k) => { const wd = (y <= 0 || y >= 1 ? 0 : sin(PI * Math.pow(y, .72))) * w * (k || 1), y1 = y * l, dr = -c * l * y * y + abs(x) * wd * f; h.P.push(p[0] + d[0] * y1 + s[0] * x * wd + n[0] * dr, p[1] + d[1] * y1 + s[1] * x * wd + n[1] * dr, p[2] + d[2] * y1 + s[2] * x * wd + n[2] * dr); const nn = norm3([n[0] - s[0] * x * f + d[0] * c * y * 2, n[1] - s[1] * x * f + d[1] * c * y * 2, n[2] - s[2] * x * f + d[2] * c * y * 2]); h.N.push(...nn); h.T.push(...d); h.C.push(q.t == null ? .5 : clamp(q.t, 0, 1)); h.U.push(x + 4 * id, y); h.B.push(...B); };
    pt(0, 0); pt(-1, .34); pt(0, .34); pt(1, .34); pt(-1, .70); pt(0, .70); pt(1, .70); pt(0, 1); const T = [[0, 1, 2], [0, 2, 3], [1, 4, 5], [1, 5, 2], [2, 5, 6], [2, 6, 3], [4, 7, 5], [5, 7, 6]]; for (const t of T) h.I.push(base + t[0], base + t[1], base + t[2]);
    if (id % 2) { const e = h.P.length / 3; pt(0, 0); pt(-1, .5, 1.5); pt(1, .5, 1.5); pt(0, 1); h.I1.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); }
  } return this;
};
// maple leaves, five to seven lobes; same list as leaves(), l = size, no w
const MO = []; { const lobe = [[0, 1.0], [.74, .92], [1.48, .70], [2.2, .42]]; const pts = []; for (let i = 0; i < 4; i++) { const [a, r] = lobe[i]; if (i) pts.push([a - .37, .40 * (i > 2 ? .8 : 1)]); pts.push([a - .13, r * .62], [a - .06, r * .66], [a, r], [a + .06, r * .66], [a + .13, r * .62]); } pts.push([2.75, .16]); for (let i = pts.length - 1; i > 2; i--) MO.push([-pts[i][0], pts[i][1]]); for (let i = 2; i < pts.length; i++) MO.push(pts[i]); }
BP.maple = function (L, o) {
  const h = this._h(o, { mode: 'maple', trans: .9, rough: .5, ao: false, lod: 2 }); let id = 0; h.I1 = []; const K = MO.length;
  for (const q of L) {
    const p = this._p(lf(q, q.p)), d = norm3(this._d(lf(q, q.d))), n0 = this._d(lf(q, q.n || [0, 1, 0])), s = norm3(cross3(d, n0)), n = cross3(s, d), l = q.l * this.q, c = q.c == null ? .25 : q.c, B = Array.isArray(q.b) ? [lb(this, q.b[0], q.s), lb(this, q.b[1], q.s), q.b[2]] : [lb(this, q.b, q.s), lb(this, q.b, q.s), 0], base = h.P.length / 3; id++;
    const pt = (x, y) => { const r2 = x * x + y * y, k = (-c * r2 + .10 * sin(x * 5 + id) * r2) * l; h.P.push(p[0] + (d[0] * y + s[0] * x) * l + n[0] * k, p[1] + (d[1] * y + s[1] * x) * l + n[1] * k, p[2] + (d[2] * y + s[2] * x) * l + n[2] * k); h.N.push(...norm3([n[0] + (d[0] * y + s[0] * x) * c * 2, n[1] + (d[1] * y + s[1] * x) * c * 2, n[2] + (d[2] * y + s[2] * x) * c * 2])); h.T.push(...d); h.C.push(q.t == null ? .5 : clamp(q.t, 0, 1)); h.U.push(x + 4 * id, y); h.B.push(...B); };
    pt(0, 0); for (const [a, r] of MO) pt(sin(a) * r, cos(a) * r); for (let i = 0; i < K - 1; i++) h.I.push(base, base + 1 + i, base + 2 + i);
    if (id % 2) { const e = h.P.length / 3; pt(0, -.1); for (const [a, r] of [[-1.48, .85], [-.85, .75], [0, 1.1], [.85, .75], [1.48, .85]]) pt(sin(a) * r, cos(a) * r); for (let i = 0; i < 4; i++) h.I1.push(e, e + 1 + i, e + 2 + i); }
  } return this;
};
// sword blade: base, direction, flat side vector, length, half width, half thickness; o.broken = the point is snapped off, o.nicks = number of notches, o.curve
BP.blade = function (bone, a, d, side, len, w, th, o) {
  o = o || {}; const h = this._h(o, { mode: 'sword', trans: 0, rough: .34, metal: .8, lod: 2, col: [.56, .58, .60], tip: 1 }), B = bi(this, bone), rd = rng((o.seed || 1) + len * 31), P0 = this._p(a), D = norm3(this._d(d)), S = norm3(sub3(this._d(side), D.map(x => x * dot3(D, this._d(side))))), N = cross3(D, S), q = this.q; len *= q; w *= q; th *= q;
  const mk = (n, I) => {
    const nk = [1, 1].map(() => { const k = []; for (let i = 0; i < (o.nicks || 0); i++) k.push([.15 + .8 * rd(), .03 + .05 * rd()]); return k; });
    const hw = (t, s) => { let x = 1 - .18 * t; if (!o.broken) x *= t > .86 ? sqrt(max(0, 1 - (t - .86) / .14)) : 1; for (const k of nk[s > 0 ? 0 : 1]) x -= max(0, 1 - abs(t - k[0]) / k[1] * 1.6) * .34; return max(.001, x) * w; };
    for (const f of [1, -1]) for (const s of [1, -1]) {               // four facets: face ± , edge ±
      const base = h.P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, W = hw(t, s), tl = o.broken && i === n ? (s > 0 ? -.035 : .02) * len : 0, c = [P0[0] + D[0] * (t * len + tl), P0[1] + D[1] * (t * len + tl), P0[2] + D[2] * (t * len + tl)], T = th * (1 - .35 * t) * (t > .9 && !o.broken ? (1 - t) * 10 : 1);
        const nn = norm3([N[0] * f * w + S[0] * s * th, N[1] * f * w + S[1] * s * th, N[2] * f * w + S[2] * s * th]); for (const e of [0, 1]) { h.P.push(c[0] + S[0] * s * W * e + N[0] * f * T * (1 - e), c[1] + S[1] * s * W * e + N[1] * f * T * (1 - e), c[2] + S[2] * s * W * e + N[2] * f * T * (1 - e)); h.N.push(...nn); h.T.push(...D); h.C.push(t); h.U.push(s * e, t * len); h.B.push(B, B, 0); } }
      for (let i = 0; i < n; i++) { const k = base + i * 2; f * s > 0 ? I.push(k, k + 1, k + 3, k, k + 3, k + 2) : I.push(k, k + 3, k + 1, k, k + 2, k + 3); }
    }
    if (o.broken) { const base = h.P.length / 3, t = 1, c = i => [P0[0] + D[0] * len * i, P0[1] + D[1] * len * i, P0[2] + D[2] * len * i]; const W = hw(1, 1), W2 = hw(1, -1), T = th * .65; for (const [s, f, y] of [[W, 0, .965], [0, T, 1], [-W2, 0, 1.02], [0, -T, 1]]) { const e = c(y); h.P.push(e[0] + S[0] * s + N[0] * f, e[1] + S[1] * s + N[1] * f, e[2] + S[2] * s + N[2] * f); h.N.push(...D); h.T.push(...S); h.C.push(t); h.U.push(1, len); h.B.push(B, B, 0); } I.push(base, base + 1, base + 2, base, base + 2, base + 3); }
  }; mk(o.seg || 14, h.I); h.I1 = []; mk(4, h.I1); return this;
};
// hull of a raymarched spirit volume (def.vol = {c, r, kind 1 flame / 2 frost / 3 smoke, dens, freq, speed, c0 core, c1, c2 rim colours})
BP.volume = function (bone, v) { return this.ball(bone, v.c, v.r.map(x => x * 1.09), { mode: 'volume', ghost: true, ao: false, lod: 2, seg: 8, em: 1 }); };
BP.energy = function (bone, a, b, r, o) { return this.ball(bone, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r, Object.assign({ mode: 'energy', ghost: true, ao: false, lod: 1 }, o)); };
// relief in the mesh: move every vertex along its normal by d(x, y, z, nx, ny, nz, i) metres and tilt the normals to match
KIT.sculptBy = (fn, eps) => function* (b, m) {
  const E = eps || .006, n = m.n, P = m.pos, N = m.N, d0 = new Float32Array(n), Q = new Float32Array(n * 3); let k = 0;
  while (k < n) { const e = min(n, k + 128); for (let i = k; i < e; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], c = N[i * 3 + 1], g = N[i * 3 + 2]; d0[i] = fn(x, y, z, a, c, g, m, i); const u = abs(c) < .9 ? norm3([g, 0, -a]) : [1, 0, 0], v = cross3([a, c, g], u), t = cross3(v, [a, c, g]); const du = (fn(x + t[0] * E, y + t[1] * E, z + t[2] * E, a, c, g, m, i) - d0[i]) / E, dv = (fn(x + v[0] * E, y + v[1] * E, z + v[2] * E, a, c, g, m, i) - d0[i]) / E; const q = norm3([a - t[0] * du - v[0] * dv, c - t[1] * du - v[1] * dv, g - t[2] * du - v[2] * dv]); Q[i * 3] = q[0]; Q[i * 3 + 1] = q[1]; Q[i * 3 + 2] = q[2]; } k = e; if (performance.now() > KIT.deadline) yield; }
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { P[i * 3 + j] += N[i * 3 + j] * d0[i]; } N.set(Q);
};

