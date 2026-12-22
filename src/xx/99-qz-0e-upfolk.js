// 99-qz-0e-upfolk.js — 煙雨鎮的尋常百姓改用青州那套人物（造型 0a、動作 0b、實例化繪製 0c）
//   位置、路線、作息、對白、人數全部仍由 45-town.js 的 TN.npcs / folkTick 決定；這裡只讀那些紀錄，決定「長什麼樣、怎麼動」。
//   r.up = true 時 45-town（舊人偶）與 48-figbridge（具名人物的骨架）都不畫這個人。說明見 docs/modules/qzlife.md §6。
const XX=window.XX;if(!XX||!XX.qzLife||!XX.qzLife.person)return;
const LIFE=XX.qzLife,FIG=LIFE.fig,MO=LIFE.motion,{SL,BN,RIGS,grid,ell,boxM,rod,lathe,ribbon,tube,lin,ring,WEAR,HEAD,CARRY,GOODS,HATS,ARCH,gown,hang}=FIG,{clamp,mix,sst,h1,sin,cos,abs,min,max,hypot,PI,TAU}=LIFE.U,{exp,sqrt,atan2,floor}=Math;
const{CLIPS,rigid,talkArm,both,add,sub,app,eul}=MO,W=MO.wave,M=RIGS.M,F=RIGS.F,K=RIGS.K,sq=x=>x*x;

// =====================================================================================================
// 1. 動作：洗衣、垂釣、對弈、說書、看攤、練拳、提燈、撐船（女）
// =====================================================================================================
const lamp={ // a short staff held level in the right hand, the lantern hangs from its tip and stays upright
  prop(P,q,s,R){const g=[-.20*s,R.spine+.10*s,.27*s],h=P.at(BN.chest,g),RR=eul(-.10+.02*W(q,1),.08,0);rigid(P,'prop',RR,sub(h,app(RR,g)));const tip=[g[0],g[1]+.015*s,g[2]+.46*s],e=add(app(RR,tip),P.T[BN.prop]);P.J[BN.prA]=tip;P.set(BN.prA,eul(.09*W(q,P.w?2:1),0,.06*W(q,1,.2)),e);return{h};},
  arms:(k,q,s,R,P,pr)=>k<0?{grip:[pr.h,[0,.12,1],[.15,-.75,.72]],pole:[-.6,-.7,-.4]}:{}
};
const pulse=(q,a,b,c,d)=>{q-=floor(q);return sst(a,b,q)*sst(d,c,q);};
const LAPL=s=>({hand:[.13*s,.52*s+.05,.27*s],pole:[.8,-.3,-.4],up:[-.2,-.3,.9],fwd:[-1,0,0]});
Object.assign(CLIPS,{
  wash:{R:F,n:36,dur:1.5,sq:1,lean:1.05,head:[.10,0,0],prop(P,q){rigid(P,'prop',eul(0,.10*W(q,1),0),[0,.012*W(q,2),.055*W(q,1)]);return{};},arms:(k,q,s)=>({hand:[k*.075*s,.235*s+.012*W(q,2,k*.1),(.44+.055*W(q,1)+k*.03)*s],pole:[k*.9,.1,-.2],up:[-k*.25,-.55,.8],fwd:[-k*.2,.8,.5]})},
  fish:{R:M,n:32,dur:7,sit:1,lean:.10,head:[.14,0,0],hd:3,prop(P,q,s){const g=[-.09*s,.74*s,.36*s],RR=eul(.012*W(q,2)-.05*pulse(q,.70,.74,.76,.84),.01*W(q,1),0);rigid(P,'prop',RR,sub(g,app(RR,g)));return{};},arms:(k,q,s,R,P)=>{const t=k<0?0:-.17,p=P.at(BN.prop,[-.09*s+.10*t,.74*s+.34*t,.36*s+.93*t]);return{grip:[p,[.10,.34,.93],[-k*.55,-.55,.75]],pole:[k*.9,-.6,-.4]};}},
  chess:{R:M,n:48,dur:9,sit:1,lean:.20,head:[.20,0,0],arms:(k,q,s,R,P)=>{const e=pulse(q,.18,.30,.38,.52);return k<0?{hand:[mix(-.13,-.04,e)*s,mix(.57,.80,e)*s,mix(.27,.52,e)*s],pole:[-.8,-.4,-.3],up:[.2,-.35,.9],fwd:[1,0,0]}:LAPL(s);}},
  story:{R:M,n:48,dur:5,sit:1,lean:.05,hd:3,arms:(k,q,s,R,P)=>k<0?talkArm(1.1,.2)(k,q,s,R,P):q>.55?{hand:P.at(BN.chest,[.21*s,R.spine+mix(.02,.17,pulse(q,.56,.66,.84,.98))*s,.30*s]),pole:[.8,-.7,-.2]}:{hand:P.at(BN.chest,[.21*s,R.spine+.02*s,.30*s]),pole:[.8,-.7,-.2]}},
  tend:{R:M,n:48,dur:6.5,lean:.10,hd:2,shift:.012,arms:(k,q,s,R)=>{const e=k<0?pulse(q,.10,.2,.34,.46):pulse(q,.55,.64,.74,.86);return{hand:[k*mix(.17,.07,e)*s,(R.spine/s+.00+.07*e*(1-e)*4)*s,mix(.27,.40,e)*s],pole:[k*.8,-.7,-.3],up:[-k*.25,-.45,.9],fwd:[-k*.7,.6,.2]};}},
  spar:{R:M,n:48,dur:1.9,squat:.13,lean:.06,feet:[[.30,.05],[-.30,-.09]],head:[.02,0,0],arms:(k,q,s,R,P)=>{const e=pulse(q+(k>0?.5:0),.10,.17,.26,.42);return{hand:P.at(BN.chest,[k*mix(.16,.035,e)*s,mix(R.chest-.03*s,R.chest+.10*s,e),mix(.13,.50,e)*s]),pole:[k*.7,-.75,-.4],up:[-k*.15*(1-e),mix(.45,0,e),1],fwd:[-k*e,1-e,0]};}},
  lamp:{R:M,n:32,stride:1.12,swing:.24,lift:.07,...lamp},lamp0:{R:M,n:24,dur:5,hd:1,...lamp},lampF:{R:F,n:32,stride:.98,swing:.16,lift:.055,wide:.5,...lamp},lampF0:{R:F,n:24,dur:5,hd:1,...lamp},
  puntF:{R:F,n:40,dur:4.6,punt:1}
});
CLIPS.tendF={...CLIPS.tend,R:F,dur:5.6};
for(const k of['wash','fish','chess','story','tend','tendF','spar','lamp','lamp0','lampF','lampF0','puntF'])MO.reserveClip(k);

// =====================================================================================================
// 2. 隨身物件與衣著
// =====================================================================================================
const lump=(B,c,r,b,s,L,col,sd=0)=>ell(B,c,r,b,s,[14,9,6,4][L],[8,6,4,3][L],{c:col,def:(p,d)=>{const f=1+.10*sin(atan2(d[0],d[2])*5+sd)+.07*sin(d[1]*7+d[0]*4+sd*2);return[c[0]+d[0]*r[0]*f,max(c[1]-r[1]*.8,p[1]),c[2]+d[2]*r[2]*f];}});
GOODS.flowers=(B,c,r,b,L,sd)=>{const k=[30,13,5,2][L],C=[[.80,.62,.66],[.86,.82,.76],[.70,.36,.42],[.80,.66,.36]];for(let i=0;i<k;i++){const a=i*2.4+sd,q=r*.95*sqrt((i+.4)/k),z=r*(L>1?.42:L?.25:.175),y=c[1]+.045+.05*h1(i*3)-.03*q/r,p=[c[0]+sin(a)*q,y,c[2]+cos(a)*q],col=C[floor(h1(i+sd)*4)%4];ell(B,p,[z,z*.6,z],b,SL.PLAIN,L?5:10,L?3:5,{c:d=>col.map(v=>v*(.78+.3*max(0,d[1]))),def:(v,d)=>{const f=1+.26*cos(atan2(d[0],d[2])*5);return[p[0]+d[0]*z*f,v[1],p[2]+d[2]*z*f];}});if(L<2)ell(B,[p[0]+.02*sin(a*2),y-.022,p[2]+.02*cos(a*3)],[z*1.3,z*.3,z*.9],b,SL.PLAIN,5,3,{c:[.24,.36,.17]});}};
GOODS.wares=(B,c,r,b,L,sd)=>{const col=[[.50,.24,.20],[.28,.36,.46],[.66,.56,.36],[.36,.42,.30],[.62,.60,.54]];for(let i=0;i<[6,5,3,1][L];i++){const x=(i%3-1)*r*.55,z=(floor(i/3)-.5)*r*.8;rod(B,[c[0]+x,c[1]+.03+.02*h1(i),c[2]+z-r*.42],[c[0]+x,c[1]+.03+.03*h1(i+4),c[2]+z+r*.42],r*(L>2?.5:.23),b,SL.LINEN,L?6:9,{c:col[(i+floor(sd))%5]});}if(L<2){rod(B,[c[0]+r*.7,c[1],c[2]],[c[0]+r*.8,c[1]+.30,c[2]],.005,b,SL.WOOD,4);for(let i=0;i<5;i++){const a=i/5*TAU,p=[c[0]+r*.8,c[1]+.30,c[2]];ribbon(B,[p,[p[0]+.01,p[1]+cos(a)*.055,p[2]+sin(a)*.055]],[0,.018*sin(a),.018*cos(a)],b,SL.PLAIN,{c:i%2?[.72,.30,.22]:[.76,.64,.34]});}}};
Object.assign(CARRY,{
  // 搗衣：石上的濕布跟著雙手，旁邊一籃待洗的衣物
  wash(B,R,L,veg){const s=R.top/1.7,b=BN.prop,g=BN.prB;boxM(B,[0,.085*s,.46*s],[.21*s,.045*s,.15*s],g,SL.WOOD,{c:[.9,.86,.8],rot:p=>[p[0],p[1]+p[2]*.12,p[2]]});if(L<2)for(let i=-4;i<5;i++)rod(B,[-.17*s,.134*s+i*.0037*s,(.46+i*.03)*s],[.17*s,.134*s+i*.0037*s,(.46+i*.03)*s],.007*s,g,SL.WOOD,4,{c:[.8,.76,.7]});
  if(veg)GOODS.greens(B,[0,.15*s,.47*s],.12*s,b,L,2.2);else{lump(B,[.01*s,.175*s,.47*s],[.13*s,.045*s,.10*s],b,SL.CC,L,[.9,.92,.95],1);if(L<3)grid(B,lin(L?4:9,-1,1),lin(L?4:8),false,(u,t,q)=>{q.p=[(u*.10+.02*sin(t*5+u*3))*s,(.165-.10*sst(.35,1,t)+.012*sin(u*7+t*4))*s,(.52+.14*t)*s];q.b=[b];q.s=SL.CC;q.u=u*.1;q.v=t*.2;q.ao=.8;});}
  const c=[.44*s,0,.10*s];basket(B,c,.17*s,.19*s,g,L,veg);},
  // 釣竿、釣線、魚簍、小凳
  rod(B,R,L){const s=1,b=BN.prop,g=BN.prB,o=[-.09,.74,.36],at=t=>[o[0]+.10*t,o[1]+.34*t-.030*t*t,o[2]+.93*t];tube(B,lin(8,-.30,3.3).map(at),[6,5,4,3][L],lin(L>1?4:8),t=>mix(.0125,.0028,t),()=>[[b],[1]],SL.WOOD,{c:[1.35,1.25,.80],ref:[1,0,0]});const p=at(3.3);if(L<2){rod(B,p,[p[0]+.02,p[1]-1.75,p[2]+.12],.0016,b,SL.PLAIN,3,{c:[.7,.7,.66]});ell(B,[p[0]+.02,p[1]-1.60,p[2]+.11],[.010,.028,.010],b,SL.PLAIN,6,4,{c:[.70,.25,.16]});}CARRY.stool(B,R,L);basket(B,[.40,0,.02],.12,.24,g,L);},
  // 燈籠：骨架、紙面、上下木圈、流蘇
  lantern(B,R,L){const s=R.top/1.7,g=[-.20*s,R.spine+.10*s,.27*s],b=BN.prA,t=[g[0],g[1]+.015*s,g[2]+.46*s];rod(B,[g[0],g[1]-.01*s,g[2]-.16*s],[t[0],t[1]+.01*s,t[2]+.02*s],.0095*s,BN.prop,SL.WOOD,[7,5,4,3][L],{c:[.7,.55,.42],r2:.007*s});if(L<3)rod(B,[t[0],t[1],t[2]],[t[0],t[1]-.075*s,t[2]],.0025*s,b,SL.ROPE,3);
  const c=[t[0],t[1]-.27*s,t[2]],n=[18,12,8,5][L];lathe(B,c,L>1?[[.045,0],[.105,.10],[.045,.19]]:[[.045,.0],[.080,.022],[.102,.060],[.108,.098],[.101,.136],[.078,.172],[.045,.192]],n,b,SL.GLOW,{c:[1.0,.86,.62],ao:()=>1});if(L<3){for(const y of[-.012,.190])lathe(B,[c[0],c[1]+y,c[2]],[[.001,0],[.050,.001],[.052,.014],[.001,.018]],n,b,SL.WOOD,{c:[.42,.24,.18]});if(L<2)lathe(B,[c[0],c[1]-.015,c[2]],[[.004,0],[.012,-.02],[.010,-.09],[.002,-.10]],7,b,SL.PLAIN,{c:[.52,.16,.12]});}}
});
{const basket0=FIG.basket;var basket=(B,c,r,h,b,L,veg)=>{basket0(B,c,r,h,b,L,{fill:.8});if(veg)GOODS.greens(B,[c[0],c[1]+h*.85,c[2]],r,b,L,1.1);else if(r>.13){lump(B,[c[0]-.03,c[1]+h*.95,c[2]+.02],[r*.75,.055,r*.6],b,SL.LINEN,L,[.95,.92,.86],3);if(L<3)lump(B,[c[0]+.05,c[1]+h*1.05,c[2]-.05],[r*.55,.05,r*.5],b,SL.CB,L,[1,1,1],5);}};}
// a front apron on whatever gown was woven last
function apronOn(B,R,L,y0,y1,w){const S=gown.surf,s=R.top/1.7,hem=R.hipY-.13*s;if(L<3)grid(B,lin([13,7,4][L],-w,w),lin([10,6,3][L]),false,(a,t,q)=>{const y=mix(y0,y1,t),e=1+(L<2?.014*sin(a*7+1)*t:0);S(a,max(y,hem+.004),q);const f=max(0,hem-y)*.12+.012*s;q.p=[q.p[0]*(1+f*2.4)*e,y,q.p[2]+f+.004*s+.009*s*sin(a*6)*t];hang(R,a,y,q);if(t<.05){q.b=[BN.pelvis,BN.spine];q.w=[.5,.5];}q.u=a*.17;q.v=y;q.s=SL.CC;q.ao=.92;q.c=[1.1,1.08,1.03];});if(L<2)grid(B,ring(L?16:26),[-1,1],true,(a,t,q)=>{S(a,y0+t*.010*s,q);const r=hypot(q.p[0],q.p[2])||1;q.p=[q.p[0]*(1+.014/r),y0+t*.012*s,q.p[2]*(1+.014/r)];q.b=[BN.pelvis,BN.spine];q.w=[.5,.5];q.s=SL.CC;q.u=a*.15;q.v=t*.01;q.ao=.8;});}
WEAR.cook=(B,R,L,o)=>{WEAR.work(B,R,L,o);apronOn(B,R,L,R.spine+.015,R.kneeY-.03,1.12);};
HEAD.band=(B,R,L,f,b)=>{HEAD.topknot(B,R,L,f,b);const hs=R.hs,C=R.headC,n=[26,14,8,6][L],S=.0905*hs;lathe(B,[0,C+.050*hs,-.008*hs],[[S*.98,-.012],[S*1.035,-.010],[S*1.03,.010],[S*.97,.012]],n,BN.head,SL.CC,{rad:a=>1+.17*cos(a)*cos(a)});if(L<2)for(const k of[-1,1])ribbon(B,[[k*.006,C+.05*hs,-.112*hs],[k*.022,C+.0*hs,-.128*hs],[k*.034,C-.075*hs,-.120*hs]],t=>[.009+.004*t,.003,0],BN.head,SL.CC);};
const U=(k,o)=>{ARCH[k]=Object.assign({up:1,tint:'work'},o);};
U('uWasher',{R:F,wear:['apron',{seed:3.7}],head:['scarf','f'],carry:['wash'],walk:'lady',stand:['wash']});
U('uWasherV',{R:F,wear:['apron',{seed:1.7}],head:['scarf','of'],carry:['wash',1],walk:'lady',stand:['wash']});
U('uAngler',{R:M,wear:['work',{seed:3.4,roll:1}],cape:1,head:['douli','o','long'],carry:['rod'],grip:'RL',walk:'fish',stand:['fish']});
U('uPeddler',{R:M,wear:['work',{seed:2.8}],head:['douli','m3','mus'],carry:['pole','wares'],grip:'R',walk:'pole',stand:['pole0']});
U('uFlower',{R:F,wear:['ruqun',{seed:5,wide:.05}],head:['twin','f3'],carry:['armbasket','flowers'],grip:'L',walk:'arm',stand:['arm0'],sc:[.95,1]});
U('uElder',{R:M,wear:['robe',{seed:2.7,wide:.08}],head:['topknot','o','long'],walk:'stroll',stand:['chess'],sc:[.94,.98]});
U('uGent',{R:M,wear:['robe',{seed:3.6,wide:.12,amp:.018}],head:['dongpo','o','full'],walk:'stroll',stand:['sit'],sc:[.95,.98]});
U('uGuest',{R:M,wear:['robe',{seed:2.6,amp:.014}],head:['wrapbun','m3','goat'],walk:'walk',stand:['sit'],sc:[.98,1.02]});
U('uCook',{R:M,wear:['cook',{seed:4.4,roll:1,shoe:'cloth'}],head:['jin','m2'],walk:'walk',stand:['tend'],girth:1.05});
U('uLad',{R:M,wear:['work',{seed:1.1,legs:'pants',shoe:'cloth',len:.16}],head:['band','m4'],grip:'RL',walk:'walk',stand:['spar']});
U('uLamp',{R:M,wear:['robe',{seed:4.4,up:.28,amp:.017}],head:['jin','m2','goat'],carry:['lantern'],grip:'R',walk:'lamp',stand:['lamp0']});
U('uLampF',{R:F,wear:['ruqun',{seed:2.2,wide:.05}],head:['twin','f2'],carry:['lantern'],grip:'R',walk:'lampF',stand:['lampF0'],sc:[.93,.98]});
U('uPunter',{R:M,wear:['work',{seed:1.2,roll:1,legs:'bare'}],head:['douli','o','goat'],carry:['pole2'],grip:'RL',walk:'punt',stand:['punt']});
U('uPuntF',{R:F,wear:['apron',{seed:6.1}],head:['douli','f3'],carry:['pole2'],grip:'RL',walk:'puntF',stand:['puntF']});
U('uStall',{R:F,wear:['apron',{seed:2.4}],head:['low','f2'],walk:'lady',stand:['tendF']});
U('uFan',{R:F,wear:['beizi',{seed:2}],head:['twin','f'],walk:'lady',stand:['tendF'],sc:[.95,1]});

// =====================================================================================================
// 3. 名冊：每一位鎮民的造型與衣色（江南水鄉：靛藍、麻白、茶褐、苔綠、墨灰；圍裙與頭巾是藍印花布）
//    [造型, 上衣, 下裳, 帶／巾／圍裙, 站姿, 說話時的姿勢]
// =====================================================================================================
const IND='2f4668',CAST={
  washer:['uWasher','6c7a84','4a525c',IND],washer2:['uWasher','8a8070','3d4a60','34496a'],washer3:['uWasherV','75654f','544a40','5b5a4c'],washer4:['uWasher','8f8794','5a5a66',IND],
  fisher:['uAngler','6e6a58','4d4a42','3a3a36'],kid1:['boy','8c4a3c','5a6068','7a3428'],kid2:['lass','a88a72','6c7d72','8e4438'],kid3:['lass','6f8290','8a6a5c','9a5040'],kid4:['boy','5a7086','6a6252','3c4c60'],
  peddler:['uPeddler','6f644e','4b4a48','384656'],scholar:['scholar','a9ada4','7c7a70','39424c'],chess1:['uElder','75777a','4c4b4a','3a3a3e'],chess2:['uElder','6f5d49','4e463c','43362b'],
  flower:['uFlower','c09a92','7f8c78','9a5a58'],umbrella:['umblady','93a4a6','5f7482','8a6a42'],trainee1:['uLad','7d7f80','3c3f46','6e2c26'],trainee2:['uLad','8b8a84','3a3d42','37393c'],
  watchman:['uLamp','5c5a54','3e3e40','37404c'],boatPoler:['uPunter','6a6d62','575246','38414a'],boatPoler2:['uPunter','7a6a52','4a4c50','4a3c30'],boatPoler3:['uPuntF','5f7690','42506a',IND],
  fruitSeller:['uStall','7e6650','4d5058',IND],umbrellaSeller:['uElder','78787a','504e4c','37383c','tend'],fanSeller:['uFan','9a93a2','a8a396','5a5570'],bunSeller:['uCook','a49e90','55585c','bdb8aa'],
  stroll1:['youth','5a7088','6b685e','2d3745'],stroll2:['umblady','b48a88','8b9a94','71583a'],stroll3:['labour','8b7349','4f4a44','4d3b2c'],stroll4:['wife','5e7892','4c5058',IND],
  teaGuest1:['uGuest','5b7188','4e5054','3a3937'],teaGuest2:['uGent','705e4c','4c453e','2f2c2a'],teaGuest3:['scholar','9da39c','6e6c64','3a4148','story'],
  porter:['porterV','6f5a45','4a4842','3b434c'],farmer:['farmer','75684f','5a5444','454a44'],westWalker:['wife2','4d6078','3e444c','7d7a70'],oldWalker:['elder','6d5c4a','4b443c','3a322a'],
  night1:['traveller','6a5a48','4b4844','5b4c3c'],night2:['uCook','a09a8c','4c4f54','8f8c82','talk'],night3:['uElder','74767a','4c4c4e','36373a','oldidle'],night4:['scholar','a2a69e','74726a','3b434d'],
  lamp1:['uLamp','6d6f70','454648','3c3a38'],lamp2:['uLampF','52688a','8c9094','8a4a40']
};
const TALK={kid:'kididle',lady:'ladytalk',pole0:'pole0',uLamp:'lamp0',uLampF:'lampF0'},KEEP=/^(wash|fish|chess|sit|story|punt|puntF|pole0|umbF0|umb0|lamp0|lampF0|arm0|oldidle|kididle|tend|tendF)$/;
LIFE.upKeys=new Set();for(const k in CAST)LIFE.upKeys.add(CAST[k][0]);
const UP=LIFE.up={on:true,rec:new Map()},hex=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16));
LIFE.lampUp=()=>{const T=XX.town;return T&&T.lamp?T.lamp():0;};
LIFE.upHere=()=>UP.on&&XX.town&&XX.town.ready&&XX.town.cfg.enabled&&XX.town.cfg.folk;

// one person each frame: where the town's record is, softened (the records move at 30 Hz); the feet follow the way really gone
function follow(a,now,dt,close){
  const r=a.rec,s=XX.town.folkPose(r);dt=min(dt,.1);if(!s||!s.vis||r.hidden){a.X=r.x;a.Y=r.y-1e4;a.Z=r.z;a.on=0;return;}
  const jump=!a.on||hypot(r.x-a.x0,r.z-a.z0)>2.5;a.on=1;
  if(jump){a.x0=r.x;a.z0=r.z;a.y0=r.y;a.W=s.yaw;a.mv=0;a.sx=a.sz=0;a.sl=0;}
  const k=1-exp(-dt*12),dx=(r.x-a.x0)*k,dz=(r.z-a.z0)*k,dy=(r.y-a.y0)*(1-exp(-dt*(a.bt?30:10))),st=hypot(dx,dz);a.x0+=dx;a.z0+=dz;a.y0+=dy;
  let d=(s.yaw-a.W)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;a.W+=d*min(1,dt*10);
  if(a.go){const v=dt>0?st/dt:0;a.mv+=(clamp(v/.45,0,1)-a.mv)*min(1,dt*5);if(a.mv<.02)a.mv=0;a.ph=(a.ph+st/a.stride)%1;a.sl+=(clamp(st>.002?dy/st:0,-.6,.6)*a.mv-a.sl)*min(1,dt*6);}
  // people who pass each other lean aside a hand's breadth (drawing only: the record keeps its line)
  let px=0,pz=0;if(close&&a.go&&a.mv>.3){const see=(x,z,R)=>{const ex=a.x0-x,ez=a.z0-z,l=hypot(ex,ez);if(l<R&&l>.02){const rx=cos(a.W),rz=-sin(a.W),sd=(ex*rx+ez*rz)>=0?1:-1,w=(1-l/R)*.42*sd;px+=rx*w;pz+=rz*w;}};for(const b of LIFE.upAgents)if(b!==a&&b.on&&abs(b.x0-a.x0)<1.6&&abs(b.z0-a.z0)<1.6)see(b.x0,b.z0,1.35);const P=S.player;if(P&&abs(P.y-a.y0)<1.5)see(P.x,P.z,1.2);}
  const e=min(1,dt*4);a.sx+=(clamp(px,-.36,.36)-a.sx)*e;a.sz+=(clamp(pz,-.36,.36)-a.sz)*e;a.X=a.x0+a.sx;a.Z=a.z0+a.sz;a.Y=a.y0+a.oy;
  a.hd=clamp(s.head,-.9,.9)*(a.hk||1);
  // talking: standing people change over to a gesture, walkers stop with one
  const t=s.tk||s.emote;if(a.go){if(t)a.cs=a.ct;else if(a.mv>.9)a.cs=a.ci;}else{a.xf=clamp(a.xf+(t&&a.ct!==a.ci?dt:-dt)*2.6,0,1);a.cs2=a.xf>0?a.ct:null;}
}
XX.onReady(()=>{
  const T=XX.town;if(!T||!T.npcs)return;const CL=MO.CL;
  for(const r of T.npcs){const c=CAST[r.id];if(!c||!r.ambient)continue;const D=ARCH[c[0]],o={list:LIFE.upAgents,a:hex(c[1]),b:hex(c[2]),c:hex(c[3])};if(c[4])o.stand=c[4];
  const a=LIFE.person(c[0],{fn:follow,rec:r},o),st=o.stand||D.stand[0];a.on=0;a.x0=a.y0=a.z0=0;a.sx=a.sz=0;a.xf=0;a.oy=0;a.ci=a.cs;const F1=D.R.id==='F',K1=D.R.id==='K';a.ct=KEEP.test(st)?a.ci:CL[K1?'kididle':F1?'ladytalk':'talk'];if(/^(tend|tendF)$/.test(st))a.ct=CL[F1?'ladytalk':'talk'];
  a.go=r.walker?1:0;a.bt=!!r.boat;a.mv=0;a.wet=1;r.up=false;a.c1=LIFE.pk(o.a,.92+.14*h1(a.seed*9));a.c2=LIFE.pk(o.b);a.c3=LIFE.pk(o.c);if(K1)a.sc=(r.scale||.65)*1.70/1.14;UP.rec.set(r.id,a);}
  XX.lateTick.push(Object.assign(()=>{const on=!!(LIFE.G.okUp&&LIFE.upHere());if(on!==UP.live){UP.live=on;for(const a of LIFE.upAgents)a.rec.up=on;}},{label:'upfolk:tick'}));
},'upfolk');
