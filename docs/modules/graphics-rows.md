# graphics-rows — 畫質細項：草地、樹葉、水面、物件材質

Settings → 畫質 → **畫質細項** (pause panel: folded under 畫質; title screen: the 細項 button beside 畫質). Four rows, each 跟隨 (default) / 低 / 中 / 高 / 極, and 全部跟隨畫質.
A row at 跟隨 is exactly what 畫質 gives. A row at X is what 畫質 X gives for that group, whatever 畫質 is; everything else stays with 畫質. Where the levels of 畫質 lie close together a row the player set goes further: 水面 低 (no mirror, short shader) and 中 (mirror 1/3), 樹葉 低 and 中 (`LOD.own`: fewer leaf cards, far trees as pictures sooner), 草地 低 (no plain ferns of 47-route-build).

## `GQ` (`src/xx/04-gq.js`)

Every module asks here, never `qName` / `ultra()` / `AQ` directly, for what belongs to a group `g` = `grass | leaf | water | mat`.

| call | answer | while the row follows |
|---|---|---|
| `GQ.q(g)` | level that counts now | `qName` |
| `GQ.u(g)` | 極, everything on | `ultra()` |
| `GQ.tex(g)`, `texU(g)`, `big(g)` | the same for textures (not touched by the emergency floor) | `qName`, `ultra()`, `XX.ultraBig()` |
| `GQ.l(g)`, `r(g)`, `k(g, v)` | governor level, rung, one of its factors | `AQ.lvl`, `AQ.rung`, `v` |
| `GQ.t(g)` | 0 … 2 of the building modules | their `qTier()` |
| `GQ.soft(g)` | own now, or changed by its row since the start: what is missing is prepared in the background | false |
| `GQ.sos()` | the governor's emergency floor (R7, R8) | |
| `GQ.own(g)`, `any()`, `get()`, `ver` | set by the player? · the saved object · counts changes | |
| `GQ.bootLow(g, low)` | which programs `XX.warm` prepares | `low` |
| `GQ.set(g, v)` | v = a level, anything else = follow; emits `gq` (g, new, old). Does not save: 80-hud `setGq` does | |

Saved as `settings.gq`, for instance `{"water":"high"}`; no key = all follow, so old saves are untouched. `GQ.load()` runs in the engine's `bootWarm`, before the first program or texture. Unknown rows and levels are skipped (a level must be one of the four strings, not merely something `in` finds). A software renderer ignores the saved rows, as it ignores a saved 畫質 (`window.GQ_SOFT = 1` before start: tests).

## Governor (動態解析度 / 自動)

A row the player set is neither raised nor lowered at rungs R0–R6; the governor still lowers the resolution, shadows and the groups that follow. **From R7** — the last two rungs, which only very weak chips reach — its cuts count for every group again and an own row is at most the main quality. Textures are kept there: the floor comes and goes, and each new bake would cost more than it saves. A row at 極 makes the engine send slow frames in parts (`ULT.heavy`), as the main 極 does. After a lost picture (84-ctxlost.js) 降低畫質 also clears the rows.

## What each row moves

| | 低 | 中 | 高 | 極 |
|---|---|---|---|---|
| **草地** 32-grass, 32-undergrowth, 47 ferns, field crops, tufts of rooms, plants on ledges | engine lawn, no undergrowth, no ferns | meadow, undergrowth near | denser, further, undergrowth casts shadows | widest lawn, ×2.6 plants |
| **樹葉** 31-trees-gl (atlas/card px, distance, shadow cards), falling leaves | 384-96, ×.42, half the leaves in the air (畫質 低: 384-64, ×.78) | 512-96, ×.7 (畫質 中: ×.9) | 1024-128 | 1024-160, desktop 1536-192 |
| **水面** engine mirror and SSR, 33-water, plants, falls, canals, sect lake | no mirror, `SRC.waterLowFS`, no fish, half mist | mirror 1/3 (畫質 中: 1/2), fish | mirror 1/2, `waterDetail` (rings, caustics), SSR | mirror 1:1, SSR 40 steps, rocks to 180 m |
| **物件材質** 11-matlib tiles, 31-cliff / 32-stones relief, the short programs of 09-lite, 40-arch, 44-townshade, terrain | no tiles (freed), short programs, plain streets in 煙雨鎮 instead of the stone-by-stone relief (`nearT` in 44-townshade: the relief is made for the full program) | 256 px | 512 px, relief | 512 px, desktop 1024 px, anisotropy 16 |

Not in any row (they follow 畫質): resolution, shadows, post effects, people, house geometry and distances, how far fine rock reaches, bushes that city meshes hand over (`XX.under.add`: the meshes leave theirs out at the main quality's level, so a different answer would drop or double them).

## Switching while playing

Everything changes in place, no row needs a restart. 水面 低, 草地 and 物件材質 raised from a 低 start need programs that were not prepared: `progLate` compiles them in the background and the old look stays until they are ready (`GQ.soft`: this also holds for a row that goes back to 跟隨); the rock of the world is prepared 5 ms per frame (`XX.cliff.live()` says when). Material tiles are baked a layer per frame while the old ones stay in use, then replaced; 低 frees them. Leaves are baked once, 350 ms after the last tap. While paused the picture is redrawn for 2.5 s after a change, so it can be judged behind the panel.

## Phones

`GQ.bigHW()` (desktop, 8 GB where the browser tells, 8192 px textures) decides about the 1024 px tiles and 1536 px leaves; a phone at 極 gets 512 and 1024. The panel advises 低 or 中 on touch screens.

## Measured

Main quality 高, 640 × 360 on the software renderer; draws / thousand triangles / texture MB of the whole frame / CPU seconds the renderer spent on one frame (all threads; it says how much pixel work there is, not what a graphics card needs; the machine was shared, differences under 15 % are noise).

| | 跟隨 | 低 | 中 | 高 | 極 |
|---|---|---|---|---|---|
| 草地, tiger forest | 299 / 1869 / 423 / 4.7 | 271 / 1046 / 423 / 5.0 | 282 / 1280 / 423 / 4.8 | 295 / 1850 / 423 / 4.8 | 298 / 3320 / 423 / 5.3 |
| 樹葉, tiger forest | 294 / 1843 / 399 / 4.6 | 282 / 1624 / 342 / 3.5 | 292 / 1800 / 348 / 4.4 | 294 / 1843 / 399 / 4.8 | 303 / 2018 / 495 / 5.4 |
| 水面, lake of the sect | 315 / 2174 / 398 / 4.4 | 293 / 2080 / 397 / 4.2 | 313 / 2173 / 398 / 4.1 | 315 / 2176 / 398 / 4.4 | 329 / 2336 / 399 / 5.1 |
| 物件材質, 煙雨鎮 | 271 / 1807 / 423 / 2.7 | 228 / 1555 / 333 / 1.4 | 274 / 1816 / 355 / 2.0 | 273 / 1816 / 423 / 2.4 | 272 / 1816 / 695 / 3.6 |

- 草地 低 saves triangles, not pixels: what the grass no longer covers is ground, and the ground of 高 is the dearest shader of the frame. On a card short of pixel power lower 物件材質 with it (the hint in the panel says so).
- Pipeline states in one frame at 極 (limit 96), all rows following: about 73 at the start, 92 – 93 煙雨鎮, 84 forest, but **95 – 103 at the sect lake, depending on the way there: over the limit**. The version before the rows counts 100 there too. 水面 低 brings the lake to 81, 物件材質 低 to 94; the other single rows stay at 98 – 103 (one frame of a four-row mix 106). No row clearly adds states, none but these two brings the lake under the limit.

## Test

`node tools/test-gq.mjs [--file built.html] [--part default,rows,mix,switch,save,panel] [--shots DIR]`
