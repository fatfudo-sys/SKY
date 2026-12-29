// 玩家之間的互動：走近按 F、或點對方頭上的名字 → 比試、交易、送禮、傳功、雙修、組隊。
// 要對方點頭的事先送邀請；比試的傷害由挨打的那一端自己算（看到對手出招落在身上才扣）。
(() => {
  const TRAIN_CD = 10 * 60e3, DUAL_CD = 10 * 60e3, DUEL_MS = 60e3, NEAR = 3.6, ANSWER_MS = 20e3, INVITE_MS = 30e3, PAY_MS = 45e3;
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
  let last = null;                                       // 傳功、雙修的冷卻：跟著存檔，重新整理也算數
  const cds = () => last || (last = Object.assign({ train: 0, taught: 0, dual: 0 }, XX.save.get('peerCd', null)));
  const stamp = k => { cds()[k] = Date.now(); XX.save.set('peerCd', last); };
  let pupil = '';                                        // 答應讓誰傳功（沒答應的不收）
  const left = (k, cd) => Math.max(0, Math.ceil((cd - (Date.now() - cds()[k])) / 60e3));
  const out = new Map();                                 // 送出的邀請：to|kind -> { id, t, data, timer }
  function ask(p, kind, data, say) {
    const key = p.id + '|' + kind; if (out.has(key)) return toast('還在等「' + p.name + '」回覆');
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    if (!send(p.id, 'ask', Object.assign({ k: kind, id, child: child() ? 1 : 0 }, data))) return toast('尚未連線');
    out.set(key, { id, t: Date.now(), data, timer: setTimeout(() => { out.delete(key); toast('「' + p.name + '」沒有回應（對方可能要重新整理頁面）'); }, INVITE_MS) });
    toast(say || '已向「' + p.name + '」送出邀請');
  }
  const drop = key => { const x = out.get(key); if (x) clearTimeout(x.timer); out.delete(key); };
  const near = p => { if (p && M().samePlace(p) && dist(p) < 6) return true; toast('要走到對方身邊'); return false; };

  // ---- 交易：賣一樣東西換靈石 ----
  // 打造出來的裝備（已認主）和身上穿著的不能交易；成色（星、丹紋）跟著貨走。
  const itemName = (id, k) => (TL().iname ? TL().iname(id) : id) + (k != null && XX.stars ? XX.stars.tag(id, k) : '');
  const worn = id => { const g = tryq(() => TL().gear()) || {}; return Object.values(g).some(v => v && v.id === id); };
  const tradable = id => { const T = TL(), it = T && T.items && T.items[id]; return !!it && !it.gen && it.kind !== 'quest' && !worn(id); };
  const bag = () => { const T = TL(); if (!T || !T.state || !T.state.bag) return []; return Object.keys(T.state.bag).filter(k => T.state.bag[k] > 0 && tradable(k)).slice(0, 24); };
  const pickItem = (p, title, next) => { const L = bag(); return card(p.name, L.length ? title : '行囊裡沒有可以拿出手的東西。', L.map(id => ch(itemName(id) + ' ×' + TL().state.bag[id], () => next(id))).concat([close])); };
  const tradeQty = (p, id) => { const n = TL().has(id); return card(p.name, '要出讓幾個「' + itemName(id) + '」？（成色由低到高取）', [...new Set([1, Math.min(5, n), n])].map(q => ch(q + ' 個', () => tradePrice(p, id, q))).concat([close])); };
  const grade = (id, q) => { const T = TL(), v = tryq(() => XX.vr.pull(T.has(id), T.state.vr[id], q)) || {}; return Object.keys(v).filter(k => k !== '0').map(k => itemName(id, k) + '×' + v[k]).join('、'); };
  const tradePrice = (p, id, q) => card(p.name, '「' + itemName(id) + ' ×' + q + '」要收對方幾枚靈石？', [0, 10, 50, 100, 500, 2000].map(price => ch(price ? price + ' 靈石' : '分文不取', () => { if (near(p)) ask(p, 'trade', { item: id, q, price, label: itemName(id), grade: grade(id, q).slice(0, 60) }); return null; })).concat([close]));
  let pay = null;                                        // 買方已付、等貨：{ from, id, item, q, price, timer }
  const sold = new Map();                                // 賣方剛出貨：id -> { item, q, got, price }（送不到時收回）
  const keepPay = () => { XX.save.set('peerPay', pay ? { price: pay.price } : null); XX.save.flush(); };
  function refund(from, id) { if (!pay || pay.from !== from || (id && pay.id !== id)) return; const x = pay; pay = null; clearTimeout(x.timer); XX.combat.addStones(x.price); keepPay(); toast('交易沒有完成，靈石已退回'); }
  function deliver(from, d) {
    const x = pay; if (!x || x.from !== from || x.id !== d.id || x.item !== d.item) return send(from, 'bounce', { id: d.id });
    if (!TL().give(x.item, x.q, d.v)) { refund(from, x.id); return send(from, 'bounce', { id: d.id }); }
    pay = null; clearTimeout(x.timer); keepPay(); toast('成交：得到 ' + itemName(x.item) + ' ×' + x.q);
  }
  function bounce(d) { const x = sold.get(d.id); if (!x) return; sold.delete(d.id); TL().give(x.item, x.q, x.got); XX.combat.addStones(-x.price); toast('對方沒收到貨，物品已收回'); }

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
  let dual = null;                                       // { with, timer }
  const dualNow = (from, name) => {
    stamp('dual');
    setTimeout(() => tryq(() => XX.playerFx.meditate(true)), 300);      // 等對話框收掉才能入定
    tryq(() => XX.ui.banner('雙修', '與「' + name + '」掌心相抵，真氣流轉一周天'));
    dual = { with: from, timer: setTimeout(() => { dual = null; const g = gain(8), P = PL(); P.hp = P.hpMax; P.mp = P.mpMax; XX.emit('daolvDual', 'peer'); toast('雙修圓滿：修為 +' + (g || 0) + '，氣血內力回滿'); }, 6000) };
  };
  function abort(from) {                                 // 對方那邊已經作廢：這邊也收掉
    if (duel && duel.id === from) { const P = PL(); if (!P.dead) P.hp = Math.max(P.hp, duel.hp); duel = null; }
    if (dual && dual.with === from) { clearTimeout(dual.timer); dual = null; last.dual = 0; XX.save.set('peerCd', last); }
    if (pupil === from) pupil = '';
  }

  // ---- 收到對方的訊息 ----
  const ASK = {
    duel: (n) => '「' + n + '」邀你比試：一分鐘，點到為止，結束後氣血復原。',
    trade: (n, d) => '「' + n + '」願以 ' + (d.price | 0) + ' 靈石，讓給你「' + String(d.label || d.item).slice(0, 24) + ' ×' + (d.q | 0) + '」。',
    train: (n) => '「' + n + '」願為你傳功，助你精進。',
    dual: (n) => '「' + n + '」邀你雙修：兩人對坐、掌心相抵，各得修為。'
  };
  // 同一時間只做一件事：比試中、雙修中、倒地、冷卻還沒過，都不能再開一場
  const free = k => !PL().dead && !duel && !dual && !(k === 'dual' && left('dual', DUAL_CD)) && !(k === 'train' && left('train', TRAIN_CD));
  function answer(from, name, k, d, yes, at) {
    const no = why => send(from, 'no', { k, id: d.id, why });
    if (!yes) return no();
    if (Date.now() - at > ANSWER_MS) { toast('邀請已過期'); return no('late'); }
    const p = peer(from); if (!p || (k !== 'trade' && !near(p))) return no();
    if ((k === 'duel' || k === 'dual') && (duel || dual || PL().dead)) return no('busy');
    if (k === 'trade') {
      const price = Math.max(0, d.price | 0), item = String(d.item), q = Math.max(1, Math.min(99, d.q | 0)), it = TL().items[item];
      if (!it || it.gen) { toast('這件東西沒法交易'); return no(); }
      if (pay) return no('busy');
      if ((PL().stones | 0) < price) { toast('靈石不足'); return no('poor'); }
      XX.combat.addStones(-price); pay = { from, id: d.id, item, q, price, timer: setTimeout(() => refund(from, d.id), PAY_MS) }; keepPay();
    } else if (k === 'duel') startDuel(from, name);
    else if (k === 'dual') dualNow(from, name);
    else if (k === 'train') pupil = from;
    send(from, 'yes', { k, id: d.id });
  }
  function onAct(from, name, op, d) {
    d = d && typeof d === 'object' ? d : {}; const k = String(d.k || '');
    if (op === 'ask') {
      if (!ASK[k]) return;
      const no = why => send(from, 'no', { k, id: d.id, why });
      if (k === 'dual' && (child() || d.child)) return no('young');
      if (k === 'train' && left('taught', TRAIN_CD)) return no('cd');
      if (k === 'dual' && left('dual', DUAL_CD)) return no('cd');
      if (XX.state !== 'play' || duel || PL().dead) return no('busy');
      const at = Date.now(), extra = k === 'trade' && d.grade ? '\n成色：' + String(d.grade).slice(0, 60) : '';
      let done = false; const reply = yes => { if (done) return null; done = true; answer(from, name, k, d, yes, at); return null; };
      setTimeout(() => { if (!done) { done = true; no('late'); } }, ANSWER_MS);      // 按 Esc 關掉、沒理會：也回一聲
      return show(card(name, ASK[k](name, d) + extra + '\n（二十息內答覆）', [ch('答應', () => reply(true), { pri: true }), ch('婉拒', () => reply(false))]));
    }
    const key = from + '|' + k, x = out.get(key);
    if (op === 'no') { if (!x || x.id !== d.id) return; drop(key); return toast('「' + name + '」' + ({ young: '：年紀未到，不宜雙修', cd: '真氣未復，改日再說', busy: '眼下不得空', poor: '靈石不足', late: '沒有回覆' }[d.why] || '婉拒了')); }
    if (op === 'yes') {
      if (!x || x.id !== d.id || Date.now() - x.t > INVITE_MS) return send(from, 'cancel', { k, id: d.id });
      drop(key);
      if (k !== 'trade' && !free(k)) return send(from, 'cancel', { k, id: d.id });
      if (k === 'duel') startDuel(from, name);
      else if (k === 'dual') dualNow(from, name);
      else if (k === 'train') { const P = PL(); P.mp = Math.max(0, P.mp - P.mpMax * .5); stamp('train'); send(from, 'teach', { lv: P.rlv || P.lv || 1 }); toast('你為「' + name + '」傳功一場，內力耗去一半'); }
      else if (k === 'trade') {
        const { item, q, price } = x.data, got = tradable(item) ? TL().takeV(item, q) : null;
        if (!got) { toast('東西已經不在行囊裡了'); return send(from, 'cancel', { k, id: d.id }); }
        sold.set(d.id, { item, q, got, price }); XX.combat.addStones(price); XX.save.flush();
        send(from, 'deliver', { id: d.id, item, q, v: got }); toast('成交：' + itemName(item) + ' ×' + q + '　靈石 +' + price);
      }
      return;
    }
    if (op === 'deliver') return deliver(from, d);
    if (op === 'bounce') return bounce(d);
    if (op === 'cancel') { if (k === 'trade') refund(from, d.id); else abort(from); return; }
    if (op === 'teach') { if (pupil !== from || left('taught', TRAIN_CD)) return; pupil = ''; stamp('taught'); const g = gain(6); tryq(() => XX.ui.banner('傳功', '「' + name + '」一掌抵在你背心，真氣源源而入')); return toast('修為 +' + (g || 0)); }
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
      ch('傳功', () => { if (left('train', TRAIN_CD)) toast('真氣未復（' + left('train', TRAIN_CD) + ' 分鐘後）'); else if (P.mp < P.mpMax * .5) toast('內力要過半才能傳功'); else ask(p, 'train'); return null; }, o(lower ? { disabled: true, reason: '對方修為比你高' } : null)),
      ch('雙修', () => { if (left('dual', DUAL_CD)) toast('真氣未復（' + left('dual', DUAL_CD) + ' 分鐘後）'); else ask(p, 'dual'); return null; }, o(child() ? { disabled: true, reason: '年紀還小' } : null)),
      ch('邀請組隊', () => { tryq(() => XX.social.inviteParty(p.id)); return null; }),
      ch('加為道友', () => { tryq(() => XX.social.addFriend(p.id)); return null; }),
      ch('查看・密語', () => { setTimeout(() => tryq(() => XX.social.inspectPeer(p.id)), 50); return null; }),
      close
    ]));
  }

  const near1 = { x: 0, y: null, z: 0, r: NEAR, prio: .1, mover: true, off: true, id: 'peer', who: '', label: () => '與「' + near1.name + '」互動', onInteract: () => menu(near1.who) };
  let added = false;
  let owed = true;                                       // 上次付了款、貨沒到就關掉了：進遊戲時退回
  XX.reg('lateTick', function peerAct() {
    if (owed && XX.state === 'play' && XX.combat && XX.combat.addStones) { owed = false; const x = !pay && XX.save.get('peerPay', null); if (x && x.price > 0) { XX.combat.addStones(x.price | 0); XX.save.set('peerPay', null); toast('上次沒完成的交易：' + x.price + ' 靈石已退回'); } }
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
