// 99-sx-sc-2b-bow.js — 守關的床弩 SC.bow：上弩、瞄準、放箭、藥火箭、離開；其他幾架由守軍操。
//   瞄準記的是「朝哪邊（yaw）、落在多遠（dist）」，不是俯仰角：遠處一度就差十幾公尺，用角度推桿會一下飛太遠。
//   滑鼠：游標指到哪裡就瞄哪裡（不必按住）；鎖住游標、右搖桿、右半邊拖曳：讀鏡頭被推了多少；左搖桿、WASD：直接推。
const XX = window.XX, MD = XX && XX.modi, SC = XX && XX.shouchao, U = SC && SC.guard, H = SC && SC.herd, XG = XX && XX.xiguan; if (!U || !H || !XG) return;
const P = S.player, PL = () => XX.player, { clamp, lerp, sst, hyp } = U.math, sin = Math.sin, cos = Math.cos, PI = Math.PI, rnd = Math.random, on = U.on, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const T = {
  arc: .70, near: 25, far: 118,                    // 左右各四十度；落點離弩多遠
  reload: .9, max: 6, r: 1.6, cd: 11, bigR: 6, bigT: 4,
  fly: [.30, .62], assist: .052, assistD: 15,      // 三度
  crew: [3, 5], crewMax: 2, crewShare: .20, crewBusy: .28
};
const B = SC.bow = { tune: T, list: [], cur: -1, yaw: 0, dist: 55, T: { x: 0, y: 0, z: 0, d: 55 }, reload: 0, big: 0, auto: false, hits: 0, shots: 0, sold: 0, crewOn: true, last: { n: 0 }, man: 0, dev: 'key' };
const N8 = SC.bows, TOP = SC.TOP, PY = 1.16, Q = N8.map((b, i) => ({ i, b, id: b.id, x: b.x, z: b.z, yaw: b.yaw, pit: 0, kick: 0, t: 2 + i * .6, aim: null, at: -99, m: null }));
B.list = Q; SC.look.bowTop = SC.look.bowTop || (() => false);      // 弩身由這裡畫，會轉、會後座
const pivot = q => [q.x, TOP + .04 + PY, q.z], tipOf = q => { const c = cos(q.pit); return [q.x + sin(q.yaw) * c * 3.1, TOP + .04 + PY + .72 - sin(q.pit) * 3.1, q.z + cos(q.yaw) * c * 3.1]; };

// ================= 瞄準：從弩口往外走，碰到谷地就是落點 =================
const vy = U.vy, TG = (q, yaw, dist, o) => {
  const a = pivot(q), sx = sin(yaw), cz = cos(yaw), y0 = a[1] + .6; let d = dist; const y1 = vy(q.x + sx * dist, q.z + cz * dist);
  for (let k = 1; k <= 26; k++) { const e = 8 + (dist - 8) * k / 26, y = lerp(y0, y1, e / dist); if (e < dist && vy(q.x + sx * e, q.z + cz * e) > y + .1) { d = e; break; } }      // 前面的坡擋住了
  o.x = q.x + sx * d; o.z = q.z + cz * d; o.y = vy(o.x, o.z); o.d = d; o.pit = Math.atan2(y0 - o.y, d); return o; };
const lim = q => [q.b.yaw - T.arc, q.b.yaw + T.arc];
// 游標底下是谷裡的哪一點：由投影矩陣反推一條線，沿著線找地
function cursor(q) {
  if (typeof VP === 'undefined' || !VP || !mouse.on) return false; const r = XX.canvasRect(), nx = (mouse.x - r.left) / r.width * 2 - 1, ny = 1 - (mouse.y - r.top) / r.height * 2, M = VP, a = [M[0] - nx * M[3], M[4] - nx * M[7], M[8] - nx * M[11]], b = [M[1] - ny * M[3], M[5] - ny * M[7], M[9] - ny * M[11]];
  let d = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = hyp(...d) || 1, s = d[0] * M[3] + d[1] * M[7] + d[2] * M[11] < 0 ? -1 : 1; d = d.map(v => v / l * s); const L = MD.live, c = S.cam.pos, o = [c[0] - L.x, c[1] - L.y, c[2] - L.z]; let t = 6, hit = 0;
  for (; t < 190; t += 2.5) { const x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t; if (z > -4 && y < vy(x, z)) { let lo = t - 2.5, hi = t; for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (o[1] + d[1] * m < vy(o[0] + d[0] * m, o[2] + d[2] * m)) hi = m; else lo = m; } t = hi; hit = 1; break; } }
  const x = o[0] + d[0] * t - q.x, z = o[2] + d[2] * t - q.z, [y0, y1] = lim(q); B.gy = clamp(Math.atan2(x, z), y0, y1); B.gd = hit ? clamp(hyp(x, z), T.near, T.far) : T.far; return true;
}
const mouse = { x: 0, y: 0, on: false, down: false, t: -9 };
const free = () => !document.pointerLockElement && !(XX.pad && XX.pad.on);
addEventListener('pointermove', e => { if (B.cur < 0 || e.pointerType !== 'mouse' || !e.isTrusted && !B.test) return; if (!free()) { mouse.on = false; return; } if (mouse.on || Math.abs(e.clientX - mouse.x) + Math.abs(e.clientY - mouse.y) > 3) { mouse.on = true; mouse.t = XX.time; B.dev = 'mouse'; } mouse.x = e.clientX; mouse.y = e.clientY; }, { capture: true, passive: true });
addEventListener('pointerdown', e => { if (B.cur >= 0 && e.pointerType === 'mouse' && e.button === 0 && e.target === canvas) { mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; if (free()) { mouse.on = true; B.dev = 'mouse'; } hand(); } }, { capture: true, passive: true });
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { mouse.down = false; }, { capture: true, passive: true });
const keyOn = a => { const v = XX.keyMap && XX.keyMap[a], L = Array.isArray(v) ? v : [v]; return L.some(c => c && S.keys.has(c)); };
const hand = () => { B.man = 3; };      // 玩家自己動手：自動模式先讓開
// 吸附（手把、觸控、鍵盤）：三度以內、落點前後十來公尺，挑一條線上獸最多的
function near(q, yaw, dist, w, dd) {
  let best = null, bs = 0; const A = H.A; for (let i = 0; i < H.n; i++) { const st = A.st[i]; if (st > 4 || A.life[i] > 0 || A.fade[i] < .4 || st === 4 && A.y[i] > 9) continue; const x = A.x[i] - q.x, z = A.z[i] - q.z, d = hyp(x, z); if (d < T.near || d > T.far + 6 || Math.abs(d - dist) > dd) continue; const e = Math.abs(Math.atan2(x, z) - yaw); if (e > w) continue;
    let n = 0; for (let j = i % 3; j < H.n; j += 3) { const u = A.x[j] - A.x[i], v = A.z[j] - A.z[i]; if (Math.abs(v) < 8 && Math.abs(u - v * x / z) < 2.2 && A.st[j] < 5) n++; } const s = (1 + n * .9) * (1.2 - e / w) * (1.15 - Math.abs(d - dist) / dd) * (A.kind[i] === 3 ? 2.2 : 1); if (s > bs) { bs = s; best = i; } }
  return best;
}
const lead = (i, t) => { const A = H.A; return [A.x[i] + A.vx[i] * t, A.z[i] + A.vz[i] * t]; };

// ================= 放箭 =================
const flyT = d => lerp(T.fly[0], T.fly[0] + T.fly[1], sst(20, 120, d));
function shoot(q, t, o) {
  const a = tipOf(q), b = [t.x, t.y + (o.big ? .1 : .5), t.z], d = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]); U.shots.push({ q, a, b, d, t: 0, T: flyT(d) * (o.big ? 1.35 : 1), big: !!o.big, me: !!o.me, miss: !!o.miss }); q.kick = o.big ? 1.25 : 1; q.at = XX.time;
  for (let i = 0; i < (o.me ? 5 : 2); i++) U.puff(a[0] + (rnd() - .5) * .3, a[1], a[2], sin(q.yaw) * 2 + (rnd() - .5), .3 + rnd() * .5, cos(q.yaw) * 2 + (rnd() - .5), .22, .9, .7, .35, 0);
}
B.fire = () => { if (B.cur < 0 || B.reload > 0 || U.veiled()) return false; const q = Q[B.cur]; let t = B.T; if (B.dev !== 'mouse') { const i = near(q, B.yaw, B.dist, T.assist, T.assistD); if (i != null) { const l = lead(i, flyT(t.d) * .8), x = l[0] - q.x, z = l[1] - q.z; t = TG(q, Math.atan2(x, z), clamp(hyp(x, z) + 1.5, T.near, T.far), {}); } } shoot(q, t, { me: 1 }); B.reload = T.reload; B.clicked = 0; B.shots++; U.sfx.loose(q.x, q.z, 1); U.shake(.10); return true; };
B.blast = () => { if (B.cur < 0 || B.big > 0 || U.veiled()) return false; const q = Q[B.cur]; shoot(q, B.T, { me: 1, big: 1 }); B.big = T.cd * (B.cdK || 1); B.bigT = B.big; B.reload = Math.max(B.reload, .45); U.sfx.heavy(q.x, q.z); U.shake(.22); return true; };
const clouds = B.clouds = [], more = () => SC.waves && SC.waves.mass || 1, wide = () => 1 + .32 * (more() - 1);      // 獸多，一箭也就掃倒得多、掃得寬一點：不然畫質高的門守不住
function land(s) {
  const [x, y, z] = s.b, a = s.a;
  if (s.big) { U.sfx.smoke(); U.shake(.12); const n = H.hitDisc(x, z, 2.2 * wide(), { power: .9, max: Math.round(6 * more()) }) + H.scare(x, z, T.bigR * wide(), T.bigT); if (s.me) { B.hits += n; B.last = { n, x, z, big: 1 }; } clouds.push({ x, z, t: 0, e: 0 }); for (let i = 0; i < 16; i++) { const g = i / 16 * PI * 2, r = 1 + rnd() * 2; U.puff(x + sin(g) * r, y + .5 + rnd() * .8, z + cos(g) * r, sin(g) * (4 + rnd() * 2.5), 1.4 + rnd() * 2, cos(g) * (4 + rnd() * 2.5), .9, 4.2 + rnd() * 1.4, 2.6 + rnd() * 1.4, .95, 1, i & 1); } XX.emit('scHit', n, 'big', !!s.me); return; }
  const n = s.miss ? 0 : H.hitLine(a[0], a[1], a[2], x, y + .2, z, T.r * wide(), Math.round((s.me ? T.max : T.crewMax) * more()), s.me ? 1 : .8); if (s.me) { B.hits += n; B.last = { n, x, z }; if (n) U.sfx.hit(.5 + Math.min(1, n * .2)); } else B.sold += n;
  for (let i = 0; i < 6; i++) U.puff(x + (rnd() - .5) * .8, y + .15, z + (rnd() - .5) * .8, (rnd() - .5) * 2 + sin(s.q.yaw) * 1.4, .5 + rnd(), (rnd() - .5) * 2 + cos(s.q.yaw) * 1.4, .3, 1.6, 1.0 + rnd() * .4, .5, 0); if (s.me) XX.emit('scHit', n, 'bolt', true);
}
function flyTick(dt) {
  for (let i = U.shots.length - 1; i >= 0; i--) { const s = U.shots[i]; s.t += dt; if (s.big && rnd() < dt * 40) { const p = U.shotAt(s, clamp(s.t / s.T, 0, 1)); U.puff(p[0], p[1], p[2], 0, .2, 0, .25, 1.1, .9, .6, 1); } if (s.t >= s.T) { U.shots.splice(i, 1); land(s); } }
  for (let i = clouds.length - 1; i >= 0; i--) { const c = clouds[i]; c.t += dt; if (c.t > T.bigT) { clouds.splice(i, 1); continue; } const k = c.t / T.bigT; if (c.t < T.bigT - 1.4 && (c.e -= dt) <= 0) { c.e = .16; const g = rnd() * PI * 2, r = Math.sqrt(rnd()) * T.bigR * .85, x = c.x + sin(g) * r, z = c.z + cos(g) * r; U.puff(x, vy(x, z) + .5, z, (rnd() - .5) * .8, .5 + rnd() * .6, (rnd() - .5) * .8, 1.4, 3.8 + rnd() * 1.2, 2.2 + rnd(), .8, 1, 1); } U.ring(c.x, c.z, T.bigR * sst(0, .06, k), .55, U.teal, .9 * (1 - sst(.75, 1, k)), 3); }
}

// ================= 上弩、下弩 =================
const film = { pos: [0, 0, 0], look: [0, 0, 1], k: 0 }; let enterT = 0;
const stand = q => { const d = 2.75; return [q.x - sin(q.yaw) * d, q.z - cos(q.yaw) * d]; };
B.mount = (i, auto) => {
  if (!on() || B.cur >= 0 || !Q[i] || PL().dead || U.veiled() || P.air && U.ly() < TOP - 1) return false; const q = Q[i]; B.cur = i; B.auto = !!auto; B.man = 0; B.yaw = q.b.yaw; B.dist = 48; B.reload = .25; B.hurt = 0; B.held = false; enterT = 0; mouse.on = false; mouse.down = false; B.gy = null; B.dev = IS_T() ? 'touch' : XX.pad && XX.pad.on ? 'pad' : 'key'; q.aim = null;
  XX.lockMove('sc_bow', true); XX.lockOff(); P.vx = P.vz = 0; { const a = stand(q), L = MD.live; if (hyp(P.x - L.x - a[0], P.z - L.z - a[1]) > 1.6) { P.x = L.x + a[0]; P.z = L.z + a[1]; } } S.cam.yaw = B.yaw; S.cam.pitch = -.2; B.cy = S.cam.yaw; B.cp = S.cam.pitch; try { XX.playClip && XX.playClip('interact', 1, { force: true }); } catch (e) { /* 姿勢 */ }
  if (XX.cam) { if (XX.cam.film !== film) film.k = 0; XX.cam.film = film; } U.sfx.wind(); document.body.classList.add('sc-bow'); XX.emit('scBow', true, i); return true;
};
B.off = why => { if (B.cur < 0) return false; const q = Q[B.cur]; B.cur = -1; B.auto = false; mouse.down = false; q.t = 2.5; XX.lockMove('sc_bow', false); document.body.classList.remove('sc-bow'); S.cam.yaw = q.yaw * .7; S.cam.pitch = -.16; B.why = why || ''; XX.emit('scBow', false, q.i, why || ''); return true; };
const IS_T = () => document.body.classList.contains('touch');
XX.on('playerHit', (n, o) => { if (B.cur < 0 || o && o.dot || !(n > 0)) return; B.off('hit'); XX.ui.toast('挨了一下，手從弩上滑開了'); });
XX.on('playerDead', () => B.off('dead')); XX.on('state', s => { if (s === 'title') B.off('title'); });
XX.bind('dodge', () => { if (B.cur >= 0) { B.off('dodge'); } });
XX.bind('melee', e => { if (B.cur >= 0 && !(e && e.repeat)) { hand(); if (!B.blast() && B.big > 0 && XX.time - (B.nag || -9) > 1.5) { B.nag = XX.time; XX.ui.toast('藥火箭還要 ' + Math.ceil(B.big) + ' 秒'); } } });
XX.onReady(function scBowKeys() {      // 上了弩，攻擊鍵就是放箭：滑鼠點、觸控的「攻」、手把、鍵盤都走這一條
  const f = XX.onAttack; XX.onAttack = function (e) { if (B.cur >= 0) { hand(); if (!B.fire()) B.clicked = .35; return; } return f ? f.apply(this, arguments) : undefined; };
}, 'shouchao:bowKeys');

function control(q, dt) {
  const [y0, y1] = lim(q), pad = XX.pad && XX.pad.on, sc = S.cam, dy = sc.yaw - B.cy, dp = sc.pitch - B.cp; let mx = 0, mz = 0, moved = false;
  if (pad) B.dev = 'pad'; else if (IS_T() && B.dev !== 'mouse') B.dev = 'touch'; else if (B.dev === 'pad') B.dev = 'key';
  if (typeof VPAD !== 'undefined' && VPAD.act) { mx -= VPAD.mx; mz += VPAD.mz; } const k = S.keys; if (k.has('KeyA') || k.has('ArrowLeft')) mx += 1; if (k.has('KeyD') || k.has('ArrowRight')) mx -= 1; if (k.has('KeyW') || k.has('ArrowUp')) mz += 1; if (k.has('KeyS') || k.has('ArrowDown')) mz -= 1;
  let slow = 1; if (B.dev !== 'mouse' && near(q, B.yaw, B.dist, T.assist, T.assistD) != null) slow = .62;      // 目標附近慢下來
  if (Math.abs(dy) > 1e-5 || Math.abs(dp) > 1e-5) { if (!mouse.on) { B.yaw += dy * .85 * slow; B.dist *= Math.exp(dp * 2.6 * slow); moved = true; } }
  if (mx || mz) { mouse.on = false; if (B.dev === 'mouse') B.dev = 'key'; const f = (XX.time - (B.pushT || -9) > .2 ? B.push0 = XX.time : 0, B.pushT = XX.time, .55 + .45 * sst(0, .5, XX.time - B.push0)); B.yaw += clamp(mx, -1, 1) * .82 * f * slow * dt; B.dist *= Math.exp(clamp(mz, -1, 1) * 1.05 * f * slow * dt); moved = true; }
  if (moved) hand();
  if (mouse.on && free() && cursor(q)) { B.yaw = damp(B.yaw, B.gy, 16, dt); B.dist = damp(B.dist, B.gd, 16, dt); if (XX.time - mouse.t < .3) hand(); }
  else if (moved && B.dev !== 'mouse' && B.dev !== 'key') { const i = near(q, B.yaw, B.dist, T.assist, T.assistD); if (i != null) { const l = lead(i, .3), yw = Math.atan2(l[0] - q.x, l[1] - q.z); B.yaw += clamp(yw - B.yaw, -.10 * dt, .10 * dt); } }
  B.yaw = clamp(B.yaw, y0, y1); B.dist = clamp(B.dist, T.near, T.far);
  // 按住連放
  B.clicked = Math.max(0, (B.clicked || 0) - dt); const v = document.getElementById('vbAtk'); if (mouse.down || keyOn('attack') || v && v.classList.contains('on') || B.clicked > 0) { if (mouse.down) hand(); if (B.reload <= 0) B.fire(); }
}
// 鏡頭：弩後上方，看得到弩尖與腳下的雉堞，其餘整個畫面都給山谷；瞄得越遠鏡頭越收（像把頭湊近），遠處的獸才看得清。
// 滑鼠的游標不在畫面正中間，鏡頭只跟一部分，不然會一直往外跑；推桿的時候落點就在畫面中間，鏡頭跟得多。
const CM = { yaw: 0, d: 50, f: .4 }, V3 = [0, 0, 0];
function camTick(q, dt) {
  const up = q ? 1 : 0; if (!XX.cam) return; if (!up && film.k <= 0) { if (XX.cam.film === film) XX.cam.film = null; return; } film.k = clamp(film.k + (up ? dt / .42 : -dt / .30), 0, 1); if (!q) { film.fov = CM.fov * film.k; return; }
  enterT += dt; const first = enterT < .05, L = MD.live, a = pivot(q), m = B.dev === 'mouse', f = CM.f = first ? .5 : damp(CM.f, m ? .42 : .86, 2, dt); CM.yaw = first ? B.yaw : damp(CM.yaw, q.b.yaw + (B.yaw - q.b.yaw) * f, m ? 5 : 9, dt); CM.d = first ? B.dist : damp(CM.d, Math.exp(lerp(Math.log(54), Math.log(B.dist), f)), 4, dt);
  const s = sin(CM.yaw), c = cos(CM.yaw), d = CM.d, bk = 4.7 - q.kick * .22, h = lerp(4.3, 3.3, sst(30, 62, d)), cy = a[1] + h, down = Math.atan2(cy - vy(a[0] + s * d, a[2] + c * d), d + bk) - .045, r = 30; film.pos[0] = L.x + a[0] - s * bk; film.pos[1] = L.y + cy; film.pos[2] = L.z + a[2] - c * bk; V3[0] = film.pos[0] + s * cos(down) * r; V3[1] = film.pos[1] - sin(down) * r; V3[2] = film.pos[2] + c * cos(down) * r; for (let i = 0; i < 3; i++) film.look[i] = V3[i];
  CM.fov = innerWidth > innerHeight ? -lerp(14, 29, sst(28, 112, d)) : -lerp(0, 16, sst(28, 112, d)); film.fov = CM.fov * film.k;
}
// ================= 守軍那幾架：三到五秒一箭，打退一兩隻；加起來不超過兩成 =================
function crew(dt) {
  const busy = SC.waves && SC.waves.foes().length > 0;      // 牆上打起來了，弩手會把這一段補上
  const sh = busy ? T.crewBusy : T.crewShare, okShare = B.sold <= 3 + B.hits * sh / (1 - sh);
  for (const q of Q) { if (q.i === B.cur) continue; if (q.aim) { q.yaw = damp(q.yaw, q.aim.yaw, 5, dt); q.pit = damp(q.pit, q.aim.pit, 5, dt); if ((q.aim.t -= dt) <= 0) { const a = q.aim; q.aim = null; if (H.live && H.n && Math.abs(q.yaw - a.yaw) < .12) { shoot(q, a, { miss: !okShare }); U.sfx.loose(q.x, q.z, .45); } } continue; }
    if (!B.crewOn || !H.live || H.frozen || H.n < 4) { q.pit = damp(q.pit, 0, 2, dt); q.yaw = damp(q.yaw, q.b.yaw, 1.2, dt); continue; } if ((q.t -= dt) > 0) continue; q.t = lerp(T.crew[0], T.crew[1], rnd()) * (U.away ? 1.8 : busy ? .6 : 1); let i = -1; for (let k = 0; k < 9; k++) { const j = (rnd() * H.n) | 0, x = H.A.x[j] - q.x, z = H.A.z[j] - q.z, d = hyp(x, z); if (H.A.st[j] < 4 && d > T.near && d < 95 && Math.abs(Math.atan2(x, z) - q.b.yaw) < T.arc) { i = j; break; } } if (i < 0) continue; const l = lead(i, .55 + .5), off = okShare ? 0 : (rnd() < .5 ? -1 : 1) * 5, x = l[0] + off - q.x, z = l[1] - q.z; q.aim = Object.assign(TG(q, clamp(Math.atan2(x, z), ...lim(q)), clamp(hyp(x, z), T.near, T.far), {}), { t: .55 }); q.aim.yaw = clamp(Math.atan2(x, z), ...lim(q)); }
}
B.tick = dt => {
  const q = B.cur >= 0 ? Q[B.cur] : null; if (B.reload > 0 && (B.reload -= dt) <= 0) { B.reload = 0; if (q) U.sfx.ready(); } if (B.big > 0 && (B.big -= dt) <= 0) { B.big = 0; if (q) U.sfx.ready(); } B.man = Math.max(0, B.man - dt);
  if (q) {
    if (!XX.move.locks.sc_bow) XX.lockMove('sc_bow', true); if (XX.state === 'play') control(q, dt); q.yaw = damp(q.yaw, B.yaw, 18, dt); TG(q, B.yaw, B.dist, B.T); q.pit = damp(q.pit, clamp(B.T.pit, -.1, .46), 18, dt); S.cam.yaw = B.cy = q.yaw; S.cam.pitch = B.cp = -.2;
    const st = stand(q), L = MD.live, k = Math.min(1, dt * 9); P.x += (L.x + st[0] - P.x) * k; P.z += (L.z + st[1] - P.z) * k; P.vx = P.vz = 0; P.yaw = q.yaw;
    const t = B.T, w = Math.max(.34, t.d * .0085), ok = B.reload <= 0; U.ring(t.x, t.z, Math.max(1.9, t.d * .036), w, U.teal, ok ? 1 : .55, 1, ok ? 1 : 1 - B.reload / T.reload); U.ring(t.x, t.z, w * .7, w * 1.3, U.teal, ok ? 1 : .4, 1); if (B.big <= 0) U.ring(t.x, t.z, T.bigR, w * .7, U.teal, .42, 3); const bx = sin(B.yaw), bz = cos(B.yaw); U.strip(t.x - bx * 15, t.z - bz * 15, t.x - bx * 2, t.z - bz * 2, 1.5, U.teal, 0, .24);
  }
  crew(dt); flyTick(dt); for (const b of Q) { b.kick = Math.max(0, b.kick - dt * (b.kick > .6 ? 7 : 1.15)); const m = b.m; if (!m) continue; const e = b.kick * .34, L = MD.live; m.yaw = b.yaw; m.pit = b.pit - b.kick * .035; m.x = L.x + b.x - sin(b.yaw) * e; m.z = L.z + b.z - cos(b.yaw) * e; m.noSh = qName === 'low' && hyp(m.x - P.x, m.z - P.z) > 9; }      // 低畫質：遠的床弩不投影子（一架要多畫兩次）
  camTick(q, dt); hud(dt, q);
};
/** 哪一架最缺人：看得到的獸最多、門口最近的那一邊 */
B.need = () => { let best = 0, bs = -1; const x0 = U.lx(), z0 = U.lz(); for (const q of Q) { let s = 0; for (let i = 0; i < H.n; i++) { const st = H.A.st[i]; if (st !== 1 && st !== 4) continue; const x = H.A.x[i] - q.x, z = H.A.z[i] - q.z, d = hyp(x, z); if (d < T.near || d > T.far || Math.abs(Math.atan2(x, z) - q.b.yaw) > T.arc) continue; s += 1.3 - d / T.far; } s = s * (1 - Math.min(.5, hyp(q.x - x0, q.z - z0) * .009)) + (Math.abs(q.x) < 16 ? .6 : 0) + .01; if (s > bs) { bs = s; best = q.i; } } return best; };
/** 自動模式與測試用：自己挑一處、自己瞄、自己放 */
B.think = dt => {
  if (B.cur < 0 || B.man > 0) return; const q = Q[B.cur], [y0, y1] = lim(q); B.dev = 'auto'; mouse.on = false; B.tT = (B.tT || 0) - dt; if (B.tT <= 0) { B.tT = .35; let i = near(q, clamp(q.yaw, y0, y1), 52, T.arc * .55, 32); if (i == null) i = near(q, q.b.yaw, 70, T.arc, 60); B.aimI = i == null ? null : lead(i, flyT(60) + .25); }
  const a = B.aimI; if (!a) return; const x = a[0] - q.x, z = a[1] - q.z, yw = clamp(Math.atan2(x, z), y0, y1), d = clamp(hyp(x, z) + 1, T.near, T.far); B.yaw += clamp(yw - B.yaw, -1.5 * dt, 1.5 * dt); B.dist += clamp(d - B.dist, -70 * dt, 70 * dt);
  if (Math.abs(yw - B.yaw) < .03 && Math.abs(d - B.dist) < 5) { if (B.big <= 0 && H.near(B.T.x, B.T.z, T.bigR + 1).length >= 5) B.blast(); else B.fire(); }
};

// ================= 下面那一行字：照手上拿的東西換 =================
const KN = { Space: '空白', ShiftLeft: 'Shift', Mouse1: '中鍵', Mouse2: '右鍵' }, key = a => { const v = XX.keyMap && XX.keyMap[a], c = Array.isArray(v) ? v[0] : v; return !c ? '' : KN[c] || c.replace(/^Key|^Digit/, ''); };
let ui = null, uk = '', uiT = 0; const css = `#scBow{position:fixed;left:calc(50% - 205px);bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:21;display:none;pointer-events:none;white-space:nowrap;text-align:center;font:500 clamp(14px,2.1vh,17px)/1.5 "Noto Serif TC","Songti TC",serif;color:#f6ecd4;text-shadow:0 1px 2px #0b0906,0 0 8px #0b0906}
body.sc-bow #scBow{display:block}body.sc-bow #xpPrompt{display:none!important}#scBow .ln{padding:5px 20px;background:linear-gradient(90deg,rgba(14,10,8,0),rgba(14,10,8,.62) 12%,rgba(14,10,8,.62) 88%,rgba(14,10,8,0))}#scBow .ln span{margin:0 .75em}#scBow .ln i{font-style:normal;color:#ffd98a;margin-right:.35em}#scBow .ln xp-k svg{height:1.35em;vertical-align:-.32em}
#scBow .cd{display:flex;gap:14px;justify-content:center;margin-bottom:7px}#scBow .cd div{position:relative;width:118px;height:22px;border-radius:3px;background:rgba(14,10,8,.66);box-shadow:inset 0 0 0 1px rgba(233,206,150,.42);overflow:hidden;font-size:13px;line-height:22px}#scBow .cd u{position:absolute;left:0;top:0;bottom:0;width:100%;transform-origin:0 50%;background:linear-gradient(90deg,rgba(94,176,166,.50),rgba(150,232,216,.62));text-decoration:none}#scBow .cd em{position:relative;font-style:normal}#scBow .cd .no u{background:rgba(120,104,78,.45)}
#scOff{display:none}body.touch.sc-bow #scOff{display:block;position:fixed;right:calc(env(safe-area-inset-right) + 18px);top:42%;z-index:47;height:44px;padding:0 20px;border-radius:22px;border:1px solid rgba(233,206,150,.6);background:rgba(26,18,14,.78);color:#f6ecd4;font:500 16px/42px "Noto Serif TC","Songti TC",serif;pointer-events:auto;touch-action:manipulation}
body.touch #scBow{left:calc(env(safe-area-inset-left) + 12px);transform:none;bottom:auto;top:156px;font-size:13px;text-align:left}body.touch #scBow .cd{justify-content:flex-start}body.touch #scBow .cd div{text-align:center}body.touch #scBow .ln{padding:4px 12px;margin-left:-8px}body.touch #scBow .cd div{width:92px;height:20px;line-height:20px;font-size:12px}body.touch.sc-bow #vbJump,body.touch.sc-bow #vbDodge{opacity:.35}@media(max-width:1240px){#scBow{left:50%;bottom:calc(124px + env(safe-area-inset-bottom))}#scBow .ln span{margin:0 .5em}}body.touch #scBow .ln{transition:opacity .6s}body.touch #scBow.q .ln{opacity:0}@media(orientation:portrait){#scBow{white-space:normal;width:94vw}body.touch #scBow{left:12px;transform:none;width:auto;top:var(--sc-t,350px);text-align:left}body.touch #scBow .cd{justify-content:flex-start;margin-bottom:12px;height:44px;align-items:center}body.touch.sc-bow #scOff{top:var(--sc-t,350px)}}`;
function mk() { if (ui) return; document.head.insertAdjacentHTML('beforeend', '<style>' + css + '</style>'); ui = document.createElement('div'); ui.id = 'scBow'; ui.innerHTML = '<div class="cd"><div><u></u><em>箭</em></div><div><u></u><em>藥火箭</em></div></div><div class="ln"></div>'; document.body.appendChild(ui); const b = document.createElement('button'); b.id = 'scOff'; b.type = 'button'; b.textContent = '離開床弩'; const go = e => { e.preventDefault(); e.stopPropagation(); hand(); B.off('user'); }; b.addEventListener('pointerdown', go); document.body.appendChild(b); }
B.line = () => { const it = (k, t) => '<span><i>' + k + '</i>' + t + '</span>', p = XX.pad; if (p && p.on) { const g = a => p.glyph(p.bindOf(a)); return it(p.glyph(20) + p.glyph(21), '瞄準') + it(g('attack'), '放箭（可按住）') + it(g('melee'), '藥火箭') + it(g('interact'), '離開'); } if (IS_T()) return it('右半邊滑動', '瞄準') + it('攻', '放箭') + it('近戰', '藥火箭'); return it('滑鼠／WASD', '瞄準') + it('左鍵／' + key('attack'), '放箭（可按住）') + it(key('melee'), '藥火箭') + it(key('interact'), '離開'); };
function hud(dt, q) { if (!q) return; mk(); if (enterT < .05 || (uiT -= dt) <= 0) { uiT = .5; const g = document.getElementById('scGate'), r = g && g.getBoundingClientRect(); if (r && r.width > 40) document.body.style.setProperty('--sc-t', (r.bottom + 10).toFixed(0) + 'px'); ui.classList.toggle('q', enterT > 9); } const k = (XX.pad && XX.pad.on ? 'p' + XX.pad.style() : IS_T() ? 't' : 'k') + key('attack') + key('melee') + key('interact'); if (k !== uk) { uk = k; ui.lastElementChild.innerHTML = B.line(); } const [a, b] = ui.firstElementChild.children, r = 1 - B.reload / T.reload, g = B.big > 0 ? 1 - B.big / (B.bigT || T.cd) : 1; a.firstElementChild.style.transform = 'scaleX(' + clamp(r, 0, 1).toFixed(2) + ')'; b.firstElementChild.style.transform = 'scaleX(' + g.toFixed(2) + ')'; b.className = B.big > 0 ? 'no' : ''; const t = B.big > 0 ? '藥火箭 ' + Math.ceil(B.big) : '藥火箭'; if (b.lastElementChild.textContent !== t) b.lastElementChild.textContent = t; }

// ================= 掛上 =================
MD.floor('shouchao', 1, {
  build(o) { for (const q of Q) q.m = o.mover({ x: q.x, y: TOP + .04 + PY, z: q.z, yaw: q.b.yaw, r: 4.2, far: 120, solid: false, build: b => { b.push(0, -PY, 0, 0); (SC.look.bow || XG.bowTop)(b, 0); b.pop(); } }); },
  enter() { B.hits = B.shots = B.sold = 0; B.reload = B.big = 0; B.cdK = 1; U.shots.length = clouds.length = 0; for (const q of Q) { q.yaw = q.b.yaw; q.pit = q.kick = 0; q.aim = null; MD.act({ id: q.id, x: q.x, z: q.z - 2.5, r: 2.9, prio: 1, label: '上床弩', when: () => B.cur < 0 && U.onWall() && !U.veiled() && !(SC.waves && SC.waves.noBow && SC.waves.noBow()), onInteract: () => B.mount(q.i) }); }
    MD.act({ id: 'sc_bow_off', x: 0, z: -11.5, r: 99, prio: 9, label: '離開床弩', when: () => B.cur >= 0, onInteract: () => { if (XX.time - (B.at0 || 0) > .15) B.off('user'); } }); },
  leave() { B.off('leave'); film.k = 0; if (XX.cam && XX.cam.film === film) XX.cam.film = null; for (const q of Q) q.m = null; U.shots.length = clouds.length = 0; },
  unload() { for (const q of Q) q.m = null; },
  tick(dt) { if (on()) B.tick(dt); }
});
XX.onReady(() => { const F = XX.fight; if (!F || !F.allows) return; const f = F.allows; F.allows = o => o && on() && /^sc_/.test(o.id || '') ? true : f(o); }, 'shouchao:allows');
XX.on('scBow', o => { if (o) B.at0 = XX.time; });
