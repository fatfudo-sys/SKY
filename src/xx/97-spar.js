// 97-spar.js — 切磋與比試
//   鎮上・青竹武館：秦師父門下師兄師妹（強弱不一、招式各異），對話申請「切磋」；對戰時木人樁撤下，在武館院中交手。
//   宗門：師兄、師姐、執事、長老皆可對話申請「比試」，傳送至比武台開打。
//   勝後依難度給：修為、材料、裝備、丹藥（同一對手 10 分鐘內再勝只給少量修為）。
// Reuses 87-route-life's custom duels (startCustomDuel = 武館場地, startCustomRing = 比武台) and rival AI.
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const TL = XX.townLife, RL = XX.route && XX.route.life, C = XX.combat, PL = XX.player;
  if (!TL || !RL || !RL.startCustomDuel || !C) { XX.logErr && XX.logErr('spar', new Error('townLife / route.life missing — spar disabled')); return; }
  const PI = Math.PI, hyp = Math.hypot;
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const gY = (x, z) => { let y = 0; try { y = XX.groundY(x, z); } catch (e) { y = 0; } return isFinite(y) ? y : 0; };
  const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null);
  const PP = () => S.player;

  // ---------------------------------------------------------------------------------------------
  // rosters
  // ---------------------------------------------------------------------------------------------
  const K = RL.kits || {};
  const DIFF = [['易', '#7fbf7f'], ['中', '#d8c36a'], ['難', '#e39a4f'], ['極', '#e0604f'], ['宗師', '#b980e0']];
  const diffOf = rel => rel < .95 ? 0 : rel < 1.1 ? 1 : rel < 1.25 ? 2 : rel < 1.45 ? 3 : 4;
  const TOWN = [
    { id: 'cui', name: '阿翠', title: '小師妹', rel: .8, kit: 'jw', look: 'woman,young,pink,topknot,fists', x: -10.6, z: -285.4, yaw: PI,
      ch: '{師兄}手下留情呀——看招！', yl: '哎喲，不打了不打了！', win: '嘻嘻，你再多紮紮馬步吧。',
      moves: [
        { id: 'jab3', n: '連環掌', shape: 'cone', r: 2.6, angle: 90, mult: .35, hits: 3, gap: .18, wind: .5, act: .55, rec: .4, cd: 2, range: 2.4, anim: 'slash', el: 'physical' },
        { id: 'sweep', n: '掃堂腿', shape: 'circle', r: 2.6, mult: .8, kb: 3, wind: .7, act: .3, rec: .6, cd: 6, range: 2.2, anim: 'spin', el: 'physical' },
        { id: 'dash', n: '燕子抄水', shape: 'line', len: 5, w: 1.4, mult: .9, wind: .6, act: .25, rec: .5, cd: 6, range: 5.5, min: 2.5, anim: 'dash', dash: 4, el: 'physical' }] },
    { id: 'lei', name: '石磊', title: '二師兄', rel: 1, kit: 'mo', look: 'man,stocky,brown,headband,staff', x: -18.6, z: -285.4, yaw: PI,
      ch: '師父教的棍法，我練了三年。來！', yl: '好！是我棍法不到家。', win: '下盤不穩，回去紮馬。',
      moves: [
        { id: 'sweep', n: '橫掃千軍', shape: 'cone', r: 3.4, angle: 150, mult: 1, wind: .8, act: .3, rec: .6, cd: 2.6, range: 3.1, anim: 'slash', el: 'physical' },
        { id: 'poke', n: '棍點三江', shape: 'line', len: 4.5, w: 1.2, mult: .9, wind: .6, act: .25, rec: .5, cd: 3.4, range: 4.2, anim: 'thrust', el: 'physical' },
        { id: 'smash', n: '泰山壓頂', shape: 'circle', r: 3, mult: 1.4, kb: 5, wind: 1.1, act: .3, rec: .8, cd: 9, range: 2.6, anim: 'spin', el: 'earth' },
        { id: 'bell', n: '鐵布衫', shield: .18, wind: .6, act: .2, rec: .3, cd: 99, once: true, range: 99, anim: 'cast', at: .7 }] },
    { id: 'qing', name: '柳青', title: '三師姐', rel: 1.12, kit: 'jw', look: 'woman,young,teal,topknot,sword', x: -10.6, z: -295.6, yaw: 0, block: true,
      ch: '劍下無眼，你可要看仔細了。', yl: '劍走偏鋒……是我輸了。', win: '出劍太慢，還差得遠。',
      moves: [
        { id: 'quick', n: '青竹快劍', shape: 'cone', r: 3, angle: 100, mult: .4, hits: 3, gap: .2, wind: .55, act: .6, rec: .45, cd: 2.2, range: 2.8, anim: 'slash', el: 'metal' },
        { id: 'thrust', n: '一點寒芒', shape: 'line', len: 6, w: 1.4, mult: 1.2, wind: .7, act: .25, rec: .6, cd: 5, range: 6, min: 2.5, anim: 'dash', dash: 5, el: 'metal' },
        { id: 'qi', n: '竹影劍氣', shape: 'line', len: 9, w: 1.2, mult: 1, wind: .75, act: .3, rec: .5, cd: 4.5, range: 8, anim: 'cast', el: 'wood' },
        { id: 'rage', n: '運劍', buff: 'atk', wind: .6, act: .2, rec: .3, cd: 16, range: 99, anim: 'cast' }] },
    { id: 'yue', name: '秦岳', title: '大師兄', rel: 1.3, kit: 'jw', look: 'man,young,grey,redsash,sabre', x: -18.6, z: -295.6, yaw: 0, block: true,
      ch: '家父的刀法，我只學了七成。今日請你指教。', yl: '好俊的身手……家父沒看錯人。', win: '刀意未成，再來。',
      moves: (K.jw || []).concat([
        { id: 'gang', n: '開山刀罡', shape: 'line', len: 10, w: 1.6, mult: 1.3, wind: .9, act: .3, rec: .6, cd: 7, range: 9, anim: 'cast', el: 'metal' },
        { id: 'heal', n: '調息', heal: .15, wind: .9, act: .2, rec: .4, cd: 99, once: true, range: 99, anim: 'cast', at: .4 }]) }
  ];
  // the dojo yard (lot bb x −23.8…−8.8, z −297…−284; 木人樁 at x −12.8)
  const AR = { x: -13.8, z: -290.5, r: 6.2 };
  const SECT = [
    { id: 'fang', name: '方遠', title: '外門師兄', rel: 1, kit: 'sw', look: 'man,young,blue,topknot,sword', x: 27, z: -10, yaw: -PI / 2,
      ch: '久聞{師弟}天梯奪魁，今日領教！', yl: '佩服佩服，方某甘拜下風。', win: '承讓了。',
      moves: [K.sw && K.sw[0], K.sw && K.sw[1], K.sw && K.sw[2]].filter(Boolean) },
    { id: 'bai', name: '白芷', title: '內門師姐', rel: 1.15, kit: 'mu', look: 'woman,young,lilac,topknot,fan', x: 27, z: -26, yaw: -PI / 2, fan: true,
      ch: '我的蝶粉扇，可不講情面。', yl: '……毒性都奈何不了你？有意思。', win: '回去多讀讀毒經吧。',
      moves: K.mu || [] },
    { id: 'wei', name: '衛玄', title: '傳功長老', rel: 1.45, kit: 'jn', look: 'man,old,grey,topknot,robe', x: 6, z: -30, yaw: PI * .75, block: true,
      ch: '老夫傳功四十載，便讓你見識何謂內家真力。', yl: '後生可畏……傳功堂的典籍，你可隨時來閱。', win: '心浮氣躁，回去打坐三日。',
      moves: (K.jn || []).concat([{ id: 'wan', n: '御劍訣', wan: true, mult: .75, wind: .6, act: 1, rec: .6, cd: 10, range: 99, anim: 'cast' }]) }
  ];
  // existing 88-ch1 sect NPCs: a 「申請比試」 choice is added to their dialogs
  const SECT_EXT = {
    '趙小安': { id: 'zhao', name: '趙小安', title: '外門師弟', rel: .85, kit: 'jw', look: 'boy,young,white,headband', ch: '{師兄}！我也想試試自己的斤兩！', yl: '我、我還要多練……', moves: K.jw || [] },
    '蘇清荷': { id: 'su', name: '蘇清荷', title: '丹房師姐', rel: 1.05, kit: 'mo', look: 'woman,young,teal,topknot', ch: '點到為止，傷了我可治不了你。', yl: '{師弟}好厲害，回頭給你配副補藥。', moves: K.mo || [] },
    '周執事': { id: 'zhou', name: '周執事', title: '外門執事', rel: 1.2, kit: 'jn', look: 'man,grey,topknot,robe', ch: '執事也要考校弟子，來吧。', yl: '嗯，根基紮實，記你一功。', moves: K.jn || [] },
    '林岫': { id: 'lin', name: '林岫', title: '雲夢執劍師姐', rel: 1.28, kit: 'sw', look: 'woman,young,white,topknot,sword', block: true, ch: '比試就比試，我可不會讓你。', yl: '……好劍。下回我不會輸。', moves: K.sw ? K.sw.filter(a => !a.ph) : [] },
    '墨長老': { id: 'mo', name: '墨長老', title: '藏經閣長老', rel: 1.5, kit: 'mu', look: 'man,old,black,staff', block: true, ch: '想跟老夫過招？生死自負。', yl: '哼……有點意思。', moves: (K.mu || []).concat(K.jn ? [K.jn[0]] : []) },
    '玄松長老': { id: 'xuansong', name: '玄松長老', title: '外門長老', rel: 1.6, kit: 'jn', look: 'man,old,grey,topknot', block: true, ch: '既是求教，老夫便陪你走幾招。', yl: '善。你的道，已有了雛形。', moves: (K.jn || []).concat(K.mo ? [K.mo[1]] : []) },
    '雲裳': { id: 'yunshang', name: '雲裳', title: '接引弟子', rel: .9, kit: 'mo', look: 'woman,young,sect', ch: '接引弟子也是練過的，{師弟}請！', yl: '果然是天梯魁首……雲裳服了。', moves: K.mo || [] },
    '玄霜仙子': { id: 'xuanshuang', name: '玄霜仙子', title: '劍峰峰主', rel: 1.75, kit: 'sw', look: 'woman,white,silver,sword', block: true, ch: '劍峰之劍，只問心志。拔劍吧。', yl: '心志堅定，劍意已成……難得。', moves: (K.sw || []).concat(K.jn ? [K.jn[0]] : []) },
    '赤陽長老': { id: 'chiyang', name: '赤陽長老', title: '丹器峰峰主', rel: 1.7, kit: 'jn', look: 'man,big,red,sword', block: true, ch: '老夫這把赤陽劍，地火裡淬了三百年！', yl: '哈哈哈！好{小子}，火候夠了！', moves: (K.jn || []).concat(K.sw ? [K.sw[0]] : []) },
    '雲嵐真人': { id: 'yunlan', name: '雲嵐真人', title: '雲夢宗主', rel: 1.9, kit: 'sw', look: 'man,old,white,gold,topknot', block: true, ch: '宗主出手，向不留情。你可想清楚了？', yl: '善哉。雲夢後繼有人。', moves: (K.sw || []).concat(K.jn || []) }
  };

  // ---------------------------------------------------------------------------------------------
  // save: cooldowns & win counts
  // ---------------------------------------------------------------------------------------------
  let SV = XX.save.get('spar', null);
  if (!SV || typeof SV !== 'object') SV = { cd: {}, w: {} };
  SV.cd = SV.cd || {}; SV.w = SV.w || {};
  const ssave = () => { try { XX.save.set('spar', SV); } catch (e) { /* storage */ } };
  const COOL = 10 * 60 * 1000;
  const cooling = n => Math.abs(Date.now() - (SV.cd[n.id] || 0)) < COOL;

  // ---------------------------------------------------------------------------------------------
  // duel state
  // ---------------------------------------------------------------------------------------------
  const ST = { cur: null, kind: null };
  const busy = () => { try { return !!RL.duel(); } catch (e) { return false; } };
  const myDuel = () => !!ST.cur && busy();
  const playerP = () => { const r = RLM(); return r ? r.P() : Math.max(1, (PL.lv | 0) / 3); };
  const pOf = n => Math.max(1, Math.round(playerP() * n.rel * 100) / 100);
  const lab = p => { const r = RLM(); try { return r ? r.label(p).text : 'Lv.' + Math.round(p); } catch (e) { return ''; } };
  function defOf(n) {
    return { name: n.name, title: n.title, p: pOf(n), kit: n.kit, look: n.look, ch: n.ch, yl: n.yl, win: n.win, block: !!n.block, fan: !!n.fan };
  }
  function prepRival(e, n, chip) {
    if (!e) return;
    if (n.moves && n.moves.length) e.kit = n.moves;
    e.chip = chip; e.elite = true; e.boss = false;
  }

  function startTown(n) {
    if (busy()) { toast('正在比試之中。'); return; }
    ST.cb = null; ST.field = false;
    try { C.clearDummies && C.clearDummies(); } catch (e) { /* combat */ }
    const px = AR.x - 3, pz = AR.z;
    try { XX.teleport(px, pz, PI / 2); } catch (e) { /* */ }
    const d = Object.assign(defOf(n), { offA: PI / 2, dist: 3, hpK: 1.5 + n.rel * .3, atkK: .75 + n.rel * .1 });
    ST.cur = n; ST.kind = 'town';
    const rs = RL.startCustomDuel([d], {
      arena: { x: AR.x, y: gY(AR.x, AR.z), z: AR.z, r: AR.r }, noExp: true, tokens: 1,
      retreat: { x: -8.2, z: -290.5, yaw: -PI / 2 },
      banner: ['武館切磋', n.title + '　' + n.name],
      onWin: () => won(n, 'town'), onLose: () => lost(n, 'town')
    });
    if (!rs) { ST.cur = null; return; }
    prepRival(rs[0], n, '切磋');
    XX.emit('sparStart', n.id, 'town');
  }
  // cb: { win() → [extra reward lines], lose(), at:{x,y,z,r} 就地交手（不上比武台）, banner } — 賭鬥、他處人物（99-zp-1-people.js）
  const FZ = { x: 0, z: 0, r: 60, on: () => ST.field && myDuel() };
  if (XX.world && Array.isArray(XX.world.unsafe)) XX.world.unsafe.push(FZ);
  function startSect(n, cb) {
    if (busy()) { toast('正在比試之中。'); return; }
    ST.cur = n; ST.kind = 'sect'; ST.cb = cb || null; ST.field = !!(cb && cb.at);
    if (ST.field) {
      FZ.x = cb.at.x; FZ.z = cb.at.z;
      const rs = RL.startCustomDuel([Object.assign(defOf(n), { named: true, dist: 6, hpK: 1.7 + n.rel * .4, atkK: .8 + n.rel * .12 })], { arena: { x: cb.at.x, y: cb.at.y, z: cb.at.z, r: cb.at.r || 20 }, noExp: true, tokens: 1, banner: [cb.banner || '切磋', n.title + '　' + n.name], onWin: () => won(n, 'sect'), onLose: () => lost(n, 'sect') });
      if (!rs) { ST.cur = ST.cb = null; return false; }
      prepRival(rs[0], n, '比試'); XX.emit('sparStart', n.id, 'sect'); return true;
    }
    const e = RL.startCustomRing(defOf(n), {
      banner: (cb && cb.banner) || '宗門比試', hpK: 1.7 + n.rel * .4, atkK: .8 + n.rel * .12, noExp: true,
      onWin: () => won(n, 'sect'), onLose: () => lost(n, 'sect')
    });
    if (!e) { ST.cur = ST.cb = null; return false; }
    prepRival(e, n, '比試');
    XX.emit('sparStart', n.id, 'sect'); return true;
  }

  // ---------------------------------------------------------------------------------------------
  // rewards
  // ---------------------------------------------------------------------------------------------
  const rnd = Math.random;
  const iname = id => { const it = TL.items && TL.items[id]; return it ? it.name : id; };
  function giveItem(id, n, out) { if (!TL.items || !TL.items[id] || !(n > 0)) return; TL.give(id, n); out.push(iname(id) + (n > 1 ? ' ×' + n : '')); }
  const pick = a => a[(rnd() * a.length) | 0];
  function won(n, kind) {
    const t = diffOf(n.rel), cool = cooling(n), out = [];
    const r = RLM(), P0 = playerP(), base = r && r.E ? r.E(P0) : 10 * Math.pow(P0, 1.5);
    const ex = Math.round(base * [1.2, 2, 3, 4.5, 6.5][t] * (kind === 'sect' ? 1.3 : 1) * (cool ? .3 : 1));
    try {
      const g = r ? r.gain(ex, kind === 'town' ? 'quest' : 'rival', r.style ? r.style() : null) : C.gainExp(ex);
      if (g > 0) out.push('修為 +' + g);
    } catch (e) { XX.logErr('spar.exp', e); }
    if (!cool) {
      if (kind === 'town') {
        const coins = [6, 12, 20, 32, 48][t]; try { TL.addCoins(coins, 'spar'); out.push(coins + ' 文'); } catch (e) { /* */ }
        giveItem(pick(['herb', 'oldIron', 'mt_sand']), 1 + (t >> 1), out);
        if (t >= 2) giveItem('tr_18', 1, out);
        if (rnd() < [.4, .55, .7, .85, 1][t]) giveItem(t >= 3 ? 'pill_12' : pick(['pill_11', 'pill_13']), t >= 2 ? 2 : 1, out);
      } else {
        const st = [20, 35, 55, 85, 130][t]; try { C.addStones(st); out.push('靈石 +' + st); } catch (e) { /* */ }
        giveItem('mt_sand', 1 + t, out);
        if (t >= 1) giveItem(pick(['tr_18', 'tr_19']), 1, out);
        if (t >= 2) giveItem('mt_spirit', 1, out);
        if (t >= 3) { const els = (XX.gearGen && XX.gearGen.EL_IDS) || []; if (els.length) giveItem('mt_jp_' + pick(els), 1, out); }
        if (rnd() < [.5, .6, .75, .9, 1][t]) giveItem(t >= 3 ? 'pill_14' : pick(['pill_12', 'pill_13']), t >= 2 ? 2 : 1, out);
      }
      // equipment
      const gch = (kind === 'town' ? [.12, .22, .35, .55, .8] : [.25, .4, .55, .8, 1])[t];
      if (XX.gearGen && rnd() < gch) {
        try {
          const src = kind === 'sect' && t >= 3 ? 'boss' : 'elite';
          const spec = XX.gearGen.dropFor(src, { lv: PL.lv | 0, zone: (XX.zone && XX.zone.id) || null, realm: PL.tier | 0, owned: TL.state && TL.state.heir, force: true });
          const uid = spec && TL.giveGear(spec);
          if (uid) out.push('裝備：' + iname(uid));
        } catch (e) { XX.logErr('spar.gear', e); }
      }
      SV.cd[n.id] = Date.now();
    }
    SV.w[n.id] = (SV.w[n.id] | 0) + 1; ssave();
    const cb = ST.cb; ST.cb = null; if (cb && cb.win) { try { out.push(...(cb.win() || [])); } catch (e) { XX.logErr('spar.cb', e); } }
    ST.cur = null; ST.kind = null;
    XX.emit('sparWin', n.id, kind, t);
    for (const s of out) toast(s);
    setTimeout(() => {
      try {
        XX.ui.talk({ id: 'spar', seal: n.name[0], name: n.name, title: n.title, text: '「' + (n.yl || '承讓。') + '」\n\n' + (DIFF[t][0]) + '・勝（第 ' + SV.w[n.id] + ' 勝）' + (cool ? '　——方才已切磋過，此番只得些許修為。' : '') + '\n' + (out.length ? '獲得：' + out.join('、') : ''),
          choices: [{ label: '承讓', act: () => null, pri: true }] });
      } catch (e) { /* hud */ }
    }, 2200);
  }
  function lost(n, kind) {
    const cb = ST.cb; ST.cb = null; if (cb && cb.lose) { try { cb.lose(); } catch (e) { XX.logErr('spar.cb', e); } }
    ST.cur = null; ST.kind = null;
    XX.emit('sparLose', n.id, kind);
    setTimeout(() => toast(n.name + '：「' + (n.win || '承讓了。') + '」'), 1400);
  }

  // ---------------------------------------------------------------------------------------------
  // dialogs
  // ---------------------------------------------------------------------------------------------
  function infoText(n, kind) {
    const t = diffOf(n.rel), p = pOf(n), mv = (n.moves || []).map(a => a.n).filter(Boolean);
    const hb = XX.people && XX.people.holdsBack && XX.people.holdsBack(n.name, p) && !/壓低/.test(n.ch || '');   // 境界遠高於此的人，出手有分寸
    return '修為：' + lab(p) + (hb ? '（已壓低境界）' : '') + '　難度：' + DIFF[t][0] + '\n招式：' + (mv.length ? mv.join('、') : '—') +
      '\n' + (kind === 'town' ? '勝可得：修為、銅錢、材料、丹藥，偶得兵器' : '勝可得：修為、靈石、煉器材料、丹藥、裝備') +
      (SV.w[n.id] ? '\n已勝 ' + SV.w[n.id] + ' 場' : '') + (cooling(n) ? '\n（十分鐘內已切磋過：獎勵僅少量修為）' : '');
  }
  function reqDialog(n, kind) {
    const go = kind === 'town' ? '請賜教（在武館切磋）' : '請賜教（上比武台）';
    return {
      id: 'spar', seal: n.name[0], name: n.name, title: n.title,
      text: '「' + (n.ch || '請。') + '」\n\n' + infoText(n, kind),
      choices: [
        { label: go, pri: true, disabled: busy(), reason: '正在比試之中', act: () => { setTimeout(() => (kind === 'town' ? startTown : startSect)(n), 60); return null; } },
        { label: '改日再說', act: () => null }
      ]
    };
  }
  const talk = d => { try { XX.ui.talk(d); } catch (e) { XX.logErr('spar.talk', e); } };
  function townDialog(n) {
    const msg = n.id === 'cui' ? '師父說我進步最快！要不要比劃比劃？' : n.id === 'lei' ? '院裡的木人樁打膩了吧？跟師兄過兩招。' : n.id === 'qing' ? '師父的劍，我學得最像。' : '我是武館大師兄。想切磋，隨時奉陪。';
    talk({ id: 'spar', seal: n.name[0], name: n.name, title: n.title + '・青竹武館', text: msg + '\n\n' + infoText(n, 'town'),
      choices: [{ label: '申請切磋', pri: true, act: () => reqDialog(n, 'town') }, { label: '告辭', act: () => null }] });
  }
  function sectDialog(n) {
    talk({ id: 'spar', seal: n.name[0], name: n.name, title: n.title, text: '「同門較技，點到為止。」\n\n' + infoText(n, 'sect'),
      choices: [{ label: '申請比試', pri: true, act: () => reqDialog(n, 'sect') }, { label: '告辭', act: () => null }] });
  }
  // any other sect dialog (ch1 / route / ch2 ids): build a def from the speaker's role so every sect NPC can be challenged
  const ROLE = [[/宗主|真人/, 1.9, 'sw'], [/峰主|真傳|首座/, 1.75, 'sw'], [/長老/, 1.5, 'jn'], [/執事/, 1.2, 'jn'],
    [/師兄|師姐|執劍|內門/, 1.1, 'sw'], [/師弟|師妹|弟子|外門|接引/, .9, 'jw']];
  const SECT_IDS = { ch1: 1, route: 1, ch2: 1 };
  const NOT_SECT = /管家|獵|叛逃|暗樁|影使|世家|浪客|刺客|少年|毒女|劍客|俗家|三秀|兄弟|競徒|封位/;
  const AUTO = {};
  function sectDef(d) {
    if (!d || !SECT_IDS[d.id] || typeof d.name !== 'string' || !d.name) return null;
    if (SECT_EXT[d.name]) return SECT_EXT[d.name];
    const t = String(d.title || '');
    if (NOT_SECT.test(t) || NOT_SECT.test(d.name)) return null;
    const r = ROLE.find(x => x[0].test(t)); if (!r) return null;
    if (!AUTO[d.name]) {
      const fem = /師姐|師妹|仙子|女/.test(t + d.name);
      AUTO[d.name] = { id: 'auto_' + d.name, name: d.name, title: t, rel: r[1], kit: r[2], look: fem ? 'woman,young,white,topknot,sword' : 'man,grey,topknot,robe',
        block: r[1] >= 1.5, ch: '同門較技，點到為止——請！', yl: '承讓，是我輸了。', moves: K[r[2]] || [] };
    }
    return AUTO[d.name];
  }
  const sectOpen = () => { try { return (RL.stage && RL.stage() === 'done') || !!(TL.joined && TL.joined()); } catch (e) { return false; } };
  // add 「申請比試」 to the 88 sect NPCs' dialogs
  if (XX.ui && typeof XX.ui.talk === 'function') {
    const orig = XX.ui.talk;
    XX.ui.talk = function (d) {
      try {
        const n = sectDef(d);
        if (n && sectOpen() && Array.isArray(d.choices) && !d.choices.some(c => c && c.spar)) {
          d.choices.push({ label: '申請比試', spar: true, note: DIFF[diffOf(n.rel)][0], disabled: busy(), reason: '正在比試之中', act: () => reqDialog(n, 'sect') });
        }
      } catch (e) { XX.logErr('spar.wrap', e); }
      return orig.apply(this, arguments);
    };
  }

  // ---------------------------------------------------------------------------------------------
  // figures + interactables
  // ---------------------------------------------------------------------------------------------
  const ALL = TOWN.map(n => Object.assign(n, { kindS: 'town' })).concat(SECT.map(n => Object.assign(n, { kindS: 'sect' })));
  let inited = false;
  function init() {
    const pfx = XX.playerFx; if (inited || !pfx || !pfx.addInteractable) return;
    inited = true;
    for (const n of ALL) {
      n.y = gY(n.x, n.z);
      n.it = pfx.addInteractable({ id: 'spar_' + n.id, x: n.x, y: n.y, z: n.z, r: 2.6, prio: 1.3, off: true, label: (n.kindS === 'town' ? '切磋・' : '比試・') + n.title + n.name,
        onInteract: () => (n.kindS === 'town' ? townDialog(n) : sectDialog(n)) }) || null;
    }
  }
  function want(n) {
    const p = PP(); if (!p) return false;
    const d = hyp(p.x - n.x, p.z - n.z);
    if (ST.cur === n && busy()) return false;               // the fighting copy is the rival entity
    if (n.kindS === 'town') return d < 45;
    if (XX.lovers && (XX.lovers.taken(n.name) || XX.lovers.home && XX.lovers.home(n.name))) return false;      // 人已經在別處出場（同行、劇情、切磋）：這裡先不站第二個
    return sectOpen() && d < 110;
  }
  let slow = 0;
  function sync() {
    const mk = RL._int && RL._int.mkFig, rm = RL._int && RL._int.rmFig, p = PP(); if (!mk || !rm || !p) return;
    for (const n of ALL) {
      const w = want(n);
      if (n.it) n.it.off = !w || busy();
      if (w && !n.fig) { n.y = gY(n.x, n.z); n.fig = mk({ look: n.look, x: n.x, y: n.y, z: n.z, yaw: n.yaw, who: n.name, name: n.name }); if (n.it) n.it.y = n.y; }
      else if (!w && n.fig) { rm(n.fig); n.fig = null; }
      else if (n.fig) { const d = hyp(p.x - n.x, p.z - n.z); n.fig.yaw = d < 6 ? Math.atan2(p.x - n.x, p.z - n.z) : n.yaw; }
    }
  }
  XX.reg('tick', function sparTick(dt) {
    if (XX.state !== 'play' && XX.state !== 'dead') return;
    if ((slow -= dt) > 0) return; slow = .25;
    try { init(); sync(); if (ST.cur && !busy()) { ST.cur = null; ST.kind = null; } } catch (e) { XX.logErr('spar.tick', e); }
  }, 'sparTick');

  if (Array.isArray(XX.EVENTS)) for (const ev of ['sparStart', 'sparWin', 'sparLose']) if (XX.EVENTS.indexOf(ev) < 0) XX.EVENTS.push(ev);
  XX.spar = {
    busy: () => myDuel(), town: TOWN, sect: SECT, sectExt: SECT_EXT, arena: AR, state: () => SV,
    start(id) { const n = ALL.find(x => x.id === id) || Object.values(SECT_EXT).concat(Object.values(AUTO)).find(x => x.id === id); if (!n) return false; if (TOWN.indexOf(n) >= 0) startTown(n); else startSect(n); return !!ST.cur; },
    nameOf: id => (ALL.concat(Object.values(SECT_EXT), Object.values(AUTO)).find(x => x.id === id) || {}).name || '',
    dialog(id) { const n = ALL.find(x => x.id === id); if (!n) return false; if (n.kindS === 'town') townDialog(n); else sectDialog(n); return true; },
    diffOf, pOf, bout: (n, cb) => startSect(n, cb), info: n => infoText(n, 'sect'), cooling, DIFF
  };
})();
