# 裝備圖像 `XX.gearIcons`

303 件裝備基底與固定裝備（`eq_*`、`woodSword`）的圖像，全部以 Canvas2D 程式繪製，沒有外部或點陣資產。引擎與基本畫具沿用 [icons.md](icons.md)（請先讀），本頁只寫裝備多出來的部分。

| 檔案 | 內容 | 負責 |
|---|---|---|
| `src/xx/86-g0-gear-icons.js` | 登錄、品階材質、裝備畫具、五行效果、格框、快取、通用圖 | 基礎 |
| `src/xx/86-g0s-gear-samples.js` | 十二張範例，品質標準 | 基礎；各類負責人可搬走或重新 `def`（後定義者生效） |
| `src/xx/86-g1-gear-sword-mount.js` | 劍 28、騎 25 | |
| `src/xx/86-g2-gear-sabre-pole.js` | 刀 24、長兵 26 | |
| `src/xx/86-g3-gear-fist-exotic.js` | 拳掌 22、奇門 22 | |
| `src/xx/86-g4-gear-head-body.js` | 頭 22、身 22 | |
| `src/xx/86-g5-gear-legs-feet-token.js` | 下 20、腳 20、令 21 | |
| `src/xx/86-g6-gear-jewel-artifact.js` | 飾 21、法器 30 | |
| `tools/gear-icons.mjs` | 總覽圖，不需建置、不需開遊戲 | |
| `tools/test-gear-icons.mjs` | 自動檢查：齊全、相似、切邊、過細、耗時 | |

固定裝備由該類的檔案負責：`eq_wp_06` 歸劍、`eq_wp_01` 歸刀、`eq_wp_12` 歸長兵、`eq_wp_10` 歸拳、`eq_wp_09` 歸奇門、`eq_rb_*` 歸身，其餘依部位。各檔只在自己的檔內加共用函式；要改 `86-g0-` 先與負責人說。

## 1. API

```js
const { def, defFixed } = XX.gearIcons;
def('sword', '0:青鋒劍', (g, K, o) => { … }, opts)   // 類別 + 「索引:名稱」；也收索引、單獨名稱、陣列
defFixed('woodSword', painter, opts)                  // 固定裝備自己的畫法
defFixed('eq_ft_03', { cat: 'feet', base: '15:凌波仙履', trim: 1 })   // 借用某基底，其餘欄位覆寫 opts、進到 o

XX.gearIcons.tag(id | spec, cssPx, { plate, q, cls })  // HTML 字串；plate: true 連格框一起畫。未知 id 傳回 ''
XX.gearIcons.canvas(id | spec, px)   // 完成的 canvas（共用，勿在上面作畫），px 進位到 128/192/256/384/512；未知 id 傳回 null
XX.gearIcons.plate(px, { g, q, els, heir, empty, layer })   // 只要格框；空欄位用 empty: true
XX.gearIcons.has(…)  missing()  resolve(…)  key(…)  stats()  warnings()  fill()  clear()
```

- spec 是 `{ cat, b, g, q, els }`（`84-gear-gen.js` 的存檔格式），id 是 `ITEMS` 的編號。
- 登錄鍵是「類別＋索引」。`'0:青鋒劍'` 的名稱只作檢查：改名時圖像照用並警告；表格重排時依名稱找回。只寫名稱的話，改名後會失去圖像，請一律寫索引。
- 快取鍵是「基底＋品階＋屬性」，品質、詞綴、強化不影響圖像。圖像快取上限 16 MB，畫面上的成品格另有 6 MB。
- `tag` 與道具圖共用同一個填圖器：已有的立即填，新的每幀約 5 ms、至少一張。120 件全新的行囊約 1.2–1.5 秒填滿，再開約 10 ms（無頭 Chromium）。
- painter 出錯時記錄並改畫該類的通用圖。
- 品階一律 0–4（凡黃玄地天）；`XX.itemIcons.grade` 是 1–5，別混用。

## 2. painter 收到的 `o`

| 欄位 | 內容 |
|---|---|
| `o.g` | 品階 0–4 |
| `o.els`、`o.el` | 屬性 0–2 個。`o.el.ids`、`.a` `.b` 兩色、`.glow` `.light` 光色（無屬性時依品階）、`.has('fire')` |
| `o.fx([x, y, r], [x, y, r])` | 移動兩個屬性效果的位置；`o.fx()` 關閉。通常直接寫 `opts.fx: [[72, 26, 16], [28, 70, 14]]`，`fx: 0` 關閉 |
| `o.mat` | 依品階配好的材質（下表） |
| `opts` 其他 | `fit` `dx` `dy` `seed` `ink`（外框粗細，預設 .72）、`aura: 0` 關光暈、`auraAt: [x, y]` 移動天品光環；自訂欄位也會進到 `o` |

| `o.mat.` | 凡 → 天 |
|---|---|
| `blade` | 粗鐵 → 鋼 → 鋼 → 亮鋼 → 亮鋼（玄以上略染屬性色） |
| `trim`、`trim2` | 鐵、黃銅、銀、金、金；第二種金屬 |
| `wrap` `cord` `gem` `jade` `wood` `leather` | 纏柄、繩穗、寶石、玉、木、皮 |
| `dye(c)` | 衣料用色一律經過它：凡褪色、黃乾淨、玄以上鮮明 |
| `worn` `sheen` | 是否破舊、絲光 0–.75 |

**品階**以材質與紋飾表達：凡是磨損的鐵與粗布，無寶石；黃加黃銅件；玄用細鋼、銀、玉石鑲嵌；地用金工與內光；天全飾。沿輪廓的光暈（玄起）與光環（天）由引擎加。輪廓與構造始終屬於該基底。

**屬性**由 `o.mat.cord`、`gem`、刀身染色與引擎的效果表達，painter 不必另畫。

## 3. 裝備畫具（加在 kit `K` 上）

金屬色階 `r` 可寫 `iron steel bright dark brass bronze copper silver gold redgold`、`o.mat.trim`，或任何 `#rrggbb`。`K.ramp(r)` 得五色 `[最深, 暗, 本色, 亮, 高光]`，`K.tint(r, 色, t)` 染色。

| 畫具 | 用途 |
|---|---|
| `K.axis(x0, y0, x1, y1, 彎度)` → `A` | 長形物的軸。`u` 自根到尖（設計單位，`A.len` 全長），`v` 橫向，指向右上時負值是受光側。`A.p(u, v)`、`A.poly` `A.blob` `A.line`、`A.sym(右半, 平滑)`、`A.across` `A.along` 漸層、`A.at(u, v, 角度, 縮放, fn)` |
| `K.blade(A, { u0, u1, w, tip, … })` | 刃。`kind: 'sabre'` 單刃（刃在 +v）；`l(u)` `r(u)` 自訂兩側輪廓（`l` 為負）；`mid` 脊、`bev` 開刃寬、`fuller: [u0, u1, 半寬, v]` 或數條或 `false`、`ramp`、`light` 內光色、`in` 刃面紋樣；`damask` `inlay` `rust` `nicks` `glint` 設 0 可關 |
| `K.bar(A, u0, u1, w0, w1, r, o)` | 圓桿。`grain: 'wood' 'bamboo' 'lacquer'`、`w(t)` 粗細、`in` |
| `K.grip` `K.guard(A, u, 右半輪廓, r)` `K.collar(A, u, w, h, r, { n })` | 纏柄（`kind: coil leather cross plain`）、護手、箍 |
| `K.stud(x, y, r, 色, 座)`、`K.pendant(x, y, 長, { s, sway })`、`K.knot(x, y, r, c)` | 鑲嵌寶石、劍穗、盤長結 |
| `K.tuft(x, y, 角度, 長, 寬, c, { spread, grav })` | 槍纓、馬尾、拂塵 |
| `K.ribbon(pts, 寬, c, { turns, tail, edge })` | 翻轉的絲帶 |
| `K.metal(p, r, o)` | 任何金屬面。`matte`、`bevel`、`rot` 移動反光、`in` |
| `K.jade(p, c, { in })` | 玉，光自右下透出 |
| `K.relief(p, r, w)`、`K.engrave(p, c, w)`、`K.scroll(x, y, 大小, 角度, r, w, 翻)` | 凸線或錯金、刻線、卷草 |
| `K.filigree(p, r)`、`K.meander(pts, 大小, 色)`、`K.beads(pts, n, r, 色)` | 纏枝填面、回紋、珠串 |
| `K.cloth(p, c, { folds, brocade, silk, in })` | 布與絲。`folds: [[x0, y0, cx, cy, x1, y1, 寬]…]`；`brocade: [cloud lotus coin diamond wave crane stripe, 色, 大小, 透明]` |
| `K.hem(pts, 寬, c, { pat, edge })` | 緣邊，寬度向行進方向右側長，負值向左。`pat: meander beads none` |
| `K.crease`、`K.leather(p, c, { stitch, folds })`、`K.stitch` | 褶、皮、縫線 |
| `K.fur`（原 kit）、`K.furTrim(pts, 寬, c)`、`K.locks(pts, n, 長, 寬, 角度, c)`、`K.lock` | 毛皮、毛邊、鬃毛或長髮、單綹 |
| `K.armor(b, 'lamellar' 'scale' 'shanwen' 'ring', 大小, r)` | 甲面，放在 `K.clip` 內，先鋪深底 |
| `K.coat(p, c, [[x, y, r, 明暗]…], { dir, hair })`、`K.eye(x, y, r, c, { rot, slit, look, white })`、`K.fade(y0, y1)` | 獸身、眼、頸部淡出 |
| `K.feather(x, y, 角度, 長, 寬, c, { eye })` | 羽 |
| `K.wisp(pts, 寬, c, a, 光色, 最寬處)` | 火舌、水、煙、氣；放在 `K.back` 或 `K.front` 內 |
| `K.strip(pts, d0, d1)`、`K.offset`、`K.mir(d)` | 曲線的帶、平移、SVG 路徑左右鏡射 |

### 範例

```js
def('sword', '0:青鋒劍', (g, K, o) => {
  const M = o.mat, G = o.g, A = K.axis(19, 81, 94, 6);
  K.blade(A, { u0: 29, u1: A.len, w: 6.6, tip: 15, ramp: K.tint(M.blade, '#4fb0a4', .3), fuller: [30, 84, 1.05] });
  K.grip(A, 9, 25, 3.1);
  K.guard(A, 27, [[-3, 0], [-3.4, 4.5], [-2.2, 9], [.6, 12.6], [4.6, 12.8], [6.4, 10], [4.4, 7.6], [2.8, 6.4], [3.4, 3.4], [5.8, 0]], M.trim);
  if (G >= 2) { const q = A.p(27.6, 0); K.stud(q[0], q[1], 2.7, M.gem); }     // 品階加料，不改輪廓
  K.guard(A, 4, [[-4.6, 0], [-3.8, 3.4], [-.4, 5], [2.8, 3.6], [4, 2], [4, 0]], M.trim);
}, { fx: [[76, 26, 17], [30, 66, 15]] });
```

## 4. 格框 `plate`

底色與邊框是品階色，與道具頁的格子同色系。品質是角上的細記：殘破缺一角、尋常無、精良兩角、上乘四角、傳說加菱點、神話邊線發亮。傳世器在上緣有金飾紅珠，屬性是右上的一或兩顆琉璃珠（畫在圖像之上）。40、48、56、64、96 px 皆以整數像素繪製。

## 5. 要求

- 一件基底一個輪廓、一種構造。與同類鄰居換色後仍分不出來，就是重複，要重畫。`K` 的零件可以共用，整件的構圖不可以。
- 先查名字指的是什麼：巨闕寬重、魚腸是匕首、純鈞首如芙蓉、承影幾乎不可見。設計須為原創，不仿任何遊戲、影視或插畫。
- 以 48–56 px 為準，深底與紙底都看得出。長兵走斜線，頭部至少占軸長三分之一，桿子縮短。
- 主體約占 8–92。太大用 `fit`，不要切到流蘇與袖口。
- 衣裳畫成空衣，整齊端莊。坐騎畫頭頸或小全身，骨架正確，用 `K.fade` 收尾。
- 線條比 .6 細的紋樣在小格會消失，細節要靠明暗塊面。
- 不寫字、不用表情符號。需要文字的令牌用圖案或 `86-g5` 的 `scrawl`（草書墨痕）。
- 金屬要有一條清楚的亮面與一條硬暗面；玉要透光；布要有褶；凡品不可發亮。
- 128 px 目標 10 ms 以內。最貴的是 `solid` 家族與 `soft`；`meander`、`brocade`、`armor` 的單位別太小。

## 6. 檢查

```
node tools/gear-icons.mjs --cat sword                         # 該類已畫者 56 與 192 px，並列出未畫清單
node tools/gear-icons.mjs --cat sword --file 86-g1-gear-sword-mount.js   # 只載入自己的檔（別人畫到一半時）
node tools/gear-icons.mjs --only '青鋒,巨闕' --grade 0,1,2,3,4 --el -,fire+ice --big 128
node tools/gear-icons.mjs --cat head --plain --bg both        # 無格框，深底與紙底
node tools/gear-icons.mjs --cat legs --all                    # 含通用圖
node tools/gear-icons.mjs --fixed      --plates      --stress 120
```

其他選項：`--small`、`--q 0,5`、`--cols`、`--quiet`、`--out`；`--scale 2 --names` 出展示用的二倍圖，只寫名稱。每次輸出平均與最慢的耗時、快取用量。

```
node tools/test-gear-icons.mjs [--cat sword] [--top 5] [--max .8] [--ms 0]      # 約 10 秒，不通過時結束碼 1
```

相似度＝56 px、玄品、無屬性時 .6 × 輪廓重疊 ＋ .4 × 明暗相關，同類兩件超過 `--max` 就算重複。切邊以每邊超過 14% 的像素碰到格緣為準，坐騎的肩頸可自下方離開。`--ms` 是平均耗時上限，0 只列出（機器忙時數字會大一兩倍）。

審查時常見的毛病：兩顆對稱的圓點加一條弧線會變成人臉（鈴、木紋、面紗）；圓角牌加底座像墓碑；流蘇被下緣切掉；草書線條不可像真的字。

## 7. 介面

裝備頁、煉器閣、妖核、GM、對話與提示都已接上，見 [bag.md](bag.md)「裝備頁」與「其他清單的小圖」。短清單用 `XX.itemPage.icon(id, px)`，長清單用 `gearTag` 加 `gearFill`（捲到才畫）。
