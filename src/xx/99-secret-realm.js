// 99-secret-realm.js — 青州秘境（四處・各三重）與 突破丹代煉
//   四處入口：萬年靈森・紫猿藥圃 / 黑風礦坑・玉髓窟 / 鏡月湖・鐘乳水府 / 丹霞谷・地肺火窟。入口按 F，進入雲海上的獨立石坪（不與他人同處）。
//   每重三關：清剿守境妖物 → 各秘境自己的試煉（辨藥／聽玉／定水／踏火）→ 守藥之主 → 採得一味主藥。
//   第一重＝築基丹四味主藥（煉氣可入），第二重＝結金丹（築基可入），第三重＝化神丹（金丹可入）。可無限次重入；首通與每日首次採得雙份。
//   丹師代煉：赤爐收靈石代煉突破丹，成功率低且固定；自己煉的成功率隨煉丹師等級、爐鼎、火候心得提高（92-b-craft-core.js）。
//   API XX.mijing { list, gate(id), open(id), start(id, tier), leave(), busy(), state, why(id, tier), alchemist(pill, tail), rateText(pill), debugWin(), debugSkip() }
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game || !XX.saga || !XX.qingming) return;
  const ES = XX.enemySys, C = XX.combat, TL = XX.townLife, PL = XX.player, P = S.player, G = XX.saga, QZ = XX.qingzhou, QM = XX.qingming;
  if (!ES || !C || !TL || !PL) { XX.logErr && XX.logErr('mijing', new Error('missing module — 秘境 disabled')); return; }
  const TAU = Math.PI * 2, hyp = Math.hypot, rnd = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pickOf = a => a[(rnd() * a.length) | 0];
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const banner = (a, b) => { try { XX.ui.banner(a, b); } catch (e) { /* hud */ } };
  const talk = d => { try { return XX.ui.talk(d); } catch (e) { XX.logErr('mijing.talk', e); return false; } };
  const fx = (k, o) => { try { XX.fx[k](o); } catch (e) { /* fx */ } };
  const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null);
  const pP = () => { const r = RLM(); return r ? r.P() : Math.max(1, (PL.lv | 0) / 3); };
  const imm = () => { const r = RLM(), s = r && r.state && r.state(); return s && s.i ? s.i.r : 0; };
  const iname = id => (TL.items[id] ? TL.items[id].name : id), stones = () => PL.stones | 0;
  for (const ev of ['mijingEnter', 'mijingClear', 'mijingFail', 'danRefine']) if (XX.EVENTS.indexOf(ev) < 0) XX.EVENTS.push(ev);

  // 新藥材
  const NEW = {
    mj_jade: ['玉髓果', 60, '玉髓窟第一重所產，築基丹定形之藥。生在石髓裡，離石三日即化'], mj_moonice: ['太陰月魄冰', 120, '鐘乳水府第二重所產，結金丹主藥'], mj_corefire: ['地心金焰', 120, '地肺火窟第二重所產，結金丹主藥'],
    mj_ginseng: ['千歲人形參', 220, '紫猿藥圃第三重所產，化神丹主藥'], mj_jademilk: ['玄玉石乳', 220, '玉髓窟第三重所產，化神丹主藥'], mj_coldmarrow: ['寒淵冰髓', 220, '鐘乳水府第三重所產，化神丹主藥'], mj_thunderfire: ['雷炎火蓮', 220, '地肺火窟第三重所產，化神丹主藥']
  };
  for (const k in NEW) if (!TL.items[k]) TL.items[k] = { name: NEW[k][0], kind: 'mat', sell: NEW[k][1], desc: NEW[k][2] };

  // ---------------------------------------------------------------------------------------------
  // 四處秘境
  // ---------------------------------------------------------------------------------------------
  const TN = ['', '第一重', '第二重', '第三重'], NEED = [0, 4, 5, 6], NEEDN = ['', '煉氣期', '築基期', '金丹期'], BAND = [null, [14, 21], [19.5, 30], [28.5, 60]];
  const R0 = 24, Y0 = 150;
  const LIST = {
    mu: { name: '紫猿藥圃', seal: '圃', at: 'root_gate', x: 430, z: 430, el: 'wood', col: [.30, .40, .24], glow: [.6, 1, .55], mobs: ['qz_moss_treant', 'fengyao', 'qz_qingya_wolf'], trial: 'pick',
      lore: '老樹的影子裡藏著一畦藥圃，千年前有人在此種藥，如今由一群紫毛猿猴看守。', boss: [null, ['valley_tiger', '守圃紫鬃虎', '藥香養大的守圃獸'], ['moss_treant', '百丈藤母', '根下壓著整座藥圃'], ['moss_treant', '萬藥樹王', '它記得每一個種藥的人']],
      get: [null, { tr_06: 2 }, { tr_12: 1 }, { mj_ginseng: 1, tr_12: 1 }] },
    shi: { name: '玉髓窟', seal: '玉', at: 'mine_gate', x: 430, z: -430, el: 'earth', col: [.42, .44, .40], glow: [1, .86, .5], mobs: ['qz_ore_spider', 'qz_iron_boar', 'qz_ore_spider'], trial: 'echo',
      lore: '礦坑最深處有一道會呼吸的石縫。礦工說，把耳朵貼上去，能聽見石頭在唱歌。', boss: [null, ['ore_spider', '食玉蛛母', '玉髓果都在牠的網上'], ['bixia_guard', '玉甲石人', '敲一下，響三聲'], ['bixia_guard', '玄玉古傀', '它守的人，早就不回來了']],
      get: [null, { mj_jade: 1 }, { tr_10: 1 }, { mj_jademilk: 1, tr_10: 1 }] },
    shui: { name: '鐘乳水府', seal: '水', at: 'moon_gate', x: -430, z: 430, el: 'water', col: [.34, .44, .52], glow: [.5, .85, 1], mobs: ['qz_frost_spirit', 'qz_lake_serpent', 'qz_frost_spirit'], trial: 'calm',
      lore: '湖底有一座倒懸的宮殿，鐘乳一滴一滴往上落。水府之中，心急的人寸步難行。', boss: [null, ['lake_serpent', '水府巡江蟒', '一滴乳液，牠守了三百年'], ['frost_spirit', '月魄寒妃', '月光照不到的地方，才有她'], ['reef_jiao', '寒淵老蛟', '牠在等水府的主人回家']],
      get: [null, { tr_50: 1 }, { mj_moonice: 1, tr_46: 1, tr_50: 1 }, { mj_coldmarrow: 1, tr_46: 1 }] },
    huo: { name: '地肺火窟', seal: '火', at: 'dan_furnace', x: -430, z: -430, el: 'fire', col: [.40, .26, .20], glow: [1, .5, .2], mobs: ['qz_lava_toad', 'qz_ember_fox', 'qz_lava_toad'], trial: 'step',
      lore: '丹霞谷底，大地的肺在一呼一吸。火種只在呼吸之間露面，慢一步，就只剩下灰。', boss: [null, ['lava_toad', '吞火老蟾', '肚子裡裝著半座火山'], ['ember_fox', '金焰狐主', '九條尾巴，九種火色'], ['lava_toad', '雷炎蟾祖', '牠打嗝的時候，山會動']],
      get: [null, { tr_45: 1 }, { mj_corefire: 1, tr_45: 1 }, { mj_thunderfire: 1, tr_47: 1 }] }
  };
  // 場地底座（99-rsite-1-core.js）：每個祕境登記自己的空間與入口；沒有登記的沿用雲海上的石坪。R = 邊界半徑（飛舟繞行），r = 鬥場半徑
  const RS = XX.rsite && XX.rsite.realms ? XX.rsite : null, DF = id => (RS && RS.realms[id]) || null;
  for (const id in LIST) { const d = DF(id); Object.assign(LIST[id], { id, y: Y0, r: d ? d.r : R0, R: d ? 58 : R0, def: d }); }
  const enterAt = s => { const d = s.def; if (d) XX.teleport(s.x + d.start.x, s.z + d.start.z, d.start.yaw || 0, d.h(s.x + d.start.x, s.z + d.start.z) + .3); else XX.teleport(s.x, s.z - s.r + 5, 0, s.y); };
  const center = (s, k) => { const q = s.def && s.def[k]; return { x: s.x + (q ? q.x : 0), z: s.z + (q ? q.z : 0) }; };
  const TRIAL = { pick: ['辨藥', '六株靈藥只有一株是真的，按 F 採下與口訣相符的那株'], echo: ['聽玉', '記住玉柱亮起的次序，依序敲響'], calm: ['定水', '站在水紋之中靜心，水紋會移動'], step: ['踏火', '避開地火，踩過五處火種'] };
  const spaceAt = (x, z, m) => { for (const id in LIST) { const s = LIST[id]; if (hyp(x - s.x, z - s.z) < s.R + (m || 0)) return s; } return null; };
  if (typeof hAt === 'function' && !hAt.mijing) {
    const h0 = hAt, h1 = function (x, z) { if (x > 400 && x < 460 || x < -400 && x > -460) { const s = spaceAt(x, z, .2); if (s && !s.def) return s.y; } return h0(x, z); };
    for (const k in h0) h1[k] = h0[k];
    h1.mijing = true; hAt = h1;   // eslint-disable-line no-global-assign
  }
  if (XX.world && Array.isArray(XX.world.unsafe)) for (const id in LIST) XX.world.unsafe.push({ x: LIST[id].x, z: LIST[id].z, r: LIST[id].R + 6, on: () => !!RUN });

  // ---------------------------------------------------------------------------------------------
  // 存檔與入境條件
  // ---------------------------------------------------------------------------------------------
  const KEY = 'mijing', day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  let SV = null;
  const sload = () => { let v = null; try { v = XX.save.get(KEY, null); } catch (e) { v = null; } SV = Object.assign({ c: {}, d: {}, tries: 0 }, v && typeof v === 'object' ? v : {}); };
  const ssave = () => { try { XX.save.set(KEY, SV); } catch (e) { /* storage */ } };
  sload(); XX.on('saveModeChanged', sload); XX.on('state', s => { if (s === 'title') RUN = null; sload(); });
  let RUN = null;
  const busy = () => !!RUN;
  const opened = () => { const z = G.state; return z.m >= G.idxOf('2.10') || imm() >= 5; };
  const gate = id => (LIST[id] ? RS && RS.gate(id) || G.place(LIST[id].at) : null);
  const nearGate = id => { const g = gate(id); return !!g && hyp(P.x - g.x, P.z - g.z) < 9 && Math.abs(P.y - g.y) < 8; };
  function why(id, tier) {
    if (!opened()) return '入口被一層薄霧封著，似乎時機未到。（第二章第 10 回「築基之機」後開啟）';
    if (imm() < NEED[tier]) return '修為不足：' + TN[tier] + '需' + NEEDN[tier];
    if (G.fight || G.run || (XX.tower && XX.tower.busy && XX.tower.busy()) || (XX.route.life.duel && XX.route.life.duel())) return '此刻分身乏術。';
    if (PL.dead || (XX.state !== 'play' && !(XX.ui.talkOpen && XX.ui.talkOpen()))) return '此刻不便入內。';
    if (!RUN && !nearGate(id)) return '須親至秘境入口。';
    return null;
  }
  const dbl = (id, t) => !SV.c[id + t] || SV.d[id + t] !== day();
  const getText = (id, t) => { const g = LIST[id].get[t]; return Object.keys(g).map(k => iname(k) + ' ×' + g[k] * (dbl(id, t) ? 2 : 1)).join('、'); };

  // ---------------------------------------------------------------------------------------------
  // 進出
  // ---------------------------------------------------------------------------------------------
  const tpFx = () => { try { XX.xvfx && XX.xvfx.teleportFx && XX.xvfx.teleportFx({ x: P.x, y: P.y, z: P.z }); } catch (e) { /* fx */ } };
  function out(id) { const g = gate(id); tpFx(); if (RS && RS.entrances[id]) { XX.teleport(g.x, g.z, g.yaw || 0, g.y + .5); RS.onExit(id); } else XX.teleport(g.x + 1.5, g.z + 1.5, P.yaw, g.y + .5); tpFx(); }
  function start(id, tier) {
    const s = LIST[id]; if (!s) return false; tier = clamp(tier | 0, 1, 3);
    const w = why(id, tier); if (w) { toast(w); return false; }
    if (!RUN && RS && RS.entrances[id]) return RS.entering() ? false : RS.enter(id, () => { if (!PL.dead && XX.state === 'play') begin(id, tier); });
    return begin(id, tier);
  }
  function begin(id, tier) {
    const s = LIST[id]; if (RUN) clear();
    RUN = { id, s, tier, stage: 0, foes: [], nodes: [], t: 0, wt: 1.6, wave: 0, p: clamp(pP() + .2, BAND[tier][0], BAND[tier][1]) };
    if (RS) RS.run = RUN; if (s.def && s.def.tierIn) try { s.def.tierIn(tier); } catch (e) { XX.logErr('mijing.tierIn', e); }
    tpFx(); enterAt(s); tpFx();
    banner(s.name + '・' + TN[tier], s.lore.split('。')[0] + '。'); XX.emit('mijingEnter', id, tier);
    return true;
  }
  function clear() {
    if (!RUN) return;
    for (const e of RUN.foes) if (e.alive) { try { ES.remove(e); } catch (er) { e.alive = false; } }
    if (RUN.boss) XX.emit('bossEnd', RUN.boss, false);
    dropNodes(); RUN.foes.length = 0; RUN.boss = null;
  }
  function leave(msg) { if (!RUN) return; const id = RUN.id; clear(); RUN = null; if (RS) RS.run = null; if (!PL.dead) out(id); if (msg) toast(msg); }
  function fail(m) { if (!RUN) return; const id = RUN.id, t = RUN.tier; XX.emit('mijingFail', id, t); leave(m + '　秘境隨時可以再入。'); }

  function mob(type, o) {
    const s = RUN.s, a = rnd() * TAU, d = Math.min(9 + rnd() * 8, s.r - 2.5), ps = o && o.boss ? center(s, 'boss') : { x: s.x + Math.sin(a) * d, z: s.z + Math.cos(a) * d }; let t = ES.types['qz_' + type] ? 'qz_' + type : type; if (!ES.types[t]) t = 'huilang';
    o = o || {}; const e = ES.spawn(t, ps.x, ps.z, { p: RUN.p + (o.dp || 0), rank: o.rank != null ? o.rank : rnd() < .25 ? 1 : 0, prefix: false, scale: o.scale });
    if (!e) return null;
    e.saga = 1; e.tower = true; e.leash = 60; e.giveUp = 60; e.hx = s.x; e.hz = s.z; e.exp = Math.round(e.exp * .6); if (!o.boss) e.atk = +(e.atk * .8).toFixed(1);
    RUN.foes.push(e); fx('ring', { x: e.x, y: s.y + .1, z: e.z, r: 1.6, element: s.el, dur: .7, a: .8 });
    try { ES.aggro(e); } catch (er) { /* ai */ }
    return e;
  }
  const alive = () => RUN.foes.reduce((n, e) => n + (e.alive ? 1 : 0), 0);

  // things to press F on inside the realm
  function node(n) {
    const F = XX.playerFx, D0 = RUN.s.def; n.y = D0 ? D0.h(n.x, n.z) : RUN.s.y;
    if (n.model) { n.fig = ES.figure({ T: { model: n.model, hover: 0, far: 80 }, x: n.x, y: n.y, z: n.z, yaw: rnd() * 6, r: .4, h: .9, sc: n.sc || 1.3, glow: .6, ore: n.ore }); n.fig.sagaFig = 1; ES.figures.push(n.fig); }
    if (n.act && F && F.addInteractable) n.off = F.addInteractable({ id: 'mj_node', x: n.x, y: null, z: n.z, r: n.r || 2.4, prio: 1.2, label: () => n.label, onInteract: () => { try { if (RUN) n.act(n); } catch (e) { XX.logErr('mijing.act', e); } } });
    RUN.nodes.push(n); return n;
  }
  function dropNode(n) { if (n.off) n.off(); if (n.fig) { n.fig.dead = true; n.fig.hide = true; const i = ES.figures.indexOf(n.fig); if (i >= 0) ES.figures.splice(i, 1); } const i = RUN ? RUN.nodes.indexOf(n) : -1; if (i >= 0) RUN.nodes.splice(i, 1); }
  function dropNodes() { if (RUN) for (const n of RUN.nodes.slice()) dropNode(n); }
  const ringPos = (i, n, r) => { const D = RUN.s.def; if (D && D.ring) { const q = D.ring(i, n, r); if (q) return { x: RUN.s.x + q[0], z: RUN.s.z + q[1] }; } const a = i / n * TAU + .3; return { x: RUN.s.x + Math.sin(a) * r, z: RUN.s.z + Math.cos(a) * r }; };

  // ---------------------------------------------------------------------------------------------
  // 試煉
  // ---------------------------------------------------------------------------------------------
  const PETAL = ['三瓣', '五瓣', '七瓣'], HEART = ['花心泛金', '花心泛紫', '花心雪白'], SMELL = ['有香', '無香'];
  const TR = {
    pick: { begin() {                                    // 辨藥: exactly one plant matches all three words of the rhyme
        const R = RUN, k = [pickOf(PETAL), pickOf(HEART), pickOf(SMELL)], all = [k];
        while (all.length < 6) { const c = k.slice(), i = (rnd() * 3) | 0, src = [PETAL, HEART, SMELL][i]; c[i] = pickOf(src); if (rnd() < .4) { const j = (i + 1) % 3; c[j] = pickOf([PETAL, HEART, SMELL][j]); } if (c.join() !== k.join()) all.push(c); }
        const ord = all.map((c, i) => [rnd(), c, i === 0]).sort((a, b) => a[0] - b[0]);
        R.hint = '口訣：' + k.join('，') + '者為真';
        ord.forEach((o, i) => node(Object.assign(ringPos(i, 6, 9), { model: 'spiritherb', label: '採下・' + o[1].join('、'), act: n => { if (o[2]) { fx('pillar', { x: n.x, y: n.y, z: n.z, r: .9, taper: .6, h: 7, style: 0, element: 'wood', dur: 1.2, a: 1 }); next('真藥離土，整座藥圃都醒了。'); } else { dropNode(n); toast('假藥化作青煙，守圃妖物聞聲而來！'); mob(pickOf(R.s.mobs)); mob(pickOf(R.s.mobs)); } } })));
        toast(R.hint);
      }, tick() {} },
    echo: { begin() {                                    // 聽玉: watch the pillars light up, then strike them in the same order
        const R = RUN, n = 5; R.len = 2 + R.tier; R.order = []; for (let i = 0; i < R.len; i++) { let k; do k = (rnd() * n) | 0; while (k === R.order[i - 1]); R.order.push(k); }
        R.pos = []; R.show = 0; R.st = 1; R.hit = 0;
        for (let i = 0; i < n; i++) { const p = ringPos(i, n, 8); R.pos.push(p); node(Object.assign({}, p, { model: R.s.def && R.s.def.sing ? null : 'ore', ore: 'jade', sc: 1.9, r: 3, label: '敲響玉柱', act: () => TR.echo.strike(i) })); }
        R.hint = '玉柱正在鳴響，記住次序'; toast(R.hint);
      },
      lit(i, el) { const D = RUN.s.def, p = D && D.sing && D.sing(i, el) || RUN.pos[i];   // 有實體玉柱的場地：由場地發聲發光，回傳柱位
        fx('pillar', { x: p.x, y: RUN.s.y, z: p.z, r: 1, taper: .6, h: 9, style: 0, element: el, dur: .8, a: 1 }); },
      tick(dt) { const R = RUN; if (R.show >= R.len) return; if ((R.st -= dt) > 0) return; TR.echo.lit(R.order[R.show], 'holy_zen'); R.show++; R.st = 1.05; if (R.show >= R.len) R.hint = '依次序敲響玉柱（0/' + R.len + '）'; },
      strike(i) {
        const R = RUN; if (R.show < R.len) { toast('玉聲未歇，先聽完。'); return; }
        if (R.order[R.hit] !== i) { R.hit = 0; R.show = 0; R.st = 1.6; R.hint = '次序錯了，玉柱重新鳴響'; toast(R.hint); if (alive() < 3) mob(pickOf(R.s.mobs)); return; }
        TR.echo.lit(i, 'earth'); R.hit++; R.hint = '依次序敲響玉柱（' + R.hit + '/' + R.len + '）'; if (R.hit >= R.len) next('五玉齊鳴，石壁緩緩分開。');
      } },
    calm: { begin() { const R = RUN; R.calm = 0; R.need = 16 + R.tier * 4; R.c = { x: R.s.x, z: R.s.z }; R.g = { x: R.s.x, z: R.s.z }; R.hint = '站在水紋之中靜心（0/' + R.need + ' 息）'; R.mt = 5; R.rt = 0; toast('站進移動的水紋裡，心不可亂。'); },   // 定水: stay inside the drifting circle
      tick(dt) {
        const R = RUN, dx = R.g.x - R.c.x, dz = R.g.z - R.c.z, d = hyp(dx, dz), v = 1.5 * dt;
        if (d < .5) { const a = rnd() * TAU, r = rnd() * 12; R.g = { x: R.s.x + Math.sin(a) * r, z: R.s.z + Math.cos(a) * r }; } else { R.c.x += dx / d * Math.min(d, v); R.c.z += dz / d * Math.min(d, v); }
        if (hyp(P.x - R.c.x, P.z - R.c.z) < 4.2) R.calm += dt; R.hint = '站在水紋之中靜心（' + Math.floor(R.calm) + '/' + R.need + ' 息）';
        if ((R.rt -= dt) <= 0) { R.rt = .45; fx('ring', { x: R.c.x, y: R.s.y + .12, z: R.c.z, r: 4.2, element: 'water', dur: .8, a: .9 }); }
        if ((R.mt -= dt) <= 0) { R.mt = 9; if (alive() < 3) mob(pickOf(R.s.mobs), { dp: -1 }); }
        if (R.calm >= R.need) next('水面如鏡，倒懸的宮門開了。');
      } },
    step: { begin() { const R = RUN; R.got = 0; R.er = []; R.et = 1.5; R.sp = null; R.hint = '踩過火種（0/5），避開地火'; toast('地肺將要吐息，看準火圈再落腳！'); },          // 踏火: collect five sparks while the ground erupts
      tick(dt) {
        const R = RUN, s = R.s;
        if (!R.sp) { const a = rnd() * TAU, r = 5 + rnd() * 10; R.sp = { x: s.x + Math.sin(a) * r, z: s.z + Math.cos(a) * r, t: 0 }; }
        if ((R.sp.t -= dt) <= 0) { R.sp.t = .7; fx('pillar', { x: R.sp.x, y: s.y, z: R.sp.z, r: .5, taper: .6, h: 6, style: 0, element: 'holy_zen', dur: .9, a: 1 }); }
        if (hyp(P.x - R.sp.x, P.z - R.sp.z) < 1.8 && P.y < s.y + 3) { R.got++; R.sp = null; R.hint = '踩過火種（' + R.got + '/5），避開地火'; if (R.got >= 5) { next('五點火種歸於掌心，火窟深處傳來一聲悶響。'); return; } }
        if ((R.et -= dt) <= 0) { R.et = 1.5 - R.tier * .15; const n = 1 + R.tier; for (let i = 0; i < n; i++) { const x = P.x + (i ? (rnd() - .5) * 13 : P.vx * .5 || 0), z = P.z + (i ? (rnd() - .5) * 13 : P.vz * .5 || 0); if (hyp(x - s.x, z - s.z) > s.r - 2) continue; R.er.push({ x, z, t: 1.15 }); fx('ring', { x, y: s.y + .1, z, r: 2.3, element: 'fire', dur: 1.15, a: 1 }); } }
        for (let i = R.er.length - 1; i >= 0; i--) { const e = R.er[i]; if ((e.t -= dt) > 0) continue; R.er.splice(i, 1); fx('pillar', { x: e.x, y: s.y, z: e.z, r: 1.7, taper: .7, h: 5, style: 0, element: 'fire', dur: .6, a: 1 }); if (hyp(P.x - e.x, P.z - e.z) < 2.3 && P.y < s.y + 2.2) { try { C.damagePlayer(PL.hpMax * .09, { element: 'fire', raw: true, noDodge: true }); } catch (er) { /* combat */ } if (!RUN) return; } }
      } }
  };

  // ---------------------------------------------------------------------------------------------
  // 關卡流程： 0 清剿 → 1 試煉 → 2 守藥之主 → 3 採藥 → 4 完
  // ---------------------------------------------------------------------------------------------
  function next(msg) {
    const R = RUN; if (!R) return; if (msg) toast(msg);
    dropNodes(); R.stage++; R.wt = 1.8; R.hint = '';
    if (R.stage === 1) { const t = TRIAL[R.s.trial]; banner(t[0], t[1]); TR[R.s.trial].begin(); }
    else if (R.stage === 3) node({ ...center(R.s, 'herb'), ore: R.id === 'shi' ? 'jade' : undefined, model: R.id === 'shi' ? 'ore' : R.id === 'huo' ? 'lingzhi' : 'spiritherb', sc: 1.9, r: 3.2, glow: 1, label: '採取・' + iname(Object.keys(R.s.get[R.tier])[0]), act: harvest });
  }
  function bossIn() {
    const R = RUN, b = R.s.boss[R.tier], e = mob(b[0], { dp: 1, rank: 5, scale: 1.5, boss: 1 }); if (!e) { next(); return; }
    e.name = b[1]; e.title = b[2]; let std = 0; try { std = ES.stats({ hp: 1, atk: 1, def: 1, mdef: 1 }, R.p, false).hp; } catch (er) { std = 0; }
    if (std > 0) e.hpMax = e.hp = Math.round(std * (13 + R.tier * 2)); e.atk = +(e.atk * .5).toFixed(1); e.ccImmune = true; e.noKb = true;
    R.boss = e; banner(b[1], b[2]); XX.emit('bossStart', e);
  }
  function harvest() {
    const R = RUN; if (!R || R.stage !== 3) return; const k = R.id + R.tier, m = dbl(R.id, R.tier) ? 2 : 1, first = !SV.c[k], g = R.s.get[R.tier], got = [];
    dropNodes(); R.stage = 4;
    for (const i in g) { const sr = XX.stars ? XX.stars.treasure(R.tier) : 0; if (TL.give(i, g[i] * m, sr)) got.push(iname(i) + (sr ? ' ' + '★'.repeat(sr) : '') + ' ×' + g[i] * m); }
    SV.c[k] = (SV.c[k] | 0) + 1; SV.d[k] = day(); ssave();
    const st = 20 + R.tier * 40; C.addStones(st); got.push('靈石 ×' + st);
    { const h = center(R.s, 'herb'); fx('pillar', { x: h.x, y: R.s.def ? R.s.def.h(h.x, h.z) : R.s.y, z: h.z, r: 1.4, taper: .7, h: 12, style: 0, element: 'holy_zen', dur: 1.6, a: 1 }); }
    XX.emit('mijingClear', R.id, R.tier, first);
    const id = R.id, t = R.tier;
    talk({ id: 'mijing', seal: R.s.seal, name: R.s.name, title: TN[t] + '・已破', instant: true, text: '獲得：' + got.join('、') + (m > 1 ? '\n（' + (first ? '首次通過' : '今日首次') + '，藥材雙份）' : '') + '\n\n離境之後，藥圃會慢慢長回來。',
      choices: [{ label: '離開秘境', pri: true, act: () => { leave(); return null; } }, { label: '再入一次（' + getText(id, t) + '）', act: () => { start(id, t); return null; } }] });
  }
  XX.reg('tick', function mijingTick(dt) {
    if (XX.state !== 'play') return;
    try {
      if (!RUN) { if (P.y > 100) { const s = spaceAt(P.x, P.z, 8); if (s && !PL.dead && Math.abs(P.y - s.y) < 20 && !(P.fly)) out(s.id); } gateTick(dt); return; }
      const R = RUN, s = R.s; R.t += dt;
      if (PL.dead) { fail('氣血耗盡。'); return; }
      const d = hyp(P.x - s.x, P.z - s.z);
      if (d > s.R + 30) { clear(); RUN = null; if (RS) RS.run = null; toast('你離開了秘境。'); return; }                      // teleported elsewhere
      const D = s.def, lx = P.x - s.x, lz = P.z - s.z;
      if (D ? P.y < s.y - 12 || !D.inside(P.x, P.z, -2.2) : P.y < s.y - 8 || d > s.r + 3) { enterAt(s); toast('秘境的靈氣將你推了回去。'); }
      if (D && D.tick) D.tick(dt, R);
      if (D && D.hazard && !P.air) { const h = D.hazard(lx, lz, P.y - s.y); if (h > 0) { fx('ring', { x: P.x, y: P.y + .2, z: P.z, r: 1.6, element: s.el, dur: .6, a: 1 }); try { C.damagePlayer(PL.hpMax * h, { element: s.el, raw: true, noDodge: true }); } catch (er) { /* combat */ } if (!RUN) return; if (!PL.dead && R.safe) XX.teleport(R.safe[0], R.safe[1], P.yaw, R.safe[2] + .3); } else if ((R.st0 = (R.st0 || 0) - dt) <= 0) { R.st0 = .25; if (D.hazard(lx + 1, lz, -9) <= 0 && D.hazard(lx - 1, lz, -9) <= 0 && P.y > s.y - .5) R.safe = [P.x, P.z, P.y]; } }
      for (const e of R.foes) if (e.alive && hyp(e.x - s.x, e.z - s.z) > s.r - 1) { const q = (s.r - 2) / hyp(e.x - s.x, e.z - s.z); e.x = s.x + (e.x - s.x) * q; e.z = s.z + (e.z - s.z) * q; }
      if ((R.wt -= dt) > 0) { hud(); return; }
      if (R.stage === 0) { if (!alive()) { if (R.wave >= 2) next('守境妖物已清。'); else { R.wave++; const n = 2 + R.tier + (R.wave > 1 ? 1 : 0); for (let i = 0; i < n; i++) mob(pickOf(s.mobs)); R.wt = .5; } } }
      else if (R.stage === 1) TR[s.trial].tick(dt);
      else if (R.stage === 2) { if (!R.boss) bossIn(); else if (!R.boss.alive) { XX.emit('bossEnd', R.boss, true); R.boss = null; for (const e of R.foes) if (e.alive) ES.remove(e); next('守藥之主倒下了。主藥露了出來。'); } }
      if (RUN && R.stage === 3 && (R.fx = (R.fx || 0) - dt) <= 0) { R.fx = 1.2; const h = center(s, 'herb'); fx('pillar', { x: h.x, y: s.def ? s.def.h(h.x, h.z) : s.y, z: h.z, r: .6, taper: .7, h: 8, style: 0, element: 'holy_zen', dur: 1.3, a: .9 }); }
      hud();
    } catch (e) { XX.logErr('mijing.tick', e); }
  }, 'mijingTick');
  const lost = () => { if (RUN) { const id = RUN.id, t = RUN.tier; XX.emit('mijingFail', id, t); clear(); RUN = null; if (RS) RS.run = null; toast('力竭昏沉間，秘境將你送了出去。藥材可再入採取。'); } };
  XX.on('playerDead', lost); XX.on('respawn', lost);

  // 狀態列
  const css = document.createElement('style');
  css.textContent = '#mjBar{position:fixed;left:50%;top:92px;transform:translateX(-50%);z-index:45;display:none;gap:10px;align-items:center;max-width:92vw;padding:6px 12px;border-radius:8px;background:rgba(18,22,22,.78);border:1px solid rgba(196,170,118,.45);color:#f1e6cc;font:13px/1.4 "Noto Serif TC","Songti TC",serif}#mjBar.on{display:flex}#mjBar b{color:#ffe7a6;white-space:nowrap}#mjBar button{font:inherit;color:#f1e6cc;background:rgba(196,170,118,.2);border:1px solid rgba(196,170,118,.5);border-radius:6px;padding:3px 10px;cursor:pointer;white-space:nowrap}@media(max-width:640px){#mjBar{top:auto;bottom:210px;font-size:12px}}';
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.id = 'mjBar'; bar.innerHTML = '<b></b><span></span><button type="button">離境</button>';
  bar.querySelector('button').addEventListener('click', e => { e.stopPropagation(); leave('你離開了秘境。'); hud(); });
  document.body.appendChild(bar); let barK = '';
  function hud() {
    const R = RUN, k = R ? R.s.name + TN[R.tier] + '|' + (R.stage === 0 ? '清剿守境妖物（第 ' + Math.max(1, R.wave) + '/2 波・餘 ' + alive() + '）' : R.stage === 1 ? R.hint : R.stage === 2 ? '擊敗守藥之主' : R.stage === 3 ? '採取主藥（F）' : '已得藥材') : '';
    if (k === barK) return; barK = k; bar.classList.toggle('on', !!R); if (R) { const q = k.split('|'); bar.children[0].textContent = q[0]; bar.children[1].textContent = q[1]; }
  }
  XX.on('state', s => { if (s === 'title') { barK = ''; bar.classList.remove('on'); } });

  // ---------------------------------------------------------------------------------------------
  // 入口
  // ---------------------------------------------------------------------------------------------
  function menu(id) {
    const s = LIST[id], ch = [1, 2, 3].map(t => { const w = why(id, t); return { label: TN[t] + '（' + getText(id, t) + '）', pri: !w, disabled: !!w, reason: w, act: () => { start(id, t); return null; } }; });
    const w1 = why(id, 1);
    return { id: 'mijing', seal: s.seal, name: s.name, title: '青州秘境', instant: true, text: s.lore + '\n\n試煉「' + TRIAL[s.trial][0] + '」：' + TRIAL[s.trial][1] + '。\n首次通過與每日首次，藥材雙份。' + (w1 ? '\n\n※ ' + w1 : ''), choices: ch.concat([{ label: '離開', leave: true, act: () => null }]) };
  }
  const open = id => talk(menu(id));
  let gT = 0;
  function gateTick(dt) {
    if ((gT -= dt) > 0) return; gT = 1.1; hud(); if (P.y > 0) return;
    for (const id in LIST) { const g = gate(id); if (!g || hyp(P.x - g.x, P.z - g.z) > 80 || RS && RS.entrances[id] && RS.entrances[id].quiet) continue; const e = LIST[id].el;
      fx('ring', { x: g.x, y: g.y + .1, z: g.z, r: 2.6, element: e, dur: 1.4, a: .9 }); fx('pillar', { x: g.x, y: g.y, z: g.z, r: 1.3, taper: .8, h: opened() ? 11 : 4, style: 1, element: e, dur: 1.5, a: .8 }); }
  }
  XX.onReady(function mijingInit() {
    const F = XX.playerFx; if (!F || !F.addInteractable) return;
    for (const id in LIST) { const g = gate(id); const E = RS && RS.entrances[id]; F.addInteractable({ id: 'mj_' + id, x: g.x, y: null, z: g.z, r: E && E.r || 3.4, prio: .5, label: E && E.label || '秘境・' + LIST[id].name, onInteract: () => open(id) }); }
  }, 'mijingInit');
  if (QZ && QZ.paintMap) { const p0 = QZ.paintMap; QZ.paintMap = function (g, sx, sy) { const r = p0.apply(this, arguments);
    try { if (opened()) for (const id in LIST) { const p = gate(id), m = QZ.mapXY(p.x, p.z); g.font = '700 12px serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,250,235,.9)'; const t = '◎' + LIST[id].name; g.strokeText(t, m.x * sx, m.y * sy + 13); g.fillStyle = '#5b3a86'; g.fillText(t, m.x * sx, m.y * sy + 13); } } catch (e) { XX.logErr('mijing.paint', e); } return r; }; }

  // ---------------------------------------------------------------------------------------------
  // 丹師代煉
  // ---------------------------------------------------------------------------------------------
  const DAN = {                                          // pill → recipe, 赤爐's rate, fee
    pill_05: { rec: 'alc_13', rate: 30, fee: 200, t: '第一重' }, pill_06: { rec: 'alc_15', rate: 35, fee: 160, t: '第一重' }, pill_07: { rec: 'alc_17', rate: 22, fee: 450, t: '第二重' },
    pill_08: { rec: 'alc_18', rate: 26, fee: 380, t: '第一、二重' }, pill_09: { rec: 'alc_19', rate: 18, fee: 700, t: '第二、三重' }, pill_10: { rec: 'alc_20', rate: 15, fee: 900, t: '第三重' }
  };
  const LOSE = ['「轟」的一聲，爐蓋飛上了天。赤爐抹了一把臉上的灰：「……我說過了，十爐九廢。」', '爐裡只剩一團焦黑。赤爐蹲在爐前看了很久：「火候差了半息。別人的藥，我的手，總是差這半息。」', '丹成了七分，忽然裂作兩半。赤爐嘆氣：「可惜。這顆丹不認得我。」'];
  const recOf = p => XX.craft.recipes.find(r => r.id === DAN[p].rec);
  const mine = p => { const r = XX.craft.calcRate(DAN[p].rec, { assist: 'none' }); return r ? r.rate : 0; };
  const matsText = p => recOf(p).mats.map(([i, n]) => iname(i) + ' ' + TL.has(i) + '/' + n).join('、');
  const lack = p => recOf(p).mats.filter(([i, n]) => TL.has(i) < n);
  const rateText = p => '（' + matsText(p) + '；赤爐代煉 ' + DAN[p].rate + '%，自己煉 ' + mine(p) + '%；' + (XX.dan ? XX.dan.whereText(DAN[p].rec) : '按 L') + '）';
  function alchemist(p, tail, head) {
    const d = DAN[p], miss = lack(p), lv = XX.craft.stats('alchemy').lv, me = mine(p); tail = tail || [{ label: '離開', leave: true, act: () => null }];
    const text = (head ? head + '\n\n' : '') + '「' + iname(p) + '，我替你開爐，十爐能成' + (d.rate >= 30 ? '三' : d.rate >= 20 ? '兩' : '一') + '爐，不是我謙虛。」赤爐敲敲爐壁，「丹隨主人。自己採的藥、自己守的火，丹才認得你。煉丹師的等級練上去，比求誰都強。」';
    return { id: 'saga', seal: '赤', name: '赤爐', title: '碧竹丹宗・丹師', text, instant: !!head, why: matsText(p) + '　主藥在秘境' + d.t + '。你：煉丹師 ' + lv + ' 級，自己煉 ' + me + '%。',
      choices: [
        { label: '請赤爐開爐（成功率 ' + d.rate + '%，' + d.fee + ' 靈石）', disabled: !!miss.length || stones() < d.fee, reason: miss.length ? '還缺：' + miss.map(m => iname(m[0])).join('、') : '靈石不足', act: () => refine(p, tail) },
        { label: '借爐自己煉（成功率 ' + me + '%）', pri: me >= d.rate, act: () => { setTimeout(() => XX.craft.open('alchemy', d.rec), 60); return null; } }
      ].concat(tail) };
  }
  function refine(p, tail, roll) {
    const d = DAN[p], rec = recOf(p); if (lack(p).length || stones() < d.fee) return alchemist(p, tail);
    C.addStones(-d.fee); for (const [i, n] of rec.mats) TL.take(i, n);
    const ok = (roll != null ? roll : rnd() * 100) < d.rate; SV.tries++; ssave();
    try { XX.xvfx && XX.xvfx.alchemyFx && XX.xvfx.alchemyFx(XX.body || null, 3, ok, ok); } catch (e) { /* fx */ }
    if (ok) TL.give(p, 1);
    const xp = XX.craft.addXp('alchemy', ok ? 60 : 90); XX.emit('danRefine', p, ok);
    if (!ok) return alchemist(p, tail, LOSE[SV.tries % LOSE.length] + '\n\n（藥材盡毀。你在旁邊看清了火候的變化，煉丹熟練度 +' + xp.gain + '）');
    return { id: 'saga', seal: '赤', name: '赤爐', title: '碧竹丹宗・丹師', text: '爐蓋輕輕一跳，一顆丹藥浮了上來。赤爐愣了半天，忽然跳起來：「成了！真成了！你今天是踩了什麼好運！」\n\n獲得：' + iname(p) + ' ×1（煉丹熟練度 +' + xp.gain + '）', instant: true, choices: [{ label: '收好丹藥', pri: true, leave: true, act: () => null }] };
  }
  const listDan = () => ({ id: 'saga', seal: '赤', name: '赤爐', title: '碧竹丹宗・丹師', text: '「突破用的丹，我都能開爐。能不能成，看天。」', instant: true,
    choices: Object.keys(DAN).filter(p => imm() >= (p < 'pill_07' ? 4 : p < 'pill_09' ? 5 : 6)).map(p => ({ label: iname(p) + (lack(p).length ? '（缺藥）' : '（藥材齊全）'), act: () => alchemist(p, [{ label: '看別的丹', act: listDan }]) })).concat([{ label: '離開', leave: true, act: () => null }]) });
  G.extra['赤爐'] = () => (opened() ? [{ label: '託煉突破丹', act: listDan }] : []);

  // ---------------------------------------------------------------------------------------------
  // 石坪造景
  // ---------------------------------------------------------------------------------------------
  XX.arch && XX.arch.addBuilder && XX.arch.addBuilder('mijing', function mijingBuild(K) {
    for (const id in LIST) {
      const s = LIST[id], R = s.r; if (s.def) continue;
      K.beginChunk('mijing:' + id, { far: 240, farLow: 200 });
      K.sub(s.x, s.y, s.z, 0, () => {
        XX.qzSites && XX.qzSites.realm(id, s.x, s.y, s.z, R, s.col, s.glow);   // [qzbuild] 實物模型；這裡只留碰撞圈與燈
        for (let k = 0; k < 30; k++) {                     // the rim: rocks, and what each realm grows
          const a = k / 30 * TAU, r = R - 1.1, x = Math.sin(a) * r, z = Math.cos(a) * r;
          K.colCircle(x, z, 1.35, -1, 9);
        }
        for (let k = 0; k < 9; k++) {
          if (k === 4) continue;                         // the way in
          const a = (k + .5) / 9 * TAU, r = R - 3.6, x = Math.sin(a) * r, z = Math.cos(a) * r;
          K.colCircle(x, z, id === 'mu' ? .5 : id === 'shi' ? .9 : id === 'shui' ? .8 : 1, -1, id === 'mu' || id === 'shui' ? 6 : id === 'shi' ? 4 : 5);
          if (k % 3 === 0) K.light(x * .9, 2.0, z * .9, 2.2, s.glow.map(v => v * .5 + .4), .42, 'lantern', true);
        }
        K.light(0, 1.0, 0, 2.4, s.glow.map(v => v * .5 + .4), .26, 'lantern', true);
      });
      K.endChunk();
    }
  });

  XX.mijing = {
    stage(id, tier) { const s = LIST[id]; if (!s) return false; if (!RUN) begin(id, clamp(tier | 0, 1, 3)); return true; },                       // 舞台網址與測試用：不查條件
    list: LIST, dan: DAN, gate, open, menu, start, leave, busy, why, opened, alchemist, refine, rateText, mine,
    get state() { return RUN ? { id: RUN.id, tier: RUN.tier, stage: RUN.stage, wave: RUN.wave, alive: alive(), hint: RUN.hint } : null; }, get save() { return SV; }, get run() { return RUN; },
    debugWin() { if (!RUN) return false; for (const e of RUN.foes) if (e.alive) C.damageEnemy(e, 1e12, { raw: true }); return true; },
    debugSkip() { if (!RUN) return false; if (RUN.stage === 1) next(); else if (RUN.stage === 3) harvest(); return true; }
  };
})();
