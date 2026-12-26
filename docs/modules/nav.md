# 找路與自動前往（78-nav.js、78-navways.js、78-walk.js）

按任務條就跑去任務的地方。`XX.nav` 找路、`XX.nav.Walker` 沿路走、`XX.auto` 把它接到任務條與按鍵。自動戰鬥、採集共用前兩樣。

## 玩家看到的

| 操作 | 按法 |
|---|---|
| 開始／停下 | 點任務條；鍵盤 `H`；手把：快捷選單的「前往任務」（可在按鍵頁另外指定一顆鈕） |
| 任務錄（觸控） | 長按任務條，或選單裡的「任務錄」 |

- 任務條右邊有小箭頭（鍵盤有 `H`），頭三次多一句「點此前往」。走的時候金邊、三點輪流亮、「前往中・約 N 丈」與「停下」。
- 就是平常的跑：同一套碰撞、動作、鏡頭。到了停在互動範圍裡、面向對方，**不替玩家開口**。
- 停下來：自己推方向、出手、施技、閃避、挨打（持續傷害不算）、選單或交談、打坐、倒地、被傳走、比試。開始時若拇指還按著搖桿，1.4 秒內放開就好。
- **只走同一張地圖**。目的地隔著雲海時，走到渡雲泊台（往青州）或最近的傳送陣（回雲夢），再說一句接下來怎麼辦。在屋裡先從門出去（門鎖著就說原因）再走。
- 走不到就明說：「走路到不了那裡，得御劍過去」「這裡四面不通…」「過不去，先停在這裡」。不會傳送。

## API

```js
const job = XX.nav.find(goal, { r, from, cb, max, front });
//   goal：{x, z, y?, r?}，或一串（最多十幾個，找走得到、路最短的那個；job.hit 是第幾個）
//   job：state 'run' | 'ok' | 'fail'、why、pts（x,y,z 連著放，0.5 m 一點）、len、ms、frames
//   max：最多展開幾格；近處的查詢給 9000，走不到時早點放棄
XX.nav.reachable(goal, opts, cb)      // cb(true|false, job)，預設 max 9000
XX.nav.cancel(job)                    // 不給 job = 全部取消
XX.nav.clearLine(a, b)                // 直線走得過去嗎（a、b 要有 x,y,z），馬上回答
XX.nav.mapOf(x, z) / same(a, b)       // 'up' 雲夢＋煙雨鎮、'qz' 青州、'far…' 秘境／塔／屋內
XX.nav.stats / tune / clear() / regraph()

const w = new XX.nav.Walker();
w.go(target, { r: 1.5, rMax: 3 });    // target 可以是會動的物件；r 停在多遠，走不到時放寬到 rMax
XX.nav.drive(w);                      // 把方向交給角色（同時只有一個）；null = 放手。driving() 看現在是誰
w.state   // 'plan' 等路、'walk'、'arrived'、'fail'（w.why）、'idle'
w.stop()
XX.nav.userMoves()                    // 玩家自己在推方向嗎。推著的時候 drive 不會搶，但也不會停：要不要停由用的人決定

XX.auto.walkTo(target, { quest?, text? }) → 開始了嗎      // 與任務條同樣的規矩（停下條件、出門、換地圖）
XX.auto.stopWalk(why)  .questWalk()  .walking  .walkInfo() → { left, state, replans, stucks }
// 事件：autoWalk(on, why)、autoWalkArrived(target)
```

why：`none`/`goal` 沒有路、`shut` 起點封死、`far` 超過格子上限、`stuck`/`off` 一直走不過去、`map` 不同地圖、`cancel`。

存檔：`autoWalk: { n }`（用過幾次，提示用；沒有也行）。鍵位 `XX.keyMap.autoWalk`。

## 怎麼找

1. **格子**（近）：0.5 m 一格，同一格可以有好幾層（橋上橋下、樓上樓下）。用到才算，算過記著（20 萬筆，滿了或場景變了就清掉）。站哪裡、撞不撞，問主角真正用的那些：`XX.solid`（牆、樓板、頭上淨空）、`XX.colliders`、大石、樹幹、`XX.groundFns`、地形坡度、水深 0.95 m 以上不走、天梯旁的山壁、屋內的格子。每格分「窄」（半徑 0.3 過得去）與「寬」（0.5），窄的走起來比較貴。
2. **道路圖**（遠）：`XX.world.paths`、天梯、橋、青州的 `QM.ROADS`，加上 `78-navways.js` 的補充路線，連成一張圖，先排出大略走法，再用格子一段一段走實。某段不通就換；下路處不通就由目的地倒著找真正接得上的路。
3. 走的人（Walker）看得到就走直線、轉彎前放慢、有人擋著從旁邊讓。1 秒沒動就把前面記成不通、重算，五次不行就停。
4. 每幀約 1 毫秒（`tune.ms`；站著等第一段路時 2.5）。一次一件工作，`front: true` 插隊。

`78-navways.js` 是算出來的：`node tools/test-nav.mjs --ways src/xx/78-navways.js` 把兩張地圖走遍，留下道路圖上沒有的路段。改了地形、加了新地點再跑一次。舊資料不會帶人撞牆：每段走之前都重新證實。

會動的障礙（NPC、妖獸）不算進格子；NPC 本來就推不動主角，讓開只是好看。

## 測試與數字

`node tools/test-nav.mjs [--areas sect,town,plain,qzCity] [--n 22] [--only 字]`：真的整套遊戲在跑（`XX.debug.step`），每區挑互動點與人物，從幾個常用起點出發；穿牆用 `test-walls-page.js` 自己的線段判定。說「走路到不了」的，最後把整張地圖走遍一次核對。手把那一格在 `test-pad.mjs`。

最近一次（軟體繪圖的 4 核機器，旁邊有別的程式在跑，主角設成不受傷）：

- 79 趟到 79（宗門 17、煙雨鎮 22、青州平原 22、青州城 18），直線最遠約 850 m；穿牆 0、落水 0、被救 0、卡住 1。另 5 趟的目標只能飛到，都如實說了。
- 近處（6～60 m、走得到的）：中位 0.1～0.2 ms，九成在 2.3 ms 內，最久 35 ms（分 15 幀）。走不到的約 3～23 ms，分好幾幀。
- 單幀最多 6.2 ms（預算 1～2.5，其餘是重建索引與別的程式搶 CPU）；2,908 幀裡 60 幀超過 3 ms。
- 走路到不了：寒潭盆地（柏木與花草幾處、霜兒）、星闌的孤峰、船上的人。
