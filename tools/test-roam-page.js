// test-cam.mjs --roam 用。像手把玩家那樣亂跑：衝刺、鏡頭不停地轉、閃避、跳、偶爾御劍，每一幀記帳。需要 CT 與 WALLS（test-walls-page.js）。
//   dead 死  lock 不能動的幀  stuck 推 6 秒走不出 0.7 m  pass / floor 胸口穿過牆 / 樓板  resc 真的出不去而被救  falseResc 走得出去卻被救
//   wall inside blind nearcut rock under close 同 test-cam  longBad 鏡頭連續 0.5 秒以上看不好  faded 主角淡到看不見的幀  longFade 連續 2 秒以上
//   pump 1.5 秒內鏡頭遠近來回三次以上  jump 一幀跳超過 1 m（扣掉轉動與走動）
window.ROAM = (() => {
  const P = S.player, cam = S.cam, SOL = XX.solid, C = XX.cam.state;
  let last = null, hit = null; XX.on('playerHit', (n, q) => { hit = [n, q && q.element, q && q.from && (q.from.name || q.from.type || [q.from.x, q.from.z])]; }); XX.on('rescue', (why, p) => { last = { why, p }; });
  function run(id, seeds, o) {
    CT.seed(o.seed || 5); const FD = {}, R = CT.rnd, dt0 = o.dt || 1 / 40, n = Math.round((o.sec || 120) / dt0), D = { n: 0, dead: 0, lock: 0, stuck: 0, pass: 0, floor: 0, resc: 0, falseResc: 0, chk: 0, wall: 0, inside: 0, blind: 0, nearcut: 0, rock: 0, under: 0, close: 0, longBad: 0, faded: 0, longFade: 0, pump: 0, jump: 0, dist: 0 }, ev = [];
    if (XX.enemySys && XX.enemySys.cfg) XX.enemySys.cfg.spawner = false; XX.debug.clearEnemies && XX.debug.clearEnemies();
    const rd = v => +v.toFixed(2), at = () => [P.x, P.y, P.z, cam.yaw, cam.pitch, cam.dist].map(rd), note = (k, x) => { D[k]++; if (ev.length < 400) ev.push({ k, id, at: at(), x }); };
    const go = () => { const s = seeds[Math.floor(R() * seeds.length)]; XX.teleport(s[0], s[1], R() * 6, s[2]); if (s[2] != null && Math.abs(P.y - s[2]) < 3) P.y = s[2]; P.vx = P.vz = P.vy = 0; P.fly = false; cam.pitch = -.16; cam.dist = [3.2, 6.2, 6.2, 9][Math.floor(R() * 4)]; XX.cam.snap(); };
    go(); let tx = P.x, tz = P.z, tT = 0, lookT = 0, look = 0, pitV = 0, runT = 0, sp = 1, sway = 0, lx = P.x, lz = P.z, ly = P.y, bx = P.x, bz = P.z, by = P.y, still = 0, esc = -1, bad = 0, badS = 0, fade = 0, hist = [], cp = null, resT = 9, jT = 0, up = 0, sT = 0; const st0 = SOL.stats.rescues | 0;
    XX.debug.step(1, 1 / 60); last = null; let px = P.x, py = P.y, pz = P.z; const ox = P.x, oz = P.z;
    for (let i = 0; i < n; i++) {
      const dt = dt0 * (o.jit ? .6 + R() * 1.4 : 1);
      if ((tT -= dt) < 0 || Math.hypot(tx - P.x, tz - P.z) < 1.5) { tT = 4 + R() * 9; const s = seeds[Math.floor(R() * seeds.length)], a = R() * 6.3, r = R() * (o.r || 30); tx = s[0] + Math.sin(a) * r; tz = s[1] + Math.cos(a) * r; }
      if ((lookT -= dt) < 0) { lookT = .25 + R() * 1.1; look = R() < .35 ? 0 : (R() - .5) * 6.2 * (R() < .5 ? 1 : .5); pitV = R() < .5 ? 0 : (R() - .5) * 1.6; }
      cam.yaw += look * dt; cam.pitch = Math.max(-1, Math.min(.35, cam.pitch + pitV * dt)); if (R() < dt * .05) cam.dist = 3 + R() * 7;
      if ((runT -= dt) < 0) { runT = 1 + R() * 3; sp = R() < .75 ? 1 : R() < .5 ? .6 : 0; sway = (R() - .5) * 1.2; }
      let a = Math.atan2(tx - P.x, tz - P.z) + sway; if (esc >= 0) { a = esc; sp = 1; }
      const f = a - cam.yaw; VPAD.act = sp > 0; VPAD.mx = -Math.sin(f) * sp; VPAD.mz = Math.cos(f) * sp; VPAD.m = sp;
      if (R() < dt * .35) S.act.dodge = true; if ((jT -= dt) < 0) { S.keys.delete('Space'); if (R() < dt * .3) { S.act.jump = true; jT = .3; } }
      if (o.fly) { if (!P.fly && !P.air && R() < dt * .12) { P.fly = true;  P.vy = 1; P.flyT = 1; up = .4 + R() * 1.6; } if (P.fly) { if ((up -= dt) > 0) S.keys.add('Space'); else { S.keys.delete('Space'); if (up < -2.5 - R() * 4) S.keys.add('KeyX'); if (up < -12) { P.fly = false; P.air = true; } } } else S.keys.delete('KeyX'); }
      XX.debug.step(1, dt); if (XX.player) { XX.player.hp = XX.player.hpMax; XX.player.mp = XX.player.mpMax; if (!o.mortal) XX.player.invuln = 1; }
      if (XX.player.dead) { note('dead', hit); XX.combat.respawn(); go(); px = P.x; py = P.y; pz = P.z; cp = null; continue; } if (!XX.canMove()) { D.lock++; if (D.lock > 200 && D.lock % 200 === 1) { ev.push({ k: 'lock', id, at: at(), x: XX.state + ' ' + (XX.ui.openName || '') }); try { XX.ui.closeAll && XX.ui.closeAll(); } catch (e) { } XX.setState('play'); } still = 0; } D.n++; resT += dt;
      // 救援：上一幀的位置真的出不去嗎
      if (last) { const e = WALLS.escape(px, pz, py); D.resc++; if (e.out) note('falseResc', { why: last.why, still: rd(still), p: [px, py, pz].map(rd), n: e.n }); else if (ev.length < 400) ev.push({ k: 'resc', id, at: at(), x: { why: last.why, still: rd(still), p: [px, py, pz].map(rd) } }); last = null; resT = 0; px = P.x; py = P.y; pz = P.z; cp = null; hist.length = 0; still = 0; esc = -1; bx = P.x; bz = P.z; by = P.y; continue; }
      if (Math.hypot(P.x - px, P.z - pz) < 6) { const c = WALLS.pass(px, py + 1, pz, P.x, P.y + 1, P.z); if (c) note(c.ny > .7 ? 'floor' : 'pass', { p: [c.x, c.y, c.z].map(rd), fly: P.fly, ny: rd(c.ny), from: [px, py, pz].map(rd) }); } px = P.x; py = P.y; pz = P.z;
      // 卡住：一直推，5 秒走不出 0.7 m（1.5 秒後改成八方亂試並且跳）
      if (Math.hypot(P.x - bx, P.z - bz) > .7 || Math.abs(P.y - by) > .8) { bx = P.x; bz = P.z; by = P.y; still = 0; esc = -1; } else if (sp > 0) { still += dt; if (still > 1.2) { if ((sT -= dt) < 0) { esc = R() * 6.28; sT = .5; if (R() < .4) S.act.jump = true; } } if (still > 6) { note('stuck', { out: WALLS.escape(P.x, P.z, P.y).out }); still = 0; esc = -1; go(); px = P.x; py = P.y; pz = P.z; bx = px; bz = pz; cp = null; continue; } }
      // 鏡頭
      const c = cam.pos, d = Math.hypot(c[0] - P.x, c[1] - P.y - 1.42, c[2] - P.z); D.dist += d;
      if (cp) { const j = Math.hypot(c[0] - cp[0], c[1] - cp[1], c[2] - cp[2]), ex = Math.abs(look) * dt * d + Math.abs(pitV) * dt * d + Math.hypot(P.vx, P.vz, P.vy) * dt; if (j > ex + 1) note('jump', { j: rd(j), d: rd(d) }); } cp = [c[0], c[1], c[2]];
      hist.push(C.dist); if (hist.length > 60) hist.shift(); if (hist.length === 60) { let dir = 0, e = hist[0], turns = 0; for (const v of hist) { if (dir >= 0 && v > e || dir <= 0 && v < e) { if (!dir && Math.abs(v - hist[0]) > .9) dir = Math.sign(v - hist[0]); if (dir) e = v; } else if (dir && Math.abs(v - e) > .9) { turns++; dir = -dir; e = v; } } if (turns >= 3) { note('pump', { h: hist.filter((v, i) => i % 6 === 0).map(rd) }); hist.length = 0; } }
      const nr = HERO.near == null ? 1 : HERO.near; if (nr < .35 || d < .6) { D.faded++; { const k = Math.round(P.x) + ',' + rd(P.y).toFixed(1) + ',' + Math.round(P.z) + (P.swim ? 'S' : P.air ? 'A' : '') ; FD[k] = (FD[k] || 0) + 1; } fade += dt; if (fade > 2 && fade - dt <= 2) note('longFade', { d: rd(d) }); } else fade = 0;
      if (i % 3 === 0) { const q = CT.check(); D.chk++; for (const k in CT.C) if (q[k]) D[k]++; if (q.rock && D.rock % 6 === 1) ev.push({ k: 'rock', id, at: at(), x: { d: rd(q.d), c: [...c].map(rd), air: XX.cliff && XX.cliff.air ? rd(XX.cliff.air(c[0], c[1], c[2])) : 9, h: rd(hAt(c[0], c[2])) } }); if (q.wall || q.inside || q.blind || q.nearcut) { bad += dt * 3; if (bad > .5 && !badS) { badS = 1; note('longBad', { ...q, d: rd(q.d) }); } } else { bad = 0; badS = 0; } }
      if (Math.hypot(P.x - ox, P.z - oz) > (o.R || 120) || (o.y0 != null && P.y < o.y0)) { go(); px = P.x; py = P.y; pz = P.z; bx = px; bz = pz; cp = null; hist.length = 0; }
    }
    S.keys.clear(); VPAD.act = false; VPAD.m = VPAD.mx = VPAD.mz = 0; S.act.jump = S.act.dodge = false; D.dist = rd(D.dist / D.n); D.sec = rd(n * dt0); if (!o.nochk) { D.falseResc = 0; for (const e of ev) if (e.k === 'resc' || e.k === 'falseResc') { e.x.real = really(...e.x.p); e.k = e.x.real.out ? 'falseResc' : 'resc'; if (e.x.real.out) D.falseResc++; } } return { D, ev, fd: Object.entries(FD).sort((a, b) => b[1] - a[1]).slice(0, 25) };
  }
  // 真的出不去嗎：關掉救援，用引擎走（八方、跳），由同一點試很多次。回傳 out = 走到露天而且離開 2.5 m
  function really(x, y, z, yaws) { SOL.noRescue = true; let best = 0, out = false; const K = S.keys; try { for (let k = 0; k < (yaws || 16) && !out; k++) { WALLS.put({ x, y, z, yaw: 0 }); P.air = false; let a = k * Math.PI / 4; XX.player.invuln = 9; for (let i = 0; i < 240; i++) { if (i % 60 === 59) a += k < 8 ? .8 : -1.1; S.cam.yaw = a; K.add('KeyW'); if (k >= 4 && i % 50 === 10) S.act.jump = true; XX.debug.step(1, 1 / 60); const d = Math.hypot(P.x - x, P.z - z); if (d > best) best = d; if (d > 2.5 && WALLS.sky(P.x, P.y + 1, P.z) || d > 14) { out = true; break; } } } } finally { SOL.noRescue = false; K.clear(); } return { out, best: +best.toFixed(2) }; }
  return { run, really };
})();
// 起點：由種子沿走得到的格子擴散，一半取有頂的地方；洞窟只取深處
ROAM.seeds = (id, a) => {
  let s = a.seeds; if (a.spot) { XX.qingming.go(a.spot); XX.debug.step(3, 1 / 30); const q = XX.qingming.spot(a.spot); s = (a.off || [[0, 0]]).map(o => [q.x + o[0], q.z + o[1], q.y + .3]); }
  if (a.realm) { const q = CTREALM[a.realm]; s = [[q[0], q[2] - 8, q[1]]]; }
  CT.seed(7); XX.teleport(s[0][0], s[0][1], 0, s[0][2]); XX.debug.step(3, 1 / 30); let p = CT.flood(s, a.realm ? 26 : a.r || 40, 6000);
  if (a.cave) { const d = p.filter(e => CT.ray(e[0], e[1] + 1.4, e[2], 0, 1, 0, 9) < 9); if (d.length > 40) p = d; }
  const c = p.filter(e => CT.ray(e[0], e[1] + 1.5, e[2], 0, 1, 0, 8) < 8), L = []; for (let i = 0; i < 160 && p.length; i++) { const q = i % 2 && c.length ? c : p, e = q[Math.floor(CT.rnd() * q.length)]; L.push([e[0], e[2], e[1]]); } return L;
};
// 塔與祕境沒有開局時會把人請出去：測試時停掉
ROAM.hold = () => { for (const n of ['mijingTick', 'towerTick']) { const i = XX.tick.findIndex(f => f.name === n || (f.fn && f.fn.name === n)); if (i >= 0) XX.tick.splice(i, 1); } };
