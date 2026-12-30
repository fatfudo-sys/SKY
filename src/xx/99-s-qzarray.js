// 99-s-qzarray.js — 傳送陣的光：臺面的陣圖、兩圈轉動的符環、四根角柱頂的靈珠、一道遠遠看得見的光柱。全部的陣只畫一次（instanced）。
//   API: XX.qzArray.add({ x, y 台面高, z, yaw, c 顏色, on 點亮沒有, s 大小 }) → h；h.on = 1 點亮；XX.qzArray.flare(h) 傳送時整座陣大亮一下。沒點亮的只有一層淡影。
(() => {
'use strict';
const XX = window.XX; if (!XX || !XX.game) return;
const K = XX.qzKit, hyp = Math.hypot, MAX = 24, A = XX.qzArray = { list: [], n: 0, far: { low: 260, med: 420, high: 700, ultra: 900 },
  add(o) { const q = Object.assign({ x: 0, y: 0, z: 0, yaw: 0, c: [.4, .7, 1], on: 0, s: 1, k: 0, fl: 0, ph: A.list.length * 1.7 }, o); A.list.push(q); return q; },   // on: 0 / 1 target; k eased; fl flare
  flare(o, v) { o.fl = v == null ? 1 : v; } };
const VS = `layout(location=0) in vec3 aQ;layout(location=1) in vec4 iA;layout(location=2) in vec4 iC;layout(location=3) in vec4 iS;   // aQ = 部位, u, v   iA = xyz, yaw   iC = rgb, k   iS = 閃, 相位, 大小
out vec3 vQ;out vec3 vW;flat out vec4 vC;flat out vec4 vS;
void main(){int m=int(aQ.x+.5);vec3 p=iA.xyz;float k=iC.w,f=iS.x,t=uTime;vec2 q=aQ.yz;
 if(m==0){vec2 e=(q*2.-1.)*5.6*iS.z;float c=cos(iA.w),s=sin(iA.w);p+=vec3(c*e.x+s*e.y,.04,-s*e.x+c*e.y);}
 else if(m<3){float g=m==1?1.:-1.,R=iS.z*(m==1?3.5:2.5)*(1.+.25*f),a=q.x*6.28318+g*t*(.12+.25*k+1.6*f)+iS.y,h=iS.z*(m==1?2.3:4.2)+.12*sin(t*.9+iS.y+g)+f*1.5;p+=vec3(sin(a)*R,h+(q.y-.5)*(m==1?.62:.46),cos(a)*R);}
 else if(m>3){float a=iA.w+(float(m-4)+.5)*1.570796;p+=vec3(sin(a)*3.62,6.55,cos(a)*3.62)*iS.z;p.y+=.12*sin(t*1.3+float(m)*1.9+iS.y);vec3 d=normalize(uCam-p),r=normalize(vec3(d.z,1e-5,-d.x)),u=cross(d,r);p+=(r*(q.x*2.-1.)+u*(q.y*2.-1.))*(1.15+1.2*f)*iS.z+d*.3;}
 else{vec3 d=uCam-p;vec2 s=normalize(vec2(d.z,-d.x)+1e-5);float w=max((2.3+1.6*f)*iS.z,length(d)*.008);p+=vec3(s.x*(q.x*2.-1.)*w,q.y*mix(26.,110.,max(k,f)),s.y*(q.x*2.-1.)*w);}
 vQ=vec3(q,aQ.x);vW=p;vC=iC;vS=iS;gl_Position=uVP*vec4(p,1.);}`;
const FS = `in vec3 vQ;in vec3 vW;flat in vec4 vC;flat in vec4 vS;out vec4 o;uniform highp sampler2D uSceneD;
float lz(float d){return 800./(5000.08-(d*2.-1.)*4999.92);}
float ln(float x,float c,float w){return 1.-smoothstep(w*.4,w,abs(x-c));}
float rune(vec2 q,float n,float s){float i=floor(q.x*n);vec2 f=vec2(fract(q.x*n),q.y);float a=0.;for(int j=0;j<3;j++){float h=hash12(vec2(i+s,float(j)*7.1));a=max(a,h>.35?ln(f.y,.25+.25*float(j),.07)*step(.18,f.x)*step(f.x,.82):ln(f.x,.3+.2*float(j),.07)*step(.15,f.y)*step(f.y,.85));}return a;}
void main(){float zf=lz(gl_FragCoord.z),gap=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)-zf,D=distance(uCam,vW);int m=int(vQ.z+.5);float t=uTime,k=vC.w,f=vS.x,a=0.,w=0.,E=.16+.84*k;   // E: asleep / awake
 float vis=m>2?clamp(gap/(m==3?1.5:.4),0.,1.):clamp(gap/(.10+D*.004)+1.,0.,1.);if(vis<=0.)discard;
 if(m==0){vec2 q=vQ.xy*2.-1.;float r=length(q)*5.6;if(r>5.6)discard;float th=atan(q.x,q.y)/6.28318+.5,px=max(fwidth(r)*1.2,.05);
  a=ln(r,5.3,px+.03)+ln(r,4.35,px)+ln(r,2.5,px)+.8*rune(vec2(th+t*.004,(r-4.45)/.75),36.,3.)*step(4.45,r)*step(r,5.2);
  for(int j=0;j<2;j++){float s=.7854,b=mod(th*6.28318+float(j)*s*.5,s*2.)-s;a+=.7*ln(r*cos(b),4.35*.7071,px)*step(r,4.36);}
  a*=.75+.25*sin(t*1.6+vS.y-r*1.1);a+=(.10+.5*f)*exp(-r*r*.09);w=.55;}
 else if(m<3){a=rune(vec2(vQ.x,vQ.y*1.3-.15),m==1?40.:26.,vS.y)+.8*ln(vQ.y,.04,.05)+.8*ln(vQ.y,.96,.05);w=.45;}
 else if(m>3){vec2 q=vQ.xy*2.-1.;float r=length(q);if(r>1.)discard;a=(exp(-r*r*34.)*1.6+exp(-r*r*7.)*.42+.35*(exp(-abs(q.x)*26.-q.y*q.y*5.)+exp(-abs(q.y)*26.-q.x*q.x*5.)))*(1.-r)*(.82+.18*sin(t*2.1+vS.y+float(m)));w=.35;}
 else{float x=vQ.x*2.-1.,y=vQ.y,s=vnoise(vec2(x*3.+vS.y,y*9.-t*.55));a=(exp(-x*x*5.)*(.20+.26*s)+exp(-x*x*60.)*.30)*pow(1.-y,1.5)*smoothstep(0.,.03,y)*(1.+2.2*f)*mix(1.75,1.,uNight)*smoothstep(3.,14.,distance(uCam.xz,vW.xz));w=.42*(1.-uNight);}
 a*=vis*(E+1.6*f)*exp(-D*uFogD*.8);if(a<.004)discard;
 vec3 c=mix(vC.rgb,vec3(1.),clamp(a-.75,0.,.55));o=vec4(c*a*1.05,min(a,1.)*w);}`;
let pr = null, vao = null, ib = null, nv = 0; const D = new Float32Array(MAX * 12);
function init() {
  pr = program(VS, FS, 'qzArray'); const v = [], quad = (m, u0, v0, u1, v1) => v.push(m, u0, v0, m, u1, v0, m, u1, v1, m, u0, v0, m, u1, v1, m, u0, v1);
  quad(0, 0, 0, 1, 1); for (const m of [1, 2]) for (let i = 0; i < 40; i++) quad(m, i / 40, 0, (i + 1) / 40, 1); for (const m of [3, 4, 5, 6, 7]) quad(m, 0, 0, 1, 1); nv = v.length / 3;
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); attr(0, buf(new Float32Array(v)), 3); ib = buf(D, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) attr(1 + i, ib, 4, 48, i * 16, 1); gl.bindVertexArray(null);
}
const draw = function (dt) {
  if (!pr || !WO.low && !(K && K.nearSpace(S.cam.pos))) return; const e = S.cam.pos, F = A.far[qName] || 420; let n = 0;
  for (const o of A.list) { const s = Math.min(dt || 0, .1); o.k += ((o.on ? 1 : 0) - o.k) * (1 - Math.exp(-s * 1.8)); o.fl *= Math.exp(-s * 1.6); const d = hyp(o.x - e[0], o.z - e[2]); if ((o.y < WO.cy) !== !!WO.low || d > F || n >= MAX || !XX.sphereVisible(o.x, o.y + 42, o.z, 48)) continue;
    const i = n++ * 12, q = Math.min(1, (F - d) / (F * .2)); D[i] = o.x; D[i + 1] = o.y; D[i + 2] = o.z; D[i + 3] = o.yaw; for (let j = 0; j < 3; j++) D[i + 4 + j] = o.c[j] * q; D[i + 7] = o.k; D[i + 8] = o.fl; D[i + 9] = o.ph; D[i + 10] = o.s; }
  A.n = n; if (!n) return; gl.useProgram(pr); setCommon(pr); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n * 12);
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.disable(gl.CULL_FACE);
  gl.bindVertexArray(vao); flatFirst(true); gl.drawArraysInstanced(gl.TRIANGLES, 0, nv, n); flatFirst(false); gl.bindVertexArray(null); gl.disable(gl.BLEND); stats.draws++;
};
draw.label = 'qz:array'; (XX.warm = XX.warm || []).push(() => [[VS, FS]]); XX.onReady(() => { init(); XX.drawFxLate.push(draw); }, 'qz:array');
})();
