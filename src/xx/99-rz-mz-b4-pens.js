// 99-rz-mz-b4-pens.js — 獸欄坪的三座石籠：籠裡的獸、會升起的鐵柵、警報時開欄。
//   · 籠裡的獸不是敵手，只是畫出來的（ES.figures）：打不到、不占名額、不走網路。沿著柵來回踱；有人走近就轉身、盯著、撞柵、嗥。
//   · 開欄：柵升起，獸衝出來，落地時換成真的敵手（zone = 'mz_pen0…2'）。另一位玩家那邊看到這個 zone 的敵手，就知道哪一籠開了。
//   · 誰開：提燈執事在附近舉滿燈、飼獸使在附近下令、或進場模組呼叫 XX.mz.folk.beasts.pens.alarm()。一次開一籠，隔 9 秒才會再開。
//   說明：docs/modules/demon-beasts.md
const XX = window.XX, Z = XX && XX.mz, F = Z && Z.folk, B = F && F.beasts, ES = XX && XX.enemySys, R = XX && XX.rsite, K = XX && XX.qzKit; if (!Z || !Z.L || !Z.L.pen || !Z.W || !B || !B.types || !ES || !R || !R.mover || !K) return;
const KIT = XX.mobKit, N = ES.net, P = S.player, FX = XX.fx || {}, M = K.M, C = Z.C, rnd = Math.random, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, angd = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; else if (d < -PI) d += TAU; return d; };
const Q = Z.L.pen, KIND = ['mz_hound', 'mz_chu', 'mz_zhi'], TU = { near: 10, far: 62, up: 2.75, rise: 1.15, gap: 9, back: 240, room: 40, alarmR: 24, p: 45 };
const V = B.pens = { on: true, tune: TU, list: [] };
const warmed = () => { for (const k of KIND) if (!KIT.models[F.cast[k][0]]) return false; return true; }; let asked = false;
KIND.forEach((kind, i) => {
  const a = .80 + i * .74, d = Q.d + cos(a) * (Q.r - 4), s = Q.s + sin(a) * (Q.r - 4), w = Z.W(d, s), yaw = Z.yaw + a, y = Q.h + Z.OY, c = cos(yaw), q = sin(yaw), at = (x, z) => [w[0] + x * c + z * q, w[1] - x * q + z * c];      // 籠自己的座標：+z 朝外，+x 沿著柵
  const g = at(0, 1.55), p = { i, kind, z1: [.40, .40, .06][i],      // 臉離柵多遠：彘身子長，站後面一點
     x: w[0], z: w[1], y, yaw, at, st: 'in', t: 0, lift: 0, hit: 0, lx: (i - 1) * .3, lz: .25, dir: i & 1 ? 1 : -1, vy: 0, wait: 0, ram: 3 + i, body: 0 };
  p.gate = R.mover({ x: g[0], y, z: g[1], yaw, r: 3, far: 130, solid: false, build(b) { b.mat(M.IRON, C.iron, .9); const n = 9, W = 5; for (let k = 0; k < n; k++) { const x = -W / 2 + .95 + (W - 1.9) * k / (n - 1), e = k === 2 || k === 6 ? .10 : 0; if (e) { b.beam([x, .3, 0], [x + e, 1.6, .15], .085, .085); b.beam([x + e, 1.6, .15], [x, 3.3, 0], .085, .085); } else b.box(x, .3, 0, .085, 3.0, .085, { skip: 12 }); b.tbox(x, .08, 0, .02, .02, .10, .10, .24, { skip: 0 }); } for (const y1 of [1.1, 2.5]) b.box(0, y1, 0, W - 1.5, .10, .13, { skip: 0 }); } });
  p.fig = ES.figure({ T: { model: F.cast[kind][0], hover: 0, speed: 5 }, r: .7, h: B.types[kind].h, type: kind, x: w[0], y: y + .3, z: w[1], yaw, seed: .31 + i * .23, hide: true, mime: { ak: '', pull: 0, hit: 0, mad: false } }); ES.figures.push(p.fig); V.list.push(p);
});
const say = (p, t, c) => { try { XX.ui.floatText(p.x, p.y + 3.4, p.z, t, c || '#ffb26b', 1.05); } catch (er) { /* hud */ } };
// 一座籠子的一幀
function cage(p, dt, t) {
  const f = p.fig, m = f.mime, dx = P.x - p.x, dz = P.z - p.z, D = hyp(dx, dz), c = cos(p.yaw), q = sin(p.yaw), px = dx * c - dz * q, pz = dx * q + dz * c, near = D < TU.near && pz > .5 && abs(P.y - p.y) < 5 && XX.state === 'play';
  p.hit = max(0, p.hit - dt * 3.2); p.gate.y = p.y + p.lift; p.gate.pit = p.hit * .035 * sin(t * 46);
  if (p.st === 'out') { f.hide = true; return; } f.hide = D > TU.far || !KIT.models[f.T.model]; if (f.hide) return;
  let gx = p.lx, gz = .25, fy = null, v = 0; m.mad = near; m.pull = m.hit = 0; m.ak = '';
  if (p.st === 'go') {      // 開欄：柵升到底才衝
    p.t += dt; p.lift = TU.up * sst(0, TU.rise, p.t); fy = 0; gx = 0; const u = p.t - TU.rise; if (u < .55) { m.ak = 'dash'; m.pull = sst(-.4, .4, u); } else { const e = sst(.55, 1.10, u); m.ak = 'dash'; m.hit = sin(PI * min(1, e)) * .9; m.pull = 1 - e; gz = .25 + e * 4.05; f.air = sin(PI * e) * .55; } if (u > 1.12) { f.air = 0; release(p); return; }
    p.lz = gz; p.lx += (0 - p.lx) * min(1, dt * 5);
  } else if (near) {      // 有人：轉身、貼到柵前，隔一陣子撞一次
    gz = p.z1; gx = clamp(px, -.85, .85); fy = clamp(Math.atan2(px - p.lx, max(.6, pz - p.lz)), -.75, .75); p.ram -= dt; if (p.ram < 1.25) { const u = 1.25 - p.ram; if (u < .7) { m.ak = p.i === 1 ? 'sweep' : 'bite'; m.pull = sst(0, .6, u); gz = p.z1 - .30 * m.pull; } else { const e = u - .7; m.ak = p.i === 1 ? 'sweep' : 'bite'; m.hit = sst(0, .12, e) * (1 - sst(.2, .55, e)); m.pull = 1 - sst(0, .1, e); gz = p.z1 + .34 * m.hit; if (!p.did && e > .08) { p.did = 1; p.hit = 1; try { const o = p.at(p.lx, 1.6); FX.burst && FX.burst(o[0], p.y + 1.2, o[1], .5, 'metal', .5); if (D < 7 && typeof HIT !== 'undefined') HIT.shake = max(HIT.shake || 0, .10); } catch (er) { /* fx */ } } } }
    if (p.ram <= 0) { p.ram = 2.6 + rnd() * 3.4; p.did = 0; } p.lz += (gz - p.lz) * min(1, dt * 14); const k = gx - p.lx; v = clamp(k * 3, -1.1, 1.1); p.lx += v * dt;
  } else {      // 沒人：沿著柵踱步，到頭停一下、慢慢轉身
    p.ram = max(p.ram, 1.8); p.did = 0; p.lz += (.10 - p.lz) * min(1, dt * 3); if (p.wait > 0) { p.wait -= dt; if (p.wait <= .9) fy = p.dir * PI / 2; else fy = p.look; if (p.wait > 1.4 && p.howl) { m.ak = 'cast'; const u = p.w0 - p.wait; m.pull = sst(0, 1, u) * (1 - sst(1, 1.4, u)); m.hit = sst(1, 1.3, u) * (1 - sst(2.6, 3.2, u)); } } else { fy = p.dir * PI / 2; v = p.dir * .62 * sst(1.2, .2, abs(angd(p.vy, fy))); p.lx += v * dt; if (p.lx * p.dir > .78) { p.dir = -p.dir; p.howl = p.kind === 'mz_hound' && rnd() < .28; p.wait = p.w0 = p.howl ? 4.8 : 1.2 + rnd() * 2.6; p.look = (rnd() - .5) * 1.1; } }
  }
  p.vy += clamp(angd(p.vy, fy), -dt * 2.6, dt * 2.6); const o = p.at(p.lx, p.lz); f.x = o[0]; f.z = o[1]; f.y = p.st === 'go' ? p.y + .3 * (1 - sst(1.2, 2.6, p.lz)) : p.y + .3; f.yaw = p.yaw + p.vy; f.mv = min(1, abs(v)); f.aggro = near; f.stT = m.hit > 0 ? (1 - m.hit) * .3 : 0;
}
function open(p, quiet) { if (!p || p.st !== 'in') return false; p.st = 'go'; p.t = 0; if (!quiet) { say(p, '開欄！'); try { FX.ring && FX.ring({ x: p.at(0, 1.8)[0], y: p.y + .1, z: p.at(0, 1.8)[1], r: 2.4, element: 'fire', dur: .7 }); } catch (er) { /* fx */ } } return true; }
function release(p) {
  p.st = 'out'; p.outT = N.now(); p.fig.hide = true; const o = p.at(0, 4.3), e = ES.spawn(p.kind, o[0], o[1], { p: V.p || TU.p, yaw: p.yaw, zone: 'mz_pen' + p.i, rank: 1, prefix: 'none', body: 0 }); if (!e) return; p.e = e; e.idleDur = 1; if (hyp(P.x - e.x, P.z - e.z) < 26) N.setAggro(e, false);
}
// 開最近的一籠；回傳有沒有開成。forced：不看間隔
let last = -99;
V.alarm = (x, z, forced) => { const t = N.now(); if (!V.on || !forced && t - last < TU.gap || F.count() >= TU.room) return false; let b = null, bd = 1e9; for (const p of V.list) if (p.st === 'in') { const d = hyp(p.x - (x == null ? p.x : x), p.z - (z == null ? p.z : z)); if (d < bd) { bd = d; b = p; } } if (!b) return false; last = t; return open(b); };
V.open = i => open(V.list[i]); V.shut = i => { const p = V.list[i]; if (!p) return; p.st = 'in'; p.lift = 0; p.lz = .25; p.lx = 0; p.e = null; };
let scan = 0;
XX.reg('tick', function mzPensTick(dt) {
  if (XX.state !== 'play' && XX.state !== 'dead' || !(dt > 0)) return; const d = hyp(P.x - V.list[1].x, P.z - V.list[1].z); if (d > 90 || !V.on || XX.interior && XX.interior.active) { for (const p of V.list) p.fig.hide = true; return; } dt = min(dt, .1);
  if (!asked && !warmed()) { asked = true; let i = 0; const next = () => { while (i < KIND.length && KIT.models[F.cast[KIND[i]][0]]) i++; if (i < KIND.length && !KIT.errors[F.cast[KIND[i]][0]] && !KIT.job && KIT.want) { const r = KIT.rush; KIT.want(F.cast[KIND[i]][0]); KIT.rush = r; } return i < KIND.length; }; V.bake = next; } if (V.bake && !V.bake()) V.bake = null;
  const t = N.now(); scan -= dt; if (scan <= 0) { scan = .4; const seen = [null, null, null]; for (const e of ES.list) { if (!e.alive) continue; const z = e.zone; if (z && z.length === 7 && z.slice(0, 6) === 'mz_pen') seen[+z[6]] = e; if (e.rep || !e.aggro) continue; const near = hyp(e.x - V.list[1].x, e.z - V.list[1].z) < TU.alarmR; if (!near) continue; if (e.type === 'mz_lantern' && e.called && !e.penned) { if (V.alarm(e.x, e.z)) e.penned = true; } else if (e.type === 'mz_keeper' && e.cur && e.cur.id === 'goad' && e.state === 'strike' && !(t - (e.penT || -99) < 12)) { if (V.alarm(e.x, e.z)) e.penT = t; } }
    V.list.forEach((p, i) => { const e = seen[i]; if (e && p.st === 'in') { p.st = 'out'; p.lift = TU.up; p.e = e; } if (p.st === 'out') { if (e) p.outT = t; else if (t - p.outT > TU.back && d > 45) V.shut(i); } }); }
  for (const p of V.list) cage(p, dt, t);
}, 'mzPensTick');
