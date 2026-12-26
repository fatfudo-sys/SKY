# 材料與丹藥的升品、升階（XX.fuse）

| 檔案 | 內容 |
|---|---|
| `92-e-0-fuse-data.js` | `XX.fuseData`：品階表、族類、最尋常的東西、不進不出的名單、65 方、靈石 |
| `92-e-fuse.js` | `XX.fuse`：試算、合成、照方自動合、配方簿、存檔。沒有畫面 |

裝備的三合一在 `93-d-gear-fuse.js`（gearfuse.md），畫面在 `93-f-fuse-ui.js`（fuseui.md）。測試 `node tools/test-fuse.mjs [次數]`，收益試算 `node tools/sim-fuse.mjs`，都不開瀏覽器。

## 規則

- **升品**：同一味三份同星（丹藥同紋）→ 一份高一星。材料走原本的 `XX.stars.combine` 規則與價錢；丹藥費 3／8／20 × 品階（1、2、4、7、12）靈石。
- **升階**：同一品階三份三星（三紋），種類不限 → 下一階一份，不會失敗。對上配方出配方的東西（多為一星／一紋），否則是該族最尋常的（零星）。費靈石：材料 8／25／70／200，丹藥 12／45／160／600。
- 兩個動作由玩家自己選，程式從不代選。
- 族類看多數（靈草、礦材、妖材、靈物）；三樣各屬一族就當靈草。

| 最尋常 | 靈 | 玄 | 地 | 天 |
|---|---|---|---|---|
| 靈草 | 百年老山野參 | 紫猴花 | 九葉還魂靈芝 | 九轉還陽鳳尾草 |
| 礦材 | 烏金玄鐵錠 | 青竹靈玉礦 | 庚金太白神鐵 | 天外星辰隕鐵 |
| 妖材 | 石蟾酥 | 赤炎火狐妖丹 | 三階妖虎嗜血丹 | 紫霄神雷精魄 |
| 靈物 | — | 雷擊千年桃木心 | 玄陰真水靈液 | 紫霄神雷精魄 |
| 丹藥 | 疾風輕身丹 | 赤焰破軍丹 | 黃龍築基修為丹 | 太清悟道丹 |

**名單**：`BREAK`（`pill_05`–`pill_10`）與 `QUEST` 都不收；`GATE`（祕境主藥、地火火種、鐘乳靈乳、雷紋鹿角、紫霄麟甲）與 `ONCE`（玉髓天靈果、龍血朱果）可升品，不可升階；`NOOUT` 可以放進去，但不會合出來（`pill_04` 要自己煉；古劍殘片、血河令能直接煉成地品，放出來等於跳過玄品）。以上都不會是成品。

**品階**：`fuseData.GRADE` 是唯一的一張表，`XX.itemIcons.grade` 也先看它。原先三處說法不一，已改成一致：聚氣培元丹 靈→凡、先天引氣破關丹 玄→靈、黃龍築基修為丹 靈→地、玄龜鎮岳丹與定心降塵丹 玄→地、太清悟道丹與紫府護魂凝神丹 地→天（都照丹方的品階）；天外星辰隕鐵 地→天、玄龜萬載背甲片 玄→地（照鍛造用在哪一品）。

## API

所有會拒絕的函式都回傳 `{ ok, reason }`，拒絕時不動任何東西。`n` 可填 `'max'`（`preview`／`make` 除外）。

```js
const U = XX.fuse;
U.ready()                       // { quality: [{ id, kind, to 星, grade, can, max, stones 每份, ok }], grade: [{ kind 'mat'|'pill', from, to, pieces, max, stones, ok, recipes 湊得齊的已知配方 }] }
U.offers(kind, g)               // 能放進升階的一格一格 [{ id, k, n, grade, fam, auto }]；完美丹 auto=false
U.barred(id, 'q' | 'g')         // 不能放的理由，空字串＝可以
// 升品
U.planQuality(id, 目標星, n, { raise, reserve })      // raise：連更低的星一路合上來
U.makeQuality(id, 目標星, n, 同上 + { stamp, sig })
// 升階：自己放
U.pick(kind, g, 配方id?)        // 自動挑三份 → pieces 或 null
U.preview(pieces, n)            // pieces = [{ id, k }×3]，k 省略是 '3'；完美丹要寫 'p:x'
                                // { ok, reason, grade, to, gradeName, uses, outs, stones, max, warn[], recipe, known, special, msg }；沒合過的配方：special=true、outs 空、msg「似乎會有特別的變化」
U.make(pieces, n, { stamp })
// 照方自動合（合過或起手就會的）
U.planRecipe(rid, n, { raise, reserve })   // { ok, reason, n, max, uses, ups 先升星的步驟 [{ id, to, n }], outs, stones 總數, upStones, short[{ id, need, have }], sig, stamp }
U.runRecipe(rid, n, { raise, reserve, sig, stamp })
// 自動合尋常的：ids 省略用勾選的；會避開所有配方的組合（odd=true 表示有）
U.planPlain(kind, g, ids, n, 同上); U.runPlain(…)
// 配方簿與設定
U.book({ kind, from })          // [{ id, kind, from, to, state 'known'|'hint'|'blank', hint, made, name?, in?, out?, star? }]
U.progress()                    // { known, total }
U.usesOf(id); U.sourcesOf(id)   // 已知配方的編號
U.setReserve(n); U.setRaise(on); U.setKeep(id, on); U.isKept(id); U.setTick(id, on); U.isTicked(id); U.state()
```

- **防連點**：把試算的 `stamp` 帶回 `make…`／`run…`，做過一次之後同一個 `stamp` 就不收。`sig` 則保證實際用掉的和畫面上寫的一模一樣。
- `raise`、`reserve` 省略時用存著的設定（預設關、0）。`reserve`＝每一味至少留幾份，不分星。標記留存（`setKeep`）的東西手動、自動都不動；完美丹自動時從不動用。
- 成功回傳 `{ ok, act 'quality'|'grade'|'auto'|'plain', kind, id, k, n, outs, uses, stones, recipe, name, fresh 第一次合出來 }`。
- 事件：`fuseDone(結果)`、`fuseRecipe(配方id)` 第一次合出、`fuseState()` 有變動。
- 存檔鍵 `fuse`：`{ v, book: { 配方: 次數 }, reserve, raise, keep, tick, made, x }`，經 `sanitize` 整理。東西與靈石仍在原處，舊存檔不必轉換。

## 收益（`tools/sim-fuse.mjs`）

- 買料來合再賣：每一味用最便宜的買法、最好的行情，沒有一味能賺；把凡品當作不要錢也一樣（光升星的靈石就比賣價高）。
- 三份三星在手：最賺的是黃龍還魂（三顆三紋地品丹，比直接賣多約 380 靈石），一次要煉四、五爐；材料的配方多半和直接賣相近或更少。
- 只採樹石花草、低星也往上合：一級 40 小時沒有天品，十級約 20 小時一份，二十級約 5.7 小時一份、每小時花約 2500 靈石。比祕境、四品田、靈脈慢得多，所以高處仍值得去。
