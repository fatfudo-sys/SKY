# 煉丹與煉器的畫面（XX.craftKit、XX.alchemyUi、XX.forgeUi）

兩座各自獨立的全螢幕畫面。規則全在 `XX.craft`（craft.md），爐與演出全在 `XX.craftStage`（craftstage.md），這裡只有畫面。

| 檔 | 內容 |
|---|---|
| `86-h-icons-variant.js` | `XX.itemVar`：物品圖加上星（材料）與丹紋、丹珠、光芒（丹藥）；廢丹、廢器、丹爐的圖 |
| `93-0-craft-kit.js` | `XX.craftKit`：畫面的殼與共用零件、對話框、結果頁、快捷鍵 |
| `93-a-alchemy-ui.js` | 煉丹（`#xxAlch`，L 鍵） |
| `93-b-forge-ui.js`、`93-c-forge-refine.js` | 煉器（`#xxForge`，U 鍵）與裡面的精修 |

## 1. 開關

`XX.craft.open('alchemy', 丹方 id)`、`XX.craft.open('forging', …)`、`XX.craft.open('enhance'…, 裝備 id)`（後面幾種是煉器裡的精修）。`close／toggle／isOpen／refresh` 照舊。開著時 `XX.state` 是 `menu`、`XX.paused` 為真、`body` 有 `xh-modal ck-open`；關閉時還原成原來的狀態。

## 2. 一座畫面

```js
const S = XX.craftKit.screen({
  id: 'xxAlch', type: 'alchemy', kind: 'pill', name: '煉丹', key: 'KeyL',
  panes: [['mat', '材料庫', html], ['pill', '丹藥', html], ['waste', '廢丹', html]],   // 右欄分頁，html(S) 回傳字串
  left(S), leftHead(S), dock(S), belly(S), stage(S), act(a, v, 元素, S) … });
XX.craftKit.register('alchemy', S);
```

`S.ch` 是這一爐的選擇 `{ auto: 'low'|'high', use: { 材料: '星' 或 { 星: 份 } }, assist, els }`，直接交給 `XX.craft.preview／make`；`S.n` 爐數、`S.pv` 最近一次試算、`S.res` 正在看的結果、`S.dl` 開著的對話框。
`S.refresh()` 排一次重畫（同一幀只畫一次，內容沒變的欄不重寫，捲動位置留著）；`S.setPane(k)` 只改分頁，要自己接 `refresh()`。`S.back()` 退一層：對話框、結果、抽屜、整個畫面。

按鈕一律用 `btn(a, v, 內容, { c 類別, d 停用, l 朗讀文字, x 其他屬性 })`，點擊由殼統一接手；共用的 `a`（`dlg slot use mixn feed star comb am auto …`）殼會處理，其餘交給畫面的 `act`。

對話框 `S.dlg(名, 參數)`：`why` 機會的來處、`pick` 選星與自己配、`assist` 輔材、`pity` 火候、`fire` 靈火、`furnace` 爐、`star` 丹方升星、`lv` 手藝。

## 3. 版面

| 條件 | 排法 |
|---|---|
| 其他 | 三欄：清單、爐與爐台、材料庫 |
| 高 ≤ 540 | 橫向手機：左爐右爐台，清單與材料庫是抽屜，開關在標題列；結果頁在右側 |
| 寬 ≤ 900 且較高 | 直向：上爐下爐台，抽屜開關在最下面 |

樣式都在 `.ck` 之下，層級 92；提示（`#xhTop`）在畫面開著時提到 93，移到上方。舞台中心由殼量測版面後交給 `XX.craftStage`，所以爐永遠在沒被遮住的地方。

## 4. 成色圖

`XX.itemVar.tag(id, px, 成色)`、`canvas(…)`；成色是 `XX.vr` 的鍵：`'0'`–`'3'`、`'p:效果'`。一般介面用 `XX.itemPage.icon(id, px, 成色)`。
行囊的格子畫手上最好的一種，角落的字是品階（凡靈玄地天）；從前用星表示品階，和材料星等混淆，已拿掉。物品卡可點各成色看圖與藥效。「獲得 七葉金創草 ★★」「少林小還丹・二紋」這類提示會配上對應的圖。

## 4-1. 煉器畫面

左欄三頁：**裝備**（十三類圖格）、**器材**（方子列）、**精修**（手上能做這一項的裝備）。選一類之後，爐台上選品階印；品階底下的方子是 `XX.craft.gear.rec(類別, 品)`。
- 爐腹前只放暗影，輪流換這一類的造型，點它可看全部造型；**不預告成品**。暗影是 `sil()` 從圖示畫成單色，一次畫一張並快取。
- 五行格最多 `CG.EL_MAX` 份，`shareBar()` 依 `preview().gear.add` 即時畫出每一行的機會；沒放就是十行均分。
- 結果卡 `card()`：名字、品階、品質、器紋、五行、能力、和身上同一格的比較（`XX.equipUi.compare`），可換上、拆解、細看。玄品以上、完美、淬鍊過的，拆解要點兩次（`sure()`）。
- 精修六項在 `93-c-forge-refine.js`：畫面由 `XX.forgeRefine` 畫，規則在 `XX.gearRefine` 與 `XX.craft.enhanceGear`。熔煉鍛造、器魂兌換在「拆解」頁的對話框。
- `XX.craft.open('enhance'｜'recast'｜'infuse'｜'ascend'｜'spirit'｜'salvage', 裝備 id)` 直接開到那一項；`open('forging', 'frg_g_sword_2')` 開到那一類那一品。
- 場地：雲夢宗煉器坊大爐前可按互動「開爐煉器」，鐵無鋒的對話也有「借大爐煉器」，都只開煉器；丹房在丹峰，只開煉丹。

## 5. 鍵盤與手把

L 煉丹、U 煉器（再按一次關閉；沒開對話框時按另一個鍵，直接換到另一個畫面）、Esc 退一層。手把在 `83-gamepad.js` 的 `ckD`（對話框）、`ckP`（演出，確定或返回都是略過）、`ckR`（結果）、`craft`、`forge` 五列。各畫面的 `key_` 先於共用的方向鍵與 Enter：煉器按 1–5 選品階、Q／E 換頁；精修按 1–6 或左右選項目、上下選裝備、Enter 做當下那一項。

標題列的「合」與材料卡的「三合升階」打開三合升品（fuseui.md），關閉後回到原來的畫面。

## 6. 新增一座畫面或零件時

- 兩個檔都可以在執行中重新載入（會先拿掉舊的樣式與節點），方便調整。
- 字不小於 12 px；觸控鈕不小於 44 px。

## 7. 兩個地方與四周的接線（`99-zq-craft-places.js`）

- 丹房（丹峰，`XX.dan.venues.peak`）只開煉丹；煉器坊（鐵無鋒的大爐）只開煉器。爐前按互動直接開；拜入宗門後兩處在小地圖與輿圖上有銅色標記（`TL.markers()` 的 `kind: 'place'`），第一次走近說一句這裡做什麼。青州城丹師公會的爐前同樣可開。
- 第一次開爐自動翻開說明（`DLG.guide`），之後按標題列的「？」。看過的記在存檔 `craftui.g`；走近過的地方記在 `craftui.at`；`craftui.fast` 是快轉。
- 自家工房三級起開爐也算場地：成器 +1／2／3%（`92-d-forge.js` 的 `homeForge()`）。
- 材料星等的來處：採集、田、妖物、寶箱、秘境、飛舟奪寶、靈獸帶回，以及丹道貨架（每輪行情換一次星，價 ×1.45／×2.1）。灶房用有星的料，平均每星多 12% 機會多得一份。
- 殘頁的來處：首領與精英、秘境、修練塔每五層首通、世界首領、丹師考核、丹單、第一次勝過某人的比煉、丹房與煉器坊的四則奇聞、店鋪。
- 地品的兩味難料有固定買處：庚金太白神鐵（鐵無鋒，260 靈石）、空冥空間玄石與天蠶冰絲靈繭（青溪坊市錢多多，480／170）。掉落仍比較划算。
- 面板「其他加成」列出正在生效的丹韻與藥力；GM「物品」可選成色，「裝備」可選器紋與完美，「人物」可改煉丹、煉器等級。
- `node tools/sim-path.mjs` 從一級一爐一爐練到十級，數出爐數、靈石與材料；`node tools/test-pad.mjs --only craft` 用手把走一遍兩個畫面。
