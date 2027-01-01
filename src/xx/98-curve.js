// 98-curve.js — 平衡總表：任何內容只要填戰力 P 和大約幾分鐘，其餘照這張表算。說明 docs/modules/balance-tool.md
//   目前只供查詢：遊戲裡還沒有任何地方用它，改這裡不會改變玩起來的感覺。檢查工具 tools/balance.mjs 會核對它和現有公式一致的部分。
(() => {
'use strict';
const XX = window.XX; if (!XX) return;
const at = (L, p) => { if (p <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (p <= L[i][0]) { const a = L[i - 1], b = L[i]; return a[1] + (b[1] - a[1]) * (p - a[0]) / (b[0] - a[0]); } return L[L.length - 1][1]; };
const HP = [[1, 1], [4, 2.5], [9, 3], [14, 3.5], [20, 5.5], [25, 8.5], [30, 11], [36, 11], [42, 9.5], [50, 11]], ATK = [[4, 1], [9, 1.4], [14, 2], [20, 1.8], [24, 2.4], [30, 2.8], [42, 1.9], [56, 1.6]];
const xp = P => 10 * Math.pow(Math.max(1, P), 1.5), stone = P => 9 + 3.2 * P;
XX.curve = Object.freeze({
  xp,                                                 // 一隻同級小怪的修為
  stone,                                              // 一分鐘的標準靈石
  absorb: P => 2 * (2 + .7 * P),                      // 吸納一次的價錢
  hp: P => at(HP, P), atk: P => at(ATK, P),           // 小怪血量、攻擊乘上的成長倍率（第 3 批）
  quest: (P, min) => ({ xp: min * 2 * xp(P), stone: min * .8 * stone(P) }),
  share: Object.freeze({ daily: 1.2, repeat: [.25, .6], idle: .15, gather: [.5, .7], craft: [.6, .9] }),      // 和打怪收入比
  boss: Object.freeze({ 40: 20, 60: 30, 120: 60 }),   // 打幾秒 → 小怪血量的幾倍
  sell: .8                                            // 收購價不超過最低買價的幾成
});
})();
