// 99-rz-n2b-modi-fires.js — 地底樓層裡「走到了才點亮」的燈，以及主角手邊的火。燈真的照亮四周的石頭、地面、器物與人，不多一支程式、不多一次換狀態。
//   做法：一張 128×128 的光場（俯視，一格一公尺），每格記下「附近的燈加起來多亮、光從哪個方向來、燈有多高」。畫石頭、器物、人的著色器讀一次這張圖就好（06-matlib.js 的 XM_LAMP_GLSL）。
//   每盞燈照得到哪裡（牆擋得住）在蓋這一層時就算好；點亮、熄掉只是把它乘上 0…1 加回去，只改那一小塊。所以一盞燈和二十八盞燈一樣便宜。
//   樓層寫 fires: [{ id, x, z, y 火離地, R 照多遠, k 強度, kind 'flower' | 'bowl' | 'boat', body: false 自己做燈座, act: false 不給人按 F }]，與 fire: { hand 手邊的火多亮, handR, c 燈色, white 全暖時的燈色, gain }
//   API XX.modi.fires：set(id, 開, { quick }) is(id) list() lit() count() dark(x, z) 這裡亮不亮 0…1  kindle(id) 走完點燈的動作  warmTo(值, 秒) warm  hand  說明見 docs/modules/fuben.md
const XX = window.XX, MD = XX && XX.modi, K = XX && XX.qzKit; if (!MD || !K) return;
const P = S.player, M = K.M, N = 128, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, err = (w, e) => XX.logErr && XX.logErr('modi:fires.' + w, e);
const S0 = 26;      // 光隨距離變弱的尺度（平方公尺）；與著色器裡的 26. 同一個數
if (XX.EVENTS) for (const e of ['modiFire']) if (!XX.EVENTS.includes(e)) XX.EVENTS.push(e);

const FI = MD.fires = { warm: 0, hand: 1, field: new Float32Array(N * N * 4), on: false, stat: { build: 0, up: 0, cells: 0 } };
// 給引擎的 setCommon：[x0, z0, 1/邊長, 底的高]、[手邊的火 x, y, z, 強度]、[燈色 r, g, b, 開關]
const U = window.XX_lamp = { o: new Float32Array(4), h: new Float32Array(4), c: new Float32Array(4), r: 7 }; let tex = null, goalW = 0, stepW = 0, cur = null, busy = null, t = 0;
function gpu() { if (tex) return; tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 19); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, FI.field); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.activeTexture(gl.TEXTURE0); }
XX.onReady(() => { try { gpu(); } catch (e) { err('gpu', e); } }, 'modi:fires');

// ================= 蓋的時候：每盞燈照得到哪裡 =================
// 先把離壁距離抄成一張表，再從每一格往燈走過去；中間碰到石頭就暗下來（牆面自己那兩公尺不算，牆才照得亮）
FI.build = function* (s) {
  s.fires = null; s.hand = null; const L = s.fl.fires; if (!L || !L.length) return; const t0 = performance.now(), x0 = s.x - N / 2, z0 = s.z - N / 2, D = new Float32Array(N * N), H = new Float32Array(N * N);
  for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const q = s.cv.at(x0 + i + .5, z0 + j + .5); D[j * N + i] = q.d; H[j * N + i] = q.h; } if (!(j & 7)) yield; }
  for (const b of s.blocks) if (typeof b[2] === 'number' && b[2] > .7) { const r = b[2] * .85; for (let j = Math.floor(b[1] - r - z0); j <= b[1] + r - z0; j++) for (let i = Math.floor(b[0] - r - x0); i <= b[0] + r - x0; i++) if (i >= 0 && j >= 0 && i < N && j < N && hyp(i + .5 + x0 - b[0], j + .5 + z0 - b[1]) < r) D[j * N + i] = Math.max(D[j * N + i], .7); }
  const dAt = (x, z) => { x = clamp(x - .5, 0, N - 1.001); z = clamp(z - .5, 0, N - 1.001); const i = x | 0, j = z | 0, u = x - i, v = z - j, k = j * N + i; return lerp(lerp(D[k], D[k + 1], u), lerp(D[k + N], D[k + N + 1], u), v); };
  s.fires = []; const open = !!(s.fl.fire && s.fl.fire.open);
  for (const l of L) {
    const lx = l.x + N / 2, lz = l.z + N / 2, gy = s.cv.at(l.x + s.x, l.z + s.z).h, y = gy + (l.y == null ? 1.35 : l.y), R = l.R || 16, i0 = Math.max(0, Math.floor(lx - R)), j0 = Math.max(0, Math.floor(lz - R)), w = Math.min(N, Math.ceil(lx + R)) - i0, h = Math.min(N, Math.ceil(lz + R)) - j0, A = new Float32Array(w * h * 4);
    for (let j = 0; j < h; j++) { for (let i = 0; i < w; i++) {
      const cx = i0 + i + .5, cz = j0 + j + .5, dx = lx - cx, dz = lz - cz, d = hyp(dx, dz); if (d >= R || D[(j0 + j) * N + i0 + i] > 5) continue; let v = 1; const n = Math.ceil(d / .7), e = open ? 2 : Math.min(2.6, 1 + Math.max(0, D[(j0 + j) * N + i0 + i]) + .8) / Math.max(d, .1);      // fire.open：露天的樓層，隔著水也照得過去
      for (let q = 1; q < n && v > .02; q++) { const f = q / n; if (f < e || (1 - f) * d < 1) continue; v *= 1 - .8 * sst(-.25, .9, dAt(cx + dx * f, cz + dz * f)); }
      const g = 1 - d * d / (R * R), W = (l.k || 1) * v * g * g / (1 + d * d / S0), o = (j * w + i) * 4, u = 1 / (d + 1); A[o] = W * dx * u; A[o + 1] = W * dz * u; A[o + 2] = W; A[o + 3] = W * (y - s.y); } if (!(j & 7)) yield; }
    const halo = null; s.fires.push({ d: l, id: l.id, x: l.x + s.x, y, z: l.z + s.z, i0, j0, w, h, A, k: 0, goal: 0, sp: 1, halo });
  }
  K.lampGroup(s.grp, () => { for (const f of s.fires) f.halo = K.lamp({ x: f.x, y: f.y + .08, z: f.z, R: 0, k: 0, h: .50, c: [1, .62, .26], ck: 0 }); s.hand = K.lamp({ x: s.x, y: s.y, z: s.z, R: 0, k: 0, h: .17, c: [1, .66, .32], ck: 0 }); }); K.lampOn(s.grp, false);
  FI.stat.build = Math.round(performance.now() - t0);
};

// ================= 光場：只重算變了的那一塊 =================
function redo(i0, j0, i1, j1) {
  const F = FI.field, L = cur.s.fires; i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(N, i1); j1 = Math.min(N, j1); const w = i1 - i0, h = j1 - j0; if (w <= 0 || h <= 0) return;
  for (let j = j0; j < j1; j++) F.fill(0, (j * N + i0) * 4, (j * N + i1) * 4);
  for (const f of L) { if (f.k <= 0) continue; const a0 = Math.max(i0, f.i0), a1 = Math.min(i1, f.i0 + f.w), b0 = Math.max(j0, f.j0), b1 = Math.min(j1, f.j0 + f.h), A = f.A, k = f.k; if (a1 <= a0) continue; for (let j = b0; j < b1; j++) { let p = (j * N + a0) * 4, q = ((j - f.j0) * f.w + a0 - f.i0) * 4; for (let n = (a1 - a0) * 4; n > 0; n--) F[p++] += A[q++] * k; } }
  gpu(); const V = new Float32Array(w * h * 4); for (let j = 0; j < h; j++) V.set(F.subarray(((j0 + j) * N + i0) * 4, ((j0 + j) * N + i1) * 4), j * w * 4);
  gl.activeTexture(gl.TEXTURE0 + 19); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, i0, j0, w, h, gl.RGBA, gl.FLOAT, V); gl.activeTexture(gl.TEXTURE0); FI.stat.up++; FI.stat.cells = w * h;
}

// ================= 狀態 =================
const find = id => cur && cur.s.fires && cur.s.fires.find(f => f.id === id) || null, cfg = () => cur && cur.F.fire || {};
const store = () => { if (!cur) return; cur.bag.fires[cur.F.f] = cur.s.fires.filter(f => f.goal > 0 && !f.d.temp).map(f => f.id); if (MD.run === cur) MD.note(); };
FI.list = () => cur && cur.s.fires || []; FI.lit = () => FI.list().filter(f => f.goal > 0); FI.is = id => { const f = find(id); return !!f && f.goal > 0; }; FI.get = find;
// 整座地城一共點了幾盞（只數 fires 裡沒有寫 temp 的；temp = 會熄、不存）
FI.count = () => { if (!cur) return 0; let n = 0; for (const f in cur.bag.fires) n += (cur.bag.fires[f] || []).length; return n; };
FI.total = D => { D = D || cur && cur.F.dun; let n = 0; for (const F of D && D.floors || []) if (F && F.fires) n += F.fires.filter(f => !f.temp).length; return n; };
// 點亮或熄掉。quick：不必慢慢亮；sec 多久亮起來（預設 1.1，熄 .8）
FI.set = function (id, on, o) { const f = find(id); if (!f) return false; o = o || {}; const g = on ? 1 : 0; if (f.goal === g) return false; f.goal = g; f.sp = 1 / Math.max(.05, o.sec || (on ? 1.1 : .8)); if (o.quick) { f.k = g; redo(f.i0, f.j0, f.i0 + f.w, f.j0 + f.h); } if (!f.d.temp) store(); if (!o.quick) { try { XX.fx && XX.fx.burst && on && XX.fx.burst(f.x, f.y + .1, f.z, .5, 'fire', .7); } catch (e) { /* fx */ } } XX.emit('modiFire', id, !!on, cur); return true; };
FI.warmTo = (v, sec) => { goalW = clamp(v, 0, 1); if (cur) cur.bag.warm = goalW; stepW = 1 / Math.max(.01, sec == null ? 4 : sec); if (sec === 0) FI.warm = goalW; };
// 這裡被燈照得多亮：0 全暗、1 燈旁。手邊的火不算（敵人看不看得到你、牠走多快都問這個）
FI.dark = (x, z) => 1 - FI.at(x, z); FI.at = (x, z) => { if (!cur || !cur.s.fires) return 1; const i = Math.floor(x - U.o[0]), j = Math.floor(z - U.o[1]); return i < 0 || j < 0 || i >= N || j >= N ? 0 : clamp(FI.field[(j * N + i) * 4 + 2] * 2.2, 0, 1); };
FI.begin = function (run) {
  const s = run.s; FI.end(); if (!s.fires) return; cur = run; FI.on = true; U.o.set([s.x - N / 2, s.z - N / 2, 1 / N, s.y]); FI.hand = 1; if (!run.bag.warm) { FI.warm = goalW = 0; } else FI.warm = goalW = run.bag.warm; FI.field.fill(0);
  const L = run.bag.fires[run.F.f]; for (const f of s.fires) { f.k = f.goal = Array.isArray(L) && L.includes(f.id) ? 1 : 0; if (f.d.act !== false) MD.act({ id: 'md_fire_' + f.id, x: f.d.x, z: f.d.z, r: f.d.r || 2.4, prio: .7, label: f.d.label || '點燈', when: () => f.goal === 0 && !busy && (!run.F.fire || !run.F.fire.can || run.F.fire.can(f, run)), onInteract: () => FI.kindle(f.id) }); }
  redo(0, 0, N, N); feed(0);
};
FI.end = () => { if (busy) stop(); cur = null; FI.on = false; U.c.fill(0); U.h.fill(0); FI.warm = goalW = 0; };

// 點燈的動作：站著 .8 秒。走開或挨打就斷（身上的毒慢慢掉的那一點不算）
FI.hold = .8;
FI.kindle = function (id) { const f = find(id); if (!f || f.goal || busy) return false; busy = { f, t: 0, x: P.x, z: P.z, hp: XX.player.hp }; P.yaw = Math.atan2(f.x - P.x, f.z - P.z); try { XX.playClip && XX.playClip('interact', 1, { force: true }); } catch (e) { /* pose */ } return true; };
const stop = () => { busy = null; };
function act(dt) { const b = busy; if (!b) return; if (hyp(P.x - b.x, P.z - b.z) > .9 || XX.player.dead || XX.player.hp < b.hp - XX.player.hpMax * .04) { stop(); return; } b.t += dt; if (b.t >= FI.hold) { stop(); FI.set(b.f.id, true); const F = cur && cur.F; if (F && F.fire && F.fire.onLit) try { F.fire.onLit(b.f, cur); } catch (e) { err('onLit', e); } } }

// ================= 每幀 =================
const C0 = [2.25, 1.12, .40], C1 = [1.95, 1.44, .96]; const hp = [0, 0, 0];
function feed(dt) {
  if (!cur) return; t += dt; const F = cfg(), a = F.c || C0, b = F.white || C1, w = FI.warm, fl = 1 + .035 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + .02 * Math.sin(t * 17), g = (F.gain || 1) * fl; for (let i = 0; i < 3; i++) U.c[i] = lerp(a[i], b[i], w) * g; U.c[3] = 1;
  // 手邊的火：跟在左肩旁邊，慢半拍
  const y = P.yaw, tx = P.x + Math.cos(y) * .55 + Math.sin(y) * .35, tz = P.z - Math.sin(y) * .55 + Math.cos(y) * .35, ty = P.y + (XX.heroBody && XX.heroBody.height || 1.5) * .92 + .06 * Math.sin(t * 2.1), k = dt > 0 && hyp(hp[0] - tx, hp[2] - tz) < 6 ? 1 - Math.exp(-dt * 7) : 1; hp[0] += (tx - hp[0]) * k; hp[1] += (ty - hp[1]) * k; hp[2] += (tz - hp[2]) * k;
  const hk = (F.hand == null ? .8 : F.hand) * FI.hand * (.94 + .06 * Math.sin(t * 9.7)); U.h[0] = hp[0]; U.h[1] = hp[1] + .25; U.h[2] = hp[2]; U.h[3] = hk; const h = cur.s.hand; if (h) { h.x = hp[0]; h.y = hp[1]; h.z = hp[2]; h.k = .55 * Math.min(1, hk * 1.2) * (1 - .8 * w); }
}
FI.tick = function (dt) {
  if (!cur) return; if (FI.warm !== goalW) { FI.warm = goalW > FI.warm ? Math.min(goalW, FI.warm + dt * stepW) : Math.max(goalW, FI.warm - dt * stepW); } act(dt); let a = N, b = N, c = 0, d = 0;
  for (const f of cur.s.fires) { if (f.k !== f.goal) { f.k = f.goal > f.k ? Math.min(1, f.k + dt * f.sp) : Math.max(0, f.k - dt * f.sp); a = Math.min(a, f.i0); b = Math.min(b, f.j0); c = Math.max(c, f.i0 + f.w); d = Math.max(d, f.j0 + f.h); } f.halo.k = f.k > 0 ? f.k * (.85 + .25 * FI.warm) : 0; }
  if (c > a) redo(a, b, c, d); feed(dt);
};
// 洞裡的底光：點得越多越亮一點（光在石頭之間彈來彈去），warm 時換成樓層的 warmMood
FI.mood = function (T) {
  if (!cur || T !== cur) return; const F = T.F, m = Object.assign({}, F.mood, F.moodNow), n = cur.s.fires.length || 1, q = FI.lit().length / n, w = FI.warm, W = F.warmMood || { amb: [.80, .66, .50], hor: [.34, .23, .13], fog: .35 }, mix = (a, b) => a.map((v, i) => lerp(v * (1 + (F.fire && F.fire.bounce == null ? .30 : F.fire && F.fire.bounce || 0) * q), b[i], w));
  if (m.amb) m.amb = mix(m.amb, W.amb); if (m.hor) m.hor = mix(m.hor, W.hor); m.fog = lerp(m.fog == null ? .5 : m.fog, W.fog == null ? .35 : W.fog, w); F.moodNow = m;
};
// 人（主角的身體不吃這張圖）：在 CPU 讀一次。回傳要加進環境色的 [r, g, b]，畫面用的亮度
FI.on3 = function (x, y, z, out) {
  if (!cur) return null; const i = clamp(Math.floor(x - U.o[0]), 0, N - 1), j = clamp(Math.floor(z - U.o[1]), 0, N - 1), o = (j * N + i) * 4; let e = FI.field[o + 2] * .62; const d2 = (x - U.h[0]) ** 2 + (y - U.h[1]) ** 2 + (z - U.h[2]) ** 2; e += U.h[3] * Math.max(0, 1 - d2 / 49) ** 2 / (1 + d2 / 6) * .42; for (let k = 0; k < 3; k++) out[k] = U.c[k] * e; return out;
};

// ================= 火苗：全部的燈一次畫完（點著的、還沒點的、手邊那朵） =================
let pr = null, va = null, ib = null, bad = false; const IA = new Float32Array(64 * 8);
const VS = `layout(location=0) in vec2 aQ;layout(location=1) in vec4 aI;layout(location=2) in vec4 aK;out vec2 vQ;out vec4 vK;out vec3 vW;
void main(){vec3 c=aI.xyz,d=uCam-c;vec2 r=normalize(vec2(d.z,-d.x)+1e-5);float sw=sin(uTime*2.3+aK.z*9.)*.10+sin(uTime*5.1+aK.z*5.)*.05;vec3 p=c+vec3(r.x,0.,r.y)*(aQ.x*aI.w*.62+sw*aI.w*max(aQ.y,0.)*max(aQ.y,0.)*aK.x)+vec3(0.,(aQ.y+.82)*aI.w,0.);p+=normalize(uCam-p)*.12;vQ=aQ;vK=aK;vW=p;gl_Position=uVP*vec4(p,1.);}`;
const FS = `in vec2 vQ;in vec4 vK;in vec3 vW;out vec4 o;
void main(){vec2 q=vQ;float y=q.y*.5+.5,n=vnoise(vec2(q.x*2.2+vK.z*31.,y*2.4-uTime*2.6))*.6+vnoise(vec2(q.x*5.+vK.z*17.,y*5.5-uTime*4.7))*.4;
 float w=mix(.62,.05,pow(y,.75))*smoothstep(0.,.10,y)*(1.+(n-.5)*.55*y),f=1.-smoothstep(w*.55,w,abs(q.x+(n-.5)*.35*y)),core=1.-smoothstep(0.,w*.6,abs(q.x));f*=1.-smoothstep(.72+.25*n,1.,y);
 vec3 hot=mix(vec3(1.,.36,.06),vec3(1.,.86,.52),core*(1.-y*.7)),c=hot*f*vK.x*1.25;
 float r=length(q*vec2(1.,1.)+vec2(0.,.55));c+=vec3(.38,.62,.95)*pow(max(1.-r*1.25,0.),3.)*vK.y*(.72+.28*sin(uTime*1.7+vK.z*20.));   // 還沒點的：一點冷光，遠遠看得到下一盞在哪裡
 float fg=exp(-distance(uCam,vW)*uFogD*.8);o=vec4(c*fg,0.);}`;
function draw() {
  if (!cur || bad) return; if (!pr) try { pr = program(VS, FS, 'mdFlame'); ib = buf(IA, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); va = gl.createVertexArray(); gl.bindVertexArray(va); attr(0, buf(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])), 2, 8, 0); attr(1, ib, 4, 32, 0, 1); attr(2, ib, 4, 32, 16, 1); gl.bindVertexArray(null); } catch (e) { bad = true; err('flame', e); return; }
  let n = 0; const e = S.cam.pos, put = (x, y, z, r, k, c, sd) => { if (n >= 64 || hyp(x - e[0], y - e[1], z - e[2]) > 110 || !XX.sphereVisible(x, y + r, z, r * 3)) return; const o = n++ * 8; IA[o] = x; IA[o + 1] = y; IA[o + 2] = z; IA[o + 3] = r; IA[o + 4] = k; IA[o + 5] = c; IA[o + 6] = sd; IA[o + 7] = 0; };
  let i = 0; for (const f of cur.s.fires) { i++; const u = busy && busy.f === f ? busy.t / FI.hold : 0, far = clamp(hyp(f.x - e[0], f.z - e[2]) / 40, 0, 1); put(f.x, f.y - .06, f.z, (f.d.size || .24) * (f.k > 0 ? .55 + .45 * f.k : .45 + .5 * u) * (1 + .35 * far), Math.max(f.k, u * .7), f.d.act === false && !f.d.hint ? 0 : (1 - f.k) * .85, i * .137 % 1); }
  if (U.h[3] > .02) put(U.h[0], U.h[1] - .28, U.h[2], .10, Math.min(1, U.h[3] * 1.3) * (1 - .7 * FI.warm), 0, .5); if (!n) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, IA, 0, n * 8); gl.useProgram(pr); setCommon(pr); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(va); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); stats.draws++; gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
}
draw.label = 'modi:flames'; draw.modi = true; XX.onReady(() => XX.drawFx.push(draw), 'modi:flames');

// ================= 燈座：三種樣子（形狀分得出來，不靠顏色）。原點在地面，火在 y 高處 =================
const IRON = [.52, .43, .37], CLAY = [.66, .50, .38], ROCK = [.60, .57, .53];
FI.body = {
  // 石燈臺上一朵蓮花燈
  flower(b, lod, y) { const n = lod === 2 ? 6 : 12; b.mat(M.STONE, ROCK, .9).aux(0); b.lathe(0, 0, 0, [[.46, -.3], [.44, .10], [.30, .20], [.17, .36], [.15, y - .42], [.27, y - .24], [.30, y - .16], [0, y - .16]], n); b.mat(M.CERAMIC, [.86, .72, .58], 1.05); for (let r = 0; r < (lod === 2 ? 1 : 2); r++) for (let k = 0; k < 8; k++) { const a = (k + r * .5) * .7854, c = Math.cos(a), s = Math.sin(a), R = .30 - r * .09, h = .20 + r * .05, w = .10; const A = [c * .07, y - .16, s * .07], B = [c * R * .75 - s * w, y - .10 + r * .02, s * R * .75 + c * w], C = [c * R, y - .16 + h, s * R], D = [c * R * .75 + s * w, y - .10 + r * .02, s * R * .75 - c * w]; b.face(A, B, C, D); b.face(D, C, B, A); } },
  // 三腳鐵架托著一只陶油碗
  bowl(b, lod, y) { const n = lod === 2 ? 6 : 14; b.mat(M.IRON, IRON, .85).aux(0); for (let k = 0; k < 3; k++) { const a = k * 2.0944 + .3, c = Math.cos(a), s = Math.sin(a); b.beam([c * .44, -.1, s * .44], [c * .15, y * .55, s * .15], .045, .045); b.beam([c * .15, y * .55, s * .15], [c * .25, y - .20, s * .25], .045, .045); } if (lod < 2) b.lathe(0, 0, 0, [[.17, y * .55 - .02], [.19, y * .55], [.17, y * .55 + .03]], n); b.mat(M.STONE, CLAY, .95); b.lathe(0, 0, 0, [[0, y - .30], [.14, y - .28], [.27, y - .16], [.31, y - .06], [.28, y - .06], [.22, y - .13], [0, y - .15]], n); },
  // 小船燈：擱在一塊扁石上
  boat(b, lod, y) { b.mat(M.ROCK, ROCK, .9).aux(0); b.lathe(0, 0, 0, [[.72, -.3], [.66, .12], [.48, y - .30], [0, y - .27]], lod === 2 ? 6 : 9); b.mat(M.WOOD, [.62, .46, .33], 1); const L = .46, W = .17, y0 = y - .26, y1 = y - .06, y2 = y + .06; for (const s of [-1, 1]) { const A = [-L * .62, y0, 0], B = [L * .62, y0, 0], C = [L * .55, y1, s * W], D = [-L * .55, y1, s * W], E = [L, y2, 0], F = [-L, y2, 0]; b.face(A, B, C, D); b.face(D, C, B, A); b.tri(B, E, C, 0, 0, 1); b.tri(C, E, B, 0, 0, 1); b.tri(A, D, F, 0, 0, 1); b.tri(F, D, A, 0, 0, 1); } if (lod < 2) { b.mat(M.CLOTH, [.90, .84, .70], 1); b.box(0, y0 + .02, 0, .30, .10, .16, {}); } }
};
FI.bodies = o => { for (const l of o.F.fires || []) if (l.body !== false) { const y = l.y == null ? 1.35 : l.y, f = FI.body[l.kind || 'bowl']; o.at(l.x, l.z, l.yaw || 0, (b, lod) => { if (lod === 3) { b.box(0, 0, 0, .55, y - .1, .55, { skip: 4 }); return; } f(b, lod, y); }, { r: 1.6, noSh: false }); } };
