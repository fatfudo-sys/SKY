// 99-saga-5b-2-fish.js — 雲海裡的大魚。一張不動的網格、一次繪製：身子沿著一條脊線彎（脊線在 JS 裡沿著游的路走出來，十七個點），胸鰭與尾巴的擺動都在頂點程式裡。
//   魚背劃開雲面、躍出來、再落回去；出入雲面的地方有雲沫（另一次繪製）。雲海本身的那一遍會把雲面以下的部分蓋住，所以不必另外剪。
//   只有本機看得到，不參加打鬥、不送網路。平常只有做過〈雲上有大魚〉的人，在清晨與傍晚才看得見。
//   API XX.cloudFish { on, show(秒), hide(), leap(高), call(k), nose → [x,y,z], head(), stats }
const XX = window.XX; if (!XX || !XX.reg || !XX.saga) return;
const P = S.player, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = Math.random, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LEN = 92, NS = 21, STEP = 6.6;                 // 身長（公尺）、脊線點數與間距（尾巴的飄帶比身子長出去）
const seaY = () => (XX.world && XX.world.cloudSea ? XX.world.cloudSea.y : -12);
const Q = XX.cloudFish = { on: false, u: 1.2, t: 0, amp: 62, next: 62, v: 15, until: 0, forced: false, stats: { tris: 0, puffs: 0 } };

// ═══════════════ 1. 游的路：東崖外一圈，靠崖這一側躍起 ═══════════════
const CX = 358, CZ = 94, RX = 72, RZ = 104, HW = 1.5;
const at = (u, o) => { const a = Math.atan2(sin(u - PI), cos(u - PI)), h = Math.abs(a) < HW ? (cos(a / HW * PI) + 1) / 2 : 0; o[0] = CX + cos(u) * RX; o[1] = seaY() - 8.2 + Q.amp * h + sin(u * 5) * 1.6 * (1 - h); o[2] = CZ + sin(u) * RZ; return o; };
const SP = new Float32Array(NS * 3), A = [0, 0, 0], B = [0, 0, 0];
function spine() {
  let u = Q.u, n = 0; at(u, A); SP[0] = A[0]; SP[1] = A[1]; SP[2] = A[2]; let need = STEP;
  for (let g = 0; g < 900 && n < NS - 1; g++) { at(u - .012, B); const d = hyp(B[0] - A[0], B[1] - A[1], B[2] - A[2]); if (d < need) { need -= d; u -= .012; A[0] = B[0]; A[1] = B[1]; A[2] = B[2]; continue; } const k = need / d; u -= .012 * k; at(u, A); n++; SP[n * 3] = A[0]; SP[n * 3 + 1] = A[1]; SP[n * 3 + 2] = A[2]; need = STEP; }
}
Q.head = () => ({ x: SP[6], y: SP[7], z: SP[8] });

// ═══════════════ 2. 網格：x 左右、y 上下、s 從吻往後；第二組：部位、鰭上的橫位、鰭上的縱位、會擺的程度 ═══════════════
let GL = null;
const HALF = [[0, .2, .2, -.6], [.012, 1.9, 1.3, -.5], [.03, 3.3, 2.2, -.4], [.06, 4.9, 3.3, -.2], [.10, 6.3, 4.5, 0], [.16, 7.5, 5.7, .2], [.23, 8.0, 6.5, .3], [.31, 7.8, 6.7, .3], [.40, 7.0, 6.2, .2], [.50, 5.8, 5.3, .1], [.60, 4.5, 4.2, .1], [.70, 3.2, 3.2, .1], [.79, 2.1, 2.3, .1], [.87, 1.35, 1.7, .1], [.94, .9, 1.3, .1], [1, .55, .9, .1]];
const prof = t => { let i = 0; while (i < HALF.length - 2 && HALF[i + 1][0] < t) i++; const a = HALF[i], b = HALF[i + 1], p = HALF[Math.max(0, i - 1)], q = HALF[Math.min(HALF.length - 1, i + 2)], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), f = j => { const m0 = (b[j] - p[j]) / Math.max(1e-4, b[0] - p[0]) * (b[0] - a[0]), m1 = (q[j] - a[j]) / Math.max(1e-4, q[0] - a[0]) * (b[0] - a[0]), k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * a[j] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b[j] + (k3 - k2) * m1; }; return [Math.max(.05, f(1)), Math.max(.05, f(2)), f(3)]; };
function mesh() {
  const v = [], ix = []; let n = 0; const V = (x, y, s, c) => { v.push(x, y, s, 0, 0, 0, c[0], c[1], c[2], c[3]); return n++; }, quad = (a, b, c, d) => ix.push(a, b, c, a, c, d);
  // 身子：上半圓一點、下半平一點
  const nu = 34, nv = 46, body = (a, t) => { const p = prof(t), c = cos(a), q = sin(a), w = p[0] * Math.sign(c) * Math.pow(Math.abs(c), .86), h = (q > 0 ? p[1] * 1.06 : p[1] * .86) * Math.sign(q) * Math.pow(Math.abs(q), .92), ridge = q > .86 ? (q - .86) * 4.2 * sst(.05, .2, t) * sst(1, .7, t) : 0; return [w, h + p[2] + ridge]; };
  for (let j = 0; j <= nv; j++) { const t = Math.pow(j / nv, 1.18); for (let i = 0; i <= nu; i++) { const a = i / nu * TAU - PI / 2, p = body(a, t); V(p[0], p[1], t * LEN, [0, i / nu, t, 0]); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; quad(a, a + 1, a + nu + 2, a + nu + 1); }
  // 鰭：fn(u 沿著根, v 由根往外) → [x, y, s]；kind 1；fl 擺動
  const fin = (fn, a, b, fl, k) => { const o = n; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const p = fn(i / a, j / b); V(p[0], p[1], p[2], [k || 1, i / a, j / b, fl(i / a, j / b)]); } for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = o + j * (a + 1) + i; quad(q, q + 1, q + a + 2, q + a + 1); } };
  for (const e of [-1, 1]) {
    fin((u, w) => { const sp = 27 * w * (1 - .30 * u * u), back = 5 + 21 * Math.pow(w, 1.5) + u * lerp(13, 9, w), sc = sin(u * PI * 6) * .5 * w * w; return [e * (6.4 + sp), -1.6 - w * 1.4 + sin(w * PI) * 2.2 - u * w * 1.4 + sc * .5, .165 * LEN + back + sc]; }, 18, 22, (u, w) => Math.pow(w, 1.35) * (1 + .25 * u), e < 0 ? 1 : 1);            // 胸鰭：像翅
    fin((u, w) => [e * (3.2 + 8.5 * w), -3.6 - 3.4 * w, .50 * LEN + 7 * Math.pow(w, 1.3) + u * lerp(7, 4.5, w)], 9, 9, (u, w) => w * .42, 1);      // 腹鰭
    // 尾：上下各兩片，往後飄
    fin((u, w) => { const L = 37 * w, sp = Math.pow(w, .8); return [e * (.35 + sp * 11.5 * (1 - .5 * u) + sin(w * 6) * .7 * w), .4 + sp * 9.5 * (.35 + .65 * (1 - u)) - u * w * 3, .955 * LEN + L * (1 - .32 * sin(u * PI)) + u * 1.2]; }, 12, 20, (u, w) => .35 + w * .75, 2);
    fin((u, w) => { const L = 27 * w, sp = Math.pow(w, .8); return [e * (.3 + sp * 7.5 * (1 - .45 * u)), -.3 - sp * 8.5 * (.35 + .65 * (1 - u)) + u * w * 2.4, .955 * LEN + L * (1 - .30 * sin(u * PI)) + u * 1.1]; }, 10, 16, (u, w) => .3 + w * .6, 2);
    // 鬚：兩長兩短，扁帶
    for (const [r0, L, dx, dy, w0] of [[3.0, 24, 9, 2, .20], [2.2, 11, 4.5, -5, .15]]) fin((u, w) => [e * (r0 + dx * Math.pow(w, .7)) + (u - .5) * w0 * (1 - w * .8), -1.2 + dy * w + sin(w * 5) * .7, 1.6 + L * w + sin(w * 4) * .6], 1, 18, (u, w) => w * .5, 3);
    // 眼
    { const o = n, R = 1.02, a = 12, b = 8; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const th = i / a * TAU, ph = j / b * PI * .62, c = sin(ph) * R; V(e * (5.05 + cos(ph) * R * .62), 1.35 + sin(th) * c, .086 * LEN + cos(th) * c, [4, ph / (PI * .62), 0, 0]); } for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = o + j * (a + 1) + i; quad(q, q + 1, q + a + 2, q + a + 1); } }
  }
  // 背鰭：一道長帆
  fin((u, w) => { const t = lerp(.27, .74, u), p = prof(t), h = (1 - Math.pow(Math.abs(u * 2 - .72) / 1.28, 2.2)) * 7.6 * (1 - .10 * Math.pow(sin(u * PI * 9), 2)); return [0, p[1] * 1.02 + p[2] - .3 + Math.max(.05, h) * w, t * LEN + w * 7.5]; }, 40, 8, (u, w) => w * .22, 1);
  const F = new Float32Array(v), N = F, I = new Uint16Array(ix); for (let k = 0; k < I.length; k += 3) { const a = I[k] * 10, b = I[k + 1] * 10, c = I[k + 2] * 10, x1 = F[b] - F[a], y1 = F[b + 1] - F[a + 1], z1 = F[b + 2] - F[a + 2], x2 = F[c] - F[a], y2 = F[c + 1] - F[a + 1], z2 = F[c + 2] - F[a + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (const q of [a, b, c]) { N[q + 3] += nx; N[q + 4] += ny; N[q + 5] += nz; } }
  for (let j = 0; j <= nv; j++) { const a = j * (nu + 1) * 10, b = a + nu * 10; for (let k = 3; k < 6; k++) N[a + k] = N[b + k] = N[a + k] + N[b + k]; }      // 接縫
  for (let q = 0; q < F.length; q += 10) { const l = hyp(F[q + 3], F[q + 4], F[q + 5]) || 1; F[q + 3] /= l; F[q + 4] /= l; F[q + 5] /= l; if (F[q + 6] < .5 && F[q + 3] * F[q] + F[q + 4] * F[q + 1] < 0 && F[q + 2] > 2) { F[q + 3] *= -1; F[q + 4] *= -1; F[q + 5] *= -1; } }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = buf(F); attr(0, b, 3, 40, 0); attr(1, b, 3, 40, 12); attr(2, b, 4, 40, 24); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null);
  Q.stats.tris = I.length / 3; return { vao, n: I.length };
}
const VS = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aK;uniform vec3 uSp[${NS}];uniform vec4 uF;out vec3 vW;out vec3 vN;out vec4 vK;out vec3 vL;
void main(){vec3 p=aP,n=aN;float t=uF.x,s=p.z,f=aK.w,e=p.x<0.?-1.:1.;
 // 胸鰭慢慢拍；鰭尖比鰭根晚一點
 if(aK.x>.5&&aK.x<1.5&&abs(p.x)>.5){float ph=t*uF.y-abs(p.x)*.055,a=(sin(ph)*.52+uF.z)*f*.9;float r=abs(p.x)-6.;float c=cos(a),q=sin(a);p.x=e*(6.+r*c);p.y+=max(r,0.)*q;n=vec3(n.x*c-e*n.y*q,n.y*c+e*n.x*q,n.z);}
 if(aK.x>1.5){p.x+=sin(t*1.25-s*.085)*f*2.3;p.y+=sin(t*.93-s*.07+e)*f*2.1;}
 float w=smoothstep(.10,1.05,s/${LEN}.);p.x+=sin(t*1.18-s*.062)*5.4*w*w;
 float k=clamp(s/${STEP.toFixed(2)},0.,${NS - 1}.-.001);int i=int(k);float u=k-float(i);vec3 a=uSp[max(i-1,0)],b=uSp[i],c=uSp[i+1],d=uSp[min(i+2,${NS - 1})];
 vec3 m0=(c-a)*(i==0?1.:.5),m1=(d-b)*(i+2>${NS - 1}?1.:.5);float u2=u*u,u3=u2*u;vec3 C=(2.*u3-3.*u2+1.)*b+(u3-2.*u2+u)*m0+(3.*u2-2.*u3)*c+(u3-u2)*m1;
 vec3 T=normalize((6.*u2-6.*u)*b+(3.*u2-4.*u+1.)*m0+(6.*u-6.*u2)*c+(3.*u2-2.*u)*m1);   // 往後
 vec3 R=normalize(cross(T,vec3(0.,1.,0.)+.0001)),U=cross(R,T);float bk=uF.w;vec3 R2=R*cos(bk)+U*sin(bk);U=U*cos(bk)-R*sin(bk);R=R2;
 vW=C+R*p.x+U*p.y;vN=R*n.x+U*n.y+T*n.z;vK=aK;vL=aP;gl_Position=uVP*vec4(vW,1.);}`;
const FS = `${window.XM_GLSL || ''}
in vec3 vW;in vec3 vN;in vec4 vK;in vec3 vL;out vec4 o;uniform vec2 uE;
// 鱗：錯開的半圓；回傳離邊多近
vec2 scl(vec2 q){float r=floor(q.y);vec2 c=vec2(fract(q.x+mod(r,2.)*.5)-.5,fract(q.y));float d=length(c*vec2(1.,1.05)),d2=length(vec2(abs(c.x)-.5,c.y-1.)*vec2(1.,1.05)+vec2(0.,.0));float in1=step(d,.62);return vec2(in1>.5?d/.62:d2/.62,in1);}
void main(){if(vW.y<uClipY)discard;vec3 V=normalize(uCam-vW),N=normalize(vN);if(!gl_FrontFacing&&vK.x>.5)N=-N;if(dot(N,V)<0.&&vK.x>.5)N=-N;float dist=length(uCam-vW);
 vec3 ink=vec3(.030,.085,.125),teal=vec3(.085,.235,.265),pearl=vec3(.80,.82,.77),gold=vec3(.78,.56,.24),c;float rough=.42,tr=0.;
 float up=vL.y;
 if(vK.x<.5){float t=vK.z,a=vK.y,side=smoothstep(.02,.30,abs(a-.0))*smoothstep(.02,.30,abs(1.-a));   // a 0=腹中線 .5=背脊
  float h=1.-abs(a-.5)*2.;c=mix(pearl,teal,smoothstep(.20,.46,h+(vnoise(vec2(vL.z*.16,a*9.))-.5)*.16));c=mix(c,ink,smoothstep(.46,.86,h));
  float mb=vnoise(vec2(vL.z*.085+3.,a*7.+1.))*.65+vnoise(vec2(vL.z*.26,a*19.))*.35;c=mix(c,pearl*vec3(.93,.96,.98),smoothstep(.57,.64,mb)*smoothstep(.36,.60,h)*.88);
  float fd=1.-smoothstep(150.,420.,dist),bd=smoothstep(.16,.24,t);vec2 q=scl(vec2(a*44.,vL.z*.62));float ed=smoothstep(.72,.98,q.x);c*=mix(1.,mix(1.10,.66,ed),fd*bd);c=mix(c,gold*1.05,ed*fd*bd*smoothstep(.42,.80,h)*.55);
  float gl=smoothstep(.012,.0,abs(t-.185-.030*cos((a-.5)*7.)))*smoothstep(.10,.3,h);c*=1.-.62*gl;                      // 鰓
  float mo=smoothstep(.010,.0,abs(a<.5?a-.265-t*1.1:1.-a-.265-t*1.1))*smoothstep(.075,.05,t);c*=1.-.75*mo;                // 嘴
  float ll=smoothstep(.013,.004,abs(h-.52+.05*sin(t*7.)))*smoothstep(.20,.26,t)*smoothstep(.98,.9,t);float dot1=smoothstep(.30,.04,abs(fract(vL.z*.30)-.5));tr=ll*dot1;c=mix(c,vec3(.80,.90,.88),ll*dot1*.55);rough=mix(.36,.52,h);
 }else if(vK.x<2.5){float v=vK.z,ry=vK.x<1.5?vK.y*17.:vK.y*13.;float r=abs(fract(ry)-.5)*2.;c=mix(ink*1.5,teal*1.25,smoothstep(0.,.45,v));c=mix(c,pearl*vec3(.80,.92,.95),smoothstep(.38,1.,v)*.86);c*=.80+.26*smoothstep(.15,.6,r);c=mix(c,gold,smoothstep(.94,1.,v)*.4);
  float hole=vnoise(vec2(ry*1.7,v*9.));if(v>.90+.09*hole)discard;rough=.5;tr=-(.25+.75*v);}
 else if(vK.x<3.5){c=mix(gold,pearl,vK.z);}
 else{float r=vK.y;c=r<.58?vec3(.006,.008,.012):r<.72?mix(vec3(.78,.55,.18),vec3(.95,.80,.42),vnoise(vW.xy*3.)):vec3(.05,.08,.10);rough=r<.6?.06:.25;}
 float sh=1.;vec3 k=xmLight(c,N,V,vW,rough,0.,mix(.72,1.,.5+.5*N.y),sh);
 if(tr<0.){float bl=max(dot(-N,uL),0.);k+=c*uSunC*bl*.42*(-tr)*vec3(.9,1.,1.);}                             // 光從鰭後面透過來
 k+=c*uAmb*max(-N.y,0.)*.55;                                                                              // 雲海往上返的光
 float rim=pow(1.-max(dot(N,V),0.),3.);k+=mix(uAmb,uSunC*.35,.4)*rim*.30;
 if(tr>0.)k+=vec3(.55,.95,1.)*tr*(uE.y*.75+.04);if(vK.x>3.5&&vK.y<.72&&vK.y>.58)k+=vec3(1.,.72,.30)*uE.y*.9;if(vK.x>.5&&vK.x<2.5)k+=vec3(.20,.42,.50)*uE.y*.22*vK.z;
 o=vec4(mix(fog(k,vW),k,.35),1.);}`;

// ═══════════════ 3. 雲沫：出雲、入雲、鰭尖拖著的雲絲 ═══════════════
const MAXP = 96, PF = [], PA = new Float32Array(MAXP * 8);
const low = () => (typeof qName === 'string' && qName === 'low') || typeof AQ === 'object' && AQ.on && AQ.lvl >= 3;
function puff(x, y, z, r, a, vx, vy, vz, life) { if (PF.length >= (low() ? 34 : MAXP)) PF.shift(); PF.push({ x, y, z, r, a, vx, vy, vz, t: 0, L: life, s: rnd() }); }
const PVS = `layout(location=0) in vec4 aA;layout(location=1) in vec4 aB;out vec2 vQ;out vec4 vI;out vec3 vW;out float vD;
void main(){vec2 q=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID>=2&&gl_VertexID!=3?1.:-1.);vec3 e=normalize(uCam-aA.xyz),r=normalize(cross(vec3(0.,1.,0.),e)),u=cross(e,r);float c=cos(aB.y*6.28),s=sin(aB.y*6.28);vQ=vec2(q.x*c-q.y*s,q.x*s+q.y*c);vI=vec4(aB.x,aB.y,aA.w,0.);vW=aA.xyz+(r*q.x+u*q.y)*aA.w;vec4 P=uVP*vec4(vW,1.);vD=P.w;gl_Position=P;}`;
const PFS = `in vec2 vQ;in vec4 vI;in vec3 vW;in float vD;out vec4 o;uniform highp sampler2D uSceneD;
void main(){float r=dot(vQ,vQ);if(r>1.)discard;float n=vnoise(vQ*2.1+vI.y*31.)*.62+vnoise(vQ*5.3+vI.y*57.)*.38;float d=smoothstep(.10,.75,(1.-r)*(.35+n*1.05));float z=texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r,a=.8/(5000.08-(z*2.-1.)*4999.92)*1000.;a=2.*.08*5000./(5000.08-(z*2.-1.)*4999.92);
 float soft=clamp((a-vD)/(vI.z*.6+.5),0.,1.)*smoothstep(1.,6.,vD);float al=d*vI.x*soft;if(al<.004)discard;vec3 N=normalize(vec3(vQ.x*.6,.7+vQ.y*.5+(n-.5),.2));float l=clamp(dot(N,uL)*.5+.5,0.,1.);vec3 c=uAmb*(.72+.30*n)+uSunC*(.10+.42*l*l);c=mix(c,uXAMist*(uAmb+uSunC*.42),.25);c=fog(c,vW);o=vec4(c*al,al);}`;
let PG = null;
XX.reg('drawFxLate', function cloudFishMist() {
  if (!PF.length || Q.bad) return; if (!PG) { try { const pr = program(PVS, PFS, 'cloudFishMist'), vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, PA.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); PG = { pr, vao, b }; } catch (e) { Q.bad = true; XX.logErr('cloudFish.mist', e); return; } }
  const c = S.cam.pos; for (const p of PF) p.d = hyp(p.x - c[0], p.y - c[1], p.z - c[2]); PF.sort((a, b) => b.d - a.d); let n = 0; for (const p of PF) { if (p.d > 900 || !XX.sphereVisible(p.x, p.y, p.z, p.r)) continue; const k = p.t / p.L, a = p.a * sst(0, .18, k) * sst(1, .45, k); PA.set([p.x, p.y, p.z, p.r * (.7 + k * .75), a, p.s, 0, 0], n * 8); n++; }
  Q.stats.puffs = n; if (!n) return; gl.useProgram(PG.pr); setCommon(PG.pr); gl.bindBuffer(gl.ARRAY_BUFFER, PG.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, PA.subarray(0, n * 8)); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(PG.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); gl.bindVertexArray(null); gl.depthMask(true); gl.enable(gl.CULL_FACE); stats.draws++;
}, 'cloudFishMist');
Q.puff = puff;

XX.reg('draw', function cloudFish(refl) {
  if (refl || !Q.on || Q.bad) return; const h = NS >> 1, x = SP[h * 3], y = SP[h * 3 + 1], z = SP[h * 3 + 2]; if (hyp(x - S.cam.pos[0], z - S.cam.pos[2]) > 1100 || !XX.sphereVisible(x, y, z, 80)) return;
  if (!GL) { try { const m = mesh(); GL = Object.assign(m, { pr: program(VS, FS, 'cloudFish') }); } catch (e) { Q.bad = true; XX.logErr('cloudFish', e); return; } }
  const p = GL.pr; gl.useProgram(p); setCommon(p); gl.uniform3fv(p.u('uSp') || p.u('uSp[0]'), SP); const r = clamp((SP[1] - SP[7]) / 10, -1, 1); gl.uniform4f(p.u('uF'), Q.t, .62, .10 + r * .20, Q.roll || 0); gl.uniform2f(p.u('uE'), 0, XX.nightK ? XX.nightK() : nightK()); gl.disable(gl.CULL_FACE); gl.bindVertexArray(GL.vao); gl.drawElements(gl.TRIANGLES, GL.n, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); stats.draws++;
}, 'cloudFish');
const nightK = () => { const h = S.tod; return h > 19 || h < 4.6 ? 1 : h > 17.6 ? (h - 17.6) / 1.4 : h < 6 ? (6 - h) / 1.4 : 0; };

// ═══════════════ 4. 聲音：很低的一聲，像從山腹裡傳來 ═══════════════
Q.call = k => { try { if (!S.sfx || typeof AC === 'undefined' || !AC || AC.state !== 'running') return; const t = AC.currentTime, g = AC.createGain(), f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.055 * k, t + .9); g.gain.setValueAtTime(.055 * k, t + 1.8); g.gain.exponentialRampToValueAtTime(.0001, t + 4.6); f.connect(g).connect(AC.destination); for (const [a, b, v] of [[92, 61, 1], [138, 92, .5], [185, 121, .22]]) { const o = AC.createOscillator(), q = AC.createGain(); o.type = 'sine'; q.gain.value = v; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b * 1.25, t + 1.7); o.frequency.exponentialRampToValueAtTime(b, t + 4.4); o.connect(q).connect(f); o.start(t); o.stop(t + 4.7); } } catch (e) { /* audio */ } };

// ═══════════════ 5. 每一幀 ═══════════════
/** 出來游 s 秒（不寫：游到叫停）；從 far 端雲下開始，大約十秒後靠近東崖 */
Q.show = (s, fresh) => { if (!Q.on || fresh) { Q.on = true; Q.u = PI - 2.4; Q.t = rnd() * 40; spine(); } Q.forced = true; Q.until = s ? XX.time + s : 0; };
Q.hide = () => { Q.forced = false; };
/** 下一次躍起多高（公尺） */
Q.leap = h => { Q.next = h; };
const near = () => P.x > 120 && P.y > 60 && hyp(P.x - CX, P.z - CZ) < 330;
let was = null, emit = 0, look = 0;
XX.reg('tick', Q.tick = dt => {
  if (!(dt > 0) || dt > .5) return; for (let i = PF.length - 1; i >= 0; i--) { const p = PF[i]; p.t += dt; if (p.t > p.L) { PF.splice(i, 1); continue; } const d = Math.exp(-dt * .5); p.vx *= d; p.vz *= d; p.vy = p.vy * d - dt * .5; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
  if ((look -= dt) <= 0) { look = 1; const st = XX.saga.state, h = S.tod, calm = st && st.fl && st.fl.fish && near() && (h > 4.4 && h < 7.6 || h > 16.6 && h < 19.6); Q.want = calm || Q.forced && near() && (!Q.until || XX.time < Q.until); if (Q.want && !Q.on) { Q.on = true; if (!Q.forced) { Q.u = PI - 2.6; Q.next = 58; } spine(); } }
  if (!Q.on) return; const a = Math.atan2(sin(Q.u - PI), cos(Q.u - PI)); if (Math.abs(a) > HW + .55) { Q.amp = Q.next; if (!Q.want && Math.abs(a) > 1.9) { Q.on = false; return; } }      // 整個身子都在雲下才換高度、才離開
  at(Q.u, A); at(Q.u + .01, B); const g = (B[1] - A[1]) / (hyp(B[0] - A[0], B[2] - A[2]) || 1), v = Q.v * clamp(1 - g * .16, .78, 1.25); Q.u += v * dt / (hyp(B[0] - A[0], B[1] - A[1], B[2] - A[2]) / .01); Q.t += dt; Q.roll = .10 + sin(Q.t * .31) * .05; spine();
  // 出入雲面
  const y0 = seaY() + 1, side = SP[1] > y0; if (was !== null && side !== was && Math.abs(a) < 1.6) { Q.call(side ? .8 : .5); for (let i = 0; i < (low() ? 8 : 20); i++) { const w = rnd() * TAU, r = 5 + rnd() * 9; puff(SP[0] + cos(w) * r, y0 - 2 + rnd() * 3, SP[2] + sin(w) * r, 7 + rnd() * 8, .62, cos(w) * (3 + rnd() * 5), 4 + rnd() * 9, sin(w) * (3 + rnd() * 5), 4 + rnd() * 3); } } was = side;
  if ((emit -= dt) <= 0) { emit = low() ? .22 : .085; for (let i = 0; i < 14; i++) { const k = i * 3; if ((SP[k + 1] > y0) !== (SP[k + 4] > y0)) { const w = rnd() * TAU, r = 7 + rnd() * 4; puff(SP[k] + cos(w) * r, y0 - 2 + rnd() * 2, SP[k + 2] + sin(w) * r, 6 + rnd() * 7, .5, cos(w) * 3, 2 + rnd() * 5, sin(w) * 3, 3 + rnd() * 2.5); } } const i = 3 + (rnd() * 13 | 0), k = i * 3; if (SP[k + 1] > y0 + 4) { const tx = SP[k + 3] - SP[k], tz = SP[k + 5] - SP[k + 2], l = hyp(tx, tz) || 1, e = rnd() < .5 ? -1 : 1, w = i < 7 ? 14 + rnd() * 14 : 3 + rnd() * 6; puff(SP[k] - tz / l * e * w, SP[k + 1] - 3 + rnd() * 3, SP[k + 2] + tx / l * e * w, 3 + rnd() * 4.5, .26, tx / l * 3, -1.5, tz / l * 3, 2.6 + rnd() * 2); } }
}, 'cloudFish');
