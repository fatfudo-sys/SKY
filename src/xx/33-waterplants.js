// 33-waterplants.js — floating leaves and water lilies: veined, curled, wax-coated pads with drops, petals that let the light through, two levels of detail.
// Replaces the engine's pad / lily shaders and meshes (positions, physics and the pad mask stay with the engine). docs/modules/water.md
const XX = window.XX, W = XX && XX.water;
if (!W || !W.LIGHT) return;
SRC.padVS = `layout(location=0) in vec3 aV;layout(location=1) in vec4 iA;layout(location=2) in vec4 iB;uniform float uLo;
out vec3 vPos;out vec3 vN;out vec3 vL;out float vRim;out vec4 vI;
float prof(float r,float a,float ty,float sd,float age){
 if(ty<.5){float q=.55+.45*sin(a*2.+sd*31.)+.35*sin(a*3.-sd*17.)+age*.7;      // one side of the rim curls up more than the other, old leaves most
  return -.028*(1.-r*r)+.022*sin(a*7.+sd*9.)*r*r*(.4+age)+(.055+.10*max(q,0.))*smoothstep(.74,1.03,r);}
 return -.020*(1.-r*r)+.050*smoothstep(.70,1.,r)*(1.+.5*sin(a*3.+sd*20.));}
void main(){float r=aV.x,a=aV.y,rim=aV.z,ty=iB.x,sd=iB.y,age=iB.z,rad=iA.w;
 float ed=1.+.030*sin(a*5.+sd*9.)+.018*sin(a*13.+sd*3.);ed*=1.-.16*age*smoothstep(.75,1.,sin(a*3.+sd*17.));
 vec2 l=vec2(cos(a),sin(a))*r*ed,sdir=r>1e-3?normalize(l):vec2(1.,0.);float lift,sl,sa=0.;
 if(ty>1.5){l.y*=.40;l.x*=1.+.35*pow(abs(cos(a)),6.)*r;lift=.55*l.y*l.y-.02*abs(l.y);sl=1.1*l.y;sdir=vec2(0.,1.);}
 else{lift=prof(r,a,ty,sd,age);sl=(prof(min(r+.03,1.03),a,ty,sd,age)-prof(max(r-.03,0.),a,ty,sd,age))/(.06*ed);sa=(prof(r,a+.05,ty,sd,age)-prof(r,a-.05,ty,sd,age))/(.1*max(r,.2)*ed);}
 float c=cos(iA.z),s=sin(iA.z);mat2 Rm=mat2(c,s,-s,c);vec2 w=Rm*l*rad,wd=Rm*sdir,wt=vec2(-wd.y,wd.x),ct=iA.xy;float dep=max(-hgt(ct),0.);
 vec3 wv=waveHD(ct,dep)*(1.-smoothstep(140.,260.,distance(ct,uCam.xz)));if(uLo<.5)wv+=ripple(ct)+rippleSim(ct,max(rad,.05))*uRK;
 vec3 n0=normalize(vec3(-wv.y,1.,-wv.z)),N=normalize(n0-vec3(wd.x,0.,wd.y)*sl-vec3(wt.x,0.,wt.y)*sa);if(rim>.5)N=normalize(vec3(wd.x,.3,wd.y));
 vPos=vec3(ct.x+w.x,wv.x+dot(wv.yz,w)+.022+lift*rad-rim*.006,ct.y+w.y);vN=N;vL=vec3(l,r);vRim=rim;vI=vec4(ty,sd,age,rad);gl_Position=uVP*vec4(vPos,1.);}`;
// alpha 0 marks "surface plant" pixels for the water pass
SRC.padFS = `in vec3 vPos;in vec3 vN;in vec3 vL;in float vRim;in vec4 vI;out vec4 o;
${W.LIGHT}
void main(){float ty=vI.x,sd=vI.y,age=vI.z,r=vL.z,an=atan(vL.y,vL.x),dist=distance(uCam,vPos);vec3 N=normalize(vN),V=(uCam-vPos)/dist;bool back=!gl_FrontFacing&&vRim<.5;if(back)N=-N;
 vec3 alb,tr;float gl=.30,vn=0.,ao=1.;float nz=vnoise(vL.xy*6.+sd*13.),nf=vnoise(vL.xy*23.+sd*5.);
 if(ty<1.5){float m=ty<.5?11.:7.;alb=ty<.5?mix(vec3(.030,.082,.020),vec3(.060,.125,.026),fract(sd*7.13)):mix(vec3(.060,.130,.026),vec3(.100,.175,.036),fract(sd*3.7));
  // radial veins that fork twice on the way out
  float q=an*m/3.14159+sd*5.,w=fwidth(an)*m/3.14159,px=max(fwidth(r),1e-4);float a0=abs(fract(q)-.5),a1=abs(fract(q+.5+.18*sign(fract(q+.5)-.5)*0.)-.5);
  float k1=1.-smoothstep(0.,w*1.2+.045/(1.+r*2.),a0);float k2=1.-smoothstep(0.,w*1.4+.03,abs(a0-(r-.52)*.52));k2*=smoothstep(.50,.56,r);
  vn=max(k1*smoothstep(.02,.12,r),k2*.7)*(1.-smoothstep(.02,.10,px));
  alb*=(.78+.42*nz)*(.92+.16*nf);alb=mix(alb,alb*1.7+vec3(.012,.018,.004),vn*.6);
  float ed=smoothstep(.62,1.02,r+.12*(nz-.5));alb=mix(alb,vec3(.20,.125,.022),age*ed*.75);alb=mix(alb,vec3(.105,.030,.016),smoothstep(.93,1.,r)*.55);
  float sp=smoothstep(.80,.86,vnoise(vL.xy*9.+sd*37.))*age;alb=mix(alb,vec3(.075,.042,.018),sp*.8);
  tr=vec3(.085,.155,.012)*(1.-vn*.5)*(1.-.5*age);ao=mix(.72,1.,smoothstep(.0,.5,r));
  if(back||vRim>.5){alb=mix(vec3(.15,.045,.040),alb,.3);gl=.12;}
 }else{alb=mix(vec3(.42,.14,.018),vec3(.36,.24,.035),fract(sd*5.1));alb=mix(alb,vec3(.13,.052,.014),age*.7);float rb=1.-smoothstep(0.,.03+fwidth(vL.y)*1.5,abs(vL.y));alb*=(1.+.3*rb)*(.8+.4*nz);tr=alb*.4;gl=.10;if(vRim>.5)alb*=.6;}
 // drops of water: beads that roll in the dish of the leaf
 float dr=0.;vec3 Nd=N;if(ty<.5&&!back&&dist<7.){vec2 g=vL.xy*vI.w*24.,c=floor(g),h=hash22(c+sd*91.);if(h.x>.93-.10*(1.-r)&&r<.93){float R=.20+.24*fract(h.y*7.);vec2 d=(fract(g)-.5-(h-.5)*.35)/R;float l=dot(d,d);
   if(l<1.){dr=1.-smoothstep(.75,1.,l);Nd=normalize(N+vec3(d.x*.0,0.,0.)+vec3(d.x,0.,d.y)*.9);}}dr*=1.-smoothstep(3.5,7.,dist);}
 N=normalize(mix(N,Nd,dr)+vec3(nf-.5,0.,nz-.5)*.10*(1.-dr));float sh=treeSh1(vPos,vec3(0,1,0))*castShadow(vPos.xz);
 vec3 S=wSun()*sh,A=wAmb(max(N.y,0.));float nl=dot(N,uL),bl=max(-dot(V,uL),0.);vec3 H=normalize(V+uL);float nh=max(dot(N,H),0.),nv=clamp(dot(N,V),.02,1.),F=.04+.96*pow(1.-nv,5.);
 if(dr>0.)alb*=mix(1.,.55,dr);
 vec3 col=alb*(S*max(nl*.9+.1,0.)+A*ao)+tr*S*(max(-nl,0.)*.9+bl*bl*.30*smoothstep(.55,1.,r)+.06);
 float g2=mix(38.,900.,dr);col+=S*(g2+2.)*.125*pow(nh,g2)*.04*mix(gl*2.2,1.,dr);
 vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sk=wSky(R);col+=mix(sk,vec3(wL(sk)),.45)*F*mix(gl*.9,1.,dr)*ao;
 if(dr>0.)col+=S*alb*dr*1.6*pow(max(dot(normalize(vec3(Nd.x,-.4,Nd.z)),uL)*-1.,0.),2.);      // light gathered on the far side of a bead
 o=vec4(fog(sqrt(col),vPos),0.);}`;

// kind (0 petal, 1 seed head, 2 stamen) * 4 + position across (-1..1); y = position along
SRC.lilyVS = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aK;layout(location=3) in vec4 iA;layout(location=4) in vec4 iB;uniform float uLo;
out vec3 vPos;out vec3 vN;out vec2 vK;out vec4 vI;
void main(){float c=cos(iA.z),s=sin(iA.z),sc=iA.w*1.75,op=iB.z;vec3 p=aP,n=aN;float cl=1.-op;p.xz*=mix(1.,.55,cl*smoothstep(.0,.9,length(aP.xz)));p.y*=mix(1.,1.35,cl);p*=sc;
 p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z);n.xz=vec2(c*n.x-s*n.z,s*n.x+c*n.z);vec2 ct=iA.xy;float dep=max(-hgt(ct),0.);
 vec3 wv=waveHD(ct,dep)*(1.-smoothstep(140.,260.,distance(ct,uCam.xz)));if(uLo<.5)wv+=ripple(ct)+rippleSim(ct,.10)*uRK;
 vPos=vec3(ct.x,wv.x+.03,ct.y)+p+vec3(0.,dot(wv.yz,p.xz),0.);vN=n;vK=aK;vI=vec4(iB.xyz,p.y/sc);gl_Position=uVP*vec4(vPos,1.);}`;
SRC.lilyFS = `in vec3 vPos;in vec3 vN;in vec2 vK;in vec4 vI;out vec4 o;
${W.LIGHT}
void main(){vec3 N=normalize(vN),V=normalize(uCam-vPos);bool in1=dot(N,V)>0.;if(!in1)N=-N;float kd=floor(vK.x*.25+.5),x=vK.x-kd*4.,t=vK.y,ao=1.;vec3 a,tr=vec3(0.);
 if(kd<.5){bool wh=vI.x<.5;float w=fwidth(x)*4.;float vv=(sin(x*21.+sin(t*5.)*.6)*.5+.5)*(1.-smoothstep(.4,1.2,w));
  vec3 bs=wh?vec3(.60,.62,.36):vec3(.70,.60,.44),tp=wh?vec3(.80,.78,.71):vec3(.70,.21,.34);a=mix(bs,wh?tp:vec3(.80,.50,.56),smoothstep(0.,.42,t));a=mix(a,tp,smoothstep(.35,1.,t+.12*abs(x)));
  a*=mix(1.,.88,vv*(.35+.65*t));a*=in1?1.:.90;tr=a*vec3(.62,.46,.42)*(1.-.35*vv);ao=mix(.42,1.,smoothstep(0.,.55,t))*mix(.8,1.,smoothstep(.0,.35,vI.w));}
 else if(kd<1.5){vec2 q=vPos.xz*0.+vec2(x,t);a=mix(vec3(.42,.40,.06),vec3(.30,.36,.07),t);ao=.8;}
 else{a=mix(vec3(.62,.40,.05),vec3(.78,.58,.16),t);tr=a*.25;ao=mix(.45,1.,t);}
 float sh=treeSh1(vPos,vec3(0,1,0))*castShadow(vPos.xz);vec3 S=wSun()*sh;float nl=dot(N,uL),fw=pow(max(-dot(V,uL),0.),3.);
 vec3 col=a*(S*clamp(nl*.85+.15,0.,1.)*mix(.6,1.,ao)+wAmb(N.y*.6+.3)*ao)+tr*S*(max(-nl,0.)*.8+fw*.35);
 col+=S*pow(max(dot(N,normalize(V+uL)),0.),24.)*.035;col+=a*a*uNight*.018*float(kd<.5);
 o=vec4(fog(sqrt(col),vPos),0.);}`;

// water weeds: the old neon green gives way to olive tones once below the surface
SRC.weedFS = SRC.weedFS.replace('vec3 alb=vCol*mix(.75,1.12,vT);', 'vec3 alb=vCol*mix(.75,1.12,vT);alb=mix(alb,dot(alb,vec3(.3,.6,.1))*vec3(.74,.80,.42),.62*step(vPos.y,.02));');
SRC.duckFS = SRC.duckFS.replace('float sh=treeSh1', 'alb=mix(alb,dot(alb,vec3(.3,.6,.1))*vec3(.90,1.06,.40),.5)*.80;float sh=treeSh1');

function flower(lo) {
  const P = [], Nn = [], K = [], I = [], L = lo ? [[8, 1, .52, .16, .62, 0, 0, .06], [6, .74, .46, .62, .55, .5, .05, .05]] : [[8, 1.0, .50, .10, .60, 0, 0, .07], [8, .92, .50, .38, .62, .5, .025, .06], [7, .74, .44, .74, .50, .2, .05, .05]];
  const nt = lo ? 3 : 7, ns = lo ? 1 : 2, nrm = V3.norm;
  for (const [n, len, wd, tilt, curl, off, y0, r0] of L) for (let i = 0; i < n; i++) {
    const j = Math.sin(i * 12.9 + y0 * 90), a = (i + off) / n * 6.2832 + j * .07, D = [Math.cos(a), Math.sin(a)], le = len * (1 + .06 * Math.sin(i * 7.7 + n)), tl = tilt + .07 * Math.sin(i * 5.1);
    // centre line: arc that starts flat, rises, and turns out again at the tip
    const cl = t => { let r = r0, y = y0; const m = 12; for (let k = 0; k < m; k++) { const q = (k + .5) / m * t, e = tl + curl * Math.sin(q * 2.5) - .25 * q * q; r += Math.cos(e) * le * t / m; y += Math.sin(e) * le * t / m; } return [r, y]; };
    const pt = (s, t) => { const c = cl(t), w = wd * .5 * Math.pow(Math.max(t * 1.02 + .03, 0), .62) * Math.pow(Math.max(1.0 - t, 0), .46) * 1.62, x = s * w, e = tl + curl * Math.sin(t * 2.5), cup = s * s * w * (.55 - .25 * t), r = c[0] - Math.sin(e) * cup, y = c[1] + Math.cos(e) * cup; return [D[0] * r - D[1] * x, y, D[1] * r + D[0] * x]; };
    const b = P.length / 3;
    for (let k = 0; k <= nt; k++) for (let q = -ns; q <= ns; q++) { const t = Math.min(k / nt, .995), s = q / ns, p = pt(s, t), u = V3.sub(pt(Math.min(s + .2, 1.2), Math.min(t, .97)), pt(s - .2, Math.min(t, .97))), v = V3.sub(pt(s, Math.min(t + .04, .999)), pt(s, Math.max(t - .04, 0))); P.push(...p); Nn.push(...nrm(V3.cross(v, u))); K.push(s, k / nt); }
    const m = 2 * ns + 1; for (let k = 0; k < nt; k++) for (let q = 0; q < 2 * ns; q++) { const c = b + k * m + q; I.push(c, c + m, c + 1, c + 1, c + m, c + m + 1); }
  }
  const dome = (r, h, y, kd, n) => { const b = P.length / 3; P.push(0, y + h, 0); Nn.push(0, 1, 0); K.push(kd * 4, 0); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; P.push(Math.cos(a) * r, y + h * .55, Math.sin(a) * r); Nn.push(...nrm([Math.cos(a), 1.4, Math.sin(a)])); K.push(kd * 4, .6); } for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; P.push(Math.cos(a) * r * .7, y, Math.sin(a) * r * .7); Nn.push(Math.cos(a), 0, Math.sin(a)); K.push(kd * 4, 1); }
    for (let i = 0; i < n; i++) { I.push(b, b + 1 + i, b + 2 + i); const c = b + 1 + i, d = c + n + 1; I.push(c, d, c + 1, c + 1, d, d + 1); } };
  dome(lo ? .15 : .095, .10, .05, 1, lo ? 5 : 10);
  if (!lo) for (let i = 0; i < 30; i++) { const a = i / 30 * 6.2832 + .2 * Math.sin(i * 9), e = .5 + .55 * ((i * 37 % 11) / 11), c = Math.cos(a), s = Math.sin(a), l = .17 + .06 * ((i * 53 % 7) / 7), b = P.length / 3, w = .009; for (const [q, r] of [[0, .09], [1, .09 + Math.cos(e) * l]]) for (const g of [-1, 1]) { P.push(c * r - s * w * g, .06 + q * Math.sin(e) * l, s * r + c * w * g); Nn.push(c * .5, .8, s * .5); K.push(8 + g * .5, q); } I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  return { P, Nn, K, I };
}
const H = { on: false };
{ const init0 = initAquaticGL; initAquaticGL = function () {
  init0();
  const inst = n => buf(new Float32Array(n * 8), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  const pad = (rings, seg, notch, max) => {
    const a0 = notch ? .13 : 0, a1 = 6.2832 - a0, V = [], I = [], R = rings.length; for (const r of rings) for (let j = 0; j <= seg; j++) V.push(r, a0 + (a1 - a0) * j / seg, 0); if (seg > 20) for (let j = 0; j <= seg; j++) V.push(1, a0 + (a1 - a0) * j / seg, 1);
    for (let i = 0; i < R - (seg > 20 ? 0 : 1); i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; if (i) I.push(a, a + 1, b); I.push(a + 1, b + 1, b); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); attr(0, buf(new Float32Array(V)), 3); const ib = inst(max); attr(1, ib, 4, 32, 0, 1); attr(2, ib, 4, 32, 16, 1); buf(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
    return { vao, inst: ib, count: I.length, max, a: new Float32Array(max * 8), n: 0 };
  };
  const flo = (lo, max) => { const m = flower(lo), vao = gl.createVertexArray(); gl.bindVertexArray(vao); attr(0, buf(new Float32Array(m.P)), 3); attr(1, buf(new Float32Array(m.Nn)), 3); attr(2, buf(new Float32Array(m.K)), 2); const ib = inst(max); attr(3, ib, 4, 32, 0, 1); attr(4, ib, 4, 32, 16, 1); buf(new Uint16Array(m.I), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { vao, inst: ib, count: m.I.length, max, a: new Float32Array(max * 8), n: 0 }; };
  H.lily = [pad([0, .3, .55, .74, .86, .95, 1.02], 36, true, 500), pad([0, .72, 1.02], 11, true, PADMAX)];
  H.round = [pad([0, .5, .8, 1.02], 18, false, 700), pad([0, 1.02], 7, false, PADMAX)];
  H.flo = [flo(false, 160), flo(true, 600)]; H.on = true;
}; }
const put = (L, d, near, a, b, c, e, f, g, h, i) => { let M = L[d < near ? 0 : 1]; if (M.n >= M.max) M = L[1]; if (M.n >= M.max) return; const o = M.n++ * 8, A = M.a; A[o] = a; A[o + 1] = b; A[o + 2] = c; A[o + 3] = e; A[o + 4] = f; A[o + 5] = g; A[o + 6] = h; A[o + 7] = i; };
const each = fn => { for (const L of [H.lily, H.round, H.flo]) for (const M of L) fn(M); };
packPads = function (mask) {
  each(M => { M.n = 0; }); const cx = mask ? PM.cx : S.cam.pos[0], cz = mask ? PM.cz : S.cam.pos[2], cy = S.cam.pos[1], lim = S.surfD, wq = GQ.q('water'), q = wq === 'low' ? .4 : wq === 'med' ? .7 : GQ.u('water') ? 2.6 : 1, nr = mask ? 0 : 13 * q;
  if (!WO.low) for (const p of AQP.pads) {
    if (p.dens > lim) continue; let d = 0; if (mask) { if (Math.abs(p.x - cx) > PM.E + 1 || Math.abs(p.z - cz) > PM.E + 1) continue; }
    else { d = Math.hypot(p.x - cx, p.z - cz, cy); if (d > (p.typ ? 45 : 90) * (q > 1 ? 1.8 : 1) || !boxVisible(p.x - p.rad, -.5, p.z - p.rad, p.x + p.rad, .6, p.z + p.rad)) continue;
      if (p.flower && d < (q > 1 ? 150 : 80)) { const a = p.fa + p.rot; put(H.flo, d, 12 * q, p.x + Math.cos(a) * p.rad * .35, p.z + Math.sin(a) * p.rad * .35, p.rot * 1.7 + p.seed * 6, .075 + .03 * p.seed, p.fcol, p.seed, p.open, 0); } }
    put(p.typ === 0 ? H.lily : H.round, d, p.typ ? nr * .5 : nr, p.x, p.z, p.rot, p.rad, p.typ, p.seed, p.age, 0);
  }
  each(M => { if (M.n) { gl.bindBuffer(gl.ARRAY_BUFFER, M.inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, M.a, 0, M.n * 8); } });
  AQP.nLily = H.lily[0].n + H.lily[1].n; AQP.nRound = H.round[0].n + H.round[1].n; AQP.nFlower = H.flo[0].n + H.flo[1].n;
};
const drawL = (p, L) => L.forEach((M, i) => { if (!M.n) return; gl.uniform1f(p.u('uLo'), i); gl.bindVertexArray(M.vao); gl.drawElementsInstanced(gl.TRIANGLES, M.count, gl.UNSIGNED_SHORT, 0, M.n); stats.draws++; });
drawPadsPass = function (p) { gl.useProgram(p); setCommon(p); drawL(p, H.lily); drawL(p, H.round); };
{ const d0 = drawAquatic; drawAquatic = function () {
  if (WO.low || !H.on) return; const f = AQP.flower; let n = 0;
  if (S.surf && AQP.lily) { packPads(false); if (AQP.nLily + AQP.nRound) drawPadsPass(progs.pad); n = AQP.nFlower; if (n) { const p = progs.lily; gl.useProgram(p); setCommon(p); drawL(p, H.flo); } }
  H.skip = true; const pk = packPads, dp = drawPadsPass; packPads = () => { AQP.nFlower = 0; }; drawPadsPass = () => {}; try { d0(); } finally { packPads = pk; drawPadsPass = dp; AQP.nFlower = n; }   // the engine's own part: duckweed
}; }
