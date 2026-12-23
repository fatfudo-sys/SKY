// SKY（雲夢仙途）橋接層：把角色單元（src/avatar.js）接上引擎的公開掛勾。插在引擎 script 之後即可，不改引擎任何一行。
//
//   const c = await SkyCharacter.attach({ look, weapon: { id: 'taisu', tier: 3, elements: ['fire'] } });
//   c.replace = false   並存（不藏原主角）    c.visible = false   暫時藏起    c.dispose()   完整拆除
//
// 本檔直接使用引擎的全域名稱（S、L、SM、SF、VP、CLIPY、COMMON、xxPass …），它們在傳統 script 之間互相看得到。
// 不需要引擎原本的 GLB 主角：沒載入、被拿掉、或載入失敗都能運作。
/* global XX, S, L, SM, SF, RFL, AQ, CH, WO, VP, CLIPY, COMMON, HIT, xxPass, gl, time, stats, sphereVis, waterH, hAt */
/* global drawChar:writable, drawSwordTrail:writable, elAura:writable, swordBlade:writable, buildProps:writable, chUpdate:writable */
import { WebGLRenderer, Scene, Matrix4, Vector3, Quaternion, Euler, ExternalTexture, setHost } from './src/gl/index.js';
import { G } from './src/core/toon.js';
import { createAvatar, meshRole } from './src/avatar.js';
import { extract, HOOKS_GLSL } from './sky-glsl.js';

export { createAvatar };
/** 圖層：不透明／描邊／薄紗（寫深度，趁場景緩衝還在時畫）／光效（水面之後才畫） */
const SOLID = 0, LINE = 1, SHEER = 2, FX = 3, bit = (...l) => l.reduce((m, x) => m | (1 << x), 0);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), has = (f) => { try { return f(); } catch { return undefined; } };
const UNIT = 24; // 角色貼圖借用 24–31；其中有引擎常駐的（天空雜訊、樹葉），所以用前由 hold() 記下、用後由 tidy() 還原

/* ---------- 引擎 uniform ---------- */
const TABLE = {
  uCam: () => S.cam.pos, uTime: () => time, uClipY: () => CLIPY, uL: () => L.dir, uSunC: () => L.sun, uAmb: () => L.amb, uHor: () => L.hor, uZen: () => L.zen, uFogD: () => 0.0021 * S.aer * (L.fogK == null ? 1 : L.fogK),
  uSunDir: () => L.sunDir, uMoonDir: () => L.moonDir, uNight: () => L.night, uHorSun: () => L.horSun, uMorn: () => L.morn, uXA: () => L.xa, uXAMist: () => L.mist, uCS0: () => (L.cs ? L.cs0 : ZERO4), uCS: () => L.cs || ZERO4, uWO: () => WO.o,
  uSMat: () => SM.mats, uSMOn: () => (SM.on ? SM.n : 0), uSMTex: () => [1 / Math.max(SM.size, 1), SM.texel || 0.05], uSMC: () => SM.uC, uSMP: () => SM.uP, uSMH: () => SM.uH, uSMH2: () => SM.uH2, uWind: () => [Math.cos(S.wind.d), Math.sin(S.wind.d), S.wind.s, 0],
};
const ZERO4 = [0, 0, 0, 0];
/** 引擎的貼圖：換畫質會重建，所以每次用到才取 */
const live = (get, target) => { const t = new ExternalTexture(null, target); Object.defineProperty(t, 'handle', { get: () => get() || null }); return t; };

function installHost(U) {
  const { glsl, uniforms } = extract(COMMON, ['fog', 'treeSh', 'uClipY']), table = { ...U };
  for (const n of uniforms) {
    if (n === 'uTSM') table.sky_uTSM = { value: live(() => SM.tex, 0x8C1A) };
    else { const f = TABLE[n]; if (!f) throw new Error(`引擎的霧／陰影多用了 ${n}，請在 character/bridge.js 的 TABLE 補上`); table['sky_' + n] = { get value() { return f(); } }; }
  }
  setHost({ glsl: `#define XX_FS 1\n${glsl}\n${HOOKS_GLSL}`, uniforms: table });
}

/* ---------- 主角替身：把原主角藏起來 ---------- */
/** 引擎的函式宣告可以改綁。每個包裝都看 hidden()，所以關掉 replace 就立刻恢復原樣；dispose 時若外面沒人再包一層就還原 */
function hideHero(hidden, edge, handAt) {
  const undo = [], wrap = (get, set, make) => { const old = has(get); if (typeof old !== 'function') return; const mine = make(old); set(mine); undo.push(() => { if (get() === mine) set(old); }); };
  const mute = (f) => function (...a) { return hidden() ? undefined : f.apply(this, a); };
  wrap(() => drawChar, (f) => { drawChar = f; }, mute); // 本體與投影（smHero 也呼叫它）
  wrap(() => drawSwordTrail, (f) => { drawSwordTrail = f; }, mute);
  wrap(() => elAura, (f) => { elAura = f; }, mute);
  wrap(() => swordBlade, (f) => { swordBlade = f; }, (f) => (...a) => (hidden() && edge()) || f(...a)); // 揮劍火花改沿實際刃線
  wrap(() => buildProps, (f) => { buildProps = f; }, (f) => () => { if (!hidden() || S.player.atk <= 0) return f(); const P = S.player, k = P.atk; P.atk = 0; try { return f(); } finally { P.atk = k; } }); // 原本用一串球體代表劍身
  wrap(() => chUpdate, (f) => { chUpdate = f; }, (f) => (dt) => { f(dt); if (hidden()) CH.wristW = handAt(); }); // 戰鬥與特效由手的位置出招
  const ghosts = has(() => XX.playerFx._dbg.G); // 閃避殘影是用原主角的網格畫的
  return { frame() { if (!hidden()) return; if (has(() => XX.playerFx._dbg.FX)) XX.playerFx._dbg.FX.ghostReq = 0; if (ghosts?.ghosts) for (const g of ghosts.ghosts) g.on = false; }, undo() { undo.reverse().forEach((f) => f()); undo.length = 0; if (has(() => CH.ok) === false) CH.wristW = null; } };
}

/* ---------- 動作對應 ---------- */
/** 遊戲狀態 → 角色動作。只讀 S.player 與事件，不改遊戲數值 */
function makeMotion(avatar, opt) {
  const P = S.player, anim = avatar.fairy.anim, off = []; let base = '', atk = 0, air = 0, pitch = 0, dodge = 0, idle = 0, charge = 0, hurt = 0, calm = 0, mine = false, strike = false;
  const loop = (n, fade = 0.22) => { if (base === n) return; base = n; avatar.play(n, { fade }); }, shot = (n, o) => { base = ''; strike = false; avatar.play(n, o); };
  /** 出招前自動拔出，戰鬥結束一陣子再收回；玩家自己選的持法不動 */
  const ready = () => { calm = 0; if (opt.autoDraw && avatar.weapon && avatar.stance === 'sheathed') { avatar.draw(); mine = true; } };
  const swing = () => { ready(); base = ''; strike = true; idle = 0; avatar.attack({ speed: opt.attackSpeed, fade: 0.08 }); };
  const moving = () => Math.hypot(P.vx, P.vz);
  off.push(XX.on('jump', () => { if (!P.fly) shot('jump', { speed: 1.25, fade: 0.1, lift: 0 }); }), XX.on('doubleJump', () => { if (!P.fly) shot('spin', { speed: 2.4, fade: 0.1 }); }), XX.on('playerHit', () => { hurt = 0.5; calm = 0; avatar.setExpression('angry', 0.6); if (!avatar.busy && !avatar.riding && !P.air && !P.swim && !S.horse && moving() < 1) shot('hurt', { speed: 1.2 }); }));
  /** 遊戲要求主角做招式動作（原本交給 GLB 的動作庫）：charge 蓄力、release 放招、atk1–3 揮擊 */
  const clip = (n, o = {}) => {
    if (n === 'charge') { const t = Math.max(0.35, o.hold || 0.8); charge = t + 0.4; ready(); shot('cast', { speed: 1.42 / t, fade: 0.14 }); } // 結印動作在 1.42 秒放出，配合蓄力時間
    else if (n === 'release' || /^atk[123]$/.test(n)) { if (charge > 0) charge = 0; else swing(); }
  };
  const old = XX.playClip, hook = function (n, r, o) { const ok = old.apply(this, arguments); if (!opt.active()) return ok; clip(n, o || {}); return true; }; XX.playClip = hook; off.push(() => { if (XX.playClip === hook) XX.playClip = old; });
  return {
    get base() { return base; }, clip,
    /** 每幀呼叫；回傳整個人的前傾 pitch */
    update(dt) {
      const sp = moving(), raft = P.onRaft, horse = S.horse && !raft, fly = !!P.fly && !horse, swim = P.swim && !raft, rest = !!has(() => XX.player.dead) || !!has(() => XX.playerFx.isMeditating());
      if (hurt > 0 && (hurt -= dt) <= 0) avatar.setExpression('angry', 0); charge = Math.max(0, charge - dt);
      if (P.atk > 0 && P.atk > atk + 1e-6 && opt.active()) swing(); atk = P.atk; if (fly !== avatar.riding) { avatar.ride(fly); base = ''; }
      if (!avatar.busy && (calm += dt) > opt.calmAfter && mine) { mine = false; if (avatar.stance === 'drawn') avatar.sheathe(); }
      if (P.air && !fly) air += dt; else { if (air > 0 && avatar.busy === 'jump' && avatar.busyT > 0.1) avatar.play('idle', { fade: 0.18 }); air = 0; } // 提早落地：不等騰空動作播完
      if (avatar.busy === 'jump' && P.vy < -9) avatar.cancel(); // 掉得比起跳處還低：改成下墜
      if (P.dodge > dodge + 1e-6 && !fly && !swim) shot('dodge', { speed: 1.6 }); dodge = P.dodge || 0;
      if (strike && avatar.busy) { // 出手前快、收勢慢：遊戲在按下約 0.1 秒就結算，刃要跟得上；放手後想走就不必等收勢做完
        const c = anim.clip, h = c.events?.find((e) => e[1] === 'attack:hit')?.[0]; anim.speed = h && anim.time < h ? clamp(h / opt.hitTime, opt.attackSpeed, 3.4) : opt.attackSpeed;
        idle = P.atk > 0 ? 0 : idle + dt; if (idle > 0.25 && sp > 1 && avatar.busyT > (c.cancel ?? 0.6)) { avatar.cancel(); strike = false; }
      }
      const n = rest ? 'meditate' : swim ? 'float' : raft || horse ? 'idle' : air > 0.45 && P.vy < 0 ? 'fall' : air > 0.9 ? 'fall' : sp > opt.runFrom ? 'run' : sp > 0.25 ? 'walk' : 'idle';
      if ((rest || !avatar.busy) && !fly) loop(n, n === 'meditate' ? 0.8 : 0.22); // 單次動作還在播就先不換底層動作；御劍的站姿由角色自己維持
      const k = P.dodge > 0 ? Math.sin(Math.PI * clamp(1 - P.dodge / 0.34, 0, 1)) : 0; pitch = damp(pitch, k ? (P.dback ? -0.26 : 0.2) * k : P.air && !fly ? clamp(-P.vy * 0.015, -0.12, 0.16) : 0, k ? 20 : 8, dt); return pitch;
    },
    dispose() { off.forEach((f) => f()); },
  };
}

/* ---------- 掛上 ---------- */
const DEFAULTS = { replace: true, visible: true, shadow: true, reflect: true, fx: true, autoDraw: true, calmAfter: 6, attackSpeed: 1.55, hitTime: 0.15, runFrom: 5.2, maxDist: 220, scale: 1, line: 1.25, dayRim: 0.85 };
let current = null;
/** 等引擎就緒後建立角色並接上所有掛勾。opt 為 createAvatar 的參數加上 DEFAULTS 各項 */
export async function attach(opt = {}) {
  if (current) throw new Error('角色已經掛上；要換一個請先 dispose()'); if (typeof XX === 'undefined' || typeof COMMON === 'undefined') throw new Error('找不到 SKY 引擎：請把這支 script 放在引擎之後');
  const o = { ...DEFAULTS, ...opt }, slot = current = {}; try { await new Promise((ok) => XX.onReady(ok, 'character')); return await setup(o, slot); } catch (e) { if (current === slot) current = null; throw e; }
}
export const attached = () => (current?.avatar ? current : null);

async function setup(o, slot) {
  const depth = live(() => SF.dt, 0x0DE1), U = { uSkyLit: { value: [1, 1, 1] }, uSkyLate: { value: 0 }, uSkyFade: { value: 0.35 }, uSkyDepth: { value: depth } }; installHost(U);
  let held = null; hold(); const R = new WebGLRenderer({ gl }); R.textureUnitBase = UNIT; R.restoreState = false; R.frameToken = 0; R.shadowMap.enabled = false; R.info.autoReset = false; tidy();
  let avatar; try { avatar = await createAvatar({ look: o.look, weapon: o.weapon, stance: o.stance, save: o.save, castShadow: true, onProgress: o.onProgress }); } catch (e) { hold(); R.dispose(); tidy(); setHost(); throw e; }
  const scene = new Scene(), P = S.player, pos = new Vector3(P.x, P.y, P.z), last = new Vector3(), e1 = new Euler(0, 0, 0, 'YXZ'), q1 = new Quaternion(), grip = new Vector3(), tip = new Vector3(), palm = new Vector3(), a = avatar.object, off = [], reg = (l, f) => { off.push(XX.reg(l, f, 'character')); };
  scene.add(a); a.scale.setScalar(o.scale); let lost = gl.isContextLost(), dead = false, failed = false, posed = false, near = true, ms = 0, cam = { view: new Float64Array(16), projection: new Float64Array(16) }, err = 0; const light = new Matrix4(), IDENT = new Matrix4(), count = { calls: 0, triangles: 0, ms: 0 };
  /* failed：連續出錯後停用仙子，原主角照常顯示，玩家不會變成隱形 */
  const alive = () => !dead && !lost && !failed, showing = () => alive() && c.visible && posed, hidden = () => !dead && !failed && c.replace && posed;
  const motion = makeMotion(avatar, Object.assign(o, { active: () => !dead && !failed && c.replace }));
  const hero = hideHero(hidden, () => (posed ? [grip.toArray(), tip.toArray()] : null), () => avatar.hand('R', palm).toArray());

  /** 每幀重新歸層：換裝、換兵器、進階都可能長出新網格，走訪一次只要幾十微秒 */
  function sort() { a.traverse((m) => { const t = m.material; if (!t) return; const role = meshRole(m); m.layers.set(role === 'solid' ? SOLID : role === 'outline' ? LINE : role === 'prepass' || t.depthWrite ? SHEER : FX); }); }

  /** 光：亮度整體交給 hostLight（顯示空間），明暗比例與冷暖交給卡通材質的陰影色 */
  function lights() { // 引擎在 render() 開頭才算好這一幀的光，所以到要畫時才取
    const lit = U.uSkyLit.value, tint = [0, 0, 0], K = [0.93, 0.95, 1.05]; for (let i = 0; i < 3; i++) { lit[i] = Math.min(1.12, (L.amb[i] * 0.42 + L.sun[i] * 0.80) * 0.93 + 0.02); tint[i] = Math.pow(clamp((L.amb[i] * 1.22 * K[i] + 0.012) / Math.max(lit[i], 0.02) / 0.80, 0.45, 1.25), 1.7); }
    G.uLightDir.value.set(L.dir[0], L.dir[1], L.dir[2]).normalize(); G.uSun.value.setRGB(1, 1, 1); G.uShadeTint.value.setRGB(tint[0], tint[1], tint[2]); const k = o.dayRim; G.uRim.value.setRGB(0.80 * k, k, 0.98 * k); G.uRimPower.value = 0.58; G.uShadowOn.value = 1; G.uMode.value = 0;
  }

  /** 在引擎移動主角之後、拍陰影之前擺好姿勢 */
  function tick(dt) {
    if (dead || lost) return; const t0 = performance.now(); const dx = P.x - pos.x, dy = P.y - pos.y, dz = P.z - pos.z, jumped = dx * dx + dy * dy + dz * dz > 16 || !posed; const lean = motion.update(dt), fx = has(() => XX.playerFx._dbg.FX) || {};
    pos.set(P.x, P.y, P.z); const r = fx.roll || 0; a.position.set(P.x, P.y + (fx.hover || 0), P.z); e1.set(lean, P.yaw, 0); a.quaternion.setFromEuler(e1); if (Math.abs(r) > 0.004) { q1.setFromAxisAngle(last.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), r); a.quaternion.premultiply(q1); }
    if (jumped) { a.updateMatrixWorld(true); avatar.reset(); /* 衣髮與兵器不要從舊位置甩過來 */ }
    const w = S.wind, ws = (w.s || 0) * 2.2, gust = 0.75 + 0.25 * Math.sin(time * 0.9); env.wind[0] = Math.cos(w.d) * ws * gust; env.wind[2] = Math.sin(w.d) * ws * gust; env.velocity[0] = P.vx; env.velocity[1] = P.air || P.fly ? P.vy || 0 : 0; env.velocity[2] = P.vz;
    let left = Math.min(dt, 0.2); do { const h = Math.min(left, 1 / 15); avatar.update(h, env); left -= h; } while (left > 1e-4); // 掉幀時補算，物理不會因為步長過大而爆開
    if (!avatar.edge(grip, tip)) { avatar.hand('R', grip); tip.set(Math.sin(P.yaw), -0.2, Math.cos(P.yaw)).multiplyScalar(0.9).add(grip); } /* 空手 */ posed = true; R.frameToken++; /* 這一幀的骨骼只上傳一次，陰影、倒影、本體共用 */ near = Math.hypot(P.x - S.cam.pos[0], P.y - S.cam.pos[1], P.z - S.cam.pos[2]) < o.maxDist; sort(); hero.frame(); ms = performance.now() - t0;
  }
  const env = { velocity: [0, 0, 0], wind: [0, 0, 0] };

  /** 相機只從 VP 反推：倒影時引擎給的是鏡射後的 VP，這樣兩種情況同一條路 */
  function camera() {
    const m = VP, V = cam.view, Q = cam.projection, row = (r) => [m[r], m[4 + r], m[8 + r], m[12 + r]], r0 = row(0), r1 = row(1), r2 = row(2), r3 = row(3), px = Math.hypot(r0[0], r0[1], r0[2]), py = Math.hypot(r1[0], r1[1], r1[2]);
    for (let k = 0; k < 4; k++) { V[k * 4] = r0[k] / px; V[k * 4 + 1] = r1[k] / py; V[k * 4 + 2] = -r3[k]; V[k * 4 + 3] = k === 3 ? 1 : 0; }
    const A = r2[0] * V[2] + r2[1] * V[6] + r2[2] * V[10]; Q.fill(0); Q[0] = px; Q[5] = py; Q[10] = A; Q[11] = -1; Q[14] = r2[3] - A * V[14]; return cam;
  }
  /** 鏡頭貼到臉上（或第一人稱）時不畫本體，影子與倒影照舊 */
  const inside = () => { const p = S.cam.pos, h = P.y + 1.45 * o.scale; return Math.hypot(p[0] - P.x, p[2] - P.z) < 0.45 && p[1] > P.y - 0.2 && p[1] < h + 0.6; };
  const seen = () => near && (typeof sphereVis !== 'function' || sphereVis(P.x, P.y + 0.95, P.z, 2.6));
  function pass(kind, layers, late = 0) {
    const s = xxPass; if (!s) return; const t0 = performance.now(); lights(); U.uSkyLate.value = late; G.uRes.value.set(s.w, s.h); G.uLinePx.value = o.line; const i = R.info.render, c0 = i.calls, n0 = i.triangles;
    hold(); R.renderInto({ framebuffer: s.fb, viewport: [0, 0, s.w, s.h], camera: camera(), scene, layersMask: layers, pass: kind, srgb: true }); count.calls += i.calls - c0; count.triangles += i.triangles - n0; tidy(); count.ms += performance.now() - t0;
  }
  /** xxGLReset 不管的狀態由這裡還原，免得影響後面的引擎繪製（混合係數不必：引擎每次開混合都自己設） */
  function tidy() {
    gl.disable(gl.SCISSOR_TEST); gl.frontFace(CLIPY > -1e8 ? gl.CW : gl.CCW); gl.cullFace(gl.BACK); gl.disable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(0, 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    held?.forEach(([flat, array, sampler], i) => { gl.activeTexture(gl.TEXTURE0 + UNIT + i); gl.bindTexture(gl.TEXTURE_2D, flat); gl.bindTexture(gl.TEXTURE_2D_ARRAY, array); gl.bindSampler(UNIT + i, sampler); }); held = null; gl.activeTexture(gl.TEXTURE0);
  }
  /** 記下借用單元上原本的貼圖；一定要和 tidy() 成對、中間不能有 await */
  function hold() { held = Array.from({ length: 8 }, (_, i) => { gl.activeTexture(gl.TEXTURE0 + UNIT + i); return [gl.getParameter(gl.TEXTURE_BINDING_2D), gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY), gl.getParameter(gl.SAMPLER_BINDING)]; }); gl.activeTexture(gl.TEXTURE0); }
  const safe = (f, need = showing) => (...x) => { if (!need()) return; try { f(...x); } catch (e) { if (++err >= 3) { failed = true; console.error('[character] 連續出錯，先停用角色', e); } throw e; } };

  reg('lateTick', safe(tick, alive));
  if (XX.drawShadow) reg('drawShadow', safe((k) => {
    if (!o.shadow || !(k.i === 0 || (k.i === 1 && P.y - hAt(P.x, P.z) > 5)) || !k.vis(P.x, P.y + 0.95, P.z, 1.6)) return; const s = xxPass || { fb: SM.fbs?.[k.slot] ?? SM.fb, w: SM.size, h: SM.size }, t0 = performance.now(), i = R.info.render, c0 = i.calls, n0 = i.triangles;
    light.fromArray(k.mat); hold(); R.renderInto({ framebuffer: s.fb, viewport: [0, 0, s.w, s.h], camera: { view: IDENT, projection: light }, scene, layersMask: bit(SOLID, SHEER), pass: 'shadow', srgb: false }); count.calls += i.calls - c0; count.triangles += i.triangles - n0; tidy(); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); count.ms += performance.now() - t0;
  }));
  reg('draw', safe((refl) => { if (refl) { if (o.reflect && near && AQ.lvl < 2) pass('all', bit(SOLID, SHEER)); } else if (seen() && !inside()) pass('opaque', bit(SOLID, LINE)); }));
  reg('drawFx', safe(() => { if (seen() && !inside()) pass('transparent', bit(SHEER)); }));
  reg('drawFxLate', safe(() => { if (o.fx && seen() && !inside()) pass('transparent', bit(FX), 1); }));

  const canvas = gl.canvas, onLost = () => { lost = true; }, onBack = () => { lost = false; }; canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onBack);
  const c = Object.assign(slot, {
    avatar, renderer: R, scene, motion, options: o, visible: o.visible, replace: o.replace,
    /** 上一次讀取以來的成本：{ calls, triangles, drawMs, poseMs }（CPU 時間） */
    cost() { const r = { calls: count.calls, triangles: count.triangles, drawMs: count.ms, poseMs: ms }; count.calls = count.triangles = count.ms = 0; return r; },
    on: (e, f) => avatar.on(e, f), save: () => avatar.save(),
    dispose() { if (dead) return; dead = true; off.forEach((f) => f()); if (typeof SM !== 'undefined') SM.dirty = true; /* 低畫質會沿用上一張陰影圖 */ motion.dispose(); if (!gl.isContextLost()) hold(); hero.undo(); canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onBack); avatar.dispose(); R.dispose?.(); if (!gl.isContextLost()) tidy(); setHost(); if (current === c) current = null; },
  });
  // 先編譯，第一次出現才不會卡一下
  try { sort(); hold(); R.compile(scene); tidy(); return c; } catch (e) { c.dispose(); throw e; }
}
