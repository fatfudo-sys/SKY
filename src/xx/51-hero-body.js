// src/xx/51-hero-body.js — 漣月：主角的身體。把 src/lianyue（打包成 window.XX_LIANYUE）接到引擎的 HERO 介面上。
// 這是唯一碰得到漣月內部的檔案；其他模組一律透過 XX.heroBody（＝引擎的 HERO）。說明見 docs/modules/lianyue.md。
//   1 光與著色器掛勾   2 分段建立   3 狀態 → 動作   4 位置   5 繪製   6 快照與殘影   7 造型與兵器   8 替身
const XX = window.XX; if (!XX || typeof HERO === 'undefined') return;
XX.heroBody = HERO;
const P = S.player, PL = XX.player, CFG = HERO.cfg = {
  tex: { low: .5, med: .7, high: 1, ultra: 1 },       // 貼圖倍率（建立時決定）
  outline: { low: 1, med: 1, high: 1, ultra: 1 },     // 描邊（多一倍三角形）；低階機真的不夠快時把 low 設成 0
  budget: 5, budgetTitle: 14, share: .22,             // 建立時每一幀最多花幾毫秒（遊戲中／標題畫面）；機器很慢時放寬到幀時間的 share
  face: .57, shade: .54, sunMax: 1.04                 // 夜裡受光面與陰影面的最低亮度（顯示值），白天的上限
};
let LY = null, av = null, R = null, scene = null, gen = null, dead = false, fails = 0;
HERO.kind = 'none'; HERO.progress = 0; HERO.stage = '';
let sayReady; HERO.whenReady = new Promise(r => { sayReady = r; });
const now = () => performance.now(), clamp = XX.clamp, frame = () => new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(f); setTimeout(f, 60); });

// =====================================================================================================
// 1. 光：她用自己的卡通著色，陰影、霧、水面剪裁用 SKY 的（同一份 COMMON，識別字加 hk_ 前綴）
// =====================================================================================================
const U = {}, UN = ['uTSM', 'uSMat', 'uSMOn', 'uSMTex', 'uSMC', 'uSMP', 'uSMH', 'uSMH2', 'uL', 'uHor', 'uZen', 'uHorSun', 'uSunDir', 'uNight', 'uFogD', 'uXA', 'uXAMist', 'uCS', 'uCS0', 'uCam', 'uClipY', 'uTime', 'uSceneD', 'uLate'];
for (const n of UN) U['hk_' + n] = { value: null };
function hostGLSL() {
  let src = COMMON.split('\n').slice(1).join('\n'); const names = new Set();
  for (const m of src.matchAll(/(?:^|\n|\}|;)\s*(?:float|vec[234]|mat[234]|int|bool)\s+(\w+)\s*\(/g)) names.add(m[1]);
  for (const m of src.matchAll(/const\s+\w+\s+(\w+)\s*=/g)) names.add(m[1]);
  for (const m of src.matchAll(/#define (\w+)/g)) names.add(m[1]);
  src = src.replace(/\b[A-Za-z_]\w*\b/g, w => names.has(w) || /^u[A-Z]/.test(w) ? 'hk_' + w : w).replace(/#ifdef XX_FS/g, '#if 1');
  return src + `
uniform highp sampler2D hk_uSceneD; uniform float hk_uLate;
vec3 hk_enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
float hostShadow(vec3 wp,vec3 n){return hk_treeSh1(wp,normalize(n+1e-6));}
vec3 hostLight(vec3 c,vec3 wp){if(wp.y<hk_uClipY)discard;
 if(hk_uLate>.5&&gl_FragCoord.z>texelFetch(hk_uSceneD,ivec2(gl_FragCoord.xy),0).r+2e-6)discard; // 水面之後才畫的薄紗：自己跟場景深度比
 return hk_fog(hk_enc(c),wp);}`;
}
const lin = x => x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4), CS0 = new Float32Array(64), Z4 = [0, 0, 0, 0], sunV = [0, 0, 0], shV = [0, 0, 0], smTex = [0, 0];
let tsm = null, sdt = null;
const lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
// o（可省略）：快照用的打光 { dir, sun:[r,g,b], shade:[r,g,b] }，同時關掉陰影、霧與剪裁
function feed(o, late) {
  const s = (n, v) => { U['hk_' + n].value = v; }, G = LY.G;
  tsm.handle = SM.tex; sdt.handle = SF.dt || R.blankDepth;
  smTex[0] = 1 / Math.max(SM.size, 1); smTex[1] = SM.texel || .05;
  s('uTSM', tsm); s('uSceneD', sdt); s('uLate', late ? 1 : 0); s('uSMat', SM.mats); s('uSMOn', o || !SM.on ? 0 : SM.n); s('uSMTex', smTex); s('uSMC', SM.uC); s('uSMP', SM.uP); s('uSMH', SM.uH); s('uSMH2', SM.uH2);
  s('uL', L.dir); s('uHor', L.hor); s('uZen', L.zen); s('uHorSun', L.horSun); s('uSunDir', L.sunDir); s('uNight', L.night); s('uFogD', o ? 0 : .0021 * S.aer * (L.fogK == null ? 1 : L.fogK));
  s('uXA', o ? Z4 : L.xa); s('uXAMist', L.mist); s('uCS', L.cs || CS0); s('uCS0', o || !L.cs0 ? Z4 : L.cs0); s('uCam', S.cam.pos); s('uClipY', o ? -1e9 : CLIPY); s('uTime', time);
  const lt = o || HERO.light;                                                      // HERO.light：展示時改用自己的主光（創角、裝備頁）
  if (lt) { G.uLightDir.value.set(...lt.dir).normalize(); G.uSun.value.setRGB(...(lt.sun || [1, 1, 1]).map(lin)); G.uShadeTint.value.setRGB(...(lt.shade || [.9, .9, .94]).map(lin)); G.uRimPower.value = .4; }
  else {
    // 白天跟著太陽與天光走；入夜後兩者都很暗，保留色調、只把亮度墊到看得清臉的程度
    for (let i = 0; i < 3; i++) { sunV[i] = L.amb[i] * .42 + L.sun[i] * .8; shV[i] = L.amb[i] * 1.12; }
    const a = lum(sunV), b = lum(shV), ka = Math.max(1, CFG.face / Math.max(a, .02)) * Math.min(1, CFG.sunMax / Math.max(a, .02)), kb = Math.max(1, CFG.shade / Math.max(b, .02));
    const soft = (v, k, l, t) => { const x = v * k; return k > 1.01 ? x + (l * k - x) * t : x; };                 // 墊亮時略往灰靠，月光才不會變成藍臉
    G.uSun.value.setRGB(...sunV.map(v => lin(Math.min(1.35, soft(v, ka, a, .35))))); G.uShadeTint.value.setRGB(...shV.map(v => lin(Math.min(1.02, soft(v + (b - v) * .4, kb, b, .30)))));
    G.uLightDir.value.set(L.dir[0], L.dir[1], L.dir[2]).normalize(); G.uRimPower.value = .55 * (1 - .45 * (L.night || 0));
  }
}

// =====================================================================================================
// 2. 建立：世界準備好才開始，分散到許多幀。著色器先交給驅動並行編譯，問到「好了」才取用
// =====================================================================================================
const tier = t => t[qName] != null ? t[qName] : t.high;
function fail(e, l) { XX.logErr('heroBody.' + l, e); dead = true; gen = null; HERO.ready = false; HERO.kind = 'fallback'; HERO.stage = 'failed'; sayReady(false); }
async function start() {
  if (av || dead || HERO.stage) return;
  HERO.stage = 'parts'; const t0 = now(); let worst = 0, last = now();
  try {
    if (!window.XX_LIANYUE) throw new Error('漣月未打包進這個版本');
    LY = window.XX_LIANYUE(); await frame();
    LY.TEX.scale = tier(CFG.tex); LY.setHost({ glsl: hostGLSL(), uniforms: U });
    const mark = () => { worst = Math.max(worst, now() - last); };
    const h = XX.hero && XX.hero.get ? XX.hero.get() : null;
    av = await LY.createAvatar({ look: LY.cleanLook(h && h.look ? h.look : LOOK0), weapon: { id: 'mujian' }, stance: 'sheathed', onProgress: async (n, k) => { mark(); HERO.progress = .7 * k; if (now() - last > allow()) { await frame(); last = now(); } } });
    HERO.height = 1.69 * (1 + .075 * ((av.look.body && av.look.body.height) || 0)); mark(); HERO.stage = 'gpu'; await frame();
    const GX = LY.GX; R = new GX.WebGLRenderer({ gl }); R.info.autoReset = false; scene = new GX.Scene(); scene.add(av.object); tsm = new GX.ExternalTexture(SM.tex, 0x8C1A); sdt = new GX.ExternalTexture(SF.dt);
    M4a = new GX.Matrix4(); q1 = new GX.Quaternion(); q2 = new GX.Quaternion(); q3 = new GX.Quaternion(); v1 = new GX.Vector3(); v2 = new GX.Vector3();
    av.on('equip', () => { tagT = 0; }); tag(); wantWeapon(true);
    HERO.stats = { create: Math.round(now() - t0), worst: Math.round(worst), modules: 0, gpu: 0, gpuWorst: 0 }; gpuT0 = now(); gen = R.warm(av.object); steps = 0;
  } catch (e) { fail(e, 'create'); }
}
let steps = 0, gpuT0 = 0, frT = 0, frMs = 16;
function allow() { return Math.max(XX.state === 'title' || XX.state === 'menu' ? CFG.budgetTitle : CFG.budget, Math.min(150, frMs * CFG.share)); }
function pump() {                       // 每一幀做幾步暖機
  const nw = now(); if (frT) frMs += (Math.min(nw - frT, 2000) - frMs) * .3; frT = nw;
  if (!gen || dead) return;
  const t0 = now(), max = allow();
  try {
    if (SM.tex) { feed(null, 0); }
    for (;;) {
      const a = now(), r = gen.next(), d = now() - a; HERO.stats.gpuWorst = Math.max(HERO.stats.gpuWorst, Math.round(d));
      if (r.done) { gen = null; if (!HERO.ready) { HERO.stats.gpu = Math.round(now() - gpuT0); up(); } return; }
      steps++; HERO.progress = Math.max(HERO.progress, Math.min(.99, .7 + steps * .0011));
      if (r.value === 'wait' || now() - t0 > max) return;
    }
  } catch (e) { fail(e, 'warm'); }
}
function up() { HERO.progress = 1; HERO.stage = 'ready'; HERO.kind = 'lianyue'; warp = true; HERO.tick = tick; HERO.draw = draw; HERO.play = play; HERO.stop = stop; HERO.clipDur = clipDur; tick(1 / 60); HERO.ready = true; standin(false); sayReady(true); XX.emit('charReady', HERO); }
// 描邊放在第 1 層：倒影與投影不畫它
let tagT = 0;
function tag() { av.object.traverse(o => { if (o.geometry && LY.meshRole(o) === 'outline') o.layers.set(1); }); }

// =====================================================================================================
// 3. 狀態 → 動作（對照表在 51-hero-acts.js）。連段序號、命中時刻、走跑速度都由遊戲決定
// =====================================================================================================
const ONE = { act: null, k: '', until: 0, hold: 0, force: false, hit: 0, out: 0, pri: 0 }, E = { atk: 0, dodge: 0, jumps: 0, air: false, dead: false, combo: 0, comboT: -9, airT: 0, hurtT: 0 };
let loopK = '', fightT = -99, M4a, q1, q2, q3, v1, v2;
const acts = () => XX.heroActs, tune = () => XX.heroTune, T0 = () => XX.time || time;
function resolve(a) {                   // → 片段名稱
  if (!a.move) return a.clip;
  const W = av.weapon, k = W && W.grip && W.grip.kind, M = !P.fly && k && LY.MOVES[k];
  return M && M.length ? M[(a.move - 1) % M.length].name : 'attack' + a.move;
}
const info = a => { const c = LY.CLIPS[resolve(a)]; if (!c) return null; const sp = a.speed || 1, hit = c.events && (c.events.find(e => e[0] && /hit|release/.test(e[1])) || [0])[0], t0 = a.hitAt && hit ? Math.max(0, hit - a.hitAt * sp) : a.t0 || 0; return { c, sp, t0, hit, end: a.end || c.dur }; };
function clipDur(n) { const a = acts()[n], i = a && info(a); return i ? Math.max(.2, (i.end - i.t0) / i.sp) : 1; }     // 倍率 1 時演幾秒
// 播一個單次動作。t0 是 0..1 的起點比例；hold 秒內不讓走跑搶走身體
function play(name, o) {
  const a = acts()[name], i = a && !dead && info(a); if (!i) return false; o = o || {};
  if (a.loop) { loopK = ''; return true; }
  const rate = o.rate > 0 ? o.rate : 1, sp = i.sp * rate, len = i.end - i.t0, hold = o.hold != null ? +o.hold : a.freeze ? .4 : Math.min(len / sp * .7, .6);
  const t0 = i.t0 + (a.hitAt ? 0 : clamp(+o.t0 || 0, 0, .9) * len);
  if (a.move && !P.swim) { fightT = T0(); }
  av.cancel(); if (!av.play(resolve(a), { speed: sp, fade: Math.min(.14, .2 / sp), t0: Math.max(t0, 1e-3), lift: a.lift != null ? a.lift : 1 })) return false;
  if (a.move && av.stance !== 'drawn' && !P.fly && !P.swim) av.draw();             // 出招就拔劍（忙碌中：兵器直接到手）
  ONE.act = a; ONE.k = name; ONE.until = T0() + hold; ONE.end = i.end; ONE.hit = a.out ? i.hit + .1 : 0; ONE.out = a.out ? a.out * rate : 0; ONE.loop = !!o.loop; loopK = ''; HERO.hold = hold;
  return true;
}
function stop() { if (ONE.act) { ONE.act = null; av.cancel(); loopK = ''; HERO.hold = 0; } }
function loop(k) {
  if (loopK === k) return; const a = acts()[k]; if (!a) return; loopK = k;
  if (a.ride) { av.ride(true); return; } if (av.riding) av.ride(false);
  av.play(a.clip, { fade: k === 'run' || k === 'walk' ? .2 : .3 });
}
function drive() {
  const t = T0(), sp = Math.hypot(P.vx, P.vz), Tn = tune(), swim = P.swim && !P.onRaft;
  // ---- 邊緣觸發 ----
  if (P.atk > E.atk + 1e-4 || (P.atk > 0 && E.atk <= 0)) { E.combo = t - E.comboT > .9 ? 0 : (E.combo + 1) % 3; E.comboT = t; const n = XX.combat && XX.combat.comboIdx ? XX.combat.comboIdx() : E.combo; play('basic' + ((n % 3) + 1), { hold: P.atk }); }
  if (P.dodge > 0 && E.dodge <= 0) play(P.dback ? 'dodgeB' : 'dodge', { hold: P.dodge });
  if (P.air && !P.fly && !swim) {
    if ((P.jumps | 0) === 1 && E.jumps !== 1 && P.vy > 0 && !(P.atk > 0)) play('jump', { hold: .3 });
    if ((P.jumps | 0) === 2 && E.jumps === 1) play('jump2', { hold: .42 });
    E.airT += dtN;
  } else { if (E.air && E.airT > .45 && !P.fly && !swim && sp < 1 && !ONE.act) play('land', { hold: .12 }); E.airT = 0; }
  if (PL.dead && !E.dead) play('dead', { hold: 1e9 }); if (!PL.dead && E.dead) stop();
  E.atk = P.atk; E.dodge = P.dodge; E.jumps = P.air ? P.jumps | 0 : 0; E.air = P.air; E.dead = !!PL.dead;
  if (CHG.on && !(ONE.act && ONE.k === 'charge')) play('charge', { hold: 1e9 }); else if (!CHG.on && ONE.k === 'charge' && ONE.until > t + 1e8) stop();
  // ---- 進行中的單次動作 ----
  if (ONE.act) {
    const a = av.fairy.anim, busy = !!av.busy, tm = a.time;
    if (busy && ONE.act.freeze && tm >= ONE.act.freeze) a.speed = t < ONE.until ? 1e-4 : Math.max(a.speed, 1.4);     // 停住，等換動作
    if (busy && ONE.hit && tm > ONE.hit) a.speed = ONE.out;
    const move = sp > Tn.moveMin && !P.fly || P.air || swim;
    if (!busy || (t >= ONE.until && (move || tm >= ONE.end || P.fly && ONE.act.move)) || (swim && ONE.k !== 'dead')) { ONE.act = null; av.cancel(); loopK = ''; }
  }
  // ---- 循環 ----
  if (!ONE.act) loop(P.fly ? 'fly' : swim ? (sp > .4 ? 'swim' : 'swimIdle') : P.air ? 'fall' : S.horse ? 'ride' : P.onRaft ? 'raft' : PL.meditating ? 'meditate' : sp > Tn.moveMin ? (sp < Tn.walkMax ? 'walk' : 'run') : 'idle');
  else if (P.fly !== av.riding && !swim) av.ride(!!P.fly);
  // ---- 兵器：戰鬥中握在手上，平時收在背後 ----
  let fight = false; try { fight = !!(XX.enemySys && XX.enemySys.inCombat > 0); } catch (e) { /* optional */ } if (fight) fightT = t;
  const la = acts()[loopK], want = la && la.sheathe ? 'sheathed' : t - fightT < Tn.combatHold ? 'drawn' : 'sheathed';
  if (av.stance !== want && !ONE.act && !P.air && !P.fly && !PL.meditating) want === 'drawn' ? av.draw() : av.sheathe();
}
XX.on('playerHit', () => { if (!av || !HERO.ready || PL.dead) return; const t = T0(); if (t - E.hurtT < .9 || ONE.act || P.air || P.fly || P.swim || P.atk > 0 || P.dodge > 0 || PL.castLock > 0) return; E.hurtT = t; play('hurt', { hold: .22 }); });

// =====================================================================================================
// 4. 每幀：位置、身體、對外的量測點
// =====================================================================================================
const eA = [0, 0, 0], eB = [0, 0, 0], hnd = [0, 0, 0], base = [0, 0, 0], tip = [0, 0, 0], blade = { base, tip }, bH = [0, 0, 0], bT = [0, 0, 0], mat = new Float32Array(16), vel = [0, 0, 0], wnd = [0, 0, 0];
let va, vb, dtN = 0, warp = true, lx = 0, ly = 0, lz = 0, swimK = 0;
function place(dt) {
  const o = av.object, swim = P.swim && !P.onRaft, sp = Math.hypot(P.vx, P.vz), mv = Math.min(sp / 2, 1); swimK += ((swim ? 1 : 0) - swimK) * (1 - Math.exp(-dt * 5)); if (swimK < .003) swimK = 0;
  let y = P.y + (HERO.lift || 0) + (P.fly ? Math.sin(time * 2.2) * .06 : 0) + (S.horse ? 1.18 : 0), pitch = P.fly ? HERO.pitch : 0, pv = .9;
  if (swimK) { pitch += swimK * (.35 + mv * .85); pv = lerp(pv, 1.22, swimK); y += swimK * (1.02 + .08 * mv - pv + Math.sin(time * 3.5) * .025 * (.4 + mv)); }   // 胸口在水面上下，越快越伏低
  // 先繞胸口俯仰，再繞前進軸側傾
  q1.setFromAxisAngle(v1.set(0, 1, 0), P.yaw); q2.setFromAxisAngle(v1.set(1, 0, 0), pitch); q1.multiply(q2); v2.set(0, -pv, 0).applyQuaternion(q1); v2.x += P.x; v2.y += y + pv; v2.z += P.z;
  if (Math.abs(HERO.roll) > .004) { const py = P.y + (P.fly ? .25 : .9); q3.setFromAxisAngle(v1.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), HERO.roll); v2.x -= P.x; v2.y -= py; v2.z -= P.z; v2.applyQuaternion(q3); v2.x += P.x; v2.y += py; v2.z += P.z; q1.premultiply(q3); }
  o.position.copy(v2); o.quaternion.copy(q1); o.updateMatrixWorld(true);
  const d = Math.hypot(P.x - lx, P.y - ly, P.z - lz); lx = P.x; ly = P.y; lz = P.z; if (warp || d > 2.5 + Math.hypot(sp, P.vy || 0) * Math.max(dt, .05) * 2) { warp = false; av.reset(); }      // 傳送：衣髮重新垂好
}
function tick(dt) {
  dtN = dt; if (!va) { va = new LY.GX.Vector3(); vb = new LY.GX.Vector3(); }
  try {
    drive(); place(dt);
    // 表情、視線
    const x = HERO.expr, k = x.kiri > .15 ? 1 : 0; av.setExpression('smile', Math.min(1, x.smile)); av.setExpression('angry', k ? .45 * x.kiri : 0); av.setExpression('blink', HERO.blink > 0 ? 1 : 0);
    const st = XX.cam && XX.cam.staged, tg = !st && XX.target ? XX.target() : null, c = S.cam.pos;
    av.lookAt(HERO.lookTarget || (st ? [c[0], c[1], c[2]] : tg ? [tg.x, (tg.y || P.y) + (tg.h || 1.6) * .8, tg.z] : null));
    vel[0] = P.vx; vel[1] = P.vy || 0; vel[2] = P.vz; const w = S.wind ? S.wind.s * 1.3 : .2, wd = S.wind ? S.wind.d : 0; wnd[0] = Math.cos(wd) * w; wnd[2] = Math.sin(wd) * w;
    av.update(dt, { velocity: vel, wind: wnd }); R.frameToken = FRAME_N;
    // 對外的量測點
    mat.set(av.object.matrixWorld.elements); HERO.matrix = mat; av.hand('R', va); hnd[0] = va.x; hnd[1] = va.y; hnd[2] = va.z; HERO.hand = hnd;
    const ok = av.edge(va, vb), held = ok && !av.riding && av.weapon && !av.weapon.worn && av.holding === 'hand'; if (ok) { base[0] = va.x; base[1] = va.y; base[2] = va.z; tip[0] = vb.x; tip[1] = vb.y; tip[2] = vb.z; }
    HERO.blade = held ? blade : null; HERO.trail = held && ONE.act && ONE.act.move && av.swing ? 1 : 0;
    const b = HERO.board; b.w += ((av.riding ? 1 : 0) - b.w) * (1 - Math.exp(-dt * 5)); if (av.riding && ok) { b.hilt = bH; b.tip = bT; for (let i = 0; i < 3; i++) { bH[i] = base[i]; bT[i] = tip[i]; } } else b.tip = null;
    if (now() > tagT) { tagT = now() + 700; tag(); wantWeapon(false); }
    fails = 0;
  } catch (e) { if (++fails > 20) fail(e, 'tick'); else throw e; }
}

// =====================================================================================================
// 5. 繪製（引擎的 heroDraw 呼叫；GL 狀態由渲染器自己保存與還原）
// =====================================================================================================
const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], cam = { view: null, projection: null }, req = { framebuffer: null, viewport: [0, 0, 1, 1], camera: cam, scene: null, layersMask: 1, pass: 'opaque', srgb: false };
let mv = null, mp = null, late = false, lateFB = null, lateRB = null, lateK = '';
function into(pass, fb, w, h, mask, view, proj) {
  mv = mv || new LY.GX.Matrix4(); mp = mp || new LY.GX.Matrix4(); mv.fromArray(view); mp.fromArray(proj); cam.view = mv; cam.projection = mp;
  req.framebuffer = fb; req.viewport[2] = w; req.viewport[3] = h; req.scene = scene; req.layersMask = mask; req.pass = pass; const c = R.info.render.calls; R.renderInto(req); const n = R.info.render.calls - c; stats.draws += n; HERO.draws[pass] = n;
}
HERO.draws = {};
const proj = () => M4.persp(58 * Math.PI / 180, rndW() / rndH(), .08, 5000);
// 她身後看得到水面嗎：水面在場景之後才畫，先畫好的薄紗會把它擋掉一塊 → 這時改在水之後畫
function waterBehind() {
  if (P.swim) return false;
  const c = S.cam.pos, wy = WO.o[1]; if (c[1] <= wy + .05) return false;
  for (const h of [.1, .8, 1.5]) for (const s of [-.45, .45]) {
    const x = P.x + Math.cos(S.cam.yaw) * s, z = P.z - Math.sin(S.cam.yaw) * s, y = P.y + h, dy = y - c[1]; if (dy > -.01) continue;
    const t = (wy - c[1]) / dy; if (t < 1 || t > 60) continue; const X = c[0] + (x - c[0]) * t, Z = c[2] + (z - c[2]) * t; if (hAt(X, Z) < wy - .02) return true;
  }
  return false;
}
function draw(pass, target) {
  if (!SM.tex && pass !== 'opaque') return;
  const w = SF.w, h = SF.h, mask = tier(CFG.outline) ? 3 : 1;
  if (pass === 'shadow') { feed(null, 0); into('shadow', SM.fbs[SM.cur.slot], SM.size, SM.size, 1, I4, VP); return; }
  const pr = proj(), view = M4.mul(invert(pr), VP);
  if (pass === 'reflection') { feed(null, 0); into('opaque', RFL.fb, RFL.w, RFL.h, 1, view, pr); return; }
  if (pass === 'opaque') { feed(null, 0); into('opaque', SF.ms, w, h, mask, view, pr); return; }
  if (pass === 'sheer') { late = waterBehind(); if (late) return; feed(null, 0); into('transparent', SF.ms, w, h, mask, view, pr); return; }
  if (pass === 'sheerLate' && late) {
    let fb = target || null;
    if (fb) { const k = w + 'x' + h; if (lateK !== k || lateC !== SF.color) { lateK = k; lateC = SF.color; if (!lateFB) { lateFB = gl.createFramebuffer(); lateRB = gl.createRenderbuffer(); } gl.bindRenderbuffer(gl.RENDERBUFFER, lateRB); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, lateFB); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, SF.color, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, lateRB); } fb = lateFB; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);     // 只給薄紗自己用的深度；跟場景的遮擋在著色器裡比 SF.dt
    feed(null, 1); into('transparent', fb, w, h, mask, view, pr); feed(null, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target || null); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.colorMask(false, false, false, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true);
  }
}
let lateC = null;

// =====================================================================================================
// 6. 快照：把她單獨畫進一張透明底的小圖（頭像、紙娃娃、殘影都用它）
// =====================================================================================================
const SN = { fb: null, rb: null, w: 0, h: 0 };
function target(tex, w, h) { if (!SN.fb) { SN.fb = gl.createFramebuffer(); SN.rb = gl.createRenderbuffer(); } gl.bindRenderbuffer(gl.RENDERBUFFER, SN.rb); if (SN.w !== w || SN.h !== h) { SN.w = w; SN.h = h; gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); } gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, SN.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, SN.rb); gl.viewport(0, 0, w, h); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); return SN.fb; }
const STUDIO = yaw => ({ dir: [Math.sin(yaw + .5), .75, Math.cos(yaw + .5)], sun: [1.02, 1, .98], shade: [.90, .89, .94] });
/** HERO.snapshot({ w, h, focus:.5（身高比例）, size:1.9（畫面高幾公尺）, yaw:0（0＝正面）, pitch:0, light, ss:2 }) → 透明底 canvas；還沒準備好時為 null。在 XX.drawUI／事件裡呼叫都可以 */
HERO.snapshot = function (o) {
  if (!HERO.ready || gl.isContextLost()) return null; o = Object.assign({ w: 256, h: 256, focus: .5, size: 1.9, yaw: 0, pitch: 0, ss: 2 }, o); const w = Math.round(o.w * o.ss), h = Math.round(o.h * o.ss);
  const fb0 = gl.getParameter(gl.FRAMEBUFFER_BINDING), vp0 = gl.getParameter(gl.VIEWPORT), tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  const fb = target(tex, w, h), cy = P.y + (HERO.lift || 0) + HERO.height * o.focus, f = 22 * Math.PI / 180, D = o.size / (2 * Math.tan(f / 2)), a = P.yaw + o.yaw, cp = Math.cos(o.pitch), eye = [P.x + Math.sin(a) * cp * D, cy + Math.sin(o.pitch) * D, P.z + Math.cos(a) * cp * D];
  const pr = M4.persp(f, w / h, D * .2, D * 3), vw = M4.lookAt(eye, [P.x, cy, P.z], [0, 1, 0]); feed(o.light || STUDIO(a), 0); into('opaque', fb, w, h, 3, vw, pr); into('transparent', fb, w, h, 3, vw, pr); feed(null, 0);
  const px = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, fb0); gl.viewport(...vp0); gl.deleteTexture(tex);
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; const id = x.createImageData(w, h); for (let y = 0; y < h; y++) id.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(id, 0, 0);
  const r = document.createElement('canvas'); r.width = o.w; r.height = o.h; const rx = r.getContext('2d'); rx.imageSmoothingQuality = 'high'; rx.drawImage(c, 0, 0, o.w, o.h); return r;
};
// ---- 殘影：拍一張面向鏡頭的剪影，立成一片加亮的看板（不必重畫十幾萬個三角形） ----
const GH = { list: [], max: 5, w: 192, h: 256, prog: null, ok: null, size: 2.5 };
const GVS = 'uniform vec4 gA;uniform vec4 gR;uniform vec3 gU;out vec2 vUV;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vUV=q;q=q*2.-1.;gl_Position=uVP*vec4(gA.xyz+gR.xyz*q.x*gR.w+gU*q.y*gA.w,1.);}';
const GFS = 'in vec2 vUV;out vec4 o;uniform sampler2D gT;uniform vec3 gC;uniform float gK;uniform highp sampler2D uSceneD;void main(){if(gl_FragCoord.z>texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)discard;vec4 t=texture(gT,vUV);if(t.a<.05)discard;float l=dot(t.rgb,vec3(.3,.59,.11));o=vec4(gC*(.10+.55*l*l)*gK,1.);}';
HERO.ghost = function () {               // 拍下現在的姿勢（下一次 drawGhosts 之前）
  if (!HERO.ready) return false; let g = GH.list.find(q => !q.on); if (!g) { if (GH.list.length < GH.max) { g = { on: false, tex: XX.makeTex(GH.w, GH.h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR), p: [0, 0, 0] }; GH.list.push(g); } else g = GH.list.reduce((a, b) => a.t < b.t ? a : b); }
  const fb0 = gl.getParameter(gl.FRAMEBUFFER_BINDING), vp0 = gl.getParameter(gl.VIEWPORT), c = S.cam.pos, m = g.p; m[0] = P.x; m[1] = P.y + (HERO.lift || 0) + .92; m[2] = P.z; const D = Math.max(1, Math.hypot(c[0] - m[0], c[1] - m[1], c[2] - m[2])), f = 2 * Math.atan(GH.size / 2 / D);
  const fb = target(g.tex, GH.w, GH.h), pr = M4.persp(f, GH.w / GH.h, Math.max(.05, D - 2.5), D + 3), vw = M4.lookAt(c, m, [0, 1, 0]); feed(null, 0); U.hk_uSMOn.value = 0; into('opaque', fb, GH.w, GH.h, 1, vw, pr); feed(null, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, fb0); gl.viewport(...vp0);
  g.r = [vw[0], vw[4], vw[8]]; g.u = [vw[1], vw[5], vw[9]]; g.t = XX.time; g.on = true; return true;
};
HERO.drawGhosts = function (life, cA, cB) {     // 在 XX.drawFxLate 裡呼叫（混合加亮、對 SF.dt 比深度）
  let any = false; const t = XX.time; for (const g of GH.list) { if (g.on && (t - g.t > life || t < g.t)) g.on = false; any = any || g.on; } if (!any) return;
  if (!GH.prog) { if (!GH.ok) GH.ok = progLate(GVS, GFS); if (!GH.ok()) return; GH.prog = program(GVS, GFS, 'heroGhost'); }
  const p = GH.prog; gl.useProgram(p); setCommon(p); gl.uniform1i(p.u('gT'), 7); gl.bindVertexArray(fsVAO); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
  for (const g of GH.list) { if (!g.on) continue; const k = 1 - (t - g.t) / life; XX.bindTex(g.tex); gl.uniform4f(p.u('gA'), g.p[0], g.p[1], g.p[2], GH.size / 2); gl.uniform4f(p.u('gR'), g.r[0], g.r[1], g.r[2], GH.size / 2 * GH.w / GH.h); gl.uniform3fv(p.u('gU'), g.u); gl.uniform3f(p.u('gC'), lerp(cB[0], cA[0], k), lerp(cB[1], cA[1], k), lerp(cB[2], cA[2], k)); gl.uniform1f(p.u('gK'), k * k * 1.5); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); stats.draws++; }
  gl.bindVertexArray(null);
};

// =====================================================================================================
// 7. 造型與兵器
// =====================================================================================================
const LOOK0 = { outfit: 'shuangyue', hair: 'yunfeng' };
/** 目錄與色票（創角、工具用）；漣月的程式還沒載入時會先載入 */
HERO.lookTables = () => { LY = LY || (window.XX_LIANYUE ? window.XX_LIANYUE() : null); return LY ? { OUTFITS: LY.OUTFITS, HAIRS: LY.HAIRS, DYES: LY.DYES, SWORDS: LY.SWORDS, DEFAULT: LY.DEFAULT_LOOK, clean: LY.cleanLook, EYES: LY.EYES, FACES: LY.FACES, MOUTHS: LY.MOUTHS, BODY: LY.BODY, HANDLES: LY.HANDLES, RANGE: LY.RANGE, PALETTE: LY.PALETTE, dyesOf: LY.dyesOf, SCHEMES: LY.SCHEMES, LOOKS: LY.LOOKS, ELEMENTS: LY.ELEMENTS, TIERS: LY.TIERS } : null; };
Object.defineProperty(HERO, 'look', { get: () => av ? av.look : null, configurable: true });
// 「整套換成 l」：漣月的 setLook 是局部合併，這裡把 l 沒提到、身上卻有的欄位補成 null（＝還原）
function whole(l) {
  const c = LY.cleanLook(l || LOOK0), n = av.look, o = { outfit: c.outfit || LOOK0.outfit, hair: c.hair || LOOK0.hair }, g = (a, b) => { const r = {}; for (const k in a || {}) r[k] = null; for (const k in b || {}) r[k] = b[k]; return r; }, f = c.face || {};
  o.colors = g(n.colors, c.colors); o.body = g(n.body, c.body); o.face = g(n.face, f); o.face.eye = f.eye || 'apricot'; o.face.pts = g(n.face && n.face.pts, f.pts); if (!f.pts && (f.shape || f.mouth)) delete o.face.pts; return o;
}
let lookQ = null, lookBusy = null;
/** 換成這個造型（整套取代；null＝她原本的樣子）。建立前呼叫會等建立完再套用；連續呼叫只做最後一次。
 *  opts.live：拖曳中，只動顏色、骨架與輪廓，放手後要再不帶 live 呼叫一次。回傳 Promise */
HERO.setLook = async function (l, opts) {
  if (!await HERO.whenReady) return false; lookQ = { l, live: !!(opts && opts.live) }; if (lookBusy) return lookBusy;
  return lookBusy = (async () => {
    try {
      while (lookQ) {
        const q = lookQ, p = whole(q.l), n = av.look, swap = p.outfit !== n.outfit || p.hair !== n.hair; lookQ = null;
        const nz = o => { const r = {}; for (const k in o) if (o[k] != null) r[k] = o[k]; return r; }, st = o => JSON.stringify(Object.entries(nz(o)).sort());
        if (st(p.colors) === st(n.colors)) delete p.colors; if (st(p.body) === st(n.body) && (q.live || !stale)) delete p.body;          // 沒變的不送：身形會重建布料，臉會重算表情
        if (p.face.pts !== undefined && st(Object.assign({}, p.face, { pts: null })) === st(Object.assign({}, n.face, { pts: null })) && st(p.face.pts) === st(n.face.pts) && (q.live || !stale)) delete p.face;
        if (!q.live) stale = false; else if (p.body || p.face) stale = true;
        await av.setLook(p, { live: q.live }); HERO.height = 1.69 * (1 + .075 * ((av.look.body && av.look.body.height) || 0)); if (swap) { tag(); warp = true; } if (swap && !gen) gen = R.warm(av.object);
      }
      return true;
    } catch (e) { XX.logErr('heroBody.setLook', e); return false; } finally { lookBusy = null; }
  })();
};
let stale = false;                      // 拖曳過、還沒重算表情
/** 先把一套衣服／髮型建好但不穿上（創角頁閒著時做，點下去就不必等） */
HERO.preloadLook = async l => { if (!av || dead) return false; try { await av.fairy.preload(l); tag(); if (!gen) gen = R.warm(av.object); return true; } catch (e) { XX.logErr('heroBody.preload', e); return false; } };
// ---- 臉上的拉點（創角「描容」用）：世界座標與反解 ----
const HV = { a: null, r: null, q: null };
HERO.faceDot = (id, side) => { const h = av && LY.HANDLES[id]; if (!h) return null; HV.a = HV.a || new LY.GX.Vector3(); const v = av.fairy.handlePos(h, side, HV.a); return [v.x, v.y, v.z]; };
/** 頭的朝向：f 正面、r 角色左側（世界座標單位向量） */
HERO.faceAxes = () => { if (!av) return null; const V = LY.GX.Vector3, q = (HV.q = HV.q || new LY.GX.Quaternion()); av.fairy.bone('head').getWorldQuaternion(q); const f = new V(0, 0, 1).applyQuaternion(q), r = new V(1, 0, 0).applyQuaternion(q); return { f: [f.x, f.y, f.z], r: [r.x, r.y, r.z] }; };
/** 在畫面上把拉點拖了世界向量 d（公尺），鏡頭看出去的方向 eye → 新的位移 [x,y,z] 公釐 */
HERO.facePull = (id, side, v0, d, eye) => {
  const h = av && LY.HANDLES[id]; if (!h) return null; const V = LY.GX.Vector3, q = (HV.q = HV.q || new LY.GX.Quaternion()); av.fairy.bone('head').getWorldQuaternion(q).invert(); const s = 1000 / (1 + .075 * ((av.look.body && av.look.body.height) || 0));
  const a = new V(d[0], d[1], d[2]).applyQuaternion(q).multiplyScalar(s), e = new V(eye[0], eye[1], eye[2]).applyQuaternion(q).normalize(); if (side < 0) { a.x = -a.x; e.x = -e.x; } const m = h.max, lim = v => v.map(x => Math.round(clamp(x, -m, m) * 100) / 100);
  return lim(av.fairy.solveHandle(id, v0, [h.mid ? 0 : a.x, a.y, a.z], [e.x, e.y, e.z], lim));
};
// ---- 兵器與法衣：對照表在 51-hero-gear.js ----
let wpnK = '', tintK = '';
function wantWeapon(first) {
  let o = null, tint = null;
  try { const T = tune().weapon, w = XX.heroGear ? XX.heroGear.now() : { weapon: null }; o = HERO.weaponOverride || w.weapon || T.none; tint = w.tint || null; } catch (e) { o = 'mujian'; }
  o = typeof o === 'object' ? o : { id: o }; const tk = JSON.stringify(tint); if (tk !== tintK) { tintK = tk; av.setOverlay(tint); }
  const k = JSON.stringify(o); if (k === wpnK) return; const mesh = !wpnK || JSON.parse(wpnK).id !== o.id || JSON.parse(wpnK).tier !== o.tier; wpnK = k;
  av.equip(Object.assign({ tier: 0, elements: [] }, o)).then(() => { tag(); if (!first && mesh && !gen) gen = R.warm(av.object); }).catch(e => XX.logErr('heroBody.equip', e));
}
/** 指定兵器 { id, tier, elements } 或名稱；null 回到依裝備自動選 */
HERO.setWeapon = o => { HERO.weaponOverride = o || null; if (av) wantWeapon(false); };
HERO.weaponCache = () => LY && LY.cacheStats ? LY.cacheStats() : null;      // 給量測：{ live, idle, bytes }；閒置的最多留 4 份
XX.on('equipChanged', () => { if (av && !dead && HERO.ready) wantWeapon(false); });
Object.defineProperty(HERO, 'renderer', { get: () => R, configurable: true });    // 給量測：renderer.info.programs / memory / render
Object.defineProperty(HERO, 'avatar', { get: () => av, configurable: true });      // 給測試與工具；遊戲模組不要用

// =====================================================================================================
// 8. 替身：她還沒好（或失敗）時，場上由 figKit 的人物頂著，絕不會看不見主角
// =====================================================================================================
let fig = null;
function standin(on) {
  const E2 = XX.enemySys && XX.enemySys.figures;
  if (!on || !E2) { if (fig) { fig.hide = true; const i = E2 ? E2.indexOf(fig) : -1; if (i >= 0) E2.splice(i, 1); fig.dead = true; fig = null; } HERO.standin = on ? 'kid' : null; return; }
  if (!fig) { fig = { T: { model: 'human' }, who: '沈家姑娘', name: '', look: 'woman,young,white,sword', x: P.x, y: P.y, z: P.z, yaw: P.yaw, mv: 0, seed: .3, state: 'idle' }; E2.push(fig); }
  const sp = Math.hypot(P.vx, P.vz); fig.x = P.x; fig.y = P.y + (HERO.lift || 0); fig.z = P.z; fig.yaw = P.yaw; fig.mv = P.air || P.fly ? 0 : clamp(sp / 5, 0, 1); fig.pose = PL.meditating ? 'sit' : PL.dead ? 'kneel' : P.fly ? 'guard' : ''; fig.state = P.dodge > 0 ? 'dodge' : P.atk > 0 ? 'strike' : 'idle'; fig.cur = P.atk > 0 ? { anim: 'slash' } : null; fig.hide = !HERO.visible;
  HERO.standin = 'fig';
}
HERO.tick = null;
XX.reg('lateTick', function heroStandin() { if (!HERO.ready) standin(XX.state !== 'title' || HERO.kind === 'fallback'); }, 'heroStandin');
XX.reg('drawUI', function heroPump() { pump(); }, 'heroPump');
XX.onReady(function heroBodyInit() { setTimeout(start, 30); });
XX.playClip = function (name, rate, opts) { return HERO.play(name, Object.assign({ rate: rate || 1 }, opts || null)); };
XX.stopClip = function () { HERO.stop(); };
XX.hasClips = () => HERO.ready;
