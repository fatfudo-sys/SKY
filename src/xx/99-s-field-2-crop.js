// 99-s-field-2-crop.js — 稻子、埂上的草、水田的水面與白鷺：三支自己的程式，全部在 XX.draw 裡畫（不透明，不多開一趟）。
//   · 稻：一塊 0.6 公尺四叢，一條清單；近處一級細葉、遠處一級寬葉，越遠抽得越疏、葉子越寬，逐叢換級，看不出界線；再遠只剩水面的顏色。
//   · 水：一塊一片，淺泥、天光倒影、風紋；遠處照覆蓋度混成稻色。季節看 XX.farm.season()：春秧、夏綠、秋黃、冬茬；靈米四季常青，夜裡穗尖微亮。
//   API：F.crop = { cfg, stats, on }
(() => {
'use strict';
const XX = window.XX, F = XX && XX.fields; if (!F || !F.look || typeof PLANT_GLSL === 'undefined') return;
const PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, h2 = F.h2, T = F.terr, { OX, OY, OZ, MUD, WAT } = F;
const C = F.crop = { on: true, stats: { tiles: 0, near: 0, far: 0, tris: 0, draws: 0, ms: 0, build: 0 },
  // R0 細葉到幾公尺、R1 開始抽疏、R2 稻子畫到幾公尺、cap 每級最多幾塊
  cfg: { low: { R0: 0, R1: 9, R2: 58, cap: [0, 2200] }, med: { R0: 7, R1: 16, R2: 95, cap: [900, 4200] }, high: { R0: 11, R1: 21, R2: 135, cap: [1800, 7000] }, ultra: { R0: 15, R1: 26, R2: 180, cap: [3200, 12000] } } };
const KIND = { rice: 0, spirit: 1, grass: 2, dry: 3, open: 4 };
// ---------------------------------------------------------------- 共用：作物的顏色與覆蓋（k 種類、t 田塊的深淺）
const CROP = `uniform vec4 uSs;uniform vec4 uS2;                       // uSs 高度、黃熟、穗、覆蓋 · uS2 夜、冬茬、嫩綠、水的多少
vec3 cropC(float k,float t,float y){vec3 g=mix(vec3(.22,.34,.12),vec3(.33,.47,.16),uS2.z);g=mix(g,mix(vec3(.40,.42,.15),vec3(.64,.51,.20),smoothstep(.1,.8,y)),clamp(uSs.y+(t-.5)*.5*step(.02,uSs.y),0.,1.));g=mix(g,vec3(.50,.43,.28),uS2.y);
 if(k>.5&&k<1.5)g=mix(vec3(.20,.35,.18),vec3(.43,.47,.22),smoothstep(.30,1.,y)*.5+uSs.y*.35);else if(k>1.5&&k<2.5)g=mix(vec3(.23,.32,.12),vec3(.40,.40,.19),t*.55+uS2.y*.35+uSs.y*.25);else if(k>2.5&&k<3.5)g=mix(vec3(.18,.31,.12),vec3(.26,.38,.16),t);else if(k>3.5)g=mix(vec3(.33,.47,.16),vec3(.50,.43,.28),uS2.y);
 return g*(.90+.20*t)*mix(vec3(.74,.80,.72),vec3(1.06,1.05,1.),y);}
float cropH(float k,float t){return k<.5?uSs.x*(.86+.24*t):k<1.5?mix(.62,.82,clamp(uSs.x,0.,1.))*(.92+.14*t):k<2.5?.30+.22*t:k<3.5?.34+.10*t:.24;}`;
// ---------------------------------------------------------------- 稻
const VS = lite => `${PLANT_GLSL}${CROP}
layout(location=0) in vec4 aV;layout(location=1) in vec4 aW;layout(location=2) in vec4 iA;layout(location=3) in vec4 iB;
uniform vec4 uLd;uniform vec3 uPlayer;                       // uLd R0、R1、R2、級
${lite ? '' : 'uniform vec4 uPst[6];uniform float uPn;                    // 近處的蟲獸：位置、推開多寬'}
out vec3 vPos;out vec3 vN;out vec3 vCol;out vec2 vK;${lite ? '' : 'out vec2 vE;'}
void main(){vec3 b=iA.xyz;float d=distance(b.xz,uCam.xz),h=iA.w,k=iB.x,t=iB.y;bool gr=k>1.5&&k<2.5;float R2=gr?uLd.z*.62:uLd.z,dn=clamp(pow(uLd.y/max(d,.1),1.25),.05,1.),fd=1.-smoothstep(R2*.72,R2,d+h*6.),cut=uLd.x+(h-.5)*4.;
 float sc=clamp((dn-h)/.05,0.,1.)*fd;if(sc<=0.||(uLd.w<.5?d>=cut:d<cut)){gl_Position=vec4(2.,2.,2.,1.);vPos=vec3(0);vN=vec3(0,1,0);vCol=vec3(0);vK=vec2(0);${lite ? '' : 'vE=vec2(0);'}return;}
 vec2 hs=hash22(b.xz*3.7+aW.w*5.3+floor(aV.xy*4.)*1.9);float ear=step(1.5,aW.z),H=cropH(k,t)*(.86+.28*hs.x)*iB.w*(.45+.55*sc),y=aV.z,a=aW.x+hs.y*6.2832+iB.z,L=aW.y*(gr?1.35:k>2.5&&k<3.5?1.7:1.);
 if(ear>.5)H*=clamp(k>.5&&k<1.5?1.:uSs.z,0.,1.)*1.06*step(k,1.5);
 vec2 dir=vec2(sin(a),cos(a)),sd=vec2(dir.y,-dir.x);float far=uLd.w,w=(ear>.5?.0105:gr?.012:k>2.5&&k<3.5?.045:.0105)*(far>.5?1.45:1.)/pow(dn,.62);
 float o=L*y*y*H*.62,up=H*(y-.30*L*y*y*y);float eq=max(y-.52,0.)/.48;if(ear>.5){o=H*(.10*y+.27*eq*(.7+.6*hs.y));up=H*(y-.36*eq*eq*(.6+.8*hs.x));w*=smoothstep(.0,.3,eq)*(1.35-.75*eq*eq)+.16;}
 else w*=(1.-y*y*(k<.5?mix(.92,.35,uS2.y):.92))*(k<.5?1.+.55*uS2.z*(1.-uSs.y)+1.1*uS2.y:1.);
 vec3 p=b+vec3(aV.x*(gr?.9:1.)+(hs.x-.5)*.06,0.,aV.y+(hs.y-.5)*.06);p.xz+=dir*o;p.y+=up-.05;vec2 root=p.xz;
 float g=gust(p.xz),wv=(.05+.26*g)*(.4+uWind.z)*y*y*H;p.xz+=uWind.xy*(wv*(1.+.35*sin(uTime*3.1+b.x*.7+b.z*.5+hs.x*3.)))+dir*sin(uTime*5.+hs.y*20.)*.012*y;p.y-=wv*.35;
 vec2 q=p.xz-uPlayer.xz;float r=length(q),pk=(1.-smoothstep(.15,.85,r))*step(abs(uPlayer.y-b.y),1.6);p.xz+=q/max(r,.05)*pk*.42*y;p.y-=pk*.30*y*H;
 ${lite ? '' : 'for(int i=0;i<6;i++){if(float(i)>=uPn)break;vec4 e=uPst[i];vec2 s=p.xz-e.xz;float l=length(s),m=(1.-smoothstep(e.w*.35,e.w,l))*step(abs(e.y-b.y),1.);p.xz+=s/max(l,.05)*m*e.w*.45*y;p.y-=m*.13*y*H;}'}
 vec3 V=normalize(uCam-p);vec2 fs=normalize(vec2(-V.z,V.x)+1e-4);sd=normalize(mix(sd,fs*(dot(sd,fs)<0.?-1.:1.),far>.5?.75:.35)+1e-4);p.xz+=sd*w*aV.w;
 vPos=p;vN=normalize(vec3(dir.x*.55+sd.x*aV.w*.35,.75,dir.y*.55+sd.y*aV.w*.35));vCol=cropC(k,t,y)*(.84+.32*hs.x);if(ear>.5)vCol=mix(vCol,(k>.5?vec3(.50,.53,.25):vec3(.68,.53,.23))*(.88+.24*hs.y),.85*smoothstep(.0,.25,eq));${lite ? '' : 'vE=vec2(ear>.5?eq*11.:0.,aV.w);'}
 vK=vec2(mix(.30,1.,smoothstep(0.,.75,y)),(k>.5&&k<1.5)?ear*smoothstep(.68,1.,y)*uS2.x:0.);
 ${lite ? `vec3 S=uSunC*uSunC*PL_SUN,a2=vCol*vCol;float nl=max(dot(vN,uL),0.)*.5+.34;vCol=a2*(S*nl+plAmb(vN)*.95)*vK.x+vec3(.34,.62,.40)*vK.y*.12;` : ''}
 gl_Position=uVP*vec4(p,1.);}`;
const FS = lite => lite ? `in vec3 vPos;in vec3 vN;in vec3 vCol;in vec2 vK;out vec4 o;void main(){o=vec4(fog(sqrt(vCol),vPos),1.);}` : `${PLANT_GLSL}in vec3 vPos;in vec3 vN;in vec3 vCol;in vec2 vK;in vec2 vE;out vec4 o;
void main(){vec3 N=normalize(vN),V=normalize(uCam-vPos);vec3 al=vCol;if(vE.x>.6){float gr=abs(fract(vE.x+abs(vE.y)*.7)-.5)*2.;al*=mix(.76,1.1,smoothstep(.1,.7,gr))*(1.-.22*smoothstep(.12,.0,abs(vE.y)));}float sh=castShadow(vPos.xz)*treeSh1(vPos,vec3(0.,1.,0.));vec3 c=plLeaf(al,al*vec3(1.08,1.12,.62),N,V,vK.x,sh*mix(.55,1.,vK.x),.35);c+=vec3(.34,.62,.40)*vK.y*.12;o=vec4(fog(sqrt(c),vPos),1.);}`;
// ---------------------------------------------------------------- 水
const WV = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aK;out vec3 vP;flat out vec3 vK;void main(){vP=aP;vK=aK;gl_Position=uVP*vec4(aP,1.);}`;
const WF = lite => `${PLANT_GLSL}${CROP}in vec3 vP;flat in vec3 vK;out vec4 o;uniform vec4 uLd;uniform vec3 uPlayer;
void main(){vec2 p=vP.xz;float D=distance(uCam,vP),k=vK.x,t=vK.y;vec3 V=(uCam-vP)/D;float g=gust(p),cv=k>4.5?0.:k>3.5?.22:k<.5?uSs.w:max(uSs.w,.72);
 float n1=vnoise(p*.83),n2=vnoise(p*3.7+9.);vec3 mud=mix(vec3(.31,.26,.185),vec3(.40,.345,.25),n1*.6+n2*.4);mud*=mud*(1.-.22*uS2.y);
 float wet=clamp(uS2.w+(t-.5)*.5+(n1-.5)*.7,0.,1.),w=smoothstep(.30,.52,wet);if(k>.5&&k<1.5||k>4.5)w=max(w,.95);
 float far=1./(1.+D*.06);vec2 n=vec2(0.);${lite ? 'n=vec2(vnoise(p*2.3+uTime*.35)-.5,vnoise(p*2.3+7.-uTime*.31)-.5)*.05*far;' : `{float e=.10;vec2 a=p*1.35+uWind.xy*uTime*.7,b=p*4.6-uWind.yx*uTime*.55;float a0=vnoise(a),b0=vnoise(b);n=(vec2(vnoise(a+vec2(e,0.))-a0,vnoise(a+vec2(0.,e))-a0)*.55+vec2(vnoise(b+vec2(e,0.))-b0,vnoise(b+vec2(0.,e))-b0)*.40)*(.18+.9*g)*far*(1.-.45*cv);}
 {vec2 q=p-uPlayer.xz;float r=length(q);if(r<2.6&&abs(uPlayer.y-vP.y)<.7)n+=q/max(r,.1)*sin(r*10.-uTime*7.)*exp(-r*1.5)*.13;}`}
 vec3 N=normalize(vec3(-n.x,1.,-n.y)),R=reflect(-V,N);R.y=abs(R.y);vec3 S=uSunC*uSunC*PL_SUN,up=vec3(0.,1.,0.);float sh=${lite ? '1.' : 'castShadow(p)*treeSh1(vP,up)'};
 vec3 A=plAmb(up),sky=skyBase(R);sky*=sky;float tr=(1.-smoothstep(.05,.17+.10*vnoise(R.xz*7.),R.y))*.62;${lite ? '' : 'if(R.y>.03){vec2 cp=R.xz/(R.y+.16)*1.15+uTime*.006;float cl=smoothstep(.46,.78,vnoise(cp*1.5)*.58+vnoise(cp*3.7+3.)*.28+vnoise(cp*8.6)*.14)*smoothstep(.03,.22,R.y);sky=mix(sky,A*1.05+S*max(uL.y,.1)*.34,cl*.62);}'}
 sky=mix(sky,vec3(.045,.065,.035)*(A+S*.35)+uHor*uHor*.10,tr);
 float under=1.-.42*cv*(1.-smoothstep(uLd.z*.5,uLd.z,D));
 vec3 ml=mud*(S*max(uL.y,0.)*sh*.85+A*.9),wl=mix(ml*vec3(.86,.80,.62)*(.72+.56*n2),vec3(.10,.115,.07)*(A+S*sh*.3),.22);float nv=clamp(dot(N,V),0.,1.),Fr=.035+.90*pow(1.-nv,4.6);
 vec3 c=mix(ml,mix(wl*under,sky*mix(1.,under,.55),Fr),w);
 ${lite ? '' : 'vec3 H=normalize(V+uL);c+=S*pow(max(dot(N,H),0.),420.)*2.4*w*sh*under;'}
 float hR=max(cropH(k,t),.05),gz=clamp(hR*1.5/max(abs(uCam.y-vP.y)/D,.04)*.55,0.,1.),far2=smoothstep(uLd.y*.8,uLd.z*.8,D),q=cv*mix(.0,mix(.72,1.,gz),far2);
 vec3 rc=cropC(k,t,.72)*(.90+.16*n1);rc=plLeaf(rc,rc*vec3(1.05,1.08,.6),normalize(vec3(uWind.x*g*.4,1.,uWind.y*g*.4)),V,.74,sh,.12)*(1.+.14*g);if(k>.5&&k<1.5)rc+=vec3(.30,.62,.42)*uS2.x*.018;
 c=mix(c,rc,q);o=vec4(fog(sqrt(max(c,0.)),vP),1.);}`;
// ---------------------------------------------------------------- 白鷺
const BV = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 iA;layout(location=3) in vec4 iB;out vec3 vP;out vec3 vN;out float vC;   // aP.w 部位 aN.w 沿翼長／顏色 · iA 位置與朝向 · iB 振翅相位、飛、低頭、大小
void main(){vec3 p=aP.xyz,n=aN.xyz;float m=aP.w,f=iB.y;vC=aN.w;if(m>.5&&m<1.5){float s=sign(p.x),x=abs(p.x),a=sin(iB.x)*.85*f+.10*f,e=smoothstep(.0,.55,x);x*=f;p=vec3(s*x*cos(a*e),p.y*f+sin(a*e)*x+.02,mix(p.z*.75-.05,p.z,f));n=vec3(-s*sin(a),cos(a),0.);if(f<.05)p*=0.,p.y=.42;vC=smoothstep(.6,.9,aN.w)*.15;}
 else if(m>1.5&&m<2.5){float q=iB.z*(1.-f);vec2 r=p.yz-vec2(.52,.16);float a=q*1.25,c=cos(a),s=sin(a);r=vec2(c*r.x-s*r.y,s*r.x+c*r.y);p.yz=r+vec2(.52,.16);p.z=mix(p.z,min(p.z,.30)+max(p.z-.30,0.)*.8,f);p.y=mix(p.y,.56+(p.y-.56)*.22,f);}
 else if(m>2.5){float y=p.y-.36;p.yz=mix(p.yz,vec2(.40-.02*y,-.12+y*.95),f);}
 p*=iB.w;float c=cos(iA.w),s=sin(iA.w);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);vP=p+iA.xyz;vN=n;gl_Position=uVP*vec4(vP,1.);}`;
const BF = `${PLANT_GLSL}in vec3 vP;in vec3 vN;in float vC;out vec4 o;void main(){vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;vec3 a=vC<.5?vec3(.90,.90,.86):vC<1.5?vec3(.80,.58,.20):vec3(.16,.15,.14);vec3 c=plLeaf(a,a*.35,N,V,.6+.4*clamp(N.y+.6,0.,1.),1.,.05);o=vec4(fog(sqrt(c),vP),1.);}`;

const RICE = XL.duo('fieldRice', () => [VS(0), FS(0)], () => [VS(1), FS(1)], null, false, 'grass'), WATER = XL.duo('fieldWater', () => [WV, WF(0)], () => [WV, WF(1)], null, false, 'water');
// ================= 網格 =================
function mesh(lv) {
  const V = [], I = [], hills = [[-.15, -.15], [.15, -.15], [-.15, .15], [.15, .15]]; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let h = 0; h < 4; h++) { const n = lv ? 4 : 10, sg = lv ? 1 : 3; for (let i = 0; i < n + (lv ? 2 : 3); i++) { const ear = i >= n, a = i * 2.4 + h * 1.3, l = ear ? .5 : i < 2 ? .25 : .45 + r() * .75, k = V.length / 8, S = ear ? lv ? 2 : 4 : sg, bx = hills[h][0] + sin(a) * .03, bz = hills[h][1] + cos(a) * .03, hs = .78 + r() * .22;
    for (let j = 0; j <= S; j++) { const t = (ear ? lv ? [.46, .80, 1][j] : [0, .60, .74, .87, 1][j] : j / S * hs); if (j === S) V.push(bx, bz, t, 0, a, l, 0, h); else for (const q of [-1, 1]) V.push(bx, bz, t, q, a, l, ear ? 2 : 0, h); }
    for (let j = 0; j < S; j++) { const b = k + j * 2; if (j === S - 1) I.push(b, b + 1, b + 2); else I.push(b, b + 1, b + 3, b, b + 3, b + 2); } } }
  return { V: new Float32Array(V), I: new Uint16Array(I) };
}
function birdMesh() {
  const V = [], I = [], v = (x, y, z, m, nx, ny, nz, c) => { V.push(x, y, z, m, nx, ny, nz, c); return V.length / 8 - 1; }, tube = (P, m, c, seg) => { let p0 = -1; P.forEach((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dy = b[1] - a[1], dz = b[2] - a[2], l = hyp(dy, dz) || 1, ny = dz / l, nz = -dy / l, k = V.length / 8; for (let j = 0; j <= seg; j++) { const t = j / seg * TAU, x = cos(t), y = sin(t); v(q[0] + x * q[3], q[1] + y * q[3] * ny, q[2] + y * q[3] * nz, m, x, y * ny, y * nz, q[4] == null ? c : q[4]); } if (p0 >= 0) for (let j = 0; j < seg; j++) I.push(p0 + j, p0 + j + 1, k + j + 1, p0 + j, k + j + 1, k + j); p0 = k; }); };
  tube([[0, .40, -.30, .006], [0, .42, -.20, .045], [0, .45, -.06, .085], [0, .49, .06, .08], [0, .52, .14, .045], [0, .53, .17, .028]], 0, 0, 7); tube([[0, .52, .14, .034], [0, .62, .22, .022], [0, .72, .20, .018], [0, .81, .15, .017], [0, .88, .17, .020], [0, .90, .21, .028], [0, .895, .25, .020], [0, .89, .26, .011, 1], [0, .87, .38, .002, 1]], 2, 0, 6);
  for (const s of [-1, 1]) tube([[s * .035, .42, 0, .013, 2], [s * .035, .20, -.015, .008, 2], [s * .035, .0, .01, .008, 2]], 3, 2, 4);
  for (const s of [-1, 1]) { const n = 6, k = V.length / 8; for (let i = 0; i <= n; i++) { const t = i / n, x = s * (.04 + t * .52), w = .15 * Math.sqrt(1 - t * t * .92); v(x, .47, .10 + .05 * sin(t * PI) - t * .04, 1, 0, 1, 0, t); v(x, .47, .10 - w * 1.5 - t * .06, 1, 0, 1, 0, t); } for (let i = 0; i < n; i++) { const a = k + i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
  return { V: new Float32Array(V), I: new Uint16Array(I) };
}
// ================= 清單：每塊 0.6 公尺一筆，照 7.2 公尺的格子分組，組裡照亂數由小到大（抽疏時只取前段） =================
const ST = [];
function build() {
  const t0 = performance.now(), CZ = 7.2;
  for (const id of ['town', 'qzP', 'qzN', 'qzT']) {
    const cel = new Map(), W3 = [], s = F.sites[id], qz = id !== 'town', put = (x, y, z, k, t, sc, yaw) => { const n = Math.floor(x / CZ) * 4096 + Math.floor(z / CZ); let c = cel.get(n); if (!c) cel.set(n, c = []); c.push([x, y, z, h2(x * 41, z * 37), k, t, yaw || 0, sc == null ? 1 : sc]); };
    const seg = (a, b, k, t) => { W3.push(a[0], a[1], a[2], k, t, 0, b[0], b[1], b[2], k, t, 0); };
    if (s) {
      const dy = qz ? OY : 0;
      for (const B of s.B) { for (const c of B.C) { const k = id === 'town' ? 1 : c.k === 'open' ? 4 : 0, y = c.y - MUD; let bb = [1e9, -1e9, 1e9, -1e9]; for (const p of c.w) bb = [Math.min(bb[0], p[0]), Math.max(bb[1], p[0]), Math.min(bb[2], p[1]), Math.max(bb[3], p[1])];
        const open = k === 4 || id === 'town' && c.k === 'open'; if (!open || k === 4) for (let z = Math.ceil(bb[2] / .6) * .6; z < bb[3]; z += .6) for (let x = Math.ceil(bb[0] / .6) * .6; x < bb[1]; x += .6) { if (!F.inPoly(c.w, x, z)) continue; let ok = 1; for (const [a, b] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) { const g = F.ground(x + a, z + b); if (g == null || g > y + .15) { ok = 0; break; } } if (ok) put(x, y, z, k, c.tone, 1); }
        const kw = open && id === 'town' ? 4 : k; for (let i = 0; i < c.w.length; i++) { const p = c.w[i], q = c.w[(i + 1) % c.w.length]; W3.push(c.c[0], c.y - WAT, c.c[1], kw, c.tone, 0, p[0], c.y - WAT, p[1], kw, c.tone, 0, q[0], c.y - WAT, q[1], kw, c.tone, 0); } }
        for (const [ei, e] of B.E.entries()) { if (!e) continue; for (let i = 1; i < e.p.length; i++) { const a = e.p[i - 1], b = e.p[i], l = hyp(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; for (let q = 0; q < l; q += .40) for (const sd of [-1, 1]) { const r = h2(ei * 97 + i * 7 + q * 5, sd * 3 + q * 11), o = sd * (e.w / 2 - .06 - (e.path ? .24 * r : .16 * r)), px = a[0] + (b[0] - a[0]) * q / l + nx * o, pz = a[1] + (b[1] - a[1]) * q / l + nz * o; if (r > .86) continue; const g = F.ground(qz ? OX - px : px, qz ? OZ + pz : pz); if (g != null && g < e.top + dy - .12) continue; put(qz ? OX - px : px, e.top + dy - .03, qz ? OZ + pz : pz, 2, r, .55 + .6 * h2(q * 31, ei + i), r * 6); } } } }
    } else for (let k = 0; k <= T.K; k++) for (const c of T.cells[k]) {
      const hi = T.lv(k) + OY, kd = c.t === 'dry' ? 3 : c.t === 'open' ? 4 : 0, y = hi - (kd === 3 ? .10 : MUD), e1 = u => k < T.K ? T.S(k + 1, u) : T.S(k, u) + 8;
      for (let u = c.a + .7; u < c.b - .5; u += .6) { if (T.stairs.some(w => Math.abs(u - w) < T.sw + .42)) continue; for (let s0 = Math.ceil((T.S(k, u) + (k ? 1.48 : 1.6)) / .6) * .6; s0 < e1(u) - .70; s0 += kd === 3 ? .9 : .6) { const r = T.at(u, s0); if (r.a < .985 || (kd === 3 ? r.k !== 'dry' : r.k !== 'paddy') || r.y + OY > y + .06) continue; put(OX - u, y + (kd === 3 ? .02 : 0), OZ - s0, kd, c.tone, 1); } }
      if (kd !== 3) { const n = Math.max(2, Math.ceil((c.b - c.a) / 1.6)), p = (u, d) => [OX - u, hi - WAT, OZ - (d ? e1(u) - .16 : T.S(k, u) + (k ? .8 : .9))]; for (let i = 0; i < n; i++) { const u0 = lerp(c.a, c.b, i / n), u1 = lerp(c.a, c.b, (i + 1) / n); for (const q of [p(u0, 0), p(u1, 0), p(u1, 1), p(u0, 0), p(u1, 1), p(u0, 1)]) W3.push(q[0], q[1], q[2], kd, c.tone, 0); } }
    }
    if (!s) for (let k = 0; k <= T.K; k++) for (let u = T.u0 + .4; u < T.u1; u += .42) { if (T.stairs.some(w => Math.abs(u - w) < T.sw + .15)) continue; const st = F.look.stone(k, u); for (const d of k ? [.62, .92, st ? 9 : -.12, st ? 9 : .20] : [-1, 1]) { if (d > 8) continue; const r = h2(u * 53, k * 19 + d * 7), q = T.at(u, T.S(k, u) + d + r * .1); if (r > .82 || q.a < .1 && r > .4) continue; put(OX - u, q.y + OY - .04, OZ - T.S(k, u) - d - r * .1, 2, r, (d < .5 && k ? .8 : .6) + .5 * h2(k + u * 9, 4), r * 6); } }
    for (const q of F.sheets || []) if (q.id === id) { const l = hyp(q.c[0] - q.a[0], q.c[1] - q.a[1]), nx = -(q.c[1] - q.a[1]) / l * q.w, nz = (q.c[0] - q.a[0]) / l * q.w, V = [[q.a[0] - nx, q.a[1] - nz], [q.a[0] + nx, q.a[1] + nz], [q.c[0] + nx, q.c[1] + nz], [q.c[0] - nx, q.c[1] - nz]]; for (const i of [0, 1, 2, 0, 2, 3]) W3.push(V[i][0], q.y, V[i][1], 5, .5, 0); }
    const chunks = []; let n = 0; for (const L of cel.values()) n += L.length; const D = new Float32Array(n * 8); let o = 0; for (const L of cel.values()) { L.sort((a, b) => a[3] - b[3]); const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const q of L) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], q[i]); b[i + 3] = Math.max(b[i + 3], q[i]); } chunks.push({ o, n: L.length, b, x: (b[0] + b[3]) / 2, z: (b[2] + b[5]) / 2, H: L.map(q => q[3]) }); for (const q of L) { D.set(q, o * 8); o++; } }
    const bb = F.areas[id].bbox; ST.push({ id, qz, D, chunks, W: new Float32Array(W3), n, b: [bb[0], qz ? OY : 0, bb[2], bb[1], (qz ? OY + 22 : 4), bb[3]] }); C.stats.tiles += n;
  }
  C.stats.build = Math.round(performance.now() - t0); C.tiles = ST; C.redo = () => { last = ''; };      // 田鼠鬧秋要讓出洞口、讓靈米轉黃（99-hd-2-mole.js）
}
// ================= 畫 =================
let G = null; const SS = [1, 0, 0, 1], S2 = [0, 0, 0, 1], LD = [0, 0, 0, 0], u4 = (p, n, v) => { const l = p.u(n); if (l) gl.uniform4f(l, v[0], v[1], v[2], v[3]); }, u3 = (p, n, P) => { const l = p.u(n); if (l) gl.uniform3f(l, P.x, P.y, P.z); };
function season() {
  const s = XX.farm && XX.farm.season ? XX.farm.season() : { i: 1, day: 4 }, i = F.seasonTest == null ? s.i : F.seasonTest, t = ((s.day || 4) - 1) / 6;
  const q = [[lerp(.46, .62, t), 0, 0, lerp(.62, .76, t), 1, .95], [lerp(.55, .80, t), 0, lerp(0, .5, t), lerp(.74, .92, t), .25, .92], [.82, lerp(.35, 1, t), 1, .92, 0, .55], [.45, 0, 0, .46, 0, .38]][i]; SS[0] = q[0]; SS[1] = q[1]; SS[2] = q[2]; SS[3] = q[3]; S2[0] = XX.atmo && XX.atmo.lamp != null ? XX.atmo.lamp : 0; S2[1] = i === 3 ? 1 : 0; S2[2] = q[4]; S2[3] = q[5];
}
function init() {
  G = { ld: [], dyn: [], w: [] }; const mk = (m, cap, sI) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf(m.V)); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); } const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.I, gl.STATIC_DRAW); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, cap * 32, gl.DYNAMIC_DRAW); for (const i of [2, 3]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 2) * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); return { vao, vb, n: m.I.length, cnt: 0, A: new Float32Array(cap * 8) }; };
  G.ld = [mk(mesh(0), 3400), mk(mesh(1), 12600)]; G.bird = mk(birdMesh(), 24);
  for (const s of ST) { const vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, s.W, gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); } gl.bindVertexArray(null); s.vao = vao; s.wn = s.W.length / 6; s.W = null; }
  G.rice = RICE; G.water = WATER; G.bp = program(BV, BF, 'fieldBird'); F.gl = G;
}
let last = '';
function gather(L, e, q) {      // 看得見的格子抄進動態緩衝：鏡頭沒動就沿用
  const key = [e[0].toFixed(2), e[1].toFixed(2), e[2].toFixed(2), S.cam.yaw.toFixed(3), (S.cam.pitch || 0).toFixed(3), LD[0], LD[1], LD[2], q.cap[1], rndW()].join(); if (key === last) return; last = key; const A = []; let n0 = 0, n1 = 0;
  for (const s of L) for (const c of s.chunks) { const dx = Math.max(c.b[0] - e[0], 0, e[0] - c.b[3]), dz = Math.max(c.b[2] - e[2], 0, e[2] - c.b[5]), d = hyp(dx, dz); if (d > LD[2] || !XX.boxVisible(c.b[0] - .5, c.b[1] - .1, c.b[2] - .5, c.b[3] + .5, c.b[4] + 1.1, c.b[5] + .5)) continue; A.push([d, s, c, hyp(c.x - e[0], c.z - e[2]) + 5.2]); }
  A.sort((a, b) => a[0] - b[0]); const N = G.ld[0].A, Q = G.ld[1].A;
  for (const [d, s, c, dm] of A) { const dn = clamp(Math.pow(LD[1] / Math.max(d, .1), 1.25), .05, 1); let m = c.n; if (dn < 1) { let lo = 0, hi = c.n; while (lo < hi) { const k = lo + hi >> 1; c.H[k] < dn ? lo = k + 1 : hi = k; } m = lo; } if (!m) continue; const D = s.D.subarray(c.o * 8, (c.o + m) * 8); if (LD[0] > 0 && d < LD[0] + 2 && n0 + m <= q.cap[0]) { N.set(D, n0 * 8); n0 += m; } if (dm > LD[0] - 2 && n1 + m <= q.cap[1]) { Q.set(D, n1 * 8); n1 += m; } }
  G.ld[0].cnt = n0; G.ld[1].cnt = n1; for (const l of G.ld) if (l.cnt) { gl.bindBuffer(gl.ARRAY_BUFFER, l.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, l.A.subarray(0, l.cnt * 8)); } C.stats.near = n0; C.stats.far = n1;
}
// 蟲獸走過，稻子也分開：離鏡頭最近的六隻；飛得高的、鑽在土裡的不算
const PV = new Float32Array(24), PB = []; function pests(p, e) {
  const l = p.u('uPst[0]') || p.u('uPst'), c = p.u('uPn'); if (!c) return; PB.length = 0; const M = XX.pest && XX.pest.list; if (M && l) for (const q of M) { if (!q.alive || (q.airUp || 0) > .9 || q.burrow > .5) continue; const d = hyp(q.x - e[0], q.z - e[2]); if (d < 40) PB.push([d, q]); }
  if (PB.length > 6) { PB.sort((a, b) => a[0] - b[0]); PB.length = 6; } PB.forEach(([, q], i) => { PV[i * 4] = q.x; PV[i * 4 + 1] = q.y; PV[i * 4 + 2] = q.z; PV[i * 4 + 3] = .25 + q.r * 1.15; }); if (PB.length) gl.uniform4fv(l, PV); gl.uniform1f(c, PB.length);
}
const low = () => { const Q = XX.qingming; return Q && Q.inPlain ? Q.inPlain(S.cam.pos[0], S.cam.pos[2]) && S.cam.pos[1] < (Q.cloudY || -40) : S.cam.pos[1] < -40 && S.cam.pos[0] > 600; };
XX.onReady(() => { build(); }, 'fields:crop');
XX.draw.push(Object.assign(function fieldCrop(refl) {
  if (refl || !C.on || !ST.length || XX.interior && XX.interior.active) return; const e = S.cam.pos, qz = low(), L = []; for (const s of ST) { if (s.qz !== qz) continue; const b = s.b, d = hyp(Math.max(b[0] - e[0], 0, e[0] - b[3]), Math.max(b[2] - e[2], 0, e[2] - b[5])); if (d < 900 && XX.boxVisible(b[0], b[1], b[2], b[3], b[4], b[5])) { s.d = d; L.push(s); } }
  C.stats.draws = C.stats.tris = 0; if (!L.length) { last = ''; C.stats.near = C.stats.far = 0; return; } if (!G) init(); const t0 = performance.now(), qn = GQ.q('grass'), q = C.cfg[qn] || C.cfg.high, k = XL.k('grass'), P = S.player; season(); LD[0] = q.R0 * k; LD[1] = q.R1 * k; LD[2] = q.R2 * k;
  const near = L.filter(s => s.d < LD[2]); gl.disable(gl.CULL_FACE); if (near.length) { gather(near, e, q); const p = G.rice(); gl.useProgram(p); setCommon(p); u4(p, 'uSs', SS); u4(p, 'uS2', S2); u3(p, 'uPlayer', P); pests(p, e); for (let i = 0; i < 2; i++) { const l = G.ld[i]; if (!l.cnt) continue; LD[3] = i; u4(p, 'uLd', LD); gl.bindVertexArray(l.vao); gl.drawElementsInstanced(gl.TRIANGLES, l.n, gl.UNSIGNED_SHORT, 0, l.cnt); C.stats.draws++; C.stats.tris += l.n / 3 * l.cnt; } } else last = '';
  { const p = G.water(); gl.useProgram(p); setCommon(p); u4(p, 'uSs', SS); u4(p, 'uS2', S2); u4(p, 'uLd', LD); u3(p, 'uPlayer', P); for (const s of L) { gl.bindVertexArray(s.vao); gl.drawArrays(gl.TRIANGLES, 0, s.wn); C.stats.draws++; C.stats.tris += s.wn / 3; } }
  if (XX.fields.birds) { const n = XX.fields.birds(G.bird.A, e, qz); if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, G.bird.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, G.bird.A.subarray(0, n * 8)); gl.useProgram(G.bp); setCommon(G.bp); gl.bindVertexArray(G.bird.vao); gl.drawElementsInstanced(gl.TRIANGLES, G.bird.n, gl.UNSIGNED_SHORT, 0, n); C.stats.draws++; C.stats.tris += G.bird.n / 3 * n; } }
  gl.bindVertexArray(null); stats.draws += C.stats.draws; C.stats.ms = +(performance.now() - t0).toFixed(2);
}, { label: 'fields:crop' }));
// ---------------------------------------------------------------- 白鷺的日子：站、啄、走近了就飛起，繞一圈落在另一塊田
{ const B = []; let seeded = false; const seed = () => { seeded = true; for (const [id, n] of [['town', 6], ['qzP', 7], ['qzT', 6], ['qzN', 3]]) { const L = []; const s = F.sites[id]; if (s) for (const b of s.B) for (const c of b.C) L.push([c.c[0], c.y - MUD, c.c[1]]); else for (let k = 0; k <= T.K; k++) for (const c of T.cells[k]) if (c.t !== 'dry') { const u = (c.a + c.b) / 2 + 1.7; L.push([OX - u, T.lv(k) + OY, OZ - T.S(k, u) - .75]); } for (let i = 0; i < n; i++) { const j = Math.floor(h2(i * 7 + 3, id.length * 13 + i) * L.length); B.push({ L, j, qz: id !== 'town', x: L[j][0] + (h2(i, 3) - .5) * 4, y: L[j][1], z: L[j][2] + (h2(i, 9) - .5) * 1, w: h2(i, 1) * TAU, f: 0, p: 0, ph: h2(i, 6) * 9, st: 0, t: h2(i, 8) * 9, s: .92 + h2(i, 2) * .16 }); } } };
  F.birds = (A, e, qz) => { if (!seeded) seed(); const dt = clamp(XX.dt || .016, 0, .1), P = S.player, now = XX.time || 0, night = XX.atmo && XX.atmo.lamp > .7; let n = 0; if (night) return 0;
    for (const b of B) { if (b.qz !== qz) continue; const d = hyp(b.x - e[0], b.z - e[2]); if (d > 170) continue; b.t -= dt;
      if (b.st === 0) { b.f = Math.max(0, b.f - dt * 2.5); b.p += ((sin(now * .7 + b.ph) > .55 ? 1 : 0) - b.p) * Math.min(1, dt * 3); if (hyp(P.x - b.x, P.z - b.z) < 7 && Math.abs(P.y - b.y) < 5 || b.t < -40) { b.st = 1; b.t = 0; b.a = 0; b.x0 = b.x; b.y0 = b.y; b.z0 = b.z; for (let i = 0; i < 9; i++) { b.j = (b.j + 5 + i * 3) % b.L.length; const q = b.L[b.j]; if (hyp(q[0] - P.x, q[2] - P.z) > 16) break; } const q = b.L[b.j]; b.x1 = q[0]; b.y1 = q[1]; b.z1 = q[2]; b.len = Math.max(7, hyp(b.x1 - b.x0, b.z1 - b.z0) / 5.5 + 3); b.sw = (h2(b.j, 5) - .5) * 26; } }
      else { b.a += dt / b.len; const t = clamp(b.a, 0, 1), g = t * t * (3 - 2 * t), dx = b.x1 - b.x0, dz = b.z1 - b.z0, l = hyp(dx, dz) || 1, o = sin(t * PI) * b.sw, x = b.x0 + dx * g - dz / l * o, z = b.z0 + dz * g + dx / l * o; if (hyp(x - b.x, z - b.z) > .002) { let w = Math.atan2(x - b.x, z - b.z) - b.w; w = ((w + PI) % TAU + TAU) % TAU - PI; b.w += clamp(w, -dt * 4, dt * 4); } b.x = x; b.z = z; b.y = lerp(b.y0, b.y1, g) + sin(Math.pow(t, .8) * PI) * Math.min(9, 3 + l * .12); b.f = Math.min(1, b.f + dt * 4) * (t > .93 ? Math.max(.4, (1 - t) / .07) : 1); b.p = 0; b.fl = (b.fl || 0) + dt * (t < .25 ? 13 : 8.5); if (t >= 1) { b.st = 0; b.t = 6 + h2(b.j, now | 0) * 20; } }
      if (n < 24) { A.set([b.x, b.y, b.z, b.w, b.fl || 0, b.f, b.p, b.s], n * 8); n++; } } return n; }; }
})();
