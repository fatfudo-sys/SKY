// 男性的頭：臉型規格來自體格（forms/face_men.js）。
import { buildHead } from './head_kit.js';
export const build = (ctx) => buildHead(ctx, ctx.form.face);
