// 35-atmo.js — 雲夢仙途 atmosphere: light/sky palette, layered mist, cloud sea, ambient life, post-processing.
// Public API: XX.atmo (see docs/modules/atmo.md). Engine-side shader edits are marked [XX atmo] in src/engine.html.
const XX = window.XX;
if (!XX) return;
const A = XX.atmo = XX.atmo || {};
const W = XX.world || {};
const CS = W.cloudSea || { y: -12, thickness: 14 };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ configuration
const DEF = {
  enabled: true,        // master switch for the light/fog grade (false = engine's analytic sky)
  sky: 1,               // 0..1 painted-sky amount
  fog: 1.08,            // aerial-perspective density multiplier
  mist: 1.45,           // height-mist density multiplier  [visual] default morning moved toward the 'mist' preset
  mistFalloff: 20,      // metres for the height mist to thin by 1/e above the cloud top
  cloudSea: 1,          // 0 = off, 1 = on (opacity multiplier)
  seaTex: false,        // [perf] cloud-sea value noise from the baked lattice texture instead of ALU hash12 (see SEA_FS).
                        // Off by default: 17 % SLOWER on SwiftShader (the only GL measured); expected faster on real
                        // GPUs (1 texelFetch vs 4 hash12) — flip with XX.atmo.set({seaTex:true}) to A/B on hardware.
  wisps: 1.0,           // mid-height drifting mist banks, 0..1.5
  wispY: 22,            // metres above the cloud top
  post: true,           // whole post chain (36-post.js; docs/modules/post.md)
  bloom: .5,            // bloom strength (0 = off)
  bloomThresh: 1.0,     // display-space level (after exposure) from which light glows
  contact: 1,           // ambient-occlusion strength, med+ (0 disables AO, bounce and contact shadows)
  aoRadius: 2,          // metres
  contactShadow: 1,     // short screen-space shadows toward the light, high+ (0/1)
  bounce: 1,            // one-bounce colour bleeding inside the occlusion, high+ (0/1)
  grade: 1,             // colour-grade amount 0..1
  sat: 1.02,            // extra saturation multiplier
  exposure: 1,
  adapt: 1,             // eye adaptation amount 0..1
  film: true,           // filmic tone curve, with float scene targets when supported
  aa: 1, sharpen: .2,   // edge anti-aliasing / contrast-adaptive sharpening (sharpening is left to RCAS while FSR upscales)
  dof: 1,               // 0 off / 1 natural (close-ups and dialogs only) / 2 portrait
  vignette: .16,
  shafts: .68,          // sun shafts strength (high+ quality only)
  shockwave: true,       // screen-space shockwave refraction & chromatic aberration
  petals: 1, motes: 1, birds: 1, leaves: 1, fallMist: 1,   // ambient life densities 0..2
  cloud: .44,           // sky cloud cover (S.cloud)
  cycle: false,         // slow day cycle
  cycleSpeed: .25       // game hours per real minute while cycle is on
};
const cfg = A.cfg = Object.assign({}, DEF, A.cfg || null);

// ------------------------------------------------------------------ palettes (display-referred RGB)
// t = hour. zen/hor/horSun: sky + fog colours. sun: direct light (moon at night). amb: ambient. mist: height mist / cloud sea.
// fogK, mistK: density multipliers. lamp: 0..1 "lanterns should be lit". sat/warm: grade modifiers.
const K = (t, name, zen, hor, horSun, sun, amb, mist, fogK, mistK, lamp, sat) => ({ t, name, zen, hor, horSun, sun, amb, mist, fogK, mistK, lamp, sat });
const NIGHT = ['night', [.030, .055, .125], [.110, .165, .280], [.155, .210, .340], [.36, .46, .72], [.150, .205, .330], [.200, .255, .390], .9, 1.15, 1, .9];
const KEYS = [
  K(0, ...NIGHT),
  K(4.7, ...NIGHT),
  K(6.3, 'dawn', [.34, .44, .64], [.86, .70, .68], [.97, .73, .54], [.98, .64, .45], [.43, .42, .53], [.82, .72, .75], 1.15, 1.35, .55, .96),
  K(8.5, 'morning', [.37, .64, .75], [.82, .87, .82], [.99, .88, .68], [1.04, .89, .66], [.44, .54, .59], [.92, .925, .89], 1, 1, 0, 1),
  K(12.5, 'day', [.32, .58, .79], [.77, .86, .88], [.90, .90, .82], [1.0, .95, .84], [.46, .56, .63], [.87, .91, .93], .85, .8, 0, 1),
  K(15.8, 'afternoon', [.34, .57, .75], [.81, .85, .80], [.97, .87, .68], [1.04, .88, .66], [.45, .53, .60], [.88, .89, .86], .95, .9, 0, 1),
  K(17.7, 'dusk', [.31, .36, .60], [.88, .66, .56], [.98, .62, .38], [.97, .66, .47], [.40, .40, .54], [.84, .70, .68], 1.1, 1.2, .7, .94),
  K(19.3, ...NIGHT),
  K(24, ...NIGHT)
];
A.keys = KEYS;
const PRESETS = A.presets = {
  dawn: { tod: 6.35 }, morning: { tod: 8.5 }, day: { tod: 11.5 }, dusk: { tod: 17.65 }, night: { tod: 22.5 },
  mist: { tod: 7.6, fog: 1.7, mist: 2.6, wisps: 1.3, cloud: .72, bloom: .6 }
};
const PAL = A.palette = { zen: [0, 0, 0], hor: [0, 0, 0], horSun: [0, 0, 0], sun: [0, 0, 0], amb: [0, 0, 0], mist: [0, 0, 0], disk: [0, 0, 0], fogK: 1, mistK: 1, lamp: 0, sat: 1, night: 0 };
const XA4 = [CS.y, 0, .05, 0];
const l3 = (o, a, b, t) => { o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; };
function palAt(tod) {
  tod = ((tod % 24) + 24) % 24;
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].t <= tod) i++;
  const a = KEYS[i], b = KEYS[i + 1]; let t = clamp((tod - a.t) / Math.max(b.t - a.t, 1e-4), 0, 1); t = t * t * (3 - 2 * t);
  l3(PAL.zen, a.zen, b.zen, t); l3(PAL.hor, a.hor, b.hor, t); l3(PAL.horSun, a.horSun, b.horSun, t);
  l3(PAL.sun, a.sun, b.sun, t); l3(PAL.amb, a.amb, b.amb, t); l3(PAL.mist, a.mist, b.mist, t);
  PAL.fogK = a.fogK + (b.fogK - a.fogK) * t; PAL.mistK = a.mistK + (b.mistK - a.mistK) * t;
  PAL.lamp = a.lamp + (b.lamp - a.lamp) * t; PAL.sat = a.sat + (b.sat - a.sat) * t;
  return PAL;
}
// A 6-minute front independent of the day/night clock. Preserve the time preset
// as the baseline so "mist" and forest lighting still stack with the weather.
const fronts = { clear: [-.31,-.32], cloudy: [.32,.18], fog: [.12,1.3] };
const wx = { mode:'auto', clock:0, cover:0, haze:0 };
function weatherTick(dt, snap) {
  const dynamic = wx.mode === 'auto';
  if (dynamic) wx.clock = (wx.clock + dt) % 360;
  const phase = wx.clock * Math.PI / 180;
  const front = fronts[wx.mode];
  const c = dynamic ? .29*Math.sin(phase) : front[0];
  const h = dynamic ? .85*Math.pow(Math.max(0,-Math.sin(phase*2)),2)+.22*Math.sin(phase) : front[1];
  const t = snap ? 1 : 1-Math.exp(-dt*.52);
  wx.cover += (c-wx.cover)*t;
  wx.haze += (h-wx.haze)*t;
  S.cloud = clamp(cfg.cloud + wx.cover, 0, 1);
}
A.weather = function(mode, snap=false) {
  if (mode !== 'auto' && !Object.prototype.hasOwnProperty.call(fronts,mode)) return false;
  wx.mode = mode;
  weatherTick(0,snap);
  return true;
};
const SUNV = [0, 0, 0];
function gradeLight(L) {
  const p = palAt(S.tod), sy = L.sunDir[1], night = L.night || 0;
  // direct light keeps the engine's sun/moon hand-over envelope
  const k = sy > -.035 ? sst(-.05, .07, sy) : sst(-.02, -.16, sy);
  SUNV[0] = p.sun[0] * k; SUNV[1] = p.sun[1] * k; SUNV[2] = p.sun[2] * k;
  const sk = sst(-.05, .07, sy);
  PAL.disk[0] = Math.min(1, p.sun[0]) * sk; PAL.disk[1] = Math.min(1, p.sun[1] * .96) * sk; PAL.disk[2] = Math.min(1, p.sun[2] * .9) * sk;
  PAL.night = night;
  L.sun = SUNV; L.amb = p.amb; L.hor = p.hor; L.horSun = p.horSun; L.zen = p.zen; L.disk = PAL.disk; L.mist = p.mist;
  L.fogK = (L.fogK == null ? 1 : L.fogK) * cfg.fog * p.fogK;
  XA4[0] = CS.y + 3; XA4[1] = .011 * cfg.mist * p.mistK; XA4[2] = 1 / Math.max(4, cfg.mistFalloff); XA4[3] = clamp(cfg.sky, 0, 1);
  L.xa = XA4;
  const shelter = clamp(wx.cover*1.4 + wx.haze*.16,0,.68);
  for(let i=0;i<3;i++){ SUNV[i]*=1-shelter; PAL.disk[i]*=1-shelter; }
  L.fogK *= 1 + .68*wx.haze;
  XA4[1] *= 1 + wx.haze;
  // [XX route] 青冥林 mood (docs/modules/route.md §6.3): under the canopy the air thickens, the sun dims, the shade turns blue-green
  const fm = FOREST.k;
  if (fm > .002) {
    L.fogK *= 1 + .8 * fm; XA4[1] *= 1 + .6 * fm;
    SUNV[0] *= 1 - .22 * fm; SUNV[1] *= 1 - .18 * fm; SUNV[2] *= 1 - .2 * fm;
    AMBV[0] = p.amb[0] * (1 - .16 * fm); AMBV[1] = p.amb[1] * (1 + .04 * fm); AMBV[2] = p.amb[2] * (1 - .04 * fm); L.amb = AMBV;
  }
  A.lamp = p.lamp; A.night = night; A.forest = fm;
}
const AMBV = [0, 0, 0];
const FOREST = { k: 0, t: 0, acc: 1 };
function forestTick(dt) {
  const RWd = XX.route && XX.route.world; if (!RWd || !RWd.forestMask || typeof S === 'undefined' || !S.cam) return;
  FOREST.acc += dt;
  if (FOREST.acc >= .2) { FOREST.acc = 0; const c = S.cam.pos; let m = 0; try { m = RWd.forestMask(c[0], c[2]) * .6 + RWd.forestMask(c[0] + 6, c[2]) * .1 + RWd.forestMask(c[0] - 6, c[2]) * .1 + RWd.forestMask(c[0], c[2] + 6) * .1 + RWd.forestMask(c[0], c[2] - 6) * .1; } catch (e) { m = 0; } FOREST.t = m > 0 ? Math.min(1, m * 1.25) : 0; }
  FOREST.k += (FOREST.t - FOREST.k) * (1 - Math.exp(-dt * .9));
}
{
  const prev = window.XX_light;
  window.XX_light = function atmoLight(L) {
    if (typeof prev === 'function') prev(L);
    if (!cfg.enabled) { if (L.xa) L.xa[3] = 0, L.xa[1] = 0; return; }
    gradeLight(L);
  };
}
A.lamp = 0; A.night = 0;

// ------------------------------------------------------------------ API
A.set = function (o) {
  if (!o) return cfg;
  try { if ('film' in o || 'post' in o || 'enabled' in o) SF.failedHDR = false; } catch (e) { /* [fix] a transient HDR failure is retried when the player touches film/post */ }
  for (const k in o) {
    if (k === 'tod') { const h = +o.tod; if (isFinite(h)) setTod(h); continue; }
    if (!(k in DEF)) continue;
    const d = DEF[k], v = o[k];
    if (typeof d === 'boolean') cfg[k] = !!v; else if (isFinite(+v)) cfg[k] = +v;
  }
  applyCfg();
  return cfg;
};
A.get = () => Object.assign({ tod: S.tod, preset: A.current }, cfg);
A.preset = function (name) {
  const p = PRESETS[name]; if (!p) return false;
  // a preset resets the weather knobs it may touch, then applies its own
  cfg.fog = DEF.fog; cfg.mist = DEF.mist; cfg.wisps = DEF.wisps; cfg.cloud = DEF.cloud; cfg.bloom = DEF.bloom;
  A.current = name; A.set(p);
  XX.emit('atmoPreset', name);
  return true;
};
A.current = 'morning';
// [integration] the engine auto-quality (AQ.lvl 0..4, frame-time driven) lowers the effective tier too:
// lvl >= 2 drops one tier (no shafts), lvl >= 4 drops to the 'low' tier (single cloud step, one bloom level, 50 % sprites).
A.quality = () => { const q = typeof qName === 'string' ? qName : 'med'; let t = q === 'low' ? 0 : q === 'med' ? 1 : q === 'high' ? 2 : 3; try { const l = AQ.on ? AQ.lvl : 0; if (l >= 4) t = 0; else if (l >= 2) t = Math.max(0, Math.min(t, 2) - 1); } catch (e) { /* no AQ */ } return t; };
function setTod(h) {
  h = ((h % 24) + 24) % 24;
  try { if (XX.debug && XX.debug.setTod) XX.debug.setTod(h); else S.tod = h; } catch (e) { S.tod = h; }
}
function applyCfg() {
  S.cloud = clamp(cfg.cloud + wx.cover, 0, 1);
  S.todFlow = !!cfg.cycle; if (cfg.cycle) S.todSp = clamp(cfg.cycleSpeed, 0, 30);
}

// ------------------------------------------------------------------ GL resources
const G = { ok: false, sea: null, spr: null };
const FSVS = `layout(location=0) in vec2 aP;out vec2 vNdc;void main(){vNdc=aP;gl_Position=vec4(aP,1.,1.);}`;
const LIN = `float xaLin(float d){return 2.*.08*5000./(5000.08-(d*2.-1.)*4999.92);}`;

// ---- cloud sea + mid-height mist banks: one fullscreen ray/plane pass on the canvas, soft depth fade against the scene
// [perf] optional (cfg.seaTex): value noise from a baked 256x256 lattice texture (each texel holds its 4 cell corners;
// one texelFetch + the usual smoothstep mix in full precision) instead of 4 hash12 per vnoise (~60-80 vnoise per sea
// pixel). Same octaves, rotations, weights and thresholds; only the lattice values differ from hash12.
const XAVN_TEX = `uniform highp sampler2D xaNz;
float xaVN(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);vec4 h=texelFetch(xaNz,ivec2(i)&255,0);
 return mix(mix(h.x,h.y,u.x),mix(h.z,h.w,u.x),u.y);}`;
const XAVN_ALU = `float xaVN(vec2 p){return vnoise(p);}`;
const SEA_FS = `in vec2 vNdc;out vec4 o;uniform mat4 uInvVP;uniform highp sampler2D uSceneD;
uniform vec4 xaC;uniform vec4 xaD;uniform vec3 xaFwd;   // xaC: top y, thickness, opacity, quality  xaD: wisp y, wisp amount, time, -
${LIN}
@XAVN@
float xaF(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*xaVN(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s/.9375;}
float xaH(vec2 p){vec2 w=uWind.xy*xaD.z;float big=xaF(p*.0042+w*.008+1.3);float n=big*.50+xaF(p*.0125-w*.016+3.7)*.32+xaF(p*.043+w*.03+9.1)*.18;
 float h=smoothstep(.24,.74,n);return h*h*(1.6-.6*h)+.10*smoothstep(.55,.8,big);}   // [visual] puffier tops: broad banks with rounded cauliflower heads
vec3 xaHz(vec3 rd){float sw=pow(clamp(dot(normalize(rd.xz+1e-5),normalize(uSunDir.xz+1e-5))*.5+.5,0.,1.),2.5);return mix(uHor,uHorSun,sw);}
// World-space slabs. Clip against the opaque scene before marching and integrate
// front to back with Beer-Lambert transmittance. rgb is premultiplied throughout.
uniform vec2 xaWeather; // cloud cover, valley haze multiplier
float xaNoise3(vec3 p){
 float k=floor(p.y),f=fract(p.y);vec2 q=p.xz+k*vec2(37.,17.);
 return mix(xaVN(q),xaVN(q+vec2(37.,17.)),f*f*(3.-2.*f));
}
float xaDensity(vec3 p,float cover){
 float profile=smoothstep(0.,.24,p.y)*(1.-smoothstep(.58,1.,p.y));
 vec3 q=p*vec3(1.,2.1,1.);
 float n=xaNoise3(q)*.71+xaNoise3(q*2.73+7.2)*.29;
 return profile*smoothstep(.58-.34*cover,.88-.32*cover,n);
}
vec4 xaBank(vec3 rd,float ts,float base,float height,bool high,vec3 hz){
 float reach=high?1900.:390.;
 float slope=abs(rd.y)<.00001?.00001:rd.y;
 vec2 cut=(vec2(base,base+height)-uCam.y)/slope;
 float lo=max(min(cut.x,cut.y),high?1.:10.);
 float hi=min(max(cut.x,cut.y),min(ts,reach));
 if(hi<=lo)return vec4(0.);
 int count=xaC.w>2.5?12:7;
 float stride=(hi-lo)/float(count);
 float jitter=.15+.7*hash12(gl_FragCoord.xy);
 vec3 scale=vec3(high?.005:.014,1./height,high?.005:.014);
 vec3 drift=vec3(uWind.x,0.,uWind.y)*xaD.z*(high?.009:.016);
 float cover=high?xaWeather.x:clamp(.32+.22*xaWeather.y,0.,1.);
 float k=high?.021*xaWeather.x:.008*xaD.y*xaWeather.y;
 float forward=pow(max(dot(rd,uL),0.),8.);
 vec4 sum=vec4(0.);
 for(int i=0;i<12;i++){
  if(i>=count||sum.a>.975)break;
  float t=lo+(float(i)+jitter)*stride;
  vec3 p=(uCam+rd*t-vec3(0.,base,0.))*scale+drift;
  float rho=xaDensity(p,cover)*(1.-smoothstep(.65*reach,reach,t));
  if(rho<.002)continue;
  float shadow=xaDensity(p+uL*scale*(height*.32),cover);
  float light=exp(-shadow*1.9);
  vec3 col=uAmb*(.7+.42*p.y)+uSunC*light*(.44+.45*forward);
  col=mix(col,high?hz:uXAMist,high?.22:.52);
  float a=(1.-exp(-k*rho*stride))*(1.-sum.a);
  sum+=vec4(col,1.)*a;
 }
 return sum*xaC.z;
}
void main(){vec4 pf=uInvVP*vec4(vNdc,1.,1.);vec3 rd=normalize(pf.xyz/pf.w-uCam);
 float dep=texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r;
 float ts=dep>=.99999?1e6:xaLin(dep)/max(dot(rd,xaFwd),.05);
 float top=xaC.x,th=xaC.y;vec4 acc=vec4(0.);vec3 hz=xaHz(rd);
 if(uCam.y>top){
  if(rd.y<-1e-4){float t0=(top-uCam.y)/rd.y;
   if(t0<ts){float inv=1./max(-rd.y,.10);vec3 p=uCam+rd*t0;float h=xaH(p.xz);float t1=t0+(1.-h)*th*.9*inv;
    if(xaC.w>.5){p=uCam+rd*t1;h=xaH(p.xz);t1=t0+(1.-h)*th*.9*inv;p=uCam+rd*t1;h=mix(h,xaH(p.xz),.5);t1=t0+(1.-h)*th*.9*inv;}
    p=uCam+rd*t1;
    float a=1.-exp(-max(ts-t1,0.)*.11);
    float diff=.5;
    if(xaC.w>.5){float e=5.;float hx=xaH(p.xz+vec2(e,0.)),hz2=xaH(p.xz+vec2(0.,e));
     vec3 N=normalize(vec3((h-hx)*th*7.,e,(h-hz2)*th*7.));diff=clamp(dot(N,uL)*.5+.5,0.,1.);diff=mix(diff,diff*diff*(3.-2.*diff),.6);}
    float ao=mix(.40,1.,smoothstep(.0,.85,h));
    vec3 alb=mix(uXAMist,vec3(1.),.45);
    vec3 col=alb*(uAmb*mix(vec3(.84,.92,1.06),vec3(1.06),ao)*(.62+.44*ao)+uSunC*(.06+.74*diff)*ao);
    float mu=max(dot(rd,uSunDir),0.);col+=uSunC*(pow(mu,6.)*.16*h+pow(mu,2.)*.10*smoothstep(.55,1.,h))*(1.-uNight);
    col=min(col,vec3(1.04));
    float f=1.-exp(-t1*.0011);col=mix(col,mix(hz,uXAMist,.35),f);
    acc=vec4(col*a,a)*xaC.z;}}
 }else if(top-uCam.y>th*2.){ // [青州] far under the layer (the lower world): a cloud ceiling overhead + a soft haze
  vec3 hzc=mix(hz,uXAMist,.5);float A=1.-exp(-min(ts,4000.)*.0013);vec3 col=hzc;
  if(rd.y>1e-3){float tc=(top-th-uCam.y)/rd.y;if(tc<ts){vec3 p=uCam+rd*tc;float n=xaF(p.xz*.0045+uWind.xy*xaD.z*.01)*.7+xaF(p.xz*.017)*.3;
   vec3 cc=uXAMist*(uAmb*(.80+.34*n)+uSunC*(.10+.24*n));cc=mix(cc,hzc,1.-exp(-tc*.0008));
   float ca=clamp(.78+.2*n,0.,.97);col=mix(col,cc,ca);A=max(A,ca);}}
  acc=vec4(col*A,A)*xaC.z;
 }else{ // camera inside / under the layer: everything dissolves
  float a=1.-exp(-min(ts,4000.)*mix(.02,.09,clamp((top-uCam.y)/th,0.,1.)));acc=vec4(uXAMist*a,a)*xaC.z;}
 if(xaC.w>=2.&&uCam.y>top-th*2.){
  // Keep the sea behind the valley layer when looking down from the summit.
  float limit=ts;
  if(rd.y<-.0001&&uCam.y>top)limit=min(limit,(top-uCam.y)/rd.y);
  vec4 valley=xaBank(rd,limit,xaD.x-18.,104.,false,hz);
  vec4 sky=xaBank(rd,limit,top+288.,118.,true,hz);
  vec4 banks=rd.y>=0.?valley+sky*(1.-valley.a):sky+valley*(1.-sky.a);
  acc=banks+acc*(1.-banks.a);
 }else{
 // drifting mist banks on sparse planes: one low among the terraces / spire feet, one (med+) higher at hall level
 for(int k=0;k<2;k++){if(k==1&&xaC.w<.5)break;
 float y2=xaD.x+float(k)*xaD.w;float dy=y2-uCam.y;
 if(xaD.y>.01&&abs(rd.y)>1e-4&&uCam.y>top){float t2=dy/rd.y;
  if(t2>0.&&t2<ts){vec3 p=uCam+rd*t2;vec2 w=uWind.xy*xaD.z*(1.+.5*float(k));float sd2=11.+float(k)*23.;
   float n=xaF(p.xz*vec2(.0052,.0075)+w*.02+sd2)*.75+xaF(p.xz*.021-w*.01+sd2*.3)*.25;
   float cov=smoothstep(.46-.0*float(k),.76,n)*smoothstep(.0,.25,xaVN(p.xz*.0016+5.+sd2)+.10-.07*float(k));
   float a=cov*(.66-.22*float(k))*xaD.y*(1.-exp(-(ts-t2)*.035))*smoothstep(16.,64.,t2)*smoothstep(3.,20.,abs(dy))*(1.-smoothstep(700.,2600.,t2));
   a=clamp(a,0.,.85);
   vec3 col=mix(uXAMist,vec3(1.),.35)*(uAmb*1.0+uSunC*.46);col=min(col,vec3(1.03));col=mix(col,hz,1.-exp(-t2*.0012));
   if(dy<0.)acc=acc*(1.-a)+vec4(col*a,a);else acc=vec4(col*a+acc.rgb*(1.-a),a+acc.a*(1.-a));}}}
 }
 if(acc.a<.004)discard;
 o=acc;}`;

// ---- ambient sprites (stateless, animated in the vertex shader; wrap around the camera)
const SPR_VS = `layout(location=0) in vec4 iS;
uniform int xaKind;uniform vec4 xaP;uniform vec4 xaFl[4];   // xaP: time, density-fade, size mul, -
out vec2 vQ;out vec4 vC;out vec3 vW;out float vT;
uniform vec3 xaColA;uniform vec3 xaColB;
void main(){vec2 q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));vQ=q[gl_VertexID];
 float t=xaP.x;vec3 wp;vec3 lp;float al=1.;vT=iS.w;
 vec3 toC;vec3 rt;vec3 up;
 if(xaKind==0){ // petals / leaves
  vec3 box=vec3(46.,26.,46.);vec3 qq=iS.xyz*box;float sp=.55+iS.w*.7;
  qq.y-=t*sp*.62;qq.xz+=uWind.xy*t*(1.1+2.4*uWind.z)*(.55+.45*iS.w)+vec2(sin(t*.7+iS.w*40.),cos(t*.53+iS.x*30.))*.7;
  vec3 rel=mod(qq-uCam+box*.5,box)-box*.5;wp=uCam+rel;
  vec3 ed=smoothstep(vec3(0.),vec3(6.,4.,6.),box*.5-abs(rel));al=ed.x*ed.y*ed.z*smoothstep(2.,5.,length(rel));
  float a=t*(1.6+iS.w*2.2)+iS.x*50.,b=t*(1.1+iS.z*1.3)+iS.y*40.;
  vec3 ax=normalize(vec3(cos(a),sin(b)*.7,sin(a)));vec3 ay=normalize(cross(ax,vec3(sin(b),cos(b),.35)));
  float sz=(.055+.045*iS.z)*xaP.z;lp=ax*vQ.x*sz+ay*vQ.y*sz*.72;
  vec3 n=normalize(cross(ax,ay));float li=.62+.38*abs(dot(n,uL));
  vec3 c=mix(xaColA,xaColB,smoothstep(.35,.65,fract(iS.w*7.3)));vC=vec4(c*(uAmb*.95+uSunC*.62*li),al);wp+=lp;
 }else if(xaKind==1){ // spirit motes
  vec3 box=vec3(34.,13.,34.);vec3 qq=iS.xyz*box;
  qq.y+=t*(.10+.16*iS.w);qq.xz+=vec2(sin(t*.31+iS.w*30.),cos(t*.27+iS.x*20.))*1.4+uWind.xy*t*.15;
  vec3 rel=mod(qq-uCam+box*.5,box)-box*.5;wp=uCam+rel;wp.y+=2.5;
  vec3 ed=smoothstep(vec3(0.),vec3(5.,3.,5.),box*.5-abs(rel));al=ed.x*ed.y*ed.z*smoothstep(2.5,6.,length(rel));
  float tw=.5+.5*sin(t*(.8+2.2*iS.w)+iS.z*60.);al*=.25+.75*tw*tw;
  toC=normalize(uCam-wp);rt=normalize(cross(vec3(0,1,0),toC));up=cross(toC,rt);
  float sz=(.07+.08*iS.z)*xaP.z;wp+=(rt*vQ.x+up*vQ.y)*sz;
  vC=vec4(mix(xaColA,xaColB,iS.w)*(1.+.25*uNight),al);
 }else if(xaKind==2){ // distant birds
  int fi=int(iS.w*2.999);vec4 f=xaFl[fi];float R=f.w*(.75+.5*iS.y);
  float a=t*(8.5/R)*(fi==1?-1.:1.)+iS.x*.55+float(fi)*2.1+sin(t*.05+iS.z*9.)*.3;
  wp=f.xyz+vec3(cos(a)*R,(iS.z-.5)*16.+sin(t*.4+iS.x*20.)*2.,sin(a)*R*.8);
  toC=normalize(uCam-wp);rt=normalize(cross(vec3(0,1,0),toC));up=cross(toC,rt);
  float d=distance(uCam,wp);float sz=1.7*max(1.,d/260.);wp+=(rt*vQ.x+up*vQ.y)*sz;
  al=smoothstep(40.,90.,d)*.9;vC=vec4(.16,.18,.23,al);vT=sin(t*(5.5+2.*iS.y)+iS.x*40.);
 }else{ // waterfall mist puffs
  int fi=int(iS.w*3.999);vec4 f=xaFl[fi];float ph=fract(t*(.045+.03*iS.z)+iS.x);
  float s=f.w*(.75+1.15*ph)*(.7+.6*iS.y);
  wp=f.xyz+vec3((iS.y-.5)*f.w*1.5+uWind.x*ph*5.,ph*f.w*1.15+s*.25,(iS.z-.5)*f.w*1.5+uWind.y*ph*5.);
  toC=normalize(uCam-wp);rt=normalize(cross(vec3(0,1,0),toC));up=cross(toC,rt);wp+=(rt*vQ.x+up*vQ.y)*s;
  al=smoothstep(0.,.18,ph)*(1.-ph)*(f.w>0.?1.:0.);vC=vec4(mix(uXAMist,vec3(1.),.4)*(uAmb*1.0+uSunC*.45),al);
 }
 vC.a*=xaP.y;vW=wp;gl_Position=uVP*vec4(wp,1.);}`;
const SPR_FS = `in vec2 vQ;in vec4 vC;in vec3 vW;in float vT;out vec4 o;uniform int xaKind;uniform highp sampler2D uSceneD;
${LIN}
void main(){float sd=texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r;if(gl_FragCoord.z>sd)discard;
 float r2=dot(vQ,vQ);
 if(xaKind==0){ // petal: pointed ellipse with a soft notch
  float sh=r2+.35*vQ.x*vQ.x*step(0.,vQ.x)-.22*smoothstep(.25,.0,abs(vQ.y))*smoothstep(.5,1.,vQ.x);
  if(sh>1.)discard;float a=vC.a*(1.-smoothstep(.75,1.,sh));
  vec3 c=vC.rgb*(.86+.14*vQ.x);o=vec4(fog(c,vW)*a,a);
 }else if(xaKind==1){ // mote: additive glow with a bright core
  float g=exp(-r2*5.)*.75+exp(-r2*40.)*1.2;g*=1.-smoothstep(.7,1.,r2);float a=g*vC.a;
  if(a<.004)discard;o=vec4(vC.rgb*a,a*.12);
 }else if(xaKind==2){ // bird: flapping V silhouette
  float x=abs(vQ.x);float wy=x*(.55*vT)-.12*x*x*vT+.05;float d=abs(vQ.y-wy);
  float w=mix(.16,.05,x)*(1.-smoothstep(.85,1.,x));float a=(1.-smoothstep(w*.5,w,d))*vC.a;
  a=max(a,(1.-smoothstep(.0,.03,r2*vec2(1.,.5).x+vQ.y*vQ.y*3.-.0))*vC.a*.0);
  if(a<.02)discard;o=vec4(fog(vC.rgb*(uAmb+uSunC*.3),vW)*a,a);
 }else{ // mist puff, soft where it meets geometry
  if(r2>1.)discard;float a=exp(-r2*2.6)*(1.-r2)*(.6+.4*vnoise(vQ*1.6+vW.xz*.11+uTime*.1));
  a*=clamp((xaLin(sd)-xaLin(gl_FragCoord.z))/2.5,0.,1.)*.46*vC.a;
  if(a<.004)discard;o=vec4(fog(min(vC.rgb,vec3(1.02)),vW)*a,a);}
}`;

// (post-processing: src/xx/36-post.js)
function mkProg(vs, fs, name) { try { return program(vs, fs, name); } catch (e) { XX.logErr('atmo ' + name, e); return null; } }
// 256x256 RGBA8 lattice: texel (i,j) = values at corners (i,j), (i+1,j), (i,j+1), (i+1,j+1), wrapping at 256
function makeNoiseTex() {
  const N = 256, v = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  const fr = x => x - Math.floor(x);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {   // hash12, as in the engine's GLSL
    let x = fr(i * .1031), y = fr(j * .1031), z = fr(i * .1031);
    const k = x * (y + 33.33) + y * (z + 33.33) + z * (x + 33.33); x += k; y += k; z += k;
    v[j * N + i] = fr((x + y) * z);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const i1 = (i + 1) & 255, j1 = (j + 1) & 255, o = (j * N + i) * 4;
    d[o] = Math.round(v[j * N + i] * 255); d[o + 1] = Math.round(v[j * N + i1] * 255);
    d[o + 2] = Math.round(v[j1 * N + i] * 255); d[o + 3] = Math.round(v[j1 * N + i1] * 255);
  }
  return XX.makeTex(N, N, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, d, gl.NEAREST);
}

const SEEDS = { petal: 320, mote: 150, bird: 27, mist: 44 };
const SPR = { vao: {}, n: {} };
const FLOCK = new Float32Array(16), FALLS = new Float32Array(16);
function initGL() {
  G.seaA = G.sea = mkProg(FSVS, SEA_FS.replace('@XAVN@', XAVN_ALU), 'xaSea');
  try { G.nz = makeNoiseTex(); } catch (e) { G.nz = null; XX.logErr('atmo noise tex', e); }
  G.seaT = G.nz ? mkProg(FSVS, SEA_FS.replace('@XAVN@', XAVN_TEX), 'xaSeaT') : null;
  if (G.seaT) { gl.useProgram(G.seaT); gl.uniform1i(G.seaT.u('xaNz'), 7); }
  G.spr = mkProg(SPR_VS, SPR_FS, 'xaSpr');
  if (G.spr) {
    const r = XX.rng(20260711);
    for (const k in SEEDS) {
      const n = SEEDS[k], d = new Float32Array(n * 4);
      for (let i = 0; i < n * 4; i++) d[i] = r();
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      attr(0, buf(d), 4, 16, 0, 1);
      gl.bindVertexArray(null);
      SPR.vao[k] = vao; SPR.n[k] = n;
    }
  }
  gl.useProgram(null);
  // bird flocks: slow circles over the lake / peak, the maple valley and the open cloud sea
  const fl = [[-150, 92, -30, 78], [150, 104, -150, 96], [-20, 58, -330, 130], [0, 0, 0, 1]];
  for (let i = 0; i < 4; i++) FLOCK.set(fl[i], i * 4);
  // waterfall bases
  let n = 0;
  for (const wf of (W.waterfalls || [])) {
    if (n >= 4) break;
    let ip = null; try { ip = W.fallImpact && W.fallImpact(wf.id); } catch (e) { ip = null; }
    const x = ip ? ip.x : (wf.ix != null ? wf.ix : wf.x), z = ip ? ip.z : (wf.iz != null ? wf.iz : wf.z);
    let y = ip ? ip.y : (wf.base != null ? wf.base : 0);
    if (!isFinite(x) || !isFinite(z) || !isFinite(y)) continue;
    y = Math.max(y, CS.y + 2);
    FALLS.set([x, y, z, clamp((wf.width || 8) * 1.1, 6, 16)], n * 4); n++;
  }
  G.ok = true;
}

// ------------------------------------------------------------------ zone tinting for ambient life
const TINT = {
  def: { a: [1.0, .70, .82], b: [1.0, .95, .97], ma: [1.0, .90, .58], mb: [.70, 1.0, .92], motes: .55, petals: .7 },
  safe: { a: [1.0, .70, .82], b: [1.0, .95, .97], ma: [1.0, .88, .55], mb: [1.0, .96, .80], motes: .6, petals: 1 },
  scenic: { a: [1.0, .76, .86], b: [.96, 1.0, .98], ma: [.60, 1.0, .92], mb: [.86, .96, 1.0], motes: 1, petals: .8 },
  wild: { a: [.80, .92, .56], b: [1.0, .96, .90], ma: [.66, 1.0, .72], mb: [1.0, .95, .62], motes: .8, petals: .6 },
  boss: { a: [.86, .84, .92], b: [.70, .66, .80], ma: [.80, .58, 1.0], mb: [1.0, .62, .62], motes: 1, petals: .5 },
  maple: { a: [1.0, .74, .26], b: [.92, .40, .20], ma: [1.0, .82, .45], mb: [1.0, .60, .36], motes: .8, petals: 1.1 },
  bamboo: { a: [.72, .90, .52], b: [.93, 1.0, .86], ma: [.62, 1.0, .70], mb: [.86, 1.0, .92], motes: .9, petals: .7 }
};
const CUR = { a: [1, .7, .82], b: [1, .95, .97], ma: [1, .9, .58], mb: [.7, 1, .92], motes: .55, petals: .7 };
function tintTick(dt) {
  const z = XX.zone; const t = (z && (TINT[z.id] || TINT[z.kind])) || TINT.def, k = Math.min(1, dt * .8);
  for (let i = 0; i < 3; i++) {
    CUR.a[i] += (t.a[i] - CUR.a[i]) * k; CUR.b[i] += (t.b[i] - CUR.b[i]) * k;
    CUR.ma[i] += (t.ma[i] - CUR.ma[i]) * k; CUR.mb[i] += (t.mb[i] - CUR.mb[i]) * k;
  }
  CUR.motes += (t.motes - CUR.motes) * k; CUR.petals += (t.petals - CUR.petals) * k;
}

// ---- leaves shed by the coloured trees near the player (engine particles, kind 1; well under the shared cap)
const LEAF = { list: [], scanT: 0, acc: 0, live: 0 };
const LEAFCOL = { 1: [.96, .74, .24], 2: [.88, .36, .18], 3: [1.0, .78, .86] };
function leafTick(dt) {
  if (cfg.leaves <= 0 || typeof trees === 'undefined' || typeof spawnPart !== 'function') return;
  const P = S.player;
  LEAF.scanT -= dt;
  if (LEAF.scanT <= 0) {
    LEAF.scanT = 1.5; LEAF.list.length = 0;
    for (let i = 0; i < trees.length && LEAF.list.length < 24; i++) {
      const t = trees[i], c = Math.floor(t.seed || 0);
      if (!LEAFCOL[c]) continue;
      const dx = t.x - P.x, dz = t.z - P.z;
      if (dx * dx + dz * dz < 46 * 46) LEAF.list.push(t);
    }
  }
  LEAF.live = Math.max(0, LEAF.live - dt * LEAF.live / 7);
  if (!LEAF.list.length || parts.length > 2300 || LEAF.live > 110) return;
  LEAF.acc += dt * Math.min(LEAF.list.length, 8) * .55 * cfg.leaves * (A.quality() ? 1 : .5);
  let guard = 0;
  while (LEAF.acc >= 1 && guard++ < 4) {
    LEAF.acc -= 1;
    const t = LEAF.list[(Math.random() * LEAF.list.length) | 0], s = t.s || 1, c = LEAFCOL[Math.floor(t.seed)];
    const a = Math.random() * 6.283, r = (1 + Math.random() * 2.2) * s, v = .85 + Math.random() * .3;
    spawnPart(t.x + Math.cos(a) * r, t.y + (3.2 + Math.random() * 3) * s, t.z + Math.sin(a) * r,
      (Math.random() - .5) * .8, -.3 - Math.random() * .4, (Math.random() - .5) * .8,
      [c[0] * v, c[1] * v, c[2] * v], .07 + Math.random() * .05, .8, 6 + Math.random() * 3, 1);
    LEAF.live++;
  }
}

XX.tick.push(function atmoTick(dt, rawDt) {
  if (cfg.enabled && XX.state === 'play') weatherTick(dt || 0, false);
  tintTick(rawDt || dt || 0);
  forestTick(rawDt || dt || 0);
  if (XX.state === 'play' || XX.state === 'title') leafTick(dt || 0);
});

// ------------------------------------------------------------------ draw: cloud sea + sprites (canvas, after water)
const FWD = [0, 0, 1];
function drawSprites(kind, key, n, dens, size, ca, cb, arr) {
  const p = G.spr; n = Math.min(SPR.n[key], Math.round(n)); if (n <= 0) return;
  gl.uniform1i(p.u('xaKind'), kind);
  gl.uniform4f(p.u('xaP'), time, dens, size, 0);
  if (ca) { gl.uniform3fv(p.u('xaColA'), ca); gl.uniform3fv(p.u('xaColB'), cb); }
  if (arr) gl.uniform4fv(p.u('xaFl'), arr);
  gl.bindVertexArray(SPR.vao[key]); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
  if (typeof stats === 'object' && stats) stats.draws++;
}
XX.drawFxLate.push(function atmoSky(dt) {
  if (!G.ok || !cfg.enabled) return;
  const q = A.quality();
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
  const seaP = (cfg.seaTex && G.seaT) || G.seaA;
  if (seaP && cfg.cloudSea > 0) {
    const p = seaP; gl.useProgram(p); setCommon(p);
    { // camera forward = unprojected screen centre (no allocation; follows any camera override)
      const m = invVP, c = S.cam.pos, iw = 1 / (m[11] + m[15]);
      let fx = (m[8] + m[12]) * iw - c[0], fy = (m[9] + m[13]) * iw - c[1], fz = (m[10] + m[14]) * iw - c[2];
      const fl = Math.hypot(fx, fy, fz) || 1; FWD[0] = fx / fl; FWD[1] = fy / fl; FWD[2] = fz / fl;
    }
    gl.uniformMatrix4fv(p.u('uInvVP'), false, invVP);
    gl.uniform4f(p.u('xaC'), CS.y, (CS.thickness || 14) * 1.5, clamp(cfg.cloudSea, 0, 1), q);
    gl.uniform4f(p.u('xaD'), CS.y + cfg.wispY, cfg.wisps * (q ? 1 : .8) * (q < 2 ? 1 + .42*wx.haze : 1), time, 66);   // [XX route] wisp layers 66 m apart (the lower layer no longer cuts through the stairway)
    gl.uniform2f(p.u('xaWeather'), S.cloud, 1 + wx.haze);
    gl.uniform3fv(p.u('xaFwd'), FWD);
    if (p === G.seaT) XX.bindTex(G.nz);
    gl.bindVertexArray(fsVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (typeof stats === 'object' && stats) stats.draws++;
  }
  if (G.spr) {
    const p = G.spr; gl.useProgram(p); setCommon(p);
    const qs = q === 0 ? .5 : q === 1 ? .8 : 1;
    if (cfg.fallMist > 0 && FALLS[3] > 0) drawSprites(3, 'mist', SEEDS.mist * (q ? 1 : .6), clamp(cfg.fallMist, 0, 2), 1, null, null, FALLS);
    if (cfg.birds > 0) drawSprites(2, 'bird', SEEDS.bird * Math.min(1, cfg.birds), (1 - .7 * (A.night || 0)), 1, null, null, FLOCK);
    if (cfg.petals > 0) drawSprites(0, 'petal', SEEDS.petal * qs * Math.min(1, cfg.petals * CUR.petals), 1, 1, CUR.a, CUR.b, null);
    if (cfg.motes > 0) drawSprites(1, 'mote', SEEDS.mote * qs * Math.min(1, cfg.motes * CUR.motes * (1 + .6 * (A.night || 0))), .5 + .25 * (A.lamp || 0), 1, CUR.ma, CUR.mb, null);
  }
});

A.wx = wx;   // weather state for 36-post.js (light shafts)

// ------------------------------------------------------------------ boot
XX.onReady(function atmoInit() {
  try { initGL(); } catch (e) { XX.logErr('atmo init', e); }
  // softer, calmer world defaults for this art direction
  try {
    if (S.wind && S.wind.s > .45) S.wind.s = .38;
    S.aer = 1.2;
  } catch (e) { /* engine knobs missing: keep going */ }
  applyCfg();
  A.preset(PRESETS[A.current] ? A.current : 'morning');
}, 'atmoInit');
