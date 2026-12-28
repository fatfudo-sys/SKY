// 99-rz-mz-e9-4-spoils.js — 首領的周邊：血池漲退的水面（自己的一支小著色器）、打完升起來的寶箱、裝備與首通的小東西、聲音。
//   · 水面讀 XX.mzBoss.tide 的 lo、hi、up；造景的人若自己畫潮水，設 XX.mzBoss.drawTide = false 就好，數字照讀。只寫顏色、反光與聲音。
//   · 寶箱：打贏的那一刻內容就記在 run.keep.box，開了才拿；沒開就離開、斷線或重整，都會自動補給，不會少一件。
const XX = window.XX, O = XX && XX.mzBoss, C = XX && XX.combat, TL = XX && XX.townLife, K = XX && XX.qzKit, R = XX && XX.rsite; if (!O || !K || !R) return;
const P = S.player, FX = XX.fx || {}, TU = O.tune, TD = O.tide, rnd = Math.random, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, MD = () => XX.modi, M = K.M;
const fx = (k, o) => { try { return FX[k] ? FX[k](o) : null; } catch (e) { return null; } };

// ================= 潮水：下臺一片、上臺一片、擋土牆上往上爬的水 =================
O.drawTide = true;      // 低潮的水面由血池自己的水畫（e8-4，O.drawLow = false），這裡只畫高臺那圈、牆上的水幕、腳下的一灘
 let pr = null, va = null, bad = false; const RNG = [];
const VS = `layout(location=0) in vec4 aQ;uniform vec4 mzC;uniform vec4 mzL;uniform vec4 mzM;out vec3 vP;out vec4 vQ;
void main(){float a=aQ.x,r=aQ.y,k=aQ.z;float s=sin(a),c=cos(a);float R=mzM.y>0.?r*mzM.y:r;vec3 p=vec3(mzC.x+s*R,0.,mzC.z+c*R);float w=sin(r*.55-uTime*1.4+a*3.)*.035+sin(a*17.+uTime*1.1)*.025;
 if(k<.5)p.y=mzC.y+mzL.x+(mzM.y>0.?0.:w*step(r,37.6));else if(k<1.5)p.y=mzC.y+mzL.y+w*step(38.6,r);else p.y=mzC.y+aQ.w*mzL.w;vP=p;vQ=vec4(a,r,k,aQ.w);gl_Position=uVP*vec4(p,1.);}`;
const FS = `in vec3 vP;in vec4 vQ;out vec4 o;uniform vec4 mzC;uniform vec4 mzL;uniform vec4 mzM;
float h2(vec2 p){return vnoise(p)*.55+vnoise(p*2.13+7.)*.3+vnoise(p*4.4+3.)*.15;}
void main(){vec2 q=vP.xz-mzC.xz;float r=vQ.y,k=vQ.z,T=uTime;vec3 V=normalize(uCam-vP);
 if(k>1.5){float y=vQ.w*mzL.w,x=vQ.x*37.85,b=vnoise(vec2(x*.42,T*.16)),e=mzL.z*(4.6+1.6*b)-y,f=vnoise(vec2(x*.9+(vnoise(vec2(x*.3,y*.5-T*.7))-.5)*1.4,y*.22-T*.55)),g=vnoise(vec2(x*2.6+f*2.,y*.16-T*.95));
  float al=smoothstep(.0,.5,e)*.94,hi=pow(max(1.-abs(g-.5)*5.,0.),3.);if(al<.03)discard;      // 一整片水幕平平地往上滑：長的、直的光，不是斑點
  vec3 c=mix(vec3(.060,.007,.014),vec3(.22,.022,.032),smoothstep(.2,.8,f))+vec3(1.,.66,.42)*(hi*.14+smoothstep(.42,.0,e)*.42);o=vec4(fog(c,vP),al*.90);return;}
 vec2 e=vec2(.16,0.),m=q*.34+vec2(T*.13,-T*.10),b=q*.13-vec2(T*.05,T*.06);float fd=1./(1.+length(uCam-vP)*.045),a0=vnoise(m)+vnoise(b)*2.2;vec2 g=vec2(vnoise(m+e)+vnoise(b+e*.4)*2.2-a0,vnoise(m+e.yx)+vnoise(b+e.yx*.4)*2.2-a0)/.16;vec3 N=normalize(vec3(-g.x*.10*fd,1.,-g.y*.10*fd));
 float F=.03+.82*pow(1.-clamp(dot(N,V),0.,1.),4.);vec3 R=reflect(-V,N);
 float dep=mzM.y>0.?.45:k<.5?mzL.x-(r<14.?.3:r<26.?-3.:0.):mzL.y-4.;
 vec3 c=mix(vec3(.19,.016,.022),vec3(.075,.006,.012),clamp(dep*.55+.25,0.,1.))*(.75+.5*h2(q*.22));
 float rip=0.;for(int i=0;i<3;i++){vec2 id=floor(q*.21)+float(i)*vec2(3.7,1.9),cp=(id+hash22(id))/.21;float ph=fract(T*.34+hash12(id*1.7)),d=length(q-cp);rip+=smoothstep(.10,.0,abs(d-ph*2.8))*(1.-ph)*.6;}      // 有東西從水裡往上滴，留下一圈一圈
 vec3 lamp=vec3(1.,.62,.44);c+=lamp*(pow(max(R.y,0.),3.)*F*.95+pow(max(1.-abs(R.y-.42)*3.,0.),4.)*.07)+lamp*rip*.13;
 float lace=pow(max(1.-abs(vnoise(q*.55+vnoise(q*.3+T*.07)*2.+T*.05)-.5)*14.,0.),2.)*fd;c+=vec3(.95,.60,.40)*lace*.24;
 float sh=1.-smoothstep(.0,.42,dep),edge=k<.5?smoothstep(36.7,37.9,r):1.-smoothstep(38.0,39.6,r);c+=vec3(1.,.72,.58)*max(sh*.30*step(0.,dep),edge*.26)*(.7+.5*vnoise(q*1.1-T*.3));      // 水邊一道淺金的沫線
 c+=lamp*mzM.x*(.05+.10*vnoise(q*.3+vec2(0.,T*.3)));if(mzM.y>0.){float ed=smoothstep(33.5,30.,r+3.*vnoise(q*2.2+T*.3));c=c*vec3(.18,.45,.8)+vec3(.034,.016,.036)+vec3(1.,.70,.44)*(1.-ed)*.22;}      // 腳下這一灘是暗的鏡子，帶一道金邊，不是紅的
 o=vec4(fog(c,vP),clamp(.90*smoothstep(-.02,.10,dep+.02+.05*h2(q*1.3))*(mzM.y>0.?mzM.z*smoothstep(38.,31.+5.*vnoise(q*2.2+T*.3),r):1.),0.,.93));}`;
function init() {
  pr = program(VS, FS, 'mzTide'); const D = [], ring = (r0, r1, n, m, k) => { const i0 = D.length / 24; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = r0 + (r1 - r0) * j / m, q = r0 + (r1 - r0) * (j + 1) / m; for (const [x, y] of [[a, p], [a, q], [b, q], [a, p], [b, q], [b, p]]) D.push(x, y, k, 0); } RNG.push([i0 * 6, D.length / 4 - i0 * 6]); };
  ring(.01, 37.95, 72, 10, 0); ring(38, 52.6, 72, 5, 1); const i0 = D.length / 4; for (let i = 0; i < 96; i++) for (let j = 0; j < 4; j++) { const a = i / 96 * TAU, b = (i + 1) / 96 * TAU, y = j / 4, z = (j + 1) / 4; for (const [x, v] of [[a, y], [b, y], [b, z], [a, y], [b, z], [a, z]]) D.push(x, 37.85, 2, v); } RNG.push([i0, D.length / 4 - i0]);
  va = gl.createVertexArray(); gl.bindVertexArray(va); const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(D), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
}
function drawTide() {
  if (!O.drawTide || bad) return; const s = MD().live, wet = TD.lo > .004 || TD.hi > .004 || TD.up > .01, e = O.live.find(q => q.type === 'mz_shade'), up = e ? e.alive === false ? 1 + 1.2 * min(1, max(0, e.dieT || 0) / 2.5) : e.rise > 0 ? min(1, e.rise * 5) * (1 + .9 * sin(min(1, e.rise) * PI)) : 0 : 0, pud = up > 0 && !(O.waterAt(Math.hypot(e.x - (s ? s.x : 0), e.z - (s ? s.z : 0))) > (e.gy0 || 0) - (s ? s.y : 0) - .1);
  if (!s || !MD().pool || !(wet || pud)) return; if (!pr) try { init(); } catch (er) { bad = true; XX.logErr('mzTide', er); return; }
  const g = MD().pool; gl.useProgram(pr); setCommon(pr); gl.uniform4f(pr.u('mzC'), s.x, s.y, s.z, 0); gl.uniform4f(pr.u('mzL'), O.waterAt(0), TD.hi > .004 ? g.up + TU.high * TD.hi : -50, TD.up || 0, g.up + .25); gl.uniform4f(pr.u('mzM'), TD.mode === 'bell' ? .6 + .4 * sin(XX.time * 5) : TD.mode === 'in' ? 1 : .25, 0, 0, 0);
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(va); const D = i => { gl.drawArrays(gl.TRIANGLES, RNG[i][0], RNG[i][1]); stats.draws++; stats.tris += RNG[i][1] / 3; };
  if (TD.lo > .004 && O.drawLow !== false) D(0); if (TD.hi > .004) D(1); if (TD.up > .01) D(2);
  if (pud) { const a = e.alive === false ? 1 - max(0, ((e.dieT || 0) - 3.2) / 1.8) : 1; gl.uniform4f(pr.u('mzC'), e.x, (e.gy0 || s.y) + .06, e.z, 0); gl.uniform4f(pr.u('mzL'), 0, 0, 0, 1); gl.uniform4f(pr.u('mzM'), .5, 2.7 * up / 37.95, max(0, a), 0); if (a > .01) D(0); }      // 她站的地方總有一小灘水：起身時漫開，倒下時又漫開再退
  gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
}

// ================= 寶箱 =================
let box = null;
const chestBody = b => { b.mat(M.IRON, [.52, .47, .48], .95).aux(0); b.box(0, 0, 0, 1.70, .16, 1.08, { ch: .03 }); b.mat(M.WOOD || M.STONE, [.62, .27, .20]); b.box(0, .14, 0, 1.52, .66, .92, { ch: .03 }); b.mat(M.BRONZE, [.92, .70, .42], 1.1); for (const x of [-.66, .66]) b.box(x, .12, 0, .13, .72, .98, { ch: .02 }); b.box(0, .70, 0, 1.58, .10, .98, { ch: .02 }); for (const x of [-.66, .66]) for (const z of [-.42, .42]) b.box(x, -.02, z, .22, .16, .22, { ch: .03 }); b.mat(M.GLOW, [1, .70, .34]).aux(0); b.box(0, .785, 0, 1.26, .03, .70, {}); };      // 箱裡的光，蓋子蓋著看不見
const chestLid = b => { b.mat(M.WOOD || M.STONE, [.68, .30, .22]).aux(0); b.box(0, .02, .47, 1.52, .20, .92, { ch: .04 }); b.box(0, .20, .47, 1.40, .14, .70, { ch: .05 }); b.mat(M.BRONZE, [.92, .70, .42], 1.1); for (const x of [-.66, .66]) { b.box(x, .0, .47, .13, .25, .98, { ch: .02 }); b.box(x, .22, .47, .13, .15, .74, { ch: .02 }); } b.box(0, -.12, .955, .30, .34, .07, { ch: .02 }); b.mat(M.GLOW, [1, .62, .26]).aux(0); b.box(0, .0, .99, .07, .11, .03, {}); };

function items(run) {      // 內容當下就定下來：首領裝備一件、傷藥幾顆；第一層首通多一把鑰匙
  const L = [], pl = XX.player, GG = XX.gearGen; try { const q = GG && GG.dropFor && GG.dropFor('boss', { lv: pl.lv | 0, zone: null, realm: pl.tier | 0, owned: TL && TL.state && TL.state.heir, force: true }); if (q) L.push({ g: q, n: q.name || '' }); } catch (e) { XX.logErr('mzBoss.gear', e); }
  if (TL && TL.items && TL.items.pill_14) L.push({ i: 'pill_14', k: 2 + (run.dif | 0) });      // 大還丹：不給九轉還魂，那個還會加修為
  if (TL && TL.items && TL.items.mzToken) L.push({ i: 'mzToken', k: 2 + (run.dif | 0) });
  if (run.F.f === 1 && TL && TL.items && !(TL.has && TL.has('mzKey'))) L.push({ i: 'mzKey', k: 1 }); return L;
}
if (TL && TL.items && !TL.items.mzKey) TL.items.mzKey = { name: '吊籠的鑰匙', kind: 'quest', sell: 0, desc: '一把很沉的鐵鑰匙，柄上刻著「迎客」。握久了，手心是涼的' };
function pay(L, quiet) {
  const got = []; for (const q of L || []) try { if (q.g) { const u = TL && TL.giveGear && TL.giveGear(q.g); if (u) got.push(TL.items && TL.items[u] && TL.items[u].name || q.g.name || '一件裝備'); } else if (TL.give(q.i, q.k || 1)) got.push(TL.items[q.i].name + ((q.k || 1) > 1 ? ' ×' + q.k : '')); } catch (e) { XX.logErr('mzBoss.pay', e); }
  try { if (C.save) C.save(); } catch (e) { /* storage */ } if (got.length && !quiet) try { XX.ui.banner('寶箱', got.join('、')); } catch (e) { /* hud */ } else if (got.length) try { XX.ui.toast('首領的寶箱已經替你收好：' + got.join('、')); } catch (e) { /* hud */ } return got;
}
function chestUp(run, x, z, yaw, fresh) {
  const s = run.s, y = s.o.h(x, z) + s.y; if (box) chestOff(); const a = R.mover({ x: x + s.x, y, z: z + s.z, yaw, r: 1.4, far: 70, build: chestBody }), q = [x + s.x - sin(yaw) * .46, z + s.z - cos(yaw) * .46], b = R.mover({ x: q[0], y: y + .80, z: q[1], yaw, r: 1.4, far: 70, solid: false, build: chestLid }); s.movers.push(a, b); box = { run, a, b, y, x, z, t: fresh ? 0 : 9, open: 0, done: false };
  if (fresh) { fx('circle', { x: a.x, y: y + .05, z: a.z, r: 2.6, style: 0, element: 'holy_zen', dur: 3, a: .8, rot: .6 }); fx('pillar', { x: a.x, y, z: a.z, r: 1.1, taper: .4, h: 9, style: 1, element: 'holy_zen', dur: 2.6, a: .7 }); O.sound('chest', a.x, a.z); }
  MD().act({ id: 'mz_chest_' + run.F.f, x: x + sin(yaw) * 1.1, z: z + cos(yaw) * 1.1, r: 2.6, label: '打開寶箱', when: () => box && !box.done, onInteract: openBox });
}
function chestOff() { if (!box) return; for (const m of [box.a, box.b]) { const L = box.run.s.movers, i = L.indexOf(m); if (i >= 0) L.splice(i, 1); R.moverOff(m); } box = null; }
function openBox() {
  if (!box || box.done) return; const k = box.run.keep, L = k.box; if (!L) return; box.done = true; k.box = 0; MD().note(); box.open = .001; O.sound('open', box.a.x, box.a.z); try { FX.burst(box.a.x, box.y + 1, box.a.z, 1.8, 'holy_zen', 1); } catch (e) { /* fx */ } for (let i = 0; i < 22; i++) if (typeof spawnPart === 'function') { const a = rnd() * TAU; spawnPart(box.a.x + cos(a) * .4, box.y + .8, box.a.z + sin(a) * .3, cos(a) * .7, 1.6 + rnd() * 2, sin(a) * .7, [1, .82, .5], .06, 1, 1.4, 5); } setTimeout(() => pay(L), 650);
}
O.openBox = openBox; try { Object.defineProperty(O, 'box', { get: () => box, configurable: true }); } catch (e) { /* 已經有了 */ }
const SPOT = { 1: [0, 34, PI], 8: [0, 0, PI] };
function won(e, run) {
  if (!run) return; const k = run.keep, f = run.F.f, sp = SPOT[f]; if (!sp) return; if (e && k.box == null) { k.box = items(run); MD().note(); } if (!k.box) return;
  const go = () => { if (MD().run === run && MD().live) chestUp(run, sp[0], sp[1], sp[2], !!e); }; if (e) box = null, wait = { t: f === 8 ? 5.2 : 4.2, go }; else go();
}
let wait = null;
function tick(dt) {
  if (wait && (wait.t -= dt) <= 0) { const g = wait.go; wait = null; g(); } if (!box) return; box.t += dt; const u = min(1, box.t / 1.5), q = 1 - (1 - u) ** 3; box.a.y = box.y - (1 - q) * 1.5; box.b.y = box.a.y + .80; if (box.open) { box.open = min(1, box.open + dt * 1.5); const o = box.open, e = o * o * (3 - 2 * o); box.b.pit = -1.75 * e; }
}
function leave() { const r = MD().run; wait = null; if (r && r.keep && r.keep.box) { const L = r.keep.box; r.keep.box = 0; pay(L, true); MD().note(); } chestOff(); }
XX.onReady(() => { const m = MD(); if (!m || !m.floor) return; for (const f of [1, 8]) m.floor('well', f, { gear: false, bossDown: won, tick, leave }); m.floor('well', 8, { drawFx: drawTide }); (XX.warm = XX.warm || []).push(() => [[VS, FS]]); }, 'mzSpoils');

// ================= 聲音 =================
const NB = {}, noise = sec => { const k = sec + '@' + AC.sampleRate; if (NB[k]) return NB[k]; const b = AC.createBuffer(1, AC.sampleRate * sec | 0, AC.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = rnd() * 2 - 1; return NB[k] = b; };
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const tone = (t, o, f0, f1, a, p, d, ty) => { const s = AC.createOscillator(), g = AC.createGain(); s.type = ty || 'sine'; s.frequency.setValueAtTime(f0, t); if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(g); g.connect(o); s.start(t); s.stop(t + a + d + .05); };
const hiss = (t, o, f0, f1, q, a, p, d, ty) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise(2); s.loop = true; b.type = ty || 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(b); b.connect(g); g.connect(o); s.start(t, rnd()); s.stop(t + a + d + .05); };
const clink = (t, o, p, k) => { for (const f of [1870, 2790, 4130]) tone(t + rnd() * .008, o, f * (k || 1) * (1 + rnd() * .05), f * (k || 1), .002, p * .3, .07 + rnd() * .09, 'triangle'); };
const bell = (t, o, f, p, d) => { for (const [k, a, l] of [[1, 1, 1], [2.01, .55, .7], [2.76, .5, .55], [5.4, .22, .3], [.5, .4, 1.2]]) tone(t, o, f * k, f * k * .998, .006, p * a, d * l); };
const VOICE = {
  slam: [1, 50, (t, o) => { tone(t, o, 95, 30, .005, .9, .55); hiss(t, o, 420, 90, .7, .005, .6, .5, 'lowpass'); for (let i = 0; i < 4; i++) clink(t + .05 + i * .07, o, .10); }], crack: [.7, 45, (t, o) => { for (let i = 0; i < 5; i++) hiss(t + i * .05, o, 900 - i * 120, 160, 1.2, .003, .45, .16); tone(t, o, 70, 34, .005, .5, .4); }],
  whirl: [.42, 40, (t, o) => { hiss(t, o, 260, 720, 2.2, .12, .5, .20); clink(t + .1, o, .10, .8); }], throw: [.8, 45, (t, o) => { hiss(t, o, 500, 1700, 1.6, .05, .6, .30); for (let i = 0; i < 9; i++) clink(t + i * .034, o, .16, .85 + i * .02); }],
  wrap: [1, 55, (t, o) => { for (let i = 0; i < 12; i++) clink(t + i * .035 * (1 + i * .06), o, .22, .8); bell(t + .06, o, 330, .22, .9); tone(t, o, 130, 60, .004, .5, .3); }], tug: [.6, 40, (t, o) => { for (let i = 0; i < 4; i++) clink(t + i * .05, o, .18, .7); tone(t, o, 74, 52, .08, .35, .35, 'sawtooth'); }], drop: [.5, 40, (t, o) => { for (let i = 0; i < 6; i++) clink(t + i * .06, o, .14 * (1 - i * .12), .75); }],
  call: [.9, 60, (t, o) => { for (let k = 0; k < 3; k++) { bell(t + k * .45, o, 196, .30, 1.3); clink(t + k * .45, o, .2, .7); } }], sleeve: [.7, 45, (t, o) => { hiss(t, o, 380, 1500, 1.1, .06, .5, .32); hiss(t + .05, o, 2600, 900, 3, .02, .16, .35); }], drop2: [.55, 40, (t, o) => { tone(t, o, 420, 1050, .01, .3, .12); tone(t + .09, o, 560, 1300, .01, .22, .10); hiss(t, o, 900, 300, 1, .01, .22, .22); }],
  crush: [1, 50, (t, o) => { tone(t, o, 80, 32, .006, .8, .6); hiss(t, o, 1200, 180, .8, .01, .6, .8, 'lowpass'); }], rise: [.9, 70, (t, o) => { hiss(t, o, 120, 520, .9, 1.4, .5, 1.8, 'lowpass'); for (const f of [98, 147, 156]) tone(t, o, f, f * 1.01, 1.2, .14, 2.6); }],
  bellLow: [1, 90, (t, o) => { for (let k = 0; k < 2; k++) bell(t + k * 1.6, o, 98, .55, 3.2); }], bellHigh: [.9, 90, (t, o) => { for (let k = 0; k < 3; k++) bell(t + k * .9, o, 392, .34, 2.4); }], tide: [1, 90, (t, o) => { hiss(t, o, 160, 620, .6, .9, .7, 2.6, 'lowpass'); tone(t, o, 52, 40, .5, .4, 2); }], ebb: [.7, 70, (t, o) => { hiss(t, o, 700, 140, .7, .2, .5, 1.6, 'lowpass'); }],
  chest: [.8, 40, (t, o) => { hiss(t, o, 200, 90, .8, .3, .4, .9, 'lowpass'); for (const [i, f] of [523, 659, 784].entries()) tone(t + .5 + i * .12, o, f, f, .01, .16, .9); }], open: [.9, 40, (t, o) => { clink(t, o, .3, .6); hiss(t + .05, o, 300, 700, 2, .1, .3, .3); for (const [i, f] of [659, 784, 988, 1175].entries()) tone(t + .3 + i * .09, o, f, f, .01, .17, 1.1); }]
};
O.plays = {}; O.sound = (k, x, z, v) => { const q = VOICE[k]; O.plays[k] = (O.plays[k] || 0) + 1; if (!q || !S.sfx) return; const d = hyp(x - P.x, z - P.z), g = q[0] * (v == null ? 1 : v) * (d > q[1] ? 0 : (1 - d / q[1]) ** 1.5) * .5; if (!(g > .004)) return; try { AC = AC || new AudioContext(); if (AC.state !== 'running') return; const o = AC.createGain(); o.gain.value = g; o.connect(AC.destination); q[2](AC.currentTime + .01, o); setTimeout(() => { try { o.disconnect(); } catch (e) { /* 已經斷開 */ } }, 8000); } catch (e) { /* 沒有聲音裝置 */ } };      // eslint-disable-line no-global-assign

