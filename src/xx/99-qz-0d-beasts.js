// 99-qz-0d-beasts.js — 青州的牲口與家禽：牛、馬、驢、駝、犬、鹿、雞、鴨，以及牛車、轎子
//   身體＝一組平滑融合的圓錐體（距離場），軀幹、頸、頭、四肢各一條管面投影到同一個場上，法線取場的梯度，所以接合處沒有縫。
//   動作同樣烘進 99-qz-0b 的動作表；四蹄用反向運動學釘在地上。畫法、精度、陰影沿用 99-qz-0c。
const XX=window.XX;if(!XX||!XX.qzLife||!XX.qzLife.person)return;
const LIFE=XX.qzLife,FIG=LIFE.fig,MO=LIFE.motion,{MB,SL,grid,tube,ell,boxM,rod,ribbon,lin,ring,frame}=FIG,{clamp,mix,sst,h1,vn,sin,cos,abs,min,max,hypot,PI,TAU}=LIFE.U,{sqrt,exp,atan2,floor}=Math,{Pose,step,eul,app,add,sub,mul}=MO,sq=x=>x*x;
const v3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];

// ---- distance field: round cones [a, b, ra, rb, x flattening], smooth union ----
const cone=(p,c)=>{const[a,b,r,s,f]=c,k=1/(f||1),ax=a[0]*k,bx=b[0]*k-ax,by=b[1]-a[1],bz=b[2]-a[2],px=p[0]*k-ax,py=p[1]-a[1],pz=p[2]-a[2],t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz||1),0,1);return(sqrt(sq(px-bx*t)+sq(py-by*t)+sq(pz-bz*t))-mix(r,s,t))*(f?min(1,(1+f)/2):1);};
const field=(cs,k)=>p=>{let d=9;for(const c of cs){const e=cone(p,c),h=max(k-abs(d-e),0)/k;d=min(d,e)-h*h*k*.25;}return d;};
// tube whose rings are pushed out to the surface of f; vs outside 0..1 close the ends with a half dome
function skin(B,f,pts,n,vs,rmax,wf,col,s=SL.FUR){
  const m=pts.length-1,at=t=>{const e=clamp(t,0,1)*m,i=min(m-1,floor(e));return v3(pts[i],pts[i+1],e-i);};
  grid(B,ring(n),vs,true,(a,t,q)=>{
  const c=at(t),F=frame(sub(at(min(1,max(t,0)+.05)),at(max(0,min(t,1)-.05))),[1,0,0]),e=t<0?t:t>1?t-1:0,ce=cos(e*PI/2),se=sin(e*PI/2),d=[0,1,2].map(i=>(F.x[i]*cos(a)+F.y[i]*sin(a))*ce+F.t[i]*se),R=typeof rmax==='function'?rmax(t):rmax;
  let r=0;for(let i=0;i<16;i++){const g=f([c[0]+d[0]*r,c[1]+d[1]*r,c[2]+d[2]*r]);if(g>-.0004)break;r+=max(-g,.0015);if(r>R){r=R;break;}}
  const p=q.p=[c[0]+d[0]*r,c[1]+d[1]*r,c[2]+d[2]*r],h=.006;let nx=f([p[0]+h,p[1],p[2]])-f([p[0]-h,p[1],p[2]]),ny=f([p[0],p[1]+h,p[2]])-f([p[0],p[1]-h,p[2]]),nz=f([p[0],p[1],p[2]+h])-f([p[0],p[1],p[2]-h]);const l=hypot(nx,ny,nz)||1;q.n=[nx/l,ny/l,nz/l];
  const w=wf(t,p);q.b=w[0];q.w=w[1];q.s=s;q.u=a*.1;q.v=t;q.ao=.62+.38*sst(-.9,.3,q.n[1]);q.c=col(p,q,t);
  });
}
// ---- quadruped from measurements (metres). H withers, L trunk length, x half track, kn / ft joint heights, trunk [half width, half depth] at chest, belly, hip; neck: length, elevation, radii; head: length, dip, radii ----
const N0=['FL','FR','HL','HR'],LEG={FL:10,FR:14,HL:18,HR:22};
function quad(S){
  const{H,L}=S,zF=L*.34,zH=-L*.38,J=[],yb=H*(1-S.dp)+S.tr[0][1]*.1+S.tr[0][1]*.9,nb=[0,H*(S.nb||.82),zF+.10*L],ne=[0,nb[1]+sin(S.na)*S.nl,nb[2]+cos(S.na)*S.nl],he=[0,ne[1]-sin(S.ha)*S.hl,ne[2]+cos(S.ha)*S.hl];
  J[0]=[0,yb,0];J[1]=[0,yb+.02*H,zH*.7];J[2]=[0,yb,zF*.7];J[3]=nb;J[4]=v3(nb,ne,.5);J[4][1]-=S.nm||0;J[5]=ne;J[6]=[0,S.cr*H-.05*H,-L*.5];J[7]=[0,J[6][1]-S.tl*.45,J[6][2]-.06*H];if(S.tup)J[7]=[0,J[6][1]+S.tl*.4,J[6][2]-.10*H];
  const hp=(u,v,x=0)=>[x,ne[1]-sin(S.ha)*u*S.hl+cos(S.ha)*v,ne[2]+cos(S.ha)*u*S.hl+sin(S.ha)*v];
  for(const k of[1,-1]){
  const x=S.x*k,a=k>0?10:14,b=k>0?18:22;J[k>0?8:9]=hp(.06,S.hr[0]*.8,k*S.hr[0]*.6);
  J[a]=[x*.75,H*.72,zF+.03*H];J[a+1]=[x,H*.52,zF-.05*H];J[a+2]=[x,H*S.kn,zF];J[a+3]=[x,H*S.ft,zF-.01*H];
  J[b]=[x*.65,S.cr*H*.84,zH];J[b+1]=[x*1.05,H*.54,zH+.13*H];J[b+2]=[x,H*(S.hk||S.kn+.07),zH-.10*H];J[b+3]=[x,H*S.ft,zH-.055*H];
  }
  for(let i=26;i<30;i++)J[i]=[0,0,0];if(S.cart){J[26]=[0,.62,zH-.4];J[27]=[0,CR,zH-1.75];}
  const P=[-1,0,0,2,3,4,1,6,5,5,2,10,11,12,2,14,15,16,1,18,19,20,1,22,23,24,-1,-1,-1,-1];return Object.assign(S,{J,P,zF,zH,yb,nb,ne,he,hp});
}
const CR=.58;
function*quadMesh(S,l){
  const B=new MB(),{J,H,zF,zH,hp}=S,t=S.lt*H,tr=S.tr,T=[],C=S.col||(()=>1),coat=part=>(p,q,u)=>{const k=C(part,p,q,u);return typeof k==='number'?[k,k,k]:k;};
  const yc=(z,h)=>mix(H,S.cr*H,sst(zF,zH,z))-h-(z>zH*.8&&z<zF?.035*H*(S.sway||1)*sin(clamp((zF-z)/(zF-zH),0,1)*PI):0);
  T.push([[0,yc(zF,tr[0][1]),zF-.02*H],[0,yc(0,tr[1][1]),0],tr[0][1],tr[1][1],tr[0][0]/tr[0][1]],[[0,yc(0,tr[1][1]),0],[0,yc(zH,tr[2][1]),zH*.95],tr[1][1],tr[2][1],tr[1][0]/tr[1][1]],[[0,H*.90,zF-.16*H],[0,S.nb*H||.82*H,zF+.10*H],.055*H,.10*H],[[0,H*.66,zF+.06*H],[0,H*.62,zF-.02*H],.11*H*(S.br||1),.12*H*(S.br||1),1.1]);
  if(S.hump)for(const[z,r]of S.hump)T.push([[0,H*.93,z],[0,H+r*1.1,z-.02],r*1.25,r*.72,.85]);
  const neck=[[S.nb0||v3(S.nb,[0,H*.72,zF-.1*H],.5),S.J[4],S.nr[0],mix(S.nr[0],S.nr[1],.6),S.nf||.62],[S.J[4],v3(S.ne,S.J[4],.06),mix(S.nr[0],S.nr[1],.6),S.nr[1],S.nf||.62]];if(S.dewlap)neck.push([[0,H*.60,zF+.14*H],[0,S.ne[1]-S.nr[1]*1.3,S.ne[2]-.02],S.dewlap,.03,.35]);
  const up={},lo={},m=S.mus||1;for(const Z of N0){const a=LEG[Z],F=Z[0]==='F',A=J[a],E=J[a+1],K=J[a+2],G=J[a+3],k=Math.sign(A[0]);
  up[Z]=F?[[[A[0]*.9,H*.80,zF-.05*H],[A[0]*1.05,H*.60,zF+.05*H],.075*H*m,.062*H*m,.8],[[E[0],H*.60,zF-.01*H],v3(E,K,.12),.062*H*m,.048*t,.8]]:[[[A[0]*.9,S.cr*H*.83,zH-.01*H],[E[0]*.98,H*.57,zH+.10*H],.125*H*m,.072*H*m,.62],[[A[0]*.9,S.cr*H*.80,zH-.09*H],v3(E,K,.35),.085*H*m,.040*H,.65]];
  lo[Z]=[[v3(E,K,F?0:.1),v3(E,K,.92),(F?.056:.060)*t,.031*t,.85],[[K[0],K[1]+.012*H,K[2]],[K[0],K[1]-.03*H,K[2]+(F?.004:-.002)*H],.036*t,.030*t,F?.95:.8],[K,[G[0],G[1]+.03*H,G[2]-.004*H],.0255*t,.0235*t,.85],[G,[G[0],G[1]-.012*H,G[2]+.004*H],.031*t,.028*t,1]];}
  const hr=S.hr,HD=[[hp(.10,0),hp(.42,-.004),hr[0],mix(hr[0],hr[1],.45),.80],[hp(.42,.002),hp(.90,-.008),mix(hr[0],hr[1],.5),hr[1],S.hf||.80],[hp(.22,-hr[0]*.62),hp(.62,-hr[0]*.62),hr[0]*.62,hr[1]*.62,.72]];if(S.stop)HD.push([hp(.36,hr[0]*.45),hp(.36,hr[0]*.45),hr[0]*.5,hr[0]*.5]);
  const all=[...T,...N0.flatMap(Z=>up[Z])],k=.055*H,fT=field(all,k),n=[[30,20,11,7],[16,10,6,3],[16,11,7,5],[18,12,8,5]].map(a=>a[l]);
  yield skin(B,fT,[[0,S.yb,zH],[0,S.yb,zF]],n[0],[-.98,-.7,-.35,...lin([20,12,6,4][l]),1.35,1.7,1.98].filter((_,i,A)=>l<2||(i!==1&&i!==A.length-2)),H,(u,p)=>{
  const a=sst(-.05*H,zH*.8,p[2]),b=sst(.05*H,zF*.85,p[2]),low=sst(H*.80,H*.58,p[1]),F=p[2]>0,z=F?zF:zH+.04*H,near=exp(-sq((p[2]-z)/(.12*H)))*low*sst(.02,.06*H,abs(p[0]))*.75;return[[0,1,2,(F?(p[0]>0?10:14):(p[0]>0?18:22))],[max(0,1-a-b)*(1-near),a*(1-near),b*(1-near),near]];},coat('trunk'));
  for(const Z of N0){const a=LEG[Z],F=Z[0]==='F',E=J[a+1],K=J[a+2],G=J[a+3],cs=up[Z].concat(lo[Z]),f=field(cs,.022*H),top=v3(J[a],E,.35),vs=l?l>1?l>2?[0,.34,.66,1]:[0,.2,.36,.62,.70,.96,1.3]:[0,.14,.26,.34,.44,.56,.64,.70,.80,.92,1,1.4]:[...lin(9,0,.32),.37,.42,.48,.54,.59,.63,.67,.71,.76,.84,.90,.94,.97,1,1.3,1.7];
  skin(B,f,[top,E,K,G],n[2],vs,u=>(u<.25?.13:.10)*H,u=>{const e=u*3,i=e<1?0:e<2?1:2,w=sst(-.22,.22,e-Math.round(e)),j=Math.round(e);return j<1||j>2?[[a+clamp(i,0,3)],[1]]:[[a+j-1,a+j],[1-w,w]];},coat('leg'));
  const g=G[1],ho=S.hoof;if(ho){const z0=G[2]+.012*H;for(const s of S.cloven?[-1,1]:[0]){const w=(S.cloven?.5:1)*ho;tube(B,[[G[0]+s*ho*.52,g+.01,G[2]],[G[0]+s*ho*.54,0,z0+.012*H]],l>1?5:l?7:10,l>1?[0,1]:[0,.45,.5,1],u=>[mix(ho*.74,ho*1.12,u),mix(w*.74,w,u)],()=>[[a+3],[1]],SL.HORN,{c:u=>u<.47?[.24,.20,.17]:[.13,.11,.095],ao:u=>mix(.95,.6,u)});if(l<2)ell(B,[G[0]+s*ho*.54,.004,z0+.012*H],[w,.003,ho*1.1],a+3,SL.HORN,8,3,{c:[.1,.09,.08]});}}
  else{ell(B,[G[0],g*.55,G[2]+.035*H],[.050*t,g*.56,.085*t],a+3,SL.FUR,[12,8,6,4][l],[7,5,3,3][l],{c:d=>coat('paw')([G[0],g*.5,0],{},0)});if(l<1)for(const x of[-.024,-.008,.008,.024])ell(B,[G[0]+x*t*1.1,g*.42,G[2]+.098*H],[.0125*t,g*.42,.028*t],a+3,SL.FUR,7,5,{c:coat('paw')([0,0,0],{},0)});}}
  yield;const nk=[...neck,...HD];skin(B,field(all.concat(nk),.035*H),[neck[0][0],J[4],v3(S.ne,J[4],.04)],n[3],[...lin([14,9,5,3][l],0,1)],S.nr[0]*1.9,(u,p)=>{const w=clamp(u*2.4-.25,0,2.4),i=min(2,floor(w)),f=sst(.2,.8,w-i);return i<1?[[2,3],[1-f,f]]:i<2?[[3,4],[1-f,f]]:[[4,5],[1-f,f]];},coat('neck'));
  skin(B,field(nk.slice(1),.030*H),[hp(.08,-.01),hp(.5,-hr[0]*.16),hp(.90,-hr[1]*.22)],n[3],l>1?[-.9,-.3,.1,.45,.8,1.3,1.95]:[-.98,-.7,-.35,...lin(l?8:13),1.25,1.5,1.75,1.97],hr[0]*2.6,()=>[[5],[1]],coat('head'));
  // eyes, nostrils, ears, mane, tail
  for(const k of[1,-1]){
  if(l<2){const f=field(HD,.02),[eu,ev]=S.eye||[.36,.38],c=hp(eu,hr[0]*ev),d=[k,.18,.22];let r=0;while(f([c[0]+d[0]*r,c[1]+d[1]*r,c[2]+d[2]*r])<-.001&&r<.3)r+=.002;const e=S.er,p=[c[0]+d[0]*r-k*e*.42,c[1]+d[1]*r,c[2]+d[2]*r];ell(B,p,[e*.9,e*.78,e],5,SL.EYE,l?7:12,l?5:8,{c:[.035,.022,.015]});if(!l){tube(B,[...Array(7)].map((_,i)=>{const a=mix(-.35,PI+.35,i/6),q=hp(eu,hr[0]*ev);return[p[0]+k*e*.28,p[1]+sin(a)*e*.86,p[2]-cos(a)*e*1.12];}),6,lin(9),e*.26,()=>[[5],[1]],SL.FUR,{c:coat('lid')([0,0,0],{},0)});const g=hp(.94,hr[1]*.30,k*hr[1]*(S.hf||.8)*.62);ell(B,g,[hr[1]*.14,hr[1]*.20,hr[1]*.16],5,SL.PLAIN,7,5,{c:[.05,.035,.03]});}}
  const E=S.ear,b=J[k>0?8:9],ed=[k*sin(E[2]),cos(E[2])*cos(E[3]||0),-cos(E[2])*sin(E[3]||0)];if(l<3)grid(B,lin([9,6,3][l],-1,1),lin([7,5,3][l],-.12,1),false,(u,t,q)=>{const w=E[1]*sin(PI*clamp(.22+t*.78,0,1))*(t>.98?.2:1),c=[b[0]+ed[0]*t*E[0],b[1]+ed[1]*t*E[0],b[2]+ed[2]*t*E[0]],cup=.75*w*(u*u);q.p=[c[0]+u*w*cos(E[2])*.8,c[1]-k*u*w*sin(E[2])*.8,c[2]+cup];q.b=[k>0?8:9];q.s=SL.FUR;q.u=u*w;q.v=t;q.ao=.72+.28*abs(u);const m=coat('ear')(q.p,q,t),d=.82+.18*abs(u);q.c=m.map(v=>v*d);});
  if(S.horn&&l<3){const p0=hp(.10,hr[0]*.72,k*hr[0]*.62),h=S.horn;tube(B,h.map(v=>[p0[0]+k*v[0],p0[1]+v[1],p0[2]+v[2]]),l?5:9,lin(l?5:10),t=>mix(.027,.006,Math.pow(t,1.2)),()=>[[5],[1]],SL.HORN,{c:t=>t>.8?[.10,.085,.07]:[.40,.35,.27]});}
  if(S.antler&&l<3){const p0=hp(.06,hr[0]*.9,k*hr[0]*.45),m=[[0,0,0],[.05,.09,-.06],[.12,.20,-.10],[.15,.33,-.07],[.13,.46,-.01]],rr=(a,b,r,r2)=>rod(B,add(p0,[k*a[0],a[1],a[2]]),add(p0,[k*b[0],b[1],b[2]]),r,5,SL.HORN,l?4:6,{r2,c:[.42,.32,.22]});for(let i=0;i<4;i++)rr(m[i],m[i+1],.016-i*.002,.014-i*.002);rr(m[1],[.05,.15,.08],.009,.003);rr(m[2],[.12,.30,.06],.008,.003);rr(m[3],[.20,.43,-.12],.007,.003);}
  }
  if(S.mane){const[mw,side]=S.mane,nn=[16,10,5,3][l],tp=u=>{const c=u<.5?v3(neck[0][0],J[4],u*2):v3(J[4],S.ne,u*2-1),r=mix(S.nr[0],S.nr[1],u)*.98,a=S.na;return[0,c[1]+cos(a)*r,c[2]-sin(a)*r];};for(const e of side?[1,.55]:[1])grid(B,lin([6,4,3,2][l]),lin(nn,.12,1.04),false,(u,t,q)=>{const p=tp(t),w=mw*e*(.75+.5*h1(floor(t*nn)*3.1))*sst(.05,.25,t);q.p=side?[(.012+min(.075,u*.12))*sst(0,.3,u)*(S.nr[0]*6)*.9,p[1]+.012-u*u*w-.02*u,p[2]-.01+.02*u]:[0,p[1]-.015+u*w*cos(S.na),p[2]-u*w*sin(S.na)];const j=t<.5?3:4;q.b=[j];q.s=SL.HAIR;q.u=t*.8;q.v=u*mw;q.ao=.75+.25*u;});}
  const tb=u=>u<.45?[[6],[1]]:[[6,7],[1-sst(.45,.7,u),sst(.45,.7,u)]],j6=J[6],tl=S.tl;if(S.hairTail)tube(B,[[0,j6[1]+.03*H,j6[2]+.06*H],[0,j6[1]+.01,j6[2]-.02*H],[0,j6[1]-tl*.4,j6[2]-.055*H],[0,j6[1]-tl,j6[2]-.03*H]],[12,8,5,4][l],lin([10,7,4,3][l]),(u,a)=>(u<.3?mix(.030,.034,u/.3):mix(.034,.012,(u-.3)/.7)+.034*sin(PI*clamp((u-.3)/.75,0,1))+.006*sin(a*4))*H*.9,tb,SL.HAIR,{});else if(S.tup)tube(B,[[0,j6[1]-.04,j6[2]+.05*H],[0,j6[1]+tl*.2,j6[2]-.13*H],[0,j6[1]+tl*.62,j6[2]-.09*H],[.02,j6[1]+tl*.72,j6[2]+.10*H],[.05,j6[1]+tl*.45,j6[2]+.15*H]],[12,8,5,4][l],lin([14,9,5,4][l]),u=>(.032+.042*sin(PI*min(1,u*1.05)))*H*(1-.94*sst(.72,1,u)),tb,SL.FUR,{c:(u,a)=>coat('tail')([0,0,0],{n:[0,cos(a),0]},u)});else{tube(B,[[0,j6[1]+.02*H,j6[2]+.05*H],[0,j6[1],j6[2]-.02*H],[0,j6[1]-tl*.5,j6[2]-.035*H],[0,j6[1]-tl,j6[2]-.02*H]],[8,6,4,3][l],lin([8,6,4,3][l]),u=>mix(.022,.011,u)*H*(S.tw||1),tb,SL.FUR,{c:(u,a)=>coat('tail')([0,0,0],{n:[0,0,cos(a)]},u)});if(S.tuft)ell(B,[0,j6[1]-tl*1.05,j6[2]-.02*H],[.028,.11,.028],7,SL.HAIR,l>1?4:8,l>1?3:6);}
  if(S.gear){yield;S.gear(B,S,l,fT);}return B;
}
// something laid over the back: a cloth offset from the trunk
const pad=(B,S,l,f,z0,z1,a1,off,s,c)=>grid(B,lin([17,11,7,5][l],-a1,a1),lin([7,5,3,2][l],z0,z1),false,(a,z,q)=>{const d=[sin(a),cos(a),0];let r=.05;for(let i=0;i<30;i++){const g=f([d[0]*r,S.yb+d[1]*r,z]);if(g>-.001)break;r+=max(-g,.002);}r+=off;q.p=[d[0]*r,S.yb+d[1]*r,z];q.b=[0];q.s=s;q.u=a*.3;q.v=z;q.c=c||[1,1,1];q.ao=.95;});
const sack=(B,c,r,l,k)=>ell(B,c,r,0,SL.CC,[16,10,6,4][l],[9,7,4,3][l],{def:(p,d)=>[p[0],p[1]+(d[1]<-.4?.02:0)+.012*sin(p[2]*21+k),p[2]+.012*sin(p[1]*17+k)],c:[1.05,.98,.84]});
const GEAR={
  donkey(B,S,l,f){pad(B,S,l,f,-.30,.20,1.75,.018,SL.CC);for(const k of[1,-1]){tube(B,[[k*.40,.94,-.05],[k*.36,.52,-.05]],[16,10,7,5][l],[0,.02,.5,.97,1],(u,a)=>[(u<.01?.8:1)*mix(.26,.20,u),(u<.01?.8:1)*mix(.165,.13,u)],()=>[[0],[1]],SL.STRAW,{circ:1.2});if(l<3)for(let i=0;i<(l?3:7);i++)ell(B,[k*(.40+(h1(i*3+k)-.5)*.14),.95+h1(i)*.02,-.05+(i/(l?2:6)-.5)*.38],[.065,.055,.07],0,SL.PLAIN,l?5:8,l?4:6,{c:[.05,.048,.05]});else ell(B,[k*.40,.94,-.05],[.16,.06,.22],0,SL.PLAIN,4,3,{c:[.05,.048,.05]});}if(l<2)for(const z of[-.18,.08]){const p=[];for(let i=0;i<9;i++){const a=mix(-1.35,1.35,i/8);p.push([sin(a)*.30,.80+cos(a)*.36,z]);}tube(B,p,5,lin(9),.011,()=>[[0],[1]],SL.ROPE);}halter(B,S,l);},
  horse(B,S,l,f){pad(B,S,l,f,-.34,.26,1.5,.012,SL.CC);pad(B,S,l,f,-.20,.20,.85,.045,SL.SHOE,[1.5,1,.8]);if(l<2){for(const z of[-.20,.20])ell(B,[0,H0(S)+.065,z],[.12,.055,.035],0,SL.WOOD,10,6,{c:[.8,.6,.5]});for(const k of[1,-1]){rod(B,[k*.27,1.10,.06],[k*.33,.78,.06],.010,0,SL.SHOE,5,{c:[1.4,1,.8]});rod(B,[k*.33,.72,.0],[k*.33,.72,.12],.012,0,SL.METAL,6);rod(B,[k*.33,.78,.06],[k*.33,.72,.0],.006,0,SL.METAL,4);rod(B,[k*.33,.78,.06],[k*.33,.72,.12],.006,0,SL.METAL,4);}}if(l<3)for(const k of[1,-1])sack(B,[k*.27,1.04,-.38],[.10,.17,.15],l,k);halter(B,S,l);},
  camel(B,S,l,f){pad(B,S,l,f,-.23,.23,1.55,.03,SL.CC);for(const k of[1,-1]){sack(B,[k*.52,1.36,.0],[.22,.30,.46],l,k);if(l<2)for(const z of[-.2,.2]){const p=[];for(let i=0;i<11;i++){const a=i/10*TAU;p.push([k*.52+sin(a)*.232,1.36+cos(a)*.31,z]);}tube(B,p,5,lin(12),.012,()=>[[0],[1]],SL.ROPE);}}if(l<2)for(const z of[-.2,.2])rod(B,[-.55,1.66,z],[.55,1.66,z],.025,0,SL.WOOD,6);halter(B,S,l);},
  cart(B,S,l){const y=.66,z0=S.zH-.55,z1=z0-2.1,zw=S.zH-1.75,c=[1.1,.98,.86],W=.56;for(const k of[1,-1]){rod(B,[k*.40,S.H*.80,S.zF+.08],[k*.44,y,z0],.034,26,SL.WOOD,l?5:7,{c,r2:.042});rod(B,[k*.44,y,z0],[k*.46,y,z1],.042,26,SL.WOOD,l?5:7,{c});boxM(B,[k*W,y+.22,(z0+z1)/2],[.02,.16,1.02],26,SL.WOOD,{c});
  if(l<2)for(let i=0;i<6;i++)boxM(B,[k*(W+.03),y+.20,mix(z0-.06,z1+.06,i/5)],[.02,.25,.028],26,SL.WOOD,{c});
  const wx=k*.74;tube(B,[...Array(17)].map((_,i)=>{const a=i/16*TAU;return[wx,CR+cos(a)*(CR-.035),zw+sin(a)*(CR-.035)];}),l>1?4:6,lin([33,21,13,9][l]),.040,()=>[[27],[1]],SL.WOOD,{ref:[1,0,0],c:[.8,.72,.64]});const ns=l>1?5:15;for(let i=0;i<ns;i++){const a=i/ns*TAU;rod(B,[wx,CR,zw],[wx,CR+cos(a)*(CR-.05),zw+sin(a)*(CR-.05)],.021,27,SL.WOOD,4,{c});}rod(B,[wx-.09,CR,zw],[wx+.09,CR,zw],.085,27,SL.WOOD,l?6:12,{c:[.75,.68,.6]});ell(B,[wx+.09*k,CR,zw],[.02,.08,.08],27,SL.METAL,l?6:10,4);}
  boxM(B,[0,y+.05,(z0+z1)/2],[W,.025,1.04],26,SL.WOOD,{c});rod(B,[-.72,CR,zw],[.72,CR,zw],.04,26,SL.WOOD,6,{c:[.7,.64,.56]});for(const z of[z0,z1])boxM(B,[0,y+.18,z],[W,.13,.02],26,SL.WOOD,{c});
  tube(B,[[-.44,S.H*.83,S.zF+.10],[-.2,S.H*1.04,S.zF+.12],[.2,S.H*1.04,S.zF+.12],[.44,S.H*.83,S.zF+.10]],l>1?4:7,lin(l>1?4:9),.038,()=>[[2],[1]],SL.WOOD,{c:[.9,.78,.66]});
  const K=l>2?[[0,.30,-.35],[0,.30,.40]]:[[-.28,.22,-.70],[.27,.22,-.66],[-.27,.22,-.05],[.28,.22,0],[-.26,.22,.62],[.27,.22,.60],[0,.46,-.40],[.02,.46,.25]];for(const[x,v,z]of K)sackB(B,[x,y+v,(z0+z1)/2+z],l>2?[.5,.28,.5]:[.27,.17,.36],l,x*9+z);}
},H0=S=>S.H-.02,sackB=(B,c,r,l,k)=>ell(B,c,r,26,SL.CC,[16,10,6,4][l],[9,7,4,3][l],{def:(p,d)=>[p[0],p[1]+(d[1]<-.4?.03:0)+.014*sin(p[2]*15+k),p[2]+.014*sin(p[0]*17+k)],c:[1.1,1,.82]});
function halter(B,S,l){if(l>1)return;const{hp,hr}=S,W=u=>mix(hr[0],hr[1],u)*1.02;for(const[u,m]of[[.62,1],[.20,1.12]]){const p=[];for(let i=0;i<=12;i++){const a=i/12*TAU,r=W(u)*m;p.push(hp(u+(u<.3?.06*cos(a)-.02:0),cos(a)*r*1.02-(cos(a)<0?r*.28:0)-.004,sin(a)*r*.90));}tube(B,p,5,lin(14),.008,()=>[[5],[1]],SL.SHOE,{c:[2,1.2,.8]});}for(const k of[1,-1])rod(B,hp(.62,-.01,k*W(.62)*.92),hp(.20,-.01,k*W(.2)*1.0),.007,5,SL.SHOE,5,{c:[2,1.2,.8]});}

// ---- movement ----
function quadPose(S,kind,q){
  const P=new Pose(S.J,S.P),J=S.J,H=S.H,w=kind==='walk',wv=(k,o=0)=>sin((q*k+o)*TAU),St=w?S.stride:0,bob=w?.012*H*wv(2,.1)-.012*H:-.004*H+.002*H*wv(2);let th=0,dy=bob;
  if(kind==='sit'){th=-.62;dy=-.02*H;}P.set(0,eul(th,0,w?.018*wv(1,.12):.012*wv(1)),add(J[0],[w?.008*H*wv(1):.01*H*wv(1),dy+(th?-.17*H:0),th?.06*H:0]));P.rot(1,th*.3,w?.05*wv(1,.2):0,w?.035*wv(1,.1):0);P.rot(2,kind==='eat'?.10:0,w?-.03*wv(1,.2):0,0);
  let nd=0;if(kind==='eat'){const up=S.look?sst(.70,.76,q)-sst(.94,1,q):0;let a=0,b=2.6;const set=n=>{for(const i of[3,4,5]){P.L[i]=null;P.R[i]=null;}P.rot(3,n*.55);P.rot(4,n*.42);P.rot(5,n*-(S.hc||.18));return P.at(5,S.he)[1];};for(let i=0;i<12;i++){const m=(a+b)/2;if(set(m)>S.hr[1]*.9+.012)a=m;else b=m;}nd=mix(a+.03*wv(5),.05,up);set(nd);P.L[3]=P.L[4]=P.L[5]=null;for(const i of[3,4,5])P.R[i]=null;P.rot(3,nd*.55,.10*wv(1)*(1-up));P.rot(4,nd*.42,.08*wv(1)+.3*up*sin(q*60));P.rot(5,nd*-(S.hc||.18),.2*up*sin(q*40));}
  else{const n=w?.035*wv(2,.3):.02*wv(1),tn=w?0:.22*sst(.3,.4,q)*sst(.75,.62,q);P.rot(3,n+th*-.55,tn*.4);P.rot(4,n*.6,tn*.4);P.rot(5,-n*.8-th*.35,tn*.6);}
  P.rot(6,S.tup?0:.10+.05*wv(1),.14*wv(w?1:3));P.rot(7,0,.22*wv(w?1:3,-.12),S.tup?.12*wv(w?2:6):0);const fl=sst(.10,.13,q)-sst(.16,.2,q);P.rot(8,.06*wv(2),-.5*fl,0);P.rot(9,.06*wv(2,.3),.35*(sst(.55,.58,q)-sst(.61,.65,q)),0);
  for(const[Z,o]of[['HL',0],['FL',.25],['HR',.5],['FR',.75]]){const a=LEG[Z],F=Z[0]==='F',g=J[a+3];let to=g.slice(),pt=0,zz=0;if(w){const s=step(q+o,St,.64,.065*H,0);zz=s[0];const u=((q+o)%1-.64)/.36;if(u>0)pt=.75*sin(PI*min(1,u*1.25))*(u<.8?1:0);to=[g[0],g[1]+s[1],g[2]+zz];}else if(th&&!F)to=[g[0]*1.35,g[1],g[2]+.30*H];
  const leg=F?.52*H:.54*H;P.rot(a,F?-zz/leg*.42-th*.72:-zz/leg*.30+(th?-1.25:0),0,0);P.ik(a+1,a+2,a+3,to,F?[0,0,1]:[0,.0,-1]);P.set(a+3,eul(pt,0,0),P.T[a+3]);}
  if(S.cart){P.set(26,eul(0,0,.006*wv(2)),add(J[26],[0,.004*wv(4),0]));P.set(27,eul(q*TAU/15*S.spk,0,0),J[27].slice());}return P;
}
// ---- birds: body, neck and head on one field; bones 0 body 1 neck 2 head 3 tail 4/5 6/7 legs 8/9 wings ----
function birdRig(S){const y=S.y,s=S.s;S.J=[[0,y,0],[0,y+.05*s,.085*s],S.hd,[0,y+.035*s,-.10*s],[.032*s,y-.02*s,.0],[.034*s,y-.095*s,-.012*s],[-.032*s,y-.02*s,0],[-.034*s,y-.095*s,-.012*s],[.06*s,y+.05*s,.05*s],[-.06*s,y+.05*s,.05*s]];while(S.J.length<30)S.J.push([0,0,0]);S.P=[-1,0,1,0,0,4,0,6,0,0,...Array(20).fill(-1)];return S;}
function*birdMesh(S,l){
  const B=new MB(),s=S.s,y=S.y,h=S.hd,C=S.col,n=[16,11,7,5][l],f=field([[[0,y,.045*s],[0,y+.012*s,-.075*s],.072*s,.045*s,.84],[[0,y+.012*s,-.07*s],[0,y+.045*s,-.14*s],.040*s,.016*s,1],[[0,y+.035*s,.075*s],v3(S.J[1],h,.92),.044*s,.019*s,.9],[h,[0,h[1]-.002,h[2]+.012*s],.023*s,.018*s,.85]],.035*s),cl=p=>(q,_,t)=>C(p,q,t);
  yield skin(B,f,[[0,y,.06*s],[0,y+.005*s,-.05*s],[0,y+.04*s,-.13*s]],n+2,[-.98,-.6,-.3,...lin([9,6,4,3][l]),1.4,1.9],.09*s,(t,p)=>{const w=sst(.55,.95,t);return[[0,3],[1-w,w]];},cl('body'),SL.FEATHER);
  skin(B,f,[[0,y+.03*s,.06*s],v3(S.J[1],h,.5),h],n,[...lin([8,5,4,3][l]),1.3,1.65,1.97],.06*s,t=>{const a=sst(0,.35,t),b=sst(.7,.95,t);return[[0,1,2],[1-a,a*(1-b),a*b]];},cl('neck'),SL.FEATHER);
  const bk=S.beak,hz=h[2]+.014*s;tube(B,[[0,h[1]-.002*s,hz],[0,h[1]-(bk[3]||.006)*s,hz+bk[0]*s]],l?4:7,[0,.5,1],t=>[mix(bk[2],bk[2]*.45,t)*s,mix(bk[1],bk[4]||.001,t)*s],()=>[[2],[1]],SL.PLAIN,{c:bk[5],ref:[0,1,0]});
  if(l<2)for(const k of[1,-1])ell(B,[k*.0175*s,h[1]+.005*s,h[2]+.010*s],[.003*s,.0042*s,.0042*s],2,SL.EYE,6,4,{c:[.03,.02,.015]});
  if(S.comb){grid(B,[0,1],lin(l>1?3:8),false,(u,t,q)=>{q.p=[0,h[1]+(.014+u*(.012+.012*abs(sin(t*11)))*sin(PI*clamp(t,.08,.95))*S.comb)*s,h[2]+mix(.026,-.022,t)*s];q.b=[2];q.s=SL.PLAIN;q.c=[.42,.05,.035];});if(l<2)for(const k of[1,-1])ell(B,[k*.007*s,h[1]-.024*s,h[2]+.020*s],[.004*s,.013*s*S.comb,.007*s],2,SL.PLAIN,6,4,{c:[.42,.05,.035]});}
  for(const k of[1,-1]){grid(B,lin([7,5,3,3][l],-1,1),lin([8,6,4,3][l]),false,(u,t,q)=>{const w=.046*s*sin(PI*mix(.22,.97,t));q.p=[k*(.063+.010*(1-u*u)-.030*t*t)*s,y+(.026+.010*t)*s+u*w,(.062-t*.19)*s];q.b=[k>0?8:9];q.s=SL.FEATHER;q.c=C('wing',q.p,t);q.ao=.8+.2*u;q.u=u*.05;q.v=t*.2;});
  if(S.legs){const b=k>0?4:6,A=S.J[b+1],c=S.legs;if(l<3)tube(B,[[A[0],y-.02*s,0],A],l>1?4:7,[0,.5,1],t=>mix(.030,.010,t)*s,()=>[[b],[1]],SL.FEATHER,{c:C('body',[0,0,0],.5)});rod(B,A,[A[0],.008*s,A[2]+.012*s],.0045*s,b+1,SL.PLAIN,l?3:5,{c});if(l<2)for(const a of[-.6,0,.6,PI])rod(B,[A[0],.006*s,A[2]+.012*s],[A[0]+sin(a)*.034*s,.003,A[2]+(.012+cos(a)*(a>1?.018:.040))*s],.0038*s,b+1,SL.PLAIN,4,{c,r2:.002*s});}}
  const tn=S.tail;for(let i=0;i<(l>1?3:tn[0]);i++){const a=(i/((l>1?3:tn[0])-1)-.5)*tn[1],L=tn[2]*(1-.25*abs(a/tn[1]))*s;grid(B,[-1,1],lin(l>1?3:6),false,(u,t,q)=>{const w=(tn[3]?.016:.011)*s*sin(PI*mix(.25,.93,t)),e=mix(.35,1.75,i/((l>1?3:tn[0])-1)),g=e-1.9*t,z=-.12*s-L*(tn[3]?(sin(e)-sin(g))/1.9:t*.9),yy=y+.045*s+L*(tn[3]?(cos(g)-cos(e))/1.9:t*tn[4]);q.p=tn[3]?[(i%3-1)*.008*s,yy+u*w*cos(g),z+u*w*sin(g)]:[sin(a)*L*t*.5+u*w,yy,z];q.b=[3];q.s=SL.FEATHER;q.c=C('tail',q.p,t);q.u=u*.01;q.v=t*.1;});}
  return B;
}
function birdPose(S,kind,q){
  const P=new Pose(S.J,S.P),s=S.s,wv=(k,o=0)=>sin((q*k+o)*TAU),J=S.J;let by=0,pitch=0,nx=0,hx=0,ty=0;
  if(kind==='walk'){by=.004*s*wv(2);nx=.16*wv(2,.1);hx=-nx;}else if(kind==='swim'){by=.004*s*wv(1);pitch=.025*wv(1,.2);ty=.35*sst(.4,.5,q)*sst(.8,.7,q);nx=.05*wv(2);}else{const pk=sst(.10,.16,q)*sst(.44,.38,q)+sst(.60,.64,q)*sst(.86,.82,q),tap=pk*(.5+.5*sin(q*TAU*14));pitch=.42*pk;nx=pk*(S.pk||1.55)+tap*.22;hx=-pk*.25;ty=(1-pk)*.5*sin(q*37);}
  P.set(0,eul(pitch,0,kind==='walk'?.05*wv(1):0),add(J[0],[0,by,0]));P.rot(1,nx,ty*.5);P.rot(2,hx,ty*.6);P.rot(3,-.06*wv(1),0);for(const[b,o]of[[4,0],[6,.5]]){const d=kind==='walk'?step(q+o,S.stride,.6,.018*s,0)[0]:0,u=((q+o)%1-.6)/.4;P.set(b+1,eul(kind==='walk'&&u>0?.8*sin(PI*u):0,0,0),[J[b+1][0],J[b+1][1]+(u>0&&kind==='walk'?.02*s*sin(PI*u):0),J[b+1][2]+d]);}return P;
}

// ---- species ----
const inv=(y,a,b)=>sst(b,a,y),dk=(k,c)=>c.map(v=>1+(v-1)*k),mx3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const HX={H:1.44,L:1.50,x:.165,kn:.30,ft:.085,dp:.47,cr:1.0,tr:[[.225,.31],[.255,.30],[.235,.255]],na:.92,nl:.74,nr:[.235,.135],ha:.85,hl:.56,hr:[.128,.066],er:.024,ear:[.17,.042,.22,.1],tl:.85,hairTail:1,lt:1,hoof:.056,mane:[.26,1],stride:1.55,gear:GEAR.horse,look:1};
const SP={
  horse:HX,
  donkey:{H:1.06,L:1.10,x:.125,kn:.30,ft:.085,dp:.47,cr:1.0,tr:[[.165,.225],[.20,.23],[.17,.19]],na:.72,nl:.50,nr:[.165,.105],ha:.82,hl:.47,hr:[.112,.062],er:.021,ear:[.27,.048,.34,.12],tl:.55,tuft:1,tw:.8,lt:.98,hoof:.038,mane:[.075,0],stride:1.1,gear:GEAR.donkey,sway:.6},
  ox:{H:1.32,L:1.62,x:.19,kn:.27,hk:.36,ft:.075,dp:.52,cr:.99,tr:[[.27,.345],[.31,.35],[.255,.25]],na:.10,nl:.56,nr:[.235,.160],nb:.78,ha:.66,hl:.54,hr:[.142,.094],hf:1.0,er:.024,ear:[.19,.055,1.45,.3],tl:.86,tuft:1,lt:1.12,mus:.95,hoof:.062,cloven:1,dewlap:.10,horn:[[0,0,0],[.12,.03,0],[.23,.10,.03],[.27,.23,.07],[.23,.33,.10]],stride:1.25,br:1.15},
  camel:{H:1.78,L:1.55,x:.19,kn:.34,hk:.42,ft:.07,dp:.42,cr:.97,tr:[[.25,.34],[.30,.36],[.21,.24]],na:.80,nl:1.08,nm:.16,nr:[.19,.105],nb:.74,nf:.75,ha:.25,hl:.50,hr:[.115,.068],er:.023,ear:[.10,.035,.4,.3],tl:.5,tuft:1,tw:.7,lt:.80,hoof:.085,hump:[[.36,.17],[-.36,.17]],stride:1.8,gear:GEAR.camel,mus:.8},
  dog:{H:.52,L:.60,x:.068,kn:.33,hk:.36,ft:.09,dp:.44,cr:.98,tr:[[.080,.118],[.082,.102],[.075,.085]],na:.92,nl:.19,nr:[.080,.062],ha:.16,hl:.21,hr:[.056,.025],stop:1,eye:[.44,.30],er:.0085,ear:[.075,.034,.25,-.1],tl:.26,tup:1,lt:1.0,stride:.62,mus:.9},
  deer:{hc:.42,H:.92,L:.92,x:.10,kn:.36,hk:.45,ft:.09,dp:.38,cr:1.03,tr:[[.120,.165],[.135,.165],[.125,.145]],na:1.05,nl:.46,nr:[.105,.062],ha:.52,hl:.29,hr:[.066,.031],er:.017,ear:[.15,.042,.75,.2],tl:.15,tw:2,lt:.72,mus:.8,hoof:.022,cloven:1,stride:1.05,look:1,sway:.6}
};
SP.buck=Object.assign({},SP.deer,{antler:1});SP.oxcart=Object.assign({},SP.ox,{cart:1,gear:GEAR.cart,spk:Math.round(SP.ox.stride/CR/(TAU/15))});SP.oxcart.stride=SP.oxcart.spk*TAU/15*CR;
const nz=p=>vn(p[0]*5+p[2]*7,p[1]*7+3),under=(S,p,a)=>sst(.62,.50,p[1]/S.H)*a;
const eq=(S,dark,muz)=>(k,p,q)=>{const n=.90+.2*nz(p),y=p[1]/S.H;if(k==='leg')return dk(1,mx3([n,n,n],dark,sst(.42,.24,y)));if(k==='head'){const u=-((p[1]-S.ne[1])*sin(S.ha)-(p[2]-S.ne[2])*cos(S.ha))/S.hl;return mx3([n,n,n],muz,sst(.62,.86,u));}if(k==='lid')return dark;if(k==='tail')return[.7,.7,.7];if(k==='trunk')return mx3([n,n,n],muz,under(S,p,S.belly||.15));return[n,n,n];};
SP.horse.col=eq(SP.horse,[.42,.38,.36],[.62,.56,.54]);SP.donkey.belly=.85;SP.donkey.col=(k,p,q)=>{const b=eq(SP.donkey,[1.05,1.05,1.02],[1.6,1.55,1.45])(k,p,q);if(k==='trunk'&&p[1]>SP.donkey.H*.9)return b.map(v=>v*mix(1,.5,sst(.035,.012,abs(p[0]))));return b;};SP.ox.col=SP.oxcart.col=eq(SP.ox,[.80,.78,.76],[.72,.64,.60]);SP.camel.col=(k,p)=>{const n=.88+.24*nz(p),y=p[1];return[n,n,n].map(v=>v*(k==='trunk'&&y>1.75?.72:k==='neck'&&p[1]<1.5?.8:1));};
SP.dog.col=(k,p,q)=>{const lt=[1.5,1.45,1.35];if(k==='paw'||k==='lid')return lt;if(k==='trunk')return mx3([1,1,1],lt,under(SP.dog,p,1));if(k==='leg')return mx3([1,1,1],lt,sst(.6,.3,p[1]/.52));if(k==='neck')return mx3([1,1,1],lt,q.n[1]<-.1?.9:0);if(k==='head'){const z=(p[2]-SP.dog.ne[2])/.21;return z>.97&&q.n[1]>-.35?[.12,.1,.1]:mx3([1,1,1],lt,sst(-.05,-.45,q.n[1])+sst(.45,.8,z)*.4);}if(k==='tail')return q.n[1]<0?lt:[1,1,1];return[.9,.85,.8];};
SP.deer.col=SP.buck.col=(k,p,q)=>{const lt=[1.6,1.55,1.5],n=.92+.16*nz(p);if(k==='trunk'){const r=sst(-.46,-.52,p[2]/.92)*sst(.45,.1,abs(p[0])*9);return mx3([n,n,n],lt,max(under(SP.deer,p,1),r));}if(k==='neck')return mx3([n,n,n],lt,q.n[2]>.6&&q.n[1]<.2?.5:0);if(k==='head'){const z=(p[2]-SP.deer.ne[2])/.25;return z>.98?[.15,.13,.13]:mx3([n,n,n],lt,sst(-.2,-.7,q.n[1]));}if(k==='leg')return mx3([n,n,n],[1.1,1.1,1.1],sst(.5,.3,p[1]));return[n,n,n];};
const BD={
  hen:{s:1.18,y:.205,hd:[0,.335,.125],beak:[.022,.0065,.006,.008,0,[.50,.36,.16]],comb:.8,legs:[.55,.40,.16],tail:[6,.9,.10,0,.75],stride:.20,col:(k,p,t)=>k==='neck'?[1.25,1.15,.95]:k==='tail'?[.35,.3,.28]:k==='wing'?mx3([.9,.85,.8],[.5,.42,.38],t):[1,1,1]},
  cock:{s:1.42,y:.265,hd:[0,.465,.150],beak:[.024,.008,.007,.010,0,[.50,.36,.16]],comb:1.7,legs:[.55,.40,.16],tail:[9,.7,.25,1],stride:.27,pk:1.9,col:(k,p,t)=>k==='neck'?mx3([1.5,.85,.35],[1.6,1.15,.5],t):k==='tail'?[.10,.16,.14]:k==='wing'?mx3([1.2,.5,.25],[.12,.18,.18],sst(.4,.6,t)):[.42,.22,.16]},
  duck:{s:1.5,y:.075,hd:[0,.285,.165],beak:[.055,.007,.013,.010,.003,[.55,.42,.12]],tail:[5,.8,.07,0,.45],stride:.5,col:(k,p,t)=>k==='neck'?(t>.55?[.12,.22,.16]:t>.45?[1.4,1.4,1.35]:[.55,.40,.32]):k==='tail'?[.25,.23,.22]:k==='wing'?mx3([.85,.80,.74],[.42,.38,.36],t):[1,.97,.92]},
  duckF:{s:1.42,y:.072,hd:[0,.27,.155],beak:[.052,.007,.013,.010,.003,[.45,.30,.12]],tail:[5,.8,.06,0,.4],stride:.5,col:(k,p,t)=>{const n=.6+.6*vn(p[2]*60,p[1]*60+p[0]*40);return[n*.72,n*.56,n*.42];}}
};
const hx=LIFE.hx,T=LIFE.DYE;T.horse={a:hx('5d3f2b 3a2a20 7a5638 6e6760 4b382c'),b:hx('6d4334'),c:hx('6b2c2a 38475e 7a6238')};T.donkey={a:hx('6f675f 594e45 7f766c 4c423a'),b:hx('5a5248'),c:hx('6a4a36 4b5560 77705c')};T.ox={a:hx('7d5836 6a4628 8f6a42 4a3b30'),b:hx('5a5248'),c:hx('9d8c68 a8987a 8a7a5c')};T.camel={a:hx('8c6b46 7d5c3a'),b:hx('6d4334'),c:hx('7b3a30 8b8068 6a5a42')};T.dog={a:hx('a07444 3c342e 8a6238 c0a37c 5a4636'),b:hx('5a5248'),c:hx('5a5248')};T.deer={a:hx('85603e 7a5638 8f6a46'),b:hx('5a5248'),c:hx('5a5248')};T.hen={a:hx('8a5c36 a98a5e 5f4634 b8ab94 3f3632'),b:hx('5a5248'),c:hx('5a5248')};T.duck={a:hx('9a948a b5b0a4'),b:hx('5a5248'),c:hx('5a5248')};
const reg=(k,S,tint,D,gen,poses)=>{const L=S.H||S.s*.3;for(const[c,dur,n]of poses)MO.reserve(k+c,n,q=>(S.H?quadPose:birdPose)(S,c,q),{stride:c==='walk'?S.stride:0,dur,id:k+c});LIFE.models[k]={gen:l=>gen(S,l),D:Object.assign({R:{id:'Q'},walk:k+poses[0][0],stand:poses.slice(1).map(p=>k+p[0]),tint,solo:1,sc:[.95,1.05]},D)};if(!D.set.h)D.set.h=L*.7;};
const Wk=['walk',1,24],ST=['idle',7,28],ET=['eat',11,44];
for(const k in SP)quad(SP[k]);
reg('horse',SP.horse,'horse',{set:{r:1.5,big:2.2,rad:.55,wide:1.6}},quadMesh,[Wk,ST]);reg('donkey',SP.donkey,'donkey',{set:{r:1.15,big:1.9,rad:.6}},quadMesh,[Wk,ST]);reg('ox',SP.ox,'ox',{set:{r:1.5,big:2.2,rad:.6}},quadMesh,[Wk,ET,ST]);reg('oxcart',SP.oxcart,'ox',{set:{r:3.4,big:2.6,rad:.8,wide:1.4}},quadMesh,[Wk,ST]);reg('camel',SP.camel,'camel',{set:{r:1.8,big:2.4,rad:.7}},quadMesh,[Wk,ST]);reg('dog',SP.dog,'dog',{set:{r:.6,big:.9,rad:.25}},quadMesh,[Wk,ST,['sit',6,24]]);reg('deer',SP.deer,'deer',{set:{r:1,big:1.5}},quadMesh,[Wk,ET]);reg('buck',SP.buck,'deer',{set:{r:1.1,big:1.6}},quadMesh,[Wk,ET]);
for(const k in BD){birdRig(BD[k]);const d=/duck/.test(k);reg(k,BD[k],d?'duck':'hen',{set:{r:.35,big:.55,rad:.12}},birdMesh,d?[['swim',5,24],['swim',5,24]]:[Wk,['peck',9,72]]);}
// sedan chair: lacquered box, curtained windows, hipped roof, two poles on the bearers' shoulders
LIFE.models.sedan={D:{R:{id:'Q'},walk:'bear',stand:['bear'],tint:'rich',solo:1,sc:[1,1.001],set:{r:2.4,h:1,big:1.8,rad:.7}},gen:function*(l){
  const B=new MB(),b=25,W=[.62,.42,.34],bx=(c,h,s,o)=>boxM(B,c,h,b,s,o);bx([0,.46,0],[.46,.035,.56],SL.WOOD,{c:W});for(const x of[-1,1])for(const z of[-1,1]){bx([x*.43,1.0,z*.53],[.028,.56,.028],SL.WOOD,{c:W});rod(B,[x*.43,.02,z*.53],[x*.43,.46,z*.53],.024,b,SL.WOOD,5,{c:W});}
  for(const k of[-1,1]){bx([k*.43,.70,0],[.014,.22,.52],SL.WOOD,{c:W.map(v=>v*1.2)});rod(B,[k*.50,1.12,-1.85],[k*.50,1.12,1.85],.034,b,SL.WOOD,l>1?5:8,{c:[1.1,.9,.7]});if(l<2)for(let i=1;i<6;i++)bx([k*.43,1.18,-.50+i*.167],[.010,.27,.012],SL.WOOD,{c:W});}
  const cur=(p0,p1)=>grid(B,lin(l>1?5:25),lin(3),false,(u,t,q)=>{const f=.012*sin(u*TAU*6),p=v3(p0,p1,u),nx=p1[2]-p0[2],nz2=p0[0]-p1[0],L=hypot(nx,nz2);q.p=[p[0]+nx/L*f,mix(1.48,p0[1],t),p[2]+nz2/L*f];q.b=[b];q.s=SL.CA;q.u=u*L;q.v=q.p[1];q.ao=.75+22*f;});cur([-.41,.52,.54],[.41,.52,.54]);cur([.41,.93,.5],[.41,.93,-.5]);cur([-.41,.93,-.5],[-.41,.93,.5]);bx([0,.98,-.53],[.42,.5,.012],SL.WOOD,{c:W});
  grid(B,ring(l>1?8:32).map(a=>a+PI/4*0),lin(l>1?3:7),true,(a,t,q)=>{const c=cos(a),s=sin(a),m=1/max(abs(c),abs(s)),r=mix(.66,.05,Math.pow(t,.75)),e=1+.10*sst(1.15,1.42,m)*(1-t);q.p=[s*m*r*.86*e,1.50+.30*Math.pow(t,1.5)+.05*sst(1.15,1.42,m)*(1-t),c*m*r*e];q.b=[b];q.s=SL.CC;q.u=a*.6;q.v=t*.7;q.c=[.6,.6,.6];q.ao=.8+.2*t;});ell(B,[0,1.86,0],[.05,.07,.05],b,SL.METAL,8,6,{c:[1.6,1.2,.6]});return B;}};

// =====================================================================================================
// 牲口進場：商隊、驢隊、轎子照原來的位置；另外按水、路、屋的現況放狗、雞、鴨、鹿、牛
// =====================================================================================================
const Q=XX.qingming,O=Q.O,person=LIFE.person,hL=LIFE.hL,OXw=O.x;
LIFE.animal=(k,b)=>person(k,b);
LIFE.beast=(a,i)=>{const b={P:a.P,s:a.s,dir:a.dir,spd:a.spd,lat:a.lat};if(a.m==='donkey'||a.m==='camel')person(a.m,b);else if(a.m==='sedan'){const c=person('sedan',b);for(const[d,x]of[[1.55,.50],[-1.55,.50],[1.55,-.50],[-1.55,-.50]]){const p=person('bearer',Object.assign({},b,{lat:a.lat+x}));p.lead=c;p.ds=d;p.spd=c.spd;p.cw=MO.CL.bear;}}};
const wet=(x,z)=>hL(OXw-x,z-O.z)<-.6,free=(x,z,r)=>!Q.blocked(x,z,null,r)&&!Q.occupied(x,z);
// stroll about a home spot, rest and feed in between; shy creatures move away from the player
function roam(a,now,dt,close){
  const P=S.player;if(a.u0==null){a.u0=a.X;a.v0=a.Z;a.tw=now+2+a.seed*9;a.mv=0;a.go=1;a.cy=a.wet||hL(OXw-a.X,a.Z-O.z)+O.y;a.Y=a.cy;}
  const fd=a.shy?hypot(P.x-a.X,P.z-a.Z):99,flee=fd<a.shy;if(now>a.tw||(flee&&a.fl!==1)){a.fl=flee?1:0;for(let i=0;i<6;i++){const n=++a.k*1.7+a.seed*91,an=flee?atan2(a.X-P.x,a.Z-P.z)+(h1(n)-.5)*1.6:h1(n)*TAU,r=flee?a.shy*.8:sqrt(h1(n+5))*a.rng,x=flee?a.X+sin(an)*r:a.u0+sin(an)*r,z=flee?a.Z+cos(an)*r:a.v0+cos(an)*r;if([.35,.7,1].every(t=>a.ok(mix(a.X,x,t),mix(a.Z,z,t)))){a.tx=x;a.tz=z;a.on=1;a.t0=now;break;}}a.tw=now+(flee?2:6+h1(a.k*3.3+a.seed)*a.rest);}
  let want=0;if(a.on){const dx=a.tx-a.X,dz=a.tz-a.Z,d=hypot(dx,dz);if(d<.12+a.v*.2||now-a.t0>25)a.on=0;else{const w=atan2(dx,dz);let e=(w-a.W)%TAU;if(e>PI)e-=TAU;if(e<-PI)e+=TAU;const t=min(dt,.2),tr=clamp(e,-1.9*t,1.9*t);a.W+=tr;want=abs(e)<1.2?1:.35;const v=a.v*(a.fl?2.2:1)*a.mv*t;a.X+=sin(a.W)*v;a.Z+=cos(a.W)*v;a.ph=(a.ph+v/a.stride)%1;if(!a.wet){const y=hL(OXw-a.X,a.Z-O.z)+O.y;a.Y+=(y-a.Y)*min(1,t*8);const f=.4*a.sc;if(close)a.sl=clamp((hL(OXw-a.X-sin(a.W)*f,a.Z+cos(a.W)*f-O.z)-hL(OXw-a.X+sin(a.W)*f,a.Z-cos(a.W)*f-O.z))/(2*f),-.6,.6);}}}
  a.mv+=(want-a.mv)*min(1,min(dt,.2)*4);if(a.mv<.01)a.mv=0;
}
LIFE.extras=()=>{
  let n=0;const r=()=>h1(++n*3.917+77),put=(k,x,z,o)=>{if(!o.ok(x,z))return null;const a=person(k,{x:0,y:0,z:0,yaw:0,fn:roam});Object.assign(a,{X:x,Z:z,Y:0,W:r()*TAU,k:floor(r()*99)},o);roam(a,0,0,false);a.sl=0;return a;};
  const dry=(x,z)=>free(x,z,.35)&&hL(OXw-x,z-O.z)>.3,st=LIFE.A.filter(a=>a.x!=null&&a.y<1&&!a.P&&!a.boat&&!a.fn),at=i=>{const s=st[floor(h1(i*5.31+2)*st.length)];return[OXw-s.x,s.z+O.z];};if(!st.length)return;
  let c=0;for(let i=0;i<60&&c<15;i++){const[x,z]=at(i);if(put('dog',x+(r()-.5)*5,z+(r()-.5)*5,{ok:dry,rng:6,v:.75,rest:16}))c++;}
  c=0;for(let i=0;i<90&&c<11;i++){const[x0,z0]=at(i+300),an=r()*TAU,x=x0+sin(an)*7,z=z0+cos(an)*7;if(Q.road(x,z)<.5||!put(r()<.8?'cock':'hen',x,z,{ok:dry,rng:3,v:.32,rest:8}))continue;c++;for(let j=0;j<4;j++)put('hen',x+(r()-.5)*3,z+(r()-.5)*3,{ok:dry,rng:3,v:.3,rest:7});}
  const R=Q.QM.RIVER,boats=Q.QM.AG().filter(b=>LIFE.boats[b.m]&&!b.P);for(let i=0;i<9&&R;i++){const p=R.pts[floor((.08+.84*(i+r()*.7)/9)*R.pts.length)],sd=r()<.5?1:-1,cx=OXw-p[0],cz=p[1]+O.z+sd*4.6;if(boats.some(b=>hypot(b.x-p[0],b.z+O.z-cz)<13))continue;const ok=(x,z)=>wet(x,z)&&[-1,1].every(k=>wet(x+k*1.2,z)&&wet(x,z+k*1.2));for(let j=0;j<4;j++){const a=put(j%3?'duckF':'duck',cx+(r()-.5)*3,cz+(r()-.5)*2,{ok,rng:5,v:.35,rest:5,wet:O.y});}}
  const wild=(x,z)=>dry(x,z)&&Q.road(x,z)>6&&Q.inPlain(x+12,z+12)&&Q.inPlain(x-12,z-12),spot=()=>{for(let i=0;i<40;i++){const x=O.x+(r()-.5)*940,z=O.z+(r()-.5)*940;if(wild(x,z)&&wild(x+5,z)&&wild(x,z+5)&&abs(hL(OXw-x,z-O.z)-hL(OXw-x-6,z-O.z))<1.2)return[x,z];}return null;};
  for(let i=0;i<6;i++){let p;for(let k=0;k<12;k++){p=spot();if(p&&Q.treeNear(p[0],p[1],16))break;}if(p)for(let j=0;j<4;j++)put(j?'deer':'buck',p[0]+(r()-.5)*9,p[1]+(r()-.5)*9,{ok:wild,rng:9,v:.7,rest:14,shy:9});}
  for(let i=0;i<5;i++){const p=spot();if(p)for(let j=0;j<2;j++)put('ox',p[0]+j*4,p[1]+(r()-.5)*5,{ok:wild,rng:6,v:.5,rest:24});}
  const M=Q.QM.ROADS[0][0];for(let i=0;i<4&&M;i++){const s=M.len*(.12+.22*i),dir=i%2?1:-1,k=i%2?'horse':'oxcart',b={P:M,s,dir,spd:i%2?.95:.7,lat:dir*-1.15},a=person(k,b),p=person(i%2?'traveller':'farmer',Object.assign({},b,{lat:b.lat+dir*(i%2?.72:.95)}));p.lead=a;p.ds=i%2?.9:.7;p.spd=a.spd;}
};
