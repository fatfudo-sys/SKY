// 99-sx-fb-b3-3-jiao.js — 黑蛟（東灣）與收尾。身子在 -0。說明：docs/modules/fuben-shuizhai.md「首領與河上」
//   探頭砸台（砸完頭擱在台上 4 秒，這時打得最實）、水柱、掃尾（第二段起）、浪（第三段，躲到大樁背後）。
//   鐵鍊：每段血打到門檻、又過了 35 秒，下一次砸台落在一根大樁旁，鍊子發亮；按住 1 秒套上去，牠被拖住、露出喉下紅鱗。三根樁各一次；最後一次套上，拖到打完為止。
//   護冬衣：尾巴搭上台邊時打中它就縮回去；沒打中，一包掉下水，走到台邊撈，二十秒沒撈老槳頭勾回來。包不會不見。
//   收尾：黑蛟沉下去那一刻就先記帳（MD.finish quiet），鏡頭、三句話一句一句說完，才出橫幅與帶回來的東西；中途重新整理，回來話照說，不會再發一次。
const XX = window.XX, ES = XX && XX.enemySys, C = XX && XX.combat, MD = XX && XX.modi, B = XX && XX.szBoss, KIT = XX && XX.mobKit; if (!ES || !C || !MD || !MD.floor || !B || !KIT || !KIT.defs.szJiao) return;
const P = S.player, N = ES.net, now = N && N.now ? N.now : () => XX.time, rnd = Math.random, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, atan2 = Math.atan2, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, { clamp, lerp, sst } = B;
const HALL = { x: 0, z: 40, r: 13 }, HOME = { x: 8.4, z: 47.2 };
const TU = Object.assign(B.tune, { jiao: { floors: [.66, .33, .01], phase: 35, total: 150, bound: 7, mulHome: .6, mulLie: 1, mulBound: 1.8, tail: 20, tailSafe: 32, tailWarn: 1.8, tailStay: 3.2, float: 20, rise: 3.6, sink: -1.1, lie: -.25, wave: [53, 26, 2.0], line: 5.2 } });
const Q = TU.jiao;
const posts = () => (XX.shuizhai && XX.shuizhai.posts[2]) || [];
const stop = e => { if (N && N.cancel) N.cancel(e); e.cur = null; e.strike = null; e.strikes = null; e.state = 'chase'; e.stT = 0; };
const big = (e, S0, o) => { const h = MD.big(Object.assign({ from: { x: e.x, z: e.z }, element: 'water', wind: e.windDur }, o)); S0.push(h); return h; };
const onDisc = (x, z, m) => { const s = MD.live, dx = x - s.x - HALL.x, dz = z - s.z - HALL.z, d = hyp(dx, dz), R = HALL.r - m; return d > R ? [s.x + HALL.x + dx / d * R, s.z + HALL.z + dz / d * R] : [x, z]; };

// ================= 招 =================
const nextPost = e => { const J = e.J, L = posts(); let b = null, bd = 1e9; L.forEach((p, i) => { if (J.used.includes(i)) return; const d = hyp(P.x - MD.live.x - p.x, P.z - MD.live.z - p.z); if (d < bd) { bd = d; b = i; } }); return b; };
function laySlam(e, base, f, S0) {
  const J = e.J, s = MD.live; let tx, tz, r = 2.8; J.post = null;
  if (J.ready) { const i = nextPost(e); if (i != null) { const p = posts()[i], dx = HALL.x - p.x, dz = HALL.z - p.z, l = hyp(dx, dz) || 1; J.post = i; tx = s.x + p.x + dx / l * 1.7; tz = s.z + p.z + dz / l * 1.7; r = 3.0; B.sfx('chain', tx, tz); B.hint('post' + J.chain, '鍊子亮了。牠砸下來以後，到樁邊把鍊套上。'); } }
  if (tx == null) { const q = onDisc(f.x + clamp(f.vx || 0, -4, 4) * .35, f.z + clamp(f.vz || 0, -4, 4) * .35, 1.8); tx = q[0]; tz = q[1]; }
  const hx = s.x + HOME.x, hz = s.z + HOME.z, yaw = atan2(tx - hx, tz - hz); J.tgt = { x: tx - sin(yaw) * 3.0, z: tz - cos(yaw) * 3.0, yaw, hit: 0 };
  big(e, S0, { k: 1, shape: 'circle', x: tx, z: tz, r, kb: 7, onStrike: () => { if (!e.alive || !J.tgt) return; J.tgt.hit = 1; B.sfx('thud', tx, tz); B.sfx('splash', tx, tz, .8); B.shake(.55, tx, tz); B.dust(tx, MD.ground(tx, tz), tz, r, 16); B.splash(tx, MD.ground(tx, tz), tz, 1.2); B.stat.slam = (B.stat.slam | 0) + 1; } });
  S0.push({ cancel() { if (J.tgt && !J.tgt.hit) J.tgt = null; } }); B.hint('slam', '地上的影子是牠要砸的地方。砸完，頭會擱在台上一會兒。');
}
function laySpout(e, base, f, S0) {
  const x = e.x, z = e.z, yaw = atan2(f.x - x, f.z - z), len = 20; big(e, S0, { k: 1, shape: 'line', x, z, yaw, len, w: 2.5, kb: 8, onStrike: () => { for (let i = 2; i < len; i += 1.3) { const X = x + sin(yaw) * i, Z = z + cos(yaw) * i; for (let k = 0; k < 4; k++) B.part(X + rnd() - .5, e.y + 1.4 - i * .06, Z + rnd() - .5, sin(yaw) * 5, .4 + rnd(), cos(yaw) * 5, [.6, .76, .9], .07 + rnd() * .06, .6, 2); } B.sfx('splash', x + sin(yaw) * 6, z + cos(yaw) * 6, 1.2); B.stat.spout = (B.stat.spout | 0) + 1; } });
}
function layTail(e, base, f, S0) {
  const s = MD.live, cx = s.x + HALL.x, cz = s.z + HALL.z, side = f.x >= cx ? 1 : -1, yaw = side * PI / 2; big(e, S0, { k: 1, shape: 'cone', x: cx, z: cz, yaw, r: HALL.r, angle: 180, kb: 7, onStrike: () => { B.sfx('heavy', cx + side * 6, cz); B.shake(.35, cx + side * 6, cz); for (let i = 0; i < 9; i++) { const a = yaw - 1.4 + i * .35; B.splash(cx + sin(a) * (HALL.r - 1), MD.ground(cx, cz), cz + cos(a) * (HALL.r - 1), .7); } B.stat.tail = (B.stat.tail | 0) + 1; } });
  B.hint('tail', '尾巴掃半個台面。走到沒有影子的那一半。');
}
function layWave(e, base, f, S0) { const J = e.J; J.wave = { t: -max(e.windDur, 1.4), hit: false }; S0.push({ cancel() { if (J.wave && J.wave.t < 0) J.wave = null; } }); B.sfx('low', MD.live.x, MD.live.z + Q.wave[0], 1.2); B.hint('wave', '浪要從北邊推過來。躲到大樁背後。'); B.stat.wave = (B.stat.wave | 0) + 1; }
const free = e => e.J && !e.J.ready && !e.J.wave;
const SLAM = { id: 'slam', anim: 'bite', shape: 'none', at: 'self', min: 0, max: 60, cd: 6.5, wind: 1.5, act: .3, rec: 4.4, mult: 2, w8: 2.6, lay: laySlam, when: e => e.J && !e.J.wave };
const SPOUT = { id: 'spout', anim: 'breath', shape: 'none', at: 'self', min: 0, max: 60, cd: 5.5, wind: 1.3, act: .5, rec: .9, mult: 2, w8: 1.6, lay: laySpout, when: free };
const TAIL = { id: 'tail', anim: 'sweep', shape: 'none', at: 'self', min: 0, max: 60, cd: 10, wind: 1.6, act: .4, rec: 1.0, mult: 2, w8: 1.8, lay: layTail, when: e => free(e) && e.J.phase >= 2 };
const WAVE = { id: 'wave', anim: 'roar', shape: 'none', at: 'self', min: 0, max: 60, cd: 13, wind: 1.6, act: 2.2, rec: .8, mult: 2, w8: 2.6, lay: layWave, when: e => free(e) && e.J.phase >= 3 };
ES.types.sz_jiao = { id: 'sz_jiao', name: '黑蛟', element: 'water', hp: 1.1, atk: 1.4, def: 1.2, mdef: 1.15, speed: .001, r: .85, h: 1.7, aggro: 34, reach: 3, stride: 1, model: 'szJiao', mz: true, sa: 3, noKnock: true, dieT: 7, dieDis: .72, attacks: [SLAM, SPOUT, TAIL, WAVE],
  drive: e => { const J = e.J; if (!J || J.rise < Q.rise || J.bound > 0 || B.film.on)      /* 起身的鏡頭演完才出手 */ { e.cdG = max(e.cdG || 0, now() + .4); return true; } return false; } };
// 尾巴：打中一下就縮回去；不還手
ES.types.sz_tail = { id: 'sz_tail', name: '尾巴', element: 'water', hp: 1, atk: .1, def: 1, mdef: 1, speed: .001, r: 1.1, h: 1.2, aggro: 0, reach: 1, stride: 1, model: 'szTail', mz: true, sa: 3, noKnock: true, dieT: .8, attacks: [], drive: () => true };

// ================= 打在牠身上 =================
const floorF = J => J.chain >= 3 ? (J.tot >= Q.total ? 0 : .01) : Q.floors[J.chain];
function jiaoHit(dmg) { const J = this.J; if (!J) return dmg; let d = dmg * (J.bound > 0 ? Q.mulBound : J.lie > .5 ? Q.mulLie : Q.mulHome); const f = floorF(J) * this.hpMax; if (f > 0) return min(d, max(1, this.hp - f)); if (d >= this.hp) this.elite = false;      // 最後一下：不讓別處的掉寶小條壓在收尾的話上
  return d; }

// ================= 每一幀 =================
let JE = null, TL = null, FL = null, tailSide = 1; B.jiao = () => JE; B.tailFoe = () => TL && TL.e; B.floating = () => FL;
// 漂在水裡的那一包，就是貨船上少掉的那一包（外觀那一份收起／放回）
const shipBale = on => { const D = XX.shuizhai && XX.shuizhai.deco; if (D && FL) D.bale(FL.x < 0 ? 'k1' : 'k6', on); };
const reset = () => { shipBale(true); if (JE) JE.J = null; JE = null; if (TL && TL.e) ES.remove(TL.e); TL = null; FL = null; if (XX.cam) XX.cam.least = 0; const m = B.live(); if (m) for (const q of m.chain) q.hide = true, m.bales.forEach(b => b.hide = true); };
XX.on('modiLeave', () => { reset(); });
XX.on('enemySpawn', e => {
  if (!e) return; if (e.type === 'sz_tail') { e.exp = 0; e.stones = 0; e.noKb = true; e.ccImmune = true; e.takeHit = () => { if (TL && TL.e === e) TL.hit = true; return 1; }; return; }
  if (e.type !== 'sz_jiao') return; const T = MD.run, g = XX.shuizhai && XX.shuizhai.bag(), chain = clamp(g ? g.chain : 0, 0, 2); e.noKb = true; e.ccImmune = true; e.takeHit = jiaoHit; e.invuln = 1;
  e.noDrop = true;      // 裝備由箱子給：收尾的話上面不壓一條掉寶的小字
  e.J = { rise: 0, chain, phase: chain + 1, used: [0, 1, 2].filter(i => i < chain).map(i => (T && T.keep.jp || [])[i]).filter(v => v != null), pt: 0, tot: (T && T.keep.jt) || 0, bound: 0, lie: 0, tgt: null, post: null, wave: null, tailT: Q.tail * .7, ready: false, need: chain ? [1, .66, .33][chain] : 1 }; if (chain) e.mdPart = 1; JE = e;
});
function place(e, x, z, yaw) { e.x = e.gx = x; e.z = e.gz = z; e.kvx = e.kvz = 0; if (yaw != null) e.yaw = yaw; }
function riseStart(e, T) {
  const s = MD.live; B.say('', '腳下的木板沉了一下。水停了。', 4); B.sfx('low', s.x + HOME.x, s.z + HOME.z, 1.4); if (XX.cam) XX.cam.least = 10;
  // 鏡頭：人、蛟、貨船一起在畫面裡
  const jx = s.x + HOME.x, jz = s.z + HOME.z; let dx = P.x - jx, dz = P.z - jz; const l = hyp(dx, dz) || 1; dx /= l; dz /= l; const sx = -dz, sz = dx, cam = k => [P.x + dx * k + sx * 2.5, s.y + 3.4 + k * .12, P.z + dz * k + sz * 2.5];
  B.film.start({ from: cam(5), to: cam(8.5), look: () => [(e.x + s.x + 0) / 2, s.y + 1.8 + (e.J ? min(1, e.J.rise / Q.rise) : 1) * .8, (e.z + s.z + 56) / 2], sec: 4.8 });
}
function jiaoTick(e, dt, T) {
  const J = e.J, s = MD.live; if (!J) return; e.stuck = 0;      // 牠本來就不走路：不能算脫戰（脫戰會回滿血）
  if (J.need < 1 && e.alive) { e.hp = Math.max(1, Math.round(e.hpMax * J.need)); J.need = 1; }
  if (!e.alive) { e.y -= dt * .34; e.szLie = max(0, (e.szLie || 0) - dt); if (rnd() < dt * 14) B.bubble(e.x + rnd() * 4 - 2, s.y - 1.1, e.z + rnd() * 4 - 2, 1.5); return; }
  const G = MD.group('jiao'); if (!G || G.st !== 'live') { place(e, s.x + HOME.x, s.z + HOME.z, atan2(HALL.x - HOME.x, HALL.z - HOME.z)); e.T.hover = -7; e.invuln = 1; return; }
  if (J.rise === 0) riseStart(e, T);
  if (J.rise < Q.rise) { J.rise += dt; const u = sst(0, Q.rise, J.rise); e.T.hover = lerp(-6.5, Q.sink, u); e.invuln = 1; e.invulnT = 0; for (let i = 0; i < 3; i++) if (rnd() < dt * 20) B.bubble(e.x + rnd() * 5 - 2.5, s.y - 1.1, e.z + rnd() * 5 - 2.5, 1.2); if (J.rise > 1.2 && !J.roared) { J.roared = 1; B.sfx('roar', e.x, e.z, 1.2); B.shake(.45, e.x, e.z); B.splash(e.x, s.y - 1.2, e.z, 2.4); } if (J.rise >= Q.rise) { J.rise = Q.rise; e.invuln = 0; e.cdG = now() + .8; B.sfx('splash', e.x, e.z, 1.3); } return; }
  if (XX.cam) XX.cam.least = 10;
  if (!T.dead) { J.tot += dt; J.pt += dt; T.keep.jt = J.tot; }
  const f = floorF(J) * e.hpMax; if (f > 0 && e.hp < f) e.hp = Math.round(f);
  J.ready = J.chain < 3 && !(J.bound > 0) && J.pt >= Q.phase && e.hp <= Q.floors[J.chain] * e.hpMax * 1.04 + 2 && (J.chain < 2 || J.tot >= Q.total - 8);
  if (J.ready && !J.readySaid) { J.readySaid = 1; B.float(e, J.chain < 2 ? '鍊子' : '最後一條鍊', '#ffe2a4', 1.2); }
  // 位置：平時在東邊水裡；砸台時頭先抬起再落下去，擱著，最後收回去
  const hx = s.x + HOME.x, hz = s.z + HOME.z, hy = atan2(HALL.x - HOME.x, HALL.z - HOME.z); let x = hx, z = hz, yaw = hy, lie = 0, k = 0;
  const g = J.tgt;
  if (J.bound > 0) { J.bound -= J.chain >= 3 ? 0 : dt; const p = J.boundAt; x = p.x; z = p.z; yaw = p.yaw; lie = 1; k = 1; e.fl = .3 + .25 * sin(XX.time * 8); if (rnd() < dt * 30) B.part(x + sin(yaw) * 1.4 + rnd() * .8 - .4, e.y + .9 + rnd() * .6, z + cos(yaw) * 1.4 + rnd() * .8 - .4, 0, .7, 0, [1, .2, .08], .06, .6, 2); if (J.bound <= 0) { J.bound = 0; J.pt = 0; e.cdG = now() + 1; B.sfx('roar', e.x, e.z, .7); B.float(e, '掙開了', '#bfe0f0', 1.2); } }
  else if (g) {
    if (e.cur && e.cur.id === 'slam' && e.state === 'windup') k = sst(.45, 1, e.stT / e.windDur);
    else if (e.cur && e.cur.id === 'slam' && g.hit && (e.state === 'strike' || e.state === 'recover')) { const left = e.state === 'recover' ? e.recDur - e.stT : 9; k = sst(0, .9, left); lie = sst(.4, .9, left); if (e.state === 'strike') lie = 1; }
    else if (g.hit) J.tgt = null; else k = 0;
    if (J.tgt) { x = lerp(hx, g.x, k); z = lerp(hz, g.z, k); const d = atan2(sin(g.yaw - hy), cos(g.yaw - hy)); yaw = hy + d * clamp(k * 1.8, 0, 1); }
  }
  place(e, x, z, yaw); e.szLie = J.lie = lie; e.T.hover = lerp(Q.sink, Q.lie, max(lie, k)) + (lie || k ? 0 : .12 * sin(XX.time * 1.3)); e.air = e.cur && e.cur.id === 'slam' && e.state === 'windup' ? sin(clamp(e.stT / e.windDur, 0, 1) * PI) * 1.6 : 0;
  if (lie > .5 && !J.lieSaid) { J.lieSaid = 1; B.float(e, J.post != null ? '套上鐵鍊！' : '打牠的頭', '#ffe2a4', 1.3); } else if (lie < .1) J.lieSaid = 0;
  // 水面上的尾波與背脊
  if (rnd() < dt * 7) B.bubble(x - sin(yaw) * (3 + rnd() * 7), s.y - 1.15, z - cos(yaw) * (3 + rnd() * 7), .7); const SZW = XX.shuizhai && XX.shuizhai.water; if (SZW && SZW.wake && rnd() < dt * 4) try { SZW.wake(x - sin(yaw) * 6, z - cos(yaw) * 6, 1.5); } catch (er) { /* look */ }
  waveTick(e, dt, T); tailTick(e, dt, T);
}
// 浪：一道白線由北往南推；大樁背後（南邊三公尺半以內）躲得過
function sheltered() { const s = MD.live; return posts().some(p => Math.abs(P.x - s.x - p.x) < 1.6 && p.z - (P.z - s.z) > -.2 && p.z - (P.z - s.z) < 3.8); }
B.sheltered = sheltered;
function waveTick(e, dt, T) {
  const J = e.J, W = J.wave; if (!W) return; const s = MD.live, [z0, z1, dur] = Q.wave; W.t += dt;
  const u = clamp(W.t / dur, 0, 1), z = s.z + lerp(z0, z1, u), a = W.t < 0 ? .45 + .3 * sin(XX.time * 11) : .9;
  const edge = zz => { const d = zz - s.z - HALL.z, r = Math.sqrt(max(0, HALL.r * HALL.r - d * d)); return [[s.x - r, zz], [s.x - r * .5, zz - .35], [s.x, zz], [s.x + r * .5, zz - .35], [s.x + r, zz]]; };
  B.line(edge(Math.min(z, s.z + HALL.z + HALL.r - 1.2)), W.t < 0 ? .35 : 1.1, [.72, .88, 1], a, .12);
  if (W.t < 0) for (const p of posts()) B.ring(s.x + p.x, s.z + p.z - 1.6, 1.15, .12, [.35, 1, .72], .65);
  else { const E = edge(z); for (let i = 0; i < 4; i++) { const t = rnd() * (E.length - 1), k = t | 0, q = t - k; B.part(lerp(E[k][0], E[k + 1][0], q), MD.ground(s.x, z) + .1, lerp(E[k][1], E[k + 1][1], q), 0, 1 + rnd() * 2, -5, [.66, .8, .92], .08 + rnd() * .08, .5, 2); }
    if (!W.hit && P.z >= z - .2 && hyp(P.x - s.x - HALL.x, P.z - s.z - HALL.z) < HALL.r + 2) { W.hit = true; if (sheltered()) { B.float({ x: P.x, y: P.y, z: P.z, h: 1.8 }, '樁子擋住了', '#bfe8ff', 1); B.stat.shelter = (B.stat.shelter | 0) + 1; } else if (!T.dead) { B.stat.waved = (B.stat.waved | 0) + 1; C.enemyStrike({ shape: 'circle', x: P.x, z: P.z, y: P.y, r: 1.2, delay: .01, quiet: true, element: 'water', dmg: MD.bigDmg(1, 'water'), kb: 9, from: { x: P.x, z: P.z + 3 } }); } } }
  if (W.t >= dur) J.wave = null;
}
// 護冬衣
function tailTick(e, dt, T) {
  const J = e.J, s = MD.live, m = B.live(), SZ = XX.shuizhai;
  if (FL) { FL.t += dt; const b = m && m.bales[0]; if (b) { b.hide = false; B.put(b, FL.x, -1.34 + .08 * sin(XX.time * 1.7), FL.z, .4 + .2 * sin(XX.time * .6)); } B.ring(s.x + FL.x, s.z + FL.z - 2.2, 1.0, .12, [1, .8, .4], .5 + .25 * sin(XX.time * 5));
    if (FL.t >= Q.float) { const g0 = SZ && SZ.bag(); if (g0) { g0.wet++; MD.note(); } shipBale(true); FL = null; if (b) b.hide = true; B.say('老槳頭', '長鉤勾回來了！濕了一點，不打緊。', 3.4); B.sfx('oar', s.x, s.z + 53); B.stat.hooked = (B.stat.hooked | 0) + 1; } }
  if (TL) {
    TL.t += dt; const x = s.x + TL.x, z = s.z + TL.z;
    if (!TL.e) { B.ring(x, z, 1.5 + .25 * sin(TL.t * 8), .3, [.9, .18, .1], .6); B.ring(x, z, .8, .7, [.45, .05, .04], .35); if (TL.t >= Q.tailWarn) { TL.t = 0; TL.e = MD.spawn('sz_tail', x, z, { yaw: atan2(-TL.x, HALL.z - TL.z) }); if (!TL.e) { TL = null; return; } B.sfx('splash', x, z); B.splash(x, s.y - 1.2, z, 1.4); } return; }
    TL.e.stuck = 0; place(TL.e, x, z); TL.e.y -= .25 * (1 - sst(0, .4, TL.t)) * 4; B.ring(x, z, 1.5, .1, [1, .75, .35], .6);
    if (TL.hit) { B.float(TL.e, '縮回去了', '#ffd27a', 1.3); B.sfx('splash', x, z); B.splash(x, s.y - 1.2, z + 1, 1.2); ES.remove(TL.e); TL = null; B.stat.tailHit = (B.stat.tailHit | 0) + 1; return; }
    if (TL.t >= Q.tailStay) { ES.remove(TL.e); B.sfx('splash', x, z, 1.4); B.splash(s.x + TL.x, s.y - 1.2, s.z + 53.8, 2); FL = { x: TL.x, z: 53.4, t: 0 }; shipBale(false); TL = null; B.stat.drop = (B.stat.drop | 0) + 1; B.say('老槳頭', '一包下水了！台邊撈得到！', 3); }
    return;
  }
  if (J.chain >= 2 || J.bound > 0 || FL || e.J.ready) return; const g = SZ && SZ.bag(), safe = g && g.crew.length >= 3; J.tailT -= dt; if (J.tailT > 0) return; J.tailT = safe ? Q.tailSafe : Q.tail; tailSide = -tailSide; TL = { x: tailSide * 5.6, z: 51.4, t: 0, e: null, hit: false }; B.sfx('creak', s.x + TL.x, s.z + TL.z, 1.4); B.stat.tailUp = (B.stat.tailUp | 0) + 1; B.hint('cargo', '尾巴搭上貨船那一邊了。打中它，冬衣就不會掉下水。');
}

// ================= 鐵鍊、撈包 =================
function hook(i) {
  const e = JE, J = e && e.J; if (!J || J.post !== i || J.lie < .5 || J.bound > 0) return; const p = posts()[i], W = B.W(); if (!W) return;
  W.hold({ x: MD.live.x + p.x, z: MD.live.z + p.z, sec: 1, done: () => { if (!JE || !JE.J || JE.J.post !== i) return; const J2 = JE.J, T = MD.run;
      J2.chain++; J2.phase = J2.chain + 1; J2.used.push(i); J2.bound = Q.bound; J2.boundAt = { x: JE.x, z: JE.z, yaw: JE.yaw }; J2.post = null; J2.tgt = null; J2.ready = false; J2.readySaid = 0; J2.pt = 0; stop(JE); const g = XX.shuizhai && XX.shuizhai.bag(); if (g) g.chain = min(2, J2.chain); (T.keep.jp = T.keep.jp || [])[J2.chain - 1] = i; MD.note();
      B.sfx('chain', JE.x, JE.z, 1.4); B.sfx('roar', JE.x, JE.z, .8); B.shake(.4, JE.x, JE.z); B.float(JE, '喉下的紅鱗露出來了', '#ff8a6a', 1.35); B.stat.hooked_ = J2.chain; if (J2.chain >= 3) B.say('', '三條鍊子都扣住了。牠抬不起頭了。', 4); } });
}
function floorEnter(run) {
  reset(); const m = B.live(); posts().forEach((p, i) => MD.act({ id: 'sz_post' + i, x: p.x, z: p.z, r: 3.0, prio: .8, label: '套上鐵鍊', when: () => !!(JE && JE.alive && JE.J && JE.J.post === i && JE.J.lie > .5 && !(JE.J.bound > 0)), onInteract: () => hook(i) }));
  for (const [i, tx] of [[0, -5.6], [1, 5.6]]) MD.act({ id: 'sz_bale' + i, x: tx, z: 51.4, r: 2.8, prio: .7, label: '撈起冬衣', when: () => !!FL && FL.x === tx, onInteract: () => { if (!FL) return; shipBale(true); FL = null; const q = B.live(); if (q) q.bales[0].hide = true; B.sfx('splash', MD.live.x + tx, MD.live.z + 53); B.toast('撈起來了。'); B.stat.picked = (B.stat.picked | 0) + 1; } });
}
function showChains() {
  const m = B.live(); if (!m) return; const J = JE && JE.J, T = MD.run; posts().forEach((p, i) => { const on = J && (J.post === i || J.used.includes(i)); const q = m.chain[i]; if (!q) return; q.hide = !on && !(T && T.won && (T.keep.jp || []).includes(i)); if (J && J.post === i) { const k = .5 + .5 * sin(XX.time * 6); B.ring(MD.live.x + p.x, MD.live.z + p.z, 1.0 + .2 * k, .28, [1, .72, .3], .7); B.ring(MD.live.x + p.x, MD.live.z + p.z, 2.0 + .4 * k, .08, [1, .72, .3], .45); }
    if (J && JE.alive && J.bound > 0 && J.used[J.used.length - 1] === i) B.line([[MD.live.x + p.x, MD.live.z + p.z], [lerp(MD.live.x + p.x, JE.x, .5), lerp(MD.live.z + p.z, JE.z, .5) - .3], [JE.x, JE.z]], .2, [1, .62, .25], .8, 1.1); });
}

// ================= 收尾 =================
let E = null, lad = null, groanT = 3, sunk = null, punt = null, puntT = 0; B.ending = () => E;
const LAD = [2.2, 46], PUNT = { from: [17, 52.9], to: [5.2, 52.9], sec: 4.2 };
// 鏡頭（樓層座標）：0 黑蛟沉下去、1 蹲著的後生、2 老槳頭撐著小船靠到貨船邊
function endShot(i) {
  const s = MD.live; if (!s) return; const W = (x, y, z) => [s.x + x, s.y + y, s.z + z];
  if (i === 0) { const p = sunk || [HOME.x, HOME.z]; let dx = -p[0], dz = 34 - p[1]; const l = hyp(dx, dz) || 1; dx /= l; dz /= l; B.film.start({ from: W(p[0] + dx * 9, 4.6, p[1] + dz * 9), to: W(p[0] + dx * 7, 3.4, p[1] + dz * 7), look: W(p[0], .2, p[1]), sec: 40 }); }
  else if (i === 1) B.film.start({ from: W(LAD[0] - 2.6, 2.1, LAD[1] - 3.3), to: W(LAD[0] - 1.6, 1.45, LAD[1] - 2.2), look: W(LAD[0], .72, LAD[1]), sec: 40 });
  else B.film.start({ from: W(4.6, 4.6, 43), to: W(3.6, 3.4, 45.2), look: W(3.4, .5, 55), sec: 40 });
}
// 撐篙的老槳頭：一條小舢板從東邊靠過來
function puntTick(dt, on) {
  const s = MD.live, L = ES.figures; if (!on || !s) { if (punt) { const i = L.indexOf(punt.man); if (i >= 0) L.splice(i, 1); if (punt.boat) punt.boat.hide = true; punt = null; } return; }
  const m = B.live(); if (!punt) { if (!m || !m.punt) return; punt = { boat: m.punt, man: ES.figure({ x: s.x, y: s.y, z: s.z, yaw: -PI / 2, look: 'man,old,patched,brown,douli,short', tag: 'punt', seed: .4 }) }; L.push(punt.man); puntT = 0; }
  puntT += dt; const u = sst(0, PUNT.sec, puntT), x = lerp(PUNT.from[0], PUNT.to[0], u), z = lerp(PUNT.from[1], PUNT.to[1], u); punt.boat.hide = false; B.put(punt.boat, x, -1.17 + .03 * sin(XX.time * 1.7), z, PI); punt.man.x = s.x + x + 1.1; punt.man.z = s.z + z; punt.man.y = s.y - .98; punt.man.yaw = -PI / 2;
  if (u < 1 && rnd() < dt * 9) B.splash(s.x + x + 2.6, s.y - 1.2, s.z + z + (rnd() - .5), .25);
}
const LINES = g => [['', '眼裡的紅慢慢退了。它沉回水底，像睡著一樣。', 5], ['後生', '「我娃也這麼大。我就……抱了一會兒，沒想偷。」', 5], ['老槳頭', '「回來了！衣裳回來了！」' + (g && !g.wet ? '「連一點水都沒沾。」' : ''), 4.4]];
function showLad(on) {
  const L = ES.figures; if (!L) return; const s = MD.live;
  if (on && !lad && s) { lad = ES.figure({ T: { model: 'szLad', hover: 0, spawnT: 0 }, x: s.x + 2.2, y: s.y, z: s.z + 46, yaw: PI + .5, r: .4, h: 1.2, sc: 1, alive: true }); L.push(lad); }
  else if (!on && lad) { const i = L.indexOf(lad); if (i >= 0) L.splice(i, 1); lad = null; }
}
XX.on('modiLeave', () => { showLad(false); puntTick(0, false); E = null; sunk = null; });
function endingTick(dt, T) {
  const m = B.live(); if (!T.won) { if (lad) showLad(false); puntTick(dt, false); if (m && m.chest) m.chest.hide = true; return; }
  showLad(true); if (m && m.chest) m.chest.hide = !T.keep.said; puntTick(dt, !!T.keep.said || !!E && E.i >= 3);
  if (T.keep.said) return; if (!E) E = { t: 0, i: 0, next: 2.4 };      // 接回來時黑幕還沒收，第一句晚一點說
  E.t += dt; const g = XX.shuizhai && XX.shuizhai.bag(), L = LINES(g);
  if (!E.shot) { E.shot = 1; if (!B.film.on && !B.film.skipped) endShot(0); }      // 重新整理回來：鏡頭重新架起
  { const W_ = B.W(), k = W_ && W_.saying ? L.findIndex(l => l[1] === W_.text) : -1; if (k > (E.cut | 0) && !B.film.skipped) { E.cut = k; endShot(k); } if (k >= 0) E.seen = Math.max(E.seen | 0, k + 1); }      /* 鏡頭跟著畫面上那一句換，不搶在字前面 */
  if (E.t >= E.next && !B.saying() && ((E.seen | 0) >= E.i || E.t > E.next + 15)) {      /* 上一句真的上過畫面才往下 */ if (E.i < L.length) { const [n, t, sec] = L[E.i++]; B.say(n, t, sec); E.next = E.t + sec + .7; if (E.i === 3) B.sfx('win', null); } else { T.keep.said = 1; MD.note(); E = null; B.film.end(); MD.announce(); } }
}
XX.on('enemyKilled', e => {
  if (!e || !e.md || e.type !== 'sz_jiao') return; const T = MD.run, s = MD.live; if (e.J) e.J.bound = 0; e.szLie = 0; if (TL && TL.e) ES.remove(TL.e); TL = null; shipBale(true); FL = null; { const box = document.getElementById('xhToasts'); if (box) box.textContent = ''; }      /* 打法的小提示不壓在收尾的話上 */ B.sfx('low', e.x, e.z, 1.4); B.sfx('splash', e.x, e.z, 1.4); B.shake(.4, e.x, e.z); B.splash(e.x, s.y - 1.2, e.z, 3); if (XX.cam) XX.cam.least = 0;
  sunk = [e.x - s.x, e.z - s.z]; { const W_ = B.W(); if (W_ && W_.hush) W_.hush(); } endShot(0);
});
let beat = 0;
function tick(dt, T) {
  const s = MD.live; if (!s) return;
  if (JE && !XX.enemies.includes(JE)) { if (!JE.alive) { /* 沉完了 */ } JE.J = null; JE = null; const m = B.live(); if (m && !T.won) for (const q of m.chain) q.hide = true; }
  if (JE) jiaoTick(JE, dt, T);
  showChains(); endingTick(dt, T);
  // 水底那一聲牛吼，越走越近越響
  if (!T.won && T.done.has('tou') && !(JE && JE.J && JE.J.rise > 0) && (groanT -= dt) <= 0) { groanT = 6.5; const d = hyp(P.x - s.x - HALL.x, P.z - s.z - HALL.z); B.sfx('low', s.x, s.z + 50, clamp(1.3 - d / 70, .4, 1.2)); }
}
XX.onReady(() => {
  MD.floor('shuizhai', 2, {
    warm: ['sz_jiao', 'sz_tail'], chest: { x: 4.5, z: 47, when: run => !!run.keep.said },
    groups: [{ id: 'jiao', mid: true }, { id: 'er', list: [['sz_er', 1, { scale: 1.18 }]] }],      // 不讓底座在牠倒下時自己結算：收尾由這裡記帳、演完才報
    enter: run => { floorEnter(run); if (run.won && !run.keep.said && Array.isArray(run.keep.got)) run.got = run.keep.got;      // 演到一半重新整理：帶回來的那張單子照樣拿得出來
       try { KIT.want('szJiao'); KIT.want('szTail'); KIT.want('szLad'); } catch (e) { /* kit */ } },
    tick, fall: (T, why) => { if (why === 'dead') reset(); },      // 可按的東西進層時登記過了，不再登記一次
    clear: (G, T) => { if (G.id !== 'jiao') return; MD.finish(null, { quiet: true }); if (T.got) { T.keep.got = T.got; MD.note(); } }
  });
  // 收尾演著的時候，別的小字先收著（規矩那一份也可能寫了 quiet：兩個都算）
  XX.on('modiEnter', (id, f, run) => { if (id !== 'shuizhai' || f !== 2) return; const F = run.F; if (F.szQuiet) return; F.szQuiet = 1; const q = F.quiet; F.quiet = r => r.won && !r.keep.said || B.film.on || !!(q && q(r)); });
}, 'szBoss:jiao');
