// 31-cliff.js — programs of 07-terra.js, the cliff skin (08-cliff-core.js): quadtree of surface-net chunks per world, built in a worker,
// drawn before the terrain (which steps back behind it), shadow casting, plants on the ledges, and the soft push that keeps a flying
// player and the camera out of the grown rock. docs/modules/terra.md
const XX = window.XX, XT = window.XT_SRC;
if (!XX || !XT || !window.XT_CLIFF || !XX.mat) return;
const Cfg = XX.cliff = { on: true, skin: true, plants: true, stats: { chunks: 0, tris: 0, drawn: 0, built: 0, ms: 0, queue: 0 }, worlds: [] };
const TIER = { med: { split: [0, 25, 72], cap: 260 }, high: { split: [18, 45, 114], cap: 420 }, ultra: { split: [62, 160, 380], cap: 1800 } };   // distance below which lod 1 → 0, 2 → 1, 3 → 2
const wanted = () => Cfg.on && XX.game && GQ.q('mat') !== 'low' && !XX.mat.stats.bad, tq = () => qName === 'low' ? 'med' : qName;      // 物件材質 (04-gq.js) decides whether; how far the fine rock reaches stays with 畫質
// 物件材質 raised in play by its own row: the ground stays as it was until the programs are compiled and the rock of this world is prepared, a few ms per frame. (A change of 畫質 goes straight there, as before.)
let hot = false; const L8 = []; Cfg.late = [];   // late: more [vertex, fragment] sources to wait for (32-stones.js)
let prep = null;
function soon() {
  if (!L8.length) L8.push(progLate(XT.TER_VS, XT.TER_FS(false)), progLate(SK_VS, SK_FS), progLate(XT.TER_VS, XT.TER_FS(true)), ...Cfg.late.map(f => progLate(...f()))); let ok = true; for (const f of L8) if (!f()) ok = false; const id = WO.low ? 1 : 0; if (id && !WO.ready) return false;
  if (!worlds[id]) { if (software) return hot = ok; startWorker(); if (!prep || prep.id !== id) prep = { id, g: makeWorldG(id), f: -1 }; if (prep.f !== XX.frame) { prep.f = XX.frame; const t = performance.now(); while (performance.now() - t < 5) if (prep.g.next().done) { prep = null; break; } } return false; }
  return hot = ok;
}
const active = () => wanted() && (hot || !GQ.soft('mat') || soon()); Cfg.live = active;

// ------------------------------------------------------------------ programs
const SK_VS = `layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aK;out vec3 vPos;out vec4 vN;out vec4 vK;void main(){vPos=aP;vN=aN;vK=aK;gl_Position=uVP*vec4(aP,1.);}`;
const SK_FS = `${XT.LIB}
in vec3 vPos;in vec4 vN;in vec4 vK;out vec4 o;
void main(){vec3 P=vPos,N=normalize(vN.xyz),V=normalize(uCam-P);float d=distance(P,uCam);vec3 gm=grassBase(P.xz,.5,.45);
 vec3 Ng=xtGeo(P,N);vec4 k=vK;if(LOWW)k.x*=.5;k.y*=smoothstep(.35,.6,Ng.y);N=Ng;XMat m=xtRock(P,N,d,k,0.,gm);float ao=clamp(vN.w*1.02,0.,1.);m.ao*=LOWW?ao*.5+.5:ao*.8+.2;   // hollows stay readable: bounced light reaches them
 if(d<260.&&Ng.y<.72){vec2 o=normalize(vN.xz+1e-4);float up=hgt(P.xz-o*1.5)-P.y;if(up>-.9&&up<1.6){float gr=mask(P.xz-o*2.2).r;if(gr>.05){   // under the rim: a dark lip of soil and roots, turf hanging over it in strands
  float tx=abs(o.x)>abs(o.y)?P.z:P.x,fd=1.-smoothstep(14.,60.,d),n0=vnoise(vec2(tx*.9,P.y*.4)),s1=mix(.5,vnoise(vec2(tx*7.,P.y*1.1)),fd),s2=mix(.5,vnoise(vec2(tx*31.,P.y*2.6)),1.-smoothstep(5.,18.,d));gr=smoothstep(.05,.30,gr)*smoothstep(-.65,-.2,up);
  float so=gr*(1.-smoothstep(.35+.75*n0,.70+1.0*n0,up+(m.h-.5)*.3));m.alb=mix(m.alb,vec3(.285,.225,.165)*(.65+.55*m.h)*(.85+.3*s2),so*.88);m.rough=mix(m.rough,.95,so);
  float hg=gr*(1.-smoothstep(-.02,.09,up-.05-.62*n0*n0-.55*s1*s1-.22*s2));m.alb=mix(m.alb,gm*mix(vec3(.74,.74,.70),vec3(1.10,1.02,.86),s2)*(.62+.38*smoothstep(.7,-.1,up)),hg);m.n=normalize(mix(m.n,vec3(o.x*.5,.8,o.y*.5),hg*.6));}}}
 if(LOWW&&d<90.)m.ao*=1.-.75*smoothstep(.42,1.,mask(P.xz).a);float sh=treeSh(P,N);vec3 c=xmLight(m.alb,m.n,V,P,m.rough,0.,m.ao,sh);
 c=fog(c,P);if(!LOWW)c=mix(c,uXAMist,smoothstep(XW_CY+7.,XW_CY-10.,P.y+3.*vnoise(P.xz*.03)));o=vec4(c,1.);}`;
const PR = {};
const prog = (k, v, f) => PR[k] || (PR[k] = program(v, f, 'xt-' + k));
(XX.warm = XX.warm || []).push(low => !GQ.bootLow('mat', low) && Cfg.on && XX.game ? [[XT.TER_VS, XT.TER_FS(false)], [SK_VS, SK_FS]] : []);   // [boot] compiled while the terrain is computed
function warm() { if (!wanted()) return; hot = true; prog('ter', XT.TER_VS, XT.TER_FS(false)); prog('skin', SK_VS, SK_FS); }

// ------------------------------------------------------------------ worlds
const worlds = [null, null]; let worker = null, wBusy = 0, wFail = false;
const software = (() => { try { return /swiftshader|llvmpipe|software/i.test(gpuName); } catch (e) { return false; } })();
function maskWorld(o, box) {   // where the skin must stay flat: buildings, falls, caves; and what people walk on whatever its slope
  const { H, N, soft, top } = o, R = 2.6; const px = x => (x - o.ox + o.half) / o.cell, pz = z => (z - o.oz + o.half) / o.cell;
  o.disc = (x, z, r, f) => { const i0 = Math.max(0, Math.floor(px(x - r))), i1 = Math.min(N - 1, Math.ceil(px(x + r))), j0 = Math.max(0, Math.floor(pz(z - r))), j1 = Math.min(N - 1, Math.ceil(pz(z + r))); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot((i - px(x)) * o.cell, (j - pz(z)) * o.cell); if (d <= r) f(j * N + i, d); } };
  for (const s of (XX.solid && XX.solid.sets ? XX.solid.sets() : [])) {
    if (s.hill) continue;                                 // 洞頂上的山坡（99-rsite-1-core.js）：崖皮照長
    if (s.x1 < o.ox - o.half || s.x0 > o.ox + o.half || s.z1 < o.oz - o.half || s.z0 > o.oz + o.half) continue; const T = s.T;
    for (let q = 0; q < s.n * 9; q += 9) {
      const x0 = Math.min(T[q], T[q + 3], T[q + 6]) - R, x1 = Math.max(T[q], T[q + 3], T[q + 6]) + R, z0 = Math.min(T[q + 2], T[q + 5], T[q + 8]) - R, z1 = Math.max(T[q + 2], T[q + 5], T[q + 8]) + R, y0 = Math.min(T[q + 1], T[q + 4], T[q + 7]) - 3, y1 = Math.max(T[q + 1], T[q + 4], T[q + 7]) + 2;
      const i0 = Math.max(1, Math.ceil(px(x0))), i1 = Math.min(N - 2, Math.floor(px(x1))), j0 = Math.max(1, Math.ceil(pz(z0))), j1 = Math.min(N - 2, Math.floor(pz(z1)));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * N + i; if (soft[k] >= 1 && top[k] >= y1) continue; const a = Math.min(H[k], H[k + 1], H[k - 1], H[k + N], H[k - N]), b = Math.max(H[k], H[k + 1], H[k - 1], H[k + N], H[k - N]); if (b > y0 && a < y1) { soft[k] = 1; if (y1 > top[k]) top[k] = y1; } }
    }
  }
}
function makeWorld(id) { const g = makeWorldG(id); let r; while (!(r = g.next()).done); return r.value; }
function* makeWorldG(id) {   // in steps: 99-qingming.js prepares the plain after the boot
  if (worlds[id]) return worlds[id]; if (id && !WO.ready) return null; const n = N * N;
  const o = id ? { H: Float32Array.from(WO.H), N, cell: CELL, half: HALF, ox: WO.x, oz: WO.z, floor: WO.y - 3 } : { H: Float32Array.from(H), N, cell: CELL, half: HALF, ox: 0, oz: 0, floor: XW_CY - 16 };
  if (id && XX.rsite) o.holes = XX.rsite.cliffHoles; o.soft = new Float32Array(n); o.top = new Float32Array(n).fill(-1e9); o.paths = new Uint8Array(n); yield; maskWorld(o); yield; const mark = (x, z, r, v) => o.disc(x, z, r, (k, d) => { const t = v * Math.min(1, (r - d) / 3 + .3); if (t > o.soft[k]) o.soft[k] = t; o.top[k] = 1e9; });
  if (!id) {
    const W = XX.world; for (const p of W.paths) for (let s = 0; s < p.pts.length - 1; s++) { const a = p.pts[s], b = p.pts[s + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), m = Math.ceil(L / 1.5) || 1; for (let q = 0; q <= m; q++) { const t = q / m; o.disc(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, p.w * .5 + 1.7, k => { o.paths[k] = 1; }); } }
    for (const w of W.waterfalls) { const fx = Math.sin(w.yaw || 0), fz = Math.cos(w.yaw || 0); for (let q = -2; q <= 4; q++) mark(w.x + fx * q * 2, w.z + fz * q * 2, (w.width || 6) * .5 + 5.5, 1); } mark(WF.x, WF.z, WF.width * .5 + 7, 1);
  } else {
    const Q = XX.qingming; for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { if (i === 2 && !(j & 63)) yield; const x = WO.x - HALF + i * CELL, z = WO.z - HALF + j * CELL; if (Q.occupied(x, z)) mark(x, z, 5, 1); }
    for (const id2 in Q.spots) { const s = Q.spots[id2]; if (s && s.cave != null) { const w = Q.spot(id2); if (w) mark(w.x, w.z, 34, 1); } }
  }
  yield; if (worlds[id]) return worlds[id]; const core = XT_CLIFF(); yield* core.initG(o); if (worlds[id]) return worlds[id]; const w = worlds[id] = { id, o, core, map: new Map(), list: [], roots: N * CELL / 128 };
  tell(w); Cfg.worlds[id] = w; return w;
}
// the worker must have a world before it is asked for a chunk of it, whichever of the two was made first
// (a phone boots at 低, so the world can be made before the worker starts)
function tell(w) { if (!worker || w.told === worker) return; const o = w.o; w.told = worker; worker.postMessage({ t: 'init', w: w.id, o: { H: o.H, N, cell: CELL, half: HALF, ox: o.ox, oz: o.oz, floor: o.floor, soft: o.soft, top: o.top, paths: o.paths, holes: o.holes } }); }
function dropWorker() { wFail = true; if (worker) worker.terminate(); worker = null; wBusy = 0; ready.length = 0; for (const w of worlds) if (w) for (const c of w.map.values()) if (c.st === 1) c.st = 0; }   // the main thread builds from here on
Cfg.make = makeWorld; Cfg.prepare = function* (id) { if (active()) { startWorker(); yield* makeWorldG(id); } };
function startWorker() {
  if (worker || wFail || software) return; try {
    const src = 'const F=' + window.XT_CLIFF.toString() + ';const W={};onmessage=e=>{const m=e.data;if(m.t==="init"){(W[m.w]=F()).init(m.o);return}let r=null,er=null;const t=performance.now();try{r=W[m.w].chunk(m.l,m.x,m.z)}catch(x){er=String(x)}postMessage({w:m.w,k:m.k,r,er,ms:performance.now()-t},r?[r.v,r.i.buffer].concat(r.pl?[r.pl.buffer]:[]):[])}';
    const u = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); worker = new Worker(u);
    worker.onmessage = e => { const m = e.data, w = worlds[m.w]; if (m.er) { console.warn('[cliff worker]', m.er); dropWorker(); return; } wBusy--; if (w) ready.push([w, m.k, m.r, m.ms]); };
    worker.onerror = dropWorker;
  } catch (e) { wFail = true; worker = null; }
}
const ready = [];
// chunk states: 0 wanted, 1 being built, 2 empty, 3 on the GPU
const keyOf = (l, x, z) => l * 1e6 + z * 1000 + x;
function get(w, l, x, z) { const k = keyOf(l, x, z); let c = w.map.get(k); if (!c) w.map.set(k, c = { k, l, x, z, st: 0, use: 0, d: 0, y0: 0, y1: 0, x0: w.o.ox - HALF + x * 16 * (1 << l), z0: w.o.oz - HALF + z * 16 * (1 << l), s: 16 * (1 << l), vao: null, n: 0, pl: null }); return c; }
function upload(c, r, ms) {
  Cfg.stats.built++; Cfg.stats.ms += ms; if (!r) { c.st = 2; return; }
  c.vao = gl.createVertexArray(); gl.bindVertexArray(c.vao); c.vb = buf(new Uint8Array(r.v)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 20, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
  c.ib = buf(r.i, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); c.n = r.i.length; c.ty = r.i instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; c.y0 = r.y0; c.y1 = r.y1; c.pl = r.pl; c.st = 3; Cfg.stats.chunks++; Cfg.stats.tris += c.n / 3;
}
function drop(w, c) { if (Cfg.dropPlants) Cfg.dropPlants(c); if (c.vao) { gl.deleteVertexArray(c.vao); gl.deleteBuffer(c.vb); gl.deleteBuffer(c.ib); Cfg.stats.chunks--; Cfg.stats.tris -= c.n / 3; } w.map.delete(c.k); }
let cur = null, wants = [], frame = 0;
const dist = (c, p) => { const dx = Math.max(c.x0 - p[0], 0, p[0] - c.x0 - c.s), dz = Math.max(c.z0 - p[2], 0, p[2] - c.z0 - c.s), dy = c.st === 3 ? Math.max(c.y0 - p[1], 0, p[1] - c.y1) : 0; return Math.sqrt(dx * dx + dz * dz + dy * dy); };
function visit(w, l, x, z, p, sp) {
  const c = get(w, l, x, z); c.use = frame; const d = c.d = dist(c, p); if (c.st === 0) wants.push(c); if (l === 3 && c.st < 2) w.full = false; if (c.st === 2) return true;
  if (l > 0 && d < sp[l - 1] && c.st === 3) {
    let all = true; const kids = []; for (let q = 0; q < 4; q++) { const e = get(w, l - 1, x * 2 + (q & 1), z * 2 + (q >> 1)); e.use = frame; e.d = dist(e, p); if (e.st < 2) { all = false; if (e.st === 0) wants.push(e); } kids.push(e); }
    if (all) { for (const e of kids) visit(w, l - 1, e.x, e.z, p, sp); return true; }
  }
  if (c.st === 3) w.list.push(c); return true;
}
function build(w, c) { const t = performance.now(); let r = null; try { r = w.core.chunk(c.l, c.x, c.z); } catch (e) { XX.logErr('cliff chunk', e); } upload(c, r, performance.now() - t); }
function select() {   // once a frame: choose, request, upload
  if (cur && cur.f === XX.frame && cur.w === (WO.low ? 1 : 0) && !software) return cur.wo; frame++; const id = WO.low ? 1 : 0; let w = worlds[id];
  if (!w) { startWorker(); w = makeWorld(id); if (!w) return null; }
  for (let k = 0; k < 6 && ready.length; k++) { const [a, b, r, ms] = ready.shift(), c = a.map.get(b); if (c && c.st === 1) upload(c, r, ms); }
  const T = TIER[tq()] || TIER.high, sp = T.split, p = S.cam.pos, sync = !worker, t0 = performance.now();
  for (let pass = 0; pass < (sync ? 6 : 1); pass++) {
    w.list.length = 0; wants.length = 0; w.full = true; for (let z = 0; z < w.roots; z++) for (let x = 0; x < w.roots; x++) visit(w, 3, x, z, p, sp);
    if (!wants.length) break; wants.sort((a, b) => (b.l - a.l) || (a.d - b.d)); if (!sync) break;
    const lim = software ? 9000 : 6; for (const c of wants) { build(w, c); if (performance.now() - t0 > lim) break; } if (performance.now() - t0 > lim) break;
  }
  if (worker) tell(w);
  if (worker) for (const c of wants) { if (wBusy > (w.full ? 4 : 63)) break; c.st = 1; wBusy++; worker.postMessage({ w: w.id, k: c.k, l: c.l, x: c.x, z: c.z }); }
  Cfg.stats.queue = wants.length;
  if (w.map.size > T.cap * 3 || Cfg.stats.chunks > T.cap) { const old = [...w.map.values()].filter(c => c.use < frame - 120 && c.l < 3 && c.st !== 1).sort((a, b) => a.use - b.use); for (const c of old.slice(0, 40)) drop(w, c); }
  cur = { f: XX.frame, w: id, wo: w }; return w;
}
function drawSkin(w) {
  const p = prog('skin', SK_VS, SK_FS); gl.useProgram(p); setCommon(p); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); w.list.sort((a, b) => a.d - b.d); let n = 0;
  for (const c of w.list) { if (!boxVisible(c.x0 - 1, c.y0 - 1, c.z0 - 1, c.x0 + c.s + 1, c.y1 + 1, c.z0 + c.s + 1)) continue; gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, c.n, c.ty, 0); stats.draws++; n += c.n / 3; }
  gl.disable(gl.CULL_FACE); Cfg.stats.drawn = n;
}

// ------------------------------------------------------------------ engine hooks
// XT_ground(lowW, refl): the mountain world's ground (engine render / reflection pass). true = drawn here. In the plain only the skin is drawn here; 99-qingming.js draws its own mesh with XT_terProg.
window.XT_terProg = function (refl) { if (!active()) return null; const p = refl ? prog('refl', XT.TER_VS, XT.TER_FS(true)) : prog('ter', XT.TER_VS, XT.TER_FS(false)); gl.useProgram(p); setCommon(p); return p; };
let rGrid = null;   // the half-size mirror gets a quarter of the ground triangles
function coarse(n) { const P = new Float32Array((n + 1) * (n + 1) * 3), I = new Uint32Array(n * n * 6); let q = 0; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { P[q++] = i / n * 2 - 1; P[q++] = j / n * 2 - 1; q++; } q = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; I[q++] = a; I[q++] = c; I[q++] = b; I[q++] = b; I[q++] = c; I[q++] = d; } const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, buf(P), 3); buf(I, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { v, n: I.length }; }
// the camera's own grid: 1 m steps out to 48 m (they stay on the metre, so nothing swims), then growing to 700 m; drawn in runs of the tiles that are in view
let tGrid = null; const GH2 = 176, TL2 = 32;
function groundGrid() {
  const X = new Float64Array(GH2 * 2 + 1), M = GH2 * 2, nt = M / TL2; let d = 1, x = 0; const q = 1.0214; for (let i = 1; i <= GH2; i++) { if (i > 48) d *= q; x += d; X[GH2 + i] = x; X[GH2 - i] = -x; }
  const P = new Float32Array((M + 1) * (M + 1) * 3), I = new Uint32Array(M * M * 6); let k = 0; for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) { P[k++] = X[i]; P[k++] = X[j]; k++; }
  k = 0; for (let tj = 0; tj < nt; tj++) for (let ti = 0; ti < nt; ti++) for (let j = tj * TL2; j < tj * TL2 + TL2; j++) for (let i = ti * TL2; i < ti * TL2 + TL2; i++) { const a = j * (M + 1) + i, b = a + 1, c = a + M + 1, e = c + 1; I[k++] = a; I[k++] = c; I[k++] = b; I[k++] = b; I[k++] = c; I[k++] = e; }
  const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, buf(P), 3); buf(I, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { v, X, nt };
}
function drawGround(cx, cz) {
  const G = tGrid = tGrid || groundGrid(), n = G.nt, X = G.X, T6 = TL2 * TL2 * 6; gl.bindVertexArray(G.v); let a = -1, b = 0; const go = () => { if (a >= 0) { gl.drawElements(gl.TRIANGLES, (b - a) * T6, gl.UNSIGNED_INT, a * T6 * 4); stats.draws++; } a = -1; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (boxVisible(cx + X[i * TL2] - 1, -90, cz + X[j * TL2] - 1, cx + X[i * TL2 + TL2] + 1, 520, cz + X[j * TL2 + TL2] + 1)) { if (a < 0) a = k; b = k + 1; } else if (a >= 0 && (i > 1 || k - b > 2)) go(); }
  go();
}
window.XT_inset = () => { const w = worlds[WO.low ? 1 : 0]; return Cfg.skin && w && w.full ? .5 : 0; };
window.XT_ground = function (lowW, refl) {
  if (!active()) return false; let w = null; if (!refl && Cfg.skin) { w = select(); } if (lowW) { if (w) drawSkin(w); return true; }
  const p = XT_terProg(refl), sn = 8, c = S.cam.pos; const gx = Math.round(c[0] / sn) * sn, gz = Math.round(c[2] / sn) * sn; gl.uniform4f(p.u('uXT'), gx, gz, refl ? 0 : 2, w && w.full ? .5 : 0);   // no step back before the skin is there
  if (refl) { rGrid = rGrid || coarse(192); gl.bindVertexArray(rGrid.v); gl.drawElements(gl.TRIANGLES, rGrid.n, gl.UNSIGNED_INT, 0); stats.draws++; } else drawGround(gx, gz); if (w) drawSkin(w); return true;      // [perf] on open ground the skin runs under the terrain: after it, only its cliffs are shaded
};
let dp = null;
XX.drawShadow.push(function cliffShadow(c) {
  if (c.low || !active() || !Cfg.skin || !cur || (tq() === 'med' && c.i === 0)) return; const w = worlds[WO.low ? 1 : 0]; if (!w) return;
  dp = dp || XX.depthProg('layout(location=0) in vec3 aP;void main(){gl_Position=uVP*vec4(aP,1.);}', 'cliffShadow'); gl.useProgram(dp); setCommon(dp);
  for (const k of w.list) { const r = Math.hypot(k.s * .72, (k.y1 - k.y0) * .5); if (c.i < 2 && k.d > c.r * 1.6) continue; if (!c.vis(k.x0 + k.s / 2, (k.y0 + k.y1) / 2, k.z0 + k.s / 2, r)) continue; gl.bindVertexArray(k.vao); gl.drawElements(gl.TRIANGLES, k.n, k.ty, 0); stats.draws++; }
});

// ------------------------------------------------------------------ the grown rock and the hero / camera
function air(x, y, z) { const w = worlds[y < WO.cy && WO.ready ? 1 : 0]; return w ? w.core.field(x, y, z) : 9; }
Cfg.air = air;
XX.tick.push(function cliffPush() {
  if (!active() || !Cfg.skin) return; const P = S.player; if (!P || P.onRaft) return; const w = worlds[P.y < WO.cy && WO.ready ? 1 : 0]; if (!w) return;
  if (P.air || P.fly) for (let k = 0; k < 3; k++) {
    const y = P.y + .9, a = air(P.x, y, P.z); if (a > .3) break; const e = .4, gx = air(P.x + e, y, P.z) - a, gz = air(P.x, y, P.z + e) - a, l = Math.hypot(gx, gz); if (l < 1e-4) break; const m = Math.min(.3 - a, .5); P.x += gx / l * m; P.z += gz / l * m; const vn = (P.vx * gx + P.vz * gz) / l; if (vn < 0) { P.vx -= vn * gx / l; P.vz -= vn * gz / l; }
  }
});
XX.lateTick.push(function cliffCam() {
  if (!active() || !Cfg.skin) return; const c = S.cam.pos, P = S.player; if (!c || !P || air(c[0], c[1], c[2]) > .22) return;
  const tx = P.x, ty = P.y + 1.4, tz = P.z; for (let k = 1; k <= 12; k++) { const t = k / 12, x = c[0] + (tx - c[0]) * t, y = c[1] + (ty - c[1]) * t, z = c[2] + (tz - c[2]) * t; if (air(x, y, z) > .25) { c[0] = x; c[1] = y; c[2] = z; return; } }
});
XX.onReady(() => { if (!wanted()) return; const t = performance.now(); startWorker(); warm(); Cfg.stats.boot = [Math.round(performance.now() - t), 0]; }, 'cliff');
// after every onReady callback: 40-arch.js and 44-townshade.js hand their triangles to XX.solid in theirs, and maskWorld() keeps the skin off them
XX.on('ready', () => { if (!active()) return; const t = performance.now(), c = S.cam.pos, c0 = [c[0], c[1], c[2]]; makeWorld(0); if (worker) { c[0] = S.player.x; c[1] = S.player.y + 3; c[2] = S.player.z; select(); c[0] = c0[0]; c[1] = c0[1]; c[2] = c0[2]; }   /* the worker starts behind the loading screen */ if (Cfg.stats.boot) Cfg.stats.boot[1] = Math.round(performance.now() - t); });
Cfg.flush = () => { const w = worlds[WO.low ? 1 : 0]; if (!w) return 0; for (let k = 0; k < 8; k++) { w.list.length = 0; wants.length = 0; frame++; const sp = (TIER[tq()] || TIER.high).split; for (let z = 0; z < w.roots; z++) for (let x = 0; x < w.roots; x++) visit(w, 3, x, z, S.cam.pos, sp); const l = wants.filter(c => c.st === 0); if (!l.length) break; for (const c of l) build(w, c); } return w.list.length; };
Cfg.debug = () => Object.assign({}, Cfg.stats, { list: cur ? cur.wo.list.length : 0, map: cur ? cur.wo.map.size : 0, worker: !!worker });
