# trees — 樹木與竹（真實枝幹結構、葉簇圖集、遠景替身）

Files: `src/xx/31-trees-gen.js` (pure CPU generator, runs in Node too), `src/xx/31-trees-gl.js` (atlases, shaders, LOD,
shadows). Game mode only: they replace `SRC.treeVS/treeFS/treeDepthFS`, `buildTreeMesh`, `bakeLeafAtlas`, `drawTrees` and
`smTrees` at load time; `#dev` keeps the engine's old demo trees. `trees[]` records, their positions, scale, collision
(`solid.md`) and `treeMeshes[type].H` (spell hit height 7.2 / 9.5 / 10.5) are unchanged.

## Species

`kindOf(t)` maps a record to one of 12 meshes (cached on the record as `_k,_v,_kt`):

| `type` | tint (`floor(seed)`) | mesh |
|---|---|---|
| 0 | 1 / 2 / 3 | ginkgo / maple / blossom |
| 0 | other | camphor, camphorB; `s > 1.5` → ancient (leaves half as large on the card, so giants keep their scale) |
| 1 | 4 | bamboo |
| 1 | other | willow within 25 m of water (青州) or at 碧玉湖, else sweetgum (tint 1 = yellow) |
| 2 | any | pine / fir by random share; `s > 1.75` → firBig |

`XX.trees.add({kind,x,y,z,s,rot,seed})` places a tree that has no `trees[]` entry (the caller owns the collision; below
y -40 it is only drawn in 青州). 青溪坊市 uses it for its riverside willows.

## Geometry (31-trees-gen.js, `XX.treeGen`)

- Skeleton: guided bole and limbs, then space colonisation inside ellipsoid lobes; girth from the pipe model; the step at the
  fork is melted into a taper, limbs start in a collar inside their parent, root flare, surface roots, knots, short snags.
- 48-byte vertex: position, pivot (cards) or straightened bark coordinates (wood), normal + occlusion, tangent + rank,
  bitangent + seed, uv, part / flex / phase / along. Occlusion comes from a voxel density of the crown.
- Index buffer: 3 blocks `[wood LODn][all cards]`. Cards are shuffled: any prefix is a thinner version of the same crown, and
  the vertex shader enlarges the remaining cards (`f^-.45`), so the level changes without a jump.
- `spray(layer, variant)` models a shoot from single leaves (10 layers × 4 variants). Shoots have their own depth and tone.

## Rendering (31-trees-gl.js)

- Unit **28** `uLeafT`: spray array (normal.xy, tone, alpha; tone < .17 is twig wood). Unit **29** `uImpT`: impostors, 8 azimuths ×
  3 elevations per mesh. Both stay bound: sample them, never bind over them. Sizes by quality: low 384 / 64, med 512 / 96,
  high 1024 / 128, ultra 1536 / 192 px (`XX.ultraBig`; phones 1024 / 160); re-baked when the tier changes.
- Two programs share `SRC.treeVS`: wood (`progs.tree`, bark) and cards (`progs.treeC`, alpha test before anything dear). All levels of a mesh lie one after another in its
  instance buffer (`flushAll`, `drawPart`); trees are sorted near to far. On Direct3D cards and impostors get a depth pass first (`uA0` = alpha threshold, 1 = depth pass; `perf.md`).
- `leafShade()`: `xmLightT` plus a filtered-light term, so a shaded crown is green and not black. `bark()`: matlib `BARK_PINE`,
  `BARK_BROAD`, `BAMBOO` in straightened coordinates, moss, lichen, soil line; culms get wax and a scar at each node.
- `XX.trees.LOD`: projected height in px (× tier bias) that switches wood level (`p0`, `p1`) and impostor (`imp`, dithered);
  `full` = height with all cards. `XX.trees.SH`: share of the cards that cast shadows per cascade (few, so light gets through).
- Colours: `XX.trees.PAL` (low / high / second hue / transmission / bark). Impostors use the same palette and function.
- After changing meshes or shading compare impostor and mesh at one distance: `XX.trees.LOD.imp = 2000` forces impostors.

Cost vs. the old trees (perf.mjs triangles): high forest +0 %, maple -10 %, bamboo -19 %; low forest -24 %, maple -21 % (low measured with 256 px atlases).
