// 09-lite.js — short programs for slow graphics chips (畫質 低, and the governor's rungs R7 / R8): houses, people and ground of 青州 (docs/modules/perf.md).
// The full programs carry the whole material library; with its textures off they still run about 1300–2700 instructions per pixel (four blended shadow maps, sky
// reflection, fog, noise). Here everything that changes slowly is worked out per vertex (fog, cloud and mountain shade, material colour) and light is a sun term plus
// three constants per frame. No flat varying (Direct3D would add a geometry shader), one shadow map per pixel. Runs before the engine; GLSL strings only.
if (!window.XX || window.XX.game === false) return;
const XL = window.XL = {};
// true = this frame uses the short programs
XL.on = g => (g ? GQ.q(g) : qName) === 'low' || (g ? GQ.l(g) : AQ.lvl) >= 4;      // g: a group of 畫質細項 (04-gq.js) with its own level
// detail distances of this frame: the rung's factor, and never more than the picture has lines for (from the first rung on)
XL.k = g => { const r = (g ? GQ.r(g) : AQ.rung) > 0 ? Math.min(AQ.lod, Math.max(.5, rndH() / 720)) : 1; return r < 1 ? r : 1; };
// The same source without its discards. A program that can discard is tested against the depth buffer late, or gives its depth late, on many chips; one that cannot
// is rejected before it runs. Used where the discards have nothing to do: solid walls, and leaves whose holes an earlier depth pass has cut.
XL.solid = fs => fs.replace(/\bdiscard\b/g, '{}');
// A family of programs; full() and lite() give [vertex, fragment] source. get(solid) = the program to draw with now; solid = the caller draws nothing that needs a discard.
// While the wanted one is still being compiled another one stands in: they draw the same picture, only slower.
XL.duo = (name, full, lite, init, split, g = 'mat') => {   // g: the group whose level chooses
  const P = {}, W = {}, S = {}, src = k => S[k] || (S[k] = k === 'F' || k === 'L' ? [src(k.toLowerCase())[0], XL.solid(src(k.toLowerCase())[1])] : k === 'f' ? full() : lite()); let bad = 0;
  const get = solid => {
    const b = XL.on(g) && !bad ? 'l' : 'f', k = solid && split ? b.toUpperCase() : b; if (P[k]) return P[k];
    const o = k !== b ? P[b] || P[b === 'l' ? 'f' : 'l'] || get(false) : P[b === 'l' ? 'f' : 'l']; if (o) { const r = W[k] || (W[k] = progLate(...src(k))); if (!r()) return o; }
    try { P[k] = program(...src(k), name + ({ l: 'Lite', L: 'LiteS', F: 'S' }[k] || '')); if (init) init(P[k]); return P[k]; } catch (e) { if (k === 'f') throw e; window.XX.logErr('lite:' + name, e); if (k === 'F') return P.F = P.f; bad = 1; return get(false); }
  };
  (window.XX.warm = window.XX.warm || []).push(low => (GQ.bootLow(g, low) ? 'lL' : 'flLF').split('').filter(k => split || k === 'l' || k === 'f').map((k, i) => i ? [...src(k), true] : src(k)));   // [boot]
  return get;
};

XL.VS = `out vec4 vFA;out vec4 vFB;   // fog as colour × vFA + vFB; vFA.w = shade of clouds and mountains
void xlFar(vec3 p,vec3 n){vFB.xyz=fog(vec3(0.),p);vFA.xyz=fog(vec3(1.),p)-vFB.xyz;float h=uSMOn>1.5?smHor1(p,n):1.;vFA.w=mix(SM_GLOW,1.,h)${'${CLOUD}'};}
`;
XL.FS = `in vec4 vFA;in vec4 vFB;uniform vec3 uXL[4];   // uXL: sun, sky light at n.y = 0, its slope, its curve (all linear)
// one map per pixel, two filtered taps, no dither: at half resolution without anti-aliasing a dithered edge is a row of dots
float xlSh(vec3 p,vec3 n,bool tr){float ndl=dot(n,uL);if(uSMOn<.5)return vFA.w;if(ndl<=0.&&!tr)return 0.;
 vec3 s=smAt(0,0,p,n,ndl);vec2 b=abs(s.xy-.5);float L=0.,e=max(b.x,b.y),z=.0004;
 if(uSMOn>1.5){z=.00003;if(e>.485){s=smAt(1,1,p,n,ndl);b=abs(s.xy-.5);e=max(b.x,b.y);L=1.;if(e>.485){s=smAt(2,2,p,n,ndl);b=abs(s.xy-.5);e=max(b.x,b.y);L=2.;}}}
 if(e>=.5)return vFA.w;
 vec2 t=vec2(.6,.25)*uSMTex.x;float a=SM_T(vec4(s.xy+t,L,s.z-z))+SM_T(vec4(s.xy-t,L,s.z-z));
 return mix(a*.5,1.,smoothstep(.44,.5,e))*vFA.w;}
vec3 xlLit(vec3 alb,vec3 n,float ao,float sh,vec3 tr){vec3 a=min(alb*alb,vec3(.92));float d=dot(n,uL),l=max(d,0.);sh*=mix(1.,clamp(l+2.*ao*ao-1.,0.,1.),.55);   // hollows lose the grazing sun, as in xmCore
 vec3 c=uXL[0]*((a*.84+.014)*(l*sh))+(a+.014*ao)*(uXL[1]+n.y*(uXL[2]+n.y*uXL[3]))*(ao*(1.1-.1*ao));
 c+=tr*tr*uXL[0]*(sh*(max(-d,0.)*.75+.05));return sqrt(max(c,vec3(0.)));}
vec3 xlFog(vec3 c){return c*vFA.xyz+vFB.xyz;}
`;
// sky light per frame, the same hemisphere as xmSkyAmb (06-matlib.js) fitted through n.y = −1, 0, 1
const U = new Float32Array(12), lum = (r, g, b) => r * .2126 + g * .7152 + b * .0722, amb = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
XL.light = L => {
  const A = L.amb, S = L.sun, H = L.hor, Z = L.zen, ly = Math.max(L.dir[1], 0), gk = [.2, .186, .145], la = lum(A[0] * A[0], A[1] * A[1], A[2] * A[2]);
  for (let j = 0; j < 3; j++) {
    const y = j - 1, m = .45 + .35 * y, s = [0, 1, 2].map(i => H[i] * H[i] * (1 - m) + Z[i] * Z[i] * m), k = la / Math.max(lum(s[0], s[1], s[2]), 1e-4), u = y * .5 + .5, w = u * (2 - u) * .6 + u * .4;
    for (let i = 0; i < 3; i++) { const a = A[i] * A[i], up = (a + (s[i] * k - a) * .45) * .7 + la * .3, g = gk[i] * (S[i] * S[i] * 1.72 * ly * .72 + a); amb[j][i] = 1.7 * (up * (.42 + .64 * w) + g * (1 - u) * (1 - u * .35) * 1.15); }
  }
  for (let i = 0; i < 3; i++) { U[i] = S[i] * S[i] * 1.72; U[3 + i] = amb[1][i]; U[6 + i] = (amb[2][i] - amb[0][i]) / 2; U[9 + i] = (amb[2][i] + amb[0][i]) / 2 - amb[1][i]; }
  return U;
};
let uf = -1; XL.uni = (L, f) => { if (f !== uf) { uf = f; XL.light(L); } return U; };   // once per frame
// the cloud field of COMMON exists only in the game build of the engine
XL.VS = XL.VS.replace('${CLOUD}', '*cloudSh(p)');

// ---- houses, stalls and goods of 99-qz-bkit.js ---------------------------------------------------------------------------
// tab: the head of 06-matlib.js with the table of materials. The same attributes and uniforms as the full program.
XL.tab = () => { const m = /layout\(std140\) uniform XmTab\{[^}]*\};/.exec(window.XM_GLSL); return m[0]; };
XL.houseVS = VS => VS.replace(/flat out float vK;.*?int vM;/s, 'out vec4 vPw;out vec4 vNk;out vec4 vUs;out vec4 vCa;out float vG;out float vMt;int vM;float vK;' + '\n' + XL.tab() + XL.VS)
  .replace('vML=ivec2(vM,uLY[vM]);', '')
  .replace(/vW=p;vN=n;vT=t;.*$/s, `vec3 k=aC.rgb*(255./128.);if(vM!=10&&vM!=12&&vM!=17&&vM!=18&&vM!=19&&vM!=21&&vM!=30&&vM!=31)k*=vM==22?vec3(1.):XM_MEAN[uLY[vM]].rgb;if((vM==14||vM==25)&&p.y<-1.&&length(p.xz-vec2(752.,-146.))<150.)k*=vM==14?.40:.66;
 vPw=vec4(p,aX.w*255.);vNk=vec4(n,vK);vUs=vec4(aU*(32767./512.),aX.z,0.);vCa=vec4(k,aX.x);vG=aX.y;vMt=float(vM);xlFar(p,n);gl_Position=uVP*vec4(p,1.);}`);
XL.houseFS = () => `${XL.FS}
${window.XM_LAMP_GLSL}
in vec4 vPw;in vec4 vNk;in vec4 vUs;in vec4 vCa;in float vG;in float vMt;out vec4 o;uniform sampler2D uTxt;uniform vec4 uMD;
float bar(float x,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x));}
void main(){vec3 W=vPw.xyz;if(W.y<uClipY)discard;int M=int(vMt+.5);vec3 n=normalize(vNk.xyz),X=dFdx(W),Y=dFdy(W),Q=cross(X,Y),E=uCam-W;float rh=0.,rk=0.;if(dot(n,Q)*dot(Q,E)<0.)n=-n;
 vec2 U=vUs.xy,g1=dFdx(U),g2=dFdy(U);float ax=vPw.w,sd=vUs.z,ao=vCa.a,lp=vNk.w,glow=0.,px=max(length(g1),length(g2));vec3 alb=vCa.rgb,tr=vec3(0.);
 float n1=vnoise(W.xz*.7+W.y*.5+sd*9.);
 if(M==0||M==1||M==24||M==2){float w=M==2?0.:smoothstep(.35,.95,ao)*smoothstep(.35,.8,n1);alb=mix(alb,vec3(dot(alb,vec3(.35))),.45*w)*(M==2?.82+.26*n1:.9+.2*n1);
  if(M==24){float a=px*.7,b=0.;vec2 q=U;if(ax<.5)b=max(bar(fract(q.x/.115)-.5,.13,a/.115),bar(fract(q.y/.62)-.5,.035,a/.62));else if(ax<1.5)b=max(bar(fract(q.x/.15)-.5,.12,a/.15),bar(fract(q.y/.15)-.5,.12,a/.15));else{vec2 r=vec2(q.x+q.y,q.x-q.y)/.21;b=max(bar(fract(r.x)-.5,.09,a/.21),bar(fract(r.y)-.5,.09,a/.21));}
   b=mix(b,ax<.5?.30:ax<1.5?.42:.33,smoothstep(.03,.09,px));alb=mix(vec3(.448,.41,.326),alb,b);ao*=mix(.80,1.,b);glow=vG*(1.-b);}}
 else if(M<=5){   // roof tiles: the pattern fades out before it gets finer than a pixel
  float row=floor(U.x),fx=U.x-row-.5,rib=M==5?1.:0.,sh2=hash12(vec2(row,sd*31.+3.)),k=1.-smoothstep(.16,.55,max(abs(g1.x),abs(g2.x))),kv=1.-smoothstep(.05,.17,max(abs(g1.y),abs(g2.y))),a=abs(fx),on=M==3?1.-smoothstep(.255,.285,a):rib;
  float cv=U.y/.21+(on>.5?0.:.5)+(sh2-.5)*.22,cid=floor(cv),fc=cv-cid,h=hash12(vec2(row*2.+on,cid)+sd*17.);
  if(M==3)ao*=mix(1.,on>.5?1.-.30*smoothstep(.16,.27,a):.50+.30*smoothstep(.29,.5,a),k)*mix(.82,1.,k);else if(M==4)ao*=mix(.86,.52+.42*smoothstep(.28,.5,a),k);
  ao*=1.-.50*kv*smoothstep(.80,1.,fc);alb*=mix(1.,.74+.44*h,(M==5?.22:.35)+(M==5?.2:.5)*k*kv)*(1.+.20*(1.-smoothstep(0.,.16,fc))*kv)*(.92+.16*n1);
  float ms=smoothstep(.50,.80,vnoise(W.xz*.55+sd*20.)*.62+n1*.30+(on>.5?0.:.10)+.10*(1.-smoothstep(0.,2.4,U.y)));alb=mix(alb,uMD.w>.5||W.y<-1.&&length(W.xz-vec2(752.,-146.))<120.?vec3(.14,.135,.155):vec3(.223,.242,.119),ms*.62);}
 else if(M==6||M==7){float st=vnoise(vec2(U.x*3.7+sd*50.,U.y*.16))*.6+n1*.4,H=max(U.y,0.);
  if(M==6){float dn=max(ax/16.-U.y,0.),dirt=clamp(smoothstep(.42,.85,st)*exp(-dn*.75)*.8+exp(-H*2.6)*.75,0.,1.)*step(.5,ax);alb*=mix(vec3(1.),vec3(.60,.56,.48),dirt*.75)*vec3(.86,.845,.815)*(.86+.24*n1);}
  else{alb=mix(alb,vec3(.20,.22,.12),exp(-H*1.5)*smoothstep(.35,.75,n1)*.5)*(1.-.24*smoothstep(.52,.9,st))*(.92+.18*n1);}}
 else if(M==8||M==9){vec2 z=M==8?(ax<.5?vec2(.92,.34):ax<1.5?vec2(1.5,.62):vec2(.62,.24)):ax<.5?vec2(.84,.52):vec2(.40),m=U+sd*(M==8?vec2(7.,0.):vec2(3.,5.));float r=floor(m.y/z.y),x=m.x/z.x+.5*mod(r,2.),c=floor(x),J=.011;vec2 f=vec2(x-c,m.y/z.y-r),e=min(f,1.-f)*z;float e1=min(e.x,e.y),aa=px*.75+.0003,fade=1.-smoothstep(J*1.2,J*5.,px);
  float j=(1.-smoothstep(J*.5-aa,J*.5+aa,e1))*fade+(1.-fade)*J*(1./z.x+1./z.y);alb*=.87+.26*hash12(vec2(c,r)+3.1);ao*=1.-.62*j;alb=mix(alb,alb*.42+.025,j*.8);alb=mix(alb,uMD.w>.5||W.y<-1.&&length(W.xz-vec2(752.,-146.))<120.?vec3(.15,.14,.16):vec3(.27,.28,.17),smoothstep(.55,.85,n1)*.35);}
 else if(M==10){   // rammed earth: lifts with a ragged joint (42 cm with aux 200, the round house), tamping streaks and grit; straight lines would read as boards
  float k=1.-smoothstep(.02,.09,px),q=vnoise(vec2(U.x*1.1+sd*7.,U.y*7.5)),g=vnoise(U*vec2(8.,10.)),z=ax>150.?.42:.125,lf=U.y/z+n1*.5+(g-.5)*.12*k,fl=fract(lf);alb*=vec3(.46,.385,.285)*(.84+.26*n1)*(.94+.10*hash12(vec2(floor(lf),sd*91.)))*(1.+(q-.5)*.17+(g-.5)*.26*k);ao*=mix(.96,.80+.20*smoothstep(0.,.09,fl),k*(ax>150.?.8:.55));}
 else if(M==11||M==27){float fl=fract(U.y/.34+.3*n1),k=1.-smoothstep(.05,.2,px);if(M==11){ao*=mix(.92,.62+.38*smoothstep(1.,.72,fl),k);alb*=.86+.24*(1.-fl)*k+.1*(1.-k);}alb=mix(alb*vec3(1.10,1.05,.92),alb*.80,smoothstep(.30,.75,n1)*.8);}
 else if(M==12){alb*=vec3(.605,.56,.454);glow=vG*(.55+.45*smoothstep(1.5,.1,abs(U.y-.62)));}
 else if(M==13||M==29){bool fl=M==29;vec2 cu=fl?U*vec2(1.3,2.9):U;float fo=cu.x*6.5+sd*40.+1.1*sin(cu.y*1.3+sd*9.),fa=(fl?.16+.55*U.y:.22)*(.5+.8*n1);ao*=1.-.45*fa*(.5-.5*sin(fo));alb=mix(alb,vec3(dot(alb,vec3(.36,.42,.22)))*vec3(1.10,1.04,.92),.28+.22*n1)*.96;
  if(fl){float mx=g1.x*g2.y-g1.y*g2.x>0.?1.-U.x:U.x;vec2 q=vec2(mx,1.30-U.y*2.2);int w=int(ax+.5);float t=q.y>0.&&q.y<1.?textureLod(uTxt,(vec2(float(w&7),9.-float(w>>3))+clamp(q,.02,.98))/vec2(8.,10.),clamp(log2(px*192.),0.,5.)).r:0.;
   alb=mix(alb,dot(vCa.rgb,vec3(.33))>.45?vec3(.085,.075,.07):vec3(.60,.55,.44),smoothstep(.36,.60,t)*.85);vec2 e=min(U,1.-U)*vec2(1.3,2.9);alb*=1.-.35*(1.-smoothstep(.045,.052+px,abs(min(e.x,e.y)-.052)*4.));}
  tr=alb*.5;ao=mix(ao,1.,.2);}
 else if(M==30){if(dot(E,E)<.8)discard;alb*=(.80+.35*n1)*mix(1.,.55+.9*vnoise(vec2(W.x*6.1+W.y*4.3,W.z*6.7-W.y*5.1)),1.-smoothstep(.04,.16,px));ao=mix(ao,1.,.25);tr=alb*vec3(1.05,1.15,.45);}
 else if(M==31){float t=uTime*.35,h=vnoise(W.xz*1.7+vec2(t,t*.6))*.7+n1*.3;alb*=.8+.4*h;n=normalize(vec3((h-.5)*.12,1.,(n1-.5)*.12));}
 else if(M==15){alb=mix(alb*vec3(1.15,1.02,.95),vec3(.44,.385,.285),.68);alb*=1.-.35*smoothstep(.46,.49,abs(fract(U.y/.33+sd*5.)-.5))*(1.-smoothstep(.01,.05,px));}
 else if(M==17){glow=1.;alb*=.8;if(ax>.5){float f=ax/255.,q=vnoise(vec2(U.x*9.+sd*9.,U.y*7.-uTime*4.6));if(q<f*1.05-.06)discard;glow=.75+.9*(q-f);}}
 else if(M==18)alb*=.10;
 else if(M==19){alb*=vec3(.53,.475,.365)*.90*(.85+.25*n1);tr=alb*vec3(.34,.31,.26);}
 else if(M==20){int w=int(ax+.5);float t=smoothstep(.35,.62,textureGrad(uTxt,(vec2(float(w&7),9.-float(w>>3))+clamp(U,.02,.98))/vec2(8.,10.),g1/vec2(8.,10.),g2/vec2(8.,10.)).r);if(t<.25)discard;alb=mix(alb,sd>.5?vec3(.80,.60,.24):vec3(.07,.06,.055),t*.9);}
 else if(M==16||M==28){   // rock and cobble: no texture here. Folded noise in the plane the face looks along gives creviced lumps at three sizes; their slope also bends the light
  bool st=M==16&&ax>2.5&&ax<3.5,cw=M==16&&ax>3.5&&ax<4.5,wf=M==16&&ax>4.5&&ax<6.5;float d2=dot(E,E),f=1.-(st?smoothstep(200.,900.,d2):smoothstep(500.,4200.,d2));alb*=.9+.2*n1;
  if(st){float e2=vnoise(vec2(W.x*1.7+W.z,W.y*.9+W.z*.5)*2.3);alb*=.86+.28*e2;f=1.-smoothstep(12.,90.,d2);if(f>0.){float y=W.y*31.+e2*9.;alb*=1.+.05*f*sin(y);n=normalize(n+vec3(0.,.12*f*cos(y),0.));}}
  else{vec3 a3=abs(n);bool up=a3.y>.66;vec2 p=M==28||up?W.xz:a3.x>a3.z?W.zy:W.xy;if(cw){p=vec2(W.x+W.y*.71,W.z-W.y*.53);float s=vnoise(vec2((W.x+W.z*.6)*.8+n1*.5,W.y*.10+3.))*.6+vnoise(vec2((W.z-W.x*.6)*2.9+n1,W.y*.17+9.))*.4,sy=smoothstep(.85,.5,a3.y),by=W.y*.46+vnoise(W.xz*.09+5.)*3.2+n1*.42;alb*=1.-.34*smoothstep(.55,.82,s)*sy;alb=mix(alb,alb*vec3(1.55,1.45,1.27),.6*smoothstep(.44,.20,s)*sy);float bd=(1.-smoothstep(.0,.035+px*.4,.5-abs(fract(by)-.5)))*sy*smoothstep(.46,.70,vnoise(W.xz*.31+W.y*.43+7.));alb*=1.-.30*bd;}
   if(f>0.){p=(p+(n1-.5)*(wf||cw?.35:.9))*(M==28?2.3:wf?1.15:.8);vec2 r=cw?vec2(W.z*.9+W.y*.83,W.x*.9-W.y*.37)*.8:p;
   float a=abs(vnoise(mat2(.8,.6,-.6,.8)*p)-.5)*2.,b=abs(vnoise(mat2(1.5,-2.25,2.25,1.5)*(cw?r+vec2(a,-a)*.62+n1*1.7:r)+7.)-.5)*2.,c2=vnoise(p*(cw?5.3:7.9)+3.+(cw?vec2(a,b)*2.6:vec2(0.))),h=wf?a*.74+c2*.24:a*.50+b*.30+c2*.24,g=1.-smoothstep(.0,.085,a),k=wf?.34:cw?.60:.78;alb*=1.+f*((h-.44)*k-(cw||wf?.09:.20)*g*c2);ao*=1.-f*(wf?.20:cw?.26:.36)*(1.-smoothstep(.06,.40,h));rh=h;rk=(M==28?.10:cw?.20:wf?.16:.26)*f;
   if(cw||wf){float e2=1.-smoothstep(60.,420.,d2);if(e2>0.){float g3=vnoise(r*mat2(.8,.6,-.6,.8)*13.+c2*2.),g4=vnoise(p*31.+c2*3.);alb*=1.+e2*((g3-.5)*.15+(g4-.5)*.17)*(wf?.5:1.);}}
   if(wf&&up){float c=vnoise(W.xz*.55+n1*.4)*6.+vnoise(W.xz*2.1)*.9,e=abs(fract(c)-.5)*2.,q=1.-smoothstep(80.,640.,d2);alb*=1.+.05*smoothstep(.80,.97,e)*q*smoothstep(.55,.72,vnoise(W.xz*.16+11.));}}}}
 else if(M==21)alb*=.92;else if(M==22){float d2=dot(E,E),f=1.-smoothstep(150.,1600.,d2);alb*=.6;if(f>0.)alb*=1.+f*((vnoise(W.xz*7.3)-.5)*.32+(n1-.5)*.24-.14*smoothstep(.66,.90,vnoise(W.xz*15.)));if(ax>99.5)alb*=1.+(ax-100.)*.01*((vnoise(vec2(W.x*2.1+n1*1.3,W.z*.42))-.5)*.34-.16*smoothstep(.62,.80,vnoise(W.xz*4.7+3.))*f);}else alb*=.9+.2*n1;
 {float hx=dFdx(rh),hy=dFdy(rh);if(rk>0.){vec3 r1=cross(Y,n),r2=cross(n,X);float D=dot(X,r1);if(abs(D)>1e-9)n=normalize(abs(D)*n-sign(D)*rk*(hx*r1+hy*r2));}}   // slope of the crevices; the derivatives stand outside every branch (Direct3D)
 float wt=0.;if(M==16&&ax>4.5&&ax<6.5){wt=smoothstep(.50,.66,vnoise(W.xz*.21+3.)*.58+vnoise(W.xz*.77+7.)*.30+vnoise(W.xz*2.9)*.12)*smoothstep(.75,.97,vNk.y);if(ax>5.5)wt=max(wt,.5);alb*=mix(.97,.72,wt);n=normalize(mix(n,normalize(vNk.xyz),wt*.9));}   // wet floor of a cave
 bool T=tr.g>0.;vec3 c=xlLit(alb,n,ao,xlSh(W,n,T),tr);
 if(uLmC.w>0.){vec3 lD;float lE=lmpE(W,n,lD);vec3 a2=min(alb*alb,vec3(.92));c*=c;c+=uLmC.rgb*lE*(a2*mix(ao,1.,.2)+tr*tr*.25);if(wt>0.){float gz=max(dot(reflect(-normalize(E),n),lD),0.);gz*=gz;gz*=gz;gz*=gz;c+=uLmC.rgb*lE*wt*gz*gz*.55;}c=sqrt(c);}
 if(M==31&&ax>9.5){vec3 l=vCa.rgb;vec2 q=U-vec2(0.,uTime*ax*.01);float w=vnoise(q*.45+uTime*.05),cr=abs(vnoise(q*vec2(.9,.55)+w*2.6)-.5)*1.5+abs(vnoise(q*vec2(2.7,1.5)+w*1.7+uTime*.07)-.5)*.62,h=mix(1.-smoothstep(.05,.44,cr),1.,smoothstep(90.,170.,ax)*.42);c=mix(l*vec3(.055,.045,.05)+.02,l*vec3(.56,.44,.4)*(.55+.45*h),smoothstep(0.,.55,h))+l*l*.16*h*h*h;}
 else if(M==31&&ax>.5&&ax<1.5){vec3 l=vCa.rgb;vec2 q=vec2(U.x+sd*9.,U.y+uTime*7.);float e=vnoise(q*vec2(3.7,.36)),s=vnoise(q*vec2(17.,1.5)),k=smoothstep(.24,.86,e*.68+s*.32),f=max(e*.4+s*.6-.42,0.)*1.5;c=c*.03+l*(.05+.36*lp+.75*dot(uHor,vec3(.33)))*(.22+1.0*k)+(uHor+uSunC*.4)*vec3(.62,.36,.35)*f*f;}
 else if(M==31&&ax>1.5&&(uMD.w>.5||length(W.xz-vec2(752.,-146.))<150.)){vec3 V=normalize(E),l=vCa.rgb;float ry=max(reflect(-V,n).y,0.),F=.04+.8*pow(1.-clamp(dot(n,V),0.,1.),4.);c=sqrt(l*l*(.05+.5*dot(uAmb,vec3(.33)))+pow(mix(uHor,uZen,min(ry*1.6,1.)),vec3(2.))*F*.42*mix(vec3(1.),l/max(max(l.r,l.g),.02),.85));}
 else if(M==31){vec3 V=normalize(E);float ry=reflect(-V,n).y,F=.02+.85*pow(clamp(1.-dot(n,V),0.,1.),5.);vec3 sk=mix(uHor,uZen,clamp(ry*1.6,0.,1.));c=sqrt(c*c+sk*sk*F*.8)*mix(vec3(.34,.50,.40),vec3(.86,.96,.94),smoothstep(.10,.62,ry));}
 else if(M==21||M==14||M==25){vec3 V=normalize(E);float f=pow(clamp(1.-dot(n,V),0.,1.),3.);c+=uHor*(.06+.25*f)*ao;}
 vec3 wl=mix(mix(vec3(1.0,.50,.16),vec3(1.35,.17,.055),W.y<-1.?1.-smoothstep(88.,150.,length(W.xz-vec2(752.,-146.))):0.),uMD.rgb,uMD.w);
 if(M==12||M==24)c=sqrt(c*c+wl*glow*glow*lp*lp*.50);
 else if(M==17)c=ax>.5?mix(vCa.b>.85?vCa.rgb*.5:vCa.b<.15?vec3(.95,.20,.03):vec3(1.05,.36,.07),vCa.b>.85?min(vCa.rgb*.4+.55,vec3(1.2)):vCa.b<.15?vec3(1.2,.66,.17):vec3(1.15,.86,.42),clamp(vCa.b<.15?glow*1.35-.85:glow*1.1-.45,0.,1.))*(.2+.9*lp):sqrt(c*c+vCa.rgb*vCa.rgb*(vCa.b>vCa.r?vec3(1.):vec3(1.,.62,.25))*(.10+1.75*lp*lp)*.9);
 else if(M==18)c=sqrt(c*c+vec3(1.,.53,.20)*vG*vG*lp*lp*.15);
 else if(vG>0.)c=sqrt(c*c+alb*alb*(wl*1.2+vec3(0.,.12,.16))*mix(vec3(1.),vec3(1.,1.55,.62),step(1.2,wl.r))*vG*vG*lp*lp*2.2);
 o=vec4(xlFog(c),1.);}`;

// ---- people and animals of 99-qz-0c-crowd.js -----------------------------------------------------------------------------------
// The colour of the cloth is decided per vertex (the full program carries the kind of matter as a flat value); only the painted face is read per pixel.
XL.lifeVS = (VS, SL) => VS.replace(/out vec3 vW;out vec3 vN;.*?flat out vec2 vY;/s, 'out vec4 vPw;out vec4 vNt;out vec4 vCa;out vec4 vFu;vec2 vY;\n' + XL.VS)
  .replace(/int S=int\(aN\.w\*127\.\+\.5\);vW=p;.*?vY=vec2\(s,k\);/s, 'int S=int(aN.w*127.+.5);vec3 vT;')
  .replace(/gl_Position=uVP\*vec4\(p,1\.\);\}$/, `vec3 k3=S==${SL.SKIN}||S==${SL.FACE}?vec3(1.):S==${SL.LINEN}?vec3(.70,.67,.60):S==${SL.SHOE}?vec3(.165,.135,.117):S==${SL.GAUZE}?vec3(.075,.072,.078):S==${SL.HAT}?vec3(.53,.43,.28):S==${SL.STRAW}?vec3(.44,.335,.205):S==${SL.WOOD}?vec3(.34,.25,.17):S==${SL.ROPE}?vec3(.42,.34,.24):S==${SL.METAL}?vec3(.40,.40,.41):S==${SL.HORN}&&abs(e.y-6.)>.5?vec3(.62,.58,.52):S==${SL.GLOW}?vec3(.75):vec3(1.);
 float tr=S==${SL.CA}||S==${SL.CB}||S==${SL.CC}||S==${SL.SILK}||S==${SL.LINEN}||S==${SL.GAUZE}?.24:S==${SL.PAPER}?.80:S==${SL.HAT}||S==${SL.PLAIN}?.25:S==${SL.FUR}||S==${SL.FEATHER}?.12:S==${SL.SKIN}||S==${SL.FACE}?-2.-aN.z:0.,D=distance(a.xyz,uCam);
 if(D>=9.)p=a.xyz+(p-a.xyz)*e.x;   // no dots at this resolution: far people grow with their distance, somebody in front of the lens steps out of the picture
 vPw=vec4(p,S==${SL.GLOW}?1.:0.);vNt=vec4(n,tr);vCa=vec4(aC.rgb*1.6*vT*k3,aC.a);vFu=vec4(aU*32.,S==${SL.FACE}?floor(e.y+.5)+1.:0.,d.y);xlFar(p,n);gl_Position=D<9.&&e.x<.5?vec4(2.,2.,2.,1.):uVP*vec4(p,1.);}`);
XL.lifeFS = () => `precision highp sampler2DArray;${XL.FS}${XX.npcFace.GLSL_LITE}
in vec4 vPw;in vec4 vNt;in vec4 vCa;in vec4 vFu;out vec4 o;uniform sampler2DArray qzF;uniform vec2 uUp;
void main(){vec3 W=vPw.xyz;vec3 n=normalize(vNt.xyz);   // no clip in the mirror: people stand above the water
 float ao=vCa.a;bool back=!gl_FrontFacing;if(back){n=-n;ao*=.5;}vec3 alb=vCa.rgb;
 vec2 dx=dFdx(vFu.xy),dy=dFdy(vFu.xy);float f=floor(vFu.z+.5);
 if(f>.5&&abs(vFu.z-f)<.01){vec4 t=textureGrad(qzF,vec3(vFu.x,clamp(vFu.y,.02,.733),f-1.),dx,dy)*smoothstep(.0,.05,vFu.y);alb=alb*(1.-t.a)+t.rgb;}
 bool T=vNt.w>.02,K=vNt.w<-.5;vec3 c=K?nfLite(alb,n,-2.-vNt.w,xlSh(W+uL*.13,n,true),ao):xlLit(alb,n,ao,xlSh(W,n,T),T?alb*vNt.w*(back?.6:1.):vec3(0.));
 if(uUp.y>0.)c+=alb*vec3(1.,.58,.28)*uUp.y*(.45+.55*ao)*(W.z<-199.?(K?.07:.20):.05);if(vPw.w>.5)c+=alb*vec3(1.4,.96,.5)*(.10+1.05*uUp.y);
 o=vec4(xlFog(c),1.);}`;

// ---- ground of the plain -------------------------------------------------------------------------------------------------------
XL.groundVS = VS => VS.replace('out vec3 vPos;', 'out vec4 vPw;out vec4 vNs;out vec4 vGm;\n' + XL.VS)
  .replace('vPos=aP;gl_Position=uVP*vec4(aP,1.);}', `vec3 q=aP;vec2 g=q.xz;float e=2.;vec3 n=normalize(vec3(hgt(g-vec2(e,0.))-hgt(g+vec2(e,0.)),2.*e,hgt(g-vec2(0.,e))-hgt(g+vec2(0.,e))));
 float M=mask(g).b;vPw=vec4(q,vnoise(g*.43+3.));vNs=vec4(n,xwFoot(g)-xwMoz(g));vGm=vec4(grassBase(g,.5,M),vnoise(g*.071+5.));xlFar(q,n);gl_Position=uVP*vec4(q,1.);}`);
XL.groundFS = () => `${XL.tab()}${XL.FS}
in vec4 vPw;in vec4 vNs;in vec4 vGm;out vec4 o;uniform sampler2D uPaint;uniform float uDens;
vec3 lum3(vec3 c){return vec3(dot(c,vec3(.3,.5,.2)));}
void main(){vec3 P=vPw.xyz;if(P.y<uClipY)discard;vec2 p=P.xz;float wy=P.y-uWO.y,d=distance(P,uCam),n1=vPw.w,n3=vGm.w;vec3 N=normalize(vNs.xyz),gm=vGm.rgb;vec4 M=mask(p);
 float px=max(length(dFdx(p)),length(dFdy(p))),n2=vnoise(mat2(1.52,-1.14,1.14,1.52)*p+11.),n4=d<60.?vnoise(p*7.3):.5,slope=1.-N.y;n2=mix(n2,.5,.65*smoothstep(60.,190.,d));
 vec4 pt=texture(uPaint,(p+vec2(n1-.5,n3-.5)*vec2(3.4,5.)-uWO.xz+HALF)/(2.*HALF));pt.rgb/=max(pt.a,.004);
 float spF=smoothstep(.18,.74,pt.a+(n1-.5)*.24)*(1.-smoothstep(.10,.14,max(pt.r,max(pt.g,pt.b))-min(pt.r,min(pt.g,pt.b)))),scr=pt.a*step(pt.r,pt.g*.96)*step(pt.g,.40);
 float rock=smoothstep(.27,.43,slope+(n1-.5)*.12+(n2-.5)*.06+(n3-.5)*.08-.09*spF-.16*scr);
 vec2 rf=roadFG(p);float sd=rf.x,frag=(n2-.5)*.42+(n4-.5)*.22+(n1-.5)*.40,trK=0.,road=0.,worn=0.;if(sd<RHW+3.){trK=clamp((rf.y-1.)*1000.,0.,1.);road=1.-smoothstep(RHW-.10,RHW+.10,sd+frag*mix(.30,1.,trK));worn=(1.-smoothstep(RHW,RHW+2.2,sd+frag*1.6))*(1.-road);}
 road*=1.-smoothstep(.30,.46,slope);worn*=1.-smoothstep(.34,.50,slope);
 float gw=clamp(M.r*uDens*1.15,0.,1.),ao=1.;vec3 c;
 {float turf=smoothstep(-.02,.56,gw*1.1+(n1-.5)*.26+(n2-.5)*.6+(n4-.5)*.16-worn*(.50+.5*n1)-slope*.30-.24*smoothstep(.52,.72,n3*.6+n1*.4))*mix(.35,1.,smoothstep(.0,.06,gw)),cov=smoothstep(.22,.80,pt.a+((n1-.5)*.45+(n2-.5)*.5)*smoothstep(.0,.2,pt.a));turf*=1.-cov*.60;
  vec3 so=mix(vec3(.335,.27,.195),vec3(.455,.375,.27),n3*.6+n1*.4);so=mix(so,mix(lum3(pt.rgb),pt.rgb,.62)*(.76+.24*n1),cov);so=mix(so,XM_MEAN[${window.XM_BAKE.NAMES.indexOf('SAND_PEBBLE')}].rgb*vec3(.64,.60,.53),smoothstep(.42,.62,worn*(.6+n2)));
  so=mix(so,mix(vec3(.53,.515,.48),vec3(.63,.60,.55),n2)*(.80+.24*n4),smoothstep(.35,.65,spF));
  so=mix(so,mix(vec3(.45,.415,.275),gm,.40)*.88,clamp(.45+gw*.9-worn*.45-cov,0.,.80)*smoothstep(.20,.58,n2*.6+n4*.4));
  vec3 tg=gm*mix(vec3(.76,.84,.82),vec3(1.16,1.08,.92),smoothstep(.2,.8,n3*.5+n1*.5))*(.82+.24*n2+.12*n4)*vec3(.91,.91,.87);c=mix(so,tg,turf)*mix(1.,.60,(1.-smoothstep(uGrassFar*.35,uGrassFar*1.05,d))*gw);}   // between standing blades the ground lies in their shade
 if(road>.015){vec3 r;float a=max(sd,0.);
  if(trK>.5){float q=(a+(n1-.5)*.22-.50)/.17,rut=exp(-q*q);r=mix(vec3(.345,.28,.205),vec3(.475,.395,.295),n3*.4+n1*.35+.25*n2);r=mix(r,r*vec3(.72,.70,.68),rut*.75)*(.86+.28*n4);
   r=mix(r,gm*.9,smoothstep(.95,1.85,a+(n2-.5)*1.1+(n1-.5)*.9)*.55*smoothstep(.02,.30,M.r));}
  else{vec3 gn=mix(vec3(.434,.429,.392),vec3(.538,.512,.451),smoothstep(.3,.7,n3*.6+n1*.4));vec2 cs=vec2(1.35,.58);float rw=floor(p.y/cs.y),x=p.x/cs.x+hash12(vec2(rw,7.1))*.9,cx=floor(x);vec2 f=vec2(x-cx,p.y/cs.y-rw),e=min(f,1.-f)*cs;vec2 id=hash22(vec2(cx,rw)+3.1);float J=.022,k=min(e.x,e.y)+(n4-.5)*.012,aa=px*.8+.0004,vis=1.-smoothstep(J*1.6,J*7.,px),j=mix(min(J*2.2,.12),1.-smoothstep(J*.5-aa,J*.5+aa,k),vis);
   r=gn*(.86+.26*id.x)*vec3(1.+.06*(id.y-.35),1.,1.-.09*(id.y-.35))*(id.y>.86?.89:1.)*(.96+.08*n2);r=mix(r,vec3(.36,.315,.25)*(.7+.5*n4),smoothstep(.55,.85,n1*.5+n3*.3+smoothstep(.7,1.7,a)*.35)*.38);r=mix(r,mix(vec3(.27,.24,.19),gm*.55,.35),j*.90);ao*=1.-.4*j*vis;}
  c=mix(c,r,road);}
 float mz=max(-vNs.w,0.);c=mix(c,lum3(c)*vec3(1.00,.92,1.08),max(vNs.w,0.)*.55);c=mix(c,lum3(c)*vec3(.345,.34,.385),mz*.95);
 rock*=1.-road;if(rock>.01){vec3 r=mix(vec3(.40,.41,.41),vec3(.60,.585,.545),vnoise(vec2((p.x+p.y)*.21,P.y*.8))*.6+n1*.4);   // creviced near by, as the rocks of the houses above
  float f=1.-smoothstep(70.,230.,d);if(f>0.){vec2 q=vec2(abs(N.x)>abs(N.z)?p.y:p.x,P.y)+n1*.9;q+=(n2-.5)*.5;float a=abs(vnoise(mat2(.8,.6,-.6,.8)*q*vec2(.62,.9))-.5)*2.,b=abs(vnoise(mat2(.55,-.84,.84,.55)*q*1.9+7.)-.5)*2.,h=a*.42+b*.30+vnoise(mat2(.9,.44,-.44,.9)*q*5.3+3.)*.34;r*=1.+f*(h-.46)*.74;ao*=1.-f*.18*(1.-smoothstep(.06,.4,h));}
  r=mix(r,lum3(r)*vec3(.46,.44,.49),mz);c=mix(c,r,rock);}
 if(wy<1.6){float wet=1.-smoothstep(.05,.75,wy+(n2-.5)*.35);vec3 b=XM_MEAN[${window.XM_BAKE.NAMES.indexOf('SAND_PEBBLE')}].rgb*mix(vec3(.92,.95,.88),vec3(.62,.68,.58),smoothstep(.2,-.8,wy));c=mix(c,b,wet)*mix(1.,.66,wet*(1.-smoothstep(.15,.5,wy)));}
 ao*=mix(.72,1.,road)*(1.-M.a*.30)*(1.-.75*smoothstep(.42,1.,M.a));float sh=xlSh(P,N,false);if(uNCast>0)sh*=1.-uCast[0].w*(1.-smoothstep(uCast[0].z*.45,uCast[0].z,distance(p,uCast[0].xy)));
 o=vec4(xlFog(xlLit(c,N,ao,sh,vec3(0.))),1.);}`;
