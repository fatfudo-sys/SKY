// 33-water.js — water surface of both worlds: replaces the engine's water shader in game mode. docs/modules/water.md
// One baked tiling texture (wind-wave slopes, a caustic net, foam lace) carries all the detail the old shader computed from value noise; one flow map per
// world (rivers, canals, moored boats, docks) carries the current; the planar mirror is looked up along the tilted reflected ray and blurred by roughness.
// Everything is computed in linear light (scene encoding = sqrt, as in 06-matlib.js). XX.water = {cfg, falls, stats}.
const XX = window.XX;
if (!XX || !XW || typeof SRC === 'undefined') return;
const UN = 25, UF = 26;           // texture units, bound right before the draw (25 / 26 belong to the creature kit, which rebinds them too)
const F = v => { const t = (+v).toFixed(4); return t.replace(/0+$/, '').replace(/\.$/, '.0'); };
const W = XX.water = { cfg: { on: true, fish: true, query: true }, stats: { bakeMs: 0, flowMs: 0, refl: 0, skipped: 0 }, falls: [] };

// ------------------------------------------------------------------ baked texture: rg slope (rms .3), b caustics, a foam lace. Tiles, mipmapped.
const NT = 512, NW = 72;
const waves = (() => {
  let s = 90211; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }, L = []; let v = 0;
  for (let i = 0; i < NW; i++) {
    const k = 3 * Math.pow(26, i / (NW - 1)), an = (r() + r() + r() - 1.5) * 1.5, kx = Math.round(k * Math.cos(an)) || 1, ky = Math.round(k * Math.sin(an));
    const kk = Math.hypot(kx, ky), a = Math.pow(kk, -.36) * (.6 + .8 * r()); L.push([kx, ky, r() * 6.2832, a]); v += a * a * .5;   // a = slope amplitude
  }
  const n = .3 * Math.SQRT2 / Math.sqrt(v); for (const w of L) w[3] *= n; return L;
})();
const BAKE_FS = `in vec2 vNdc;out vec4 o;
const vec4 WV[${NW}]=vec4[${NW}](${waves.map(w => `vec4(${w.map(F).join(',')})`).join(',')});
vec2 slope(vec2 u,int n){vec2 g=vec2(0.);for(int i=0;i<n;i++){vec4 w=WV[i];g+=w.w*normalize(w.xy)*cos(6.2831853*dot(w.xy,u)+w.z);}return g;}
float wor(vec2 u,float n,out float e){vec2 q=u*n,i=floor(q),f=q-i;float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=vec2(float(x),float(y));vec2 h=hash22(mod(i+c,n)+n*1.7);float d=length(c+h-f);if(d<a){b=a;a=d;}else b=min(b,d);}e=b-a;return a;}
void main(){vec2 u=vNdc*.5+.5;
 vec2 g0=slope(u,26);vec2 g=slope(u-g0*.011,${NW});                       // pinched crests: the sample point leans with the long waves
 // caustic net (iterated warp, periodic)
 vec2 p=mod((u+g0*.03)*6.2831853,6.2831853)-250.,i=p;float c=1.;for(int n=0;n<5;n++){float t=1.7*(1.-3.5/float(n+1));i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005)));}
 c/=5.;c=1.17-pow(c,1.4);c=clamp(pow(abs(c),8.),0.,1.);
 // foam lace: thin walls between bubbles of three sizes, clumped
 vec2 q=u+g0*.02;float e1,e2,e3,e4;float a1=wor(q,9.,e1),a2=wor(q+.31,21.,e2),a3=wor(q+.63,47.,e3),a4=wor(q+.17,4.,e4);
 float lace=(1.-smoothstep(0.,.30,e1))*.42+(1.-smoothstep(0.,.34,e2))*.34+(1.-smoothstep(0.,.4,e3))*.24;
 float cl=clamp(1.05-a4*1.05,0.,1.)*.55+clamp(1.-a1,0.,1.)*.45;
 o=vec4(g*.5+.5,c,clamp(cl*.62+lace*.46-.02,0.,1.));}`;
const G = { tex: null, flow: [null, null], fm: [null, null], q: [], vis: true, qi: 0 };
function bake() {
  const t0 = performance.now(), p = program(`layout(location=0) in vec2 aP;out vec2 vNdc;void main(){vNdc=aP;gl_Position=vec4(aP,0.,1.);}`, BAKE_FS, 'waterBake'), g = gl;
  const T = g.createTexture(), lv = Math.log2(NT) + 1; g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, T); g.texStorage2D(g.TEXTURE_2D, lv, g.RGBA8, NT, NT);
  const fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, T, 0);
  g.viewport(0, 0, NT, NT); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.useProgram(p); g.bindVertexArray(fsVAO); g.drawArrays(g.TRIANGLES, 0, 3);
  g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(fb); g.deleteProgram(p); g.enable(g.DEPTH_TEST);
  g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.REPEAT);
  g.bindTexture(g.TEXTURE_2D, null); g.activeTexture(g.TEXTURE0); G.tex = T; W.tex = T; W.stats.bakeMs = +(performance.now() - t0).toFixed(1);
}
XX.onReady(bake, 'waterBake');
W.bind = p => { gl.activeTexture(gl.TEXTURE0 + UN); gl.bindTexture(gl.TEXTURE_2D, G.tex); gl.activeTexture(gl.TEXTURE0); const l = p.u('uWN'); if (l && !l._w) { l._w = 1; gl.uniform1i(l, UN); } };

// ------------------------------------------------------------------ flow maps: rg = velocity (±1 m/s), b = turbulence (0..1). world 0: mountain, box map; world 1: 青州 river strip
const PL = { ox: 1200, oz: 300 };   // plain: u = ox - x, v = z - oz
const rivZ = x => { const ss = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); }; return -4 + 5 * Math.sin(x * .03 + .5) - 40 * ss(260, 480, x) - 160 * (1 - ss(-115, -25, x)); };
const RIV_GLSL = `float qRiv(float u){return -4.+5.*sin(u*.03+.5)-40.*smoothstep(260.,480.,u)-160.*(1.-smoothstep(-115.,-25.,u));}`;
function mkFlow(w, h, d) {
  gl.activeTexture(gl.TEXTURE7); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); return t;
}
const enc = v => Math.max(0, Math.min(255, Math.round((v * .5 + .5) * 254)));
function flowMountain() {   // canals and the creek: along the capsule axes, faster in the middle
  const world = XX.world, segs = [], C = world.creek || [], T = world.town && world.town.canals;
  for (let i = 0; i < C.length - 1; i++) segs.push([C[i][0], C[i][1], C[i + 1][0], C[i + 1][1], 7, .55]);
  if (T) for (const c of T) for (let i = 0; i < c.pts.length - 1; i++) segs.push([c.pts[i][0], c.pts[i][1], c.pts[i + 1][0], c.pts[i + 1][1], c.hw + .8, .22]);
  const X0 = -214, Z0 = -380, w = 256, h = 336, st = 1.1, D = new Uint8Array(w * h * 4);
  const A = new Float64Array(w * h * 3), at = (v, o, n) => Math.max(0, Math.min(n, Math.floor((v - o) / st - .5)));
  for (const q of segs) {   // [boot] each reach touches only its own box of the map
    const dx = q[2] - q[0], dz = q[3] - q[1], l = Math.hypot(dx, dz), i1 = at(Math.max(q[0], q[2]) + q[4], X0, w - 2) + 1, j1 = at(Math.max(q[1], q[3]) + q[4], Z0, h - 2) + 1;
    for (let j = at(Math.min(q[1], q[3]) - q[4], Z0, h - 1); j <= j1; j++) for (let i = at(Math.min(q[0], q[2]) - q[4], X0, w - 1); i <= i1; i++) {
      const x = X0 + (i + .5) * st, z = Z0 + (j + .5) * st, o = (j * w + i) * 3, t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (l * l))), d = Math.hypot(x - q[0] - dx * t, z - q[1] - dz * t) / q[4];
      if (d < 1) { const k = (1 - d * d) * (1 - d * d); A[o] += dx / l * q[5] * k; A[o + 1] += dz / l * q[5] * k; A[o + 2] += k; }
    }
  }
  for (let k = 0; k < w * h; k++) {
    let fx = A[k * 3], fz = A[k * 3 + 1]; const s = A[k * 3 + 2];
    if (s > 1) { fx /= s; fz /= s; } const o = k * 4; D[o] = enc(fx); D[o + 1] = enc(fz); D[o + 3] = 255;
  }
  G.fm[0] = [X0, Z0, 1 / (w * st), 1 / (h * st)]; G.flow[0] = mkFlow(w, h, D);
}
const FW = 1024, FH = 64, FS_ = 34;   // strip: 1 m along u, 34 m across
function flowPlain() {      // the 汴河: parabolic profile, parting round moored boats and landing stages, slack and turbulent water behind them
  const D = new Uint8Array(FW * FH * 4), V = new Float32Array(FW * FH * 3), ob = [], Q = XX.qingming, A = Q && Q.QM && Q.QM.AG ? Q.QM.AG() : [];
  for (const a of A) if (!a.spd && !a.P && /big|small/.test(a.m)) { const s = a.m === 'small'; ob.push([a.x, a.z, a.yaw, s ? 1.3 : 2.6, s ? 4.1 : 8.7]); }
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
    const u = i - FW / 2 + .5, l = (j + .5) / FH * FS_ - FS_ / 2, dz = (rivZ(u + 1) - rivZ(u - 1)) * .5, c = 1 / Math.hypot(1, dz), d = Math.abs(l) * c / 11.5, o = (j * FW + i) * 3;
    const s = d < 1 ? .52 * Math.pow(1 - d * d, .7) : 0; V[o] = s * c; V[o + 1] = s * dz * c;   // (du, dv), downstream = -u
  }
  for (const [x, z, yaw, hw, hl] of ob) {
    const sn = Math.sin(yaw), cs = Math.cos(yaw), i0 = Math.max(0, Math.floor(x + FW / 2 - 30)), i1 = Math.min(FW - 1, i0 + 60);
    for (let i = i0; i <= i1; i++) for (let j = 0; j < FH; j++) {
      const u = i - FW / 2 + .5, v = (j + .5) / FH * FS_ - FS_ / 2 + rivZ(u), dx = u - x, dz = v - z, lx = dx * cs - dz * sn, lz = dx * sn + dz * cs, qx = lx / hw, qz = lz / hl, r = Math.hypot(qx, qz), o = (j * FW + i) * 3;
      const e = (r - 1) * Math.min(hw, hl) * (r > 0 ? 1 : 0); let nx = qx / hw, nz = qz / hl; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const wx = nx * cs + nz * sn, wz = -nx * sn + nz * cs, k = e < 0 ? 1 : Math.exp(-e / 1.4), f = V[o] * wx + V[o + 1] * wz;   // V is stored pointing to +u; the real current runs to -u: same tangent plane
      if (e < 0) { V[o] *= .1; V[o + 1] *= .1; } else { V[o] -= wx * f * k; V[o + 1] -= wz * f * k; const m = 1 + .35 * k * (1 - Math.abs(f) / (Math.hypot(V[o], V[o + 1]) + 1e-3)); V[o] *= Math.max(.4, Math.min(1.4, m)); }
      const L = -dx, la = Math.abs(lx * 1 + 0) / hw; if (L > 0 && L < hl + 16 && Math.abs(dz) < hw * 1.6 + L * .12) { const q = Math.exp(-Math.max(0, L - hl) / 7) * (1 - Math.min(1, Math.abs(dz) / (hw * 1.6 + L * .12))) * (la < 9 ? 1 : 0); V[o + 2] = Math.max(V[o + 2], q * .7); }
      if (e > 0 && e < 1) V[o + 2] = Math.max(V[o + 2], (1 - e) * .55);
    }
  }
  for (let i = 0; i < FW * FH; i++) { D[i * 4] = enc(V[i * 3]); D[i * 4 + 1] = enc(-V[i * 3 + 1]); D[i * 4 + 2] = Math.min(255, V[i * 3 + 2] * 255); D[i * 4 + 3] = 255; }   // world: dx = -du, downstream -u → +x; dz: -dv
  G.fm[1] = [0, 0, 1 / FW, 1 / FS_]; G.flow[1] = mkFlow(FW, FH, D);
}

// ------------------------------------------------------------------ shared GLSL: light in linear space
W.LIGHT = `
const float WS=1.72,WA=1.70;                       // XM_SUN, XM_AMB of the material library
vec3 wSun(){return uSunC*uSunC*WS;}
float wL(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 wAmb(float up){vec3 A=uAmb*uAmb,S=mix(uHor*uHor,uZen*uZen,.45+.35*up);float l=wL(A);S*=l/max(wL(S),1e-4);return WA*mix(mix(A,S,.45),vec3(l),.3)*mix(.45,1.04,up*.5+.5);}
vec3 wSky(vec3 r){vec3 c=skyBase(r);return c*c;}`;

SRC.waterVS = `layout(location=0) in vec2 aG;uniform vec2 uWC;out vec3 vPos;out vec2 vBase;
void main(){vec2 g=sign(aG)*(abs(aG)*70.+pow(abs(aG),vec2(4.))*2900.);vec2 p=uWC+g;float dep=uWO.y-hgt(p);float d=length(p-uCam.xz);
 float h=d<260.?waveHD(p,dep).x*(1.-smoothstep(140.,260.,d))+ripple(p).x:0.;vPos=vec3(p.x,h+uWO.y,p.y);vBase=p;gl_Position=uVP*vec4(vPos,1.);}`;

SRC.waterFS = `in vec3 vPos;in vec2 vBase;out vec4 o;
uniform sampler2D uSceneC;uniform sampler2D uSceneD;uniform vec2 uNF;uniform vec2 uScr;uniform float uMurk;uniform float uRefrK;uniform int uNFS;
uniform sampler2D uRefl;uniform float uReflOn;uniform float uGlint;uniform vec4 uSwim;uniform float uCaust;uniform float uCaustK;uniform vec3 uPlayer;uniform float uSurf;uniform float uPadSh;
uniform sampler2D uPM;uniform vec3 uPM0;uniform sampler2D uDW;uniform vec4 uDW0;uniform float uDuckR;uniform int uSSRSteps;
uniform sampler2D uWN;uniform sampler2D uWF2;uniform vec4 uFM;uniform sampler2D uDA;uniform sampler2D uDB;uniform vec4 uDS;uniform vec4 uDP;uniform vec3 uDC;   // dome maps of 36-sky.js: slide, (blend, forward glow, on), cloud light
uniform vec4 uFl[3];uniform vec4 uFlD[3];uniform int uNFl;      // falls: impact x,z, reach, strength · lateral axis xz, half width
uniform vec4 uFi[6];uniform int uNFi;uniform vec4 uBo[4];uniform vec4 uBoD[4];uniform int uNBo;uniform vec4 uRfI;   // fish x,z,dir,phase · boats x,z,vx,vz · half width, half length, bow dir xz · mirror height px / (2 tan), -, -, tier
// foam spots and wake trails live in a block: phones allow as few as 224 plain fragment uniform vectors
layout(std140) uniform XwB{vec4 uFS[16];vec4 uWA[32];vec4 uWB[32];};uniform int uNW;
${W.LIGHT}
${RIV_GLSL}
float hW(vec2 p){return hgt(p)-uWO.y;}   // ground above this world's water level
float padMask(vec2 p){vec2 uv=(p-uPM0.xy)/(2.*uPM0.z)+.5;if(uPadSh<.5||uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return 0.;return textureLod(uPM,uv,0.).r;}
float duckTex(vec2 p){vec2 uv=(p-uDW0.xy)/uDW0.zw;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return 0.;return textureLod(uDW,uv,0.).r;}
float linZ(float d){float z=d*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}
// wake of the player: segments keep their world-space path after the source has turned
vec2 wakeAt(vec2 p,float grain,float warp){vec2 w=vec2(0.);warp=(warp-.5)*.24;
 for(int i=0;i<32;i++){if(i>=uNW)break;vec4 a=uWA[i],b=uWB[i];vec2 ax=b.xy-a.xy;if(any(greaterThan(abs(p-(a.xy+b.xy)*.5),abs(ax)*.5+vec2(3.2))))continue;
  float l2=dot(ax,ax);if(l2<.0016)continue;float u=clamp(dot(p-a.xy,ax)/l2,0.,1.);vec2 dir=ax*inversesqrt(l2),d=p-mix(a.xy,b.xy,u);
  float age=mix(a.z,b.z,u),hw=abs(a.w),k=b.w,side=abs(dot(d,vec2(-dir.y,dir.x))),al=abs(dot(d,dir));
  float dl=side+warp-hw-age*(.22+.22*k),wd=.065+.12*hw+.038*age,fade=exp(-age*1.03)*(1.-smoothstep(2.,3.,age))*(1.-smoothstep(.035,.23,al))*k;
  float v=(1.-smoothstep(wd*.32,wd*1.7,abs(dl)))*smoothstep(.22,.65,grain),bb=(1.-smoothstep(.03,hw+.08,side))*smoothstep(.54,.82,grain)*.27;w.x=max(w.x,(v+bb)*fade);
  float lf=sin(dl*(12.-min(age,3.)*1.25))*exp(-abs(dl)*5.)*fade;if(abs(lf)>abs(w.y))w.y=lf;}
 return w;}
// near reflections that the mirror pass leaves out (grass, reeds, props): march the resolved opaque scene
vec4 waterTrace(vec3 a,vec3 ray,float range,float jit){vec4 s=uVP*vec4(a,1.),dl=uVP*vec4(ray,0.);float last=0.;
 int n=uSSRSteps>30?uSSRSteps:min(uSSRSteps,12);for(int i=1;i<=n;i++){float f=(float(i)-jit)/float(uSSRSteps),t=.05+range*f*f;vec4 c=s+dl*t;if(c.w<=uNF.x)break;vec2 uv=.5+.5*c.xy/c.w;
  if(any(lessThanEqual(uv,vec2(.001)))||any(greaterThanEqual(uv,vec2(.999))))break;
  float gap=c.w-linZ(textureLod(uSceneD,uv,0.).r);if(gap<0.){last=t;continue;}if(last==0.)break;
  float lo=last,hi=t;for(int j=0;j<4;j++){float m=.5*(lo+hi);vec4 q=s+dl*m;vec2 v=.5+.5*q.xy/q.w;float d=linZ(textureLod(uSceneD,v,0.).r);if(q.w<d)lo=m;else{hi=m;uv=v;gap=q.w-d;}}
  float th=.09+.008*c.w;vec2 e=min(uv,1.-uv);if(linZ(textureLod(uSceneD,uv+vec2(0.,2.5/uScr.y),0.).r)-c.w>.8+.05*c.w)break;   // silhouette against the sky: its resolved colour is half sky
  float cf=(1.-smoothstep(th*.3,th,gap))*smoothstep(.005,.075,min(e.x,e.y))*(1.-smoothstep(.68,1.,hi/range))*smoothstep(.05,.25,hi);
  vec4 h=textureLod(uSceneC,uv,0.);return vec4(h.rgb,cf*step(.5,h.a));}
 return vec4(0.);}
vec4 dome(sampler2D s,vec3 d,vec2 sh){d=normalize(d-vec3(sh.x,0.,sh.y)*d.y);return textureLod(s,.5+.485*d.xz/(1.+max(d.y,0.)),0.);}
vec3 skyR(vec3 r){vec3 c=skyBase(r);
 if(uDP.z>.5){vec4 d=mix(dome(uDA,r,uDS.xy),dome(uDB,r,uDS.zw),uDP.x);if(d.a>.004){vec3 v=d.rgb/d.a;v.r*=mix(.45,1.,smoothstep(.15,1.,d.a));float a=1.-dot(r,uL),ph=.86+uDP.y*(.16*exp(-a*5.)+(1.-d.a*.8)*(exp(-a*13.)+1.5*exp(-a*90.)));
   vec3 am=mix(mix(mix(uHor,uAmb,.60),uZen,.20)*.64,mix(uZen,uHor,.62)*.92+.03,v.g),cc=uDC*v.r*1.16*ph+am*(.62+.36*v.g);cc=mix(cc,c,clamp(1.-exp(-v.b*2.04),0.,.93));c=mix(c,cc,d.a*smoothstep(-.004,.03,r.y));}}
 return c*c;}
#define TX(q,T) textureLod(uWN,q,lb-log2(float(T)))   // explicit level: a third of the cost of an anisotropic fetch; what it blurs away comes back as roughness
void main(){vec2 p=vBase,dx=dFdx(p),dy=dFdy(p);ivec2 ip=ivec2(gl_FragCoord.xy);vec2 suv=gl_FragCoord.xy/uScr;
 float lF=linZ(gl_FragCoord.z),lS=linZ(texelFetch(uSceneD,ip,0).r);vec4 sc0=texelFetch(uSceneC,ip,0);float plant=1.-sc0.a;
 if(plant>.985||lS<lF-.02)discard;   // the canvas alpha of plant pixels is cleared before this draw (engine), so the occlusion query counts water only
 float terrH=hW(p);if(LOWW){vec2 q=abs(p-uWO.xz);if(max(q.x,q.y)>HALF)discard;}else if(terrH< -8.||xwWetD(p)>0.)discard;
 float dist=distance(vPos,uCam),depV=max(vPos.y-uWO.y-terrH,0.),fp=max(length(dx),length(dy)),lb=max(log2(fp*300.),-3.);vec3 V=(uCam-vPos)/dist,rd=-V;
 // ---- which water: x lake … river / canal, y pond-dark
 float town=LOWW?0.:xwTown(p),river=LOWW?smoothstep(.85,1.15,length((p-uWO.xz-vec2(-100.,214.))/vec2(78.,58.))):town;
 float still=max(town,LOWW?.35:0.);
 // ---- current
 vec2 fl=vec2(0.);float turb=0.;
 {vec2 fu;if(LOWW){float u=${F(PL.ox)}-p.x;fu=vec2(u*uFM.z+.5,(p.y-${F(PL.oz)}-qRiv(u))*uFM.w+.5);}else fu=(p-uFM.xy)*uFM.zw;
  if(fu.x>0.&&fu.y>0.&&fu.x<1.&&fu.y<1.){vec4 f=textureLod(uWF2,fu,0.);fl=(f.xy*(255./254.)*2.-1.)*uFlowK;turb=f.z;if(dot(fl,fl)<1.5e-4)fl=vec2(0.);}}
 bool run=dot(fl,fl)>0.;float t0=fract(uTime*.21),t1=fract(uTime*.21+.5),bw=abs(t0-.5)*2.;vec2 o0=fl*(t0-.5)*4.76,o1=fl*(t1-.5)*4.76;
 // ---- slopes: swell of the mesh, then baked wind waves at 26 m, 6.7 m and 1.7 m, ruffled in drifting patches
 vec3 wv=waveHD(p,-terrH),rp=ripple(p);float fd=1.-smoothstep(140.,260.,dist);
 vec2 grad=wv.yz*mix(.15,.55,fd)*(1.-.8*still)+rp.yz;
 {float rdx=uRW0.z/max(uRW0.w,1.);if(fp<rdx*6.){vec3 rs=rippleSim(p,max(rdx,fp*.5));grad+=rs.yz*uRK*1.6*(1.-smoothstep(rdx*2.,rdx*6.,fp));}}
 vec2 wd=uWind.xy,wt=vec2(-wd.y,wd.x);
 float pt=TX(p/151.-wd*uTime*.006,151.).a*.55+TX(p/47.+wt*uTime*.004+.37,47.).a*.45,gu=mix(.42,1.3,smoothstep(.34,.60,pt))*(.55+uWind.z);
 vec3 amp=mix(vec3(.036,.056,.062),mix(vec3(.022,.040,.052),vec3(.010,.021,.034),town),max(river,town))*gu;amp*=smoothstep(-.02,.35,-terrH)*.75+.25;amp.yz*=1.+turb*1.1;
 for(int i=0;i<4;i++){if(i>=uNRing)break;vec4 R=uRing[i];amp*=1.+3.*R.w*exp(-sq((distance(p,R.xy)-R.z)/2.5));}
 float churn=0.,boil=0.;vec2 cdir=vec2(0.);
 for(int i=0;i<3;i++){if(i>=uNFl)break;vec4 a=uFl[i],b=uFlD[i];vec2 d=p-a.xy;d-=b.xy*clamp(dot(d,b.xy),-b.z,b.z);float l=length(d);if(l>a.z*3.)continue;float k=exp(-l/a.z)*a.w;cdir=d/max(l,.2);
  grad+=cdir*(sin(l*3.1-uTime*5.2)*.16+sin(l*5.3-uTime*7.9+pt*9.)*.07)*k;churn=max(churn,k);boil=max(boil,(1.-smoothstep(a.z*.15,a.z*1.5,l+(pt-.5)*a.z*1.6))*a.w);}
 amp*=1.+churn*3.5;
 mat2 M=mat2(wd,wt);                                 // tile x runs down the wind
 const mat2 RB=mat2(.848,.530,-.530,.848),RC=mat2(.921,-.390,.390,.921);
 {vec2 q=p*M;                        // = transpose(M)*p
  vec2 a=TX(q/26.-vec2(uTime*.058,0.),26.).xy*2.-1.;
  vec2 qb=q*RB;vec2 fo0=(o0*M)*RB,fo1=(o1*M)*RB;vec2 ob=vec2(uTime*.115,.013*uTime);
  vec2 b=TX((qb-fo0)/6.7-ob,6.7).xy*2.-1.;if(run)b=mix(b,TX((qb-fo1)/6.7-ob+.43,6.7).xy*2.-1.,bw);
  a=a*amp.x/.3+RB*b*amp.y/.3;
  if(fp<.16){vec2 qc=q*RC;fo0=(o0*M)*RC;fo1=(o1*M)*RC;vec2 oc=vec2(uTime*.21,-.02*uTime);float kc=1.-smoothstep(.05,.16,fp);
   vec2 c=TX((qc-fo0)/1.7-oc,1.7).xy*2.-1.;if(run)c=mix(c,TX((qc-fo1)/1.7-oc+.43,1.7).xy*2.-1.,bw);else c=.7*(c+TX(qb/2.3-vec2(uTime*.15,.03*uTime)+.2,2.3).xy*2.-1.);a+=RC*c*amp.z/.3*kc;}
  grad+=M*a;}
 // slope variance the pixel can no longer resolve
 vec3 ld=log2(max(vec3(fp),1e-4)*vec3(${F(NT / 26)},${F(NT / 6.7)},${F(NT / 1.7)}));float s2=.00035+dot(amp*amp,smoothstep(1.2,6.2,ld))+.0025*(1.-still)*smoothstep(80.,400.,dist);
 vec2 wk=vec2(0.);float grain=TX(p/2.9+.2,2.9).a;if(uNW>0&&dist<62.&&depV>.025)wk=wakeAt(p,grain,pt)*(1.-smoothstep(32.,62.,dist));
 // ---- wakes of boats under way: bow lines at the Kelvin angle, turbulent trail
 float bf=0.;
 for(int i=0;i<4;i++){if(i>=uNBo)break;vec4 b=uBo[i],e=uBoD[i];float sp=length(b.zw);vec2 u=b.zw/max(sp,.01),d=p-b.xy;float al=e.y-dot(d,u),sd=abs(dot(d,vec2(-u.y,u.x)));if(al<-1.||al>52.||sd>20.)continue;
  float ar=e.x*.55+al*.30,q=sd-ar,fa=exp(-max(al,0.)/19.)*smoothstep(-1.,2.,al)*min(sp,1.6);
  float cr=exp(-q*q*(1.1/(1.+al*.05)))*fa;grad+=(vec2(-u.y,u.x)*sign(dot(d,vec2(-u.y,u.x)))*.9-u*.42)*cos(q*2.6)*cr*.17;
  float tr=(1.-smoothstep(e.x*.4,e.x*.75+al*.05,sd))*smoothstep(e.y*1.7,e.y*2.05,al)*exp(-(al-e.y*2.)/13.);turb=max(turb,tr*min(sp,1.));bf=max(bf,max(cr*smoothstep(.55,.9,cr+grain*.45),tr*.75)*min(sp,1.));}
 vec3 N=normalize(vec3(-grad.x,1.,-grad.y));float nv=clamp(dot(N,V),.012,1.);
 // ---- through the surface
 float th0=max(lS-lF,0.);vec3 rt=normalize(cross(rd,vec3(0.,1.,0.))+vec3(1e-5,0.,0.)),up=cross(rt,rd),sl=vec3(grad.x,0.,grad.y);
 vec2 of=vec2(dot(sl,rt),dot(sl,up))*.055*uRefrK*clamp(th0,0.,2.2)/(1.+lF*.07);of.x*=uScr.y/uScr.x;
 vec2 ruv=clamp(suv+of,vec2(.001),vec2(.999));float lR=linZ(textureLod(uSceneD,ruv,0.).r);if(lR<lF+.015){ruv=suv;lR=lS;}
 vec3 bed=textureLod(uSceneC,ruv,0.).rgb;bed*=bed;
 if(depV>.06)bed*=min(1.,.34*(wL(wSun())*max(uL.y,.12)+wL(wAmb(1.)))/max(wL(bed),1e-4));   // the wet gloss of the shore must not shine up through the water
 float th=max(lR-lF,0.)*dist/max(lF,.05),vd=th*max(-rd.y,0.),vd0=th0*dist/max(lF,.05)*max(-rd.y,0.);
 float sh=treeSh1(vPos,vec3(0,1,0))*castShadow(p),sunUp=smoothstep(.03,.28,uL.y);vec3 B=vPos+rd*th;
 for(int i=0;i<6;i++){if(i>=uNFi)break;vec4 f=uFi[i];float fz=.42;vec2 q=p+rd.xz/max(-rd.y,.2)*fz*.78-f.xy;if(vd<fz||dot(q,q)>.5)continue;float c=cos(f.z),s=sin(f.z);q=vec2(q.x*c+q.y*s,q.y*c-q.x*s);   // carp hanging over the bed
  q.y+=sin(q.x*7.-f.w)*.035*smoothstep(.2,-.35,q.x);float b=abs(q.y)-.062*sqrt(max(1.-sq((q.x-.02)/.24),0.));float ta=abs(q.y)-max((-.20-q.x)*.55,-.01)*step(-.36,q.x)-.004;b=min(b,q.x<-.17?ta:1.);
  bed=mix(bed,(f.w>90.?vec3(.40,.085,.02):vec3(.022,.026,.018))*(wSun()*sh*.8+wAmb(1.)),(1.-smoothstep(-.012,.014,b))*.85);}
 if(uCaust>.5&&vd>.015&&vd<4.&&sunUp>0.){
  vec3 Lw=refract(-uL,vec3(0.,1.,0.),.75);vec2 qs=B.xz-Lw.xz*vd/max(-Lw.y,.2);float bl=log2(1.+vd*3.+fp*160.);
  float ca=min(textureLod(uWN,qs/3.4+wd*uTime*.022-o0*.05,bl).b,textureLod(uWN,vec2(qs.y,-qs.x)/4.3+wt*uTime*.019+.31,bl).b);
  float occ=uSurf>.5?1.-max(padMask(qs),duckTex(qs)*.8):1.,am=smoothstep(.02,.4,vd)*exp(-vd*mix(.35,.9,river))*sunUp*sh*uCaustK*(1.-smoothstep(25.,70.,dist));
  float ri=0.;if(uRWOn>.5&&dist<24.){vec2 w=abs((qs-uRW0.xy)/uRW0.z);if(max(w.x,w.y)<.5){float e=max(uRW0.z/max(uRW0.w,1.)*1.5,.02+.045*vd),lp=rippleLap(qs,e)*uRK;ri=1./max(1.+.32*min(vd,1.3)*lp,.25)-1.;ri=ri>0.?ri/(1.+ri*.75):ri*.45;}}
  bed*=max(1.+((ca-.12)*5.2+ri*1.3)*am*occ,.3)*(1.-.45*(1.-occ)*sunUp);}
 // ---- volume: extinction per metre and the light the water itself sends back
 vec3 K=mix(vec3(.42,.170,.225),mix(vec3(1.25,.86,1.38),vec3(1.05,.72,1.05),town),river)*uMurk,av=mix(vec3(.0175,.0350,.0275),mix(vec3(.058,.066,.034),vec3(.034,.046,.028),town),river);
 if(!LOWW){float mo=1.-smoothstep(13.,17.,distance(p,vec2(-199.,-309.)));K=mix(K,vec3(1.1,.95,1.2),mo);av=mix(av,vec3(.012,.018,.014),mo);}
 K*=1.+churn*1.2;av=mix(av,vec3(.20,.25,.24),clamp(churn*.85+turb*.10,0.,.8));
 vec3 S=wSun()*sh,A=wAmb(1.),Tr=exp(-K*(th+vd*.75)),sc=av*(S*(.35+.65*max(uL.y,0.))+A);
 float edge=smoothstep(0.,.055,vd0);
 // crests held against the light glow a little
 sc+=vec3(wL(av))*vec3(.8,1.1,.85)*S*.25*pow(max(dot(rd,normalize(uL*vec3(1.,.2,1.))),0.),4.)*clamp(wv.x*2.+.3,0.,1.)*(1.-still);
 vec3 body=bed*Tr+sc*(1.-Tr);
 // ---- mirror
 float sg=sqrt(s2),Fr=.02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5));
 vec3 R=reflect(rd,N);R.y=abs(R.y)+.004;R=normalize(R);vec3 Rs=normalize(R+vec3(0.,sg*.9*(1.-R.y),0.));vec3 sky=skyR(Rs);sky=mix(sky,vec3(wL(sky)),.32);float rfA=0.;
 if(uReflOn>.5){float t=clamp(dist*.55,2.5,34.);vec4 c=uVP*vec4(vPos+vec3(R.x,-R.y,R.z)*t,1.);vec2 uv=clamp(.5+.5*c.xy/max(c.w,.05),vec2(.002),vec2(.998));
  float px=sg*2.2*t/(dist+t)*uRfI.x;vec4 rf=textureLod(uRefl,uv,clamp(log2(max(px,1.))-.2,.6,5.));if(rf.a>.004){vec3 r=rf.rgb/max(rf.a,.6);rfA=smoothstep(.03,.6,rf.a);sky=mix(sky,r*r,rfA);}}
 float sd=uSSRSteps>30?96.:48.;if(uSSRSteps>0&&dist<sd&&Fr>.05&&plant<.01){vec4 h=waterTrace(vPos+vec3(0.,.03,0.),R,uSSRSteps>30?34.:uSSRSteps>10?22.:15.,SM_IGN*.6);float w=h.a*(1.-smoothstep(sd*.542,sd,dist))*smoothstep(.05,.11,Fr)*.9;sky=mix(sky,h.rgb*h.rgb,w);rfA=max(rfA,w);}
 vec3 col=mix(body,sky,Fr);
 // ---- sun / moon: glitter from the slope distribution (Cox–Munk), each footprint-sized cell carries one facet of the unresolved waves
 if(uGlint>.5){vec3 H=normalize(V+uL);if(H.y>.05){vec2 hs=-H.xz/H.y,d=hs-grad;float cs=exp2(floor(log2(max(fp*1.6,.012))));vec2 ce=floor(p/cs);vec2 rn=hash22(ce+13.7);float tw=uTime*(1.3+2.*rn.x)+rn.y*6.283;
   vec2 fa=sqrt(-2.*log(max(rn.x,.002)))*vec2(cos(tw),sin(tw))*sg*.80*smoothstep(.003,.016,fp);float v1=s2*.36+.00012;d-=fa;float P=exp(-dot(d,d)/(2.*v1))/(6.2832*v1);
   float fr=.02+.98*pow(1.-clamp(dot(V,H),0.,1.),5.);col+=S*min(3.1416*fr*P/(4.*max(nv,.12)*sq(sq(H.y))),6.)*(1.-.8*boil);}}
 // ---- foam: a thin broken line at every edge, lace round obstacles, spill of wakes, boil under the falls
 float lap=.5+.5*sin(uTime*1.1+pt*21.),fm=0.;
 {float w=mix(.030,.085,lap)*(1.-.5*still),ln=(1.-smoothstep(w*.4,w,abs(vd0-w*1.25)))*(1.-smoothstep(.5,1.1,-terrH+vd0*0.)),ct=(1.-smoothstep(.02,.13,vd0))*smoothstep(.25,.6,depV);
  fm=max(ln*mix(.46,.18,still)*(.55+.45*lap),ct*mix(.42,.26,town));fm=max(fm,turb*.34+bf*.55);
  float cr=smoothstep(.6,1.1,wv.x/max(uWaveA*.29,.01))*smoothstep(.5,.9,uWind.z)*fd*(1.-still);fm=max(fm,cr*.4);
  for(int i=0;i<16;i++){if(i>=uNFS)break;vec4 f=uFS[i];float d=distance(p,f.xy);if(d<f.z*1.2)fm=max(fm,f.w*.55*(1.-smoothstep(f.z*.3,f.z*1.1,d+(grain-.5)*f.z*.3)));}
  if(uSwim.w>0.){float sd=distance(p,uSwim.xy);fm=max(fm,((1.-smoothstep(.02,.12,abs(sd-uSwim.z)))*.42+(1.-smoothstep(uSwim.z*.5,uSwim.z,sd))*.12)*uSwim.w);}
  fm=max(fm,wk.x*.7);fm=max(fm,boil*.86);fm*=uFoamK*(1.-smoothstep(70.,170.,dist)*(1.-step(.05,boil)));}
 if(fm>.015){vec2 fq=p-(run?o0:wd*uTime*.03),fr=p-o1;vec2 ra=vec2(0.),rb=ra;if(boil>.01){ra=cdir*t0*3.4;rb=cdir*t1*3.4;}
  float n=TX((fq-ra)/2.6,2.6).a*.6+TX((fq-ra)/.83+.3,.83).a*.4;if(run||boil>.01)n=mix(n,TX((fr-rb)/2.6+.5,2.6).a*.6+TX((fr-rb)/.83+.8,.83).a*.4,bw);
  n=clamp((n-.40)*2.1+.5,0.,1.);float c=smoothstep(1.02-fm,1.36-fm*.86,n+.12),th2=smoothstep(.95-fm,1.7-fm*.7,n+.1);
  float pd=uSurf>.5?padMask(p):0.;c*=smoothstep(.0,.02,vd0)*(1.-pd);
  vec3 fc=vec3(.60,.63,.61)*(.62+.38*th2)*(S*(.25+.75*max(dot(N,uL),0.))+mix(A,vec3(wL(A)),.55)*.92);col=mix(col,fc,c*mix(.42,.90,th2));edge=max(edge,c*.8);}
 // ---- floating plants: contact shade, duckweed in the distance
 float dwT=uSurf>.5?duckTex(p):0.;
 if(uSurf>.5){float dn=dwT*(1.-.8*(1.-smoothstep(.5,1.1,distance(p,uPlayer.xz))));
  if(dwT>.004){col*=1.-smoothstep(0.,.7,dn)*.35;col=mix(col,vec3(.080,.135,.022)*(S*max(uL.y,.1)+A)*(.7+.6*grain),dwT*smoothstep(uDuckR*.6,uDuckR,dist)*.85);}
  if(uPadSh>.5&&dist<30.){const float e=.15;col*=1.-.30*(padMask(p+vec2(e,e*.5))+padMask(p-vec2(e*.5,-e))+padMask(p-vec2(e,e*.5))+padMask(p+vec2(e*.5,-e)))*.25;}}
 // ---- the bed and the mirrored world already carry their own haze
 vec3 c=sqrt(max(col,0.));float own=clamp((1.-dot(Tr,vec3(.333)))*(1.-Fr)+Fr*(1.-rfA)+fm*.5,0.,1.);c=mix(c,fog(c,vPos),own);
 o=vec4(mix(mix(sc0.rgb,c,edge),sc0.rgb,plant),1.);}`;

// plain water for drivers that refuse the shader above (engine: waterProg)
SRC.waterLiteFS = `in vec3 vPos;in vec2 vBase;out vec4 o;
uniform sampler2D uSceneC;uniform sampler2D uSceneD;uniform vec2 uNF;uniform vec2 uScr;uniform float uMurk;
float linZ(float d){float z=d*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}
void main(){vec2 uv=gl_FragCoord.xy/uScr;float zs=linZ(texture(uSceneD,uv).r),zw=linZ(gl_FragCoord.z);if(zs<zw)discard;
 vec3 V=normalize(uCam-vPos);float dist=length(uCam-vPos);vec2 p=vPos.xz;
 vec2 g=waveHD(p,uWO.y-hgt(p)).yz*.3+ripple(p).yz+.035*vec2(sin(p.x*2.1+p.y*.9+uTime*1.3)+sin(p.x*4.7-p.y*3.1+uTime*2.1)*.6,sin(p.y*2.3-p.x*.7+uTime*1.1)+sin(p.y*5.1+p.x*2.7-uTime*1.9)*.6)*(1.-smoothstep(20.,120.,dist));
 vec3 N=normalize(vec3(-g.x,1.,-g.y));float th=max(zs-zw,0.);
 vec2 ruv=clamp(uv+N.xz*.03*min(th,1.),.001,.999);if(linZ(texture(uSceneD,ruv).r)<zw)ruv=uv;
 vec3 bed=texture(uSceneC,ruv).rgb;float k=1.-exp(-th*(.35+uMurk));
 vec3 deep=vec3(.10,.24,.23)*(.35+.65*dot(uAmb+uSunC*.5,vec3(.33)));vec3 c=mix(bed,deep,k*.85);
 vec3 R=reflect(-V,N);R.y=abs(R.y);float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);c=mix(c,skyBase(R),clamp(F,0.,.8));
 c+=uSunC*pow(max(dot(R,uL),0.),220.)*.6;c=mix(c,fog(c,vPos),k);
 o=vec4(mix(texture(uSceneC,uv).rgb,c,smoothstep(0.,.08,th)),1.);}`;

// 水面 低 of 畫質細項 (04-gq.js, engine waterP): the plain water with the outlines of the full one — where it ends, plants standing in it — and a thin line of foam at the edge
SRC.waterLowFS = SRC.waterLiteFS.replace('if(zs<zw)discard;', `vec4 sc0=texelFetch(uSceneC,ivec2(gl_FragCoord.xy),0);float plant=1.-sc0.a,terrH=hgt(vBase)-uWO.y;if(plant>.985||zs<zw-.02)discard;
 if(LOWW){vec2 q=abs(vBase-uWO.xz);if(max(q.x,q.y)>HALF)discard;}else if(terrH< -8.||xwWetD(vBase)>0.)discard;`)
  .replace('vec3 deep=vec3(.10,.24,.23)', 'vec3 deep=vec3(.10,.19,.17)').replace('c=mix(c,skyBase(R),clamp(F,0.,.8));', 'vec3 sk=skyBase(R);sk=mix(sk,vec3(dot(sk,vec3(.33))),.55)*.66;c=mix(c,sk,clamp(F,0.,.72));')   // nothing is mirrored: a muted sky stands for the banks, trees and houses that would be
  .replace('o=vec4(mix(texture(uSceneC,uv).rgb,c,smoothstep(0.,.08,th)),1.);', `float fw=.05+.02*sin(uTime*1.1+p.x*1.7+p.y*1.3),fm=(1.-smoothstep(fw*.5,fw*2.2,abs(th*max(V.y,.05)-fw)))*(1.-smoothstep(25.,70.,dist));c=mix(c,vec3(.80,.84,.82)*sqrt(clamp(dot(uAmb+uSunC*.5,vec3(.4)),.02,1.)),fm*.35);
 o=vec4(mix(mix(sc0.rgb,c,smoothstep(0.,.08,th)),sc0.rgb,plant),1.);`);

// ------------------------------------------------------------------ per-frame binding (engine: right before the water draw)
const FI = [], fiU = new Float32Array(24), boU = new Float32Array(16), boD = new Float32Array(16), flU = new Float32Array(12), flD = new Float32Array(12); let nFi = 0, nBo = 0, nFl = 0, fiT = 0;
let rflTex = null;
W.flow = w => { if (G.flow[w]) return; const t0 = performance.now(); try { w ? flowPlain() : flowMountain(); } catch (e) { XX.logErr('water:flow', e); G.flow[w] = mkFlow(1, 1, new Uint8Array([127, 127, 0, 255])); G.fm[w] = [0, 0, 1, 1]; } W.stats.flowMs = +(performance.now() - t0).toFixed(1); };
const UBB = 2, ubData = new Float32Array(320); let ub = null;   // uniform block binding 2 (46-figures.js holds 0 and 1)
window.XX_waterBind = function (p, fs, wa, wb) {
  if (!ub) { ub = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, ub); gl.bufferData(gl.UNIFORM_BUFFER, ubData.byteLength, gl.DYNAMIC_DRAW); }
  if (!p._ub) { p._ub = 1; const i = gl.getUniformBlockIndex(p, 'XwB'); if (i !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, i, UBB); }
  if (fs) { ubData.set(fs, 0); ubData.set(wa, 64); ubData.set(wb, 192); }
  gl.bindBuffer(gl.UNIFORM_BUFFER, ub); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, ubData); gl.bindBuffer(gl.UNIFORM_BUFFER, null); gl.bindBufferBase(gl.UNIFORM_BUFFER, UBB, ub);
  W.bind(p); const w = WO.low ? 1 : 0;
  if (!p._wu) { p._wu = 1; gl.uniform1i(p.u('uWF2'), UF); gl.uniform1i(p.u('uDA'), 22); gl.uniform1i(p.u('uDB'), 23); }
  if (!G.flow[w]) W.flow(w);
  gl.activeTexture(gl.TEXTURE0 + UF); gl.bindTexture(gl.TEXTURE_2D, G.flow[w]); gl.uniform4fv(p.u('uFM'), G.fm[w]);
  if (S.reflDone) {   // the mirror gets a mip chain: rough and distant water reads the small levels
    gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, RFL.ct); gl.generateMipmap(gl.TEXTURE_2D);
    if (rflTex !== RFL.ct) { rflTex = RFL.ct; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
  }
  gl.activeTexture(gl.TEXTURE0);
  const k = XX.sky && XX.sky.ok && XX.sky.wat; if (k) { gl.uniform4fv(p.u('uDS'), k.sh); gl.uniform4f(p.u('uDP'), k.p, k.fwd, 1, 0); gl.uniform3fv(p.u('uDC'), k.cl); } else gl.uniform4f(p.u('uDP'), 0, 0, 0, 0);
  gl.uniform4f(p.u('uRfI'), RFL.h / (2 * Math.tan(29 * Math.PI / 180)), 0, 0, 0);
  near(); gl.uniform1i(p.u('uNFl'), nFl); if (nFl) { gl.uniform4fv(p.u('uFl'), flU); gl.uniform4fv(p.u('uFlD'), flD); }
  gl.uniform1i(p.u('uNFi'), nFi); if (nFi) gl.uniform4fv(p.u('uFi'), fiU);
  gl.uniform1i(p.u('uNBo'), nBo); if (nBo) { gl.uniform4fv(p.u('uBo'), boU); gl.uniform4fv(p.u('uBoD'), boD); }
};
// falls, boats and fish close enough to matter
function near() {
  const c = S.cam.pos; nFl = nBo = 0;
  if (!WO.low) for (const f of W.falls) { if (nFl >= 3 || f.misty || !f.wet || Math.hypot(c[0] - f.ix, c[2] - f.iz) > 260) continue; const o = nFl++ * 4; flU[o] = f.ix; flU[o + 1] = f.iz; flU[o + 2] = f.reach; flU[o + 3] = 1; flD[o] = -f.dz; flD[o + 1] = f.dx; flD[o + 2] = f.width * .55; }
  else { const Q = XX.qingming && XX.qingming.QM, A = Q && Q.AG ? Q.AG() : null; if (A) for (const a of A) { if (nBo >= 4 || !a.boat || a.wx === undefined || Math.hypot(a.wx - c[0], a.wz - c[2]) > 95) continue; const o = nBo++ * 4, s = a.m === 'small'; boU[o] = a.wx; boU[o + 1] = a.wz; boU[o + 2] = Math.sin(a.wyaw) * a.spd; boU[o + 3] = Math.cos(a.wyaw) * a.spd; boD[o] = s ? 1.2 : 2.5; boD[o + 1] = s ? 4 : 8.5; } }
}
// a few carp near the camera: they idle, turn away from shallows and scatter from the swimmer
XX.tick.push(function waterFish(dt) {
  nFi = 0; if (!W.cfg.fish || GQ.q('water') === 'low' || GQ.l('water') >= 2) return; const c = S.cam.pos, wy = WO.o[1]; if (c[1] - wy > 16) return;
  const dep = (x, z) => wy - hAt(x, z); fiT += dt;
  for (let i = 0; i < 6; i++) {
    let f = FI[i]; if (!f || Math.hypot(f.x - c[0], f.z - c[2]) > 34) {
      FI[i] = null; if (fiT < .25) continue; fiT = 0; let ok = false; for (let k = 0; k < 3 && !ok; k++) { const a = Math.random() * 6.283, r = 4 + Math.random() * 22, x = c[0] + Math.cos(a) * r, z = c[2] + Math.sin(a) * r, d = dep(x, z); if (d > .75 && d < 2.8 && waterH(x, z) > -500) { f = FI[i] = { x, z, a: Math.random() * 6.283, v: .2, w: 0, ph: 0, red: Math.random() < .25 }; ok = true; } } if (!ok) continue; }
    f.w += (Math.random() - .5) * dt * 5; f.w *= Math.exp(-dt * 1.5); let v = .16 + .12 * Math.sin(f.ph * .21 + i);
    if (dep(f.x + Math.cos(f.a) * .9, f.z + Math.sin(f.a) * .9) < .7) f.w += dt * 9 * (i & 1 ? 1 : -1);
    const P = S.player, px = f.x - P.x, pz = f.z - P.z; if (px * px + pz * pz < 9) { v = 1.7; f.w += dt * 8 * Math.sign(Math.cos(f.a) * pz - Math.sin(f.a) * px); }
    f.v += (v - f.v) * Math.min(1, dt * 3); f.a += f.w * dt; f.ph = (f.ph + dt * (3 + f.v * 9)) % 62.83; f.x += Math.cos(f.a) * f.v * dt; f.z += Math.sin(f.a) * f.v * dt;
    const o = nFi++ * 4; fiU[o] = f.x; fiU[o + 1] = f.z; fiU[o + 2] = f.a; fiU[o + 3] = f.ph + (f.red ? 100 : 0);
  }
});

// ------------------------------------------------------------------ no mirror for water nobody sees: an occlusion query round the water draw decides (engine: WQ, waterSeen)
window.XX_waterQuery = function (on) {
  if (!W.cfg.query) { WQ.any = true; return; }
  if (on) {
    while (G.q.length && gl.getQueryParameter(G.q[0], gl.QUERY_RESULT_AVAILABLE)) { const q = G.q.shift(); WQ.any = !!gl.getQueryParameter(q, gl.QUERY_RESULT); gl.deleteQuery(q); if (WQ.any) WQ.seen = time; }
    G.open = null; if (G.q.length < 4) { G.open = gl.createQuery(); gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, G.open); }
  } else if (G.open) { gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); G.q.push(G.open); G.open = null; }
};
{ const rr = renderReflection; renderReflection = function (w, h, rect) { W.stats.refl++; rr(w, h, rect); }; }
// 青州: boxes round everything lower than the river level, so that the mirror and the water pass are clipped like in the mountain world
let LB = null;
function lowBoxes() {
  const H = WO.H; if (!H) return null; const T = 16, L = [], y = WO.y + .15;
  for (let j = 0; j < N; j += T) for (let i = 0; i < N; i += T) { let a = 1e9, b = -1, c = 1e9, d = -1; for (let q = j; q < Math.min(N, j + T + 1); q++) for (let p = i; p < Math.min(N, i + T + 1); p++) if (H[q * N + p] < y) { if (p < a) a = p; if (p > b) b = p; if (q < c) c = q; if (q > d) d = q; }
    if (b >= 0) L.push([WO.x - HALF + (a - 1) * CELL, WO.z - HALF + (c - 1) * CELL, WO.x - HALF + (b + 1) * CELL, WO.z - HALF + (d + 1) * CELL]); }
  return L;
}
{ const v0 = waterVis; waterVis = function () {
  if (!WO.low) return v0(); if (!LB) LB = lowBoxes(); if (!LB) return v0(); WVIS.rect = null; let any = false, full = false, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const m = VP, ya = WO.y - .6, yb = WO.y + .6;
  for (const b of LB) { if (!boxVisible(b[0], ya, b[1], b[2], yb, b[3])) continue; any = true; if (full) continue;
    for (let k = 0; k < 8; k++) { const x = k & 1 ? b[2] : b[0], y = k & 2 ? yb : ya, z = k & 4 ? b[3] : b[1], cw = m[3] * x + m[7] * y + m[11] * z + m[15]; if (cw < .05) { full = true; break; } const nx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / cw, ny = (m[1] * x + m[5] * y + m[9] * z + m[13]) / cw; if (nx < x0) x0 = nx; if (nx > x1) x1 = nx; if (ny < y0) y0 = ny; if (ny > y1) y1 = ny; } }
  WVIS.any = any; if (any && !full) { const P = .16; x0 = Math.max(-1, x0 - P); y0 = Math.max(-1, y0 - P); x1 = Math.min(1, x1 + P); y1 = Math.min(1, y1 + P); if (x1 > x0 && y1 > y0 && (x1 - x0) * (y1 - y0) < 3.6) { const r = WVIS.r; r[0] = x0; r[1] = y0; r[2] = x1; r[3] = y1; WVIS.rect = r; } }
  return WVIS;
}; }
// turning round to a lake: its mirror image is there from the first frame, not only once the query has answered
{ const v1 = waterVis; let was = true; waterVis = function () { const r = v1(); if (r.any && !was) WQ.seen = time; was = r.any; return r; }; }
