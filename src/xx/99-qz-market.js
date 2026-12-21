// 99-qz-market.js — 青溪散修坊市：以「煙雨水巷」江南水鄉場景作坊市（一河兩岸、石拱橋、白牆黛瓦、垂柳、燈籠），
//   建在東南雲海的一座浮島上（青州大地圖「青溪散修坊市」= 宗門外的市集）。
//   · 幾何：原場景的程序生成碼原樣移植（同一隨機種子與佈局），改寫成 arch 幾何批次；細桿減面、山牆分段減半、遠景土丘略去，
//     兩岸草地、圍牆與浮島岩基為新增。比例 ×1.1。
//   · 可行走：兩岸街巷與石拱橋（橋面高度沿用原場景的 deck 曲線）；屋舍、河岸、橋欄、圍牆皆有碰撞。坊市全區為安全區。
//   · 店家：赤砂幫分舵（白玉衡，第二章第二回）、臨水客棧（歇息）、回春丹坊、萬用雜貨、千錘煉器鋪、懸賞榜、聽雨茶樓、
//     永和當鋪、土地廟、北渡口（飛舟渡口）；坊市北端的傳送陣可開青州大地圖。
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const QZ = XX.qingzhou, W2 = XX.ch2World, TL = XX.townLife, C = XX.combat, PL = XX.player, P = S.player;
  if (!QZ || !W2 || !QZ.spec || !QZ.spec.qz_market) { XX.logErr && XX.logErr('qzMarket', new Error('qingzhou missing — 青溪坊市 disabled')); return; }
  const hyp = Math.hypot;
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const has = id => (TL && TL.has ? TL.has(id) : 0), give = (id, n) => (TL && TL.give ? TL.give(id, n || 1) : 0);
  const iname = id => (TL && TL.items && TL.items[id] ? TL.items[id].name : id);
  const stones = () => (PL.stones | 0);

  // ---- the scene generator (from jiangnan-rpg-v4.html; E receives the triangles) -------------------------
  function jnGen(E){
  let seed=6293;const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),A=(a,b)=>a.map((v,i)=>v+b[i]),S=(a,b)=>a.map((v,i)=>v-b[i]),K=(a,k)=>a.map(v=>v*k),D=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],U=a=>K(a,1/(Math.hypot(...a)||1));
  function tri(a,b,c,k,m=0){if(!E.mute)E.tri(a,b,c,k,m)}function q(a,b,c,d,k,m=0){if(!E.mute)E.q(a,b,c,d,k,m)}function box(x,y,z,w,h,d,k,m=0){let a=x-w/2,b=x+w/2,f=z-d/2,j=z+d/2,t=y+h;const A=[a,y,f],B=[b,y,f],C=[b,y,j],D=[a,y,j],E=[a,t,f],F=[b,t,f],G=[b,t,j],H=[a,t,j];q(E,H,G,F,k,m);q(A,E,F,B,k,m);q(D,C,G,H,k,m);q(A,D,H,E,k,m);q(B,F,G,C,k,m);q(A,B,C,D,k,m)}
  function rod(a,b,r,s,k,n=6){if(r<.016)return;n=r<.03?3:r<.06?Math.min(n,4):n;const v=U(S(b,a)),u=U(X(v,Math.abs(v[1])>.9?[1,0,0]:[0,1,0])),w=X(v,u),p=(p,r,i)=>A(p,A(K(u,r*Math.cos(i*2*Math.PI/n)),K(w,r*Math.sin(i*2*Math.PI/n))));for(let i=0;i<n;i++)q(p(a,r,i),p(a,r,i+1),p(b,s,i+1),p(b,s,i),k)}
  function blob(x,y,z,a,b,d,k,n=8){const p=(i,j)=>{let u=i*2*Math.PI/n,v=j*Math.PI/5;return[x+a*Math.cos(u)*Math.sin(v),y+b*Math.cos(v),z+d*Math.sin(u)*Math.sin(v)]};for(let i=0;i<n;i++)for(let j=0;j<5;j++)q(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),K(k,.85+R()*.27))}
  const white=[.88,.86,.77],tile=[.18,.23,.24],wood=[.32,.20,.13],stone=[.56,.56,.49],gold=[1,.55,.18],leaf=[.31,.45,.23],walls=[];
  box(0,-.16,0,8,.16,92,[.24,.47,.42],1);for(const s of [-1,1]){box(s*5.25,.17,0,2.5,.15,85,stone,3);for(let z=-42;z<42;z+=.88){box(s*4.06,-.31,z,.20,.53,.85,K(stone,.68+R()*.24));box(s*4.08,.22,z,.27,.12,.86,K(stone,.88+R()*.19));}box(s*17.2,.17,0,2.2,.12,80,stone,3);for(let z=-32;z<35;z+=8)box(s*11.4,.17,z,12,.12,1.55,stone,3);}
  function roof(x,z,w,d,y,h){const p=(u,v)=>[x+u*(w/2+.38),y+h*(1-Math.abs(v))**1.45+.32*Math.abs(u)**7*(.48+.52*Math.abs(v)),z+v*(d/2+.40)];for(let i=0;i<16;i++)for(let j=0;j<8;j++){let u=i/8-1,v=j/4-1;q(p(u,v),p(u,v+.25),p(u+.125,v+.25),p(u+.125,v),K(tile,.81+R()*.31),4)}for(const v of [-1,0,1])for(let i=0;i<16;i++)rod(p(i/8-1,v),p((i+1)/8-1,v),v===0?.09:.055,.055,tile,5);for(const u of [-1,1])for(let j=0;j<8;j++){let a=p(u,j/4-1),b=p(u,(j+1)/4-1),xx=x+u*w/2;rod(a,b,.055,.055,tile,5);const v=[[xx,y-.08,a[2]],[xx,a[1]-.11,a[2]],[xx,b[1]-.11,b[2]],[xx,y-.08,b[2]]];q(...(u>0?v:v.reverse()),white)}}
  function win(x,y,z,s,w=.76){box(x,y,z,.10,.73,w,wood);box(x+s*.061,y+.07,z,.035,.59,w-.14,[.70,.45,.22],2);for(let j=-1;j<=1;j++)box(x+s*.084,y+.06,z+j*w*.20,.042,.61,.036,wood);box(x+s*.087,y+.37,z,.04,.043,w-.12,wood);box(x+s*.10,y-.045,z,.20,.07,w+.15,stone)}
  // Architectural details use a separate deterministic seed so the village layout is preserved.
  const waterLamps=[];
  function gable(x,z,d,y,h,variant){
   const span=d/2+.24, thick=.20;
   const top=u=>{const a=Math.abs(u),base=y+h*(1-a)**1.45;return base+.27+(variant===0?.34*Math.exp(-((a-.08)**2)/.025)+.32*a**9:variant===1?.12+.28*a**8+.22*Math.exp(-((a-.51)**2)/.023):.24+.28*a**10+.13*Math.cos(a*10));};
   for(let j=0;j<16;j++){const u=j/8-1,v=(j+1)/8-1,a=z+u*span,b=z+v*span,p=top(u),r=top(v),l=x-thick/2,f=x+thick/2;
   q([f,y-.40,a],[f,p,a],[f,r,b],[f,y-.40,b],white,5);q([l,y-.40,b],[l,r,b],[l,p,a],[l,y-.40,a],white,5);
   q([x-.20,p,a],[x-.20,r,b],[x+.20,r,b],[x+.20,p,a],tile,4);
   for(const s of [-1,1]){rod([x+s*.19,p,a],[x+s*.19,r,b],.043,.043,tile,5);rod([x+s*.15,p-.12,a],[x+s*.15,r-.12,b],.032,.032,[.31,.33,.31],5);}
   }
   for(const s of [-1,1]){box(x,y-.4,z+s*span,thick,top(s)-y+.4,.035,white,5);rod([x,top(s)-.01,z+s*span],[x,top(s)+.13,z+s*(span+.16)],.073,.028,tile,7);}
  }
  function leanTo(f,y,z,d,s,reach){
   const p=(u,v)=>[f+s*u*reach,y-.38*u+.11*u**4+.13*Math.abs(v)**8,z+v*d/2];
   for(let i=0;i<5;i++)for(let j=0;j<14;j++){let u=i/5,v=j/7-1;const a=[p(u,v),p(u,v+1/7),p(u+.2,v+1/7),p(u+.2,v)];q(...(s>0?a:a.reverse()),K(tile,.86+.13*((i+j)%3)/2),4);}
   for(let j=0;j<22;j++){let v=j/11-1;rod(p(1,v),p(1,v+1/11),.043,.043,tile,6);if(j%2===0){const a=p(1,v);rod([a[0]-s*.09,a[1]-.08,a[2]],[a[0]+s*.035,a[1]-.08,a[2]],.036,.036,wood,5);}}
  }
  function lattice(f,y,z,s,w,h,lit){
   box(f,y,z,.13,h,w,[.23,.14,.10]);box(f+s*.077,y+.065,z,.025,h-.13,w-.13,lit?[.90,.43,.115]:[.22,.19,.15],lit?2:0);
   for(let j=1;j<6;j++)box(f+s*.105,y+.04,z+w*(j/6-.5),.041,h-.08,.033,wood);
   for(const j of [.16,.34,.66,.84])box(f+s*.11,y+h*j,z,.045,.032,w-.06,wood);
   for(const j of [-.30,0,.30]){const a=[f+s*.136,y+h*.35,z+j*w],b=[a[0],y+h*.50,a[2]+w*.11],c=[a[0],y+h*.65,a[2]],d=[a[0],y+h*.50,a[2]-w*.11];for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]])rod(p,q,.015,.015,wood,4);}
   box(f+s*.08,y-.035,z,.26,.055,w+.14,stone);
  }
  function detailHouse(x,z,w,d,h,s){
   const f=x+s*w/2,y=.19,front=Math.abs(x)<11,idx=Math.abs(Math.round(z/7)),type=(idx+(s>0?1:0))%3;
   if(front||idx%2===0){gable(x-w/2+.035,z,d,y+h,1.08+d*.08,type);if(type!==1)gable(x+w/2-.035,z,d,y+h,1.08+d*.08,(type+1)%3);}
   // Dark base stones, timber posts, and a carved door surround.
   for(let j=0;j<9;j++){let zz=z+d*(j/9-.445);box(f+s*.075,y+.045,zz,.11,.25,d/9-.035,K(stone,.66+(j%4)*.075),6);}
   for(const j of [-.47,.47]){box(f+s*.071,y+.32,z+j*d,.15,h-.46,.14,wood);box(f+s*.11,y+.30,z+j*d,.25,.23,.26,stone,6);}
   for(const j of [-1,1]){box(f+s*.095,y+.33,z+j*.51,.17,1.52,.11,wood);box(f+s*.13,y+.35,z+j*.51,.22,.21,.17,stone,6);}
   box(f+s*.115,y+1.79,z,.23,.14,1.19,wood);box(f+s*.15,y+.90,z,.085,.043,.82,wood);
   for(const j of [-1,1])blob(f+s*.207,y+1.02,z+j*.115,.035,.038,.038,[.57,.39,.19],6);
   for(const j of [-.31,.31])lattice(f+s*.105,y+.79,z+j*d,s,.94,.85,(idx+(j>0?1:0))%4!==0);
   if(h>3.1){for(const j of [-.29,0,.29])lattice(f+s*.104,y+2.29,z+j*d,s,.82,.82,(idx+(j===0?1:0))%3!==0);}
   if(front&&type!==1){
    const long=d*.94,reach=type===0?.92:.65,top=y+2.23;leanTo(f+s*.10,top,z,long,s,reach);
    for(const j of [-.43,-.15,.15,.43]){const zz=z+j*long;box(f+s*(reach-.10),y+.30,zz,.11,1.58,.11,wood);box(f+s*(reach-.10),y+.22,zz,.19,.16,.19,stone,6);rod([f+s*(reach-.10),y+1.73,zz],[f+s*.20,y+2.08,zz],.05,.05,wood,5);}
    box(f+s*reach*.48,y+.15,z,reach,.095,long,stone,3);
   }
   if(front&&type===1&&h>3.1){
    const len=d*.82,out=.76,by=y+2.17;
    box(f+s*out*.52,by,z,out,.14,len,wood);box(f+s*out,by+.68,z,.105,.10,len,wood);
    for(let j=0;j<14;j++){const zz=z+len*(j/13-.5);box(f+s*out,by+.12,zz,.055,.59,.049,wood);if(j%4===0)rod([f+s*.06,by-.43,zz],[f+s*out,by+.04,zz],.057,.057,wood,5);}
    leanTo(f+s*.09,y+h-.12,z,len+.28,s,.91);
   }
   if(front&&idx%2===0){
    for(const j of [-1,1]){const zz=z+j*.78;rod([f+s*.27,y+2.05,zz],[f+s*.27,y+1.83,zz],.014,.014,wood,5);blob(f+s*.27,y+1.76,zz,.12,.15,.12,[.80,.18,.075],8);box(f+s*.27,y+1.70,zz,.105,.09,.105,[.99,.40,.11],2);}
   }
   if(front&&idx%2===0)waterLamps.push([x>0?1:-1,z,.8+(idx%3)*.10]);
  }
  // Waterside stone stairs, kept outside the navigation path.
  for(const s of [-1,1])for(const z of [-18,12])for(let i=0;i<4;i++)box(s*(4.17-i*.15),-.11,z,.17,.41-i*.072,1.34,K(stone,.88-i*.05),6);

  function house(x,z,w,d,h,s){const y=.19,f=x+s*w/2;box(x,y,z,w,h,d,K(white,.90+R()*.13),5);box(x,y,z,w+.13,.34,d+.13,K(stone,.78),3);box(x,y+h-.18,z,w+.07,.14,d+.07,wood);roof(x,z,w,d,y+h,1.08+d*.08);box(f,y+.32,z,.13,1.45,.95,wood);for(const j of [-.31,.31])win(f,y+.83,z+j*d,s);if(h>3.1)for(const j of [-.29,0,.29])win(f,y+2.35,z+j*d,s,.69);box(f+s*.24,y+.12,z,.54,.15,1.23,stone,3);if(R()>.25){rod([f,y+2.27,z+.67],[f+s*.38,y+2.27,z+.67],.036,.036,wood);rod([f+s*.38,y+2.27,z+.67],[f+s*.38,y+2.04,z+.67],.018,.018,wood);blob(f+s*.38,y+1.93,z+.67,.115,.145,.115,[.94,.27,.095],7);box(f+s*.38,y+1.89,z+.67,.13,.09,.13,gold,2)}walls.push([x-w/2-.16,x+w/2+.16,z-d/2-.16,z+d/2+.16]);detailHouse(x,z,w,d,h,s)}
  for(const s of [-1,1])for(const z of [-29,-22,-15,-8,7,14,21,28]){const keep=((s===1&&z===-29)||(s===-1&&z===28)),b=walls.length,l=waterLamps.length;E.mute=!keep;house(s*(8.8+R()*.42),z+(R()-.5)*.8,4.25+R()*.8,4.1+R()*1.1,2.65+R()*1.35,-s);E.mute=false;if(!keep){walls.length=b;waterLamps.length=l;}if(R()>.16)house(s*(14.15+R()*.55),z+.65,3.8+R(),3.6+R()*1.2,2.3+R()*1.2,-s)}
  const deck=x=>.33+2*Math.max(0,1-(x/6.2)**2)**1.3,under=x=>Math.abs(x)<4.03?1.86*Math.sqrt(Math.max(0,1-(x/4.03)**2))-.06:-.14;
  for(let i=0;i<42;i++){let x=-6.2+i*12.4/42,b=x+12.4/42,y=deck(x),h=deck(b),u=under(x),v=under(b),k=K(stone,.84+R()*.24);q([x,y,-1.34],[x,y,1.34],[b,h,1.34],[b,h,-1.34],k,3);for(const s of [-1,1]){const z=s*1.34,a=[[x,u,z],[b,v,z],[b,h,z],[x,y,z]];q(...(s>0?a:a.reverse()),k);q([x,u,z+s*.055],[b,v,z+s*.055],[b,v+.13,z+s*.055],[x,u+.13,z+s*.055],K(k,1.13));rod([x,y+.43,z],[b,h+.43,z],.085,.085,stone);if(i%3===0)box(x,y,z,.14,.45,.16,K(stone,1.06))}q([x,u,1.34],[x,u,-1.34],[b,v,-1.34],[b,v,1.34],K(k,.73))}
  for(const s of [-1,1])for(const z of [-18,12]){box(s*3.47,.07,z,1.12,.12,2.5,wood);for(let j=0;j<8;j++)box(s*3.47,.19,z-1.11+j*.32,1.12,.035,.29,K(wood,.82+R()*.4));for(const j of [-1,1])rod([s*2.97,-.20,z+j*1.12],[s*2.97,.45,z+j*1.12],.06,.06,wood)}
  function willow(x,z){const h=2.7+R()*.8,k=[.30,.25,.16];rod([x,.19,z],[x+.26,h,z+.1],.20,.095,k);for(let i=0;i<8;i++){const a=i*.785+R()*.3,r=1+R()*1.2,b=x+Math.cos(a)*r,d=z+Math.sin(a)*r,y=h+.45+R()*.65;rod([x+.15,h-.63,z],[b,y,d],.075,.022,k);blob(b,y,d,.76,.61,.68,K(leaf,.8+R()*.37),7);for(let j=0;j<4;j++){let xx=b+(R()-.5)*.88,zz=d+(R()-.5)*.88,yy=y-.58-R()*.97;rod([xx,y,zz],[xx+.12,yy,zz+.12],.062,.019,K(leaf,.82+R()*.44),4)}}}
  for(const s of [-1,1])for(const z of [-35,-25,-11,-4,4,11,25,34])willow(s*(4.68+R()*.24),z+(R()-.5)*1.5);
  E.mute=true;for(let i=0;i<56;i++){const s=i%2?1:-1,z=R()*100-50,x=s*(20+R()*19);blob(x,-.15,z,2+R()*6,1+R()*5,3+R()*5,K([.34,.45,.36],.85+R()*.28))}E.mute=false;
  for(const s of [-1,1])for(const z of [-33,33]){const x=s*5.62;for(const dx of [-.63,.63])for(const dz of [-.7,.7])box(x+dx,.32,z+dz,.12,1.68,.12,wood);box(x,.24,z,1.6,.15,1.8,stone,3);roof(x,z,1.55,1.8,2,.62)}
  for(const s of [-1,1])for(const z of [-28,-14,-5,5,14,28]){const x=s*5.94;rod([x,.31,z],[x,1.68,z],.042,.035,wood);box(x,1.47,z,.19,.25,.19,gold,2);box(x,1.72,z,.25,.055,.25,tile);box(x,1.43,z,.23,.05,.23,tile)}
  const sites=[
   ['home','主角家・沈家小院',-1,7,'沈嬸','先看看柴房。出門沿河往北，過橋前可先認清祠堂的方向。'],
   ['hall','沈氏祠堂',-1,-29,'沈族長','昨夜有人在北渡口看見陌生船影。先去武館練過三式，再替村裡跑一趟。'],
   ['dojo','青竹武館',-1,-15,'退隱鏢頭・秦師父','木人不會還手，先把普攻、格擋和閃避各練一次。'],
   ['board','懸賞榜・順水鏢局',1,-22,'鏢師・阿武','有份貨單要交給北渡口的船夫。送到就能領賞。'],
   ['inn','臨水客棧',1,7,'許掌櫃','歇一晚再走。客房能恢復體力與內力。'],
   ['smith','周記鐵匠鋪',1,14,'周鐵匠','舊鐵料能換一把趁手的短刀。'],
   ['clinic','回春堂',1,-8,'葉郎中','金創藥能應急，解毒丹也有備貨。'],
   ['shop','萬用雜貨鋪',1,21,'吳貨郎','繩索、火摺子都有，也收村裡找來的雜物。'],
   ['tea','聽雨茶館',1,-15,'茶博士・阿蓮','北岸水淺，只有老船夫知道哪一段能靠岸。'],
   ['temple','土地廟',-1,21,'廟祝・徐伯','上炷香，走夜路也安心些。'],
   ['pawn','永和當鋪',1,28,'當鋪朝奉','東西可寄放在這裡。那枚古錢若有來歷，我也能看看。'],
   ['farm1','許家農舍',-1,14,'許大娘','菜畦旁有一把艾草，郎中也許用得上。'],
   ['farm2','織布人家',-1,-8,'織布大娘','竹籃裡有幾枚銅錢，是替你留的。'],
   ['farm3','河邊民居',-1,-22,'放雞的阿順','水缸旁撿到一枚舊錢，你拿去問問朝奉吧。'],
   ['gate','村口牌坊',-1,36,'守村民兵','北邊是渡口，南邊是村口。走遠前記得帶藥。'],
   ['ferry','北渡口',1,-36,'老船夫','把貨單給我。若只是想過河，我也能載你一程。']
  ].map(([id,name,s,z,npc,line])=>({id,name,s,z,npc,line,x:s*5.42,y:3.05}));
  const byId=Object.fromEntries(sites.map(o=>[o.id,o]));
  // Each program has a distinct massing, facade and street-side prop set.
  function feature(o){
   const {id,s,z}=o,red=[.49,.18,.11],dark=[.21,.15,.12],jade=[.23,.39,.33],blue=[.23,.34,.45],ochre=[.59,.41,.22],iron=[.25,.27,.27],paper=[.82,.70,.46];
   const B=(x,y,j,w,h,d,k,m=0)=>box(s*x,y,z+j,w,h,d,k,m), P=(x,y,j)=>[s*x,y,z+j], T=(a,b,r,k=wood,n=6)=>rod(P(...a),P(...b),r,r*.83,k,n), Rf=(x,j,w,d,y,h)=>roof(s*x,z+j,w,d,y,h), W=(x,y,j,w,h,lit=true)=>lattice(s*x,y,z+j,-s,w,h,lit);
   const wall=(x,j,w,d)=>{let a=s*x-w/2,b=s*x+w/2;walls.push([a-.12,b+.12,z+j-d/2-.12,z+j+d/2+.12]);};
   function body(x,j,w,d,h,y=.19,k=white){B(x,y,j,w,h,d,k,5);B(x,y,j,w+.12,.26,d+.12,stone,6);wall(x,j,w,d);}
   function gabled(x,j,w,d,h,y=.19,variant=0,k=white){body(x,j,w,d,h,y,k);Rf(x,j,w,d,y+h,.86+d*.095);for(const a of [-1,1])gable(s*(x+a*(w/2-.04)),z+j,d,y+h,.86+d*.095,variant);}
   function porch(f,y,j,len,reach,k=wood,base=.27){leanTo(s*f,y,z+j,len,-s,reach);for(const a of [-.43,0,.43]){if(a===0)continue;const p=j+a*len;B(f-reach+.12,base,p,.14,y-base-.24,.14,k);B(f-reach+.12,base-.05,p,.23,.15,.23,stone,6);T([f-reach+.12,y-.54,p],[f-.15,y-.19,p],.047,k);}B(f-reach*.45,base-.09,j,reach,.09,len,stone,3);}
   function door(x,y,j,w,h,k=dark){B(x,y,j,.13,h,w,k);for(const a of [-1,1]){B(x-.075,y,j+a*w*.49,.14,h+.04,.09,wood);B(x-.10,y+h*.45,j+a*.11,.05,.07,.07,ochre);}B(x-.07,y+h,j,.16,.12,w+.18,wood);}
   function banner(x,y,j,h,k){T([x+.32,y+.10,j],[x-.12,y+.10,j],.027,wood);B(x,y-h,j,.047,h,.42,k);B(x-.027,y-h+.07,j,.018,.028,.37,ochre);B(x-.03,y-.11,j,.018,.028,.37,ochre);}
   function jar(x,y,j,r,k){T([x,y,j],[x,y+r*1.35,j],r,k,10);T([x,y+r*1.33,j],[x,y+r*1.49,j],r*.79,dark,10);}
   function lantern(x,y,j,k=red){T([x,y+.22,j],[x,y,j],.017,wood);blob(s*x,y-.12,z+j,.14,.17,.14,k,8);B(x,y-.18,j,.17,.13,.17,[.94,.39,.10],2);}
   function rail(x,y,j,len,k=wood){B(x,y+.55,j,.09,.08,len,k);B(x,y+.09,j,.09,.07,len,k);for(let i=0;i<13;i++)B(x,y+.11,j+len*(i/12-.5),.05,.47,.055,k);}
   switch(id){
   case 'hall':{
    const y=.86;B(8.95,.18,0,5.55,.68,5.94,stone,6);for(let i=0;i<5;i++)B(5.62+i*.26,.18,0,.27,.14*(i+1),2.72,stone,3);
    body(9.58,0,4.14,5.52,2.84,y);Rf(9.10,0,5.08,5.84,3.54,.76);B(9.55,3.60,0,2.55,.85,3.42,red);Rf(9.55,0,3.16,4.08,4.43,.93);
    for(const a of [-2.26,-1.03,1.03,2.26]){B(6.89,y,a,.21,2.62,.21,red);B(6.89,y,a,.34,.22,.34,stone,6);B(6.89,3.27,a,.43,.13,.33,ochre);}
    door(7.46,y+.04,0,1.56,2.07,red);for(const a of [-1.76,1.76]){W(7.46,y+.82,a,.81,1.05);lantern(6.65,2.75,a);}
    B(6.76,2.91,0,.15,.36,1.60,dark);B(6.67,2.91,0,.035,.045,1.62,ochre);break;}
   case 'dojo':{
    B(8.95,.19,0,5.18,.13,5.72,[.54,.46,.32],3);body(10.49,0,2.28,5.35,2.02,.31);Rf(10.34,0,2.82,5.58,2.37,.89);
    for(const a of [-2.53,2.53]){B(8.25,.30,a,3.05,.95,.20,white,5);B(8.25,1.25,a,3.16,.11,.32,tile,4);B(6.73,.30,a,.19,2.05,.19,red);}
    for(const a of [-1.44,1.44]){T([7.47,.33,a],[7.47,1.78,a],.14,wood,9);for(const h of [.84,1.15,1.40])T([7.47,h,a],[7.00,h+.09,a+.25],.055,wood);B(7.47,.29,a,.65,.14,.63,stone,3);}
    for(const a of [-.66,.66]){B(8.91,.32,a,.14,1.46,.13,dark);T([8.74,.44,a],[8.93,1.67,a+.12],.036,wood);}B(8.91,1.05,0,.13,.10,1.46,wood);banner(6.69,2.28,2.23,1.06,red);break;}
   case 'inn':{
    gabled(9.21,0,4.58,5.48,4.07,.19,0);B(6.63,2.38,0,1.14,.17,5.06,dark);rail(6.05,2.52,0,4.94,red);porch(7.02,4.20,0,5.44,1.08,red,2.51);porch(6.99,2.27,0,5.47,.95,wood);
    door(6.91,.30,0,1.18,1.82);for(const a of [-1.77,1.77]){W(6.89,.76,a,1.25,.98);W(6.89,2.69,a,1.25,.95);lantern(6.07,2.03,a);jar(6.47,.30,a*.76,.23,ochre);}W(6.89,2.69,0,1.11,.95);break;}
   case 'smith':{
    body(9.65,0,3.32,4.72,2.25,.19,[.62,.60,.53]);Rf(9.65,0,3.46,4.87,2.45,.82);porch(8.01,2.37,0,4.92,1.84,dark);B(9.83,.22,1.48,.93,3.73,.91,[.40,.33,.28],6);B(9.83,3.95,1.48,1.13,.14,1.10,iron);B(9.83,4.09,1.48,.71,.12,.68,dark);
    B(7.54,.28,1.47,1.02,1.13,1.13,[.40,.32,.28],6);B(6.99,.70,1.47,.085,.38,.55,[.96,.28,.045],2);B(6.93,1.08,1.47,.17,.10,.69,stone);B(6.64,.27,-1.37,.60,.50,.61,wood);B(6.64,.77,-1.37,.37,.22,.50,iron);B(6.64,.99,-1.37,.45,.08,.75,iron);jar(7.22,.28,-1.84,.23,iron);break;}
   case 'clinic':{
    gabled(9.05,0,4.05,4.82,2.81,.19,1);porch(7.04,2.26,0,4.79,.91,jade);door(7.00,.31,-.85,.99,1.71,jade);W(6.97,.78,1.03,1.53,.92);banner(6.14,2.12,-1.72,.92,jade);
    for(const a of [.62,1.25,1.88]){B(6.53,.29,a,.62,.47,.51,wood);B(6.53,.76,a,.70,.06,.55,ochre);for(const j of [-.13,0,.13])jar(6.53,.82,a+j,.071,jade);}for(const a of [-.45,0,.45]){T([6.56,1.94,a],[6.56,1.67,a],.014,wood);blob(s*6.56,1.63,z+a,.08,.16,.09,leaf,6);}break;}
   case 'shop':{
    body(9.16,0,3.86,4.68,2.38,.19);Rf(9.16,0,3.97,4.81,2.59,.81);porch(7.27,2.27,0,4.91,1.20,wood);door(7.21,.28,-1.36,.91,1.66);B(6.80,.29,.63,.70,.70,2.37,wood);B(6.80,.99,.63,.85,.10,2.51,ochre);
    for(let i=0;i<5;i++){B(6.80,1.10,-.33+i*.47,.35,.15,.32,[paper,blue,ochre,jade,red][i]);}for(const a of [-1.81,1.97]){jar(6.37,.28,a,.24,ochre);B(7.12,.28,a,.46,.39,.46,wood);}banner(6.15,2.02,1.74,.70,ochre);break;}
   case 'tea':{
    body(9.77,0,2.95,4.67,2.75,.19);Rf(9.07,0,4.63,5.12,2.98,1.00);B(7.30,.20,0,2.10,.14,4.81,wood);for(const a of [-2.20,-.77,.77,2.20]){B(6.37,.32,a,.14,2.64,.14,jade);B(6.37,.32,a,.22,.16,.22,stone,6);}for(const a of [-1.49,1.49]){T([7.11,.34,a],[7.11,.87,a],.11,wood);T([7.11,.87,a],[7.11,.96,a],.37,wood,10);jar(7.11,.97,a,.09,jade);for(const j of [-.49,.49])B(7.15,.34,a+j,.30,.34,.28,wood);lantern(6.41,2.58,a,[.72,.43,.17]);}banner(6.20,2.79,0,1.05,blue);break;}
   case 'pawn':{
    gabled(9.13,0,4.16,4.78,3.68,.19,2,[.73,.72,.64]);door(7.03,.30,-1.39,.90,1.77,iron);B(6.99,.85,.67,.16,1.04,1.95,dark);B(6.89,1.06,.67,.075,.68,1.70,[.45,.31,.16],2);for(let i=0;i<10;i++)B(6.81,1.04,-.11+i*.173,.055,.73,.041,iron);B(6.77,1.03,.67,.32,.10,2.02,wood);for(const a of [-1.25,1.25])W(7.03,2.62,a,.54,.67,false);banner(6.58,2.68,1.91,1.14,dark);break;}
   case 'board':{
    body(9.61,0,3.24,4.72,2.68,.19);Rf(9.61,0,3.56,5.0,2.88,.96);porch(8.01,2.68,0,4.87,1.61,red);door(7.96,.31,0,1.54,1.98,red);for(const a of [-1.61,1.61]){banner(6.58,2.36,a,1.10,red);B(7.32,.30,a,.54,.48,.62,wood);B(7.32,.62,a,.55,.055,.63,iron);}break;}
   case 'temple':{
    B(8.18,.19,0,3.67,.31,4.18,stone,6);body(8.94,0,2.15,2.77,1.77,.49,[.67,.55,.42]);Rf(8.21,0,3.43,3.51,2.31,.76);for(const a of [-1.38,1.38])B(6.82,.49,a,.17,1.79,.17,red);B(7.82,.52,0,.11,1.40,1.42,dark);B(7.73,.60,0,.13,.59,.56,ochre);jar(7.12,.50,0,.23,iron);for(const a of [-.09,0,.09])T([7.12,.82,a],[7.12,1.16,a],.013,red,5);lantern(6.91,1.89,-1.07);break;}
   case 'home':case 'farm1':case 'farm2':case 'farm3':{
    const k={home:0,farm1:1,farm2:2,farm3:3}[id],h=[2.42,1.96,2.83,2.17][k],d=[4.12,3.74,4.24,3.94][k];gabled(9.54,0,3.86,d,h,.19,k%3);door(7.59,.31,-.62,.92,1.62);W(7.56,.80,1.0,.83,.76,k!==1);if(k===2)W(7.56,2.10,0,1.24,.55,false);
    if(k===0){for(const a of [-2.35,2.35]){B(7.37,.19,a,2.42,.78,.16,white,5);B(7.37,.97,a,2.48,.10,.26,tile,4);}porch(7.58,2.17,0,3.79,.78);for(let i=0;i<6;i++)T([7.01,.36+i*.13,1.67],[7.45,.36+i*.13,1.67],.069,wood);jar(6.57,.26,-1.67,.28,iron);}
    if(k===1){for(const a of [-1.2,0,1.2]){B(6.87,.20,a,.91,.10,.72,[.39,.29,.18]);for(let j=0;j<4;j++)blob(s*(6.61+j%2*.34),.35,z+a+(j<2?-.18:.18),.13,.15,.13,leaf,6);}}
    if(k===2){T([6.83,.28,-1.8],[6.83,1.98,-1.8],.044,wood);T([6.83,.28,1.81],[6.83,1.98,1.81],.044,wood);T([6.83,1.94,-1.8],[6.83,1.94,1.81],.022,wood);for(const a of [-1.25,-.25,.72])B(6.83,1.17,a,.046,.73,.65,a===-.25?blue:paper);}
    if(k===3){B(7.10,.23,1.49,1.00,.67,1.09,wood);for(let i=0;i<7;i++)B(6.58,.26,1.04+i*.15,.055,.59,.051,ochre);Rf(7.10,1.49,1.04,1.14,.92,.35);jar(6.58,.28,-1.48,.28,iron);}break;}
   case 'gate':{
    for(const a of [-1.39,1.39]){B(6.35+a,.20,0,.56,.47,.56,stone,6);B(6.35+a,.66,0,.29,2.58,.31,red);}
    B(6.35,2.56,0,3.45,.18,.43,red);B(6.35,2.81,0,3.38,.20,.40,wood);Rf(6.35,0,3.62,1.37,3.08,.67);Rf(6.35,0,1.70,.96,3.58,.44);B(6.35,2.60,-.27,1.55,.40,.12,dark);break;}
   case 'ferry':{
    B(3.43,.10,0,1.80,.18,4.64,wood);for(let i=0;i<15;i++)B(3.43,.28,-2.16+i*.31,1.81,.06,.28,K(wood,.82+i%3*.10));
    for(const a of [-1.74,1.74]){B(2.77,-.08,a,.14,2.18,.15,wood);B(4.11,.15,a,.14,1.96,.15,wood);T([2.77,1.96,a],[4.11,1.96,a],.06,wood);}Rf(3.43,0,1.56,3.74,2.08,.53);lantern(3.89,1.84,1.58);jar(4.60,.28,-1.70,.22,wood);break;}
   }
   if(['hall','inn','tea','clinic'].includes(id))waterLamps.push([s,z,.94]);
  }

  function structure(o){const {id,s,z}=o,x=s*6.35;
   if(id==='hall'){
    box(s*8.6,.18,z,5.25,.78,5.8,stone,6);for(let i=0;i<5;i++)box(s*(5.48+i*.22),.19,z,.25,.13+i*.15,2.4,stone,3);
    for(const a of [-1,1]){box(s*6.55,.93,z+a*1.25,.23,2.25,.23,[.47,.15,.09]);box(s*6.47,.94,z+a*1.78,.53,.42,.49,stone,6);}
    leanTo(s*6.95,3.54,z,5.0,-s,1.05);box(s*6.43,2.79,z,.17,.42,1.9,[.24,.13,.07]);
   }
   if(id==='dojo'){
    for(const a of [-1,1]){let zz=z+a*2.08;box(x,.2,zz,.78,.12,.76,stone,3);rod([x,.32,zz],[x,1.64,zz],.14,.12,wood,9);for(const j of [.84,1.13,1.37])rod([x,j,zz],[x-s*.36,j+.07,zz+.19],.06,.04,wood);}
    for(const a of [-1,1])box(s*7.12,.20,z+a*.78,.16,1.27,.14,wood);box(s*7.12,.75,z,.13,.12,1.75,wood);
   }
   if(id==='home'||id.startsWith('farm')){
    const zz=z+2.35;box(s*7.15,.18,zz,1.75,.10,1.23,[.37,.27,.15]);
    for(let i=0;i<8;i++){const a=s*(6.65+i%4*.32),b=zz+Math.floor(i/4)*.38-.2;blob(a,.37,b,.13,.15,.13,leaf,5);}
    rod([s*6.45,.21,z-2.24],[s*6.45,.70,z-2.24],.28,.34,[.37,.33,.27],10);rod([s*6.45,.69,z-2.24],[s*6.45,.73,z-2.24],.32,.32,[.18,.27,.26],10);
   }
   if(id==='board'){for(const j of [-1,1])box(x,.21,z+j*.54,.13,1.75,.12,wood);box(x,1.02,z,.14,.67,1.18,wood);for(const j of [-1,0,1])box(x-s*.082,1.12,z+j*.33,.028,.42,.22,[.88,.75,.49]);leanTo(x+s*.18,1.91,z,1.51,-s,.52);}
   if(id==='smith'){box(x,.25,z+1.62,.68,.44,.53,stone,6);box(x,.69,z+1.62,.36,.19,.52,[.23,.25,.25]);box(x,.84,z+1.62,.52,.08,.32,[.30,.32,.32]);box(x,.25,z-1.6,.55,.42,.57,[.37,.25,.17]);box(x,.66,z-1.6,.32,.045,.36,[.98,.32,.07],2);}
   if(['tea','inn','shop','clinic','pawn'].includes(id)){const a=id==='shop'?1.5:1.9;box(x,.28,z+a,.53,.52,.72,wood);box(x,.78,z+a,.64,.07,.83,wood);for(let i=0;i<3;i++)rod([x,.84,z+a-.24+i*.23],[x,.98,z+a-.24+i*.23],.078,.063,id==='clinic'?[.38,.50,.31]:[.57,.36,.21],7);}
   if(id==='temple'){box(x,.18,z+2.2,1.07,.20,1.19,stone,6);box(x,.38,z+2.2,.78,.64,.84,[.47,.28,.19]);roof(x,z+2.2,.95,.94,1.02,.37);rod([x-s*.48,.30,z+2.2],[x-s*.48,.49,z+2.2],.14,.20,stone,8);for(let i=-1;i<=1;i++)rod([x-s*.48,.48,z+2.2+i*.065],[x-s*.48,.68,z+2.2+i*.065],.013,.01,gold,5);}
   if(id==='gate'){
    const tx=-8.55,tz=z+.8;rod([tx,.18,tz],[tx+.35,3.15,tz],.47,.27,wood,9);for(let i=0;i<8;i++){let a=i*Math.PI/4,b=tx+2*Math.cos(a),d=tz+1.7*Math.sin(a);rod([tx+.22,2.05,tz],[b,3.62,d],.17,.06,wood);blob(b,3.95,d,1.5,.87,1.31,leaf,8);rod([b,3.62,d],[b+.13,1.75,d],.028,.012,wood,5);}
   }
   if(id==='ferry'){box(3.55,.13,z,1.5,.16,3.7,wood);for(let i=0;i<11;i++)box(3.55,.28,z-1.62+i*.32,1.5,.055,.29,K(wood,.88+(i%3)*.10));for(const j of [-1,1])rod([2.94,-.1,z+j*1.58],[2.94,.76,z+j*1.58],.065,.065,wood);}
  }
  for(const o of sites){feature(o);if(o.id==='gate'||o.id==='board')structure(o);E.mute=true;const x=o.s*6.05,z=o.z+.75,pal=[[.27,.38,.40],[.43,.27,.21],[.35,.41,.26],[.32,.27,.43]],cloth=pal[sites.indexOf(o)%4];rod([x,.34,z],[x,1.31,z],.24,.15,cloth,8);for(const j of [-1,1]){rod([x,1.19,z+j*.13],[x-o.s*.12,.91,z+j*.23],.078,.055,cloth,6);box(x-o.s*.04,.32,z+j*.10,.21,.08,.12,wood);}blob(x,1.46,z,.115,.145,.116,[.72,.52,.36],8);blob(x,1.56,z,.119,.071,.122,[.19,.17,.14],8);}
  E.mute=false;
  function boatGen(){const hull=[[-.05,-1.75],[-.50,-.88],[-.54,.80],[-.08,1.72],[.08,1.72],[.54,.80],[.50,-.88],[.05,-1.75]];for(let i=0;i<hull.length;i++){let [x,z]=hull[i],[b,d]=hull[(i+1)%hull.length];q([x*.78,-.13,z*.9],[b*.78,-.13,d*.9],[b,.22,d],[x,.22,z],wood);tri([0,.17,0],[b,.17,d],[x,.17,z],K(wood,1.35));rod([x,.23,z],[b,.23,d],.034,.034,K(wood,1.3))}for(let i=0;i<10;i++){let a=i*Math.PI/10,b=(i+1)*Math.PI/10,x=.47*Math.cos(a),d=.47*Math.cos(b),y=.26+.55*Math.sin(a),h=.26+.55*Math.sin(b);q([x,y,-.65],[x,y,.69],[d,h,.69],[d,h,-.65],K([.29,.24,.16],i%2?.91:1.04))}rod([.38,.26,.88],[1.04,-.03,1.47],.025,.018,wood);}
  E.off=[.6,0,-6];boatGen();E.off=[-1.85,0,15.2];boatGen();E.off=null;
  return {walls,sites,deck,under};
  }

  // ---- placement ------------------------------------------------------------------------------------------
  const SP = QZ.spec.qz_market, SC = 1.1, MX = SP.x, MZ = SP.z, MY = SP.y, HX = 22, HZ = 46;
  const deckL = x => .33 + 2 * Math.max(0, 1 - (x / 6.2) ** 2) ** 1.3;
  function hl(lx, lz) {
    if (Math.abs(lx) > HX || Math.abs(lz) > HZ) return null;
    if (Math.abs(lx) < 6.2 && Math.abs(lz) < 1.35) return deckL(lx);
    if (Math.abs(lx) < 4.03) return -.16;
    return .26;
  }
  const W = (lx, lz) => ({ x: MX + lx * SC, z: MZ + lz * SC });
  const ARR = { lx: 11, lz: 40 };
  const arrive = W(ARR.lx, ARR.lz - 3), gate = W(ARR.lx, ARR.lz);
  QZ.addRegion({ id: 'qz_market', x: MX, z: MZ, y: MY, rb: hyp(HX, HZ) * SC + 1,
    h: (x, z) => { const v = hl((x - MX) / SC, (z - MZ) / SC); return v == null ? null : MY + v * SC; },
    arrive: { x: arrive.x, z: arrive.z, yaw: Math.PI }, gate: { x: gate.x, z: gate.z } });

  // ---- geometry -------------------------------------------------------------------------------------------
  let GEN = null;
  XX.arch && XX.arch.addBuilder && XX.arch.addBuilder('qzMarket', function qzMarketBuild(K) {
    const M = K.M, MAT = [M.PLAIN, M.PLAIN, M.GLOW, M.STONE, M.TILE, M.PLASTER, M.STONE];
    const br = c => [Math.min(1, c[0] * 1.08), Math.min(1, c[1] * 1.08), Math.min(1, c[2] * 1.08)];
    const setM = (k, m) => { K.col(br(k)); K.mat(MAT[m] || M.PLAIN, m === 3 || m === 6 ? 3 : 0); K.emis(m === 2 ? 1 : m === 1 ? .1 : 0); };
    const uv = (p, ny) => Math.abs(ny) > .5 ? [p[0], p[2]] : [p[0] + p[2], p[1]];
    const E = { mute: false, off: null,
      tri(a, b, c, k, m) {
        const o = E.off; if (o) { a = [a[0] + o[0], a[1] + o[1], a[2] + o[2]]; b = [b[0] + o[0], b[1] + o[1], b[2] + o[2]]; c = [c[0] + o[0], c[1] + o[1], c[2] + o[2]]; }
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        setM(k, m); const i = [a, b, c].map(p => { const t = uv(p, ny); return K.V(p[0], p[1], p[2], nx, ny, nz, t[0], t[1]); }); K.TRI(i[0], i[1], i[2]);
      },
      q(a, b, c, d, k, m) {
        const o = E.off; if (o) { a = [a[0] + o[0], a[1] + o[1], a[2] + o[2]]; b = [b[0] + o[0], b[1] + o[1], b[2] + o[2]]; c = [c[0] + o[0], c[1] + o[1], c[2] + o[2]]; d = [d[0] + o[0], d[1] + o[1], d[2] + o[2]]; }
        let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = hyp(nx, ny, nz);
        if (l < 1e-9) { vx = d[0] - a[0]; vy = d[1] - a[1]; vz = d[2] - a[2]; ux = c[0] - a[0]; uy = c[1] - a[1]; uz = c[2] - a[2]; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; l = hyp(nx, ny, nz); }
        l = l || 1; nx /= l; ny /= l; nz /= l;
        setM(k, m); const i = [a, b, c, d].map(p => { const t = uv(p, ny); return K.V(p[0], p[1], p[2], nx, ny, nz, t[0], t[1]); }); K.Q(i[0], i[1], i[2], i[3]);
      }
    };
    K.beginChunk('qz:market', { far: 560, farLow: 380 });
    K.sub(MX, MY, MZ, 0, () => {
      GEN = jnGen(E);
      // banks (grass), canal end walls, the garden wall round the island
      K.mat(M.PLAIN); K.emis(0);
      for (const s of [-1, 1]) for (let j = 0; j < 12; j++) {
        const z0 = -HZ + j * (2 * HZ / 12), z1 = z0 + 2 * HZ / 12, x0 = s * 4.03, x1 = s * HX;
        K.col([.40 + (j % 3) * .012, .48, .31], .04);
        const a = K.V(x0, .18, z0, 0, 1, 0, x0, z0), b = K.V(x1, .18, z0, 0, 1, 0, x1, z0), c = K.V(x1, .18, z1, 0, 1, 0, x1, z1), d = K.V(x0, .18, z1, 0, 1, 0, x0, z1);
        K.Q(a, b, c, d);
      }
      for (const s of [-1, 1]) { K.style(K.C.stone, M.STONE, .04, 3); K.box(0, -.4, s * 44.4, 8.4, .78, 1.2); }
      const wallSeg = (x0, z0, x1, z1) => {
        const L = hyp(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0);
        K.sub((x0 + x1) / 2, 0, (z0 + z1) / 2, a, () => {
          K.style([.86, .84, .76], M.PLASTER, .02); K.box(0, .1, 0, .32, 1.25, L);
          K.style([.18, .23, .24], M.TILE, .03); K.box(0, 1.35, 0, .62, .16, L + .2, { bot: 1 });
          K.style([.5, .5, .45], M.STONE, .03); K.box(0, -.2, 0, .44, .34, L + .1);
        });
        K.colBox((x0 + x1) / 2, (z0 + z1) / 2, .25, L / 2, a, -1, 2.4);
      };
      wallSeg(-HX, -HZ, -HX, HZ); wallSeg(HX, -HZ, HX, HZ); wallSeg(-HX, HZ, HX, HZ); wallSeg(-HX, -HZ, HX, -HZ);
      // rock base of the island (rounded rectangle, tapering to a tip)
      const ring = []; const RC = 5, NPT = 6;
      const corners = [[HX - RC, HZ - RC, 0], [HX - RC, -HZ + RC, -Math.PI / 2], [-HX + RC, -HZ + RC, Math.PI], [-HX + RC, HZ - RC, Math.PI / 2]];
      for (const [cx, cz, a0] of corners) for (let i = 0; i <= NPT; i++) { const a = a0 - i / NPT * Math.PI / 2; ring.push([cx + Math.sin(a + Math.PI / 2) * RC, cz + Math.cos(a + Math.PI / 2) * RC]); }
      const DEP = [.18, -.6, -4, -10, -18, -28, -38], SCL = [1.02, 1.03, .95, .82, .62, .36, .08];
      let prev = null; const n = ring.length;
      for (let i = 0; i < DEP.length; i++) {
        const row = [];
        for (let k = 0; k < n; k++) {
          const p = ring[k], j = i > 1 ? 1 + .07 * Math.sin(k * 1.9 + i * 2.3) : 1, x = p[0] * SCL[i] * j, z = p[1] * SCL[i] * j, l = hyp(p[0], p[1]) || 1;
          K.col(i < 2 ? [.47, .47, .42] : [.36 - i * .02, .35 - i * .02, .33 - i * .02], .06); K.mat(M.STONE, 0);
          row.push(K.V(x, DEP[i] - (i > 1 ? (Math.sin(k * 2.7 + i) + 1) : 0), z, p[0] / l, i < 2 ? 0 : -.5, p[1] / l, k * 2, DEP[i]));
        }
        if (prev) for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; K.Q(prev[k], prev[k1], row[k1], row[k]); }
        prev = row;
      }
      K.col([.2, .2, .21]); const tip = K.V(0, -46, 0, 0, -1, 0, 0, 0); for (let k = 0; k < n; k++) K.TRI(prev[k], tip, prev[(k + 1) % n]);
      // colliders: houses, canal banks, bridge rails
      for (const w of GEN.walls) K.colBox((w[0] + w[1]) / 2, (w[2] + w[3]) / 2, (w[1] - w[0]) / 2, (w[3] - w[2]) / 2, 0, -1, 5);
      for (const s of [-1, 1]) for (const zs of [-1, 1]) K.colBox(s * 4.22, zs * (1.4 + (HZ - 1.4) / 2), .12, (HZ - 1.4) / 2, 0, -1, 2.2);
      for (const zs of [-1, 1]) K.colBox(0, zs * 1.42, 6.2, .07, 0, -1, 3);
      // 傳送陣 at the north end (east bank) + gate plaque
      K.style(K.C.step, M.STONE, .02, 3); K.polyTop(K.ngon(20, 3.6, ARR.lx, ARR.lz), .3);
      K.style(K.C.rune, M.GLOW); K.emis(.75);
      for (let k = 0; k < 32; k++) { const a0 = k / 32 * 6.2832, a1 = (k + 1) / 32 * 6.2832; for (const [r0, r1] of [[2.6, 2.9], [.9, 1.05]]) K.face([ARR.lx + Math.sin(a0) * r1, .33, ARR.lz + Math.cos(a0) * r1], [ARR.lx + Math.sin(a1) * r1, .33, ARR.lz + Math.cos(a1) * r1], [ARR.lx + Math.sin(a1) * r0, .33, ARR.lz + Math.cos(a1) * r0], [ARR.lx + Math.sin(a0) * r0, .33, ARR.lz + Math.cos(a0) * r0], 0, 0, 1, 1); }
      K.emis(0);
      K.light(ARR.lx, 2.2, ARR.lz, 10, [.72, .62, 1], .8, 'lantern', true);
      if (K.plaqueTry('青溪坊市') >= 0) { K.plaque(-6.35, 2.8, 35.62, 1.4, .36, '青溪坊市', Math.PI, 0); K.plaque(-6.35, 2.8, 36.3, 1.4, .36, '青溪坊市', 0, 0); }
      for (const [s, z] of [[-1, -29], [1, 7], [1, -15], [1, -8], [-1, -15], [1, 21]]) K.light(s * 6.4, 2.2, z, 7, K.C.lanternGlow, .9, 'lantern');
    }, { scale: SC });
    K.endChunk();
  });

  // ---- 坊市店家 -------------------------------------------------------------------------------------------
  function pay(n) { if (stones() < n) { toast('靈石不足（需 ' + n + '）。'); return false; } try { C.addStones(-n); } catch (e) { return false; } return true; }
  function shopDlg(id, seal, name, title, text, wares) {
    const items = wares.filter(w => TL && TL.items && TL.items[w[0]]).map(([it, price, n]) => ({ label: iname(it) + (n > 1 ? ' ×' + n : ''), note: price + ' 靈石', act: () => { if (pay(price)) { give(it, n || 1); toast('購得 ' + iname(it) + (n > 1 ? ' ×' + n : '')); } return shopDlg(id, seal, name, title, text, wares); } }));
    return { id, seal, name, title, text: text + '\n\n（持有靈石：' + stones() + '）', cols: [{ head: '貨品', items, none: '今日無貨' }], choices: [{ label: '離開', leave: true, act: () => null }] };
  }
  const RUMOR = ['聽說黑風礦洞的黑煞門在挖一條往地底的靈脈，夜裡礦口會冒紫光。', '鏡月靈湖的玄水宗聖女，三年沒下過湖心亭了。', '丹霞赤焰山的地火，比去年旺了兩成——怕是要出一爐好丹。',
    '東海蓬萊礁的海寇，背後有陰煞谷的人撐腰。', '紫雲主脈仙山的青雲御劍宗，最近在四處招攬能打的散修。', '演武島每三年論劍一次，魁首能直入一等大宗。', '碧霞散人遺府的玉鑰，聽說落在赤砂幫手裡。'];
  const FOLK = {
    mk_inn:    { lx: 5.6,  lz: 7,   yaw: -Math.PI / 2, name: '柳三娘', title: '臨水客棧・掌櫃', look: 'woman,young,teal,topknot,sword',
      dlg: () => ({ id: 'mk_inn', seal: '棧', name: '柳三娘', title: '臨水客棧・掌櫃', text: '柳三娘：「客官歇腳？上房一間二十靈石，熱水熱飯，睡一覺氣血內力都回滿。」',
        choices: [{ label: '歇息一晚（20 靈石）', pri: true, act: () => { if (pay(20)) { PL.hp = PL.hpMax; PL.mp = PL.mpMax; toast('一夜好眠，氣血內力回滿。'); } return null; } }, { label: '離開', leave: true, act: () => null }] }) },
    mk_clinic: { lx: 5.6,  lz: -8,  yaw: -Math.PI / 2, name: '葉知秋', title: '回春丹坊・坐堂', look: 'man,grey,topknot,sword',
      dlg: () => shopDlg('mk_clinic', '丹', '葉知秋', '回春丹坊・坐堂', '葉知秋：「丹坊的藥，童叟無欺。」', [['pill_11', 30], ['pill_12', 70], ['pill_13', 70], ['pill_41', 90], ['pill_14', 260]]) },
    mk_shop:   { lx: 5.6,  lz: 21,  yaw: -Math.PI / 2, name: '錢多多', title: '萬用雜貨・掌櫃', look: 'man,stocky,blue,headband,spear',
      dlg: () => shopDlg('mk_shop', '貨', '錢多多', '萬用雜貨・掌櫃', '錢多多：「陣眼靈石、御獸靈符、開孔的鑽子——青州跑江湖要的，這裡都有。」', [['q2_array_stone', 90], ['q2_beast_talisman', 80], ['yh_drill', 260], ['mt_spirit', 60]]) },
    mk_smith:  { lx: 5.6,  lz: 14,  yaw: -Math.PI / 2, name: '歐冶平', title: '千錘煉器鋪', look: 'man,big,monkCap,staff',
      dlg: () => ({ id: 'mk_smith', seal: '錘', name: '歐冶平', title: '千錘煉器鋪', text: '歐冶平：「爐火正旺。要煉器、強化、精煉，自己動手。」',
        choices: [{ label: '開爐煉器', pri: true, act: () => { try { XX.craft && XX.craft.open && XX.craft.open('forging'); } catch (e) { /* */ } return null; } }, { label: '離開', leave: true, act: () => null }] }) },
    mk_tea:    { lx: 5.6,  lz: -15, yaw: -Math.PI / 2, name: '阿蓮', title: '聽雨茶樓・茶博士', look: 'woman,young,lilac,topknot,sword',
      dlg: () => ({ id: 'mk_tea', seal: '茶', name: '阿蓮', title: '聽雨茶樓・茶博士', text: '阿蓮：「' + RUMOR[(Math.random() * RUMOR.length) | 0] + '」', choices: [{ label: '再聽一則', act: () => FOLK.mk_tea.dlg() }, { label: '離開', leave: true, act: () => null }] }) },
    mk_pawn:   { lx: 5.6,  lz: 28,  yaw: -Math.PI / 2, name: '永和朝奉', title: '永和當鋪', look: 'man,black,mask,daggers2',
      dlg: () => ({ id: 'mk_pawn', seal: '當', name: '永和朝奉', title: '永和當鋪', text: '朝奉：「寄賣收貨，開行囊來看。」', choices: [{ label: '打開行囊', pri: true, act: () => { try { TL.openBag && TL.openBag(); } catch (e) { /* */ } return null; } }, { label: '離開', leave: true, act: () => null }] }) },
    mk_board:  { lx: 5.9,  lz: -22, yaw: -Math.PI / 2, name: '坊市懸賞榜', title: '赤砂幫張貼',
      dlg: () => { const s = W2.state, list = Object.keys(W2.NODES).filter(k => k !== 'qz_yunmeng').map(k => { const n = W2.NODES[k], o = n.owner && W2.SECTS[n.owner]; return n.name + '　' + (o ? o.name : '無主') + (s.discovered.indexOf(k) >= 0 ? '' : '　（未至）'); });
        return { id: 'mk_board', seal: '榜', name: '坊市懸賞榜', title: '青州據點', text: list.slice(0, 8).join('\n'), why: '反撲值 ' + s.threat + '/100　已吞併 ' + s.annexed.length + ' 處', choices: [{ label: '離開', leave: true, act: () => null }] }; } },
    mk_temple: { lx: -5.9, lz: 21,  yaw: Math.PI / 2, name: '土地廟', title: '香火',
      dlg: () => ({ id: 'mk_temple', seal: '香', name: '土地廟', title: '香火', text: '一爐清香，裊裊上升。', choices: [{ label: '上香（回復三成氣血）', pri: true, act: () => { PL.hp = Math.min(PL.hpMax, PL.hp + PL.hpMax * .3); toast('心神一定。'); return null; } }, { label: '離開', leave: true, act: () => null }] }) },
    mk_ferry:  { lx: 5.9,  lz: -36, yaw: -Math.PI / 2, name: '北渡口', title: '飛舟渡口',
      dlg: () => ({ id: 'mk_ferry', seal: '渡', name: '北渡口', title: '飛舟渡口', text: '渡口泊著幾艘雲海飛舟，船夫在等客。', choices: [{ label: '開啟青州大地圖', pri: true, act: () => { W2.openMap('qz_market'); return null; } }, { label: '離開', leave: true, act: () => null }] }) }
  };
  const mkY = (lx, lz) => { const v = hl(lx, lz); return MY + (v == null ? .26 : v) * SC; };
  for (const id in FOLK) {
    const f = FOLK[id], w = W(f.lx, f.lz);
    QZ.people[id] = { node: 'qz_market', name: f.name, title: f.title, look: f.look, spot: { x: w.x, z: w.z, y: mkY(f.lx, f.lz), yaw: f.yaw }, dlg: f.dlg };
  }
  { const w = W(-5.4, -29); QZ.people.bai.spot = { x: w.x, z: w.z, y: mkY(-5.4, -29), yaw: Math.PI / 2 }; }
  XX.qzMarket = { scale: SC, origin: { x: MX, y: MY, z: MZ }, toWorld: W, local: (x, z) => ({ lx: (x - MX) / SC, lz: (z - MZ) / SC }), folk: FOLK, gen: () => GEN };
})();
