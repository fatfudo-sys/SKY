// 99-rs-beast-1-core.js — XX.beasts：靈獸的身體（家裡與隨行）。用法見 docs/modules/beasts.md
//   這一檔：名冊、一隻靈獸的狀態與動作、遠近層級、腳下的影子、冊子用的小圖
//   2-kit：共用的身體零件、眼睛與眼皮、步態與姿勢；3 以後：每一種靈獸
const XX = window.XX, KIT = XX && XX.mobKit; if (!KIT || !KIT.gl) return;
const { sst, clamp } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot;
const wrap = a => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; }, fr = x => x - Math.floor(x);
const OLD = XX.beasts, LIST = OLD ? OLD.list : [];
const BE = XX.beasts = { kinds: [], defs: Object.create(null), acts: Object.create(null), list: LIST, on: true };
const STAGE = { young: 1, grown: 1, spirit: 1 };

// ---------------------------------------------------------------------------------------------------------------
// 名冊。define(id, { name, el, food, works, r, h, len, walk, run, fly, scale:{young,grown,spirit}, act:{…}, idle:[…], build(young) → mobKit 的模型 })
// ---------------------------------------------------------------------------------------------------------------
BE.define = function (id, D) {
  D.id = id; D.scale = Object.assign({ young: .62, grown: 1, spirit: 1.06 }, D.scale); BE.defs[id] = D; if (!BE.kinds.includes(id)) BE.kinds.push(id);
  for (const y of [0, 1]) { const m = D.build(!!y); m.lazy = m.onCall = true; { const hp = m.hardPaint; m.hardPaint = (o, V) => (o.grp === 'lid' ? (V.lid ? { col: V.lid, col2: V.lash || o.col2 } : null) : hp ? hp(o, V) : null); } m.variants = Object.assign({ '': {} }, y ? { young: Object.assign({}, m.young) } : { a: m.a || {}, b: m.b || {} }); if (y) m.variants[''] = m.young || {}; KIT.register(id + (y ? '_y' : ''), m); }
  return D;
};
BE.info = id => { const d = BE.defs[id]; return d ? { id, name: d.name, el: d.el, r: d.r, h: d.h, len: d.len, walk: d.walk, run: d.run, fly: !!d.fly, works: d.works, food: d.food } : null; };
BE.want = (id, stage) => { for (const s of stage ? [stage] : ['grown', 'young']) KIT.want(id + (s === 'young' ? '_y' : '')); };

// ---------------------------------------------------------------------------------------------------------------
// 姿勢的通道：動作只寫目標，身體自己平滑過去；每一種身體（2-kit）把通道變成骨頭
// ---------------------------------------------------------------------------------------------------------------
// 0..1 除非另註。rate = 每秒追上的速度
const CH = { sit: 5, lie: 4.5, curl: 3.6, side: 5, belly: 6, hd: 6.5, hy: 6, hp: 8, hr: 5.5, eye: 13, smile: 9, jaw: 20, ear: 8, er: 10, tu: 6, tw: 7, hop: 26, sq: 24, spin: 12, rear: 5, bow: 6, paw: 11, dig: 9, puff: 5, wing: 7, flap: 8, neck: 5, lean: 9, reach: 8, glow: 4, wag: 9, tuck: 4, fly: 3 };
const CK = Object.keys(CH);

class Beast {
  constructor(id, stage, o) {
    const D = BE.defs[id]; o = o || {}; this.kind = id; this.def = D; this.id = ++uid; this.x = o.x || 0; this.y = o.y || 0; this.z = o.z || 0; this.yaw = o.yaw || 0; this.seed = o.seed == null ? this.id * .618 : +o.seed; this.scale = o.scale || 1; this.indoor = o.indoor == null ? !!(XX.interior && XX.interior.active) : !!o.indoor; this.mood = .5; this.sleepy = 0; this.hide = false; this.t = fr(this.seed * 7.31) * 40; this.v = 0; this.air = 0;
    this.action = 'idle'; this.rest = 'idle'; this.at = 0; this.dur = 0; this.busy = false; this.on = null; this.target = null; this.eyeAt = null; this.fid = null; this.fidT = 2 + fr(this.seed * 3.3) * 5; this.nf = 0; this.beatN = -1;
    this.c = Object.create(null); this.g = Object.create(null); for (const k of CK) this.c[k] = this.g[k] = 0; this.px = this.x; this.pz = this.z; this.fig = null; this.setStage(stage || 'grown', o.look); LIST.push(this);
  }
  setStage(stage, look) {
    this.stage = STAGE[stage] ? stage : 'grown'; this.lookKind = look === 'b' ? 'b' : 'a'; const D = this.def, y = this.stage === 'young', sc = D.scale[this.stage] * this.scale * (this.indoor ? D.home || (D.h < .65 ? 1.38 : 1.22) : 1);      // 家裡的鏡頭遠：小的畫大一點，才看得到臉
    this.model = D.id + (y ? '_y' : ''); this.sc = sc; this.h = D.h * sc; this.r = D.r * sc; KIT.want(this.model);
    const e = this.fig = { T: { model: this.model, speed: 9 }, type: this.stage === 'spirit' ? this.lookKind : '', be: this, x: this.x, y: this.y, z: this.z, yaw: this.yaw, sc, h: this.h, r: this.r, seed: fr(this.seed * .137 + .05), air: 0, fl: 0, dieT: -1, alive: true, aggro: false, state: 'idle', lq: { lod: 0, sh: 0, sm: 0, px: 0 } }; void e; return this;
  }
  get ready() { return KIT.ready(this.model); }
  set(a, o) {
    o = o || {}; const A = BE.act(this, a); if (!A) return this; if ('at' in o) this.target = o.at; if ('on' in o) this.on = o.on; if (a === this.action && !A.once && o.dur == null) return this;
    if (A.once) { if (!this.busy) this.rest = this.action; this.busy = true; } else { this.rest = a; this.busy = false; if (!('at' in o)) this.target = null; }
    this.action = a; this.at = 0; this.dur = o.dur || (A.once ? A.dur || 3 : 0); if (this.dur && !A.once) this.busy = true, this.rest = 'idle'; this.beatN = -1; this.fid = null; return this;
  }
  look(p) { this.eyeAt = p || null; return this; }
  fire(n) { if (this.on) try { this.on(n, this); } catch (e) { if (XX.logErr) XX.logErr('beasts.on', e); } }
  // 每 per 秒一次的時刻，在週期的 ph 處；回傳週期內的位置 0..1
  beat(per, ph, name) { const u = this.at / per, k = Math.floor(u - ph); if (k > this.beatN) { this.beatN = k; if (k >= 0) { this.fire(name || 'hit'); if (this.def.fx) this.fxT = 0; } } return fr(u); }
  tick(dt) {
    dt = min(dt || 0, .1); if (!(dt > 0)) return this; this.t += dt; this.at += dt; const D = this.def, g = this.g, c = this.c, e = this.fig;
    const v = hyp(this.x - this.px, this.z - this.pz) / dt; this.px = this.x; this.pz = this.z; if (v < 12) this.v += (v - this.v) * min(1, dt * 9); const mv = sst(.06, .3, this.v);
    if (this.dur && this.at >= this.dur) { const r = this.rest; this.busy = false; this.dur = 0; this.action = r; this.at = 0; this.beatN = -1; this.fire('end'); }
    for (const k of CK) g[k] = 0; g.wag = .25 + .5 * this.mood; g.ear = (this.mood - .5) * .5; g.eye = this.sleepy * .45;
    const A = BE.act(this, this.action); if (A && A.fn) A.fn(this, g, this.at, dt);
    if (D.fly) g.fly = D.flyAt ? (this.stage !== 'young' && this.v > (this.c.fly > .5 ? D.flyAt * .7 : D.flyAt) ? 1 : 0) : 0;
    if (this.action === 'idle') this._fidget(g, dt, mv); else this.fid = null;
    if (mv > 0) { const k = 1 - mv; for (const n of ['sit', 'lie', 'curl', 'side', 'belly', 'hd', 'rear', 'bow', 'dig', 'paw', 'spin', 'tuck']) g[n] *= k; }
    for (const k of CK) c[k] += (g[k] - c[k]) * (1 - Math.exp(-dt * CH[k])); 
    { const u = fr(this.t * .21 + this.seed * 3.1) / .21, w = x => sst(0, .07, x) * sst(.20, .10, x); c.bk = max(w(u), this.nf & 1 ? w(u - .30) : 0); }      // 眨眼，偶爾連眨兩下
    this.air = D.air ? D.air(this, dt) : 0; e.x = this.x; e.y = this.y; e.z = this.z; e.yaw = this.yaw; e.be = this; e.sc = this.sc; return this;
  }
  _fidget(g, dt, mv) {
    if (mv > .3) { this.fid = null; this.fidT = max(this.fidT, 1.5); return; }
    if (!this.fid) { if ((this.fidT -= dt) > 0) return; const F = this.def.idle || BE.fidgets, r = fr(sin((this.nf++ + this.seed) * 91.7) * 437.5); let w = 0; for (const f of F) w += f[1]; w *= r; for (const f of F) if ((w -= f[1]) <= 0) { this.fid = f; break; } this.fid = this.fid || F[0]; this.fu = 0; this.fdur = this.fid[2] * (.8 + .4 * fr(r * 7.7)); }
    this.fu += dt; const A = BE.act(this, this.fid[0]), u = this.fu / this.fdur; if (u >= 1 || !A) { this.fid = null; this.fidT = 1.5 + 5 * fr(sin(this.nf * 13.7 + this.seed) * 97.3) * (1.4 - .8 * this.mood); return; }
    const o = BE._fg; for (const k of CK) o[k] = g[k]; A.fn(this, o, this.fu, dt); const w = sst(0, .14, u) * sst(1, .86, u); for (const k of CK) g[k] += (o[k] - g[k]) * w;
  }
  // 世界座標：骨頭 n 上的一點（模型座標的靜止位置）
  point(n, p) { const M = KIT.models[this.model], e = this.fig, s = e._mk; if (!M || !s || s.M !== M || !s.posed) return { x: this.x, y: this.y + this.h, z: this.z }; const i = M.b.bi[n], R = s.R, P = s.P, b = M.b.bones[i].p, k = s.fs || this.sc, x = p[0] - b[0], y = p[1] - b[1], z = p[2] - b[2], q = i * 9, X = P[i * 3] + R[q] * x + R[q + 1] * y + R[q + 2] * z, Y = P[i * 3 + 1] + R[q + 3] * x + R[q + 4] * y + R[q + 5] * z, Z = P[i * 3 + 2] + R[q + 6] * x + R[q + 7] * y + R[q + 8] * z, c = cos(this.yaw), w = sin(this.yaw); return { x: this.x + (X * c + Z * w) * k, y: this.y + Y * k, z: this.z + (-X * w + Z * c) * k }; }
  head() { const a = this._anchor('top'); a.y += .08; return a; }
  hand() { return this._anchor('pat'); }
  _anchor(n) { const M = KIT.models[this.model], q = M && M.b.pts.find(p => p.n === n); if (!q) return { x: this.x + sin(this.yaw) * this.r * .6, y: this.y + this.h * .95, z: this.z + cos(this.yaw) * this.r * .6 }; return this.point('head', q.p); }
  dispose() { const i = LIST.indexOf(this); if (i >= 0) LIST.splice(i, 1); }
}
let uid = 0;
BE._fg = Object.create(null);
BE.act = (b, a) => (b.def.act && b.def.act[a]) || BE.acts[a];
BE.create = (id, stage, o) => { if (!BE.defs[id]) { if (XX.logErr) XX.logErr('beasts', new Error('no beast ' + id)); return null; } return new Beast(id, stage, o); };
BE.clear = () => { LIST.length = 0; };

// ---------------------------------------------------------------------------------------------------------------
// 每幀：把靈獸交給生物引擎。遠近層級依畫面上的大小（像素），不依距離：洞府是長鏡頭
// ---------------------------------------------------------------------------------------------------------------
const F = { d: 0, main: true, flash: 0, dis: 0, rim: 0, frozen: false, cmf: null }, A = { t: 0, br: 0, pull: 0, hit: 0, wp: 0, ak: '', fl: 0, hi: true, die: 0, ph: 0, mv: 0 };
const Q0 = () => (typeof qName === 'string' ? qName : 'med');
function level(lq, px, q) {      // 帶一點遲滯，站在交界也不閃
  const k = q === 'low' ? .55 : q === 'med' ? .8 : XX.ultra() ? 2.2 : 1, p = px * k, was = lq.b, B = [230, 120, 62, 34]; let i = 0; while (i < 4 && p < B[i]) i++; if (was != null && i !== was && abs(i - was) === 1) { const b = B[min(i, was)]; if (p > b * .93 && p < b * 1.07) i = was; } lq.b = i; lq.px = px;
  lq.lod = i < 2 ? 0 : i < 4 ? 1 : 2; lq.sm = i < 1 ? 0 : 1; const hi = q === 'high' || q === 'ultra'; lq.sh = q === 'low' ? 0 : hi ? [16, 9, 4, 0, 0][i] : [8, 6, 0, 0, 0][i]; if (i === 1) lq.lod = hi ? 0 : 1;
}
const cast = () => KIT.hasShadow();
function put(b, d, px, q, main) { const e = b.fig; A.t = b.t; A.br = sin(b.t * (b.c.lie > .5 || b.c.curl > .5 ? 1.7 : 2.7)); F.d = d; F.main = main; level(e.lq, px, q); e.air = b.air; return KIT.add(e, A, F); }
function addAll() {
  if (!BE.on || !LIST.length || !KIT.gl.ok) return; const c = S.cam.pos, lk = XX.lensK || 1, q = Q0(), hs = (typeof SF !== 'undefined' && SF.h) || 900; let far = 0;
  for (const b of LIST) {
    b.vis = false; if (b.hide) continue; if (!KIT.ready(b.model)) { KIT.want(b.model); continue; } const dx = b.x - c[0], dy = b.y + b.h * .5 - c[1], dz = b.z - c[2], d3 = hyp(dx, dy, dz), px = hs * lk / (1.109 * max(.4, d3)) * b.h; if (px < 5 || ++far > 24) continue;
    const see = !XX.sphereVisible || XX.sphereVisible(b.x, b.y + b.air + b.h * .5, b.z, b.h * .8 + b.r + .3); if (!see && !(d3 / lk < 16 && cast())) continue; b.vis = see; put(b, d3 / lk, px, q, see);
  }
}
if (!KIT._beg0) KIT._beg0 = KIT.begin; KIT.begin = function () { KIT._beg0(); if (!BE._own) try { addAll(); } catch (err) { if (XX.logErr) XX.logErr('beasts.add', err); } };
KIT.shadow.interior = true;
// 家裡的光：院子裡照天光，走進屋裡的才吃到燈（L.amb 是主角身邊的燈光，不能拿來照院子裡的牠）；亮度照實際的畫面調過
BE.tone = { sun: .74, amb: .77 };
const LA = [0, 0, 0], LS = [0, 0, 0], litBy = f => function (a) {
  const IN = XX.interior; if (!IN || !IN.active || BE._own || !LIST.length || !IN.ambBase) return f.call(this, a); const a0 = L.amb, s0 = L.sun, T = BE.tone; let g = null, n = 0, k = [0, 0, 0]; if (IN.lampAt) for (const b of LIST) if (b.vis) { g = IN.lampAt(b.x, b.y + .4, b.z); n++; for (let i = 0; i < 3; i++) k[i] += g[i]; }
  for (let i = 0; i < 3; i++) { const e = n ? min(.30, k[i] / n * .32) : 0; LA[i] = Math.sqrt(IN.ambBase[i] * IN.ambBase[i] + e) * (T.amb + .16 * clamp((XX.atmo && XX.atmo.lamp || 0) * 1.3, 0, 1)); LS[i] = s0[i] * T.sun; } L.amb = LA; L.sun = LS; if (typeof XL !== 'undefined' && XL.light) XL.light(L); try { return f.call(this, a); } finally { L.amb = a0; L.sun = s0; if (typeof XL !== 'undefined' && XL.light) XL.light(L); }
};
if (!KIT._lit) { KIT._lit = KIT.draw; } KIT.draw = litBy(KIT._lit);

// ---- 腳下的影子：一次畫完 --------------------------------------------------------------------------------------------------
let bl = null; const BD = new Float32Array(24 * 8);
const BVS = `layout(location=0) in vec2 aQ;layout(location=1) in vec4 iP;layout(location=2) in vec4 iS;out vec2 vQ;out float vK;void main(){vQ=aQ;vK=iS.w;float c=cos(iP.w),s=sin(iP.w);vec2 q=aQ*iS.xy;gl_Position=uVP*vec4(iP.x+q.x*c+q.y*s,iP.y+.012,iP.z-q.x*s+q.y*c,1.);}`;
const BFS = `in vec2 vQ;in float vK;out vec4 o;void main(){float r=length(vQ);float a=vK*pow(clamp(1.-r,0.,1.),1.35);o=vec4(vec3(.035,.030,.045),a);}`;
function blobs(refl) {
  if (refl === true || !BE.on || !LIST.length || BE._own) return; let n = 0; const k0 = cast() ? .62 : .78; for (const b of LIST) { if (!b.vis || n >= 24) continue; const h = max(0, b.air), s = b.r * (1 + h * .5) * 1.6, o = n * 8, L = (b.def.len || 2 * b.def.r) * b.sc * .62; BD[o] = b.x; BD[o + 1] = b.gy == null ? b.y : b.gy; BD[o + 2] = b.z; BD[o + 3] = b.yaw; BD[o + 4] = s; BD[o + 5] = max(s, L); BD[o + 6] = 0; BD[o + 7] = k0 / (1 + h * 1.6); n++; } if (!n) return;
  if (!bl) { bl = { p: program(BVS, BFS, 'beastBlob'), v: gl.createVertexArray(), q: gl.createBuffer(), i: gl.createBuffer() }; gl.bindVertexArray(bl.v); gl.bindBuffer(gl.ARRAY_BUFFER, bl.q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, bl.i); gl.bufferData(gl.ARRAY_BUFFER, BD.byteLength, gl.DYNAMIC_DRAW); for (const [l, o] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); } }
  gl.useProgram(bl.p); setCommon(bl.p); gl.bindBuffer(gl.ARRAY_BUFFER, bl.i); gl.bufferSubData(gl.ARRAY_BUFFER, 0, BD, 0, n * 8); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4); gl.bindVertexArray(bl.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); gl.bindVertexArray(null); gl.disable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(0, 0); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, null); if (typeof stats === 'object') stats.draws++;
}
blobs.label = 'beasts:blob'; blobs.interior = true;
{ const D = XX.draw; if (D && D.push) { let i = -1; for (let k = 0; k < D.length; k++) if (D[k] && D[k].label === 'beasts:blob') i = k; if (i >= 0) D[i] = blobs; else D.push(blobs); } }

// ---------------------------------------------------------------------------------------------------------------
// 冊子的小圖、測試頁的大圖：靈獸單獨畫進自己的緩衝（四重取樣），不動主畫面
// ---------------------------------------------------------------------------------------------------------------
let RT = null;
// render(beasts, { w, h, yaw, pitch, dist?, at, fov, bg, size: 畫面高幾公尺 }) → { w, h, data(RGBA，由下往上) }
BE.render = function (bs, o) {
  if (!KIT.gl.ok) return null; const W = o.w, H = o.h; if (!RT || RT.w !== W || RT.h !== H) { if (RT) { for (const f of [RT.f, RT.g]) gl.deleteFramebuffer(f); for (const r of [RT.c, RT.d, RT.r]) gl.deleteRenderbuffer(r); } const rb = (fm, s) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (s) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, fm, W, H); else gl.renderbufferStorage(gl.RENDERBUFFER, fm, W, H); return r; }, fb0 = gl.getParameter(gl.FRAMEBUFFER_BINDING); RT = { w: W, h: H, c: rb(gl.RGBA8, 1), d: rb(gl.DEPTH_COMPONENT24, 1), r: rb(gl.RGBA8, 0), f: gl.createFramebuffer(), g: gl.createFramebuffer() }; gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, RT.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, RT.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, RT.d); gl.bindFramebuffer(gl.FRAMEBUFFER, RT.g); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, RT.r); gl.bindFramebuffer(gl.FRAMEBUFFER, fb0); }
  const cam = S.cam, keep = { VP, cp: Array.from(cam.pos), l: ['dir', 'sun', 'amb', 'hor', 'zen', 'night'].map(k => [k, L[k]]), on: SM.on, nc: S.shadow }, vp = gl.getParameter(gl.VIEWPORT), fb = gl.getParameter(gl.FRAMEBUFFER_BINDING), fov = o.fov || .35, yaw = o.yaw || 0, pit = o.pitch == null ? .15 : o.pitch, at = o.at, sz = o.size || 1, D = sz / 2 / Math.tan(fov / 2), eye = [at[0] + sin(yaw) * cos(pit) * D, at[1] + sin(pit) * D, at[2] + cos(yaw) * cos(pit) * D], out = new Uint8Array(W * H * 4);
  BE._own = true; const fl = KIT.matDraw; let ok = false;
  try {
    VP = M4.mul(M4.persp(fov, W / H, max(.05, D - 12), D + 14), M4.lookAt(eye, at, [0, 1, 0])); for (let i = 0; i < 3; i++) cam.pos[i] = eye[i];      // eslint-disable-line no-global-assign
    if (!o.sceneLight) { const a = yaw + .75; L.dir = o.dir || [sin(a) * .62, .70, cos(a) * .62]; { const l = hyp(...L.dir); L.dir = L.dir.map(x => x / l); } L.sun = [1.02, .95, .82]; L.amb = [.52, .54, .58]; L.hor = [.66, .68, .70]; L.zen = [.46, .55, .68]; L.night = 0; SM.on = false; S.shadow = false; }
    KIT._beg0(); const hs = H; let n = 0; for (const b of bs) { if (!KIT.ready(b.model)) continue; const px = hs / sz * b.h; if (put(b, D, o.px || px, o.q || 'high', true)) n++; } KIT.end();
    gl.bindFramebuffer(gl.FRAMEBUFFER, RT.f); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.colorMask(true, true, true, true); const B = o.bg || [0, 0, 0, 0]; gl.clearColor(B[0], B[1], B[2], B[3]); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (n) { KIT.draw(false); KIT.drawGhosts(); ok = true; }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT.g); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, RT.g); gl.pixelStorei(gl.PACK_ALIGNMENT, 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, out);
  } finally { VP = keep.VP; for (let i = 0; i < 3; i++) cam.pos[i] = keep.cp[i]; for (const [k, v] of keep.l) L[k] = v; SM.on = keep.on; S.shadow = keep.nc; if (typeof xlF !== 'undefined') xlF = -1; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(vp[0], vp[1], vp[2], vp[3]); BE._own = false; KIT.matDraw = fl; KIT._beg0(); KIT.end(); }      // eslint-disable-line no-global-assign
  return ok ? { w: W, h: H, data: out } : null;
};
BE.canvas = r => { const c = document.createElement('canvas'); c.width = r.w; c.height = r.h; const g = c.getContext('2d'), im = g.createImageData(r.w, r.h), W = r.w * 4; for (let y = 0; y < r.h; y++) im.data.set(r.data.subarray((r.h - 1 - y) * W, (r.h - y) * W), y * W); g.putImageData(im, 0, 0); return c; };
// 小圖：同一個姿勢畫兩次（黑底、白底），差就是透明度，毛邊乾淨
BE.snap = function (kind, stage, size, o) {
  o = o || {}; const D = BE.defs[kind], y = stage === 'young'; if (!D || !KIT.ready(D.id + (y ? '_y' : ''))) { if (D) BE.want(kind, y ? 'young' : 'grown'); return null; } const M = KIT.models[D.id + (y ? '_y' : '')], vk = stage === 'spirit' ? (o.look || 'a') : ''; if (vk && !M.paints.has(vk)) { const Q = M.pend || (M.pend = {}); if (!Q[vk]) { Q[vk] = true; KIT.later(KIT.paint(M, M.def.variants[vk]), b => M.paints.set(vk, b)); } return null; }      // 每一幀都會來問：同一套毛色只排一次
  const b = BE.create(kind, stage, { seed: .37, look: o.look, x: 0, y: 0, z: 0, yaw: 0 }); LIST.splice(LIST.indexOf(b), 1); b.eyeAt = { x: .5, y: b.h * .8, z: 3 }; b.fidT = 1e9; b.set(o.action || 'idle'); const t0 = XX.time; let A0 = null, B0 = null; const f = D.frame || {}, H = b.h * (f.size || 1.3), q = { w: size, h: size, yaw: o.yaw == null ? .55 : o.yaw, pitch: .16, at: [0, b.h * (f.y || .5) + (D.air ? D.air(b, 0) : 0), 0], size: H, fov: .3 };
  try { for (let i = 0; i < 40; i++) b.tick(.04); for (let i = 0; i < 24; i++) { XX.time += .05; b.tick(.05); put0(b); } A0 = BE.render([b], Object.assign({ bg: [0, 0, 0, 1] }, q)); B0 = BE.render([b], Object.assign({ bg: [1, 1, 1, 1] }, q)); } finally { XX.time = t0; }
  if (!A0 || !B0) return null; const a = A0.data, w = B0.data; for (let i = 0; i < a.length; i += 4) { const al = clamp(255 - max(w[i] - a[i], w[i + 1] - a[i + 1], w[i + 2] - a[i + 2]), 0, 255); a[i + 3] = al; if (al) for (let k = 0; k < 3; k++) a[i + k] = min(255, a[i + k] * 255 / al); } return BE.canvas(A0);
};
const put0 = b => { BE._own = true; KIT._beg0(); put(b, 3, 300, 'high', true); BE._own = false; };
BE._step = put0;
// 看全部：網址加 #beasts，開始遊戲後十四隻排在主角面前，輪流做每一種動作（1 2 3 換幼獸、成獸、靈變）
BE.show = function (stage) {
  const P = S.player, f = P.yaw || 0, inn = XX.interior && XX.interior.active; if (BE._show) for (const b of BE._show) b.dispose(); const L = BE._show = []; BE.kinds.forEach((k, i) => { const r = i / 7 | 0, u = (i % 7 - 3) * 1.35, v = 3 + r * 1.7, x = P.x + sin(f) * v + cos(f) * u, z = P.z + cos(f) * v - sin(f) * u; L.push(BE.create(k, stage || 'grown', { x, z, y: inn ? P.y : hAt(x, z), yaw: f + Math.PI, seed: i + 1 })); });
  if (!BE._showT && XX.reg) { const AC = ['idle', 'sit', 'eat', 'pet', 'happy', 'play', 'work', 'sleepy', 'sleep']; let t = 0, n = 0; BE._showT = true; XX.reg('tick', dt => { if (!BE._show) return; if ((t += dt) > 6) { t = 0; n++; for (const b of BE._show) b.set(AC[n % AC.length]); } for (const b of BE._show) b.tick(dt); }, 'beastShow'); addEventListener('keydown', e => { const s = { Digit1: 'young', Digit2: 'grown', Digit3: 'spirit' }[e.code]; if (s && BE._show) for (const b of BE._show) b.setStage(s, 'b'); }); }
  return L;
};
if (/[#&]beasts\b/.test(location.hash) && XX.on) XX.on('state', s => { if (s === 'play' && !BE._show) setTimeout(() => BE.show(), 1500); });
