# perf — GPU budget, governor, profiler

Target: 60 FPS at 極 + FSR 品質 on an integrated GPU (≤ 14 ms of GPU time).

一鍵測效能, device profiles and the frame rate the governor defends (`settings.fpsT`): [perfpick.md](perfpick.md).

## 效能詳情 (`src/xx/37-gpuprof.js`)

Settings → 效能詳情. Every second: GPU ms, triangles and draws per pass (陰影 倒影 建築 人物 地面 物件 樹 草 天空 水 特效 後製 合計), FPS, script ms (render only), 計時外 = frame minus GPU sum (waiting for the screen, browser, HUD), the size
really rendered → the output size, MSAA, HDR, quality, governor rung, GPU name (last line, always shown: a laptop with two chips may use the slow one; Windows 設定 → 顯示器 → 圖形 → Chrome → 高效能). Without `EXT_disjoint_timer_query_webgl2` it says so and shows only the counts.

- `render()` calls `gpm(id)` at each pass boundary; while the readout is off that is one boolean test. While it is on, a mark ends the
  running `TIME_ELAPSED` query and starts the next, so queries cannot nest or overlap and 合計 is the sum of all segments. The whole-frame query
  (governor) and the ripple query stay off meanwhile; the governor is fed the sum.
- The solid part has four groups: 建築 (houses, halls, town kit, boats), 人物 (crowd, hero with her sheer cloth, glow and motes, townsfolk, creatures), 地面, 物件 (all the rest). `groupOf` in 37-gpuprof.js sorts the hooks of `XX.draw` / `XX.drawOcc` by label: a new hook with many triangles should get a line there.
- A new pass in `render()`: put `gpm(id)` before it and `gpm(previous id)` after it. Never open a `TIME_ELAPSED` query elsewhere without
  testing `GPM.on` and `gq.run`.
- Place: bottom left; with touch controls small, in the middle under the prompts (`place()`). Below 900 px of height the small form is used.
- `XX.gpuProf.set(true|false)`, `.on()`, `.supported`, `.read()` (last second as an object).

## 極：解鎖 (`XX.ultra()`, 2026-12)

When the player **chose 極 by hand**, frame rate does not matter: nothing lowers the picture at run time. `XX.ultra()` is that switch and the only question a module has to ask:
true = quality `ultra` and `XX.qualityAuto` is not true. 自動 never reaches it (it starts at the boot level, 中 or 低). A stored choice 極 from an old save gets it too.
低, 中 and 高 must not change: a new value goes behind `XX.ultra()` or into the `ultra` column of a table, never into a shared constant.

What the engine does with it (`ULT`, `ultra`, `ultSync`, `ultD`, `ultMsaa` in `src/engine.html`):

- **Governor off for good**: `ultSync` keeps `AQ.on` false and rung 0, so all of `AQ.on && …`, `AQ.lvl`, `AQ.lod`, `AQ.grass`, `XL.on()`, `XL.k()` read "full" without a test of their own. `XX.setAuto`, `aqApply` and `aqRung`
  cannot move it either. The player's own 動態解析度 is remembered (`ULT.auto`, `autoState().want`) and works again as soon as another level is chosen. The hint that offers 低 cannot appear.
- **Size** (`ultD`, no `PX_BUDGET`): every real pixel of the screen (device pixel ratio up to 2.25, phones too), 1.5 × as many per side where that stays below 2 per CSS pixel and `ULT.px` (8.9 M, about 4K). `ULT.pxHand` (14.8 M, 5K) is the
  ceiling of the plain screen grid and of 算繪解析度 above 100 %. Always within `MAX_TEXTURE_SIZE`, `MAX_RENDERBUFFER_SIZE`, `MAX_VIEWPORT_DIMS`.

  | screen (CSS × ratio) | before (R0) | now |
  |-|-|-|
  | 1920×1080 × 1 | 2880×1620 | 2880×1620 |
  | 2560×1440 × 1 | 3840×2160 | 3840×2160 |
  | 1536×864 × 1.25 | 2880×1620 | 2880×1620 |
  | 2048×1152 × 1.25 | 3072×1728 | 3840×2160 |
  | 1920×1080 × 2 (4K) | 3000×1687 | 3840×2160 |
  | 2560×1440 × 1.5 (4K) | 3840×2160 | 3840×2160 |
  | 2560×1440 × 2 (5K) | 3840×2160 | 5120×2880, MSAA 4 |
  | 3840×2160 × 1 | 5760×3240 (18.7 M pixels: nothing limited it) | 3840×2160 |
  | 915×412 × 3.5 (phone) | 2058×927 | 2058×927 |

- **Set by hand still counts**: 算繪解析度 is exact at 極 (100 % = the table, 150 % only exists here), 升頻 works as at other levels, without the budget.
- **MSAA 8** where the device offers it and colour + depth stay within `ULT.ms` (560 MB: up to 5.8 M pixels in HDR), else 4. If the driver refuses the memory, it falls back to 4 once (`ULT.msaa`).
- **Mirror** at one pixel per real screen pixel (`AQ.reflDiv` 1; before: half of the CSS size). The mirror of the realm lakes likewise. It is drawn whenever water lies in the picture's cone: the other levels wait for an occlusion query, whose answer comes several frames late on a slow GPU.
- **Shadows**: near and mid map every frame; a new far copy takes a third of the frames.
- **Driver watchdog**: Windows resets a driver when one packet of work takes about 2 s. `gpm()` flushes at every pass boundary (`ULT.heavy`), so the frame reaches the driver in about 20 pieces: after 極 is chosen, after a teleport (all shadow maps
  at once) and after any frame above 80 ms, until 90 frames below 50 ms have passed (`ULT.hot`). No picture change.
  A lost context at 極 offers 高 at the first loss (84-ctxlost.js), the other levels from the second on.
- Settings: at 極 the row 動態解析度 is replaced by a line that says 極 does not lower itself. The first time 極 is chosen (or an old save enters play with it) one line says what it needs (`SET.ultraNote`).

Stills: `tools/look.mjs --quality ultra` draws exactly this level (nothing sets `XX.qualityAuto` there).

### Where the levels branch, and what 極 has

"=" means 極 is no better than 高. Values: 低 / 中 / 高 / 極. Everything that only tests `AQ.*` is full at 極 and is not listed.

| place | what | 低 / 中 / 高 / 極 |
|-|-|-|
| `QUALITY` engine | grass spacing m · rings m · blade width | .20/.13/.10/.075 · to 70/100/130/**235** · .08/.063/.055/.048 |
| `SMQ`, at 極 `SMU` / `SMU0` engine | shadow map size · half extents · terrain shade | 1024/1536/2048/**4096** (`XX.ultraBig`, 335 MB; else, or when the driver has no room, 2048) · 38 / 15-48-170 / 14-50-200 / **18-80-340** · –/256/512/1024 |
| `SM.uP.y` (`q`), `SM.uC[3]`, `[7]`, `[11]` engine | filter | 0/1/2/2 (6 blocker + 16 taps), at 極 **+ 10 blocker taps and + 32 taps, in penumbrae only**; the cheap filter `treeSh1` keeps its width in metres |
| `uSSRSteps` engine | water screen-space steps · to m | 0/0/10/**40** (before 12 of 18: only the first 10 m of a ray were looked at) · 48/48/48/**96** |
| `RQ` engine | ripple grid, caustic taps | **all the same at R0** (256, 5 taps, 2 layers) |
| `AQ_LV` engine | falls' mist, water weeds, ripples | **=** (one full value) |
| `renderReflection` engine | mirror: rocks to m; small trees' bias × .5, no MSAA (=) | 60/60/60/**180** |
| 11-matlib-rt `wantRes`, `q` | material tiles px · detail | 0/256/512/**1024** (`XX.ultraBig`, else 512) · 0/1/2/**3** ; anisotropy –/4/8/**16** |
| 06-matlib | parallax to 2.8–4.8 tiles, normals to 34–52 tiles | same / same / same / **twice the distance** (`XM_FAR`, `uXmQ` 3) |
| 31-cliff `TIER` | split distances · cells | – / 0-25-72 / 18-45-114 / **62-160-380** · 260/420/**1800** |
| 31-trees-gl `RES`, `LOD.bias`, `SH` | leaf atlas / impostor px · distance · shadow cards | 384-64/512-96/1024-128/**1536-192** (`XX.ultraBig`, else 1024-160) · .78/.9/1/**2.8** · shadow cards of the three maps .50/.28/.15, at 極 **.64/.36/.22** and finer meshes; leaf anisotropy 4/4/4/**16** |
| 31-trees-gl `gather`, `drawGrass` | level choice counts at most this many lines of the picture | 1440, trees at 極 **2160** |
| 32-grass `TIER` | density · near ring · reach · width | – / 420-4-100 / 760-4.5-135 / **1950-6.5-240**; 3 / 2 segments above 34 / 15 px, at 極 18 / 8 px; at most 4096 patches, at 極 14000; flowers to 26 m, at 極 46 m |
| 32-stones `LS.far`, plants `k` | small stones m · cliff plants | –/20/36/**84** (cap 3000, at 極 9000) · –/.6/1/**2.6**; shadow near level only |
| 32-undergrowth `DIST`, `DENS` | reach · density | 0/.62/1/**1.9** (instances 9000, at 極 26000; fine mesh 1.5 × as far) · 0/.55/1/**1 =** |
| 33-waterplants `q` · 33-water fish | density · fish within 16 m | .4/.7/1/**2.6** (a distance factor) · none/=/=/**=** |
| 35-atmo `A.quality` | cloud sea relief steps · mist slab steps | 5/9/14/**40** · –/–/8/**32**, and its grain stands still (elsewhere new noise every frame) |
| 36-post `AO_T`, shafts, lens, `LEVELS` | AO slices-steps-contact at ½ size, at 極 **3-8-20 at full size** · shaft steps at ¼ size, at 極 **40 at ½** · lens taps · bloom levels | – / 1-4-0 / 2-4-8 / … · –/–/14/… · –/–/22/**90** · 3/4/5/6 |
| 36-sky `TIERS`, `FREE` | sky map px, steps, light steps | 640-36-3 / 1024-60-4 / 1408-96-5 / **2048-144-6**; star map **=** |
| 40-arch, 44-townshade, 45-town, 47-route-build `qTier` / `tier` / `qTierT` | halls, town, road: detail distances, pools, folk | 0/1/2/2 for the shared steps; at 極: town relief to **140 m** (54), coarse houses only beyond **130 m** (45), halls near level to **135 m** and levels × **2.2**, road figures to **140 m** |
| 46-figures `lodNear`, `lodMid`, `nearMax` | townsfolk | 8/10/12/**42** · 35/35/35/**90** · 3/4/6/**48** |
| 48-figbridge `CFG` | folk drawn to m | 55/88/88/**130** |
| 49-fine-people `q` | fine people at once · cache · level | 1/1/2/**5** · 2/3/4/**8** · low/low/low/**guest** (= high); from 15 m on (kept to 26 m) |
| lianyue `LEVELS` (51-hero-body `level`) | heroine: error m · textures · fringe taps · mask | .0036/.0024/.0013/.0007, **`max` .00025** (`XX.ultraBig`: textures × 1.25, layers 1536, masks 768) · .5/.5/.7/1 · 1/4/5/9 · 256/384/384/512; `outline`, `hz` 120, `iter` 2 **=** |
| 50-player `qScale` · 60-combat `pq` · 70-enemies `q` | particles | .55/.8/1/**1 =** · .5/.8/1/1.2 · .5/1/1/**1 =** |
| 70-enemies `hiD` · 73-mob-beasts | close level m · rabbits to m, number | 26/40/58/**130** · 45/75/75/**130**, 8/16/16/**30** |
| 72-mobkit-gl `Q` | creatures: distance · fur shells | .5/.75/1/**2.5** · 0/8/16/20 (shell budget × 4 at 極) |
| 77-nodes `near` | herbs, ore: close level m | 4/9/14/**48** |
| 99-qz-0c-crowd | city people to m · level steps | 120/190/280/**480** · 0-8-24 / 6-18-48 / 7-20-56 / **42-100-210** |
| 99-qz-bkit `R0`, `R1` | city houses: full · middle level m | 0/18/27/**75** · 22/76/106/**240**; mesh memory at most 100/180/180/260 MB, `XX.ultraBig` **520** |
| 99-s-boat-4-gl `NEAR` | boats | 10-60/26-85/40-110/**130-330** |
| 99-qz-in-3-gl | rooms and home: `LIM` slimming · lamps · tufts · crowded fields | yes/yes/yes/never · 5/12/12/**12 =** · 1.6/3.4/5/**9** · 極 always the full plants (it used to get the thin ones of 中) |
| 99-rs-beast-1-core | home beasts | 0/1/2/2, distances × **2.2** at 極 |
| 99-rsite-4-lake | realm lake mirror divisor | 3.4/2.6/2/1 |
| 92-s6-stage `QN` | crafting stage | 0/1/2/**2 =** |
| 97-a-duelring-2-gl, 99-rn-…, 99-rv-…, 99-rt-…, 99-rp-sect-… | only `low` (some `med`) are thinner | **=** |

Helpers (`src/engine.html`, all three false / unchanged at 自動, 低, 中, 高):

- `GQ` (04-gq.js, [graphics-rows.md](graphics-rows.md)): grass, leaves, water and materials may have a level of their own. In those modules `GQ.q(g)`, `GQ.u(g)`, `GQ.l(g)`, `GQ.k(g, v)` stand for the `qName`, `ultra()`, `AQ.lvl` and factors named on this page.
- `XX.ultraBig()`: 極 on a desktop or laptop (no phone or tablet in the user agent, textures of 8192 px or more, not less than 8 GB of memory where the browser tells `navigator.deviceMemory`). Only this allows the 1024 px tiles, the 1536 px leaf atlas, `LEVELS.max` and the 520 MB of city meshes. A phone at 極 gets the distances, not the memory.
- `XX.aniso(n)`: anisotropy n, at 極 16 or what the device offers.
- `XM_FAR` (06-matlib): 2 at `uXmQ` 3, else 1.

The post passes of 極 are programs of their own (`HI_SRC` in 36-post: the texts of the other levels with other sizes and counts put in, `alt`). They are handed to the driver when 極 is first drawn and the old passes work until all four are ready; `XX.atmo.post.state().hi`.
A whole sky map (after a clock jump) is marched in 16 pieces with a flush between them.

Safety: the 1024 px tiles bake one layer per frame while the old ones stay in use; leaving 極 bakes 512 px again and frees them. Cliff cells, town relief, city cells and people are still built by the same per-frame budgets, so finer levels arrive one by one.

Counted, not timed (software renderer; 2880×1620, MSAA 4), 極 before → after, draws and triangles of all passes. Taken before the near distance of halls went from 240 to 135 m and that of undergrowth from 2.2 to 1.5, so the sect views are now a little below these:

| view | before | after |
|-|-|-|
| 大殿 | 459 · 2.21 M | 604 · 4.75 M |
| 湖 | 443 · 3.83 M | 569 · 7.07 M |
| 竹林 | 389 · 3.49 M | 521 · 8.02 M |
| 雲夢鎮 | 339 · 2.44 M | 374 · 4.35 M |
| 宗門遠景 | 302 · 1.39 M | 561 · 3.57 M |
| 夜 | 355 · 2.63 M | 391 · 3.89 M |
| 青州街市 | 611 · 2.94 M | 717 · 7.41 M |

With the light of 極 on top (shadow maps of 18 / 80 / 340 m, all post passes): 大殿 648 · 5.3 M, 雲夢鎮 403 · 4.9 M. At 2880×1620 the full-size occlusion and half-size shafts add about 70 MB of targets, the shadow maps 252 MB (335 instead of 84).
Flicker (bamboo, frozen state, camera moved by a fraction of a pixel, share of pixels that jump by > 24 levels and back): .02 %, before .01–.02 %.

GPU memory in all, added up from every texture, buffer and render target the game asks for (1920×1080 window, 2880×1620 scene, after three rounds through twelve places): textures 1.8 GB, buffers .75 GB, multisampled targets .24 GB, with 8 samples
.45 GB: **about 3 GB**. 高 in the same session: about 1.2 GB. It does not grow from round to round, and leaving 極 gives it back.

GPU memory this adds on a desktop: material tiles 91 → 363 MB; city meshes 207 MB in 青州 (limit 520); the leaf atlas 2.25 times its former size.

## 動態解析度 (`autoQuality`, `AQ_RUNGS` in `src/engine.html`)

| rung | mid shadow | mirror | AO / shafts | grass `AQ.grass` | detail `AQ.lod` | MSAA | render scale | `AQ.lvl` |
|-|-|-|-|-|-|-|-|-|
| R0 | every 3rd frame | 1/2 | full | 1 | 1 | 4 | 1 | 0 |
| R1 | 5th | 1/3 | fewer samples | .9 | 1 | 4 | 1 | 1 |
| R2 | 6th | 1/3 | " | .75 | .85 | 2 | 1 | 1 |
| R3 | 6th | 1/4 | " | .75 | .85 | 2 | .92 | 1 |
| R4 | 6th | 1/4 | " | .7 | .8 | 2 | .84 | 1 |
| R5 | 6th | 1/4 | " | .65 | .8 | 2 | .77 | 2 |
| R6 | 7th | off | " | .6 | .75 | 2 | .7 | 3 |
| R7 輕量材質 | 7th | off | " | .5 | .7 | 2 | .8 | 4, short programs |
| R8 輕量材質 | 7th | off | " | .35 | .5 | none | .5 | 4, short programs, `AQ.lite` |

- The player's 算繪解析度 (`SET.rscale`, only ever set by hand in the pause menu, default 自動) is an **upper limit** while the governor works (`aqScale`), and exact with 動態解析度 off. It used
  to replace the rung's scale, so a saved 100 % kept R8 at full size. With FSR the internal size never falls below 45 % of the output (`FSR_FLOOR`; 35 % with 升頻 效能). Rung names carry no percentages; readouts add `AQ.real`, the scale left after all floors (with 升頻 平衡 R8 reads 68 %, not 50 %).
- At R7 / R8 for about 45 s at 中 or above a single quiet hint offers 低 with one tap (`LOWQ` in 80-hud.js, once per save, `SET.tut.lowq`). Quality is never changed without the tap (except 自動, as before).
- Twice a second it compares the mean frame of the last second (worst 5 % dropped) with 16.7 ms. 4 % over twice in a row, or 25 % over once
  → down, as many rungs as the timer asks for (without a timer at most two). Then a third of a second of rest.
- R8 is the floor for weak integrated GPUs: flat materials (`uXmQ` 0 at any quality), no MSAA (cut-out edges are a plain threshold: `uA0` in 31-trees-gl.js).
  Entered only when R7 stays above 25 ms (40 FPS); left again by the normal probation once R7 stays below 25 ms.
- The heroine follows: below R6 her body is the `low` one at any quality, and R8 draws no outline, except in the creator and on the equipment page (lianyue.md, 顯示卡很弱的時候).
- Frames above 250 ms: one to three are a stall and ignored; the 4th in a row (8th without a timer, where frames spent mostly in script do not count: that is loading) goes straight to R8. (Before, a GPU that needed 268 ms was left at R0 for ever.)
- Up: one rung on probation (1.6 s). A failed probation goes back and doubles the wait before the next one (up to 4 min).
- Late frames with an idle GPU (< 12 ms by the timer: CPU, 50 Hz screen) change nothing. Without a timer: if half the picture cost did not make
  frames faster, back to where it was, and quiet for 10 min.
- It never treats a slow frame rate as a slow display. (It used to: 22 ms steady was read as a 48 Hz screen and accepted.)
- On unless the player switched 動態解析度 off (`SET.dynRes === false`).
- A module with a distance of its own multiplies it by `AQ.on?AQ.lod:1`; plants by `AQ.grass`.

## Weak graphics chips in the city (`src/xx/09-lite.js`, 2026-12)

青州城, main street, noon, Radeon Vega 8, 1296×729 → 1080p. Measured by the player: 高 R8 71 ms GPU (solid 57), 低 28.7 ms (solid 20.3). The solid part was three things: a program of 2500–5300
instructions on 2–4 layers per pixel, 0.9 M triangles, and a geometry shader on every crowd draw.

- **Short programs** (`XL.on()` = 低, or `AQ.lvl` 4): houses, crowd and the ground of the plain have a second program without the material library. Fog, cloud and mountain shade and the material's mean
  colour are per vertex; light is the sun plus three constants per frame (`XL.light`, the sky term of `xmSkyAmb`); one shadow map per pixel, two taps, no dither. Lawn between standing blades is darkened like the full ground (`uGrassFar`); compare both programs at 坊市 after a change. Patterns are drawn by hand and fade before they get finer than a pixel.
- `XL.duo(name, full, lite, init, split)` = a family of programs. `get(solid)` returns the one to draw with and never blocks when another can stand in (`progLate`). A new large draw of the plain should come with a lite pair.
- **No discard where nothing has holes** (`XL.solid`): a program with `discard` can lose early depth rejection. A house cell's indices are sorted: walls first, flames / writing / leaves (`HOLES`) last with the plain program.
  The light pass of the tree cards (after the depth pass) also has no discard and no alpha-to-coverage now; it is a copy of the program with the same vertex shader (checked: identical DXBC), so `EQUAL` still matches.
- **Houses item by item** (`part`, `split`, `drawCell` in 99-qz-bkit.js): every item knows its box and its index range in each level; per frame it is culled, given its own level (with hysteresis) and drawn near to far with `WEBGL_multi_draw`.
  Same picture at every quality; 高 R0 in the street 768k → 381k triangles.
- **Crowd**: on Direct3D the indices are turned (a,b,c)→(c,a,b), so the first-vertex rule gives the colours of the last one and `flatFirst` can be used: no geometry shader. Level distances follow `XL.k()` (rung, and lines of the picture); short programs: at most 120 m and nobody under 6 px.
  At those rungs people do not dissolve in dots: far ones grow with distance, one right in front of the lens is left out.
- **Upscaling** at the same steps is one pass with five taps (`FSR_LITE`) instead of EASU + RCAS.
- **HUD**: every full-screen layer of the page is blended over the canvas by the browser, outside all timers. 33 layers → 15: no `will-change` on bars, `#xhCv` is hidden while it is empty, the quest marker has a canvas of its own size (`#xhQk`). Do not draw per frame into a full-screen 2D canvas, and do not give `will-change` / endless animations to things that rest.

Counted in the page and with real ANGLE + FXC (executed instructions per lane; shader compile time on this machine):

| | before | after |
|-|-|-|
| houses, people, ground: instructions per pixel | 2640 · 2520 · 3000 (低) / 5260 | 640 · 240 · 900 |
| compile s, houses · crowd · ground | 8.0–9.9 · 3.8 · 12+ | .5 · .2 · .3 (and 8.8 in the background for the houses without discard) |
| 高 R8: houses · people triangles | 435k · 371k | 180k · 138k |
| 低: houses · people triangles | 92k · 163k | 66k · 148k |
| model, solid part, 低 | 16.7–21 ms (measured 20.3) | 6–7 ms |
| model, solid part, 高 R8 | 28–35 ms (measured 56.5) | 6–7 ms at 864×486 |
| model, solid part, 中 R0 · R6 · R7 | – | 28–37 · 16–22 · about 8 ms |

The heaviest view found so far is further west (x 1440, z 326, looking west at the red tavern): 高 R7 377k + 54k house triangles (five houses within 13 m are 150k of them), 127k people, 125k ground; model 10–11 ms solid, against 6 ms in the table's view. 低 there: 242k house triangles.

The model (rasterised draw list, HiZ, instruction count, 512 lanes at 1.8 GHz × the efficiency of the measured post pass, vertices at the measured shadow rate) is not a measurement: the next 效能詳情 screenshot from the laptop decides.

## Direct3D: no constant arrays in pixel shaders (4 FPS on a Radeon Vega 8, 2026-12)

青溪坊市, night, 低 R7, 792×446: trees 186 ms (31k triangles), opaque 78 ms, while grass and post were normal and a phone ran 高. ANGLE writes
`const vec4 T[34]=vec4[34](…)` as a plain `static` HLSL array; FXC cannot put that into a constant buffer, declares `dcl_indexableTemp` and copies the
whole table with `mov`s at the start of **every pixel**, before any `discard`. The tree program had 364 dwords of it (160 `mov`s), the houses 312. A GCN lane has 256
registers, so the driver must move it to main memory (inferred: no AMD driver here); tree cards discard 85 % of their pixels but all of them paid. Mobile drivers fold such tables.

- **Never** `const T X[n]=T[n](…)` in a fragment shader with an index that is not a loop constant. Use the uniform block (`XmTab`, binding 3, connected by `XM_tab(p)` in
  `program()` / `setCommon()`), or look it up in the vertex shader and pass it `flat` (`vL` in the trees, `vML` in 99-qz-bkit.js). `build.mjs` refuses new ones.
- Test for the cheap exits first: read the alpha texture and `discard` before shadows, fog and light. Different matter in one draw (bark / leaf) = two programs.
- One call of `xmLight*` per shader. It holds derivatives, so two calls in the two halves of an `if` are both run.
- Shadow taps go through `SM_T(c)`: on Direct3D `textureGrad` with zero gradients, elsewhere `texture`. An implicit-gradient fetch behind a varying condition or in a loop
  makes D3D run both sides of all branches around it (`treeSh` **and** `treeSh1`).
- On Direct3D the tree cards and impostors are drawn twice with the same program (`uA0.y`): holes and depth, then light with `EQUAL` and no depth writes. A wave has 64 pixels; one
  that stays keeps all of them busy, so discard alone saves little on small leaves. `XX.trees.st.prepass = true|false` forces it.
- A draw with `flat` varyings gets a geometry shader from ANGLE (D3D takes the first vertex, GL the last). If the values are the same at all three vertices, wrap it in
  `flatFirst(true)` … `flatFirst(false)`. Checked with ANGLE under Wine: a `gs` is compiled with the last-vertex rule, none with the first.
- Walls before leaves holds for the plain too: `occLower` (99-qingming.js) draws the `qzKit` houses in `XX.drawOcc`.

Real ANGLE + `d3dcompiler_47.dll`, before → after (static instructions; dwords of per-pixel tables; CPU time of FXC, one run each, ±10 %):

| program | instructions | table dwords | compile s |
|-|-|-|-|
| tree (before: one program) → wood + cards | 4051 → 2534 + 1338 | 364 → 0 | 5.2 → 2.6 + .5 |
| – per hole pixel of a card, table fill included | about 1250 → 65 (102 with the fade near the player) | | |
| 坊市 / 青州 houses `qzBld` | 5759 → 5645 | 312 → 0 | 10.1 → 8.7 |
| `tkTown` · `xaSect` | 6076 → 6002 · 4639 → 4519 | 340 → 0 each | 11.8 → 11.8 · 7.0 → 6.5 |
| `xxNodes` · `qzLife` | 5146 → 5166 · 3257 → 3382 | 288 → 0 · 298 → 0 | 11.7 → 12.1 · 3.9 → 3.8 |
| `tkLite` · `xfFig` · `under` | 4582 → 4493 · 2619 → 2665 · 2656 → 2664 | 204 · 156 · 180 → 0 | 6.2 → 5.9 · 4.6 → 3.6 · – |
| ground `xt-ter` · `xt-rock` | 8376 → 8699 · 3390 → 3482 | 126 · 108 → 0 | 23.6 → 22.7 · 3.7 → 4.3 |

In that view (793×446, counted in the page): up to 2.4 M card pixels enter, 0.12 M are lit (0.33 per pixel; before: every one ran the bark path).

The heroine's 48 programs were measured the same way: see lianyue.md, section 6. The build refuses constant arrays there too.

## Rules that keep the frame cheap

- Order: walls (`XX.drawOcc`) → trees → grass → **ground**, then the rock skin → the rest. The ground has the dearest shader and is mostly covered; on open ground the skin runs under it.
- The mirror image is rendered only when water samples passed an occlusion query in the last .6 s (`XX_waterQuery` in 33-water.js round the water draw, `waterSeen` in the engine).
- Material detail ends with size on screen: parallax fades 2.8–4.8 tiles away, normal maps 34–52 tiles (`06-matlib.js`).
- A data-dependent `break` in a loop with `texture()` makes ANGLE emit level-0 fetches: use it only for textures without mip maps (shadow maps).
  With mip maps take the level outside the loop and call `textureLod`. `fwidth` / `dFdx` in such a loop reads 0: take it before the loop.
- A loop with `texture()` or a derivative also makes ANGLE mark every `if` around it `[flatten]`: on D3D all branches before it in an else-if chain run for every pixel. `textureLod` in the loop avoids that.

## Numbers the software renderer forgives

- `pow(x, y)` with x < 0 is undefined (NaN: a black dot; `pSan` in 36-post.js stops it there). Two unit vectors can give a dot product above 1, so write
  `pow(1.-clamp(dot(N,V),0.,1.),k)` and `pow(1.-min(abs(dot(N,V)),1.),k)`, and `pow(abs(x),2.)` for a signed x.
- With MSAA a varying is read at the pixel centre, which may lie outside the triangle: a 0..1 coordinate can come out as 1.02. Clamp it before `pow(1.-v,k)`.
- Built meshes and the hero model hold a few zero normals; `normalize(0)` is NaN and spreads over the whole triangle: `normalize(R*aN+1e-6)` in vertex shaders.
- The time stamp of the first animation frame can be older than a `performance.now()` taken just before (a long task ran in between). `loop` keeps `raw` ≥ 0:
  a negative step once left the hero without a clip and ended the frame loop at boot.
- Limits, measured on all programs of all tiers (translator: ANGLE): ≤ 12 samplers (water), ≤ 213 fragment uniform vectors (water; phones allow 224: do not add to it),
  ≤ 16 varyings / 54 components (creature kit), no vertex shader above 156 uniform vectors.

## Boot: what is prepared when

- `bootWarm()` (`src/engine.html`) runs once all modules are read, while `buildWorld` still computes the terrain: it creates, compiles and links the
  large programs **without asking for their status**, so the driver works on them in parallel. `program(vs,fs,name)` takes the prepared program when
  the source is identical and checks it as usual; otherwise it compiles normally. A module adds its own with
  `(XX.warm = XX.warm || []).push(low => [[vs, fs], …])` (`low` = the player chose 低). List only what the boot really uses. `XX_warmLeft` shows,
  one minute after the boot, which prepared programs nobody took (source changed afterwards, or not needed).
- `XM_warm` does the same for the material bake; `XM_boot` then only has to draw.
- 青州 cannot be seen from the mountain, so its terrain, houses, maps and colliders are built after the loading screen in 6 ms slices
  (`laterWork`, `99-qingming.js`; the builders are generators, a `yield` marks a place to stop). `XX.teleport` into the plain, or a player or camera
  near the clouds, finishes the rest at once. `XX.qingming.prepared` tells whether it is done, `XX.qingming.prepare()` finishes it.
- Time never runs backwards: `loop` treats a time stamp older than the previous one as 0. A script that drove frames with its own clock used to
  feed −30 s into the exposure filter, and the scene stayed black (seen as "high → low → high is black").
- The same slices also prepare what the first frame of 青州 used to build on the spot: wall skin (`XX.cliff.prepare(1)`), river
  current (`XX.water.flow(1)`), house detail round the market gate (`qzKit.stream`). First entry: one frame of about 0.8 s before, ordinary frames now.
- Long loops in build code are generators with a `yield` every few ms of work: `XX.solid.addSoupG`, `facePix`, `simplify` (71-mobkit). The plain
  functions next to them (`addSoup`, `makeWorld`, `mapLayer`) run the same code to the end at once.
- Lost WebGL context (`84-ctxlost.js`): save; before play one automatic reload per ten minutes, else a message with a reload button, and from the second loss on a lower quality. Nothing is rebuilt.
- `warmWait()` polls `COMPLETION_STATUS_KHR` of all prepared programs behind the loading screen before the first `LINK_STATUS`: a blocking wait on a cold shader cache can make the browser restart its GPU process. New large programs of the first frame belong in `XX.warm`. What the player sees meanwhile: `loading.md`.

## Where the frame goes

1920×1080 + FSR 品質 (scene 1470×827 = 1.22 Mpx, 4 samples, RGBA16F), `tools/perf.mjs --fsr quality --count-frames 24 --overdraw`, before → after the
GPU pass of 2026-12. Draws / triangles are per frame, averaged over 24 frames. No GPU milliseconds: the tool runs on a software renderer; use 效能詳情.

| pass | 極: 主峰廣場 | 極: 青州街市 | 高: 主峰廣場 | 高: 青州街市 |
|-|-|-|-|-|
| shadow | 97/466k → 76/347k | 71/211k → 59/174k | 70/267k | 59/170k |
| mirror | 16/85k → 0 | 148/168k → 0 | 16/85k → 0 | 148/168k → 0 |
| opaque + ground | 228/1.75M | 307/1.16M | 182/1.32M | 283/0.96M |
| trees | 12/45k | 10/126k | 9/24k | 9/74k |
| grass | 84/4.48M | 75/3.95M | 79/1.23M | 75/1.34M |
| water grid | 1/80k (+ probe, 80k every 3rd frame) | same | same | same |
| effects | 23/25k | 12/8k | 23/25k | 12/8k |
| post (full-screen draws) | 18 | 18 | 16 | 16 |
| shaded Mpx in the scene | 2.22 → 1.67 | 2.36 → 2.22 | – | – |
| – ground + rock skin | 1.41 → 0.75 | 0.71 → 0.50 | – | – |
| shadow map texels per frame | 9.8 → 5.6 M | same | 5.6 M | 5.6 M |

Texture fetches per shaded pixel (counted in the source): soft shadow 26 → 10–16 where the first six taps agree (plain sun; 6–12 in plain shade),
26 at penumbra edges. Material, per plane: 1 colour + 1 normal, + 4 for parallax, doubled in the blend band of the anti-tiling, + 2 for the close rock detail; up to three planes.
AO at 極 (½ res): 30 horizon + 12 contact → 20 + 10.

Views: `qzStreet`, `qzBridge` (river bank), `qzNight`. `--settle N`, `--count-frames N`, `--overdraw`: see the head of `tools/perf.mjs`.

## Memory (counted at 1920×1080 output, both worlds prepared)

| | textures | buffers | render buffers | JS heap after GC (480×270) |
|-|-|-|-|-|
| before the rebuild, 極 | 343 MB | 112 MB | 214 MB | 150 MB |
| now, 極 | 529 MB | 245–267 MB | 214 MB | 285–310 MB |
| before, 高 | 250 MB | 112 MB | 148 MB | |
| now, 高 | 471 MB | 224–246 MB | 148 MB | |

Largest: MSAA colour + depth 214, shadow maps 80, material library 91, trees 91, sky 38, creature/figure atlas 17 + 32. In a settled scene no buffer or
texture is created or re-specified per frame; ten changes of world add 0.6 MB (detail built on the way), quality and size changes nothing.

## 啟動編譯時間（Windows / FXC）

Windows 的 Chrome 經 ANGLE → FXC 編譯著色器。FXC 會把**每一次函式呼叫整份展開**，所以大小要看展開後，不是看原始碼。
2026-12 的「卡在 凝聚靈氣 37／39」就是 `41-sect-3-gl`（`xmOne` 展開 139 份）與 `44-townshade`（226 份）兩個程式。

用真的 `d3dcompiler_47.dll`＋ANGLE 的 `libGLESv2.dll`（取自 Electron win32 發行檔，在 Wine 下執行）量到的 CPU 時間：

| 程式 | 之前 | 之後 |
|---|---|---|
| 宗門建築 `xaSect` | 125 s | 13 s |
| 青州城 `tkTown` | 108 s 以上（未編完即中止） | 20 s |
| 採集物 `77-nodes` | 26 s | 17 s |
| 地形 | 16–18 s | 12 s |
| 室內 `interiorf` | 18.3 s | 7.5 s |
| 室內帶影子 `interiorfs` | 18.3 s | 6.9 s |

規則：
- 材質分支裡**不要**直接呼叫 `xmTri` / `xmUVg` / `rel`。先登記要什麼（`kL`、`kp`…），在一個地方讀一次。
- 同一函式要連叫幾次時，用迴圈加 `XM_0`（永遠是 0，但編譯器不知道），否則會被展開。
- `vnoise` 四個角一次算完；不要改回四次 `hash12`。
- 有替代畫法的程式在 `XX.warm` 加第三個元素 `true`（late），用 `progLate(vs, fs)` 問是否可用：載入最多多等 2.5 秒就進場，先用簡單版，編好自動換上，不會阻塞。

## 燈井（地底樓層）一幀的花費

開發機的軟體繪製，數的是次數與面數，不是幀率。每層六個鏡頭，取最大值；第八層另外加上首領與潮。含影子、敵人、樓上的人。

| 層 | 低 | 中 | 高 |
|---|---|---|---|
| 迎客廊 | 79 次／27.2 萬面 | 136／50.7 萬 | 139／58.8 萬 |
| 血池 | 93／26.9 萬 | 147／41.9 萬 | 181／48.5 萬 |
| 預算 | 100／35 萬 | 170／55 萬 | 220／75 萬 |

- 血池的數字取三場血祭人最多的時候。中畫質同時最多 18 人（`MD.tune.liveMid`），其他 24 人；24 人時中畫質會到 188 次。
- 低畫質的血池最緊，只剩七次繪製的餘裕。再加東西前先併掉別的。
- 一幀裡「程式＋混合＋深度＋剔面＋畫到哪裡」的不同組合：低 36–43、中 45–48、高 49–52，遠低於 Mac 的 96。
- 量的時候換過畫質要先真的畫一幀，再用不執行的計數（`countFrames` 的 `stub`）；否則第一次才畫的貼圖會永遠是黑的，後面的照片都不能用。
