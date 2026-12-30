// 99-qz-bsword.js — 試劍台（青州天道演武島）的大場面：太極擂台、環形看台與廊閣、三層論劍閣、山背巨劍、五間石牌樓、盤龍華表、戰鼓、旌旗與火鼎。
//   中央半徑 23 m 完全平坦（決鬥、劇情站位、行走高度照舊），所有高物都在圈外。由 99-saga-2-build.js 在 arch 建造期呼叫。
//   API: XX.qzSites.sword(x, y, z, yaw)。本地 +z 朝來路（牌樓），-z 靠山（論劍閣）。
(()=>{
'use strict';
const XX=window.XX,KT=XX&&XX.qzKit,P=KT&&KT.parts;if(!P||!XX.qzSites)return;
const M=KT.M,TC=P.TC,PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos,hyp=Math.hypot,lerp=(a,b,t)=>a+(b-a)*t;
const WORD=KT.WORDS.push('試劍台')-1;
// 配色與字：宗門主題（99-qz-bt-sects.js）換一套 CL，零件照用。m／m2 柱與額枋的材質
const BASE={st:[1.04,1.03,1.0],lt:[1.16,1.15,1.10],dk:[.60,.62,.66],tile:[.52,.66,.70],ridge:[1.0,.92,.66],gold:[1.55,1.30,.72],flag:[.62,.09,.07],red:TC.red,green:TC.green,m:M.LACQ,m2:M.LACQ,word:WORD,steel:[.62,.68,.76],glow:[.45,.75,1]};
let CL=BASE;
let X=0,Y=0,Z=0,C=1,S=0,YW=0;
const put=(lx,lz,ly,fn,k)=>{const x=X+lx*C+lz*S,z=Z-lx*S+lz*C,y=Y,w=YW,cl=CL;KT.add({x,z,k:k||'sword',fn(b,lod){CL=cl;b.push(x,y,z,w+(ly||0));fn(b,lod);b.pop();}});};
const lamp=(lx,y,lz,o)=>KT.lamp(Object.assign({x:X+lx*C+lz*S,y:Y+y,z:Z-lx*S+lz*C,R:9,k:1,h:1.1,c:[1,.56,.24],ck:7},o));

// 石欄：(x0,z0)→(x1,z1)，望柱蓮頭、尋杖、華版
function srail(b,lod,x0,z0,x1,z1,y){
  const L=hyp(x1-x0,z1-z0),n=Math.max(1,Math.round(L/ 2)),d=L/ n;b.push(x0,y,z0,Math.atan2(x1-x0,z1-z0)-PI/ 2);b.mat(M.STONE,CL.lt);
  if(lod>=2){b.box(L/ 2,0,0,L,1.0,.16);if(lod===2)for(let i=0;i<=n;i++)b.box(i*d,0,0,.24,1.35,.24);b.pop();return;}
  for(let i=0;i<=n;i++){b.seed(i*37);b.box(i*d,-.05,0,.24,1.15,.24,{ch:.025});b.lathe(i*d,1.10,0,lod?[[.10,0],[.15,.12],[0,.34]]:[[.09,0],[.13,.03],[.08,.07],[.15,.13],[.16,.21],[.10,.29],[0,.36]],lod?6:12);}
  b.box(L/ 2,.88,0,L,.13,.17,{ch:.035,skip:0});b.box(L/ 2,0,0,L,.14,.20,{ch:.02,skip:0});b.box(L/ 2,.14,0,L,.52,.08,{skip:12});
  if(!lod)for(let i=0;i<n;i++){const cx=(i+.5)*d;for(const f of[-1,1]){b.tbox(cx,.66,0,.18,.08,.30,.12,.22,{skip:12});for(const h of[.18,.60])b.box(cx,h,f*.045,d-.4,.03,.02,{skip:0});b.lathe(cx,.40,f*.04,[[0,-.12],[.13,-.06],[.17,0],[.13,.06],[0,.12]],10,.9,.18);}}
  b.pop();
}
// 飾帶：石座上下起線與卷草
function band(b,lod,L,y,h,z){if(lod>1)return;b.mat(M.STONE,CL.dk);b.box(0,y,z+.01,L,h,.03,{skip:0});b.mat(M.STONE,CL.lt);for(const e of[y-.05,y+h])b.box(0,e,z+.03,L,.06,.08,{ch:.02,skip:0});if(lod)return;const n=Math.round(L/ 1.1);for(let i=0;i<n;i++){const cx=-L/ 2+(i+.5)*L/ n;b.lathe(cx,y+h/ 2,z+.03,[[0,-h*.34],[h*.30,-h*.16],[h*.36,0],[h*.30,h*.16],[0,h*.34]],12,.9,.16);}}

// ---- 地坪：太極擂台外再砌兩圈，一條御道通牌樓 ----
function floor(){
  put(0,0,0,(b,lod)=>{const F=P.floor,n=lod<2?72:32,f=lod<2;b.push(0,.045,0);F.arena(b,lod,13.6);
    const y=.012,W=[.92,.92,.90],D=[.66,.68,.70];
    for(const[r0,r1,c,m]of[[14.02,15.2,D,M.STONE],[15.2,17.9,W,M.FLAG],[17.9,20.6,W.map(v=>v*.93),M.FLAG],[20.6,21.5,D,M.STONE],[21.5,24.2,W,M.FLAG],[24.2,26.2,W.map(v=>v*.9),M.FLAG]]){b.mat(m,c).aux(0);b.seed(r0*9|0);F.ring(b,r0,r1,y,n);}
    if(lod===3){b.pop();return;}
    b.mat(M.BRONZE,CL.gold);for(const r of[14.1,15.1,20.7,21.4])F.ring(b,r,r+.09,y+.012,n);
    for(let k=0;k<24;k++){const a=k/ 24*TAU,L=k%3?1.1:2.4;b.push(sin(a)*19.25,0,cos(a)*19.25,a);b.mat(M.STONE,k%3?CL.dk:CL.lt);b.box(0,y,0,k%3?.16:.5,.022,L*1.6,{});if(!(k%3)){b.mat(M.BRONZE,CL.gold);b.box(0,y+.02,0,.12,.012,L*1.3,{});}b.pop();}
    if(f){b.mat(M.STONE,CL.lt);for(const r of[14.02,15.2,20.6,21.5,26.2])F.bead(b,r,y,.07,.028,n);F.scroll(b,14.65,y,44,.26,.06,.028,lod?6:10);F.petals(b,20.72,21.4,y,64,.05,.022,lod?4:8);}
    b.pop();});
  put(0,34,0,(b,lod)=>{b.mat(M.FLAG,[.95,.95,.92]).aux(0);b.box(0,-.4,0,9.4,.455,17);if(lod>2)return;for(const s of[-1,1]){b.mat(M.STONE,CL.dk);b.box(s*4.9,-.4,0,.5,.50,17,{ch:.03});}b.mat(M.STONE,CL.lt);b.box(0,.05,0,2.0,.03,17);if(lod<2)for(let i=0;i<7;i++){b.push(0,.08,-6.9+i*2.3);b.mat(M.STONE,CL.dk);P.floor.ring(b,.42,.52,.012,20);b.mat(M.STONE,CL.lt);P.floor.petals(b,.12,.86,0,8,.05,.03,6);b.pop();}});
}

// ---- 看台：左右各五段，八級，頂上廊閣 ----
const R0=27.2,TR=1.22,TH=.44,NT=8,RT0=R0+NT*TR,TOP=NT*TH,HA=.1745;            // 每段 20°
function stand(side,k){
  const am=side*(PI/ 2)+(k-2)*HA*2,big=k===2,rm=33;
  put(sin(am)*rm,cos(am)*rm,am,(b,lod)=>{                                        // 本地原點在段中央；回到擂台中心要退 rm
    b.push(0,0,-rm);const n=lod===0?6:lod===1?4:3,pt=(i,r)=>{const a=lerp(-HA,HA,i/ n);return[sin(a)*r,cos(a)*r];};
    const arc=(r,y0,y1,m,c)=>{b.mat(m,c).aux(0);for(let i=0;i<n;i++){const p=pt(i,r),q=pt(i+1,r);b.face([p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]]);}};
    const flat=(r0,r1,y,m,c)=>{b.mat(m,c).aux(0);for(let i=0;i<n;i++){const p=pt(i,r0),q=pt(i+1,r0),s=pt(i+1,r1),t=pt(i,r1);b.face([p[0],y,p[1]],[q[0],y,q[1]],[s[0],y,s[1]],[t[0],y,t[1]]);}};
    for(let j=0;j<NT;j++){const r=R0+j*TR,y=TH*(j+1);b.seed(j*17+k*5);arc(r,j?y-TH:-1.2,y,M.ASHLAR,j&1?CL.st:[.94,.94,.92]);flat(r,r+TR,y,M.FLAG,j&1?[1,1,.97]:[.90,.90,.88]);
      if(lod<2){b.mat(M.STONE,CL.lt);for(let i=0;i<n;i++){const p=pt(i,r+.05),q=pt(i+1,r+.05);b.beam([p[0],y-.03,p[1]],[q[0],y-.03,q[1]],.16,.09,{noCap:1});}
        if(j){b.mat(CL.m,CL.red);for(let i=0;i<n;i++){const p=pt(i+.05,r+.62),q=pt(i+.95,r+.62);b.beam([p[0],y+.05,p[1]],[q[0],y+.05,q[1]],.44,.09);}}}}
    // 段界：斜垂帶把八級收成一道，頭上蹲一只石鼓
    for(const e of k===4?[-1,1]:[-1]){const A=e*HA,rr=(r,y)=>[sin(A)*r,y,cos(A)*r];b.mat(M.STONE,CL.lt);b.beam(rr(R0-.5,.35),rr(RT0,TOP+.42),.62,.5);b.mat(M.ASHLAR,CL.st);b.beam(rr(R0-.3,-.3),rr(RT0,TOP-.3),.5,1.0);const p=rr(R0-.7,0);b.mat(M.STONE,CL.lt);b.box(p[0],-.4,p[2],.9,1.35,.9,{ch:.05});if(lod<2)b.lathe(p[0],.95,p[2],[[.34,0],[.44,.12],[.46,.3],[.40,.46],[.2,.56],[0,.6]],12);}
    // 端牆
    if(k===0||k===4){const A=(k?1:-1)*HA;b.mat(M.ASHLAR,CL.st);for(let j=0;j<NT;j++){const a=R0+j*TR,q=a+TR,y=TH*(j+1);b.face([sin(A)*a,-1.2,cos(A)*a],[sin(A)*q,-1.2,cos(A)*q],[sin(A)*q,y,cos(A)*q],[sin(A)*a,y,cos(A)*a]);}const q=RT0+5;b.face([sin(A)*RT0,-1.2,cos(A)*RT0],[sin(A)*q,-1.2,cos(A)*q],[sin(A)*q,TOP,cos(A)*q],[sin(A)*RT0,TOP,cos(A)*RT0]);}
    // 廊台
    flat(RT0,RT0+5,TOP,M.FLAG,[.92,.90,.86]);arc(RT0+5,-3,TOP,M.ASHLAR,[.86,.86,.86]);
    b.pop();b.push(0,TOP,RT0+2.5-rm);
    const hw=big?5.0:6.0,h=big?5.4:3.9,zf=-1.95,zb=1.95,cols=big?4:5;
    for(let i=0;i<cols;i++){const x=lerp(-hw,hw,i/ (cols-1));P.column(b,lod,x,0,zf,h,.23,CL.red,{m:CL.m});P.column(b,lod,x,0,zb,h,.23,CL.red,{m:CL.m});}
    b.mat(CL.m2,CL.green);for(const z of[zf,zb])b.box(0,h-.55,z,hw*2+.5,.5,.3,{ch:.03,skip:0});b.mat(CL.m,CL.red);b.box(0,0,zb+.05,hw*2,h-.4,.12);
    if(lod<2){for(let i=0;i<cols-1;i++){const x0=lerp(-hw,hw,i/ (cols-1))+.35,w=hw*2/ (cols-1)-.7;b.push(0,0,zb-.03,PI);P.lattice(b,lod,-x0-w,1.1,0,w,h-2.1,(i&1)+1,CL.red,.75,{m:CL.m});b.pop();}
      for(let i=0;i<=cols*2-2;i++)P.dougong(b,lod,lerp(-hw,hw,i/ (cols*2-2)),h-.06,zf,.62,CL.green,PI);}
    P.roof(b,lod,big?{kind:'xie',hw,hd:1.95,ov:1.6,ovx:1.5,cy:h+.35,rh:3.4,up:1.0,rich:1,wood:CL.red,tint:CL.tile,rtint:CL.ridge,sd:k,tc:.5}:{kind:'gable',hw,hd:1.95,ov:1.3,ovx:.45,cy:h+.3,rh:2.2,rich:1,wood:CL.red,tint:CL.tile,rtint:CL.ridge,sd:k+side*3});
    for(const x of big?[-3.3,0,3.3]:[-4.5,-1.5,1.5,4.5])P.lantern(b,lod,x,h-1.25,zf-.35,.30,[1,.42,.20],{cord:.45});
    b.pop();b.push(0,TOP,RT0-rm+.12);srailArc(b,lod,big?5.2:5.9);b.pop();
  });
  const a=am;lamp(sin(a)*38.5,TOP+3.2,cos(a)*38.5,{R:9,k:.9,h:.9,ck:0});
}
const srailArc=(b,lod,hw)=>{for(const s of[-1,1])srail(b,lod,s<0?-hw:1.3,0,s<0?-1.3:hw,0,0);};

// ---- 旌旗：旗桿、紅旗金邊、旗角 ----
function flag(lx,lz,h,c,ly){put(lx,lz,ly||0,(b,lod)=>{
  b.mat(M.STONE,CL.lt);b.box(0,-.4,0,1.1,.95,1.1,{ch:.06});if(lod<2)b.lathe(0,.55,0,[[.48,0],[.50,.1],[.34,.2],[.20,.3],[0,.3]],12);b.mat(CL.m,CL.red);b.pole([0,.4,0],[0,h,0],.13,.08,lod<2?10:5,2);if(lod===3)return;
  b.mat(M.BRONZE,CL.gold);b.lathe(0,h-.05,0,[[.10,0],[.20,.10],[.12,.22],[.17,.34],[.06,.75],[0,1.0]],lod<2?10:5);b.mat(CL.m,CL.red);b.pole([-.1,h-.5,0],[2.15,h-.5,0],.05,.04,6,2);
  const W=1.9,H=h*.55,ph=lx*1.7+lz,nu=lod?3:8,nv=lod?5:14,g=(z,x0,x1,y0,y1)=>(s,t)=>{const x=lerp(x0,x1,s),v=lerp(y0,y1,t);return[.15+x*W,h-.52-v*H,z+(.02+.10*v)*W*sin(x*6+ph+v*2.4)];},sw=(y0,y1)=>(s,t)=>Math.pow(lerp(y0,y1,t),2)*.8;
  b.mat(M.CLOTH,c);b.sheet(g(0,0,1,0,1),nu,nv,W,H,sw(0,1));if(lod>1)return;b.mat(M.CLOTH,[.86,.62,.22]);for(const z of[.018,-.018]){b.sheet(g(z,0,.07,0,1),1,nv,.2,H,sw(0,1));b.sheet(g(z,.93,1,0,1),1,nv,.2,H,sw(0,1));b.sheet(g(z,0,1,.97,1),nu,1,W,.2,sw(.97,1));
    for(const[u,v,q]of[[.5,.2,.30],[.5,.42,.2],[.5,.62,.2]]){b.sheet((s,t)=>{const a=s*TAU,r=lerp(q*.72,q,t),x=u+cos(a)*r,y=v+sin(a)*r*W/ H;return g(z*1.2,x,x,y,y)(0,0);},lod?10:20,1,1,.1,sw(v,v));}}
});}
// ---- 盤龍華表 ----
function pillar(lx,lz,s,sd){put(lx,lz,Math.atan2(lx,lz),(b,lod)=>{
  const f=lod<2,L=lod===0,T=[1.12,1.11,1.08];b.mat(M.STONE,T);b.box(0,-.5,0,1.9*s,.5+.35*s,1.9*s,{ch:.06});b.box(0,.35*s,0,1.5*s,.35*s,1.5*s,{ch:.05});b.lathe(0,.7*s,0,[[.72*s,0],[.70*s,.1*s],[.52*s,.2*s],[.58*s,.32*s],[.42*s,.42*s]],f?20:8);b.pole([0,1.0*s,0],[0,7.8*s,0],.40*s,.33*s,f?20:8,2);
  if(f){b.mat(M.BRONZE,[1.35,1.2,.85]);let pv=null;const N=L?110:46;for(let i=0;i<=N;i++){const t=i/ N,q=t*TAU*3.3+sd,r=(.46-t*.06)*s,p=[cos(q)*r,(1.3+t*5.6)*s,sin(q)*r],w=(.115-.03*t+.02*sin(t*9))*s*Math.min(1,t*7+.15);if(pv)b.pole(pv,p,w,w,L?9:5,0);pv=p;if(L&&i%3===0)b.tri([p[0]*1.15,p[1]+.10*s,p[2]*1.15],[p[0]*1.2,p[1]-.03*s,p[2]*1.2],[p[0]*1.48,p[1]+.17*s,p[2]*1.48]);
      if(i&&i%(N/ 4|0)===0)for(const e of[-1,1]){const c=[p[0]*1.5-e*sin(q)*.3*s,p[1]-.22*s,p[2]*1.5+e*cos(q)*.3*s];b.pole(p,c,.055*s,.04*s,5,0);for(const g of[-1,0,1])b.pole(c,[c[0]*1.03-g*sin(q)*.1*s,c[1]-.14*s,c[2]*1.03+g*cos(q)*.1*s],.022*s,.006*s,4,0);}}
    const h=pv.map((v,i)=>i===1?v+.14*s:v*1.35),a=Math.atan2(h[0],h[2]);b.push(h[0],h[1],h[2],a);b.lump(0,0,0,.2*s,.17*s,.26*s,10,7,.1,P.rng(.31));b.box(0,-.10*s,.24*s,.20*s,.10*s,.30*s,{ch:.03});b.box(0,.02*s,.26*s,.24*s,.10*s,.32*s,{ch:.03});for(const e of[-1,1]){b.pole([e*.10*s,.12*s,-.05*s],[e*.24*s,.42*s,-.34*s],.035*s,.008*s,5,0);b.pole([e*.12*s,-.02*s,.4*s],[e*.42*s,.10*s,.62*s],.015*s,.004*s,4,0);}b.mat(M.GLOW,[1,.75,.35],.8);for(const e of[-1,1])b.lump(e*.11*s,.09*s,.18*s,.035*s,.03*s,.035*s,6,4,0,()=>.5);b.pop();
    b.mat(M.STONE,T);b.push(0,7.15*s,0);b.sheet((u,t)=>[lerp(-1.5,1.5,u)*s,(.18*sin(u*9)+(t-.5)*.42*(1-Math.abs(u-.5)))*s,(t-.5)*.05],14,2,2.5,.3);b.box(0,-.15*s,0,1.8*s,.30*s,.16*s,{ch:.05,skip:0});b.pop();}
  else if(lod===2){b.mat(M.BRONZE,[1.35,1.2,.85]);let pv=null;for(let i=0;i<=26;i++){const t=i/ 26,q=t*TAU*3.3+sd,r=(.46-t*.06)*s,p=[cos(q)*r,(1.3+t*5.6)*s,sin(q)*r];if(pv)b.pole(pv,p,.13*s,.13*s,4,0);pv=p;}b.box(pv[0]*1.3,pv[1],pv[2]*1.3,.4*s,.34*s,.4*s);b.mat(M.STONE,T);b.box(0,7.0*s,0,2.8*s,.36*s,.12*s);}
  b.mat(M.STONE,T);b.lathe(0,7.78*s,0,[[.36*s,0],[.70*s,.16*s],[.74*s,.28*s],[.46*s,.38*s],[.42*s,.55*s],[.48*s,.68*s],[0,.72*s]],f?16:7);P.brazier(b,lod,0,8.45*s,0,1.0*s);});
  lamp(lx,9.4*s,lz,{R:10,k:.8,h:1.5});}
// ---- 火鼎 ----
function fire(lx,lz,s){put(lx,lz,0,(b,lod)=>{b.mat(M.STONE,CL.st);b.box(0,-.4,0,1.5*s,.85,1.5*s,{ch:.05});b.tbox(0,.45,0,1.25*s,1.25*s,.8*s,.8*s,.55*s);b.box(0,.45+.55*s,0,1.1*s,.16,1.1*s,{ch:.04,skip:0});P.brazier(b,lod,0,.6+.55*s,0,1.35*s);});lamp(lx,2.7*s,lz,{R:11,k:1.15,h:1.7});}
// ---- 戰鼓亭 ----
function drum(lx,lz,ly,inside){put(lx,lz,ly,(b,lod)=>{const f=lod<2;b.mat(M.ASHLAR,CL.st).aux(1);b.box(0,-.8,0,7,2.0,6,{ch:.05});b.mat(M.STONE,CL.lt);b.box(0,1.15,0,7.3,.18,6.3,{ch:.05,skip:0});b.mat(M.FLAG,[.95,.95,.92]).aux(0);b.box(0,1.2,0,7,.15,6);
  for(let i=0;i<3;i++){b.mat(M.ASHLAR,CL.st);b.box(0,-.4,3.3+(2-i)*.42,2.6,.4+.33*(i+1),.44);}for(const s of[-1,1]){srail(b,lod,s<0?-3.4:1.5,2.95,s<0?-1.5:3.4,2.95,1.33);srail(b,lod,s*3.4,-2.95,s*3.4,2.95,1.33);}srail(b,lod,-3.4,-2.95,3.4,-2.95,1.33);
  for(const x of[-2.8,2.8])for(const z of[-2.3,2.3])P.column(b,lod,x,1.33,z,5.6,.25,CL.red,{m:CL.m});b.mat(CL.m2,CL.green);for(const s of[-1,1]){b.box(0,6.3,s*2.3,6.4,.5,.3,{ch:.03,skip:0});b.box(s*2.8,6.3,0,.3,.5,5,{ch:.03,skip:0});}if(f)for(const s of[-1,1])for(let i=0;i<5;i++)P.dougong(b,lod,-2.8+i*1.4,6.76,s*2.3,.62,CL.green,s>0?0:PI);
  P.roof(b,lod,{kind:'xie',hw:2.8,hd:2.3,ov:1.7,ovx:1.7,cy:7.2,rh:3.4,up:1.0,rich:1,wood:CL.red,tint:CL.tile,rtint:CL.ridge,sd:7,tc:.45});
  if(inside){inside(b,lod);return;}
  b.mat(CL.m,CL.red);for(const s of[-1,1]){b.beam([s*1.75,1.33,.8],[s*1.2,3.5,0],.24,.24);b.beam([s*1.75,1.33,-.8],[s*1.2,3.5,0],.24,.24);}b.push(0,3.75,0,0,PI/ 2);const n=lod===0?32:f?18:10,R=1.75;b.mat(M.LACQ,[1.2,.9,.8]);b.lathe(0,-1.25,0,[[R*.88,0],[R,.55],[R*1.06,1.25],[R,1.95],[R*.88,2.5]],n);b.mat(M.CERAMIC,[.86,.76,.58]);for(const s of[-1,1])b.lathe(0,s*1.25,0,s>0?[[R*.88,0],[R*.85,.05],[0,.05]]:[[0,-.05],[R*.85,-.05],[R*.88,0]],n);if(f){b.mat(M.BRONZE,CL.gold);for(const s of[-1,1])for(let i=0;i<(lod?14:28);i++){const a=i/ (lod?14:28)*TAU;b.lump(cos(a)*R*.93,s*1.12,sin(a)*R*.93,.06,.06,.06,6,4,0,()=>.5);}b.mat(CL.m,CL.red);for(const s of[-1,1])P.floor.ring(b,R*.36,R*.44,s*1.31,n);}b.pop();});}

// ---- 五間石牌樓 ----
function gate(gx=0,gz=42.5,gy=0,small){const gs=sin(gy),gc=cos(gy);put(gx,gz,gy,(b,lod)=>{const f=lod<2,xs=small?[-8.2,-3.7,3.7,8.2]:[-13.2,-8.4,-3.9,3.9,8.4,13.2],hs=small?[8.6,11.4,11.4,8.6]:[7.2,9.0,11.6,11.6,9.0,7.2],mid=small?1:2;
  xs.forEach((x,i)=>{const h=hs[i],r=.42+(h>11?.1:0);b.mat(M.STONE,CL.st);b.box(x,-.6,0,1.7,1.5,3.4,{ch:.07});b.box(x,.9,0,1.35,.5,2.7,{ch:.06});if(f)for(const e of[-1,1]){b.push(x,1.55,e*1.15,0,0,PI/ 2);b.lathe(0,-.24,0,[[.0,0],[.52,0],[.58,.12],[.58,.36],[.52,.48],[0,.48]],lod?10:20);b.pop();}
    b.mat(CL.m,CL.red);b.pole([x,1.3,0],[x,h,0],r,r*.9,f?16:7,2);b.mat(M.STONE,CL.lt);b.lathe(x,1.38,0,[[r*1.5,0],[r*1.55,.12],[r*1.1,.3]],f?16:7);b.mat(M.BRONZE,CL.gold);if(f)for(const y of[2.0,h-1.9])b.lathe(x,y,0,[[r*1.02,0],[r*1.1,.05],[r*1.1,.2],[r*1.0,.25]],16);});
  for(let i=0;i<xs.length-1;i++){const a=xs[i],c=xs[i+1],m=(a+c)/ 2,w=c-a,h=Math.min(hs[i],hs[i+1]);b.mat(CL.m2,CL.green);b.box(m,h-1.9,0,w,.55,.55,{ch:.04,skip:0});b.box(m,h-.55,0,w+.5,.6,.65,{ch:.04,skip:0});b.mat(CL.m,CL.red);b.box(m,h-1.36,0,w-.5,.84,.2,{skip:0});if(f){b.mat(M.BRONZE,CL.gold);const k=Math.max(3,Math.round(w/ 1.3));for(let q=0;q<k;q++)for(const s of[-1,1])b.lathe(a+(q+.5)*w/ k,h-.94,s*.11,[[0,-.26],[.24,-.12],[.3,0],[.24,.12],[0,.26]],12,1,.2);}
    if(f){const k=Math.round(w/ .95);for(let q=0;q<=k;q++)for(const s of[-1,1])P.dougong(b,lod,a+q*w/ k,h+.04,s*.12,.85,CL.green,s>0?0:PI);}
    b.push(m,0,0);P.roof(b,lod,{kind:'xie',hw:w/ 2-.1,hd:.7,ov:1.5,ovx:i===mid?1.3:.75,cy:h+.62,rh:i===mid?3.0:2.2,up:i===mid?1.1:.7,rich:1,wood:CL.red,tint:CL.tile,rtint:CL.ridge,sd:40+i,tc:.5});b.pop();}
  for(const s of[0,PI]){b.push(0,0,0,s);P.textBoard(b,lod,0,7.75,.42,5.0,1.85,CL.word,TC.dark,1,{fc:CL.gold});b.pop();}
  b.mat(CL.m,CL.red);for(const s of[-1,1])P.lantern(b,lod,s*3.05,8.6,0,.40,[1,.42,.2],{cord:.6});});
  for(const s of[-1,1])lamp(gx+s*3.05*gc,8.6,gz-s*3.05*gs,{R:12,k:1,h:1.6,ck:0});}

// ---- 論劍閣：三層石臺、三重簷 ----
const HZ=-41.8;
function hall(){
  const TS=[[22,-28.2],[19.2,-30.2],[16.8,-32.2]],TZ=-52,E=1.3;
  put(0,-39,0,(b,lod)=>{b.push(0,0,39);TS.forEach(([w,z],i)=>{const y=i*E,d=z-TZ;b.mat(M.ASHLAR,i&1?CL.st:[.94,.94,.93]).aux(1);b.box(0,y-(i?0:2),(z+TZ)/ 2,w*2,E+(i?0:2)-.12,d);b.mat(M.STONE,CL.lt);b.box(0,y+E-.16,(z+TZ)/ 2,w*2+.34,.17,d+.34,{ch:.05,skip:0});b.mat(M.FLAG,[.95,.95,.92]).aux(0);b.box(0,y+E-.02,(z+TZ)/ 2,w*2-.1,.03,d-.1);
      b.push(0,0,z);band(b,lod,w*2-.6,y+.34,.5,0);b.pop();
      for(const s of[-1,1]){srail(b,lod,s<0?-w+.2:5.6,z-.2,s<0?-5.6:w-.2,z-.2,y+E);srail(b,lod,s*(w-.2),TZ+.4,s*(w-.2),z-.2,y+E);
        if(lod<2)for(let q=0;q<7;q++){const x=s*(6.4+q*(w-7)/ 6.2);b.mat(M.STONE,CL.lt);b.box(x,y+E-.42,z+.28,.26,.26,.7,{ch:.05,skip:0});b.tbox(x,y+E-.38,z+.72,.30,.34,.16,.2,.26,{skip:0});}}});
    // 大台階：13 級，中間一塊雲龍御路
    for(let i=0;i<13;i++){const z1=-26.2-i*.46,y=.3*(i+1);for(const s of[-1,1]){b.mat(M.STONE,i&1?CL.st:CL.lt);b.box(s*3.2,lod===3||!i?-.5:y-.36,(z1-32.6)/ 2,4.2,lod===3||!i?y+.5:.36,Math.abs(z1+32.6),{ch:.025});}}
    b.mat(M.STONE,CL.dk);b.beam([0,.14,-26.0],[0,3.98,-32.4],2.2,.5);for(const s of[-1,1]){b.mat(M.STONE,CL.lt);b.beam([s*1.12,.3,-26.0],[s*1.12,4.1,-32.4],.24,.5);b.beam([s*5.45,.55,-25.9],[s*5.45,4.4,-32.4],.5,.75);b.box(s*5.45,-.4,-25.7,.9,1.9,.9,{ch:.05});if(lod<2)b.lathe(s*5.45,1.5,-25.7,[[.3,0],[.46,.14],[.46,.34],[.3,.5],[0,.6]],14);}
    if(lod<2){const g=t=>[lerp(.52,4.32,t),lerp(-26.3,-32.1,t)];b.mat(M.STONE,CL.lt);for(const e of[-1,1]){let pv=null;const N=lod?26:64;for(let i=0;i<=N;i++){const t=i/ N,q=g(t),p=[e*(.42+.30*sin(t*TAU*2.5)),q[0]-.08,q[1]];if(pv)b.pole(pv,p,.09,.09,6,0);pv=p;}b.lump(pv[0],pv[1]+.05,pv[2],.2,.14,.26,8,6,.1,P.rng(.4));}for(let i=0;i<9;i++){const q=g((i+.5)/ 9);b.lump(0,q[0]-.13,q[1],.22,.12,.22,10,5,0,()=>.5);}}
    b.pop();},'swordbase');
  put(0,HZ,0,(b,lod)=>{const y0=3.9,f=lod<2;
    // 一層：迴廊大殿
    const lx=[-14,-10.4,-6.8,-2.9,2.9,6.8,10.4,14];for(const x of lx)for(const z of[6.8,-6.8])P.column(b,lod,x,y0,z,5.6,.36,CL.red,{m:CL.m});for(const s of[-1,1])for(const z of[-2.6,2.6])P.column(b,lod,s*14,y0,z,5.6,.36,CL.red,{m:CL.m});
    b.mat(CL.m,CL.red);b.box(0,y0,-.2,24.4,5.6,8.8);b.mat(CL.m2,CL.green);for(const s of[-1,1]){b.box(0,y0+4.75,s*6.8,28.6,.75,.42,{ch:.04,skip:0});b.box(s*14,y0+4.75,0,.42,.75,13.8,{ch:.04,skip:0});}
    const doors=(z,y,h,x0,x1,n,lit)=>{const w=(x1-x0)/ n;for(let i=0;i<n;i++)P.leaf(b,lod,x0+i*w+.04,y,z,w-.08,h,(i&1)+1,CL.red,lit,{m:CL.m});};
    if(lod<3){for(let i=0;i<7;i++){const a=Math.max(lx[i],-12.1)+.3,c=Math.min(lx[i+1],12.1)-.3;if(c-a>1)doors(4.24,y0+.1,4.4,a,c,Math.max(2,Math.round((c-a)/ 1.05)),.9);}}
    if(f)for(const s of[-1,1]){for(let i=0;i<=22;i++)P.dougong(b,lod,-14+i*28/ 22,y0+5.46,s*6.8,.95,CL.green,s>0?0:PI);for(let i=1;i<10;i++)P.dougong(b,lod,s*14,y0+5.46,-6.8+i*1.36,.95,CL.green,s*PI/ 2);}
    if(f)for(const s of[-1,1])for(const x of[-8.6,-4.9])P.lantern(b,lod,s*x,y0+3.9,6.9,.42,[1,.45,.2],{cord:.5});
    P.roof(b,lod,{kind:'skirt',hw:14,hd:6.8,iw:11.2,id:4.2,ov:2.4,ovx:2.4,cy:y0+5.35,rh:2.9,up:1.2,rich:1,wood:CL.red,tint:CL.tile,rtint:CL.ridge,sd:60});
    // 二層
    const tier=(y,h,hw,hd,nb,rf)=>{b.mat(CL.m,CL.red);b.box(0,y-.6,0,hw*2-.4,h+.9,hd*2-.4);for(let i=0;i<=nb;i++)for(const s of[-1,1])P.column(b,lod,lerp(-hw,hw,i/ nb),y,s*hd,h,.28,CL.red,{m:CL.m,stone:false});b.mat(CL.m2,CL.green);for(const s of[-1,1]){b.box(0,y+h-.6,s*hd,hw*2+.5,.6,.36,{ch:.03,skip:0});b.box(s*hw,y+h-.6,0,.36,.6,hd*2,{ch:.03,skip:0});}
      b.mat(M.PLANK,TC.mid);b.box(0,y-.16,0,hw*2+2.2,.2,hd*2+2.2,{skip:0});b.push(-hw-1,y,hd+1);P.rail(b,lod,hw*2+2,0,1,CL.red,{m:CL.m});b.pop();for(const s of[-1,1]){b.push(s*(hw+1),y,s<0?-hd-1:hd+1,s<0?-PI/ 2:PI/ 2);P.rail(b,lod,hd*2+2,0,1,CL.red,{m:CL.m});b.pop();}
      if(lod<3)for(let i=0;i<nb;i++){const a=lerp(-hw,hw,i/ nb)+.35,w=hw*2/ nb-.7;P.lattice(b,lod,a,y+.7,hd-.18,w,h-1.5,1+(i&1),CL.red,.95,{m:CL.m});}
      if(f)for(const s of[-1,1]){const n=Math.round(hw*2/ 1.25);for(let i=0;i<=n;i++)P.dougong(b,lod,lerp(-hw,hw,i/ n),y+h-.04,s*hd,.85,CL.green,s>0?0:PI);const m=Math.round(hd*2/ 1.25);for(let i=1;i<m;i++)P.dougong(b,lod,s*hw,y+h-.04,lerp(-hd,hd,i/ m),.85,CL.green,s*PI/ 2);}P.roof(b,lod,Object.assign({hw,hd,rich:1,wood:CL.red,tint:CL.tile,rtint:CL.ridge},rf));};
    tier(y0+8.6,4.3,10.4,3.9,7,{kind:'skirt',iw:7.8,id:2.7,ov:2.2,ovx:2.2,cy:y0+12.7,rh:2.5,up:1.15,sd:61});
    const tall=CL.tall?6.6:0;
    if(tall){tier(y0+15.6,4.0,7.4,2.75,5,{kind:'skirt',iw:5.4,id:2.0,ov:2.0,ovx:2.0,cy:y0+19.7,rh:2.3,up:1.1,sd:63});tier(y0+22.2,3.8,5.2,2.1,4,{kind:'xie',ov:2.2,ovx:2.2,cy:y0+26.4,rh:4.8,up:1.45,tc:.46,sd:62});}
    else tier(y0+15.6,4.0,7.2,2.6,5,{kind:'xie',ov:2.4,ovx:2.4,cy:y0+20.0,rh:5.4,up:1.5,tc:.46,sd:62});
    P.textBoard(b,lod,0,y0+9.9,4.35,5.4,1.9,CL.word,TC.dark,1,{fc:CL.gold});
    b.mat(M.BRONZE,CL.gold);b.lathe(0,y0+(tall?31.0:25.2),0,[[.7,0],[.75,.2],[.4,.45],[.62,.95],[.66,1.4],[.35,1.9],[.2,2.2],[.3,2.5],[.08,3.4],[0,4.2]],f?18:7);
  },'swordhall');
  for(const x of[-8.6,-3,3,8.6])lamp(x,7.6,-34.7,{R:11,k:1,h:1.3,ck:0});for(const x of[-6,0,6])lamp(x,14.8,-37.1,{R:0.1,k:.8,h:2.2,ck:0});
}
// ---- 插在山背上的巨劍 ----
function sword(lx,lz,H,W,tilt,gy,ly){put(lx,lz,0,(b,lod)=>{b.push(0,gy,0,ly===undefined?lx?-lx*.012:0:ly,0,tilt);swordBody(b,lod,H,W,-12);b.pop();},'swordbig');
  lamp(lx,gy+H*.30,lz+W*.4,{R:.1,k:.6,h:5,c:CL.glow,ck:0});}
// 劍身：y = 0 是地面，劍插到 bot；tip：懸空的劍，bot 收成劍尖
function swordBody(b,lod,H,W,bot,tip){const f=lod<2,t=CL.steel,yb=H*.70,th=W*.20,q=(y,w)=>[[-w,y,0],[0,y,th*w/ (W/ 2)],[w,y,0],[0,y,-th*w/ (W/ 2)]];
  const lv=[[bot,tip?.01:W*.5],[tip?bot+W*1.7:0,W*.5],[yb*.35,W*.5],[yb*.7,W*.5],[yb,W*.54]];b.mat(M.STONE,t);for(let i=0;i<lv.length-1;i++){const A=q(lv[i][0],lv[i][1]),B=q(lv[i+1][0],lv[i+1][1]);for(let k=0;k<4;k++){b.seed(i*13+k);b.face(A[k],A[(k+1)%4],B[(k+1)%4],B[k]);}}
  if(lod<3)for(const s of[-1,1]){b.mat(M.STONE,CL.dk);b.box(0,yb*.10,s*th*.93,W*.16,yb*.82,th*.18,{skip:0});b.mat(M.GLOW,CL.glow,.6);const n=9;for(let i=0;i<n;i++){const y=yb*(.16+.72*i/ n),z=s*th*1.04;b.box(0,y,z,W*.07,yb*.045,.05,{skip:0});b.box((i&1?1:-1)*W*.03,y+yb*.018,z,W*.10,yb*.010,.05,{skip:0});}}
  // 劍格：雲頭兩翼；劍柄纏革；劍首
  b.mat(M.BRONZE,[1.2,1.05,.70]);b.box(0,yb-.1,0,W*1.5,H*.040,th*2.6,{ch:.12,skip:0});for(const s of[-1,1]){b.beam([s*W*.7,yb+H*.02,0],[s*W*1.45,yb-H*.022,0],th*2.2,H*.036);b.lathe(s*W*1.48,yb-H*.052,0,[[0,0],[W*.13,H*.014],[W*.15,H*.03],[W*.10,H*.05],[0,H*.058]],f?14:7);}
  b.tbox(0,yb+H*.035,0,W*.62,th*2.2,W*.30,th*1.5,H*.03,{skip:0});b.mat(M.LACQ,TC.black);b.pole([0,yb+H*.05,0],[0,H*.94,0],W*.135,W*.12,f?16:7,0);b.mat(M.BRONZE,[1.2,1.05,.70]);if(f)for(let i=0;i<7;i++)b.lathe(0,yb+H*.06+i*H*.024,0,[[W*.13,0],[W*.155,H*.004],[W*.13,H*.008]],14);b.lathe(0,H*.935,0,[[W*.12,0],[W*.26,H*.012],[W*.30,H*.03],[W*.2,H*.05],[W*.08,H*.06],[0,H*.066]],f?18:8);b.mat(M.CERAMIC,[.30,.62,.75]);b.lump(0,yb+H*.02,th*1.3,W*.14,W*.14,th*.35,f?14:6,f?8:4,0,()=>.5);}

const at=(x,y,z,yaw,cl)=>{X=x;Y=y;Z=z;YW=yaw||0;C=cos(YW);S=sin(YW);CL=cl||BASE;};
XX.qzArenaKit={at,put,lamp,srail,band,flag,pillar,fire,pavilion:drum,gate,hall,sword,swordBody,BASE,get cl(){return CL;}};
XX.qzSites.sword=(x,y,z,yaw)=>{at(x,y,z,yaw);
  floor();for(const s of[-1,1])for(let k=0;k<5;k++)stand(s,k);hall();gate();
  sword(0,-60,60,7.4,0,2);sword(-34,-52,40,5.0,.09,2);sword(34,-52,40,5.0,-.09,2);
  let i=0;for(const a of[PI*.20,-PI*.20,PI*.80,-PI*.80])pillar(sin(a)*25.2,cos(a)*25.2,1.75,i++*1.3);
  drum(-27.5,-26.5,.72);drum(27.5,-26.5,-.72);
  for(const a of[.40,.60])for(const s of[-1,1])fire(sin(s*a*PI)*25,cos(a*PI)*25,1.15);for(const s of[-1,1]){fire(s*7.6,-25.4,1.3);fire(s*6.6,38.5,1.3);}
  for(const s of[-1,1]){for(const q of[28.5,33.5])flag(s*6.4,q,11.5,CL.flag);for(const q of[17.5,21])flag(s*q,-52+q*.02,15,CL.flag);for(let k=0;k<4;k++){const a=s*PI/ 2+(k-1.5)*HA*2;flag(sin(a)*43,cos(a)*43,14.5,k&1?[.12,.20,.34]:CL.flag);}}
};
})();
