# 靈田（farming）

種田的規則、院子裡看得到的作物、靈田面板。設計依據是 `docs/design/HOME_PLAN.md` 第 6、11、12 節。

| 檔案 | 內容 |
|---|---|
| `src/xx/95-farming.js` | 規則、存檔、搬遷、野外田地的外觀與互動：`XX.farm` |
| `src/xx/99-ro-field-1-kinds.js` | 十六種作物各四個樣子、濕土、田牌：物件種類 `f_crop f_wet f_sign f_item` |
| `src/xx/99-ro-field-2-scene.js` | 院子裡的動靜：長高、冒芽、澆水、收成飛進手裡、頭上小牌、一顆鍵：`XX.farm.scene` |
| `src/xx/99-ro-field-3-ui.js` | 靈田面板（G、快速選單「靈田」）：`XX.farm.ui` |

## 規則

- **累積進度**：每塊田記「已長幾秒」`p` 與「算到哪一刻」`t`，每秒往前推。澆水、施肥只對之後有效，不追溯。離線照長，晝夜取平均；季節用算的當下。
- 速度 = 田品（1／1.25／1.5／1.8）× 五行（同源 1.35、相生與調和 1.18、相剋 1，不罰）× 澆水 1.2 × 花肥 1.35 × 聚靈陣（每級 +5%）× 當令 1.1 × 時辰 1.1，**最多 4 倍**。
- 時鐘：連線時用伺服器時間；時鐘往回調的那一段算 0，不倒退也不重算。
- 還種子最多五成。第一次種的那塊 60 秒就熟，種子由沈嬸給。
- 熟了不會壞。一天前 40 塊修為全得，之後三成。
- 同一種收成一天賣到 `HOME.store.buyLimit()` 份為止是原價，之後六成，超過兩倍後三成。
- 播種、澆水、收成要人在田邊（院子裡的田在家就算）；在遠處面板只能看。
- 田名：一品、二品、三品、四品。

## 一顆鍵

`F.hint(id)` 說現在會做什麼，`F.act(id)` 就做：熟了收成（同一處有好幾塊熟就全部收）、空的播種（手邊最合適的種子，沒有就買）、沒澆就澆水、有花肥就施肥，其他時候開面板。井二級起，澆一塊會連旁邊的一起澆，花 20 靈力。

## 給其他模組用的

```js
const F = XX.farm;
F.plots; F.plotById(id); F.cropOf(p);          // 院子裡的田 id 是 'home_' + 物件 uid，p.home 為真
F.plant(id, crop); F.water(id); F.fertilize(id); F.harvest(id); F.harvestAll(zone);   // 都回 { ok, reason }
F.hint(id); F.act(id); F.progress(id); F.ripe(); F.ripeIn('home'); F.season();
F.price(item, 原價) /* { price, k, left } */; F.sold(item, n);     // 賣東西的店先問價、賣掉再記一筆
F.open(); F.open({ plot: id }); F.open({ shop: 1 });               // 面板；shop：人在種子鋪，買得到種子
F.advanceTimeForTest(秒); F.resetForTest();
XX.on('farmPlant' | 'farmWater' | 'farmFert' | 'farmRipe' | 'farmHarvest' | 'farmUnlock' | 'farmChange', …);
```

新的一階房間只要擺 `field` 就能種，屬性與田品讀 `HOME.state().field[uid]` 的 `el`、`g`。

## 存檔

`farm`（v2）：`{ v: 2, plots 野外田, unlocked, stats, day: { n, h, sold }, pend 等著給的收成, srv, gift }`。院子的田存在 `home.field[uid]`：`{ el, g, crop, p, t, watered, fertilized, first, told }`。

舊檔（v1）自動搬：鎮上頭四塊（`town_0..3`）搬進木屋，上面種著的當作熟了，收成直接放進背包；其他田照長了幾成換算。搬之前的原檔留在 `<存檔名>_farm_v1`。田的物件不見時，作物會移到別的空田，沒有空田就當收成給。

## 作物的畫

- `f_crop { c 作物, n 0–3 }`：芽、葉、花或半熟、熟。每塊 110–10050 個三角形。**別用 `opt.s`**：那是引擎的縮放，這裡只拿來改高度。
- 附屬品（濕土、作物、田牌）進房間時建一次，之後只改樣子不增不減，免得整間的光重算。
- 佈置時搬田，作物跟著走；種著的田不能收進庫房（`HOME.busy`）。
- 面板的大圖是同一套模型用 `IN.gl.snap` 拍的，依作物、階段、濕不濕存起來。

## 手把

面板：LB／RB 換園子，十字鍵選田或種子，X 直接做紅色那顆，Y 全部收成，B 關。
