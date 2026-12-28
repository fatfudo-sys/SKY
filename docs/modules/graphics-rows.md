# graphics-rows — 畫質細項：草地、樹葉、水面、物件材質

Settings → 畫質 → **畫質細項** (pause panel: folded under 畫質; title screen: the 細項 button beside 畫質). Four rows, each 跟隨 (default) / 低 / 中 / 高 / 極, and 全部跟隨畫質.
A row at 跟隨 is exactly what 畫質 gives. A row at X is what 畫質 X gives for that group, whatever 畫質 is; everything else stays with 畫質. One exception: 水面 低 is lighter than the water of 畫質 低 (no mirror, short shader).

## `GQ` (`src/xx/04-gq.js`)

Every module asks here, never `qName` / `ultra()` / `AQ` directly, for what belongs to a group `g` = `grass | leaf | water | mat`.

| call | answer | while the row follows |
|---|---|---|
| `GQ.q(g)` | level that counts now | `qName` |
| `GQ.u(g)` | 極, everything on | `ultra()` |
| `GQ.tex(g)`, `texU(g)`, `big(g)` | the same for textures (not touched by the emergency floor) | `qName`, `ultra()`, `XX.ultraBig()` |
| `GQ.l(g)`, `r(g)`, `k(g, v)` | governor level, rung, one of its factors | `AQ.lvl`, `AQ.rung`, `v` |
| `GQ.t(g)` | 0 … 2 of the building modules | their `qTier()` |
| `GQ.own(g)`, `any()`, `get()`, `ver` | set by the player? · the saved object · counts changes | |
| `GQ.bootLow(g, low)` | which programs `XX.warm` prepares | `low` |
| `GQ.set(g, v)` | v = a level, anything else = follow; emits `gq` (g, new, old). Does not save: 80-hud `setGq` does | |

Saved as `settings.gq`, for instance `{"water":"high"}`; no key = all follow, so old saves are untouched. `GQ.load()` runs in the engine's `bootWarm`, before the first program or texture. Unknown rows and levels are skipped. A software renderer ignores the saved rows, as it ignores a saved 畫質 (`window.GQ_SOFT = 1` before start: tests).

## Governor (動態解析度 / 自動)

A row the player set is neither raised nor lowered at rungs R0–R6; the governor still lowers the resolution, shadows and the groups that follow. **From R7** — the last two rungs, which only very weak chips reach — its cuts count for every group again and an own row is at most the main quality. Textures are kept there: the floor comes and goes, and each new bake would cost more than it saves. A row at 極 makes the engine send slow frames in parts (`ULT.heavy`), as the main 極 does. After a lost picture (84-ctxlost.js) 降低畫質 also clears the rows.

## What each row moves

| | 低 | 中 | 高 | 極 |
|---|---|---|---|---|
| **草地** 32-grass, 32-undergrowth, 47 ferns, field crops, tufts of rooms, plants on ledges | engine lawn, no undergrowth | meadow, undergrowth near | denser, further, undergrowth casts shadows | widest lawn, ×2.6 plants |
| **樹葉** 31-trees-gl (atlas/card px, distance, shadow cards), falling leaves | 384-64, ×.78, half the leaves in the air | 512-96, ×.9 | 1024-128 | 1024-160, desktop 1536-192 |
| **水面** engine mirror and SSR, 33-water, plants, falls, canals, sect lake | no mirror, `SRC.waterLowFS`, no fish, half mist | mirror 1/2 | + `waterDetail` (rings, caustics, fish), SSR | mirror 1:1, SSR 40 steps, rocks to 180 m |
| **物件材質** 11-matlib tiles, 31-cliff / 32-stones relief, the short programs of 09-lite, 40-arch, 44-townshade, terrain | no tiles (freed), short programs | 256 px | 512 px, relief | 512 px, desktop 1024 px, anisotropy 16 |

Not in any row (they follow 畫質): resolution, shadows, post effects, people, house geometry and distances, how far fine rock reaches, bushes that city meshes hand over (`XX.under.add`: the meshes leave theirs out at the main quality's level, so a different answer would drop or double them).

## Switching while playing

Everything changes in place, no row needs a restart. 水面 低, 草地 and 物件材質 raised from a 低 start need programs that were not prepared: `progLate` compiles them in the background and the old look stays until they are ready; the rock of the world is prepared 5 ms per frame (`XX.cliff.live()` says when). Material tiles are baked a layer per frame while the old ones stay in use, then replaced; 低 frees them. Leaves are baked once, 350 ms after the last tap. While paused the picture is redrawn for 2.5 s after a change, so it can be judged behind the panel.

## Phones

`GQ.bigHW()` (desktop, 8 GB where the browser tells, 8192 px textures) decides about the 1024 px tiles and 1536 px leaves; a phone at 極 gets 512 and 1024. The panel advises 低 or 中 on touch screens.

## Measured

Main quality 高, 480 × 270 on the software renderer; draws / thousand triangles / texture MB of the whole frame / CPU seconds the renderer spent on one frame (all threads; it says how much pixel work there is, not what a graphics card needs).

| | 跟隨 | 低 | 中 | 高 | 極 |
|---|---|---|---|---|---|
| 草地, tiger forest | 305 / 1835 / 435 / 3.81 | 280 / 1083 / 435 / 3.96 | 294 / 1286 / 435 / 3.47 | 306 / 1827 / 435 / 3.66 | 307 / 3229 / 435 / 4.15 |
| 草地, meadow of the sect | 399 / 1775 / 416 | 399 / 1417 / 416 | 387 / 1513 / 416 | 398 / 1775 / 435 | 419 / 3298 / 435 |
| 樹葉, tiger forest | 304 / 1834 / 435 / 3.78 | 298 / 1668 / 371 / 3.21 | 303 / 1827 / 385 / 3.35 | 303 / 1840 / 435 / 3.63 | 315 / 2232 / 559 / 4.05 |
| 水面, lake of the sect | 328 / 2074 / 462 / 3.37 | 308 / 1968 / 461 / 2.95 | 332 / 2078 / 462 / 3.20 | 332 / 2078 / 462 / 3.21 | 348 / 2238 / 463 / 3.88 |
| 物件材質, 煙雨鎮 | 291 / 2039 / 487 / 1.74 | 260 / 2355 / 396 / 1.30 | 294 / 2073 / 419 / 1.52 | 291 / 2072 / 487 / 1.77 | 292 / 2072 / 759 / 2.65 |
| 物件材質, 青州城 | 374 / 1648 / 487 | 369 / 1613 / 396 | 375 / 1651 / 419 | 376 / 1644 / 487 | 372 / 1630 / 759 |

- 草地 低 saves triangles, not pixels: what the grass no longer covers is ground, and the ground of 高 is the dearest shader of the frame (no grass at all: 3.85). On a card short of pixel power lower 物件材質 with it.
- 物件材質 低 shows the plain ground mesh of 畫質 低 instead of the relief one: more triangles, a quarter less pixel work.
- Pipeline states in one frame at 極 (limit 96): 73 at the start, 92 煙雨鎮, 95 sect lake, 84 forest with all rows following; 極 with 物件材質 低: 66 – 87, 青州 77; 極 with only 物件材質 極: 64 – 71. A mix swaps programs, it does not add any.

## Test

`node tools/test-gq.mjs [--file built.html] [--part default,rows,mix,switch,save,panel] [--shots DIR]`
