// 99-sx-fb-b2-2-works.js — 〈汴河水寨〉看得見的機關：高蘆葦裡的葉子、捏熄燈籠、銅鑼的記號、兩道絞盤、兩架大弩、船工、冬衣包、薑湯、小棉鞋、過了哪一區。
//   全部寫在 onReady 裡（檔名排在打底的地圖前面）。說明：docs/modules/fuben-shuizhai.md 第 3、5、15 節
const XX = window.XX;
if (XX && XX.onReady) XX.onReady(function szWorks() {
  const MD = XX.modi, ES = XX.enemySys, W = XX.wangu, SZ = XX.shuizhai, K = XX.qzKit, FB = XX.fuben; if (!MD || !MD.fires || !W || !W.fx || !SZ || !SZ.rule || !K || !FB) return;
  const P = S.player, FI = MD.fires, R = SZ.rule, M = K.M, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const on = R.on, bag = () => SZ.bag(), L = (x, z) => MD.toWorld(x, z), F = () => MD.run.F, lx = () => P.x - MD.run.s.x, lz = () => P.z - MD.run.s.z;
  const err = (w, e) => XX.logErr && XX.logErr('shuizhai.' + w, e);
  /** 有人在追（30 公尺內） */
  const chased = SZ.chased = () => XX.enemies.some(e => e.alive && e.md && e.aggro && hyp(e.x - P.x, e.z - P.z) < 30);
  const inHall = (i, pad) => { const h = F().halls[i]; return hyp(lx() - h.x, lz() - h.z) < h.r + (pad || 0); };
  const once = SZ.once = (key, name, text, sec) => { const b = bag(); if (!b || b.seen.includes(key)) return false; b.seen.push(key); MD.note(); return W.say(name, text, sec); };
  SZ.say = W.say;

  // ================= 走過去就算過了：人還在原地站著，只是不再管你 =================
  const pass = SZ.pass = id => { const G = MD.group(id); if (!G || G.st === 'done' || G.def.boss) return false; for (const e of G.foes) if (e.alive) R.figure(e, false); return MD.pass(id); };
  const bowsOut = () => bag().bow.length >= SZ.bows[2].length;
  function passTick() {
    if (chased()) return; const f = F().f, done = MD.run.done, up = id => { const G = MD.group(id); return G && G.st !== 'done'; };
    if (f === 1) {
      if (inHall(2) || inHall(3) || inHall(4) || inHall(5)) for (const id of ['a2a', 'a2b']) if (up(id)) pass(id);
      if (inHall(4)) for (const id of ['a3w', 'a3e']) if (up(id)) pass(id);
      if (up('a4') && MD.doorOpen('gate1') && (inHall(4, 2) || lz() > 42)) pass('a4');
    } else {
      if (up('b2') && (inHall(2) || inHall(3))) pass('b2');
      if (up('b3w') && bowsOut() && !inHall(2, 1)) pass('b3w');
      if (up('b3e') && (bag().crew.length || inHall(3, -6))) pass('b3e');
      if (!done.has('b2') && done.has('er') && done.has('b3w')) pass('b2');
    }
  }

  // ================= 可按的東西 =================
  const act = o => MD.act(o);
  const hold = (x, z, sec, done, cancel, y) => { const w = L(x, z); return W.hold({ x: w[0], z: w[1], y, sec, done, cancel }); };
  const lamps = () => F().fires.filter(f => f.pinch);
  function lampActs() {
    for (const f of lamps()) act({ id: 'sz_out_' + f.id, x: f.x, z: f.z, r: 2.4, prio: .72, label: '捏熄燈籠', when: () => FI.is(f.id) && !W.busy(), onInteract() { const q = FI.get(f.id); W.hold({ x: q.x, z: q.z, y: q.y + .3, sec: .8, done() { FI.set(f.id, false, { sec: .35 }); W.sfx.puff(); const b = bag(); if (!b.out.includes(f.id)) b.out.push(f.id); MD.note(); once('out', '', '暗下來了。\n他看不遠了，你也是。'); R.lampOut(f.id); } }); } });
  }

  // ----- 絞盤：按住兩秒；走開或挨打就停，進度留著 -----
  const prog = {};
  const why = door => {
    if (door !== 'gate2') return ''; const d = MD.run.done;
    if (!bowsOut()) return '絞盤轉得動，柵門卻抬不起來。\n西邊那兩架大弩還對著這裡。';
    if (!d.has('er')) return '鐵鍊另一頭扣在貨倉那邊。\n那邊還有人守著。';
    return d.has('b3w') ? '' : '西邊箭樓上還有人盯著。';
  };
  SZ.turnWinch = w => {
    const t = why(w.door); if (t) { W.say('', t); return false; } const k = prog[w.door] || 0, sec = Math.max(.4, 2 * (1 - k)), t0 = XX.time;
    return hold(w.x, w.z, sec, () => { delete prog[w.door]; W.sfx.lock(); MD.openDoor(w.door); MD.note(); W.say('', '鐵鍊一節一節收上去，柵門升起來了。'); const g = MD.run.F.f === 1 ? 'a4' : 'b2'; if (!chased()) pass(g); }, () => { prog[w.door] = Math.min(.95, k + (XX.time - t0) / 2); });
  };
  function winchActs() { for (const w of SZ.winch[F().f] || []) act({ id: 'sz_winch_' + w.id, x: w.x, z: w.z, r: 2.6, prio: .8, label: '轉絞盤', when: () => !MD.doorOpen(w.door) && !W.busy(), onInteract: () => SZ.turnWinch(w) }); }

  // ----- 大弩：到樓腳點火燒弦 -----
  let bowT = 2;
  const bowDown = (id) => bag().bow.includes(id);
  SZ.burnBow = q => hold(q.x, q.z, 1.6, () => { if (bowDown(q.id)) return; bag().bow.push(q.id); MD.note(); W.sfx.puff(); W.say('', bowsOut() ? '兩根弦都燒斷了。\n水面上安靜下來。' : '弦燒斷了，冒出一縷黑煙。\n這架弩啞了。'); }, null);
  function bowActs() { for (const q of SZ.bows[F().f] || []) act({ id: 'sz_bow_' + q.id, x: q.x, z: q.z, r: 2.8, prio: .8, label: '取火燒弦', when: () => !bowDown(q.id) && !W.busy(), onInteract: () => SZ.burnBow(q) }); }
  function bowTick(dt) {
    if (F().f !== 2) return; for (const q of SZ.bows[2]) if (bowDown(q.id)) { const w = L(q.x, q.z), k = (XX.time * .35 + q.x) % 1; W.fx.ring(w[0], w[1], .3 + k * .8, .16, [.38, .34, .32], .5 * (1 - k)); }
    if ((bowT -= dt) > 0) return; bowT = 2;      // 兩架輪著射，一架四秒一次
    const G = MD.group('b3w'), alarmed = G && G.st === 'live'; if (XX.player.dead || !inHall(2, 6) || R.hidden() || !(alarmed || FI.at(P.x, P.z) > .22)) return;
    const live = SZ.bows[2].filter(q => !bowDown(q.id)); if (!live.length) return; R.shot = (R.shot | 0) + 1; if (live.length === 1 && R.shot % 2) return; const q = live[R.shot % live.length], w = L(q.x, q.z), d = hyp(P.x - w[0], P.z - w[1]);
    MD.big({ k: 0, shape: 'line', x: w[0], z: w[1], yaw: Math.atan2(P.x - w[0], P.z - w[1]), len: Math.min(24, d + 3), w: 1, wind: 1.3, element: 'fire' }); W.sfx.lock();
  }

  // ----- 船工：六個人，綁在柱邊 -----
  const CREW = ['「多謝……手都麻了。」', '「外頭還打著？我們不出聲。」', '「他們餓得很，飯倒沒少給我們。」', '「回去撐船，算我一個。」', '「老槳頭還在等吧？」', '帳房：「先別扶我，我暈。」'];
  const freed = SZ.freed = () => bag().crew.length, crewFig = [];
  const free = SZ.free = (c, quiet) => { const b = bag(); if (b.crew.includes(c.id)) return; b.crew.push(c.id); MD.note(); const f = crewFig.find(q => q.tag === c.id); if (f) { f.pose = ''; f.sitLow = false; } if (quiet) return; const i = SZ.crew[2].indexOf(c); if (b.crew.length === 1) { W.say('船工', '「衣裳一件沒少。\n疊得比我們還整齊。」'); if (i !== 5) return; } W.say(i === 5 ? '' : '船工', CREW[i]); };
  function crewActs() { for (const c of SZ.crew[F().f] || []) act({ id: 'sz_crew_' + c.id, x: c.x - .9, z: c.z, r: 2, prio: .7, label: '解開繩子', when: () => !bag().crew.includes(c.id) && !W.busy() && !chased(), onInteract: () => hold(c.x, c.z, .6, () => free(c), null) }); }
  const CLOOK = ['man,patched,grey,short', 'man,brown,cap,short', 'man,old,patched,blue,douli', 'man,young,ochre,headband,short', 'man,stocky,patched,green,short', 'man,thin,grey,fangjin'];
  const noCrew = () => { for (const f of crewFig) { const i = ES.figures.indexOf(f); if (i >= 0) ES.figures.splice(i, 1); } crewFig.length = 0; };
  function crewUp(run) {      // 外觀那一份自己畫船工的話，把 SZ.crewDrawn 設成 true
    noCrew(); if (SZ.crewDrawn || run.F.f !== 2) return; SZ.crew[2].forEach((c, i) => { const w = L(c.x, c.z), sit = !bag().crew.includes(c.id), f = ES.figure({ x: w[0], y: MD.ground(w[0], w[1]), z: w[1], yaw: c.yaw, look: CLOOK[i], pose: sit ? 'sit' : '', sitLow: sit, seed: .13 * i, tag: c.id }); ES.figures.push(f); crewFig.push(f); });
  }
  function crewTick() { const b = bag(); if (F().f !== 2 || b.crew.length >= 6 || !MD.run.done.has('er') || inHall(3, 8)) return; for (const c of SZ.crew[2]) free(c, true); }      // 沒救完也不要緊：出倉時自己解開了

  // ================= 冬衣包：打落水的撈得回來。首領那一份叫 SZ.cargo.drop(x, z)（樓層座標，台面上靠水的那一點） =================
  const floats = [], pool = [];
  const bale = (b, lod) => { if (SZ.look.bale) return SZ.look.bale(b, lod); b.mat(M.CLOTH, [.13, .18, .33], 1).aux(0); b.box(0, -.18, 0, .9, .46, .62, { ch: .14 }); b.mat(M.CLOTH, [.55, .46, .30], 1); for (const [x, z] of [[-.4, -.27], [.4, -.27], [-.4, .27], [.4, .27]]) b.box(x, -.17, z, .16, .45, .14, { ch: .05 }); b.mat(M.CLOTH, [.46, .37, .22], 1); b.box(-.18, -.2, 0, .07, .52, .66, {}); b.box(.2, -.2, 0, .07, .52, .66, {}); };
  const cargo = SZ.cargo = {
    total: 8, floats,
    /** 打落水而且沒及時撈起（濕了）的次數 */
    wet: () => { const b = bag(); return b ? b.wet : 0; },
    /** 掉一包下水。一次最多一包；回傳那一包，已經有一包漂著就回傳 null */
    drop(x, z) { if (!on() || floats.length) return null; const f = { x, z, t: 0, m: pool[0] || null }; floats.push(f); const w = L(x, z); W.sfx.pull(); if (SZ.water && SZ.water.splash) SZ.water.splash(w[0], w[1], 1.4); f.off = XX.playerFx.addInteractable(f.it = { id: 'sz_bale', x: w[0], z: w[1], y: MD.run.s.y, r: 3.2, prio: 1.1, label: '撈起來', onInteract: () => cargo.recover(f) }); W.say('', '一包冬衣掉下水了。\n它還浮著。'); return f; },
    recover(f, hooked) { const i = floats.indexOf(f); if (i < 0) return false; floats.splice(i, 1); f.off(); if (f.m) f.m.hide = true; if (hooked) { bag().wet++; MD.note(); W.say('老槳頭', '「長鉤勾回來了。\n濕了，曬曬還能穿。」'); } else { W.sfx.lock(); W.say('', '撈起來了。裡面還是乾的。'); } return true; }
  };
  const noFloats = () => { for (const f of floats) { f.off(); if (f.m) f.m.hide = true; } floats.length = 0; };
  function cargoTick(dt) {
    for (const f of floats.slice()) { f.t += dt; const w = L(f.x, f.z), y = MD.run.s.y + SZ.WY + .12 + .07 * sin(f.t * 2.2); if (f.m) { f.m.hide = false; f.m.x = w[0]; f.m.z = w[1]; f.m.y = y; f.m.yaw = f.t * .25; } const k = (f.t * .6) % 1; W.fx.ring(w[0], w[1], .7 + k * 1.3, .16, [.45, .62, .9], .7 * (1 - k)); W.fx.ring(w[0], w[1], 1.1, .1, [1.1, .72, .3], .8 * (1 - f.t / 20)); if (f.t >= 20) cargo.recover(f, true); }
  }

  // ================= 漁寮的薑湯、貨倉的小棉鞋 =================
  const SOUP = [-33.5, 27.5], SHOE = [26.5, 4.5], POT = (b, lod) => { if (lod === 3) return; b.mat(M.ROCK, [.34, .32, .31], .9).aux(0); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; b.box(cos(a) * .34, -.04, sin(a) * .34, .2, .2, .2, { ch: .05 }); } b.mat(M.DARK, [.07, .06, .06]); b.lathe(0, .12, 0, [[.0, 0], [.3, .05], [.4, .24], [.36, .42], [.39, .46]], lod === 2 ? 7 : 14); b.mat(M.GLOW, [1, .42, .10]); b.lathe(0, -.02, 0, [[.0, 0], [.17, .04], [.05, .13]], 8); b.mat(M.PLANK, [.45, .34, .2], 1); b.beam([.1, .5, .05], [.55, .86, .2], .05, .03); };
  const shoes = (b, lod) => { if (lod === 3) return; for (const [x, z, a] of [[0, 0, .3], [.17, .08, -.5]]) { b.push(x, 0, z, a); b.mat(M.CLOTH, [.55, .14, .11], 1).aux(0); b.box(0, 0, 0, .09, .06, .16, { ch: .035 }); b.mat(M.CLOTH, [.80, .74, .60], 1); b.box(0, -.008, 0, .10, .02, .17, {}); b.mat(M.DARK, [.05, .03, .03]); b.box(0, .058, -.025, .055, .012, .07, {}); b.pop(); } };
  function sideActs() {
    if (F().f === 1) act({ id: 'sz_soup', x: SOUP[0], z: SOUP[1], r: 2.3, prio: .6, label: '喝一碗薑湯', when: () => !W.busy() && !chased(), onInteract: () => hold(SOUP[0], SOUP[1], .8, () => { if (!FB.once('shuizhai_soup')) { W.say('', '鍋見底了。明天再來。'); return; } const p = XX.player; p.hp = p.hpMax; p.mp = p.mpMax; if (p.spMax) p.sp = p.spMax; W.say('', '薑湯還熱著。\n一碗下去，手腳都暖了。'); }) });
    else act({ id: 'sz_shoe', x: SHOE[0], z: SHOE[1], r: 1.9, prio: .5, label: '撿起來看看', when: () => !bag().seen.includes('shoe') && !W.busy() && !chased(), onInteract() { bag().seen.push('shoe'); MD.note(); W.say('', '一雙小棉鞋，只有巴掌大。\n你把灰拍掉，放回衣裳包上。'); } });
  }

  // ================= 高蘆葦：畫面邊上出現葦葉。鑼的記號：跑去敲鑼的人頭上 =================
  let leaf = null, icon = null, leafOn = false;
  function ui() {
    if (leaf) return; const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); let blades = '';
    for (let i = 0; i < 46; i++) { const left = i % 2, x = left ? rnd() * 17 - 3 : 103 - rnd() * 17, h = 34 + rnd() * 62, bend = (left ? 1 : -1) * (4 + rnd() * 15), w = .7 + rnd() * 1.5, y = 104, c = 20 + rnd() * 26 | 0; blades += '<path d="M' + (x - w) + ' ' + y + ' Q' + (x + bend * .1) + ' ' + (y - h * .65) + ' ' + (x + bend) + ' ' + (y - h) + ' Q' + (x + bend * .25 + w) + ' ' + (y - h * .55) + ' ' + (x + w) + ' ' + y + 'Z" fill="rgb(' + (c - 8) + ',' + (c + 14) + ',' + (c - 2) + ')" fill-opacity="' + (.72 + rnd() * .26).toFixed(2) + '"/>'; }
    document.body.insertAdjacentHTML('beforeend', '<div id="szLeaf" aria-hidden="true" style="position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .35s"><svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">' + blades + '</svg></div><div id="szGong" aria-hidden="true" style="position:fixed;left:0;top:0;width:34px;height:34px;margin:-34px 0 0 -17px;pointer-events:none;z-index:13;display:none"><svg viewBox="0 0 34 34" width="34" height="34"><circle cx="17" cy="19" r="12" fill="#c8922f" stroke="#1a120a" stroke-width="2.5"/><circle cx="17" cy="19" r="4.5" fill="#f2cf78"/><path d="M5 5H29M9 5L12 9M25 5L22 9" stroke="#f4ead2" stroke-width="2.5" fill="none"/></svg></div>');
    leaf = document.getElementById('szLeaf'); icon = document.getElementById('szGong');
  }
  function iconTick() {
    let e = null; for (const q of XX.enemies) if (q.alive && q.md && q.szg && (q.szg.mode === 'run' || q.szg.mode === 'shout')) { e = q; break; } if (!e && !icon) return; ui();
    if (!e || typeof VP === 'undefined' || !VP) { icon.style.display = 'none'; return; } const m = VP, x = e.x, y = e.y + e.h + .75, z = e.z, w = m[3] * x + m[7] * y + m[11] * z + m[15], r = XX.canvasRect(); if (w < .1) { icon.style.display = 'none'; return; }
    icon.style.display = 'block'; icon.style.transform = 'translate(' + clamp(r.left + ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * r.width, 30, innerWidth - 30).toFixed(1) + 'px,' + clamp(r.top + (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * r.height, 60, innerHeight - 80).toFixed(1) + 'px)';
  }
  const hideUi = () => { if (leaf) { leaf.style.opacity = '0'; icon.style.display = 'none'; } leafOn = false; };
  XX.reg('lateTick', function szIcon() { if (on()) iconTick(); else if (leafOn || icon && icon.style.display !== 'none') hideUi(); });

  // ================= 掛上 =================
  const enter = run => { ui(); bowT = 2; for (const k in prog) delete prog[k]; noFloats(); crewUp(run); lampActs(); winchActs(); bowActs(); crewActs(); sideActs(); };
  const leave = () => { noCrew(); noFloats(); hideUi(); };
  let passT = 0;
  const tick = dt => { const h = R.hidden(); if (h !== leafOn) { ui(); leafOn = h; leaf.style.opacity = h ? '1' : '0'; if (h) once('reed', '', '蘆葦很高。站在裡面，他們看不見你。'); } bowTick(dt); crewTick(); cargoTick(dt); if ((passT -= dt) <= 0) { passT = .25; passTick(); } };
  MD.floor('shuizhai', 1, { enter, leave, unload: leave, tick, doors: [{ id: 'gate1', open: 'call' }], build(o) { o.at(SOUP[0], SOUP[1], 0, SZ.look.pot || POT, { r: 1 }); } });
  MD.floor('shuizhai', 2, { enter, leave, unload() { leave(); pool.length = 0; }, tick, doors: [{ id: 'gate2', open: 'call' }], build(o) { o.at(SHOE[0], SHOE[1], 0, SZ.look.shoe || shoes, { r: .6, noSh: true }); pool.length = 0; pool.push(o.mover({ x: 0, y: -30, z: 40, r: 2, far: 60, solid: false, build: bale })); pool[0].hide = true; } });
}, 'shuizhai:works');
