# character：仙子角色單元（試裝階段）

全程式生成的仙子（人物、紙娃娃服裝、21 把兵器）以及把她接到《雲夢仙途》的橋接層。
**目前還沒有整合進遊戲**：遊戲的 `build.mjs`、`src/` 與輸出完全沒有改動，這個資料夾刪掉也不影響遊戲。

沒有使用任何第三方程式碼，也不需要安裝套件，只要有 Node.js。

| 檔案 | 用途 |
| --- | --- |
| `src/` | 角色原始碼：繪圖底層、部位、動作、兵器、展示場景。對外入口是 `src/avatar.js` |
| `index.html`、`style.css` | 角色展示頁 |
| `tools/` | 展示頁預覽、截圖、自動測試 |
| `bridge.js` | 橋接層：把角色掛到引擎公開的 `XX` 掛勾 |
| `sky-glsl.js` | 從引擎的著色器取出霧與陰影函式，讓角色吃到同一套光影 |
| `build.mjs` | 打包：橋接層一支 script、展示頁一個 HTML |
| `try-in-sky.mjs` | 試裝：產生一份「仙子取代主角」的暫存版遊戲，只供測試 |

## 試裝

```sh
node character/try-in-sky.mjs                 # 輸出到系統暫存資料夾，印出路徑
node character/try-in-sky.mjs --out /某處/試裝.html
node character/try-in-sky.mjs --weapon '{"id":"jingang","tier":3,"elements":["metal"]}'
```

印出的 HTML 直接用瀏覽器開啟即可。其他選項：

- `--look JSON`、`--weapon JSON`：外觀與兵器；`--options JSON`：下面「選項」表的任何項目
- `--no-claris`：不含原本的 GLB 主角（橋接層不需要她）
- `--off`：橋接層放進去但不掛上，用來比對遊戲畫面
- `--no-minify`：不壓縮，方便除錯

輸出路徑若在遊戲專案裡會被拒絕，避免蓋到正式檔案。

## 打包

```sh
node character/build.mjs                      # 輸出到 character/dist/（已被 .gitignore 忽略）
node character/build.mjs --out /某處 --no-minify
```

- `character-bridge.js`：傳統 script，提供全域物件 `SkyCharacter`（約 1.5 MB）
- `showcase.html`：角色展示頁，單一檔案、可離線從 `file://` 開啟（約 1.6 MB）

角色原始碼預設用 `character/src/`；要拿另一份來比對時，給 `--src` 參數或環境變數 `CHARACTER_SRC`。

打包器只支援專案用得到的寫法。遇到第三方套件名稱、循環引用、`import.meta`、不存在的匯出或無法內嵌的檔案，會直接報錯而不是產出壞檔。

## 展示頁與測試

```sh
node character/tools/serve.mjs                # http://localhost:5173
node character/tools/avatartest.mjs           # 角色單元：握持、連招、拔收、存檔
node character/tools/uitest.mjs               # 展示頁介面
node character/tools/techtest.mjs             # 換裝、釋放、整合面
node character/tools/swordtest.mjs            # 21 件兵器 × 5 階
node character/tools/safetest.mjs             # 畫面防護
node character/tools/scene.mjs --out 圖.png --js "game.view('back')"
```

測試與截圖需要 Playwright（只在開發機上用，成品不含）。

## 角色單元（`src/avatar.js`）

不碰 DOM，也不認識遊戲；換一個引擎也能用。

```js
const a = await createAvatar({ look: { outfit: 'susha' }, weapon: { id: 'taisu', tier: 2, elements: ['fire'] }, stance: 'drawn' });
a.teleport([x, y, z], yaw);                 // 傳送：衣髮、兵器不會從舊位置甩過來
a.update(dt, { velocity, wind });           // 每幀
a.attack({ speed: 1.5 });                   // 連按自動接成三式
a.on('attack:hit', (e) => {});              // e.move、e.combo、e.angle（弧度）、e.edge、e.point
```

| 類別 | 內容 |
| --- | --- |
| 持法 | `draw()` 手持、`sheathe()` 收在身上、`float()` 御器浮空、`ride(on)` 踏劍。劍、刀、長刀有鞘，刃順著鞘滑出，鞘留在身上；裂嶽、天狼彎刀與棍杖用皮扣帶；背負的兵器有背帶，佩腰的有掛繩 |
| 動作 | `play(名稱, { fade, speed, onDone, lift })`、`cancel()`。循環：`idle` `walk` `run` `float` `fall` `meditate`；單次：`jump` `spin` `cast` `bow` `wave` `dodge` `hurt` |
| 造型、兵器 | `setLook(…)`、`equip({ id, tier, elements })`、`equip(null)` 卸下 |
| 讀取 | `edge(a, b)` 刃線、`hand('R')` 手掌位置、`meshes()` 網格與用途、`save()` 純 JSON 存檔 |
| 事件 | `step` `attack:hit` `drawn` `sheathed` `float` `ride` `equip` |

兵器 `id` 見 `src/sword/` 各 `forge_*.js`，服裝與髮型見 `src/custom/wardrobe.js`，色槽見 `src/custom/tint.js`。

## 在遊戲中使用

`character-bridge.js` 要放在遊戲的 script 之後：

```js
const c = await SkyCharacter.attach({
  look: { outfit: 'susha' },
  weapon: { id: 'taisu', tier: 3, elements: ['fire'] },
});
c.avatar.equip({ id: 'hupo', tier: 2 });   // 換兵器
c.replace = false;                          // 顯示原主角（兩人並存）
c.visible = false;                          // 藏起仙子
c.cost();                                   // 上次讀取以來的繪製次數、三角形數、CPU 毫秒
c.dispose();                                // 完整拆除，遊戲恢復原樣
```

`c.avatar` 就是角色單元本身，可直接用 `setLook`、`equip`、`draw`、`sheathe`、`float`、`attack`、`play`、`on`、`save`。

### 選項（`attach` 時給，或之後改 `c.options`）

`replace` 與 `visible` 掛上之後要改 `c.replace`、`c.visible`。

| 名稱 | 預設 | 說明 |
| --- | --- | --- |
| `replace` | `true` | 藏起原主角 |
| `visible` | `true` | 顯示仙子 |
| `shadow`、`reflect`、`fx` | `true` | 投影、水面倒影、兵器與出招光效 |
| `autoDraw` | `true` | 攻擊時自動拔出兵器 |
| `calmAfter` | `6` | 停手幾秒後自動收回 |
| `attackSpeed` | `1.55` | 出招播放速度（遊戲一刀約 0.34 秒，比原動作快） |
| `hitTime` | `0.15` | 按下攻擊後，刃最快幾秒碰到目標；出手前會自動加速去趕 |
| `runFrom` | `5.2` | 每秒幾公尺以上改用跑步 |
| `maxDist` | `220` | 超過這個距離不畫 |
| `scale`、`line` | `1`、`1.25` | 身高倍率、描邊粗細 |
| `dayRim` | `0.85` | 輪廓光強度 |

### 動作對應

| 遊戲狀態 | 角色 |
| --- | --- |
| 站立、走、跑 | 待機、走、跑（收劍與持劍各一套） |
| 普攻、蓄力、放招 | 各類兵器的三段連招、施法；兵器浮空或空手時是舞袖 |
| 跳、二段跳、下墜、打坐 | 對應動作，高度由遊戲決定 |
| 閃避、受擊 | 對應動作；移動中受擊只變表情，腳步不停 |
| 倒下 | 坐下（還沒有專用動作） |
| 御劍飛行 | 站到自己的兵器上 |
| 游泳 | 漂浮 |
| 鏡頭貼到身上或第一人稱 | 不畫本體，影子與倒影照舊 |

若角色連續出錯三次，橋接層會停用仙子、讓原主角回來，玩家不會變成隱形；錯誤印在主控台。

橋接層只讀遊戲狀態，不改數值，所以手感、判定與傷害都和原本相同。

## 畫面如何接上

一幀之內依序是：擺姿勢 → 投影 → 不透明與描邊 → 薄紗 → 倒影 → 水面之後的光效。
光效自己比對場景深度，會被地形擋住。霧、日夜光色與樹影都直接沿用引擎的函式，引擎改了參數，角色會跟著變。
若引擎的霧或陰影函式新增了 uniform，掛上時會明確報錯並指出名稱，補進 `bridge.js` 的 `TABLE` 即可。

骨骼每幀只上傳一次，由 `tick()` 裡的 `R.frameToken` 控制：在它之後才改變姿勢，要自己再加一。

## 已知限制

- 沒有專用的游泳、騎馬、倒下、蓄力循環動作，目前用相近的代替。
- 遊戲在按下攻擊約 0.1 秒就結算傷害，刃碰到目標會晚 0.05 秒左右，每輪第三式晚更多。
- 沒有遠距離用的簡化模型。
- 遊戲裡的裝備還沒有對應到仙子的服裝與兵器，要自己呼叫 `equip`、`setLook`。
- 移除原主角的 GLB 後，遊戲不會畫馬。
- 引擎本身不支援顯示卡斷線後恢復，斷線時仍需重新整理頁面。
- 效能只在軟體繪圖環境量過，上線前要在實機（尤其手機）再量一次。
