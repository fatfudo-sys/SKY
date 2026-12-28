# mobkit — the creature kit (`src/xx/71-mobkit.js`, `72-mobkit-anim.js`, `72-mobkit-gl.js`, `73-mob-materials.js`; creatures in `72-mobs-*.js`, `73-mob-beasts.js`, `74-mob-spirits.js`, `75-mobs-armoured.js`)

`XX.mobKit` turns a written description of an animal — bones, muscles, coat, pose — into a skinned, furred or scaled creature at runtime.
No assets: the body is a blended distance field meshed once when the game starts, the materials are shader code.
`70-enemies.js` keeps all behaviour, timing, hit radii and telegraphs; the kit only replaces what is drawn.

```
def.body(b)  bones + volumes + hard parts          → octree surface → weights, AO, comb field → 3 LODs      (once, time-sliced)
def.coat(v)  colour, markings, fur, wetness        → paint buffer per variant                              (once per variant)
def.pose(r, A, e)  joint rotations, gait helpers   → bone matrices                                         (every frame per creature)
```

A type is drawn by the kit as soon as `KIT.register(modelName, def)` exists **and** its body has been built. For a model that still has an old primitive version in
`MODELS` (`70-enemies.js`) that one is drawn until then. Models without one (all mammals, birds, toads) stay hidden for the moment their body needs: `KIT.want` puts a body that
is in view first and gives the build `KIT.hurry` (9) instead of `KIT.budget` (3.5) ms per frame. If the kit itself cannot run, `mPlain` draws a plain body of the creature's size.

## Conventions
- Model space: metres at scale 1, feet at y = 0, **+Y up, +Z forward, +X = the creature's left**. Give coordinates for the left side inside `b.mirror()`.
- Colours are display-space albedo 0..1. Real animals are duller than you think: the tiger's orange is `[.735,.445,.195]`; nothing alive is above .9 or below .04.
- Rotations: Euler Ry·Rx·Rz, right-handed, about the **model** axes. `+rx` turns the nose / a hanging limb's front **down**, `-rx` up; `+ry` left; `+rz` lifts the left side. All bones have an identity rest rotation, so the same signs hold for every bone (or give a bone its own axes with `frame`).
- Match `T.h` / `T.r` of the type by eye (`look.mjs --mobs`): name labels and hit radii stay as they are.

## Registering
```js
KIT.register('boar', {
  tris: [15000, 4000, 950],   // body triangles per LOD (hard parts come on top); LOD 0 is only reduced when it is > 1.3 × over
  resK: 1.6,                  // copy info.resK from the build log: skips a second extraction
  furMax: .06,                // longest fur in metres; v.fur is clamped to it
  mode: 'fur',                // default surface mode of the body
  noFur: false,               // true: never draw shells (scales, chitin, stone …)
  body(b) {…}, coat(v, V) {…}, pose(r, A, e) {…},
  // optional
  hardPaint(o, V) { return { col: … } },          // recolour hard parts per variant (o = the options given in body)
  variants: { '': {}, qz_iron_boar: { … , scale: 1.1, eye: { iris: […], glow: .3 } } },   // key = enemy type id; the object arrives as V
  variantOf: e => key,                             // when the variant does not depend on e.type
  keep: (x, y, z) => 2,                            // extra importance in the LODs (faces)
  skin: (x, y, z, w, boneIndex) => {},             // edit the automatic weights w[] of a vertex
  rig: r => {},                                    // add legs: r.addLeg(up, mid, low|null, foot, {ph, front})
  fx: (e, A, g) => {},                             // extra effects with the old primitives: g.gat(g.SPH, x,y,z, sx,sy,sz, col, em, alpha) …
  tipCol: [.8,.76,.7], tipAmt: .5,                 // guard-hair tips (× v.tip)
  sheen: 1, strand: 1.3, furFreq: 21,              // hair gloss, strand sharpness, texture tiles per metre (higher = finer hair)
  wet: .3, relief: 1,      // relief: bump height of skin / pebbles / scales; on fur < 1 evens out the dark gaps between locks (plush, pale coats: rabbit .28)
  aoR: .09, thinR: .022, scale: 1
});
```
`aoR` = occlusion radius, `thinR` = thickness that counts as translucent (`v.thin`). Raise both for large animals.

## body(b) — anatomy
**Context**: `b.mirror(fn)` · `b.with({res, k, tag}, fn)` defaults · `b.group(k, fn)` blend the volumes inside among themselves first, then join with radius k (toes, lips, ears) · `b.xf(at, s, by, fn)` scale everything inside about a point (resize a head without touching its numbers; `v.local(at, s, by)` undoes it in the coat).

**Bones**: `b.bone(name, parent, [x,y,z], {flow, frame})` — `flow` = direction hair / scales lie. `b.bones_('s', parent, points, count)` chain `s0…`. `KIT.quadBones(b, L)` makes the whole standard quadruped (names below) from a table of joints.
Quadruped names: `body hips chest neck neck1 head jaw tail0…`, and with suffix L / R `ear scap hum rad mc pawF fem tib mt pawH`. Elbow = `rad`, wrist = `mc`, knee = `tib`, **hock = `mt`** (points backwards), stifle forward. Put joints where a real skeleton has them; that alone makes it move like an animal.

**Volumes** (smooth union in the order written; bone may be `[a, b]` = weights run along it):
`ell(bone, c, [rx,ry,rz], {rot})` · `cap(bone, a, b, ra, rb, {flat:[axis,f], bulge})` tapered capsule, the muscle and limb tool (`bulge` = extra radius in the middle, **metres**; `flat` multiplies the thickness along an axis) · `tube(bones, pts, radii, {seg, uv:[scalesAround, rowsPerMetre], flat})` along a spline · `box(bone, c, [hx,hy,hz], cornerRadius, o)` · `ring(bone, c, R, r, o)` · `sdf(bone, c, R, fn)`.
Options for all: `k` blend radius, `res` cell size (m), `tag` name used by the coat, **`cut: true`** subtract (nostrils, ear cups, creases), `rot`, `w` weight influence, `sk` softness of the weights.

**Features**: `lidEye(bone, c, r, dir, {open:[w,h], tilt, lid, gaze, iris, sclera, pupil, irisR, glow, lidCol})` eyeball + lids with an almond opening (`pupil` 0 round … 1 vertical slit, −1 horizontal) · `eye(…)` bare eyeball · `mouth(jawBone, [w,y,z] corner, [w,y,z] lips, {gap, tongue})` a real slit, so turning `jaw` opens a mouth · `point(name, p)` anchor for `v.near`.

**Hard parts** (own crisp geometry, rigid or along a bone list): `spike` claw / tooth / horn (`bend`, `ridge`, `flat`) · `rod` whisker, barbel, vine · `ball` · `lathe` · `block` armour plate · `gem` faceted crystal · `strip` hair lock, leaf, feather, cloth tail · `web` fin, wing (`ribs`, `scallop`) · `mesh` your own triangles.
Options: `mode, col, col2 (tip), rough, em, metal, trans, lod` (last LOD that shows it; whiskers and teeth 0, horns 2), `ghost: true` (translucent, late pass).

**Surface modes**: `fur scale pebble chitin skin feather stone wood bamboo bone cloth crystal metal eye fin hair leaf plate`. `pebble` = toad / dragon face, `wood` = bark along the comb direction with moss where `v.mark` is set, `stone` = strata, cracks and moss, `crystal` = inner fractures and glow.

## coat(v, V) — one call per vertex
In: `v.x y z  nx ny nz  ao thin  u v  side`, `v.w(tag)` 0..1 influence of tagged volumes, `v.near(point, r0, r1)`, `v.dist(point)`, `v.n(freq, seed)`, `v.fbm(freq, seed, oct)`, `v.mouth()`, `v.local(at, s, by)` → `v.lx (≥ 0) ly lz`.
`v.metal` 0..1 with `v.mode = 'metal'` (iron plates that are part of the body).
Out: `v.base(c) .mix(c, w) .mul(k)`; `v.mark(c2, value)` a second colour with a **crisp, hair-broken edge** where the interpolated value crosses .5 — pass a ramp (0 far outside, .5 edge, 1 inside), `KIT.math.stripe(phase, width, softness)` makes one; `v.fur` length in metres (0 = bare), `v.lean` 0 stands up … 1 flat, `v.comb(x,y,z,w)` turn the hair, `v.tip` light tips, `v.rough`, `v.em` glowing marking, `v.trans` translucency (ears, webs), `v.mode`, `v.ao`.

## pose(r, A, e)
`A` (from the enemy state machine, unchanged): `t` own clock, `br` breath −1..1, `pull` wind-up 0..1, `hit` strike 0..1 and back during recovery, `ak` attack animation (`bite dash leap sweep slam cast breath rain roar summon`), `fl` flinch, `die` 0..1, `look lookYaw lookPitch` (the player, already faded), `near` (feet use the terrain). **Telegraph timing is in `pull` / `hit`: drive every attack pose from them.**
`r.B.name` → bone index · `r.rot(i, x, y, z)` angles add up · `r.mov(i, x, y, z)` · `r.scl(i, x, y, z)` own skin only (breathing) · `r.spring(target, hz, damping)` secondary motion; call it unconditionally, slots go by call order (24) · `r.place(i, x,y,z, rx,ry,rz)` · `r.st` state `{v, vx, vz, turn, run, ph}`.

| helper (`KIT.anim`) | use |
|---|---|
| `quad(r, A, e, g)` | walk → trot → gallop from the measured ground speed, feet planted by IK on the terrain, spine flex, shoulder blades, head look-at, ears, tail. `g: {walk, trot, stride, lift, bounce, flex, sway, look, tail, tailUp}` |
| `hunter(r, A, e, g)` before and `hunterFeet(…)` after `quad` | bite, pounce, paw sweep, roar, flinch, death for four-legged hunters. `g: {crouch, h, rr, jaw, lunge}` |
| `biped(r, A, e, g)` | legs of a two-legged walker (`def.rig`: `r.addLeg('thighL', 'shinL', null, 'footL')` …); returns the state with `.arm` (swing) and `.bob` (add to the hips). `g: {stride, lift}` |
| `multi(r, A, e, g)` | any number of legs (spider 8, beetle 6): `r.addLeg('c0L', 't0L', null, 'f0L', {ph: 0 or .5})` in `def.rig`, `ph` = alternating group. `g: {stride, lift, duty}`; add `r.st.gm` to the trunk height on slopes |
| `serpent(r, A, e, g)` | a chain laid along a curve, front part raised by `g.th(i, u)`; returns the neck end for `r.place(head…)` |
| `fall(r, A, bone, h, rr, side)` | collapse on the side |

**Feet and ground.** All sizes inside a pose are in model units; `s.fs` (set by `KIT.add`) is the full scale `e.sc × def.scale × variant scale`: use it, never `e.sc`, to go to metres. The stance of a leg covers exactly `duty × stride`,
so planted feet do not slide; when the leg is too short for that, `duty` shrinks, not the sweep. `r.floor(x, z)` = ground height under a point of the creature. Models that place their own feet (toad, hare) call
`AN.slope(r, A, e, span)` and `AN.settle(r, A, e, bone, k)`: feet on the terrain, soles and trunk along the slope. While `AN.fall` runs, `r.lying` keeps lower legs and tails (`r.soft`) on the ground.
`hunter` bites with the mouth wide open from the end of the wind-up to 60 % of the strike and shut at its end; after a pounce `s.rk` fades the gait out so that it does not run on on the spot.

The dissolve starts after 32 % of the death time, so the fall is seen first. A type can change both: `T.dieT`, `T.dieDis` (enemies.md).

## A small complete example
```js
const XX = window.XX, KIT = XX.mobKit; if (!KIT) return;                 // src/xx/72-mobs-something.js
const { sst } = KIT.math;
KIT.register('piglet', {
  tris: [9000, 3000, 800], furMax: .03,
  body(b) {
    KIT.quadBones(b, { body: [0,.36,0], hips: [0,.38,-.2], chest: [0,.37,.12], neck: [0,.39,.22], neck1: [0,.40,.28], head: [0,.41,.33], jaw: [0,.36,.37], ear: [.05,.47,.34],
      scap: [.05,.38,.14], hum: [.075,.28,.19], rad: [.08,.21,.13], mc: [.08,.10,.14], pawF: [.08,.03,.15], fem: [.05,.36,-.22], tib: [.085,.24,-.15], mt: [.08,.13,-.26], pawH: [.08,.03,-.24],
      tail: [[0,.42,-.31],[0,.38,-.37],[0,.30,-.38]], tails: 3 });
    b.with({ res: .014, k: .04 }, () => {
      b.ell('chest', [0,.345,.10], [.10,.115,.16], { tag: 'trunk' }); b.cap(['body','hips'], [0,.35,0], [0,.36,-.2], .11, .10, { tag: 'trunk' });   // barrel
      b.cap(['neck','head'], [0,.37,.18], [0,.40,.32], .095, .075); b.tube('tail', [[0,.42,-.31],[0,.38,-.37],[0,.30,-.38]], [.012,.009,.004]);
      b.mirror(() => { b.ell('fem', [.06,.31,-.2], [.045,.085,.075]); b.cap(['fem','tib'], [.075,.27,-.18], [.085,.235,-.155], .045, .03); });         // thigh
    });
    b.with({ res: .009, k: .018, tag: 'leg' }, () => b.mirror(() => {
      b.cap(['hum','rad'], [.075,.28,.18], [.08,.21,.135], .036, .024); b.cap('rad', [.08,.21,.13], [.08,.10,.14], .023, .016); b.cap('mc', [.08,.10,.14], [.08,.03,.15], .016, .018);
      b.cap('tib', [.085,.235,-.155], [.08,.13,-.255], .028, .015); b.cap('mt', [.08,.13,-.255], [.08,.03,-.24], .015, .018);
      for (const [p, z] of [['pawF', .155], ['pawH', -.235]]) for (const s of [-1, 1]) b.spike(p, [.08 + s*.008, .035, z], [.08 + s*.010, 0, z + .018], .013, { col: [.12,.1,.09], col2: [.2,.17,.15], pow: .4 });   // cloven hoof
    }));
    b.with({ res: .008, k: .02, tag: 'head' }, () => {
      b.cap('head', [0,.41,.36], [0,.375,.47], .068, .036); b.cap('head', [0,.375,.47], [0,.372,.505], .034, .036, { k: .006, tag: 'nose' }); b.cap('jaw', [0,.35,.37], [0,.35,.46], .036, .022, { k: .008 });
      b.mirror(() => { b.lidEye('head', [.045,.425,.405], .011, [.8,.1,.6], { open: [.011,.0075], iris: [.3,.18,.08], irisR: .85 }); b.ell('head', [.012,.374,.541], [.006,.008,.012], { cut: true, k: .003, res: .004 });
        b.group(.012, () => { b.cap('ear', [.05,.46,.345], [.085,.51,.35], .03, .006, { flat: [[-.3,0,1], .35], tag: 'ear', res: .005 }); }); });
      b.mouth('jaw', [.028,.362,.40], [.018,.358,.485], { gap: .004 });
    });
  },
  coat(v) {
    v.base([.42,.32,.24]).mix([.22,.16,.12], sst(-.2, .8, v.ny + (v.fbm(12, 1) - .5))).mix([.62,.50,.38], sst(-.2, -.8, v.ny)); v.fur = .02; v.tip = .5;      // dark back, pale belly
    v.mark([.75,.62,.45], KIT.math.stripe(v.y * 14 + v.fbm(5, 2) * .6, .3 * v.w('trunk')) * v.w('trunk'));                                                    // boarlet stripes
    v.fur *= 1 - .7 * v.w('leg') - .6 * v.w('head'); v.fur *= 1 - .8 * v.w('ear'); if (v.w('nose') > .4) { v.base([.62,.38,.34]); v.fur = 0; v.mode = 'skin'; v.rough = .4; }
    const m = v.mouth(); if (m > .3) { v.mix([.25,.07,.07], m); v.fur = 0; }
  },
  pose(r, A, e) { const g = { walk: 1, trot: 2.4, h: .36, rr: .11 }; KIT.anim.hunter(r, A, e, g); KIT.anim.quad(r, A, e, g); KIT.anim.hunterFeet(r, A, e, g); }
});
```

## Tips from the first three
1. **Silhouette first.** Judge a flat grey body from the side before painting. Usual mistakes: head too small and too low in relief, neck too thin, legs like tubes, belly line too straight. A real head is 1/3 – 1/2 skull width of muzzle, has cheek muscles, and a step (stop) in front of the eyes.
2. Big masses with `k` .05–.08, limbs .02–.035, faces .01–.02, lips and toes ≤ .012 inside a `group`. If two muscles vanish into one another, lower `k`.
3. Thin parts are never coarsened below about one cell per radius, whatever `resK` says; long thin legs therefore cost triangles: give them `res` ≈ radius.
   `res`: trunk 2 cm, limbs 1.2–1.6 cm, face .7–1.2 cm, lids / ears / nostrils .35–.7 cm. A shell must be at least 1.5 cells thick (ears!). Check `info.leaves`; above ~20 000 the build gets slow.
4. Eyes sell the animal: `irisR` ≥ .75 for mammals (little white), an opening **lower than the iris**, `gaze` more forward than the side of the head, dark skin around the lids (`v.near('eye', …)`).
5. Hair is drawn at two sizes: single strands (fade out when below a pixel) and locks 1–5 cm long along the comb direction, which carry the look at play distance — so a good `v.comb` and correct bone `flow` matter more than `furFreq`. A `v.mark` value just under .5 gives scattered dark locks (the wolf's back) instead of a solid patch.
   Fur: length variation is what reads — .004 on the muzzle, .02 on the flank, .06–.09 in ruff and tail, 0 on nose, pads, lips. `lean` .8 for sleek, .35–.6 for fluffy.
6. Counter-shade (dark back, pale belly and inner legs) and break every colour border with `v.fbm`.
7. Markings are interpolated between vertices: make them at least 1.5 cells wide.
8. Spirit accents: small `v.em` markings or glowing eyes. Affix (`cmf`) colours already add a coat breath, glowing cracks in the fur and glowing eyes for every kit model — do not paint for them.
9. Mirrored paint comes from `v.side` / `v.lx`; add asymmetry with noise in x.

## Checking your work
`node tools/look.mjs --out DIR --mobs shanjun --plain [--state idle,run,windup:dash,strike:bite:.6,die::.45] [--yaw 1.57] [--dist 5] [--pit .3] [--tod 21] [--prefix fire --rank 4] [--quality low]`
(`--state` takes a list of `state[:attack[:progress]]`: idle walk run windup strike recover hit die frozen — one picture each; yaw .7 = three-quarter, 1.57 = profile). The tool builds the needed bodies synchronously first. In the console: `XX.mobKit.log` (triangles, `resK`, build ms), `XX.mobKit.errors`.

## API
`KIT.register(name, def)` · `has(name)` `ready(name)` `want(name)` (front of the queue) · `work(ms)` `later(gen, done)` `flush(names?)` (synchronous) `buildSync(name, def)` · `begin()` `add(e, A, f)` `end()` `draw(refl)` `drawGhosts()` `shadow(c)` (called by `70-enemies.js` / the shadow cascades) · `KIT.gl.stats {creatures, draws, tris, js}` · `KIT.off = true` returns to the old models · `KIT.budget` build ms per frame (3.5) · `KIT.math {eul norm3 cross3 mix3 noise3 fbm3 sst clamp spl stripe}`.

## Rendering notes
- Per model and LOD one instanced draw (two with fur); bone rows (3 texels per bone, ≤ 64 bones, ≤ 64 creatures) in an RGBA32F texture on unit 26, a 64³ RGBA8 detail volume (strands, strand id, fbm, cell borders) on unit 25. Both are bound before every draw.
- LOD by distance / height: < 6.5 / < 26 (×2.5 on ultra, ×.75 on medium, ×.5 on low). Shells: high 16 / 10 / 5 / 3, ultra 20 near, medium 8 / 5, low none; at most 600 k shell triangles per frame (2.4 M on ultra), nearest creatures first. Alpha-to-coverage, no blending, no sorting.
- Lighting is `window.XM_GLSL` (`xmLight`, `xmLightT`) when that library is loaded, else a built-in fallback with the same signatures. Shadows are cast through `XX.drawShadow` when it exists (also by near creatures just off screen); the blob shadow is weakened then.
- Creatures farther than 30 m are posed every second frame; frozen ones keep their pose.

## Measured cost (shared 4-core machine, software GL; JS times are noisy)
- Pose + instance build, 24 creatures: about 0.6 ms per frame (old primitives, on low: about 0.45 ms).
- 8 creatures added to a frame: high +5 draws / +199 k triangles (old +1 / +143 k), low +3 / +32 k (old +5 / +143 k).
- 24 beasts of `73-mob-beasts.js` 6–13 m from the player (27 kit creatures with wildlife): high 22 draws / 264 k triangles, low 14 / 72 k; pose + instance build 0.6–0.8 ms per frame (1.2 ms with the machine under full load; old primitives 0.38 ms).
- 24 mixed creatures of 74 / 75 in one view (high): 111 k triangles, 15 draws, 0.6 ms median (p90 1.3 ms) for poses and instances; old primitives 0.26 ms in the same view. From the 11th creature on, LOD distances shrink by 4 % each.
- LOD, shell count and pattern detail have hysteresis (`band()`, state on the creature): a level is left only 8 % beyond its border.
- Building a body of 74 / 75: 0.03–0.6 s of JS in node, 3.5 ms per frame in the background and 6 ms per frame while a spawned creature waits for it.
- Building one body: 180–270 ms of JS, sliced at 3.5 ms per frame; the target was < 150 ms and is **not** reached on this machine. Until it is done the old model is shown.
- "No errors" from the tool does not prove a good mesh: look at the picture from the side and from behind after every change to a body.

## Models that are not beasts: material programs (`73-mob-materials.js`)
Spirits, stone, timber and armour do not use the fur program. Set `mode` (or `v.mode` / a hard part's `mode`) to one of the modes below and the model is drawn by the `mkMats`
program, which samples the material library (units 16 / 17) **in the rest pose**, along the grain of the bone (`bone.grain`, else `flow`), so the texture never swims.
`bark timber cane rock iron bronze gold weave silk blatt maple ice oldbone straw talisman lamellar ember rope lacquer sword charred pine`
(`ember` = the only plain light source; `blatt` / `maple` = translucent leaves; `timber lamellar weave straw rope talisman` read `uv` in **metres** when the part has them).
Paint outputs that change meaning here: `v.pat` = wear / patina / rust / moss / hem per mode, `v.em` × `def.glow [r,g,b,k]` = inner light, `v.tip` = moss amount on rock and bark.

| def key | meaning |
|---|---|
| `lazy: true` | not built during boot. Built when an enemy of the type spawns, or one by one in the background of a running game (not on low). Until then `mShade` (70-enemies.js), a plain dark shape, is drawn |
| `prep` | optional generator run before `body`: fills lookup tables in slices (負碑老龜: shell seams). `body` itself is one step and should stay under ~30 ms |
| `near` | within this many metres keep LOD 0, and at 低 use the 中 base-fur shading (coats whose stripes are painted per vertex; use it only for one or two creatures on screen) |
| `lodK` | multiplies the distance used for the LOD choice (> 1 = coarser sooner; for heavy or tall models) |
| `sculpt: KIT.sculptBy(fn)` | moves the finished surface vertices once (cracks, strata, bark ridges) |
| `vol: {kind, c, r, dens, freq, speed, c0, c1, c2}` + `b.volume(bone, V)` | ray-marched ellipsoid: 1 flame, 2 frost, 3 smoke; 5 / 9 / 14 / 18 steps by quality, drawn late, no shadow |
| `glow` with `st.gk`, `st.gc` | per-creature glow strength (0–5, set in the pose from `A.pull`) and colour (boss phases) |

Body helpers: `rock` (fractured convex stone; `cast` = cast-metal block) `pole` (limb, branch, shaft with knots) `cane` (bamboo with nodes) `surf` (any u,v sheet) `drape` (skirt, cape, rags; torn hem)
`leaves` `maple` `blade` `energy` (additive ghost). `KIT.vec` small vector maths. `KIT.sp` shared pose helpers: `strike(r, A, table)` (attack → bone → [pull xyz, hit xyz]) `look hang chains charm wispOrbit biRig`.
Triangles: LOD 0 is only reduced when it is > 1.3 × over `tris[0]`; that step costs about half of the build, so raise `tris[0]` or `resK` until it is skipped.

## Models
| model | file | types |
|---|---|---|
| `greywolf` `tiger` `serpent` | 72-mobs-flagship | huilang, qz_qingya_wolf; shanjun, qz_valley_tiger; hanjiao, qz_lake_serpent, qz_reef_jiao |
| `spider` `orespider` | 74-mob-spirits | mozhu, qz_corpse_spider; qz_ore_spider (crystals grown through the shell) |
| `treant` `bamboo` | 74 | gumu, qz_moss_treant; zhuling |
| `golem` `bronzeguard` | 74 | shikui, qz_blood_golem; qz_bixia_guard (cast bronze) |
| `leafwisp` `icewisp` | 74 | fengyao (maple cloak round a flame); bingpo, qz_frost_spirit |
| `puppet` `bonepuppet` | 75-mobs-armoured | jiankui; qz_bone_puppet |
| `centipede` | 75-d-mob-centipede | qz_ink_centipede 百足墨蚣 |
| `crane` | 75-e-mob-crane | qz_mist_crane 霧隱鶴; `KIT.bigBird(P)` builds other large birds |
| `swordwisp` `boss` | 75 | qz_ancient_sword; canjian 殘劍靈尊 (54 bones, colours per phase) |
| `ape` | 75-b-mob-ape | qz_ore_ape 玄鐵礦猿, qz_silver_ape 銀背山魈 |
| `turtle` | 75-c-mob-turtle | qz_stele_turtle 負碑老龜, qz_moon_turtle |
| `swordguard` | 75-f-mob-swordguard | qz_sword_guard 古劍侍 (`e.guard`) |
| `bloodsoldier` | 75-g-mob-bloodsoldier | qz_blood_soldier 血河鬼卒 (`e.revive`) |
| `thunderstag` | 75-h-mob-thunderstag | qz_thunder_stag 雷角鹿; `KIT.hoofed` = parts and animation for other hoofed beasts |
| `moth` | 75-i-mob-moth | qz_spirit_moth 噬靈蛾 |
| `qilin` | 75-j-mob-qilin | qz_thunder_qilin 紫霄雷麟 (zone boss), variant qz_thunder_cub 紫霄幼麟 |
| `pestlocust` `pestmoth` | 75-p-mob-pest-1 | fd_huang 銅翅稻蝗, fd_e 蝕月螟蛾. `KIT.sheet(b, {pt, bone, paint, n})` = one painted sheet over a u,v grid (wings, wing cases) |
| `pestfinch` `pestmole` `pestboar` | 75-p-mob-pest-2 | fd_que 赤目禾雀 (`KIT.bigBird` with its own table), fd_shu 掘根田鼠, fd_zhu 裂畦泥豬 (skeleton and gait of `KIT.defs.boar`, own coat, `slab()` = dried mud that follows the skin) |

`KIT.bodyOf` (75) maps a type to another body than its base type. qz_heisha_thug, qz_sea_pirate and qz_blood_cultist are people: `T.model = 'human'` + `T.look` (48-figbridge.js).
世界妖王 (99-worldboss), the tower and the secret realms reuse the same types at larger scale.

Triangles LOD 0 / 1 / 2 (thousands): spider 22 / 4.5 / 1.7, orespider 23 / 5.2 / 2.5, treant 35 / 5.7 / 2.3, golem 23 / 5 / 1.3, bronzeguard 24 / 5.5 / 2, bamboo 25 / 4.3 / 1.7, leafwisp 5.4 / .5 / .5,
centipede 25 / 6.9 / 3.5, crane 18 / 6.5 / 2.4 (build 0.4 to 0.6 s of JS in node, pose 0.1 to 0.25 ms),
thunderstag 29 / 7.2 / 2.3, moth 25 / 8.2 / 1.1, qilin 32 / 8.6 / 2.3,
icewisp 11 / 4 / 1.9, puppet 24 / 4 / 2, bonepuppet 27 / 4 / 1.7, swordwisp 1.5 / .7 / .5, boss 36 / 8.5 / 3.9.

## Other figures
`human` is drawn by 48-figbridge; gather nodes, crops, koi and chests by `77-nodes.js` (docs/modules/nodes.md).

Done: `greywolf` (huilang, qz_qingya_wolf `#5da678`), `tiger` (shanjun, qz_valley_tiger `#8b6f4e`), `serpent` (hanjiao, qz_lake_serpent `#2e88a6`, qz_reef_jiao `#1e5070`). 世界妖王 (99-worldboss) and the tower reuse the same types at larger scale; the fur length grows with scale^.62.

### Beasts (`73-mob-beasts.js`)
| model | used by | notes |
|---|---|---|
| `fox` / `emberfox` | qinghu / qz_ember_fox | two / three tails: `chain()` bones, moved by `tails()` |
| `wolf` | chilang | `KIT.wolfBody` + ruff, mane cards, maple leaves; howl on `cast` |
| `boar` / `ironboar` | yezhu / qz_iron_boar | own `boarPose` (paws the ground, runs through the dash, tusk hook); plates are `b.sdf` shells round the trunk |
| `hare` | yetu | bounding gait `bound(r, c, a, hop, L)`: c = place in the cycle, driven by distance; `sitUp()` |
| `rabbit` | engine `RB.list` | behaviour stays in `engine.html`; `rabbits()` (hooked before `KIT.end`) adds the nearest 16 (8 on low) with `e.rb` = the rabbit; `window.drawRabbits` is silent while the kit works (`#dev` still draws the old ones); white, fawn and grey patches by seed |
| `toad` / `lavatoad` | shichan / qz_lava_toad | hop below, walk under .9 m/s; `e.air` stretches the hind legs; tongue = six bones `tg0…tg5` thrown 4.7 m by `hit` in a shallow arc that follows the slope, slack on the way back; throat sac fills with `pull` of `cast` |
| `bird` | wildlife figures | y = 0 is its middle; single flight feathers, flap / glide bursts, banks with the turn rate; `''` teal, `blue` by `cmf.vfxCol` |
| `deer` | wildlife figures | sika stag; grazes when standing |

青州 types copy a base type, so their models are set at the end of the file (`onReady`). Wildlife now moves every frame (`worldGatherWildlife` in 91-world-gather).

### 百足墨蚣 `centipede` (`75-d-mob-centipede.js`)
3.2 m scolopender (4 m with feelers and tail legs), back .30 m above the ground, .85 m tall with the front raised, 1.2 m in the wind-up of `bite` / `cast`. `e.x, e.z` is where the raised front meets the ground: about 1 m of animal
lies in front of it and 2.1 m behind. Suggested `T.r` ≈ .8, `T.h` ≈ .9.
- **Bones**: exactly 64, the limit: 19 trunk, head, 2 claws, 2 × 2 feelers, 2 tail legs, one bone for each of the 36 walking legs. A leg is stiff; its bone is aimed from the hip to the foot and stretched a little.
- **Trunk**: headings of the segments are kept in the world (`e._mk.cp`) and dragged like a rope, at most .40 rad per joint, so the body follows the path of the front. `AN.serpent` is not used.
- **Feet**: planted in the world while they stand and stepped in a metachronal wave (phase .145 per pair, left and right half a cycle apart). Standing feet move .03 to .11 m/s at 0.8 to 4 m/s.
- **Plates**: `plate()` makes one tergite with side margin, two sutures and an overlapping lip as a hard part; the rust margin is the `t > .5` half of the chitin mode.
- `ak`: `bite` rears and strikes down, `dash` / `leap` draws into an S and darts low, `cast` / `breath` rears with open claws and throws venom drops (`fx`; the projectile itself belongs to the skill). Other kinds use the bite.
- **`e.burrow`** 0..1: up to .16 the front bends over into an arch, from .10 on every joint slides along the path body → arch → straight down; from .985 the whole animal is 2 m deeper. Count it back down to come out. The model makes no earth: dust and mound are up to the caller. Do not move `e` while it goes in.
- Death: rolls over half on its back, body curling to one side, legs drawn in.

### 霧隱鶴 `crane` and `KIT.bigBird(P)` (`75-e-mob-crane.js`)
1.6 m tall when alert, 2.8 to 3 m across. Suggested `T.h` ≈ 1.65, `T.r` ≈ .55. White, slate-black neck, secondaries and tertials (the black „tail“ of a standing crane is its folded tertials), bare red crown, translucent pale tips with a ghost strip.
- **`e.lift`**: metres above the ground, > .3 = flying. The pose lifts the body itself. `e.air` may be set to the same value (name label, blob shadow): what `e.air` already lifts is subtracted. **Do not add it to `e.y`.** On the ground (`lift` 0) the wings fold in about .4 s.
- **Wings**: 3 arm bones and 12 fan bones per side (2 tertial, 5 secondary, 5 primary); each fan carries its flight feathers and four rows of coverts. `setWing(r, P, g, w, e0, e1, e2, tw, fw, flex)`: `w` 0 folded … 1 spread, elevation of the three arm segments, twist, forward sweep, bend of the wrist. All angles lie in the plane of the wing, folding turns that plane down against the flank.
- **Neck**: `P.neck.pose` = elevation of each neck bone for `alert fly feed back stab call dive dead`.
- `ak`: `bite` / other = beak stab, `dash` = dive with half-closed wings (in the air) or a rush, `sweep` = wing buffet, `cast` = spread wings, head up, beak open. All work in the air and on the ground. Idle: feeds, looks round, stands on one leg.
- Death: `lift` is taken back to the ground during the first quarter of the death.
- **Another large bird** (雷羽鵬): `KIT.register('peng', KIT.bigBird(Object.assign({}, KIT.craneSpec, {…})))` with its own `neck {n, pts, r, pose}`, `head`, `leg`, `wing {l, sw, pri, sec, ter, cov …}`, `tail`, `skull(b)`, `trunk(b)`, `extra(b)`, optional `folded(b)` (the shut wing as its own feathers on bone `cl`; it and the flight feathers change places at w .12–.34; running and flinching keep it shut, without it the fans close like a hand of cards), `beat`, `amp`; size and colours in `def` (`scale`, `variants: { '': { white, belly, pri, tip, sec, sec2, ter2, cov, les, und, leg, crown, ink } }`). Tables in `neck.pose` need `neck.n` entries. Tried with a 9 m raptor.

**Deep folds**: `_ik` turns the pole with the bone inside the plane of the limb, so a crouching hare's thigh may swing past the line hip → hock. Animals that rest folded (hare, toad)
are best modelled a few centimetres too tall, with the pose letting them sink, so that thigh and belly get separate skin weights.

**Preview without a browser**: everything up to the paint buffer is plain JS; load 71, 72-anim and the creature file in node with a stub `window.XX`, `KIT.buildSync(name, def)`, and rasterise `M.geo` / `M.idx`.

### 玄鐵礦猿 ape (`75-b-mob-ape.js`)
Model `ape`, type `qz_ore_ape`; variant key `qz_silver_ape` (銀背山魈: scale 1.24, silver saddle, blue and red face ridges, grey ore). Knuckle-walking height 1.75 m at the crest, about 2.3 m reared; `T.h` 1.8 fits.
- Standard quadruped skeleton without a tail: `mc` is the upright metacarpus, `pawF` the folded fingers (one fist), `mt` / `pawH` a flat foot. Extra bone `rockR` in the right fist.
- `chunk(b, bone, c, [rx, ry, rz], seed, o)` (also `KIT.chunk`): convex ore or boulder cut by random planes, about 40 flat triangles, mode `metal` or `stone`. The anchors `ore` / `oreS` set by `put` let the coat wear the hair away and stain the hide round each scab.
- Pose: `rear` pitches the trunk **about the hips** (not about `body`), `fist(L, u, x, y, z, lp, fy, out)` moves an arm target by the amount `u` and turns the elbow outwards by changing `L.pole`; `rig` keeps the rest pole in `L.pole0`, and the pose resets it every frame.
- Attacks: `slam` (rears, both fists down about 1 m in front), `cast` (digs with the right hand from 0 to 40 % of the wind-up, boulder in the fist until 62 % of `A.hit`, so a thrown projectile should start there), `sweep` (backhand, side by `e.seed`), `roar` / `summon` / `breath` / `rain` (chest beating), `dash` / `leap` (both arms reach out), anything else = bite.

### 負碑老龜 turtle (`75-c-mob-turtle.js`)
Model `turtle`, type `qz_stele_turtle`; variant key `qz_moon_turtle` (scale 2.2, dark shell with pale seams, `stele` bone scaled to nothing). Shell 1.5 m, stele up to 2.25 m, about 2.35 m long; `T.h` 1.7 to 2.2 fits. Meant for speeds up to about 1.5 m/s (the gait never trots).
- Shell = one `b.sdf` (`shellAt`) with a flat map of 35 scute centres; the seam distance comes from a 256² table. Growth rings are drawn per pixel by the plate rows of mode `scale`: a setter placed on `m.uv` in `def.sculpt` writes "rings from the seam" into `u`, and the coat sets the pattern to 1. Moss is short fur on the same surface.
- `skin` ties the shell surface to `body`, so the neck and the shoulders never pull at it. The opening in front is cut high enough for the head to be drawn in.
- **Guard**: set `e.guard` to 0..1 at any time (also during idle). The pose follows it through a spring in about .3 s: the body sits down, head and legs go in, the look-at stops. Above .5 the attack poses are ignored, so lower it before an attack starts. Absent = 0.
- Attacks: `slam` (rises, then drops the body), `bite` (also `dash`, `sweep`, …: head drawn back, then a neck lunge to about 1.6 m in front of the centre), `cast` / `roar` / `summon` / `breath` / `rain` (head raised, mouth open; a forefoot is lifted and stamped for `cast`, `summon`, `rain`). Death: it sinks down with the neck stretched out.
- The stele and its roots hang on the bone `stele` (rigid on `body`).

Triangles LOD 0 / 1 / 2 (thousands): ape 27.9 / 7 / 2.2, turtle 36.7 / 7.6 / 2.7 (13.6 k are the stele, roots and moss). Both are `lazy`. Build in node on the shared machine, JS only: ape 0.6 to 1.1 s, turtle 0.9 to 1.2 s, against 0.9 s for the tiger in the same runs.

### 古劍侍 swordguard (`75-f-mob-swordguard.js`)
Model `swordguard`, type `qz_sword_guard`. Empty armour, 2.0 m to the top of the helm; `T.h` 2.0, `T.r` about .5. 47 bones, rig `biRig`. Bronze jian in `sword` (on `handR`), broad guard plate in `plate` (on `foreL`).
- **Guard**: set `e.guard` 0..1 at any time; the pose follows through a spring. Blade and plate cross in front of the chest, knees bend, steps get short. An attack takes the arms out of the guard by itself, but lower `e.guard` before a wind-up so that the player can read it. Absent = 0. Move him slowly (about 1 m/s or less) while it is up.
- Attacks: `sweep` (wide cut from his right), `bite` (thrust with a step), `slam` (overhead, both hands), `dash` / `leap` (long lunge), `cast` and the other spell names (sword raised, five blades of light `lb0..4` rise behind him). Reach of the point from the centre (at scale 1): sweep 1.6 m, slam 1.5, bite 2.0, dash 2.1.
- Death: he kneels on his sword and goes dark until `A.die` .22, then helm, shoulders, plate and sword fall to the ground, seen before the dissolve is far.
- `KIT.arm` (shared, use it for other armoured figures): `lamellae(b, nu, nv, fn, o)` is a generator and sets bevelled plates one by one on any sheet `fn(u, v)` (`mats` with shares, `keep` for lost ones, `loose`, `cord`; `far: false` leaves them out of LOD 2); `shade(b, fn)` stores a contact shadow for the part added last, `bake(v)` as the first call in the coat applies it; `bead`, `arc`, `moss`; `gaze` is a look-at limited to what a neck can do; `carry(r, A, REST, GUARD, g, ATK, names)` blends absolute joint angles rest → guard → wind-up → strike; `lay(r, bone, q, x, y, z, rx, ry, rz)` after `r.solve()` puts a loose piece on the ground; `tipUp(r, bone, l, gap)` as the last call keeps the end of a held weapon out of the floor.
- `...KIT.arm.sliced(function* (b) {…})` inside `reg` replaces `body` for figures with many hard parts: yield between parts, `both(b, gen)` instead of `b.mirror`. In one piece this body took about 300 ms, the soldier 150.

### 血河鬼卒 bloodsoldier (`75-g-mob-bloodsoldier.js`)
Model `bloodsoldier`, type `qz_blood_soldier`. About 1.9 m standing, hunched; the pennant reaches 2.4 m. `T.h` 1.9, `T.r` about .45. 39 bones, rig `biRig`. Halberd in `spear` (on `handR`), crystal crust by `crust(b, bone, p, normal, size, count, seed)`, whose anchors `crust` / `crustS` stain the hide around it.
- He limps: the right leg is stiff and drags, the trunk is thrown over it. The gait is made for 1 to 4.5 m/s.
- Attacks: `sweep`, `bite` (thrust), `slam`, `dash` / `leap`, `roar` and the other spell names (arms flung open, jaw wide). Reach of the point from the centre (at scale 1): sweep and slam 2.0 m, bite 2.3, dash 2.4. The crust glows with the wind-up.
- **Rising again**: `e.revive` 0..1; 0 = heap on the ground, 1 = standing, absent = normal. Drive it with a steady ramp of 1.6 to 2.5 s: until .34 the pieces slide together, until .75 the legs come under him, then the trunk rolls up; the crust glows all the way. Attack poses are ignored below 1, so start none. The heap of `A.die` .36 is the same as `e.revive` 0: to let him lie, keep the enemy alive with `e.revive = 0` instead of a finished death, because the dissolve belongs to `A.die`.

Triangles LOD 0 / 1 / 2 (thousands): swordguard 26.7 / 6.2 / 2.4, bloodsoldier 23.2 / 7.2 / 2.3; `lodK` 1.3 and 1.35, both `lazy`. Build in node on the loaded shared machine: 0.8 to 1.0 s and 1.4 to 2.9 s of JS; own body steps mostly under 30 ms, pose .03 to .15 ms.

### Light that a creature controls: glow channels
Markings with `v.em` normally glow at a fixed strength. Set `v.ch` (coat) or the option `ch` (hard part) to 1, 2 or 3 and the pose sets that channel per creature and frame with `KIT.glow(s, a, b, c)` (`s = r.st`; 0..1 each, .5 = the painted `em`). It travels packed in an existing instance number, so it costs no uniform and no varying.
- **Channel 2 is for `scale` surfaces**: it lights only the seams between the scales, in the second colour (`v.r2 g2 b2`, keep `v.pat` below .5).
- `emTip: 1` / `-1` on a hard part: glow strongest at the tip / at the root.

Other additions made with these creatures: `def.uvOf(x, y, z, uv, o)` writes the scale coordinates (u = rows towards the tail, v = scales round the body) for a body that is not one tube; `const hit = b.toSkin()` after the volumes, then `hit(from, dir)` → `{p, n}` on the skin, to root hair and tufts;
a hard part may carry its own paint per vertex in `h.K` (8 floats: colour, second colour, em, trans); `body` may be a generator (`function*`) and `yield` between its parts (not inside `b.mirror`), so that a large body never blocks a frame.

### 雷角鹿 thunderstag (`75-h-mob-thunderstag.js`) and `KIT.hoofed`
1.5 m at the withers, about 3 m to the antler tips. Suggested `T.h` 2.0, `T.r` .8, `T.speed` up to 7.
- **`e.charge`** 0..1: light in the antler veins (channel 1); above .12 small discharges jump between the tips (`fx`). Every attack adds a little by itself, `cast` the most.
- Attacks: `dash` (antlers down), `bite` (forefoot strike, toss), `slam` (rears in the wind-up, stamps in the strike), `sweep`, `cast` / `rain` / `roar`. Idle: grazes, flicks ears and tail.
- `KIT.hoofed`: `limbs(b, L, size, o)`, `hoof(b, bone, joint, size, o)` cloven hoof, `antler(b, bone, spec, horn, vein)` beam with tines and vein lines, `mane(b, bones, p, n, dir, len, w, o)` one lock on the skin (**world coordinates, also inside `b.mirror`**), `pose(r, A, e, g)` the whole animation from a gait table `g` (returns the charge), `sparks(…)`, `tip(…)`. `g.lie: true` = dies by lying down slowly.

### 噬靈蛾 moth (`75-i-mob-moth.js`)
1.5 m wingspan. Suggested `T.h` .9, `T.r` .6. **`e.lift`** as for the crane: metres above the ground, the pose lifts the body itself and takes off what `e.air` already lifts; do not add it to `e.y`. 1.2 to 2 in a fight. At 0 it sits on its legs with the wings roofed.
- Wings are fans of vertices with their own paint (veins, bands, frayed edge); three bones per forewing, two per hindwing. The eye spots glimmer on channel 1, stronger in a `cast`.
- Attacks: `dash`, `bite` (the proboscis uncoils and drinks), `cast` and all others (rears up in the air, scales fall as dust). Death: spirals down on its back, the wings crumple.

### 紫霄雷麟 qilin (`75-j-mob-qilin.js`)
2.6 m at the withers, 4.7 m to the antler tips, 4.8 m long. Suggested `T.h` 3.0, `T.r` 1.6. Variant key `qz_thunder_cub` 紫霄幼麟 (`scale` .36, larger head, small knobs of antler; about .95 m at the withers, `T.h` 1.0).
- **`e.phase`**: 2 lights the seams between the scales, 3 also the mane, the beard and the tail from inside, with a flicker; both fade in over about a second. **`e.charge`**: antler veins as on the stag, and the seams a little.
- Attacks: `dash`, `slam` (rears, stamps), `sweep` (antlers from side to side), `bite`, `cast`, `rain`, `roar`. Slow walk and canter; death: kneels, sinks, lowers the head and stays lying. The lying down ends at `A.die` .6; `qz_thunder_qilin` has its own `dieT` 8 s and `dieDis` .78, so it is seen in full before the dissolve.
- Scale rows follow one axis from the tail over the back to the head (`uvOf`); fur takes over at chest, throat, elbows, hocks and lower legs in the coat.

Build in node on the shared machine, JS only: thunderstag 1.0 s, moth 0.6 s, qilin 1.2 s, against 0.9 s for the tiger. Longest slice 31 / 45 / 50 ms on a cold start (tiger 35 to 56).

## 材質 54 `flesh` 與人形身子

皮膚、眼、唇：`col` 與 `col2` 由花樣值 t 混，`rough < .3` 有濕亮的高光，`em` 發光但保留原色（`ember` 會泛白）。整個人怎麼組、手臂 IK、垂掛物見 [demon-folk.md](demon-folk.md)。
