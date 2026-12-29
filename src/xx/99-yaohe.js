// 99-yaohe.js — 妖核系統
//   擊殺「領主」以上的妖物（階位 領主／王、首領、世界首領；塔中妖王亦然）有機會落下妖核：
//   妖核封印了該妖物的一部分能力與詞條——本命天賦（種族）、詞綴（強壯／堅甲／狂暴…）、屬性。
//   妖物越強，妖核越強、詞條越多：領主核 1–2 條、妖王核 2–3、首領核 3–4、世界首領核 4–5；數值隨妖物境界成長。
//   裝備（84-gear-gen）小機率帶 1–3 個妖核孔；於「妖核」面板把妖核鑲入孔中，詞條即加到該件裝備上。取出不損，亦可化為靈石。
//   Save key 'yaohe' { list: [core], n }；core = { id, name, src, tier, el, p, lines: [{ m, v, k }] }（鑲嵌後存在裝備 spec.cores 中）
//   API XX.yaohe { state, open(gearUid), give(core), make(type, o), sockets(uid), embed(uid, i, coreId), unembed(uid, i), debugDrop(tier) }
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const ES = XX.enemySys, TL = XX.townLife, GG = XX.gearGen, C = XX.combat;
  if (!TL || !GG || !TL.regenGear || !TL.gearSpec) { XX.logErr && XX.logErr('yaohe', new Error('townLife / gearGen missing — 妖核 disabled')); return; }
  const rnd = Math.random;
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.abs(n) >= 10 ? Math.round(n) : Math.round(n * 10) / 10;

  // ---------------------------------------------------------------------------------------------
  // data
  // ---------------------------------------------------------------------------------------------
  const TIER = [
    { n: '領主妖核', short: '領主', lines: [1, 2], k: .8, col: '#8fb35a', sell: 60 },
    { n: '妖王妖核', short: '妖王', lines: [2, 3], k: 1.1, col: '#b77ae8', sell: 160 },
    { n: '首領妖核', short: '首領', lines: [3, 4], k: 1.5, col: '#e8924a', sell: 400 },
    { n: '世界妖核', short: '世界', lines: [4, 5], k: 2, col: '#e8574a', sell: 1000 }
  ];
  // 本命天賦（種族）: the creature's innate power
  const INNATE = {
    zhuling: [['mpRegen', 14, '竹靈吐納']], qinghu: [['dodge', 3, '狐影'], ['move', 4, '狐步']], shichan: [['def', 10, '蟾甲']],
    chilang: [['atkSpd', 7, '狼性'], ['dmgMelee', 6, '撕咬']], fengyao: [['dmgSpell', 7, '楓火妖術']], hanjiao: [['hp', 8, '蛟血'], ['statusRes', 10, '寒鱗']],
    bingpo: [['statusRes', 14, '冰魄'], ['mp', 10, '寒魄凝神']], jiankui: [['dmgSword', 12, '劍傀殘意'], ['pen', 8, '劍鋒']], shikui: [['dr', 3.5, '石軀'], ['def', 12, '石甲']],
    canjian: [['dmgSword', 12, '殘劍劍魄'], ['critDmg', 20, '萬劍歸宗']], huilang: [['move', 4, '狼行'], ['atkSpd', 5, '群狼']], yezhu: [['dmgMelee', 8, '野性衝撞'], ['hp', 6, '厚皮']],
    mozhu: [['dmgDot', 12, '墨毒'], ['statusChance', 8, '蛛絲']], gumu: [['hpRegen', 14, '古木生息'], ['hp', 9, '年輪']], shanjun: [['critDmg', 20, '虎威'], ['dmg', 5, '山君之怒']],
    // 青州妖怪（99-qingzhou.js、99-qz-beasts.js）
    qz_qingya_wolf: [['move', 5, '青嵐風行'], ['atkSpd', 6, '群狼']], qz_iron_boar: [['def', 11, '鐵甲'], ['dmgMelee', 7, '蠻衝']], qz_moss_treant: [['hpRegen', 15, '千年生息'], ['hp', 9, '年輪']],
    qz_heisha_thug: [['dmgMartial', 7, '黑煞拳勁'], ['hp', 6, '礦奴悍骨']], qz_ore_spider: [['pen', 8, '噬礦鐵牙'], ['def', 9, '礦殼']], qz_lava_toad: [['dmgDot', 12, '熔岩'], ['def', 8, '赤蟾甲']],
    qz_ember_fox: [['dmgSpell', 8, '赤霞妖火'], ['dodge', 3, '狐影']], qz_lake_serpent: [['hp', 8, '蟒血'], ['statusRes', 10, '碧鱗']], qz_frost_spirit: [['mp', 10, '寒鏡凝神'], ['statusRes', 12, '水靈']],
    qz_bixia_guard: [['dr', 3.5, '青銅身'], ['def', 12, '遺府銅甲']], qz_valley_tiger: [['critDmg', 16, '虎威'], ['dmgMelee', 7, '虎爪']], qz_bone_puppet: [['lifesteal', 2, '陰骨噬生'], ['dmgSword', 9, '骨刃']],
    qz_corpse_spider: [['dmgDot', 13, '腐毒'], ['lifesteal', 2, '血絲']], qz_sea_pirate: [['dmgMartial', 7, '海寇刀路'], ['crit', 2, '搏命']], qz_reef_jiao: [['hp', 10, '巨蛟之血'], ['critDmg', 16, '歸墟怒潮']],
    qz_ancient_sword: [['dmgSword', 13, '太古劍意'], ['pen', 9, '劍魂']], qz_blood_cultist: [['lifesteal', 2.5, '血魔功'], ['dmgSpell', 7, '血咒']], qz_blood_golem: [['dr', 3.5, '血晶軀'], ['lifesteal', 2, '鎮壇血陣']],
    qz_ore_ape: [['dmgMelee', 9, '裂石巨力'], ['def', 9, '玄鐵背甲']], qz_mist_crane: [['dodge', 3.5, '霧隱'], ['move', 5, '鶴翔']], qz_ink_centipede: [['dmgDot', 14, '百足墨毒'], ['pen', 7, '破土']],
    qz_stele_turtle: [['dr', 4, '負碑'], ['hp', 10, '龜息']],
    // 築基敵手（99-qz-remnant.js）
    qz_sword_guard: [['dmgSword', 13, '守洞劍意'], ['dr', 3.5, '劍守']], qz_spirit_moth: [['mp', 12, '噬靈'], ['mpRegen', 15, '鱗粉聚靈']], qz_blood_soldier: [['hpRegen', 15, '血身重聚'], ['lifesteal', 2.5, '血河煞']],
    qz_thunder_stag: [['move', 5, '雷蹄'], ['dmgSpell', 8, '角雷']], qz_silver_ape: [['dmgMelee', 10, '銀背神力'], ['hp', 10, '山魈血氣']], qz_thunder_qilin: [['critDmg', 22, '紫霄雷威'], ['statusRes', 14, '麟甲'], ['dmgSpell', 9, '引雷']], qz_thunder_cub: [['critDmg', 14, '稚雷'], ['statusRes', 9, '幼麟之甲']]
  };
  // 詞綴（70-enemies PREFIXES）
  const PREF = {
    agile: [['atkSpd', 6, '敏捷']], strong: [['hp', 7, '強壯'], ['dmg', 3, '強壯']], armored: [['def', 10, '堅甲']], fierce: [['dmg', 5, '狂暴'], ['critDmg', 12, '狂暴']],
    metal: [['pen', 9, '金鋒']], wood: [['hpRegen', 12, '木生']], water: [['mpRegen', 14, '水潤']], fire: [['dmgDot', 10, '火灼']], earth: [['dr', 3, '厚土']],
    ice: [['statusRes', 12, '玄冰']], thunder: [['atkSpd', 6, '奔雷']], venom: [['dmgDot', 11, '劇毒']]
  };
  const GEN = [['dmg', 4, '妖力'], ['crit', 2, '妖瞳'], ['critDmg', 15, '妖牙'], ['lifesteal', 2, '噬血'], ['cdr', 5, '妖息'], ['exp', 5, '妖元'], ['hp', 6, '妖軀'], ['mp', 8, '妖丹']];
  const MOD_N = { crit: '暴擊', hpRegen: '氣血回復', mpRegen: '內力回復', def: '雙防', atkSpd: '攻速', move: '移速', lifesteal: '吸血', pen: '破防', dmg: '增傷', dmgMelee: '近戰增傷', critDmg: '暴傷', cdr: '冷卻縮減',
    dmgSpell: '術法增傷', statusRes: '異常抗性', dr: '減傷', exp: '修為', mp: '內力上限', hp: '氣血上限', dodge: '閃避', dmgSword: '劍招增傷', dmgDot: '持續傷害', statusChance: '異常機率', dmgMartial: '武道增傷' };
  const modN = m => MOD_N[m] || (GG.ELS && Object.values(GG.ELS).find(e => e.mod && e.mod[0] === m) ? (Object.values(GG.ELS).find(e => e.mod[0] === m).n + '系增傷') : m);

  // ---------------------------------------------------------------------------------------------
  // save
  // ---------------------------------------------------------------------------------------------
  let SV = null;
  function sload() { let v = null; try { v = XX.save.get('yaohe', null); } catch (e) { v = null; } SV = Object.assign({ list: [], n: 0 }, v || {}); if (!Array.isArray(SV.list)) SV.list = []; }
  const ssave = () => { try { XX.save.set('yaohe', SV); } catch (e) { /* storage */ } };
  sload();

  // ---------------------------------------------------------------------------------------------
  // making a core from a creature
  // ---------------------------------------------------------------------------------------------
  function tierOf(e) {
    if (!e || e.mundane || e.summon && !(e.rank >= 6)) return -1;
    if (e.wb) return 3;
    if (e.boss || e.named) return 2;
    if ((e.rank | 0) >= 7) return 1;
    if ((e.rank | 0) >= 6) return 0;
    return -1;
  }
  const CHANCE = [.12, .25, .5, 1];
  function make(type, o) {
    o = o || {};
    const tier = Math.max(0, Math.min(3, o.tier | 0)), T = TIER[tier], p = Math.max(1, +o.p || 1);
    const n = T.lines[0] + (rnd() < .5 ? 1 : 0), scale = T.k * (1 + Math.min(1, p / 50));   // ≈ 黃品 affix ×0.8 (weak 領主) … ×4 (high-realm 世界首領)
    const pool = [];
    for (const x of (INNATE[type] || (o.human ? [['dmgMartial', 7, '武魂']] : []))) pool.push(x);
    if (o.prefix && PREF[o.prefix]) for (const x of PREF[o.prefix]) pool.push(x);
    const el = o.el && GG.ELS && GG.ELS[o.el] ? o.el : null;
    if (el) { const [m, v] = GG.ELS[el].mod; pool.push([m, v * .8, GG.ELS[el].n + '靈']); }
    const gen = GEN.slice().sort(() => rnd() - .5);
    const lines = [], used = {};
    for (const x of pool.concat(gen)) {
      if (lines.length >= n) break; if (used[x[0]]) continue; used[x[0]] = 1;
      lines.push({ m: x[0], v: fmt(x[1] * scale * (.7 + rnd() * .6)), k: x[2] });
    }
    const name = (o.name || '妖物') + '・' + T.short + '核';
    return { id: 'yh' + (++SV.n).toString(36) + (Date.now() % 46656).toString(36), name, src: o.name || '', tier, el, p: Math.round(p * 10) / 10, lines };
  }
  function give(core, quiet) {
    if (!core) return null;
    SV.list.push(core); ssave();
    if (!quiet) toast('獲得妖核：' + core.name + '（' + core.lines.map(l => modN(l.m) + ' +' + l.v).join('、') + '）');
    XX.emit('yaoheGain', core);
    return core.id;
  }
  XX.on('enemyKilled', e => {
    try {
      if (e && (e.noDrop || (e.T && e.T.human))) return; const t = tierOf(e);      // [demon-folk] 人身上沒有妖核
      if (t < 0 || rnd() >= CHANCE[t]) return;
      const nm = (e.T && e.T.name) || e.name || '妖物';
      const core = make(e.type, { tier: t, p: e.p || e.lv, prefix: e.prefix, el: e.element, name: nm, human: !e.yao });
      give(core);
      try { XX.ui.floatText(e.x, (e.y || 0) + (e.h || 2) + .8, e.z, '妖核！', TIER[t].col, 1.3); } catch (er) { /* hud */ }
      try { XX.fx && XX.fx.pillar && XX.fx.pillar({ x: e.x, z: e.z, r: .6, taper: .4, h: 6, style: 0, element: 'lilac', dur: 1.2, a: 1 }); } catch (er) { /* fx */ }
    } catch (err) { XX.logErr('yaohe.drop', err); }
  });

  // ---------------------------------------------------------------------------------------------
  // sockets
  // ---------------------------------------------------------------------------------------------
  const ITEMS = TL.items;
  function sockets(uid) { const it = ITEMS[uid]; return it && it.gen ? (it.sockets | 0) : 0; }
  function embed(uid, i, coreId) {
    const spec = TL.gearSpec(uid), n = sockets(uid); if (!spec || !(i >= 0 && i < n)) return false;
    const k = SV.list.findIndex(c => c.id === coreId); if (k < 0) return false;
    spec.cores = (spec.cores || []).slice(0, n); while (spec.cores.length < n) spec.cores.push(null);
    const old = spec.cores[i]; const c = SV.list.splice(k, 1)[0];
    spec.cores[i] = c; if (old) SV.list.push(old);
    ssave(); TL.regenGear(uid); XX.emit('yaoheEmbed', uid, i, c);
    return true;
  }
  function unembed(uid, i) {
    const spec = TL.gearSpec(uid); if (!spec || !spec.cores || !spec.cores[i]) return false;
    SV.list.push(spec.cores[i]); spec.cores[i] = null; ssave(); TL.regenGear(uid); return true;
  }
  function melt(coreId) {
    const k = SV.list.findIndex(c => c.id === coreId); if (k < 0) return 0;
    const c = SV.list.splice(k, 1)[0], st = Math.round(TIER[c.tier].sell * (1 + c.p / 20)); ssave();
    try { C.addStones(st); } catch (e) { /* */ } return st;
  }

  // ---------------------------------------------------------------------------------------------
  // 打孔道具: 穿靈鑽 (may fail) / 天工鑽 (always) — open one more 妖核孔 (max 3) on generated gear
  // ---------------------------------------------------------------------------------------------
  const DRILL = {
    yh_drill: { name: '穿靈鑽', kind: 'mat', sell: 60, desc: '以妖骨淬成的細鑽，可為裝備開一個妖核孔（上限三孔）。開第一孔必成，第二孔七成、第三孔四成，失敗鑽頭崩毀。在爐前的「妖核」面板使用；吳貨郎有售。' },
    yh_drill2: { name: '天工鑽', kind: 'mat', sell: 300, desc: '天工坊秘製，開妖核孔必定成功（上限三孔），在爐前的「妖核」面板使用。世界首領、修練塔偶有所得。' }
  };
  const DRILL_RATE = [1, .7, .4], DRILL_PRICE = 300;
  function regDrills() { if (!ITEMS0()) return false; for (const k in DRILL) if (!ITEMS0()[k]) ITEMS0()[k] = DRILL[k]; return true; }
  function ITEMS0() { return TL.items; }
  regDrills();
  function giveDrill(id, n, quiet) { regDrills(); if (TL.give(id, n || 1) && !quiet) toast('獲得 ' + DRILL[id].name + ((n | 0) > 1 ? ' ×' + n : '')); }
  function drill(uid, id) {
    regDrills(); id = id === 'yh_drill2' ? 'yh_drill2' : 'yh_drill';
    const spec = TL.gearSpec(uid), it = TL.items[uid]; if (!spec || !it || !it.gen) return { ok: false, msg: '此物無法打孔。' };
    const n = it.sockets | 0; if (n >= 3) return { ok: false, msg: '已有三孔，無法再開。' };
    if (!TL.has(id)) return { ok: false, msg: '沒有' + DRILL[id].name + '。' };
    TL.take(id, 1);
    const rate = id === 'yh_drill2' ? 1 : DRILL_RATE[n];
    if (rnd() >= rate) { XX.emit('yaoheDrill', uid, false); return { ok: false, fail: true, msg: DRILL[id].name + '崩毀，開孔失敗（成功率 ' + Math.round(rate * 100) + '%）。' }; }
    spec.so = n + 1; spec.cores = (spec.cores || []).slice(0, n); TL.regenGear(uid);
    XX.emit('yaoheDrill', uid, true);
    return { ok: true, msg: '「' + TL.items[uid].name + '」開出第 ' + (n + 1) + ' 個妖核孔！' };
  }
  // sources: 吳貨郎 sells 穿靈鑽; 領主+ kills 4 %, bosses 30 %; world boss 1 + 25 % 天工鑽; every 10th tower floor (first clear)
  XX.on('enemyKilled', e => { try { const t = tierOf(e); if (t < 0) return; if (rnd() < [.04, .06, .3, 1][t]) giveDrill('yh_drill', 1); } catch (er) { /* */ } });
  XX.on('worldBossDown', () => { if (rnd() < .25) giveDrill('yh_drill2', 1); });
  XX.on('towerClear', (f, first) => { if (first && f % 10 === 0) giveDrill(f % 50 === 0 ? 'yh_drill2' : 'yh_drill', 1); });
  if (XX.ui && typeof XX.ui.talk === 'function') {
    const orig = XX.ui.talk;
    XX.ui.talk = function (d) {
      try {
        if (d && d.id === 'wu' && Array.isArray(d.cols) && d.cols[0] && Array.isArray(d.cols[0].items) && !d.cols[0].items.some(c => c && c.yh)) {
          const poor = !TL.coins || TL.coins() < DRILL_PRICE;
          d.cols[0].items.push({ label: '穿靈鑽', yh: true, note: DRILL_PRICE + ' 文', disabled: poor, reason: '銅錢不足（需 ' + DRILL_PRICE + ' 文）',
            act: () => { if (!TL.coins || TL.coins() < DRILL_PRICE) return null; TL.addCoins(-DRILL_PRICE); giveDrill('yh_drill', 1, true); toast('買下穿靈鑽（可為裝備開妖核孔）'); return null; } });
        }
      } catch (er) { XX.logErr('yaohe.talk', er); }
      return orig.apply(this, arguments);
    };
  }

  // ---------------------------------------------------------------------------------------------
  // panel
  // ---------------------------------------------------------------------------------------------
  const CSS = `
#xxYh{position:fixed;inset:0;z-index:62;display:none;align-items:center;justify-content:center;background:rgba(10,8,6,.55)}
#xxYh.on{display:flex}
#xxYh .p{width:min(1080px,96vw);height:min(720px,94vh);height:min(720px,94dvh);display:flex;flex-direction:column;background:linear-gradient(170deg,#f6efde,#e6dbc2);border:1px solid #8a6a32;border-radius:6px;box-shadow:0 12px 40px rgba(0,0,0,.5);color:#2a2016;font:13px/1.5 "Noto Serif TC","Songti TC",serif}
#xxYh .hd{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid rgba(110,84,40,.35)}
#xxYh .seal{width:38px;height:38px;display:flex;align-items:center;justify-content:center;background:#7a2a8a;color:#fbe9d0;font:700 22px/1 "Kaiti TC","STKaiti","KaiTi",serif;border-radius:4px}
#xxYh .ttl{font:700 21px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.3em}
#xxYh .tip{color:#7a5a2a;font-size:12px;margin-left:8px}
#xxYh .x{margin-left:auto;width:34px;height:34px;border:0;background:none;font-size:24px;color:#5a4630;cursor:pointer}
#xxYh .bd{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:0}
#xxYh .col{min-height:0;overflow-y:auto;padding:10px 14px 16px}
#xxYh .col+.col{border-left:1px solid rgba(110,84,40,.35)}
#xxYh h5{margin:2px 0 8px;font:700 15px/1.2 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.2em;color:#7a2a20}
#xxYh .cr{position:relative;border:1px solid #b89a62;border-left:4px solid var(--tc);border-radius:5px;background:rgba(255,250,236,.7);padding:6px 10px;margin-bottom:6px;cursor:pointer}
#xxYh .cr.on{outline:2px solid #7a2a8a;background:#fbf2ff}
#xxYh .cr b{color:var(--tc);filter:brightness(.75)}#xxYh .cr small{color:#7a5a2a;margin-left:6px}
#xxYh .cr i{display:block;font-style:normal;color:#5a3a7a;font-size:12px}
#xxYh .cr .ml{position:absolute;right:6px;top:6px;padding:2px 8px;border:1px solid #9a7a42;border-radius:4px;background:#f3e6c8;font-size:11px;cursor:pointer}
#xxYh .gr{border:1px solid #b89a62;border-radius:5px;background:rgba(255,250,236,.55);padding:6px 10px;margin-bottom:6px}
#xxYh .gr{display:flex;gap:10px;align-items:flex-start}#xxYh .gb{flex:1;min-width:0}
body.touch #xxYh :is(.so,.dr button,.dh button,.ml){min-height:44px;box-sizing:border-box}body.touch #xxYh .so.e{display:flex;align-items:center}body.touch #xxYh .ml{line-height:38px}body.touch #xxYh .cr{min-height:58px;padding-right:74px}
#xxYh .gr.fo{outline:2px solid #a8322a}
#xxYh .gr .nm{font-weight:700}#xxYh .gr .eq{display:inline-block;white-space:nowrap;font-size:11px;color:#fff;background:#a8322a;border-radius:3px;padding:0 4px;margin-left:6px}
#xxYh .ss{clear:both;display:flex;gap:6px;margin-top:5px;flex-wrap:wrap}
#xxYh .so{min-width:120px;flex:1;border:1px dashed #9a7a42;border-radius:5px;padding:4px 8px;background:rgba(255,255,255,.4);cursor:pointer;font-size:12px}
#xxYh .so.f{border-style:solid;border-color:var(--tc);background:rgba(122,42,138,.06)}
#xxYh .so.e:hover{background:#fbf2ff}
#xxYh .so b{color:var(--tc);filter:brightness(.75)}#xxYh .so i{display:block;font-style:normal;color:#5a3a7a;font-size:11px}
#xxYh .dr{float:right;display:flex;gap:6px}#xxYh .dr button,#xxYh .dh button{padding:2px 8px;border:1px solid #7a2a8a;border-radius:4px;background:#f6e9fb;color:#5a1a6a;font-size:11px;cursor:pointer}#xxYh .dr small{color:#9a8a6a}
#xxYh .dh{display:flex;gap:10px;align-items:center;margin:-2px 0 8px;color:#5a3a7a;font-size:12px}#xxYh .dh button{margin-left:auto}
#xxYh .none{color:#8a7458;padding:16px 0;text-align:center}
#xxYh .msg{padding:6px 16px;color:#7a2a8a;min-height:30px;border-top:1px solid rgba(110,84,40,.35)}
@media (max-width:700px){#xxYh .bd{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) minmax(0,1.2fr)}#xxYh .col+.col{border-left:0;border-top:1px solid rgba(110,84,40,.35)}#xxYh .tip{display:none}}`;
  let EL = null, selCore = null, focus = null, msg = '', showAll = false;
  function ensure() {
    if (EL) return EL;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    EL = document.createElement('div'); EL.id = 'xxYh';
    EL.innerHTML = '<div class="p" role="dialog" aria-label="妖核"><div class="hd"><span class="seal">核</span><span class="ttl">妖核</span><span class="tip">點選左側妖核，再點右側裝備的空孔即可鑲嵌；點已鑲的孔可取出。</span><button class="x" type="button" aria-label="關閉">×</button></div>' +
      '<div class="bd"><div class="col L"></div><div class="col R"></div></div><div class="msg"></div></div>';
    document.body.appendChild(EL);
    EL.addEventListener('click', ev => {
      const t = ev.target;
      if (t === EL || (t.closest && t.closest('.x'))) { close(); return; }
      const m = t.closest && t.closest('[data-a]'); if (!m) return;
      const a = m.dataset.a;
      if (a === 'core') { selCore = selCore === m.dataset.v ? null : m.dataset.v; msg = selCore ? '已選妖核，點一個空孔鑲入。' : ''; }
      else if (a === 'melt') { ev.stopPropagation(); const c = SV.list.find(x => x.id === m.dataset.v); const st = melt(m.dataset.v); if (st) { msg = '「' + (c ? c.name : '') + '」化為 靈石 +' + st; if (selCore === m.dataset.v) selCore = null; } }
      else if (a === 'drill') { const r = drill(m.dataset.u, m.dataset.v); msg = r.msg; }
      else if (a === 'all') { showAll = !showAll; }
      else if (a === 'sock') {
        const uid = m.dataset.u, i = +m.dataset.i, spec = TL.gearSpec(uid), cur = spec && spec.cores && spec.cores[i];
        if (selCore) { const c = SV.list.find(x => x.id === selCore); if (embed(uid, i, selCore)) { msg = '已將「' + (c ? c.name : '') + '」鑲入「' + ITEMS[uid].name + '」' + (cur ? '（原妖核已取回）' : ''); selCore = null; } }
        else if (cur) { if (unembed(uid, i)) msg = '已取出「' + cur.name + '」'; }
        else msg = '先在左側選一枚妖核。';
      }
      render();
    });
    addEventListener('keydown', ev => { if (EL.classList.contains('on') && ev.code === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); } }, true);
    return EL;
  }
  const linesHTML = c => c.lines.map(l => modN(l.m) + ' +' + l.v + (/^(def|shield)$/.test(l.m) ? '' : '%') + '<small>（' + esc(l.k) + '）</small>').join('　');
  function coreCard(c) {
    return '<div class="cr' + (selCore === c.id ? ' on' : '') + '" data-a="core" data-v="' + esc(c.id) + '" style="--tc:' + TIER[c.tier].col + '"><b>' + esc(c.name) + '</b><small>' + TIER[c.tier].n + '・境界 ' + c.p + '</small>' +
      '<span class="ml" data-a="melt" data-v="' + esc(c.id) + '">化靈石</span><i>' + linesHTML(c) + '</i></div>';
  }
  function gearRows() {
    const gear = TL.gear ? TL.gear() : {}, worn = {}; for (const k in gear) if (gear[k]) worn[gear[k].id] = 1;
    const d1 = TL.has('yh_drill') | 0, d2 = TL.has('yh_drill2') | 0, canDrill = d1 + d2 > 0;
    const ids = Object.keys(ITEMS).filter(id => ITEMS[id] && ITEMS[id].gen && TL.has(id) && ((ITEMS[id].sockets | 0) > 0 || id === focus || (showAll && canDrill) || (canDrill && worn[id])));
    ids.sort((a, b) => (worn[b] | 0) - (worn[a] | 0) || (ITEMS[b].grade | 0) - (ITEMS[a].grade | 0));
    if (focus && ids.includes(focus)) { ids.splice(ids.indexOf(focus), 1); ids.unshift(focus); }
    const head = '<div class="dh">穿靈鑽 ×' + d1 + '　天工鑽 ×' + d2 + (canDrill ? '<button type="button" data-a="all">' + (showAll ? '只看已有孔／裝備中' : '顯示全部裝備（打孔）') + '</button>' : '') + '</div>';
    if (!ids.length) return head + '<div class="none">身上沒有帶妖核孔的裝備。<br>裝備有小機率生成 1–3 個妖核孔；也可用穿靈鑽（吳貨郎有售）或天工鑽開孔。</div>';
    return head + ids.map(id => {
      const it = ITEMS[id];
      const n = it.sockets | 0, dr = n < 3 ? '<span class="dr">' + (d1 ? '<button type="button" data-a="drill" data-u="' + esc(id) + '" data-v="yh_drill">穿靈鑽打孔（' + Math.round(DRILL_RATE[n] * 100) + '%）×' + d1 + '</button>' : '') +
        (d2 ? '<button type="button" data-a="drill" data-u="' + esc(id) + '" data-v="yh_drill2">天工鑽打孔（必成）×' + d2 + '</button>' : '') + (!d1 && !d2 ? '<small>需穿靈鑽／天工鑽方能開孔</small>' : '') + '</span>' : '';
      return '<div class="gr' + (id === focus ? ' fo' : '') + '">' + (XX.itemPage && XX.itemPage.gearTag ? XX.itemPage.gearTag(id, 48) : '') + '<div class="gb"><span class="nm">' + esc(it.name) + '</span>' + (worn[id] ? '<span class="eq">裝備中</span>' : '') + dr + (n ? '' : '<div class="ss"><div class="so e" style="cursor:default">無孔</div></div>') +
        '<div class="ss">' + it.cores.map((c, i) => c ? '<div class="so f" data-a="sock" data-u="' + esc(id) + '" data-i="' + i + '" style="--tc:' + TIER[c.tier | 0].col + '"><b>◆ ' + esc(c.name) + '</b><i>' + linesHTML(c) + '</i></div>'
          : '<div class="so e" data-a="sock" data-u="' + esc(id) + '" data-i="' + i + '">◇ 空孔' + (selCore ? '　<b style="--tc:#7a2a8a">← 鑲入</b>' : '') + '</div>').join('') + '</div></div></div>';
    }).join('');
  }
  function render() {
    if (!EL) return;
    const list = SV.list.slice().sort((a, b) => b.tier - a.tier || b.p - a.p);
    EL.querySelector('.L').innerHTML = '<h5>妖核（' + list.length + '）</h5>' + (list.length ? list.map(coreCard).join('') : '<div class="none">尚無妖核。<br>擊殺「領主」以上的妖物（領主／王階、首領、世界首領、塔中妖王）有機會獲得。</div>');
    EL.querySelector('.R').innerHTML = '<h5>可鑲嵌的裝備</h5>' + gearRows();
    if (XX.itemPage && XX.itemPage.gearFill) XX.itemPage.gearFill(EL.querySelector('.R'));
    EL.querySelector('.msg').textContent = msg;
  }
  function open(uid) {
    ensure(); focus = uid || null; msg = ''; selCore = null;
    try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch (e) { /* lock */ }
    EL.classList.add('on'); render(); return true;
  }
  function close() { if (EL) EL.classList.remove('on'); }

  XX.yaohe = {
    get state() { return SV; }, tiers: TIER, open, close, give, make, sockets, embed, unembed, melt,
    debugDrop(tier, type) { const ts = Object.keys(INNATE), ty = type || ts[(rnd() * ts.length) | 0], T = ES && ES.types && ES.types[ty]; return give(make(ty, { tier: tier | 0, p: 15 + (tier | 0) * 8, prefix: ['strong', 'fierce', 'armored', 'fire'][(rnd() * 4) | 0], el: T && T.element, name: (T && T.name) || ty })); },
    drill, drills: DRILL,
    innates: c => { const R = [], K = new Set((c && c.lines || []).map(l => l.k)); for (const t in INNATE) for (const l of INNATE[t]) if (K.has(l[2]) && !R.some(q => q[2] === l[2])) R.push(l); return R; },      // 這顆核裡的本命天賦 [詞條, 原值, 名字]（靈契傳承用）
    debugSockets(uid, n) { const s = TL.gearSpec(uid); if (!s) return false; s.so = n | 0; TL.regenGear(uid); return true; }
  };
})();
