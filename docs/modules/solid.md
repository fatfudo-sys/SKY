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

## 鏡頭用的查詢（50-player.js）

- `SOL.camNear(x,y,z,R)`：每幀一次，收好附近的船、大石（半徑 ≥ 0.8 m）、樹幹。
- `SOL.sweep(ax,ay,az, bx,by,bz, r)`：半徑 `r` 的球由 a 走到 b，回傳走得到的比例 0..1。擋：全部三角面（兩面都擋）、地形、水面、長出來的岩壁、大石、直徑 0.7 m 以上的樹幹。逐面用「離三角面還有多遠」前進，不會跨過薄牆。起點半徑由 0.06 m 長大，主角貼牆時不會一開始就卡住。
- 細的獨立物件（表面積 ÷ π ÷ 長度 < 0.5 m：柱、燈籠、欄杆）不擋；`SOL.slimAt` 是最靠近終點的那一個在多遠。第一次碰到時才沿共用頂點找出整個物件，答案記在每面 1 byte 的 `set.cam`。上下左右都被細物件擋住而且深淺一致（木柵、板壁）仍算牆。
- `SOL.camPush(p, r)`：把 `p` 推離最近的面與陡壁，不足 `r` 的部分補足。
- 新的地點只要把三角面交給 `addMesh / addSoup`，主角與鏡頭就一起受限，不必另外擺盒子。
