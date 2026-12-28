# 萬骨洞・歸燈：兩層的樣子

檔案：`src/xx/99-sx-fb-w1a-parts.js`（零件，`XX.fuben.dong`，簡稱 DG）、`99-sx-fb-w1b-decor.js`（擺放）、`99-sx-fb-w1c-air.js`（水、霧、螢火、聲音）。
版面、燈、門、敵人在 `99-sx-fb-w1-map.js`；規矩在 `99-sx-fb-w2-*`；首領在 `99-sx-fb-w3-*`。共用的規則見 `fuben.md`、`modi.md`。

## 分工

- 旗、籠、鈴、骨簾、刻字、字條、可採的藥草：位置與動作都歸規矩那一份（`XX.wangu`）。這裡在 `XX.onReady` 時把樣子放進 `XX.wangu.look`：
  `flag(b, {id,t,k,ok})`、`cage(b, lod, c)`、`door(b, c, {k,held,bell})`。`curtain`、`stone` 沒有放，用規矩那一份自己畫的。
- 沒有載入規矩時，這裡在同樣的位置放一份**不會動**的旗與籠，毒圃也有字條與一天一次的採藥。載入了就一樣都不放，不會重複。
- 籠的大小 `DG.CW 1.95 / DG.CD 1.55 / DG.CH 1.62` 與規矩那一份相同。要改就兩邊一起改。

## 零件（原點在地面，+z 朝外）

| 函式 | 是什麼 |
|---|---|
| `MD.shell.drip(b, {x,y,z,h,r,kind,sd,n,m})` | 滴石：`col` 石柱、`mite` 石筍、`stal` 鐘乳石、`flow` 燈座用的一小截 |
| `DG.wall(b,lod,w,h,{sd,form,cap,eL,eR})` | 骨堆：泥土做底，長骨斜斜插著，中間露出關節，兩頭低下去。三種樣子由 `sd % 3` 決定（或寫 `form`）；`eL`、`eR` 那一端塌得更長 |
| `DG.cord` | 疊得像柴一樣的骨頭 |
| `DG.gour`、`DG.gourWater` | 石邊池與它的水面 |
| `DG.slab`、`DG.tally`、`DG.hand`、`DG.draw` | 石板，與板上的正字、小手印、畫 |
| `DG.flag`、`DG.cage`、`DG.cageDoor`、`DG.bell` | 旗、籠（0 鐵、1 竹）、籠門、鈴 |
| `DG.rabbit`、`top`、`sandal`、`paperBoat`、`bowl`、`basket` | 小孩留下的東西 |

三種燈座（花、碗、船）換在 `MD.fires.body`。

擺放用的小工具在 decor 檔最上面：`arc` 沿著廳排骨牆、`flow` 流石（先量出真的壁面，再順著它鼓出來）、`curtain` 石簾、`gour`、`guide` 牆上及腰的繩、`skirt` 牆腳的碎石、`tiny` 小東西（遠了不畫）。

要改擺設：用 `DG.reg('decor', 層, {...})`。同一個名字再叫一次會換掉上一次的，所以整檔重貼也不會疊兩份。

## 水與空氣

- 水面記在 `slot.wat`；`water()` 與 `gour()` 會自己加。整層一次 draw。
- 發亮的東西（霧、光柱、灰塵、滴水、螢火）一次 draw，位置都在著色器裡算。`MD.fires.warm` 往 1 走時，霧淡、光柱變暖、螢火飄起來。
- 低畫質：發亮的東西數量約一半，水少一層細紋。
- 聲音：遠處的風（洞越暖越輕，最後只剩一半）、滴水。跟著音效開關；`leave` 時停。
- `DG.air` 有 `draws n tris drips wind`，測試時看。

## 石灰岩

`M.ROCK` 的 aux：3 滴石、4 洞壁、5 洞裡的濕地、6 全濕。高畫質在 `99-qz-bkit.js`，低畫質在 `09-lite.js`；改一邊要看另一邊。

## 裂口與石階（w1-map 的 `sky`、`stair`）

- 上洞的出口外面是夜色：天色寫在頂點上慢慢變（`wash`），三層遠山、薄霧、幾顆星、洞口的蘆葦。
- 往深處的路、深處往上的路，都是十級踩凹了的石階，真的往下走、往上走（路的盡頭低 1.9 公尺、高 1.5 公尺）。上去那一頭有一點暖光。
- 走完的藤箱是 `o.mover`（`DG.box.m`），`FB.chestOn(run)` 之前藏著。
