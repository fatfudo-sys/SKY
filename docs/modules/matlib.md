# matlib — shared material library

Files: `src/xx/06-matlib.js` (early: layer table, bake shaders, `window.XM_GLSL`), `src/xx/11-matlib-rt.js` (bake, binding, gallery).
Engine hooks (marked `[XX matlib]`): sampler units in `program()`, one line in `setCommon`, one awaited call after `XX_ready` in the boot block.
Contract: `docs/VISUAL_SPEC.md` §1.

## Use it

```js
const FS = `${window.XM_GLSL}   // after COMMON (program() adds COMMON); safe to include twice
in vec3 vW; in vec3 vN; out vec4 o;
void main(){ vec3 N=normalize(vN), V=normalize(uCam-vW); float d=distance(uCam,vW);
  XMat m = xmTri(ROCK_KARST, vW, N, 0., d);                       // 0. = natural size
  vec3 c = xmLight(m.alb, m.n, V, vW, m.rough, 0., m.ao, treeSh(vW,N));
  o = vec4(fog(c, vW), 1.); }`;
```
`setCommon(p)` binds units 16 / 17 and sets `uXmQ`. Nothing else to do. Shadow lookups use the **geometric** normal, lighting uses `m.n`.

| GLSL | |
|---|---|
| `XMat{alb,n,rough,ao,h}` | display-referred albedo, world normal, perceptual roughness, AO, relief 0..1 |
| `xmTri(L,p,N,tilesPerM,dist)` | triplanar; `tilesPerM<=0` = natural size `1/XM_SD[L].x` |
| `xmUV(L,uv,N,T,B,dist)` | `uv` in **tiles** (metres / `XM_SD[L].x`), v along the grain / up |
| `xmUVg(L,uv,g1,g2,N,T,B,dist)` | same with explicit `dFdx/dFdy(uv)`: use it when uv jumps (fract, per-piece offsets) or inside a branch |
| `xmBlocks(L,m,size,bond,joint,N,T,B,dist)` | masonry, slabs, boards of any size; `m` in metres, `bond` .5 = running bond, `joint` in metres; sets `xmJ` (joint mask), `xmId` (random id per unit) |
| `xmMix(a,b,w,sharp)` | relief-aware blend (moss on rock, snow on tiles); sharp 1 soft … 8 crisp |
| `xmTint(m,L,base)` | keeps the material's detail, takes your colour |
| `xmMetal(L,m)` | metalness of `METAL_GOLD/METAL_BRONZE/IRON` (rust, patina, bole = 0) |
| `xmLight(alb,N,V,P,rough,metal,ao,sh)` | sun GGX + diffuse, hemispheric ambient, ground bounce, sky reflection |
| `xmLightT(alb,N,V,P,rough,ao,sh,trans)` | the same plus light through thin matter; `trans` = transmitted colour (leaf ≈ `alb*vec3(1.1,1.2,.6)`, paper/silk ≈ `alb*.6`) |

`xmEye` (global): set it to `normalize(uCam-P)` before `xmUV/xmUVg/xmBlocks` to get parallax there at `uXmQ` 2; `xmTri` does it by itself.
Derivatives are taken at the top of each function, so call them outside non-uniform branches, or use `xmUVg` with gradients taken outside.
Add emissive and lamp light after `xmLight`, before `fog`.

Per-layer numbers come from the uniform block `XmTab` (binding 3): `XM_SD[L]` tile size and relief depth in metres, `XM_AT[L]`, `XM_MEAN[L]` mean albedo and roughness.
`program()`, `programH()` and `setCommon()` connect it (`XM_tab(p)`); a program linked by hand must call it too. They must not go back to constant arrays: `perf.md`, *Direct3D*.

## Rules for other shaders

- WebGL2 guarantees 16 samplers in a fragment shader. COMMON declares many, only used ones count: keep **used samplers ≤ 16 including `uXmA`,`uXmN`**.
- Any `sampler2DArray` must be registered in `program()` (default unit 0 holds a 2D texture → every draw fails).
- WebGL forbids `cond ? xmTri(...) : xmUV(...)` (ternary on a struct): use `if / else`.
- `build.mjs` strips indentation inside shader strings: a `FS.replace('  exact line\n', …)` works in `look` and silently fails in `dist`. Match with a regex and check the result.
- Pieces whose uv does not vary along one axis (e.g. the railing panels of `40-arch.js`) smear: test the length of T / B or use `xmTri`.
- `ASHLAR` and `PLASTER` have no joints: use `xmBlocks`. `BRICK_GREY`, `WOOD_PLANK`, `SCALES`, `FEATHER` have aligned units, so anti-tiling only shifts by whole units.
- Directional layers (`WOOD_*`, `BARK_*`, `BAMBOO`, `THATCH`, `FUR_SHORT`, `CHITIN`, `FEATHER`, `ROCK_STRATA`): with `xmTri` the grain runs along world Y on walls, along Z on floors. For beams lying sideways use `xmUV`.

## Quality

| tier | array size | `uXmQ` | |
|---|---|---|---|
| low, software boot, unsupported (< 18 units) | none | 0 | flat measured mean colour + macro drift, no texture read |
| med; governor level ≥ 2 | 256² (governor keeps 512²) | 1 | one read pair per plane, hard triplanar weights, no parallax |
| high | 512² | 2 | anti-tile cross-fade, parallax within 2.8–4.8 tiles |
| ultra | 1024² (`XX.ultraBig`, else 512²) | 3 | as high, parallax and normals to twice the distance; anisotropy 16; 363 MB instead of 91 |

Normals fade into roughness: the mip chain widens roughness by the lost normal variance, and beyond 34–52 tile sizes the normal read is skipped.

## Runtime API (added to `XX.mat`, the matrix helpers there are unchanged)

`XX.mat.L` name → index · `.names` · `.size[i]` · `.mean[i]` · `.ready` · `.q` · `.stats` (`res, ms, cpuMs, mb, bakes, bad`) · `.bakeNow()` synchronous bake ·
`.gallery(true|false|'ROCK_KARST,ASHLAR')` wall of slabs + spheres on the plaza at (0,-22), look from z ≈ -33.5, y ≈ 153.

Bake: at boot behind the loading screen (「研磨材質 n / 34」) for med and better, if a program compiled by then uses the library; otherwise one layer per frame, starting when a program that uses the library is drawn.
`XX.setQuality()` marks the next use as synchronous, so screenshots are never half baked.

## Demo

`XX.arch.cfg.matDemo = true` (default **false**) draws roof tile, ashlar and timber of `40-arch.js` through the library; the variant is compiled on first use only.

## Changing a layer

Edit `M.<LAYER>` (periodic over uv 0..1: noise periods are whole numbers of cells) and its row in `T`. The mean colour and roughness in `T` must be the
**measured** values of the baked layer: `XX.mat.measure()` returns them. `GAIN` holds the final exposure of the dark layers.

## Measured (SwiftShader, 4 shared cores)

Full bake 512²: 4.2-12 s depending on machine load; 256²: about 6 s under load. Memory 90.7 MB (512²) / 22.7 MB (256²). A real GPU was not available; expected
well under a second plus shader compilation. Hall view with `matDemo` on: +1 % frame time at high, +19 % at med (single noisy software run).
