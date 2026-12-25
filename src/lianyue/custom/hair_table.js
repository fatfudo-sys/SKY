// 髮型模板的資料表：前髮、後髮分開選。代號一經釋出不再改名；造型裡存的是「後髮.前髮」（look.hair = 'b_topknot.f_mid'）。
// 只有這裡列出的搭配合法：不好看或會穿插的組合不寫進 fronts。畫法在 parts/hair_set.js。
//   who：m 男・成人、f 女・成人、c 幼年、e 長者。slots：飾物可染的色槽（髮色、髮尾、眉色一律可染）。
// hairline：這款前髮把髮際往上移多少（公尺）；頭皮的畫線由 character.js 一起移
export const FRONTS = {
  f_mid: { name: '中分垂鬢' }, f_side: { name: '側分長瀏海' }, f_messy: { name: '碎髮' }, f_swept: { name: '全攏' }, f_single: { name: '單縷' },
  f_blunt: { name: '齊眉' }, f_eight: { name: '八字' }, f_sweep: { name: '側掠' }, f_tendril: { name: '雙鬢長縷' }, f_high: { name: '高髮際', hairline: { up: 0.0130, temple: 0.0060, peak: 0.35 } },
};
const M = ['f_mid', 'f_side', 'f_messy', 'f_swept', 'f_single'], W = ['f_mid', 'f_blunt', 'f_eight', 'f_sweep', 'f_tendril'], C = ['f_blunt', 'f_messy', 'f_eight'], E = ['f_high', 'f_swept', 'f_tendril'];
export const BACKS = {
  b_tail: { name: '高馬尾', who: 'm', slots: ['silver', 'jade', 'hairband', 'gold'], fronts: M },
  b_half: { name: '半束小冠', who: 'm', slots: ['silver', 'jade'], fronts: M },
  b_topknot: { name: '全髻木簪', who: 'm', slots: ['hairband', 'leather'], fronts: M },
  b_low: { name: '低束長髮', who: 'm', slots: ['hairband', 'gold'], fronts: M },
  b_loose: { name: '披散', who: 'm', slots: [], fronts: M },
  b_crop: { name: '短髮', who: 'm', slots: [], fronts: M },
  b_braid: { name: '單側長辮', who: 'm', slots: ['hairband', 'gold'], fronts: M },
  b_chignon: { name: '低垂髻', who: 'f', slots: ['hairband', 'gold'], fronts: W },
  b_rings: { name: '雙環髻', who: 'f', slots: ['hairband', 'gold'], fronts: W },
  b_plait: { name: '側長辮', who: 'f', slots: ['hairband', 'gold'], fronts: W },
  b_pinned: { name: '半披挽簪', who: 'f', slots: ['hairband', 'gold', 'jade'], fronts: W },
  b_tower: { name: '高髻', who: 'f', slots: ['hairband', 'gold', 'jade'], fronts: W },
  b_bob: { name: '齊耳短髮', who: 'f', slots: ['hairband', 'gold'], fronts: ['f_mid', 'f_blunt', 'f_eight', 'f_sweep', 'f_side'] },
  b_long: { name: '長直', who: 'f', slots: ['hairband', 'gold'], fronts: W },
  b_buns: { name: '雙丫髻', who: 'c', slots: ['hairband', 'gold'], fronts: C },
  b_sprout: { name: '沖天小髻', who: 'c', slots: ['hairband', 'gold'], fronts: C },
  b_tuft: { name: '短束髮', who: 'c', slots: ['hairband', 'gold'], fronts: C },
  b_plaits: { name: '小雙辮', who: 'c', slots: ['hairband', 'gold'], fronts: C },
  b_oldbun: { name: '鬆髻', who: 'e', slots: ['hairband', 'leather'], fronts: E },
  b_sparse: { name: '稀長白髮', who: 'e', slots: ['hairband', 'gold'], fronts: E },
};
export const hairId = (back, front) => `${back}.${front}`;
/** 'b_xxx.f_yyy' → { back, front }；不是搭配代號時回傳 null */
export const hairParts = (id) => { const [back, front] = String(id).split('.'); return Object.hasOwn(BACKS, back) && BACKS[back].fronts.includes(front) ? { back, front } : null; };
/** 體格 → 對象代號 */
export const hairWho = (F) => (F.stage === 'child' ? 'c' : F.stage === 'elder' ? 'e' : F.sex);
/** 給創角頁列表用：[{ id, name, slots, fronts: [{ id, name, hair }] }] */
export const hairChoices = (F) => Object.entries(BACKS).filter(([, b]) => b.who === hairWho(F)).map(([id, b]) => ({ id, name: b.name, slots: b.slots, fronts: b.fronts.map((f) => ({ id: f, name: FRONTS[f].name, hair: hairId(id, f) })) }));
/** 把搭配加進體格的 hairs。設成不可列舉：認得、選得到、存得進去，但逐款列出整款髮型的舊程式不會被幾十種搭配淹沒 */
export function withHairSets(F) {
  const o = { ...F.hairs }; for (const b of hairChoices(F)) for (const f of b.fronts) if (!Object.hasOwn(o, f.hair)) Object.defineProperty(o, f.hair, { value: { name: `${b.name}・${f.name}`, parts: [`hair_set:${f.hair}`], slots: b.slots, hairline: FRONTS[f.id].hairline } });
  return o;
}
