// 角色組裝。createFairy() 給遊戲用；buildParts() 給部位測試頁用。
import * as GX from './gl/index.js';
import { Rig, skinChain, skinLattice, chainW, mixW } from './core/rig.js';
import * as anat from './core/anatomy.js';
import * as kit from './core/kit.js';
import * as motif from './core/motif.js';
import { PAL } from './core/palette.js';
import { G, toon, canvasTex } from './core/toon.js';
import { LOAD, BODY_PARTS, OUTFITS, HAIRS, mergeLook, cleanLook, DEFAULT_LOOK } from './custom/wardrobe.js';
import { EYES, FACES, MOUTHS } from './custom/faces.js';
import { makeWarp, HANDLES } from './custom/shape.js';
import { formOf } from './forms/index.js';
import { handlesOf } from './custom/form_shape.js';
import { bakeFringe } from './core/fringe.js';
import { setColor, SLOTS, makeScope, inScope, scope, useScope } from './custom/tint.js';

export { OUTFITS, HAIRS, DEFAULT_LOOK, G, GX };
export const PARTS = [...BODY_PARTS, ...HAIRS.yunfeng.parts, ...OUTFITS.shuangyue.parts];

/** pause()：等下一幀的方法（預設 setTimeout） */
const makeCtx = (rig, sc = scope(), pause = tick) => ({ scope: sc, pause, GX, rig, form: rig.form, anat: rig.form ? rig.form.anat : anat, kit, motif, PAL, G, toon, canvasTex, skinChain, skinLattice, chainW, mixW, shared: {} }), tick = () => new Promise((r) => setTimeout(r));
let SLICE = 7; let line = Promise.resolve();
/** 每做幾毫秒就讓出一次；回傳原來的值（場上的其他人物用較短的） */
export const setSlice = (ms) => { const w = SLICE; SLICE = ms; return w; };
/** 建立一個部位。名稱可帶子項（如 'accessories:hair' → ctx.only='hair'）。
 *  部位的 build() 每做一小段就 await ctx.rest()：做滿 SLICE 毫秒便等下一幀，等待期間把色盤還給場上其他角色。全程一次只建一個部位 */
function buildPart(ctx, n, api) {
  const run = async () => {
    const [id, only] = n.split(':'), m = await LOAD[id](), sc = ctx.scope; let was = useScope(sc), t0 = performance.now(), ms = 0; ctx.rig.currentPart = id.startsWith('head_') ? 'head' : id.startsWith('hands_') ? 'arms' : id; /* 各體格的頭與手，比照漣月的頭與手決定精細度 */ ctx.only = only || null;
    ctx.rest = () => { const d = performance.now() - t0; if (d < SLICE) return undefined; ms += d; useScope(was); return ctx.pause().then(() => { was = useScope(sc); t0 = performance.now(); }); };
    try { const a = await m.build(ctx) || {}; a.ms = ms + performance.now() - t0; api[n] = a; return a; } finally { useScope(was); }
  }, p = line.then(run, run); line = p; return p;
}
export async function buildParts(names, { onError, onProgress } = {}) {
  const rig = new Rig(), ctx = makeCtx(rig), api = {}; const list = names.flatMap((n) => (n === 'arms' ? ['arms:hands', 'arms'] : [n]));
  for (let i = 0; i < list.length; i++) { const n = list[i]; await onProgress?.(n, i / list.length); try { await buildPart(ctx, n, api); } catch (e) { if (onError) onError(n, e); else throw e; } }
  await rig.reduce(); rig.finalize(); api.head?.ready?.(); return { rig, api, ctx };
}

const _v = new GX.Vector3(), _q = new GX.Quaternion();
export function updateHeadUniforms(rig, U = scope().head) { const h = rig.map.head; h.getWorldQuaternion(_q); U.uHeadF.value.set(0, 0, 1).applyQuaternion(_q); U.uHeadR.value.set(1, 0, 0).applyQuaternion(_q); U.uHeadC.value.copy(h.localToWorld(_v.set(0, rig.form ? rig.form.headUp : 0.12, 0))); }

/** 遊戲用入口。
 *  const f = await createFairy({ look }); scene.add(f.object); 每幀 f.update(dt, {velocity, wind}) ; f.play('idle'|'walk'|'run'|...) ; f.setExpression('smile', 1)
 *  紙娃娃：await f.setLook({outfit, hair, colors, body, face})（可只給部分欄位）；f.look 為目前造型，可直接 JSON 存檔 */
export async function createFairy({ onProgress, onPause, physics = true, look } = {}) {
  const sc = makeScope(), inS = (f) => inScope(sc, f), cur = mergeLook(DEFAULT_LOOK, look || {}), form = formOf(cur), rig = new Rig(form), ctx = makeCtx(rig, sc, onPause), api = {}, object = new GX.Group(), built = new Set(), OUT = form ? form.outfits : OUTFITS, HAI = form ? form.hairs : HAIRS, BODY = form ? form.parts.body : BODY_PARTS, H = form ? handlesOf(form) : HANDLES;
  object.name = 'fairy'; object.add(rig.root); // 外層給遊戲擺放與縮放；身高縮放作用在內層
  const { Animator } = await import('./anim/animator.js'), { SpringSystem } = await import('./anim/springs.js'), { PoseSolver } = await import('./anim/ik.js');
  const pause = onPause || tick, finish = async () => { const it = rig.steps(); let t = performance.now(); while (!inS(() => it.next()).done) if (performance.now() - t > SLICE) { await pause(); t = performance.now(); } };
  const need = (l) => [[`hair:${l.hair}`, HAI[l.hair].parts], [`outfit:${l.outfit}`, OUT[l.outfit].parts]].filter(([s]) => !built.has(s));
  /** 建置尚未做過的 slot（髮先於衣，衣飾才量得到前面的部位） */
  async function ensure(l, progress) { const todo = need(l), all = todo.flatMap(([s, ps]) => ps.map((p) => [s, p])); let i = 0; for (const [s, p] of all) { if (progress) await progress(p, i++ / all.length); else await pause(); // 每個部位之間讓出主執行緒
     rig.slot = sc.slot = s; await buildPart(ctx, p, api); built.add(s); } rig.slot = sc.slot = 'body'; if (all.length) { await rig.reduce(pause); await finish(); } return all.length; }
  const N = BODY.length + HAI[cur.hair].parts.length + OUT[cur.outfit].parts.length; let done = 0; const prog = async (p) => onProgress?.(p, done++ / N);
  for (const p of BODY) { await prog(p); await buildPart(ctx, p, api); } if (form) api.head = api[BODY[0]]; // 體格的第一個身體部位一定是頭
  await ensure(cur, prog); inS(() => api.head.ready?.());
  const slots = () => [`hair:${cur.hair}`, `outfit:${cur.outfit}`]; let slots0 = slots();
  const warpOf = (extra) => { const e = EYES[cur.face.eye] || EYES.apricot, pts = { ...e.pts }; for (const [k, v] of Object.entries({ ...cur.face.pts, ...extra })) if (v) pts[k] = (pts[k] || [0, 0, 0]).map((x, i) => x + (v[i] || 0)); return (form ? form.warp : makeWarp)({ body: cur.body, face: { pts, eyeSize: (e.size || 0) + (cur.face.eyeSize || 0), eyeTilt: (e.tilt || 0) + (cur.face.eyeTilt || 0), mouthSize: cur.face.mouthSize || 0 } }); };
  const applyIris = () => { const e = EYES[cur.face.eye] || EYES.apricot, k = 1 + (cur.face.iris || 0); api.head.setIris((e.iris?.[0] ?? 1) * k, (e.iris?.[1] ?? 1) * k); };
  const HY = form ? form.headDy : 0; let over = {}; // 裝備等外力染上的顏色：只補玩家沒有親自染過的色槽，不進 look（不會被存檔）
  const applyColors = () => inS(() => { for (const s in SLOTS) setColor(s, cur.colors[s] || over[s] || OUT[cur.outfit].colors?.[s] || form?.colors[s] || (s === 'brow' ? browFor(cur.colors.hair || form?.colors.hair) : s === 'silver' && isLight(cur.colors.hair) ? '#94a3c4' : null)); });
  let anim, springs;
  const rebuild = () => { const w = springs && [springs.groundOffset, springs.slim, springs.flair, springs.windScale]; const old = springs; springs = new SpringSystem(rig); if (old) springs.inherit(old); if (w) [springs.groundOffset, springs.slim, springs.flair, springs.windScale] = w; if (anim) { anim.springs = springs; anim.solver = new PoseSolver(rig); } fairy.springs = springs; };
  const reshape = (o) => { const W = warpOf(); rig.root.scale.setScalar(W.scale); rig.applyWarp(W, o); applyIris(); };
  const scalp = form && rig.meshes.head_face?.material.userData.hook?.uniforms?.uHairK?.value, scalp0 = scalp?.clone(), applyHairline = () => { if (!scalp) return; const d = HAI[cur.hair].hairline; scalp.copy(scalp0); if (d) scalp.set(scalp0.x + d.up, d.peak, scalp0.z + d.temple, scalp0.w); }; applyHairline(); // 高髮際的髮型：頭皮的畫線跟著退
  let clock = G.uTime.value, tail = null; // 換裝依序執行：前一次還在建部位時，後來的呼叫會排隊
  async function change(patch, { live = false, onProgress: op } = {}) {
      patch = named(cleanLook(patch, form)); if (form && patch.face) { delete patch.face.type; delete patch.face.brows; } /* 臉型與眉眼在建立時就定了，和 form 一樣 */ const next = mergeLook(cur, patch), swap = next.hair !== cur.hair || next.outfit !== cur.outfit; if (swap) { await ensure(next, op); if ('colors' in patch) { cur.colors = next.colors; applyColors(); } await fairy.beforeShow?.(object); } // 宿主可以在露面前先把新衣送上顯示卡（object 底下隱藏的網格）
      const body = 'body' in patch, face = 'face' in patch; Object.assign(cur, next); if ('colors' in patch || swap) applyColors();
      const was = slots0; if (swap) { applyHairline(); inS(() => rig.setActive(slots0 = slots())); for (const s of was) if (!slots0.includes(s)) { rig.release(s, sc); built.delete(s); } bakeFringe(rig, slots0[0], sc.head.uLkFringe.value); } if (body || face || swap) reshape({ faceOnly: !body && !swap, morphs: !live }); if (body || swap) rebuild(); fairy.onLook?.(cur); return fairy;
  }
  const fairy = {
    object, rig, api, G, form, handles: H, get stats() { return rig.stats(); }, physics, look: cur,
    play: (n, o) => anim.play(n, o), setExpression: (n, w = 1) => anim.setExpression(n, w), lookAt: (p) => anim.lookAt(p), bone: (n) => rig.map[n],
    /** 套用造型（局部更新）。colors 立即生效；face 只動臉部網格；body/outfit/hair 會重建骨架尺寸與布料物理。
     *  opts.live=true：拖曳中（暫不重算表情位移），放手後請再呼叫一次不帶 live */
    setLook(patch = {}, o = {}) { const run = () => change(patch, o), p = tail ? tail.then(run, run) : run(); tail = p; const done = () => { if (tail === p) tail = null; }; p.then(done, done); return p; },
    /** 暫時的染色（例如法衣的五行）：{ slot: '#hex' }；null 清掉。玩家自己染過的色槽不受影響，look 也不會變 */
    setOverlay(c) { over = cleanLook({ colors: c || {} }).colors; for (const k in over) if (!over[k]) delete over[k]; applyColors(); }, get overlay() { return over; },
    /** 解出拉點 id 的位移：讓該點從位移 v0 時的位置，在臉上移動 d（公釐，頭部座標，+X 為角色左側）。
     *  形變場有防摺疊收斂、且鄰近拉點會互相影響，所以用幾次疊代逼近；eye 為視線方向（該方向的誤差忽略）；limit 夾住可拉範圍 */
    solveHandle(id, v0, d, eye, limit = (v) => v) {
      const h = H[id], a = [0, 0, 0], at = (v) => { warpOf({ [id]: v }).head(h.at[0], h.at[1] + HY, h.at[2], a); return a.map((x) => x * 1000 / rig.warp.headScale); }, p0 = at(v0); let v = limit([h.mid ? 0 : v0[0] + d[0], v0[1] + d[1], v0[2] + d[2]]);
      for (let k = 0; k < 6; k++) { const p = at(v), e = [0, 1, 2].map((i) => p0[i] + d[i] - p[i]), n = e[0] * eye[0] + e[1] * eye[1] + e[2] * eye[2]; for (let i = 0; i < 3; i++) e[i] -= n * eye[i]; if (h.mid) e[0] = 0; if (Math.hypot(...e) < 0.05) break; v = limit(v.map((x, i) => x + e[i])); }
      return v;
    },
    /** 預先建好某套服裝／髮型但不換上（放在讀取畫面做，換裝時就不會停頓） */
    preload(l = {}) { const run = async () => { await ensure(mergeLook(cur, l)); inS(() => rig.setActive(slots())); return fairy; }, p = (tail || Promise.resolve()).then(run, run); tail = p; const done = () => { if (tail === p) tail = null; }; p.then(done, done); return p; },
    /** 移出遊戲時釋放 GPU 資源 */
    dispose() { object.removeFromParent(); const kill = (m) => { for (const u of Object.values(m.uniforms || {})) if (u?.value?.isTexture) u.value.dispose(); m.dispose(); }; rig.root.traverse((o) => { o.geometry?.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); }); sc.materials.forEach(kill); sc.outlines.forEach((m) => m.dispose()); for (const R of Object.values(rig.owned)) { for (const m of R.mats) m.dispose(); for (const t of R.tex) t.dispose(); } rig.owned = {}; for (const o of rig.entries) o.g = null; }, lod: (k) => rig.lod(k),
    /** 五官拉點目前的世界座標；side=1 角色左側、-1 右側 */
    handlePos(h, side, out) { const a = [0, 0, 0]; if (form) h = H[Object.keys(HANDLES).find((k) => HANDLES[k] === h)] || h; rig.warp.head(h.at[0] * side, h.at[1] + HY, h.at[2], a); return out.set(...a).sub(rig.rest.head).applyMatrix4(rig.map.head.matrixWorld); },
    update(dt, env = {}) { dt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 1 / 15) : 0; env = tidy(env); clock += dt; G.uTime.value = Math.max(G.uTime.value, clock); anim.update(dt, env); object.updateWorldMatrix(true, true); if (fairy.physics) springs.update(dt, env); updateHeadUniforms(rig, sc.head); rig.runUpdaters(dt, env); },
  };
  inS(() => rig.setActive(slots())); bakeFringe(rig, slots0[0], sc.head.uLkFringe.value); applyColors(); reshape(); rebuild(); anim = new Animator(rig, api, springs); fairy.anim = anim;
  return fairy;
}
/** 淺髮配原本的月銀簪會看不見，改用較深的冷銀 */
const isLight = (hex) => { if (!hex) return true; const c = new GX.Color(hex); return c.r * .3 + c.g * .59 + c.b * .11 > 0.55; };
/** 只給臉型／嘴型名稱時，換成對應的拉點；同時給了 pts（例如存檔）就以 pts 為準 */
function named(p) { const f = p.face; if (!f || f.pts !== undefined || (!f.shape && !f.mouth)) return p; const pts = {}; for (const [k, T, tab] of [['shape', FACES, 'face'], ['mouth', MOUTHS, 'mouth']]) if (f[k]) { for (const h in HANDLES) if (HANDLES[h].tab === tab) pts[h] = null; Object.assign(pts, T[f[k]].pts); } return { ...p, face: { ...f, pts } }; }
/** 遊戲迴圈偶爾會送進 NaN（例如第一幀的時間差），直接視為 0，避免整個角色壞掉 */
function tidy(e) { const bad = (v) => v && (Array.isArray(v) ? v : [v.x, v.y, v.z]).some((x) => !Number.isFinite(x ?? 0)); return bad(e.velocity) || bad(e.wind) ? { ...e, velocity: bad(e.velocity) ? [0, 0, 0] : e.velocity, wind: bad(e.wind) ? [0, 0, 0] : e.wind } : e; }
/** 未指定眉色時，跟著髮色走（淺髮用原本的灰眉） */
function browFor(hair) { if (!hair) return null; const c = new GX.Color(hair), l = c.r * .3 + c.g * .59 + c.b * .11; return l > 0.6 ? null : '#' + c.lerp(new GX.Color('#5a4a4c'), 0.35).getHexString(); }
