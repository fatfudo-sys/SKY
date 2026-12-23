// 展示場景主程式：組裝場景、操控、鏡頭與介面。角色本體請見 ../character.js（可單獨用在你的遊戲）。
import * as GX from '../gl/index.js';
import { createAvatar, SWING, SLANT, G } from '../avatar.js';
import { makeSky, makePeaks } from './sky.js';
import { makeWater } from './water.js';
import { makeLotusField, makeLotusSeat, makeMotes } from './props.js';
import { makeVFX, makeFlightTrail } from './vfx.js';
import { makeSanitizePass, makeGuard } from './safe.js';
import { makeArmory, loadSword, loadStance } from '../ui/armory.js';
import { makeDressing, loadLook } from '../ui/dressing.js';

const $ = (s) => document.querySelector(s), clamp = GX.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const Q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
const nextFrame = () => new Promise((r) => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r, 0); }); });

window.__started = true;
const say = (t) => { const e = $('#loadt'); if (e) e.textContent = t; };
let R; try { R = new GX.WebGLRenderer({ canvas: $('#stage'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { say('這個瀏覽器無法啟動 WebGL 2。請開啟硬體加速，或換用新版 Chrome、Edge、Safari。'); throw e; }
R.shadowMap.enabled = true; R.shadowMap.type = GX.PCFSoftShadowMap; R.toneMapping = GX.NoToneMapping; R.info.autoReset = false;
const scene = new GX.Scene(), cam = new GX.PerspectiveCamera(26, 1, 0.08, 600);
cam.layers.enable(1); // 描邊放第 1 層：倒影不重畫描邊
const sun = new GX.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1.25, right: 1.25, top: 1.35, bottom: -1.2, near: 0.1, far: 9 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; sun.shadow.radius = 2; scene.add(sun, sun.target);
G.uSun.value.setRGB(1.0, 0.985, 0.955); G.uShadeTint.value.setRGB(0.93, 0.97, 1.03); G.uRim.value.setRGB(0.80, 1.0, 0.98); G.uRimPower.value = 0.58;
const sky = makeSky(G.uTime), peaks = makePeaks(G.uTime), water = makeWater(G.uTime, touch ? 0.5 : 1); scene.add(sky, peaks, water);

const LABEL = { head: '描繪容顏', hair: '梳理銀絲', torso: '裁製羽衣', skirt: '鋪展裙裾', arms: '懸掛水袖', legs: '繫上雲靴', accessories: '簪花佩玉', veil_top: '輕裁素紗', veil_skirt: '疊紗成裙', hair_moon: '綰髮簪月', hair_tail: '束冠攏髮', hair_loops: '綰起雙鬟' };
let av, fairy, vfx, sword, flight, motes, wire, seat, dress, arm, editing = null;
const P = { pos: new GX.Vector3(), vel: new GX.Vector3(), yaw: 0, base: 'idle', sword: false, alt: 0, get busy() { return av?.busy || null; }, set busy(v) { if (!v) av?.cancel(); }, get busyT() { return av.busyT; } }; // 招式進行到哪裡由 avatar 管
const C = { yaw: 0.32, pitch: 0.03, dist: 5.3, ty: 0.80, Y: 0.32, Pi: 0.03, D: 5.3, T: 0.80, pos: new GX.Vector3() };
const key = new Set(), stick = { x: 0, y: 0 }; let light = 28, moved = false;

/* ---------- 動作 ---------- */
const I = { attack: 'M4 19c7-1 13-6 15-15M7 21c6-2 11-6 13-12M4 13c4 0 8-3 10-8', cast: 'M12 3c2 3 2 6 0 9-2-3-2-6 0-9zM12 12c3-2 6-2 9-1-1 4-5 6-9 6s-8-2-9-6c3-1 6-1 9 1zM5 21h14', spin: 'M12 12a2 2 0 1 1 2 2 5 5 0 1 1 3-6M17 8a8 8 0 1 0 2 9M12 14v0', jump: 'M12 20V5M6 11l6-6 6 6M6 21h12', sword: 'M20 4 9 15M20 4l-1 5-8 8-2-2 8-8zM6 13l5 5M8 16l-4 4', meditate: 'M12 7a2.4 2.4 0 1 0 0-4.8A2.4 2.4 0 0 0 12 7zM12 7c-3 1-4 4-5 8M12 7c3 1 4 4 5 8M3 18c3-3 6-2 9 0 3-2 6-3 9 0-3 3-6 3-9 1-3 2-6 2-9-1z', bow: 'M8 12c0-3 2-5 4-5s4 2 4 5-2 5-4 5-4-2-4-5zM2 17c2-3 4-4 6-4M22 17c-2-3-4-4-6-4M12 7v10' };
const ACTS = [['attack', '出招', 'J'], ['cast', '施法', 'K'], ['spin', '旋舞', 'L'], ['jump', '躍起', '空白'], ['sword', '御劍', 'F'], ['meditate', '打坐', 'C'], ['bow', '行禮', 'B']];
$('#acts').innerHTML = ACTS.map(([id, n, k]) => `<button data-act="${id}" ${id === 'sword' || id === 'meditate' ? 'aria-pressed="false"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[id]}"/></svg>${n}<kbd>${k}</kbd></button>`).join('');
const press = (id, v) => $(`[data-act=${id}]`).setAttribute('aria-pressed', v);
function setBase(b) { P.base = b; press('meditate', b === 'meditate'); }
function act_sword() { if (P.busy === 'jump') P.alt = Math.max(P.alt, fairy.rig.map.hips.position.y - fairy.rig.rest.hips.y); P.sword = !P.sword; press('sword', P.sword); setBase('idle'); loop = ''; av.ride(P.sword); if (P.sword) water.ripple(P.pos.x, P.pos.z, 1.4); }
function act(id) {
  if (!fairy) return; if (editing && (editing === 'face' || editing === 'sword' || id === 'sword' || id === 'meditate')) return;
  if (P.busy === 'jump' && P.busyT < 1.18 && id !== 'sword') { if (id !== 'jump') P.next = id; return; } // 空中按的招式，落地後才出
  if (id === 'sword') { act_sword(); return; }
  if (id === 'meditate') { if (P.sword) act('sword'); setBase(P.base === 'meditate' ? 'idle' : 'meditate'); P.busy = null; loop = ''; return; }
  if (P.sword) act('sword'); if (P.base === 'meditate') setBase('idle');
  if (id === 'jump') { one('jump'); return; }
  if (id === 'attack') { loop = ''; av.attack({ onDone: rest }); return; }
  if (P.busy === id) return; one(id);
}
const rest = () => { loop = ''; };
function one(n) { loop = ''; av.play(n, { fade: 0.18, onDone: rest }); }
/** 拔出或收回兵器（三種持法的選擇在兵器閣） */
function swap() { if (P.sword || editing || av.stance === 'float') return; const s = av.stance === 'drawn' ? 'sheathed' : 'drawn'; av.stance = s; arm.keep(s); }
let loop = '';
function setLoop(n, fade = 0.28) { if (loop === n) return; loop = n; if (!P.sword) av.play(n, { fade }); }

/* ---------- 輸入 ---------- */
const KEY = { KeyJ: 'attack', KeyK: 'cast', KeyL: 'spin', Space: 'jump', KeyF: 'sword', KeyC: 'meditate', KeyB: 'bow' };
addEventListener('keydown', (e) => { if (document.querySelector('dialog[open]')) return; const plain = !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey; if (e.code === 'KeyG' && plain && !arm?.open) dress?.toggle(undefined, true); if (e.code === 'KeyX' && plain && !dress?.open) arm?.toggle(undefined, true); if (e.code === 'KeyR' && plain && arm) swap(); if (e.key === 'Escape') { if (dress?.open) dress.toggle(false, true); if (arm?.open) arm.toggle(false, true); } });
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.target.matches?.('textarea')) return; if (e.target.matches?.('input')) { if (e.code.startsWith('Arrow')) return; } if (e.code === 'Space' && e.target.matches?.('button')) return; key.add(e.code); if (KEY[e.code] && !e.repeat) { act(KEY[e.code]); e.preventDefault(); } if (e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', (e) => key.delete(e.code)); addEventListener('blur', () => key.clear());
$('#acts').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) { act(b.dataset.act); if (e.detail > 0) b.blur(); } });
const pts = new Map(); let pinch = 0; const cv = $('#stage'); let orbiting = false, lastTouch = -99;
cv.addEventListener('pointerdown', (e) => { if (dress?.dragging) return; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); orbiting = true; });
cv.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; } C.Y -= dx * 0.0056; C.Pi = clamp(C.Pi + dy * 0.004, -0.12, 1.25); lastTouch = G.uTime.value; });
const up = (e) => { pts.delete(e.pointerId); pinch = 0; orbiting = pts.size > 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
const zoom = (k) => { if (editing === 'face') { C.D = clamp(C.D * k, 0.55, 2.4); return; } if (editing === 'sword') { C.D = clamp(C.D * k, 1.1, 14); return; } C.D = clamp(C.D * k, 0.85, 9); const t = clamp((C.D - 0.9) / 3.8, 0, 1); C.T = GX.MathUtils.lerp(1.52, 0.80, t * t * (3 - 2 * t)); lastTouch = G.uTime.value; };
cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0012)); }, { passive: false });
const TALL = { staff: 1, glaive: 1, long: 1, cane: 0.4 };
const VIEW = { front: [0, 0.03, 5.3, 0.80], side: [Math.PI / 2, 0.03, 5.3, 0.80], back: [Math.PI, 0.05, 5.3, 0.80], face: [0.30, 0.0, 1.25, 1.52] };
const fit = () => Math.max(1, 0.74 / cam.aspect); // 窄螢幕拉遠
function view(n) { const v = VIEW[n], y = P.yaw + v[0]; C.Y = C.yaw + wrap(y - C.yaw); C.Pi = v[1]; C.D = v[2] * (n === 'face' ? Math.max(1, .80 / cam.aspect) : fit()); C.T = v[3]; lastTouch = G.uTime.value; }
$('#views').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (e.detail > 0) b.blur(); if (b.dataset.view) view(b.dataset.view); if (b.dataset.mode) mode(b.dataset.mode); });
function mode(m) { document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m)); G.uMode.value = m === 'toon' ? 0 : 1; const o = $('#stats'); o.hidden = m === 'toon'; if (!fairy) return; const s = fairy.stats; o.textContent = `頂點 ${s.verts.toLocaleString()}\n三角面 ${Math.round(s.tris).toLocaleString()}\n骨骼 ${s.bones}`; if (m === 'wire' && !wire) { wire = []; const mt = new GX.MeshBasicMaterial({ color: 0x10202c, wireframe: true, transparent: true, opacity: 0.30 }); fairy.rig.root.children.slice().forEach((q) => { if (q.isSkinnedMesh && q.visible && !q.userData.isOutline && !q.userData.isPre) { const w = new GX.SkinnedMesh(q.geometry, mt); w.bind(fairy.rig.skeleton, new GX.Matrix4()); w.bindMode = 'attached'; w.frustumCulled = false; w.morphTargetInfluences = q.morphTargetInfluences; w.morphTargetDictionary = q.morphTargetDictionary; w.userData.isWire = true; fairy.rig.root.add(w); wire.push(w); } }); } wire?.forEach((w) => { w.visible = m === 'wire'; }); }
$('#light').addEventListener('input', (e) => { light = +e.target.value; }); $('#light').addEventListener('change', (e) => e.target.blur());
const st = $('#stick'), nub = st.firstElementChild; const sm = (e) => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - 58) / 46, y = (e.clientY - r.top - 58) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; nub.style.transform = `translate(${x * 36}px,${y * 36}px)`; };
st.addEventListener('pointerdown', (e) => { st.setPointerCapture(e.pointerId); sm(e); }); st.addEventListener('pointermove', (e) => { if (st.hasPointerCapture(e.pointerId)) sm(e); }); const su = () => { stick.x = stick.y = 0; nub.style.transform = ''; }; st.addEventListener('pointerup', su); st.addEventListener('pointercancel', su);

/* ---------- 每幀 ---------- */
const comp = new GX.Composer(R, new GX.WebGLRenderTarget(4, 4, { type: GX.HalfFloatType, samples: R.extensions.has('WEBGL_multisampled_render_to_texture') ? 0 : 4 }) /* 手機的隱式 MSAA 遇到水面倒影中途切換目標，有機會整片變黑 */); comp.addPass(new GX.RenderPass(scene, cam)); comp.addPass(makeSanitizePass()); const bloom = new GX.BloomPass(new GX.Vector2(256, 256), 0.42, 0.55, 0.985); comp.addPass(bloom, ); comp.addPass(new GX.EncodePass());
let direct = false; // 最後一級：不經後處理直接畫
const steps = [() => { bloom.enabled = false; }, // 1 關泛光
  () => { water.onBeforeRender = () => {}; water.material = new GX.MeshBasicMaterial({ color: '#2c5f6b' }); }, // 2 關水面倒影
  ...(comp.renderTarget1.samples ? [() => { for (const t of [comp.renderTarget1, comp.renderTarget2]) { t.samples = 0; t.dispose(); } }] : []), // 3 關抗鋸齒
  () => { direct = true; }]; // 最後：不經後處理直接畫
// 右側沒有的裝置也看得到的小鈕：畫面異常時手動逐級切換；顯示顯卡名稱，截圖回報用
const safeBtn = document.body.appendChild(Object.assign(document.createElement('button'), { id: 'safebtn', type: 'button' }));
const gpu = () => { const gl = R.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 60); };
const label = (level) => { safeBtn.textContent = level ? `相容模式 ${level}/${steps.length}　${gpu()}` : '畫面異常？'; safeBtn.classList.toggle('on', level > 0); };
const store = (n) => { try { localStorage.setItem('xianzi.safe', n); } catch { /* 不能存就只在本次有效 */ } };
const guard = makeGuard(R, steps, (level) => { console.warn('[render] 切換相容模式', level); label(level); });
label(0);
safeBtn.onclick = () => { if (guard.level < steps.length) { guard.down(); store(guard.level); } else { store(0); location.hash = ''; location.reload(); } };
{ let n = 0; try { n = +localStorage.getItem('xianzi.safe') || 0; } catch { /* 略 */ } if (location.hash === '#safe') n = steps.length; while (guard.level < Math.min(n, steps.length)) guard.down(); }
let W = 0, H = 0, DPR0 = 1, dpr = 0; const perf = { a: [], step: 0, from: 0, prev: 0, hold: 0, good: 0 };
function resize() { W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, touch ? 1.75 : 2); if (d !== DPR0 || !dpr) { DPR0 = dpr = d; Object.assign(perf, { a: [], step: 0, hold: 0, good: 0 }); } if (editing) place(); R.setPixelRatio(dpr); R.setSize(W, H, false); comp.setPixelRatio(dpr); comp.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix(); G.uRes.value.set(W * dpr, H * dpr); G.uLinePx.value = 1.25 * Math.min(1.3, 900 / H + 0.3); if (motes) motes.material.uniforms.uPx.value = H * dpr; }
addEventListener('resize', resize); resize(); C.dist = C.D = 5.3 * fit();
const v = new GX.Vector3(), v2 = new GX.Vector3(), env = { velocity: P.vel, wind: [0.35, 0, 0.12] };
function move(dt) {
  if (editing) { P.spd = damp(P.spd || 0, 0, 9, dt); P.vel.multiplyScalar(0); P.alt = damp(P.alt, 0, 2.6, dt); if (!P.busy) setLoop(editing === 'face' ? 'portrait' : 'idle'); return; }
  let x = stick.x + (key.has('KeyD') || key.has('ArrowRight') ? 1 : 0) - (key.has('KeyA') || key.has('ArrowLeft') ? 1 : 0), z = stick.y + (key.has('KeyS') || key.has('ArrowDown') ? 1 : 0) - (key.has('KeyW') || key.has('ArrowUp') ? 1 : 0); let l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; l = 1; } const go = l > 0.12;
  if (go && !moved) { moved = true; $('#help').classList.add('off'); } if (go && P.base !== 'idle') { setBase('idle'); }
  if (go && P.busy && !['jump'].includes(P.busy) && P.busyT > 0.45) { P.busy = null; loop = ''; } const locked = P.busy && P.busy !== 'jump';
  const run = key.has('ShiftLeft') || key.has('ShiftRight') || Math.hypot(stick.x, stick.y) > 0.82, sp = !go || locked ? 0 : P.sword ? 7.5 * l : run ? SPEED.run : SPEED.walk;
  if (go && !locked) { const a = Math.atan2(x, z) + C.yaw; const d = wrap(a - P.yaw); P.yaw += d * (1 - Math.exp(-(P.sword ? 3.2 : 9) * dt)); P.lean = damp(P.lean || 0, clamp(d, -1, 1), 5, dt); } else P.lean = damp(P.lean || 0, 0, 4, dt);
  P.spd = damp(P.spd || 0, sp, P.sword ? 2.2 : 9, dt); P.vel.set(Math.sin(P.yaw) * P.spd, 0, Math.cos(P.yaw) * P.spd); P.pos.addScaledVector(P.vel, dt); const rr = Math.hypot(P.pos.x, P.pos.z); if (rr > 46) { P.pos.x *= 46 / rr; P.pos.z *= 46 / rr; }
  P.alt = damp(P.alt, P.sword ? 0.75 + Math.min(P.spd, 7) * 0.11 : P.base === 'meditate' ? 0.26 : 0, 2.6, dt);
  if (!P.busy) setLoop(P.sword ? 'swordfly' : go ? (run ? 'run' : 'walk') : P.base, P.sword ? 0.45 : 0.28);
}
export const SPEED = { walk: 1.15, run: 3.7 };
let frames = 0;
/** 自動解析度：以 60 幀中位數判斷。最多連降兩級；兩級都沒變快（例如瀏覽器鎖 30fps）就還原，隔一陣子再試；變順後慢慢升回來 */
function adapt(ms) {
  const q = perf; q.a.push(ms); if (q.a.length < 60) return; const m = q.a.sort((x, y) => x - y)[30], lo = Math.min(1, DPR0) * 0.8; q.a = [];
  if (q.step) { if (m < q.prev * 0.9) { q.step = 0; q.hold = 2; return; } if (q.step < 2 && dpr > lo) { q.step = 2; dpr = Math.max(lo, dpr * 0.8); resize(); return; } dpr = q.from; q.step = 0; q.hold = 20; resize(); return; }
  if (q.hold-- > 0) return; if (m > 30 && dpr > lo) { q.prev = m; q.from = dpr; q.step = 1; q.good = 0; dpr = Math.max(lo, dpr * 0.8); resize(); } else if (m < 13 && dpr < DPR0 && ++q.good > 5) { dpr = Math.min(DPR0, dpr * 1.12); q.good = 0; q.hold = 5; resize(); }
}
function frame(dt, draw = true) {
  if (draw) R.info.reset(); move(dt); const o = av.object, hs = fairy.rig.root.scale.x; const bob = P.alt > 0.02 ? Math.sin(G.uTime.value * 1.5) * 0.03 * Math.min(1, P.alt * 3) : 0; o.position.set(P.pos.x, P.alt + bob, P.pos.z); o.rotation.set(P.sword ? P.spd * 0.018 : 0, P.yaw, P.sword ? -P.lean * 0.28 : 0, 'YXZ');
  C.yaw = damp(C.yaw, C.Y, 7, dt); C.pitch = damp(C.pitch, C.Pi, 7, dt); P.tall = damp(P.tall || 0, cam.aspect > 1 && !editing && !P.sword && av.stance === 'drawn' && P.base !== 'meditate' ? TALL[sword.grip?.kind] || 0 : 0, 3, dt); const tall = P.tall * clamp((C.D - 2.6) / 1.6, 0, 1); /* 長兵器高過頭頂：拉遠一點、視線抬高，尖端才不會出鏡；湊近看時不動 */ C.dist = damp(C.dist, C.D * (1 + P.alt * 0.25) * (1 + 0.20 * tall), 5, dt); const hy = (fairy.rig.rest.head.y + 0.066 * (fairy.rig.warp?.headScale || 1)) * hs, Tk = hs * (1 + ((fairy.rig.rest.head.y - 1.462) / 1.462)); C.ty = damp(C.ty, C.T === null ? hy + (C.fy || 0) * hs : C.T * Tk + 0.20 * tall, 5, dt); C.pos.x = damp(C.pos.x, P.pos.x, 9, dt); C.pos.z = damp(C.pos.z, P.pos.z, 9, dt); const hip = (fairy.rig.map.hips.position.y - fairy.rig.rest.hips.y) * hs, sit = P.base === 'meditate' && !P.busy; C.pos.y = damp(C.pos.y, P.alt + (sit ? hip * GX.MathUtils.lerp(1, 0.42, clamp((C.D - 1.3) / 3, 0, 1)) : Math.max(0, hip)), sit ? 4 : 7, dt);
  if (!calm && (!editing || (editing === 'sword' && !arm.wide)) && !orbiting && P.spd < 0.05 && !P.busy && C.D > 3 && G.uTime.value - lastTouch > 14) C.Y += dt * 0.055;
  const cp = Math.cos(C.pitch); cam.position.set(C.pos.x + Math.sin(C.yaw) * cp * C.dist, Math.max(0.10, C.pos.y + C.ty + Math.sin(C.pitch) * C.dist), C.pos.z + Math.cos(C.yaw) * cp * C.dist); cam.lookAt(C.pos.x, C.pos.y + C.ty, C.pos.z);
  { const w = editing ? panel.w : 0, h = editing ? panel.h : 0; inset.x = damp(inset.x, w, 6, dt); inset.y = damp(inset.y, h, 6, dt); if (inset.x > 1 || inset.y > 1) cam.setViewOffset(W, H, inset.x / 2, inset.y / 2, W, H); else if (cam.view?.enabled) cam.clearViewOffset(); }
  sky.position.copy(cam.position); peaks.position.set(cam.position.x * 0.9, 0, cam.position.z * 0.9); water.position.set(Math.round(cam.position.x), 0, Math.round(cam.position.z));
  const la = C.yaw + GX.MathUtils.degToRad(light), L = G.uLightDir.value.set(Math.sin(la) * 0.95, 0.72, Math.cos(la) * 0.95).normalize(); sun.target.position.set(P.pos.x, P.alt + 0.85, P.pos.z); sun.position.copy(sun.target.position).addScaledVector(L, 4.5);
  env.wind[0] = 0.35 + 0.25 * Math.sin(G.uTime.value * 0.7); const near = C.dist < 2.6 && Math.abs(wrap(C.yaw - P.yaw)) < 1.0; fairy.lookAt(editing === 'face' ? null : near || (P.spd < 0.1 && !P.busy && Math.abs(wrap(C.yaw - P.yaw)) < 0.8 && P.base === 'idle') ? cam.position : null);
  if (editing === 'face') env.wind[0] = 0.05; show(); av.update(dt, env); cam.updateMatrixWorld(); dress?.update(); { const at = SWING[P.busy], on = at && av.swing; if (at) { fairy.rig.map[at[2] + '_middle2'].getWorldPosition(v); fairy.rig.map[at[2] + '_upperArm'].getWorldPosition(v2); } if (!at && av.swing && av.edge(v, v2)) vfx.blade(v, v2, dt); else vfx.trail(on ? v : null, v2, dt, P.yaw, SLANT[P.busy] || 0, 0.12 + sword.length * 0.8); } vfx.update(dt); flight.update((av.mount || sword).object, P.sword ? P.spd : 0, P.sword); arm?.update(dt, tgt); P.seat = damp(P.seat || 0, P.base === 'meditate' ? 1 : 0, P.base === 'meditate' ? 3 : 6, dt); seat.visible = P.seat > 0.02; seat.position.set(P.pos.x, P.alt + bob - 0.012 - (1 - P.seat) * 0.2, P.pos.z); seat.rotation.y = P.yaw; seat.scale.set(P.seat, 0.3 + 0.7 * P.seat, P.seat); motes.material.uniforms.uC.value.copy(P.pos);
  if (P.sword && P.spd > 2 && P.alt < 2 && (frames % 16 === 0)) water.ripple(P.pos.x, P.pos.z, 0.5); if (P.base === 'meditate' && !P.busy && frames % 110 === 0) water.ripple(P.pos.x, P.pos.z, 0.7); frames++;
  if (draw) { if (direct) { R.setRenderTarget(null); R.render(scene, cam); } else comp.render(dt); guard.check(); }
}
const qa = new GX.Quaternion(), tgt = new GX.Vector3(), UP = new GX.Vector3(0, 1, 0), pose = { position: tgt, quaternion: qa, scale: 1 };
/** 兵器閣：仙子暫退，兵器立在湖心（拳套也照一般兵器展示）；換裝時收起兵器，只看衣服 */
function show() {
  fairy.object.visible = editing !== 'sword'; av.bare = !!editing && editing !== 'sword'; if (editing !== 'sword') { av.present(null); return; }
  const glove = sword.cat === 'quan', hi = sword.max, lo = Math.min(sword.min, -0.2), S = pose.scale = glove ? 2.6 : Math.min(1, 1.45 / (hi - lo));
  tgt.set(P.pos.x, (narrow() && !glove ? 1.22 - (hi + lo) / 2 * S /* 直屏：整把抬到面板上方 */ : Math.max(0.66, -lo * S + 0.1)) - (glove ? (hi + lo) / 2 * S - 0.34 : 0) + Math.sin(G.uTime.value * 1.2) * 0.012, P.pos.z); qa.setFromAxisAngle(UP, P.yaw); av.present(pose);
}
function onEvent({ name: n, side, angle = 0 }) { const p = P.pos; if (n === 'step') { fairy.rig.map[`${side || 'L'}_foot`].getWorldPosition(v); v.set(v.x + Math.sin(P.yaw) * 0.06, 0, v.z + Math.cos(P.yaw) * 0.06); vfx.step(v, P.spd > 2 ? 1.2 : 0.8); } if (n === 'cast:charge') vfx.charge(p); if (n === 'cast:release') vfx.release(p); if (n === 'attack:hit') vfx.wave(v.set(p.x, P.alt + 0.98, p.z).clone(), P.yaw, angle, sword.state.tier); if (n === 'attack:hit') water.ripple(p.x + Math.sin(P.yaw) * 1.1, p.z + Math.cos(P.yaw) * 1.1, 0.7); if (n === 'jump:land') { water.ripple(p.x, p.z, 1.6); const q = P.next; P.next = null; if (q) { P.busy = null; act(q); } } }

/** 換裝後新網格的描邊也放到第 1 層；布線顯示重建 */
function layers() { fairy.object.traverse((o) => { if (o.userData.isOutline) o.layers.set(1); }); if (wire) { for (const w of wire) w.removeFromParent(); wire = null; } const m = $('[data-mode][aria-pressed=true]').dataset.mode; if (m !== 'toon') mode(m); }
/** 換裝模式：角色讓到面板旁邊；捏臉時擺正、靜止，鏡頭對準正在調的部位 */
let shown = 'toon';
function setEditing(m, sub) {
  const was = editing; editing = m; lastTouch = G.uTime.value;
  if (!m) { loop = ''; P.next = null; if (was) { view('front'); mode(shown); } return; }
  if (!was) { shown = $('[data-mode][aria-pressed=true]').dataset.mode; if (shown !== 'toon') mode('toon'); }
  if (P.sword) act_sword(); if (P.base !== 'idle') setBase('idle'); if (m === 'face') P.busy = null;
  place(); const n = narrow(), s = short(); if (m === 'face') { C.fy = { eye: 0.004, mouth: -0.045, face: -0.02 }[sub] || 0; C.D = (n ? 1.22 : s ? 0.86 : 0.98); }
  if (m === was) return; if (m === 'face' || m === 'hair') { C.Y = C.yaw + wrap(P.yaw + (m === 'face' ? 0 : 0.5) - C.yaw); C.Pi = 0.02; if (m === 'hair') C.D = n ? 4.2 : 2.3; C.T = m === 'face' ? null : 1.36; } else { view('front'); C.D = n ? 10.2 : 5.3; C.T = n ? 0.74 : 0.86; }
}
const narrow = () => innerWidth <= 760, short = () => !narrow() && innerHeight <= 520, inset = { x: 0, y: 0 }, panel = { w: 0, h: 0 };
/** 劍閣：仙子暫退，仙劍立於湖心 */
function setArmory(on, wide) { lastTouch = G.uTime.value; if (!on) { editing = null; loop = ''; view('front'); mode(shown); return; } if (editing !== 'sword') { shown = $('[data-mode][aria-pressed=true]').dataset.mode; if (P.sword) act_sword(); if (P.base !== 'idle') setBase('idle'); P.busy = null; editing = 'sword'; C.Y = C.yaw + wrap(P.yaw + 0.22 - C.yaw); C.Pi = 0.02; } place(); const free = Math.max(0.35, (W - panel.w) / Math.max(1, H - panel.h)); C.T = 1.08; C.D = wide ? Math.max(5.6, 7.4 / free) * (panel.h ? H / (H - panel.h) * 0.62 : 1) : Math.max(4.9, 3.1 / free) * (panel.h ? H / (H - panel.h) * 1.06 : 1); if (wide) C.Y = C.yaw + wrap(P.yaw - C.yaw); }
function place() { const r = $(editing === 'sword' ? '#arm' : '#dress')?.getBoundingClientRect(); if (!r?.width) return; panel.w = narrow() ? 0 : r.width; panel.h = narrow() ? r.height * 0.86 : 0; }
async function boot(data = {}) {
  const t0 = performance.now(); const opt = { look: data.look || (Q.has('manual') ? null : loadLook()), onProgress: async (n, k) => { $('#loadt').textContent = LABEL[n.split(':')[0]] || '梳妝中'; $('#bar').style.width = `${8 + k * 80}%`; await nextFrame(); } }; Object.assign(opt, { weapon: data.sword || (Q.has('manual') ? { id: 'taisu' } : loadSword()), stance: data.stance || (Q.has('manual') ? 'drawn' : loadStance()), castShadow: false, space: scene }); try { av = await createAvatar(opt); } catch (e) { if (!opt.look) throw e; console.error(e); av = await createAvatar({ ...opt, look: null }); } fairy = av.fairy; // 存檔有問題時改用預設造型
  $('#loadt').textContent = '引月入湖'; $('#bar').style.width = '92%'; await nextFrame(); scene.add(av.object); layers(); scene.add(makeLotusField()); motes = makeMotes(G.uTime, calm ? 60 : 240); scene.add(motes); sword = av.weapon; vfx = makeVFX(water, sword.uniforms); scene.add(vfx.group); flight = makeFlightTrail(sword.uniforms); seat = makeLotusSeat(); scene.add(flight.trail, seat); { const s0 = sword.state; sword.object.visible = true; for (const id of ['taisu', 'panlong']) { sword.set({ id, tier: 4 }); sword.fx.beam.visible = sword.fx.shock.visible = true; const hid = []; vfx.group.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } }); R.setRenderTarget(comp.renderTarget1); R.compile(scene, cam); R.setRenderTarget(null); hid.forEach((o) => { o.visible = false; }); } sword.set(s0); } // 先編譯最高階與招式的著色器，第一次突破或出招才不會頓
  resize(); dress = makeDressing({ cam, canvas: cv, fairy, zoom, onMode: setEditing }); fairy.onLook = layers; arm = makeArmory({ scene, sword, stance: { get: () => av.stance, set: (s) => { av.stance = s; } }, onMode: setArmory, onSwap: () => { water.ripple(P.pos.x, P.pos.z, 2); setTimeout(() => water.ripple(P.pos.x, P.pos.z, 1.4), 220); } }); $('#armbtn').addEventListener('click', (e) => arm.toggle(true, e.detail === 0)); $('#armbtn').hidden = false; $('#dressbtn').addEventListener('click', (e) => dress.toggle(true, e.detail === 0)); $('#dressbtn').hidden = false;
  av.on('*', onEvent); if (data.act) setBase(data.act); if (data.pos) P.pos.fromArray(data.pos); view('front'); C.Y -= 0.24; C.yaw = C.Y; C.dist = C.D; C.pitch = C.Pi; C.pos.copy(P.pos);
  setLoop(P.base, 0); for (let i = 0; i < 60; i++) av.update(1 / 60, env); frame(1 / 60); $('#bar').style.width = '100%'; $('#load').classList.add('off'); setTimeout(() => $('#load').remove(), 1300);
  window.game = { guard, comp, bloom, dress, arm, av, sword, P, C, G, fairy, vfx, water, act, view, mode, frame, sim: (d) => frame(d, false), scene, cam, R, key, bootMs: performance.now() - t0, setLight: (d) => { light = d; } };
  if (Q.has('manual')) { window.__ready = true; return; }
  let last = performance.now(), seen = devicePixelRatio || 1; R.setAnimationLoop((t) => { const raw = t - last, dt = Math.min(0.05, Math.max(0.001, raw / 1000)); last = t; if ((devicePixelRatio || 1) !== seen) { seen = devicePixelRatio || 1; resize(); } if (raw < 250) adapt(raw); frame(dt); /* 先調解析度再畫：改畫布尺寸會清空畫面 */ }); setTimeout(() => $('#help')?.classList.add('off'), 14000);
}
const go = (d) => boot(d).catch((e) => { console.error(e); say('角色載入失敗，請重新整理頁面再試一次。'); });
go();
