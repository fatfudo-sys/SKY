# enemies — `src/xx/70-enemies.js`

Roster, stats, AI, spawner, boss and enemy rendering. One file, no other file touched.
Depends (defensively) on `XX.combat`, `XX.fx`, `XX.world`, `XX.player`, `XX.DB`, `XX.ui`; every call into them is guarded.

## Roster

| key | name | zone(s) | lv band (from zone) | role | attacks (all telegraphed) |
|---|---|---|---|---|---|
| `zhuling` | 竹靈 | bamboo | 1–6 | ranged kiter | leafDart, leafFan (lv3+), whip |
| `qinghu` | 青狐 | bamboo, lake | 1–6 | fast melee | bite, pounce (dash) |
| `shichan` | 石蟾 | bamboo, lake | 1–6 | tanky hopper | leapSlam, tongue (line), mudSpit (slow) |
| `chilang` | 赤楓狼 | maple, north | 4–15 | pack of 3, assist | bite, pounce (bleed), howl (pack atk buff) |
| `fengyao` | 楓葉妖 | maple, north | 4–15 | hovering caster (translucent) | emberBolt (burn), flameRing, leafStorm (lv7+) |
| `hanjiao` | 寒潭蛟 | coldPool | 7–15 | heavy, swims | iceBreath (cone, frostbite), tailSweep, bite, waterBolt |
| `bingpo` | 冰魄 | coldPool, north, swordRoad | 7–21 | hovering caster (translucent) | frostOrb (homing), iceNova, shardLine (lv12+) |
| `jiankui` | 劍傀 | swordRoad, swordTomb | 8–20 | duelist | slash, dashStrike (sword_wound), cross (lv16+) |
| `shikui` | 守墓石傀 | swordTomb (max 2) | 12–20 | ELITE, super armour 2 | groundSlam (stun), punch, rockThrow, quake |
| `canjian` | 殘劍靈尊 (劍冢之主) | swordTomb arena | zone max (20) | BOSS, 3 phases | sweep, dashLine (chains in ph2/3), swordRain, thrust, summon (ph2+), wanjian (ph3) |

Zone caps (`XX.enemySys.zonePop`): bamboo 9, lake 4, maple 9, north 6, coldPool 7, swordRoad 6, swordTomb 6 + boss. Safe zones never spawn (`XX.world.isSafe`); every spawner roll has a small chance to produce an elite variant (hp x4, atk x1.3, gold glow).

## Public API (exact)

```
XX.enemySys = {
  tune,                       // tuning table, see below (live-editable)
  types, zonePop,             // roster definitions, zone populations
  spawn(type, x, z, {lv=1, elite, passive, yaw, zone, scale, summon, owner}) -> enemy | null
  remove(e)                   // silent despawn, no reward, no events
  clear()                     // removes all enemies of this module and resets zone bookkeeping
  stats(type, lv, elite) -> {lv, hp, atk, def, mdef, exp, stones}
  refPlayer(lv) -> {hp, def}  // reference player used by the curve (data pack to 50, fitted growth above)
  list  (getter)              // live enemies (same array every call; do not mutate)
  count (getter), boss (getter: live boss or null), inCombat (getter: number of aggro'd enemies)
  aggro(e)                    // force aggro
  headPos(e, out?) -> [x,y,z] // top-of-head anchor for health bars
  render                      // renderer state {ok, inst, drawn, ...} (read-only)
  benchBuild(n) -> {ms, inst, drawn, shadows}
}
XX.debug.spawn(type, n=1, {lv, elite, dist=6, passive, spread, yaw, arenaR}) -> enemy[]   // in front of the player
XX.debug.clearEnemies()
XX.debug.spawner(on) -> bool          // ambient spawner on/off
XX.debug.enemies() -> [{id,type,name,lv,hp,hpMax,state,aggro,x,z,zone,dist,elite,phase}]
XX.debug.enemyTable() -> stat table per level (ref player, mob, base)
```

Enemy object fields other modules may read: `id, type, name, title, lv, elite, boss, element, x, y, z, yaw, r, h, air, hp, hpMax, atk, def, mdef, alive, state ('idle'|'wander'|'chase'|'windup'|'strike'|'recover'|'phase'|'return'|'dead'), aggro, phase (boss 1..3), zone, homeX, homeZ, dist (to player), statuses (owned by combat)`.
The combat contract is honoured: `e.def` is a number, `cc/frozen/rooted/silenced/slowMul/atkMul/blind/kvx/kvz` set by combat are respected, `e.onHit(dealt, info)` and `e.onDeath(o)` are implemented here. Enemies are pushed into `XX.enemies` and exposed through an `XX.targets` provider.

Events emitted: `enemySpawn(e)`, `enemyAggro(e)`, `bossStart(e)`, `bossPhase(e, phase)`, `bossEnd(e, killed:boolean)`.
Events consumed: `respawn`, `playerDead` (all aggro'd enemies leash home and heal).
Registered: tick `enemiesTick`, draw `enemiesDraw`, drawFxLate `enemiesGhosts`, onReady `enemiesInit`.

Rewards on death (granted here, combat does not): `XX.combat.gainExp(exp x level-difference factor)`, `XX.combat.addStones(n)`, float texts `修為 +n` / `靈石 +n`. Boss: exp x40, banner, summons removed.

## AI summary

Idle/wander around home -> aggro on proximity (per-type radius), on being hit, or pack assist within `assistR` -> chase (melee) or keep-distance band (casters) -> wind-up with ground telegraph via `XX.fx.telegraph` (cone / circle / line shapes match the hit shape) -> strike through `XX.combat.enemyStrike`/`damagePlayer` -> recover. Leash: > `leash` m from home or > `giveUp` m from the player -> return, healing `resetHeal`/s to full. Stun/freeze cancel wind-ups; silence blocks `cast` attacks; root stops movement; a single hit >= `staggerPct` of hpMax interrupts a normal mob's wind-up (elite/boss have super armour). LOD: AI runs every 3rd frame beyond `lodMid`, every 8th beyond `lodFar`; nothing is simulated beyond `activeRange` except despawn checks.

Boss: waits in front of the altar on the approach-road side, engages inside the arena, clamps to the arena radius, phase changes at 66 % and 33 % (1.6 s invulnerable roar, banners 劍意甦醒 / 萬劍歸宗, faster cooldowns, dash chains, summons up to 3 劍傀), resets to phase 1 / full hp when the player leaves or dies, respawns after `respawnBoss` s.

## Tuning (`XX.enemySys.tune`)

| knob | value | meaning |
|---|---|---|
| `maxActive` | 40 | global live cap |
| `activeRange` / `despawnDist` / `minSpawnDist` | 80 / 150 / 26 m | spawn only in zones near the player, never closer than 26 m |
| `respawn`, `respawnElite`, `respawnBoss` | 32 / 90 / 240 s | per-kill respawn timers (x0.8..1.2) |
| `spawnEvery`, `eliteChance` | 1.6 s, 0.06 | top-up interval, random elite variant chance |
| `hpA, hpB, hpC` | 190, 27, 1.6 | base hp = A + B·lv + C·lv² (x type `hp`) |
| `hitPct` | 0.065 | base hit = 6.5 % of the reference player's hp at that level (before attack `mult`, after defence) |
| `eliteHp`, `eliteAtk`, `eliteScale` | 4, 1.3, 1.25 | elite multipliers |
| `expDiv(lv)` | 6 + 1.6·lv | kills per level; exp = expToNext(lv) / expDiv |
| `expElite`, `expBoss`, `stonesElite`, `stonesBoss` | 4, 40, 5, 60 | reward multipliers |
| `leash`, `giveUp`, `resetHeal` | 30 m, 34 m, 0.35/s | reset behaviour |
| `assistR` | 11 m | pack assist radius |
| `lodMid`, `lodFar`, `drawDist` | 32, 64, 120 m | AI / draw LOD |
| `dieT`, `spawnT` | 1.35 s, 0.7 s | dissolve durations. A type may set its own `dieT` (length of its death, 0..1 of it is `A.die`) and `dieDis` (share after which it dissolves, default .32) |
| `staggerPct` | 0.10 | interrupt threshold |
| `spawner` | true | ambient spawner switch |

Measured with the final values (60 %-strength build, 赤楓狼 as reference mob):

| lv | player hp | mob hp | mob atk | actions to kill | one hit, % of player hp | exp / expToNext |
|---|---|---|---|---|---|---|
| 1 | 468 | 219 | 34 | 3.6 | 5.9 | 16 / 120 |
| 5 | 922 | 365 | 61 | 3.7 | 5.0 | 128 / 1792 |
| 10 | 2224 | 620 | 171 | 3.4 | 4.9 | 261 / 5744 |
| 15 | 4273 | 955 | 408 | 3.6 | 4.9 | 378 / 11350 |
| 20 | 6573 | 1370 | 722 | 3.9 | 4.8 | 484 / 18404 |

Boss at lv 20: hp 35 620, atk 722. A player standing still (hp 7992) takes about 13 700 damage per minute.

## Rendering

**Two paths.** All creatures (wolves, fox, boar, hare, toads, deer, birds, tiger, serpent, spiders, treant, bamboo spirit, golem, bronze guard, puppets, leaf / ice / sword wisps, 殘劍靈尊) are drawn by the creature kit — skinned bodies with fur, scales, bark, stone, timber or armour, IK gaits and real shadows; [`mobkit.md`](mobkit.md) lists every model and those still to be replaced. Everything below describes the old primitive path, still used by the remaining models and by attack effects. Kit models without an old counterpart are drawn as `mShade` (a plain dark shape) for the moments until their body is built. `buildInstances` decides per creature (`kd`: 0 old, 1 kit body still building, 2 kit) and passes flash, dissolve, freeze, rank rim and affix colours on in `KF`.

Procedural models from 7 instanced primitives (sphere, box, cone, cylinder, blade, crystal, drop), one instanced draw per primitive: soft ramp + rim (the inverted-hull ink outline pass is removed), scene fog, hit flash, elite/boss emissive glow, spawn/death dissolve with motes, blob shadows. Hovering spirits and the boss are drawn translucent in `drawFxLate` with a scene-depth test. 40 enemies = about 1400 instances; instance build costs 0.64 ms (software renderer host).

## Verified

- Build + load + per-frame: no errors in any run (`XX.debug.errors()` empty).
- Screenshot of every type, reviewed against the references (toon look, outlines, shadows, lock-on plate reading name/level/hp).
- Player dies to enemies: two lv1 青狐 kill an idle lv1 player in 18.5 s; they then return home and heal to full; respawn lands in a safe zone.
- Player kills enemy: `enemyKilled` fires, exp and stones awarded, body dissolves and is removed, respawn timer queued.
- Boss: spawner places it, phases fire at 65 % / 33 %, all six attacks used, at most 3 summons, death -> `bossEnd(true)` and summons removed; leaving the arena resets it (phase 1, 100 % hp, 0 summons).
- CC: freeze and root stop movement, knockback displaces.
- Spawner: every hostile zone populates within its level band, 0 enemies in safe zones, nothing spawned closer than 19 m to the player in the samples.
- Performance: 40 aggro'd enemies add about 0.27 ms per logic step (0.415 vs 0.145 ms); render build 0.64 ms.

## Known gaps

- No real-GPU frame-rate measurement (test host is a ~1 fps software renderer); only CPU costs were measured.
- Hovering enemies and the boss use terrain height only; the boss can clip the altar dais / stone sword at the arena centre.
- Enemy projectiles, dashes and leaps ignore obstacles (no line-of-sight test).
- No health bars or status icons are drawn by this module (HUD's job). `XX.ui.floatText` is still a stub, so reward texts are not visible yet.
- 守墓石傀's lobbed rock is a visual particle only; the damage comes from the telegraphed circle.
- Enemies are drawn in the water reflection pass only when one is near water.
- `enemies_coldpool_serpent_breath.png` shows the breath cone but the 寒潭蛟 itself is small/occluded on the stairs; the pounce telegraph was never caught in a pack screenshot (cone/line/circle telegraphs were confirmed in other shots).
- Elite chance, zone mixes and the boss damage budget were tuned by simulation, not by play-testing.

## Requests to other modules

- hud: health bars from `XX.enemies` (`XX.enemySys.headPos(e)`, `hp, hpMax, name, lv, elite, boss, statuses`); boss bar driven by `bossStart` / `bossPhase` / `bossEnd`; implement `XX.ui.floatText` and `XX.ui.banner`.
- arch: expose a ground/height function for the altar dais (or mark the centre obstacle) so the boss can avoid it.
- combat: nothing blocking. A line-of-sight helper for projectiles would be welcome.

## [XX route] 青冥林 (lane L) — see docs/modules/route.md §8 / §13.5
- Types `huilang` 灰狼 (pack 3, bleed pounce, howl), `yezhu` 山豬 (charge line 9 m), `mozhu` 墨蛛 (web root, poison, keep
  range), `gumu` 古木精 (sa 1, vines ×3, regen in sunlit clearings), boss `shanjun` 白額山君 (den, phases [.5], pack summon
  of 2 灰狼, respawn 300 s). New shape `vines`. Models greywolf / boar / spider / treant / tiger / human.
- Per-zone bosses: `BOSSES[zoneId]` (`XX.enemySys.bosses`), `zonePop.boss / bossAt:'centre' / bossRespawn`.
- Forest tuning `pop.tune` (leash 26, giveUp 30, respawn 45, minSpawnDist 22); night (tod < 5.5 or > 19.5): +1 lv,
  aggro × 1.3, elite .1, `{night:true}` mix entries; aggro cap 8 (`tune.aggroCap`); spawns never on the stair face.
- External figures: `XX.enemySys.figures` (array) + `XX.enemySys.figure(o)` — any object `{T:{model}, x,y,z,yaw, look,
  pose, state, cur, stT…}` pushed there is drawn with the enemy primitives (rivals, plaza people). `look` tokens parsed by
  `parseLook` (man/woman/boy, big/stocky/old, colours, headwear, weapon); `pose` guard/bow/kneel/sit/cheer; `glow`.
- `T.inArena` (白額山君): proximity aggro only once the player is inside `arenaR − 1.5` of the arena centre (the den is
  seen and its zone banner shown before the boss engages). Damage still engages it from anywhere.

## Addendum — realms STEP 2 (spec `docs/modules/realms.md` §3.1, §3.6, §15 STEP 2)

- **`yetu` 野兔**: `mundane`, `passive`, fixed 60 hp, `far: 45` (draw distance), model `hare`.
  - Lives only in the `kind:'meadow'` zones `meadowE` / `meadowW` (`ZPOP` caps 7 / 5, respawn 40 s).
  - `canStand` needs the meadow circle + 1.5 m and ground ≥ 0.8 (the east meadow ends at a ravine).
  - `thinkHare`: zig-zag 6–9 m hops away from the player while it is < 5 m or after a hit; calm again after 2 s beyond 7 m.
  - Death pays 修為 `XX.realm.hareXp()` (src `'hare'`), with no 靈石 or exp.
- **`e.yao`**: true for every 70 monster except mundane animals. 60 makes a 凡人's hits on a `yao` deal 0.
- **`zonePop[id].suppress()`**: when it returns true, the spawner skips that zone (85 sets `forestEdge` for RC-4).
- **Gathering nodes** (`gwood` `gbamboo` `gherb` `ore` …), crops, koi and chests are external figures drawn by `77-nodes.js` (docs/modules/nodes.md).
- **`T.far`**: a per-type draw distance. Entities with `far` do not switch the reflection pass on.

> **realms STEP 4**: enemy level is the float hidden power `p` (zone `lv` ranges are P ranges); stats/exp come from `statsOf(type, p, elite)` with `exp = 10·p^1.5 × (boss 12 | elite 2.5)`; `e.rl` holds the realm label shown on nameplates. See `docs/modules/realms.md` §7 and the STEP 4 deviations.


> **realms STEP 5**: no new enemies. Zone labels in README / maps follow realms.md §7.1 (e.g. 寒潭 「先天 13 → 宗師 14」);
> 殘劍靈尊 is P 20 (宗師 39). Kill 修為 is split by the player's 修行方向 and overflows to the other track when one is 圓滿.

## Realms review fixes (2026-12-17)
- 白額山君 `expMul .78` (≈ 2.5 後天 levels at 後天 20 instead of 3.2).
- 野兔 修為 comes from `XX.realm.hareXp()` (4 + ⌊lv/2⌋ × meadow fatigue 16/H above H = 16; H decays with τ = 300 s of play).

## Block figure of people
`MODELS.human` is only an emergency figure. While the refined body is still being baked, `XX.figBridge.pending(e)` is true and nothing is drawn. The block figure appears only when figKit is off or failed on that look, after a minute of waiting (1.5 s beyond 45 m without a place in the bridge's list of 48), or beyond the bridge's distance (88 m, 55 m on 低).

## 青州新獸 (`src/xx/99-qz-beasts.js`)

| key | name | zone (maxOf) | model (fallback) | attacks |
|---|---|---|---|---|
| `qz_ore_ape` | 玄鐵礦猿 | qz_mine (3) | `ape` (tiger) | backhand, groundSlam (kb 7), rockThrow (circle r 2.7; it leaves the hand at the strike and lands `fly` .65 s later, when the circle closes) |
| `qz_mist_crane` | 霧隱鶴 | qz_lake (3) | `crane` (deer) | stab, buffet (slow), dive (`e.lift` up to 3.8 m, line 14 m), mist |
| `qz_ink_centipede` | 百足墨蚣 | qz_bone_cave (3) | `centipede` (spider) | bite (poison x2), spit, burrow, then always erupt (circle r 3) |
| `qz_stele_turtle` | 負碑老龜 | qz_lake (2), elite | `turtle` (toad) | bodySlam, shunt, stelePulse (ring r 7.5, slow), guard |

Zone caps are unchanged. All of it is ordinary `attacks` data, so the owner replicates by attack index and mirrors play the same art; the module derives the rest each tick, for its own creatures and for mirrors:

- `e.lift` (metres), `e.burrow`, `e.mist`, `e.guard` (0..1). **Bodies apply `lift` and `burrow` themselves in the pose.** `e.air` is only used for the borrowed fallback models. `e.airUp` = lift, for the shadow and the HP plate.
- `e.noLock`: left out of the lock-on provider, `pickTarget` and `queryNearest`. Set while the centipede is under (`burrow > .92`) and while a crane is in mist more than 9 m away. An area art still hits a misted crane.
- Under the ground: `invuln`, `statusImmune`, moving mound. Normally 2.5 s; `tune.under` (3 s) is a hard cap whatever the state machine does. If the target is gone, out of reach or dead, it erupts where it is.
- Mist lasts 6 s, thins to .2 while the crane winds up a blow, and tears when a hit lands.
- Guard (3.5 s): `e.takeHit(dmg, o)`, called by `damageEnemy`, gives front x.2, dot x.5, from behind (over 110 degrees off its facing) x1.6 and `breakGuard` (1.9 s stagger). A front hit throws back 15 % of the damage, at most 3.5 % of the player's 氣血, at most every .35 s. The hint 「繞到背後」 shows once per save (`qzBeasts.guardHint`).
- On a mirror, breaking the guard is sent to the owner as a 1 s stun; a stun-immune turtle (highest ranks) keeps its guard on the owner's side.

Hooks in 70, marked `[beasts]`: `attack.when(e)`, `type.extra(e, A, KFX)` (world-space props), `attack.fly`, `type.rankBoost`, `net.canStand`.
Drops (chance per kill; x1.6 for rank 3+ except the turtle): 舊鐵料 .5 and 烏金玄鐵錠 .22 / 霧隱鶴羽 .45 / 劇毒蜈蚣千足囊 .4 / 負碑龜甲 .8. Recipes `alc_25`, `alc_26`, `frg_27`, `frg_28`. 妖核 innates for every `qz_*` type are in 99-yaohe.
API: `XX.qzBeasts { tune, types, drops, behind(e, x, z), breakGuard(e), under(e) }`.

## 青州築基敵手 (`src/xx/99-qz-remnant.js`)

| key | name | zone (maxOf) | model (fallback) | attacks |
|---|---|---|---|---|
| `qz_sword_guard` | 古劍侍 | qz_grotto_sword (4) | `swordguard` (puppet) | thrust, wideCut, swordLight (line 13 m), guard, *counter* |
| `qz_spirit_moth` | 噬靈蛾 | qz_grotto_sword (3), qz_ziyun_foot (4), night only | `moth` (leafwisp) | wingcut, drain, dust (slow), *flit* |
| `qz_blood_soldier` | 血河鬼卒 | qz_blood_altar (4) | `bloodsoldier` (puppet) | chop, rush, bloodMist, *rise* |
| `qz_thunder_stag` | 雷角鹿 | qz_ziyun_foot (5) | `thunderstag` (deer) | gore, charge (+ discharge circle where it stops), antlerRing |
| `qz_silver_ape` | 銀背山魈 | qz_ziyun_foot (1), elite | `ape`, variant `qz_silver_ape` (tiger) | backhand, leap, rockThrow, ringSlam (two rings of six circles, one can stand between them) |
| `qz_thunder_qilin` | 紫霄雷麟 | boss of qz_ziyun_foot, P 33 | `qilin` (tiger) | gore, stomp, charge; phase 2 marks, skyBolt; phase 3 storm; *grounded* |
| `qz_thunder_cub` | 紫霄幼麟 | none: story fight of 〈開飯〉 at qz_blood_altar (scale 1, times about 1.5 from its rank) | `qilin`, variant `qz_thunder_cub` (tiger) | gore, stomp, charge, spark |

*Italic* attacks have `w8 0` and `max -9`: `pickAttack` never takes them, the owner starts them (`N.attack`) when their moment comes. So they reach the other computers like any attack, and mirrors derive every body number from attack progress.

- Body numbers: `e.guard`, `e.lift` (moth 1.2-2 m; `e.airUp` for the plate), `e.revive` (0 heap, 1 standing, `undefined` normal), `e.charge`, `e.phase`, `e.daze` (true while stunned by its own charge or drained of thunder).
- **Guard** 3.2 s: front x.25, poison and burns x.6, from behind (`qzBeasts.behind`) x1.35 and broken; also broken by a heavy hit, one blow of 14 % hpMax or more, or a stun. Three blocked blows call `counter`; poison and burn ticks do not count, a guest's neither (`netmob.hit(..., dot)` sends them apart, 7th field of the `eh` row).
- **Drain**: 4.5 % of the player's 內力 every .5 s for 3 s, one thread per target at a time. Snaps beyond 7 m, on any direct hit (not on poison or burn ticks: `e.hitDot`), or when the target falls.
- **Night**: mix entries carry `{night:true}`. By day idle moths fly off (`flit`: rise, fade, `ES.remove`, no kill); one that is fighting finishes the fight. At nightfall a full zone retires up to 3 idle far-off common monsters until three moths are there (caps unchanged; `ZST[zone].next` names the kind that takes the freed place). The place's own mix in 99-qingzhou (tiger 1, frost spirit .7, ancient sword .4) is kept low against stag 6, ape 1.2, moth 5.
- **Heap**: `e.beforeDeath` (called by `killEnemy` on the owner) turns the first death into `rise`: 3 s as a heap with 10 % hp, status-immune, then up again with 45 %. Not when the last blow was fire, lightning or 佛光, when the kill did not come from a blow (scripts), or for summons. In the heap those three elements do x3. `e.risen` is set on mirrors too and travels as `rs` in the netmob info, so a new owner after a handover does not raise it a second time. `enemyKilled` fires once, on the true death.
- **Stag**: neutral. Within 9.5 m it faces the player and charges up as a warning; `aggro` is 4.6 m. Missing, or running into a wall or tree (`openWay` probes the way and shortens the telegraph), stuns it 2.2 s. A mild slope only ends the run; a rock face (more than 1 m up within .8 m, or 1.9 m within 1.6 m) stuns. `charge` is chosen only with 4 m of open way (`runWay`).
- **Boss**: `phases: [.7, .35]`. Marks: ring, cross or marching line, chosen from the aimed point, so every computer draws the same figure. `skyBolt` follows its victim, locks, and falls 1.1 s later; with a copper pillar within 5 m of the victim it goes there instead, harms nobody and grounds the boss (3.2 s, damage taken x1.3; that pillar rests 16 s). `storm`: four waves of three 60 degree sectors, the wheel turns 30 degrees each time, warning 1.25 s; then a long recovery with x1.3 damage. Damage from more than 1.5 m outside the arena (`TU.outR`) is x.25, so no ring exists where the boss can be hit but not hit back. Numbers: hp 25, atk 2.6; in 24 simulated fights at P 30 to 32 the player won 19, median about two minutes. Pillars come from `zone.arena.pillars` or `zone.pillars` (`{x,z}` or `[x,z]`), else four are placed 3 m inside the rim and drawn here.
- Defeat is a yield: `bannerEnd`, a toast, and it lies down slowly (about 5 s) and fades after 6 (`dieT` 8, `dieDis` .78). For the game it is an ordinary boss kill. Respawn `ES.tune.respawnQilin` 420 s.
- `settleZones()` runs at load and again when the world is ready; it creates `zonePop.qz_ziyun_foot` only when that zone exists.

Hooks marked `[remnant]`: 70 `attack.lay(e, base, foe, strikes)` (push extra strikes; they are cancelled with the attack), `T.phases` with two thresholds, `T.phaseEl` (such a boss keeps its own rim colour in the last phase, no red), one `phaseBanner` pair per phase, `zonePop.bossP`; 60 `e.beforeDeath(o)` (and `tickStatusList` stops when a tick wiped the list). `spawnGroup` cuts a pack to what `zonePop.maxOf` still allows. 99-qz-beasts exports `rock` (the ape's boulder).
Drops: 古劍殘片 .4 / 噬靈鱗粉 .45 / 血河令 .38 / 雷紋鹿角 .4 / 青竹靈玉礦 .5 and 雷擊千年桃木心 .35 / the boss: 紫霄麟甲 always, 雷紋鹿角 .6, 紫霄神雷精魄 .35, one of `tr_10` `tr_12`, and .35 for one of `mj_moonice` `mj_corefire`. Recipes `alc_27`, `alc_28` (pill_07 without the two secret-realm herbs), `frg_29`, `frg_30`. Pictures in 86-f, 妖核 innates in 99-yaohe.
API: `XX.qzRemnant { tune, types, drops, pillars(e), breakGuard(e), isHeap(e), night(), zones() }`.

## [dense] How many, how fast: `src/xx/70-z-dense.js`

One rule for every monster area, also those added later: it applies to any zone with `zonePop[id].cap > 0`. Nothing has to be registered.

| while a player is inside or within 25 m | value (`XX.dense.tune`) |
|---|---|
| places | cap × 1.8 (low quality, phone, automatic quality step ≥ 3: × 1.35), at least 9 (8) |
| return | a quarter of the old time, 10–20 s |
| round the player | every .5 s; fewer than 7 / 7 / 6 / 5 (ultra / high / med / low) within 36 m → a group appears 20–40 m away, out of view (in view only from 30 m). Area full: an idle monster more than 48 m away that nobody sees is taken back; if there is none, up to 4 (low: 1) over the cap |
| all together | 54 high, 44 med, 32 low, 30 phone; 40 near the demon citadel (`mz_*`, `guard(id)`) |
| elites | not more than before: each elite that falls starts its old return time, and until that is over the area is refilled with ranks 0–2 |
| fairness | at most 3 monsters of an area wind up or strike at the same player at once (`turn`; 2 when more than 4 stand round the player); `aggroCap` 8 now also holds for pack assistance; no group appears during 4 s after a respawn or leaving a room (2.5 s after a teleport), while meditating, hidden, in a safe place, or with 5 already in the fight |
| extra monsters | stones × .6, 40 % drop no equipment or cores |

Not touched: hare meadows, bosses and their timing, `cap: 0` zones (the citadel posts its own guards), zones held empty by a quest (`pop.suppress`), mortals, players more than 4 levels (P) too weak.
Per zone: `zonePop[id].dense = false` or `{more, lite, back, near, turn, ring: [min, max], seenD, gap}`. `pop.power(p, type)` sets the level of each spawn, `pop.maxRank` limits ranks.
Online: only the host of a zone spawns (93-netmob unchanged); it looks round up to three players in the zone.
API `XX.dense {on, tune, limit, cap(zone, pop), count(), guard(id), info()}`. `XX.dense.on = false` = the old behaviour.

Measured with the real spawner (`tools/test-spawn.mjs --measure 1` on the old and the new build, low quality, one dummy that walks 6.5 m/s and needs 2.4 s per monster):

| area | alive within 40 m, average (fewest): before → after | kills per minute | seconds of 90 with nothing to fight |
|---|---|---|---|
| 林口 | 1.4 (0) → 6.3 (4) | 5.3 → 14.7 | 31 → 0 |
| 青冥林 | 3.5 (0) → 7 (4) | 12 → 14.7 | 0 → 0 |
| 古林深處 | 2.8 (0) → 7.8 (4) | 4.7 → 12.7 | 20.7 → 0 |
| 靈竹林 | 2.8 (0) → 6 (4) | 9.3 → 12 | 0 → 0 |
| 碧玉湖 | 1.5 (0) → 5.6 (2) | 4 → 13.3 | 32.8 → 0 |
| 落霞楓谷 | 0.7 (0) → 5.5 (3) | 4 → 17.3 | 53.4 → 0 |
| 寒潭 | 1.8 (0) → 5.8 (3) | 6.7 → 14.7 | 33.3 → 0 |
| 劍冢古道 | 1.8 (0) → 5 (3) | 4.7 → 13.3 | 4.7 → 0 |
| qz_forest | 2 (0) → 5.9 (4) | 5.3 → 15.3 | 42.8 → 0 |
| qz_mine | 1.8 (0) → 6 (4) | 4 → 12.7 | 60.2 → 0 |
| qz_danxia | 0.5 (0) → 5 (1) | 1.3 → 12.7 | 62 → 0 |
| qz_beast_valley | 1.1 (0) → 5.2 (3) | 5.3 → 15.3 | 31.5 → 0 |
| all twelve | 1.8 → 5.9 | 5.5 → 14.1 | |

Ten monsters killed at once: five are back within 40 m after 3 / 4.5 / 1.5 s (青冥林 / 靈竹林 / qz_forest); before, not within 40 s.

## [pest] Mutated field pests: `99-s-pest-1-kinds.js`, `99-s-pest-2-infest.js`, bodies `75-p-mob-pest-*.js`

| type | name | fights |
|---|---|---|
| `fd_huang` | 銅翅稻蝗 | packs of 3–4; crouches with lifted wing cases (.75 s), then leaps 6 m; snip |
| `fd_e` | 蝕月螟蛾 | hovers 1.2 m, keeps 5–8.5 m away; slow dust shot, dust circle when approached |
| `fd_que` | 赤目禾雀 | pecks on the ground until it is roused; climbs to 3 m (.95 s), dives along a 7.5 m line |
| `fd_shu` | 掘根田鼠 | digs in, mound runs to the target (never more than 2 s below), circle r 1.7 for .85 s, comes up |
| `fd_zhu` | 裂畦泥豬 | charge line 9 m (1.05 s), mud slam circle r 2.9, slow; at most 2 |

Extra state on the entity: `lift`, `burrow`, `arrive` (1 → 0: flies down, hops or digs itself out instead of appearing), `fleeT`, `noJoin` (does not answer a call for help).

Areas (`XX.pest.areas`): `f_sect` 雲夢靈藥園, `f_qzp` 青州平疇, `f_qzt` 雲階梯田. Points come from `XX.fields.spawnPts(field)`; feet stand on `XX.fields.ground`. Without that file stand-in outlines are used. Another area:

```js
XX.pest.addArea({ id, name, spots: () => [[x, z], …], x, z, r, lv: [a, b], cap, wave: [high, low], total, back, mix: [[type, weight, {night, minP}]], maxOf, gift: { stones, items: [[id, n]] }, thanks });
```

`f_sect` is entered early, so: nothing before joining or as a mortal, level = the player's − .6 (1–9), damage × .68 (`atk`), no 泥豬 below P 4 (`{from: 4}` in `mix`), ranks 0–2, notices at 5 m, at most 2 strike and about 3 chase, leash 16 m.
除害: 20 s after a player arrives, then 150–240 s after the last one; three waves, 12 / 18 / 22 kills. At the count the rest flee and everyone with 2 kills is paid (three times a day in full, later 30 % and no items). Left alone it ends by itself. While it lasts the ink map shows a red mark 蟲害・<area> (the corner map too, until the player is inside). On terrace risers the body jumps the step (`stepY`) instead of snapping. `start(id)`, `stop(id)`, `state(id)`; events `pestStart(id)`, `pestEnd(id, done)`; save key `fieldPest`.
Online: the zone host counts and sends `['fp', area, phase, n, total]` inside `en.v` (old clients skip it).

Test: `node tools/test-spawn.mjs [--parts areas,refill,rules,pest]`.
