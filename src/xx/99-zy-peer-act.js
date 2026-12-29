// 玩家之間的互動：走近按 F、或點對方頭上的名字 → 比試、交易、送禮、傳功、雙修、組隊。
// 要對方點頭的事先送邀請；比試的傷害由挨打的那一端自己算（看到對手出招落在身上才扣）。
(() => {
  const TRAIN_CD = 10 * 60e3, DUAL_CD = 10 * 60e3, DUEL_MS = 60e3, NEAR = 3.6;
  const tryq = f => { try { return f(); } catch (e) { return null; } };
  const M = () => XX.mp, PL = () => XX.player, TL = () => XX.townLife;
  const toast = t => tryq(() => XX.ui.toast(t));
  const child = () => !!(XX.heroIsChild && XX.heroIsChild());
  const peer = id => M() && M().live ? M().live().get(id) : null;
  const dist = p => { const b = S.player; return Math.hypot(p.x - b.x, p.z - b.z); };
  const send = (to, op, d) => !!(M() && M().sendRaw({ t: 'act', to, op, d: d || {} }));
  const ch = (label, act, o) => Object.assign({ label, act }, o || {});
  const card = (name, text, choices) => ({ id: 'peer', seal: name[0] || '友', name, title: '道友', text, choices });
  const show = d => tryq(() => XX.ui.talk(d));
  const close = ch('罷了', () => null);
  const gain = ratio => { const r = XX.realm; let g = 0; tryq(() => { const lv = r ? r.P() : 1, ex = Math.max(10, Math.round((r && r.E ? r.E(lv) : 10 * Math.pow(lv, 1.5)) * ratio)); g = r ? r.gain(ex, 'quest') : XX.combat.gainExp(ex); }); return g; };
  const last = { train: 0, taught: 0, dual: 0 };
  let pupil = '';                                        // 答應讓誰傳功（沒答應的不收）
  const left = (t, cd) => Math.max(0, Math.ceil((cd - (Date.now() - t)) / 60e3));
  const out = new Map();                                 // 送出的邀請：to|kind -> { t, data }
  const ask = (p, kind, data, say) => { out.set(p.id + '|' + kind, { t: Date.now(), data }); if (send(p.id, 'ask', Object.assign({ k: kind, child: child() ? 1 : 0 }, data))) toast(say || '已向「' + p.name + '」送出邀請'); else toast('尚未連線'); };
  const near = p => { if (p && M().samePlace(p) && dist(p) < 6) return true; toast('要走到對方身邊'); return false; };

  // ---- 交易：賣一樣東西換靈石 ----
  const itemName = (id, k) => (TL().iname ? TL().iname(id) : id) + (XX.stars ? XX.stars.tag(id, k) : '');
  const bag = () => { const T = TL(); if (!T || !T.state || !T.state.bag) return []; return Object.keys(T.state.bag).filter(k => T.state.bag[k] > 0 && T.items[k] && T.items[k].kind !== 'quest').slice(0, 24); };
  const pickItem = (p, title, next) => { const L = bag(); return card(p.name, L.length ? title : '行囊裡沒有可以拿出手的東西。', L.map(id => ch(itemName(id) + ' ×' + TL().state.bag[id], () => next(id))).concat([close])); };
  const tradeQty = (p, id) => { const n = TL().has(id); return card(p.name, '要出讓幾個「' + itemName(id) + '」？', [...new Set([1, Math.min(5, n), n])].map(q => ch(q + ' 個', () => tradePrice(p, id, q))).concat([close])); };
  const tradePrice = (p, id, q) => card(p.name, '「' + itemName(id) + ' ×' + q + '」要收對方幾枚靈石？', [0, 10, 50, 100, 500, 2000].map(price => ch(price ? price + ' 靈石' : '分文不取', () => { if (near(p)) ask(p, 'trade', { item: id, q, price, label: itemName(id) }); return null; })).concat([close]));
  const paid = new Map();                                // 買方已付、等貨：from -> { price, timer }
  const refund = from => { const x = paid.get(from); if (!x) return; paid.delete(from); clearTimeout(x.timer); XX.combat.addStones(x.price); toast('交易沒有完成，靈石已退回'); };

  // ---- 比試 ----
  let duel = null;
  const startDuel = (id, name) => { const P = PL(); duel = { id, name, end: Date.now() + DUEL_MS, hp: Math.max(1, P.hp), hits: [] }; tryq(() => XX.ui.banner('比試開始', '與「' + name + '」點到為止，一分鐘內誰先剩兩成氣血誰輸')); };
  function endDuel(win, tell) {
    const d = duel; if (!d) return; duel = null; if (tell) send(d.id, 'duelEnd', { youWin: win === false ? 1 : 0, draw: win === null ? 1 : 0 });
    if (!PL().dead) PL().hp = Math.max(PL().hp, d.hp);
    tryq(() => XX.ui.banner(win === null ? '平分秋色' : win ? '比試得勝' : '技遜一籌', '與「' + d.name + '」的比試結束，氣血復原'));
    if (win) XX.emit('peerSparWin', d.id);
  }
  function swing(m, pr) {                                // 對手出招：招式落下時看自己在不在範圍裡
    if (!duel || pr.id !== duel.id || (m.kind !== 'swing' && m.kind !== 'skill')) return;
    const skill = m.kind === 'skill', sk = skill && XX.DB && XX.DB.skill(m.sk), pa = sk && sk.params || {}, R = skill ? Math.min(9, pa.radius || pa.r || 3) : 3.2;
    duel.hits.push({ at: XX.time + Math.min(1.5, +m.ct || .1), skill, R, tx: skill ? +m.tx : null, tz: skill ? +m.tz : null, pr });
  }
  function land(h) {
    const b = S.player, P = PL(), p = h.pr, d = dist(p);
    const inRange = h.skill && isFinite(h.tx) ? Math.hypot(h.tx - b.x, h.tz - b.z) < h.R + .8 || d < h.R : d < h.R;
    if (!inRange || P.dodge > 0 || P.dead) return;
    const lv = Math.max(1, P.rlv || P.lv || 1), k = XX.clamp((p.lv || 1) / lv, .5, 2);
    const dmg = Math.max(1, Math.round(P.hpMax * (h.skill ? .14 : .07) * k));
    P.hp = Math.max(1, P.hp - dmg);
    tryq(() => XX.ui.floatText(b.x, b.y + 2, b.z, '-' + dmg, '#ff8a7a', 1));
    send(duel.id, 'duelHit', { dmg });
    if (P.hp <= P.hpMax * .2) endDuel(false, true);
  }

  // ---- 雙修 ----
  const dualNow = (name) => { last.dual = Date.now(); tryq(() => XX.playerFx.meditate(true)); tryq(() => XX.ui.banner('雙修', '與「' + name + '」掌心相抵，真氣流轉一周天')); setTimeout(() => { const g = gain(8), P = PL(); P.hp = P.hpMax; P.mp = P.mpMax; XX.emit('daolvDual', 'peer'); toast('雙修圓滿：修為 +' + (g || 0) + '，氣血內力回滿'); }, 6000); };

  // ---- 收到對方的訊息 ----
  const ASK = {
    duel: (n) => '「' + n + '」邀你比試：一分鐘，點到為止，結束後氣血復原。',
    trade: (n, d) => '「' + n + '」願以 ' + (d.price | 0) + ' 靈石，讓給你「' + String(d.label || d.item).slice(0, 24) + ' ×' + (d.q | 0) + '」。',
    train: (n) => '「' + n + '」願為你傳功，助你精進。',
    dual: (n) => '「' + n + '」邀你雙修：兩人對坐、掌心相抵，各得修為。'
  };
  function answer(from, name, k, d, yes) {
    if (!yes) { send(from, 'no', { k }); return; }
    const p = peer(from); if (!p || (k !== 'trade' && !near(p))) { send(from, 'no', { k }); return; }
    if (k === 'trade') {
      const price = Math.max(0, d.price | 0);
      if ((PL().stones | 0) < price) { toast('靈石不足'); send(from, 'no', { k, why: 'poor' }); return; }
      XX.combat.addStones(-price); paid.set(from, { price, item: String(d.item), q: Math.max(1, d.q | 0), timer: setTimeout(() => refund(from), 15000) });
    } else if (k === 'duel') startDuel(from, name);
    else if (k === 'dual') dualNow(name);
    else if (k === 'train') pupil = from;
    send(from, 'yes', { k });
  }
  function onAct(from, name, op, d) {
    d = d && typeof d === 'object' ? d : {}; const k = String(d.k || '');
    if (op === 'ask') {
      if (!ASK[k]) return;
      if (k === 'dual' && (child() || d.child)) return send(from, 'no', { k, why: 'young' });
      if (k === 'train' && Date.now() - last.taught < TRAIN_CD) return send(from, 'no', { k, why: 'cd' });
      if (k === 'dual' && left(last.dual, DUAL_CD)) return send(from, 'no', { k, why: 'cd' });
      if (XX.state !== 'play' || duel || PL().dead) return send(from, 'no', { k, why: 'busy' });
      return show(card(name, ASK[k](name, d), [ch('答應', () => { answer(from, name, k, d, true); return null; }, { pri: true }), ch('婉拒', () => { answer(from, name, k, d, false); return null; })]));
    }
    if (op === 'no') { out.delete(from + '|' + k); return toast('「' + name + '」' + ({ young: '：年紀未到，不宜雙修', cd: '真氣未復，改日再說', busy: '眼下不得空', poor: '靈石不足' }[d.why] || '婉拒了')); }
    if (op === 'yes') {
      const x = out.get(from + '|' + k); if (!x || Date.now() - x.t > 60e3) return send(from, 'cancel', { k });
      out.delete(from + '|' + k);
      if (k === 'duel') startDuel(from, name);
      else if (k === 'dual') dualNow(name);
      else if (k === 'train') { const P = PL(); P.mp = Math.max(0, P.mp - P.mpMax * .5); last.train = Date.now(); send(from, 'teach', { lv: P.rlv || P.lv || 1 }); toast('你為「' + name + '」傳功一場，內力耗去一半'); }
      else if (k === 'trade') {
        const { item, q, price } = x.data;
        if (TL().has(item) < q) { toast('東西已經不在行囊裡了'); return send(from, 'cancel', { k }); }
        TL().take(item, q); XX.combat.addStones(price); send(from, 'deliver', { item, q }); toast('成交：' + itemName(item) + ' ×' + q + '　靈石 +' + price);
      }
      return;
    }
    if (op === 'deliver') { const x = paid.get(from); if (!x || x.item !== d.item) return; paid.delete(from); clearTimeout(x.timer); TL().give(x.item, x.q); return toast('成交：得到 ' + itemName(x.item) + ' ×' + x.q); }
    if (op === 'cancel') return refund(from);
    if (op === 'teach') { if (pupil !== from || Date.now() - last.taught < TRAIN_CD) return; pupil = ''; last.taught = Date.now(); const g = gain(6); tryq(() => XX.ui.banner('傳功', '「' + name + '」一掌抵在你背心，真氣源源而入')); return toast('修為 +' + (g || 0)); }
    if (op === 'duelHit' && duel && duel.id === from) { const p = peer(from); if (p) tryq(() => XX.ui.floatText(p.x, p.y + 2, p.z, '-' + (d.dmg | 0), '#ffe08a', 1)); return; }
    if (op === 'duelEnd' && duel && duel.id === from) return endDuel(d.draw ? null : !!d.youWin, false);
  }

  // ---- 選單 ----
  function menu(id) {
    const p = peer(id); if (!p) return toast('對方不在附近');
    if (duel && duel.id === id) return show(card(p.name, '比試進行中。', [ch('認輸', () => { endDuel(false, true); return null; }), close]));
    const far = !M().samePlace(p) || dist(p) > 6, P = PL(), lower = (p.lv || 1) > (P.rlv || P.lv || 1), why = far ? '走近一些' : '';
    const o = extra => Object.assign({ disabled: far, reason: why }, extra || {});
    show(card(p.name, (p.realm || '') + ' ' + (p.lv || 1) + ' 級' + (p.sect ? '・' + p.sect : '') + '。\n要做什麼？', [
      ch('比試', () => { ask(p, 'duel'); return null; }, o()),
      ch('交易', () => pickItem(p, '要出讓什麼？', it => tradeQty(p, it)), o()),
      ch('送禮', () => pickItem(p, '要送什麼？（寄到對方信箱）', it => { tryq(() => XX.social.sendGift(p.id, it, 1)); return null; })),
      ch('傳功', () => { if (left(last.train, TRAIN_CD)) toast('真氣未復（' + left(last.train, TRAIN_CD) + ' 分鐘後）'); else if (P.mp < P.mpMax * .5) toast('內力要過半才能傳功'); else ask(p, 'train'); return null; }, o(lower ? { disabled: true, reason: '對方修為比你高' } : null)),
      ch('雙修', () => { if (left(last.dual, DUAL_CD)) toast('真氣未復（' + left(last.dual, DUAL_CD) + ' 分鐘後）'); else ask(p, 'dual'); return null; }, o(child() ? { disabled: true, reason: '年紀還小' } : null)),
      ch('邀請組隊', () => { tryq(() => XX.social.inviteParty(p.id)); return null; }),
      ch('加為道友', () => { tryq(() => XX.social.addFriend(p.id)); return null; }),
      ch('查看・密語', () => { setTimeout(() => tryq(() => XX.social.inspectPeer(p.id)), 50); return null; }),
      close
    ]));
  }

  const near1 = { x: 0, y: null, z: 0, r: NEAR, prio: .1, mover: true, off: true, id: 'peer', who: '', label: () => '與「' + near1.name + '」互動', onInteract: () => menu(near1.who) };
  let added = false;
  XX.reg('lateTick', function peerAct() {
    if (!added && XX.playerFx && XX.playerFx.addInteractable) { XX.playerFx.addInteractable(near1); added = true; }
    let best = null, bd = NEAR;
    if (M() && M().live) for (const p of M().live().values()) { if (!M().samePlace(p)) continue; const d = dist(p); if (d < bd) { bd = d; best = p; } }
    near1.off = !best; if (best) { near1.x = best.x; near1.z = best.z; near1.y = best.y; near1.who = best.id; near1.name = best.name; }
    if (duel) {
      for (let i = duel.hits.length - 1; i >= 0; i--) if (XX.time >= duel.hits[i].at) { const h = duel.hits.splice(i, 1)[0]; land(h); if (!duel) return; }
      if (Date.now() > duel.end) endDuel(null, true); else if (PL().dead) endDuel(false, true); else if (!peer(duel.id)) endDuel(null, false);
    }
  }, 'peerAct');
  XX.on('mpPeerFx', (m, pr) => swing(m, pr));
  XX.on('mpMessage', msg => { if (msg && msg.t === 'act') onAct(String(msg.from), String(msg.fromName || msg.from), String(msg.op), msg.d); });
  XX.peerAct = { open: menu, ask: (id, k) => { const p = peer(id); if (p && near(p)) ask(p, k); }, duel: () => duel && { id: duel.id, hp: duel.hp, end: duel.end } };
})();
