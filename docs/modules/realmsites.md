# 四大祕境場地底座（XX.rsite）

版面、尺寸、租金、礦石表：`docs/design/REALM_SITES.md`。程式：`98-rsite-ground.js`（版面、洞穴數學、地形）、`99-rsite-1-core.js`（引擎）、`99-rsite-1b-shells.js`（礦洞與四個祕境的底）。
場地製作者各自開新檔 `99-rsite-2-dan.js` … `99-rsite-6-in-huo.js`，不改底座；底座缺什麼先說一聲。

```js
const XX = window.XX, R = XX && XX.rsite, K = XX && XX.qzKit; if (!R || !K || !K.parts) return;   // 每個檔案開頭
const { L, W, O } = R, M = K.M, P = K.parts;            // L 版面數字、W(u, v) → [x, z]、O 平原原點、M 材質、P 零件
```

## 1. 座標

- 平原：(u, v)，`W(u, v)` 換成世界；東西鏡像（u 大 = x 小），+v = +z = 南。高度 h 換世界：`h + R.O.y`。
- `K.add` 的 x、z 是世界座標（決定歸哪一格串流，務必在物件附近 16 m 內）。`fn(b, lod)` 裡寫世界座標；要用自己的原點就 `b.push(x, y, z, yaw) … b.pop()`。lod 0 近、1 中、2 遠、3 碰撞（`docs/modules/qzbuild.md`）。
- `L.dan / L.mine / L.lake / L.forest`：中心、半徑、高、洞廳 `L.mine.halls`、燈 `L.mine.lamps`、裂縫 `L.mine.crack`、石門 `L.mine.gate`。不要另抄數字。
- 地面高：平原 `XX.qingming.hq(u, v)`（洞裡 = 洞底）；看得見的山坡 `XX.qingming.hv(u, v)`；祕境 `R.realms.huo.h(x, z)`（世界）。

## 2. 建造與群組

```js
K.add({ x, z, k: 'name', grp: 'mine', fn(b, lod) { … } });
```

- `grp: 'mine'`：礦洞裡的東西必加。鏡頭不在洞裡、也不在洞口前方就不串流不畫。洞外的不要加。
- `grp: 'r_huo' | 'r_shi' | 'r_shui' | 'r_mu'`：祕境；經由 `realm()` 的 `add` 會自動加。
- `one: true`：近中遠共用 lod 2 的網格（大塊岩體用）。`solid: false`：不進碰撞。
- 看起來是實心的都要能擋（lod 3 有幾何）；細碎掛飾、草、布用 `solid: false`。鏡頭與主角都吃同一份碰撞，不另寫鏡頭。
- 建造在進平原時分幀跑，一次 `fn` 不要超過 20 ms：太大就分成幾個 `K.add`。

## 3. 岩體與洞穴

```js
R.skin({ x0, x1, y0, y1, z0, z1, cell: 1.07, open: true, f: (x, y, z, c) => …, col, tint, ao, mat, lamps, clip, grp, solid, seed });
```
隱函數 > 0 為石、< 0 為空，自動長出網格、陰影與碰撞。獨立的岩石、巨樹根、鐘乳石柱用 `open: true`；三級共用一份，`cell` 越小面越多（1.07 約每 100 m² 表面 175 面；細部用 .6，範圍要小）。`R.n3(x, y, z)` 是 −.5… .5 的立體雜訊，`R.noise(x, y)`、`R.vn(x, y)` 平面。
`col(x, z)` 每根柱子先算一次，回傳物件給 f / tint / ao；回傳 null 整柱略過。
`mat` 只有 `M.ROCK` 是三向貼圖；樹皮、木頭要給 `uv(x, y, z, nx, ny, nz) → [u, v]`（公尺，v 沿紋理），否則斜面會拉花；`tint` 回傳 [r, g, b]，1 = 原色。

```js
const c = R.cave({ halls: [{ x, z, r, h, H, w }], ways: [{ p: [[x, z, h], …], w, H, w1 }], rough, blend, floor(x, z, h) });
c.at(x, z)  // → { d（< 0 在洞裡，公尺）, h 洞底, H 洞高, w 側壁高 }；回傳的物件會重複使用，要留就自己抄
R.cavern({ cave: c, wall, ground, bump, lamps, grp, … });   // 洞壁洞頂洞底一次長好
```

## 4. 光

- `R.lamp({ x, y, z, R, k, h, c, ck })`：光池、光暈；回傳同一個物件，可再放進 `skin / cavern` 的 `lamps` 把燈色烘進岩壁（低畫質也看得見）。`ck: 7` 是火光跳動；`h: 0` 沒有光暈。祕境裡的燈同樣有光暈（低）與光池（中以上），不需要時設 `R: 0`、`h: 0`。礦洞已有 26 盞，換燈具外形時沿用位置即可。
- `R.mood({ k(e), amb, sun, dir, hor, fog, dark })`：鏡頭在哪裡時換環境光。k 回傳 0…1。洞與祕境都已登記；祕境改自己的 `mood`。
- 洞裡白天燈也亮：`K.dark`（自動）。

### 常明火、彩色火、熔岩、招牌字

- **常明火**（白天也燒）：`b.mat(M.GLOW, 色); b.ck = 7; b.seed(255);`（seed 要在 mat 之後）。`aux` > 0 是會搖的火舌（配合 `sheet` 的 sway = 離炭面高度），色的藍 > .85 時改用自己的顏色（青、紫、白金火）。
- **熔岩**：`b.mat(M.POND, [2, .72, .12]).aux(流速 10–255，公分／秒)`，uv = 橫、順流公尺。
- **冷色的自發光**：`M.GLOW` 的顏色藍 > 紅時照自己的顏色亮（玉綠、水藍、紫晶）；紅 ≥ 藍的照舊是燈火色。`mover` 另可給 `roll`、`pit`（繞自身 z、x 軸轉，水車、井輪）與 `bk`（自發光倍率，逐幀可改：呼吸的玉、會亮的柱）。
- **匾額的字**：`XX.qzKit.WORDS` 圖集改成 8 × 8 格，只可往後加（最多四字）；`P.textBoard(…, K.WORDS.indexOf('碧竹丹宗'), …)`。

## 5. 祕境內部

```js
R.realm('huo', {                       // id 已由底座登記；再呼叫就是補寫，沒寫到的沿用
  mood: { … tier: t => ({ amb, hor }) },      // t = 1、2、3
  build(o) { o.add({ x, z, k, fn(b, lod) { … } }); o.lamp({ x, y, z, … }); o.h(x, z) },   // 全部以鬥場圓心為原點，y = 0 是鬥場
  ring(i, n, r) { return [x, z]; },    // 選用：試煉物件站哪裡（響石柱、藥草、寧神點、星步）
  herb: { x, z }, boss: { x, z },      // 選用：主藥、首領
  hazard(x, z, y) { return .06; },     // 選用：踩到扣幾成氣血並彈回
  tierIn(t) { }, tick(dt, run) { } });
```

- 洞形、起點、鬥場半徑由底座定（`99-rsite-1b-shells.js`）；要改 `cave` 請改那裡，不要從別檔覆寫（洞壁在載入時就算好）。
- 圓內（`R.realms.huo.r`）保持平、空、看得清；柱與擺設放圓外。會動的東西用 `mover` 並加 `grp`。
- 目前重數：`R.run && R.run.tier`。`R.realms[id].inside(x, z, m)`。

## 6. 入口、機關

```js
R.entrance('shi', { r: 4, label: '推開石門', dur: 3, fade: '#0d1410', walk: [x, z], sound: 'hit', yaw: 0, quiet: true,
  open(k, dt) { door.x = x0 - 2.7 * k; } });
```

玩家按互動 → 既有的選單（重數、條件）→ `open` 由 0 走到 1、鏡頭微震、`walk` 引主角走進去、畫面淡到 `fade` → 進場。出來時從 1 退回 0。
位置取自地名 `place`（99-saga-1-engine.js：`dan_furnace`、`mine_gate`、`moon_gate`、`root_gate`）；要挪動改那張表。`quiet: true` 關掉原本的光圈光柱（場地自己有標示時用）。

```js
const door = R.mover({ x, y, z, yaw, r: 4, grp: 'mine', far: 70, build(b) { … 以自身原點建 … }, tick(o, dt) { o.yaw += dt; } });
```
每個 mover 一次繪製，碰撞跟著走；`hide`、`open` 為真就不擋。礦洞石門目前是素面的兩扇 `R.gateLeaves`，礦場製作者把它們 `hide = true` 後換上自己的，再重寫 `R.entrance('shi', { open })`。

## 7. 租房（碧竹丹宗）

`99-rsite-2-rent.js`。只包住丹道掛勾（`XX.craft.setDan`，新版煉丹的 `setPlace('alchemy', …)` 也一併包），煉丹規則、介面、`99-zdan.js` 都不動；它要在 `99-zdan.js` 之前載入。

| 字號 | 房租（靈石／爐） | 地火加成 | 煉至 | 空房 |
|---|---|---|---|---|
| 凡 | 2 | 0 | 凡品 | 東北、西、西南方三間 |
| 黃 | 6 | 2% | 黃品 | 三間 |
| 玄 | 18 | 4% | 玄品 | 兩間 |
| 地 | 45 | 6% | 地品 | 兩間 |
| 天 | 140（沒有天階銘牌加倍） | 8% | 天階 | 一間（正北） |

- 走到爐前按 F → 租下 → 開煉丹畫面；離爐 7 公尺自動退房，沒開爐不收錢。房租加在 `gate().fee`，跟原本的爐火錢一起收；銘牌每品減 3%。
- 沒租房：凡品照舊用隨身小爐，其餘 `gate` 回「先在圓樓租一間丹房」。丹方品階高於房間：「這口爐壓不住」。
- 價錢、加成、說明文字都在 `99-rsite-2-dan-1-kit.js` 的 `G`。木牌上的字是圖集（`二、六、十八…`），改價要一起改 `PR`。
- `XX.rsite.rent`：`{ room(), price(品), take(開間), leave(), board(), ask(開間) }`。

## 8. 區域、出怪、地名

- `qz_mine_cave`（礦洞，優先 4）：最多 6 隻，擊殺算進 `qz_mine`；`qz_danxia_in`（土樓內 r40）安全。
- `R.inCave(x, z)`；`XX.saga.place('mine_hall' | 'mine_crystal' | 'mine_rift' | 'mine_deep' | …)`。
- 刪平原舊景：`XX.qingming.dropOld((u, v, kind) => true / false)`，載入時呼叫（建好之前）。
- 採礦點：`ES.figure({ T: { model: 'ore' }, ore, … })` ＋ `F.addInteractable` ＋ `XX.worldGather`（`91-world-gather.js` 的 ECO 做法）；y 用 `hAt(x, z)`，要等 `XX.qingming.prepared`。

## 9. 舞台與測試

- 網址 `#site=dan | dangate | mine | minegate | lake | forest | huo | shi | shui | mu`（祕境可加重數 `#site=huo3`）；主控台 `XX.rsite.stage('mine')`。
- `R.route(id, [[u, v], …])` 或 `{ realm, p }`：把自己新開的路登記進去，測試會走。
- `node tools/test-realmsites.mjs --file built.html --patience 5 --perf 1 --pics DIR [--only mine,shi]`：沿路線來回走、看鏡頭有沒有隔著牆、量 draws / tris、四個入口各跑一遍。鏡頭一項要用併入 solidcam 分支之後的鏡頭才會全過；底座已用兩者合併的暫存版驗過。

## 10. 實測（軟體繪圖，960×540，日間；draws / 千面）

| 處 | 改版前 low | 改版前 med | 底座 low | 底座 med |
|---|---|---|---|---|
| 丹宗抵達點 | 153 / 309（舊點，看廳堂） | 207 / 394 | 319 / 737（新點，看向主脈遠景） | 300 / 626 |
| 丹宗前庭 | — | — | 127 / 226 | 130 / 167 |
| 礦場 | 211 / 368 | 259 / 602 | 141 / 262（洞外臺地） | 119 / 215 |
| 礦洞 A、B、D、C | — | — | 104 / 317、171 / 471、97 / 331、106 / 332 | 143 / 220、230 / 483、128 / 242、124 / 219 |
| 湖（抵達點附近） | 312 / 739 | — | 259 / 634 | 269 / 730 |
| 森林平臺 | 165 / 381 | 140 / 472 | 140 / 208 | 138 / 286 |
| 祕境 mu / shi / shui / huo（圓內朝裡） | 65/516、104/759、63/507、96/758 | 69/248、146/683、71/239、145/703 | 62/524、101/769、62/541、93/773 | 90/234、189/729、114/334、153/703 |

視角不完全相同，只能看量級；製作者請以「同一視角、加東西前後」各量一次來對預算。圖在暫存區，不進版本庫。
岩體網格共約 10 萬面（全部地點，分格串流），平均每塊 5 ms 內建好。

## 11. 萬年靈森・根門與紫猿藥圃

外面 `99-rsite-5-forest.js`，裡面 `99-rsite-6-in-mu.js`；洞形、起點、洞壁配色、天窗的洞在 `99-rsite-1b-shells.js` 的 `mu`。

外面（樹心 `L.forest.tree`，平臺在樹的 −z 側）：

- 老樹幹、門前絞成拱的兩根、門廊側壁、七條板根是一張 `R.skin`（組名 `mutree`，樹皮順著長向貼），看得見的就擋人。根的走向寫在 `LIMB`（`[x, y, z, 粗]`，以樹心為原點）；門洞是同一函數裡挖掉的一塊。
- 大枝 `BOUGH`：每枝末端用 `XX.trees.add` 種一棵「樟（巨）」當樹冠，所以遠景、落影、風都跟林子一樣；接枝處以長苔的瘤與蕨遮根盤。全高約 60 公尺。
- 門：垂根簾 `curtain` 與石印 `seal` 兩個 mover，`R.entrance('mu').open` 把它們往上收進樹身。門外站點 `root_gate`。
- 平臺：殘缺的三環石鋪、一對大石猿、一對小石猿、樹腳小祠、曬藥架、石燈；中央 6 公尺內不放東西（故事會在 `forest_deep` 出怪）。獵徑：順 `L.forest.way` 的踏石、每十公尺一盞石燈、林緣掛「藥」牌的枯木山門。

裡面（鬥場圓心為原點，+z 是主壇）：

- 樹根交成的穹頂沿洞壁走（`top(x, z)` 是壁面高），遇到通往梯田的口就空出來；頂上天窗半徑 5.7，日光真的從那裡進來；格根高度當作天花板，飛不出去。
- 左田藥畦與藤架、右田曬藥棚與竹筒泉池、主壇種藥老猿（坐高約 5 公尺）。主藥在主壇供桌前 `(0, 26.6)`，首領在 `(0, 3)`。鬥場 16.5 公尺內只有貼地的石與葉。
- 三重換裝：春（花樹、暖日）→ 秋（楓、銀杏、落葉）→ 夜（藍菇、螢火、燈更亮）。只屬於某一重的東西用組 `r_mu1`、`r_mu2`、`r_mu3`；樹以 `extra[n].low` 開關，不在祕境時一律藏起。

共用零件 `XX.rsite.grove`（別的檔也可用，要在 `99-rsite-5` 之後載入）：

| 函式 | 用途 |
|---|---|
| `tube(b, lod, pts, t => 半徑, { seg, step, ridge, k, moss, c, sd })` | 沿折線掃出有稜的樹根、枝、藤 |
| `sculpt(key, prims, cell)`、`stamp(b, mesh, s, col, moss)` | 圓角錐平滑聯集成一尊雕像，同 key 只算一次；`moss` 給數字就依朝向長苔 |
| `ape(b, lod, s, kind, { c, sd, lc })` | 石猿坐像：0 提燈、1 嗅藥、2 抱臂 |
| `plinth`、`stoneLamp`、`slab`、`sector` | 石座、石燈、踏石、環形石鋪的一片 |
| `herb(b, lod, x, y, z, kind, s, sd)`、`wist`、`tuft` | 五種藥草、紫藤花串、葉叢 |

## 12. 碧竹丹宗圓樓與地肺火窟

外面 `99-rsite-2-dan-1-kit.js`（零件、五品丹爐）、`-2-house.js`（圓樓、丹房）、`-3-court.js`（中庭）；裡面 `99-rsite-6-in-huo.js`；洞形、河床、光線仍在 `99-rsite-1b-shells.js` 的 `huo`。

- 座標：以圓樓中心、中庭地面為原點（世界 1030, −92, −95），角度自正南（樓門）起算。16 個開間各 22.5°，表在 `D.bays`（`KIND` 品階、`BUSY` 有弟子在用）。每個開間拆成外牆、內坡、迴廊、房內四件，組名都以 `dan` 開頭。
- `band()` 是繞中心的環形面，`chord()` 是弦上的直牆，`frame(角, 半徑)` 以某點為原點、+z 朝中庭。夯土牆用 `uw()` 讓紋理跨開間相接。
- 五品丹爐 `D.furnace(b, lod, 品)`：凡陶爐、黃四足鐵爐、玄青銅博山鼎（青火）、地赤銅雙龍葫蘆爐（紫紅火）、天鎏金閣式爐（白玉蓮座、白金火）。原點在地面，+z 是爐口。
- 中庭鋪面嵌著十四條地脈火道，顏色是那一間的火色；大爐臺下是火井（`98-rsite-ground.js` 把中心 4.2 公尺內的地面降 5 公尺，爐臺蓋住）。
- 大爐入口：六瓣銅門（`mover`，`pit` 翻下）＋升起的地火；`open(k)`：0–.42 開門、.18–.75 起火，.45 起人走上爐臺、落進火井，`veil: [.80, .99]` 才淡出（`entrance` 新增的選項）。出來時銅門再合上。
- 傳送陣在 `L.dan.array`，就是旅行系統的抵達點；浮著的兩圈符字是 mover，不擋路。
- 弟子六人在 `MEN`（另有三人在樓上倚欄）；赤爐、竹九齡仍由 `99-qingzhou.js`、`99-zdan.js` 安排。中庭的 `(6,4) (8,3) (−7,−6) (−12,8)` 是故事站位，不要放東西。
- 火窟三重：橙紅、金焰（河沿起火）、紫火（爐心垂下雷炎）。每重一份熔岩 mover，`tierIn(t)` 切換，同時只畫一份。鬥場 17.5 公尺內只有貼地的紋樣；主藥在 `(0, 12.6)` 的銅蓮盤，首領在 `(0, 8)`。
- `wallR(角)` 給洞壁半徑，掛在牆上的東西（熔岩瀑、銅管、鐵鏈）都用它，洞形改了會跟著走。
- 熔岩瀑從 `wallAt(角, 高)`（該高度真正的壁面，含起伏）長出來的岩口湧出，瀑身五股，外暗內亮。`hazard` 會被以 y = −9 試探「這裡是不是岸上」，所以一定要連位置一起判斷，只看高度的話永遠記不到安全點。
- 六瓣銅門之間有縫，碰撞由一片看不見的圓蓋 `lid` 負責，開門時撤掉。
- 併入新版煉丹畫面（craft 分支）時：`93-a-alchemy-ui.js` 的 `place()` 先看 `CR.place('alchemy').line && CR.place('alchemy').line()`，有字就顯示那一句；否則畫面頂上會寫「可煉至天階」，與所租的房不符。規則本身（擋爐、加成、收費）不必改。

## 黑風礦場與玉髓窟

檔案：`99-rsite-3-mine-1-kit.js`（零件）、`-2-yard.js`（外頭）、`-3-cave.js`（洞裡、石門）、`99-rsite-3-ore.js`（礦石）、`99-rsite-6-in-shi.js`（玉髓窟）。

- **零件 `XX.rsite.mk`**：`put(u, v, k, fn, o)` 平原座標放一件；`gem / cluster` 晶柱、晶簇（`base` 給石座色，`g` 幾成自發光）；`timber` 坑木支架；`rail(pts)` 沿曲線貼地鋪軌；`cart / heap / scaffold / ladder / pick / barrel`；`statue({ x, y, z, yaw, s, kind: 'guard' | 'beast', tint, moss })` 隱函數石像，網格開機算一次、各處共用；`drips` 石筍鐘乳；`disc` 鋪石圓環；`tone(頻率, 音量, 秒)`、`rumble(秒)`。
- **外頭**：洞口門架（u 338, v −235）、崖頂絞車塔與索道（四個籃子來回）、選礦棚（索道下站）、倒礦台、山泉引槽 → 水輪 → 水碓碎礦棚 → 淘砂槽、黑煞門帳篷與望樓。場坪中間（採掘坑底周圍約 12 公尺）留空給劇情戰。
- **洞裡**：A 大採場（鷹架、山神龕、轉盤、環燈）、B 紫晶洞、C 玉門殿、D 地裂棧橋、E 寒室、F 塌方舊礦道、G 暗格。支架只沿坑道，離廳口才停；要在路線上放東西先跑 `test-realmsites --only mine,mineWest,mineSide,mineCrack`。
- **石門**：`R.entrance('shi', …)`；門扇各滑 2.42 公尺，門縫與玉璧平時一呼一吸。`R.gateLeaves`（底座的素門）已隱藏。
- **礦石**（採法、品質、數量走 `gatherEcoNode`；冷卻存 `mineOre`）：

| 礦 | 掉落 | 處數 | 重生 | 位置 |
|---|---|---|---|---|
| 粗鐵石 | it_25 | 8 | 3 分 | 場坪、大坑道、A |
| 玄鐵岩脈 | tr_18 | 6 | 4 分 | 場坪、大坑道、A、D |
| 赤銅炎礦 | tr_22 | 4 | 6 分 | A、F |
| 洗煉砂窩 | mt_sand | 5 | 3 分 | 淘砂槽、裂縫底 |
| 青竹靈玉脈 | tr_20 | 4 | 8 分 | B、C |
| 寒鐵冰石 | tr_19 | 4 | 8 分 | E、B |
| 紫晶靈石簇 | q2_array_stone | 4 | 10 分 | B、G |
| 靈石礦 | it_50（5% it_51） | 5 | 8 分 | B、C、D |
| 太白庚金 | tr_24 | 2 | 25 分 | C、G |
| 幽冥魔晶 | tr_27 | 2 | 25 分 | 裂縫底、F |
| 星隕 | tr_25（10% tr_23） | 1 | 每日一次，八處輪換 | 全洞 |

- **玉髓窟**：玉門後廳 → 彎廊 → 響石廳。五根玉柱貼著廳壁（宮商角徵羽，半徑 17.5），人站在半徑 14.9 的柱前敲；`def.sing(i)` 讓柱子發聲、發光並回傳柱位，有 `sing` 的祕境 `99-secret-realm.js` 就不再放小礦石模型。採收點在東臺玉乳池。三階擺設用 `grp: 'r_shi1' | 'r_shi2' | 'r_shi3'` 切換：一階玉綠、蛛巢；二階琥珀、石人工坊與火盆；三階霜藍、寒座。鬥場半徑 15.5 內沒有任何擋路的東西。
