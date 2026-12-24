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
| `board` | 御劍：`{w, hilt, tip}`，`w` 0..1；是她腳下那把劍（`avatar.board(a, b)`），不一定是手上的兵器 |
| `woken` | Promise：她的程式與部件都備妥（載入畫面等的就是它），失敗也會放行 |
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

事件：`charReady`（她第一次可以畫時）；`charLevel`（換畫質後新的身體換上時，附級別名稱）。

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

渲染器自己保存、還原用到的 GL 狀態（`renderInto`）。瀏覽器有記著的值（綁定、開關、程式、VAO）照樣讀；沒有快取、讀一次就要等顯示卡程序的值
（顏色與深度遮罩、混合函數、剔除面、多邊形偏移…）改用呼叫點講明的固定值 `renderer.hostState`（`51-hero-body.js` 的 `HS`）。
**改動引擎在這六個呼叫點之前的 GL 狀態時要一起改 `HS`**，否則畫完她之後會還原成舊的值。沒設 `hostState` 時仍逐項讀回（測試頁用）。
場景的陰影、霧、海拔霧、雲影、水面剪裁是同一份 `COMMON` 著色器碼
（識別字加 `hk_` 前綴）掛進她的材質：`setHost({glsl, uniforms})`。她的卡通色階維持自己的；`feed()` 每幀把 SKY 的太陽與天光換算成
主光色與陰影色，夜裡各有最低亮度（`HERO.cfg.face / shade`），所以深夜臉仍看得清楚。白天受光面有上限 `sunMax`，白衣銀髮才留得住摺痕。
肌膚與頭髮用自己的一份光（`G.uSkinSun / uSkinShade / uHairShade`，`toon.js` 與 `batch.js` 的 `//LIGHT`）：天光偏藍偏暗，直接乘在膚色上會變成褐色，
所以肌膚背光至少是受光的 `cfg.skinShade` 倍、頭髮 `cfg.hairShade` 倍，並往中性色靠。
衣服的陰影色本身已經偏藍，再乘藍天光會變成一身藍白，所以背光是天光的 `cfg.shadeK` 倍、往日光的灰靠 `cfg.cool`。
輪廓光 `G.uRim` 每幀跟著日光的顏色與亮度（`cfg.rim`）；她在畫面上只有幾十個像素高時（手機、低畫質），髮絲與衣褶處處都是邊緣，
會把整個人洗白，所以依她的畫面高度收到 `cfg.rimFar`。

涉水時：水花圈套在腿邊（引擎的 `uSwim`，半徑依服裝），`sheerLate` 的薄紗在水面以下的部分不畫（`uWatY`）。
劍光（引擎的 `SWT`）只取刃尖起 `SWT.w` 公尺，前後緣與內緣淡出，並稍微蓋住底色，淺色石地上仍看得出兵器的顏色。

## 4. 建立不擋載入

載入畫面的最後一階段有一步「喚醒漣月」：`XX_heroBoot()` 解開她的程式、把部件排進佇列，這是唯一會擋住開場的一段，計入百分比。其餘照下面的方式在標題畫面後分幀做。
玩家比她早進場時先看到替身；她好了以後不是瞬間換掉：替身淡出（人物的 `fig.fade` 0..1），她在 0.9 秒內由腳往上顯現（著色器 `uShow`），然後才收掉替身。

世界準備好、標題畫面出來之後才開始：部件一個一個做，超過每幀預算就讓出一幀；接著 `renderer.warm()` 依序送編譯 → 等驅動平行編完 →
取用程式 → 上傳貼圖 → 上傳幾何，每幀只花 `cfg.budget` 毫秒（標題畫面 `budgetTitle`；很慢的機器放寬到幀時間的 `share`）。
這段時間由替身頂著；建立失敗時替身一直留著，主角不會隱形。換裝、換兵器後也走同一個暖機。

`renderer.warm()` 的回傳值是驅動不接受的程式。身體用到的（臉、衣、髮的本體、薄紗）有一支不行：第一次建立就放棄她、留替身，`XX.errors` 記下程式名與驅動訊息；
換裝、換畫質時則丟掉新的、舊衣照穿。描邊、光環、兵器光效不行只記一筆，其餘照畫。
每幀更新丟出例外時先 `avatar.heal()`（清掉疊加層、過場、彈簧）再試，連續二十次才換替身；`fail()` 會停掉 `tick/draw` 並釋放資源。

部件的 `build(ctx)` 是**非同步**的：每做完一小塊就 `await ctx.rest()`，用滿 7 毫秒會讓出一幀（遊戲以 `onPause` 接管節奏）。寫新部件時，
每個大迴圈之間放一個 `rest()`；網格簡化在 Web Worker 裡做。換裝時新衣先暖機（`avatar.beforeShow`）才換上去，舊衣一直穿到那一刻。

### 減重：`core/detail.js`

| 級別 | 用在 | 近看／遠看／投影容差 | 貼圖 |
|-|-|-|-|
| `ultra` `high` `med` `low` | 遊戲同名畫質（手機為 `low`） | 每級一組公尺數（`tol` `far` `low`） | `tex` 倍率、`layer`／`mask` 陣列邊長 |

- `LY.setDetail('low')` 決定**之後建立**的人物用哪一級；遊戲換畫質時 `51-hero-body.js` 在背景用新級別重做一個、暖好機再換上，造型、兵器、
  姿勢照舊，完成時發 `charLevel` 事件（`HERO.level` 是目前級別）。自動畫質升級要穩定 12 秒才重做。
- 每個網格有三份索引：近看、遠看、投影與倒影。`avatar.distance(公尺)` 每幀選前兩者（3.4 公尺以外用遠看，回到 3 公尺內切回；拍快照用 0）。
- 臉、手、會互相疊得很近的布與髮束容差另外收緊：整種材質寫在 `FINE`，單一零件用 `rig.add(…, {lod: .12})`（越小越細）。
  新部件若在低畫質看到裡層或描邊透出來，就是要加這個。`solo: true` 讓零件不併入批次。
- `core/batch.js` 把同類材質併成一支程式：材質參數、換色鍵都查表，貼圖放進陣列；放不下 `ROOM` 個 uniform 向量就另開一支。
  材質的 `hook.shade` 可以照舊寫 `uKs[n] / uKt[n]` 與 `#ifdef USE_TINT`。
- 圖層：0 主體、1 描邊、2 投影替身、3 倒影替身。合併後 `rig.meshes` 不再有每個零件的名字（頭部的 `head_*` 例外）。
- 彈簧：`low` 每秒 60 步、解一次；`med` 90／2；`high` 以上 120／2。

## 5. 動作

- `anim/clips.js` 循環與舞袖；`anim/moves.js` 各兵器三式；`anim/actions.js` 跳、落地、閃避、游泳、受擊、倒地、復生、採集、說話；`anim/casts.js` 短施法、蓄力、連斬、突刺、劈鑿（八份：空手＋七種兵器，名稱 `類別_動作`）。
- 加新動作：在上面其中一個檔案加片段（要命中時放 `events: [[秒, 'attack:hit']]`），再到 `src/xx/51-hero-acts.js` 加一列或換掉 `clip`；欄位說明在該檔開頭。
- 招式用哪個動作由 `castClip(sk, cast, big)`（`src/xx/50-player.js`）決定。
- 奔跑（超過 `heroTune.runTop`）、騰空、御劍時，有 `layer`／`fly` 欄的動作只動上半身：`avatar.layer(名稱, { speed, t0 })`，`avatar.unlayer()` 收掉，`avatar.layered` 查詢。軀幹朝向照招式設計，不受底下骨盆影響。整圈旋身的招式不適合疊，請另指一個。
- `avatar.grip()`：兵器立刻到手。片段加 `free: 1` 表示這段時間兵器離手（收在背後或懸浮）。
- 跑步步幅 = `gait.step × (速度 / gait.speed)^gait.pow`；`pow` 越接近 1，步頻越不隨速度增加。
- 游泳片段的原點在水面下 1.15 公尺，`place()` 不再另外傾斜身體。划水時身體斜著（`actions.js` 的 `TILT` 傾角、`SINK` 再沉多少），頭與肩在水面上，約三分之二在水下。
- 御劍：腳下的劍由腳的骨頭算位置（`avatar.js` 的 `underfoot()`），傾斜、爬升、轉彎都跟著腳，不會離腳。劍與刀踏自己的兵器（`RIDE`）；棍、杖、大刀、空手另召一把相稱的飛劍（`STEED`），原來的兵器留在背上。加新的兵器種類時要在兩者之一登記。
- 打坐：收好的兵器從背後或腰間移到膝上橫放（`LAP`、`lay()`），隨坐下的程度過渡；長兵器同樣橫在膝上。打坐時升級會先起身慶賀再坐回去；身上的持續傷害會打斷打坐（遊戲規則）。
- 急停 `stop`：跑著放開方向鍵、速度掉到走路時播 `brake`；又按方向鍵就立刻讓開。撞牆停下（鍵還按著）不播。
- 倒地：飛行中先離開飛劍，離地超過 1.2 公尺先往下掉，碰到地面或水面才播 `death`；兵器收回鞘。動作被別的事收掉也會補播。
- 後閃時保持朝向（`E.back`），任何出招立刻把朝向還給遊戲。
- 伏地時（片段的 `lay`）身後的裙幅往身體背面托（`springs.js` 的 `over`）；坐姿的布面落點（`skirt.js`、`veil_skirt.js`）只在上身直立時啟用。
- 採集：`gatherXp` 事件多帶 `meta`（`x, z`）；角色會轉向採集物。來源 `rock` → 劈鑿，`tree` → 劈鑿，`node` → 採藥（在水裡則是掬水）。採集點與看得見的東西不在同一處時（紫晶簇的落腳點），節點的 `at` 是要面向的位置。邊跑邊採只動上半身。
- 沒有鋤、鎬、釣竿的模型；`bow / wave / spin / cast` 已登記但沒有按鍵觸發。

## 6. 量測（軟體算繪，沒有真實顯示卡或手機）

霜月羽衣＋雲鳳垂鬟＋木劍，主畫面一次、含描邊與兵器：

| | 減重前 | `high` | `med` | `low` |
|-|-|-|-|-|
| 三角形，4 公尺外（遊戲鏡頭） | 300,058 | 144,205 | 77,029 | 42,657 |
| 三角形，特寫 | 300,058 | 180,123 | 102,849 | 75,074 |
| 繪製呼叫 | 59 | 20 | 19 | 19 |
| 著色器程式 | 29 | 16 | 16 | 16 |
| 貼圖 | 157.7 MB | 45.6 MB | 32.8 MB | 18.6 MB |

素紗仙裙＋涵煙髻在 `low` 是 29 次繪製、51,542 個三角形、22 支程式、9.8 MB（薄紗各層要分開排序，併不到 20 次）。
連換 20 次造型與兵器，貼圖、幾何、程式、記憶體都持平。`avatar.update` 的彈簧部分 `low` 約為 `high` 的一半。
審查後重量（遊戲鏡頭、陸上、霜月羽衣）：主畫面 `low` 42,653、`med` 82,575、`high` 148,943 個三角形，19～20 次繪製；影子另加 2.5k／5k 個。
低畫質每幀骨架與彈簧約 0.7～1 毫秒、繪製呼叫約 3～4 毫秒（含軟體算繪）；讀 GL 狀態約 60～80 次、合計 0.1 毫秒，全是瀏覽器有快取的值。
最大的程式用 190 個 uniform 向量（手機下限 224）、5 個取樣器。
真實顯示卡與手機上的幀率、編譯時間、記憶體都還沒量過。

## 7. 已知限制

- 遊戲中換畫質會在背景重做一次身體，期間兩份並存，記憶體短暫升高。
- WebGL 內容遺失後的還原只在測試頁驗過，沒有在遊戲裡驗過。
- 殘影是面向鏡頭的剪影看板（192×256），不是重擺姿勢的模型；相機快速繞行時看得出是平面。
- 連線時朋友看到的是一般的低模女子（衣色取與主色最近的一種），不是漣月本人。
- 靠牆打開裝備頁或易容時會暫時把她轉向開闊的一側，關閉後轉回。
- 儲存庫的歷史裡仍有舊主角模型的檔案；這個分支只清掉了目前的檔案與成品。
