# 靈田（farming）

種田的規則、院子裡看得到的作物、靈田面板。設計依據是 `docs/design/HOME_PLAN.md` 第 6、11、12 節。

| 檔案 | 內容 |
|---|---|
| `src/xx/95-farming.js` | 規則、存檔、搬遷、野外田地的外觀與互動：`XX.farm` |
| `src/xx/99-ro-field-1-kinds.js` | 十六種作物各四個樣子、濕土、田牌：物件種類 `f_crop f_wet f_sign f_item` |
| `src/xx/99-ro-field-2-scene.js` | 院子裡的動靜：長高、冒芽、澆水、收成飛進手裡、頭上小牌、一顆鍵：`XX.farm.scene` |
| `src/xx/99-ro-field-3-ui.js` | 靈田面板（G、快速選單「靈田」）：`XX.farm.ui` |
| `src/xx/99-rq-field-4-soil.js` | 一到四品田的模型 `field { g, el }`、升品、換土、田契、舊地木牌、育苗棚的面板 |
| `tools/home-econ.mjs` | 各階田地一個遊戲日的收入對照：`node tools/home-econ.mjs [幾分鐘回家一趟]` |

## 規則

- **累積進度**：每塊田記「已長幾秒」`p` 與「算到哪一刻」`t`，每秒往前推。澆水、施肥只對之後有效，不追溯。離線照長，晝夜取平均；季節用算的當下。
- 速度 = 田品（1／1.25／1.5／1.8）× 五行（同源 1.35、相生與調和 1.18、相剋 1，不罰）× 澆水 1.2 × 花肥 1.35 × 聚靈陣（每級 +5%）× 當令 1.1 × 時辰 1.1，**最多 4 倍**。
- 時鐘：連線時用伺服器時間；時鐘往回調的那一段算 0，不倒退也不重算。
- 還種子最多五成。第一次種的那塊 60 秒就熟，種子由沈嬸給。
- 熟了不會壞。一天前 40 塊修為全得，之後三成。
- 同一種收成一天賣到 `HOME.store.buyLimit()` 份為止是原價，之後六成，超過兩倍後三成。
- 播種、澆水、收成要人在田邊（院子裡的田在家就算）；在遠處面板只能看。
- 田名：一品、二品、三品、四品。

## 升品、換土

| 升到 | 育苗棚 | 花費 | 最多幾塊（黃／玄／地／天） |
|---|---|---|---|
| 二品 | 1 級 | 靈土花肥 2、靈石 10 | 4／全部 |
| 三品 | 2 級 | 靈土花肥 4、竹靈髓 2、靈石 40 | －／6／16／全部 |
| 四品 | 3 級 | 靈土花肥 8、古木心 2、靈石 150 | －／－／4／全部 |

換土（育苗棚 2 級）：靈土花肥 1、靈石 5，田換成五行之一；規劃沒寫價錢，這是補上的。兩件事都不影響正在長的作物。數字在 `COST`、`CAPN`、`SOILC`。

## 田契

鎮西另外四塊與外門藥圃六塊：已經能種的，升到黃階以後搬進院子。內門五行靈園六塊（三品）：住進地階以後跟著搬。

- 站在自己院子裡、沒有開面板時，`F.claim()` 先補齊這一階該有的田，再把田契放到 `SPOT` 列的空位，先鎮西、後藥圃。位子被佔住就等下次，不會硬塞。多數位子要擴地後才有。
- 也可以自己到「佈置」拿一塊靈田擺：收起佈置時認領一張田契。
- 每落地一張：品級、五行照舊；長著的算熟，直接進背包；花 30 文開墾的退 30 文；`HOME.state().extra` 加一；原地的編號記進 `farm.moved`。第一次搬之前備份到 `<存檔名>_farm_v2`。
- 超過這一階上限的留在原地照種，升階後再搬。面板不列已搬走的田，也不列搬空的園子。還有田契時「洞府 → 添田」不收靈石，只說還有幾張在等（`F.deedNote()`）。
- 舊地：許大娘、田七照看，作物是景物；三處各立一塊木牌。聽濤仙田還沒併。

## 一顆鍵

`F.hint(id)` 說現在會做什麼，`F.act(id)` 就做：熟了收成（同一處有好幾塊熟就全部收）、空的播種（手邊最合適的種子，沒有就買）、沒澆就澆水、有花肥就施肥，其他時候開面板。玄階起，播種與澆水一次做完相連的一整片（相距 2.75 公尺以內）。井二級起，澆一塊會連旁邊的一起澆，花 20 靈力。

## 給其他模組用的

```js
const F = XX.farm;
F.plots; F.plotById(id); F.cropOf(p);          // 院子裡的田 id 是 'home_' + 物件 uid，p.home 為真
F.plant(id, crop); F.water(id); F.fertilize(id); F.harvest(id); F.harvestAll(zone);   // 都回 { ok, reason }
F.plantMany([id…], crop); F.waterAll(zone);                        // 整片；種子不夠用銅錢補，錢不夠就種到哪算哪
F.canUp(id); F.upgrade(id); F.upMany(品級); F.canSoil(); F.soil(id, 'fire'); F.deeds(); F.claim(); F.shown();
F.hint(id); F.act(id); F.progress(id); F.ripe(); F.ripeIn('home'); F.season();
F.price(item, 原價) /* { price, k, left } */; F.sold(item, n);     // 賣東西的店先問價、賣掉再記一筆
F.open(); F.open({ plot: id }); F.open({ shop: 1 });               // 面板；shop：人在種子鋪，買得到種子
F.advanceTimeForTest(秒); F.resetForTest();
XX.on('farmPlant' | 'farmWater' | 'farmFert' | 'farmRipe' | 'farmHarvest' | 'farmUnlock' | 'farmChange' | 'fieldGrade', …);
```

新的一階房間只要擺 `field` 就能種，屬性與田品讀 `HOME.state().field[uid]` 的 `el`、`g`。

## 存檔

`farm`（v2）：`{ v: 2, plots 野外田, unlocked, stats, day: { n, h, sold }, pend 等著給的收成, srv, gift, moved 田契已落地的編號 }`。院子的田存在 `home.field[uid]`：`{ el, g, crop, p, t, watered, fertilized, first, told }`。

舊檔（v1）自動搬：鎮上頭四塊（`town_0..3`）搬進木屋，上面種著的當作熟了，收成直接放進背包；其他田照長了幾成換算。搬之前的原檔留在 `<存檔名>_farm_v1`。田的物件不見時，作物會移到別的空田，沒有空田就當收成給。

## 作物的畫

- `f_crop { c 作物, n 0–3 }`：芽、葉、花或半熟、熟。每塊 110–10050 個三角形。**別用 `opt.s`**：那是引擎的縮放，這裡只拿來改高度。
- `field`、`f_crop`、`f_wet` 是 `lod: 2`：院子超過九塊田時（`IN.crowd`），中畫質也用省面的樣子。
- 附屬品（濕土、作物、田牌）進房間時建一次，之後只改樣子不增不減，免得整間的光重算。
- 佈置時搬田，作物跟著走；種著的田不能收進庫房（`HOME.busy`）。
- 面板的大圖是同一套模型用 `IN.gl.snap` 拍的，依作物、階段、濕不濕存起來。

## 手把

面板：LB／RB 換園子，十字鍵選田或種子，X 直接做紅色那顆，LT／RT 換篩選（田多於八塊時），Y 是整園那一顆：有熟的收成，否則空田全種，再否則全部澆水，提示列跟著改字。B 關。

靈獸幫忙澆水、施肥、啄蟲、點燈的加成由 `XX.home.beast.val(工作)` 給，規則見 [beast-life.md](beast-life.md)。
