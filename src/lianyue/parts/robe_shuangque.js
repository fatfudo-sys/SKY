// 霜闕銀袍：宗門長輩與道侶穿的正裝。裁剪與曉川衣同源，霜白漸入銀藍，滿月、流雲與雙鶴用銀線繡，
// 兩肩雲肩、寬袖更長，背後披一層及踝薄紗。金屬件走 silver 色槽。
import { build as robe } from './robe_xiaochuan.js';
export const build = (ctx) => robe(ctx, { id: 'sq', sn: true });
