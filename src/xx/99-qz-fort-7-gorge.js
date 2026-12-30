// 99-qz-fort-7-gorge.js — 汴河出山口往上游：平原的地形到世界 x = 1712 為止，這裡接一段峽谷與群山（一張網格、一次繪製）、河面、水氣；
//   另外畫寨裡的匾與旗字（字圖集滿了，用自己的小圖）、符台的靈柱與望樓的警火。
//   只給看的：人走不到那裡（平原邊界在 x ≈ 1710）。
(() => {
  'use strict';
  const XX = window.XX, F = XX && XX.qzFortK, L = XX && XX.qzFortL, WT = XX && XX.water; if (!F || !WT || !WT.LIGHT) return;
  const { lerp, clamp } = F, hyp = Math.hypot, PI = Math.PI, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const h2 = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + 919; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
  const X0 = 1712, rz = x => 132 + 9 * Math.sin((x - X0) * .021) - 78 * sst(95, 230, x - X0);
  // 上游的地形：兩岸高崖夾一條往北彎的河，後面群峰
  const edge = new Map(), h0 = z => { const k = Math.round(clamp(z, -208, 808) * 2) / 2; let v = edge.get(k); if (v === undefined) { v = hAt(1709.5, k) + 175; edge.set(k, v); } return v; };
  function H(x, z) {
    const d = x - X0, l = Math.abs(z - rz(x)) - 11 - 3 * vn(x * .06, z * .02), far = sst(60, 420, d), rid = 1 - Math.abs(2 * vn(x * .0085 + 7, z * .0085) - 1), rid2 = 1 - Math.abs(2 * vn(x * .023, z * .023 + 5) - 1);
    let m = 26 + 62 * rid * rid + 26 * rid2 + 14 * vn(x * .06, z * .06) + 95 * far * (.35 + .9 * vn(x * .011 + 3, z * .011)); const st = 13; { const q = m / st, i = Math.floor(q), f = q - i; m = (i + sst(.15, .85, f)) * st; }
    const wall = l <= 0 ? -4 : Math.min(m, (l * 2.7 + 7 * vn(x * .16, z * .16) - 2) * (1 + .3 * vn(x * .04, z * .04))); let h = l <= 0 ? -4 : Math.max(-2, wall);
    const b = sst(0, 46, d); const e = h0(z); if (d < 46) h = lerp(l <= 0 ? Math.min(e, -3) : e, h, b); return h;
  }
  let pT = null, pW = null, pX = null, pB = null, vT = null, nT = 0, vX = null, nX = 0, vG = null, tex = null; const SPH = [];
  // ---- 著色器 ----
  const TV = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;out vec3 vPos;out vec3 vN;void main(){vPos=aP;vN=aN;gl_Position=uVP*vec4(aP,1.);}`;
  const TF = `in vec3 vPos;in vec3 vN;out vec4 o;
${WT.LIGHT}
float fb(vec2 p){return vnoise(p)*.55+vnoise(p*2.13+7.)*.28+vnoise(p*4.7+3.)*.17;}
void main(){if(vPos.y<uClipY)discard;vec3 N=normalize(vN);float h=vPos.y+175.,D=distance(vPos,uCam),k=clamp(60./D,0.,1.);
 vec2 w=abs(N.x)>abs(N.z)?vPos.zy:vPos.xy;float a=fb(w*vec2(.10,.035)),b=fb(w*vec2(.55,.16)+a*2.),c=vnoise(w*vec2(2.6,.7)+b*3.),st=vnoise(vec2(h*.42+a*5.,w.x*.012));
 vec3 T=abs(N.x)>abs(N.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);vec3 n=normalize(N+T*(b-.5)*1.1+vec3(0.,1.,0.)*((st-.5)*.34+(c-.5)*.5*k));
 vec3 rock=mix(vec3(.105,.108,.104),vec3(.235,.228,.205),clamp(a*.9+b*.5-.25,0.,1.));rock*=.84+.28*st;rock=mix(rock,vec3(.055,.062,.050),smoothstep(.52,.78,fb(w*vec2(.22,.03)+9.))*.45);
 float g=smoothstep(.50,.74,N.y+(b-.5)*.32),q=fb(vPos.xz*.09),t=smoothstep(.40,.62,fb(vPos.xz*.22+3.)*.7+vnoise(vPos.xz*.9)*.3);vec3 gr=mix(vec3(.085,.105,.036),vec3(.16,.145,.062),q);gr=mix(gr,vec3(.016,.034,.017)*(.7+.9*vnoise(vPos.xz*1.7)),t);
 vec3 al=mix(rock,gr,g);float wet=1.-smoothstep(.0,3.2,h+b*2.);al*=1.-.55*wet;
 float s=clamp(dot(n,uL),0.,1.);s*=smoothstep(-.05,.22,dot(N,uL));float ao=.62+.38*smoothstep(-2.,34.,h);vec3 col=al*(wSun()*s+wAmb(n.y)*ao);o=vec4(fog(sqrt(col),vPos),1.);}`;
  // 中畫質以上：和平原的山壁同一套岩石（07-terra.js 的 xtRock），接縫兩邊才是同一座山
  const XT = window.XT_SRC, TF2 = XT && `${XT.LIB}
in vec3 vPos;in vec3 vN;out vec4 o;
void main(){if(vPos.y<uClipY)discard;vec3 P=vPos,N=normalize(vN);float d=distance(P,uCam),h=P.y+175.;vec3 V=normalize(uCam-P);xmEye=vec3(0.);
 float n1=vnoise(P.xz*.43+3.),n3=vnoise(P.xz*.071+5.),n2=vnoise(P.xz*1.9+11.);vec3 T=normalize(cross(N,vec3(.3,1.,.2)));N=normalize(N+(T*(vnoise(vec2(dot(P.xz,T.xz)*.11,P.y*.05))-.5)*.9+vec3(0.,1.,0.)*(vnoise(vec2(P.y*.23,dot(P.xz,T.xz)*.03))-.5)*.5)*(1.-smoothstep(.75,.95,N.y)));
 vec3 turf=mix(vec3(.30,.335,.165),vec3(.43,.40,.235),n3*.6+n1*.4);vec4 k=vec4(clamp((.5-n1)*.6+.12,0.,1.),smoothstep(.62,.86,N.y),fract(sin(floor((P.y+n3*9.)*.16)*12.9898)*437.585),1.);
 XMat m=xtRock(P,N,d,k,0.,turf);float g=smoothstep(.62,.80,N.y+(n1-.5)*.2);
 if(g>.02){float tr=.7*smoothstep(.38,.74,vnoise(P.xz*.16)*.65+n2*.35)*smoothstep(4.,12.,h);vec3 c=mix(turf,vec3(.105,.155,.08)*(.7+.6*n2),tr);m.alb=mix(m.alb,c,g);m.ao*=1.-.35*tr*g;m.rough=mix(m.rough,.95,g);}
 float wet=1.-smoothstep(.2,2.6,h+n1*1.6);m.alb*=1.-.45*wet;m.rough=mix(m.rough,.4,wet*.7);m.ao*=.66+.34*smoothstep(-2.,30.,h);
 o=vec4(fog(xmLight(m.alb,m.n,V,P,m.rough,0.,m.ao,1.),P),1.);}`;
  let pT2 = null, lateT = null; const ground = () => { if (!TF2 || GQ.q('mat') === 'low' || !XX.mat || XX.mat.stats.bad) return pT; if (pT2 === null) { lateT = lateT || (typeof progLate === 'function' ? progLate(TV, TF2) : () => true); if (!lateT()) return pT; try { pT2 = program(TV, TF2, 'fortGorge2'); } catch (e) { XX.logErr('fort:gorge2', e); pT2 = false; } } return pT2 || pT; };
  // 上游河面：在遠處，只要天光、流紋、岸影
  const WV = `layout(location=0) in vec3 aP;out vec3 vPos;void main(){vPos=aP;gl_Position=uVP*vec4(aP,1.);}`;
  const WF = `in vec3 vPos;out vec4 o;
${WT.LIGHT}
void main(){vec2 p=vPos.xz;float t=uTime;vec2 g=vec2(vnoise(p*.35+vec2(t*.5,0.))-.5,vnoise(p*.33+vec2(9.,-t*.35))-.5)*.10+vec2(vnoise(p*1.3+vec2(t*1.1,3.))-.5,vnoise(p*1.25-vec2(4.,t*.9))-.5)*.10*clamp(50./distance(uCam,vPos),.15,1.);
 vec3 V=normalize(uCam-vPos),N=normalize(vec3(g.x,1.,g.y)),R=reflect(-V,N);R.y=abs(R.y);float F=.03+.62*pow(1.-max(dot(N,V),0.),5.);vec3 sk=wSky(R);sk=mix(vec3(.05,.058,.05)*wAmb(.4)*3.,sk,smoothstep(.10,.55,R.y));
 vec3 body=vec3(.090,.112,.062)*(wSun()*.40+wAmb(1.));o=vec4(fog(sqrt(mix(body,sk,F)),vPos),1.);}`;
  // 匾、旗字：每字一片
  const XV = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;layout(location=3) in vec4 aC;out vec3 vPos;out vec3 vN;out vec2 vU;out vec4 vC;void main(){vPos=aP;vN=aN;vU=aU;vC=aC;gl_Position=uVP*vec4(aP,1.);}`;
  const XF = `in vec3 vPos;in vec3 vN;in vec2 vU;in vec4 vC;out vec4 o;uniform sampler2D uTx;uniform float uNt;
${WT.LIGHT}
void main(){if(vPos.y<uClipY)discard;vec3 V=normalize(uCam-vPos),N=normalize(vN);if(dot(N,V)<0.)discard;float a=smoothstep(.36,.60,texture(uTx,vU).r);if(a<.5)discard;vec3 c=vC.rgb*vC.rgb;float s=clamp(dot(N,uL),0.,1.),gl=pow(max(dot(normalize(V+uL),N),0.),24.)*vC.a;
 vec3 col=c*(wSun()*s+wAmb(N.y)*1.1)+wSun()*gl*.35*c+c*uNt*vec3(1.,.62,.32)*.34;o=vec4(fog(sqrt(col),vPos),1.);}`;
  // 光柱：靈柱（紫）與警火（橙）
  const BV = `uniform vec4 uA;uniform vec4 uB;out vec3 vPos;out vec2 vQ;void main(){const vec2 Q[6]=vec2[6](vec2(-1,0),vec2(1,0),vec2(1,1),vec2(-1,0),vec2(1,1),vec2(-1,1));vQ=Q[gl_VertexID];vec2 d=normalize(uCam.xz-uA.xz),r=vec2(-d.y,d.x);float w=uA.w*(1.+uB.w*vQ.y);vPos=vec3(uA.x+r.x*vQ.x*w,uA.y+vQ.y*uB.x,uA.z+r.y*vQ.x*w);gl_Position=uVP*vec4(vPos,1.);}`;
  const BF = `in vec3 vPos;in vec2 vQ;out vec4 o;uniform vec4 uA;uniform vec4 uB;uniform vec4 uC;
void main(){float x=abs(vQ.x),n=vnoise(vec2(vPos.x+vPos.z,vPos.y*.6-uTime*uB.y)*1.4)*.6+vnoise(vec2((vPos.x-vPos.z)*2.,vPos.y*.9-uTime*uB.y*1.8)*2.)*.4,c=exp(-x*x*7.)+.7*exp(-x*x*70.),e=smoothstep(0.,.03,vQ.y)*pow(1.-vQ.y,uB.z);float a=c*e*(.45+.75*n)*uC.w*(1.-smoothstep(.8,1.,x));o=vec4(uC.rgb*a,0.);}`;
  // 水氣：貼著河面的寬幅薄霧
  const MV = `uniform vec4 uM[14];out vec3 vPos;out vec2 vQ;flat out float vI;void main(){const vec2 Q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));vQ=Q[gl_VertexID];vec4 m=uM[gl_InstanceID];vI=float(gl_InstanceID);vec3 c=m.xyz+vec3(sin(uTime*.03+vI)*4.,0.,cos(uTime*.024+vI*2.)*3.),d=normalize(vec3(uCam.x-c.x,0.,uCam.z-c.z)),r=vec3(-d.z,0.,d.x);vPos=c+r*vQ.x*m.w+vec3(0.,1.,0.)*vQ.y*m.w*.26;gl_Position=uVP*vec4(vPos,1.);}`;
  const MF = `in vec3 vPos;in vec2 vQ;flat in float vI;out vec4 o;uniform sampler2D uSceneD;
${WT.LIGHT}
float lz(float d){float z=d*2.-1.;return 2.*.08*5000./(5000.08-z*4999.92);}
void main(){float r=dot(vQ,vQ);if(r>1.)discard;float z=lz(gl_FragCoord.z),d=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)-z;if(d<=0.)discard;float n=vnoise(vQ*vec2(2.6,1.4)+vI*7.+vec2(uTime*.03,0.))*.6+vnoise(vQ*vec2(6.,3.)+vI*3.-vec2(uTime*.05,0.))*.4,a=(1.-r)*(1.-r)*smoothstep(.22,.75,n)*clamp(d/9.,0.,1.)*clamp((z-6.)/26.,0.,1.)*.62;if(a<.004)discard;vec3 c=vec3(.62)*(wSun()*.30+wAmb(.7)*.75);o=vec4(fog(sqrt(c),vPos),a);}`;

  function terrain() {
    const xs = [], zs = []; for (let d = -7; d < 60; d += 5) xs.push(X0 + d); for (let d = 62, s = 7; d < 760; d += s, s *= 1.13) xs.push(X0 + d); { let z = -214; while (z < 812) { zs.push(z); const l = Math.abs(z - 128); z += l < 46 ? 4.5 : l < 110 ? 7 : l < 230 ? 13 : 26; } zs.push(812); for (const e of [70, 190]) { zs.push(812 + e); zs.unshift(-214 - e); } }
    const nx = xs.length, nz = zs.length, h = new Float32Array(nx * nz), D = new Float32Array(nx * nz * 6), ix = new Uint16Array((nx - 1) * (nz - 1) * 6); if (nx * nz > 65000) throw new Error('grid');
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const jz = i > 1 && j > 0 && j < nz - 1 ? (h2(i, j) - .5) * .3 * (zs[j + 1] - zs[j]) : 0, jx = i > 2 && i < nx - 1 ? (h2(j, i + 77) - .5) * .3 * (xs[i + 1] - xs[i]) : 0, x = xs[i] + jx, z = zs[j] + jz, o = (i * nz + j) * 6; let y = x < X0 - .5 ? h0(z) - 1.2 : H(x, z); if (i === nx - 1) y = Math.min(y, 40); D[o] = x; D[o + 1] = y - 175 - (x < X0 + 1 ? .35 : 0); D[o + 2] = z; h[i * nz + j] = y; }
    const at = (i, j) => { const o = (clamp(i, 0, nx - 1) * nz + clamp(j, 0, nz - 1)) * 6; return [D[o], D[o + 1], D[o + 2]]; }; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; let n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]; const l = hyp(...n) || 1, o = (i * nz + j) * 6; for (let k = 0; k < 3; k++) D[o + 3 + k] = n[k] / l; }
    let q = 0; for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) { const a = i * nz + j; ix[q++] = a; ix[q++] = a + 1; ix[q++] = a + nz; ix[q++] = a + 1; ix[q++] = a + nz + 1; ix[q++] = a + nz; }
    vT = gl.createVertexArray(); gl.bindVertexArray(vT); buf(D); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); buf(ix, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); nT = q; fall(D, ix);
    const w = []; const N = 34; for (let i = 0; i < N; i++) { const a = X0 - .4 + i * 11, b = a + 11, p = [a, rz(a) - 19], c = [a, rz(a) + 19], e = [b, rz(b) - 19], f = [b, rz(b) + 19]; for (const t of [p, c, e, c, f, e]) w.push(t[0], -175.02, t[1]); } vG = gl.createVertexArray(); gl.bindVertexArray(vG); buf(new Float32Array(w)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); vG.n = N * 6;
  }
  // 峽谷盡頭的瀑布：從崖頂往下，一層一層量岩面（落水不會倒著往裡縮），貼在岩石外面
  const WLV = `layout(location=0) in vec3 aP;layout(location=1) in vec4 aQ;out vec3 vPos;out vec4 vQ;void main(){vPos=aP;vQ=aQ;gl_Position=uVP*vec4(aP,1.);}`;
  const WLF = `in vec3 vPos;in vec4 vQ;out vec4 o;
${WT.LIGHT}
void main(){float u=vQ.x,e=abs(u*2.-1.),y=vQ.y,t=uTime,sp=vQ.w;vec2 p=vec2(vQ.z*.55,y*.055-t*.62);float a=vnoise(p*vec2(1.,1.))*.5+vnoise(p*vec2(2.7,2.1)+4.)*.32+vnoise(p*vec2(6.3,4.4)+9.)*.18,b=vnoise(vec2(vQ.z*1.9,y*.02-t*.15));
 float k=a*.75+b*.35+sp*.22;if(k<.20+.42*smoothstep(.62,1.,e+(b-.5)*.45))discard;vec3 c=mix(vec3(.30,.38,.40),vec3(.92,.96,.98),smoothstep(.30,.78,k));
 o=vec4(fog(sqrt(c*(wSun()*.42+wAmb(.7)*.80)),vPos),1.);}`;
  const FALL = { z: 122, w: 13, bx: 1840 }; let pL = null, vL = null, nL = 0;
  function fall(D, ix) {
    const tri = []; for (let q = 0; q < ix.length; q += 3) { const p = [0, 1, 2].map(k => { const o = ix[q + k] * 6; return [D[o], D[o + 1] + 175, D[o + 2]]; }); const zs = p.map(v => v[2]), xs = p.map(v => v[0]); if (Math.max(...zs) < FALL.z - 14 || Math.min(...zs) > FALL.z + 14 || Math.max(...xs) < 1745 || Math.min(...xs) > 2060) continue; tri.push(p); }
    const hit = (y, z) => { let b = 1e9; for (const [A, B, C] of tri) { const d = (B[1] - C[1]) * (A[2] - C[2]) + (C[2] - B[2]) * (A[1] - C[1]); if (Math.abs(d) < 1e-6) continue; const l = ((B[1] - C[1]) * (z - C[2]) + (C[2] - B[2]) * (y - C[1])) / d, m = ((C[1] - A[1]) * (z - C[2]) + (A[2] - C[2]) * (y - C[1])) / d, n = 1 - l - m; if (l < -1e-4 || m < -1e-4 || n < -1e-4) continue; const x = l * A[0] + m * B[0] + n * C[0]; if (x > 1834 && x < b) b = x; } return b; };
    let top = 150; while (top > 30 && hit(top, FALL.z) > 1985) top -= 2; top = Math.round(top * .82); const NU = 8, NV = Math.round(top / 2.2), V = [], I = [], pv = []; for (let j = 0; j <= NV; j++) { const y = top * (1 - j / NV) - .3, w = FALL.w * (.55 + .5 * (j / NV)) * (1 + .12 * Math.sin(j * .55)); let h0 = 1e9; for (let i = 0; i <= NU; i++) for (const e of [0, .8]) h0 = Math.min(h0, hit(y - e, FALL.z + (i / NU - .5) * w)); for (let i = 0; i <= NU; i++) { const u = i / NU, dz = (u - .5) * w, h = h0 - .9 - .6 * Math.sin(u * PI); const x = pv[i] === undefined ? Math.min(h, 1990) : Math.min(pv[i], h), sp = pv[i] === undefined ? 0 : clamp((pv[i] - x) / 2.2, 0, 1); pv[i] = x; V.push(x, y - 175, FALL.z + dz, u, y, dz, sp); if (j && i) { const a = (j - 1) * (NU + 1) + i - 1, c = a + NU + 1; I.push(a, a + 1, c, a + 1, c + 1, c); } } }
    FALL.bx = pv[NU / 2]; FALL.top = top; vL = gl.createVertexArray(); gl.bindVertexArray(vL); buf(new Float32Array(V)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); buf(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); nL = I.length; F.fallInfo = FALL;
    for (let i = 0; i < 2; i++) { FOG[48 + i * 4] = FALL.bx - 7 + i * 12; FOG[50 + i * 4] = FALL.z + i * 4 - 2; }
  }
  function writing() {
    const T = F.text, set = [...new Set(T.map(t => t.w).join(''))], NC = 8, cs = 160, W = NC * cs, HH = Math.ceil(set.length / NC) * cs, cv = document.createElement('canvas'); cv.width = W; cv.height = HH; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, HH); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${cs * .86 | 0}px "Kaiti TC","STKaiti","KaiTi","Noto Serif TC","Noto Serif CJK TC","Songti TC",serif`; set.forEach((c, i) => g.fillText(c, (i % NC + .5) * cs, ((i / NC | 0) + .53) * cs));
    tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
    const v = []; for (const t of T) { const n = t.w.length, c = Math.cos(t.yaw), s = Math.sin(t.yaw), q = t.v ? t.W / 2 : Math.min(t.W / n, t.H) / 2, sp = t.v ? t.W * .98 : t.W / n; for (let i = 0; i < n; i++) { const k = set.indexOf(t.w[i]), u0 = (k % NC) / NC, v0 = (k / NC | 0) * cs / HH, du = 1 / NC, dv = cs / HH, ox = t.v ? 0 : (i - (n - 1) / 2) * sp, oy = t.v ? ((n - 1) / 2 - i) * sp : 0, col = t.c || [1, .8, .4]; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const lx = ox + a * q; v.push(t.x + lx * c, t.y + oy + b * q, t.z - lx * s, s, 0, c, u0 + du * (a * .5 + .5), v0 + dv * (.5 - b * .5), col[0], col[1], col[2], t.v ? 0 : 1); } } }
    vX = gl.createVertexArray(); gl.bindVertexArray(vX); buf(new Float32Array(v)); [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 4, 32]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); }); gl.bindVertexArray(null); nX = v.length / 12;
  }
  const night = () => { const a = XX.atmo && XX.atmo.lamp != null ? XX.atmo.lamp : 0; return a * a * (3 - 2 * a); }, live = () => typeof WO !== 'undefined' && WO.low && S.cam.pos[0] > 1100 && hyp(S.cam.pos[0] - 1650, S.cam.pos[2] - 130) < 900;
  function draw(refl) {
    if (!pT || !live()) return; const e = S.cam.pos; gl.disable(gl.CULL_FACE);
    if (XX.sphereVisible(X0 + 330, -120, 300, 640)) { const pg = refl ? pT : ground(); gl.useProgram(pg); setCommon(pg); gl.bindVertexArray(vT); gl.drawElements(gl.TRIANGLES, nT, gl.UNSIGNED_SHORT, 0); stats.draws++; if (!refl && XX.sphereVisible(X0 + 130, -175, 110, 170)) { gl.useProgram(pW); setCommon(pW); gl.bindVertexArray(vG); gl.drawArrays(gl.TRIANGLES, 0, vG.n); stats.draws++; } if (pL && nL && XX.sphereVisible(FALL.bx + 15, -120, FALL.z, 75)) { gl.useProgram(pL); setCommon(pL); gl.bindVertexArray(vL); gl.drawElements(gl.TRIANGLES, nL, gl.UNSIGNED_SHORT, 0); stats.draws++; } }
    if (hyp(e[0] - 1650, e[2] - 130) < 260 && XX.sphereVisible(1650, -165, 130, 75)) { gl.useProgram(pX); setCommon(pX); gl.uniform1f(pX.u('uNt'), night()); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(pX.u('uTx'), 7); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(vX); gl.drawArrays(gl.TRIANGLES, 0, nX); stats.draws++; } gl.bindVertexArray(null);
  }
  const AL = { on: false, k: 0 }, beams = [[...F.pillar, 1.15, 17, 1.6, 1.8, .15, [.42, .24, .85]]].concat(L.towers.map(t => [t.x, Y1(t.top + 8.3), t.z, 1.1, 13, 3.4, 1.4, .9, [1.0, .36, .08]]), (L.beacons || []).map(t => [t.x, hAt(t.x, t.z) + 9.8, t.z, 1.7, 22, 4.2, 1.2, 1.1, [1.0, .40, .10]])); function Y1(h) { return h - 175; }
  function glow() {
    if (!pB || !live()) return; const e = S.cam.pos; if (hyp(e[0] - 1650, e[2] - 130) > 420) return; const nt = night(); gl.useProgram(pB); setCommon(pB); gl.bindVertexArray(emptyVAO); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    beams.forEach((b, i) => { const k = i ? AL.k * (.75 + .25 * nt) : (.20 + .34 * nt) * (1 + AL.k * 1.3); if (k < .01 || !XX.sphereVisible(b[0], b[1] + b[4] / 2, b[2], b[4] * .6)) return; gl.uniform4f(pB.u('uA'), b[0], b[1], b[2], b[3]); gl.uniform4f(pB.u('uB'), b[4], b[5], b[6], b[7]); gl.uniform4f(pB.u('uC'), ...b[8], k); gl.drawArrays(gl.TRIANGLES, 0, 6); stats.draws++; }); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  const FOG = new Float32Array(56); [[1722, 4, 0, 26], [1745, 6, 8, 34], [1772, 8, -6, 40], [1800, 9, 10, 46], [1835, 12, -4, 54], [1880, 16, 0, 66], [1760, 26, 46, 44], [1790, 30, -52, 48], [1850, 34, 60, 60], [1900, 40, -70, 74], [1712, 2.5, -14, 18], [1714, 2.5, 15, 18], [FALL.bx - 6, 9, FALL.z - rz(FALL.bx - 6), 30], [FALL.bx + 4, 24, FALL.z - rz(FALL.bx + 4) + 4, 26]].forEach(([x, h, dz, w], i) => FOG.set([x, h - 175, rz(x) + dz, w], i * 4));
  function mist() { if (!pM2 || !live()) return; if (!XX.sphereVisible(1800, -160, 110, 190)) return; gl.useProgram(pM2); setCommon(pM2); gl.uniform4fv(pM2.u('uM'), FOG); gl.bindVertexArray(emptyVAO); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); const low = GQ.q('water') === 'low'; gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, low ? 7 : 14); stats.draws++; gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); }
  let pM2 = null; draw.label = 'fort:gorge'; glow.label = 'fort:glow'; mist.label = 'fort:mist'; const tick = dt => { AL.k = clamp(AL.k + (AL.on ? dt / 1.2 : -dt / 2.5), 0, 1); }; tick.label = 'fort:alarm';
  XX.fort = Object.assign(XX.fort || {}, { alarm(on) { AL.on = !!on; return AL; }, alarmState: AL });
  XX.onReady(() => { try { terrain(); writing(); pT = program(TV, TF, 'fortGorge'); pW = program(WV, WF, 'fortRiver'); pX = program(XV, XF, 'fortText'); pB = program(BV, BF, 'fortBeam'); pL = program(WLV, WLF, 'fortFall'); pM2 = program(MV, MF, 'fortMist'); XX.draw.push(draw); XX.drawFx.push(glow); XX.drawFxLate.unshift(mist); XX.tick.push(tick); } catch (e) { XX.logErr('fort:gorge', e); pT = pW = pX = pB = pM2 = null; } }, 'fort:gorge');
  void SPH; void PI;
})();
