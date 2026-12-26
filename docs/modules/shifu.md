# 師父（`XX.shifu`）

規畫：`docs/design/MASTER_PLAN.md`。測試：`node tools/test-shifu.mjs [--only post,save,change,call,arts,trial,new,break,words,reload]`。

| 檔案 | 內容 |
|---|---|
| `99-zs-shifu-1-core.js` | 底：存檔、站位、對話、改選、傳音、大典流程、絕學登記、試招場地、印、信物、除錯 |
| `99-zs-shifu-2-arts.js` | 三門絕學的行為與畫面（登記到 `arts.reg`） |
| `99-zs-shifu-3-scene.js` | 演出（掛到 `scene(名稱, fn)`） |
| `99-zs-shifu-5-lines.js` | 全部台詞 `XX.shifuLines`；只在用到時才讀，所以排在後面沒有關係 |

師父是誰以 `ch1.state.master`（`branch_yunlan` / `branch_xuanshuang` / `branch_chiyang`）為準；存檔 `shifu` 裡的 `m` 只是上次看到的。別處一律用三個短名 `yunlan` `xuanshuang` `chiyang`。

## 狀態

| 情形 | 站位 `where(k)` | `need()` | 對話 |
|---|---|---|---|
| 第 30 回之前 | tower | `false` | 原本的 |
| 第 30 回 | tower | `false` | claim → 選師父 → bow → 廣場 tea |
| 第 31 回起、沒有師父 | tower | `'none'` | 選師父（領過的不再給） |
| 有師父、還沒喝茶（所有舊檔、大典中斷） | 自己的師父 `tea`，其他人 `post` | 師父的短名 | 敬茶／試招／改拜（一次）／先說別的 |
| 喝過茶 | post | `''` | 你剛做過的事 → 平常的話 |

- 大典（`staging`）只在記憶體。`choose()` 先把師父寫進存檔再開始演，所以重新載入、倒下、走遠、開打，結果都是「有師父、還沒喝茶」，走補茶那條路。
- `staging` 期間 `XX.ch2.start()` 直接返回；`flow()` 收尾一定放開並再叫一次。
- 茶禮只由 `giveTea()` 給：`tea` 為 0 才給，信物另外查庫房。

## 給演出檔：`scene(名稱, async ctx => {…})`

| 名稱 | 什麼時候 | 在哪裡 | 結束後 |
|---|---|---|---|
| `claim` | 第 30 回第一次開口 | 摘星樓 | 自動打開選師父的對話（`ctx.id` 是正在對話的那位） |
| `bow` | 跪下三叩之後：扶起、玉令、兩位的贈禮、爹娘 | 摘星樓 | 自動淡出到廣場 |
| `tea` | 敬茶；`ctx.mode` 是 `'new'` 或 `'late'` | `spots.TEA`，玩家已在 `TEA.hero`、面向師父 | `new` 接三張舊卡片與第二章 |
| `trial` | 試招開始後 | `spots.YARD` | 停止時自動打斷；不要自己結束試招 |

沒有掛、或丟出例外：自動改用 `shifu.plain[名稱]`（只有對話，內容相同），例外記進 `XX.errors`。

`ctx`：

- `id` `who`（師父資料）`mode` `kid` `cx cz r`（離開這個圈就中斷）`max`（最長秒數，預設 240）
- `await wait(秒)`、`await until(fn, 最長秒數)`：遊戲時間，選單開著時不走。略過之後 `wait` 立刻完成
- `await talk({name, text, choices})` → 第幾個（關掉 −1）；`await say(人名, 一段或多段, 最後的按鈕)` → 看完 `true`、中途關掉 `false`。演出裡只用這兩個，支線與比試才不會插進來
- `await fade(毫秒, 黑的時候做的事)`、`go({x,z,yaw})`
- `place(k, {x,z,yaw} | null)`：借用某位師父**真正的身體**站到別處；`fig({...})`：臨時人物。兩者都會自動歸還
- `lock(true|false)`：鎖住走動，自動解開
- `give()`：茶喝下去的那一刻叫；給信物、第一式、修為。可重複叫。沒叫到就在結束時補
- `skip()`：給「略過」按鈕用；`onEnd(fn)`：收燈、收貼花、收鏡頭，任何結束方式都會跑
- 中斷時正在等的 Promise 會被拒絕，**不要用 `catch` 吞掉**；`skipped`、`dead` 可以讀

中斷的原因：`dead` `title` `mode` `fight` `left` `long` `debug`。

## 給絕學檔：`arts`

```js
XX.shifu.arts.reg('yunlan', {
  hooks(a) { return { hit(…) {…}, tick(dt) {…} }; },   // a = { id, form 1–3, trial }；每次重算戰鬥數值都會叫，狀態放在外面
  reset(a) {}                                          // 換一門、換式、開始試招時叫：清掉累積
});
```

- 可用的名字與 `60-combat.js` 的 HOOKS 相同：`dmg critCh critDmg hit crit kill hurt cast tick`。重算會清掉 HOOKS，但 `C.hookSources` 每次都接回來，而且只接一次。
- `arts.foe(e)`：算不算數的敵人（木人只在試招時算；凡人、認輸的不算）。
- `arts.later(fn)`：下一個 tick 才做。`hit` 裡不可以直接打人（會蓋掉共用的 CTX）。
- `arts.strike(敵人或陣列, 倍率, {crit, element, kb, x, z, noFx, silent, heavy})` → 總傷害；以裝備中的近戰技能為底。`arts.busy` 為真時表示這一下是絕學自己打的，`dmg`／`critCh` 裡要先看它。
- `arts.active()`、`arts.level(k)`、`arts.learn(k, n)`。
- `XX.on('dodged', …)`：翻滾與屬性閃避都會發；翻滾時 `XX.isDodging()` 為真。翻滾不花任何東西，只有 0.55 秒冷卻。
- 線上：替身怪 `e.rep` 的傷害經 `XX.netmob.hit`，狀態經 `XX.netmob.status` 都會送出去。
- 畫面限制：每門最多一個貼花、一盞燈。

`seal.set(v 0–1, 就緒, 標記)`：血條旁的印。值沒變就不動 DOM，可以每個 tick 叫。標記放在 `data-m`。

`trial.start(k)` / `trial.stop('done')`：三個木人、60 秒、停了送回原處；期間 `arts.trialId` 有值，存檔不變。

## 事件

`shifuState(state)`、`shifuCall(k)`、`shifuChange(from, to)`、`shifuTea(k, 1 新 | 2 補)`、`shifuArt(k, 式)`、`shifuScene(名稱, 'start' | 'ok' | 'error' | 原因)`、`shifuTrial(k, 開始?)`。

## 傳音

`call.say({ id, text, sub, sec, done })`：等 `busy()` 為空並安靜 4 秒才顯示；開打就收掉，三秒內被打斷會重說。佇列只有一格，三分鐘過期。後面幾批的傳音都走這裡。

## 除錯

`XX.debug.shifu(狀態, 哪一位)`：`ch30`、`call`（舊檔剛進遊戲）、`tea`（站在等茶的師父面前）、`redo`、`null`、`done`。會改寫目前的存檔。

## 站位（實測）

雲嵐 (−10, 3)、玄霜 (118, 28)、赤陽 (−21, −17)、敬茶 (−1, −9.5)、試招 (−2, −25)。規畫寫的 (−9, 3) 離牆只有 3 公尺、(113, 38) 是斜坡，所以各移了一點。摘星樓上每人身邊只有 0.4–1.6 公尺空地，試招不能放在樓上。
