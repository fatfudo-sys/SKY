# 田地與藥園（XX.fields）

鎮上、宗門、青州散落的小田都撤了，換成五處完整的場景。主角只能種洞府裡的田；這五處是景，可以走進去採靈草，藥園與青州的還會有蟲獸。

| id | 名稱 | 世界 | 樣子 | 蟲獸 |
| --- | --- | --- | --- | --- |
| `town` | 東畈靈米田 | 上界，煙雨鎮東邊 | 一整片水田、田間路、水渠、木閘、草寮、界石 | 無 |
| `sect` | 雲夢靈藥園 | 上界，宗門後坡 | 白牆竹籬、十五畦藥草、遮棚、曬藥架、水井、小亭 | 有 |
| `qzP` | 青州平疇 | 青州平原南邊 | 三十塊稻田、大路、水渠、筒車、草寮、打穀場 | 有 |
| `qzT` | 雲階梯田 | 青州北坡 | 十一階梯田、三道石階、土坎與石坎、竹筧引水 | 有 |
| `qzN` | 北岸稻田 | 青州北岸農家旁 | 六塊小田 | 無 |

## 對外介面（`src/xx/05-fields-early.js`，座標都是世界公尺）

- `F.areas[id]` → `{ id, name, world: 'up'|'qz', poly: [[x, z]…], bbox: [x0, x1, z0, z1], c: [x, z], pest }`
- `F.areaAt(x, z, margin)` → 所在的區或 `null`；`F.inside(x, z)` → 真假；`F.edgeDist(id, x, z)` → 離邊幾公尺，裡面為負
- `F.kindAt(x, z)` → `'paddy' | 'bund' | 'path' | 'bed' | 'riser' | 'dry' | null`
- `F.ground(x, z)` → 腳下高度或 `null`（這裡沒有自己的面，用 `hAt`）。田面是模型，地形的方格壓在下面 0.3–1.8 公尺，**放東西要用 `F.ground` 或 `XX.groundY`，不要只用 `hAt`**
- `F.slots(id)` → 靈草的點；`F.spawnPts(id)` → 蟲獸的點（埂上、路上、乾邊，不在水裡）
- `F.free(id, 'herb'|'pest', { rnd, avoid: [{ x, z }…], gap, from: { x, z }, min, max })` → 隨機一個空的點 `{ x, y, z }`，找不到回 `null`

妖怪的落腳照舊走 `hAt` 與 `XX.arch.groundAt`；後者在田裡會回報田面（`99-s-field-4-join.js`）。

## 檔案

- `05-fields-early.js` 版面、整地、介面。上界經 `XX_heightFn`，青州經 `XX.qmLate`，都不動用場景的亂數
- `99-s-field-1-ground.js` 田埂、田坎、石階、石徑、藥畦（青州建築套件）
- `99-s-field-2-crop.js` 稻與草（`RICE`）、水面（`WATER`）、白鷺；各畫質的距離在 `F.crop.cfg`，每幀的量在 `F.crop.stats`
- `99-s-field-3-props.js` 屋舍、農具、夜燈、人；舊田的小景
- `99-s-field-4-join.js` 腳下、移樹、尋路、舊存檔救援
- `79-map-ink-2c-fields.js` 輿圖上的田塊與地名

## 規矩

- 地形方格是 2 公尺，田埂只有 0.7 公尺寬：方格一律壓到田面以下，看得見的都是模型；邊界外 1.3–5 公尺接回原地
- 梯田的田坎是 `terr.S(k, u)` 一條條曲線，階高 1.5 公尺，最上一道順著原來的等高線；土坎走不上去，走石階
- 季節看 `XX.farm.season()`：春秧、夏綠、秋黃、冬茬；靈米四季常青，夜裡穗尖微亮。測試用 `F.seasonTest = 0…3` 固定
