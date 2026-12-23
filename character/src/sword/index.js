// 仙劍：對外介面。const s = createSword({ id, tier, elements }); scene.add(s.object); 每幀 s.update(dt)。
import * as GX from '../gl/index.js';
import * as kit from '../core/kit.js';
import { outlineMaterial } from '../core/toon.js';
import { scope } from '../custom/tint.js';
import { ELEMENTS, VOID, cleanElements, affinity } from './elements.js';
import { swordUniforms, swordMaterial } from './materials.js';
import { DESIGNS } from './forge.js';
import { WEAPONS as JIAN } from './forge_jian.js';
import { WEAPONS as DAO1 } from './forge_dao1.js';
import { WEAPONS as DAO2 } from './forge_dao2.js';
import { WEAPONS as GUN } from './forge_gun.js';
import { WEAPONS as QUAN } from './forge_quan.js';
import { makeSwordFX, profileTex, ghostGeometry } from './fx.js';
import { probeGrip } from './holds.js';
import { sheathGeometry, hasSheath } from './sheath.js';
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
/** 清理存檔或伺服器資料 */
export function cleanSword(d) { d = d && typeof d === 'object' ? d : {}; const t = Math.round(Number(d.tier)); return { id: has(SWORDS, d.id) ? d.id : 'taisu', tier: Number.isFinite(t) ? Math.min(4, Math.max(0, t)) : 0, elements: cleanElements(d.elements) }; }
/* 幾何唯讀，可由多把劍共用。沒有人用時立即釋放顯示卡上的緩衝區；記憶體中的陣列再留最近幾件，換回來只需重新上傳，不必重算 */
const geoCache = new Map(), KEEP = 4;
export const cacheStats = () => { let live = 0, idle = 0, bytes = 0; const size = (g) => { for (const a of [g.index, ...Object.values(g.attributes)]) bytes += a?.array.byteLength || 0; }; for (const P of geoCache.values()) { P.refs ? live++ : idle++; P.batch.forEach((b) => size(b.geo)); size(P.ghost); if (P.sheath) size(P.sheath.geo); } return { live, idle, bytes }; };
function use(id, T) { const P = forge(id, T); P.refs++; return P; }
function release(P) {
  if (!P || --P.refs > 0) return; for (const b of P.batch) b.geo.dispose(); P.ghost.dispose(); P.prof.dispose(); P.sheath?.geo.dispose();
  geoCache.delete(P.key); geoCache.set(P.key, P); const idle = [...geoCache.values()].filter((q) => !q.refs); while (idle.length > KEEP) geoCache.delete(idle.shift().key); // 排到最後＝最近用過
}
function forge(id, T) {
  const key = id + T; if (geoCache.has(key)) return geoCache.get(key); const d = (SWORDS[id].design || DESIGNS[id])(T), groups = new Map(), P = { key, refs: 0, len: d.len, pal: d.pal, half: d.half, tassel: d.tassel, parts: [], tris: 0, min: 0, max: d.len };
  for (const p of d.parts) { const k = p.mat + '|' + (p.bone || '') + '|' + JSON.stringify(p.anim || 0); if (!groups.has(k)) groups.set(k, { mat: p.mat, anim: p.anim, bone: p.bone, g: [] }); const g = p.geo.index ? p.geo.clone() : (() => { const q = p.geo.clone(); q.setIndex([...Array(q.attributes.position.count).keys()]); return q; })(), n = g.attributes.position.count; if (!g.attributes.aB) g.setAttribute('aB', new GX.BufferAttribute(new Float32Array(n * 2), 2)); if (!g.attributes.uv) g.setAttribute('uv', new GX.BufferAttribute(new Float32Array(n * 2), 2)); if (!g.attributes.color) g.setAttribute('color', new GX.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aB', 'color'].includes(a)) g.deleteAttribute(a); groups.get(k).g.push(g); }
  for (const { mat, anim, bone, g } of groups.values()) { const m = kit.merge(g); smoothNormals(m); P.tris += m.index.count / 3; P.parts.push({ mat, anim, bone, geo: m }); if (!anim?.orbit) { m.computeBoundingBox(); const o = anim?.p?.[1] || 0; P.min = Math.min(P.min, m.boundingBox.min.y + o); P.max = Math.max(P.max, m.boundingBox.max.y + o); } }
  P.grip = probeGrip(d.parts.filter((p) => !p.anim && !p.bone && p.mat !== 'crystal' && p.mat !== 'glow').map((p) => p.geo), SWORDS[id], P, d.parts.filter((p) => p.anim && !p.bone).map((p) => { p.geo.computeBoundingBox(); const b = p.geo.boundingBox, o = p.anim.p?.[1] || 0; return [b.min.y + o, b.max.y + o]; }));
  const blades = P.parts.filter((p) => p.mat === 'blade'); P.ghost = ghostGeometry(kit.merge(blades.filter((p) => !p.anim?.p?.[0]).map((p) => p.geo)), 12); const k = SWORDS[id].fxScale || 1; P.prof = profileTex((y) => d.half(y * k).map((v) => v / k), d.len / k); if (d.tassel) { const t = kit.tassel([0, 0, 0], .085 + .012 * T, .0075 + .0006 * T, 12); P.tas = ['knot', 'threads'].map((k) => { const g = t[k], n = g.attributes.position.count; g.setAttribute('aB', new GX.BufferAttribute(new Float32Array(n * 2), 2)); if (!g.attributes.color) g.setAttribute('color', new GX.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); if (!g.index) g.setIndex([...Array(n).keys()]); smoothNormals(g); return g; }); }
  if (hasSheath(P.grip.kind, id)) { P.sheath = sheathGeometry(d, T, SWORDS[id].fxScale || 1); smoothNormals(P.sheath.geo); }
  batch(P); P.parts = P.tas = null; /* 已併進 batch，釋放暫存 */ geoCache.set(key, P); return P;
}
/** 同材質的零件併成一個蒙皮幾何：槽 0 是兵器本體，其餘是指骨、浮空件與劍穗；每種材質只畫一次 */
function batch(P) {
  P.slots = [null]; const list = P.parts.map((p) => { if (!p.anim && (!p.bone || p.bone === 'hand')) return [p.mat, p.geo, 0]; P.slots.push({ bone: p.bone, anim: p.anim, wide: wide(p) }); return [p.mat, p.geo, P.slots.length - 1]; });
  if (P.tas) { P.slots.push({ tas: true }); list.push(['metal', P.tas[0], P.slots.length - 1], ['thread', P.tas[1], P.slots.length - 1]); }
  P.batch = [...new Set(list.map((q) => q[0]))].map((mat) => ({ mat, geo: skinMerge(list.filter((q) => q[0] === mat)) }));
}
/** 會往外張開的浮空件（光環、繞飛的碎片）：背掛時收起來；貼著兵刃的浮空件（例如斷開的劍身）照常顯示 */
function wide({ geo, anim: a }) { if (!a) return false; const b = geo.boundingBox, p = a.p || [0, 0, 0]; return !!a.orbit || Math.max(Math.abs(b.min.x + p[0]), Math.abs(b.max.x + p[0])) > .13 || Math.max(Math.abs(b.min.z + p[2]), Math.abs(b.max.z + p[2])) > .055; }
function skinMerge(list) {
  const out = new GX.BufferGeometry(), count = list.reduce((s, [, g]) => s + g.attributes.position.count, 0), idx = new Uint32Array(list.reduce((s, [, g]) => s + g.index.count, 0)), bone = new Uint16Array(count * 4), weight = new Float32Array(count * 4);
  for (const [name, n] of [['position', 3], ['normal', 3], ['uv', 2], ['aB', 2], ['color', 3], ['aSmooth', 3], ['aOutline', 1]]) { const a = new Float32Array(count * n); let o = 0; for (const [, g] of list) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new GX.BufferAttribute(a, n)); }
  let v = 0, i = 0; for (const [, g, slot] of list) { const c = g.attributes.position.count; for (let k = 0; k < c; k++) { bone[(v + k) * 4] = slot; weight[(v + k) * 4] = 1; } for (const x of g.index.array) idx[i++] = x + v; v += c; }
  out.setAttribute('skinIndex', new GX.BufferAttribute(bone, 4)); out.setAttribute('skinWeight', new GX.BufferAttribute(weight, 4)); out.setIndex(new GX.BufferAttribute(idx, 1)); return out;
}
/** 描邊用：同位置法線平均，硬稜處不裂開 */
function smoothNormals(g) { const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = (i) => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`; for (let i = 0; i < p.count; i++) { const q = k(i), a = m.get(q) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); m.set(q, a); } const o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const a = m.get(k(i)), l = Math.hypot(...a) || 1; o.set([a[0] / l, a[1] / l, a[2] / l], i * 3); } g.setAttribute('aSmooth', new GX.BufferAttribute(o, 3)); g.setAttribute('aOutline', new GX.BufferAttribute(new Float32Array(p.count).fill(1), 1)); }

const LINE = { blade: '#26304c', metal: '#4a2c1c', dark: '#161a2c', grip: '#231a20', thread: '#231a20', gem: '#1f3350' };
export function createSword(opt = {}) {
  const st = cleanSword(opt), U = swordUniforms(), object = new GX.Group(), body = new GX.Group(), fx = makeSwordFX(U); object.name = 'sword'; object.add(body); body.add(fx.group);
  const sheath = new GX.Group(); sheath.name = 'sheath'; sheath.visible = false;
  const pool = {}; let cur = null, time = 0, job = null, open = 1, spread = 1; const Q = new GX.Quaternion(), q2 = new GX.Quaternion(), v = new GX.Vector3(), last = new GX.Vector3(), lag = new GX.Vector3(), down = new GX.Vector3(), Y = new GX.Vector3(0, -1, 0); let warm = false;
  function build() {
    const P = use(st.id, st.tier); if (cur) { body.remove(cur.group); cur.skel.dispose(); release(cur.P); } const group = new GX.Group(), M = {}, floats = []; // 材質固定共用一組，換階只改顏色，不重編著色器
    const mat = (k) => M[k] || (M[k] = (() => { const c = P.pal[k === 'thread' ? 'grip' : k] || (k === 'gem' ? ['#fff', '#555'] : ['#fff', '#444']), m = pool[k] ||= swordMaterial(k, U, c[0], c[1], LINE[k] || '#222'); m.uniforms.uBase.value.set(c[0]); m.uniforms.uDark.value.set(c[1]); m.uniforms.uRough.value = k === 'blade' && st.tier === 0 && !SWORDS[st.id].surf ? 1 : 0; return m; })());
    const bones = {}, host = (b) => { if (!b || b === 'hand') return group; if (!bones[b]) { bones[b] = new GX.Group(); bones[b].matrixAutoUpdate = false; group.add(bones[b]); } return bones[b]; };
    let tas = null; const slots = P.slots.map((q) => { if (!q) return group; if (q.tas) { tas = new GX.Group(); tas.position.set(...P.tassel); group.add(tas); return tas; } if (!q.anim) return host(q.bone); const h = new GX.Group(); h.position.set(...(q.anim.p || [0, 0, 0])); host(q.bone).add(h); floats.push({ h, a: q.anim, wide: q.wide, p0: h.position.clone() }); return h; });
    const skel = new GX.Skeleton(slots, slots.map(() => new GX.Matrix4())), I = new GX.Matrix4();
    const put = (geo, m, order) => { const o = new GX.SkinnedMesh(geo, m); o.bind(skel, I); o.frustumCulled = false; o.renderOrder = order; o.castShadow = !!opt.castShadow && !m.transparent; group.add(o); return o; };
    for (const { mat: k, geo } of P.batch) { const m = mat(k); put(geo, m, k === 'crystal' ? 9 : 0); if (m.userData.outlineWidth) { const o = put(geo, pool[k + '_o'] ||= outlineMaterial(m), 0); o.layers.set(1); o.userData.isOutline = true; o.castShadow = false; } }
    for (const o of [...sheath.children]) sheath.remove(o); if (P.sheath) { // 鞘：只有角色單元會掛上去，單獨展示兵器時不出現
      const m = pool.sheath ||= swordMaterial('metal', U, '#ffffff', '#6f6a86', '#1c1b2a'); for (const k of [m, pool.sheath_o ||= outlineMaterial(m)]) { const o = new GX.Mesh(P.sheath.geo, k), line = k !== m; o.name = 'sheath'; o.frustumCulled = false; if (line) { o.layers.set(1); o.userData.isOutline = true; } else o.castShadow = !!opt.castShadow; sheath.add(o); } }
    body.add(group); cur = { P, group, floats, tas, bones, skel }; U.uTier.value = st.tier; U.uLen.value = P.len; U.uSurf.value = SWORDS[st.id].surf || 0; fx.set(st.tier, P.len, P.prof, P.ghost, SWORDS[st.id].fxScale || 1); paint(); pose(0);
  }
  function paint() { const [a, b] = st.elements.map((e) => ELEMENTS[e]), A = a || VOID, B = b || A; U.uC1.value.set(A.c); U.uD1.value.set(A.d); U.uK1.value = A.k; U.uC2.value.set(B.c); U.uD2.value.set(B.d); U.uK2.value = B.k; U.uDual.value = b ? 1 : 0; U.uClash.value = affinity(st.elements).clash ? 1 : 0; fx.place(); }
  const back = (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
  function pose(dt) {
    const t = time; for (const { h, a, p0, wide } of cur.floats) { const k = wide ? open * spread : open, ph = a.ph || 0; h.position.copy(p0); if (a.orbit) { const w = a.orbit[1] + t * a.orbit[2], r = a.orbit[0] * (1 + (1 - k) * 2); h.position.x = Math.cos(w) * r; h.position.z = Math.sin(w) * r; h.rotation.set(t * .5 + ph, w, 0); } if (a.bob) h.position.y += Math.sin(t * 1.6 + ph) * a.bob; if (a.sway) h.position.x += a.sway * Math.sin(t * 1.3 + ph); if (p0.x) h.position.x += Math.sign(p0.x) * (1 - k) * .25; if (a.spin && !a.orbit) h.rotation.y = t * a.spin; if (a.tilt) h.rotation.z = a.tilt; if (a.spin3) h.rotation.set(t * a.spin3[0], t * a.spin3[1], t * a.spin3[2]); if (a.flap) { h.rotation.y = a.flap * (.16 + .14 * Math.sin(t * 1.5)); } if (a.rock) h.rotation.z = Math.sin(t * .7) * a.rock; if (a.tail) { h.rotation.z = .06 * Math.sin(t * 1.3 + ph) + swing.x; h.rotation.x = .08 * Math.sin(t * 1.1 + ph * 2) + swing.z; } h.scale.setScalar(Math.max(.001, k)); }
    if (cur.tas) { object.getWorldQuaternion(Q); down.set(0, -1, 0).addScaledVector(lag, -.16); down.x += .05 * Math.sin(t * 1.9); down.normalize().applyQuaternion(q2.copy(Q).invert()); down.x = GX.MathUtils.clamp(down.x, -.98, .98); if (down.y > .2) down.y = .2; q2.setFromUnitVectors(Y, down.normalize()); dt ? cur.tas.quaternion.slerp(q2, 1 - Math.exp(-7 * dt)) : cur.tas.quaternion.copy(q2); }
  }
  const swing = new GX.Vector3();
  const api = { object, body, fx, uniforms: U,
    get state() { return { id: st.id, tier: st.tier, elements: [...st.elements] }; }, get length() { return cur.P.len; }, get min() { return cur.P.min; }, get max() { return cur.P.max; }, get cat() { return SWORDS[st.id].cat; }, get grip() { return cur.P.grip; },
    /** 劍鞘（獨立的節點，與兵器同一座標系）。沒有鞘的兵器 sheathInfo 為 null */
    sheath, get sheathInfo() { return cur.P.sheath || null; },
    /** 拳套：get(骨名) 回傳該骨在本兵器座標系的世界矩陣；null 表示回到獨立展示 */
    bind(get) { if (!get) { for (const g of Object.values(cur.bones)) { g.matrix.identity(); g.matrixWorldNeedsUpdate = true; } return; } const inv = get('hand').clone().invert(); for (const [b, g] of Object.entries(cur.bones)) { g.matrix.multiplyMatrices(inv, get(b)); g.matrixWorldNeedsUpdate = true; } }, get busy() { return !!job; },
    get stats() { let tris = 0, draws = 0; body.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible) { draws++; if (o.isMesh && !o.userData.isOutline) tris += (o.geometry.index?.count || 0) / 3; } }); return { tris, draws }; },
    /** 換劍、換階、換屬性；只有屬性改變時不重建模型 */
    set(patch = {}) { const n = cleanSword({ ...api.state, ...patch }), re = n.id !== st.id || n.tier !== st.tier; cancel(); reset(); Object.assign(st, n); re ? build() : paint(); return api; },
    /** 突破到下一階（或指定階），播放升階特效；回傳 Promise */
    upgrade(to = st.tier + 1, { onSwap } = {}) { to = Math.min(4, Math.max(0, to)); if (job || to === st.tier) return Promise.resolve(false); return new Promise((res) => { job = { t: 0, to, swapped: false, onSwap, res }; }); },
    /** 0..1：特效與浮空件的展開程度（收劍、入場用） */
    setOpen(k) { open = k; fx.open(k); }, setPower(k) { U.uPow.value = k; },
    /** 0..1：光環、繞飛碎片等外張零件的大小（背掛時收到 0，手持時略收，不影響兵器本體） */
    setSpread(k) { spread = k; },
    update(dt) { time += dt; body.updateWorldMatrix(true, false); v.setFromMatrixPosition(object.matrixWorld); if (warm && dt > 0) { const s = 1 / dt; lag.lerp(down.subVectors(v, last).multiplyScalar(s).clampLength(0, 5), 1 - Math.exp(-8 * dt)); } last.copy(v); warm = true; object.getWorldQuaternion(Q).invert(); down.copy(lag).applyQuaternion(Q); swing.set(GX.MathUtils.clamp(down.x * .10, -.5, .5), 0, GX.MathUtils.clamp(-down.z * .10, -.5, .5)); if (job) advance(dt); pose(dt); },
    dispose() { cancel(); object.removeFromParent(); sheath.removeFromParent(); cur.skel.dispose(); fx.set(st.tier, 1, null, new GX.BufferGeometry()); release(cur.P); Object.values(pool).forEach((m) => { scope().outlines.delete(m); m.dispose(); }); fx.dispose(); } };
  function cancel() { if (!job) return; const { res } = job; job = null; res(false); } // 中途換兵器：讓等待突破的人收到「沒成」
  function reset() { U.uWhite.value = 0; U.uRev.value = 99; body.position.y = 0; body.rotation.y = 0; fx.beam.visible = fx.shock.visible = false; fx.gather(0); fx.place(); fx.open(open = 1); }
  function advance(dt) { // 聚靈 1.1 秒 → 閃白換形 → 劍身自根部重新凝成
    const j = job; j.t += dt; const t = j.t, C = 1.1, S = kit.smooth, k = .8 + st.tier * .14; if (t < C) { const x = t / C; fx.gather(x + .001); U.uWhite.value = S(.45, 1, x) * .95; body.position.y = S(0, 1, x) * .10; body.rotation.y = x * x * x * 6.283; fx.open(open = 1 - S(0, .5, x)); return; }
    if (!j.swapped) { j.swapped = true; st.tier = j.to; fx.gather(0); build(); fx.beam.visible = fx.shock.visible = true; j.onSwap?.(); } const x = (t - C) / 1.7, L = cur.P.len; if (x >= 1) { job = null; reset(); j.res(true); return; }
    U.uWhite.value = .95 * (1 - S(0, .30, x)); U.uRev.value = x < .5 ? L * 1.15 * S(0, .5, x) + .02 : 99; body.position.y = .10 * (1 - S(.4, 1, x)); body.rotation.y = 0; fx.open(open = Math.max(.001, back(S(.22, .80, x)))); fx.beam.material.uniforms.uK.value = (1 - S(.1, .75, x)) * .55 * k; fx.beam.scale.set(.10 + x * .16, 4.5, .10 + x * .16); fx.beam.position.y = -1.2; fx.shock.material.uniforms.uP.value = S(0, .8, x) * .98; fx.shock.material.uniforms.uK.value = .8 * k; fx.shock.scale.setScalar(.9 + .22 * j.to);
  }
  fx.open(1); build(); return api;
}
