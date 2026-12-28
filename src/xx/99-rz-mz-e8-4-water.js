// 99-rz-mz-e8-4-water.js — 血池的水：池面（也是漲潮時淹上下臺的水）、濕亮的石面、四道三疊的瀑、往上飄的水滴、祭鼎往大燈升的三道水流、鏡面。
//   · 池面在不透明那一段畫、寫深度，所以霧、光池、水滴都認得它。它不透明：黏稠的暗紅，亮的只有倒影、燈的碎光、浪頭裡透出來的一點暖色。不摻白，也不加自發光。
//   · 倒影：中畫質以上用一張縮小的鏡像（只畫建材的遠級，晚一格、用上一格的矩陣投影）；低畫質用算出來的一圈燈與廊（env），兩者用同一組燈位。
//   · 水滴離水的地方由格子的雜湊決定，水面的漣漪用同一條式子：漣漪往內收，收到底，一滴就起來。
const XX = window.XX, Z = XX && XX.mz, E = Z && Z.e8, K = XX && XX.qzKit, WT = XX && XX.water; if (!E || !WT || !WT.LIGHT) return;
const hyp = Math.hypot, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const W = E.water = Object.assign(E.water || {}, { level: E.water0 = -1.6, tide: 0, calm: 0, rite: [1, 1, 1], lamp: 1, tune: { refl: 1, film: 1 } });
E.water.err = '';
const ND = `vec3 nd(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*(3.-2.*f),g=6.*f*(1.-f);vec4 X=fract(vec4(i.x,i.x+1.,i.x,i.x+1.)*.1031),Y=fract(vec4(i.yy,i.yy+1.)*.1031),Q=X*(Y+33.33)+Y*(X+33.33)+X*(X+33.33),W=X+Q,H=fract((W+(Y+Q))*W);float a=H.x,b=H.y,c=H.z,d=H.w,k=a-b-c+d;return vec3(g*(vec2(b-a,c-a)+k*u.yx),a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y);}`;
// 一滴的時刻表：格子 2.6 公尺，c 格號 → 離水點 xy、週期 z、相位 w
const SITE = `const float CS=2.6;vec4 site(vec2 c){vec2 h=hash22(c+7.3),g=hash22(c*1.7+3.1);return vec4((c+.2+.6*h)*CS,6.+5.*g.x,g.y);}`;
// 殿裡的燈與廊，照反射線打到的地方算亮度（局部座標；q 粗糙度）
const ENV = `uniform vec4 uKL;
float g2(vec2 d,float s){return exp(-dot(d,d)/(s*s));}
vec3 env(vec3 p,vec3 r,float q){float a=dot(r.xz,r.xz)+1e-5,b=dot(p.xz,r.xz),c=dot(p.xz,p.xz)-2714.,t=(-b+sqrt(max(b*b-a*c,0.)))/a;vec3 h=p+r*t;vec3 col=vec3(0.);float D=min(t,120.);
 if(h.y<23.){float A=atan(h.x,h.z)*5.0929582,f=fract(A+.5)-.5,id=floor(A+.5),x=f*10.3,pil=smoothstep(.40,.47,abs(f)),s=q*D*.55;
  float lw=smoothstep(4.6-s,5.2+s,h.y)*(1.-smoothstep(9.0-s,9.6+s,h.y)),gl=smoothstep(10.8-s,11.6+s,h.y)*(1.-smoothstep(13.6-s,14.4+s,h.y)),up=smoothstep(16.4-s,17.+s,h.y)*(1.-smoothstep(18.8-s,19.6+s,h.y));
  float w1=.35+.65*step(.45,hash12(vec2(floor(x/2.1+.5),id+3.))),w2=.25+.75*step(.65,hash12(vec2(floor(x/1.7+.5),id+53.)));
  col=vec3(.016,.007,.0085)+(1.-pil)*(vec3(.105,.030,.012)*lw+vec3(.30,.075,.024)*gl*mix(w1,.6,clamp(q*4.,0.,1.))+vec3(.20,.05,.017)*up*mix(w2,.45,clamp(q*4.,0.,1.)));
  col+=vec3(3.2,.80,.23)*(.10/(.10+s*s))*g2(vec2(x,h.y-13.6),.42+s)+vec3(1.1,.27,.08)*(.12/(.12+s*s))*step(.5,fract(id*.5+.25))*g2(vec2(x,h.y-19.6),.36+s);}
 else col=vec3(.013,.0055,.0065);
 // 倒懸大燈：一團火、一圈燈口的縫光
 {vec3 l=vec3(0.,uKL.y,0.)-p;float d=length(l),s=q*d*.55;float k=max(dot(l,r),0.);vec3 e=p+r*k-vec3(0.,uKL.y,0.);col+=uKL.w*vec3(9.,3.1,.75)*(.30/(.30+s*s))*exp(-(dot(e.xz,e.xz)*2.6+e.y*e.y*.55)/(1.+s*s*2.6));
  float ty=(uKL.y+4.0-p.y)/max(r.y,.02);vec3 m=p+r*ty;float rr=length(m.xz);if(r.y>.03)col+=uKL.w*vec3(1.5,.36,.10)*exp(-pow((rr-4.5)/(.5+s),2.))*(.5/(.5+s))+uKL.w*vec3(.55,.13,.045)*(1.-smoothstep(3.6-s,4.4+s,rr));}
 return col;}`;
const VS = `layout(location=0) in vec2 aP;uniform vec4 uC;uniform vec4 uW;uniform mat4 uMV;out vec3 vPos;out vec3 vL;out vec4 vM;
void main(){vec2 p=aP;float r=length(p);vec3 w=vec3(uC.x+p.x,uC.y+uW.x,uC.z+p.y);if(uW.y<.5){float k=.022+.05*uW.z;w.y+=(sin(p.x*.62+uTime*.9)+sin(p.y*.55-uTime*.8+1.7)+sin((p.x+p.y)*.41+uTime*1.2))*k*.5;}vPos=w;vL=vec3(p.x,w.y-uC.y,p.y);vM=uMV*vec4(w,1.);gl_Position=uVP*vec4(w,1.);}`;
// uW：水位、樣式（0 水面 1 濕石）、漲潮的程度、平靜；uQ：畫質 0–3、鏡像在不在、—、—
const FS = `in vec3 vPos;in vec3 vL;in vec4 vM;out vec4 o;uniform vec4 uC;uniform vec4 uW;uniform vec4 uQ;uniform sampler2D uRefl;uniform vec3 uPlayer;
${WT.LIGHT}
${ND}
${SITE}
${ENV}
void main(){vec2 p=vL.xz;float r=length(p),D=distance(uCam,vPos);vec3 V=(uCam-vPos)/D;float fd=fwidth(p.x)+fwidth(p.y);
 if(uW.y>.5){   // 濕石：石板高低不一，水留在凹處；只加倒影，不改底色
  vec3 a=nd(p*.31+3.),b=nd(p*1.15+a.z*.8),c=nd(p*4.3);float wt=smoothstep(.34,.66,a.z*.62+b.z*.38+.04*(c.z-.5)),pud=smoothstep(.62,.74,a.z*.66+b.z*.34);
  float k9=1.-smoothstep(.05,.22,fd);vec3 N=normalize(vec3((-b.x*.020-c.x*.030*k9)*(1.-.85*pud),1.,(-b.y*.020-c.y*.030*k9)*(1.-.85*pud)));float nv=clamp(dot(N,V),0.,1.),F=.055+.85*pow(1.-nv,3.6),q=mix(.13,.022,pud);
  vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 e=env(vL,R,q);float al=wt*(.30+.70*pud)*uW.w;vec3 c0=e*F*al;o=vec4(sqrt(c0+1e-6)*exp(-D*uFogD),al*(.28+.35*pud));return;}
 // ---- 水面 ----
 float w=uTime*.021*(1.-.7*uW.w);vec2 q=mat2(cos(w),-sin(w),sin(w),cos(w))*p;float kB=1.-smoothstep(.10,.42,fd),kC=1.-smoothstep(.03,.12,fd);
 vec3 A=nd(q*.42+vec2(uTime*.045,-uTime*.03)),B=nd(q*1.35+A.xy*.30+vec2(-uTime*.10,uTime*.08)),C=nd(q*3.9+B.xy*.35+vec2(uTime*.16,uTime*.11));
 vec2 n=A.xy*.105+B.xy*.085*kB*(1.-.5*uW.w)+C.xy*.040*kC*(1.-.7*uW.w);float hgt0=(A.z-.5)*.6+(B.z-.5)*.35*kB+(C.z-.5)*.12*kC;n*=1.+1.1*uW.z;
 float drop=0.;{vec2 c=floor(p/CS);for(int j=0;j<${'9'};j++){vec2 g=c+vec2(j%3-1,j/3-1);vec4 s=site(g);float sr=length(s.xy);if(sr<14.8||sr>25.3||min(abs(s.x),abs(s.y))<2.5||fd>.45)continue;vec2 d=p-s.xy;float l=length(d);if(l>2.3)continue;float t=fract(uTime/s.z+s.w)*s.z,u=t-s.z+3.2,k=(1.-uW.w)*(1.-smoothstep(1.2,2.3,l));   // 起來之前三秒，圈往內收；離水之後往外散一圈
   if(u>0.){float x=l-2.2*(1.-u/3.2);n+=d/max(l,.05)*sin(x*9.)*exp(-x*x*3.)*.30*u/3.2*k;drop+=k*smoothstep(1.6,3.2,u)*exp(-l*l*26.)*1.4;n-=d*exp(-l*l*22.)*smoothstep(1.6,3.2,u)*5.*k;}
   float x2=l-t*.62;n+=d/max(l,.05)*sin(x2*13.)*exp(-x2*x2*7.)*.26*exp(-t*1.1)*k;}}
 {vec2 d=vPos.xz-uPlayer.xz;float l=length(d);if(uPlayer.y<vPos.y+.4&&l<3.5)n+=d/max(l,.1)*sin(l*8.-uTime*9.)*exp(-l*1.1)*.22;}
 // 靠石頭的地方：水面往上捲一點，跟著呼吸起落
 float ed=min(min(abs(r-26.),r>14.?r-14.:9.),r<26.?abs(min(abs(p.x),abs(p.y))-2.):9.);if(vL.y>-.2){ed=min(38.-r,9.);if(vL.y<.25)ed=min(ed,abs(r-14.3));}float men=exp(-ed*9.),wet=men*(.6+.4*sin(uTime*1.1+r*3.+p.x));
 vec3 N=normalize(vec3(-n.x,1.,-n.y));float nv=max(dot(N,V),0.),F=.022+.90*pow(1.-nv,5.);vec3 R=reflect(-V,N);R.y=max(R.y,.004);
 vec3 rf=env(vL,R,.012+.05*smoothstep(10.,70.,D));
 if(uQ.y>.5&&vM.w>.1){vec2 uv=vM.xy/vM.w*.5+.5;vec2 f=normalize(-V.xz+1e-5),rt=vec2(-f.y,f.x);uv+=vec2(dot(n,rt)*.10,dot(n,f)*.22)*(.35+.65/(1.+D*.05));if(uv.x>.0&&uv.x<1.&&uv.y>.0&&uv.y<1.){vec4 m=texture(uRefl,uv);vec3 mc=m.rgb*m.rgb*1.15;float g=smoothstep(.1,.9,m.a)*min(1.,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y))*16.);vec3 l=vec3(0.,uKL.y,0.)-vL;float kk=max(dot(normalize(l),R),0.);rf=mix(rf,mc+uKL.w*vec3(7.,2.4,.6)*pow(kk,900.),g);}}
 // 水身：近黑的紅；燈光透進浪頭才亮，朝燈那一側多一些
 vec3 L=vec3(0.,uKL.y,0.)-vL;float ld=length(L);L/=ld;float ir=uKL.w*120./(60.+ld*ld),wrap=clamp(dot(N,L)*.6+.4,0.,1.),th=clamp(.45+hgt0*1.25,0.,1.);
 vec3 am=wAmb(1.),body=vec3(.030,.0011,.0016)*(.40+1.0*th*th)*dot(am,vec3(.4))*2.2+vec3(.078,.0034,.0026)*ir*(.04+.95*th*th*th)*wrap+vec3(.10,.004,.003)*drop*ir;
 body+=vec3(.09,.007,.004)*wet*(.25+ir*.7);
 float sp=pow(max(dot(normalize(V+L),N),0.),340.);
 // 岸燈在水邊的碎光
 float ba=(fract(atan(p.x,p.y)*5.0929582*.5)-.5)*9.8175,bl=exp(-ba*ba*.35)*exp(-max(26.-r,0.)*.55)*step(r,26.2);body+=vec3(.075,.007,.004)*bl*(.35+.9*th);
 vec3 c=mix(body,rf,F)+uKL.w*vec3(3.6,1.35,.42)*sp*.55;
 float lace=smoothstep(.78,.97,1.-abs(B.z*2.-1.))*smoothstep(.45,.75,A.z)*(.30*uW.z+.55*men);c+=vec3(.12,.012,.008)*lace*(.4+ir);
 o=vec4(fog(sqrt(max(c,0.)),vPos),1.);}`;
// ---- 瀑：每道三疊，一次畫完。uI[i] = 槽口 xyz、落差；uJ[i] = 朝向 xz、寬、衝出 ----
const FV = `uniform vec4 uI[12];uniform vec4 uJ[12];out vec3 vPos;out vec4 vU;out vec3 vN;
void main(){int id=gl_InstanceID/2,lay=gl_InstanceID%2;vec4 a=uI[id],b=uJ[id];int q=gl_VertexID/6,k=gl_VertexID%6;const vec2 Q[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(1,1),vec2(0,0),vec2(1,1),vec2(0,1));vec2 g=(vec2(q%8,q/8)+Q[k])/vec2(8.,14.);float x=g.x*2.-1.,v=g.y,y=v*(.3+.7*v)*a.w,t=sqrt(max(y,0.)/4.9),e=uTime-t;
 float s=x*b.z*.5*(1.-.10*v+.12*v*v+float(lay)*.05)+.05*v*sin(e*2.1+x*2.+a.x),f=b.w*(.05+t*1.1)+.10*(1.-x*x)+float(lay)*(.05+.10*v)+.03*sin(e*4.+x*3.);vec2 r=vec2(-b.y,b.x);vPos=vec3(a.x+b.x*f+r.x*s,a.y-y,a.z+b.y*f+r.y*s);vN=normalize(vec3(b.x,.15,b.y)+vec3(r.x,0.,r.y)*x*.8);vU=vec4(s,t,x,float(lay)+a.x*.37);gl_Position=uVP*vec4(vPos,1.);}`;
const FF = `in vec3 vPos;in vec4 vU;in vec3 vN;out vec4 o;uniform vec4 uC;
${WT.LIGHT}
${ND}
${ENV}
void main(){float t=vU.y,x=vU.z,e=uTime-t,m=vU.x+vU.w*5.3,lay=step(.5,fract(vU.w))*0.+floor(fract(vU.w*.5)*2.);float fd=fwidth(vU.x),kD=1.-smoothstep(.02,.09,fd);vec3 A=nd(vec2(m*1.6,e*3.6+vU.w*9.)),B=nd(vec2(m*4.6-e*.7,(e+t*.08)*9.)),C=nd(vec2(m*12.,(e+t*.1)*22.));C=mix(vec3(0.,0.,.5),C,kD);
 float h=(A.z-.5)*.9+(B.z-.5)*.7+(C.z-.5)*.4,ax=abs(x)+((A.z-.5)*.35+(B.z-.5)*.3)*smoothstep(0.,.25,t),al=smoothstep(1.,.80,ax)*smoothstep(-.42,-.12,h+.62-t*.35);if(al<.05)discard;
 vec3 N=normalize(vN),V=normalize(uCam-vPos);if(dot(N,V)<0.)N=-N;vec2 r=vec2(-vN.z,vN.x);vec3 n=normalize(N-vec3(r.x,0.,r.y)*(A.x*.16+B.x*.42+C.x*.5)+vec3(0.,1.,0.)*(A.y*.12+B.y*.26+C.y*.25));
 vec3 lp=vPos-uC.xyz,L=vec3(0.,uKL.y,0.)-lp;float ld=length(L);L/=ld;float ir=.30+uKL.w*120./(60.+ld*ld),wr=clamp(dot(n,L)*.55+.45,0.,1.),th=clamp(.5+h,0.,1.);
 vec3 c=vec3(.055,.0022,.0026)*wAmb(n.y)*(.4+1.1*th)+vec3(.125,.0060,.0045)*ir*wr*(.15+1.0*th*th);float F=.03+.5*pow(1.-max(dot(n,V),0.),4.);c+=env(lp,reflect(-V,n),.09)*F*vec3(1.,.45,.40)*.55;c+=uKL.w*vec3(1.3,.26,.09)*pow(max(dot(normalize(V+L),n),0.),90.)*.13;c+=vec3(.16,.018,.012)*smoothstep(.72,.98,C.z*.5+B.z*.5)*(.3+ir)*smoothstep(.1,.5,t);
 o=vec4(fog(sqrt(max(c,0.)),vPos),al);}`;
// ---- 水滴與水流：一次畫完。uN = 池滴格數起點、每格幾滴、水流每道幾滴、整體量；uG 祭鼎 xyz、開關；uT 平靜、水位 ----
const DV = `uniform vec4 uC;uniform vec4 uN;uniform vec4 uG[3];uniform vec4 uT;uniform vec4 uKL;out vec2 vQ;out vec3 vPos;out vec4 vK;
${SITE}
void main(){const vec2 Q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));vQ=Q[gl_VertexID];int i=gl_InstanceID,nP=int(uN.x);vec3 c;float sz=0.,st=1.,fa=1.;
 if(i<nP){int per=int(uN.y),ce=i/per,j=i%per;vec2 g=vec2(ce%20-10,ce/20-10);vec4 s=site(g);float sr=length(s.xy),u=uTime/s.z+s.w,n=floor(u)-float(j),a=(u-n)*s.z;vec2 h=hash22(g*3.1+n*.37),h2=hash22(g+n*1.7+9.);bool ok=sr>14.8&&sr<25.3&&min(abs(s.x),abs(s.y))>2.5;
  float vy=mix(.55+.5*h.x,.05,uT.x),y=a*a/(a+1.6)*vy*1.15,H=uKL.y+1.-uT.y;y=min(y,H);float k=y/H,pull=k*k*(.25+.55*h.y);c=vec3(s.x,uT.y+y,s.y);c.xz*=1.-pull;float an=pull*1.3+a*.03;c.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*c.xz;c.xz+=vec2(sin(a*.8+h.x*9.),cos(a*.7+h.y*9.))*.12*min(a,2.);
  sz=(.032+.075*h2.x*h2.x+.03*h2.y)*(1.-.45*k);st=1.+2.1*exp(-a*1.7);float life=float(per)*s.z;fa=smoothstep(0.,.18,a)*(1.-smoothstep(life-1.6,life-.2,a))*(1.-smoothstep(.93,.995,k))*(ok?1.:0.)*uN.w*(1.-uT.x);if(!ok)sz=0.;}
 else{int j=i-nP,per=int(uN.z),q=j/per;float id=float(j%per);vec2 h=hash22(vec2(id*1.7,float(q)*7.+2.)),h2=hash22(vec2(id*.7+4.,float(q)));vec4 g=uG[q];float t=fract(uTime*(.050+.012*h.x)+id/float(per)),b=t*t*(3.-2.*t);vec3 A=g.xyz,Bz=vec3(0.,uKL.y-2.,0.),M=mix(A,Bz,.35)+vec3(0.,7.5,0.);c=mix(mix(A,M,t),mix(M,Bz,t),t);vec3 d=normalize(mix(M-A,Bz-M,t)),sd=normalize(cross(d,vec3(0.,1.,0.))),up=cross(sd,d);float w=(.05+.55*sin(t*3.14))*sqrt(h.y),an=h2.x*6.28+t*9.;c+=(sd*cos(an)+up*sin(an))*w*.8;sz=(.05+.10*h2.y*h2.y)*(.7+.5*sin(t*3.14));st=1.5;fa=g.w*smoothstep(0.,.05,t)*(1.-smoothstep(.93,1.,t));if(g.w<.02)sz=0.;}
 c+=vec3(uC.x,uC.y,uC.z);vec3 tc=normalize(uCam-c),rt=normalize(cross(vec3(0,1,0),tc)),u2=cross(tc,rt);float d=distance(uCam,c);sz=max(sz,sz>0.?d*.0011:0.);vPos=c+(rt*vQ.x+u2*vQ.y*st)*sz;vK=vec4(fa*smoothstep(2.2,6.,d),st,0.,sz);gl_Position=sz>0.?uVP*vec4(vPos,1.):vec4(2.,2.,2.,1.);}`;
const DF = `in vec2 vQ;in vec3 vPos;in vec4 vK;out vec4 o;uniform vec4 uC;
${WT.LIGHT}
${ENV}
void main(){float r=dot(vQ,vQ);if(r>1.||vK.x<.01)discard;vec3 V=normalize(uCam-vPos),rt=normalize(cross(vec3(0,1,0),V)),u=cross(V,rt);vec3 n=normalize(rt*vQ.x+u*vQ.y+V*sqrt(max(1.-r,0.)));vec3 p=vPos-uC.xyz,L=vec3(0.,uKL.y,0.)-p;float ld=length(L);L/=ld;float ir=.25+uKL.w*120./(60.+ld*ld);
 // 圓珠：背光面透紅，邊緣映著四周，一點亮光
 float tr=pow(clamp(dot(-n,L)*.5+.55,0.,1.),2.);vec3 c=vec3(.05,.002,.002)*wAmb(n.y)+vec3(.34,.020,.011)*ir*(.10+.75*tr);float F=.03+.75*pow(1.-max(dot(n,V),0.),3.);vec3 R=reflect(-V,n);c+=env(p,R,.16)*F*vec3(1.,.5,.42);c+=vec3(2.6,1.1,.5)*pow(max(dot(normalize(V+L),n),0.),60.)*(.25+uKL.w*.8);
 o=vec4(fog(sqrt(max(c,0.)),vPos),vK.x*smoothstep(1.,.72,r));}`;
let pW = null, pF = null, pD = null, vao = null, IB = [], tried = false; const MV = new Float32Array(16); let mirOK = false, mirF = -9;
const RINGS = [0, 2, 4, 6, 8, 10, 12, 13.4, 14, 14.8, 16, 17.4, 19, 20.6, 22.2, 23.8, 25.2, 26.1, 28, 30, 32, 34, 36, 38.1, 38.1, 41, 44, 47, 50, 52.4], RI = r => RINGS.indexOf(r), NA = 96;
function init() {
  if (tried) return !!pW; tried = true;
  try { pW = program(VS, FS, 'e8Water'); pF = program(FV, FF, 'e8Fall'); pD = program(DV, DF, 'e8Drop'); } catch (e) { W.err = String(e); XX.logErr('e8:water', e); pW = pF = pD = null; return false; }
  const v = [], ix = []; for (const r of RINGS) for (let i = 0; i < NA; i++) { const a = i / NA * TAU; v.push(sin(a) * r, cos(a) * r); } for (let j = 0; j < RINGS.length - 1; j++) { IB.push(ix.length); for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA; ix.push(a, a + NA, b + NA, a, b + NA, b); } } IB.push(ix.length);
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); attr(0, buf(new Float32Array(v)), 2); buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return true;
}
const q4 = () => qName === 'low' ? 0 : qName === 'med' ? 1 : qName === 'high' ? 2 : 3;
const rings = (a, b) => { gl.drawElements(gl.TRIANGLES, IB[b] - IB[a], gl.UNSIGNED_SHORT, IB[a] * 2); stats.draws++; };
const key = p => gl.uniform4f(p.u('uKL'), 0, E.lamp.y - 1.6, 0, W.lamp * (.94 + .06 * Math.sin((XX.time || 0) * 5.1)));
const seen = (s, r) => XX.sphereVisible(s.x, s.y, s.z, r);
// 水面
function water(c, s) {
  if (!init() || !seen(s, W.level > -.3 ? 40 : 27)) return; gl.useProgram(pW); setCommon(pW); key(pW); const m = mirOK && FRAME_N - mirF < 3 && W.level < -.9; gl.uniform4f(pW.u('uC'), s.x, s.y, s.z, 0); gl.uniform4f(pW.u('uW'), W.level, 0, W.tide, W.calm); gl.uniform4f(pW.u('uQ'), q4(), m ? 1 : 0, 0, 0); gl.uniformMatrix4fv(pW.u('uMV'), false, MV); if (m) { XX.bindTex(RFL.ct, 10); const l = pW.u('uRefl'); if (l) gl.uniform1i(l, 10); }
  gl.bindVertexArray(vao); if (W.level < -.25) rings(RI(13.4), RI(26.1)); else rings(0, RI(38.1)); gl.bindVertexArray(null);
}
// 瀑（槽口位置與 e8-2、e8-1 的石件對齊）
const FI = [], FJ = []; for (const k of E.falls) { const a = E.a(k), sx = sin(a), cx = cos(a); for (const [r, y, h, w, t] of [[50.78, 14.10, 9.45, 1.75, .38], [37.42, 3.36, 3.28, 1.25, .34], [25.66, -.12, 1.55, 1.2, .16]]) { FI.push(sx * r, y, cx * r, h); FJ.push(-sx, -cx, w, t); } }
const FA = new Float32Array(48), FB = new Float32Array(FJ);
function falls(s) {
  if (!pF) return; FA.set(FI); let lv = Math.min(1.55, -.12 - W.level); for (let i = 0; i < 12; i++) { FA[i * 4] += s.x; FA[i * 4 + 1] += s.y; FA[i * 4 + 2] += s.z; if (i % 3 === 2) FA[i * 4 + 3] = Math.max(.02, lv); if (i % 3 === 1) FA[i * 4 + 3] = Math.max(.02, Math.min(3.28, 3.3 - W.level)); }
  gl.useProgram(pF); setCommon(pF); key(pF); gl.uniform4f(pF.u('uC'), s.x, s.y, s.z, 0); gl.uniform4fv(pF.u('uI[0]') || pF.u('uI'), FA); gl.uniform4fv(pF.u('uJ[0]') || pF.u('uJ'), FB); gl.bindVertexArray(emptyVAO); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(true); gl.drawArraysInstanced(gl.TRIANGLES, 0, 672, 24); stats.draws++; gl.disable(gl.BLEND); gl.bindVertexArray(null);
}
// 濕石：下臺、島、上臺
function film(s) {
  if (!pW || !W.tune.film) return; const e = S.cam.pos, ex = e[0] - s.x, ez = e[2] - s.z, r = hyp(ex, ez), h = e[1] - s.y; gl.useProgram(pW); setCommon(pW); key(pW); gl.uniform4f(pW.u('uC'), s.x, s.y, s.z, 0); gl.uniform4f(pW.u('uQ'), q4(), 0, 0, 0); gl.uniformMatrix4fv(pW.u('uMV'), false, MV); gl.bindVertexArray(vao); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2);
  const put = (y, a, b, k) => { gl.uniform4f(pW.u('uW'), y, 1, 0, k); rings(RI(a), RI(b)); }; const lo = q4() === 0, hi = h > E.up + .1; if (W.level < .2 && !(lo && (hi && r > 41 || r < 13))) put(.010, 28, 36, 1); if (W.level < .35 && !(lo && r > 20)) put(E.isleH + .012, 0, 12, .95); if (hi && r > (lo ? 38 : 20)) put(E.up + .010, 41, 52.4, .80);
  gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
}
const GA = new Float32Array(12);
function drops(s) {
  if (!pD) return; const q = q4(), per = [1, 2, 3, 4][q], st = [14, 28, 46, 70][q]; E.altars.forEach((a, i) => { const [x, z] = E.p(a, E.altR); GA[i * 4] = x; GA[i * 4 + 1] = 2.2; GA[i * 4 + 2] = z; GA[i * 4 + 3] = W.rite[i]; });
  gl.useProgram(pD); setCommon(pD); key(pD); gl.uniform4f(pD.u('uC'), s.x, s.y, s.z, 0); gl.uniform4f(pD.u('uN'), 400 * per, per, st, 1); gl.uniform4f(pD.u('uT'), W.calm, W.level, 0, 0); gl.uniform4fv(pD.u('uG[0]') || pD.u('uG'), GA); gl.bindVertexArray(emptyVAO); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, 400 * per + st * 3); stats.draws++; gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
}
// 鏡像：只在看得到池面時畫；低畫質不畫
if (!E.mirrorOn) { E.mirrorOn = true; XX.onReady(() => { const f = () => E.mirror && E.mirror(); f.modi = true; f.label = 'e8:mirror'; XX.resolved.push(f); }, 'e8:mirror'); }
E.mirror = () => {
  const s = XX.modi && XX.modi.live; if (!s || s.fl !== E.F) return; mirOK = false; const q = q4(), rd = AQ.on && !AQ.reflDiv ? 0 : [0, 3, 2, XX.ultra() ? 1 : 1.6][q]; if (!pW || !rd || S.refl === false || !W.tune.refl || W.level > -.9 || !seen(s, 27)) return; const wl = s.y + W.level, e0 = S.cam.pos; if (e0[1] < wl + .2) return;
  ensureReflFB(Math.max(2, rndW() / rd | 0), Math.max(2, rndH() / rd | 0)); if (!RFL.ok) return; const v0 = VP; MV.set(VP); for (let k = 4; k < 8; k++) { MV[k + 8] += 2 * wl * MV[k]; MV[k] = -MV[k]; }
  try { VP = MV; S.cam.pos = [e0[0], 2 * wl - e0[1], e0[2]]; CLIPY = wl; extractPlanes(VP); gl.bindFramebuffer(gl.FRAMEBUFFER, RFL.fb); gl.viewport(0, 0, RFL.w, RFL.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.frontFace(gl.CW); stats.draws += K.draw(S.cam.pos, 140, true); mirOK = true; mirF = FRAME_N; if (E.mirrorMore && q >= 2) E.mirrorMore(s); }      // eslint-disable-line no-global-assign -- 換成鏡中的鏡頭，畫完還原
  finally { gl.frontFace(gl.CCW); gl.depthMask(true); gl.disable(gl.BLEND); VP = v0; S.cam.pos = e0; CLIPY = -1e9; extractPlanes(VP); gl.clearColor(0, 0, 0, 1); }      // eslint-disable-line no-global-assign
};
E.reg('water', { build() { init(); }, draw(c, s) { water(c, s); }, drawFx(c, s) { film(s); falls(s); drops(s); }, unload() { mirOK = false; } });
