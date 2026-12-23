// 99-qz-bworks.js — 舊場景碼轉換器：接住「色塊方盒」式生成碼（box / rod / blob / 四邊形 / 屋頂），依顏色與材質碼改成真材質構件。
//   青溪坊市（99-qz-market.js）用它：佈局與亂數不動，牆、木、石、瓦、紙窗、燈籠、布招改由 99-qz-bkit.js 繪製。
//   API: XX.qzMason(ox, oy, oz, scale) → E { box, rod, blob, q, tri, roof, wall, flush() }；各函式回傳 true 表示已接手（不要再畫舊的）
(()=>{
'use strict';
const XX=window.XX,KT=XX&&XX.qzKit,P=KT&&KT.parts;if(!P)return;const M=KT.M,TC=P.TC,hyp=Math.hypot,lerp=(a,b,t)=>a+(b-a)*t;
const near=(k,r,e)=>{const s=(k[0]+k[1]+k[2])/ (r[0]+r[1]+r[2]);return Math.abs(k[0]/ s-r[0])+Math.abs(k[1]/ s-r[1])+Math.abs(k[2]/ s-r[2])<e;},div=(k,r,g)=>k.map((v,i)=>v/ r[i]*(g||1));
const leafC=k=>k[1]>k[0]*1.12&&k[2]<k[1]*.75;
function matOf(k,m){if(leafC(k)&&m!==2)return[M.LEAF,[k[0]*.86,k[1]*.86,k[2]*.70],0]; // → [材質, 倍率, 燈光]
  if(m===2)return k[2]<.3&&k[1]>.5?[M.GLOW,[1,.62,.30],0]:k[0]<.4?[M.PAPER,[.6,.58,.5],0]:[M.PAPER,[1,1,1],.85];
  if(m===4||near(k,[.18,.23,.24],.10)&&k[1]<.32)return[M.RIB,[.9,.92,.94],0];if(m===5||near(k,[.88,.86,.77],.10)&&k[0]>.6)return[M.PLASTER,[1.02,1,.96],0];
  const mx=Math.max(...k),mn=Math.min(...k);if(m===3||m===6||(mx-mn)/ mx<.18)return mx<.3?[M.IRON,[1,1,1],0]:[M.STONE,div(k,[.56,.56,.49]),0];
  if(k[1]/ k[0]<.42)return[M.LACQ,div(k,[.49,.18,.11]),0];if(k[0]>k[1]&&k[1]>k[2]&&k[1]/ k[0]<.76)return[M.WOOD,div(k,[.32,.20,.13],.84).map(v=>Math.min(v,1.7)),0];return[M.CLOTH,k.map(v=>v*1.35),0];
}
XX.qzMason=function(ox,oy,oz,sc){
  const L=[],big=[],put=(o,x,z)=>{o.x=x;o.z=z;L.push(o);return true;},S=p=>p.map(v=>v*sc);let base=.19*sc,off=null;const at=p=>off?[p[0]+off[0],p[1]+off[1],p[2]+off[2]]:p;
  const E={set off(v){off=v;},get off(){return off;},leafy:()=>false,
    box(x,y,z,w,h,d,k,m){[x,y,z]=at([x,y,z]);if(m===1){for(let i=0;i<8;i++)big.push({x:x*sc,z:(z+d*((i+.5)/ 8-.5))*sc,fn(b,lod){b.mat(M.POND,[.078,.112,.088]);b.box(x*sc,y*sc,(z+d*((i+.5)/ 8-.5))*sc,w*sc,h*sc,d*sc/ 8,{skip:55});}});return true;}return put({t:0,a:S([x,y,z,w,h,d]),q:matOf(k,m),m,s:Math.max(w,h,d)*sc,s2:[w,h,d].sort((a,b)=>a-b)[1]*sc},x*sc,z*sc);},
    rod(a,b,r,s,k,n){a=at(a);b=at(b);const q=matOf(k,0);if(n>=8&&r>.1&&q[0]!==M.STONE&&q[0]!==M.LACQ)q[0]=q[0]===M.WOOD&&r<.22?M.WOOD:M.CERAMIC,q[1]=q[0]===M.CERAMIC?k.map(v=>v*1.1):q[1];return put({t:1,a:S(a),b:S(b),r:r*sc,r1:s*sc,n,q,s:hyp(a[0]-b[0],a[1]-b[1],a[2]-b[2])*sc,s2:r*2*sc},a[0]*sc,a[2]*sc);},
    blob(x,y,z,a,b,d,k){[x,y,z]=at([x,y,z]);const hot=k[0]>.7&&k[1]<.5&&k[2]<.2&&b>a;const lf=leafC(k);return put({t:2,a:S([x,y,z,a,b,d]),hot,lf,q:lf?matOf(k,0):hot?[M.GLOW,[1,k[1]+.12,.22],0]:[M.CERAMIC,k,0],s:a*2*sc,s2:a*2*sc},x*sc,z*sc);},
    banner(x,y,z,h,k){big.push({x:x*sc,z:z*sc,fn(b,lod){const q=P.hash(x*3,z*7),m=(k[0]+k[1]+k[2])/ 3;b.push(x*sc,y*sc,z*sc,Math.PI/ 2);P.banner(b,lod,0,0,0,.50*sc,h*sc*1.12,k.map(v=>v*.78+m*.34),[0,1,3,4,7,2,30][(q*7)|0]);b.pop();}});return true;},
    q(a,b,c,d,k,m){if(m===1)return false;const p=[a,b,c,d].map(v=>S(at(v)));return put({t:3,p,q:matOf(k,m),m,s:9,s2:9},p[0][0],p[0][2]);},
    tri(a,b,c,k,m){return E.q(a,b,c,c,k,m);},
    roof(x,z,w,d,y,h){big.push({x:x*sc,z:z*sc,fn(b,lod){const hd=d*sc/ 2,H=h*sc,ov=.42*sc,t=ov/ (hd+ov);b.push(x*sc,y*sc,z*sc);P.roof(b,lod,{kind:'gable',hw:w*sc/ 2,hd,ov,ovx:.40*sc,cy:H*(.36*t+.64*Math.pow(t,1.75))-.14,rh:H,wood:TC.dark,sd:(P.hash(x,z)*255)|0,gable:{m:M.PLASTER,c:[1.02,1,.96]},tint:[.92,.94,.96]});b.pop();}});return true;},
    wall(x0,z0,x1,z1){const l=hyp(x1-x0,z1-z0)*sc,n=Math.max(1,Math.round(l/ 9)),g=l/ n,yw=Math.atan2(x1-x0,z1-z0)-Math.PI/ 2;for(let i=0;i<n;i++){const t=(i+.5)/ n;big.push({x:lerp(x0,x1,t)*sc,z:lerp(z0,z1,t)*sc,fn(b,lod){b.push(lerp(x0,x1,t)*sc,0,lerp(z0,z1,t)*sc,yw);P.gardenWall(b,lod,g,1.45*sc,[1.02,1,.96],0,i);b.pop();}});}return true;},
    // 垂柳：斜幹、九枝上揚外傾，枝上垂下細條，葉為對生窄菱片（隨風）
    willow(x,z,h){big.push({x:x*sc,z:z*sc,fn(b,lod){
      const r=P.rng(P.hash(x,z)),L=lod===0,T=[(x+.26)*sc,h*sc,(z+.1)*sc];b.mat(M.BARK,[1.0,.94,.84]);b.pole([x*sc,0,z*sc],[(x+.16)*sc,h*.55*sc,(z+.02)*sc],.23*sc,.17*sc,L?12:6,0);b.pole([(x+.16)*sc,h*.55*sc,(z+.02)*sc],T,.17*sc,.12*sc,L?12:6,0);if(lod===3)return;
      const N=L?11:lod===1?10:7,S=L?25:lod===1?17:13,nl=L?17:lod===1?8:0;for(let i=0;i<N;i++){const a=i/ N*6.283+r()*.5,R=(1.1+r()*1.25)*sc,up=(.75+r()*.9)*sc,pt=t=>[T[0]+Math.cos(a)*R*t,T[1]-.35*sc*(1-t)+up*Math.sin(t*2.0),T[2]+Math.sin(a)*R*t];b.mat(M.BARK,[.9,.86,.76]);let p0=pt(0);for(let j=1;j<=(L?5:2);j++){const p=pt(j/ (L?5:2));b.pole(p0,p,.075*(1.1-(j-1)/ 5)*sc,.075*(1.1-j/ 5)*sc*.9,L?6:4,0);p0=p;}
        for(let s=0;s<S;s++){const t=.22+.78*Math.sqrt((s+r())/ S),c=pt(t),q=a+(r()-.5)*2.6,o=r()*.62*sc,X=c[0]+Math.cos(q)*o,Z=c[2]+Math.sin(q)*o,Y=c[1]+.1+r()*.12,len=Math.min((1.0+r()*1.5)*sc,Y-2.35),k=.75+r()*.5,fx=Math.cos(q),fz=Math.sin(q),g=s/ S;b.mat(M.LEAF,[.235*k,.345*k,.085*k]);
          if(!nl){b.sheet((u,v)=>[X+(u-.5)*.26*-fz*(1-v*.6),Y-v*len,Z+(u-.5)*.26*fx*(1-v*.6)],1,1,1,1,(u,v)=>v*.3,()=>.6+.4*g);continue;}
          if(L)b.sheet((u,v)=>[X+(u-.5)*.007,Y-v*len,Z+(u-.5)*.007],1,2,1,1,(u,v)=>v*.35);for(let l=0;l<nl;l++){const v=(l+.4)/ nl,y=Y-v*len,w=L?.10+r()*.06:.19,e=q+l*2.4,cx=Math.cos(e),cz=Math.sin(e),wd=L?.024:.055,y1=y-w*1.25;b.aux(v*.35*255);b.face([X,y,Z],[X+cx*w*.5-cz*wd,(y+y1)/ 2,Z+cz*w*.5+cx*wd],[X+cx*w,y1,Z+cz*w],[X+cx*w*.5+cz*wd,(y+y1)/ 2,Z+cz*w*.5-cx*wd],0,0,0,.55+.45*Math.min(1,g+v*.5));}}}}});return true;},
    add(x,z,fn){big.push({x:x*sc,z:z*sc,fn});return true;},
    flush(){
      const C=new Map(),nx=o=>Math.floor(o.x/ 8)*4096+Math.floor(o.z/ 8);for(const o of L){const k=nx(o);(C.get(k)||C.set(k,[]).get(k)).push(o);}
      for(const[,A]of C){const ck=[0,2,3,5,6,3][(P.hash(A[0].x,A[0].z)*6)|0];for(const o of A)if((o.t===2&&o.hot||o.t===0&&o.q[0]===M.GLOW&&o.a[4]>.2*sc&&o.a[3]<.5*sc)&&KT.lamp)KT.lamp({x:ox+o.a[0],y:oy+o.a[1],z:oz+o.a[2],R:5.2,k:.9,h:.18,ck});KT.add({x:ox+A[0].x,z:oz+A[0].z,k:'mason',ck,fn(b,lod){b.push(ox,oy,oz);for(const o of A)one(b,lod,o);b.pop();}});}
      for(const g of big)KT.add({x:ox+g.x,z:oz+g.z,k:'mason',fn(b,lod){b.push(ox,oy,oz);g.fn(b,lod);b.pop();}});return L.length+big.length;
    }};
  function pick(b,o,vertical,w){const q=o.q;let id=q[0];if(id===M.STONE&&w>1.2){b.mat(vertical?M.ASHLAR:M.FLAG,q[1]).aux(vertical?2:0);return;}b.mat(id,q[1],id===M.GLOW?.85:1);if(id===M.PLASTER)b.aux(56);}
  function one(b,lod,o){
    if(lod>=2&&(o.s<.5||o.s2<(lod===3?.10:.13))||lod===1&&o.s<.1)return;const a=o.a;b.seed(((Math.abs(a?a[0]:o.p[0][0])*37+Math.abs(a?a[2]:o.p[0][2])*91)|0)&255);const sW=o.q[0]===M.PLASTER?(Math.floor(o.x/ 9)*37+Math.floor(o.z/ 9)*91)&255:-1;if(sW>=0)b.seed(sW);b.lamp(o.q[2]);
    if(o.t===0){const[x,y,z,w,h,d]=a,wall=o.q[0]===M.PLASTER,lan=o.q[0]===M.GLOW&&h>.2*sc&&w<.5*sc;pick(b,o,h>.22,Math.max(w,d));b.seed(sW>=0?sW:((Math.abs(x)*37+Math.abs(z)*91+y*17)|0)&255);if(lan)b.mat(M.PAPER,[1.10,1.02,.84]).lamp(.95);   // 方燈：白日是舊紙，入夜才亮
     
      if(o.q[0]===M.RIB){b.mat(M.ROOF,o.q[1]);b.box(x,y,z,w,h,d,{skip:0});}else b.box(x,y,z,w,h,d,{ch:wall?0:Math.min(.018,Math.min(w,h,d)*.22),skip:0,v0:lan?.5:wall||h>.22?y-base:0,a0:wall?.86:.9,a1:wall?.72:1});if(lod<2&&lan){b.lamp(0).mat(M.WOOD,[.26,.23,.21]);b.tbox(x,y+h+.055*sc,z,w*1.75,w*.42,d*1.75,d*.42,.085*sc);b.box(x,y+h+.135*sc,z,w*.26,.045*sc,d*.26,{ch:.006});b.mat(M.WOOD,[.55,.45,.38]);const e=.022*sc;for(const i of[-1,1])for(const j of[-1,1])b.box(x+i*w/ 2,y-.01,z+j*d/ 2,e*1.5,h+.02,e*1.5,{ch:.005});for(const t of[0,.5,1])for(const i of[-1,1]){b.box(x,y+(h-e)*t,z+i*d/ 2,w,e,e,{ch:.004});b.box(x+i*w/ 2,y+(h-e)*t,z,e,e,d,{ch:.004});}for(const i of[-1,1]){b.box(x+i*w*.17,y,z,e*.7,h,d+e*.8,{ch:.003});b.box(x,y,z+i*d*.17,w+e*.8,h,e*.7,{ch:.003});}}if(o.q[0]===M.PAPER&&lod===0){ /* 紙窗：格心已由原碼的木條畫出 */ }}
    else if(o.t===1){pick(b,o,1,0);b.pole(a,o.b,o.r,o.r1,lod===0?o.r>.1?12:o.r>.03?8:5:o.r>.1?7:4,3);}
    else if(o.t===2){if(o.hot){P.lantern(b,lod,a[0],a[1],a[2],a[3]*1.05,o.q[1],{noCord:1});}else if(o.lf&&lod<3&&(lod<2||a[3]>.5))P.foliage(b,lod,a,o.q[1]);else{pick(b,o,1,0);b.lump(a[0],a[1],a[2],a[3],a[4],a[5],lod===0?12:7,lod===0?7:4,0,()=>.5);}}
    else{const[A,B,C,D]=o.p,ux=C[0]-A[0],uy=C[1]-A[1],uz=C[2]-A[2],vx=(D[0]===C[0]&&D[1]===C[1]&&D[2]===C[2]?B[0]:D[0])-B[0]||B[0]-A[0],vy=D===C?B[1]-A[1]:D[1]-B[1],vz=D===C?B[2]-A[2]:D[2]-B[2];let nX=uy*vz-uz*vy,nY=uz*vx-ux*vz,nZ=ux*vy-uy*vx;let l=hyp(nX,nY,nZ);if(l<1e-7)return;nX/=l;nY/=l;nZ/=l;if(nY<-.2&&o.q[0]===M.RIB){nX=-nX;nY=-nY;nZ=-nZ;}
      let hx=nZ,hz=-nX;l=hyp(hx,hz);if(l<.05){hx=1;hz=0;}else{hx/=l;hz/=l;}const sx=nY*hz-0*nZ,sy=nZ*hx-nX*hz,sz=0*nX-nY*hx,tile=o.q[0]===M.RIB;pick(b,o,Math.abs(nY)<.6,l>.05?2:2);if(tile)b.mat(M.ROOF,o.q[1]);
      const i=b.nv;b.need(4,6);for(const p of o.p){const u=p[0]*hx+p[2]*hz,v=Math.abs(nY)<.6&&!tile?p[1]-base:p[0]*sx+p[1]*sy+p[2]*sz;b.V(p[0],p[1],p[2],nX,nY,nZ,hx,0,hz,tile?u/ .27:u,tile?Math.abs(v):v,1);}b.Q(i,i+1,i+2,i+3);}
    b.lamp(0);
  }
  return E;
};
})();
