# 載入畫面（`src/engine.html`：`#loading`、`XX_LOAD`、`setLoad`、`warmWait`）

目的：第一次開啟或更新後，顯示卡要編譯著色器，可能要幾分鐘，數字也可能停很久。畫面必須讓人看得出不是當機。

## 結構

- 樣式在 `<head>`，標記是 `<body>` 的第二個元素，緊接一小段行內程式 `XX_LOAD`：都在大程式之前，所以先畫出來。它用和 `00-core-early.js` 相同的 `#dev` 判斷先加上 `xx-game`，第一眼就是正確配色。
- **會動的東西只用 `transform` / `opacity` 的 CSS 動畫**（合成器執行）：靈陣、劍、光暈、靈氣點、霧、進度條流光。主執行緒卡住時照樣動。不要改成 JS 計時器、`width`、`background-position` 或 SVG 內部動畫。
- 主執行緒卡住時仍會自己前進的「文字」也是 CSS：
  - 已等候時間：四條數字帶用 `steps()` 位移（里程表），`--t0` 補上頁面開啟到此刻的時間。
  - 提示：8 句疊在一起，各延遲 6 秒，48 秒一輪。增減句數要同時改 `ldTip` 的百分比與 48s。
  - 「這一步比較久是正常的」：`#lslow` 的動畫延遲 45 秒；進度有變就換另一個動畫名稱（`a`／`b`），等於重新計時。
  - 說明句 `#lnote` 2.5 秒後出現。
- `prefers-reduced-motion`：只留光暈與進度條的透明度起伏、文字淡入和計時。
- 顏色只用 `--li --ls --lg --lg2 --lh --lt --lm --lw` 八個變數；主題（`th-island`、`th-tamsui`、`xx-game`、深色）只換變數。

## `XX_LOAD`

| 成員 | 用途 |
|-|-|
| `at(stage, f, msg)` | 階段 0–3（讀取檔案／佈置山河／凝聚靈氣／喚醒眾生），`f` 是該階段完成比例。階段與百分比都只會前進 |
| `programs(keys, gpu)` | 由 `warmWait` 呼叫：這次要編譯的全部著色器原始碼＋顯示卡名稱的雜湊。和上次相同＝瀏覽器多半有快取；不同＝有更新，說明句跟著改 |
| `done()` | 淡出後 `display:none`（動畫全部結束），並記下花費時間 |
| `fail(msg)` | 停下動畫，顯示原因與「重新載入」；`#err` 疊在上面，但高度受限，不會蓋住原因與按鈕（矮的橫向畫面收起靈陣） |
| `read`、`booted` | 全部檔案已讀完；主程式已開始。讀完還沒開始＝檔案不完整或語法錯誤，直接顯示失敗 |

- 引擎與模組用 `setLoad(p, msg)`：`p<.75` 是佈置山河，`.75–1` 是凝聚靈氣，`1` 是喚醒眾生（訊息裡的「n / m」當作比例）。
- 一段很長的同步工作之前先 `await shown()`，讓剛寫的文字真的畫出來。`done()` 之前有一步「推開山門」（94%）：遊戲的第一格可能要畫好幾秒，所以不先寫到 100%。
- `localStorage['yunmeng.loadtime'] = {k 雜湊, s 秒, n 1=那次是第一次準備}`；載入時分頁曾在背景就不記。只說「上次約 N 秒」，不預測剩餘時間。
- 第四階段的最後有一步「喚醒漣月」：等主角的程式解開、部件排好（`window.XX_heroBoot`，見 `lianyue.md` 第 4 節）。失敗只記 `XX.errors`，照樣進標題。
- `webglcontextlost`：加上 `halt` 停住動畫，畫面由 `84-ctxlost.js` 接手。

## 載入順序上的兩點

- `allRead()`：`DOMContentLoaded` 之後就算模組都讀完。`buildWorld` 在呼叫 `XX_roadField` / `XX_scatter` / `XX_mask` 前會等它；以前網路很慢時可能搶在模組之前跑。
- **模組載入時可以放心問地高**：高度表 `H` 由 `buildWorld` 分段填，模組同時還在讀。沒填到的格是 `NaN`，`hBase` 會當場算（`hEarly`）。以前讀到的是 0，網路或電腦快的人，天階洞府與宗門幾道門會掉到谷底。
- 分頁在背景時沒有 `requestAnimationFrame`；`nextFrame` 最多等 1 秒就繼續，載入不會停住。

## 限制

動畫不怕主執行緒忙，但**怕顯示卡行程被卡住**：瀏覽器合成畫面也要用它。`warmWait` 只問 `COMPLETION_STATUS_KHR`，就是為了不卡住它；沒有 `KHR_parallel_shader_compile` 的瀏覽器在編譯時仍可能停格。
