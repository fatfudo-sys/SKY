# perfpick — 一鍵測效能 and 效能設定檔

Title screen, row 效能: **一鍵測效能** measures the machine (about ten seconds; up to a minute on a first visit or a slow machine); the player picks 畫質 / 平衡 / 順暢 and the game proposes one complete set of picture settings. **設定檔** (pause menu: 效能設定檔) shows what was detected, measured and is in use, and lets another profile be picked by hand.
Nothing is written before 套用. 還原 (in the message after 套用 and on the profile page) puts the six old values back exactly. If the player changed picture settings by hand after 套用, the message loses its button and 還原 first lists what would go (page `undo`; `undo(true)` = confirmed).

| file | what |
|-|-|
| `src/xx/38-perfmodel.js` | decisions only, runs in Node: `XX.perfModel` = presets, profiles, `classify`, `caps`, `size`, `cost`, `fit`, `solve`, `values`, `same` |
| `src/xx/80-p-perfpick.js` | the test, the panel `#xhPerf`, both rows: `XX.perfPick` = `open(view, weight)`, `run(weight)`, `cancel`, `apply`, `undo`, `measured`, `state` |
| `src/xx/80-hud.js` | `XX.hud.gfx.get() / put(o)` (the six values, absent = default), `XX.hud.over` (panels over the title and the pause menu; `hold()` = a stray click does not close, `close()`) |
| `src/engine.html` | `XX.setFrameTarget(fps or null)`: what the governor defends |

## The six values

`quality fsr rscale gq dynRes fpsT` in `settings`. `fpsT` is new (absent = 60): 畫質 asks for 30, or the governor would take the picture down again at once; 順暢 may ask for 90 or 120. The last governor rung (R8) is still only for less than 40 FPS. Changing any of the picture settings by hand removes `fpsT`. A phone or tablet at 30 Hz is saving power: 60 is saved (`target()`), only the rate shown is held at 30.
`settings.perf` = preset, weight, profile, by (`test`, `guess`, `hand`), set, prev. It exists only after 套用. The measurement is in `localStorage['yunmeng.perf']` and counts only while GPU name and screen stay the same. Taste (柔光, 色調, 景深, 天色, 水墨) is never touched.

## The test

1. Up to 15 s of preparation (city, heroine, programs), then `XX.worldOff = true` and the title view stands still.
2. A **burst** = k × `render(0)` and one `readPixels`: a forced finish, so no screen rate in it. With `EXT_disjoint_timer_query_webgl2` the timer counts, unless it reads less than half of the finish time (then it is wrong: tile-based chips). At least 12 pictures per step, because shadow maps are drawn in turns.
3. Half size, full size, half size again (more than 15 % slower = heat: the slower one counts) → `A` (fixed ms) and `B` (ms per million pixels), both as at 中.
4. `solve`: the first preset in the order of looks whose time in a heavy place (title × 1.5) fits the weight; if none fits, the cheapest of 低. 順暢 is at least 5 % cheaper than 平衡 where such a preset exists, unless the heavy place already takes 10 ms or less (`ROOM`). Weights with the same picture say so on the card. If the page started at 低 and more seems possible, 中 is prepared (25 s, 略過) and measured.
5. The chosen preset is drawn itself. Too slow: the next one, at most twice.

極 is never proposed. A player at 極 gets 維持極 as the main button. The test runs only on the title of a fresh page; from play it saves and reloads (`planReload({act:'perf'})`).
Hidden tab: the step is repeated, over 30 s it stops. Resize: waits until the size is quiet for 0.3 s and starts again, at most twice. Lost graphics card: the mark `yunmeng.perfrun` outlives the reload, the next title says so and recommends the estimate. `84-ctxlost.js` asks `XX.perfPick.held()` (the player's own state while a test runs), so its 降低畫質 button counts from the player's level, not from the one being drawn. Software renderer and clocks of 50 ms or more: no test, estimate offered.

## Profiles

`PR` in 38-perfmodel.js: 高配獨顯 4K / 2K, 低配獨顯 1080, 強內顯, Mac, 筆電內顯 1080 / 720, 掌機, iPad mini / 9–11 / 12–13, Android 平板, iPhone, Android 高階 / 中階 / 入門. The GPU name gives the kind of chip; 高配 or 低配 comes from `B` (2.6 or less = 高配). A notebook with a discrete GPU is treated as 獨顯. Limits by memory (`caps`): 極細節 only on discrete cards with 8 GB, phones and tablets except the 12–13 inch iPad get 高 with leaves and materials of 中 (Safari does not tell an iPad's memory; the smallest have 3 GB), Android phones and tablets with 4 GB or less stop at 中. Without a measurement only names in `FAST` count as 高配.
高配獨顯 4K and 2K differ only in 順暢: the 4K profile is a 4K screen at 150 %, where the engine's own pixel limit gives the same 3200×1800 at 高 as on a 2K screen.

**Estimates, not measurements**: `B` of every profile, the factors `QA QB`, `HEAVY` 1.5. No real card has been seen yet. To correct them compare the result page with 效能詳情 in 青州街市.
Not done: a second way for browsers whose `readPixels` does not wait; by the standard it must, and step 5 and the governor catch the rest.

## Test

`node tools/test-perfpick.mjs [--only model,title,cases,save,old,ultra,lost,play,pad,gov,real,ui] [--shots DIR]`. `model` needs no browser. The others use invented machines (`window.XX_PERF_FAKE`, read only under `navigator.webdriver`).
