// 06-matlib.js — material library, early part: layer table, bake shaders, and window.XM_GLSL (the shared fragment-shader library).
// The GPU bake, binding (units 16/17, uXmQ) and the debug gallery live in 11-matlib-rt.js. Contract: docs/VISUAL_SPEC.md §1, docs/modules/matlib.md.
// Colours are display-referred with gamma 2 (linear = c*c), exactly what the grade in 35-atmo.js assumes.

// name, tile size (m), relief depth (m) of h 0..1, anti-tile mode (2 = isotropic: rotate + shift, 1 = shift only, 0 = aligned shift by 1/sx,1/sy), sx, sy,
// macro variation, mean albedo (display RGB, measured after the bake; used at quality low and by xmTint)
const T = [
  ['WOOD_PLANK', 1.6, .014, 0, 8, 1, .10, [0.447, 0.376, 0.31], 0.7],
  ['WOOD_BEAM', .8, .008, 1, 1, 1, .10, [0.439, 0.365, 0.29], 0.74],
  ['LACQUER', .6, .0022, 1, 1, 1, .06, [0.42, 0.114, 0.078], 0.4],
  ['TILE_CLAY', .5, .005, 2, 1, 1, .10, [0.341, 0.349, 0.345], 0.75],
  ['PLASTER', 2, .008, 1, 1, 1, .05, [0.808, 0.788, 0.741], 0.85],
  ['ASHLAR', 1.2, .007, 1, 1, 1, .08, [0.545, 0.529, 0.506], 0.75],
  ['FLAGSTONE', 1.6, .016, 2, 1, 1, .10, [0.471, 0.471, 0.455], 0.76],
  ['MARBLE', 1.6, .003, 2, 1, 1, .04, [0.816, 0.816, 0.796], 0.47],
  ['BRICK_GREY', 1, .010, 0, 2, 7, .08, [0.388, 0.392, 0.384], 0.87],
  ['COBBLE', 1.6, .055, 2, 1, 1, .08, [0.443, 0.435, 0.416], 0.86],
  ['ROCK_KARST', 4, .26, 1, 1, 1, .12, [0.451, 0.451, 0.42], 0.87],
  ['ROCK_STRATA', 4, .22, 0, 64, 1, .12, [0.451, 0.416, 0.361], 0.94],
  ['ROCK_MOSS', 2, .10, 2, 1, 1, .14, [0.345, 0.349, 0.255], 0.97],
  ['SOIL', 1.5, .035, 2, 1, 1, .14, [0.349, 0.29, 0.239], 0.96],
  ['SOIL_LITTER', 1.2, .040, 2, 1, 1, .14, [0.396, 0.329, 0.247], 0.96],
  ['MUD', 2, .040, 2, 1, 1, .12, [0.322, 0.271, 0.22], 0.63],
  ['SAND_PEBBLE', 1.5, .025, 2, 1, 1, .10, [0.58, 0.514, 0.424], 0.92],
  ['GRASS_GROUND', 1.2, .030, 2, 1, 1, .16, [0.427, 0.424, 0.212], 0.97],
  ['BARK_PINE', .8, .030, 1, 1, 1, .10, [0.384, 0.349, 0.302], 0.95],
  ['BARK_BROAD', .8, .018, 1, 1, 1, .12, [0.349, 0.322, 0.271], 0.93],
  ['BAMBOO', .6, .004, 0, 64, 1, .12, [0.384, 0.435, 0.243], 0.42],
  ['METAL_BRONZE', .6, .004, 2, 1, 1, .10, [0.463, 0.38, 0.251], 0.52],
  ['METAL_GOLD', .5, .0025, 2, 1, 1, .06, [0.847, 0.663, 0.322], 0.28],
  ['IRON', .5, .0022, 2, 1, 1, .10, [0.353, 0.341, 0.341], 0.51],
  ['CLOTH', .1, .0008, 1, 1, 1, .05, [0.733, 0.702, 0.627], 0.93],
  ['SILK', .16, .0003, 1, 1, 1, .03, [0.776, 0.761, 0.722], 0.42],
  ['THATCH', .9, .045, 0, 64, 1, .12, [0.502, 0.447, 0.349], 0.94],
  ['PAPER', .4, .0006, 2, 1, 1, .04, [0.859, 0.82, 0.722], 0.88],
  ['FUR_SHORT', .14, .009, 1, 1, 1, .08, [0.431, 0.373, 0.306], 0.91],
  ['SCALES', .4, .014, 0, 5, 8, .08, [0.302, 0.341, 0.275], 0.65],
  ['CHITIN', .4, .008, 1, 1, 1, .06, [0.192, 0.145, 0.122], 0.45],
  ['SKIN_WET', .3, .009, 2, 1, 1, .12, [0.325, 0.329, 0.212], 0.56],
  ['BONE', .4, .006, 1, 1, 1, .08, [0.722, 0.655, 0.533], 0.58],
  ['FEATHER', .32, .007, 0, 2, 4, .08, [0.314, 0.294, 0.275], 0.64]
];
const NAMES = T.map(t => t[0]), NL = T.length, L = {};
NAMES.forEach((n, i) => { L[n] = i; });

// ====================================================================================================
// 1. Bake: pass A (albedo + 16-bit height + roughness + cavity). Every function is periodic over uv 0..1.
// ====================================================================================================
const LIB = `precision highp float;precision highp int;
layout(location=0) out vec4 oA;layout(location=1) out vec4 oT;uniform float uN;
#define S(a,b,x) smoothstep(a,b,x)
vec3 A;float h,r,c;                                             // outputs: albedo (display), height 0..1, roughness, cavity 0..1
vec2 wr(vec2 q,vec2 P){return q-P*floor(q/P);}
vec3 H(vec2 q,vec2 P,float s){uvec3 v=uvec3(ivec3(wr(q,P)+.5,s+.5));v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;
 v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return vec3(v>>8u)*(1./16777216.);}
float gd(vec2 i,vec2 f,vec2 o,vec2 P,float s){return dot(H(i+o,P,s).xy*2.-1.,f-o);}
float G(vec2 u,vec2 P,float s){vec2 x=u*P,i=floor(x),f=x-i,w=f*f*f*(f*(f*6.-15.)+10.);
 return 1.5*mix(mix(gd(i,f,vec2(0,0),P,s),gd(i,f,vec2(1,0),P,s),w.x),mix(gd(i,f,vec2(0,1),P,s),gd(i,f,vec2(1,1),P,s),w.x),w.y);}
float F(vec2 u,vec2 P,float s,int o){float a=.56,t=0.;for(int i=0;i<o;i++){t+=a*G(u+vec2(.137,.291)*float(i),P,s+float(i));P*=2.;a*=.5;}return t;}      // about -1..1
float N(vec2 u,vec2 P,float s,int o){return clamp(.5+.62*F(u,P,s,o),0.,1.);}                                                                      // 0..1
float R(vec2 u,vec2 P,float s,int o){float a=.55,t=0.;for(int i=0;i<o;i++){t+=a*(1.-abs(G(u+vec2(.137,.291)*float(i),P,s+float(i)))*1.35);P*=2.;a*=.5;}return clamp(t,0.,1.);}   // ridged
vec2 wC,wD;float wI,wJ;                                          // last worley cell: id coords, vector pixel->centre (cell units), random ids of nearest and second
vec2 W(vec2 u,vec2 P,float j,float s){vec2 x=u*P,i=floor(x),f=x-i;float a=9.,b=9.;
 for(int y=-1;y<=1;y++)for(int k=-1;k<=1;k++){vec2 o=vec2(k,y);vec3 q=H(i+o,P,s);vec2 d=o+.5+(q.xy-.5)*j-f;float l=dot(d,d);
  if(l<a){b=a;wJ=wI;a=l;wC=i+o;wD=d;wI=q.z;}else if(l<b){b=l;wJ=q.z;}}
 return sqrt(vec2(a,b));}
float V(vec2 u,vec2 P,float j,float s){W(u,P,j,s);vec2 x=u*P,i=floor(x),f=x-i,D=wD;float m=9.;                                                     // distance to the voronoi edge (cell units)
 for(int y=-2;y<=2;y++)for(int k=-2;k<=2;k++){vec2 o=vec2(k,y);vec2 d=o+.5+(H(i+o,P,s).xy-.5)*j-f;vec2 e=d-D;if(dot(e,e)>1e-5)m=min(m,dot(.5*(d+D),normalize(e)));}
 return m;}
mat2 rot(float a){float k=cos(a),s=sin(a);return mat2(k,s,-s,k);}
vec3 mix3(vec3 a,vec3 b,vec3 d,float t){return t<.5?mix(a,b,t*2.):mix(b,d,t*2.-1.);}
void hsv(inout vec3 q,float hue,float v){q*=v;q=q*vec3(1.+hue,1.,1.-hue);}
// lichen: ragged, broken crusts. x = cover, y = tone, z = id. P = cells per tile, dens = share of cells that carry one, rad in cells
vec3 lichen(vec2 u,vec2 P,float s,float dens,float rad){vec2 x=u*P,i=floor(x),f=x-i;vec3 o3=vec3(0.,.5,0.);float wob=F(u,P*3.,s+40.,5),br=F(u,P*11.,s+50.,3);
 for(int y=-1;y<=1;y++)for(int k=-1;k<=1;k++){vec2 o=vec2(k,y);vec3 q=H(i+o,P,s),e=H(i+o,P,s+1.);if(e.x>dens)continue;
  vec2 d=o+.5+(q.xy-.5)*.7-f;d=rot(q.z*6.)*d;d.y*=1.+.8*e.z;float R0=rad*(.25+.75*e.y*e.y),l=length(d)/R0+wob*.75;float m=S(1.,.80,l)*S(-.55,-.05,br+.75*l-.35);if(m>o3.x)o3=vec3(m,clamp(.5+.6*br+.35*(l-.5),0.,1.),q.z);}
 return o3;}
// irregular pits of mixed size: 0..1 depth
float pits(vec2 u,vec2 P,float s,float dens,float r0){vec2 x=u*P,i=floor(x),f=x-i;float m=0.;for(int y=-1;y<=1;y++)for(int k=-1;k<=1;k++){vec2 o=vec2(k,y);vec3 q=H(i+o,P,s),e=H(i+o,P,s+1.);if(e.x>dens)continue;
  vec2 d=o+q.xy-f;d=rot(q.z*6.28)*d;d.y*=1.+1.3*e.y;float R0=r0*(.25+.75*e.z*e.z);m=max(m,S(R0,R0*.25,length(d))*(.4+.6*e.z));}return m;}
float VS(vec2 u,vec2 P,float j,float s,float sm){W(u,P,j,s);vec2 x=u*P,i=floor(x),f=x-i,D=wD;float m=0.;                                      // rounded voronoi cells: soft minimum of the edge distances
 for(int y=-2;y<=2;y++)for(int k=-2;k<=2;k++){vec2 o=vec2(k,y);vec2 d=o+.5+(H(i+o,P,s).xy-.5)*j-f;vec2 e=d-D;if(dot(e,e)>1e-5)m+=exp(-sm*dot(.5*(d+D),normalize(e)));}
 return -log(max(m,1e-9))/sm;}
// timber along v. x in metres-free "ring units": q = ring phase field. P2 = noise period of the slow field.
vec3 wood(float q,float fib,float lat){float f=fract(q);float late=S(.35,.93,f)*(1.-S(.93,1.,f));return vec3(late,f,fib);}
`;

const M = {};
M.WOOD_PLANK = `
float X(float x,float v,float n,float s){return G(vec2(x/2048.,v),vec2(2048.,n),s);}                 // x in lattice units, v periodic with n cells
void M(vec2 u){
 float x=u.x*8.,b=floor(x),f=x-b;vec3 R0=H(vec2(b,0.),vec2(8.,1.),1.),R1=H(vec2(b,1.),vec2(8.,2.),2.);
 float v=u.y+R0.x,vj=fract(v),bx=b*31.+f;                                                          // bx: board-local x, far apart between boards
 // knots: up to two per board; the grain flows around them
 float kd=9.,push=0.,side=0.;
 for(int k=0;k<2;k++){vec3 K=H(vec2(b,float(k)),vec2(8.,2.),5.);if(k==1&&K.z<.5)continue;vec2 p=vec2((f-.18-.64*K.x)*.2,(fract(v+K.y)-.5)*1.6);float rk=.005+.013*K.z*K.z;
  float d=length(p*vec2(1.,.60));float infl=exp(-dot(p*vec2(1.,.42),p*vec2(1.,.42))/(rk*rk*14.));push+=infl*sign(p.x)*(rk*70.);d/=rk;kd=min(kd,d);}
 float slow=X(bx*.55,v,2.,10.)*1.5+X(bx*1.3,v,4.,11.)*.45;float q=slow*(2.4+3.0*R0.y)+f*(4.+7.*R0.z)*(R1.z>.5?1.:-1.)+push*1.6+.10*X(bx*7.,v,9.,12.);
 float fv=v+.37*X(bx*47.,.5,1.,15.);float fib=X(bx*42.,fv,9.,13.)*.55+X(bx*90.,fv,17.,14.)*.45;
 float rf=fract(q),ri=H(vec2(floor(q)+500.,b),vec2(1000.,8.),16.).x;float w=S(.10,.88,rf)*(1.-S(.91,1.,rf))*(.55+.45*ri);
 float knot=S(1.05,.8,kd);w=mix(w,.45+.4*sin(kd*15.),knot);
 vec3 lo=vec3(.505,.41,.305),la=vec3(.345,.25,.165);A=mix(lo,la,clamp(w*.95+.13*fib,0.,1.));A*=.95+.10*ri;A=mix(A,vec3(.205,.135,.085),knot*.85+.5*S(1.7,1.,kd)*(1.-knot));
 A*=.84+.30*R1.x;A*=vec3(1.+.09*(R1.y-.5),1.,1.-.15*(R1.y-.5));
 float grey=clamp(N(u,vec2(3,2),20.,5)*1.5-.42+.45*(fract(R1.z*7.)-.5),0.,1.);vec3 sil=vec3(.495,.48,.45)*(.80+.16*fib+.24*(1.-w));A=mix(A,sil,grey*.74);     // weathered silver
 // drying checks along the grain
 float cx=bx*6.+.5*slow+.10*X(bx*2.,v,14.,30.);float ci=floor(cx);vec3 z=H(vec2(ci,3.),vec2(2048.,8.),31.);float t=abs(fract(v+z.y)-.5)*2.;float open=S(.10+.45*z.x,.02,t)*step(.55,z.z);float ck=S(.00085*open+.0006,.0,abs(fract(cx)-.5)/6.*.2)*S(.0,.25,open);
 float wob=X(b,v,22.,33.)*.5+X(b,v,70.,34.)*.4;
 float e=min(f,1.-f)*.2+wob*.0011,ej=min(vj,1.-vj)*1.6+.0010*X(bx*9.,.3,1.,35.);float ed=min(e,ej);
 float gap=1.-S(.0012,.0034,ed),bev=1.-S(.002,.011,ed);
 // iron nails by the end joint, rust bleeding down the grain
 vec2 np=vec2((abs(f-.5)-.29)*.2,(abs(vj-.5)-.472)*1.6);float nd=length(np);float nail=S(.0058,.0046,nd);float rust=exp(-abs(np.x)*330.)*S(.0,.012,.012-abs(np.x))*S(.16,.0,abs(np.y))*.65;
 A=mix(A,A*vec3(.60,.50,.44),clamp(rust+S(.016,.004,nd)*.6,0.,.8));
 float dirt=S(.03,.004,ed)*.5+S(.12,.0,ej)*.35*N(u,vec2(20,8),40.,3);A*=1.-.45*dirt;float st=S(.55,.88,N(u,vec2(14,2),42.,5));A*=1.-.22*st;
 A*=1.-.72*ck;A=mix(A,vec3(.17,.155,.15)*(.8+.4*N(u,vec2(90),41.,2)),nail);A=mix(A,vec3(.055,.045,.038),gap);
 h=.76+.10*(R0.y-.5)+.09*(f-.5)*(R0.z-.5)-.10*sq2(f-.5)*step(.4,R1.z);
 h+=-.050*w*(1.-knot)*(.5+grey)+.022*fib+.05*knot-.35*ck-.20*bev*bev;h=mix(h,.04,gap);h=mix(h,.80-.12*S(.0,.0055,nd),nail);
 r=mix(.62,.86,grey)-.06*w+.05*fib;r=mix(r,.55,nail);c=1.-.75*ck-.3*dirt;c=mix(c,.15,gap);
}`;
M.WOOD_BEAM = `
void M(vec2 u){
 vec2 P=vec2(3.,1.);float kn=9.,push=0.;for(int k=0;k<2;k++){vec3 q=H(vec2(k,3.),vec2(3.,8.),5.);vec2 p=(fract(u-q.xy+.5)-.5)*.8*vec2(1.,.55);float rk=.007+.008*q.z,d=length(p);push+=1.5*exp(-d*d/(rk*rk*10.))*(k==1?-1.:1.);kn=min(kn,d/rk);}
 float bend=G(u,P,10.)*1.0+G(u,P*vec2(2,2),11.)*.35;float q=bend*7.+u.x*21.+push*6.+.16*G(u,vec2(46.,5.),12.);
 float sy=u.y+.31*G(vec2(u.x,.5),vec2(170.,1.),15.);float fib=G(vec2(u.x,sy),vec2(130.,5.),13.)*.5+G(vec2(u.x,sy),vec2(256.,11.),14.)*.5;
 float ri=H(vec2(floor(q),0.),vec2(4096.,1.),16.).x;float f=fract(q);float w=S(.15,.86,f)*(1.-S(.90,1.,f))*(.55+.45*ri);
 float knot=S(1.05,.8,kn);w=mix(w,.4+.4*sin(kn*14.),knot);
 A=mix(vec3(.47,.375,.275),vec3(.335,.245,.165),clamp(w+.14*fib,0.,1.));A*=.95+.10*ri;A=mix(A,vec3(.19,.12,.075),knot*.85+.45*S(1.7,1.,kn)*(1.-knot));
 A*=.88+.24*N(u,vec2(5.,2.),17.,4);
 // drying checks that follow the grain: they open in the middle and close to nothing
 float ck=0.,ckw=0.;for(int k=0;k<4;k++){float n=k<2?4.:10.;float X=u.x*n+bend*n*.30*.33+.030*F(u,vec2(n,11.),24.+float(k)*5.,3);float id=floor(X);vec3 z=H(vec2(id,float(k)),vec2(n,9.),28.);
  float t=abs(fract(u.y+z.y)-.5)*2.;float len=.25+.65*z.x;float open=S(len,len*.1,t)*step(k<2?.55:.5,z.z);open*=.55+.45*N(u,vec2(3,9),31.,2);float d=abs(fract(X)-.5)/n*.8;float wd=(k<2?.0019:.0008)*open;ck=max(ck,S(wd+.0008,wd*.3,d)*S(.0,.22,open)*(k<2?1.:.8));ckw=max(ckw,S(.008,.001,d)*open);}
 float adze=0.;{W(u+vec2(.02*G(u,vec2(6),33.),0.),vec2(6.,8.),.7,34.);adze=dot(wD,wD);}                              // shallow adze scallops
 float gr=S(.42,.85,N(u,vec2(4,2),36.,5));A=mix(A,vec3(.465,.45,.42)*(.84+.14*fib+.16*(1.-w)),gr*.45);
 float st=S(.52,.9,N(u,vec2(9.,1.),37.,5));A*=1.-.28*st;                                                                // water stain
 A*=1.-.80*ck-.16*ckw;
 h=.72-.20*min(adze,.6)-.075*w*(1.-knot)+.04*fib+.05*knot-.60*ck-.08*ckw;r=.74-.08*w+.10*gr+.05*fib-.08*st;c=1.-.8*ck-.12*ckw;
}`;
M.LACQUER = `
void M(vec2 u){
 float warp=G(u,vec2(6.,3.),1.);float fib=G(u,vec2(70.,3.),2.)*.6+G(u,vec2(150.,6.),3.)*.4;
 float br=N(u,vec2(3.,2.),4.,4);A=vec3(.425,.108,.074)*(.84+.30*br)*(1.+.045*fib);A.gb*=1.+.18*(N(u,vec2(5),5.,3)-.5);
 // craquelure: two generations of fine cracks, long ones along the grain
 vec2 q=u+vec2(.006*G(u,vec2(20.),6.),.010*G(u,vec2(14.),7.));
 float e1=V(q,vec2(15.,7.),.85,8.)/11.*.6;float id=wI;float e2=V(q+.37,vec2(38.,22.),.9,9.)/28.*.6;
 float m1=S(.46,.74,N(u,vec2(3),10.,4)),m2=S(.54,.78,N(u,vec2(4),11.,4));
 float c1=S(.0014,.0003,e1)*m1*.75,c2=S(.0010,.0002,e2)*m2*.8;float crk=max(c1,c2*.75);
 float curl=S(.010,.0,e1)*m1*.5;                                                                                            // lifted plate edges
 // losses: chips down to the grey-brown ground, then wood, seeded where cracks are dense
 float n=N(u,vec2(5.,3.),12.,5)*.72+.28*id;float chip=S(.725,.738,n);float wood2=S(.765,.785,n);
 A=mix(A,vec3(.34,.285,.225)*(.86+.22*fib),chip);A=mix(A,vec3(.30,.205,.135)*(1.+.25*fib),wood2);
 float rim=S(.705,.725,n)*(1.-chip);A=mix(A,vec3(.55,.20,.14),rim*.35);
 float grime=S(.5,.9,N(u,vec2(4.,2.),14.,5));A=mix(A,vec3(.20,.085,.065),grime*.38);
 float dust=S(.55,.85,N(u,vec2(9),15.,4));A=mix(A,vec3(.50,.33,.27),dust*.10);
 A*=1.-.62*crk;
 h=.72+.09*warp+.10*fib+.06*curl-.40*crk;h-=.30*chip+.12*wood2;h+=chip*.10*fib;
 r=.33+.10*br*0.+.13*dust+.10*grime+.05*N(u,vec2(60),16.,2);r=mix(r,.82,chip);r=mix(r,.7,crk*.6);c=1.-.7*crk-.15*rim;
}`;
M.TILE_CLAY = `
void M(vec2 u){
 float a=N(u,vec2(3),1.,5),g=G(u,vec2(150),2.),g2=G(u,vec2(70),3.);
 A=mix3(vec3(.285,.295,.315),vec3(.355,.365,.375),vec3(.445,.44,.425),a);
 float fire=S(.55,.85,N(u,vec2(2),4.,4));A=mix(A,vec3(.42,.375,.335),fire*.35);                                         // uneven firing
 A*=.94+.12*g+.10*g2;
 float thr=G(vec2(u.x+.02*G(u,vec2(4),6.),u.y),vec2(2.,46.),5.)+.5*G(u,vec2(3.,95.),7.);                                  // wiping lines from the mould
 h=.62+.06*thr+.05*g+.07*g2+.10*(a-.5);A*=1.+.05*thr;
 float pit=pits(u+.004*vec2(g2,g),vec2(20),8.,.55,.30);float p2=pits(u,vec2(64),9.,.45,.30);
 h-=.38*pit+.16*p2;A*=1.-.45*pit-.25*p2;
 float grit=pits(u,vec2(30),10.,.22,.16);h+=.14*grit;A=mix(A,vec3(.56,.55,.52),grit*.7);      // sand temper
 float so=S(.48,.86,N(u,vec2(3.,2.),11.,6));A=mix(A,vec3(.165,.17,.175),so*.55);                                          // soot and algae
 vec3 L1=lichen(u,vec2(4),20.,.40,.60),L2=lichen(u,vec2(9),24.,.30,.55);
 vec3 lc=mix(vec3(.50,.52,.465),vec3(.52,.455,.28),step(.80,L1.z));A=mix(A,lc*(.76+.36*L1.y+.12*g2),L1.x*.70);h+=.08*L1.x*(.5+.6*L1.y);
 A=mix(A,vec3(.55,.56,.525)*(.75+.35*L2.y),L2.x*.55);h+=.06*L2.x;
 float ms=S(.66,.80,N(u,vec2(5),30.,5)+.12*g2);A=mix(A,vec3(.205,.23,.12)*(.75+.5*N(u,vec2(80),31.,2)),ms*.8);h+=.16*ms*N(u,vec2(80),31.,2);
 r=.74+.08*g+.10*ms+.08*L1.x-.10*so+.08*pit;c=1.-.6*pit-.3*p2;
}`;
M.PLASTER = `
void M(vec2 u){
 // trowel passes: overlapping soft arcs, long low waves
 vec2 q=u+.05*vec2(G(u,vec2(3),1.),G(u,vec2(3),2.));vec2 z=W(q,vec2(5.,6.),.9,3.);float tr=z.x;float arc=G(vec2(q.x+.10*wD.y*wD.y,q.y),vec2(9.,34.),4.);
 float a=N(u,vec2(2),5.,6),f=F(u,vec2(48),6.,3),g=G(u,vec2(200),7.);
 A=mix(vec3(.80,.782,.735),vec3(.865,.85,.81),a);A*=.985+.035*f+.03*g+.022*arc;
 h=.60+.16*(a-.5)-.16*tr*tr+.050*arc+.07*f+.03*g;
 // sand grains and pinholes
 float hole=pits(u,vec2(46),8.,.16,.16);h-=.16*hole;A*=1.-.16*hole;
 // hairline shrinkage cracks, only in places
 vec2 cq=u+.022*vec2(F(u,vec2(7),10.,4),F(u,vec2(7),14.,4));float e=V(cq,vec2(4.,3.),.95,18.)*.55;float cm=S(.54,.72,N(u,vec2(2),19.,4));
 float ck=S(.0030,.0006,e)*cm;float e2=V(cq+.41,vec2(11.,9.),.95,21.)*.2;ck=max(ck,S(.0022,.0004,e2)*S(.56,.74,N(u,vec2(3),22.,4))*.7);
 h-=.42*ck;A*=1.-.42*ck;
 // damp blotches with a tide line, rain runs, yellowed lime
 float d=N(u,vec2(2,2),25.,6);float bl=S(.56,.74,d),tide=S(.55,.575,d)*(1.-S(.575,.63,d));A=mix(A,A*vec3(.90,.875,.80),bl*.65);A*=1.-.09*tide;
 float run=N(u+vec2(.01*G(u,vec2(3,5),28.),0.),vec2(19.,1.),29.,5);run=S(.60,.92,run)*S(.25,.75,N(u,vec2(3,2),34.,4));A=mix(A,A*vec3(.70,.70,.67),run*.60);
 float gm=S(.62,.84,N(u,vec2(4,3),40.,6));A=mix(A,A*vec3(.72,.77,.66),gm*.35);
 // small losses showing the straw-and-clay coat
 float n=N(u,vec2(4),45.,6);float ls=S(.765,.775,n);float str=S(.80,.95,R(u*mat2(1,2,-2,1),vec2(12,60),50.,2));vec3 clay=mix(vec3(.56,.47,.345),vec3(.70,.61,.44),str)*(.88+.2*f+.1);
 A=mix(A,clay,ls);h=mix(h,h-.36+.12*str,ls);float lip=S(.745,.765,n)*(1.-ls);A*=1.+.03*lip;
 r=.86+.05*f+.05*ls-.08*bl;c=1.-.6*ck-.4*hole-.12*S(.80,.77,n)*ls;
}`;
M.ASHLAR = `
void M(vec2 u){
 // granite: interlocking feldspar / quartz / biotite, three grain sizes
 vec2 q=u+.0025*vec2(G(u,vec2(90),1.),G(u,vec2(90),2.));
 W(q,vec2(150),.95,3.);float i1=wI;float dk=W(q+.31,vec2(142),.95,4.).x;float i2=wI;W(q+.17,vec2(84),.95,5.);float i3=wI;
 vec3 fel=mix(vec3(.665,.635,.595),vec3(.70,.69,.665),i2),qz=vec3(.545,.555,.555),bi=vec3(.215,.215,.22);
 A=mix(qz,fel,S(.30,.42,i1));A=mix(A,vec3(.68,.585,.515),step(.86,i3)*.55);A=mix(A,bi,S(.76,.80,i2+.12*G(u,vec2(7),6.))*S(.62,.26,dk+.18*G(u,vec2(230),8.))*.80);
 A*=.92+.15*N(u,vec2(2),7.,5);
 // dressing: rows of short slanted chisel strokes, partly worn away
 vec2 s=mat2(3,-1,1,3)*u;float row=G(s,vec2(11.,3.),9.)*.25;float st=G(s+vec2(0.,row*.04),vec2(9.,43.),10.);float st2=G(s*1.+vec2(.03*G(u,vec2(5),11.),0.),vec2(22.,64.),12.);
 float wear=S(.36,.68,N(u,vec2(2),13.,4));float tool=(.65*st+.45*st2)*mix(1.15,.30,wear);
 float big=F(u,vec2(3),14.,4);float cr=G(q,vec2(200),17.)*.5+.5*G(q,vec2(110),18.);
 h=.62+.13*big+.21*tool+.10*(i2-.5)*.7+.09*cr;
 vec2 p=W(u+.01*G(u,vec2(30),19.),vec2(17),.95,20.);float pk=pits(u+.006*vec2(cr,st),vec2(13),20.,.40,.34);h-=.42*pk;                      // spalls
 A*=1.+.10*tool;A=mix(A,A*1.10,pk*.6);
 float dt=S(.30,-.35,tool+.8*cr*.4);A*=1.-.22*dt;
 float oc=S(.55,.85,N(u,vec2(3,2),22.,5));A=mix(A,A*vec3(1.0,.87,.68),oc*.40);
 float run=S(.58,.92,N(u,vec2(11,1),26.,5));A=mix(A,A*vec3(.60,.62,.61),run*.55);
 vec3 L1=lichen(u,vec2(5),30.,.34,.62);A=mix(A,vec3(.60,.615,.555)*(.72+.42*L1.y),L1.x*.50);
 r=.80-.18*step(.80,i2)*.4-.10*wear+.05*cr;c=1.-.30*dt*(1.-wear)-.45*pk;
}`;
M.FLAGSTONE = `
void M(vec2 u){
 // natural cleft: thin sheets that broke away in terraces, edges ragged and angular, mostly a few millimetres
 vec2 q=u+.018*vec2(F(u,vec2(7),1.,4),F(u,vec2(7),4.,4));W(q,vec2(5),.95,6.);float fa=(wD.x*(wI-.5)+wD.y*(fract(wI*9.1)-.5))*.9;
 float t=(.5+.62*F(q,vec2(2),7.,6)+.30*fa)*6.+F(u,vec2(30),12.,4)*.22;float k=floor(t),f=t-k;float ris=S(.0,.07,f);
 float t2=(.5+.6*F(q+.4,vec2(3),17.,6)+.4*fa)*15.;float k2=floor(t2),f2=t2-k2;float ris2=S(.0,.12,f2);float chp=S(.42,.70,N(u,vec2(3),24.,3));                      // finer flakes in places
 float lev=(k+ris)/6.+chp*(k2+ris2)/15.*.35;vec3 id=H(vec2(k,0.),vec2(16.,1.),14.);float gr=G(u,vec2(130),15.),g2=G(u,vec2(230),16.),md=F(u,vec2(18),21.,4);
 float ripple=G(u+.04*G(u,vec2(3),17.),vec2(4.,19.),18.)+.5*G(u+.02*md,vec2(9.,44.),19.);
 A=mix(vec3(.425,.435,.435),vec3(.505,.50,.475),clamp(.35*id.x+.65*N(u,vec2(3),20.,5),0.,1.));A*=1.+.07*gr+.05*g2+.06*ripple+.09*md;
 float un=S(.045,.0,f)+chp*.6*S(.10,.0,f2),lip=S(.05,.09,f)*S(.17,.09,f)+chp*.5*S(.10,.2,f2)*S(.4,.2,f2);A*=1.-.30*un;A*=1.+.09*lip;
 float mi=step(.95,H(floor(u*256.),vec2(256.),22.).z);A+=.04*mi;
 float ox=S(.52,.84,N(u,vec2(3),23.,6));A=mix(A,vec3(.485,.395,.30)*(.95+.15*md),ox*.42);A=mix(A,vec3(.30,.305,.29),S(.54,.86,N(u,vec2(2),27.,6))*.42);
 float e=V(u+.02*vec2(F(u,vec2(8),30.,3),F(u,vec2(8),33.,3)),vec2(2),.95,36.)*.8;float ck=S(.0030,.0008,e)*S(.52,.68,N(u,vec2(3),38.,4));
 vec3 L1=lichen(u,vec2(5),42.,.36,.6);A=mix(A,vec3(.575,.59,.535)*(.72+.42*L1.y),L1.x*.5);
 h=.10+.68*lev+.07*ripple+.05*md+.030*gr+.02*g2-.25*ck;A*=1.-.45*ck;
 float wear=S(.40,.8,N(u,vec2(2),40.,4));r=mix(.80,.56,wear)+.05*gr;c=1.-.5*ck-.35*un;
}`;
M.MARBLE = `
void M(vec2 u){
 vec2 w=vec2(F(u,vec2(2),1.,5),F(u,vec2(2),7.,5));vec2 q=u+.16*w;
 float cl=N(q,vec2(2),13.,5);A=mix(vec3(.80,.805,.79),vec3(.885,.88,.86),cl);
 float v1=1.-abs(G(q*mat2(1,1,-1,1),vec2(2),20.)*1.6+.35*F(u,vec2(9),21.,3));v1=pow(clamp(v1,0.,1.),14.)*N(u,vec2(3),24.,3);
 float v2=1.-abs(G(q*mat2(2,1,-1,2),vec2(2),27.)*1.7+.3*F(u,vec2(16),28.,3));v2=pow(clamp(v2,0.,1.),26.)*S(.4,.75,N(u,vec2(4),31.,3));
 float v0=pow(clamp(1.-abs(G(q,vec2(2,1),34.)),0.,1.),4.);
 A=mix(A,vec3(.62,.645,.655),v0*.32);A=mix(A,vec3(.47,.50,.52),v1*.62);A=mix(A,vec3(.55,.515,.45),v2*.55);
 float cry=G(u,vec2(210),40.),c2=G(u,vec2(120),41.);A*=1.+.022*cry;
 // weathering: sugary surface, rain-dissolved pits, black gypsum film in hollows
 float pit=pits(u,vec2(30),42.,.30,.20);float wea=S(.42,.78,N(u,vec2(3),44.,5));
 h=.65+.16*F(u,vec2(3),46.,4)+(.10*cry+.10*c2)*(.35+.65*wea)-.30*pit-.10*v1;
 float film=S(.52,.9,N(u,vec2(6,2),50.,6))*.45+.5*pit;A=mix(A,A*vec3(.70,.70,.665),film*.62);A=mix(A,A*vec3(1.,.955,.86),S(.5,.9,N(u,vec2(2),56.,4))*.5);
 r=mix(.36,.72,wea)+.05*cry+.10*pit;c=1.-.5*pit-.1*film;
}`;
M.BRICK_GREY = `
void M(vec2 u){
 vec2 n=vec2(4.,14.);float y=u.y*n.y,ro=floor(y);float x=u.x*n.x+.5*mod(ro,2.)+.05*(H(vec2(0.,ro),vec2(1.,14.),1.).x-.5);float co=floor(x);vec2 f=vec2(x-co,y-ro);
 vec3 a=H(vec2(co,ro),n,2.),b=H(vec2(co,ro),n,3.),d=H(vec2(co,ro),n,4.);
 vec2 m=vec2(.25,.0714);vec2 p=(f-.5)*m;p=rot((a.x-.5)*.012)*p;                                                            // each brick laid a little askew
 vec2 half2=m*.5-.0045-vec2(.0015*a.y,.0012*a.z);
 float wob=.0022*F(u,vec2(26),5.,4)+.0008*G(u,vec2(120),9.);vec2 k=abs(p)-half2+.004;float sd=length(max(k,0.))+min(max(k.x,k.y),0.)-.004+wob;
 float chipN=N(u,vec2(17),10.,3);sd+=.010*S(.66,.80,chipN)*S(-.022,.0,sd);                                                // chipped arrises
 float br=S(.0010,-.0012,sd);
 float g=G(u,vec2(170),14.),g2=F(u,vec2(48),15.,3),lo=N(u,vec2(9),18.,4);
 vec3 bc=mix3(vec3(.345,.365,.39),vec3(.415,.43,.44),vec3(.50,.50,.485),a.x*.8+.2*lo);bc=mix(bc,vec3(.435,.395,.35),step(.86,b.x)*.7);bc=mix(bc,vec3(.27,.285,.305),step(.88,b.y)*.75);
 bc*=.93+.13*g2+.09*g+.24*(lo-.5);
 float pit=pits(u,vec2(54),20.,.55,.30);float vo=pits(u+.004*vec2(g2,g),vec2(16,24),21.,.34,.24);  // pores and burnt-out straw
 float er=step(.86,d.x);float ero=er*S(.0,-.020,sd)*(.6+.5*lo);                                                          // a few bricks weather back
 float hb=.80+.10*(d.y-.5)+.045*g2+.03*g-.16*pit-.30*vo-.30*ero+.10*S(-.0,-.012,sd)-.10;
 bc*=1.-.35*pit-.45*vo;bc=mix(bc,bc*vec3(1.08,1.05,1.0),ero);
 float ef=S(.60,.84,N(u,vec2(5),24.,5));bc=mix(bc,vec3(.60,.605,.60),ef*.34*(.7+.4*g2));                                   // salts
 vec3 mo=vec3(.545,.53,.49)*(.86+.18*g2+.16*g);float mh=.36+.09*g2+.05*g-.22*S(.55,.9,N(u,vec2(7),28.,4));mo=mix(mo,vec3(.23,.235,.21),S(.40,.80,N(u,vec2(6),32.,5))*.72);
 A=mix(mo,bc,br);h=mix(mh,hb,br);
 float gm=S(.60,.86,N(u,vec2(4,3),36.,6)+.10*(1.-br));A=mix(A,vec3(.255,.285,.18)*(.85+.3*g2),gm*.45);
 float run=S(.56,.9,N(u,vec2(9,1),40.,4));A*=1.-.20*run;
 r=mix(.93,.82,br)+.05*g-.05*gm;c=1.-.40*pit*br-.5*vo*br-.35*(1.-br);
}`;
M.COBBLE = `
void M(vec2 u){
 vec2 q=u+.010*vec2(F(u,vec2(9),1.,3),F(u,vec2(9),4.,3));vec2 P=vec2(11.);float e=VS(q,P,.80,7.,9.);vec2 id=wC,D=wD;float i0=wI;vec3 a=H(id,P,8.),b=H(id,P,9.);
 float gr=G(u,vec2(150),10.),g2=F(u,vec2(40),11.,3);
 // small stones wedged into the gaps
 float e2=V(q+.19,vec2(34.),.85,14.);vec3 s2=H(wC,vec2(34.),15.);
 float R0=e+.055-.07*a.z;float dome=clamp(R0/.34,0.,1.);dome=sqrt(1.-(1.-dome)*(1.-dome));float st=S(.0,.035,R0);
 vec3 sc=mix3(vec3(.37,.375,.38),vec3(.475,.465,.44),vec3(.60,.585,.545),a.x);sc=mix(sc,vec3(.47,.375,.31),step(.80,b.x)*.75);sc=mix(sc,vec3(.33,.355,.33),step(.80,b.y)*.8);
 vec2 lp=rot(a.y*6.28)*D;float vein=1.-abs(lp.x*1.2+b.z-.5+.12*g2);vein=S(.965,.985,vein)*step(.62,b.z);sc=mix(sc,vec3(.68,.66,.62),vein*.5);
 float spk=step(.80,H(floor(u*300.),vec2(300.),16.).x);sc*=.93+.10*g2+.08*gr-.10*spk*step(.45,a.z);sc*=.86+.18*dome;
 float d2=clamp((e2-.10)/.30,0.,1.);d2=sqrt(1.-(1.-d2)*(1.-d2));float pb=S(.0,.05,e2-.10)*step(.28,s2.x);
 vec3 soil=mix(vec3(.235,.20,.155),vec3(.34,.295,.235),N(u,vec2(12),17.,4))*(.9+.25*g2);vec3 pc=mix(vec3(.35,.34,.32),vec3(.56,.53,.48),s2.y)*(.94+.1*gr);
 A=mix(soil,pc*(.7+.3*d2),pb);h=.14+.05*g2+.03*gr;h=mix(h,.17+.17*d2,pb);
 float hs=.30+(.58+.14*(a.y-.5))*dome+.035*g2*dome+.018*gr+.05*(a.z-.5)*D.x;A=mix(A,sc,st);h=mix(h,hs,st);
 float ms=S(.60,.80,N(u,vec2(3),20.,6)+.16*(1.-S(.0,.12,R0))-.14*dome);vec3 mc=mix(vec3(.165,.185,.08),vec3(.285,.315,.145),N(u,vec2(100),25.,2));A=mix(A,mc,ms*.82*(1.-.8*S(.45,.9,dome)));h+=.05*ms*(1.-dome);
 r=mix(.95,.52+.20*a.z,st)+.05*gr+.15*ms*(1.-dome);c=mix(.70,1.,S(-.02,.10,R0));
}`;
M.ROCK_KARST = `
void M(vec2 u){
 vec2 w=vec2(F(u,vec2(3),1.,5),F(u,vec2(3),6.,5));vec2 q=u+.055*w;
 float big=F(q,vec2(2,2),9.,4);
 // blocky breakage: tilted facets with worn arrises, two sizes
 float e1=V(q,vec2(3.,3.),.95,20.);float f1=(wD.x*(wI-.5)+wD.y*(fract(wI*7.1)-.5));float e2=V(q+.31,vec2(8.,6.),.95,21.);float f2=(wD.x*(wI-.5)+wD.y*(fract(wI*5.3)-.5));
 // solution flutes running down the face: sharp crests, round troughs, broken up by the facets
 float rq=u.x+.030*G(u,vec2(3,2),22.)+.012*F(u,vec2(9,5),23.,3)+.02*f1;float ru=abs(G(vec2(rq,u.y),vec2(13.,2.),25.)),ru2=abs(G(vec2(rq,u.y+.3),vec2(31.,4.),26.));float rm=S(.36,.70,N(u,vec2(3,2),27.,4));float rill=1.-S(.0,.55,ru)*.7-S(.0,.6,ru2)*.3;
 float gr=G(u,vec2(128),30.)*.6+G(u,vec2(250),31.)*.5,md=F(u,vec2(24),32.,5);float bil=0.;{float a=.5;vec2 P=vec2(7.);for(int i=0;i<5;i++){bil+=a*abs(G(q+.03*md,P,36.+float(i)))*1.5;P*=2.;a*=.5;}}
 float ck=S(.034,.003,e1+.012*md)*S(.46,.62,N(u,vec2(3),42.,4)),ck2=S(.045,.004,e2+.02*md)*S(.52,.70,N(u,vec2(4),44.,4));
 float pit=pits(q+.010*w,vec2(11,9),46.,.42,.42)*S(.40,.62,N(u,vec2(3),47.,4));float pt2=pits(q,vec2(34),48.,.4,.34)*S(.38,.6,N(u,vec2(5),49.,3));
 h=.54+.26*big+.34*f1*S(.0,.10,e1)+.17*f2*S(.0,.10,e2)+.17*(bil-.40)-.16*rm*rill-.20*ck-.10*ck2-.13*pit-.035*pt2+.050*md+.012*gr;
 // colour: pale limestone, grey-black biofilm where water sheets down, ochre seep, fresh scars, moss in the wet cracks
 A=mix3(vec3(.455,.455,.435),vec3(.575,.57,.54),vec3(.685,.675,.635),clamp(.5+.50*F(q,vec2(4),50.,5)+.30*md+.5*f2,0.,1.));A*=1.+.10*md+.07*gr;
 float hol=S(.60,.36,h);A*=1.-.30*hol;
 float strk=N(vec2(rq,u.y),vec2(15.,1.),55.,6);float film=S(.40,.78,strk*.60+.40*N(u,vec2(2),61.,5)-.08*bil);A=mix(A,vec3(.285,.29,.285)*(1.+.22*md),film*.66);
 float oc=S(.56,.84,N(vec2(rq,u.y),vec2(6.,2.),66.,6));A=mix(A,vec3(.565,.465,.335)*(1.+.14*md),oc*.40);
 float sc=S(.40,.55,abs(f1)+abs(f2)*.4)*S(.5,.7,N(u,vec2(5),72.,4));A=mix(A,vec3(.70,.68,.63)*(1.+.08*gr),sc*.35*(1.-film));
 vec3 L1=lichen(u,vec2(9),75.,.42,.62);A=mix(A,mix(vec3(.60,.61,.555),vec3(.545,.48,.32),step(.84,L1.z))*(.74+.38*L1.y),L1.x*.42);
 float ms=S(.58,.82,N(u,vec2(4),80.,6)+.22*max(ck,pit*.6)+.10*hol);A=mix(A,mix(vec3(.15,.175,.08),vec3(.265,.295,.145),N(u,vec2(90),86.,2)),ms*.62);h+=.015*ms;
 A*=1.-.50*ck-.32*ck2-.22*pit-.12*pt2;r=.84+.06*gr-.10*film+.08*ms;c=1.-.55*ck-.35*ck2-.35*pit-.18*rm*rill;
}`;
M.ROCK_STRATA = `
void M(vec2 u){
 float fn=3.*N(u+.02*F(u,vec2(5,6),60.,3),vec2(3,1),61.,2);float fault=.012*(floor(fn)+S(.40,.60,fract(fn)));
 float w=.030*F(u,vec2(2,1),1.,4)+.007*F(u,vec2(9,7),5.,4)+.0024*G(u,vec2(40,20),9.);float y=u.y+w+fault;
 float t=y*19.+.75*sin(6.2832*(2.*y)+1.)+.42*sin(6.2832*(3.*y)+4.)+.12*sin(6.2832*(7.*y)+2.6);float k=floor(t),f=t-k;vec3 a=H(vec2(k,0.),vec2(19.,1.),10.),b=H(vec2(k,1.),vec2(19.,2.),11.);
 float md=F(u,vec2(16,20),16.,5),gr=G(u,vec2(120,150),21.)*.6+G(u,vec2(250),22.)*.45,big=F(u,vec2(2,3),23.,5);float soft=step(.60,a.y);
 // joints: irregular vertical breaks, each bed on its own, only where the bed is stiff
 float jx=u.x*7.+a.x*7.+.30*F(u,vec2(7,19),12.,3);W(vec2(jx/7.,.5),vec2(7.,1.),.0,13.);float bk=floor(jx),bx=jx-bk;vec3 d=H(vec2(bk,k),vec2(7.,19.),14.);float jp=.2+.6*d.x;float jd=abs(bx-jp)/7.*4.;float jt=S(.030,.003,jd)*step(.62,d.z)*(1.-soft);float side=(step(jp,bx)*.0)+(d.y-.5);
 float prof=S(.0,.10+.10*a.z,f)*S(1.,.86-.12*a.x,f);float lam=t*(4.+floor(a.z*4.))+.5*F(u,vec2(5,30),17.,4);float lf=fract(lam),lm=S(.0,.30,lf)*S(1.,.75,lf);float li=H(vec2(floor(lam),3.),vec2(4096.,8.),18.).x;
 // fractured faces
 vec2 q=u+.018*vec2(md,big);W(q,vec2(9,15),.95,24.);float fac=(wD.x*(wI-.5)+wD.y*(fract(wI*7.3)-.5));W(q+.4,vec2(21,30),.95,25.);float fac2=(wD.x*(wI-.5)+wD.y*(fract(wI*7.3)-.5));
 float brk=S(.42,.72,N(u,vec2(3,5),26.,5));                                                                               // stretches where the bedding is smashed
 float pro=mix(.40+.40*a.x+.10*side,.24+.18*a.x,soft);pro+=.24*big;h=.14+pro*mix(.42,1.,mix(prof,1.,brk*.6))*.82+.075*md+.015*gr+(.26*fac+.14*fac2)*(1.-.6*soft)*(.5+.6*brk)-.13*jt+.05*(lm-.5)*mix(.5,1.,soft)+.04*(li-.5);
 vec3 c1=mix3(vec3(.445,.405,.345),vec3(.545,.50,.43),vec3(.635,.595,.525),clamp(b.x*.6+.2+.5*md,0.,1.));c1=mix(c1,vec3(.50,.40,.315),step(.72,b.y)*.55);c1=mix(c1,vec3(.40,.395,.375),soft*.6);
 A=c1*(.93+.14*md+.08*gr+.09*(lm-.5)*(.5+soft)+.14*(li-.5)+.25*fac);
 A=mix(A,A*vec3(1.05,.91,.74),S(.42,.85,N(u,vec2(3,3),30.,5))*.55);float des=S(.48,.86,N(u,vec2(11,2),35.,6));A=mix(A,vec3(.255,.245,.235),des*.55);
 float hol=S(.42,.18,h);A*=1.-.40*hol;A*=1.-.45*jt;float und=S(.12,.0,f)*(1.-.7*brk);A*=1.-.34*und;
 float ledge=S(.74,.98,f)*S(.54,.74,N(u,vec2(5,9),40.,5));A=mix(A,mix(vec3(.155,.18,.08),vec3(.27,.30,.15),N(u,vec2(100),44.,2)),ledge*.65);
 r=.86+.05*gr;c=1.-.45*jt-.40*und-.22*hol;
}`;
M.ROCK_MOSS = `
void M(vec2 u){
 vec2 w=vec2(F(u,vec2(3),1.,4),F(u,vec2(3),5.,4));vec2 q=u+.06*w;float big=F(q,vec2(2),9.,4),md=F(u,vec2(14),13.,5),gr=G(u,vec2(140),18.)*.6+G(u,vec2(250),19.)*.5;
 float e=VS(q,vec2(4),.95,20.,12.);float fac=wD.x*(wI-.5)+wD.y*(fract(wI*5.1)-.5);float ck=S(.05,.004,e)*S(.45,.62,N(u,vec2(3),22.,3));
 float rh=.36+.26*big+.36*fac*S(.0,.12,e)+.12*md+.018*gr-.16*ck;
 A=mix3(vec3(.315,.32,.305),vec3(.435,.43,.40),vec3(.54,.525,.485),clamp(.5+.8*md+.3*big+.4*fac,0.,1.))*(1.+.09*gr);A*=1.-.40*ck;A=mix(A,vec3(.26,.265,.245),S(.5,.85,N(u,vec2(3),23.,5))*.5);
 vec3 L1=lichen(u,vec2(6),24.,.55,.62);A=mix(A,vec3(.575,.595,.525)*(.72+.42*L1.y),L1.x*.55);
 // cushions of several sizes that pile up; dark clefts between them
 vec2 mq=u+.020*vec2(F(u,vec2(9),35.,3),F(u,vec2(9),38.,3));float z1=W(mq,vec2(7),.95,41.).x,i1=wI,z2=W(mq+.3,vec2(17),.95,42.).x,i2=wI,z3=W(mq+.6,vec2(38),.95,43.).x;
 float c1=sqrt(max(1.-z1*z1*1.5,0.)),c2=sqrt(max(1.-z2*z2*1.5,0.)),c3=sqrt(max(1.-z3*z3*1.4,0.));float cu=.46*c1*(.6+.4*i1)+.34*c2*(.6+.4*i2)+.20*c3;
 float cv=N(u,vec2(3),30.,5)*1.15+.16*ck-.22*md-.12*fac+.22*(cu-.5);float m=S(.50,.56,cv),thin=S(.42,.56,cv);
 float t1=1.-W(u+.003*md,vec2(118),.95,45.).x,t2=1.-W(u+.21,vec2(74),.95,46.).x;float tip=.55*S(.25,.95,t1)+.45*S(.25,.95,t2);                                          // shoot tips
 float lo=N(u,vec2(4),47.,4);vec3 mc=mix3(vec3(.095,.108,.058),vec3(.205,.222,.105),vec3(.365,.375,.195),clamp(.55*cu+.62*tip*cu+.40*(lo-.5)+.16*(i2-.5),0.,1.));mc=mix(mc,vec3(.335,.285,.155)*(.6+.8*tip),S(.58,.82,N(u,vec2(5),48.,4))*.55);
 A=mix(A,A*vec3(.70,.76,.58),thin*.7);A=mix(A,mc,m);h=rh*.62+.10+.02*thin;h=mix(h,h+.10+.30*cu+.060*tip,m);
 r=mix(.84,.97,m)+.03*gr;c=1.-.45*ck*(1.-m);c*=mix(1.,.30+.70*S(.18,.70,cu)*(.6+.4*tip),m);
}`;
M.SOIL = `
float peb(vec2 u,vec2 P,float s,float dens,float r0,out vec3 id,out float dm){vec2 x=u*P,i=floor(x),f=x-i;float m=0.;dm=0.;
 for(int y=-1;y<=1;y++)for(int k=-1;k<=1;k++){vec2 o=vec2(k,y);vec3 a=H(i+o,P,s),b=H(i+o,P,s+1.);if(b.x>dens)continue;vec2 d=o+.5+(a.xy-.5)*.8-f;d=rot(a.z*6.28)*d;d.y*=1.+.7*b.y;
  float an=atan(d.y,d.x);float R0=r0*(.45+.55*b.z)*(1.+.10*sin(an*3.+a.x*20.)+.07*sin(an*5.+a.y*30.));float l=length(d)/R0;if(l<1.){float z=sqrt(1.-l*l);if(z>dm){dm=z;m=S(1.,.88,l);id=vec3(a.z,b.y,b.z);}}}
 return m;}
void M(vec2 u){
 vec2 q=u+.010*vec2(F(u,vec2(10),1.,3),F(u,vec2(10),4.,3));
 float i1,i2,i3;vec2 z=W(q,vec2(12),.95,7.);i1=wI;float c1=sqrt(max(1.-sq2(z.x/(.35+.30*i1)),0.));z=W(q+.13,vec2(31),.95,8.);i2=wI;float c2=sqrt(max(1.-sq2(z.x/(.38+.30*i2)),0.));z=W(q+.3,vec2(76),.95,9.);i3=wI;float c3=sqrt(max(1.-sq2(z.x/(.42+.28*i3)),0.));float md=F(u,vec2(18),16.,5);
 float big=F(u,vec2(2),10.,4),g=G(u,vec2(220),12.);
 h=.28+.18*big+.13*md+.20*c1*S(.55,.9,i1)+.15*c2*S(.3,.7,i2)+.11*c3*(.5+.5*i3)+.02*g;
 float dry=clamp(S(.26,.62,h+.05*g)+.25*md,0.,1.);A=mix(vec3(.205,.155,.115),vec3(.375,.295,.215),dry);A*=.94+.10*i3*c3+.08*g+.10*md;A=mix(A,vec3(.42,.345,.26),S(.62,.9,N(u,vec2(3),14.,4))*.4*dry);
 vec3 id;float dm;float m=peb(u,vec2(9),20.,.45,.24,id,dm);vec3 pc=mix(vec3(.36,.345,.32),vec3(.56,.52,.46),id.x)*(.88+.12*dm+.08*g);A=mix(A,mix(pc,A,.35*(1.-dm)),m);h=mix(h,h*.6+.12+.24*dm,m);float rk=m;
 m=peb(u+.37,vec2(24),24.,.50,.26,id,dm);pc=mix(vec3(.33,.30,.27),vec3(.60,.55,.48),id.y)*(.88+.14*dm);A=mix(A,mix(pc,A,.3*(1.-dm)),m);h=mix(h,h*.75+.06+.12*dm,m);rk=max(rk,m);
 // fine roots and straw bits
 for(int k=0;k<3;k++){float s=30.+float(k)*3.;vec2 P=vec2(7.),x=u*P,i=floor(x),f=x-i;for(int y=-1;y<=1;y++)for(int kk=-1;kk<=1;kk++){vec2 o=vec2(kk,y);vec3 a=H(i+o,P,s),b=H(i+o,P,s+1.);if(b.x>.5)continue;
  vec2 d=rot(a.z*6.28)*(f-o-a.xy);float le=.18+.34*b.y;d.y+=.10*sin(d.x*7.+b.z*6.)*b.z;float t=abs(d.x)/le;float wd=(.0065+.006*b.z)*(1.-.5*t);float l=S(wd,wd*.4,abs(d.y))*step(t,1.);if(l>0.){A=mix(A,mix(vec3(.30,.215,.145),vec3(.55,.46,.31),b.z),l*.9);h=mix(h,max(h,.40+.10*b.y)+.05,l);}}}
 r=.95-.22*rk;c=S(.10,.48,h+.10*c2)*.55+.45;
}`;
M.SOIL_LITTER = `
float xl(vec3 q){return dot(q,vec3(.3,.5,.2));}
void M(vec2 u){
 float g=G(u,vec2(200),1.),n=F(u,vec2(20),2.,4);h=.12+.05*n+.02*g;A=mix(vec3(.225,.18,.14),vec3(.32,.255,.195),N(u,vec2(26),7.,3))*(1.+.12*g);r=.95;c=.72;
 float sz=1.2;
 for(int k=0;k<12;k++){float fk=float(k);vec2 P=vec2(k<4?15.:k<9?12.:9.);vec2 x=u*P,i=floor(x),f=x-i;float dens=k<9?.95:(k<11?.55:.38);
  for(int y=-1;y<=1;y++)for(int kk=-1;kk<=1;kk++){vec2 o=vec2(kk,y);vec3 a=H(i+o,P,10.+fk),b=H(i+o,P,30.+fk),d=H(i+o,P,50.+fk);if(b.x>dens)continue;
   vec2 p=(f-o-a.xy)/P*sz;p=rot(a.z*6.2832)*p;float le=mix(.030,k<4?.078:k<9?.098:.130,b.y*b.y*.6+b.y*.4);p/=le;p.y+=(d.x-.5)*.35*(p.x*p.x-.1);p.x+=.5;float ax=p.x,ay=abs(p.y);
   float wd=mix(.15,.27,b.z);float w=ax>0.&&ax<1.?wd*pow(sin(3.1416*pow(ax,mix(.70,.95,d.y))),.85):0.;w*=1.+.05*sin(ax*46.+d.z*9.)*step(.55,d.y);                 // some toothed margins
   float sd=ay-w;bool stem=ax>-.24&&ax<.02&&abs(p.y+.12*ax*ax)<.011;
   if((sd<0.&&ax>0.&&ax<1.)||stem){
    float mid=S(.013,.004,ay),lat=abs(fract((ax-ay*1.15)*9.+d.z)-.5);float vn=max(mid,S(.075,.02,lat)*.55*S(.0,.02,ay));
    float ed=S(-.035,.0,sd);float nz=F(p*vec2(.21,.33)+a.xy,vec2(16.),60.+fk,3);
    float hole=S(.60,.66,F(p*.13+b.xy*3.,vec2(32.),66.,2)*.6+.3*d.y);if(hole>.5&&!stem&&k<10)continue;
    float curl=(d.x-.30)*1.05*ay*ay/(wd*wd)*.32+(d.z-.35)*.75*sq2(ax-.45)+.07*nz;float hl=.12+.054*fk+.12*a.x*.4+curl*.42+.028*mid-.014*vn*.4;
    if(hl>h-.015){float t=d.z*.75+.25*b.z;vec3 q=t<.30?mix(vec3(.215,.15,.10),vec3(.35,.23,.14),t/.30):t<.62?mix(vec3(.43,.275,.145),vec3(.56,.395,.215),(t-.30)/.32):t<.88?mix(vec3(.55,.435,.27),vec3(.66,.575,.40),(t-.62)/.26):mix(vec3(.60,.46,.15),vec3(.45,.455,.17),(t-.88)/.12);
     q=mix(vec3(xl(q)),q,.80)*(.62+.036*fk);q*=1.+.26*nz+.05*g;q=mix(q,q*.66,ed*.7);q=mix(q,q*(k<5?.76:1.16),vn*.7);q=mix(q,vec3(.13,.095,.07),S(.42,.8,nz+.35*(.6-d.y))*.75);if(stem)q=vec3(.30,.20,.12);
     A=q;h=max(hl,h*.6+.02);r=.80-.22*step(.6,b.z)*step(d.z,.5)+.06*nz;c=mix(.75,1.,fk/11.)-.15*ed;}}}}
 // pine needles in loose pairs
 for(int k=0;k<4;k++){float s=120.+3.*float(k);vec2 P=vec2(13.),x=u*P,i=floor(x),f=x-i;for(int y=-1;y<=1;y++)for(int kk=-1;kk<=1;kk++){vec2 o=vec2(kk,y);vec3 a=H(i+o,P,s),b=H(i+o,P,s+1.);if(b.x>.55)continue;
  vec2 d=rot(a.z*6.28)*((f-o-a.xy)/P*sz);float le=.030+.022*b.y,t=d.x/le;if(abs(t)>1.)continue;d.y+=(b.z-.5)*.010*t*t;float sp=.0016+.0026*(t*.5+.5)*b.y;float ay=min(abs(d.y-sp),abs(d.y+sp))/.00125;if(ay<1.){float hl=.50+.055*float(k)+.12*b.x*t+.05*(1.-ay*ay);if(hl>h-.02){h=max(hl,h+.01);A=mix(vec3(.30,.20,.115),vec3(.52,.385,.225),b.y*.6+.4*(1.-ay*ay));r=.7;c=1.;}}}}
 // twigs
 for(int k=0;k<2;k++){float s=80.+3.*float(k);vec2 P=vec2(4.+float(k)*2.),x=u*P,i=floor(x),f=x-i;for(int y=-1;y<=1;y++)for(int kk=-1;kk<=1;kk++){vec2 o=vec2(kk,y);vec3 a=H(i+o,P,s),b=H(i+o,P,s+1.);if(b.x>.62)continue;
  vec2 d=rot(a.z*6.28)*((f-o-a.xy)/P*sz);float le=.05+.075*b.y;d.y+=.006*sin(d.x*50.+b.z*6.)+.0025*sin(d.x*140.);float t=d.x/le;float wd=(.0030+.0032*b.z)*(1.-.35*t);
  float ay=abs(d.y)/wd;vec2 dd=d-vec2(le*.1,0.);dd=rot(.75*(b.z>.5?1.:-1.))*dd;float a2=abs(dd.y)/(wd*.6);bool tw=abs(t)<1.&&ay<1.,sb=dd.x>0.&&dd.x<le*.45&&a2<1.;
  if(tw||sb){float z=sqrt(1.-sq2(tw?ay:a2));float hl=.70+.10*b.y+.16*z;if(hl>h){h=hl;A=mix(vec3(.245,.195,.155),vec3(.44,.385,.32),z*.7+.3*b.z)*(1.+.22*G(u,vec2(90),88.));r=.86;c=1.;}}}}
}`;
M.MUD = `
void M(vec2 u){
 vec2 q=u+.03*vec2(F(u,vec2(4),1.,3),F(u,vec2(4),4.,3));float big=F(q,vec2(3),8.,4),md=F(u,vec2(13),12.,5),g=G(u,vec2(180),17.),g2=F(u,vec2(64),18.,3);
 float lum=0.;{vec2 z=W(q,vec2(15),.95,20.);lum=(1.-z.x)*S(.35,.8,wI);}
 h=.46+.30*big+.16*md+.12*lum+.030*g2+.012*g;
 // drying skin: polygon cracks on the higher ground
 float e=V(u+.010*vec2(md,F(u,vec2(13),22.,4)),vec2(13),.85,26.)/13.*2.;float up=S(.56,.74,h+.20*N(u,vec2(3),27.,3)-.02);float ck=S(.0068,.0012,e)*up;float cr=S(.030,.006,e)*up;h+=.03*up*(1.-cr);h-=.20*ck;
 float wet=S(.52,.36,h);                                                                                               // water film in the hollows
 A=mix(vec3(.345,.285,.215),vec3(.415,.35,.27),S(.45,.8,h))*(1.+.10*g2+.06*g);A=mix(A,A*vec3(.64,.62,.60),S(.62,.40,h));A*=1.-.45*ck;
 float gt=pits(u+.004*md,vec2(24),30.,.22,.30);A=mix(A,mix(vec3(.36,.33,.29),vec3(.50,.46,.40),N(u,vec2(30),31.,1)),S(.1,.4,gt)*.75*(1.-wet));h+=.09*gt*(1.-wet*.8);
 float bits=step(.985,H(floor(u*170.),vec2(170.),33.).x);A=mix(A,vec3(.20,.15,.10),bits*.6);
 float level=.375;float pud=S(level+.012,level-.004,h);h=mix(h,level+.004*G(u,vec2(20),35.),pud);A=mix(A,vec3(.175,.15,.115),pud*.75);
 r=mix(.80,.42,S(.62,.38,h))+.05*g2;r=mix(r,.07,pud);c=1.-.45*ck-.10*lum*0.;
}`;
M.SAND_PEBBLE = `
void M(vec2 u){
 float g=G(u,vec2(256),1.),g1=G(u,vec2(140),2.),n=F(u,vec2(3),3.,5),md=F(u,vec2(22),8.,3);float rp=G(vec2(u.x+.05*G(u,vec2(3),12.),u.y+.04*G(u,vec2(4),13.)),vec2(4.,15.),14.);
 h=.26+.07*n+.045*rp+.035*md+.02*g+.02*g1;A=mix(vec3(.545,.47,.365),vec3(.675,.60,.485),clamp(.5+.5*n+.25*rp,0.,1.));
 vec3 gn=H(floor(u*300.),vec2(300.),15.);A*=.90+.20*gn.x;A=mix(A,vec3(.31,.27,.235),step(.95,gn.y)*.7);A=mix(A,vec3(.80,.77,.71),step(.95,gn.z)*.6);A*=1.+.07*g;
 A=mix(A,A*vec3(.72,.70,.67),S(.55,.85,N(u,vec2(3),16.,4))*.6);r=.93;c=1.;
 for(int k=0;k<4;k++){float fk=float(k);vec2 P=vec2(k==0?38.:k==1?24.:k==2?13.:7.);vec2 x=u*P,i=floor(x),f=x-i;float dens=(k==0?.55:k==1?.42:k==2?.34:.24);dens*=.35+1.3*N(u,vec2(3),18.,3);
  for(int y=-1;y<=1;y++)for(int kk=-1;kk<=1;kk++){vec2 o=vec2(kk,y);vec3 a=H(i+o,P,20.+fk),b=H(i+o,P,30.+fk),e=H(i+o,P,40.+fk);if(b.x>dens)continue;
   vec2 d=o+.5+(a.xy-.5)*.8-f;d=rot(a.z*6.28)*d;d.y*=1.+.85*b.y;float an=atan(d.y,d.x);float R0=(k==0?.30:.36)*(.5+.5*b.z)*(1.+.09*sin(an*2.+a.x*20.)+.07*sin(an*3.+a.y*30.)+.03*sin(an*7.+a.x*50.));float l=length(d)/R0;
   if(l<1.18){float z=l<1.?pow(1.-l*l,.42):0.;float sc=R0/P.x*1.5/.025;float hp=h*.35+.17+z*sc*.62;
    if(l<1.&&hp>h){vec3 q=mix3(vec3(.36,.355,.35),vec3(.53,.50,.45),vec3(.76,.73,.67),e.x);q=mix(q,vec3(.52,.375,.30),step(.80,e.y)*.8);q=mix(q,vec3(.34,.375,.35),step(.86,e.z)*.8);
      float bd=sin(d.y*30./R0*.3+e.y*20.+2.*md);q*=1.+.05*bd*step(.5,e.z)+.09*g1+.08*md;A=q*(.80+.22*z);h=mix(h,hp,S(1.,.92,l));r=.46+.22*e.y;c=mix(.7,1.,S(.0,.5,z));}
    else if(l>=1.){A*=mix(.74,1.,S(1.,1.18,l));}}}}
}`;
M.GRASS_GROUND = `
void M(vec2 u){
 float g=G(u,vec2(200),1.),lo=N(u,vec2(3),2.,4);A=mix(vec3(.125,.12,.065),vec3(.21,.19,.11),N(u,vec2(30),6.,3))*(1.+.15*g);h=.05+.06*N(u,vec2(14),8.,3);r=.95;c=.5;float sz=1.2;
 for(int k=0;k<16;k++){float fk=float(k),q=fk/15.;vec2 P=vec2(k<5?34.:k<10?30.:24.);vec2 x=u*P,i=floor(x),f=x-i;
  for(int y=-1;y<=1;y++)for(int kk=-1;kk<=1;kk++){vec2 o=vec2(kk,y);vec3 a=H(i+o,P,20.+fk),b=H(i+o,P,40.+fk);
   vec2 p=(f-o-a.xy)/P*sz;float cl=G((i+o+a.xy)/P,vec2(9),70.)*2.6;p=rot(a.z*3.6+cl+3.1*step(.6,b.z))*p;float le=(k<10?.030:.038)*(.50+.50*b.y);float t=p.x/le;if(abs(t)>1.)continue;
   p.y+=(b.x-.5)*.011*(t*t-.3);float tt=t*.5+.5;float wd=(.0021+.0019*b.z)*(1.-tt*tt*tt*.95)*(.70+1.3*tt*(1.-tt));float ay=abs(p.y)/wd;if(ay>1.)continue;
   float hl=.10+.60*q+.24*tt*b.x+.09*(1.-ay*ay)-.05*S(.3,.0,ay)+.06*(b.y-.5);if(hl<h)continue;h=hl;
   float dry=step(.80+.12*lo,fract(b.z*7.7+a.x));vec3 gc=mix3(vec3(.165,.225,.075),vec3(.265,.335,.115),vec3(.395,.45,.19),clamp(.30*b.y+.45*tt+.28*lo-.05,0.,1.));gc=mix(gc,gc*vec3(1.16,1.0,.74),fract(b.y*9.)*.6);
   gc=mix(gc,mix(vec3(.45,.375,.225),vec3(.62,.54,.35),b.y),dry*(.75+.25*tt));gc*=.66+.38*q+.08*(1.-ay*ay);gc*=1.+.13*S(.25,.0,ay)*step(.0015,wd);A=gc;r=.62+.12*b.z+.15*dry;c=.62+.38*q;}}
 // a few clover leaves
 {vec2 P=vec2(15.),x=u*P,i=floor(x),f=x-i;for(int y=-1;y<=1;y++)for(int kk=-1;kk<=1;kk++){vec2 o=vec2(kk,y);vec3 a=H(i+o,P,90.),b=H(i+o,P,91.);if(b.x>.16+.25*S(.5,.75,N(u,vec2(3),92.,2)))continue;vec2 p=rot(a.z*6.28)*(f-o-a.xy)/P*sz;
  for(int j=0;j<3;j++){vec2 d=rot(float(j)*2.0944)*p;d.x-=.0072;float l=length(d*vec2(1.,1.12))/(.0066*(.75+.35*b.y));float no=S(.0,.35,abs(d.y)/.0066-(d.x-.0045)/.004*.4);if(l<1.&&no>.2){float hl=.86+.08*(1.-l)+.05*b.z-.05*S(.0011,.0,abs(d.y));if(hl>h){h=hl;A=mix(vec3(.20,.31,.115),vec3(.31,.42,.18),b.y)*(.88+.2*l);A=mix(A,vec3(.45,.54,.33),S(.16,.0,abs(l-.55))*.35);r=.6;c=1.;}}}}}
}`;
M.BARK_PINE = `
void M(vec2 u){
 vec2 w=vec2(F(u,vec2(5,4),1.,4),F(u,vec2(5,4),5.,4));vec2 q=u+vec2(.045,.060)*w;vec2 P=vec2(8.,3.);
 float e=V(q,P,.95,9.);vec2 D=wD;float id=wI;vec3 a=H(wC,P,10.);float em=e*.12;                                               // metres to the fissure
 float n1=F(u,vec2(11,8),12.,5),g=G(u,vec2(150,110),17.),g2=F(u,vec2(48,30),18.,3);
 float d=em+.0055*n1+.0025*g2;float pl=S(.0008,.0085,d);
 // each plate is a stack of papery flakes: contour terraces of a tilted, noisy field
 float tl=(D.x*(a.x-.5)*1.3+D.y*(a.y-.35)*1.1)+.75*F(q,vec2(9,6),20.,4)+a.z*3.;float t=tl*6.2+.5*n1+.12*g2;float k=floor(t),f=t-k;float st=S(.0,.13,f);vec3 fk=H(vec2(k,floor(id*50.)),vec2(64.),24.);
 float lev=(k+st-a.z*3.*6.2)/6.2;float lip=S(.14,.0,f);
 h=.16+pl*(.42+.20*a.x+.17*clamp(lev,-1.,1.))+.035*g2*pl+.018*g+.05*n1*(1.-pl);h=clamp(h,0.,1.);
 vec3 pc=mix3(vec3(.295,.245,.215),vec3(.395,.33,.285),vec3(.485,.43,.385),clamp(fk.x*.5+.25+.35*g2+.4*n1,0.,1.));pc=mix(pc,vec3(.445,.30,.215),S(.45,.95,fk.y)*.60);pc*=1.+.09*g+.10*g2;
 pc=mix(pc,pc*.60,lip*.65);pc=mix(pc,pc*1.15,S(.13,.2,f)*S(.4,.2,f)*.6);
 float lam=G(u+.01*w,vec2(34.,70.),26.)*.7;vec3 fc=mix(vec3(.115,.078,.06),vec3(.27,.155,.10),S(-.4,.6,lam+.6*n1));                      // fissure floor: red-brown layered cork
 A=mix(fc,pc,pl);float lic=S(.62,.80,N(u,vec2(5),30.,5))*pl;A=mix(A,vec3(.48,.505,.43)*(1.+.15*g),lic*.55);
 A*=1.-.30*S(.018,.002,d)*pl;r=.90+.04*g;c=mix(.38,1.,S(-.002,.014,d))*(1.-.35*lip*pl);
}`;
M.BARK_BROAD = `
void M(vec2 u){
 // interlacing vertical ridges with rough corky crests and dark furrows: camphor / elm
 vec2 q=vec2(u.x+.040*F(u,vec2(4,2),1.,3)+.009*F(u,vec2(14,8),5.,4),u.y+.03*F(u,vec2(4,3),9.,3));
 float a=G(q,vec2(9.,2.),11.)+.45*G(q+vec2(.05,.2),vec2(17.,4.),12.)+.20*G(q,vec2(36.,10.),13.);float rd=abs(a);float fu=S(.26,.03,rd),rg=S(.03,.44,rd);
 float g=G(u,vec2(150,90),14.),g2=F(u,vec2(46,24),15.,4),fb=G(vec2(u.x,u.y+.1*G(vec2(u.x,.5),vec2(90.,1.),17.)),vec2(120,9),18.),md=F(u,vec2(12,9),19.,4);
 // crests crumble into scaly blocks
 vec2 bq=u+.012*vec2(md,g2);float be=V(bq,vec2(20.,13.),.9,22.)*.045;vec3 bi=H(wC,vec2(20.,13.),23.);float cb=S(.0042,.0006,be)*rg*S(.30,.55,N(u,vec2(6,5),24.,3));
 h=.16+.54*rg*(.80+.22*bi.x)+.10*md*rg-.13*cb+.10*g2*(.4+.6*rg)+.035*fb+.016*g;
 A=mix3(vec3(.255,.22,.185),vec3(.365,.33,.285),vec3(.465,.435,.39),clamp(rg*.60+.35*g2+.12*fb+.22*(bi.y-.5)+.2*md,0.,1.));A*=1.+.10*g+.08*fb;A=mix(A,vec3(.145,.115,.09)*(1.+.55*g2+.25*fb+.3*md),fu*.78);A*=1.-.38*cb;
 vec3 L1=lichen(u,vec2(4),34.,.55,.66),L2=lichen(u,vec2(9),38.,.40,.6);A=mix(A,mix(vec3(.475,.50,.435),vec3(.40,.44,.345),step(.5,L1.z))*(.68+.46*L1.y+.10*g),L1.x*(.70-.5*fu));h+=.035*L1.x*L1.y;
 A=mix(A,vec3(.555,.57,.515)*(.70+.40*L2.y),L2.x*.5*(1.-fu));
 float ms=S(.60,.80,N(u,vec2(3,2),44.,6)+.12*fu);float mt=N(u,vec2(110),48.,2);A=mix(A,mix(vec3(.125,.145,.065),vec3(.265,.29,.135),mt),ms*.70);h+=.06*ms*mt;
 r=.90+.04*g+.05*ms;c=(1.-.58*fu)*(1.-.35*cb)*(1.-.2*ms*(1.-mt));
}`;
M.BAMBOO = `
void M(vec2 u){
 float y=u.y+.0035*G(u,vec2(4,1),1.);float d=(fract(y)-.5)*.6;                                                                 // metres from the node
 float fib=G(u,vec2(110,2),2.)*.5+G(u,vec2(230,4),3.)*.5,lo=N(u,vec2(3,2),4.,4),md=F(u,vec2(14,4),8.,4),g=G(u,vec2(200),12.);
 A=mix3(vec3(.265,.36,.125),vec3(.36,.445,.165),vec3(.49,.505,.23),clamp(lo+.12*md,0.,1.));A*=1.+.055*fib+.05*md;
 h=.56+.05*md*.4+.025*fib+.006*g;
 float sc=S(.0028,.0010,abs(d+.0040));float rg=S(.0095,.0,abs(d-.0042));rg=rg*rg*(3.-2.*rg);h+=.34*rg-.26*sc;                  // sheath scar below, swollen ring above
 A=mix(A,vec3(.44,.40,.22),rg*.45);A=mix(A,vec3(.25,.205,.13),sc*.85);
 float bl=S(-.052,-.006,d)*(1.-S(-.0055,-.004,d))*(.55+.45*N(u,vec2(20,8),14.,3));A=mix(A,vec3(.68,.71,.645),bl*.50);           // waxy bloom under the node
 float bk=S(.60,.86,N(u,vec2(8,3),18.,6));A=mix(A,vec3(.215,.215,.12),bk*.45);float sp=pits(u,vec2(17,12),24.,.16,.12);A=mix(A,vec3(.22,.19,.12),sp*.5);
 float sk=S(.80,.94,R(u+vec2(.01*G(u,vec2(3,4),26.),0.),vec2(26,2),27.,2))*S(.56,.7,N(u,vec2(5,3),29.,3));A=mix(A,vec3(.56,.55,.36),sk*.4);h-=.03*sk;             // scratches
 r=.36+.12*lo*.5+.28*bl+.16*bk+.05*fib+.10*rg;c=1.-.55*sc;
}`;
M.METAL_BRONZE = `
void M(vec2 u){
 float g=G(u,vec2(190),1.),g2=F(u,vec2(50),2.,3),n=F(u,vec2(3),5.,6);vec2 z=W(u+.008*g2,vec2(17),.95,11.);float ham=z.x*z.x;                    // planished hammer marks
 h=.62-.16*ham+.06*n+.03*g2;float hol=S(.62,.46,h+.10*g2);
 vec3 br=mix(vec3(.50,.375,.225),vec3(.645,.51,.315),N(u,vec2(5),14.,4));br=mix(br,vec3(.34,.235,.16),S(.5,.8,N(u,vec2(4),18.,5))*.75);        // brown oxide
 float vp=N(u,vec2(2),24.,8)+.34*hol+.12*g2+.05*g-.05;float ver=S(.48,.86,vp),thick=S(.74,.92,vp);
 vec3 vc=mix(vec3(.205,.275,.235),vec3(.36,.455,.395),clamp(.5+.7*g2+.3*thick,0.,1.));vc=mix(vc,vec3(.27,.375,.41),S(.6,.85,N(u,vec2(9),30.,3))*.35);
 A=mix(br*(1.+.05*g),vec3(.255,.225,.165),S(.40,.60,vp)*.55);A=mix(A,vc,ver*(.62+.34*thick));h+=.09*thick*(1.+.8*g2)+.03*ver;
 float pt=pits(u,vec2(18),34.,.30,.22);h-=.12*pt;A=mix(A,vec3(.20,.24,.20),pt*.7);
 float run=S(.60,.9,N(u,vec2(12,1),36.,4));A=mix(A,vec3(.33,.46,.40),run*.25);
 r=mix(.34+.10*N(u,vec2(9),40.,4),.84,ver)+.04*g+.2*pt;c=1.-.4*pt-.18*hol;
}`;
M.METAL_GOLD = `
void M(vec2 u){
 // fire-gilt / gold leaf over red bole: overlapping leaf squares, burnished rubs, fine scratches, dust in hollows
 vec2 q=u*6.+.05*vec2(G(u,vec2(12),1.),G(u,vec2(12),2.));vec2 i=floor(q),f=q-i;vec3 a=H(i,vec2(6.),3.);float le=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float seam=S(.030,.0,le+.012*G(u,vec2(60),4.))*step(.25,a.z);
 float g=G(u,vec2(220),5.),n=F(u,vec2(5),6.,5),wr=F(u,vec2(26),12.,3);
 A=mix(vec3(.80,.60,.265),vec3(.915,.735,.375),clamp(.5+.6*n+.11*(a.x-.5),0.,1.));A*=1.+.03*g;h=.66+.10*n*.6+.09*wr+.018*(a.y-.5)+.03*seam;
 float ws=N(u,vec2(6),16.,6)+.05*seam;float wear=S(.72,.79,ws),deep=S(.82,.86,ws);A=mix(A,vec3(.52,.225,.13)*(1.+.12*g),wear*.75);A=mix(A,vec3(.30,.22,.16),deep*.8);h-=.12*wear+.14*deep;
 float sc=0.;for(int k=0;k<3;k++){mat2 m=k==0?mat2(3,1,-1,3):k==1?mat2(1,-2,2,1):mat2(4,-3,3,4);float s=G(m*u,vec2(3.,70.),22.+float(k));sc=max(sc,S(.045,.0,abs(s))*S(.15,.5,G(m*u,vec2(3.,9.),26.+float(k))));}
 A*=1.-.10*sc;h-=.05*sc;float du=S(.5,.9,N(u,vec2(3),30.,5));A=mix(A,vec3(.50,.40,.245),du*.30);
 r=.20+.09*(.5+.5*wr)+.16*du+.08*sc+.03*(a.x-.5);r=mix(r,.62,wear);r=mix(r,.8,deep);c=1.-.25*deep-.10*sc;
}`;
M.IRON = `
void M(vec2 u){
 float g=G(u,vec2(200),1.),g2=F(u,vec2(56),2.,3),n=F(u,vec2(3),5.,5);vec2 z=W(u+.01*g2,vec2(9,11),.95,10.);float ham=z.x*z.x;float hi=wI;vec2 z2=W(u+.4,vec2(14),.95,11.);
 h=.64-.20*ham-.10*z2.x*z2.x+.05*n+.03*g2;
 A=mix(vec3(.29,.292,.305),vec3(.405,.40,.395),clamp(.45+.5*n+.25*(hi-.5)+.2*g2,0.,1.))*(1.+.07*g);                        // forge scale, blue-black
 float sp=N(u,vec2(6),14.,5);float sl=S(.60,.62,sp);A=mix(A,A*1.22,sl*.6);h-=.05*sl;
 float rs=N(u,vec2(2),20.,7)+.10*S(.6,.4,h)+.06*g2;float ru=S(.56,.84,rs)*(.75+.4*g2),rh=S(.76,.9,rs);ru=clamp(ru,0.,1.);
 vec3 rc=mix3(vec3(.235,.155,.115),vec3(.36,.22,.145),vec3(.47,.30,.18),clamp(.45+.8*g2+.3*rh,0.,1.))*(1.+.15*g);A=mix(A,rc,ru*.88);h+=ru*(.05*g2+.03*g)+.07*rh*(.5+g2);
 float pt=pits(u,vec2(30),30.,.5,.30)*(.25+.75*ru);h-=.16*pt;A*=1.-.4*pt;
 r=mix(.46+.08*g2-.08*sl,.90,ru);c=1.-.45*pt;
}`;
M.CLOTH = `
void M(vec2 u){
 // plain weave, 72 x 72 threads: uneven hand-spun hemp with slubs, visible twist
 float T0=72.;vec2 q=u*T0+.16*vec2(G(u,vec2(9,36),1.),G(u,vec2(36,9),2.));vec2 i=floor(q),f=q-i-.5;float ck=mod(i.x+i.y,2.);
 vec3 wa=H(vec2(i.x,0.),vec2(T0,1.),3.),we=H(vec2(i.y,1.),vec2(T0,2.),4.);
 float sw=1.+.22*G(u,vec2(T0,7.),5.)+.30*S(.45,.8,G(u,vec2(T0,5.),6.)),se=1.+.22*G(u,vec2(7.,T0),7.)+.30*S(.45,.8,G(u,vec2(5.,T0),8.));
 float wx=.44*min(sw,1.12),wy=.44*min(se,1.12);float ax=abs(f.x)/wx,ay=abs(f.y)/wy;float px=sqrt(max(1.-ax*ax,0.)),py=sqrt(max(1.-ay*ay,0.));
 float cx=cos(f.y*3.1416)*(ck>.5?1.:-1.),cy=cos(f.x*3.1416)*(ck>.5?-1.:1.);float hx=px*.40+.30*cx,hy=py*.40+.30*cy;if(ax>1.)hx=-1.;if(ay>1.)hy=-1.;bool top=hx>hy;float hh=max(hx,hy);
 float tw=top?sin((f.y*9.+f.x*7.)*1.+wa.y*6.):sin((f.x*9.+f.y*7.)+we.y*6.);
 h=hh<-.5?.14:.42+.48*hh+.045*tw;float id=top?wa.x:we.x,sl=top?sw:se;
 A=mix(vec3(.665,.63,.555),vec3(.785,.755,.685),id*.7+.3*N(u,vec2(3),9.,4));A*=.86+.17*S(.0,.8,h)+.045*tw;A=mix(A,vec3(.60,.545,.44),S(1.2,1.4,sl)*.45);
 float fz=S(.93,.99,R(u*mat2(2,1,-1,2),vec2(17),12.,2));A=mix(A,vec3(.84,.82,.77),fz*.35);h+=.06*fz;if(hh<-.5){A=vec3(.42,.39,.33);}
 r=.90;c=S(-.02,.55,h)*.6+.4;
}`;
M.SILK = `
void M(vec2 u){
 // satin ground with a damask of cloud-scrolls: same colour, different float direction
 vec2 q=fract(u*mat2(1,1,-1,1)*2.)-.5;float l=length(q);float an=atan(q.y,q.x);float pa=abs(fract(an*.79577+.25)-.5)*1.2566;vec2 pc=l*vec2(cos(pa),sin(pa))-vec2(.185,0.);float ros=length(pc)-.108;float mo=S(.008,-.008,ros)*S(-.030,-.018,abs(ros+.030)-.030+.0)*1.;mo=max(mo*S(-.022,-.034,ros),S(.008,-.008,abs(ros+.006)-.007));mo=max(mo,S(.006,-.006,l-.040));for(int k=0;k<10;k++){float ta=float(k)*.62832;mo=max(mo,S(.007,.002,length(q-.085*vec2(cos(ta),sin(ta)))-.006));}
 vec2 q2=fract(u*mat2(1,1,-1,1)*2.+.5)-.5;float sp=length(q2)*20.-atan(q2.y,q2.x)*1.9099;float sc=S(.17,.12,length(q2))*S(.72,.45,abs(fract(sp/6.2832*1.)-.5)*2.);mo=max(mo,sc);
 float wy=G(u,vec2(150.,3.),1.)*.6+G(u,vec2(256.,9.),2.)*.4,wx=G(u,vec2(4.,110.),3.)*.7+G(u,vec2(12.,240.),4.)*.3;
 float t=mix(wy,wx,mo);h=.55+.16*t+.10*mo+.05*G(u,vec2(3),5.);A=mix(vec3(.765,.75,.71),vec3(.80,.785,.745),mo)*(1.+.035*t);A*=.98+.04*N(u,vec2(3),6.,3);
 float sl=S(.90,.99,R(u,vec2(3.,60.),8.,1))*S(.35,.7,G(u,vec2(5.,60.),9.));A*=1.-.05*sl;h+=.10*sl;
 r=mix(.36,.56,mo)+.05*t;c=1.;
}`;
M.THATCH = `
void M(vec2 u){
 // courses of straw: the butt ends of every course overhang the one below
 float n=3.;h=.03;A=vec3(.12,.095,.065);r=.95;c=.25;float co=0.;
 for(int k=0;k<12;k++){float fk=float(k);float Px=k<4?58.:k<9?66.:48.;vec2 P=vec2(Px,n);float x0=u.x*Px+fk*.37;float ix=floor(x0);
  for(int j=-1;j<=1;j++){float id=ix+float(j);
   for(int m=0;m<2;m++){float yb=u.y*n;float rowr=floor(yb)+float(m);vec3 a=H(vec2(id,rowr),P,10.+fk),b=H(vec2(id,rowr),P,40.+fk);
    float rag=.42*(a.x*a.x)+.16*G(vec2(u.x,rowr/n+.1),vec2(9.,n),70.)+.08*G(vec2(u.x,rowr/n+.1),vec2(23.,n),71.);float t=yb-rowr+rag;                                             // t: 0 at the butt end, grows upward
    
    float sx=x0-id-.5+(a.y-.5)*.9+(b.x-.5)*1.5*(t-.4)+.18*sin(t*4.+b.y*6.);float wd=.20+.17*b.z;float ay=abs(sx)/wd;if(ay>1.||t<.0||t>1.45)continue;
    float z=sqrt(1.-ay*ay);float hl=.30+.34*(1.-t)+.22*fk/11.+.10*z+.10*(b.y-.5);if(hl<h)continue;h=hl;
    vec3 q=mix3(vec3(.34,.275,.18),vec3(.52,.445,.30),vec3(.68,.605,.43),clamp(b.x*.8+.2*z,0.,1.));q=mix(q,vec3(.42,.405,.37),S(.35,.75,N(u,vec2(3,3),60.,4))*.65);q=mix(q,vec3(.23,.18,.13),step(.86,a.z)*.7);
    float end=S(.05,.0,t);q=mix(q,vec3(.72,.65,.48),end*.5);q*=.66+.40*z;q*=mix(.42,1.,S(1.15,.70,t));q*=.80+.22*fk/11.;q*=1.+.10*G(u,vec2(200,30),64.);A=q;r=.78+.12*b.z;c=mix(.45,1.,S(1.,.70,t));}}}
 float ms=S(.66,.84,N(u,vec2(4),80.,5));A=mix(A,vec3(.22,.25,.12)*(.7+.6*N(u,vec2(120),84.,2)),ms*.55);
}`;
M.PAPER = `
void M(vec2 u){
 float n=N(u,vec2(3),1.,6),g=G(u,vec2(200),7.),cl=F(u,vec2(26),8.,4);A=mix(vec3(.82,.775,.665),vec3(.89,.86,.775),n)*(1.+.02*g+.025*cl);h=.5+.18*cl+.06*g+.10*(n-.5);
 float ld=sin(u.y*6.2832*64.);A*=1.+.010*ld;h+=.03*ld;                                                                              // laid lines of the screen
 for(int k=0;k<5;k++){float s=20.+3.*float(k);vec2 P=vec2(9.+float(k)*2.),x=u*P,i=floor(x),f=x-i;for(int y=-1;y<=1;y++)for(int kk=-1;kk<=1;kk++){vec2 o=vec2(kk,y);vec3 a=H(i+o,P,s),b=H(i+o,P,s+1.);vec2 d=rot(a.z*6.28)*(f-o-a.xy);float le=.25+.40*b.y;
  d.y+=.22*(b.x-.5)*sin(d.x*4.+b.z*6.)*1.6;float t=abs(d.x)/le;float wd=.012+.012*b.z;float l=S(wd,.0,abs(d.y))*step(t,1.)*S(1.,.7,t);A=mix(A,b.z>.86?vec3(.60,.50,.34):vec3(.925,.905,.84),l*.42);h+=.14*l;}}
 float st=S(.60,.86,N(u,vec2(2),50.,5));A=mix(A,A*vec3(.93,.87,.74),st*.6);r=.88+.05*g;c=1.;
}`;
M.FUR_SHORT = `
void M(vec2 u){
 // hair lies along v (root at the top, tip pointing down), gathered in soft locks
 float w=.022*G(u,vec2(5,3),1.)+.0055*G(u,vec2(14,7),2.);float lock=R(vec2(u.x+w,u.y),vec2(11.,3.),3.,2);h=.06;A=vec3(.155,.125,.10);r=.7;c=.35;float un=N(u,vec2(4,3),6.,4);
 for(int k=0;k<18;k++){float fk=float(k),q=fk/17.;float Px=k<6?92.:k<11?80.:66.;float ny=k<9?6.:5.;float x0=(u.x+w*(.7+.5*q))*Px+fk*.41;float ix=floor(x0);
  for(int j=-1;j<=1;j++){float id=ix+float(j);vec3 e=H(vec2(id,fk),vec2(Px,32.),9.);float yy=u.y*ny+e.x*ny;float ro=floor(yy);vec3 a=H(vec2(id,ro),vec2(Px,ny*1.),10.+fk),b=H(vec2(id,ro),vec2(Px,ny),30.+fk);float t=1.-(yy-ro);     // 0 root .. 1 tip
   float sx=x0-id-.5+(a.x-.5)*.8+(b.x-.5)*1.7*t*t+.25*(b.y-.5)*sin(t*5.);float wd=(.25+.13*b.z)*sqrt(max(1.-t,0.))*S(.0,.08,t);float ay=abs(sx)/max(wd,.001);if(ay>1.)continue;float z=sqrt(1.-ay*ay);
   float hl=.08+.44*q+.26*sin(t*2.6)+.10*z+.13*lock+.05*(a.y-.5);if(hl<h)continue;h=hl;
   vec3 cc=mix3(vec3(.26,.215,.175),vec3(.455,.385,.31),vec3(.655,.585,.49),clamp(.10+.62*t+.32*(b.y-.5)+.22*(un-.5),0.,1.));cc=mix(cc,vec3(.25,.205,.17),step(.90,a.z)*.7);cc=mix(cc,vec3(.76,.71,.63),step(.94,b.z)*.7);
   cc*=.52+.34*q+.16*z+.22*(lock-.5);A=cc;r=.50+.15*b.x;c=.45+.55*q;}}
}`;
M.SCALES = `
void M(vec2 u){
 vec2 n=vec2(10.,16.);vec2 x=u*n;h=0.;float ro=floor(x.y);float bt=9.;
 u+=.006*vec2(F(u,vec2(6),60.,3),F(u,vec2(6),64.,3));x=u*n;ro=floor(x.y);float g=G(u,vec2(170),1.),g2=F(u,vec2(50),2.,3);A=vec3(.1);r=.4;c=1.;
 for(int j=0;j<=2;j++){float rw=ro+float(j)-1.;for(int k=-1;k<=1;k++){float of=.5*mod(rw,2.);float cx=floor(x.x-of+.5)+float(k);vec3 a=H(vec2(cx,rw),n,3.),b=H(vec2(cx,rw),n,4.);
  vec2 q=vec2(x.x-of-cx+.04*(a.x-.5),x.y-rw+.10*(a.y-.5));q.x/=.62;float ax=abs(q.x);if(ax>1.)continue;float tip=1.25*(1.-pow(max(1.-pow(ax,2.1),0.),.62));float t=q.y-tip;                      // t = distance above the free edge
  t+=.018*G(u,vec2(60),5.);if(t<0.)continue;float tc=q.y;
  float dome=1.-ax*ax;float ke=S(.13,.0,ax)*S(.05,.4,t);float ring=sin(t*17.+3.*g2)*S(.0,.3,t);
  float hh=.20+.40*(1.-S(.0,2.1,tc))+.22*dome+.09*ke+.022*ring*S(.02,.2,t)-.12*S(.10,.0,t)+.09*(a.z-.5)+.10*q.x*(b.y-.5)+.012*g;h=hh;
  vec3 q3=mix(vec3(.225,.29,.235),vec3(.39,.445,.345),clamp(.25+.55*dome*S(1.3,.1,t)+.3*(a.x-.5),0.,1.));q3=mix(q3,vec3(.46,.42,.29),S(.30,.02,t)*.60);q3=mix(q3,vec3(.13,.155,.135),S(.75,1.35,tc+.4*ax)*.80);
  q3*=(1.+.05*ring+.08*g2+.05*g)*(.84+.32*b.y);q3=mix(q3,vec3(.30,.33,.36),b.x*.18);float sc=S(.90,.98,R(u*mat2(1,2,-2,1),vec2(14),20.+a.x*3.,1))*step(.6,b.y);q3=mix(q3,vec3(.52,.51,.44),sc*.35);
  A=q3;r=.33+.12*b.z+.16*S(.35,.0,t)+.05*g2;c=mix(.38,1.,S(1.25,.72,tc));}}
}`;
M.CHITIN = `
void M(vec2 u){
 float g=G(u,vec2(200),1.),n=F(u,vec2(3,2),2.,5),g2=F(u,vec2(36),7.,3);
 // elytra: fine longitudinal ribs with rows of punctures, worn and scratched
 float x=u.x*16.+.18*G(u,vec2(4,3),10.);float ix=floor(x),f=x-ix-.5;float rib=cos(f*6.2832)*.5+.5;float y=u.y*38.+H(vec2(ix,0.),vec2(16.,1.),12.).x;float iy=floor(y);vec3 a=H(vec2(ix,iy),vec2(16.,38.),13.);
 vec2 d=vec2(f*.4/16.,(y-iy-.5-.3*(a.y-.5))*.4/38.)/(.0016+.0014*a.z);float pu=S(1.,.2,length(d))*step(.25,a.x)*(.45+.55*a.z);
 h=.60+.13*(1.-rib)*0.+.12*(1.-S(.0,.32,.5-abs(f)))*0.+.14*S(.14,.42,abs(f))-.30*pu+.10*n+.02*g2;
 A=mix(vec3(.105,.080,.075),vec3(.215,.150,.115),clamp(.45+.7*n,0.,1.));A=mix(A,vec3(.31,.185,.105),S(.5,.9,N(u,vec2(4,3),16.,4))*.45);A*=1.+.08*g2+.05*g;A*=1.-.45*pu;A=mix(A,A*vec3(.86,1.05,1.12),S(.4,.7,N(u,vec2(3),20.,3))*.5);
 float sc=0.;for(int k=0;k<3;k++){mat2 m=k==0?mat2(2,1,-1,2):k==1?mat2(1,-3,3,1):mat2(3,2,-2,3);sc=max(sc,S(.03,.0,abs(G(m*u,vec2(3.,40.),24.+float(k))))*S(.25,.55,G(m*u,vec2(3.,7.),28.+float(k))));}
 A=mix(A,vec3(.34,.30,.265),sc*.35);h-=.03*sc;float du=S(.52,.9,N(u,vec2(5),34.,5));A=mix(A,vec3(.30,.265,.22),du*.22);
 r=.24+.14*du+.20*sc+.08*(.5+.5*g2)+.2*pu;c=1.-.55*pu;
}`;
M.SKIN_WET = `
void M(vec2 u){
 vec2 w=vec2(F(u,vec2(6),1.,3),F(u,vec2(6),4.,3));vec2 q=u+.018*w;float g=G(u,vec2(180),7.),g2=F(u,vec2(44),8.,3),n=F(u,vec2(3),11.,5);
 float e1=V(q,vec2(17),.85,16.);float d1=clamp(e1*2.6,0.,1.);d1=sqrt(1.-(1.-d1)*(1.-d1));float i1=wI;float e2=V(q+.2,vec2(40),.9,17.);float d2=sqrt(clamp(e2*2.6,0.,1.));                                 // granular skin
 vec2 z=W(q,vec2(6),.95,18.);float big=S(.42,.0,z.x+.05*g2)*step(.52,wI);float bg=big*big*(3.-2.*big);float por=S(.10,.03,z.x)*step(.52,wI);                                                   // warts with a pore
 d1=mix(d1,1.,bg*.85);h=.26+.20*d1*(.6+.5*i1)+.09*d2*(1.-.7*bg)+.12*n+.02*g2+.40*bg-.16*por;
 A=mix3(vec3(.225,.235,.15),vec3(.345,.355,.225),vec3(.47,.455,.30),clamp(.45+.75*n+.12*(i1-.5),0.,1.));float bl=S(.50,.74,N(q,vec2(3),22.,6)+.10*(i1-.5));A=mix(A,vec3(.20,.21,.145),bl*.60);
 A=mix(A,vec3(.50,.385,.275),bg*.55);A=mix(A,vec3(.14,.10,.085),por*.7);A*=.80+.24*d1;A*=1.+.06*g;
 r=.30+.12*(1.-d1)+.08*(.5+g2)+.10*bg;c=.55+.45*S(.0,.35,e1*1.5+.2*bg);
}`;
M.BONE = `
void M(vec2 u){
 float g=G(u,vec2(210),1.),fb=G(u,vec2(80,6),2.)*.6+G(u,vec2(170,12),3.)*.4,n=N(u,vec2(3,2),4.,5),g2=F(u,vec2(40),9.,3);
 A=mix3(vec3(.60,.52,.395),vec3(.735,.67,.545),vec3(.83,.785,.685),n);A*=1.+.05*fb+.03*g;h=.66+.07*fb+.12*(n-.5)+.03*g2+.02*g;
 float cx=u.x*9.+.35*F(u,vec2(5,3),12.,4);float id=floor(cx);vec3 a=H(vec2(id,0.),vec2(9.,1.),16.);float t=abs(fract(u.y+a.y)-.5)*2.;float op=S(.35+.5*a.x,.1,t)*step(.35,a.z);float d=abs(fract(cx)-.5)*.4/9.;float ck=S(.0011*op+.0004,.0,d)*S(.0,.2,op);                  // weathering cracks
 h-=.42*ck;A=mix(A,vec3(.30,.225,.15),ck*.8);A=mix(A,vec3(.55,.44,.30),S(.006,.0,d)*op*.35);
 float pm=S(.50,.70,N(u,vec2(4),20.,4));float po=pits(u,vec2(44,32),24.,.62,.34)*pm;h-=.28*po;A=mix(A,vec3(.36,.28,.19),po*.65);                                                         // spongy end
 float st=S(.52,.85,N(u,vec2(4,2),28.,5));A=mix(A,A*vec3(.76,.66,.50),st*.62);float mo=S(.68,.84,N(u,vec2(6),34.,5));A=mix(A,vec3(.42,.43,.29),mo*.35);
 r=.52+.14*st+.10*pm+.05*g+.15*po;c=1.-.6*ck-.5*po;
}`;
M.FEATHER = `
void M(vec2 u){
 vec2 n=vec2(4.,8.);vec2 x=u*n;float ro=floor(x.y);h=0.;A=vec3(.12);r=.7;c=.6;float g=G(u,vec2(200),1.);u+=.012*vec2(F(u,vec2(6),60.,3),F(u,vec2(6),64.,3));x=u*n;ro=floor(x.y);
 for(int j=0;j<=2;j++){float rw=ro+float(j)-1.;for(int k=-1;k<=1;k++){float of=.5*mod(rw,2.);float cx=floor(x.x-of+.5)+float(k);vec3 a=H(vec2(cx,rw),n,3.),b=H(vec2(cx,rw),n,4.);
  vec2 q=vec2(x.x-of-cx+.12*(a.x-.5),x.y-rw+.22*(a.y-.5));q.x+=(b.x-.5)*.16*q.y;q.x/=.60;float ax=abs(q.x);if(ax>1.)continue;float tip=1.35*(1.-pow(max(1.-pow(ax,1.6),0.),.70));float t=q.y-tip;
  // barbs run out from the shaft towards the tip; splits open between groups of barbs
  float bp=(q.y+ax*1.15)*9.+b.y*5.;float sg=floor(bp*.42+a.z*7.);vec3 sp=H(vec2(sg,cx*3.+rw+(q.x>0.?17.:0.)),vec2(64.),6.);float barb=abs(fract(bp*1.35)-.5)*2.;float split=S(.22,.0,abs(fract(bp*.42+a.z*7.)-.5)*2.-.0)*S(.35,.95,ax)*step(.45,sp.x);
  t-=split*.30*ax+.05*(sp.y-.5)*S(.5,1.,ax)+.012*barb+.05*G(u,vec2(70),68.)*S(.4,1.,ax);if(t<0.)continue;
  float sh=S(.036,.012,ax)*S(1.7,.2,q.y);float dome=1.-ax*ax;float hh=.20+.36*(1.-S(.0,2.2,q.y))+.17*dome+.055*(1.-barb)+.13*sh-.06*S(.15,.0,t)+.05*(a.z-.5);h=hh;
  float fl=S(.95,1.5,q.y);vec3 q3=mix(vec3(.43,.395,.36),vec3(.30,.27,.25),S(.15,.75,q.y+.3*ax));q3=mix(q3,vec3(.60,.555,.485),S(.20,.03,t)*.75);q3=mix(q3,vec3(.20,.175,.165),max(S(.10,.03,abs(t-.24)),S(.10,.03,abs(t-.62)))*.55);q3*=.86+.24*(a.x)+.22*(.5-barb);q3=mix(q3,vec3(.66,.60,.50),sh*.7);
  q3=mix(q3,vec3(.27,.31,.35),b.z*.25);q3*=1.+.05*g;q3=mix(q3,vec3(.15,.13,.12),fl*.65);A=q3;r=.52+.10*barb+.08*(1.-dome);c=mix(.42,1.,S(1.45,.8,q.y))*(1.-.15*barb);}}
}`;
// final exposure of the darker layers: they were painted on a neutral light table, the game's film curve deepens darks
const GAIN = { GRASS_GROUND: [1.46, 1.33, 1.60], ROCK_MOSS: [1.16, 1.15, 1.16], SOIL: [1.22, 1.28, 1.36], SOIL_LITTER: [1.08, 1.14, 1.24], MUD: [1.16, 1.20, 1.28], BARK_PINE: [1.06, 1.20, 1.26], BARK_BROAD: [1.20, 1.20, 1.20], WOOD_PLANK: [1.05, 1.08, 1.13], WOOD_BEAM: [1.06, 1.10, 1.17], COBBLE: [1.10, 1.11, 1.15], CHITIN: [1.2, 1.2, 1.2], THATCH: [1.02, 1.03, 1.10], BAMBOO: [1.04, .97, 1.35] };
const FS_A = name => LIB + '\nfloat sq2(float x){return x*x;}\n' + M[name] + `
void main(){M(fract(gl_FragCoord.xy/uN));A*=vec3(${(GAIN[name] || [1, 1, 1]).map(v => v.toFixed(3)).join(',')});h=clamp(h,0.,1.);float q=floor(h*65535.+.5),hi=floor(q/256.);oA=vec4(clamp(A,.02,.97),h);oT=vec4(hi/255.,(q-hi*256.)/255.,clamp(r,.05,1.),clamp(c,0.,1.));}`;

// pass B: normal (Sobel on the 16-bit height) + multi-scale horizon AO, in metres
const FS_B = `precision highp float;precision highp int;precision highp sampler2D;layout(location=0) out vec4 o;uniform sampler2D uT;uniform float uN;uniform vec2 uD;   // uD: tile size m, depth m
int IN;float hh(ivec2 p){vec4 t=texelFetch(uT,(p+IN*4)%IN,0);return (t.r*255.*256.+t.g*255.)/65535.*uD.y;}
void main(){IN=int(uN);ivec2 p=ivec2(gl_FragCoord.xy);float px=uD.x/uN;vec4 t=texelFetch(uT,p,0);float h0=hh(p);
 float a=hh(p+ivec2(-1,-1)),b=hh(p+ivec2(0,-1)),c=hh(p+ivec2(1,-1)),d=hh(p+ivec2(-1,0)),e=hh(p+ivec2(1,0)),f=hh(p+ivec2(-1,1)),g=hh(p+ivec2(0,1)),k=hh(p+ivec2(1,1));
 vec2 s=vec2((c+2.*e+k)-(a+2.*d+f),(f+2.*g+k)-(a+2.*b+c))/(8.*px);vec3 n=normalize(vec3(-s,1.));
 float occ=0.;for(int i=0;i<12;i++){float an=(float(i)+.5)*.5236;vec2 v=vec2(cos(an),sin(an));float m=0.;
  for(int j=0;j<5;j++){float R=(j==0?1.5:j==1?3.5:j==2?8.:j==3?17.:34.)*uN/512.;R=max(R,1.);float dh=hh(p+ivec2(round(v*R)))-h0;float q=dh/sqrt(dh*dh+R*R*px*px);m=max(m,q*(1.-.10*float(j)));}
  occ+=m*m;}
 float ao=1.-occ/12.;o=vec4(n.xy*.5+.5,t.b,clamp(ao*mix(1.,t.a,.75),0.,1.));}`;
// mip chain: albedo averaged in linear light, normals averaged as vectors, the lost variance goes into the roughness (Toksvig / LEAN style)
const FS_M = `precision highp float;precision highp int;precision highp sampler2D;layout(location=0) out vec4 oA;layout(location=1) out vec4 oN;uniform sampler2D uA;uniform sampler2D uB;uniform int uL;
void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2;vec4 a=vec4(0.);vec3 n=vec3(0.);float r=0.,c=0.;
 for(int i=0;i<4;i++){ivec2 q=p+ivec2(i&1,i>>1);vec4 t=texelFetch(uA,q,uL);a+=vec4(t.rgb*t.rgb,t.a);t=texelFetch(uB,q,uL);vec2 v=t.rg*2.-1.;n+=vec3(v,sqrt(max(1.-dot(v,v),0.)));r+=t.b*t.b*t.b*t.b;c+=t.a;}
 a*=.25;n*=.25;r*=.25;float l=length(n);n/=max(l,1e-4);r=pow(clamp(r+min(1.6*(1.-l)/max(l,.2),.6),0.,1.),.25);oA=vec4(sqrt(a.rgb),a.a);oN=vec4(n.xy*.5+.5,r,c*.25);}`;

// ====================================================================================================
// 2. XM_GLSL — include after COMMON (fragment shaders)
// ====================================================================================================
// The tables of the layers are one uniform block, not constant arrays: ANGLE hands `const T X[n]=T[n](…)` to Direct3D as an ordinary variable, and FXC then
// writes the whole table into indexable temporaries at the start of EVERY pixel. Too big for the registers of older GPUs, it went through main memory (perf.md).
const TAB = new Float32Array(NL * 12);
T.forEach((t, i) => { TAB.set([t[1], t[2]], i * 4); TAB.set([t[3], 1 / t[4], 1 / t[5], t[6]], (NL + i) * 4); TAB.set([...t[7], t[8] || .8], (NL * 2 + i) * 4); });
// Lamps that are lit while playing (99-rz-n2b-modi-fires.js). A texture in plan, one texel per metre: rg = horizontal direction to the light h/(|h|+1), b = intensity, a = height of the
// light, all weighted by the intensity; so any number of lamps costs one fetch. uLmH: the fire the hero carries. A program that wants it writes #define XM_LAMP 1 before XM_GLSL.
window.XM_LAMP_GLSL = `uniform highp sampler2D uLmF;uniform vec4 uLmO;uniform vec4 uLmH;uniform vec4 uLmC;
float lmpE(vec3 P,vec3 N,out vec3 D){float E=0.;vec3 S=vec3(0.,1e-4,0.);vec4 t=textureLod(uLmF,(P.xz-uLmO.xy)*uLmO.z,0.);
 if(t.b>1e-4){vec2 u=t.rg/t.b;u/=max(1.-length(u),.05);float dy=t.a/t.b+uLmO.w-P.y,h=dot(u,u),q=(26.+h)/(26.+h+dy*dy),w=t.b*q;vec3 l=vec3(u.x,dy,u.y)/sqrt(h+dy*dy+.01);E+=w*(.22+.78*max(dot(N,l),0.));S+=l*w;}
 vec3 v=uLmH.xyz-P;float d2=dot(v,v),g=max(1.-d2/72.,0.),w=uLmH.w*g*g/(1.+d2/7.);v/=sqrt(d2+.01);E+=w*(.22+.78*max(dot(N,v),0.));S+=v*w;D=normalize(S);return E;}`;
const GLSL_LIB = `
struct XMat{vec3 alb;vec3 n;float rough;float ao;float h;};
vec3 xmEye=vec3(0.);                                                                                 // optional: set to normalize(uCam-P) before xmUV/xmBlocks to get parallax there
#define XM_0 int(min(uTime,0.))
float xmLum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
mat2 xmRot(float a){float k=cos(a),s=sin(a);return mat2(k,s,-s,k);}
// broad tone drift so that no two metres of a wall are the same; m in metres
vec3 xmMacro(int L,vec2 m){float a=XM_AT[L].w,n=vnoise(m*.31+7.3)*.62+vnoise(m*.93-3.1)*.38-.5;return vec3(1.+a*1.9*n)*vec3(1.+a*.35*n,1.,1.-a*.35*n);}
float xmGz(float c){return smoothstep(.12,.62,abs(c));}
XMat xmFlat(int L,vec3 N,vec2 m){vec4 k=XM_MEAN[L];return XMat(k.rgb*xmMacro(L,m),N,k.a,1.,.5);}
// one plane: uv in tiles with explicit gradients. vt = view slope for parallax (tiles per unit height), zero = off.
// Repetition is hidden by cutting the plane into noise-shaped regions that each read another part (and, for isotropic layers, another turn) of the tile;
// neighbouring regions cross-fade over a narrow band decided by the relief. rg of the returned normal are slopes (n.xy/n.z) in uv axes.
void xmOne(int L,vec2 uv,vec2 gx,vec2 gy,float id,vec2 vt,bool nrm,out vec4 a,out vec4 n){
 vec4 M=XM_AT[L];vec2 o=vec2(hash12(vec2(id,3.7)),hash12(vec2(id,19.3)));if(M.x<.5)o=floor(o/M.yz)*M.yz;
 mat2 R=M.x>1.5?xmRot(id*2.39996):mat2(1.);vec2 q=R*uv+o,hx=R*gx,hy=R*gy;
 if(dot(vt,vt)>1e-9){vec2 v=R*vt,q0=q;for(int i=0;i<4;i++){float z=textureGrad(uXmA,vec3(q,float(L)),hx,hy).a-.70;q=mix(q,q0+v*z,i==0?1.:.72);}}
 a=textureGrad(uXmA,vec3(q,float(L)),hx,hy);n=vec4(0.,0.,XM_MEAN[L].a,.93);
 if(nrm){n=textureGrad(uXmN,vec3(q,float(L)),hx,hy);vec2 t=n.rg*2.-1.;t=abs(t.x)+abs(t.y)<.012?vec2(0.):t;t/=sqrt(max(1.-dot(t,t),.03));n.rg=t*R;}}
void xmPlane(int L,vec2 uv,vec2 gx,vec2 gy,vec2 vt,bool nrm,out vec4 a,out vec4 n){
 float k=(vnoise(uv*vec2(.83,.71)+17.7)*.7+vnoise(uv*1.9+3.3)*.3)*7.,i=floor(k),f=k-i,b=uXmQ<1.5||!nrm?.08:.22;bool A=f<.5+b,B=f>.5-b;     // med and far off: narrow band, few pixels read twice
 // One xmOne in a loop (0 region, 1 neighbour, 2 close-up detail) instead of three calls: the Windows compiler (FXC) copies every call out in full, and a big program
 // then took minutes. XM_0 is always 0, but the compiler cannot know it and keeps the loop.
 float px=max(dot(gx,gx),dot(gy,gy)),fd=uXmQ>1.5&&nrm&&XM_SD[L].x>3.5?1.-smoothstep(1.6e-6,1.6e-5,px):0.;vec4 a2,n2;a=n=vec4(0.);int m=(fd>0.?3:2)+XM_0;       // big rock tiles: the rock again at a fifth of the size when seen from close by
 for(int s=A?0:1;s<m;s++){if(s==1&&!B)continue;bool z=s==2;vec2 e=z?vec2(5.3,L==ROCK_STRATA?4.:5.3):vec2(1.);
  xmOne(L,uv*e+(z?a.a*.02:0.),gx*e,gy*e,z?3.:i+float(s),z?vec2(0.):vt,nrm,a2,n2);
  if(z){a.rgb*=mix(vec3(1.),clamp(a2.rgb/XM_MEAN[L].rgb,.55,1.45),.45*fd);n.rg+=n2.rg*.50*fd;n.a*=mix(1.,n2.a,.6*fd);}
  else if(s==0||!A){a=a2;n=n2;}
  else{float t=(f-.5+b)/(2.*b);float w=smoothstep(.22,.78,t+2.2*t*(1.-t)*(a2.a-a.a));a=mix(a,a2,w);n=mix(n,n2,w);}}}
vec3 xmBump(vec3 N,vec3 g){vec3 r=N+g-N*dot(N,g);return r*inversesqrt(max(dot(r,r),1e-6));}
XMat xmTriG(int L,vec3 p,vec3 gx,vec3 gy,vec3 N,float tilesPerM,float dist){                    // tilesPerM <= 0: natural size; gx,gy = dFdx(p),dFdy(p)
 vec2 mm=p.xz+p.y*vec2(.73,.41);if(uXmQ<.5)return xmFlat(L,N,mm);
 float s=tilesPerM>0.?tilesPerM:1./XM_SD[L].x;vec3 q=p*s;gx*=s;gy*=s;
 vec3 w=abs(N);w*=w;w*=w;if(uXmQ<1.5)w*=w*w;w/=w.x+w.y+w.z;w=max(w-.035,0.);w/=w.x+w.y+w.z;
 float ds=dist*s/XM_FAR,fd=1.-smoothstep(34.,52.,ds);bool nrm=fd>0.;float par=uXmQ>1.5&&ds<4.8?min(XM_SD[L].y,.12)*s*(1.-smoothstep(2.8,4.8,ds)):0.;
 if(L==ROCK_MOSS)par*=.45;
 vec3 V=par>0.?normalize(uCam-p):vec3(0.);vec4 a=vec4(0.),n=vec4(0.),ta,tn;vec3 g=vec3(0.);
 int m=3+XM_0;for(int s=0;s<m;s++){float wi=s==0?w.y:s==1?w.x:w.z;if(wi<=0.)continue;                                         // the three planes; one call in a loop, see xmPlane
  vec2 vt=vec2(0.);if(par>0.&&wi>.4){vec3 v=s==0?V.xzy:s==1?V.zyx:V;vt=v.xy/max(abs(v.z),.5)*par*xmGz(v.z);}
  xmPlane(L,s==0?q.xz+vec2(.37,.11):s==1?q.zy+vec2(.71,.0):q.xy+vec2(.19,.0),s==0?gx.xz:s==1?gx.zy:gx.xy,s==0?gy.xz:s==1?gy.zy:gy.xy,vt,nrm,ta,tn);
  a+=ta*wi;n+=tn*wi;vec2 h=tn.xy*wi;g+=s==0?vec3(h.x,0.,h.y):s==1?vec3(0.,h.y,h.x):vec3(h,0.);}
 return XMat(a.rgb*xmMacro(L,mm),xmBump(N,g*fd),mix(XM_MEAN[L].a,n.b,fd),mix(.93,n.a,fd),a.a);}
XMat xmTri(int L,vec3 p,vec3 N,float tilesPerM,float dist){return xmTriG(L,p,dFdx(p),dFdy(p),N,tilesPerM,dist);}
// uv in tiles; g1,g2 = dFdx(uv),dFdy(uv) taken where uv is continuous (outside branches, before fract/floor)
XMat xmUVg(int L,vec2 uv,vec2 g1,vec2 g2,vec3 N,vec3 T,vec3 B,float dist){
 float sz=XM_SD[L].x;if(uXmQ<.5)return xmFlat(L,N,uv*sz);
 float ds=dist/sz/XM_FAR,fd=1.-smoothstep(34.,52.,ds);vec2 vt=vec2(0.);
 if(uXmQ>1.5&&ds<4.8&&dot(xmEye,xmEye)>.5){vt=vec2(dot(xmEye,T),dot(xmEye,B))/max(abs(dot(xmEye,N)),.5)*xmGz(dot(xmEye,N))*min(XM_SD[L].y,.12)/sz*(1.-smoothstep(2.8,4.8,ds));}
 vec4 a,n;xmPlane(L,uv,g1,g2,vt,fd>0.,a,n);
 return XMat(a.rgb*xmMacro(L,uv*sz),xmBump(N,(T*n.x+B*n.y)*fd),mix(XM_MEAN[L].a,n.b,fd),mix(.93,n.a,fd),a.a);}
XMat xmUV(int L,vec2 uv,vec3 N,vec3 T,vec3 B,float dist){return xmUVg(L,uv,dFdx(uv),dFdy(uv),N,T,B,dist);}
// masonry, slabs, boards of any size: m in metres (u along the course, v up), sz = unit size, bond = shift of every other course (.5 = running bond),
// joint = width in metres. Every unit shows its own piece of the material; arrises are chipped and rounded. xmJ = joint mask, xmId = random id of the unit.
float xmJ=0.;vec3 xmId=vec3(0.);
XMat xmBlocks(int L,vec2 m,vec2 sz,float bond,float joint,vec3 N,vec3 T,vec3 B,float dist){
 vec2 g1=dFdx(m),g2=dFdy(m);float px=max(length(g1),length(g2));float row=floor(m.y/sz.y),x=m.x/sz.x+bond*mod(row,2.),col=floor(x);vec2 f=vec2(x-col,m.y/sz.y-row);
 xmId=vec3(hash12(vec2(col,row)+3.1),hash12(vec2(col,row)*1.37+41.7),hash12(vec2(row,col)*1.71+9.3));XMat r;
 if(uXmQ<.5)r=xmFlat(L,N,m);else{float S=1./XM_SD[L].x,fl=xmId.z>.5?-1.:1.;vec2 e=vec2(fl,XM_AT[L].x>1.5?fl:1.);vec2 vt=vec2(0.);float ds=dist*S/XM_FAR;
  if(uXmQ>1.5&&ds<4.8&&dot(xmEye,xmEye)>.5)vt=vec2(dot(xmEye,T),dot(xmEye,B))/max(abs(dot(xmEye,N)),.5)*xmGz(dot(xmEye,N))*min(XM_SD[L].y,.12)*S*(1.-smoothstep(2.8,4.8,ds));
  float fd=1.-smoothstep(34.,52.,ds);vec4 a,n;xmOne(L,m*S*e+xmId.xy*7.,g1*S*e,g2*S*e,0.,vt*e,fd>0.,a,n);n.rg*=e;
  r=XMat(a.rgb*xmMacro(L,m),xmBump(N,(T*n.x+B*n.y)*fd),mix(XM_MEAN[L].a,n.b,fd),mix(.93,n.a,fd),a.a);}
 r.alb*=mix(vec3(1.),(.84+.32*xmId.x)*vec3(1.+.05*(xmId.y-.5),1.,1.-.05*(xmId.y-.5)),.8);
 vec2 k=min(f,1.-f)*sz;float w1=vnoise(m*23.)+.5*vnoise(m*61.)-.75;float e1=min(k.x,k.y)+w1*joint*.55-(r.h-.6)*joint*.7;e1-=joint*1.6*smoothstep(.62,.9,vnoise(m*9.+xmId.xy*9.))*step(max(k.x,k.y),sz.y*2.);
 float aa=px*.75+.0003,fade=1.-smoothstep(joint*1.2,joint*5.,px);float j=1.-smoothstep(joint*.5-aa,joint*.5+aa,e1);float bv=(1.-smoothstep(joint*.5,joint*1.9+aa,e1))*(1.-j);
 vec2 sd=k.x<k.y?vec2(f.x<.5?-1.:1.,0.):vec2(0.,f.y<.5?-1.:1.);
 xmJ=j*fade+(1.-fade)*min(joint*(1./sz.x+1./sz.y),.5);r.n=xmBump(r.n,(T*sd.x+B*sd.y)*bv*.9*fade);r.n=normalize(mix(r.n,N,j*.7*fade));
 r.ao*=1.-.62*xmJ-.18*bv*fade;r.alb=mix(r.alb*(1.+.05*bv*fade),r.alb*.42+vec3(.025),xmJ*.8);r.rough=mix(r.rough,.95,xmJ);r.h=mix(r.h,.05,j);return r;}
XMat xmMix(XMat a,XMat b,float w,float sharp){                                                  // relief decides who wins; sharp 1 soft .. 8 crisp
 float s=max(sharp,1.),t=clamp(.5+s*((w-.5)+(b.h-a.h)*(.5-abs(w-.5))*1.4),0.,1.);t=mix(t,t*t*(3.-2.*t),.5);
 return XMat(mix(a.alb,b.alb,t),normalize(mix(a.n,b.n,t)),mix(a.rough,b.rough,t),mix(a.ao,b.ao,t),mix(a.h,b.h,t));}
vec3 xmTint(XMat m,int L,vec3 base){return base*clamp(m.alb/XM_MEAN[L].rgb,0.,2.6);}
float xmMetal(int L,XMat m){                                                                     // metalness of the metal layers (patina, rust, bole and dirt are not metal)
 return L==METAL_GOLD?1.-smoothstep(.40,.62,m.rough):L==METAL_BRONZE?1.-smoothstep(.45,.72,m.rough):L==IRON?1.-smoothstep(.55,.80,m.rough):0.;}

// ---- light: one model for everything. Works in linear light (scene colours are display-referred, gamma 2) ----
const float XM_SUN=1.72,XM_AMB=1.70;
vec3 xmGround(){return vec3(.200,.186,.145)*(uSunC*uSunC*XM_SUN*max(uL.y,0.)*.72+uAmb*uAmb);}        // light coming back from the ground
vec3 xmSkyAmb(vec3 n){                                                                           // hemispheric irradiance / pi
 vec3 A=uAmb*uAmb,S=mix(uHor*uHor,uZen*uZen,.45+.35*n.y);float l=xmLum(A);S*=l/max(xmLum(S),1e-4);
 vec3 up=mix(mix(A,S,.45),vec3(l),.30);float u=n.y*.5+.5;return XM_AMB*(up*mix(.42,1.06,u*(2.-u)*.6+u*.4)+xmGround()*(1.-u)*(1.-u*.35)*1.15);}
vec3 xmSkyRefl(vec3 r,float rough){                                                              // what a mirror of this roughness sees
 float b=rough*rough,y=r.y;float t=pow(clamp(1.-max(y,0.),0.,1.),mix(3.4,1.6,b));vec3 z=uZen*uZen,hz=mix(uHor*uHor,uHorSun*uHorSun,pow(clamp(dot(normalize(r.xz+1e-4),normalize(uSunDir.xz+1e-4))*.5+.5,0.,1.),3.)*.7);
 vec3 am=uAmb*uAmb;vec3 s=mix(z,hz*.82,mix(t,.5,b*.6));s=sqrt(s*s+am*am*1.7);vec3 g=xmGround()*1.25+am*.42;                         // hills and trees stand in the low sky: darker band just above the horizon
 s*=mix(.62,1.,smoothstep(-.05,.34+.3*b,y));return mix(g,s,smoothstep(-.10-.75*b,.10+.75*b,y));}
#ifdef XM_LAMP
${window.XM_LAMP_GLSL}
#endif
vec3 xmCore(vec3 alb,vec3 N,vec3 V,vec3 P,float rough,float metal,float ao,float sh,vec3 trans){
 vec3 a=alb*alb,sun=uSunC*uSunC*XM_SUN;a=min(a,vec3(.92));
 vec3 dx=dFdx(N),dy=dFdy(N);float kv=min(.35*(dot(dx,dx)+dot(dy,dy)),.22);                        // geometric specular anti-aliasing
 float al=max(rough*rough,.012);float a2=min(al*al+kv*(1.-al*.5),1.);al=sqrt(a2);float rg=sqrt(al);
 float ndl=dot(N,uL),nl=max(ndl,0.),nv=clamp(abs(dot(N,V)),.02,1.);vec3 H=normalize(V+uL+1e-5);float nh=clamp(dot(N,H),0.,1.),vh=clamp(dot(V,H),0.,1.);
 vec3 f0=mix(vec3(.04),a,metal),dc=a*(1.-metal);
 float mic=mix(1.,clamp(nl+2.*ao*ao-1.,0.,1.),.55);vec3 S=sun*sh*mic;                              // small cavities lose the grazing sun
 float t=nh*nh*(a2-1.)+1.,D=a2/(t*t),vis=.5/max(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2),1e-3);vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
 vec3 spec=min(D*vis*F,vec3(24.))*nl*S;
 // Burley-style retro-reflection keeps rough matter from going dark at the edges
 float fd=.5+2.*vh*vh*rg;float db=mix(1.,(1.+(fd-1.)*pow(1.-nl,5.))*(1.+(fd-1.)*pow(1.-nv,5.)),.7)*mix(1.,.82,rg);
 vec3 dif=dc*(1.-F*.9)*nl*db*S;
 vec3 aoc=max(vec3(ao),((ao*(2.0404*dc-.3324)+(-4.7951*dc+.6417))*ao+(2.7552*dc+.6903))*ao);           // coloured multi-bounce occlusion
 vec3 amb=dc*xmSkyAmb(N)*aoc;
 vec4 k=rg*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float ka=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y;vec2 AB=vec2(-1.04,1.04)*ka+k.zw;
 float so=clamp(pow(nv+ao,exp2(-16.*al-1.))-1.+ao,0.,1.);vec3 R=reflect(-V,N);
 vec3 env=xmSkyRefl(mix(R,N,al*.5),rg)*(f0*AB.x+AB.y)*so*mix(1.,.55+.45*sh,.6);

#ifdef XM_LAMP
 vec3 lD;float lE=0.;if(uLmC.w>0.){lE=lmpE(P,N,lD);env=vec3(xmLum(env))*mix(vec3(.40,.46,.58),vec3(.55,.45,.33),smoothstep(-.10,.20,uAmb.r-uAmb.b))+uLmC.rgb*lE*.42*(f0*AB.x+AB.y)*so;}                 // inside a hill there is no sky to mirror; the lit rock around is what a wet floor shows
#endif
 vec3 c=dif+amb+spec+env;
 if(trans.r+trans.g+trans.b>0.){vec3 T2=trans*trans;float bk=max(-ndl,0.),wr=max((ndl+.4)/1.4,0.)-nl,fw=pow(clamp(dot(V,-uL),0.,1.),5.);
  c+=T2*sun*sh*(bk*.62+max(wr,0.)*.22+fw*.55*(.35+.65*bk))*mix(.6,1.,ao)+T2*xmSkyAmb(-N)*.30*ao;}
#ifdef XM_LAMP
 if(uLmC.w>0.){float l1=max(dot(N,lD),0.);c+=dc*uLmC.rgb*lE*mix(ao,1.,.2);
  vec3 h2=normalize(V+lD);float n2=clamp(dot(N,h2),0.,1.),t2=n2*n2*(a2-1.)+1.;c+=uLmC.rgb*lE*min(f0*(1.+4.*pow(1.-nv,5.))*a2/(t2*t2)*.35/max(mix(l1*nv,1.,al),.1),vec3(3.))*l1*so;}
#endif
 return sqrt(max(c,vec3(0.)));}
vec3 xmLight(vec3 alb,vec3 N,vec3 V,vec3 P,float rough,float metal,float ao,float sh){return xmCore(alb,N,V,P,rough,metal,ao,sh,vec3(0.));}
vec3 xmLightT(vec3 alb,vec3 N,vec3 V,vec3 P,float rough,float ao,float sh,vec3 trans){return xmCore(alb,N,V,P,rough,0.,ao,sh,trans);}
`;
window.XM_GLSL = `
#ifndef XM_GLSL_ON
#define XM_GLSL_ON 1
precision highp sampler2DArray;
uniform sampler2DArray uXmA;uniform sampler2DArray uXmN;uniform float uXmQ;
#define XM_FAR (uXmQ>2.5?2.:1.)
${NAMES.map((n, i) => `const int ${n}=${i};`).join('')}
layout(std140) uniform XmTab{vec4 XM_SD[${NL}];vec4 XM_AT[${NL}];vec4 XM_MEAN[${NL}];};   // SD: tile size m, relief depth m · AT: anisotropy, 1/cells, tint · MEAN: albedo, roughness
${GLSL_LIB}
#endif
`;
window.XM_BAKE = { TAB, T, NAMES, L, NL, FS_A, FS_B, FS_M };
