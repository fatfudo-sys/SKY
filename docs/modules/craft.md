# 煉丹與煉器（XX.craft）

兩門手藝各有等級、爐、靈火、火候與方子的星。所有規則都在這裡，畫面只負責畫和播。

| 檔案 | 內容 |
|---|---|
| `84-a-variants.js` | `XX.vr`：星等與丹紋的成色表（純函式，行囊與庫房共用） |
| `84-gear-name.js` | `XX.gearName`：煉器成品的名字 |
| `92-0-craft-data.js` | `XX.craftData`：丹方、器材方、爐、靈火、火料、鍛造材料、五行材料 |
| `92-a-stars.js` | `XX.stars`：哪些材料有星、來源、三合一、自動挑 |
| `92-b-craft-core.js` | `XX.craft`：狀態、試算、開爐、廢料、升星、靈火、淬鍊、存檔 |
| `92-c-pills.js` | `XX.pills`：丹紋的藥效、完美丹的加乘 |
| `92-d-forge.js` | `XX.craft.gear`：選類別與品階的鍛造 |
| `92-z-craft-panel.js` | 暫時的面板；新畫面接手 `open／close／toggle／isOpen／refresh` 後可刪 |

測試與試算（都不開瀏覽器）：`node tools/test-craft.mjs [次數]`、`node tools/sim-craft.mjs`、`node tools/names-craft.mjs [個數] [種子]`。

## 1. 給畫面用的 API

```js
const C = XX.craft;
C.stats('alchemy')      // { lv, rank, xp, need, crafted, failed, furnace, furnaceLv, nextFurnace, batch 一次可連開幾爐, extra 多得一份的機會, fire, pity }
C.list('alchemy')       // 丹方；list('forging') 只有器材方（淬火石、穩火符…）
C.gear.cats; C.gear.grades; C.gear.rec('sword', 2)      // 裝備：只選類別與品階，配方 id 是 'frg_g_sword_2'
C.preview(id, choice)   // 試算，見下。不改任何狀態，可以每次點選都叫
C.make(id, choice, n)   // 連開 n 爐（不超過 stats().batch）。先全部結算，再回傳 { ok, results, stopped, reason }，畫面照著慢慢播
C.waste('alchemy')      // 廢丹／廢器 [{ i, name, rec, tries, rate, stones, odds:[無紋, 一紋], back:[{ id, n, mix, avg }], ok, reason }]
C.refine(i); C.recycle(i); C.recycleAll('alchemy')      // recycle → { ok, got:[[id, n, 成色表]] }
C.fire('forging')       // { lv, name, color, color2, xp, need, next, bonus, opens 開得了的最高品（1–5）, nextOpen:{ grade, lv }, max }
C.fuels(); C.feedFire(type, id | 'stone', n, 星)        // 餵火；fires[type] 是十級的名字與顏色
C.furnaceInfo(type); C.upgradeFurnace(type)
C.recState(id)          // { key, s 星, p 熟練, next:{ s, pages, prof, item, have, ok, reason } }
C.raise(id)             // 升一星（別名 raiseRecipe）
C.combineStars(id, 星, n); XX.stars.combineInfo(id, 星)  // 三份同星 → 一份高一星
C.autoPick(id, n, 'low' | 'high')                       // 回傳 { 星: 份 }，只是挑，不拿
C.useMode(); C.setUseMode('low' | 'high')               // 吃丹時先用尋常的還是先用好的
```

**choice**（都可省略）

| 欄位 | 值 |
|---|---|
| `auto` | `'low'`（預設）先用低星、`'high'` 先用高星 |
| `use` | `{ 材料id: 'low' | 'high' | '0'…'3' | { 星: 份 } }`，逐格指定，蓋過 `auto` |
| `assist` | `'none'`、`'stones'`（+8%，另付 品×20 靈石）、`'charm'`（護爐穩火符：+12%，失敗保住最好的一半材料） |
| `els` | 只有裝備：至多三份五行材料的 id，可重複；`C.gear.elMats()` 列出行囊裡能用的 |

**preview 回傳**

```js
{ ok, reason, place /* 換個地方就能煉 */, rec, grade, avgStar, recStar,
  mats: [{ id, name, need, have, starable, use, mix /* 這一爐會拿走的 { 星: 份 } */, ok, el, reason }],
  stones: { total, base, assist, fee }, time /* 秒，給演出 */, fireNeed, max /* 現在能連開幾爐 */,
  success: { rate, sure, parts: [['基礎', 68], ['材料星等', 15], …] },
  quality: { score /* 0–100 */, parts: [[名目, 分]] },
  lines: [無紋, 一紋, 二紋, 三紋, 完美] /* 成功之後的機會，合計 1；器材是 null */,
  out: { id, qty, extra }, pity: { v, need, w, left, sure },
  gear: { first, has /* 帶有這個五行的機會 */, none, dual, quals: [{ name, p }], affixes, pool /* 幾種造型 */ } }
```

**結果**：`{ success, recipeId, type, rate, lines, perfect, qualLabel, outId, qty, key 成色, bonus:{ name, desc }, doubled, xp, lv, leveled, used, stones }`。裝備另有 `gear: true, itemName, gearName, els, gearQual`。失敗有 `waste`（廢料編號）、`refundStones`、`saved`。

**事件**：`craftDone(結果)` 每爐一次、`craftRefine(結果)`、`craftState(type)` 有任何變動（重畫用）、`craftFire(type, 級)`、`craftFurnace(type, 級)`、`craftRecipeStar(key, 星)`、`craftLevelUp`、`gearEnhanced`、`starsCombined(id, 星, n)`。裝備的 `recipeId` 是 `frg_g_類別_品`，劇情的煉器步驟照樣計數。

**場地掛勾**：`C.setPlace(type, { gate(rec), bonus(rec), title(lv), barHTML() })`。煉丹由 `99-zdan.js` 用 `setDan` 接上；煉器預設只認雲夢宗煉器坊（成功率 +5）。

舊介面仍在：`craft(id, opts)`（開一爐並跳提示）、`calcRate`、`canAfford`、`recipes`、`furnaces`、`gearMeta`、`enhanceGear`、`addXp`…

## 2. 星等與丹紋怎麼記

`town.bag[id]` 永遠是總數。`town.vr[id] = { 成色: 份 }` 只記不是素品的部分，素品＝總數減去它們，所以舊存檔不必轉換。

- 成色：`'1'`、`'2'`、`'3'`（材料是星、丹藥是紋）；`'p:加乘'` 是完美丹。
- `TL.give(id, n, 成色 | 成色表)`；`TL.take(id, n, how)`；`TL.takeV` 同 take，但回傳真的拿走的成色表；`TL.mix(id)` 看全部。沒指定就**先拿低的**，所以任務、買賣、送禮都不會用掉好料。
- 洞府庫房同樣：`HOME.store.add(id, n, 1, 表)`、`takeV`、`mix`。
- 送禮：物品編號寫成 `id~成色`，伺服器不必改。沒更新的舊版客戶端不認得，收信時會收不到有星的那一份。
- 有星的：藥材、礦材、妖材、五行精魄。沒有星的：淬火石、穩火符、洗煉砂、器靈石、器魂、木材、種子、殘頁。

來源：採集與農作的品質（下品～極品＝0～3 星，跟著採集等級、田土、照料走）；妖物一般 12／2／0%、精英 42／15／3%、首領 50／37／13%（一／二／三星）；秘境越深越高；商店賣的都是零星。三合一費 1／3／8 靈石 × 貴重程度。商店收購不看星與紋。

## 3. 公式

**成功率**＝基礎＋師階（每級 +4，越階每級 −6）＋爐（0／6／12／18／22）＋材料平均星 ×5＋方子星 ×3＋地火＋銘牌＋靈氣（≤10）＋輔材＋火候心得（突破丹），限 5–98%。全用零星材料時與舊版相同。

**品質分 T**＝材料平均星 ×14＋方子星 ×6＋（靈火級−1）×2＋師階差（−8～+10）＋（爐級−1）×2＋地火 ×0.5，限 0–100。令 t＝T／100：

- 至少一紋 .24＋.74t；至少兩紋 .06＋.82t^1.3；三紋 .01＋.59t^1.7；其中完美占 .08＋.17t。

**產量**：配方份數，另有 `extra` 的機會多一份（等級每級 1.2%、爐級每級 3%），完美再多一份。**一次連開** 1／2／3／5／8 爐（依爐級）。

**火候**：每爐按品階累積 1／2／3／4／6，滿 40 倍（即連續 40 爐同品沒出完美）下一爐必成且完美。出了完美就扣掉。兩門手藝各記各的，低品攢的可以用在高品，但要多得多的爐數。

**靈火** 1–10 級：要 12／30／60／100／160／250／380／560／800 點。火料每份 3–60 點（星等每星多五成），每點另花一枚靈石；只用靈石是四枚一點。黃品以下 1 級、玄品 2 級、地品 3 級、天品 5 級才開得了爐。

**升星**：丹方要 2／4／8 頁殘頁（品階越高越多，天階 2.5 倍）和成 5／15／40 爐（品階越高越少，天階 .3 倍）。煉器以「類別」計，各品共用，頁數 3／6／12。殘頁來自精英、首領、秘境、丹師考核、丹單與幾處店家。

**廢料**：失敗留下廢丹或廢器，至多 60 份，滿了最舊的自動回收。精煉花本爐靈石的八成，成功率 18＋基礎 ×.25＋星 ×4＋靈火−1（20–60%），可試兩次，成了是無紋（75%）或一紋（25%）。回收每份材料有 40／30／20% 的機會還回來（沒試過／試一次／試兩次），星等不變。

## 4. 丹藥的紋

| | 無紋 | 一紋 | 二紋 | 三紋 |
|---|---|---|---|---|
| 回復、修為 | ×1 | ×1.12 | ×1.25 | ×1.4 |
| 增益丹：藥力／時間 | ×1／×1 | ×1.08／×1.1 | ×1.16／×1.2 | ×1.25／×1.3 |
| 衝關丹 | — | +1% | +2% | +3%（兩味合計至多 +6%，總成功率仍以 95% 為限） |

完美丹＝三紋＋隨機一種：壯骨、鋒芒、護體、輕身、回春、湧泉、悟道、凝神（十分鐘增益）、雙效（這顆藥力再加三成）；衝關丹則是道心（再 +2%）、留香（失敗還一顆）、順行（修為 +10%，三十分鐘）。

`TL.useItem(id, 成色)` 指定吃哪一種；快捷鍵與自動服用照 `useMode`。衝關一律先用最好的。畫面上的說明用 `XX.pills.info(id, 成色)` 與 `XX.stars.label／short／tag`。

## 5. 煉器

只選類別與品階。出爐時依序決定：五行 → 造型（合五行的基底機會三倍，不合的四分之一）→ 品質 → 詞綴 → 器紋 → 名字。

- 五行材料的份量（百分點）：精魄 35、主材 22、輔材 4–14，每星再加四分之一；合計至多 90%，剩下照天然的機會平分。放兩種五行，雙屬性的機會最多再加四成。
- 品質權重的加成＝.3＋等級 ×.06＋T ×.02。
- 器紋每道：基礎數值與詞綴 +5%。完美＝三道器紋＋一條額外能力，重鑄動不到。
- 等級需 1／3／6／10／15，品階不超過境界上限。
- 存在 `town.gx[uid]`：原本的欄位再加 `f:1`（煉器所成）、`ln`（器紋）、`px`（完美的能力）、`nm`（名字）。

從前指名鍛造的固定裝備（`frg_01` 等，資料裡標 `old`）不再列出；`XX.craft.craft('frg_01')` 仍可用，手上已有的不受影響。

## 6. 名字

`五行字＋能力字＋種類`，例「焚霜裂甲重劍」「御嵐伏虎長棍」；完美的中間多一段「・護心」；沒有能力的凡品用匠人的字（素紋、寒爐…）。種類取自造型，所以扇還是扇、鞭還是鞭。`BAD` 擋掉前人作品裡的名號與不通的字組。四萬次約有三萬八千個不同的名字；鍛成時避開行囊裡已有的，並寫進存檔，日後注靈、重鑄、升階都不改名。掉落的裝備仍用原來的命名。

## 7. 存檔與轉換

鍵 `craft`，`v: 2`。`XX.craft.sanitize(raw)` 是純函式，舊版、雲端、匯入、壞掉的存檔都經過它（`load` 時）。舊存檔的等級、熟練度、爐、次數、固定裝備的淬鍊全部保留；靈火依舊等級給到足以煉原本煉得動的丹；方子一律零星。

## 8. 收益（`tools/sim-craft.mjs`）

| 等級 | 零星材料 | 三星材料 |
|---|---|---|
| 1 | 92%，平均 .38 紋，完美 2.7% | 98%，1.03 紋，2.5% |
| 5 | 89%，.44 紋，2.8% | 98%，1.14 紋，2.8% |
| 10 | 86%，.63 紋，2.9% | 98%，1.44 紋，4.8% |
| 15 | 98%，.85 紋，2.5% | 98%，1.77 紋，7.5% |
| 20 | 98%，1.15 紋，2.9% | 98%，2.18 紋，11.7% |

- 從一級練到滿級約 170 爐；試算的那一次，第一顆完美丹在第 60 爐（單次結果，會有出入）。低等級的完美率幾乎全來自火候，所以各星相近。
- 煉器的攻擊是同品首領掉落的 1.01–1.14 倍，好處主要在能挑五行。
- 買料煉丹再賣：單爐可賺，但貨架有限。滿級把四處買光，每 20 分鐘約 1350–1600 靈石，比舊版同條件少四分之一以上。
- 鍛造再拆解或賣掉都虧。回收只還四成材料。
