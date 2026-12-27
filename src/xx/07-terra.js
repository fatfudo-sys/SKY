// 07-terra.js — ground, cliff and rock shading for med and better (GLSL only; runs before the engine, defines window.XT_SRC).
// One look for both worlds: terrain (XT terrain FS), the cliff skin meshes (31-cliff.js), boulders and loose stones (32-stones.js).
// Everything is lit by xmLight and textured from the material library. low keeps the engine's old shaders. docs/modules/terra.md
if (!window.XM_GLSL || !window.XX || window.XX.game === false) return;

// dressed paving: x, z, paved radius, pattern (1 rings round the centre, 2 courses along x). Same pads / radii as PAVE in 30-world.js.
const DRESSED = [[0, 0, 31, 1], [150, 182, 24, 1], [112, 14, 11, 1], [-70, 87, 9, 1], [-224, -24, 8, 1], [0, -56, 10, 2]];

const LIB = `${window.XM_GLSL}
// ---------------------------------------------------------------- rock
// a steep triangle whose corners carry flat normals (foot and rim of a wall) is rock, never stretched turf
vec3 xtGeo(vec3 p,vec3 N){vec3 g=cross(dFdx(p),dFdy(p));g/=max(length(g),1e-9);g*=dot(g,uCam-p)<0.?-1.:1.;return normalize(mix(N,g,(1.-smoothstep(.40,.66,g.y))*smoothstep(.05,.30,N.y-g.y)));}
vec3 xtLum3(vec3 c){return vec3(dot(c,vec3(.3,.5,.2)));}
// two side projections (sharp blend) of a noise that is stretched along the fall line
float xtWall(vec3 p,vec2 w,float fx,float fy,float s){return vnoise(vec2(p.z*fx+s,p.y*fy))*w.x+vnoise(vec2(p.x*fx+s+7.7,p.y*fy))*w.y;}
// k: x cavity 0..1, y soil on ledges 0..1, z tone of the bed 0..1, w open face 0..1 (from the skin mesh; terrain passes estimates); w above 1 = freshly quarried, no moss
XMat xtRock(vec3 p,vec3 N,float d,vec4 k,float hue,vec3 turf){
 vec2 w=N.xz*N.xz;w*=w;w+=1e-4;w/=w.x+w.y;float steep=1.-smoothstep(.45,.8,N.y);
 float big=vnoise(vec2(dot(p.xz,vec2(.8,.6))*.041+hue*7.,p.y*.052))*.6+vnoise(vec2(dot(p.xz,vec2(-.6,.8))*.11,p.y*.13)+3.7)*.4;
 // base colour of weathered limestone: cool grey faces, paler where rain keeps the stone clean, warm where iron bleeds out of the joints
 vec3 base=mix(vec3(.435,.448,.452),vec3(.62,.605,.565),smoothstep(.25,.75,big*.75+k.z*.35));
 float iron=smoothstep(.56,.80,vnoise(vec2(p.x+p.z,p.y*1.4)*.085+hue*3.+11.)*.62+vnoise(vec2(p.x-p.z,p.y)*.33+5.)*.25+k.x*.28)*steep;
 base=mix(base,vec3(.585,.505,.40),iron*.42);
 XMat r=xmTri(ROCK_KARST,p,N,0.,d);float ct=mix(1.,.58,smoothstep(12.,90.,d));   // cracks and pits lose contrast with distance: large forms carry the far view
 r.ao=mix(1.,r.ao,.78);r.alb=base*pow(clamp(mix(xtLum3(r.alb),r.alb,.65)/vec3(.447),.45,1.75),vec3(ct));
 float bed=smoothstep(.62,.98,k.z+(vnoise(p.xz*.06+p.y*.05)-.5)*.7)*steep*.62*(.30+.70*smoothstep(.36,.60,big));   // thin beds come and go along the wall
 if(bed>.02){XMat t=xmTri(ROCK_STRATA,p,N,0.,d);t.alb=base*vec3(1.02,.99,.95)*pow(clamp(mix(xtLum3(t.alb),t.alb,.3)/vec3(.42),.3,1.8),vec3(ct*.8));r=xmMix(r,t,bed,1.);}
 // dark lichen curtains and pale lime runs below the ledges, both along the fall line
 float px=length(fwidth(p.xz))+.0001,f1=1.-smoothstep(.25,.9,px*2.2),st=xtWall(p,w,.52,.022,1.3)*.60+mix(.5,xtWall(p,w,2.1,.05,5.1),f1)*.40,clus=smoothstep(.42,.70,xtWall(p,w,.075,.019,8.)*.7+k.x*.3);
 float fine=mix(.5,xtWall(p,w,7.3,.16,2.9),1.-smoothstep(.25,.9,px*7.));   // hair-thin runs, so a curtain has a torn edge
 float ink=smoothstep(.53,.68,st+(k.x-.3)*.12+(fine-.5)*.52+(.5-r.h)*.34)*steep*clus;
 r.alb=mix(r.alb,r.alb*vec3(.62,.63,.61)+vec3(.02,.022,.018),ink*(LOWW?.34:.50));r.rough=mix(r.rough,.80,ink*.5);
 if(!LOWW){float fw=1.-min(smoothstep(6.,17.,length(p.xz-vec2(-173.4,8.))),smoothstep(2.5,8.5,length(p.xz-vec2(-139.,142.))));if(fw>0.){fw*=smoothstep(.15,.65,fw+(st-.5)*1.1+(fine-.5)*.35);r.alb*=mix(1.,.50,fw);r.rough=mix(r.rough,.30,fw);}}   // [water] spray keeps the rock beside the two great falls wet and dark
 float lime=smoothstep(.58,.72,1.-st)*steep*min(k.w,1.);r.alb=mix(r.alb,r.alb*1.18+vec3(.045,.043,.036),lime*.5);
 // far walls and needles: fissures between columns, tiers with green on them, blocks of tone. The mesh is too coarse out there to carry them
 if(d>55.&&steep>.2){float fm=smoothstep(55.,150.,d)*steep;vec3 tg=normalize(vec3(-N.z,1e-4,N.x));float a=xtWall(p,w,.17,.013,21.),b=xtWall(p+tg*1.4,w,.17,.013,21.),ff=1.-smoothstep(.18,.55,px),fs=(1.-smoothstep(.015,.075,abs(a-.47)))*ff;
  float by=p.y*.09+vnoise(p.xz*.021)*1.5+vnoise(p.xz*.17)*.22,bl=fract(by),bi=floor(by),le=smoothstep(.0,.05,bl)*(1.-smoothstep(.09,.30,bl))*step(.40,hash12(vec2(bi,3.7)))*smoothstep(.52,.72,vnoise(p.xz*.13+bi*5.)*.7+vnoise(p.xz*.6+bi)*.3);
  r.n=normalize(r.n+(tg*(a-b)*1.7*ff+vec3(0.,le*.5,0.))*fm);r.alb*=1.-fm*(.30*fs+.14*le);r.ao*=1.-.30*fs*fm;
  r.alb*=mix(1.,.66+.46*vnoise(vec2(dot(p.xz,vec2(.8,.6))*.07+hue*3.,p.y*.037)),fm);r.alb=mix(r.alb,turf*vec3(.70,.74,.68)*(.7+.5*fine),le*fm*.60);}
 // living green: moss film in damp hollows, cushions on what faces up, soil and turf on the ledges
 float mn=vnoise(p.xz*.37+p.y*.21+4.)*.6+vnoise(p.xz*1.7-p.y*.9)*.4;
 float zf=xwFoot(p.xz);r.alb*=mix(vec3(1.),mix(vec3(.55,.51,.60),vec3(.73,.685,.755),big),zf);float mz=xwMoz(p.xz);r.alb=mix(r.alb,xtLum3(r.alb)*mix(vec3(.265,.255,.30),vec3(.395,.38,.435),big),mz);
 float film=(1.-.55*zf)*(1.-.92*mz)*smoothstep(.50,.78,mn*.55+k.x*.45+max(N.y,0.)*.42+(big-.5)*.3)*(1.-ink*.6);
 vec3 gr=mix(vec3(.21,.255,.12),vec3(.33,.36,.17),mn);gr=mix(mix(r.alb*vec3(.72,.76,.62),gr,.35),gr,smoothstep(.05,.45,N.y));r.alb=mix(r.alb,gr*(.60+.95*r.h)*mix(1.,.86,k.x),film*(LOWW?.42:.58)*smoothstep(-.2,.3,N.y+.25));
 float top=smoothstep(.44,.78,N.y-.13*k.w+(mn-.5)*.5+k.y*.25+(r.h-.5)*.22);top*=(1.-.45*zf)*(1.-.80*mz);
 if(top>.02){vec3 T=vec3(1.,0.,0.),B=vec3(0.,0.,1.);bool sod=k.y+(mn-.5)*.6>.45;int L=sod?GRASS_GROUND:ROCK_MOSS;
  XMat m=xmUV(L,p.xz/XM_SD[L].x,N,T,B,d);m.alb=sod?xmTint(m,L,turf*.92):mix(xtLum3(m.alb),m.alb,.68)*vec3(.90,.91,.80);r=xmMix(r,m,top,5.);}
 r.ao*=1.-.55*k.x*k.x-.12*k.x;r.alb*=1.-.22*k.x;
 return r;}
`;

// ==================================================================== terrain
const TER_VS = `layout(location=0) in vec3 aG;uniform vec4 uXT;out vec3 vPos;   // uXT: grid centre xz, mode (0 mirror grid, 1 world mesh, 2 camera grid in metres), inset of steep walls under the skin (m)
void main(){vec3 q=aG;if(uXT.z<.5){vec2 g=sign(aG.xy)*pow(abs(aG.xy),vec2(1.7))*700.;vec2 p=uXT.xy+g;q=vec3(p.x,hgt(p),p.y);}else if(uXT.z>1.5){vec2 p=uXT.xy+aG.xy;q=vec3(p.x,hgt(p),p.y);}
 if(uXT.w>0.){vec2 g=vec2(hgt(q.xz+vec2(.4,0.))-hgt(q.xz-vec2(.4,0.)),hgt(q.xz+vec2(0.,.4))-hgt(q.xz-vec2(0.,.4)))/.8;float l=length(g);
  if(l>1.7)q.y=min(q.y,hgt(q.xz-g/l*uXT.w*smoothstep(1.7,2.7,l)));}   // the wall steps back behind its skin; flat ground at foot and rim stays put
 vPos=q;gl_Position=uVP*vec4(q,1.);}`;

const TER_FS = (refl) => `${LIB}
uniform sampler2D uPaint;in vec3 vPos;out vec4 o;uniform float uDens;
// height and gradient from a quadratic B-spline over the 2 m grid: no facets in the light
vec3 xtH(vec2 p){vec2 t=clamp((p-uWO.xz+HALF)/CELL,vec2(1.),vec2(float(NN)-2.001));vec2 i=floor(t+.5),f=t-i;ivec2 b=ivec2(i);
 vec3 wx=vec3(.5*sq(.5-f.x),.75-f.x*f.x,.5*sq(.5+f.x)),wy=vec3(.5*sq(.5-f.y),.75-f.y*f.y,.5*sq(.5+f.y)),dx=vec3(f.x-.5,-2.*f.x,.5+f.x),dy=vec3(f.y-.5,-2.*f.y,.5+f.y);vec3 r=vec3(0.);
 for(int j=0;j<3;j++){vec3 v=vec3(texelFetch(uH,b+ivec2(-1,j-1),0).r,texelFetch(uH,b+ivec2(0,j-1),0).r,texelFetch(uH,b+ivec2(1,j-1),0).r);float a=dot(v,wx);r+=vec3(a*wy[j],dot(v,dx)*wy[j],a*dy[j]);}
 return vec3(r.x,r.yz/CELL);}
vec3 xtRoad(vec2 p){vec2 t=clamp(p-uWO.xz+HALF,vec2(1.),vec2(${1024 - 2}.0));vec2 i=floor(t+.5),f=t-i;ivec2 b=ivec2(i);      // the same for the 1 m road distance field: value, gradient
 vec3 wx=vec3(.5*sq(.5-f.x),.75-f.x*f.x,.5*sq(.5+f.x)),wy=vec3(.5*sq(.5-f.y),.75-f.y*f.y,.5*sq(.5+f.y)),dx=vec3(f.x-.5,-2.*f.x,.5+f.x),dy=vec3(f.y-.5,-2.*f.y,.5+f.y);vec3 r=vec3(0.);
 for(int j=0;j<3;j++){vec3 v=vec3(texelFetch(uRoad,b+ivec2(-1,j-1),0).r,texelFetch(uRoad,b+ivec2(0,j-1),0).r,texelFetch(uRoad,b+ivec2(1,j-1),0).r);float a=dot(v,wx);r+=vec3(a*wy[j],dot(v,dx)*wy[j],a*dy[j]);}
 return r;}
vec3 Tx,Bz;float dC;
XMat gnd(int L,vec2 p,vec2 g1,vec2 g2,vec3 N){float s=1./XM_SD[L].x;return xmUVg(L,p*s,g1*s,g2*s,N,Tx,Bz,dC);}
// one paving stone. m: metres, k: distance to its edge, sd: unit direction towards that edge, id: random numbers of the stone, jw: joint width, wear 0..1, pl: planted joint 0..1
XMat stone(int L,vec2 m,vec2 g1,vec2 g2,float k,vec2 sd,vec3 id,float jw,float wear,float pl,vec3 base,vec3 N,vec3 gm){
 float S=1./XM_SD[L].x,px=max(length(g1),length(g2));XMat r;
 float wob=dC<24.?((vnoise(m*7.+id.xy*37.)-.5)*.026+(vnoise(m*27.)-.5)*.010)*(1.-smoothstep(12.,24.,dC)):0.;
 if(uXmQ<.5)r=xmFlat(L,N,m);else{vec4 a,n;vec2 vt=vec2(0.);float ds=dC*S/XM_FAR;bool nn=ds<60.;
  if(uXmQ>1.5&&ds<7.)vt=vec2(dot(xmEye,Tx),dot(xmEye,Bz))/max(abs(dot(xmEye,N)),.5)*min(XM_SD[L].y,.12)*S*(1.-smoothstep(4.,7.,ds));
  xmOne(L,m*S+id.xy*7.,g1*S,g2*S,floor(id.z*8.),vt,nn,a,n);n.rg*=mix(1.,.62,wear);r=XMat(a.rgb,xmBump(N,Tx*n.x+Bz*n.y),n.b,n.a,a.a);}
 r.alb=xmTint(r,L,base*(.86+.26*id.x)*vec3(1.+.06*(id.y-.35),1.,1.-.09*(id.y-.35)));
 float pn=vnoise(m*3.1+9.)*.6+vnoise(m*8.7)*.4;jw*=1.+pl*pn*1.1;
 float e=k+wob-(r.h-.55)*.012,aa=px*.8+.0004,vis=1.-smoothstep(jw*1.6,jw*7.,px);
 float j=1.-smoothstep(jw*.5-aa,jw*.5+aa,e),bv=(1.-smoothstep(jw*.5,jw*.5+.034+aa,e))*(1.-j);
 r.n=xmBump(r.n,(Tx*sd.x+Bz*sd.y)*bv*.85*vis+(Tx*(id.y-.5)+Bz*(id.z-.5))*.045*vis);
 r.alb*=1.+wear*.10-.10*(1.-wear)*pn;r.rough=mix(r.rough,r.rough*.80,wear*.8);r.alb*=1.+.10*bv*vis;
 vec3 fill=mix(vec3(.30,.265,.215)*(.7+.6*pn),mix(gm*vec3(.52,.46,.46),gm*vec3(.80,.76,.72),smoothstep(.3,.8,pn))*(dC<14.?.42+1.16*vnoise(m*57.)*(.55+.9*vnoise(m*19.+4.)):1.),pl*(dC<30.?smoothstep(.18,.46,vnoise(m*6.3+2.)):1.));
 float J=mix(min(jw*2.2,.12),j,vis);r.alb=mix(r.alb,fill,J*.94);r.ao*=1.-.50*j*vis*(1.-pl*.55)-.14*bv*vis;r.rough=mix(r.rough,.96,J);r.n=normalize(mix(r.n,xmBump(N,vec3(pn-.5,0.,.5-pn)*pl),j*vis));r.h=mix(.62+.3*r.h,.12+.35*pl*pn,j);
 return r;}
void main(){${refl ? 'if(vPos.y<uClipY)discard;' : ''}vec3 P=vPos;vec2 p=P.xz;float wy=P.y-uWO.y;dC=distance(P,uCam);vec3 V=normalize(uCam-P);
 vec2 g1=dFdx(p),g2=dFdy(p);float px=max(length(g1),length(g2));
 vec3 hh=xtH(p);float tR=LOWW?0.:xwTownR(p);hh.yz*=1.-tR*(1.-smoothstep(.06,.3,abs(P.y-1.6)));   // flat streets read flat (the 2 m grid smears the canal carve)
 vec3 N=normalize(vec3(-hh.y,1.,-hh.z));Tx=normalize(vec3(1.,hh.y,0.));Bz=normalize(vec3(0.,hh.z,1.));xmEye=uXmQ>1.5?V:vec3(0.);
 N=xtGeo(P,N);
 vec4 M=mask(p);float slope=1.-N.y,n1=vnoise(p*.43+3.),n2=vnoise(mat2(1.52,-1.14,1.14,1.52)*p+11.),n3=vnoise(p*.071+5.),n4=dC<60.?vnoise(p*7.3):.5;
 vec3 gm=grassBase(p,.5,M.b);
 // ---- what lies here: rock breaks through where the slope is steep, first as scattered outcrops
 float out1=smoothstep(.60,.74,n3*.55+n1*.33+n2*.12)*smoothstep(.10,.24,slope)*.75;
 n2=mix(n2,.5,.65*smoothstep(60.,190.,dC));
 vec4 pt=vec4(0.);float spF=0.,scr=0.;if(LOWW){pt=texture(uPaint,(p+vec2(n1-.5,n3-.5)*vec2(3.4,5.)-uWO.xz+HALF)/(2.*HALF));pt.rgb/=max(pt.a,.004);   // painted ground of 青州: nearly grey = quarry waste, dark green = scrub and litter around the groves
  spF=smoothstep(.18,.74,pt.a+(n1-.5)*.24)*(1.-smoothstep(.10,.14,max(pt.r,max(pt.g,pt.b))-min(pt.r,min(pt.g,pt.b))));scr=pt.a*step(pt.r,pt.g*.96)*step(pt.g,.40);}
 float rockW=smoothstep(.27,.43,slope+(n1-.5)*.12+(n2-.5)*.06+(n3-.5)*.08-.09*spF-.16*scr);rockW=max(rockW,out1*(1.-spF)*(1.-.7*scr));
 rockW*=1.-tR*(1.-smoothstep(2.6,3.4,P.y));
 vec3 rf=xtRoad(p);float sd=rf.x;float frag=(n2-.5)*.42+(n4-.5)*.22+(n1-.5)*.40;
 float trK=0.,road=0.,worn=0.;if(sd<RHW+3.){trK=clamp((roadFG(p).y-1.)*1000.,0.,1.);road=1.-smoothstep(RHW-.10,RHW+.10,sd+frag*mix(.30,1.,trK));worn=(1.-smoothstep(RHW,RHW+2.2,sd+frag*1.6))*(1.-road);}
 road*=1.-smoothstep(.30,.46,slope);worn*=1.-smoothstep(.34,.50,slope);   // paving ends where the ground stands up: behind it is rock
 float gw=clamp(M.r*uDens*1.15,0.,1.),shade=smoothstep(.10,.55,M.a+(n1-.5)*.35);
 float under=(1.-smoothstep(uGrassFar*.35,uGrassFar*1.05,dC))*gw;            // blades stand here: we look at the ground between them
 // the lip of a terrace or cliff: turf tears off in lobes, soil and stone show, what stays is dry
 // and below a wall lies what fell from it: chips, damp soil, less light
 float lip=0.,foot=0.;if(road<.985&&dC<(slope<.45?300.:40.)){vec2 q=vec2(1.,0.)*(1.15+.9*n1);float a=hgt(p+q),b=hgt(p-q),c=hgt(p+q.yx),e=hgt(p-q.yx),k=length(hh.yz)*q.x*.9;lip=smoothstep(.75,2.4,hh.x-min(min(a,b),min(c,e))-k)*smoothstep(.0,.04,gw)*step(slope,.45);foot=smoothstep(1.,3.6,max(max(a,b),max(c,e))-hh.x-k)*(1.-tR);}
 rockW=max(rockW,smoothstep(.50,.64,n1*.45+n2*.35+n4*.10+lip*.16)*lip);
 XMat m;bool G=rockW<.985&&road<.985;
 if(G){
  float n5=vnoise(p*.93+17.),fr=1.-.50*smoothstep(30.,140.,dC),turf=smoothstep(-.02,.56,gw*1.1+(n1-.5)*.26+((n5-.5)*.34+(n2-.5)*.40+(n4-.5)*.16)*fr-worn*(.50+.5*n1)-slope*.30-lip*(.30+1.1*n5)-foot*(.25+.8*n5)-.24*smoothstep(.52,.72,n3*.6+n1*.4));turf*=mix(.35,1.,smoothstep(.0,.06,gw));
  float cov=smoothstep(.22,.80,pt.a+((n1-.5)*.45+(n5-.5)*.35+(n2-.5)*.25)*smoothstep(.0,.2,pt.a));turf*=1.-cov*.60;
  float mxd=1.-abs(2.*spF-1.);bool spoil=spF+((n4-.5)*.5+(n5-.5)*.8+(n2-.5)*.5)*mxd>.5;
  int L=spoil?SAND_PEBBLE:shade+(n4-.5)*.3>.5?SOIL_LITTER:max(worn,foot*.9)*(.6+n2)>.52?SAND_PEBBLE:SOIL;
  vec3 sc=mix(vec3(.335,.27,.195),vec3(.455,.375,.27),n3*.6+n1*.4);
  float fu=.5;if(LOWW&&cov>.3&&!spoil&&dC<90.){float fk=(1.-smoothstep(.10,.34,px))*smoothstep(.3,.6,cov);vec2 fq=vec2(uWO.x-p.x,p.y-uWO.z);fu=mix(.5,.5+.5*sin(dot(fq,vec2(.8,.6))*7.4+n1*5.+n2*1.6),fk*smoothstep(.25,.6,n1*.6+n2*.4)*.7);}   // old furrows of the painted fields
  if(turf<.985){float gs=1.,du=0.,gu=0.;if(spoil){   // waste of the quarry: sorted by size down the slope, washed into gullies, dust between
    float z=n3*.42+n1*.33+n5*.25;gs=z>.52?.34:z>.44?.62:1.;du=1.-smoothstep(.0,.045,min(abs(z-.52),abs(z-.44)));vec2 q=vec2(p.x*.40+(n1-.5)*1.5,p.y*.05);gu=vnoise(q);float dg=vnoise(q+vec2(.10,0.))-gu;gu=smoothstep(.56,.80,gu);du=clamp(du*.8+(1.-smoothstep(.35,.55,n5*.6+n2*.4))*.55,0.,1.)*(1.-gu*.8);
    m=gnd(L,p*gs,g1*gs,g2*gs,N);m.n=xmBump(m.n,Tx*dg*-2.6);m.alb=mix(xtLum3(m.alb),m.alb,.45)*mix(vec3(.80,.82,.83),vec3(.64,.625,.60),gu)*(.82+.36*n3)*(gs>.9?1.10:gs>.5?.97:.82);m.alb=mix(m.alb,vec3(.545,.52,.475)*(.80+.30*n4),du*(1.-.55*smoothstep(.45,.8,m.h)));m.ao*=1.-.30*gu;}
   else m=gnd(L,p,g1,g2,N);
   if(L==SOIL)m.alb=xmTint(m,L,cov>.01?mix(sc,mix(xtLum3(pt.rgb),pt.rgb,.62)*(.66+.24*n1)*(.90+.20*fu),cov):sc);else if(L==SAND_PEBBLE)m.alb*=spoil?vec3(1.):LOWW?vec3(.64,.60,.53):vec3(.72,.68,.60);else m.alb*=mix(vec3(.80,.74,.62),vec3(1.),n1);
   if(LOWW)m.alb=mix(m.alb,vec3(.47,.425,.36)*(.55+.8*m.h),mxd*.55);
   m.ao*=.80+.40*fu;m.alb=mix(m.alb,mix(vec3(.45,.415,.275),gm,.40)*(.50+.75*m.h),clamp(.45+gw*.9-worn*.45-cov-foot*.35,0.,.80)*smoothstep(.20,.58,n2*.45+n5*.3+n4*.25));m.alb*=1.-.26*foot;}
  if(turf>.015){XMat t=gnd(GRASS_GROUND,p,g1,g2,N);
   vec3 tg=gm*mix(vec3(.76,.84,.82),vec3(1.16,1.08,.92),smoothstep(.2,.8,n3*.5+n1*.5))*(.88+.24*n2);
   tg=mix(tg,tg*vec3(1.16,1.05,.84)+vec3(.035,.022,.012),clamp(worn*.8*n5+lip*.6,0.,1.));t.alb=xmTint(t,GRASS_GROUND,tg);                       // trodden and dry turf is paler
   if(dC<26.){float cl=smoothstep(.60,.68,n5*.55+n2*.45)*(1.-smoothstep(16.,26.,dC));if(cl>.01){vec2 cq=p*17.,ci=floor(cq);vec2 cf=cq-ci-.5+(hash22(ci)-.5)*.5;float cr=length(cf),ca=atan(cf.y,cf.x)*1.5+hash12(ci)*6.;   // clover: three leaflets with a pale mark
     float lf=1.-smoothstep(.30,.40,cr*(1.22-.30*abs(cos(ca))));t.alb=mix(t.alb,mix(vec3(.16,.25,.12),vec3(.29,.39,.21),hash12(ci+3.))*(1.+.35*smoothstep(.07,.0,abs(cr-.19))),lf*cl);t.ao*=1.-.25*(1.-lf)*cl;}}
   t.alb*=1.-.30*foot*n5;t.ao*=1.-.30*under;t.alb*=1.-.24*under;if(turf<.985)m=xmMix(m,t,turf,4.);else m=t;}
 }
 // ---- paths, squares, streets
 if(road>.015){XMat r;float a=max(sd,0.),lane=1.-smoothstep(.25,1.35,a);
  if(trK>.5){  // packed earth: two ruts, a crown with grass, stones worked up by the rain, roots under the trees
   float rk=dC<45.?1.-smoothstep(25.,45.,dC):0.,cw=.17,rut=0.,rs=0.;float rc=LOWW?.50:.62,wv=(n1-.5)*.22,q=(a+wv-rc)/cw;rut=exp(-q*q);rs=-2.*q/cw*rut;
   vec3 ec=mix(vec3(.345,.28,.205),vec3(.475,.395,.295),n3*.4+n1*.35+.25*n2);ec=mix(ec,ec*vec3(.72,.70,.68),rut*.75);
   int L=!LOWW&&shade+(n4-.5)*.35>.72&&a>.8?SOIL_LITTER:SOIL;r=gnd(L,p,g1,g2,N);if(L==SOIL)r.alb=xmTint(r,L,ec);
   r.n=xmBump(r.n,(Tx*rf.y+Bz*rf.z)*rs*.055*rk*-1.);r.ao*=1.-.25*rut*rk;r.rough=mix(r.rough,.72,rut*.5*smoothstep(.45,.75,n1));
   float peb=smoothstep(.54,.70,n2*.42+n1*.22+n4*.26+.16*(1.-rut)+(a-.8)*.12);if(peb>.02){XMat s=gnd(SAND_PEBBLE,p,g1,g2,N);s.alb*=vec3(.74,.69,.62);r=xmMix(r,s,peb*.8,5.);}
   if(!LOWW&&shade>.15&&dC<30.){vec2 rq=vec2(p.x*.35+p.y*.9,p.y*.35-p.x*.9)*vec2(.55,2.3)+vec2(0.,n1*1.6);float v0=vnoise(rq)-.5,ro=1.-smoothstep(.0,.085,abs(v0));
    if(ro>.0){float vx=vnoise(rq+vec2(0.,.06))-.5;ro*=smoothstep(.25,.6,vnoise(p*.31+2.))*shade*(1.-smoothstep(18.,30.,dC));vec3 rd=normalize(vec3(-.9,0.,.35));
     r.alb=mix(r.alb,vec3(.30,.235,.17)*(.7+.6*n4),ro*.9);r.n=xmBump(r.n,rd*sign(v0)*sign(vx-v0+1e-5)*abs(v0)*9.*ro);r.h=mix(r.h,1.,ro);r.ao*=1.-.35*(1.-abs(2.*ro-1.));}}
   float ve=(smoothstep(.95,1.85,a+(n2-.5)*1.1+(n1-.5)*.9)*.75+exp(-sq(a/.22))*.30*(1.-shade)*smoothstep(.45,.65,n1))*smoothstep(.02,.30,M.r);if(ve>.03){XMat t=gnd(GRASS_GROUND,p,g1,g2,N);t.alb=xmTint(t,GRASS_GROUND,mix(gm,vec3(.44,.41,.27),.25+.3*n2)*.92);r=xmMix(r,t,ve*.8,5.);}
  }else{
   vec3 gn=mix(vec3(.462,.466,.446),vec3(.572,.556,.512),smoothstep(.3,.7,n3*.6+n1*.4));float pl=smoothstep(.36,.62,vnoise(p*.19+21.)*.6+n1*.3+smoothstep(.5,1.6,a)*.22);
   vec4 dp=vec4(0.);if(!LOWW){${DRESSED.map(D => `if(distance(p,vec2(${D[0]}.,${D[1]}.))<${(D[2] + .2).toFixed(1)})dp=vec4(${D[0]}.,${D[1]}.,${D[2]}.,${D[3]}.);`).join('')}if(abs(p.x)<4.2&&p.y>-47.&&p.y<-23.&&dp.w<.5)dp=vec4(0.,-35.,0.,3.);}
   vec2 row=vec2(0.);vec3 id;float k;vec2 s;float jw=.022;int L=FLAGSTONE;vec2 mm=p;vec2 h1=g1,h2=g2;
   if(dp.w>.5||tR>.5||(LOWW&&trK<.5)){
    vec2 cs=vec2(1.24,.82),c;                                                // course cell size: along, across
    if(dp.w>.5&&dp.w<1.5){vec2 v=p-dp.xy;float R=length(v),i=floor(R/.86),rm=(i+.5)*.86,cnt=max(floor(6.2832*rm/1.16),5.),an=(atan(v.y,v.x)/6.2832+.5)*cnt+hash12(vec2(i,3.));
     c=vec2(floor(an),i);vec2 f=vec2(an-c.x,R/.86-i);vec2 er=v/max(R,1e-3),et=vec2(-er.y,er.x);vec2 e=vec2(min(f.x,1.-f.x)*6.2832*R/cnt,min(f.y,1.-f.y)*.86);k=min(e.x,e.y);s=e.x<e.y?et*sign(f.x-.5):er*sign(f.y-.5);if(i<1.){k=min(k,R-.02);}
     c.x=mod(c.x,cnt);gn*=mod(i,6.)==5.?vec3(.80,.82,.85):vec3(1.);}
    else{vec2 q=p;if(tR>.5)cs=vec2(1.55,.46);if(dp.w>2.5){float cw=abs(p.x);if(cw<.8){cs=vec2(1.6,1.25);q=vec2(p.x+.8,p.y);}else{q=p.yx;cs=vec2(1.3,.64);q.y-=.16;}}else if(LOWW)cs=vec2(1.35,.58);
     float rw=floor(q.y/cs.y);c=vec2(floor(q.x/cs.x+hash12(vec2(rw,7.1))*.9),rw);if(dp.w>2.5&&abs(p.x)<.8)c.x=0.;vec2 f=vec2(dp.w>2.5&&abs(p.x)<.8?q.x/cs.x:q.x/cs.x+hash12(vec2(rw,7.1))*.9-c.x,q.y/cs.y-rw);
     vec2 e=min(f,1.-f)*cs;k=min(e.x,e.y);s=e.x<e.y?vec2(sign(f.x-.5),0.):vec2(0.,sign(f.y-.5));if(dp.w>2.5&&abs(p.x)>=.8)s=s.yx;}
    id=vec3(hash12(c+3.1),hash12(c*1.37+41.7),hash12(c.yx*1.71+9.3));gn*=id.z>.86?vec3(.87,.895,.91):vec3(1.);jw=.018;pl*=dp.w>.5?.85:tR>.5?.9:.5;if(LOWW)gn*=vec3(.94,.92,.88);
   }else{       // irregular flags: distance to the bisector of the two nearest cells
    vec2 q=p*1.28+vec2(vnoise(p*.8),vnoise(p*.8+9.))*.35,fi=floor(q),ff=q-fi,b1=vec2(0.),b2=vec2(0.),ci=vec2(0.);float d1=9.,d2=9.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 c=vec2(float(i),float(j)),v=c+hash22(fi+c)*.70+.15-ff;float l=dot(v,v);if(l<d1){d2=d1;b2=b1;d1=l;b1=v;ci=fi+c;}else if(l<d2){d2=l;b2=v;}}
    vec2 v=b2-b1;float vl=max(length(v),1e-3);k=(d2-d1)*.5/vl/1.28;s=v/vl;id=vec3(hash12(ci+3.3),hash12(ci*1.7+8.1),hash12(ci.yx+27.));jw=.026;pl*=.8;
   }
   r=stone(L,mm,h1,h2,k,s,id,jw,lane*.55+.45*smoothstep(.45,.7,n3+.2*n1),pl,gn,N,gm);
   float dirt=smoothstep(.55,.85,n1*.5+n3*.3+smoothstep(.7,1.7,a)*.35-.1*r.h);r.alb=mix(r.alb,vec3(.36,.315,.25)*(.7+.5*n4),dirt*.38);r.rough=mix(r.rough,.95,dirt*.6);
  }
  if(G)m=xmMix(m,r,road,6.);else m=r;}
 float zf=xwFoot(p);if(zf>0.)m.alb=mix(m.alb,xtLum3(m.alb)*vec3(1.00,.92,1.08),zf*.55);float mz=xwMoz(p);if(mz>0.)m.alb=mix(m.alb,xtLum3(m.alb)*vec3(.335,.33,.37),mz*.95);
 if(rockW>.015&&road<.985){float w=rockW*(1.-road);
  vec4 k=vec4(clamp((.5-n1)*.5+M.a*.3,0.,1.),clamp(gw+.15,0.,1.)*smoothstep(.45,.25,slope),fract(sin(floor((P.y+n3*9.)*.16)*12.9898)*437.585),1.+2.8*spF);
  XMat r=xtRock(P,N,dC,k,0.,gm);if(spF>.01)r.alb=mix(r.alb,vec3(.545,.52,.475)*(.75+.35*n4),spF*(1.-smoothstep(.45,1.,w+(n2-.5)*.3))*.75);   // stone dust settles on what looks out of the waste
  r.ao*=1.-.35*foot;r.alb*=1.-.15*foot;if(G||road>.015)m=xmMix(m,r,w,5.-3.2*spF);else m=r;}
 // ---- water's edge, bed of lakes and rivers
 float xsh=LOWW?1.:(wy<1.6?xwShore(p):0.);if(xsh>.01&&wy<1.6){float wet=(1.-smoothstep(.05,.75,wy+(n2-.5)*.35))*xsh;if(wet>.01){
   XMat b=gnd(wy<-.25||n1<.45?SAND_PEBBLE:MUD,p,g1,g2,N);b.alb*=mix(vec3(.92,.95,.88),vec3(.62,.68,.58),smoothstep(.2,-.8,wy));m=xmMix(m,b,wet,3.);m.alb*=mix(1.,.66,wet*(1.-smoothstep(.15,.5,wy)));m.rough=mix(m.rough,.38,wet*smoothstep(.5,.0,wy));}}
 float sh=castShadow(p)*treeSh(P,N);m.ao*=1.-M.a*.30;if(LOWW)m.ao*=1.-.75*smoothstep(.42,1.,M.a);
 vec3 col=xmLight(m.alb,m.n,V,P,m.rough,0.,m.ao,sh);
 vec3 c=fog(col,P);
 if(!LOWW)c=mix(c,uXAMist,smoothstep(XW_CY+7.,XW_CY-10.,P.y+3.*vnoise(p*.03)));   // everything under the cloud sea dissolves into mist
 o=vec4(c,1.);}`;

window.XT_SRC = { LIB, TER_VS, TER_FS };
