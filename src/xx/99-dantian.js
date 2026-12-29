// [dantian] 丹田擴容 — ways to widen the 丹田 (vessel of 內力 / 靈力).
//   丹田 Lv L (0…cap): 內力上限 +4 %/Lv (62 capN × (1 + K)), 內力 +2 %/Lv (mod mp), 靈力上限 +5 %/Lv (mod sp), 內力回復 +2 %/Lv.
//   擴脈值 x fills toward need(L) = 100 · (1 + 0.6 L); cap by realm: 3 + 3 · 武道境 + 4 · (仙道境 − 3) + 紫府蓮心 (≤ 3).
//   Sources: 打坐衝脈 (meditating with a full bar at 洞府 / 洗靈池 / 靈穴; × 靈脈), 竭而後盈 (drain the bar from ≥ 90 % to ≤ 5 % in a fight),
//   突破 (+60 % of need), 擊殺精英 / 首領, 比試勝, 雙修, and three 天材地寶: 拓脈丹 (回春堂), 玄元靈乳 (drops), 紫府蓮心 (cap +1).
//   Save key 'dantian' { L, x, cap, t }. API XX.dantian.
(function () {
  const PL = XX.player, C = XX.combat;
  const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null);
  const TL = () => XX.townLife || null;
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  let SV = XX.save.get('dantian', null);
  if (!SV || typeof SV !== 'object') SV = {};
  SV.L = clamp(SV.L | 0, 0, 999); SV.x = Math.max(0, +SV.x || 0); SV.cap = clamp(SV.cap | 0, 0, 3); SV.t = SV.t && typeof SV.t === 'object' ? SV.t : {};
  let dirty = false, saveT = 0;
  const ssave = now => { dirty = true; if (now) { try { XX.save.set('dantian', SV); } catch (e) { /* storage */ } dirty = false; } };

  const need = L => Math.round(100 * (1 + .6 * L));
  function capL() {
    const R = RLM(); if (!R) return 3;
    const st = R.state(), m = st.m, i = st.i;
    return 3 + 3 * (m ? m.r : 0) + (i ? 4 * (i.r - 3) : 0) + SV.cap;
  }
  const full = () => SV.L >= capL();

  // ---- effects ----
  const MODS = {};
  function mods() { const L = SV.L; MODS.mp = 2 * L; MODS.sp = 5 * L; MODS.mpRegen = 2 * L; return MODS; }
  if (C && Array.isArray(C.modSources)) C.modSources.push(mods);
  function apply() { const R = RLM(); try { if (R && R.setDantian) R.setDantian(.04 * SV.L); else if (C && C.recalc) C.recalc(); } catch (e) { XX.logErr('dantian.apply', e); } }

  // ---- progress ----
  let capNote = 0;
  function add(n, why, quiet) {
    if (!(n > 0)) return 0;
    if (full()) {
      SV.x = Math.min(need(SV.L), SV.x + n);
      if (!quiet && XX.time - capNote > 60) { capNote = XX.time; toast('丹田已至此境極限（' + SV.L + ' 層）——突破境界或服紫府蓮心方能再拓'); }
      ssave(); return 0;
    }
    SV.x += n; let up = 0;
    while (!full() && SV.x >= need(SV.L)) { SV.x -= need(SV.L); SV.L++; up++; }
    if (full()) SV.x = Math.min(SV.x, need(SV.L));
    if (up) {
      apply();
      try { const b = S.player; XX.ui.floatText(b.x, b.y + 2.4, b.z, '丹田擴容・第 ' + SV.L + ' 層', '#ffd98a', 1.1); if (XX.fx && XX.fx.ring) XX.fx.ring({ x: b.x, y: b.y + .1, z: b.z, r: 2.2, element: 'gold', dur: .9 }); } catch (e) { /* fx */ }
      toast('丹田擴容至第 ' + SV.L + ' 層：內力上限 +' + (4 * SV.L) + '%、靈力上限 +' + (5 * SV.L) + '%');
      XX.emit('dantian', SV.L);
      ssave(true);
    } else if (!quiet && why) { try { const b = S.player; XX.ui.floatText(b.x, b.y + 2.2, b.z, why + ' 擴脈 +' + Math.round(n), '#ffe3a8', .8); } catch (e) { /* fx */ } ssave(); }
    else ssave();
    return up;
  }

  // 打坐衝脈 + 竭而後盈 (tick)
  const MED = { acc: 0 }, DR = { hi: false, t: -99 };
  XX.reg('tick', dt => {
    if (XX.state !== 'play') return;
    saveT += dt; if (dirty && saveT > 5) { saveT = 0; ssave(true); }
    const mpK = PL.mpMax > 0 ? PL.mp / PL.mpMax : 0, spK = PL.spMax > 0 ? PL.sp / PL.spMax : 0;
    const R_ = RLM(); if (PL.meditating && (mpK >= .99 || spK >= .99) && (!R_ || !R_.canTrain || R_.canTrain())) {
      let k = 1; try { if (XX.aura && XX.aura.effects) k = Math.max(.75, Math.min(3.5, XX.aura.effects(S.player.x, S.player.z).cultMul)); } catch (e) { k = 1; }
      MED.acc += dt * .6 * k * (mpK >= .99 && spK >= .99 ? 1.5 : 1);
      if (MED.acc >= 3) { add(MED.acc, '打坐衝脈', full()); MED.acc = 0; }
    } else MED.acc = 0;
    let fight = false; try { fight = !!(XX.enemySys && XX.enemySys.inCombat > 0); } catch (e) { fight = false; }
    if (mpK >= .9) DR.hi = true;
    if (DR.hi && fight && mpK <= .05 && XX.time - DR.t > 45) { DR.hi = false; DR.t = XX.time; add(6 + 2 * SV.L, '竭而後盈'); }
  }, 'dantianTick');

  XX.on('breakthrough', (id, ok) => { if (ok) add(Math.round(.6 * need(SV.L)) + 20, '破境拓脈'); });
  XX.on('enemyKilled', e => {
    if (!e || e.dummy || e.mundane) return;
    if (e.boss) {
      add(25, '首領');
      if (Math.random() < .35) drop('dt_02', e);
      else if (Math.random() < .5) drop('dt_01', e);
      if (Math.random() < .06) drop('dt_03', e);
    } else if (e.elite) {
      add(4, null, true);
      if (Math.random() < .04) drop('dt_01', e);
      if (Math.random() < .01) drop('dt_02', e);
    }
  });
  XX.on('sparWin', (id, kind, t) => { add(6 + 4 * (t | 0), '比試'); if ((t | 0) >= 3 && Math.random() < .3) give('dt_01'); });
  XX.on('daolvDual', () => add(20, '雙修'));
  XX.on('bottleneck', (t, r, ok) => { if (ok) add(Math.round(.3 * need(SV.L)) + 10, '破限拓脈'); });

  // ---- 天材地寶 ----
  const ITEMS = {
    dt_01: { name: '拓脈丹', kind: 'treasure', sell: 20, n: 40, desc: '丹田擴脈 +40（回春堂有售）' },
    dt_02: { name: '玄元靈乳', kind: 'treasure', sell: 60, n: 120, desc: '石鐘乳千年凝成的靈液：丹田擴脈 +120' },
    dt_03: { name: '紫府蓮心', kind: 'treasure', sell: 150, n: 150, cap: 1, desc: '丹田上限永久 +1 層（至多三枚），並擴脈 +150' }
  };
  const PRICE = 260;
  function regItems() { const t = TL(); if (!t || !t.items) return false; for (const k in ITEMS) if (!t.items[k]) t.items[k] = ITEMS[k]; return true; }
  function give(id) { const t = TL(); if (!t || !t.give) return; regItems(); t.give(id, 1); toast('獲得 ' + ITEMS[id].name); }
  function drop(id, e) { give(id); try { XX.ui.floatText(e.x, (e.y || 0) + 2.4, e.z, ITEMS[id].name, '#ffd98a', 1); } catch (er) { /* fx */ } }
  function useIt(id) {
    const it = ITEMS[id];
    if (it.cap) { if (SV.cap >= 3) return { ok: false, msg: '丹田已容三枚蓮心，再服無益。' }; SV.cap++; }
    else if (full() && SV.x >= need(SV.L)) return { ok: false, msg: '丹田已至此境極限，藥力無處可去。' };
    const up = add(it.n, null, true); ssave(true);
    return { ok: true, msg: '藥力化入丹田' + (it.cap ? '，丹田上限 +1 層' : '') + (up ? '，擴容至第 ' + SV.L + ' 層！' : '（擴脈 ' + Math.floor(SV.x) + ' / ' + need(SV.L) + '）') };
  }
  function hookRealm() {
    const R = XX.realm; if (!R || R._dtHook || typeof R.useTreasure !== 'function') return false;
    const o = R.useTreasure; R._dtHook = true;
    R.useTreasure = function (id) { if (ITEMS[id]) return useIt(id); return o.apply(this, arguments); };
    return true;
  }

  // 回春堂・葉郎中 sells 拓脈丹
  if (XX.ui && typeof XX.ui.talk === 'function') {
    const orig = XX.ui.talk;
    XX.ui.talk = function (d) {
      try {
        if (d && d.name === '葉郎中' && Array.isArray(d.choices) && !d.choices.some(c => c && c.dt)) {
          const t = TL(), poor = !t || !t.coins || t.coins() < PRICE;
          d.choices.splice(Math.max(0, d.choices.length - 1), 0, { label: '買拓脈丹', dt: true, note: PRICE + ' 文', disabled: poor, reason: '銅錢不足（需 ' + PRICE + ' 文）',
            act: () => { const tl = TL(); regItems(); if (!tl || !tl.addCoins || tl.coins() < PRICE) return null; tl.addCoins(-PRICE); tl.give('dt_01', 1); toast('買下拓脈丹（丹田擴脈 +40）'); return null; } });
        }
      } catch (e) { XX.logErr('dantian.talk', e); }
      return orig.apply(this, arguments);
    };
  }

  // ---- init ----
  let inited = false;
  function init() { if (inited) return; if (!RLM() || !TL()) return; inited = true; regItems(); hookRealm(); apply(); }
  XX.reg('tick', () => { if (!inited) init(); }, 'dantianInit');
  XX.on('levelup', () => { if (inited) apply(); });

  XX.dantian = {
    state: () => ({ L: SV.L, x: SV.x, need: need(SV.L), cap: capL(), lotus: SV.cap, full: full(), mp: 4 * SV.L, sp: 5 * SV.L }),
    add, need, items: ITEMS, price: PRICE,
    debugSet(L) { SV.L = clamp(L | 0, 0, 999); SV.x = 0; apply(); ssave(true); }
  };
})();
