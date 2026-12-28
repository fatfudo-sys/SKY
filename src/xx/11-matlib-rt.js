// 11-matlib-rt.js — material library, run-time part: bakes the layers of 06-matlib.js on the GPU, binds them (units 16/17, uXmQ) for every program
// that includes XM_GLSL, and provides the debug gallery. Nothing is baked until such a program is drawn at quality med or better. docs/modules/matlib.md
const XX = window.XX, BK = window.XM_BAKE;
if (!XX || !BK || !XX.mat) return;
const UA = 16, UN = 17, NL = BK.NL;
const st = { ok: false, res: 0, tA: null, tN: null, job: null, bad: false, ms: 0, cpu: 0, boundF: -1, sync: false, bakes: 0 };
const units = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS), layersMax = gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS);
if (units < 18 || layersMax < NL) st.bad = true;
const software = (() => { try { return /swiftshader|llvmpipe|software/i.test(gpuName); } catch (e) { return false; } })();
const par = gl.getExtension('KHR_parallel_shader_compile'), aniso = gl.getExtension('EXT_texture_filter_anisotropic');

const wantRes = () => { const q = GQ.tex('mat'); return q === 'low' ? 0 : q === 'med' ? 256 : GQ.big('mat') ? 1024 : 512; };      // 物件材質 (04-gq.js)
function level() {   // the value of uXmQ
  if (!st.ok || !XX.game) return 0;
  const m = GQ.q('mat'); let q = m === 'low' ? 0 : m === 'med' ? 1 : 2;
  if (AQ.on && GQ.l('mat') >= 2) q = AQ.lite ? 0 : Math.min(q, 1);
  return GQ.u('mat') ? 3 : q;                    // 3 = 2 with relief and normals out to twice the distance (XM_FAR)
}

// ------------------------------------------------------------------ bake
const VS = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}';
function start(fs, name) {   // submit only; status is read later so that drivers can compile in parallel
  const p = gl.createProgram(), sh = [];
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, '#version 300 es\n' + fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); sh.push(h); }
  gl.linkProgram(p); return { p, sh, name };
}
const done = o => !par || gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR);
function finish(o) {
  if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw new Error('matlib ' + o.name + ': ' + (gl.getShaderInfoLog(o.sh[1]) || gl.getProgramInfoLog(o.p) || 'link').slice(0, 600));
  const c = {}; o.u = n => (n in c ? c[n] : (c[n] = gl.getUniformLocation(o.p, n))); return o;
}
const kill = o => { if (o) { gl.deleteProgram(o.p); for (const h of o.sh) gl.deleteShader(h); } };
function tex2(n, levels) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, n, n);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.NEAREST_MIPMAP_NEAREST : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t;
}
function texArr(n, levels) {
  const t = gl.createTexture(), T = gl.TEXTURE_2D_ARRAY; gl.bindTexture(T, t); gl.texStorage3D(T, levels, gl.RGBA8, n, n, NL);
  gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.REPEAT);
  if (aniso) gl.texParameterf(T, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(GQ.texU('mat') ? 16 : software ? 2 : n >= 512 ? 8 : 4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); return t;
}
// the bake can run in the middle of a pass (first use), so it leaves the GL state exactly as it was
function guarded(fn) {
  const g = gl, P = k => g.getParameter(k), dfb = P(g.DRAW_FRAMEBUFFER_BINDING), rfb = P(g.READ_FRAMEBUFFER_BINDING), vp = P(g.VIEWPORT), pr = P(g.CURRENT_PROGRAM), va = P(g.VERTEX_ARRAY_BINDING), au = P(g.ACTIVE_TEXTURE), cm = P(g.COLOR_WRITEMASK);
  const caps = [g.DEPTH_TEST, g.BLEND, g.CULL_FACE, g.SCISSOR_TEST, g.STENCIL_TEST, g.POLYGON_OFFSET_FILL].map(c => [c, g.isEnabled(c)]);
  for (const [c] of caps) g.disable(c); g.colorMask(true, true, true, true); g.activeTexture(g.TEXTURE7); g.bindVertexArray(emptyVAO);
  try { fn(); } finally {
    g.bindTexture(g.TEXTURE_2D, null); g.activeTexture(au); g.bindVertexArray(va); g.useProgram(pr); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, dfb); g.bindFramebuffer(g.READ_FRAMEBUFFER, rfb); g.viewport(vp[0], vp[1], vp[2], vp[3]);
    g.colorMask(cm[0], cm[1], cm[2], cm[3]); for (const [c, on] of caps) if (on) g.enable(c);
  }
}
function begin(res) {
  const lv = Math.round(Math.log2(res)) + 1, J = { res, lv, i: 0, t0: performance.now(), cpu: 0, pr: [] };
  J.pB = start(BK.FS_B, 'B'); J.pM = start(BK.FS_M, 'mip'); for (const n of BK.NAMES) J.pr.push(start(BK.FS_A(n), n));
  st.job = J; return J;
}
function setup(J) {
  const g = gl; finish(J.pB); finish(J.pM); J.tA = tex2(J.res, J.lv); J.tN = tex2(J.res, J.lv); J.tT = tex2(J.res, 1); g.bindTexture(g.TEXTURE_2D, null);
  J.aA = texArr(J.res, J.lv); J.aN = texArr(J.res, J.lv); g.bindTexture(g.TEXTURE_2D_ARRAY, null);
  const fb = (a, b) => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, a, 0); if (b) { g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, b, 0); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); } return f; };
  J.f1 = fb(J.tA, J.tT); if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) throw new Error('matlib: framebuffer incomplete'); J.f2 = fb(J.tN); J.f3 = g.createFramebuffer(); J.set = true;
}
function bakeLayer(J, i) {
  const g = gl, N = J.res, bind = (u, t) => { g.activeTexture(g.TEXTURE0 + u); g.bindTexture(g.TEXTURE_2D, t); }, tri = () => g.drawArrays(g.TRIANGLES, 0, 3), T = BK.T[i];
  const o = finish(J.pr[i]); g.viewport(0, 0, N, N); g.bindFramebuffer(g.FRAMEBUFFER, J.f1); g.useProgram(o.p); g.uniform1f(o.u('uN'), N); tri();
  g.bindFramebuffer(g.FRAMEBUFFER, J.f2); g.useProgram(J.pB.p); bind(7, J.tT); g.uniform1i(J.pB.u('uT'), 7); g.uniform1f(J.pB.u('uN'), N); g.uniform2f(J.pB.u('uD'), T[1], T[2]); tri();
  g.activeTexture(g.TEXTURE0 + UN); g.bindTexture(g.TEXTURE_2D_ARRAY, J.aN); g.copyTexSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, 0, 0, N, N);
  g.bindFramebuffer(g.FRAMEBUFFER, J.f1); g.readBuffer(g.COLOR_ATTACHMENT0); g.bindTexture(g.TEXTURE_2D_ARRAY, J.aA); g.copyTexSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, 0, 0, N, N); g.bindTexture(g.TEXTURE_2D_ARRAY, st.tN);
  // mip chain: written to the arrays, copied back to the 2D scratch pair that feeds the next level (no feedback loop anywhere)
  g.useProgram(J.pM.p); g.uniform1i(J.pM.u('uA'), 7); g.uniform1i(J.pM.u('uB'), UN); g.bindFramebuffer(g.FRAMEBUFFER, J.f3);
  for (let k = 1; k < J.lv; k++) {
    const n = N >> k; g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, J.aA, k, i); g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, J.aN, k, i); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
    g.viewport(0, 0, n, n); g.uniform1i(J.pM.u('uL'), k - 1); bind(UN, J.tN); bind(7, J.tA); tri();
    g.readBuffer(g.COLOR_ATTACHMENT0); g.copyTexSubImage2D(g.TEXTURE_2D, k, 0, 0, 0, 0, n, n); g.readBuffer(g.COLOR_ATTACHMENT1); bind(UN, J.tN); g.copyTexSubImage2D(g.TEXTURE_2D, k, 0, 0, 0, 0, n, n);
  }
  bind(UN, null); g.activeTexture(g.TEXTURE7); kill(o); J.pr[i] = null;
}
function release(J, keep) {
  for (const f of [J.f1, J.f2, J.f3]) if (f) gl.deleteFramebuffer(f); for (const t of [J.tA, J.tN, J.tT]) if (t) gl.deleteTexture(t); if (!keep) for (const t of [J.aA, J.aN]) if (t) gl.deleteTexture(t);
  kill(J.pB); kill(J.pM); for (const o of J.pr) kill(o); st.job = null;
}
function step(J, all) {   // one layer (or everything); true when finished
  const t = performance.now();
  try {
    if (!all && !(J.i === 0 && !J.set ? done(J.pB) && done(J.pM) : done(J.pr[J.i]))) return false;
    guarded(() => {
      if (!J.set) setup(J); do { bakeLayer(J, J.i); J.i++; } while (all && J.i < NL);
      if (J.i >= NL) {
        if (st.tA) { gl.deleteTexture(st.tA); gl.deleteTexture(st.tN); } st.tA = J.aA; st.tN = J.aN; st.res = J.res; st.ok = true; st.boundF = -1; st.bakes++; J.cpu += performance.now() - t; st.cpu = J.cpu; st.ms = performance.now() - J.t0; release(J, true);
      }
    });
    J.cpu += performance.now() - t; return !st.job;
  } catch (e) { st.bad = true; try { guarded(() => release(J, false)); } catch (e2) { st.job = null; } XX.logErr('matlib bake', e); return true; }
}
function need() { const r = wantRes(); return !st.bad && XX.game && r > 0 && (!st.ok || st.res < r || st.res > 512 && r <= 512 || GQ.own('mat') && st.res !== r); }      // 自選的級別就用那一級的大小：為的是省記憶體
function free() { gl.deleteTexture(st.tA); gl.deleteTexture(st.tN); st.tA = st.tN = null; st.res = 0; st.ok = false; st.boundF = -1; }
function bakeNow() { if (!need()) return false; const J = st.job || begin(wantRes()); step(J, true); return true; }

// ------------------------------------------------------------------ engine hooks
// the layer tables (XmTab in 06-matlib.js): a uniform block at binding 3 (0 and 1: 46-figures.js, 2: water). program() and setCommon() connect every program once
const UT = 3; let ubT = null;
window.XM_tab = function (p) {
  p._xt = 1; const i = gl.getUniformBlockIndex(p, 'XmTab'); if (i === gl.INVALID_INDEX) return;
  if (!ubT) { ubT = gl.createBuffer(); gl.bindBufferBase(gl.UNIFORM_BUFFER, UT, ubT); gl.bufferData(gl.UNIFORM_BUFFER, BK.TAB, gl.STATIC_DRAW); gl.bindBuffer(gl.UNIFORM_BUFFER, null); }
  gl.uniformBlockBinding(p, i, UT);
};
// setCommon(p) calls this for every program that has uXmQ
window.XM_bind = function (loc) {
  if (st.sync && need()) { st.sync = false; bakeNow(); } else if (!st.used) st.used = true;
  const q = level(); if (loc._v !== q) { loc._v = q; gl.uniform1f(loc, q); }
  if (q > 0 && st.boundF !== XX.frame) {
    st.boundF = XX.frame; gl.activeTexture(gl.TEXTURE0 + UA); gl.bindTexture(gl.TEXTURE_2D_ARRAY, st.tA); gl.activeTexture(gl.TEXTURE0 + UN); gl.bindTexture(gl.TEXTURE_2D_ARRAY, st.tN); gl.activeTexture(gl.TEXTURE0);
  }
};
// boot, first half: hand the bake's shaders to the driver while the terrain is computed (engine bootWarm); the size is settled when the bake starts
window.XM_warm = function () { if (need() && !software && !st.job) begin(wantRes()); };
// boot, second half (async, behind the loading screen)
window.XM_boot = async function (msg) {
  if (!window.XM_WANTED || !need()) { if (st.job && !st.job.set) release(st.job, false); return; }
  const J = st.job || begin(wantRes()); if (!J.set) { J.res = wantRes(); J.lv = Math.round(Math.log2(J.res)) + 1; } let t = performance.now();
  while (st.job) { const i = J.i; step(J, false); if (J.i === i || performance.now() - t > 24) { msg(1, '研磨材質 ' + J.i + ' / ' + NL); await new Promise(r => setTimeout(r, J.i === i ? 8 : 0)); t = performance.now(); } }
};
XX.tick.push(function matlibTick() { if (st.ok && !st.job && GQ.own('mat') && !wantRes()) free(); if (st.job) step(st.job, false); else if (st.used && !st.sync && need()) begin(wantRes()); });
// an explicit quality change bakes at the next use, in one go (1024: a layer per frame, the old tiles stay meanwhile: all at once could be seconds of work for the driver); so does a software renderer (tests, screenshots)
st.sync = software; { const sq = XX.setQuality; XX.setQuality = function (n) { sq(n); if (need()) st.sync = software || wantRes() <= 512; }; }
// 物件材質 changed: the wrong bake is dropped, the new one is made a layer per frame while the old tiles stay in use (at once on a software renderer)
XX.on('gq', g => { if (g !== 'mat') return; if (st.job && st.job.res !== wantRes()) guarded(() => release(st.job, false)); if (software && need()) st.sync = true; });

// mean albedo / roughness of every baked layer (last mip level), for the table in 06-matlib.js
function measure() {
  if (!st.ok) return null; const out = {}, a = new Uint8Array(4), lv = Math.round(Math.log2(st.res));
  guarded(() => {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    BK.NAMES.forEach((n, i) => { const v = []; for (const t of [st.tA, st.tN]) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, lv, i); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, a); v.push(...a); } out[n] = [v[0], v[1], v[2], v[6], v[7]].map(x => +(x / 255).toFixed(3)); });
    gl.deleteFramebuffer(f);
  }); return out;
}

// ------------------------------------------------------------------ API (XX.mat already holds the matrix helpers)
Object.assign(XX.mat, {
  L: BK.L, names: BK.NAMES, size: BK.T.map(t => t[1]), mean: BK.T.map(t => t[7]), bakeNow, gallery, measure
});
for (const [k, get] of Object.entries({
  ready: () => st.ok, q: level, stats() { return { ready: st.ok, res: st.res, bakes: st.bakes, ms: Math.round(st.ms), cpuMs: Math.round(st.cpu), mb: st.ok ? +(st.res * st.res * NL * 8 * 4 / 3 / 1048576).toFixed(1) : 0, bad: st.bad }; }
})) Object.defineProperty(XX.mat, k, { get });

// ------------------------------------------------------------------ debug gallery: a wall of slabs (natural texture size) with a sphere in front of each
const GA = { on: false, p: null, vao: null, n: 0, ns: 0, only: null, x: 0, z: -22 };
function gallery(on) {   // true / false, or 'ROCK_KARST' (or a list) = big samples of those layers only
  GA.on = !!on; GA.only = typeof on === 'string' ? on.split(',') : Array.isArray(on) ? on : null; if (!GA.on || GA.p) return GA.on;
  const V2 = `layout(location=0) in vec3 aP;uniform vec4 gM;uniform vec4 gS;out vec3 vW;out vec3 vN;out vec2 vU;void main(){vec3 p=aP;if(gS.w<.5){vN=aP;}else{vN=vec3(0.,0.,-1.);p=vec3(aP.xy,0.);}
   vW=gM.xyz+p*gS.xyz;vU=vec2(-p.x*gS.x,p.y*gS.y);gl_Position=uVP*vec4(vW,1.);}`;
  const F2 = `${window.XM_GLSL}
in vec3 vW;in vec3 vN;in vec2 vU;out vec4 o;uniform vec4 gM;uniform vec4 gS;uniform int gL;
void main(){if(vW.y<uClipY)discard;vec3 N=normalize(vN),V=normalize(uCam-vW);float d=distance(uCam,vW);xmEye=V;vec3 alb,trans=vec3(0.);float ro=.8,ao=1.,me=0.;
 if(gL<0){alb=vec3(.5);ro=gL==-1?.75:gL==-2?.25:.12;if(gL==-3){me=1.;alb=vec3(.85);}}
 else{XMat m;if(gS.w<.5)m=xmTri(gL,vW,N,0.,d);else{vec3 T=vec3(-1.,0.,0.),B=vec3(0.,1.,0.);
   if(gL==ASHLAR&&gM.w>.5)m=xmBlocks(ASHLAR,vU,vec2(.62,.31),.5,.008,N,T,B,d);else m=xmUV(gL,vU/XM_SD[gL].x,N,T,B,d);}
  alb=m.alb;N=m.n;ro=m.rough;ao=m.ao;me=xmMetal(gL,m);if(gL==PAPER||gL==SILK)trans=alb*.6;}
 float sh=treeSh(vW,N);o=vec4(fog(trans.r>0.?xmLightT(alb,N,V,vW,ro,ao,sh,trans):xmLight(alb,N,V,vW,ro,me,ao,sh),vW),1.);}`;
  GA.p = program(V2, F2, 'xmGallery'); const v = [], ico = icosphere(4); for (const f of ico.f) for (const k of f) v.push(...ico.v[k]); GA.ns = v.length / 3; v.push(-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, -.5, 0, .5, .5, 0, -.5, .5, 0);
  GA.vao = gl.createVertexArray(); gl.bindVertexArray(GA.vao); attr(0, buf(new Float32Array(v)), 3); gl.bindVertexArray(null);
  XX.draw.push(function matGallery(refl) {
    if (!GA.on || refl) return; const p = GA.p, y0 = hAt(GA.x, GA.z); gl.useProgram(p); setCommon(p); gl.bindVertexArray(GA.vao); const uM = p.u('gM'), uS = p.u('gS'), uL = p.u('gL');
    const list = GA.only ? GA.only.map(n => BK.L[n]).filter(i => i != null) : BK.NAMES.map((n, i) => i).concat([-1, -2, -3]), big = !!GA.only, C = big ? Math.min(list.length, 4) : 10, R = Math.ceil(list.length / C), w = big ? 2.6 : 1.42, gap = w * .06;
    list.forEach((l, i) => {
      const c = i % C, r = R - 1 - (i / C | 0), x = GA.x + ((C - 1) / 2 - c) * (w + gap), y = y0 + .25 + r * (w + gap) + w / 2, z = GA.z + (r % 2) * .001; gl.uniform1i(uL, l);
      gl.uniform4f(uM, x, y, z, 1); gl.uniform4f(uS, w, w, 1, 1); gl.drawArrays(gl.TRIANGLES, GA.ns, 6);
      const s = w * .27; gl.uniform4f(uM, x + w * .2, y - w * .2, z - s * 1.05, 0); gl.uniform4f(uS, s, s, s, 0); gl.drawArrays(gl.TRIANGLES, 0, GA.ns);
    });
    gl.bindVertexArray(null);
  });
  return true;
}
