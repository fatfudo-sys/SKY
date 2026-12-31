// 32-grass.js — the lawn for med and better: blades in batches per ground patch, density and level of detail by real distance, tight culling
// (frustum, ridge, slope, empty mask), nearest patches first. Low keeps the engine's blade shader. docs/modules/undergrowth.md
const XX = window.XX; if (!XX || typeof PLANT_GLSL === 'undefined' || typeof drawGrass !== 'function') return;
// d0: blades per m2 near the camera, r0: distance where thinning starts, R: reach (m), w: blade width near the camera (m)
const TIER = { med: { d0: 420, r0: 4.0, R: 100, w: .0170 }, high: { d0: 760, r0: 4.5, R: 135, w: .0140 }, ultra: { d0: 1950, r0: 6.5, R: 240, w: .0105 } }, POW = 1.5;
// XX.grass.k: density and distance scale for the quality governor, .5 … 1 (blades get wider as they get fewer, so the lawn keeps its cover)
// keep: the share of the blades that is drawn (the user asked for 70 % fewer, 2026-12); those left are 1.5 times as wide, so the lawn still closes. Paddy rice has its own count (99-s-field-2-crop.js)
const GR = XX.grass = { k: 1, keep: .3, on: true, ready: () => !!prog, stats: { tris: 0, draws: 0, patches: 0, blades: 0, flowers: 0, occluded: 0 } };
const MAXB = 8192, SEGS = [3, 2, 1];

const VS = `${PLANT_GLSL}
layout(location=0) in vec4 iP;                              // patch: first base cell x, z (2 m, the quads of the height grid), base cells per side
uniform int uSeg;uniform vec4 uGD;uniform vec4 uGE;         // uGD: blades per m2, start of thinning, reach, near width · uGE: metres per pixel at 1 m, widening by the governor
uniform float uGH;uniform float uDens;
out vec3 vPos;out vec3 vN;out float vT;out vec3 vCol;out float vSh;out vec4 vK;out float vLvl;out float vFar;
void cullV(){gl_Position=vec4(2.,2.,2.,1.);vPos=vec3(0);vN=vec3(0,1,0);vT=0.;vCol=vec3(0);vSh=1.;vK=vec4(0);vLvl=0.;vFar=0.;}
vec3 hg(vec2 p){p-=uWO.xz;vec2 t=clamp((p+HALF)/CELL,vec2(0),vec2(float(NN)-1.001));vec2 f=fract(t);ivec2 i=ivec2(floor(t));
 float a=texelFetch(uH,i,0).r,b=texelFetch(uH,i+ivec2(1,0),0).r,c=texelFetch(uH,i+ivec2(0,1),0).r,d=texelFetch(uH,i+ivec2(1,1),0).r;
 return vec3(mix(mix(a,b,f.x),mix(c,d,f.x),f.y),mix(b-a,d-c,f.y)/CELL,mix(c-a,d-b,f.x)/CELL);}
void main(){
 int id=gl_VertexID>>3,v=gl_VertexID&7,S=int(iP.z+.5),q=id%(S*S),k=id/(S*S);
 vec2 c0=iP.xy+vec2(q%S,q/S),sd=c0+float(k)*vec2(.731,1.277);
 vec2 r1=hash22(sd*1.13+.37),r2=hash22(sd.yx*.91+71.13),r3=hash22(sd*1.618+113.7);
 vec2 p=(c0+fract(hash22(c0+5.7)+(float(k)+.5)*vec2(.75487767,.56984029))+(r1-.5)*.05)*2.-HALF+uWO.xz;
 vec3 g=hg(p);float d=distance(vec3(p.x,g.x+.2,p.y),uCam);if(d>uGD.z){cullV();return;}
 float D=uGD.x*pow(min(1.,uGD.y/d),${POW.toFixed(2)}),far=1.-smoothstep(uGD.z*.72,uGD.z,d);
 vec4 M=mask(p);float rw=roadW(g.x),rsd=99.,pk=1.,hk=1.;
 // beside a path the lawn does not stop, it gets short, thin and trodden
 if(rw>.001){rsd=abs(roadSD(p));float n=(vnoise(p*.55)-.5)*.9+(vnoise(p*2.3)-.5)*.5;pk=mix(1.,smoothstep(RHW-.05,RHW+1.15,rsd+n),rw);hk=mix(1.,mix(.26,1.,smoothstep(RHW+.25,RHW+2.3,rsd+n*.8)),rw);}
 float dens=M.r*uDens,K=4.*D*min(1.,dens*1.5)*mix(.35,1.,pk)*step(.04,pk)*far*smoothstep(1.35,.95,length(g.yz));
 float s=clamp((K-float(k))/(K*.30+1.),0.,1.);if(s<=.02){cullV();return;}
 float ct=texelFetch(uCut,ivec2(clamp(p-uWO.xz+HALF,vec2(0),vec2(1023.))),0).r;if(ct>1e8){cullV();return;}
 // ---- species: patches of fine lawn, tall meadow grass, tufted sedge (shade, damp), broad crab grass; dead leaves everywhere, more where it is dry
 float shd=clamp(M.a*2.6,0.,1.),pa=vnoise(p*.071+vec2(31.,7.)),pb=vnoise(p*.27+vec2(-9.,53.)),meadow=vnoise(p*.53);
 float wS=smoothstep(.50,.70,pb*.72+shd*.34+.10*(1.-M.b)),wM=smoothstep(.42,.62,pa*.7+pb*.3)*(1.-.6*shd),dry=.08+.17*M.b+.06*pa;
 int sp=r3.x>1.-dry?3:r3.x<wS*.80?2:fract(r3.x*7.31)<wM*.72?1:fract(r3.x*13.7)<.17+.2*(1.-meadow)?4:0;
 vec2 cen=p,ch=r2;
 if(uSeg>1||d<45.){vec2 u=p/.66,b=floor(u-.5);float m=9.;for(int j=0;j<4;j++){vec2 o=b+vec2(j&1,j>>1),hh=hash22(o+17.3),c=o+.14+hh*.72;float e=dot(c-u,c-u);if(e<m){m=e;cen=c*.66;ch=hh.yx;}}}
 // the first blades of a cell make the tufts, the later ones are short and fine and close the floor between them
 float rk=float(k)/(4.*uGD.x),fill=step(fract(r1.y*5.3+r3.y),smoothstep(.10,.55,rk)*.86);
 vec2 toC=p-cen;float pull=(sp==2?.60:sp==1?.38:sp==3?.28:.16)*(1.-smoothstep(16.,40.,d))*(1.-fill*.75);p-=toC*pull;toC*=1.-pull*.6;g=hg(p);
 float h0=g.x;if(rw>.001)h0+=roadProf(roadSD(p))*rw;
 float macro=vnoise(p*.035),wide=sqrt(max(uGD.x/D,1.))*uGE.y;
 float can=uGH*(.62+.62*ch.x)*(.52+.48*min(dens,1.))*(.8+.4*macro)*(1.-.30*M.a)*hk*mix(.84,1.42,meadow)*mix(.84,1.26,wM);
 can*=mix(.65,1.,smoothstep(.7,2.8,distance(vec3(p.x,h0,p.y),uCam)));
 float grow=clamp((uTime-ct)/22.,0.,1.);can*=mix(.08,1.,grow*grow*(3.-2.*grow));
 float Hh=can*(.46+.70*r2.y),Wk=.86,arch=.30+.35*r1.y,kind=0.,fan=.60;
 if(sp==1){Hh*=1.32;Wk=.92;arch=.25+.6*r1.y;fan=.72;}
 else if(sp==2){Hh*=1.22;Wk=1.18;arch=.62+.38*r1.y;fan=1.25;}
 else if(sp==3){Hh*=.86;Wk=.85;arch=.55+.45*r1.y;kind=1.;fan=.9;}
 else if(sp==4){Hh*=.62;Wk=1.55;arch=.5+.4*r1.y;}
 vec2 lean=(r3.yx-.5)*(sp==3?1.5:.9)+toC*fan;
 if(fill>.5){Hh=min(Hh,uGH*(.20+.34*r2.y)*mix(.6,1.,hk));Wk*=.72;lean=(r3.yx-.5)*1.5;arch=.35+.6*r1.y;}
 Hh*=mix(.35,1.,s);
 bool head=uSeg>1&&fill<.5&&(sp==1||sp==0)&&fract(r2.y*9.7+r1.x*3.1)>(sp==1?.90:.985)&&grow>.9&&hk>.8;
 if(head){Hh=can*(1.05+.75*r2.y)*s;Wk=.92;arch=.25+.45*r1.y;kind=2.;lean*=.55;}
 float gs=gust(p);vec2 wd=uWind.xy;
 float fl=sin(uTime*(2.2+r1.x*2.)+dot(p,vec2(.55,.4))+r3.x*6.28);
 vec2 wind=wd*uWind.z*(.10+.75*gs+.08*fl)+vec2(-wd.y,wd.x)*uWind.z*fl*.06;if(head)wind*=1.25;
 vec2 fuv=(p-uField0.xy)/uField0.z+.5;float fe=smoothstep(0.,.1,min(min(fuv.x,fuv.y),min(1.-fuv.x,1.-fuv.y)));
 vec2 fdp=vec2(0),trp=vec2(0);if(fe>0.){fdp=texture(uField,fuv).xy*fe;trp=texture(uTrample,fuv).xy*fe;}
 float trl=min(length(trp),1.);
 vec2 bend=lean*(1.-trl*.6)+wind*(1.-trl*.8)+fdp+trp*1.15;float bl=length(bend);if(bl>1.15)bend*=1.15/bl;
 vec2 off=bend*Hh;float ol=length(off);if(ol>.94*Hh){off*=.94*Hh/max(ol,1e-5);ol=.94*Hh;}
 float ty=max(sqrt(max(Hh*Hh-ol*ol,0.)),Hh*.1);
 vec3 P0=vec3(p.x,h0-.012,p.y),P2=P0+vec3(off.x*(1.+.30*arch),ty*(1.-.40*arch*min(ol/Hh*1.6,1.)),off.y*(1.+.30*arch)),P1=P0+vec3(off.x*.20,ty*(.88+.16*arch),off.y*.20);
 P2.y+=clamp(dot(P2.xz-P0.xz,g.yz),-.3,.3)*.7;
 if(!head&&fract(r1.x*17.3+r2.y)>(sp==3?.62:.945)){vec2 kd=normalize(off+vec2(.01,0.));P1=P0+vec3(off.x*.3,ty*.98,off.y*.3);P2=P1+vec3(kd.x*.46,-.30-.35*r1.y,kd.y*.46)*Hh;P2.y=max(P2.y,h0+.012);}   // snapped
 int sg=v>>1;bool tip=sg>=uSeg;float t=tip?1.:uSeg==3?float(sg)*(sg==1?.30:.33):float(sg)*.5;
 float it=1.-t;vec3 pos=it*it*P0+2.*it*t*P1+t*t*P2;
 vec3 tg=normalize(2.*it*(P1-P0)+2.*t*(P2-P1)+vec3(0,1e-4,0));
 float ang=r1.y*6.2832;vec2 fd=vec2(cos(ang),sin(ang));
 vec2 toCam=normalize(uCam.xz-p+1e-4);vec2 pp=vec2(-toCam.y,toCam.x);
 fd=normalize(mix(fd,pp*sign(dot(fd,pp)+1e-4),head?.9:mix(.42,.8,smoothstep(8.,40.,d))));
 float tw=(r3.y-.5)*1.4*t;fd=mat2(cos(tw),-sin(tw),sin(tw),cos(tw))*fd;
 vec3 side=vec3(fd.x,0,fd.y);
 float px=uGE.x*d,W=uGD.w*(.62+.72*r2.x)*Wk*wide;W=min(W,Hh*mix(.16,.5,smoothstep(8.,40.,d)));
 float prof=uSeg==1?1.12:sg==0?.62:sg==1?1.:.74;if(head)prof=sg<2?.22:.62;
 W=max(W*prof,px*(uSeg==1?1.25:.80))*mix(.55,1.,s);
 float sgn=(v&1)==0?-1.:1.;pos+=side*sgn*W*.5*(tip?0.:1.);
 vec3 nf=normalize(cross(side,tg));if(dot(nf,uCam-pos)<0.)nf=-nf;
 vFar=smoothstep(12.,uGD.z*.42,d);vec3 Ng=normalize(vec3(-g.y,1.,-g.z));
 vN=normalize(mix(normalize(nf+side*sgn*.42),Ng,mix(.30,.62,vFar)));
 vPos=pos;vT=t;
 vec3 fc=grassBase(p,.5,M.b),c=fc*mix(vec3(.84,.90,.92),vec3(1.17,1.10,1.06),ch.y);
 c*=sp==2?vec3(.84,.93,.90):sp==1?vec3(1.05,1.02,.94):sp==4?vec3(1.,1.06,.90):vec3(1.);
 c*=mix(vec3(.86,.93,.95),vec3(1.10,1.04,.93),meadow)*(.84+.32*r1.x);c=mix(c,vec3(.47,.43,.25)*(.85+.4*r2.x),smoothstep(.76,1.,ch.y)*step(.35,r3.y)*.42);   // tufts that go dry
 if(sp==3)c=mix(vec3(.46,.40,.26),vec3(.62,.55,.38),r2.y)*(.8+.3*r1.x);
 else if(head)c=mix(c,t<.58?vec3(.42,.45,.25):mix(vec3(.50,.44,.30),vec3(.46,.36,.33),r1.y),.75);
 vCol=mix(c,fc,vFar*.75)*(1.+trl*.10);
 vK=vec4(sgn*(tip?0.:1.),clamp(1.-(pos.y-h0)/max(can*1.02,.02),0.,1.)*min(dens*hk,1.),kind,1.-M.a*.5);
 vSh=castShadow(p)*treeSh1(pos,Ng);vLvl=float(3-uSeg);
 gl_Position=uVP*vec4(pos,1.);
}`;

// ------------------------------------------------------------------ what grows where, per 2 m quad and in coarser squares above it
let W = null;
function pyramid() {
  const low = WO.low, D = low ? WO.M : maskData, HH = low ? WO.H : H, L = [], n = N; if (!D || !HH) return null;
  let r = new Uint8Array(n * n), f = new Uint8Array(n * n), a = new Float32Array(n * n), b = new Float32Array(n * n);
  for (let j = 0; j < n; j++) { const j1 = j < n - 1 ? n : 0; for (let i = 0; i < n; i++) {
    const k = j * n + i, i1 = i < n - 1 ? 1 : 0, h0 = HH[k], h1 = HH[k + i1], h2 = HH[k + j1], h3 = HH[k + i1 + j1]; a[k] = Math.min(h0, h1, h2, h3); b[k] = Math.max(h0, h1, h2, h3);
    let q = k * 4, m = D[q], u = D[q + 1]; if (D[q + i1 * 4] > m) m = D[q + i1 * 4]; if (D[q + j1 * 4] > m) m = D[q + j1 * 4]; if (D[q + (i1 + j1) * 4] > m) m = D[q + (i1 + j1) * 4];
    q++; u = Math.max(u, D[q + i1 * 4], D[q + j1 * 4], D[q + (i1 + j1) * 4]);
    if (m) { const x0 = h1 - h0, x1 = h3 - h2, z0 = h2 - h0, z1 = h3 - h1, gx = x0 * x1 < 0 ? 0 : Math.min(Math.abs(x0), Math.abs(x1)), gz = z0 * z1 < 0 ? 0 : Math.min(Math.abs(z0), Math.abs(z1)); if (gx * gx + gz * gz > 7.3) m = 0; }   // steeper than 1.35 everywhere: rock
    r[k] = m; f[k] = u; } }
  L.push({ n, r, f, a, b });
  for (let s = n >> 1; s >= 32; s >>= 1) { const P = L[L.length - 1], m = P.n, R = new Uint8Array(s * s), F = new Uint8Array(s * s), A = new Float32Array(s * s), B = new Float32Array(s * s);
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const k = j * 2 * m + i * 2, o = j * s + i; R[o] = Math.max(P.r[k], P.r[k + 1], P.r[k + m], P.r[k + m + 1]); F[o] = Math.max(P.f[k], P.f[k + 1], P.f[k + m], P.f[k + m + 1]); A[o] = Math.min(P.a[k], P.a[k + 1], P.a[k + m], P.a[k + m + 1]); B[o] = Math.max(P.b[k], P.b[k + 1], P.b[k + m], P.b[k + m + 1]); } L.push({ n: s, r: R, f: F, a: A, b: B }); }
  return { low, L };
}
// is the land between the camera and (x, y, z) higher than the line of sight? Uses the lowest height of 8 m squares, so it never hides what can be seen
function hidden(x, y, z) {
  const c = S.cam.pos, P = W.L[2], n = P.n, a = P.a, dx = x - c[0], dy = y - c[1], dz = z - c[2], len = Math.hypot(dx, dz), m = Math.min(24, Math.floor(len / 7)), ox = HALF - WO.o[0], oz = HALF - WO.o[2];
  for (let i = 1; i < m; i++) { const t = i / m, u = (c[0] + dx * t + ox) / 8 | 0, v = (c[2] + dz * t + oz) / 8 | 0; if (u < 0 || v < 0 || u >= n || v >= n) continue; if (a[v * n + u] > c[1] + dy * t + .1) return true; }
  return false;
}
const pool = []; let np = 0, T = null, KK = 1, RR = 0, pxH = 0, SH = [34, 15];   // SH: height of a blade in pixels above which it gets 3 / 2 segments
const list = [];
function visit(l, i, j) {
  const P = W.L[l], n = P.n; if (i < 0 || j < 0 || i >= n || j >= n) return; const o = j * n + i, r = P.r[o]; if (r < 5) return;
  const s = 2 << l, x0 = i * s - HALF + WO.o[0], z0 = j * s - HALF + WO.o[2], y0 = P.a[o], y1 = P.b[o], c = S.cam.pos;
  const dx = Math.max(x0 - c[0], 0, c[0] - x0 - s), dz = Math.max(z0 - c[2], 0, c[2] - z0 - s), dy = Math.max(y0 - c[1], 0, c[1] - y1 - 1), d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= RR) return;
  if (!boxVisible(x0 - .4, y0 - .2, z0 - .4, x0 + s + .4, y1 + 1.7, z0 + s + .4)) return;
  const D = T.d0 * GR.keep * KK * Math.pow(Math.min(1, T.r0 / Math.max(d, .01)), POW), t = Math.max(0, Math.min(1, (d / RR - .72) / .28)), k = 4 * D * Math.min(1, r / 255 * S.gD * 1.5) * (1 - t * t * (3 - 2 * t)), q = 1 << l;
  if (l && (s > Math.max(3, d * .34) || k * q * q > MAXB)) { l--; i *= 2; j *= 2; visit(l, i, j); visit(l, i + 1, j); visit(l, i, j + 1); visit(l, i + 1, j + 1); return; }
  if (k < .05) return;
  if (d > 18) { const y = y1 + 1, e = s * .5; if (hidden(x0 + e, y, z0 + e) && hidden(x0, y, z0) && hidden(x0 + s, y, z0 + s) && hidden(x0 + s, y, z0) && hidden(x0, y, z0 + s)) { GR.stats.occluded++; return; } }
  let m = 1; while (m < k) m = Math.max(m + 1, Math.floor(m * 1.16)); m = Math.min(m, MAXB / (q * q) | 0);      // few distinct counts: few draw calls
  const h = pxH / Math.max(d, .5), g = h > SH[0] ? 0 : h > SH[1] ? 1 : 2, e = np < pool.length ? pool[np] : (pool[np] = {}); np++; e.d = d; e.i = i << l; e.j = j << l; e.q = q; e.b = m * q * q; e.g = g; e.key = g * 65536 + e.b; list.push(e);
}
let vao = null, ib = null, data = new Float32Array(4096 * 4), tb = null, idx = [], fl = null, fdat = new Float32Array(1024 * 2), prog = null;
function buffers() {
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(0, 1);
  const T3 = [[0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6], [0, 1, 2, 1, 3, 2, 2, 3, 4], [0, 1, 2]], I = new Uint16Array(MAXB * 27); let o = 0; for (const t of T3) { idx.push({ o, n: t.length }); for (let b = 0; b < MAXB; b++) for (const v of t) I[o++] = b * 8 + v; }
  tb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, tb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
  fl = { v: gl.createVertexArray(), b: gl.createBuffer() }; gl.bindVertexArray(fl.v); gl.bindBuffer(gl.ARRAY_BUFFER, fl.b); gl.bufferData(gl.ARRAY_BUFFER, fdat.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); gl.vertexAttribDivisor(0, FC * FC); gl.bindVertexArray(null);
}
const bins = new Map();
function blades(pxA) {
  T = TIER[GQ.q('grass')] || TIER.ultra; KK = Math.max(.5, Math.min(1, GR.k * (AQ.on ? GQ.k('grass', AQ.grass) : 1))); RR = T.R * (.55 + .45 * KK); pxH = .902 * rndH() * .62 * S.gH; np = 0; list.length = 0; GR.stats.occluded = 0; const ul = GQ.u('grass'), cap = ul ? 14000 : 4096; SH = ul ? [18, 8] : [34, 15]; if (ul && data.length < cap * 4) data = new Float32Array(cap * 4);
  const l = W.L.length - 1, s = 2 << l, c = S.cam.pos, ci = (c[0] - WO.o[0] + HALF) / s, cj = (c[2] - WO.o[2] + HALF) / s, r = RR / s;
  for (let j = Math.floor(cj - r); j <= cj + r; j++) for (let i = Math.floor(ci - r); i <= ci + r; i++) visit(l, i, j);
  GR.stats.patches = np; if (!np) return; list.sort((a, b) => a.d - b.d); if (np > cap) list.length = cap;
  bins.clear(); for (const e of list) { let b = bins.get(e.key); if (!b) bins.set(e.key, b = []); b.push(e); }
  let o = 0; for (const b of bins.values()) for (const e of b) { data[o] = e.i; data[o + 1] = e.j; data[o + 2] = e.q; data[o + 3] = 0; o += 4; }
  if (!prog) prog = program(VS, SRC.bladeFS, 'lawn'); gl.useProgram(prog); setCommon(prog); gl.uniform4f(prog.u('uGD'), T.d0 * GR.keep * KK, T.r0, RR, T.w * S.gW); gl.uniform4f(prog.u('uGE'), pxA, Math.pow(KK, -.6) * Math.pow(GR.keep, -1 / 3), 0, 0);
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, o); o = 0; let g0 = -1, tris = 0, bl = 0; const us = prog.u('uSeg');
  for (const [key, b] of bins) { const g = key >> 16, n = key & 65535, I = idx[g]; if (g !== g0) { gl.uniform1i(us, SEGS[g]); g0 = g; } gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, o * 16); gl.drawElementsInstanced(gl.TRIANGLES, n * I.n, gl.UNSIGNED_SHORT, I.o * 2, b.length); o += b.length; stats.draws++; GR.stats.draws++; tris += n * I.n / 3 * b.length; bl += n * b.length; }
  GR.stats.tris = tris; GR.stats.blades = bl; stats.inst = bl; stats.tiles = np;
}
// ------------------------------------------------------------------ flowers: the engine's shader, only the 5 m squares that are in view and can carry any
const FC = 12, FS = .42;
function flowers(pxA) {
  const FR = (GQ.u('grass') ? 46 : Math.min(26, QUALITY[GQ.q('grass')].R[1])) * (.6 + .4 * KK), s = FC * FS, c = S.cam.pos, L1 = W.L[1], n = L1.n, i0 = Math.floor((c[0] + HALF - FR) / s), i1 = Math.floor((c[0] + HALF + FR) / s), j0 = Math.floor((c[2] + HALF - FR) / s), j1 = Math.floor((c[2] + HALF + FR) / s), ox = HALF - WO.o[0], oz = HALF - WO.o[2]; let m = 0; const at = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x0 = i * s - HALF, z0 = j * s - HALF, dx = Math.max(x0 - c[0], 0, c[0] - x0 - s), dz = Math.max(z0 - c[2], 0, c[2] - z0 - s), d = Math.hypot(dx, dz); if (d > FR) continue;
    let y0 = 1e9, y1 = -1e9, f = 0, r = 0; for (let b = Math.floor((z0 + oz) / 4); b <= (z0 + s + oz) / 4; b++) for (let a = Math.floor((x0 + ox) / 4); a <= (x0 + s + ox) / 4; a++) { if (a < 0 || b < 0 || a >= n || b >= n) continue; const k = b * n + a; y0 = Math.min(y0, L1.a[k]); y1 = Math.max(y1, L1.b[k]); f = Math.max(f, L1.f[k]); r = Math.max(r, L1.r[k]); }
    if ((f < 6 && r < 60) || y0 > y1 || Math.max(y0 - c[1], c[1] - y1) > FR || !boxVisible(x0 - .5, y0, z0 - .5, x0 + s + .5, y1 + 1.6, z0 + s + .5)) continue; at.push([d, i * FC, j * FC]); if (at.length >= 512) break;
  }
  GR.stats.flowers = at.length * FC * FC; if (!at.length) return; at.sort((a, b) => a[0] - b[0]); for (const a of at) { fdat[m++] = a[1]; fdat[m++] = a[2]; }
  const f = progs.flower; gl.useProgram(f); setCommon(f); gl.uniform2f(f.u('uOrig'), 0, 0); gl.uniform1i(f.u('uFN'), FC); gl.uniform1f(f.u('uFS'), FS); gl.uniform1f(f.u('uFR'), FR); gl.uniform1f(f.u('uPxA'), pxA);
  gl.bindVertexArray(fl.v); gl.bindBuffer(gl.ARRAY_BUFFER, fl.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fdat, 0, m); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, at.length * FC * FC); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); stats.draws++;
}
const engineGrass = drawGrass; let late = null;
drawGrass = function drawLawn() {
  if (XX.rsite && XX.rsite.deep && S.cam.pos[1] < 0 && XX.rsite.deep(S.cam.pos)) return;   // 礦洞深處看不見外頭的草
  if (!XX.game || GQ.q('grass') === 'low' || !GR.on || !prog && GQ.soft('grass') && !(late = late || progLate(VS, SRC.bladeFS))()) return engineGrass(); if (!S.grass) return;   // 草地 raised by its own row: the engine's lawn stands in until the program is compiled
  if (!W || W.low !== WO.low) { W = pyramid(); if (!W) return engineGrass(); } if (!vao) buffers();
  GR.stats.draws = 0; GR.stats.tris = 0; const pxA = grassPxA(); blades(pxA); if (S.flowers) flowers(pxA); gl.bindVertexArray(null);
};
(XX.warm = XX.warm || []).push(low => GQ.bootLow('grass', low) ? [] : [[VS, SRC.bladeFS]]);   // [boot]
XX.onReady(() => { if (XX.game && GQ.q('grass') !== 'low' && !prog) prog = program(VS, SRC.bladeFS, 'lawn'); }, 'grass');
