// 86-b-icons-pages.js — 丹方殘頁、器譜殘頁的小圖（畫法見 docs/modules/icons.md）
const XX = window.XX; if (!XX || !XX.itemIcons) return;
const def = XX.itemIcons.def;
const leaf = (K, ink, seal) => {                     // 一頁舊紙：右下角燒去一塊，幾行小字，一方小印
  K.shadow(50, 91, 32, 5); K.solid(K.P('M27 16 L80 9 L85 50 L72 60 L76 70 L60 74 L56 84 L34 88Z'), '#c8ae7c', { mat: 'paper', bevel: 2 });
  K.solid(K.P('M20 13 L73 9 L77 50 L66 57 L69 66 L54 70 L51 82 L24 86Z'), '#ecdcb4', { mat: 'paper', bevel: 3, in() { for (const q of [[75, 56, 13], [66, 70, 13], [52, 82, 12]]) { K.soft(q[0], q[1], q[2], '#7a3c14', .8); K.soft(q[0] + 2, q[1] + 2, q[2] * .6, '#1c0c06', .9); } } });
  K.marks(58, 17, 11, 32, ink, { rows: 4, lw: 1.7 }); K.solid(K.rrect(25, 68, 12, 12, 1.5), seal, { bevel: 1 }); K.marks(26.5, 69.5, 9, 9, '#f8e0c8', { cols: 2, rows: 2, lw: 1 });
  K.spark(72, 60, 6, '#ffb060'); K.motes(4, '#ff9a50', 56, 56, 86, 84);
};
// 丹方殘頁：紙上畫著一只小丹爐與一味藥草
def('dan_page', (g, K) => {
  leaf(K, '#3a2c20', '#b83a24'); K.lathe(39, [[34, 5], [37, 9], [42, 13], [50, 14], [56, 9], [58, 11]], '#4a7a62', { hard: 1 }); K.line(K.P('M27 40 C22 34 26 30 29 34 M51 40 C56 34 52 30 49 34'), '#2c4c3c', 2); K.line(K.P('M31 58 L29 64 M47 58 L49 64 M39 58 L39 65'), '#2c4c3c', 2.4); K.soft(39, 27, 8, '#ffb060', .7); K.leaf(36, 31, -20, 11, 5, '#6aa850'); K.leaf(42, 31, 24, 11, 5, '#7cb85c');
}, { grade: 3 });
// 器譜殘頁：一柄劍的圖樣，旁邊拉著尺寸線
def('qi_page', (g, K) => {
  leaf(K, '#2c3038', '#34506c'); K.solid(K.P('M36 58 L37 26 L40 19 L43 26 L44 58Z'), '#8ca0b4', { mat: 'metal', bevel: 2 }); K.line(K.P('M40 24 L40 57'), '#4c5c70', 1); K.solid(K.rrect(31, 57, 18, 4.5, 2), '#b08a48', { mat: 'metal', bevel: 1 }); K.solid(K.rrect(37.6, 61, 4.8, 9, 2), '#5c3c28', { bevel: 1 }); K.line(K.P('M29 20 L29 57 M26.5 20 L31.5 20 M26.5 57 L31.5 57 M48 30 L53 30 M48 38 L53 38'), '#7a5a3c', 1.1);
}, { grade: 3 });
