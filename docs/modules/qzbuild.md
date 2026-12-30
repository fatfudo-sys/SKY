# qzbuild — 青州建築實物模型

檔案（載入順序＝檔名順序）：`99-qz-bkit.js`（網格建構器、材質、shader、燈路、分塊串流）→ `99-qz-blamp.js`（夜燈：光暈與光池）→ `99-qz-bparts.js`（構件：屋面、柱、格扇、斗栱、旗幌、火盆、葉叢、陶器…）→ `99-qz-build.js`（各類建築與船的產生器）→ → `99-qz-bsites.js`（告示榜、井、石燈、祭壇、紙鳶、石碑、修練塔空間、秘境石坪）。

## 資料流

1. `99-qingming.js` 的舊產生器照跑：亂數順序、`occMark`、`qcAdd`、人物與出生點完全不變。每支產生器被 `rk()`（或區段用 `mk()`）包住，把參數記進 `XX.qingming.rec`，並把自己產生的頂點區段記進 `REP`。
2. `QM.initGL` 呼叫 `XX.qzBuild.init(REC, MESH)`；成功後 `HIDE = true`，被取代的三角面不畫、不進碰撞（`tileSplit` 把它們排在每塊後段，`keep` 之後略過）。初始化失敗就照舊畫方塊。
3. 每筆 rec 變成一個 kit item `{x, z, k, fn(b, lod)}`，按 32 m 分格。lod 2 全部在開機建好；lod 3（最簡）只給碰撞；lod 1／0 在鏡頭接近時逐幀少量建造，離開後釋放（距離表 `R0`/`R1`，low 只在 22 m 內用 L1）。
4. 碰撞：`XX.solid.addSoupG(K.solidSoup() …, 'qzbuild', true)`（分步，結果同 addSoup）。**可站立面（屋面、橋面、棧橋、船甲板）與舊模型同高（數公分內），改模型時要守住。**

座標：平原本地 `(u, h, v)` → 世界 `(O.x − u, …)`，東西鏡像。kit 一律用世界座標；法線朝向由螢幕導數判定，所以繞序不必管。

林野：灌木、蕨、倒木、鐘乳石、洞底壁也用 `mk()` 記錄（`bush` `log` `stal` `cvback`）。灌木近看是 `XX.under.add` 種下的真枝葉（`plants()`），kit 只畫 33 m 外的叢團；蕨類只有低畫質才畫。

岩塊：`buildCaves` 期間 `ISO = true`，`GB.blob` 把二十面體頂點記成 `iso`，近看細分加起伏，碰撞仍是原外殼。
坊市（`98-qz-market-ground.js` 地形、運河、道路、行人與船；`99-qz-market.js` 建築與店家；版面共用 `XX.qzMarketL`）：座標是本地公尺（lx 正＝西岸，lz 正＝北），街面 0、水面 −2。運河兩岸房子背面臨水（`back` 0 水閣、1 挑樓、2 粉牆），店門開在街上；加房子就在 `house({…})` 的表加一列，`w` 相加不要超過兩弄之間的長度。橋面與河埠頭石級的高度由 `hl()` 給（人、妖、游泳都只認它），欄杆與房子的碰撞在各件的 `lod === 3`。輿圖讀 `XX.qzMarket.houses / bridges` 自己畫，不用另改。

## 加一個東西

```js
const K = XX.qzKit, P = K.parts, M = K.M;
K.add({ x, z, k: 'my', fn(b, lod) {           // 模組載入時或 arch 建造期呼叫（在 onReady 之前）
  b.push(x, y, z, yaw);                        // 區域座標；front = +z
  b.mat(M.WOOD, [.36, .25, .16]).aux(0);       // 材質 + 色調（乘數；SOIL、CLOTH 為絕對色）
  b.box(0, 0, 0, 1, .8, .6, { ch: .015 });     // 另有 tbox beam pole lathe sheet face lump
  P.roof(b, lod, { kind: 'gable', hw: 2, hd: 1.4, ov: .6, ovx: .5, cy: 2.6, rh: 1.1 });
  b.pop();
} });
```

- `lod` 0 近（到瓦當、格心）、1 中、2 遠（整片屋面＋shader 瓦壟）、3 碰撞。lod 2 的三角面是常駐成本，單棟請壓在 1 k 內。
- `P.roof` 的 `kind`：`gable` 懸山、`hip` 廡殿、`xie` 歇山、`skirt` 腰簷；`thatch: 1` 茅草、`rich: 1` 有走獸脊飾。
- 字：`KIT.WORDS` 的索引（圖集在開機時畫一次）；匾用 `P.textBoard`，旗用 `P.banner(…, word)`。
- 夜燈：見下節。
- 平原外的浮空場地（修練塔、秘境）用 `K.space(x, y, z)` 登記，鏡頭在 420 m 內才由 `qzbuild:space` 畫。

## 夜裡的燈

- **燈路**：每個頂點的材質位元組高 3 位是燈路 0–7，`b.circ(n)`、item 的 `ck`、窗用的 `b.wk` 決定；`sched()`（bkit）依 `XX.atmo.lamp`（各路門檻不同，黃昏一路一路亮）與 `S.tod`（22:06 起陸續熄）算出 8 個亮度，一個 uniform 陣列就能開關全城的燈。0 公燈整夜、1–3 店家（3 = 酒樓茶坊夜市，過子時才熄、寅時復燃）、4–6 住家、7 火盆。
- **一戶的夜** `night(R)`：亮不亮、掛不掛燈籠、哪一路。每約 14 m 有一戶 `pub`（公燈），所以三更半夜街上仍走得動。
- **烘入**：`b.lamp(v)`（窗紙、店內）、`b.lt = [x,y,z,r,k,…]`（燈籠照到的牆柱）；都乘該頂點的燈路。
- **光暈與光池**：`lights(REC)` 把每盞燈交給 `K.lamp({x,y,z,R,k,h,c,ck})`；`99-qz-blamp.js` 每幀挑看得見的寫進實例緩衝，光池一次、光暈一次繪製（白天零成本，低畫質只有光暈）。光池半徑 3.6–9 m、看受光面方向；不要再往 `XX.arch.lights` 推街燈，那裡的 `r` 會乘 5.5。船燈走 `K.boatLamps`。
- 火舌：`GLOW` 材質 + `aux`（離炭面高度）→ 白天縮回炭面，夜裡搖動。

## 石台地面（`99-qz-bpave.js`）

`XX.qzKit.parts.floor`：淺浮雕地面，`arena(b, lod, radius)`（通天塔擂台：太極、八瓣、卷草環、邊石）、`realm(b, lod, tint, glow)`（祕境入口環）、`isles(x, y, z)`（塔空間四周的遠浮島，`solid: false`）。只畫，不改可走高度：lod 3 仍是原來的圓盤。
燈箱：`one()` 遇到帶 `GLOW` 的小方盒會改成紙燈（`PAPER` + `lamp`）加深色木頂。

## 除錯

`XX.qzKit.stats`（各級三角面、cells、MB、建造 ms）、`XX.qzBuild.stats`、`XX.qzBuild.ready`、`XX.qzKit.lampStat()`（登記的燈、這一幀的光暈與光池數）。
- 紫雲外麓（地形晚一步改的 `XX.qmLate`、風偃松、焦石盆地）另見 `ziyunfoot.md`。

## 繪製（2026-12 起）

每件（`add` 的一筆）記住自己在各級索引裡的區段與包圍盒：逐件裁剪、逐件選級（有遲滯）、由近到遠畫。有鏤空的部位（火焰 `GLOW`、字 `TEXT`、葉 `LEAF`）排在每格索引的最後，用帶 `discard` 的著色器；其餘用不帶的。新增會 `discard` 的部位要加進 `HOLES`，並同時改 `09-lite.js` 的短著色器。詳見 perf.md。

## 四宗門（`99-qz-bt-sects.js`、`98-qz-sects-ground.js`）

青雲御劍宗（`qz_ziyun`）、青嵐劍閣（`qz_qinglan`）、玄清符閣（`qz_talisman_peak`）、御靈門（`qz_beast_valley`）。

- 骨架是試劍台的構件：`99-qz-bsword.js` 匯出 `XX.qzArenaKit`（`hall` `gate` `pavilion` `pillar` `flag` `fire` `sword` `swordBody` …）。配色放在一個主題物件（`st lt dk` 石、`tile ridge` 瓦、`red` 柱、`green` 額枋、`gold` 飾、`m m2` 材質、`word` 匾、`glow` 靈光、`tall` 多一層），`A.at(x, y, z, yaw, 主題)` 之後放的構件都用它；試劍台自己用 `BASE`。
- 各宗只寫自己的地坪紋樣與鎮宗之物。中央半徑 16 m 與傳送陣前（本地 0, 17…25）不放高物。
- 地基、門樓位置在 `XX.qzSectsL`；劇情點避讓在 `99-saga-2-build.js` 的 `DEF[…].more`。
- 匾額用字圖第 72–75 格，由 `atlas()` 填。

