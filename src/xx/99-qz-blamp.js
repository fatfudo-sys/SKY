// 99-qz-blamp.js — 青州夜燈：燈籠、攤燈、橋燈、船燈、城上火盆的光暈與光池。
//   · 每盞燈登記一次：K.lamp({ x, y, z, R 光池半徑, k 強度, h 光暈半徑, c 色, ck 燈路 })；燈路的點燈、熄燈時辰在 99-qz-bkit.js 的 sched()。
//   · 每幀挑鏡頭附近看得見又亮著的燈，寫進一個實例緩衝：光暈一次繪製、光池一次繪製（中畫質以上）。白天、上界完全不畫。
//   · 光池是螢幕空間的點光（同 40-arch.js 的做法，另加受光面方向，屋頂不會被簷下的燈照亮），鋪面、牆、人物、草都吃得到。
(()=>{
'use strict';
const XX=window.XX,K=XX&&XX.qzKit;if(!K)return;const hyp=Math.hypot;
const L=K.lamps=[],MAX=360,HA=new Float32Array(MAX*8),PA=new Float32Array(MAX*8),FAR=420,PF=88;let pH=null,pP=null,vH=null,vP=null,bH=null,bP=null,nH=0,nP=0;const REL=new Float32Array(16),DB=new Int32Array(42);
K.lamp=o=>{o.c=o.c||[1,.60,.28];o.k=o.k===undefined?1:o.k;o.h=o.h===undefined?.2:o.h;o.ck|=0;if(CUR)o.grp=CUR;L.push(o);return o;};
// [modi] 一組燈：lampGroup(組名, fn) 裡登記的燈都算這一組；lampOn(組名, 開) 整組開關；dropLamps(組名) 整組拿掉。單盞 l.off = true 也可以關
let CUR=null;K.lampGroup=(g,fn)=>{const a=CUR;CUR=g;try{fn();}finally{CUR=a;}};K.lampOn=(g,on)=>{let n=0;for(const l of L)if(l.grp===g){l.off=!on;n++;}return n;};
K.dropLamps=g=>{let j=0;for(let i=0;i<L.length;i++)if(L[i].grp!==g)L[j++]=L[i];const n=L.length-j;L.length=j;return n;};
K.boatLamps=null;   // fn(emit) — 船燈隨船走
const NOISE='(.90+.10*sin(uTime*6.+aI.x*3.1+aI.z*1.7))';
const HV=`layout(location=0) in vec2 aQ;layout(location=1) in vec4 aI;layout(location=2) in vec4 aC;uniform vec4 xaH;out vec2 vQ;out vec3 vL;out float vD;
void main(){vec3 c=aI.xyz,t=uCam-c;float d=length(t);c+=t/d*min(.5,d*.4);vec4 p=uVP*vec4(c,1.);float s0=aI.w*5.5,s=max(s0,p.w*(aC.w>0.?.0085:.0036));p.xy+=aQ*s*vec2(xaH.y,1.)*1.804;vQ=aQ;vL=aC.rgb*${NOISE}*min(1.,s0/s*1.4+.2+aC.w)*xaH.x*(aC.w>0.?max(1.,.42*exp(min(p.w*uFogD*1.2,8.))):1.);vD=p.z/p.w*.5+.5;gl_Position=p.w>.1?p:vec4(2.,2.,2.,1.);}`;
const HF=`in vec2 vQ;in vec3 vL;in float vD;out vec4 o;uniform highp sampler2D uSceneD;
void main(){float d=length(vQ);if(d>1.)discard;float z=texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r,n=.08,f=5000.,a=2.*n*f/(f+n-(z*2.-1.)*(f-n)),b=2.*n*f/(f+n-(vD*2.-1.)*(f-n));
 float v=clamp((a-b)/.5+1.,0.,1.),g=pow(1.-d,2.6)*.26+pow(1.-d,8.)*.34;o=vec4(vL*g*v*exp(-b*uFogD*1.2),1.);}`;
const PV=`layout(location=0) in vec4 aV;layout(location=1) in vec4 aI;layout(location=2) in vec4 aC;uniform vec4 xaH;out vec3 vL;flat out vec4 vP;
void main(){vec3 c=aI.xyz;float R=aI.w,d=distance(uCam,c);vec4 p=uVP*vec4(c,1.),g;bool nr=d<R*1.6;
 if(aV.w<.5){g=p;g.xy+=aV.xy*R*1.4*vec2(xaH.y,1.)*1.804;g.z=0.;if(nr||p.w<.1)g=vec4(2.,2.,2.,1.);}else g=nr?uVP*vec4(c+aV.xyz*R,1.):vec4(2.,2.,2.,1.);
 vL=aC.rgb*${NOISE}*(1.-smoothstep(${PF}.*.7,${PF}.,d));vP=vec4(c,R);gl_Position=g;}`;
const PG=`in vec3 vL;flat in vec4 vP;out vec4 o;uniform highp sampler2D uSceneD;uniform highp sampler2D uSceneC;uniform mat4 xaI;uniform vec4 xaS;
void main(){ivec2 q=ivec2(gl_FragCoord.xy);float z=texelFetch(uSceneD,q,0).r;if(z>=1.)discard;vec4 w=xaI*vec4(gl_FragCoord.xy*xaS.xy*2.-1.,z*2.-1.,1.);vec3 p=w.xyz/w.w,l=vP.xyz-uCam-p;float r=length(l),d=r/vP.w;vec3 n=cross(dFdx(p),dFdy(p));float nl=length(n);if(d>=1.)discard;
 n=nl>1e-7?n/nl:vec3(0.,1.,0.);if(dot(n,p)>0.)n=-n;
 float a=1.-d*d;a=a*a/(1.+d*d*6.)*1.65*max(0.,mix(1.,.4+.6*dot(n,l)/max(r,.01),mix(1.,.45,smoothstep(3.,20.,length(p)))))*smoothstep(.12,.55,r);
 vec4 t=texelFetch(uSceneC,q,0);vec3 s=t.rgb,v=vL;float m=dot(s,vec3(.3333));s=mix(s,vec3(m),.5)*(.42/(m+.045));
 if(t.a>.955&&t.a<.9665){v=mix(v,vec3(dot(v,vec3(.3333))),.45)*.34*(1.-smoothstep(.45,.85,m));}   // the skin of townspeople (alpha .963, 19-npcface-2-core): their own light already holds the lamps; more of it bleached the face or turned half of it orange
 o=vec4(s*v*a,1.);}`;
function init(){
  pH=program(HV,HF,'qzHalo');pP=program(PV,PG,'qzPool');const mk=(v,n,ib)=>{const a=gl.createVertexArray();gl.bindVertexArray(a);attr(0,buf(new Float32Array(v)),n,n*4,0);attr(1,ib,4,32,0,1);attr(2,ib,4,32,16,1);gl.bindVertexArray(null);return a;};
  bH=buf(HA,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);bP=buf(PA,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);vH=mk([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1],2,bH);
  const v=[-1,-1,0,0,1,1,0,0,1,-1,0,0,-1,-1,0,0,-1,1,0,0,1,1,0,0];for(let x=0;x<3;x++)for(const g of[1,-1]){const n=[0,0,0],u=[0,0,0],w=[0,0,0];n[x]=g;u[(x+1)%3]=g;w[(x+2)%3]=1;const P=(a,b)=>[n[0]+a*u[0]+b*w[0],n[1]+a*u[1]+b*w[1],n[2]+a*u[2]+b*w[2],1];for(const q of[P(-1,-1),P(1,-1),P(1,1),P(-1,-1),P(1,1),P(-1,1)])v.push(...q);}vP=mk(v,4,bP);
}
function gather(){
  nH=nP=0;const C=K.sched(),e=S.cam.pos,la=Math.max(XX.atmo?XX.atmo.lamp:1,K.dark||0),dk=(.10+.90*la*la)*(K.poolK===undefined?1:K.poolK),med=K.tier()>0&&!(AQ.on&&AQ.lvl>=3);
  const put=(x,y,z,R,k,h,c,on,far)=>{const F=far||FAR;const dx=x-e[0],dy=y-e[1],dz=z-e[2],d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>F)return;const v=on*k;if(v<.02)return;
    if(h>0&&nH<MAX&&XX.sphereVisible(x,y,z,h*3)){const o=nH++*8,q=v*.62*(1-Math.max(0,d-F*.7)/ (F*.3))*(far?1+2.5*Math.min(1,Math.max(0,d-80)/ 180):1);HA[o]=x;HA[o+1]=y;HA[o+2]=z;HA[o+3]=h;HA[o+4]=c[0]*q;HA[o+5]=c[1]*q;HA[o+6]=c[2]*q;HA[o+7]=far?1:0;}
    if(med&&R>0&&d<PF+R*.5&&nP<MAX&&XX.sphereVisible(x,y,z,R*1.3)){const o=nP++*8;PA[o]=x;PA[o+1]=y;PA[o+2]=z;PA[o+3]=R*1.3;PA[o+4]=c[0]*v*dk;PA[o+5]=c[1]*v*dk;PA[o+6]=c[2]*v*dk;PA[o+7]=0;}};
  // [demon] more lamps in reach than the table holds: count them by distance first and keep the near ones (l.pri: a landmark counts as if it stood at 40 % of its distance).
  // Before, the table was filled in the order of building, and whatever was built last stayed dark.
  let cut=FAR;if(L.length>MAX){DB.fill(0);let n=0;for(let i=0;i<L.length;i++){const l=L[i];if(l.off||C[l.ck]<=.01||!(l.h>0))continue;const dx=l.x-e[0],dy=l.y-e[1],dz=l.z-e[2],d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>FAR||!XX.sphereVisible(l.x,l.y,l.z,l.h*3))continue;DB[Math.min(41,(l.pri?d*.4:d)/ 10|0)]++;n++;}
    if(n>MAX-20){let s=0,i=0;for(;i<42&&s+DB[i]<=MAX-20;i++)s+=DB[i];cut=i*10;}}
  K.lampCut=cut;
  for(let i=0;i<L.length;i++){const l=L[i],on=C[l.ck];if(l.off)continue;if(cut<FAR&&l.h>0){const d=hyp(l.x-e[0],l.y-e[1],l.z-e[2]);if((l.pri?d*.4:d)>=cut)continue;}if(on>.01&&(l.ck!==7||C[0]>.05))put(l.x,l.y,l.z,l.R,l.k,l.h,l.c,l.ck===7?C[0]:on,l.far);}
  if(K.boatLamps)K.boatLamps(put,C);
}
function pools(){
  if(!K.on||!WO.low&&!K.nearSpace(S.cam.pos)||!pP)return;const C=K.sched();let m=0;for(let i=0;i<7;i++)m=Math.max(m,C[i]);nH=nP=0;if(m<.01)return;gather();if(!nP)return;const w=rndW(),h=rndH();
  gl.bindBuffer(gl.ARRAY_BUFFER,bP);gl.bufferSubData(gl.ARRAY_BUFFER,0,PA,0,nP*8);gl.useProgram(pP);setCommon(pP);gl.uniform4f(pP.u('xaH'),1,h/ w,0,0);gl.uniform4f(pP.u('xaS'),1/ w,1/ h,0,0);REL.set(VP);REL[12]=REL[13]=REL[15]=0;REL[14]=-.160003;gl.uniformMatrix4fv(pP.u('xaI'),false,invert(REL));   // 以鏡頭為原點：座標小，差分出來的法線才沒有雜訊
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.bindVertexArray(vP);gl.drawArraysInstanced(gl.TRIANGLES,0,42,nP);gl.cullFace(gl.BACK);gl.disable(gl.CULL_FACE);gl.bindVertexArray(null);stats.draws++;
}
function halos(){
  if(!K.on||!WO.low&&!K.nearSpace(S.cam.pos)||!pH||!nH)return;const w=rndW(),h=rndH();gl.bindBuffer(gl.ARRAY_BUFFER,bH);gl.bufferSubData(gl.ARRAY_BUFFER,0,HA,0,nH*8);gl.useProgram(pH);setCommon(pH);gl.uniform4f(pH.u('xaH'),.8,h/ w,0,0);
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);gl.bindVertexArray(vH);gl.drawArraysInstanced(gl.TRIANGLES,0,6,nH);gl.bindVertexArray(null);stats.draws++;
}
pools.label='qz:pools';halos.label='qz:halos';K.lampStat=()=>[L.length,nH,nP];
XX.onReady(()=>{try{init();XX.drawFxLate.push(pools);XX.drawFxLate.push(halos);}catch(e){XX.logErr('qz:lamps',e);pP=pH=null;}},'qz:lamps');
})();
