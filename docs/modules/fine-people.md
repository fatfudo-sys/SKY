# 場上的精緻人物（49-fine-people.js）

玩家走近有名有姓的人（道侶與重要人物）時，用漣月體系的模型換掉 `46 figKit` 的輕量人偶；走遠再換回來。

| 檔案 | 做什麼 |
|-|-|
| `src/xx/49-fine-people.js` | 登記簿、名額、預先製作、換人、姿勢對照、對話鏡頭、展示、統計 |
| `src/xx/48-figbridge.js` | 認出登記過的人（`REC.fine`）、遠看版改用登記的人偶、換人時照網點退場 |
| `src/xx/51-hero-body.js` 第 9 節 | `HERO.guests`：做一副、畫一副、收一副（與主角共用同一套著色器與繪圖路徑） |
| `src/lianyue/anim/clips_folk.js` | 坐椅、跪、相對而坐、縮身四個姿勢 |
| `src/lianyue/forms/people.js` | 人物本身的資料（`PEOPLE`，見 figures-form.md） |

線上其他玩家、沒有登記的人、主角都不經過這裡。擁有者（鎮民、劇情人物、切磋對手）的欄位只讀不寫。

## 登記一個人

```js
XX.fine.register('lin', {
  name: '林岫', names: ['林岫'],     // 擁有者的 who／name 等於其中之一
  town: 'lian',                      // 或：鎮民代號（同名的另一位阿蓮在青州市集，所以鎮民一律看代號）
  match: (o, town) => …,             // 或：自己判斷
  stand: { form: 'fYouth', … },      // PEOPLE 還沒有這一位時的替代造型
  look: o => …, weapon: { id: 'gujian' }, moves: { idle: 'm_idle_fold' },
  poses: { pour: 'idle' },           // 只改這一位的姿勢對照
  far: { …figKit 的描述… }           // 遠看的人偶：身高、髮色、衣色要和精緻版相同
});
```

`PEOPLE[id]` 有的欄位（`weapon`、`moves`、`poses`、`lookOf(o)`）優先於登記簿。造型預設是 `{ form: 'p_' + id }`。
目前登記：`lin su bai fang lian awu bond bondf`。青梅竹馬的名字是隨機的，用 `XX.bond.name()` 認；人偶外觀含 `woman` 時是女版。

## 誰換、什麼時候換

- 6 公尺內或正在對話 → 精緻版。9 公尺外讓出；有空名額時留到 14 公尺。換上後至少留 4 秒。
- 名額順序：正在對話 → 道侶與隨行 → 最近。

| 畫質 | 同時幾位（對話、室內） | 記憶體留幾位 | 開始準備的距離 | 細緻度 |
|-|-|-|-|-|
| low | 1（2） | 2 | 20 m | low |
| med | 1（2） | 3 | 30 m | low |
| high | 2（3） | 4 | 34 m | low |
| ultra | 3（4） | 5 | 38 m | med |

- 一次只做一位，每幀最多用 `HERO.guests.budget`（3 毫秒）；著色器熱好才算完成。主角要換裝時會讓路，稍後重做。
- 做好之前輕量人偶照常在場。人物在畫面外或鏡頭切換的那一幀直接換；否則用 0.3 秒網點，兩邊用同一張網點互補，不會同時看到兩個身體。
- 位置、朝向、身高直接用人偶那一幀的值；走到一半換上時從相同的步伐接手。
- 超過 6.5 公尺：衣髮每兩幀算一次；在畫面外：每六幀一次。
- 30 秒（low）或 90 秒沒用到、或記憶體滿了，就釋放最久沒用的。
- `XX.fine.cfg.slowMs`（預設 0＝關）：設成毫秒數後，連續 4 秒比它慢就先收掉精緻人物 20 秒（正在說話的除外）。

## 姿勢對照

`XX.fine.names`：figKit 動作編號 → 字；`XX.fine.poses`：字（或 `e.pose`）→ 片段。

```js
XX.fine.poses.guard_low = { c: 'idle', armed: 1 };   // c 片段、at 停在第幾秒、armed 兵器在手、free 不轉頭看主角、loop 重播
XX.fine.names[33] = 'fear';                           // 新的 figKit 編號
```

沒列到的姿勢：有敵意、或名稱含 guard／alert／watch 的用戒備，其餘用站。`fear`、`cower`、`scared` 已對到縮身。
走與跑看實際速度，不看編號，所以不滑步。

**出招**：命中姿勢用 `XX.heroBeat.path` 對準 `e.windDur`，收勢走完 `actDur + recDur`；傷害仍由 70-enemies 結算，時機不變。起手超過 0.55 秒的招，先戒備，最後 0.55 秒才出手。

## 對話

- 攔 `XX.ui.talk(d)` 認出說話的人（`d.name`／`d.id`）。說話時看著主角、眨眼，嘴唇依字數輕輕開合。
- 開著對話時遊戲時間是停的；有對話鏡頭時主角與對方仍照真實時間呼吸（`HERO.guests.awake`）。
- 對話鏡頭：越過主角的肩看對方，兩人都在畫面裡，對話框在下方。對方還沒做好時鏡頭退到半身。室內維持原本的剖面鏡頭。`XX.fine.cfg.talkCam = false` 可關。
- 雙修（`daolvDual`）再問一次 `XX.romance.ok`，通過才讓兩人盤坐相對。

## 展示與統計

- 網址 `#person=lin`，可加 `&pose=sit&dist=2.4&yaw=.5&tod=21&at=x,z`；或 `XX.fine.stage('lin', { dist: 2 })`，`XX.fine.stage(null)` 結束。
- `XX.fine.stats()`：在場、已做好、三角形、繪製次數、製作毫秒與幀數、記憶體、每幀 CPU。
- `XX.fine.off()` 全部收掉。
