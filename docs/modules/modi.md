# 地底樓層（XX.modi）

一座地城用**資料**描述：有哪些廳、通道、燈、門、敵人。載入、碰撞、走路、存點、難度、獎勵、選單都由底座處理。
燈井（`well`）是第一座；現在有第一層〈迎客廊〉與第八層〈血池〉，造景、敵人規矩、首領都接好了。`n6` 只剩版面與白牆，做新樓層時可以照抄。

| 檔案 | 內容 |
|---|---|
| `99-rz-n1-modi-core.js` | 登記、兩個空中格位、整層載入與卸載、地形、外面的世界休息、光 |
| `99-rz-n2-modi-shell.js` | 三種殼（黑石、活岩、黑鐵漆）、門框、柱、吊燈、休息燈 |
| `99-rz-n2b-modi-fires.js` | 走到了才點亮的燈（見 `fuben.md`） |
| `99-rz-n3-modi-path.js` | 1 公尺格、流場、視線、敵人站位；追人時兩秒走不動就滑到路上的下一格（`N.stat.shook`）；不到十二格、和外面不相通的小角落不算可走（`grid.pocket`） |
| `99-rz-n4-modi-run.js` | 進出、黑幕、存點、跌落、倒下、敵人組、門、難度、獎勵、存檔 |
| `99-rz-n5-modi-ui.js` | 門前選單、休息燈、吊籠、狀態列、小地圖、灶院的兩道門 |
| `99-rz-n6-modi-f1.js`、`…-f8.js` | 兩層的版面與白牆 |
| `99-rz-mz-e1-*.js` | 第一層的造景與規矩，見 `demon-f1.md` |
| `99-rz-mz-e8-*.js` | 第八層的造景、水與潮，見 `modi-pool.md` |
| `99-rz-mz-e9-*.js` | 兩個首領與寶箱，見 `modi-boss.md` |
| `tools/test-modi.mjs` | 測試（檔頭有段落說明） |

## 三個人同時做：怎麼補一層

同一層可以在任何檔案裡再登記：**資料合併，掛鉤累加**。不必改 `n1`–`n6`。

```js
const MD = XX && XX.modi; if (!MD || !MD.floor) return;
// 造景（99-rz-n7-f1-look.js）
MD.floor('well', 1, {
  mood: { amb: [.36, .35, .46] },          // mood、shell、marks 逐欄合併
  build(o) { o.at(3, -6, .4, (b, lod) => { … }, { r: 2 }); },
  draw(c, slot) { … }, unload(slot) { … }  // 自己開的 GL 物件在這裡放掉
});
MD.floor('well', 1).plain = false;         // 收掉白牆版的柱與吊燈（休息燈、門框照留）
// 敵人（99-rz-n7-f1-foes.js）：同 id 的組，寫到的欄位蓋掉原來的
MD.floor('well', 1, { groups: [{ id: 'h2', list: [['mz_lantern', 1], ['mz_novice', 6]] }], tick(dt, run) { … } });
// 首領（99-rz-n7-f1-boss.js）
MD.floor('well', 1, { groups: [{ id: 'boss', list: [['mz_warden', 1]] }], bossUp(e, G, run) { … }, bossDown(e, run) { … } });
```

### 掛鉤

| 名 | 參數 | 什麼時候 |
|---|---|---|
| `build` | `o` | 整層建造時一次（在黑幕後面，或在背後分幀） |
| `enter` / `leave` | `run` / `slot` | 人進到這層／離開 |
| `tick` | `dt, run` | 人在這層，每幀 |
| `draw` `drawFx` `shadow` | `c, slot` | 自己畫的東西 |
| `spawn` | `e, G, run` | 每隻敵人生出來（換外觀、加招） |
| `wake` `wave` `clear` | `G, run`；`G, 第幾波, run`；`G, run` | 一組醒了、下一波、清空 |
| `bossUp` / `bossDown` | `e, G, run` / `e, run` | 首領開打／倒下（獎勵已發）。過關後讀檔接回來會再叫一次 `bossDown(null, run)`，用來擺回打完的樣子 |
| `rest` | `lamp, run` | 用了休息燈 |
| `fall` | `run, 原因` | `pool` 踩進危險、`out` 掉出去、`dead` 倒下重來 |
| `unload` | `slot` | 整層放掉 |

一個掛鉤連錯三次就不再叫它，錯誤記成 `modi:well1.tick`。

### 樓層資料

座標以這一層的中心為原點，`y = 0` 為基準，**+z 朝裡走**。半徑不要超過 58。

| 欄位 | 說明 |
|---|---|
| `name` `sub` `seal` `line` `lore` | 名字、小地名、選單的印、進場的一句、門前的說明 |
| `base` `off` | 敵人功力 = `max(base, 主角 + off)`；`minP` 另定門檻（預設 26）；`later: true` 顯示「宜結丹後」 |
| `halls` | `{ x, z, r, h 地高, H 廳高, w 牆高, sx, sz }`；廳高至少 7 |
| `ways` | `{ p: [[x, z, 地高], …], w 半寬, H, w1 牆高 }`；半寬至少 3.4 |
| `hole(x, z)` | 地上的洞：回傳洞底的高，或 null；頂照原來的高 |
| `floor(x, z, h)` | 自己定地高；`rough` 平面起伏、`blend` 廳與通道相接的圓滑 |
| `hazard(x, z)` `hazardH` `fallHurt` | 踩到會被接回最後站穩的地方；多深才算；扣多少氣血（預設不扣） |
| `area` | 不想用廳與路時自己說哪裡走得到：`{ at(x, z) → [d, h], box: [x0, z0, x1, z1] }`，樓層座標，d 是離邊界多遠（裡面為負），h 是地高。一格還是只有一個高度；`halls` 照樣要有，用來標組的位置 |
| `shell` | `{ kind: 'stone' / 'rock' / 'iron', … }`；省略 = 自己在 `build` 做。選項見 `n2` |
| `mood` / `moodAt(eye, run)` | `{ amb, hor, fog, dark, sun, dir }`；後者每幀回傳要改的欄位 |
| `lampLight` | 燈烘在石頭上的顏色（預設 `MD.light`；紅不超過 1.19） |
| `start` `exit` `down` | 進場、往上的路、往下的樓梯 `{ x, z, yaw }` |
| `lamps` | `{ id, x, z, rest: true, own 自己做模型, lift: false 不通吊籠, name, text }` |
| `doors` | `{ id, x, z, yaw, w, h, open: 組 或 [組…], lock: 組, up, build(b, d), frame: false }`；`lock` 的組醒來就關、清完開 |
| `groups` | 見下 |
| `gear` `pay` `trial` | 首領掉裝備；靈石照第幾層算（預設本層）；試煉（不記最深層、不亮吊籠） |
| `live` | 同時最多幾個（預設 24；中畫質再壓到 `MD.tune.liveMid` = 18） |
| `status(run)` | 狀態列的字；省略用預設 |
| `route` | 測試走的點；省略 = 各廳來回 |

**敵人組** `{ id, hall 或 x/z, r, list: [[種類, 數量, 選項]], at: [[x, z, yaw]…], near 走多近才出現, when: 'near' / 'call' / 'start', after 前一組, asleep, live, gap, from: [[x, z]…] 補位入口, waves: [[list]…], boss, name, title }`
選項 `{ rank: 3 精英, dp 功力加減, scale, hpK, atkK, yaw, asleep, name }`。
用 `MD.wake('h3')` 叫醒一組（提燈執事喊人就是這一句）。`when: 'call'` 的組只有這樣才會出來。

### 建造的把手 `o`

`o.at(x, z, yaw, fn, { y, r, dark, noSh })`、`o.add({ x, z, r, fn })`（不移原點）、`o.lamp({ x, y, z, R, k, h, c, up, b })`、`o.mover({ x, y, z, up, build(b) })`、`o.block(x, z, 半徑或 [寬, 深, yaw])`、`o.h(x, z)`、`o.inside(x, z, 離壁)`、`o.walls`（牆腳線）、`o.K` `o.M`。
`fn(b, lod)`：0 近、1 中、2 遠（低畫質從近處就用它，影子也用）、**3 碰撞**。同一格的靜態物件會併成一批。
燈光自動烘進附近石頭的頂點，低畫質也亮；`dark: true` 不烘。會動、會消失的東西用 `o.mover` 或自己在 `draw` 畫。
共用件：`MD.shell.column / hang / restLamp / frame / leaf / vault / trace`。

### 打鬥

- **大招**：`MD.big({ k: 0/1/2, shape, x, z, r, yaw, len, w, angle, wind, element, kb, from: e, onStrike(打中) })`。落在身上約為最大氣血的 12／18／25% × √(1 − 減傷)，防禦已算掉。預警不會短於 .9 秒（尋常 1.2 秒）。
- 自己要傷害值：`MD.bigDmg(k, element)`。普通招照 `ES.types` 寫，倍率已經在 `e.atkMul`。
- **不要**自己改 `e.hpMax`、`e.atkMul`；要更硬寫組的 `hpK` / `atkK`。
- `MD.clear(ax, ay, az, bx, by, bz)` 視線、`MD.path.dist / spot / free / line` 找路、`MD.spawn(種類, x, z, 選項, MD.group(id))` 補一隻（世界座標；`MD.toWorld(x, z)`）。
- `MD.act({ id, x, z, r, label, onInteract })` 樓層自己的可互動物，離開自動收。
- `run.keep` 是這一趟自己的小抄（會存檔，用 `MD.note()` 寫入）；`run.won` 過關了沒。

## 規則

- **格位**：中心 (430, 300, ±215)、半徑 58，兩格輪用；最多同時載入兩層。過關後下一層在背後先蓋好。
- **外面休息**：`XX.hideOut` 讓引擎不畫地形、草木、水、天；模組的畫圖只留名單（`MD.keep('標籤')` 或 `fn.modi = true` 可以加）。
- **難度**：`r` = 實際耐打 ÷ 同功力標準；攻擊倍率 = `r^e ÷ √(1 − 減傷)`，`e` = .55／.75／.90。血量倍率 = `(秒傷 × T ÷ 基準血)^e`，夾在 1–30，`T` = 3／12／150 秒。秒傷取近五廳的中位數，存下來的只會慢慢掉。
- **首領與普通一下（後來改的，見 modi-boss.md）**：首領的血量改照秒數算（`DIF[n].boss` = 80／115／150 秒，最多 `MD.tune.bossCap` 倍），不套指數。普通一下先乘 `DIF[n].a`，再封頂在最大氣血的 `DIF[n].hit`。`MD.atkK(dif, g, atk)` 給了 `atk` 才封頂。
- **開打後再校一次**：開打 3 到 45 秒之間看七次實際的秒傷，離目標太遠就把首領的血與上限一起縮放，血條的長度不變。開頭掉太快會提早看；一分鐘後只防拖太久。所以功力 26 與 44 的首領戰長短差不多。
- **身子先烘好**：進門的黑幕後面，先把 `warm` 名單與各組會用到的身子烘好（最多等 `MD.tune.bodyMax` 秒）。`warm` 在幾個檔案裡登記時會合在一起。
- **血條與名字**：在地底，牆後的敵人不畫血條；名字只給 5.5 公尺內、精英與鎖定的那一隻（`MD.sees(e)`）。
- **吊籠**：`MD.dungeon('well').liftOk(v)` 決定選單有沒有吊籠那幾項。燈井要先有鑰匙。
- **存檔** 鍵 `modi`：`{ v, best, lamp, c, d, h, t, dif, deep, dps, fl, at }`；缺什麼當沒有。`at` 是走到一半的那一趟：清過的組、開過的門、存點。
- **倒下、跌落**：回最近的燈（或入口）；清過的組不再來；不掉任何東西。
- **位置** 永遠存在門口。重新整理後先站在門口，等城寨蓋好再接回井裡；接不回去就留在門口。
- **獎勵**：首通靈石 500 × 層，之後 120 × 層，每日第一次加倍；凶險 ×1.3、絕境 ×1.6。圓滿的那一脈，修為照〈餘燼〉的規矩折靈石。
- **多人**：現在每人各在自己的空間（`MD.space` → `solo:`）。敵人的目標、流場都照 `e.tg` 分人，之後要一起打，先改 `space` 與 `93-netmob.js`。
- **第八層的燈**：設計檔說第 1、3、5、7、9 層有休息燈。血池先當試煉開放，中途沒有別層可退，所以入口多放一盞，不通吊籠。正式接上整座井時再決定留不留。
- 樓梯口牆腳的痕跡還沒做。做的時候照設計檔：不提示、不計數、沒有獎勵，也不寫說明。

## 這一批加的（大型副本用，見 `fuben.md`；燈井不受影響）

| 欄位 | 說明 |
|---|---|
| 地城 `whole` | 整座算一趟：往下走時燈、清過的組都帶著（`run.bag`），存點記得在哪一層 |
| 地城 `keepDays` | 存點留幾天（1 = 到隔天結束）；過期就從頭 |
| 地城 `words` `lift: false` | 自己的說法（`MD.word`）；沒有吊籠 |
| 樓層或地城 `reward(run, { first, today, dif, f, e })` | 自己發賞，回傳字串陣列；有寫就**不再**付固定的靈石與裝備 |
| 地城 `clearText(run, first, got)` | 走完的橫幅 `[題, 字]`，傳回 null = 不出 |
| 樓層 `hide` / 地城 `hide` | 這一層要外面的什麼休息，蓋掉 `MD.hide` |
| 樓層 `live: [低, 手機, 中, 高]` | 同時的敵人依畫質 |
| 樓層 `seeK(e)` | 發現人的距離再乘多少 |
| 樓層 `down.when(run)` | 往下的路什麼時候開（預設走完才開） |
| 組 `mid: true` | 首領，但打完不算走完這一層；`sec` 自己的血量秒數 |
| 組的敵人 `e.mdSlow` | 走路速度的倍率（骨傀在燈下 .8） |
| `fires` `fire` `warmMood` | 走到了才點亮的燈 |

| 地城 `night: true` | 那是夜裡的事：右上的時刻寫「夜」，不寫外面的時辰 |
| 樓層 `quiet` | `quiet(run)` 傳回 true 時（演出中），小提示先收著，演完再出。外面的消息在洞裡一律收著（`XX.ui.sift`），出洞再說 |
| 樓層 `chest { x, z, when(run) }` | 箱子什麼時候看得到、打得開 |
| 組 `hold(run)` | 傳回 true 就先不醒 |
| 組 `pack: n` | 醒來時一次只來 n 個，倒了再補 |
| 組 `up` `away` | 站起來要幾秒（這段不出手）；離主角至少幾公尺才起來 |
| 敵人 `e.lodMin` | 至少用哪一級的模型（低畫質身邊擠著四個以上時設 1） |
| `MD.finish(e, { quiet: true })` → `MD.announce()` | 先記帳、存檔，之後才出橫幅與賞；中間重新整理也不會再發一次 |
| `MD.sane(存點)` | 壞掉的存點：修得好就修，修不好傳回 null（從門口開始） |
| `MD.sight(e, 目標)` | 兩點之間沒有牆 |
| `XX.cam.film = { pos, look, k }` `XX.cam.least` | 演出用的鏡頭（k 0…1 混進去）；鏡頭至少退多遠（0 = 不管） |

- 重新整理後看**所有**地城的存點，接回最近的那一趟；別座的留著。
- 秒傷 `MD.dps` 全部地城共用一本（`modi` 鍵）。
- `XX.away()`：主角不在地面上時傳回 `'modi'`、`'tower'`、`'mijing'`、`'interior'`，否則空字串。
- 殼 `rock`：`{ cell, bump, strata, flow, wall, ground, seed, drip: { stal, mite, col, clear } }`；蓋完有 `o.ceil(x, z)` 頂高、`o.wallAt(x, z, y, 方向)` 真的壁面 `[x, z, 距離]`、`o.rockAt`。
- 材質 `M.ROCK` 的 aux：3 鐘乳石、4 層狀石灰岩壁、5 洞裡的濕地、6 全濕。

## 引擎前置（別的地方也能用）

| 介面 | 用途 |
|---|---|
| `K.collect(grp, fn)` → `K.buildGroup(grp, items)`* → `K.freeGroup(grp)` | 只建一組、整組放掉（* 為分幀的 generator） |
| `K.lampGroup / lampOn / dropLamps` | 燈的群組 |
| `SOL.addSoupG(…)` 回傳集合，`SOL.removeSet(集合或標籤)`、`removeBody`、`segClear` | 拿掉碰撞並扣回統計；線段有沒有被擋 |
| `R.moverOff(o)` | 拿掉一件機關 |
| `K.light` | 地底的燈色（null = 照地面的規矩） |

## 新的地城

`MD.dungeon('id', { name, save: '自己的存檔鍵', doors: { 門: { x, y, z, yaw } } })`，再 `MD.floor('id', 1, {…})`，門口叫 `MD.ui.door('id', 1, '門')`。
