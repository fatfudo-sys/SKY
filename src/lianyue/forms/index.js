// 體格目錄。漣月不在這裡：look 沒有 form 就代表她。
import { createForm } from '../core/form.js';
import * as male from './male.js';
/** { 名稱: 體格 }。用到時才計算（只玩漣月的人不付任何代價） */
export const FORMS = {};
for (const d of [male.mYouth, male.mAdult]) { let f = null; Object.defineProperty(FORMS, d.id, { enumerable: true, get: () => (f ||= createForm(d)) }); }
