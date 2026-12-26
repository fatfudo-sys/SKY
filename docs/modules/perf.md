# perf — GPU budget, governor, profiler

Target: 60 FPS at 極 + FSR 品質 on an integrated GPU (≤ 14 ms of GPU time).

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
- The same slices also prepare what the first frame of 青州 used to build on the spot: overview map (`mapSteps`), wall skin (`XX.cliff.prepare(1)`), river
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
