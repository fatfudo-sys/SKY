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
