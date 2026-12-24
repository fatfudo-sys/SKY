# 漣月：主角的身體

主角是本專案的原創角色「漣月」。外形、貼圖、動作都由程式碼生成，沒有任何外部模型或素材。
（她的程式碼不得推送到公開的儲存庫；只能留在本機分支，除非專案擁有者另有指示。）

## 1. 檔案

| 檔案 | 內容 | 誰會改 |
|-|-|-|
| `src/lianyue/` | 她自己的 ES 模組：`anim/` 動作、`parts/` 部件、`custom/` 造型、`sword/` 兵器、`core/` 骨架與卡通材質、`gl/` 小型渲染器、`avatar.js` 對外 API | 動作、造型、兵器作者 |
| `src/lianyue/index.js` | 打包進遊戲的唯一入口：遊戲用得到的東西都從這裡匯出 | 需要新的匯出時 |
| `src/lianyue/ui/` | 她原本頁面的創角介面，**只供參考**，沒有打包 | – |
| `tools/bundle-esm.mjs` | `bundle(entry,{strip}) → {code, modules, bytes}`；自製打包器，無相依。支援 import／export 的一般寫法與 `export * as` | – |
| `src/engine.html` | 只有薄薄一層 `HERO` 介面與 `heroUpdate(dt)`／`heroDraw(pass,target)` | 盡量不要改 |
| `src/xx/51-hero-acts.js` | **狀態 → 動作的對照表**（`XX.heroActs`、`XX.heroTune`），沒有邏輯 | 動作作者 |
| `src/xx/51-hero-body.js` | 接點：光、分段建立、狀態機、位置、繪製、快照與殘影、造型與兵器、替身。唯一碰得到漣月內部的檔案 | 渲染／效能 |
| `src/xx/82-creator.js` | 創角的「容貌」卷頁（`renderLook`） | 創角作者 |

其他模組一律透過 `XX.heroBody`（引擎裡叫 `HERO`，同一個物件）。

## 2. `XX.heroBody`

讀取（每幀更新）：

| 欄位 | 說明 |
|-|-|
| `ready` | 可以畫了。之前 `standin` 是 `'fig'`（程序化人物頂替）或 `'kid'` |
| `kind` / `stage` / `progress` / `stats` | `'none'｜'lianyue'｜'fallback'`；`'parts'｜'gpu'｜'ready'｜'failed'`；0..1；建立耗時 |
| `whenReady` | Promise：`true`，或建立失敗時 `false` |
| `matrix` | 4×4 世界矩陣（`Float32Array`） |
| `hand` | 右手世界座標 `[x,y,z]`；還沒好時 `null` |
| `blade` | 握在手上時 `{base,tip}`，否則 `null`；`trail` 0/1：這一刻要不要刀光 |
| `board` | 御劍：`{w, hilt, tip}`，`w` 0..1 |
| `hold` | 目前單次動作佔住身體的秒數；`height` 1.69 |

寫入（別的模組給她的）：

| 欄位 | 說明 |
|-|-|
| `visible` | 設 `false` 隱藏（第一人稱視角、換裝遮蔽），陰影與倒影一併消失；替身也會跟著藏 |
| `lift` `roll` `pitch` | 離地高度、側傾、前傾（50-player 每幀寫） |
| `expr.smile` `expr.kiri` `blink` | 表情；引擎會自己慢慢收回去 |
| `light` | `{dir, sun:[r,g,b], shade:[r,g,b]}`（顯示值）覆蓋她受的光；`null` 回到場景光。創角畫面用它 |
| `lookTarget` | `[x,y,z]` 要她看的地方；`null` 自動（鎖定的敵人、展示鏡頭） |

函式：

- `play(name, {rate, t0, hold})`、`stop()`、`clipDur(name)`：`name` 是 `XX.heroActs` 的鍵。`XX.playClip / stopClip / hasClips` 是同一件事的舊名稱。
- `setLook(look, {live})` → Promise。`look = {outfit, hair, colors, body, face}` 是**整套**造型：沒寫的欄位回到她原本的樣子，`null` 全部還原；不合法的值會被忽略。
  `live:true` 給拖曳中用（不重算表情位移），放手後要再不帶 `live` 呼叫一次。連續呼叫只做最後一次。`height` 會跟著身高滑桿變。
  `look` 讀目前造型；`preloadLook(look)` 先建好但不穿；`lookTables()` → 目錄（`OUTFITS HAIRS DYES EYES FACES MOUTHS BODY HANDLES RANGE`）、色票（`PALETTE dyesOf SCHEMES LOOKS`）、兵器（`SWORDS ELEMENTS TIERS`）。
- `faceDot(id, side)`、`faceAxes()`、`facePull(id, side, v0, 世界位移, 視線)`：創角頁把拉點釘在臉上、拖曳時反解用。
- `setWeapon({id, tier, elements} | 'id' | null)`：`null` 依裝備自動選（見第 2.1 節）。`weaponCache()` 給量測。
- `snapshot({w, h, focus, size, yaw, pitch, light, ss})` → 透明底 canvas（頭像、紙娃娃、名帖）。`focus` 身高比例 0..1，`size` 畫面高幾公尺，`yaw` 0 是正面。
- `ghost()` 拍下現在的姿勢；`drawGhosts(life, colA, colB)` 在晚期特效裡畫殘影。
- `avatar`：漣月本體（`src/lianyue/avatar.js` 的物件），**只給測試與工具用**。

事件：`charReady`（她第一次可以畫時）。

### 2.1 造型存檔、兵器與法衣

- 存檔鍵 `hero` 多了 `look`，`v` 仍是 1。只記跟她原本不同的地方；`null`＝原本的銀髮。`XX.hero.fixLook(l)` 清理外來造型（不需要漣月的程式先載入），
  清單 `XX.hero.LOOK_KEYS` 要跟 `src/lianyue/custom/` 一致，`node tools/test-hero.mjs` 會比對。
- 舊人物：存檔沒有 `look` 欄位時，`XX.hero.dnaToLook(dna)` 單向轉一次（髮色、膚色、瞳色、唇眉、眼型臉型嘴型、髮式、身高身形、門派衣色）。只轉玩家改過的項目；
  沒改過髮色的舊人物用她的銀髮。她沒有的項目（花鈿、腮紅、異色瞳、髮長、耳形、玉珮等）留在 `dna` 不動。之後以 `look` 為準，不會再轉。
- 兵器：`src/xx/51-hero-gear.js`（`XX.heroGear`）。122 件生成兵器逐一列名，固定的 `eq_wp_*` 也列了；沒列到的先看字面、再看類別。品階 0–4 → 凡黃玄地天。
  `XX.heroGear.weaponOf(裝備編號)`、`lookup(名稱, 類別)`。**加新兵器**：把名稱寫進 `BY`，跑一次測試。招式熟練、數值仍看 62-realm 的 `weaponType()`，沒有改。
- 屬性：她原本有金木水火土，另加冰、風、雷、禪、毒（`sword/elements.js` 的 `k` 6–10）。刻紋各自一套；劍氣與光點借用五行的動法，所以著色器只多一點。
- 法衣：不換款式，只由五行與品階推出一組顏色，疊在玩家**沒有親自染過**的色槽上（`avatar.setOverlay`），不進 `look`、不存檔。`XX.heroGear.tintOff = true` 可關掉。
- 創角／易容（`82-creator.js`）：衣裳、髮型、容顏（眼睛／口鼻／臉型，可直接拖臉上的圓點）、身形、命格五頁。仙籍卡的人像用 `HERO.snapshot`，不再從畫面截圖。

## 3. 每一幀

`heroUpdate(dt)` → `HERO.tick`：狀態機選動作 → 擺位置 → `avatar.update`（骨架、彈簧、表情）→ 更新 `hand/blade/board`。
`heroDraw(pass, target)` 由引擎在固定的六個地方呼叫：

| pass | 時機 |
|-|-|
| `shadow` | 影子貼圖的主角投影 |
| `opaque` | 場景不透明物之後（MSAA），含描邊 |
| `sheer` | 天空、瀑布之後：薄紗、眼鏡這類半透明部件 |
| `reflection` | 水面倒影（畫質階梯降級時略過） |
| `sheerLate` | 水面之後。只有「她身後看得到水」時改在這裡畫薄紗，否則水會把它擋掉一塊 |

渲染器自己保存、還原用到的 GL 狀態（`renderInto`）。場景的陰影、霧、海拔霧、雲影、水面剪裁是同一份 `COMMON` 著色器碼
（識別字加 `hk_` 前綴）掛進她的材質：`setHost({glsl, uniforms})`。她的卡通色階維持自己的；`feed()` 每幀把 SKY 的太陽與天光換算成
主光色與陰影色，夜裡各有最低亮度（`HERO.cfg.face / shade`），所以深夜臉仍看得清楚。

## 4. 建立不擋載入

世界準備好、標題畫面出來之後才開始：部件一個一個做，超過每幀預算就讓出一幀；接著 `renderer.warm()` 依序送編譯 → 等驅動平行編完 →
取用程式 → 上傳貼圖 → 上傳幾何，每幀只花 `cfg.budget` 毫秒（標題畫面 `budgetTitle`；很慢的機器放寬到幀時間的 `share`）。
這段時間由替身頂著；建立失敗時替身一直留著，主角不會隱形。換裝、換兵器後也走同一個暖機。

`cfg.tex` 是各畫質的貼圖倍率（建立時決定，遊戲中換畫質不會重做貼圖）；`cfg.outline` 設 0 可以關掉描邊，省下將近一半三角形。

## 5. 加新動作

1. 在 `src/lianyue/anim/clips.js` 加片段（單次動作要命中時放 `events: [[秒, 'attack:hit']]`）。
2. 在 `src/xx/51-hero-acts.js` 把對應那一列的 `clip` 換成新名稱，`fit` 改成 `'own'`，刪掉 `want`；需要時調 `t0 / speed / end / hitAt`。
3. `tools/look.mjs --hero` 截圖（`XX.debug.step` 在這個工具裡會連身體一起推進）。

還缺專屬動作的（表裡 `fit: 'near'`，`want` 寫了規格）：踩水、划水、騎馬、撐篙、起跳上升段、二段跳、落地、後閃、蓄力、短施法、倒地、
採藥、採礦、說話。

## 6. 量測（軟體算繪，沒有真實顯示卡或手機）

| 項目 | 數值 |
|-|-|
| 三角形（霜月羽衣＋雲鳳垂鬟＋木劍） | 主體 162,627；描邊 157,198 |
| 繪製呼叫 | 主畫面 58（主體 30＋描邊 28）、薄紗 1、每張主角影子 29、倒影 32；素紗仙裙：39＋11、影子 19 |
| 著色器程式 | 37（只看預設造型與木劍；換過造型後累積到 57） |
| 貼圖／幾何 | 21／44 |
| 片段著色器 uniform 向量（宣告上限） | 99（手機下限 224）；varying 最多 10（下限 15） |
| 建立時間（單獨跑，軟體算繪約 2 FPS，低畫質） | 部件 10.0 秒＋上傳編譯 2.7 秒，都分散在幀間；最長一次停頓 0.23 秒（部件）、0.35 秒（上傳）。中畫質同條件為 24.9＋14.6 秒。同時跑多個瀏覽器時量到 0.54 秒 |
| 成品大小 | 7.33 MB（其中漣月 1.46 MB；舊版約 7.3–7.6 MB） |

真實顯示卡與手機上的幀率、編譯時間、記憶體都還沒量過。

## 7. 已知限制

- 遊戲中換畫質不會重做她的貼圖；重新整理後才套用。
- 殘影是面向鏡頭的剪影看板（192×256），不是重擺姿勢的模型；相機快速繞行時看得出是平面。
- 創角目前只開放服裝與髮式；染色、體型、臉型的資料與檢查已經在（`custom/`），缺介面。
- 儲存庫的歷史裡仍有舊主角模型的檔案；這個分支只清掉了目前的檔案與成品。
