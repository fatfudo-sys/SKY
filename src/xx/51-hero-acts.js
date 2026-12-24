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
//   fit    'own' 有專屬片段｜'retime' 有片段，只調了速度或裁切｜'near' 暫用最接近的片段
//   want   'near' 的項目想要什麼樣的新動作（給動作作者的訂單）
const XX = window.XX; if (!XX) return;
XX.heroActs = {
  // ---- 循環：由移動狀態決定 ----
  idle:     { clip: 'idle', loop: 1, fit: 'own' },
  walk:     { clip: 'walk', loop: 1, fit: 'own' },                                   // 低於 walkMax 時
  run:      { clip: 'run', loop: 1, fit: 'own' },
  fall:     { clip: 'fall', loop: 1, fit: 'own' },
  fly:      { clip: 'swordfly', loop: 1, ride: 1, fit: 'own' },                      // 御劍（踏在兵器上）
  meditate: { clip: 'meditate', loop: 1, fit: 'own' },
  swimIdle: { clip: 'float', loop: 1, tilt: 1, sheathe: 1, fit: 'near', want: '踩水：直立、雙手撥水，約 2 秒循環' },
  swim:     { clip: 'float', loop: 1, tilt: 1, sheathe: 1, fit: 'near', want: '向前划水（蛙式或自由式），約 1.4 秒循環，速度跟著移動走' },
  ride:     { clip: 'idle', loop: 1, sheathe: 1, fit: 'near', want: '騎馬坐姿循環' },
  raft:     { clip: 'idle', loop: 1, fit: 'near', want: '（選用）撐篙站姿' },
  // ---- 單次：移動 ----
  jump:     { clip: 'jump', t0: .24, speed: 1.15, end: .62, lift: 0, fit: 'near', want: '起跳上升段：離地瞬間就伸展，沒有下蹲，約 0.35 秒' },
  jump2:    { clip: 'spin', t0: .28, speed: 2.6, end: 1.45, fit: 'near', want: '二段跳：空中輕翻或旋身，約 0.45 秒' },
  land:     { clip: 'jump', t0: 1.16, speed: 1.3, end: 1.50, lift: 0, fit: 'near', want: '單獨的落地緩衝，約 0.25 秒，可被走跑打斷' },
  dodge:    { clip: 'dodge', speed: 1.65, fit: 'retime' },
  dodgeB:   { clip: 'dodge', speed: 1.65, fit: 'near', want: '向後閃：面朝前方往後輕躍，0.34 秒' },
  // ---- 單次：普通攻擊（連段序號由遊戲給，不用漣月自己的計數） ----
  basic1:   { move: 1, hitAt: .102, speed: 2.4, out: 1.5, fit: 'retime' },
  basic2:   { move: 2, hitAt: .102, speed: 2.4, out: 1.5, fit: 'retime' },
  basic3:   { move: 3, hitAt: .102, speed: 2.4, out: 1.5, fit: 'retime', want: '（選用）第三式的短版：起手只留 0.1 秒' },
  // ---- 單次：招式。遊戲沿用舊名稱 atk1／atk2／atk3／charge／release ----
  atk1:     { move: 1, hitAt: .12, speed: 1.7, fit: 'retime' },
  atk2:     { move: 2, hitAt: .12, speed: 1.7, fit: 'retime' },
  atk3:     { move: 3, hitAt: .14, speed: 1.8, fit: 'retime', want: '連擊（多段快斬）0.6 秒，給多段命中的招式' },
  charge:   { clip: 'cast', t0: .05, speed: 1.2, freeze: 1.05, fit: 'near', want: '蓄力循環：劍舉起、靈氣聚攏，可停留任意久' },
  release:  { clip: 'cast', t0: 1.12, speed: 1.9, end: 2.15, fit: 'near', want: '短施法四種各 0.45–0.7 秒：劍指前點、雙掌平推、舉天加持、拍地' },
  // ---- 單次：反應 ----
  hurt:     { clip: 'hurt', speed: 1.1, fit: 'own' },
  dead:     { clip: 'bow', t0: .25, speed: .8, freeze: 1.15, fit: 'near', want: '倒下：踉蹌、跪下、伏倒，約 1.2 秒，停在最後一格' },
  // ---- 尚未有人觸發，先登記名稱（XX.playClip('bow') 就會播） ----
  bow:      { clip: 'bow', fit: 'own' },
  wave:     { clip: 'wave', fit: 'own' },
  spin:     { clip: 'spin', fit: 'own' },
  cast:     { clip: 'cast', fit: 'own' },                                            // 完整長施法（大招、突破）
  gather:   { clip: 'bow', t0: .3, speed: 1.6, end: 2.2, fit: 'near', want: '彎腰採藥／拾取，約 0.9 秒' },
  mine:     { move: 1, hitAt: .3, speed: 1, fit: 'near', want: '揮鎬採礦，約 0.9 秒，可連續' },
  talk:     { clip: 'idle', loop: 1, fit: 'near', want: '說話手勢循環' }
};
// 走與跑的分界（公尺／秒）；兵器類別 → 漣月的兵器（之後可以做得更細，見 docs/modules/lianyue.md）
XX.heroTune = { walkMax: 2.4, moveMin: .35, combatHold: 6, weapon: { none: 'mujian', sword: 'taisu', sabre: 'yanling', spear: 'qimei', fist: 'jingang' } };
