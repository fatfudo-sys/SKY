// 19-npcface-2-core.js — 路人的臉（兩套人偶共用）：低模的解碼與三級網格、頭皮距離場、五官的畫法、臉的卡通明暗。說明見 docs/modules/npc-face.md
//   XX.npcFace = { ids, has(id), mesh(id, L, own) → { nu, nv, P, N, AO, us, vs }, field(id, own) → sd(x, y, z), info(id) → { eyeY, eyeX, chinY, mouthY, tipY, noseR, scale, ear },
//     paint(ctx, id, opts), GLSL }
//   座標：公尺，原點同 99-qz-0a 的頭（頭頂 +.130、下巴約 −.110、+Z 向前）。資料由 tools/bake-npc-face.mjs 產生。
const XX=window.XX;if(!XX||!XX.npcFaceData)return;
const DT=XX.npcFaceData,FD=DT.faces,{sin,cos,abs,min,max,hypot,PI,sqrt,atan2,asin,exp,floor,pow}=Math,TAU=PI*2;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const CH='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',CI={};for(let i=0;i<64;i++)CI[CH[i]]=i;
const NC=DT.cols.length,NV=DT.nv,has=id=>Object.prototype.hasOwnProperty.call(FD,id);
// columns (half a ring) and rows kept at each level: the far meshes are the near one with lines left out, so nothing moves when the level changes
const LC=[DT.cols.map((_,i)=>i),[0,2,4,6,8,10,12,14],[0,3,6,8,10,12,14],[0,7,10,14]],LR=[Array.from({length:NV},(_,i)=>i),[0,2,4,6,8,10,12,14,15,17,19,20,21,22,24,26],[0,2,4,7,11,15,17,20,23,26],[0,3,10,15,20,26]];
// own: a person's own bones over the face: { jaw, chin, nose, cheek } = widths / sizes, 1 = as it is; dome: 1 = a shaven head: the baked skull leaves room for hair, so its top is lower and rounder
const ownOf=o=>o?[o.jaw==null?1:o.jaw,o.chin==null?1:o.chin,o.nose==null?1:o.nose,o.cheek==null?0:o.cheek,o.dome?1:0]:[1,1,1,0,0];
const G0=new Map(),FIELDS=new Map(),keyOf=(id,o)=>{const a=ownOf(o);return id+(a[0]===1&&a[1]===1&&a[2]===1&&!a[3]&&!a[4]?'':'|'+a.map(v=>v.toFixed(3)).join());};
function info(id){const f=FD[id],o=f.f[0],s=f.s,Y=v=>v*s/1000+f.y;return{scale:s,eyeY:f.y,eyeX:o.e[0]*s/1000,mouthY:Y(o.m[0]),mouthW:o.m[1]*s/1000,tipY:Y(o.n[0]),noseY:Y(o.n[1]),noseR:o.n[2]*s/1000,chinY:Y(o.c),browY:Y(o.b[2+1+2*Math.floor((o.b.length-2)/4)]),ear:f.r,lipC:o.lc||'#dc8f80',age:o.a||0,feat:f.f};}
function full(id,own){
  const key=keyOf(id,own);let g=G0.get(key);if(g)return g;const f=FD[id],s=f.g;let k=0;const c=()=>CI[s[k++]],q=()=>(c()*64+c())/4095*.32-.16,Y=[],P=[],N=[],a=ownOf(own),I=info(id),nj=a[0]!==1||a[1]!==1||a[2]!==1||a[3],DY=I.browY+.012;
  for(let j=0;j<NV;j++){const y=q(),w=q();Y.push(y);for(let i=0;i<NC;i++){const z=q(),v=c()*4096+c()*64+c();let nx=(v>>9)/255.5-1,ny=(v&511)/255.5-1;const nz=1-abs(nx)-abs(ny);if(nz<0){const u=nx;nx=(1-abs(ny))*(nx<0?-1:1);ny=(1-abs(u))*(ny<0?-1:1);}const l=hypot(nx,ny,nz)||1;let p=[max(0,sin(DT.cols[i]))*w,y,z];
    if(nj){const fr=sst(-.02,.03,p[2]),lo=sst(I.eyeY-.02,I.mouthY,y);p[0]*=1+(a[0]-1)*lo*(1-.35*sst(I.mouthY,I.chinY,y));if(a[1]!==1){const t=sst(I.mouthY-.004,I.chinY,y)*fr;p[1]+=(1-a[1])*.030*t;p[2]+=(a[1]-1)*.012*t;}if(a[2]!==1)p[2]+=(a[2]-1)*.022*exp(-((p[0]/.011)**2)-((y-I.tipY-.004)/.016)**2);if(a[3]){const e=a[3]*.005*exp(-(((p[0]-.046)/.022)**2)-((y-I.mouthY-.012)/.022)**2);p[0]+=e;p[2]+=e*.5;}}
    let n=[nx/l,ny/l,nz/l];if(a[4]&&p[1]>DY){const h=(p[1]-DY)/(.130-DY),q=.87,e=1+.13*h*h;p=[p[0]*e,DY+(p[1]-DY)*(1-(1-q)*h*(2-h)),p[2]*(1+.06*h*h)];n[1]*=1+.12*h;const m=hypot(n[0],n[1],n[2]);n=n.map(v=>v/m);}
    P.push(p);N.push(n);}}
  g={Y,P,N,I};G0.set(key,g);return g;
}
// L 0…3: rings of nu points from the crown down to the chin; ring order −x → front → +x → back, like the old lon/lat grid
const MC=new Map();
function mesh(id,L,own){
  const key=keyOf(id,own)+'#'+L;let m=MC.get(key);if(m)return m;const g=full(id,own),I=g.I,C=LC[L],R=LR[L],ring=[];for(let i=C.length-2;i>0;i--)ring.push([C[i],-1]);for(let i=0;i<C.length;i++)ring.push([C[i],1]);
  const nu=ring.length,P=[],N=[],AO=[],us=ring.map(([c,s])=>s*DT.cols[c]),vs=R.map(j=>g.Y[j]);
  for(const j of R)for(const[c,s]of ring){const p=g.P[j*NC+c],n=g.N[j*NC+c];P.push([p[0]*s,p[1],p[2]]);N.push([n[0]*s,n[1],n[2]]);
    // the light under the jaw and at the nape is soft shade, never black; the face itself is left clean for the painter
    let ao=1-.30*sst(-.05,-.75,n[1])*sst(I.chinY+.050,I.chinY+.012,p[1]);ao*=1-.22*sst(.012,-.045,p[2])*sst(I.eyeY,I.chinY+.03,p[1]);ao*=1-.16*sst(.030,.052,p[1]);AO.push(ao);}
  m={nu,nv:R.length,P,N,AO,us,vs,sd:null};Object.defineProperty(m,'sd',{get:()=>field(id,own)});MC.set(key,m);return m;
}
// distance to the head, seen from its middle (0, −.012, .006): what hair, hats, beards and masks are laid on
const CY=-.012,CZ=.006,NA=120,NB=72;
const DIR=new Float32Array(NA*(NB+1)*3);for(let j=0,k=0;j<=NB;j++)for(let i=0;i<NA;i++){const a=i/NA*TAU-PI,b=j/NB*PI-PI/2;DIR[k++]=cos(b)*sin(a);DIR[k++]=sin(b);DIR[k++]=cos(b)*cos(a);}
function field(id,own){const g=fieldG(id,own);for(;;){const r=g.next();if(r.done)return r.value;}}
// 分段做（頭一次見到的臉要 20～100 毫秒）：烘人偶的產生器先 yield* fieldG，每格只做一小段，之後 field() 直接拿到
function*fieldG(id,own){
  const key=keyOf(id,own);let fn=FIELDS.get(key);if(fn)return fn;const m=mesh(id,0,own),R=new Float32Array(NA*(NB+1)),P=m.P,nu=m.nu;yield;
  const tri=(A,B,C)=>{const p=[A,B,C].map(k=>[P[k][0],P[k][1]-CY,P[k][2]-CZ]);let a=p.map(q=>atan2(q[0],q[2]));const b=p.map(q=>asin(clamp(q[1]/(hypot(q[0],q[1],q[2])||1),-1,1)));if(max(...a)-min(...a)>PI)a=a.map(v=>v<0?v+TAU:v);
    let j0=floor((min(...b)+PI/2)/PI*NB),j1=Math.ceil((max(...b)+PI/2)/PI*NB),i0=floor((min(...a)+PI)/TAU*NA),i1=Math.ceil((max(...a)+PI)/TAU*NA);const cap=max(...b)>1.2||min(...b)<-1.2;if(cap){i0=0;i1=NA-1;if(b[0]>0)j1=NB;else j0=0;}
    const e1=[p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2]],e2=[p[2][0]-p[0][0],p[2][1]-p[0][1],p[2][2]-p[0][2]],n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],h=n[0]*p[0][0]+n[1]*p[0][1]+n[2]*p[0][2],nn=n[0]*n[0]+n[1]*n[1]+n[2]*n[2];if(nn<1e-16)return;
    for(let j=max(0,j0);j<=min(NB,j1);j++)for(let i=i0;i<=i1;i++){const ii=((i%NA)+NA)%NA,o=(j*NA+ii)*3,d0=DIR[o],d1=DIR[o+1],d2=DIR[o+2],q=n[0]*d0+n[1]*d1+n[2]*d2;if(abs(q)<1e-12)continue;const t=h/q;if(t<=0||t>.3)continue;const x=d0*t-p[0][0],y=d1*t-p[0][1],z=d2*t-p[0][2],in_=(a,b,c,s)=>{const u=[y*c-z*b,z*a-x*c,x*b-y*a];return s*(u[0]*n[0]+u[1]*n[1]+u[2]*n[2])/nn;};
      const v=in_(e1[0],e1[1],e1[2],-1),w=in_(e2[0],e2[1],e2[2],1);if(v>=-1e-3&&w>=-1e-3&&v+w<=1.001){const k=j*NA+ii;if(t>R[k])R[k]=t;}}};
  for(let j=0;j<m.nv-1;j++)for(let i=0;i<nu;i++){const a=j*nu+i,b=j*nu+(i+1)%nu;if(j)tri(a,a+nu,b);if(j<m.nv-2)tri(b,a+nu,b+nu);if(i%7===6)yield;}
  yield;for(let p=0;p<4;p++)for(let j=0;j<=NB;j++)for(let i=0;i<NA;i++)if(!R[j*NA+i]){let s=0,n=0;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const y=j+v;if(y<0||y>NB)continue;const r=R[y*NA+(i+u+NA)%NA];if(r){s+=r;n++;}}if(n)R[j*NA+i]=s/n;}
  for(const j of[0,NB]){let s=0;for(let i=0;i<NA;i++)s+=R[j*NA+i]||.09;for(let i=0;i<NA;i++)R[j*NA+i]=s/NA;}yield;
  const K=new Float32Array(R.length);for(let j=0;j<=NB;j++)for(let i=0;i<NA;i++){const b=j/NB*PI-PI/2,r=R[j*NA+i],du=(R[j*NA+(i+1)%NA]-R[j*NA+(i+NA-1)%NA])/(2*TAU/NA)/max(.2,cos(b)),dv=(R[min(NB,j+1)*NA+i]-R[max(0,j-1)*NA+i])/(2*PI/NB);K[j*NA+i]=1/sqrt(1+(du*du+dv*dv)/(r*r));}
  fn=(x,y,z)=>{y-=CY;z-=CZ;const r=hypot(x,y,z);if(r<1e-6)return-.07;const u=(atan2(x,z)+PI)/TAU*NA,v=(asin(clamp(y/r,-1,1))/PI+.5)*NB,i=floor(u),j=min(NB-1,floor(v)),f=u-i,g=v-j,a=j*NA+i%NA,b=j*NA+(i+1)%NA,w=A=>(A[a]*(1-f)+A[b]*f)*(1-g)+(A[a+NA]*(1-f)+A[b+NA]*f)*g;return(r-w(R))*w(K);};
  fn.r=(x,y,z)=>{const u=(atan2(x,z)+PI)/TAU*NA,v=(asin(clamp(y,-1,1))/PI+.5)*NB,i=floor(u),j=min(NB-1,floor(v)),f=u-i,g=v-j,a=j*NA+i%NA,b=j*NA+(i+1)%NA;return(R[a]*(1-f)+R[b]*f)*(1-g)+(R[a+NA]*(1-f)+R[b+NA]*f)*g;}; // 單位方向上，臉皮離頭心多遠
  FIELDS.set(key,fn);return fn;
}

// =====================================================================================================
// 五官的畫法：照 lianyue/parts/head_kit.js 的著色器與線條件，用主角的公釐畫（原點在兩眼中間，y 向上）。
//   paint(x, id, o)：x 的座標先由呼叫的人設成「頭的公尺」（原點同上，y 向上）；畫出來是透明底的貼花（直接蓋在膚色上）。
//   o.v 第幾組五官（0、1）　o.expr 'open'｜'closed'｜'pain'｜'smile'　o.iris 瞳色　o.brow 眉色（預設隨年紀）　o.fierce 0…1 兇相（眉低、眼細、嘴角下撇）　o.blush 腮紅倍率　o.warm 和氣（預設 1：嘴角略揚、眉頭略鬆；0＝主角原本的五官）
//   o.mouth 借另一張臉的嘴、o.stub 鬍渣、o.marks 加記號（stache 八字鬍、browscar…）
//   o.mask：不畫臉，改畫色彩遮罩（紅＝虹膜、綠＝眉、藍＝腮紅），給 46 的圖集下半用；這時貼花裡的虹膜是灰階的
// =====================================================================================================
const SX=[0,.02,.07,.15,.28,.45,.62,.77,.88,.95,1];
const curve=(t,a)=>{let i=0;while(i<SX.length-2&&SX[i+1]<t)i++;const h=SX[i+1]-SX[i],k=clamp((t-SX[i])/h),d=(p,q)=>(a[q]-a[p])/(SX[q]-SX[p]),m0=i?(d(i-1,i)+d(i,i+1))/2:d(0,1),m1=i<SX.length-2?(d(i,i+1)+d(i+1,i+2))/2:d(i,i+1),k2=k*k,k3=k2*k;return(2*k3-3*k2+1)*a[i]+(k3-2*k2+k)*h*m0+(3*k2-2*k3)*a[i+1]+(k3-k2)*h*m1;};
const hexc=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),rgba=(c,a)=>`rgba(${c.map(v=>Math.round(clamp(v,0,255)))},${a})`,mixc=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const LASH=[44,28,36],LASHR=[122,66,56],WARM=[176,104,82];
function paint(x,id,o={}){
  const f=FD[id],D=f.f[min(o.v||0,f.f.length-1)],s=f.s/1000,ex=o.expr||'open',mask=!!o.mask,fz=o.fierce||0,warm=(o.warm==null?1:o.warm)*(1-min(1,fz)),[EX,XI,XO,CIN,CO,CR,CL,IX,IY]=D.e,[LT,LW,LL,LC_]=D.h,age=D.a||0,[blush,lipK,under,noseK,plane,stub0,fold,bag]=D.p,stub=max(stub0,o.stub||0),[MY]=D.m,[,MW,LU,LO_,MC_,BOW]=(o.mouth&&FD[o.mouth]||f).f[o.mouth&&FD[o.mouth]?0:min(o.v||0,f.f.length-1)].m,[TIP,NBY,NW]=D.n,old=age>1;
  x.save();x.translate(0,f.y);x.scale(s,s);x.lineCap='round';x.lineJoin='round';if(mask)x.globalCompositeOperation='lighter';
  const poly=(p,c)=>{x.fillStyle=c;x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fill();};
  const blob=(cx,cy,rx,ry,c,a,rot=0)=>{x.save();x.translate(cx,cy);x.rotate(rot);x.scale(rx,ry);const g=x.createRadialGradient(0,0,0,0,0,1);for(let i=0;i<=6;i++){const t=i/6;g.addColorStop(t,rgba(c,a*pow(1-t*t,1.6)));}x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore();};
  const pen=(p,c,w)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length-1;i++)x.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);const e=p[p.length-1];x.lineTo(e[0],e[1]);x.stroke();};
  const taper=(p,w,c)=>{const n=p.length-1,L=[],R=[];p.forEach((q,i)=>{const a=p[max(0,i-1)],b=p[min(n,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,h=w*pow(sin(PI*clamp(i/n*.94+.03)),.8)/2,u=-(b[1]-a[1])/l*h,v=(b[0]-a[0])/l*h;L.push([q[0]+u,q[1]+v]);R.unshift([q[0]-u,q[1]-v]);});poly(L.concat(R),c);};
  const bez=(a,b,c,n=10)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return[u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1]];});
  const xs=n=>Array.from({length:n+1},(_,i)=>lerp(XI,XO,i/n)),T=v=>clamp((v-XI)/(XO-XI)),arch=v=>pow(max(0,1-(T(v)*2-1)**2),.85),corner=v=>lerp(CIN,CO,T(v));
  const eK=(curve(T(0),D.u)-curve(T(0),D.l))/21.5,pain=ex==='pain',shut=ex==='closed'?1:0,joy=ex==='smile'?1:0;
  const UP=v=>{let u=curve(T(v),D.u);const a=arch(v),t=T(v);if(fz)u-=fz*eK*a*(1.0+2.6*(1-t));if(pain)u=lerp(u,corner(v)-CL*pow(a,1.45),.45)-1.2*a*(1-t);return u;},LO=v=>{let l=curve(T(v),D.l);const a=arch(v);if(fz)l+=fz*1.6*eK*a;if(pain)l+=2.2*eK*a;return l;};
  const CLOSE=v=>corner(v)-CL*pow(arch(v),1.45),JOY=v=>corner(v)-2+CL*.86*pow(arch(v),1.2)-1.2*sst(.6,1,abs((v-(XI+XO)/2)/((XO-XI)/2+.4)));
  if(!mask){
    for(const g of[1,-1]){
      blob(g*47,-24,32,15,[240,150,132],min(.5,(blush*1.15+.05)*(o.blush==null?1:o.blush)*(joy?1.35:1)),g*.12);
      const c=[205,128,106];blob(g*(EX-13),8.5,10,8,c,.13+.10*plane,g*.15);blob(g*(EX+6),13.5,15,5,c,.07+.05*plane);      // under the inner end of the brow: a light shade, no hollow
      blob(g*(NW-1.2),TIP+17,3.4,17,c,.10*noseK+.05,g*.05);
      if(bag)blob(g*(EX+1),curve(T(0),D.l)-4.6,14,2.4,[200,128,112],.20*bag);
    }
    blob(0,TIP-2,8,4.5,[238,150,128],.20);blob(0,D.c+4,13,5,[236,154,132],.14);
    if(stub)for(const[cx,cy,rx,ry]of[[0,D.c+9,30,15],[-26,D.c+15,20,12],[26,D.c+15,20,12],[0,MY+LU+5,19,4]])blob(cx,cy,rx,ry,[112,104,108],.20*min(1,stub));
  }
  for(const g of[1,-1]){
    x.save();x.scale(g,1);x.translate(EX,0);
    const lash=n=>{const lo=[],hi=[];for(let i=0;i<=n;i++){const t=i/n,v=lerp(XI+.2,XO,lerp(t,.5-.5*cos(PI*t),.6)),h=.4,m=(UP(min(XO,v+h))-UP(max(XI,v-h)))/(min(XO,v+h)-max(XI,v-h)),l=hypot(m,1),w=LT*(.16+.84*sst(.02,.46,t))*(1-.30*sst(.80,1,t));lo.push([v,UP(v)-.3]);hi.unshift([v-m/l*w*.75,UP(v)+w/l]);}return lo.concat(hi);};
    if(shut||joy){
      const Q=joy?JOY:CLOSE;if(!mask){const lo=[],hi=[];for(let i=0;i<=22;i++){const t=i/22,v=lerp(XI-.6,XO+.8,t),w=(joy?2.5:2.1)*pow(max(.02,sin(PI*clamp(t,.01,.99))),.6)*(.7+.5*t),y=Q(clamp(v,XI,XO));lo.push([v,y-.4]);hi.unshift([v,y+w]);}poly(lo.concat(hi),rgba(LASH,.94));
        taper(bez([XO-3,Q(XO-3)+.8],[XO+1.5,CO-(joy?2.4:1.2)],[XO+2.6+2.6*LW,CO-(joy?3.6:.6)+.6*LW]),1.9,rgba(LASH,.9));
        const cy=v=>curve(T(v),D.u)*.35+Q(v)*.65+CR*.6+(joy?3.4:4.6)*arch(v);pen(xs(8).slice(1,8).map(v=>[v,cy(v)]),rgba(WARM,.42),.9);
        if(LC_)for(const[k,l]of[[.62,2.6],[.76,3.2],[.88,3.2]]){const v=lerp(XI,XO,k),y=Q(v);taper(bez([v,y+.3],[v+1.4,y-(joy?-1.8:1.4)],[v+2.6,y+(joy?l:-l)]),1.1,rgba(LASH,.85));}}
    }else{
      const p=xs(20).map(v=>[v,UP(v)]).concat(xs(20).reverse().map(v=>[v,LO(v)]));x.save();x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.clip();
      const rx=IX*1.03,ry=IY*1.03,gy=fz?-.4:0,disc=(r,y=gy)=>{x.beginPath();x.ellipse(0,y,rx*r,ry*r,0,0,TAU);x.fill();};
      if(mask){x.fillStyle='#f00';disc(1);}
      else{
        const tp=UP(0);x.fillStyle='rgb(240,234,230)';x.fillRect(XI-1,-17,XO-XI+2,36);let gr=x.createLinearGradient(0,tp+1,0,tp-6.2);gr.addColorStop(0,'rgba(150,140,158,.85)');gr.addColorStop(.45,'rgba(178,168,182,.55)');gr.addColorStop(1,'rgba(200,190,200,0)');x.fillStyle=gr;x.fillRect(XI-1,-17,XO-XI+2,36);
        blob(XO-1,CO-1,7,7,[214,160,146],.6);blob(XI+1,CIN,6,5,[214,150,138],.65);
        const c=o.gray?[150,150,150]:hexc(o.iris||(age?'#6a4a34':'#7a4c30')),dk=c.map((v,i)=>v*[.42,.36,.38][i]),lt=mixc(c,[255,226,170],o.gray?0:.34).map(v=>v*1.12);gr=x.createLinearGradient(0,ry,0,-ry);gr.addColorStop(0,rgba(dk,1));gr.addColorStop(.34,rgba(mixc(dk,c,.55),1));gr.addColorStop(.62,rgba(c,1));gr.addColorStop(1,rgba(lt,1));
        x.fillStyle=rgba(c.map((v,i)=>v*[.30,.25,.27][i]),1);disc(1);x.fillStyle=gr;disc(.88);const lc=mixc(lt,[255,244,214],.35);blob(0,-ry*.60,rx*.66,ry*.34,o.gray?[215,215,215]:lc,.72);                          // the crescent of light low in the iris
        x.fillStyle=o.gray?'#1a1a1a':rgba(c.map((v,i)=>v*[.20,.15,.16][i]),1);x.beginPath();x.ellipse(0,gy+.2,rx*.33,ry*.42,0,0,TAU);x.fill();
        gr=x.createLinearGradient(0,tp+.5,0,tp-5.4);gr.addColorStop(0,'rgba(38,20,20,.62)');gr.addColorStop(1,'rgba(38,20,20,0)');x.fillStyle=gr;x.fillRect(-rx-1,-17,rx*2+2,36);
        const hy=min(3.4,tp-3.2);x.fillStyle='#fff';x.beginPath();x.ellipse(-3.7*g,hy,2.75,2.2,.18*g,0,TAU);x.fill();x.fillStyle='rgba(255,255,255,.78)';x.beginPath();x.ellipse(4*g,-4.4,1.15,1.4,-.5*g,0,TAU);x.fill();
      }
      x.restore();
      if(!mask){
        const lw=xs(14).filter(v=>v>-8);taper(lw.map(v=>[v,LO(v)-.2]),.75+.45*LL,rgba([143,81,72],.72));
        taper(bez([XO-.2,CO],[XO-1.6,LO(XO-1.6)-.4],[XO-5.6,LO(XO-5.6)-.2],6),1.5,rgba(LASH,.55));
        const e=lash(24);poly(e,rgba(LASH,.97));blob(XI+1.5,CIN+.6,4,2.4,LASHR,.5);
        if(LW>.2)poly([[XO-4.2,UP(XO-4.2)+LT*.9],[XO+.4,CO+LT*.55],[XO+4.4*LW,UP(XO-4)+1.2*LW],[XO+.6*LW,CO+.2],[XO-1.6,UP(XO-1.6)-.2]],rgba(LASH,.95));
        if(LC_)for(const[d,w,dx,dy]of[[3.4,1.5,6.6*pow(max(.2,LW),.4),3.4],[8.6,1.3,4.4,3.6],[14.2,1.1,2.6,2.9]]){const v=XO-d,y=UP(v)+LT*.66;poly([[v-w,y],[v+dx*LC_*.55,y+dy*.35*LC_],[v+dx*LC_,y+dy*LC_],[v+w,y-.5]],rgba(LASH,.92));}
        const cr=xs(12).filter(v=>v>-14.6&&v<XO-1).map(v=>{const t=(v+14.5)/(XO+13);return[v,UP(v)+LT*sst(.02,.4,t)+CR*lerp(.42,.72,sin(PI*clamp(t*.82+.08)))+.3];});if(CR>1.6)taper(cr,1.05,rgba(WARM,.62));
        if(old)for(const[a,b,c]of[[CO-2.6,CO-5,CO-9],[CO+.8,CO+1.2,CO+.2]])taper(bez([XO+3.8,a],[XO+8,b],[XO+11.5,c],6),.95,rgba(WARM,.40));
        if(old)taper(bez([-14,LO(-13)-3],[-2,LO(0)-6.6],[12,LO(12)-4.4],8),.8,rgba(WARM,.28));
      }
    }
    // 眉：一筆，眉頭斜切、尾端收尖
    if(!mask||o.brow!==0){const H=D.b[0],so=D.b[1],P=[];for(let i=2;i<D.b.length;i+=2)P.push([D.b[i],D.b[i+1]]);const n=18,at=t=>{const u=t*(P.length-1),i=min(P.length-2,floor(u)),k=u-i,p=j=>P[clamp(j,0,P.length-1)];return[0,1].map(a=>{const p0=p(i-1)[a],p1=p(i)[a],p2=p(i+1)[a],p3=p(i+2)[a];return p1+.5*k*(p2-p0+k*(2*p0-5*p1+4*p2-p3+k*(3*(p1-p2)+p3-p0)));});};
      const A=[],B=[];for(let i=0;i<=n;i++){const t=i/n,q=at(t),a=at(max(0,t-.03)),b=at(min(1,t+.03)),l=hypot(b[0]-a[0],b[1]-a[1])||1,w=max(.08,H*(.62+.38*sst(0,.38,t))*pow(1-pow(t,2.6),.9)*lerp(1,sst(-.10,.22,t),so)),sl=(1-sst(0,.14,t))*2.1*(1-so),s0=clamp((q[0]+21.5)/50),dy=(joy?1.9:0)+(joy?2.2:pain?1.4:.9*warm)*pow(1-s0,1.5)+(joy?-.4:pain?-1.6:0)*pow(s0,1.4)-fz*(4.6*pow(1-s0,1.4)-1.6*s0),px=(pain?-1.6:-2.2*fz)*(1-s0),nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;A.push([q[0]+nx*w-sl+px,q[1]+ny*w+dy]);B.unshift([q[0]-nx*w+sl*.6+px,q[1]-ny*w+dy]);}
      const bc=o.brow?hexc(o.brow):old?[158,152,150]:[52,38,36];x.save();if(mask)poly(A.concat(B),'rgba(0,255,0,.95)');else{x.shadowColor=rgba(bc,.35);x.shadowBlur=1.5;poly(A.concat(B),rgba(bc,old?.86:.88));}x.restore();}
    x.restore();
  }
  if(mask){for(const g of[1,-1])blob(g*47,-24,32,15,[0,0,255],min(1,blush*2.2+.1),g*.12);x.restore();return;}
  // 鼻：鼻底一抹影、兩側各一點，鼻尖一點亮
  {const y=TIP+3,c=[150,88,74];blob(0,y-13.2,7.6,2.2,c,.20+.22*noseK);for(const g of[1,-1]){blob(g*4.5,y-12.3,2.5,1.25,[120,64,56],.30+.22*noseK,g*.24);pen([[g*(NW-.6),y-6.5],[g*(NW+.5),y-9.2],[g*(NW-1),y-11.8]],rgba([168,98,80],.16+.12*noseK),.8);}blob(.6,y-.2,1.7,3.2,[255,244,232],.34);}
  // 唇：上唇薄而略暗、下唇一片亮，口線兩端漸細
  {const sm=joy?1:0,mw=MW+sm*2.6-(pain?1.5:0),cv=MC_+1.1*warm+sm*3.6-fz*2.4-(pain?2.2:0),open=pain?2.6:0,ln=v=>MY-.25+cv*sst(3*mw/MW,mw,abs(v))-sm*.6,n=20,X=Array.from({length:n+1},(_,i)=>lerp(-mw,mw,i/n)),gs=(d,s)=>exp(-d*d/(2*s*s));
    const hu=v=>{const a=min(abs(v)/mw,1);return max(0,LU*(1-pow(a,2.1))-.55*gs(v,1.9)+BOW*(.55*gs(abs(v)-4.2,2.4)-.5*gs(v,1.6)));},hl=v=>LO_*pow(max(0,1-min(abs(v)/mw*1.06,1)**2),.75),mo=v=>open*pow(max(0,1-(v/mw)**2),.7);
    const L=hexc(D.lc||'#dc8f80'),k=min(.92,lipK*1.15);x.save();x.shadowColor=rgba(L,.4);x.shadowBlur=1.2;poly(X.map(v=>[v,ln(v)+mo(v)*.3+hu(v)]).concat(X.slice().reverse().map(v=>[v,ln(v)+mo(v)*.3])),rgba(L.map((v,i)=>v*[.86,.74,.74][i]),k*.92));poly(X.map(v=>[v,ln(v)-mo(v)]).concat(X.slice().reverse().map(v=>[v,ln(v)-mo(v)-hl(v)])),rgba(L,k));x.restore();
    if(open)poly(X.map(v=>[v,ln(v)+mo(v)*.3]).concat(X.slice().reverse().map(v=>[v,ln(v)-mo(v)])),'rgba(108,40,46,.95)');
    blob(1,ln(0)-mo(0)-LO_*.52,mw*.42,1.0,[255,240,232],.34*min(1,lipK*1.2));blob(0,ln(0)-mo(0)-LO_-2.4,8,1.8,[186,112,92],.16+.30*under);
    const lc=[150,74,68];taper(X.map(v=>[v*1.02,ln(v)+mo(v)*.3+.05]),1.15,rgba(lc,.80));for(const g of[1,-1])blob(g*mw,ln(mw)+.1,2.2,1.7,lc,.5);}
  if((o.marks||[]).includes('goldtooth')&&ex!=='pain'){const y=MY-.1,w=3.6;poly([[1.2,y+.5],[4.6,y+1.0],[8.6,y+.9],[8.9,y+.2],[4.8,y-1.3],[1.8,y-.6]],'rgba(92,34,38,.95)');poly([[3.2,y+.75],[3.2+w,y+.95],[3.0+w,y-.55],[3.5,y-.75]],'rgba(236,186,72,1)');poly([[3.9,y+.6],[4.9,y+.7],[4.8,y+.1],[4.0,y+.0]],'rgba(255,238,170,.9)');}      // 笑時露出的一顆金牙
  if(old||fold>.05){const a=min(.42,old?.24+fold*.5:fold*.8);for(const g of[1,-1]){pen([[g*12.6,TIP+1],[g*18.6,TIP-5.5],[g*(MW+5.6),MY+8]],rgba(WARM,a*.45),2.6);taper(bez([g*12.6,TIP+1],[g*19.6,TIP-5],[g*(MW+6.6),MY+8.5],10),1.05,rgba(WARM,a));}}
  if(old)taper(bez([-26,34],[0,36.4],[26,34],12),.9,rgba(WARM,.26));
  for(const k of(D.k||[]).concat(o.marks||[])){if(k==='stache')for(const g of[1,-1]){const c=rgba(o.stache?hexc(o.stache):LASH,.86);const h=(TIP-13.5-MY)*.62;taper(bez([g*.6,MY+h],[g*MW*.75,MY+h*1.02],[g*(MW+3.5),MY-1.5],12),4.0,c);taper(bez([g*1.2,MY+h-1.6],[g*MW*.6,MY+h-1.2],[g*(MW-.5),MY+2.6],10),2.4,c);}if(k==='tear'||k==='lipmole'){x.fillStyle='rgba(90,52,44,.9)';x.beginPath();x.arc(k==='tear'?-(EX+8.5):MW*.72,k==='tear'?LO(8)-6.4:MY-9.2,1,0,TAU);x.fill();}
    if(k==='browscar')taper(bez([-(EX+9),30],[-(EX+7.5),21],[-(EX+6),12]),1.6,'rgba(226,176,158,.95)');if(k==='cheekscar'){taper(bez([38,TIP+6],[43,TIP-6],[48,TIP-24]),2,'rgba(196,124,108,.7)');}if(k==='nosescar')taper(bez([-19,TIP+12],[0,TIP+16],[18,TIP+14]),1.7,'rgba(196,124,108,.7)');
    if(k==='freckle')for(let i=0;i<34;i++){const r=n=>{const v=sin(i*12.9898+n*78.233)*43758.5453;return v-floor(v);};x.fillStyle=rgba([176,112,82],.22+.25*r(3));x.beginPath();x.arc((r(1)+r(2)-1)*38,TIP+8.5+(r(4)+r(5)-1)*10,.55+.4*r(6),0,TAU);x.fill();}
    if(k==='huadian'){x.fillStyle='rgba(196,65,74,.95)';for(let i=0;i<5;i++){const a=PI/2+i*PI*.4;x.beginPath();x.ellipse(cos(a)*3.7,34.5+sin(a)*4.1,2.6,1.5,a,0,TAU);x.fill();}}}
  x.restore();
}
// =====================================================================================================
// 皮膚的光（GLSL）：和主角同一段半寫實柔光（src/lianyue/core/skinlight.js 的 skinLit，由 build.mjs 放在 XX.SKIN）。說明見 docs/modules/skinlook.md
//   nfSkin(alb, N, V, fz, sh, ao)：alb 與回傳都是畫面空間（開根號）；fz 朝臉前方的程度（骨頭不動時的法線 z）；ao 凹處與髮影
//   nfLamp(…)：洞裡、樓層裡的燈（XM_LAMP），和主角 51-hero-body.js 的 feed() 同一套配方；nfLite(…)：低畫質的簡式，少了油亮與邊光
//   陰影一律在 nfAt(P) 查：沿著光往外一掌，避開自己的鼻子與瀏海（粗網格的自影是一塊塊的），帽簷還在
// =====================================================================================================
const TONE=`
// 凹處：烘好的 ao 裡「差不多敞開」的都算敞開；底色收一點飽和：畫面最後的調色會把中間亮度的膚色推成橘
float nfAO(float a){return clamp(.24+.98*a,.36,1.);}
vec3 nfTone(vec3 a){a*=a;return mix(vec3(dot(a,vec3(.30,.59,.11))),a,.78);}
// 受光：主角的臉六成照受光門檻圖，日光只擦過臉時仍是亮的；這裡把朝前的面提一點，才不會站在一起差一大截
float nfD(float d,float fz){return d*.68+.24*max(fz,0.);}
// 背光與凹處收一點飽和（曬黑的多收）：最後的調色會把暗處的膚色推成橘，下顎與頸邊就多一圈橘邊
vec3 nfCalm(vec3 c,float g,float lit,float ao){float k=max(1.-smoothstep(-.10,.60,lit),1.-ao)*mix(.42,.16,smoothstep(.42,.68,g));return mix(c,dot(c,vec3(.30,.59,.11))*vec3(1.03,1.,.97),k);}
`;
const GLSL_LITE=`${TONE}
uniform vec3 uLkKey,uLkSky,uLkGnd;
vec3 nfLite(vec3 alb,vec3 n,float fz,float sh,float ao){ao=nfAO(ao);float d=nfD(dot(n,uL),fz)-(1.-ao)*.55;vec3 l=smoothstep(vec3(-.43,-.29,-.25),vec3(.52,.62,.64),vec3(d))*sh,oc=mix(vec3(.64,.45,.41),vec3(1.),ao);
 vec3 b=nfTone(alb);return sqrt(max(nfCalm(b*(mix(uLkGnd,uLkSky,smoothstep(-.95,.95,n.y))*(.80+.24*fz+.18*n.y)*(1.27-.27*sh)*oc+uLkKey*l+uLkSky*.02),b.g,d*sh,ao),0.));}
`;
const GLSL=`${XX.SKIN.glsl}${TONE}uniform float uLkMark;
vec3 nfAt(vec3 P){return P+uL*.13;}
vec3 nfSkin(vec3 alb,vec3 N,vec3 V,float fz,float sh,float ao){ao=nfAO(ao);vec3 b=nfTone(alb);float d=nfD(dot(N,uL),fz)-(1.-ao)*.55;return sqrt(max(nfCalm(skinLit(b,N,V,uL,d,sh,ao,0.,(.80+.24*fz+.18*N.y)*(1.27-.27*sh)),b.g,d*sh,ao),0.));}
#ifdef XM_LAMP
vec3 nfLamp(vec3 c,vec3 P,vec3 N){if(uLmC.w<=0.)return c;vec3 D;vec3 l=uLmC.rgb*lmpE(P,N,D);float m=dot(l,vec3(.3,.5,.2))+1e-4,q=min(m*1.6,1.);return c*sqrt(mix(vec3(1.),(.8+1.2*min(.55+m,1.))*mix(vec3(1.),sqrt(min(l/m,2.2)),.45),q));}
#endif
`;
/** 每支用到的程式每次 setCommon 都叫（src/engine.html）：把這一刻的日光、天光換成三份膚光。受光面先照主角的墊法墊亮（51-hero-body.js feed()） */
const SUN=[0,0,0];
function light(p){
  const C=window.HERO&&HERO.cfg||{},a=L.amb,s=L.sun,g=XX.npcFace.gain;for(let i=0;i<3;i++)SUN[i]=a[i]*.42+s[i]*.8;const l=max(SUN[0]*.3+SUN[1]*.59+SUN[2]*.11,.02),k=max(1,(C.face||.57)/l)*min(1,(C.sunMax||.84)/l),t=k>1.01?.35:0;
  for(let i=0;i<3;i++)SUN[i]=min(1.35,SUN[i]*k+(l-SUN[i])*k*t);
  const q=XX.SKIN.light(SUN,a,L.night||0,g);
  if(XX.modi&&XX.modi.run&&!p.u('uLmC')){const m=max(SUN[0]*.3+SUN[1]*.59+SUN[2]*.11,.02);for(let i=0;i<3;i++){const f=.88*(1+(SUN[i]/m-1)*.8);q.sky[i]*=f;q.gnd[i]*=f;q.key[i]*=.92;}} // 副本裡的守軍（青州的人偶，不讀燈的光場）：天光偏白又很亮，火盆旁的臉會白得像粉；背光面跟著火光暖一點、收一點
  gl.uniform3fv(p.u('uLkKey'),q.key);gl.uniform3fv(p.u('uLkSky'),q.sky);gl.uniform3fv(p.u('uLkGnd'),q.gnd);const m=p.u('uLkMark');if(m)gl.uniform1f(m,SF.ct?.963:1);
}
/** 五官的曲線（頭的公尺），給不用貼圖、直接用網格做五官的人偶（魔宗的人）：眼皮 up/lo(t)、眉 brow(t)→[x, y, 半寬]、唇 lip(t)→[x, 口線 y, 上唇頂, 下唇底]；t 0…1 由內而外（唇 −1…1） */
function shape(id,o={}){
  const f=FD[id],D=f.f[min(o.v||0,f.f.length-1)],s=f.s/1000,fz=o.fierce||0,[EX,XI,XO,CIN,CO,CR,,IX,IY]=D.e,[MY,MW,LU,LO_,MC,BOW]=D.m,eK=(curve(clamp(-XI/(XO-XI)),D.u)-curve(clamp(-XI/(XO-XI)),D.l))/21.5,ar=t=>pow(max(0,1-(t*2-1)**2),.85),Y=v=>v*s+f.y,H=D.b[0],so=D.b[1],P=[];for(let i=2;i<D.b.length;i+=2)P.push([D.b[i],D.b[i+1]]);
  return{ex:t=>(EX+lerp(XI,XO,t))*s,up:t=>Y(curve(t,D.u)-fz*eK*ar(t)*(3.6-2.6*t)),lo:t=>Y(curve(t,D.l)+fz*1.6*eK*ar(t)),crease:CR*s,iris:[EX*s,Y(fz?-.4:0),IX*1.03*s,IY*1.03*s],lash:D.h[0]*s,wing:D.h[1]*s,
    brow:t=>{const u=t*(P.length-1),i=min(P.length-2,floor(u)),k=u-i,s0=clamp((lerp(P[i][0],P[i+1][0],k)+21.5)/50);return[(EX+lerp(P[i][0],P[i+1][0],k)-2.2*fz*(1-s0))*s,Y(lerp(P[i][1],P[i+1][1],k)-fz*(4.6*pow(1-s0,1.4)-1.6*s0)),H*(.62+.38*sst(0,.38,t))*pow(1-pow(t,2.6),.9)*lerp(1,sst(-.10,.22,t),so)*s];},
    lip:t=>{const a=abs(t),y=MY-.25+(MC-fz*2.4)*sst(3/MW,1,a);return[t*MW*s,Y(y),Y(y+max(0,LU*(1-pow(a,2.1))+BOW*(.55*exp(-(((a*MW-4.2)/2.4)**2)/2)-.5*exp(-(((a*MW)/1.6)**2)/2)))),Y(y-LO_*pow(max(0,1-min(a*1.06,1)**2),.75))];}};
}
// 兩個單位方向之間，沿大圓等速走（髮絲由髮際走到髻）
function slerp(a,b,t){const c=clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1),w=Math.acos(c),s=sin(w);if(s<.02)return[0,1,2].map(i=>lerp(a[i],b[i],t));const p=sin((1-t)*w)/s,q=sin(t*w)/s;return[a[0]*p+b[0]*q,a[1]*p+b[1]*q,a[2]*p+b[2]*q];}
// 髮下的頭皮往裡收：粗的網格弦線會削進頭皮裡，頭皮就從頭髮中露出來。el(a) 髮際的仰角；回傳這一點離頭心的倍率
function tuck(p,el,L){const x=p[0],y=p[1]-CY,z=p[2]-CZ,r=hypot(x,y,z)||1,d=asin(clamp(y/r,-1,1))-el(atan2(x,z));return 1-[.10,.13,.17,.20][L]*sst(.03,[.30,.32,.30,.26][L],d);}
/** 髮影：頭上這一點離髮際多近（髮際線 el 同 tuck）→ 凹處的倍率 */
function shade(p,el){const x=p[0],y=p[1]-CY,z=p[2]-CZ,r=hypot(x,y,z)||1;return 1-.62*sst(-.21,-.02,asin(clamp(y/r,-1,1))-el(atan2(x,z)));}
XX.npcFace={gain:1.02,light,GLSL_LITE,shade,slerp,tuck,fieldG,CY,CZ,ids:Object.keys(FD),has,mesh,field,info,paint,shape,GLSL,LC,LR};
