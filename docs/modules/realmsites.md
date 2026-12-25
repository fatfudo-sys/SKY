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

## 7. 租房（煉丹團隊接口）

只寫一個檔 `99-rsite-2-rent.js`：在 `XX.dan.venues.zong` 上接。開爐條件 `gate(rec)`、加成 `bonus(rec)`、爐火錢 `fee` 都由 `99-zdan.js` 的 `setDan` 掛勾提供；煉丹團隊正在改版（`docs/modules/craft.md`：`C.setPlace(type, { gate, bonus, title, barHTML })`），兩版都把 gate / bonus 包一層即可：

- 進房按爐：設 `RENT.room = { grade, seat }`，付房租，開 `XX.dan.open('zong', …)`；離房 6 公尺清掉。
- gate：不在房裡 → 「先租一間丹房」；丹方品階 > 房品階 → 「這口爐壓不住這個品階」。bonus：0 / 2 / 4 / 6 / 8 取代原本的 fire 8。房租表見設計文件第 2 節。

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
