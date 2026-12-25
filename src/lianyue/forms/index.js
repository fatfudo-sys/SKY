// 體格目錄。漣月不在這裡：look 沒有 form 就代表她。
import { createForm } from '../core/form.js';
import { MOVES_M, MOVES_C } from '../anim/clips_forms.js';
import { FACE_TYPES, BROW_EYES, faceOf } from './face_presets.js';
import * as male from './male.js';
import * as child from './child.js';
/** { 名稱: 體格 }。用到時才計算（只玩漣月的人不付任何代價） */
export const FORMS = {};
const DEFS = {}, made = new Map(), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
for (const d0 of [male.mYouth, male.mAdult, child.mChild, child.fChild]) { const d = DEFS[d0.id] = { ...d0, clips: { ...(d0.stage === 'child' ? MOVES_C : d0.sex === 'm' ? MOVES_M : {}), ...d0.clips } }; let f = null; Object.defineProperty(FORMS, d.id, { enumerable: true, get: () => (f ||= createForm(d)) }); }
export { FACE_TYPES, BROW_EYES };
/** 臉型、眉眼只有成年與青年的男性底稿能換；不適用時回傳 undefined */
export const faceKey = (form, k, v) => (form && form.sex === 'm' && form.stage !== 'child' && own(k === 'type' ? FACE_TYPES : BROW_EYES, v) ? v : undefined);
/** 依造型取得體格：指定了臉型或眉眼時，做一份只有臉不同的體格（同樣的組合只算一次） */
export function formOf(look) {
  const F = own(FORMS, look?.form) ? FORMS[look.form] : null, t = faceKey(F, 'type', look?.face?.type), b = faceKey(F, 'brows', look?.face?.brows); if (!F || (!t && !b)) return F;
  const key = [F.id, t, b].join('|'); if (!made.has(key)) made.set(key, createForm({ ...DEFS[F.id], face: faceOf(DEFS[F.id].face, t, b) })); return made.get(key);
}
