# 師父（`XX.shifu`）

規畫：`docs/design/MASTER_PLAN.md`。測試：`node tools/test-shifu.mjs [--only post,save,change,call,arts,moves,trial,new,break,rite,old,steps,places,forms,mates,words,input,reload] [--touch] [--turn N]`。`steps` 在每一段用不同的方式打斷（`--turn` 換一輪配對）；`input` 用真的按鍵、滑鼠、手把走完，`--touch` 改成手機觸控。

| 檔案 | 內容 |
|---|---|
| `99-zs-shifu-1-core.js` | 底：存檔、站位、對話、改選、傳音、大典流程、絕學登記、試招場地、印、信物、除錯 |
| `99-zs-shifu-2-arts.js` | 三門絕學的行為與畫面（登記到 `arts.reg`） |
| `99-zs-shifu-1b-rite.js` | 演出 `claim` `bow` `tea`（見「拜師大典」） |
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

沒有掛、或丟出例外：自動改用 `shifu.plain[名稱]`（只有對話，長話短說：`bow` 一頁、`tea` 四頁；給的東西一樣），例外記進 `XX.errors`。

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

## 拜師大典（`99-zs-shifu-1b-rite.js`）

- 說話用自己的字幕 `#sfR`，不用對話框：遊戲時間照走，人會呼吸、茶會冒煙。點一下（任何鍵、手把 A）往下，右上角「略過」（Esc、手把 B）只略過這一段；時間到自己往下。手把那一行在 `83-gamepad.js` 的 `RT_`。
- `XX.shifu.taken(名字)` 為真時，`88-ch1-story.js` 把那個人平常的身體收起來，演出另放一個，所以不會有兩個同樣的人。演完就還。
- 對話開著時遊戲停著，人不會重新出現，`act()` 換頁鏡頭也不知道。所以選師、確認卡、改拜、補茶這幾頁都經過 `look(d)`：先 `XX.ch1.sync()` 與 `figBridge.select()/sync()`，再告訴 `XX.fine.talk` 現在是誰在說話，鏡頭才會轉到那一位。改拜時另外兩位走到 `SIDE` 兩點，走遠了就還。
- 喝茶的樣子：細做的人用 `rite_sip`；還沒做好的遠看人偶站著喝，用 `o.sip`（0–1，右手到嘴邊，`46-figures.js`）。
- 人的高度、樣貌都不假設：師父由名字認領細做的身體（`49-fine-people.js`），姿勢用 `take sip lift hoist crouch talk`，figKit 與細做的人各有對應（`48-figbridge.js` 的 `NUM`；`XX.fine.poses`）。
- 主角的跪、叩、奉茶是 `rite_kneel rite_kow rite_offer rite_give rite_sit rite_cheer`（`XX.heroActs`），片段在執行時用 `HERO.addClips` 加進去。循環片段的最後一個關鍵格不可以剛好落在 `dur`，會除以 0。
- 光線只在自己這台暫停：`XX.day.snap/hold/restore`，在黑幕裡換。
- 道具一份網格，`ITEMS` 有東西才畫。low 畫質廣場最多六個人（含主角），high 九個。
- `rite.beat` 是現在演到哪一段，`shifuSay` 事件是每一句話；測試與拍照用。
- 要把主角抬高（坐肩頭、站小凳）寫 `HERO.raise`；`HERO.lift` 每個 tick 都會被 50-player 重算，直接寫沒有用。
- 直立手機：`cam` 依鏡頭遠近退後並放寬視角，新鏡頭要直立、橫放各拍一次。觸控介面的根是 `#xt`、`#xtStack`、`#xhTop`。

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

## 第一式（`99-zs-shifu-2-arts.js`）

自己發動，沒有按鍵，不佔技能欄。數值都在 `arts.tune`，說明文字在檔頭的 `TEXT`。

| 門 | 怎麼發動 | 效果 | 印 |
|---|---|---|---|
| 留白 | 打中滴墨：招式每 1.5 秒最多一點，普攻每 3 秒一點；三點成圈，冷卻 12 秒 | 5 公尺的墨圈留 6 秒，每秒打一次；圈裡緩速兩層（35%），首領一層（20%）；站在圈裡少受 25% | 三個墨點；外圈是墨圈還剩多久／冷卻 |
| 聽劍 | 翻滾時躲過一擊（無敵擋掉，或滾出地上的範圍：`60-combat.js` 的 `slipped`），冷卻 4 秒。備用：交戰中停手 2.5 秒（離上一劍 5 秒以上），或 7.5 秒沒響過，劍自己響，力道六成 | 3 秒內下一擊必定暴擊、多六成（同一下掃到的其他人減半；招式越大，多算的人越少），下一個 tick 帶出 8 公尺霜劍（目標旁 2.2 公尺也濺到），凍 1.2 秒；首領改緩速 2 秒 | 結霜 |
| 不滅爐 | 招式 +18（多段招式除以段數開根號），普攻 +3，同一下第二個敵人起算四分之一，每秒最多 14；停手 4 秒後每秒退 6 | 火過 70 傷害多兩成；滿 100 炸開 6 公尺，扣當前氣血 8%（至少留 1），3 秒不添火 | 外圈是火候 |

份量：傷害用「玩家對這個敵人一秒打得出多少」計（`per(e)`，普攻與兩格招式照各自的冷卻平均），再乘 `sec` 秒；`base／lo／hi` 是「攢」：離上一次越久越重。所以境界、裝備、冷卻快慢都不必另外調。霜劍會先扣掉那一下暴擊已經多打的份（`took`）。改任何一個數字都要重跑：

```
node tools/sim-shifu.mjs            # 77 格 × 三門，約三分鐘；--quick 約半分鐘；超出範圍 exit 1
```

模擬用真的戰鬥程式，暴擊以期望值計；範圍是每一門平均多 6.5–9.5%，單體／五隻／趕路／手動／自動／不閃各類的平均差距在 3 個百分點內。

- 和計畫不同的地方：留白普攻也滴墨（低境界打不出招式的人才用得到）；圈的緩速沿用現有狀態（35%／20%，計畫寫 40%／15%）；不滅爐每秒上限 14（計畫 40，那樣一半時間都在火旺）；各門倍率改成秒數。
- 線上別人那台的怪（`e.rep`）：緩速、冰凍照送，但那邊只收種類與層數，時間用預設（緩速 4.5 秒、冰凍 2.2 秒），所以緩速約 2 秒送一次（首領 4.6 秒，才不會疊成兩層），冰凍只送一次；首領不送冰凍。傷害走 `netmob.hit`。
- 畫面：一支著色器 `sfArt`，掛在 `drawFxLate`；同時最多一個貼花、一盞燈、一個立起來的東西，墨點最多六個。沒有東西時一個 GL 呼叫都沒有。低畫質少一層雜訊。
- 試招的演出也在這個檔（`scene('trial')`）：師父站在場邊；玄霜每三、四秒出一線劍氣，讓人練閃，傷害只有 1。
- 平日找任何一位師父都有「試招・○○」；技能書標題列一行、右欄一格說明（`arts.bookLine／bookCard／info`）。

## 事件

`shifuState(state)`、`shifuCall(k)`、`shifuChange(from, to)`、`shifuTea(k, 1 新 | 2 補)`、`shifuArt(k, 式)`、`shifuScene(名稱, 'start' | 'ok' | 'error' | 原因)`、`shifuTrial(k, 開始?)`。

## 傳音

`call.say({ id, text, sub, sec, done })`：等 `busy()` 為空並安靜 4 秒才顯示；開打就收掉，三秒內被打斷會重說。佇列只有一格，三分鐘過期。後面幾批的傳音都走這裡。

## 除錯

`XX.debug.shifu(狀態, 哪一位)`：`ch30`、`call`（舊檔剛進遊戲）、`tea`（站在等茶的師父面前）、`redo`、`null`、`done`。會改寫目前的存檔。

## 站位（實測）

雲嵐 (−10, 3)、玄霜 (118, 28)、赤陽 (−21, −17)、敬茶 (−1, −9.5)、試招 (−2, −25)。規畫寫的 (−9, 3) 離牆只有 3 公尺、(113, 38) 是斜坡，所以各移了一點。摘星樓上每人身邊只有 0.4–1.6 公尺空地，試招不能放在樓上。
