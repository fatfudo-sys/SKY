# atmo — 天光雲霧 (sky, light, mist, cloud sea, ambient life, post-processing)

Files: `src/xx/35-atmo.js` (late module; post-processing is in `36-post.js`, [post.md](post.md)), plus sky / fog / light edits in `src/engine.html`, every one marked
`[XX atmo]` and gated on game mode through the build-time constant `XA = XXG()` (`#dev` keeps the demo look).

## What it does

- **Light + sky palette.** `XX.atmo.light(L)` (called first in `updateLight`) owns the whole light state in game: sun / moon direction, the hand-over
  between them, and a palette keyed by the **altitude of the sun** (`KEYS`, −17° … 83°; `AM` tints mornings). Every hour is continuous, 24 → 0
  included. Direct sun follows the air mass (white at noon, gold at 12°, orange at 2°), then rose / blue hour and a dim, nearly neutral moonlight
  scaled by the phase. Clock, sun and moon: `docs/modules/day.md`.
- **Sky base.** `skyBase()` (COMMON): zenith → horizon gradient, Mie glow and aureole around the sun, Belt of Venus opposite, moon glow. Sky, fog, water
  reflection and cloud sea all use it. Clouds, stars and moon: `36-sky.js` (`day.md`).
- **Aerial perspective + height mist.** `fog()` (COMMON): haze thinning with height, bluish in-scatter near and horizon colour far away, plus the mist
  layer resting on the cloud sea with a soft knee (thin mist stays thin: the lake is no longer white). Every shader that calls `fog()` gets it.
- **Cloud sea.** One fullscreen pass in `XX.drawFxLate` at `XX.world.cloudSea.y`: a stratocumulus relief marched in the baked noise of `36-sky.js`
  (units 20 / 21 / 24), soft terminator, billow self-shadow, shadows of the cumulus above, forward glow, vapour between the billows, fade into the
  sky. Under it (青州 lower world) the same noise makes a broken ceiling. Between the spires: a thin ray-marched mist slab (high+) or sparse
  planes (low / med).
- **Lower world (青州).** The same pass draws a thin altocumulus veil overhead (at most 54 % opaque) in front of the cumulus of the sky dome. Its lookup bends like a shell
  (`H/(rd.y+.38)`): a flat ceiling only 130 m up was drawn out into streaks near the horizon.
- **Ambient life** (stateless instanced sprites animated in the vertex shader, wrapped around the camera; they use
  **no** engine particles): 320 petals, 150 spirit motes (靈光), 27 distant birds in 3 flocks, 28 mist puffs at the
  waterfall bases. Colours and densities follow `XX.zone` (id `maple` / `bamboo`, else kind `safe / scenic / wild /
  boss`). In addition, gold / maple / blossom trees within 46 m of the player shed real leaves through the engine's
  `spawnPart` kind 1 — capped at about 110 live, and skipped when `parts.length > 2300`.
- **Post**: see [post.md](post.md) (`src/xx/36-post.js`).
- **Water**: the scattering colours in `waterFS` are jade-teal in game; wind is calmed to 0.38.

## Public API — `XX.atmo`

| Member | Meaning |
|-|-|
| `XX.atmo.set({...}) -> cfg` | change knobs (unknown keys ignored, numbers / booleans coerced). `tod` (hours) is accepted too. |
| `XX.atmo.get() -> object` | copy of the knobs plus `tod`, `preset` and `mode` (`'flow'` or the held preset). |
| `XX.atmo.preset(name) -> bool` | `'dawn' \| 'morning' \| 'day' \| 'dusk' \| 'night' \| 'mist'`. Resets the weather knobs (`fog, mist, wisps, cloud, bloom`) and applies the preset. `false` for an unknown name. Emits `'atmoPreset'(name)`. |
| `XX.atmo.timeMode([name]) -> bool \| string` | `'flow'` = the running clock (default), a preset name = that hour, held. What 選單・天色 calls. |
| `XX.atmo.presets` | the preset table (add your own: `{tod, fog, mist, wisps, cloud, bloom, ...}`). |
| `XX.atmo.current` | name of the last preset applied (default `'flow'`). |
| `XX.atmo.cfg` | live knob object (prefer `set`). |
| `XX.atmo.keys` | palette key list `{alt,zen,hor,horSun,sun,cl,amb,mist,fogK,mistK,lamp,sat}` — edit in place to retune. |
| `XX.atmo.palette` | palette of the current frame (same fields + `disk`, `night`). Read-only. |
| `XX.atmo.lamp` | 0..1 "lanterns should be lit" (0 by day, ~0.6 dawn / dusk, 1 at night). For arch / hud. |
| `XX.atmo.night` | 0..1 engine night factor of the current frame. |
| `XX.atmo.weather(mode[,snap]) -> bool` | `'auto'` (6-minute cycle: cloud cover ±.29, valley haze) `\| 'clear' \| 'cloudy' \| 'fog'`. |
| `XX.atmo.wantHDR() / isHDR()` | HDR wanted (post+film+tier≥high, hysteresis on governor flips) / currently active. |
| `XX.atmo.quality() -> 0..3` | effect tier derived from the engine quality (`low, med, high, ultra`). |

Event: `XX.on('atmoPreset', name => …)`.

### Knobs (defaults)

`enabled true` (false = engine's analytic sky, no mist, no cloud sea, no post), `fog 1` (aerial density),
`mist 1` (height-mist density), `mistFalloff 15` (m), `cloudSea 1`, `wisps .65`, `wispY 30` (m above the cloud top),
the post knobs (`post film bloom contact dof exposure adapt …`: [post.md](post.md)),
`petals 1`, `motes 1`, `birds 1`, `leaves 1`, `fallMist 1`, `cloud .44` (sky cloud cover → `S.cloud`),
`cloudShadow .55` (cloud shadows on the land). The old `cycle` / `cycleSpeed` / `seaTex` knobs are gone.

### Quality scaling

| engine quality | cloud sea | sprites |
|-|-|-|
| low | 5 relief steps, no self-shadow | 50 % |
| med | 9 steps, self-shadow | 80 % |
| high / ultra | 14 steps, detail, mist slab | 100 % |

Cost at `high`: 1 fullscreen blended pass (cloud sea), 4 instanced sprite draws (≈ 525 quads); post: see post.md.

## Engine edits (`[XX atmo]`)

- `const XA = XXG()`; COMMON uniforms `uXA` (mist top y, mist density, 1/falloff, painted-sky amount) and `uXAMist`
  (mist colour); `setCommon` uploads them from `L.xa` / `L.mist` (defaults set in `updateLight`, so nothing breaks
  without this module).
- `skyBase`, `fog`, `shTint`, `cloudSh` (cloud shadows, wrapped around `treeSh` / `treeSh1` by macro) in COMMON; `cloudD`, cloud colour and the below-horizon colour in `skyFS`.
- terrainFS: the world module's under-cloud fade now targets `uXAMist`.
- waterFS: jade scattering colours.

For other shader authors: just call `fog(col, worldPos)` as documented — the mist is included. Do not declare
`uXA` / `uXAMist` yourself (they are in COMMON).

## Verified

- Build + headless run: no load errors, no `XX.errors`, loop alive, at engine quality `high` and `low`.
- Presets `morning, dusk, night, dawn, mist` switched at run time; `set({post:false})`, `set({enabled:false})`,
  the day cycle and an unknown preset name exercised without errors.
- `#dev` (demo mode): no errors, demo sky / fog unchanged.
- Relative cost under the software rasteriser, quality `low`, 960×540: 2662 ms per frame with everything on, 2583 ms
  with `post:false`, 2474 ms with `enabled:false` — the whole module adds about 8 % there (post about 3 %).
- Screenshots (1280×720, quality `high`) from the world module's viewpoints plus variants, in `.shots/final/`:
  `atmo_spawn_vista.png`, `atmo_stairs_from_gate.png`, `atmo_waterfall_lake.png`, `atmo_boss_arena.png`,
  `atmo_aerial.png`, `atmo_overview_top.png`, `atmo_cloudsea_lookdown.png`, `atmo_rim_morning.png`,
  `atmo_rim_dusk.png`, `atmo_rim_night.png`, `atmo_spawn_dusk.png`, `atmo_spawn_night.png`.

## Known gaps

- Frame rate was only observed under the software renderer (~1 fps regardless of settings); the real-GPU cost of
  the cloud-sea pass (up to ~50 noise lookups per covered pixel at `med`+) and of the post chain is unmeasured.
- The water surface is not in the scene depth, so a cloud-sea pixel can never be hidden by water alone (not an issue
  with the current map: every water body has terrain under it above the cloud top).
- Waterfall mist puffs use `W.fallImpact` / `W.waterfalls` at load; falls added later are not picked up.
- Settings are not persisted (the hud may store `XX.atmo.get()` and re-apply it with `set`).

## Requests to other modules

- **arch**: light lanterns / windows from `XX.atmo.lamp` (0..1) and give them emissive colours above ~0.85 so the
  bloom picks them up; all structures should go through `fog()` so they sit in the mist.
- **hud**: a 畫面 settings group could expose `XX.atmo.set({post, bloom, vignette, petals, motes, cloudSea})` and the
  presets (suggested labels: 破曉 dawn, 晨光 morning, 白晝 day, 黃昏 dusk, 月夜 night, 霧隱 mist).
- **combat / fx**: additive VFX brighter than ~0.8 already bloom; avoid stacking a second glow pass.
- **world**: the main fall reads as a flat teal ribbon from the spawn vista; a brighter, whiter lower third would
  blend better with the mist at its foot.
- **quests / story**: `XX.atmo.preset('mist' | 'dusk' | 'night')` is cheap to call for set pieces (boss arena at dusk…).
