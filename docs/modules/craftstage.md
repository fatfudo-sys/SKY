# 煉丹、煉器的 3D 舞台 `XX.craftStage`

只演出、不碰規則：畫面先用 `XX.craft.make` 結算，再把結果交給 `play()`。舞台有自己的 WebGL2 畫布，開著時 `XX.worldOff = true`，世界停畫；關掉時整個繪圖環境釋放。要不要暫停遊戲時間由畫面決定（`XX.paused`）。

| 檔案 | 內容 |
|---|---|
| `92-s0-stage-geo.js` | 造型工具：車削、管、倒角、雕塑（隱式曲面） |
| `92-s1-stage-tex.js` | 17 層刻紋與雜訊，執行時畫出 |
| `92-s2-stage-gl.js` | 畫法：影、實體、火煙、丹、靈龍、景深、泛光；著色器守則同 `perf.md` |
| `92-s3-stage-room.js` | 材料表、共用零件（龍頭、獸面、雲卷）、丹房與煉器坊 |
| `92-s4-stage-furnace.js` | 五座丹爐 |
| `92-s5-stage-forge.js` | 五座煉器爐、各類坯料、鉗 |
| `92-s6-stage.js` | 開關、鏡頭、火焰、演出、`XX.craftStage` |

## API

```js
const C = XX.craftStage;
await C.open('pill' | 'forge', { host, rect, furnaceLv, fireLv, grade, z })   // 傳回 false＝裝置開不了，畫面請改用平面圖
await C.set({ furnaceLv, fireLv, grade, focus, rect })                        // focus：'fire' | 'belly' | null
await C.play(result | [result, …], { fast, speed, mats, color, cat, icon })   // speed：幾倍快（爐級與靈火縮短的時間）； 最多十件；成品停住時完成
C.skip()      // 演到一半：直接看成品；成品已出：結束等待
C.idle()      // 收掉成品，回到平時的爐火
C.close()
C.anchors()   // 爐上各點在 host 裡的 CSS 像素：belly lid top result／anvil hearth basin；r＝該處一公尺幾像素
C.on(f)       // f(名稱, 值)，傳回取消函式
C.isOpen()  C.kind  C.ready  C.playing  C.stats()
```

- 畫布鋪滿 `host`（預設整頁，`position: absolute` 插在最前面，不收點擊）。`rect` 是爐子該待的框 `{ x, y, w, h }`、元素、或回傳它們的函式；背景照樣鋪滿，版面一變下一刻就跟上。
- `mats`：材料 id 或畫布，最多八件，一件件飛進爐裡。
- 結果看 `success`、`lines` 0–3、`perfect`。丹色依 `color`（結果各自的或整批的），沒有就用 `grade` 的品色。煉器的成品圖取 `outId`（`XX.gearIcons`），坯料形狀取 `cat` 或 `recipeId` 裡的類別。
- 舞台還在重建時呼叫 `play` 會等它好；關掉後完成並帶 `{ closed: true }`，沒開過帶 `{ none: true }`。
- 事件（給音效與文字）：`open close furnace start lid in shut heat press hammer crack quench burst show skip lost`。`burst`、`show` 的值是這批最好的結局：−1 廢、0–3 紋、4 完美；`hammer` 的值是第幾錘。

| 演出 | 一般 | fast |
|---|---|---|
| 煉丹：開蓋、投料、文火、武火、收火、開爐 | 7.4 秒 | 2.25 秒 |
| 煉器：投料、鼓風、六錘、淬火、升起 | 9.2 秒 | 2.55 秒（兩錘） |

## 看圖

`index.html#craftstage=pill`、`#craftstage=forge`，可加 `&lv=1–5&fire=1–10&end=waste|0|1|2|3|perfect`；進遊戲後自動打開，下方有按鈕換爐、換火、看各種結局。

## 份量

| 畫質 | 模型三角形（最重的一座） | 解析度上限 | 顯存估計 |
|---|---|---|---|
| 低 | 5.7 萬（九龍），其餘 2–5.3 萬 | 1.0 倍、100 萬像素 | 約 25 MB |
| 中 | 12 萬 | 1.25 倍、210 萬 | 約 60–70 MB |
| 高 | 23.8 萬 | 1.75 倍、360 萬 | 約 100 MB（1280×720） |

每幀 18–24 次繪製（十件一批 33 次）。會動的爐蓋與坯料那幾幀要重畫一次影子，三角形約多一倍。跟不上時解析度一階階降到一半，順了再升。模型分段建立，每段約 9 毫秒。
