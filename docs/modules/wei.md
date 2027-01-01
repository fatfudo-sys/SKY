# 第四章《千梯問道》與外掛步驟（`XX.saga.kind`）

故事與答案：`docs/STORY_CH4.md`。

測試：`node tools/test-wei.mjs [--file built.html] [--only number,old,chain,ext,fight,ember,words,reload] [--shots --out DIR]`。慢的機器加 `LOOK_PATIENCE=6`。

- `node tools/sim-spy.mjs`：不開瀏覽器，兩三秒。證明「誰的手」只有一種答案、沒有死路。**改了證物、答案或規則就要跑。**
- `node tools/play-wei.mjs --by mouse|touch|pad [--hero man] [--from 4]`：從 4.1 玩到 4.4，只用真的點擊、觸控、假手把。三種玩法不同：滑鼠先冤枉一個人，手指一次就對，手把錯三次。

| 檔案 | 內容 |
|---|---|
| `99-saga-1-engine.js` | 任務引擎：章次、舊檔、`ext` 步驟、`pts` `pad` `keep` |
| `99-saga-1b-ext.js` | `tail`；`nail` `clue` 的簡單版（下面兩個檔會換掉它們） |
| `99-saga-4b-ch4.js` | 4.1–4.4 的字句與查案的資料 |
| `99-saga-4c-ch4.js` | 4.5–4.13 的字句。`XX.wei` 比它晚載入，只能在函式裡用 |
| `99-saga-5c-wei-side.js` | 十件小事 wa1–wa10，`XX.saga.weiAllies`、`weiSettle()`（4.13 做完時把舊交情算進去，只算一次，記在 `wei.old`） |
| `99-sw-wei-1-rooms.js` | 庶務院、外門寢舍、藏經外樓、塔頂密室；山上的西門抄本、火簿、地火口、暗渠、玉階、貓。`XX.weiSite` |
| `99-sw-wei-2-clue.js` | 案卷：規則 `XX.weiRule`、畫面 `XX.weiBook`、步驟 `clue` `room`、六個人的對話 |
| `99-sw-wei-3-nail.js` | 拔釘：步驟 `nail`、畫面 `XX.weiNail` |
| `99-sw-wei-0-core.js` | 圍山（局）：進出、倒下、存檔、傳送、什麼不能用。`XX.wei` |
| `99-sw-wei-5-sky.js` | 圍山的天色、血幕、雲上的船、鐘鼓 |
| `99-sw-wei-6-catch.js` | 步驟 `catch` `carry` `count` `both` |
| `99-sw-wei-7-under.js` | 暗道與青石巷的地窖、步驟 `stealth`、獸欄、會動的板子、肩上的繃帶 |
| `99-sw-wei-8-run.js` | 步驟 `run` `hush` |
| `99-sw-wei-9-voyage.js` | 步驟 `voyage`（追逐、水路、短片） |
| `99-sw-wei-b-story.js` | 步驟 `noon` `say` `fleet`、旁邊站著的人 `folk`、三場仗的掛勾、圍山期間山上五個人的一句話 |
| `99-sw-wei-a-debug.js` | 每一種步驟的試玩入口 |
| `99-sw-wei-4-night.js` | 這幾回的時辰 `XX.weiHour`、步驟 `sit` |
| `47-a-second-tier.js` | 孫執事、錢副執事、吳執事、丁松、何嬸的臉 |
| `99-zp-6-foundation.js` 的 `gate` | 〈餘燼〉的門檻 |

## 寫一回

```js
const { T, L, P, W, Z, chapter } = XX.saga.dsl;
chapter(4, '卷一・山上少了人', '回名', { sum, intro, mate, rw, steps: [ … ] });   // 代號依順序自動給：c4_1、c4_2 …
```

- 人名、同行 `mate`、任何文字都可以寫 `{T}`（童伴的名字）、`{T他}`（他／她）。例：`T('{T}@summit', …)`、`mate: ['{T}']`。稱呼主角照舊用 `{師兄}` 等記號。主角是孩子時 `XX.romance.heroOk()` 為 false，同伴叫「玩伴」。
- `T(npc, t, say, go, ch)`：`say` 與 `ch` 都可以是函式 `(fl, z) => …`（`fl` = 旗標，`z` = 進度）。`ch` 每次要給同樣的次序，選了第幾個是存檔的。
- 地點除了 `PL_` 的名字，還有兩種寫法：
  - `'steward:4,-3'`：離那個地點幾公尺。仙山是世界座標的 x、z；平原是 u（西為負）、v（北為負）。
  - `'w:x,z'`、`'w:x,z,y'`：世界座標。給了 `y` 就取那個高度附近的地面（樓上、簷下用這個）。
- 第四章在山上也會有同行的人；第二、三章只有那一步自己寫了 `mate` 才會。
- 第四章的敵人強度是 `clamp(P+.2, 25, 60)`，支線 `need: '4.x'` 也一樣。

**上線以後改步驟**：增減步數要升這一回的 `rev`，並給 `mig: 舊的第幾步 => 新的第幾步`。新的一回只能加在最後。

## 外掛步驟

資料：`Z(名字, at, t, o)` → `{ k:'ext', ext:名字, at, t, o }`。`o` 隨意；`o.mate` 會當成這一步的同行。

```js
XX.saga.kind('名字', {
  nodes(id, st, a) → [{ key, label, act, p?, npc?, r?, glow?, model?, pose?, mask?, face?, quiet? }],
  start(id, st, a), tick(dt, id, st, a), stop(why, id, st, a),
  target(id, st, a) → {x,y,z,up?} | '地點' | null | undefined,
  line(id, st, a) → 接在 t 後面的字, busy(id, st, a) → bool, fig(id, st, a) → 被帶著走的人偶 | null, win(id, st, a)
});
XX.saga.finish(id, st);          // 做完了。st 對不上（已經換步）就什麼也不做，給晚到的回呼用
```

全部可以省略。同一個名字登記第二次，換掉前一份：`99-sw-wei-2-clue.js`、`99-sw-wei-3-nail.js` 就是這樣換掉簡單版的。

**nodes**（每半秒問一次，也畫頭上的記號，所以要便宜、不可有副作用）
- `key` 在這一步裡不重複。`label` 可以是函式。
- `p` 是 `{x,z,y}` 或地點名；沒寫用 `st.at`。
- `npc: '名字@地點'` 會安置一個人。`npc: '名字'` 而那個人本來就站在世界裡（師父、鐵無鋒……），不會再站一個，改在**他自己的對話裡**多一個「？」的選項。
- `act()` 可以回傳一個對話（`XX.saga.dlg(名字, 文字, 選項)` 或 `XX.saga.pages(名字, [頁…], 最後的選項)`），引擎替你打開。選項的 `act` 回傳下一個對話，回傳 null 就關上。
- `quiet: true` 不畫記號、不當目標，但按得到。`glow`：東西預設 1，人預設 0；2 = 已完成、不能再按。

**target**：`undefined` = 用最近的一個 node；`null` = 沒有箭頭（讓人自己找）。

**什麼時候叫 start / stop**

| 情形 | 叫什麼 |
|---|---|
| 這一步開始、進遊戲、復活、從標題回來 | `start` |
| 做完 | `stop('done')` |
| 倒下 | `stop('dead')`，復活後再 `start` |
| 放棄、回標題、換了存檔、定義被換掉 | `stop('leave')` |
| 關掉網頁 | `stop('reload')`（不能指望它，要存的早點存） |

`start` 會叫很多次，**不要在裡面把進度清掉**。`stop` 要把自己放的人偶、聲音、鏡頭、鎖都收走。

**進度放哪裡**：`a.k`（數字）、`a.v`（陣列）、`a.x`（自己的物件）都隨任務存檔，換步時清掉；改完叫 `XX.saga.save()`。跨步的放 `XX.saga.wei()`。

**busy** 為 true 時 `XX.saga.run` 有值，魔修襲擊、世界首領、秘境、師父傳音都不會插進來。自動戰鬥不替人做 `ext` 步驟。

**出錯**：沒有登記、或同一份定義連錯七次，這一步改成「看過了，往下走」一個點，不會卡死；錯誤照記。

工具：`XX.saga._int` 的 `mkFig(名字, {x,y,z,yaw})`、`rmFig(f)`；`XX.saga.place(地點)`、`who(人)`、`t(文字)`。

## 三種現成的步驟

### `tail` 跟蹤
`o { npc, path:[地點…], near 5, far 24, speed 2.6, t, seen, lost }`。太近 1.6 秒會被發現、超過 `far` 五秒會跟丟，都從頭再來。人走直線，**路要自己挑，不避牆**（`clue` 裡的跟蹤會先找路）。別的步驟要借用：`XX.saga.tail.start(spec, 完成時)`，自己的 `tick` 裡叫 `tail.tick(dt)`，`stop` 裡叫 `tail.stop()`。

### `nail` 聽聲找釘
`o { spot:'w:x,z' 或 p:[dx,dz], name, name2, hear, touch, say:[三句] }`。`at` 是大概的地方，離它 13 公尺內沒有箭頭；離 `spot` 18 公尺內開始有聲音，越近越沉，腳邊的光圈越小越亮，任務列也換字（關了聲音也找得到）。

伸手以後開畫面 `#weiNail`：握緊、往左轉半圈、拔起，每一下都要**按住不放**。按鈕、整個畫面、F／空白鍵、手把 A 都可以；放手就慢慢沉回去，不扣東西。右上角「鬆手」離開。`a.k` 記做到第幾下，重新載入接著做。別的地方要拔釘：`XX.weiNail.open(id, st, a)`。

### `room` 屋裡的一步
`o { room, label?, spots:[{ name, text, x, z, r? }…], who, x, z, say:[頁…]|(fl,z)=>…, go }`。人在外面就指到門，進去才看得到裡面的點。`spots` 看完才輪到說話；沒有 `say` 就看完即過。座標是房間裡的公尺。

### `sit` 坐一會兒
`o { who:(fl)=>名字, say:(名字, fl)=>[句…], hour }`。兩個人坐在玉階上，話一句一句慢慢出來。隨時可以起身。坐下時兩人中間多一盞紙燈（`lantern(on)`），起身就收走；從那裡看得到山上的燈，看不到鎮上，字句要照這個寫。

### `clue` 案卷
`mode: 'book'`：`o { mode, text, label? }`，翻一次就過。其他是真的查案：

```js
{ id:'spy', who:[六個人], n:3, need:2, flag:'spy',
  clues:[{ id, name, art, text, more, at:'地點' | { room, x, z } }, { …, npc:'鐵無鋒', label }, { …, tail:{ npc, path, … } }],
  talk:{ 人:{ at:'*'（本來就站在山上）|'地點'|{ room, x, z }, duty, hi, ask, say:[頁…], note } },
  answer:{ 人:[撐得住的證據…] }, lie:[說謊的紙…], link:{ AB:'放在一起看的一句' },
  judge:'雲嵐真人', judgeAt:{ room, x, z }, desk, doorLabel, sorryAt,
  ask, ask2, owe, tell:(人)=>句, once, right, wrong:{ 證據或人或'人+證據':一句 }, hint:[第二次, 第三次], sorry:{ 人:[…] } }
```

- `art`：證物畫成什麼樣子（`99-sw-wei-2-clue.js` 第 3 節的 `ART`）。`more`：按「再看一眼」才出現的那一句。`fact` 只給 `sim-spy` 讀。
- 看到的當下攤開在眼前，記進 `wei.clue.seen`；口供記在 `heard`；對照過的記在 `cmp`，說得出關係的那一句之後留在案卷底下。對照只說看得見的差別，不說是誰。
- 案卷隨時翻得開：任務列底下的「案卷」鈕、六個人的對話、密室的桌子（手把走後面兩個）。選證物，再選人；再點一次就拿下來。
- 交給 `judge` 才判。錯了只問一件；冤枉了人，那個人在 `sorryAt` 等，道歉之後才能再交。第二次有提示，第三次標出 `lie`。不扣任何東西。
- 旗標 `spy`：1 一次對、2 錯過一次、3 看過提示；冤枉過誰記 `wrong_名字`。
- 跟蹤（`tail`）：天色先暗下來，`XX.nav` 找出走得到的路，找不到才照 `path`；看完或沒跟成都把天色還回去。

### 屋子與時辰
- `XX.weiSite.enter('wei-dorm' | 'wei-office' | 'wei-library' | 'wei-secret')`；`inside(id)`、`at(id, x, z)`（人不在裡面就給門口）。前三間第四章開始後一直進得去；密室沒有平常的門，只有步驟指到它的時候上得去。
- 站在屋裡的人寫在房間的 `people`（孫執事、吳執事從 4.2 起；密室的三個人只在 4.4）。
- `XX.weiHour`：4.2 天沒亮、4.3 與 4.4 最後是夜裡。只在人在山上、手邊追的是這一回的時候，離開就還回去。加一回要夜裡，改 `want()` 那一行。

## 圍山（局）

第四章 4.5 起有些步驟發生在「自己一個人的宗門」。步驟加 `wei: 1` 就在裡面；人在外面時引擎看到的是「入局」那一步（`XX.saga.gate`），真正的那一步不會被動到。`XX.saga.raw(id)` 拿得到真正的那一步。

步驟上的欄位：`wei: 1`、`cp`（倒下與入局時站的地方，`'w:x,z'` 或 `XX.wei.place` 的名字）、`phase`（`'fight'` `'under'` `'boat'`）、`sky`（0–1，預設 1）、`hour`（時辰；沒寫用 `99-sw-wei-4-night.js` 的 `HR`）、`gate`（入局那一句，換掉預設的）、`bgm`（`false` 照平常的曲子、`null` 安靜、沒寫就是魔修的曲子）。

不在裡面也能用的欄位（`99-sw-wei-b-story.js`）：`folk: [[名字, 'w:x,z', 面向, 姿勢, 衣服?]…]` 只在這一步站在旁邊的人，跟同行或步驟裡的人重名就不會站兩個；`empty: [[x, z, 半徑]…]` 跑起來以後路人先讓開；`clear: [[x, z, 半徑]…]` 平常的野獸先走開（正在打的留著），那一區先不補新的。

| 事情 | 結果 |
|---|---|
| 「離開圍山」鈕、暫歇選單、山門 | 問一句，回到山門 |
| 走出 330 公尺或掉到山下兩秒 | 自己出來，回到山門 |
| 被傳送到遠處、回標題、換存檔、關網頁 | 直接出來，同一步還在 |
| 倒下 | 站回 `cp`，還在裡面，這一步重來 |
| 那件事做完 | 自己出來，人留在原地 |

`on` 永遠不存檔；裡面存下來的位置一律是山門。裡面不能飛、不能騎、不能叫船、不能進別的屋子。山上的人用自己的旗標收起來（`weiHide`、`weiAway`），不碰別人的 `hide`、`off`。

`XX.wei`：`on phase id cp skyK`、`enter({instant})`、`leave(why, {put:false})`、`why()`（為什麼進不去）、`mark(地點)`、`place(名字)`、`tp(地點)`、`own(f)`（`f` 裡的傳送不算離開）、`sky(k, 秒)`、`snd('bell'|'nail'|'drum'|'low'|'crack'|'step'|'arrow')`、`grip(字)`（手上有事，不能飛）、`thing(o, build)` / `unthing(m)`（會動的小物件）、`count(...)`（上方的倒數紙條）、`low(on)`（彎腰走）、`r4()`、`aid(宗門, n)`（只升不降）、`lamps()`。事件：`weiEnter(id)`、`weiLeave(why)`、`weiAid(宗門, n)`。

**接著走**：做完一回、下一回還在圍山裡，站著的地方會多一個「接著走」（40 公尺內），不必回山門。別的差事的人在圍山裡一律不站出來。一起玩的時候，進圍山會把手上的野外區域交給別人（`XX.netmob.letGo()`）。

**做完一步的次序**：先 `G.finish(id, st)`，再離開圍山。一離開，引擎看到的就是「入局」，`finish` 會對不上而不算。

### `catch` 同時抓人
`o { sec, bonus, flag, who, askAt, helpers:[名字…], list:[{ id, who, name, at, p, help, pose, meet:[頁], first:[頁] }] }`。先選去哪一邊，另外兩邊由同伴去；`flag` 為 1 時多 `bonus` 秒。來不及：同門壓住他，燈裂一道（`wei.r4.lamp`），不重來。`a.x.got[id]`：1 自己抓的、2 慢了。

### `carry` 搬、`count` 數、`both` 兩家都要
- `carry`：`o { from, to, n, per, name, hands }`，抱著走得慢。`a.x.k` 記搬了幾趟。
- `count`：`o { at, who, rows:[[z, 幾個]…], x0, dx, hide:{ 第幾個: {x,z,pose,up} }, ans, open, close, right, wrong }`。數錯也往下走，只是少一點情分。
- `both`：`o.parts [{ id, kind:'carry'|'count', name, eff, aid, … }]`，先後隨意，各記各的。

### `stealth` 躲光
`o { room, label, out, outYaw, lines:[開始, 過第一道…], seen, lights:[{ z, x0, x1, w, per, ph }], end }`。被照到不會失敗，只記在 `wei.r4.lit`（最多 2）。站著不動四十秒，光會慢下來。

### `run` 跑
- 計時：`o { from, to, r, sec, extra, lane, say, who, whoAt, block:[{ k:'net'|'crate'|'man', at }], back:[…], lines:[[秒, 字]…], tip }`。擋路的只讓人慢一秒，不扣血。時間到再給 `extra`，還沒到就有人拉你過去。`back` 是後面在打的人，`vs` 是對手的編號，`lod: 2` 的低畫質不出現。
- `mode: 'past'`：路上有真的敵人（`foes { at, n, keep, types, boss, leash, floor }`），走到 `to` 就算。`boss` 打不倒（`beforeDeath`）。追兵一共 `max` 個（預設 9），前 `pay` 個（預設 4，記在 `a.x.n`，重跑也算）才有酬勞。跑的時候 `body.wei-run`：地名橫幅、教學卡、路邊的店都先不出來。
- `calm: true`：走得慢，沒有時間；`lines` 的第一個數是走了幾公尺。

### `hush` 坐著別動
`o { room, door, sec, who, folk, lines }`。一動就停住，不倒退；四息以後可以說「好了」。

### `voyage` 坐船
- `chase`：自己掌舵，`play` 狀態。`o { sec, foes, end:{ to, yaw, fade }, noBoat:[沒有船時的話], lines }`。不會死，十五秒以後可以略過，結果一樣。`XX.boat.s` 一個字都不改。
- `ferry`：`o { path:[[x,z]…], shore:[名字,x,z], end }`。船只走有水的那一段。
- `film`：`o { at, yaw, lift, fleet, shots:[{ k:'rise'|'bow'|'far', d, line }] }`。
後兩種是短片（`menu` 狀態、`bt-scene`），`XX.boat.film` 有值，手把、Esc、右上角都能略過。

### `noon` 天黑、`say` 看一眼、`fleet` 走一圈
- `noon`：`o { sec, lines:[[秒, 字]…] }`。走近就開始，不鎖人，兩秒後可以按「往下」。
- `say`：`o { name, label, say:[頁…]|(fl, z)=>…, go }`。一個地方，幾句話。
- `fleet`：`o.list [{ who, at:'w:x,z', say, bye, eff }]`，先後隨意，走過的記在 `a.v`。

### 三場仗的掛勾
`wei6` 第二、三、五波地上點一滴墨，站進去箭射不到；站在外面少 12% 氣血，最低留 15%。`wei7` 倒了一個或過二十五息就能「放煙，走」；`r4.lit` 每一道光多一個人。`wei13` 首領剩四成就打不下去，撐到時間到；離中心 17.6 公尺（紅圈）外的時間不算；`XX.wei.longStand(a)` 給要撐的秒數（75、75、45、25）。
- 三場都用 `a.x.f` 記倒下幾次。4.6、4.7 倒下兩次以後，敵人只剩七成五的氣血，再倒下是六成；箭少痛一半；4.7 的煙從 25 息改成 12 息、6 息（`XX.wei.smokeAt(n)`）。
- 撐時間、等煙的秒數用 `XX.rawDt`，不受頓幀影響。
- `XX.wei.cap(字, 秒, true)`：等橫幅收起來才出現。做完一回的那一句要用它。
- `XX.wei.wears(名字)`：封山這幾回換一身衣服的人（傅雲深），給 `figKit.LOOKS` 的另一筆。

對決多一個選項 `any: '輸了也算時說的那一句'`。

### 戰鬥的四個新選項
`stand: 秒`（撐到就算贏，不看殺了幾個）、`keep: [低, 手機, 中, 高, 極高]`、`fail: '打輸時說的那一句'`、`hook: '名字'` → `XX.saga.hooks[名字] = { start(F), wave(F, n), tick(F, dt), end(F, st, ok) }`。混編 `mix: 'wei'`。

### 試玩與測試
主控台 `XX.wei.debug.play('run')`；其他：`catch carry count both stealth room hush past calm chase ferry film fight`。第二個參數 `{ in: false }` 停在外面。`XX.wei.debug.clear()` 收掉。這些不在任務錄裡，不影響主線。
`node tools/test-siege.mjs [--file built.html] [--only story-a,story-b,story-c,story-d,story-girl,story-boy,story-child,sides,fixes,outside,core,gate,catch,jobs,under,run,hush,chase,films,fight,places,hours,words,perf,input,reload]`。
`story-*` 真的把 4.5–4.13 從頭走到尾（仗用平常的傷害打完）；`story-a`～`-d` 每一步都先重新載入、離開、倒下各一次。慢的機器一次跑一兩部分。

### 留給下一批
`XX.wei.effect(宗門)`（現在一律 0）、`XX.wei.lamps()`、`XX.wei.r4().lit`、`hook`、`keep`、`stand`、`pad`、`phase`。

## 戰鬥步驟的三個選項（`W` 等）
- `pts: [[x,z],…]`：固定的生怪點，世界座標，離主角三公尺內的會跳過。
- `pad: 'L5'`（天梯的台、`W.pads` 的代號）或 `{x,z,y,r}`、`{x,z,y,hw,hl,ux,uz}`：走到邊上的敵人夾回來，被打出 2.5 公尺外的算「滾下去了」（`fight.rolled`）；主角掉到台下 6 公尺超過 8 秒算離開。**注意**：現在的野怪站不到台外（`70-enemies.js` 的 `canStand` 會把牠放回原處），所以「滾下去」平常不會發生；千梯那一批要另給牠們落腳規則。
- `keep: n`：場上最多 n 個，倒一個補一個（只有 `W`）。

## 存檔與章次

- `z.m` 是主線第幾回，四章連著數：第二章 0–15、第三章 16–35、第四章 36 起。
- `z.cv`：版本章。沒有 = 第四章以前的舊檔。載入時補一次：做完第三章的給 `fl.ember0`，〈餘燼〉也做完的再給 `fl.weiL`。
- 每次載入：主線停在還沒開的一回，就替他打開並報一次橫幅。所以**以後每一批只要在最後加新的一回**，上次做到底的人會自動接上。
- `flags.wei`（`XX.saga.wei()`）：`{ v, aid, land, nail, res, clue:{ id, seen, put, bad, sorry, heard, cmp } }`。舊版遊戲不認得，會原樣留著。
- 〈餘燼〉：`CH4_FULL`（引擎檔第 3 節）是 false，所以照舊。**4.22 上線那一批改成 true**：`CV` 跟著變 5，之前做完第三章的人都補 `ember0`，之後的新檔要先走完 4.22。
- 章末：`CH4_FULL` 是 false 時任務列寫「未完待續」，沒有箭頭；`stage` 仍是 `saga_end`（師父的指引靠它）。

## 除錯
`XX.saga.debugJump(4, 回)`、`debugStep(代號?, 選項?)`（做完目前一步；戰鬥要自己讓時間走）、`debugWin()`。

## 還沒做的
- 千層樓梯、各處的釘、三場比武、可以重打的攻山。留好的接口見下一節末尾。
- `land` `rescue` `watch` 尚未登記。
