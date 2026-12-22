# solid（src/xx/12-solid.js）：直接用模型的三角面擋主角

以前只有手放的方塊／圓柱會擋人，沒放到的牆、屋頂、堤岸、船就穿得過去。現在建築「畫出來的面」就是碰撞面。

- `XX.solid.addMesh({label,F,fs,IX,ni,soft,nrm,two})`：索引網格（40-arch 在釋放 CPU 副本前呼叫；布幔、火焰、柳葉等材質列在 `soft`，不擋人）。
- `XX.solid.addSoup(data, stride, soft(o), label, two)`：非索引三角面，世界座標（青州場景）。
- `XX.solid.shape(data, stride, soft, label, two)` 加上 `addBody(shape, at)`：會動的物體（船）；`at(out)` 填 `x y z yaw`，不在場就回傳 `false`。站在上面會跟著走。
- `two: true`：法線方向不可靠的網格，兩面都擋、都能站。
- `ground(x,z,lim)`、`blocked(x,z,y,r)`、`heroGround(x,z,y)`：查詢。`on = false` 可整組關掉（除錯用）。
- 只在主角移動時生效（`active`），NPC、妖獸仍用原本的 `groundAt`，不會被放到屋頂上。
- 引擎掛點：`update()` 的 `begin` → `step`（水平位移，0.25 m 分段）→ `end`。最短邊高小於 6 cm 的細條（繩索、窗櫺）不收。
- 被完全關住時（推牆 2.5 秒且周圍真的沒有路）會暫時放行 4 秒。
- 引擎的樹幹也擋主角（竹子與小樹除外）。

青州的石頭是引擎 `rocks[]` 的正式成員（`qm: 1`），隨大地圖進出加入／移除，物件重複使用，探礦冷卻才留得住。
