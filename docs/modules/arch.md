# arch — 雲夢仙宗建築 (procedural architecture, stairs, lanterns, collision)

Files: `src/xx/40-arch.js` (late module, no engine edits) and `src/xx/41-sect-*.js` (near-camera detail, see *Detail layer*). Everything is meshed once in `XX.onReady` from
`XX.world.sites` / `XX.world.stairs` into **one** vertex + index buffer (32-byte vertices, `Uint32` indices), split
into per-building chunks that are frustum- and distance-culled (one `drawElements` per visible chunk, one program
`xaArch`). Current totals: ~149 k triangles, 213 k vertices, 32 chunks, 9–14 draw calls per view, build ≈ 0.2 s.

## What is built

| kind | where | notes |
|-|-|-|
| 主殿 `hall` | site `hall` (0,25) ×1.15 | 重檐歇山: 2.4 m 須彌座 platform with balustrades, front stairs (9 m wide) + two side stairs, 8-column porch, lattice doors, painted beams, 斗拱 band, lower hipped skirt roof, lit upper storey, hip-and-gable top with ridge, 鴟吻, gable walls; plaque, 19 hanging lanterns, banners. Hall body is solid (doors drawn closed). |
| 寶塔 `pagoda` | `pagodaE` 7 floors octagonal, `pagodaW` 5 floors hexagonal ×0.85 | tapering tiers, upturned eaves with a lantern on every corner, 塔刹 finial, balustraded base with 4 steps; solid. |
| 樓 `tower` | `tower` 摘星樓 (peak) | square 3-storey variant of the pagoda builder. |
| 涼亭 `pavilion` | `pavLake`, `pavMaple` (double roof), `pavStair` (single); plus **望雲亭** (id `pavVista`, added by arch at the west rim beside the spawn, not in world data) | hexagonal / square by site order, 0.42 m base (steppable from any side), benches with rails on closed sides, stone table + stools. |
| 牌樓 `gate` | `gate` ×1.2 | 三間四柱三樓: stone drum bases, plaque both sides, three hip roofs, lanterns. |
| 結界門 (torii-like) | boss-arena entrance (end of `swordRoad`), heads of `stairsLake`, `coldStairs`, `mapleClimb` | curved top beam, glowing talismans, plaque. |
| 石橋 `bridge` | `bridgeYun` (34 m over the chasm), `bridgeXi` | arched deck from `site.a` → `site.b`, spandrel walls with a single elliptical arch, arch ring, balustrades, lanterns. **Walkable.** |
| 長階 | every `XX.world.stairs` path | real stepped treads (0.5 m run, height sampled from `hAt`), kerbs; full balustrades on the 10 m wide 登仙階, kerb posts on mountain paths. |
| 石燈籠 | every `lanternPath` site, plaza ring, hall, bridges, shrine | emissive, collider. |
| 劍冢 `altar` | `altar` | 3-tier round dais (walkable), 11.5 m stone sword with rune line, ring of 9 giant swords outside the paved arena (some broken), 4 braziers (always lit), 6 banners. |
| 石龕 | `shrine` (minor altar) | small stone shrine + two lanterns. |
| 香爐 | plaza (0,−3) | bronze ding on a two-step plinth. |
| 觀瀑台 | terrace west rim | balustrade arc (139°–210°) with hanging-lantern posts. |

Look: curved eaves are real geometry (`roofSkirt`: concave sag profile + cubic corner upturn + outward tip sweep,
hip ridges with rising tips, drip-tile fascia). Tile rows, ashlar joints, lattice / paper windows, 斗拱, painted
beams and banner emblems are procedural in the fragment shader. Lighting: engine sun / ambient / fog via
`setCommon`, toon terminator, **receives** engine shadows (`treeSh`), baked vertex AO darkens walls under eaves and
gates direct light there, fresnel rim, glazed-tile specular. The roof underside is the same surface seen from below
(dark red rafters). Meshes cast into the engine's shadow cascades (`archShadow`, same chunks and far LODs as
the main pass, see shadows.md); the screen-space contact shadow around the big footprints is halved there.

Lights: lanterns, paper windows and stone lanterns follow `XX.atmo.lamp` (fallback `L.night`); braziers, runes and
the burner are always lit. Emissive values exceed 1 at dusk / night so the atmosphere bloom picks them up. Two extra
passes in `XX.drawFxLate`: additive halo sprites on every light point (all qualities) and screen-space light pools
that light terrain / steps / walls around each light (quality `med`+).

## Detail layer (`XX.arch.sect`)

Files: `41-sect-1-kit.js` (mesh tools, parts, instance lists), `41-sect-2-parts.js` (roof, eaves, 斗拱, beams, columns, doors, stone, lanterns),
`41-sect-2-places.js` (hall porch, gate lions, burner, daises, bridge trim, treads, swords), `41-sect-4-craft.js` (plank walls, cabinet, furnace, totem, posts, blood pillar, watchtower, cage, regional hall interior, floor inlays), `41-sect-3-gl.js` (ornament atlas, shader `xaSect`, buffers, LOD, draw, shadow).

Every chunk of `40-arch.js` and of the builders named in `sect.labels` (`route`, `sagaSects`, `towerSpace`, `mijing`, `danfang`) exists twice:

| version | where | used |
|-|-|-|
| **coarse** (the old mesh, unchanged) | shared buffer; first `nc` indices of the chunk | quality low, reflections, far (> `cfg.near`), far shadow cascade, **hero collision** |
| **core** | shared buffer; indices `nc … n` | always (surfaces that needed no better version) |
| **fine** | second buffer `K.fb`, cut into 10 m blocks `chunk.fb` with three index lists each (`levels()`) | med / high, nearer than `cfg.near` (100 m high, 55 m med), dithered over the last 10 m |
| **parts** | instances of 80-odd shared meshes with 1–3 levels of detail | as fine; per grid cell (9 m), roof cells facing away are skipped |

How a builder gets it: while `SX` is on, `box`, `lathe`, `sweep`, `band(BEAM|DOUGONG)`, `roofSkirt`, `xieshan`, `hipRoof`, `column`, `latticeWalls`, `platform`, `balustrade`,
`stepsBlock`, lanterns, plaques and banners upgrade themselves. For hand-made faces use `K.detail(old, D => D.something(…))`: `old` stays the coarse version.
`K.coarse(fn)` marks coarse-only geometry, `K.toFine(fn)` writes into the fine buffer. Neither may register colliders, ground or lights, and the detail code never
takes numbers from the seeded `K.rnd()` (it has `D.rnd`), so layouts, collision and saves do not depend on it.

New part: `D.part(name, [fine, …, rough], [switch distances …, vanish], { r, sh })` with builders at the origin, then `D.put(name, x, y, z, yaw, scale, tint)` in the current local
frame. `sh: 1` = casts in the near cascades. A tint is multiplied into the vertex colour unless `p2` is 255.

- **Gate lions**: body + face by `sculpt` (`lionPr`, `facePr`), eyes and teeth by `lionBits` (small `turn` pieces; the grid of 3 cm cannot hold them).
- **Light pools by day**: rune pools (lilac) only light up after dark and every other always-on pool keeps 20 % by day; before that the gate columns on the maple path turned pink in sunlight.
- **Regional halls** (`99-saga-2-build.js`): `D.hallIn(width, wall, flag)` = the near version of table, chairs, screen and shelves; `D.watchtower`, `D.bloodPillar`, `D.runes`, `D.cage`, `D.mask`, `D.inlay`, `D.yao`, `D.talisman`, `D.ceil` likewise; `K.hearth(y, r, h)` = charcoal fire under a furnace. The coarse versions still own collision.
Vertex `aMat.w`: bit 7 = wood grain runs along u, low bits = height above the building's base in 5 cm steps (rain splash, dirt).
Chamfers share the two face normals, so the interpolated normal is shorter there: the shader reads that as an edge and wears it.

Material ids of the detail shader (0–16 as before): 20 glazed tile (p1 0 cap, 1 pan, 2 瓦當, 3 滴水, 4 ridge, 5 ridge relief, 6 ornament), 21 carved stone (p1 1 scroll, 2/5 lotus, 3/4 panel, 6 drum, 7 cloud),
22 painted timber (p1 1/2 beams, 3/4 rafter ends, 6 gable, 7 bracket, 8 board, 9 pole, 10 雀替, 11 column band, 12 coffer), 23 lacquer (p1 1 bare timber, 2 column, 3/4 carved panel), 24 paper (p1 1–3 lattice drawn, +10 open), 25 name board.
All surfaces read the material library and are lit by `xmCore`; ornament comes from one 2048² canvas atlas on unit 19 (relief cells = height).
Shadows: cascade 0 draws fine geometry up to `cfg.near` (block level 1, parts from their second level), cascade 1 up to half of it (level 2), cascade 2 the coarse version.

**Level of detail by size on screen.** `measure()` turns the height of the internal picture (FSR included) into pixels per metre. A block of the fine surface goes to
version 1 / 2 (vertices merged on a grid of `GRID` = 4.5 / 13 cm; index lists only, no new vertices) once that grid is smaller than `cfg.err` pixels. A part leaves a level when its
triangles are smaller than `cfg.triPx` px² on average, or at the hand-set distance of the part, whichever comes first. Nothing is allocated per frame except inside `chunk` fields.
Knobs: `sect.cfg.near`, `.lod` (multiplier on part distances), `.off` (true = coarse everywhere), `.triPx`, `.err` (larger = coarser). `sect.stats`: `inst, verts, tris, parts, calls, drawnTris, shadow0, shadow1, lodMs`.

## Public API — `XX.arch`

| Member | Meaning |
|-|-|
| `XX.arch.ready` | `true` after the build (also event `XX.on('archReady', arch => …)`). |
| `XX.arch.lights[]` | `{x,y,z,r,color:[r,g,b],k,kind,always}` — world-space light points (272). `kind`: `'lantern' \| 'stone' \| 'fire' \| 'rune'`; `always` = lit by day too; `r` = glow radius (m); `k` intensity. Static after `archReady`. |
| `XX.arch.buildings[]` | `{id,kind,name,x,y,z,yaw,r,h}` — one per structure (site ids, plus `pavVista`, `burner`, `barrier:<name>`). `r` footprint radius, `h` height. For maps / quests / spawn exclusion. |
| `XX.arch.find(id) -> building \| null` | lookup in `buildings`. |
| `XX.arch.nearestLight(x,y,z,maxD=30) -> light \| null` | |
| `XX.arch.lamp() -> 0..1` | lantern factor in use this frame. |
| `XX.arch.chunks[]` | `{name,i0,n,x,y,z,r,far,refl}` draw chunks (debug). |
| `XX.arch.stats` | `{tris,verts,chunks,colliders,lights,blobs,drawn,buildMs}`. |
| `XX.arch.cfg` | knobs below (live). |

Knobs (`XX.arch.cfg`): `enabled true`, `lampMin 0` (floor for the lantern factor, e.g. `1` forces lights on),
`lampGain 1` (emissive multiplier), `halos true`, `haloGain 1`, `pools true` (`'force'` = also at quality low),
`poolGain 2`, `poolRadius 5.5` (× light `r`), `poolDist 110` (m), `blobs true` (contact shadows, `med`+),
`drawDist 1` (multiplier on chunk far distances), `rim 1`.
`matDemo false`: draws roof tile (m 1), ashlar (m 2) and timber (m 4) through the shared material library at med and better, see `matlib.md`; its shader variant compiles on first use.

Collision / walking (registered at ready): 413 entries in `XX.colliders` (marked `arch:1`) — hall body and upper
roof box, porch columns, platform sides, balustrade spans, pagoda cores, pavilion columns / benches / table, gate
piers, lantern posts, swords, braziers, banners. One `XX.groundFns` entry (`arch:ground`): platforms, all stepped
flights, pagoda / pavilion bases, altar tiers, burner plinth, both bridge decks and every stair path (stepped
heights matching the mesh).

Quality: `low` = no light pools, no contact shadows (halos stay). Chunks have far distances 800–3000 m; in the
reflection pass only chunks near water are drawn (lake pavilion, creek bridge, shrine, low stair ends, lantern rows).

## Verified (headless, software renderer)

- Build + run: no load errors, no `XX.errors`, loop alive at quality `low`, `med`, `high`; `#dev` unaffected.
- `XX.debug.step` walks with the real controller: hall front stairs → porch (y 42.76, stops at the door wall),
  hall side stairs → terrace, 渡雲橋 end to end and on up 橋東階 (deck y 40 → 42.2 → 40, never airborne),
  into 半山亭 (stops at the stone table), pagoda base (4 steps, stops at the wall), altar dais (3 tiers, stops at
  the sword), 望雲亭 (closed back, no fall off the rim).
- All 8 stair paths followed waypoint to waypoint in both directions (16 runs): completed, never airborne,
  including the passes under the barrier gates.
- Looks checked against ref1 (1280×720, quality `high`): `.shots/final/arch_hall.png`, `arch_pagoda.png`,
  `arch_pavilion.png`, `arch_gate.png`, `arch_bridge.png`, `arch_stairs.png`, `arch_arena.png`,
  `arch_spawn_vista.png`, `arch_dusk_hall.png`, `arch_night_stairs.png`; plus `arch_dusk_pagoda.png` (960×540, `med`).
- Light pools and contact shadows confirmed by on/off screenshot comparison (pools at night on 登仙階; the contact
  shadow by pixel difference around the hall — it is subtle).

## Known gaps

- Frame rate on a real GPU is unmeasured (software renderer only). The light-pool pass is the one fill-heavy part
  (one instanced quad per light within 110 m, fullscreen when the camera is inside a pool); set
  `cfg.pools=false` or lower `poolDist` if it shows up.
- Roofs are not walkable: a flying player is pushed out by the hall / pagoda collider boxes; landing on a pavilion
  or gate roof falls through to the ground.
- The hall and pagodas are solid; there are no interiors.
- Balustrade colliders on the 登仙階 are boxes per 2.5 m span, up to ~1.5 m taller than the rail at their low end.
- The reflection pass draws the flagged chunks but was not checked visually over water.
- 摘星樓 was only seen through foliage; no close inspection of its proportions.
- The contact shadow also darkens the lowest ~0.9 m of anything standing inside the footprint band.
- Plaques use a canvas-2D text atlas (12 cells); it relies on a CJK serif font being available on the device.

## Requests to other modules

- **world**: `pavVista` 望雲亭 at (−40.9, −11.9) and the incense burner at (0, −3) are arch additions — keep
  scatter / spawns clear of them (or add them to `W.sites`). A few trees stand close to 摘星樓 and hide it.
- **enemies**: use `XX.arch.buildings` (`r`) to keep spawns out of structures; the arena centre (r 6.4) is a raised
  dais with a sword collider (r 1).
- **atmosphere**: `XX.arch.lights` is available for extra glow / fireflies; arch already draws halos and pools, so
  avoid a second glow on the same points.
- **hud / map**: `XX.arch.buildings` has names and positions for map icons.
