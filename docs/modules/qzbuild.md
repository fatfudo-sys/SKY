# qzbuild — 青州建築實物模型

檔案（載入順序＝檔名順序）：`99-qz-bkit.js`（網格建構器、材質、shader、分塊串流）→ `99-qz-bparts.js`（構件：屋面、柱、格扇、斗栱、旗幌、陶器…）→ `99-qz-build.js`（各類建築與船的產生器）→ `99-qz-bworks.js`（坊市色塊 → 實物材質的轉換器）→ `99-qz-bsites.js`（告示榜、井、石燈、祭壇、紙鳶、石碑、修練塔空間、秘境石坪）。

## 資料流

1. `99-qingming.js` 的舊產生器照跑：亂數順序、`occMark`、`qcAdd`、人物與出生點完全不變。每支產生器被 `rk()`（或區段用 `mk()`）包住，把參數記進 `XX.qingming.rec`，並把自己產生的頂點區段記進 `REP`。
2. `QM.initGL` 呼叫 `XX.qzBuild.init(REC, MESH)`；成功後 `HIDE = true`，被取代的三角面不畫、不進碰撞（`tileSplit` 把它們排在每塊後段，`keep` 之後略過）。初始化失敗就照舊畫方塊。
3. 每筆 rec 變成一個 kit item `{x, z, k, fn(b, lod)}`，按 32 m 分格。lod 2 全部在開機建好；lod 3（最簡）只給碰撞；lod 1／0 在鏡頭接近時逐幀少量建造，離開後釋放（距離表 `R0`/`R1`，low 只在 22 m 內用 L1）。
4. 碰撞：`XX.solid.addSoup(K.solidSoup(), 6, null, 'qzbuild', true)`。**可站立面（屋面、橋面、棧橋、船甲板）與舊模型同高（數公分內），改模型時要守住。**

座標：平原本地 `(u, h, v)` → 世界 `(O.x − u, …)`，東西鏡像。kit 一律用世界座標；法線朝向由螢幕導數判定，所以繞序不必管。

岩塊：`buildCaves` 期間 `ISO = true`，`GB.blob` 把二十面體頂點記成 `iso`，近看細分加起伏，碰撞仍是原外殼。
坊市：`jnGen` 的 `box / rod / blob / q / roof` 經 `XX.qzMason` 依「顏色 + 材質碼」轉成真材質；**`roof` 每次耗 128 次、`willow` 每株耗 440 次亂數，`blob` 耗 n×5 次，改動時要保留，否則佈局會變。** 運河水面 `M.POND`、垂柳 `M.LEAF` 也在 kit shader 內。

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
- 夜燈：`b.lamp(v)` 自發光、`b.lt` 烘入的燈光，兩者都乘 `XX.atmo.lamp`。真正的點光源在模組載入時推進 `XX.arch.lights`。
- 平原外的浮空場地（修練塔、秘境）用 `K.space(x, y, z)` 登記，鏡頭在 420 m 內才由 `qzbuild:space` 畫。

## 除錯

`XX.qzKit.stats`（各級三角面、cells、MB、建造 ms）、`XX.qzBuild.stats`、`XX.qzBuild.ready`。
