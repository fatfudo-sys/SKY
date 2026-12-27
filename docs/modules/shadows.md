# Shadow cascades (`src/engine.html`, regions COMMON "shadow" and "real-time shadow cascades")

One depth `sampler2DArrayShadow` on texture unit 3. The GLSL names did not change: `treeSh(p,n)` (soft) and `treeSh1(p,n)`
(cheap, also per vertex in the grass) return 1 lit … 0 shaded and pick the level themselves.

| layer | content | half extent low / med / high / ultra | redrawn |
|---|---|---|---|
| 0 | near | 38 / 15 / 14 / 14 m | every frame (`low`: every 2nd, `SM.every`) |
| 1 | mid | – / 48 / 50 / 54 m | every 4 / 3 / 3 frames, plus `AQ.sm` (governor); at 極 (`XX.ultra()`) every frame |
| 2, 3 | far, two copies | – / 170 / 200 / 220 m | when the light turned .07° or the view moved 6 %; one caster group per frame, then a ⅓ s cross-fade |
| 4 | terrain shade (two tiles) | whole map | with the far copy it belongs to |

極 chosen by hand (`XX.ultra()`): 18 / 80 / 340 m at 4096 px (`SMU`; texels 9 mm, 4 cm, 17 cm), 32 more taps where a pixel lies in a penumbra; phones keep the old extents (`SMU0`). `initTreeSM` runs again by itself when `ultra()` changes.

Map size 1024 / 1536 / 2048 / 2048 (自動). `low` has layer 0 only and looks and costs like the old single tree map (plus hero and buildings;
people and creatures keep their blobs there, `c.low`).

- **Terrain shade**: layer 4 stores for each map cell the height below which the land towards the light hides it (a height-field
  march in a fullscreen pass). Mountains so shade valleys at any distance without drawing terrain into the maps. It keeps 30 %
  (high sun) to 60 % (low sun) of the direct light: the sky around the sun still glows over the ridge (`SM_GLOW`). Another height field (青州 plain) registers in `XX.shadowTerrain`.
- **Filter**: med 8 rotated Vogel taps; high / ultra 6 blocker taps on the mid level (skipped beyond it) + 16 taps in rounds of 6, 5 and 5 — when the first six agree the pixel is plain sun or plain shade and the rest is skipped — whose radius follows the caster
  distance (`SM_TAN`, cap `SM_PEN`). Every tap goes to one of two levels by dither, so level borders dissolve at constant cost.
  Bias = normal offset + receiver plane + `polygonOffset(1,1)`.
- **Stability**: the texel grid is pinned to a world point near the player, so a turning sun does not sweep it. A clock jump, teleport or
  quality change redraws everything at once.
- The moon casts at night (same `L.dir`).

## Casting from a module

```js
let sp = null;
XX.drawShadow.push(function mineShadow(c) {            // once per level redraw; register at init, any time after 00-core
  if (c.i > 1) return;                                 // 0 near, 1 mid, 2 far — small and moving things stay out of 2
  if (!sp) sp = XX.depthProg(MY_VS, 'mineShadow');     // your VS + a depth-only FS; use program() yourself for alpha tests
  gl.useProgram(sp); setCommon(sp);                    // VP is already the light matrix
  gl.bindVertexArray(vao);
  for (const o of objs) if (c.vis(o.x, o.y, o.z, o.r)) { /* uniforms */ gl.drawElements(…); }
});
```

- `c = {i, mat, x, y, z, r, texel, low, vis(x,y,z,radius)}`; `XX.shadowFS` is the depth-only FS source.
- Colour writes go nowhere; blending is off, culling is off, polygon offset is on. Do not bind framebuffers or change the viewport.
- The pass runs **before** the main pass. Instance lists staged in `XX.draw` are last frame's: fine for people and creatures. Cull such lists
  with `XX.shadowSees(x,y,z,r)` instead of `XX.sphereVisible`, or shadows vanish when their caster leaves the screen.
- The far level caches: a static building that appears or disappears needs `HIT.ver++` (or `SM.dirty=true`) to refresh at once.
- A callback that throws three times is switched off and logged as `drawShadow:<label>`.

Registered: `arch:shadow` (all 40-arch chunks: 主峰, 登仙階, 煙雨鎮, 鹿鳴古道 …), `town:folkShadow`, `route:figShadow` (+ `XX.figKit.shadow(c)`),
`route:underShadow` (undergrowth, near level, high / ultra),
`enemiesShadow`, `combatDummyShadow`, `qingming:shadow`. The engine draws trees, rocks, props, models, dev buildings, the raft and the hero.

Fakes that remain: hero / figure / creature blobs at about half strength as contact darkening (full on `low`), arch contact quads at
half strength, `castShadow` for `S.balls`.

`shTint` is nearly neutral when cascades are on (whole streets lie in shade; the old blue was meant for tree spots).

Measured (high, natural clock, 90 frames per place): 34–37 draws and 0.10–0.22 M tris per frame in the shadow passes on average; a full
redraw after a jump is about 100–120 draws and 0.9–1.25 M tris.

Debug: `S.treeSM=false` (all off), `S.noHor=true` (no terrain shade), `SM.st.draws` (draws of the last pass), `SMF` (far refresh state).
