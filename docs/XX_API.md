# XX_API — 雲夢仙途 game-layer contract

Everything a module author needs: the `window.XX` namespace, the engine hooks, call order inside a frame, GL state
at each draw hook, the inter-module data contracts and the engine facts worth knowing. Written against the code in
`src/engine.html`, `src/xx/00-core-early.js`, `src/xx/10-core.js`. If this file and the code disagree, the code wins —
tell the foundation owner.

Line numbers in `docs/ENGINE_MAP.md` refer to the *pristine* demo. The hook pass added ~135 lines; find every hook
with `grep -n "\[XX\]" src/engine.html`.

---

## 1. Build, run, test

```
node build.mjs [outPath=dist/index.html] [--no-glb] [--quiet]
node tools/shot.mjs --out /abs/x.png [--wait 20000] [--w 960 --h 540] [--eval "js"] [--eval-file f.js]
                    [--keys "KeyQ,KeyW:1500,down:ShiftLeft"] [--after 4000] [--no-shot] [--url-hash "#dev"]
                    [--steps steps.json] [--file built.html] [--keep] [--hang 30] [--eval-timeout 300]
```

**build.mjs** (Node 22, no deps) = `src/engine.html` + every `src/xx/NN-*.js` (sorted by name) + the hero bundle `src/lianyue/` (`tools/bundle-esm.mjs`).

- `NN < 10` → one classic `<script>` each, **before** the engine's main script (the engine does not exist yet).
- `NN >= 10` → one classic `<script>` each, **after** the main script.
- `src/lianyue/index.js` and its imports → one `<script data-xx="lianyue">` that defines `window.XX_LIANYUE()`; runs when first called.
- `src/third-party.txt` → comment at the top of the page. The build fails on traces of the former hero model or any binary model.
- **File names**: every `*.js` in `src/xx` must be named `NN-name.js` (two digits). Anything else (`5-x.js`,
  `100-x.js`, `world.js`) **fails the build** instead of silently dropping out of the game.
- `</script` and `<!--` inside module JS are rewritten to `\x3c/script` / `\x3c!--` (they would break the HTML
  parser). That is the same character in string literals, regular expressions (also `/u`) and normal template
  literals. Two places where it is **not**: inside ``String.raw`…` `` the raw text gains a literal `\x3c` (the build
  warns — write `'<' + '/script'` there), and in code position outside any literal the build fails.
- A module with a **syntax error fails the build** (exit 1). The check runs on the text exactly as it is embedded
  (after the escaping above), and reports the source file's own line numbers. The engine's main script is checked too.
- **Stack traces**: each module script ends with `//# sourceURL=xx/NN-name.js` and the wrapper adds no line before
  your first line, so run-time errors read `xx/60-combat.js:LINE:COL` with **your file's line numbers**. Frames
  inside the engine read `<built html>:LINE`; the build prints the offset to `src/engine.html`, and `tools/shot.mjs`
  rewrites them to `src/engine.html:LINE` for you.

**How a module file is wrapped** (this is the rule to remember):

```js
try{ /* NN>=10 only: if(!window.XX||window.XX.game!==false) */ (function(){'use strict';…your file…
})() }catch(e){ console.error('[XX load] file',e); XX_loadErrors.push({file,error}); reportError(…) }
//# sourceURL=xx/NN-name.js
```

- A load-time throw in one module is reported (`console.error('[XX load] file', e)`, `window.XX_loadErrors`,
  the on-screen `#err` box) and does **not** stop the other modules.
- **Nothing you declare at top level is global.** Attach everything to `window.XX` (or a `window.XX_*` hook).
- Top-level `return` is legal (early exit). Strict mode: assigning an undeclared name throws.
- Engine globals are readable (`S`, `gl`, `hAt`, `progs`, `CH`, `HIT`, `TGT`, `parts`, `rings`, `time`, `VP` …).
  Engine *function declarations* are rebindable: `{const _f=attack; attack=function(){…_f()…}}`.
  Engine `const` objects cannot be reassigned, only mutated.
- Late modules run at **parse time, before the world is built** (the engine boot is async and is parked at its
  first `await`). `gl` and `program()` work; `progs`, the height field, rocks, trees and the spawn do not exist
  yet. Put world-dependent init in `XX.onReady(fn)`.
- `#dev` in the URL hash → `XX.game=false`: every engine hook is a no-op, modules `NN>=10` are **not executed**,
  and the page is the SKYLANDS demo (sandbox keys, Tab editor, dev panels, `scene(9)` spawn).
  Early modules still run in `#dev` (so they must only define data / hooks).

**tools/shot.mjs** builds to a unique `.shots/tmp-*.html` (parallel runs never collide; `--file` skips the build),
opens it headless (SwiftShader, ~1 fps), waits `--wait` ms and then until the loader is gone, runs the steps, and
prints console errors / page errors, `XX_loadErrors`, the `#err` text, `XX.errors`, and whether the loop is alive
(the frame counter must advance **after the last step**). **Exit code 1** on any of those, a dead loop or a hang.

- **Watchdog**: if the page's main thread stops answering for `--hang` seconds (default 30 — an endless loop in a
  tick / AI / scatter callback), or one eval runs longer than `--eval-timeout` seconds (default 300), the tool prints
  `[shot] page hung — …` plus everything collected so far and exits 1. It never blocks forever.

- `--eval` / `--eval-file`: body of an `async` function evaluated in the page; `return` a JSON-serialisable value
  to have it printed. Engine globals are in scope.
- `--steps file.json`: `[{"keys":"KeyQ","eval":"…","evalFile":"f.js","after":2000,"out":"/abs/a.png"}, …]` —
  several eval/screenshot steps in **one** launch (a launch costs ~25–30 s).
- The hero is built in the background after `ready` (a few seconds under software rendering). Wait for her in an eval:
  `await XX.heroBody.whenReady` (`false` = creation failed, the stand-in figure stays).
- Logic tests must not depend on real time: `XX.debug.step(n, dt=1/60)` runs `n` fixed simulation steps
  (`combatTick` + `update`, including all `XX.tick` callbacks) without rendering. Animation-clip requests
  (`XX.playClip`) are consumed in the **render** path (`chUpdate`), so check them in a later step.
  `step` uses no wall clock: zone tracking, cast-lock timers, hit-stop and the move events all advance by the
  stepped `dt` (`XX.rawDt === dt`), `XX.debug.fps` is left alone, and it ignores pause.
- `XX.debug.key(code)` dispatches real `keydown`+`keyup` events through the engine listeners;
  `XX.debug.key(code, true)` only the key-down (the key stays held until you dispatch the key-up or call
  `XX.debug.key(code)` again).
- `--keys` sends real key events: `"KeyQ"` tap, `"KeyW:1500"` hold for 1500 ms (the renderer runs at ~1 fps —
  hold for seconds), `"down:KeyW"` / `"up:KeyW"` press and release across steps, `"wait:800"`. Movement distance
  under the software renderer is tiny (dt is clamped to 0.1 s per frame); for exact logic prefer `XX.debug.step`.

---

## 2. Frame order

```
loop(now)                                   dt = min(raw,.1) * (XX.paused ? 0 : XX.timeScale); time += dt
 ├ tickRock, waterfallFX, combatTick        (melee hit moment → XX.onPlayerHit)
 ├ update(dt)                               ← wrapped once by 10-core:
 │    XX.hitScale = HIT.stop>0 ? .06 : 1;  XX.dt = dt*XX.hitScale;  XX.time += XX.dt;  XX.rawDt, XX.frame
 │    'flyStart'/'flyEnd' edge check
 │    core tick (cast-lock timer, 'charReady', zone tracking)
 │    XX.tick[i](XX.dt, rawDt)              gameplay logic, AI, timers — BEFORE the engine moves the player
 │    engine update chain                   target lock tick → movement (XX_canMove, XX_speedMul, XX.colliders,
 │                                          XX.groundFns) → rabbits, orb, element aura → camera placed (S.cam.pos)
 │    'flyStart'/'flyEnd' edge check
 │    XX.lateTick[i](XX.dt, rawDt)          camera overrides, things that follow the final player position
 ├ edTick
 └ render(dt)                               ← wrapped once by 10-core
      (units 0–2 re-bound: height / mask / road)
      updateLight → XX_light(L)
      shadow cascades → XX.drawShadow[i](c) per level (depth only, VP = light matrix), fields
      opaque pass (MSAA):  terrain, trees, grass, weeds, aquatic, props, raft, character, rabbits, models, buildings
          → XX.draw[i](false)
        rocks, cap grass, footprints, particles(0), sky, waterfall, charge FX, sword trail
          → XX.drawFx[i](dt)                 (in the MSAA buffer — anything over water gets absorbed by it)
      resolve MSAA → SF.ct/SF.dt, blit to canvas
          → XX.resolved[i](w,h)
      reflection pass (if enabled): terrain, trees, props, rocks, models, buildings, raft, character
          → XX.draw[i](true)
      water, mist particles(1), gizmo
          → XX.drawFxLate[i](dt)             (on the canvas, after water — the place for blended VFX)
          → XX.post[i](w,h)  →  XX.overlay[i](w,h)
      (engine target reticle/card DOM)
      XX.drawUI[i](dt)                      DOM / HUD refresh
```

The engine has **one** try/catch per frame; an uncaught exception stops the loop forever. Every `XX.*` list
callback runs in its own try/catch: the error goes to `XX.errors` (+ console; the `#err` box on the first occurrence
of each label) and the callback is **disabled after 3 throws**. Engine-level hooks called directly (`window.XX_*`
including `XX_heightFn` and `XX_scatter`, `XX.onPlayerHit`, `XX.input`, each `XX.groundFns[i]`, each `XX.targets[i]`)
are guarded the same way: 3 strikes per hook / per registry entry, first error of each label in the `#err` box, one
transient exception does not disable anything. Code you run from DOM event handlers, timers or promises is *your*
responsibility — wrap it with `XX.safe(fn,label)`.

A list is **snapshotted** before it runs: a callback may register or unregister callbacks (itself included) while it
runs. Nothing is skipped; a callback removed earlier in the same run is not called; one added during the run starts
with the next run.

**Clocks and hit-stop.** `HIT.stop = seconds` freezes the game: while it is > 0 the engine's own `update` runs at
6 % speed, and core applies the same factor to everything it hands out — `XX.dt`, the `dt` passed to `XX.tick` /
`XX.lateTick`, `XX.time` and the cast-lock timer — so enemies, projectiles and timers freeze together with the
player without any code in the modules. `XX.hitScale` is that factor (`.06` or `1`). `rawDt` (second argument) is
wall-clock and is not scaled: use it for UI animation only. The engine global `time` (shader `uTime`, particles) is
**not** hit-stop scaled, so `time` and `XX.time` drift apart — never compare one with the other.

---

## 3. `window.XX` reference

### 3.1 Created by `00-core-early.js` (available to every module, including early ones)

| Member | Meaning |
|-|-|
| `XX.game` | `true` in game mode. `false` (`#dev`) = demo behaviour. `XX.setGame(bool)` toggles it and `body.xx-game`. |
| `XX.dev` | `true` when the hash contains `dev`. |
| `XX.version` | string. |
| `XX.tick, lateTick, draw, drawFx, resolved, drawFxLate, post, overlay, drawUI, ready` | callback arrays, see §2. `push(fn)`; name the function (or set `fn.label`) so errors are attributable. |
| `XX.errors` | `[{label,error,frame,n}]`. `XX.logErr(label, e)` records one (console + first time `#err`). |
| `XX.loadErrors` | same array as `window.XX_loadErrors` (`[{file,error}]`). |
| `XX.safe(fn,label)` | returns a wrapper that never throws (returns `undefined`, disabled after 3 throws). |
| `XX.on(evt,fn)` → off fn, `XX.once`, `XX.off(evt,fn)`, `XX.emit(evt,a,b,c)` | event bus; listeners are individually guarded. |
| `XX.clamp, lerp, smooth(a,b,x), damp(a,b,k,dt), angDiff(a,b), dist2(ax,az,bx,bz)` | math. |
| `XX.rand()`, `rand(max)`, `rand(a,b)`, `randInt(a,b)` (inclusive), `pick(arr)` | `Math.random` helpers. |
| `XX.rng(seed)` | seeded generator `r()` ∈ [0,1) with `r.range(a,b)`, `r.int(a,b)`, `r.pick(arr)`. `XX.hash2(x,z)` ∈ [0,1). |
| `XX.world` | `{spawn:{x,z,yaw[,y,pitch,dist]}, sites:[], zones:[], waterfalls:[]}` — owned by the world module; core fills missing fields with the stub `{spawn:{x:-70,z:10,yaw:0}, sites:[], zones:[], waterfalls:[]}`. |
| `XX.worldData` | `{MESAS:[…], SITES:[…], WF:{…}}` replacing the demo terrain set pieces — **must be set by an early module** (read while the engine script is parsed). See §4.1. |
| `XX.flags` | `doubleJump:true, flight:true, noRiver:false, noSea:false, noWaterfall:false, noRaft:false, demoTargets:false` (§4). |
| `XX.colliders`, `XX.groundFns`, `XX.targets` | engine-wired registries (§4.6, §4.7). |
| `XX.lockRange` (18 m), `XX.lockApproach` (5 m) | target-lock tuning (§4.7). |
| `XX.timeScale` | module-owned slow motion: multiplies the frame dt (clamp 0..4). **Never changed by `setState`** — a slow-motion value survives pause/resume; reset it yourself. |
| `XX.paused` | `true` while `XX.state==='paused'` (set by `setState`; the engine dt is 0). Read-only for modules. |
| `XX.hitScale` | `.06` while the engine hit-stop runs, else `1` (already applied to `XX.dt`; §2). |
| `XX.keyMap` | action → code or codes (§4.5). |

### 3.2 Created by `10-core.js`

**Time / state**

| Member | Meaning |
|-|-|
| `XX.time` | game seconds = Σ `XX.dt`: scaled by `timeScale` **and hit-stop**, stops while paused. This is the clock for cooldowns, buffs, AI. The engine global `time` has no hit-stop scaling (§2) — a different clock. |
| `XX.dt`, `XX.rawDt` | game dt of this frame (what `XX.tick` receives) / wall-clock dt. `XX.frame` = update counter (rendered frames + `XX.debug.step` steps). |
| `XX.state` | `'title' \| 'play' \| 'paused' \| 'dead' \| 'menu'`. Core starts in `'play'`; the hud module switches to `'title'` when it loads. |
| `XX.setState(s)` | changes state, sets `XX.paused` (`true` only for `'paused'`; `timeScale` is untouched), emits `'state'(s, prev)`. Player input is frozen in every state except `'play'`: movement, jump, dodge, flight control (also the Space tap that leaves flight and hold-to-fly), and attacks from **any** source (key, left tap, touch button). |
| `XX.isReady`, `XX.onReady(fn,label)` | run once the world exists (immediately if already booted). |
| `XX.reg(listName, fn, label)` → unregister fn | labelled `XX[listName].push`. Calling the unregister function from inside a callback is safe (§2). |

**Movement**

| Member | Meaning |
|-|-|
| `XX.move.speedMul` | base speed multiplier (agility). |
| `XX.move.mods` | named multipliers: `XX.move.mods.swift=1.3`; `delete` to remove. Final = `speedMul × Π mods` (clamped 0..10), applied to walk/run/swim/fly speed. |
| `XX.lockMove(key, on=true)` | named movement lock (`on===false` releases). |
| `XX.castLock(sec)` | timed lock (max of current and `sec`). |
| `XX.canMove()` | `state==='play' && !XX.player.dead && no locks`. While false the engine zeroes move input, jump and dodge, ignores the Space tap / hold that would start or end flight, and velocity decays. In flight the player **hovers** (target vertical speed 0 — no rise, no descend, no sink) and stays in flight. |
| `XX.isDodging()` | `S.player.dodge > 0` — the dodge i-frame window (0.34 s). Combat must ignore damage while true. |
| `XX.teleport(x,z[,yaw[,y]])` | place on the ground, reset motion (ends flight → `'flyEnd'`) and the target lock. Without `y`: the terrain, or a surface within one step (0.5 m) above it — a spawn under a roof, gate or upper terrace stays **under** it. With `y`: the highest standable surface not more than one step above `y` (use it for upper floors, bridges, roofs). `XX.respawn()` = `XX.world.spawn` (`spawn.y` optional, same meaning) + `'respawn'`. |
| `XX.groundY(x,z[,fromY])` | highest standable surface (terrain, props, rocks, `groundFns`) not more than `MOVE.step` above `fromY`. Without `fromY`: the highest surface of all (roof tops included). |
| `XX.collide(o, r=.32)` | push any `{x,y,z[,vx,vz]}` out of `XX.colliders` (enemies may use it). Returns `true` on contact. |

**Input** (§4.5): `XX.bind(codeOrAction, fn(e,code), {states})`, `XX.bindUp`, `XX.keys` (Set of held codes),
`XX.input(code,down,e)` (called by the engine), `XX.press(codeOrAction)` (for touch buttons), `XX.actionsOf(code)`,
`XX.onAttack`, `XX.doAttack(e)` → bool, `XX.lockNext()`, `XX.lockOff()`, `XX.target()`, `XX.isHardLock()`, `XX.autoPause`.

**Save** — one localStorage key `yunmeng.save.v1`, fully guarded: `XX.save.get(k, def)`, `XX.save.set(k, v)`
(debounced write 400 ms, also on `pagehide`), `XX.save.flush()` → bool, `XX.save.clear()`, `XX.save.data`,
`XX.save.ok`. Values must be JSON-serialisable. Suggested keys: `player`, `settings`. A stored value that is not a
plain JSON object (corrupt text, a number, a string, an array) is treated as **no save** (`data = {}`), never a throw.

**Helpers**

| Member | Meaning |
|-|-|
| `XX.project(x,y,z[,out])` | world → screen: `{x,y}` CSS px (viewport coords, ready for `position:fixed`), `w` clip depth (≈ distance along the view), `on` (in front and inside the frame). Uses the engine `VP` of the last render. |
| `XX.pointerAim(e)` | mouse event → `[x,y,z]` on terrain/water (`.ground===true`) or a point 60 m along the ray; no event = screen centre. |
| `XX.playClip(name, rate=1, opts)` | character clip request (§4.8). `XX.stopClip()`, `XX.hasClips()`. |
| `XX.grabScreen()` | inside an `XX.post` callback: copies the finished canvas into an RGBA8 texture, returns it bound on `TEXTURE7` (active unit back to 0). **In HDR mode (`SF.hdr`) the canvas is still empty when `XX.post` starts** (the scene is in `SF.frame`/`SF.color`, RGBA16F); the atmo module reads `SF.color` instead and writes the graded LDR frame itself. Do not use `grabScreen` there. |
| `XX.makeTex(w,h,ifmt,fmt,type,data[,filter=gl.LINEAR])` | creates a clamped 2D texture **through unit 7** (left bound there, active unit back to 0). Use this, not the engine's bare `makeTex` (§5.4 texture rule). |
| `XX.bindTex(tex[,unit=7])` | binds a 2D texture on a unit and returns to unit 0. |
| `XX.mat` | `ident()`, `trs(x,y,z,yaw=0,sx=1,sy=sx,sz=sx[,out])` → model matrix (column-major `Float32Array(16)`: scale, rotate about Y, translate; local +Z → forward, local +X → **left**), `mul(a,b)` (= `M4.mul`, `b` applied first), `fwd(yaw)` → `[x,z]`, `right(yaw)` → `[x,z]`. |
| `XX.sphereVisible(x,y,z,r)`, `XX.boxVisible(x0,y0,z0,x1,y1,z1)` | frustum test against the pass being drawn (main or reflection). `false` = certainly outside — skip the draw. |
| `XX.setQuality('low'\|'med'\|'high'\|'ultra')` | engine quality preset. |
| `XX.zone`, `XX.zoneAt(x,z)` | current entry of `XX.world.zones` (checked every 0.4 s of simulation time — works under `XX.debug.step`, stops while paused; emits `'enterZone'(zone, prev)`). Zone shape: `{id,name,lv,x,z,r}` or `{…,x0,z0,x1,z1}`, optional `prio` (default: smaller circle wins). |
| `XX.debug` | `.fps` (rendered frames only), `.frame`, `.pos`, `.tp(x,z,yaw)`, `.setTod(hours)`, `.cam(yaw,pitch,dist)`, `.errors()`, `.key(code[,holdDown])`, `.step(n,dt)`. |

### 3.3 Inter-module contracts (stubs in core; **owners extend these objects, never replace them**)

```js
XX.player = { hp, hpMax, mp, mpMax, lv, exp,
  stats:{vitality,strength,spirit,agility,perception,comprehension}, statPts, skillPts, stones,
  equipped:{melee,ranged,passive,buff},          // skill ids or null
  learned:{}, buffs:[], statuses:[], invuln:0, dead:false }   // plain data; combat owns the logic
// position / motion is NOT here: it is the engine's S.player (§5.1)

XX.enemies = []   // each {id,type,name,lv,x,y,z,yaw,r,h,hp,hpMax,alive,elite,boss,statuses:[],…}  (enemies owns)
                 // optional `chip` (target-frame chip text, e.g. rivals 「競者」); `rival`, `noKill` + `onYield` (route rivals)
                  // an enemy object is a valid lock-on candidate as is (§4.7)

XX.combat = { cast(slot)            // 'melee'|'ranged'|'buff' → bool
            , basicAttack()         // → bool
            , damageEnemy(e, amount, opts)   // → damage dealt
            , damagePlayer(amount, opts)     // → damage dealt (must honour XX.isDodging() and player.invuln)
            , healPlayer(amount), gainExp(n), expToNext(lv), recalc() }   // stubs warn once and return 0/false

XX.fx = {}        // VFX helpers (combat owns)
XX.ui = { toast(msg)                               // default: engine toast
        , floatText(x,y,z,text,color,size)         // stub (hud owns)
        , banner(title, sub) }                     // default: engine toast
XX.DB = null      // data tables (20-data.js)
```

Use `Object.assign(XX.combat, {...})` / property writes so that references taken by other modules stay valid.
A module must tolerate a missing peer (stubs return neutral values and `console.warn` once).

### 3.4 Events (`XX.on(name, fn)`)

| Event | Args | Emitted by |
|-|-|-|
| `ready` | – | core, right before the first frame |
| `charReady` | `HERO` | 51, when the hero can be drawn (async, after `ready`) |
| `spawn` / `respawn` | spawn object / – | core |
| `state` | `new, prev` | core `setState` |
| `escape` | event | core (Esc pressed, any state) |
| `keydown` / `keyup` | `code, event` | core `XX.input` |
| `interact` | `target\|null, event` | core (F) |
| `jump`, `doubleJump`, `dodge`, `land` | `land`: impact speed (0 when landing from flight) | engine movement via core |
| `flyStart`, `flyEnd` | – | core, from the `S.player.fly` edge: **always paired**, whatever starts or ends the flight (third Space / hold, tap, landing — after `land` —, deep water, `XX.teleport`, a module writing `S.player.fly`). Emitted at the next update at the latest. |
| `enterZone` | `zone\|null, prev` | core |
| `levelup`, `realm`, `enemyKilled`, `playerHit`, `playerDead`, `skillCast`, `equipChanged`, `statsChanged` | by convention: `levelup(lv)`, `realm(index,name)`, `enemyKilled(enemy)`, `playerHit(amount,opts)`, `playerDead()`, `skillCast(skill,slot)`, `equipChanged(slot,id)`, `statsChanged()` | combat / enemies (owners emit; anyone may listen) |
| `realmLevel`, `breakthrough`, `breakAttempt`, `cultivate`, `xinfa`, `yiGained`, `immune` | `realmLevel(track,realmIdx,lv)`, `breakthrough(id,ok,info)`, `breakAttempt(id,ok,{chance,roll,info})` (STEP 2, fired when an attempt is committed, before its 4 s sequence), `cultivate(kind,value)`, `xinfa(id)`, `yiGained(type)`, `immune(enemy)` (a 凡人 hit a 妖 for 0); `levelup(lv)` now fires when the hidden power floor(P) changes (no UI) | realm (62-realm.js; STEP 5 adds `immortal(1)` after a T4 success, docs/modules/realms.md §10) |

---

## 4. Engine hooks

All are no-ops unless `XX.game===true`. Engine helpers: `XXG()` (game mode?), `XXF(k)` (flag), `XXWD()`
(`XX.worldData` or `{}`), `xxCall(name,a,b,c)` (guarded `window[name]`), `xxM(name,a,b,c)` (guarded `XX[name]`).

### 4.1 Terrain (hooks 1–2) — early modules only

- `window.XX_heightFn = (x, z, base) => y` replaces `heightFn`. `base(x,z)` is the demo's analytic terrain
  (`heightFn0`). Called 262 144 times while baking the 512×512 height field (`N=512, CELL=2`, world ±512 m), so keep
  it cheap; engine helpers `fbm(x,y,octaves)`, `perlin`, `sstep`, `lerp`, `clamp` are usable inside it (they exist
  by the time it is called). **Must be defined in a file `NN<10`.** Guarded: a throw is logged (3 strikes, then the
  hook is ignored) and a non-finite result (`NaN`, `±Infinity`, not a number) is logged once; in both cases that
  sample falls back to `base(x,z)`, so the world still builds — but check the `#err` box, the terrain is then not
  what you meant.
- `XX.worldData = {MESAS, SITES, WF}` (early): `MESAS:[]` removes the two mesas (shape `{x,z,rx,rz,rot,h:[h1,h2],seed}`),
  `SITES:[]` removes the pond basins, `WF:{x,z,top,lipX,v0,width}` moves the waterfall (`z` given ⇒ not snapped to
  the river). Empty arrays are safe.
  `SITES` entries are **raw specs**; the engine derives the rest (`n`, `t`, `half`). A site is an elliptical basin
  carved into the terrain down to `-D` (below the water plane y=0 ⇒ a still pond with aquatic plants):
  - absolute: `{kind:'A'|'B', x, z, rot, along, across, D, seed}` — centre `x,z`, `rot` = angle (rad) of the long
    axis measured from +X, `along` / `across` = half-axes in metres (defaults 12 / 8), `D` = depth (default 0.8),
    `seed` = shore-noise seed. `kind` picks the bank profile: `'A'` low rim (+0.15 m), `'B'` higher rim (+0.3 m).
  - river-relative (no `z`): `{kind, x, side:±1, dr, along, across, D, seed}` — `dr` metres beside the river axis at
    `x` (how the demo's two ponds are placed).
- Flags: `noRiver`/`noSea` zero the JS current (`flowAt`); `noWaterfall` hides waterfall mesh, mist and foam ring;
  `noRaft` removes the raft: not drawn, not simulated, no foam/wake source (it is a lock target only with
  `flags.demoTargets`). The **GLSL** river/coast/sand terms (`riverZ` in COMMON, coast at x>104, sand below
  y 2.8 …) are *not* gated — that is the world owner's edit.
- `window.XX_scatter = ctx => bool` is called once in `buildWorld` after the height and road fields exist
  (`hAt` works). `ctx = {rocks, trees, rnd, nearRoad(x,z,margin), opt}`; push your own entries and/or change
  `ctx.opt = {rocks:85, trees:140, hero:true, cx:-70, cz:10, rockClear:9, treeClear:22, rockOk:null, treeOk:null}`
  (`rockOk(x,z,h,r)` / `treeOk(x,z,h)` filters, `cx,cz` = spawn clearing centre, `hero` = the big tree near it).
  Return `true` to skip the default scatter entirely. Guarded: if it throws, the error is reported, everything it
  pushed and every `ctx.opt` change is rolled back, and the default scatter runs.
  Rock: `{x,z,y,r,sy,seed,rot}` (`y≈h-r*.25`, `sy≈r*.55…9`; breakable when `r<1.8`).
  Tree: `{x,z,y,s,seed,rot,type}` (`type` 0 broadleaf, 1, 2 conifer; `s` scale ≈ .75–1.3).

### 4.2 Spawn / ready (hook 3)

Boot: `buildWorld → edInit → buildAquatic → initGL → setQuality → resetRaft(55) → XX_spawn() → UI init →
XX_ready() → hide #loading → loop` (loading screen: `docs/modules/loading.md`). Core implements both: `XX_spawn` teleports to
`XX.world.spawn` (`XX.teleport(x,z,yaw,y)` — `spawn.y` optional, see §3.2; camera pitch −0.2, dist 6.5 unless
`spawn.pitch/dist`), `XX_ready` runs `XX.ready`.

### 4.3 Draw hooks (hooks 4–5) and GL state

Before any hook the engine has `VP`, `invVP`, `S.cam.pos`, `L` (light) ready.

**State contract.** The engine function `xxGLReset()` puts the pass state back **before the list, after every
single callback, and after the list** — so each callback, whichever module registered before it, starts from exactly
the state in the table: framebuffer + viewport of the pass, VAO `null`, **texture units 0/1/2 re-bound to the terrain
height / mask / road textures**, active texture 0, `BLEND` off, blend equation `FUNC_ADD`, `DEPTH_TEST` and
`depthMask` as listed for the pass, `depthFunc(LEQUAL)`, `CULL_FACE` off, `SCISSOR_TEST` off, colour mask all.
A callback may leave any of those dirty. Anything else you change — `frontFace`, `blendFunc` (set it every time you
enable blending; nothing resets it), stencil, pixel-store, polygon offset, textures bound on units 3–6 / 8–15 — you
**must restore yourself**. Units 3–6 and 8–15 belong to the engine (§5.4): never bind there.

| List | When / target | State on entry | Notes |
|-|-|-|-|
| `XX.draw(refl)` | `refl=false`: main opaque pass into the 4× MSAA buffer `SF.ms` (after buildings, before rocks/particles/sky). `refl=true`: water reflection pass into `RFL.fb` (half res or less; only when reflections are on and the camera is above water). | depth test on, depth write on, blend off, cull off. In the reflection pass: `VP` mirrored about y=0, `S.cam.pos` mirrored, `CLIPY=0`, `frontFace(CW)`. | Opaque geometry only. Use `setCommon(p)`; in the fragment shader `if(worldPos.y<uClipY)discard;` so reflections do not show underwater parts. Skip expensive things when `refl`. Cull with `XX.sphereVisible`. |
| `XX.drawFx(dt)` | still in `SF.ms`, after sky, waterfall, charge FX and sword trail. | depth test on, depth write on, blend off. The depth buffer holds the opaque scene (the sky does not write depth). | Real (MSAA) depth test. **Drawn before the water**: the water pass uses this image as its refraction source, so whatever you draw here in front of or above a water surface is treated as lying *under* the water — absorbed and tinted (an additive glow over a 2.5 m deep river loses ~98 %). Use it for effects that stay over land, or that must be refracted / reflected-in-refraction (things really under water). Everything else → `drawFxLate`. Blending: `gl.enable(gl.BLEND); gl.blendFunc(…); gl.depthMask(false)` yourself. |
| `XX.resolved(w,h)` | canvas bound (HDR: `SF.frame` bound); the scene is resolved into `SF.ct` (RGBA8, or RGBA16F while `SF.hdr`) and `SF.dt` (DEPTH24 texture) and copied to the canvas. Water, mist and reflection not drawn yet. | depth test on, depth write on, blend off (canvas: see below) | Screen-space effects that should sit *under* the water. Bind `SF.ct`/`SF.dt` on unit 7 (the engine binds them on 8/9 right after this hook). |
| `XX.drawFxLate(dt)` | canvas bound (HDR: `SF.frame` bound, RGBA16F), after water and mist particles, before post. | **depth test off, depth write off**, blend off. `SF.ct`/`SF.dt` bound on units 8/9. | **The place for additive / alpha VFX** (skill effects, auras, projectiles, petals of light): correct over land *and* water. The canvas has no scene depth, so reject occluded fragments yourself against `uSceneD` — one line, see below. Limits: no MSAA on your edges (irrelevant for soft sprites), and the water surface is not in `SF.dt`, so an effect placed *under* the water surface shows through the water unabsorbed (put those in `drawFx`). |
| `XX.post(w,h)` | canvas bound (HDR: the finished frame is in `SF.frame`/`SF.color`; set `SF.presented=true` once a post callback has drawn the final frame to the canvas, otherwise the engine blits `SF.frame` and sets `SF.failedHDR`), frame complete (water, mist particles, late FX drawn). | depth test on, depth write on, blend off (canvas: see below) | Fullscreen passes: `const t=XX.grabScreen()` (unit 7), then draw with `fsVAO` (one big triangle, attribute 0 = clip xy): `gl.bindVertexArray(fsVAO); gl.drawArrays(gl.TRIANGLES,0,3)`. `SF.ct`/`SF.dt` are still bound on units 8/9 (**opaque scene only — no water**; the samplers `uSceneC`/`uSceneD` are auto-assigned by `program()`). Disable `DEPTH_TEST` for fullscreen quads. |
| `XX.overlay(w,h)` | after post, canvas bound. | same as post | GL overlays that must not be graded (markers, world-space bars). |
| `XX.drawUI(dt)` | after `render` returns. | – | DOM/HUD updates; `XX.project` is valid here. |

`w,h` = `canvas.width/height` (device pixels × quality scale — not CSS pixels).

**Occlusion on the canvas** (`drawFxLate`, `overlay`, world-space geometry in `post`). The canvas's own depth buffer
is **empty** (only colour is copied to it), so "depth test on" there gives no occlusion by the scene. `SF.dt` has
the same size and projection as the canvas, so the test is one line in your fragment shader:

```glsl
uniform highp sampler2D uSceneD;                 // unit 9, assigned by program()
…
if (gl_FragCoord.z > texelFetch(uSceneD, ivec2(gl_FragCoord.xy), 0).r) discard;   // behind opaque geometry
```

(For a soft edge instead of a hard cut, linearise both depths as the engine's mist does:
`lin(d) = 2.*n*f/(f+n-(d*2.-1.)*(f-n))` with `n=.08, f=5000.`, then `alpha *= clamp((lin(scene)-lin(frag))/.6, 0., 1.)`.)

**Canvas alpha.** The WebGL context is `alpha:true, premultipliedAlpha:true`, and in `resolved`, `drawFxLate`, `post`
and `overlay` you draw straight onto the canvas. If you write alpha < 1 there (plain `SRC_ALPHA, ONE_MINUS_SRC_ALPHA`
blending does, so does copying a texture's alpha), the page background shines through the canvas. Keep canvas alpha
at 1: blend with `gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE)` (additive:
`gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE)`), or `gl.colorMask(true,true,true,false)` while you draw
(the mask is reset for you), and output `alpha = 1` from opaque fullscreen passes.

### 4.4 Light and fog (hooks 6–7)

`window.XX_light = L => {…}` runs at the end of `updateLight()` every frame. `L` fields (all linear RGB arrays
unless noted): `sun` (direct light colour, moon at night), `dir` (unit vector **towards** the light), `sunDir`,
`moonDir`, `amb`, `hor` (horizon/fog colour), `horSun` (horizon towards the sun), `zen`, `disk` (sun disk),
`night` (0..1), `morn` (0..1), `fogK` (fog density multiplier, reset to 1 before the hook). Mutate them to grade
the frame — every program gets them through `setCommon` (`uSunC,uL,uAmb,uHor,uHorSun,uZen,uFogD…`).
Only one function can be the hook: chain if another module set it (`const prev=window.XX_light`).
Knobs without a hook: `S.tod` (hours; read-only for modules: the clock is `XX.day`, see `modules/day.md`; `XX.debug.setTod(h)` sets **and holds** it),
`S.cloud` (0..1), `S.aer` (haze, `uFogD=.0021*S.aer*L.fogK`), `S.wind.s/.d`.
Day / night: `XX.day.isNight()`, `.nightK()`, `.dayK()`; events `newDay`, `nightChange`, `todJump`. An in-game day lasts one real hour.
Cloud shadows arrive through `treeSh(p,n)` / `treeSh1(p,n)` (macros over the real functions); `cloudSh(p)` alone gives the factor.
Texture units **28, 29** hold the tree atlases (`docs/modules/trees.md`; stay bound: never bind over them). `XX.trees.add({kind,x,y,z,s,rot,seed})` places a tree outside `trees[]`.

Texture units **20–24** are the sky module's (20, 21, 24 stay bound: sample them, never bind over them).
Texture units **25, 26** are shared scratch of the creature kit and the water (`docs/modules/water.md`): bind right before your own draw, never rely on what is there. `XX.water.bind(p)` binds the baked wave / caustic / foam texture for `uniform sampler2D uWN`.
Sky and fog *shaders* (`skyFS`, `fog()` in COMMON) are the atmosphere owner's to edit.

### 4.5 Input (hook 9)

In game mode the engine keeps only: WASD/arrows (move), Shift (run / fly boost), Space (jump logic, §4.9),
the descend key (`XX.keyMap.descend`, default **X**; flight only), the dodge key, mouse drag (orbit), wheel (zoom).
**Every** key-down/up also goes to `XX.input(code, down, event)`. Not handled by the engine any more: H, R, Y, Q, N, B, V, G, F, J, 1–4, U, L, I, K,
E, T, Z, X (demo: clear crates — now the descend key), Tab (editor), Ctrl+Z/Y/S/O/D (editor), middle click,
right-click orb.
Pseudo codes: `'Mouse1'` (middle button down), `'Mouse2'` (short right click: <8 px, <350 ms) — down only.
Left tap on the canvas (<6 px, <260 ms), the touch 攻 button and the `attack` key all go through `XX.doAttack(e)`:
**only in state `'play'` and while `XX.player.dead` is false**, it calls `XX.onAttack(e)` if that is a function, else
(when `XX.canMove()`) the engine `attack()`. `XX.onAttack` is therefore never called on the title screen, in a menu,
while paused or dead. It *is* called during a cast lock (`XX.canMove()===false` in state `'play'`) — buffering or
ignoring such presses is combat's decision.

Rules of the key path:

- **Text fields**: keys typed in an `<input>` (except sliders), `<textarea>`, `<select>` or `contenteditable`
  element never reach the game — neither key-down nor key-up.
- **Key-up is symmetric**: a key-up (and `XX.bindUp`, `'keyup'`, the Space-tap test) is delivered only if the
  matching key-down was delivered to the game. When the window loses focus every held key is released: `XX.input(code,
  false, null)` fires for each (the event argument is `null` — handlers must tolerate that), then `XX.keys` is empty.
- **Ctrl**: `Ctrl+<game key>` (any code in `XX.keyMap`, WASD, arrows, Space, digits, and S/D/O/Z/Y) has its browser
  default prevented (no find-bar, reload, bookmark dialog …) and still fires the game action. `Ctrl+W`, `Ctrl+T` and
  `Ctrl+N` **cannot** be blocked by any page — which is why Ctrl is not a game key (the demo's Ctrl-descend + W would
  close the tab) and why you should never bind an action to a Ctrl combination.
- **Cmd / Win** (`metaKey`) combinations are ignored by the game entirely and left to the OS / browser.

`XX.keyMap` defaults:

| Action | Codes | Default handler in core |
|-|-|-|
| `jump` | `Space` | engine (fixed) |
| `dodge` | `KeyC` | engine (remappable: the engine reads `XX.keyMap.dodge`, string or array) |
| `descend` | `KeyX` | engine: descend in sword flight (string or array; the touch 降 button does the same) |
| `attack` | `KeyJ` (+ left tap, touch 攻) | `XX.doAttack` → `XX.onAttack` or engine `attack()` |
| `melee` | `KeyQ` | – (combat binds) |
| `ranged` | `KeyE`, `Mouse2` | – |
| `buff` | `KeyR` | – |
| `skillBook` | `KeyK` | – (hud) |
| `sheet` | `KeyB` | – (hud) |
| `lock` | `Tab`, `Mouse1` | Tab: lock nearest / cycle; middle click: lock, or release when hard-locked |
| `pause` | `Escape` | emits `'escape'`; toggles `play ⇄ paused` while `XX.autoPause` (hud sets it `false` to own Esc) |
| `interact` | `KeyF` | emits `'interact'(XX.target(), e)` |
| `map` | `KeyM` | – |

```js
const off = XX.bind('melee', (e, code) => XX.combat.cast('melee'));      // fires only in state 'play'
XX.bind('skillBook', toggleBook, {states:['play','menu']});
XX.bind('Escape', closeTop, {states:'any'});
XX.bindUp('KeyQ', release);                                               // key-up
```

Handlers are guarded. A handler bound to an action follows `XX.keyMap` changes. Every `XX.keyMap` value may be a
code or an array of codes (also `dodge` and `descend`, which the engine reads directly). `XX.press(action)` works for
every action including `'dodge'` and `'jump'`. Touch: `81-touch-ui.js` places every control (`docs/modules/hud.md`, Touch layout); `VPAD.reset()` lets go of the stick,
held buttons and camera drag. Do not add `body.touch` positions elsewhere.

### 4.6 Colliders and standable surfaces (hook 11)

```js
XX.colliders.push({x, z, r, h: 3});                   // circle; top = hAt(x,z)+h (cached into .top on first use)
XX.colliders.push({x, z, r, top: 21.5, bot: 18});     // absolute y range
XX.colliders.push({x, z, hw, hd, yaw, top, bot});     // oriented box: hd = half extent along the box's forward
                                                      // (sin yaw, cos yaw); hw = half extent along its local X axis
                                                      // (cos yaw, −sin yaw) — the box's LEFT side, see §5.1
```

Applied to the player after rocks, props and demo buildings (player radius .32). A collider is ignored when the
feet are above `top-.25` (you can stand on it if a ground function says so) or the head (`y+1.7`) is below `bot`.
No `top` = infinitely tall. `off:true` disables one; `hitT` is stamped with **`XX.time`** on contact (compare it
with `XX.time`, not with the engine global `time` — different clocks, §2). Plain
arrays — keep the count in the hundreds (linear scan per frame).

```js
XX.groundFns.push((x, z, curY) => insideMyTerrace(x,z) ? 21.5 : null);
```

`groundAt(x,z,curY)` = max(terrain, prop tops, rock tops, every ground function result `y` with
`y <= curY + MOVE.step` (0.5 m)). Return the surface height or `null`; for multi-level structures pick the level
from `curY`. Stairs = steps ≤ 0.5 m. The slope limit is waived where such a surface exists, the player falls
(`P.air`) when the ground drops more than 0.7 m, lands on surfaces above water, and does not swim while standing on
one. A ground function is guarded like every hook (3 throws ⇒ disabled, `fn.off = true`). The camera only avoids the *terrain*. Enemies/others can query
`XX.groundY(x,z,fromY)`.

### 4.7 Combat hooks and target lock (hook 12)

`XX.onPlayerHit = info => bool` — called by the engine:

| `info.kind` | When | Fields |
|-|-|-|
| `'melee'` | 30 % into the 0.34 s swing (`combatTick`) | `x,y,z,yaw` (player), `range:2.1`, `cone:.25` (min dot between facing and target direction). Return **`true`** to consume the swing (skips the demo rabbit/rock hit). |
| `'orb'` | engine orb explodes (`mgExplode`) | `x,y,z` centre, `range` 7.2, `cone:-1` (full circle), `why` |
| `'charge'` | engine charge release (`chgRelease`) | player pos, `range`, `cone:-1`, `stage` 1–3, `lvl` |

The orb and charge are not reachable from game-mode keys, but modules may call `mgCast(aim)` / `chgStart()` /
`chgRelease()` as ready-made effects.

**Target lock** uses the engine's `TGT` system. `XX.targets` is a list of providers
`fn(P /*S.player*/, range) => iterable` of candidates:

```js
{ x, y, z,            // live world position (y = feet; default terrain height)
  r, h,               // radius (.5) and height (1.6) — reticle size / aim point y + h*.55
  alive,              // false (or dead:true) ⇒ invalid
  kind:'enemy', ref,  // optional; `ref` gives identity when you return wrapper objects
  name, lv, hp, hpMax,// shown on the engine target card
  reach, atk, act }   // melee reach (r+1.5), attackable (true), verb
```

Return an **iterable** (array, Set, generator) of candidates, or `null`/nothing for none; a plain array may also be
pushed into `XX.targets` directly instead of a function. Guarded like every hook: a throw, or a return value that is
not iterable, costs the provider one strike (3 ⇒ disabled, `fn.off = true`) and that provider contributes no
candidates for that scan; candidates with a non-finite position are skipped.
Return the **same live objects every scan** (the `XX.enemies` entries qualify as is) — the engine re-reads
position each frame from the object. Scan every 0.12 s within `XX.lockRange` (18 m). Soft lock: the nearest/most
central candidate is auto-selected (`TGT.auto`, set `false` to disable); `XX.lockNext()` hard-locks or cycles,
`XX.lockOff()` releases, `XX.target()` returns the current candidate or `null`. Hard lock drops beyond
`lockRange×1.9`. The engine `attack()` assist depends on the lock:
**hard lock** — always turns the player to the target (anywhere in range); **soft (auto) lock** — only when the
target is within `max(XX.lockApproach, reach)` (any direction), or farther but inside the front cone (±60° of the
player's facing, up to `lockRange`). Otherwise the swing goes where the player faces / moves, so a soft-locked enemy
15 m behind never steals the swing. In both modes, a target farther than `reach` but within `XX.lockApproach` (5 m)
is auto-approached first (ground only). Demo targets (rabbits, rocks, raft) are excluded unless
`XX.flags.demoTargets`. The reticle `#tgRet` and card `#tgCard` are engine DOM (hud may restyle/hide via CSS).
`XX.onInteract(candidate)` is called for an `interact()` on an `xx` target (engine `E` path; not bound by default).

### 4.8 Character clips (hook 10)

`XX.playClip(name, rate=1, opts)` → `false` while the hero is not ready.
`name`: a key of `XX.heroActs` (`src/xx/51-hero-acts.js`): `atk1 atk2 atk3 charge release dodge hurt bow wave spin cast gather mine` …
`opts`: `t0` (start fraction 0..0.9), `hold` (seconds the clip owns the body before walking may interrupt it), `rate`.
The clip starts at once and cross-fades; `XX.stopClip()` ends it early; `HERO.clipDur(name)` = seconds at rate 1.
A normal attack (`attack()` → `P.atk`) plays `basic1..3` by itself, following `XX.combat.comboIdx()`.

### 4.9 Movement (hook 8)

- Space on the ground = jump (`P.jumps=1`); first Space in the air = **double jump** (`P.jumps=2`, puff + ring;
  also after walking off a ledge); next Space in the air = sword flight. Holding Space also starts flight, but the
  `MOVE.flyHold` (0.4 s) timer only runs **while falling** (`P.vy <= 0`, i.e. after the apex of the double jump):
  holding Space for a full-height double jump (the engine's variable jump height) does not start flight by itself;
  keeping it held 0.4 s into the fall does. In flight: hold Space rise, hold **X** (`XX.keyMap.descend`) descend,
  Shift boost, **short tap (<240 ms) of Space = leave flight**; landing and diving into deep water end it.
  None of this reacts while `XX.canMove()` is false (menus, pause, cast lock, death): the player keeps hovering.
  `XX.flags.doubleJump=false` / `XX.flags.flight=false` disable either.
- `MOVE` (engine global, mutable): `walk 3.2, run 7, fly 11, flyRun 19, swim 2.2, swimRun 3.4, flyTop 220,
  flyUp 5.5, flyDown -7, flySink -1.1, edge 10` (world clamp = ±(512−edge)), `slope 1.6, step .5, jumpK 1, djK .92`
  (× `JUMP_V` 7.4), `flyHold .4, dodgeCd .6, dodgeV0 3, dodgeV1 11`. Constants: `GRAV 22`, `JUMP_V 7.4`,
  `DODGE_T .34`, `SWING .34`.
- `window.XX_speedMul` (number or function) and `window.XX_canMove` (function) are owned by core — use
  `XX.move.*` / `XX.lockMove` / `XX.castLock`.
- `window.XX_onMove(kind,arg)` (`'jump','djump','dodge','land'`) is owned by core → events. `flyStart` / `flyEnd`
  are not sent through it: core derives them from the `S.player.fly` edge (§3.4).
- To end flight from code: `S.player.fly=false; S.player.air=true` (`'flyEnd'` follows). To start it:
  `S.player.fly=true; S.player.air=false; S.player.flyT=0` (`'flyStart'` follows). To launch: `S.player.vy=…; S.player.air=true`.
- Landing: a standable surface from a ground function (deck, bridge, pier) that lies above the water is landed on
  before the deep-water test, at any frame rate, both when falling and when descending in flight.

### 4.10 Game-mode CSS

`body.xx-game` hides `#perf, #panel, #help, #uiTog, #mgBar, #eqBtn, #eqPanel, #edBar, #mdPanel, #geoPanel,
#bdHint` and the sandbox touch buttons with `display:none!important` (DOM kept — never remove engine ids), sets the
serif font stack, and recolours `#loading` (paper + gold, `docs/modules/loading.md`). Still visible and available for restyling: `#toast`,
`#tgRet`, `#tgCard`, `#err`, `#vpad`.
Z-indices in use: canvas 0, target 9, vpad 20, panels 30–40, loading 60.

---

## 5. Engine facts

### 5.1 Player, camera

`S.player` (`P`): `x,z` position, `y` feet height, `yaw` (0 = +Z; **forward = (sin yaw, cos yaw)**, **right =
(−cos yaw, sin yaw)** — the world is right-handed with Y up, so when you face +Z (yaw 0) **+X is on your left**;
`XX.mat.fwd(yaw)` / `XX.mat.right(yaw)` return these, and the same holds for `S.cam.yaw`), `vx,vy,vz`, `ph` (stride phase), `air`, `fly`, `flyT`, `swim`, `dodge` (time left, 0.34 → 0),
`dcd` (dodge cooldown), `ddir`, `dback`, `airDash`, `land` (landing squash timer), `atk` (swing time left),
`atkHit`, `onRaft`, `jumps`, `lock` (input frozen this frame). `S.hp` is the horse gait phase — **not** hit points.
`S.keys` = Set of held codes; one-shots `S.act.jump`, `S.act.dodge` (set them to trigger from code).
`place(x,z,yaw,pitch,dist)` teleports without setting `y` — prefer `XX.teleport`.

`S.cam = {yaw, pitch (−1.35..0.45), dist (2..90), pos:[x,y,z]}`: orbit camera looking at
`[P.x, P.y+eyeH(), P.z]` (`eyeH()` 1.45, 1.0 in flight). `pos` is recomputed at the end of every `update`
(override it in `XX.lateTick`). `camDir()` = unit view direction. Projection: FOV 58° vertical, near 0.08, far 5000.
Matrices (column-major `Float32Array(16)`): **`VP`** (view-projection), **`invVP`**; `M4.persp/lookAt/mul`,
`invert(m)`. Project a point: `XX.project`, or by hand
`w=VP[3]*x+VP[7]*y+VP[11]*z+VP[15]; ndcX=(VP[0]*x+VP[4]*y+VP[8]*z+VP[12])/w; ndcY=(VP[1]*x+VP[5]*y+VP[9]*z+VP[13])/w`.
Camera shake: `HIT.shake = .3` (decays); hit-stop: `HIT.stop = .06` seconds — the engine update **and** everything
core hands to modules (`XX.dt`, tick dt, `XX.time`, cast lock) run at 6 % speed while it lasts (§2; `XX.hitScale`).
`HIT.stop` itself counts down in unscaled game time.

### 5.2 World queries

`hAt(x,z)` terrain height (use this), `hBase` (without road profile), `groundAt(x,z,curY)`, `nAt(x,z)` normal,
`waterH(x,z)` (water surface; 0 where the terrain is above 0), `maskAt(x,z,ch)` (0 grass, 1 flowers, 2 dry, 3 AO),
`heightFn`. World: `HALF=512`, `N=512`, `CELL=2`. Water plane y = 0 everywhere the terrain is below 0; the player
swims when depth > 1.15. `rocks`, `trees` arrays; `rockList()` (visible, incl. mesa/cliff rocks), `rockGeom(rk)`.

### 5.3 Particles, rings, feel, sound

- `spawnPart(x,y,z, vx,vy,vz, col[r,g,b 0..1], size(m), aspect, life(s), kind)`; cap `PART_MAX=3000` (oldest
  dropped). Kinds: `1` petal/leaf (flutters, wind, settles on the ground), `2` water drop, `3` soft mist puff
  (blended pass, grows), `4` debris (bounces), `5` unfogged glow spark (gravity 9.8; override with
  `parts[parts.length-1].g = 0` right after spawning). Helpers: `puff(x,y,z,n,speed,col)`, `splash(x,y,z,energy)`,
  `burst(x,y,z,nx,nz,col,big)`.
- Shock rings: `rings.push({x,z,R:0,str:1.5,speed:20,max:14})` — 4 visible; bend grass, roughen water.
  `addRipple(x,z,amp)` for water.
- `sfx('swing'|'hit'|'break', gain)` procedural audio (needs a user gesture; gated by `S.sfx`). No music.
- `toast(msg)` engine toast (2.6 s). `HERO.expr.smile = 1.5` makes the character smile briefly.
- `HERO` (= `XX.heroBody`): `HERO.ready`, `HERO.matrix`, `HERO.hand` = `[x,y,z]` of the right hand (`null` until ready — fall back
  to `[P.x, P.y+1.2, P.z]`), `HERO.height`, `HERO.blade` = `{base, tip}`; `swordBlade(P,0)` → `[base, tip]`.
- `HIT = {stop, shake, …}`, `TGT` (target lock state: `cur, hard, auto, list`), `MG` (orb/mana: hidden in game
  mode), `EL` (five-element costume/weapon tint: `elSet('w'|'c', element −1..4, tier 0..2)`), `CHG` (charge FX).

### 5.4 Writing a shader

**Texture rule — read this first.** The active texture unit is **0** at module load, in `XX.onReady` and on entry
to every hook, and unit 0 holds the **terrain height texture** (unit 1 the terrain mask, unit 2 the road field).
The engine binds those three once. `gl.createTexture()+gl.bindTexture()`, the engine's bare `makeTex(…)` ("creates
on the active unit") or any `bindTexture` while unit 0 is active replaces the height field: the terrain renders as a
flat plane and trees/rocks float. So:

- create textures with **`XX.makeTex(w,h,ifmt,fmt,type,data,filter)`** and bind them with **`XX.bindTex(tex)`**
  (both go through unit 7 and return to unit 0), or do it by hand: `gl.activeTexture(gl.TEXTURE7); … ;
  gl.activeTexture(gl.TEXTURE0)` — at init time too;
- point your sampler at unit 7: `gl.uniform1i(p.u('xaTex'), 7)`. Unit 7 is the only free unit and is scratch:
  bind your texture again every time you draw (one texture per draw call; use an atlas if you need more);
- safety net: the engine re-binds units 0–2 (`hTex`, `maskTex`, `roadTex`) at the start of every frame and after
  every draw-hook callback, so a mistake costs at most one frame instead of the session — it still corrupts the
  draws between your mistake and the next reset. Units 3–6 and 8–15 have no safety net.

Texture units: 0 height, 1 mask, 2 road, 3 shadow cascades (depth `TEXTURE_2D_ARRAY`), 4 field, 5 trample, 6 grass-cut, **7 scratch (yours)**,
8 scene colour, 9 scene depth, 10 reflection, 11–13 aquatic/ripple, 14 character diffuse, 15 bones.

**A complete lit, fogged, shadow-receiving mesh** (verified in the engine; copy and adapt):

```js
XX.onReady(() => {
  // '#version 300 es', 'precision highp float;' and COMMON (uniforms + helper functions) are prepended to BOTH stages.
  // program() does not bind attribute locations: declare them with layout(location=N), N = the first arg of attr().
  const VS = `layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
    uniform mat4 xaModel; out vec3 vW; out vec3 vN;
    void main(){ vec4 w=xaModel*vec4(aPos,1.); vW=w.xyz; vN=mat3(xaModel)*aNor; gl_Position=uVP*w; }`;
  const FS = `in vec3 vW; in vec3 vN; out vec4 o; uniform vec3 xaColor;
    void main(){
      if(vW.y<uClipY)discard;                       // keeps the water-reflection pass clean
      vec3 N=normalize(vN); if(!gl_FrontFacing)N=-N; // culling is off: light both sides
      float sh=treeSh(vW,N);                        // RECEIVE shadows: 1 lit … 0 shadowed (trees, props, character)
      float toon=smoothstep(-.1,.3,dot(N,uL));      // the engine's soft toon terminator (uL points TO the light)
      vec3 c=xaColor*(uAmb*(.6+.4*N.y)+uSunC*toon*sh*.95)*shTint(sh);   // shTint: bluish shadow tint
      o=vec4(fog(c,vW),1.);                         // aerial perspective; alpha 1
    }`;
  const p = program(VS, FS, 'xaBox');             // throws on a compile/link error (also shown in the #err box)
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vb = buf(new Float32Array(interleavedPosNormal));             // x,y,z, nx,ny,nz per vertex
  attr(0, vb, 3, 24, 0); attr(1, vb, 3, 24, 12);  // attr(loc, buffer, size, strideBytes=0, offsetBytes=0, divisor=0)
  gl.bindVertexArray(null);
  XX.draw.push(function xaBoxDraw(refl) {         // called for the main pass and (refl=true) the reflection pass
    if (!XX.sphereVisible(x, y + 1, z, 2)) return;                    // frustum cull (planes of the current pass)
    gl.useProgram(p); setCommon(p);               // uVP,uCam,uTime,uClipY,uL,uSunC,uAmb,uHor…,uFogD + shadow-map uniforms
    gl.uniformMatrix4fv(p.u('xaModel'), false, XX.mat.trs(x, y, z, yaw, scale));   // p.u(name) caches locations
    gl.uniform3f(p.u('xaColor'), .75, .2, .18);
    gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
  });
});
```

- `mat3(xaModel)*aNor` is a correct normal transform for rotation + **uniform** scale (what `XX.mat.trs(x,y,z,yaw,s)`
  gives). With non-uniform scale pass the inverse-transpose yourself. `M4` has only `persp`, `lookAt`, `mul`;
  `XX.mat` adds `ident`, `trs`, `fwd`, `right` (§3.2). For many instances pass per-instance attributes
  (`attr(loc,buf,size,stride,off,1)` + `drawArraysInstanced`) instead of one draw per object.
- Shadow functions in COMMON (all need the varyings world position `p` and world normal `n`):
  `float treeSh(vec3 p, vec3 n)` soft lookup into the engine shadow cascades (use this), `float treeSh1(vec3 p,
  vec3 n)` cheap 5-tap version (small / distant things, vertex shaders), `vec3 shTint(float sh)` colour tint for shadowed areas,
  `float castShadow(vec2 xz)` analytic blob shadows of the big moving casters (use on ground-like surfaces:
  `sh=min(sh,castShadow(vW.xz))`). They return 1 when the shadow map is off (low quality), so no branching is needed.
  Custom meshes **cast** shadows through `XX.drawShadow.push(function(c){…})` (depth only; `XX.depthProg(VS,name)` builds the
  program, `c.vis(x,y,z,r)` culls, `XX.shadowSees` replaces `sphereVisible` for instance lists shared with the main pass).
  Contract, example and costs: `docs/modules/shadows.md`.
- COMMON already declares (do not redeclare): `precision highp float/int/sampler2D/sampler2DShadow`; uniforms `uVP
  uCam uTime uClipY uL uSunC uAmb uHor uHorSun uZen uFogD uSunDir uMoonDir uNight uMorn uWind uContrast uH uMask
  uRoad uTSM uField uTrample uCut uCast uNCast uGrassFar uRip uNRip uRing uNRing uRW uRW0 uRWOn uSMat uSMOn uSMTex
  uShoreLab uWaveA uFlowK uFoamK uFoamDrift uField0 uRK uRoadDepth uRoadDetail`; functions `sq hgt mask hash12 hash22
  vnoise fbm gust grassBase castShadow smCoord smEdge treeSh treeSh1 shTint airM skyDay skyBase fog roadW roadFG
  roadSD roadProf hgtR riverZ riverDZ flowAt shoreProfile shoreLevel shoreStroke foamOffset shoreAge waveHD ripple
  aquaSpeed aquaZoneS rwS rippleLap rippleSim`; constants `HALF A_BR SH_TAU SH_RATE`. Prefix your own names
  (`xa…`, `xw…`) to stay clear. Useful: `vec3 fog(vec3 colour, vec3 worldPos)` applies the scene's aerial
  perspective; `float hgt(vec2 xz)` terrain height; `float vnoise(vec2)`, `float fbm(vec2)` noise; `uL` unit vector
  towards the light, `uSunC` light colour, `uAmb` ambient, `uCam` camera position, `uTime` engine seconds.
  Samplers you may declare yourself: `uniform highp sampler2D uSceneC;` (unit 8) and `uSceneD` (unit 9) —
  `program()` assigns their units; valid in `resolved`, `drawFxLate`, `post`, `overlay` (§4.3).
- `program()` leaves `gl.useProgram(p)` set. Shader compile/link errors throw (`reportError` + exception) — build
  programs inside `XX.onReady` / on first use, with try/catch, and degrade gracefully.
- Blended effect skeleton (in `XX.drawFxLate`): `gl.useProgram(p); setCommon(p); gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); … draw …` — depth test/write are already off there, the
  fragment shader does the `uSceneD` test from §4.3, and nothing needs restoring except a `blendFunc` you rely on.
- Quality: `qName` (`'low'|'med'|'high'|'ultra'`), `Q.dpr`; software renderer and touch devices start at `low`.
  `AQ.lvl` 0–3 is the auto-quality shed level (≥2 disables character reflection). Scale effect counts accordingly.

### 5.5 Module skeleton

```js
// src/xx/60-combat.js
const XX = window.XX;                       // nothing here is global: the build wraps the file in a strict IIFE
const P = S.player;

Object.assign(XX.combat, {
  damageEnemy(e, amount, opts) { … XX.emit('enemyKilled', e); return dealt; }
});
XX.onPlayerHit = info => { … return hitSomething; };
XX.bind('melee', () => XX.combat.cast('melee'));

XX.onReady(function combatInit() { /* shaders, world-dependent setup */ });
XX.tick.push(function combatTick(dt) { if (XX.state !== 'play') return; … });
XX.drawFxLate.push(function combatFx(dt) { … });      // blended VFX: after water (§4.3)
```

Checklist: name your callbacks; guard DOM/timer callbacks with `XX.safe`; never delete engine DOM ids; textures only
through `XX.makeTex` / `XX.bindTex` (unit 7); blended VFX in `XX.drawFxLate`; time from `XX.time` / the tick `dt`;
user-visible text in Traditional Chinese; run `node tools/shot.mjs --out … --eval …` and read the screenshot before handing over.


---

## Addendum — final integration pass (supersedes older text where they differ)

- **Data pack path**: `data/json/*.json` (flattened from `data/data/json`). `node tools/gen-data.mjs` regenerates
  `src/xx/20-data.js`; `--check` only validates. `DB.level(lv).sub` is always a string (rows whose sub-stage index is 0
  used to decode as `undefined`).
- **combat**: `XX.combat.quickPill() -> bool`, `XX.combat.quickPillInfo() -> {id,name,pill,cost,flat,heal,cdLeft,cdTotal,enough,ready}|null`,
  key action `XX.keyMap.pill = ['Digit1']`; tune `swapCd` (2.5 s slot cooldown when swapping a skill in combat; the incoming
  skill also inherits the outgoing skill's remaining cooldown), `pillPriceK` (.5), `pillCd` (10 s), `pillMinPct` (.3).
  `XX.combat.autoRespawn` is a real accessor onto `tune.autoRespawn`; the HUD sets it `false` and revives with the
  death-screen button or Enter / Space / F (enabled 1.5 s after death). `die()` clears the dash lock and ends sword flight.
- **enemies**: mob HP = `300 + 80·lv + 9.5·lv²`; kills per level ≈ `5 + 1.1·lv`; boss HP ×22, attack ×1.2.
  Enemy objects expose read-only `homeX/homeZ` (aliases of `hx/hz`).
- **player camera**: zoom is clamped to 2.5–14 m (18 m in sword flight) in game mode; `#dev` keeps the engine's 2–90.
- **engine**: `program(vs,fs,name)` stores `p.name` (used by profiling scripts). `drawRocks(p,cull,sm)` — third argument is the
  shadow matrix: shadow-pass rocks outside the shadow frustum are skipped. Low quality in game mode uses a nearer tree LOD
  ring (60 m instead of 90 m) and the 42 % card LOD for tree shadow casters.
- **VFX primitives expire in the draw path** (`combatFx`), so `XX.debug.fxCount()` does not drop while a test only calls
  `XX.debug.step` without rendered frames — that is not a leak.
- **hud**: long level-event banner titles are split at the bracket and shrunk to fit; the boss bar re-syncs after `bossPhase`.

---

## Addendum — performance pass, modules lane

- **`Math.hypot` fast path** (`00-core-early.js`, first statement, so it is in place before any module or the engine
  captures `hyp = Math.hypot`): 2- and 3-argument calls compute `Math.sqrt(a*a+b*b[+c*c])`; any other arity (spread,
  0/1/4+ args) goes to the native function. Differs from native by < 1e-12 relative; no Infinity/NaN corner cases
  occur in game code. Applies in `#dev` too (00/05 run there).
- **atmo cloud sea** (`35-atmo.js`): samples the baked noise of `36-sky.js` (units 20 / 21 / 24); no per-pixel hashing. The `seaTex` option is gone.
- **post** (`36-post.js`, docs/modules/post.md): the chain owns texture units 22, 23 and 25–31 and borrows none of the engine's; its low-res layers are joined in one
  full-resolution grade pass.
- **arch light pools** (`40-arch.js`): near lights (camera within 1.6 R) draw a box of half-size R around the light
  with `cullFace(FRONT)` (back faces only, depth test off) instead of a full-screen quad; far lights keep the
  screen-aligned quad. 42 verts per instance (6 quad + 36 box) in a separate `poolVAO` that shares the halo instance
  buffer. The fragment shader is unchanged (it already discards outside the sphere), so the output is identical.
  Relies on the main pass's `frontFace(CCW)`; restores `cullFace(BACK)` and disables `CULL_FACE` afterwards.
- **hud settings** (pause menu; title screen has 畫質 only): 畫質 **自動／低／中／高／極**, 動態解析度 開／關,
  算繪解析度 自動／100%／85%／70%／50% (`XX.setRenderScale(v|null)`, persisted as `rscale`, not re-applied on software GL),
  a grey readout line 「目前：中 · 解析度 85% · 倒影 1/3」 (refreshed once a second while the pause panel is open),
  and 幀率顯示 開／關 (top-left `#xhFps`, own frame counter from the tick's raw dt, written twice a second).
  Persisted in the `settings` save: `quality` (`'auto'` allowed), `dynRes` (bool), `fps` (bool).
  - 自動 = `XX.setQuality(bootTier)` + dynamic resolution on, and sets `XX.qualityAuto = true` (read by the engine
    governor, if it supports tier changes). Any explicit tier sets `XX.qualityAuto = false`.
  - Engine API used **when present** (feature-detected; provided by the engine's governor block): `XX.setAuto('auto'|'off')`,
    `XX.autoState()` → reads `on`, `mode`, `quality`, `scale`, `refl` (reflection divisor, 0 = off), and
    `XX.setRenderScale(v|null)`. Without them the HUD falls back to `AQ.on` / `aqApply(0)` / `AQ_LV[AQ.lvl]` and hides
    nothing (the 算繪解析度 row then does nothing).
  - The pause list scrolls (`#xhPause .ls{overflow-y:auto}`) — it no longer fits 720 px in one column.
  - The software-GL guard is kept: a saved tier is not applied on SwiftShader / llvmpipe.

## Addendum — performance pass, engine lane + integration

- **Quality governor** (engine, replaces the old 5-level AQ): an 8-rung ladder `AQ_RUNGS` (R0 全效果 … R7 60% · 水霧減量 · 水草關);
  each rung maps to one coarse `AQ.lvl` 0..4 (what modules read via `AQ_LV`) and sets the savings of `docs/modules/perf.md`
  (shadow cadence, reflection divisor, occlusion samples, grass and detail distances, MSAA, render scale). Frames > 250 ms are ignored.
  - `XX.setAuto(mode[, rung])` — `'auto'` (governor on) | `'off'` (rung 0, governor off) | `'fixed'` (governor off,
    hold `rung`, default the current one). `true` / `false` are accepted.
  - `XX.autoState()` → `{on, mode, rung, rungs, lvl, label, quality, scale, px, refl, smEvery, msaa, p50, p90, miss,
    vsyncHz, budgetMs, gpuMs, probing, override}`.
  - `GQ` (04-gq.js, `docs/modules/graphics-rows.md`) — 畫質細項: grass, leaves, water and materials on a level of their own; `GQ.q(g)` instead of `qName` in what belongs to one.
  - `XX.setRenderScale(s|null)` — pin the render scale (.5…1, step .05); `null` hands it back to the rung.
  - `XX.autoRungs()` → the rung labels.
  - `XX.qualityAuto === true` (HUD 畫質「自動」): when the governor is already on the last rung and still missing frames
    for 6 s, it drops ONE quality tier (ultra → high → med → low), restarts at rung 4 and waits at least 30 s before
    another drop. It never raises the tier by itself. An explicit tier (`XX.qualityAuto = false`) is never changed.
  - Pixel budget per tier (`PX_BUDGET`, megapixels): low 1.0, med 2.6, high 3.7, ultra 5.0 — HiDPI supersampling is
    capped, never below one pixel per CSS pixel × the tier's dpr.
- **Hook 4a `XX.drawOcc`** (`window.XX_drawOccluders`): main opaque pass only, called first of all (the terrain follows the grass) and
  before trees / grass / props, same GL state contract as `XX.draw` (callbacks get `refl=false`). For big opaque
  occluders so early-Z rejects what is behind them. `40-arch.js` draws its buildings here (`A.cfg.occFirst`, default
  true) and only its reflection draw stays in `XX.draw`.
- **Texture unit 7** is scratch: after the shadow pass it holds the engine's leaf atlas. Any module that samples
  unit 7 must bind its own texture first (as `XX.bindTex(tex, 7)` does).
- **Shadow map** re-renders every 2nd frame in game mode (every frame in `#dev`), and immediately when the light,
  centre, quality, or a tree hit changes it (`SM.dirty = true` forces one).
- **Paused frames**: while `XX.paused` and nothing changes, the engine skips the GL render (a redraw every 500 ms).

## Addendum — 煙雨鎮 town life (lane C, `85-town-life.js`)

- **Events** (all ≤ 3 args — `XX.emit` forwards only three): `townReady` (lane B), `coinsChanged(coins, delta, why)`,
  `bagChanged(id, n)`, `questStage(n, prev)`, `townJob(job|null)`, `joinSect()`, `townTalk(id)`,
  `basicHit(comboIndex, hitList)` (combat, a landed basic swing), `enemyHit(e, dealt, crit)` — the slot / skill id of
  that hit are on `e.hitSlot` / `e.hitSk`.
- **`XX.townLife`**: `state` (the saved `town` key: `{v, born, sect, main 0–9, coins, bag, gear, up, buffs, job,
  respawn, dojo, flags}`), `coins()`, `addCoins(n, why)`, `has/give/take(id, n)`, `equip('blade'|'robe', id|null)`,
  `gearMods()`, `useItem(id)`, `addBuff(id)`, `buffList()`, `quest()` → `{stage, kind 'main'|'job', title, text,
  target {kind, id, x, y, z, h}|null, progress, hidden}`, `setStage(n, quiet)`, `markers()` (quest + rumour map pins),
  `talk(npcId)`, `job()`, `takeJob(id)`, `dropJob()`, `respawnLabel()` (`null` = sect), `setRespawn('home'|'temple'|'sect')`,
  `joined()`, `joinSect()`, `begin(isNew, {skip})` (HUD start hook), `openBag()`, `ferry('north'|'south', {instant})`,
  `startDrill(kind)`, `drill()`, `crateMobs()`, `board()`, `prop(id)`; test helpers `pick(text)` (clicks a dialog
  button) and `goto(id)` (stand by an NPC / prop / site door).
- **Combat hooks** (`60-combat.js`): `XX.combat.modSources` — array of `() => mods` merged into every `recalc()`
  (new flat mods `hpFlat`, `pdefFlat`; `physAtkFlat` as before); `XX.combat.learnGate(sk)` → reason string blocks
  learning (`canLearn` returns `{ok:false, gate:true}`); `carriedPill()` / `carriedUse(id)` let the pill key use bag
  pills first; `usePill(id, force)` skips the level check; `dummies(n, {at, keep, name})`, `clearDummies()`,
  `dummyList()`.
- **HUD** (`XX.ui`): `talk(dialog)`, `talkOpen()`, `talkClose()`, `fade(ms, mid)`, `deathText()`. Dialog =
  `{seal, name, title, text, coins, stones, choices:[c], cols:[{head, items:[c], none}], why, bag, onClose, onLeave}`,
  choice `c = {label, note, small, disabled, reason, pri, leave, act() → next dialog | null}`.
- **Save**: the town state lives in the `town` key of `yunmeng.save.v1`. A save without it (pre-town) but with player
  progress loads as `born:'legacy'` — already a disciple, main 9, sect respawn, tracker hidden.

## Addendum — refined route figures (`46-figures.js`, `XX.figKit`; spec `docs/modules/figures.md`)

- **`XX.figKit`** (game mode only; `#dev` never initialises it): `ok` (false after any fatal GL / bake error → every
  route figure falls back to the folk rig), `ready` (GL initialised), `cfg {lodNear 12, lodMid 35, hyst 1.5, nearMax 6,
  bakeSliceMs 3, outline, springs, blink}`, `LOOKS` (descriptor table keyed by look key), `LOOKSTR` (87 roster look
  string → key), `resolve(who, look) → key|null` (`who` key → exact roster look → token parser `tok:<look>`, ≤ 12
  token looks), `keys()`, `bake(key)` (queued, time-sliced in `tick`), `isBaked(key)`, `flush()` (tools: finish every
  queued bake now), `init()`, `tick(dt)`, `draw(list, n, refl)`, `selfTest() → report` (`{pass, errors, looks{tris, outline, verts, ms}, poseMs24, clip{key:{cm, anim}}, stats}`; cloth-vs-torso > 1 cm fails), `stats {drawn, near, mid, far,
  tris, draws, poseMs, uploadMs, looks, bakeMs, vboKB, iboKB, multiDraw, batch, ubo}`. Tools only: `_pose`, `_skin`
  (with `cfg.keepMesh`), `_dbg`.
- **Route figure API** (`XX.route.build.fig`, 47): `add / set` take an optional **`who`** (string): a look key —
  roster / plaza name (`'慕容凌霄'`, `'雲裳'`, `'玄松長老'`, `'林岫'` …), `'disc:0'…'disc:7'`, `'guard'`, `'cand:0'…'cand:5'`,
  `'camp:A'…'camp:C'`, `'sect:m'`, `'sect:f'`. Without `who`, the `look` string resolves as above. Everything else is
  unchanged. `XX.route.build.cfg.figRig`: `'v2'` (default) or `'folk'` (old instanced folk rig for every figure; the
  camp 雲裳 goes back to the town rig). `XX.route.build.stats.figV2 / figTrisV2`: v2 figures / triangles this frame.
- 87 passes `who: f.who || f.name` for its figures and sets `ys.who = '雲裳'` on the plaza 雲裳.
- Look descriptor fields added in the final round (only read by 46): `guardOpen` (open guard stance instead of the
  folded guard arms; 慕容凌霄), `robe.trouserSlot` (palette slot of the trouser shins under long robes; default `inner`).
  Also a look key `'guard:R'` (right 山門 guardian). A figure in the `sit` anim stands its root on the ground under the
  seat (47 places camp B at terrain height, not on the log's walk ramp).
- **GL**: 46 is the first user of **uniform buffers** — bindings **0** (`XfB`, per-figure bone matrices) and **1**
  (`XfPal`, per-look palettes); other modules must not use binding points 0–1. The face atlas is bound on **unit 7**
  (scratch) right before the figure draw; the active unit is restored to 0. `WEBGL_multi_draw` when present (2 draws
  per batch of ≤ 24 figures), else one `drawElements` per figure per pass.

## Addendum — character creation STEP 1 (`52-hero.js`, `82-creator.js`; spec `docs/modules/charcreate.md`)

- **`XX.hero`** (52; game mode only): the player's custom character, save key **`hero`** in `yunmeng.save.v1`
  (`{v:1, made:'creator'|'legacy', t, dna|null, rpg|null, granted:0|1}`; absent = legacy save, identical look and stats).
  - `get()` / `data` (the fixed hero or `null`), `commit(hero)` (validate, store + `XX.save.flush()`, set the name,
    `recalc`; emits **`heroCommit`**), `reset()`, `onStart(isNew, opt)` (80 calls it once after `townLife.begin()`;
    `opt.hero` from the creator → grants once, `alloc0`, name, full HP/MP; a plain new game after a custom hero →
    `made:'legacy'`), `ready` (resolved Promise in STEP 1), `apply(dna)` (STEP 1: computes the changed DNA groups and
    emits **`heroApplied`**; the look lands in STEP 2), `stats()`.
  - RPG: `mods()` (the hero mod source registered in `XX.combat.modSources`: 命格 + revealed 靈根 + 出身 values),
    `fateMods(rpg)`, `rootMods(rpg, el)`, `preview(rpg)` (pure Lv 1 numbers; never touches `PL`), `grantValue(rpg)`,
    `stele(el)` / `steleBanner(el)` / `rootLabel()` (靈根 text for the stele), `sheetTag()` (one-line 仙籍 for the HUD).
  - Text: `term(m, f)`, `fmt(s)`, `fmtDialog(d)` (師弟→師妹, 小兄弟→小姑娘, 小哥哥→小妹妹 when `rpg.addr==='f'`); 52 wraps
    `XX.ui.talk` / `XX.ui.toast` so every dialog goes through `fmt`.
  - Validation: `fix(o)` (= `fixHero`, 32 KB cap, never throws), `fixDna`, `fixRpg`, `fixFates`, `dnaDiff`, `cjk`.
  - Rolls: `rollFates(fates, locked)`, `rollRoot()`, `grade(roots)`, `rerollsMax(rpg)`; `seed(n)` swaps the random
    source for tests (`seed()` restores `Math.random`). `tables` (DNA keys, origins, 30 fates, rarities, root
    templates, 志向, names …), `GAME_DNA` (frozen: today's look).
  - A one-time 「易容」 hint is added at the front of `XX.hud.hints` (id `heroHint`) for saves without a creator hero.
- **`XX.creator`** (82): `open({mode:'new'|'mirror', skip}, onDone(hero), onBack)` → `false` if refused,
  `close()` (= 返回 / 取消), `isOpen()`, `canMirror()` (only in `play`/`paused`; false while dead, in the ring duel,
  casting, airborne / swimming / flying, or with an aggro enemy within 25 m), `importText(json)` (own `yunmeng.hero` format or creator v7 export; hostile-safe). Test-only:
  `debugAccept()` (new mode: accept a legacy-equivalent hero and enter), `_st`, `_act`, `_reroll`, `_render`,
  `_setTab`, `_drawCard`. Events **`creatorOpen`** (mode) / **`creatorClose`** ('back'|'done'). While it is open the
  state is `menu`, `body.xc-open` hides the HUD, and in **new** mode `XX.save.set` writes are dropped (60 keeps
  autosaving in `menu`).
- **`XX.cam.stage(o|null)`** (50): a posed camera for the creator. `o = {focus:[x,y,z], lift, yaw, pitch, dist, fov,
  sx, sy, snap}`; eased (k = 1 − e^(−9·dt)), with the normal camera collision; `sx/sy` shift the subject in NDC (the
  creator panel covers the left). `stage(null)` hands back to the normal camera (`S.cam` is never changed); call
  `XX.cam.snap()` afterwards. `XX.cam.staged` (bool), `XX.cam.stageState` (tools).
- 80: 「易容」 is always in the pause menu (toasts 「此刻不宜易容」 when `canMirror()` is false); the player frame shows
  the name; the 人物 sheet starts with `XX.hero.sheetTag()`; `hasSave` also counts a creator hero.

## Addendum — the hero's body and look

See `docs/modules/lianyue.md`: `XX.heroBody` (`HERO` in the engine), `HERO.setLook(look)`, `HERO.snapshot(opts)`, `XX.heroActs`.
`XX.hero.apply(look)` puts a whole look on (`null` = her own); the hero save carries `look` beside the older `dna`. A save without `look` is converted
once by `XX.hero.dnaToLook(dna)`; `XX.hero.fixLook(l)` sanitises any look. `XX.heroGear` (51-hero-gear.js) maps gear to her weapon model and robe tint.

- **`tools/perf.mjs --eval-file f.js`**: page-side script run after the game reaches `play` and before measuring (its
  value, awaited, is logged), e.g. `await XX.hero.look.apply(Object.assign({}, XX.hero.GAME_DNA, {...}))`. perf.mjs
  also accepts the creator (跳過序章 opens it) with `XX.creator.debugAccept()`.
- 82: the 衣裳 / 髮型 / 容顏 / 身形 tabs edit `XX.creator._st.look` and preview live; 重設 acts on the current page only, 上一步 undoes,
  隨機 / 整套造型 keep a face and figure the player shaped by hand.

## Addendum — character creation STEP 3: hair styles, 易容, 稱謂, 87 hooks (spec `docs/modules/charcreate.md` §8 STEP 3)

- **Hair styles** (53, DNA group `hairStyle` = `hairStyle` long/buns/pony/bob/updo + `hairPhys`; look group `style`, run
  before `sculpt`): the first time a style ≠ `long` is wanted, the creator's four hair extras (`HairExtra_Buns /
  _Ponytail / _Bob / _Updo`, 2118 verts, skinned to `headBone` and the simulated `BoneHair1–4` chain) are appended to
  `CH.md` and the model is rebuilt **once** with `chBuild(md)` (never `chTextures`; `CH.glTex` unchanged, `md.y0/y1`
  kept so `CH.scale` keeps the cached H0). The build samples the T-pose into scratch locals (live `g.T/R/S`, `g.mat`,
  `g.sh` untouched) and runs only in state `title` / `menu`; requested in `play` it is deferred to the next
  `title` / `menu` (the look stays 長髮 meanwhile). Afterwards a style change is `m.skip` on the extras + the tuck sculpt
  (no rebuild). `hairPhys` → `HAIRP.on` (original value restored for `true`). `XX.hero.look.styles()` →
  `{built, cur, defer, ms, rebuilds, verts, tris}`.
- **易容**: pause menu 「易容」 and a 〔F〕**對鏡梳妝** interactable at the 沈家小院 door (`XX.world.town.sites` id `home`,
  registered by 82 through `XX.playerFx.addInteractable`, id `xc_mirror`, `prio` 0) → the player steps 1.6 m inside the
  gate facing the yard (so the stage camera sees her), then `XX.creator.open({mode:'mirror'})`.
- **志向 seal**: `XX.hero.aspire()` → `{id, n, fac}` or `null` (legacy / no hero); 80's 技能書 marks that faction's tab
  with a 「志」 seal (class `asp`, tooltip 「志向：…」).
- **87 hooks** (3 lines): `chanTick` — `el = XX.hero.stele(computeRoot())`, banner from `XX.hero.steleBanner(el)`
  (fallback the old text); `bark()` — `line = XX.hero.fmt(line)` (float bubble + toast). `XX.hero.stele/steleBanner`
  never throw. 52 recomputes its mods on `trial('root')`.

## Addendum — character creation STEP 4: poses and element affinity (spec `docs/modules/charcreate.md` §4, §8 STEP 4)

- **Sitting hands** (50, `sitPose` step 5, `sitHands`): two-bone arm IK places each palm centre on a rest point over the
  knee, then the hand's full model-space orientation is locked (v21 「坐姿手部」).
  - The rest point is knee + `SIT.palm` × shin length. It slides up the thigh (≤ `SIT.slide`) only as far as the arm
    needs to reach it (`SIT.reach`).
  - The rest point is clamped above the feet.
  - Allocation-free.
- **`XX.playerFx.poses`** → `{SIT, RELAX}`, the live pose tables:
  - `SIT.ik` (default **`false`** since STEP 5, see the STEP 5 addendum; `true` = the STEP 4 IK hands);
  - `SIT.tgt[0|1]` = last palm targets (gc model space, L / R);
  - `SIT.slideF` = slide fractions;
  - `RELAX.uarm/farm` = the v21 relax numbers.
- **Element affinity** (52 mods source):
  - Applies to a creator hero with roots, once the stele has read the root (`route.trials.root`) or the hero has joined
    (跳過序章).
  - Effect: `dmg_<k> +3` for every skill element `k` of the root element, using 87's `SK_EL` grouping (`water` →
    `dmg_water`, `dmg_ice`; `fire` → `dmg_fire`, `dmg_lightning`; `wood` → `dmg_wood`, `dmg_poison_yin`; `earth` →
    `dmg_earth`, `dmg_holy_zen`; `metal` → `dmg_metal`).
  - 60 applies it per skill through its existing `mod('dmg_' + el)` (no combat hook).
  - `XX.hero.rootEl(rpg, el)` → the element used: `RS.root`, else the roll's main element.
  - `XX.hero.affMods(rpg, el)` → the mods object.

## Addendum — character creation STEP 5: review fixes (spec `docs/modules/charcreate.md` §13 STEP 5, §14)

- **`XX.hero`** additions and changes:
  - `future()` → `true` when the saved `hero` has `v > 1` (written by a newer version). Such a hero loads as legacy and is
    **never written back**: `store()` skips it unless forced, and only `onStart` of a new game replaces it.
    `XX.creator.open({mode:'mirror'})` refuses with the toast 「此角色由較新版本建立，此版本無法易容」.
  - `modsText()` → the active hero mods (命格 + revealed 靈根 + affinity) as one 「・」-joined line, or `''`. The 人物
    sheet shows it under the name as 「命格・靈根」 (`.sh-md`).
  - `grade(roots, mut, pref)`: `pref` is the element that wins a tie.
  - 天定 grading with a stele element: a mutant roll (`ice` / `thunder`) counts only if the stele reads its element
    (`water` / `fire`) or before any reading; otherwise the roll is permuted to the stele element and graded normally.
    `rootLabel`, `steleBanner`, `rootMods`, `rootEl` and `affMods` all use the same grading.
  - An earth 天 root is named 厚土靈根.
  - Root mods for `rootMode:'chosen'` (自擇) also wait for the stele reading or joining (spec D8 narrowed).
  - DNA ranges narrowed:
    - `fWidth` ±.2, `fJaw` ±.25, `fChin` ±.2;
    - `faceSize` .92–1.12;
    - `hairSize` .96–1.25, `hairPosY/Z` ±.03;
    - `eyeSize` ≥ .84, `irisSize` ≥ .78.

    `fixDna` clamps old values.
  - `tables` gains `GIVEN_F` / `TITLES_F` (name and 道號 lists for 師妹).
- **`XX.playerFx.poses.SIT.ik`** defaults to `false`: meditation uses the pre-STEP-4 hands; the IK stays available.
- **`XX.cam.stage`** (50): the collision ray now runs from the focus to the camera spot, not from the `sx/sy`-shifted look
  point. A large `sy` used to put that point below the ground.
- **Creator stage dressing** (82, only while `XX.creator.isOpen()`; everything is restored on close):
  - heroine light: the engine's `drawChar` is wrapped by bare re-assignment. During her draw `L.dir` comes from the
    camera side and `SM.on = false`; both are restored right after.
  - held idle: the idle clip time is fixed at ½ of its duration, `g.prev = null`, and `RELAX.w = 1`.
  - ribbons: `RIB.chains[*].gr` ×2.6 and `.fl` ×.28, re-seeded with `init = false`.
  - grass: short within 3.6 m of the stage, with a soft ring to 5.8 m. This writes the engine cut map
    (`cutData` / `cutTex`, scratch texture unit 7, restored), refreshed every 500 ms, and the saved cells are put back.
- **Creator camera**:
  - card framing `CARD_F` (fixed, whatever the tab; tall screens back off so about 0.95 m fits across). The crop
    centre is projected inside the grab callback.
  - sword peek `SW_F` (3 s, rear-left) on a blade pick or 劍長 drag.
  - hair-style peek: three-quarter rear view for 1.6 s.
  - portrait 全身: FOV 44°, 5.2 m, sy .44, pitch −.28.
- **仙籍卡**: 1080×720 on desktop; 680×1400 vertical when `innerWidth < 600` (tap toggles `.zoom`).
- **`XX.creator`**:
  - `Enter` in the name / 道號 input blurs it.
  - `importText` sets `rolls` to `rerollsMax` (imports use up the 推演 budget).
  - The `xc_mirror` interactable has `off` = true while the player has no sect and `main < 1`.
- **CSS**:
  - (`#gcCredit` is gone together with the former hero model.)
  - While `body.xc-open` in portrait it sits above the sheet (`z-index 32`).
  - Touch segments are ≥ 40×44 px and chips ≥ 44 px wide.

## Addendum — realms STEP 2: the mortal stage (spec `docs/modules/realms.md` §3, §11 STEP 2, §15 STEP 2)

- **`XX.body`** (10-core) = the engine player body `S.player`. 62-realm shadows `S` with its own state; it reads the body
  through `XX.body`.
- **Events** (10-core `XX.EVENTS`): `breakAttempt(id, ok, {chance, roll, info})` (62); `townTask(id, 'take' | 'done')`,
  `townLesson(i)`, `gather(res, itemId, n)` (85).
- **`XX.realm`** (62) adds:
  - `can(id, {pill})` → `{ok, chance, parts:[[name, pct]], reqs:[[text, ok]], why, pill:{id,name,bonus,have,use}, target}`
    (T1–T3; T4+ answer 「後續開放」).
  - `attempt(id, {pill, force, r})`: commits the roll first (pill taken, bar emptied, `applyBreak` / `applyFail`, flushed;
    RC-7), then plays a 4 s locked sequence; `busy()` is true during it.
  - `luan()` (內息紊亂 seconds left), `clearLuan()`.
  - `N()`, `rateN()`, `learnXinfa(k)`, `hasXinfa(k)`, `useTreasure(id)` → `{ok, msg}`.
  - `prof(type)`, `profTier(type)`, `addProf(type, n)`, `weaponType()` (`'sabre' | 'sword' | 'fist'`).
  - `questStep()` → `{sub:'a'…'e', title, text, progress}` for the stage-7 薦書 sub-steps.
  - `hareXp()`, `taskXp(base)`.
- **Debug** (62): `XX.debug.attempt(id, o)`; `XX.debug.rolls(id, n, o)` makes n real attempts from one fixed state and
  restores it after each → `{n, k, rate, chance}`.
- **`XX.townLife`** (85) adds:
  - tasks: `tasks` (table), `takeTask(id)`, `handTask(id)` → `{ok, text}`.
  - lessons: `lessons` (table), `startLesson(i)`, `lesson()` → `{on, n, left, m, r}`, `lessonsDone()` (bit mask).
  - gathering: `gatherNodes()`, `startGather(node)`, `gathering()`.
  - 艾香: `lightMoxa()`, `moxa()` → `{on, flee}`.
  - `newDay()`.
- **`XX.enemySys`** (70):
  - Type `yetu` (野兔): `mundane: true`, `passive`, fixed 60 hp, no rewards except 修為 `'hare'`. It flees and stays inside
    its meadow.
  - Each enemy carries `e.yao` (every 70 monster except mundane animals) and `e.mundane`.
  - `zonePop[zone].suppress()`: when it returns true, the spawner skips that zone (85 uses it for 林口 while a 凡人 fetches
    the crate, RC-4).
  - Models `hare`, `gwood`, `gbamboo`, `gherb` are available to `figure()` (the 85 gathering nodes are figures).
- **60-combat `damageEnemy`**:
  - A 凡人 hitting a `yao` enemy deals 0, floats 「無效」, toasts once per 6 s, and emits `immune`.
  - From 後天 on, an empty 內力 bar halves the damage dealt to `yao` enemies.
  - `applyStatus` refuses statuses a 凡人 would put on a `yao`.


### realms STEP 3 (UI) addendum
- **`XX.realm`** (62) adds:
  - `label(p)` → `{r, name, short, lv, text, full}`: canonical label of a power value; `text` is the short plate form
    「後天 5 級」, `full` 「後天境 5 級」 (cached per 0.01 P; also 「宗師圓滿」, and from P 25.7 「築基 37 級」 … 「元嬰圓滿」).
  - `zoneText(p0, p1)`: zone / map range text — same realm 「後天 3–10 級」, else 「凡人 4 級–後天 3 級」.
  - `lifespan()` (壽元, display only), `short(r)` (凡人 / 後天 / 先天 / 宗師).
  - `meters()` → `{r, lv, bar, N, capN, kou, xf, zq, capZq, qh, yh, yi, yiN, prof:{sword|sabre|fist:{v, tier, min, next, cur}},
    wt, sp, spMax, imm, fantai, life, luan, brk, focus}` for the 境界 panel (allocates; UI only, never per frame).
  - `can()`'s global check accepts the paused state while the 角色 panel is open (the panel pauses the game; the 〔衝關〕
    button closes it before `attempt()`).
- **`XX.hero.rootGrade(g?)`** (52) → `{kind: 'tian'|'yi'|'di'|'zhen'|'za'|null, pts, mult, name}` (T4 points §6.1 and the
  吐納 root multiplier §6.2; legacy / uncreated hero → `kind null, pts 12, mult 1`). `rootGrade('za')` sets a test
  override, `rootGrade('')` clears it.
- **80-hud**: enemy plates / target frame / boss bar read `e.rl` if a spawner set one, else `XX.realm.label(e.p ?? e.lv).text`;
  `e.mundane` / `e.dummy` show no level. Red plate when `e.p ≥ P_eff + 0.7`.

### realms STEP 4 addendum (後天 → 先天 → 宗師, 意, route re-tune; spec `docs/modules/realms.md` §4–§9, §11 STEP 4)

- **Enemies (70)**: levels are now the float hidden power **P**. `spawn(type, {p})` (`{lv}` still accepted); each enemy carries `e.p` (float), `e.lv = round(p)`, `e.rl` (realm label text, e.g. 「後天 7 級」; empty for mundane animals) and, while the player holds 意壓, `e.yiYa` (2 Hz scan; a flagged enemy deals ×0.9 damage). `statsOf(type, p, elite)` is analytic: hp from P, atk/def interpolated, `exp = E(p)·(boss 12 | elite 2.5)·expMul` with `E(p) = 10·p^1.5`. Zone `lv` ranges in 05 are float P ranges (§7.1). Kill exp goes through `XX.realm.gain(n, 'kill'|'boss')`. `XX.debug.spawn(type, {p})`; `XX.debug.enemies()` rows add `p`, `rl`, `exp`.
- **XX.realm (62)** new API: `yi` (the live 意 state, preallocated, read by 60: `type, band, full, dmg, skill, range, cone, kbMul, stacks, lastLine, lastRing, echoN …`), `yiHit(kind, enemy)`, `refreshYi(force)`, `statFlat(k)` (flat stat adds, e.g. 龍血朱果 vit +2), `wuyiChance(type)`, `wuyiSites()`, `jiyuan()` (機緣 nodes), `channel(dur, label, done)` / `channeling()` (5 s 參悟 / 15 s 悟意 / 2 s 機緣 channels; cancel on move > .8 m, hp loss, death, leaving play), `liquefy()` (氣海化液).
- **Combat (60)**: `recalc` adds `RL.statFlat`; basic attacks read `YI` for range/cone/kb/crit stacks and fire 劍氣 (line, ≤3 pierce), 刀意 (armor_break, wider arc) and 拳罡 (ring + delayed echo). Each 意 combo emits ≤ 2–3 FX primitives.
- **Route (87)**: rivals use float `p` (§7.3 table), `RT = {exp 3, namedExp 2.5, linLv 8, linHp 4.5, lowHp .25}`; 林岫 at `max(8, P+.3)`; L5 first clear gives `pill_02`.
- **Items (85)**: `pill_02/03/04` (kind `brk`), `tr_03r` (raw, refined by 葉郎中 for 30 文 → `tr_03`), `tr_03/04/07/09/11` treasures; realm drops on first kills / elites (`realm.flags.fk_*`).
- **Route build (47)**: chunk `route:wanjian` — the 萬劍碑 stele at (117.6, 34.2).

### realms STEP 5 addendum (仙道: T4–T7, 靈氣, flight on 靈力; spec `docs/modules/realms.md` §6, §11 STEP 5, §15 STEP 5)

- **XX.realm (62)** adds: `absorbStones()` → `{ok, msg}` (`absorbPrice()` = 2 × (2 + 0.7P) 靈石 → `E(P_eff)·0.8` immortal 修為, ten a day, ≥ 2 s apart, needs 煉氣+; `docs/modules/today.md`);
  `nichong()` (seconds of 靈氣逆衝 left), `washCd()` (洗靈池 cooldown), `nearPool()`, `pool` / `spring` (`{x, z, r}` of 洗靈池 and 靈泉),
  `lingRate()` (靈氣 修為/s while meditating here), `lingConc()` (spot concentration: 洗靈池 2, 寒潭/鎮妖塔 1.5, sect 1.2, town .5, else 1),
  `rootInfo()` (`{pts, mult, name}` from `XX.hero.rootGrade()`), `physique()` (fate 體質 bonus, cap 10), `jyNames`.
  `can('T4', {wash, quan, fruit, pill})` — each 機緣 defaults to on when available (pass `false` to leave it out); `can('T5'..'T7', {pill})`
  sets `noPill` / `reqPill` and `why = '丹藥未得・四味主藥在青州秘境'` while the required pill is missing. `attempt()` takes the same options.
- **Events**: `immortal(1)` after a T4 success (after `breakthrough('T4', true)`), when `XX.flags.flight` turns on for joined players.
- **Flight**: `XX.flags.flight = joined && hasImmortal()` (87 at load / `begin()` / `onJoined`; 62 after T4). 50-player drains
  `PL.sp` / `PL.spMax` / `spRegen` when `PL.spMax > 0`, else the old `mp` path.
- **85**: `joinSect()` no longer sets flight; non-immortal joiners get `pill_04` + 心法 `yinqi`. New item `lingquan` (kind `brk`);
  `pill_05..pill_10` exist as items (names from `DB.breakPills`) for `debug.give`. 紫檀線香 `it_44` also clears 逆衝.
- **47**: chunk `route:xiling` — 洗靈池 at (22, 14) on the sect terrace (rim, water disc, kerb stones, small stele; one
  collider circle + one box). 62 registers the interactables `rl_pool` (r 4.6, opens the 境界 panel) and `rl_spring` at (-63, 158).
- **Debug**: `XX.debug.give(id, n)` falls back to bag items when `id` is not a skill (e.g. `give('pill_05')`).
- The realm tick is wrapped in try/catch and disables itself after 50 errors (RC-13).

### realms review-fix addendum (final integration, spec `docs/modules/realms.md` §16)

- **XX.realm (62)**:
  - `can(id, o)` adds `hint` (T1–T3 with a chance < 50 %: 「再練幾級、多攢內力，成功率更高」 …) and, for T4, `jyK` (the 靈根
    multiplier applied to every 機緣 and to the 開脈通玄靈丹: 雜 .45, 真 .8, 地 .95, 異 1.05, 天 1.15, unknown .8). `jy[].bonus` and
    `pill.bonus` are the already-scaled values.
  - A failed T1–T3 never drops below level 10 of the realm (T5–T7: below their gate level); `applyFail` → `{lost, from, to, xp0, gate}`
    (`lost` may be 0 at the gate).
  - `lifespan()` = martial base + immortal bonus (additive, §16 F1). `meters()` adds `capTop` (the realm's top 內力 cap), `over`
    (內力 above the current cap), `lifeM`, `lifeI`, `lifeIName`, `nichong`, `site` (meditation site multiplier), `medBoost`
    (青蓮道心 seconds left).
  - `hareXp()` is stateful (meadow fatigue, `state().flags.hH`, saved); call it once per hare killed (70 does).
  - `taskXp(base)` = `base + 3·lv` for a 凡人 (was `+ 4·lv`).
  - `setFocus(f)` marks the choice (`flags.fc`); the default focus after 引氣入體, migration and 跳過序章 is `'m'`.
  - Kills (`gain(n, 'kill'|'boss'|'rival')`) temper the 氣海 from 先天 on: +0.6 % 氣海 per equal-power kill, then +0.4 % 化液
    (先天 ≥ 10), at most 4 kills' worth per kill.
  - Load: a `player` v2 save without `realm` is rebuilt by `rebuildV2` (never migrated as an old global level); during a migration
    `realm` is written before `player` (one flush).
- **XX.townLife (85)**: the `town` save adds `pt` (play seconds), `paidT` (start of each giver's 20-minute pay window) and `gn`
  (gather-node seconds left; restored on load, so a reload no longer refills the 24 nodes). `paid[giver]` counts paid hand-ins in the
  current window: 凡人 4, 後天+ 2 (an inn sleep no longer resets it). `newDay()` only resets the shop stock.
- **60-combat**: melee weapon arts (`jw_*`, tags `weapon` / `sword_intent`) carry the 意 too — `skillRange` adds `yi.range`,
  `arc_cone` adds `yi.cone`, and 0.14 s after the art fires `yiArt()` releases the same 意 strike as the 3rd basic swing (劍氣 line /
  刀意 armour break / 拳罡 ring + echo). The first 意 release of a fight (≥ 10 s apart) floats 「劍意／刀意／拳意」.
  `yi.skill` = 1 + .06·band (was .03); 拳意 echo from band 1.
- **80-hud**: the 境界 column shows 「下一重境界：…（條件 n/m・成功率 x%）〔前往〕」 under the 修為 bar (`data-a="goto"` scrolls to the
  card); on wide screens each sheet column scrolls on its own. A new breakthrough-result banner (衝關失敗 / 引氣未成 / 引氣入體 / 突破・…)
  drops stale queued result banners and cuts a running realm cinematic.
- **87 / 70 tuning**: rivals L1–L9 `p` 4.6–7.4, `RT.lowHp .08`, `RT.exp 1.8`; 白額山君 `expMul .78`; `pill_04` bonus 18 (gen-data).

## Addendum — FSR 1.0 spatial upscaling (`升頻`, engine hook `[XX fsr]`)

- **What**: game mode only (`XXG()`); `#dev` never touches it. `XX.fsr.set('off'|'quality'|'balanced'|'perf')` → internal/output ratio
  1 / .77 / .67 / .5. `XX.fsr.get()`, `XX.fsr.state()` → `{mode,k,on,bad,why,w,h,ow,oh,sharp}` (w×h internal, ow×oh = canvas),
  `XX.fsr.setSharp(stops)` (RCAS, default .7 stops; was .25 — lowered after review: grain in dark flat areas). HUD: 升頻 row under 畫質 in the pause menu and on the title screen; persisted as
  `settings.fsr` (`quality`|`balanced`|`perf`; absent = off), re-applied in `hudInit` (also on software GL).
- **Render path** (`render()` in `src/engine.html`): when `FSR.on`, `w,h = FSR.w,FSR.h` (internal) and framebuffer 0 is redirected to
  `FSR.fb` (an RGBA8 texture target) for the frame by wrapping `gl.bindFramebuffer(t, null)`, so every pass that "draws to the canvas"
  after the MSAA resolve (water, mist particles, XX_afterResolve / XX_drawFxLate / XX_post incl. the atmo bloom + grade, XX_overlay,
  `XX.grabScreen`) works unchanged at the internal size. At the end `fsrPresent()` runs EASU (FSR.fb → native RGBA8 `FSR.mtex`) and RCAS
  (→ the real canvas, alpha = 1): the final tonemapped/graded LDR image, gamma space, as FSR 1 expects. The redirect is installed only inside
  `render()` and removed (exact previous `bindFramebuffer` restored) in `fsrPresent`. 關 = `FSR.on === false`: no wrapper, no target, no pass.
- **Sizes**: use `rndW()` / `rndH()` (internal size, = `canvas.width/height` when off) for anything that maps to the 3D render
  (gl_FragCoord → UV uniforms, outline width, grab texture, viewport resets). `canvas.width/height` is the native output.
  Output density = `min(dpr, 1.5 touch / 2)` capped to ~8.7 Mpx; internal = output × ratio, limited by `PX_BUDGET[tier]` (the budget caps the
  INTERNAL pixel count; if that would push the ratio below .4 the output density shrinks instead), × `AQ.scale` (governor rungs R2…R7 and the
  manual 算繪解析度), never above the chosen ratio, floored at 30 % of the output; the internal size is additionally capped to what 關 would render at the tier (so 品質 never costs more pixels than 關), and the aspect is derived from the output (h = w·oh/ow). The internal and native targets are (re)created independently (`fsrFreeI/fsrFreeO`). So 畫質「自動」lowers the internal resolution further
  before it drops a tier and never raises it past the chosen mode.
- **Failure**: no render target / shader error / present exception → `FSR.bad = true`, `xxErr('fsr')`, back to the plain path next frame
  (the HUD row then shows 關 — `curF()` reads `XX.fsr.get()`, so API calls and the seg stay in sync — and the readout 「升頻不可用」); choosing a mode again retries.
- Credit: EASU/RCAS are a port of AMD FidelityFX FSR 1.0 (`ffx_fsr1.h`, MIT, © 2021 AMD) using `texelFetch` instead of `textureGather`;
  the licence notice is kept in the source. Deviation: the EASU dering min/max uses the four nearest taps (f g j k).

## Addendum — HDR scene, film chain, stone field, GPU motes (engine update 951d8c5..48b3f86)

- **HDR scene** (`ensureSceneFB`, `[XX atmo]`): in game mode with `XX.atmo.wantHDR()` (post + film on, tier high/ultra; a governor-driven
  tier change only applies after 3–4 s of hysteresis) and `EXT_color_buffer_float`, the MSAA target `SF.ms`, the resolve `SF.ct`, the bloom RTs
  and the composite `SF.frame`/`SF.color` are RGBA16F. Order: opaque → `SF.res` (`SF.ct`/`SF.dt`) → water/mist/late FX drawn into `SF.frame` →
  `atmoPost` (`36-post.js`: AO + bounce, shafts, bloom, adaptation, DoF, film curve, grade; NaN/Inf-sanitised) → framebuffer 0, which FSR redirects to
  `FSR.fb` → EASU → RCAS. `XX.atmo.isHDR()` = `SF.hdr`. Any failure sets `SF.failedHDR` (RGBA8 path; cleared again by `XX.atmo.set({film|post|enabled})`).
- **Texture units 14/15**: `setCommon` binds the baked **stone field** (512² RGBA8, `uMineral`, sampler on unit 14) for terrain/rock/arch programs
  when `uStone>0`; `uStone` = 0 low (or governor rung ≥3: neutral value, no fetch,
  no bake), 1 med (coarse layer), 2 high/ultra. `uSurface` (shared GGX/skin/silk BRDF, `XX_SURFACE_FS`) = 1 only on high/ultra with rung <2.
- **Water**: `uSSRSteps` (screen-space reflection march, 10 high / 18 ultra, 0 otherwise or when the camera is under water), `uSwell` (secondary swell
  in `waveHD`; the CPU `waterH` does not include it, ≈3 cm difference).
- **`XX.atmo.weather(mode[,snap])`**: `'auto'|'clear'|'cloudy'|'fog'` (auto = 6-minute cycle independent of the hour); `XX.atmo.set({film,dof,contact})`.
  Pause-menu settings keys: `weather`, `film`, `dof` (additive in the settings object).
- **`XX.gpuFx.status() → {backend,reason,drawn,active}`** (`src/xx/65-gpu-fx.js`): combat motes on `skillCast`/`enemyHit`. 'WebGPU' backend = one startup
  compute pass baking 3 families × 48 steps × 256 paths into a 256×144 RGBA32F atlas, read back once and uploaded; otherwise an analytic vertex path
  (no readbacks). Skipped on the low tier. Uses texture unit 7 only transiently.

## XX.skillProf — 技能熟練度（64-skill-prof.js）

無上限等級。存檔鍵 `skprof` `{ s: {skillId: [L, x]}, b: {factionId: [L, x]}, t: [L, x] }`。

- **技能熟練**：施展 +2、命中 +1（每招 0.25 秒一次；木人樁/凡獸 0.25）。需求 `8 + 6·L^1.25`。
  倍率 +1%·L^0.8（無上限）、冷卻 −20%·(1−e^(−L/30))、消耗 −25%·(同)、異狀機率 +10pt·(1−e^(−L/40))、增益時長 +25%、距離 +15%（漸近）。
- **體系熟練**（同門派共用）：需求 `25 + 15·L^1.3`；倍率 +0.6%·L^0.8、冷卻/消耗 −8%、機率 +4pt、時長 +10%、距離 +5%。
- **總熟練**：需求 `60 + 30·L^1.3`；雙攻 +0.3%·L^0.8（mod `atk`，經 C.modSources）。
- **兵器熟練**（62-realm 劍/刀/拳/槍(棍) 各自獨立，現已無上限）：每 50 點 1 級，普攻與兵器百解倍率 +0.6%·Lv^0.8。生成裝備依類別判定兵器（棍→槍）。
- 戰鬥掛鉤 `C.profHook(sk) → {mult, cd, cost, range, chance, dur}`（分數），套用於 computeHit / skillInfo / skillCd / skillCost / skillRange / buffDur / 異狀機率；冷卻上限 −50%、消耗 −60%。
- API：`skill(id)`、`branch(fac)`、`total()` → `{lv, x, need, k}`；`gain(id, n)`、`lines(id)`、`skillBonus/branchBonus/totalAtk/weaponLv/weaponBonus`。事件 `skillProf(id)`。
- 技能書：門派標題旁顯示體系熟練條（兵器百解另顯示劍/刀/拳/棍等級）、各欄標題顯示已裝備技能熟練、右上總熟練、詳情頁熟練條與加成。

## XX.spar — 切磋與比試（97-spar.js）

- **青竹武館**（鎮上）：秦師父門下 阿翠（小師妹・易）、石磊（二師兄・中）、柳青（三師姐・難）、秦岳（大師兄・極），各有專屬招式。對話「申請切磋」→ 在武館院中（場地 r≈6）交手；對戰期間木人樁撤下（85 dojoTick 檢查 `XX.spar.busy()`）。
- **雲夢宗**：新增 方遠（外門師兄）、白芷（內門師姐）、衛玄（傳功長老）；既有 趙小安、蘇清荷、周執事、林岫、墨長老、玄松長老 的對話自動加上「申請比試」。比試傳送到比武台（route.life.startCustomRing）。
- 對手強度 = 玩家 P × rel（易 <.95、中 <1.1、難 <1.25、極 <1.45、宗師）。
- 勝利獎勵（依難度）：修為（鎮上算差事，凡人也可升級）、銅錢／靈石、材料（洗煉砂、玄鐵、器靈石、靈精魄）、丹藥、機率裝備（gearGen.dropFor elite／boss）。同一對手 10 分鐘內再勝只給 30% 修為。
- 存檔鍵 `spar` `{ cd: {id: ms}, w: {id: 勝場} }`。事件 `sparStart / sparWin / sparLose`。API：`busy()`、`start(id)`、`dialog(id)`、`town`、`sect`、`sectExt`。

## XX.ren／renLikes／renPeople／renBook — 人情

一個人一個親密度、喜好、送禮、人緣冊。見 [docs/modules/ren.md](modules/ren.md)。事件：`renChange / renStage / renGate / renTie / renGift / renWith`。

## XX.daolv — 道侶系統（99-daolv.js）

候選人（7）：青梅竹馬（98-bond，摘星樓告白後）、林岫、蘇清荷（宗門）、白芷、方遠（宗門比試 NPC）、阿蓮、阿武（煙雨鎮）。
在他們原本的對話中多一個「〔情緣〕」選項；快捷選單「緣・人緣冊」可總覽。存檔鍵 `daolv`。

- 分數、送禮、心事門、定下關係都在 `XX.ren`，見 [人情](modules/ren.md)。這裡只留心事的故事、典禮、雙修與加成。
- 結為道侶：親密度 100、心事 3/3（青梅竹馬需告白時答應）、雙修大典 200 靈石；改版前已夠條件的人照舊條件。同時只有一位，可「和離」（親密度回到 70）。
- 道侶加成（隨羈絆 1–10 級，每級 +10%）：竹馬 雙攻 4%／修為 5%；林岫 暴擊 3%／暴傷 10%；蘇清荷 氣血回復 15%／治療 10%；白芷 異狀機率 8%／傷害 3%；方遠 防禦 8%／減傷 3%；阿蓮 內力回復 15%／冷卻 3%；阿武 外功 5%／移速 4%。
- 雙修（10 分鐘一次，可在人緣冊按「雙修」）：修為 E(P)×(5+0.5×羈絆)，氣血內力回滿，算一件同心事（一天兩件，三件升 1 級）。
- 護道：氣血 <25% 時護盾 30%＋回血 20%（3 分鐘一次）。
- 人緣冊的小像由真正的模型拍（`XX.lovers.face`），點開看近況；快取在 `localStorage.xx_faces`，模型程式一改就自動重拍。
- 演出（`99-dl-lovers.js`）：雙修相對盤坐、雙掌相抵；結為道侶對拜；護道時人在身邊就由他出手，不在則虛影現身。幼年主角一律沒有。
- `XX.lovers.taken(名字, 門檻)`：這個人此刻有沒有更要緊的身體在場。放一個有名有姓的人之前先問它，免得同一個人出現兩次。
- 事件：`daolvEvent / daolvWed / daolvDual / daolvGuard`。API：`open()`、`talk(id)`、`aff(id)`、`addAff(id,n)`、`partner()`、`bondLv()`。

## 仙武雙修修為分流（62-realm）

- `realm.gain(n, src, track)`：`track` 'm' | 'i' 時整筆只入該道（不再依 focus 拆分，亦不溢流到另一道）；`src` 傳 'm' / 'i' 等同指定 track。
- `realm.full(track)`：該道已圓滿、再得修為也不會增加時為 true。`gain` 即使圓滿也照樣回傳數字，要判斷請用這個。
- `realm.styleOf(skillId)`：普攻與江湖武學（jw / jn / mo / mu）＝'m' 武功；其餘宗門仙術＝'i' 仙法。
- 打怪：依最後一擊的招式分流（70-enemies）。採集：只入武道（91）。比試／青梅竹馬比試：依近期命中以哪一道為主（`realm.style()`）；鎖血練習每 10 息依同法給少量修為。
- 任務、丹藥等其他來源維持原本的主修（focus）分配。
- HUD 頭像框：雙修時印章顯示「仙武」，第一列「武・後天・…」、第二列「仙・煉氣 N 級」，下方兩條修為條（金＝武道、紫＝仙道）。

## Realm level caps (v2)
先天 50 · 武道宗師 100 · 煉氣 100 · 築基 200 · 金丹 300 · 元嬰 400 (凡人 20 / 後天 30 unchanged). `DB.realm2[r].omax` keeps the old cap;
62-realm maps a level to its old-equivalent `ol(r, lv)` for every curve (P, 修為 need × (omax−1)/(max−1), 內力 cap, 壽元, 靈力, points),
so a realm's total power, 修為 and points are unchanged — each level is simply a finer step. Gates scale too: 先天 16 (old 10) for 化液 / T3,
築基 75 / 金丹 159 / 元嬰 249 for T5–T7. Old saves convert once on load (`flags.lv2`).

## XX.dantian (99-dantian.js) — 丹田擴容
Lv L (0…cap): 內力上限 +4 %/Lv (62 `setDantian(k)` → capN × (1 + k)), mod mp +2, sp +5, mpRegen +2 per Lv. 擴脈 need(L) = 100·(1 + 0.6 L).
cap = 3 + 3·武道境 + 4·(仙道境 − 3) + 紫府蓮心 (≤ 3). Sources: 打坐 with a full bar (0.6/s × 靈脈, ×1.5 both bars full), 竭而後盈
(bar ≥ 90 % → ≤ 5 % in a fight, 45 s cd), breakthrough (+60 % need), elite / boss kills, sparWin, daolvDual,
items dt_01 拓脈丹 (+40, 葉郎中 260 文), dt_02 玄元靈乳 (+120, drops), dt_03 紫府蓮心 (cap +1, +150). Save key 'dantian'.
API: state(), add(n, why), need(L), debugSet(L). Emits 'dantian' (L).

## XX.zhuji (99-zhuji.js) — 築基實裝
On T5 success the 道基 is graded (score → 下品 <30 · 中品 <50 · 上品 <70 · 完美 <88 · 天道): 靈根 pts (≤30), 丹田 3/層 (≤30),
煉氣 over the gate (≤15), 靈氣濃度 (mul−1)·8 (≤16), 先天 +5 / 宗師 +10, 悟性 0.8/pt, 定心降塵丹 +8 (62 emits `breakPrep` with the pill flag).
Then 心魔劫 (optional custom duel vs a shadow, P ×1.05): win +1 品, lose −1 品. Mods by 品: sp / spellAtk / exp / hp / statusRes;
築基 flight ×1.25 speed (`XX.move.mods.zhujiFly`), drain ×0.7 (`XX.flyDrainMul`, read by 50-player); T6 chance +2 per 品 (`t6Bonus`).
Save key 'zhuji'. API: state(), preview(), debugSet(q, demon), offerDemon(), startDemon().

## 破限 (62-realm) — breaking a realm's level cap
At a track's cap with full 修為 and bar ≥ 90 %: `XX.realm.canX(t)` / `attemptX(t, {ex, force})` (t 'm' | 'i'). Success: cap +10 (same
realm, no end; `S.flags['xr' + r]`, `xCap(r)`, `xN(r)`), the full 修為 rolls into the next level; chance 60 − 3·n + 0.4·(悟性−10) +
0.5·丹田 + pity 5/try (≤25), clamped 10–95. Costs 道韻 `XX.dao.cost(r, n)`
(`ex` 0–1 pays up to double for up to +20 %). Fail: half of the 道韻 offered, 修為 untouched, 2 min cd. See docs/modules/daoyun.md. Levels above the base cap
extend every curve (P, need, points) linearly; sub label 「…・破限N」. Emits 'bottleneck' (t, r, ok, n). Panel card `xCard`.

## 世界首領 (99-worldboss.js) — `XX.worldBoss`
- Every 5–7.5 min (first after 150 s of play) one wild region spawns a giant boss: an existing monster model at 領主 rank, ×2.45 scale (≈4.2× base), hp = 120 standard monsters of its P (P = max(zone top, player P) + 1.5), atk ×1.25.
- Light pillar (`XX.fx.pillar`, h 220, refreshed every 1.4 s; thin within ≈ 25 m of the camera so that the boss stays visible, full from ≈ 80 m) + minimap marker (wraps `townLife.markers`).
- Engaged (aggro or player < 38 m): minion waves every 8 s (cap 8, regional pool); sect members (2–4 figures, `RL.joined()` only) arrive after 3.5 s — half clear minions, half press the boss; hits = 0.17 × standard hp at player P via `C.damageEnemy`.
- Abandoned > 120 m for 45 s → heals, allies leave. Idle 15 min → leaves. Kill: 修為 E(P)×10, 靈石, 2 boss gear, dt_02, 25% dt_03.
- API: `state`, `spawn(regionIdx, nearPlayer)`, `despawn()`, `allies()`, `regions`, `tune`, `debugAllies()`. Events `worldBossSpawn`, `worldBossAllies`, `worldBossDown`; uses `bossStart`/`bossEnd` for the HUD bar.

## 戰鬥中不受打擾 (79-fight.js) — `XX.fight`

`XX.fight.on` / `.why` tell whether the player is fighting; while he is, `XX.ui.talk` and `XX.ui.cards` calls that no key or click asked for are queued and
open after the fight, and people cannot be talked to. Module authors: `d.fight = true` on a dialog that belongs to the fight, `o.fight = true | false` on an
interactable, `XX.fight.hold(key, fn, seconds)` for other popups (returns true when it was queued). Events `fightStart`, `fightEnd`. Rules: `docs/modules/hud.md`.

## 修練塔 / 宗門天梯榜 (99-tower.js) — `XX.tower`
- Entered at 聽濤峰・修練塔 (the old 聽濤塔, site pagodaE): 〔F〕 at the door (106.2, 14) opens the menu; the quick menu 「修練塔」 still opens it, but floors start only at the door (joined sect, not mortal). Floors run in the 修練塔幻境: a floating stone disc at (420, 0), y 150, r 19.5 over the eastern cloud sea (`XX.tower.space`); `hAt` reports the disc's top inside its radius so enemies stand on it. Railing colliders keep everyone on it; falling, or standing there without a run (reload), sends the player back. Leaving returns to the door.
- 天梯石碑 south of the tower's front steps at (104, 6.2): 〔F〕 shows the 宗門天梯榜.
- Floor f: P = 2.5 + 0.55(f−1); past 100 hp/atk × (1 + 0.03(f−100)). Odd = monster pack (3 + f/8, ≤8; rank rises with f; f%10==9 has a 王), even = cultivator team via `startCustomDuel` (2–4, f%5==0 led by a named 守塔使).
- First clear: 修為, 靈石 15+4f, gear every 5 (boss gear every 10), dt_01 every 10, dt_02 every 25. Repeat clears 25 % 修為. Between floors: continue (+30 % hp/mp) or leave.
- Ladder: 28 seeded sect disciples whose best floors grow daily from the first visit + the player; first entry into top 10 / 3 / 1 grants a prize.
- API: `state`, `open`, `busy`, `start(f)`, `leave`, `ladder`, `pOf(f)`, `teamDefs(f)`, `debugSet(best)`, `debugWin()`.

### 破限 card fix
- The 破限 card now shows as soon as the track reaches its cap level (not only at full 修為); the 修為 requirement shows the shortfall, and a hint appears when 主修 sends kill 修為 to the other track.

## 妖核 (99-yaohe.js) — `XX.yaohe`
- Drops on `enemyKilled` from 領主 (rank 6) 12 %, 王 (rank 7) 25 %, bosses 50 %, world bosses 100 %.
- Tiers 領主／妖王／首領／世界: 1–2 / 2–3 / 3–4 / 4–5 lines, × .8 / 1.1 / 1.5 / 2 × (1 + min(1, P/50)) × roll .7–1.3.
- Lines are filled in order: the creature's innate power (INNATE by type), its prefix (PREF), its element mod, then random generic lines; no duplicate mods.
- Sockets: `gearGen.socketsOf(spec)` gives 1–3 sockets to 6 % (凡) … 14 % (天) of gear, derived from the seed (spec.so overrides). Socketed cores live in `spec.cores[i]`; `make()` adds their mods and `lines` entries flagged `core`.
- Save key 'yaohe' { list, n }. Panel: quick menu 「妖核」 or the bag's 「妖核」 button. Socket, take out (free), or 化靈石.
- API: `state`, `open(uid)`, `close`, `give`, `make(type, {tier, p, prefix, el, name})`, `sockets`, `embed(uid, i, coreId)`, `unembed`, `melt`, `debugDrop(tier, type)`, `debugSockets(uid, n)`.
- 打孔道具: `yh_drill` 穿靈鑽 (socket 1/2/3 at 100/70/40 %, consumed on failure; 吳貨郎 300 文; 領主+ kills 4 %, bosses 30 %, world boss 100 %; first clear of every 10th tower floor) and `yh_drill2` 天工鑽 (always succeeds; world boss 25 %, tower floors 50/100/…). Used from the 妖核 panel (`XX.yaohe.drill(uid, id)` sets `spec.so`).

## 青州大地圖（99-qingming.js）／青州實景（99-qingzhou.js）／青溪坊市（99-qz-market.js）

- **仙凡兩層**：雲海（`W.cloudSea.y` = −12）之上是雲夢仙山（仙界）；雲海之下是青州平原（凡間，以清明上河圖為藍本）。平原 1024 m 見方，中心 `XX.qingming.O` = (1200, −175, 300)，位於仙山東北方雲下。在仙山上看不到平原（被雲海遮住）；御劍越過雲海往下飛、或縱身躍下，就能落到平原。
- **場景**（99-qingming.js，以上傳的 SKYLANDS_QingmingShanghe 場景生成）：場景東西鏡像（`世界 x = O.x − u`），汴河從仙山那一側（東緣山腳）流向中央的青州城（城牆、護城河、虹橋、街市、行人／驢／駱駝／轎／船約 1700 個）。四周山區是任務地圖預留地，各處山中平台由 `SPOTS_Q` 預先整平（`XX.qingming.addPad` 可再加）。
  - 地形：2 m 高度網格，16×16 地塊，遠近兩級細節；鏡像後的三角形繞序相反，所以地形 shader 不用 `gl_FrontFacing`。
  - 引擎掛鉤：`hAt`／`waterH` 在平原範圍內改回傳平原高度與水面（y = O.y）；`XB` 是玩家活動邊界（引擎原本固定 ±HALF，現在在平原時改用平原範圍）；`W.lowerAt(x,z)` 讓救援、怪物站立檢查略過雲海下的區域；只有鏡頭在雲下時才會繪製平原與把平原的樹加入 `trees`。
  - 大氣：鏡頭遠在雲層之下時，雲海 shader 畫成頭頂的雲頂加一層薄霧，不再整片白；`XX_light` 依深度 k 壓暗陽光，並把 `L.xa` 霧層的底面移到平原上。
  - API `XX.qingming`：`inPlain`、`inLower`、`local`／`world`、`h`／`hq`、`spot(id)`（世界座標）、`spots`、`waterAt(x, z)`（下界水面是 y −175，旱地 `waterH` 回 −1e3；門檻是 −900，別拿 −100 比）、`occupied`、`blocked`、`mapLayer()`（小地圖／大地圖用的俯瞰圖）、`go(id)`、`stats()`。
- **建築外觀**（99-qz-b*.js，見 `docs/modules/qzbuild.md`）：99-qingming.js 的房屋、城牆、橋、攤、船產生器只負責佈局、佔用與碰撞資料，參數記在 `XX.qingming.rec`，畫面與實體碰撞用 `XX.qzKit` / `XX.qzBuild` 依同一份參數重做的實物模型。 夜燈用 `XX.qzKit.lamp({x,y,z,R,k,h,c,ck})`（燈路、熄燈時辰、光池光暈，見同一份文件），不要在青州推 `XX.arch.lights`。
- **據點**（99-qingzhou.js）：大地圖的 16 個節點加上新增的「青州城」都是平原上的實際地點（`XX.qingzhou.regions`，取自 `XX.qingming.spot`）。大地圖的節點位置依實際地理重新排列，並畫出平原俯瞰、雲霧層與右下的雲夢仙山（`paintMap`）。
  - 傳送：地圖上點擊「前往」會觸發 `ch2Node`，接著 `arriveAt(id, mode)`：`'teleport'` 落在該地傳送陣的陣心、`'boat'` 落在泊舟台船邊、不給就到劇情基準點 `r.arrive`；選 `qz_yunmeng` 傳送到廣場東南的傳送陣、搭船到飛舟台。點亮陣眼時發 `ch2Array`。位置表見 `docs/modules/travel.md`。站在哪個據點範圍內，就自動設為目前節點。
  - 怪物：每個據點有自己的 zone，`randomPoint` 只在乾地、非建築、坡度不陡的地方生成；平原整體 zone `qz_plain` 不生怪。怪物類型 `qz_<id>` 由既有模型複製而來。
  - 章節目標 `OBJ[2..20]`：討伐 N 隻、對決 NPC（`startCustomDuel`）、對話；NPC 站位依據點朝向轉換並找空地。
- **青溪散修坊市**：沿用江南水巷場景（比例 1.1），放在仙山腳下汴河源頭的平台上（`SPOTS_Q.qz_market.pad`，平台中央挖出運河槽）。南牆在東岸開門，接往青州城的大路。坊市自己的地面以 `own: true` 的 region 覆蓋 `hAt`。
- **青州城居民與任務**（99-qz-city.js，`XX.qzCity`）：12 位居民（`NPC`，座標為平原本地 `[u,v]`，`freeAt` 會避開房屋、水面與樹）加懸賞榜。
  - 任務表 `QUESTS`：主線「青州疑雲」`m1`–`m7`（`pre` 串接）、支線 `s1`–`s7`；懸賞 `b_<據點>` 可重複接，榜上同時三張。步驟種類 `talk` / `look` / `kill` / `duel`；新增任務只要在表裡加一筆，查看地點加在 `SPOT`。
  - 進度存 `XX.ch2World.state.flags.qzc`：`{done, on:{id:{s,k,v}}, track, b, n}`。
  - `TL.quest`／`TL.markers` 被包裝：只有人在平原且有追蹤中的城中任務時才取代主線顯示。頭頂名牌是 `#qzcTags`（！可接、？可交）。
  - 除錯：`XX.qzCity.accept(id)`、`advance(id)`、`talkTo(id)`、`look(id)`、`startDuel()`、`debugWinDuel()`。做完一件發事件 `qzDone(id, 是不是懸賞)`。
- 除錯：`XX.qingming.go(id)`、`XX.qingzhou.go(nid)`、`talkTo(pid)`。

## 官方 MMOG：登入、同步、共同打怪、GM（93-multiplayer.js・93-netmob.js・99-gm.js・cloudflare/worker.mjs）
- **登入** `XX.mp.enter({name,password,room,copy})` → `{ok,src,reload}`（或 `{conflict,finish}`）。存檔的取捨在 `XX.save.adoptMmog`：同一台電腦用本機檔，換電腦用雲端檔。許多模組只在載入時讀一次存檔，所以存檔換人時一定要 `XX.save.planReload(plan)` 重新載入頁面；標題畫面 `runPlan()` 會接續。`XX.save.frozen` 為真時不再寫入任何存檔（帳號已在別處登入）。
- **位置** 取自 `S.player`（不是 `XX.player`，後者只有數值）。10 Hz，靜止時 1 Hz；其他人以 150 ms 延遲內插。`XX.mp.live()` 是 id → 遠端玩家的 Map。獨立空間（修練塔）以 `sp` 區分，互不可見。
- **共同打怪** 每個野外區域與世界首領（鍵 `wb`）同時由一位玩家的電腦主持（`z`／`zh`），其他人的是鏡像 `e.rep`。主持者送 `en`（i 資料、s 快照、v 事件 a 出招・c 取消・r 移除・d 死亡），其他人的傷害以 `eh` 送回。每台電腦自行判定自己是否被打中。`e.by[id]` 記錄各人傷害；出過手的人與 60 m 內隊友都得到完整獎勵。主持者暫停、切走或離線時交棒。
  - `70-enemies.js` 以 `FOE` 表示目前目標（本機或遠端玩家），掛鉤為 `XX.enemySys.net.hooks`（即 `XX.netmob`）。單機時 `XX.netmob.on()` 為假，行為與原本相同。
  - 不共享：切磋對手（`noKill`）、木人樁、修練塔、鎮上木箱。
- **GM** `XX.gm`：面板只有 GM 看得到；指令 `{op: set|gear|item|heal|tp|mob|report}` 由 `applyCmd` 在被管理者的電腦上執行。對方離線時排入雲端，下次登入生效（`live:1` 的指令不排隊）。
- 傷害由各玩家的電腦計算，伺服器只轉送，沒有防作弊。

## 第二、三章任務引擎（99-saga-1-engine.js … 99-saga-6-tales.js）
- 內容：`-3-ch2`／`-4-ch3` 主線、`-5-side`／`-6-tales` 支線、`-2-build` 宗門建築。故事與任務表見 `docs/STORY_CH2.md`、`docs/STORY_CH3.md`、`docs/STORY_CH4.md`。
- 一條任務由步驟組成：`T` 交談、`L` 勘查、`K` 討伐、`G` 採集、`W` 守禦、`B` 首領、`D` 對決、`E` 護送、`X` 追逐、`F` 御劍、`Q` 依序點陣、`H` 入定守心、`R` 問答、`I` 交付、`M` 境界、`P` 抵達、`Y` 通過秘境某一重、`C` 開爐煉丹 n 次、`O` 得到突破丹（託人代煉或自己煉）。語法見引擎檔第 3 節。
- 人物寫法：`'名字'` 用既有人物；`'名字@地點'` 只在該步驟出現；`'名字@mate'` 為同行者。
- 地點寫法：`PL_` 的鍵、平原座標 `[u, v]`、或 `'qz_據點:右,前'`。
- 進度：`XX.ch2World.state.flags.saga`＝`{v, m, on:{id:{s,k,v}}, done, fl, bond, track}`，隨第二章存檔與雲端同步。
- `XX.saga`：`accept(id)`、`abandon(id)`、`track(id)`、`talkTo(名字)`、`open()`（任務錄，按鍵 Y）、`available()`、`actives()`、`bond(名字)`。事件：`sagaStep`、`sagaDone`、`sagaChapter`、`sagaBond`。
- 第四章與外掛步驟 `Z`（`XX.saga.kind`）、舊檔的補法、`pts` `pad` `keep`：見 `docs/modules/wei.md`。
- 除錯：`XX.saga.debugJump(章, 回)`、`debugWin()`；時長估算 `node tools/saga_time.mjs`。
- 戰鬥難度：`TUNE`（引擎檔）與 `lvOf(q)`；敵人威力跟隨玩家，並限制在該回的上下限內。

## 青州秘境與突破丹（99-secret-realm.js）
- `XX.mijing`：`list`（四處秘境：入口、三重首領、產出）、`gate(id)`、`open(id)`、`start(id, 重)`、`leave()`、`busy()`、`why(id, 重)`（不能進的理由）、`state`、`dan`（赤爐代煉的成功率與費用）、`mine(丹)`（自己煉的成功率）。
- 每重：清剿兩波 → 試煉（`pick` 辨藥／`echo` 聽玉／`calm` 定水／`step` 踏火）→ 守藥之主 → 採藥。各自獨立的石坪，連線時屬私人空間（`XX.mp.space()`＝`solo:…`）。
- 事件：`mijingEnter`、`mijingClear(id, 重, 首通)`、`mijingFail`、`danRefine(丹, 成否)`。存檔鍵 `mijing`＝`{c: 通過次數, d: 最近通過日, tries}`。
- 配方 `alc_13`、`alc_15`、`alc_17`–`alc_20`；`brk: 1` 的配方有火候心得（失敗一爐 +6%，存於煉丹存檔的 `ins`）。
- 任務步驟改寫時：在該回加 `rev` 與 `mig(舊步 → 新步)`，進行中的舊存檔會自動對應。
- 除錯：`XX.mijing.debugWin()`（清場）、`debugSkip()`（略過試煉／採藥）。

## 丹道（99-zdan.js）
- `XX.dan`：`venues`（town / peak / guild / zong）、`here()`、`gate(配方)` → `{ ok, reason, fee }`、`open(處所, 分頁)`（`null` = 總覽）、`buy`、`sell`、`buyPrice`、`sellPrice`、`left`、`orders`、`order`、`commission(處所, 配方)`、`examWhy(品)`、`startExam(品)`、`answer(選項)`、`badge`、`value(id)`、`debugSet({…})`。
- 掛勾 `XX.craft.setDan({ gate, bonus, barHTML, title })`；`XX.craft.gradeOf(配方)` 回傳 1–5 品。存檔鍵 `dan`。事件 `danExam(品)`、`danOrder(處所, 丹, 數)`、`danTrade(方向, id, 價)`。設計數值見 `ALCHEMY.md`。

## 人物與日常互動（99-zp-1-people.js、48-figbridge.js）

- `XX.people { add(名, 身分, 外貌, 位置, 台詞, 本事), list, of(名), open(名), posOf, menu, contest, journal, state }`。位置：`[x, z, yaw]`、`'crowd:鍵'`（47 的群眾）、`'town:id'`（鎮民）、`'@地點'`（青州）。存檔鍵 `people`；交情存在 `saga.bond`。事件 `peopleTalk(名)`、`peopleErrand(名)`、`peopleContest(名, 種類, 勝)`、`peopleGift(名, 物)`。
- `XX.saga` 新增：支線選項 `early: 1`（入門後）／`'t'`（鎮上階段），不必等第二章；`kill` 的地點可為 `'*'`（任意妖物，`near` 為指引處）；`craft` 步驟 `cr: 'forge'`；酬謝 `coin`、`forge`；`folk`（名字 → 位置）、`tagSrc`（頭頂名字來源）、`companion(名, 分鐘)`、`live()`、`mortal()`。
- `XX.saga` 的 `boss` 步驟可帶 `spare(e)`：最後一擊不殺，`e.yielded = true`、留 1 點氣血，算打贏，然後呼叫 `spare(e)` 由任務決定牠的去處（不發 `enemyKilled`，沒有掉落）。同行的人若是這一步的對手，不會同時站在兩邊。進行中的對話或交物步驟要找某人，而他正與你同行：走到他原處 40 m 內，他就回去等你。
- `XX.spar.bout(n, { win() → [酬謝文字], lose(), at: {x,y,z,r}, banner })`：外部發起的比試；有 `at` 時就地交手，不上比武台。
- `XX.figBridge { cfg, recs, count }`：每 0.25 秒挑最近的人形（`enemySys.figures`、人形敵人、鎮民）交給 `figKit` 繪製，擁有者設 `_v2`；`e.noV2` 可退出。`XX.figKit` 的外貌改為 LRU 快取（63 種），`resolve(名字, 外貌)` 依名字產生固定長相。
- `XX.heroDeco.set(0–2 | null)`：主角飾物階級（0 髮釵耳墜腰佩、1 築基雲肩、2 結丹花冠；`null` 依境界）。

## 兩個世界共用地面：`WO`（engine.html）與 `uWO` / `LOWW`

青州平原（世界座標 x=1200−u、y=−175+h、z=300+v，河面 y=−175，地面約 +3）與仙山使用**同一套** terrain / grass / flower / weed / water shader。

- `WO.low`：鏡頭在平原時為 true（`render()` 開頭由 `WO.set()` 決定）。`WO.h / m / r / paint` 是平原的高度、植被遮罩、道路與地色貼圖，`WO.H / WO.M` 是 CPU 陣列，`WO.o = [x, 水面 y, z]`，`WO.cy` 約為雲海高度。
- Shader：`uWO`（vec3，仙山為 0）平移 `hgt() / mask() / roadFG()` 的取樣位置；`LOWW` 是「目前是平原」的判斷。水面、岸邊濕帶、焦散都要用 `y − uWO.y`。
- `uPaint`（單元 18）只在平原有內容。
- 平原上 `boxVisible` / `XX.sphereVisible` 會排除高於 `WO.cy` 的物件（`sphereVisible` 也排除中心高過 `WO.cy + 20` 的大球：遠景石階曾掛在青州天上）；自己寫可見性判斷的模組要自行處理。
- 平原網格由 `src/xx/99-qingming.js` 的 `groundGrids()` 建立。

## 貼圖單元（整合後）

0–2 高度／遮罩／道路（依世界切換）、3 陰影陣列、4–15 引擎、16／17 材質庫、18 `uPaint`、20／21／24 天空雜訊（常駐）、22／23 天空穹頂（每次重綁）、25／26 妖怪套件（每次重綁）；後製另用 22、23、25–31。一個 fragment shader 最多 16 個 sampler。

## `XX.solid`

模型表面碰撞，見 `docs/modules/solid.md`。可見的牆、屋頂、橋、船若移動，碰撞來源要同步。

## 草與林下植被（32-grass.js、32-undergrowth.js、engine.html 的草段落）

- `XX.grass`：`k`（.5–1，草的密度與距離倍率，給自動畫質用）、`on`、`stats`。中畫質以上使用；低畫質仍用引擎的 `bladeVS`。
- `XX.under`：`cfg { on, dens, shadow, ms }`、`stats`、`ids`、`add([{ id, x, z, y?, yaw?, s?, tint?, R? }]) → 移除函數`、`near(x, z, r)`、`flush()`。純畫面，沒有碰撞；低畫質關閉。
- GLSL `PLANT_GLSL`：`plLeaf(alb, tr, N, V, ao, sh, gloss)`、`plTurf(alb, N, V, ao, sh)`，輸出線性色（呼叫端 `sqrt`）。
- `cutData` 的值 `1e9`＝這一格永遠不長草（被可走的樓板蓋住）。模組依 `XX.solid` 自動標記，換世界時還原。
- `WO.P`：青州地面塗色圖的 CPU 副本（RGBA8，512²，alpha＝塗色比重）。
- 說明見 `docs/modules/undergrowth.md`。

## 洞府 `XX.home`（99-rn-home-*.js、99-rp-sect-*.js）

說明在 [modules/home.md](modules/home.md)。別的模組常用的：`isHome()`、`tier()`、`goHome()`、`mapSpot()`、`sect.due()`（照劇情該住哪一階）、`panel.open('house' | 'fac' | 'stove' | 'bench' | 'store')`、`facOpen(設施)`、`facBuilt(設施)`、`medMul()`、`cropMul(田)`、`drill`；事件 `homeFacility(設施, 級)`、`homeDrill(是否)`；事件 `homePromoted(階, 原本的階)`、`homeMoved(階)`（交完鑰匙）、`homeExpanded(邊長)`。

## Addendum — 換體格的主角與新創角（2026-12-25；`docs/modules/charcreate.md` A 節）

- `XX.hero.formInfo(look)` → `{ id, sex, stage, keys }`（沒有 `form`＝漣月：`{ id:null, sex:'f', stage:'youth' }`）；`XX.hero.fixPeerLook(str)`；`XX.heroIsChild()`。
- `XX.romance.ok(id)`、`heroOk()`、`targetOk(id)`、`park(...)`：任何情緣入口都要先問 `ok(id)`。
- `HERO.setLook(look)`：`form`、`build`、臉型五官不同時重建身體，期間 `HERO.forming = { k }`、事件 `charForming(true|false)`；`HERO.keepSpare = true` 留住上一副以便立刻換回。
- `HERO.setStudio({ tone, cx, cy } | null)` 素景；`HERO.model(look, { w, h, focus, size, yaw, ss, stopIf })` → 透明底 canvas 或 `null`，`HERO.model(null)` 收掉模特兒。
- `XX.cam.stage({ …, free: true })`：不查碰撞。
- `XX.looks`：`HEROES`、`PRESETS`、`dress(look)`、`toForm(look, form, base)`、`random(look, part, keepFace)`、`colorOf(look, slot)`、`canon(look)`。
