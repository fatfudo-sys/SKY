# 遇妖反應的動作（`src/xx/99-zq-react-2-pose.js`）

總覽見 `react.md`。行為（誰、何時、往哪跑）在 `99-zq-react-1-core.js`，人物接線在 `99-zq-react-3-people.js`；這份只講動作。兩套人物（`46-figures.js` 的 figKit、`99-qz` 的 qzLife 實例化人群）都吃同一個反應物件：

`rx = {x, y, z, yaw, head, pose, senior, glow}`：世界座標、面向、頭相對身體的轉角、姿勢名；`senior` 不給時由外貌判斷；`glow` 可不給。掛在人物上就接手，設回 null 就淡出還給原主。

| 姿勢 | figKit 編號 | 內容 |
|---|---|---|
| `startle` | 33 | 猛然後仰退半步，兩掌擋在臉前／一臂遮臉／掩口，0.55 秒（`poseStartleT`） |
| `panic` | 34 | 前傾狂奔，雙手高舉亂揮；約六成的人不時回頭。老人一手前探、步幅短；挑擔、推車的人只低身快走 |
| `huddle` `peek` | 35、36 | 抱頭蹲下發抖；抬臉左右張望。戴笠的人護耳，不穿過帽簷；卸不下擔子的人原地縮身；坐著的人伏在膝上 |
| `relax` | 42 | 按心口，有人抹汗，2.4 秒（`poseRelaxT`） |
| `guard` | 37 刃與長兵、38 推掌或捏訣、39 長者一掌清光、40 半露劍鋒 | figKit 依兵器與 `senior` 自選；qzLife：軍士持槍，其他人推掌 |
| `idle` `walk` `run` | 0、1、19 | 原來的動作 |

41 是拔劍前握柄的過渡，不要從外面指定。

## 接口（`XX.react`）
- `poseFig(rx, R, sp, now, f)`：figKit 人物，每幀在擺姿勢前呼叫；`sp` 是送進繪製的那一份狀態，`R` 是放暫存的物件（`R.rxs`；不再反應時設 null）。
- `poseLife(a, rx, now, dt)`、`poseRow(a, ra, rb, bl, now)`：qzLife 的 `move()`、`record()` 呼叫。
- `poseSpeed(a)` 建議奔跑速度；`poseFixed(a)` 為真的人（坐著、撐船、垂釣、洗衣）只能原地反應。
- 看樣：`poseShow(['farmer','@man,sect,sword|名字|1|s'], 'panic', x, y, z, {gap, yaw, line})`，`@` 開頭是 figKit 造型；之後逐幀 `poseShowStep(dt[, 姿勢])`（`'off'` 還給原主），`poseHide()` 收掉。

- `poseDisc(id, x, y, z, yaw)`：在世界座標畫一面掌前清光（每幀呼叫；停止呼叫就淡出）。figKit 的 `poseGlow` 與精緻模型（49-fine-people.js）共用；精緻模型的姿勢見 fine-people.md「遇妖」。

## 規則
- 步相依走過的距離推進，任何速度都不滑步。改步幅改 `strideF`（figKit）與 `make()` 的 `stride`（qzLife）。
- 淡入淡出：figKit 用 `BLEND`（驚 .13、逃 .22、其餘 .26、鬆 .35 秒），qzLife 用 `BL`（.11、.18、.30、.25）。
- 個人差異（哪隻手、哪一式、回不回頭）由人物種子決定，同一人每次相同。
- 共用的手部目標在檔頭 `startleHand`、`panicHand`、`huddleHand`、`peekHand`；改一處兩套都變。
- qzLife 片段佔動作表的列數（`XX.qzLife.motion.rows()`）；貼圖高度上限 4096 的裝置裝不下更多，加片段前先看這個數。手上有東西的組只烘一種驚、一種逃；護耳版只烘給真的有笠的組。
- 清光最多同時六面，一次兩個三角形，沒有人用時不畫。
