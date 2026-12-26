// 79-fight.js — 戰鬥中不受打擾：判斷「正在戰鬥」，戰鬥中不開人物對話，自動跳出的對話／過場卡／突破大字排隊，打完再依序出現。
//   Every input device goes through the same two gates: the interact press (50-player.js asks allows()) and XX.ui.talk / XX.ui.cards (wrapped here).
//   API XX.fight { on, why, allows(interactable), hold(key, fn, wait), queue, user, inter, tune, scan() }     docs/modules/hud.md「戰鬥中不受打擾」
(() => {
  'use strict';
  const XX = window.XX; if (!XX || !XX.reg || !XX.on) return;
  const P = S.player, hyp = Math.hypot;
  const TU = {
    hitT: 4,          // s after a blow given, taken or swung at an enemy
    chaseT: 12,       // s an enemy may be after the player without a single blow (it cannot reach him: then he is free to talk)
    lockT: 20,        // s a lock alone counts
    r: 42, lockR: 28, // m
    bossR: 70, bossT: 30,   // 世界首領: up to this far, and this long without a blow (it may leash, its next wave may be some seconds off)
    homeR: 45, homeT: 8,    // …and just inside a safe place (靈竹林 and others have one in their middle): only while he goes on striking
    calm: 1.2,        // s of quiet before the fight is over
    mash: .9, mashMax: 4    // still swinging at nothing right after the kill: a little longer, at most mashMax
  };
  const F = { on: false, why: '', user: 0, inter: 0, tune: TU }, Q = [];
  let last = -99, lockE = null, lockT0 = 0, off = 0, offT = 0, swing = -99, acc = 0, gapT = 0;
  const foe = e => !!e && e.alive && e.hp > 0 && !e.dummy && e.kind !== 'dummy' && !e.passive && !e.mundane && !e.yielded;
  const dist = e => (Math.abs((e.y == null ? P.y : e.y) - P.y) > 30 ? 1e9 : hyp(e.x - P.x, e.z - P.z));
  const safe = () => { try { return !!(XX.world && XX.world.isSafe && XX.world.isSafe(P.x, P.z)); } catch (e) { return false; } };
  function scan() {      // why the player is fighting right now, or ''
    if (XX.state === 'title' || XX.player.dead) return '';
    const t = XX.time, q = t - last, L = XX.enemies || []; let near = false, chase = false, duel = false, inside = false;
    for (let i = 0; i < L.length; i++) {
      const e = L[i]; if (!foe(e)) continue; const d = dist(e); if (d > TU.r) continue;
      if (e.rival) { duel = true; break; }
      const after = e.aggro && (!e.rep || e.onMe); if (after || e.ftT > t - 8) near = true;
      if (after && t - Math.max(last, e.aggroT || 0) < TU.chaseT) { chase = true; if (e.intrude) inside = true; }
    }
    if (duel) return 'duel';
    const home = safe();
    const W = XX.worldBoss, b = W && W.boss && W.boss(); if (b && W.engaged && (home ? dist(b) < TU.homeR && (q < TU.homeT || t - swing < 3) : dist(b) < TU.bossR && q < TU.bossT)) return 'worldBoss';
    const G = XX.saga && XX.saga.fight; if (G && !G.duel && G.kind !== 'escort' && hyp(G.x - P.x, G.z - P.z) < TU.r) return 'saga';
    if (near && q < TU.hitT) return 'hit';
    if (home && !inside) return '';      // the enemies give up at the border of a safe place (not the ones of 99-zr-intrude.js)
    if (chase) return 'chase';
    let k = null; try { k = XX.isHardLock && XX.isHardLock() ? XX.target() : null; } catch (e) { k = null; }
    if (k !== lockE) { lockE = k; lockT0 = t; }
    return k && foe(k) && dist(k) < TU.lockR && t - Math.max(lockT0, last) < TU.lockT ? 'lock' : '';
  }
  const mark = () => document.body.classList.toggle('xx-fight', F.on);      // 80-hud.js moves the messages out of the middle of the picture
  function set(w) { F.why = w; if (!F.on) { F.on = true; mark(); XX.emit('fightStart', w); } }
  function check() {
    const w = scan(), t = XX.time; if (w) { set(w); off = 0; return; }
    if (!F.on) return;
    if (XX.player.dead || XX.state === 'title') off = -99; else if (!off) { off = offT = t; }
    if (off > 0 && t - swing < TU.mash && t - offT < TU.mashMax) off = Math.max(off, t - TU.calm + .3);
    if (t - off >= TU.calm) { F.on = false; F.why = ''; off = 0; gapT = 0; mark(); XX.emit('fightEnd'); }
  }
  const blow = e => { last = XX.time; if (e) e.ftT = last; if (!F.on) check(); };
  XX.on('enemyHit', e => { if (foe(e) && e.hitSlot !== 'ally' && !e.hitDot) blow(e); });
  XX.on('playerHit', (n, o) => { if (o && o.dot) return; const e = o && o.from; if (e && e.alive !== undefined) blow(e); else if (F.on) last = XX.time; });
  XX.on('dodged', e => { if (e && foe(e)) blow(e); });
  const act = () => { swing = XX.time; let k = null; const L = XX.enemies || []; for (let i = 0; i < L.length && !k; i++) if (foe(L[i]) && (L[i].aggro || L[i].rival) && dist(L[i]) < 14) k = L[i]; if (k) blow(k); };      // swung at, though it missed
  XX.on('swingStart', act); XX.on('skillCast', act);

  // ---- what F / Y may still do: pick something up, the objects of a trial, a formation; begin a story fight (not in the middle of another great one). People, 「查看」, menus and gates wait. o.fight = true | false decides for itself.
  const OKID = /^(eco_|saga_[gs]:|mj_node$|ch1_(note|flag|cold_spring|wjb_res)$|rl_(jy_|spring))/, BEGIN = /^(saga_w:|ch1_altar$)/, OKLB = /^(採集|採摘|採取|採下|拾取|撿|汲取|探礦|捕捉|拔除)/;
  F.allows = o => { if (!o) return false; if (o.fight != null) return !!o.fight; if (OKID.test(o.id || '')) return true; if (BEGIN.test(o.id || '')) return !/^(worldBoss|saga|duel)$/.test(F.why); let l = ''; try { l = typeof o.label === 'function' ? o.label(o) : o.label; } catch (e) { l = ''; } return OKLB.test(l || ''); };

  // ---- popups: anything nobody asked for by a key or a click waits here
  function hold(key, fn, wait, any) {      // any: also outside a fight
    if (!F.on && !any) return false; const i = Q.findIndex(q => q.key === key); if (i >= 0) Q[i] = { key, fn, wait: wait || .5 }; else Q.push({ key, fn, wait: wait || .5 }); return true;
  }
  const asked = () => { if (F.inter) return false; if (F.user > 0) return true; const e = window.event; return !!e && /^(click|dblclick|pointer|mouse|touch|key)/.test(e.type || ''); };
  let flushing = false;
  const free = () => { try { return XX.state === 'play' && !XX.player.dead && !(XX.ui.isOpen && XX.ui.isOpen()) && !document.querySelector('#xhCards.on'); } catch (e) { return false; } };
  function flush() { if (F.on || !Q.length || !free()) return; const q = Q.shift(); gapT = q.wait; flushing = true; try { q.fn(); } catch (e) { XX.logErr('fight.flush', e); } flushing = false; }
  XX.reg('tick', function fightTick(dt) {
    if ((acc += dt) < .12) return; acc = 0; check();
    if (!F.on && Q.length && (gapT -= .12) <= 0) flush();
  }, 'fightTick');
  XX.on('state', s => { if (s === 'title') { Q.length = 0; F.on = false; last = -99; mark(); } });
  XX.onReady(function fightGate() {
    const U = XX.ui; if (!U) return; const talk = U.talk, cards = U.cards; let n = 0;
    if (talk) U.talk = function (d) {
      if (d && typeof d === 'object' && F.on && !flushing && !d.fight && !(U.talkOpen && U.talkOpen()) && !asked()) return hold('talk|' + (d.id || '') + '|' + (d.name || '') + '|' + String(d.text || ''), () => U.talk(d));
      if (d && typeof d === 'object' && XX.state === 'dead') return hold('talk|' + (d.id || '') + '|' + (d.name || '') + '|' + String(d.text || ''), () => U.talk(d), 0, true);      // it could not open over the death screen and was lost
      return talk.apply(this, arguments);
    };
    if (cards) U.cards = function (l, done) { if (F.on && !flushing && !asked()) return hold('cards' + n++, () => U.cards(l, done)); return cards.apply(this, arguments); };
  }, 'fightGate');
  if (Array.isArray(XX.EVENTS)) XX.EVENTS.push('fightStart', 'fightEnd');
  F.hold = hold; F.queue = Q; F.scan = scan; XX.fight = F;
})();
