// 77-nodes.js — draws the things of 76-nodes-geo.js: gather nodes, garden beds and crops, koi, chests, quest objects. docs/modules/nodes.md
// Figures stay where they are (XX.enemySys.figures; positions, radii and rules belong to 85 / 91 / 95 / 99-*). 70-enemies.js hands every figure whose
// T.model is known here to take(); each kind and level is one instanced draw in the main pass and one per near shadow cascade.
const XX = window.XX, NG = XX && XX.nodeGeo; if (!NG || !XX.enemySys || !window.XM_GLSL || typeof PLANT_GLSL === 'undefined') return;
const TAU = Math.PI * 2, hyp = Math.hypot, mx = Math.max, mn = Math.min, FL = 16, CAP = 640;
const PK = NG.P_, NM = NG.names, ID = {}; NM.forEach((n, i) => { ID[n] = i; });
const N = XX.nodes = { on: true, cfg: { near: { low: 4, med: 9, high: 14, ultra: 17 }, shadow: 34, glint: 1 }, stats: { inst: 0, draws: 0, tris: 0, shDraws: 0, buildMs: 0, built: 0 } };
// ---------------------------------------------------------------- shaders
const VS = `layout(location=0) in vec4 aP;layout(location=1) in vec2 aU;layout(location=2) in vec4 aN;layout(location=3) in vec4 aC;layout(location=4) in vec4 aK;
layout(location=5) in vec4 iA;layout(location=6) in vec4 iB;layout(location=7) in vec4 iC;layout(location=8) in vec4 iD; // xyz yaw | scale seed grown open | tint glint | slope xz, sort, flag
uniform float uNdSh;out vec3 vPos;out vec3 vN;out vec3 vO;out vec3 vC;out vec4 vU;flat out vec4 vK;flat out vec4 vI;flat out vec4 vT;
void main(){vec3 p=aP.xyz,n=aN.xyz;float gc=mod(aK.y,4.),bn=floor(aK.y*.25+.01),g=iB.z,sd=iB.y,s=iB.x;
 if(gc>2.5)p*=step(.5,iD.w);else if(gc>1.5)p.y=min(p.y,mix(.15+.05*fract(sd*9.+aK.z*.13),3.2,g*g));else if(gc>.5)p*=g;
 vO=p;
 if(bn>2.5){float w=sin(uTime*2.9+aU.x*5.-aU.y*2.+sd*6.)*.6+sin(uTime*4.7+aU.x*9.)*.25;p.z+=w*.13*aU.x;p.y-=.05*aU.x*aU.x;n.x-=w*.5*aU.x;}
 else if(bn>1.5){float a=iB.w,c=cos(a),z=sin(a);vec2 q=p.yz-vec2(.38,-.28);p.yz=vec2(q.x*c+q.y*z,q.y*c-q.x*z)+vec2(.38,-.28);n.yz=vec2(n.y*c+n.z*z,n.z*c-n.y*z);}
 else if(bn>.5){float q=.24-p.z,a=q*q,ph=uTime*(5.2+sd)+sd*6.28-q*8.;p.x+=cos(ph)*a*.42;float dx=sin(ph)*a*3.3-cos(ph)*q*.84;n.z-=n.x*dx;}
 p*=s;float c=cos(iA.w),z=sin(iA.w);
 if(aK.x>20.5&&aK.x<21.5){ // the glint: a four-pointed star the size of a few pixels, a blink every few seconds
  float t=fract(uTime*.27+sd*3.7+aP.x*2.3),k=smoothstep(.0,.05,t)*smoothstep(.17,.07,t)*iC.w;vec3 b=vec3(c*p.x+z*p.z,p.y,-z*p.x+c*p.z)+iA.xyz;float d=distance(b,uCam),r=clamp(d*.0088,.026,.20)*k;
  if(uNdSh>.5||k<.05){gl_Position=vec4(2.,2.,2.,1.);}else{vec3 R=vec3(uVP[0][0],uVP[1][0],uVP[2][0]),U=vec3(uVP[0][1],uVP[1][1],uVP[2][1]);R=normalize(R);U=normalize(U);b+=(R*aU.x+U*aU.y)*r+normalize(uCam-b)*.12;gl_Position=uVP*vec4(b,1.);}
  vPos=b;vN=vec3(0.,1.,0.);vC=mix(vec3(1.),iC.rgb,.35);vU=vec4(aU,1.,1.);vK=aK;vI=vec4(sd,k,0.,0.);vT=iC;return;}
 vec3 w=vec3(c*p.x+z*p.z,p.y,-z*p.x+c*p.z);n=normalize(vec3(c*n.x+z*n.z,n.y,-z*n.x+c*n.z));
 w.y+=dot(w.xz,iD.xy)*exp(-max(p.y,0.)*5.);
 float sw=aP.w*s*mix(1.,g,step(.5,gc));if(sw>.0004){vec2 wd=uWind.xy,b=iA.xz;float q=gust(b),f=sin(uTime*(1.6+sd)+dot(w.xz+b,vec2(2.1,1.6))+sd*6.28);w.xz+=wd*uWind.z*sw*(.35+1.4*q+.4*f)+vec2(-wd.y,wd.x)*uWind.z*sw*f*.25;w.y-=sw*q*uWind.z*.25;}
 vec3 C=aC.rgb;if(aK.w>250.)C*=iC.rgb;else if(aK.w>127.&&aK.w<129.)C=mix(C,vec3(.60,.50,.25),g*.75);
 vPos=iA.xyz+w;vN=n;vC=C*(aK.x<2.5?.88+.26*fract(sd*7.3):1.);vU=vec4(aU,aN.w,aC.a*mix(.42,1.,smoothstep(-.02,.17,p.y)));vK=aK;vI=vec4(sd,g,iD.zw);vT=iC;gl_Position=uVP*vec4(vPos,1.);}`;
const FS = `${window.XM_GLSL}
${PLANT_GLSL}
in vec3 vPos;in vec3 vN;in vec3 vO;in vec3 vC;in vec4 vU;flat in vec4 vK;flat in vec4 vI;flat in vec4 vT;out vec4 o;
float n3(vec3 p){return mix(vnoise(p.xy+p.z*vec2(.61,.37)),vnoise(p.zx+p.y*vec2(.43,.71)),.5);}
// ore: 0 iron, 1 copper, 2 jade, 3 ice, 4 amethyst
void mineral(float k,float n,inout vec3 a,inout float r,inout float m){
 if(k<.5){float ru=smoothstep(.52,.66,n);a=mix(vec3(.47,.48,.50),vec3(.40,.215,.12),ru);r=mix(.36,.9,ru);m=mix(.9,0.,ru);}
 else if(k<1.5){float ma=smoothstep(.50,.62,n);a=mix(vec3(.72,.42,.28),vec3(.22,.46,.36),ma);r=mix(.33,.8,ma);m=mix(.9,0.,ma);}
 else{float ve=smoothstep(.45,.75,n);a=mix(vec3(.30,.50,.36),vec3(.62,.70,.58),ve);r=mix(.16,.34,ve);m=0.;}}
void main(){if(vPos.y<uClipY)discard;int P=int(vK.x+.5);float A=vK.z,B=vK.w,u=vU.x,v=vU.y,al=1.;
 if(P==21){float a=abs(u),b=abs(v),s=max(max(0.,1.-a)*smoothstep(.16*(1.-a)+.05,0.,b),max(0.,1.-b)*smoothstep(.16*(1.-b)+.05,0.,a));s=max(s,1.-smoothstep(.05,.42,length(vec2(u,v))));if(s*vI.y<.10)discard;o=vec4(vC*(.9+.9*s*vI.y),clamp(s*1.6,0.,1.));return;}
 vec3 V=normalize(uCam-vPos),N=normalize(vN),Ng=N,c=vC,tr=vec3(0.);bool face=dot(N,V)>=0.;float d=distance(uCam,vPos),px=length(fwidth(vU.xy)),ao=vU.w,rough=.85,metal=0.,gls=.4,det=1.-smoothstep(.10,.45,px),ns=vnoise(vO.xz*37.+vO.y*29.+vI.x*91.);
 bool soft=false;
 vec3 q1=dFdx(vPos),q2=dFdy(vPos);vec2 w1=dFdx(vU.xy),w2=dFdy(vU.xy);vec3 T=q1*w2.y-q2*w1.y,Bt=q2*w1.x-q1*w2.x;float tl=dot(T,T);T=tl>1e-20?normalize(T):vec3(1.,0.,0.);Bt=dot(Bt,Bt)>1e-20?normalize(Bt):vec3(0.,1.,0.);
 float sh=castShadow(vPos.xz);sh*=d<12.?treeSh(vPos,Ng):treeSh1(vPos,Ng);
 if(P==0||P==1||P==2||P==17){soft=true;if(!face){N=-N;}float e=abs(u);
  if(P==0){
   if(A>5.5){float r=length(vU.xy),an=atan(v,u);float q=abs(fract(an*3.342+.5)-.5)*2.;c*=.88+.26*(1.-smoothstep(.0,.16,1.-q))*det*smoothstep(.05,.3,r)+.10*ns;c=mix(c,c*vec3(1.25,1.12,.8),smoothstep(.86,1.,r));gls=.75;}
   else if(A>.5&&A<1.5){c*=1.+(.10*sin(u*17.))*det*(1.-smoothstep(.06,.12,px));c*=1.+.12*(1.-smoothstep(0.,.16,e));}
   else{float q=abs(fract((v-e*.32)*7.)-.5),ve=max(1.-smoothstep(.02,.09,q),1.-smoothstep(.015,.08,e))*det*(1.-smoothstep(.04,.09,px));c*=1.+.17*ve+.12*(q-.25)*det;if(A>2.5){float t=abs(fract(v*B*.25+e*.6)-.5)*2.;al=smoothstep(0.,px*1.2+.02,1.-.18*t*det-e);if(al<.35)discard;}}
   c*=.86+.26*ns;c=mix(c,vec3(.44,.37,.17),smoothstep(.82,1.,ns*.6+.45*fract(vI.x*17.+floor(vO.y*40.)*.37))*.45);if(!face){c=mix(c,vec3(dot(c,vec3(.33)))*1.25,.3)*1.06;gls*=.3;}tr=c*vec3(1.28,1.22,.55)*vU.z;}
  else if(P==1){c*=.88+.2*ns;gls=.3;tr=c*.3;}
  else if(P==2){c*=.93+.10*ns;if(A>.5)c*=1.-.10*smoothstep(.4,1.,sin(u*19.+ns*2.))*(1.-v*.5)*det;gls=.25;tr=c*.9*vU.z;ao=max(ao,.75);}
  else{float ry=abs(fract(v*13.)-.5);c=mix(vec3(.80,.77,.70),vT.rgb*vec3(.80,.62,.55),smoothstep(.75,.15,u)*.75);c*=.8+.35*smoothstep(.0,.35,ry);tr=c*.8;gls=.6;al=1.-.35*u;}}
 else if(P==3||P==4){float k=vI.z,vn=n3(vO*7.+vI.x*3.);
  if(P==3){XMat m=xmTri(ROCK_KARST,vPos*1.4+vI.x*17.,N,0.,d);XMat m2=xmTri(ROCK_STRATA,vPos*2.6+vI.x*9.,N,0.,d);m=xmMix(m,m2,.45,3.);vec3 bs=k<-.5?vec3(.42,.415,.39):k<.5?vec3(.36,.33,.305):k<1.5?vec3(.42,.365,.31):k<2.5?vec3(.47,.475,.44):k<3.5?vec3(.43,.46,.48):vec3(.37,.345,.36);
   float lu=dot(m.alb,vec3(.3333))/.44;c=bs*clamp(lu,.35,1.7);N=m.n;rough=m.rough;ao*=m.ao;
   if(k>-.5){float e=dot(vO,normalize(vec3(.62,.55,-.30)))-.19+(vn-.5)*.07,e2=dot(vO,normalize(vec3(-.55,.50,.67)))-.26+(vn-.5)*.08;if(abs(e2)<abs(e))e=e2;if(k<2.5){float ha=1.-smoothstep(.0,.26,abs(e+.05)),be=1.-smoothstep(.018,.042,abs(e)*(1.+.8*vn));vec3 st=k<.5?vec3(.40,.235,.14):k<1.5?vec3(.26,.42,.33):vec3(.42,.50,.40);c=mix(c,st*lu,ha*smoothstep(.42,.72,n3(vO*vec3(16.,5.,16.)))*.75);vec3 mc;float mr,mm;mineral(k,n3(vO*24.),mc,mr,mm);c=mix(c,mc*(.7+.4*lu),be);rough=mix(rough,mr,be);metal=mm*be;}
    else{float cr=1.-smoothstep(.0,.34,length(vO-vec3(.08,.34,.10)));vec3 st=k<3.5?vec3(.74,.80,.84):vec3(.48,.36,.56);c=mix(c,st*(.6+.5*lu),cr*smoothstep(.35,.7,vn)*.8);rough=mix(rough,.5,cr*.5);if(k<3.5)c=mix(c,vec3(.80,.84,.87),smoothstep(.45,.95,N.y+(vn-.5)*.5)*.55);}}
   float mo=smoothstep(.55,.95,Ng.y+(vn-.5)*.9)*smoothstep(.45,.72,vnoise(vO.xz*6.+vI.x*31.))*(k>2.5?.25:.75);c=mix(c,vec3(.20,.235,.095)*(.6+.8*ns),mo);rough=mix(rough,.95,mo);c=mix(c,vec3(.31,.26,.19)*lu,(1.-smoothstep(.0,.15,vO.y+(vn-.5)*.1))*.65);}
  else{mineral(k,n3(vO*21.+vI.x),c,rough,metal);float fa=n3(vO*60.);c*=.72+.5*fa;if(k>1.5)tr=c*.35;N=normalize(N+(vec3(fa,vn,ns)-.5)*(k>1.5?.12:.45)*(1.-smoothstep(4.,12.,d)));}}
 else if(P==5){float ic=1.-step(3.5,vI.z);vec3 deep=mix(vec3(.33,.19,.46),vec3(.58,.74,.84),ic),milk=mix(vec3(.66,.60,.70),vec3(.84,.88,.90),ic);deep=mix(deep,deep*(.5+vT.rgb*.7),.35);
  vec3 r=refract(-V,N,.66),q=vO+r*.035,q2=vO+r*.075;float f1=n3(q*46.+vI.x*7.),f2=n3(q2*23.+3.),cl1=smoothstep(.62,.18,v+(f2-.5)*.5);float cr=smoothstep(.035,.0,abs(fract(dot(q,vec3(9.,13.,7.))+f2*.35)-.5))*.7;
  c=mix(deep,milk,clamp(cl1*.85+cr*.6+smoothstep(.62,.80,f1)*.35,0.,1.));float e=min(u,1.-u);c=mix(c,milk*1.05,(1.-smoothstep(.0,.05+px,e))*.45*det);c*=.62+.65*smoothstep(-.3,.9,dot(r,-uL)*.5+f1*.5);rough=.09+.25*cr+.12*f1;tr=c*vec3(1.05)*(1.-.5*cl1);ao=max(ao,.6);}
 else if(P==9){if(A>1.){c*=.7+.6*vnoise(vec2(u*160.,v*40.));rough=.32;}
  else{vec3 ti=vT.rgb;float w=v+.05*(vnoise(vec2(u*2.6,v*3.)+vI.x*9.)-.5),rg=.5+.5*sin(w*31.+ns*.8),dk=smoothstep(.0,.55,w);vec3 a=vec3(.27,.075,.045)*(.6+.55*ti),b=vec3(.60,.235,.095)*(.55+.55*ti);c=mix(a,b,smoothstep(.25,.80,w));c*=.74+.38*rg;c=mix(c,vec3(.80,.60,.30),smoothstep(.80,.93,w));c=mix(c,vec3(.84,.79,.66),smoothstep(.93,.985,w));N=normalize(N+(rg-.5)*.16*det*normalize(vec3(cos(u),0.,sin(u))));rough=mix(.24,.5,smoothstep(.75,.95,w));c=mix(c,vec3(.36,.22,.13),smoothstep(.62,.8,vnoise(vO.xz*24.+vI.x*5.))*.35);rough+=.2*ns*.5;}ao=max(ao,.55);}
 else if(P==7){float r=length(vU.xy),n=vnoise(vU.xy*3.+A),wr=r+.05*(n-.5),an=atan(v,u);if(A>150.){float ho=1.-smoothstep(.62,.68,r);c=mix(c,vec3(.10,.085,.06),ho);}else{float rg=.5+.5*sin(wr*wr*60.+wr*22.+n*1.5);c*=mix(1.,.76+.34*rg,det)*(.92+.16*vnoise(vec2(an*9.,r*2.)));c=mix(c,c*.62,smoothstep(.80,.90,r));float ck=smoothstep(.05+.05*r,.0,abs(fract(an*.955+A*.1)-.5)*(1.6-r))*smoothstep(.15,.4,r)*step(.4,vnoise(vec2(floor(an*.955+A*.1),A)));c*=1.-.7*ck;if(B>.5){c=mix(c,vec3(.21,.15,.10),.5*n);c=mix(c,vec3(.19,.23,.09),smoothstep(.5,.7,vnoise(vO.xz*18.))*.7);c*=.7+.5*vnoise(vec2(an*22.,v*6.));}}rough=.9;}
 else if(P==11){XMat m=xmTri(SOIL,vPos,N,1.1,d);float we=vI.w*smoothstep(-.1,.35,ns*.5+m.ao-.35);c=m.alb*vec3(1.,.95,.88)*mix(1.,.56,we);N=m.n;rough=mix(m.rough,.42,we*.8);ao*=m.ao*mix(.55,1.,smoothstep(.055,.135,vO.y));if(vI.y<.5){c=mix(c,vec3(.38,.35,.29)*(.6+.8*m.h),.55);c=mix(c,vec3(.25,.29,.12)*(.6+.8*ns),smoothstep(.48,.66,vnoise(vO.xz*4.+vI.x*20.))*.85);}}
 else if(P==20){N=normalize(vec3(.02*sin(vPos.x*31.+uTime*1.3),1.,.02*sin(vPos.z*27.-uTime)));rough=.05;ao=.9;}
 else if(P==15){float hl=1.-smoothstep(.0,.22,1.-abs(v*2.-1.));c*=.80+.3*ns;c=mix(c,c*.35,hl*.4);rough=.26;tr=c*.45*vU.z;}
 else if(P==16){vec2 cs=vec2(cos(u*6.2832),sin(u*6.2832));float z=v,bk=smoothstep(-.45,.15,cs.x);vec3 ti=vT.rgb;float gd=step(.6,ti.g);float pa=smoothstep(.47,.52,vnoise(vec2(cs.y*1.3+vI.x*40.,z*8.5+vI.x*17.))*.75+.25*vnoise(vec2(cs.y*5.,z*31.)+vI.x*9.)+.04);
  vec3 wh=vec3(.80,.775,.72);c=gd>.5?mix(vec3(.80,.72,.52),vec3(.74,.50,.15),bk*(.75+.25*pa)):mix(wh,vec3(.72,.205,.07)*(.6+.5*ti),pa*bk);float hd=smoothstep(.355,.375,z);if(gd<.5)c=mix(c,vec3(.10,.10,.11),smoothstep(.70,.74,vnoise(vec2(cs.y*3.+5.,z*19.)+vI.x*70.))*bk*.8*(1.-hd));
  vec2 su=vec2(u*24.,z*78.);su.x+=.5*mod(floor(su.y),2.);vec2 sf=fract(su)-vec2(.5,.0);float ed=smoothstep(.30,.52,length(sf*vec2(1.,.62)));float sc=(1.-hd)*(1.-smoothstep(.16,.5,length(fwidth(su))));c*=1.-.28*ed*sc;c*=1.+.16*(1.-ed)*sc;N=normalize(N+(Bt*(sf.y-.4)+T*sf.x)*.35*sc);rough=.22;}
 else if(P==18){c*=.7+.6*ns;rough=.95;}
 else{ // boards, bark, bamboo, metal, cloth, paper: library layers along the piece
  int L=P==6?BARK_BROAD:P==8?WOOD_PLANK:P==12?BAMBOO:P==13?IRON:P==14?METAL_BRONZE:P==19?CLOTH:P==22?PAPER:P==10?SKIN_WET:METAL_GOLD;float sz=XM_SD[L].x*(P==6?.55:P==8?1.1:1.);vec2 uv=vU.xy/sz+vI.x*vec2(3.1,1.7);
  XMat m=xmUV(L,uv,N,T,Bt,d);vec3 b=c;c=xmTint(m,L,b);N=m.n;rough=m.rough;ao*=m.ao;
  if(P==13||P==14){metal=xmMetal(L,m);c=mix(c,vec3(.33,.18,.10)*(.7+.6*ns),P==13?smoothstep(.55,.8,n3(vO*19.))*.6:0.);metal*=P==13?1.-smoothstep(.55,.8,n3(vO*19.))*.8:1.;}
  else if(P==23){metal=.85;c=b*(.85+.3*ns);rough=.33;}
  else if(P==6&&B>1.){float mo=smoothstep(.40,.70,vnoise(vO.xz*7.+vO.y*3.+vI.x*13.)+.30*Ng.y+(B>100.?-.02-.75*vO.y:-.30+B*.0025))*(B>100.?.9:.7);c=mix(c,vec3(.185,.235,.08)*(.55+.9*ns),mo);rough=mix(rough,.97,mo);N=normalize(mix(N,Ng,mo*.5));}
  else if(P==8){c*=.86+.28*vnoise(vec2(vO.x*3.,vO.y*9.)+vI.x*7.);if(vI.z<-1.5){rough=mix(rough,.42,.6);}}
  else if(P==12){c=mix(c,c*vec3(1.25,1.2,1.05)+.03,smoothstep(.55,.9,vnoise(vec2(v*4.+A,A)))*.5);rough=.38;}
  else if(P==22&&A>.5&&A<1.5){float r=fract(u*7.);float k=step(.25,r)*step(r,.75)*step(.42,vnoise(vec2(floor(u*7.)*7.+r*5.,v*38.)))*step(.06,u)*step(u,.92)*step(.08,v)*step(v,.90);c=mix(c,vec3(.13,.11,.10),k*.8*det);c=mix(c,vec3(.42,.32,.20),smoothstep(.55,.8,vnoise(vU.xy*4.))*.5);}
  else if(P==19&&A>1.5){vec2 q=vec2(u*1.25,v+u*.42)-vec2(.36,.52);float r=length(q),g1=smoothstep(.03,.012,abs(r-.21)),g2=smoothstep(.028,.010,abs(q.x+.05*sin(q.y*26.)))*step(r,.19),g3=smoothstep(.024,.010,abs(q.y+.04*sin(q.x*30.)))*step(r,.17);c=mix(c,vec3(.55,.09,.07),max(g1,max(g2,g3)));al=1.;}}
 vec3 col;if(soft)col=sqrt(max(plLeaf(c,tr,N,V,ao,sh,gls),0.));else col=dot(tr,tr)>0.?xmLightT(c,N,V,vPos,rough,ao,sh,tr):xmLight(c,N,V,vPos,rough,metal,ao,sh);
 if(vT.w>.01){float t=fract(uTime*.27+vI.x*3.7),b=(vO.y*.8+vO.x*.45+.75-t*7.)*5.;col+=mix(vec3(1.),vT.rgb,.5)*exp(-b*b)*.13*vT.w*(.35+.65*pow(1.-min(abs(dot(Ng,V)),1.),1.5));} // a soft gleam runs over it just before the star
 o=vec4(fog(col,vPos),al);}`;
// ---------------------------------------------------------------- meshes: far levels first, one piece at a time after boot, or at once when a figure needs it
const MESH = NM.map(() => [null, null]); let ib = null, pM = null, pS = null, OUT = null;
function mesh(k, l) {
  const m0 = MESH[k][l]; if (m0) return m0; const t0 = performance.now(), g = NG.build(NM[k], l), v = gl.createVertexArray(); if (!ib) { ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, CAP * FL * 4, gl.DYNAMIC_DRAW); OUT = new Float32Array(CAP * FL); }
  gl.bindVertexArray(v); const b = buf(new Uint8Array(g.data)); attr(0, b, 4, 40, 0); attr(1, b, 2, 40, 16); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.BYTE, true, 40, 24); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 40, 28); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, false, 40, 32);
  for (let i = 0; i < 4; i++) attr(5 + i, ib, 4, FL * 4, i * 16, 1); buf(g.idx, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  N.stats.buildMs += performance.now() - t0; N.stats.built++; return MESH[k][l] = { v, n: g.idx.length, t: g.idx.BYTES_PER_ELEMENT === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
}
// ---------------------------------------------------------------- figures → instances
const ORE = { iron: 0, copper: 1, jade: 2, ice: 3, crystal: 4 }, RAD = { oreV: .95, oreC: .95, gbamboo: 1.7, bed: 1.8, koi: .5, flag: 1.2, chest: .8 }, GONE = { oreV: 1, oreC: 1, gwood: 1, gbamboo: 1, herb0: 1, herb1: 1, herb2: 1, spiritherb: 1, lingzhi: 1, lotus: 1, berry: 1 };
const CROP = { crop_rice: ['grain', .95], crop_wheat: ['grain', .85], crop_veg: ['leafy', 1.6, [.80, .74, .40]], crop_yam: ['leafy', 1.4, [.72, .62, .78]], crop_peach: ['bush', 1.15, [.80, .46, .38]], crop_firefruit: ['bush', 1, [.62, .13, .07]], herb: ['herb2', .8], honeysuckle: ['bush', .9, [.80, .70, .36]], mint: ['leafy', 1.25, [.62, .56, .74]], tr_01: ['spiritherb', .85, [.6, .8, .6]], tr_02: ['ginseng', 1.5, [.66, .10, .07]], tr_06: ['bloom', 1.35, [.52, .34, .66]], tr_05: ['reishi', 1.7, [.66, .42, .34]], tr_11: ['bloom', 1.4, [.66, .80, .84]], tr_10: ['reishi', 1.8, [.95, .72, .30]], tr_12: ['leafy', 1.6, [.80, .30, .14]] };
const hue = c => { if (!c) return 4; let b = 4, bd = 9; [[.68, .74, .82], [1, .48, .24], [.38, .9, .62], [.58, .88, 1], [.78, .56, 1]].forEach((q, i) => { const d = hyp(q[0] - c[0], q[1] - c[1], q[2] - c[2]); if (d < bd) { bd = d; b = i; } }); return b; };
const frac = x => x - Math.floor(x), nameSort = n => /銅/.test(n) ? 1 : /鐵|兵器|鋼|廢/.test(n) ? 0 : /玉|翡/.test(n) ? 2 : /冰|寒|月光|鏡/.test(n) ? 3 : 4;
function setup(e) {
  const m = AL[e.T.model] || e.T.model, s = frac(Math.sin(e.x * 12.99 + e.z * 78.23) * 43758.5), r = e._nd = { k: 0, seed: s, sort: -1, tint: [1, 1, 1], g: e.hide ? 0 : 1, gx: 0, gz: 0, x: 1e9, z: 0, water: 0, crop: null, open: 0, t: XX.time };
  if (m === 'ore') { r.sort = e.ore != null ? ORE[e.ore] : e.nm ? nameSort(e.nm) : hue(e.cmf && e.cmf.vfxCol); r.k = ID[r.sort < 2.5 ? 'oreV' : 'oreC']; } else if (m === 'gherb') { const n = e.nm || ''; r.k = ID['herb' + (/菊/.test(n) ? 1 : /花|桂|杜鵑|絮/.test(n) ? 0 : n ? 2 : mn(2, (s * 3) | 0))]; } else if (m === 'cropPlot') r.k = ID.bed; else r.k = ID[m];
  const c = e.cmf && e.cmf.vfxCol; r.tint = c ? c.slice(0, 3) : m === 'lingzhi' ? [.85, .34, .24] : m === 'berry' ? [1, .38, .3] : m === 'koi' ? [1, .44, .22] : m === 'ore' ? [[.8, .85, .9], [1, .7, .5], [.6, .9, .7], [.75, .92, 1], [.78, .56, 1]][r.sort] : [.95, .97, 1];
  if (m === 'berry') r.tint = [r.tint[0] * .52, r.tint[1] * .26, r.tint[2] * .22]; else if (m === 'lotus') r.tint = [.82 + .12 * r.tint[0], .84 + .12 * r.tint[1], .84 + .12 * r.tint[2]];
  else if (r.k === ID.herb1) r.tint = /白/.test(e.nm || '') ? [.88, .87, .84] : [.80, .62, .11]; else if (m === 'bush' || m === 'bloom') r.tint = e.col || [.62, .60, .55];
  return r;
}
const AL = { bamboo: 'bush' };                                  // the saplings of 倒木坪 asked for a model that never existed
const MODEL = { bamboo: 1, ore: 1, gwood: 1, gbamboo: 1, gherb: 1, lingzhi: 1, lotus: 1, spiritherb: 1, berry: 1, koi: 1, cropPlot: 1, chest: 1, note: 1, flag: 1, bloom: 1, bush: 1, leafy: 1 };
N.has = m => N.on && !!MODEL[m];
const L = []; let nL = 0, frame = 0;                              // this frame's figures: {k, l, d, x, y, z, r, a:[floats of all its instances], n}
const put = (k, l, d, x, y, z, r) => { const e = L[nL] || (L[nL] = { a: new Float32Array(FL * 15), n: 0 }); nL++; e.k = k; e.l = l; e.d = d; e.x = x; e.y = y; e.z = z; e.r = r; e.n = 0; return e; };
const ins = (e, x, y, z, yaw, s, sd, g, w, t, gl_, gx, gz, sort, fl) => { const a = e.a, o = e.n++ * FL; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = yaw; a[o + 4] = s; a[o + 5] = sd; a[o + 6] = g; a[o + 7] = w; a[o + 8] = t[0]; a[o + 9] = t[1]; a[o + 10] = t[2]; a[o + 11] = gl_; a[o + 12] = gx; a[o + 13] = gz; a[o + 14] = sort; a[o + 15] = fl; };
// a chest that has been searched stays a while with its lid up
N.keep = f => { if (f.T.model !== 'chest') return false; f.open = 1; setTimeout(() => { f.dead = f.hide = true; const i = XX.enemySys.figures.indexOf(f); if (i >= 0) XX.enemySys.figures.splice(i, 1); }, 25000); return true; };
// quest things that so far had only a prompt: figure ↔ interactable (62-realm.js, 88-ch1-story.js); hidden with it
const QO = { ch1_note: ['note', 1.15], ch1_flag: ['flag', 1.1], rl_jy_flower: ['bloom', 1, [.93, .92, .90]], rl_jy_lotus: ['bloom', 1, [.62, .78, .82]], rl_jy_fruit: ['bush', 1.25, [.60, .07, .05]], rl_jy_jade: ['bush', 1.15, [.80, .84, .74]] }, QF = [];
const floorY = (x, z) => { const h = hAt(x, z), g = XX.groundY ? XX.groundY(x, z, h + 2.5) : h; return isFinite(g) ? g : h; };
let qn = -1; function questObjects() {
  const F = XX.playerFx, A = F && F.interactables; if (!A) return; if (A.length !== qn) { qn = A.length; for (const it of A) { const q = QO[it.id]; if (!q || QF.some(f => f.it === it)) continue; const f = XX.enemySys.figure({ T: { model: q[0], hover: 0, far: 60 }, x: it.x, y: floorY(it.x, it.z), z: it.z, yaw: it.x % 6, r: .3, h: .5, sc: q[1], col: q[2] }); f.it = it; f.hide = !!it.off; QF.push(f); XX.enemySys.figures.push(f); } }
  for (const f of QF) f.hide = !!f.it.off;
}
// no grass through the beds, and none that hides ore and herbs: their 1 m cells are marked "never" in the engine's cut map, which both worlds share (same convention as 32-undergrowth.js)
const CM = { w: null, n: 0, marks: [] };
function clearBeds() {
  if (typeof cutData === 'undefined' || !cutData || !WO.ready) return; const F = XX.enemySys.figures; if (CM.w === WO.low && CM.n === F.length) return; CM.n = F.length; let hit = false;
  if (CM.w !== WO.low) { for (const m of CM.marks) if (cutData[m[0]] === 1e9) { cutData[m[0]] = m[1]; hit = true; } CM.marks = []; CM.w = WO.low; }
  const ox = WO.low ? WO.x : 0, oz = WO.low ? WO.z : 0; for (const f of F) { const m = f.T.model; if (!MODEL[m] || m === 'koi' || m === 'lotus' || f.sagaFig || f.y < WO.cy !== WO.low) continue; const rr = m === 'cropPlot' ? 1.5 : m === 'ore' ? .95 : .7; const a = Math.floor(f.x - ox + HALF), b = Math.floor(f.z - oz + HALF); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = a + i, Z = b + j, k = Z * 1024 + X; if (X < 0 || Z < 0 || X > 1023 || Z > 1023 || Math.abs(X - HALF + .5 + ox - f.x) > rr || Math.abs(Z - HALF + .5 + oz - f.z) > rr || cutData[k] === 1e9) continue; CM.marks.push([k, cutData[k]]); cutData[k] = 1e9; hit = true; } }
  if (hit) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, cutTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 1024, gl.RED, gl.FLOAT, cutData); gl.activeTexture(gl.TEXTURE0); }
}
N.begin = () => { if (!(frame & 15)) { questObjects(); clearBeds(); }  nL = 0; frame++; };
// called by buildInstances (70) for every external figure; true = drawn here (also when out of range). e.vis tells 70 whether to lay a contact shadow
N.take = (e, cx, cz) => {
  if (!N.on || !MODEL[e.T.model]) return false; e.vis = false; const far = e.T.far || 60, d = hyp(e.x - cx, e.z - cz); if (d > far || e.dead) return true;
  const r = e._nd || setup(e), k = r.k, nm = NM[k], dt = cl01(XX.time - r.t); r.t = XX.time; if (e.hide && !GONE[nm]) { r.g = 0; return true; }
  r.g = e.hide ? mx(0, r.g - dt * 3.2) : mn(1, r.g + dt * (nm === 'koi' ? 9 : .7)); const sc = (e.sc || 1) * (r.sort >= 0 ? 1.3 : nm[0] === 'h' || nm === 'spiritherb' ? 1.25 : 1), R = (RAD[nm] || .7) * sc;
  if (r.x !== e.x || r.z !== e.z) { r.x = e.x; r.z = e.z; const q = .4, on = Math.abs(hAt(e.x, e.z) - e.y) < .3 && nm !== 'koi'; r.gx = on ? cl(( hAt(e.x + q, e.z) - hAt(e.x - q, e.z)) / (2 * q), -.7, .7) : 0; r.gz = on ? cl((hAt(e.x, e.z + q) - hAt(e.x, e.z - q)) / (2 * q), -.7, .7) : 0; r.water = !WO.low && hAt(e.x, e.z) < -.03 ? 1 : 0; r.gy = hAt(e.x, e.z); }
  let y = e.y; if (nm === 'koi') { y = r.gy < -.25 ? mx(r.gy + .12, -.13 - .05 * Math.sin(XX.time * .7 + r.seed * 9)) : e.y; }
  if (!(XX.shadowSees || XX.sphereVisible)(e.x, y + R * .5, e.z, R)) return true;
  const l = d < (N.cfg.near[qName] || 14) * mx(1, sc) ? 0 : 1, fade = 1 - cl01((d - far * .88) / (far * .12)), ea = r.g * r.g * (3 - 2 * r.g), gi = e.hide || nm === 'koi' ? 0 : N.cfg.glint * (nm === 'bed' ? 0 : 1), s = sc * (fade < 1 ? mx(.02, fade) : 1);
  if (nm === 'chest') r.open += ((e.open ? 1 : 0) - r.open) * mn(1, dt * 4);
  const q = put(k, l, d, e.x, y + R * .5, e.z, R);
  ins(q, e.x, y - (r.sort >= 0 ? .04 : 0), e.z, e.yaw, s, r.seed, nm === 'bed' ? (e.unlocked ? 1 : 0) : nm === 'chest' || nm === 'flag' || nm === 'note' || nm === 'bush' || nm === 'bloom' ? 1 : ea, nm === 'chest' ? r.open * 1.85 : 0, nm === 'bed' ? wash(e.elCol) : r.tint, gi, r.gx, r.gz, nm === 'chest' ? -2 : r.sort, nm === 'bed' ? (e.watered ? 1 : 0) : nm === 'lotus' ? 1 - r.water : 0);
  if (nm === 'bed' && e.stage > 0 && d < far) {                   // fifteen plants, five to a ridge like the beds at home; stage 1 sprouts, 2 half grown, 3 ripe
    const st = e.stage, C = CROP[e.crop] || CROP.mint, kk = ID[st < 2 ? 'sprout' : C[0]], p = put(kk, l, d, e.x, y + .4, e.z, 1.5 * sc), t = C[2] || [1, 1, 1], fr = st < 2 ? 1.1 : st < 3 ? .72 : 1.06; if (l && d > 45) return e.vis = true;
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const h = frac(Math.sin(i * 7.1 + j * 3.3 + e.x) * 437.5); ins(p, e.x + (i * .37 + (h - .5) * .08) * sc, y + .115 * sc, e.z + j * .5 * sc, h * 6.28, s * fr * (st < 2 ? 1.15 : C[1]) * (.88 + .24 * h), h, st >= 3 ? 1 : C[0] === 'herb2' || C[0] === 'spiritherb' ? .8 : 0, 0, t, st >= 3 && !i && !j ? N.cfg.glint : 0, 0, 0, -1, 0); }
  }
  return e.vis = true;
};
const cl = (x, a, b) => x < a ? a : x > b ? b : x, cl01 = x => cl(x, 0, 1), WC = [0, 0, 0], wash = c => { c = c || [.8, .7, .5]; for (let i = 0; i < 3; i++) WC[i] = .12 + .55 * c[i]; return WC; };
// ---------------------------------------------------------------- passes
const CNT = new Int32Array(64), OFF = new Int32Array(64);
function pass(see, farOnly) {                                     // sorts the visible figures by kind and level into the instance buffer
  CNT.fill(0); let n = 0; for (let i = 0; i < nL; i++) { const e = L[i]; e.on = see(e) && n + e.n <= CAP; if (e.on) { e.b = e.k * 2 + (farOnly ? 1 : e.l); CNT[e.b] += e.n; n += e.n; } } if (!n) return 0;
  let o = 0; for (let b = 0; b < 64; b++) { OFF[b] = o; o += CNT[b]; } const pos = PS; pos.set(OFF); for (let b = 0; b < NM.length * 2; b++) if (CNT[b]) mesh(b >> 1, b & 1); for (let i = 0; i < nL; i++) { const e = L[i]; if (!e.on) continue; const a = pos[e.b] * FL, m = e.n * FL; for (let q = 0; q < m; q++) OUT[a + q] = e.a[q]; pos[e.b] += e.n; }
  gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, CAP * FL * 4, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, OUT, 0, n * FL); return n;
}
const PS = new Int32Array(64);
function drawAll() { let dr = 0, tr = 0; for (let b = 0; b < NM.length * 2; b++) { if (!CNT[b]) continue; const m = MESH[b >> 1][b & 1]; gl.bindVertexArray(m.v); gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, FL * 4, OFF[b] * FL * 4 + i * 16); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.t, 0, CNT[b]); dr++; tr += m.n / 3 * CNT[b]; } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); if (typeof stats === 'object' && stats) stats.draws += dr; N.stats.tr = tr; return dr; }
const seeMain = e => XX.sphereVisible(e.x, e.y, e.z, e.r);
function draw(refl) {
  if (refl || !N.on || !nL) { if (!refl) N.stats.draws = N.stats.inst = 0; return; } const n = pass(seeMain); N.stats.inst = n; N.stats.draws = 0; if (!n) return; pM = pM || program(VS, FS, 'xxNodes'); gl.useProgram(pM); setCommon(pM); gl.uniform1f(pM.u('uNdSh'), 0); gl.disable(gl.CULL_FACE); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); N.stats.draws = drawAll(); N.stats.tris = N.stats.tr; gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
}
draw.label = 'nodes:draw';
function shadow(c) {
  if (c.i > 1 || c.low || !N.on || !nL) return; const far = c.i ? N.cfg.shadow : 24; N.stats.shDraws = 0; const n = pass(e => e.d < far && e.k !== ID.koi && c.vis(e.x, e.y, e.z, e.r), c.i > 0); if (!n) return; pS = pS || XX.depthProg(VS, 'nodesSh'); gl.useProgram(pS); setCommon(pS); gl.uniform1f(pS.u('uNdSh'), 1); gl.disable(gl.CULL_FACE); N.stats.shDraws = drawAll();
}
shadow.label = 'nodes:shadow';
XX.reg('draw', draw, 'nodesDraw'); if (XX.drawShadow) XX.reg('drawShadow', shadow, 'nodesShadow');
(XX.warm = XX.warm || []).push(() => [[VS, FS]]);   // [boot]
XX.onReady(function nodesInit() {
  try { pM = program(VS, FS, 'xxNodes'); if (XX.depthProg) pS = XX.depthProg(VS, 'nodesSh'); } catch (e) { N.on = false; XX.logErr('nodes.init', e); return; }
  let i = 0; const q = []; for (const l of [1, 0]) NM.forEach((_, k) => q.push([k, l])); const go = () => { if (i >= q.length) return; const [k, l] = q[i++]; try { gl.bindVertexArray(null); mesh(k, l); } catch (e) { XX.logErr('nodes.mesh', e); } setTimeout(go, 40); }; setTimeout(go, 60);
}, 'nodesInit');
