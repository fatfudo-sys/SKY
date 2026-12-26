// [zhuji] 築基實裝 — 道基品質, 心魔劫, 築基 perks.
//   On a T5 success the 道基 is graded from 靈根, 丹田層數 (99-dantian), 煉氣 surplus over the gate, 靈氣濃度 of the spot,
//   仙武雙修 (先天 / 宗師), 悟性 and the 定心降塵丹 aux pill:
//     score < 30 下品 · < 50 中品 · < 70 上品 · < 88 完美 · else 天道道基.
//   Then 心魔劫 (optional): a shadow of the hero (same power, the hero's school kit) — win: +1 品, lose: −1 品.
//   Perks (築基 and above): mods by 品 (靈力上限 / 法術攻擊 / 修為 / 氣血 / 異常抗性) + 御劍 ×1.25 speed, −30 % drain;
//   金丹 (T6) chance +2 per 品 over 下品 (read by 62 via XX.zhuji.t6Bonus()). Save key 'zhuji'. API XX.zhuji.
(function () {
  const PL = XX.player, C = XX.combat;
  const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null);
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const PI = Math.PI;

  const Q = [
    { n: '下品道基', c: '#a7a7a7', sp: 0, spell: 0, exp: 0, hp: 0, res: 0 },
    { n: '中品道基', c: '#8fd18f', sp: 8, spell: 4, exp: 3, hp: 3, res: 3 },
    { n: '上品道基', c: '#7fb5ff', sp: 16, spell: 8, exp: 6, hp: 6, res: 6 },
    { n: '完美道基', c: '#d6a8ff', sp: 25, spell: 12, exp: 10, hp: 9, res: 10 },
    { n: '天道道基', c: '#ffd36a', sp: 40, spell: 18, exp: 15, hp: 14, res: 15 }
  ];
  const tierOf = s => s < 30 ? 0 : s < 50 ? 1 : s < 70 ? 2 : s < 88 ? 3 : 4;

  let SV = XX.save.get('zhuji', null);
  if (!SV || typeof SV !== 'object') SV = { q: -1, score: 0, demon: null, parts: [] };
  const ssave = () => { try { XX.save.set('zhuji', SV); } catch (e) { /* storage */ } };
  const imm = () => { const R = RLM(); const st = R && R.state(); return st && st.i ? st.i : null; };
  const isZJ = () => { const i = imm(); return !!(i && i.r >= 5); };

  // ---- 道基 score ----
  function score(o) {
    o = o || {}; const R = RLM(), st = R ? R.state() : null, parts = [];
    let g = { kind: null, pts: 12 }; try { const x = XX.hero && XX.hero.rootGrade ? XX.hero.rootGrade() : null; if (x && isFinite(x.pts)) g = x; } catch (e) { /* hero */ }
    parts.push(['靈根', Math.min(30, g.pts)]);
    const dl = XX.dantian ? XX.dantian.state().L : 0; parts.push(['丹田 ' + dl + ' 層', Math.min(30, 3 * dl)]);
    const i = st && st.i, gate = 75, lv = i ? (i.r === 4 ? i.lv : (i.hist && i.hist[0]) || gate) : 0;
    parts.push(['煉氣積累', clamp((lv - gate) / 25 * 15, 0, 15)]);
    let au = 1; try { if (XX.aura && XX.aura.effects) au = XX.aura.effects(S.player.x, S.player.z).cultMul || 1; } catch (e) { au = 1; }
    parts.push(['靈氣濃度 ×' + au.toFixed(1), clamp((au - 1) * 8, 0, 16)]);
    const mr = st && st.m ? st.m.r : 0; if (mr >= 2) parts.push([mr >= 3 ? '仙武雙修・宗師' : '仙武雙修・先天', mr >= 3 ? 10 : 5]);
    const com = (PL.stats && PL.stats.comprehension) || 10; parts.push(['悟性', clamp((com - 10) * .8, -8, 16)]);
    if (o.aux) parts.push(['定心降塵丹', 8]);
    const s = Math.round(parts.reduce((a, p) => a + p[1], 0));
    return { s, parts: parts.map(p => [p[0], Math.round(p[1])]), tier: tierOf(s) };
  }

  // ---- effects ----
  const MODS = {};
  function mods() {
    for (const k in MODS) delete MODS[k];
    if (!isZJ() || SV.q < 0) return MODS;
    const q = Q[SV.q]; MODS.sp = q.sp; MODS.spellAtk = q.spell; MODS.exp = q.exp; MODS.hp = q.hp; MODS.statusRes = 5 + q.res;
    return MODS;
  }
  if (C && Array.isArray(C.modSources)) C.modSources.push(mods);
  XX.reg('tick', () => {                                   // 御劍: faster, cheaper once 築基
    const zj = isZJ(), on = zj && S.player && S.player.fly;
    XX.flyDrainMul = zj ? .7 : 1;
    if (on) XX.move.mods.zhujiFly = 1.25; else if (XX.move.mods.zhujiFly) delete XX.move.mods.zhujiFly;
  }, 'zhujiFly');

  // ---- T5 success → grade → 心魔劫 ----
  let auxNext = false;
  XX.on('breakPrep', (id, o) => { if (id === 'T5') auxNext = !!(o && o.pill); });
  XX.on('breakthrough', (id, ok) => {
    if (id !== 'T5' || !ok) return;
    const r = score({ aux: auxNext }); auxNext = false;
    SV.q = r.tier; SV.score = r.s; SV.parts = r.parts; SV.demon = null; ssave(); recalc();
    setTimeout(() => offer(), 4800);
  });
  const recalc = () => { try { C.recalc(); } catch (e) { /* combat */ } };
  function brief() { return SV.parts.map(p => p[0] + ' ' + (p[1] >= 0 ? '+' : '') + p[1]).join('・'); }
  function offer() {
    if (XX.state !== 'play') { setTimeout(offer, 2000); return; }
    const q = Q[SV.q];
    XX.ui.talk({ id: 'zhuji', seal: '基', name: '道基初成', title: q.n + '（' + SV.score + ' 分）',
      text: '靈液凝於丹田，化作一方道台。\n' + brief() + '\n\n道台初成，心魔隨之而生——渡過心魔劫，道基可再進一品；若敗，道基反損一品。',
      choices: [
        { label: '迎戰心魔', pri: true, note: '勝 +1 品・敗 −1 品', act: () => { startDemon(); return null; } },
        { label: '穩固道基，不渡心魔', act: () => { SV.demon = 'skip'; ssave(); toast('道基穩固：' + Q[SV.q].n); return null; } }
      ] });
  }
  function kitCode() {
    const id = PL.equipped && (PL.equipped.melee || PL.equipped.ranged), code = id ? String(id).slice(0, 2) : 'jn';
    const RL = XX.route && XX.route.life, K = RL && RL.kits; return K && K[code] ? code : 'jn';
  }
  function startDemon() {
    const RL = XX.route && XX.route.life, R = RLM();
    if (!RL || !RL.startCustomDuel || !R) { SV.demon = 'skip'; ssave(); return; }
    if (RL.duel && RL.duel()) { toast('正在比試之中，心魔暫且壓下。'); setTimeout(offer, 8000); return; }
    const p = S.player, fem = (() => { try { return !!(XX.hero && XX.hero.term && XX.hero.term('m', 'f') === 'f'); } catch (e) { return false; } })();
    const ar = { x: p.x, y: p.y, z: p.z, r: 10 };
    const def = { name: '心魔', title: '心魔劫', p: Math.round(R.P() * 1.05 * 100) / 100, kit: kitCode(), look: (fem ? 'woman' : 'man') + ',young,black,mask,sword', block: true,
      ch: '你築的是什麼基？不過是一場夢罷了。', yl: '……你的道心，比我想的更堅。', win: '道基不穩，終歸塵土。', offA: p.yaw || 0, dist: 4, hpK: 1.8, atkK: 1.05 };
    const rs = RL.startCustomDuel([def], {
      arena: ar, curtain: { mood: 'ye', r: 9 }, noExp: true, tokens: 1, banner: ['心魔劫', '道台之上，唯我與我'],
      retreat: { x: p.x, z: p.z, yaw: p.yaw || 0 },
      onWin: () => { SV.demon = 'win'; SV.q = Math.min(4, SV.q + 1); ssave(); recalc(); toast('斬卻心魔！道基升為「' + Q[SV.q].n + '」'); fxGold(); },
      onLose: () => { SV.demon = 'lose'; SV.q = Math.max(0, SV.q - 1); ssave(); recalc(); toast('心魔噬心……道基損為「' + Q[SV.q].n + '」'); }
    });
    const e = rs && rs[0]; if (e) { e.chip = '心魔'; e.elite = true; e.boss = false; e.heart = true; }
  }
  function fxGold() { try { const b = S.player; XX.fx && XX.fx.ring && XX.fx.ring({ x: b.x, y: b.y + .1, z: b.z, r: 3, element: 'gold', dur: 1.1 }); } catch (e) { /* fx */ } }


  XX.zhuji = {
    state: () => ({ on: isZJ(), q: SV.q, name: SV.q >= 0 ? Q[SV.q].n : '', color: SV.q >= 0 ? Q[SV.q].c : '', score: SV.score, parts: SV.parts.slice(), demon: SV.demon, tiers: Q }),
    preview: o => score(o), tiers: Q, t6Bonus: () => (isZJ() && SV.q > 0 ? 2 * SV.q : 0),
    debugSet(q, demon) { SV.q = clamp(q | 0, -1, 4); SV.demon = demon || null; ssave(); recalc(); }, offerDemon: offer, startDemon
  };
})();
