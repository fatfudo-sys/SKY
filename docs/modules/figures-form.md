# 人物體格（form）：男女老少共用的底座

漣月沒有 `form`，走原本的 `core/anatomy.js`、`custom/shape.js`、`parts/head.js`，一步都不多算。其他人是「體格」：一組體型表＋臉型規格，頭、手、骨架、碰撞、動作換算、滑桿全部由它推得。

目前有 `mYouth`（青年，19 歲以上，1.84 m）與 `mAdult`（成年，約 30，1.87 m），以及幼年 `mChild`（男童）、`fChild`（女童），約 10 歲，1.36 m；女性 `fYouth`（女青年，1.67 m）、`fAdult`（女成年，高約 5 公分）。

```js
const a = await LY.createAvatar({ look: { form: 'mYouth', hair: 'm_tail', outfit: 'xiaochuan', body: { shoulder: .3 }, face: { eye: 'phoenix' } } });
```

- `look.form` 只在建立時有效；換體格要重建角色（`setLook` 會忽略它）。`mergeLook` 換體格時從該體格的 `look` 起算。
- 髮型、服裝、滑桿以該體格的 `hairs`、`outfits`、`sliders` 為準，別的體格的名字會被略過。
- 顏色的底是 `form.colors`；`look.colors` 只存玩家改過的。介面顯示預設色時：`a.fairy.form?.colors[slot] ?? DYES[slot].src`。

## 檔案

| 檔 | 內容 |
|-|-|
| `forms/male.js`、`forms/index.js` | 體型表、目錄（用到才計算） |
| `forms/face_men.js` | 臉型規格：橫斷面、眼瞼、眉、鼻、口、耳、著色 |
| `core/form.js` | 表 → 與 `anatomy.js` 同名的函式組、碰撞體、動作換算、握持尺寸 |
| `core/face.js` | 臉的雕塑場 `z = F(x, y)` 與拉點位置 |
| `custom/form_shape.js` | 體型滑桿、五官拉點的形變（拉點名稱與眼型、臉型、嘴型預設都與漣月共用） |
| `parts/head_kit.js`、`head_men.js` | 參數化的頭、耳、頸到鎖骨；表情、眨眼、視線 |
| `parts/hands_kit.js` | 手（骨名與漣月相同） |
| `anim/clips_men.js` | 男性的站、走、跑、展示 |
| `forms/child.js`、`forms/face_child.js` | 幼年體型表與臉型規格（直筒軀幹、只有身高滑桿、`headK` 頭略大、`weaponK` 兵器小一號、五官拉點減半） |
| `parts/hair_child.js`、`parts/robe_child.js` | 童髮四款 `c_crop`／`c_knot`／`c_buns`／`c_braids`；童裝兩套 `c_duanhe` 交領短褐、`c_jiaao` 夾襖束腳褲 |
| `forms/face_presets.js` | 男性臉型八種 `FACES_M` 與共用的換臉函式 `shapeFace`、`faceSpec` |
| `forms/features.js` | 共用表：眼、眉、鼻、嘴、鬍、記號、年紀線、膚色 |
| `forms/elder.js`、`forms/face_elder.js`、`anim/clips_elder.js` | 長者（NPC）：體型由成年縮成、六種臉（男女共用）、站走跑與拄杖 |
| `parts/beard_kit.js` | 五種鬍鬚；選了才由 `core/form.js` 加進身體零件 |
| `anim/clips_child.js`、`anim/clips_forms.js` | 幼年的站走跑；男性與幼年的持械動作、徒手三式、單次動作與可換的架式 |
| `parts/hair_kit.js`、`parts/hair_men.js` | 梳髮工具；男性髮型七款：`m_cloud` 雲鬢半攏（額前中分垂簾、左側一縷霜銀到尾、斜插如意簪）、`m_braid` 側編長辮、`m_half` 半束小冠、`m_tail` 高束馬尾、`m_loose` 披散長髮、`m_low` 低束長髮、`m_short` 武人短束 |
| `parts/tailor_kit.js` | 裁衣工具：衣身、袖、領、下擺布片、腰帶、佩飾、褲、靴、曙日與雲紋 |
| `parts/hair_crane.js` | `m_crane` 鶴雲高冠（青年、成年預設）：圓髻、嵌玉高冠、鶴雲簪垂玉流蘇、兩條髮帶 |
| `parts/robe_shilin.js` | `wuxiu` 獅麟戰鎧（青年、成年預設）：把 `robe_wuxiu` 的布料層與 `armor_kit` 的甲件組起來 |
| `parts/robe_wuxiu.js` | 戰袍布料層與共用裁片 `dress(ctx, opt)`（褲、側襬、後襬、前襬、繫帶、玉佩）；`COAT` 是下襬的橢圓表 |
| `parts/robe_liuyun.js` | `liuyun` 流雲仙袍：同一套裁片，換成廣袖、腰封、白金長靴 |
| `parts/armor_kit.js` | 甲件工具 `makeArmor(ctx, T)`：`pauldrons`、`breast`、`girdle`、`vambraces`、`tassets`、`greaves`，全部併在一張圖集 |
| `parts/armor_beast.js` | 獸首：肩甲的 `shoulderBeast`、腰甲的 `girdleBeast` |
| `parts/robe_modes.js` | 衣裝模板的裁法 `modes(ctx, opt)`：百褶裙片、蔽膝、腰封、繫帶、窄袖口、廣袖、靴鞋、長褲、背心、披風、雲紋扣，以及紋樣（開片、竹、松、梅、山、團花、回紋、魚紋） |
| `parts/robe_women.js` | 女裝五款：`w_qingci` 青瓷窄袖襦裙、`w_xingxia` 行俠短披裝、`w_liyi` 流雲廣袖禮衣、`w_subu` 素布日常裝、`w_fengkai` 鳳翎戰鎧（甲件用 `armor_kit`） |
| `parts/robe_gents.js` | 男裝與長者：`m_songyan` 松煙長衫、`m_xuanjin` 玄錦禮衣、`e_daopao` 寬袖道袍、`e_doupeng` 斗篷長衣、`c_daopao` 小道袍長褲、`xiaochuan` 曉川衣、`shuangque` 霜闕銀袍、`m_plain` 素布衣（路人用） |
| `custom/outfit_table.js` | 衣裝模板資料表 `OUTFIT_TABLE` 與舊款配色 `OUTFIT_SCHEMES` |
| `parts/robe_xingbiao.js` | 行鏢勁裝：前短後長的騎裝，左肩皮甲、皮護腕、曙色長巾，刺繡是遠山與歸雁 |
| `parts/robe_kit.js` | 長袍工具 `makeRobe(ctx, T, {id})`：`band` 貼身布帶（交領、衣緣）、`wide` 廣袖、`tail` 飄帶、`bow` 結、`bootCuff` 靴口、`gauze` 外罩薄紗材質、`art`／`panelArt`／`sleeveArt` 以公釐作畫的繡片 |
| `parts/broider.js` | 刺繡筆法：流雲、捲浪、旭日、飛鶴、水紋 |
| `parts/hair_plain.js` | 簡單束髮（`m_plain`），給路人用 |

## 幼年（`form.stage === 'child'`）

- 衣服只能用全身包覆的童裝：領口貼頸、長袖、長褲、鞋襪齊全。`test-cast.mjs` 會從身體往外打射線，檢查頸根到腳踝、肩到手腕都有衣料。
- 沒有胸、腰、臀的塑形，滑桿只有身高。
- **道侶、情緣的功能與台詞一律關閉**：遊戲端一律問 `XX.heroIsChild()`（`51-hero-body.js`，載入時就知道，不必等身體建好）。
  已接上：青梅竹馬（人物、對話、通知、任務進度、比試）、道侶（加成、護道、對話裡的〔情緣〕、情誼增減、人緣冊選單）。幼年時只是停用，存檔裡原有的紀錄不動。
  以後任何新的情緣功能都要先問這一句。

## 在遊戲裡看（還沒有接上創角）

網址加 `#cast=` 與八種體格之一（`mYouth mAdult fYouth fAdult mChild fChild mElder fElder`）；可再加 `&hair=b_tail.f_mid&outfit=xingbiao&build=m_tall&type=m_refined&mark=k_tear+k_dimple`，臉的欄位（`lids brow nose lips beard mark age`）都認得。只在這次開啟有效，不讀也不寫存檔裡的造型。
沒有這一段就是漣月，走原本的路。`HERO.cast` 是目前的 `{ form, stage }`（漣月為 null），`HERO.height` 跟著體格。
指定人物時 `HERO.setLook`、`preloadLook` 不做事，所以創角頁的捏臉對這些人物無效。拍照：`node tools/look.mjs --hash '#cast=mYouth' …`。

## 臉、五官、身型的模板

```js
look: { form: 'mAdult', build: 'm_lean', face: { type: 'm_martial', lids: 'e_cold', beard: 'h_goat', mark: 'k_browscar+k_tear', age: 'a_light' }, colors: { skin: LY.SKINS.s_wheat.hex } }
LY.faceChoices(LY.FORMS.mAdult)   // 創角頁列表：{ builds, types, lids, brow, nose, lips, beard, mark, age, skins }，每項 [{ id, name, hex? }]，已依體格篩好
```

- 臉型（`type`，合表是 `LY.FACE_TYPES`）：男 `LY.FACES_M` 八種 `m_refined` 清俊、`m_upright` 劍眉方正、`m_oval` 溫潤鵝蛋、`m_scholar` 寬額書生、`m_martial` 稜角武人、`m_boyish` 圓朗少年相、`m_cold` 瘦削冷面、`m_solid` 厚實敦厚；
  長者 `LY.FACES_E` 六種（男女共用）`e_pine e_fortune e_eagle e_ruddy e_kind e_general`；幼年 `LY.FACES_C` 四種（男女共用）`c_round c_egg c_square c_point`；女 `LY.FACES_F` 見下節。每張臉自帶眼眉鼻嘴（長者連鬍、記號、年紀線），可以逐項換掉。
- 男性不寫 `type` 就是主角本人的底稿；只寫 `brow` 之類的單項則換在主角的臉上，換了眉就沒有主角左眉的缺口。
- 共用表 `LY.PARTS = { lids, brow, nose, lips, beard, mark, age }`，每筆有 `name`、`who`（`f` 女、`m` 男、`e` 長者、`c` 幼年），有的有 `at`（限定階段）。能不能用一律問 `faceChoices` 或 `faceKey`：鬍只給成年男性與男長者，青年與幼年沒有年紀線。加一種就在表裡加一筆。
- 記號可疊三個，用 `+` 連；痣、疤、花鈿、虎牙是 `head_kit.js` 的 `details()` 畫在 `head_line` 網格上的細薄片（不多一次繪製），雀斑、曬斑、眼下淡青、水紋疤畫在臉的貼圖上。
- 鬍：`h_shadow` 只著色；其餘多一次繪製，`h_long` 多一條骨鏈。髮色就是鬍色。
- 眉的加料：`notch`／`notchR` 缺口、`tufts` 上竄的眉鋒、`hang` 垂毫。嘴的 `grin`（公釐）是平時就露出的開口，缺牙笑用。
- 臉型表欄位：`long chin jaw cheek temple` 倍率、`edge` 下顎角前後、`gap` 眼距、`eyeK` 眼的大小、`low` 眉往下壓；成年底稿本來就寬，加寬加長會自動打折。
- 這些和 `form` 一樣只在建立時有效。漣月不收。

## 長者（`form.stage === 'elder'`，只給 NPC）

- `mElder` 1.70 公尺、`fElder` 1.58 公尺：`forms/elder.js` 由成年體型縮成、肩線下滑。背彎是 `form.stoop`（弧度），在動作裡做（`clips_elder.js` 的 `bend`），骨架不改；身型 `e_gaunt` 清癯、`e_even` 勻稱、`e_stoop` 佝僂、`e_broad` 寬厚各自加減。
- 動作：`e_idle`（男：左手負後，有長鬚或山羊鬚的人偶爾捋鬚）、`e_idle_f`（女：兩手疊在腹前）、`e_walk`、`e_run`；手持杖類兵器（`xizhang` 等）時是拄杖站與拄杖走，杖尾點地後留在原處（`avatar.js` 的 `tip`）。
- 鬍的零件 `beard_kit.js`：`jaw(a, h)` 是下顎上的一點（a −1 右耳前 → 0 頦 → 1 左耳前；h 0 下顎線 → 1 上緣），新鬍式用它加 `lock` 疊。

## 女性的臉、共用五官表與身型

```js
look: { form: 'fYouth', build: 'f_tall', face: { type: 'f_seed', lids: 'e_fox', brow: 'b_arch', nose: 'n_slim', lips: 'l_smile' } }
```

- `LY.FACES_F`（`forms/face_women.js`）八種臉：`f_egg` 鵝蛋、`f_seed` 瓜子、`f_round` 圓臉、`f_diamond` 菱形、`f_cool` 清冷長臉、`f_square` 方頜英氣、`f_heart` 小巧心形、`f_soft` 柔長臉。每一種自帶合適的眼眉鼻嘴，不寫 `type` 是底稿。
- `LY.BUILDS`（`forms/builds.js`）身型，改的是體型表本身（身高、腿長、肩、胸廓、腰、胯、四肢、頸），衣服跟著量。女性五種：`f_even` 勻稱、`f_tall` 修長、`f_heroic` 英挺、`f_petite` 嬌小、`f_soft` 圓潤。男性五種 `m_even m_tall m_lean m_mighty m_broad`，長者四種見上節；幼年沒有。
- 這些欄位和 `form` 一樣只在建立時有效；代號定了不改名。
- 女性的站、走、跑在 `anim/clips_women.js`；手勢自然下垂，沒有蘭花指與大幅擺胯。髮型與衣服名單在 `forms/female.js`。
- 並排比較：`node tools/cast.mjs 圖.png --who fYouth,fYouth --looks '[{"face":{"type":"f_egg"}},{"face":{"type":"f_cool"}}]' --hide hair,outfit --view face,q34,side`。

## 髮型模板：前髮 × 後髮

`custom/hair_table.js` 是資料表，`parts/hair_set.js` 是畫法（用 `hair_kit` 的工具加參數，不另開材質與著色器）。代號不再改名。

- 前髮十款 `HAIR_FRONTS`：`f_mid` 中分垂鬢、`f_side` 側分長瀏海、`f_messy` 碎髮、`f_swept` 全攏、`f_single` 單縷、`f_blunt` 齊眉、`f_eight` 八字、`f_sweep` 側掠、`f_tendril` 雙鬢長縷、`f_high` 高髮際。
- 後髮二十款 `HAIR_BACKS`（`who`：m 男、f 女、c 幼年、e 長者；`slots` 是飾物可染的色槽；`fronts` 是接得上的前髮）：男 `b_tail b_half b_topknot b_low b_loose b_crop b_braid`；女 `b_chignon b_rings b_plait b_pinned b_tower b_bob b_long`；幼 `b_buns b_sprout b_tuft b_plaits`；長 `b_oldbun b_sparse`。
- 造型裡存一個字串：`look.hair = 'b_topknot.f_mid'`（`hairId(back, front)`；拆開用 `hairParts(id)`，不合法回傳 null）。原來的整款髮型（`m_crane` 等）照舊，兩種代號放同一個欄位。
- 創角頁列表：`LY.hairChoices(LY.FORMS[id])` → `[{ id, name, slots, fronts: [{ id, name, hair }] }]`，已依體格篩好；`fronts[i].hair` 直接給 `setLook({ hair })`。
- 這些搭配在 `form.hairs` 裡**不可列舉**：`Object.hasOwn`、`cleanLook` 認得，`Object.keys` 只列整款髮型。
- `f_high` 帶 `hairline`：頭皮的畫線由 `character.js` 一起往上移，換掉髮型就回復。
- 加一款前髮：在 `FRONT` 寫幾列控制點（只用臉部座標，不依賴束髮點），`back: true` 表示額前沒有瀏海；加一款後髮：寫 `opt`（束髮點）、`under`（底層）、`build`（主體與飾物）。片狀的瀏海、短髮用 `cape`，往後攏的額髮用 `sweep`，不要用一排單獨的尖束拼。
- 檢查：`node tools/test-hair.mjs [--level low|med|high]` 把每一種搭配都建一次。

## 衣裝模板與配色

`custom/outfit_table.js` 是資料表，代號不再改名。

- `OUTFIT_TABLE[id] = { name, who, parts, slots, schemes }`；`who`：m 男、f 女、c 幼年、e 長者。`forms/index.js` 用 `withOutfits` 併進各體格的 `outfits`，不必逐一登記。
- `schemes`：`[[名稱, { 色槽: '#hex' }]…]`，每套至少五組。模板的第一組就是出廠色（`colors`）；舊款的第一組「原色」是空物件。玩家自己染的顏色永遠優先。
- 創角頁列表：`LY.outfitChoices(LY.FORMS[id])` → `[{ id, name, slots, schemes }]`，已依體格篩好；選了配色就 `setLook({ outfit: id, colors: schemes[i][1] })`。
- 新增一款：在 `robe_women.js`／`robe_gents.js` 加一個函式，用 `modes()` 拼裁片，再到表裡加一列。材質名稱在同一套裡不可重複（`fabric`、`dawnMat` 以名字快取；`sash`、`lining`、`cord`、`in`、`tie` 等已被共用裁片用掉）。
- 裡外兩層裙片要用同樣的 `knee`，外層 `off` 至少多 7 公釐、裡層 `a1` 收窄，跑步時才不會互穿。袖口 `M.cuff` 不參與省面（`lod: 1`），否則會和袖子的弦線交錯。
- 幼年的腰與裙頭取權重時限制離中線的距離（`waistX`）：孩子肩窄裙寬，不限制的話裙側會跟著手臂跑。
- 裙下的褲子 `M.slacks(布料參數或 null, { under, … })`：畫面深度往後退 `under` 公尺（預設 0.10，童裝道袍 0.07），抬腿時裙片一定蓋得住腿。描邊退不了，所以這種褲子不描邊，改在布面上收暗邊。戰鎧與仙袍的褲子露在外面，仍用 `K.pants`。
- 層疊的布不要靠離身距離硬撐：外層蓋住的地方，裡層直接不做。`K.upper` 的 `clip(p)`、`M.collarPiece` 的 `hole(p)` 都是小於 0 就挖空；`M.covered(r, open, k)` 給出「外層半徑 r 的 k 倍以內」這一塊。領面用 `tuck` 收窄頸後到肩頭的一段，才不會從外罩穿出來。
- `M.collarPiece` 的貼圖左右對稱：u＝0 在前中線、0.5 在後中線。
- 幼年不上妝：`cleanLook` 與 `XX.hero.fixLook` 都丟掉 `lip`、`shadow` 兩色，創角頁也不列。
- 檢查：`tools/test-cast.mjs` 會把每一套在每種可穿的體格上、低中高三級各建一次，量面數、繪製次數、骨數與配色表。走跑的穿插要看連續圖（`cast.mjs --clips walk@1.35,run@4.4 --times 0.5,0.7,0.9,1.1 --view fullq`），測試量不到。

## 人物表（道侶與重要人物）

一人一筆資料在 `forms/people.js` 的 `PEOPLE`，疊在現成體格上；衣服、頭髮在 `people/<代號>.js`，站姿與小動作在 `people/clips_<代號>.js`，自己的兵器在 `people/`（`sword/index.js` 用不可列舉的方式登記，不進玩家目錄）。

```js
createAvatar({ look: { form: 'p_lin' }, weapon: LY.PEOPLE?.lin.weapon })
```

- 欄位：`base` 底子體格、`H` 目標身高（公尺）、`build` 身型倍率、`face` 臉型（`lids brow nose lips` 可寫代號，也可直接寫自己的一組數值並附 `name`；`iris` 瞳色）、`one: { k_dimple: 1 }` 單側記號（1 左、-1 右）、`smudge: 1` 鼻尖炭灰、`colors` 色槽、`hair`／`outfit` 寫 `[名稱, 'p_lin:hair', [可換色槽]]` 或現成代號、`stance` 站姿、`gesture` 小動作、`weapon`。
- 髮型用 `compose(ctx, { id, back, front })`（`parts/hair_set.js`）：`back`、`front` 可以是表上的代號，也可以是自己的一列。衣服照舊走 `modes()`。
- `lefty: true` 左撇子：動作一律照右撇子寫，`animator` 在最後把整個姿勢鏡射；兵器換到左手、腰佩換到右腰。所以站姿檔裡的 `L` 是她真正的右手。衣服不鏡射（仍是右衽）。
- 兵器的 `hold`：`carry: 'hip'` 佩在腰間、`draw: 'swordhip'` 由腰間拔劍；`design()` 回傳的 `style` 是鞘的料。動作寫 `scab: true`，收鞘待機時副手會搭在真正的鞘口、拇指抵著劍格；沒帶兵器就用動作檔裡寫的手勢。
- 看圖：`node tools/cast.mjs 圖.png --who p_lin --weapon shuangzhi --stance sheathed --view full,fullq,fullside,fullback`；`--clips =drawn`、`=sheathed` 是真的拔與收。

## 動作

- `form.clips` 由 `forms/index.js` 自動補上 `MOVES_M`／`MOVES_C`；體格自己寫的優先。涵蓋站、走、跑、跳、旋、拱手、施法、揮手、徒手三式，以及劍、刀、長刀、大刀、棍、杖、拳的站走跑跳旋。其餘動作（道具、受擊、各門派招式）仍是漣月的片段，由 `ik.js` 換算。
- 換架式：`a.setMoves({ idle: 'm_idle_fold', sword_idle: 'm_sword_guard' })`，`null` 還原，不進存檔。名單在 `LY.IDLES`：負手、抱臂、扶腰、疊手、文士；垂劍、起手、拖劍。
- 兵器掛在身上的位置由 `form.fromHer(x, y, z, out)` 從漣月的位置換算。

## 給頭髮、衣服作者的介面（不會再改）

1. 部位檔放 `parts/`，`export async function build(ctx)`；在 `custom/wardrobe.js` 的 `LOAD` 登記。一檔多款用 `'檔名:款名'`，由 `ctx.only` 分辨。
2. 在體格的 `hairs`／`outfits` 登記：`m_xxx: { name, parts: ['hair_men:m_xxx'], slots: [色槽…] }`。
3. 尺寸**一律由 `ctx.anat` 取**，不寫死座標：
   - `around(y, θ, 離身)`、`hitFront(x, y, 離身)`、`hitBack`、`project(p, 離身)`、`torsoAt`、`armAt`、`legAt`、`JOINTS`。預設距離場就是這個體格的身體；肩以上的衣身請傳 `anat.torsoSDF`，才不會連手臂一起量到。
   - 頭髮貼 `anat.headSDF`；髮際線：`ctx.form.face.spec.hairline`。
   - 臉的座標（眼高 1.5250 的「頭部座標」）換成靜止座標：`y + ctx.form.headDy`。
4. 蒙皮：貼身的用 `skin: 'body'` 或 `anat.bodyWeights`；飄動的用 `rig.chain`。鏈名沿用 `springs.js` 的前綴（`hair_back*`、`sleeve*`、`skirt_outer*`、`skirt_front*`、`acc_*`）就有現成手感。
5. 頸、鎖骨上段與手腕以上約 10 公分的皮膚由底座提供。衣服離身至少 4 mm。
6. 每做一小段就 `await ctx.rest()`。不要改 `parts/head*`、`hands_kit`。
7. 頭髮的網格名以 `hair_` 開頭。頭部位檔名以 `head_` 開頭、手以 `hands_` 開頭（精細度依此決定）。

## 用工具做新的髮型與衣服

- 髮：`const K = makeHair(ctx, { id, pole, ring, … })`。`pole` 是髮絲匯集的方向（高馬尾朝上後、低束朝下後），再接 `K.combAll`、`K.roots`、`K.ponytail`／`K.backHair`、`K.bun`、`K.crown`、`K.ribbon`。照 `hair_men.js` 任一款改就能得到新的一款。
  - `K.backHair({ y1, top, wave, splay, wide, lean })`：背後長髮，三層髮束、長短錯開；`top` 給 1.67 以上才會從頭頂一路披下（給低了，後腦會有一道橫階）。`lean` 少做幾縷細絲省三角面。
  - `K.hairpin({ y, len, tilt, side, metal })` 如意簪；`K.braid({ path, R, n })` 長辮；`K.side({ …, share })` 的 `share` 讓細縷跟著另一縷的骨鏈，不多開鏈。
  - 每一束的編號放在 `vUv.x` 的整數部分，著色器靠它給每束不同深淺。深淺只能在換色之後（著色器裡）做；在頂點色上調深淺，換色會把它認成髮尾色，鬢邊就會出現灰塊。
- 臉的側面：`paint.side`（鼻翼與嘴角的線）、`paint.cheek`（顴骨下的面）、`paint.stubble`（淡鬍青，只有成年）、`hairline.side`（鬢角長短）。改臉型時正側面要連同去掉頭髮一起看（`tools/cast.mjs --view side --hide hair`）；眉骨、鼻根、人中、下巴各有 `shape` 的數值，別讓側面變平。四種臉型 `square`／`oval`／`round`／`gaunt` 的加寬加長在成年身上會打折（底稿本來就寬長）。
- 衣：`const T = makeTailor(ctx, { id, ease, … })`，再用 `T.garment`、`T.sleeve`、`T.panel`、`T.belt`、`T.trousers`、`T.boots`。所有尺寸由 `ctx.anat` 量出，體型滑桿與青年、成年共用同一份程式。
- 染色：底色一定要用色槽的**原始色**（或整體壓暗的同色），否則會被拆到別的色槽而偏綠：`a_main #f4f4f1`、`a_teal #4c9196`、`a_navy #474b6e`、`gold #d8b77a`、`hairband #4c5f9a`、`jade #74cfaa`。皮革是壓暗的 `hairband`（`#36446f`）。有貼圖的材質 `color` 必須是白色。
- 垂下的布片 `T.panel`：用 `like: 'skirt_flap0'`、`legs: 0`，並給 `radius` 約 .032、`off` 約 .026～.035，讓碰撞撐開布料。**不要**同時混大腿骨與兩條布鏈（`legs > 0`）：每個頂點只留四根骨，被截掉的骨在相鄰頂點不同，抬腿時布面會撕開翻面。只有很短、鏈數少的片（前擺、左前短擺）可以用 `legs`。
- 新的布鏈名稱要在 `anim/springs.js` 的手感表與 `HITS` 都有對應，否則會被手臂推進腿裡。

## 獅麟戰鎧與流雲仙袍

- 仙袍的肩甲是 `armor_kit` 的 `mantle()`（一片盾形古金），底下的靛青與白色布瓣由 `robe_liuyun.js` 做；低、中畫質時外層多浮 `thin` 公尺，避免省面後裡層穿出。袖裡的束腕在肘端貼近手臂（`T.sleeve` 的厚度函式），彎肘時才不會從廣袖頂出來。
- `T.boots` 的 `slim` 第四個數是鞋尖開始往下收的位置（0–1），不給就是原來的方頭；腳跟的貼圖接縫另開頂點。
- 檢查：`tools/test-cast.mjs` 會量這兩套在中、高畫質的面數、繪製次數（不多於 18）與各件是否都在。
- 兩套共用 `robe_wuxiu.js` 的裁片；改 `COAT` 或 `K.pants` 時兩套都要看。`armor_kit` 用 `T` 取尺寸，肩寬、腰圍、腿長變了甲件會跟著走。
- 身形由 `forms/male.js` 的 `trim(F, 胸腰, 臀, 肩, 臂長)` 收窄，再用 `tall()` 拉長小腿；要調肩寬、腰身改這幾個係數，不要改整張表。
- 對照參考圖用固定姿勢 `m_apose`（垂臂外張）、`m_tpose`（平舉），遊戲裡不會播。
- 色槽：`a_main`、`a_teal`、`a_navy`、`gold`、`jade`，戰甲另有 `iron` 甲片、`leather` 皮革（染色組 `M`）；鋼色護膝、護脛不染色。成年的底色在 `form.colors` 裡整體壓暗。
- 裙甲有兩節骨頭（`tasset` 掛在 `hips`、`tasset2` 掛在它下面），跟大腿八成並往外讓；大腿往外攤平（盤坐）時改用 `armor_kit.js` 開頭的 `SIT` 五個數：下壓、內收、下移、下節彎角、往後轉。護膝的骨頭跟小腿 0.84。
- 獸首的五官分兩層：`armor_beast.js` 的雕塑給輪廓，`beastArt()` 的一張貼圖給墨線、眼珠、捲鬃與亮稜，兩者用同一組公釐座標（側面看 z、正面看 x）。移動眼、鼻、嘴要兩邊一起改。面數看 `cellOf()`（格子大小）最有效，`beastLod()` 只有小幅影響。
- 要貼著布的皮帶、皮護腕、鉚釘不吃 `thrift`（`lod: …/thrift`），否則低階會被袖子穿出來。
- 後襬是 `robe_wuxiu` 的 `K.tails()`：左右各一整片，金邊一筆到底。及腰長髮用 `hair_kit` 的 `B.mane()`：一整面，下緣伸出幾束收尖的髮尾。
- 臉譜的 `paint.fold`：鼻翼到嘴角的淺溝與嘴角的暗，只有寫了的人才有（成年 0.10，再高就顯老）。
- 低、中級別：`armor_kit` 的 `thrift`、`lite` 與 `beastLod()` 控制減面。護膝在低中級別離腿較遠，不然褲子會穿出來。
- 長鬢在下頷高度要退到顎角後面，到鎖骨以下才往前；往前移會在正側面遮住下巴。
- `tailor_kit` 的 `W()`：腰以下、比肩窄的點不給手臂權重，否則抬臂時會把胯側的布扯出尖角。

## 新增一個體格

1. 在 `forms/` 寫一份表（欄位同 `male.js`）與臉型規格，加入 `forms/index.js`。
2. `parts` 第一個一定是頭。`stage: 'child'` 的體格：`sliders` 只給 `height`、衣服一律全身包覆、沒有任何胸腰臀塑形，也不開放任何道侶功能（由遊戲端以 `form.stage` 判斷）。
3. 專屬動作登記在 `form.clips`（`{ idle: 'm_idle' }`），片段寫 `as: 'idle'`；對外名稱不變。沒有登記的動作用漣月的，手臂與腿會自動換算。
4. 動作第一格要從完整姿勢（如 `MSTAND`）寫起；同一格不可同時寫 `B` 與 `L`／`R` 的同一欄，會出現 NaN。

## 人物表（`forms/people.js`：道侶與重要人物）

一人一筆資料，疊在底子體格（`base`）上，體格代號是 `p_<id>`：`createAvatar({ look: { form: 'p_fang' }, weapon: PEOPLE.fang.weapon })`。`p_*` 在 `FORMS` 裡不可列舉，不會出現在創角清單；一律 20 歲以上，浪漫內容只走 `XX.romance.ok`。

- 欄位：`name`、`age`、`base`、`H`（目標身高，公尺）、`build`（身型倍率，同 `builds.js` 的一列）、`face`（臉型，同 `face_presets.js`；`lids`、`brow`、`nose`、`lips` 可以直接寫自己的數值）、`colors`、`hair`／`outfit`（`[名稱, 'p_fang:hair', 可染色槽]` 或現成代號）、`props`、`stance`、`gesture`、`clips`、`weapon`。
- 自己的零件放 `src/lianyue/people/<人>.js`，在 `PEOPLE_LOAD` 加一行；同一檔可以有 `:hair`、`:outfit` 等部位。動作放 `people/clips_<人>.js`。
- 髮型直接叫 `parts/hair_set.js` 的 `compose(ctx, { id, back, front, up })`：`front` 可以是前髮代號，也可以是自己的一組 `{ back, L: [[骨, 半寬, 層, 路徑點…]] }`。
- 顏色照「原色」對色槽（`a_main #f4f4f1`、`a_teal #4c9196`、`a_navy #474b6e`、`hairband #4c5f9a`、`gold #d8b77a`）；青底上的線要用深藍或白，青色調暗會變得很豔。材質名不要和衣裝工具組重名（`sash`、`boot`、`thread`…），重名會拿到別人的材質。
- 循環動作最後一格不要寫在 `t === dur`：和 `t: 0` 重複，姿勢會變成 NaN，整個人不見。
- 自己的兵器（方遠的重劍「石頭」`people/shitou.js`）：`SWORDS` 裡不可列舉，玩家目錄看不到；`d.knot` 是自己的劍穗，`hold.carry: 'slab'` 是揹門板的姿勢，雙手握法在 `sword/holds.js` 的 `KIND`。
- 拿在手上的隨身物（阿蓮的茶壺、油紙傘）：動作片段寫 `carry: 1`，`animator` 每幀把它放在 `rig.carry`；部位檔用 `rig.bone()` 給物件一根自己的骨頭，在 `rig.updaters` 裡讀 `rig.carry`，在手上與收在身上兩個位置之間過渡。沒寫 `carry` 的動作（跑、坐、打）自動收起。
- 疊在裙子外面的布（圍裙、短褂下擺）不要另開骨鏈：用裙子回傳的 `at(u, v, 離面)` 與 `skinUV(u, v, p)` 貼著走，格線與底下那幅對齊，邁步才不會互相穿過。
- 沒有開衩的裙用 `modes().round(名, o)`（一整圈，接縫疊在背後），上面的圍裙或斜圍用 `modes().over(F, 名, { span: (v) => [左角, 右角], y, edge })`：共用 `F` 的骨鏈。前後兩片的 `skirt` 跑步會從正中分開，只適合本來就開衩的衣服。
- 蘇清荷的藥爐「小圓」與白芷的蜈蚣「小百」、摺扇各有自己的骨頭，在 `rig.updaters` 裡動；白芷的扇子看右手高度自己開合（舉過胸口才打開）。
- 青梅竹馬男女共用的小木劍、藍頭帶、佩劍「同行」在 `people/qingmei.js`。
- `PEOPLE[id].more`：同一個人的第二身衣裳（`{ 代號: [名字, 部位, 色槽] }`，掛成 `<id>_<代號>`）；`lookOf(o)` 依場上資料換（青梅竹馬男：`o.look` 含 `white` 就換入門後的 `bond_sect`）。
- 表情 `shy`：不動臉形，只讓耳朵（與一點臉頰）紅起來；寫在片段的 `expr` 裡即可。旗、垂帶貼著裙片走用 `people/awu.js` 的 `hang()`；`K.upper` 的 `thin` 可把肩袖的描邊提早收細（抱臂時肩窩才不會冒黑點）。
- `people.js` 裡不要在行尾寫 `//` 註解：打包器 `tools/bundle-esm.mjs` 掃描匯出宣告時會把 `}, //` 當成正規式，後面遇到 `*/` 就停不下來。說明寫在整行的 `/* … */`。
- 底子體格的髮型與衣裳人物也認得（只是不列出來），比對臉時用同一頭中性髮：
  `node tools/cast.mjs OUT.png --who p_fang,p_awu,p_bond,mYouth --view face,q34,side --look '{"hair":"b_low.f_swept","outfit":"m_plain"}'`
- 看揹、拔、收、打：`--weapon shitou --stance sheathed --clips walk@1.35,run@4.4 --times …`；動作名後面加 `=drawn`／`=sheathed` 會真的拔或收，`attack` 是一般攻擊。`cast` 印出的面數是擺好姿勢後真的會畫的（連兵器與描邊）。

## 臉型規格重點

- `sect`：`[高, 半寬, 前緣 z, 最寬處 z, 後緣 z]`。下半臉的長短、下巴寬窄、下顎角都在這裡。
- `shape`：眉骨 `brow`、顴 `zygoma`、顴下 `hollow`、頦 `chin`、下顎線 `jaw`（公釐）。
- `eye.up`／`eye.lo`：上下瞼（公釐，原點為眼中心）；`close` 闔眼線下沉量；`crease` 雙眼皮高。
- `brow.notch`：角色左眉尾的缺口 `[位置 0..1, 寬]`，是男主角的識別，青年、成年都有。
- `paint`：腮紅、眼窩、唇色濃度、鼻影、`plane` 骨相明暗、`lines` 年紀紋、`stubble` 鬍青。

## 檢查

```
node tools/cast.mjs OUT.png --who mYouth,mAdult,lianyue --view face,q34,side,half,lineup
node tools/cast.mjs OUT.png --who mYouth --view face --expr smile,joy,angry,blink:0.5
node tools/cast.mjs OUT.png --who mYouth --weapon taisu --clips idle,walk@1.35,run@4.4 --times 0.5,0.7,0.9 --view fullq   # 動作連續圖
node tools/cast.mjs OUT.png --who mYouth --clip m_apose --view full,fullq --aim 1.5,0.3,0,0.2 --tris   # 局部放大：高度,倍率,前後,左右；--tris 列出每個網格的面數
node tools/test-people.mjs      # 二十五位人物：三種畫質、遠近同色、只有一個身體、情緣總閘、換過的樣子、遇妖姿勢（--quick 不建身體，--who zhao,mu 只建這幾位）
node tools/test-cast.mjs        # 漣月逐位元不變＋各體格的幾何、權重、動作、腳滑、滑桿、存檔
```

## 長袍的規矩

- `T.panel` 的 `phys: true`：貼圖直向依實際長度，衣襬有弧度時日、鶴不變形；滾邊與海浪在畫布裡要自己順著 `hem` 的弧線（見曉川衣的 `cut()`）。`knee`：膝上一段跟著大腿走。不要用 `legs` 混兩條骨鏈，一個頂點最多四根骨頭，衣襬會裂成鋸齒。`each: (i) => ({ ignore: ['L_calf', 'R_calf'] })` 逐條骨鏈設定；側片只有最前一條碰小腿，否則後腳前踏時會把後緣推過前緣，整片對折翻出襯裡。
- 成年站姿 `m_idle_lord`：右手負後、左手垂袖在腰側前方；青年 `m_idle`：右手負後、左手屈在腰前。
- `T.boots` 的 `short`：靴尖往回收多少公尺（曉川衣用 0.020，靴子才不會像船）。廣袖流蘇掛在正對骨鏈的袖底，改袖形後要從背面看一次，流蘇不能離袖。
- `nose.bridge`（臉型表）是鼻梁相對底稿的高度，超過約 1.1 側面會變成鷹鉤。
- 後髮外層的 `lod` 是 0.85：再小，成年的高級別會超過 26 萬面的上限（目前 259,581）。
- `lod` 是簡化的容許誤差倍率，越小越細。袖子接縫這種短管不要省略它，預設的 0.5 可能整段被收掉。
- 名字帶 `skirt_side` 的衣服會自動多一個 `skirtcone` 碰撞體，擋住廣袖、飄帶與長髮。
- 負手時掌心要略朝上；完全朝後會讓前臂扭轉超過極限，袖子在肘彎擰成一條。
- 成人的骨數上限是漣月的 243（`tools/test-cast.mjs`）。三角面只算第一級（`geometry.userData.lod[0]`）：低 62,000、中 100,000、高 260,000；漣月是 58,377／84,713／154,793。
- 整圈裙（`M.round`）的骨鏈帶 `lap: 1`：大腿抬起時（坐、跪、盤腿）前半圈搭在腿上，站與走不受影響（springs.js `_lap`）。
- 片段寫 `palms: 1`（目前只有 `dual`）表示兩掌要空出來：`rig.palms` 為真時，手上的東西自己收起。
- `tools/cast.mjs --bg '#d9d2c3'` 換底色。
