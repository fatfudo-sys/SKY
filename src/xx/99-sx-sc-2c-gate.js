// 99-sx-sc-2c-gate.js — 關門 SC.gate（氣數、裂痕、震動、頂不住的那一下）與城樓外側的滾石 SC.rock。
//   人站在牆上看不見門，所以門的事要從三個地方傳上來：上方那一條「關門」、腳下的震動、門洞口揚起來的塵。
//   外觀那一份可以換：SC.look.crack(b, 第幾道) 門板上的裂、SC.look.rock(b, lod, q) 滾石的木架、SC.look.boulder(b, q) 架上那一塊石頭。
const XX = window.XX, MD = XX && XX.modi, SC = XX && XX.shouchao, U = SC && SC.guard, H = SC && SC.herd, W = XX && XX.wangu, K = XX && XX.qzKit; if (!U || !H || !K) return;
const { clamp, lerp, sst, hyp } = U.math, rnd = Math.random, PI = Math.PI, sin = Math.sin, cos = Math.cos, on = U.on, WZ = SC.WZ, TOP = SC.TOP, M = K.M, KP = K.parts, TC = KP.TC, P = S.player;

// ================= 關門 =================
const T = { deer: .4, wolf: .4, ape: .4, boar: 1.5, dif: [1, 1.3, 1.45], away: 2.2, cap: [1.5, 2.3, 3.0], busy: .35, slack: 1.6, room: 6,      /* 門就這麼寬：一秒最多吃得下多少，擠再多也輪流撞；人在牆上趕猿、趕鷂的時候，門後的人頂得更緊（busy）；在牆上閒站超過十秒就頂不住（slack） */
   keep: 75, back: 25, help: 7, helpN: 4 };
// brace：這一波被撞開過幾次，每次多頂一根木頭，門就耐撞兩成多（最少還剩四分之一）
const G = SC.gate = { tune: T, hp: 100, hits: 0, broke: 0, on: false, jolt: 0, helped: 0, room: T.room, brace: 0 }; let cracks = [], helpT = 6, idleT = 0, foeT = 0, foeH = 0, lastBoar = -9;
G.level = () => G.hp < 30 ? 2 : G.hp < 60 ? 1 : 0;
G.show = () => { const n = G.level(); cracks.forEach((m, i) => { m.hide = n <= i; }); };
G.set = v => { G.hp = clamp(v, 0, 100); G.show(); };
G.heal = v => { G.set(G.hp + v); };
const brace = () => Math.max(.25, 1 - .22 * G.brace);
/** 撞一下。kind 哪一種獸 */
G.hit = (kind, n) => {
  if (!on() || !G.on || U.veiled()) return; const big = kind === 'boar', v = (T[kind] || .4) * T.dif[clamp(MD.run.dif | 0, 0, 2)] * (U.away ? T.away : 1) * brace() * (n || 1 / Math.pow(SC.waves.mass, 1.2)), l0 = G.level(); const w = n ? v : Math.min(v, G.room); G.room -= w; G.hp = Math.max(0, G.hp - w); G.hits++; G.jolt = Math.max(G.jolt, big ? 1 : .4); const d = hyp(U.lx(), U.lz() + 14), k = clamp(1.25 - d / 48, .25, 1); U.sfx.ram(big, k); if (big && XX.time - lastBoar > .3) { lastBoar = XX.time; U.shake(.16 * k + .03); } else if (k > .7) U.shake(.05);
  if (U.lz() < -22 && d < 40) for (let i = 0; i < (big ? 3 : 1); i++) U.puff((rnd() - .5) * 5, .4 + rnd() * 5, WZ - 5.3, (rnd() - .5) * .8, -.3, -.9 - rnd(), .3, 1.6, 1.3, .5, 0);      // 門縫裡震出來的灰
  const l = G.level(); if (l > l0) { G.show(); U.sfx.crack(); U.shake(.42); XX.emit('scGate', l); SC.shout('韓鎮', l === 1 ? '「門板裂了一道！\n牆上的，往門前射！」' : '「頂木要斷了！滾石！\n把滾石推下去！」'); for (let i = 0; i < 12; i++) U.puff((rnd() - .5) * 7, rnd() * 5, -5.6 + rnd(), (rnd() - .5) * 2, .8 + rnd(), 1.5 + rnd() * 1.5, .6, 3, 2, .7, 0, 1); }
  if (G.hp <= 0) fall();
};
// 真的在打牆上的（六秒內打中過）才算；放著牠們不管不算
function foe(dt) { let h = 0; for (const e of SC.waves.foes()) h += e.hp; if (h < foeH) foeT = 6; else foeT = h ? Math.max(0, foeT - dt) : 0; foeH = h; return foeT > 0; }
function fall() { G.on = false; G.broke++; XX.emit('scGate', 3); U.sfx.crack(); U.sfx.boom(); U.shake(.6); if (SC.bow.cur >= 0) SC.bow.off('gate'); U.veil('閘倒了一半', '韓鎮帶人用肩膀頂住，\n一步一步，又推了回去。', () => { if (SC.waves) SC.waves.redo('gate'); }, 2.4); }
/** 門前擠滿了，門樓上的守軍會往下撒藥粉：每隔幾秒退幾隻，擠得越多撒得越多。牆上有人在守（在弩後、或正在趕爬上來的）才顧得到，閒站著、不在牆上都不撒 */
function help(dt) { if ((helpT -= dt) > 0) return; helpT = T.help * (.85 + rnd() * .3); const c = SC.waves.crowd(); if (!G.on || U.away || H.frozen || c < 5 || SC.bow.cur < 0 && foeT <= 0) return; const n = H.hitDisc((rnd() - .5) * 2, -8.6, c > 12 ? 4 : 2.6, { power: .7, max: Math.round((T.helpN + (c > 8 ? (c - 8) * .4 : 0)) * SC.waves.mass), dz: 1 }); G.helped += n; for (let i = 0; i < 7; i++) U.puff((rnd() - .5) * 5, 6 + rnd() * 3, -5.4, (rnd() - .5) * .6, -2.4, .5, .6, 2.6, 1.8, .7, 1); }

// 門板上的裂：一道歪斜的黑縫、翹起來的木刺，縫裡透著外頭的火光
const crack = (b, k) => {
  const R = KP.rng(k ? .73 : .27), Z = -.22, seg = (L, w) => { for (let i = 0; i < L.length - 1; i++) { const A = L[i], C = L[i + 1], t = 1 - i / L.length * .55; b.mat(M.DARK, [.06, .045, .04]); b.beam([A[0], A[1], Z], [C[0], C[1], Z], w * t, .05); b.mat(M.GLOW, [1, .46, .14]).aux(0); b.beam([lerp(A[0], C[0], .12), lerp(A[1], C[1], .12), Z - .035], [lerp(A[0], C[0], .88), lerp(A[1], C[1], .88), Z - .035], w * t * .34, .02); for (let j = 0; j < 2; j++) { const u = R(), x = lerp(A[0], C[0], u), y = lerp(A[1], C[1], u), s = R() < .5 ? 1 : -1; b.mat(M.WOOD, [.80, .60, .44]); b.beam([x + s * w * .5, y, Z], [x + s * (w * .5 + .10 + R() * .2), y + .15 + R() * .4, Z - .12 - R() * .22], .09, .03); } } };
  const run = (x, y, a, n, s) => { const L = [[x, y]]; for (let i = 0; i < n; i++) { a += (R() - .5) * 1.0; x = clamp(x + sin(a) * s, -3.3, 3.3); y += cos(a) * s; if (y > 6.3 || y < .3) break; L.push([x, y]); } return L; };
  if (!k) { const L = run(1.5, .5, .12, 9, .62); seg(L, .22); seg(run(L[3][0], L[3][1], 1.1, 4, .5), .13); seg(run(L[5][0], L[5][1], -1.2, 4, .5), .12); } else { const L = run(-1.9, .4, -.05, 10, .60); seg(L, .30); seg(run(L[2][0], L[2][1], 1.3, 6, .5), .18); seg(run(L[4][0], L[4][1], -1.0, 3, .5), .15); seg(run(L[6][0], L[6][1], .9, 5, .45), .16); b.mat(M.DARK, [.05, .04, .035]); b.lathe(-1.5, 2.6, Z, [[.34, 0], [0, .02]], 9); b.push(-1.45, 2.55, Z - .02, 0, PI / 2); b.mat(M.DARK, [.05, .04, .035]); b.lathe(0, 0, 0, [[.46, 0], [0, .03]], 9); b.mat(M.GLOW, [1, .42, .12]); b.lathe(0, .03, 0, [[.30, 0], [0, .02]], 8); b.pop(); }
};

// ================= 滾石 =================
const RK = { hold: .6, r: 7.6, cz: -5.6, power: 1.9, boar: 3 }, L4 = SC.rocks.map((q, i) => ({ i, q, id: q.id, used: false, m: null, t: -1, y: 0, vy: 0, z: 0, spin: 0, hit: 0 }));
const R = SC.rock = { tune: RK, list: L4, n: 0, left: () => L4.filter(q => !q.used).length };
R.stock = () => { let n = 0; for (const q of L4) { if (q.used) n++; q.used = false; q.t = -1; rest(q); } return n; };
function rest(q) { if (!q.m) return; const L = MD.live; q.m.hide = false; q.m.x = L.x + q.q.x; q.m.y = L.y + TOP + .82; q.m.z = L.z + q.q.z + .05; q.m.pit = 0; q.m.roll = 0; }
R.push = i => { const q = L4[i]; if (!q || q.used || !on() || W.busy() || P.air) return false; const L = MD.live; return W.hold({ x: L.x + q.q.x, z: L.z + q.q.z, y: L.y + TOP + 1.7, sec: RK.hold, done() { R.go(i); } }); };
R.go = i => { const q = L4[i]; if (!q || q.used) return false; q.used = true; q.t = 0; q.hit = 0; q.y = TOP + .82; q.vy = 3.4; q.z = q.q.z + .05; q.spin = 0; U.sfx.roll(); XX.emit('scRock', i); if (!SC.waves.foes().some(e => hyp(e.x - P.x, e.z - P.z) < 10) && XX.cam && !XX.cam.film) { peek.i = i; peek.t = 0; peek.k = 0; peek.x = P.x; peek.z = P.z; XX.cam.film = peek; } return true; };
// 推下去的那一下，鏡頭翻到牆外，回頭看一眼門前擠成什麼樣、石頭怎麼下去；身邊有獸就不看，一走動就收回來
const peek = { pos: [0, 0, 0], look: [0, 0, 0], k: 0, i: -1, t: 0, x: 0, z: 0 };
function peekTick(dt) { if (peek.i < 0) return; const q = L4[peek.i], L = MD.live, go = peek.t < 2.3 && hyp(P.x - peek.x, P.z - peek.z) < .5 && XX.cam.film === peek; peek.t += dt; peek.k = clamp(peek.k + (go ? dt / .38 : -dt / .4), 0, 1); const x = q.q.x, sd = x < 0 ? -1 : 1; peek.pos[0] = L.x - sd * 6.5; peek.pos[1] = L.y + 5.2 + SC.valley(-sd * 6.5, 9); peek.pos[2] = L.z + 9; peek.look[0] = L.x + x * .25; peek.look[1] = L.y + 5.4 - 2.2 * sst(.7, 1.5, peek.t); peek.look[2] = L.z - 8; if (!go && peek.k <= 0) { peek.i = -1; if (XX.cam.film === peek) XX.cam.film = null; } }
const steer = x => x * .42;      // 往門洞正中間收
function rockTick(dt) {
  for (const q of L4) { if (q.t < 0) continue; q.t += dt; const m = q.m, L = MD.live; q.vy -= 15 * dt; q.y += q.vy * dt; const u = clamp(q.t / 1.7, 0, 1), vz = q.hit ? 3.2 / q.hit : 2.6; q.z += vz * dt; q.spin += dt * (q.hit ? 3.4 : 4.2); const g = .62; const x = lerp(q.q.x, steer(q.q.x), sst(0, 1, u));
    if (q.y < g && q.vy < 0) { q.y = g; q.hit++; if (q.hit === 1) { const n = H.hitDisc(steer(q.q.x) * .5, RK.cz, RK.r, { power: RK.power, stun: { boar: RK.boar }, dz: .9, h: 4 }); R.n += n; XX.emit('scHit', n, 'rock', true); U.sfx.boom(); U.shake(.5); for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2, s = 3 + rnd() * 5; U.puff(x + sin(a) * 1.2, .3 + rnd() * .6, q.z + Math.abs(cos(a)) * 1.2, sin(a) * s, .8 + rnd() * 2, Math.abs(cos(a)) * s + 1, .8, 3.6 + rnd() * 1.6, 1.8 + rnd() * 1.2, .8, 0, i & 1); } } q.vy = q.hit > 3 ? 0 : -q.vy * .34; if (q.hit > 3) q.vy = 0; }
    if (m) { m.x = L.x + x; m.y = L.y + q.y; m.z = L.z + q.z; m.pit = q.spin; m.roll = q.spin * .3; if (q.t > 4.5) m.hide = true; } if (q.t > 5) q.t = -1; }
}

// ================= 關門還剩多少：掛在上方狀態列的正下面（狀態列寫第幾波、還有幾秒），跟著它走，首領與鎖定的血條都擋不到 =================
let ui = null, uk = '', pT = 0; const css = '#scGate{position:fixed;left:50%;top:134px;transform:translateX(-50%);z-index:13;width:300px;display:flex;align-items:center;gap:9px;pointer-events:none;opacity:0;transition:opacity .5s;font:500 14px/1 "Noto Serif TC","Songti TC",serif;color:#f6ecd4;text-shadow:0 1px 2px #0b0906,0 0 8px #0b0906;white-space:nowrap}#scGate.on{opacity:1}#scGate b{font-weight:500;letter-spacing:.12em}#scGate .w{position:relative;flex:1;height:12px;border-radius:2px;background:rgba(16,11,8,.78);box-shadow:0 0 0 1px rgba(233,206,150,.55),0 1px 6px rgba(0,0,0,.45);overflow:hidden}#scGate .w u,#scGate .w s{position:absolute;inset:0;transform-origin:0 50%;text-decoration:none}#scGate .w s{background:#e8593c;transition:transform .8s .25s}#scGate .w u{background:linear-gradient(180deg,#f0d194,#bb8b48)}#scGate.m .w u{background:linear-gradient(180deg,#f4ae66,#c26c2c)}#scGate.l .w u{background:linear-gradient(180deg,#f47a5e,#b52f20)}#scGate .w i{position:absolute;top:0;bottom:0;width:1px;background:rgba(20,12,8,.7)}#scGate.j .w{animation:scJ .22s}@keyframes scJ{0%{transform:translateX(0)}25%{transform:translateX(-3px)}60%{transform:translateX(3px)}100%{transform:translateX(0)}}body.touch #scGate{font-size:12px}body.touch #scGate .w{height:9px}';
function hud(dt) { const w = SC.waves, show = on() && w && w.bar && w.bar(); if (!ui) { if (!show) return; document.head.insertAdjacentHTML('beforeend', '<style>' + css + '</style>'); ui = document.createElement('div'); ui.id = 'scGate'; ui.innerHTML = '<b>關門</b><div class="w"><s></s><u></u><i style="left:30%"></i><i style="left:60%"></i></div>'; document.body.appendChild(ui); }
  if ((pT -= dt) <= 0) { pT = .5; const r = document.getElementById('mjBar'), q = r && r.getBoundingClientRect(); if (q && q.width > 40) { ui.style.left = ((q.left + q.right) / 2).toFixed(0) + 'px'; ui.style.top = (innerHeight < 480 && q.top > 60 ? q.top - 17 : q.bottom + 5).toFixed(0) + 'px';      /* 橫放的手機：下面就是落點，改掛在上面 */
     ui.style.width = clamp(q.width - 12, 170, 340).toFixed(0) + 'px'; } }
  const k = show ? 'on ' + (G.hp < 30 ? 'l' : G.hp < 60 ? 'm' : '') + (G.jolt > .9 ? ' j' : '') + '|' + G.hp.toFixed(1) : ''; if (k === uk) return; uk = k; ui.className = k.split('|')[0]; if (!show) return; const v = 'scaleX(' + (G.hp / 100).toFixed(3) + ')'; ui.querySelector('u').style.transform = v; ui.querySelector('s').style.transform = v; }

SC.look.rock = SC.look.rock || ((b, lod) => { if (lod === 3) { b.mat(0); b.box(0, 0, 0, 1.3, 1.4, 1.1); return; } b.mat(M.WOOD, TC.dark); for (const s of [-1, 1]) { b.beam([s * .55, .12, -.75], [s * .55, .12, .75], .14, .16); b.beam([s * .55, .1, -.7], [s * .55, .8, -.42], .1, .1); } b.beam([-.6, .16, .55], [.6, .16, .55], .1, .1); b.beam([.72, .1, -.7], [.95, 1.7, -.2], .07, .07); });
const boulder = (b, q) => { b.mat(M.ROCK, [.80, .75, .68]).aux(0); b.lump(0, 0, 0, .70, .68, .68, 15, 11, .17, KP.rng(q.x * .03 + .5)); b.mat(M.CLOTH, [.72, .60, .42]); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, c = (i + 1) / 12 * 2 * PI; b.beam([-.1, sin(a) * .70, cos(a) * .70], [-.1, sin(c) * .70, cos(c) * .70], .09, .05); } };
MD.floor('shouchao', 1, {
  build(o) { cracks = [0, 1].map(i => o.mover({ x: 0, y: .02, z: WZ - 4.6 - .06, yaw: 0, r: 7, far: 60, solid: false, hide: true, build: b => (SC.look.crack || crack)(b, i) })); for (const q of L4) { q.m = o.mover({ x: q.q.x, y: TOP + .82, z: q.q.z + .05, yaw: 0, r: 1.4, far: 90, solid: false, build: b => (SC.look.boulder || boulder)(b, q.q) }); } },
  enter() { G.set(SC.bag().gate); G.on = false; G.hits = G.broke = G.helped = G.brace = 0; G.jolt = 0; R.n = 0; R.stock(); H.on.gate = k => G.hit(k); for (const q of L4) MD.act({ id: q.id, x: q.q.x, z: q.q.z, r: 2.3, prio: 1.2, label: '推下滾石', when: () => !q.used && SC.bow.cur < 0 && !W.busy() && U.onWall() && !U.veiled() && !!(SC.waves && SC.waves.rocksOn()), onInteract: () => { R.push(q.i); } }); },
  leave() { peek.i = -1; if (XX.cam && XX.cam.film === peek) XX.cam.film = null; G.on = false; if (H.on.gate) H.on.gate = null; cracks = []; for (const q of L4) q.m = null; if (ui) { ui.className = ''; uk = ''; } },
  tick(dt) { if (!on()) return; G.room = Math.min(T.room, Math.max(0, G.room) + dt * T.cap[clamp(MD.run.dif | 0, 0, 2)] * brace() * (U.away ? T.away : foe(dt) ? T.busy : idleT > 10 ? T.slack : 1)); idleT = SC.bow.cur >= 0 || foeT > 0 || L4.some(q => q.t >= 0) ? 0 : idleT + dt; G.jolt = Math.max(0, G.jolt - dt * 4); help(dt); rockTick(dt); peekTick(dt); hud(dt); }
});
