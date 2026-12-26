// 99-qingming.js — 青州大地圖（下界）：以「清明上河圖」為藍本的凡間大地，位於雲海之下。
//   · 雲夢宗所在的仙山（原主大陸）高出雲海；雲霧層之下是一整片 1024 m × 1024 m 的青州平原，平常被雲海遮住看不見。
//     世界座標 x = OX − u（東西鏡像，使汴河自仙山腳下西流至青州城）、y = OY + 本地高、z = OZ + v；本地座標沿用原場景（汴河、虹橋、宋城、街市、湖、礦場、巨木林、山洞）。
//   · 地形：原場景的高度函式原樣移植（汴河平原、東郊田野、南北高山、四邊山牆），另加平台（PADS）給任務地點與坊市；
//     以 2 m 網格烘成高度表，並建成分塊（64 m）網格、遠處降一級細節。水面（汴河、護城河、湖）是一片 y = 0 的水平面。
//   · 建築、虹橋、城牆、寺塔、礦場、林木、人物、驢馬、船：原場景的 QM 建構碼原樣移植（同一亂數種子與佈局），
//     人物與船在路上、河上走動（實例化網格），碰撞盒沿用原場景。
//   · 移動範圍：XB（引擎）在下界時改成平原範圍；雲海救援在平原上方不觸發（可御劍或縱身躍下雲海來到凡間）。
//   · 地圖邊緣的山區為任務地圖預留地；中間為青州城（宋城＋虹橋街市）。
//   API: XX.qingming = { O, inPlain(x,z), inLower(), local(x,z), world(u,v), h(u,v), spot(id), spots, pads, addPad, stats }
(() => {
'use strict';
const XX = window.XX;
if (!XX || !XX.game) return;
const W = XX.world;
const OX = 1200, OY = -175, OZ = 300, LH = 512;          // world = (OX − u, OY + y, OZ + v): the scene is mirrored east–west so the 汴河 runs
                                                          // from the foot of the 雲夢 mountain (east on the map = −x) west to 青州城; plain spans local ±512
const PX0 = OX - LH, PX1 = OX + LH, PZ0 = OZ - LH, PZ1 = OZ + LH;
const CYW = (W && W.cloudSea && W.cloudSea.y != null) ? W.cloudSea.y : -12;
const inPlain = (x, z) => x > PX0 && x < PX1 && z > PZ0 && z < PZ1;
const T0 = performance.now();

// =====================================================================================================
// 1. 原場景地形函式（清明上河圖：汴河平原、虹橋、宋城護城河、湖、礦場、山洞）— 原樣移植
// =====================================================================================================
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function makePerlin(seed){const p=new Uint8Array(256);for(let i=0;i<256;i++)p[i]=i;let s=seed>>>0;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
  for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]}const P=new Uint8Array(512);for(let i=0;i<512;i++)P[i]=p[i&255];
  const GX=[1,-1,0,0,.7071,-.7071,.7071,-.7071],GY=[0,0,1,-1,.7071,.7071,-.7071,-.7071];
  return(x,y)=>{let X=Math.floor(x),Y=Math.floor(y);const xf=x-X,yf=y-Y;X&=255;Y&=255;const u=xf*xf*xf*(xf*(xf*6-15)+10),v=yf*yf*yf*(yf*(yf*6-15)+10);
    const a=P[P[X]+Y]&7,b=P[P[X]+Y+1]&7,c=P[P[X+1]+Y]&7,d=P[P[X+1]+Y+1]&7;
    const n00=GX[a]*xf+GY[a]*yf,n10=GX[c]*(xf-1)+GY[c]*yf,n01=GX[b]*xf+GY[b]*(yf-1),n11=GX[d]*(xf-1)+GY[d]*(yf-1);
    const x1=n00+u*(n10-n00),x2=n01+u*(n11-n01);return(x1+v*(x2-x1))*1.42}}
const perlin=makePerlin(7731);
function fbm(x,y,o){let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*perlin(x,y);t+=a;const nx=1.6*x+1.2*y,ny=-1.2*x+1.6*y;x=nx+5.3;y=ny-2.1;a*=.5}return s/t}
// Waterfall set piece. The lip sits behind the plunge pool; water level is y = 0.
const WF={x:-2600,z:0,top:11.8,lipX:-159.4,v0:3.1,width:5.2,fall:0,ix:0};
function initWF(){WF.z=riverZ(WF.x);WF.fall=Math.sqrt(2*(WF.top+.2)/9.81);WF.ix=WF.lipX+WF.v0*WF.fall;}
// W5 aquatic sites: still-water basins beside the river (flow is zero beyond 7.5 m from the axis).
function mkSite(kind,x,side,dr,along,across,D,seed){const dz=riverDZ(x),c=1/Math.sqrt(1+dz*dz);
  const n=[-dz*c*side,c*side],t=[c,dz*c];return{kind,x:x+n[0]*dr,z:riverZ(x)+n[1]*dr,n,t,along,across,D,seed,half:Math.max(along,across)*1.6}}
const SITES=[mkSite('A',300,1,30,14,8,.6,3.1),mkSite('B',372,-1,32,12,8,1.8,7.7)];
function siteCarve(h,x,z){for(const s of SITES){const dx=x-s.x,dz=z-s.z;if(Math.abs(dx)>s.half*1.2||Math.abs(dz)>s.half*1.2)continue;
    const u=(dx*s.t[0]+dz*s.t[1])/s.along,v=(dx*s.n[0]+dz*s.n[1])/s.across;
    const e=Math.hypot(u,v)+.18*fbm(x*.07+s.seed,z*.07-s.seed,2);if(e>1.6)continue;
    const tgt=s.kind==='A'?lerp(-s.D,.15,sstep(.3,1.1,e)):lerp(-s.D,.3,sstep(.2,1.08,e));
    h=Math.min(h,lerp(tgt,h,sstep(1,1.55,e)))}
  return h}
// G5.1 mesas: two-tier plateaus with near-vertical walls (2-2.4 m wide on a 2 m grid ~ 75-80 deg).
const MESAS=[];
function mesaE(m,x,z){const dx=x-m.x,dz=z-m.z,c=Math.cos(m.rot),s=Math.sin(m.rot),u=(c*dx+s*dz)/m.rx,v=(-s*dx+c*dz)/m.rz,a=Math.atan2(v,u);
  const n=.10*fbm(Math.cos(a)*2+m.seed,Math.sin(a)*2-m.seed,3)+.035*Math.sin(a*7+m.seed*3)+.02*Math.sin(a*17+m.seed);
  return Math.pow(Math.pow(Math.abs(u),2.6)+Math.pow(Math.abs(v),2.6),1/2.6)*(1-n)}
const mesaT2=(m,x,z)=>.62+.05*fbm(x*.05+m.seed,z*.05,2);
function mesaLift(x,z){let L=0;for(const m of MESAS){const dx=x-m.x,dz=z-m.z;if(Math.abs(dx)>m.rx*1.7||Math.abs(dz)>m.rx*1.7)continue;
  const e=mesaE(m,x,z);if(e>1.4)continue;const w1=2.3/m.rx,w2=2.0/m.rx,t2=mesaT2(m,x,z);
  let l=m.h[0]*(1-sstep(1-w1,1,e))+m.h[1]*(1-sstep(t2-w2,t2,e));
  l+=1.4*sstep(1.35,1.0,e)*sstep(.96,1.02,e);                 // talus apron at the foot
  l+=.6*fbm(x*.08,z*.08,2)*(1-sstep(.85,1,e));                  // uneven plateau top
  L=Math.max(L,l)}return L}
function mesaNear(x,z,k){return MESAS.some(m=>Math.hypot(x-m.x,z-m.z)<m.rx*(k||1.5))}
// ---- 地景 v2 常數：湖、礦場、巨木森林、灌木林、山洞 ----
const QLAKE={x:100,z:214,rx:64,rz:44},QQ={x:338,z:-238,rx:64,rz:48,S:6,F:null},QFOREST={x0:215,x1:494,z0:82,z1:372},QSHRUB={x0:-108,x1:26,z0:148,z1:338};
const QCAVES=[];let qCavesOK=false;
function lakeE(x,z){const L=QLAKE;return Math.hypot((x-L.x)/L.rx,(z-L.z)/L.rz)+.1*fbm(x*.04+3,z*.04-1,2)}
function quarryE(x,z){const Q=QQ;return Math.hypot((x-Q.x)/Q.rx,(z-Q.z)/Q.rz)+.07*fbm(x*.05,z*.05,2)}
function heightNat(x,z){
  // 清明上河圖地形：汴河平原（QG）、東郊田野、河北高山（加高）、南方高山（加高）、四邊山牆
  const rural=sstep(130,230,x);let h=QG+rural*1.4*fbm(x*.02,z*.02,3);
  const rg=(a,b)=>{const r=1-Math.abs(fbm(a,b,4));return r*r};
  const zr=riverZ(x),zs=Math.min(zr-25,-115);
  const nh=sstep(zs,zs-150,z);h+=nh*(16+88*(fbm(x*.006+5,z*.008,4)*.5+.5)+26*rg(x*.009+2,z*.009)+10*fbm(x*.03,z*.03,3));
  h+=sstep(-127,-137,z)*sstep(140,175,x)*(1-sstep(26,12,Math.abs(x-272)))*(7+3*fbm(x*.05,z*.05,2));   // 東北山腳斷崖（山洞所在）
  h+=sstep(235,370,z)*(16+70*(fbm(x*.006-7,z*.006,3)*.5+.5)+20*rg(x*.01-4,z*.01+3)+6*fbm(x*.03,z*.03,3));
  h+=sstep(450,505,Math.abs(x))*(26+30*(fbm(x*.01,z*.01,2)*.5+.5));
  const dzr=riverDZ(x),cr=1/Math.sqrt(1+dzr*dzr),d=Math.abs(z-zr)*cr,bw=lerp(3.5,8,rural);
  let land=lerp(QG+rural*.4*fbm(x*.02,z*.02,3),h,sstep(QRW+bw,QRW+bw+45,d));
  let r=land;if(d<QRW)r=lerp(-2.6,-.25,(d/QRW)**2);else if(d<QRW+bw)r=lerp(-.25,land,sstep(QRW,QRW+bw,d));
  h=Math.min(land,r);
  const md=qmMoatD(x,z);if(md<QMW)h=Math.min(h,-1.6+1.3*(md/QMW)**2);else if(md<QMW+1.6)h=Math.min(h,lerp(-.3,h,sstep(QMW,QMW+1.6,md)));
  return h}
function heightRaw(x,z){let h=heightNat(x,z);
  const qe=quarryE(x,z);if(qe<1.3){if(QQ.F===null)QQ.F=heightNat(QQ.x,QQ.z+QQ.rz*.95);const k=(h-QQ.F)/QQ.S;
    if(k>0){const fk=Math.floor(k);const q=Math.max(QQ.F,QQ.F+QQ.S*(fk+sstep(.8,1,k-fk))-QQ.S*1.4);h=lerp(q,h,sstep(.95,1.3,qe))}}
  const le=lakeE(x,z);if(le<1.4){if(le<1)h=Math.min(h,lerp(-3.4,-.3,le*le));else h=Math.min(h,lerp(-.3,h,sstep(1,1.4,le)))}
  return h}
function qCaveInit(){qCavesOK=true;
  const add=(x0,yaw,w,L,kind,z0)=>{const dx=Math.sin(yaw),dz=-Math.cos(yaw),hb=heightRaw(x0,z0);let mx=x0,mz=z0,ok=false;
    for(let t=0;t<220;t+=.5){mx=x0+dx*t;mz=z0+dz*t;if(heightRaw(mx,mz)-hb>=(kind?3.5:4.5)){ok=true;break}}if(!ok)return;
    const F=kind?hb:heightRaw(mx,mz)-1.2;const c={mx,mz,dx,dz,w,L,kind,F,ur:L};
    for(let u=0;u<=L;u+=.5){if(heightRaw(mx+dx*u,mz+dz*u)-F>=5.4){c.ur=u;break}}QCAVES.push(c)};
  for(const[x0,yaw,w,L]of[[170,.22,7,30],[214,-.12,6.5,26],[242,.08,7,34],[430,-.18,7,30],[472,.14,6.5,26]])add(x0,yaw,w,L,0,-112);
  add(QQ.x,0,6.2,36,1,QQ.z+QQ.rz*.62)}
function heightFn0(x,z){if(!qCavesOK)qCaveInit();let h=heightRaw(x,z);
  for(const c of QCAVES){const rx=x-c.mx,rz=z-c.mz,u=rx*c.dx+rz*c.dz;if(u<-16||u>c.L+10)continue;const v=Math.abs(rx*c.dz-rz*c.dx);if(v>c.w/2+16)continue;
    h=Math.min(h,c.F+Math.max(0,-u)*.32+Math.max(0,v-c.w/2)*3.4+Math.max(0,u-c.L)*3.4)}
  return siteCarve(h,x,z);
}
function riverZ(x){return -4+5*Math.sin(x*.03+.5)-40*sstep(260,480,x)-160*(1-sstep(-115,-25,x))}
initWF();
function riverDZ(x){const ds=(a,b)=>{const t=(x-a)/(b-a);return t>0&&t<1?6*t*(1-t)/(b-a):0};return .15*Math.cos(x*.03+.5)-40*ds(260,480)+160*ds(-115,-25)}
// ---- 清明上河圖世界常數（地面高 QG、河半寬 QRW、護城河）----
const QG=3.0,QRW=11,QMW=4.2,QMOAT={x0:-423,x1:-122,z0:-118,z1:163,r:10};
const QMB=[[-122,26,1],[-423,26,1],[-268,-118,0],[-200,163,0]];
function qmMoatD(x,z){const M=QMOAT,cx=(M.x0+M.x1)/2,cz=(M.z0+M.z1)/2,bx=(M.x1-M.x0)/2,bz=(M.z1-M.z0)/2,r=M.r;
  const qx=Math.abs(x-cx)-bx+r,qz=Math.abs(z-cz)-bz+r;return Math.abs(Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-r)}
function qmDeckZ(z){return -0.3+5.6*(1-(z/18)*(z/18))}
function qmDeck(x,z){if(Math.abs(x)<4.6&&Math.abs(z)<18)return QG+qmDeckZ(z);
  for(const b of QMB){if(b[2]?(Math.abs(x-b[0])<8&&Math.abs(z-b[1])<3.4):(Math.abs(z-b[1])<8&&Math.abs(x-b[0])<3.4))return QG-0.25}return -1e9}

// =====================================================================================================
// 2. 平台（任務地點、坊市）＋ 2 m 高度表
// =====================================================================================================
// pad: { id, x, z, r | rect:[x0,z0,x1,z1], fall, h }  (local); h defaults to the natural height at the centre (≥ 3.2)
const PADS = [];
function addPad(p) {
  if (p.h == null) { const cx = p.rect ? (p.rect[0] + p.rect[2]) / 2 : p.x, cz = p.rect ? (p.rect[1] + p.rect[3]) / 2 : p.z; p.h = Math.max(heightFn0(cx, cz), QG + .2); }
  p.fall = p.fall || 14; PADS.push(p); return p;
}
function padD(p, x, z) {
  if (p.rect) { const R = p.rect, cx = (R[0] + R[2]) / 2, cz = (R[1] + R[3]) / 2, bx = (R[2] - R[0]) / 2, bz = (R[3] - R[1]) / 2;
    const qx = Math.abs(x - cx) - bx, qz = Math.abs(z - cz) - bz; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0); }
  return Math.hypot(x - p.x, z - p.z) - p.r;
}
function heightFn(x, z) {
  let h = heightFn0(x, z);
  for (const p of PADS) { const d = padD(p, x, z); if (d >= p.fall) continue; h = d <= 0 ? p.h : lerp(p.h, h, sstep(0, p.fall, d)); }
  return h;
}
// spots: map nodes → places on the plain (local). pad: flatten a plateau there (edge-mountain reserves)
const SPOTS_Q = {
  qz_city:          { name: '青州城',     x: -262, z: 26,   yaw: -Math.PI / 2, r: 60, safe: true },
  qz_market:        { name: '青溪坊市',   x: 408,  z: 91,   yaw: Math.PI, r: 40, safe: true, pad: { rect: [383, 38, 434, 144], fall: 12, h: QG + .25 } },
  qz_forest:        { name: '巨木森林',   x: 300,  z: 170,  yaw: .5, r: 55 },
  qz_mine:          { name: '黑風礦場',   x: 338,  z: -170, yaw: 3.0, r: 50 },
  qz_lake:          { name: '鏡湖',       x: 130,  z: 150,  yaw: -.3, r: 50 },
  qz_grotto_bixia:  { name: '碧霞洞',     cave: 0, r: 34 },
  qz_bone_cave:     { name: '白骨洞',     cave: 4, r: 34 },
  qz_danxia:        { name: '丹霞谷',     x: 170,  z: -395, yaw: 0, r: 44, pad: { r: 26, fall: 18 } },
  qz_ziyun:         { name: '紫雲主脈',   x: -40,  z: -430, yaw: 0, r: 40, safe: true, pad: { r: 30, fall: 22 } },
  qz_grotto_sword:  { name: '劍廬洞府',   x: -330, z: -385, yaw: 0, r: 42, pad: { r: 24, fall: 18 } },
  qz_blood_altar:   { name: '血祭壇',     x: 430,  z: -440, yaw: .6, r: 42, pad: { r: 24, fall: 18 } },
  qz_beast_valley:  { name: '萬獸谷',     x: -400, z: 340,  yaw: Math.PI, r: 50, pad: { r: 30, fall: 20 } },
  qz_talisman_peak: { name: '符籙峰',     x: -170, z: 430,  yaw: Math.PI, r: 36, safe: true, pad: { r: 24, fall: 18 } },
  qz_qinglan:       { name: '青嵐宗',     x: 130,  z: 440,  yaw: Math.PI, r: 40, safe: true, pad: { r: 30, fall: 22 } },
  qz_east_sea:      { name: '汴河渡口',   x: -430, z: -132, yaw: -1.2, r: 46, pad: { r: 18, fall: 14 } },
  qz_arena_island:  { name: '試劍台',     x: -300, z: 212,  yaw: Math.PI, r: 34, safe: true, pad: { r: 24, fall: 16 } },
  qz_ziyun_foot:    { name: '紫雲外麓',   x: -187, z: -424, yaw: Math.PI, r: 56 }      // 沒有 pad：地形由 98-qz-ziyun-ground.js 在 QM.build() 之後才改，平原其餘部分的亂數次序不變
};
for (const id in SPOTS_Q) { const s = SPOTS_Q[id]; s.id = id; if (s.pad) { const p = Object.assign({ id }, s.pad); if (!p.rect) { p.x = s.x; p.z = s.z; } s.padRef = addPad(p); } }

// 坊市運河：平台中央挖低一條，讓坊市自己的河道（99-qz-market.js）露出來
{ const R = SPOTS_Q.qz_market.pad.rect, cx = (R[0] + R[2]) / 2; addPad({ id: 'qz_market_canal', rect: [cx - 4.8, R[1] + 3, cx + 4.8, R[3] - 3], fall: .8, h: QG - 1.2 }); }
const GN = 513, Hq = new Float32Array(GN * GN);
function buildGrid() { for (let j = 0; j < GN; j++) { const z = -LH + j * 2; for (let i = 0; i < GN; i++) Hq[j * GN + i] = heightFn(-LH + i * 2, z); } }
function hq(x, z) {
  const tx = clamp((x + LH) / 2, 0, GN - 1.001), tz = clamp((z + LH) / 2, 0, GN - 1.001), i = tx | 0, j = tz | 0, fx = tx - i, fz = tz - j, k = j * GN + i;
  return lerp(lerp(Hq[k], Hq[k + 1], fx), lerp(Hq[k + GN], Hq[k + GN + 1], fx), fz);
}
function qHAt(x, z) { const d = qmDeck(x, z); return d > -1e8 ? d : hq(x, z); }
const QTREES = [], QROCKS = [];
buildGrid();

// =====================================================================================================
// QM：原場景的建築／虹橋／城牆／街市／人物／船（原樣移植；hAt → qHAt、樹木收進 QTREES、座標加上下界位移）
// =====================================================================================================
const QM=(()=>{
// ================= 基礎工具 =================
let seed=20261222;
function rnd(){seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;}
const R=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[(rnd()*a.length)|0];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(e0,e1,x)=>{let t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t);};
function hash2(x,z){let h=Math.sin(x*127.1+z*311.7)*43758.5453;return h-Math.floor(h);}
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
const a=hash2(xi,zi),b=hash2(xi+1,zi),c=hash2(xi,zi+1),d=hash2(xi+1,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,z){return vnoise(x,z)*0.5+vnoise(x*2.1+3.3,z*2.1+1.7)*0.25+vnoise(x*4.3+7.1,z*4.3+5.9)*0.125+vnoise(x*8.7,z*8.7)*0.0625;}
const mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const vary=(c,k=0.08)=>{const f=1-k/2+rnd()*k;return[c[0]*f,c[1]*f,c[2]*f];};

function catmull(cp,n){const out=[];for(let i=0;i<cp.length-1;i++){const p0=cp[Math.max(i-1,0)],p1=cp[i],p2=cp[i+1],p3=cp[Math.min(i+2,cp.length-1)];
for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;const f=(a,b,c,d)=>0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);out.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])]);}}
out.push(cp[cp.length-1]);return out;}
function makePath(pts){const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,cum,len:cum[cum.length-1]};}
function samplePath(P,s){s=((s%P.len)+P.len)%P.len;let lo=0,hi=P.cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(P.cum[m]<=s)lo=m;else hi=m;}
const a=P.pts[lo],b=P.pts[hi],L=P.cum[hi]-P.cum[lo]||1,t=(s-P.cum[lo])/L;const tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,tx,tz];}
function distPath(P,x,z){let best=1e9,bs=0;const p=P.pts;for(let i=0;i<p.length-1;i++){const ax=p[i][0],az=p[i][1],dx=p[i+1][0]-ax,dz=p[i+1][1]-az;const l2=dx*dx+dz*dz;
let t=((x-ax)*dx+(z-az)*dz)/l2;t=t<0?0:t>1?1:t;const ex=ax+dx*t-x,ez=az+dz*t-z,d=ex*ex+ez*ez;if(d<best){best=d;bs=P.cum[i]+t*Math.sqrt(l2);}}return[Math.sqrt(best),bs];}

const RW=QRW,WY=-QG,BR_HL=18,BR_HW=4.6,MW=QMW,MOAT=QMOAT,MBR=QMB,moatD=qmMoatD;
const rv=[];for(let x=516;x>=-516;x-=3)rv.push([x,riverZ(x)]);
const RIVER=makePath(rv);
const riverD=(x,z)=>{const d=riverDZ(x);return Math.abs(z-riverZ(x))/Math.sqrt(1+d*d)};
function heightAt(x,z){return qHAt(x,z)-QG}
const WALL={e:-140,w:-385,n:-80,s:125};
// 道路
const roadZ=x=>x>70?26+8*Math.sin((x-70)/45):26;
const mainPts=[];for(let x=400;x>=-468;x-=5)mainPts.push([x,roadZ(x)]);
const ROAD_MAIN=makePath(mainPts);
const ROAD_BRIDGE=makePath([[0,27],[0,18],[0,-18],[0,-44],[3,-70],[10,-100]]);
const ROAD_BACK=makePath([[125,-46],[60,-44],[0,-44],[-20,-44]]);
const ROAD_X1=makePath([[-200,-72],[-200,26],[-200,125],[-200,190]]);
const ROAD_X2=makePath([[-268,-140],[-268,-80],[-268,26],[-268,118]]);
const ROAD_X3=makePath([[-330,-72],[-330,26],[-330,118]]);
const ROAD_ZN=makePath([[-150,-30],[-260,-30],[-378,-30]]);
const ROAD_Z70=makePath([[-150,72],[-260,72],[-378,72]]);
const ROAD_FARM=makePath([[300,30],[305,48],[318,62],[330,72]]);
const ROADS=[[ROAD_MAIN,3.4],[ROAD_BRIDGE,2.8],[ROAD_BACK,2.8],[ROAD_X1,2.8],[ROAD_X2,2.8],[ROAD_X3,2.6],[ROAD_ZN,2.6],[ROAD_Z70,2.6],[ROAD_FARM,1.6]];
const ROAD_MINE=makePath(catmull([[125,-46],[170,-70],[220,-96],[268,-126],[300,-160],[QQ.x-10,QQ.z+QQ.rz*1.0+8],[QQ.x,QQ.z+QQ.rz*0.9]],8));
const ROAD_FOREST=makePath(catmull([[250,roadZ(250)],[256,70],[282,128],[326,186],[378,246],[430,300]],8));
const ROAD_LAKE=makePath(catmull([[150,roadZ(150)],[142,90],[128,140],[112,160]],8));
const ROAD_SHRUB=makePath(catmull([[-28,26],[-34,80],[-40,140],[-32,200],[-6,262]],8));
ROADS.push([ROAD_MINE,2.4],[ROAD_FOREST,2.2],[ROAD_LAKE,2.0],[ROAD_SHRUB,2.0]);
function roadClear(P,x,z,r){for(const[Q,w]of ROADS){if(Q!==P&&distPath(Q,x,z)[0]<w+r+0.4)return false;}return true;}
function roadMask(x,z){let m=0;for(const[P,w]of ROADS){const d=distPath(P,x,z)[0];m=Math.max(m,1-smooth(w*0.7,w+0.8,d));}return m;}


// ---- 碰撞盒（世界座標）----
const QC={cells:new Map(),list:[],stamp:0};
function qcAdd(x,z,yaw,hx,hz,bot,top){const b={x,z,c:Math.cos(yaw),s:Math.sin(yaw),hx,hz,bot,top,st:0};QC.list.push(b);const r=Math.hypot(hx,hz);
  for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++)for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++){const k=i*4096+j;let a=QC.cells.get(k);if(!a)QC.cells.set(k,a=[]);a.push(b)}}
function qcNear(x,z,fn){QC.stamp++;const ci=Math.floor(x/16),cj=Math.floor(z/16);for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const a=QC.cells.get(i*4096+j);if(!a)continue;for(const b of a){if(b.st===QC.stamp)continue;b.st=QC.stamp;fn(b)}}}
function collide(){const P=S.player;if(P.onRaft)return;const pr=S.horse?.85:.32;
  qcNear(P.x,P.z,b=>{if(b.top<P.y+.25||b.bot>P.y+1.7)return;const dx0=P.x-b.x,dz0=P.z-b.z;let lx=dx0*b.c-dz0*b.s,lz=dx0*b.s+dz0*b.c;
    const cx=clamp(lx,-b.hx,b.hx),cz=clamp(lz,-b.hz,b.hz),dx=lx-cx,dz=lz-cz,d=Math.hypot(dx,dz);if(d>=pr)return;
    if(d>1e-4){lx=cx+dx/d*pr;lz=cz+dz/d*pr}else{const pen=[lx+b.hx,b.hx-lx,lz+b.hz,b.hz-lz],m=Math.min(...pen),k=pen.indexOf(m);if(k===0)lx=-b.hx-pr;else if(k===1)lx=b.hx+pr;else if(k===2)lz=-b.hz-pr;else lz=b.hz+pr}
    P.x=b.x+lx*b.c+lz*b.s;P.z=b.z-lx*b.s+lz*b.c;P.vx*=.6;P.vz*=.6})}
function topAt(x,z,curY){let h=-1e9;qcNear(x,z,b=>{const dx=x-b.x,dz=z-b.z,lx=dx*b.c-dz*b.s,lz=dx*b.s+dz*b.c;if(Math.abs(lx)<b.hx*.92&&Math.abs(lz)<b.hz*.92&&b.top<=curY+.45)h=Math.max(h,b.top)});return h}
// 佔用格
const OCC=new Set();
const occKey=(x,z)=>((Math.floor(x/2)+1000)*4000+(Math.floor(z/2)+1000));
function occMark(x,z,hw,hd,yaw){const c=Math.cos(yaw),s=Math.sin(yaw);for(let u=-hw;u<=hw;u+=1.5)for(let v=-hd;v<=hd;v+=1.5){OCC.add(occKey(x+u*c+v*s,z-u*s+v*c));}}
function occFreeRect(x,z,hw,hd,yaw){const c=Math.cos(yaw),s=Math.sin(yaw);for(let u=-hw;u<=hw+0.01;u+=1.5)for(let v=-hd;v<=hd+0.01;v+=1.5)if(OCC.has(occKey(x+u*c+v*s,z-u*s+v*c)))return false;return true;}
const wet=(x,z,m=3)=>riverD(x,z)<RW+m||moatD(x,z)<MW+m;
const occFree=(x,z,r=1.5)=>!OCC.has(occKey(x,z))&&!OCC.has(occKey(x+r,z))&&!OCC.has(occKey(x-r,z))&&!OCC.has(occKey(x,z+r))&&!OCC.has(occKey(x,z-r));

// ================= 幾何建構器 =================
class GB{
  constructor(){this.a=new Float32Array(1<<18);this.n=0;this.setT(0,0,0,0,1);}
  setT(x,y,z,yaw,s=1){this.tx=x;this.ty=y;this.tz=z;this.c=Math.cos(yaw);this.s=Math.sin(yaw);this.sc=s;}
  tf(p){const x=p[0]*this.sc,y=p[1]*this.sc,z=p[2]*this.sc;return[this.tx+x*this.c+z*this.s,this.ty+y,this.tz-x*this.s+z*this.c];}
  grow(k){if(this.n+k>this.a.length){const b=new Float32Array(Math.max(this.a.length*2,this.n+k));b.set(this.a);this.a=b;}}
  triW(A,B,C,col,sw=0){this.grow(30);const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;const a=this.a;
    for(const P of[A,B,C]){let i=this.n;a[i]=P[0];a[i+1]=P[1];a[i+2]=P[2];a[i+3]=nx;a[i+4]=ny;a[i+5]=nz;a[i+6]=col[0];a[i+7]=col[1];a[i+8]=col[2];a[i+9]=sw;this.n+=10;}}
  tri(a,b,c,col,sw){this.triW(this.tf(a),this.tf(b),this.tf(c),col,sw);}
  quad(a,b,c,d,col,sw){a=this.tf(a);b=this.tf(b);c=this.tf(c);d=this.tf(d);this.triW(a,b,c,col,sw);this.triW(a,c,d,col,sw);}
  tbox(cx,y0,cz,w0,d0,w1,d1,h,col,sw=0,noBottom=true){
    const b=[[cx-w0/2,y0,cz-d0/2],[cx+w0/2,y0,cz-d0/2],[cx+w0/2,y0,cz+d0/2],[cx-w0/2,y0,cz+d0/2]];
    const t=[[cx-w1/2,y0+h,cz-d1/2],[cx+w1/2,y0+h,cz-d1/2],[cx+w1/2,y0+h,cz+d1/2],[cx-w1/2,y0+h,cz+d1/2]];
    const top=[col[0]*1.04,col[1]*1.04,col[2]*1.04];
    this.quad(t[0],t[1],t[2],t[3],top,sw);if(!noBottom)this.quad(b[3],b[2],b[1],b[0],col,sw);
    for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(b[i],b[j],t[j],t[i],col,sw);}
  }
  box(cx,y0,cz,w,h,d,col,sw=0){this.tbox(cx,y0,cz,w,d,w,d,h,col,sw);}
  beam(A,B,r,col,sw=0,r2){r2=r2??r;const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2];const L=Math.hypot(dx,dy,dz)||1;const d=[dx/L,dy/L,dz/L];
    let up=Math.abs(d[1])>0.9?[1,0,0]:[0,1,0];let u=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]];let ul=Math.hypot(...u);u=u.map(v=>v/ul);
    const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
    const ring=(P,rr)=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>[P[0]+(u[0]*a+v[0]*b)*rr,P[1]+(u[1]*a+v[1]*b)*rr,P[2]+(u[2]*a+v[2]*b)*rr]);
    const ra=ring(A,r),rb=ring(B,r2);for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(ra[i],ra[j],rb[j],rb[i],col,sw);}this.quad(rb[0],rb[1],rb[2],rb[3],col,sw);}
  cyl(cx,y0,cz,r0,r1,h,seg,col,sw=0,cap=true){for(let i=0;i<seg;i++){const a0=i/seg*6.2832,a1=(i+1)/seg*6.2832;
    const p=(a,r,y)=>[cx+Math.cos(a)*r,y,cz+Math.sin(a)*r];this.quad(p(a0,r0,y0),p(a1,r0,y0),p(a1,r1,y0+h),p(a0,r1,y0+h),col,sw);
    if(cap&&r1>0.01)this.tri([cx,y0+h,cz],p(a1,r1,y0+h),p(a0,r1,y0+h),col,sw);}}
  cone(cx,y0,cz,r,h,seg,col,sw=0,droop=0){for(let i=0;i<seg;i++){const a0=i/seg*6.2832,a1=(i+1)/seg*6.2832;
    this.tri([cx,y0+h,cz],[cx+Math.cos(a0)*r,y0-droop,cz+Math.sin(a0)*r],[cx+Math.cos(a1)*r,y0-droop,cz+Math.sin(a1)*r],col,sw);}}
  blob(cx,cy,cz,rx,ry,rz,col,sw=0,jit=0.25){const t=(1+Math.sqrt(5))/2;
    const V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(v=>{const l=Math.hypot(...v);const k=1+(rnd()-0.5)*jit*2;return[cx+v[0]/l*rx*k,cy+v[1]/l*ry*k,cz+v[2]/l*rz*k];});
    const F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
    const n0=this.n;for(const f of F){const c=vary(col,0.12);this.tri(V[f[0]],V[f[1]],V[f[2]],c,sw);}if(ISO&&!CUR)mk(this,'iso',{V,F,c:[cx,cy,cz]},n0)}
  out(){return this.a.subarray(0,this.n);}
}

// ---- [qzbuild] 建築參數記錄：REC 給 99-qz-build.js 重做實物模型；REP 為被取代的頂點區段（模組就緒時不畫、不收碰撞，改用新模型的）----
const REC=[],REP=[];let CUR=null,HIDE=false;
const mk=(g,k,p,n0)=>{REC.push(Object.assign({k,T:[g.tx,g.ty,g.tz,Math.atan2(g.s,g.c)]},p));if(n0!=null)REP.push(n0,g.n)};
let ISO=false;const rk=(k,f)=>(g,...a)=>{const n=g.n,r={k,a,T:[g.tx,g.ty,g.tz,Math.atan2(g.s,g.c)]};CUR=r;REC.push(r);f(g,...a);CUR=null;REP.push(n,g.n)};
// ================= 顏色 =================
const C={roof:[0.36,0.38,0.40],roofEnd:[0.36,0.35,0.34],thatch:[0.66,0.56,0.38],wall:[0.80,0.73,0.60],wall2:[0.72,0.62,0.48],wood:[0.50,0.36,0.24],
post:[0.42,0.24,0.17],red:[0.62,0.22,0.16],stone:[0.62,0.60,0.55],dark:[0.17,0.14,0.12],mat:[0.76,0.67,0.48],cloth:[0.88,0.85,0.76],
trunk:[0.36,0.28,0.21],willow:[0.62,0.70,0.40],leaf:[0.42,0.52,0.34],leaf2:[0.50,0.58,0.36],pine:[0.26,0.38,0.34],earthWall:[0.70,0.60,0.45],
sign:[0.88,0.84,0.72],blue:[0.30,0.40,0.52],green:[0.30,0.48,0.40]};

// ================= 建築 =================
function hipRoof(g,cy,hw,hd,ov,rh,col,o={}){
  const gable=o.gable,up=o.up??0.45,cz=o.cz||0;
  const ew=hw+ov,ed=hd+ov,rw=gable?ew:Math.max(hw-hd*0.6,hw*0.25),rd=0.06;
  const K=4,rings=[];
  for(let k=0;k<=K;k++){const t=k/K;const f=Math.pow(t,1.55);const w=lerp(ew,rw,gable?0:t),d=lerp(ed,rd,t);
    const y=cy-0.15+rh*f;const u=k===0?up:k===1?up*0.3:0;
    rings.push([[-w,y+(gable?0:u),cz-d],[w,y+(gable?0:u),cz-d],[w,y+(gable?0:u),cz+d],[-w,y+(gable?0:u),cz+d]].map((p,i)=>{if(gable){return[p[0],y+u*0.6*(1-0),p[2]];}return p;}));}
  const cc=vary(col,0.06);
  for(let k=0;k<K;k++){const A=rings[k],B=rings[k+1];for(let i=0;i<4;i++){const j=(i+1)%4;const sideEnd=(i===1||i===3);
    g.quad(A[i],A[j],B[j],B[i],gable&&sideEnd?C.roofEnd:cc);}}
  const T=rings[K];g.quad(T[0],T[1],T[2],T[3],cc);
  // 屋簷底
  const E=rings[0];g.quad([E[3][0],cy-0.2,E[3][2]],[E[2][0],cy-0.2,E[2][2]],[E[1][0],cy-0.2,E[1][2]],[E[0][0],cy-0.2,E[0][2]],[0.30,0.24,0.19]);
  // 屋脊
  const ry=cy-0.15+rh;g.box(0,ry-0.05,cz,rw*2+0.5,0.32,0.34,[0.22,0.22,0.23]);
  if(!gable&&o.ridgeEnds!==false){g.box(-rw-0.25,ry,cz,0.3,0.7,0.3,[0.22,0.22,0.23]);g.box(rw+0.25,ry,cz,0.3,0.7,0.3,[0.22,0.22,0.23]);}
}
function eaveSkirt(g,y,hw,hd,col){const o=1.0,a=[[-hw-o,y,-hd-o],[hw+o,y,-hd-o],[hw+o,y,hd+o],[-hw-o,y,hd+o]],b=[[-hw,y+0.9,-hd],[hw,y+0.9,-hd],[hw,y+0.9,hd],[-hw,y+0.9,hd]];
  a[0][1]+=0.3;a[1][1]+=0.3;a[2][1]+=0.3;a[3][1]+=0.3;for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(a[i],a[j],b[j],b[i],col);}}
function parasol(g,x,y,z,r,h,col){g.setT(x,y,z,0);g.box(0,0,0,0.08,h,0.08,C.wood);g.cone(0,h-0.4,0,r,0.6,10,col||C.cloth,0,0.15);}
function house(g,x,z,yaw,w,d,o={}){
  const y0=o.y0??heightAt(x,z);g.setT(x,y0,z,yaw);occMark(x,z,w/2+0.5,d/2+0.5,yaw);
  const h=o.h??R(2.8,3.6),thatch=o.thatch,wallC=vary(o.wall||pick([C.wall,C.wall,C.wall2,[0.78,0.70,0.58]]),0.06);
  if(CUR&&CUR.k==='house')Object.assign(CUR,{x,z,yaw,w,d,o,y0,h,wc:wallC});
  g.box(0,-0.3,0,w+0.5,0.65,d+0.5,vary(C.stone));
  const b=0.35;
  g.box(0,b,-0.6,w,h,d-1.2,wallC);
  const n=Math.max(2,Math.round(w/2.6));
  for(let i=0;i<=n;i++)g.box(-w/2+0.15+i*(w-0.3)/n,b,d/2-0.3,0.26,h,0.26,C.post);
  g.box(0,b+h-0.45,d/2-0.3,w,0.4,0.3,C.post);
  if(o.shop!==false){g.box(0,b,d/2-1.18,w*0.72,h*0.72,0.06,[0.22,0.17,0.13]);
    // 櫃台
    if(rnd()<0.6)g.box(-w*0.18,b,d/2-0.6,w*0.35,0.9,0.55,C.wood);}
  else{g.box(-w*0.2,b,d/2-1.18,1.2,h*0.7,0.06,[0.24,0.18,0.14]);g.box(w*0.22,b+1.2,d/2-1.18,1.4,0.9,0.06,[0.55,0.43,0.30]);}
  let top=b+h;
  if(o.story2){eaveSkirt(g,top-0.2,w/2,d/2-0.6,C.roof);g.setT(x,y0,z,yaw);
    const h2=o.h2??2.6;g.box(0,top+0.7,-0.6,w-0.8,h2,d-2,wallC);
    for(let i=0;i<=n;i++){g.box(-w/2+0.5+i*(w-1)/n,top+0.7,d/2-1.1,0.2,h2,0.2,C.post);}
    g.box(0,top+0.7,d/2-0.7,w-0.6,0.7,0.12,C.red); // 欄杆
    top=top+0.7+h2;}
  hipRoof(g,top,w/2,d/2,o.ov??0.9,o.rh??Math.min(w,d)*0.32+0.4,thatch?C.thatch:C.roof,{gable:o.gable??thatch,up:thatch?0.05:0.5});
  qcAdd(x,z,yaw,w/2+0.25,d/2+0.25,QG+y0-0.4,QG+y0+top+(o.rh??Math.min(w,d)*0.32+0.4));
  if(o.awning){const aw=w*0.46,ay=Math.min(b+h-0.3,2.9);g.setT(x,y0,z,yaw);
    g.quad([-aw,ay,d/2],[aw,ay,d/2],[aw,ay-0.65,d/2+2.4],[-aw,ay-0.65,d/2+2.4],vary(C.mat));
    g.box(-aw+0.1,0,d/2+2.3,0.1,ay-0.6,0.1,C.wood);g.box(aw-0.1,0,d/2+2.3,0.1,ay-0.6,0.1,C.wood);}
  if(o.sign){g.setT(x,y0,z,yaw);g.box(w/2-0.35,0.8,d/2+0.05,0.55,2.0,0.12,C.sign);}
  if(o.flag){g.setT(x,y0,z,yaw);const fx=-w/2-0.2;g.box(fx,0,d/2+0.6,0.14,top+2.5,0.14,C.wood);
    const fc=pick([[0.85,0.82,0.72],[0.36,0.46,0.58],[0.70,0.30,0.22]]);
    g.quad([fx,top+2.3,d/2+0.6],[fx-0.02,top+2.3,d/2+0.6+1.4],[fx-0.02,top-0.9,d/2+0.6+1.4],[fx,top-0.9,d/2+0.6],fc,0.6);}
  if(o.umb){parasol(g,x+Math.sin(yaw)*(d/2+3.2)+Math.cos(yaw)*R(-w/3,w/3),y0,z+Math.cos(yaw)*(d/2+3.2),R(1.4,2.0),2.9,pick([C.cloth,[0.82,0.78,0.66]]));}
  g.setT(0,0,0,0);
}
// 沿線排屋
function streetRow(g,P,s0,s1,side,setback,o={}){
  let s=s0;while(s<s1){const w=R(o.wmin||5,o.wmax||8.5),d=R(o.dmin||6,o.dmax||8.5);const sm=s+w/2;const[px,pz,tx,tz]=samplePath(P,sm);
    const nx=tz,nz=-tx; // 右法線
    const cx=px+nx*side*(setback+d/2),cz=pz+nz*side*(setback+d/2);const fx=-nx*side,fz=-nz*side,yaw=Math.atan2(fx,fz);
    const ok=riverD(cx,cz)>RW+2+d/2&&moatD(cx,cz)>MW+3+d/2&&roadClear(P,cx,cz,Math.max(w,d)/2)&&occFreeRect(cx,cz,w/2,d/2,yaw)&&!(Math.abs(cx)<BR_HW+3+w/2&&Math.abs(cz)<BR_HL+4)&&(!o.avoid||!o.avoid(cx,cz))&&occFree(cx,cz,1);
    if(ok&&rnd()>(o.skip||0.08)){const two=rnd()<(o.p2||0.25);
      house(g,cx,cz,yaw,w,d,{story2:two,awning:rnd()<(o.pa??0.55),sign:rnd()<0.5,flag:rnd()<(o.pf??0.12),umb:rnd()<(o.pu??0.2),thatch:o.thatch,gable:o.thatch?true:rnd()<0.35,shop:o.shop});
      if(o.back&&rnd()<0.8){const bd=R(6,9);const bx=cx+nx*side*(d/2+bd/2+R(1.5,4)),bz=cz+nz*side*(d/2+bd/2+R(1.5,4));
        if(riverD(bx,bz)>RW+2+bd/2&&moatD(bx,bz)>MW+3+bd/2&&roadClear(P,bx,bz,5)&&occFreeRect(bx,bz,4,bd/2,yaw)&&(!o.avoid||!o.avoid(bx,bz)))house(g,bx,bz,yaw+(rnd()<0.3?Math.PI/2:0),R(6,9),bd,{shop:false,gable:rnd()<0.5,h:R(2.6,3.4)});}}
    s+=w+R(0.3,o.gap||2.2);}
}


// ================= 樹：改用 SKYLANDS 風格樹（0 闊葉大樹・1 細枝樹・2 針葉）=================
let nTrees=0;
// 石頭：改用引擎的岩石（與仙山同款：有碰撞、可站、可擊碎、可探礦）。原本畫進場景的圓塊照樣跑一次亂數再退回，佈局不變
function qRock(g,x,y,z,r,sy,blob){const n=g.n;blob();g.n=n;let h=2166136261;for(const v of[x,z,r]){h^=Math.round(v*64);h=Math.imul(h,16777619)}h=(h>>>0)/4294967296;QROCKS.push({x,z,y:y+QG-r*.12,r:r*.92,sy,seed:h,rot:h*40%6.283})}
function qTree(x,z,type,s){if(Math.abs(x)>500||Math.abs(z)>500)return;const y=qHAt(x,z);if(y<1.2)return;QTREES.push({x,z,y:y-.15,s,seed:rnd(),rot:rnd()*6.283,type});nTrees++;occMark(x,z,2.5,2.5,0);}
function willow(g,x,z,s=1){qTree(x,z,1,0.85*s)}
function bareTree(g,x,z,s=1){qTree(x,z,1,0.7*s)}
function leafTree(g,x,z,s=1){qTree(x,z,0,0.72*s)}
function pineTree(g,x,z,s=1){qTree(x,z,2,0.55*s)}
// ================= 虹橋 =================
function buildBridge(g){g.setT(0,0,0,0);
  const N=26;const W=BR_HW;
  for(let i=0;i<N;i++){const z0=-BR_HL+2*BR_HL*i/N,z1=-BR_HL+2*BR_HL*(i+1)/N,y0=qmDeckZ(z0),y1=qmDeckZ(z1);const c=vary([0.62,0.50,0.36],0.1);
    g.quad([-W,y0,z0],[W,y0,z0],[W,y1,z1],[-W,y1,z1],c);
    g.quad([-W,y0-0.55,z0],[-W,y0,z0],[-W,y1,z1],[-W,y1-0.55,z1],[0.44,0.32,0.22]);
    g.quad([W,y0-0.55,z0],[W,y0,z0],[W,y1,z1],[W,y1-0.55,z1],[0.44,0.32,0.22]);
    g.quad([-W,y0-0.55,z0],[W,y0-0.55,z0],[W,y1-0.55,z1],[-W,y1-0.55,z1],[0.38,0.28,0.2]);
    // 欄杆
    for(const sx of[-1,1]){const x=sx*(W-0.12);g.box(x,y0,z0,0.2,1.15,0.2,C.post);
      g.beam([x,y0+1.05,z0],[x,y1+1.05,z1],0.07,C.post);g.beam([x,y0+0.55,z0],[x,y1+0.55,z1],0.05,C.post);}}
  for(const sx of[-1,1])g.box(sx*(W-0.12),qmDeckZ(BR_HL),BR_HL,0.24,1.3,0.24,C.post);
  // 拱骨（編木拱）
  const arcY=z=>WY-0.4+(5.0-WY+0.4)*(1-(z/15.8)*(z/15.8));
  const sysA=[-15.8,-10.2,-3.6,3.6,10.2,15.8],sysB=[-13.4,-7.0,0,7.0,13.4];
  for(let xi=-4;xi<=4;xi++){const x=xi*0.98;const sys=(xi&1)?sysB:sysA;const off=(xi&1)?-0.35:0;
    for(let k=0;k<sys.length-1;k++){const za=sys[k],zb=sys[k+1];g.beam([x,arcY(za)+off,za],[x,arcY(zb)+off,zb],0.2,[0.38,0.28,0.2]);}}
  for(const z of[-13.4,-10.2,-7,-3.6,0,3.6,7,10.2,13.4]){g.beam([-4.8,arcY(z)-0.05,z],[4.8,arcY(z)-0.05,z],0.22,[0.34,0.25,0.18]);}
  // 橋台
  for(const sz of[-1,1]){g.tbox(0,WY-1.5,sz*17.5,14,7,12.5,5.5,-WY+1.15,C.stone);}
  for(const sx of[-1,1])qcAdd(sx*4.55,0,0,0.12,18,QG-0.6,QG+7);
  // 橋上攤販
  const stalls=[[-3.3,-12],[3.3,-9],[-3.3,-6],[3.3,6.5],[-3.3,10],[3.3,12.5],[-3.3,14.5]];
  for(const[x,z]of stalls){const y=qmDeckZ(z);parasol(g,x,y,z,1.3,2.5,pick([C.cloth,[0.83,0.79,0.68]]));g.setT(x,y,z,0);g.box(0,0,0,0.9,0.8,1.6,C.wood);g.box(0,0.8,0,0.8,0.25,1.4,pick([[0.7,0.6,0.4],[0.62,0.66,0.5],[0.8,0.7,0.55]]));}
  g.setT(0,0,0,0);occMark(0,0,BR_HW+1,BR_HL+2,0);
}
// ================= 宋城：城門、甕城、城牆、馬面、角樓、護城河 =================
function gateTower(g,gx,gz,yaw,barb){g.setT(gx,0,gz,yaw);occMark(gx,gz,18,9,yaw);
  {const c=Math.cos(yaw),s=Math.sin(yaw),W=(lx,lz)=>[gx+lx*c+lz*s,gz-lx*s+lz*c];for(const q of[-1,1]){const p=W(q*10.2,0);qcAdd(p[0],p[1],yaw,7,7.5,QG-1,QG+8.6);}
   qcAdd(gx,gz,yaw,3.6,7.3,QG+4.4,QG+8.6);qcAdd(gx,gz,yaw,10.6,4.9,QG+8,QG+17);
   if(barb){for(const q of[-1,1]){let p=W(q*15,15.5);qcAdd(p[0],p[1],yaw,3.5,9.5,QG-1,QG+7.6);p=W(q*11,25);qcAdd(p[0],p[1],yaw,7.4,3.5,QG-1,QG+7.6);}const p=W(0,25);qcAdd(p[0],p[1],yaw,3.7,3.5,QG+4.2,QG+9.5);}}
  const E=C.earthWall,H=8;
  g.tbox(-10.2,0,0,14,15,12,12.5,H,vary(E,0.03));g.tbox(10.2,0,0,14,15,12,12.5,H,vary(E,0.03));
  g.tbox(0,4.6,0,7,14.5,6.6,12.5,H-4.6,E);
  for(let k=0;k<3;k++){const w=6.4-k*1.4;g.box(0,4.2+k*0.2,0,w,0.4,14.4,[0.62,0.52,0.4]);}
  g.box(0,0,0,6.6,0.05,14.8,[0.58,0.5,0.38]);
  for(let i=-10;i<=10;i++){g.box(i*1.6,H,-6.3,0.9,0.9,0.5,E);g.box(i*1.6,H,6.3,0.9,0.9,0.5,E);}
  const ty=H;g.box(0,ty,0,24,0.5,11,C.stone);
  const hw=10,hd=4.2;for(let i=0;i<=6;i++)for(const sz of[-1,1])g.box(-hw+i*hw/3,ty+0.5,sz*hd,0.45,4.6,0.45,C.red);
  g.box(0,ty+0.5,0,hw*2-1,4.4,hd*2-1,[0.66,0.36,0.26]);
  for(let i=0;i<6;i++)for(const sz of[-1,1])g.box(-hw+1.7+i*(hw*2-3.4)/5,ty+1.4,sz*(hd-0.45),2.0,2.4,0.08,[0.45,0.2,0.14]);
  for(const sz of[-1,1])g.box(0,ty+0.5,sz*(hd+1.1),hw*2+2,0.9,0.12,C.red);
  eaveSkirt(g,ty+4.6,hw,hd,C.roof);g.setT(gx,0,gz,yaw);
  g.box(0,ty+5.4,0,hw*2-2,2.4,hd*2-1.4,[0.6,0.32,0.22]);
  hipRoof(g,ty+7.8,hw-0.6,hd-0.4,1.6,4.0,C.roof,{up:0.9});
  if(barb){const c=Math.cos(yaw),sn=Math.sin(yaw),bh=7;g.setT(gx,0,gz,yaw);const B=vary(E,0.04);
    for(const s of[-1,1]){g.tbox(s*15,0,15.5,7,19,5.5,19,bh,B);g.tbox(s*11,0,25,14.8,7,14.8,5.5,bh,B);
      for(let t=7;t<=27;t+=1.8)g.box(s*17.4,bh,t,0.5,1.0,1.0,B);}
    g.tbox(0,4.3,25,7.4,7,7.4,5.5,bh-4.3,B);g.box(0,0,25,6.8,0.05,7.2,[0.58,0.5,0.38]);
    for(let t=-18;t<=18;t+=1.8)g.box(t,bh,27.5,1.0,1.0,0.5,B);
    g.box(0,bh,25,8,2.2,3.6,[0.62,0.34,0.24]);
    g.setT(gx+sn*25,0,gz+c*25,yaw);hipRoof(g,bh+2.2,4,1.8,0.9,1.8,C.roof,{up:0.5});
    occMark(gx+sn*16,gz+c*16,19,11,yaw);}
  g.setT(0,0,0,0);
}
function wallSeg(g,ax,az,bx,bz,ox,oz){const L=Math.hypot(bx-ax,bz-az);if(L<2)return;const cx=(ax+bx)/2,cz=(az+bz)/2,yaw=Math.atan2(ox,oz);
  const c=Math.cos(yaw),sn=Math.sin(yaw);g.setT(cx,0,cz,yaw);occMark(cx,cz,L/2,9,yaw);const E=vary(C.earthWall,0.04),Hh=8;
  g.tbox(0,0,0,L,14,L,10.5,Hh,E);qcAdd(cx,cz,yaw,L/2,6.6,QG-1,QG+8.6);
  g.box(0,Hh,-5.0,L,0.7,0.45,E);
  for(let t=-L/2+0.6;t<L/2-0.5;t+=1.8)g.box(t,Hh,5.0,1.0,1.0,0.5,E);
  for(let k=1;k<4;k++){const y=k*2;const w=lerp(14,10.5,y/Hh);g.box(0,y,w/2-0.02,L,0.12,0.06,[0.6,0.5,0.38]);}
  const n=Math.max(0,Math.floor((L-14)/34));
  for(let i=0;i<n;i++){const m=-L/2+L*(i+1)/(n+1);
    g.tbox(m,0,8.8,9,7,8,5.5,Hh,E);
    for(let t=-3.6;t<=3.61;t+=1.8)g.box(m+t,Hh,11.3,1.0,1.0,0.5,E);
    g.box(m-3.8,Hh,8.6,0.5,1.0,4.6,E);g.box(m+3.8,Hh,8.6,0.5,1.0,4.6,E);
    occMark(cx+m*c+8.8*sn,cz-m*sn+8.8*c,5,4,yaw);qcAdd(cx+m*c+8.8*sn,cz-m*sn+8.8*c,yaw,4.4,3.4,QG-1,QG+8.6);
    if(i%2===0){g.box(m,Hh,8.6,5,2.2,3.4,[0.55,0.40,0.28]);g.box(m,Hh+0.9,10.32,3.8,0.6,0.05,C.dark);
      g.setT(cx+m*c+8.6*sn,0,cz-m*sn+8.6*c,yaw);hipRoof(g,Hh+2.2,2.5,1.7,0.7,1.3,C.roof,{gable:true});g.setT(cx,0,cz,yaw);}}
  if(L>60){g.setT(cx,0,cz,yaw);for(let k=0;k<8;k++){g.box(-L/4+k*1.2,0,-7.6,1.25,Hh*(k+1)/8,2.2,E);}occMark(cx+(-L/4+4)*c-8*sn,cz-(-L/4+4)*(-sn)*0-8*c,6,2,yaw);}
  g.setT(0,0,0,0);
}
function cornerTower(g,x,z){g.setT(x,0,z,0);occMark(x,z,10,10,0);qcAdd(x,z,0,9,9,QG-1,QG+16);const E=vary(C.earthWall,0.03);g.tbox(0,0,0,18,18,15,15,8,E);
  for(let i=-4;i<=4;i++)for(const s of[-1,1]){g.box(i*1.7,8,s*7.3,0.9,0.9,0.5,E);g.box(s*7.3,8,i*1.7,0.5,0.9,0.9,E);}
  g.box(0,8,0,8,3.0,8,[0.64,0.34,0.24]);for(const a of[-1,1])for(const b of[-1,1])g.box(a*4,8,b*4,0.4,3.0,0.4,C.red);
  eaveSkirt(g,10.8,4,4,C.roof);g.setT(x,0,z,0);g.box(0,11.6,0,6,2,6,[0.6,0.32,0.22]);hipRoof(g,13.6,3,3,1.3,2.6,C.roof,{up:0.8});g.setT(0,0,0,0);}
function moatBridge(g,x,z,ax){g.setT(x,0,z,ax?Math.PI/2:0);g.box(0,-1.05,0,7,0.8,16,C.stone);
  for(const s of[-1,1]){for(let t=-7.5;t<=7.6;t+=1.5)g.box(s*3.3,-0.25,t,0.25,0.9,0.25,C.stone);g.box(s*3.3,0.45,0,0.2,0.18,16,C.stone);}
  for(const s of[-1,1])g.box(0,WY-1.5,s*6,7.4,-WY+0.45,3,[0.55,0.53,0.48]);g.setT(0,0,0,0);occMark(x,z,ax?8:4,ax?4:8,0);}
function buildCityWall(g){const{e,w,n,s}=WALL,G=17.4;
  gateTower(g,e,26,Math.PI/2,false);gateTower(g,w,26,-Math.PI/2,true);gateTower(g,-268,n,Math.PI,true);gateTower(g,-200,s,0,true);
  for(const[x,z]of[[e,n],[w,n],[e,s],[w,s]])cornerTower(g,x,z);
  wallSeg(g,e,n+8,e,26-G,1,0);wallSeg(g,e,26+G,e,s-8,1,0);
  wallSeg(g,w,n+8,w,26-G,-1,0);wallSeg(g,w,26+G,w,s-8,-1,0);
  wallSeg(g,e-8,n,-268+G,n,0,-1);wallSeg(g,-268-G,n,w+8,n,0,-1);
  wallSeg(g,e-8,s,-200+G,s,0,1);wallSeg(g,-200-G,s,w+8,s,0,1);
  for(const[x,z,ax]of MBR)moatBridge(g,x,z,ax);
}
// ================= 寺院與佛塔（示意） =================
function pagoda(g,x,z){g.setT(x,0,z,0);occMark(x,z,4.5,4.5,0);g.cyl(0,0,0,4.4,4.2,1.2,8,C.stone);let y=1.2,r=3.0;
  for(let k=0;k<9;k++){const h=k===0?3.2:2.2-k*0.06;g.cyl(0,y,0,r,r*0.97,h,8,[0.56,0.42,0.32]);g.box(0,y+0.3,r*0.93,0.8,1.1,0.1,C.dark);y+=h;g.cyl(0,y,0,r+1.1,r*0.8,0.55,8,C.roof);y+=0.55;r*=0.92;}
  g.cone(0,y,0,r*0.9,1.4,8,C.roof);g.beam([0,y,0],[0,y+4.5,0],0.12,[0.32,0.3,0.26]);for(let k=0;k<3;k++)g.cyl(0,y+1.8+k*0.8,0,0.45-k*0.1,0.45-k*0.1,0.18,8,[0.4,0.36,0.3]);g.setT(0,0,0,0);}
function buildTemple(g,cx,cz){g.setT(cx,0,cz,0);qcAdd(cx,cz-15,0,20,0.5,QG-1,QG+3);qcAdd(cx-20,cz,0,0.5,15,QG-1,QG+3);qcAdd(cx+20,cz,0,0.5,15,QG-1,QG+3);qcAdd(cx-12,cz+15,0,8,0.5,QG-1,QG+3);qcAdd(cx+12,cz+15,0,8,0.5,QG-1,QG+3);const wc=[0.78,0.70,0.58];
  g.box(0,0,-15,40,2.6,0.8,wc);g.box(-20,0,0,0.8,2.6,30,wc);g.box(20,0,0,0.8,2.6,30,wc);g.box(-12,0,15,16,2.6,0.8,wc);g.box(12,0,15,16,2.6,0.8,wc);
  for(const[x,z,l,a]of[[0,-15,41,0],[-20,0,31,1],[20,0,31,1],[-12,15,17,0],[12,15,17,0]])g.box(x,2.6,z,a?1.4:l,0.35,a?l:1.4,C.roof);
  g.box(0,0,-4,21,1.2,13,C.stone);g.box(0,0,3.3,4,0.6,2,C.stone);
  house(g,cx,cz-4,0,16,9,{shop:false,h:4.6,y0:1.2,rh:4.6,ov:1.6,wall:[0.66,0.38,0.27]});
  house(g,cx,cz+14.2,0,8,4.6,{shop:false,h:3.2,y0:0,wall:[0.66,0.38,0.27]});
  house(g,cx-14,cz-6,Math.PI/2,7,5,{shop:false,h:3,y0:0,gable:true});house(g,cx+14,cz-6,-Math.PI/2,7,5,{shop:false,h:3,y0:0,gable:true});
  pagoda(g,cx,cz+6.2);for(const s of[-1,1])leafTree(g,cx+s*9,cz+8,1);occMark(cx,cz,21,16,0);g.setT(0,0,0,0);}
function cityFill(g,x0,x1,z0,z1,N,o={}){for(let i=0;i<N;i++){const x=R(x0,x1),z=R(z0,z1);const w=R(o.wmin||6,o.wmax||10),d=R(6,9);const yaw=pick([0,Math.PI/2,Math.PI,-Math.PI/2]);
  if(!occFreeRect(x,z,w/2+1,d/2+1,yaw))continue;if(wet(x,z,4+w/2))continue;let ok=true;for(const[P,rw]of ROADS){if(distPath(P,x,z)[0]<rw+Math.max(w,d)/2+1){ok=false;break;}}if(!ok)continue;
  house(g,x,z,yaw,w,d,{shop:false,gable:rnd()<0.5,story2:rnd()<(o.p2??0.12),h:R(2.6,3.4),thatch:o.thatch});
  if(o.yard&&rnd()<0.5){g.setT(x,0,z,yaw);const n0=g.n,yc=[0.76,0.68,0.55];g.box(0,0,d/2+3.6,w+1,1.8,0.4,yc);g.box(-w/2-0.3,0,d/2+1.8,0.4,1.8,3.6,yc);g.box(w/2+0.3,0,d/2+1.8,0.4,1.8,3.6,yc);mk(g,'yard',{w,d},n0);g.setT(0,0,0,0);occMark(x+Math.sin(yaw)*(d/2+2),z+Math.cos(yaw)*(d/2+2),w/2+0.5,2.2,yaw);}}}
// ================= 孫羊正店 + 彩樓歡門 =================
function buildTavern(g){const x=-232,z=36.5;house(g,x,z,Math.PI,13,11,{story2:true,h:3.6,h2:3.2,flag:true,awning:false,sign:true});
  g.setT(x,0,z-7.2,0);
  const posts=[-5.5,-2.8,2.8,5.5],H=10.5;for(const px of posts)g.box(px,0,0,0.35,H,0.35,C.red);
  for(let k=0;k<6;k++){const y=3.4+k*1.3,w=11.8-k*0.9;g.box(0,y,0,w,0.22,0.3,k%2?C.green:C.red);}
  for(let k=0;k<7;k++){const xx=-5+k*(10/6);g.beam([xx,3.4,0],[xx*0.55,H+0.6,0],0.08,C.wood);}
  g.beam([-5.5,H,0],[0,H+2.6,0],0.13,C.red);g.beam([5.5,H,0],[0,H+2.6,0],0.13,C.red);
  for(let i=0;i<9;i++){const fx=-4.8+i*1.2;g.quad([fx,3.3,0.2],[fx+0.8,3.3,0.2],[fx+0.7,2.2,0.25],[fx+0.1,2.2,0.25],pick([C.cloth,[0.85,0.55,0.35],[0.5,0.62,0.55]]),0.5);}
  g.box(0,6.3,0.2,3.2,1.1,0.12,C.sign);
  g.setT(0,0,0,0);occMark(x,z-7,7,2,0);
}
// ================= 田野 =================
function farmhouse(g,x,z,yaw){house(g,x,z,yaw,R(6,8),R(5,6),{thatch:true,gable:true,h:R(2.4,2.9),shop:false,wall:[0.74,0.64,0.48],ov:0.6});
  g.setT(x,heightAt(x,z),z,yaw);const r=R(8,11);
  for(let i=0;i<20;i++){const a0=i/20*6.28,a1=(i+1)/20*6.28;if(i===4||i===5)continue;const p0=[Math.cos(a0)*r,0,Math.sin(a0)*r*0.8+1],p1=[Math.cos(a1)*r,0,Math.sin(a1)*r*0.8+1];
    g.box(p0[0],0,p0[2],0.14,1.1,0.14,C.wood);g.beam([p0[0],0.9,p0[2]],[p1[0],0.9,p1[2]],0.05,C.wood);g.beam([p0[0],0.5,p0[2]],[p1[0],0.5,p1[2]],0.05,C.wood);}
  g.cone(R(-5,-3),0,R(3,5),1.6,2.8,8,[0.74,0.64,0.42]);g.setT(0,0,0,0);}

// ================= 實例網格（人物、動物、船） =================
// aCol.a：0固定色 1套用實例色 2/3 腳步擺動相位
function meshPerson(kind){const g=new GB();const skin=[0.86,0.72,0.58],dk=[0.28,0.25,0.22];
  g.box(-0.12,0,0,0.17,0.82,0.2,dk,2);g.box(0.12,0,0,0.17,0.82,0.2,dk,3);
  g.tbox(0,0.5,0,0.62,0.4,0.44,0.3,0.86,[1,1,1],1);
  g.box(-0.3,0.72,0,0.14,0.6,0.16,[1,1,1],1);g.box(0.3,0.72,0,0.14,0.6,0.16,[1,1,1],1);
  g.box(0,1.36,0,0.24,0.28,0.24,skin,0);
  if(kind===0){g.box(0,1.6,0,0.27,0.16,0.27,[0.12,0.11,0.1],0);g.box(0,1.66,-0.1,0.55,0.05,0.06,[0.12,0.11,0.1],0);}
  else if(kind===1){g.cone(0,1.58,0,0.42,0.28,8,[0.74,0.64,0.44],0);}
  else{g.box(0,1.6,0,0.25,0.12,0.25,[0.3,0.28,0.25],0);g.beam([-1.0,1.38,0.05],[1.0,1.38,0.05],0.03,C.wood,0);
    for(const s of[-1,1]){g.cyl(s*0.95,0.35,0.05,0.24,0.3,0.42,6,[0.66,0.55,0.36],0);g.beam([s*0.95,1.36,0.05],[s*0.95,0.78,0.05],0.01,[0.2,0.2,0.2],0);}}
  return g.out();}
function meshDonkey(){const g=new GB();const body=[1,1,1];
  for(const[x,z,p]of[[-0.2,0.5,2],[0.2,0.5,3],[-0.2,-0.5,3],[0.2,-0.5,2]])g.box(x,0,z,0.13,0.78,0.13,[0.3,0.27,0.24],p);
  g.box(0,0.72,0,0.5,0.5,1.4,body,1);g.beam([0,1.05,0.6],[0,1.45,0.95],0.13,body,1);g.box(0,1.28,1.12,0.22,0.24,0.5,body,1);
  g.box(-0.08,1.5,0.95,0.06,0.3,0.06,body,1);g.box(0.08,1.5,0.95,0.06,0.3,0.06,body,1);g.beam([0,1.0,-0.7],[0,0.55,-0.85],0.03,[0.2,0.2,0.2],0);
  g.box(-0.42,0.85,0,0.32,0.55,0.8,[0.32,0.28,0.24],0);g.box(0.42,0.85,0,0.32,0.55,0.8,[0.32,0.28,0.24],0);g.box(0,1.22,0,0.9,0.18,0.7,[0.6,0.52,0.38],0);
  return g.out();}
function meshCamel(){const g=new GB();const body=[1,1,1];
  for(const[x,z,p]of[[-0.3,0.8,2],[0.3,0.8,3],[-0.3,-0.8,3],[0.3,-0.8,2]])g.box(x,0,z,0.2,1.5,0.2,[0.6,0.5,0.38],p);
  g.tbox(0,1.4,0,0.9,2.2,0.8,1.9,0.8,body,1);g.blob(0,2.35,0,0.5,0.4,0.7,[0.62,0.52,0.38],0,0.05);
  g.beam([0,1.9,1.0],[0,1.6,1.6],0.18,body,1);g.beam([0,1.6,1.6],[0,2.5,1.9],0.15,body,1);g.box(0,2.4,2.1,0.26,0.28,0.6,body,1);
  g.box(-0.6,1.7,0,0.4,0.6,1.2,[0.45,0.40,0.36],0);g.box(0.6,1.7,0,0.4,0.6,1.2,[0.45,0.40,0.36],0);
  return g.out();}
function meshSedan(){const g=new GB();g.box(0,0.55,0,0.95,1.15,1.2,[1,1,1],1);g.tbox(0,1.7,0,1.25,1.5,0.3,0.4,0.45,[0.28,0.26,0.24],0);
  g.box(0,0.95,0.61,0.5,0.55,0.03,[0.3,0.22,0.16],0);g.beam([-0.5,1.0,-2.4],[-0.5,1.0,2.4],0.05,C.wood,0);g.beam([0.5,1.0,-2.4],[0.5,1.0,2.4],0.05,C.wood,0);
  for(const s of[-1,1])g.box(0,1.62,s*0.4,1.5,0.06,0.05,[0.6,0.7,0.45],0);
  return g.out();}
function meshBoat(L,Wm,cabin,mast){const g=new GB();const N=10;const st=[];
  for(let i=0;i<=N;i++){const t=i/N,u=2*t-1;const z=u*L/2;const bw=Math.max(Wm*Math.sqrt(Math.max(1-Math.pow(Math.abs(u),3.2),0)),0.35);
    const yd=0.9+0.7*u*u*(u<0?0.8:1),yb=-0.55+0.4*u*u;st.push({z,bw,yd,yb});}
  const hc=[0.44,0.32,0.22],hc2=[0.38,0.27,0.19],dc=[0.6,0.48,0.34];
  for(let i=0;i<N;i++){const a=st[i],b=st[i+1];for(const s of[-1,1]){
    g.quad([s*a.bw,a.yd,a.z],[s*b.bw,b.yd,b.z],[s*b.bw*0.82,(b.yd+b.yb)/2,b.z],[s*a.bw*0.82,(a.yd+a.yb)/2,a.z],hc,0);
    g.quad([s*a.bw*0.82,(a.yd+a.yb)/2,a.z],[s*b.bw*0.82,(b.yd+b.yb)/2,b.z],[0,b.yb,b.z],[0,a.yb,a.z],hc2,0);
    g.box(s*a.bw*0.98,a.yd-0.12,(a.z+b.z)/2,0.12,0.16,Math.abs(b.z-a.z)+0.05,[0.3,0.22,0.16],0);}
    g.quad([-a.bw*0.95,a.yd-0.1,a.z],[a.bw*0.95,a.yd-0.1,a.z],[b.bw*0.95,b.yd-0.1,b.z],[-b.bw*0.95,b.yd-0.1,b.z],dc,0);}
  for(const e of[st[0],st[N]]){g.tri([-e.bw,e.yd,e.z],[e.bw,e.yd,e.z],[0,e.yb,e.z],hc2,0);}
  if(cabin){const cz0=-L*0.28,cz1=L*0.18,cw=Wm*0.82,ch=1.5,y=1.0;g.box(0,y,(cz0+cz1)/2,cw*2,ch,cz1-cz0,[0.56,0.42,0.28],0);
    for(let k=0;k<4;k++)g.box(cw*0.99,y+0.3,cz0+0.6+k*(cz1-cz0-1.2)/3,0.05,0.9,0.9,[0.3,0.22,0.16],0),g.box(-cw*0.99,y+0.3,cz0+0.6+k*(cz1-cz0-1.2)/3,0.05,0.9,0.9,[0.3,0.22,0.16],0);
    const S=7;for(let k=0;k<S;k++){const a0=k/S*Math.PI,a1=(k+1)/S*Math.PI;const r=cw+0.2;
      g.quad([Math.cos(a0)*r,y+ch+Math.sin(a0)*0.9,cz0-0.4],[Math.cos(a1)*r,y+ch+Math.sin(a1)*0.9,cz0-0.4],[Math.cos(a1)*r,y+ch+Math.sin(a1)*0.9,cz1+0.4],[Math.cos(a0)*r,y+ch+Math.sin(a0)*0.9,cz1+0.4],[0.62,0.53,0.37],0);}
    const az=-L*0.42;g.box(0,y+0.2,az,cw*1.6,1.1,1.4,[0.5,0.38,0.26],0);g.tbox(0,y+1.3,az,cw*1.9,1.8,cw*0.6,1.8,0.5,[0.6,0.52,0.36],0);
    g.beam([0,1.2,-L/2],[0,-0.4,-L/2-1.2],0.12,[0.3,0.22,0.16],0);g.box(0,-0.9,-L/2-1.3,0.1,1.2,1.0,[0.3,0.22,0.16],0);}
  if(mast){const mz=L*0.25;g.beam([0,0.9,mz],[0,12,mz],0.16,[0.36,0.27,0.19],0,0.09);g.beam([0,11.5,mz],[0,1.6,L/2],0.025,[0.2,0.18,0.15],0);g.beam([0,11.5,mz],[0,2.0,-L/2+0.6],0.025,[0.2,0.18,0.15],0);
    g.beam([-0.9,9.5,mz],[0.9,9.5,mz],0.05,C.wood,0);}
  else if(cabin){g.beam([0,2.8,-L*0.22],[0,3.1,L*0.55],0.14,[0.36,0.27,0.19],0);g.box(0,2.5,-L*0.22,0.2,0.4,0.2,C.wood,0);}
  if(!cabin){g.beam([0,0.9,-L*0.1],[0.3,0.5,-L*0.4],0.03,C.wood,0);g.cyl(0,0.9,L*0.12,0.9,0.0,0.6,8,[0.62,0.53,0.37],0,false);}
  return g.out();}


// ================= 場景（CPU 建構）=================
let STAT=null,AG=[],MESH={};
// ================= 地景 v2：東北山區（山洞・礦場）、東南巨木森林、湖、灌木林 =================
const rockC=()=>vary([0.50,0.47,0.42],0.14);
const inShrub=(x,z)=>x>QSHRUB.x0&&x<QSHRUB.x1&&z>QSHRUB.z0&&z<QSHRUB.z1;
const inForest=(x,z)=>x>QFOREST.x0&&x<QFOREST.x1&&z>QFOREST.z0&&z<QFOREST.z1;
function caveAt(x,z,m=0,fr=14){for(const c of QCAVES){const rx=x-c.mx,rz=z-c.mz,u=rx*c.dx+rz*c.dz;if(u<-fr-m||u>c.L+4+m)continue;if(Math.abs(rx*c.dz-rz*c.dx)<c.w/2+3+m)return c}return null}
function caveW(c,u,v){return[c.mx+c.dx*u+c.dz*v,c.mz+c.dz*u-c.dx*v]}   // 局部(u 沿洞, v 橫向) → 世界
function lantern(g,x,y,z){g.box(x,y,z,0.34,0.42,0.34,[1.0,0.78,0.38]);g.box(x,y+0.42,z,0.42,0.08,0.42,C.dark)}
function cart(g,x,y,z){g.tbox(x,y+0.35,z,0.9,1.3,1.15,1.6,0.75,[0.42,0.30,0.20]);g.blob(x,y+1.1,z,0.5,0.28,0.7,[0.30,0.28,0.27],0,0.3);
  for(const a of[-1,1])for(const b of[-1,1])g.cyl(x+a*0.5,y+0.25,z+b*0.5,0.22,0.22,0.08,6,C.dark)}
function buildCaves(g){ISO=true;   // [qzbuild] 洞口岩塊另以岩石材質細分重做（同一外殼）
  for(const c of QCAVES){const yaw=Math.atan2(c.dx,c.dz),F=c.F-QG,w=c.w,ceil=3.7;g.setT(c.mx,0,c.mz,yaw);
    // 洞頂：沿洞每 2.5 m 一段楔形岩體，上緣貼回原山面，底面即洞頂
    for(let u=c.ur-1.5;u<c.L+2;u+=2.5){const[wx,wz]=caveW(c,u+1.25,0);const top=Math.max(heightRaw(wx,wz),c.F+5.6)+0.35,yb=c.F+ceil;
      const w0=w+2*ceil/3.4+1.2,w1=w+2*(top-c.F)/3.4+1.6,n0=g.n;g.tbox(0,yb-QG,u+1.25,w0,2.75,w1,2.75,top-yb,rockC(),0,false);
      g.quad([-w0/2,yb-QG-0.02,u],[w0/2,yb-QG-0.02,u],[w0/2,yb-QG-0.02,u+2.5],[-w0/2,yb-QG-0.02,u+2.5],[0.16,0.14,0.13]);mk(g,'cvroof',{u,w0,w1,y:yb-QG,h:top-yb},n0);
      qcAdd(wx,wz,yaw,w1/2,1.4,yb,top)}
    occMarkCave(c);
    // 洞口岩塊與內壁暗面
    for(const s of[-1,1]){g.blob(s*(w/2+1.3),F+1.6,c.ur-1.2,1.7,2.4,1.6,rockC(),0,0.3);g.blob(s*(w/2+2.4),F+0.6,c.ur-3,1.3,1.2,1.4,rockC(),0,0.35)}
    g.blob(0,F+ceil+0.9,c.ur-1.6,w/2+1.4,1.2,1.3,rockC(),0,0.25);
    const nb=g.n;g.quad([-w/2-0.5,F-0.3,c.L+0.2],[w/2+0.5,F-0.3,c.L+0.2],[w/2+0.5,F+ceil,c.L+0.2],[-w/2-0.5,F+ceil,c.L+0.2],[0.05,0.045,0.04]);mk(g,'cvback',{F,w,ceil,L:c.L},nb);
    if(c.kind===0){ // 天然洞：鐘乳石、石筍、碎石
      for(let k=0;k<14;k++){const u=R(c.ur,c.L-1),v=R(-w/2+0.6,w/2-0.6);const r=R(0.12,0.3),h=-R(0.5,1.4),n0=g.n;g.cone(v,F+ceil-0.02,u,r,h,5,[0.56,0.53,0.48]);mk(g,'stal',{p:[v,F+ceil-0.02,u],r,h},n0)}
      for(let k=0;k<8;k++){const u=R(c.ur,c.L-1),v=R(-w/2+0.5,w/2-0.5)*0.9;const r=R(0.15,0.35),h=R(0.4,1.1),n0=g.n;g.cone(v,F,u,r,h,5,[0.52,0.49,0.44]);mk(g,'stal',{p:[v,F,u],r,h},n0)}
      for(let k=0;k<6;k++)g.blob(R(-w/2,w/2),F+0.2,R(-8,c.ur),R(0.4,0.9),R(0.3,0.6),R(0.4,0.9),rockC(),0,0.3);
      if(rnd()<0.6)lantern(g,w/2-0.5,F+1.4,c.ur+1);
    }else{          // 礦坑：木支架、軌道、礦車、油燈
      const n0=g.n;for(let u=c.ur-1;u<c.L-1;u+=3){for(const s of[-1,1])g.box(s*(w/2-0.45),F,u,0.32,ceil,0.32,C.wood);g.box(0,F+ceil-0.35,u,w-0.4,0.34,0.4,C.wood);
        if(((u-c.ur)/3|0)%3===1)lantern(g,w/2-0.9,F+2.3,u)}
      const u0=-22,u1=c.L-1;for(const s of[-0.55,0.55])g.box(s,F+0.12,(u0+u1)/2,0.09,0.1,u1-u0,[0.30,0.28,0.27]);
      for(let u=u0;u<u1;u+=1.1)g.box(0,F,u,1.6,0.12,0.26,[0.38,0.28,0.2]);
      cart(g,0,F+0.1,c.ur+5);cart(g,0,F+0.1,-6);cart(g,0,F+0.1,-8.2);
      g.box(0,F+ceil+0.6,c.ur-1.4,w+1.6,0.5,0.5,C.wood);for(const s of[-1,1])g.box(s*(w/2+0.5),F,c.ur-1.4,0.45,ceil+1.1,0.45,C.wood);
      g.box(0,F+ceil+1.3,c.ur-1.5,2.6,0.9,0.12,C.sign);mk(g,'adit',{F,w,ceil,ur:c.ur,L:c.L},n0);
    }
    g.setT(0,0,0,0);}
  ISO=false}
function occMarkCave(c){for(let u=-30;u<c.L+4;u+=1.5)for(let v=-c.w/2-3;v<=c.w/2+3;v+=1.5){const[x,z]=caveW(c,u,v);OCC.add(occKey(x,z))}}
function derrick(g,x,z,yaw){const y=heightAt(x,z);g.setT(x,y,z,yaw);g.beam([-1.6,0,0],[0,7,0],0.16,C.wood);g.beam([1.6,0,0],[0,7,0],0.16,C.wood);g.beam([0,0,-2.4],[0,7,0],0.16,C.wood);
  g.beam([0,1.5,0],[0,6.2,5.5],0.13,C.wood);g.box(0,1.2,0,1.3,0.7,0.7,C.wood);g.cyl(0,1.2,0,0.45,0.45,0.7,8,C.dark);g.beam([0,6.2,5.5],[0,1,5.5],0.03,[0.75,0.7,0.6]);g.box(0,0.3,5.5,1.2,0.8,1.2,[0.66,0.64,0.6]);g.setT(0,0,0,0);occMark(x,z,3,3,0)}
function buildQuarry(g){const Q=QQ,fx=Q.x,fz=Q.z+Q.rz*1.0;
  // 礦場聚落：工寮、選礦棚、熔爐、礦石堆、石材堆、絞車
  for(const[x,z,yaw,w,d]of[[fx-34,fz+10,0.4,9,6],[fx-20,fz+22,0.1,7,6],[fx+26,fz+14,-0.5,10,7],[fx+40,fz+2,-0.9,7,6],[fx+8,fz+30,0,12,7]])
    if(occFreeRect(x,z,w/2+1,d/2+1,yaw)&&!wet(x,z,6))house(g,x,z,yaw,w,d,{thatch:true,gable:true,h:R(2.6,3.2),shop:false,wall:[0.66,0.58,0.46],ov:0.7});
  {const x=fx-6,z=fz+14,y=heightAt(x,z);g.setT(x,y,z,0.2);const n0=g.n;g.tbox(0,0,0,6,6,3.6,3.6,5,[0.56,0.50,0.44]);g.cyl(0,5,0,0.9,0.7,5,8,[0.45,0.40,0.36]);g.box(0,0.3,3.05,1.4,1.3,0.1,[0.95,0.48,0.18]);
    g.box(0,0,-4.5,5,0.6,3,[0.38,0.33,0.3]);mk(g,'furnace',{},n0);g.setT(0,0,0,0);occMark(x,z,5,6,0.2);qcAdd(x,z,0.2,3,3,QG-1,y+QG+5)}
  for(let i=0;i<16;i++){const x=fx+R(-40,40),z=fz+R(-4,30);if(!occFree(x,z,2)||roadMask(x,z)>0.05)continue;const y=heightAt(x,z),r=R(1.4,3.2),ore=rnd()<0.6;
    qRock(g,x,y,z,r,r*.72,()=>{g.setT(x,y,z,0);g.blob(0,r*0.15,0,r,r*0.55,r*R(0.8,1.2),ore?[0.34,0.31,0.30]:[0.58,0.42,0.30],0,0.35)});occMark(x,z,r,r,0)}
  for(let i=0;i<10;i++){const x=fx+R(-36,36),z=fz+R(0,26);if(!occFree(x,z,2)||roadMask(x,z)>0.05)continue;const y=heightAt(x,z),yaw=R(0,3),n0=g.n;g.setT(x,y,z,yaw);
    for(let a=0;a<3;a++)for(let b=0;b<3-a;b++)g.box((b-(2-a)/2)*1.3,a*0.8,0,1.2,0.78,1.0,vary([0.72,0.70,0.66],0.06));mk(g,'stones',{},n0);occMark(x,z,2.5,1.5,yaw)}
  // 台階上的絞車與採石工
  let nd=0;for(let t=0;t<400&&nd<9;t++){const a=R(0,6.28),r=R(0.25,0.85),x=Q.x+Math.cos(a)*Q.rx*r,z=Q.z+Math.sin(a)*Q.rz*r*0.9;if(!occFree(x,z,3))continue;
    const e=1.2,sl=Math.hypot(qHAt(x+e,z)-qHAt(x-e,z),qHAt(x,z+e)-qHAt(x,z-e))/(2*e);if(sl>0.25)continue;derrick(g,x,z,R(0,6.28));nd++;
    for(let k=0;k<3;k++){const px=x+R(-4,4),pz=z+R(-4,4);addStand(px,pz,R(0,6.28),{m:rnd()<0.5?'p1':'p2',col:pick([[0.55,0.45,0.35],[0.48,0.42,0.36],[0.62,0.56,0.46]])})}}
  for(let i=0;i<26;i++){const x=fx+R(-36,36),z=fz+R(-2,28);if(OCC.has(occKey(x,z)))continue;addStand(x,z,R(0,6.28),{m:rnd()<0.5?'p1':'p2',col:pick([[0.55,0.45,0.35],[0.48,0.42,0.36],[0.62,0.56,0.46]])})}
  // 礦場外圍木柵
  for(let a=0.2;a<Math.PI-0.2;a+=0.05){const x=Q.x+Math.cos(a)*Q.rx*1.22,z=Q.z+Math.sin(a)*Q.rz*1.22+14;if(roadMask(x,z)>0.02||!occFree(x,z,1))continue;const y=heightAt(x,z);g.setT(x,y,z,-a);const n0=g.n;g.box(0,0,0,0.22,1.8,0.22,C.wood);g.box(0,1.2,0,0.1,0.12,3.4,C.wood);g.box(0,0.6,0,0.1,0.12,3.4,C.wood);mk(g,'palis',{},n0)}
  g.setT(0,0,0,0);
  // 採掘區不長樹（台階區）
  for(let x=Q.x-Q.rx*1.1;x<Q.x+Q.rx*1.1;x+=1.5)for(let z=Q.z-Q.rz*1.1;z<Q.z+Q.rz*1.1;z+=1.5)if(quarryE(x,z)<1.02)OCC.add(occKey(x,z));
  // 礦路上的驢隊與挑夫
  for(let i=0;i<5;i++)AG.push({m:'donkey',P:ROAD_MINE,s:R(0,ROAD_MINE.len),dir:rnd()<0.5?1:-1,spd:0.7,lat:R(-1,1),col:pick([[0.40,0.36,0.32],[0.48,0.44,0.40]])});
  for(let i=0;i<18;i++)addWalker(ROAD_MINE,R(0,ROAD_MINE.len),{lat:R(-1.5,1.5),m:rnd()<0.6?'p1':'p2'});
}
function buildForest(g){const F=QFOREST,pts=[];let tries=0;
  while(pts.length<200&&tries<9000){tries++;const x=R(F.x0,F.x1),z=R(F.z0,F.z1);const edge=Math.min(x-F.x0,F.x1-x,z-F.z0,F.z1-z);if(edge<30&&rnd()>edge/30)continue;
    if(wet(x,z,6)||roadMask(x,z)>0.01||lakeE(x,z)<1.6||!occFree(x,z,3))continue;if(pts.some(p=>Math.hypot(p[0]-x,p[1]-z)<11.5))continue;
    const k=edge<30?0.75:1,t=rnd()<0.6?0:2;pts.push([x,z]);qTree(x,z,t,(t===0?R(2.5,3.6):R(2.3,3.2))*k);occMark(x,z,4,4,0)}
  for(let i=0;i<120;i++){const x=R(F.x0,F.x1),z=R(F.z0,F.z1);if(wet(x,z,4)||roadMask(x,z)>0.02||!occFree(x,z,2))continue;leafTree(g,x,z,R(0.7,1.1))}
  // 林下：蕨叢、苔石、倒木、林中小廟
  for(let i=0;i<900;i++){const x=R(F.x0,F.x1),z=R(F.z0,F.z1);if(wet(x,z,3)||roadMask(x,z)>0.02||OCC.has(occKey(x,z)))continue;const y=heightAt(x,z),r=R(0.6,1.5);
    g.setT(x,y,z,R(0,6.28));const n0=g.n;g.blob(0,r*0.25,0,r,r*0.45,r*0.9,vary(pick([[0.22,0.36,0.20],[0.27,0.42,0.22],[0.20,0.31,0.19]]),0.1),0.35,0.35);mk(g,'bush',{r,fern:1},n0)}
  for(let i=0;i<40;i++){const x=R(F.x0,F.x1),z=R(F.z0,F.z1);if(wet(x,z,3)||roadMask(x,z)>0.05||!occFree(x,z,2))continue;const y=heightAt(x,z),r=R(0.8,2.2);qRock(g,x,y,z,r,r*.85,()=>{g.setT(x,y,z,0);g.blob(0,r*0.3,0,r,r*0.7,r,vary([0.38,0.44,0.32],0.1),0,0.3)})}
  for(let i=0;i<24;i++){const x=R(F.x0+20,F.x1-20),z=R(F.z0+20,F.z1-20);if(wet(x,z,3)||roadMask(x,z)>0.05||!occFree(x,z,4))continue;const a=R(0,6.28),L=R(8,16),y=heightAt(x,z),rr=R(0.45,0.8);
    const ex=Math.cos(a)*L/2,ez=Math.sin(a)*L/2,n0=g.n;g.setT(0,0,0,0);g.beam([x-ex,heightAt(x-ex,z-ez)+rr*0.7,z-ez],[x+ex,heightAt(x+ex,z+ez)+rr*0.7,z+ez],rr,C.trunk,0,rr*0.7);
    g.blob(x,y+rr*1.3,z,rr*1.6,rr*0.5,rr*1.6,[0.32,0.44,0.24],0,0.3);mk(g,'log',{A:[x-ex,heightAt(x-ex,z-ez)+rr*0.7,z-ez],B:[x+ex,heightAt(x+ex,z+ez)+rr*0.7,z+ez],r:rr},n0);qcAdd(x,z,-a,L/2,rr,QG+y-1,QG+y+rr*1.4)}
  {const x=372,z=236;house(g,x,z,Math.PI,6,5,{gable:false,h:2.6,shop:false,wall:[0.70,0.30,0.22]});for(const s of[-1,1]){g.setT(x+s*3.2,heightAt(x+s*3.2,z-5),z-5,0);const n0=g.n;g.box(0,0,0,0.8,1.4,0.8,C.stone);mk(g,'stele',{},n0);}g.setT(0,0,0,0)}
  for(let i=0;i<10;i++)addWalker(ROAD_FOREST,R(0,ROAD_FOREST.len),{lat:R(-1.4,1.4),m:rnd()<0.5?'p1':'p0'});
}
function buildLake(g){const Lk=QLAKE;
  // 岸邊柳樹
  for(let a=0;a<6.28;a+=R(0.14,0.3)){const r=R(1.16,1.32),x=Lk.x+Math.cos(a)*Lk.rx*r,z=Lk.z+Math.sin(a)*Lk.rz*r;if(roadMask(x,z)>0.02||!occFree(x,z,2))continue;rnd()<0.75?willow(g,x,z,R(0.9,1.25)):leafTree(g,x,z,R(0.9,1.2))}
  // 北岸亭與棧橋
  {let x=Lk.x+18,z=Lk.z-Lk.rz*1.25;for(let t=0;t<40&&lakeE(x,z)<1.2;t++)z-=1;const y=heightAt(x,z),n0=g.n;g.setT(x,y,z,0);g.box(0,-0.6,0,7,0.9,7,C.stone);
    for(const a of[-1,1])for(const b of[-1,1])g.box(a*2.6,0.3,b*2.6,0.32,3.0,0.32,C.post);g.box(0,0.3,2.6,5.2,0.5,0.12,C.red);hipRoof(g,3.4,2.9,2.9,1.1,1.9,C.roof);mk(g,'pavilion',{},n0);g.setT(0,0,0,0);occMark(x,z,4,4,0);qcAdd(x,z,0,3.5,3.5,QG+y-1,QG+y+0.3)}
  {const x=Lk.x-6;let z0=Lk.z-Lk.rz*1.12;const z1=z0+18,dy=0.55-QG;g.setT(x,0,(z0+z1)/2,0);const n0=g.n;g.box(0,dy,0,2.4,0.22,z1-z0,C.wood);
    for(let z=-(z1-z0)/2;z<=(z1-z0)/2;z+=3)for(const s of[-1,1])g.box(s*1.1,dy-3.4,z,0.22,3.6,0.22,C.post);mk(g,'pier',{dy,l:z1-z0},n0);g.setT(0,0,0,0);qcAdd(x,(z0+z1)/2,0,1.2,(z1-z0)/2,0.3,0.77)}
  // 湖上小舟（漁夫）
  for(const[x,z,y]of[[Lk.x-22,Lk.z+6,0.6],[Lk.x+16,Lk.z+14,2.2],[Lk.x-8,Lk.z-24,1.2]])AG.push({m:'small',x,z,y:WY,yaw:y,spd:0,col:[1,1,1],ch:[[0,0.6,-2.5]]});
  for(let i=0;i<8;i++)addWalker(ROAD_LAKE,R(0,ROAD_LAKE.len),{lat:R(-1.2,1.2)});
  for(let i=0;i<10;i++){const a=R(0,6.28),x=Lk.x+Math.cos(a)*Lk.rx*1.2,z=Lk.z+Math.sin(a)*Lk.rz*1.2;if(occFree(x,z,1))addStand(x,z,a+Math.PI/2,{m:'p0'})}
}
const SHRUBC=[[0.32,0.46,0.24],[0.38,0.50,0.26],[0.28,0.40,0.22],[0.44,0.50,0.28],[0.36,0.42,0.22]];
function buildShrubs(g){const S=QSHRUB;let n=0,tries=0;
  while(n<1900&&tries<14000){tries++;const x=R(S.x0,S.x1),z=R(S.z0,S.z1);const edge=Math.min(x-S.x0,S.x1-x,z-S.z0,S.z1-z);if(edge<18&&rnd()>edge/18)continue;
    if(wet(x,z,3)||lakeE(x,z)<1.3||roadMask(x,z)>0.02||OCC.has(occKey(x,z)))continue;if(fbm(x*0.035,z*0.035)<0.36&&rnd()<0.75)continue;
    const y=heightAt(x,z);if(y<-1)continue;const r=R(0.7,1.9),col=pick(SHRUBC),n0=g.n;g.setT(x,y,z,R(0,6.28));
    g.blob(0,r*0.42,0,r,r*R(0.55,0.8),r*R(0.8,1.1),vary(col,0.1),0.3,0.3);
    if(rnd()<0.55)g.blob(R(-0.8,0.8)*r,r*0.32,R(-0.8,0.8)*r,r*0.7,r*0.5,r*0.7,vary(col,0.14),0.3,0.3);
    if(rnd()<0.14)g.blob(R(-0.3,0.3)*r,r*0.95,R(-0.3,0.3)*r,r*0.25,r*0.18,r*0.25,pick([[0.92,0.78,0.82],[0.95,0.88,0.55],[0.96,0.95,0.92]]),0.3,0.3);
    mk(g,'bush',{r,c:col},n0);n++}
  g.setT(0,0,0,0);
  for(let i=0;i<90;i++){const x=R(S.x0,S.x1),z=R(S.z0,S.z1);if(wet(x,z,3)||lakeE(x,z)<1.3||roadMask(x,z)>0.02||!occFree(x,z,2))continue;rnd()<0.7?leafTree(g,x,z,R(0.5,0.8)):bareTree(g,x,z,R(0.6,0.9))}
  for(let i=0;i<6;i++)addWalker(ROAD_SHRUB,R(0,ROAD_SHRUB.len),{lat:R(-1.2,1.2)});
}
function buildLandscape(g){buildCaves(g);buildQuarry(g);buildForest(g);buildLake(g);buildShrubs(g);
  const c0=QCAVES.find(c=>c.kind===0),ad=QCAVES.find(c=>c.kind===1);
  if(c0)SPOTS.push(['山洞',...caveW(c0,-11,0),Math.atan2(c0.dx,c0.dz),-.08,9]);
  if(ad)SPOTS.push(['礦場',...caveW(ad,-50,3),Math.atan2(ad.dx,ad.dz),-.12,20]);
  SPOTS.push(['巨木森林',300,170,0.5],['湖',QLAKE.x+30,QLAKE.z-QLAKE.rz-14,-0.3],['灌木林',-34,205,0.2]);}

function buildScene(){
  const g=new GB();
  buildBridge(g);buildCityWall(g);buildTavern(g);buildTemple(g,-300,-52);
  const mainS=x=>distPath(ROAD_MAIN,x,roadZ(x))[1];
  const nearGate=(x,z)=>x<-128&&x>-152&&z>-20&&z<75;
  const sIn=(P,x,z)=>distPath(P,x,z)[1];
  // 城內主街
  for(const sd of[1,-1])streetRow(g,ROAD_MAIN,mainS(-153),mainS(-376),sd,3.6,{back:true,p2:0.45,pf:0.25,pu:0.3,avoid:nearGate});
  // 城內縱橫街
  for(const[P,x]of[[ROAD_X1,-200],[ROAD_X2,-268],[ROAD_X3,-330]])for(const sd of[1,-1])streetRow(g,P,sIn(P,x,-72),sIn(P,x,118),sd,3.2,{back:true,p2:0.3,pu:0.15,pf:0.12});
  for(const P of[ROAD_ZN,ROAD_Z70])for(const sd of[1,-1])streetRow(g,P,0,P.len,sd,3.2,{back:true,p2:0.25,pu:0.12,pf:0.1});
  // 城內坊巷填充
  cityFill(g,-378,-150,-72,118,1500,{yard:true});
  // 城外市集（橋至城門）
  for(const sd of[1,-1])streetRow(g,ROAD_MAIN,mainS(-6),mainS(-114),sd,3.6,{back:true,p2:0.25,pu:0.35,skip:0.1});
  // 河岸（橋東）
  for(const sd of[1,-1])streetRow(g,ROAD_MAIN,mainS(150),mainS(6),sd,3.6,{back:sd<0?false:true,p2:0.15,pu:0.3,skip:sd<0?0.35:0.2});
  for(const sd of[1,-1])streetRow(g,ROAD_BACK,0,ROAD_BACK.len,sd,3.2,{back:true,p2:0.2,pu:0.25,skip:0.12,avoid:(x,z)=>Math.abs(x)<9});
  // 城外關廂
  cityFill(g,-116,-40,34,105,260,{p2:0.15});cityFill(g,-60,120,-100,-52,220,{p2:0.1});cityFill(g,30,150,40,95,160,{p2:0.08});
  for(const sd of[1,-1]){streetRow(g,ROAD_MAIN,mainS(-432),mainS(-466),sd,3.4,{p2:0.1,pu:0.3});streetRow(g,ROAD_X1,sIn(ROAD_X1,-200,170),sIn(ROAD_X1,-200,190),sd,3.2,{p2:0.1});}
  // 橋頭攤
  for(const[x,z]of[[7,22],[-7,21],[8,-22],[-7,-23],[11,-26],[14,21],[-12,31]]){parasol(g,x,0,z,R(1.6,2.3),3.0,C.cloth);g.setT(x,0,z,0);const n0=g.n;g.box(0,0,0,1.4,0.85,1.0,C.wood);mk(g,'stall',{w:1.4,h:.85,d:1.0},n0);}
  // 鄉村
  for(const[x,z,y]of[[290,52,Math.PI],[322,70,-2.4],[245,58,Math.PI],[352,46,3.4],[270,-58,0],[305,-70,0.3],[215,-62,0.2],[190,62,3.0],[380,60,3.0],[395,-80,0.4],[230,90,2.8],[170,-80,0.1],[340,-95,0.6]])if(riverD(x,z)>RW+8&&occFreeRect(x,z,6,6,0))farmhouse(g,x,z,y);
  cityFill(g,160,400,-110,100,120,{thatch:true,p2:0,wmin:5,wmax:7});
  // 碼頭
  for(let x=30;x<150;x+=R(14,22)){const[px,pz,tx,tz]=samplePath(RIVER,distPath(RIVER,x,0)[1]);g.setT(px+tz*(RW-0.5),WY+0.3,pz-tx*(RW-0.5),Math.atan2(tz,-tx));const n0=g.n;g.box(0,-1.2,1.5,4,1.4,3.5,C.wood);for(let k=0;k<4;k++)g.box(R(-1.5,1.5),0.2,R(0,3),R(0.6,1),R(0.5,0.9),R(0.6,1),[0.7,0.6,0.42]);mk(g,'dock',{},n0);}
  // 樹：河岸柳
  for(let s=0;s<RIVER.len;s+=R(7,14)){const[px,pz,tx,tz]=samplePath(RIVER,s);for(const sd of[1,-1]){if(rnd()<0.35)continue;const off=RW+R(2.5,6);const x=px+tz*off*sd,z=pz-tx*off*sd;
    if(x<-468||x>420||z<-330)continue;if(Math.abs(x)<14&&Math.abs(z)<30)continue;if(!occFree(x,z,1.5))continue;if(rnd()<0.6)willow(g,x,z,R(0.9,1.2));else bareTree(g,x,z,R(0.9,1.3),0.3);}}
  // 郊野樹
  for(let i=0;i<230;i++){const x=R(120,420),z=R(-130,110);if(wet(x,z)||roadMask(x,z)>0.05||!occFree(x,z,1.5))continue;const r=rnd();if(r<0.45)bareTree(g,x,z,R(0.9,1.5),R(0,0.5));else if(r<0.75)willow(g,x,z,R(0.8,1.2));else leafTree(g,x,z,R(0.8,1.2));}
  // 城區、市集外圍樹
  for(let i=0;i<420;i++){const x=R(-468,120),z=R(-110,175);if(wet(x,z)||roadMask(x,z)>0.02||!occFree(x,z,2.2))continue;const r=rnd();if(r<0.35)leafTree(g,x,z,R(0.9,1.3));else if(r<0.7)bareTree(g,x,z,R(1,1.5),0.5);else willow(g,x,z);}
  // 城門周邊
  for(let i=0;i<40;i++){const x=R(-118,-100),z=R(-15,75);if(Math.abs(z-26)<6||wet(x,z)||!occFree(x,z,2))continue;rnd()<0.5?bareTree(g,x,z,R(1.2,1.6),0.2):leafTree(g,x,z,1.2);}
  buildLandscape(g);
  // 山上松林
  for(let i=0;i<1600;i++){const x=R(-500,500),z=R(-500,-185);if(quarryE(x,z)<1.1||caveAt(x,z,2,30)||wet(x,z,5)||!occFree(x,z,2))continue;const h=qHAt(x,z)-QG;if(h<5)continue;if(fbm(x*0.02,z*0.02)<0.45)continue;pineTree(g,x,z,R(1.2,2.2));}
  for(let i=0;i<500;i++){const x=R(-500,500),z=R(185,500);if(inShrub(x,z)||lakeE(x,z)<1.5||wet(x,z,5)||!occFree(x,z,2)||qHAt(x,z)-QG<4)continue;pineTree(g,x,z,R(1.4,2.4));}
  
  scatterRocks();
  // 所有靜態幾何 y += QG（舊座標地面 0 → SKYLANDS 地面 QG）
  const raw=g.out();for(let i=0;i<raw.length;i+=10){raw[i]=OX-raw[i];raw[i+1]+=QG+OY;raw[i+2]+=OZ;raw[i+3]=-raw[i+3];}
  STAT=tileSplit(raw);
  buildAgents();
}
// 山坡、河岸、湖邊、洞口與礦場的岩石（自己的亂數：不影響房屋、樹木的佈局）
function scatterRocks(){let s=0x51f15e;const q=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296},U=(a,b)=>a+(b-a)*q();
  const ok=(x,z,r)=>{if(Math.abs(x)>490||Math.abs(z)>490||roadMask(x,z)>.02||!occFree(x,z,r+1))return false;for(const p of PADS)if(padD(p,x,z)<r+2)return false;for(const k of QROCKS)if((k.x-x)**2+(k.z-z)**2<(k.r+r+2)**2)return false;return true};
  const add=(x,z,r)=>{const h=hq(x,z);QROCKS.push({x,z,y:h-r*.25,r,sy:r*U(.55,.9),seed:q(),rot:q()*6.283})};
  const fill=(n,fn)=>{let c=0,t=0;while(c<n&&t++<n*60){const[x,z,r]=fn();if(ok(x,z,r)){add(x,z,r);c++}}};
  fill(110,()=>{const north=q()<.6,x=U(-480,480),z=north?U(-480,-150):U(215,480),r=q()<.3?U(2.2,4.6):U(.6,1.7);const h=hq(x,z);return[h>QG+2&&h<QG+90?x:1e4,z,r]});
  fill(46,()=>{const x=U(-110,470),sd=q()<.5?1:-1,z=riverZ(x)+sd*(QRW+U(-.6,3.2));return[x,z,U(.5,1.5)]});
  fill(22,()=>{const a=U(0,6.283),k=U(.98,1.16);return[QLAKE.x+Math.cos(a)*QLAKE.rx*k,QLAKE.z+Math.sin(a)*QLAKE.rz*k,U(.5,1.7)]});
  fill(30,()=>{const a=U(0,6.283),k=U(.5,1.3);return[QQ.x+Math.cos(a)*QQ.rx*k,QQ.z+Math.sin(a)*QQ.rz*k,U(.7,2.4)]});
  for(const c of QCAVES)if(c.kind===0)fill(5,()=>{const[x,z]=caveW(c,U(-22,-4),(q()<.5?1:-1)*U(c.w/2+1.5,c.w/2+9));return[x,z,U(.6,1.6)]})}
function tileSplit(a){const T=64,tiles=new Map();const nt=a.length/30;
  for(let t=0;t<nt;t++){const o=t*30;const cx=(a[o]+a[o+10]+a[o+20])/3,cz=(a[o+2]+a[o+12]+a[o+22])/3;const k=Math.floor(cx/T)*4096+Math.floor(cz/T);let e=tiles.get(k);if(!e)tiles.set(k,e=[]);e.push(t)}
  const out=new Float32Array(a.length);let p=0;const list=[],rp=new Uint8Array(nt),rq=new Uint8Array(nt);for(let i=0;i<REP.length;i+=2)rp.fill(1,REP[i]/30,REP[i+1]/30);   // [qzbuild] 被新模型取代的三角面排在每塊的後段
  for(const[k,ts]of tiles){const first=p/10;ts.sort((A,B)=>rp[A]-rp[B]||A-B);let keep=0;{let q=p/30;for(const t of ts){rq[q++]=rp[t];if(!rp[t])keep+=3}}let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
    for(const t of ts){out.set(a.subarray(t*30,t*30+30),p);for(let v=0;v<3;v++){const q=p+v*10;x0=Math.min(x0,out[q]);x1=Math.max(x1,out[q]);y0=Math.min(y0,out[q+1]);y1=Math.max(y1,out[q+1]);z0=Math.min(z0,out[q+2]);z1=Math.max(z1,out[q+2])}p+=30}
    list.push({first,count:ts.length*3,keep,x0,y0,z0,x1,y1,z1,cx:(x0+x1)/2,cz:(z0+z1)/2,r:Math.hypot(x1-x0,z1-z0)/2})}
  return{data:out,tiles:list,rq}}
const ROBES=[[0.90,0.88,0.82],[0.86,0.84,0.78],[0.62,0.66,0.70],[0.70,0.58,0.42],[0.55,0.45,0.35],[0.58,0.64,0.54],[0.40,0.44,0.50],[0.80,0.74,0.62],[0.70,0.40,0.32]];
function personKind(){const r=rnd();return r<0.55?'p0':r<0.85?'p1':'p2';}
function addWalker(P,s,o={}){AG.push({m:o.m||personKind(),P,s,dir:o.dir??(rnd()<0.5?1:-1),spd:o.spd??R(0.8,1.5),lat:o.lat??R(-2.4,2.4),col:o.col||pick(ROBES),yo:o.yo||0,ch:o.ch});}
function addStand(x,z,yaw,o={}){AG.push({m:o.m||personKind(),x,z,y:o.y??heightAt(x,z),yaw,spd:0,col:o.col||pick(ROBES),ch:o.ch});}
function buildAgents(){
  const sOf=(P,x,z)=>distPath(P,x,z)[1];
  for(let i=0;i<420;i++)addWalker(ROAD_MAIN,R(0,ROAD_MAIN.len));
  for(let i=0;i<150;i++)addWalker(ROAD_MAIN,sOf(ROAD_MAIN,R(-380,-140),26)+R(-5,5),{}); // 城內更密
  for(const P of[ROAD_X3,ROAD_ZN,ROAD_Z70])for(let i=0;i<55;i++)addWalker(P,R(0,P.len),{lat:R(-1.8,1.8)});
  // 城頭守卒
  const guard={m:'p0',y:8,col:[0.48,0.30,0.24]};
  for(let z=-70;z<=118;z+=16){if(Math.abs(z-26)<20)continue;addStand(WALL.e,z,Math.PI/2,{...guard});addStand(WALL.w,z,-Math.PI/2,{...guard});}
  for(let x=-150;x>=-378;x-=18){if(Math.abs(x+268)<20||Math.abs(x+200)<20)continue;addStand(x,WALL.n,Math.PI,{...guard});addStand(x,WALL.s,0,{...guard});}
  for(const[x,z,y]of[[-140,26,Math.PI/2],[-385,26,-Math.PI/2],[-268,-80,Math.PI],[-200,125,0]]){addStand(x+Math.sin(y)*6+Math.cos(y)*7,z+Math.cos(y)*6-Math.sin(y)*7,y,{...guard});addStand(x+Math.sin(y)*6-Math.cos(y)*7,z+Math.cos(y)*6+Math.sin(y)*7,y,{...guard});}
  for(let i=0;i<80;i++)addWalker(ROAD_MAIN,sOf(ROAD_MAIN,R(-120,40),26),{});
  for(let i=0;i<90;i++)addWalker(ROAD_BRIDGE,R(0,ROAD_BRIDGE.len),{lat:R(-2.8,2.8)});
  for(const P of[ROAD_X1,ROAD_X2])for(let i=0;i<80;i++)addWalker(P,R(0,P.len),{lat:R(-2,2)});
  for(let i=0;i<60;i++)addWalker(ROAD_BACK,R(0,ROAD_BACK.len),{lat:R(-2,2)});
  // 橋上倚欄圍觀
  for(let i=0;i<26;i++){const z=R(-9,9),side=rnd()<0.75?1:-1;addStand(side*R(3.5,4.1),z,side*Math.PI/2+R(-0.4,0.4),{});}
  // 站立人群：市集、橋頭、碼頭、城內
  for(let i=0;i<340;i++){const P=pick([ROAD_MAIN,ROAD_MAIN,ROAD_MAIN,ROAD_X1,ROAD_X2,ROAD_X3,ROAD_ZN,ROAD_Z70,ROAD_BACK]);let s=R(0,P.len);if(P===ROAD_MAIN)s=sOf(P,R(-380,150),26);const[x,z,tx,tz]=samplePath(P,s);const l=R(2.8,4.0)*(rnd()<0.5?1:-1);addStand(x+tz*l,z-tx*l,R(0,6.28));}
  for(let x=30;x<150;x+=4){if(rnd()<0.5)continue;const[px,pz,tx,tz]=samplePath(RIVER,distPath(RIVER,x,0)[1]);addStand(px+tz*(RW+R(1.5,3.5)),pz-tx*(RW+R(1.5,3.5)),R(0,6.28),{m:rnd()<0.5?'p2':'p1'});}
  // 驢隊（馱炭入城）
  const s0=sOf(ROAD_MAIN,330,roadZ(330));for(let i=0;i<6;i++)AG.push({m:'donkey',P:ROAD_MAIN,s:s0-i*2.6,dir:1,spd:0.75,lat:-1.2,col:pick([[0.48,0.44,0.40],[0.40,0.36,0.32],[0.55,0.50,0.44]])});
  addWalker(ROAD_MAIN,s0+2.2,{dir:1,spd:0.75,lat:-1.2,m:'p1'});addWalker(ROAD_MAIN,s0-15.5,{dir:1,spd:0.75,lat:-1.0,m:'p0'});
  // 掃墓歸來轎隊
  const s1=sOf(ROAD_MAIN,250,roadZ(250));AG.push({m:'sedan',P:ROAD_MAIN,s:s1,dir:1,spd:0.9,lat:0.8,col:[0.55,0.62,0.48]});
  addWalker(ROAD_MAIN,s1+2.3,{dir:1,spd:0.9,lat:0.8,m:'p0'});addWalker(ROAD_MAIN,s1-2.3,{dir:1,spd:0.9,lat:0.8,m:'p0'});
  AG.push({m:'donkey',P:ROAD_MAIN,s:s1-5,dir:1,spd:0.9,lat:0.8,col:[0.82,0.80,0.76]});for(let i=0;i<4;i++)addWalker(ROAD_MAIN,s1-7.5-i*1.6,{dir:1,spd:0.9,lat:R(0,1.6),m:i%2?'p2':'p1'});
  // 駱駝商隊（出城）
  const s2=sOf(ROAD_MAIN,-146,26);for(let i=0;i<4;i++)AG.push({m:'camel',P:ROAD_MAIN,s:s2+i*4,dir:-1,spd:0.55,lat:0.6,col:[0.70,0.58,0.42]});addWalker(ROAD_MAIN,s2-2.5,{dir:-1,spd:0.55,lat:0.6,m:'p0',col:[0.45,0.40,0.36]});
  // 船：停泊
  const crew=[[0,1.0,5.5],[0.6,1.0,-5.0]];
  for(let x=36;x<360;x+=R(15,26)){const sR=distPath(RIVER,x,0)[1];for(const sd of[1,-1]){if(rnd()<0.45)continue;const[px,pz,tx,tz]=samplePath(RIVER,sR+R(-3,3));const l=(RW-3.6)*sd;
    AG.push({m:rnd()<0.75?'bigM':'small',x:px+tz*l,z:pz-tx*l,y:WY,yaw:Math.atan2(tx,tz)+(rnd()<0.5?Math.PI:0),spd:0,col:[1,1,1],ch:rnd()<0.6?[crew[0]]:null});}}
  // 虹橋下險情之船
  AG.push({m:'big',x:13,z:-1.5,y:WY,yaw:Math.atan2(-1,0)+0.55,spd:0,col:[1,1,1],ch:[[0,1.0,6],[0.8,1.0,3.5],[-0.8,1.0,3],[0,3.6,0],[0.5,1.0,-6.5],[-0.6,1.0,-6],[0,3.6,-3]]});
  // 航行中
  for(let i=0;i<11;i++){const big=i<7;AG.push({m:big?'big':'small',P:RIVER,s:R(0,RIVER.len),dir:rnd()<0.5?1:-1,spd:big?R(1.2,2):R(1.6,2.6),lat:R(2.5,4.2)*(rnd()<0.5?1:-1),boat:true,col:[1,1,1],ch:big?[[0,1.0,6.5],[0,1.0,-6.5]]:[[0,0.6,-2.5]]});}
}
function updateAgents(dt){for(const k in MESH)MESH[k].n=0;
  const put=(m,x,y,z,yaw,col,spd)=>{const M=MESH[m];if(M.n>=M.max)return;const o=M.n*8;M.arr[o]=OX-x;M.arr[o+1]=y+QG+OY;M.arr[o+2]=z+OZ;M.arr[o+3]=-yaw;M.arr[o+4]=col[0];M.arr[o+5]=col[1];M.arr[o+6]=col[2];M.arr[o+7]=spd;M.n++;};
  const LF=window.XX.qzLife,LV=LF&&LF.ready&&LF.cfg.on;   // [XX qzlife] 人物、牲口改由 99-qz-0c-crowd.js 畫；這裡只剩船
  for(const a of AG){let x,y,z,yaw;if(LV&&!LF.boats[a.m])continue;
    if(a.P){a.s+=a.dir*a.spd*dt;const[px,pz,tx,tz]=samplePath(a.P,a.s);x=px+tz*a.lat;z=pz-tx*a.lat;yaw=Math.atan2(tx*a.dir,tz*a.dir);
      y=a.boat?WY:heightAt(x,z);if(a.boat&&Math.abs(x)<30&&Math.abs(z)<30){} }
    else{x=a.x;y=a.y;z=a.z;yaw=a.yaw;}
    if(a.m==='big'||a.m==='bigM'||a.m==='small'){a.wx=OX-x;a.wy=y+QG+OY;a.wz=z+OZ;a.wyaw=-yaw}
    put(a.m,x,y,z,yaw,a.col,a.spd);
    if(a.ch&&!LV){const c=Math.cos(yaw),s=Math.sin(yaw);for(let i=0;i<a.ch.length;i++){const q=a.ch[i];if(!a.chc){a.chc=a.ch.map(()=>[pick(ROBES),rnd()<0.5?'p1':'p0'])};
      put(a.chc[i][1],x+q[0]*c+q[2]*s,y+q[1],z-q[0]*s+q[2]*c,yaw+(i%2?2.2:0),a.chc[i][0],0);}}}
  for(const k in MESH){const M=MESH[k];if(!M.n||!M.ib)continue;gl.bindBuffer(gl.ARRAY_BUFFER,M.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,M.arr,0,M.n*8);}}



let SPOTS=[];
// [qzbuild] 整支產生器的記錄（參數列見各函式）
house=rk('house',house);parasol=rk('parasol',parasol);buildBridge=rk('bridge',buildBridge);gateTower=rk('gate',gateTower);wallSeg=rk('wall',wallSeg);cornerTower=rk('corner',cornerTower);moatBridge=rk('moatbr',moatBridge);
pagoda=rk('pagoda',pagoda);buildTemple=rk('temple',buildTemple);buildTavern=rk('tavern',buildTavern);farmhouse=rk('farm',farmhouse);cart=rk('cart',cart);lantern=rk('lantern',lantern);derrick=rk('derrick',derrick);
// ================= [青州] 建構、繪製、碰撞（改寫自原場景的 build / initGL / draw / collide）=================
function build(){for(const k of['p0','p1','p2','donkey','camel','sedan','bigM','big','small']){const max={p0:2400,p1:1400,p2:500}[k]||40;MESH[k]={n:0,max,arr:new Float32Array(max*8)}}
  // 任務平台、坊市：先佔用，房屋與樹木避開
  for(const p of PADS){if(p.rect){const R=p.rect;for(let x=R[0]-5;x<=R[2]+5;x+=1.5)for(let z=R[1]-5;z<=R[3]+5;z+=1.5)OCC.add(occKey(x,z));}
    else{const rr=p.r+5;for(let x=-rr;x<=rr;x+=1.5)for(let z=-rr;z<=rr;z+=1.5)if(x*x+z*z<rr*rr)OCC.add(occKey(p.x+x,p.z+z));}}
  buildScene();}
const QR={p:null,vao:null,tiles:[],ok:false,lastT:-1};
function* initGL(){if(!STAT)return;
  HIDE=!!(XX.qzBuild&&XX.qzBuild.init&&(yield* XX.qzBuild.init(REC,MESH)));   // [qzbuild] 新模型就緒才隱藏舊方塊
  const VS=`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 iPos;layout(location=4) in vec4 iCol;
uniform int uMode;uniform float uPivot;uniform float uBob;out vec3 vPos;out vec3 vN;out vec3 vC;
void main(){vec3 p=aP,n=aN,col=aC.rgb;
 if(uMode==0){float s=aC.a;if(s>0.){float w=sin(uTime*1.6+p.x*.25+p.z*.17)*.6+sin(uTime*2.7+p.x*.61+p.y)*.3;w*=.5+uWind.z;p.x+=w*s*.35;p.z+=w*s*.22;}}
 else{float part=aC.a,spd=iCol.a;float ph=fract(sin(dot(iPos.xz,vec2(12.9898,78.233)))*43758.5453)*6.2832;
  if(part>.5&&part<1.5)col=iCol.rgb;float mv=min(spd,1.);
  if(part>1.5&&p.y<uPivot){float sg=part<2.5?1.:-1.;float a=sin(uTime*spd*4.2+ph)*.55*sg*mv;p.z+=(uPivot-p.y)*sin(a);}
  p.y+=abs(sin(uTime*spd*4.2+ph))*.06*mv+sin(uTime*1.3+ph)*uBob;
  float c=cos(iPos.w),s=sin(iPos.w);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iPos.xyz;n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);}
 vPos=p;vN=normalize(n);vC=col;gl_Position=uVP*vec4(p,1.);}`;
  const FS=SRC.bldFS.replace('else if(abs(N.y)<.3&&vC.r>vC.g*1.25&&vC.r>vC.b*1.4)','else if(false)');
  QR.VS=VS;QR.p=program(VS,FS,'qmQ');
  const mk=(data,max)=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=buf(data);
    gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.FLOAT,false,40,24);
    const o={vao,cnt:data.length/10};if(max){o.ib=buf(new Float32Array(max*8),gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);attr(3,o.ib,4,32,0,1);attr(4,o.ib,4,32,16,1)}
    gl.bindVertexArray(null);return o};
  yield;const st=mk(STAT.data);QR.vao=st.vao;QR.tiles=STAT.tiles;
  const defs={p0:[meshPerson(0),2400,.8],p1:[meshPerson(1),1400,.8],p2:[meshPerson(2),500,.8],donkey:[meshDonkey(),40,.75],camel:[meshCamel(),20,1.45],sedan:[meshSedan(),10,-1],
    bigM:[meshBoat(17,2.5,true,true),40,-5],big:[meshBoat(17,2.5,true,false),40,-5],small:[meshBoat(8,1.2,false,false),40,-5]};
  for(const k in defs){const[d,max,piv]=defs[k];const o=mk(d,max);const M=MESH[k];Object.assign(M,o,{piv,bob:piv===-5?.05:0,max,arr:M.arr});if(piv===-5)M.shape=XX.solid&&XX.solid.shape(d,10,null,'qm:'+k,true);yield}
  // 實體碰撞（12-solid.js）：房屋、城牆、虹橋、洞穴、棧橋＝場景三角面（會隨風擺的草叢布幔不收）；船＝會動的物體
  if(XX.solid){yield*XX.solid.addSoupG(STAT.data,10,o=>STAT.data[o+9]>.01||(HIDE&&STAT.rq[o/30|0]),'qingming',true);for(const a of AG)if(MESH[a.m]&&MESH[a.m].shape)XX.solid.addBody(MESH[a.m].shape,q=>{if(a.wx==null||!inLower())return false;q.x=a.wx;q.y=a.wy;q.z=a.wz;q.yaw=a.wyaw})}
  STAT={data:{length:STAT.data.length}};QR.ok=true}   // the vertex data is on the GPU and in the collider set now
// 每幀：鏡頭附近的分塊才畫（遠處的街坊交給霧）；人物只在玩家身處下界時更新
function step(){if(!QR.ok||QR.lastT===time)return;const dt=QR.lastT<0?0:Math.min(time-QR.lastT,.1);QR.lastT=time;updateAgents(dt)}
function draw(cam,farD,agents){if(!QR.ok)return 0;const p=QR.p;gl.useProgram(p);setCommon(p);gl.disable(gl.CULL_FACE);
  if(agents)step();
  gl.uniform1i(p.u('uMode'),0);gl.uniform1f(p.u('uBob'),0);gl.bindVertexArray(QR.vao);let n=0;
  for(const t of QR.tiles){if(Math.hypot(t.cx-cam[0],t.cz-cam[2])-t.r>farD)continue;if(!boxVisible(t.x0,t.y0-.5,t.z0,t.x1,t.y1+.5,t.z1))continue;const m=HIDE?t.keep:t.count;if(!m)continue;gl.drawArrays(gl.TRIANGLES,t.first,m);n++}
  if(agents){gl.uniform1i(p.u('uMode'),1);
    for(const k in MESH){const M=MESH[k];if(!M.n||!M.vao||(HIDE&&M.piv===-5))continue;gl.uniform1f(p.u('uPivot'),M.piv);gl.uniform1f(p.u('uBob'),M.bob||0);gl.bindVertexArray(M.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,M.cnt,M.n);n++}}
  gl.bindVertexArray(null);return n}
// 陰影：靜態分塊（近／中／遠三級）；人物、車船只進近、中兩級，且只取該級光柱內的個體
const SHI={};
function shadow(c,agents){if(!QR.ok)return;const p=QR.pD||(QR.pD=XX.depthProg(QR.VS,'qmShadow'));gl.useProgram(p);setCommon(p);gl.uniform1i(p.u('uMode'),0);gl.uniform1f(p.u('uBob'),0);gl.bindVertexArray(QR.vao);
  for(const t of QR.tiles){const hy=(t.y1-t.y0)*.5;if(!c.vis(t.cx,t.y0+hy,t.cz,Math.hypot(t.r,hy)))continue;const m=HIDE?t.keep:t.count;if(!m)continue;gl.drawArrays(gl.TRIANGLES,t.first,m);stats.draws++}
  if(!agents||c.i>1){gl.bindVertexArray(null);return}
  gl.uniform1i(p.u('uMode'),1);const a=c.i===0?20:55,a2=a*a;
  for(const k in MESH){const M=MESH[k];if(!M.n||!M.vao||!M.ib||(HIDE&&M.piv===-5))continue;let S0=SHI[k];
    if(!S0){S0=SHI[k]={arr:new Float32Array(Math.min(M.max,320)*8)};S0.ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,S0.ib);gl.bufferData(gl.ARRAY_BUFFER,S0.arr.byteLength,gl.DYNAMIC_DRAW)}
    const A=M.arr,B=S0.arr,mx=B.length/8,big=M.piv<-1||k==='sedan'?9:1.7;let n=0;
    for(let i=0;i<M.n&&n<mx;i++){const o=i*8,dx=A[o]-c.x,dz=A[o+2]-c.z;if(dx*dx+dz*dz>a2*4||!c.vis(A[o],A[o+1]+.9,A[o+2],big))continue;for(let j=0;j<8;j++)B[n*8+j]=A[o+j];n++}
    if(!n)continue;gl.uniform1f(p.u('uPivot'),M.piv);gl.uniform1f(p.u('uBob'),M.bob||0);gl.bindVertexArray(M.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,S0.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,B,0,n*8);gl.vertexAttribPointer(3,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(4,4,gl.FLOAT,false,32,16);
    gl.drawArraysInstanced(gl.TRIANGLES,0,M.cnt,n);stats.draws++;
    gl.bindBuffer(gl.ARRAY_BUFFER,M.ib);gl.vertexAttribPointer(3,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(4,4,gl.FLOAT,false,32,16)}
  gl.bindVertexArray(null)}
// 碰撞（本地座標）：o={x,y,z,vx,vz}，pr = 半徑
function collideL(o,pr){qcNear(o.x,o.z,b=>{if(b.top<o.y+.25||b.bot>o.y+1.7)return;const dx0=o.x-b.x,dz0=o.z-b.z;let lx=dx0*b.c-dz0*b.s,lz=dx0*b.s+dz0*b.c;
    const cx=clamp(lx,-b.hx,b.hx),cz=clamp(lz,-b.hz,b.hz),dx=lx-cx,dz=lz-cz,d=Math.hypot(dx,dz);if(d>=pr)return;
    if(d>1e-4){lx=cx+dx/d*pr;lz=cz+dz/d*pr}else{const pen=[lx+b.hx,b.hx-lx,lz+b.hz,b.hz-lz],m=Math.min(...pen),k=pen.indexOf(m);if(k===0)lx=-b.hx-pr;else if(k===1)lx=b.hx+pr;else if(k===2)lz=-b.hz-pr;else lz=b.hz+pr}
    o.x=b.x+lx*b.c+lz*b.s;o.z=b.z-lx*b.s+lz*b.c;o.hit=1})}
function blocked(x,z,y,pr){let hit=false;qcNear(x,z,b=>{if(hit||b.top<y+.25||b.bot>y+1.7)return;const dx0=x-b.x,dz0=z-b.z,lx=dx0*b.c-dz0*b.s,lz=dx0*b.s+dz0*b.c;if(Math.abs(lx)<b.hx+pr&&Math.abs(lz)<b.hz+pr)hit=true});return hit}
// 拆掉場景原來的東西（建構之後、頂點上 GPU 之前）：test(u, v, 種類) 為真的建物、碰撞盒、站立的人、三角面都不要。給 98-rsite-ground.js 等後來改建的場地
function dropOld(test){let n=0;const at=R=>R.k==='log'?[(R.A[0]+R.B[0])/2,(R.A[2]+R.B[2])/2]:R.k==='house'?[R.x,R.z]:R.k==='parasol'?[R.a[0],R.a[2]]:['gate','corner','moatbr','pagoda','temple','farm','derrick','house'].includes(R.k)?[R.a[0],R.a[1]]:[R.T[0],R.T[2]];
  for(let i=REC.length-1;i>=0;i--){const p=at(REC[i]);if(p[0]!==undefined&&test(p[0],p[1],REC[i].k)){REC.splice(i,1);n++}}
  const keep=b=>!test(b.x,b.z,'box');QC.list=QC.list.filter(keep);for(const[k,a]of QC.cells)QC.cells.set(k,a.filter(keep));
  for(let i=AG.length-1;i>=0;i--){const a=AG[i];if(!a.P&&!a.boat&&a.x!==undefined&&!MESHB[a.m]&&test(a.x,a.z,'folk'))AG.splice(i,1)}
  if(STAT&&STAT.rq){const D=STAT.data;for(let o=0;o<STAT.rq.length*30;o+=30){if(!test(OX-(D[o]+D[o+10]+D[o+20])/3,(D[o+2]+D[o+12]+D[o+22])/3-OZ,'tri'))continue;for(let k=0;k<3;k++){D[o+10+k]=D[o+20+k]=D[o+k]}STAT.rq[o/30]=1}}
  return n}
const MESHB={big:1,bigM:1,small:1};
return{dropOld,REC,VS:()=>QR.VS,step,build,initGL,draw,shadow,collideL,topAt,blocked,ROADS,RIVER,WALL,CITY:()=>({x0:WALL.w,x1:WALL.e,z0:WALL.n,z1:WALL.s}),AG:()=>AG,STAT:()=>STAT,SPOTS:()=>SPOTS,OCC,occKey,QC,
  meshes:()=>MESH,nTrees:()=>nTrees,distPath,samplePath,roadMask,wet};
})();

// =====================================================================================================
// 3. 建構：場景（QM）、洞穴地點、道路柵格、地形網格
// =====================================================================================================
let built = false;
try { QM.build(); built = true; } catch (e) { XX.logErr('qingming:build', e); }
const CPU_MS = Math.round(performance.now() - T0);   // grid + scene build, at load
for (const id in SPOTS_Q) {
  const s = SPOTS_Q[id]; if (s.cave == null) continue;
  const c = QCAVES.filter(q => q.kind === 0)[s.cave] || QCAVES[0];
  if (!c) { s.x = 200; s.z = -100; s.yaw = 0; continue; }
  s.x = c.mx - c.dx * 11; s.z = c.mz - c.dz * 11; s.yaw = Math.atan2(c.dx, c.dz); s.caveRef = c;
}
// road raster on the 2 m grid: distance to the nearest road minus its half-width (≤ 0 = on the road)
const RD = new Float32Array(GN * GN).fill(99);
if (built) for (const [P, w] of QM.ROADS) {
  const p = P.pts, ext = w + 4;
  for (let s = 0; s < p.length - 1; s++) {
    const ax = p[s][0], az = p[s][1], bx = p[s + 1][0], bz = p[s + 1][1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - ext + LH) / 2)), i1 = Math.min(GN - 1, Math.ceil((Math.max(ax, bx) + ext + LH) / 2));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - ext + LH) / 2)), j1 = Math.min(GN - 1, Math.ceil((Math.max(az, bz) + ext + LH) / 2));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = -LH + i * 2, z = -LH + j * 2; let t = ((x - ax) * dx + (z - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t) - w, k = j * GN + i; if (d < RD[k]) RD[k] = d;
    }
  }
}
// 場景與道路都定案之後才改地形的地方（XX.qmLate，見 98-qz-ziyun-ground.js）
const LATE = [];
const LG = { deck: new Map(), Hq, GN, LH, QTREES, QROCKS, OCC: QM.OCC, occKey: QM.occKey, hq, RD, drop: QM.dropOld };
for (const L of XX.qmLate || []) try { if (built) L.shape(LG); if (L.spot) Object.assign(SPOTS_Q[L.id], L.spot); LATE.push(L); } catch (e) { XX.logErr('qingming:late ' + L.id, e); }
// 看得見的地面 Vq：與 Hq 相同，只有開放世界的洞穴上方不同（Hq = 洞底，Vq = 洞頂上的山；HOLE = 洞口處不畫的方格）
const Vq = LG.deck.size ? Float32Array.from(Hq) : Hq, HOLE = LG.hole || new Set(); for (const [k, h] of LG.deck) Vq[k] = h;
const hv = (x, z) => { const tx = clamp((x + LH) / 2, 0, GN - 1.001), tz = clamp((z + LH) / 2, 0, GN - 1.001), i = tx | 0, j = tz | 0, fx = tx - i, fz = tz - j, k = j * GN + i; return lerp(lerp(Vq[k], Vq[k + 1], fx), lerp(Vq[k + GN], Vq[k + GN + 1], fx), fz); };
const lateAt = (x, z) => { for (const L of LATE) if (x > L.x0 && x < L.x1 && z > L.z0 && z < L.z1) return L; return null; };
const hsh = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mixc = (a, b, t) => t <= 0 ? a : t >= 1 ? b : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const FIELD = [[.70, .62, .36], [.44, .56, .27], [.56, .47, .33], [.74, .68, .34], [.50, .58, .30], [.62, .55, .34]];
const CITYR = { x0: QMOAT.x0 + 6, x1: QMOAT.x1 - 6, z0: QMOAT.z0 + 6, z1: QMOAT.z1 - 6 };
const PAVED = { qz_ziyun: 1, qz_talisman_peak: 1, qz_qinglan: 1, qz_arena_island: 1, qz_blood_altar: 1, qz_east_sea: 1 };
// field strips 10 x 28 m, their borders a little crooked: [u, distance from the middle line in strips, hash of the strip]
function fieldAt(x, z) { const u = x * .8 + z * .6 + perlin(x * .045 + 3, z * .045) * 2.2, v = -x * .6 + z * .8 + perlin(x * .05, z * .05 + 9) * 2.6, fi = Math.floor(u / 10), fj = Math.floor(v / 28); return [u, Math.min(Math.abs(u / 10 - fi - .5), Math.abs(v / 28 - fj - .5)), hsh(fi, fj)]; }
function groundCol(x, z, h, ny, k) {
  const n1 = fbm(x * .028, z * .028, 2), n2 = perlin(x * .19, z * .19);
  let c = mixc([.40, .50, .27], [.53, .57, .31], .5 + .55 * n1 + .15 * n2);
  const rural = sstep(130, 230, x) * (1 - sstep(QG + 2.5, QG + 6, h));
  if (rural > 0) {   // 東郊田野：斜向的長條田塊
    const [u, edge, r] = fieldAt(x, z);
    let f = FIELD[(r * FIELD.length) | 0]; f = mixc(f, [f[0] * .84, f[1] * .84, f[2] * .82], .5 + .5 * n2);
    c = mixc(c, f, rural * (r < .88 ? 1 : 0) * sstep(.5, .44, edge));
  }
  if (x > CITYR.x0 && x < CITYR.x1 && z > CITYR.z0 && z < CITYR.z1) c = mixc(c, [.60, .54, .43], .8 + .1 * n2);
  else if (Math.abs(x) < 150 && Math.abs(z - 26) < 90) c = mixc(c, [.56, .52, .40], .35);
  const rd = RD[k]; if (rd < 1.4) c = mixc(c, [.64 + .03 * n2, .56, .42], 1 - sstep(-.5, 1.4, rd));
  if (quarryE(x, z) < 1.08) c = mixc(c, [.62, .58, .52], .85);
  const hh = h - QG;
  c = mixc(c, [.27, .37, .27], sstep(10, 34, hh) * .7);                      // 山林
  c = mixc(c, [.52, .50, .47], sstep(95, 135, hh) * .8);                     // 高處岩頂
  c = mixc(c, [.50, .47, .42], sstep(.30, .52, 1 - ny));                     // 陡坡岩面
  c = mixc(c, [.47, .42, .33], sstep(QG - .4, QG - 2.2, h) + 0);             // 河岸
  if (h < 0) c = mixc(c, [.30, .30, .25], sstep(0, -1.2, h));
  for (const id in SPOTS_Q) { const s = SPOTS_Q[id], p = s.padRef; if (!p || p.rect) continue; const d = Math.hypot(x - p.x, z - p.z) - p.r;
    if (d < 2) c = mixc(c, PAVED[id] ? [.62, .60, .55] : [.58, .52, .42], sstep(2, -1, d) * (PAVED[id] ? .9 : .6)); }
  const late = lateAt(x, z); if (late) c = late.col(x, z, h, ny, c);
  return c;
}
const TQ = 32, NT = 16, TV = TQ + 1;      // 16 × 16 tiles of 64 m, 2 m quads
let TER = null;
function* buildTerrain() {
  const vPer = TV * TV + 4 * TV, nv = NT * NT * vPer, V = new Float32Array(nv * 10);
  const fineN = TQ * TQ * 6 + 4 * TQ * 6, coarseN = (TQ / 2) * (TQ / 2) * 6 + 4 * (TQ / 2) * 6;
  const I = new Uint32Array(NT * NT * (fineN + coarseN)); let ip = 0;
  const tiles = [];
  const nrm = (i, j) => { const a = Vq[j * GN + Math.max(i - 1, 0)], b = Vq[j * GN + Math.min(i + 1, GN - 1)], c = Vq[Math.max(j - 1, 0) * GN + i], d = Vq[Math.min(j + 1, GN - 1) * GN + i];
    const nx = (a - b), nz = (c - d), ny = 4, l = Math.hypot(nx, ny, nz); return [nx / l, ny / l, nz / l]; };
  const CC = new Float32Array(GN * GN * 3);
  for (let j = 0; j < GN; j++) { if (!(j & 15)) yield; for (let i = 0; i < GN; i++) { const k = j * GN + i, n = nrm(i, j), c = groundCol(-LH + i * 2, -LH + j * 2, Vq[k], n[1], k); CC[k * 3] = c[0]; CC[k * 3 + 1] = c[1]; CC[k * 3 + 2] = c[2]; } }
  for (let tj = 0; tj < NT; tj++) for (let ti = 0; ti < NT; ti++) { if (!(ti & 7)) yield;
    const base = (tj * NT + ti) * vPer; let y0 = 1e9, y1 = -1e9;
    const put = (v, i, j, dy) => { const k = j * GN + i, n = nrm(i, j), o = v * 10, y = Vq[k] + dy; V[o] = OX - (-LH + i * 2); V[o + 1] = y + OY; V[o + 2] = -LH + j * 2 + OZ;
      V[o + 3] = -n[0]; V[o + 4] = n[1]; V[o + 5] = n[2]; const sk = dy < 0 ? .78 : 1; V[o + 6] = CC[k * 3] * sk; V[o + 7] = CC[k * 3 + 1] * sk; V[o + 8] = CC[k * 3 + 2] * sk; V[o + 9] = 0;
      y0 = Math.min(y0, y + OY); y1 = Math.max(y1, y + OY); };
    for (let b = 0; b < TV; b++) for (let a = 0; a < TV; a++) put(base + b * TV + a, ti * TQ + a, tj * TQ + b, 0);
    // skirts: N, S, W, E (deeper on the plain's outer border)
    const sk = [[0, -1], [TQ, 1], [0, -1], [TQ, 1]];
    for (let e = 0; e < 4; e++) for (let q = 0; q < TV; q++) {
      const a = e < 2 ? q : sk[e][0], b = e < 2 ? sk[e][0] : q, i = ti * TQ + a, j = tj * TQ + b;
      const border = (e === 0 && tj === 0) || (e === 1 && tj === NT - 1) || (e === 2 && ti === 0) || (e === 3 && ti === NT - 1);
      put(base + TV * TV + e * TV + q, i, j, border ? -150 : -3);
    }
    const idx = (a, b) => base + b * TV + a, skI = (e, q) => base + TV * TV + e * TV + q;
    const emit = st => { const i0 = ip, n = TQ / st;
      for (let b = 0; b < TQ; b += st) for (let a = 0; a < TQ; a += st) { if (HOLE.size && HOLE.has((tj * TQ + b) * GN + ti * TQ + a)) continue; const A = idx(a, b), B = idx(a + st, b), C = idx(a + st, b + st), D = idx(a, b + st); I[ip++] = A; I[ip++] = D; I[ip++] = C; I[ip++] = A; I[ip++] = C; I[ip++] = B; }
      for (let q = 0; q < TQ; q += st) {
        let A = idx(q, 0), B = idx(q + st, 0), C = skI(0, q + st), D = skI(0, q); I[ip++] = A; I[ip++] = B; I[ip++] = C; I[ip++] = A; I[ip++] = C; I[ip++] = D;
        A = idx(q, TQ); B = idx(q + st, TQ); C = skI(1, q + st); D = skI(1, q); I[ip++] = A; I[ip++] = C; I[ip++] = B; I[ip++] = A; I[ip++] = D; I[ip++] = C;
        A = idx(0, q); B = idx(0, q + st); C = skI(2, q + st); D = skI(2, q); I[ip++] = A; I[ip++] = C; I[ip++] = B; I[ip++] = A; I[ip++] = D; I[ip++] = C;
        A = idx(TQ, q); B = idx(TQ, q + st); C = skI(3, q + st); D = skI(3, q); I[ip++] = A; I[ip++] = B; I[ip++] = C; I[ip++] = A; I[ip++] = C; I[ip++] = D;
      }
      return [i0, ip - i0]; };
    const f = emit(1), c = emit(2);
    const cx = OX - (-LH + (ti + .5) * TQ * 2), cz = OZ - LH + (tj + .5) * TQ * 2;
    tiles.push({ f, c, cx, cz, r: TQ * 1.42, x0: cx - TQ, x1: cx + TQ, z0: cz - TQ, z1: cz + TQ, y0: y0, y1: y1 });
  }
  CCOL = CC; TER = { V, I, tiles, n: ip };
}

// =====================================================================================================
// 4. GL：地形、水面、場景
// =====================================================================================================
const G = { ok: false, ter: null, water: null, stats: { tiles: 0, scene: 0 } };
// 地面、草、花、水全部用仙山那一套著色器（engine.html 的 terrain / blade / flower / water）：這裡只提供青州的高度、植被、道路與地面顏色四張圖（WO）
const TER_VS = `layout(location=0) in vec3 aP;out vec3 vPos;void main(){vPos=aP;gl_Position=uVP*vec4(aP,1.);}`;
let CCOL = null;      // ground colours on the 2 m grid (buildTerrain)
function* groundGrids() {
  const n = N, h = new Float32Array(n * n), m = new Uint8Array(n * n * 4), pt = new Uint8Array(n * n * 4), AO = new Float32Array(n * n), c0 = [0, 0, 0];
  for (const t of QTREES) { const R = (t.type === 0 ? 4.6 : 2.9) * t.s, ci = (LH - t.x) / 2, cj = (t.z + LH) / 2, rr = R / 2;
    for (let j = Math.max(0, Math.floor(cj - rr)); j <= Math.min(n - 1, Math.ceil(cj + rr)); j++) for (let i = Math.max(0, Math.floor(ci - rr)); i <= Math.min(n - 1, Math.ceil(ci + rr)); i++) { const d = Math.hypot(i - ci, j - cj) * 2, v = (1 - sstep(.5, R, d)) * 95; if (v > AO[j * n + i]) AO[j * n + i] = v; } }
  const GR = new Float32Array(n * n);   // [XX terra] where the hill trees stand in groups: scrub and litter lie between them, bare soil and rock stay outside
  for (const t of QTREES) { if (t.type !== 2) continue; const R = 9 + 4 * t.s, ci = (LH - t.x) / 2, cj = (t.z + LH) / 2, rr = R / 2;
    for (let j = Math.max(0, Math.floor(cj - rr)); j <= Math.min(n - 1, Math.ceil(cj + rr)); j++) for (let i = Math.max(0, Math.floor(ci - rr)); i <= Math.min(n - 1, Math.ceil(ci + rr)); i++) { const v = 1 - ((i - ci) * (i - ci) + (j - cj) * (j - cj)) / (rr * rr); if (v > 0) GR[j * n + i] += v * v; } }
  const SCRUB = [.33, .355, .215];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (!i && !(j & 7)) yield;
    const k = j * n + i, gi = Math.min(GN - 1, n - i), q = j * GN + gi, x = -LH + gi * 2, z = -LH + j * 2, y = Vq[q], o = k * 4; h[k] = y + OY;
    const a = Vq[j * GN + Math.max(gi - 1, 0)], b = Vq[j * GN + Math.min(gi + 1, GN - 1)], c = Vq[Math.max(j - 1, 0) * GN + gi], d = Vq[Math.min(j + 1, GN - 1) * GN + gi], sl = Math.hypot(a - b, c - d) / 4;
    const city = x > CITYR.x0 && x < CITYR.x1 && z > CITYR.z0 && z < CITYR.z1, rd = RD[q], n1 = fbm(x * .03 + 7, z * .03, 2), n2 = perlin(x * .11, z * .11 + 3);
    // weight of the painted colour (what is not meadow or rock)
    let w = 0, mk = false, g = sstep(.62, .40, sl) * sstep(.15, .9, y);                       // g: grass density
    const rural = sstep(130, 230, x) * (1 - sstep(QG + 2.5, QG + 6, y));
    if (rural > 0) { const [u, ed, rr] = fieldAt(x, z);
      if (rr < .88) { const f = rural * sstep(.5, .37, ed), crop = ((rr * FIELD.length) | 0) % 6; w = Math.max(w, f * .85); g *= 1 - f * (crop === 1 || crop === 4 ? .35 : crop === 0 || crop === 3 ? .55 : .97); } }
    if (city) { w = Math.max(w, .9); g *= .10 + .25 * sstep(.15, .5, n1 + n2 * .4); }
    else if (Math.abs(x) < 150 && Math.abs(z - 26) < 90) { w = Math.max(w, .35 * sstep(-.2, .3, n2)); g *= .55; }
    if (quarryE(x, z) < 1.08) { w = Math.max(w, .85); g *= .12; }
    for (const id in SPOTS_Q) { const p = SPOTS_Q[id].padRef; if (!p) continue; if (p.rect) { const R = p.rect; if (x > R[0] - 1 && x < R[2] + 1 && z > R[1] - 1 && z < R[3] + 1) { mk = true; w = 0; } continue; } const e = Math.hypot(x - p.x, z - p.z) - p.r; if (e < 2) { const f = sstep(2, -1, e); w = Math.max(w, f * (PAVED[id] ? .95 : .7)); g *= 1 - f; } }
    if (y < .5) w = Math.max(w, sstep(.5, 0, y) * .6);
    const occ = QM.OCC.has(QM.occKey(x, z)); if (mk) g = .8; else if (occ) g *= .25;   /* the market's paving and houses are cut out by XX.grassCut */                                         // under and around houses, stalls, rocks
    let cv = 0; if (z < -90) for (const cc of QCAVES) { if (cc.kind === 1) continue; const rx = x - cc.mx, rz = z - cc.mz, u = rx * cc.dx + rz * cc.dz - cc.ur, v = Math.abs(rx * cc.dz - rz * cc.dx) - cc.w / 2; if (u > -4 && u < cc.L + 3 - cc.ur && v < 3) cv = Math.max(cv, sstep(-4, 5, u) * (1 - sstep(1.2, 3, v))); }      // under the roof of a cave: no grass, gravel, no sky light
    if (cv > 0) { g *= 1 - Math.min(1, cv * 2.2); w = Math.max(w, Math.min(.92, cv * 2)); }
    const hh = y - QG; g *= .55 + .45 * sstep(-.35, .3, n1) ; g *= 1 - .55 * sstep(20, 60, hh); g *= 1 - .75 * AO[k] / 95 * .5;
    m[o] = clamp(g, 0, 1) * 255; m[o + 1] = clamp(g * sstep(.12, .42, n2 + n1 * .5) * (rural > .5 ? .35 : .8), 0, 1) * 255; m[o + 2] = clamp(.35 + n1 * .9 + (rural > 0 ? .1 : 0), 0, 1) * 255; m[o + 3] = Math.max(AO[k], occ ? 60 : 0, cv * 255);
    if (cv > .3) { CCOL[q * 3] = .40; CCOL[q * 3 + 1] = .39; CCOL[q * 3 + 2] = .375; }
    let c0r = CCOL[q * 3], c1r = CCOL[q * 3 + 1], c2r = CCOL[q * 3 + 2];
    { const e = quarryE(x, z); if (e >= 1.04 && e < 1.24 && !mk && !occ && cv < .1) { const v = .85 * (1 - sstep(1.04, 1.24, e)); if (v > w) { w = v; [c0r, c1r, c2r] = mixc([.62, .58, .52], [.27, .37, .27], sstep(10, 34, hh) * .7); } } }   // the waste thins out downhill, in the tone groundCol gives the quarry (low shows it as it is)
    if (hh > 4 && w < .3 && !mk && !occ && cv < .1) { const v = sstep(4, 11, hh) * clamp(1 - Math.exp(-1.5 * GR[k]) + .75 * sstep(.02, .42, fbm(x * .014 + 3, z * .014, 3) + n2 * .22) - .12, 0, .95); if (v > w) { w = v; c0r = SCRUB[0]; c1r = SCRUB[1]; c2r = SCRUB[2]; } }
    const late = lateAt(x, z); if (late) { const q0 = m[o] / 255, L = late.grid(x, z, sl, q0, w, c0r, c1r, c2r); if (L.g !== q0) { m[o + 1] = Math.min(m[o + 1], L.g * 90); m[o] = L.g * 255; } w = L.w; c0r = L.r; c1r = L.gr; c2r = L.b; }
    pt[o] = clamp(c0r * w, 0, 1) * 255; pt[o + 1] = clamp(c1r * w, 0, 1) * 255; pt[o + 2] = clamp(c2r * w, 0, 1) * 255; pt[o + 3] = w * 255;
  }
  // roads, 1 m grid: signed distance (0 = centre … RHW = edge) and surface (1 stone flags in town and on the main street, 1.001 packed earth in the country)
  const rt = new Float32Array(RN * RN * 2);
  for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) { if (!i && !(j & 63)) yield;
    const x = LH - i, z = -LH + j, gx = clamp((x + LH) / 2, 0, GN - 1.001), gz = clamp((z + LH) / 2, 0, GN - 1.001), a = Math.floor(gx), b = Math.floor(gz), u = gx - a, v = gz - b, q = b * GN + a;
    const d = (RD[q] * (1 - u) + RD[q + 1] * u) * (1 - v) + (RD[q + GN] * (1 - u) + RD[q + GN + 1] * u) * v, o = (j * RN + i) * 2;
    rt[o] = d > 60 ? 99 : Math.max(0, d + RHW); rt[o + 1] = x > QMOAT.x0 - 4 && x < QMOAT.x1 + 12 && z > QMOAT.z0 - 4 && z < QMOAT.z1 + 12 ? 1 : 1.0012;
  } yield;
  WO.h = XX.makeTex(n, n, gl.R32F, gl.RED, gl.FLOAT, h, gl.NEAREST); WO.m = XX.makeTex(n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, m, gl.LINEAR);
  WO.r = XX.makeTex(RN, RN, gl.RG32F, gl.RG, gl.FLOAT, rt, gl.NEAREST); WO.paint = XX.makeTex(n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, pt, gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0 + 18); gl.bindTexture(gl.TEXTURE_2D, WO.paint); gl.activeTexture(gl.TEXTURE0);
  WO.H = h; WO.M = m; WO.P = pt; WO.x = OX; WO.y = OY; WO.z = OZ; WO.cy = CYW + 6; WO.ready = true; CCOL = null;
}
function* initGL() {
  yield* QM.initGL(); yield;
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const b = buf(TER.V); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, TER.I, gl.STATIC_DRAW); TER.V = TER.I = null;
  gl.bindVertexArray(null);
  G.ter = { vao }; yield;
  yield* groundGrids();
  G.ok = true;
}
// ground programs of the plain: the short one (09-lite.js) at low and on the governor's last rungs; the engine's old terrain shader only stands in where the full one is missing
let pOld = null, pLite = null, wLite = null; const LT = [XL.groundVS(TER_VS), XL.groundFS()];
(XX.warm = XX.warm || []).push(low => [low ? LT : [...LT, true]]);
const terProg = () => pOld || (pOld = program(TER_VS, SRC.terrainFS, 'qmTer'));
function terLite(refl) { if (pLite === 0 || !XL.on()) return null; if (pLite) return pLite; if (qName !== 'low') { wLite = wLite || progLate(LT[0], LT[1]); if (!wLite()) return null; } try { return pLite = program(LT[0], LT[1], 'qmLite'); } catch (e) { pLite = 0; XX.logErr('qingming:lite', e); return null; } }
const camLow = () => S.cam && S.cam.pos && S.cam.pos[1] < CYW + 6;
function drawLower(refl) {
  if (!G.ok || !camLow() || !WO.low) return;
  const cam = S.cam.pos, P = S.player, here = P && inPlain(P.x, P.z) && P.y < CYW;
  // buildings, bridge, walls, boats, people
  if (XX.qzBuild && XX.qzBuild.draw) XX.qzBuild.draw(cam, here ? 900 : 700, here, refl);   // [qzbuild] after QM.draw's agents would be one frame late for boats: same positions, drawn here
  G.stats.scene = QM.draw(cam, here ? 900 : 700, here);
  // terrain: after the buildings — most of it is behind them and it is the dearest shader here
  const t = G.ter; if (!refl) gpm(11); const lp = terLite(refl), xt = !lp && window.XT_terProg ? XT_terProg(refl) : null; if (xt) gl.uniform4f(xt.u('uXT'), 0, 0, 1, refl ? 0 : XT_inset()); else { const p = lp || terProg(); gl.useProgram(p); setCommon(p); } gl.disable(gl.CULL_FACE);   // [XX terra] 07-terra.js at med and better, 09-lite.js at low and on the light rungs
  gl.bindVertexArray(t.vao); let n = 0;
  for (const tl of TER.tiles) {
    const d = Math.hypot(tl.cx - cam[0], tl.cz - cam[2]) - tl.r; if (d > 1500) continue;
    if (!boxVisible(tl.x0, tl.y0 - 1, tl.z0, tl.x1, tl.y1 + 1, tl.z1)) continue; if (!refl && d > 60 && XX.qzKit && XX.qzKit.veil && XX.qzKit.veil(tl, cam)) continue;
    const r = d < 230 ? tl.f : tl.c; gl.drawElements(gl.TRIANGLES, r[1], gl.UNSIGNED_INT, r[0] * 4); n++;
  }
  G.stats.tiles = n; if (!refl) gpm(2);
  // the water itself is the engine's (waterFS), drawn after the opaque scene is resolved
}
drawLower.label = 'qingming:draw';
// [perf] the houses of the plain are drawn before trees and grass (XX.drawOcc); drawLower then only adds the boats
function occLower(refl) { if (refl || !G.ok || !camLow() || !WO.low || !XX.qzBuild || !XX.qzBuild.occ) return; const P = S.player, here = P && inPlain(P.x, P.z) && P.y < CYW; XX.qzBuild.occ(S.cam.pos, here ? 900 : 700); }
occLower.label = 'qingming:occ';
function shadowLower(c) { if (!G.ok || !camLow()) return; const P = S.player, on = P && inPlain(P.x, P.z) && P.y < CYW; if (XX.qzBuild && XX.qzBuild.shadow) XX.qzBuild.shadow(c, on); QM.shadow(c, on); }
shadowLower.label = 'qingming:shadow';
// the plain's height field for the engine's long terrain shadows (mirrored east–west like the mesh)
function shadowHills() {
  if (!XX.shadowTerrain) return; let y0 = 1e9, y1 = -1e9; const D = new Float32Array(GN * GN);
  for (let i = 0; i < D.length; i++) { const h = D[i] = Vq[i] + OY; if (h < y0) y0 = h; if (h > y1) y1 = h; }
  const tex = XX.makeTex(GN, GN, gl.R32F, gl.RED, gl.FLOAT, D, gl.NEAREST);
  XX.shadowTerrain.push({ in: (x, y, z) => y < CYW + 6 && inPlain(x, z), tex, n: GN, x0: OX + LH, z0: -LH + OZ, sx: -2, sz: 2, rect: [PX0, PZ0, LH * 2, LH * 2], y0, y1 });
}

// =====================================================================================================
// 5. 接入遊戲：地面高度、水面、移動範圍、碰撞、樹木、雲下光線、區域
// =====================================================================================================
const local = (x, z) => ({ u: OX - x, v: z - OZ });
const world = (u, v) => ({ x: OX - u, z: v + OZ, y: qHAt(u, v) + OY });
const hLocal = (u, v) => qHAt(u, v);
{ const h0 = hAt; hAt = function (x, z) { return inPlain(x, z) ? qHAt(OX - x, z - OZ) + OY : h0(x, z); }; hAt.qingming = true; hAt.base = h0; }
{ const w0 = waterH; waterH = function (x, z) { if (inPlain(x, z)) { const u = OX - x, v = z - OZ; return (qmDeck(u, v) < -1e8 && hq(u, v) < -.05) ? OY : -1e3; } return w0(x, z); }; }
const inLower = () => { const P = S.player; return !!P && inPlain(P.x, P.z) && P.y < CYW - 4; };
if (W) { W.lowerAt = inPlain; W.lower = { O: { x: OX, y: OY, z: OZ }, rect: { x0: PX0, x1: PX1, z0: PZ0, z1: PZ1 } }; }
// 站在城牆、虹橋、屋頂之上（原場景的碰撞盒頂面）
XX.groundFns.push(Object.assign(function qmGround(x, z, curY) { if (!inPlain(x, z) || curY > CYW || (XX.solid && XX.solid.active)) return null; const t = QM.topAt(OX - x, z - OZ, curY - OY); return t > -1e8 ? t + OY : null; }, { label: 'qingming:ground' }));
const TREE0 = { n: -1, on: false }, QROCKW = [];   // QROCKW：同一批物件重複使用，探礦冷卻與擊碎狀態才留得住
function treesIn(on) {
  if (on === TREE0.on) return;
  if (!QROCKW.length) for (const k of QROCKS) QROCKW.push({ x: OX - k.x, z: k.z + OZ, y: k.y + OY, r: k.r, sy: k.sy, seed: k.seed, rot: k.rot, qm: 1 });
  if (on) for (const k of QROCKW) rocks.push(k); else for (let i = rocks.length - 1; i >= 0; i--) if (rocks[i].qm) rocks.splice(i, 1);
  HIT.ver++;
  if (on) { TREE0.n = trees.length; for (const t of QTREES) trees.push({ x: OX - t.x, z: t.z + OZ, y: t.y + OY, s: t.s, seed: t.seed, rot: t.rot, type: t.type, lx: t.lx, lz: t.lz, qm: 1 }); }
  else if (TREE0.n >= 0) { trees.length = TREE0.n; }
  TREE0.on = on;
}
const LOW = { k: 0 };
XX.tick.push(Object.assign(function qmTick(dt) {
  const P = S.player; if (!P) return;
  const inP = inPlain(P.x, P.z), low = inP && P.y < CYW - 4;
  // 移動範圍：在下界時鎖在平原內；其餘時候是仙山 ∪ 平原
  if (typeof XB === 'object' && XB) {
    if (low) { XB.x0 = PX0 + 2; XB.x1 = PX1 - 2; XB.z0 = PZ0 + 2; XB.z1 = PZ1 - 2; }
    else { XB.x0 = -HALF; XB.x1 = PX1 - 2; XB.z0 = -HALF; XB.z1 = PZ1 - 2; }
  }
  treesIn(!!(S.cam && S.cam.pos && S.cam.pos[1] < CYW + 6 && inPlain(S.cam.pos[0], S.cam.pos[2])));
  if (low && built && !(XX.solid && XX.solid.on)) { const o = { x: OX - P.x, y: P.y - OY, z: P.z - OZ }; QM.collideL(o, .34); if (o.hit) { P.x = OX - o.x; P.z = o.z + OZ; P.vx *= .6; P.vz *= .6; } }
  const lk = S.cam && S.cam.pos ? clamp((CYW - 18 - S.cam.pos[1]) / 16, 0, 1) : 0; if (lk === 1 && LOW.k < .05) LOW.k = 1;   // [XX sky] teleported down: no fade through the valley mist
  LOW.k += (lk - LOW.k) * (1 - Math.exp(-dt * 3));
}, { label: 'qingming:tick' }));
// 雲下：天光較暗、偏冷，霧較濃
{ const prev = window.XX_light; window.XX_light = function qmLight(L) { if (typeof prev === 'function') prev(L); const k = LOW.k; if (k <= .001) return;
  const sc = (a, m) => { if (a && a.length >= 3) { a[0] *= m[0]; a[1] *= m[1]; a[2] *= m[2]; } };
  sc(L.sun, [1 - .10 * k, 1 - .10 * k, 1 - .08 * k]); { const u = 1 + .28 * k * (L.night || 0); sc(L.amb, [u - .04 * k, u, u + .03 * k]); } sc(L.horSun, [1 - .3 * k, 1 - .3 * k, 1 - .25 * k]);
  L.fogK = (L.fogK || 1) * (1 + .12 * k);
  if (L.xa && L.xa.length >= 3) { L.xa[0] = L.xa[0] + (OY - 28 - L.xa[0]) * k; L.xa[1] *= 1 - .4 * k; }   // the mist layer that rests on the cloud sea rests on the plain instead
}; }
// 區域：整片平原（青州）、青州城（安全）
const ZW = W && W.zones;
if (ZW) {
  ZW.push({ id: 'qz_plain', name: '青州', kind: 'scenic', x0: PX0, z0: PZ0, x1: PX1, z1: PZ1, noSpawn: true, prio: 0, qm: true });
  ZW.push({ id: 'qz_cityzone', name: '青州城', kind: 'town', x0: OX - QMOAT.x1 - 6, z0: QMOAT.z0 + OZ - 6, x1: OX - QMOAT.x0 + 6, z1: QMOAT.z1 + OZ + 6, lv: [1, 1], safe: true, noSpawn: true, prio: 6, qm: true });
}
XX.onReady(function qmInit() {
  XX.draw.push(drawLower); if (XX.drawOcc) XX.drawOcc.push(occLower); if (XX.drawShadow) XX.drawShadow.push(shadowLower);
  later = laterWork(); const slice = () => { if (!later) return; prepare(6); requestAnimationFrame(slice); }; requestAnimationFrame(slice);
}, 'qingming');
// [boot] Nothing of the plain can be seen or walked on from the mountain, so its meshes, maps and colliders are made after the loading screen, 6 ms a frame
// (about three seconds, mostly behind the title menu). Whoever goes there earlier — XX.teleport, or falling below the clouds — gets the rest at once.
let later = null;
function* laterWork() {
  if (XX.water && XX.water.flow) XX.water.flow(0); yield;   // the mountain's canals: the first look at water asked for them in the middle of a frame
  try { yield* buildTerrain(); } catch (e) { XX.logErr('qingming:terrain', e); return; } yield;
  try { yield* initGL(); } catch (e) { XX.logErr('qingming:gl', e); return; } yield;
  try { shadowHills(); } catch (e) { XX.logErr('qingming:hills', e); } yield;
  // what its first frame asks for: overview map, wall skin, river current, the houses round the gate most people arrive at
  try {
    yield* mapSteps(); yield; if (XX.cliff && XX.cliff.prepare) yield* XX.cliff.prepare(1); yield; if (XX.water && XX.water.flow) XX.water.flow(1); yield;
    const K = XX.qzKit, a = spot('qz_market'); if (K && K.on && a) for (let k = 0; k < 400; k++) { K.stream([a.x, a.y + 3, a.z], 3); if (!K.pending) break; yield; }
  } catch (e) { XX.logErr('qingming:warm', e); }
}
function prepare(ms) { const t0 = performance.now(); let d = false; while (later && !d && (ms == null || performance.now() - t0 < ms)) d = later.next().done; G.buildMs = (G.buildMs || 0) + performance.now() - t0; if (d) { later = null; G.buildMs = Math.round(G.buildMs); } }
{ const tp = XX.teleport; XX.teleport = function (x, z) { if (later && inPlain(x, z)) prepare(); return tp.apply(this, arguments); }; }
XX.tick.push(function qmPrepare() { if (later && ((S.player && S.player.y < CYW + 10) || S.cam.pos[1] < CYW + 10)) prepare(); });

// 俯瞰圖（小地圖／大地圖用）：方向與遊戲小地圖一致（世界 +x 在左、+z 在上），像素 (i,j) ↔ 世界 (PX1 − i/k, PZ1 − j/k)
let MAPL = null;
function mapLayer() { if (!MAPL) for (const g = mapSteps(); !g.next().done;); return MAPL; }
function* mapSteps() {
  if (MAPL) return;
  const n = 512, k = n / (2 * LH), cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d'), img = g.createImageData(n, n), d = img.data;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (!i && !(j & 15)) yield;
    const x = PX1 - (i + .5) / k, z = PZ1 - (j + .5) / k, u = OX - x, v = z - OZ, h = hv(u, v), o = (j * n + i) * 4;
    const gi = clamp(Math.round((u + LH) / 2), 0, GN - 1), gj = clamp(Math.round((v + LH) / 2), 0, GN - 1);
    let c;
    if (h < -.05 && qmDeck(u, v) < -1e8) c = [.46, .66, .69];
    else {
      const e = 2, sx = hv(u + e, v) - hv(u - e, v), sz = hv(u, v + e) - hv(u, v - e), ny = 1 / Math.hypot(sx / (2 * e), 1, sz / (2 * e));
      c = groundCol(u, v, h, ny, gj * GN + gi);
      const shade = clamp(1 + (sx - sz) * .06, .72, 1.18); c = [c[0] * shade, c[1] * shade, c[2] * shade];
      if (QM.OCC.has(QM.occKey(u, v)) && Math.abs(u) < 480 && Math.abs(v) < 400 && h < QG + 6) c = mixc(c, [.45, .38, .32], .45);
    }
    d[o] = clamp(c[0] * 255, 0, 255); d[o + 1] = clamp(c[1] * 255, 0, 255); d[o + 2] = clamp(c[2] * 255, 0, 255); d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  MAPL = { cv, k, x0: PX0, x1: PX1, z0: PZ0, z1: PZ1 };
}
// spot → world placement (for travel / objectives)
function spot(id) { const s = SPOTS_Q[id]; if (!s) return null; const y = qHAt(s.x, s.z) + OY; return { id, name: s.name, x: OX - s.x, z: s.z + OZ, y, yaw: -(s.yaw || 0), r: s.r || 40, safe: !!s.safe, pad: s.padRef || null, arrive: s.arrive || null, arena: s.arena || null, avoid: s.avoid || null, local: { x: s.x, z: s.z } }; }
XX.qingming = {
  O: { x: OX, y: OY, z: OZ }, rect: { x0: PX0, x1: PX1, z0: PZ0, z1: PZ1 }, cloudY: CYW,
  inPlain, inLower, local, world, h: hLocal, hq, hv, dropOld: QM.dropOld, spot, spots: SPOTS_Q, pads: PADS, addPad, QM, rec: QM.REC, waterAt: (x, z) => waterH(x, z) > -900,   // 旱地回 -1e3，下界水面是 OY（-175）
  occupied: (x, z) => QM.OCC.has(QM.occKey(OX - x, z - OZ)), road: (x, z) => { const u = OX - x, v = z - OZ, i = clamp(Math.round((u + LH) / 2), 0, GN - 1), j = clamp(Math.round((v + LH) / 2), 0, GN - 1); return RD[j * GN + i]; },
  blocked: (x, z, y, r) => QM.blocked(OX - x, z - OZ, (y == null ? hAt(x, z) : y) - OY, r || .4),
  city: () => { const c = QM.CITY(); return { x0: OX - c.x1, x1: OX - c.x0, z0: c.z0 + OZ, z1: c.z1 + OZ }; },
  mapLayer, prepare: () => prepare(), get prepared() { return !later; },
  treeNear: (x, z, r) => { const u = OX - x, v = z - OZ, r2 = r * r; for (const t of QTREES) if ((t.x - u) ** 2 + (t.z - v) ** 2 < r2) return true; return false; },
  stats: () => ({ built, cpuMs: CPU_MS, glMs: G.buildMs, tris: TER ? TER.n / 3 : 0, scene: QM.STAT() ? QM.STAT().data.length / 10 : 0, trees: QTREES.length, agents: QM.AG().length, drawn: G.stats }),
  go(id) { const s = spot(id); if (!s) return false; const a = s.arrive || s; XX.teleport(a.x, a.z, s.yaw, qHAt(OX - a.x, a.z - OZ) + OY + .2); return true; }
};
})();
