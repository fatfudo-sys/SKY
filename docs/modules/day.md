# day — 天時：一日夜 = 現實 60 分鐘 (clock, sun, moon, sky)

Files: `src/xx/34-day.js` (clock + astronomy, `XX.day`), `src/xx/36-sky.js` (clouds, stars, moon, cloud shadows, `XX.sky`), the palette in
`35-atmo.js`, `[XX day]` / `[XX sky]` edits in `engine.html`. Game mode only (`#dev` keeps the demo clock and sky).

## The day

Shanghai at midsummer: latitude 31.2° N, declination +23.4°. Sunrise 04:51, sunset 19:01, noon altitude 82°; civil twilight 04:23–19:29.
One in-game day is 3600 real seconds, so the sun is up for 35.4 real minutes and down for 24.6. The sun rises ENE (azimuth 62°), passes south and
sets WNW (298°). World axes: +z north, −x east (as on the minimap).

| who | what the clock does |
|-|-|
| offline save | integrates play time (stops in the pause menu); `{h, n}` is saved in `XX.save 'day'`; a new character starts at 07:00 |
| 仙門連線 save (`XX.save.mode === 'mmog'`) or `XX.mp.online()` | derived from the wall clock (server time when the server sends it): the real minute 0 is midnight, minute 30 is noon, for everybody. `set()` returns `false`: one player can not move the shared sky |
| held (`hold(true)`, a fixed hour in 選單・天色, photo / tests) | stands still, on this client only (also online: it is a view setting) |

Inn sleep offline moves the clock (18:24 or 08:00) and it keeps running. Online the player is healed but the sky stays, and the text says so.

### `XX.day`

| member | meaning |
|-|-|
| `rise`, `set_`, `dawn`, `dusk`, `dayFrom`, `nightFrom` | hours: sunrise 4.85, sunset 19.03, civil twilight, gameplay night (sun 3.6° under the horizon: 19:16 → 04:36) |
| `isNight(h?)`, `nightK(h?)`, `dayK(h?)` | the gameplay night flag and the smooth 0..1 versions. **Use these, never a literal hour.** |
| `sunAlt(h?)` (degrees), `sunDir(h,out)`, `moonDir(h,out)`, `moonPhase()` | astronomy; phase in radians, 0 = full; the moon wanders ±122° so that no night is moonless |
| `set(h)` → bool, `hold(b)`, `held`, `snap()` / `restore(s)` | move / freeze / save and give back the clock |
| `n`, `shi(h?)` (辰時), `hhmm(h?)`, `text(h?)` | day counter and labels |

Events: `newDay(n)` (midnight passed by itself), `nightChange(isNight)`, `todJump(h)` (the hour was set, not reached).
`XX.debug.setTod(h)` sets **and holds** the hour. `S.tod` stays the hour everybody reads.

### What follows the clock, and what a day may give

Changed to `XX.day.isNight / nightK / dayK`: `45-town` (rosters, mist at 5.4 / 19.6), `47-route-build` (lamps, day/night people), `70-enemies` (night spawns, 墨蛛,
night levels), `85-town-life`, `89-ch2-world` (東海夜潮 aura, refreshed on `nightChange`). Lanterns use `XX.atmo.lamp`.

The in-game day used to pass only by sleeping or with the opt-in cycle; now it passes every hour. Rewards that refresh "tomorrow" — the clinic's
limited stock and 靈泉水 — may refresh **at most 4 times per real calendar day** (`DAY_CAP` in `85-town-life.js`), whichever way the day passed.
Limits keyed to the real date (秘境, 修練塔, 青州 people) and the 20-minute hunt window are unchanged.

### UI

`#xhClock` under the minimap: 辰時 07:40 with a sun, or the moon in its current phase. 選單・天色: 自然流轉 (default) or a fixed hour. Saves from before
(`SET.todV !== 2`) whose value was the old default 晨光 move to 自然流轉; any other chosen hour is kept.

## The sky (`36-sky.js`)

- **Cumulus**: ray-marched (Perlin-Worley erosion, sun + sky light stored apart) into a stereographic dome map, a few rows per frame: one map every
  7 s. Two finished maps are cross-faded and slid with the wind, and coloured per pixel with the current light, so colours never lag.
  A jump of the hour or of the cover marches a whole map at once. Tiers: 640² × 36 steps, 1024² × 60, 1408² × 96, 1664² × 120; a software rasteriser gets 640² × 48.
- **Shape and light of the cumulus**: the coverage map gets a grey opening (`opening`, disc of 4 texels, about 500 m) before it is ranked, so nothing narrower than that
  survives as a lone puff at any cover; `n.a` makes its outline ragged. The visible sky darkens thin cloud (`v.r *= mix(.45, 1, …al)`): a rim that is as bright as the body
  reads as a white sticker outline. The forward glow is narrow (near the sun only). Fine wisps bend the dome lookup and fray the edge (mostly the soft `g` channel: the cell noise `a` alone draws a crocheted lace overhead); their coordinate is
  `rd.xz / (y + .35)`, which keeps them round near the horizon, and they drift with the total wind (no jump when a map is replaced). `33-water.js` (`skyR`) repeats the colour formula: change both.
- **March cost**: once less than 40 % of the light is left (`T < .4`) the steps are twice as long and the light march drops its fine octave; this pays for the softer density (same time per map as before).
- **Moonlit clouds**: `PAL.cl` gets half the moonlight (`gradeLight` in `35-atmo.js`).
- **Cirrus**, **stars** (turn around the pole, twinkle, colours), **Milky Way**, **moon** (maria, craters, phase, earthshine), limb-darkened **sun**.
- **Cloud shadows**: every shader that calls `treeSh()` / `treeSh1()` gets them. `cloudSh(p)` in COMMON returns the factor for others. Input is
  `uCS` (8 × 8 coverage samples pinned to the cloud field) and `uCS0`; no texture. Knob: `XX.atmo.set({cloudShadow})`.
- **Texture units 20–24** belong to this module: 20 3-D noise 64³ (R Perlin-Worley, G / B Worley, A Perlin), 21 2-D noise (R stratocumulus relief, G soft fbm,
  B fibres, A billow detail), 22 / 23 dome maps, 24 coverage. 20, 21 and 24 stay bound: other modules may sample them, nobody may bind over them.
- `XX.sky.refresh()` re-marches the dome; `XX.sky.tier = [size, steps, light steps]` overrides the tier (tests); `XX.sky.ok === false` falls back to the engine sky.
