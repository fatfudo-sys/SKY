// src/xx/53-romance.js — 情緣的總閘。所有情緣入口（人緣冊的道侶頁、好感、贈禮、告白、結為道侶、雙修、護道、加成、對外介面、讀檔）都只問這一處：
//   XX.romance.ok(對象) ＝ 主角不是幼年，而且對象可以談情、在 20–30 歲、不是幼年。
// 名單與年紀只寫在這裡。沒有列在名單上的人（含日後才加的）一律不行；要加新對象，先在這裡寫明年紀。
const XX = window.XX; if (!XX) return;
const MIN_AGE = 20, MAX_AGE = 30;
const WHO = {
  bond: { name: '青梅竹馬', age: 20, love: true }, lin: { name: '林岫', age: 24, love: true }, su: { name: '蘇清荷', age: 23, love: true }, bai: { name: '白芷', age: 25, love: true },
  fang: { name: '方遠', age: 27, love: true }, lian: { name: '阿蓮', age: 24, love: true }, awu: { name: '阿武', age: 30, love: true },
  xiaoan: { name: '趙小安', age: 14, love: false }      // 同門師弟：永遠不是情緣對象
};
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const heroOk = () => !(XX.heroIsChild && XX.heroIsChild());
const targetOk = id => { const w = own(WHO, id) ? WHO[id] : null; return !!w && w.love === true && w.age >= MIN_AGE && w.age <= MAX_AGE && !w.child; };
/** 幼年的主角帶著情緣資料（雲端、匯入、改過的存檔）：整份搬到 kept 停用，不刪；沒有可停用的就原樣奉還。長大後從零開始 */
function park(o, live, blank) {
  if (heroOk() || !o || typeof o !== 'object' || !live(o)) return o;
  const n = blank(o); n.kept = o.kept || Object.assign({}, o); return n;
}
XX.romance = { MIN_AGE, MAX_AGE, who: WHO, heroOk, targetOk, ok: id => heroOk() && targetOk(id), park };
