// 99-qz-bparts.js — 青州建築零件：瓦頂／草頂（舉折、翼角、瓦壟、椽、脊）、牆板與木構架、格子窗門、欄杆、燈籠、貨物與器物。
//   全部以 XX.qzKit.Bld 寫入；lod 0 近（真幾何）1 中（瓦壟、窗格交給 shader）2 遠 3 碰撞（與遠級同面，另補擋人用的面）。
//   座標：呼叫者先 push 好原點；x 橫、y 上、z 向前（門面）。
(()=>{
'use strict';
const XX=window.XX,K=XX&&XX.qzKit;if(!K)return;
const M=K.M,hyp=Math.hypot,PI=Math.PI,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rng=s=>{s=(s*4294967296)>>>0||7;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/ 4294967296;};};
const hash=(x,z)=>{let h=Math.imul(Math.round(x*16)|0,374761393)+Math.imul(Math.round(z*16)|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/ 4294967296;};
// 木色、漆色（乘在材質上的倍率）
const TC={wood:[1,.96,.90],dark:[.62,.55,.50],mid:[.82,.74,.66],pale:[1.18,1.12,1.02],red:[1.10,1.15,1.10],black:[.34,1.1,1.25],green:[.42,2.6,2.4],roof:[1,1,1],ridge:[.86,.88,.90],stone:[1,1,.98],warm:[1.10,1.04,.94]};
const wp=(b,x,y,z)=>{const m=b.m,t=b.t;return[m[0]*x+m[1]*y+m[2]*z+t[0],m[3]*x+m[4]*y+m[5]*z+t[1],m[6]*x+m[7]*y+m[8]*z+t[2]];};
const P={TC,rng,hash,wp};

// ---- 曲面：fn(i/ns, j/nt) → [x, y, z, u, v]；法線以差分求得；flip 反轉朝向 ---------------------------------------------------
function surf(b,fn,ns,nt,flip,ak){
  const n0=b.nv,W=ns+1;b.need(W*(nt+1),ns*nt*6);const G=[];for(let j=0;j<=nt;j++)for(let i=0;i<=ns;i++)G.push(fn(i/ ns,j/ nt));
  for(let j=0;j<=nt;j++)for(let i=0;i<=ns;i++){
    const p=G[j*W+i],a=G[j*W+Math.max(i-1,0)],c=G[j*W+Math.min(i+1,ns)],d=G[Math.max(j-1,0)*W+i],e=G[Math.min(j+1,nt)*W+i];
    let tx=c[0]-a[0],ty=c[1]-a[1],tz=c[2]-a[2],bx=e[0]-d[0],by=e[1]-d[1],bz=e[2]-d[2],l=hyp(tx,ty,tz);if(l<1e-5){const q=G[Math.min(j+1,nt)*W+Math.min(i+1,ns)],r=G[Math.max(j-1,0)*W+Math.min(i+1,ns)],s=G[Math.max(j-1,0)*W+Math.max(i-1,0)];tx=r[0]-s[0];ty=r[1]-s[1];tz=r[2]-s[2];l=hyp(tx,ty,tz)||1;}tx/=l;ty/=l;tz/=l;
    let nx=ty*bz-tz*by,ny=tz*bx-tx*bz,nz=tx*by-ty*bx;l=hyp(nx,ny,nz)||1;const k=flip?-1/ l:1/ l;b.V(p[0],p[1],p[2],nx*k,ny*k,nz*k,tx*(flip?-1:1),ty*(flip?-1:1),tz*(flip?-1:1),p[3],p[4],ak?ak(i/ ns,j/ nt):1);
  }
  for(let j=0;j<nt;j++)for(let i=0;i<ns;i++){const a=n0+j*W+i;if(flip)b.Q(a,a+W,a+W+1,a+1);else b.Q(a,a+1,a+W+1,a+W);}
}
P.surf=surf;

// ---- 屋頂 ---------------------------------------------------------------------------------------------------------------
// R = { hw, hd（簷柱線半寬 / 半深）, ov, ovx, cy（柱頭高）, rh, kind: 'gable' 懸山 | 'hip' 四坡 | 'xie' 歇山 | 'skirt' 腰簷（需 iw, id, rh）, up 翼角起翹, thatch, rich 官式, tc, slim 省面（瓦壟少幾段、椽子簡單些，樣子不變） }
const prof=t=>.36*t+.64*Math.pow(t>0?t:0,1.75);   // 簷口的第一圈 t 略小於 0
P.roof=function(b,lod,R){
  const th=!!R.thatch,sk=R.kind==='skirt',gb=R.kind==='gable',xie=R.kind==='xie',rich=!!R.rich,hw=R.hw,hd=R.hd,ov=R.ov,ovx=R.ovx===undefined?ov:R.ovx,ew=hw+ovx,ed=hd+ov,rh=R.rh,up=R.up||0;
  const pf=sk?t=>t*(.8+.2*t):prof,tw=sk?ov/ (ov+.001):ov/ ed,yE=sk?R.cy:R.cy+.16-rh*pf(tw)+(th?.10:0),tc=xie?R.tc||.42:1,wg=xie?Math.max(ew-ed*tc,hw*.35):0,rw=gb?ew:xie?wg+.34:sk?R.iw:Math.max(hw-hd*.6,hw*.25);
  const wid=t=>gb?ew:xie?(t<tc?lerp(ew,wg,t/ tc):rw):lerp(ew,rw,t),dep=t=>sk?lerp(ed,R.id,t):ed*(1-t),idz=sk?R.id:0;
  const lift=(s,t)=>gb?(th?.05:.13)*s*s:up*Math.pow(Math.abs(s),5)*(1-t)*(1-t),Y=(s,t)=>yE+rh*pf(t)+lift(s,t);
  const far=lod>=2,SL=hyp(ed-idz,rh),L0=lod===0,y9=yE+rh;R.yE=yE;R.top=y9;R.ew=ew;R.ed=ed;
  const wood=R.wood||TC.dark,tint=R.tint||TC.roof,T=th?M.THATCH:L0?M.PAN:M.ROOF,thk=th?.26:.10;
  // 一面坡：side 0 前 1 後 2 右 3 左；q 沿簷、t 沿坡
  const slope=(side,t0,t1)=>{
    if(R.sides&&!(R.sides>>side&1))return;   // 大屋頂可分兩件寫：sides 是要畫的坡面位元，noRidge 不畫脊
    const lr=side>1,E=lr?ed:ew,n=Math.max(6,Math.round(2*E/ (rich?.30:.27))),sp=2*E/ n,odd=n&1?.5:0,sg=side===0?1:side===1?-1:side===2?1:-1,wd=xie&&t1===tc?t=>lerp(ew,wg,Math.min(1,t/ tc)):wid,W=lr?dep:wd,D=lr?wd:dep;   // 歇山下段：最後一圈收到山牆板，不留縫
    const Q=(s,t)=>{const q=s*W(t),y=Y(s,t);return lr?[sg*D(t),y,-sg*q]:[sg*q,y,sg*D(t)];};
    const ns=lod===0?12:lod===1?10:up>.2?6:gb?2:4,nt=lod<2?7:3;
    b.mat(T,tint);b.seed(R.sd||9);surf(b,(i,j)=>{const s=i*2-1,t=lerp(t0,t1,j),p=Q(s,t);const q=s*W(t);return[p[0],p[1],p[2],th?q:q/ sp+odd,(t-t0)*SL*1.06];},ns,nt,false,far?null:(i,j)=>th?1:j<.02?.9:1);
    if(t0>.01||lod===3&&!up){ /* 上段或碰撞：不需簷口 */ }
    if(t0<.01){ // 簷口封板與簷底
      const m=R.bend?(far?6:12):far?(up>.2?ns:1):up>.05?ns:8;b.mat(th?M.STRAW:M.WOOD,th?[1,.95,.85]:wood);const iw=lr?(sk?R.id:hd):(sk?R.iw:hw),id=lr?(sk?R.iw:hw):(sk?R.id:hd),ti=sk?1:clamp(1-(lr?hd:hd)/ ed,0,1);let yi=sk?yE+rh-.14:xie&&lr?Math.min(R.cy+.02,yE+rh*pf((ew-hw)/ Math.max(ew-wg,.01)*tc)-.09):R.cy+.02;
      let low=()=>0;      // 翹角那一段，簷底再放低多少才不戳出瓦面
      if(!th){ // 屋面是凹的，椽子是直的：裡端放低，中段才不會戳出瓦面
        const oy=Y(0,.035)-thk-.035,od=D(.035),iv=d=>{let a=0,c=t1;for(let k=0;k<14;k++){const m=(a+c)/ 2;D(m)>d?a=m:c=m;}return a;};let dy=0;for(const u of[0,.2,.4,.55,.7,.85])dy=Math.max(dy,(lerp(yi-.02,oy,u)-(Y(0,iv(lerp(id-.12,od,u)))-(rich&&u>.5?.13:.07)))/ (1-u));yi-=Math.min(dy,.4);
        if(up>.05&&!R.bend)low=s=>{let e=0;for(const u of[.15,.3,.45,.6,.75,.88])e=Math.max(e,(lerp(yi,Y(s,0)-thk,u)-(Y(s,iv(lerp(id,D(0),u)))-.055))/ (1-u));return Math.min(e,.6);};}
      const tm=sk?.5:tw*.5,mid=s=>{const p=Q(s,tm);p[1]-=.16+.17*up*Math.pow(Math.abs(s),4);return p;};   // bend：翼角翹得高的大頂，簷底跟著瓦面彎，直的一片會從角上戳出來
      for(let i=0;i<m;i++){const s0=i/ m*2-1,s1=(i+1)/ m*2-1,A=Q(s0,0),B=Q(s1,0),lo=p=>[p[0],p[1]-thk,p[2]],C=s=>{const q=s*iw,k=gb?Math.abs(s)*(ew/ hw):1,qq=gb?s*ew:q,yc=yi-low(s);return lr?[sg*id,yc,-sg*qq]:[sg*qq,yc,sg*id];};
        b.face(lo(A),lo(B),B,A,0,0,1,.7,.9);b.cl=0;if(R.bend){const a=mid(s0),c=mid(s1);b.face(C(s0),C(s1),c,a,0,0,1,.36,.56);b.face(a,c,lo(B),lo(A),0,0,1,.56,.76);continue;}
        const f=b.face(C(s0),C(s1),lo(B),lo(A),0,0,1,.42,.72);if(s0+s1>0&&up>.05){b.ni-=6;b.T(f,f+1,f+3);b.T(f+1,f+2,f+3);}}      // 右半邊換一條對角線：不然斜線從裡端直上翹角，會穿出瓦面
      if(L0&&!th&&!(R.hid&&R.hid.includes(side))){ // 椽：圓椽一層，官式再加方飛子
        const nr=Math.round(2*E/ .31),wi=iw;b.mat(M.WOOD,R.raft||wood);for(let i=0;i<nr;i++){const q=-E+(i+.5)*2*E/ nr,aq=Math.abs(q),lim=gb?1e9:wi-.9,qi=aq<lim?q:Math.sign(q)*(lim+(aq-lim)/ (E-lim)*.9),s=q/ E,e=Q(s,.035);const ya=yi-.02-low(s),ai=lr?[sg*(id-.12),ya,-sg*qi]:[sg*qi,ya,sg*(id-.12)];if(R.bend&&Math.abs(s)>.62){const p=mid(s);ai[0]=p[0];ai[1]=p[1]-.03;ai[2]=p[2];}b.seed(i*7);b.pole(ai,[e[0],e[1]-thk-.035,e[2]],.042,.038,R.slim?3:5,R.slim?0:2,.62);
          if(rich&&!(R.slim&&i&1)){const f=Q(s,-.035);b.beam([lerp(ai[0],e[0],.55),lerp(ai[1],e[1]-thk,.55)-.01,lerp(ai[2],e[2],.55)],[f[0],f[1]-thk-.015,f[2]],.06,.06,{ao:.75});}}
      }else if(L0&&th){b.mat(M.BAMBOO);for(let i=0;i<2*E/ .5;i++){const q=-E+(i+.5)*.5,e=Q(q/ E,.03);b.pole(lr?[sg*id,yi,-sg*q]:[sg*q,yi,sg*id],[e[0],e[1]-thk,e[2]],.03,.026,4,2,.6);}}
    }
    if(!L0)return;
    if(th){ // 草簷：參差的草束
      const nf=Math.round(2*E/ .055),r=rng((R.sd||3)/ 311+side*.13);b.mat(M.STRAW,[1.02,.97,.84]);if(t0<.01)for(let i=0;i<nf;i++){const q=-E+(i+r())*2*E/ nf,a=Q(q/ E,.0),l=.06+r()*.15,w=.022+r()*.02,o=r()*.05;const A=lr?[a[0]-sg*.03,a[1]-thk*r(),a[2]+w]:[a[0]-w,a[1]-thk*r(),a[2]-sg*.03],B=lr?[A[0],A[1],a[2]-w]:[a[0]+w,A[1],A[2]],C=lr?[a[0]+sg*(l*.75),A[1]-l*.7-o,a[2]]:[a[0],A[1]-l*.7-o,a[2]+sg*(l*.75)];sg>0!==lr?b.tri(A,B,C,0,0,.85):b.tri(A,B,C,0,0,.85);}
      return;
    }
    // 瓦壟（筒瓦）＋ 瓦當、滴水
    const NA=SL<1||R.slim?3:4,r0=sp*.27,r=rng((R.sd||3)/ 257+side*.17);b.mat(M.RIB,tint);b.seed(R.sd||9);
    for(let i=0;i<n;i++){
      const q=-E+(i+.5)*sp,aq=Math.abs(q);let t9=t1;if(!gb){if(lr)t9=sk?Math.min(1,(ed-aq)/ (ed-idz)):1-aq/ ed;else t9=xie?(aq<wg?1:(ew-aq)/ (ew-wg)*tc):aq<=rw?1:(ew-aq)/ (ew-rw);t9=Math.min(t9,t1);}if(t9-t0<.04)continue;
      const nt=Math.max(1,Math.ceil((t9-t0)*Math.min(R.slim?5:8,SL*(R.slim?1.5:2.6)))),i0=b.nv,j0=(r()-.5)*.014,u0=q/ sp+odd;b.need((nt+1)*(NA+1)+40,nt*NA*6+60);let pv=null;
      for(let j=0;j<=nt;j++){
        const t=lerp(t0-.004,t9,j/ nt),s=q/ Math.max(W(Math.max(t,0)),.01),p=Q(clamp(s,-1,1),t),p2=Q(clamp(q/ Math.max(W(Math.max(t,0)+.02),.01),-1,1),t+.02);const x=lr?p[0]:sg*q,z=lr?-sg*q:p[2];let ax=lr?(p2[0]-p[0]):0,ay=p2[1]-p[1],az=lr?0:p2[2]-p[2];const l=hyp(ax,ay,az)||1;ax/=l;ay/=l;az/=l;const sx=lr?0:sg,sz=lr?-sg:0;const nx=-sz*ay,ny=sz*ax-sx*az,nz=sx*ay; // n = side × along
        for(let k=0;k<=NA;k++){const a=PI-k/ NA*PI,c=Math.cos(a),h=Math.sin(a),y=p[1]+j0;b.V(x+(sx*c+nx*h)*r0,y+(ny*h)*r0*1.05,z+(sz*c+nz*h)*r0,sx*c+nx*h,ny*h,sz*c+nz*h,-sx*h+nx*c,ny*c,-sz*h+nz*c,u0+c*.26,(t-t0)*SL*1.06,k===0||k===NA?.62:1);}
        pv=pv||[x,p[1]+j0,z,nx,ny,nz,ax,ay,az,sx,sz];
      }
      for(let j=0;j<nt;j++)for(let k=0;k<NA;k++){const a=i0+j*(NA+1)+k;b.Q(a,a+1,a+NA+2,a+NA+1);}
      if(t0<.01&&pv){ // 瓦當（圓）＋ 滴水（尖）
        const[x,y,z,nx,ny,nz,ax,ay,az,sx,sz]=pv,c0=b.V(x+nx*r0*.25,y+ny*r0*.25,z+nz*r0*.25,-ax,-ay,-az,sx,0,sz,u0,0);for(let k=0;k<=7;k++){const a=k/ 7*2*PI,c=Math.cos(a)*r0*.98,h=Math.sin(a)*r0*.98+r0*.12;b.V(x+sx*c+nx*h-ax*.012,y+ny*h-ay*.012,z+sz*c+nz*h-az*.012,-ax,-ay,-az,sx,0,sz,u0+c,h,k&1?.8:1);}for(let k=0;k<7;k++)b.T(c0,c0+k+1,c0+k+2);
        if(i<n-1){const mx=x+sx*sp/ 2,mz=z+sz*sp/ 2,my=Y((q+sp/ 2)/ E,0),dr=[[-.40,.012],[.40,.012],[.34,-.05],[0,-.115],[-.34,-.05]],f=b.nv;for(const[c,h]of dr)b.V(mx+sx*c*sp-ax*.015,my+h,mz+sz*c*sp-az*.015,-ax,-ay*.3,-az,sx,0,sz,u0+.5+c*.4,.3+h,.85);b.T(f,f+2,f+1);b.T(f,f+3,f+2);b.T(f,f+4,f+3);}
      }
    }
  };
  if(xie){slope(0,0,tc);slope(0,tc,1);slope(1,0,tc);slope(1,tc,1);slope(2,0,tc);slope(3,0,tc);}else{slope(0,0,1);slope(1,0,1);if(!gb){slope(2,0,1);slope(3,0,1);}}if(R.noRidge)return;
  // 山牆三角、博風板、懸魚
  if(gb||xie)for(const sx of[-1,1]){
    const xw=gb?hw:wg,tA=gb?tw:tc,base=gb?R.cy:Y(0,tc)-.05,N=far?3:6,gm=R.gable;b.mat(xie?M.PLANK:gm&&gm.m!==undefined?gm.m:M.PLASTER,xie?R.gtint||TC.dark:gm&&gm.c||TC.warm);
    for(let j=0;j<N*2;j++){const u0=j/ N-1,u1=(j+1)/ N-1,z0=u0*ed*(1-tA),z1=u1*ed*(1-tA),y0=yE+rh*pf(1-Math.abs(z0)/ ed)-thk-.02,y1=yE+rh*pf(1-Math.abs(z1)/ ed)-thk-.02;const a=[sx*xw,base,z0],c=[sx*xw,base,z1],d=[sx*xw,Math.max(y1,base),z1],e=[sx*xw,Math.max(y0,base),z0];sx>0?b.face(c,a,e,d,-z1,3,0,.9,.6):b.face(a,c,d,e,z0,3,0,.9,.6);}
    if(lod===3)continue;
    const xe=gb?ew:rw,Nb=far?3:7,bw=th?.10:rich?.30:.20;b.mat(M.PLANK,R.barge||wood);
    for(const sz of[-1,1])for(let j=0;j<Nb;j++){const t0=lerp(gb?0:tc,1,j/ Nb),t1=lerp(gb?0:tc,1,(j+1)/ Nb),y0=yE+rh*pf(t0)+lift(1,t0)-.02,y1=yE+rh*pf(t1)+lift(1,t1)-.02,z0=sz*ed*(1-t0),z1=sz*ed*(1-t1),xx=sx*(xe-.02);const A=[xx,y0-thk-bw,z0],B=[xx,y1-thk-bw,z1],C=[xx,y1,z1],D=[xx,y0,z0];if(sx*sz>0)b.face(A,B,C,D,0,0,1,.95,.85);else b.face(B,A,D,C,0,0,1,.95,.85);
      if(!far){const xi=xx-sx*.05,A2=[xi,A[1],z0],B2=[xi,B[1],z1],C2=[xi,C[1]-.04,z1],D2=[xi,D[1]-.04,z0];if(sx*sz>0){b.face(B2,A2,D2,C2,0,0,1,.5,.4);b.face(B,A,A2,B2,0,0,1,.6);}else{b.face(A2,B2,C2,D2,0,0,1,.5,.4);b.face(A,B,B2,A2,0,0,1,.6);}}}
    if(R.gorn&&lod<2&&sx<0){b.push(-xw-.02,base,0,-Math.PI/2);R.gorn(b,y9-base-.2,ed*(1-tA),lod);b.pop();} // 山花
    if(L0&&!th){if(R.gorn)b.mat(M.CERAMIC,[.94,.72,.34]).aux(0);else b.mat(M.PLANK,R.barge||wood);const y=y9+lift(1,1)-thk-bw+.05,x=sx*(xe+.005),s=rich?1.35:1;const q=[[0,0],[.12,-.03],[.15,-.16],[.07,-.24],[.11,-.34],[0,-.50],[-.11,-.34],[-.07,-.24],[-.15,-.16],[-.12,-.03]].map(p=>[x,y+p[1]*s,p[0]*s*sx*-1]);for(let i=1;i<q.length-1;i++)b.tri(q[0],q[i+1],q[i]); // 懸魚
      if(gb){b.mat(M.WOOD,wood);for(const t of[tw,.62,1])for(const sz of t===1?[1]:[-1,1]){const z=sz*ed*(1-t),y=yE+rh*pf(t)-thk-.13;b.pole([sx*(hw-.1),y,z],[sx*(ew-.06),y+.03,z],.085,.085,7,2,.7);}}} // 槫頭
  }
  // 正脊與戧脊、垂脊
  const RC=R.rtint||TC.ridge,rx=rw+(gb?-.05:.12);
  if(R.fine&&P.fineRidge&&!th&&lod<2){P.fineRidge(b,lod,R,{rx,y9,rw,wid,dep,Y,skirt:sk,hip:R.kind==='hip'||sk?[0,1]:xie?[0,tc]:null,gable:xie?[tc,rw-.12]:gb?[0,ew-.10,.8]:null});return;}   // 洞府的屋脊
  if(!sk)mainRidge();if(lod===3||th||far&&!up)return;
  function mainRidge(){
  if(th){ // 草脊：壓脊草束＋竹夾
    if(lod===3){b.mat(M.THATCH);b.box(0,y9-.05,0,rx*2,.22,.34,{skip:7});return;}
    b.mat(M.THATCH,[.92,.88,.80]);const n=far?1:8,sg=far?5:8;for(let i=0;i<n;i++){const x0=lerp(-rx,rx,i/ n),x1=lerp(-rx,rx,(i+1)/ n),h=x=>y9-.10+.05*(x/ rx)**2;b.pole([x0,h(x0),0],[x1,h(x1),0],.27,.27,sg,3,1);}
    if(L0){b.mat(M.BAMBOO);for(let x=-rx+.3;x<rx;x+=.8){for(const s of[-1,1])b.pole([x+s*.16,y9+.30,-s*.05],[x-s*.16,y9-.42,s*.62],.028,.022,5,3,1);}for(const s of[-1,1]){b.pole([-rx,y9-.10,s*.36],[rx,y9-.10,s*.36],.03,.03,5,3);b.pole([-rx,y9-.55*rh*.5,s*ed*.36],[rx,y9-.55*rh*.5,s*ed*.36],.024,.024,4,3);}}
    return;
  }
  const RW=rich?.30:.22,RH=rich?.48:.26,ry=x=>y9-.06+(gb?.13*(x/ ew)**2:.10*Math.pow(Math.abs(x/ rx),3));
  b.mat(M.RIB,RC).aux(0);
  if(far)b.box(0,y9-.08,0,rx*2,RH+.12,RW,{skip:4});else{const n=L0?8:3;for(let i=0;i<n;i++){const x0=lerp(-rx,rx,i/ n),x1=lerp(-rx,rx,(i+1)/ n),a=ry(x0),c=ry(x1);b.seed(40+i*13);if(L0){for(let k=0;k<(rich?4:2);k++){const h=RH/ (rich?4:2),w=RW*(k&1?.82:1);b.beam([x0,a+h*(k+.5),0],[x1,c+h*(k+.5),0],w,h*1.02,{noCap:i>0&&i<n-1});}b.pole([x0,a+RH,0],[x1,c+RH,0],RW*.42,RW*.42,7,3);}else b.beam([x0,a+RH*.55,0],[x1,c+RH*.55,0],RW,RH*1.15);}}
  for(const s of[-1,1]){ // 脊端：官式鴟尾，民居小翹頭
    const y=ry(rx);if(rich){const q=[[-.42,0],[.30,0],[.34,.42],[.22,.72],[.30,1.02],[.10,1.18],[-.16,1.06],[-.10,.80],[-.02,.62],[-.20,.42]],h=L0?1:.9;if(far){b.box(s*(rx-.02),y,0,.5,1.05,.26);}else{b.mat(M.RIB,RC);for(const sz of[-1,1])for(let i=1;i<q.length-1;i++){const pt=k=>[s*(rx-.05+q[k][0]),y+q[k][1]*h,sz*.13];s*sz>0?b.tri(pt(0),pt(i),pt(i+1)):b.tri(pt(0),pt(i+1),pt(i));}for(let i=0;i<q.length;i++){const a=q[i],c=q[(i+1)%q.length],f=(k,z)=>[s*(rx-.05+k[0]),y+k[1]*h,z];s>0?b.face(f(a,.13),f(a,-.13),f(c,-.13),f(c,.13)):b.face(f(a,-.13),f(a,.13),f(c,.13),f(c,-.13));}}}
    else if(!far){b.beam([s*(rx-.22),y+RH*.8,0],[s*(rx+.10),y+RH*1.25,0],RW*.9,RH*.8,{w1:RW*.6,h1:RH*.5});b.beam([s*(rx+.10),y+RH*1.25,0],[s*(rx+.26),y+RH*1.9,0],RW*.6,RH*.5,{w1:.05,h1:.05});}
  }
  }
  const hipR=(fx,t0,t1,tip)=>{const n=L0?6:far?2:4,h=rich?.30:.20,w=rich?.20:.15;b.mat(M.RIB,RC);for(const sx of[-1,1])for(const sz of[-1,1]){let pv=null;for(let i=0;i<=n;i++){const t=lerp(t0,t1,i/ n),p=[sx*fx(t),Y(1,t)+h*.42,sz*dep(t)];if(pv){b.seed(i*31);b.beam(p,pv,w,h,{noCap:i>1});if(L0)b.pole([p[0],p[1]+h*.5,p[2]],[pv[0],pv[1]+h*.5,pv[2]],w*.42,w*.42,6,i===1?2:0);}pv=p;}
      if(tip&&!far){const p=[sx*fx(t0),Y(1,t0)+h*.5,sz*dep(t0)],k=rich?1.4:1;b.beam(p,[p[0]+sx*.16*k,p[1]+.10*k,p[2]+sz*.16*k],w,h*.9,{w1:w*.7,h1:h*.6});b.beam([p[0]+sx*.16*k,p[1]+.10*k,p[2]+sz*.16*k],[p[0]+sx*.26*k,p[1]+.30*k,p[2]+sz*.26*k],w*.7,h*.6,{w1:.04,h1:.04});
        if(rich&&L0)for(let i=0;i<4;i++){const t=.06+i*.055,q=[sx*fx(t),Y(1,t)+h*.92,sz*dep(t)];b.lathe(q[0],q[1],q[2],[[.05,0],[.06,.05],[.035,.12],[.05,.17],[.02,.24],[0,.25]],6);}}}};
  if(R.kind==='hip'||sk)hipR(wid,0,1,1);else if(xie){hipR(wid,0,tc,1);if(!far)hipR(()=>rw-.12,tc,1,0);}else if(gb&&!far){const h=.10;b.mat(M.RIB,RC);for(const sx of[-1,1])for(const sz of[-1,1])for(let i=0;i<6;i++){const a=i/ 6,c=(i+1)/ 6,x=sx*(ew-.10);b.beam([x,Y(1,a)+h*.5,sz*ed*(1-a)],[x,Y(1,c)+h*.5,sz*ed*(1-c)],.20,h,{noCap:i>0});}}
};

// ---- 木構架與牆 ------------------------------------------------------------------------------------------------------------
// 圓柱 + 石礎
P.column=function(b,lod,x,y,z,h,r,c,o){
  const st=o&&o.stone!==false;if(lod>=2){b.mat(o&&o.m||M.WOOD,c);b.box(x,y,z,r*1.8,h,r*1.8,{skip:12});return;}
  if(st){b.mat(M.STONE);if(lod===0)b.lathe(x,y,z,[[r*1.75,0],[r*1.8,.05],[r*1.62,.11],[r*1.25,.15],[r*1.05,.16]],10,.95);else b.box(x,y,z,r*3.2,.12,r*3.2);}
  b.mat(o&&o.m||M.WOOD,c);const s=lod===0?10:6,y1=y+(st?.12:0);b.pole([x,y1,z],[x,y+h*.5,z],r*1.02,r,s,0,.96);b.pole([x,y+h*.5,z],[x,y+h,z],r,r*.90,s,0,.82);
};
// 直欞、格子：門窗。x0..x0+w × y0..y0+h，貼在 z 面、向 +z。pat 0 直欞 1 方格 2 斜格；lit 夜裡的燈
P.lattice=function(b,lod,x0,y0,z,w,h,pat,wc,lit,o){
  const f=.055,m=o&&o.m||M.WOOD,ck=b.ck,wk=b.wk==null?ck:b.wk;if(lod>=2){b.mat(M.LATT,wc).aux(pat);b.lamp(lit);b.ck=wk;b.face([x0,y0,z+.02],[x0+w,y0,z+.02],[x0+w,y0+h,z+.02],[x0,y0+h,z+.02],0,0,0,.8,.62);b.lamp(0);b.ck=ck;return;}
  b.mat(m,wc);const fr=(cx,y,ww,hh)=>b.box(cx,y,z+.035,ww,hh,.07,{skip:16,a0:.85,a1:.7});fr(x0+f/ 2,y0,f,h);fr(x0+w-f/ 2,y0,f,h);fr(x0+w/ 2,y0,w-f*2,f);fr(x0+w/ 2,y0+h-f,w-f*2,f);
  const X0=x0+f,X1=x0+w-f,Y0=y0+f,Y1=y0+h-f;if(lod===1){b.mat(M.LATT,wc).aux(pat);b.lamp(lit);b.ck=wk;b.face([X0,Y0,z+.03],[X1,Y0,z+.03],[X1,Y1,z+.03],[X0,Y1,z+.03],0,0,0,.78,.6);b.lamp(0);b.ck=ck;return;}
  b.mat(M.PAPER);b.lamp(lit);b.ck=wk;b.face([X0,Y0,z+.012],[X1,Y0,z+.012],[X1,Y1,z+.012],[X0,Y1,z+.012],0,0,0,.62,.48);b.lamp(0);b.ck=ck;b.mat(m,wc);
  const V=(x,y,y1,t)=>{const i=b.nv;b.face([x-t,y,z+.05],[x+t,y,z+.05],[x+t,y1,z+.05],[x-t,y1,z+.05],0,y,0,.85,.7);b.face([x+t,y,z+.05],[x+t,y,z+.012],[x+t,y1,z+.012],[x+t,y1,z+.05],0,y,0,.6);b.face([x-t,y,z+.012],[x-t,y,z+.05],[x-t,y1,z+.05],[x-t,y1,z+.012],0,y,0,.6);},Hh=(y,x,x1,t,zz)=>{zz=zz||.044;b.face([x,y-t,z+zz],[x1,y-t,z+zz],[x1,y+t,z+zz],[x,y+t,z+zz],0,x,1,.8,.8);b.face([x,y+t,z+zz],[x1,y+t,z+zz],[x1,y+t,z+.012],[x,y+t,z+.012],0,x,1,.7);b.face([x,y-t,z+.012],[x1,y-t,z+.012],[x1,y-t,z+zz],[x,y-t,z+zz],0,x,1,.5);};
  if(pat===0){const n=Math.max(3,Math.round((X1-X0)/ .105));for(let i=1;i<n;i++)V(lerp(X0,X1,i/ n),Y0,Y1,.015);if(h>1)for(const k of h>1.7?[.3,.7]:[.5])Hh(lerp(Y0,Y1,k),X0,X1,.016,.056);}
  else if(pat===1){const n=Math.max(2,Math.round((X1-X0)/ .145)),k=Math.max(2,Math.round((Y1-Y0)/ .145));for(let i=1;i<n;i++)V(lerp(X0,X1,i/ n),Y0,Y1,.011);for(let j=1;j<k;j++)Hh(lerp(Y0,Y1,j/ k),X0,X1,.011);}
  else{const W=X1-X0,H=Y1-Y0,s=.205,bar=(ax,ay,bx,by,zz)=>{const dx=bx-ax,dy=by-ay,l=hyp(dx,dy);if(l<.03)return;const nx=-dy/ l*.011,ny=dx/ l*.011;b.face([ax-nx,ay-ny,zz],[bx-nx,by-ny,zz],[bx+nx,by+ny,zz],[ax+nx,ay+ny,zz],0,0,1,.8,.8);};for(let q=-H;q<W;q+=s){let a=Math.max(q,0),c=Math.min(q+H,W);bar(X0+a,Y0+(a-q),X0+c,Y0+(c-q),z+.046);bar(X0+a,Y1-(a-q),X0+c,Y1-(c-q),z+.036);}}
};
// 格子門一扇：上格、中條環、下裙板
P.leaf=function(b,lod,x0,y0,z,w,h,pat,wc,lit,o){
  const m=o&&o.m||M.WOOD,hb=h*.32;if(lod>=2){b.mat(m===M.LACQ?m:M.PLANK,wc);b.face([x0,y0,z+.02],[x0+w,y0,z+.02],[x0+w,y0+hb,z+.02],[x0,y0+hb,z+.02],0,0,0,.7,.8);P.lattice(b,lod,x0,y0+hb,z,w,h-hb,pat,wc,lit);return;}
  P.lattice(b,lod,x0,y0+hb,z,w,h-hb,pat,wc,lit,o);b.mat(m,wc);b.box(x0+w/ 2,y0,z+.035,w,hb,.05,{skip:20,a0:.68,a1:.8});if(lod===0){b.box(x0+.03,y0,z+.045,.055,hb,.07,{skip:20,a0:.7});b.box(x0+w-.03,y0,z+.045,.055,hb,.07,{skip:20,a0:.7});b.box(x0+w/ 2,y0+.02,z+.045,w-.1,.06,.07,{skip:16});b.box(x0+w/ 2,y0+hb-.12,z+.045,w-.1,.05,.07,{skip:16});b.box(x0+w/ 2,y0+.16,z+.062,w-.22,hb-.36,.02,{skip:20,ch:.02,a0:.8});}
};
// 雙扇板門：木板、帶門釘、鋪首
P.plankDoor=function(b,lod,cx,y0,z,w,h,wc,o){
  const m=o&&o.m||M.PLANK;b.mat(M.WOOD,o&&o.fc||TC.dark);if(lod<2){b.box(cx-w/ 2-.06,y0,z+.05,.12,h+.12,.14,{ch:.012,skip:20,a0:.8,a1:.7});b.box(cx+w/ 2+.06,y0,z+.05,.12,h+.12,.14,{ch:.012,skip:20,a0:.8,a1:.7});b.box(cx,y0+h,z+.06,w+.36,.15,.16,{ch:.012,skip:16,a0:.6,a1:.7});b.box(cx,y0,z+.07,w,.13,.16,{ch:.02,skip:20});}
  b.mat(m,wc);for(const s of[-1,1])b.box(cx+s*w/ 4,y0+(lod<2?.13:0),z+.02,w/ 2-(lod<2?.012:0),h-.13,.05,{skip:20,a0:.72,a1:.66});
  if(lod)return;b.mat(M.IRON);const nx=4,ny=Math.round(h/ .42);for(const s of[-1,1])for(let j=1;j<ny;j++)for(let i=0;i<nx;i++){const x=cx+s*(.08+(i+.5)*(w/ 2-.1)/ nx),y=y0+.13+j*(h-.13)/ ny;b.pole([x,y,z+.045],[x,y,z+.066],.022,.008,5,2);}
  b.mat(M.BRONZE);for(const s of[-1,1]){const x=cx+s*.10,y=y0+h*.48;b.pole([x,y,z+.045],[x,y,z+.06],.05,.045,8,2);let pv=null;for(let i=0;i<=8;i++){const a=i/ 8*2*PI,p=[x+Math.sin(a)*.05,y-.06+Math.cos(a)*.05,z+.072];if(pv)b.pole(pv,p,.007,.007,4,0);pv=p;}}
};
// 一面牆：自原點沿 +x 長 L、高 h，外面朝 +z。S = { w: 牆色, wood, post, m: 牆材, skirt: 'brick'|'plank'|0, bays, win: [{x,w,h,y,pat,lit}], door: {x,w,h} }
P.wall=function(b,lod,L,y0,h,S){
  const wc=S.wood||TC.dark,m=S.m===undefined?M.PLASTER:S.m,sh=S.skirt?Math.min(.72,h*.3):0;b.mat(m,S.w).aux(Math.min(255,h*16));b.seed((S.sd||3)&255);const n=Math.max(1,Math.round(L/ 2.6)),z=0;
  const pl=(y,hh,a0,a1,zz)=>b.face([0,y0+y,zz],[L,y0+y,zz],[L,y0+y+hh,zz],[0,y0+y+hh,zz],0,y,0,a0,a1);
  if(lod>=2){pl(0,h,.8,.62,z);if(lod===2&&sh){b.mat(M.BRICK);pl(0,sh,.8,.9,z+.02);}}
  else{
    if(lod===1)pl(sh,h-sh,.85,.55,z);else{pl(sh,h*.55-sh,.82,.92,z);pl(h*.55,h*.45,.92,.52,z);}
    if(sh){if(S.skirt==='brick'){b.mat(M.BRICK).seed(S.sd||5);pl(0,sh,.72,.92,z+.05);b.mat(M.STONE);b.box(L/ 2,y0+sh,z+.03,L,.055,.10,{skip:20});}else{b.mat(M.PLANK,wc);pl(0,sh,.70,.9,z+.03);b.mat(M.WOOD,wc);b.box(L/ 2,y0+sh,z+.03,L,.07,.09,{skip:20});}}
    b.mat(M.WOOD,wc);const pr=.085,c=.014;
    for(let i=0;i<=n;i++){const x=clamp(i/ n*L,.07,L-.07);b.seed(i*37+(S.sd||0));b.box(x,y0,z+.035,pr*2,h,.10,{ch:c,skip:28,a0:.75,a1:.6});}
    b.box(L/ 2,y0,z+.045,L,.15,.12,{ch:c,skip:20,a0:.7});b.box(L/ 2,y0+h-.20,z+.045,L,.20,.12,{ch:c,skip:16,a0:.5,a1:.5});if(!S.noMid&&h>2.4)b.box(L/ 2,y0+h*.56,z+.03,L,.13,.085,{ch:c,skip:16,a0:.8,a1:.85});
  }
  if(S.win&&lod<3)for(const q of S.win){P.lattice(b,lod,q.x-q.w/ 2,y0+q.y,z+.05,q.w,q.h,q.pat||0,wc,q.lit||0);if(lod<2){b.mat(M.WOOD,wc);b.box(q.x,y0+q.y-.06,z+.10,q.w+.16,.06,.16,{ch:.01,skip:16});if(q.sh){b.push(q.x,y0+q.y+q.h+.03,z+.13,0,-1.02);b.mat(M.PLANK,wc);b.box(0,-q.h,0,q.w+.06,q.h,.03,{skip:0,a0:.9});if(!lod){b.mat(M.WOOD,wc);for(const s of[-1,1])b.box(s*q.w*.36,-q.h+.04,-.03,.05,q.h-.08,.03,{skip:0});}b.pop();if(!lod){b.mat(M.BAMBOO);b.pole([q.x+q.w*.3,y0+q.y,z+.13],[q.x+q.w*.3,y0+q.y+q.h*.52,z+.13+q.h*.80],.012,.012,4,0);}}}}
  if(S.door&&lod<3)P.plankDoor(b,lod,S.door.x,y0,z+.03,S.door.w,S.door.h,S.door.c||TC.mid);
};
// 欄杆：沿 +x 長 L、高 h（尋杖、盆唇、地栿、臥欞或華版）
P.rail=function(b,lod,L,y0,h,c,o){
  const m=o&&o.m||M.WOOD,n=Math.max(1,Math.round(L/ 1.6));b.mat(m,c);if(lod===3){b.box(L/ 2,y0,0,L,h,.08,{skip:4});return;}
  if(lod===2){b.box(L/ 2,y0+h-.09,0,L,.09,.09);b.box(L/ 2,y0+h*.1,0,L,h*.5,.05,{skip:12,a0:.7,a1:.7});return;}
  for(let i=0;i<=n;i++){const x=i/ n*L;b.seed(i*41);b.box(x,y0,0,.10,h+.10,.10,{ch:.014});if(lod===0)b.lathe(x,y0+h+.10,0,[[.05,0],[.062,.02],[.03,.05],[.05,.09],[.035,.14],[0,.16]],7);}
  b.pole([0,y0+h-.02,0],[L,y0+h-.02,0],.042,.042,lod?5:8,0);b.box(L/ 2,y0+h*.62,0,L,.07,.08,{ch:.01,skip:0});b.box(L/ 2,y0+.03,0,L,.08,.08,{skip:0});
  if(lod){b.mat(M.LATT,c).aux(1);for(const s of[0,1])s?b.face([L,y0+.1,-.012],[0,y0+.1,-.012],[0,y0+h*.62,-.012],[L,y0+h*.62,-.012]):b.face([0,y0+.1,.012],[L,y0+.1,.012],[L,y0+h*.62,.012],[0,y0+h*.62,.012]);}
  else for(let i=0;i<n;i++){const x0=i/ n*L+.05,x1=(i+1)/ n*L-.05,ya=y0+.11,yb=y0+h*.62;const k=Math.round((x1-x0)/ .12);for(let j=1;j<k;j++)b.box(lerp(x0,x1,j/ k),ya,0,.026,yb-ya,.026,{skip:12});b.box((x0+x1)/ 2,(ya+yb)/ 2,0,x1-x0,.026,.03,{skip:0});b.box((x0+x1)/ 2,yb+.05,0,.10,h*.30,.06,{skip:12});}
};
// 簡式斗栱一朵（官式簷下）
P.dougong=function(b,lod,x,y,z,s,c,yaw){
  if(lod>=2)return;b.push(x,y,z,yaw||0);b.mat(M.LACQ,c||TC.green);b.tbox(0,0,0,.20*s,.20*s,.32*s,.32*s,.18*s,{skip:0,a0:.7,a1:.6});const arm=(y,l,k)=>{b.box(0,y,k?.12*s:0,k?.12*s:l,.16*s,k?l:.12*s,{ch:.01,skip:0,a0:.6,a1:.5});if(lod===0)for(const e of[-1,0,1]){const q=e*(l/ 2-.09*s);b.tbox(k?0:q,y+.16*s,k?q+.12*s:0,.12*s,.12*s,.19*s,.19*s,.11*s,{skip:0,a0:.6,a1:.5});}};arm(.18*s,1.0*s,0);arm(.18*s,.8*s,1);arm(.45*s,1.35*s,0);if(lod===0)arm(.45*s,1.1*s,1);b.pop();
};

// ---- 燈籠、招牌、布招、傘 -----------------------------------------------------------------------------------------------------

P.lantern=function(b,lod,x,y,z,r,col,o){ // y：燈心高
  col=col||[1,.60,.30];const h=r*1.15;if(lod===3)return;b.mat(M.GLOW,col,.82);if(lod===2){b.lathe(x,y,z,[[r*.5,-h*.85],[r,0],[r*.5,h*.85]],5);return;}
  const n=lod?6:10;b.lathe(x,y,z,lod?[[r*.55,-h*.85],[r,0],[r*.55,h*.85]]:[[r*.5,-h*.88],[r*.82,-h*.55],[r,-h*.15],[r,h*.15],[r*.82,h*.55],[r*.5,h*.88]],n,j=>.8+.2*Math.sin(j));b.mat(M.WOOD,TC.dark);if(lod===0){for(const s of[-1,1])b.lathe(x,y+s*h*.95-.02,z,[[0,0],[r*.55,0],[r*.55,.045],[0,.045]],8);for(let i=0;i<10;i++){const a=i/ 10*2*PI,c=Math.cos(a),s=Math.sin(a);for(let j=0;j<4;j++){const f=q=>r*1.012*(1-.5*Math.pow(Math.abs(q),2.2));const q0=j/ 2-1,q1=(j+1)/ 2-1;b.pole([x+c*f(q0),y+q0*h*.88,z+s*f(q0)],[x+c*f(q1),y+q1*h*.88,z+s*f(q1)],.006,.006,3,0,.7);}}b.mat(M.CLOTH,[.85,.22,.16]).aux(20);b.pole([x,y-h,z],[x,y-h-r*1.3,z],.018,.03,5,2);}
  if(!(o&&o.noCord)){b.mat(M.IRON);b.pole([x,y+h,z],[x,y+h+(o&&o.cord||.25),z],.008,.008,3,0);}
};
P.textBoard=function(b,lod,cx,y0,z,w,h,word,c,gold,o){ // 橫匾 / 豎牌，向 +z；word = 圖集索引
  b.mat(M.PLANK,c||TC.dark);b.box(cx,y0,z,w,h,.05,{ch:.01,skip:0});if(lod>2||lod===2&&Math.min(w,h)<.55)return;if(lod<2&&!(o&&o.plain)){b.mat(M.WOOD,o&&o.fc||TC.mid);const t=.045;b.box(cx,y0-t*.5,z+.01,w+t*1.6,t,.08,{ch:.008,skip:0});b.box(cx,y0+h-t*.5,z+.01,w+t*1.6,t,.08,{ch:.008,skip:0});b.box(cx-w/ 2-t*.3,y0,z+.01,t,h,.08,{ch:.008,skip:0});b.box(cx+w/ 2+t*.3,y0,z+.01,t,h,.08,{ch:.008,skip:0});}
  b.mat(M.TEXT,c||TC.dark).aux(word);b.seed(gold?200:60);const n=XX.qzKit.WORDS[word].length,row=n>1&&w>h*1.3,m=row?n:1,q=row?Math.min(h*.86,w*.92/ n):0; // 橫匾：逐字由圖集格內取出、自左而右；豎牌：整格
  for(const s of o&&o.two?[1,-1]:[1])for(let j=0;j<m;j++){const zz=z+s*(lod?.05:.033),i=b.nv,hw=row?q/ 2:Math.min(w,h)/ 2,X=row?cx+s*(j-(n-1)/ 2)*q:cx,x0=X-s*hw,x1=X+s*hw,ym=y0+h/ 2,hh=row?hw:(w>h?h:Math.min(h,w*1.9))/ 2,u0=!row?0:n===2?.25:j<2?.5:0,v0=!row?0:j%2?0:.5,du=row?.5:1;b.need(4,6);b.V(x0,ym-hh,zz,0,0,s,s,0,0,u0,v0);b.V(x1,ym-hh,zz,0,0,s,s,0,0,u0+du,v0);b.V(x1,ym+hh,zz,0,0,s,s,0,0,u0+du,v0+du);b.V(x0,ym+hh,zz,0,0,s,s,0,0,u0,v0+du);b.Q(i,i+1,i+2,i+3);}
};
P.banner=function(b,lod,x,y1,z,w,h,col,word){ // 布招 / 酒旗：掛在 (x, y1, z) 的橫桿下，隨風；word：招字
  if(lod===3)return;const nv=lod===0?10:lod===1?4:2,nu=lod===0?9:lod===1?4:1,ph=(P.hash(b.t[0]+x,b.t[2]+z)*6.283),t9=word!==undefined;b.mat(t9?M.FLAG9:M.CLOTH,col);if(t9)b.aux(word);b.sheet((s,t)=>[x+(s-.5)*w*(1-.04*t),y1-t*h,z+(lod>1?0:(.018+.050*t)*w*Math.sin(s*8.5+ph+t*1.6)+.03*Math.sin(t*4+ph))],nu,nv,t9?1:w,t9?1:h,t9?0:(s,t)=>t*t*.85);if(lod===0){b.mat(M.BAMBOO);b.pole([x-w/ 2-.06,y1,z],[x+w/ 2+.06,y1,z],.018,.018,5,3);}
};
P.foliage=function(b,lod,a,c){ // 葉叢：橢球殼內的菱葉片，外疏內密；a = [x,y,z,rx,ry,rz]
  const[x,y,z,A,B,C]=a,r=P.rng(P.hash(x*3+y,z*3)),big=Math.max(A,C),s0=Math.min(.13,big*.34)*(lod===0?1:lod===1?1.7:3.2),n=Math.min(lod===0?420:lod===1?110:26,Math.round((lod===0?1.5:lod===1?1.1:.9)*A*C*9/ (s0*s0)));
  b.mat(M.LEAF,[c[0]*.55,c[1]*.55,c[2]*.55]);b.lump(x,y,z,A*.62,B*.62,C*.62,lod?5:8,lod?3:5,.15,r);for(let i=0;i<n;i++){const g=r()*6.283,w=r()*2-1,q=Math.sqrt(1-w*w),R=.62+.42*r(),p=[x+Math.cos(g)*q*A*R,y+w*B*R,z+Math.sin(g)*q*C*R],s=s0*(.7+r()*.6),t=r()*6.283,v=(r()-.6)*1.5,ux=Math.cos(t)*s,uz=Math.sin(t)*s,k=.72+r()*.5;b.mat(M.LEAF,[c[0]*k,c[1]*k,c[2]*k]).aux(18);b.face([p[0]-ux,p[1],p[2]-uz],[p[0]-uz*.34,p[1]+v*s*.35,p[2]+ux*.34],[p[0]+ux,p[1]+s*.25,p[2]+uz],[p[0]+uz*.34,p[1]-v*s*.35,p[2]-ux*.34],0,0,0,.5+.5*(w*.5+.5));}
};
P.brazier=function(b,lod,x,y,z,s){ // 火盆：三足鐵盆、炭、夜裡的火舌（aux = 離炭面高度，白天縮回）
  if(lod===3)return;b.push(x,y,z);const k=b.ck;b.ck=7;if(lod===2){b.mat(M.IRON);b.tbox(0,0,0,.35*s,.35*s,.72*s,.72*s,.85*s);b.mat(M.GLOW,[1,.5,.16]).aux(0);b.tbox(0,.82*s,0,.5*s,.5*s,.1*s,.1*s,.3*s,{});b.ck=k;b.pop();return;}
  const n=lod?7:12;b.mat(M.IRON);b.lathe(0,.62*s,0,[[.10*s,0],[.30*s,.06*s],[.40*s,.24*s],[.44*s,.25*s],[.36*s,.20*s],[0,.16*s]],n);for(let i=0;i<3;i++){const a=i*2.094+.4,c=Math.cos(a),d=Math.sin(a);b.pole([c*.20*s,.70*s,d*.20*s],[c*.42*s,0,d*.42*s],.03*s,.026*s,lod?4:6,0);}b.pole([.30*s,.30*s,0],[-.15*s,.30*s,.26*s],.014*s,.014*s,4,0);
  const r=P.rng(.413);for(let i=0;i<(lod?5:13);i++){const a=r()*6.28,q=Math.sqrt(r())*.28*s;b.mat(i%3?M.SOIL:M.GLOW,i%3?[.12,.09,.08]:[1,.34,.10],.8).aux(0);b.lump(Math.cos(a)*q,.84*s,Math.sin(a)*q,.075*s,.06*s,.07*s,5,3,.2,r);}
  b.mat(M.GLOW,[1,.62,.26]);for(let i=0;i<(lod?2:4);i++){const h=(.62+.26*r())*s,w=(.24-.03*i)*s,a=i*1.57+.3,ox=i?Math.cos(a)*.10*s:0,oz=i?Math.sin(a)*.10*s:0;b.push(ox,.84*s,oz,i*.8);b.sheet((u,v)=>[(u-.5)*2*w*(1-.55*v),v*h,(u-.5)*(u-.5)*.1],2,3,.5,h,(u,v)=>Math.min(1,.02+v*.98));b.pop();}b.ck=k;b.pop();
};
P.hookLamp=function(b,lod,x,y,z,s,r,col){ // 桿頭挑燈：直桿、橫挑、燈籠；(x,y,z) 桿腳，s 挑向 ±x
  if(lod===3)return;const h=2.75;b.mat(M.WOOD,TC.dark);if(lod===2)b.box(x,y,z,.08,h,.08);else{b.pole([x,y,z],[x,y+h,z],.045,.036,lod?5:8,2);b.pole([x-s*.12,y+h-.10,z],[x+s*.52,y+h+.05,z],.022,.018,5,3);b.mat(M.IRON);b.beam([x,y+h-.42,z],[x+s*.34,y+h-.02,z],.02,.02);}P.lantern(b,lod,x+s*.44,y+h-.52,z,r||.17,col||[1,.62,.30],{cord:.34});
};
P.umbrella=function(b,lod,r,h,col,sd){ // 大傘：竹骨油布，八幅、微垂的緣
  if(lod===3){b.mat(M.BAMBOO);b.box(0,0,0,.1,h,.1);return;}b.mat(M.BAMBOO);if(lod<2)b.pole([0,0,0],[0,h+.12,0],.035,.028,lod?5:8,2);else b.box(0,0,0,.07,h,.07);
  const N=lod===0?10:lod===1?8:6,y=h-.32,H=.62,i0=b.nv;b.mat(M.CLOTH,col);b.seed(sd||5);const nr=lod===0?5:lod===1?3:1,ns=lod===0?2:1;for(let k=0;k<N;k++){const a0=k/ N*2*PI,a1=(k+1)/ N*2*PI;b.sheet((s,t)=>{const a=lerp(a0,a1,s),rr=r*(.03+.97*t)*(1-.035*Math.sin(s*PI)*t),sag=Math.sin(s*PI)*.07*t*r/ 1.6;return[Math.cos(a)*rr,y+H*(1-Math.pow(t,1.25))-sag,Math.sin(a)*rr];},ns,nr,r*.7,r,(s,t)=>t*.12,(s,t)=>1);}
  if(lod<2){b.mat(M.CLOTH,[col[0]*.85,col[1]*.8,col[2]*.75]);for(let k=0;k<N;k++){const a0=k/ N*2*PI,a1=(k+1)/ N*2*PI;b.sheet((s,t)=>{const a=lerp(a0,a1,s),rr=r*(1-.035*Math.sin(s*PI));return[Math.cos(a)*rr*(1+t*.01),y-Math.sin(s*PI)*.07*r/ 1.6-t*.20,Math.sin(a)*rr*(1+t*.01)];},lod?1:3,1,r*.7,.2,(s,t)=>.12+t*.35);}}
  if(lod===0){b.mat(M.BAMBOO,[.9,.8,.7]);for(let k=0;k<N;k++){const a=k/ N*2*PI,c=Math.cos(a),s=Math.sin(a);b.pole([c*.05,y+H-.05,s*.05],[c*r*.98,y-.02,s*r*.98],.011,.009,4,0,.7);b.pole([c*.04,y-.12,s*.04],[c*r*.52,y+H*.46,s*r*.52],.009,.009,3,0,.7);}b.lathe(0,h+.22,0,[[.05,0],[.07,.05],[.03,.12],[0,.17]],7);}
};

// ---- 器物與貨物（小件；near 為主）------------------------------------------------------------------------------------------------
const CER={brown:[.40,.26,.17],green:[.45,.55,.47],white:[.86,.87,.83],black:[.16,.14,.13],blue:[.42,.50,.58],grey:[.46,.45,.42]};P.CER=CER;
P.jar=function(b,lod,x,y,z,r,h,c,seal){if(lod>=2){b.mat(M.CERAMIC,c);b.box(x,y,z,r*1.6,h,r*1.6);return;}b.mat(M.CERAMIC,c);b.lathe(x,y,z,[[r*.62,0],[r*.92,h*.28],[r,h*.55],[r*.82,h*.80],[r*.52,h*.90],[r*.58,h],[r*.46,h]].filter((q,i)=>!lod||i%2===0||i===5),lod?6:r>.15?16:12,j=>j?1:.6);if(seal){b.mat(M.CLOTH,[.95,.30,.22]).aux(0);b.lathe(x,y+h-.01,z,[[r*.66,-.05],[r*.60,.02],[r*.40,.07],[0,.08]],lod?6:10);}else{b.mat(M.DARK,CER.black);b.lathe(x,y+h-.03,z,[[r*.46,0],[0,0]],6);}};
P.bowls=function(b,x,y,z,n,c){b.mat(M.CERAMIC,c);for(let i=0;i<n;i++)b.lathe(x,y+i*.028,z,[[.03,0],[.05,.02],[.085,.06],[.08,.06],[.045,.025]],9);};
P.vase=function(b,x,y,z,s,c){b.mat(M.CERAMIC,c);b.lathe(x,y,z,[[.05,0],[.10,.08],[.115,.16],[.07,.27],[.035,.34],[.045,.40],[.03,.40]].map(q=>[q[0]*s,q[1]*s]),10,j=>j?1:.7);};
P.basket=function(b,lod,x,y,z,r,h,fill,rnd){b.mat(M.MATTING,[1.05,1,.9]);if(lod>=2){b.box(x,y,z,r*1.7,h,r*1.7);return;}b.lathe(x,y,z,[[r*.74,0],[r*.92,h*.5],[r,h],[r*1.06,h+.015],[r*.94,h+.01],[r*.88,h*.6]],lod?7:12,j=>j?1:.6);if(fill){if(fill.n&&lod===0){b.mat(fill.m||M.CERAMIC,fill.c);for(let i=0;i<fill.n;i++){const a=rnd()*6.28,q=Math.sqrt(rnd())*r*.76,s=fill.r*(.85+rnd()*.3);b.lump(x+Math.cos(a)*q,y+h-.03+(r-q)*.35+rnd()*.02,z+Math.sin(a)*q,s,s*.92,s,6,4,.04,rnd);}}else{b.mat(fill.m||M.SOIL,fill.c);b.lathe(x,y+h-.05,z,[[r*.93,0],[r*.6,r*.28],[0,r*.46]],lod?7:10);}}else{b.mat(M.DARK,[.5,.4,.3]);b.lathe(x,y+h*.35,z,[[r*.86,0],[0,0]],7);}};
P.sack=function(b,lod,x,y,z,s,c,rnd,open){b.mat(M.CLOTH,c||[.95,.86,.66]).aux(0);if(lod>=2){b.box(x,y,z,.5*s,.55*s,.42*s);return;}const k=1+(rnd()-.5)*.16;b.lathe(x,y,z,open?[[.20*s,0],[.27*s,.10*s],[.27*s,.32*s],[.23*s*k,.46*s],[.25*s,.50*s],[.22*s,.50*s]]:[[.20*s,0],[.28*s,.12*s],[.26*s*k,.36*s],[.14*s,.52*s],[.05*s,.56*s],[.10*s,.64*s],[0,.63*s]],lod?8:12,j=>j?1:.6,.82);if(open){b.mat(M.SOIL,open);b.lathe(x,y+.46*s,z,[[.22*s,0],[.12*s,.06*s],[0,.09*s]],8,1,.82);}};
P.crate=function(b,lod,x,y,z,w,h,d,c){b.mat(M.PLANK,c||TC.wood);b.box(x,y,z,w,h,d,{a0:.75});if(lod===0){b.mat(M.WOOD,c||TC.wood);for(const sx of[-1,1])for(const sz of[-1,1])b.box(x+sx*(w/ 2-.02),y,z+sz*(d/ 2-.02),.07,h+.01,.07,{ch:.008,a0:.8});for(const s of[-1,1]){b.box(x,y+h-.07,z+s*(d/ 2+.005),w,.06,.025,{ch:.006});b.box(x,y+.04,z+s*(d/ 2+.005),w,.06,.025,{ch:.006});}}};
P.bolts=function(b,lod,x0,x1,y,z,rnd,n){const cs=[[.62,.20,.17],[.24,.32,.44],[.80,.70,.48],[.32,.42,.33],[.86,.83,.74],[.45,.28,.38]];n=n||Math.round((x1-x0)/ .17);for(let i=0;i<n;i++){const c=cs[(rnd()*cs.length)|0],x=lerp(x0,x1,(i+.5)/ n);b.mat(M.CLOTH,c,1.1).aux(0);if(lod)b.box(x,y,z,.15,.15,.5);else{b.pole([x,y+.078,z-.27],[x,y+.078,z+.27],.076,.076,9,3);b.mat(M.PAPER);b.box(x,y+.15,z+.1,.05,.004,.1,{skip:4});}}};
P.table=function(b,lod,x,y,z,w,d,h,c,yaw){b.push(x,y,z,yaw||0);b.mat(M.PLANK,c||TC.mid);if(lod>=2){b.box(0,h-.08,0,w,.08,d,{skip:0});if(lod===2){b.mat(M.DARK,[.3,.22,.16]);b.box(0,0,0,w*.8,h-.08,d*.7,{skip:12});}b.pop();return;}b.box(0,h-.05,0,w,.05,d,{ch:.008,skip:0});b.mat(M.WOOD,c||TC.mid);for(const sx of[-1,1])for(const sz of[-1,1])b.beam([sx*(w/ 2-.10),h-.05,sz*(d/ 2-.09)],[sx*(w/ 2-.05),0,sz*(d/ 2-.05)],.055,.055,{ch:.008,ao:.85});for(const sz of[-1,1])b.box(0,h-.15,sz*(d/ 2-.09),w-.2,.08,.03,{skip:0});if(lod===0)for(const sx of[-1,1])b.box(sx*(w/ 2-.07),h*.3,0,.035,.04,d-.15,{skip:0});b.pop();};
P.bench=function(b,lod,x,y,z,w,yaw,c){b.push(x,y,z,yaw||0);b.mat(M.WOOD,c||TC.mid);if(lod>=2)b.box(0,.36,0,w,.07,.26,{skip:0});else{b.box(0,.38,0,w,.05,.26,{ch:.01,skip:0});for(const sx of[-1,1])for(const sz of[-1,1])b.beam([sx*(w/ 2-.16),.38,sz*.07],[sx*(w/ 2-.10),0,sz*.13],.045,.045,{ch:.006});}b.pop();};
P.wheel=function(b,lod,x,y,z,r,c){ // 輪面朝 ±x
  b.mat(M.WOOD,c||TC.mid);const N=lod===0?16:10,w=.06;if(lod>=2){b.pole([x-w/ 2,y,z],[x+w/ 2,y,z],r,r,8,3);return;}let pv=null;for(let i=0;i<=N;i++){const a=i/ N*2*PI,p=[x,y+Math.sin(a)*(r-.04),z+Math.cos(a)*(r-.04)];if(pv)b.beam(pv,p,w,.085,{up:[0,Math.sin(a-PI/ N),Math.cos(a-PI/ N)],noCap:1});pv=p;}const S=lod===0?12:6;for(let i=0;i<S;i++){const a=i/ S*2*PI;b.beam([x,y+Math.sin(a)*.07,z+Math.cos(a)*.07],[x,y+Math.sin(a)*(r-.07),z+Math.cos(a)*(r-.07)],.032,.036,{noCap:1});}b.pole([x-.10,y,z],[x+.10,y,z],.085,.085,9,3);if(lod===0){b.mat(M.IRON);let q=null;for(let i=0;i<=N;i++){const a=i/ N*2*PI,p=[x,y+Math.sin(a)*(r+.006),z+Math.cos(a)*(r+.006)];if(q)b.beam(q,p,w*.9,.012,{up:[0,Math.sin(a-PI/ N),Math.cos(a-PI/ N)],noCap:1});q=p;}}};
P.woodpile=function(b,lod,x,y,z,w,h,rnd){if(lod>=1){b.mat(M.BARK);b.box(x,y,z,w,h,.45,{a0:.6});return;}const r=.055;for(let j=0;j*r*1.8<h;j++)for(let i=0;i*r*2.1<w;i++){const xx=x-w/ 2+(i+(j&1?.5:0))*r*2.1+(rnd()-.5)*.015,rr=r*(.8+rnd()*.4);b.mat(M.BARK);b.pole([xx,y+r+j*r*1.8,z-.22-rnd()*.03],[xx,y+r+j*r*1.8,z+.20+rnd()*.05],rr,rr,6,0,.85);b.mat(M.WOOD,TC.pale);b.seed(i*17+j*5);b.pole([xx,y+r+j*r*1.8,z+.20],[xx,y+r+j*r*1.8,z+.245],rr*.97,rr*.95,6,2);}};
// 院牆一段（置中於原點、沿 x 長 L、總高 h）：亂石腳、粉牆或夯土、瓦頂
P.gardenWall=function(b,lod,L,h,tone,earth,t){const f=Math.min(.42,h*.22),cy=h-.20;b.mat(M.COBBLE);b.box(0,-.8,0,L,.8+f,.48,{v0:-.8,a0:.7,skip:4});b.mat(earth?M.EARTH:M.PLASTER,tone).aux(h*16);b.box(0,f,0,L,cy-f,.38,{skip:12,v0:f,a1:.75,u0:t*3.7});b.push(0,cy,0);if(lod<2)P.roof(b,lod,{kind:'gable',hw:L/ 2,hd:.19,ov:.24,ovx:.03,cy:.02,rh:.34,wood:TC.dark,sd:21+t});else{b.mat(M.ROOF);b.box(0,0,0,L+.1,.24,.7,{skip:0});}b.pop();};
// 坊門：兩柱一樓的木牌坊（坊市南門）
P.marketGate=function(b,lod,x,z,w){b.push(x,0,z);const h=4.3,L=M.LACQ,f=lod<2;for(const s of[-1,1]){P.column(b,lod,s*w/ 2,-.1,0,h,.21,TC.red,{m:L});if(f){b.mat(M.STONE);b.box(s*w/ 2,-.2,0,.5,.95,1.5,{ch:.05});b.mat(M.WOOD,TC.dark);for(const e of[-1,1])b.beam([s*w/ 2,2.6,0],[s*w/ 2,.7,e*.95],.13,.13,{ch:.012});}}b.mat(L,[.42,1.7,1.55]);b.box(0,3.15,0,w+.9,.30,.24,{ch:.02,skip:0});b.box(0,3.98,0,w+1.3,.32,.28,{ch:.02,skip:0});if(f){b.mat(M.PLANK,TC.red);b.box(0,3.45,0,w-.4,.53,.08,{skip:12});P.textBoard(b,lod,0,3.2,-.16,2.0,.86,29,[.30,.75,.95],1,{two:1});P.textBoard(b,lod,0,3.2,.16,2.0,.86,29,[.30,.75,.95],1,{two:1});for(let i=0;i<=8;i++)P.dougong(b,lod,-w/ 2+i*w/ 8,4.12,0,.55,[.42,1.9,1.75]);for(const s of[-1,1])P.lantern(b,lod,s*w*.32,2.55,0,.26,[1,.40,.18],{cord:.35});}
  P.roof(b,lod,{kind:'xie',hw:w/ 2,hd:.42,ov:.95,ovx:.8,cy:4.42,rh:1.25,up:.42,rich:1,wood:TC.red,sd:91,tc:.55});b.pop();};
K.parts=P;
})();
