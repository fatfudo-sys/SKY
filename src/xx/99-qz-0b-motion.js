// 99-qz-0b-motion.js — 青州人物的動作：每個動作在載入時算成骨架矩陣表（一列＝一格），畫面上由 GPU 取用
//   走路的腳用反向運動學釘在地上：支撐腳在地面座標不動，步距（stride）與位移同步，因此不會滑步。
//   LIFE.motion { CL: {name:{row,n,dur,stride}}, bake() → Float32Array, W, H, bakeAnimal(def) }
const XX=window.XX;if(!XX||!XX.qzLife||!XX.qzLife.fig)return;
const LIFE=XX.qzLife,{RIGS,BN,PAR,NAMES}=LIFE.fig,{clamp,mix,sst,h1,sin,cos,abs,min,max,hypot,PI,TAU}=LIFE.U,{sqrt,acos,atan2,pow,exp}=Math;
const NB=30,sq=x=>x*x;

// ---- small matrix kit: rotations are 3×3 row-major arrays of 9 ----
const I3=[1,0,0,0,1,0,0,0,1];
const eul=(x,y,z)=>{const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);return[c*e+d*b*f,d*b*e-c*f,d*a,a*f,a*e,-b,c*b*f-d*e,d*f+c*b*e,c*a];}; // Ry·Rx·Rz
const mul=(A,B)=>{const r=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)r[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j];return r;};
const app=(A,v)=>[A[0]*v[0]+A[1]*v[1]+A[2]*v[2],A[3]*v[0]+A[4]*v[1]+A[5]*v[2],A[6]*v[0]+A[7]*v[1]+A[8]*v[2]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],scl=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l];},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// rotation that carries (direction d0, reference r0) onto (d1, r1)
const basis=(d,r)=>{const y=nrm(d),x=nrm(sub(r,scl(y,dot(r,y)))),z=crs(x,y);return[x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]];};
const tr=A=>[A[0],A[3],A[6],A[1],A[4],A[7],A[2],A[5],A[8]];
const carry=(d0,r0,d1,r1)=>mul(basis(d1,r1),tr(basis(d0,r0)));

// ---- one pose ----
class Pose{
  constructor(J,par){this.J=J;this.par=par;this.n=J.length;this.R=new Array(this.n);this.T=new Array(this.n);this.L=new Array(this.n);this.reset();}
  reset(){for(let i=0;i<this.n;i++){this.R[i]=null;this.T[i]=null;this.L[i]=null;}this.off=[0,0,0];this.rt=I3;this.S={};return this;}
  rot(i,x,y=0,z=0){const m=eul(x,y,z);this.L[i]=this.L[i]?mul(this.L[i],m):m;}
  // world transform (rotation about the joint + position of the joint)
  get(i){if(this.R[i])return this;const p=this.par[i];if(p<0){this.R[i]=this.L[i]||I3;this.T[i]=add(this.J[i],this.off);}else{this.get(p);this.R[i]=this.L[i]?mul(this.R[p],this.L[i]):this.R[p];this.T[i]=add(this.T[p],app(this.R[p],sub(this.J[i],this.J[p])));}return this;}
  pos(i){this.get(i);return this.T[i];}
  at(i,p){this.get(i);return add(this.T[i],app(this.R[i],sub(p,this.J[i])));} // where a bind-space point goes
  set(i,R,T){this.R[i]=R;if(T)this.T[i]=T;else{const p=this.par[i];this.get(p);this.T[i]=add(this.T[p],app(this.R[p],sub(this.J[i],this.J[p])));}}
  // two-bone limb a→b→c so that c lands on `to`; pole = direction the middle joint bends to
  ik(a,b,c,to,pole,ref){
  const J=this.J,A=this.pos(a),u=sub(J[b],J[a]),v=sub(J[c],J[b]),l1=len(u),l2=len(v);let d=sub(to,A),L=clamp(len(d),abs(l1-l2)+.01,(l1+l2)*.9995);d=nrm(d);
  const x=(l1*l1-l2*l2+L*L)/(2*L),h=sqrt(max(l1*l1-x*x,0)),p=nrm(sub(pole,scl(d,dot(pole,d)))),M=add(A,add(scl(d,x),scl(p,h))),E=add(A,scl(d,L)),r=ref||[0,0,1];
  this.set(a,carry(u,r,sub(M,A),p),A);this.T[b]=M;this.R[b]=carry(v,r,sub(E,M),p);this.T[c]=E;return E;
  }
  write(out,o){for(let i=0;i<NB;i++){let R=I3,T=[0,0,0];if(i<this.n){this.get(i);R=this.R[i];const s=this.S[i];if(s)R=[R[0]*s[0],R[1]*s[1],R[2]*s[2],R[3]*s[0],R[4]*s[1],R[5]*s[2],R[6]*s[0],R[7]*s[1],R[8]*s[2]];T=sub(this.T[i],app(R,this.J[i]));}for(let k=0;k<3;k++){out[o++]=R[k*3];out[o++]=R[k*3+1];out[o++]=R[k*3+2];out[o++]=T[k];}}}
}

// =====================================================================================================
// 1. 人的動作
// =====================================================================================================
const wave=(p,k=1,o=0)=>sin((p*k+o)*TAU);
// foot of a walking leg: q = 0..1 (0 = heel strike) → [z, y, pitch] of the ankle. The sole stays put while it bears weight; at the end it rolls over the ball of the toes.
function step(q,S,duty,lift,toe,s=1){
  q-=Math.floor(q);const f=S*duty*.42,bk=f-S*duty,roll=th=>[(.12*(1-cos(th))+.07*sin(th))*s,(.12*sin(th)-.07*(1-cos(th)))*s],off=.92*toe,hs=-.32*toe;
  if(q<duty){const t=q/duty;if(t<.16)return[f-S*q,.018*s*toe*(1-t/.16),hs*(1-t/.16)];const th=off*pow(sst(.52,1.06,t),1.25),r=th>0?roll(th):[0,0];return[f-S*q+r[0],r[1],th];}
  const t=(q-duty)/(1-duty),th=off*pow(sst(.52,1.06,1),1.25),r=roll(th),e=t*t*(3-2*t);return[mix(bk+r[0],f,mix(t,e,.72)),mix(r[1],.018*s*toe,sst(0,1,t))+lift*pow(sin(PI*pow(t,.85)),1.2),mix(th,hs,sst(0,.72,t))];
}
function human(R,c,ph){
  const s=R.top/1.7,P=new Pose(R.J,PAR),b=BN,o=c,S=(o.stride||0),w=o.stride?1:0,q=ph,st=o.stoop||0,F=R.id==='F'?1:0;
  const t2=wave(q),br=o.stride?0:wave(q,o.breath||1);
  // ---- hips and spine ----
  const bob=w?-(.003+(.030+.024*cos((q*2-.12)*TAU))*clamp(sq(S/s/1.3),.35,1.1)*(o.bob||1))*s:-.004*s+.0015*br,sway=w?cos((q-.14)*TAU)*-.016*s*(o.sway||1):(o.shift||0)*s;
  P.off=[sway,(o.run?0:bob)-(o.squat||0),(o.lean?-.02*s:0)+(o.back||0)];const tw=w?wave(q,1,.25)*.11*(o.twist==null?1:o.twist):0,li=w?cos((q-.14)*TAU)*.045*(o.sway||1):(o.tilt||0);
  P.rot(b.pelvis,(o.lean||0)*.35,tw,li);P.rot(b.spine,(o.lean||0)*.35+st*.5+(o.bend||0)+w*.045,-tw*.8,-li*.9+(o.side||0));P.rot(b.chest,(o.lean||0)*.3+st*.6-.012*br,-tw*.9+(o.turn||0),-li*.3);
  const hd=o.head||[0,0,0];P.rot(b.neck,-(o.lean||0)*.5-st*.45+.02-w*.03+hd[0]*.4,(tw*.4)+hd[1]*.4,0);P.rot(b.head,-(o.lean||0)*.3-st*.30+hd[0]*.6,tw*.3+hd[1]*.6,hd[2]);
  // ---- legs ----
  const foot={};
  for(const[Z,k]of[['L',1],['R',-1]]){
  const A=R.J[b['ft'+Z]],th=b['th'+Z],sh=b['sh'+Z],ft=b['ft'+Z];let to,pitch=0,pole=[k*.10,.05,1];
  if(o.sq){to=[k*.13*s,A[1],.15*s];pole=[k*.32,1,.5];P.off=[sway,-(R.hipY-(o.low||.30)*s)+bob,-.15*s];}
  else if(o.sit){const kn=[k*.13*s,.43*s+.03,.40*s];to=[k*.14*s,A[1],(.42+(k>0?.02:-.05))*s];P.off=[0,-(R.hipY-.445*s),-.03];pole=[k*.15,.8,.6];}
  else if(w){const f=step(q+(k>0?0:.5),S,o.duty||.62,(o.lift||.085)*s,o.toe==null?1:o.toe,s);pitch=f[2];to=[A[0]*(o.wide==null?.72:o.wide),A[1]+f[1],f[0]+A[2]];pole=[k*(o.out||.06),0,1];}
  else{const m=o.feet?o.feet[k>0?0:1]:[k>0?.02:-.03,k*.012,k*.16];to=[A[0]+m[1]*s,A[1]+(m[3]||0)*s,A[2]+m[0]*s];pole=[k*.15,0,1];pitch=m[4]||0;}
  P.ik(th,sh,ft,to,pole);const yaw=(o.sit?k*.12:w?k*.07:k*.14);P.R[ft]=eul(pitch,yaw,0);foot[Z]={to};
  const thv=nrm(sub(P.pos(sh),P.pos(th))),shv=nrm(sub(P.pos(ft),P.pos(sh)));foot[Z].a=atan2(thv[2],-thv[1]);foot[Z].b=atan2(shv[2],-shv[1]);foot[Z].x=atan2(thv[0],-thv[1]);
  }
  // ---- cloth panels: each follows the nearer leg when it pushes, otherwise hangs ----
  P.get(b.pelvis);for(const[Z,k]of[['L',1],['R',-1]]){
  const me=foot[Z],ot=foot[Z==='L'?'R':'L'],sm=(a,b2,r)=>{const h=max(r-abs(a-b2),0)/r;return max(a,b2)+h*h*r*.25;};
  const lag=w?wave(q,2,.3)*.025:wave(q,1,.2)*.008,fa=sm(sm(me.a,ot.a*.45,.2),-.02,.15),ba=-sm(sm(-me.a*.95,-ot.a*.4,.2),-.01,.12);
  const fl=o.sit?0:sm(me.b*.75,-.02,.2)+lag,bl=o.sit?0:-sm(-me.b*.92,.0,.15)+lag,kx=clamp(me.x,-.15,.3)*.6;
  for(const[f,a,l]of[['F',fa,fl],['B',ba,bl]]){const u=b['k'+f+Z],v=b['l'+f+Z],sit=o.sit&&f==='F',sq=o.sq?me.a-(f==='F'?0:.10):0;P.set(u,eul(-(sit?1.45:sq||a),0,kx));P.R[v]=eul(-(sit||sq?.0:l),0,kx*.4);P.T[v]=add(P.T[u],app(P.R[u],sub(R.J[v],R.J[u])));if(o.sit&&f==='B')P.S[v]=[1,.12,1];}
  }
  // ---- arms ----
  const ARM=o.arms||(()=>({})),W0=(Z,k)=>P.J[b['hn'+Z]];
  P.w=w;const props=o.prop?o.prop(P,q,s,R):null;
  for(const[Z,k]of[['L',1],['R',-1]]){
  const ua=b['ua'+Z],fa=b['fa'+Z],hn=b['hn'+Z],g=ARM(k,q,s,R,P,props)||{};let H=g.hand;
  if(g.grip){const[p,ax,fi]=g.grip,h=(R.id==='K'?.7:F?.9:1)*s,u=nrm(fi),a=R.armA*.5;g.R=carry([sin(a)*k,-cos(a),0],[0,0,1],u,ax);const pm=app(g.R,[-k,0,0]);H=sub(sub(p,scl(u,.084*h)),scl(pm,.022*h));} // the fist closes round an axis through p
  if(H){P.ik(ua,fa,hn,H,g.pole||[k*.55,-.75,-.45],[0,0,-1]);P.R[hn]=g.R||(g.up?carry([sin(R.armA*.5)*k,-cos(R.armA*.5),0],[0,0,1],g.up,g.fwd||[0,1,0]):mul(P.R[fa],eul(g.wx||0,g.wy||0,g.wz||0)));}
  else{ // swing from the shoulder, elbow follows
  const sw=w?cos((q+(k>0?.5:0)+.02)*TAU)*(o.swing==null?.36:o.swing):0,ax=-(sw+.02+(w?.03:0)),el=-(.20+(w?.16+.20*sw:.03*br)+(g.el||0));P.rot(ua,ax+(g.x||0)-st*.7-(o.lean||0)*.8,k*-.10,k*-(R.armA-(o.away==null?.17:o.away)-(g.z||0)));P.rot(fa,el,k*-.12,0);P.rot(hn,-.10,0,0);P.get(hn);
  }
  // hanging lobe of a wide sleeve: opens as the forearm comes up, swings a little
  const fv=nrm(sub(P.pos(hn),P.pos(fa))),hz=clamp(hypot(fv[0],fv[2]),0,1),sl=b['sl'+Z];P.R[sl]=mul(P.R[fa],eul((w?wave(q,2,k*.1)*.09:0)*hz,0,0));P.T[sl]=P.T[hn];P.S[sl]=[1,1,mix(.38,1,sst(.15,.8,hz))];
  }
  for(const n of['prop','prA','prB'])if(!P.R[b[n]])P.set(b[n],I3,P.J[b[n]].slice());
  return P;
}
const pole=(load,F)=>({
  prop(P,q,s,R){const b=BN,c=[-.105*s,R.shY+.085*s,-.02],sh=P.at(b.chest,[c[0],R.shY+.062*s,c[2]]),sw=load?1:.25,fl=.035*s*cos((q*2-.30)*TAU)*sw;const y=sh[1]-c[1]+.020*s,RR=eul(.02*wave(q,1),.02*wave(q,1,.2),0),T=[sh[0]-c[0],y,sh[2]-c[2]];P.set(b.prop,RR,T);P.J[b.prop]=[0,0,0];
  for(const[n,t,k]of[['prA',.80,1],['prB',-.84,-1]]){const z=[c[0]+.10*t*s,c[1]-.03*s,c[2]+.995*t*s];P.J[b[n]]=z;const e=add(app(RR,z),T);e[1]+=fl;P.set(b[n],eul(.07*sin((q*2+k*.12)*TAU)*sw,.10*wave(q,1,k*.2)*sw,.05*wave(q,1,.3)*sw),e);}return{c,T,RR};},
  arms(k,q,s,R,P,pr){if(k<0){const g=add(app(pr.RR,[pr.c[0]+.030*s,pr.c[1]+.012*s,pr.c[2]+.30*s]),pr.T);return{grip:[g,[0,.1,-1],[.15,1,.1]],pole:[-.7,-.7,.1]};}return{};}
});
const rigid=(P,bone,R,T)=>{P.J[BN[bone]]=[0,0,0];P.set(BN[bone],R,T);};
const umb={
  prop(P,q,s,R){const g=[-.155*s,R.chest-.045*s,.235*s],h=P.at(BN.chest,g),RR=eul(.05+.015*wave(q,1),0,.05+.02*wave(q,1,.3));rigid(P,'prop',RR,sub(h,app(RR,g)));return{h,RR};},
  arms(k,q,s,R,P,pr){return k<0?{grip:[pr.h,[0,1,0],[.35,.1,1]],pole:[-.5,-.85,-.1]}:{};}
};
const both=(f,up,fwd)=>(k,q,s,R,P,pr)=>({hand:f(k,q,s,R,P,pr),pole:[k*.5,-.8,-.4],up:up?up(k):null,fwd:fwd?fwd(k):null});
const strap=both((k,q,s,R,P)=>P.at(BN.chest,[k*.085*s,R.chest+.055*s,.185*s]),k=>[-k*.30,.75,-.25],k=>[-k*.7,.2,.6]);
const cane=m=>({ // m = 1: both hands on the cane in front of the body
  prop(P,q,s,R){const w=P.w,g=[-.27*s,R.hipY+.02*s,.24*s],f=step(q+.02,.69*s,.6,.05*s,0),z=w?f[0]:0,RR=eul(-z*.55,0,.02),T=sub([m?.02:g[0],w?f[1]:0,(m?.34:.30)*s+z],app(RR,[g[0],0,g[2]]));rigid(P,'prop',RR,T);return add(app(RR,[g[0],g[1]+.10*s,g[2]]),T);},
  arms:(k,q,s,R,P,g)=>k<0?{grip:[g,[0,.1,1],[.1,-1,.25]],pole:[-.6,-.5,-.6]}:m?{grip:[add(g,[0,.03,.01]),[-.5,.1,1],[-.35,-1,.2]],pole:[.7,-.5,-.5]}:null
});
const cane1=cane(0),cane2=cane(1);
const talkArm=(hi,sd)=>(k,q,s,R,P)=>{const e=k<0?1:.55,m=sst(0,.12,q%.5)*sst(.5,.36,q%.5),a=(k<0?m:sst(.45,.6,q)*sst(1,.85,q))*hi;return{hand:P.at(BN.chest,[k*mix(.19,.24,a)*s,R.spine+mix(.05,.20*e+.04*wave(q,3,sd),a)*s,mix(.17,.34+.03*wave(q,2,sd),a)*s]),pole:[k*.75,-.7,-.2],wx:-.25*a,wz:k*-.5*a};};
const M=RIGS.M,F=RIGS.F,K=RIGS.K,sg=R=>R.top/1.7;
// name: { R rig, n frames, dur seconds (standing) or stride metres (walking, at scale 1), … }
const CLIPS={
  walk:{R:M,n:32,stride:1.34},stroll:{R:M,n:32,stride:1.14,swing:.22,lift:.07,out:.16,wide:.9,arms:(k,q,s,R,P)=>k<0?{hand:P.at(BN.chest,[-.13*s,R.spine+.10*s,.24*s]),pole:[-.8,-.7,-.2]}:{}},
  clasp:{R:M,n:32,stride:1.10,lift:.07,swing:0,arms:both((k,q,s,R,P)=>P.at(BN.chest,[k*.028*s,R.spine+.16*s,.235*s]),k=>[-k*.4,.8,.3],k=>[0,.3,1])},
  old:{R:M,n:32,stride:.86,stoop:.34,lift:.05,toe:.55,duty:.68,sway:1.2,bob:.6,prop:cane1.prop,arms:(k,q,s,R,P,p)=>k<0?cane1.arms(k,q,s,R,P,p):{hand:P.at(BN.pelvis,[.06*s,R.hipY+.12*s,-.20*s]),pole:[.9,-.2,-.6]}},
  oldF:{R:F,n:32,stride:.84,stoop:.38,lift:.05,toe:.5,duty:.68,sway:1.2,bob:.6,...cane1},
  pole:{R:M,n:32,stride:1.06,lean:.10,lift:.07,swing:.30,side:-.03,...pole(1)},pole0:{R:M,n:24,dur:4,feet:[[.05,.02],[-.10,-.02]],...pole(0)},
  load:{R:M,n:32,stride:1.02,lean:.38,lift:.07,arms:strap},load0:{R:M,n:24,dur:4,lean:.26,arms:strap},loadF:{R:F,n:32,stride:.98,lean:.34,lift:.07,arms:strap},loadF0:{R:F,n:24,dur:4,lean:.24,arms:strap},
  umb:{R:M,n:32,stride:1.22,swing:.26,...umb},umb0:{R:M,n:24,dur:5,feet:[[.04,.01],[-.05,0]],...umb},umbF:{R:F,n:32,stride:1.02,swing:.16,wide:.5,...umb},umbF0:{R:F,n:24,dur:5,shift:.015,tilt:.03,...umb},
  push:{R:M,n:32,stride:1.02,lean:.30,lift:.07,twist:.5,prop(P,q,s){const y=.018*wave(q,2)*.35,RR=eul(-y*.9+.02,0,.012*wave(q,1)),T=[0,y*.2,.22];rigid(P,'prop',RR,T);const w=[0,.345,.98];P.J[BN.prA]=w;P.set(BN.prA,eul(q*1.02/.34,0,0),add(w,[0,0,.22]));return{RR,T};},arms:(k,q,s,R,P,p)=>({grip:[add(app(p.RR,[k*.252,.725,.33]),p.T),[0,.15,1],[0,-1,.2]],pole:[k*.5,-.3,-.8]})},
  push0:{R:M,n:16,dur:5,lean:.05,prop(P,q,s){rigid(P,'prop',eul(.14,0,0),[0,-.10,.30]);return{};}},
  spear:{R:M,n:32,stride:1.30,swing:.3,prop(P,q,s,R){const T=P.at(BN.chest,[0,0,0]);rigid(P,'prop',eul(.03*wave(q,2),0,.02),[0,.10+.015*wave(q,2),.02]);},arms:(k,q,s,R,P)=>k<0?{grip:[P.at(BN.prop,[-.30,1.16,.13]),[0,1,0],[.1,0,1]],pole:[-.7,-.7,-.3]}:{}},
  spear0:{R:M,n:24,dur:5,feet:[[.0,.05],[.0,-.05]],away:.13,prop(P){rigid(P,'prop',I3,[0,0,0]);},arms:(k,q,s,R,P)=>k<0?{grip:[[-.30,1.17,.13],[0,1,0],[-.1,0,1]],pole:[-.8,-.6,-.4]}:{}},
  lady:{R:F,n:32,stride:1.02,lift:.055,wide:.45,sway:1.3,swing:0,duty:.64,arms:both((k,q,s,R,P)=>P.at(BN.spine,[k*.045*s,R.spine+.03*s+(k>0?.012:0),.19*s]),k=>[-k*.85,-.1,.15],k=>[0,.2,1])},
  hold:{R:F,n:32,stride:1.00,lift:.055,wide:.5,prop(P,q,s,R){const c=[0,R.spine+.10*s,.225*s];const RR=eul(.02*wave(q,2),0,0);rigid(P,'prop',RR,sub(add(P.at(BN.spine,c),[0,.006*wave(q,2,.1),.015*s]),app(RR,c)));},arms:both((k,q,s,R,P)=>P.at(BN.prop,[k*.115*s,R.spine+.03*s,.27*s]),k=>[-k*.8,.25,.4],k=>[0,.9,-.4])},
  hold0:null,
  arm:{R:F,n:32,stride:1.04,lift:.06,wide:.55,swing:.20,prop(P,q,s,R){const c=[.235*s,R.spine+.06*s,.135*s],RR=eul(.05*wave(q,2),.04*wave(q,1),.03*wave(q,1));rigid(P,'prop',RR,sub(P.at(BN.spine,c),app(RR,c)));},arms:(k,q,s,R,P)=>k>0?{hand:P.at(BN.spine,[.13*s,R.spine+.15*s,.27*s]),pole:[.75,-.8,-.3],up:[-.8,.3,.4],fwd:[0,1,0]}:{}},
  arm0:null,
  kid:{R:K,n:24,stride:1.02,lift:.13,swing:.62,lean:.10,duty:.52},kididle:{R:K,n:32,dur:3.2,shift:.01,head:[-.12,.25,.06],arms:(k,q,s,R)=>({x:.15*wave(q,1,k*.25),el:.2})},
  kidjump:{R:K,n:32,dur:1.5,j:1},
  idle:{R:M,n:32,dur:5,shift:.022,tilt:.035,feet:[[.0,.02],[.05,-.03]],hd:1},akimbo:{R:M,n:32,dur:5,shift:-.022,tilt:-.035,hd:2,arms:both((k,q,s,R,P)=>P.at(BN.pelvis,[k*.185*s,R.spine-.02*s,.055*s]),k=>[-k*.75,-.1,.6],k=>[0,.4,1])},
  back:{R:M,n:32,dur:6,hd:1,arms:both((k,q,s,R,P)=>P.at(BN.pelvis,[k*.035*s,R.hipY+.11*s-(k>0?.02:0),-.215*s]),k=>[-k*.8,-.2,0],k=>[0,1,-.3])},
  talk:{R:M,n:48,dur:5.5,hd:3,shift:-.015,tilt:-.02,arms:talkArm(1,.1)},talk2:{R:M,n:48,dur:4.6,hd:3,shift:.018,tilt:.03,arms:talkArm(.75,.6)},
  clasp0:{R:M,n:24,dur:6,head:[.10,0,0],arms:both((k,q,s,R,P)=>P.at(BN.chest,[k*.024*s,R.spine+.17*s,.225*s]),k=>[-k*.4,.8,.3],k=>[0,.3,1])},
  ladyidle:{R:F,n:32,dur:5.5,shift:.018,tilt:.035,hd:1,arms:both((k,q,s,R,P)=>P.at(BN.spine,[k*.045*s,R.spine+.02*s+(k>0?.012:0),.185*s]),k=>[-k*.85,-.1,.15],k=>[0,.2,1])},
  ladytalk:{R:F,n:48,dur:5,shift:-.018,tilt:-.03,hd:3,arms:(k,q,s,R,P)=>k<0?talkArm(.8,.3)(k,q,s,R,P):{hand:P.at(BN.spine,[.05*s,R.spine+.02*s,.185*s]),pole:[.5,-.8,-.4],up:[-.85,-.1,.15],fwd:[0,.2,1]}},
  akimboF:{R:F,n:32,dur:5,shift:-.024,tilt:-.045,hd:2,arms:(k,q,s,R,P)=>k>0?{hand:P.at(BN.pelvis,[.17*s,R.spine-.03*s,.05*s]),pole:[.8,-.6,-.4],up:[-.75,-.1,.6],fwd:[0,.4,1]}:{}},
  oldidle:{R:M,n:24,dur:6,stoop:.32,hd:1,...cane2},
  oldFidle:{R:F,n:24,dur:6,stoop:.36,hd:1,...cane1},
  sit:{R:M,n:32,dur:6,sit:1,lean:.06,hd:3,arms:(k,q,s,R,P)=>k<0?{hand:P.at(BN.chest,[-.13*s,R.spine+(.06+.10*sst(0,.15,q)*sst(.6,.45,q))*s,.30*s]),pole:[-.6,-.8,-.2]}:{hand:[.13*s,.52*s+.05,.26*s],pole:[.8,-.3,-.4],up:[-.2,-.3,.9],fwd:[-1,0,0]}},
  sitF:{R:F,n:32,dur:6,sit:1,lean:.16,hd:3,head:[.12,0,0],arms:both((k,q,s,R)=>[k*.08*s,.56*s+.015*wave(q,3,k*.2),(.29+.02*wave(q,3,k*.25))*s],k=>[-k*.6,-.2,.7],k=>[-k*.4,.9,0])},
  bear:{R:M,n:32,stride:1.02,lean:.08,lift:.07,swing:.3,side:.03,arms:(k,q,s,R,P)=>k<0?{hand:P.at(BN.chest,[-.135*s,R.shY+.055*s,.16*s]),pole:[-.7,-.7,.1],up:[.3,.5,.8],fwd:[.9,0,-.3]}:{}},
  // 搖櫓：身體前傾後仰、雙手畫弧，櫓葉左右撥水
  row:{R:M,n:40,dur:2.6,row:1},punt:{R:M,n:40,dur:4.2,punt:1}
};
CLIPS.hold0={...CLIPS.hold,stride:0,n:24,dur:5,shift:.014,tilt:.03};CLIPS.arm0={...CLIPS.arm,stride:0,n:24,dur:5,shift:-.018,tilt:-.035,hd:1,wide:null};
function pose(name,q){
  const c=Object.assign({},CLIPS[name]),R=c.R,s=sg(R);if(c.fn)c.fn(c,q,s,R);
  if(c.hd&&!c.stride){const h=c.head||[0,0,0],a=c.hd===3;c.head=a?[h[0]+.05*wave(q,2)+.03*wave(q,5),h[1]+.10*wave(q,1,.2),h[2]+.04*wave(q,2,.3)]:[h[0]+.03*wave(q,1),h[1]+(c.hd>1?-1:1)*(.30*(sst(.1,.22,q)-sst(.55,.68,q))-.10),h[2]];}
  if(c.j){const u=clamp((q-.22)/.42,0,1),y=u>0&&u<1?4*u*(1-u)*.24:0,cr=sst(.08,.22,q)*sst(.26,.22,q)+sst(.62,.68,q)*sst(.86,.70,q);c.squat=cr*.07-y;const f=y>0?y:0;c.feet=[[.0,.01,0,f,y>.02?.5:0],[.0,-.01,0,f,y>.02?.5:0]];c.lean=cr*.25;c.head=[-.2,0,0];c.arms=(k,qq,ss,RR,P)=>({hand:P.at(BN.chest,[k*mix(.20,.22,u)*s,RR.chest+mix(-.12,.30*sin(PI*clamp(u,0,1)),sst(0,.3,u))*s,.18*s]),pole:[k,-.4,-.3]});}
  if(c.row){const a=wave(q),v=cos(q*TAU);c.lean=.16+.13*a;c.turn=.12*v;c.feet=[[.22,.02],[-.16,-.04]];c.head=[-.05,.1,0];c.prop=(P)=>{const piv=[-.16+.10*.9,1.12-.52*.9,.34-.9*.9],g=[-.16,1.12,.34],hz=P.at(BN.chest,[-.02,1.13,.36]);const to=[-.02+.17*v,1.10+.03*a,.30+.05*a];const RR=carry(sub(g,piv),[1,0,0],sub(to,piv),[cos(.5*a),.5*a*.9,0]);rigid(P,'prop',RR,sub(piv,app(RR,piv)));const d=nrm([.10,-.52,-.9]);return{a:add(app(RR,g),P.T[BN.prop]),b:P.at(BN.prop,add(g,scl(d,-.20)))};};c.arms=(k,qq,ss,RR,P,p)=>{const g=k<0?p.a:p.b;return{grip:[g,[-.1,.44,.9],[-k*.75,-.6,.2]],pole:[k*.7,-.8,-.3]};};}
  if(c.punt){const d=sst(.0,.16,q)*sst(1,.62,q),lift=sst(.66,.82,q)*sst(1,.9,q);c.lean=.30*d;c.feet=[[.16,.02],[-.16,-.03]];c.head=[.05,0,0];c.prop=P=>{const RR=eul(-.05+.09*d,0,.03),T=[-.02,lift*.75-.55*d,.07+.03*d];rigid(P,'prop',RR,T);return{};};c.arms=(k,qq,ss,RR,P)=>{const y=(k<0?1.42:1.12)+.45*d-lift*.62,t=(y+1.4)/4;const g=P.at(BN.prop,[mix(-.24,-.20,t),y,mix(.10,.30,t)]);return{grip:[g,[0,1,0],[-k*.6,0,.8]],pole:[k*.8,-.6,-.2]};};}
  return human(R,c,q);
}
// =====================================================================================================
// 2. 表格
// =====================================================================================================
const CL={};let rows=0;const TAB=[];
function reserve(name,n,fn,info){CL[name]=Object.assign({row:rows,n},info);TAB.push([name,n,fn]);rows+=n+1;}
for(const k in CLIPS){const c=CLIPS[k];reserve(k,c.n,q=>pose(k,q),{stride:c.stride?c.stride*(c.R===M?1:1):0,dur:c.dur||1,id:k});}
function*bake(){const W=NB*3,out=new Float32Array(W*rows*4);for(const[name,n,fn]of TAB){const r=CL[name].row;for(let i=0;i<n;i++)fn(i/n).write(out,(r+i)*W*4);out.copyWithin((r+n)*W*4,r*W*4,(r+1)*W*4);yield;}return out;}
LIFE.motion={CLIPS,reserveClip:k=>{const c=CLIPS[k];reserve(k,c.n,q=>pose(k,q),{stride:c.stride||0,dur:c.dur||1,id:k});},rigid,talkArm,both,add,sub,app,eul,CL,NB,W:NB*3,rows:()=>rows,bake,reserve,Pose,step,mul,I3,carry,nrm,pose,wave};
