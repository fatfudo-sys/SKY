// 體格目錄。漣月不在這裡：look 沒有 form 就代表她。
import { createForm } from '../core/form.js';
import { MOVES_M, MOVES_C, MOVES_W, MOVES_E } from '../anim/clips_forms.js';
import { FACES_M } from './face_presets.js';
import { FACES_F } from './face_women.js';
import { FACES_E } from './face_elder.js';
import { FACES_C } from './face_child.js';
import { PARTS, SKINS, markList } from './features.js';
import { BUILDS, applyBuild } from './builds.js';
import { withHairSets } from '../custom/hair_table.js';
import { withOutfits } from '../custom/outfit_table.js';
import { PEOPLE, personDef } from './people.js';
import * as male from './male.js';
import * as child from './child.js';
import * as female from './female.js';
import * as elder from './elder.js';
/** { 名稱: 體格 }。用到時才計算（只玩漣月的人不付任何代價） */
export const FORMS = {};
const DEFS = {}, made = new Map(), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
for (const d0 of [male.mYouth, male.mAdult, child.mChild, child.fChild, female.fYouth, female.fAdult, elder.mElder, elder.fElder]) { const d = DEFS[d0.id] = { ...d0, hairs: withHairSets(d0), outfits: withOutfits(d0), clips: { ...(d0.stage === 'child' ? MOVES_C : d0.stage === 'elder' ? MOVES_E : d0.sex === 'm' ? MOVES_M : MOVES_W), ...d0.clips } }; let f = null; Object.defineProperty(FORMS, d.id, { enumerable: true, get: () => (f ||= createForm(d)) }); }
for (const id in PEOPLE) { let f = null; Object.defineProperty(FORMS, 'p_' + id, { enumerable: false, get: () => (f ||= createForm(personDef(id, PEOPLE[id], DEFS[PEOPLE[id].base]))) }); } // 有名有姓的人物：認得，但不列舉
export { PEOPLE };
/** 全部臉型（代號不重複）：男 m_、女 f_、幼年 c_、長者 e_ */
export const FACES = { ...FACES_M, ...FACES_F, ...FACES_C, ...FACES_E };
export { FACES_M, FACES_F, FACES_C, FACES_E, PARTS, SKINS, BUILDS };
const whoOf = (form) => (form.stage === 'child' ? 'c' : form.stage === 'elder' ? 'e' : form.sex);
/** 表裡這一筆這個體格能不能用（who：'f' 女、'm' 男、'e' 長者、'c' 幼年；at：限定階段） */
export const fits = (form, e) => !!e && !!form && e.who.includes(whoOf(form)) && (!e.at || e.at.includes(form.stage));
/** 臉的模板代號：type 臉型，其餘是單項五官、鬍、記號、年紀線。不適用時回傳 undefined。鬍只給成年男性與男長者 */
export const faceKey = (form, k, v) => { if (!form) return; if (k === 'mark') return markList(v, (e) => fits(form, e))?.join('+'); if (k === 'beard' && (form.sex !== 'm' || !/adult|elder/.test(form.stage))) return; const T = k === 'type' ? FACES : PARTS[k]; return T && own(T, v) && fits(form, T[v]) ? v : undefined; };
export const FACE_KEYS = ['type', 'lids', 'brow', 'nose', 'lips', 'beard', 'mark', 'age'];
/** 給創角頁列表：{ builds, types, lids, brow, nose, lips, beard, mark, age, skins }，每一項是 [{ id, name, … }]，已依體格篩好；空陣列＝這個體格沒有這一項 */
export const faceChoices = (form) => { const L = (T, k) => Object.entries(T).filter(([id, e]) => (k ? faceKey(form, k, id) === id : fits(form, e))).map(([id, e]) => ({ id, name: e.name, ...(e.hex && { hex: e.hex }) })); return { builds: L(BUILDS), types: L(FACES, 'type'), ...Object.fromEntries(Object.keys(PARTS).map((k) => [k, L(PARTS[k], k)])), skins: L(SKINS) }; };
/** 身型代號 */
export const buildKey = (form, v) => (own(BUILDS, v) && fits(form, BUILDS[v]) ? v : undefined);
/** 依造型取得體格：指定了臉、五官或身型時，做一份不同的體格（同樣的組合只算一次） */
export function formOf(look) {
  const F = own(FORMS, look?.form) ? FORMS[look.form] : null; if (!F || F.person) return F; const sel = Object.fromEntries(FACE_KEYS.map((k) => [k, faceKey(F, k, look.face?.[k])]).filter((e) => e[1])), b = buildKey(F, look.build); if (!b && !Object.keys(sel).length) return F;
  const key = JSON.stringify([F.id, sel, b]), d0 = DEFS[F.id], ir = FACES[sel.type]?.iris, d = ir ? { ...d0, colors: { ...d0.colors, iris: ir } } : d0; /* 臉型自帶瞳色 */ if (!made.has(key)) made.set(key, createForm({ ...(b ? applyBuild(d, BUILDS[b]) : d), face: () => d.face(sel) })); return made.get(key);
}
