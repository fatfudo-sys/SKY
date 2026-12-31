// 99-sx-sc-2a-kit.js — 〈鎮西關・獸潮〉守關共用的小工具 SC.guard（U）：聲音、谷地上的光圈、飛在半空的弩箭、閘破時的黑幕。
//   規矩在 -2b-bow（床弩）、-2c-gate（關門與滾石）、-2d-wave（四波）、-2e-tale（字、指路、自動）。說明：docs/modules/fuben-shouchao.md 第 2 節「做好的樣子」。
//   座標一律用樓層座標（+z 朝關外），畫的時候才加上格位。
const XX = window.XX, MD = XX && XX.modi, SC = XX && XX.shouchao, W = XX && XX.wangu; if (!MD || !MD.fires || !SC || !SC.herd || !W) return;
const P = S.player, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const U = SC.guard = { math: { clamp, lerp, sst, hyp }, plays: {}, shots: [], warn: [], stat: { v: 0 } };
const err = U.err = (w, e) => XX.logErr && XX.logErr('shouchao.' + w, e);
const on = U.on = () => !!(MD.run && MD.live && MD.run.F.dun.id === 'shouchao' && MD.run.F.f === 1);
U.lx = () => P.x - MD.live.x; U.lz = () => P.z - MD.live.z; U.ly = () => P.y - MD.live.y;
U.onWall = () => on() && U.ly() > SC.TOP - 2.5;
U.kill = (g, d) => { for (const e of g) if (e.alive) { try { XX.enemySys.remove(e); } catch (er) { err(d || 'kill', er); } } };
const vy = U.vy = (x, z) => z < -8 ? 0 : SC.valley(x, z);      // 谷底的高度（樓層座標）
U.shake = v => { if (typeof HIT !== 'undefined') HIT.shake = Math.max(HIT.shake || 0, v); };
U.puff = (...a) => { const G = SC.herd.gl; if (G && G.puff) G.puff(...a); };

// ================= 聲音：全部現做，沒有聲音裝置就安靜 =================
let NB = null; const noise = () => { if (NB && NB.sampleRate === AC.sampleRate) return NB; const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = rnd() * 2 - 1; return NB = b; };
// 悶的聲音（撞門、鼓、落石）大半在一百赫以下，手機與筆電的喇叭放不出來：另外壓出一層泛音，聽得到那個重量
let CV = null; const BODY = { heavy: 1, ram: 1, boom: 1, drum: 1, roll: 1, thud: 1, farDrum: 1, beat: 1, crash: .6, stone: .6, king: .3, chest: 1, hooves: 1 };
U.body = (k, o) => { const v = BODY[k]; if (!v) return; if (!CV) { CV = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = (i - 256) / 256; CV[i] = Math.tanh(x * 9 + .35) - Math.tanh(.35); } } const s = AC.createWaveShaper(), h = AC.createBiquadFilter(), l = AC.createBiquadFilter(), g = AC.createGain(); s.curve = CV; h.type = 'highpass'; h.frequency.value = 190; l.type = 'lowpass'; l.frequency.value = 1500; g.gain.value = .24 * v; o.connect(s); s.connect(h); h.connect(l); l.connect(g); g.connect(AC.destination); };
const play = (k, g0, f, gap) => { U.plays[k] = (U.plays[k] || 0) + 1; if (gap) { const t = performance.now(); if (t - (play[k] || -1e9) < gap * 1000) return; play[k] = t; } if (!S.sfx || !(g0 > .003)) return; try { AC = AC || new AudioContext(); if (AC.state !== 'running') return; const o = AC.createGain(); o.gain.value = g0; o.connect(AC.destination); U.body(k, o); f(AC.currentTime + .01, o); setTimeout(() => { try { o.disconnect(); } catch (e) { /* 已經斷開 */ } }, 7000); } catch (e) { /* 沒有聲音裝置 */ } };      // eslint-disable-line no-global-assign
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const osc = (o, t, type, f0, f1, a, p, d) => { const s = AC.createOscillator(), g = AC.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(g); g.connect(o); s.start(t); s.stop(t + a + d + .05); return s; };
const air = (o, t, f0, f1, q, a, p, d) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise(); s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(b); b.connect(g); g.connect(o); s.start(t, rnd()); s.stop(t + a + d + .05); };
const far = (x, z, r) => { const d = hyp(x - U.lx(), z - U.lz()); return d > r ? 0 : (1 - d / r) ** 1.3; };
U.sfx = {
  // 放箭：弦「崩」一聲、弩身悶悶一震、箭帶走一道風
  loose: (x, z, k) => play('loose', .17 * (k || 1) * far(x, z, 60), (t, o) => { osc(o, t, 'triangle', 190, 62, .002, .9, .22); osc(o, t, 'sawtooth', 420, 120, .002, .22, .09); osc(o, t + .01, 'sine', 74, 40, .004, .8, .30); air(o, t + .02, 2600, 500, 1.1, .01, .55, .38); }),
  heavy: (x, z) => play('heavy', .20, (t, o) => { osc(o, t, 'triangle', 150, 46, .003, 1, .34); osc(o, t, 'sine', 60, 32, .005, .9, .5); air(o, t + .02, 900, 240, .8, .04, .8, .9); for (let i = 0; i < 6; i++) air(o, t + .1 + i * .09 + rnd() * .05, 4200, 2600, 5, .002, .25, .05); }),
  wind: () => play('wind', .17, (t, o) => { for (let i = 0; i < 5; i++) { air(o, t + i * .11, 2100 + i * 160, 1500, 7, .002, .7, .03); osc(o, t + i * .11, 'square', 240 + i * 14, 180, .002, .12, .03); } }),
  ready: () => play('ready', .14, (t, o) => { air(o, t, 1900, 900, 5, .002, .9, .05); osc(o, t + .02, 'triangle', 320, 190, .002, .5, .07); }),
  hit: k => play('hit', .11 * k, (t, o) => { osc(o, t, 'sine', 130, 58, .003, .9, .16); air(o, t, 700, 260, .9, .004, .7, .20); }, .05),
  smoke: () => play('smoke', .20, (t, o) => { osc(o, t, 'sine', 96, 34, .004, 1, .55); air(o, t, 500, 130, .6, .02, .9, 1.1); air(o, t + .12, 2400, 1500, .7, .3, .22, 1.6); }),
  // 撞門：輕的是角、重的是整個身子
  ram: (big, d) => play('ram', (big ? .26 : .13) * d, (t, o) => { osc(o, t, 'sine', big ? 66 : 92, big ? 30 : 48, .004, 1, big ? .55 : .26); osc(o, t, 'triangle', big ? 118 : 170, 60, .003, .5, .16); air(o, t + .005, 420, 180, 1.2, .004, .7, big ? .34 : .16); if (big) for (let i = 0; i < 4; i++) air(o, t + .06 + i * .05 + rnd() * .03, 2900, 1700, 6, .002, .22, .03); }, big ? .16 : .11),
  crack: () => play('crack', .26, (t, o) => { for (let i = 0; i < 9; i++) { const q = t + i * i * .009 + rnd() * .02; air(o, q, 3400 - i * 180, 900, 3, .001, .8, .06); osc(o, q, 'square', 300 - i * 16, 90, .001, .25, .05); } osc(o, t + .05, 'sine', 70, 36, .01, .9, .7); }),
  horn: () => play('horn', .16, (t, o) => { for (const [k, len] of [[0, .9], [1.15, 1.7]]) for (const [m, a] of [[1, .8], [2, .34], [3, .20], [4, .08]]) { const s = osc(o, t + k, 'sawtooth', 146 * m, 149 * m, .16, a * .35, len); s.frequency.setValueAtTime(128 * m, t + k); s.frequency.exponentialRampToValueAtTime(147 * m, t + k + .22); osc(o, t + k, 'sine', 147 * m, 146 * m, .12, a * .5, len); } }),
  claw: (x, z) => play('claw', .17 * far(x, z, 46), (t, o) => { for (let i = 0; i < 7; i++) air(o, t + i * .17 + rnd() * .06, 3600, 1300, 4, .012, .7, .11); for (let i = 0; i < 6; i++) osc(o, t + .1 + i * .22, 'triangle', 260 + rnd() * 160, 120, .002, .3, .06); }),
  roll: () => play('roll', .24, (t, o) => { air(o, t, 160, 90, 1.4, .10, .9, .75); osc(o, t + .1, 'sine', 58, 44, .08, .7, .6); for (let i = 0; i < 5; i++) osc(o, t + i * .13, 'triangle', 120 + rnd() * 50, 60, .003, .4, .08); }),
  boom: () => play('boom', .34, (t, o) => { osc(o, t, 'sine', 74, 24, .004, 1, .95); air(o, t, 300, 80, .7, .006, 1, .8); for (let i = 0; i < 9; i++) air(o, t + .12 + rnd() * .7, 1500 + rnd() * 1300, 700, 3, .002, .22, .06); }),
  drum: k => play('drum', .34 * k, (t, o) => { osc(o, t, 'sine', 82, 38, .005, 1, 1.4); osc(o, t, 'triangle', 124, 60, .003, .4, .35); air(o, t, 260, 90, .8, .006, .5, .5); }),
  // 一整群的蹄聲：近了才沉
  hoof: k => play('hoof', .085 * k, (t, o) => { for (let i = 0; i < 9; i++) { const q = t + i * .062 + rnd() * .04; osc(o, q, 'sine', 62 + rnd() * 34, 36, .004, .5 + rnd() * .4, .09); air(o, q, 210 + rnd() * 120, 120, 1, .004, .35, .07); } })
};

// ================= 畫：箭（實的）與光（圈、尾跡、藥圈），一條緩衝、最多兩次 =================
const NV = 10, CAP = 5200, D = new Float32Array(CAP * NV); let nS = 0, nG = 0, pr = null, vb = null, va = null, bad = false; const GL_ = [];
const V = (o, x, y, z, u, v, c, a, k) => { o = o * NV; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = u; D[o + 4] = v; D[o + 5] = c[0]; D[o + 6] = c[1]; D[o + 7] = c[2]; D[o + 8] = a; D[o + 9] = k; };
// 光的一條帶：L 是 [x, y, z, 半寬向量 x, z] 的串
function band(L, col, a0, a1, k) { if (L.length < 2 || nS + nG + (L.length - 1) * 6 > CAP) return; const n = L.length - 1; for (let i = 0; i < n; i++) { const A = L[i], B = L[i + 1], u0 = i / n, u1 = (i + 1) / n, p0 = lerp(a0, a1, u0), p1 = lerp(a0, a1, u1), b = CAP - nG - 6; V(b, A[0] - A[3], A[1], A[2] - A[4], u0, -1, col, p0, k); V(b + 1, A[0] + A[3], A[1], A[2] + A[4], u0, 1, col, p0, k); V(b + 2, B[0] + B[3], B[1], B[2] + B[4], u1, 1, col, p1, k); V(b + 3, A[0] - A[3], A[1], A[2] - A[4], u0, -1, col, p0, k); V(b + 4, B[0] + B[3], B[1], B[2] + B[4], u1, 1, col, p1, k); V(b + 5, B[0] - B[3], B[1], B[2] - B[4], u1, -1, col, p1, k); nG += 6; } }
/** 貼著谷地的圈：每幀叫一次。seg 0…1 畫滿幾分（冷卻用） */
U.ring = (x, z, r, w, col, a, k, seg) => { const n = r > 4 ? 60 : 40, m = Math.max(2, Math.round(n * (seg == null ? 1 : seg))), L = []; for (let i = 0; i <= m; i++) { const t = i / n * TAU + PI, s = sin(t), c = cos(t), X = x + s * r, Z = z + c * r; L.push([X, vy(X, Z) + .16, Z, s * w * .5, c * w * .5]); } band(L, col, a, a, k == null ? 1 : k); };
U.strip = (x0, z0, x1, z1, w, col, a0, a1) => { const n = 12, dx = x1 - x0, dz = z1 - z0, l = hyp(dx, dz) || 1, L = []; for (let i = 0; i <= n; i++) { const t = i / n, X = x0 + dx * t, Z = z0 + dz * t; L.push([X, vy(X, Z) + .16, Z, dz / l * w * .5, -dx / l * w * .5]); } band(L, col, a0, a1, 2); };
// 弩箭：四公尺長的杆、裹著布的鈍頭、三片羽
const quad = (a, b, c, d, col) => { if (nS + nG + 6 > CAP) return; const p = (q) => V(nS++, q[0], q[1], q[2], 0, 0, col, 1, 0); p(a); p(b); p(c); p(a); p(c); p(d); };
function rod(o, f, r, u, z0, z1, w0, w1, col, n) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, q = (z, w, t) => [o[0] + f[0] * z + (r[0] * cos(t) + u[0] * sin(t)) * w, o[1] + f[1] * z + (r[1] * cos(t) + u[1] * sin(t)) * w, o[2] + f[2] * z + (r[2] * cos(t) + u[2] * sin(t)) * w]; quad(q(z0, w0, a), q(z0, w0, b), q(z1, w1, b), q(z1, w1, a), col); } }
const WOOD = [.62, .46, .30], CLOTH = [.90, .86, .76], RED = [.62, .13, .09], TEAL = U.teal = [.50, .95, .90], BAG = [.42, .62, .56];
function bolt(o, f, big) { const l = hyp(f[0], f[2]) || 1e-3, r = [f[2] / l, 0, -f[0] / l], u = [f[1] * r[2], f[2] * r[0] - f[0] * r[2], -f[1] * r[0]]; rod(o, f, r, u, -3.6, 0, .055, .055, WOOD, 5); if (big) { rod(o, f, r, u, -.95, -.55, .06, .24, BAG, 7); rod(o, f, r, u, -.55, -.15, .24, .24, BAG, 7); rod(o, f, r, u, -.15, .1, .24, .05, BAG, 7); } else { rod(o, f, r, u, -.5, -.12, .06, .15, CLOTH, 6); rod(o, f, r, u, -.12, .12, .15, .04, CLOTH, 6); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, e = [r[0] * cos(a) + u[0] * sin(a), r[1] * cos(a) + u[1] * sin(a), r[2] * cos(a) + u[2] * sin(a)], q = (z, w) => [o[0] + f[0] * z + e[0] * w, o[1] + f[1] * z + e[1] * w, o[2] + f[2] * z + e[2] * w]; quad(q(-3.55, .03), q(-3.75, .27), q(-3.0, .24), q(-2.75, .03), RED); } }

const VS = `layout(location=0) in vec3 aP;layout(location=1) in vec2 aU;layout(location=2) in vec3 aC;layout(location=3) in vec2 aK;uniform vec3 gO;out vec2 vU;out vec3 vC,vW;out float vA;flat out int vK;
void main(){vec3 p=aP+gO;vK=int(aK.y+.5);if(vK>0&&vK<4)p+=normalize(uCam-p)*min(.9,.02*distance(uCam,p));vU=aU;vC=aC;vA=aK.x;vW=p;gl_Position=uVP*vec4(p,1.);}`;
const FS = `in vec2 vU;in vec3 vC,vW;in float vA;flat in int vK;out vec4 o;
void main(){if(vK==0){vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(N,uCam-vW)<0.)N=-N;vec3 s=uSunC*(uSunC+2.*uAmb),c=vC*vC*(s*(.12+.95*max(dot(N,uL),0.))+uAmb*uAmb*(.8+.4*N.y));o=vec4(fog(sqrt(c),vW),1.);return;}
 float f,b;float r=abs(vU.y);
 if(vK==1){f=exp(-r*r*6.);b=.55*(1.-r*r);}                                                            // 圈：亮的一線，外頭壓一圈暗，黃昏的亮地上也看得清
 else if(vK==2){f=.8*(1.-r*r);b=.25*(1.-r);}
 else if(vK==3){f=exp(-r*r*5.)*(.55+.45*sin(vU.x*88.-uTime*6.));b=.40*(1.-r);}                         // 藥圈：一節一節、會走
 else{f=exp(-r*r*4.);b=.1;}
 float g=exp(-distance(uCam,vW)*uFogD*.45);o=vec4(vC*f*vA*g,b*vA*g);}`;
function up() { if (pr || bad) return; try { pr = program(VS, FS, 'scGuard'); vb = buf(D, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); va = gl.createVertexArray(); gl.bindVertexArray(va); attr(0, vb, 3, NV * 4, 0); attr(1, vb, 2, NV * 4, 12); attr(2, vb, 3, NV * 4, 20); attr(3, vb, 2, NV * 4, 32); gl.bindVertexArray(null); } catch (e) { bad = true; err('draw', e); } }
const lit = () => { gl.useProgram(pr); setCommon(pr); gl.uniform3f(pr.u('gO'), MD.live.x, MD.live.y, MD.live.z); };
// 這一幀的箭先排好（tick 裡叫 U.ring 等，畫完清掉）
U.shotAt = (q, t) => { const d = q.d, h = d * (q.big ? .055 : .024) * 4 * t * (1 - t); return [lerp(q.a[0], q.b[0], t), lerp(q.a[1], q.b[1], t) + h, lerp(q.a[2], q.b[2], t)]; };
function lay() {
  for (const q of U.shots) { const t = clamp(q.t / q.T, 0, 1), p = U.shotAt(q, t), n = U.shotAt(q, Math.min(1.02, t + .03)), l = hyp(n[0] - p[0], n[1] - p[1], n[2] - p[2]) || 1, f = [(n[0] - p[0]) / l, (n[1] - p[1]) / l, (n[2] - p[2]) / l]; bolt(p, f, q.big);
    const L = [], len = Math.min(.42, t), c = S.cam.pos, X = MD.live, fl = hyp(f[0], f[2]) || 1; for (let i = 0; i <= 9; i++) { const e = U.shotAt(q, t - len * i / 9), vx = c[0] - X.x - e[0], vz = c[2] - X.z - e[2], w = ((q.big ? .34 : .20) + hyp(vx, vz) * .0022) * (1 - i / 10); L.push([e[0], e[1], e[2], f[2] / fl * w, -f[0] / fl * w]); } band(L, q.me || q.big ? TEAL : [.95, .84, .62], q.me ? .85 : .45, 0, 4); }
}
function drawSolid() { if (!on() || bad) { nS = 0; return; } try { lay(); } catch (e) { err('lay', e); } if (!nS) return; up(); if (bad) return; gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, nS * NV); lit(); gl.disable(gl.CULL_FACE); gl.bindVertexArray(va); gl.drawArrays(gl.TRIANGLES, 0, nS); stats.draws++; if (stats.tris != null) stats.tris += nS / 3; gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); }
function drawGlow() { const n = nG; U.stat.v = nS + n; nS = nG = 0; if (!n || !on() || bad) return; up(); if (bad) return; const f = CAP - n; gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, f * NV * 4, D, f * NV, n * NV); lit(); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(va); gl.drawArrays(gl.TRIANGLES, f, n); stats.draws++; if (stats.tris != null) stats.tris += n / 3; gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.depthMask(true); gl.disable(gl.BLEND); }
for (const [l, f, n] of [['draw', r => { if (!r) drawSolid(); }, 'scGuard'], ['drawFx', drawGlow, 'scGuardFx']]) { f.modi = true; f.label = n; (XX[l] = XX[l] || []).push(f); }

// ================= 黑幕：閘倒下來的那一下。只黑一下、換一句話，不是倒下 =================
let ve = null, vt = null;
U.veil = (a, b, mid, sec) => { if (vt) return false; if (!ve) { ve = document.createElement('div'); ve.id = 'scVeil'; ve.innerHTML = '<style>#scVeil{position:fixed;inset:0;z-index:57;background:#070504;opacity:0;display:none;align-items:center;justify-content:center;text-align:center;pointer-events:none;color:#ead9b8;font-family:"Noto Serif TC","Songti TC",serif}#scVeil b{display:block;font-size:clamp(20px,3.6vh,28px);letter-spacing:.24em;margin-right:-.24em;font-weight:500}#scVeil span{display:block;margin-top:14px;font-size:clamp(14px,2.2vh,17px);line-height:1.8;color:#b59f82;white-space:pre-line}</style><div><b></b><span></span></div>'; document.body.appendChild(ve); } ve.querySelector('b').textContent = a; ve.querySelector('span').textContent = b; ve.style.display = 'flex'; vt = { t: 0, mid, hold: sec || 2.2, done: false }; XX.lockMove('sc_veil', true); return true; };
U.veiled = () => !!vt;
const lift = () => { vt = null; XX.lockMove('sc_veil', false); if (ve) { ve.style.opacity = 0; ve.style.display = 'none'; } };
XX.reg('tick', function shouchaoVeil(dt) { if (!vt) return; if (!on()) { lift(); return; } vt.t += dt; const { t, hold } = vt; XX.player.invuln = Math.max(XX.player.invuln || 0, .5); if (!vt.done && t > .6) { vt.done = true; try { vt.mid(); } catch (e) { err('veil', e); } } if (t > .6 + hold + .8) { lift(); return; } ve.style.opacity = (t < .6 ? sst(0, .55, t) : 1 - sst(.6 + hold, 1.4 + hold, t)).toFixed(3); }, 'shouchaoVeil');
