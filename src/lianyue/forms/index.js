// 體格目錄。漣月不在這裡：look 沒有 form 就代表她。
import { createForm } from '../core/form.js';
import { MOVES_M, MOVES_C, MOVES_W } from '../anim/clips_forms.js';
import { FACE_TYPES, BROW_EYES, faceOf } from './face_presets.js';
import { FACES_F } from './face_women.js';
import { PARTS } from './features.js';
import { BUILDS, applyBuild } from './builds.js';
import { withHairSets } from '../custom/hair_table.js';
import { withOutfits } from '../custom/outfit_table.js';
import * as male from './male.js';
import * as child from './child.js';
import * as female from './female.js';
/** { 名稱: 體格 }。用到時才計算（只玩漣月的人不付任何代價） */
export const FORMS = {};
const DEFS = {}, made = new Map(), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
for (const d0 of [male.mYouth, male.mAdult, child.mChild, child.fChild, female.fYouth, female.fAdult]) { const d = DEFS[d0.id] = { ...d0, hairs: withHairSets(d0), outfits: withOutfits(d0), clips: { ...(d0.stage === 'child' ? MOVES_C : d0.sex === 'm' ? MOVES_M : MOVES_W), ...d0.clips } }; let f = null; Object.defineProperty(FORMS, d.id, { enumerable: true, get: () => (f ||= createForm(d)) }); }
export { FACE_TYPES, BROW_EYES, FACES_F, PARTS, BUILDS };
/** 表裡這一筆這個體格能不能用（who：'f' 女、'm' 男、'e' 長者；幼年一律不用成人的表） */
export const fits = (form, e) => !!e && !!form && form.stage !== 'child' && e.who.includes(form.stage === 'elder' ? 'e' : form.sex);
/** 臉的模板代號：type 臉型、brows 眉眼（男性底稿）、lids／brow／nose／lips 單項五官（目前女性）。不適用時回傳 undefined */
export const faceKey = (form, k, v) => { if (!form || form.stage === 'child') return; if (form.sex === 'm') return (k === 'type' ? own(FACE_TYPES, v) : k === 'brows' && own(BROW_EYES, v)) ? v : undefined; const T = k === 'type' ? FACES_F : PARTS[k]; return T && own(T, v) && fits(form, T[v]) ? v : undefined; };
export const FACE_KEYS = ['type', 'brows', 'lids', 'brow', 'nose', 'lips'];
/** 身型代號 */
export const buildKey = (form, v) => (own(BUILDS, v) && fits(form, BUILDS[v]) ? v : undefined);
/** 依造型取得體格：指定了臉、五官或身型時，做一份不同的體格（同樣的組合只算一次） */
export function formOf(look) {
  const F = own(FORMS, look?.form) ? FORMS[look.form] : null; if (!F) return F; const sel = Object.fromEntries(FACE_KEYS.map((k) => [k, faceKey(F, k, look.face?.[k])]).filter((e) => e[1])), b = buildKey(F, look.build); if (!b && !Object.keys(sel).length) return F;
  const key = JSON.stringify([F.id, sel, b]), d = DEFS[F.id]; if (!made.has(key)) made.set(key, createForm({ ...(b ? applyBuild(d, BUILDS[b]) : d), face: F.sex === 'm' ? faceOf(d.face, sel.type, sel.brows) : () => d.face(sel) })); return made.get(key);
}
