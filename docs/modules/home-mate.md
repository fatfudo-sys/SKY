# 道侶同住（XX.home.mate）

結為道侶後，可以請對方搬來洞府（黃階起）。白天做自己的事，會迎門、送行、說話、一起吃飯；人在家裡時，外面原來的位子就空著，不會同時在兩處。

| 檔案 | 內容 |
|---|---|
| `src/lianyue/anim/clips_home.js` | 精緻人物的居家動作：h_tea、h_book、h_bookx（盤坐）、h_books（站）、h_eat、h_write、h_qin、h_qinx、h_water、h_feed、h_pet、h_moon、h_moonf、h_sweep、h_hand（手按肩）、h_trim |
| `99-rw-mate-1-rules.js` | 誰能住、搬來、請回去、被別處需要時讓出、存檔 `mod.mate` |
| `99-rw-mate-2-body.js` | 人在家裡：道具、姿勢、每小時做什麼、走路、坐下、睡覺 |
| `99-rw-mate-3-lines.js` | 對話 `TALK`、紙條 `SAY`、條件 `COND` |
| `99-rw-mate-4-with.js` | 迎門、送行、說話的選項、小東西、一起吃飯喝茶看月 |

## 規則

- **人選**照 `XX.daolv`：同時只有一位道侶（林岫、蘇清荷、白芷、方遠、阿蓮、阿武、青梅竹馬）。趙小安、雲裳、慕容凌霄不在名單。主角是孩子的樣子時全部關閉。
- **住**：道侶對話裡多一個選項，請他搬來／請他回宗門（或鎮上）。和離後自動搬走。
- **不分身**：住在家裡時 `XX.lovers.home(名字)` 為真，劇情人物、切磋、青梅竹馬、鎮上人物的檔案都看它來藏外面的身體。晚上七點到早上六點半外面都不在；任務、劇情、切磋、一起行動要用到人時（`MT.needed()`），家裡就不出現。會客亭也不會再請同一個人。
- **讓開**：佈置模式、過場、升階搬家、看火候、鬧妖時不出現，結束後接著做事。
- **幫忙的上限**：每個遊戲日替你澆最多四塊田（`HELP`）。不收、不種、不拿任何東西。
- **小東西**：每個遊戲日最多一樣，回家時約一半的機會，都是低階的茶、藥、饅頭、木料。
- **一起吃飯**：每個遊戲日一次，算一件同心事，氣血內力回滿。桌邊要有兩張椅子，沒有就並肩站著。喝茶、看月不限次數，沒有數值。
- 親暱止於牽手、按肩、靠著坐。睡覺時床帳放下，看不到人。

## API

```js
const MT = XX.home.mate;
MT.id(); MT.name(); MT.living(); MT.canInvite(); MT.invite(); MT.sendOff(); MT.needed();
MT.act                         // 家裡的那個人（沒有就 null）：what 正在做什麼、x、z、st
MT.go('tea', true)             // 去做某件事；true＝直接到位。cook tea eat read write crops water beast hens flower sweep train qin calm moon porch sleep
MT.bubble(字); MT.come(字, { pose, t, then }); MT.hold(開關)
MT.begin('meal' | 'tea' | 'moon'); MT.end(); MT.scene
MT.TALK.su.push(['rain&crops', '「……」', 2])      // 條件用 & 連、! 相反；{crop} {beast} {T} 會換掉
MT.SAY.su.hi                   // 用 | 分開的短句
```

事件：`mateMove(id, 住進來了嗎)`、`mateMeal(id)`、`homeFeast(幾位客人)`。

`o.fpose`：人物物件上的精緻模型專用姿勢名（49-fine-people.js 的 `XX.fine.poses`）；`o.pose` 仍給遠處的簡單模型用。

## 天階與鏡頭

- 天階院子裡固定的好位子寫在 `MT.NOOK`（座標見 home-heaven.md）：憑欄、看田、花臺、演武坪、白沙庭；六成機會用這裡，走不到或有人就照平常找。固定的石棋桌、石凳、琴臺沒有物品代號，由 `MT.it(o)` 認出來；琴臺前第一次彈琴時會擺一張石凳。
- 兩個人的場面用 `HERO.pin = [x, z, y, yaw]` 定住主角（椅子的碰撞不會把人推開），散場一定要清掉；`IN.cutaway` 散場時還原成 `undefined`（`null` 是「屋頂全部蓋上」）。
- 看月亮先在附近找空地，再挑一個沒有欄杆、石頭擋在前面的方向；直的手機畫面會退遠、斜一點看。
- 住處總覽「今天的院子」有他（她）的一張卡（`99-rw-mate-4-with.js` 往 `H.today` 加）：現在在做什麼、情誼、今天一起吃過飯沒有，也可以從那裡開始一起吃飯、喝茶、看月。
- 測試：`node tools/test-mate.mjs --file 建好的檔`。
