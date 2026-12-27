# post — 影像管線 (ambient occlusion, bounce, shafts, bloom, adaptation, lens, AA, film curve, grade)

File: `src/xx/36-post.js` (split out of `35-atmo.js`; registers the `XX.post` callback `atmoPost`). Knobs stay in `XX.atmo.cfg`.

## Order

`SF.color` (finished frame, display-gamma HDR) + `SF.dt` / `SF.ct` (opaque depth / colour, before water) →

1. **AO** (½ res, `RGBA8`): GTAO from depth, normals rebuilt from the closer neighbour on each axis, radius `aoRadius` (2 m) with quadratic
   step spacing, so 5 cm creases and 2 m corners come from one loop. 4×4 interleaved noise removed by one (med) or two (high+) 4×4 boxes weighted
   by the distance from the pixel's own plane in 1/z. Grass / leaves are found by second differences failing on both axes: their normal leans to
   sky and viewer. Fades with `fog()` transmittance and distance. The pass knows N·L and `treeSh1`, so AO acts mostly on the ambient share of a pixel.
2. In the same pass (high+): **contact shadows** (8 / 12 steps toward `uL`, ≤ .65 m, only on pixels the shadow map says are lit) and **bounce** (mean
   colour of the samples that raised the horizon; the occluded part of the sky is replaced by that light instead of black).
3. **Shafts** (¼ res, HDR only): 14 / 22 steps through the shadow map with `treeSh1` (any shadow implementation behind that function works) + radial
   sky visibility toward the sun; HG phase; depth-aware blur. Strong at low sun, a trace at noon and under the moon. Fully lit air is damped, so
   the result reads as beams, not as a veil.
   Both shaft strengths start from nothing (`sst` on `vol`, `rad`), never at a threshold: haze must not switch on in one frame after sunrise.
4. **DoF** (½ res gather) only while a lens is wanted: `dof:1` = camera closer than ≈ 4 m, or a dialog is open (`XX.ui.talkOpen()`), or `XX.atmo.portrait`; `dof:2` = always.
5. **Bloom pyramid** (¼ → 1/64…1/256): soft-knee threshold on the exposed linear value, Karis-weighted 13-tap down, tent up with normalised blends.
   Alpha carries log luminance → **eye adaptation** into a 1×1 texture (EV in 16 bit, −.40…+.70 stops, .38 at night, faster to dark than to bright scenes, no
   readback). Camera jumps > 25 m, hour jumps and target re-creation meter at once.
6. **Grade** (full res, one pass): AA in range-compressed space (FXAA on edges; speckle that is an extremum on both axes and contrasty detail
   beyond ≈ 12–70 m go through a 3×3 tent; only near, low-contrast texture is sharpened; lone sparkles pulled down, dithered clouds smoothed) → DoF → AO × bounce → shafts → bloom → exposure → film curve (GT toe/linear/shoulder in a slightly narrowed gamut: highlights go to white)
   → foliage chroma limit, blue taken out of open shade, warm lights, moonlight → mood, vignette, sRGB, flash, dither.

Low-res layers are joined with a 4-texel joint bilateral lookup, so silhouettes (hero, eaves, branches) carry no halo. Where water, mist or VFX
changed the frame after the opaque resolve, AO is suppressed.

## Tiers

| tier | AO (slices × steps/side) | contact | bounce | shafts | DoF | bloom levels | AA/sharpen |
|-|-|-|-|-|-|-|-|
| low | – | – | – | – | – | 3, 4 taps | – |
| med (RGBA8) | 1 × 4, 1 blur | – | – | – | – | 4 | yes |
| high | 2 × 4, 2 blurs | 8 | yes | 14 | 22 taps | 5 | yes |
| ultra | 2 × 5, 2 blurs | 10 | yes | 18 | 36 taps | 6 | yes |
| ultra chosen by hand (`HI`) | 3 × 8 at full size, 2 blurs | 20, to 130 m | yes | 40 at ½ size | 90 taps | 6, smooth enlargement | yes |
| governor rung ≥ 1 on high / ultra (`AQ.ao`) | 1 × 5, 2 blurs | 6 | yes | 10 | – | – | – |

All tiers share the curve, adaptation and grade, so changing quality does not change the mood. Without float targets (`SF.hdr` false on high/ultra, or `film:false`) everything
but the shafts keeps working on RGBA8.

## Knobs (`XX.atmo.set`)

`post`, `film` (curve + float targets), `bloom .5`, `bloomThresh 1` (display level after exposure), `contact 1` (AO strength; 0 = AO, bounce and contact shadows off), `aoRadius 2`,
`contactShadow 1`, `bounce 1`, `shafts .68`, `dof 1`, `aa 1`, `sharpen .2` (skipped while FSR runs its own RCAS), `exposure 1`, `adapt 1` (0 = fixed exposure), `grade 1`,
`sat 1.02`, `vignette .16`, `shockwave`.

API: `XX.atmo.post.state()` → `{tier,hdr,levels,ao,shafts,lens,draws}`, `XX.atmo.post.meter()` (adapt at once: call after a scripted cut), `XX.atmo.portrait = true|false`
(ask for the portrait lens), and as before `XX.atmo.shockwave / flash / skyMood / fxPostState / wantHDR / isHDR`.

## For shader authors

- Write the usual display-gamma colour; values above 1 are fine. White plaster in full sun should sit at ≈ .85–.95; lamps, magic and glints at 1.3 and above: that is what glows.
- Do not add screen-space tricks, vignettes or fake contact blobs for things that are in the depth buffer.
- Texture units 22, 23 and 25–31 belong to this module and are cleared after the chain; units 0–19 are never touched (7 is used while targets are created).

## Measured

- Cost against the previous chain (`perf.mjs`, hall / spawn / town): draws in post 7 / 11 / 16 / 18; fsMpx (blits included) low 0 %, med +8 %, high +12…15 %, ultra +12…15 %.
  Real GPU milliseconds were not measured (software GL only).
- Shimmer (state frozen, camera moved by ⅓ pixel, share of pixels changing by > 32 levels; maple / hall / forest at high): now 1.42 / .75 / .38 %, previous chain
  1.44 / .38 / .32 %, previous chain with its far DoF off 2.31 / .99 / .46 %. The old numbers came from blurring the whole distance; raising `sharpen` to .45 brings
  the shimmer back.
- `FSR_RCAS` in `engine.html` limits its overshoot to 12 % of the local range (one-pixel tile joints used to turn into black dots).
