// src/xx/51-hero-acts.js — 主角動作對照表：遊戲狀態 → 漣月的動作片段。做動作的人只需要改這個檔案（和 src/lianyue/anim/）。
//
// 欄位
//   clip   片段名稱（CLIPS 裡的名字）。持械版本會自動挑：'idle' 在握劍時就是 'sword_idle'
//   move   1..3：用目前兵器的第幾式（MOVES[類別][n-1]）；沒有自己的招式時用舞袖 'attack1'..'attack3'
//   loop   循環（走路、飛行、打坐…）；沒有就是單次動作
//   t0     從片段第幾秒開始（略過起手）            speed  播放倍率（呼叫端給的 rate 再乘上去）
//   end    播到第幾秒就算演完（其後交還給走跑待機）   freeze 播到第幾秒停住，直到換動作（蓄力、倒地）
//   hitAt  這一擊要在按下後幾秒命中：自動算出 t0，讓片段的 attack:hit 準時落在那一刻
//   out    命中之後的播放倍率（收招可以慢一點）
//   layer  奔跑、騰空、飛行時改用「只動上半身」：'同名' 直接疊上，或寫另一個項目的名稱；沒有這欄就整個身體一起演
//   fly    御劍飛行時（兵器在腳下、雙手空著）改用哪個項目，一律只動上半身
//   grip   出這一招之前兵器要在手上     free 走路就能打斷（不佔住身體）
//   sheathe 演這個動作時兵器收在背後
const XX = window.XX; if (!XX) return;
XX.heroActs = {
  // ---- 循環：由移動狀態決定 ----
  idle:     { clip: 'idle', loop: 1 },
  walk:     { clip: 'walk', loop: 1 },                                   // 低於 walkMax 時
  run:      { clip: 'run', loop: 1 },
  wade:     { clip: 'wade', loop: 1 },                                   // 淺水（深過腳踝、還不能游）
  fall:     { clip: 'fall', loop: 1 },
  fly:      { clip: 'swordfly', loop: 1, ride: 1 },                      // 御劍（踏在兵器上）
  meditate: { clip: 'meditate', loop: 1 },
  swimIdle: { clip: 'swim_idle', loop: 1, sheathe: 1 },
  swim:     { clip: 'swim_stroke', loop: 1, sheathe: 1, pace: 2.6 },     // pace：這個速度（公尺／秒）時播放倍率為 1
  ride:     { clip: 'ride_seat', loop: 1, sheathe: 1 },
  raft:     { clip: 'idle', loop: 1 },
  talk:     { clip: 'talk', loop: 1, sheathe: 1 },
  // ---- 單次：移動 ----
  jump:     { clip: 'jump_up', lift: 0 },
  jump2:    { clip: 'air_flip', lift: 0 },
  land:     { clip: 'land', lift: 0, free: 1 },
  landHard: { clip: 'land_heavy', lift: 0 },
  dodge:    { clip: 'dodge', speed: 1.65 },
  dodgeB:   { clip: 'dodge_back', speed: 1.15 },
  dodgeL:   { clip: 'dodge_left', speed: 1.15 },
  dodgeR:   { clip: 'dodge_right', speed: 1.15 },
  stop:     { clip: 'brake', free: 1 },
  // ---- 單次：普通攻擊（連段序號由遊戲給，不用漣月自己的計數） ----
  basic1:   { move: 1, hitAt: .102, speed: 2.4, out: 1.5, layer: 'basic1', fly: 'point' },
  basic2:   { move: 2, hitAt: .102, speed: 2.4, out: 1.5, layer: 'basic2', fly: 'push' },
  basic3:   { move: 3, hitAt: .102, speed: 2.4, out: 1.5, layer: 'thrust', fly: 'flurry' },
  thrust:   { clip: 'dash_thrust', hitAt: .102, speed: 1, out: 1.2, grip: 1, swing: 1 },
  // ---- 單次：招式。選哪一招見下面的 XX.heroPick ----
  atk1:     { move: 1, hitAt: .12, speed: 1.7, layer: 'atk1', fly: 'point' },
  atk2:     { move: 2, hitAt: .12, speed: 1.7, layer: 'atk2', fly: 'push' },
  atk3:     { move: 3, hitAt: .14, speed: 1.8, layer: 'flurry', fly: 'flurry' },
  flurry:   { clip: 'flurry', grip: 1, swing: 1, layer: 'flurry', fly: 'flurry' },
  dash:     { clip: 'dash_thrust', grip: 1, swing: 1, layer: 'dash', fly: 'push' },
  charge:   { clip: 'charge_hold', loop: 1, once: 1, grip: 1, layer: 'charge', fly: 'charge' },        // 蓄力：循環到放招為止
  release:  { clip: 'charge_release', grip: 1, swing: 1, layer: 'release', fly: 'release' },
  point:    { clip: 'cast_point', layer: 'point', fly: 'point' },
  push:     { clip: 'cast_push', layer: 'push', fly: 'push' },
  call:     { clip: 'cast_call', layer: 'call', fly: 'call' },
  slam:     { clip: 'cast_slam', layer: 'push', fly: 'push' },
  buff:     { clip: 'cast_seal', layer: 'buff', fly: 'buff' },
  // ---- 單次：反應 ----
  hurt:     { clip: 'hurt', speed: 1.1 },
  hurtHard: { clip: 'hurt_heavy' },
  knock:    { clip: 'knock_down', next: 'getup' },
  getup:    { clip: 'get_up', next: 'idle' },
  dead:     { clip: 'death', freeze: 1.62, sheathe: 1 },
  rise:     { clip: 'revive', sheathe: 1 },
  // ---- 單次：採集、起居 ----
  gather:   { clip: 'gather', speed: 1.15, free: 1 },
  mine:     { clip: 'chop', speed: 1.25, grip: 1, free: 1 },
  chop:     { clip: 'chop', speed: 1.25, grip: 1, free: 1 },
  fish:     { clip: 'scoop', speed: 1.1, free: 1 },
  triumph:  { clip: 'triumph', free: 1 },                                // 升級、突破
  bow:      { clip: 'bow' }, wave: { clip: 'wave' }, spin: { clip: 'spin' },
  cast:     { clip: 'cast' }                                             // 完整長施法
};
// 招式 → 動作。sk：招式資料；o：{ phase:'start'|'fire', cast 詠唱秒數, big 大招, alt 交替用的序號 }。由 castPose（50-player.js）呼叫
XX.heroPick = function (sk, o) {
  const slot = sk.slot || 'melee', shape = sk.shape || '', many = (sk.hits || 1) >= 3 || /multi|rain|barrage/.test(shape), odd = o.alt & 1;
  if (o.phase === 'start') return 'charge';
  if (slot === 'buff') return 'buff';
  if (o.cast >= .3 || o.big) return 'release';
  if (/dash|leap|charge/.test(shape)) return 'dash';
  const round = /circle|ring|nova|zone|ground/.test(shape);
  if (slot === 'ranged') return round ? 'call' : many ? 'push' : odd ? 'push' : 'point';
  return round ? (many ? 'atk3' : 'slam') : many ? 'flurry' : odd ? 'atk2' : 'atk1';
};
// walkMax 走與跑的分界（公尺／秒）；runTop 超過這個速度出招只動上半身；heavy／floor 擊退多強算重擊／會被擊倒；兵器類別 → 漣月的兵器（之後可以做得更細，見 docs/modules/lianyue.md）
XX.heroTune = { walkMax: 1.9, runTop: 3, heavy: 4, floor: 7, moveMin: .35, combatHold: 6, weapon: { none: 'mujian', sword: 'taisu', sabre: 'yanling', spear: 'qimei', fist: 'jingang' } };
