// 99-qz-bpave.js — 石作地坪：環砌石板、起線、捲雲帶、蓮瓣、八卦、太極（修練塔擂台與四處秘境的中央石坪），以及修練塔外的遠山浮島。
//   全是淺浮雕（高 ≤ 4 公分），行走高度不變。API: XX.qzKit.parts.floor = { ring, bead, line, arena, realm, isles }（由 99-qz-bsites.js 呼叫）
(()=>{
'use strict';
const XX=window.XX,KT=XX&&XX.qzKit,P=KT&&KT.parts;if(!P)return;const M=KT.M,PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos,hyp=Math.hypot,lerp=(a,b,t)=>a+(b-a)*t;
// 環：uv 沿圓周與半徑，石板順著圈砌
// ring 的圖座標從中間往兩邊量：頂點只存得下 ±64 公尺
const ring=(b,r0,r1,y,n,a0,a1)=>{a0=a0||0;a1=a1===undefined?TAU:a1;const i=b.nv,rm=(r0+r1)/ 2,am=(a0+a1)/ 2;for(let j=0;j<=n;j++){const a=lerp(a0,a1,j/ n),s=sin(a),c=cos(a),u=(a-am)*rm;b.V(s*r0,y,c*r0,0,1,0,c,0,-s,u,r0);b.V(s*r1,y,c*r1,0,1,0,c,0,-s,u,r1);}for(let j=0;j<n;j++){const a=i+j*2;b.Q(a,a+1,a+3,a+2);}};
// 起線：沿折線 pts=[[x,z]…] 凸起的圓稜，寬 w、高 h
const line=(b,pts,y,w,h,closed)=>{const n=pts.length,i0=b.nv,m=closed?n:n-1;let u=0;for(let k=0;k<=m;k++){const p=pts[k%n],q=closed||k<n-1?pts[(k+1)%n]:p,o=closed||k?pts[(k-1+n)%n]:p;let dx=q[0]-o[0],dz=q[1]-o[1];const l=hyp(dx,dz)||1;dx/=l;dz/=l;const sx=-dz,sz=dx,e=closed?1:Math.min(1,.35+Math.min(k,m-k)*.5);if(k)u+=hyp(p[0]-o[0],p[1]-o[1])*(closed||k<n-1?.5:1);
    b.V(p[0]-sx*w*e/ 2,y,p[1]-sz*w*e/ 2,-sx*.72,.70,-sz*.72,dx,0,dz,u,0,.62);b.V(p[0],y+h*e,p[1],0,1,0,dx,0,dz,u,w*.5);b.V(p[0]+sx*w*e/ 2,y,p[1]+sz*w*e/ 2,sx*.72,.70,sz*.72,dx,0,dz,u,w,.62);}
  for(let k=0;k<m;k++){const a=i0+k*3;b.Q(a,a+1,a+4,a+3);b.Q(a+1,a+2,a+5,a+4);}};
const bead=(b,r,y,w,h,n)=>{const p=[];for(let i=0;i<n;i++){const a=i/ n*TAU;p.push([sin(a)*r,cos(a)*r]);}line(b,p,y,w,h,true);};
// 纏枝：n 個波的蔓，波谷裡各捲一莖，沿半徑 r 的圓帶
const scroll=(b,r,y,n,s,w,h,sg)=>{const L=TAU*r/ n/ 2,p=[],m=n*(sg>8?8:4),at=(x,z)=>{const a=x/ r;return[sin(a)*(r+z),cos(a)*(r+z)];};for(let i=0;i<m;i++){const t=i/ m*TAU*n;p.push(at(i/ m*TAU*r,sin(t)*s));}line(b,p,y,w,h,true);
  for(let k=0;k<n*2;k++){const f=k&1?-1:1,x0=(k+.5)*L,q=[];for(let i=0;i<=sg;i++){const t=i/ sg,g=t*TAU*1.2,d=s*(1.02-t*.72);q.push(at(x0-L*.30*(1-t)*(1-t)+cos(g+PI)*d*1.15,-f*s*.30+f*sin(g)*d*.86));}line(b,q,y,w*.86,h);}};
const petals=(b,r0,r1,y,n,w,h,sg)=>{const D=r1-r0;for(let k=0;k<n;k++)for(const q of[1,.52]){const a=k/ n*TAU,hw=PI*(r0+D*.45)/ n*.92*q,p=[];for(let i=0;i<=sg;i++){const t=i/ sg*2-1,u=Math.abs(t),x=Math.sign(t)*hw*Math.pow(Math.sin(Math.min(u*1.18,1)*PI/ 2),.8)*(u>.85?lerp(1,.82,(u-.85)/ .15):1),z=lerp(r0+D*.06,r1-D*(.06+(1-q)*.5),1-Math.pow(u,1.7));p.push([sin(a)*z+cos(a)*x,cos(a)*z-sin(a)*x]);}line(b,p,y,w*(.6+.4*q),h);}};
// 太極：兩儀各半，S 線即 r = R·cosθ
const taiji=(b,R,y,A,B,f)=>{const nr=f?10:5,na=f?14:7;b.mat(M.STONE);for(const s of[0,1]){b.mat(M.STONE,s?A:B);const i0=b.nv;for(let j=0;j<=nr;j++){const r=R*sin(j/ nr*PI/ 2),th=Math.acos(Math.min(1,r/ R))+s*PI;for(let i=0;i<=na;i++){const a=th+i/ na*PI,x=cos(a)*r,z=sin(a)*r;b.V(x,y,z,0,1,0,1,0,0,x,z);}}for(let j=0;j<nr;j++)for(let i=0;i<na;i++){const a=i0+j*(na+1)+i;b.Q(a,a+na+1,a+na+2,a+1);}}
  for(const s of[-1,1]){b.mat(M.STONE,s>0?A:B);const i=b.nv,n=f?14:8;b.V(s*R/ 2,y+.006,0,0,1,0,1,0,0,0,0);for(let j=0;j<=n;j++){const a=j/ n*TAU;b.V(s*R/ 2+cos(a)*R*.15,y+.006,sin(a)*R*.15,0,1,0,1,0,0,cos(a)*R*.15,sin(a)*R*.15);}for(let j=0;j<n;j++)b.T(i,i+1+j,i+2+j);}};
const TG=[7,3,5,1,6,2,4,0];          // 先天八卦：三爻，1 為陽
const arena=(b,lod,ar)=>{
  const L=lod===0,f=lod<2,n=L?72:f?56:28,W=[1.06,1.05,1.01],K=[.58,.60,.64],y=.02,course=(r0,r1,m,c)=>{const q=(r1-r0)/ m;for(let k=0;k<m;k++){b.mat(M.FLAG,c.map(v=>v*(k&1?.97:1.03))).aux(0);b.seed(k*29+(r0*7|0));ring(b,r0+q*k,r0+q*(k+1),y,n);}},band=(r0,r1,c)=>{b.mat(M.STONE,c||K);ring(b,r0,r1,y+.004,n);};
  course(3.15,5.5,2,W);course(8.95,ar-.62,3,W);
  band(5.5,5.72);band(8.73,8.95);band(1.62,1.86);band(2.96,3.15);band(ar-.62,ar-.50);band(ar+.22,ar+.42);
  b.mat(M.STONE,[1.10,1.09,1.05]);ring(b,1.86,2.96,y,n);ring(b,5.72,8.73,y,n);b.mat(M.STONE,[1.02,1.01,.97]);ring(b,ar-.50,ar+.22,y,n);
  taiji(b,1.62,y+.004,[1.22,1.21,1.17],[.40,.42,.46],f);if(lod===3||!f)return;
  b.mat(M.STONE,[1.04,1.03,.99]);for(const r of[1.62,1.86,2.96,3.15,5.5,5.72,8.73,8.95,ar-.62,ar-.50,ar+.22,ar+.42])if(L||r>2)bead(b,r,y,.055,.022,n);
  b.mat(M.STONE,[1.14,1.13,1.08]);petals(b,1.90,2.93,y,14,.055,.024,L?12:6);scroll(b,ar-.14,y,42,.19,.052,.026,L?11:6);
  b.mat(M.BRONZE,[1.05,.98,.80]);ring(b,ar-.665,ar-.625,y+.006,n);
  for(let k=0;k<8;k++){const a=k/ 8*TAU,s=sin(a),c=cos(a),W2=(x,z)=>[s*z+c*x,c*z-s*x];b.push(0,0,0,a);b.mat(M.STONE,[.98,.98,.95]);b.face([-1.12,y+.004,8.42],[1.12,y+.004,8.42],[1.12,y+.004,6.02],[-1.12,y+.004,6.02]);b.mat(M.STONE,[.47,.49,.53]);
    for(let j=0;j<3;j++){const z=6.55+j*.67,g=(x0,x1)=>b.tbox((x0+x1)/ 2,y,z,x1-x0,.36,x1-x0-.05,.31,.034);if(TG[k]>>j&1)g(-.86,.86);else{g(-.86,-.13);g(.13,.86);}}b.pop();
    b.mat(M.STONE,[1.08,1.07,1.03]);line(b,[W2(-1.12,6.02),W2(1.12,6.02),W2(1.12,8.42),W2(-1.12,8.42)],y,.06,.026,true);
    const a2=a+PI/ 8,O=(x,z)=>[sin(a2)*(7.12+z*1.18)+cos(a2)*x*1.18,cos(a2)*(7.12+z*1.18)-sin(a2)*x*1.18],p=[],sg=L?16:9;for(let i=0;i<=sg;i++){const t=i/ sg,g=lerp(-1.75,.45,t)*PI,d=lerp(.07,.28,t);p.push([.40+cos(g)*d,-.12+sin(g)*d]);}for(let i=1;i<=(L?7:4);i++){const g=lerp(-.03,.5,i/ (L?7:4))*PI;p.push([cos(g)*.446,.20+sin(g)*.446]);}
    const o=p.map(q=>O(q[0],q[1]));for(let i=p.length-2;i>=0;i--)o.push(O(-p[i][0],p[i][1]));line(b,o,y,.08,.032);const c2=[];for(let i=0;i<10;i++){const g=i/ 10*TAU;c2.push(O(cos(g)*.13,.24+sin(g)*.13));}line(b,c2,y,.07,.03,true);for(const m of[-1,1])line(b,[0,1,2,3,4,5,6,7].map(i=>i/ 7).map(t=>O(m*(.05+.58*Math.pow(t,1.5)),-.14-.46*sin(t*PI*.62))),y,.07,.03);   // 卦間如意雲
  }
};
// 秘境中央石坪：環砌、起線與十二辰刻度；靈光只留在細槽裡
const realm=(b,lod,tn,G)=>{const f=lod<2,n=lod===0?56:28,y=.025,dk=tn.map(v=>v*.62),lt=tn.map(v=>v*1.22);for(let k=0;k<3;k++){b.mat(M.FLAG,tn.map(v=>v*(k&1?1.02:1.12))).aux(0);b.seed(k*41+7);ring(b,lerp(1.34,4.4,k/ 3),lerp(1.34,4.4,(k+1)/ 3),y,n);}
  b.mat(M.STONE,dk);ring(b,4.4,4.66,y,n);ring(b,1.16,1.34,y+.002,n);b.mat(M.STONE,lt);ring(b,3.20,3.42,y+.003,n);b.mat(M.STONE,tn);ring(b,.0,1.16,y,n);b.mat(M.GLOW,G,.55);ring(b,3.29,3.325,y+.008,n);ring(b,1.235,1.26,y+.008,n);if(!f)return;
  b.mat(M.STONE,lt);for(const r of[1.16,1.34,3.20,3.42,4.4,4.66])bead(b,r,y,.05,.024,n);petals(b,.30,1.12,y,8,.05,.024,lod?6:12);for(let k=0;k<12;k++){const a=k/ 12*TAU,L=k%3?.42:.85;b.push(sin(a)*(3.12-L/ 2),0,cos(a)*(3.12-L/ 2),a);b.mat(M.STONE,k%3?lt:dk);b.tbox(0,y,0,k%3?.10:.18,L,k%3?.06:.13,L-.05,.026);b.pop();}
};
// 塔外遠島：孤峰數座，峰頂松影，一座有亭；只在塔的一側（背向宗門）
const isles=(x,y,z)=>{for(const[dx,dy,dz,r,h,sd,pv]of[[62,-9,46,9,15,3,1],[34,-20,92,13,24,8,0],[96,-2,-8,8,19,5,0],[-22,-13,104,8,17,11,0],[70,-24,-66,12,22,14,0],[112,-16,66,15,30,17,0]])KT.add({x:x+dx,z:z+dz,k:'isle',solid:false,fn(b,lod){if(lod===3)return;b.push(x+dx,y+dy,z+dz,sd);const n=lod<2?30:18,m=lod<2?18:11,tint=[.90,.93,.92],N=(a,v)=>sin(a*3+sd)*.13+sin(a*5+v*2.1+sd*2)*.10+sin(a*9-v*4+sd*3)*.05;b.mat(M.ROCK,tint);
    P.surf(b,(s,t)=>{const a=s*TAU,lo=t<.45,u=lo?t/ .45:(t-.45)/ .55,rib=1+N(a,t*3)*.85+.12*Math.abs(sin(a*2.5+sd*1.7))*(lo?u*u:1-u)+(lo?.08*sin(a*7+sd)*u*(1-u)*4:0),q=lo?Math.pow(u,.62):pv?(u<.3?1-u*.35:Math.max(0,(1-u)/ .7)*.895):Math.sqrt(Math.max(0,1-Math.pow(u,1.25)))*(1-.30*sin(u*PI)),yy=lo?r*2.0*(u-1)*(1+.16*sin(a*3+sd)*(1-u)*u*3):pv?Math.min(1,u/ .3)*h*.32:h*(.55*u+.45*u*u)*(1+.42*sin(a*2+sd*2.3)*(1-u)*u*2.4),k=lo?0:u*u*r*.42,R=r*q*(t>.985?1:rib);return[cos(a)*R*1.22+k*sin(sd*2),yy,sin(a)*R*.95+k*cos(sd*2),a*r,(lo?u*2*r:2*r+u*h)];},n,m,true,(s,t)=>.55+.45*t);
    const rr=P.rng((sd*.137)%1);for(let i=0;i<(lod<2?34:16);i++){const a=rr()*TAU,u=pv?.3:.10+rr()*.85,R=pv?r*(.35+.50*rr()):r*Math.sqrt(1-Math.pow(u,1.25))*(1-.30*sin(u*PI))*(.95+.12*rr()),yy=pv?h*.32:h*(.55*u+.45*u*u),k=pv?0:u*u*r*.42,s=r*(.07+.08*rr());b.mat(M.LEAF,[.15+.05*rr(),.21+.06*rr(),.12]).aux(6);b.lump(cos(a)*R*1.2+k*sin(sd*2),yy+s*.4,sin(a)*R*.95+k*cos(sd*2),s*1.3,s*.75,s*1.1,7,4,.35,rr);}
    if(pv){b.push(0,h*.32,0);b.mat(M.STONE,[.9,.9,.88]);b.lathe(0,-.4,0,[[2.9,0],[2.9,.8],[0,.8]],8);b.mat(M.LACQ,[.70,.55,.50]);for(let i=0;i<6;i++){const a=i/ 6*TAU;b.pole([cos(a)*2,.4,sin(a)*2],[cos(a)*2,3.6,sin(a)*2],.15,.14,6,0);}b.mat(M.ROOF,[.72,.80,.80]);b.lathe(0,3.4,0,[[3.4,0],[2.2,.75],[1.1,1.7],[.35,2.7],[.2,3.1],[.32,3.4],[0,3.9]],6);b.pop();}
    b.pop();}});};
P.floor={ring,bead,line,scroll,petals,taiji,arena,realm,isles};
})();
