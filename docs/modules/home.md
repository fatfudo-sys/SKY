# 洞府（home）

玩家自己的家：住哪一間、擺了什麼、設施幾級、庫房裡有什麼，加上「佈置模式」。房間本身（牆地、鏡頭、碰撞、繪製）是室內空間引擎的事，見 [interior.md](interior.md)。設計依據是 `docs/design/HOME_PLAN.md`。

| 檔案 | 內容 |
|---|---|
| `src/xx/99-rn-home-1-core.js` | 五階資料、存檔與修復、設施、家具目錄、庫房、靈韻：`XX.home` |
| `src/xx/99-rn-home-2-place.js` | 佈置模式的動作：拿、放、轉、收、刷、復原、範本：`XX.home.place` |
| `src/xx/99-rn-home-3-ui.js` | 佈置模式的畫面與三種操作：`XX.home.ui` |
| `src/xx/99-r-cottage-2-room.js` | 第一階：小鎮木屋（房間、原有家當、用處） |
| `src/xx/99-rp-sect-1-kit.js` | 宗門洞府的零件：山壁、溪澗、瀑、石室、院門、宗門石燈，以及十幾件新家具：`XX.home.sect`（下稱 `SK`） |
| `src/xx/99-rp-sect-2-huang.js` | 第二階：黃階「雲棲小院」（`home-huang`） |
| `src/xx/99-rp-sect-3-xuan.js` | 第三階：玄階「聽竹別院」（`home-xuan`） |
| `src/xx/99-rp-sect-6-di.js`、`-7-earth.js`、`-8-earthgate.js` | 第四階：地階「杏雲山院」（`home-di`），見 [home-earth.md](home-earth.md) |
| `src/xx/99-rp-sect-4-move.js` | 什麼時候搬家、交鑰匙的一幕、擴地、住處總覽、現成擺法 |
| `src/xx/99-rp-sect-5-outside.js` | 宗門地圖上的兩座院子、門、小地圖上的「家」 |
| `src/xx/99-rq-fac-1-looks.js` | 設施每一級的樣子、三座新設施、木人、書房案，與它們的煙、火星、靈光 |
| `src/xx/99-rq-fac-2-rules.js` | 設施的好處與用處：安眠、住處靈氣、自家丹爐、木人練功、蓋好擺哪裡 |
| `src/xx/99-rq-fac-3-panel.js` | 「設施」一頁（蓋與升級）與動工的一幕 |
| `src/xx/99-rv-over.js` | 住處總覽的「今天的院子」 |
| `src/xx/99-rv-live.js` | 靈獸、傀儡、客人走著互相讓路 |
| `src/xx/99-rv-keep.js` | 搬家、擴地後被新房子壓到的田與設施，進門時換個位子擺回去 |
| `tools/test-home.mjs`、`tools/home-saves.json` | 家園流程測試與九份舊存檔 |

自己的模組檔名排在 `99-rn-home-3-ui.js` 之後，或把登記寫在 `XX.onReady` 裡。

## 現在有什麼

- 住得進去的有五階（地階見 [home-earth.md](home-earth.md)）：小鎮木屋（`shen-home`，16 公尺）、黃階雲棲小院（`home-huang`，20 → 24）、玄階聽竹別院（`home-xuan`，26 → 32）。木屋裡外 77 件東西都是玩家的，可以搬、轉、收；門、柵門、藤蔓、動物屬於房間。
- 天階「攬月雲庭」（`home-tian`，48 → 54 → 60，見 [home-heaven.md](home-heaven.md)）：第 27 回（內門）起住地階，完成第一章、拜入師門（第 31 回起）住天階。
- 設施十四種都有等級、花費與說明。玄階以前能蓋的都有樣子與升級畫面。
- 庫房的貨物（收成）有存取函式，還沒有面板；家具在佈置模式的「收納」分類裡看得到。

## 佈置模式的操作

一鍵一事，沒有組合鍵。進入：在家時按畫面右邊的「佈置」，或快速選單的「佈置」。

| 動作 | 滑鼠／鍵盤 | 觸控 | 手把 |
|---|---|---|---|
| 拿起／放下 | 左鍵（點一下，或按著拖） | 點一下拿起；拖著走，「確認」放下 | A |
| 走格子 | 移動滑鼠 | 拖著手上的東西（浮在手指上方） | 左搖桿 |
| 旋轉 | R | 「旋轉」 | X |
| 收進庫房 | Del | 「收納」 | Y |
| 取消；手上沒東西時離開 | 右鍵、Esc | 「取消」、「完成」 | B |
| 再拿一件一樣的 | C | 點卡片 | R3 |
| 換分類 | Q、E、1–8 | 點分類 | LB、RB |
| 選卡片 | 點卡片 | 點卡片 | 十字鍵上、下 |
| 復原／重做 | Ctrl+Z／Ctrl+Y | 上方按鈕 | 十字鍵左／右 |
| 挪畫面 | 拖空地、中鍵、WASD | 拖空地 | 右搖桿 |
| 遠近 | 滾輪 | 雙指 | LT、RT |
| 範本（含成套擺好） | Tab | 上方按鈕 | L3 |
| 風水九宮 | F | 上方按鈕 | View |
| 完成 | Esc、「完成」 | 「完成」 | Start |

拿著刷子時：放下鍵按住就一路鋪；R／X 換筆寬（1、2、3 格），牆刷則換成牆面或門口；Del／Y 擦掉。Ctrl+Z 是電腦上通用的慣例，也可以按畫面上的「復原」。

## 規則

- 格子一律半公尺，牆與鋪地一公尺一段。計畫書寫的是一公尺格、小東西半格；全用半格，家具可以貼得更剛好。
- 放不下時變紅、寫出原因（「這裡已經有方桌了」「背後要靠牆」）。滑鼠與手指放偏半格會自動吸到放得下的地方；手把照格子走。
- 桌上的東西跟著桌子走；土灶的煙囪、田裡的作物也跟著走，不另存。
- 少不了的：床（至少一張）、土灶、工作台、儲物箱、水井。可以搬，不能收。
- 正在用的不能收（`HOME.busy`），可以搬。
- 離開時檢查設施、田、能用的東西走不走得到；走不到會標紅，可以回去調整，也可以照樣離開。
- 買新的在放下那一刻付錢，復原就退回。先用身上的材料，再用庫房的。
- 原有的家當不佔承載，之後添的才算；晉階也一樣。
- 復原五十步，離開佈置模式就清掉。
- 刷地、砌牆也守同一套規則：門口不能開在家具前，牆不能穿過掛著的東西，鋪了會讓東西站不平就不讓鋪；拆掉牆，掛在上頭的會收進庫房（少不了的設施還靠著時，牆拆不掉）。
- 田不能放在地毯上，地毯也不能鋪在田上。免費的花一種最多 16 叢（`max`）。
- 佈置到一半倒下、被傳送、回到標題：手上的東西放回原處、存檔、離開佈置。暫歇之後回來會接著佈置。拿著東西時存檔，記的是它原來的位置（`HOME.sync`），不會少一件。
- 手上的東西蓋在佔地格上面；被別的家具擋住的佔地格只留淡淡的影子。

## 兩款家具：青瓦、竹雅（`99-ru-style-1…4`）

- 每款都有桌椅床櫃、牆飾、燈、院子擺件、地面、牆裙與隔牆；在工房做，青瓦要工房 2 級、竹雅 3 級（`HOME.STYLES` 的順序加一）。青瓦花木材、舊鐵料，竹雅花青竹、蛛絲，月洞床與博古架另要青竹靈玉礦。
- 共用的筆法在 `Kt.sty`：`tube`（沿一串點掃出圓管，竹節接得起來）、`hoop`、`fret`、`scales`、`coping`、`stamp`、`disc`。貼在一起的薄層至少差 9 公釐，不然鏡頭拉遠會閃黑塊；新地面用 `lift` 墊高 3 公分，蓋住原來的地板。
- 地面 `t_weave`、`t_petal`、`m_strip`、`m_white`；隔牆 `t_brick`、`t_low`、`m_moon`、`m_fence`；牆面 `t_skirt`、`m_skirt`（牆裙，正屋與同樣式的東間一起換）。`HOME.finishLock(種類, id)` 回傳還差的工房等級。
- **成套擺好** `HOME.sets`：木屋一套（農家）、黃階兩套（加青瓦）、玄階三套（加竹雅）。`plan(款)` 算出留下什麼、要擺什麼、缺什麼與材料；`apply(計畫, 補齊)` 套用。只換屋裡的家具、牆飾、地面、牆色，設施、靈田、送的東西、院子原有的都不動。上一套添在院子裡的會一起換下。撞到的挪到旁邊，擺不下的收進庫房；承載不夠就從清單最後面減。擺法寫在 `SETS`。

## 靈韻風水（`99-ru-style-5-feng.js`）

- 院子分九宮：東、東南屬木，南屬火，正中、東北、西南屬土，西、西北屬金，北屬水。北是 z 小的一邊。
- 加成：床靠後牆 1%、門前開闊 1%、五行各 0.2%（有一件 0.1%，坐在自己的方位再 0.1%），連靈韻合計最多 8%。沒有扣分。架子床、月洞床也算床。
- 床與門只有人在家時量得到，結果記在 `mod.feng`，離家後照舊算。
- `HOME.stat()` 多了 `five`（每行 [件數, 坐對的件數]）、`bed`、`door`、`aFrom`、`fFrom`。`HOME.feng.toggle()` 開關九宮，`rows()` 給總覽卡片。角色面板「其他加成」列「洞府靈韻」。
- 佈置模式畫地面的外掛：`PM.over.push(fn(quad, stand))`，畫在佔地格下面。

## 院子裡的人與獸互相讓路（`99-rv-live.js`）

- `HOME.live.units()`：走動的靈獸、傀儡、客人。`HOME.live.taken(x, z, 自己, 半徑)`：這一點有沒有別人站著，挑落腳處時先問一聲。
- 每一幀最後跑：兩個走著的快碰上時往自己的右邊讓半步，只在 `IN.clear` 走得直、`IN.reachable` 站得住時才讓。擠了 2.5 秒還過不去就側身穿過 1.6 秒，不會卡住。`stats.hit`、`stats.ghost` 是讓過與穿過的次數。
- 主角不受影響：靈獸與客人會讓開，但不推人。

## 今天的院子（`99-rv-over.js`）

住處總覽最上面一排：靈田、田傀儡、五行靈渠、靈獸、會客亭、庫房，各說一句現在的樣子，按下去就到那一頁。還沒蓋的不出現。要加一張：`HOME.today.push(() => 卡片或 null)`，卡片格式與 `HOME.panel.reg` 的項目一樣。開著時每五秒更新。

## 不會弄丟東西

- 房間變了以後 `HOME.laid()` 逐件重驗。放不下的家具收進庫房並說一聲；**田與設施**記進 `HOME.data('move').back`，下一次 `interiorEnter` 由 `99-rv-keep.js` 找新位子擺回去，編號、作物、品級照舊，真的沒地方才收著。
- 改到搬家、擴地、設施位置、田契時，一定要跑 `tools/test-home.mjs`。

## 測試

`node tools/test-home.mjs --file 建好的.html [--only 部分]`，有錯時結束碼 1。部分：`ranks`（九份舊存檔各讀一次、搬家、存、再讀：小屋、黃、玄、內門、親傳，加上 `a5_*` 四份——玄階、地階、住在地階已是親傳、等著擴地——都有道侶、傀儡、靈獸）、`build`（從空的地階把十四種設施全蓋起來）、`canal`、`crowd`（兩種大小各走幾分鐘：不穿牆、不瞬移、很少重疊）、`place`、`away`（離開八小時、三天、時鐘往回調）、`over`、`deeds`、`samples`、`house`（天階整座院子：四具傀儡、八隻靈獸、四位客人、道侶一起走動，佈置、夜裡、總覽、離開八小時與三天、遠端收成、重開網頁）、`tian`、`boot`（真的重開網頁兩次，慢）。讀檔平常走 `saveModeChanged` 重讀，不重開網頁；`--hard 1` 每次都重開。手把的部分在 `tools/test-pad.mjs --only home`。

`tools/home-saves.json` 是用上一版遊戲玩出來的存檔，存檔格式改了也不要重做，要讓它們照樣讀得進來。

## 給其他模組

`HOME` 就是 `XX.home`，`IN` 是 `XX.interior`。

```js
// 設施：同一個 id 再登記一次就是改寫；cost 用物品名稱或編號，「靈石」是靈石
HOME.facility('pen', { name: '獸欄', item: 'pen_1', max: [0, 1, 2, 3, 4],       // 五階洞府各能到幾級
  text: ['住 2 隻', '住 4 隻'], cost: [{ 靈石: 60, 木材: 30 }, { 靈石: 180 }], onLevel(lv) {} });
HOME.level('pen'); HOME.maxLevel('pen');
HOME.canUpgrade('pen');                       // { ok, why, next, text, cost, short }
HOME.upgrade('pen');                          // 付錢、升級、發 homeFacility

// 一種家具：k 是 IN.kind 登記過的種類，卡片縮圖就從它畫出來
HOME.item('tea_low', { name: '茶几', k: 'lowtable', opt: { v: 2 }, cat: 'furn',  // fac furn wall floor out field
  sz: 'm',                                    // s m l lamp 0：決定承載與靈韻，也可以自己寫 load、aura
  style: 'bamboo', el: '木', cost: { 青竹: 8 }, text: '卡片上的說明',
  fac: 'pen', need: 1, one: 1, gift: 1,       // 屬於哪個設施、至少留一件、只能有一座、買不到只能送
  grant: () => 4,                             // 不用錢、最多幾件
  use: { label: '坐下', fn: o => {} }, kin: [{ k: '…', x, z, r }] });
HOME.use('field', { label, fn, when, r });    // 換掉用處
HOME.attach('lowtable', o => [{ k: 'teaset', x: 0, z: 0 }]);          // 附屬品：放下、進房間時加上（田的在 99-ro-field-2-scene.js）
HOME.kin(o);                                  // 附屬品變了（作物長大）就重做這一件的
HOME.busy(o => o.k === 'field' && 種著 ? '田裡還種著東西' : '');      // 使用中不能收

// 庫房
HOME.store.add('木材', 5);                    // 回傳真的放進去幾個（滿了就少）；物品名稱、編號、家具 id 都行
HOME.store.take('木材', 3);                   // 不夠就 false，不會扣一半
HOME.store.count(id); .cap(); .used(); .list(); .furniture(); .buyLimit();
HOME.pay({ 靈石: 20, 木材: 5 }); HOME.short(cost); HOME.costText(cost); HOME.refund(cost);

// 階
HOME.tier();                                  // { id, name, no, side, fields, load, presets, cap, full … }
HOME.room('huang', 'home-huang', start, stones);   // 這一階的房間 id、住進來就有的東西 [{ item, at, r }]、踏腳石
HOME.promote(); HOME.expand(); HOME.addField();    // { ok, why, … }
HOME.isHome();                                // 現在是不是在自己家裡

// 自己的存檔：存檔裡有一塊屬於你的
const d = HOME.data('fish'); d.n = 3; HOME.save();
HOME.state().field; .beasts;                  // 田（見 farming.md）；靈獸預留的位置

// 靈韻
HOME.stat();                                  // { aura, full, part 0–1, els, feng, bonus }；bonus 最多 .08
HOME.bonus();                                 // 只要數字

HOME.find('field'); HOME.byUid(uid);          // 現在房間裡的物件；o.opt.it 是物品 id，o.opt.uid 一輩子不變
```

事件（`XX.on`）：`homePlace`（開、關）、`homeChanged`、`homeStore`、`homeFacility`、`homePromoted`、`homeExpanded`、`homeSaved`、`homeHand`、`homePut`、`homeHover`、`homeEdit`。

`homeStat` 在計畫書裡的名字就是這裡的 `HOME.stat()`。目前沒有任何數值吃 `HOME.bonus()`。

佈置模式：`HOME.place.open('furn')`、`.close(true)`、`.pick(o)`、`.take('stool')`、`.setCur(x, z)`、`.put()`、`.rotate(1)`、`.stow()`、`.cancel()`、`.undo()`、`.redo()`、`.useBrush('floor' | 'wall', 款)`、`.savePreset(i, 名字)`、`.applyPreset(p)`；加現成的擺法：`HOME.sample('huang', { n, text, get: () => ({ o, f, w, t, k }) })`。

現成的擺法（`HOME.sample(階, { n, text, get })`）只動家具：沒寫到的設施與田留在原地，擋到了先往旁邊挪，沒地方挪就讓擋著的家具收進庫房。玩家自己存的範本照存的樣子還原。

### 搬家（`99-rp-sect-4-move.js`）

- `SK.due()`：照劇情該住哪一階。入宗 → `huang`；第 22 回起 → `xuan`；第 27 回起（受封內門）→ `di`。舊存檔讀進來也是看這個，直接到位，中間每一階附的家當都會補上。
- 每 1.5 秒看一次；戰鬥、對話、演出、在房間裡時先等著。`SK.move(to?)` 做搬家、出橫幅，並在 `HOME.data('move')` 記下還沒交鑰匙。
- 第一次走進新家時演交鑰匙：`SK.scene { on, begin(tier), next(), skip() }`，畫面是 `#hmM`。任何鍵、點畫面、A 是下一句；Esc、「略過」、B 直接結束。演出時 `HOME.hush` 為真，收進庫房之類的通知先留著，演完由 `HOME.tell()` 說。兩人站的位置寫在 `AT`，被玩家的東西佔了會自己往旁邊讓。
- `HOME.promote(to)` 的規則：
  - 所有東西的編號、位置、方向不變；田的作物記在編號上，所以進度也不變。設施等級、庫房、範本照舊。
  - 新房子壓到的、放不下的收進庫房並告訴玩家；少不了的設施找最近的空位放。
  - 自己鋪的地、砌的牆撞上新的房子或溪水就拆掉，材料全退。
  - 踏腳石換成新家的；範本裡記的舊踏腳石作廢。
- 每一階附的家當（`HOME.gifts()`）不佔承載。它們的靈韻最多只算到滿分的三分之一，其餘要靠自己添置；剛搬進去約三分之一滿。
- 老家留著可以回去：東西是原來的樣子，設施不能用，田是空的，貓跟著搬走了。
- 選單「洞府」（只在家裡出現）開住處總覽：擴地、添田、靈韻風水、遷居、老家。手上還有田契時，添田不收靈石，只說田契在等什麼（見 `farming.md`）。擴地後淡黑一下，人站在原來的座標。
- 踏腳石寫 `grown: 1` 的，擴地之後才出現。
- 換大小的房間：把 `fit(d)` 放進 `SK.rooms[房間 id]`，每次進門前會叫它照 `HOME.state().grown` 重填 `d`。

`HOME.mapSpot()` 回傳現在的家在宗門地圖上的 `{ x, z, name, town? }`，小地圖與輿圖用它畫屋子記號。外面的院子由 `XX.qzKit` 畫，碰撞、遠近、夜燈都歸它管；院子範圍裡的樹在 `XX.onReady` 時移掉。

測試：網址加 `#huang`、`#xuan` 或 `#di` 開始遊戲後直接住進去。

### 蓋下一階的房間

1. `IN.define({ id: 'home-huang', edit: true, layout: () => HOME.layout('home-huang'), extra: () => HOME.extra('home-huang'), laid: () => HOME.laid(), … })`，寫法照抄 `99-r-cottage-2-room.js`。
2. `HOME.room('huang', 'home-huang', start, stones)`。
3. 土地只往 x+、z+ 長。座標從不改寫：晉階與擴建時原來的東西都留在原位，被新房子壓到的自動收進庫房，並告訴玩家。

## 灶房、工房、庫房（`99-rn-home-4-panel.js`、`-5-cook.js`、`-6-craft.js`）

三個設施共用同一個面板 `#hmK`（`body.hm-kit`）：分頁、卡片、右邊大圖與按鈕、下方是設施等級與升級。

- `HOME.panel.reg(種類, { seal, title, fac, cols?, tabs?, list(tab), detail(項目), onOpen? })` 登記；`fac: null` 時不顯示設施等級，改用 `lv()`（標題旁的字）與 `foot()`（下方一列）；`.open('stove' | 'bench' | 'store', 分頁?)`、`.close()`、`.refresh()`、`.select(key, tab)`、`.stamp(文字)`。`HOME.thumb(key, parts, px, o)` 排隊拍立體縮圖。
- **灶房** `HOME.cook`：`LIST` 十二道（`dish_*`）、`can(id, n)`、`make(id, n)`、`fire(id)` 開始看火候、`cook(id, n)` 會做的直接煮、`known`、`learn`、`active()`、`medK()`（青蓮羹的打坐倍率，`62-realm.js` 的 `siteMul` 會乘）。第一次做要看火候五秒，火在金色段內滿 55% 就學會；沒成不扣材料，下次金色段變寬。火候有四種（`FIRE`：文火、猛火、蒸、釀），金色段走法不同，提示各一句。菜譜：許掌櫃教兔肉包；賀三斤教其餘二、三級，三級要先端一份指定的二級菜給他嚐（`lessons(人名)`、`lesson(菜)`）。材料先用行囊，再用庫房。
- 吃的東西一次只有一道有效：`TL.buffs` 裡帶 `meal: 1` 的互相取代（菜、乾糧、農家飯、仙桃、火棗），在 `addBuff` 裡處理。角色頁的「飲食」由 `XX.statSources` 列出。
- 桌上最多三盤，是最近做的、行囊裡還有的那三道。端上桌的那盤（`c_dish`）只是行囊裡那道菜的樣子：吃掉、送掉就不見，不會因為移動桌子而遺失。
- **工房** `HOME.craft`：`can(id)`、`make(id)`、`place(id)`（開佈置並拿在手上）。農家款新增十八件，模型在 `99-r-cottage-3-craft.js`，菜的模型在 `99-r-cottage-4-dish.js`。木材 5 文、青竹 6 文向吳貨郎買，賣價 1、2 文，沒有轉手的利潤。
- **庫房** `HOME.store.put / get / putAll / accepts`；容量與每日收購量看庫房等級。
- 看火候的畫面是 `#hmF`（`body.hm-fire`）；測試可設 `HOME.cook.fireState.auto = 1`。

## 設施（`99-rq-fac-*.js`）

「設施」一頁是唯一升級的地方：住處總覽的第一張卡、書房案、聚靈陣，以及灶房、工房、庫房下方的「看看升級」都開到這裡。左邊是現在的樣子，右邊是現在與升級後的對照圖、好處、花費，一個主要按鈕。

- 登記過 `HOME.facility(id, { item })`、該 `item` 也在目錄裡，清單就會出現；不在三個分組裡的歸到最後一組。樣子看物件的 `opt.lv`（1–3，物件種類的 `key` 要帶它），由 `HOME.optOf` 補上，升級時 `facRefresh(id)` 換掉。別的模組不用自己做升級畫面。
- `HOME.facOpen(id?)`、`facUp(id)`（付錢、升級、演一幕、回到這一頁）、`facSkip()`、`facPlaying`、`facParts(id, 級)`、`facSpot(id)`、`facPut(id, 位置)`、`facBuilt(id)`。錢與等級先存好才開演，中途關掉也不會少東西。收在庫房裡的照樣能升，只是不演。
- 演到一半關掉遊戲：等級已經存好，下次進門時照 `facSpot` 擺出來，沒有空位才收進庫房。
- `HOME.eatClick()`：觸控時手指按下就收掉一層畫面的地方要先叫它，不然放開時的 click 會按到底下的東西。
- 新蓋的設施找地方：丹房接替原來那座小丹爐，靜室接替水上靜室的蓆子與坐墊（換下來的進庫房），聚靈陣找六公尺內田最多的空地，其餘先看老位置再往外找。擺不下就收進庫房並告訴玩家。每種只能有一座，移動、收納與其他家具一樣。
- 老家的東西（uid 0）停在一級的樣子。
- 靈氣：`HOME.medMul()` 是階級的倍率加聚靈陣每級 0.1，`medPlus()` 是坐在靜室裡的 5／8／10% 乘上靈韻風水；不在自己家都是 0 與原值。`62-realm.js` 的 `lingConc`、`getAuraInfo` 與 `XX.aura.effects().cultMul` 都用它。田用 `HOME.cropMul(田)`（聚靈陣六公尺內每級 +5%，再乘靈韻）。
- 安眠：臥榻二級起，在家睡一覺得到 `TL.buffs.home_sleep`。
- 丹房：站在自家丹爐 4.5 公尺內，`XX.dan` 的爐火就是「自家丹房」（`HOME.danVenue()`），能煉的品階與成功率看等級；沒有寄爐與委託，外面的丹房照舊。工房三級的面板多一個「開爐煉器」。
- 木人 `HOME.drill`：`start(o)`、`stop()`、`on`、`mode`、`last`。用 `XX.combat.dummies` 放一個看不見的靶子（`hide: 1`），模型是家具自己；開始時房間的 `allow.drill` 為真，只有這時在家能出招。走開六公尺、進佈置、離開都會收掉。二級可換五行符、皮甲、避法符。

獸欄（`pen`，物件 `pen_home`）與靈獸的生活見 [beast-life.md](beast-life.md)。蓋好時擺在井邊，那裡的瓜棚會收進庫房。

## 回府與晨起（`99-rn-home-7-return.js`）

- `HOME.goHome()`：選單「回府」，站定三秒到家，走動、被打中就取消。`goWhy()` 回傳不能回去的原因（戰鬥、塔、秘境、比試、衝關、空中、水裡、已在家）。出門站在 `HOME.outside()`：房間資料有 `out()` 就用它，否則用該房間外面那道門。
- `HOME.dawn.begin(done)`：新遊戲（不跳過序章）由 `80-hud.js` 的 `doStart` 叫。黑幕、鐘聲、`abed` → `wake` 兩個動作、沈嬸等在門外，任何鍵都能略過；任務順序不變（第一步仍是「與沈嬸說話」）。著色器在標題畫面先備；按下開始後 `dawn.wait`（2.5 秒）內還沒好，就照舊從沈家院子開始。`dawn.last` 是最近一次的等待毫秒數，`dawn.off = true` 可關掉。
- 被子是暫時的物件 `c_quilt`，不進存檔。

## 存檔

存檔鍵 `home`，在遊戲自己的存檔裡，跟著雲端與連線的那一份一起走。

```
{ v: 1, tier, grown 擴建幾次, extra 加買幾塊田, nid 下一個編號,
  objs: [[uid, 物品, x*4, z*4, r]], floors: [[x, z, 長, 款]], walls: [[x, z, 向, 款, 門]],
  stones: [還留著的踏腳石], look: { wall }, store: { furn: { 物品: [uid] }, goods: { 物品: 數量 } },
  fac: { 設施: 級 }, field: {}, beasts: [], presets: [{ n, d, o, f, w, k, t }], mod: { 模組: {} }, lost: [], made: {} }
```

- 剛開始約 2 KB。`HOME.saveSize()` 看大小；超過 200 KB 會先清 `lost`、再減範本。
- 換版：`HOME.V` 加一，`HOME.MIG[舊版] = s => 新的`。換版、修復、晉階、重置之前都先備份到 `localStorage` 的 `<存檔鍵>.home.bak`（只留最近一份，只在這台裝置），`HOME.restoreBackup()` 取回。
- 讀進來時逐項檢查：重複編號、超出範圍、不認得的物品（放進 `lost`，模組回來就還給玩家）、少了床或灶（補回來）。進房間後逐件再驗一次位置，放不下的收進庫房。

## 介面

動工的一幕是 `#hmU`（`body.hm-up`），任何鍵、點一下都能略過。面板的 `detail` 可給 `cmp: [{ parts, pk, label }, …]` 畫前後對照、`tall: 1` 用大圖；`extra()` 是下方多的按鈕。

根節點 `#hmP`（佈置中有 `.on`，`body` 有 `hm-place`），對話框 `#hmDlg`，進入鈕 `#hmGo`。手把由 `83-gamepad.js` 把整組按鍵交給 `HOME.ui.pad(q)`，見 [gamepad.md](gamepad.md)。觸控時 `#hmGo` 在右上那排按鈕的下面。

縮圖是 `IN.gl.snap(parts, px, o)` 用真正的物件畫的，每幀只做一張；換畫質不重畫。

木床 `bed_farm` 的被褥跟著牆面款式：`optOf` 依 `state().look.wall` 給 `opt.v`（`t_skirt` 1 藍印花、`m_skirt` 2 淺竹葉、其餘 0 拼布），重排時已放好的床一起換。
