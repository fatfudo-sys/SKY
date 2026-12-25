# npcreact：附近有妖物時，凡人走避、修仙者擺出守勢

姿勢與畫法見 `npcreact-pose.md`；這裡是行為。

## 行為（99-zq-react-1-core.js、99-zq-react-3-people.js）

純本機畫面：不寫存檔、不送網路、不傷人，也不改人物擁有者自己的 x、y、z、yaw。接手一個人＝把 `rx` 掛在擁有者身上，放手＝設回 null。

| 檔案 | 內容 |
|---|---|
| `99-zq-react-1-core.js` | `XX.react`：分類、威脅表、地面判斷、選逃跑方向、狀態、叫聲、每幀節流 |
| `99-zq-react-3-people.js` | 五種人物的接法 `adapters.fig / crowd / town / townUp / life`；`R.gather` 抄主角附近的人 |
| `tools/test-react.mjs` | 自動測試；`--only names,sect,hunter,town,road,city,calm,talk,leave,cost`，`--eval 檔案` 跑自己的片段 |

### 誰算什麼
`R.classify(p)`：先看 `R.over`（人名 → `mortal`／`martial`／`cultivator`，用 `R.set(名字, 類別)` 改），再看人物譜的境界（煉氣以上是修仙者；後天、先天要帶兵器才算練武），再看職務與稱號，其餘都是凡人。`martial`（守卒、鏢師、捕頭）和修仙者一樣擺守勢。

### 威脅
`R.foe(e)`：活著、會打人的敵人。野兔等 `mundane`、木人樁 `dummy`、`passive`、對練 `rival`、認輸 `yielded`、同伴與馴服的都不算。範圍 14 公尺（沒醒的 12），首領 30（沒醒的 24），高低差五公尺內；隔著牆看不見，除非七公尺內已經在打。

### 狀態
- 凡人：`notice` 驚（頭上「！」，有時喊一句）→ `flee` 跑 → `hide` 伏低，靜了 2.2 秒後探頭 → 6–10 秒無事 → `relax` → `return` 走回去。
- 選方向：反方向附近十個角度各試走一段，離妖物遠、走得遠、看不見妖物、在安全區、靠近守衛或修仙者的優先；孩子先找大人。每一步都查地面、水、牆、樹、碰撞體與主角。
- `stay`（掌櫃、有差事的人、此刻任務要找的人）只退兩步以內（`duck`），一直構得著；`fixed`（坐著、洗衣、船上）原地抱頭。
- 走路的人回到路上附近安全的一段；結伴的人等到齊才一起放手。
- 修仙者與練武的人：`notice` → `guard`，面向妖物；六公尺內有凡人時往中間跨一步；妖物不見四秒後收勢。不出手。

### 讓路
正在說話（`tk`、對話一開 `talkWatch` 立刻放手）、劇情帶著走的人（`XX.saga.fight / run`）、同伴、靈獸、對手、室內、聯機替身都不接手。跑離攤位時設 `rxAway`，`50-player.js` 暫時不提示攀談。選單與暫停時不動。

### 花費
沒有敵人時每幀一個判斷。有敵人時：威脅表 4 Hz、名單 2 Hz、每人約 4 Hz 輪流；選方向每幀最多 `cfg.budget` 次試走；同時反應的人上限 `cfg.max`（低畫質 `maxLow`）。樹與碰撞體用自己的附近清單（`XX.collide` 每次走遍全部碰撞體）。`R.stats` 有即時數字。
