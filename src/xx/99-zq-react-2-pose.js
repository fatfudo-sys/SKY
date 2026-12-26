// 99-zq-react-2-pose.js — 遇險的身段：驚退、狂奔、抱頭蹲伏、探頭張望、鬆一口氣；持劍、掌法、長兵、長者從容護身
//   兩套人物各畫一份：46 figKit（具名人物，姿勢在 CPU 逐幀算，id 33–42）與 99-qz 實例化人群（烘成動作表的 rx… 片段）。
//   誰、什麼時候、站在哪裡由 99-zq-react-1-core.js 決定；本檔只管怎麼動。覆寫紀錄 rx = { x, y, z, yaw, head, pose, senior, glow } 掛在人物紀錄上
//   （figure.rx、鎮民 record.rx、青州 agent.rx）即接管位置與姿勢，設回 null 即還給主人。介面（XX.react.pose*）：
//     pose 名稱                  startle · panic · huddle · peek · relax · guard（依身分與兵器自選 blade／palm／calm／half）· walk · run · idle；head 為轉頭弧度，左正右負
//     poseFig(rx,R,sp,now,f)     46 骨架人物：48／87 每幀把 rx 寫進規格 sp；步相依真正走過的距離推進。R 是擁有者的繪製紀錄（存 R.rxs）
//     poseLife(a,rx,now,dt) poseRow()   實例化人群：99-qz-0c 的 move()／record() 呼叫；換動作、接手、歸還時都淡入淡出約四分之一秒
//     poseSpeed(a), poseFixed(a) 建議的奔跑速度（公尺／秒）；只能原地反應的人（坐著、撐船、垂釣、洗衣）
//     poseStartleT, poseRelaxT   驚、鬆一口氣各演多久（秒）
//     poseShow(keys,pose,x,y,z,o) poseShowStep(dt,pose) poseHide()   看樣用
//   說明見 docs/modules/npcreact-pose.md。
const XX=window.XX;if(!XX||!XX.game)return;
const RX=XX.react=XX.react||{},FK=XX.figKit,{sin,cos,abs,min,max,hypot,PI,floor,exp,sqrt,acos,atan2}=Math,TAU=PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);},fr=x=>x-floor(x);
const STARTLE=RX.poseStartleT=.55,RELAX=RX.poseRelaxT=2.4;

// =====================================================================================================
// 1. 兩套人物共用的手：h = 左手 +1／右手 −1，q = 步相（0–1），結果寫進 H（單位：身高 1.7 公尺的人的公尺；x 離中線、y 離肩、z 向前；後三個是手肘朝向）
// =====================================================================================================
const H=new Float64Array(6),put=(x,y,z,px,py,pz)=>{H[0]=x;H[1]=y;H[2]=z;H[3]=px;H[4]=py;H[5]=pz;};
// v: 0 雙手亂揮、1 一手前伸一手高舉、2 一手護頭一手亂揮；fem 的手離臉近些
function panicHand(v,h,q,fem){
  const a=q*TAU+(h>0?0:PI),w=sin(a),c=cos(a);
  if(v===1&&h<0)return put(.13+.04*c,.14+.09*w,.46+.05*c,.7,-.7,-.1);
  if(v===2&&h>0)return fem?put(.09,.17+.015*w,.16+.02*c,.95,-.35,.15):put(.05,.335+.012*w,.07,1,.1,.3);
  fem?put(.24+.06*c,.37+.09*w,.14+.12*c,.95,.05,-.15):put(.27+.07*c,.44+.08*w,.12+.13*c,.95,.10,-.10);
}
// v: 0 兩掌擋在臉前、1 一臂遮臉一臂往後撐、2 雙手掩口；k 0→1 從垂手到擋住
function startleHand(v,h,k,fem){const p=(x,y,z,px,py,pz)=>put(mix(.20,x,k),mix(-.40,y,k),mix(.06,z,k),px,py,pz);if(v===1)return h>0?p(-.12,.12,.27,.9,.0,.45):p(.42,-.17,-.06,.5,-.4,-.8);if(v===2)return h>0?p(.045,.06,.18,.75,-.75,-.1):p(.07,-.01,.19,.75,-.75,-.1);h>0?p(.17,-.02,.40,.65,-.85,0):p(.14,-.12,.45,.65,-.85,0);}
// ears: hands clasped over the ears, under the brim of a hat; otherwise over the crown
const huddleHand=(h,tr,ears)=>ears?put(.125,.17+tr,.075,.85,-.45,.6):put(.055,.325+tr,.065+(h>0?.02:-.015),.85,-.15,.8);
const peekHand=(h,tr,ears)=>h>0?(ears?put(.15,.21+tr,.10,.9,-.4,.4):put(.075,.32+tr,.02,1,-.05,.35)):put(.03,-.05+tr*.5,.22,.75,-.7,.1);

// =====================================================================================================
// 2. figKit：id 33–42 的姿勢（頻道 c[] 見 46 poseEval；c[22] 身體側傾、c[23]/c[24] 左右腿外開）
// =====================================================================================================
const ID={startle:33,panic:34,huddle:35,peek:36,blade:37,palm:38,calm:39,half:40,relax:42,idle:0,walk:1,run:19},POLE={spear:1,staff:1,ironStaff:1,ringStaff:1},NOG={};
const run=[0,0]; // foot of a running leg: forward, up (metres of a 1.7 m body)
function runFoot(q,S,D,lift){q=fr(q);const T=S*D,f=T*.46;if(q<D){run[0]=f-S*q;run[1]=.02*sst(D*.6,D,q);return;}const t=(q-D)/(1-D),e=t*t*(3-2*t);run[0]=mix(f-T,f,mix(t,e,.75))-.05*sin(PI*t);run[1]=.02*(1-t)+lift*sin(PI*Math.pow(t,.72));}
const seedOf=f=>f.rs!==undefined?f.rs:f.fk&&f.fk.st?(f.rs=fr(f.fk.st.seed*.6180339)):.33; // the state (and its seed) is made at the first drawing
const isOld=L=>L.d.body==='e'||!!L.S.b.old,strideF=L=>isOld(L)?1.15:L.d.body==='b'?1.85:L.S.b.fem?(L.longRobe?1.65:1.9):L.longRobe?1.95:2.25; // × H / 1.7
if(FK){
  // the sword is taken by the hilt first (41), then drawn
  FK.poseId=(f,L,st)=>{let an=f.anim|0;const g=L.d.gear||NOG,hip=L.sheath&&L.sheath.bone===0;if(an===40&&!hip)an=39;if(an===37&&!g.weapon)an=38;if(an===37&&hip&&!POLE[g.weapon]&&f.animT<.24)an=41;return an;};
  FK.poseHold=(an,hold,wp,L)=>an===37?(POLE[wp]?'two':'hand'):(an===40||an===41)&&L.sheath?'sheath':POLE[wp]&&(an===35||an===36)?'ground':POLE[wp]&&(an===33||an===34)?'hand':hold;
  let D=null,sL=1,hy=0,cY=0,cZ=0,shY=0;
  const hand=h=>{const o=h>0?0:6;D[o]=h*H[0]*sL;D[o+1]=shY-cY+H[1]*sL;D[o+2]=H[2]*sL-cZ;D[o+3]=h*H[3];D[o+4]=H[4];D[o+5]=H[5];};
  // both feet are put where they belong; pelvis dy, dz in metres
  const foot=(S,c,s,z,y,dy,dz,out)=>{const a=S.yHip-S.yKnee,b=S.yKnee-S.yAnk,dn=S.yHip+dy-S.yAnk-y,Z=z-dz,d=clamp(hypot(Z,dn/cos(out)),abs(a-b)+.02,a+b-.003),ca=acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1)),kn=PI-acos(clamp((a*a+b*b-d*d)/(2*a*b),-1,1));c[8+s]=atan2(Z,dn)+ca;c[18+s]=kn;c[23+s]=out;};
  FK.poseX=(an,f,T,L,st)=>{
  const c=st.c,S=L.S,d=L.d,u=f.animT,J=S.J,g=d.gear||NOG,r1=seedOf(f),r2=fr(r1*17.3),r3=fr(r1*41.7),old=isOld(L),fem=!!S.b.fem,t=T+r1*20,rb=L.longRobe?.62:1,v=r2*3|0;
  D=st.dyn;sL=S.H/1.7;cY=J[7];cZ=J[8];shY=S.ySh;hy=S.yHip/.95;
  let tP=0,tY=0,hP=0,hY=clamp(f.head||0,-1.15,1.15),roll=0,sk=0,dy=0,dz=0,wL=0,wR=0,mask=3,mode=99,ik=1,aLp=.05,aRp=.05,aLr=.06,aRr=-.06,eL=.3,eR=.3;st.pull=0;
  const legs=(zl,yl,zr,yr,o)=>{foot(S,c,0,zl*sL,yl*sL,dy*sL,dz*sL,o);foot(S,c,1,zr*sL,yr*sL,dy*sL,dz*sL,o);};
  if(an===33){ // 驚：身體往後一縮，雙手擋在身前，退半步；然後僵住發抖
    const k=sst(0,.13,u),o=exp(-u*6)*sin(u*20)*.35,j=sin(clamp(u/.22,0,1)*PI),tr=k*sin(t*46)*.006*sst(.15,.4,u),w=fem&&v===0?2:v,K=k*(1+o);tP=(old?.04:0)-.32*K+tr*2;hP=.16*K;tY=(r3-.5)*.5*k;hY=clamp(hY-tY*.7,-1.1,1.1);roll=(r3-.5)*.12*k;dy=-.075*k+(old?0:.05*j);dz=-.17*k;
    legs(.10,.02*j,-.34*sst(.03,.24,u)*rb,.10*sin(clamp((u-.02)/.24,0,1)*PI),.06*k);for(const h of[1,-1]){startleHand(w,h,K,fem);H[1]+=tr;H[0]+=tr;hand(h);}wL=wR=(w===2?.2:.95)*k;sk=-.05*k;}
  else if(an===34){ // 逃：步子又碎又急，手舉得高，不時回頭
    const s=strideF(L),D0=old?.50:.34,q=fr(u),lf=old?.07:L.longRobe?.17:.27,w=sin(q*TAU),b=cos((q-D0/2)*2*TAU);dy=(old?-.07:-.065)-(old?.012:.034)*b;
    runFoot(q,s,D0,lf);const zl=run[0],yl=run[1];runFoot(q+.5,s,D0,lf);dz=.02;legs(zl,yl,run[0],run[1],.02);sk=.10+.05*b;
    const look=r3>.35&&!old?sst(.35,.75,sin(t*1.5+r1*9))*(r1>.5?1:-1):0;tP=(old?.44:fem?.28:.42)+.04*b;tY=-.13*w+look*.35;roll=.05*w;hP=(old?-.38:fem?-.24:-.32)-.05*b+.1*abs(look);hY=clamp(hY+look*1.0-tY*.3,-1.15,1.15);
    for(const h of[1,-1]){if(old)h>0?put(.20,.16+.07*w,.36+.05*cos(q*TAU),.8,-.5,-.2):r3>.5?put(.10,-.40+.02*w,-.15,.8,-.3,-.6):put(.05,-.10+.02*w,.20,.8,-.7,-.1);else panicHand(v,h,q,fem);hand(h);}wL=wR=-.15+.25*w;if(old)wL=wR=.6;}
  else if(an===35||an===36){ // 伏：抱頭蹲下，發抖；探：抬起臉左右張望，一隻手仍護著頭
    const pk=an===36,tr=sin(t*41)*.007*(.6+.4*sin(t*1.9)),br=sin(t*(pk?3.4:4.6));dy=pk?-.555:-.585;dz=-.15;const sc=pk?sin(t*1.15)*1.25:0;tP=(pk?.42:.86)+.022*br+tr;hP=pk?-.10:.50;tY=(r3-.5)*.18+(pk?clamp(sc,-1,1)*.10:0);hY=pk?clamp(hY*.5+clamp(sc,-1,1)*.72,-1.1,1.1):(r3-.5)*.2;roll=(r2-.5)*.08;
    legs(.05,0,-.05,0,.16);sk=.95;for(const h of[1,-1]){if(pk)peekHand(r2>.5?h:-h,tr,r1>.7);else{huddleHand(h,tr,r1>.7);H[2]+=.07;}hand(h);}wL=wR=pk?.3:.75;}
  else if(an===42){ // 鬆一口氣：按著心口，抹一把汗，慢慢直起身
    const k=1-sst(1.5,RELAX,u),br=sin(u*5.2)*exp(-u*.7);tP=(old?.16:.02)+.13*k+.05*br;hP=.12*k-.05;hY+=.35*sin(u*2.6)*k;dy=-.02*k;legs(.07,0,-.07*rb,0,.03);put(.02,-.13+.012*br,.185,.75,-.7,-.1);hand(1);const m=r2<.45?sst(.25,.5,u)*sst(1.35,1.0,u):0;if(r2>=.45){put(.05,-.17+.012*br,.20,.75,-.7,-.1);hand(-1);}else{put(mix(.17,.05,m),mix(-.44,.19,m),mix(.14,.16,m),.85,-.6,-.1);hand(-1);}wL=.35;ik=k;aLp=aRp=.06;}
  else if(an===37&&POLE[g.weapon]){ // 長兵：側身，前手虛握、後手壓把，槍尖指著來敵
    const w=sin(t*.85),b=sin(t*1.9);tY=-.50+.03*w;hY=clamp(hY+.42,-1.1,1.1);dy=-.115+.010*b;dz=-.02+.035*w;tP=.10;legs(.30*rb,0,-.27*rb,0,.09);put(.10,-.20+.008*b+.02*w,.42,.8,-.6,.1);hand(1);put(.19,-.36+.006*b,.0,.9,-.3,-.6);hand(-1);wL=.35;wR=.2;}
  else if(an===37){ // 持劍：刃在身前或斜指地面，左手劍指
    const w=sin(t*.9),b=sin(t*1.9);dy=-.085+.008*b;dz=.035*w;tP=.07;legs(.27*rb,0,-.25*rb,0,.07);mask=1;
    if(d.guardOpen||r2>.62){aRp=.30+.03*b;aRr=-.46;eR=.30;wR=-1.0;tY=.14+.03*w;hY-=.10;put(.02,-.09+.006*b,.27,.7,-.7,-.1);tP=.0;}else{aRp=.95+.03*b;aRr=-.32;eR=1.0+.05*w;tY=-.28+.04*w;hY=clamp(hY+.20,-1.1,1.1);if(r2>.3)put(.16,.02+.008*b,.40,.8,-.6,-.1);else put(.05,-.16,.25,.85,-.5,-.2);}hand(1);wL=.5;}
  else if(an===38){ // 空手：前掌推出、後掌護肋；或一手捏訣、一手托肘
    const w=sin(t*.8),b=sin(t*1.8);dy=-.10+.010*b;dz=-.02+.04*w;tP=.05;legs(.27*rb,0,-.26*rb,0,.08);
    if(r2>.55){tY=-.12+.04*w;hY=clamp(hY+.08,-1.1,1.1);put(.005,.035+.008*b,.25,.75,-.8,-.05);hand(-1);put(.02,-.20+.006*b,.22,.9,-.35,-.1);hand(1);wR=1.0;wL=.1;}
    else{tY=-.36+.04*w;hY=clamp(hY+.28,-1.1,1.1);put(.06,.03+.010*b,.45+.012*w,.7,-.8,-.1);hand(1);put(.02,-.17+.008*b,.27,.9,-.5,-.2);hand(-1);wL=1.05;wR=.95;}}
  else if(an===39||!L.sheath){ // 長者：負手而立，一掌平舉，護身清光
    const b=sin(t*1.3),k=sst(.05,.45,u);tP=(old?.02:-.02)+.008*b;hP=.02;tY=.10;hY-=.06;dy=-.012;legs(.05,0,-.05,0,.05);put(.03,-.40,-.20,.8,-.3,-.6);hand(1);put(mix(.17,.10,k),mix(-.3,.02,k)+.008*b,mix(.15,.42,k),.75,-.75,-.1);hand(-1);wL=.2;wR=1.05*k;}
  else{ // 40 拇指推鍔、半露鋒芒；41 拔劍前握住劍柄
    const R=L.sheathR,o=L.sheath.T.o,q=an===40,pl=q?.13*sst(.08,.4,u)*(1+.03*sin(t*1.4)):.10*sst(.08,.24,u),Y=[R[1],R[4],R[7]],w=sin(t*.9);st.pull=pl;
    dy=q?-.04:-.08;tP=q?.03:.08;tY=q?.10:.22;hY=clamp(hY-.08,-1.1,1.1);legs(q?.14*rb:.27*rb,0,q?-.12*rb:-.25*rb,0,.05);dz=q?.015*w:0;
    const a=(i,m,px,py,pz)=>{for(let n=0;n<3;n++)D[i+n]=o[n]-Y[n]*m-J[6+n]+(n===1?.03:n===2?.03:-.01);D[i+3]=px;D[i+4]=py;D[i+5]=pz;};a(0,q?-.09:.0,.9,-.4,-.5);a(6,(q?.02:.085)+pl,-.75,-.6,-.3);wL=wR=.3;}
  D[12]=mask;st.ikm[0]=mode;
  c[0]=tP;c[1]=tY;c[2]=hP;c[3]=hY;c[4]=aLp;c[5]=aRp;c[6]=aLr+.1;c[7]=aRr-.1;c[10]=sk;c[11]=dy*sL/hy;c[12]=dz*sL/hy;c[13]=0;c[14]=eL;c[15]=eR;c[16]=wL;c[17]=wR;c[20]=ik;c[21]=0;c[22]=roll;
  };
}
const SHIELD=[.55,.82,1],wrap=e=>{e%=TAU;return e>PI?e-TAU:e<-PI?e+TAU:e;};
// which guard a figure takes: senior people stay calm, polearms and blades are held, bare hands make a palm guard
function guardF(q,f){const L=FK.baked[f.fk&&f.fk.key];if(!L)return 'palm';const w=(L.d.gear||NOG).weapon,wp=w&&w!=='fan'&&w!=='whisk';if(q.senior||q.senior===undefined&&isOld(L))return wp&&!POLE[w]&&L.sheath&&L.sheath.bone===0&&seedOf(f)>.5?'half':'calm';return wp?'blade':'palm';}
RX.poseFig=(q,R,sp,now,f)=>{
  if(!f)return;let s=R.rxs;if(!s)s=R.rxs={x:q.x,z:q.z,yaw:sp.yaw,t:now,an:-1,t0:now,ph:0,gl:[0,0,0,0]};const dt=clamp(now-s.t,0,.2),P=q.pose==='guard'?guardF(q,f):q.pose,an=q.an!=null?q.an:ID[P]||0,L=f.fk&&FK.baked[f.fk.key];s.t=now;
  if(an!==s.an){s.an=an;s.t0=now;if(an===34)s.ph=seedOf(f);}const st=hypot(q.x-s.x,q.z-s.z);s.x=q.x;s.z=q.z;if(L&&st<2)s.ph=fr(s.ph+st/(strideF(L)*L.S.H/1.7*(f.scale||1)));s.yaw+=wrap(q.yaw-s.yaw)*min(1,dt*14);
  sp.x=q.x;sp.y=q.y;sp.z=q.z;sp.yaw=s.yaw;sp.anim=an;sp.animT=an===34?s.ph:now-s.t0;sp.head=q.head||0;sp.cmb=0;
  if(q.glow)sp.glow=q.glow;else if(an===39||an===40){const G=s.gl;G[0]=SHIELD[0];G[1]=SHIELD[1];G[2]=SHIELD[2];G[3]=.20*sst(.1,.6,now-s.t0);sp.glow=G;}
};

// =====================================================================================================
// 3. 長者掌前的護身清光：一面淡淡的圓光，只有兩個三角形
// =====================================================================================================
const PAL=[0,1,2,3,4,5].map(()=>({x:0,y:0,z:0,nx:0,nz:0,t:-9,t0:0,id:null}));let gp=null,gerr=0;RX.poseDiscs=PAL;
RX.poseDisc=(id,x,y,z,yaw)=>{const now=XX.time||0;let b=null;for(const p of PAL)if(p.id===id)b=p;if(!b)for(const p of PAL)if(now-p.t>.2){b=p;break;}if(!b)return;if(b.id!==id||now-b.t>.3)b.t0=now;b.id=id;b.t=now;b.x=x;b.y=y;b.z=z;b.nx=sin(yaw);b.nz=cos(yaw);};      // 49-fine-people.js 也用
if(FK)FK.poseGlow=(f,T,W)=>{
  const s=f.scale||1,cy=cos(f.yaw)*s,sy=sin(f.yaw)*s,x=T[30],z=T[32]+.16;RX.poseDisc(f.id,f.x+cy*x+sy*z,f.y+(T[31]+.05)*s,f.z-sy*x+cy*z,f.yaw);};
const GV=`uniform vec4 uC;uniform vec2 uN;out vec2 q;void main(){vec2 p=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);q=p;gl_Position=uVP*vec4(uC.xyz+(vec3(uN.y,0.,-uN.x)*p.x+vec3(0.,1.,0.)*p.y)*uC.w,1.);}`,
GF=`in vec2 q;out vec4 o;uniform vec3 uK;float ln(float x,float w){return smoothstep(w+fwidth(x)*1.5,w*.3,abs(x));}
void main(){float r=length(q);if(r>1.)discard;float a=atan(q.y,q.x),t=uK.y,rim=ln(r-.90,.020)+.6*ln(r-.70,.008)+.5*ln(r-.36,.008);float n=8.,s=abs(fract((a+t*.25)/6.28318*n)-.5)*2.;float tri=ln(r-.70-.17*s,.012)*step(.70,r)*step(r,.90)+ln(r-.36-.30*(1.-s),.010)*step(.36,r)*step(r,.70)*.7;
 float g=.16*exp(-pow((r-.90)*9.,2.))+.10*(1.-r*r)+.05*sin(r*22.-t*3.)*(1.-r);vec3 c=mix(vec3(.30,.62,1.),vec3(.75,.95,1.),rim);o=vec4(c*(rim*.44+tri*.36+max(g,0.))*uK.x,0.);}`;
function glowDraw(){
  const now=XX.time||0;let any=false;for(const p of PAL)if(p.id!==null&&now-p.t<.25)any=true;if(!any)return;if(!gp){if(gerr)return;try{gp=program(GV,GF,'reactPalm');}catch(e){gerr=1;XX.logErr('react:palm',e);return;}}
  gl.useProgram(gp);gl.uniformMatrix4fv(gp.u('uVP'),false,VP);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.bindVertexArray(fsVAO);
  for(const p of PAL){if(p.id===null||now-p.t>=.25)continue;const k=sst(.15,.6,now-p.t0)*sst(.25,.05,now-p.t);gl.uniform4f(gp.u('uC'),p.x,p.y,p.z,.34*(.85+.15*k));let nx=p.nx,nz=p.nz;{let cx=S.cam.pos[0]-p.x,cz=S.cam.pos[2]-p.z;const l=hypot(cx,cz)||1;cx/=l;cz/=l;const d=nx*cx+nz*cz;if(abs(d)<.62){const s=d<0?-1:1,ex=nx-cx*d,ez=nz-cz*d,e=hypot(ex,ez)||1;nx=ex/e*.785+cx*.62*s;nz=ez/e*.785+cz*.62*s;}}gl.uniform2f(gp.u('uN'),nx,nz); // seen from the side the disc would be a line: it turns towards the eye a little
    gl.uniform3f(gp.u('uK'),k*(.85+.15*sin(now*2.3)),now%600,0);gl.drawArrays(gl.TRIANGLES,0,6);stats.draws++;}
  gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.depthMask(true);
}
glowDraw.label='react:palm';XX.onReady(()=>{(XX.drawFx=XX.drawFx||[]).push(glowDraw);},'react:palm');

// =====================================================================================================
// 4. 實例化人群：同樣的動作烘成片段。每種「手上有什麼」一組
// =====================================================================================================
const LIFE=XX.qzLife,MO=LIFE&&LIFE.motion;if(!MO||!LIFE.person)return;
const FIG=LIFE.fig,{BN,RIGS,ARCH}=FIG,{CLIPS,rigid,add,sub,app,eul,carry,wave:W}=MO,M=RIGS.M,F=RIGS.F,K=RIGS.K,CL=MO.CL,SETS=RX.poseSets={};
const hnd=(P,R,k,s)=>({hand:P.at(BN.chest,[k*H[0]*s,R.shY+H[1]*s,H[2]*s]),pole:[k*H[3],H[4],H[5]]});
const arms=(fn,base,busy)=>(k,q,s,R,P,pr)=>busy&&(busy==='RL'||busy===(k<0?'R':'L'))?base(k,q,s,R,P,pr)||{}:fn(k,q,s,R,P);
const reg=(name,c)=>{CLIPS[name]=c;MO.reserveClip(name);return name;};
// a stick carried off the ground while its owner hurries
const caneUp={prop(P,q,s,R){const g=[-.27*s,R.hipY+.12*s,.24*s],h=P.at(BN.chest,[-.24*s,R.shY-.30*s+.03*s*W(q,1),.30*s]),RR=eul(-.75+.12*W(q,1),0,.10);rigid(P,'prop',RR,sub(h,app(RR,g)));return h;},arms:(k,q,s,R,P,g)=>({grip:[g,[0,.5,.8],[.1,-.8,.6]],pole:[-.7,-.6,-.5]})};
const caneLow=prop=>(P,q,s,R)=>{const g=[-.27*s,R.hipY+.12*s,.24*s],h=P.at(BN.chest,[-.25*s,R.shY-.44*s,.24*s]),RR=eul(-1.42,.15,.10);rigid(P,'prop',RR,sub(h,app(RR,g)));return h;};
// which walk clip leads to which set, and which sets have people with a brim over the ears (they hold their ears, not their crown)
const BYW={old:'oM',oldF:'oF',pole:'pole',load:'load',loadF:'loadF',push:'push',umb:'umb',umbF:'umbF',hold:'hold',arm:'arm',lamp:'lamp',lampF:'lampF',spear:'spear'};
const brim=k=>/^(douli|helm|dongpo)$/.test(ARCH[k].head[0])?1:0,HATS=new Set();for(const k in ARCH)HATS.add((BYW[ARCH[k].walk]||ARCH[k].R.id)+brim(k));
function make(id,R,o){
  o=o||{};const fem=R===F,s1=R.top/1.7,base=o.base?CLIPS[o.base]:{},busy=o.busy,pr=o.prop===undefined?base.prop:o.prop,ba=o.arms||base.arms,A=f=>arms(f,ba,busy),old=o.old,st=o.stoop||0,S={};SETS[id]=S;const com=Object.assign({R},pr?{prop:pr}:{},st?{stoop:st}:{});
  const bp=busy&&!o.loose; // a heavy load: the body cannot throw itself about
  if(o.sit){ // seated people jerk back on their stool, then fold over their knees
    const B={R,sit:1,...(base.sq?{sit:0,sq:1}:{}),...(pr?{prop:pr}:{})};
    S.startle=reg('rxSt'+id,{...B,n:12,dur:STARTLE,fn(c,q){const u=q*STARTLE,k=sst(0,.13,u);c.k=k;c.lean=mix(base.lean||.06,base.sq?.35:-.16,k);c.head=[.10*k,0,0];},arms:A((k,q,s,RR,P)=>{startleHand(2,k,sst(0,.13,q*STARTLE),fem);return hnd(P,RR,k,s);})});
    S.huddle=reg('rxHd'+id,{...B,n:8,dur:.6,lean:base.sq?1.05:.95,fn(c,q){c.head=[.55+.02*W(q,2),0,0];},arms:A((k,q,s,RR,P)=>{huddleHand(k,.008*W(q,2),0);return hnd(P,RR,k,s);})});S.peek=reg('rxPk'+id,{...B,n:12,dur:2.6,lean:.40,head:[-.05,0,0],arms:A((k,q,s,RR,P)=>{peekHand(k,0,0);return hnd(P,RR,k,s);})});return;}
  // 驚
  const vs=fem?[2,1]:[0,1];S.startle=(busy?[vs[0]]:vs).map(v=>reg('rxSt'+id+v,{...com,n:12,dur:STARTLE,fn(c,q,s){const u=q*STARTLE,k=sst(0,.13,u),j=sin(clamp(u/.22,0,1)*PI),K=k*(1+exp(-u*6)*sin(u*20)*.35),z=-.36*sst(.03,.24,u);c.lean=(id==='push'?.10:bp?-.12:-.34)*K;c.back=-(id==='push'?.05:.15)*k*s;c.squat=(.07*k-(bp?0:.045*j))*s;c.turn=(v===1?.22:-.16)*k;c.head=[.16*k,(v===1?-.12:.10)*k,(v===1?.08:-.06)*k];c.feet=[[.08*k,.01,0,.03*j,0],[bp?z*.7:z,-.03*k,0,.09*sin(clamp((u-.02)/.24,0,1)*PI),.30*sin(clamp((u-.02)/.24,0,1)*PI)]];},
    arms:A((k,q,s,RR,P)=>{const u=q*STARTLE,g=sst(0,.13,u)*(1+exp(-u*6)*sin(u*20)*.35);startleHand(v,k,g,fem);const h=hnd(P,RR,k,s);h.wx=(v!==2?-.75:-.1)*min(1,g);return h;})}));
  // 逃
  const str=(o.stride||(R===K?2.15:fem?1.90:2.28))*s1,duty=o.duty||.34,D2=duty/2,lift=(old?.06:bp?.13:fem?.16:R===K?.26:.24);
  S.panic=(busy?[0]:[0,1,2]).map(v=>reg('rxPn'+id+v,{...com,run:1,n:16,stride:str,duty,lift,toe:old?.6:1.1,twist:1.25,sway:.7,wide:fem?.55:.72,fn(c,q,s){const b=cos((q-D2)*2*TAU);c.squat=((bp?.075:.055)+(old?.012:bp?.022:.034)*b)*s;c.lean=(o.lean||(old?.20:fem?.28:R===K?.24:.44))+.03*b;c.side=.045*W(q,1);c.head=[(old?-.30:-.16)-.04*b,0,.05*W(q,1)];},
    arms:A((k,q,s,RR,P)=>{if(old)put(.19,.08+.06*W(q,1,k*.2),.36,.8,-.6,-.2);else panicHand(v,k,q,fem);const h=hnd(P,RR,k,s);h.wx=-.2+.35*W(q,1,k*.25);return h;})}));
  // 伏、探
  const low=o.duck; // loads that cannot be put down: duck under them
  const hb=low?{squat:.17*s1,lean:.34,feet:[[.16,.03],[-.18,-.03]]}:{sq:1,low:.265,lean:1.12,...(o.propLow?{prop:o.propLow}:{})},hat=[0,1].filter(e=>HATS.has(id+e));if(!hat.length)hat.push(0);
  S.huddle=hat.map(e=>reg('rxHd'+id+e,{...com,...hb,n:8,dur:.6,fn(c,q){c.head=[(low?.40:.80)+.02*W(q,2),0,0];c.lean+=.010*W(q,1);},arms:A((k,q,s,RR,P)=>{huddleHand(k,.008*W(q,2),e);const h=hnd(P,RR,k,s);h.wx=-.5;return h;})}));
  S.peek=hat.map(e=>reg('rxPk'+id+e,{...com,...hb,n:14,dur:2.6,lean:low?.18:.56,fn(c,q){c.head=[(low?-.02:-.10)+.02*W(q,2),0,0];c.lean+=.03*W(q,2);},arms:A((k,q,s,RR,P)=>{peekHand(k,.006*W(q,5),e);const h=hnd(P,RR,k,s);h.wx=-.4;return h;})}));
  if(!busy)S.relax=reg('rxRl'+id,{...com,n:20,dur:RELAX,fn(c,q){const u=q*RELAX,k=1-sst(1.5,RELAX,u),br=sin(u*5.2)*exp(-u*.7);c.lean=.14*k+.05*br;c.head=[.12*k,.35*sin(u*2.6)*k,0];c.squat=.012*k;},arms:(k,q,s,RR,P)=>{const u=q*RELAX,e=1-sst(1.5,RELAX,u),m=sst(.25,.5,u)*sst(1.35,1,u);if(k>0)put(mix(.20,.02,e),mix(-.47,-.13,e),mix(.04,.19,e),.8,-.7,-.2);else put(mix(.20,.05,m),mix(-.47,.20,m),mix(.04,.16,m),.85,-.6,-.1);return hnd(P,RR,k,s);}});
}
make('M',M);make('F',F);make('K',K);
make('oM',M,{busy:'R',loose:1,old:1,stoop:.22,prop:caneUp.prop,propLow:caneLow(),arms:caneUp.arms,stride:1.15,duty:.50});make('oF',F,{busy:'R',loose:1,old:1,stoop:.26,prop:caneUp.prop,propLow:caneLow(),arms:caneUp.arms,stride:1.15,duty:.50});
make('pole',M,{base:'pole',busy:'R',duck:1,stride:1.50,duty:.44,lean:.18});make('load',M,{base:'load',busy:'RL',duck:1,stride:1.35,duty:.44,lean:.44});make('loadF',F,{base:'loadF',busy:'RL',duck:1,stride:1.30,duty:.44,lean:.40});
make('push',M,{base:'push',busy:'RL',duck:1,stride:1.45,duty:.44,lean:.42});make('umb',M,{base:'umb',busy:'R',loose:1});make('umbF',F,{base:'umbF',busy:'R',loose:1});
make('hold',F,{base:'hold',busy:'RL',loose:1,stride:1.80});make('arm',F,{base:'arm',busy:'L',loose:1});make('lamp',M,{base:'lamp',busy:'R',loose:1});make('lampF',F,{base:'lampF',busy:'R',loose:1});
make('sit',M,{sit:1,base:'sit'});make('sitF',F,{sit:1,base:'sitF'});make('wash',F,{sit:1,base:'wash'});
// 城門軍士：雙手持槍，側身對敵；空手的練家子：推掌
const stance=(c,q,s,lo)=>{const w=W(q,1),b=W(q,3);c.squat=(lo+.006*b)*s;c.back=.03*w*s;c.lean=.10;c.feet=[[.29-.03*w,.03,0,0,0],[-.27-.03*w,-.05,0,0,.10]];};
SETS.spear={guard:reg('rxGdSpear',{R:M,n:24,dur:6.5,fn(c,q,s){stance(c,q,s,.10);c.turn=-.52;c.head=[.02,.50,0];},prop(P,q,s,R){const w=W(q,1),b=W(q,3),r=P.at(BN.chest,[-.17*s,R.shY-.40*s,.02*s]),u=(l=>[(.20+.02*w)/l,(.20+.015*b)/l,.95/l])(hypot(.20+.02*w,.20+.015*b,.95)),RR=carry([0,1,0],[0,0,1],u,[0,1,-.2]);rigid(P,'prop',RR,sub(r,app(RR,[-.30,.86,.13])));return RR;},
  arms:(k,q,s,R,P,RR)=>({grip:[P.at(BN.prop,[-.30,k<0?.86:1.42,.13]),app(RR,[0,1,0]),k<0?[.8,-.3,.3]:[-.8,-.35,.2]],pole:k<0?[-.8,-.4,-.7]:[.6,-.8,.1]})})};
for(const[id,R]of[['M',M],['F',F]])SETS[id].guard=reg('rxGd'+id,{R,n:20,dur:5,fn(c,q,s){stance(c,q,s,.09);c.turn=-.34;c.head=[0,.32,0];},arms:(k,q,s,RR,P)=>{k>0?put(.06,.03+.010*W(q,2),.45,.7,-.8,-.1):put(.02,-.17+.008*W(q,2),.27,.9,-.5,-.2);const h=hnd(P,RR,k,s);h.up=[0,1,.15];h.fwd=[-k*.9,0,.1];return h;}});
// a person whose standing clip is seated keeps the seat
const nameOf=c=>c&&c.id||'';
function setOf(a){if(a.rxk!==undefined)return a.rxk;const D=ARCH[a.key],s=nameOf(a.cs),c=CLIPS[s];let k=null;if(D){if(s==='wash')k='wash';else if(c&&c.sit)k=D.R===F?'sitF':D.carry&&D.carry[0]==='rod'?null:'sit';else if(!/^(row|punt|puntF|fish|bear)$/.test(D.walk))k=BYW[D.walk]||D.R.id;}return a.rxk=k;}
const HEAVY={pole:2.4,load:2.2,loadF:2.0,push:2.3,oM:1.7,oF:1.6,hold:2.8};
RX.poseSpeed=a=>{const k=setOf(a),D=ARCH[a.key];return(HEAVY[k]||(!D?3:D.R===K?2.8:D.R===F?3.1:3.7))*(.94+.12*(a.seed||.5));};
RX.poseFixed=a=>{const k=setOf(a);return !!a.boat||!k||/^(sit|sitF|wash)$/.test(k);};

// ---- playing the clips: the GPU mixes two rows, the one left and the one entered ----
const OUT=[0,0,0],ONE=RX.poseOne={startle:1,relax:1},BL={startle:.11,panic:.18,peek:.30};
function clipOf(a,P){
  if(P==='walk'||P==='run')return a.cw;const k=setOf(a),S=k&&SETS[k];if(P==='idle'||!S)return a.cs;let n=S[P];
  if(!n)n=P==='panic'?S.huddle:P==='guard'?(SETS[ARCH[a.key].R.id].guard||S.startle):null;if(!n)return a.cs;return CL[!Array.isArray(n)?n:P==='huddle'||P==='peek'?n[n.length>1?brim(a.key):0]:n[floor(fr((a.seed||0)*13.7)*n.length)%n.length]];
}
const rowOf=X=>X.c.row+(X.one?min(X.p,(X.c.n-1)/X.c.n):fr(X.p))*X.c.n;
RX.poseLife=(a,q,now,dt)=>{
  const O=XX.qingming.O;let X=a.xq;if(!X||X.out)X=a.xq={c:null,p:0,one:0,r0:-1,k:1,bd:.25,name:'',x:q.x,z:q.z,out:0,t1:0};dt=min(dt,.2);
  const st=hypot(q.x-X.x,q.z-X.z);X.x=q.x;X.z=q.z;a.X=q.x;a.Y=q.y;a.Z=q.z;a.x=O.x-q.x;a.z=q.z-O.z;if(!a.P&&!a.fn)a.set=0;if(a.x0!==undefined){a.x0=q.x;a.y0=q.y-(a.oy||0);a.z0=q.z;a.sx=a.sz=0;a.mv=0;a.on=1;}
  a.sl=0;a.W+=wrap(q.yaw-a.W)*min(1,dt*14);
  if(q.pose!==X.name){const c=clipOf(a,q.pose);X.name=q.pose;if(c&&c!==X.c){X.r0=X.c?rowOf(X):-1;X.c=c;X.k=0;X.bd=BL[q.pose]||.25;X.one=ONE[q.pose]&&!c.stride&&c.id.slice(0,2)==='rx'?1:0;X.p=X.one?0:c.stride?a.ph||fr(a.seed*5):fr(now/c.dur+a.seed*7);}}
  const c=X.c;if(c){if(c.stride){if(st<2)X.p=fr(X.p+st/(c.stride*a.sc));}else X.p+=dt/c.dur;if(!X.one)X.p=fr(X.p);}if(X.k<1)X.k=min(1,X.k+dt/X.bd);
  let h=q.head||0;const t=now+a.seed*20;if(q.pose==='peek')h=h*.4+clamp(sin(t*1.15)*1.25,-1,1)*.75;else if(q.pose==='huddle')h*=.3;else if(q.pose==='panic'&&fr(a.seed*3.3)>.4)h+=sst(.35,.75,sin(t*1.5))*(fr(a.seed*7.7)>.5?1.1:-1.1);a.hd=(a.hd||0)+(clamp(h,-1.15,1.15)-(a.hd||0))*min(1,dt*9);
};
RX.poseRow=(a,ra,rb,bl,now)=>{
  const X=a.xq,o=OUT,main=bl>.5?rb:ra;o[0]=ra;o[1]=rb;o[2]=bl;
  if(!(a.rx||a.rec&&a.rec.rx)){if(!X.t1){X.out=1;X.t1=now||1e-6;X.r0=X.c?rowOf(X):-1;}const k=(now-X.t1)/.28;if(k>=1||k<0||X.r0<0){a.xq=null;if(a.P)a.hd=0;return o;}o[0]=X.r0;o[1]=main;o[2]=k*k*(3-2*k);return o;} // back into the owner's own movement
  if(!X.c)return o;const r=rowOf(X);if(X.k>=1){o[0]=o[1]=r;o[2]=0;}else{o[0]=X.r0>=0?X.r0:main;o[1]=r;o[2]=X.k*X.k*(3-2*X.k);}return o;
};

// =====================================================================================================
// 5. 看樣：poseShow(['farmer','@man,sect,sword|名字'],'panic',x,y,z,{gap,yaw}) —— @ 開頭是 figKit 的造型字串，其餘是 qzLife 的造型；之後 poseShowStep(dt[, 換姿勢])
// =====================================================================================================
let SH=[];
RX.poseShow=(keys,pose,x,y,z,o)=>{
  o=o||{};RX.poseHide();const gap=o.gap||1.5,ya=o.yaw||0;SH=keys.map((k,i)=>{const d=(i-(keys.length-1)/2)*gap,li=o.line==null?ya:o.line,X=x+cos(li)*d,Z=z-sin(li)*d,q={x:X,y,z:Z,yaw:ya,head:0,pose,senior:undefined,glow:null},p={q,v:0,x:X,y,z:Z};
  if(k[0]==='@'){const L=k.slice(1).split('|'),e=XX.enemySys.figure({look:L[0],name:L[1]||'',x:X,y,z:Z,yaw:ya,sc:+L[2]||1}),F=XX.enemySys.figures;if(F.indexOf(e)<0)F.push(e);e.sc=+L[2]||1;p.o=e;const l=L[0];p.v=/old/.test(l)?1.7:/kid|boy/.test(l)?2.8:/woman/.test(l)?3.1:3.6;if(L[3])q.senior=true;}
  else{const a=p.a=LIFE.person(k,{x:0,y:0,z:0,yaw:0,show:1},{});a.fn=()=>{a.X=q.x;a.Y=q.y;a.Z=q.z;a.W=q.yaw;};a.fn();a.set=1;p.v=RX.poseSpeed(a);}
  return p;});return SH;
};
RX.poseHide=()=>{const F=XX.enemySys.figures;for(const p of SH){const L=p.a?LIFE.agents:F,i=L.indexOf(p.a||p.o);if(i>=0)L.splice(i,1);if(p.o)p.o.dead=true;}SH=[];};
RX.poseShowStep=(dt,pose,o)=>{for(const p of SH){const q=p.q,w=p.a||p.o;if(pose)q.pose=pose;if(o&&o.head!=null)q.head=o.head;if(q.pose==='panic'||q.pose==='walk'){const v=(q.pose==='walk'?1.2:p.v)*dt;q.x+=sin(q.yaw)*v;q.z+=cos(q.yaw)*v;}w.rx=q.pose==='off'?null:q;}};
