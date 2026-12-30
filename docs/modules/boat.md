# 飛舟：模型、泊台、繪製（99-s-boat-1…4）

系統（發放、改裝、升階、駕駛）是另外的檔案；這裡只有「看得到的」。設計：`docs/design/BOAT_PLAN.md`。

| 檔案 | 內容 |
|---|---|
| `99-s-boat-1-parts.js` | `XX.boatKit`：寫入器 `B`（青州的 `Bld` 加上骨、換色槽、會動的方式、組裝先後）、圓管、方料、羽片、燈、船首飾、武裝、陣盤、裝潢 |
| `99-s-boat-2-hulls.js` | 目錄（顏色、船材、五行、裝潢）、`clean(spec)`、四階船型 `build(b, spec, lod)` |
| `99-s-boat-3-dock.js` | `XX.boatDock`：渡雲泊台、鑄舟爐、蓋布小舟、纜繩；碰撞與地面 |
| `99-s-boat-4-gl.js` | `XX.boatGL`：著色器（完整＋精簡）、影子、光暈與尾跡、面板畫面 |

## 設定（一艘船只由這個物件決定）
```js
{ grade: 1..4, name: '青萍', lv: {core, hull, sail},            // 等級 0..grade*3；每 3 級換一次外觀
  eq: {ward: 0..4, hold: 0..4, arm: {kind: 'bow'|'cannon', q}, wing: 3|4, array: 4},   // 品級；該階裝不上的自動忽略
  deco: ['lamp_lotus', 'tea', …],                                 // BK.DECOS；燈、船首飾、尾跡各取第一個
  col: {hull, sail, trim, lamp},                                  // 0..11（BK.COLOURS）或 '#rrggbb'；不填＝該階預設
  mat: 'pine'|'bamboo'|'iron'|'jade'|'copper'|'star', el: ''|'木'|'火'|'土'|'金'|'水' }
```
`BK.clean()` 永遠回傳畫得出來的設定。`BK.synergy(spec)`：船材生屬性時船板有流光。

## 船
```js
const b = XX.boatGL.make(spec);  b.set(spec)          // 換顏色、船材、五行、船名：不重建網格
b.pose({x, y, z, yaw, pitch, roll, sail, wing, speed, turn, boost, shield, hurt, build, lamp, core, bob})
b.anchors  // helm board[] bow stern gun[] crew[] seat[] name core（船身座標；b.world(p) 轉世界）
b.walk = true   // 停著時甲板可以站、船舷有碰撞；飛行中關掉
b.show(on); b.free();
```
- `y` 是甲板高度。`yaw` 船頭方向（引擎慣例），`pitch > 0` 抬頭，`roll > 0` 右舷下沉。`sail` 0 收 1 滿；`speed` 0..1 帶動旗、帆、尾跡；`build` 0..1 零件由下而上飛來組合。
- 形狀相同的船共用網格（`BK.shapeKey`）。`make` 當下只建遠景，近、中景每幀 2.5–4 ms 分段建；切換設定時先沿用最接近的一級。
- `XX.boatGL.peer(id, spec, pose)`：別人的船（最多中景、第五艘起只到 220 公尺且無光暈）；`pose = null` 移除。
- 小圖 `portrait(spec, {w, h}, {yaw, pitch, zoom, night, wing, sail})` → 透明底 canvas（同步，會停一下）。轉盤 `const v = view(canvas, spec)`，每幀 `v.render()`，`v.yaw`／`v.pitch`／`v.zoom` 直接改，結束 `v.free()`；非同步讀回，畫面晚一兩幀。

## 泊台
`XX.boatDock.berth(grade)` 直接餵給 `pose`；另有 `arrive board keeper forge furnace hover lookout`。船在泊位時自動出現纜繩。
`XX.boatDock.covered`：預設泊位沒船就放蓋著油布的小舟；**交船之後系統要設成 `false`**，否則船飛走時它會再出現。

## 頂點與著色器
第 5 號屬性 `[骨, 掛點以下的距離, 換色槽 | 動法 << 3, 組裝先後]`。五行裝飾五套都在索引尾端，只畫作用中的一段。文字與船徽一張 1024² 單色圖（船徽＝船名第一個字），每個船名一張、最多 7 張。
繪製標籤 `boat:draw`（GPU 分組 9）、`boat:shadow`、`boat:glow`。

## 三角面（只算作用中的五行；素船／全裝備）
| 階 | 近 | 中 | 遠 |
|---|---|---|---|
| 黃 | 9.8k／17k | 4.3k／7.8k | 0.4k |
| 玄 | 20k／33k | 7.6k／14k | 0.7–0.9k |
| 地 | 41k／58k | 15k／24k | 2.1–2.6k |
| 天 | 51k／72k | 21k／32k | 3.3–4.2k |

比規劃 §13 的上限高（近景約 1.2–2.3 倍），換來木板、欄杆、羽片都是真的形體。低畫質 10 公尺外就用中景；目標機量過不夠快時，先縮 `99-s-boat-4-gl.js` 的 `NEAR`，再減 `99-s-boat-1-parts.js` 的 `fk`（中、遠景圓形段數）。

---

# 飛舟：系統（99-s-boat-5…9、99-zp-7-boat.js）

| 檔案 | 內容 |
|---|---|
| `99-s-boat-5-core.js` | `XX.boat`：數字表 `T`、存檔、舊檔轉換、能力 `stats()`、評定 `score()`、缺什麼 `missing()`、動手 `A.*` |
| `99-s-boat-6-fly.js` | `XX.boat.fly`：召來、登船、駕駛、停泊、回泊台、武裝、受損、船上畫面 `#btHud`、觸控鈕 `#btPad` |
| `99-s-boat-7-panel.js` | 整備畫面 `#btK`、取名 `#btN`；`openPanel(頁, {at, sub, sel})` |
| `99-s-boat-8-sky.js` | `XX.boat.sky`：妖禽、仙鶴、弩矢靈炮、光環、流雲靈光、飛行途中的相遇 |
| `99-s-boat-9-scene.js` | 放映機與短片：旅程 `trip(地點)`、途中六種遭遇、領舟 `giftScene`、升階 `gradeScene`；`filmSkip()` |
| `99-zp-7-boat.js` | 沈千帆、`handover()`、試航、三件差事、鐵無鋒的選項、渡口、儲物艙、同行、連線外觀、繫舟石、引路 |

測試用：`XX.boat.nextEvent = 'bird'`（bird／storm／rob／lost／log／crane）指定下一趟的遭遇；`node tools/test-pad.mjs --only boat` 走一遍手把。

## 流程
第二章第一回第六步找沈千帆 → `handover()`：**先 `give()` 並存檔**，再演領舟、取名（關掉就用預設名）→ 登船有兩圈光環（可不理）→ 自己飛或開地圖。領到之前地圖寫「搭宗門渡船」，功能相同。
升階：評定到（90／200／330）→ 鐵無鋒「給飛舟升階」→ `A.grade()` **付款、升階、存檔在同一瞬間**，之後才演；略過不影響結果。

## 存檔
`XX.save` 鍵 `boat`；`clean()` 逐欄檢查，壞的換預設、超過該階上限的壓回。舊檔 `ch2.boatTier`：2、3 直接是同階的船；1 且劇情已過領舟才有船，等沈千帆取名。`boatTier` 仍同步寫（最高 3），給還在讀它的模組。
在船上存檔時，位置寫的是上一次停船處（`fly` 包住 `XX.save.set('pos')`），不會記在半空。旅程付出與結果在出發時就定（`enc.pend`），中途關掉不重擲。

## 能力真的用在哪裡
航速、加力、轉向、加速 → `fly.steer`；旅程時間看階（12／10／8／6 秒，同一天第二次起 3 秒）。船體、減傷 → `B.hurt()`。武裝 → `sky.shot`。儲物艙 → 採集事件多給一份（`extra`）。聚靈陣盤 → 船上內力回復。五行 → `stats()` 各一條。

## 操作
- 鍵鼠：W/S 進退、A/D 轉、空白升、X 降、Shift 加力、左鍵武裝、F 停泊、T 召舟（或回泊台上船）、N 地圖。
- 手把：左搖桿、A 升、B 降、X 武裝、LB 加力、Y 停泊；全部單鍵。`83-gamepad.js` 的 `play()` 先問 `XX.boat.padKey(i, down)`。面板列在 `RT_`：`btK btN btE btS`。
- 觸控：左搖桿與 `#btPad`。

## 事件
`boatGet(階)`、`boatUp(項, 級)`、`boatGrade(階)`、`boatChange`、`boatBoard`、`boatLand(dock|moor)`、`boatTrip(地點)`。

## 給別的模組
- `XX.boat.have / grade / name / aboard / film / why()`（現在不能召的原因，空字串＝可以）。
- 換地點用 `ch2World.travel(nid, 'boat')`；`99-qingzhou.js` 先問 `XX.boat.trip(nid)`，接手就回 `true`。船直接滑進該地的泊舟台（`XX.qzTravelBerth(id, 船長)`，見 `travel.md`），主角在左舷台面下船。
- 洞府：物品 `dock_home`（種類 `fc_dock`）綁在設施 `dock`；`openPanel('view', {at: 'home'})`。
- 連線：`netState()` 用現有的 `state` 欄位送 8 個字（階、三色、船材、五行），`netSpec()` 解回；伺服器不用改。舊版客戶端看到的只是站著的人。

## 注意
- 短片期間 `XX.state` 是 `menu`（時間照走），`body.bt-scene` 藏起畫面；要藏新的浮動元件，加進 `#btScss` 第一條。
- 天空的光在完成的畫面上畫（`drawFxLate`），沒有深度緩衝，著色器自己讀 `uSceneD` 遮蔽。
- 掌舵（`fly.steer`）：往前看六點加兩側，算出要多快才爬得過去，太陡就先慢下來再升（最快 30 公尺／秒）。貼著尖峰起步仍可能擦到一下子。
- 高空藏著試煉塔與秘境島（y150 附近），人一靠近就會被送走；`zones()` 讓船在外圈就繞開。新的高空場景要加進這裡。
- 進室內、傳送都會讓人下船，船回泊台。停泊前 `berthAt` 看船頭船尾，旁邊高出 4 公尺以上就不停。
- 旅程的起點與終點用 `hullTop` 量整段船身底下的最高處，船不會從屋裡或山裡起飛。
- 停在泊台時帆是 `.78`（遠遠認得出是船），登船才全開。
