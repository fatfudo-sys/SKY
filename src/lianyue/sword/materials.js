// 仙劍材質：一套物理式著色（金屬度、粗糙度、GGX、程式天光反射、細節法線），所有材質成品（鋼、鑄銅、鎏金、木、皮、絲……）共用同一支程式。
// 成品是什麼料由頂點帶著走：color 反照率、aMat（種類、粗糙度、金屬度、種類參數）、aBake（遮蔽、磨亮、刻痕靈光、刃文），所以再多種料也只畫一次。
// 種類與參數的名稱見 craft.js 開頭；五行顏色仍由 uniform 給，換屬性只改數值、不重編。
import * as GX from '../gl/index.js';
import { G } from '../core/toon.js';
import { NOISE, PATTERN } from './elements.js';
const C = (h) => new GX.Color(h);
export const swordUniforms = () => ({ uC1: { value: C('#fff') }, uC2: { value: C('#fff') }, uD1: { value: C('#888') }, uD2: { value: C('#888') }, uK1: { value: 0 }, uK2: { value: 0 }, uDual: { value: 0 }, uClash: { value: 0 }, uTier: { value: 0 }, uPow: { value: 1 }, uCalm: { value: 0 }, uWhite: { value: 0 }, uRev: { value: 99 }, uLen: { value: 1 }, uSurf: { value: 0 },
  uTime: G.uTime, uMode: G.uMode, uLightDir: G.uLightDir, uSun: G.uSun });

/* ── 材質種類（aMat.x × 255）── */
export const KINDS = { plain: 0, steel: 1, cast: 2, iron: 3, wood: 4, leather: 5, cord: 6, tape: 7, ray: 8, jade: 9, gem: 10, lacquer: 11, bone: 12, thread: 13, glow: 14, wrap: 15, cloth: 16, stone: 17, plume: 18 };

/* ── 共用細節貼圖：四個通道各一種可拼接的高度場，開場算一次，所有兵器共用。逐像素只取樣、不疊雜訊 ── */
const DET = 512; let detail = null;
function detailTex() {
  if (detail) return detail; const N = DET, d = new Uint8Array(N * N * 4); let s = 7; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  /** 週期值雜訊：橫 gx 格、縱 gy 格，累加到 out */
  const octave = (out, gx, gy, k) => { const L = Float32Array.from({ length: gx * gy }, rnd), xi = new Int32Array(N), xj = new Int32Array(N), xf = new Float32Array(N); for (let i = 0; i < N; i++) { const x = i / N * gx, a = Math.floor(x), f = x - a; xi[i] = a; xj[i] = (a + 1) % gx; xf[i] = f * f * (3 - 2 * f); }
    for (let j = 0; j < N; j++) { const y = j / N * gy, b = Math.floor(y); let f = y - b; f = f * f * (3 - 2 * f); const r0 = b * gx, r1 = (b + 1) % gy * gx, o = j * N; for (let i = 0; i < N; i++) { const a = xi[i], c = xj[i], t = xf[i], p = L[r0 + a] + (L[r0 + c] - L[r0 + a]) * t, q = L[r1 + a] + (L[r1 + c] - L[r1 + a]) * t; out[o + i] += (p + (q - p) * f) * k; } } };
  const R = new Float32Array(N * N), Gg = new Float32Array(N * N), B = new Float32Array(N * N), A = new Float32Array(N * N);
  octave(R, 256, 4, .46); octave(R, 170, 3, .36); octave(R, 64, 2, .18);                                              // 磨痕：沿縱向拉長
  octave(Gg, 6, 6, .40); octave(Gg, 14, 14, .27); octave(Gg, 36, 36, .18); octave(Gg, 90, 90, .15);                      // 雲與鑄砂
  octave(A, 170, 12, .40); octave(A, 70, 5, .34); octave(A, 22, 3, .26);                                               // 纖維與導管
  const M = 16, P = Float32Array.from({ length: M * M * 2 }, rnd), step = M / N; // 細胞：皮孔、鮫皮粒、鎚痕；只比 3×3 鄰格
  for (let j = 0; j < N; j++) { const y = j * step, cy = Math.floor(y); for (let i = 0; i < N; i++) { const x = i * step, cx = Math.floor(x); let m = 9; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = (((cy + b + M) % M) * M + (cx + a + M) % M) * 2, dx = cx + a + .15 + P[q] * .7 - x, dy = cy + b + .15 + P[q + 1] * .7 - y, e = dx * dx + dy * dy; if (e < m) m = e; } B[j * N + i] = Math.sqrt(m); } }
  for (let i = 0; i < N * N; i++) { d[i * 4] = R[i] * 255; d[i * 4 + 1] = Gg[i] * 255; d[i * 4 + 2] = Math.min(255, B[i] * 255); d[i * 4 + 3] = A[i] * 255; }
  const t = detail = new GX.DataTexture(d, N, N); t.wrapS = t.wrapT = GX.RepeatWrapping; t.magFilter = GX.LinearFilter; t.minFilter = GX.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 1; /* 各向異性取樣在手機上是大頭，近看幾乎看不出差別 */ t.needsUpdate = true; return t;
}

/** 雙屬性分界：傳回屬二的比重；相生以正弦交纏，相剋以鋸齒對峙並迸電光（.y） */
export const SPLIT = /* glsl */`
uniform vec3 uC1,uC2,uD1,uD2; uniform float uK1,uK2,uDual,uClash,uTier,uPow,uCalm,uWhite,uRev,uLen,uTime,uMode; uniform vec3 uLightDir,uSun;
vec2 split(float u, float y){ if(uDual<.5) return vec2(0.); float a=.62*sin(y*13.-uTime*.9), z=(ns(vec2(y*34.,floor(uTime*9.)))-.5)*1.1+(ns(vec2(y*9.,uTime*.6))-.5)*.8; float b=mix(a,z,uClash); float w=smoothstep(-mix(.30,.05,uClash),mix(.30,.05,uClash),u-b); float q=(u-b)*9.; float s=uClash*exp(-q*q)*(.45+.55*step(.35,ns(vec2(y*22.,floor(uTime*14.))))); return vec2(w,s); }
vec3 hot(vec3 E){ return mix(vec3(1.),vec3(1.,.70,.20),smoothstep(.12,.03,E.b)); }`;

const V = /* glsl */`attribute vec3 color; attribute vec2 aB; attribute vec4 aMat,aBake; varying vec3 vN,vW,vC,vL,vP; varying vec2 vUv,vQ,vB; varying vec4 vM,vK;
#use <bone_decl>
void main(){ vUv=uv; vB=aB; vC=color; vL=position; vM=aMat; vK=aBake; vQ=vec2(uv.x*(aB.x>0.?aB.x:1.),uv.y); vec3 nLocal=normal, pLocal=position;
  #use <bone_matrix>
  #use <normal_bone>
  #use <pos_bone>
  vec4 w=modelMatrix*vec4(pLocal,1.); vW=w.xyz; vP=w.xyz-modelMatrix[3].xyz; vN=mat3(modelMatrix)*nLocal; gl_Position=projectionMatrix*viewMatrix*w; }`;

const HEAD = /* glsl */`varying vec3 vN,vW,vC,vL,vP; varying vec2 vUv,vQ,vB; varying vec4 vM,vK; uniform sampler2D uDet; ${NOISE}${SPLIT}
#ifdef HOST_SHADOW
#define CAST smoothstep(.25,.75,hostShadow(vW,No)) // No 已防零向量
#else
#define CAST 1. // 展示場景的兵器不吃影；放進宿主場景才接它的陰影，刻痕裡的靈光與靈晶不受影響
#endif
`;
/** 反射與光照。環境是一片湖上天光：天頂沉藍、地平線亮、水面映天而略暗，加一扇主光窗與兩道側光；粗糙度越大越糊 */
const LIT = /* glsl */`
float sat(float x){ return clamp(x,0.,1.); }
vec3 env(vec3 d, float r){
  float s=.035+r*.95, y=d.y; vec3 sky=mix(vec3(.62,.69,.76),vec3(.13,.19,.29),smoothstep(-.02,.75+r*.4,y)), gnd=mix(vec3(.50,.53,.56),vec3(.20,.215,.235),smoothstep(.03,-.55-r*.5,y));
  vec3 c=mix(gnd,sky,smoothstep(-s,s,y+.02)); float az=.5+.5*sin(d.x*5.1+d.z*2.3+d.y*6.5+.7); c*=mix(mix(.30,mix(2.1,1.12,smoothstep(-.35,.05,y)),smoothstep(.16-r*.3,.72+r*.4,az)),.80,r*.8); // 遠山與樹影：直立的刃面主要反射水平方向，沒有明暗就會像塑膠
  vec3 L=normalize(vec3(uLightDir.x,uLightDir.y*.45,uLightDir.z)); float k=mix(46.,2.2,sqrt(r)); c+=vec3(1.,.95,.86)*uSun*exp((dot(d,L)-1.)*k)*mix(1.25,.46,r); c+=vec3(.62,.80,1.)*exp((dot(d,vec3(-.80,.10,.59))-1.)*k*1.3)*mix(.80,.30,r); c+=vec3(1.,.82,.62)*exp((dot(d,vec3(.50,-.10,-.86))-1.)*k*1.3)*mix(.9,.26,r); return c; }
float ggx(float nh, float nv, float nl, float r){ float a=max(r*r,.0025), a2=a*a, d=nh*nh*(a2-1.)+1.; float D=a2/(3.1416*d*d+1e-7), k=(r+1.)*(r+1.)*.125; return D*.25/((nv*(1.-k)+k)*(nl*(1.-k)+k)); }
/** 高光收斂：最亮也只略過 1，泛光才不會把整件兵器吃掉 */
vec3 shoulder(vec3 c){ float m=max(max(c.r,c.g),max(c.b,1e-4)); if(m<.72) return c; float k=.72+.36*(1.-exp(-(m-.72)/.36)); return mix(c*(k/m),vec3(k),clamp((m-1.1)*.16,0.,.55)); } // 依最亮的一色整體收，鎏金亮處仍是金，不會洗成粉白
struct Surf { vec3 alb, N, emit; float rough, metal, ao, sheen, trans, mist; };
// 每種料的細節：貼圖每公尺重複幾次（橫、縱）、起伏強度、用哪個通道
uniform vec3 uKF[19]; uniform vec4 uKC[19]; // 內容在下面的 DETAIL_KF／KC：寫成著色器常數陣列的話，Direct3D 會替每個像素重填一次整張表
// 刃身（GROUND）用不到皮革、絲繩、鮫皮、骨角、翎羽等料，不編進去
Surf surface(vec3 N, vec3 Vv, vec3 E, vec3 D){
  int k=int(vM.x*255.+.5); k=k>18?0:k; float p=vM.w, ao=vK.x, wear=vK.y, T=uTier; vec3 F=uKF[k]; vec4 ch=uKC[k]; vec2 q=vQ*F.xy; const float e=1./${DET}.*1.4;
  float h=dot(texture2D(uDet,q),ch), hx=dot(texture2D(uDet,q+vec2(e,0.)),ch), hy=k==1?h:dot(texture2D(uDet,q+vec2(0.,e)),ch); /* 鋼的磨痕沿縱向，縱向坡度可略，省一次取樣 */ vec2 g=vec2(hx-h,hy-h)*F.z*(1./(e*30.))*((k==2||k==0)?vM.y*1.5:1.); // 坡度：高度差換成單位長度的起伏
  vec4 M=texture2D(uDet,(k==1||k==4)?vQ*vec2(9.,1.3)+.37:vQ*7.+.37); float m=smoothstep(.30,.70,M.g);
  Surf S; S.alb=vC; S.rough=vM.y; S.metal=vM.z; S.ao=ao; S.sheen=0.; S.trans=0.; S.mist=0.; S.emit=vec3(0.);
  if(k==1){ // 鋼：研磨細痕、折疊鍛打的流紋、刃文
#ifdef GROUND
    p=T<.5?p*.45:min(.58,max(p,T<1.5?0.:T<2.5?.55:.46)); // 玄階起是百煉折疊鋼：兩層雲紋的等高線就是夾鋼的水波紋
    float fq=vQ.x*420.+M.g*17.+M.a*2.2+.7*sin(vQ.y*23.), fw=fwidth(fq), f=.5+.5*sin(fq*6.283)*sat(1.3-fw*2.); f=smoothstep(.12,.88,f); S.alb*=1.-.62*p*p*(1.-f); S.rough+=(1.-f)*.12*p*p; S.alb*=1.+(h-.5)*mix(.20,.34,sat(T))*sat(1.4-fwidth(q.x)*40.); // 研磨細痕：順著刃的長向
    S.rough*=mix(.42,.30,sat(T*.25)); if(T<.5){ float ag=smoothstep(.50,.72,M.g*.62+(1.-ao)*.5+(M.a-.5)*.34-wear*.4); S.alb*=mix(vec3(1.),vec3(.46,.40,.35),ag); S.rough=mix(S.rough,.44,ag); } // 凡階也是磨過的鋼：研磨面照樣分明，舊氣只留在一塊一塊的水鏽裡
#else
    float f=.5+.5*sin(vQ.x*3400.+(M.g-.5)*30.); f=smoothstep(.15,.85,f); S.alb*=1.-(.01+.12*p*p)*(1.-f); S.rough+=(1.-f)*.07*p+(h-.5)*.05;
#endif
    g.y+=(sin(vQ.y*31.+2.2*sin(vQ.y*11.)+vUv.x*1.7)*.020+(M.g-.5)*.05)*(1.-.6*wear); // 手工拋光留下極緩的起伏：反光沿刃身流動，不再是一片死平
   
    if(vK.w>.004){ float t=(vK.w-.5)*8.2*vB.x+(texture2D(uDet,vec2(vQ.y*9.,.31)).g-.5)*.006+(texture2D(uDet,vec2(vQ.y*41.,.67)).g-.5)*.0016, hd=smoothstep(-.0009,.0016,t), n2=t/.0010; S.mist=hd*.62+.38*exp(-n2*n2)*(.5+.8*M.a); S.rough+=hd*.22; S.alb*=mix(vec3(.60,.64,.70),vec3(1.),hd); } // 刃文：燒入的馬氏體是一片霧白，交界（匂口）最亮
    S.rough=mix(S.rough,.12,wear*.8); S.alb=mix(S.alb,vec3(.93,.94,.95),wear*.75); 
#ifndef GROUND
    S.emit+=vec3(.20,.21,.22)*uSun*wear*wear; // 開鋒的亮線
#endif
    S.alb*=mix(vec3(.42,.38,.35),vec3(1.),sat(ao*1.05)); }
  else if(k==2&&p>.875){ // 出土老銅，三層：深褐近黑的錫皮、低處鼓起的孔雀石鏽（外圍一圈赤銅暗暈）、稜線與刃口常磨處露出的金黃銅
    float cav=sat((1.-ao)*1.25), lo=texture2D(uDet,vQ*vec2(3.1,1.9)+.71).g, rub=wear;
#ifdef GROUND
    float au=abs(vUv.x); rub=max(rub,max(smoothstep(.88,.985,au),exp(-au*au*330.)*.85)*(.35+1.1*lo)); cav=max(cav,.42*smoothstep(.05,.16,au)*smoothstep(.42,.24,au)+.6*smoothstep(.10,.045,vQ.y));
#endif
    float mz=lo*.62+M.g*.42+cav*.30+(h-.5)*.35-rub*.34, ml=smoothstep(.64,.72,mz), ha=smoothstep(.52,.64,mz)*(1.-ml), br=smoothstep(.36,.80,rub+(M.g-.5)*1.1), tin=smoothstep(.66,.36,M.g);
    S.alb=mix(vC,vC*vec3(.105,.120,.135)+.006,(.80+.20*tin)*(1.-br)); S.alb=mix(S.alb,vec3(.085,.030,.018),ha*.75*(1.-br*.6)); S.alb=mix(S.alb,mix(vec3(.022,.080,.055),vec3(.115,.275,.195),sat(h*1.1+(mz-.70)*2.2)),ml); S.rough=mix(mix(S.rough*.72+(M.g-.5)*.10,.27,br),.80,max(ml,ha*.4)); S.metal*=1.-max(ml,ha*.7); S.alb*=mix(1.,.45,cav*(1.-ml)); g*=mix(.7,2.0,ml); }
  else if(k==2||k==0){ // 鑄銅、鎏金、銀：砂目、凹處積垢或銅綠、凸處磨亮
    float pt0=p, cav=sat((1.-ao)*1.25), gr=smoothstep(.35,.95,cav+(m-.5)*.35-wear*.5); S.rough=mix(S.rough+(M.g-.5)*.05,S.rough*.62,wear*.8); if(vB.x>0.) g.y+=(sin(vQ.y*29.+2.*sin(vQ.y*9.))*.028)*(1.-pt0); /* 銅劍也是磨出來的 */ S.alb=mix(S.alb,min(S.alb*1.16+.03,vec3(1.)),wear*.7); S.alb*=mix(vec3(1.),vec3(.30,.24,.20),gr*.85);
    float pt=p*min(1.,p*3.5)*smoothstep(.46,.74,m*.62+cav*.62-wear*.55+(h-.5)*.6); S.alb=mix(S.alb,mix(mix(vec3(.060,.045,.030),vec3(.040,.105,.085),smoothstep(.35,.75,pt)),vec3(.17,.33,.26),smoothstep(.45,.80,cav)*h),pt); S.metal*=1.-pt; S.rough=mix(S.rough,.82,pt); g*=1.+pt*1.6; float au=S.metal*smoothstep(.50,.78,1.-S.alb.b/max(S.alb.r,.01))*smoothstep(.20,.36,S.alb.g); S.alb=mix(S.alb,vec3(1.,.735,.33)*S.alb.r*1.06,au*.60); } // 金的反射偏暖：不修的話映著冷天色會發橄欖綠
  else if(k==3){ // 熟鐵：鎚打面、黑皮、鏽
    float cav=sat((1.-ao)*1.1), r=sat(p*1.15)*smoothstep(.62,.84,m*.62+cav*.75+(M.g-.5)*.5-wear*.45); S.alb*=.94+.10*m; S.rough=min(S.rough,.46)+(m-.5)*.07; S.rough=mix(S.rough,.22,wear*.8); S.alb=mix(S.alb,S.alb*1.5+.08,wear*.8); S.alb*=mix(1.,.38,cav); S.alb=mix(S.alb,mix(vec3(.040,.016,.010),vec3(.125,.042,.015),M.r),r); S.metal*=1.-r*.95; S.rough=mix(S.rough,.90,r); g*=1.+r*1.2; }
  else if(k==4){ // 木：年輪明暗、導管細孔、手汗包漿
    float ring=.5+.5*sin((vQ.x*p*900.+M.g*7.+M.a*2.)*2.2), pore=smoothstep(.40,.28,h); S.alb*=mix(.62,1.12,ring*.55+M.a*.55); S.alb*=1.-.55*pore; S.alb*=mix(.35,1.,ao); S.alb=mix(S.alb,S.alb*1.35+.02,wear*.6); S.rough+=pore*.2-wear*.16; }
#ifndef GROUND
  else if(k==5){ // 皮革：毛孔、皺褶、壓暗的凹處、磨白的稜
    S.alb*=.72+.50*m*(.6+.8*h); S.alb*=mix(.28,1.,ao); S.alb=mix(S.alb,S.alb*1.7+.045,wear*.75*(.5+M.r)); S.rough+=(h-.5)*.22-wear*.10; S.sheen=.05; }
  else if(k==6||k==7){ // 絲繩、麻繩（斜捻股紋）與扁織帶（人字紋）
    float ph=k==6?(vQ.y*(700.+1500.*p)+vQ.x*(520.+700.*p)):(vQ.y*2100.+abs(vQ.x)*1500.), fw=fwidth(ph), fd=sat(1.5-fw*.45), s=sin(ph), l=.5+.5*s; S.alb*=mix(1.,mix(.50,1.12,l),fd)*(.86+.28*h); S.alb*=mix(.22,1.,ao); vec2 dir=k==6?normalize(vec2(520.+700.*p,700.+1500.*p)):normalize(vec2(1500.*sign(vQ.x),2100.)); g+=dir*cos(ph)*.55*fd; S.sheen=.10+.22*(1.-S.rough); S.alb=mix(S.alb,S.alb*1.25+.02,wear*.5); }
  else if(k==8){ // 鮫皮：大小不一的珠粒，粒頂磨平發白、粒間積黑
    float b=texture2D(uDet,q).b, t=smoothstep(.52,.34,b); S.alb*=mix(vec3(.40,.36,.30),vec3(1.05),t); S.rough=mix(.70,S.rough,t); g*=smoothstep(.10,.30,b); S.alb*=mix(.30,1.,ao); }
#endif
  else if(k==9){ // 玉：雲絮、薄處透光
    float w=texture2D(uDet,vQ*vec2(3.6,2.7)+.13).g; S.alb*=mix(.88,1.08,smoothstep(.30,.70,w)); S.alb=mix(S.alb,S.alb*.7+vec3(.24,.27,.24),smoothstep(.58,.80,w)*.35); S.trans=.55*p+.45*wear; S.alb*=mix(vec3(.45,.62,.56),vec3(1.),ao); }
  else if(k==10){ // 靈晶：顏色由五行給；深處暗、受光對側透亮
    float nv=abs(dot(N,Vv)); vec3 R2=refract(-Vv,N,.62); float cu=sat(dot(R2,-normalize(uLightDir+vec3(0.,.5,0.)))); cu*=cu; vec3 deep=mix(D*D*.07,E*mix(E,vec3(1.),.22),sat(cu*1.35+(texture2D(uDet,vL.xy*6.).g-.5)*.10)); // 受光那側沉、對側透亮，才像透明的石頭
    vec3 gc=mix(deep,vec3(dot(deep,vec3(.33))),T<.5?.55:.0); float fc=1.-nv; S.alb=gc*.12; S.emit=gc*(.46+.07*T)+E*(.04+.03*T)*fc*fc; S.trans=.2; float gh=sat(dot(N,normalize(uLightDir+Vv+vec3(1e-5)))); gh*=gh; gh*=gh; gh*=gh; gh*=gh; gh*=gh; gh*=gh; S.emit+=.75*gh*gh*uSun; S.rough=.06; }
  else if(k==11){ S.alb*=mix(.40,1.,ao); S.alb=mix(S.alb,S.alb*1.5+.02,wear*.55); S.rough+=(1.-m)*.04; } // 漆：底色沉、面層亮
#ifndef GROUND
  else if(k==12){ S.alb*=mix(.80,1.06,h)*mix(vec3(.50,.36,.22),vec3(1.),ao); S.alb=mix(S.alb,S.alb*1.12+.03,wear*.6); S.trans=.22; } // 骨角牙
  else if(k==13){ float th=.72+.28*sin(vUv.x*75.); S.alb*=mix(1.,.62,smoothstep(.35,1.,vUv.y))*th; S.sheen=.25; S.emit=E*.05*T*smoothstep(.6,1.,vUv.y); }
#endif
  else if(k==14){ float fl=ns(vec2(vL.y*22.-uTime*1.4,vL.x*9.)); S.alb=E*.25*uCalm; S.metal=0.; S.emit=mix(E,vec3(1.),.10+.18*fl)*(.55+.07*T)*(.72+.36*fl)*uPow; }
#ifndef GROUND
  else if(k==15){ float a1=vUv.x*3.+vL.y*34., a2=-vUv.x*3.+vL.y*34., s1=abs(fract(a1)-.5), s2=abs(fract(a2)-.5), kk=max(smoothstep(.20,.27,s1),smoothstep(.20,.27,s2)); S.alb*=mix(.22,.86+.14*sin((s1>.235?a1:a2)*44.),kk); S.alb*=1.-smoothstep(.03,.0,abs(min(s1,s2)-.235))*.35; S.sheen=.1; }
#endif
  else if(k==16){ vec2 w=sin(vQ*vec2(3600.)); float fd=sat(1.5-fwidth(vQ.y*3600.)*.5); S.alb*=(1.-.22*fd*(.5+.5*w.x*w.y))*(.84+.3*m)*mix(.35,1.,ao); S.sheen=.10;
    if(p>.5){ // 綾緞：四瓣小花的菱格暗紋（同色，只差在織向與光澤）、細緯紋、隨手勢拉扯的淺皺；光澤寬而軟，落在斜面上
      vec2 c=fract(vec2(vQ.x+vQ.y,vQ.x-vQ.y)*120.)-.5, a2=abs(c); float px=fwidth(vQ.y)*120., fl=smoothstep(.5+px,.5-px,(length(c)/(.20+.13*abs(cos(2.*atan(c.y,c.x)))))*.5), ln=smoothstep(.030+px,.030,.5-max(a2.x,a2.y)), mo=max(fl,ln)*sat(1.4-px*3.);
      vec2 w0=vQ*vec2(8.,19.); float n0=texture2D(uDet,w0).g, n1=texture2D(uDet,w0+vec2(.02,0.)).g, n2=texture2D(uDet,w0+vec2(0.,.02)).g; g+=vec2(n1-n0,n2-n0)*1.5+vec2(0.,cos(vQ.y*9000.)*.10*sat(1.5-fwidth(vQ.y*9000.)*.5)); // 皺
      S.alb*=mix(.84,.99,mo)*(.92+.16*n0); S.rough=mix(.44,.29,mo); S.sheen=.70*(.75+.25*mo); S.trans=.16; } }
#ifndef GROUND
  else if(k==17){ vec2 q2=mat2(.80,.60,-.60,.80)*vQ*7.3; float h2v=texture2D(uDet,q2+.21).g, lo=texture2D(uDet,q2*.23).g; h=h*.5+h2v*.5; g*=.55+.9*h2v; /* 兩層不成倍數、轉了角度的取樣，磚紋才不會重複 */ S.alb*=(.55+.55*h+.55*(lo-.3))*mix(vec3(1.05,1.,.93),vec3(.93,.98,1.06),lo)*mix(.35,1.,ao); S.alb=mix(S.alb,S.alb*1.5+.03,wear*.7); S.rough+=(h-.5)*.2; }
  else if(k==18){ // 翎羽（鏨刻的金屬羽片）：由羽軸斜出的細羽枝，近看一絲一絲、遠看只剩柔和的緞光
    float sx=vQ.x<0.?-1.:1., ph=(vQ.y-abs(vQ.x)*1.35)*3900., fd=sat(1.6-fwidth(ph)*.5), l=.5+.5*sin(ph), sh=smoothstep(.0009,.0005,abs(vQ.x)); fd*=1.-sh; S.alb*=mix(.92,mix(.40,1.12,l),fd)*mix(.34,1.,ao); g+=vec2(-1.35*sx,1.)*cos(ph)*.30*fd; S.rough+=.06*(1.-l)*fd; S.alb=mix(S.alb,min(S.alb*1.25+.04,vec3(1.)),max(sh*.7,wear*.6)); }
#endif
#ifdef GROUND
  if(k==17){ // 打製石刃：一槌一片，剝落處是淺淺的貝殼狀凹窩，窩與窩相接成稜。貼圖的藍通道就是到最近中心的距離，平方即碗形
    vec2 sq=vec2(vQ.x*1.9,vQ.y*1.25)+.11, d2=sq*2.3+.43; const float w=3./512.; float b0=texture2D(uDet,sq).b, bx=texture2D(uDet,sq+vec2(w,0.)).b, by=texture2D(uDet,sq+vec2(0.,w)).b, s0=texture2D(uDet,d2).b, sx=texture2D(uDet,d2+vec2(w,0.)).b, sy=texture2D(uDet,d2+vec2(0.,w)).b, sm2=smoothstep(.40,.56,M.g+.22*abs(vUv.x)-.08); // 大片之上，局部與刃口再補一輪小片
    g=g*.16+vec2(bx*bx-b0*b0,by*by-b0*b0)*7.5+vec2(sx*sx-s0*s0,sy*sy-s0*s0)*5.5*sm2; float rg=smoothstep(.46,.72,max(b0,s0*.95*sm2)); S.alb=vC*(.74+.24*smoothstep(.0,.5,b0)+.34*(M.g-.5))*mix(.45,1.,ao); S.alb=mix(S.alb,vC*1.35+.02,rg*.40+wear*.30); S.rough=clamp(.46+.18*M.g+rg*.10,.3,.9); }
#endif
  // 細節法線：切線由螢幕導數求得，uv 退化（零面積）時不擾動
  vec3 d1=dFdx(vW), d2=dFdy(vW); vec2 u1=dFdx(vQ), u2=dFdy(vQ); vec3 a=cross(d2,N), b=cross(N,d1), Tg=a*u1.x+b*u2.x, Bt=a*u1.y+b*u2.y; float l2=max(dot(Tg,Tg),dot(Bt,Bt)); if(l2>1e-26){ float iv=inversesqrt(l2); N=normalize(N-(Tg*g.x+Bt*g.y)*iv); }
  S.N=N; S.rough=clamp(S.rough,.06,1.); S.alb=max(S.alb,vec3(0.)); return S; }
vec3 shade(Surf S, vec3 Vv, vec3 No, float lit){
  vec3 N=S.N; float nv=clamp(dot(N,Vv),1e-4,1.), nl=dot(N,uLightDir), l=sat(nl); vec3 H=normalize(uLightDir+Vv+vec3(1e-5)); float nh=sat(dot(N,H)), vh=sat(dot(Vv,H)); vec3 R=reflect(-Vv,N)+vP*mix(.55,1.6,S.metal*sat(1.-S.rough*2.)); R*=inversesqrt(max(dot(R,R),1e-8)); // 近處的環境有視差，平面上才有漸層
  float r=S.rough; vec3 F0=mix(vec3(.042),S.alb,S.metal); float f5=1.-nv; f5=f5*f5*f5*f5*f5; vec3 Fr=F0+(max(vec3(1.-r),F0)-F0)*f5; float occ=sat(S.ao*1.1), so=sat(pow(nv+occ,exp2(-9.*r-1.))-1.+occ)*mix(.55,1.,smoothstep(-.35,.15,dot(R,No))); float sh=mix(.55,1.,lit);
  vec3 A=vec3(viewMatrix[0][1]-viewMatrix[0][0],viewMatrix[1][1]-viewMatrix[1][0],viewMatrix[2][1]-viewMatrix[2][0])*.50+Vv*.70; float gk=exp((dot(R,A)*inversesqrt(max(dot(A,A),1e-6))-1.)*mix(9.,2.,sqrt(r)))*mix(1.15,.34,r); vec3 B=Vv*1.4-A; float bk=1.-.80*exp((dot(R,B)*inversesqrt(max(dot(B,B),1e-6))-1.)*mix(6.5,2.,sqrt(r)))*(1.-r); // 隨鏡頭走的左上柔光與右下黑旗（拍金屬器物的布光）：兵器朝哪個方向，研磨面之間都分得出明暗
  vec3 ev=env(R,r)*bk+vec3(.96,.99,1.05)*gk+vec3(.016,.018,.020)*uTier; float el=dot(ev,vec3(.3,.6,.1)); ev*=mix(1.,(.40+1.04*el)/(1.+.50*el*el),sat(1.25-r)*S.metal); /* 金屬的反射拉開中間調、壓住亮部：研磨面有明有暗，才不像白紙 */ vec3 spec=ev*Fr*so*sh; float f6=1.-vh; f6=f6*f6*f6*f6*f6; spec+=min(ggx(nh,nv,l,max(r,.16)),4.)*l*(F0+(1.-F0)*f6)*uSun*1.5*lit*occ;
  float wrap=S.trans*.6, df=sat((nl+wrap)/(1.+wrap)); vec3 amb=mix(vec3(.30,.28,.28),vec3(.50,.56,.66),N.y*.5+.5)*S.ao; float mf=mix(.19,.40,smoothstep(.35,.75,1.-S.alb.b/max(S.alb.r,.02))); /* 金屬本來沒有漫射；留一點底色，背著光拿在手上才不會變成黑鐵、舊銅，也才跟衣飾的金邊同調 */ vec3 dif=S.alb*S.metal*(amb*mf+uSun*l*lit*.08)+S.alb*(1.-S.metal)*(amb+uSun*df*.92*mix(.12,1.,lit)*mix(.7,1.,S.ao));
  dif+=S.alb*S.trans*(.30+.55*pow(1.-nv,2.))*(.55+.45*sat(-nl)); spec+=S.sheen*(mix(S.alb,vec3(1.),.35))*pow(1.-nv,3.)*S.ao*1.6*sh; return dif+spec+S.emit; }
`;
/** 刃身專用的反射：研磨過的鋼幾乎只看得到它映出的東西，所以環境要有銳利的明暗——黑旗、柔光窗、天際線。
 *  一半跟著世界走（天、地平線、水面、遠山，刃一轉就掃過去），一半跟著鏡頭走（左上亮窗、右側黑旗），任何角度相鄰的研磨面都是一明一暗。沒有取樣、只有三個 exp */
const GROUND = /* glsl */`
vec3 benv(vec3 R, float r){
  vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); float w=.035+r*.85, y=R.y+.10*sin(R.x*3.7+R.z*2.9), a=dot(R,Y*.62-X*.78)+.13*sin(y*7.+1.3);
  float key=smoothstep(-w,w,a+.05), fall=mix(1.,.34,smoothstep(.0,.62,a)), kick=smoothstep(-.40+w,-.40-w,a), h=(y-.20)/(.030+r*.45), hor=exp(-h*h), q=sin(y*8.3+R.x*4.1-R.z*2.3), bar=smoothstep(-.30-w*2.,-.05+w*2.,q)*smoothstep(1.35,.55,q+w); // bar：遠山、樹影橫過亮窗，亮面上才有一段一段掃動的明暗
  vec3 sky=mix(vec3(.42,.52,.66),vec3(.09,.14,.24),smoothstep(.15,.95,y)), gnd=mix(vec3(.10,.12,.14),mix(vec3(.30,.35,.40),vec3(.12,.14,.17),smoothstep(-.35,-.95,y)),smoothstep(.17,-.12,y)); // 地平線下先是一道暗岸，再是映天的水面
  vec3 c=mix(gnd,sky,smoothstep(-w,w,y-.20));
  c=c*(.44+.46*key+.45*kick)+vec3(1.,.975,.93)*(key*fall*(.24+.62*bar)+hor*(.12+.42*key))+vec3(.55,.70,.95)*kick*(.10+.16*bar); return mix(c,vec3(.34,.38,.43),r*r*.8); }
vec3 bshade(Surf S, vec3 Vv, vec3 No, float lit, vec3 E, float edge){
  vec3 N=S.N; float nv=clamp(dot(N,Vv),1e-4,1.), l=sat(dot(N,uLightDir)), T=uTier*.25; vec3 H=normalize(uLightDir+Vv+vec3(1e-5)); float nh=sat(dot(N,H)), r=S.rough; vec3 R=reflect(-Vv,N)+vP*1.05+vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*dot(vP,vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]))*2.6; R*=inversesqrt(max(dot(R,R),1e-8));
  vec3 F0=mix(vec3(.042),mix(S.alb,S.alb*1.12+.06,T*smoothstep(.45,.85,S.alb.b/max(S.alb.r,.02))),S.metal); float f5=1.-nv; f5=f5*f5*f5*f5*f5; vec3 Fr=F0+(max(vec3(1.-r),F0)-F0)*f5; float occ=sat(S.ao*1.1), sh=mix(.62,1.,lit); vec3 sun=mix(vec3(1.),uSun,.7);
  vec3 ev=benv(R,r)*sun*mix(1.26,1.42,T)*S.ao; vec3 c=ev*Fr*sh+min(ggx(nh,nv,l,max(r,.13)),5.)*l*Fr*uSun*1.3*lit*occ;
  vec3 amb=mix(vec3(.26,.25,.26),vec3(.44,.50,.60),N.y*.5+.5)*S.ao; c+=S.alb*mix((amb+uSun*l*.92*mix(.15,1.,lit)),amb*.16,S.metal); c+=S.sheen*mix(S.alb,vec3(1.),.35)*pow(1.-nv,3.)*sh;
  c=mix(c,vec3(.80,.84,.89)*(.62+.38*dot(ev,vec3(.33)))*sun,S.mist*.86); // 刃文的霧白不隨反射變黑
  c=mix(c,mix(mix(S.alb*1.5+.04,mix(vec3(1.,1.02,1.05),S.alb*1.25+.12,step(vM.x*255.,2.5)*step(1.5,vM.x*255.)),S.metal),E*.85+.35,.62*T*step(1.5,uTier))*sun*mix(.62,1.05,T)*mix(.75,1.,lit),edge); return c+S.emit; }
`;
const END = /* glsl */`
  c=shoulder(c); c=mix(c, mix(uC1,uC2,uDual*step(0.,vL.x))*1.5+.9, uWhite);
  if(uMode>.5){ vec3 q=normalize((viewMatrix*vec4(N,0.)).xyz); float k=.5+.5*dot(q,normalize(vec3(-.35,.55,.75))); c=vec3(mix(.10,.62,k*k)*mix(.45,1.,vK.x)); }
  gl_FragColor=vec4(c,al);
  #use <color_out>
}`;
const START = /* glsl */`void main(){ float al=1.; vec3 N=vN; float nn=dot(N,N); N=nn>1e-12?N*inversesqrt(nn):vec3(0.,0.,1.); if(!gl_FrontFacing) N=-N; vec3 Vv=isOrthographic?normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])):normalize(cameraPosition-vW); vec3 No=N;`;
/** 升階凝成：刃上的嵌絲、棘、龍首跟著刃一起長出來；護手以下（y < 6 公分）一開始就在 */
const MELT = 'if(uRev<90.&&vL.y>.06&&vL.y+ns(vec2(vL.x*60.,vL.y*40.))*.05>uRev) discard;';
/** 刃身：多了五行刻紋（陰刻嵌金銀：槽緣壓暗、槽底微光）與升階時的凝成 */
const BLADE = /* glsl */`#define GROUND
${HEAD}${PATTERN}${LIT}${GROUND}
${START} float u=vUv.x, y=vUv.y;
  if(uRev<90.){ float r=vL.y+ns(vec2(u*5.,vL.y*40.))*.05; if(r>uRev) discard; }
  vec2 sp=split(u,y); vec3 E=mix(uC1,uC2,sp.x), D=mix(uD1,uD2,sp.x); float t=uTime, T=uTier; Surf S=surface(N,Vv,E,D);
  if(vM.x*255.>2.5&&vM.x*255.<3.5&&(vB.y>0.||u<0.)){ // 熟鐵刀坯只磨了刃口：黑皮鎚面旁一道亮鋼，交界是一條細而硬的稜
    float dh=(1.-abs(u))*vB.x, hb=min(.0085,vB.x*.36)+(texture2D(uDet,vec2(.17,vL.y*2.6)).g-.5)*.0030, aa=max(fwidth(dh)*.7,.00022), hz=smoothstep(hb+aa,hb-aa,dh); vec3 d1=dFdx(vW), d2=dFdy(vW), Gu=(cross(d2,N)*dFdx(u)+cross(N,d1)*dFdy(u))*sign(u); Gu*=inversesqrt(max(dot(Gu,Gu),1e-26)); float sk=texture2D(uDet,vQ*vec2(5.,30.)).r;
    vec3 Nh=N+Gu*.30+(S.N-N)*.12; Nh*=inversesqrt(max(dot(Nh,Nh),1e-8)); S.N=mix(S.N,Nh,hz); S.N*=inversesqrt(max(dot(S.N,S.N),1e-8)); S.alb=mix(S.alb*mix(1.,.55,smoothstep(hb+.0016,hb,dh)),vec3(.60,.62,.64)*(.72+.5*sk),hz); S.rough=mix(S.rough,.20+.10*sk,hz); S.metal=mix(S.metal,1.,hz); }
  float zone=vK.z; if(zone>.01){ float w=max(vB.x,.002); PREF=max(abs(vB.y),.022); zone*=smoothstep(.42,.78,vB.x/PREF); vec2 p=vec2(u*w,y); /* 紋樣大小跟著整把刃走，不跟局部寬度縮放；接近劍尖就淡出 */ bool two=uDual>.5&&sp.x>.5; float m=sat(pat(two?uK2:uK1,p,u,w,t)*max(sp.x,1.-sp.x)); /* 只算自己這半邊的紋樣：驅動會把函式整段抄兩次 */ float cover=T<.5?0.:smoothstep(.40+.22*T,.26+.20*T,y/uLen); m*=zone*cover; // 低階只刻劍根，往上漸次刻滿
    float lip=m*(1.-m)*4.; vec3 ink=T<1.5?S.alb*.30:mix(vec3(.60,.62,.66),vec3(.93,.70,.33),step(2.5,T)); float el=step(.5,mix(uK1,uK2,sp.x))*step(1.5,T), far=smoothstep(.0018,.0048,fwidth(vL.y)+fwidth(vL.x)); lip*=1.-far*.7; /* 遠看時刻痕細過像素：收掉暗槽、留住光，鋼才不會被染髒 */ ink=mix(ink,D*.10+.006,el); S.metal*=1.-m*el*(1.-far*.7); S.mist*=1.-m; /* 無相嵌金銀；有五行的刻槽是暗的，光從槽底透上來，顏色才飽和、不會被亮鋼沖淡 */ S.alb=mix(S.alb,ink,m*mix(.85,.96-.45*far,el))*(1.-lip*.42); S.rough=mix(S.rough,.34,m*.7); S.ao*=1.-lip*.5; float x=(fract(y/uLen*.8-t*.16)-.5)*7., wave=exp(-x*x); float mm=m*m; mm*=1.+.5*el*far; S.emit+=(mix(E,E*E,.25)*mm*(T<1.5?.10:mix(.03+.03*T,.20+.22*T,el))+(E*.55+hot(E)*.20)*mm*mm*el*(.10+.55*wave)*(T-1.)*.5)*uPow*(.80+.20*sin(t*1.5+y*5.)+.35*wave); /* 槽心比槽緣亮，靈光一陣一陣往劍尖湧 */ }
  S.emit+=(vec3(.85,.9,1.)*1.2+E)*sp.y*(.02+.09*T)*zone; if(T<.5&&zone>.01) S.alb=mix(S.alb,S.alb*(E*.9+.35),.30*smoothstep(.22,.02,y)*step(.5,uK1)); // 凡鐵只在劍根泛一點火候色
  float de=(1.-abs(u))*vB.x, pd=fwidth(de)+1e-6, steel=S.metal*step(.5,vM.x*255.); de=vB.y<0.&&u>0.?1.:de; // 單刃（aB.y 為負）的刀背不開鋒
  float edge=smoothstep(max(.00075,pd*1.15),max(.00035,pd*.35),de)*(.35+.65*steel)*step(1e-5,vB.x)*(1.-.35*step(T,.5));
  if(T>2.5&&vB.x>.0085){ float gd=de<.5?abs(de-min(.0052,vB.x*.24)):1., gw=max(.00042,pd*.5), gl=smoothstep(gw+pd*.5,gw-pd*.3,gd)*smoothstep(.05,.09,y)*smoothstep(uLen*.99,uLen*.90,y); S.alb=mix(S.alb,vec3(1.,.70,.24),gl*.95); S.metal=mix(S.metal,1.,gl); S.rough=mix(S.rough,.20,gl); S.emit+=vec3(.09,.06,.008)*gl+E*exp(-gd/.0013)*(.03+.07*(T-2.5))*smoothstep(.05,.09,y)*step(de,.5)*uPow; } // 地、天：貼著刃口走一道嵌金，槽裡透出靈光
  vec3 c=bshade(S,Vv,No,CAST,E,edge); if(T>3.5){ float nv=abs(dot(S.N,Vv)); c+=(.5+.5*cos(6.283*(vec3(0.,.33,.67)+nv*1.1+y*.7)))*.018*S.metal; }
  if(uRev<90.) c+=(E*1.6+.7)*smoothstep(uRev-.09,uRev,vL.y);
${END}`;
/** 其餘一切實體：刻痕裡的靈光由 aBake.z 決定（例如鑲槽底、符文），沿兵器緩緩流動 */
const FIT = /* glsl */`${HEAD}${LIT}
${START} ${MELT} float side=uDual*smoothstep(-.012,.012,vL.x), T=uTier; vec3 E=mix(uC1,uC2,side), D=mix(uD1,uD2,side); Surf S=surface(N,Vv,E,D);
  if(vK.z>.004){ float x=(fract(vL.y*1.1-uTime*.16)-.5)*6.; S.emit+=E*vK.z*(.20+.12*T)*(.65+.20*sin(uTime*1.5+vL.y*9.)+.8*exp(-x*x))*uPow; }
  vec3 c=shade(S,Vv,No,CAST);
${END}`;
const CRYSTAL = /* glsl */`${HEAD}${LIT}
${START} ${MELT} float side=uDual*smoothstep(-.012,.012,vL.x); vec3 E=mix(uC1,uC2,side), D=mix(uD1,uD2,side); float nv=abs(dot(N,Vv)), f=1.-nv; f=f*f; float cl=texture2D(uDet,vL.xy*vec2(9.,2.5)+vec2(0.,-uTime*.02)).g; vec3 R=reflect(-Vv,N)+vP*.5, Q=refract(-Vv,N,.68)+vP*.8; R*=inversesqrt(max(dot(R,R),1e-8)); Q*=inversesqrt(max(dot(Q,Q),1e-8));
  float in1=dot(env(Q,.12),vec3(.33)); vec3 c=mix(D*.40,E,sat(in1*.95+(cl-.5)*.35))*(.35+.75*in1)+env(R,.08)*(.06+.65*f)+E*f*.25; float gl=sat(dot(N,normalize(uLightDir+Vv+vec3(1e-5)))); gl*=gl; gl*=gl; gl*=gl; gl*=gl; c+=gl*gl*.55*uSun; al=clamp(.24+f*.55+in1*.30,0.,.88)*max(uPow,uCalm*.8);
${END}`;
const FRAGS = { blade: BLADE, fit: FIT, crystal: CRYSTAL };
/** 每種料（KINDS 的順序）的細節：貼圖每公尺重複幾次（橫、縱）與起伏強度；用貼圖的哪個通道 */
const DETAIL_KF = [[30,30,0.10],[26,8,0.018],[34,34,0.09],[5.5,5.5,0.085],[34,5,0.30],[46,46,0.34],[60,20,0.16],[60,20,0.16],[62,62,0.60],[18,18,0.035],[10,10,0.0],[16,16,0.018],[26,4,0.12],[90,6,0.25],[1,1,0],[30,30,0.08],[70,70,0.30],[20,20,0.45],[30,30,0.03]].flat();
const DETAIL_KC = [[0,1,0,0],[1,0,0,0],[0,1,0,0],[0,0.22,-0.78,0],[0,0,0,1],[0,0.35,0.65,0],[0,0,0,1],[0,0,0,1],[0,0,-1,0],[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,0,0,1],[0,0,0,1],[0,0,0,0],[0,1,0,0],[0,0.5,0.5,0],[0,0.6,0.4,0],[0,1,0,0]].flat();
/** kind：blade 刃身（帶五行刻紋）｜fit 其他實體｜crystal 半透明靈刃 */
export function swordMaterial(kind, U) {
  const m = new GX.ShaderMaterial({ name: 'sword_' + kind, uniforms: { ...U, uDet: { value: detailTex() }, uKF: { value: DETAIL_KF }, uKC: { value: DETAIL_KC } }, vertexShader: V, fragmentShader: FRAGS[kind], side: GX.DoubleSide });
  m.glow = kind === 'crystal';
  if (kind === 'crystal') { m.transparent = true; m.depthWrite = false; m.isEffect = false; }
  m.userData = { outlineWidth: kind === 'crystal' ? 0 : 1 }; return m;
}
/** 描邊：顏色取自本體（壓暗），近看細到一個像素以下，遠看仍把兵器從背景裡托出來 */
export function swordOutline(U) {
  return new GX.ShaderMaterial({ name: 'sword_line', isEffect: false, side: GX.BackSide, uniforms: { uWhite: U.uWhite, uRev: U.uRev, uRes: G.uRes, uLinePx: G.uLinePx, uMode: G.uMode, uSun: G.uSun }, vertexShader: /* glsl */`attribute vec3 color,aSmooth; attribute float aOutline; attribute vec4 aMat; uniform float uLinePx; uniform vec2 uRes; varying vec3 vC; varying float vY;
#use <bone_decl>
void main(){ vY=position.y; float l=dot(color,vec3(.3,.6,.1)); vC=mix(color,vec3(l)*vec3(.80,.90,1.12),aMat.z*.6)*mix(.16,.10,aMat.z)+vec3(.004,.004,.007); vec3 nLocal=aSmooth, pLocal=position;
  #use <bone_matrix>
  #use <normal_bone>
  #use <pos_bone>
  vec4 mv=modelViewMatrix*vec4(pLocal,1.); vec3 n=normalize(normalMatrix*nLocal+vec3(0.,0.,1e-6)); bool ortho=projectionMatrix[2][3]==0.; float wpp=2./(abs(projectionMatrix[1][1])*uRes.y)*(ortho?1.:-mv.z), w=clamp(uLinePx*.55*uRes.y/1000.*wpp,.00010,max(.0011,.7*wpp))*aOutline;
  mv.xyz+=n*w; mv.z-=w*.6; gl_Position=projectionMatrix*mv; if(aOutline<.01) gl_Position=vec4(2.,2.,2.,1.); }`, fragmentShader: /* glsl */`varying vec3 vC; varying float vY; uniform vec3 uSun; uniform float uMode,uRev; void main(){ if(uRev<90.&&vY>max(.06,uRev-.05)) discard; gl_FragColor=vec4(uMode>.5?vec3(.03):vC*mix(vec3(1.),uSun,.5),1.);
#use <color_out>
}` });
}
// 細節貼圖要算幾十毫秒：趁開場閒著先算好，第一次召出兵器時才不會頓一下
globalThis.requestIdleCallback?.(() => detailTex(), { timeout: 4000 });
