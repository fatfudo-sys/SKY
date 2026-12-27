# nodes — things to gather, grow, catch and open (`src/xx/76-nodes-geo.js`, `src/xx/77-nodes.js`)

`76` writes the shapes (near and far level of each kind), `77` draws them. Positions, radii, prompts, drops and timers stay with their owners
(85 town gathering, 91 ore / herbs / koi, 95 farming, 99-saga-*, 99-secret-realm, 62 機緣, 88 chapter 1): they only push a figure into `XX.enemySys.figures`.
`buildInstances` in `70-enemies.js` offers every figure to `XX.nodes.take(e, cx, cz)`; `true` = drawn here. The old primitive versions are gone.

## Models (`T.model`) and figure fields
| model | drawn as | fields |
|---|---|---|
| `ore` | `oreV` broken outcrop with a slanted vein and lumps of ore, or `oreC` with prisms growing out of a crack | `ore: 'iron' 'copper' 'jade' 'ice' 'crystal'`; without it the name `nm`, then `cmf.vfxCol` decides |
| `gwood` `gbamboo` | log pile; seven canes with stumps of earlier cuts | |
| `gherb` | `herb0` 桔梗, `herb1` 野菊, `herb2` 艾草 — by `nm`, else by position | `nm` |
| `spiritherb` `lingzhi` `lotus` `berry` | 七葉一枝花, reishi on a rotten stump, lotus (with a stone basin when it stands on land), berry bush | `cmf.vfxCol` |
| `cropPlot` | bed 2.2 m + nine plants of the crop's own kind (table `CROP`): sprouts, half grown, ripe | `unlocked elCol watered stage crop` |
| `koi` | swims just under the surface whatever `y` says (the lake bed is its floor) | `cmf.vfxCol` (green ≥ .6 = 黃金, else 紅白) |
| `chest` | boards, iron straps, bronze lock; lid turns up when `open` | `open`. Used at the saga's look spots whose name has 箱 / 匣 |
| `note` `flag` `bloom` `bush` | quest things that had only a prompt (table `QO`: interactable id → model); `bloom` and `bush` also wild herbs (99-s-field-5-wild) | `col` |
| `leafy` | low leafy clump (wild mint) | `cmf.vfxCol` |

`hide = true` means *gathered*: parts marked `g 1` shrink away and stone, stump, roots and cut canes (`g 2`) stay; when it is cleared they grow back.
A figure with `dead` is not drawn. A short four-pointed glint and a soft gleam running over the object say "can be picked" (`XX.nodes.cfg.glint`, 0 = off); no glow, no light.
Grass is kept out of the beds through the engine's cut map.

## Adding a kind
Add a function to `K` in `76` (argument `f` = far level, aim for 5–15 % of the triangles) and its name to `MODEL` in `77`. `pen(part, colour, {g, tr, a, b, bn, sw})` sets the state, then
`leaf tube lathe ball rock prism box disc` draw with it. `g` 1 harvested, 2 cut to a stub, 3 only on land; `tr` translucency; `b: 255` multiplies the colour by the instance tint;
`bn` 1 fish, 2 lid, 3 flag. Parts = branches of the fragment shader; hard parts use the material library with uv in metres.

## Cost
One instanced draw per kind and level in the main pass and in shadow cascades 0–1 (far level in cascade 1, nothing beyond 24 / 34 m), none in the mirror.
Near level below 48 / 14 / 9 / 4 m (ultra / high / medium / low). Meshes are built one by one after boot, or when first needed.
`XX.nodes.stats {inst draws tris shDraws buildMs built}`.
Measured on ultra at 1920x1080 against the primitive version (`tools/perf.mjs`, views `farm` / `oreGrove` / `hall`): draws 276 → 268, 408 → 403, 467 → 467; triangles 7.74 → 7.75 M, 8.53 → 8.54 M, 7.85 M unchanged; JS per frame the same.

## Testing
Quest things follow `it.off` once every 16 rendered frames, so a still taken after fewer frames can miss them. Their height is the floor under the roof (`floorY`), not the interactable's own `y`.

## Timers and saves (regression test of round 4)
- There is no `XX.every`. Periodic work is `XX.reg('tick', fn)` with its own accumulator. Until round 4 four callbacks hung on the missing function and never ran:
  respawn of ore / herbs / koi (`worldGatherEcoTick`, 28 s / 45 s), the walk of the wildlife (`worldGatherWildlife`) and the growth steps of a bed
  while nobody touches it (`farmTick`), and the refresh and closing of the 探靈 panel (`auraTick`). A fifth, `xvfxAmbient` in 66 (idle sparkles), is still off on purpose: it would cost particles.
- `XX.townLife` checks a loaded bag before the later modules have added their items (99-dantian, 99-zdan, 99-secret-realm, monster cores). Unknown ids now wait in `state.late`
  and `lateBag()` puts them back once the id exists; before, they were deleted at every page load.
- `XX.debug.step` does not decay `HIT.stop` (the renderer does): set `HIT.stop = 0` in a test that waits for timers.
- Quest places on the plain (`freeAt` in 99-saga-1-engine) avoid water, buildings, trees and anything `XX.solid` blocks.
