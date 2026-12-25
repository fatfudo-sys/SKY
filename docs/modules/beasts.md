# 靈獸的身體（beasts）

`XX.beasts` 給十四隻家裡與隨行的靈獸一具會動的身體：八隻新的、六隻青州舊獸的家居尺寸。這裡只管**長相與動作**；等級、心情、工作、找路、跟隨由系統那邊決定。
用的是遊戲原有的生物引擎（[mobkit.md](mobkit.md)），不是敵人：不會被打、不佔碰撞、不出名牌。室內、室外同一套。

## 用法

```js
const b = XX.beasts.create('beast_cloud_hare', 'young', { x, y, z, yaw, seed: 3 });   // 世界座標，y 是腳下的地面；馬上出現在畫面上
b.x = …; b.z = …; b.y = …; b.yaw = …;      // 位置由呼叫的人每幀改；走、跑的腳步照實際移動速度自己配，不會滑步
b.set('idle');                              // 換動作（下表）；重複設同一個不會重來
b.tick(dt);                                 // 每幀一次，在改完位置之後
b.dispose();                                // 拿走
```

| | |
|---|---|
| `create(kind, stage, opt)` | `stage`：`'young'` 幼獸、`'grown'` 成獸、`'spirit'` 靈變。`opt`：`x y z yaw`、`seed`（同種的花色、步調略有不同）、`look`（靈變二選一：`'a'` 花紋、`'b'` 光色，預設 `'a'`）、`scale`（預設 1）、`indoor`（預設自動：人在室內就是 `true`；家裡的鏡頭遠，小的獸在家放大 1.38 倍、中的 1.22、鹿 1.28、鶴 1.12，`b.r`、`b.h` 已經算進去，`info()` 是原尺寸） |
| `b.set(action, o)` | `o.dur` 秒數，時間到自動回到前一個常態動作（idle、sit、sleep、follow…）；`o.at: {x, y, z}` 看著、對著哪裡（碗、田、人的手）；`o.on: name => {}` 動作裡的時刻（見「時刻」） |
| `b.setStage(stage, look)` | 長大、靈變；身體直接換，光由系統那邊演 |
| `b.look(p)` | 平常看哪裡：`{x, y, z}` 或 `null`（自己看主角） |
| `b.mood` | 0..1，預設 .5：耳朵、尾巴、眼睛睜多大、走路輕不輕快 |
| `b.sleepy` | 0..1：眼皮、低頭 |
| `b.ready` | 身體做好了沒（第一次用到某種獸，要在背景做零點幾秒；之前不畫） |
| `b.hide` | `true` 不畫 |
| `b.head()` | 頭頂的世界座標 `{x, y, z}`（放心情小圖、名字） |
| `b.hand()` | 摸得到的地方（主角伸手的目標） |
| `b.action`、`b.busy` | 現在的動作；一次性動作還沒做完時 `busy` 為真 |
| `XX.beasts.info(kind)` | `{ id, name, el, r, h, len, walk, run, fly, works, food }`：半徑、高、身長（公尺，成獸）、建議走路與跑步速度（公尺／秒）、會不會飛、工作動作的名字 |
| `XX.beasts.kinds` | 十四個代號，照計畫書的順序 |
| `XX.beasts.want(kind)` | 先在背景把身體做好（進門前叫） |
| `XX.beasts.snap(kind, stage, size, opt)` | 靈獸冊用的小圖，回傳 `canvas`；還沒做好回傳 `null` |

## 代號

`beast_cloud_hare` 雲絨兔、`beast_dew_frog` 露背蛙、`beast_loam_pig` 夯土豚、`beast_coal_tanuki` 炭尾貍、`beast_bronze_duck` 銅喙鴨、`beast_bell_deer` 鈴角鹿、`beast_cloud_crane` 寄雲鶴、`beast_wick_moth` 燈心蛾；
舊的六隻沿用原代號：`beast_qingluan` 青鸞幼雛、`beast_rock_ape` 玄鐵礦猿、`beast_flame_fox` 赤炎火狐、`beast_jade_turtle` 玄水靈龜、`beast_tide_jiao` 歸墟潮蛟、`beast_thunder_qilin` 紫霄幼麟。

## 動作

| 動作 | 樣子 | 種類 |
|---|---|---|
| `idle` | 站著；自己會東張西望、抖耳朵、理毛 | 常態 |
| `sit` | 坐下、趴下（主角打坐時陪在旁邊） | 常態 |
| `sleep` | 找好姿勢睡，呼吸起伏 | 常態 |
| `sleepy` | 打瞌睡：點頭、眨眼、打呵欠 | 常態 |
| `work` | 牠的工作（拔草、噴水、拱土、掌火、啄蟲、尋草、銜信、點燈…） | 常態，做到換掉為止 |
| `eat` | 低頭吃 `at` 的東西 | 一次，預設 4 秒 |
| `pet` | 被摸：瞇眼、往手上蹭 | 一次，預設 3 秒 |
| `happy` | 高興：蹦、轉圈、拍翅 | 一次，預設 2.2 秒 |
| `play` | 自己玩：撲、追尾巴、打滾 | 一次，預設 5 秒 |

走路不用設動作：`idle` 時位置在動就會走、跑、跳、飛。

### 時刻（`o.on`）

`'hit'`：工作的著力點（水落下、鼻子拱進土、嘴啄到、火吹出去）；`'bite'`：吃到一口；`'end'`：一次性動作做完。
