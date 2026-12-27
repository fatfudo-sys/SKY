// 36-sky.js — 雲夢仙途 sky: ray-marched cumulus on a time-sliced sky dome, cirrus, stars + Milky Way, moon with phases, sun disc,
// drifting cloud shadows, and the baked noise the cloud sea (35-atmo.js) shares. Docs: docs/modules/day.md.
// Cost model: the clouds are marched into a stereographic dome map, a few rows per frame (one full map every ~7 s, two finished maps are
// cross-faded and slid with the wind), so the per-pixel sky is a handful of texture reads whatever the cloud quality.
// Texture units owned by this module (nothing else may bind them): 20 = 3-D noise, 21 = 2-D cloud noise, 22 / 23 = the two dome maps, 24 = coverage map.
const XX = window.XX;
if (!XX || XX.game === false || !XX.atmo) return;
const A = XX.atmo, DAY = XX.day;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const U3 = 20, U2 = 21, UA = 22, UB = 23, UC = 24;
const TILE = 15000, CB = 1150, CT = 2350, HP = 1600;             // coverage tile (m), cloud base / top (m), mean height used for sliding and shadows
const SKY = XX.sky = { ok: false, units: { noise3: U3, noise2: U2, domeA: UA, domeB: UB, cover: UC }, stats: { full: 0, maps: 0 } };
const FSVS = `layout(location=0) in vec2 aP;out vec2 vNdc;void main(){vNdc=aP;gl_Position=vec4(aP,1.,1.);}`;

// ------------------------------------------------------------------ baked noise
const NOISE_LIB = `
vec3 xh3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float xPer3(vec3 p,float per){vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;
 for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1);vec3 g=xh3(mod(i+o,per)+per*3.17)*2.-1.;vec3 w=mix(1.-u,u,o);r+=w.x*w.y*w.z*dot(g,f-o);}return r;}
float xWor3(vec3 p,float per){vec3 i=floor(p),f=fract(p);float d=9.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 o=vec3(x,y,z);vec3 r=o+xh3(mod(i+o,per)+per*1.31)-f;d=min(d,dot(r,r));}return 1.-min(1.,sqrt(d));}
float xRemap(float v,float a,float b,float c,float e){return c+(clamp(v,a,b)-a)*(e-c)/(b-a);}`;
const N3_FS = `in vec2 vNdc;out vec4 o;uniform float xsZ;${NOISE_LIB}
void main(){vec3 p=vec3(vNdc*.5+.5,xsZ);
 float pf=.5+.5*(xPer3(p*4.,4.)*.62+xPer3(p*8.,8.)*.27+xPer3(p*16.,16.)*.13)*1.7;
 float w4=xWor3(p*4.,4.),w8=xWor3(p*8.+.3,8.),w14=xWor3(p*14.,14.),w24=xWor3(p*24.,24.);
 float wa=w4*.60+w8*.28+w14*.12;
 o=vec4(clamp(xRemap(pf,.0,1.,wa*.95-.18,1.),0.,1.),w8*.62+w14*.26+w24*.12,w14*.65+w24*.35,.5+.5*(xPer3(p*10.,10.)*.6+xPer3(p*20.,20.)*.4)*1.7);}`;
// R stratocumulus relief (cloud sea), G soft fbm, B fibrous streaks (cirrus), A billow detail — all tile
const N2_FS = `in vec2 vNdc;out vec4 o;${NOISE_LIB}
float w2(vec2 p,float per){return xWor3(vec3(p,.5),per);}
float p2(vec2 p,float per){return xPer3(vec3(p,.37),per);}
void main(){vec2 u=vNdc*.5+.5;
 float f1=p2(u*4.,4.)*.55+p2(u*8.,8.)*.28+p2(u*16.,16.)*.14+p2(u*32.,32.)*.07+p2(u*64.,64.)*.035;
 vec2 wv=vec2(p2(u*6.+.5,6.),p2(u.yx*6.+2.5,6.))*.035;vec2 q=u+wv;
 float a=w2(q*7.,7.),b=w2(q*13.+.4,13.),c=w2(q*27.+.2,27.),d=w2(u*55.,55.),e=w2(u*110.,110.);
 float s=a*.50+b*.27+c*.135+d*.065+e*.03;s=smoothstep(.22,.80,s)*.80+.20*(f1*.9+.5);
 vec2 k=u+vec2(p2(u*3.,3.),p2(u*3.+1.3,3.))*.12;
 float r=1.-abs(p2(vec2(k.x*4.,k.y*16.),16.))*2.6;r=r*.5+.5*(1.-abs(p2(vec2(k.x*8.,k.y*40.),40.))*2.4);float st=clamp(r,0.,1.)*smoothstep(-.12,.30,p2(u*3.+7.,3.)*.8+p2(u*6.,6.)*.4);
 o=vec4(clamp(s,0.,1.),clamp(f1*1.15+.5,0.,1.),clamp(st,0.,1.),clamp(c*.45+d*.35+e*.2,0.,1.));}`;

// Coverage: rank-normalised (value = percentile), so "cover .4" really means 40 % of the sky. Kept on the CPU for the ground shadows.
const CN = 256, COV = new Float32Array(CN * CN);
function buildCoverage() {
  const r = XX.rng ? XX.rng(20260718) : Math.random, L = {};
  const lat = m => L[m] || (L[m] = Float32Array.from({ length: m * m }, r));
  const vn = (u, v, m) => { const a = lat(m), x = u * m, y = v * m, i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const I = i % m, J = j % m, I1 = (I + 1) % m, J1 = (J + 1) % m; return (a[J * m + I] * (1 - f) + a[J * m + I1] * f) * (1 - g) + (a[J1 * m + I] * (1 - f) + a[J1 * m + I1] * f) * g; };
  const pts = m => { const x = lat(m), y = lat(m + 100); return (u, v) => { const px = u * m, py = v * m, i = Math.floor(px), j = Math.floor(py); let d = 9; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const I = (i + a + m) % m, J = (j + b + m) % m, dx = i + a + x[J * m + I] - px, dy = j + b + y[J * m + I] - py; d = Math.min(d, dx * dx + dy * dy); } return 1 - Math.min(1, Math.sqrt(d)); }; };
  const wA = pts(7), wB = pts(15), wC = pts(34);
  for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) { const u = i / CN, v = j / CN; COV[j * CN + i] = wA(u, v) * .40 + wB(u, v) * .24 + wC(u, v) * .07 + vn(u, v, 5) * .42 + vn(u, v, 13) * .16 + vn(u, v, 29) * .05; }
  opening(COV, 4); const id = Array.from(COV.keys()).sort((a, b) => COV[a] - COV[b]); for (let k = 0; k < id.length; k++) COV[id[k]] = k / (id.length - 1);
}
// grey opening with a disc: whatever is narrower than ~500 m is taken away at every level of cover, so no lone puffs are left over
function opening(F, R) {
  const o = [], N = CN * CN; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R + 1) o.push(x, y);
  for (const sg of [1, -1]) { const T = Float32Array.from(F); for (let i = 0; i < N; i++) { const x = i % CN, y = i / CN | 0; let m = 9; for (let k = 0; k < o.length; k += 2) { const v = sg * T[((y + o[k + 1] + CN) % CN) * CN + (x + o[k] + CN) % CN]; if (v < m) m = v; } F[i] = sg * m; } }
}
function covAt(x, z) { const u = (x / TILE - Math.floor(x / TILE)) * CN, v = (z / TILE - Math.floor(z / TILE)) * CN, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, I = i % CN, J = j % CN, I1 = (I + 1) % CN, J1 = (J + 1) % CN;
  return (COV[J * CN + I] * (1 - f) + COV[J * CN + I1] * f) * (1 - g) + (COV[J1 * CN + I] * (1 - f) + COV[J1 * CN + I1] * f) * g; }

// ------------------------------------------------------------------ the dome: r = sunlight in the cloud, g = sky light, b = distance (all × a), a = opacity
const DOME_FS = `in vec2 vNdc;out vec4 o;uniform highp sampler3D xsN3;uniform sampler2D xsCov;
uniform vec4 xsW;uniform vec3 xsKey;uniform vec3 xsQ;   // xsW: wind offset xz (m), evolution (m), cover   xsQ: steps, light steps, -
const float RE=9e5,CB=${CB}.,CT=${CT}.;
float dens(vec3 p,bool fine,float lod,out float u){   // lod: texels of the 620 m detail tile a sample stands for (log2)
 float h=p.y+dot(p.xz,p.xz)/(2.*RE);u=(h-CB)/(CT-CB);if(u<=0.||u>=1.)return 0.;
 vec2 w=(p.xz+xsW.xy);float v=textureLod(xsCov,w/${TILE}.,max(lod-2.6,0.)).r;float x=(v-1.+xsW.w)/(.16+.62*xsW.w);if(x<=0.)return 0.;x=min(x,1.);
 vec3 q=vec3(w.x,h+xsW.z,w.y);vec4 n=textureLod(xsN3,q/2700.,max(lod-2.1,0.));x=clamp(x+(n.a-.5)*.9*(1.-x),0.,1.);   // ragged outline
 float top=(.24+.76*x)*(.55+.80*n.a);if(u>=top)return 0.;
 // a gradient field (never a plateau), so the lumps displace the surface instead of texturing a block: domes above a flat condensation level
 float s=min(x*2.4,(1.-u/top)*1.25);s*=smoothstep(0.,.07,u);
 float d=s-(1.-n.r)*.46-(1.-n.g)*.72+.14;
 if(d<=0.)return 0.;
 if(fine){vec4 e=textureLod(xsN3,q/620.,lod);float er=mix(1.-e.g,e.g,clamp(u*8.,0.,1.));er=er*.66+mix(textureLod(xsN3,q/200.,min(lod+1.6,4.)).b,.38,smoothstep(1.5,3.,lod))*.34;d-=(1.-er)*.58*(1.-smoothstep(.25,1.,d));}
 return clamp(d*mix(2.2,4.6,clamp(u*2.5,0.,1.)),0.,1.)*(.50+.65*u);}   // ragged and thin below, firm on the lit tops
void main(){vec2 p=vNdc/.97;float r2=dot(p,p);if(r2>1.09){o=vec4(0.);return;}
 vec3 rd=vec3(2.*p.x,1.-r2,2.*p.y)/(1.+r2);rd=normalize(vec3(rd.x,max(rd.y,.002),rd.z));
 float b=RE*rd.y;float t0=-b+sqrt(b*b+2.*RE*CB+CB*CB),t1=-b+sqrt(b*b+2.*RE*CT+CT*CT);
 float far=34000.;if(t0>far){o=vec4(0.);return;}
 t1=min(t1,t0+11000.);int N=int(xsQ.x);float st=(t1-t0)/float(N);float lod=log2(max(st*.40,t0*xsQ.z)/9.7);lod=clamp(lod,0.,5.);vec2 jq=mod(floor(gl_FragCoord.xy),2.);float t=t0+st*(.125+.5*jq.x+.25*abs(jq.x-jq.y));   // four offsets per 2 x 2 texels; the lookup averages exactly those

 vec3 sum=vec3(0.);float T=1.;const float K=.022;
 for(int i=0;i<N;i++){if(t>t1||T<.02)break;float ss=T<.4?st*2.:st;vec3 q=rd*t;float u;float d=dens(q,true,lod,u);
  if(d>.004){float od=0.,ls=70.;float s=0.;for(int k=0;k<6;k++){if(k>=int(xsQ.y))break;s+=ls*.5;float uu;od+=dens(q+xsKey*s,k<2&&T>.4,lod+float(k)*.6,uu)*ls;s+=ls*.5;ls*=1.75;}
   od*=K*.62;float E=.54*exp(-od*.85)+.30*exp(-od*.24)+.20*exp(-od*.05);E*=1.-.42*exp(-d*st*K*1.4-od*2.);
   float amb=(.38+.62*smoothstep(0.,.75,u))*(1.-.35*clamp(d,0.,1.));
   float a=1.-exp(-d*K*ss);sum+=vec3(E,amb,min(t/far,1.))*(T*a);T*=1.-a;}
  t+=ss;}   // deep inside (little light comes back) the steps are twice as long
 float a=1.-T;a*=1.-smoothstep(.62*far,far,t0);sum*=a/max(1.-T,1e-4);
 o=vec4(sum,a);}`.replace('float dens(', 'float xRemapC(float v,float a,float b){return clamp((v-a)/max(b-a,1e-3),0.,1.);}\nfloat dens(');

// ------------------------------------------------------------------ the visible sky
const SKY_FS = `in vec2 vNdc;out vec4 o;uniform mat4 uInvVP;uniform sampler2D xsDA;uniform sampler2D xsDB;uniform sampler2D xsN2;
uniform vec4 xsSh;uniform vec4 xsP;uniform vec3 xsCl;uniform vec3 uSunDisk;uniform mat3 xsRot;uniform vec4 xsMo;uniform vec4 xsCi;
// xsSh: slide of map A / B (xz per unit height)  xsP: A→B blend, radians per pixel, dome on, star visibility  xsMo: phase sin, cos, brightness, forward glow 0..1  xsCi: cirrus offset xz, amount, tier
vec4 dome(sampler2D s,vec3 d,vec2 sh){d=normalize(d-vec3(sh.x,0.,sh.y)*d.y);vec2 u=.5+.485*d.xz/(1.+max(d.y,0.)),e=.5/vec2(textureSize(s,0));
 return .25*(textureLod(s,u-e,0.)+textureLod(s,u+e,0.)+textureLod(s,u+vec2(e.x,-e.y),0.)+textureLod(s,u+vec2(-e.x,e.y),0.));}
vec3 stars(vec3 d,float n,float keep,float px){vec3 a=abs(d);float f;vec2 q;if(a.x>a.y&&a.x>a.z){q=d.yz/a.x;f=d.x>0.?1.:2.;}else if(a.y>a.z){q=d.xz/a.y;f=d.y>0.?3.:4.;}else{q=d.xy/a.z;f=d.z>0.?5.:6.;}
 vec2 g=q*n,c=floor(g)+f*57.3;float h=hash12(c);if(h>keep)return vec3(0.);
 vec2 of=(hash22(c+3.1)-.5)*.7;float m=h/keep;m=pow(1.-m,5.)*1.5+.12;   // few bright, many faint
 float k=max(max(a.x,a.y),a.z);float dd=length((fract(g)-.5-of))/n*k;float w=max(px*.75,.00075);float I=m*exp(-dd*dd/(w*w))*min(1.,(.00095*.00095)/(w*w)*1.6+.35);
 float hu=fract(h*917.3);vec3 col=mix(vec3(.62,.76,1.),vec3(1.,.80,.58),smoothstep(.35,.95,hu));
 return col*I*(.80+.20*sin(uTime*(2.2+hu*6.)+hu*90.));}
void main(){vec4 pf=uInvVP*vec4(vNdc,1.,1.);vec3 rd=normalize(pf.xyz/pf.w-uCam);
 vec3 c=skyBase(rd);float y=rd.y,px=xsP.y;
 if(xsP.w>.003&&y>0.){vec3 sd=xsRot*rd;float ext=smoothstep(.0,.34,y)*xsP.w;
  vec3 s=stars(sd,46.,.30,px)*1.15+stars(sd,120.,.26,px)*.62;
  // Milky Way: a band around the galactic plane, star clouds split by dust lanes
  float b=dot(sd,vec3(.482,-.352,.802));float l=dot(sd,vec3(-.80,.18,.56));vec2 gq=vec2(l*.62+.5*dot(sd,vec3(.30,.92,.22)),b*1.1);
  vec4 n1=textureLod(xsN2,gq*.75+.13,1.),n2=textureLod(xsN2,gq*2.3+.41,0.);
  float core=exp(-b*b*26.)*(.65+.55*exp(-(1.-l)*2.2));float dust=smoothstep(.40,.66,n1.g*.62+n2.g*.38+.10-abs(b)*.9)*exp(-b*b*70.);
  vec3 mw=mix(vec3(.105,.120,.165),vec3(.185,.160,.150),exp(-b*b*90.))*core*(.45+1.0*n2.g*n1.g*2.)*(1.-.80*dust);
  s+=stars(sd,190.,.34,px)*core*.55;c+=(s*1.25+mw*.62)*ext;}
 // moon: a lit sphere with maria, craters and a phase
 float mm=dot(rd,uMoonDir);const float MR=.0158;
 if(mm>.9995&&uMoonDir.y>-.03){vec3 mt=normalize(cross(vec3(0.,1.,0.),uMoonDir)),mb=cross(uMoonDir,mt);vec2 q=vec2(dot(rd,mt),dot(rd,mb))/MR;float r2=dot(q,q);float aa=px/MR;
  float disc=1.-smoothstep(1.-aa*1.2,1.+aa*.6,sqrt(r2));
  if(disc>0.){vec3 n=vec3(q,sqrt(max(1.-r2,0.)));vec3 l=normalize(vec3(xsMo.x*.94,-abs(xsMo.x)*.30,xsMo.y));float nl=dot(n,l);
   vec2 t=q/(1.+n.z)*.55+.37;float ma=textureLod(xsN2,t*.30,2.).g,mf=textureLod(xsN2,t*1.05,0.).g,cr=textureLod(xsN2,t*.62+.2,0.).a;
   float mar=smoothstep(.40,.60,ma*.72+mf*.28);float al=mix(1.,.60,mar)*(.90+.26*(mf-.5))*(.93+.20*(cr-.35));
   float lit=smoothstep(-.02,.20,nl)*(.80+.20*nl);
   float lowM=1.-smoothstep(0.,.22,uMoonDir.y);vec3 mc=mix(vec3(1.02,1.,.955),vec3(1.,.80,.55),lowM*.8);
   vec3 mo=mc*(al*lit*1.22+.045*al);c=mix(c,c*.25+mo,disc*clamp(xsMo.z,0.,1.)*smoothstep(-.012,.02,y)*(lit*.75+.25));}}
 // sun disc (limb darkened) — overexposed on the HDR path, a clean white-gold disc without it
 {float a=1.-dot(rd,uSunDir);const float SR=.0082;float ds=1.-smoothstep(SR-px*.8,SR+px*.8,sqrt(max(2.*a,0.)));
  if(ds>0.)c+=uSunDisk*ds*(1.-.35*sq(min(sqrt(max(2.*a,0.))/SR,1.)))*5.5*smoothstep(-.006,.004,y);}
 // cirrus, far above the cumulus: fibres along the wind, thin enough to keep the blue
 if(xsCi.z>.01&&y>.01){vec2 wd=normalize(uWind.xy+1e-4),cq=rd.xz/(y+.16);cq=vec2(dot(cq,wd),dot(cq,vec2(-wd.y,wd.x)));cq+=xsCi.xy;
  vec4 a1=texture(xsN2,cq*vec2(.050,.085)),a2=texture(xsN2,cq*vec2(.021,.034)+.37);
  float ci=smoothstep(.30,.95,a1.b*.8+a2.b*.55)*smoothstep(.34,.66,a2.g)+.35*smoothstep(.50,.80,a2.g)*smoothstep(.42,.70,a1.g);
  ci*=xsCi.z*smoothstep(.01,.20,y);float a=1.-max(dot(rd,uL),0.);
  vec3 cc=xsCl*(.60+.55*xsMo.w*exp(-a*7.))+mix(uZen,uHor,.6)*.42;c=mix(c,cc,clamp(ci*.50,0.,.62));}
 // cumulus from the dome maps
 if(xsP.z>.5&&y>-.004){float er=0.;vec3 dd=rd;   // fine wisps from the 2-D noise: they bend the lookup and fray the edge (they drift with the wind, no jump when a map is replaced)
  if(xsCi.w>.5){vec2 g=rd.xz/(y+.35)-(xsCi.xy-vec2(0.,3.3))*.9;vec4 n1=textureLod(xsN2,g*.60,0.),n2=textureLod(xsN2,g*2.1,0.);er=(n1.a-.49)*.55+(n2.g-.5)*.70;dd=normalize(rd+vec3(n1.g-.5,0.,n2.g-.5)*.05);}
  vec4 d=mix(dome(xsDA,dd,xsSh.xy),dome(xsDB,dd,xsSh.zw),xsP.x);
  if(d.a>.004){vec3 v=d.rgb/d.a;float al=d.a;v.r*=mix(.45,1.,smoothstep(.15,1.,al));   // a thin veil scatters little: the rim melts into the sky instead of outlining the cloud
   al=clamp(al+er*5.*al*(1.-al),0.,1.);v.r*=1.+er*.30;
   float a=1.-dot(rd,uL);float ph=.86+xsMo.w*(.16*exp(-a*5.)+(1.-al*.80)*(1.00*exp(-a*13.)+1.5*exp(-a*90.)));   // forward peak through thin edges = silver lining, near the sun only
   vec3 amb=mix(mix(mix(uHor,uAmb,.60),uZen,.20)*.64,mix(uZen,uHor,.62)*.92+.03,v.g);
   vec3 cc=xsCl*v.r*1.16*ph+amb*(.62+.36*v.g);
   float dist=v.b*34.;float hz=1.-exp(-dist*.060);cc=mix(cc,skyBase(rd),clamp(hz,0.,.93));
   c=mix(c,cc,al*smoothstep(-.004,.03,y));}}
 if(y<.0){vec3 lo=mix(skyHz(normalize(rd.xz+1e-5)),uXAMist,smoothstep(0.,-.25,y));c=mix(c,lo,smoothstep(0.,-.02,y));}
 o=vec4(c,1.);}`;

// ------------------------------------------------------------------ GL
const G = { sky: null, dome: null, n3: null, n2: null, cov: null, maps: [], size: 0, fb: null };
const mk = (fs, name) => { try { return program(FSVS, fs, name); } catch (e) { XX.logErr('sky ' + name, e); return null; } };
const unit = (u, target, tex) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(target, tex); gl.activeTexture(gl.TEXTURE0); };
function tex2(w, h, ifmt, fmt, data, mip, wrap) {
  gl.activeTexture(gl.TEXTURE7); const t = makeTex(w, h, ifmt, fmt, gl.UNSIGNED_BYTE, data, gl.LINEAR), W = wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, W); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, W); if (mip) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.activeTexture(gl.TEXTURE0); return t;
}
function glRaw(w, h) { gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.bindVertexArray(fsVAO); }
function glBack() { gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindVertexArray(null); }
function bake() {
  const N = 64, M = qName === 'low' ? 512 : 1024;
  G.fb = gl.createFramebuffer();
  const p3 = mk(N3_FS, 'xsN3'), p2 = mk(N2_FS, 'xsN2'); if (!p3 || !p2) return false;
  gl.activeTexture(gl.TEXTURE0 + U3); G.n3 = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, G.n3); gl.texStorage3D(gl.TEXTURE_3D, 5, gl.RGBA8, N, N, N);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, w, gl.REPEAT);
  gl.activeTexture(gl.TEXTURE0);
  G.n2 = tex2(M, M, gl.RGBA8, gl.RGBA, null, true, true); G.n2size = M;
  gl.bindFramebuffer(gl.FRAMEBUFFER, G.fb); glRaw(N, N); gl.useProgram(p3);
  for (let z = 0; z < N; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, G.n3, 0, z); gl.uniform1f(p3.u('xsZ'), (z + .5) / N); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, G.n2, 0); glRaw(M, M); gl.useProgram(p2); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); glBack();
  gl.activeTexture(gl.TEXTURE0 + U3); gl.generateMipmap(gl.TEXTURE_3D); gl.activeTexture(gl.TEXTURE0);
  unit(U2, gl.TEXTURE_2D, G.n2); gl.activeTexture(gl.TEXTURE0 + U2); gl.generateMipmap(gl.TEXTURE_2D);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an && qName !== 'low') gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.activeTexture(gl.TEXTURE0);
  buildCoverage(); const c = new Uint8Array(CN * CN); for (let i = 0; i < c.length; i++) c[i] = Math.round(COV[i] * 255);
  G.cov = tex2(CN, CN, gl.R8, gl.RED, c, true, true); gl.activeTexture(gl.TEXTURE0 + UC); gl.bindTexture(gl.TEXTURE_2D, G.cov); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
  gl.deleteProgram(p3); gl.deleteProgram(p2); return true;
}
// dome maps: prev → cur are shown, work is being marched
const TIERS = [[640, 36, 3], [1024, 60, 4], [1408, 96, 5], [1664, 120, 6], [640, 48, 4]];           // size, steps, light steps for low / med / high / ultra
const FREE = [2048, 144, 6];   // 極 chosen by hand
const DM = { prev: null, cur: null, work: null, row: 0, done: -99, force: true, T: 7 };
let soft = false;   // a software rasteriser gets a small map: a full march there takes seconds
const tier = () => SKY.tier || (soft ? TIERS[4] : XX.ultra() ? FREE : TIERS[A.quality()]);   // SKY.tier = [size, steps, light steps] overrides (tests)
const newMap = n => { const t = tex2(n, n, gl.RGBA8, gl.RGBA, null, false, false); return { t, wx: 0, wz: 0, cover: 0, key: [0, 1, 0] }; };
function ensureMaps() {
  const n = tier()[0]; if (G.size === n) return;
  for (const m of [DM.prev, DM.cur, DM.work]) if (m) gl.deleteTexture(m.t);
  DM.prev = newMap(n); DM.cur = newMap(n); DM.work = newMap(n); G.size = n; DM.row = 0; DM.force = true;
}
const WIND = { x: 0, z: 0, e: 0, t: 0 };                                               // metres the cloud field has drifted
function stamp(m) { m.wx = WIND.x; m.wz = WIND.z; m.e = WIND.e; m.cover = coverNow(); const d = L.dir; m.key[0] = d[0]; m.key[1] = d[1]; m.key[2] = d[2]; const a = L.alt; if (L.keySun && a < 6) { const k = Math.sin(Math.max(a, -2) / 57.3), n = 1 / Math.hypot(L.sunDir[0], k, L.sunDir[2]); m.key[0] = L.sunDir[0] * n; m.key[1] = k * n; m.key[2] = L.sunDir[2] * n; } }
const coverNow = () => clamp(.02 + .74 * S.cloud + .24 * sst(.6, 1, S.cloud), 0, .98);
function march(m, r0, r1) {
  const p = G.dome, n = G.size, T = tier();
  gl.bindFramebuffer(gl.FRAMEBUFFER, G.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, m.t, 0);
  glRaw(n, n); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, r0, n, r1 - r0); gl.useProgram(p);
  gl.uniform4f(p.u('xsW'), m.wx % TILE, m.wz % TILE, m.e, m.cover); gl.uniform3fv(p.u('xsKey'), m.key); gl.uniform3f(p.u('xsQ'), T[1], T[2], 1.6 / n);
  gl.drawArrays(gl.TRIANGLES, 0, 3); glBack();
}
function rotate() { const o = DM.prev; DM.prev = DM.cur; DM.cur = DM.work; DM.work = o; DM.row = 0; DM.done = WIND.t; SKY.stats.maps++; }
function domeStep(dt) {
  ensureMaps(); const n = G.size;
  if (!DM.force && Math.abs(DM.cur.cover - coverNow()) > .30) DM.force = true;
  if (DM.force) { DM.force = false; stamp(DM.work); if (XX.ultra()) for (let i = 0; i < 16; i++) { march(DM.work, n * i >> 4, n * (i + 1) >> 4); gl.flush(); } else march(DM.work, 0, n);   // 極: in 16 pieces, each far below the 2 s of the Windows driver
    rotate(); DM.done = -99; SKY.stats.full++; return; }
  if (!(dt > 0)) return;
  if (DM.row === 0) stamp(DM.work);
  const r1 = Math.min(n, DM.row + Math.max(1, Math.ceil(n * Math.min(dt, .1) / DM.T))); march(DM.work, DM.row, r1); DM.row = r1; if (r1 >= n) rotate();
}
XX.on('todJump', () => { DM.force = true; });
SKY.refresh = () => { DM.force = true; };

// ------------------------------------------------------------------ cloud shadows: 8 × 8 coverage samples around the camera, handed to every shader through L.cs / L.cs0
const CS = new Float32Array(64), CS0 = new Float32Array(4), CELL = 150, SG = { x: 1e9, z: 0, dx: 0, dz: 0, c: 0 };
function shade() {
  const c = S.cam.pos, d = L.dir, y = Math.max(d[1], .22), sx = d[0] / y * HP + WIND.x, sz = d[2] / y * HP + WIND.z;      // ground (0,0) looks up at cloud (sx, sz)
  const alt = L.keySun ? sst(3, 13, L.alt) : .45 * sst(.2, .5, d[1]);
  const str = SKY.ok ? clamp(A.cfg.cloudShadow, 0, 1) * alt * (1 - sst(.62, .95, S.cloud) * .85) : 0;     // a closed deck casts no separate shadows
  // the grid is pinned to the cloud field and follows the camera in whole cells: its content only changes when it moves on by a cell
  const gx = Math.round((c[0] + sx) / CELL) - 3.5, gz = Math.round((c[2] + sz) / CELL) - 3.5, cv = Math.round(coverNow() * 100) / 100;
  if (gx !== SG.x || gz !== SG.z || cv !== SG.c) {
    SG.x = gx; SG.z = gz; SG.c = cv; const n = new Float32Array(64);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) n[j * 8 + i] = sst(0, .30, (covAt((gx + i) * CELL, (gz + j) * CELL) - 1 + cv) / (.35 + cv));
    L.cs = n;
  }
  SKY.shx = (d[0] / y * (HP + 10) + WIND.x) % TILE; SKY.shz = (d[2] / y * (HP + 10) + WIND.z) % TILE; SKY.str = str; SKY.cv = coverNow();   // for the cloud sea
  CS0[0] = gx * CELL - sx; CS0[1] = gz * CELL - sz; CS0[2] = 1 / CELL; CS0[3] = str; L.cs0 = CS0; if (!L.cs) L.cs = CS;
}

// ------------------------------------------------------------------ hooks
let lastT = null;
{ const prev = window.XX_light; window.XX_light = function skyLight(L0) {
  if (typeof prev === 'function') prev(L0);
  if (!SKY.ok || !A.cfg.enabled) { L.cs = L.cs || CS; L.cs0 = CS0; CS0[3] = 0; return; }
  const t = time, dt = lastT == null ? 0 : clamp(t - lastT, 0, .5); lastT = t;
  const sp = 5 + 12 * S.wind.s; WIND.x -= Math.cos(S.wind.d) * sp * dt; WIND.z -= Math.sin(S.wind.d) * sp * dt; WIND.e -= 1.3 * dt; WIND.t += dt;   // the field is sampled at p + W, so W runs against the wind
  shade(); try { domeStep(dt); } catch (e) { SKY.ok = false; XX.logErr('sky:dome', e); glBack(); }
}; }
const ROT = new Float32Array(9), POLE = [0, .518, .8554];
window.XX_sky = function (w, h) {
  if (!SKY.ok || !A.cfg.enabled || !G.sky) return false;
  const p = G.sky, pal = A.palette; gl.useProgram(p); setCommon(p);
  gl.uniformMatrix4fv(p.u('uInvVP'), false, invVP); gl.uniform3fv(p.u('uSunDisk'), L.disk);
  unit(UA, gl.TEXTURE_2D, DM.prev.t); unit(UB, gl.TEXTURE_2D, DM.cur.t);
  gl.uniform4f(p.u('xsSh'), (DM.prev.wx - WIND.x) / HP, (DM.prev.wz - WIND.z) / HP, (DM.cur.wx - WIND.x) / HP, (DM.cur.wz - WIND.z) / HP);
  gl.uniform4f(p.u('xsP'), clamp((WIND.t - DM.done) / DM.T, 0, 1), 2 * Math.tan(29 * Math.PI / 180) / h, 1, sst(-7, -14, L.alt) * (1 - .45 * pal.moon));
  gl.uniform3fv(p.u('xsCl'), pal.cl);
  { const w = SKY.wat || (SKY.wat = { sh: new Float32Array(4), cl: pal.cl, p: 0, fwd: 1 }); w.sh[0] = (DM.prev.wx - WIND.x) / HP; w.sh[1] = (DM.prev.wz - WIND.z) / HP; w.sh[2] = (DM.cur.wx - WIND.x) / HP; w.sh[3] = (DM.cur.wz - WIND.z) / HP; w.cl = pal.cl; w.p = clamp((WIND.t - DM.done) / DM.T, 0, 1); w.fwd = pal.fwd; }   // clouds in the water mirror (33-water.js)
  const ph = DAY ? DAY.moonPhase() : 0; gl.uniform4f(p.u('xsMo'), Math.sin(ph), Math.cos(ph), L.moonUp * (.25 + .75 * sst(2, -6, L.alt)), pal.fwd);
  const cs = .0009; gl.uniform4f(p.u('xsCi'), -WIND.x * cs * .6, -WIND.z * cs * .6 + 3.3, .35 + .5 * sst(.1, .6, S.cloud), A.quality());
  // the stars turn around the celestial pole (31.2° above north)
  const th = ((DAY ? DAY.n : 0) % 365 / 365 + S.tod / 24) * 2 * Math.PI, u = POLE, C = Math.cos(th), Z = Math.sin(th), k = 1 - C;
  ROT[0] = C + u[0] * u[0] * k; ROT[1] = u[0] * u[1] * k + u[2] * Z; ROT[2] = u[0] * u[2] * k - u[1] * Z; ROT[3] = u[0] * u[1] * k - u[2] * Z; ROT[4] = C + u[1] * u[1] * k; ROT[5] = u[1] * u[2] * k + u[0] * Z; ROT[6] = u[0] * u[2] * k + u[1] * Z; ROT[7] = u[1] * u[2] * k - u[0] * Z; ROT[8] = C + u[2] * u[2] * k;
  gl.uniformMatrix3fv(p.u('xsRot'), false, ROT);
  gl.bindVertexArray(fsVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); stats.draws++; return true;
};
XX.onReady(function skyInit() {
  { const e = gl.getExtension('WEBGL_debug_renderer_info'); soft = !!e && /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL))); }
  if (!bake()) return;
  G.dome = mk(DOME_FS, 'xsDome'); G.sky = mk(SKY_FS, 'xsSky'); if (!G.dome || !G.sky) return;
  gl.useProgram(G.dome); gl.uniform1i(G.dome.u('xsN3'), U3); gl.uniform1i(G.dome.u('xsCov'), UC);
  gl.useProgram(G.sky); gl.uniform1i(G.sky.u('xsDA'), UA); gl.uniform1i(G.sky.u('xsDB'), UB); gl.uniform1i(G.sky.u('xsN2'), U2); gl.useProgram(null);
  SKY.ok = true;
}, 'skyInit');
