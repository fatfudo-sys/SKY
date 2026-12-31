// 99-qz-bkit.js — 青州建築套件：頂點寫入器（真材質、切線、環境遮蔽、燈光）＋ 建築 shader（matlib + xmLight）＋ 三級細節串流。
//   · 幾何由 99-qz-build.js（房屋、城牆、虹橋、攤商、礦場、船）產生；本檔只管「怎麼存、怎麼畫」。
//   · 頂點 28 位元組：位置 f32×3、法線＋切線（八面體，i8×4）、uv i16×2（1/512 公尺）、材質色＋材質號 u8×4、[遮蔽, 燈光, 亂數, 附加] u8×4。
//   · 細節：L2 全圖常駐（也是陰影遠級與碰撞的依據），L1 / L0 以 32 m 格、依鏡頭距離分時建立，超出範圍後以最久未用者淘汰。
//   API: XX.qzKit = { Bld, M, kit, stats, … }   （說明見 docs/modules/qzbuild.md）
(()=>{
'use strict';
const XX=window.XX;if(!XX||!XX.game)return;
const STR=28,hyp=Math.hypot,PI=Math.PI;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

// ---- 材質 -------------------------------------------------------------------------------------------------------------
// uv 皆為公尺；木料 v 沿紋理。ROOF / PAN / RIB：u = 瓦壟數，v = 沿坡公尺（自簷口起）
const M={WOOD:0,PLANK:1,LACQ:2,ROOF:3,PAN:4,RIB:5,PLASTER:6,BRICK:7,ASHLAR:8,FLAG:9,EARTH:10,THATCH:11,PAPER:12,CLOTH:13,IRON:14,BAMBOO:15,
  ROCK:16,GLOW:17,DARK:18,MATTING:19,TEXT:20,CERAMIC:21,SOIL:22,BARK:23,LATT:24,BRONZE:25,STONE:26,STRAW:27,COBBLE:28,FLAG9:29,LEAF:30,POND:31};

class Bld{
  constructor(cap){
    this.cap=cap||4096;this.ab=new ArrayBuffer(this.cap*STR);this.views();this.nv=0;this.ix=new Uint32Array(this.cap*2);this.ni=0;
    this.m=[1,0,0,0,1,0,0,0,1];this.t=[0,0,0];this.st=[];
    this.cm=0;this.cr=this.cg=this.cb=128;this.ca=255;this.cl=0;this.cs=0;this.cw=0;this.ck=0;this.lt=null;this.lod=0;
  }
  views(){this.f=new Float32Array(this.ab);this.i8=new Int8Array(this.ab);this.u8=new Uint8Array(this.ab);this.i16=new Int16Array(this.ab);}
  reset(){this.nv=this.ni=0;this.m=[1,0,0,0,1,0,0,0,1];this.t=[0,0,0];this.st.length=0;this.lt=null;}
  need(v,i){
    if(this.nv+v>this.cap){while(this.nv+v>this.cap)this.cap*=2;const a=new ArrayBuffer(this.cap*STR);new Uint8Array(a).set(this.u8.subarray(0,this.nv*STR));this.ab=a;this.views();}
    if(this.ni+i>this.ix.length){const a=new Uint32Array(Math.max(this.ix.length*2,this.ni+i));a.set(this.ix.subarray(0,this.ni));this.ix=a;}
  }
  // ---- 變換堆疊：平移 + 繞 y（yaw，+z 向前）＋ 俯仰 / 側滾 ----
  push(x,y,z,yaw,pitch,roll){
    const m=this.m,t=this.t;this.st.push([m,t]);
    const c=Math.cos(yaw||0),s=Math.sin(yaw||0);let r=[c,0,s,0,1,0,-s,0,c];
    if(pitch){const a=Math.cos(pitch),b=Math.sin(pitch),q=[1,0,0,0,a,-b,0,b,a];r=mul3(r,q);}
    if(roll){const a=Math.cos(roll),b=Math.sin(roll),q=[a,-b,0,b,a,0,0,0,1];r=mul3(r,q);}
    this.m=mul3(m,r);this.t=[m[0]*x+m[1]*y+m[2]*z+t[0],m[3]*x+m[4]*y+m[5]*z+t[1],m[6]*x+m[7]*y+m[8]*z+t[2]];return this;
  }
  pop(){const q=this.st.pop();this.m=q[0];this.t=q[1];return this;}
  // ---- 狀態 ----
  mat(id,c,k){this.cm=id;if(c){k=(k||1)*128;this.cr=clamp(c[0]*k,0,255);this.cg=clamp(c[1]*k,0,255);this.cb=clamp(c[2]*k,0,255);}else this.cr=this.cg=this.cb=128;this.cw=0;this.cs=(this.cs*73+41)&255;return this;}
  ao(a){this.ca=clamp(a,0,1)*255;return this;}
  lamp(l){this.cl=clamp(l,0,1)*255;return this;}
  aux(w){this.cw=clamp(w,0,255);return this;}
  seed(s){this.cs=s&255;return this;}
  circ(c){this.ck=c&7;return this;}                            // 燈路 0–7：各路點燈、熄燈的時辰見 sched()
  // ---- 頂點 ----
  V(x,y,z,nx,ny,nz,tx,ty,tz,u,v,aoK){
    const n=this.nv;if(n+1>this.cap)this.need(1,0);this.nv=n+1;
    const m=this.m,t=this.t,o=n*7,b=n*STR,X=m[0]*x+m[1]*y+m[2]*z+t[0],Y=m[3]*x+m[4]*y+m[5]*z+t[1],Z=m[6]*x+m[7]*y+m[8]*z+t[2];
    this.f[o]=X;this.f[o+1]=Y;this.f[o+2]=Z;
    const NX=m[0]*nx+m[1]*ny+m[2]*nz,NY=m[3]*nx+m[4]*ny+m[5]*nz,NZ=m[6]*nx+m[7]*ny+m[8]*nz,TX=m[0]*tx+m[1]*ty+m[2]*tz,TY=m[3]*tx+m[4]*ty+m[5]*tz,TZ=m[6]*tx+m[7]*ty+m[8]*tz;
    oct(this.i8,b+12,NX,NY,NZ);oct(this.i8,b+14,TX,TY,TZ);
    const h=b>>1;this.i16[h+8]=clamp(Math.round(u*512),-32767,32767);this.i16[h+9]=clamp(Math.round(v*512),-32767,32767);
    const q=this.u8;q[b+20]=this.cr;q[b+21]=this.cg;q[b+22]=this.cb;q[b+23]=this.cm|this.ck<<5;
    let L=this.cl;const lt=this.lt;if(lt)for(let i=0;i<lt.length;i+=5){const dx=lt[i]-X,dy=lt[i+1]-Y,dz=lt[i+2]-Z,d2=dx*dx+dy*dy+dz*dz,r=lt[i+3];if(d2<r*r*9){const d=Math.sqrt(d2)+.01,w=(NX*dx+NY*dy+NZ*dz)/ d;L+=255*lt[i+4]/ (1+d2*3/ (r*r))*Math.max(w*.75+.25,.05)*(1-d2/ (r*r*9));}}
    q[b+24]=aoK===undefined?this.ca:this.ca*aoK;q[b+25]=L>255?255:L;q[b+26]=this.cs;q[b+27]=this.cw;return n;
  }
  T(a,b,c){if(this.ni+3>this.ix.length)this.need(0,3);const i=this.ix;i[this.ni++]=a;i[this.ni++]=b;i[this.ni++]=c;}
  Q(a,b,c,d){if(this.ni+6>this.ix.length)this.need(0,6);const i=this.ix;let n=this.ni;i[n]=a;i[n+1]=b;i[n+2]=c;i[n+3]=a;i[n+4]=c;i[n+5]=d;this.ni=n+6;}
  // ---- 平面：a b c d 逆時針（自外看），a→b 為橫、a→d 為縱；rot：紋理轉 90°（木料橫放）；a0/a1：下緣 / 上緣的遮蔽 ----
  face(a,b,c,d,u0,v0,rot,a0,a1){
    const ex=b[0]-a[0],ey=b[1]-a[1],ez=b[2]-a[2],gx=d[0]-a[0],gy=d[1]-a[1],gz=d[2]-a[2],w=hyp(ex,ey,ez)||1e-6,h=hyp(gx,gy,gz)||1e-6,w2=hyp(c[0]-d[0],c[1]-d[1],c[2]-d[2]);
    let nx=ey*gz-ez*gy,ny=ez*gx-ex*gz,nz=ex*gy-ey*gx;let l=hyp(nx,ny,nz);
    if(l<1e-9){const px=c[0]-b[0],py=c[1]-b[1],pz=c[2]-b[2];nx=ey*pz-ez*py;ny=ez*px-ex*pz;nz=ex*py-ey*px;l=hyp(nx,ny,nz)||1;}
    nx/=l;ny/=l;nz/=l;u0=u0||0;v0=v0||0;if(a0===undefined)a0=1;if(a1===undefined)a1=a0;this.need(4,6);
    if(rot){ // v 沿 a→b：T = −(a→d)
      const tx=-gx/ h,ty=-gy/ h,tz=-gz/ h,i=this.V(a[0],a[1],a[2],nx,ny,nz,tx,ty,tz,u0,v0,a0);
      this.V(b[0],b[1],b[2],nx,ny,nz,tx,ty,tz,u0,v0+w,a0);this.V(c[0],c[1],c[2],nx,ny,nz,tx,ty,tz,u0-h,v0+w2,a1);this.V(d[0],d[1],d[2],nx,ny,nz,tx,ty,tz,u0-h,v0,a1);this.Q(i,i+1,i+2,i+3);return i;
    }
    const tx=ex/ w,ty=ey/ w,tz=ez/ w,du=(gx*tx+gy*ty+gz*tz),i=this.V(a[0],a[1],a[2],nx,ny,nz,tx,ty,tz,u0,v0,a0);
    const cu=(c[0]-a[0])*tx+(c[1]-a[1])*ty+(c[2]-a[2])*tz;this.V(b[0],b[1],b[2],nx,ny,nz,tx,ty,tz,u0+w,v0,a0);this.V(c[0],c[1],c[2],nx,ny,nz,tx,ty,tz,u0+cu,v0+h,a1);this.V(d[0],d[1],d[2],nx,ny,nz,tx,ty,tz,u0+du,v0+h,a1);
    this.Q(i,i+1,i+2,i+3);return i;
  }
  tri(a,b,c,u0,v0,ak){
    const ex=b[0]-a[0],ey=b[1]-a[1],ez=b[2]-a[2],gx=c[0]-a[0],gy=c[1]-a[1],gz=c[2]-a[2],w=hyp(ex,ey,ez)||1e-6;let nx=ey*gz-ez*gy,ny=ez*gx-ex*gz,nz=ex*gy-ey*gx;const l=hyp(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    const tx=ex/ w,ty=ey/ w,tz=ez/ w,bx=ny*tz-nz*ty,by=nz*tx-nx*tz,bz=nx*ty-ny*tx;u0=u0||0;v0=v0||0;this.need(3,3);
    const i=this.V(a[0],a[1],a[2],nx,ny,nz,tx,ty,tz,u0,v0,ak);this.V(b[0],b[1],b[2],nx,ny,nz,tx,ty,tz,u0+w,v0,ak);this.V(c[0],c[1],c[2],nx,ny,nz,tx,ty,tz,u0+gx*tx+gy*ty+gz*tz,v0+gx*bx+gy*by+gz*bz,ak);this.T(i,i+1,i+2);
  }
  // 方塊：cx, y0（底）, cz, 寬 x, 高 y, 深 z。o = { ch: 倒角, g: 0|1|2 紋理沿 x|y|z（預設最長邊）, skip: 位元遮罩 1 −x 2 +x 4 底 8 頂 16 −z 32 +z, a0, a1: 底 / 頂的遮蔽, v0 }
  box(cx,y0,cz,w,h,d,o){
    const x0=cx-w/ 2,x1=cx+w/ 2,y1=y0+h,z0=cz-d/ 2,z1=cz+d/ 2,sk=o&&o.skip!==undefined?o.skip:4,a0=o&&o.a0!==undefined?o.a0:1,a1=o&&o.a1!==undefined?o.a1:1,c=o&&o.ch&&this.lod===0?Math.min(o.ch,w*.3,h*.3,d*.3):0,v0=o&&o.v0||0,u0=o&&o.u0||0;
    const g=o&&o.g!==undefined?o.g:w>=h&&w>=d?0:h>=d?1:2,tw=this.cm===M.WOOD||this.cm===M.LACQ||this.cm===M.PLANK||this.cm===M.BAMBOO||this.cm===M.BARK||this.cm===M.THATCH,gx=tw&&g===0,gz=tw&&g===2;
    const X0=x0+c,X1=x1-c,Y0=y0+c,Y1=y1-c,Z0=z0+c,Z1=z1-c;
    if(!(sk&32))this.face([X0,Y0,z1],[X1,Y0,z1],[X1,Y1,z1],[X0,Y1,z1],u0,v0,gx,a0,a1);
    if(!(sk&16))this.face([X1,Y0,z0],[X0,Y0,z0],[X0,Y1,z0],[X1,Y1,z0],u0+3.1,v0,gx,a0,a1);
    if(!(sk&2))this.face([x1,Y0,Z1],[x1,Y0,Z0],[x1,Y1,Z0],[x1,Y1,Z1],u0+1.7,v0,gz,a0,a1);
    if(!(sk&1))this.face([x0,Y0,Z0],[x0,Y0,Z1],[x0,Y1,Z1],[x0,Y1,Z0],u0+4.3,v0,gz,a0,a1);
    if(!(sk&8))this.face([X0,y1,Z1],[X1,y1,Z1],[X1,y1,Z0],[X0,y1,Z0],u0,v0+1.3,gx,a1,a1);
    if(!(sk&4))this.face([X0,y0,Z0],[X1,y0,Z0],[X1,y0,Z1],[X0,y0,Z1],u0,v0+2.3,gx,a0,a0);
    if(c){
      if(!(sk&34))this.face([X1,Y0,z1],[x1,Y0,Z1],[x1,Y1,Z1],[X1,Y1,z1],u0,v0,0,a0,a1);
      if(!(sk&18))this.face([x1,Y0,Z0],[X1,Y0,z0],[X1,Y1,z0],[x1,Y1,Z0],u0,v0,0,a0,a1);
      if(!(sk&17))this.face([X0,Y0,z0],[x0,Y0,Z0],[x0,Y1,Z0],[X0,Y1,z0],u0,v0,0,a0,a1);
      if(!(sk&33))this.face([x0,Y0,Z1],[X0,Y0,z1],[X0,Y1,z1],[x0,Y1,Z1],u0,v0,0,a0,a1);
      if(!(sk&8)){this.face([X0,Y1,z1],[X1,Y1,z1],[X1,y1,Z1],[X0,y1,Z1],u0,v0,gx,a1,a1);this.face([X1,Y1,z0],[X0,Y1,z0],[X0,y1,Z0],[X1,y1,Z0],u0,v0,gx,a1,a1);this.face([x1,Y1,Z1],[x1,Y1,Z0],[X1,y1,Z0],[X1,y1,Z1],u0,v0,gz,a1,a1);this.face([x0,Y1,Z0],[x0,Y1,Z1],[X0,y1,Z1],[X0,y1,Z0],u0,v0,gz,a1,a1);}
    }
  }
  // 梯形體（底 w0×d0 → 頂 w1×d1）
  tbox(cx,y0,cz,w0,d0,w1,d1,h,o){
    const sk=o&&o.skip!==undefined?o.skip:4,a0=o&&o.a0!==undefined?o.a0:1,a1=o&&o.a1!==undefined?o.a1:1,y1=y0+h,v0=o&&o.v0||0,u0=o&&o.u0||0;
    const A=[cx-w0/ 2,y0,cz+d0/ 2],B=[cx+w0/ 2,y0,cz+d0/ 2],C=[cx+w0/ 2,y0,cz-d0/ 2],D=[cx-w0/ 2,y0,cz-d0/ 2],E=[cx-w1/ 2,y1,cz+d1/ 2],F=[cx+w1/ 2,y1,cz+d1/ 2],G=[cx+w1/ 2,y1,cz-d1/ 2],H=[cx-w1/ 2,y1,cz-d1/ 2];
    if(!(sk&32))this.face(A,B,F,E,u0,v0,0,a0,a1);if(!(sk&2))this.face(B,C,G,F,u0+w0,v0,0,a0,a1);if(!(sk&16))this.face(C,D,H,G,u0+w0+d0,v0,0,a0,a1);if(!(sk&1))this.face(D,A,E,H,u0+w0*2+d0,v0,0,a0,a1);if(!(sk&8))this.face(E,F,G,H,u0,0,0,a1,a1);if(!(sk&4))this.face(D,C,B,A,u0,0,0,a0,a0);
  }
  // 斜置方料 A→B，截面 w（橫）× h（沿 up）；ch：四條長邊倒角（近級）
  beam(A,B,w,h,o){
    const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],L=hyp(dx,dy,dz);if(L<1e-4)return;const ax=dx/ L,ay=dy/ L,az=dz/ L,up=o&&o.up||(Math.abs(ay)>.92?[0,0,1]:[0,1,0]);
    let sx=up[1]*az-up[2]*ay,sy=up[2]*ax-up[0]*az,sz=up[0]*ay-up[1]*ax;let l=hyp(sx,sy,sz)||1;sx/=l;sy/=l;sz/=l;const ux=ay*sz-az*sy,uy=az*sx-ax*sz,uz=ax*sy-ay*sx; // s × ... : u = a × s
    const c=o&&o.ch&&this.lod===0?o.ch:0,W=w/ 2,H=h/ 2,w1=o&&o.w1!==undefined?o.w1/ 2:W,h1=o&&o.h1!==undefined?o.h1/ 2:H,ao=o&&o.ao||1;
    const P=c?[[W,H-c],[W-c,H],[-W+c,H],[-W,H-c],[-W,-H+c],[-W+c,-H],[W-c,-H],[W,-H+c]]:[[W,H],[-W,H],[-W,-H],[W,-H]],n=P.length,kx=w1/ W,ky=h1/ H;let v=(this.cs*.37)%7;
    this.need(n*4+2*n,n*6+12);let uu=0;
    for(let i=0;i<n;i++){
      const p=P[i],q=P[(i+1)%n],ex=q[0]-p[0],ey=q[1]-p[1],el=hyp(ex,ey)||1;let nx=ey/ el,ny=-ex/ el;const NX=sx*nx+ux*ny,NY=sy*nx+uy*ny,NZ=sz*nx+uz*ny,TX=-(sx*ex+ux*ey)/ el,TY=-(sy*ex+uy*ey)/ el,TZ=-(sz*ex+uz*ey)/ el;
      const V=(r,E,kx,ky,u,v)=>this.V(E[0]+sx*r[0]*kx+ux*r[1]*ky,E[1]+sy*r[0]*kx+uy*r[1]*ky,E[2]+sz*r[0]*kx+uz*r[1]*ky,NX,NY,NZ,TX,TY,TZ,u,v,ao);
      const a=V(p,A,1,1,uu,v),b=V(q,A,1,1,uu-el,v),d=V(q,B,kx,ky,uu-el,v+L),e=V(p,B,kx,ky,uu,v+L);this.Q(a,e,d,b);uu-=el;
    }
    if(!(o&&o.noCap))for(const e of[0,1]){const E=e?B:A,k=e?1:-1,i0=this.nv,kx1=e?kx:1,ky1=e?ky:1;for(const p of P)this.V(E[0]+sx*p[0]*kx1+ux*p[1]*ky1,E[1]+sy*p[0]*kx1+uy*p[1]*ky1,E[2]+sz*p[0]*kx1+uz*p[1]*ky1,ax*k,ay*k,az*k,sx,sy,sz,p[0],p[1],ao*.9);for(let i=1;i<n-1;i++)e?this.T(i0,i0+i,i0+i+1):this.T(i0,i0+i+1,i0+i);}
  }
  // 圓料 A→B，半徑 r0→r1；seg 邊；cap：1 起端 2 末端
  pole(A,B,r0,r1,seg,cap,ao){
    const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],L=hyp(dx,dy,dz);if(L<1e-4)return;const ax=dx/ L,ay=dy/ L,az=dz/ L,hx=Math.abs(ay)>.9?1:0,hy=hx?0:1;if(r1===undefined)r1=r0;if(ao===undefined)ao=1;
    let sx=hy*az,sy=-hx*az,sz=hx*ay-hy*ax;if(hx){sx=0;sy=-az;sz=ay;}const l=hyp(sx,sy,sz)||1;sx/=l;sy/=l;sz/=l;const ux=ay*sz-az*sy,uy=az*sx-ax*sz,uz=ax*sy-ay*sx,i0=this.nv,v=(this.cs*.37)%7,C=2*PI*Math.max(r0,r1);this.need((seg+1)*4+4,seg*12);
    for(let i=0;i<=seg;i++){const a=i/ seg*2*PI,c=Math.cos(a),s=Math.sin(a),nx=sx*c+ux*s,ny=sy*c+uy*s,nz=sz*c+uz*s,tx=sx*s-ux*c,ty=sy*s-uy*c,tz=sz*s-uz*c,u=-i/ seg*C;this.V(A[0]+nx*r0,A[1]+ny*r0,A[2]+nz*r0,nx,ny,nz,tx,ty,tz,u,v,ao);this.V(B[0]+nx*r1,B[1]+ny*r1,B[2]+nz*r1,nx,ny,nz,tx,ty,tz,u,v+L,ao);}
    for(let i=0;i<seg;i++){const a=i0+i*2;this.Q(a,a+1,a+3,a+2);}
    if(cap)for(const e of[1,2])if(cap&e){const E=e===2?B:A,r=e===2?r1:r0,k=e===2?1:-1,j=this.nv;for(let i=0;i<seg;i++){const a=i/ seg*2*PI,c=Math.cos(a)*r,s=Math.sin(a)*r;this.V(E[0]+sx*c+ux*s,E[1]+sy*c+uy*s,E[2]+sz*c+uz*s,ax*k,ay*k,az*k,sx,sy,sz,c,s,ao);}for(let i=1;i<seg-1;i++)k>0?this.T(j,j+i+1,j+i):this.T(j,j+i,j+i+1);}
  }
  // 車削體：pr = [[r, y], …]（由下往上），繞 (cx, cz)；r = 0 收口；sq：壓扁
  lathe(cx,y0,cz,pr,seg,ao,sq){
    const n=pr.length,i0=this.nv;this.need((seg+1)*n,seg*(n-1)*6);let vv=0;sq=sq||1;
    for(let j=0;j<n;j++){
      const p=pr[j],a=pr[Math.max(j-1,0)],b=pr[Math.min(j+1,n-1)];if(j)vv+=hyp(p[0]-pr[j-1][0],p[1]-pr[j-1][1]);let tr=b[0]-a[0],ty=b[1]-a[1];const l=hyp(tr,ty)||1;tr/=l;ty/=l;
      for(let i=0;i<=seg;i++){const t=i/ seg*2*PI,c=Math.cos(t),s=Math.sin(t);this.V(cx+c*p[0],y0+p[1],cz+s*p[0]*sq,c*ty,-tr,s*ty,s,0,-c,-i/ seg*6.283*Math.max(p[0],.02),vv,ao===undefined?1:typeof ao==='function'?ao(j):ao);}
    }
    for(let j=0;j<n-1;j++)for(let i=0;i<seg;i++){const a=i0+j*(seg+1)+i,b=a+seg+1;this.Q(a,b,b+1,a+1);}
  }
  // 不規則團塊（貨物、石塊、炭堆）：低面數球，徑向抖動
  lump(cx,cy,cz,rx,ry,rz,seg,rings,jit,rnd){
    const i0=this.nv,n=seg+1;this.need(n*(rings+1),seg*rings*6);const J=[];for(let j=0;j<=rings;j++){J.push([]);for(let i=0;i<seg;i++)J[j].push(1+(rnd()-.5)*2*jit);J[j].push(J[j][0]);}
    for(let j=0;j<=rings;j++)for(let i=0;i<=seg;i++){const t=i/ seg*2*PI,p=j/ rings*PI,sp=Math.sin(p),k=j===0||j===rings?1:J[j][i],nx=Math.cos(t)*sp,ny=-Math.cos(p),nz=Math.sin(t)*sp;const l=hyp(nx/ rx,ny/ ry,nz/ rz)||1;this.V(cx+nx*rx*k,cy+ny*ry*k,cz+nz*rz*k,nx/ rx/ l,ny/ ry/ l,nz/ rz/ l,Math.sin(t),0,-Math.cos(t),-t*rx,p*ry*1.5,.55+.45*(ny*.5+.5));}
    for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){const a=i0+j*n+i;this.Q(a,a+n,a+n+1,a+1);}
  }
  // 布面 / 蓆：雙面薄片，沿 nu×nv 網格取點 fn(s,t) → [x,y,z]
  sheet(fn,nu,nv,lu,lv,sway,ak){
    const i0=this.nv;this.need((nu+1)*(nv+1),nu*nv*6);const e=.01,w0=this.cw;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const s=i/ nu,t=j/ nv,p=fn(s,t),a=fn(Math.min(s+e,1),t),b=fn(Math.max(s-e,0),t),c=fn(s,Math.min(t+e,1)),d=fn(s,Math.max(t-e,0));let tx=a[0]-b[0],ty=a[1]-b[1],tz=a[2]-b[2],bx=c[0]-d[0],by=c[1]-d[1],bz=c[2]-d[2];let l=hyp(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l;let nx=ty*bz-tz*by,ny=tz*bx-tx*bz,nz=tx*by-ty*bx;l=hyp(nx,ny,nz)||1;if(sway)this.cw=clamp(sway(s,t)*255,0,255);this.V(p[0],p[1],p[2],nx/ l,ny/ l,nz/ l,tx,ty,tz,s*lu,t*lv,ak?ak(s,t):1);}
    this.cw=w0;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=i0+j*(nu+1)+i;this.Q(a,a+1,a+nu+2,a+nu+1);}
  }
}
function mul3(a,b){return[a[0]*b[0]+a[1]*b[3]+a[2]*b[6],a[0]*b[1]+a[1]*b[4]+a[2]*b[7],a[0]*b[2]+a[1]*b[5]+a[2]*b[8],a[3]*b[0]+a[4]*b[3]+a[5]*b[6],a[3]*b[1]+a[4]*b[4]+a[5]*b[7],a[3]*b[2]+a[4]*b[5]+a[5]*b[8],a[6]*b[0]+a[7]*b[3]+a[8]*b[6],a[6]*b[1]+a[7]*b[4]+a[8]*b[7],a[6]*b[2]+a[7]*b[5]+a[8]*b[8]];}
function oct(o,k,x,y,z){const s=127/ (Math.abs(x)+Math.abs(y)+Math.abs(z)||1);let a=x*s,b=z*s;if(y<0){const t=a;a=(127-Math.abs(b))*(t>=0?1:-1);b=(127-Math.abs(t))*(b>=0?1:-1);}o[k]=Math.round(a);o[k+1]=Math.round(b);}

// ---- 招牌文字圖集（canvas 2D）：8 欄 × 10 列方格（最後一列 72–75 是四宗門的匾，76–79 留給燈井橋，見 99-zt-lu-1-bridge.js），直書兩字；另一半為單字招幌 -----------------------------------------------------
const WORDS=['酒','茶','米','布','藥','瓷','當','香','正店','腳店','茶坊','米行','布莊','藥鋪','瓷器','典當','香鋪','客棧','書坊','鐵鋪','飲子','香飲','果子','麵食','孫羊正店','青州','虹橋','黑風礦場','迎客','青溪坊市','福','酒旗',
  '碧竹丹宗','凡','黃','玄','地','天','丹','主事堂','有人','二','六','十八','四十五','一百四十','房租','靈石','玉髓窟','黑煞','山神','止步','宮','商','角','徵','羽','無牌加倍','血霧關','血魔分壇','幽冥殿','來者不拒','外門'];   // 8 × 10 格，可用到第 71 格：只可往後加
// 四宗門的匾（99-qz-bt-sects.js）；76–79 是燈井橋的。各模組 push 完字才填：要在 buildStatic 之前（遠景網格也要量字數），不能在載入時填
const plaques=()=>{if(WORDS.length<=72)['青雲劍宗','青嵐劍閣','玄清符閣','御靈門'].forEach((w,i)=>{WORDS[72+i]=w;});};
function atlas(){
  const S=192,W=S*8,H=S*10,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
  plaques();
  WORDS.forEach((w,i)=>{const x=(i%8)*S+S/ 2,y=(i>>3)*S+S/ 2,n=w.length,wide=n>2,k0=S/ 128,f=n===1?104:n===2?60:56;g.font=`900 ${f*S/ 128}px "Kaiti TC","STKaiti","KaiTi","Noto Serif TC","Noto Serif CJK TC","Songti TC",serif`;
    if(n===1)g.fillText(w,x,y+4*k0);else if(n===2){g.fillText(w[0],x,y-31*k0);g.fillText(w[1],x,y+33*k0);}else{const k=[[-31,-31],[-31,33],[31,-31],[31,33]];for(let j=0;j<n;j++)g.fillText(w[j],x-k[j][0]*k0,y+k[j][1]*k0);}});
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,cv);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0);return t;
}

// ---- shader -----------------------------------------------------------------------------------------------------------
// aI：整批平移 + 轉向（靜態為 0；船逐艘設定）
// 部位 → 材質層：由頂點端查表後以 flat 傳入（像素端的常數陣列在 Direct3D 上每個像素都要重寫一次，見 perf.md）
const LY='WOOD_BEAM,WOOD_PLANK,LACQUER,TILE_CLAY,TILE_CLAY,TILE_CLAY,PLASTER,BRICK_GREY,ASHLAR,FLAGSTONE,SOIL,THATCH,PAPER,CLOTH,IRON,BAMBOO,ROCK_KARST,PAPER,SOIL,THATCH,WOOD_PLANK,MARBLE,SOIL,BARK_BROAD,WOOD_BEAM,METAL_BRONZE,ASHLAR,THATCH,COBBLE,CLOTH,CLOTH,CLOTH'.split(',');
const VS=`layout(location=0) in vec3 aP;layout(location=1) in vec4 aNT;layout(location=2) in vec2 aU;layout(location=3) in vec4 aC;layout(location=4) in vec4 aX;
uniform int uLY[32];uniform vec4 uAt;uniform vec2 uTilt;uniform float uCk[8];uniform float uBk;flat out float vK;out vec3 vW;out vec3 vN;out vec3 vT;out vec2 vU;out vec3 vC;out vec4 vX;flat out ivec2 vML;int vM;
vec3 od(vec2 e){vec3 v=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);if(v.y<0.)v.xz=(1.-abs(v.zx))*vec2(v.x>=0.?1.:-1.,v.z>=0.?1.:-1.);return normalize(v);}
void main(){vec3 p=aP,n=od(aNT.xy),t=od(aNT.zw);int mc=int(aC.w*255.+.5),ck=mc>>5;vM=mc&31;vML=ivec2(vM,uLY[vM]);vK=uCk[ck]*uBk;bool ev=ck==7&&aX.z>.998;if(ev)vK=1.;if(ck==7)vK*=.88+.12*sin(uTime*9.+aP.x*2.7)*sin(uTime*5.3+aP.z*1.9);
 if(vM==29||(vM==13||vM==30)&&aX.w>0.){float s=vM==29?pow(aU.y*(32767./512.),2.)*.85:aX.w,w=sin(uTime*1.7+p.x*.9+p.z*.7)*.6+sin(uTime*3.1+p.x*1.9+p.y*1.3)*.4;w=(w+.6)*(.35+uWind.z);p.x+=uWind.x*w*s*.42;p.z+=uWind.y*w*s*.42;p.y+=abs(w)*s*.06;}
 if(vM==17&&aX.w>0.){float f=aX.w,on=ev?1.:uCk[0];p.y-=f*(1.-on);p.xz+=vec2(sin(uTime*7.+aP.x*3.+f*5.),cos(uTime*8.3+aP.z*3.+f*4.))*f*f*.13;}   // flame: aux = height above the coals
 if(uAt.w!=0.||uAt.x!=0.){float cr=cos(uTilt.x),sr=sin(uTilt.x);mat3 R=mat3(cr,sr,0.,-sr,cr,0.,0.,0.,1.);float cp=cos(uTilt.y),sp=sin(uTilt.y);R=mat3(1.,0.,0.,0.,cp,sp,0.,-sp,cp)*R;float c=cos(uAt.w),s=sin(uAt.w);R=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*R;p=R*p+uAt.xyz;n=R*n;t=R*t;}
 vW=p;vN=n;vT=t;vU=aU*(32767./512.);vC=aC.rgb*(255./128.);vX=aX;gl_Position=uVP*vec4(p,1.);if(vM==17&&aX.w>0.&&!ev&&uCk[0]<.02)gl_Position=vec4(2.,2.,2.,1.);}`;
const FS=()=>`#define XM_LAMP 1
${window.XM_GLSL}
in vec3 vW;in vec3 vN;in vec3 vT;in vec2 vU;in vec3 vC;in vec4 vX;flat in ivec2 vML;out vec4 o;flat in float vK;uniform sampler2D uTxt;uniform vec4 uMD;
#define vM vML.x
#define WG (.42+.75*vnoise(vW.xz*.55+vW.y*.33+3.))
float bar(float x,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x));}
vec3 hoof(vec2 p,float z,float k0){vec2 c=floor(p/z),h=hash22(c+z*17.);p-=(c+.5+(h-.5)*.5)*z;float a=(h.x-.5)*2.4,q=cos(a),s=sin(a);p=mat2(q,s,-s,q)*p;p.x-=p.x<0.?-.043:.043;vec2 k=vec2(27.,12.),g=p*k;float e=length(g)+.001;vec2 r=normalize(g*k)*exp(-(e-.9)*(e-.9)*9.);return vec3(mat2(q,-s,s,q)*r,1.-smoothstep(.62,1.12,e))*smoothstep(-.10,.10,k0-h.y);}   // 一個分蹄的印：xy 坑壁朝哪裡、z 多深
void main(){if(vW.y<uClipY)discard;if(vM==30&&distance(uCam,vW)<.7+1.5*hash12(gl_FragCoord.xy))discard;   // foliage opens up in front of the lens
 vec3 N=normalize(vN),T=normalize(vT-N*dot(vT,N)+1e-6),B=cross(N,T),Q=cross(dFdx(vW),dFdy(vW));if(dot(N,Q)*dot(Q,uCam-vW)<0.)N=-N;vec3 G=N,V=normalize(uCam-vW);   // facing from the geometry, not from the winding (the plain is mirrored)
float d=distance(uCam,vW);
 int L=vML.y;float sz=XM_SD[L].x,met=0.,ao=vX.x,sd=vX.z,ax=vX.w*255.,glow=0.;vec3 tr=vec3(0.);
 vec2 g1=dFdx(vU),g2=dFdy(vU);float px=max(length(g1),length(g2));
 if(vM==7||vM==16||vM==28||vM==11)xmEye=V;
 XMat m;
 if(vM==16){   // the tile is bent on a scale of ten metres, or the same cracks stand in rows on a large wall
  bool k=ax>2.5&&ax<3.5,cv=ax>3.5;vec3 rw=vW+(vec3(vnoise(vW.xz*.11+vW.y*.09),vnoise(vW.zy*.13+vW.x*.05),vnoise(vW.xy*.10+vW.z*.08))-.5)*2.4;m=xmTri(L,k?rw*vec3(.8,.42,.8):cv?rw*(ax>4.5?1.30:.92):rw,N,0.,d);
  if(k){float y=vW.y*31.+vnoise(vec2(vW.x+vW.z,vW.y)*3.1)*7.+vnoise(vW.xz*9.)*3.,f=1.-smoothstep(3.,11.,d);m.alb=mix(XM_MEAN[L].rgb,m.alb,.38);m.alb*=1.+.05*f*sin(y);m.n=normalize(mix(N,m.n,.45)+vec3(0.,.14*f*cos(y),0.));m.ao=mix(m.ao,1.,.6);m.rough=.42;}   // aux 3：滴石，乳色的皮、一圈一圈的細紋、濕
  else if(cv){bool fl=ax>4.5;m.alb=mix(XM_MEAN[L].rgb,m.alb,fl?.34:.28);m.ao=mix(1.,m.ao,.42);m.n=normalize(mix(N,m.n,fl?.62:.70));}}   // aux 4：洞壁；5、6：洞裡的地（下面再加水痕、層理、積水）
 else if(vM==8)m=xmBlocks(L,vU+sd*vec2(7.,0.),ax<.5?vec2(.92,.34):ax<1.5?vec2(1.5,.62):vec2(.62,.24),.5,.010,N,T,B,d);
 else if(vM==9)m=xmBlocks(L,vU+sd*vec2(3.,5.),ax<.5?vec2(.84,.52):vec2(.40,.40),.5,.012,N,T,B,d);
 else{vec2 k=vec2(1./sz);if(vM>=3&&vM<=5)k*=vec2(.27,1.);if(vM==13)k*=.8;if(vM==11||vM==27)k*=vec2(1.,.9);
  m=xmUVg(L,vU*k+(vM==7?vec2(0.):vM==1?floor(sd*64.)*vec2(.125,.37):sd*vec2(7.13,3.71)),g1*k,g2*k,N,T,B,d);}
 vec3 alb=m.alb*vC;float rough=m.rough;vec3 n=m.n;ao*=m.ao;
 float n1=vnoise(vW.xz*.7+vW.y*.5+sd*9.),n2=vnoise(vU*vec2(5.,1.1)+sd*37.);
 if(vM==16&&ax>3.5&&ax<4.5){   // aux 4：石灰岩壁。水從縫裡下來：深的水痕、白的鈣華；幾道不連續的層理縫
  float sy=smoothstep(.85,.5,abs(G.y)),wb=vnoise(vW.xz*.4+vW.y*.5)*.5,s1=vnoise(vec2((vW.x+vW.z*.6)*.8+wb,vW.y*.10+3.)),s2=vnoise(vec2((vW.z-vW.x*.6)*2.9+wb*2.,vW.y*.17+9.)),st=s1*.6+s2*.4,dk=smoothstep(.55,.82,st)*sy,ca=smoothstep(.44,.20,st)*sy;   // 用斜著的座標，不看法線挑平面，才不會有接縫
  float by=vW.y*.46+vnoise(vW.xz*.09+5.)*3.2+vnoise(vW.xz*.55+vW.y*.2)*.42,fb=.5-abs(fract(by)-.5),bd=(1.-smoothstep(.0,.030+px*.4,fb))*smoothstep(.46,.70,vnoise(vW.xz*.31+vW.y*.43+7.))*sy;
  alb*=1.-.34*dk;alb=mix(alb,XM_MEAN[L].rgb*vC*vec3(1.42,1.34,1.18)*(.8+.4*m.h),ca*.42);alb*=1.-.30*bd;ao*=1.-.35*bd;rough=mix(rough,.34,max(dk,ca*.6)*.8);n=normalize(mix(n,G,ca*.30));}
 if(vM==16&&ax>4.5&&ax<6.5){float up=smoothstep(.80,.97,G.y),w=smoothstep(.50,.66,vnoise(vW.xz*.21+3.)*.58+vnoise(vW.xz*.77+7.)*.30+vnoise(vW.xz*2.9)*.12)*up*(1.-smoothstep(.45,.85,m.h)*.35);if(ax>5.5)w=max(w,.55*up);{float c=vnoise(vW.xz*.55+n1*.4)*6.+vnoise(vW.xz*2.1)*.9,f=1.-smoothstep(9.,26.,d),e=abs(fract(c)-.5)*2.,rg=smoothstep(.80,.97,e)*f*up*(1.-w)*smoothstep(.55,.72,vnoise(vW.xz*.16+11.));alb*=1.+.12*rg;ao*=1.-.14*smoothstep(.55,.80,e)*(1.-smoothstep(.80,.92,e))*f*(1.-w);}   // 細的石梗，一道一道；aux 5：洞裡的濕地面，低處積一層薄水；6：全濕
  rough=mix(rough*.80,.12,w);alb*=mix(.96,.50,w);n=normalize(mix(n,G+.03*vec3(vnoise(vW.xz*5.+uTime*.5)-.5,0.,vnoise(vW.zx*5.-uTime*.4)-.5),w*.93));ao=mix(ao,1.,w*.3);}
 if(vM==0||vM==1||vM==24){                                    // timber: silvered where the rain reaches, dark and greasy low down
  float w=smoothstep(.35,.95,ao)*smoothstep(.35,.8,n1);alb=mix(alb,vec3(dot(alb,vec3(.33)))*vec3(1.06,1.04,.98),.45*w);rough=min(rough+.05,1.);}
 else if(vM==2){float wr=smoothstep(.58,.86,n1*.55+m.h*.2+n2*.35);vec3 un=vec3(.36,.29,.22)*(.7+.6*m.h);alb=mix(alb*(.80+.30*n1),un,wr*.55);rough=mix(rough,.85,wr);}
 if(vM>=3&&vM<=5){                                              // roof tiles: rows (u) and lapped courses (v)
  float row=floor(vU.x),fx=vU.x-row-.5,rib=vM==5?1.:0.,cs=.21,sh2=hash12(vec2(row,sd*31.+3.));
  float k=1.-smoothstep(.16,.55,max(abs(g1.x),abs(g2.x))),kv=1.-smoothstep(.05,.17,max(abs(g1.y),abs(g2.y)));
  float a=abs(fx),on=vM==3?1.-smoothstep(.255,.285,a):rib,cv=vU.y/cs+(on>.5?0.:.5)+(sh2-.5)*.22,cid=floor(cv),fc=cv-cid;
  float h=hash12(vec2(row*2.+on,cid)+sd*17.),h2=hash12(vec2(cid,row*2.+on)*1.7+5.);
  if(vM==3){float cu=on>.5?fx/.27:-sign(fx)*(1.-(a-.27)/.23)*.0+sign(fx)*(a-.5)/.23*.75;n=normalize(n+T*cu*1.15*k);ao*=mix(1.,on>.5?1.-.30*smoothstep(.16,.27,a):.50+.30*smoothstep(.29,.5,a),k)*mix(.82,1.,k);}
  else if(vM==4){float q=fx<0.?fx+.5:fx-.5;n=normalize(n+T*q/.23*.75*k);ao*=mix(.86,.52+.42*smoothstep(.28,.5,a),k);}
  float lip=1.-smoothstep(.0,.16,fc);n=normalize(n-B*(lip*.55-.10)*kv);ao*=1.-.50*kv*smoothstep(.80,1.,fc);
  if(vM==5)alb=mix(alb,XM_MEAN[L].rgb*vC,.6);alb*=mix(1.,.74+.44*h,(vM==5?.22:.35)+(vM==5?.2:.5)*k*kv);alb=mix(alb,alb*vec3(1.16,1.0,.86),step(.90,h2)*.8*k*kv);alb*=1.+.12*lip*kv;
  float ms=smoothstep(.50,.80,vnoise(vW.xz*.55+sd*20.)*.62+vnoise(vW.xz*2.3)*.30+(on>.5?0.:.10)+.12*(1.-fc)*kv+.10*(1.-smoothstep(0.,2.4,vU.y)));
  alb=mix(alb,(uMD.w>.5||vW.y<-1.&&length(vW.xz-vec2(752.,-146.))<120.?vec3(.14,.135,.155):vec3(.235,.255,.125))*(.75+.6*m.h),ms*.62);rough=mix(rough,.97,ms);
  float li=smoothstep(.66,.74,vnoise(vW.xz*7.3+31.)*.7+vnoise(vW.xz*19.)*.3)*(1.-ms);alb=mix(alb,vec3(.52,.53,.47),li*.35*smoothstep(.05,.01,px*.27));}
 else if(vM==6){                                                // lime plaster: rain streaks, splash, spalls down to the mud and straw
  float H=ax/16.,dn=max(H-vU.y,0.),st=vnoise(vec2(vU.x*3.7+sd*50.,vU.y*.16))*.6+vnoise(vec2(vU.x*13.,vU.y*.5+sd*9.))*.4;
  float dirt=smoothstep(.42,.85,st)*exp(-dn*.75)*.8+exp(-max(vU.y-.05,0.)*2.6)*(.45+.6*n2);dirt=clamp(dirt,0.,1.)*step(.5,ax);
  alb*=mix(vec3(1.),vec3(.60,.56,.48),dirt*.75);alb*=vec3(.86,.845,.815)*(.86+.24*n1);
  float sp=(fract(sd*7.31)-.62)*.34+vnoise(vU*vec2(1.1,1.4)+sd*77.)*.62+vnoise(vU*4.3+sd*31.)*.26+vnoise(vU*17.)*.12-.10*smoothstep(.3,1.6,vU.y)+.02;float kn=step(.5,ax);
  float e=smoothstep(.655,.690+px*2.,sp)*kn,ed=smoothstep(.625,.66,sp)*(1.-e)*kn;
  if(e>.001){vec2 qk=vec2(1./XM_SD[SOIL].x);XMat s=xmUVg(SOIL,vU*qk+sd,g1*qk,g2*qk,N,T,B,d);float str=vnoise(vec2(vU.x*22.+vU.y*9.,vU.y*31.-vU.x*7.));alb=mix(alb,s.alb*vec3(1.38,1.47,1.52)*(.85+.4*str),e*.85);n=normalize(mix(n,s.n,e));rough=mix(rough,.97,e);ao*=1.-.25*e*(1.-smoothstep(.66,.70,sp));}
  alb*=1.+.05*ed;}
 else if(vM==7){float H=vU.y;float eff=smoothstep(.55,.8,n1*.6+vnoise(vU*vec2(1.3,3.)+sd*9.)*.4)*exp(-max(H-.2,0.)*.5);alb=mix(alb,vec3(.66,.65,.60)*(.8+.4*m.h),eff*.35);float ms=exp(-max(H,0.)*1.5)*smoothstep(.35,.75,n1*.5+n2*.5);alb=mix(alb,vec3(.20,.22,.12),ms*.55);
  float st=smoothstep(.52,.9,vnoise(vec2(vU.x*1.3+sd*40.+.5*vnoise(vU*.7),vU.y*.13))*.65+vnoise(vec2(vU.x*7.,vU.y*.35))*.35);alb*=1.-.24*st;alb*=.90+.22*vnoise(vU*.33+sd*3.);}
 else if(vM==8||vM==9||vM==26){float ms=smoothstep(.50,.80,n1*.6+vnoise(vW.xz*4.+vW.y*3.)*.4+(vM==9?-.10:.0)+xmJ*.25);alb=mix(alb,(uMD.w>.5?mix(alb*.72,vec3(.15,.14,.16),.4):vW.y<-1.&&length(vW.xz-vec2(752.,-146.))<120.?vec3(.15,.14,.16):vec3(.27,.28,.17))*(.7+.6*m.h),ms*.45);rough=mix(rough,.96,ms);}   // the citadel has soot, not moss; underground it is damp
 else if(vM==10){                                              // rammed earth: lifts, putlog holes, rain channels
  {float q=dot(m.alb,vec3(.33))/max(dot(XM_MEAN[L].rgb,vec3(.33)),.02);alb=vC*vec3(.46,.385,.285)*(.72+.28*clamp(q,.3,1.7))*(.88+.24*n1);n=normalize(mix(G,n,.45));}bool tl=ax>150.;float lf=vU.y/(tl?.42:.125)+(tl?.6:.35)*vnoise(vec2(vU.x*.6,vU.y*(tl?.8:2.))+sd)+(tl?.05*vnoise(vU*11.):0.),l0=floor(lf),fl=lf-l0,k=1.-smoothstep(.02,.07,px),hl=hash12(vec2(l0,sd*91.));alb*=mix(1.,.86+.24*hl,.35+.65*k);
  float gr=smoothstep(.0,tl?.05:.10,fl)*(1.-smoothstep(tl?.97:.90,1.,fl));n=normalize(n+B*(fl-.5)*(tl?.14:.35)*k);if(tl){float gt=vnoise(vU*vec2(5.,16.)+sd)*.6+vnoise(vU*vec2(19.,27.))*.4;alb*=1.+(gt-.5)*.42*k;gr=mix(1.,gr,.6+.4*vnoise(vU*1.7));}ao*=mix(.94,.70+.30*gr,k);
  float ch=vnoise(vec2(vU.x*.9+sd*30.,vU.y*.10))*.6+vnoise(vec2(vU.x*3.1,vU.y*.22+sd))*.4;float g=smoothstep(.52,.78,ch);alb*=1.-.22*g;n=normalize(n+T*(vnoise(vec2(vU.x*3.1+.12,vU.y*.22+sd))-vnoise(vec2(vU.x*3.1-.12,vU.y*.22+sd)))*1.1);
  vec2 hq=vec2(vU.x/1.9+.5*mod(floor(vU.y/1.25),2.),vU.y/1.25),hf=(fract(hq)-.5)*vec2(1.9,1.25);hf+=(hash22(floor(hq)+sd*7.)-.5)*.25;float hr=length(hf)+.02*vnoise(vU*30.),hm=1.-smoothstep(.055,.070+px,hr);hm*=step(.25,hash12(floor(hq)+sd*3.))*step(.5,vU.y);alb*=1.-.80*hm;ao*=1.-.6*hm;}
 else if(vM==11||vM==27){float ly=vU.y/.34+.3*vnoise(vU*vec2(2.1,.6)+sd*7.),fl=fract(ly),k=1.-smoothstep(.05,.2,px);if(vM==11){ao*=mix(.92,.62+.38*smoothstep(1.,.72,fl),k);alb*=.86+.24*(1.-fl)*k+.1*(1.-k);}
  float old=smoothstep(.30,.75,n1*.6+vnoise(vW.xz*2.7)*.4);alb=mix(alb*vec3(1.10,1.05,.92),alb*vec3(.80,.80,.80),old*.8);float ms=smoothstep(.62,.85,n1*.7+vnoise(vW.xz*3.7+9.)*.35)*(vM==11?1.:0.);alb=mix(alb,vec3(.24,.26,.11)*(.7+.7*m.h),ms*.55);}
 else if(vM==12){                                             // oiled paper windows: lamp-lit from inside at night
  float pn=.92+.12*vnoise(vU*9.+sd*50.);alb=vC*vec3(.80,.74,.60)*pn*(.8+.25*m.h);rough=.9;alb*=.80;glow=vX.y*WG*(.55+.45*smoothstep(1.5,.1,abs(vU.y-.62)))*pn;}
 else if(vM==13||vM==29){                                      // hemp and silk: threads close up, hanging folds, sun-bleached dye, seamed hem
  bool fl=vM==29;vec2 cu=fl?vU*vec2(1.3,2.9):vU;float wk=1.-smoothstep(.0005,.0016,px),cr=floor(cu.x*380.)+floor(cu.y*380.);
  if(wk>0.){vec2 q=fract(cu*380.)-.5;float s=mod(cr,2.)>.5?q.x:q.y;n=normalize(n+(mod(cr,2.)>.5?T:B)*s*.7*wk);alb*=1.-.30*wk*abs(s)*2.;}
  float fo=cu.x*6.5+sd*40.+1.1*sin(cu.y*1.3+sd*9.),fa=(fl?.16+.55*vU.y:.22)*(.5+.8*n1);n=normalize(n+T*cos(fo)*fa);ao*=1.-.28*fa*(.5-.5*sin(fo));
  alb=mix(alb,vec3(dot(alb,vec3(.36,.42,.22)))*vec3(1.10,1.04,.92),.28+.22*n1);alb*=.86+.20*vnoise(cu*vec2(2.3,.6)+sd*31.);
  if(fl){float mx=g1.x*g2.y-g1.y*g2.x>0.?1.-vU.x:vU.x;vec2 q=vec2(mx,1.30-vU.y*2.2);int w=int(ax+.5);float t=q.y>0.&&q.y<1.?textureLod(uTxt,(vec2(float(w&7),9.-float(w>>3))+clamp(q,.02,.98))/vec2(8.,10.),clamp(log2(px*192.),0.,5.)).r:0.;bool lt=dot(vC,vec3(.33))>.55;
   float ink=smoothstep(.36,.60,t)*(.80+.2*vnoise(cu*60.));alb=mix(alb,lt?vec3(.085,.075,.07):vec3(.60,.55,.44),ink*.9);
   vec2 e=min(vU,1.-vU)*vec2(1.3,2.9);float ed=min(e.x,e.y);alb*=1.-.35*(1.-smoothstep(.045,.052+px,abs(ed-.052)*4.));alb*=.88+.12*smoothstep(.0,.05,ed);
   alb=mix(alb,alb*vec3(.62,.58,.52),smoothstep(.70,1.,vU.y+.25*(n2-.5))*.6);}
  tr=alb*.5;ao=mix(ao,1.,.2);}
 else if(vM==30){alb=vC*(.80+.35*n1)*mix(1.,.55+.9*vnoise(vec2(vW.x*6.1+vW.y*4.3,vW.z*6.7-vW.y*5.1)),1.-smoothstep(.04,.16,px));rough=.55;n=normalize(N+.25*(vnoise(vW.xz*31.+vW.y*17.)-.5));ao=mix(ao,1.,.25);tr=alb*vec3(1.05,1.15,.45);}
 else if(vM==31){vec2 q=vW.xz,e=vec2(.12,0.);float t=uTime*.35;                // still canal water: silt green, sky in the ripples
#define WV(p) (vnoise(p*1.7+vec2(t,t*.6))*.6+vnoise(p*4.9-vec2(t*1.3,-t))*.28+vnoise(p*.35+t*.2)*.8)
  float h0=WV(q),fd=1./(1.+d*.04);n=normalize(vec3((h0-WV(q+e))*.55*fd,1.,(h0-WV(q+e.yx))*.55*fd));alb=vC*(.8+.4*vnoise(q*.4));rough=.09;}
 else if(vM==23&&ax>.5){float ms=smoothstep(.30,.75,G.y*.62+n1*.35+vnoise(vW.xz*3.1+vW.y)*.35-.12);alb=mix(alb,vec3(.17,.215,.075)*(.65+.7*m.h),ms*.85);rough=mix(rough,.98,ms);n=normalize(mix(n,G,ms*.45));}   // fallen trunks: moss on the weather side
 else if(vM==14||vM==25){met=xmMetal(L,m);}
 else if(vM==15){float nd=vU.y/.33+sd*5.,fn=abs(fract(nd)-.5);float k=1.-smoothstep(.01,.05,px);alb=mix(alb*vec3(1.15,1.02,.95),vec3(.44,.385,.285)*(.8+.4*m.h),.68);alb*=1.-.35*smoothstep(.46,.49,fn)*k;}
 else if(vM==17){glow=1.;alb=vC*.8;if(ax>.5){float f=vX.w,q=vnoise(vec2(vU.x*7.+sd*9.,vU.y*5.-uTime*3.6))*.65+vnoise(vec2(vU.x*17.,vU.y*11.-uTime*7.))*.35;if(q<f*1.05-.06)discard;glow=.75+.9*(q-f);}}
 else if(vM==18){alb=vC*.10;rough=1.;n=N;}
 else if(vM==19){                                             // woven mat: over–under strips
  vec2 q=vU/.055,c=floor(q),f=fract(q)-.5;float od=mod(c.x+c.y,2.),k=1.-smoothstep(.10,.45,px/.055);float s=od>.5?f.y:f.x,e=od>.5?f.x:f.y;n=normalize(N+(od>.5?B:T)*s*.9*k+(od>.5?T:B)*e*.4*k);ao*=mix(.9,.62+.38*smoothstep(.5,.34,max(abs(f.x),abs(f.y))),k);
  alb=vC*vec3(.53,.475,.365)*(.80+.30*hash12(c+sd*9.)*k+.15*(1.-k))*(.85+.25*n1);rough=.85;tr=alb*vec3(.34,.31,.26);}
 else if(vM==20){float t=0.;int w=int(ax+.5);vec2 c=vec2(float(w&7),9.-float(w>>3)),q=clamp(vU,.02,.98);t=textureGrad(uTxt,(c+q)/vec2(8.,10.),g1/vec2(8.,10.),g2/vec2(8.,10.)).r;t=smoothstep(.35,.62,t);
  float wr=smoothstep(.62,.80,vnoise(vU*vec2(9.,14.)+sd*30.));bool gd=sd>.5;if(t<.25)discard;alb=mix(m.alb*vC,gd?vec3(.80,.60,.24):vec3(.07,.06,.055),t*(1.-.55*wr));rough=mix(rough,gd?.42:.75,t);met=gd?t*.6*(1.-wr):0.;}
 else if(vM==21){alb=vC*.92;rough=.22+.2*n1;n=N;if(vC.b<.2&&vC.g>vC.b*2.&&vC.r<vC.g*1.45&&vC.r>vC.g*1.2){float w=vnoise(vW.xz*3.1+vW.y*4.7);met=.72;alb=vC*mix(1.75,1.25,w);rough=.24+.22*w;}}   // 鎏金：認顏色，亮面會映天光
 else if(vM==22){vec3 q=m.alb/XM_MEAN[SOIL].rgb;alb=vC*mix(q,vec3(1.),.35)*.6;
  if(ax>99.5){float w=clamp((ax-100.)*.01,0.,1.),f=w*(1.-smoothstep(9.,24.,d)),s=vnoise(vec2(vW.x*2.1+n1*1.3,vW.z*.42)),v=vnoise(vW.xz*3.7);q=mix(min(q,vec3(1.35)),vec3(1.),.35+.45*w);alb=vC*q*.6*(1.+w*((s-.5)*.34+(v-.5)*.20));   // aux 100…200：獸群踩過的土，200 踩得最爛；石子埋掉、一道一道的拖痕、近看是蹄印
   if(f>0.){float kp=smoothstep(.30,.72,vnoise(vW.xz*.33+5.))*.86;vec3 h=hoof(vW.xz,.47,kp),h2=hoof(vW.zx*vec2(1.,-1.)+3.1,.63,kp*.7);h.xy+=vec2(-h2.y,h2.x);h.z=max(h.z,h2.z);n=normalize(n+vec3(-h.x,0.,-h.y)*.62*f);alb*=1.-.26*f*h.z;ao*=1.-.35*f*h.z;}rough=mix(rough,1.,w*.6);}}
 if(vM==24){                                                   // lattice drawn in the shader (mid distance); ax = pattern, close up it is real joinery
  float a=px*.7;vec2 q=vU;float b=0.;if(ax<.5)b=max(bar(fract(q.x/.115)-.5,.13,a/.115),bar(fract(q.y/.62)-.5,.035,a/.62));else if(ax<1.5)b=max(bar(fract(q.x/.15)-.5,.12,a/.15),bar(fract(q.y/.15)-.5,.12,a/.15));else{vec2 r=vec2(q.x+q.y,q.x-q.y)/.21;b=max(bar(fract(r.x)-.5,.09,a/.21),bar(fract(r.y)-.5,.09,a/.21));}
  float cov=ax<.5?.30:ax<1.5?.42:.33;b=mix(b,cov,smoothstep(.03,.09,px));vec3 pa=vec3(.70,.64,.51)*.64;alb=mix(pa,alb,b);ao*=mix(.80,1.,b);glow=vX.y*WG*(1.-b);rough=mix(.9,rough,b);}
 float sh=treeSh(vW,G);vec3 c;
 if(tr.r>0.)c=xmLightT(alb,n,V,vW,rough,ao,sh,tr);else c=xmLight(alb,n,V,vW,rough,met,ao,sh);
 if(vM==31&&ax>9.5){vec2 q=vU-vec2(0.,uTime*ax*.01),w=vec2(vnoise(q*.45+uTime*.05),vnoise(q*.45+9.-uTime*.04));float a=vnoise(q*vec2(.9,.55)+w*2.6),e=vnoise(q*vec2(2.7,1.5)+w*1.7+uTime*.07),cr=abs(a-.5)*1.5+abs(e-.5)*.62,h=mix(1.-smoothstep(.05,.44,cr),1.,smoothstep(90.,170.,ax)*(.12+.62*a));c=mix(vC*vec3(.055,.045,.05)+vec3(.02),vC*vec3(.56,.44,.4)*(.55+.45*h),smoothstep(.0,.55,h));c+=vC*vC*.16*h*h*h;}   // 熔岩（aux = 流速，公分／秒；uv = 橫、順流公尺）
 else if(vM==31&&ax>.5&&ax<1.5){vec2 q=vec2(vU.x+sd*9.,vU.y+uTime*7.);float a=vnoise(q*vec2(1.9,.19)),e=vnoise(q*vec2(6.7,.55)),s=vnoise(q*vec2(19.,1.7)),k=smoothstep(.24,.86,a*.45+e*.35+s*.20),f=max(e*.45+s*.55-.42,0.)*1.7*(.4+.6*a);c=c*.03+vC*(.05+.36*vK+.75*dot(uHor,vec3(.33)))*(.22+1.0*k)+(uHor+uSunC*.4)*vec3(.62,.36,.35)*f*f;}   // falling dark water of the citadel (aux 1): v runs down the drop
 else if(vM==31&&ax>1.5&&(uMD.w>.5||length(vW.xz-vec2(752.,-146.))<150.)){float ry=max(reflect(-V,n).y,0.),F=.04+.8*pow(1.-max(dot(n,V),0.),4.);c=sqrt(vC*vC*(.05+.5*dot(uAmb,vec3(.33)))+pow(mix(uHor,uZen,min(ry*1.6,1.)),vec3(2.))*F*.42*mix(vec3(1.),vC/max(max(vC.r,vC.g),.02),.85));}   // aux 2: still dark red pool
 else if(vM==31){float ry=reflect(-V,n).y;c*=mix(vec3(.34,.50,.40),vec3(.86,.96,.94),smoothstep(.10,.62,ry));}   // banks, eaves and willows stand in the low reflections
 float lp=vK;
 vec3 wl=mix(mix(vec3(1.0,.50,.16),vec3(1.35,.17,.055),vW.y<-1.?1.-smoothstep(88.,150.,length(vW.xz-vec2(752.,-146.))):0.),uMD.rgb,uMD.w);   // lamplight behind the windows of the citadel is red
 if(vM==12||vM==24)c=sqrt(c*c+wl*glow*glow*lp*lp*.62);
 else if(vM==17)c=ax>.5?mix(vC.b>.85?vC*.5:vC.b<.15?vec3(.95,.20,.03):vec3(1.05,.36,.07),vC.b>.85?min(vC*.4+.55,vec3(1.2)):vC.b<.15?vec3(1.2,.66,.17):vec3(1.15,.86,.42),clamp(vC.b<.15?glow*1.35-.85:glow*1.1-.45,0.,1.))*(.2+.9*lp):sqrt(c*c+vC*vC*(vC.b>vC.r?vec3(1.):vec3(1.,.62,.25))*(.10+1.75*lp*lp)*(.72+.28*clamp(dot(N,V),0.,1.)));
 else if(vM==18)c=sqrt(c*c+vec3(1.,.53,.20)*vX.y*vX.y*lp*lp*(.10+.10*vnoise(vW.xz*1.7+vW.y*2.3)));   // open shop fronts far away
 else if(vX.y>0.){float w=vX.y;c=sqrt(c*c+alb*alb*(wl*1.2+vec3(0.,.12,.16))*mix(vec3(1.),vec3(1.,1.55,.62),step(1.2,wl.r))*w*w*lp*lp*2.2*m.ao);}
 o=vec4(fog(c,vW),1.);}`;

// ---- 燈路：每件東西屬於一路，一路一路點上、熄掉（0 公燈整夜，7 火盆；1–3 店，4–6 住家）---------------------------------------------
//        點燈門檻（XX.atmo.lamp）   熄燈（時）   復燃（時）
const CKT=[[.16],[.10,22.4],[.34,23.0],[.24,24.3,28.0],[.46,22.1],[.64,23.1],[.80,25.2,28.7],[.08]],CKV=new Float32Array(8);let ckF=-1;
function sched(){
  if(ckF===XX.frame)return CKV;ckF=XX.frame;const lp=XX.atmo&&XX.atmo.lamp!=null?XX.atmo.lamp:0,ss=(a,b,x)=>{x=clamp((x-a)/ (b-a),0,1);return x*x*(3-2*x);};let h=+S.tod||0;if(h<12)h+=24;
  for(let i=0;i<8;i++){const q=CKT[i];let v=ss(q[0],q[0]+.05,lp)*(.62+.38*lp);if(q[1]&&h<30)v*=1-ss(q[1],q[1]+.05,h)*(1-ss(q[2]||30,(q[2]||30)+.06,h));CKV[i]=Math.max(i===7?Math.max(v,.3):v,(KIT.dark||0)*.96);}return CKV;   // KIT.dark：人在洞裡，白天燈也亮著（99-rsite-1-core.js）
}

// ---- 建置與串流 ----------------------------------------------------------------------------------------------------------
// item = { x, z, r, y0, y1, fn(b, lod) }；lod 0 近、1 中、2 遠、3 碰撞
const SPC=[]; // 平原以外的浮空場地（修練塔、秘境）：鏡頭在附近時由 qzBuild 另外畫
const CS=32,KIT={M,Bld,WORDS,items:[],cells:new Map(),on:false,stats:{l2:0,l1:0,l0:0,mb:0,drawn:0,tris:0,ms:0}};
// it.grp：洞穴、祕境這類「在裡面才看得見」的物件自成一組，KIT.gate[grp](鏡頭) 為假時不串流也不畫；it.one：三級共用遠級的網格（洞壁）
const GATE={},seen=(c,e)=>(!c.g||!GATE[c.g]||GATE[c.g](e))&&!(c.d>60&&KIT.veil&&KIT.veil(c,e));      // KIT.veil(盒, 鏡頭) → 真：遠處這一格被近處的圍牆整個擋住（圓樓中庭），平原地塊也用它
const cells=[],REG={vao:null,vb:null,ib:null};
let SINK=null;function add(it){(SINK||KIT.items).push(it);return it;}
// [modi] 要的時候才建、走了就放掉的一組物件（地底樓層）：collect(組名, fn) 收下 fn 裡所有 K.add 的東西而不進常駐名單；buildGroup / freeGroup 建與放
function collect(grp,fn){const a=SINK,L=SINK=[];try{fn();}finally{SINK=a;}for(const it of L)it.grp=grp;return L;}
function vaoOf(vb,ib){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,STR,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.BYTE,true,STR,12);
  gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.SHORT,true,STR,16);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,STR,20);
  gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,STR,24);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bindVertexArray(null);return vao;
}
function upload(b){
  const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,b.u8.subarray(0,b.nv*STR),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);const u16=b.nv<65536;gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,u16?new Uint16Array(b.ix.subarray(0,b.ni)):b.ix.subarray(0,b.ni),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
  return{vb,ib,vao:vaoOf(vb,ib),n:b.ni,ty:u16?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,sz:u16?2:4,bytes:b.nv*STR+b.ni*(u16?2:4)};
}
function freeMesh(m){gl.deleteBuffer(m.vb);gl.deleteBuffer(m.ib);gl.deleteVertexArray(m.vao);KIT.stats.mb-=m.bytes/ 1048576;}
const guard=(it,b,lod)=>{const nv=b.nv,ni=b.ni,st=b.st.length;b.lod=lod;b.lt=null;b.ca=255;b.cl=0;b.cw=0;b.ck=it.ck|0;b.wk=null;try{it.fn(b,lod);}catch(e){b.nv=nv;b.ni=ni;if(KIT.err!==e.message){KIT.err=e.message;XX.logErr&&XX.logErr('qzbuild:item',e);}}while(b.st.length>st)b.pop();};
// [perf] Every item remembers its own piece of each level's index buffer and its box: draw() skips what is out of sight, takes the level by the item's own distance and
// goes from near to far. Before, a cell of 32 m was one draw in build order: 40 % of its triangles were outside the view and walls were lit again and again from behind.
function part(it,b,L){const n0=b.ni,v0=b.nv;if(!(it.one&&L<2))guard(it,b,L);(it.R||(it.R=[null,null,null]))[L]=[n0,b.ni-n0];let B=it.b;if(!B)B=it.b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=v0;i<b.nv;i++){const o=i*7;for(let k=0;k<3;k++){const v=b.f[o+k];if(v<B[k])B[k]=v;if(v>B[k+3])B[k+3]=v;}}}
// flames, writing and leaves have holes (discard): they go to the end of a cell's index range and are drawn last, everything else by a program without a discard (XL.solid)
const HOLES=1<<M.GLOW|1<<M.TEXT|1<<M.LEAF;let SI=new Uint32Array(1<<15);
function split(c,b,L,i0){
  const n=b.ni-i0,ix=b.ix,u=b.u8;if(SI.length<n)SI=new Uint32Array(n*2);SI.set(ix.subarray(i0,b.ni));let o=i0;
  for(const h of[0,1])for(const it of c.items){const R=it.R[L];if(!h)R[4]=R[0],R[5]=R[1];const a=R[4]-i0,o0=o;for(let i=a;i<a+R[5];i+=3)if((HOLES>>(u[SI[i]*STR+23]&31)&1)===h){ix[o++]=SI[i];ix[o++]=SI[i+1];ix[o++]=SI[i+2];}R[h*2]=o0;R[h*2+1]=o-o0;if(!h&&it===c.items[c.items.length-1])c.sN=o-i0;}
  return c.sN;
}
// L2：整張圖一個緩衝，每格一段；同時把碰撞級（3）收成三角面交給 XX.solid
function* layOut(items,map,list,b,C){
  for(const it of items){const n=Math.floor(it.x/ CS)*65536+Math.floor(it.z/ CS),k=it.grp?it.grp+n:n;let c=map.get(k);if(!c){map.set(k,c={g:it.grp,items:[],m:[null,null],M:null,job:null,use:0,x0:1e9,y0:1e9,z0:1e9,x1:-1e9,y1:-1e9,z1:-1e9});list.push(c);}c.items.push(it);}
  for(const c of list){
    c.i0=b.ni;const v0=b.nv;let t1=performance.now();for(const it of c.items){part(it,b,2);if(it.solid!==false)guard(it,C,3);if(performance.now()-t1>8){yield;t1=performance.now();}}   // 大件（岩體）多的格子中途也讓出一幀
   c.n2=b.ni-c.i0;c.s2=split(c,b,2,c.i0);
    for(let i=v0;i<b.nv;i++){const o=i*7,x=b.f[o],y=b.f[o+1],z=b.f[o+2];if(x<c.x0)c.x0=x;if(x>c.x1)c.x1=x;if(y<c.y0)c.y0=y;if(y>c.y1)c.y1=y;if(z<c.z0)c.z0=z;if(z>c.z1)c.z1=z;}
    c.x0-=.6;c.y0-=.6;c.z0-=.6;c.x1+=.6;c.y1+=1.2;c.z1+=.6;c.cx=(c.x0+c.x1)/ 2;c.cy=(c.y0+c.y1)/ 2;c.cz=(c.z0+c.z1)/ 2;c.r=hyp(c.x1-c.x0,c.y1-c.y0,c.z1-c.z0)/ 2;yield;
  }
}
function* buildStatic(){   // 一格一步：由 99-qingming.js 的 later() 分幀執行
  plaques();
  const t0=performance.now();KIT.cells.clear();cells.length=0;const b=new Bld(1<<17),C=new Bld(1<<16);yield* layOut(KIT.items,KIT.cells,cells,b,C);
  KIT.solid=C;KIT.far=b;KIT.stats.l2=b.ni/ 3;KIT.stats.cells=cells.length;KIT.stats.col=C.ni/ 3;KIT.stats.ms=Math.round(performance.now()-t0);return b.ni>0;
}
// ---- 一組物件：建好才放進場景（中途停下來不留痕跡）。格子帶自己的遠級網格 c.M；放掉時緩衝、格子、建到一半的近級都還回去，KIT.stats 回到原值 ----
const GROUPS=new Map();
function* buildGroup(grp,items){
  const b=new Bld(1<<15),C=new Bld(1<<14),L=[];yield* layOut(items,new Map(),L,b,C);for(const it of items)it.l=undefined;if(GROUPS.has(grp))freeGroup(grp);
  const G={grp,cells:L,m:b.ni?upload(b):null,col:C,l2:b.ni/ 3,ncol:C.ni/ 3};for(const c of L){c.M=G.m;cells.push(c);}yield;
  if(G.m)KIT.stats.mb+=G.m.bytes/ 1048576;KIT.stats.l2+=G.l2;KIT.stats.col+=G.ncol;KIT.stats.cells=cells.length;KIT.stats.groups=(KIT.stats.groups|0)+1;GROUPS.set(grp,G);return G;
}
function freeGroup(grp){
  const G=GROUPS.get(grp);if(!G)return false;GROUPS.delete(grp);const S=new Set(G.cells);for(let i=cells.length-1;i>=0;i--)if(S.has(cells[i]))cells.splice(i,1);
  for(const c of G.cells){if(c.job&&c.job.b)c.job.b.busy=false;c.job=null;for(const k of[0,1])if(c.m[k]){freeMesh(c.m[k]);c.m[k]=null;}c.items.length=0;}
  if(G.m)freeMesh(G.m);KIT.stats.l2-=G.l2;KIT.stats.col-=G.ncol;KIT.stats.cells=cells.length;KIT.stats.groups--;if(Math.abs(KIT.stats.mb)<1e-9)KIT.stats.mb=0;return true;
}
// 碰撞級 → 12-solid 用的三角湯（位置＋法線，6 個浮點）
function* solidSoup(){const D=yield* soupOf(KIT.solid);KIT.solid=null;return D;}
function* soupOf(C){
  const n=C.ni,D=new Float32Array(n*6),f=C.f;for(let i=0;i<n;i+=3){if(!(i%12288))yield;
    const a=C.ix[i]*7,b=C.ix[i+1]*7,c=C.ix[i+2]*7,ux=f[b]-f[a],uy=f[b+1]-f[a+1],uz=f[b+2]-f[a+2],vx=f[c]-f[a],vy=f[c+1]-f[a+1],vz=f[c+2]-f[a+2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=hyp(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    let o=i*6;for(const p of[a,b,c]){D[o]=f[p];D[o+1]=f[p+1];D[o+2]=f[p+2];D[o+3]=nx;D[o+4]=ny;D[o+5]=nz;o+=6;}}
  return D;
}
// 低 and the governor's last rungs draw with a short program (09-lite.js)
const prog=XL.duo('qzBld',()=>[VS,FS()],()=>[XL.houseVS(VS),XL.houseFS()],p=>{gl.useProgram(p);gl.uniform1iv(p.u('uLY'),LY.map(n=>XM_BAKE.L[n]));const l=p.u('uTxt');if(l)gl.uniform1i(l,7);},true);
const early=()=>KIT.txt||(KIT.txt=atlas());   // 99-qz-in-3-gl.js needs the writing before 青州 is built
function* initGL(){
  prog();yield;early();yield;
  const b=KIT.far;REG.m=upload(b);KIT.stats.mb+=REG.m.bytes/ 1048576;KIT.far=null;KIT.on=true;
}
const tier=()=>qName==='low'?0:qName==='med'?1:qName==='high'?2:3;
const R0=[0,18,27,75],R1=[22,76,106,240];
let BW=[null,null],lastC=[1e9,0],tDraw=0;
const cellD=(c,e)=>hyp(Math.max(c.x0-e[0],0,e[0]-c.x1),Math.max(c.y0-e[1],0,e[1]-c.y1)*.8,Math.max(c.z0-e[2],0,e[2]-c.z1));
// 依距離挑要建的格，在時間預算內逐件建立
function stream(e,budget){
  const q=tier(),k=XL.k(),r0=R0[q]*k,r1=Math.max(R1[q]*k,14),t0=performance.now(),now=++tDraw;let best=[],mem=KIT.stats.mb;
  for(const c of cells){c.d=cellD(c,e);if(!seen(c,e))continue;if(c.d<r1*1.12){if(c.m[1])c.m[1].use=now;else if(c.d<r1)best.push([c.d+40,c,1]);}if(r0&&c.d<r0*1.2){if(c.m[0])c.m[0].use=now;else if(c.d<r0)best.push([c.d+(c.m[1]?0:41),c,0]);}}
  if(best.length){
    best.sort((a,b)=>a[0]-b[0]);
    for(const[,c,L]of best){
      let j=c.job&&c.job.L===L?c.job:(c.job={L,i:0,b:null});const B=j.b||(j.b=BW[L]&&!BW[L].busy?BW[L]:new Bld(1<<15));if(!BW[L])BW[L]=B;if(j.i===0){B.reset();B.busy=true;}
      while(j.i<c.items.length){part(c.items[j.i++],B,L);if(performance.now()-t0>budget)break;}
      if(j.i>=c.items.length){split(c,B,L,0);const m=upload(B);m.use=now;c.m[L]=m;B.busy=false;c.job=null;KIT.stats.mb+=m.bytes/ 1048576;}
      if(performance.now()-t0>budget)break;
    }
  }
  KIT.pending=best.length;
  // 淘汰：超出上限時丟掉最久未用的
  const cap=q>=3?(XX.ultraBig()?520:260):q===2?180:100;if(mem>cap){const L=[];for(const c of cells)for(const k of[0,1])if(c.m[k]&&c.m[k].use<now-60)L.push([c.m[k].use,c,k]);L.sort((a,b)=>a[0]-b[0]);for(const[,c,k]of L){freeMesh(c.m[k]);c.m[k]=null;if(KIT.stats.mb<cap*.85)break;}}
}
let ft=0;
function tick(e){const now=performance.now(),dt=ft?now-ft:16;ft=now;const jump=hyp(e[0]-lastC[0],e[2]-lastC[1])>30;lastC=[e[0],e[2]];stream(e,jump?900:clamp(dt*.16,2.5,220));}
const mdx=gl.getExtension('WEBGL_multi_draw'),MC=new Int32Array(8192),MO=new Int32Array(8192);
// index ranges [offset, count] of one mesh in one call
function runs(m,A){
  if(!A.length)return;let n=0;for(const[o,c]of A){if(!c)continue;if(n&&MO[n-1]+MC[n-1]*m.sz===o*m.sz)MC[n-1]+=c;else if(n<8192){MO[n]=o*m.sz;MC[n++]=c;}}if(!n)return;
  gl.bindVertexArray(m.vao);if(mdx&&n>1)mdx.multiDrawElementsWEBGL(gl.TRIANGLES,MC,0,m.ty,MO,0,n);else for(let i=0;i<n;i++)gl.drawElements(gl.TRIANGLES,MC[i],m.ty,MO[i]);KIT.stats.drawn++;
}
// 遠級的清單照網格分開：常駐的一份，每一組（地底樓層）各一份
const farOf=(F,c)=>{const m=c.M||REG.m;let a=F.get(m);if(!a)F.set(m,a=[[],[]]);return a;};
// one cell near the camera, item by item; what is far enough for the coarse level goes to the far list L2, everything with holes to H
function drawCell(c,q,e,F,H){
  const k=XL.k(),r0=R0[q]*k,r1=Math.max(R1[q]*k,14),S=[[],[]],[L2,h2]=farOf(F,c),by=(a,b)=>a[0]-b[0];let tr=0;
  for(const it of c.items){const b=it.b;if(!b||b[0]>b[3]||!boxVisible(b[0]-.4,b[1]-.2,b[2]-.4,b[3]+.4,b[4]+1.2,b[5]+.4))continue;
    const d=hyp(Math.max(b[0]-e[0],0,e[0]-b[3]),Math.max(b[1]-e[1],0,e[1]-b[4])*.8,Math.max(b[2]-e[2],0,e[2]-b[5])),h=it.l;let L=d<r0*(h===0?1.1:1)?0:d<r1*(h===1||h===0?1.06:1)?1:2;it.l=L;   // the level in use holds on a little longer
    if(it.one)L=2;if(L===0&&!c.m[0])L=1;if(L===1&&!c.m[1])L=c.m[0]&&d<r0*1.6?0:2;const R=it.R[L];if(!R)continue;tr+=R[1]+R[3];if(L===2){L2.push([R[0],R[1]]);h2.push([R[2],R[3]]);}else S[L].push([d,R]);}
  for(const L of[0,1]){const A=S[L];if(!A.length)continue;A.sort(by);runs(c.m[L],A.map(a=>[a[1][0],a[1][1]]));H[0].push([c.m[L],A.map(a=>[a[1][2],a[1][3]])]);}
  return tr;
}
function bind(p){gl.useProgram(p);setCommon(p);gl.uniform4f(p.u('uAt'),0,0,0,0);gl.uniform2f(p.u('uTilt'),0,0);gl.uniform1f(p.u('uBk'),1);const m=KIT.light,l=p.u('uMD');if(l)gl.uniform4f(l,m?m[0]:0,m?m[1]:0,m?m[2]:0,m?1:0);}   // KIT.light：地底樓層的燈色（null = 照地面的規矩）
let run0=-1,run1=0,runM=null;const flushRun=()=>{if(run0>=0){gl.bindVertexArray(runM.vao);gl.drawElements(gl.TRIANGLES,run1-run0,runM.ty,run0*runM.sz);KIT.stats.drawn++;run0=-1;}};
function draw(e,far,refl){
  if(!KIT.on)return 0;if(!refl)tick(e);const q=tier(),p=prog(!refl),ph=prog(),use=p=>{bind(p);gl.uniform1fv(p.u('uCk'),sched());XX.bindTex(KIT.txt,7);};use(p);gl.disable(gl.CULL_FACE);KIT.stats.drawn=0;let tr=0;flatFirst(true);
  const sl=KIT.sealed&&KIT.sealed(e),near=[],F=new Map(),H=[[]],lim=Math.max(R1[q]*XL.k(),14)*1.06;for(const c of cells){if(c.d===undefined)c.d=cellD(c,e);if(c.d>far||sl&&!c.g||!seen(c,e))continue;if(!boxVisible(c.x0,c.y0,c.z0,c.x1,c.y1,c.z1))continue;
    if(refl)farOf(F,c)[0].push([c.i0,c.n2]);else if(!c.m[0]&&!c.m[1]||c.d>lim){const A=farOf(F,c);tr+=c.n2;A[0].push([c.i0,c.s2]);A[1].push([c.i0+c.s2,c.n2-c.s2]);}else near.push(c);}
  near.sort((a,b)=>a.d-b.d);for(const c of near)tr+=drawCell(c,q,e,F,H);   // [perf] near walls first: they hide most of the far ones
  for(const[m,A]of F)runs(m,A[0]);if(!refl){if(ph!==p)use(ph);for(const[m,A]of H[0])runs(m,A);for(const[m,A]of F)runs(m,A[1]);}KIT.p=ph;
  gl.bindVertexArray(null);flatFirst(false);if(!refl)KIT.stats.tris=tr/ 3;return KIT.stats.drawn;
}
function shadow(c){
  if(!KIT.on)return;const q0=tier();const p=KIT.pD||(KIT.pD=XX.depthProg(VS,'qzBldSh'));bind(p);let n=0;const sl=KIT.sealed&&KIT.sealed(S.cam.pos);   // sealed：在洞的深處，外頭一律看不見
  for(const q of cells){if(!c.vis(q.cx,q.cy,q.cz,q.r)||sl&&!q.g||!seen(q,S.cam.pos))continue;if(q.ns===undefined)q.ns=q.items.some(i=>i.noSh);const m=c.i<2&&!c.low&&!q.ns&&q.d<(q0>2?130:64)?q.m[1]:null;if(m){flushRun();gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,m.ty,0);n++;}else if(q.ns){flushRun();const A=[];for(const i of q.items)if(!i.noSh&&i.R&&i.R[2])A.push([i.R[2][0],i.R[2][1]],[i.R[2][2],i.R[2][3]]);runs(q.M||REG.m,A);n++;}   // noSh：祕境的洞壁不投影，月光才照得進來
    else if(run0>=0&&run1===q.i0&&runM===(q.M||REG.m))run1=q.i0+q.n2;else{flushRun();runM=q.M||REG.m;run0=q.i0;run1=q.i0+q.n2;n++;}}
  flushRun();gl.bindVertexArray(null);stats.draws+=n;
}
Object.assign(KIT,{gate:GATE,dark:0,prog,early,LY,STR,space(x,y,z){SPC.push([x,y,z]);},nearSpace(e){for(const p of SPC)if(hyp(p[0]-e[0],p[1]-e[1],p[2]-e[2])<420)return true;return false;},add,sched,collect,buildStatic,buildGroup,freeGroup,groups:GROUPS,soupOf,solidSoup,initGL,draw,shadow,stream,upload,VS,bind,tier,cellList:cells});
XX.qzKit=KIT;
})();
