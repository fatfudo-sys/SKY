// 即時換色：每個材質屬於一個「色組」，色組有幾個來源色鍵（貼圖/頂點色上原本的顏色）。
// 著色器把每個像素視為來源色鍵的混合，再換成目標色的同比例混合：漸層、金線、陰影、紋樣都會保留。
import * as GX from '../gl/index.js';
import { PAL } from '../core/palette.js';
import { fringeTex } from '../core/fringe.js';

/** 色槽：slot → {src 原色, name 介面名稱}。同一個 slot 可被多個色組共用 */
export const SLOTS = {
  skin: { src: PAL.skin, name: '膚色' }, hair: { src: PAL.hair, name: '髮色' }, hairTip: { src: PAL.hairTip, name: '髮尾' }, brow: { src: PAL.brow, name: '眉色' },
  gold: { src: PAL.gold, name: '金飾' }, jade: { src: PAL.jade, name: '玉石' }, silver: { src: '#cfd6e2', name: '簪飾' }, hairband: { src: '#4c5f9a', name: '髮帶' },
  // 霜月羽衣
  a_main: { src: '#f4f4f1', name: '主布' }, a_teal: { src: PAL.teal, name: '緞帶' }, a_navy: { src: PAL.navy, name: '腰封' },
  // 素紗仙裙
  b_main: { src: '#f6f5fb', name: '內襯' }, b_veil: { src: '#e9ebfa', name: '薄紗' }, b_sash: { src: '#a9a2de', name: '繫帶' }, b_shoe: { src: '#eceaf0', name: '鞋' },
  // 男主角戰甲（獅麟戰鎧、鶴雲高冠）
  iron: { src: '#504e52', name: '甲片' }, leather: { src: '#6f4a37', name: '皮革' },
  iris: { src: '#e59a2c', name: '瞳色' }, lip: { src: '#d98a80', name: '唇色' }, shadow: { src: '#f3a28e', name: '眼影' },
};
/** 色組 → 依序的 slot（或固定色 '#hex'） */
/** 衍生色鍵：介面不出現，顏色由其他 slot 推得（淺青布＝青色往主布靠；主布很深時往淺灰靠） */
const DERIVED = { _tealL: { src: PAL.tealLight, from: ['a_teal', 'a_main'], make(cur, out) { const m = cur.a_main, l = m.r * .3 + m.g * .59 + m.b * .11, mix = (a, b) => a.clone().convertLinearToSRGB().lerp(b.clone().convertLinearToSRGB(), 0.45), d = mix(new GX.Color(SLOTS.a_teal.src), new GX.Color(SLOTS.a_main.src)), o = new GX.Color(PAL.tealLight).convertLinearToSRGB().sub(d), t = mix(cur.a_teal, l < 0.18 ? new GX.Color('#9aa0ae') : m); const c = (x) => Math.min(1, Math.max(0, x)); return out.setRGB(c(t.r + o.r), c(t.g + o.g), c(t.b + o.b)).convertSRGBToLinear(); } } };
const srcOf = (k) => (k[0] === '#' ? k : (SLOTS[k] || DERIVED[k]).src);
const GROUPS = {
  skin: ['skin'], hair: ['hair', 'hairTip'], gold: ['gold'], jade: ['jade'], silver: ['silver'], hairband: ['hairband', 'gold'],
  A: ['a_main', 'a_teal', '_tealL', 'a_navy', 'gold'],
  B: ['b_main', 'b_sash'], Bveil: ['b_veil', 'b_sash'], Bshoe: ['b_shoe'],
  M: ['iron', 'leather', 'gold'],
  line: ['brow', '#381d24', '#84402f', '#b9796c', '#8f5148', '#a2544d'],
};
/** 色盤：每位角色一份（顏色、材質快取、頭部朝向），同場多位角色互不影響。場景道具用預設的那一份 */
export function makeScope() {
  const cur = {}; for (const k in SLOTS) cur[k] = new GX.Color(SLOTS[k].src); for (const k in DERIVED) cur[k] = new GX.Color(DERIVED[k].src);
  return { cur, slot: 'body', groups: new Map(), listeners: [], materials: new Map(), outlines: new Map(), head: { uHeadF: { value: new GX.Vector3(0, 0, 1) }, uHeadR: { value: new GX.Vector3(1, 0, 0) }, uHeadC: { value: new GX.Vector3(0, 1.58, 0) }, uLkFringe: { value: fringeTex() } } };
}
let S = makeScope();
export const scope = () => S;
/** 以指定色盤「同步」執行 fn；期間建立的材質都歸該色盤 */
export function inScope(s, fn) { const p = S; S = s; try { return fn(); } finally { S = p; } }
/** 換上色盤並回傳原本那一份；分段建立部位時用，做完要還回去 */
export function useScope(s) { const p = S; S = s; return p; }
export function tintGroup(name) {
  const { groups, cur } = S; if (groups.has(name)) return groups.get(name); const ks = GROUPS[name]; if (!ks) throw new Error('unknown tint group ' + name);
  const src = ks.map((k) => new GX.Color(srcOf(k))), dst = ks.map((k) => (k[0] === '#' ? new GX.Color(k) : cur[k]));
  const g = { name, n: ks.length, slots: ks, uniforms: { uKs: { value: src }, uKt: { value: dst } } }; groups.set(name, g); return g;
}
export const color = (slot) => S.cur[slot];
/** 換色；hex=null 還原。立刻生效，不需重建 */
export function setColor(slot, hex) { const c = S.cur[slot]; if (!c) return false; c.set(hex || SLOTS[slot].src); for (const k in DERIVED) if (DERIVED[k].from.includes(slot)) DERIVED[k].make(S.cur, S.cur[k]); for (const f of S.listeners) f(slot, c, !hex); return true; }
/** fn(slot, GX.Color, isDefault)；註冊時會先以現況呼叫一次。owner 為材質時，材質釋放就一併取消；否則跟著建立時的部位 slot */
export function onTint(fn, owner = null) { fn.slot = S.slot; fn.owner = owner; S.listeners.push(fn); for (const k in SLOTS) fn(k, S.cur[k], S.cur[k].getHexString() === new GX.Color(SLOTS[k].src).getHexString()); }

/** 亮度取自原圖、色相取自目標色：選什麼顏色就是什麼顏色，不會因逐通道相乘而變成螢光色。
 *  目標＝來源時完全還原原圖；膚色保留逐通道倍率（腮紅與血色要留著） */
export const TINT_GLSL = (n, name) => /* glsl */`
uniform vec3 uKs[${n}], uKt[${n}];
vec3 tint(vec3 c){
  vec3 g = sqrt(max(c, 0.)), a = vec3(0.), b = vec3(0.); float s = 0.;
  for (int i = 0; i < ${n}; i++) { vec3 d = g - sqrt(uKs[i]); float w = 1./(dot(d,d) + .0012); w *= w; a += w*uKt[i]; b += w*uKs[i]; s += w; }
  ${name === 'skin' || name === 'line' ? 'return c * a / max(b, vec3(1e-4));' : `a /= s; b /= s; const vec3 Y = vec3(.2126,.7152,.0722); float k = dot(c,Y)/max(dot(b,Y),1e-4); vec3 q = sqrt(a) - sqrt(b);
  return max(a*k + (c - b*k)*exp(-dot(q,q)*22.), 0.);`}
}`;
/** 描邊跟著主色走：主色變深時描邊也變深，避免淺邊包深衣 */
export function lineTint(group, base, out) {
  const s = group.uniforms.uKs.value[0], t = group.uniforms.uKt.value[0], f = (a, b) => Math.pow(Math.min(b / Math.max(a, 1e-3), 1.6), 0.75);
  return out.setRGB(base.r * f(s.r, t.r), base.g * f(s.g, t.g), base.b * f(s.b, t.b));
}
