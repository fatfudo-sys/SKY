// 衣櫥目錄：部位檔、髮型、服裝、預設造型。新增一套＝加一個部位檔並在此登記。
import { SLOTS } from './tint.js';
import { BODY, HANDLES } from './shape.js';
import { EYES, FACES, MOUTHS } from './faces.js';
import { FORMS, faceKey, buildKey, FACE_KEYS } from '../forms/index.js';
import { PEOPLE_LOAD } from '../forms/people.js';

export const LOAD = {
  head: () => import('../parts/head.js'), arms: () => import('../parts/arms.js'),
  hair: () => import('../parts/hair.js'), hair_moon: () => import('../parts/hair_moon.js'), hair_tail: () => import('../parts/hair_tail.js'), hair_loops: () => import('../parts/hair_loops.js'),
  torso: () => import('../parts/torso.js'), skirt: () => import('../parts/skirt.js'), legs: () => import('../parts/legs.js'), accessories: () => import('../parts/accessories.js'),
  veil_top: () => import('../parts/veil_top.js'), veil_skirt: () => import('../parts/veil_skirt.js'), mannequin: () => import('../parts/mannequin.js'),
  // 其他體格（forms/）。漣月用不到，不會載入
  head_men: () => import('../parts/head_men.js'), beard_kit: () => import('../parts/beard_kit.js'), hands_kit: () => import('../parts/hands_kit.js'), hair_men: () => import('../parts/hair_men.js'), hair_plain: () => import('../parts/hair_plain.js'),
  robe_xingbiao: () => import('../parts/robe_xingbiao.js'),
  robe_shilin: () => import('../parts/robe_shilin.js'), robe_liuyun: () => import('../parts/robe_liuyun.js'),
  robe_women: () => import('../parts/robe_women.js'), robe_gents: () => import('../parts/robe_gents.js'), // 衣裝模板（outfit_table.js）
  hair_set: () => import('../parts/hair_set.js'), hair_child: () => import('../parts/hair_child.js'), robe_child: () => import('../parts/robe_child.js'), // 幼年
  ...PEOPLE_LOAD,
};
export const BODY_PARTS = ['head', 'arms:hands'];
export const OUTFITS = {
  shuangyue: { name: '霜月羽衣', parts: ['torso', 'skirt', 'arms', 'legs', 'accessories:outfit'], slots: ['a_main', 'a_teal', 'a_navy', 'gold', 'jade'] },
  susha: { name: '素紗仙裙', parts: ['veil_top', 'veil_skirt'], slots: ['b_veil', 'b_main', 'b_sash', 'b_shoe'] },
};
export const HAIRS = {
  yunfeng: { name: '雲鳳垂鬟', parts: ['hair', 'accessories:hair'], slots: ['gold', 'jade'] },
  moon: { name: '月簪半挽', parts: ['hair_moon'], slots: ['silver'] },
  tail: { name: '束冠高馬尾', parts: ['hair_tail'], slots: ['gold', 'hairband'] },
  loops: { name: '飛仙雙鬟', parts: ['hair_loops'], slots: ['silver', 'hairband'] },
};
export const DEFAULT_LOOK = { outfit: 'shuangyue', hair: 'yunfeng', colors: {}, body: {}, face: { eye: 'apricot', pts: {} } };
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), num = (v, a, b) => (Number.isFinite(+v) && v !== '' && typeof v !== 'boolean' ? Math.min(b, Math.max(a, +v)) : undefined);
/** 清理外來造型（存檔、造型碼、伺服器資料）：只留合法欄位與範圍，其餘略過；null 原樣保留（表示還原） */
export function cleanLook(b, form) {
  const o = {}, obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), pick = (src, ok) => { const r = {}; for (const [k, v] of Object.entries(obj(src))) { const w = v === null ? null : ok(k, v); if (w !== undefined) r[k] = w; } return r; }; b = obj(b);
  const F = form || (has(FORMS, b.form) ? FORMS[b.form] : null); if (F) o.form = F.id; // 體格：沒有這一欄就是漣月；髮型、服裝、體型滑桿以該體格的清單為準
  if (has(F ? F.outfits : OUTFITS, b.outfit)) o.outfit = b.outfit; if (has(F ? F.hairs : HAIRS, b.hair)) o.hair = b.hair;
  if ('colors' in b) o.colors = b.colors === null ? null : pick(b.colors, (k, v) => (has(SLOTS, k) && !(F?.stage === 'child' && (k === 'lip' || k === 'shadow')) /* 孩子不上妝 */ && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined));
  if ('body' in b) o.body = b.body === null ? null : pick(b.body, (k, v) => ((F ? F.sliders.includes(k) : has(BODY, k)) ? num(v, -1, 1) : undefined));
  if (F && buildKey(F, b.build)) o.build = b.build; // 身型：和 form 一樣只在建立時決定
  if ('face' in b) o.face = b.face === null ? null : pick(b.face, (k, v) => (k === 'eye' ? (has(EYES, v) ? v : undefined) : k === 'shape' ? (has(FACES, v) ? v : undefined) : k === 'mouth' ? (has(MOUTHS, v) ? v : undefined) : FACE_KEYS.includes(k) ? faceKey(F, k, v) : has(RANGE, k) ? num(v, -RANGE[k], RANGE[k]) : k === 'pts' ? pick(v, (h, q) => { if (!has(HANDLES, h) || !Array.isArray(q)) return; const m = HANDLES[h].max, r = [0, 1, 2].map((i) => num(q[i] ?? 0, -m, m)); return r.includes(undefined) ? undefined : r; }) : undefined));
  return o;
}
/** 臉部滑桿範圍 */
export const RANGE = { eyeSize: 0.14, eyeTilt: 8, iris: 0.2, mouthSize: 0.25 };
/** 合併造型：未知欄位與不合法的值會被忽略；colors/body/face 逐項合併，值為 null 表示還原 */
export function mergeLook(a, b) {
  const F = has(FORMS, b?.form) ? FORMS[b.form] : has(FORMS, a.form) ? FORMS[a.form] : null; if (F && a.form !== F.id) a = F.look; // 換體格＝從該體格的預設造型開始
  b = cleanLook(b, F); const o = { outfit: b.outfit || a.outfit, hair: b.hair || a.hair }, mix = (x = {}, y = {}) => { const r = { ...x }; for (const [k, v] of Object.entries(y || {})) { if (v === null) delete r[k]; else r[k] = v; } return r; };
  o.colors = b.colors === null ? {} : mix(a.colors, b.colors); o.body = b.body === null ? {} : mix(a.body, b.body);
  o.face = b.face === null ? { eye: 'apricot', pts: {}, ...Object.fromEntries(FACE_KEYS.filter((k) => a.face?.[k]).map((k) => [k, a.face[k]])) } : { ...mix(a.face, b.face), pts: b.face?.pts === null ? {} : mix(a.face?.pts, b.face?.pts) }; o.face.eye ||= 'apricot'; if (F) o.form = F.id; if (F && (b.build || a.build)) o.build = b.build || a.build; return o;
}
