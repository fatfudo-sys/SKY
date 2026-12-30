// 仙劍：對外介面。const s = createSword({ id, tier, elements }); scene.add(s.object); 每幀 s.update(dt)。
import { DETAIL } from '../core/detail.js';
import { reduce } from '../core/simplify.js';
import * as GX from '../gl/index.js';
import * as kit from '../core/kit.js';
import { ELEMENTS, VOID, cleanElements, affinity } from './elements.js';
import { swordUniforms, swordMaterial, swordOutline } from './materials.js';
import { DESIGNS } from './forge.js';
import { adopt, occlude, tassel, fin, join } from './craft.js';
import { WEAPONS as JIAN } from './forge_jian.js';
import { WEAPONS as DAO1 } from './forge_dao1.js';
import { WEAPONS as DAO2 } from './forge_dao2.js';
import { WEAPONS as GUN } from './forge_gun.js';
import { WEAPONS as QUAN } from './forge_quan.js';
import { SHITOU } from '../people/shitou.js';
import { ZHENBI } from '../people/zhenbi.js';
import { SHUANGZHI } from '../people/shuangzhi.js';
import { TONGXING } from '../people/qingmei.js';
import { ZONGJIAN } from '../people/zongjian.js';
import { SAOYE } from '../people/saozhou.js';
import { makeSwordFX, profileTex, ghostGeometry } from './fx.js';
import { probeGrip } from './holds.js';
import { makeCarrier, hasSheath } from './sheath.js';
export { ELEMENTS, VOID, affinity, cleanElements };
export { G } from '../core/toon.js';
/** 由低到高 */
export const TIERS = ['凡', '黃', '玄', '地', '天'];
export const CATS = { jian: '劍', dao: '刀', gun: '棍杖', quan: '拳套' };
/** 兵器目錄。新兵器用 register() 登記：{ cat, name, kind, steps[5], pic, surf?, design(T) } */
export const SWORDS = {
  taisu: { name: '太素', kind: '漢劍', steps: ['素鐵直刃', '雲頭劍格、脊線', '蓮座吞口、雙玉環', '靈玉脊、浮空靈刃', '重蓮盛放、六刃劍輪'] },
  liyue: { name: '裂嶽', kind: '重劍', steps: ['崩口石刃', '銅箍、山形護手', '劍身三斷、靈脈相連', '四段浮空、碎岳環繞', '五段懸嶽、雙重肩甲'] },
  huangyu: { name: '凰羽', kind: '彎刃', steps: ['素面彎刀', '鳳翼護手、初生翎', '層翎覆背、血玉', '靈翼初展、三尾翎', '雙翼盛開、五尾曳光'] },
  panlong: { name: '蟠龍', kind: '波刃', steps: ['波紋鐵劍', '龍首吞口、爪托珠', '犄角龍鬚、盤柄', '小龍盤刃', '雙龍環飛、劍尖懸珠'] },
  xingque: { name: '星闕', kind: '雙鋒', steps: ['一線中縫', '月牙劍格、嵌星', '雙鋒開闕、星環', '四星連珠、雙環儀', '七星貫闕、三環大月'] },
};
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export function register(list) { for (const [k, v] of Object.entries(list)) SWORDS[k] = v; }
for (const v of Object.values(SWORDS)) v.cat ||= 'jian';
register({ ...JIAN, ...DAO1, ...DAO2, ...GUN, ...QUAN });
for (const k in ZONGJIAN) Object.defineProperty(SWORDS, k, { value: ZONGJIAN[k] }); Object.defineProperty(SWORDS, 'shitou', { value: SHITOU }); Object.defineProperty(SWORDS, 'zhenbi', { value: ZHENBI }); Object.defineProperty(SWORDS, 'shuangzhi', { value: SHUANGZHI }); Object.defineProperty(SWORDS, 'tongxing', { value: TONGXING }); Object.defineProperty(SWORDS, 'saoye', { value: SAOYE }); // 人物自己的兵器：認得、拿得動，但不列進玩家的目錄
/** 清理存檔或伺服器資料 */
export function cleanSword(d) { d = d && typeof d === 'object' ? d : {}; const t = Math.round(Number(d.tier)); return { id: has(SWORDS, d.id) ? d.id : 'taisu', tier: Number.isFinite(t) ? Math.min(4, Math.max(0, t)) : 0, elements: cleanElements(d.elements) }; }
/* 幾何唯讀，可由多把劍共用。沒有人用時立即釋放顯示卡上的緩衝區；記憶體中的陣列再留最近幾件，換回來只需重新上傳，不必重算 */
const geoCache = new Map(), KEEP = 4;
export const cacheStats = () => { let live = 0, idle = 0, bytes = 0; const size = (g) => { for (const a of [g.index, ...Object.values(g.attributes)]) bytes += a?.array.byteLength || 0; }; for (const P of geoCache.values()) { P.refs ? live++ : idle++; P.batch.forEach((b) => size(b.geo)); size(P.ghost); if (P.sheath) size(P.sheath.raw); } return { live, idle, bytes }; };
function use(id, T) { const P = forge(id, T); P.refs++; return P; }
function release(P) {
  if (!P || --P.refs > 0) return; for (const b of P.batch) b.geo.dispose(); P.ghost.dispose(); P.prof.dispose();
  geoCache.delete(P.key); geoCache.set(P.key, P); const idle = [...geoCache.values()].filter((q) => !q.refs); while (idle.length > KEEP) geoCache.delete(idle.shift().key); // 排到最後＝最近用過
}
function forge(id, T) {
  const key = id + T + (DETAIL.on ? DETAIL.name : ''); if (geoCache.has(key)) return geoCache.get(key); const d = (SWORDS[id].design || DESIGNS[id])(T), groups = new Map(), P = { key, id, refs: 0, len: d.len, half: d.half, tassel: d.tassel, parts: [], min: 0, max: d.len };
  const list = d.parts.map((p) => ({ ...p, cls: p.mat === 'blade' || p.mat === 'crystal' ? p.mat : 'fit', geo: adopt(p.geo, p.mat, d.pal, T, SWORDS[id].surf || 0), hull: p.geo.userData?.hull })); // 配色在這裡烘進頂點：配件金屬、靈晶、纏柄、流光都是同一支程式、同一次繪製
  occlude(list.filter((p) => !p.anim && p.cls !== 'crystal'));
  for (const p of list) { const k = p.cls + '|' + (p.bone || '') + '|' + JSON.stringify(p.anim || 0); if (!groups.has(k)) groups.set(k, { mat: p.cls, anim: p.anim, bone: p.bone, geos: [] }); groups.get(k).geos.push(p.geo); }
  for (const { mat, anim, bone, geos } of groups.values()) { const box = new GX.Box3().makeEmpty(); for (const g of geos) { g.computeBoundingBox(); box.union(g.boundingBox); } P.parts.push({ mat, anim, bone, geos, box }); if (!anim?.orbit) { const o = anim?.p?.[1] || 0; P.min = Math.min(P.min, box.min.y + o); P.max = Math.max(P.max, box.max.y + o); } }
  P.grip = probeGrip(list.filter((p) => !p.anim && !p.bone && p.hull !== false && p.mat !== 'crystal' && p.mat !== 'glow').map((p) => p.hull || p.geo), SWORDS[id], P, list.filter((p) => p.anim && !p.bone).map((p) => { const b = p.geo.boundingBox, o = p.anim.p?.[1] || 0; return [b.min.y + o, b.max.y + o]; }));
  const k = SWORDS[id].fxScale || 1; P.ghost = ghostGeometry(d.half, d.len, 12); P.prof = profileTex((y) => d.half(y * k).map((v) => v / k), d.len / k);
  if (d.tassel) P.tas = d.knot ? [join(d.knot())] : [tassel(T, d.cord || d.pal.grip[0], d.pal.metal[0] && fin('gilt', { c: d.pal.metal[0] }))];
  if (hasSheath(P.grip.kind)) { P.sheath = makeCarrier(id, d, T, list, P.grip); P.sheath.pal = d.pal; for (const p of list) if (p.fold) p.geo.userData.fold = p.fold; } // 鞘（或揹帶座）；露在鞘外的飾件記下要往哪一點收攏
  batch(P); P.parts = P.tas = null; /* 已併進 batch，釋放暫存 */ geoCache.set(key, P); return P;
}
/** 浮空件收刀時縮進刃裡的那一點 */
const inside = (S, p) => { const t = S.arc.to(p.x, p.y)[0], q = S.arc.at(Math.min(Math.max(t, .02), S.depth * .96)); return new GX.Vector3(q[0], q[1], 0); };
/** 同材質的零件併成一個蒙皮幾何：槽 0 是兵器本體，其餘是指骨、浮空件與劍穗；每種材質只畫一次 */
function batch(P) {
  P.slots = [null]; const list = P.parts.map((p) => { if (!p.anim && (!p.bone || p.bone === 'hand')) return [p.mat, p.geos, 0]; P.slots.push({ bone: p.bone, anim: p.anim, wide: wide(p), fold: !!P.sheath && !P.sheath.open && p.box.max.y + (p.anim?.p?.[1] || 0) > P.sheath.mouth }); return [p.mat, p.geos, P.slots.length - 1]; });
  if (P.tas) { P.slots.push({ tas: true }); list.push(['fit', P.tas, P.slots.length - 1]); }
  const pins = []; P.sheath?.pivots.forEach((p, i) => { pins[i] = P.slots.length; P.slots.push({ pin: p, at: i / Math.max(1, P.sheath.pivots.length - 1) }); });
  P.batch = [...new Set(list.map((q) => q[0]))].map((mat) => ({ mat, geo: skinMerge(list.filter((q) => q[0] === mat), pins) }));
}
/** 會往外張開的浮空件（光環、繞飛的碎片）：背掛時收起來；貼著兵刃的浮空件（例如斷開的劍身）照常顯示 */
function wide({ box: b, anim: a }) { if (!a) return false; const p = a.p || [0, 0, 0]; return !!a.orbit || Math.max(Math.abs(b.min.x + p[0]), Math.abs(b.max.x + p[0])) > .13 || Math.max(Math.abs(b.min.z + p[2]), Math.abs(b.max.z + p[2])) > .055; }
/** 併成一個蒙皮幾何。材質資料與骨骼權重壓成位元組，手機少吃頻寬 */
function skinMerge(list, pins = null) {
  const out = new GX.BufferGeometry(), all = list.flatMap(([, gs]) => gs), count = all.reduce((s, g) => s + g.attributes.position.count, 0), idx = new Uint32Array(all.reduce((s, g) => s + g.index.count, 0)), bone = new Uint8Array(count * 4), weight = new Uint8Array(count * 4), A = {};
  for (const [name, n] of [['position', 3], ['normal', 3], ['uv', 2], ['aB', 2], ['color', 3]]) { const a = A[name] = new Float32Array(count * n); let o = 0; for (const g of all) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new GX.BufferAttribute(a, n)); }
  for (const name of ['aMat', 'aBake']) { const a = new Uint8Array(count * 4); let o = 0; for (const g of all) for (const v of g.attributes[name].array) a[o++] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255 + .5; out.setAttribute(name, new GX.BufferAttribute(a, 4, true)); }
  const S = new Float32Array(count * 3), line = new Float32Array(count); let v = 0, i = 0;
  for (const [, gs, slot] of list) { const v0 = v; for (const g of gs) { const c = g.attributes.position.count, w = g.attributes.aMat.array[0] * 255 + .5 | 0; const F = pins && g.userData.fold, bi = g.attributes.skinIndex?.array, bw = g.attributes.skinWeight?.array; for (let k = 0; k < c; k++) { const o = (v + k) * 4; if (bi) { let s = 0; for (let j = 0; j < 4; j++) { bone[o + j] = bi[k * 4 + j]; s += weight[o + j] = Math.round(bw[k * 4 + j] * 255); } weight[o] += 255 - s; } else { bone[o] = F && F[k] ? pins[F[k] - 1] : slot; weight[o] = 255; } } line.fill(w === 14 ? 0 : 1, v, v + c); for (const x of g.index.array) idx[i++] = x + v; v += c; } smoothNormals(A.position, A.normal, S, v0, v); }
  out.setAttribute('aSmooth', new GX.BufferAttribute(S, 3)); out.setAttribute('aOutline', new GX.BufferAttribute(line, 1)); out.setAttribute('skinIndex', new GX.BufferAttribute(bone, 4)); out.setAttribute('skinWeight', new GX.BufferAttribute(weight, 4, true)); out.setIndex(new GX.BufferAttribute(idx, 1)); const low = out.userData.low = new GX.BufferGeometry(); Object.assign(low.attributes, out.attributes); low.setIndex(out.index); out.addEventListener('dispose', () => low.dispose()); slim(out); return out;
}
/** 依畫質簡化（背景執行緒）：頂點不動，做好後換上較短的索引；同一片材質、同一根骨骼的頂點才會合併，刃口與稜線由形狀誤差守住 */
export const slimmed = { n: 0 };
function slim(g) {
  if (!DETAIL.on) return; const A = g.attributes, n = A.position.count, I = g.index.array, m = A.aMat.array, b = A.skinIndex.array, code = new Int32Array(n), P = A.position.array, U = A.uv.array; for (let i = 0; i < n; i++) code[i] = (m[i * 4] * 31 + m[i * 4 + 1] * 7 + m[i * 4 + 2] * 3 + m[i * 4 + 3]) * 256 + b[i * 4];
  let a3 = 0, a2 = 0; for (let t = 0; t < I.length; t += 3) { const a = I[t], e = I[t + 1], c = I[t + 2], x = P[e * 3] - P[a * 3], y = P[e * 3 + 1] - P[a * 3 + 1], z = P[e * 3 + 2] - P[a * 3 + 2], u = P[c * 3] - P[a * 3], v = P[c * 3 + 1] - P[a * 3 + 1], w = P[c * 3 + 2] - P[a * 3 + 2]; a3 += Math.sqrt((y * w - z * v) ** 2 + (z * u - x * w) ** 2 + (x * v - y * u) ** 2); a2 += Math.abs((U[e * 2] - U[a * 2]) * (U[c * 2 + 1] - U[a * 2 + 1]) - (U[c * 2] - U[a * 2]) * (U[e * 2 + 1] - U[a * 2 + 1])); }
  const tol = DETAIL.weapon, k = Math.min(1, .0004 / tol), B = [A.normal, A.aBake, A.color, A.aB, A.skinWeight], s = ['n:' + Math.max(.35, DETAIL.nrm), 'n:60', 'n:' + Math.max(.12, DETAIL.col), 'n:' + Math.max(.05, DETAIL.col * .6), 'n:40'], attrs = B.map((a, i) => ({ a: a.array, n: a.itemSize, s: s[i], to: 1 })); if (a2 > 1e-9) attrs.push({ a: U, n: 2, s: Math.sqrt(a3 / a2) * .3 * k, to: 1 });
  reduce({ P, I: Uint32Array.from(I), N: A.normal.array, attrs, code, raw: true, levels: [{ tol, turn: Math.min(.2, DETAIL.turn) }, { tol: Math.max(tol, DETAIL.far * .5), k: DETAIL.farK, turn: 0 }, { tol: Math.max(tol, .003), bare: true, turn: 0 }] }).then(({ lists }) => { const ix = (L) => new GX.BufferAttribute(n < 65535 ? Uint16Array.from(L) : L, 1); const [a, b] = lists, all = new Uint32Array(a.length + b.length); all.set(a); all.set(b, a.length); g.setIndex(ix(all)); g.userData.lod = [a.length, b.length]; g.setDrawRange(0, a.length); if (g.userData.low) g.userData.low.setIndex(ix(lists[2])); g.userData.slim = true; slimmed.n++; }, () => {});
}
/** 描邊用：同位置法線平均，硬稜處不裂開。整數座標雜湊，不配字串 */
function smoothNormals(p, n, out, a, b) {
  let size = 64; while (size < (b - a) * 2) size *= 2; const T = new Int32Array(size).fill(-1), rep = new Int32Array(b - a), q = (v) => Math.round(v * 2e4);
  for (let i = a; i < b; i++) { const x = q(p[i * 3]), y = q(p[i * 3 + 1]), z = q(p[i * 3 + 2]); let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ (h >>> 13)) & (size - 1); let e; while ((e = T[h]) >= 0 && (q(p[e * 3]) !== x || q(p[e * 3 + 1]) !== y || q(p[e * 3 + 2]) !== z)) h = (h + 1) & (size - 1); if (e < 0) e = T[h] = i; rep[i - a] = e; for (let k = 0; k < 3; k++) out[e * 3 + k] += n[i * 3 + k]; }
  for (let i = a; i < b; i++) if (rep[i - a] === i) { const l = Math.sqrt(out[i * 3] ** 2 + out[i * 3 + 1] ** 2 + out[i * 3 + 2] ** 2) || 1; for (let k = 0; k < 3; k++) out[i * 3 + k] /= l; }
  for (let i = a; i < b; i++) { const e = rep[i - a]; if (e !== i) for (let k = 0; k < 3; k++) out[i * 3 + k] = out[e * 3 + k]; }
}

export function createSword(opt = {}) {
  const st = cleanSword(opt), U = swordUniforms(), UC = { ...U, uRev: { value: 99 } }, // 鞘自己的顯隱，不跟著刃一起凝散
     object = new GX.Group(), body = new GX.Group(), fx = makeSwordFX(U); object.name = 'sword'; object.add(body); body.add(fx.group);
  const sheath = new GX.Group(); sheath.name = 'sheath'; sheath.visible = false;
  const pool = {}; let cur = null, time = 0, job = null, open = 1, spread = 1; const Q = new GX.Quaternion(), q2 = new GX.Quaternion(), v = new GX.Vector3(), last = new GX.Vector3(), lag = new GX.Vector3(), down = new GX.Vector3(), Y = new GX.Vector3(0, -1, 0); let warm = false;
  /** 投影（第 2 層）與倒影（第 3 層）用的輕網格 */
  const proxy = (o, skel, I) => { o.bind(skel, I); o.name = 'cast'; o.frustumCulled = false; o.layers.set(2); o.layers.enable(3); o.castShadow = !!opt.castShadow; o.userData.isProxy = true; return o; };
  function build() {
    const P = use(st.id, st.tier); if (cur) { body.remove(cur.group); cur.skel.dispose(); release(cur.P); } const group = new GX.Group(), floats = [], pins = []; // 材質固定共用一組、顏色在頂點裡，換階不重編著色器
    const mat = (k) => (pool[k] ||= swordMaterial(k, U));
    const bones = {}, host = (b) => { if (!b || b === 'hand') return group; if (!bones[b]) { bones[b] = new GX.Group(); bones[b].matrixAutoUpdate = false; group.add(bones[b]); } return bones[b]; };
    let tas = null; const slots = P.slots.map((q) => { if (!q) return group; if (q.tas) { tas = new GX.Group(); tas.position.set(...P.tassel); group.add(tas); return tas; } if (q.pin) { const h = new GX.Group(); group.add(h); pins.push({ h, p: q.pin, at: q.at }); return h; } if (!q.anim) return host(q.bone); const h = new GX.Group(); h.position.set(...(q.anim.p || [0, 0, 0])); host(q.bone).add(h); floats.push({ h, a: q.anim, wide: q.wide, fold: q.fold, p0: h.position.clone(), home: q.fold && inside(P.sheath, h.position) }); return h; });
    const skel = new GX.Skeleton(slots, slots.map(() => new GX.Matrix4())), I = new GX.Matrix4();
    const put = (geo, m, order) => { const o = new GX.SkinnedMesh(geo, m); o.bind(skel, I); o.frustumCulled = false; o.renderOrder = order; group.add(o); if (!order && geo.userData.low && m.side !== GX.BackSide) group.add(proxy(new GX.SkinnedMesh(geo.userData.low, m), skel, I)); return o; };
    for (const { mat: k, geo } of P.batch) { const m = mat(k); put(geo, m, k === 'crystal' ? 9 : 0).name = k; if (m.userData.outlineWidth && !((k === 'fit' || opt.plain) && DETAIL.on && !DETAIL.weaponLine)) { const o = put(geo, pool.line ||= swordOutline(U), 0); o.layers.set(1); o.userData.isOutline = true; o.castShadow = false; } }
    body.add(group); fold = -1; dress(P.sheath, harness = null);
    cur = { P, group, floats, pins, tas, bones, skel }; U.uTier.value = st.tier; U.uLen.value = P.len; U.uSurf.value = SWORDS[st.id].surf || 0; fx.set(st.tier, P.len, P.prof, P.ghost, SWORDS[st.id].fxScale || 1); paint(); pose(0);
  }
  /** 鞘與揹帶併成一個蒙皮網格（槽 0 是鞘，其餘是身上的骨骼），一起畫 */
  let still = false, harness = null, casing = null, fold = -1, tuck = 1;
  function dress(S, h) {
    const old = sheath.children.filter((o) => o.isSkinnedMesh); for (const o of [...sheath.children]) if (!o.isSkinnedMesh || !S) sheath.remove(o); casing?.geo.dispose(); casing?.skel.dispose(); casing = null; if (!S || !opt.carried) return; const n = S.raw.attributes.position.count; if (!S.raw.attributes.skinIndex) { const w = new Float32Array(n * 4); for (let i = 0; i < n; i++) w[i * 4] = 1; S.raw.setAttribute('skinIndex', new GX.BufferAttribute(new Float32Array(n * 4), 4)); S.raw.setAttribute('skinWeight', new GX.BufferAttribute(w, 4)); }
    const geo = skinMerge([['fit', h ? [S.raw, h.geo] : [S.raw], 0]]), skel = new GX.Skeleton([sheath, ...(h?.bones || [])], [new GX.Matrix4(), ...(h?.inverses || [])]), m = (pool.case ||= swordMaterial('fit', UC)), l = (pool.caseLine ||= swordOutline(UC)), I = new GX.Matrix4(); casing = { geo, skel }; if (h?.free) sheath.add(h.free);
    for (const [i, k] of [m, l].entries()) { if (old[i]) { old[i].geometry = geo; old[i].bind(skel, I); continue; } const o = new GX.SkinnedMesh(geo, k); o.bind(skel, I); o.name = 'sheath'; o.frustumCulled = false; if (k === l) { o.layers.set(1); o.userData.isOutline = true; if (opt.plain && DETAIL.on && !DETAIL.weaponLine) o.visible = false; } sheath.add(o); } if (old[2]) { old[2].geometry = geo.userData.low; old[2].bind(skel, I); } else sheath.add(proxy(new GX.SkinnedMesh(geo.userData.low, m), skel, I));
  }
  function paint() { const [a, b] = st.elements.map((e) => ELEMENTS[e]), A = a || VOID, B = b || A; U.uC1.value.set(A.c); U.uD1.value.set(A.d); U.uK1.value = A.k; U.uC2.value.set(B.c); U.uD2.value.set(B.d); U.uK2.value = B.k; U.uDual.value = b ? 1 : 0; U.uClash.value = affinity(st.elements).clash ? 1 : 0; fx.place(); }
  const back = (x) => x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
  function pose(dt) {
    const t = time; /* 收刀：靜的飾件往各自的收攏點縮，動的跟著縮小並靠回刃身 */
    if (fold !== tuck) { fold = tuck; for (const { h, p, at } of cur.pins) { const x = GX.MathUtils.clamp(tuck * 1.6 - (1 - at) * .6 * (tuck < 1 ? 1 : 0), 0, 1), k = Math.max(.001, back(x)); h.scale.setScalar(k); h.position.set(p[0] * (1 - k), p[1] * (1 - k), p[2] * (1 - k)); } }
    for (const { h, a, p0, wide, fold: furl, home } of cur.floats) { const k = (wide ? open * spread : open) * (furl ? tuck : 1), ph = a.ph || 0; h.position.copy(p0); if (a.orbit) { const w = a.orbit[1] + t * a.orbit[2], r = a.orbit[0] * (1 + (1 - k) * 2); h.position.x = Math.cos(w) * r; h.position.z = Math.sin(w) * r; h.rotation.set(t * .5 + ph, w, 0); } if (a.bob) h.position.y += Math.sin(t * 1.6 + ph) * a.bob; if (a.sway) h.position.x += a.sway * Math.sin(t * 1.3 + ph); if (p0.x) h.position.x += Math.sign(p0.x) * (1 - k) * .25; if (a.spin && !a.orbit) h.rotation.y = t * a.spin; if (a.tilt) h.rotation.z = a.tilt; if (a.spin3) h.rotation.set(t * a.spin3[0], t * a.spin3[1], t * a.spin3[2]); if (a.flap) { h.rotation.y = a.flap * (.16 + .14 * Math.sin(t * 1.5)); } if (a.rock) h.rotation.z = Math.sin(t * .7) * a.rock; if (a.tail) { h.rotation.z = .06 * Math.sin(t * 1.3 + ph) + swing.x; h.rotation.x = .08 * Math.sin(t * 1.1 + ph * 2) + swing.z; } if (furl && tuck < 1) h.position.lerp(home, 1 - tuck); h.scale.setScalar(Math.max(.001, k)); }
    if (cur.tas) { object.getWorldQuaternion(Q); down.set(0, -1, 0).addScaledVector(lag, -.16); down.x += .05 * Math.sin(t * 1.9); down.normalize().applyQuaternion(q2.copy(Q).invert()); down.x = GX.MathUtils.clamp(down.x, -.98, .98); if (down.y > .2) down.y = .2; q2.setFromUnitVectors(Y, down.normalize()); dt ? cur.tas.quaternion.slerp(q2, 1 - Math.exp(-7 * dt)) : cur.tas.quaternion.copy(q2); }
  }
  const swing = new GX.Vector3();
  const api = { object, body, fx, uniforms: U,
    get state() { return { id: st.id, tier: st.tier, elements: [...st.elements] }; }, get length() { return cur.P.len; }, get min() { return cur.P.min; }, get max() { return cur.P.max; }, get cat() { return SWORDS[st.id].cat; }, get grip() { return cur.P.grip; },
    /** 劍鞘（獨立的節點，與兵器同一座標系）。沒有鞘的兵器 sheathInfo 為 null */
    sheath, get sheathInfo() { return cur.P.sheath || null; },
    /** 給鞘穿上揹帶：{ geo（槽 1 起是 bones）, bones, inverses }；null 拿掉 */
    dress(h) { dress(cur.P.sheath, harness = h); }, get dressed() { return harness; },
    /** 0..1：鞘與揹帶由揹帶往鞘尾散去、凝回 */
    setCase(k) { UC.uRev.value = k >= 1 ? 99 : -.06 + 1.62 * Math.max(0, k); },
    /** 0..1：會露在鞘外的飾件收進刃裡（0）、展開（1） */
    setStill(k) { still = !!k; }, setTuck(k) { tuck = k; }, get tuck() { return tuck; },
    /** 刃凝到離護手多遠為止（公尺，兵器座標）；省略＝完整 */
    setReveal(y = 99) { if (!job) U.uRev.value = y; },
    /** 拳套：get(骨名) 回傳該骨在本兵器座標系的世界矩陣；null 表示回到獨立展示 */
    bind(get) { if (!get) { for (const g of Object.values(cur.bones)) { g.matrix.identity(); g.matrixWorldNeedsUpdate = true; } return; } const inv = get('hand').clone().invert(); for (const [b, g] of Object.entries(cur.bones)) { g.matrix.multiplyMatrices(inv, get(b)); g.matrixWorldNeedsUpdate = true; } }, get busy() { return !!job; },
    get stats() { let tris = 0, draws = 0; body.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible && !o.userData.isProxy) { draws++; if (o.isMesh && !o.userData.isOutline) tris += (o.geometry.index?.count || 0) / 3; } }); return { tris, draws, sheath: sheath.children[0]?.geometry ? (sheath.children.find((o) => o.isSkinnedMesh)?.geometry.index.count || 0) / 3 : 0 }; },
    /** 換劍、換階、換屬性；只有屬性改變時不重建模型 */
    set(patch = {}) { const n = cleanSword({ ...api.state, ...patch }), re = n.id !== st.id || n.tier !== st.tier; cancel(); reset(); Object.assign(st, n); re ? build() : paint(); return api; },
    /** 突破到下一階（或指定階），播放升階特效；回傳 Promise */
    upgrade(to = st.tier + 1, { onSwap } = {}) { to = Math.min(4, Math.max(0, to)); if (job || to === st.tier) return Promise.resolve(false); return new Promise((res) => { job = { t: 0, to, swapped: false, onSwap, res }; }); },
    /** 0..1：特效與浮空件的展開程度（收劍、入場用） */
    setOpen(k) { open = k; fx.open(k); }, setPower(k) { U.uPow.value = k; },
    /** 收斂氣息：不發光，但晶石與發光件的實體照樣看得見 */
    setCalm(q) { U.uCalm.value = q ? 1 : 0; },
    /** 0..1：光環、繞飛碎片等外張零件的大小（背掛時收到 0，手持時略收，不影響兵器本體） */
    setSpread(k) { spread = k; },
    update(dt) { time += dt; body.updateWorldMatrix(true, false); v.setFromMatrixPosition(object.matrixWorld); if (warm && dt > 0) { const s = 1 / dt; lag.lerp(down.subVectors(v, last).multiplyScalar(s).clampLength(0, 5), 1 - Math.exp(-8 * dt)); } last.copy(v); warm = true; object.getWorldQuaternion(Q).invert(); down.copy(lag).applyQuaternion(Q); swing.set(GX.MathUtils.clamp(down.x * .10, -.5, .5), 0, GX.MathUtils.clamp(-down.z * .10, -.5, .5)); if (job) advance(dt); pose(dt); },
    dispose() { cancel(); object.removeFromParent(); sheath.removeFromParent(); casing?.geo.dispose(); casing?.skel.dispose(); cur.skel.dispose(); fx.set(st.tier, 1, null, new GX.BufferGeometry()); release(cur.P); Object.values(pool).forEach((m) => m.dispose()); fx.dispose(); } };
  function cancel() { if (!job) return; const { res } = job; job = null; res(false); } // 中途換兵器：讓等待突破的人收到「沒成」
  function reset() { U.uWhite.value = 0; U.uRev.value = UC.uRev.value = 99; body.position.y = 0; body.rotation.y = 0; fx.beam.visible = fx.shock.visible = false; fx.gather(0); fx.place(); fx.open(open = 1); }
  function advance(dt) { // 聚靈 1.1 秒 → 閃白換形 → 劍身自根部重新凝成
    const j = job; j.t += dt; const t = j.t, C = 1.1, S = kit.smooth, k = .8 + st.tier * .14; if (t < C) { const x = t / C; fx.gather(x + .001); U.uWhite.value = S(.45, 1, x) * .95; if (!still) { body.position.y = S(0, 1, x) * .10; body.rotation.y = x * x * x * 6.283; } fx.open(open = 1 - S(0, .5, x)); return; }
    if (!j.swapped) { j.swapped = true; st.tier = j.to; fx.gather(0); build(); fx.beam.visible = fx.shock.visible = true; j.onSwap?.(); } const x = (t - C) / 1.7, L = cur.P.len; if (x >= 1) { job = null; reset(); j.res(true); return; }
    U.uWhite.value = .95 * (1 - S(0, .30, x)); U.uRev.value = x < .5 ? L * 1.15 * S(0, .5, x) + .02 : 99; UC.uRev.value = U.uRev.value; body.position.y = still ? 0 : .10 * (1 - S(.4, 1, x)); body.rotation.y = 0; fx.open(open = Math.max(.001, back(S(.22, .80, x)))); fx.beam.material.uniforms.uK.value = (1 - S(.1, .75, x)) * .30 * k; fx.beam.scale.set(.10 + x * .16, 4.5, .10 + x * .16); fx.beam.position.y = -1.2; fx.shock.material.uniforms.uP.value = S(0, .8, x) * .98; fx.shock.material.uniforms.uK.value = .8 * k; fx.shock.scale.setScalar(.9 + .22 * j.to);
  }
  fx.open(1); build(); return api;
}
