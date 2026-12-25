# 物品圖像 `XX.itemIcons`

道具與材料的圖像，全部以 Canvas2D 程式繪製，沒有外部或點陣資產。裝備圖像見 [gearicons.md](gearicons.md)。

| 檔案 | 內容 |
|---|---|
| `src/xx/86-a-item-icons.js` | 登錄、算繪、收尾、快取、`tag` 延遲填圖，以及共用畫具 kit |
| `src/xx/86-a2-icons-base.js` | 丹藥、破境丹、天材地寶、用品、靈草靈果、作物、種子（77 種），以及未定義物品的通用畫法 |
| `src/xx/86-b-icons-mat.js` | 其餘材料：礦石、靈石、獸材、精魄、靈液、符陣、古錢、鑽具，以及妖核四階 `yh_core_0`～`yh_core_3`（備用，尚無呼叫者） |
| `src/xx/86-c-icons-quest.js` | 任務物品、貨幣 `ui_coin` `ui_stone`、道具頁分類圖示 `ui_*` |
| `src/xx/86-e-icons-beasts.js` | 青州新獸材料：霧隱鶴羽 `craneFeather`、負碑龜甲 `turtlePlate` |
| `src/xx/86-f-icons-remnant.js` | 青州築基材料：噬靈鱗粉 `mothDust`、雷紋鹿角 `thunderAntler`、紫霄麟甲 `qilinScale`、古劍殘片 `swordRelic`、血河令 `bloodSigil` |
| `tools/icons.mjs` | 總覽圖工具，不需建置、不需開遊戲 |
| `tools/icons-items.json` | 物品名稱表（工具用）；新加的物品另由工具直接讀 `src/xx` 補上 |

## 1. API

```js
XX.itemIcons.def(id | [ids], painter, opts)  // painter(g, kit, o)；同一 id 再 def 會覆蓋並清快取
XX.itemIcons.has(id)            // 是否有專屬畫法（沒有時仍畫得出通用圖）
XX.itemIcons.canvas(id, px)     // 完成的 canvas（共用，勿在上面作畫）；px 進位到 48/64/96/128/192/256/384/512
XX.itemIcons.url(id, px)        // data URL（編碼較慢，僅在需要 CSS 背景時使用）
XX.itemIcons.tag(id, cssPx)     // HTML 字串 <canvas class="xx-ii">，已按 devicePixelRatio（上限 2）取解析度
XX.itemIcons.grade(id)          // 1 凡 2 靈 3 玄 4 地 5 天
XX.itemIcons.fill()             // 很晚才插入 tag 時，手動再掃一次
```

- 介面用法：`el.innerHTML = I.tag(id, 56)`。同一段程式插入即可；已快取的圖在下一次繪製前填好（不閃），新的圖每幀約 5 ms 逐一補上，每幀至少一張。
- 快取上限 14 MB，最久未用者先丟；`url` 另存 80 筆。
- `XX.itemIcons.stats()`：`{ n, bytes, cap }`，測試用。
- `grade` 順序：`opts.grade` → `XX.DB.pill`、`XX.DB.treasures` 的 `rarity`（名稱相符時）→ 檔內 `GR` 表 → 說明文字的「天／地／玄／靈品」→ 售價。

`opts`：`fit`（以中心縮放，超框時用）、`dx` `dy`（位移）、`grade`、`outline: 0`（不加外框）、`seed`（指定亂數種子）。其餘欄位原樣傳給 painter 的 `o`，另有 `o.id` `o.name` `o.kind`。

## 2. 畫法

設計框 100×100，主體約占 8–92，光從左上。`g` 已縮放好，直接用框內座標。

收尾由引擎統一處理，**painter 不要自己做**：顏料斑紋、左上暖光與右下冷影、整個輪廓的深墨外框、接觸陰影。
因此光暈、火星、煙要用 `K.glow`、`K.spark`、`K.motes`、`K.smoke`（或 `K.back(fn)`、`K.front(fn)`），它們畫在外框之後，不會被描黑邊。

亂數只用 `K.R()`（0–1）或 `K.rr(a, b)`，每個 id 固定，不要用 `Math.random`。

### 範例

```js
// 86-b-icons-mat.js — 物品圖像（二）：礦石、獸材、精魄 …
const XX = window.XX; if (!XX || !XX.itemIcons) return;
const def = XX.itemIcons.def;

// 赤銅炎晶石：岩座上三支赤晶
def('tr_22', (g, K) => {
  K.shadow(50, 87, 38, 7);                                   // x, y, 半寬, 半高
  K.glow(50, 46, 42, '#ff7a3a', .5);                         // 背後光暈
  K.solid(K.P('M12 76 L22 58 L46 52 L74 56 L90 74 L76 88 L30 90Z'), '#6d5048', { mat: 'stone', bevel: 7 });
  K.gem([[42, 76], [40, 30], [52, 10], [64, 32], [62, 76]], '#d8401c', { table: .3, glow: '#ffc060' });
  K.gem([[60, 76], [66, 50], [80, 38], [84, 60], [74, 78]], '#c8321a', { table: .15 });
  K.beam(K.P('M20 70 L32 74 L44 82'), '#ff7a24', 1);         // 發光裂紋
  K.spark(48, 26, 7, '#ffe0b0');
});

// 同一結構、不同細節：用 opts 傳參數，形狀也要變，不能只換色
const essence = (g, K, o) => { K.glow(50, 50, 44, o.c, .6); o.core(g, K); K.motes(6, o.c, 14, 12, 86, 88); };
def('mt_jp_fire', essence, { c: '#f0601e', core: (g, K) => K.flame(50, 82, 44, 70, '#f0601e') });
def('mt_jp_ice', essence, { c: '#9fdcf4', core: (g, K) => K.gem([[50, 10], [66, 34], [60, 84], [40, 84], [34, 34]], '#8fd2ee', { table: .3 }) });
```

## 3. kit 一覽

**顏色**（一律 `#rrggbb`）：`K.lit(c, t)` 向暖光提亮、`K.shade(c, t)` 向冷墨壓暗、`K.mix(a, b, t)`、`K.sat(c, k)`、`K.al(c, a)` 轉成帶透明度的填色（結果不能再給 `lit`、`solid` 等）。

**路徑**（回傳 Path2D，帶 `.b = [x0, y0, x1, y1]`，`solid` 等需要它）：`K.P('M…Z')` 只收絕對座標 M L C Q S T Z、`K.poly(pts, open)`、`K.blob(pts, open)` 平滑曲線、`K.ell(x, y, rx, ry, 角度)`、`K.rrect(x, y, w, h, r)`、`K.curve(pts, n)` 回傳點列。

**基本筆**：`K.fill(p, 填色)`、`K.line(p, 色, 寬)`、`K.clip(p, fn)`、`K.soft(x, y, r, 色, a, 壓扁)`、`K.at(x, y, 角度, 縮放, fn)`（光會跟著轉，角度宜小）、`K.lin(…)`、`K.rad(…)`、`K.bevel(p, c, 深)`。

| 畫具 | 用途與主要選項 |
|---|---|
| `solid(p, c, o)` | 有體積的面。`mat`: metal jade wood（`vert`）stone paper；`bevel` 厚度、`gloss`、`hi` `lo`、`line`（0 無內線）、`in: fn` 在面內畫紋樣（已裁切） |
| `ball(x, y, r, c, o)` | 丹、珠、果。`gloss`、`sss` 內透光色、`in: fn` |
| `gem(pts, c, o)` | 切面晶石，點順時針。`table` 0–1 頂面大小、`tx` `ty`、`glow` |
| `lathe(x, [[y, r]…], c, o)` | 直立迴轉體：瓶、葫蘆、杯、爐、筒。`mat: 'metal'`、`hard` 直線輪廓、`sq` 端面扁度、`in`、`path: 1` 只取路徑 |
| `glass(p, 液色, 液面 y, o)` | 玻璃瓶與液體，`p` 可用 `lathe(…, { path: 1 })` |
| `tube(pts, w0, w1, c, o)` | 漸細的莖、根、角、筋；`o.w(t)` 自訂粗細 |
| `rope(pts, w, c)`、`tassel(x, y, 長, 寬, c)` | 繩、流蘇 |
| `leaf(x, y, 角度, 長, 寬, c, o)` | 葉與瓣。角度自正上順時針。`prof`: lance ovate oval blade petal lotus spoon heart 或函式、`bend` 彎、`serr` 齒數、`lobe` 裂深、`vein` `vc` `va` 脈、`tip` `base` `edge` 色、`fold` 兩半明暗差（花瓣用 .5） |
| `bit(x, y, 角度, 長, 寬, c, o)` | 小葉、穀粒，沒有漸層，數十個也便宜 |
| `bloom(x, y, r, n, c, o)`、`lotus(x, y, 瓣長, c, o)` | 俯視花、側視蓮（`heart: fn` 畫在前後瓣之間、`open`） |
| `fur(p, c, o)`、`scales(b, 大小, c)`、`bone(x0, y0, x1, y1, 寬)` | 毛皮（`dir` 角度、`n` 根數）、鱗（放在 `in` 或 `clip` 內）、骨 |
| `folds([[x0, y0, cx, cy, x1, y1]…], c, w)`、`marks(x, y, w, h, 色, o)` | 布褶、似字非字的筆畫（`cols` `rows` `lw`） |
| `flame(x, y, w, h, c, o)`、`beam(p, c, w)`、`bolt(x0, y0, x1, y1, c, w, 振幅)` | 火（`lean`、`cool`）、發光線、電 |
| `cloud(x, y, 寬, c)`、`ring(x, y, rx, ry, 角度, w, c, 'back' 或 'front')` | 祥雲、環（先後兩半夾住主體） |
| `sub(id, x, y, 大小)` | 把另一件物品的圖縮小貼入（種子的標籤） |
| `shadow(x, y, rx, ry, a)` | 改接觸陰影；不帶參數＝關閉 |

## 4. 檢查與要求

```
node tools/icons.mjs                               # 全部 → .shots/icons.png
node tools/icons.mjs --only '^tr_2' --big 192 --cols 6 --out x.png
node tools/icons.mjs --all --bg paper --time       # 含通用圖、紙底、耗時與未畫清單
```

- 以 56 px 那格為準：輪廓要認得出、與同類分得開。大圖好看但小圖糊成一團就要重畫。
- 不是平面符號，也不是圓球加字；避免一律「圓球＋渦紋」，先想這件東西的樣子（容器、斷面、姿態）。
- 128 px 目標 2–4 ms。貴的是 `solid`（約 .3–.5 ms）、大的 `soft` 與 `leaf`（約 .2 ms）；超過二十片的小物用 `bit`。
- 畫到框外會被裁，用 `opts.fit` 收回。
