# 魔宗的人（幽冥血魔殿・青州分壇）

`src/xx/99-rz-mz-a0-kit.js` 零件、`a1-pose.js` 動作、`a2-bodies.js` 人物表、`a3-foes.js` 當敵手。
全部畫在 mobKit（`mats`）上，不用貼圖檔；放人在 `99-rz-mz-c1-posts.js`（見 `demon.md`「住在裡面的人」）。測試：`node tools/test-mzfolk.mjs --patience 5`。

看人：網址加 `#mzcast`（全員站一排，不動手）、`#mzcast=mz_seal,mz_guard`、`#mzfight=mz_seal,mz_novice`（真的打）。

## 種類

| 種類 | 名字 | 身子 | 打法 |
|---|---|---|---|
| `mz_novice` | 血衣教眾 | 8（男 5 女 3；彎刀、長槍、雙刃、鐮、狼牙棒） | 劈、刺、衝、撒灰；15 公尺內的一夥倒了一半，剩下的跑 5.5 秒，一輩子一次 |
| `mz_blade` | 血刀手 | 2 | 札甲；橫斬、直劈（長條）、旋身 |
| `mz_lantern` | 提燈執事 | 2 | 鉤桿刺、潑燈油；敵人在 3.5 公尺外時舉燈 2.8 秒，舉滿叫來 3 個教眾（只一次；一下打掉一成血就斷） |
| `mz_banner` | 執幡弟子 | 2 | 桿掃、陰風、頓幡；10 公尺內同伴攻擊 ×1.25，倒了就沒有 |
| `mz_seal` | 血符師 | 2 | 保持 10–14 公尺；三道血符先後落下、飛符、貼身推開；被貼到 3.4 公尺內多挨三成 |
| `mz_guard` | 殿前血衛（菁英） | 1 | 盾擋正面 62° 內（只吃 .22）；出手與收招時不擋；背後 ×1.35；盾擊、橫斬、直劈、推進 |
| `mz_shadow` `mz_keeper` `mz_refiner` | 影衛、飼獸使、煉血師 | 各 1 | 後面樓層用，已可生成 |
| `qz_blood_cultist` | 血衣執事（舊編號，改名） | 2 | 數值不動，多一道血箭 |

數值以 `F.types` 為準。預警：小招 ≥ .6 秒，重招 ≥ .9 秒。地上的圈是淡金白的亮線，在紅光與黑石地上都看得清楚。

輪流出手：同一個人面前最多 `F.tune.turn` = 3 個同時蓄招（菁英不受限），載入後 `F.takeTurns` 套到所有 `mz` 種類的 `when` 上；之後才登記的種類要自己叫一次。

`T.human = true`（70-enemies）：名字不加「幼年」「妖王」與詞綴（三階以上加「精銳」）、體型只在 .97–1.06 之間、`e.yao = false`、不掉妖核（99-yaohe）。掉 `mzToken` 血魔鐵令。
`T.drive(e, dt, foe, kb)`：追人時每幀先問它，回傳 true 就由它走這一步（潰逃用）。`e.rageK`：`e.enrage` 期間的倍率，沒有就是 1.2。

## 給放人的模組

```js
const F = XX.mz.folk;
ES.zonePop.mz_gate = { cap: 6, mix: [['mz_novice', 4], ['mz_lantern', 1], ['mz_banner', 1]], maxOf: { mz_lantern: 1, mz_banner: 1 }, … };  // 種類名直接用
F.spawn('mz_guard', x, z, { p: 38, yaw, zone })      // 同 ES.spawn
F.dress(e, i)       // 指定第 i 副身子；不叫它就輪流上
F.count()           // 場上活著的魔宗人（含燈召來的）；上限 F.tune.cap = 40，超過時燈不再叫人——放人的模組自己也要看這個數
F.warm(kinds?)      // 排進背景烘製；走到離分壇 420 公尺（低畫質 260）會自動排外圍那幾種
F.cast[kind]        // 身子的 model 名；F.bodies[model] = { P, style, scale, make }
```

- 站著不動的人（看不得、打不得的群眾）不要用這些種類：群眾走另外的低面數做法。
- 巡邏：改 `e.hx/e.hz`（家）或讓它在 `idle`/`wander` 走；`e.passive = true` 不理玩家。站、走的動作由速度自動決定，不用另外叫。
- 聯機：生成時挑的身子寫在 `e.body`，93-netmob 以 `bd` 送出，兩邊看見同一個人。只有主持者會叫人、會逃。

## 做妖獸的人怎麼登記

不要改這幾個檔，另開 `99-rz-mz-b*-*.js`：

1. 身子：`XX.mobKit.register(名, { mats 或毛皮照 mobkit.md, lazy: true, … })`，或沿用現成的（greywolf、leafwisp、bonepuppet、turtle）。
2. 種類：`ES.types.mz_xxx = { id, name, …, mz: true, mzBeast: true, model }`。`mz` 讓它算進四十人上限、也吃幡的加成；`mzBeast` 讓飼獸使驅得動（`goad`）。**不要**設 `human`，妖獸照樣掉妖核、有詞綴。每招要有 `act` 與 `w8`（見 a3 登記那一行）；一種最多 8 招。
3. 幾副身子輪流：`XX.mz.folk.cast.mz_xxx = [名1, 名2]`，換身、聯機、預烘都會跟著走。
4. 預先烘製：把種類名加進 `XX.mz.folk.outer`（要在走近之前，也就是載入時就加）。

## 身子怎麼組

`def(種類, 名, { P, style, scale, make })`。`P`：`sex`、`face`（99-qz-0a 的臉 m m2 m3 m4 o f f2 f3 of；同一類有兩三張，照 `seed` 挑，見 a0 的 `KIN`）、`fierce` 兇相 0–1（不寫就由眼的開合決定）、`skin`、`sh` 肩寬、`wd` 腰身、`skirt` 裙長、`long`（三節裙）、`seed`、`dual`、`shield`、`old`、`grey`、`stub`、`scar`、`mark`（1 朱印、2 發光）、`eye`、`tip`（兵器要離地的點，沿柄的公尺數）。
`make` 裡先 `H.bones`，再一件一件加；每件都是 generator，用 `yield*`。

- 貼在布上的東西一律走 `H.band`（面 + 路徑 + 寬度），不會穿、不會浮。
- 布的花樣值 t ≥ .35 會破洞、近 1 是撕裂的下襬：實心的地方 t < .34。
- 青銅（`bronze`）會長綠鏽，人身上的銅件用 `M.bronze()`（舊金）。
- 皮膚、眼、唇、會亮的小東西用材質 54 `flesh`（73-mob-materials）：第二色由 t 混，`em` 發光但保留顏色。

- `tris` 只管手和靴（體積場）；衣物是片，`b.far2 = true` 讓 `surf` 多做一級遠景。`onCall`：不在背景自動烘，要靠 `F.warm`（走近分壇自動排）或有人生成。
- 一個人三級大約 16k / 4k / 1.5k 三角（血衛 30k / 7k / 2k）。低畫質四十人在眼前約 7 萬三角、18 次繪製。
- mobKit 一格畫面最多 64 隻，包括路上的野獸：魔宗的人加妖獸不要超過 40。

## 動作怎麼寫

`F.styles[style]`：`i` 站、`a` 戒備、`r` 跑、`k[招式 anim]` = [蓄, 途中, 出]。寫的是「手在哪、兵器指哪」（站直時的公尺座標，跟著胸口轉），手臂由兩節 IK 解。
胸口轉了 θ，要兵器指正前方，方向就得寫 (sin θ, …, cos θ)。`g` = 左手握在桿上離右手多遠；離左肩超過 .5 公尺就搆不到。
招式的進度只看 `A.pull / A.hit`，改姿勢不會改預警時間。燈、幡、流蘇用 `F.ik.plumb`，不管人怎麼動都直垂。

血獒、頭獒、赤鱗貙、血鬃彘，飼獸使帶獸、獸欄坪開欄：見 `docs/modules/demon-beasts.md`。
