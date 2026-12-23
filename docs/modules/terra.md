# terra — ground, cliffs and rocks (both worlds)

Files: `src/xx/07-terra.js` (GLSL: `XT_SRC.LIB` with `xtRock`, terrain VS/FS), `src/xx/08-cliff-core.js` (cliff mesher, pure JS, also runs in a worker),
`src/xx/31-cliff.js` (programs, skin quadtree, shadows, camera / flight push), `src/xx/32-stones.js` (boulders, loose stones, ledge plants).
**Med and better only.** Low keeps the engine's `terrainFS` / `rockFS` and meshes. Looks only: `hAt`, colliders and scatter are untouched.

## Ground (`TER_FS`)
- Same grid as before (mirror pass: 192² instead of 384²). Normals from a B-spline over the 2 m grid. Layers mix by relief (`xmMix`): soil, litter under trees, pebbles, turf, rock on slopes, shore.
- Paths: road distance field `uRoad`; `trK` 1 = packed earth (ruts, stones, roots), 0 = stone. Stone patterns: `DRESSED` pads (1 rings, 2 courses; keep in step with `PAVE` in 30-world.js), the axis road, town strips, 青州 flags, else irregular flags.
- 青州 paint (`uPaint`) tints the soil. Nearly grey = quarry waste (`spF`: three gravel sizes, gullies, dust; rock there is fresh, no moss: `k.w` > 1). Dark green on the hills = scrub (`scr`): painted by 99-qingming.js round the hill trees and in low-frequency patches; it keeps bare rock back.
- Paving fades out above slope .30: what stands up beside a stair or a forecourt is rock.
- `lip` (drop within ~2 m) and `foot` (wall within ~2 m) use the same four height reads: broken turf and rock at the rim, chips and damp soil below, less light on the strip of ground rock in front of the skin.
- Turf: lush, plain and dry zones at 50 / 16 / 5 m (`grassBase`). At terrace and cliff rims it breaks up into short dry turf and soil (`lip`); `SK_FS` hangs roots and turf strands under the rim. The painted fields of 青州 have crooked borders (`fieldAt` in 99-qingming.js) and furrows.
- Camera grid: 1 m steps to 48 m, then growing to 700 m, drawn in runs of the tiles in view (`drawGround`).
- `uXT` = grid centre xz, mode (0 mirror grid, 1 world mesh, 2 camera grid in metres), inset: steep walls step back .5 m behind the skin, once every root chunk is there.
- `xtGeo` replaces a flat vertex normal on a steep triangle, so turf is never stretched down a wall.

## Cliff skin
- Surface nets over `field()` = height field plus an **outward-only** displacement (beds, flutes, overhangs, up to ~4 m) where the slope is above ~2 (feet cannot stand there). It is 0 beside walkable ground, buildings (`XX.solid.sets()`), paths, falls, caves, and never rises above the highest ground within 4 m, less .6 m per metre of distance (`HM`; otherwise thin fins stand along sloping rims). Beside buildings it is held back only up to a few metres above them (`o.top`).
- **Nothing may hang in the air.** `f()` tests every sample beyond .6 m from the wall for rock at each step back to the wall (`SO`); samples in groups of fewer than ~12–70 are removed after that. Keep both when changing `disp()`.
- Rims away from paths carry broken blocks (`c.lb`, `c.rl`). A blurred copy of the heights (`HW`) takes the 2 m staircase out of walls that run askew over the grid. The skin fades out 17 … 9 m before the edge of the grid.
- Chunks 16·2^lod m, voxel .5 / 1 / 2 / 4 m. `TIER.split` = distances at which a chunk splits. Built in a worker, on the main thread under software GL (complete in the same frame, for the tools). A chunk splits only when all four children exist, so there is never a hole.
- Vertex, 20 bytes: position f32×3; normal + AO i8×4; cavity, ledge soil, bed tone, openness u8×4 (`xtRock`'s `k`).
- `XX.cliff.air(x,y,z)` = distance to the grown rock (> 0 outside). Pushes a flying hero out and pulls the camera in; the engine's collision does not know the skin.
- New buildings against a cliff: register solids before `XX.ready` ends and the skin keeps clear.

## Rocks, stones, plants
- `XT_rocks()` hands `drawRocks` finer eroded meshes (inward ≤ 8 %, outward ≤ 3 %) and `RK_FS`; far LOD, instances and colliders are the engine's. Hit cracks and flash still work.
- Loose stones: 2 m cells seeded by position, within 20 / 36 / 48 m, half height ≤ .25 m, no collision; more of them at wall feet, at rims and in the quarry.
- Ledge plants: points from the lod 2 chunks.
- `src/xx/31-spires.js`: conifers on the needle peaks become small wind-bent pines, with shrubs on the ledges; bushes and dwarf pines at the rims and wall feet of the stair face (`stats.spires[2]`). Order and length of `trees[]` stay.

## Tools
`XX.cliff.on = false` = old look; `.skin`, `.plants`; `XX.cliff.debug()` = chunks, triangles, build ms, `boot` [compile, world mask] ms.
Cost on high against the old look (perf.mjs): 問道坪 1.85 → 2.24 M triangles, 213 → 268 draws; 碧玉湖 2.79 → 3.43 M, 277 → 361.
To test the worker under software GL, build with `software` in 31-cliff.js forced to false: tools then need several frames before the skin is complete.

## Caves of 青州
`groundGrids()` (99-qingming.js) writes the cave corridors (`QCAVES`) into the 青州 mask: grass 0, paint grey (gravel), `a` = 255 under the roof. Terrain and cliff skin darken their
ambient light where `LOWW` and `mask().a > .42` (tree shade stays below .38, occupied ground at .24). The cages and flags of 白骨洞 stand in / at the mouth of its cave (`FEAT.cages`, 99-saga-2-build.js), not at fixed offsets from the spot, which lies on a 45° slope.
