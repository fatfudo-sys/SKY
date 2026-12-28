// 33-waterfalls.js — every waterfall of the mountain world: torn, layered curtains lit by sun and sky, and mist cards at the foot. docs/modules/water.md
// Replaces the engine's drawWaterfall / waterfallFX and the drawing part of 30-world.js (which still finds the ledges). One instanced draw per fall.
const XX = window.XX, W = XX && XX.water;
if (!W || !W.LIGHT) return;
const VT = 23, G9 = 9.81, CY = XW_CY;     // terminal speed of falling clumps
const yAt = t => VT * VT / G9 * Math.log(Math.cosh(G9 * t / VT)), tOf = h => VT / G9 * Math.acosh(Math.exp(h * G9 / (VT * VT)));
const VS = `layout(location=0) in vec2 aUV;uniform vec4 uA;uniform vec4 uB;uniform vec4 uC;out vec3 vPos;out vec3 vU;out vec3 vN;flat out float vL;out float vSh;
// uA lip x,y,z, width · uB fall time, forward reach, dir xz · uC fade y0,y1 (cloud sea), seed, strand scale. Instances: 0 back veil, 1 core, 2 torn front
void main(){float L=float(gl_InstanceID),v=aUV.y,t=v*uB.x,x=aUV.x*2.-1.;const float VT=${VT.toFixed(1)};float q=9.81*t/VT;
 float y=VT*VT/9.81*(q>6.?q-.6931:log(cosh(q))),f=uB.y*(1.-exp(-.2*t))/(1.-exp(-.2*uB.x));
 float e=uTime-t,w=uA.w*.5*(L<.5?1.10:L<1.5?.84:1.02)*(1.+(L<1.5?.24:.42)*v);
 float sw=(sin(e*1.7+x*2.3+uC.z)+.6*sin(e*3.1-x*3.7+L*2.))*.05*v*uA.w*.5;
 f+=(L-1.)*(.22+.5*v)*min(uA.w*.25,1.2)+.30*(1.-x*x)*min(uA.w*.2,1.)*(.4+.6*v);
 vec2 d=uB.zw,r=vec2(-d.y,d.x);float s=x*w+sw;vPos=vec3(uA.x+d.x*f+r.x*s,uA.y-y,uA.z+d.y*f+r.y*s);
 vU=vec3(s,t,x);vL=L;vN=normalize(vec3(d.x,.12,d.y)+vec3(r.x,0.,r.y)*x*.7);
 vSh=treeSh1(vPos+vec3(d.x,0.,d.y)*1.6,vec3(d.x,0.,d.y));gl_Position=uVP*vec4(vPos,1.);}`;
const FS = `in vec3 vPos;in vec3 vU;in vec3 vN;flat in float vL;in float vSh;out vec4 o;uniform vec4 uA;uniform vec4 uB;uniform vec4 uC;uniform sampler2D uN2;
${W.LIGHT}
vec3 wAw(float u){vec3 a=wAmb(u);return mix(a,vec3(wL(a))*vec3(.97,1.,1.02),.65);}
// soft fbm of the sky module, read as (metres across, seconds since the lip): a parcel keeps its pattern while it falls, so every streak grows longer
// on the way down. The level comes from the pixel footprint: far away only the broad streaks are left and the sheet turns smooth, never into dashes.
#define TF(q,sx,st) textureLod(uN2,q,log2(NT*max(px*(sx),pt*(st))+1e-4))
void main(){if(vPos.y<uClipY)discard;float t=vU.y,v=t/uB.x,x=vU.z,e=uTime-t,m=vU.x/(1.+.3*v)*uC.w+uC.z*3.7+vL*5.3,NT=float(textureSize(uN2,0).x),px=fwidth(m),pt=fwidth(t);
 vec2 a=vec2(m/15.,e*.060+vL*.31);float A=TF(a,.0667,.060).g-.5,side=sign(dot(uL.xz,vec2(-uB.w,uB.z)));
 vec4 b=TF(vec2(m/3.7+.4,(e+t*.07)*.32+vL*.17),.27,.32);float B=b.g-.5+(b.a-.49)*.8,Q=TF(vec2(m/42.+.2,(e+t*.05)*.22+vL*.4),.0238,.22).g-.5,A2=TF(a+vec2(side*.03,.004),.0667,.060).g-.5;   // B filaments, Q surges
 float top=1.-smoothstep(.0,.6,t),br=smoothstep(.1,2.4,t);                    // glassy lip, then torn
 // three uneven streams leave the lip; they widen and run together
 float xx=x+(A*.9+Q*.7)*br,sg=.13+.34*sqrt(v);vec3 cx=vec3(-.54,.05,.60)+.13*sin(vec3(1.,2.3,3.7)*uC.z*2.1+1.),q=(xx-cx)/sg;q=exp(-q*q)*vec3(.80,1.,.66);float P=min(q.x+q.y+q.z,1.25);
 float ax=abs(x),n=A*(.6+1.3*br)+B*1.25*br,lim=(vL<1.5?mix(.74,1.,v):1.)-A*.45;
 float dn=vL<.5?.06+.20*br+.36*P+n*.8+Q*.5-smoothstep(.45,1.05,ax)*.55:vL<1.5?P*.92-.04+n*.75+Q*.4*br+top*.12:-.20+.42*P+Q*2.6*br+n*.8-smoothstep(.4,1.,ax)*.30;
 float al=smoothstep(.0,.80,dn);al*=(vL<.5?.58:vL<1.5?.97:.66)*(1.-smoothstep(lim-.32,lim,ax))*(1.-smoothstep(.9,1.,ax));
 al*=smoothstep(0.,.10,t+.03)*(1.-.35*smoothstep(.75,1.,v))*smoothstep(uC.x,uC.y,vPos.y);if(al<.012)discard;
 float th=clamp(dn*1.1+.2,0.,1.);vec3 V=normalize(uCam-vPos),N=normalize(vN);if(dot(N,V)<0.)N=-N;
 float sf=clamp(.80+(A-A2)*2.6+B*.95+Q*.6,.42,1.18);                           // the streams shade each other
 float wr=clamp(dot(N,uL)*.62+.38,0.,1.),fw=pow(max(dot(-V,uL),0.),4.);
 vec3 al0=mix(vec3(.27,.36,.34),vec3(.66,.685,.68),clamp(.25+br*.6+th*.25-top*.4,0.,1.))*mix(.66,1.,th);
 vec3 S=wSun()*vSh,col=al0*(S*(wr*sf*.88+fw*.55*(1.-th*.6))+wAw(N.y)*(.45+.5*sf)*(vL<.5?.72:1.));
 col+=S*pow(max(dot(normalize(V+uL),normalize(N+vec3(0.,B*.6,0.))),0.),46.)*.10*th;
 o=vec4(fog(sqrt(col),vPos),al);}`;
// mist: camera-facing cards that rise from the foot and drift with the wind; soft against the scene depth
const MVS = `uniform vec4 uA;uniform vec4 uB;uniform vec4 uM;out vec3 vPos;out vec2 vQ;out vec3 vK;out float vS;   // uA foot x,y,z, half width · uB cards at the foot, height, dir xz · uM size, lift, strength, seed
void main(){const vec2 Q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));vQ=Q[gl_VertexID];float i=float(gl_InstanceID);
 vec2 h=hash22(vec2(i*1.7+uM.w,i*.37+3.)),h2=hash22(vec2(i*2.9,uM.w+7.));bool sp=i>=uB.x;float T=(sp?.16:.115)*(.7+.6*h2.x),k=fract(uTime*T+h.x);vec2 d=uB.zw,r=vec2(-d.y,d.x);
 vec3 c;float sz;
 if(!sp){float l=(h.y*2.-1.)*uA.w*1.25;c=vec3(uA.x,uA.y,uA.z)+vec3(r.x,0.,r.y)*l+vec3(d.x,0.,d.y)*((h2.y-.35)*uA.w*.9+k*uM.y*.7);c.y+=.25*uM.x+k*k*uM.y*(.4+h2.x)*.55;sz=uM.x*(.55+.9*k)*(.7+.6*h2.y);c.xz+=uWind.xy*uWind.z*k*uM.y*.6;}
 else{float q=h.y;c=vec3(uA.x,uA.y+uB.y*(q*.55+.03-k*.10),uA.z)-vec3(d.x,0.,d.y)*(q*uB.y*.028)+vec3(r.x,0.,r.y)*(h2.y*2.-1.)*uA.w*1.05+vec3(d.x,0.,d.y)*k*uM.x*.5;sz=uM.x*(.6+.7*k)*(1.-.45*q);c.xz+=uWind.xy*uWind.z*k*uM.x*.5;}
 vec3 tc=normalize(uCam-c),rt=normalize(cross(vec3(0,1,0),tc)),up=cross(tc,rt);vPos=c+(rt*vQ.x*1.15+up*vQ.y)*sz;vS=treeSh1(c+vec3(d.x,1.,d.y)*2.,vec3(d.x,0.,d.y));
 vK=vec3(sin(3.1416*k)*(1.-.4*k)*uM.z*(sp?.75:1.),h);gl_Position=uVP*vec4(vPos,1.);}`;
const MFS = `in vec3 vPos;in vec2 vQ;in vec3 vK;in float vS;out vec4 o;uniform sampler2D uSceneD;uniform vec2 uNF;uniform vec2 uScr;uniform sampler2D uWN;uniform vec3 uLt;uniform vec3 uLa;
float lz(float d){float z=d*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}
void main(){float r=dot(vQ,vQ);if(r>1.)discard;float z=lz(gl_FragCoord.z),d=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)-z;if(d<=0.)discard;
 float n=textureLod(uWN,vQ*.10+vK.yz+vec2(0.,-uTime*.012),3.).a*.6+textureLod(uWN,vQ*.27+vK.zy-vec2(0.,uTime*.03),3.).a*.4;
 float a=(1.-r)*(1.-r)*clamp((n-.34)*2.6+.35,0.,1.)*vK.x*clamp(d/1.6,0.,1.)*clamp((z-.6)/3.,0.,1.);if(a<.004)discard;
 vec3 V=normalize(uCam-vPos);float ph=.55+.9*pow(max(dot(-V,uL),0.),5.);o=vec4(fog(sqrt(uLt*vS*ph+uLa),vPos),a);}`;

SRC.wfVS = 'void main(){gl_Position=vec4(0.);}'; SRC.wfFS = 'out vec4 o;void main(){o=vec4(0.);}';   // the engine's own fall is never drawn here: compile nothing
const G = {}; let falls = [];
XX.onReady(function waterFalls() {
  G.p = program(VS, FS, 'waterFall'); G.m = program(MVS, MFS, 'waterMist');
  const GX = 14, GY = 52, v = [], ix = []; for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) v.push(i / GX, j / GY);
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const a = j * (GX + 1) + i; ix.push(a, a + GX + 1, a + 1, a + 1, a + GX + 1, a + GX + 2); }
  G.vao = gl.createVertexArray(); gl.bindVertexArray(G.vao); attr(0, buf(new Float32Array(v)), 2); buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); G.n = ix.length;
  for (const f of XX.world.waterfalls) {
    if (f.engine) { if (XXF('noWaterfall')) continue; Object.assign(f, { dx: 1, dz: 0, x: WF.lipX, z: WF.z, top: WF.top, base: 0, ix: WF.ix, iz: WF.z, ok: true, misty: false }); }
    if (!f.ok) continue; const h = Math.max(f.top - f.base, 1);
    f.T = tOf(h); f.rx = Math.hypot(f.ix - f.x, f.iz - f.z) || 1; f.sd = falls.length * 1.37 + .6; f.reach = 1.1 + f.width * .42; f.wet = !f.misty && f.base < .5; f.sc = Math.max(1, Math.min(2.4, 6 / f.width));
    f.cy = (f.top + f.base) / 2; f.cr = h / 2 + f.width + 8; falls.push(f);
  }
  W.falls = falls;
}, 'waterFalls');
function draw(refl) {
  if (!G.p) return; const c = S.cam.pos, p = G.p; let on = false;
  for (const f of falls) {
    if (refl && f.base > 1.5 || refl && f.misty) continue; const dd = Math.hypot(c[0] - f.x, c[2] - f.z); if (dd > (f.engine ? 900 : 480) || refl && dd > 260) continue;
    if (!XX.sphereVisible((f.x + f.ix) / 2, f.cy, (f.z + f.iz) / 2, f.cr)) continue;
    if (!on) { on = true; gl.useProgram(p); setCommon(p); if (!p._n2) { p._n2 = 1; gl.uniform1i(p.u('uN2'), 21); } gl.bindVertexArray(G.vao); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
    gl.uniform4f(p.u('uA'), f.x, f.top, f.z, f.width); gl.uniform4f(p.u('uB'), f.T, f.rx, f.dx, f.dz);
    gl.uniform4f(p.u('uC'), f.misty ? CY - 16 : -1e4, f.misty ? CY + 6 : -9e3, f.sd, f.sc); gl.drawElementsInstanced(gl.TRIANGLES, G.n, gl.UNSIGNED_SHORT, 0, refl ? 2 : 3); stats.draws++;
  }
  if (on) { gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); }
}
drawWaterfall = function () { if (!WO.low) draw(CLIPY > -1e8); };
const lt = [0, 0, 0], la = [0, 0, 0];
XX.drawFxLate.push(function waterMist() {
  if (!G.m || WO.low || !S.mist) return; const c = S.cam.pos, p = G.m; let on = false;
  for (const f of falls) {
    if (f.misty) continue; const d = Math.hypot(c[0] - f.ix, c[1] - f.base - 6, c[2] - f.iz), big = f.width > 8; if (d > (big ? 420 : 170)) continue; const R = big ? 34 : 9; if (!XX.sphereVisible(f.ix, f.base + R * .6, f.iz, R * 1.3)) continue;
    if (!on) { on = true; gl.useProgram(p); setCommon(p); W.bind(p); gl.uniform2f(p.u('uNF'), .08, 5000); gl.bindVertexArray(emptyVAO); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); }
    const lv = GQ.l('water') >= 2 || GQ.q('water') === 'low' ? .5 : 1; for (let k = 0; k < 3; k++) { lt[k] = L.sun[k] * L.sun[k] * 1.72 * .42 * .8; la[k] = (L.amb[k] * L.amb[k] * .62 + .38 * (.2126 * L.amb[0] * L.amb[0] + .7152 * L.amb[1] * L.amb[1] + .0722 * L.amb[2] * L.amb[2])) * 1.7 * .60; }
    gl.uniform3fv(p.u('uLt'), lt); gl.uniform3fv(p.u('uLa'), la);
    const nf = Math.round((big ? 13 : 5) * lv), ns = Math.round((big ? 9 : 2) * lv);
    gl.uniform4f(p.u('uA'), f.ix, f.base, f.iz, f.width * .55); gl.uniform4f(p.u('uB'), nf, Math.min(f.top - f.base, 80), f.dx, f.dz); gl.uniform4f(p.u('uM'), big ? 7.5 : .9 + f.width * .42, big ? 15 : 2.2 + f.width * .5, big ? .26 : .26, f.sd);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, nf + ns); stats.draws++;
  }
  if (on) { gl.disable(gl.BLEND); gl.bindVertexArray(null); }
});
// only the thrown drops stay particles
let acc = 0, rip = 0;
waterfallFX = function (dt) {
  if (!S.mist || WO.low) return; const c = S.cam.pos;
  for (const f of falls) {
    if (!f.wet || Math.hypot(c[0] - f.ix, c[2] - f.iz) > 70) continue; acc += dt * Math.min(16, 3 + f.width) * AQ_LV[GQ.l('water')].mist;
    while (acc >= 1) { acc--; const s = (Math.random() - .5) * f.width * 1.1, a = Math.random() * 6.283, v = .6 + Math.random() * 1.9; spawnPart(f.ix - f.dz * s, f.base + .1, f.iz + f.dx * s, Math.cos(a) * v + f.dx * .8, 1.6 + Math.random() * 2.8, Math.sin(a) * v + f.dz * .8, [.62, .68, .70], .012 + Math.random() * .02, .7, .9, 2); }
    rip += dt; if (rip > .35) { rip = 0; addRipple(f.ix + f.dx * (1 + Math.random() * 3) + (Math.random() - .5) * f.width, f.iz + f.dz * (1 + Math.random() * 3) + (Math.random() - .5) * f.width, .05); }
  }
};
