# 室內空間引擎（interior）

洞府、鎮上的家、店鋪、祕密的殿堂……凡是「從外面一道門進去、到自己的空間」的地方都用這一套。房間用資料寫，不必寫繪圖或碰撞的程式。

- 四十五度固定視角、長鏡頭，不能轉。按鍵、搖桿、觸控都照**畫面方向**走。
- 進門墨幕約 0.4 秒；外面的世界留在記憶體，不更新也不畫。出來時站回門口，位置、面向、鏡頭照舊。
- 近的兩面牆切到牆腳，屋頂在主角進屋時散去、走出去就蓋上；擋在主角前面的東西以網點淡開。
- 進門自動下馬、離筏、收功；敵人停在外面，不會跟進來，也打不到人。

| 檔案 | 內容 |
|---|---|
| `src/xx/99-in-1-core.js` | 進出、存檔、鏡頭、暫停外界、光、門、人物、觸發區 |
| `src/xx/99-in-2-grid.js` | 格網、佔位、碰撞、尋路、執行中增減與搬動、小地圖平面 |
| `src/xx/99-qz-in-3-gl.js` | 著色器、合批、剔除、切牆、光圖、窗光、背景、影子 |
| `src/xx/99-qz-in-4-kinds.js` | 牆地頂的零件、基本物件、試作房間 |

自己的模組檔名要排在 `99-qz-in-4-kinds.js` 之後（例如 `99-r…`），或把登記寫在 `XX.onReady` 裡。

看試作房間：開發工具輸入 `XX.interior.test()`，或網址加 `#interior`。一般玩家進不去。

## 座標

房間座標 `x`、`z` 以公尺計，原點在 `size` 的一角，`y` 是離地高。畫面上 **x+ 往右上、z+ 往右下**。
所以 **後牆是 `n`（z 小的一邊，畫面左上）與 `e`（x 大的一邊，畫面右上）**，整面留著；**前牆是 `w` 與 `s`**，進屋就切開。
窗、書架、床、掛軸多放在後牆，門多開在 `s`。

方向 `r`：0–3，正面朝 z+、x+、z−、x−（靠 `n` 牆放 r 0；靠 `e` 牆放 r 3）。`yaw` 是弧度，`yaw = 0` 朝 z+。

格：一公尺一格，小東西用半格。物件的 `at` 是**佔地的中心**，會自動對齊半格。
例：1×1 的桌子中心可以在 7.5 或 7；0.5×0.5 的凳子中心在 7.25、7.75。

## 房間

```js
XX.interior.define({
  id: 'teahouse', name: '聽雨軒', sub: '青州 · 茶寮',      // 名字與副題（進門時的橫幅、右上角地名）
  size: [14, 12],                                          // 院子連屋子的寬與深
  ground: { mat: 'grass', tufts: 1 },                      // 屋外的地：grass soil sand snow；null = 沒有院子
  surround: { kind: 'cloud' },                             // 院子邊緣化進去的遠景：cloud 雲海、bamboo 竹海、paper 白紙、dark 地底的黑、town 水鄉人家（夜裡有燈）
  cam: { h: 11.5, min: 7, max: 22 },                       // 畫面高幾公尺（可省略；max 不寫就依房間大小定）
  allow: { fly: false, combat: false, jump: true, doubleJump: false },   // drill: 練功中，能出招但沒有敵人（洞府木人用）
  edit: true,                                              // 玩家可佈置：開著時讀寫這個房間的存檔
  spawn: { x: 4, z: 8, yaw: 2.3 },                         // 沒有指定門時站的地方

  houses: [{
    x: 3, z: 1, w: 8, d: 6, y: .15, h: 2.9,                // 位置、寬深、地板高、牆高
    roof: 'gable',                                         // gable hip xie；或 { kind, rh, ov, thatch… }；null = 沒有屋頂
    floor: 'plank',                                        // plank flag tile brick stone mat…；null = 不鋪
    style: 'plaster',                                      // 牆：plaster wood lattice（可用 IN.wallStyles 加）
    walls: {                                               // n 後左、e 後右、s 前右、w 前左；null = 沒有這面牆
      n: { win: [{ at: 2, w: 1.6, y: .85, h: 1.25, pat: 1 }] },   // at 從座標小的一端量到開口中心；pat 0 直欞 1 方格 2 斜格
      s: { door: [{ at: 4, w: 1.6, style: 'open' }] }      // open 門扇開著、closed 關著（擋人）、curtain 門簾、none 空門洞
    }
  }],
  walls: [                                                 // 其他的牆：屋裡的隔牆、院牆、籬笆
    { house: 0, x0: 7, z0: 1, x1: 7, z1: 7, door: [{ at: 3, w: 1.4, style: 'curtain' }] },
    { style: 'fence', x0: 0, z0: 11.5, x1: 14, z1: 11.5, h: 1, t: .1 }      // garden 院牆、fence 竹籬
  ],
  floors: [                                                // 另外鋪的地
    { x: 6, z: 7, w: 2, d: 3, y: .02, mat: 'pave' },       // pave 散石板；y 大於 .05 自動有臺基
    { x: 10, z: 8, w: 2, d: 2, y: 0, mat: 'water', walk: false },
    { x: 0, z: 0, w: 2, d: 1.5, ramp: [0, .6, 'x'], mat: 'stone' }           // 臺階：沿 x 從 0 升到 .6
  ],

  doors: [                                                 // 房間裡的門
    { id: 'out', x: 7, z: 11, yaw: Math.PI, to: 'exit', label: '離開茶寮' },   // yaw 朝室內；to 省略或 'exit' = 回到外面
    { id: 'up', x: 10.4, z: 1.75, yaw: 0, to: 'teahouse-up', toDoor: 'down', label: '上樓', lock: () => 還沒開放 ? '樓上還沒收拾好。' : '' }
  ],
  objects: [
    { k: 'table', at: [5, 4], r: 0 },
    { k: 'teaset', at: [4.75, 3.75] },                     // 桌面的東西：放在桌子的位置上，自己找到高度
    { k: 'shelf', at: [4.25, 1.25], r: 0, fixed: true },   // fixed：玩家不能搬、不進存檔
    { k: 'stool', at: [5.25, 5.25], use: { label: '坐下', fn: o => { … } } }
  ],
  lights: [{ x: 5, y: 2.2, z: 4, r: 6, k: 1, col: [1, .62, .30], always: false }],   // 物件自帶的燈不用寫
  people: [{ id: 'boss', name: '茶娘', look: 'woman,green', x: 8, z: 3, yaw: 3,
             path: [[8, 3, 5], [5, 5.8, 6]],               // 走動的站點：x, z, 停幾秒, 面向, 姿勢
             hours: [8, 21], talk: '「客官裡面坐。」' }],    // talk 可以是字串、XX.ui.talk 的物件，或回傳它的函式
  triggers: [{ x: 4, z: 9, w: 2, d: 1, once: true, enter: IN => { … }, leave: IN => { … } }],
  onEnter(IN) {}, onLeave(IN) {}
});
```

其他欄位：`back: 6` 後面兩邊的地多留幾公尺才化進遠景（有山壁時用）；房子的 `link: [1]` 與隔壁房子連通，走進一間兩間的屋頂一起打開；`roof: { build(b, h, lod) }` 自己畫屋頂；`ground: { build(b) }` 自己畫地面；鋪面加 `hide: 1` 只算高度與能不能走、不畫（形狀由自己的物件畫）。`IN.nogo(x, z)`：這一格是水、不能擺東西。

鋪面（`floors`）可以伸出院子的界線，例如門前的街：會跟著地面下沉、化進遠景。`free: true` 的物件也可以放在界線外當景，走不到。坐著的人（`pose: 'sit'`）座標寫椅子的中心。

房子的四面沒寫到的牆＝整面實牆。樓上、地下室、別院都是另一個房間，用 `doors` 連；從哪一層出去都回到最早那道外門。

## 從外面進去

```js
XX.interior.door({ id: 'tea', x, z, y, yaw, r: 2.2, room: 'teahouse', at: 'out', label: '進茶寮',
                   when: () => true, lock: () => '' });    // yaw = 出來時的面向；room 可以是函式（洞府四階用得到）；回傳移除的函式
XX.interior.enter('teahouse', { at: 'out' });              // 劇情直接帶人進去；at 可以是門 id 或 { x, z, yaw }
XX.interior.leave();                                       // 走出去
XX.interior.active, .room                                  // 在不在裡面、哪一間
XX.on('interiorEnter', id => {}); XX.on('interiorLeave', id => {});
```

提示、F、手把 Y、觸控的「應」都由原有的互動系統處理，不用另做。靠近門三十公尺內會先備妥著色器。

傳送、回城、死亡、回標題都會自動先離開房間。在屋裡存檔，記的是外面的門口。連線時別人看不到屋裡的人，屋裡也看不到別人。
任務目標在外面時，標示指向出口；目標在屋裡，寫 `{ room: 'teahouse', rx, rz }`（房間座標）。

## 物件種類

```js
XX.interior.kind('altar', {
  size: [1.5, .5], h: .9,                    // 佔地（寬 × 深，半格的倍數）與高
  top: .92,                                  // 桌面高：有這個，桌面類的東西才能放上來
  layer: 'floor',                            // rug 鋪地、floor 落地、top 桌面、wall 掛牆
  round: 0, solid: true, walk: 0, inset: .06,// 圓形碰撞、擋不擋人、可不可踩、碰撞比佔地縮進多少
  on: 'indoor',                              // indoor outdoor 或地的種類（grass soil plank…），可以是陣列
  contact: .38,                              // 腳下的接觸陰影，0 最黑、1 沒有
  lamp: { x: 0, y: 1.1, z: 0, r: 6, k: 1, col: [1, .62, .3], always: false },
  use: { label: '上香', fn: o => { … }, when: o => true },
  tick(o, dt) { … },                         // 會動的東西（雞、貓、炊煙）：改 o.x o.z o.y o.opt.yaw o.opt.s；換 o.opt.v 之後設 o.m = null 就換外形
  key: o => o.red ? 'r' : '',                // 外形會變的選項一定要寫進 key，同一個 key 共用一個網格
  build(b, o, lod, kit) {                    // 原點在佔地中心的地面，正面朝 z+；lod 1 = 低畫質
    kit.desk(b, 1.44, .44, .9, o.red ? kit.C.red : kit.C.mid);
    kit.parts.vase(b, .4, .9, 0, .8, kit.parts.CER.green);
  }
});
```

`b` 是 `XX.qzKit.Bld`（box、beam、pole、lathe、sheet、face、tri、lump…），`kit.parts` 是城裡房子的零件，`kit.C` 是室內配色，`kit.M` 是材質。
布料塗純色用 `b.mat(M.CLOTH, 顏色).aux(1)`，要有褶紋用 `.aux(0)`。疊在同一面上的圖案每層至少差 4 毫米，否則遠鏡頭下會閃。
樹、竹用 `bamboo`、`pine`、`willow` 三種，畫的是遊戲原來的樹；別的樹種用 `XX.interior.treeKind('c_plum', 'blossom', { s: .62 })` 登記。
現成的牆式還有 `rock` 鑿出來的石壁、`half` 一面灰泥、一面石壁、`rubble` 亂石院牆、`weave` 竹編籬（`99-rp-sect-1-kit.js`）。自己的牆式寫 `XX.interior.wallStyles.名字 = (b, w, lod) => …`，`kit.spans panels posts doorway` 可以借用（例：農舍的 `cabin`）。

已有的種類：rug mat table lowtable stool chair cushion bed shelf chest screen lampstand candle lantern teaset scrolls vase scroll stove jar crate field planter rock bench woodpile bamboo pine willow。
農家的東西在 `99-r-cottage-1-kinds.js`，名字都以 `c_` 開頭：c_stove c_chimney（炊煙）c_bed c_bench c_dresser c_wash c_cupboard c_wheel c_rack c_kettle c_chair c_yarn c_tools c_hang c_kite c_notch c_fu c_shelf c_oil c_meal c_sacks c_firewood c_vat c_broom c_rug c_well c_laundry c_trellis c_gate c_coop c_trays c_block c_stack c_mill c_crop c_flowers c_vine c_hen c_cat c_fly c_plum。雞、貓、粉蝶的走動寫在 `99-r-cottage-2-room.js`，座標是這間木屋專用的。

## 沈家小木屋（`shen-home`）

入宗前的家，在沈家後院。鎮上的小院照舊，正屋門口多一個「往後院小木屋」，第一回與沈嬸說過話才出現；進出都在後院的柴門。床用 `XX.townLife.rest(after, 標籤)`，就是沈嬸給的那個歇息；妝台直接開 `XX.creator.open({ mode: 'mirror' })`。四塊田是 `field` 加上只有外觀的 `c_crop`，做種田時把 `c_crop` 換掉就好。看房間：網址加 `#cottage`。

掛在牆上的東西（`layer: 'wall'`）會跟著身後的牆一起切開。`lod: 1` 寫在種類上，低畫質才會另做一份省的網格（`build` 的 `lod` 參數）；沒寫就永遠用精細的那份。`lod: 2`：院子很滿時（`IN.crowd = true`，目前由種田的畫面在超過九塊田時設）中畫質也用省的那份。換畫質時合批會自己重做。
主角在屋裡靠推擠擋牆；一幀跨過牆的中線時（很慢的機器、閃避），`99-in-1-core.js` 會退回原處分段走過來，所以一秒十幀也不穿牆。離房間邊緣 0.8 公尺以內的矮欄跳不過去（欄外站不了人）。

`kind.tick(o, dt)` 每幀呼叫，給冒煙、會動的東西用。寫字用 `kit.text(b, 字串, 中心x, 中心y, z, 字高, { v: 1 直書, n: 精細度, gap: 字距 })`（`99-rm-huichun.js`）。

## 範例：鎮上的店（`src/xx/99-rm-huichun.js` 回春堂）

一間新店只要一個檔案：自己的物件、一份房間資料、一道 `IN.door`。鎮上原有的人與買賣不必重寫：

- 人物 `talk: () => { XX.townLife.talk('ye'); return null; }` —— 用鎮上原來的對話，差事、買賣、救治都一樣。`prio`、`r` 決定擠在一起時誰先應。
- `dan: 'town'` —— 這間屋裡有哪一處丹爐（`99-zdan.js` 的 venues），丹單、考核、收藥在屋裡照常。
- `outside: [{ x, z, r, person: 'ye' }]` —— 任務指向門外那個人時，在屋裡直接指到屋裡的他，不提示先出門。

## 執行中擺東西（佈置模式用）

```js
const c = IN.canPlace('table', x, z, r, 選項, 正在搬的物件id);    // { ok, why, x, z, y, w, d }；why 是可以直接顯示的中文
IN.allReach({ k: 'table', x: c.x, z: c.z, r })                    // 放下去之後，門與能用的東西還走得到嗎
const o = IN.add('table', x, z, r, { red: 1 });                   // 放不下回傳 null
IN.move(o, x, z, r); IN.rotate(o); IN.remove(o);                  // 桌上的東西跟著走
o.hl = 1 / -1;  o.ghost = .4;  o.hide = true;                     // 染綠 / 染紅、半透明網點、不畫
IN.objectAt(x, z); IN.byId(id); IN.toRoom(wx, wz); IN.toWorld(x, z);
IN.cutaway = 'all';                                               // 'all' 全部切開、null 全部蓋上、undefined 自動
IN.save.set(IN.room.id, { objects: IN.snapshot() });              // edit: true 的房間下次進來就用這一份
IN.clear([x0, z0], [x1, z1]);                                     // 兩點之間能不能直直走過去
IN.path(x0, z0, x1, z1); IN.reachable(x, z); IN.reachObj(o);
```

搬動與旋轉只改一筆資料，不重建網格；光圖在下一幀重算一次。

佈置模式（[home.md](home.md)）另外用到：

```js
const o = IN.ghost(k, r, opt);  IN.hold(o);                       // 新的一件拿在手上；把已經放好的拿起來（佔位先讓開，桌上的一起）
IN.carry(o, x, z, y, r);                                          // 手上的東西移過去，不檢查
IN.settle(o, x, z, r);  IN.unhold(o);                             // 放下，回傳 { ok, why }；放回原處（新的就消失）
IN.addKin(o, k, x, z, r, opt);                                    // 附屬品：跟著 o 走，不能單獨搬、不進存檔
IN.relayout();                                                    // 只重做地與牆（extra() 變了之後），物件不動
IN.viewAt = { x, z, sx, sy };                                     // 鏡頭看這一點；null 回到主角
IN.gl.snap([{ k, opt }], 128, {});                                // 這幾件的小圖
```

房間資料可以寫 `layout()`（回傳物件，代替 `objects`）、`extra()`（回傳另外的 `floors`、`walls`）、`laid()`（全部放好之後叫一次）。
`canPlace` 放不下時多回傳 `bad`：哪幾格不行。

## 雙指縮放

兩指都在畫面上由引擎處理。直向的手機，搖桿區佔了左下一大塊；一指落在搖桿區、另一指在 0.25 秒內落在畫面上，也當成縮放，那根手指不會帶著人走。

## 每幀的清單

繪製清單放在型別陣列裡重複使用；草叢在建房間時排好，每幀只剔除。會擋住人的東西與牆飾，擺設變了才重挑。小地圖的地、牆、家具那一層也是變了才重畫。
要改這一段時，用瀏覽器的配置取樣（HeapProfiler.startSampling，連同已回收的）看每幀產生多少，不要只看程式碼。

### 合批

靜靜擺著的物件照所在的房子併成一個網格（`99-qz-in-3-gl.js` 的 `bake`），一屋只畫兩次，影子一次。位置、方向、深淺、紋理種子都烤進頂點，畫面與單獨畫時一樣。

- 有 `tick`、拿在手上、半透明、染色、被看穿、剛搬過的單獨畫；擺設停下來 45 幀後重併。佈置模式開著時，散開的超過十件而且手上沒東西才重併（套用範本之後）。
- 自己的物件會改 `o.x`、`o.opt.yaw` 又沒有 `tick` 時，種類寫 `nobatch: 1`。
- 東西很多時（低畫質 9 萬、中畫質 17 萬個三角形以上），比一個像素小的細節會收掉（`slim`、`LIM`）；高畫質的門檻高得多（24 萬以上才收 1.4 公分，30 萬以上 3.6 公分），表在 `IN.gl.LIM`。大院子（邊長超過 30 公尺）拉遠時，高畫質的草叢三叢少畫一叢。單獨畫的那些（會動的、有門簾的）在 `thinOf` 用同一份收過的網格，拿在手上時不收。塞滿的玄階洞府（承載 218／220、五隻靈獸）併好之後：低 12.1 萬、中 28.9 萬、高 45.1 萬個三角形，繪製都在 60 次以內。一口氣新添上百件時，併好前的十幾幀中畫質會到 39 萬。
- 種類的 `lod`：`1` 低畫質給省面的樣子（`lod` 參數是 1）；`2` 再加上田多的時候（`IN.crowd`：十塊以上是 1，十七塊以上是 2，作物用）；再寫 `lodx: 1` 的，二十三塊以上（`IN.crowd` 是 3）時中畫質給 3、低畫質給 4（屋頂那類把 3 當成「很遠」的不要寫）；`3` 中畫質給 .5，自己拿捏少哪些，判斷低畫質要寫 `lod >= 1`。`noslim: 1` 不收細節。
- 遠看換份（`IN.far`）：邊長超過 36 公尺的院子，鏡頭高過 21 公尺（退回 19 以下才換回）時，種類標了 `far: lod` 的改用那一級，再標 `farm: 1` 的只有中畫質換；牆一起換，中畫質的屋頂也換成省面的。低畫質本來就用省面的，只有寫了 `farl: lod` 的（田很多時的作物）再省一級，邊長超過 40 公尺的院子低畫質與觸控最遠也只拉到八成。一幀最多新做一份，做好以前畫原來的；中畫質對應的是 `farl2`。`cap: { low, med }` 是遠看時一件最多幾個三角形，超過就由細到粗收到合用為止。中、低畫質遠看時，小的單件與小群把實心、鏤空合成一次畫（少一次畫次）。量面數時先呼叫 `IN.gl.settle()` 一次做完。
- `IN.batch = false` 後重進房間可關掉比對。`IN.gl.stats` 的 `batchMb`、`slim`、`objTris` 是合批的大小、收到多細（公尺）、收之前的三角形。
- 低、中畫質把鏡頭拉遠時（`IN.view.h` 大於 18），草叢隔一叢畫一叢。人在屋裡換畫質，地、牆、頂、草會一起重建。
- `IN.gl.parts()`：現在這個畫面各部分各有多少三角形（殼、草叢、合批、單獨畫的東西）。量之前要先畫過五十幀左右，換畫質後的合批才會重做好。
- 煙囪記在 `o.stk`，屋頂掀開時跟著淡掉。

## 外界暫停的名單

在房間裡，繪圖與影子只剩名單上的（主角、人物、粒子、房間自己），外面的敵人、鎮民、野獸、世界首領、採集都停。
自己的 tick 沒有列名就照常跑；繪圖回呼要在房間裡畫，寫 `fn.interior = true`，或 `XX.interior.keep('標籤')`。
**自己的 tick 如果用 `P.x`、`P.z` 判斷主角在不在某地，先看 `XX.interior.active`**：房間在很高的地方，水平座標會誤判。

## 調整

`XX.interior.tune`：`pitch`（俯角，預設 40）、`fov`（20）、`h` 畫面高（觸控裝置自動小兩成）、`min`、`max`、`panMax`（拖曳或右搖桿挪動畫面的上限）、`fade`（墨幕毫秒）。、`pace`（屋裡每秒最多走幾公尺，預設 5.4；房間資料可寫 `pace` 蓋過）。
`XX.interior.gl.stats`：繪製次數、三角形、實例數。預算：低 90 次 / 18 萬，中 130 / 35 萬，高 180 / 60 萬。
`XX.lensK`：長鏡頭的倍率（外面是 1）。用鏡頭距離決定精細度的程式要除以它。
