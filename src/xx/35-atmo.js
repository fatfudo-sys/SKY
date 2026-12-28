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
  fog: 1,               // aerial-perspective density multiplier
  mist: 1,              // height-mist density multiplier
  mistFalloff: 15,      // metres for the height mist to thin by 1/e above the cloud top
  cloudSea: 1,          // 0 = off, 1 = on (opacity multiplier)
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
  cloudShadow: .55      // depth of the drifting cloud shadows, 0..1
};
const cfg = A.cfg = Object.assign({}, DEF, A.cfg || null);

// ------------------------------------------------------------------ palettes (display-referred RGB = sqrt of linear light)
// Keyed by the ALTITUDE OF THE SUN in degrees (XX.day), never by the clock: every hour is continuous, and so is the 24 → 0 wrap.
// Colours follow clear humid summer air: direct sun = transmittance through the air mass (white at 82°, gold at 12°, deep orange at 2°),
// blue dome + pale horizon, orange → rose → blue hour, then a moonlit night that is dark, cool and nearly neutral.
// zen/hor/horSun: sky + haze colours (hor away from the sun, horSun under it). sun: direct light. cl: light on the clouds (they keep the sun
// longer than the ground). amb: ambient. mist: height mist / cloud sea. fogK, mistK: densities. lamp 0..1. sat: grade.
const K = (alt, zen, hor, horSun, sun, cl, amb, mist, fogK, mistK, lamp, sat) => ({ alt, zen, hor, horSun, sun, cl, amb, mist, fogK, mistK, lamp, sat });
const KEYS = [
  K(-17, [.040, .056, .090], [.090, .112, .150], [.094, .116, .154], [0, 0, 0], [0, 0, 0], [.228, .254, .294], [.150, .178, .222], .85, 1.0, 1, .92),
  K(-10, [.050, .080, .150], [.130, .165, .235], [.185, .190, .240], [0, 0, 0], [0, 0, 0], [.250, .282, .338], [.185, .220, .290], .9, 1.05, 1, .93),
  K(-6, [.112, .164, .268], [.262, .306, .400], [.520, .400, .370], [0, 0, 0], [.10, .05, .06], [.315, .350, .435], [.300, .330, .420], 1.0, 1.1, .95, .96),
  K(-3, [.172, .258, .398], [.420, .425, .490], [.830, .540, .390], [0, 0, 0], [.52, .27, .21], [.395, .420, .490], [.460, .440, .500], 1.05, 1.15, .8, .98),
  K(-.6, [.200, .322, .505], [.555, .525, .550], [1.00, .640, .390], [.80, .36, .16], [1.05, .52, .30], [.415, .432, .486], [.620, .550, .550], 1.08, 1.15, .55, 1),
  K(3, [.205, .375, .630], [.660, .650, .660], [1.06, .760, .480], [1.00, .58, .29], [1.14, .74, .47], [.412, .436, .485], [.760, .690, .640], 1.05, 1.1, .25, 1),
  K(8, [.205, .415, .690], [.735, .765, .775], [1.05, .860, .620], [1.10, .77, .48], [1.18, .92, .70], [.408, .447, .500], [.840, .810, .770], 1.0, 1.05, .05, 1),
  K(16, [.190, .425, .715], [.750, .820, .850], [1.00, .910, .760], [1.16, .92, .68], [1.20, 1.04, .88], [.425, .470, .520], [.870, .880, .870], .95, .95, 0, 1),
  K(34, [.165, .415, .725], [.725, .825, .885], [.920, .920, .880], [1.14, 1.00, .83], [1.20, 1.11, 1.00], [.436, .480, .526], [.870, .905, .925], .9, .85, 0, 1),
  K(83, [.140, .395, .725], [.690, .815, .900], [.780, .860, .905], [1.08, .995, .88], [1.16, 1.12, 1.05], [.442, .488, .532], [.865, .910, .940], .85, .75, 0, 1)
];
// mornings are clearer, cooler and pinker, evenings dustier and more golden: multipliers fading in below 25°
const AM = { horSun: [1.0, .97, 1.13], sun: [1.0, .985, 1.10], cl: [1.0, .96, 1.14], hor: [1.02, 1.0, 1.05], mist: [1.02, 1.0, 1.05] };
const MOONC = [.555, .620, .710];     // moonlight at full strength (dark-adapted: slightly blue, far from saturated)
A.keys = KEYS;
const PRESETS = A.presets = {
  dawn: { tod: 5.3 }, morning: { tod: 8 }, day: { tod: 11.5 }, dusk: { tod: 18.5 }, night: { tod: 22.5 },
  mist: { tod: 7, fog: 1.9, mist: 2.6, wisps: 1.3, cloud: .72, bloom: .6 }
};
const PAL = A.palette = { zen: [0, 0, 0], hor: [0, 0, 0], horSun: [0, 0, 0], sun: [0, 0, 0], cl: [0, 0, 0], amb: [0, 0, 0], mist: [0, 0, 0], disk: [0, 0, 0], fogK: 1, mistK: 1, lamp: 0, sat: 1, night: 0, moon: 0, fwd: 1 };
const PKEYS = ['zen', 'hor', 'horSun', 'sun', 'cl', 'amb', 'mist'];
const XA4 = [CS.y, 0, .05, 0];
function palAt(alt, tod) {
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].alt <= alt) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = clamp((alt - a.alt) / (b.alt - a.alt), 0, 1);
  for (let k = 0; k < PKEYS.length; k++) { const n = PKEYS[k], o = PAL[n], u = a[n], v = b[n]; o[0] = u[0] + (v[0] - u[0]) * t; o[1] = u[1] + (v[1] - u[1]) * t; o[2] = u[2] + (v[2] - u[2]) * t; }
  PAL.fogK = a.fogK + (b.fogK - a.fogK) * t; PAL.mistK = a.mistK + (b.mistK - a.mistK) * t;
  PAL.lamp = a.lamp + (b.lamp - a.lamp) * t; PAL.sat = a.sat + (b.sat - a.sat) * t;
  const am = (1 - sst(10, 14, tod)) * sst(1.5, 3.5, tod) * (1 - sst(12, 30, alt));
  if (am > 0) for (const n in AM) { const o = PAL[n], m = AM[n]; o[0] *= 1 + (m[0] - 1) * am; o[1] *= 1 + (m[1] - 1) * am; o[2] *= 1 + (m[2] - 1) * am; }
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
const SUNV = [0, 0, 0], KDIR = [0, 1, 0], SDIR = [0, 1, 0], MDIR = [0, 1, 0];
const DAY = XX.day;
// geometry + engine defaults, called by updateLight() before the XX_light chain. Returns false = let the engine compute its analytic light.
// The key light is the sun until it is 4.7° under the horizon (its direct light is long gone, only the clouds still glow), then the moon:
// both intensities are 0 at the hand-over, so nothing jumps.
const HAND = -4.7;
A.light = function (L) {
  if (!DAY) return false;
  DAY.sunDir(S.tod, SDIR); DAY.moonDir(S.tod, MDIR);
  const alt = Math.asin(clamp(SDIR[1], -1, 1)) * 57.29578;
  L.sunDir = SDIR; L.moonDir = MDIR; L.alt = alt; L.night = 1 - sst(-9.5, -.5, alt);
  const malt = Math.asin(clamp(MDIR[1], -1, 1)) * 57.29578, ph = (1 + Math.cos(DAY.moonPhase())) / 2;
  L.moonUp = sst(-1.5, 9, malt); PAL.moon = L.moonUp * (.62 + .38 * ph) * sst(-5.2, -11, alt);
  const kd = L.keySun = alt > HAND, d = kd ? SDIR : MDIR, y = Math.max(d[1], kd ? .055 : .24), n = 1 / Math.hypot(d[0], y, d[2]);
  KDIR[0] = d[0] * n; KDIR[1] = y * n; KDIR[2] = d[2] * n; L.dir = KDIR;
  L.fogK = 1; L.xa = XA4; if (!L.mist) L.mist = PAL.mist;
  return !!cfg.enabled;
};
function gradeLight(L) {
  const p = palAt(L.alt, S.tod), night = L.night, mk = PAL.moon;
  { const up = 1 + .24 * sst(-1, 12, L.alt); p.amb[0] *= up * 1.02; p.amb[1] *= up; p.amb[2] *= up * .98; }   // light bounced back from ground, walls and leaves: with real shadows most of a street or a wood lies in shade
  // sun: its disc needs ~1° to clear the horizon; moon: stands in once twilight is over
  if (L.keySun) { const k = sst(-1.1, .9, L.alt); SUNV[0] = p.sun[0] * k; SUNV[1] = p.sun[1] * k; SUNV[2] = p.sun[2] * k; }
  else { SUNV[0] = MOONC[0] * mk; SUNV[1] = MOONC[1] * mk; SUNV[2] = MOONC[2] * mk; }
  if (mk > 0) { p.cl[0] += MOONC[0] * mk * .5; p.cl[1] += MOONC[1] * mk * .5; p.cl[2] += MOONC[2] * mk * .5; }   // moonlit clouds: a stop and a half above the sky, not white
  PAL.fwd = L.keySun ? sst(HAND, -2, L.alt) : sst(0, .4, mk);     // directional cloud glow fades out before the key light changes places
  const dk = sst(-1.3, -.2, L.alt), lo = 1 - sst(2, 14, L.alt);
  PAL.disk[0] = dk; PAL.disk[1] = dk * (1 - .46 * lo); PAL.disk[2] = dk * (1 - .80 * lo);
  PAL.night = night;
  L.sun = SUNV; L.amb = p.amb; L.hor = p.hor; L.horSun = p.horSun; L.zen = p.zen; L.disk = PAL.disk; L.mist = p.mist; L.morn = mk;
  L.fogK = (L.fogK == null ? 1 : L.fogK) * cfg.fog * p.fogK * .40;
  XA4[0] = CS.y + 2; XA4[1] = .0082 * cfg.mist * p.mistK; XA4[2] = 1 / Math.max(4, cfg.mistFalloff); XA4[3] = 1;
  L.xa = XA4;
  const shelter = clamp(wx.cover*1.4 + wx.haze*.16,0,.62);     // an overcast front: less direct light, greyer and slightly brighter shade
  for(let i=0;i<3;i++){ SUNV[i]*=1-shelter; PAL.disk[i]*=1-shelter; }
  if (shelter > 0) { const g = shelter * .55, a = p.amb, m = (a[0] + a[1] + a[2]) / 3 * (1 + .12 * (1 - night)); a[0] += (m - a[0]) * g; a[1] += (m * 1.02 - a[1]) * g; a[2] += (m * 1.06 - a[2]) * g;
    const gz = shelter * .5, z = p.zen, h = p.hor; for (let i = 0; i < 3; i++) z[i] += (h[i] * .80 - z[i]) * gz; }
  L.fogK *= 1 + .9*wx.haze;
  XA4[1] *= 1 + wx.haze;
  // [XX route] 青冥林 mood (docs/modules/route.md §6.3): under the canopy the air thickens, the sun dims, the shade turns green
  const fm = FOREST.k;
  if (fm > .002) {
    L.fogK *= 1 + 4.2 * fm; XA4[1] *= 1 + .35 * fm;
    SUNV[0] *= 1 - .06 * fm; SUNV[1] *= 1 - .03 * fm; SUNV[2] *= 1 - .10 * fm;
    const up = 1 + (.62 - .08 * night) * fm;   // leaves scatter light downwards; at night the eye adapts
    AMBV[0] = p.amb[0] * up * (1 - .05 * fm); AMBV[1] = p.amb[1] * up * (1 + .05 * fm); AMBV[2] = p.amb[2] * up * (1 - .10 * fm); L.amb = AMBV;
  }
  A.lamp = p.lamp; A.night = night; A.forest = fm;
}
const AMBV = [0, 0, 0];
const FOREST = { k: 0, t: 0, acc: 1, x: 1e9, z: 0, snap: 1 };
function forestTick(dt) {
  const RWd = XX.route && XX.route.world; if (!RWd || !RWd.forestMask || typeof S === 'undefined' || !S.cam) return;
  FOREST.acc += dt;
  if (FOREST.acc >= .2) { FOREST.acc = 0; const c = S.cam.pos; let m = 0; try { m = RWd.forestMask(c[0], c[2]) * .6 + RWd.forestMask(c[0] + 6, c[2]) * .1 + RWd.forestMask(c[0] - 6, c[2]) * .1 + RWd.forestMask(c[0], c[2] + 6) * .1 + RWd.forestMask(c[0], c[2] - 6) * .1; } catch (e) { m = 0; } FOREST.t = m > 0 ? Math.min(1, m * 1.25) : 0; }
  { const c = S.cam.pos, dx = c[0] - FOREST.x, dz = c[2] - FOREST.z; FOREST.x = c[0]; FOREST.z = c[2]; if (dx * dx + dz * dz > 1600) { FOREST.acc = 1; FOREST.snap = 1; return; } }   // teleport: no fade
  if (FOREST.snap && FOREST.acc < .2) { FOREST.snap = 0; FOREST.k = FOREST.t; }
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
A.get = () => Object.assign({ tod: S.tod, preset: A.current, mode: A.timeMode() }, cfg);
A.preset = function (name) {
  const p = PRESETS[name]; if (!p) return false;
  // a preset resets the weather knobs it may touch, then applies its own
  cfg.fog = DEF.fog; cfg.mist = DEF.mist; cfg.wisps = DEF.wisps; cfg.cloud = DEF.cloud; cfg.bloom = DEF.bloom;
  A.current = name; A.set(p);      // the hour moves (offline) and time keeps running; A.timeMode(name) also holds it
  XX.emit('atmoPreset', name);
  return true;
};
A.current = 'flow';
// 時辰 setting: 'flow' = the running clock (XX.day), otherwise a preset whose hour is held for this player
A.timeMode = function (name) {
  if (name === undefined) return DAY && DAY.held ? A.current : 'flow';
  if (name !== 'flow') { if (!PRESETS[name]) return false; if (DAY) DAY.hold(true); return A.preset(name); }
  cfg.fog = DEF.fog; cfg.mist = DEF.mist; cfg.wisps = DEF.wisps; cfg.cloud = DEF.cloud; cfg.bloom = DEF.bloom; applyCfg();
  A.current = 'flow'; if (DAY) DAY.hold(false); XX.emit('atmoPreset', 'flow'); return true;
};
// [integration] the engine auto-quality (AQ.lvl 0..4, frame-time driven) lowers the effective tier too:
// lvl >= 2 drops one tier (no shafts), lvl >= 4 drops to the 'low' tier (single cloud step, one bloom level, 50 % sprites).
A.quality = g => { const q = g ? GQ.q(g) : typeof qName === 'string' ? qName : 'med';      // g: a group of 畫質細項 (04-gq.js)
  let t = q === 'low' ? 0 : q === 'med' ? 1 : q === 'high' ? 2 : 3; try { const l = AQ.on ? g ? GQ.l(g) : AQ.lvl : 0; if (l >= 4) t = 0; else if (l >= 2) t = Math.max(0, Math.min(t, 2) - 1); } catch (e) { /* no AQ */ } return t; };
function setTod(h) { if (DAY) { DAY.set(h); return; } S.tod = ((h % 24) + 24) % 24; }
function applyCfg() {
  S.cloud = clamp(cfg.cloud + wx.cover, 0, 1);
}

// ------------------------------------------------------------------ GL resources
const G = { ok: false, sea: null, spr: null };
const FSVS = `layout(location=0) in vec2 aP;out vec2 vNdc;void main(){vNdc=aP;gl_Position=vec4(aP,1.,1.);}`;
const LIN = `float xaLin(float d){return 2.*.08*5000./(5000.08-(d*2.-1.)*4999.92);}`;

// ---- cloud sea + drifting mist banks: one fullscreen pass on the canvas, depth-tested in the shader against the scene.
// The sea is a stratocumulus deck seen from above: a relief surface marched in the baked cloud noise of 36-sky.js (unit 21), lit like a thick
// scattering medium (wrapped diffuse, self-shadow towards the sun, sky light in the hollows, forward glow), hazy between the billows and
// dissolving into the horizon colour. The mist between the spires is a thin ray-marched slab of the 3-D noise (unit 20).
const SEA_FS = `in vec2 vNdc;out vec4 o;uniform mat4 uInvVP;uniform highp sampler2D uSceneD;uniform highp sampler3D xsN3;uniform sampler2D xsN2;uniform sampler2D xsCov;uniform vec4 xaS;
uniform vec4 xaC;uniform vec4 xaD;uniform vec3 xaFwd;uniform vec3 xaCl;uniform vec4 xaG;   // xaS: shadows of the cumulus on the deck (offset xz, strength, cover)  xaC: top y, thickness, opacity, quality  xaD: wisp y, wisp amount, time, layer gap
uniform vec2 xaWeather; // cloud cover, valley haze multiplier      xaG: radians per pixel, -, -, -      xaCl: light on the clouds
${LIN}
vec3 xaHz(vec3 rd){return skyHz(normalize(rd.xz+1e-5));}
// relief 0..1 of the deck: cells ~150 m, billows ~45 m, long swells; lod from the pixel footprint so it never shimmers
float xaH(vec2 p,float lod){vec2 w=uWind.xy*xaD.z;
 float big=textureLod(xsN2,p*.00017+w*.00010+.21,0.).g;
 float a=textureLod(xsN2,p*.00058-w*.0008,lod).r,b=textureLod(xsN2,mat2(.80,.60,-.60,.80)*p*.0019-w*.0013+.37,lod+1.7).r;
 float h=a*.74+b*.26;return clamp(h*(.55+.62*smoothstep(.25,.80,big))+.20*(big-.5),0.,1.);}
float xaBankD(vec3 q,float cover,float lod){float u=q.y;float prof=smoothstep(0.,.22,u)*(1.-smoothstep(.45,1.,u));if(prof<=.001)return 0.;
 float n=textureLod(xsN3,q*vec3(.42,.30,.42),max(lod-1.7,0.)).r*.70+textureLod(xsN3,q*vec3(1.35,.8,1.35)+.3,lod).g*.30;return prof*smoothstep(.62-.30*cover,.92-.26*cover,n+.12*(1.-u));}
vec4 xaBank(vec3 rd,float ts,float base,float height,vec3 hz){
 float reach=640.,sl=abs(rd.y)<1e-5?1e-5:rd.y;vec2 cut=(vec2(base,base+height)-uCam.y)/sl;
 float lo=max(min(cut.x,cut.y),14.),hi=min(max(cut.x,cut.y),min(ts,reach));if(hi<=lo)return vec4(0.);
 int count=xaC.w>3.5?32:xaC.w>2.5?12:8;float st=(hi-lo)/float(count),j=xaC.w>3.5?SM_IGN:hash12(gl_FragCoord.xy+fract(uTime)*61.),lod=log2(max(st*.24,1.));   // level from the step length: an implicit one is always 0 in this loop on D3D and the grain would flicker
 vec3 sc=vec3(.0062,1./height,.0062),dr=vec3(uWind.x,.012,uWind.y)*xaD.z*.010;float cover=clamp(.30+.22*xaWeather.y,0.,1.),k=.0062*xaD.y*xaWeather.y;
 float mu=max(dot(rd,uL),0.),fw=.42+.75*pow(mu,6.);vec4 sum=vec4(0.);
 for(int i=0;i<count;i++){if(sum.a>.97)break;float t=lo+(float(i)+j)*st;vec3 q=(uCam+rd*t-vec3(0.,base,0.))*sc;q.xz-=dr.xz;
  float d=xaBankD(q,cover,lod)*smoothstep(14.,70.,t)*(1.-smoothstep(.55*reach,reach,t));if(d<.003)continue;
  float sh=exp(-xaBankD(q+uL*sc*height*.30,cover,lod)*1.7);vec3 col=mix(uAmb*(.86+.42*q.y)+uSunC*sh*fw,mix(uXAMist,hz,.4),.45);
  float a=(1.-exp(-k*d*st))*(1.-sum.a);sum+=vec4(col,1.)*a;}
 return sum;}
void main(){vec4 pf=uInvVP*vec4(vNdc,1.,1.);vec3 rd=normalize(pf.xyz/pf.w-uCam);
 float dep=texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r;
 float ts=dep>=.99999?1e6:xaLin(dep)/max(dot(rd,xaFwd),.05);
 float top=xaC.x,th=xaC.y;vec4 acc=vec4(0.);vec3 hz=xaHz(rd);
 if(uCam.y>top){
  if(rd.y<-1e-4){float t0=(top-uCam.y)/rd.y;
   if(t0<ts){
    float inv=1./max(-rd.y,1e-4),t=t0,lod=max(0.,log2(t0*xaG.x*inv*.32+1e-4));lod=min(lod,6.5);
    int N=xaC.w<.5?5:xaC.w<1.5?9:xaC.w>3.5?40:14;float ds=min(th*inv/float(N),max(9.,t0*.055)),pd=0.,h=0.;
    // march the relief, then one secant step between the last two samples
    for(int i=0;i<N;i++){vec3 p=uCam+rd*t;float hr=1.-(top-p.y)/th;h=xaH(p.xz,lod);float d=h-hr;if(d>0.){t-=ds*d/max(d+pd,1e-3)*step(1.,float(i));break;}pd=-d;t+=ds;}
    vec3 p=uCam+rd*t;h=xaH(p.xz,lod);
    float e=max(3.,t*.008),rf=1./(1.+t*.00022);
    float hx=xaH(p.xz+vec2(e,0.),lod),hq=xaH(p.xz+vec2(0.,e),lod);float ht=th*1.25*rf;
    vec3 n=normalize(vec3((h-hx)*ht,e*.62,(h-hq)*ht));
    if(xaC.w>1.5&&t<900.){vec2 dq=p.xz*.0090-uWind.xy*xaD.z*.003;float f0=textureLod(xsN2,dq,lod).a,k=(1.-smoothstep(250.,900.,t))*1.1;n=normalize(n+vec3(f0-textureLod(xsN2,dq+vec2(.0035,0.),lod).a,0.,f0-textureLod(xsN2,dq+vec2(0.,.0035),lod).a)*k*1.2);h+=(f0-.36)*.06*k;}
    // sunlight: soft terminator, shadow of the neighbouring billows, light leaking through the crests
    float nl=dot(n,uL),dif=smoothstep(-.42,.95,nl);float sh=1.;
    if(xaC.w>.5){vec2 ld=uL.xz;float up=uL.y/th,oc=0.;for(int i=0;i<4;i++){float s=i==0?14.:i==1?34.:i==2?72.:140.;oc=max(oc,(xaH(p.xz+ld*s,lod+.5)-(h+up*s))*(i==3?.7:1.));}sh=exp(-max(oc,0.)*4.2);}
    if(xaS.z>.01)sh*=1.-xaS.z*.9*smoothstep(0.,.30,(texture(xsCov,(p.xz+xaS.xy)/15000.).r-1.+xaS.w)/(.35+xaS.w));
    float ao=smoothstep(-.05,.72,h);float mu=dot(rd,uL);
    float crest=smoothstep(.45,.85,h);
    vec3 skyL=mix(mix(uHor,uAmb,.55)*.62,mix(uZen,uHor,.60)*.80+uAmb*.22,.35+.65*ao);
    vec3 col=skyL*(.52+.26*ao)+uSunC*((.06+.56*dif*dif)*mix(.18,1.,sh)+.05*crest);
    col+=xaCl*(exp((mu-1.)*9.)*.42+exp((mu-1.)*2.4)*.10)*(.35+.65*crest)*mix(.5,1.,sh);
    // vapour hanging between the billows, then aerial perspective into the horizon
    vec3 mc=mix(uXAMist,hz,.35);col=mix(col,mc*(.90+.10*ao),.62*(1.-exp(-(t-t0)*.0042)));
    vec3 T=exp(-t*uFogD*vec3(.62,.82,1.10)*.55);col=col*T+mix(hz,uXAMist,.18*T.g)*(1.-T);col=mix(col,skyBase(normalize(vec3(rd.x,.004,rd.z))),smoothstep(2500.,14000.,t));
    float a=1.-exp(-max(ts-t,0.)*.085-max(ts-t0,0.)*.004);
    acc=vec4(col*a,a)*xaC.z;}}
 }else if(top-uCam.y>th*.8){ // [青州] far under the deck (the lower world): a broken ceiling with sky in the gaps, glowing where it is thin
  float hk=1.-exp(-min(ts,5000.)*uFogD*.35);vec3 col=hz;float A=0.;
  if(rd.y>1e-3){float H=top-th*.7-uCam.y,tc=H/(rd.y+.03);if(tc<ts){vec2 q=uCam.xz+rd.xz*H/(rd.y+.38),w=uWind.xy*xaD.z;   // the lookup bends down like a shell: patches keep their shape near the horizon instead of being drawn out into streaks
   float lod=clamp(log2(H*xaG.x*2.6),0.,6.),a1=textureLod(xsN2,q*.0011-w*.0010,lod).g,a2=textureLod(xsN2,mat2(.8,.6,-.6,.8)*q*.0034-w*.0018,lod+.6).g,bg=textureLod(xsN2,q*.00031+.2,0.).g;
   float d=.5+(a1-.5)*1.1+(a2-.5)*.42+(bg-.5)*1.4+.40*(xaWeather.x-.55);float ca=smoothstep(.50,.95,d),thick=smoothstep(.60,1.1,d);
   float mu=max(dot(rd,uL),0.);vec3 cc=mix(uHor,uAmb*1.25,.35+.45*thick)*(1.0-.30*thick)+xaCl*(.22*(1.-.6*thick)+.75*pow(mu,9.)*(1.-.75*thick)+.05);
   cc=mix(cc,hz,1.-exp(-tc*.00022));ca*=.54*smoothstep(.02,.22,rd.y);col=cc;A=ca;}}
  acc=vec4(col*A,A)*xaC.z;
  if(ts<1e5){float a=hk*.35;acc=acc*(1.-a)+vec4(hz*a,a);}
  float a2=1.-exp(-min(ts,4000.)*.076*(1.-smoothstep(.8,1.08,(top-uCam.y)/th)));acc=acc*(1.-a2)+vec4(mix(uXAMist,hz,.25)*a2,a2);
 }else{ // camera inside / just under the deck: everything dissolves
  float a=1.-exp(-min(ts,4000.)*mix(.02,.09,clamp((top-uCam.y)/th,0.,1.)));acc=vec4(mix(uXAMist,hz,.25)*a,a)*xaC.z;}
 if(xaD.y>.01&&uCam.y>top-th*2.){
  if(xaC.w>=2.){float lim=ts;if(rd.y<-.0001&&uCam.y>top)lim=min(lim,(top-uCam.y)/rd.y);
   vec4 v=xaBank(rd,lim,xaD.x-24.,86.,hz);acc=v+acc*(1.-v.a);
  }else for(int k=0;k<2;k++){if(k==1&&xaC.w<.5)break;   // low / med: two sparse planes instead of the slab
   float y2=xaD.x+float(k)*xaD.w,dy=y2-uCam.y;if(abs(rd.y)<1e-4||uCam.y<top)continue;float t2=dy/rd.y;if(t2<=0.||t2>=ts)continue;
   vec3 p=uCam+rd*t2;vec2 w=uWind.xy*xaD.z*(1.+.5*float(k));float sd=.27*float(k);
   float lo=log2(max(t2/max(abs(rd.y),.03)*6.9e-6*float(textureSize(xsN2,0).x),1.));   // explicit: in a loop that can break D3D always reads level 0
   float n=textureLod(xsN2,p.xz*vec2(.0011,.0016)-w*.004+sd,max(lo-1.5,0.)).g*.75+textureLod(xsN2,p.xz*.0043-w*.006+sd,lo).g*.25;
   float a=smoothstep(.54,.80,n)*(.50-.16*float(k))*xaD.y*(1.-exp(-(ts-t2)*.035))*smoothstep(16.,64.,t2)*smoothstep(3.,20.,abs(dy))*(1.-smoothstep(500.,1800.,t2));a=clamp(a,0.,.7);
   vec3 col=mix(uXAMist*(uAmb*1.0+uSunC*.42),hz,1.-exp(-t2*.0012));
   if(dy<0.)acc=acc*(1.-a)+vec4(col*a,a);else acc=vec4(col*a+acc.rgb*(1.-a),a+acc.a*(1.-a));}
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

const SEEDS = { petal: 320, mote: 150, bird: 27, mist: 44 };
const SPR = { vao: {}, n: {} };
const FLOCK = new Float32Array(16), FALLS = new Float32Array(16);
function initGL() {
  G.sea = mkProg(FSVS, SEA_FS, 'xaSea'); if (G.sea) { gl.useProgram(G.sea); gl.uniform1i(G.sea.u('xsN3'), 20); gl.uniform1i(G.sea.u('xsN2'), 21); gl.uniform1i(G.sea.u('xsCov'), 24); }   // baked by 36-sky.js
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
  const z = XX.zone; const t = A.tintAt && A.tintAt() || (z && (TINT[z.id] || TINT[z.kind])) || TINT.def, k = Math.min(1, dt * .8);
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
  LEAF.acc += dt * Math.min(LEAF.list.length, 8) * .55 * cfg.leaves * (A.quality('leaf') ? 1 : .5);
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
  const seaP = G.sea;
  if (seaP && cfg.cloudSea > 0) {
    const p = seaP; gl.useProgram(p); setCommon(p);
    { // camera forward = unprojected screen centre (no allocation; follows any camera override)
      const m = invVP, c = S.cam.pos, iw = 1 / (m[11] + m[15]);
      let fx = (m[8] + m[12]) * iw - c[0], fy = (m[9] + m[13]) * iw - c[1], fz = (m[10] + m[14]) * iw - c[2];
      const fl = Math.hypot(fx, fy, fz) || 1; FWD[0] = fx / fl; FWD[1] = fy / fl; FWD[2] = fz / fl;
    }
    gl.uniformMatrix4fv(p.u('uInvVP'), false, invVP);
    gl.uniform4f(p.u('xaC'), CS.y, (CS.thickness || 14) * 2.6, clamp(cfg.cloudSea, 0, 1), XX.ultra() ? 4 : q);   // 4 = 極 chosen by hand: more steps and no moving grain in the mist
   
    gl.uniform4f(p.u('xaD'), CS.y + cfg.wispY, cfg.wisps * (q ? 1 : .8) * (q < 2 ? 1 + .42*wx.haze : 1) * PAL.mistK, time, 66);   // [XX route] wisp layers 66 m apart (the lower layer no longer cuts through the stairway)
    gl.uniform2f(p.u('xaWeather'), S.cloud, 1 + wx.haze);
    gl.uniform3fv(p.u('xaFwd'), FWD);
    gl.uniform3f(p.u('xaCl'), PAL.cl[0] * PAL.fwd, PAL.cl[1] * PAL.fwd, PAL.cl[2] * PAL.fwd); const sk = XX.sky; if (sk) gl.uniform4f(p.u('xaS'), sk.shx || 0, sk.shz || 0, sk.str || 0, sk.cv || 0); gl.uniform4f(p.u('xaG'), 2 * Math.tan(29 * Math.PI / 180) / rndH(), 0, 0, 0);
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
