# 魔宗的獸（第二批）

檔案：`src/xx/99-rz-mz-b1-beasts.js`（身子）、`b2-gait.js`（動作）、`b3-foes.js`（打法、成群、主人）、`b4-pens.js`（獸欄坪的籠子）。測試：`tools/test-mzbeasts.mjs`。全部掛在 `XX.mz.folk.beasts`（下面寫 `B`）。

## 種類

| 種類 | 名字 | 身子 | 招式 |
|---|---|---|---|
| `mz_hound` | 血獒 | `mzHoundA` 黑、`mzHoundB` 赤紋瘦身缺耳 | 咬、咬住甩、撲、嗥（同伴狂暴） |
| `mz_houndlord` | 頭獒（菁英） | `mzHoundLord` 背生鐵棘 | 咬、甩、撲、踏地、吼、呼群 |
| `mz_chu` | 赤鱗貙 | `mzChu` 披鱗的虎，尾有骨錘 | 爪、牙、撲、甩尾 |
| `mz_zhi` | 血鬃彘 | `mzZhi` 一背長棘 | 衝撞、獠牙、抖棘 |

- 都有 `mz: true, mzBeast: true`，算進 `F.count()` 的四十名上限；飼獸使的 `goad` 對牠們有效。沒有 `human`。
- 小招預警 ≥ .6 秒，重招 ≥ .9 秒。改招式表要跑測試的 `types`。
- 身子 `lazy + onCall`：走近分壇時由 `F.warm` 排進去烘（`F.outer` 裡有血獒與頭獒；籠裡的三種由 `b4-pens` 走近九十公尺時排）。別的地方要先烘：`F.warm(['mz_chu'])`。

## 放獸

- `B.pack(x, z, { p, zone, yaw, beasts, lord, keeper, passive })`：一個飼獸使帶獸，預設兩隻血獒；回傳 `{ keeper, beasts }`。`lord: true` 換成一頭獒一血獒；`keeper: false` 只有獸。
- `B.follow(獸, 主人, 第幾隻)`：跟著主人走，站在身後兩側。用 `e.master`，不用 `e.owner`：`owner` 一死，召喚物會跟著死。
- 主人倒了：二十公尺內的獸愣住約 2.6 秒（`e.lostT`），之後照打。這是玩家先打飼獸使的好處，別拿掉。
- 圍法 `drive`：同時只有兩隻貼身（`B.tune.front`），被下令時三隻；其餘在五、六公尺外繞，輪流撲。只在主持者那邊算。

## 籠子（`B.pens`）

- 三籠依序是血獒、赤鱗貙、血鬃彘。平常只是畫出來的（`ES.figures`），打不到、不占名額、不走網路；六十二公尺外不畫。
- `B.pens.alarm(x, z, 強制)`：開最近的一籠，九秒內不再開，滿四十名不開。提燈執事在附近舉滿燈、飼獸使在附近下令會自動呼叫。`B.pens.open(i)`、`shut(i)` 直接開關；`B.pens.p` 是放出來的獸的修為（預設 45）。
- 放出來的獸 `zone` 是 `mz_pen0…2`，聯機的另一邊靠它知道哪一籠開了。獸沒了四分鐘、人又走遠，籠子才補回來。
- 鐵柵是 `R.mover`（一座一次繪製），所以 `3-courts.js` 的石籠裡沒有柵。

## 骨架的坑

- 借來的骨架放大後，表面格子可能漏一格，看起來像身上一個黑洞。用一顆細格的小橢球補在那裡（`b1` 有兩處）。做完新身子先數一次開口的邊。
- `e.mime = { ak, pull, hit, mad }`：不是敵手的獸借同一套動作。

## 試驗台

`#mzbeast` 五副身子站一排；`#mzhunt` 一個飼獸使、三隻血獒、一隻頭獒，真的打。
