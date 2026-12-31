// 72-mobkit-gl.js — XX.mobKit renderer: skinned instancing (bone rows in an RGBA32F texture), fur shells, surface modes, eyes, gameplay feedback,
// shadow / reflection / translucent passes. Units used: 20 (detail volume), 21 (bones); both are re-bound before every draw.
const XX = window.XX, KIT = XX.mobKit; if (!KIT) return;
const { eul, sst, clamp } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, TAU = Math.PI * 2;
const MAXI = 64, MAXB = 64, NF = 16, DU = 25, BU = 26;
const BT = new Float32Array(MAXI * MAXB * 12), IB = new Float32Array(MAXI * NF);
const G = KIT.gl = { ok: false, fail: false, det: null, bone: null, ibuf: null, p: {}, n: 0, tris: 0, draws: 0, stats: { add: 0, creatures: 0, tris: 0, draws: 0 } };

// ===============================================================================================================
// DETAIL VOLUME 64³: R strand profile (16³ jittered strands), G strand id, B soft fbm, A cell borders (8³ cells: pebbles, cracks)
// ===============================================================================================================
function* detailVolume() {
  const N = 64, D = new Uint8Array(N * N * N * 4), rnd = (() => { let s = 91173; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6D2B79F5 | 0; let t = Math.imul(s ^ (s >>> 14), s | 61); return ((t ^ (t >>> 13)) >>> 0) / 4294967296; }; })();
  const cells = c => { const P = new Float32Array(c * c * c * 4); for (let i = 0; i < c * c * c; i++) for (let k = 0; k < 4; k++) P[i * 4 + k] = rnd(); return P; }, C1 = 16, P1 = cells(C1), C2 = 8, P2 = cells(C2), lat = [8, 16, 32].map(n => { const a = new Float32Array(n * n * n); for (let i = 0; i < a.length; i++) a[i] = rnd(); return [n, a]; });
  const slab = (z0, z1) => {
    for (let z = z0; z < z1; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const o = ((z * N + y) * N + x) * 4;
      { const s = N / C1, fx = (x + .5) / s, fy = (y + .5) / s, fz = (z + .5) / s, ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz); let b = 9, id = 0; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = (((iz + k + C1) % C1) * C1 + (iy + j + C1) % C1) * C1 + (ix + i + C1) % C1, dx = ix + i + .15 + .7 * P1[q * 4] - fx, dy = iy + j + .15 + .7 * P1[q * 4 + 1] - fy, dz = iz + k + .15 + .7 * P1[q * 4 + 2] - fz, d = dx * dx + dy * dy + dz * dz; if (d < b) { b = d; id = P1[q * 4 + 3]; } } D[o] = clamp(255 * (1 - Math.sqrt(b) / .85), 0, 255); D[o + 1] = id * 255; }
      { const s = N / C2, fx = (x + .5) / s, fy = (y + .5) / s, fz = (z + .5) / s, ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz); let a = 9, b = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = (((iz + k + C2) % C2) * C2 + (iy + j + C2) % C2) * C2 + (ix + i + C2) % C2, dx = ix + i + P2[q * 4] - fx, dy = iy + j + P2[q * 4 + 1] - fy, dz = iz + k + P2[q * 4 + 2] - fz, d = dx * dx + dy * dy + dz * dz; if (d < a) { b = a; a = d; } else if (d < b) b = d; } D[o + 3] = clamp(255 * (Math.sqrt(b) - Math.sqrt(a)) * 1.5, 0, 255); }
      let s = 0, w = .57; for (let l = 0; l < 3; l++) { const n = lat[l][0], A = lat[l][1], fx = x * n / N, fy = y * n / N, fz = z * n / N, ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz); let u = fx - ix, v = fy - iy, t = fz - iz; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); t = t * t * (3 - 2 * t); const g = (i, j, k) => A[(((iz + k) % n) * n + (iy + j) % n) * n + (ix + i) % n], L = (a, b, t) => a + (b - a) * t; s += w * L(L(L(g(0, 0, 0), g(1, 0, 0), u), L(g(0, 1, 0), g(1, 1, 0), u), v), L(L(g(0, 0, 1), g(1, 0, 1), u), L(g(0, 1, 1), g(1, 1, 1), u), v), t); w *= .5; } D[o + 2] = clamp(s * 255, 0, 255);
    }
  };
  for (let z = 0; z < N; z += 2) { slab(z, z + 2); if (performance.now() > KIT.deadline) yield; }
  return D;
}

// ===============================================================================================================
// SHADERS
// ===============================================================================================================
const SKIN = `precision highp sampler3D;
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aJ;layout(location=3) in vec4 aWt;layout(location=4) in vec2 aU;
layout(location=5) in vec4 aT;layout(location=6) in vec4 aA;layout(location=7) in vec4 aB;layout(location=8) in vec4 aM;layout(location=9) in vec4 aX;
layout(location=10) in vec4 iA;layout(location=11) in vec4 iB;layout(location=12) in vec4 iC;layout(location=13) in vec4 iD;
uniform highp sampler2D mkB;
void mkRow(float j,float w,int row,inout vec4 a,inout vec4 b,inout vec4 c){if(w<=0.)return;int x=int(j+.5)*3;a+=w*texelFetch(mkB,ivec2(x,row),0);b+=w*texelFetch(mkB,ivec2(x+1,row),0);c+=w*texelFetch(mkB,ivec2(x+2,row),0);}
void mkSkin(out vec4 a,out vec4 b,out vec4 c){a=b=c=vec4(0.);int r=int(iA.x+.5);mkRow(aJ.x,aWt.x,r,a,b,c);mkRow(aJ.y,aWt.y,r,a,b,c);mkRow(aJ.z,aWt.z,r,a,b,c);mkRow(aJ.w,aWt.w,r,a,b,c);}
`;
// mkU: quality 0..3 | shells | longest fur (m) | detail tiles per metre
const VS = SKIN + `uniform vec4 mkU;out vec3 vW;out vec3 vN;out vec3 vT;out vec3 vP;out vec3 vC;out vec4 vA;out vec4 vB;out vec4 vM;out vec4 vX;out vec3 vUp;out vec2 vU;
flat out vec4 fA;flat out vec4 fB;flat out vec4 fC;flat out vec4 fD;
void main(){
 vec4 a,b,c;mkSkin(a,b,c);vec4 p=vec4(aP,1.);vec3 w=vec3(dot(a,p),dot(b,p),dot(c,p));mat3 R=transpose(mat3(a.xyz,b.xyz,c.xyz));
 vec3 N=normalize(R*aN.xyz+1e-6),T=normalize(R*aT.xyz+vec3(1e-5));float h=0.;
#ifdef SHELL
 float sN=mkU.y,k=sN-1.-float(gl_InstanceID%int(sN+.5));h=(k+1.)/sN;           // outermost shell first: early depth test
 float fk=pow(max(iD.w,.2),.62),L=aM.x*mkU.z*fk*(1.+.25*(texture(uH_dummy(),vec2(0.)).r));float ln=aX.y;
 vec2 wd=uWind.xy*uWind.z*(.5+.5*sin(uTime*2.3+dot(w.xz,vec2(1.7,1.1))))*.35;
 vec3 dir=N*(1.-ln*.72*sqrt(h))+T*ln*(.42+.50*h)+vec3(wd.x,-.22,wd.y)*h;w+=dir*L*h+N*.0015*fk;
#endif
 vW=w;vN=N;vT=T;vP=aP;vC=aT.xyz;vA=aA;vB=aB;vM=aM;
 if(aX.w>.002){float g=floor(fract(iA.x)*65536.+.5),c=aX.w*255.;vM.z*=(c<1.5?mod(g,32.):c<2.5?-mod(floor(g/32.),32.):floor(g/1024.))/15.5;}      // glow channels 1..3 of this creature (KIT.glow), packed behind the row number; 1 = twice the painted value; channel 2 is negative = light only in the seams between scales
 vX=vec4(aT.w,aX.x,h,aX.z);vUp=R*vec3(0.,1.,0.);vU=aU;fA=vec4(floor(aM.y*255.+.5),iA.yzw);fB=iB;fC=iC;fD=iD;
 gl_Position=uVP*vec4(w,1.);
}`.replace('*(1.+.25*(texture(uH_dummy(),vec2(0.)).r))', '');

// Fallback lighting with the signatures of the material library (docs/VISUAL_SPEC.md §1): used until window.XM_GLSL is merged
const XM_FALLBACK = `
float xf_D(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d+1e-6);}
vec3 xf_env(vec3 d,float r){vec3 up=mix(uHor,uZen,smoothstep(0.,.75,d.y)),dn=uAmb*vec3(.36,.33,.28);vec3 c=mix(dn,up,smoothstep(-.12-.5*r,.12+.5*r,d.y));return c*c;}
vec3 xf_light(vec3 alb,vec3 N,vec3 V,vec3 P,float rough,float metal,float ao,float sh,vec3 trans){
 vec3 A=alb*alb,H=normalize(V+uL);float nl=dot(N,uL),nv=clamp(dot(N,V),.02,1.),nh=max(dot(N,H),0.),vh=clamp(dot(V,H),0.,1.),l=max(nl,0.),a=max(rough*rough,.004);
 vec3 F0=mix(vec3(.04),A,metal),sun=uSunC*(uSunC+2.*uAmb),F=F0+(1.-F0)*pow(1.-vh,5.);float k=(rough+1.)*(rough+1.)*.125,g=1./((nv*(1.-k)+k)*(l*(1.-k)+k)*4.+1e-3);
 vec3 df=A*(1.-metal);vec3 up=uAmb*mix(vec3(1.),uZen/max(dot(uZen,vec3(.333)),.05),.22),gd=uAmb*vec3(.62,.58,.5);vec3 amb=mix(gd,up,N.y*.5+.5);amb*=amb;
 vec3 c=df*(sun*l*sh+amb*ao)+trans*trans*sun*sh*max(-nl*.8+.2,0.)*.9+trans*trans*amb*.35;
 c+=sun*l*sh*F*min(xf_D(nh,a)*g,24.);vec3 R=reflect(-V,N);float so=clamp(pow(nv+ao,exp2(-12.*rough-1.))-1.+ao,0.,1.);vec3 Fe=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);
 c+=xf_env(R,rough)*Fe*so*mix(1.,.35,rough);return sqrt(max(c,0.));}
vec3 xmLight(vec3 alb,vec3 N,vec3 V,vec3 P,float rough,float metal,float ao,float sh){return xf_light(alb,N,V,P,rough,metal,ao,sh,vec3(0.));}
vec3 xmLightT(vec3 alb,vec3 N,vec3 V,vec3 P,float rough,float ao,float sh,vec3 trans){return xf_light(alb,N,V,P,rough,0.,ao,sh,trans);}
`;
const FSH = () => `precision highp sampler3D;
in vec3 vW;in vec3 vN;in vec3 vT;in vec3 vP;in vec3 vC;in vec4 vA;in vec4 vB;in vec4 vM;in vec4 vX;in vec3 vUp;in vec2 vU;flat in vec4 fA;flat in vec4 fB;flat in vec4 fC;flat in vec4 fD;out vec4 o;
#define fMode int(fA.x+.5)   // carried in fA.x: phones may allow only 15 varying vectors
uniform highp sampler3D mkD;uniform vec4 mkU;uniform vec4 mkTip;uniform vec4 mkPm;   // mkTip: guard-hair tip colour, amount | mkPm: strand sharpness, sheen, wetness, detail scale
#ifdef GHOST
uniform highp sampler2D uSceneD;
#endif
#define XM_LAMP 1
${typeof window.XM_GLSL === 'string' && window.XM_GLSL ? window.XM_GLSL : XM_FALLBACK}
float gPx;                                                       // pixel size on the surface, metres in rest space
vec4 dt(vec3 p){return texture(mkD,p);}
float fd(float cell){return 1.-smoothstep(.3,.95,gPx/cell);}     // detail of this size fades before it shimmers
vec3 bump(vec3 N,float h){vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(max(abs(det),1e-9)*N-g);}
vec3 bump3(vec3 N,float h,float hx,float hy){vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);vec3 g=sign(det)*((hx-h)*r1+(hy-h)*r2);return normalize(max(abs(det),1e-9)*N-g);}   // same with the heights one pixel right / up given: no 2×2 blocks
vec3 sunLin(){return uSunC*(uSunC+2.*uAmb);}
vec3 dec(vec3 c){return c*c;} vec3 enc(vec3 c){return sqrt(max(c,0.));}
float dissolve(out float edge){edge=0.;if(fA.w<=0.)return 1.;float n=dt(vP*2.1+fA.y).b*.7+dt(vP*6.3).r*.3,t=fA.w*1.12-.06;if(n<t)return 0.;edge=1.-smoothstep(t,t+.045,n);return 1.;}
struct Sf{float al;vec3 alb;vec3 N;float rough;float metal;float ao;vec3 trans;float coat;float coatR;vec3 em;};
// two-colour coat: pattern value crosses .5 with a crisp edge broken up by hair
vec3 coatC(float jit){float w=max(fwidth(vB.a),.02);float p=smoothstep(.5-w,.5+w,vB.a+jit);return mix(vA.rgb,vB.rgb,p*step(.004,vB.a));}
float plush(float a,float b){return mix(a,b,min(mkPm.w,1.));}      // contrast of strands and locks: a = plush coat (def.relief 0), b = normal
float furBase(out vec4 d0){vec3 q=vP*mkU.w;d0=dt(q);if(mkU.x<1.)return .62+(d0.r-.45)*.6;vec3 s=vC*(.30/16.);float a=d0.r;a+=dt(q+s).r+dt(q-s).r+dt(q+2.*s).r+dt(q-2.*s).r;if(mkU.x>1.5){a+=dt(q+3.*s).r+dt(q-3.*s).r;a/=7.;}else a/=5.;return clamp((a-.42)*2.6+.5,0.,1.);}
// locks: clumps of hair 1–4 cm wide, drawn out along the comb direction; they stay visible when single strands are below a pixel. 0 gap .. 1 ridge. def.relief < 1 evens them out (plush coats)
float clump(vec3 q){vec3 c=vC*.20*.21,p=q*.21+.31;float a=dt(p).r+dt(p+c).r+dt(p-c).r+dt(p+2.*c).r+dt(p-2.*c).r;return mix(.8,clamp((a*.2-.43)*2.7+.5,0.,1.),min(mkPm.w,1.));}
vec3 furLight(vec3 alb,vec3 N,vec3 T,vec3 V,float h,float ao,float sh,float tr){
 vec3 Nb=normalize(N+T*.22);vec3 c=dec(xmLight(alb,Nb,V,vW,.88,0.,ao,sh));vec3 S=sunLin();float nl=dot(N,uL),nv=clamp(dot(N,V),0.,1.);
 float tl=dot(T,uL),tv=dot(T,V),cs=sqrt(max(0.,1.-tl*tl))*sqrt(max(0.,1.-tv*tv))-tl*tv;float m=smoothstep(-.15,.45,nl)*sh*ao;
 c+=S*m*mkPm.y*(.030*pow(max(cs,0.),46.)+alb*.16*pow(max(cs-.02,0.),11.));                                  // two anisotropic lobes: white cuticle, coat-coloured
 float bl=pow(clamp(dot(-V,uL)*.5+.5,0.,1.),4.),rm=pow(1.-nv,2.4);c+=S*sh*alb*bl*rm*(.35+.9*h)*1.5;               // backlit rim: light through the tips
 vec3 sk=mix(uHor,uZen,.4);c+=sk*sk*alb*rm*.28*(.3+.7*h)*ao;return c;}
// surface heights in metres, sampled one pixel right / up for bump3
float stoneH(vec3 p){vec4 a=dt(p*.55),b=dt(p*2.3+.2),e=dt(p*7.9);return (b.b-.5)*.018+(e.b-.5)*.007*fd(.02)-(1.-smoothstep(.0,.05+.05*b.b+gPx*.9,a.a))*.007;}
float barkH(vec3 p){vec3 q=p*3.2-vC*dot(p*3.2,vC)*.86;return (dt(q).b-.5)*.022+(dt(q*3.3+.4).b-.5)*.006;}
// overlapping scales: u along the body (towards the tail), v around it. Returns height 0..1; id, rim occlusion, distance along the scale
float scaleTile(vec2 uv,float tip,out vec2 id,out float occ,out float al,out float dv){
 float r=floor(uv.x),f=uv.x-r;float s0=mod(r,2.)*.5,s1=mod(r-1.,2.)*.5;float v1=fract(uv.y+s1)-.5,a1=tip*sqrt(max(0.,1.-4.*v1*v1));float k;
 if(f<a1){id=vec2(r-1.,floor(uv.y+s1));dv=v1;al=(f+1.)/(1.+tip);occ=1.;k=al;}
 else{float v0=fract(uv.y+s0)-.5;id=vec2(r,floor(uv.y+s0));dv=v0;al=f/(1.+tip);occ=smoothstep(0.,.32,f-a1);k=al;}
 return (.25+.75*k)*(1.-.9*dv*dv*2.);}
float scaleH(vec2 uv){vec2 id;float o,a,d,h=scaleTile(uv,.78,id,o,a,d);return h+(1.-smoothstep(0.,.07,abs(d)))*(1.-a)*.25-(1.-o)*.18;}
float bellyH(float u){float f=fract(u);return smoothstep(0.,.75,f)-smoothstep(.86,1.,f);}
Sf surface(float sh,vec3 V){
 Sf s;s.al=1.;s.N=normalize(vN);
#ifndef GHOST
 if(!gl_FrontFacing&&(fMode==14||fMode==15||fMode==16))s.N=-s.N;
#endif
 s.alb=vA.rgb;s.rough=vM.w;s.metal=vX.w;s.ao=vA.a;s.trans=vec3(0.);s.coat=0.;s.coatR=.12;s.em=vec3(0.);float Q=mkU.x;int m=fMode;
 float big=dt(vP*1.1+3.1).b-.5;
 if(m==1){                                                         // ---- scales (uv) with belly plates where the pattern is > .5
  vec2 ux=dFdx(vU),uy=dFdy(vU);ux.y-=floor(ux.y+.5)*step(.5,abs(ux.y));uy.y-=floor(uy.y+.5)*step(.5,abs(uy.y));vec2 w=abs(ux)+abs(uy);float det=1.-smoothstep(.28,.75,max(w.x,w.y));float belly=smoothstep(.44,.56,vB.a);vec3 A=vA.rgb,B=vB.rgb;
  if(belly<.5){vec2 id;float occ,al,dv;float h=scaleTile(vU,.78,id,occ,al,dv);float rn=hash12(id+17.);
   vec3 c=A*mix(.72,1.22,rn*.6+.4*al);c=mix(c,A*1.5+.03,smoothstep(.80,.97,al)*.5);c=mix(c,A*.35,smoothstep(.35,0.,al)*.55);s.alb=mix(A*.93,c,det);
   if(Q>.5&&det>.01){s.N=normalize(mix(s.N,bump3(s.N,scaleH(vU)*mkPm.w*.0075*fD.w,scaleH(vU+ux)*mkPm.w*.0075*fD.w,scaleH(vU+uy)*mkPm.w*.0075*fD.w),det*.95));}s.ao*=mix(.86,mix(.38,1.,occ),det);s.rough=mix(s.rough+.12,s.rough*mix(.8,1.35,rn),det);
   float ir=pow(1.-min(abs(dot(s.N,V)),1.),2.);s.alb+=A.zxy*ir*.35*(rn-.2)*det;s.em+=dec(B)*max(-vM.z,0.)*mix(.16,(1.-smoothstep(.05,.45,occ))*1.3,det);}
  else{float f=fract(vU.x),r=floor(vU.x);float rn=hash12(vec2(r,3.));s.alb=mix(B*.96,B*mix(.86,1.08,rn)*mix(.6,1.,smoothstep(0.,.2,f)),det);if(Q>.5)s.N=normalize(mix(s.N,bump3(s.N,bellyH(vU.x)*mkPm.w*.007*fD.w,bellyH(vU.x+ux.x)*mkPm.w*.007*fD.w,bellyH(vU.x+uy.x)*mkPm.w*.007*fD.w),det));s.ao*=mix(1.,smoothstep(-.05,.18,f)*.5+.5,det);s.rough=s.rough*1.1;}
  s.alb*=1.+big*.35;s.coat=mkPm.z;s.coatR=.10+.08*dt(vP*5.).b;}
 else if(m==2||m==4){                                              // ---- pebbled / wet skin
  float cs=m==2?1.:.22,fq=m==2?1.:2.2;vec4 d=dt(vP*mkU.w*.42*fq),e=dt(vP*mkU.w*1.3*fq+.37);float f1=fd(.012/fq),f2=fd(.004);float h=(smoothstep(0.,.55,d.a)*.0022*f1+smoothstep(0.,.5,e.a)*.0007*f2)*cs*fD.w;
  s.alb=coatC((d.b-.5)*.35)*(1.+big*.5)*mix(1.,mix(.62,1.08,smoothstep(0.,.4,d.a)),f1*cs);if(Q>.5)s.N=bump(s.N,h*mkPm.w);s.ao*=mix(1.,.6+.4*smoothstep(0.,.35,d.a),f1*cs);s.rough*=.85+.4*e.b;s.coat=mkPm.z*(m==4?1.:.8);s.coatR=.14+.12*d.b;s.trans=s.alb*vX.x*vec3(1.,.42,.3);}
 else if(m==3||m==17){                                             // ---- chitin / horn plates: hard, layered, pitted
  vec4 d=dt(vP*mkU.w*.5),e=dt(vP*mkU.w*2.1);float f1=fd(.01);s.alb=coatC((d.b-.5)*.2)*(.82+.4*d.b);if(Q>.5)s.N=bump(s.N,((d.b-.5)*.0022-smoothstep(.62,.9,e.r)*.0006*fd(.003))*f1*fD.w*mkPm.w);s.ao*=1.-.25*smoothstep(.6,.9,e.r)*fd(.004);s.rough=s.rough*(.7+.6*d.b);s.coat=mkPm.z;s.coatR=.16;float ir=pow(1.-min(abs(dot(s.N,V)),1.),3.);s.alb=mix(s.alb,s.alb.gbr*1.6+.02,ir*.4);}
 else if(m==5||m==16){                                             // ---- feather vanes / leaves: uv.x −1..1 across, uv.y along
  float x=vU.x,y=vU.y;float bar=sin((y*46.+abs(x)*9.)*3.1416);float f=1.-smoothstep(.2,.7,fwidth(y*46.));s.alb=mix(vA.rgb,vB.rgb,.0)*(1.+.16*bar*f)*(1.-.35*(1.-smoothstep(.0,.07,abs(x))));if(m==16)s.alb=vA.rgb*(.8+.4*dt(vP*3.+fA.y).b)*(1.+.3*(1.-smoothstep(.0,.06,abs(x))));if(Q>.5)s.N=bump(s.N,(bar*.0004*f-abs(x)*.0012)*fD.w);s.trans=s.alb*vX.x*(m==16?vec3(1.2,1.25,.5):vec3(1.));}
 else if(m==6){                                                    // ---- stone: strata, pits, cracks, moss on top
  vec4 a=dt(vP*.55),b=dt(vP*2.3+.2),e=dt(vP*7.9);float cr=1.-smoothstep(.0,.05+.05*b.b+gPx*.9,a.a);s.alb=vA.rgb*(.66+.42*b.b+.32*e.b);s.alb=mix(s.alb,s.alb*.35,cr*.75);float ms=smoothstep(.52,.68,s.N.y*.45+b.b*.7)*vB.a;s.alb=mix(s.alb,vB.rgb*(.6+.8*e.b),ms);if(Q>.5){float k=fD.w*mkPm.w;s.N=bump3(s.N,stoneH(vP)*k,stoneH(vP+dFdx(vP))*k,stoneH(vP+dFdy(vP))*k);}s.ao*=1.-.55*cr;s.rough=mix(.82,.95,ms)-.12*b.b;}
 else if(m==7||m==8){                                              // ---- wood, bark / bamboo: grain along the comb direction
  vec3 q=vP*3.2-vC*dot(vP*3.2,vC)*.86;vec4 a=dt(q),b=dt(q*3.3+.4);float cr=smoothstep(.42,.2,a.b);if(m==7){s.alb=vA.rgb*(.55+.75*a.b)*(.8+.35*b.b);s.alb=mix(s.alb,s.alb*.32,cr);if(Q>.5){float k=fD.w*mkPm.w;s.N=bump3(s.N,((a.b-.5)*.022+(b.b-.5)*.006)*k,barkH(vP+dFdx(vP))*k,barkH(vP+dFdy(vP))*k);}s.ao*=1.-.5*cr;s.alb=mix(s.alb,vB.rgb*(.6+.7*b.b),vB.a*smoothstep(.45,.6,a.b*.5+s.N.y*.4));s.rough=.85;}
  else{s.alb=vA.rgb*(.86+.28*b.b);s.alb=mix(s.alb,vB.rgb,smoothstep(.45,.55,vB.a));s.rough=.38+.2*b.b;s.coat=.25;s.coatR=.3;}}
 else if(m==9){                                                    // ---- bone, claw, tooth, horn: growth rings, translucent tip
  float t=vB.a;vec4 b=dt(vP*9.);float ring=sin(vU.x*70.+b.b*5.);s.alb=vA.rgb*(.84+.3*b.b)*(1.+.06*ring*fd(.004));s.ao*=mix(.62,1.,smoothstep(0.,.35,t));s.rough=clamp(s.rough+.18*(b.b-.5),.12,1.);if(Q>.5)s.N=bump(s.N,(ring*.0003+(b.b-.5)*.001)*fd(.005)*fD.w);s.trans=s.alb*.25*smoothstep(.4,1.,t);s.coat=.35*(1.-s.rough);s.coatR=.2;}
 else if(m==10){vec2 u=vU*vec2(60.,220.);float f=1.-smoothstep(.25,.7,max(fwidth(u.x),fwidth(u.y)));s.alb=vA.rgb*(1.+f*.12*sin(u.x*6.28)*sin(u.y*6.28))*(.85+.3*dt(vP*2.).b);s.rough=.9;s.trans=s.alb*vX.x*.6;}
 else if(m==11){                                                   // ---- crystal / spirit body: inner fractures, fresnel, glow
  vec3 R=refract(-V,s.N,.72);vec4 a=dt(vP*1.7+R*.09),b=dt(vP*4.1+R*.2);float in1=smoothstep(.1,.0,abs(a.b-.5))+.5*smoothstep(.12,0.,abs(b.b-.5));float nv=min(abs(dot(s.N,V)),1.);s.alb=mix(vA.rgb*.55,vB.rgb,.25+.5*a.b);s.em+=dec(mix(vA.rgb,vec3(1.),.25))*(in1*.45+pow(1.-nv,2.5)*.7)*(.25+vM.z*1.6);s.rough=.09;s.coat=.6;s.coatR=.04;s.trans=vA.rgb*.6;}
 else if(m==12){vec4 b=dt(vP*3.1),e=dt(vP*11.);float pit=smoothstep(.55,.8,b.b*.6+e.b*.4);s.alb=mix(vA.rgb*(.8+.4*e.b),vB.rgb,pit*vB.a);s.metal=mix(vX.w,.0,pit*.8);s.rough=clamp(s.rough+.3*(b.b-.4)+pit*.3,.12,.95);if(Q>.5)s.N=bump(s.N,(e.b-.5)*.0025*fD.w*fd(.01));}
 else if(m==14){                                                   // ---- fins, webs: rays and veined membrane
  float x=fract(vU.x),rw=fwidth(vU.x),ry=(1.-smoothstep(.07-rw*.5,.10+rw,min(x,1.-x)))*(1.-smoothstep(.35,1.,rw));float v=vU.y;vec4 a=dt(vP*4.);float ve=smoothstep(.06,.0,abs(a.b-.5))*.5;s.alb=mix(vA.rgb,vB.rgb,smoothstep(.15,1.,v))*(.8+.4*a.b);s.alb=mix(s.alb,vB.rgb*.55,ry*.7);s.alb*=1.-ve*.35;s.trans=mix(vA.rgb,vB.rgb,.5)*vX.x*(1.-ry*.7);s.coat=mkPm.z;s.coatR=.18;s.rough=.4;
  {float q=a.b*.75+.12-smoothstep(.70,1.05,v)*.95,w=max(fwidth(q),.01);s.al=v>.7?smoothstep(-w,w,q):1.;}}
 else if(m==15){                                                   // ---- hair card: strands across, broken tips
  float x=vU.x,y=vU.y;float st=vnoise(vec2(x*9.+fA.y*9.+vC.x*7.,y*1.1)),fi=vnoise(vec2(x*37.,y*1.6+vC.z*9.));{float q=st*.62+fi*.38-((y-.25)*1.05+abs(x)*.30-.22),w=max(fwidth(q),.02);s.al=y>.25?smoothstep(-w,w,q):1.;}s.alb=mix(vA.rgb,vB.rgb,.0)*(.42+1.05*mix(st,fi,.6));s.ao*=mix(.55,1.,smoothstep(0.,.35,y));s.rough=.6;s.trans=s.alb*.5;}
 return s;}
void eye(vec3 V,float sh,out vec3 lin){
 vec3 N=normalize(vN),Gz=normalize(vT),U=normalize(vUp),Rw=normalize(cross(U,Gz));U=cross(Gz,Rw);vec2 u=vU;float R=vM.x;float seed=fA.y;
 vec3 Vl=vec3(dot(V,Rw),dot(V,U),dot(V,Gz));float inI=1.-smoothstep(R*.92,R*1.12,length(u));vec2 u2=u-Vl.xy/(1.34*max(Vl.z,.45))*.26*R*inI;float r=length(u2)/R,a=atan(u2.y,u2.x);
 float fib=vnoise(vec2(a*9.+3.,r*2.2))*.55+vnoise(vec2(a*23.,r*4.))*.45;vec3 ir=vA.rgb*mix(.38,1.5,fib)*mix(1.25,.75,smoothstep(.3,.95,r));ir=mix(ir,ir*1.25+vec3(.05,.03,0.),smoothstep(.55,.42,r)*.6);ir*=1.-.82*smoothstep(.80,1.,r);
 float sl=vB.a*2.-1.;vec2 pr=sl>=0.?vec2(mix(.40,.13,sl),mix(.40,.84,sl)):vec2(mix(.40,.84,-sl),mix(.40,.15,-sl));float ck=vX.w;pr=mix(pr,vec2(.66),ck);ir=mix(ir,vA.rgb*mix(.45,2.1,smoothstep(.35,-.85,u2.y/R))*(1.-.75*smoothstep(.82,1.,r)),ck);float pd=length(u2/R/pr),pw=fwidth(pd)+.03;float pu=1.-smoothstep(1.-pw,1.+pw,pd);
 vec3 sc=vB.rgb*(.8+.25*vnoise(u*9.));sc=mix(sc,sc*vec3(.9,.55,.5),smoothstep(.6,.95,length(u))*.6);float iw=fwidth(r)+.05;vec3 alb=mix(mix(ir,vec3(.012,.011,.012),pu),sc,smoothstep(1.-iw,1.+iw,r));
 float lidT=fract(uTime*.19+seed*7.);float bk=smoothstep(.0,.012,lidT)*(1.-smoothstep(.022,.04,lidT));if(fA.w>.02)bk=1.;bk*=1.-step(.5,ck);float ao=vA.a*mix(.45,1.,smoothstep(.75,.0,u.y-.25));
 vec3 Nc=normalize(N+(Rw*u.x+U*u.y)*.55*inI-Gz*0.);lin=dec(xmLight(alb,N,V,vW,.6,0.,ao,sh));
 vec3 ct=dec(xmLight(vec3(0.),Nc,V,vW,.055,0.,min(1.,ao+.25),max(sh,.25)));lin+=ct*1.6;vec3 rf=reflect(-V,Nc);float gl=smoothstep(.955,.985,dot(rf,normalize(vec3(.35,.86,.3)+uL*.35)));lin+=(uZen*uZen*.8+uAmb*uAmb*.7)*gl;
 vec3 aur=mix(vA.rgb,fD.rgb,step(.001,fB.w)*.65);float pw2=vM.z*mix(.25,1.,uNight)+min(fC.y*4.,1.)+abs(fC.z)*.22;lin+=dec(aur)*pw2*(1.-pu*.75)*(1.-smoothstep(.85,1.05,r))*1.6+dec(aur)*pw2*pow(max(Vl.z,0.),6.)*pu*.35;
 if(bk>.5*(1.-u.y)+.001&&bk>.0){vec3 lc=vec3(vM.w,vX.y,0.);lin=dec(xmLight(vec3(vM.w,vX.y,vX.y*.95),N,V,vW,.7,0.,ao*.8,sh));}}
void main(){
 if(vW.y<uClipY)discard;
#ifdef GHOST
 if(gl_FragCoord.z>texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)discard;
#endif
 float ed;if(dissolve(ed)<.5)discard;gPx=length(fwidth(vP))*.7;
 vec3 V=normalize(uCam-vW),N=normalize(vN);float sh=treeSh1(vW,N);vec3 lin;float al=1.;float h=vX.z;vec3 nn=N;
#ifdef SHELL
 float fk=pow(max(fD.w,.2),.38);vec3 q=vP*mkU.w*fk;vec4 d=dt(q),k=dt(q*.21+.31);float cl=clump(q);float fl=vM.x*mkU.z;if(fl<.0012)discard;
 float len=mix(.62,1.,d.g)*mix(.60,1.,cl),t=(h+(fract(d.g*7.31)-.5)*1.2/mkU.y)/len;float th=mix(.18,.93,pow(clamp(t,0.,1.),mkPm.x));float aa=max(fwidth(d.r)*1.1,.05);al=smoothstep(th-aa,th+aa,d.r)*step(t,1.);
 al*=smoothstep(.0012,.004,fl);if(al<.06)discard;
 float nv=abs(dot(N,V));vec3 T=normalize(vT*(.55+.5*h)*vX.w*0.+normalize(vT+N*(.9-.75*h)));T=normalize(T+(d.g-.5)*.35*cross(N,vT));
 float sf=fd(.0065);vec3 alb=coatC((d.g-.5)*.26+(.5-cl)*.22);alb*=mix(plush(.94,.76),plush(1.05,1.18),d.g)*mix(plush(.98,.88),plush(1.02,1.10),k.g)*mix(1.,mix(.66,1.17,cl),fd(.016))*(1.+(dt(vP*1.3+fA.y).b-.5)*plush(.05,.35));alb=mix(alb,mkTip.rgb,mkTip.a*vX.y*mix(.45,smoothstep(.42,.95,t),sf)*(.4+.6*d.g));
 alb*=.93+.14*fract(fA.y*7.13);float ao=vA.a*mix(plush(.90,.80),mix(plush(.78,.46),1.,pow(h,.7)),sf)*mix(1.,mix(.80,1.,cl),fd(.016));
#else
 vec3 alb;float ao=vA.a;
 if(fMode==13){eye(V,sh,lin);}
 else if(fMode==0){                                                // ---- fur base coat: strand streaks along the comb direction, bare skin where the fur is short
  vec4 d;float s=furBase(d),cl=mkU.x<1.?.5:clump(vP*mkU.w*pow(max(fD.w,.2),.38));float bare=1.-smoothstep(.0008,.0035,vM.x*mkU.z),f=fd(.006);alb=coatC(((s-.5)*.36+(.5-cl)*.22)*(1.-bare));alb*=mix(1.,mix(plush(.90,.66),plush(1.05,1.22),s),f*(1.-bare))*mix(1.,mix(.66,1.14,cl),fd(.016)*(1.-bare)*step(1.,mkU.x)*smoothstep(.004,.02,vM.x*mkU.z))*(1.+(dt(vP*1.3+fA.y).b-.5)*plush(.05,.35));alb*=.93+.14*fract(fA.y*7.13);
  float under=mkU.y>1.5?plush(.94,.74):1.;alb=mix(alb,mix(alb,mkTip.rgb,.4),mkTip.a*vX.y*(1.-bare)*.8);
  if(bare>.02){vec4 e=dt(vP*mkU.w*1.6);float g=smoothstep(0.,.35,e.a);alb*=mix(1.,.72+.32*g,bare*fd(.004));if(mkU.x>.5)nn=bump(N,g*.0006*fD.w*bare*fd(.004));}
  if(mkU.x>1.5)nn=normalize(mix(nn,bump(N,s*.0016*fD.w),.6*f*(1.-bare)));ao*=mix(1.,mix(plush(.92,.7),1.,s)*under,1.-bare);
  vec3 c0=furLight(alb,nn,normalize(vT+N*.25),V,.35,ao,sh,0.);
  if(bare>.02){vec3 b0=dec(xmLightT(alb,nn,V,vW,vM.w,ao,sh,alb*vX.x*vec3(1.,.4,.28)));b0+=dec(xmLight(vec3(0.),nn,V,vW,.2,0.,ao,sh))*mkPm.z*(1.-vM.w);c0=mix(c0,b0,bare);}
  float tr=vX.x;if(tr>.01)c0+=dec(alb*vec3(1.2,.62,.45))*sunLin()*sh*tr*max(dot(-N,uL)*.8+.15,0.)*.8;lin=c0;}
 else{Sf s=surface(sh,V);nn=s.N;al=s.al;if(al<.04)discard;alb=s.alb*(.93+.14*fract(fA.y*7.13));
#endif
#ifndef SHELL
 #define TINTED 1
#endif
 // affix: a breath of colour in the coat, never a repaint
 vec3 tc=fB.rgb/max(dot(fB.rgb,vec3(.33)),.2);float lum=dot(alb,vec3(.3,.55,.15));alb=lum+(alb-lum)*fC.x;alb*=mix(vec3(1.),tc,fB.w*.34);
 if(fC.w>0.)alb=mix(alb,vec3(.62,.78,.88),fC.w*.75);
#ifdef SHELL
 lin=furLight(alb,N,T,V,h,ao,sh,0.);
#else
  s.alb=alb;if(s.trans.r+s.trans.g+s.trans.b>.001)lin=dec(xmLightT(s.alb,s.N,V,vW,s.rough,s.ao,sh,s.trans));else lin=dec(xmLight(s.alb,s.N,V,vW,s.rough,s.metal,s.ao,sh));
  if(s.coat>0.)lin+=dec(xmLight(vec3(0.),normalize(mix(s.N,N,.45)),V,vW,s.coatR,0.,s.ao,sh))*s.coat;lin+=s.em;ao=s.ao;}
#endif
 float ndv=clamp(dot(N,V),0.,1.),fre=pow(1.-ndv,3.);
 vec3 aur=dec(fD.rgb);
 // authored markings and affix veins glow in the creature's element colour
 float pulse=.72+.28*sin(uTime*2.6+fA.y*20.);if(fMode!=13&&fMode!=11){float mk=max(vM.z,0.);
#ifdef SHELL
  mk*=.55;
#endif
  lin+=mix(dec(vA.rgb)*1.6,aur,step(.001,fB.w)*.7)*mk*pulse*1.5;
  if(fC.y>.03){vec3 vq=vP*.42;vec4 vw4=dt(vP*1.9+fA.y);vec4 vn=dt(vq+(vw4.b-.5)*.10+fA.y);float vw=.05+gPx*2.2,vv=smoothstep(vw,vw*.25,vn.a)+.22*smoothstep(vw*4.,0.,vn.a);vv*=min(1.,.06/vw)*smoothstep(.44,.60,dt(vP*.55+.4+fA.y).b);lin+=aur*vv*min(fC.y,.5)*4.5*pulse;}}
 // rank rim: warm for elites, violet for lords — only a thin edge light
 if(fC.z!=0.){vec3 rc=fC.z>0.?vec3(1.,.62,.18):vec3(.55,.28,1.);lin+=rc*fre*abs(fC.z)*
#ifdef SHELL
 .10*h
#else
 .16
#endif
 *pulse;}
 if(fC.w>0.){vec4 ic=dt(vP*2.7);lin=mix(lin,dec(xmLight(vec3(.72,.86,.95),normalize(N+(vec3(ic.b,ic.r,ic.g)-.5)*.5),V,vW,.12,0.,ao,sh))*1.15,fC.w*(.35+.4*ic.b));lin+=vec3(.25,.42,.55)*fre*fC.w;}
 lin=mix(lin,vec3(1.35,1.12,.92),fA.z*(.30+.55*fre));lin+=mix(vec3(.75,.5,1.),aur,fD.r>1.3?1.:.5)*ed*2.2;
 vec3 col=fog(enc(lin),vW);
#ifdef GHOST
 float ga=clamp((vX.w>0.?vX.w:.55)*(.35+.65*pow(1.-min(abs(dot(N,V)),1.),1.3)),0.,1.)*(1.-fA.w*.5);if(fMode==15||fMode==14||fMode==16)ga=.62*(1.-vU.y*.55);o=vec4(col*ga,ga);
#else
 o=vec4(col,al);
#endif
}`;
const DVS = SKIN + `uniform vec4 mkU;void main(){vec4 a,b,c;mkSkin(a,b,c);vec4 p=vec4(aP+aN.xyz*aM.x*mkU.z*step(aM.y,.001)*.30*step(1.5,mkU.y),1.);gl_Position=uVP*vec4(dot(a,p),dot(b,p),dot(c,p),1.);if(iA.w>.62)gl_Position=vec4(2.,2.,2.,1.);}`;

(XX.warm = XX.warm || []).push(() => [[VS, FSH()], ['#define SHELL\n' + VS, '#define SHELL\n' + FSH()], [VS, '#define GHOST\n' + FSH()]]);   // [boot]
function initGL() {
  G.p.body = program(VS, FSH(), 'mkBody'); G.p.shell = program('#define SHELL\n' + VS, '#define SHELL\n' + FSH(), 'mkShell'); G.p.ghost = program(VS, '#define GHOST\n' + FSH(), 'mkGhost');
  for (const k in G.p) { gl.useProgram(G.p[k]); gl.uniform1i(G.p[k].u('mkD'), DU); gl.uniform1i(G.p[k].u('mkB'), BU); }
  gl.activeTexture(gl.TEXTURE0 + BU); G.bone = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, G.bone); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, MAXB * 3, MAXI);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.activeTexture(gl.TEXTURE0 + DU); G.det = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, G.det); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 1, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 128])); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.activeTexture(gl.TEXTURE0);
  KIT.later(detailVolume(), D => { gl.activeTexture(gl.TEXTURE0 + DU); gl.deleteTexture(G.det); G.det = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, G.det); gl.texStorage3D(gl.TEXTURE_3D, 7, gl.RGBA8, 64, 64, 64); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, 64, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, D); gl.generateMipmap(gl.TEXTURE_3D); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.activeTexture(gl.TEXTURE0); });
  G.ibuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, G.ibuf); gl.bufferData(gl.ARRAY_BUFFER, IB.byteLength, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, null); G.ok = true;
}
function upload(M) {
  const g = M.gl = { geo: gl.createBuffer(), idx: gl.createBuffer(), vao: new Map(), it: M.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, is: M.idx.BYTES_PER_ELEMENT };
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, g.geo); gl.bufferData(gl.ARRAY_BUFFER, M.geo, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.idx, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
}
function vaoOf(M, key) {
  const g = M.gl; let v = g.vao.get(key); if (v) return v; const pb = gl.createBuffer(), GS = KIT.GST, PS = KIT.PST; v = gl.createVertexArray(); gl.bindVertexArray(v);
  const at = (l, n, t, nm, st, of) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, st, of); }, F = gl.FLOAT, B = gl.UNSIGNED_BYTE, S = gl.BYTE;
  gl.bindBuffer(gl.ARRAY_BUFFER, g.geo); at(0, 3, F, false, GS, 0); at(1, 4, S, true, GS, 12); at(2, 4, B, false, GS, 16); at(3, 4, B, true, GS, 20); at(4, 2, F, false, GS, 24);
  gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, M.paints.get(key), gl.STATIC_DRAW); at(5, 4, S, true, PS, 0); at(6, 4, B, true, PS, 4); at(7, 4, B, true, PS, 8); at(8, 4, B, true, PS, 12); at(9, 4, B, true, PS, 16);
  gl.bindBuffer(gl.ARRAY_BUFFER, G.ibuf); for (let k = 0; k < 4; k++) at(10 + k, 4, F, false, NF * 4, k * 16);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); g.vao.set(key, v); return v;
}

// ===============================================================================================================
// FRAME: begin → add(creature) … → end; then draw() per pass
// ===============================================================================================================
const EN = []; for (let i = 0; i < MAXI; i++) EN.push({ e: null, M: null, key: '', lod: 0, sh: 0, sm: 0, d: 0, ord: 0, main: true, sc: 1, I: new Float32Array(NF), row: i, gk: 0 }); let nE = 0;
const BA = []; for (let i = 0; i < MAXI * 2; i++) BA.push({ M: null, key: '', lod: 0, first: 0, n: 0, sh: 0, sm: 0, x: 0, z: 0, r: 0 }); let nB = 0, nSh = 0, mainB = 0; const ORD = [];
const E9 = new Float64Array(9), EA = new Float64Array(9), EB = new Float64Array(9), MID = new Map(), ZERO3 = [1, .88, .55];
const qual = () => { const q = typeof qName === 'string' ? qName : 'med'; let l = q === 'low' ? 0 : q === 'med' ? 1 : q === 'high' ? 2 : 3; if (typeof AQ !== 'undefined' && AQ && AQ.on && AQ.lvl >= 2) l = min(l, AQ.lvl >= 3 ? 0 : 1); return l; };
KIT.begin = () => { nE = 0; G.t0 = performance.now(); };
// put a creature into this frame. A = pose inputs of 70-enemies (t, br, pull, hit, wp, ak, die, fl, mv, ph); f = {d camera distance, main visible in the main pass, flash, dis, rim, frozen, cmf}
KIT.add = function (e, A, f) {
  const M = KIT.models[e.T.model]; if (!M || nE >= MAXI || M.nb > MAXB) return false; const n = EN[nE], s = KIT.state(e, M), r = M.rig, tm = XX.time, vk = M.def.variants && M.def.variants[e.type], vs = vk && vk.scale || 1, dt = s.t < 0 ? 0 : clamp(tm - s.t, 0, .12), sc = e.sc || 1, d = f.d;
  const D = M.def; s.t = tm; s.fs = sc * (D.scale || 1) * vs; KIT.track(s, e, dt); if (e.dieT > 0 && !s.side) s.side = (e.seed || 0) < .5 ? 1 : -1;
  if (!s.posed || (!f.frozen && (d < 30 * max(1, sc) || ((XX.frame + nE) & 1)))) {
    A.near = d < 26 * max(1, sc) && f.main; A.sc = sc; A.look = 0; const P = typeof S !== 'undefined' && S.player; if (P && !e.dead && e.alive !== false && e.dieT <= 0) { const dx = P.x - e.x, dz = P.z - e.z, dd = Math.hypot(dx, dz); if (dd < 16 && dd > .4) { let y = (Math.atan2(dx, dz) - e.yaw) % TAU; if (y > Math.PI) y -= TAU; else if (y < -Math.PI) y += TAU; if (abs(y) < 2.2) { A.look = e.aggro ? 1 : sst(13, 7, dd) * .8; A.lookYaw = y; A.lookPitch = -Math.atan2(P.y + 1.3 - e.y - (e.h || 1) * .8, dd); } } }
    r.ent = e; r.R = s.R; r.P = s.P; r.sc = s.S; r.crouch = 0; r.begin(s, s.fresh ? 0 : dt + (s.lag || 0)); D.pose(r, A, e); r.solve(); s.fresh = false; s.posed = true; s.lag = 0;
  } else { s.lag = (s.lag || 0) + dt; r.R = s.R; r.P = s.P; r.sc = s.S; }
  eul(A.fl > 0 ? -A.fl * .12 : 0, e.yaw, 0, E9); r.write(BT, nE * MAXB * 12, e.x, e.y + (e.air || 0), e.z, E9, sc * (D.scale || 1) * vs);
  const c = f.cmf, I = n.I; I[1] = e.seed || 0; I[2] = f.flash; I[3] = f.dis; const t = c && c.tint; I[4] = t ? t[0] : 1; I[5] = t ? t[1] : 1; I[6] = t ? t[2] : 1; I[7] = t ? t[3] : 0; I[8] = c && c.sat != null ? c.sat : 1; I[9] = c && c.em || 0; I[10] = f.rim; I[11] = f.frozen ? .85 : 0; const v = c && c.vfxCol || ZERO3; I[12] = v[0]; I[13] = v[1]; I[14] = v[2]; I[15] = sc * (D.scale || 1) * vs; if (D.mats) KIT.matInst(I, s, e);
  const q = d / max(.45, e.h || 1) * (D.lodK || 1) * (XX.ultra() ? .4 : 1 + .04 * max(0, (G.n || 0) - 10)), Q = G.q = qual(), a = Q === 0 ? .5 : Q === 1 ? .75 : 1; n.lod = s.l0 = band(s.l0, q / a, LB); n.sh = !D.noFur && f.main && Q > 0 && M.lods[0].fur[1] ? (s.l1 = band(s.l1, q, Q === 1 ? SB1 : SB2), Q === 1 ? SH1[s.l1] : s.l1 ? SH2[s.l1] : Q > 2 ? 20 : 16) : 0; n.sm = s.l2 = band(s.l2, q, MB);
  if (e.lq) { n.lod = e.lq.lod; n.sh = n.sh || e.lq.sh ? (!D.noFur && f.main && Q > 0 && M.lods[0].fur[1] ? e.lq.sh : 0) : 0; n.sm = e.lq.sm; }      // the caller picks the levels itself (99-rs-beast-1-core: by size on screen, long lens)
  if (e.lodMin && n.lod < e.lodMin) n.lod = e.lodMin;      // 一群擠在鏡頭前（99-sx-fb-w2-1-foes，低畫質）：不必每一個都用最細的
  if (D.near && d < D.near) n.lod = 0;      // [99-hd] striped coats are painted per vertex: keep the full mesh close by
  let key = ''; const V = D.variants; if (V) { const k = D.variantOf ? D.variantOf(e) : e.type; if (k && V[k]) { if (M.paints.has(k)) key = k; else if (!(M.pend || (M.pend = {}))[k]) { M.pend[k] = true; KIT.later(KIT.paint(M, V[k]), b => M.paints.set(k, b)); } } }
  let id = MID.get(M.name); if (id == null) { id = MID.size + 1; MID.set(M.name, id); } n.e = e; n.M = M; n.key = key; n.d = d; n.main = f.main; n.row = nE; n.gk = s.gk3 || 0; n.sc = sc; n.ord = (f.main ? 0 : 1e9) + id * 1e5 + (key ? hashK(key) % 97 : 0) * 1e3 + n.lod * 100; nE++; return true;
};
// which band of distances q lies in; a creature that is already in one keeps it until it is 8 % past the border, so walking along a border never flickers
function band(was, q, B) { let i = 0; while (i < B.length && q >= B[i]) i++; if (was == null || i === was || i > was + 1 || i < was - 1) return i; return i > was ? (q > B[was] * 1.08 ? i : was) : q < B[i] / 1.08 ? i : was; }
const LB = [6.5, 26], MB = [3], SB1 = [4, 9], SH1 = [8, 5, 0], SB2 = [4, 6.5, 10, 18], SH2 = [20, 10, 5, 3, 0];
const hashK = k => { let h = 7; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) % 9973; return h + 1; };
const FB = 600e3;      // shell triangles per frame (high); nearest creatures first. KIT.furK (0..1, unset = 1): a crowded place asks for fewer
KIT.end = function () {
  // shell budget by distance (selection by repeated minimum: n is small)
  let left = G.q > 2 ? FB * 4 : G.q > 1 ? FB * (KIT.furK || 1) : FB * .4; for (let i = 0; i < nE; i++) EN[i].dn = false; for (let k = 0; k < nE; k++) { let b = -1; for (let i = 0; i < nE; i++) if (!EN[i].dn && (b < 0 || EN[i].d < EN[b].d)) b = i; const n = EN[b]; n.dn = true; if (!n.sh) continue; const t = n.M.lods[n.sm].fur[1] / 3; if (n.sh * t > left) { if (n.sm === 0) n.sm = 1; const u = n.M.lods[n.sm].fur[1] / 3; n.sh = min(n.sh, Math.floor(left / u)); if (n.sh < 4) n.sh = 0; left -= n.sh * u; } else left -= n.sh * t; n.ord += n.sh * 2 + n.sm; }
  for (let i = 0; i < nE; i++) EN[i].ord += EN[i].sh ? 0 : 0;
  ORD.length = nE; for (let i = 0; i < nE; i++) { let j = i; const n = EN[i]; while (j > 0 && ORD[j - 1].ord > n.ord) { ORD[j] = ORD[j - 1]; j--; } ORD[j] = n; }
  nB = 0; let cr = 0; for (let i = 0; i < nE; i++) { const n = ORD[i], I = n.I; I[0] = n.row + n.gk; IB.set(I, i * NF); let b = nB ? BA[nB - 1] : null; if (!b || b.M !== n.M || b.key !== n.key || b.lod !== n.lod || b.sh !== n.sh || b.sm !== n.sm || b.main !== n.main) { b = BA[nB++]; b.M = n.M; b.key = n.key; b.lod = n.lod; b.sh = n.sh; b.sm = n.sm; b.main = n.main; b.first = i; b.n = 0; b.x0 = b.z0 = 1e9; b.x1 = b.z1 = -1e9; } b.n++; const r = (n.e.h || 1) * 1.6; b.x0 = min(b.x0, n.e.x - r); b.x1 = max(b.x1, n.e.x + r); b.z0 = min(b.z0, n.e.z - r); b.z1 = max(b.z1, n.e.z + r); if (n.main) cr++; }
  if (nE && G.ok) {
    gl.activeTexture(gl.TEXTURE0 + BU); gl.bindTexture(gl.TEXTURE_2D, G.bone); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MAXB * 3, nE, gl.RGBA, gl.FLOAT, BT, 0); gl.activeTexture(gl.TEXTURE0);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.ibuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, IB, 0, nE * NF); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
  G.stats.creatures = cr; G.stats.js = performance.now() - G.t0; G.n = nE;
};
function bindTex() { gl.activeTexture(gl.TEXTURE0 + DU); gl.bindTexture(gl.TEXTURE_3D, G.det); gl.activeTexture(gl.TEXTURE0 + BU); gl.bindTexture(gl.TEXTURE_2D, G.bone); gl.activeTexture(gl.TEXTURE0); }
function inst(b, div) { gl.bindBuffer(gl.ARRAY_BUFFER, G.ibuf); for (let k = 0; k < 4; k++) { gl.vertexAttribPointer(10 + k, 4, gl.FLOAT, false, NF * 4, b.first * NF * 4 + k * 16); gl.vertexAttribDivisor(10 + k, div); } }
function uni(p, b, shells) { const D = b.M.def, t = D.tipCol || [.5, .5, .5]; gl.uniform4f(p.u('mkU'), D.near && !G.q ? 1 : G.q, shells, b.M.furMax, D.furFreq || 21); const l = p.u('mkTip'); if (l) gl.uniform4f(l, t[0], t[1], t[2], D.tipAmt == null ? 0 : D.tipAmt); const m = p.u('mkPm'); if (m) gl.uniform4f(m, D.strand || 1.3, D.sheen == null ? 1 : D.sheen, D.wet == null ? .3 : D.wet, D.relief == null ? 1 : D.relief); }
function go(b, r, n) { gl.drawElementsInstanced(gl.TRIANGLES, r[1], b.M.gl.it, r[0] * b.M.gl.is, n); G.stats.draws++; G.stats.tris += r[1] / 3 * n; if (typeof stats === 'object' && stats) { stats.draws++; if (stats.tris != null) stats.tris += r[1] / 3 * n; } }
const ready = b => { if (!b.M.gl) upload(b.M); gl.bindVertexArray(vaoOf(b.M, b.key)); };

KIT.draw = function (refl) {
  if (G.fail || !nE) return; if (!G.ok) return; if (!refl) { G.stats.draws = 0; G.stats.tris = 0; }
  const p = G.p.body, ms = !refl && typeof SF !== 'undefined' && SF.samples > 1; gl.useProgram(p); setCommon(p); bindTex(); if (ms) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, false);
  for (let i = 0; i < nB; i++) { const b = BA[i]; if (!b.main || b.M.def.mats) continue; ready(b); inst(b, 1); uni(p, b, refl ? 1 : b.sh || 1); go(b, b.M.lods[refl ? max(1, b.lod) : b.lod].solid, b.n); }
  if (!refl) {
    let any = false; for (let i = 0; i < nB; i++) if (BA[i].main && BA[i].sh) any = true;
    if (any) {
      const q = G.p.shell; gl.useProgram(q); setCommon(q); 
      for (let i = 0; i < nB; i++) { const b = BA[i]; if (!b.main || !b.sh) continue; ready(b); inst(b, b.sh); uni(q, b, b.sh); go(b, b.M.lods[b.sm].fur, b.n * b.sh); }
    }
  }
  if (KIT.matDraw) KIT.matDraw(refl);
  if (ms) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, true);
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
};
KIT.drawGhosts = function () {
  if (!G.ok || !nE) return; if (KIT.matGhosts) KIT.matGhosts(); let any = false; for (let i = 0; i < nB; i++) if (BA[i].main && !BA[i].M.def.mats && BA[i].M.lods[BA[i].lod].ghost[1]) any = true; if (!any) return;
  const p = G.p.ghost; gl.useProgram(p); setCommon(p); bindTex(); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
  for (let i = 0; i < nB; i++) { const b = BA[i], r = b.main && b.M.lods[b.lod].ghost; if (!r || !r[1] || b.M.def.mats) continue; ready(b); inst(b, 1); uni(p, b, 1); go(b, r, b.n); }
  gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
};
// shadow cascades (docs/VISUAL_SPEC.md §2): c = {i, mat, x, y, z, r, texel}; VP is already the light matrix
KIT.shadow = function (c) {
  if (!G.ok || !nE || c.low || c.i > 1) return; if (!G.p.depth) G.p.depth = XX.depthProg ? XX.depthProg(DVS, 'mkDepth') : program(DVS, XX.shadowFS || 'void main(){}', 'mkDepth');
  const p = G.p.depth; gl.useProgram(p); gl.uniform1i(p.u('mkB'), BU); setCommon(p); gl.activeTexture(gl.TEXTURE0 + BU); gl.bindTexture(gl.TEXTURE_2D, G.bone); gl.activeTexture(gl.TEXTURE0);
  for (let i = 0; i < nB; i++) { const b = BA[i], R = c.r * 1.5; if (b.x1 < c.x - R || b.x0 > c.x + R || b.z1 < c.z - R || b.z0 > c.z + R) continue; ready(b); inst(b, 1); uni(p, b, b.sh || 1); go(b, b.M.lods[c.i > 0 ? 2 : min(2, max(1, b.lod))].solid, b.n); }
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
};
KIT.io = { SKIN, BA, get n() { return nB; }, ready, inst, go, bindTex, DU, BU };      // for renderers of other surface sets (73-mob-materials.js)
KIT.hasShadow = () => !!XX.drawShadow && typeof SM !== 'undefined' && !!SM.on && SM.n > 1;
KIT.init = function () { if (G.ok || G.fail) return; try { initGL(); } catch (e) { G.fail = true; for (const k in KIT.defs) KIT.errors[k] = e; if (XX.logErr) XX.logErr('mobKit.gl', e); } };
if (XX.onReady) XX.onReady(function mobKitInit() {
  if (KIT.off) return; KIT.init(); if (XX.drawShadow && XX.drawShadow.push) XX.drawShadow.push(KIT.shadow);
}, 'mobKitInit');
if (XX.reg) XX.reg('tick', function mobKitTick() { KIT.work(KIT.rush-- > 0 ? KIT.hurry : KIT.budget); if (KIT.rush < 0) KIT.rush = 0; }, 'mobKitTick');
