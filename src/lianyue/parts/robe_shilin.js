// 獅麟戰鎧：布料層（robe_wuxiu.js）加全副甲件（armor_kit.js）。兩邊各自由身體量出尺寸，這裡只決定先後與彼此讓開的距離。
import { cloth } from './robe_wuxiu.js';
import { makeArmor } from './armor_kit.js';

export async function build(ctx) {
  const K = await cloth(ctx), A = await makeArmor(ctx, K.T);
  for (const k of ['pauldrons', 'breast', 'girdle', 'vambraces', 'tassets', 'greaves']) { await A[k](); await ctx.rest(); }
}
