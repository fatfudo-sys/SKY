// 99-qz-0a-figure.js — 青州人物的造型：骨架、頭臉、髮式帽巾、衣袍鞋履、隨身貨物（全部由程式算出，每種人四級精度）
//   說明見 docs/modules/qzlife.md。座標：公尺、腳底 y=0、+Z 向前、+X 為人物的左手邊。輸出一個 MB（頂點 32 B）。
//   XX.qzLife.fig { RIGS, BN, MB, build(archetype, lod), ARCH, face textures } → 99-qz-0c-crowd.js 使用
const XX=window.XX;if(!XX||!XX.game||!XX.qingming)return;
const LIFE=XX.qzLife=XX.qzLife||{};
const{sin,cos,abs,min,max,hypot,sqrt,PI,floor,pow,sign,atan2,exp}=Math,TAU=PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const h1=n=>{const s=sin(n*127.1+11.7)*43758.5453;return s-floor(s);};
const vn=(x,y)=>{const i=floor(x),j=floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),H=(a,b)=>h1(a*1.37+b*57.31);return mix(mix(H(i,j),H(i+1,j),u),mix(H(i,j+1),H(i+1,j+1),u),v);};
// surface kinds (the fragment shader knows how each one looks and which of the person's colours it takes)
const SL={SKIN:0,CA:1,CB:2,CC:3,HAIR:4,SHOE:5,WOOD:6,STRAW:7,FUR:8,HORN:9,METAL:10,PAPER:11,ROPE:12,PLAIN:13,EYE:14,LINEN:15,GAUZE:16,FEATHER:17,SILK:18,FACE:19,HAT:20,GLOW:21};

// =====================================================================================================
// 1. 骨架
// =====================================================================================================
const NAMES=['pelvis','spine','chest','neck','head','uaL','faL','hnL','uaR','faR','hnR','thL','shL','ftL','thR','shR','ftR',
  'kFL','kFR','kBL','kBR','lFL','lFR','lBL','lBR','prop','prA','prB','slL','slR'];
const BN={};NAMES.forEach((n,i)=>BN[n]=i);
const PAR=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15,0,0,0,0,17,18,19,20,-1,-1,-1,6,9];
function rig(o){
  const R=Object.assign({NAMES,PAR,n:NAMES.length},o),J=R.J=NAMES.map(()=>[0,0,0]),set=(n,x,y,z)=>{J[BN[n]]=[x,y,z];};
  set('pelvis',0,o.pelvis,0);set('spine',0,o.spine,-.008);set('chest',0,o.chest,-.012);set('neck',0,o.neck,-.018);set('head',0,o.headJ,-.012);
  const A=R.armA=.30,dx=sin(A),dy=-cos(A);
  for(const[s,k]of[['L',1],['R',-1]]){
  const x=o.shX,y=o.shY,z=-.014,e=[x+dx*o.ua,y+dy*o.ua,z-.012],w=[e[0]+dx*.8*o.fa,e[1]+dy*o.fa*1.02,z+.008];
  set('ua'+s,k*x,y,z);set('fa'+s,k*e[0],e[1],e[2]);set('hn'+s,k*w[0],w[1],w[2]);set('sl'+s,k*w[0],w[1],w[2]);
  set('th'+s,k*o.hipX,o.hipY,0);set('sh'+s,k*o.hipX*1.07,o.kneeY,.012);set('ft'+s,k*o.hipX*1.1,o.ankY,-.018);
  for(const[f,z]of[['F',1],['B',-1]]){set('k'+f+s,k*o.hipX*.8,o.hipY+.03,z*.055*o.hipX/.088);set('l'+f+s,k*o.hipX*1.05,o.kneeY+.02,z*.085*o.hipX/.088);}
  }
  return R;
}
// torso cross-sections: [y, half width, half depth, centre z]
const RIGS={
  M:rig({id:'M',top:1.70,pelvis:.93,spine:1.03,chest:1.19,neck:1.425,headJ:1.485,headC:1.572,hs:1,shX:.163,shY:1.372,ua:.285,fa:.25,hipX:.088,hipY:.905,kneeY:.485,ankY:.085,
  T:[[.76,.172,.130,-.004],[.90,.172,.128,-.006],[1.02,.150,.112,.002],[1.14,.160,.116,.004],[1.26,.176,.124,.004],[1.33,.184,.118,-.002],[1.375,.176,.102,-.010],[1.405,.138,.086,-.016],[1.43,.092,.072,-.020],[1.452,.064,.061,-.018]]}),
  F:rig({id:'F',top:1.58,pelvis:.87,spine:.965,chest:1.11,neck:1.322,headJ:1.372,headC:1.455,hs:.935,shX:.137,shY:1.268,ua:.262,fa:.23,hipX:.082,hipY:.845,kneeY:.455,ankY:.08,
  T:[[.72,.172,.132,-.006],[.85,.168,.126,-.008],[.965,.128,.100,.0],[1.05,.134,.106,.004],[1.14,.146,.122,.012],[1.20,.150,.114,.006],[1.265,.146,.092,-.008],[1.295,.112,.076,-.014],[1.322,.072,.060,-.018],[1.345,.052,.050,-.016]]}),
  K:rig({id:'K',top:1.14,pelvis:.60,spine:.67,chest:.775,neck:.92,headJ:.955,headC:1.036,hs:.87,shX:.103,shY:.885,ua:.19,fa:.17,hipX:.060,hipY:.585,kneeY:.315,ankY:.06,
  T:[[.50,.122,.098,0],[.60,.122,.100,.002],[.67,.114,.098,.008],[.75,.116,.094,.004],[.82,.122,.090,0],[.865,.120,.080,-.004],[.892,.104,.070,-.010],[.91,.078,.058,-.014],[.93,.052,.050,-.016],[.945,.043,.043,-.016]]})
};
function torso(R,y){const T=R.T;let i=0;while(i<T.length-2&&T[i+1][0]<y)i++;const a=T[i],b=T[i+1],t=clamp((y-a[0])/(b[0]-a[0]),0,1),k=t*t*(3-2*t)*.4+t*.6;return[mix(a[1],b[1],k),mix(a[2],b[2],k),mix(a[3],b[3],k)];}

// =====================================================================================================
// 2. 網格
// =====================================================================================================
class MB{
  constructor(){this.P=[];this.N=[];this.B=[];this.W=[];this.U=[];this.C=[];this.S=[];this.I=[];this.xf=null;}
  get nv(){return this.S.length;}
  v(p,n,b,w,u,v,c,ao,s){
  const i=this.S.length,X=this.xf;if(X){p=X.p(p);n=X.n(n);}
  this.P.push(p[0],p[1],p[2]);this.N.push(n[0],n[1],n[2]);this.B.push(b[0]||0,b[1]||0,b[2]||0,b[3]||0);this.W.push(w[0],w[1]||0,w[2]||0,w[3]||0);this.U.push(u,v);this.C.push(c[0],c[1],c[2],ao);this.S.push(s);return i;
  }
  t(a,b,c){if(a!==b&&b!==c&&a!==c)this.I.push(a,b,c);}
  add(m){const o=this.nv;for(const k of['P','N','B','W','U','C','S']){const d=this[k],s=m[k];for(let i=0;i<s.length;i++)d.push(s[i]);}for(let i=0;i<m.I.length;i++)this.I.push(m.I[i]+o);return this;}
  pack(){
  const n=this.nv,buf=new ArrayBuffer(n*32),F=new Float32Array(buf),I8=new Int8Array(buf),U8=new Uint8Array(buf),I16=new Int16Array(buf),q=v=>clamp(Math.round(v*255),0,255);
  for(let i=0;i<n;i++){
  F[i*8]=this.P[i*3];F[i*8+1]=this.P[i*3+1];F[i*8+2]=this.P[i*3+2];const o=i*32;
  for(let k=0;k<3;k++)I8[o+12+k]=clamp(Math.round(this.N[i*3+k]*127),-127,127);U8[o+15]=this.S[i];
  let s=0;for(let k=0;k<4;k++)s+=this.W[i*4+k];s=s||1;let r=255;for(let k=3;k>=0;k--){U8[o+16+k]=this.B[i*4+k];const w=k?q(this.W[i*4+k]/s):r;U8[o+20+k]=clamp(w,0,255);r-=w;}
  I16[o/2+12]=clamp(this.U[i*2]*1024,-32767,32767);I16[o/2+13]=clamp(this.U[i*2+1]*1024,-32767,32767);
  for(let k=0;k<3;k++)U8[o+28+k]=q(this.C[i*4+k]/1.6);U8[o+31]=q(this.C[i*4+3]);
  }
  return{buf,n,idx:this.I};
  }
}
const WHITE=[1,1,1],O={};
// grid surface: fn(u, v, o) fills o.p o.b o.w [o.u o.v o.c o.ao o.s]; us, vs = parameter lists. Smooth normals from the finished points.
function grid(B,us,vs,closed,fn,opt={}){
  if(closed&&opt.seam)us=us.concat(us[0]+TAU);const nu=us.length,nv=vs.length,wr=closed&&opt.seam?nu-1:nu,P=new Array(nu*nv),D=[]; // seam: the first column is repeated so that uv can run round
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const o={p:null,b:[0],w:[1],u:0,v:0,c:WHITE,ao:1,s:opt.s||0};fn(us[i],vs[j],o);if(wr<nu&&i===wr)o.p=P[j*nu];P[j*nu+i]=o.p;D.push(o);}
  // the normal and the winding agree; which side is "out" is found from the row centres (closed) or the overall centre (open); opt.inv = an inner lining
  const base=B.nv,at=(i,j)=>P[j*nu+(closed?(i+wr)%wr:clamp(i,0,nu-1))],NN=[];let vote=0;
  const ctr=(j0,j1)=>{const c=[0,0,0];let k=0;for(let j=j0;j<j1;j++)for(let i=0;i<nu;i++){const p=P[j*nu+i];c[0]+=p[0];c[1]+=p[1];c[2]+=p[2];k++;}return c.map(v=>v/k);},all=closed?null:ctr(0,nv);
  for(let j=0;j<nv;j++){const cc=all||ctr(j,j+1);for(let i=0;i<nu;i++){
  const a0=at(i,j),c=at(i,max(0,j-1)),d=at(i,min(nv-1,j+1));let a=at(i-1,j),b=at(i+1,j),ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];const vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2];
  if(ux*ux+uy*uy+uz*uz<1e-10){const jj=j===0?1:j-1;a=at(i-1,jj);b=at(i+1,jj);ux=b[0]-a[0];uy=b[1]-a[1];uz=b[2]-a[2];}
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=hypot(x,y,z)||1;NN.push([x/l,y/l,z/l]);vote+=(x*(a0[0]-cc[0])+y*(a0[1]-cc[1])+z*(a0[2]-cc[2]))/l;
  }}
  const fl=(vote<0?-1:1)*(opt.inv?-1:1);
  for(let k=0;k<D.length;k++){const o=D[k],n=NN[k];B.v(o.p,o.n||[n[0]*fl,n[1]*fl,n[2]*fl],o.b,o.w,o.u,o.v,o.c,o.ao,o.s);}
  const m=closed&&!opt.seam?nu:nu-1;for(let j=0;j<nv-1;j++)for(let i=0;i<m;i++){const a=base+j*nu+i,b=base+j*nu+(i+1)%nu,c=a+nu,d=b+nu;if(fl>0){B.t(a,b,c);B.t(b,d,c);}else{B.t(b,a,c);B.t(d,b,c);}}
  return base;
}
const lin=(n,a=0,b=1)=>{const r=[];for(let i=0;i<n;i++)r.push(a+(b-a)*i/(n-1));return r;};
const ring=n=>{const r=[];for(let i=0;i<n;i++)r.push(i/n*TAU);return r;},ringB=n=>ring(n).map(a=>a-PI);
// frame along a direction with a reference vector for u = 0
function frame(d,ref){const l=hypot(d[0],d[1],d[2])||1,t=[d[0]/l,d[1]/l,d[2]/l];let k=ref[0]*t[0]+ref[1]*t[1]+ref[2]*t[2],x=[ref[0]-t[0]*k,ref[1]-t[1]*k,ref[2]-t[2]*k];const m=hypot(x[0],x[1],x[2])||1;x=[x[0]/m,x[1]/m,x[2]/m];return{t,x,y:[t[1]*x[2]-t[2]*x[1],t[2]*x[0]-t[0]*x[2],t[0]*x[1]-t[1]*x[0]]};}
// tube along points: rad(i-th t 0..1, angle) → radius or [rx, ry]; w(t) → [bones, weights]. Angle 0 = toward ref.
function tube(B,pts,n,vs,rad,wf,s,o={}){
  if(rad.call==null){const r=rad;rad=()=>r;}
  const m=pts.length-1,ref=o.ref||[0,0,1],at=t=>{const f=clamp(t,0,1)*m,i=min(m-1,floor(f)),k=f-i,a=pts[i],b=pts[i+1];return[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];};
  const fr=vs.map(t=>{const a=at(t-.06),b=at(t+.06);return frame([b[0]-a[0],b[1]-a[1],b[2]-a[2]],ref);}),len=pts.reduce((a,p,i)=>i?a+hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1],p[2]-pts[i-1][2]):0,0);let j=-1,last=null;
  return grid(B,o.seam?ringB(n):ring(n),vs,true,(a,t,q)=>{
  if(t!==last){j++;last=t;}const c=at(t),F=fr[min(j,vs.length-1)],r=rad(t,a),rx=r.length?r[0]:r,ry=r.length?r[1]:r,off=r.length>2?r[2]:0,X=cos(a)*rx+off,Y=sin(a)*ry;
  q.p=[c[0]+F.x[0]*X+F.y[0]*Y,c[1]+F.x[1]*X+F.y[1]*Y,c[2]+F.x[2]*X+F.y[2]*Y];const w=wf(t,a);q.b=w[0];q.w=w[1];q.u=a/TAU*(o.circ||TAU*(rx+ry)/2);q.v=-t*len;q.s=s;if(o.ao)q.ao=o.ao(t,a);if(o.c)q.c=typeof o.c==='function'?o.c(t,a):o.c;if(o.post)o.post(q,t,a);
  },{inv:o.inv,seam:o.seam});
}
function ell(B,c,r,bone,s,nu,nv,o={}){ // ellipsoid; o.def(p, dir) may deform
  grid(B,ring(nu),lin(nv,0.02,PI-.02),true,(a,t,q)=>{const d=[sin(t)*sin(a),cos(t),sin(t)*cos(a)];let p=[c[0]+d[0]*r[0],c[1]+d[1]*r[1],c[2]+d[2]*r[2]];if(o.def)p=o.def(p,d)||p;q.p=p;q.b=[bone];q.w=[1];q.u=(s===SL.HAIR&&a>PI?TAU-a:a)*r[0];q.v=-t*r[1];q.s=s;q.ao=o.ao?o.ao(d):.72+.28*sst(-1,.5,d[1]);if(o.c)q.c=typeof o.c==='function'?o.c(d):o.c;});
}
function boxM(B,c,h,bone,s,o={}){ // box with worn edges: 24 vertices, normals bent outwards
  const R=o.rot||(p=>p),col=o.c||WHITE;for(const[ax,sg]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){if(o.skip&&o.skip.includes(ax*2+(sg<0?1:0)))continue;const u=(ax+1)%3,v=(ax+2)%3,q=[];for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,0,0],n=[0,0,0];p[ax]=sg*h[ax];p[u]=a*h[u];p[v]=b*h[v];n[ax]=sg;n[u]=a*.22;n[v]=b*.22;const l=hypot(n[0],n[1],n[2]),k=R(p),m=R([n[0]/l,n[1]/l,n[2]/l]);q.push(B.v([c[0]+k[0],c[1]+k[1],c[2]+k[2]],m,[bone],[1],p[u],p[v],col,ax===1&&sg<0?.55:(p[1]<0?.8:1),s));}if(sg>0){B.t(q[0],q[1],q[2]);B.t(q[0],q[2],q[3]);}else{B.t(q[0],q[2],q[1]);B.t(q[0],q[3],q[2]);}}
}
function rod(B,a,b,r,bone,s,n=6,o={}){const r2=o.r2==null?r:o.r2;tube(B,[a,b],n,o.vs||[0,1],t=>mix(r,r2,t),()=>[[bone],[1]],s,{c:o.c,ref:abs(b[1]-a[1])>.9*hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])?[0,0,1]:[0,1,0]});}
// lathe around a vertical axis: prof = [[r, y], …]
function lathe(B,c,prof,n,bone,s,o={}){let j;const vs=prof.map((_,i)=>i);grid(B,ring(n),vs,true,(a,i,q)=>{const[r,y]=prof[i],k=o.rad?o.rad(a,i):1;q.p=[c[0]+sin(a)*r*k,c[1]+y+(o.dy?o.dy(a,i):0),c[2]+cos(a)*r*k];q.b=[bone];q.w=[1];q.u=o.uv==='polar'?r*a:a*(o.R||.1);q.v=o.uv==='polar'?r:y;q.s=s;q.ao=o.ao?o.ao(i,a):1;if(o.c)q.c=typeof o.c==='function'?o.c(a,i):o.c;},{inv:o.inv});}
// flat ribbon with thickness-less two sides (culling is off): pts, half width vector per point
function ribbon(B,pts,wid,bones,s,o={}){const n=pts.length;grid(B,o.us||[-1,1],lin(n,0,n-1),false,(u,i,q)=>{const p=pts[i],w=typeof wid==='function'?wid(i/(n-1)):wid;q.p=[p[0]+u*w[0],p[1]+u*w[1],p[2]+u*w[2]];const b=typeof bones==='function'?bones(i/(n-1)):[[bones],[1]];q.b=b[0];q.w=b[1];q.u=u*hypot(w[0],w[1],w[2]);q.v=-i*.05;q.s=s;q.ao=o.ao?o.ao(i/(n-1)):.95;if(o.c)q.c=o.c;});}

Object.assign(LIFE,{SL,U:{clamp,mix,sst,h1,vn,sin,cos,abs,min,max,hypot,PI,TAU}});
LIFE.fig={RIGS,BN,NAMES,PAR,MB,SL,grid,tube,ell,boxM,rod,lathe,ribbon,lin,ring,torso,frame};

// =====================================================================================================
// 3. 頭臉：主角那一套臉型的低模（19-npcface-1-data.js、19-npcface-2-core.js；說明見 docs/modules/npc-face.md）
// =====================================================================================================
const NF=XX.npcFace;
// face id → the low model (nf) and the old bone numbers. A copy with other numbers (46-figures: SCULPT, d.bone) means the same face with slightly other bones:
// jaw, chin, nose are read as ratios to the entry it was copied from, fat as a difference
const FACES={},fc=(id,nf,jaw,chin,nose,fat,o)=>{FACES[id]=Object.assign({ref:id,nf,jaw,chin,nose,fat,brow:1,lip:1,eye:1,age:0},o);};
fc('m','my3',1,1,1,0);fc('m2','ma2',1.1,1.05,1.14,.6);fc('o','em1',.97,1,1.12,-.5,{age:1});fc('f','fy1',.70,.80,.78,.25);fc('of','ef1',.84,.88,.95,-.2,{age:.8});fc('k','kb',.74,.70,.62,1);
fc('m3','ma1',.90,1.12,1.10,-.35);fc('m4','my2',.94,.90,.92,.75);fc('f2','fy3',.82,.76,.74,.9);fc('f3','fy2',.68,.94,.90,-.1);
// m5 weathered fighter, m6 young scholar, m7 fine young man, m8 lean and grave, o2 broad ruddy elder, of2 thin old woman, f4 heart-shaped girl, f5 soft long, f6 firm square, f7 high cheeks (grown women), k2 girl
fc('m5','ma3',1,1,1,0);fc('m6','my4',1,1,1,0);fc('m7','my1',1,1,1,0);fc('m8','ma4',1,1,1,0);fc('o2','em2',1,1,1,0,{age:1});fc('of2','ef2',1,1,1,0,{age:.8});fc('f4','fy4',1,1,1,0);fc('f5','fa1',1,1,1,0);fc('f6','fa2',1,1,1,0);fc('f7','fa3',1,1,1,0);fc('k2','kg',1,1,1,0);
const ownOf=F=>{const r=FACES[F.ref];if(!r||r===F)return null;const q=k=>clamp(1+((F[k]||1)/(r[k]||1)-1)*.35,.88,1.14),o={jaw:q('jaw'),chin:q('chin'),nose:q('nose'),cheek:clamp((F.fat||0)-(r.fat||0),-1,1)*.5};return o;};
const headSDF=F=>NF.field(F.nf,ownOf(F)),headGrid=(face,L)=>{const F=FACES[face];return NF.mesh(F.nf,L,ownOf(F));},faceInfo=face=>NF.info(FACES[face].nf);
// the painted parts of the face live in a texture (99-qz-0c, facePix): planar map of the front, metres → 0..1
const FU=x=>.5+x/.168,FV=y=>.5+(y+.022)/.168;
function head(B,R,face,L,o={}){
  const Fc=FACES[face],H=o.bald?NF.mesh(Fc.nf,min(L,2),Object.assign({},ownOf(Fc),{dome:1})):headGrid(face,L),I=faceInfo(face),hs=R.hs,c=[0,R.headC,0],nb=BN.head,base=B.nv,nu=H.nu,nv=H.nv;B.hd={base,H,L};
  for(let k=0;k<H.P.length;k++){const p=H.P[k],nk=sst(-.075,-.125,p[1])*sst(.05,-.02,p[2]);B.v([p[0]*hs,c[1]+p[1]*hs,c[2]+p[2]*hs],H.N[k],[nb,BN.neck],[1-nk*.5,nk*.5],FU(p[0]),FV(min(p[1],.0615)),WHITE,H.AO[k],p[2]>.012?SL.FACE:SL.SKIN);}
  for(let j=0;j<nv-1;j++)for(let i=0;i<nu;i++){const a=base+j*nu+i,b=base+j*nu+(i+1)%nu,d=a+nu,e=b+nu;if(j)B.t(a,d,b);if(j<nv-2)B.t(b,d,e);}
  // ears: rim, bowl and lobe, leaning like the hero's
  if(L<3&&!o.noEar)for(const k of[-1,1]){
  const E=I.ear,q=[k*(E[0]+.0025)*hs,c[1]+(E[1]+.0035*E[3])*hs,(E[2]+.004)*hs],n=[11,7,5][L],es=E[3]*hs;
  grid(B,ring(n),L?[0,1]:[0,.45,.8,1],true,(a,t,g)=>{const rr=[0,.55,.92,1][L?t*3:[0,.45,.8,1].indexOf(t)],lob=1-.24*sst(.2,1,-cos(a)),y=cos(a)*.0225*rr*lob,z=sin(a)*.0125*rr*lob-y*.20,out=(L?.009*(1-t):[.004,.0032,.0085,.003][[0,.45,.8,1].indexOf(t)])*(z<0?1.35:.5);g.p=[q[0]+k*(out+(rr<1?0:-.005))*es,q[1]+y*es,q[2]+z*es];g.b=[nb];g.u=0;g.v=0;g.s=SL.SKIN;g.ao=rr<.6?.72:1;g.c=[1.02,.93,.90];});
  }
  // neck
  tube(B,[[0,R.neck-.05*hs,-.020*hs],[0,R.neck+.02*hs,-.016*hs],[0,R.headC+(I.chinY+.028)*hs,-.004]],[14,9,6,4][L],L<2?[0,.3,.6,1]:[0,1],(t,a)=>{const r=(R.id==='F'?.042:R.id==='K'?.041:.053)*hs*(1+.18*(1-t));return[r*(1+.06*cos(a*2)),r];},t=>[[BN.neck,t<.4?BN.chest:BN.head],[1-abs(t-.45),abs(t-.45)]],SL.SKIN,{ao:(t,a)=>mix(.96,.74,sst(.2,1,t))});
}
const scalp=(R,face)=>{const sd=headGrid(FACES[face]?face:'m',0).sd,hs=R.hs,C=R.headC;return(dx,dy,dz,off)=>{let t=.17;for(let i=0;i<40;i++){const s=sd(dx*t,-.012+dy*t,.006+dz*t);if(s<.0003)break;t-=s;}t+=off;return[dx*t*hs,C+(-.012+dy*t)*hs,(.006+dz*t)*hs];};};
// front of the face at (x, y) of the head, off metres outside of it
const frontZ=(face,x,y,off=0)=>{const sd=headGrid(face,0).sd;let z=.13;for(let i=0;i<40;i++){const s=sd(x,y,z);if(s<.0003)break;z-=s*.85;if(z<0)break;}return z+off;};

// =====================================================================================================
// 4. 髮、鬚、巾帽
// =====================================================================================================
// combed-back hair: a shell over the scalp ending in a natural hairline, strands run to the knot K
const hairLine=(a,o={})=>{const c=cos(a),s=abs(sin(a));let e=c>.2?mix(.50,.73,sst(.35,.98,c)):mix(-.52,.16,sst(-.25,.2,c));if(c>-.1&&c<.55)e=mix(e,.05,.75*sst(-.1,.12,c)*sst(.55,.25,c)*(o.side==null?1:o.side));return e+(o.high||0)*sst(0,1,c)-.022*exp(-sq(s/.2))*(c>0?1:0)+.045*sin(a*5+1)*sst(.2,.6,c)*sst(0,.2,s)*(o.wav==null?.4:o.wav);};
function hair(B,R,face,L,o={}){
  const S=scalp(R,face),K=o.knot||[0,.11,-.055],n=[34,20,10,8][L],m=[9,6,K[1]<.06?5:4,K[1]<.06?4:3][L],hs=R.hs,nb=BN.head,thick=o.thick||.010,vol=o.vol||0;
  const nf=(FACES[face]||FACES.m).nf,fr=o.fr!=null?o.fr:nf[0]==='f'?(nf[1]==='a'?'soft':'part'):nf[0]==='k'?(nf[1]==='b'?'strand':'bang'):nf[1]==='y'?'strand':nf[1]==='f'?'side':null;
  // where locks hang at the temples the hairline comes down to meet their roots
  const low=fr==='part'||fr==='soft'?.26:fr==='bang'?.34:fr==='side'?.12:0,line=a=>hairLine(a,o)-(low?low*exp(-sq((min(a<0?-a:a,TAU-a)-(fr==='bang'?.98:.90))/.26)):0);
  const up=(()=>{const l=hypot(K[0],K[1],K[2]);return[K[0]/l,K[1]/l,K[2]/l];})();
  grid(B,ring(n),lin(m),true,(a,t,q)=>{
  const el=line(a),d0=[sin(a)*cos(el),sin(el),cos(a)*cos(el)],e=pow(t,.85)*.9993;const d=NF.slerp(d0,up,e);
  const groove=L===0?(vn(a*9,t*2)-.5)*.004:0;q.p=S(d[0],d[1],d[2],[.0013,.0030,.0064,.0114][L]+thick*sst(-.04,L?.16:.36,t)+groove*sst(0,.3,t)+vol*sin(PI*clamp(t*1.1,0,1)));q.b=[nb];const am=a>PI?TAU-a:a;q.u=am*.55+.2*sin(am);q.v=t*.2;q.s=SL.HAIR;q.ao=.7+.3*sst(0,.25,t);});
  if(B.hd&&!B.hd.t){const{base,H}=B.hd,C=R.headC;B.hd.t=1;for(let k=0;k<H.P.length;k++){const p=H.P[k],t=NF.tuck(p,line,L);B.C[(base+k)*4+3]*=NF.shade(p,line);if(t<1){const o=(base+k)*3;B.P[o]=p[0]*t*hs;B.P[o+1]=C+(NF.CY+(p[1]-NF.CY)*t)*hs;B.P[o+2]=(NF.CZ+(p[2]-NF.CZ)*t)*hs;}}}
  if(fr)locks(B,R,face,L,fr,L?.003:0);
}
// loose hair over the forehead and beside the face, laid on the scalp: a path of (angle, elevation), half width (rad), how far it stands off
const LOCKS={
  part:[[[[.03,1.00],[.34,.66],[.66,.30],[.90,-.02],[.99,-.34]],.165,.0085,2],[[[1.02,.60],[1.13,.24],[1.20,-.16],[1.20,-.58]],.085,.0065,1]],
  soft:[[[[.03,1.00],[.36,.68],[.70,.36],[.98,.08],[1.10,-.16]],.155,.0085,2],[[[1.02,.58],[1.13,.24],[1.20,-.12],[1.21,-.44]],.080,.0065,1]],
  bang:[[[[.05,1.02],[.10,.78],[.13,.54],[.14,.34]],.130,.0080,2],[[[.16,1.02],[.33,.76],[.42,.50],[.44,.30]],.135,.0085,2],[[[.30,1.00],[.62,.68],[.76,.38],[.78,.14]],.130,.0080,1],[[[.92,.66],[1.09,.26],[1.17,-.10],[1.17,-.38]],.090,.0065]],
  strand:[[[[.05,.98],[.20,.72],[.38,.46],[.52,.22]],.070,.0070,1],[[[.10,.95],[.42,.66],[.72,.34],[.90,.02]],.060,.0065]],
  side:[[[[.98,.62],[1.12,.28],[1.19,-.08],[1.20,-.40]],.075,.0065]]
};
function locks(B,R,face,L,kind,lift=0){
  if(!LOCKS[kind])return;const S=scalp(R,face),hs=R.hs;
  LOCKS[kind].forEach(([P,w,h,k],n)=>{if(L>1&&k!==2)return;for(const g of[-1,1]){const at=t=>{const f=t*(P.length-1),i=min(P.length-2,floor(f)),q=f-i,a=P[max(0,i-1)],b=P[i],c=P[i+1],d=P[min(P.length-1,i+2)];return[0,1].map(j=>b[j]+.5*q*(c[j]-a[j]+q*(2*a[j]-5*b[j]+4*c[j]-d[j]+q*(3*(b[j]-c[j])+d[j]-a[j]))));},j=(g>0?0:.35)*(n%2?-1:1);
  grid(B,L>2?[-1,1]:L?[-1,0,1]:[-1,-.45,.45,1],L?(L>2?[0,.5,1]:L>1?[0,.4,.75,1]:[0,.3,.55,.8,1]):lin(8),false,(u,t,q)=>{const a=at(t),b=at(min(1,t+.05)),c=at(max(0,t-.05));let dx=(b[0]-c[0])*cos(a[1]),dy=b[1]-c[1];const l=hypot(dx,dy)||1,W=w*(1-.10*j)*(.55+.45*sst(0,.3,t))*(1-pow(t,3)*.94);const el=a[1]+u*W*dx/l,az=g*(a[0]*(1+.05*j)-u*W*dy/l/max(.35,cos(a[1])));
  q.p=S(sin(az)*cos(el),sin(el),cos(az)*cos(el),lift+.0012+h*(1-.75*u*u)*(.35+.65*sst(0,.35,t))*(1-.45*t)+(L>2?.012:L>1?.002:0));q.b=[BN.head];q.u=u*w*.10+n*.07;q.v=.5;q.s=SL.HAIR;q.ao=.80+.20*(1-u*u);});}});void hs;
}
function bun(B,R,c,r,L,o={}){const hs=R.hs,C=[c[0]*hs,R.headC+c[1]*hs,c[2]*hs],n=[16,10,7,5][L],m=[9,6,4,3][L];ell(B,C,r.map(v=>v*hs),BN.head,SL.HAIR,n,m,{def:(p,d)=>{const tw=sin(atan2(d[0],d[2])*2+d[1]*7)*.085*(L<2?1:0);return[C[0]+(p[0]-C[0])*(1+tw),p[1],C[2]+(p[2]-C[2])*(1+tw)];},ao:d=>.6+.4*sst(-1,.3,d[1])});if(o.tie!==false&&L<2)lathe(B,[C[0],C[1]-r[1]*hs*.80,C[2]],[[r[0]*.72*hs,-.007],[r[0]*.80*hs,0],[r[0]*.72*hs,.007]],n,BN.head,o.tieS||SL.CC);if(o.pin&&L<2)rod(B,[C[0]-.062*hs,C[1]+.004,C[2]+.012],[C[0]+.062*hs,C[1]-.006,C[2]+.012],.0032,BN.head,o.pin,5);}
function beard(B,R,kind,L,face='m'){
  const hs=R.hs,C=R.headC,b=BN.head,n=[9,6,4,3][L],I=faceInfo(face),lp=I.mouthY+.0062,ch=I.chinY,FZ=(x,y,o)=>frontZ(face,x,y,o);
  const lock=(x,y,z,len,w,th,bend,dx,sd)=>tube(B,[[x*hs,C+y*hs,z*hs],[(x+dx*.35)*hs,C+(y-len*.45)*hs,(z+bend)*hs],[(x+dx)*hs,C+(y-len)*hs,(z+bend*.55)*hs]],L>2?3:L?4:5,L>2?[0,1]:L?[0,.5,1]:[0,.3,.65,1],(t,a)=>{const k=L>2?1-.8*t:(.72+.5*sin(PI*min(1,t*1.5)))*(1-.8*t*t);return[th*hs*k+.0004,w*hs*k+.0004];},()=>[[b],[1]],SL.HAIR,{ao:t=>.72+.28*t,post:(q,t,a)=>{q.u=8+sd*.31+a/TAU*.05;q.v=-.3*t;}});
  const tuft=(x,y,z,len,w,th,bend,m)=>{const N=L>1?1:L?3:m||3;for(let i=0;i<N;i++){const f=N>1?i/(N-1)*2-1:0,h=h1(i*3.7+len*90+x*50),e=1-f*f;lock(x+f*w*.62,y+.004*e,z-.010*f*f,len*(.66+.24*e+.16*(h-.5)),w*(N>2?.46:.62),th*(.8+.2*e),bend*(.6+.5*h),-f*w*.30+(h-.5)*.008,i+1);}};
  const mus=(len,dr)=>{if(L>2){const y=lp+.003,z=FZ(.010,y,.002)*hs;grid(B,[-1,1],[0,1],false,(u,t,q)=>{q.p=[u*(.016+.008*t)*hs,C+(y-(t?dr*.6+.006:-.0015))*hs,z-t*.003*hs];q.b=[b];q.u=8;q.v=0;q.s=SL.HAIR;q.ao=.9;});return;}for(const k of[-1,1]){const x1=.0150,x2=min(.031,.024+len*.15),y0=lp+.0056,y1=lp+.0022,y2=I.mouthY-.004-dr;tube(B,[[k*.0005*hs,C+y0*hs,FZ(.0005,y0,.0002)*hs],[k*x1*hs,C+y1*hs,FZ(x1,y1,.0012)*hs],[k*x2*hs,C+y2*hs,FZ(x2,max(y2,ch+.02),.0012)*hs]],n,[0,.4,.75,1],t=>[.0036*hs*(1-t*t)+.0006,.0036*hs*(1-t*t*.9)+.0004],()=>[[b],[1]],SL.HAIR,{ref:[0,1,0],post:(q,t,a)=>{q.u=8+a/TAU*.03;q.v=-.27*t;const y=(q.p[1]-C)/hs;q.p[2]=max(q.p[2],FZ(q.p[0]/hs,max(y,ch+.02),.0006+.0014*max(0,cos(a)))*hs);}});}};
  const cy=mix(I.mouthY,ch,.50),cz=FZ(0,cy,.0010);
  if(kind==='goat'){lock(0,cy,cz,.058,.0125,.0075,.010,0,1);if(L<3)for(const k of[-1,1])lock(k*.007,cy-.002,cz-.001,.044,.008,.006,.009,-k*.003,2+k);mus(.05,.008);}
  else if(kind==='long'){tuft(0,cy+.003,cz,.150,.030,.012,.016,5);mus(.10,.030);if(L<3)for(const k of[-1,1])lock(k*.024,cy+.010,FZ(.024,cy+.010,-.004),.105,.015,.007,.006,-k*.010,2+k);}
  else if(kind==='full'){tuft(0,cy+.006,cz-.001,.070,.038,.013,.010,6);mus(.05,.006);if(L<3)for(const k of[-1,1])lock(k*.030,cy+.014,FZ(.030,cy+.014,-.004),.058,.017,.007,.004,-k*.010,3+k);}
  else if(kind==='mus')mus(.05,.006);
}
const HATS={
  // 斗笠：竹篾編成，淺錐形，邊緣微垂
  douli(B,R,L,face='m'){const hs=R.hs,S=scalp(R,face),c=[0,R.headC+.058*hs,-.008],n=[30,18,10,6][L],prof=[[.244,-.012],[.238,.000],[.200,.022],[.150,.053],[.098,.088],[.048,.124],[.016,.142],[.001,.146]].map(p=>[p[0]*mix(hs,1,.5),p[1]*hs]);
  lathe(B,c,L>1?[prof[1],prof[4],prof[7]]:L?prof.filter((_,i)=>i%2||i>5):prof,n,BN.head,SL.HAT,{uv:'polar',dy:a=>sin(a*2+1)*.004,ao:()=>1,c:(a,i)=>[1,1,1]});
  if(L<3)lathe(B,[c[0],c[1]-.004,c[2]],[[.234*mix(hs,1,.5),-.001],[.10,.072*hs],[.02,.118*hs]],n,BN.head,SL.HAT,{uv:'polar',inv:1,ao:i=>[.62,.32,.2][i]});
  if(L<2){lathe(B,[c[0],c[1]-.012,c[2]],[[.242*mix(hs,1,.5),-.004],[.249*mix(hs,1,.5),.004],[.242*mix(hs,1,.5),.012]],n,BN.head,SL.HAT,{c:[.72,.62,.5],dy:a=>sin(a*2+1)*.004});
  const way=[[1,.62,.10],[.98,.10,.16],[.90,-.42,.22],[.62,-.78,.34],[.28,-.95,.42],[0,-.96,.44]].map(v=>{const l=hypot(...v);return v.map(q=>q/l);}),K=L?11:21;for(const k of[-1,1])ribbon(B,lin(K).map(t=>{const f=t*5,i=min(4,floor(f)),[x,y,z]=NF.slerp(way[i],way[i+1],f-i);return S(k*x,y,z,(L?.0050:.0036)+.009*sst(.18,0,t));}),[0,.001,.0036],BN.head,SL.CC);}},
  // 幞頭：前低後高的黑紗軟帽，腦後兩腳
  futou(B,R,L,o={}){const hs=R.hs,C=R.headC,n=[26,14,8,6][L],b=BN.head;const rim=(y,k)=>[[.0855*k*hs,y]];
  const layer=(y0,y1,cz,rx,rz,tx,tz,sq,m)=>grid(B,ring(n),lin(m),true,(a,t,q)=>{const r=pow(t,.5),top=t>.72?1-pow((t-.72)/.28,2.2):1,e=pow(pow(abs(sin(a)),sq)+pow(abs(cos(a)),sq),-1/sq),X=mix(rx,tx,t)*e*top,Z=mix(rz,tz,t)*e*top;q.p=[sin(a)*X*hs,C+mix(y0,y1,sin(min(1,t*1.12)*PI/2))*hs+(abs(sin(a*2))*.003*(1-t))*hs,(cz+cos(a)*Z)*hs];q.b=[b];q.u=a*.09;q.v=t*.1;q.s=SL.GAUZE;q.ao=.75+.25*t;});
  layer(.036,.147,-.010,.0845,.104,.078,.092,2.3,[7,5,4,3][L]);layer(.095,.182,-.045,.066,.050,.060,.045,2.8,[6,4,3,3][L]);
  if(L<2)lathe(B,[0,C+.036*hs,-.010*hs],[[.083*hs,-.006],[.0885*hs,0],[.084*hs,.010*hs]],n,b,SL.GAUZE,{rad:(a,i)=>1+.19*cos(a)*cos(a),c:[1.5,1.5,1.5]});
  if(L<3)for(const k of[-1,1]){if(o.stiff)ribbon(B,[[k*.03*hs,C+.055*hs,-.092*hs],[k*.12*hs,C+.05*hs,-.108*hs],[k*.235*hs,C+.052*hs,-.105*hs]],[0,.0125*hs,0],b,SL.GAUZE);else ribbon(B,[[k*.014*hs,C+.05*hs,-.100*hs],[k*.030*hs,C+.005*hs,-.121*hs],[k*.038*hs,C-.06*hs,-.122*hs],[k*.046*hs,C-.125*hs,-.118*hs]],t=>[.011*hs*(1+t*.5),0,.003],b,SL.GAUZE);}},
  // 東坡巾：高筒方巾，外圍一圈短牆
  dongpo(B,R,L){const hs=R.hs,C=R.headC,n=[24,16,8,4][L],b=BN.head,sq=(a,k)=>pow(pow(abs(sin(a)),k)+pow(abs(cos(a)),k),-1/k);
  lathe(B,[0,C,-.012*hs],[[.080*hs,.034*hs],[.082*hs,.06*hs],[.077*hs,.158*hs],[.073*hs,.188*hs],[.060*hs,.193*hs],[.001,.186*hs]],n,b,SL.GAUZE,{rad:a=>sq(a,3.6)*(1+.2*cos(a)*cos(a)),ao:i=>[.7,.8,1,1,.95,.9][i]});
  if(L<3)lathe(B,[0,C,-.012*hs],[[.0865*hs,.032*hs],[.092*hs,.036*hs],[.095*hs,.128*hs],[.089*hs,.128*hs]],n,b,SL.GAUZE,{rad:a=>sq(a,3.6)*(1+.2*cos(a)*cos(a)),dy:a=>(abs(((a+PI)%TAU)-PI)<.25?-.02:0)*hs,c:[1.25,1.25,1.25]});
  },
  // 頭巾：布帕裹髮，腦後打結垂角
  jin(B,R,L,o={}){const S=scalp(R,o.face||'m'),n=[26,14,8,6][L],m=[8,5,4,3][L],b=BN.head,hs=R.hs,C=R.headC,far=[0,.010,.024,.026][L];   // far: the coarse cloth cuts its corners, so it stands a little further off or the hair comes through
  grid(B,ring(n),lin(m),true,(a,t,q)=>{const c=cos(a),el=mix(c>0?mix(.28,.58,c):mix(.28,-.12,-c),PI/2,pow(t,.9)),f=L<2?sin(a*5+t*9)*.0022*(1-t):0,d=[sin(a)*cos(el),sin(el),c*cos(el)];q.p=S(d[0],d[1],d[2],(t<.01?.002:.0125)+far*(c>0?1-.6*c:1)+(o.high||0)*pow(sin(el),6)+f);q.b=[b];q.u=a*.09;q.v=t*.15;q.s=SL.CC;q.ao=.7+.3*sst(0,.2,t);});
  if(L<2){ell(B,[0,C+.006*hs,-.112*hs],[.020,.015,.013],b,SL.CC,8,5);for(const k of[-1,1])ribbon(B,[[k*.006,C+.004*hs,-.116*hs],[k*.026,C-.035*hs,-.128*hs],[k*.036,C-.095*hs,-.122*hs]],t=>[.012+.010*t,.004,0],b,SL.CC);}},
  // 髻上裹巾
  wrapbun(B,R,L){bun(B,R,[0,.128,-.040],[.030,.034,.030],L,{tie:false});const hs=R.hs,C=R.headC,n=[14,9,6,4][L];lathe(B,[0,C+.098*hs,-.036*hs],[[.044*hs,-.004],[.038*hs,.010],[.036*hs,.038*hs],[.026*hs,.060*hs],[.002,.066*hs]],n,BN.head,SL.CC,{rad:a=>1+.05*sin(a*4)});if(L<2)for(const k of[-1,1])ribbon(B,[[k*.012,C+.100*hs,-.074*hs],[k*.026,C+.055*hs,-.108*hs],[k*.032,C-.02*hs,-.120*hs]],t=>[.008+.006*t,0,.003],BN.head,SL.CC);},
  // 笠盔：鐵盔寬簷、紅纓
  helm(B,R,L){const hs=R.hs,C=R.headC,n=[26,16,8,6][L];const p=[[.140,.030],[.143,.036],[.100,.056],[.096,.062],[.090,.100],[.066,.138],[.030,.160],[.010,.166],[.009,.186],[.001,.190]];lathe(B,[0,C,-.008],(L>1?[p[1],p[3],p[5],p[9]]:p).map(q=>[q[0]*hs,q[1]*hs]),n,BN.head,SL.METAL,{ao:()=>1,rad:a=>1+.07*cos(a)*cos(a)});if(L<3)lathe(B,[0,C,-.008],[[.138*hs,.031*hs],[.082*hs,.044*hs]],n,BN.head,SL.METAL,{inv:1,ao:()=>.35,rad:a=>1+.07*cos(a)*cos(a)});
  if(L<2){lathe(B,[0,C+.176*hs,-.008],[[.004,.02],[.020,.012],[.034,-.012],[.030,-.034],[.012,-.03]],10,BN.head,SL.CC,{rad:a=>1+.14*sin(a*5)});grid(B,lin(L?7:13,.9,TAU-.9),lin(4),false,(a,t,q)=>{const r=mix(.088,.104,t)*hs;q.p=[sin(a)*r,C+mix(.045,-.118,t)*hs,cos(a)*r*1.12-.012];q.b=[BN.head];q.u=a*.1;q.v=t*.16;q.s=SL.SHOE;q.ao=.8;q.c=[1.2,.9,.7];});}},
  // 蓋頭：婦人包頭布，披到肩
  scarf(B,R,L,face='f'){const S=scalp(R,face),n=[26,14,8,6][L],hs=R.hs,C=R.headC;grid(B,lin(n,.62,TAU-.62),lin([11,7,4,5][L]),false,(a,t,q)=>{a=PI+(a-PI)*(PI-.64*sst(.05,.20,t))/(PI-.62);const c=cos(a),f=L<2?sin(a*6+1)*.004*t:0;if(t<.6){const k=t/.6,el=mix(1.569,-.35,k),d=[sin(a)*cos(el),sin(el),c*cos(el)],cc=c>0?min(c,.55):c;d[2]=cc*cos(el);const l=hypot(...d);q.p=S(d[0]/l,d[1]/l,d[2]/l,.016+[0,.010,.032,.044][L]+f);}else{const k=(t-.6)/.4,r=mix(.088,.125,k)*hs;q.p=[sin(a)*r,C+mix(-.045,-.175,k)*hs,(c>0?c*.5:c)*r-.010];}q.b=[BN.head,BN.chest];const w=sst(.65,1,t)*.6;q.w=[1-w,w];q.u=a*.09;q.v=t*.3;q.s=SL.CC;q.ao=.8;});}
};

// =====================================================================================================
// 5. 衣袍：整片布一次織成（領口→下襬），褶子由腰帶往下漸深；腿動時布片跟著走（kFL… 八塊骨）
// =====================================================================================================
// weights of cloth hanging from the hips: angle → two of the four sectors, height → above / below the knee
function hang(R,a,y,o){
  const K=['FL','BL','BR','FR'],f=((a/TAU*4-.5)%4+4)%4,i=floor(f),k=sst(.12,.88,f-i),A=K[i],C=K[(i+1)%4],s=R.top/1.7,p=sst(R.hipY-.10*s,R.hipY+.05*s,y),l=1-sst(R.kneeY-.06*s,R.kneeY+.10*s,y);
  if(l<.001){o.b=[BN.pelvis,BN['k'+A],BN['k'+C],BN.spine];const t=sst(R.pelvis+.02,R.spine+.06*s,y);o.w=[p*(1-t),(1-p)*(1-k),(1-p)*k,p*t];}
  else{o.b=[BN['k'+A],BN['k'+C],BN['l'+A],BN['l'+C]];o.w=[(1-l)*(1-k),(1-l)*k,l*(1-k),l*k];}
}
// weights on the trunk; near the shoulder the sleeve side follows the arm a little
function trunk(R,x,y,o){
  const s=R.top/1.7,J=R.J,a=sst(R.pelvis-.02*s,R.spine+.02*s,y),b=sst(R.spine+.01*s,R.chest+.05*s,y),n=sst(R.neck-.012*s,R.neck+.035*s,y),ar=sst(R.shX*.72,R.shX*1.08,abs(x))*sst(R.shY-.16*s,R.shY-.02*s,y)*.55;
  if(y>R.chest-.02){o.b=[BN.spine,BN.chest,BN.neck,x>0?BN.uaL:BN.uaR];const c=1-ar;o.w=[(1-b)*c,b*(1-n)*c,n*c,ar];}else{o.b=[BN.pelvis,BN.spine,BN.chest,0];o.w=[1-a,a*(1-b),a*b,0];}
}
// folds: several lobes that drift and merge on the way down; returns [radius offset / amplitude, groove 0..1]
function foldF(a,s,seed,n){const f=n*a+seed+.8*sin(2*a+seed*1.7)+.9*sin(s*2.1+a*1.5+seed),g=(n*1.63)*a-seed*2+.7*sin(3*a+s*3),k=.68*cos(f)+.32*cos(g)*sst(.05,.5,s);const r=k>0?pow(k,.8):-pow(-k,1.25);return[r,clamp(-k,0,1)];}
// o: hem y, slot, ease, flare (radius gained per metre below the belt), n folds, amp, belt y (null = loose), slit, seed, top y, bloom (cloth puffed over the belt), silk, open (front edges apart), front (cut-out of the chest shown in LINEN)
function gown(B,R,L,o){
  const s=R.top/1.7,n=[64,30,14,7][L],hem=o.hem,top=o.top||R.T[R.T.length-1][0]-.004*s,belt=o.belt||R.spine,sd=o.seed||1,len=belt-hem,vs=[],up=[16,9,5,3][L],dn=max(L?2:4,Math.round([15,8,4,2][L]*clamp(len/(.85*s),.28,1)));
  for(let i=0;i<up;i++)vs.push(top-(top-belt-(o.bloom?.004:0))*pow(i/up,.92));if(o.low!=null)vs.push(belt+.0004,belt-.0004);else vs.push(belt);for(let i=1;i<=dn;i++)vs.push(belt-len*pow(i/dn,.85));
  const wt=torso(R,belt),hp=torso(R,R.hipY),us=o.open?lin(n):ringB(n),hipD=belt-R.hipY;
  const amp=(o.amp==null?.022:o.amp)*s,nf=o.n||8;
  const V=o.vneck;const surf=(a,y,q)=>{
  let rx,rz,cz,ao=1,x;const ease=(o.ease==null?.008:o.ease)*s,sa=sin(a),ca=cos(a);
  if(y>=belt){
  const t=torso(R,y);rx=t[0]+ease;rz=t[1]+ease;cz=t[2];const d=(y-belt)/s;
  const nk=V||o.open?1-.85*sst(.05,.16,d)*sst(.45,.8,ca):1;const pull=exp(-d*9),g=foldF(a,d,sd,o.gather||15);if(L<3){const am=(.0045*pull+.0022*sst(.42,.1,d))*s*nk;rx+=g[0]*am;rz+=g[0]*am;ao-=g[1]*.5*(.35+.65*pull);}
  if(L<2){const dg=sin(a*2.2+(y/s)*17+sd)*sin(a*1.3-(y/s)*9+sd*2),m=.0042*sst(.02,.12,d)*sst(.40,.25,d)*s*nk;rx+=dg*m;rz+=dg*m;ao-=max(0,-dg)*.22*nk;}
  if(o.bloom){const k=o.bloom*s*exp(-sq((d-.035)/.035));rx+=k;rz+=k;ao-=.25*exp(-sq(d/.012));}
  if(o.belly){const k=o.belly*exp(-sq((d-.02)/.12))*max(0,ca+.25);rz+=k;rx+=k*.5;}
  ao*=mix(1,.72,sst(.55,.95,abs(sa))*sst(R.shY-.05*s,R.shY-.14*s,y)); // under the arm
  ao*=mix(1,.7,sst(R.neck-.03*s,R.neck+.02*s,y));
  }else{
  const d=(belt-y)/s,D=d/(len/s),h=clamp((belt-y)/hipD,0,1),k=h*h*(3-2*h);rx=mix(wt[0],hp[0]+.012*s,k)+ease;rz=mix(wt[1],hp[1]+.014*s,k)+ease;cz=mix(wt[2],hp[2],k);if(o.belly){const e=o.belly*exp(-sq(d/.14))*max(0,ca+.25);rz+=e;rx+=e*.5;}
  const fl=(o.flare==null?.13:o.flare)*max(0,belt-y-hipD*.35);rx+=fl;rz+=fl*(o.fz||1.05);
  if(L<3){const g=foldF(a,d,sd,nf),am=amp*pow(clamp(d/.62,0,1),.8)+.003*s*exp(-d*10);rx+=g[0]*am;rz+=g[0]*am;ao-=g[1]*.62*clamp(am/(.014*s),0,1);if(o.pleat){const p=abs(((a*o.pleat/TAU)%1+1)%1-.5)*2,m=.006*s*sst(0,.12,d);rx+=(p-.5)*m;rz+=(p-.5)*m;ao-=(1-p)*.28;}}
  if(o.slit){const sl=exp(-sq((abs(sa)-1)/.012))*sst(.10,.3,d);rx-=.012*s*sl;ao-=.5*sl;}
  if(o.back){rz+=ca<0?o.back*s*pow(D,1.4)*-ca:0;}
  }
  x=sa*rx*(1+.035*cos(2*a)*-1);q.p=[x,y+(y<belt&&o.wave?o.wave*s*sin(a*3+sd)*pow((belt-y)/len,3):0),cz+ca*rz];q.ao=clamp(ao,.22,1);return q;
  };
  gown.surf=surf;
  let opn=o.open?(u,y)=>{const e=o.open(y);return mix(e,TAU-e,u);}:a=>a;
  // coarse levels: what lies inside the lapels (skin, shirt) changes from one vertex to the next, so a whole cell of it stuck out beside the collar in steps. Each row moves the two columns at the change to either side of the line; the lapel covers it
  if(V&&!o.open&&(L===1||L===2)&&V.vy>belt){let r=1;for(let j=1;j<up;j++)if(abs(vs[j]-V.vy)<abs(vs[r]-V.vy))r=j;vs[r]=V.vy-.001*s;const step=TAU/n,Q={},C=new Map(),cut=(a,y)=>{surf(a,y,Q);return V(Q.p[0],Q.p[2],y)!=null;};
  const row=y=>{let c=C.get(y);if(!c)C.set(y,c=[1,-1].map(k=>{if(!cut(k*.02,y))return cut(-k*.02,y)?.02:0;let a=.02,h=PI*.6;if(cut(k*h,y))return 0;for(let i=0;i<11;i++){const m=(a+h)/2;if(cut(k*m,y))a=m;else h=m;}return a;}));return c;};
  opn=(a,y)=>{if(y<=V.vy||y>top-1e-6)return a;const c=row(y)[a>0?0:1];if(!c)return a;const i=Math.round(abs(a)/step),m=c<.03?0:max(1,floor(c/step));return i===m&&m?sign(a)*(c-.012):i===m+1?sign(a)*(c+.012):a;};}
  grid(B,us,vs,!o.open,(a,y,q)=>{
  a=opn(a,y);surf(a,y,q);if(y>=belt)trunk(R,q.p[0],y,q);else hang(R,a,y,q);if(abs(y-belt)<1e-3){q.b=[BN.pelvis,BN.spine];const t=sst(R.pelvis,R.spine+.04*s,y);q.w=[1-t,t];}
  q.u=(o.open?a-PI:a)*.165*s;q.v=y;q.s=y<belt-1e-6&&o.low!=null?o.low:o.s==null?SL.CA:o.s;const d=L<3?sst(hem+.26*s,hem,y)*(o.dust==null?.5:o.dust):0;q.c=[1-.10*d,1-.16*d,1-.26*d];
  if(o.vneck&&y>belt){const e=o.vneck(q.p[0],q.p[2],y);if(e!=null)q.s=e;if(y>top-1e-6){const c=torso(R,y)[2];const f=sst(.35,.8,cos(a)),k=mix(.97,.8,f);q.p[1]+=.016*s*(1-f);q.p[0]*=k;q.p[2]=c+(q.p[2]-c)*k;q.ao=.8;}} // the last row goes into the neck
  },{seam:1});
  if(L<2&&o.edge!==false)grid(B,us,[0,1],!o.open,(a,t,q)=>{a=opn(a,hem);surf(a,hem,q);const k=t*.02*s,r=hypot(q.p[0],q.p[2])||1;q.p=[q.p[0]*(1-.05*t),hem-.003+k,q.p[2]*(1-.05*t)];hang(R,a,hem,q);q.s=o.low!=null?o.low:o.s==null?SL.CA:o.s;q.ao=.3;q.v=hem-k;},{inv:1});
  return surf;
}
const sq=x=>x*x;
// a band laid on the gown along a path of (angle, y): collar, lapel, belt
function band(B,R,surf,path,wid,s,L,o={}){
  const n=path.length,m=(o.th||.006)+(L?.004:0),us=L<2?(o.in<0?[-1,-.52,0,.88,1]:o.in>0?[-1,-.88,0,.52,1]:[-1,-.88,0,.88,1]):[-1,1],SA=path.map(([a,y],i)=>{ // the step across the band in (angle, height), as long on the cloth as the band is half wide
  const f=(A,Y)=>surf(A,Y,{}).p,h=.004,p1=f(a+.05,y),p0=f(a-.05,y),p2=f(a,y+h),p3=f(a,y-h),X=[0,1,2].map(k=>(p1[k]-p0[k])/.1),Z=[0,1,2].map(k=>(p2[k]-p3[k])/h/2),q1=path[max(0,i-1)],q2=path[min(n-1,i+1)],da=q2[0]-q1[0],dy=q2[1]-q1[1],t=[0,1,2].map(k=>X[k]*da+Z[k]*dy),a1=X[0]*t[0]+X[1]*t[1]+X[2]*t[2],b1=Z[0]*t[0]+Z[1]*t[1]+Z[2]*t[2],l=hypot(...[0,1,2].map(k=>-b1*X[k]+a1*Z[k]))||1;return[-b1/l,a1/l];});
  grid(B,us,lin(n,0,n-1),false,(u,i,q)=>{
  const[a,y]=path[i],w=(typeof wid==='function'?wid(i/(n-1)):wid)*u,A=a+SA[i][0]*w,Y=y+SA[i][1]*w;const e=.012*R.top/1.7,p1=surf(A+.06,Y,{}).p,p0=surf(A-.06,Y,{}).p,p2=surf(A,Y+e,{}).p,p3=surf(A,Y-e,{}).p;surf(A,Y,q);
  const up=sst(R.chest,R.chest+.09,Y);      // over the collarbones the coat moves with the neck: the band rides a little higher there
  const X=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],Z=[p2[0]-p3[0],p2[1]-p3[1],p2[2]-p3[2]];let N=[X[1]*Z[2]-X[2]*Z[1],X[2]*Z[0]-X[0]*Z[2],X[0]*Z[1]-X[1]*Z[0]];const nl=hypot(...N)||1,k=((L<2&&abs(u)>.9?(o.lift||.005)+.0022*up:m)+.0042*up)/nl*(N[0]*q.p[0]+N[2]*(q.p[2]+.012)<0?-1:1);q.p=[q.p[0]+N[0]*k,q.p[1]+N[1]*k,q.p[2]+N[2]*k];
  if(Y>=(o.belt||R.spine))trunk(R,q.p[0],q.p[1],q);else hang(R,A,Y,q);q.ao=min(1,q.ao+.25)*(abs(u)>.9?.75:1);q.u=u*.02;q.v=i*.04;q.s=o.in&&L<2&&y>o.inY&&(o.in<0?u<-.9:u>.5)?SL.LINEN:s;q.c=o.c||WHITE;
  });
}
// 交領右衽：the wearer's left lapel lies on top and runs to his right hip
const LAP=(R,o={})=>{const s=R.top/1.7,T=R.T[R.T.length-1][0],x0=R.T[R.T.length-1][1]+.010*s,y0=T-.012*s,vy=o.vy||R.chest+.08*s,k=x0/(y0-vy);return{s,T,x0,y0,vy,k,x:y=>x0-(y0-y)*k*(y>vy?1:.92)};}; // the line of the lapel seen from the front
function collar(B,R,surf,L,o={}){
  const P=LAP(R,o),s=P.s,w=(o.w||.021)*1.0*s,belt=o.belt||R.spine,n=[18,10,6,3][L],end=o.end||belt+.012*s,q={},at=(x,y)=>{let a=0,h=PI*.5;for(let i=0;i<9;i++){const m=(a+h)/2;surf(m,y,q);if(abs(q.p[0])<abs(x))a=m;else h=m;}return a*sign(x);};
  const mk=(sg,yE)=>{const p=[];for(let i=0;i<n;i++){const t=i/(n-1);if(t<.36){const k=t/.36;p.push([sg*mix(PI,PI*.40,k),P.T+mix(.010,-.006,k*k)*s]);}else{const k=(t-.36)/.64,y=mix(P.y0-.004*s,yE,k*(.75+.25*k));p.push([at(max(-.145*s,P.x(y))*sg,y),y]);}}return p;};
  band(B,R,surf,mk(-1,P.vy-.006*s),w,o.s==null?SL.CC:o.s,L,{th:.0062*s*[1,1,1.3,2.2][L],belt,in:o.under===false?0:1,inY:P.vy-1});
  band(B,R,surf,mk(1,end),w,o.s==null?SL.CC:o.s,L,{th:.0098*s*[1,1,1.3,2.2][L],belt,in:o.under===false?0:-1,inY:P.vy});
}
const vcut=(R,o={})=>{const P=LAP(R,o);return Object.assign((x,z,y)=>{if(z>-.02*P.s&&y>P.vy+(x>0?.045*P.s:0)&&abs(x)<max(P.x(y)+(x>0?.006:.017)*P.s,y>P.T-.032*P.s?P.x0+.006*P.s:0))return o.skin?SL.SKIN:SL.LINEN;return null;},{vy:P.vy});};
function belt(B,R,surf,L,o={}){
  const s=R.top/1.7,y=o.y||R.spine,h=(o.h||.022)*s,th=(o.th||.010)*s*[1,1,1.2,1.9][L],n=[36,20,10,6][L],S=o.s==null?SL.CC:o.s;
  grid(B,ring(n),L<2?[-1,-.7,0,.7,1]:[-1,1],true,(a,t,q)=>{surf(a,y,q);const r=hypot(q.p[0],q.p[2])||1,k=th*(L<2&&abs(t)>.9?-.2:1)+(L<2&&o.soft!==false?sin(a*7+t*4)*.0018*s:0);q.p=[q.p[0]*(1+k/r),y+t*h+(o.dip||0)*max(0,cos(a)),q.p[2]*(1+k/r)];q.b=[BN.pelvis,BN.spine];q.w=[.5,.5];q.u=a*.15;q.v=t*h;q.s=S;q.ao=abs(t)>.9?.6:1;});
  if(L<2&&o.knot!==false){const a=o.ka==null?.22:o.ka,q={};surf(a,y,q);const c=[q.p[0]*1.04,y,q.p[2]+.014*s];ell(B,c,[.018*s,.016*s,.012*s],BN.pelvis,S,8,5);const len=(o.tail||.20)*s;for(const k of[-1,1])ribbon(B,[c,[c[0]+k*.012*s,y-len*.35,c[2]+.012*s],[c[0]+k*.022*s,y-len*.75,c[2]+.012*s],[c[0]+k*.018*s,y-len,c[2]+.008*s]],t=>[.011*s*(1+t*.3),.003,k*.002],t=>[[BN.pelvis,BN.kFL,BN.kFR],[1-t*.8,t*.4,t*.4]],S);}
}
const armPts=(R,k)=>{const S=k>0?'L':'R';return[R.J[BN['ua'+S]],R.J[BN['fa'+S]],R.J[BN['hn'+S]]];};
const armW=(k,el=.13)=>{const S=k>0?'L':'R',u=BN['ua'+S],f=BN['fa'+S],h=BN['hn'+S];return t=>{if(t<.12)return[[BN.chest,u],[.42*(1-t/.12),.58+.42*t/.12]];const e=sst(.5-el,.5+el,t),w=sst(.93,1.04,t);return[[u,f,h],[1-e,e*(1-w),e*w]];};};
// sleeve: r = [shoulder, elbow, wrist] radii; to = where it ends along the arm (1 = wrist); wide = drop of the hanging lobe (m)
function sleeve(B,R,k,L,o){
  const s=R.top/1.7,p=armPts(R,k),W=armW(k),to=o.to||1,n=[20,11,6,4][L],m=[15,8,4,3][L],st=k>0?1.3:2.9,sl=k>0?BN.slL:BN.slR,wide=(o.wide||0)*s,S=o.s==null?SL.CA:o.s,pp=[[p[0][0]-k*.038*s,p[0][1]+.012*s,p[0][2]],p[0],p[1],p[2]].slice(1),first=[p[0][0]-k*.046*s,p[0][1]+.002*s,p[0][2]];
  const base=[first,p[1],p[2]],r=o.r.map(v=>v*s),vs=lin(m).map(t=>t*to),rad=(t,a)=>{
  let q=t<.5?mix(r[0],r[1],sst(0,.5,t)):mix(r[1],r[2],(t-.5)*2);const w=wide?sst(.42,1,t):0;let f=0;if(L<3){const c=exp(-sq((t-.5)/.10)),z=exp(-sq((t-to)/.13));f=(sin(t*74+a*2+st)*(.35*c+.5*z*(wide?.25:1))+sin(a*3+t*21+st)*.55)*.0038*s;if(wide)f+=foldF(a,t,st,5)[0]*.010*s*w;}
  const u=1-min(1,t/.17),cap=mix(.34,1,sqrt(1-u*u));q=(q+f)*cap;const lb=w*(wide?min(1,wide/s/.06):0)*sst(.25,-.75,cos(a));const sq2=v=>mix(1,pow(max(abs(v),.06),-.28),.9*w*(wide?1:0));return[(q+w*wide*.5)*sq2(cos(a)),(q*(1-.12*w)+w*wide*.06)*(1-.5*lb)*sq2(sin(a)),-w*wide*.5*1];};
  const aoF=(t,a)=>{let ao=1-.32*sst(.25,-.6,sin(a)*k);if(L<3)ao-=max(0,-sin(t*74+a*2+st))*.30*exp(-sq((t-.5)/.10));return clamp(ao,.3,1);};
  const wf=(t,a)=>{const q=W(t);if(!wide||t<.55)return q;const e=sst(.55,.95,t)*clamp(.5-cos(a)*.75,0,1);return[[q[0][0],q[0][1],q[0][2],sl],[q[1][0]*(1-e),q[1][1]*(1-e),(q[1][2]||0)*(1-e),e]];};
  tube(B,base,n,vs,rad,wf,S,{circ:TAU*r[1],ao:aoF,c:o.c,seam:1});
  // lining and cuff follow the last facets of the sleeve (same ring, same straight chords, same weights), so nothing shows through when the arm bends
  const chord=(t,f,mixer)=>{let i=vs.length-2;while(i>0&&vs[i]>t)i--;return mixer(f(vs[i]),f(vs[i+1]),clamp((t-vs[i])/(vs[i+1]-vs[i]),0,1));},rC=(t,a)=>chord(t,v=>rad(v,a),(p,q,h)=>q.map((v,i)=>mix(p[i],v,h))),wC=(t,a)=>chord(t,v=>wf(v,a),(p,q,h)=>p[0].length===q[0].length&&q[0].every((b,i)=>b===p[0][i])?[q[0],q[1].map((w,i)=>mix(p[1][i],w,h))]:h<.5?p:q);
  if(L===2)tube(B,base,n,[to,to-.06],(t,a)=>{const q=rC(t,a),e=q[1]*.05;return[q[0]-e,q[1]-e,q[2]];},wC,wide?SL.LINEN:S,{inv:1,seam:1,circ:TAU*r[1],ao:t=>t>to-.03?.5:.15});
  if(L<2){ // the cuff: a turned hem that goes round the edge into the sleeve, so that the mouth has a thickness
  const cw=min(o.wide>.05?.085:.05,to/(m-1)-.0006),V=[to-cw,to-cw+.003,to-.002,to+.0012,to-.0005,to-.022],E=[.0004,.0042,.0036,.0012,-.0026,-.0095];tube(B,base,n,o.cuff?V:V.slice(2),(t,a)=>{const q=rC(min(t,to),a),e=E[V.indexOf(t)]*s;return[q[0]+e,q[1]+e,q[2]];},wC,o.cuff?SL.CC:S,{seam:1,circ:TAU*r[1],ao:t=>t===V[5]?.45:t===V[4]?.7:1});}
}
// bare or covered arm core + hand. pose: 'open' relaxed, 'grip' closed fist
function arm(B,R,k,L,o={}){
  const s=R.top/1.7,p=armPts(R,k),W=armW(k),n=[11,7,4,3][L],from=o.from||.55,g=R.id==='M'?1:R.id==='F'?.84:.80;
  tube(B,p,n,[from,mix(from,1,.3),mix(from,1,.65),1.0].filter((_,i)=>L<1||(L<3?i!==1:i%3===0)),(t,a)=>{const m=t<.5?mix(.050,.040,t*2):mix(.043,.0265,pow((t-.5)*2,.8));return[m*s*g*(t>.85?1.02:1),m*s*g*(t>.85?.80:1)];},W,SL.SKIN,{ao:t=>.9});
  hand(B,R,k,L,o.hand&&o.hand.indexOf(k>0?'L':'R')>=0?'grip':'open');
}
function hand(B,R,k,L,pose){
  const S=k>0?'L':'R',b=BN['hn'+S],w=R.J[b],h=(R.id==='M'?1:R.id==='F'?.9:.70)*R.top/1.7*(R.id==='K'?1.05:1),a=R.armA*.5,dx=sin(a)*k,dy=-cos(a),at=(d,x,z)=>[w[0]+(dx*d-k*x*cos(a))*h,w[1]+(dy*d-x*sin(a))*h,w[2]+z*h]; // d down the hand, x toward the palm, z toward the thumb
  if(L>1){ell(B,at(.07,.006,.008),[.020*h,.075*h,.038*h],b,SL.SKIN,L>2?4:6,3);return;}
  const n=L?6:10,sec=[[-.016,.0255,.0200],[.014,.0305,.0190],[.045,.0390,.0175],[.076,.0405,.0145],[.094,.0370,.0105]];
  tube(B,sec.map(q=>at(q[0],0,.001)),n,L?[0,.5,1]:[0,.25,.5,.75,1],t=>{const f=t*4,i=min(3,floor(f)),e=f-i;return[mix(sec[i][1],sec[i+1][1],e)*h,mix(sec[i][2],sec[i+1][2],e)*h];},()=>[[b],[1]],SL.SKIN,{});
  ell(B,w,[.0240*h,.0250*h,.0190*h],b,SL.SKIN,L?6:9,L?4:6,{ao:()=>.95}); // the wrist: closes the joint when the hand bends
  const grip=pose==='grip',FT=grip?[0,.18,.32,.46,.60,.74,.90,1.02]:[0,.3,.42,.55,.70,.83,.95,1.02],FR=grip?[1.02,1.04,1.02,.98,1.0,.92,.78,.25]:[1.0,.96,1.03,.93,.94,.85,.66,.2],fing=(pts,r,th)=>tube(B,pts,L?4:7,L?[0,.5,1]:FT,t=>(L?r*(1-.35*t):r*FR[FT.indexOf(t)])*h,()=>[[b],[1]],SL.SKIN,{ref:th?[k,0,0]:[0,0,1],ao:t=>.78+.22*t,c:t=>t>.8?[1.04,.96,.95]:WHITE});
  const F=[[.0285,.066,.0092],[.0095,.074,.0095],[-.0095,.069,.0090],[-.0275,.054,.0080]];
  F.forEach(([z,l,r],i)=>{const c=grip?[[.076,.000],[.104,.014],[.097,.039],[.072,.041],[.060,.028]]:[[.074,0],[.084+l*.45,.004+i*.002],[.084+l*.78,.013+i*.004],[.084+l,.026+i*.005]];fing(c.map(q=>at(q[0],q[1],z*(1-q[0]*.8)*(grip?.92:1))),r);});
  fing(grip?[at(.022,.008,.034),at(.050,.030,.046),at(.074,.046,.030),at(.078,.048,.010)]:[at(.010,.003,.026),at(.044,.015,.052),at(.072,.022,.058),at(.094,.025,.055)],.0110,1);
}
// legs. kind: 'pants' (loose), 'wrap' (bound shins), 'bare' (rolled up), 'low' (only what shows under a robe)
function legs(B,R,L,o={}){
  const s=R.top/1.7,kind=o.kind||'pants',S=o.s==null?SL.CB:o.s;
  for(const k of[1,-1]){
  const Z=k>0?'L':'R',H=R.J[BN['th'+Z]],K=R.J[BN['sh'+Z]],A=R.J[BN['ft'+Z]],bt=BN['th'+Z],bs=BN['sh'+Z],bf=BN['ft'+Z],st=k>0?.7:2.1,wf=t=>{const e=sst(.40,.60,t),f=sst(.95,1.02,t)*.6,pl=sst(.12,-.02,t);return[[bt,bs,bf,BN.pelvis],[(1-e)*(1-pl),e*(1-f),e*f,pl*(1-e)]];};
  const n=[18,10,6,4][L],pts=[[H[0]*.92,H[1]+.03*s,H[2]-.004],K,[A[0],A[1]+(kind==='pants'?.012:.0)*s,A[2]]];
  if(kind==='low'){if(L<3)tube(B,pts,[12,7,4][L],[.58,.78,1],t=>mix(.060,.044,(t-.5)*2)*(L?.72:1)*s,wf,S,{ao:t=>mix(.35,.8,(t-.58)/.42)});}
  else{
  const end=kind==='bare'?.60:kind==='wrap'?.56:1,m=[13,8,4,3][L];
  const rad=(t,a)=>{let r=t<.5?mix(.098,.070,pow(t*2,.8)):mix(.070,.058,(t-.5)*2);if(kind!=='pants')r=t<.5?mix(.098,.074,t*2):.074-.02*sst(end-.08,end,t)*(kind==='wrap'?1.2:-.3);let f=0;if(L<3){const kn=exp(-sq((t-.5)/.1)),en=exp(-sq((t-end)/.10));f=(sin(t*66+a*2+st)*(.35*kn+.7*en)+sin(a*3+t*11+st)*.7+sin(a*5-t*17)*.3)*.0050;}return[(r*(1+.10*exp(-sq((t-.12)/.2))*-cos(a))+f)*s,(r*.96+f)*s];};
  tube(B,pts,n,lin(m).map(t=>t*end),rad,wf,S,{circ:.42*s,seam:1,ao:(t,a)=>clamp((mix(.42,1,sst(o.under||.1,(o.under||.1)+.16,t))*(1-.22*max(0,-sin(a)*k)))-(L<2?max(0,-sin(t*66+a*2+st))*.28*exp(-sq((t-end)/.1)):0),.25,1),c:t=>{const d=sst(.7,1,t)*.5;return[1-.10*d,1-.16*d,1-.26*d];}});
  if(kind!=='pants'){const cr=(t,a)=>{const u=(t-.5)*2,c=mix(.052,.034,pow(u,.7))+.014*exp(-sq((u-.28)/.24))*max(0,-cos(a)+.3);return[c*s,c*s*.94];};if(kind==='wrap')tube(B,pts,n,L?[.54,.7,.86,.985]:lin(15,.54,.985),(t,a)=>{const c=cr(t,a),w=L?.004:.004+.0035*(((t*26+a/TAU)%1+1)%1);return[c[0]+w*s,c[1]+w*s];},wf,SL.CC,{ao:(t,a)=>L?.9:.62+.38*(((t*26+a/TAU)%1+1)%1),circ:.3});else tube(B,pts,[12,7,5,4][L],L?[.57,.75,1]:[.57,.66,.75,.85,.95,1.02],cr,wf,SL.SKIN,{ao:t=>mix(.5,1,sst(.57,.68,t))});}
  }
  foot(B,R,k,L,o.shoe||'cloth');
  }
}
function foot(B,R,k,L,kind){
  const s=R.top/1.7*(R.id==='K'?1.1:1),Z=k>0?'L':'R',b=BN['ft'+Z],A=R.J[b],n=[14,8,5,4][L],tw=k*.10,S=kind==='boot'||kind==='cloth'?SL.SHOE:SL.SKIN;
  // sections from heel to toe: z, half width, height of the instep, sole lift
  const sec=[[-.062,.014,.050,.004],[-.052,.030,.072,.0],[-.020,.034,.098,.0],[.020,.036,.092,.001],[.070,.041,.062,.002],[.120,.044,.046,.003],[.158,.036,.037,.006],[.180,.020,.030,.012],[.187,.006,.026,.017]],us=lin(sec.length,0,sec.length-1).filter((_,i)=>L<1||(L<2?i%2===0||i===7:[0,2,5,8].includes(i)));
  grid(B,ring(n),us,true,(a,i,q)=>{const[z,w,h,l]=sec[i],c=cos(a),y=c>0?l*s+h*s*pow(c,.55)*(.55+.45*c):l*s,x=sin(a)*w*s*(c>0?1-.28*c:1.04);q.p=[A[0]+x*cos(tw)+z*s*sin(tw),y,A[2]+z*s*cos(tw)-x*sin(tw)];q.b=[b];q.u=z;q.v=a*.03;q.s=S;q.ao=c<-.2?.45:.72+.28*c;},{});
  if(L<3)grid(B,ring(n),L?[0,1]:[0,.5,1],true,(a,t,q)=>{const f=(cos(a)*.5+.5),z=mix(-.064,.190,f),w=[.012,.032,.036,.039,.043,.046,.038,.012][min(7,floor(f*7.99))],x=sign(sin(a))*w*(abs(sin(a))>.05?1:0)*1.06;const lift=f>.86?(f-.86)*.09:0;q.p=[A[0]+(x*cos(tw)+z*sin(tw))*s,mix(.001,.013,t)*s+lift*s,A[2]+(z*cos(tw)-x*sin(tw))*s];q.b=[b];q.s=kind==='sandal'?SL.STRAW:SL.LINEN;q.u=z;q.v=t*.012;q.ao=.6;q.c=kind==='sandal'?[.85,.8,.7]:[.8,.76,.68];});
  if(kind==='sandal'&&L<2){for(const[z0,z1,y,w]of[[.085,.055,.062,.040],[-.028,-.034,.092,.034],[.02,.075,.092,.038]])ribbon(B,lin(7,-1.25,1.25).map(a=>{const x=sin(a)*w*1.04,c=cos(a),z=mix(z0,z1,.5);return[A[0]+(x*cos(tw)+z*sin(tw))*s,(max(0,c)*(y-.006)+.013)*s,A[2]+(z*cos(tw)-x*sin(tw))*s];}),[0,.002,.0065*s],b,SL.ROPE);}
  if(kind==='boot')tube(B,[[A[0],A[1]-.02*s,A[2]],[A[0],A[1]+.20*s,A[2]+.012]],n,[0,.35,.94,1],t=>[(.041+.012*t)*s,(.040+.012*t)*s],t=>[[b,BN['sh'+Z]],t<.3?[.6,.4]:[0,1]],SL.SHOE,{});
}

// =====================================================================================================
// 6. 貨物與手持物（掛在 prop / prA / prB 或手、背的骨上；座標就是拿好時的位置）
// =====================================================================================================
const POLE=R=>{const s=R.top/1.7;return{c:[-.105*s,R.shY+.085*s,-.02],d:[.10,0,.995],a:.80*s,b:-.84*s,drop:R.shY+.085*s};};
function basket(B,c,r,h,bone,L,o={}){
  const n=[22,12,8,5][L],p=[[r*.70,0],[r*.80,h*.12],[r*.95,h*.55],[r*1.02,h*.92],[r*1.05,h]];lathe(B,c,L>1?[p[0],p[4]]:L?[p[0],p[2],p[4]]:p,n,bone,SL.STRAW,{R:r*1.6,rad:a=>1+.012*sin(a*3+1),ao:i=>.6+.1*i});
  if(L<3)lathe(B,c,[[r*1.02,h],[r*.92,h*.5],[r*.6,h*.1]],n,bone,SL.STRAW,{R:r*1.6,inv:1,ao:i=>[.8,.4,.25][i]});
  if(L<2)lathe(B,c,[[r*1.02,h-.012],[r*1.10,h-.004],[r*1.10,h+.010],[r*1.02,h+.014],[r*.98,h]],n,bone,SL.STRAW,{R:r*5,c:[.75,.66,.55]});
  if(L<3)lathe(B,c,[[r*1.0,h*(o.fill||.8)],[.001,h*(o.fill||.8)+.02]],n,bone,SL.PLAIN,{c:o.fc||[.20,.15,.10],ao:()=>.5});
}
const GOODS={
  greens(B,c,r,bone,L,sd){const k=[9,6,3,1][L];for(let i=0;i<k;i++){const a=i*2.4+sd,q=i?r*.55*sqrt(i/k)+r*.12:0,z=r*(.30+.10*h1(i+sd)),g=h1(i*3+sd),col=g<.6?[.36+.1*g,.47,.24]:[.80,.80,.72];ell(B,[c[0]+sin(a)*q,c[1]+z*.35,c[2]+cos(a)*q],[z,z*.8,z],bone,SL.PLAIN,L?6:10,L?4:6,{def:(p,d)=>{const f=1+.13*sin(atan2(d[0],d[2])*6+i)*(1-abs(d[1]));return[c[0]+sin(a)*q+d[0]*z*f,p[1]+.02*f,c[2]+cos(a)*q+d[2]*z*f];},c:d=>{const t=.75+.35*abs(sin(atan2(d[0],d[2])*6+i));return[col[0]*t,col[1]*t,col[2]*t];}});}},
  fruit(B,c,r,bone,L,sd){const k=[18,9,4,1][L],col=[[.78,.42,.16],[.66,.20,.14],[.72,.62,.26]][floor(sd)%3];if(L>2){ell(B,c,[r*.8,r*.3,r*.8],bone,SL.PLAIN,5,3,{c:col});return;}for(let i=0;i<k;i++){const a=i*2.4,q=r*.82*sqrt(i/k),z=r*(L?.26:.19);ell(B,[c[0]+sin(a)*q,c[1]+z*.5+.03*(1-q/r),c[2]+cos(a)*q],[z,z*.92,z],bone,SL.PLAIN,L?6:8,L?4:5,{c:col.map((v,j)=>v*(.85+.3*h1(i*5+j)))});}},
  sacks(B,c,r,bone,L,sd){for(let i=0;i<(L>2?1:2);i++)ell(B,[c[0]+(i-.5)*r*.5,c[1]+r*(.45+i*.3),c[2]],[r*.62,r*.5,r*.78],bone,SL.LINEN,[12,8,6,5][L],[7,5,4,3][L],{c:[.86,.78,.62],def:(p,d)=>{p[1]+=sin(p[0]*40+p[2]*30)*.008;return p;}});}
};
const CARRY={
  // 扁擔挑兩頭；load: greens fruit sacks wood water
  pole(B,R,L,load='greens'){
  const s=R.top/1.7,q=POLE(R),n=L?4:7,at=t=>[q.c[0]+q.d[0]*t,q.c[1]+.02*s-.05*s*sq(t/.84),q.c[2]+q.d[2]*t];
  tube(B,lin(9,q.b*1.06,q.a*1.07).map(at),n,L>1?[0,.5,1]:lin(9),t=>[.011*s*(1-.35*abs(t*2-1)),.020*s*(1-.3*abs(t*2-1))],t=>{const e=sst(.55,1,t),f=sst(.45,0,t);return[[BN.prop,BN.prA,BN.prB],[1-e-f,e,f]];},SL.WOOD,{ref:[0,1,0],c:[1.25,1.1,.85]});
  for(const[t,bone,sd]of[[q.a,BN.prA,1.3],[q.b,BN.prB,3.1]]){
  const p=at(t),r=.205*s,y0=.22*s,h=.25*s,c=[p[0],y0,p[2]];
  if(load==='wood'){const k=[16,9,4,2][L];for(let i=0;i<k;i++){const a=i*2.4+sd,e=.115*s*sqrt((i+.3)/k),z=.27*s*(.85+.3*h1(i+sd));rod(B,[c[0]+sin(a)*e-.03,y0+.12*s+cos(a)*e,c[2]-z],[c[0]+sin(a)*e+.02,y0+.12*s+cos(a)*e+.01,c[2]+z],(L>1?.035:.018)*s,bone,SL.WOOD,L?4:5,{c:[.95+.3*h1(i),.9,.85]});}}
  else if(load==='water'){lathe(B,c,(L>1?[[.13,0],[.165,.27]]:[[.125,.0],[.130,.02],[.150,.17],[.165,.27],[.150,.272],[.142,.19]]).map(v=>[v[0]*s,v[1]*s]),[16,10,7,5][L],bone,SL.WOOD,{R:.16,ao:i=>i>3?.4:1});if(L<2){for(const y of[.05,.20])lathe(B,[c[0],c[1]+y*s,c[2]],[[.137*s+y*.1,-.008],[.143*s+y*.1,0],[.139*s+y*.1,.008]],16,bone,SL.ROPE);lathe(B,c,[[.150*s,.235*s],[.001,.235*s]],12,bone,SL.EYE,{c:[.10,.14,.14]});}}
  else{basket(B,c,r,h,bone,L,{fill:.82});GOODS[load](B,[c[0],c[1]+h*.86,c[2]],r,bone,L,sd);}
  if(L<3)for(const k of L<2?[0,1,2,3]:[0,2]){const a=k*PI/2+.6,rr=load==='water'?.155*s:load==='wood'?.10*s:r,yy=load==='wood'?.24*s:h;rod(B,[c[0]+sin(a)*rr,y0+yy,c[2]+cos(a)*rr],[p[0],p[1]-.005,p[2]],.0042*s,bone,SL.ROPE,L?3:4);}
  }
  },
  // 背簍、背柴、行囊
  hod(B,R,L,load='greens'){const s=R.top/1.7,c=[0,R.chest-.20*s,-.265*s],b=BN.chest;basket(B,c,.165*s,.40*s,b,L,{fill:.9});GOODS[load](B,[c[0],c[1]+.37*s,c[2]],.155*s,b,L,4.2);CARRY.straps(B,R,L);},
  straps(B,R,L){if(L>1)return;const s=R.top/1.7,q={},y=[R.chest-.10*s,R.chest,R.shY-.02*s,R.shY+.045*s,R.shY+.02*s,R.chest-.02*s];for(const k of[-1,1])ribbon(B,[[k*.10*s,y[0],.125*s],[k*.105*s,y[1],.143*s],[k*.102*s,y[2],.128*s],[k*.098*s,y[3],.02*s],[k*.095*s,y[4],-.10*s],[k*.10*s,y[5],-.14*s]],[.017*s,0,0],BN.chest,SL.ROPE);},
  faggot(B,R,L){const s=R.top/1.7,k=[26,13,5,2][L],b=BN.chest;for(let i=0;i<k;i++){const a=i*2.4,e=.14*s*sqrt((i+.3)/k),z=.42*s*(.8+.4*h1(i+5)),x=sin(a)*e*1.2,y=R.chest+.06*s+cos(a)*e,zz=-.265*s;rod(B,[x-.02*h1(i),y-z,zz+sin(a*3)*.02+cos(a)*e*.8],[x+.03*h1(i+3),y+z,zz+cos(a)*e*.8-.02],(L>1?.036:.016)*s*(.8+.5*h1(i*7)),b,SL.WOOD,L?4:5,{c:[.9+.35*h1(i*3),.88,.82]});}if(L<2)for(const y of[-.2,.2])lathe(B,[0,R.chest+.06*s+y*s,-.265*s],[[.165*s,-.012],[.178*s,0],[.165*s,.012]],12,b,SL.ROPE,{rad:a=>1+.06*sin(a*4)});CARRY.straps(B,R,L);},
  pack(B,R,L){const s=R.top/1.7,b=BN.chest;ell(B,[.02*s,R.chest-.02*s,-.205*s],[.15*s,.115*s,.095*s],b,SL.CC,[16,10,6,4][L],[9,6,4,3][L],{def:(p,d)=>{p[1]+=.008*sin(p[0]*60);p[2]+=.006*sin(p[0]*40+p[1]*50);return p;}});if(L<2){ribbon(B,[[.12*s,R.chest-.05*s,-.15*s],[.17*s,R.chest-.06*s,.02],[.06*s,R.chest-.02*s,.145*s],[-.06*s,R.shY-.02*s,.115*s],[-.12*s,R.shY+.055*s,0],[-.10*s,R.chest+.06*s,-.15*s]],[.008,.02*s,0],b,SL.CC);ell(B,[.0,R.chest-.0*s,.150*s],[.026*s,.018*s,.016*s],b,SL.CC,7,5);}},
  // 臂挽提籃
  armbasket(B,R,L,load='fruit'){const s=R.top/1.7,b=BN.prop,c=[.235*s,R.spine-.20*s,.135*s];basket(B,c,.125*s,.12*s,b,L,{fill:.85});GOODS[load](B,[c[0],c[1]+.10*s,c[2]],.115*s,b,L,2.6);if(L<3)tube(B,lin(9,-1,1).map(t=>[c[0],c[1]+.11*s+.165*s*cos(t*PI/2),c[2]+sin(t*PI/2)*.122*s]),L?3:5,lin(L?5:9),()=>.0065*s,()=>[[b],[1]],SL.STRAW,{ref:[1,0,0],c:[.7,.6,.5]});},
  // 雙手抱布包
  bundle(B,R,L){const s=R.top/1.7,b=BN.prop,c=[0,R.spine+.10*s,.225*s];ell(B,c,[.155*s,.095*s,.085*s],b,SL.CC,[16,10,6,4][L],[9,6,4,3][L],{c:[1.25,1.2,1.1],def:(p,d)=>{p[1]+=.007*sin(p[0]*50);return p;}});if(L<2)ell(B,[c[0],c[1]+.095*s,c[2]],[.035*s,.022*s,.025*s],b,SL.CC,8,5,{c:[1.25,1.2,1.1]});},
  // 油紙傘
  umbrella(B,R,L){const s=R.top/1.7,b=BN.prop,g=[-.155*s,R.chest-.045*s,.235*s],top=g[1]+.86*s,r=.56*s,n=[36,20,10,7][L],rb=L<2?18:6;const pr=[[.004,.012],[.10,-.012],[.30,-.060],[.46,-.118],[r/s,-.170]].map(v=>[v[0]*s,v[1]*s]),sc=(a,i)=>1-(L<2?.020*i/4*abs(sin(a*rb/2)):0),dy=(a,i)=>(L<2?.010*s*i/4*abs(sin(a*rb/2)):0);
  lathe(B,[g[0],top,g[2]],L>1?[pr[0],pr[2],pr[4]]:pr,n,b,SL.PAPER,{uv:'polar',rad:sc,dy,ao:()=>1});if(L<2){lathe(B,[g[0],top,g[2]],[[.026*s,-.002],[.018*s,.022],[.004,.036]],8,b,SL.WOOD);for(let i=0;i<rb;i+=L?3:1){const a=i/rb*TAU;rod(B,[g[0]+sin(a)*.02*s,top-.006,g[2]+cos(a)*.02*s],[g[0]+sin(a)*r*.99,top-.172*s,g[2]+cos(a)*r*.99],.0030*s,b,SL.WOOD,3,{c:[1.3,1.15,.85]});if(!L)rod(B,[g[0]+sin(a)*.015,top-.23*s,g[2]+cos(a)*.015],[g[0]+sin(a)*r*.52,top-.082*s,g[2]+cos(a)*r*.52],.0026*s,b,SL.WOOD,3,{c:[1.3,1.15,.85]});}lathe(B,[g[0],top-.235*s,g[2]],[[.010,-.02],[.017,-.012],[.017,.012],[.010,.02]],7,b,SL.WOOD);}
  rod(B,[g[0],g[1]-.10*s,g[2]],[g[0],top+.02*s,g[2]],.0085*s,b,SL.WOOD,[7,5,4,3][L],{c:[1.2,1.05,.8]});},
  cane(B,R,L){const s=R.top/1.7,b=BN.prop,x=-.27*s,z=.24*s,y=R.hipY+.02*s;tube(B,[[x,.005,z+.01],[x+.006,y*.4,z-.006],[x-.004,y*.8,z+.004],[x,y+.10*s,z]],[7,5,4,3][L],[0,.3,.6,1],t=>(.0095+.004*t)*s,()=>[[b],[1]],SL.WOOD,{});if(L<3)ell(B,[x,y+.105*s,z+.012],[.017*s,.017*s,.028*s],b,SL.WOOD,7,5);},
  spear(B,R,L){const b=BN.prop,x=-.30,z=.13;rod(B,[x,.01,z],[x,2.22,z],.0135,b,SL.WOOD,[7,5,4,3][L],{c:[.8,.55,.42]});if(L<3){lathe(B,[x,2.20,z],[[.018,0],[.014,.06],[.004,.07]],7,b,SL.METAL);const n=L?4:8;lathe(B,[x,2.26,z],[[.008,0],[.026,.055],[.022,.13],[.0,.25]],n,b,SL.METAL,{rad:a=>.35+.65*abs(sin(a))});lathe(B,[x,2.19,z],[[.012,.02],[.030,-.01],[.036,-.07],[.022,-.12]],L?6:10,b,SL.CC,{rad:a=>1+.15*sin(a*4)});}},
  // 獨輪車：兩人合抱的木架、當中一只大輪
  barrow(B,R,L,load='sacks'){const b=BN.prop,w=BN.prA,wz=.98,wr=.34;const c=[1.05,.95,.85];
  for(const k of[-1,1]){rod(B,[k*.255,.74,.24],[k*.20,.52,1.50],.024,b,SL.WOOD,L?4:6,{c,r2:.019});if(L<3){rod(B,[k*.24,.66,.50],[k*.255,.03,.44],.019,b,SL.WOOD,L?4:5,{c});if(L<2){rod(B,[k*.10,.60,.66],[k*.10,.56,1.30],.014,b,SL.WOOD,4,{c});rod(B,[k*.10,.60,.68],[k*.10,.84,.70],.013,b,SL.WOOD,4,{c});rod(B,[k*.10,.56,1.28],[k*.10,.80,1.27],.013,b,SL.WOOD,4,{c});rod(B,[k*.10,.84,.70],[k*.10,.80,1.27],.013,b,SL.WOOD,4,{c});}}}
  if(L<3)for(const z of[.46,.68,1.28,1.46])boxM(B,[0,mix(.74,.52,(z-.24)/1.26),z],[.24,.012,.022],b,SL.WOOD,{c});
  grid(B,ring([26,14,8,6][L]),lin(5,0,4),true,(a,i,q)=>{const[r,x]=[[wr,.02],[wr,-.02],[wr-.055,-.02],[wr-.055,.02],[wr,.02]][i];q.p=[x,wr+.005+cos(a)*r,wz+sin(a)*r];q.b=[w];q.s=SL.WOOD;q.u=a*wr;q.v=r;q.c=[.8,.74,.68];q.ao=i>1?.75:1;});if(L<3){for(let i=0;i<(L>1?4:10);i++){const a=i/(L>1?4:10)*TAU;rod(B,[0,wr+.005,wz],[0,wr+.005+cos(a)*(wr-.05),wz+sin(a)*(wr-.05)],.012,w,SL.WOOD,4,{c});}rod(B,[-.075,wr+.005,wz],[.075,wr+.005,wz],.032,w,SL.WOOD,7,{c:[.7,.66,.6]});for(const k of[-1,1])boxM(B,[k*.105,.46,wz],[.014,.14,.03],b,SL.WOOD,{c});}
  for(const k of[-1,1]){const q=[k*.25,.66,.98];if(load==='sacks'){ell(B,[q[0]+k*.02,q[1]+.10,q[2]],[.135,.15,.36],b,SL.LINEN,[14,9,6,4][L],[9,6,4,3][L],{c:[.84,.76,.60],def:(p,d)=>{p[1]+=.01*sin(p[2]*28+p[0]*20);return p;}});}else{basket(B,[q[0]+k*.03,q[1]-.06,q[2]],.17,.24,b,L,{});GOODS[load](B,[q[0]+k*.03,q[1]+.13,q[2]],.16,b,L,3+k);}if(L<2)lathe(B,[q[0],q[1],q[2]],[[.001,0],[.001,.001]],3,b,SL.ROPE);}
  if(L<2)for(const z of[.84,1.12])ribbon(B,lin(13,-1.5,1.5).map(a=>[sin(a)*.40,.60+.245*cos(a)*1.02+.02,z]),[0,0,.010],b,SL.ROPE);},
  // 搖櫓：長櫓架在船尾，雙手推拉
  oar(B,R,L){const b=BN.prop,a=[-.16,1.12,.34],d=[.10,-.52,-.9];const at=t=>[a[0]+d[0]*t,a[1]+d[1]*t,a[2]+d[2]*t];rod(B,at(-.25),at(3.0),.021,b,SL.WOOD,[7,5,4,3][L],{c:[1.1,1,.85],r2:.026});const p=at(2.7),q=at(4.5);grid(B,L>1?[-1,1]:[-1,-.5,0,.5,1],[0,.25,1],false,(u,t,g)=>{const w=mix(.03,.095,sst(0,.4,t));g.p=[mix(p[0],q[0],t)+u*w,mix(p[1],q[1],t)+.012*(1-u*u),mix(p[2],q[2],t)];g.b=[b];g.s=SL.WOOD;g.u=u*w;g.v=t*1.8;g.c=[.8,.76,.7];});},
  pole2(B,R,L){const b=BN.prop;rod(B,[-.24,-1.4,.10],[-.20,2.6,.30],.019,b,SL.WOOD,[6,5,4,3][L],{c:[1.25,1.2,.8],r2:.013});},
  stool(B,R,L){const b=BN.prB,y=.40,c=[1,.92,.82];boxM(B,[0,y,-.02],[.20,.022,.15],b,SL.WOOD,{c});if(L<3)for(const x of[-1,1])for(const z of[-1,1])rod(B,[x*.15,y-.02,-.02+z*.10],[x*.18,0,-.02+z*.13],.017,b,SL.WOOD,L?4:5,{c});},
  // 手搖摺扇
  fan(B,R,L){if(L>1)return;const h=R.J[BN.hnR],b=BN.hnR,c=[h[0]+.018,h[1]-.075,h[2]+.03];grid(B,lin(L?6:15,-1.05,1.05),[.02,.11,.235],false,(a,r,q)=>{const z=L?0:((Math.round((a+1.05)/.15)%2)-.5)*.008;q.p=[c[0]+z,c[1]-sin(a)*r*.9,c[2]+cos(a)*r];q.b=[b];q.s=SL.LINEN;q.u=a*.2;q.v=r;q.c=[1.06,1.02,.92];});if(!L)for(const x of[-.006,.006])for(let i=0;i<9;i++){const a=-1.02+i*.255;rod(B,[c[0]+x,c[1],c[2]],[c[0]+x,c[1]-sin(a)*.13,c[2]+cos(a)*.142],.0022,b,SL.WOOD,3);}},
  hammer(B,R,L){const h=R.J[BN.hnR],b=BN.hnR;rod(B,[h[0],h[1]-.06,h[2]-.08],[h[0],h[1]-.075,h[2]+.26],.012,b,SL.WOOD,L?4:6);boxM(B,[h[0],h[1]-.076,h[2]+.25],[.024,.055,.024],b,SL.METAL);}
};
// 蓑衣：棕絲蓑，兩層披肩
function cape(B,R,L){const s=R.top/1.7,n=[40,20,9,6][L];for(const[y0,y1,r0,r1,sd]of[[R.shY+.075*s,R.spine-.05*s,.09,.245,1],[R.spine+.16*s,R.hipY-.20*s,.20,.285,4]])grid(B,ring(n),lin([6,4,3,2][L]),true,(a,t,q)=>{const r=mix(r0,r1,pow(t,sd>2?1:.55))*s,f=L<2?(h1(floor(a*13)+sd)-.5)*.03*t*s:0,x=sin(a)*r*1.12,y=mix(y0,y1,t)+(t>.95?(h1(floor(a*17)+sd)-.5)*.05*s:0);q.p=[x,y,cos(a)*(r*.84+f)];if(y>R.spine)trunk(R,x,y,q);else hang(R,a,y,q);q.s=SL.STRAW;q.c=[.62,.50,.38];q.u=a*.22;q.v=t*.5;q.ao=.55+.45*t;});}

// =====================================================================================================
// 7. 人物名錄：體型＋衣著＋頭面＋貨物；clip = 走、站時的動作（99-qz-0b-motion.js）
// =====================================================================================================
const M=RIGS.M,F=RIGS.F,K=RIGS.K;
// — 衣著 —
const WEAR={
  // 短褐：及臀短衫、束腰、窄袖（挽到前臂）、褲
  work(B,R,L,o={}){const s=R.top/1.7,vy=R.chest+.10*s;const S=gown(B,R,L,{hem:R.hipY-(o.len||.13)*s,ease:.013,flare:.16,n:7,amp:.014,bloom:.010,seed:o.seed||1,vneck:vcut(R,{vy,skin:1}),belly:o.belly,dust:.15});collar(B,R,S,L,{vy,w:.019,under:false});belt(B,R,S,L,{h:.020,tail:.17});
  for(const k of[1,-1]){if(o.bare){sleeve(B,R,k,L,{r:[.070,.062,.06],to:.24,cuff:0});arm(B,R,k,L,{from:.18,hand:o.hand});}else{sleeve(B,R,k,L,{r:[.068,.055,.050],to:o.roll?.72:.97,cuff:1});arm(B,R,k,L,{from:o.roll?.64:.90,hand:o.hand});}}
  legs(B,R,L,{kind:o.legs||'wrap',shoe:o.shoe||'sandal',under:.16});},
  // 直裰、圓領袍：及踝長衫
  robe(B,R,L,o={}){const s=R.top/1.7,rnd=o.round,vy=R.chest+.08*s;const S=gown(B,R,L,{hem:R.ankY+(o.up||.035)*s,ease:.012,flare:o.flare||.078,n:o.n||8,amp:o.amp||.022,seed:o.seed||2,slit:1,belly:o.belly,vneck:rnd?null:vcut(R,{vy}),s:o.s,back:.02,belt:o.belly?R.spine-.05*s:null});
  if(rnd){const T=R.T[R.T.length-1][0];band(B,R,S,lin([19,11,6,4][L],-PI,PI).map(a=>[a,T-.010*s-.016*s*max(0,cos(a))]),.010*s,SL.CC,L,{th:.007*s});if(L<2)band(B,R,S,lin(8).map(t=>[-mix(.35,1.1,t),mix(T-.025*s,R.shY-.06*s,t)]),.006*s,o.s==null?SL.CA:o.s,L,{th:.006*s});}else collar(B,R,S,L,{vy,w:.023});
  belt(B,R,S,L,{h:o.leather?.014:.022,s:o.leather?SL.SHOE:SL.CC,knot:!o.leather,soft:!o.leather,tail:.34,y:o.belly?R.spine-.05*s:null,dip:o.belly?-.03*s:0});
  if(o.leather&&L<2)for(const a of[-.5,0,.5]){const q={};S(a,R.spine-(o.belly?.05*s:0)-(o.belly?.03*s*cos(a):0),q);boxM(B,[q.p[0]*1.03,q.p[1],q.p[2]+.012*s],[.014*s,.012*s,.004*s],BN.pelvis,SL.METAL,{c:[1.3,1.1,.7]});}
  for(const k of[1,-1]){sleeve(B,R,k,L,{r:o.wide?[.070,.066,.078]:[.068,.056,.052],wide:o.wide||.035,to:.985,cuff:o.cuff,s:o.s});arm(B,R,k,L,{from:.90,hand:o.hand});}
  legs(B,R,L,{kind:'low',shoe:o.shoe||'cloth'});},
  // 襦裙：短襦＋高腰長裙，披帛可有可無
  ruqun(B,R,L,o={}){const s=R.top/1.7,b=R.spine+.055*s,vy=R.chest+.075*s;const S=gown(B,R,L,{hem:R.ankY-.02*s,belt:b,ease:.008,flare:.135,fz:1.1,n:10,amp:.026,seed:o.seed||3,low:SL.CB,vneck:vcut(R,{vy,skin:1}),back:.04,pleat:30,s:o.s});collar(B,R,S,L,{vy,w:.017,belt:b,end:b+.005});belt(B,R,S,L,{y:b-.006*s,h:.020,tail:.42,ka:.10});
  for(const k of[1,-1]){sleeve(B,R,k,L,{r:[.060,.054,.068],wide:o.wide==null?.09:o.wide,to:1.0,cuff:1,s:o.s});arm(B,R,k,L,{from:.92,hand:o.hand});}legs(B,R,L,{kind:'low'});},
  // 褙子：直領對襟長外衣，兩側開衩，內著長裙
  beizi(B,R,L,o={}){const s=R.top/1.7,b=R.spine+.02*s;gown(B,R,L,{hem:R.ankY-.015*s,belt:b,ease:.001,flare:.100,n:10,amp:.024,seed:(o.seed||4)+2,s:SL.LINEN,low:SL.CB,top:R.T[R.T.length-1][0],back:.03,pleat:28});band(B,R,gown.surf,lin([19,11,6,4][L],-PI,PI).map(a=>[a,R.T[R.T.length-1][0]-.008*s-.020*s*max(0,cos(a))]),.009*s,SL.LINEN,L,{th:.005*s});
  const T=R.T[R.T.length-1][0],open=y=>{const k=clamp((y-R.chest+.03*s)/(T-.012*s-R.chest+.03*s),0,1);return mix(.17,Math.asin(min(.96,(.028*s+(R.T[R.T.length-1][1]-.012*s)*k)/(torso(R,y)[0]+.02*s))),sst(0,.12,k));},S=gown(B,R,L,{hem:R.kneeY-.10*s,ease:.020,flare:.170,n:7,amp:.013,seed:o.seed||4,open,slit:1,back:.034,top:R.T[R.T.length-1][0]-.012*s,belt:R.spine,gather:6,s:o.s});
  for(const k of[1,-1]){band(B,R,S,lin([20,11,7,4][L]).map(t=>{if(t<.16)return[k*mix(PI,open(T-.014*s)+.035,t/.16),T+(.004-.012*t/.16)*s];const y=mix(T-.014*s,R.kneeY-.095*s,pow((t-.16)/.84,1.5));return[k*(open(y)+.035),y];}),.018*s,SL.CC,L,{th:.012*s,lift:.005*s});sleeve(B,R,k,L,{r:[.062,.052,.056],wide:.045,to:.985,cuff:1,s:o.s});arm(B,R,k,L,{from:.90,hand:o.hand});}legs(B,R,L,{kind:'low'});},
  // 婦人短衫、圍裳
  apron(B,R,L,o={}){const s=R.top/1.7,vy=R.chest+.085*s;gown(B,R,L,{top:R.chest+.02*s,hem:R.ankY+.05*s,belt:R.spine-.01*s,ease:0,flare:.115,n:9,amp:.023,seed:7,low:SL.CB,pleat:22,back:.02,dust:.8});const S=gown(B,R,L,{hem:R.hipY-.10*s,ease:.011,flare:.20,n:7,amp:.012,bloom:.006,seed:o.seed||5,vneck:vcut(R,{vy,skin:1}),dust:.1});collar(B,R,S,L,{vy,w:.017,under:false});
  if(L<3)grid(B,lin([13,7,4][L],-.98,.98),lin([10,6,3][L]),false,(a,t,q)=>{const y=mix(R.spine,R.kneeY-.02*s,t),e=1+(L<2?.012*sin(a*7+1)*t:0);S(a*(1-.12*(1-t)),max(y,R.hipY-.10*s),q);const f=max(0,R.hipY-.10*s-y)*.19+.012*s;q.p=[q.p[0]*(1+f*3)*e,y,q.p[2]+f+.004*s+.010*s*sin(a*6)*t];hang(R,a,y,q);if(t<.05){q.b=[BN.pelvis,BN.spine];q.w=[.5,.5];}q.u=a*.17;q.v=y;q.s=SL.CC;q.ao=.9;q.c=[1.15,1.12,1.05];});belt(B,R,S,L,{h:.013,th:.015,tail:.2,ka:PI});
  for(const k of[1,-1]){sleeve(B,R,k,L,{r:[.062,.053,.050],to:.80,cuff:1});arm(B,R,k,L,{from:.72,hand:o.hand});}legs(B,R,L,{kind:'low',shoe:'cloth'});},
  // 軍士：戰袍、皮甲、革帶、長靴
  armor(B,R,L,o={}){const s=1,S=gown(B,R,L,{hem:R.kneeY-.02,ease:.012,flare:.24,n:8,amp:.020,seed:6,slit:1});belt(B,R,S,L,{h:.024,s:SL.SHOE,knot:false,soft:false,th:.024});
  const n=[40,20,14,7][L],pl=(y0,y1,a0,a1,off,rows)=>grid(B,a1-a0>6?ring(n):lin(max(3,Math.round(n*(a1-a0)/TAU)),a0,a1),lin(L?(L>1?3:4):rows*2+1),a1-a0>6,(a,t,q)=>{const y=mix(y0,y1,t),st=L?0:(((t*rows)%1+1)%1)*.005;S(a,y,q);const r=hypot(q.p[0],q.p[2])||1,k=off+st+[0,.002,.012,.016][L];q.p=[q.p[0]*(1+k/r),y,q.p[2]*(1+k/r)];if(y>R.spine)trunk(R,q.p[0],y,q);else hang(R,a,y,q);q.u=a*.17;q.v=t*abs(y1-y0);q.s=SL.HORN;q.c=[.55,.33,.24];q.ao=L?.9:.62+.38*(((t*rows)%1+1)%1);});
  pl(R.shY+.035,R.spine+.012,0,TAU,.014,7);pl(R.spine-.02,R.hipY-.19,.10,1.45,.020,6);pl(R.spine-.02,R.hipY-.19,-1.45,-.10,.020,6);pl(R.spine-.02,R.hipY-.15,PI-.8,PI+.8,.018,5);
  for(const k of[1,-1]){sleeve(B,R,k,L,{r:[.068,.055,.046],to:.97});if(L<3){const p=armPts(R,k);tube(B,[[p[0][0]-k*.03,p[0][1]+.035,p[0][2]],p[1]],[14,8,5][L],L?[0,.8]:[0,.25,.5,.75,.9],t=>[.083*(1-.22*sst(.2,0,t))+.004*(t*4%1),.086*(1-.22*sst(.2,0,t))],armW(k),SL.HORN,{c:[.55,.33,.24]});tube(B,p,[12,7,5][L],[.70,.72,.96,.98],t=>(t<.71||t>.97?.040:mix(.052,.043,(t-.7)*4)),armW(k),SL.SHOE,{c:[1.6,1.1,.8]});}arm(B,R,k,L,{from:.92,hand:o.hand});}
  legs(B,R,L,{kind:'pants',shoe:'boot',under:.3});},
  // 兒童短衫褲
  kid(B,R,L,o={}){const s=R.top/1.7,vy=R.chest+.06*s;if(o.skirt)gown(B,R,L,{hem:R.ankY+.03,belt:R.spine+.03,ease:0,flare:.22,n:8,amp:.02,low:SL.CB,seed:3,pleat:20});const S=gown(B,R,L,{hem:R.hipY-.085,ease:o.skirt?.026:.012,flare:o.skirt?.36:.26,n:6,amp:.012,seed:2,vneck:vcut(R,{vy,skin:1})});collar(B,R,S,L,{vy,w:.020,under:false});belt(B,R,S,L,{h:.018,tail:.16});for(const k of[1,-1]){sleeve(B,R,k,L,{r:[.070,.064,.062],to:.96,cuff:1});arm(B,R,k,L,{from:.90,hand:o.hand});}legs(B,R,L,{kind:o.skirt?'low':'pants',shoe:'cloth',under:.22});}
};
// — 頭面 —
const HEAD={
  douli(B,R,L,f,b){head(B,R,f,L,{});hair(B,R,f,L,{knot:[0,.10,-.03],fr:0});HATS.douli(B,R,L,f);if(b)beard(B,R,b,L,f);},
  futou(B,R,L,f,b){head(B,R,f,L);hair(B,R,f,L,{knot:[0,.10,-.04],thick:.006,fr:0});HATS.futou(B,R,L);if(b)beard(B,R,b,L,f);},
  stiff(B,R,L,f,b){head(B,R,f,L);hair(B,R,f,L,{knot:[0,.10,-.04],thick:.006,fr:0});HATS.futou(B,R,L,{stiff:1});if(b)beard(B,R,b,L,f);},
  dongpo(B,R,L,f,b){head(B,R,f,L);hair(B,R,f,L,{knot:[0,.10,-.04],thick:.008,fr:0});HATS.dongpo(B,R,L);if(b)beard(B,R,b,L,f);},
  jin(B,R,L,f,b){head(B,R,f,L);hair(B,R,f,L,{knot:[0,.10,-.03],thick:.007,fr:0});HATS.jin(B,R,L,{face:f,high:.014});if(b)beard(B,R,b,L,f);},
  wrapbun(B,R,L,f,b){head(B,R,f,L);hair(B,R,f,L,{knot:[0,.115,-.045]});HATS.wrapbun(B,R,L);if(b)beard(B,R,b,L,f);},
  topknot(B,R,L,f,b){head(B,R,f,L);hair(B,R,f,L,{knot:[0,.115,-.045]});bun(B,R,[0,.126,-.040],[.030,.032,.030],L,{pin:SL.WOOD});if(b)beard(B,R,b,L,f);},
  helm(B,R,L,f,b){head(B,R,f,L);hair(B,R,f,L,{knot:[0,.10,-.03],thick:.006,fr:0});HATS.helm(B,R,L);if(b)beard(B,R,b,L,f);},
  bald(B,R,L,f,b){head(B,R,f,L,{bald:1});if(b)beard(B,R,b,L,f);},
  // 高髻、雙鬟、低髻、包頭
  chignon(B,R,L,f){head(B,R,f,L);hair(B,R,f,L,{knot:[0,.11,-.05],thick:.010,vol:.004,side:.8});bun(B,R,[0,.135,-.045],[.046,.044,.040],L,{tieS:SL.CC});if(L<2){bun(B,R,[.0,.165,-.028],[.026,.022,.026],L,{tie:false});const hs=R.hs,C=R.headC;for(const[x,y,z]of[[.050,.118,.005],[.062,.106,-.010],[.048,.102,.018]])ell(B,[x*hs,C+y*hs,z*hs],[.0105,.009,.0105],BN.head,SL.CC,7,4,{c:[1.3,1.05,1]});rod(B,[-.085*hs,C+.135*hs,-.02],[.085*hs,C+.115*hs,-.055],.0030,BN.head,SL.METAL,5,{c:[1.3,1.1,.6]});ell(B,[-.088*hs,C+.136*hs,-.019],[.008,.008,.008],BN.head,SL.EYE,6,4,{c:[.35,.55,.42]});}},
  twin(B,R,L,f){head(B,R,f,L);hair(B,R,f,L,{knot:[0,.115,-.035],thick:.009,vol:.003,side:.7});for(const k of[-1,1]){const hs=R.hs,C=R.headC,c=[k*.060,.112,-.022];if(L<2){tube(B,lin(9).map(t=>{const a=t*TAU;return[(c[0]+k*.012*sin(a)+k*.016)*hs,C+(c[1]+.010-cos(a)*.034)*hs,(c[2]+sin(a)*.028)*hs];}),L?5:8,lin(L?7:13),t=>.0125*hs*(1+.15*sin(t*25)),()=>[[BN.head],[1]],SL.HAIR,{ref:[1,0,0]});}else ell(B,[c[0]*hs*1.1,C+c[1]*hs,c[2]*hs],[.024*hs,.034*hs,.030*hs],BN.head,SL.HAIR,5,3);if(L<2)ell(B,[c[0]*.92*hs,C+(c[1]-.024)*hs,c[2]*hs],[.013,.009,.013],BN.head,SL.CC,7,4,{c:[1.3,1.1,1.05]});}},
  low(B,R,L,f){head(B,R,f,L);hair(B,R,f,L,{knot:[0,.02,-.105],thick:.010,vol:.004,side:.8});bun(B,R,[0,.004,-.118],[.038,.034,.028],L,{tie:false,pin:SL.WOOD});},
  scarf(B,R,L,f){head(B,R,f,L);hair(B,R,f,L,{knot:[0,.09,-.06],thick:.004,fr:0});HATS.scarf(B,R,L,f);},
  // 總角、垂髫
  tufts(B,R,L,f){head(B,R,f,L);hair(B,R,f,L,{knot:[0,.11,-.02],thick:.008,high:.03,side:.5});for(const k of[-1,1])bun(B,R,[k*.052,.098,-.012],[.026,.024,.026],L,{tieS:SL.CC});}
};
// key: [rig, wear, wear options, head, face, beard, carry, carry option, hand R hand L, walk clip, stand clips, tint group, scale range]
const ARCH={
  farmer:{R:M,wear:['work',{seed:1,roll:1,legs:'bare'}],head:['douli','m3'],walk:'walk',stand:['idle','akimbo','talk'],tint:'work'},
  labour:{R:M,wear:['work',{seed:2.2,bare:1}],head:['jin','m2','mus'],walk:'walk',stand:['idle','akimbo','talk2'],tint:'work'},
  clerk:{R:M,wear:['robe',{seed:2,round:1,leather:1}],head:['futou','m6','mus'],walk:'walk',stand:['idle','talk','back'],tint:'town'},
  scholar:{R:M,wear:['robe',{seed:3.1,wide:.20,amp:.024}],head:['dongpo','m3','goat'],carry:['fan'],walk:'stroll',stand:['talk','back','idle'],tint:'scholar'},
  merchant:{R:M,wear:['robe',{seed:1.4,round:1,belly:.055,s:SL.SILK,wide:.08}],head:['futou','m2','full'],walk:'stroll',stand:['talk2','back','idle'],tint:'rich',girth:1.06},
  youth:{R:M,wear:['robe',{seed:4.4,up:.30,amp:.017}],head:['wrapbun','m4'],walk:'walk',stand:['talk','akimbo','idle'],tint:'town'},
  official:{R:M,wear:['robe',{seed:5.2,round:1,leather:1,wide:.14,s:SL.SILK}],head:['stiff','m8','goat'],walk:'stroll',stand:['back','talk'],tint:'official'},
  elder:{R:M,wear:['robe',{seed:2.7,wide:.10}],head:['topknot','o','long'],carry:['cane'],grip:'R',walk:'old',stand:['oldidle'],tint:'elder',old:1,sc:[.93,.97]},
  monk:{R:M,wear:['robe',{seed:3.8,wide:.15,up:.10}],head:['bald','m8'],walk:'clasp',stand:['clasp0'],tint:'monk'},
  porterV:{R:M,wear:['work',{seed:3,hand:'open',roll:1}],head:['douli','m5'],carry:['pole','greens'],grip:'R',walk:'pole',stand:['pole0'],tint:'work'},
  porterW:{R:M,wear:['work',{seed:5,bare:1}],head:['jin','m4'],carry:['pole','water'],grip:'R',walk:'pole',stand:['pole0'],tint:'work'},
  porterF:{R:M,wear:['work',{seed:1.7,roll:1,legs:'bare'}],head:['wrapbun','m2','goat'],carry:['pole','fruit'],grip:'R',walk:'pole',stand:['pole0'],tint:'work'},
  woodman:{R:M,wear:['work',{seed:4.1,roll:1}],head:['jin','m2','full'],carry:['faggot'],grip:'RL',walk:'load',stand:['load0'],tint:'work'},
  hodman:{R:M,wear:['work',{seed:2.9}],head:['douli','o2','goat'],carry:['hod','greens'],grip:'RL',walk:'load',stand:['load0'],tint:'work',old:1},
  traveller:{R:M,wear:['robe',{seed:1.9,up:.26,legs:1}],head:['wrapbun','m7','mus'],carry:['pack'],walk:'walk',stand:['idle','back'],tint:'town'},
  umbman:{R:M,wear:['robe',{seed:2.3,wide:.07}],head:['futou','m7'],carry:['umbrella'],grip:'R',walk:'umb',stand:['umb0'],tint:'town'},
  barrow:{R:M,wear:['work',{seed:3.3,roll:1}],head:['douli','m2','mus'],carry:['barrow','sacks'],grip:'RL',walk:'push',stand:['push0'],tint:'work',solo:1},
  barrow2:{R:M,wear:['work',{seed:1.3}],head:['jin','m5'],carry:['barrow','greens'],grip:'RL',walk:'push',stand:['push0'],tint:'work',solo:1},
  guard:{R:M,wear:['armor',{}],head:['helm','m5','mus'],carry:['spear'],grip:'R',walk:'spear',stand:['spear0'],tint:'guard',sc:[1.0,1.05]},
  lady:{R:F,wear:['ruqun',{seed:3}],head:['chignon','f'],walk:'lady',stand:['ladyidle','ladytalk'],tint:'lady'},
  lady2:{R:F,wear:['beizi',{seed:4}],head:['chignon','f4'],walk:'lady',stand:['ladyidle','ladytalk'],tint:'lady'},
  maid:{R:F,wear:['beizi',{seed:2,}],head:['twin','f2'],carry:['bundle'],walk:'hold',stand:['hold0'],tint:'maid',sc:[.93,.98]},
  girl:{R:F,wear:['ruqun',{seed:5,wide:.05}],head:['twin','f3'],walk:'lady',stand:['ladyidle','ladytalk'],tint:'maid',sc:[.92,.97]},
  wife:{R:F,wear:['apron',{seed:5}],head:['scarf','f5'],carry:['armbasket','fruit'],grip:'L',walk:'arm',stand:['arm0'],tint:'wife'},
  wife2:{R:F,wear:['apron',{seed:2}],head:['low','f6'],walk:'lady',stand:['akimboF','ladytalk'],tint:'wife'},
  hodwife:{R:F,wear:['apron',{seed:3}],head:['douli','f7'],carry:['hod','greens'],grip:'RL',walk:'loadF',stand:['loadF0'],tint:'wife'},
  umblady:{R:F,wear:['ruqun',{seed:1.6}],head:['chignon','f3'],carry:['umbrella'],grip:'R',walk:'umbF',stand:['umbF0'],tint:'lady'},
  granny:{R:F,wear:['beizi',{seed:6}],head:['low','of'],carry:['cane'],grip:'R',walk:'oldF',stand:['oldFidle'],tint:'elder',old:1,sc:[.93,.97]},
  boy:{R:K,wear:['kid',{}],head:['tufts','k'],walk:'kid',stand:['kididle','kidjump'],tint:'kid',sc:[.88,1.12]},
  lass:{R:K,wear:['kid',{skirt:1}],head:['twin','k2'],walk:'kid',stand:['kididle'],tint:'kid',sc:[.92,1.12]},
  boatman:{R:M,wear:['work',{seed:2.4,roll:1,legs:'bare'}],head:['douli','m2','goat'],carry:['oar'],grip:'RL',walk:'row',stand:['row'],tint:'work'},
  capeman:{R:M,wear:['work',{seed:3.4}],cape:1,head:['douli','o2','long'],carry:['oar'],grip:'RL',walk:'row',stand:['row'],tint:'work',old:1},
  punter:{R:M,wear:['work',{seed:1.2,bare:1,legs:'bare'}],head:['jin','m4'],carry:['pole2'],grip:'RL',walk:'punt',stand:['punt'],tint:'work'},
  sitter:{R:M,wear:['robe',{seed:2.6,amp:.012}],head:['wrapbun','m3','goat'],carry:['stool'],walk:'sit',stand:['sit'],tint:'town'},
  sitwife:{R:F,wear:['apron',{seed:4}],head:['low','f5'],carry:['stool'],walk:'sitF',stand:['sitF'],tint:'wife'},
  bearer:{R:M,wear:['work',{seed:2.6,roll:1}],head:['jin','m2'],grip:'R',walk:'bear',stand:['bear'],tint:'work'}
};
function*buildG(key,L){ // yields between the parts so that the work can be spread over frames
  const A=ARCH[key],B=new MB(),R=A.R,wo=Object.assign({},A.wear[1],{hand:A.grip||'open'}),fc=FACES[A.head[1]];if(fc)yield*NF.fieldG(fc.nf,ownOf(fc));
  WEAR[A.wear[0]](B,R,L,wo);if(A.cape)cape(B,R,L);yield;HEAD[A.head[0]](B,R,L,A.head[1],A.head[2]);if(A.carry){yield;CARRY[A.carry[0]](B,R,L,A.carry[1]);}return B;
}
const build=(key,L)=>{const g=buildG(key,L);let r;do r=g.next();while(!r.done);return r.value;};
Object.assign(LIFE.fig,{ARCH,build,buildG,FACES,FU,FV,ownOf,headGrid,headSDF,faceInfo,frontZ,scalp,hairLine,LOCKS,WEAR,HEAD,CARRY,GOODS,HATS,gown,hang,basket,hair,head,bun,beard});
