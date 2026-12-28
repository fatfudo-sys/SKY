// 31-trees-gl.js — tree rendering: spray atlas, impostor atlas, shaders, levels of detail, shadow casting. docs/modules/trees.md
// Replaces (game mode only) the engine's buildTreeMesh / drawTrees / smTrees / bakeLeafAtlas and SRC.tree*; trees[] and its users stay as they are.
const G = XX.treeGen; if (!G || typeof drawTrees !== 'function') return;
const { KN, K, LN, LAYER, VB } = G, NK = KN.length, NL = LN.length, UL = 28, UI = 29;         // texture units of the two arrays (stay bound)
const LAY = KN.map(n => LAYER[{ camphorB: 'camphor', ancient: 'giant', firBig: 'fir' }[n] || n]);
const IA = 8, IE = 3;                                                                     // impostor frames: azimuths, elevations
const EL = [0, .62, 1.25];

// ------------------------------------------------------------------ palette (display-referred): dark / light leaf, second hue, transmitted light, bark
// rows: [low rgb, rough] [high rgb, translucency] [second hue rgb, share] [transmission rgb, leaf relief] [bark rgb, layer]
const BP = 'BARK_PINE', BB = 'BARK_BROAD', ML = XX.mat && XX.mat.L || {};
const PAL = {
  camphor: [[.165, .220, .105, .60], [.320, .390, .175, 1], [.400, .410, .180, .22], [.38, .47, .13, .75], [.310, .285, .240, BB]],
  ginkgo: [[.420, .325, .085, .66], [.680, .555, .185, 1], [.470, .480, .165, .28], [.60, .48, .12, .68], [.375, .350, .310, BB]],
  maple: [[.265, .095, .055, .64], [.470, .205, .105, 1], [.545, .350, .130, .42], [.50, .20, .065, .66], [.320, .295, .270, BB]],
  blossom: [[.560, .330, .390, .70], [.880, .770, .800, .8], [.900, .820, .810, .35], [.80, .52, .60, .70], [.235, .195, .175, BB]],
  sweetgum: [[.180, .240, .100, .58], [.360, .430, .180, 1], [.440, .430, .170, .25], [.44, .53, .13, .72], [.400, .375, .330, BB]],
  willow: [[.215, .270, .110, .60], [.420, .480, .220, 1], [.470, .480, .200, .30], [.48, .56, .16, .65], [.300, .265, .220, BB]],
  bamboo: [[.200, .275, .110, .50], [.390, .470, .190, 1], [.500, .470, .210, .16], [.46, .57, .14, .70], [.330, .395, .190, 'BAMBOO']],
  pine: [[.120, .175, .100, .62], [.265, .335, .175, .55], [.320, .330, .160, .16], [.26, .34, .12, .60], [.375, .310, .255, BP]],
  fir: [[.120, .170, .095, .64], [.255, .320, .160, .50], [.300, .320, .140, .20], [.25, .33, .11, .60], [.345, .265, .210, BP]]
};
PAL.camphorB = PAL.ancient = PAL.camphor; PAL.firBig = PAL.fir;
const palU = new Float32Array(NK * 20); KN.forEach((n, k) => PAL[n].forEach((r, i) => { for (let j = 0; j < 4; j++) palU[k * 20 + i * 4 + j] = typeof r[j] === 'string' ? ML[r[j]] || 0 : r[j]; }));

// ------------------------------------------------------------------ shaders
const VS_IN = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aC;layout(location=2) in vec4 aN;layout(location=3) in vec4 aT;layout(location=4) in vec4 aB;layout(location=5) in vec2 aUV;layout(location=6) in vec4 aF;
layout(location=7) in vec4 iP;layout(location=8) in vec4 iD;layout(location=9) in vec4 iE;`;
SRC.treeVS = `${VS_IN}
out vec3 vPos;out vec3 vN;out vec3 vT;out vec3 vB;out vec3 vC;out vec2 vUV;out vec4 vA;flat out vec4 vI;flat out vec2 vL;uniform vec4 uLK[${NK}];   // vL: atlas layer, how much a sparse spray thins out per mip level
void main(){bool card=aF.x>.5;vec3 p=aP;float rank=aT.w*.5+.5,f=clamp(iE.x,.02,1.);
 if(card){float k=pow(f,-.45)*smoothstep(0.,.12*f+.004,f*1.0001-rank);p=aC+(aP-aC)*k;}          // fewer cards farther away: the rest grows, the others shrink into their twig
 else if(fract(iE.z)>.2)p.xz*=min(1.,(aP.y<.5?mix(.16,.43,smoothstep(-.1,.45,aP.y)):mix(.43,4.,smoothstep(.5,1.3,aP.y)))/max(length(aP.xz),.01));     // _cr: grafted on a bough (99-rsite-5): no root flare
 float c=cos(iD.x),s=sin(iD.x);mat2 R=mat2(c,-s,s,c);p*=iP.w;p.xz=R*p.xz;vec3 n=aN.xyz,t=aT.xyz,b=aB.xyz;n.xz=R*n.xz;t.xz=R*t.xz;b.xz=R*b.xz;p.xz+=iD.zw*p.y;
 float g=gust(iP.xz),h=max(aP.y,0.)*.1;vec2 wd=uWind.xy;
 p.xz+=wd*((uWind.z*(.12+.55*g)+.05*sin(uTime*1.1+iD.y*20.))*h*h*iP.w*.5);                       // bole
 float w=.22+uWind.z*(.55+.9*g),ph=aF.z*6.283+iD.y*31.,q=aF.y*aF.y;vec3 wv=vec3(wd.x,.35,wd.y)*sin(uTime*(1.25+aF.z*.8)+ph)+vec3(-wd.y,-.2,wd.x)*.6*sin(uTime*(1.9+aF.z)+ph*1.7);
 p+=wv*(q*w*.085*iP.w)+vec3(wd.x,0.,wd.y)*(q*uWind.z*g*.16*iP.w);                                // boughs and hanging shoots
 if(card)p+=n*(sin(uTime*(3.6+aB.w*2.)+aB.w*60.)*.022*(.4+uWind.z*1.6)*aF.w*iP.w);              // leaves
 vPos=iP.xyz+p;vN=n;vT=t;vB=b;vC=aC*iP.w;vUV=aUV;vA=vec4(aN.w*.5+.5,aB.w*.5+.5,aF.x,card?aF.w:aP.y+(fract(iE.z)>.2?2.:0.));vI=vec4(iE.z,iD.y,iE.w,iE.y);vL=uLK[int(iE.z+.5)].xy;
 gl_Position=uVP*vec4(vPos,1.);}`;
const KEEP = { camphor: .05, ginkgo: .03, maple: .07, blossom: .11, sweetgum: .06, willow: .15, bamboo: .13, pine: .05, fir: .10, giant: .05 };            // how much a sparse spray thins out per mip level
const LKU = new Float32Array(NK * 4); LAY.forEach((n, i) => { LKU[i * 4] = n; LKU[i * 4 + 1] = KEEP[LN[n]]; });      // looked up per vertex: a constant array in a pixel shader is filled anew by every pixel on Direct3D (perf.md)
// alpha of a spray: keeps its coverage down the mip chain (thin needles would fade away) and is sharpened to about a pixel for alpha-to-coverage
const LEAFA_G = `flat in vec2 vL;uniform highp sampler2DArray uLeafT;uniform vec2 uLeafR;
const float LBIAS=-.8;float leafLod(vec2 uv){vec2 a=dFdx(uv)*uLeafR.x,b=dFdy(uv)*uLeafR.x;return max(.5*log2(max(min(dot(a,a),dot(b,b))*2.,max(dot(a,a),dot(b,b))*.25)+1e-6)+LBIAS,0.);}
vec4 leafTx(vec2 uv,out float a){vec4 s=texture(uLeafT,vec3(uv,vL.x),LBIAS);a=s.a*(1.+vL.y*leafLod(uv));return s;}`;
SRC.treeDepthFS = `in vec3 vPos;in vec3 vN;in vec3 vT;in vec3 vB;in vec3 vC;in vec2 vUV;in vec4 vA;flat in vec4 vI;out vec4 o;
${LEAFA_G}
void main(){if(vA.z>.5){float a;leafTx(vUV,a);if(a<.5)discard;}o=vec4(1.);}`;
const LIB = `${window.XM_GLSL}
uniform vec4 uPal[${NK * 5}];
// foliage: soft crown normal for the volume, leaf normal for the detail; light passes through leaves, and what the shadow map calls shade is
// partly light that was filtered by other leaves. twig (rgb, roughness; roughness 0 = a leaf): wood on the spray, same light without the leaf terms.
// One call of the light for both: two calls behind an if are both run by Direct3D, and compiled twice
vec3 leafShade(int k,vec3 P,vec3 V,vec3 Nc,vec3 Nl,float tone,float ao,float cs,float is,float var,float sh,float d,vec4 twig,vec3 Nt){
 vec4 c0=uPal[k*5],c1=uPal[k*5+1],c2=uPal[k*5+2],c3=uPal[k*5+3];float t=clamp(tone,0.,1.);vec3 alb;
 if(k==${K.blossom}){alb=t<.2?vec3(.33,.34,.17):mix(c0.rgb,c1.rgb,smoothstep(.2,.75,t));}else alb=mix(c0.rgb,c1.rgb,t);
 float ih=fract(is*17.31),h=smoothstep(1.-c2.w*1.25,1.15-c2.w*.4,fract(cs*7.77)*.55+ih*.6);vec3 tr=c3.rgb;
 if(k==${K.sweetgum}&&var>1.5){alb=mix(vec3(.40,.31,.08),vec3(.66,.52,.17),t);tr=vec3(.68,.50,.10);h*=.6;}
 alb=mix(alb,c2.rgb*(.62+.55*t),h);tr=mix(tr,c2.rgb*1.15,h*.6);vec3 t3=tr;
 alb*=vec3(1.+(ih-.5)*.12,1.,1.-(ih-.5)*.16)*(.92+.16*fract(cs*3.3));if(var>.5&&var<1.5)alb*=vec3(.88,.93,.95);
 float wn=c3.w*(1.-.6*smoothstep(20.,90.,d));vec3 N=normalize(Nc*(1.-.35*wn)+Nl*wn);
 float rg=mix(max(c0.w,.60),.85,smoothstep(6.,50.,d));tr*=c1.w*mix(1.,.8,ao);if(twig.w>0.){alb=twig.rgb;N=Nt;rg=twig.w;tr=vec3(0.);}
 vec3 c=xmLightT(alb,N,V,P,rg,ao,sh,tr);if(twig.w>0.)return c;tr=t3;
 vec3 S=uSunC*uSunC*XM_SUN,T=tr*tr;float up=.55+.45*Nc.y;
 return sqrt(c*c+T*S*c1.w*ao*(.075+.15*up*(1.-sh)*max(uL.y,.22))+alb*alb*xmSkyAmb(Nc)*.10*(1.-ao));}
`;
const OCC = `uniform vec4 uOccP;
void occFade(vec3 P,float r){if(uOccP.w<.5)return;vec3 dc=P-uCam;float occ=smoothstep(2.4,5.2,length(dc));vec3 sg=uOccP.xyz-uCam;float L2=dot(sg,sg);
 if(L2>1.){float tt=clamp(dot(dc,sg)/L2,0.,1.);float dl=length(dc-sg*tt);occ=min(occ,max(smoothstep(.8,2.3,dl),smoothstep(.72,.9,tt)));}
 if(occ<.999&&fract(SM_IGN+r)>occ)discard;}`;                          // [XX route] foliage / boles between the camera and the player dither out
// wood and cards are two programs: a card is decided by its alpha, and most of its pixels are holes. Those must cost one texture read, not the bark
SRC.treeFS = `in vec3 vPos;in vec3 vN;in vec3 vT;in vec3 vB;in vec3 vC;in vec2 vUV;in vec4 vA;flat in vec4 vI;out vec4 o;
${LIB}${OCC}
vec3 bark(int k,vec3 V,float d,vec3 N0,float sh){
 vec4 b=uPal[k*5+4];int L=int(b.w);vec3 T=normalize(vT),B=normalize(vB),C=cross(B,T);vec3 q=vC,nq=normalize(vec3(dot(N0,T),dot(N0,B),dot(N0,C)));float wet=vI.z>.5&&vI.z<1.5?1.:0.,is=fract(vI.y*7.13),ao=vA.x;
 if(k==${K.bamboo}){float a=smoothstep(.25,.85,is);vec3 bc=mix(b.rgb,vec3(.46,.44,.21),a*.55);   // culm: smooth, waxy under the node, a pale ring and a dark scar
  XMat m=xmTri(L,q,nq,0.,max(d,4.3));vec3 alb=xmTint(m,L,bc);float u=mod(vUV.y,2.),on=step(.7,vA.y)*(1.-smoothstep(25.,60.,d));
  float wax=smoothstep(.86,.95,u)*step(u,1.),scar=step(1.,u);alb=mix(alb,vec3(.56,.60,.50),wax*.55*on);alb=mix(alb,vec3(.24,.23,.13),scar*.75*on);alb*=1.-.18*on*(1.-smoothstep(0.,.10,u));
  vec3 c=xmLight(alb*(1.-.12*wet),normalize(mix(N0,T*m.n.x+B*m.n.y+C*m.n.z,.5)),V,vPos,.42,0.,ao,sh);return c;}
 float rs=length(q.xz);q.y*=.58;XMat m=xmTri(L,q,nq,rs<.05*2.?2.4:0.,max(d,rs<.1?2.4:5.7));vec3 n=normalize(T*m.n.x+B*m.n.y+C*m.n.z);
 vec3 alb=b.rgb*(.90+.2*is)*(1.-.22*wet)*mix(vec3(1.),clamp(m.alb/XM_MEAN[L].rgb,0.,2.2),mix(.68,.38,smoothstep(6.,45.,d)));
 if(uXmQ<.5){float g=vnoise(vec2(atan(q.z,q.x)*4.,q.y*1.3))*.6+vnoise(vec2(atan(q.z,q.x)*11.,q.y*4.))*.4;alb*=.62+.7*g;}
 float y=vA.w,ms=vnoise(q.xy*2.1+is*9.)*.6+vnoise(q.zy*5.3)*.4;float up=n.y*.5+.5,mo=smoothstep(.52,.80,ms*.62+up*.34+(1.-smoothstep(.1,1.7,y))*.34+wet*.10-.10-m.h*.10)*smoothstep(-.1,.3,y+.2);   // moss on the damp foot and on the backs of limbs
 alb=mix(alb,vec3(.225,.270,.095)*(.75+.6*ms),mo*(.62+.25*wet));float li=smoothstep(.66,.80,vnoise(q.xy*7.+3.)*.6+vnoise(q.zy*17.)*.4)*(1.-mo);alb=mix(alb,vec3(.46,.48,.42),li*.38);   // grey lichen
 alb*=mix(.62,1.,smoothstep(-.1,.45,y));                                                      // soil line
 return xmLight(alb,n,V,vPos,mix(m.rough,.97,mo),0.,m.ao*mix(.35,1.,ao),sh);}
void main(){if(vPos.y<uClipY)discard;if(vI.w<.999&&SM_IGN>=vI.w)discard;occFade(vPos,vA.y*13.+vI.y*7.);
 vec3 V=normalize(uCam-vPos);float d=distance(uCam,vPos);int k=int(vI.x+.5);vec3 N=normalize(vN);
 float sh=d<45.?treeSh(vPos,N):treeSh1(vPos,N);o=vec4(fog(bark(k,V,d,N,sh),vPos),1.);}`;
SRC.treeCardFS = `in vec3 vPos;in vec3 vN;in vec3 vT;in vec3 vB;in vec3 vC;in vec2 vUV;in vec4 vA;flat in vec4 vI;out vec4 o;uniform vec2 uA0;
${LIB}${LEAFA_G}${OCC}
void main(){if(vPos.y<uClipY)discard;
 float a;vec4 s=leafTx(vUV,a);vec3 T=normalize(vT),B=normalize(vB),F=cross(T,B),V=normalize(uCam-vPos);float fv=dot(F,V);
 a=(a-.48)/max(fwidth(a),.02)+.5;a*=smoothstep(.03,.20,abs(fv));if(a<uA0.x)discard;a=min(a,1.);            // nothing dear before this line
 if(vI.w<.999&&SM_IGN>=vI.w)discard;occFade(vPos,vA.y*13.+vI.y*7.);o=vec4(0.,0.,0.,a);if(uA0.y<.5){
 float d=distance(uCam,vPos);int k=int(vI.x+.5);vec3 N=normalize(vN);
 vec2 e=s.rg*2.-1.;vec3 Nl=normalize(T*e.x+B*e.y+F*sqrt(max(1.-dot(e,e),.05))*(fv<0.?-1.:1.));
 float sh=d<45.?treeSh(vPos,N):treeSh1(vPos,N);vec4 tw=vec4(0.);
 if(s.b<.17){tw=vec4(uPal[k*5+4].rgb*(.55+2.6*s.b),.9);if(k==${K.bamboo})tw.rgb=vec3(.34,.37,.17);}
 vec3 c=leafShade(k,vPos,V,N,Nl,(s.b-.2)/.8,vA.x,vA.y,vI.y,vI.z,sh,d,tw,normalize(N*.4+Nl));
 o=vec4(fog(c,vPos),a);}}`;
const SPRAY_VS = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aK;out vec3 vN;out vec4 vK;out float vZ;void main(){vN=aN;vK=aK;vZ=aP.z;gl_Position=vec4(aP.xy*2.-1.,-aP.z*1.6,1.);}`;
const SPRAY_FS = `in vec3 vN;in vec4 vK;in float vZ;out vec4 o;
void main(){vec3 n=normalize(vN);if(n.z<0.)n=-n;float x=vK.x,y=vK.y,t=vK.z;int c=int(vK.w+.5);if(c==1){o=vec4(n.xy*.5+.5,.03+.09*(n.x*-.3+.7),1.);return;}
 float dp=clamp(.80+vZ*2.5,.40,1.15);
 if(c==2){t=t*(.80+.25*smoothstep(0.,.55,y))*(.94+.06*cos(x*9.));t=max(t,.24);if(y<.16)t=.25;}        // petal: deeper colour at the claw
 else if(c==3){t*=.93+.10*sin(x*46.)*smoothstep(.2,.9,y);t*=mix(1.12,.92,y);}                         // ginkgo: fan veins
 else if(c==4){t=.03;}
 else{float mid=1.-smoothstep(.02,.13,abs(x)),v=smoothstep(.72,.96,sin((y*1.0-abs(x)*.30)*52.));t+=mid*.10+v*.05*(1.-mid)-.06*smoothstep(.7,1.,abs(x));n=normalize(n+vec3(0.,-.10*v,0.));t*=.90+.12*y;}
 o=vec4(n.xy*.5+.5,.2+.8*clamp(t*(c==2||c==4?1.:dp),0.,1.),1.);}`;
// impostor bake: the same mesh, orthographic, writing view-space normal, tone × occlusion, alpha
const IMPB_FS = `in vec3 vPos;in vec3 vN;in vec3 vT;in vec3 vB;in vec3 vC;in vec2 vUV;in vec4 vA;flat in vec4 vI;out vec4 o;uniform vec3 uBX;uniform vec3 uBY;uniform vec3 uBZ;uniform vec4 uPal[${NK * 5}];
${LEAFA_G}
void main(){vec3 N=normalize(vN);float t;int k=int(vI.x+.5);
 if(vA.z<.5){if(dot(N,uBZ)<0.)N=-N;t=.03+.12*(.35+.65*vA.x)*(.8+.4*vnoise(vec2(vUV.x*9.,vC.y*2.)));}
 else{float a;vec4 s=leafTx(vUV,a);if(a<(vL.y>.12?.33:.42))discard;vec3 T=normalize(vT),B=normalize(vB),F=cross(T,B);vec2 e=s.rg*2.-1.;vec3 Nl=normalize(T*e.x+B*e.y+F*sqrt(max(1.-dot(e,e),.05))*(dot(F,uBZ)<0.?-1.:1.));
  float w=uPal[k*5+3].w*.55;N=normalize(N*(1.-.35*w)+Nl*w);t=s.b<.17?s.b:.2+.8*clamp((s.b-.2)/.8*mix(.42,1.,vA.x),0.,1.);}
 vec2 q=vec2(dot(N,uBX),dot(N,uBY));o=vec4(q*.5+.5,t,1.);}`;
const IMP_VS = `layout(location=0) in vec4 iP;layout(location=1) in vec4 iD;layout(location=2) in vec4 iE;uniform vec4 uKB[${NK}];
out vec3 vPos;out vec2 vU0;out vec2 vU1;flat out vec4 vI;flat out vec3 vX;flat out vec3 vY;flat out vec3 vZ;flat out float vW;out float vH;flat out float vR;
const float EL[${IE}]=float[${IE}](${EL.map(v => v.toFixed(3)).join(',')});
void main(){int id=gl_VertexID%6;vec2 q=vec2(id==1||id==2||id==4?1.:-1.,id==2||id==4||id==5?1.:-1.);int k=int(iE.z+.5);vec4 b=uKB[k];vec3 C=iP.xyz+vec3(iD.z*b.x,b.x,iD.w*b.x)*iP.w,v=uCam-C;float hd=length(v.xz);
 float jit=fract(iD.y*13.7+iD.x)-.5,e=atan(v.y,hd)+jit*.10;int r=e<.31?0:e<.93?1:2;float el=EL[r],az=atan(v.x,v.z);
 vec3 X=vec3(cos(az),0.,-sin(az)),Z=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el)),Y=cross(Z,X);vec3 p=(X*q.x+Y*q.y)*b.y*iP.w;p.xz+=iD.zw*p.y;
 float a=(az-iD.x)/6.2831853*${IA}.+${IA * 2}.,i=floor(a);vW=a-i;vec2 uv=q*.5*.985+.5;vU0=(vec2(mod(i,${IA}.),float(r))+uv)/vec2(${IA}.,${IE}.);vU1=(vec2(mod(i+1.,${IA}.),float(r))+uv)/vec2(${IA}.,${IE}.);
 vPos=C+p;vX=X;vY=Y;vZ=Z;vI=vec4(iE.z,iD.y,iE.w,iE.y);vH=(p.y+b.x*iP.w)/(2.*b.x*iP.w);vR=b.y*iP.w;gl_Position=uVP*vec4(vPos,1.);}`;
const IMP_FS = `in vec3 vPos;in vec2 vU0;in vec2 vU1;flat in vec4 vI;flat in vec3 vX;flat in vec3 vY;flat in vec3 vZ;flat in float vW;in float vH;flat in float vR;out vec4 o;
${LIB}uniform highp sampler2DArray uImpT;uniform vec2 uImpR;uniform vec2 uA0;
void main(){if(vPos.y<uClipY)discard;if(vI.w<.999&&SM_IGN<vI.w)discard;int k=int(vI.x+.5);
 vec4 s0=texture(uImpT,vec3(vU0,vI.x)),s1=texture(uImpT,vec3(vU1,vI.x));float w=smoothstep(.25,.75,vW),w0=s0.a*(1.-w),w1=s1.a*w,A=w0+w1;vec2 g=dFdx(vU0)*uImpR,h=dFdy(vU0)*uImpR;float l=max(.5*log2(max(dot(g,g),dot(h,h))+1e-6),0.);
 float a=A*(1.+.16*l);a=(a-.42)/max(fwidth(a),.10)+.5;if(a<uA0.x)discard;a=min(a,1.);o=vec4(0.,0.,0.,a);if(uA0.y<.5){vec3 s=(s0.rgb*w0+s1.rgb*w1)/max(A,1e-3);
 vec2 e=s.rg*2.-1.;vec3 N=normalize(vX*e.x+vY*e.y+vZ*sqrt(max(1.-dot(e,e),.04))),V=normalize(uCam-vPos);float d=distance(uCam,vPos);
 float bulge=sqrt(max(1.-dot(e,e),0.));vec3 Q=vPos+vZ*vR*.45*bulge;float sh=treeSh1(Q+uL*vR*.55,N);sh*=mix(.20,.72,smoothstep(-.15,.85,dot(N,uL)));vec4 tw=vec4(0.);float ao=clamp(mix(.26,.56,clamp(vH,0.,1.))*(.30+1.6*(s.b-.2)/.8)*(k==${K.blossom}||k==${K.bamboo}||k==${K.fir}||k==${K.firBig}?1.7:1.),.08,1.);                      // the crown's own shade comes from the normal: the map only knows its neighbours here
 if(s.b<.17){tw=vec4(uPal[k*5+4].rgb*(.30+4.*s.b),.95);ao=clamp(s.b*4.5,.25,.8);}
 vec3 c=leafShade(k,vPos,V,N,N,(s.b-.2)/.8*.96,ao,vnoise(vU0*vec2(56.,21.)+vI.y*9.),vI.y,vI.z,sh,60.,tw,N);
 o=vec4(fog(c,vPos),a);}}`;

(XX.warm = XX.warm || []).push(() => [[IMP_VS, IMP_FS]]);   // [boot]
// ------------------------------------------------------------------ state
const st = { ready: false, res: 0, ires: 0, tL: null, tI: null, M: [], ms: 0, bakes: 0, drawn: new Int32Array(4) };
const RES = { low: [384, 64], med: [512, 96], high: [1024, 128], ultra: [1024, 160] };
const BIG = [1536, 192], OWNLOW = [384, 96], wantRes = () => GQ.big('leaf') ? BIG : GQ.own('leaf') && GQ.tex('leaf') === 'low' ? OWNLOW : RES[GQ.tex('leaf')] || RES.med;      // 樹葉 (04-gq.js)
function meshVAO(m) {
  const vao = gl.createVertexArray(), stride = VB; gl.bindVertexArray(vao); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, m.vb, gl.STATIC_DRAW);
  const at = (l, n, ty, nz, off) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, ty, nz, stride, off); };
  at(0, 3, gl.FLOAT, false, 0); at(1, 3, gl.FLOAT, false, 12); at(2, 4, gl.BYTE, true, 24); at(3, 4, gl.BYTE, true, 28); at(4, 4, gl.BYTE, true, 32); at(5, 2, gl.FLOAT, false, 36); at(6, 4, gl.UNSIGNED_BYTE, true, 44);
  const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(7 + i); gl.vertexAttribPointer(7 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(7 + i, 1); }
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
  const big = m.idx.BYTES_PER_ELEMENT === 4; return { vao, inst, isz: 0, big, ty: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, blocks: m.blocks, cardIdx: m.cardIdx, cards: m.cards, H: m.H, top: m.top, rad: m.rad, verts: m.verts, cy: (m.top - .5) / 2, br: Math.max(m.rad, (m.top + .5) / 2) * 1.03 };
}
const SEEDS = [1003, 2024, 3111, 4207, 5150, 6301, 7012, 8123, 9001, 1211, 2212, 3313];
function initMeshes() { const t = performance.now(); st.M = KN.map((n, k) => meshVAO(G.build(k, SEEDS[k]))); st.ms += performance.now() - t; }
const keepGL = fn => { const fb = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), rf = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), vp = gl.getParameter(gl.VIEWPORT), pr = gl.getParameter(gl.CURRENT_PROGRAM), on = [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE, gl.SCISSOR_TEST, gl.POLYGON_OFFSET_FILL, gl.SAMPLE_ALPHA_TO_COVERAGE].map(c => [c, gl.isEnabled(c)]), cc = gl.getParameter(gl.COLOR_CLEAR_VALUE);
  try { fn(); } finally { gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rf); gl.viewport(vp[0], vp[1], vp[2], vp[3]); gl.useProgram(pr); for (const [c, v] of on) v ? gl.enable(c) : gl.disable(c); gl.clearColor(cc[0], cc[1], cc[2], cc[3]); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); } };
function array(unit, old, w, h, n) { gl.activeTexture(gl.TEXTURE0 + unit); if (old) gl.deleteTexture(old); const t = gl.createTexture(), T = gl.TEXTURE_2D_ARRAY; gl.bindTexture(T, t); gl.texStorage3D(T, Math.floor(Math.log2(Math.min(w, h))) - 1, gl.RGBA8, w, h, n); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(T, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(GQ.texU('leaf') ? 16 : 4, gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); return t; }
// draws layers through a multisampled target into an array texture; draw(layer) fills the target
function layers(tex, unit, w, h, n, draw) {
  const smp = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), a = gl.createFramebuffer(), b = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer(), rs = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, rs); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rs);   // resolved here, then copied: blitting straight into a layer loses layers in SwiftShader
  gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smp, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smp, gl.DEPTH_COMPONENT24, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, a); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
  gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
  for (let i = 0; i < n; i++) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, a); gl.viewport(0, 0, w, h); gl.clearColor(.5, .5, .55, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); draw(i);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, b); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 0, 0, w, h);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); for (const f of [a, b]) gl.deleteFramebuffer(f); for (const r of [rc, rd, rs]) gl.deleteRenderbuffer(r);
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
}
let sprayGeo = null;
function bake() {
  const [r, ir] = wantRes(), t0 = performance.now();
  const an = GQ.texU('leaf') ? 16 : 4; if (r !== st.res || an !== st.an && GQ.ver) {
    const p = st.pS || (st.pS = program(SPRAY_VS, SPRAY_FS, 'spray')); if (!sprayGeo) { sprayGeo = []; for (let l = 0; l < NL; l++) for (let v = 0; v < 4; v++) sprayGeo.push(G.spray(l, v)); }
    const vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); let n = 0; const off = sprayGeo.map(a => { const o = n; n += a.length; return o; }), all = new Float32Array(n); sprayGeo.forEach((a, i) => all.set(a, off[i])); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW);
    for (const [l, k, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 40, o); }
    st.tL = array(UL, st.tL, r, r, NL);
    layers(st.tL, UL, r, r, NL, l => { gl.useProgram(p); gl.bindVertexArray(vao); const c = r >> 1; for (let v = 0; v < 4; v++) { gl.viewport((v & 1) * c, (v >> 1) * c, c, c); gl.enable(gl.SCISSOR_TEST); gl.scissor((v & 1) * c + 1, (v >> 1) * c, c - 2, c - 1); gl.drawArrays(gl.TRIANGLES, off[l * 4 + v] / 10, sprayGeo[l * 4 + v].length / 10); } gl.disable(gl.SCISSOR_TEST); });
    gl.bindVertexArray(null); gl.deleteVertexArray(vao); gl.deleteBuffer(vb); st.res = r; st.an = an;
  }
  if (ir !== st.ires) {
    const p = st.pB || (st.pB = program(SRC.treeVS, IMPB_FS, 'treeBake')), I = new Float32Array(12); gl.useProgram(p); setTex(p); gl.uniform4fv(p.u('uPal'), palU); st.tI = array(UI, st.tI, ir * IA, ir * IE, NK);
    layers(st.tI, UI, ir * IA, ir * IE, NK, k => {
      const m = st.M[k]; I.set([0, 0, 0, 1, 0, .37, 0, 0, .5, 1, k, 0]); gl.useProgram(p); gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); gl.bufferData(gl.ARRAY_BUFFER, I, gl.DYNAMIC_DRAW); m.isz = 12;
      for (let e = 0; e < IE; e++) for (let a = 0; a < IA; a++) { const az = a / IA * 2 * Math.PI, el = EL[e], X = [Math.cos(az), 0, -Math.sin(az)], Z = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]], q = 1 / (m.br * .985), C = m.cy;
        gl.uniformMatrix4fv(p.u('uVP'), false, [X[0] * q, Y[0] * q, -Z[0] * q * .5, 0, X[1] * q, Y[1] * q, -Z[1] * q * .5, 0, X[2] * q, Y[2] * q, -Z[2] * q * .5, 0, -X[1] * C * q, -Y[1] * C * q, Z[1] * C * q * .5, 1]);
        gl.uniform3fv(p.u('uBX'), X); gl.uniform3fv(p.u('uBY'), Y); gl.uniform3fv(p.u('uBZ'), Z); gl.viewport(a * ir, e * ir, ir, ir); const b = m.blocks[1]; gl.drawElements(gl.TRIANGLES, b.wood + Math.floor(m.cardIdx * .5 / 6) * 6, m.ty, b.off * (m.big ? 4 : 2)); }
    }); st.ires = ir;
  }
  gl.activeTexture(gl.TEXTURE0); st.bakes++; st.bakeMs = performance.now() - t0;
}
function setTex(p) { let l; if (l = p.u('uLK')) gl.uniform4fv(l, LKU); if (l = p.u('uLeafT')) gl.uniform1i(l, UL); if (l = p.u('uImpT')) gl.uniform1i(l, UI); if (l = p.u('uLeafR')) gl.uniform2f(l, st.res || wantRes()[0], 0); if (l = p.u('uImpR')) gl.uniform2f(l, (st.ires || wantRes()[1]) * IA, (st.ires || wantRes()[1]) * IE); }
function useP(p) { gl.useProgram(p); setCommon(p); if (p._tr !== st.bakes) { p._tr = st.bakes; setTex(p); let l; if (l = p.u('uPal')) gl.uniform4fv(l, palU); if (l = p.u('uKB')) { const a = new Float32Array(NK * 4); st.M.forEach((m, k) => { a[k * 4] = m.cy; a[k * 4 + 1] = m.br; }); gl.uniform4fv(l, a); } } }
let gqT = 0; XX.on('gq', g => { if (g === 'leaf') gqT = performance.now() + (/swiftshader|llvmpipe|software/i.test(gpuName) ? 0 : 350); });      // stepping through the levels of 樹葉 bakes once, after the last tap
const bakeIfNeeded = () => { if (gqT) { if (performance.now() < gqT) return; gqT = 0; } const [r, ir] = wantRes(); if (r !== st.res || ir !== st.ires) keepGL(bake); };

// ------------------------------------------------------------------ species of a tree record (type / tint of trees[] → mesh)
function kindOf(t) {
  const ti = Math.floor(t.seed), f = t.seed - ti, h = (f * 57.31) % 1; let k = K.camphor, v = 0;
  if (t.type === 0) { if (ti === 1) k = K.ginkgo; else if (ti === 2) k = K.maple; else if (ti === 3) k = K.blossom; else k = t.s > 1.5 ? K.ancient : h < .55 ? K.camphor : K.camphorB; if (ti === 5) v = 1; }
  else if (t.type === 1) { if (ti === 4) k = K.bamboo; else { let wet = false; if (t.qm) { const Q = XX.qingming; for (let a = 0; a < 24 && !wet && Q; a++) { const r = [7, 15, 25][a >> 3]; wet = Q.hq(Q.O.x - t.x - r * Math.cos(a * .785), t.z - Q.O.z + r * Math.sin(a * .785)) < -.05; } } else { const L = XX.world && XX.world.lake; wet = !!L && Math.hypot(t.x - L.x, t.z - L.z) < L.r + 20; } k = wet ? (h < .8 ? K.willow : K.sweetgum) : h < .12 ? K.willow : K.sweetgum; if (ti === 1) { k = K.sweetgum; v = 2; } } }
  else { if (ti === 5) { v = 1; k = t.s > 1.75 ? K.firBig : h < .68 ? K.fir : K.pine; } else k = t.s > 1.75 ? K.firBig : h < (t.qm ? .55 : .74) ? K.pine : K.fir; }
  t._k = k; t._v = v; t._kt = t.type; return k;
}

// trees that belong to a building set (no entry in trees[]: the owner keeps its own collision). {kind, x, y, z, s, rot, seed 0..1}
const extra = [];
function addTree(o) { const k = K[o.kind]; if (k == null) return false; extra.push({ x: o.x, y: o.y, z: o.z, s: o.s || 1, rot: o.rot || 0, seed: (o.seed || .5) % 1, type: 1, lx: 0, lz: 0, low: o.y < -40, _k: k, _v: 0, _kt: 1 }); return true; }

// ------------------------------------------------------------------ draw lists
const bins = []; for (let i = 0; i < NK * 3 + 1; i++) bins.push({ a: new Float32Array(12 * 32), n: 0 });
function put(b, t, k, f, fade) { let a = b.a; if ((b.n + 1) * 12 > a.length) { a = new Float32Array(a.length * 2); a.set(b.a); b.a = a; } const o = b.n++ * 12; a[o] = t.x; a[o + 1] = t.y; a[o + 2] = t.z; a[o + 3] = t.s; a[o + 4] = t.rot; a[o + 5] = t.seed - Math.floor(t.seed); a[o + 6] = t.lx || 0; a[o + 7] = t.lz || 0; a[o + 8] = f; a[o + 9] = fade; a[o + 10] = t._cr ? k + .3 : k; a[o + 11] = t._v; }
// an instance buffer per mesh holds the lists of all its levels one after another, so that wood and cards are two draws of one upload
function flush(m, b) { gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); if (m.isz < b.a.length) { gl.bufferData(gl.ARRAY_BUFFER, b.a.byteLength, gl.DYNAMIC_DRAW); m.isz = b.a.length; } gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.a, 0, b.n * 12); from(m, 0); }
function from(m, first) { if ((m.first || 0) === first) return; m.first = first; for (let i = 0; i < 3; i++) gl.vertexAttribPointer(7 + i, 4, gl.FLOAT, false, 48, first * 48 + i * 16); }      // needs vao and inst bound
function flushAll(k) {
  const m = st.M[k], b0 = bins[k * 3], b1 = bins[k * 3 + 1], b2 = bins[k * 3 + 2], n = b0.n + b1.n + b2.n; if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, m.inst);
  if (m.isz < n * 12) { m.isz = Math.max(n * 12, m.isz * 2); gl.bufferData(gl.ARRAY_BUFFER, m.isz * 4, gl.DYNAMIC_DRAW); }
  let o = 0; for (const b of [b0, b1, b2]) { b.o = o; if (b.n) gl.bufferSubData(gl.ARRAY_BUFFER, o * 48, b.a, 0, b.n * 12); o += b.n; }
}
function drawBin(k, lod, b, f) { const m = st.M[k], B = m.blocks[lod]; flush(m, b); gl.drawElementsInstanced(gl.TRIANGLES, B.wood + Math.min(m.cardIdx, Math.ceil(m.cards * f) * 6), m.ty, B.off * (m.big ? 4 : 2), b.n); stats.draws++; }
function drawPart(k, lod, cards) {
  const b = bins[k * 3 + lod]; if (!b.n) return; const m = st.M[k], B = m.blocks[lod], n = cards ? Math.min(m.cardIdx, Math.ceil(m.cards * fmax[k * 3 + lod]) * 6) : B.wood; if (!n) return;
  gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); from(m, b.o); gl.drawElementsInstanced(gl.TRIANGLES, n, m.ty, (B.off + (cards ? B.wood : 0)) * (m.big ? 4 : 2), b.n); stats.draws++;
}
const LOD = { p0: 330, p1: 130, imp: 54, full: 520, bias: { low: .78, med: .9, high: 1, ultra: 2.8 }, own: { low: .42, med: .7 } };      // own: 樹葉 set by the player, wider steps than 畫質 has
const fmax = new Float32Array(NK * 3); let vis = new Float64Array(4096);
function gather(refl) {
  for (const b of bins) b.n = 0; fmax.fill(0); const cx = S.cam.pos[0], cy = S.cam.pos[1], cz = S.cam.pos[2], lq = GQ.q('leaf'), bias = (GQ.own('leaf') && !GQ.sos() && LOD.own[lq] || LOD.bias[lq] || 1) * (refl ? .5 : 1) * (AQ.on ? GQ.k('leaf', AQ.lod) : 1), ppu = Math.min(rndH(), GQ.u('leaf') ? 2160 : 1440) * .902 * (XX.lensK || 1) * (refl ? 1 / Math.max(1, reflDiv()) : 1), I = bins[NK * 3]; let near = 0, far = 0, cards = 0, nv = 0;
  if (vis.length < trees.length + extra.length) vis = new Float64Array(trees.length + extra.length + 256);
  const own = XX.interior && XX.interior.active;      // inside a room (99-in-1-core.js): only the trees of its yard
  for (let i = own ? trees.length : 0, n = trees.length, N = n + extra.length; i < N; i++) {
    const t = i < n ? trees[i] : extra[i - n]; if (own ? t.y < 250 : WO.low ? t.y > WO.cy : t.low) continue; const k = t._kt === t.type && t._k != null ? t._k : kindOf(t), m = st.M[k], s = t.s, R = m.rad * s; if (!boxVisible(t.x - R, t.y - 1, t.z - R, t.x + R, t.y + m.top * s + 1, t.z + R)) continue;
    const dx = t.x - cx, dy = t.y + m.top * s * .5 - cy, dz = t.z - cz; vis[nv++] = Math.floor(Math.min(1e5, Math.sqrt(dx * dx + dy * dy + dz * dz)) * 16) * 16384 + i;      // distance (1/16 m) and index in one number
  }
  vis.subarray(0, nv).sort();                                                                 // near trees first: they hide the leaves behind them before those are shaded
  for (let j = 0, n = trees.length; j < nv; j++) {
    const i = vis[j] % 16384, t = i < n ? trees[i] : extra[i - n], k = t._k, m = st.M[k], s = t.s, dx = t.x - cx, dy = t.y + m.top * s * .5 - cy, dz = t.z - cz, px = m.top * s * ppu / Math.max(1, Math.sqrt(dx * dx + dy * dy + dz * dz)) * bias;
    if (px < LOD.imp * 1.12) { const fd = px <= LOD.imp ? 0 : (px / LOD.imp - 1) / .12; put(I, t, k, 0, fd); far++; if (fd <= 0) continue; const f = .15; put(bins[k * 3 + 2], t, k, f, fd); fmax[k * 3 + 2] = Math.max(fmax[k * 3 + 2], f); continue; }
    const f = (t._cf || 1) * Math.min(1, .15 + .85 * Math.max(0, px - LOD.imp * 1.12) / (LOD.full - LOD.imp)), l = Math.max(t._lc | 0, px >= LOD.p0 ? 0 : px >= LOD.p1 ? 1 : 2),      // _cf, _lc: a tree set high up on another tree (99-rsite-5) may ask for fewer leaves and a coarser trunk
      b = k * 3 + l; put(bins[b], t, k, f, 1); if (f > fmax[b]) fmax[b] = f; if (l) far++; else near++; cards += Math.ceil(m.cards * f);
  }
  treeStats.near = near; treeStats.far = far; treeStats.cards = cards;
}
// [perf] the light pass after the depth pass (equal depth only): the holes are cut already, so its programs carry no discard and no alpha-to-coverage, and the chip can throw
// hidden leaves away before shading them. Behind the houses of a street that was all of them. The plain programs stand in until these are compiled.
const LITS = [[() => SRC.treeVS, () => XL.solid(SRC.treeCardFS), 'treeCS', () => progs.treeC], [() => IMP_VS, () => XL.solid(IMP_FS), 'treeImpS', () => st.pI]].map(([v, f, n, old]) => ({ v, f, n, old, p: null, w: null }));
(XX.warm = XX.warm || []).push(() => D3D ? LITS.map(o => [o.v(), o.f(), true]) : []);
function litP(i) { const o = LITS[i]; if (o.p) return o.p; o.w = o.w || progLate(o.v(), o.f()); if (!o.w()) return o.old(); try { o.p = program(o.v(), o.f(), o.n); } catch (e) { XX.logErr('trees:solid', e); o.p = o.old(); } return o.p; }
drawTrees = function drawTreesXX(refl) {
  if (!st.ready) return; bakeIfNeeded(); gather(refl); const P = S.player, on = !refl && P && S.cam.dist > 0, ms = refl || typeof SF === 'undefined' || SF.samples > 1, a0 = ms ? .06 : .5;      // no MSAA: no alpha-to-coverage, the edge is a plain cut
  const use = p => { useP(p); const l = p.u('uOccP'); if (l) on ? gl.uniform4f(l, P.x, P.y + 1.1, P.z, 1) : gl.uniform4f(l, 0, 0, 0, 0); if (p.u('uA0')) gl.uniform2f(p.u('uA0'), a0, 0); return p; };
  for (let k = 0; k < NK; k++) flushAll(k); flatFirst(true);
  use(progs.tree); for (let l = 0; l < 3; l++) for (let k = 0; k < NK; k++) drawPart(k, l, false);
  gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  // Direct3D (desktop GPUs, 64 pixels to a wave: one leaf that stays keeps the whole wave busy): the holes and the depth first with the same program (uA0.y = 1 stops
  // behind the alpha test), then the light only where a leaf is really seen. Phones sort by tile themselves and take the single pass
  const two = st.prepass == null ? D3D : st.prepass, I = bins[NK * 3]; if (I.n) flush(st.imp, I);
  for (let s = two ? 0 : 1; s < 2; s++) {
    if (two) { gl.depthFunc(s ? gl.EQUAL : gl.LEQUAL); gl.depthMask(!s); }
    const lit = two && s; if (lit) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    let p = use(lit ? litP(0) : progs.treeC); if (!s) gl.uniform2f(p.u('uA0'), a0, 1); for (let l = 0; l < 3; l++) for (let k = 0; k < NK; k++) drawPart(k, l, true);
    if (I.n) { p = use(lit ? litP(1) : st.pI); if (!s) gl.uniform2f(p.u('uA0'), a0, 1); gl.bindVertexArray(st.imp.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, I.n); stats.draws++; }
  }
  if (two) { gl.depthFunc(gl.LEQUAL); gl.depthMask(true); } flatFirst(false);
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(null);
};
// shadow maps: fewer, a little larger cards than the picture has, so that the sun finds its way through a crown
const SH = [[0, .50], [1, .28], [2, .15]], SHU = [[0, .64], [0, .36], [1, .22]];   // SHU: 極
smTrees = function smTreesXX(c) {
  if (!st.ready) return; const low = c.low || GQ.own('leaf') && GQ.q('leaf') === 'low', lo = low ? Math.max(1, c.i) : c.i, [lod, f0] = (GQ.u('leaf') ? SHU : SH)[c.low ? 1 : lo], f = AQ.on && GQ.r('leaf') > 2 || low ? f0 * .7 : f0; for (const b of bins) b.n = 0;
  for (let i = 0, n = trees.length, N = n + extra.length; i < N; i++) { const t = i < n ? trees[i] : extra[i - n]; if (WO.low ? t.y > WO.cy : t.low) continue; const k = t._kt === t.type && t._k != null ? t._k : kindOf(t), m = st.M[k], h = m.top * t.s * .5; if (c.vis(t.x, t.y + h, t.z, Math.max(h, m.rad * t.s) * 1.15)) put(bins[k], t, k, f, 1); }
  const p = progs.treeDepth; useP(p); for (let k = 0; k < NK; k++) if (bins[k].n) { drawBin(k, lod, bins[k], f); SM.casters += bins[k].n; } gl.bindVertexArray(null);
};
buildTreeMesh = function (type) { return { H: [7.2, 9.5, 10.5][type], shadowR: [4.4, 2.7, 2.6][type] }; };     // what the spell / gather code reads
bakeLeafAtlas = function () {
  try {
    initMeshes(); keepGL(bake); st.pI = program(IMP_VS, IMP_FS, 'treeImp');
    const vao = gl.createVertexArray(), inst = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); st.imp = { vao, inst, isz: 0 };
    st.ready = true;
  } catch (e) { reportError('[trees] ' + (e.stack || e)); }
};
XX.trees = { st, LOD, SH, PAL, palU, kindOf, bins, extra, add: addTree, stats: () => ({ verts: st.M.reduce((s, m) => s + m.verts, 0), meshMs: Math.round(st.ms), bakeMs: Math.round(st.bakeMs), res: st.res, ires: st.ires }) };
