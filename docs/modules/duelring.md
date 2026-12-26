# 比試卷幕（`src/xx/97-a-duelring-*.js`）

比試一開始，六根木軸從地上立起，水墨長卷沿著一圈展開，把對戰的人和外界隔開；比完捲回去，化成墨煙。

| 檔案 | 內容 |
| --- | --- |
| `97-a-duelring-1-paint.js` | 五卷畫（程式畫的，沒有圖檔）與它們的資料 `DR.moods` |
| `97-a-duelring-2-gl.js` | 一個網格（六段絹、六根軸、六個卷筒、地上的影），三支著色器 |
| `97-a-duelring-3-core.js` | 什麼時候張、張多大、裡外怎麼隔開、什麼時候收、聲音 |

## 介面

```
XX.duelRing.on                    張著（擋人、隔離）的時候是 true；收卷的動畫期間已經是 false
XX.duelRing.center {x,y,z}  .r  .h  .mood
XX.duelRing.open({x,z,y,r,h,mood,team,rivals,face,fixed})   手動張開；一般比試不用叫
XX.duelRing.close('win'|'lose'|'end'|'now')                 'now' 是立刻拿掉、沒有動畫
XX.duelRing.inside(x,z,margin)    在圈裡嗎
XX.duelRing.bars(e)               這一位和這場比試不相干嗎（打不到、鎖不到、不掛名字）
XX.duelRing.stops(p,step)         飛行物這一幀有沒有碰到卷幕
XX.duelRing.shove(agent)          把街上的行人挪到圈外（X、Z）
XX.duelRing.state()               除錯用
事件：duelRingOpen、duelRingClose(reason)
```

`cfg`：`on` 總開關；`h` 高 5；`field` 10.5、`many` 11.5（多名對手）、`team` 12.5（有同伴）、`min` 7；`ring` 比武台外加 1.95；`land` 8；`dojo`、`dojoH` 6.05、3.4；`wall` 人離絹的距離；`fade` 鏡頭那一側要不要化開；`glow` 夜裡透出的燈光；`paintMs` 每幀畫多久；`tRise tOpen tBloom tClose` 時間。

## 誰有、誰沒有

核心每幀看 `XX.route.life.duelNow()`：有比試就張，沒了就收。每場比試可帶 `curtain`：`{team, mood, r, h}`，或 `false` 表示不要。

| 場合 | 卷幕 |
| --- | --- |
| 比武台 | 山月，以台心為圓心，罩在出界線之外；出界的規矩照舊 |
| 武館 | 竹心，半徑 6.05、高 3.4：練武場只有 13 m 深又有廊簷，所以比 7 m 小 |
| 天梯平台 | 半徑 8；平台靠著山壁，卷幕有一部分會沒入山壁 |
| 劇情、同門切磋、江湖對手 | 依對手的五行選畫；青州用丹山。帶同伴的關卡把同伴也圍進來 |
| 心魔劫、黑衣人 | 止心（墨夜） |
| 問道塔、祕境、試煉 | 沒有：那裡本來就是封閉的場地，再圍一圈只會擋住視線 |

野外的位置會先檢查 24 段圓周有沒有穿過房屋、圍牆或斷崖，再試著挪 2、4 m，最後才縮小到 7 m。巷子很窄時仍可能切到屋簷。

## 規矩

- 主角與對手出不去：走、衝刺、擊退、御劍都一樣，撞到的地方起一圈波。
- 外面的人與妖物慢慢讓到圈外，比完走回原位；妖物看不見圈裡的人，圈外的飛行物碰到絹就停。
- 比試中沒有交談、採集的提示，也不顯示外面的人名與驚嘆號。
- 靈寵留在圈裡，靠邊看。
- 倒下、傳送、回標題、進屋：立刻拿掉。
- 鏡頭在圈外時，擋在鏡頭和主角之間的那一段像墨一樣化開，只留地上一道邊；對面那側永遠完整。

## 加一卷新畫

在 `DR.moods` 加一筆（紙色、墨色、邊飾、軸頭、題字、山水的參數），題字的筆劃寫在同檔的 `HAN`，再於 `moodOf()` 或該場比試的 `curtain.mood` 指定。

## 花費

7464 個三角形，彩色 2 次繪製，中畫質以上再加陰影 2 次，低畫質沒有陰影。一卷畫約 1.9 MB 顯示記憶體，第一次用到才分幾幀畫好，同時只留一卷。沒有比試時每幀只多一次比較。沒有存檔欄位。

## 測試

`node tools/test-duelring.mjs [--file 成品.html] [--only kinds,hold,out,end,fade] [--v]`
