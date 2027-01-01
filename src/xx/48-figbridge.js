// 48-figbridge.js — 把所有「人」交給精緻骨架（46 figKit）繪製
//   來源一：XX.enemySys.figures 與人形敵人（青州人物、劇情人物、宗門中人、丹師、線上玩家……）
//   來源二：XX.town.npcs（鎮民）。近處換成 v2 骨架，原模型在該幀不畫；太遠、名額已滿或外觀尚未烘焙時仍由原系統繪製。
//   擁有者的欄位一律不動，只設 _v2。每個名字都有自己的長相（figKit.resolve(name, look)）。
(() => {
  'use strict';
  const XX = window.XX; if (!XX || !XX.game) return;
  const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const CFG = { on: true, dist: 88, distLow: 55, town: 88, townLow: 40, ultra: 130, keep: 6 };
  const REC = new Map();                 // owner → { id, sp, an, anT, town, on }
  const CAND = [];
  const A = { idle: 0, walk: 1, talk: 2, bow: 3, sit: 13, cheer: 17, guard: 18, run: 19, atk1: 20, atk2: 21, atk3: 22, cast: 23, dodge: 24, hurt: 25, kneel: 26, block: 27, throw: 29, bowFist: 30, sitDef: 31, cheer2: 32 };
  const NUM = { wave: 4, swing: 5, wash: 6, pour: 8, hammer: 9, sweep: 10, spar: 11, work: 14, abacus: 15, nod: 16, take: 30, sip: 0, lift: 8, crouch: 26, hoist: 17 };      // 後五個：拜師大典
  const FIG = () => { const b = XX.route && XX.route.build; return b && b.ready && b.fig && b.cfg.figs && b.cfg.enabled && b.cfg.figRig === 'v2' ? b.fig : null; };
  function anim(e) {
    const p = e.pose;
    if (p === 'kneel' || p === 'dual' || p === 'meditate') return A.kneel; if (p === 'sit') return e.sitLow ? A.sitDef : A.sit; if (p === 'bow') return A.bowFist; if (p === 'cheer') return A.cheer2;
    if (e.state === 'windup' || e.state === 'strike' || e.state === 'recover') { const a = e.cur && e.cur.anim; return a === 'cast' || a === 'roar' ? A.cast : a === 'spin' ? A.atk3 : a === 'dash' || a === 'thrust' || a === 'charge' ? A.atk2 : a === 'throw' ? A.throw : A.atk1; }
    if (e.state === 'dodge') return A.dodge; if (e.blockT > 0) return A.block; if (e.state === 'hurt') return A.hurt;
    if (e.mv > .6) return A.run; if (e.mv > .05) return A.walk;
    if (p === 'guard' || e.state === 'duel' || e.state === 'guard' || e.aggro) return A.guard;
    return A[p] !== undefined ? A[p] : NUM[p] !== undefined ? NUM[p] : A.idle;
  }
  const lim = (e, D) => XX.fine && XX.fine.owns(e) ? 130 : D;      // 有名有姓的人物從遠到近都由這裡畫（87 不再替他們另做人偶）
  const kidK = l => /(^|,)(kid|boy|girl)(,|$)/.test(l || '') ? 1.22 : 1;
  const lookOf = r => { let l = r.look || ''; if (r.anim === 'fish' && !/rod/.test(l)) l += ',rod'; return l; };
  function drop(o) { const R = REC.get(o); if (!R) return; const f = FIG(); if (f) f.remove(R.id); REC.delete(o); o._v2 = false; }
  let selT = 0;
  const human = e => e && e.T && e.T.model === 'human' && !e.figB && !e.noV2;
  // 沒有名字的路人與敵眾：每人一個固定的種子（敵人用自己的 seed，站著的人用第一次出現的位置），四種長相；九公尺內已經有同一張臉就換下一種。選定後跟著這個人不變。
  const CW = new WeakMap();
  function crowd(o, look) {
    let w = CW.get(o); if (w) return w; const b = o.kind || '~'; let v = o.kind ? (o.seed * 4) | 0 : Math.abs(Math.round(o.x * 7) * 31 + Math.round(o.z * 7) * 17) % 4;
    for (let i = 0; i < 4; i++, v++) { w = b + v % 4; let hit = false; for (const [q, R] of REC) if (R.cw === w && R.look === look && hyp(q.x - o.x, q.z - o.z) < 9) { hit = true; break; } if (!hit) break; }
    CW.set(o, w); return w;
  }
  function select() {
    const F = FIG(), ES = XX.enemySys, T = XX.town, IN = XX.interior && XX.interior.active, cam = IN ? [S.player.x, 0, S.player.z] : S.cam.pos; if (!F) { for (const o of [...REC.keys()]) drop(o); return; }
    const low = typeof qName === 'string' && qName === 'low', ul = XX.ultra(), D = low ? CFG.distLow : ul ? CFG.ultra : CFG.dist, DT = low ? CFG.townLow : ul ? CFG.ultra : CFG.town;
    CAND.length = 0;
    const add = (o, d, lim, town) => { const had = REC.has(o); if (d < lim + (had ? CFG.keep : 0)) CAND.push({ o, d: d - (had ? 2 : 0), town }); };
    if (ES) {
      for (const e of ES.figures) if (human(e) && !e.hide && !e.weiHide && !e.dead) add(e, hyp(e.x - cam[0], e.z - cam[2]), lim(e, D), 0);
      for (const e of XX.enemies || []) if (human(e) && !e.hide) add(e, hyp(e.x - cam[0], e.z - cam[2]), lim(e, D), 0);
    }
    if (T && T.ready && T.npcs && T.folkPose) for (const r of T.npcs) { if (r.hidden || r.boat || r.up !== undefined) continue; const s = T.folkPose(r); if (s && s.vis) add(r, hyp(r.x - cam[0], r.z - cam[2]), DT, 1); }
    CAND.sort((a, b) => a.d - b.d);
    const n = Math.max(6, XX.route.build.cfg.figMax || 48);      // only a list of candidates, the same length on every quality: 47 figDraw draws the nearest F.max() of all figures in view, so the budget holds; a shorter list left people nearby as block figures
    CAND.length = Math.min(CAND.length, n);
    const keep = new Set(); for (const c of CAND) keep.add(c.o);
    for (const o of [...REC.keys()]) if (!keep.has(o)) drop(o);
    for (const c of CAND) {
      if (REC.has(c.o)) continue; const o = c.o, gz = o.guise && !(XX.fine && XX.fine.reg[o.guise]) ? o.guise : null, fid = XX.fine ? XX.fine.idOf(o, c.town) : null, fw = fid && XX.fine.farKey(fid), isF = !!fw, look = c.town ? lookOf(o) : (o.look || (o.T && o.T.look) || 'man,grey'), sc = isF ? 1 : (c.town ? o.scale || 1 : o.sc || 1) * (kidK(look) > 1 && (o.scale || o.sc || 1) < .95 ? 1.22 : 1);
      const who = isF ? fw : gz ? gz : c.town && /^(孩童|洗衣婦|武館弟子|下棋老者|茶客|艄公)$/.test(o.name) ? o.id : o.who || o.name || crowd(o, look);
      REC.set(o, { id: F.add({ who, look, x: o.x, y: o.y, z: o.z, yaw: o.yaw, scale: sc, v2only: true, vis: false }), town: c.town, fine: fid, guise: o.guise, dup: false, look, an: -1, anT: 0, sc, name: o.name, sp: { x: 0, y: 0, z: 0, yaw: 0, anim: 0, animT: 0, hit: 0, alpha: 1, head: 0, vis: true, cmb: 0, glow: null } });
      if (!isF && !o.who && !o.name) REC.get(o).cw = who;
    }
    one();
  }
  // 一個人只有一個身體（最後一道）：同名的精緻人物同時有兩位在場，留最要緊的（切磋對手＞同行＞劇情＞平常，再比遠近），其餘先不畫
  const TOP = new Map(), far2 = o => (o.x - S.player.x) ** 2 + (o.z - S.player.z) ** 2 + 4 * (o.y - S.player.y) ** 2;
  function one() {
    TOP.clear(); const rank = XX.lovers && XX.lovers.rank || (() => 0);
    for (const [o, R] of REC) { R.dup = false; if (!R.fine || o.hide || o.weiHide || o.dead) continue; const n = XX.fine.reg[R.fine].name, v = rank(o) * 1e6 - far2(o) - (R.dup0 ? 9 : 0), t = TOP.get(n); if (!t) TOP.set(n, { R, v }); else if (v > t.v) { t.R.dup = true; t.R = R; t.v = v; } else R.dup = true; }
    for (const R of REC.values()) R.dup0 = R.dup;
  }
  function sync() {
    const F = FIG(), K = XX.figKit; if (!F || !K || !K.ok || !K.ready) { if (REC.size) for (const [o] of REC) o._v2 = false; return; }
    const now = XX.time || 0, TT = XX.enemySys && XX.enemySys.tune, dieT = TT && TT.dieT || 1.35, spT = TT && TT.spawnT || .7; let nd = 1e9, nk = null;
    for (const [o, R] of REC) {
      if (o.dead && !R.town) { drop(o); continue; }
      if (o.guise !== R.guise || R.fine && !R.town && !o.fineId && !o.guise && XX.fine.turned(o, R.fine)) { drop(o); continue; }      // 同一個名字換了個人（冒牌與本尊）：重新登記
      const f = F.get(R.id); if (!f) { REC.delete(o); o._v2 = false; continue; }
      const nm = R.town ? R.look : o.look; if (nm && nm !== R.look) { drop(o); continue; }          // changed clothes: comes back next selection
      const ok = !!(f.fk && K.isBaked(f.fk.key)), sp = R.sp;
      if (ok) o._v2w = 0; else if (f.fk && f.fk.key) { K.bake(f.fk.key); const d = hyp(o.x - S.cam.pos[0], o.z - S.cam.pos[2]); if (!o.hide && d < nd) { nd = d; nk = f.fk.key; } }
      let an, yaw = o.yaw, head = 0, al = 1, y = o.y, vis = !o.hide && !o.weiHide;
      if (R.town) { const s = XX.town.folkPose(o); an = s.an; yaw = s.yaw; head = s.head; vis = s.vis && !o.hidden; }
      else {
        an = anim(o); if (an === A.guard && R.fine && XX.fine.atEase(R.fine, o)) an = A.idle; y += o.air || 0; head = o.head || 0;
        if (o.dieT > 0) { al = 1 - clamp(o.dieT / dieT, 0, 1); an = A.sitDef; } else if (now - o.bornT < spT) al = clamp((now - o.bornT) / spT, .05, 1);
      }
      if (R.dup) vis = false;
      if (o.fade !== undefined) al = clamp(o.fade, 0, 1);      // the caller fades the figure itself (the hero's stand-in)
      if (an !== R.an) { R.an = an; R.anT = now; }
      sp.x = o.x; sp.y = y; sp.z = o.z; sp.yaw = yaw; sp.anim = an; sp.animT = now - R.anT; sp.head = head; sp.sip = o.sip || 0; sp.alpha = al; sp.vis = vis && ok;
      sp.hit = R.town ? 0 : clamp(1 - (now - (o.hitT || -9)) / .16, 0, 1); sp.cmb = o.state === 'duel' || o.aggro ? 1 : 0;
      sp.glow = o.frozen ? ICE : o.glowCol || (!R.fine && (o.boss || o.elite) ? RED : null);
      if (o.rx) XX.react.poseFig(o.rx, R, sp, now, f); else R.rxs = null;      // startled, fleeing, on guard: 99-zq-react-2-pose.js places and poses the body, the owner's fields stay
      let full = false; if (R.fine) { const k = XX.fine.cover(o); sp.vis0 = vis; sp.al0 = al; full = k >= 1; if (full) sp.vis = false; else if (k > 0) sp.alpha = al * (1 - k); }      // 精緻模型（49）正蓋在上面：人偶照網點退場，全蓋住就不畫
      F.set(R.id, sp); o._v2 = R.dup || (ok || full) && vis;
    }
    if (nk) K.bake(nk, true);      // the nearest one waiting is baked next
  }
  // 70-enemies asks before it draws its old block figure: true while the refined body is still on its way (nothing is drawn then, never a box).
  // False when the kit is off or failed on this look, and after a minute of waiting (1.5 s beyond 45 m without a place in the list): then the old figure is better than nobody.
  function pending(e) {
    const b = XX.route && XX.route.build, K = XX.figKit; if (!CFG.on || !b || !b.fig || !K || !K.ok || !b.cfg.figs || !b.cfg.enabled || b.cfg.figRig !== 'v2' || !human(e)) return false;
    const t = performance.now(), R = REC.get(e); if (!e._v2w) e._v2w = t;
    const d = hyp(e.x - S.cam.pos[0], e.z - S.cam.pos[2]) / (XX.lensK || 1); if (d > lim(e, typeof qName === 'string' && qName === 'low' ? CFG.distLow : XX.ultra() ? CFG.ultra : CFG.dist)) { e._v2w = 0; return false; }
    if (R) { const f = b.fig.get(R.id); if (!f || !f.fk || !f.fk.key || (K.badLooks && K.badLooks[f.fk.key])) return false; }
    return t - e._v2w < (R || !b.ready || d < 45 ? 6e4 : 1500);
  }
  const ICE = [.5, .8, 1, .5], RED = [1, .35, .2, .35];
  function bridgeTick(dt) {
    if (!CFG.on) { if (REC.size) for (const o of [...REC.keys()]) drop(o); return; }
    try { if ((selT -= dt) <= 0) { selT = .25; select(); } sync(); } catch (e) { XX.logErr('figBridge', e); CFG.on = false; for (const o of [...REC.keys()]) drop(o); }
  }
  bridgeTick.label = 'fig:bridge';
  XX.onReady(() => { XX.lateTick.push(bridgeTick); }, 'figBridge');
  XX.figBridge = { cfg: CFG, recs: REC, select, sync, pending, redo: o => { drop(o); selT = 0; }, get count() { return REC.size; } };
})();
