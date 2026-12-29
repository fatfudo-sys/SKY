// 99-sx-fb-b3-4-river.js — 河上趕水賊：打通〈汴河水寨〉之後，可以一再回到河上的限時活動。說明：docs/modules/fuben-shuizhai.md「首領與河上」
//   一百八十秒。水賊的船從四個斜角靠過來（先聽見槳聲、看見水痕），人跳上浮台。趕走一個 +1；按住 1 秒割斷停船的纜，船漂走 +3；
//   冬衣被搶下水 -2（打他一下就放下）。最後三十秒大船帶著刀頭來。隨時可以「收手」離開，不算成績，什麼也不少。
//   賞每天只算最好的一次：升到更高一級時補差額。倒下：人回船上、接著打（時間不走）。重新整理：剩下的時間與分數接著算。
//   另開一座小地城 'bianhe'（不是副本，不佔週箱，也不動水寨的存點）。
const XX = window.XX, MD = XX && XX.modi, FB = XX && XX.fuben, ES = XX && XX.enemySys, C = XX && XX.combat, B = XX && XX.szBoss, K = XX && XX.qzKit; if (!MD || !MD.floor || !FB || !FB.def || !ES || !C || !B || !K) return;
const P = S.player, M = K.M, rnd = Math.random, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, atan2 = Math.atan2, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, { clamp, lerp, sst } = B;
const RV = B.river = { tune: { sec: 180, medals: [15, 28, 40], steal: 2, cut: 3, warn: 2, first: 5, every: [11.5, 7.5], cap: { low: 8, med: 9, high: 9 }, lastAt: 30, walk: 4 } };
const Q = RV.tune, NAMES = ['', '銅', '銀', '金'];
const R0 = 16, BERTH = [PI * .25, PI * .75, -PI * .75, -PI * .25].map(a => ({ a, sx: sin(a), sz: cos(a), px: sin(a) * (R0 - .7), pz: cos(a) * (R0 - .7) }));
const PILE = [[0, 1.6], [-2.6, -1.2], [2.6, -1.2]];

// ================= 存檔：今天領到第幾級、最好幾分 =================
const sv = () => { let v = XX.save.get('szRiver', null); if (!v || typeof v !== 'object') v = { v: 1 }; if (!v.best || typeof v.best !== 'object') v.best = {}; if (v.day !== FB.day()) { v.day = FB.day(); v.paid = 0; } v.paid = clamp(v.paid | 0, 0, 3); return v; };
const put = v => XX.save.set('szRiver', v); RV.save = sv;
const tierOf = s => s >= Q.medals[2] ? 3 : s >= Q.medals[1] ? 2 : s >= Q.medals[0] ? 1 : 0;
function pay(tier) {
  const v = sv(), got = []; if (tier <= v.paid) return got; const from = v.paid; v.paid = tier; put(v);      // 先記帳再給
  const p = MD.power(MD.floor('bianhe', 1), 0), E = XX.realm && XX.realm.E ? XX.realm.E(p) : 0, TL = XX.townLife; let st = 0, xp = 0, mat = 0;
  for (let t = from + 1; t <= tier; t++) { st += t === 1 ? Math.round(200 + 8 * p) : 200; if (t > 1) xp += Math.round(E * 2); if (t === 3) mat = 1; }
  if (st) { C.addStones(st); got.push('靈石 ' + st); } try { const x = xp && XX.realm.gain(xp, 'boss'); if (x) got.push('修為 ' + x); } catch (e) { XX.logErr('river.xp', e); }
  if (mat && TL) try { TL.give('it_51', 1); got.push((TL.items && TL.items.it_51 && TL.items.it_51.name || '材料') + ' ×1'); } catch (e) { XX.logErr('river.mat', e); }
  try { if (C.save) C.save(); } catch (e) { XX.logErr('river.save', e); } return got;
}

// ================= 畫面上的時間、分數、收手 =================
let hud = null, hudT = null, hudB = null, shown = '';
function mkHud() {
  if (hud) return; document.head.insertAdjacentHTML('beforeend', '<style>#szRv{position:fixed;left:50%;top:148px;transform:translateX(-50%);display:none;align-items:center;gap:12px;padding:5px 8px 5px 16px;border-radius:4px;background:rgba(18,16,15,.74);border-bottom:1px solid rgba(222,190,120,.6);color:#f3e6c8;font-size:15px;z-index:31;white-space:nowrap}#szRv.on{display:flex}@media (max-height:520px){#szRv{top:128px;font-size:13px}}#szRv b{font-size:19px;color:#ffd98a;font-weight:600}#szRv button{min-width:56px;min-height:36px;border-radius:4px;border:1px solid rgba(232,150,110,.7);background:rgba(84,36,26,.8);color:#ffe4d0;font:inherit;cursor:pointer;pointer-events:auto}body.wg-film #szRv{display:none}</style>');
  hud = document.createElement('div'); hud.id = 'szRv'; hudT = document.createElement('span'); hudB = document.createElement('button'); hudB.type = 'button'; hudB.textContent = '收手'; hud.append(hudT, hudB); document.body.appendChild(hud);
  hudB.addEventListener('pointerdown', e => e.stopPropagation()); hudB.addEventListener('click', e => { e.stopPropagation(); hudB.blur(); RV.stop(); });
}
const showHud = on => { if (!hud) { if (!on) return; mkHud(); } hud.classList.toggle('on', !!on); };
function hudText() { const left = Math.ceil(R.left), t = (left / 60 | 0) + ':' + String(left % 60).padStart(2, '0'), s = R.score, tier = tierOf(s), next = Q.medals[tier]; const h = t + '　<b>' + s + '</b> 分　' + (tier ? NAMES[tier] : '') + (next ? '<small>（' + NAMES[tier + 1] + ' ' + next + '）</small>' : ''); if (h !== shown) hudT.innerHTML = shown = h; }

// ================= 船 =================
const WOOD = [.27, .19, .13], DK = [.15, .11, .08], ROPE = [.50, .39, .22];
function hull(b, lod, L, W, H) {      // +z 是船頭
  const n = lod ? 6 : 12, prof = t => { const w = W * Math.pow(max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 2.4)), .6) * .5 + .05, y = H * (.55 + .55 * Math.pow(Math.abs(t * 2 - 1), 3)); return [(t - .5) * L, y, w]; };
  for (let i = 0; i < n; i++) { const a = prof(i / n), c = prof((i + 1) / n); for (const s of [1, -1]) { for (let k = 0; k < 3; k++) { const f = q => -.2 + (q[1] + .2) * k / 3, g = q => -.2 + (q[1] + .2) * (k + 1) / 3, w0 = .62 + .38 * k / 3, w1 = .62 + .38 * (k + 1) / 3, A = [s * a[2] * w0, f(a), a[0]], Bp = [s * c[2] * w0, f(c), c[0]], Cp = [s * c[2] * w1, g(c), c[0]], E = [s * a[2] * w1, g(a), a[0]]; b.mat(M.WOOD, k === 1 ? WOOD : [.22, .16, .11], 1).aux(0); if (s > 0) b.face(Bp, A, E, Cp); else b.face(A, Bp, Cp, E); }
        b.mat(M.WOOD, DK, 1); b.beam([s * a[2], a[1], a[0]], [s * c[2], c[1], c[0]], .09, .07); }
    b.mat(M.PLANK, [.31, .24, .17], 1); b.face([-a[2] * .66, .04, a[0]], [-c[2] * .66, .04, c[0]], [c[2] * .66, .04, c[0]], [a[2] * .66, .04, a[0]]); }
}
// 水賊的船：舷高過浮台、桅上一面補丁帆、船尾一盞大紙燈籠、舷邊一道淺色的壓條（夜裡看得出船形）
const sailOn = (b, lod, z, y0, w, h) => { b.mat(M.CLOTH, [.56, .36, .24], 1).aux(0); const A_ = [-w, y0, z], B_ = [w, y0 + .1, z], C_ = [w * .85, y0 + h, z - .06], D_ = [-w * .85, y0 + h - .12, z - .06]; b.face(A_, B_, C_, D_); b.face(B_, A_, D_, C_); b.mat(M.CLOTH, [.70, .15, .10], 1); b.box(w * .1, y0 + h * .35, z + .02, w * .9, h * .22, .02, {}); b.mat(M.BAMBOO, [.62, .48, .26], 1); for (let i = 0; i <= 3; i++) { const y = y0 + i * h / 3 - (i === 3 ? .06 : 0); b.beam([-w * 1.05, y, z + .03], [w * 1.05, y + .08, z + .03], .06, .06); } };
const smallBoat = (b, lod) => { hull(b, lod, 5.4, 2.0, 1.3); b.mat(M.PLANK, [.70, .56, .34], 1).aux(0); for (const x of [-.92, .92]) b.beam([x, .84, -1.7], [x, .84, 1.7], .12, .09); b.mat(M.PLANK, [.34, .26, .18], 1); b.box(0, .52, 0, 1.7, .09, 3.2, {});
  b.mat(M.BARK, DK, 1); b.pole([0, .2, -.7], [0, 3.9, -.7], .085, .06, 7, 2); if (lod === 3) return; sailOn(b, lod, -.66, 1.75, .92, 1.85);
  b.mat(M.BAMBOO, [.45, .36, .20], 1); b.pole([0, .6, -2.3], [0, 2.3, -2.15], .045, .035, 6); b.mat(M.GLOW, [1.0, .55, .16], .95).aux(0); b.lathe(0, 1.85, -2.0, [[.06, 0], [.2, .1], [.22, .28], [.07, .44]], 9); b.mat(M.GLOW, [.9, .2, .08], .9); b.lathe(0, 1.0, 2.55, [[.04, 0], [.11, .07], [.04, .22]], 8); };
B.smallBoat = smallBoat;
const bigBoat = (b, lod) => { hull(b, lod, 9.5, 3.0, 1.55); b.mat(M.PLANK, [.70, .56, .34], 1).aux(0); for (const x of [-1.38, 1.38]) b.beam([x, 1.0, -2.9], [x, 1.0, 2.9], .14, .1); b.mat(M.PLANK, [.34, .26, .18], 1); b.box(0, .62, 0, 2.6, .09, 5.6, {}); b.mat(M.BARK, DK, 1).aux(0); b.pole([0, 0, -.6], [0, 5.4, -.6], .11, .07, 8, 2); if (lod === 3) return; b.beam([-1.5, 4.9, -.6], [1.5, 5.1, -.6], .07, .07); b.mat(M.MATTING, [.20, .14, .11], 1); for (let i = 0; i < 5; i++) { const y = 2.0 + i * .57, w = 1.35 - i * .03, s = .05 * sin(i * 2.1); const A = [-w, y, -.52 + s], Bp = [w, y + .06, -.52 - s], Cp = [w - .06, y + .55, -.52], E = [-w + .06, y + .5, -.52]; b.face(A, Bp, Cp, E); b.face(Bp, A, E, Cp); b.mat(M.BAMBOO, [.42, .32, .18], 1); b.beam([-w, y, -.55], [w, y + .06, -.55], .05, .05); b.mat(M.MATTING, [.20, .14, .11], 1); }
  b.mat(M.CLOTH, [.42, .09, .07], 1); b.face([0, 5.4, -.6], [1.0, 5.2, -.62], [.85, 4.75, -.62], [0, 4.8, -.6]); b.face([1.0, 5.2, -.6], [0, 5.4, -.58], [0, 4.8, -.58], [.85, 4.75, -.6]); b.mat(M.PAPER, [.76, .34, .12], 1); for (const s of [1, -1]) b.lathe(s * .9, .95, -3.6, [[.05, 0], [.15, .09], [.16, .24], [.05, .36]], 10); };
const ropeCoil = (b, lod) => { b.mat(M.BARK, [.25, .19, .13], 1).aux(0); b.pole([0, -1.7, 0], [0, 1.05, 0], .2, .16, lod ? 8 : 12, 2); b.mat(M.CLOTH, ROPE, 1); for (let i = 0; i < 4; i++) b.lathe(0, .52 + i * .08, 0, [[.18, 0], [.23, .04], [.18, .08]], lod ? 8 : 14); if (lod < 2) b.lathe(.34, 0, .1, [[.16, 0], [.24, .05], [.16, .1]], 12); };

// ================= 一回合 =================
let R = null; RV.state = () => R;
const T0 = () => { const T = MD.run; return T && T.F.dun.id === 'bianhe' ? T : null; };
function clearFoes() { for (const e of XX.enemies.slice()) if (e.md) ES.remove(e); }
function begin(T, fresh) {
  const k = T.keep; if (fresh) { k.t = Q.sec; k.s = 0; k.b = 9; k.cut = 0; k.off = 0; k.lost = 0; k.big = 0; T.won = false; }
  const m = MD.live && MD.live.szRiver; R = { left: k.t > 0 ? k.t : Q.sec, score: k.s | 0, bales: k.b == null ? 9 : k.b | 0, next: Q.first, boats: [], n: 0, big: !!k.big, saveT: 2, over: false, m, turn: 0 };
  if (m) { m.boats.forEach(q => q.hide = true); m.big.hide = true; m.ropes.forEach(q => q.hide = true); showBales(); } T.got = null; showHud(true); shown = ''; hudText(); MD.note();
}
const showBales = () => { const m = R && R.m; if (m) m.bales.forEach((q, i) => q.hide = i >= R.bales); };
const add = (n, x, z, why) => { R.score = max(0, R.score + n); const T = T0(); if (T) T.keep.s = R.score; if (x != null) B.float({ x, y: MD.ground(P.x, P.z), z, h: 1.4 }, (n > 0 ? '+' : '') + n + (why ? ' ' + why : ''), n > 0 ? '#ffe2a4' : '#ff9a7a', 1.15); };
const liveFoes = () => XX.enemies.filter(e => e.md && e.alive).length;
const capNow = () => Q.cap[typeof qName === 'string' ? qName : 'med'] || 12;
function launch(big) {
  const s = MD.live, used = new Set(R.boats.map(b => b.i)), L = [0, 1, 2, 3].filter(i => !used.has(i)); if (!L.length) return false; L.sort((a, b) => hyp(P.x - s.x - BERTH[b].px, P.z - s.z - BERTH[b].pz) - hyp(P.x - s.x - BERTH[a].px, P.z - s.z - BERTH[a].pz));
  const i = L[rnd() * min(3, L.length) | 0], e = BERTH[i], mesh = big ? R.m.big : R.m.boats[i]; mesh.hide = false; const boat = { i, big, mesh, st: 'come', t: 0, d: 24 }; R.boats.push(boat); R.n++; B.sfx('oar', s.x + e.px, s.z + e.pz, big ? 1.3 : 1); if (big) { B.sfx('horn', s.x + e.px, s.z + e.pz); B.say('老槳頭', '大船！刀頭在上面！', 3); }
  return true;
}
function board(boat) {
  const s = MD.live, e = BERTH[boat.i], room = capNow() - liveFoes(); const L = boat.big ? ['sz_big', 'sz_knife', 'sz_hook', 'sz_carry'] : R.n <= 3 ? ['sz_knife', 'sz_knife'] : R.n % 3 === 0 ? ['sz_knife', 'sz_carry', 'sz_hook'] : R.n % 2 ? ['sz_knife', 'sz_knife', 'sz_carry'] : ['sz_knife', 'sz_hook'];
  L.slice(0, max(0, room)).forEach((t, k) => { const off = (k - (L.length - 1) / 2) * .2, a = e.a + off, x = s.x + sin(a) * (R0 - 1.3), z = s.z + cos(a) * (R0 - 1.3); const f = MD.spawn(t, x, z, { hpK: Q.hpK }); if (!f) return; f.exp = 0; f.stones = 0; f.noDrop = true; f.szHop = .55 + k * .12; f.szFrom = [s.x + sin(a) * (R0 + 2.2), s.z + cos(a) * (R0 + 2.2)]; f.szTo = [x, z]; f.takeHit = rimHit; f.x = f.gx = f.szFrom[0]; f.z = f.gz = f.szFrom[1]; ES.aggro(f); });
  B.splash(s.x + e.px * 1.08, s.y - 1.2, s.z + e.pz * 1.08, .9);
}
// 在台邊挨了重的一下：整個人翻下水，也算趕走
function rimHit(dmg) {
  const s = MD.live; if (R && !R.over && s && this.alive && !(this.szHop > 0) && dmg < this.hp && dmg > this.hpMax * .2) { const d = hyp(this.x - s.x, this.z - s.z); if (d > R0 - 2.2 && d < R0 + 1 && d > hyp(P.x - s.x, P.z - s.z) + .5) { this.szGone = 'rim'; } }
  if (this.szCarry) drop(this); return dmg;
}
function gone(f) {      // 翻下水游走
  B.sfx('splash', f.x, f.z); const s = MD.live, a = atan2(f.x - s.x, f.z - s.z), r = max(R0 + 1.2, hyp(f.x - s.x, f.z - s.z) + 1.5); B.splash(s.x + sin(a) * r, s.y - 1.2, s.z + cos(a) * r, 1.3); if (f.szCarry) drop(f); ES.remove(f);
}
function drop(f) { if (!f.szCarry) return; f.szCarry = false; f.szWait = 1.4; if (R) { R.bales = min(9, R.bales + 1); const T = T0(); if (T) T.keep.b = R.bales; showBales(); } B.float(f, '放下了', '#bfe8ff', 1); }
function carryDrive(e, dt) {
  const s = MD.live; if (!s || !R || R.over || e.szHop > 0 || e.state !== 'chase' && e.state !== 'idle') return !!(e.szHop > 0);
  if (e.szWait > 0) { e.szWait -= dt; return true; } const sp = 3.2;
  let tx, tz; if (e.szCarry) { tx = e.szTo[0]; tz = e.szTo[1]; } else { if (R.bales <= 0) return false; let best = 0, bd = 1e9; PILE.forEach((p, i) => { const d = hyp(e.x - s.x - p[0], e.z - s.z - p[1]); if (d < bd) { bd = d; best = i; } }); tx = s.x + PILE[best][0]; tz = s.z + PILE[best][1]; }
  const dx = tx - e.x, dz = tz - e.z, d = hyp(dx, dz);
  if (d < (e.szCarry ? .5 : 1.4)) {
    if (!e.szCarry) { e.szPick = (e.szPick || 0) + dt; if (e.szPick > .8) { e.szPick = 0; e.szCarry = true; R.bales--; const T = T0(); if (T) T.keep.b = R.bales; showBales(); B.sfx('creak', e.x, e.z); B.float(e, '搶冬衣！', '#ff9a7a', 1.2); B.hint('steal', '有人扛走了冬衣。打他一下，他就放下。'); } }
    else { e.szCarry = false; add(-Q.steal, e.x, e.z, '冬衣'); const T = T0(); if (T) T.keep.lost = (T.keep.lost | 0) + 1; R.bales = min(9, R.bales + 1); showBales(); gone(e); }      // 一包落水，老槳頭撈回來
    return true;
  }
  // 扛著走到台邊大約四秒
  const v = e.szCarry ? min(sp, max(1.6, hyp(e.szTo[0] - s.x, e.szTo[1] - s.z) / Q.walk)) : sp, nx = e.x + dx / d * v * dt, nz = e.z + dz / d * v * dt; if (MD.path.free(nx, nz)) { e.x = e.gx = nx; e.z = e.gz = nz; } else return false; e.yaw = atan2(dx, dz); e.mv = 1; e.ph = (e.ph || 0) + v * dt / 1.9;
  if (e.szCarry) { B.ring(e.x, e.z, .7, .16, [1, .45, .2], .75); } return true;
}
function boatsTick(dt, T) {
  const s = MD.live;
  for (let j = R.boats.length - 1; j >= 0; j--) { const q = R.boats[j], e = BERTH[q.i], stop = R0 + (q.big ? 2.0 : 1.3); q.t += dt;
    if (q.st === 'come') { const u = clamp(q.t / (Q.warn + 1.2), 0, 1); q.d = lerp(26, stop, sst(0, 1, u)); if (rnd() < dt * 20) B.bubble(s.x + e.sx * (q.d + 2.4), s.y - 1.15, s.z + e.sz * (q.d + 2.4), .7); B.ring(s.x + e.sx * (R0 - 1.3), s.z + e.sz * (R0 - 1.3), 1.9, .12, [1, .5, .25], .35 + .25 * sin(q.t * 9)); B.line([[s.x + e.sx * (q.d + 2.6), s.z + e.sz * (q.d + 2.6)], [s.x + e.sx * (q.d + 5.5), s.z + e.sz * (q.d + 5.5)], [s.x + e.sx * (q.d + 9), s.z + e.sz * (q.d + 9)]], .5, [.6, .75, .9], .35 * (1 - u), s.y + .05 - MD.ground(P.x, P.z) - 1.2);
      for (const sd of [-1, 1]) B.line([[s.x + e.sx * (q.d + 2.4) + e.sz * sd * .8, s.z + e.sz * (q.d + 2.4) - e.sx * sd * .8], [s.x + e.sx * (q.d + 5) + e.sz * sd * 1.6, s.z + e.sz * (q.d + 5) - e.sx * sd * 1.6], [s.x + e.sx * (q.d + 8.5) + e.sz * sd * 2.8, s.z + e.sz * (q.d + 8.5) - e.sx * sd * 2.8]], .22, [.75, .86, .95], .7 * (1 - u * .6), s.y - 1.1 - MD.ground(s.x, s.z));
      B.arrow('boat' + q.i, s.x + e.sx * (R0 - .7), s.y + 1.2, s.z + e.sz * (R0 - .7), q.big ? '大船' : '有船');
      if (u >= 1) { q.st = R.boats.filter(o => o.st === 'moor').length >= 3 ? 'leave' : 'moor'; q.t = 0; B.sfx('thud', s.x + e.px, s.z + e.pz, .7); board(q); } }
    else if (q.st === 'moor') { q.d = stop + .08 * sin(XX.time * 1.6 + q.i); const rx = s.x + e.sx * (R0 - .7), rz = s.z + e.sz * (R0 - .7); B.line([[rx, rz], [(rx + s.x + e.sx * (q.d + .2)) / 2, (rz + s.z + e.sz * (q.d + .2)) / 2], [s.x + e.sx * (q.d - .1), s.z + e.sz * (q.d - .1)]], .17, [1, .80, .42], .95, .62); B.ring(rx, rz, .75 + .1 * sin(XX.time * 4), .14, [1, .82, .42], .8); if (hyp(P.x - rx, P.z - rz) > 3) B.arrow('boat' + q.i, rx, s.y + 1.2, rz, '纜繩'); if (rnd() < dt * 8) B.part(rx + rnd() * .3 - .15, s.y + 1.3 + rnd() * .3, rz + rnd() * .3 - .15, 0, .35, 0, [1, .82, .4], .05, .7, 1); }
    else { q.d += dt * (q.st === 'cut' ? 3.4 : 2.2); if (q.d > 30) { q.mesh.hide = true; R.boats.splice(j, 1); continue; } }
    const side = q.st === 'cut' ? (q.d - stop) * .25 : 0; q.mesh.x = s.x + e.sx * q.d + e.sz * side; q.mesh.z = s.z + e.sz * q.d - e.sx * side; q.mesh.y = s.y - .98 + .06 * sin(XX.time * 1.9 + q.i * 2); q.mesh.yaw = e.a + PI + (q.st === 'come' ? 0 : PI / 2 * sst(0, 1.2, q.st === 'moor' ? q.t : 9)) + side * .1;      // 靠好了打橫
  }
}
function cut(i) {
  const q = R && R.boats.find(b => b.i === i && b.st === 'moor'), W = B.W(); if (!q || !W) return; const e = BERTH[i], s = MD.live;
  W.hold({ x: s.x + e.px, z: s.z + e.pz, sec: 1, done: () => { if (!R || R.over || q.st !== 'moor') return; q.st = 'cut'; q.t = 0; const T = T0(); if (T) T.keep.cut = (T.keep.cut | 0) + 1; B.sfx('cut', s.x + e.px, s.z + e.pz); add(Q.cut, s.x + e.px, s.z + e.pz, '割纜'); B.splash(s.x + e.sx * (R0 + 1), s.y - 1.2, s.z + e.sz * (R0 + 1), .8); } });
}
function finish(T) {
  R.over = true; const s = MD.live; for (const e of XX.enemies.slice()) if (e.md && e.alive) gone(e); for (const q of R.boats) if (q.st !== 'cut') { q.st = 'leave'; q.t = 0; }
  const v = sv(), score = R.score, tier = tierOf(score), dif = MD.DIF[T.dif].name, rec = score > (v.best[T.dif] | 0); if (rec) v.best[T.dif] = score; put(v);
  const got = pay(tier), full = !got.length && tier && sv().paid >= tier; T.won = true; T.keep.t = 0; T.got = got; MD.note(); showHud(false); B.sfx('win', null);
  const line = tier === 3 ? '這一陣子，他們不敢回來了。' : tier === 2 ? '河面清靜了。老槳頭朝你點了點頭。' : tier === 1 ? '他們退了。夜裡還是要留一盞燈。' : '他們還在蘆葦裡晃。改天再來。';
  R.result = { score, tier, got, line };
  try { XX.ui.talk({ id: 'szriver', instant: true, seal: '河', name: '河上趕水賊', title: score + ' 分' + (tier ? '・' + NAMES[tier] : ''), text: line + '\n\n' + (got.length ? '帶回來的：' + got.join('、') : tier ? (sv().paid >= 3 ? '今天的賞領完了。' : full ? '這一級今天領過了。分數再高一級，還有賞。' : '') : '滿 ' + Q.medals[0] + ' 分才有賞。') + '\n' + dif + '・最好 ' + (v.best[T.dif] | 0) + ' 分' + (rec ? '（新的）' : ''), choices: [{ label: '回岸上', pri: true, act: () => { MD.leave(); return null; } }, { label: '再趕一回', act: () => { const q = T0(); if (q) begin(q, true); return null; } }] }); } catch (e) { XX.logErr('river.talk', e); }
}
RV.stop = () => { const T = T0(); if (!T || !R) return; const over = R.over; R.over = true; for (const e of XX.enemies.slice()) if (e.md) ES.remove(e); T.won = true; MD.note(); showHud(false); MD.leave(over ? '' : '收手了。這一回不算。'); };

function tick(dt, T) {
  const s = MD.live; if (!s || !s.szRiver) return; if (!R) { if (T.won && !XX.player.dead) MD.leave('河上的事已經了了。'); return; } R.m = s.szRiver;
  boatsTick(dt, T);
  for (const e of XX.enemies.slice()) {
    if (!e.md) continue; e.stuck = 0;
    if (e.szHop > 0) { e.szHop -= dt; const u = clamp(1 - e.szHop / .55, 0, 1), x = lerp(e.szFrom[0], e.szTo[0], u), z = lerp(e.szFrom[1], e.szTo[1], u); e.x = e.gx = x; e.z = e.gz = z; e.air = e.szHop > 0 ? sin(u * PI) * 1.5 : 0; e.cdG = max(e.cdG || 0, (ES.net && ES.net.now ? ES.net.now() : XX.time) + .4); }
    if (e.szGone && e.alive) { e.szGone = 0; add(1, e.x, e.z, '下水'); T.keep.off = (T.keep.off | 0) + 1; gone(e); }
    else if (e.szCarry && e.alive) { const b = R.m.bales[9]; if (b) { b.hide = false; b.x = e.x; b.y = e.y + 1.55; b.z = e.z; b.yaw = e.yaw + PI / 2; } }
  }
  if (!XX.enemies.some(e => e.md && e.szCarry && e.alive) && R.m.bales[9]) R.m.bales[9].hide = true;
  if (R.over) return; if (T.dead || XX.player.dead) return;
  R.left = max(0, R.left - dt); T.keep.t = R.left;
  if ((R.next -= dt) <= 0) { if (R.left > 8 && capNow() - liveFoes() >= 2 && launch(false)) R.next = lerp(Q.every[1], Q.every[0], R.left / Q.sec); else R.next = 1.2; }
  if (!R.big && R.left <= Q.lastAt && R.left > 6 && launch(true)) { R.big = true; T.keep.big = 1; }
  hudText(); if ((R.saveT -= dt) <= 0) { R.saveT = 2; MD.note(); }
  if (R.left <= 0) finish(T);
}
XX.on('enemyKilled', e => { if (!R || R.over || !e || !e.md || !T0()) return; if (e.szCarry) drop(e); const T = T0(); T.keep.off = (T.keep.off | 0) + 1; add(1, e.x, e.z); e.szSwim = 1.3; swim.push(e); });
const swim = [];      // 打暈的過一會兒翻身下水游走
XX.reg('tick', function szSwim(dt) { for (let i = swim.length - 1; i >= 0; i--) { const e = swim[i]; e.szSwim -= dt; if (e.szSwim > 0) continue; swim.splice(i, 1); if (XX.enemies.includes(e) && MD.live) gone(e); } });
XX.on('modiLeave', id => { if (id !== 'bianhe') return; R = null; swim.length = 0; showHud(false); });

// ================= 蓋出這一層 =================
const reed = (o, x, z, r) => o.add({ x, z, r: r + 1, noSh: true, fn(b, lod) { if (lod === 3) return; const q = o.rng((x * 7.3 + z * 1.9 + 200) % 1), n = Math.round(r * r * (lod === 2 ? 5 : lod === 1 ? 8 : 14)), wy = -1.2; for (let i = 0; i < n; i++) { const a = q() * TAU, d = Math.sqrt(q()) * r, X = x + cos(a) * d, Z = z + sin(a) * d, H = 1.3 + q() * 1.5, lx = (q() - .5) * .5, lz = (q() - .5) * .5, w = .035 + q() * .03, k = .7 + q() * .6, c = cos(a * 3) * w, s = sin(a * 3) * w, A = [X - c, wy - .1, Z - s], Bp = [X + c, wy - .1, Z + s], Tp = [X + lx, wy + H, Z + lz]; b.mat(M.LEAF, [.20 * k, .27 * k, .14 * k], 1).aux(0); b.tri(A, Bp, Tp, 0, 0, 1); b.tri(Bp, A, Tp, 0, 0, 1); if (lod === 0 && i % 5 === 0) { b.mat(M.STRAW, [.46, .34, .20], 1); b.beam(Tp, [Tp[0] + lx * .3, Tp[1] + .24, Tp[2] + lz * .3], .045, .045); } } } });
function build(o) {
  const s = o.slot, m = s.szRiver = { boats: [], ropes: [], bales: [] };
  const mv = (q, r, fn) => o.mover({ x: q[0], y: q[1], z: q[2], r, far: 80, solid: false, build: fn });
  for (let i = 0; i < 4; i++) { const b = mv([BERTH[i].sx * 24, -1.16, BERTH[i].sz * 24], 4, smallBoat); b.hide = true; m.boats.push(b); }
  m.big = mv([24, -1.16, 24], 7, bigBoat); m.big.hide = true;
  const L = XX.shuizhai && XX.shuizhai.look.bale;
  const bale = i => (b, lod) => { if (L) return L(b, lod, { s: .84 + .09 * (i % 3), k: [.15, .7, .45, .9, .25, .6, .8, .35, .55][i % 9] }); b.mat(M.CLOTH, [.17, .24, .42], 1).aux(0); b.box(0, 0, 0, .92, .56, .72, { ch: .17 }); b.mat(M.CLOTH, [.52, .46, .32], 1); b.box(.36, .38, .2, .26, .24, .34, { ch: .07 }); b.mat(M.CLOTH, ROPE, 1); b.box(-.18, -.01, 0, .06, .60, .76, {}); b.box(.2, -.01, 0, .06, .60, .76, {}); b.box(0, -.01, 0, .96, .60, .06, {}); };
  // 三堆，一堆三包：兩包並排、一包壓在上面
  const at = []; for (const [px, pz] of PILE) at.push([px - .48, 0, pz], [px + .48, 0, pz + .08]); for (const [px, pz] of PILE) at.push([px, .55, pz]);
  at.forEach((p, i) => { const b = mv(p, 1.2, bale(i)); b.yaw = (i * 2.4 % 1 - .5) * .7; m.bales.push(b); }); const c = mv([0, -9, 0], 1.2, bale(3)); c.hide = true; m.bales.push(c);
  for (const e of BERTH) o.at(e.sx * (R0 - .55), e.sz * (R0 - .55), e.a, ropeCoil, { r: 2 });
  for (const l of o.F.fires) { const gy = o.h(l.x, l.z); o.at(l.x, l.z, 0, (b, lod) => { if (lod === 3) return b.box(0, -.2, 0, .18, 1.8, .18, { skip: 4 }); b.mat(M.WOOD, DK, 1).aux(0); b.pole([0, -1.6, 0], [0, l.y + .42, 0], .09, .07, lod === 2 ? 5 : 8, 2); b.beam([0, l.y + .36, 0], [.42, l.y + .36, 0], .06, .07); b.mat(M.PAPER, [.86, .46, .20], 1); b.lathe(.42, l.y - .24, 0, [[.05, 0], [.16, .08], [.19, .22], [.15, .38], [.05, .45]], lod === 2 ? 6 : 10); if (lod < 2) { b.mat(M.GLOW, [.8, .36, .10]).aux(0); b.lathe(.42, l.y - .1, 0, [[0, 0], [.06, .05], [0, .17]], 6); b.mat(M.DARK, DK); b.lathe(.42, l.y + .2, 0, [[.09, 0], [.03, .06]], 8); } }, { r: 2 }); void gy; }
  o.at(o.F.exit.x + 2.4, o.F.exit.z - .6, PI / 2 - .4, smallBoat, { r: 3, y: -1.16 });
  for (const [x, z, r] of [[-22, 18, 3.6], [-16, 26, 2.6], [20, 21, 3.2], [26, 12, 2.2], [-30, -9, 3], [31, -12, 3.4], [17, -24, 2.8], [-19, -22, 3.2], [2, 30, 3], [-4, -29, 2]]) reed(o, x, z, r);
  // 遠處的舊樁與半沉的破船
  o.add({ x: -2, z: 24, r: 14, noSh: true, fn(b, lod) { if (lod === 3) return; for (let i = 0; i < 16; i++) { const x = -15 + i * 1.8 + .5 * sin(i * 5), z = 24 + 1.6 * sin(i * 2.3); b.mat(M.BARK, DK, 1).aux(0); b.pole([x, -3, z], [x + .15 * sin(i), -.3 + .9 * Math.abs(sin(i * 7.7)), z], .14, .09, 6, 1); if (i % 4 === 1) { b.mat(M.CLOTH, ROPE, .8); b.beam([x, -.2, z], [x + 1.8, -.7, z + .4], .04, .04); } } } });
  o.at(-27, 8, .7, (b, lod) => hull(b, lod, 8, 2.6, 1.0), { r: 6, y: -1.55 });
}
const enter = run => { const FI = MD.fires; if (FI) for (const f of FI.list()) if (f.d.temp) FI.set(f.id, true, { quick: true }); if (!ES.types.sz_carry && ES.types.sz_knife) ES.types.sz_carry = Object.assign({}, ES.types.sz_knife, { id: 'sz_carry', name: '搶貨的', drive: carryDrive });
  for (let i = 0; i < 4; i++) MD.act({ id: 'sz_rope' + i, x: BERTH[i].px, z: BERTH[i].pz, r: 2.4, label: '割斷纜繩', when: () => !!(R && !R.over && R.boats.some(q => q.i === i && q.st === 'moor')), onInteract: () => cut(i) });
  if (!run.won) { const fresh = !(run.keep.t > 0); begin(run, fresh); if (fresh) B.say('老槳頭', '他們又來了。趕下去就好。停著的船，把纜割了！', 4.4); else B.tell('接著趕。剩 ' + Math.ceil(run.keep.t) + ' 秒。'); } };

// ================= 進門 =================
RV.open = () => FB.count('shuizhai') > 0;
RV.enter = dif => { const D = MD.duns.bianhe, S0 = FB.defs.shuizhai; if (!D || !S0) return false; D.doors = S0.doors; const door = S0.door || Object.keys(S0.doors)[0], v = MD.save(D); if (v.at) { delete v.at; XX.save.set(D.save, v); } return MD.enter('bianhe', 1, { dif: dif | 0, door }); };
XX.onReady(() => {
  const S2 = MD.floor('shuizhai', 2); if (!S2 || !S2.shell) return;
  MD.dungeon('bianhe', { save: 'fb_bianhe', keepDays: 0, whole: false, lift: false, doors: FB.defs.shuizhai.doors, name: '河上趕水賊', seal: '河', words: { up: '回岸上', exit: '回去的船', exitText: '要收手回岸上嗎？這一回不算成績。', exitWon: '要回岸上了嗎？', seal: '河', left: '小舢板把你送回了渡口。' } });
  // 水賊不是一個模子：每個人換一身
  const LOOK = { sz_knife: ['man,patched,brown,headband,sabre', 'man,stocky,patched,red,headband,sabre', 'man,young,blue,headband,sabre', 'man,patched,black,cap,sabre', 'man,thin,patched,grey,douli,sabre', 'man,old,patched,green,short,sabre'], sz_hook: ['man,patched,grey,headband,spear', 'man,stocky,brown,douli,spear', 'man,suoyi,patched,spear'], sz_carry: ['man,patched,ochre,short,basket', 'man,young,grey,headband,short', 'man,thin,brown,cap,short,basket'], sz_big: ['man,big,black,brown,headband,sabre', 'man,big,patched,red,sabre'] };
  let looks = 0; const dress = e => { const L = LOOK[e.type]; if (!L) return; e.look = L[looks++ % L.length]; e.lk = null; };
  MD.floor('bianhe', 1, {
    name: '河上', turn: [2, 3, 4], softTele: true, spawn: dress, status: () => '趕走水賊　割纜繩　護住冬衣', sub: '汴河・趕水賊', seal: '河', line: '蘆葦裡有槳聲。', minP: 20, base: 20, live: [10, 12, 12, 12], lore: '幾塊浮台拴在一起，冬衣堆在中間。',
    halls: [{ x: 0, z: 0, r: R0, h: 0, H: 12, w: 5 }, { x: -24.5, z: 0, r: 6, h: 0, H: 10, w: 4 }, { x: 24.5, z: 0, r: 6, h: 0, H: 10, w: 4 }],
    ways: [{ p: [[-15, 0, 0], [-19, 0, 0]], w: 3.4, H: 10 }, { p: [[15, 0, 0], [19, 0, 0]], w: 3.4, H: 10 }],
    rough: 0, blend: 1, shell: Object.assign({}, S2.shell), mood: S2.mood, fire: S2.fire, start: { x: 0, z: -10, yaw: 0 }, exit: { x: 0, z: -15, label: '回去的船' }, lamps: [], doors: [], groups: [], route: [[0, 0]],
    fires: [[-10, 10], [10, 10], [-11, -10], [11, -10], [-24.5, 4.6], [24.5, 4.6]].map(([x, z], i) => ({ id: 'rv' + i, x, z, kind: 'post', y: 2.3, R: 14, k: 1.3, size: .17, body: false, act: false, temp: true })),
    warm: ['sz_knife', 'sz_hook', 'sz_big'], build, enter, tick, fall: (T, why) => { if (why === 'dead') { clearFoes(); swim.length = 0; if (R) { R.bales = 9; T.keep.b = 9; showBales(); R.next = 4; } } }
  });
  // 任務列：寫這一回要做的事
  { const TL = XX.townLife, q0 = TL && TL.quest, Qr = {}; if (q0) TL.quest = function () { if (!T0()) return q0.apply(this, arguments); Qr.stage = 'bianhe'; Qr.title = '河上趕水賊'; Qr.text = '趕走水賊，割斷停船的纜，護住冬衣'; Qr.hidden = false; Qr.target = null; return Qr; }; }
  // 水寨門前多一個選項；任務錄記最好的分數
  const open0 = FB.open; FB.open = function (id) { const D = id === 'shuizhai' && FB.defs.shuizhai; if (!D || !RV.open()) return open0.apply(this, arguments); const ex = D.extra; D.extra = () => { const v = sv(), dif = min((MD.save(D).dif | 0), MD.DIF.length - 1); return (ex ? ex() : []).concat([{ label: '河上趕水賊（' + MD.DIF[dif].name + '）', small: v.paid >= 3 ? '今天的賞領完了，可以再玩' : '三分鐘；賞每天算最好的一回' + (v.best[dif] ? '・最好 ' + v.best[dif] + ' 分' : ''), act: () => { RV.enter(dif); return null; } }]); }; try { return open0.apply(this, arguments); } finally { D.extra = ex; } };
  const j0 = FB.journal; FB.journal = function (sect, esc) { const h = j0.apply(this, arguments), v = sv(), L = Object.keys(v.best); return L.length ? h + sect({ name: '河上趕水賊' }, L.map(d => esc((MD.DIF[d] || MD.DIF[0]).name + '：最好 ' + (v.best[d] | 0) + ' 分')).join('<br>')) : h; };
}, 'szBoss:river');
