// 99-rz-mz-e8-5-crowd.js — 血池兩層懸廊上的人影、池上的暖霧、鐘響後高處的淡金光。
//   · 人影：一個罩袍的剪影（近處也只看得到樓上的一排頭與肩），全部一次畫完；有人提燈。鐘響時一齊低頭，最後一場打完就散去大半。碰不到、打不到、不走網路。
//   · 霧：靠深度淡出的大片，貼著池面慢慢繞；顏色只從大燈來，大燈收了就淡。
const XX = window.XX, Z = XX && XX.mz, E = Z && Z.e8, WT = XX && XX.water; if (!E || !E.kind || !WT || !WT.LIGHT) return;
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, h2 = E.h, W = E.water;
const CR = E.crowd = Object.assign(E.crowd || {}, { n: { low: 40, med: 80, high: 140, ultra: 200 }, mist: { low: 8, med: 16, high: 22, ultra: 30 }, bow: 0, gone: 0, glow: 0 });
const KEYU = `uniform vec4 uKL;`;
const VS = `layout(location=0) in vec4 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 iP;layout(location=3) in vec4 iQ;uniform vec4 uC;uniform vec4 uA;out vec3 vPos;out vec3 vN;out vec4 vK;
void main(){float sd=iQ.w,m=aP.w;vec3 p=aP.xyz*vec3(iQ.y,iQ.z,iQ.y),n=aN;if(m>1.5&&iQ.x<.5)p*=0.;
 float t=uTime*(.35+.25*fract(sd*7.3))+sd*40.,h=clamp((p.y-.75)/.9,0.,1.);float b=(.07+.05*sin(t)+uA.x*(.42+.22*fract(sd*3.7)))*h*h*(m>1.5?.35:1.);p.z+=b*.62;p.y-=b*b*.55;p.x+=sin(t*.7+1.)*.035*h;float tw=(fract(sd*13.1)-.5)*1.1*(1.-uA.x)+sin(t*.31)*.15;float c=cos(tw),s=sin(tw);p.xz=mat2(c,s,-s,c)*p.xz;n.xz=mat2(c,s,-s,c)*n.xz;
 vec2 f=-normalize(iP.xz),r=vec2(f.y,-f.x);vec3 w=vec3(iP.x+r.x*p.x+f.x*p.z,iP.y+p.y,iP.z+r.y*p.x+f.y*p.z);vPos=w+uC.xyz;vN=vec3(r.x*n.x+f.x*n.z,n.y,r.y*n.x+f.y*n.z);vK=vec4(m,sd,aP.y/1.7,0.);gl_Position=fract(sd*5.7)<uA.y?vec4(2.,2.,2.,1.):uVP*vec4(vPos,1.);}`;
const FS = `in vec3 vPos;in vec3 vN;in vec4 vK;out vec4 o;uniform vec4 uC;uniform vec4 uA;${KEYU}
${WT.LIGHT}
void main(){vec3 n=normalize(vN),V=normalize(uCam-vPos),L=vec3(0.,uKL.y,0.)-(vPos-uC.xyz);float l=length(L);L/=l;vec3 c;if(vK.x>1.5)c=vec3(1.9,.42,.11);else if(vK.x>.5)c=vec3(.0035,.0018,.0022);
 else{float s=fract(vK.y*9.7);vec3 a=mix(vec3(.034,.016,.019),vec3(.075,.013,.013),step(.72,s))*(.7+.6*fract(vK.y*21.));c=a*wAmb(n.y)*2.2+a*uKL.w*vec3(1.6,.52,.2)*(220./(60.+l*l))*clamp(dot(n,L)*.7+.3,0.,1.)*3.2;c+=vec3(.30,.10,.035)*pow(1.-max(dot(n,V),0.),3.)*.32*smoothstep(.2,.8,vK.z);}
 o=vec4(fog(sqrt(max(c,0.)),vPos),1.);}`;
const MV = `uniform vec4 uC;uniform vec4 uA;${KEYU}out vec3 vPos;out vec2 vQ;out vec3 vK;
void main(){const vec2 Q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));vQ=Q[gl_VertexID];float i=float(gl_InstanceID);vec2 h=hash22(vec2(i*1.7+4.,i*.37+3.)),g=hash22(vec2(i*2.9,7.));float k=fract(uTime*.028*(.7+.6*g.x)+h.x),a=h.y*6.283+uTime*.018*(1.+g.y),r=mix(15.,25.,g.x);
 vec3 c=vec3(sin(a)*r,uA.w+.5+k*k*4.2*(.5+g.y),cos(a)*r);float sz=(2.4+2.6*k)*(.8+.6*g.y);c+=uC.xyz;vec3 tc=normalize(uCam-c),rt=normalize(cross(vec3(0,1,0),tc)),up=cross(tc,rt);vPos=c+(rt*vQ.x*1.7+up*vQ.y*.72)*sz;vK=vec3(sin(3.1416*k),h);gl_Position=uVP*vec4(vPos,1.);}`;
const LZ = `float lz(float d){float z=d*2.-1.;return 2.*.08*5000./(5000.08-z*4999.92);}`;
const MF = `in vec3 vPos;in vec2 vQ;in vec3 vK;out vec4 o;uniform sampler2D uSceneD;uniform vec4 uC;uniform vec4 uA;${KEYU}
${WT.LIGHT}
${LZ}
void main(){float r=dot(vQ,vQ);if(r>1.)discard;float z=lz(gl_FragCoord.z),d=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)-z;if(d<=0.)discard;float n=vnoise(vQ*1.6+vK.yz*20.+vec2(uTime*.05,-uTime*.10))*.6+vnoise(vQ*3.9+vK.zy*20.-vec2(0.,uTime*.17))*.4,a=(1.-r)*(1.-r)*clamp((n-.3)*2.3+.25,0.,1.)*vK.x*uA.z*clamp(d/1.8,0.,1.)*clamp((z-1.)/4.,0.,1.);if(a<.004)discard;
 vec3 L=vec3(0.,uKL.y,0.)-(vPos-uC.xyz);float ir=uKL.w*150./(60.+dot(L,L));vec3 c=vec3(.030,.017,.021)*wAmb(.7)+vec3(.115,.026,.014)*ir;o=vec4(fog(sqrt(c),vPos),a);}`;
// 鐘響後的淡金光：十二處高地各一道，往上淡掉
const GV = `uniform vec4 uC;uniform vec4 uP[12];uniform float uG;out vec3 vPos;out vec3 vQ;void main(){const vec2 Q[6]=vec2[6](vec2(-1,0),vec2(1,0),vec2(1,1),vec2(-1,0),vec2(1,1),vec2(-1,1));vec2 q=Q[gl_VertexID%6];int j=gl_InstanceID;vec4 a=uP[j];vec3 c=a.xyz+uC.xyz;vec2 d=normalize(uCam.xz-c.xz),r=vec2(d.y,-d.x);vPos=c+vec3(r.x*q.x*a.w,q.y*4.6*(.6+.4*uG),r.y*q.x*a.w);vQ=vec3(q,float(j));gl_Position=uVP*vec4(vPos,1.);}`;
const GF = `in vec3 vPos;in vec3 vQ;out vec4 o;uniform float uG;uniform sampler2D uSceneD;
${LZ}
void main(){float z=lz(gl_FragCoord.z),d=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)-z;if(d<=0.)discard;float x=vQ.x,y=vQ.y,a=exp(-x*x*5.)*(1.-x*x)*pow(1.-y,1.6)*(.65+.35*vnoise(vec2(x*3.+vQ.z*7.,y*6.-uTime*1.6)))*uG*clamp(d*2.,0.,1.)*clamp((z-.8)/2.,0.,1.);o=vec4(vec3(1.,.80,.42)*a*.80,a*.30);}`;
let pC = null, pM = null, pG = null, vao = null, iB = null, nV = 0, tried = false; const LI = [];
function init() {
  if (tried) return !!pC; tried = true; try { pC = program(VS, FS, 'e8Crowd'); pM = program(MV, MF, 'e8Mist'); pG = program(GV, GF, 'e8Safe'); } catch (e) { XX.logErr('e8:crowd', e); pC = pM = pG = null; return false; }
  const v = [], ix = [], add = (P, N, m, o) => { const n = P[0].length, b = v.length / 7; P.forEach((R, j) => R.forEach((p, i) => v.push(p[0] + (o ? o[0] : 0), p[1] + (o ? o[1] : 0), p[2] + (o ? o[2] : 0), m, ...N[j][i]))); for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = b + j * n + i; ix.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); } };
  const lathe = (L, n, m, o, sq) => { const P = [], N = []; L.forEach(([r, y, z], j) => { const q = L[Math.min(j + 1, L.length - 1)], p = L[Math.max(j - 1, 0)], dy = q[1] - p[1], dr = q[0] - p[0], l = Math.hypot(dy, dr) || 1, A = [], B = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, s = sin(a), c = cos(a); A.push([s * r * (sq || 1), y, c * r + (z || 0)]); B.push([s * dy / l, -dr / l, c * dy / l]); } P.push(A); N.push(B); }); add(P, N, m, o); };
  lathe([[.34, 0], [.27, .45], [.22, .95], [.235, 1.22], [.20, 1.40], [.11, 1.47], [.125, 1.52, .02], [.150, 1.62, .015], [.135, 1.74, 0], [.07, 1.82, -.03], [0, 1.84, -.04]], 9, 0, null, 1.18);
  add([[[-.075, 1.50, .135], [.075, 1.50, .135]], [[-.085, 1.62, .162], [.085, 1.62, .162]], [[-.045, 1.71, .150], [.045, 1.71, .150]]], [[[0, 0, 1], [0, 0, 1]], [[0, 0, 1], [0, 0, 1]], [[0, 0, 1], [0, 0, 1]]], 1);
  lathe([[.13, 1.06, .20], [.12, 1.15, .23], [.05, 1.20, .2]], 6, 0, null, 1.5); lathe([[.03, 0], [.085, .06], [.085, .19], [.03, .25]], 5, 2, [.20, .98, .38]); nV = ix.length;
  // 站位：欄杆後一人寬；多半三三兩兩，也有空著的一段
  for (let i = 0; i < 32; i++) { const k = E.kind(i); for (const [lv, r, y, n] of [[0, 52.82, 10.33, 5], [1, 53.55, 16.01, 5]]) { if (!lv && k !== 'bay') continue; for (let j = 0; j < n; j++) { const s = h2(i * 13 + j, lv + 3); if (s < .18) continue; const a = E.a(i) + ((j + .5 + (h2(j, i + lv * 40) - .5) * .7) / n - .5) * TAU / 32 * .84, R = r + .75 * h2(j + 5, i) * (s > .7 ? 1 : .15); LI.push([sin(a) * R, y, cos(a) * R, 0, h2(i + 3, j + lv * 9) < .13 ? 1 : 0, .95 + .2 * h2(j, i + 9), .93 + .14 * h2(i, j + 17), h2(i * 5 + j, 71 + lv)]); } } }
  LI.map((q, i) => [h2(i, 555), q]).sort((a, b) => a[0] - b[0]).forEach(([, q], i) => { LI[i] = q; });
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); const vb = buf(new Float32Array(v)); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16); iB = buf(new Float32Array(LI.flat())); gl.bindBuffer(gl.ARRAY_BUFFER, iB); for (const [l, o] of [[2, 0], [3, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); } buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); E.crowdN = LI.length; E.crowdT = nV / 3; return true;
}
const key = p => gl.uniform4f(p.u('uKL'), 0, E.lamp.y - 1.6, 0, W.lamp), seen = (s, r, y) => XX.sphereVisible(s.x, s.y + (y || 0), s.z, r), here = () => { const s = XX.modi && XX.modi.live; return s && s.fl === E.F ? s : null; };
function crowd(s) { if (!init() || !seen(s, 58, 13)) return; const n = Math.min(LI.length, CR.n[XX.ultra() ? 'ultra' : qName] || 80); gl.useProgram(pC); setCommon(pC); key(pC); gl.uniform4f(pC.u('uC'), s.x, s.y, s.z, 0); gl.uniform4f(pC.u('uA'), CR.bow, CR.gone, 0, 0); gl.bindVertexArray(vao); gl.drawElementsInstanced(gl.TRIANGLES, nV, gl.UNSIGNED_SHORT, 0, n); stats.draws++; gl.bindVertexArray(null); }
const SP = new Float32Array(48);
E.late = () => {
  const s = here(); if (!s || !pM) return; gl.bindVertexArray(emptyVAO); gl.enable(gl.BLEND);
  if (seen(s, 32, 2)) { gl.useProgram(pM); setCommon(pM); key(pM); gl.uniform4f(pM.u('uC'), s.x, s.y, s.z, 0); gl.uniform4f(pM.u('uA'), 0, 0, .30 * (1 - .5 * W.calm), W.level); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, CR.mist[XX.ultra() ? 'ultra' : qName] || 16); stats.draws++; }
  if (CR.glow > .02 && pG) { let k = 0; for (const a of E.diag) { for (const q of [-1, 1]) { const r = E.s0 - .35, w = E.stair + .1; SP.set([sin(a) * r + cos(a) * q * w, 1.7, cos(a) * r - sin(a) * q * w, .62], k); k += 4; } const [x, z] = E.p(a, 11.45); SP.set([x, 1.86, z, 1.5], k); k += 4; } gl.useProgram(pG); setCommon(pG); gl.uniform4f(pG.u('uC'), s.x, s.y, s.z, 0); gl.uniform1f(pG.u('uG'), CR.glow); gl.uniform4fv(pG.u('uP[0]') || pG.u('uP'), SP); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, 12); stats.draws++; }
  gl.disable(gl.BLEND); gl.bindVertexArray(null);
};
if (!E.lateOn) { E.lateOn = true; XX.onReady(() => { const f = () => E.late(); f.modi = true; f.label = 'e8:mist'; XX.drawFxLate.unshift(f); }, 'e8:mist'); }
E.reg('crowd', { build() { init(); }, draw(c, s) { crowd(s); } });
